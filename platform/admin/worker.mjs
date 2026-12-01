import {authenticate} from "../shared/access.mjs";
import {esc,fields,parseIdentity,aboutContent,readIdentity} from "../shared/identity.mjs";
const origin="https://admin.meansandmeasures.com";
const links=[["/","Overview"],["/identity","Corporate identity"],["/records","Records"],["/users","Users"],["/site","Site maintenance"],["/audit","Audit history"]];
const headers={"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer","x-robots-tag":"noindex","content-security-policy":"default-src 'none'; style-src 'self' https://meansandmeasures.com 'unsafe-inline'; font-src https://meansandmeasures.com; img-src https://meansandmeasures.com data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"};
const css='*{box-sizing:border-box}body{margin:0;background:var(--mm-canvas,#f4f7f8);color:var(--mm-text,#263238);font:1.05rem/1.5 system-ui,sans-serif}header,main,footer{max-width:72rem;margin:auto;padding:1.25rem}header{border-bottom:1px solid var(--mm-control-border,#5b6067)}nav ul{display:flex;flex-wrap:wrap;gap:1rem;list-style:none;padding:0}a{color:var(--mm-link,#127290);text-decoration:underline}a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #ff7f00;outline-offset:3px;box-shadow:0 0 0 1px #263238}label{display:block;font-weight:600;margin-top:1rem}textarea,input,select{width:100%;max-width:64rem;padding:.65rem;background:var(--mm-surface,#faf3e7);color:var(--mm-text,#263238);border:1px solid var(--mm-control-border,#5b6067);font:inherit}textarea{min-height:5rem}button{font:inherit;color:var(--mm-action,#006d75);background:transparent;border:1px solid currentColor;padding:.6rem 1rem;margin:.5rem 0;cursor:pointer}section{margin:1.5rem 0}table{border-collapse:collapse;width:100%}td,th{padding:.6rem;text-align:left;vertical-align:top;border-bottom:1px solid var(--mm-control-border,#5b6067);overflow-wrap:anywhere}.scroll{overflow-x:auto}.skip{position:absolute;left:-999px}.skip:focus{left:1rem;background:white;padding:1rem}pre{white-space:pre-wrap;overflow-wrap:anywhere}dd{margin:0 0 1rem}h1,h2{line-height:1.2}.notice{border-left:4px solid #006d75;padding:.5rem 1rem}';
function page(title,body,user,status=200){
  return new Response('<!doctype html><html lang="en" class="mm"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | Means+Measures Administration</title><link rel="stylesheet" href="https://meansandmeasures.com/means-measures/means-measures.css"><style>'+css+'</style></head><body><a class="skip" href="#main">Skip to main content</a><header><strong>Means+Measures Administration</strong><p>'+esc(user?.email||"")+'</p><nav aria-label="Administration"><ul>'+links.map(([url,label])=>'<li><a href="'+url+'"'+(title===label?' aria-current="page"':'')+'>'+esc(label)+'</a></li>').join("")+'</ul></nav></header><main id="main" tabindex="-1"><h1>'+esc(title)+'</h1>'+body+'</main><footer><a href="/cdn-cgi/access/logout">Sign out</a></footer></body></html>',{status,headers});
}
const redirect=path=>new Response(null,{status:303,headers:{location:path,"cache-control":"no-store"}});
const audit=(db,user,action,id,detail="")=>db.prepare("INSERT INTO audit_events(actor,action,object_id,detail) VALUES(?,?,?,?)").bind(user.email,action,id,detail);
const hidden=(n,v)=>'<input type="hidden" name="'+esc(n)+'" value="'+esc(v)+'">';
const table=(cols,rows)=>'<div class="scroll"><table><thead><tr>'+cols.map(c=>'<th scope="col">'+esc(c)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
const info=(v)=>esc(v??"");
const kinds={intake:{table:"intake_submissions",title:"Intake",subject:"topic"},suggestion:{table:"kc_suggestions",title:"KC suggestions",subject:"org_name"}};
function problem(status,title,detail){return new Response(JSON.stringify({type:"about:blank",title,status,detail}),{status,headers:{"content-type":"application/problem+json","cache-control":"no-store","x-content-type-options":"nosniff"}})}
async function getRecord(db,kind,id){const k=(Object.hasOwn(kinds,kind)?kinds[kind]:null);if(!k)return null;return db.prepare("SELECT * FROM "+k.table+" WHERE id=?").bind(id).first();}
async function state(db){return (await db.prepare("SELECT value FROM settings WHERE key='maintenance'").first())?.value!=="false";}
export default {async fetch(request,env){
  const user=await authenticate(request,env);
  if(!user)return problem(401,"Unauthorized","An authorized institutional account is required.");
  const url=new URL(request.url),p=url.pathname,db=env.DB;
  try{
    if(request.method==="POST"){
      if(request.headers.get("origin")!==origin)return problem(403,"Forbidden","Cross-origin changes are not permitted.");
      const len=Number(request.headers.get("content-length")||"0");if(len>200000)return problem(413,"Content too large","The form exceeds the request limit.");
      if(!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded"))return problem(415,"Unsupported media type","Use a standard form submission.");
      const f=await request.formData(),action=f.get("action");
      if(p==="/identity"){
        const current=await readIdentity(db,"draft"),expected=f.get("expected");
        if(expected!==current.id)return page("Corporate identity","<p>A newer draft exists. Reload the editor before saving or publishing.</p>",user,409);
        if(action==="save"||action==="restore"){
          let data;if(action==="save")data=parseIdentity(f);else{const old=await db.prepare("SELECT content FROM document_revisions WHERE slug='identity' AND id=?").bind(String(f.get("revision"))).first();if(!old)return problem(404,"Not found","Revision not found.");data=JSON.parse(old.content);}
          const id=crypto.randomUUID();
          const result=await db.batch([
            db.prepare("INSERT INTO document_revisions(id,slug,content,actor) SELECT ?,'identity',?,? WHERE EXISTS(SELECT 1 FROM documents WHERE slug='identity' AND draft_revision=?)").bind(id,JSON.stringify(data),user.email,expected),
            db.prepare("UPDATE documents SET draft_revision=? WHERE slug='identity' AND draft_revision=? AND EXISTS(SELECT 1 FROM document_revisions WHERE id=?)").bind(id,expected,id),
            db.prepare("INSERT INTO audit_events(actor,action,object_id,detail) SELECT ?,?,'identity',? WHERE EXISTS(SELECT 1 FROM document_revisions WHERE id=?)").bind(user.email,action,id,id)
          ]);
          if(!result[1].meta.changes)return problem(409,"Conflict","A newer draft exists.");
        }else if(action==="publish"){
          const result=await db.batch([
            db.prepare("UPDATE documents SET published_revision=? WHERE slug='identity' AND draft_revision=?").bind(expected,expected),
            db.prepare("INSERT INTO audit_events(actor,action,object_id,detail) SELECT ?,'publish','identity',? WHERE EXISTS(SELECT 1 FROM documents WHERE slug='identity' AND draft_revision=? AND published_revision=?)").bind(user.email,expected,expected,expected)
          ]);
          if(!result[0].meta.changes)return problem(409,"Conflict","The draft changed.");
        }else return problem(400,"Bad request","Unknown action.");
        return redirect("/identity");
      }
      if(p==="/records"){
        const kind=String(f.get("kind")),id=Number(f.get("id")),status=String(f.get("status"));
        if(!Number.isSafeInteger(id)||id<1||!["new","reviewed","resolved"].includes(status)||!await getRecord(db,kind,id))return problem(400,"Bad request","Invalid record or status.");
        await db.batch([db.prepare("INSERT INTO review_state(kind,record_id,status) VALUES(?,?,?) ON CONFLICT(kind,record_id) DO UPDATE SET status=excluded.status,updated_at=CURRENT_TIMESTAMP").bind(kind,id,status),audit(db,user,"review",kind+":"+id,status)]);
        return redirect("/records?kind="+kind+"&id="+id);
      }
      return problem(404,"Not found","Unknown action.");
    }
    if(request.method!=="GET"&&request.method!=="HEAD")return problem(405,"Method not allowed","Use GET or POST.");
    if(p==="/"){
      const [intake,suggestions,journal]=await Promise.all(["intake_submissions","kc_suggestions","notary_journal_records"].map(t=>db.prepare("SELECT COUNT(*) AS n FROM "+t).first()));
      return page("Overview",'<p class="notice">Public site: '+(await state(db)?"maintenance":"open")+'</p><h2>Operational records in the replacement database</h2><dl><dt>Intake submissions</dt><dd>'+intake.n+'</dd><dt>KC suggestions</dt><dd>'+suggestions.n+'</dd><dt>Encrypted journal records</dt><dd>'+journal.n+'</dd></dl><h2>Manage</h2><ul><li><a href="/identity">Edit, preview and publish institutional statements</a></li><li><a href="/records">Review and export submissions</a></li><li><a href="/site">Inspect site maintenance and deployment boundaries</a></li><li><a href="/users">View administrative identities</a></li></ul>',user);
    }
    if(p==="/identity"){
      const [draft,pub,history]=await Promise.all([readIdentity(db,"draft"),readIdentity(db),db.prepare("SELECT id,actor,created_at FROM document_revisions WHERE slug='identity' ORDER BY created_at DESC,id DESC LIMIT 100").all()]);
      return page("Corporate identity",'<p>Draft: '+info(draft.id)+'<br>Published revision: '+info(pub.id)+'</p><p><a href="/preview?kind=draft">Preview draft</a> · <a href="/preview?kind=published">Preview published revision</a></p><form method="post" action="/identity">'+hidden("action","save")+hidden("expected",draft.id)+fields.map(([key,label])=>'<label for="'+key+'">'+esc(label)+'</label><textarea id="'+key+'" name="'+key+'" required maxlength="12000" rows="'+(key==="vision"||key==="mission"?6:3)+'">'+esc(draft.data[key])+'</textarea>').join("")+'<button type="submit">Save new draft</button></form><form method="post" action="/identity">'+hidden("action","publish")+hidden("expected",draft.id)+'<button type="submit">Set saved draft as published revision</button></form><h2>Revision history</h2>'+table(["Created","Actor","Revision","Restore"],history.results.map(r=>[info(r.created_at),info(r.actor),info(r.id),'<form method="post" action="/identity">'+hidden("action","restore")+hidden("revision",r.id)+hidden("expected",draft.id)+'<button type="submit">Restore as new draft</button></form>'])),user);
    }
    if(p==="/preview"){const kind=url.searchParams.get("kind")==="draft"?"draft":"published";const d=await readIdentity(db,kind);return page("About preview — "+kind,aboutContent(d.data).replace('<h1 id="about-title">About Means+Measures</h1>','<h2 id="about-title">About Means+Measures</h2>'),user);}
    if(p==="/records"){
      const kind=url.searchParams.get("kind")||"intake",k=(Object.hasOwn(kinds,kind)?kinds[kind]:null);if(!k)return problem(400,"Bad request","Unknown record type.");
      const id=Number(url.searchParams.get("id"));
      const menu='<p><a href="/records?kind=intake">Intake</a> · <a href="/records?kind=suggestion">KC suggestions</a> · <a href="/records/export?kind='+kind+'">Export records (JSON)</a></p>';
      if(id){const row=await getRecord(db,kind,id);if(!row)return problem(404,"Not found","Record not found.");
        const st=(await db.prepare("SELECT status FROM review_state WHERE kind=? AND record_id=?").bind(kind,id).first())?.status||"new";
        return page(k.title+" #"+id,menu+'<dl>'+Object.entries(row).map(([n,v])=>'<dt>'+esc(n.replaceAll("_"," "))+'</dt><dd><pre>'+info(v)+'</pre></dd>').join("")+'</dl><form method="post" action="/records">'+hidden("kind",kind)+hidden("id",id)+'<label for="status">Review status</label><select id="status" name="status">'+["new","reviewed","resolved"].map(s=>'<option'+(s===st?' selected':'')+'>'+s+'</option>').join("")+'</select><button type="submit">Save status</button></form>',user);
      }
      const rows=await db.prepare("SELECT t.id,t.submitted_at,t."+k.subject+" AS subject,COALESCE(r.status,'new') AS status FROM "+k.table+" t LEFT JOIN review_state r ON r.kind=? AND r.record_id=t.id ORDER BY t.id DESC LIMIT 100").bind(kind).all();
      return page("Records",menu+'<h2>'+esc(k.title)+'</h2>'+(rows.results.length?table(["ID","Received","Subject","Status"],rows.results.map(r=>['<a href="/records?kind='+kind+'&amp;id='+r.id+'">'+r.id+'</a>',info(r.submitted_at),info(r.subject),info(r.status)])):"<p>No records received.</p>"),user);
    }
    if(p==="/records/export"){const kind=url.searchParams.get("kind"),k=(Object.hasOwn(kinds,kind)?kinds[kind]:null);if(!k)return problem(400,"Bad request","Unknown record type.");const rows=await db.prepare("SELECT t.*,COALESCE(r.status,'new') AS review_status FROM "+k.table+" t LEFT JOIN review_state r ON r.kind=? AND r.record_id=t.id ORDER BY t.id DESC LIMIT 10000").bind(kind).all();await audit(db,user,"export",kind,String(rows.results.length)).run();return new Response(JSON.stringify(rows.results),{headers:{"content-type":"application/json; charset=utf-8","content-disposition":'attachment; filename="'+kind+'.json"',"cache-control":"no-store","x-content-type-options":"nosniff"}});}
    if(p==="/users"){const users=await db.prepare("SELECT email,role,enabled FROM administrators").all();return page("Users",'<p>Organizational administrator accounts authorized in this application. External account enrollment has not been enabled.</p>'+table(["Account","Role","Enabled"],users.results.map(r=>[info(r.email),info(r.role),r.enabled?"Yes":"No"]))+'<p>Authentication is enforced by Cloudflare Access and the application validates its signed identity assertion independently.</p>',user);}
    if(p==="/site"){return page("Site maintenance",'<p class="notice">Maintenance is '+(await state(db)?"enabled":"disabled")+' in the replacement platform configuration.</p><p>Public cutover is intentionally not exposed as a control until the release validation is complete.</p><ul><li><a href="https://meansandmeasures.com/">Public ingress</a></li><li><a href="/preview?kind=published">Preview current institutional identity</a></li><li><a href="https://github.com/MeansAndMeasures/website/tree/platform-redevelopment">Redevelopment source</a></li><li><a href="https://meansandmeasures.com/kc/crisis">Preserved crisis resources</a></li></ul>',user);}
    if(p==="/audit"){const r=await db.prepare("SELECT * FROM audit_events ORDER BY id DESC LIMIT 200").all();return page("Audit history",r.results.length?table(["Time","Actor","Action","Object","Detail"],r.results.map(r=>[info(r.occurred_at),info(r.actor),info(r.action),info(r.object_id),info(r.detail)])):"<p>No administrative changes recorded yet.</p>",user);}
    return page("Not found","<p>This administrative page does not exist.</p>",user,404);
  }catch(e){if(e instanceof Error&&e.message.includes("must contain"))return page("Invalid content","<p>"+esc(e.message)+"</p><p><a href='/identity'>Return to editor</a></p>",user,400);console.error("admin request failed",p);return problem(500,"Internal server error","The operation could not be completed.");}
}};
