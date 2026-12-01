import { env } from 'cloudflare:workers';
import {withDb} from '../../../../lib/server/db.js';
import {getIdentity,changeIdentity,getOverview,getRecords,reviewRecord,getAudit,getUsers,ServiceError} from '../../../../lib/server/services.js';
const json=(data,status=200,type='application/json')=>new Response(JSON.stringify(data),{status,headers:{'content-type':type,'cache-control':'no-store'}});
const problem=(status,title)=>json({type:'about:blank',status,title},status,'application/problem+json');
export async function GET({params,url,locals}){
  try{return await withDb(env.HYPERDRIVE,async db=>{
    const u=locals.user,r=params.resource;
    if(r==='overview')return json(await getOverview(db,u));
    if(r==='identity')return json(await getIdentity(db,u));
    if(r==='records')return json(await getRecords(db,u,{kind:url.searchParams.get('kind')||'intake',before:url.searchParams.get('before'),id:url.searchParams.get('id'),search:url.searchParams.get('search')||''}));
    if(r==='audit')return json(await getAudit(db,u));
    if(r==='users')return json(await getUsers(db,u));
    return problem(404,'Not found');
  });}catch(e){return e instanceof ServiceError?problem(e.status,e.message):problem(503,'Database unavailable');}
}
export async function POST({params,request,locals}){
  if(!request.headers.get('content-type')?.startsWith('application/json'))return problem(415,'Expected application/json');
  let input;try{const raw=await request.text();if(raw.length>200000)return problem(413,'Request too large');input=JSON.parse(raw);}catch{return problem(400,'Invalid JSON');}
  try{return await withDb(env.HYPERDRIVE,async db=>{
    if(params.resource==='identity')return json(await changeIdentity(db,locals.user,input));
    if(params.resource==='records')return json(await reviewRecord(db,locals.user,input));
    return problem(404,'Not found');
  });}catch(e){return e instanceof ServiceError?problem(e.status,e.message):problem(503,'Database unavailable');}
}
