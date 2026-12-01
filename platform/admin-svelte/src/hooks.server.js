import { env } from 'cloudflare:workers';
import { verifyAccess,allowedMutation } from './lib/server/access.js';
export async function handle({event,resolve}){
  const user=await verifyAccess(event.request,env);
  const denied=(status,title)=>new Response(JSON.stringify({type:'about:blank',title,status}),{status,headers:{'content-type':'application/problem+json','cache-control':'no-store','x-robots-tag':'noindex'}});
  if(!user)return denied(401,'Unauthorized');
  if(!['GET','HEAD','OPTIONS'].includes(event.request.method)&&!allowedMutation(event.request))return denied(403,'Cross-origin changes prohibited');
  event.locals.user=user;
  const response=await resolve(event);
  const h=new Headers(response.headers);h.set('cache-control','no-store');h.set('x-robots-tag','noindex');h.set('x-content-type-options','nosniff');h.set('referrer-policy','no-referrer');h.set('x-frame-options','DENY');
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers:h});
}
