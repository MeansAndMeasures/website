import { env } from 'cloudflare:workers';
import { error,fail,redirect } from '@sveltejs/kit';
import {withDb} from '../../lib/server/db.js';
import {fields,getOverview,getIdentity,changeIdentity,getRecords,reviewRecord,getAudit,getUsers,ServiceError} from '../../lib/server/services.js';
export async function load({params,locals,url}){
  const section=params.section||'overview',user=locals.user;
  if(!['overview','identity','records','audit','users','site'].includes(section))error(404,'Not found');
  try{return await withDb(env.HYPERDRIVE,async db=>{
    let result;
    if(section==='overview'||section==='site')result=await getOverview(db,user);
    if(section==='identity')result=await getIdentity(db,user);
    if(section==='records')result=await getRecords(db,user,{kind:url.searchParams.get('kind')||'intake',before:url.searchParams.get('before'),search:url.searchParams.get('search')||'',id:url.searchParams.get('id')});
    if(section==='audit')result=await getAudit(db,user);
    if(section==='users')result=await getUsers(db,user);
    return {section,result,user,fields,kind:url.searchParams.get('kind')||'intake',search:url.searchParams.get('search')||''};
  });}catch(e){if(e instanceof ServiceError)error(e.status,e.message);error(503,'Administrative database unavailable.');}
}
export const actions={default:async({request,params,locals})=>{
  let target;
  try{
    const form=await request.formData();
    if(params.section==='identity'){
      await withDb(env.HYPERDRIVE,db=>changeIdentity(db,locals.user,{action:form.get('action'),expected:form.get('expected'),revision:form.get('revision'),content:Object.fromEntries(fields.map(([key])=>[key,form.get(key)]))}));target='/identity';
    }else if(params.section==='records'){
      const kind=String(form.get('kind')),id=String(form.get('id'));
      await withDb(env.HYPERDRIVE,db=>reviewRecord(db,locals.user,{kind,id,status:form.get('status')}));target='/records?kind='+encodeURIComponent(kind)+'&id='+encodeURIComponent(id);
    }else return fail(400,{message:'Unknown action.'});
  }catch(e){return fail(e instanceof ServiceError?e.status:503,{message:e instanceof ServiceError?e.message:'Database operation unavailable.'});}
  redirect(303,target);
}};
