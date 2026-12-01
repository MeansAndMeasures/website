const bytes = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')), c=>c.charCodeAt(0));
export async function verifyAccess(request, config, fetchKeys=fetch) {
  try {
    const parts=(request.headers.get('cf-access-jwt-assertion')||'').split('.');
    if(parts.length!==3||parts.join('.').length>16000)return null;
    const head=JSON.parse(new TextDecoder().decode(bytes(parts[0])));
    const c=JSON.parse(new TextDecoder().decode(bytes(parts[1])));
    const now=Math.floor(Date.now()/1000);
    if(!config.ACCESS_ISSUER||!config.ACCESS_AUD||head.alg!=='RS256'||typeof head.kid!=='string'||c.iss!==config.ACCESS_ISSUER||!Array.isArray(c.aud)||!c.aud.includes(config.ACCESS_AUD)||typeof c.exp!=='number'||c.exp<=now||typeof c.iat!=='number'||c.iat>now+60||(c.nbf!==undefined&&(typeof c.nbf!=='number'||c.nbf>now))||typeof c.sub!=='string'||!c.sub||typeof c.email!=='string'||c.email.toLowerCase()!==config.OWNER_EMAIL?.toLowerCase())return null;
    const r=await fetchKeys(config.ACCESS_ISSUER+'/cdn-cgi/access/certs');
    if(!r.ok)return null;
    const {keys}=await r.json();
    const jwk=keys?.find(k=>k.kid===head.kid);
    if(!jwk)return null;
    const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1])))return null;
    return {issuer:c.iss,subject:c.sub,email:c.email.toLowerCase(),role:'owner'};
  }catch{return null;}
}
export function allowedMutation(request) {
  return request.headers.get('origin') === new URL(request.url).origin;
}
