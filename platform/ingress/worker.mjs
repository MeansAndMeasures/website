// Replacement ingress. Do not attach to production before end-to-end validation.
// If configuration is unavailable, fail closed into maintenance.
const isPrefix=(p,s)=>p===s||p.startsWith(s+"/");
export function decide(path,method,maintenance){
  const read=method==="GET"||method==="HEAD";
  const p=path.replace(/\/$/,"")||"/";
  if(read&&(isPrefix(p,"/.well-known")||["/oid","/oid.md","/oid.html","/robots.txt","/kc/crisis","/es/kc/crisis","/kc/crisis.json","/kc/crisis.txt"].includes(p)||isPrefix(p,"/means-measures")||isPrefix(p,"/lib")||isPrefix(p,"/_astro")))return "website";
  // Keep the current journal offline during redevelopment. Existing Access
  // routes must be validated against the new journal before cutover.
  if(maintenance)return "maintenance";
  if(isPrefix(p,"/api/notary")||["/api/intake","/api/kc-suggest","/api/intake/export","/api/kc-suggest/export"].includes(p))return "operations";
  if(p==="/about"&&read)return "publication";
  return "website";
}
function maintenanceResponse(request){
  const body='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Maintenance | Means+Measures</title><link rel="stylesheet" href="/means-measures/means-measures.css"></head><body class="mm"><main style="max-width:44rem;margin:10vh auto;padding:1.5rem"><h1>Temporarily unavailable.</h1><p>Means+Measures is undergoing maintenance and redevelopment.</p><p><a href="/kc/crisis">Essential crisis resources remain available.</a></p><p><a href="mailto:contact@meansandmeasures.com">Contact Means+Measures</a></p><p>for the commons</p></main></body></html>';
  return new Response(request.method==="HEAD"?null:body,{status:503,headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-robots-tag":"noindex","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'"}});
}
export default {async fetch(request,env){
  let maintenance=true;
  try{maintenance=(await env.DB.prepare("SELECT value FROM settings WHERE key='maintenance'").first())?.value!=="false";}catch{}
  const target=decide(new URL(request.url).pathname,request.method,maintenance);
  if(target==="maintenance")return maintenanceResponse(request);
  if(target==="operations")return env.OPERATIONS.fetch(request);
  if(target==="publication")return env.PUBLICATION.fetch(request);
  return env.WEBSITE.fetch(request);
}};
