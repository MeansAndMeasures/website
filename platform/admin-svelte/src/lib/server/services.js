export const fields=[['motto','Motto'],['purpose','Purpose'],['vision','Vision'],['mission','Mission'],['byline','Governing byline'],['tagline','Tagline'],['doctrine1','Equity of means'],['doctrine2','Equality of measures'],['doctrine3','Institutional responsibility'],['doctrine4','Constituent authority']];
const kinds={intake:'submissions.intake',suggestion:'submissions.suggestions'};
const table=kind=>Object.hasOwn(kinds,kind)?kinds[kind]:null;
export class ServiceError extends Error {constructor(status,message){super(message);this.status=status;}}
export function validateIdentity(value){
  if(!value||typeof value!=='object'||Array.isArray(value))throw new ServiceError(400,'Invalid identity document.');
  return Object.fromEntries(fields.map(([key,label])=>{const v=value[key];if(typeof v!=='string'||!v.trim()||v.length>12000)throw new ServiceError(400,label+' must contain 1–12,000 characters.');return [key,v];}));
}
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const actor=user=>user?.email;
function owner(user){if(user?.role!=='owner'||!actor(user))throw new ServiceError(403,'Owner authorization required.');}
async function tx(db,fn){await db.query('BEGIN');try{const result=await fn();await db.query('COMMIT');return result;}catch(e){await db.query('ROLLBACK');throw e;}}
async function audit(db,user,action,object,detail={}){await db.query('INSERT INTO platform.audit_events(actor,action,object_id,detail) VALUES($1,$2,$3,$4)',[actor(user),action,object,JSON.stringify(detail)]);}
export async function getIdentity(db,user){owner(user);const {rows}=await db.query("SELECT d.draft_revision,d.published_revision,r.content,p.content AS published FROM platform.documents d JOIN platform.document_revisions r ON r.id=d.draft_revision JOIN platform.document_revisions p ON p.id=d.published_revision WHERE d.slug='identity'");if(!rows[0])throw new ServiceError(503,'Identity is not initialized.');const history=await db.query("SELECT id,actor,created_at::text FROM platform.document_revisions WHERE slug='identity' ORDER BY created_at DESC,id DESC LIMIT 100");return {...rows[0],history:history.rows};}
export async function changeIdentity(db,user,input){owner(user);const {action,expected,revision,content}=input||{};if(!uuid(expected)||!['save','restore','publish'].includes(action))throw new ServiceError(400,'Invalid revision or action.');return tx(db,async()=>{
  const {rows:[current]}=await db.query("SELECT draft_revision FROM platform.documents WHERE slug='identity' FOR UPDATE");
  if(!current||current.draft_revision!==expected)throw new ServiceError(409,'A newer draft exists. Reload before editing.');
  let id=expected;
  if(action==='publish'){await db.query("UPDATE platform.documents SET published_revision=$1 WHERE slug='identity'",[expected]);}
  else{
    let data;
    if(action==='save')data=validateIdentity(content);
    else{if(!uuid(revision))throw new ServiceError(400,'Invalid restore revision.');const {rows:[old]}=await db.query("SELECT content FROM platform.document_revisions WHERE slug='identity' AND id=$1",[revision]);if(!old)throw new ServiceError(404,'Revision not found.');data=validateIdentity(old.content);}
    const {rows:[created]}=await db.query("INSERT INTO platform.document_revisions(slug,content,actor) VALUES('identity',$1,$2) RETURNING id",[JSON.stringify(data),actor(user)]);id=created.id;
    await db.query("UPDATE platform.documents SET draft_revision=$1 WHERE slug='identity'",[id]);
  }
  await audit(db,user,action,'identity',{revision:id});return {revision:id};
});}
export async function getOverview(db,user){owner(user);const {rows:[row]}=await db.query("SELECT (SELECT count(*)::int FROM submissions.intake) AS intake,(SELECT count(*)::int FROM submissions.suggestions) AS suggestions,(SELECT value FROM platform.settings WHERE key='maintenance') AS maintenance");return row;}
export async function getRecords(db,user,{kind='intake',before=null,search='',id=null}={}){owner(user);const t=table(kind);if(!t)throw new ServiceError(400,'Invalid record type.');if(id!==null){if(!/^[1-9][0-9]{0,18}$/.test(String(id)))throw new ServiceError(400,'Invalid record ID.');const {rows:[row]}=await db.query('SELECT * FROM '+t+' WHERE id=$1',[id]);if(!row)throw new ServiceError(404,'Record not found.');return {record:row};}
  if(before!==null&&!/^[1-9][0-9]{0,18}$/.test(String(before)))throw new ServiceError(400,'Invalid cursor.');
  if(typeof search!=='string'||search.length>200)throw new ServiceError(400,'Invalid search.');
  const subject=kind==='intake'?'topic':'org_name';
  const body=kind==='intake'?'message':'description';
  const {rows}=await db.query('SELECT id::text,submitted_at::text,'+subject+' AS subject,review_status FROM '+t+' WHERE ($1::bigint IS NULL OR id<$1) AND ($2=\'\' OR '+subject+' ILIKE \'%\'||$2||\'%\' OR '+body+' ILIKE \'%\'||$2||\'%\') ORDER BY id DESC LIMIT 101',[before,search]);
  return {records:rows.slice(0,100),next:rows.length>100?rows[99].id:null};
}
export async function reviewRecord(db,user,{kind,id,status}={}){owner(user);const t=table(kind);if(!t||!(/^[1-9][0-9]{0,18}$/.test(String(id)))||!['new','reviewed','resolved'].includes(status))throw new ServiceError(400,'Invalid record or status.');
return tx(db,async()=>{const r=await db.query('UPDATE '+t+' SET review_status=$1 WHERE id=$2',[status,id]);if(!r.rowCount)throw new ServiceError(404,'Record not found.');await audit(db,user,'review',kind+':'+id,{status});return {id,status};});}
export async function getAudit(db,user){owner(user);const {rows}=await db.query("SELECT occurred_at::text,actor,action,object_id,detail FROM platform.audit_events ORDER BY id DESC LIMIT 200");return rows;}
export async function getUsers(db,user){owner(user);const {rows}=await db.query("SELECT p.email,p.enabled,COALESCE(array_agg(r.role) FILTER(WHERE r.role IS NOT NULL),'{}') AS roles FROM platform.principals p LEFT JOIN platform.role_assignments r ON r.principal_id=p.id GROUP BY p.id ORDER BY p.email");return rows;}
