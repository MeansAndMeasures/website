const issuer="https://civicbrands.cloudflareaccess.com";
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0));
export async function authenticate(request,env){
  try{
    const parts=(request.headers.get("cf-access-jwt-assertion")||"").split(".");
    if(parts.length!==3)return null;
    const header=JSON.parse(new TextDecoder().decode(bytes(parts[0])));
    const claims=JSON.parse(new TextDecoder().decode(bytes(parts[1])));
    const now=Math.floor(Date.now()/1000);
    if(header.alg!=="RS256"||typeof header.kid!=="string"||claims.iss!==issuer||!Array.isArray(claims.aud)||!claims.aud.includes(env.ACCESS_AUD)||typeof claims.exp!=="number"||claims.exp<=now||typeof claims.iat!=="number"||claims.iat>now+60||(claims.nbf!==undefined&&(typeof claims.nbf!=="number"||claims.nbf>now))||typeof claims.email!=="string")return null;
    const response=await fetch(issuer+"/cdn-cgi/access/certs");
    if(!response.ok)return null;
    const {keys}=await response.json();
    const jwk=keys?.find(k=>k.kid===header.kid);
    if(!jwk)return null;
    const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,bytes(parts[2]),new TextEncoder().encode(parts[0]+"."+parts[1])))return null;
    const email=claims.email.toLowerCase();
    const user=await env.DB.prepare("SELECT email,role FROM administrators WHERE email=? AND enabled=1").bind(email).first();
    return user||null;
  }catch{return null;}
}
