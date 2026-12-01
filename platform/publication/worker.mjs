import {readIdentity,esc} from "../shared/identity.mjs";
// The published text is managed in D1. Preserve the legacy About shell and all
// unrelated content; do not replace the whole main element.
export default {async fetch(request,env){
  const p=new URL(request.url).pathname;
  if(p!=="/about"&&p!=="/about/")return new Response("Not found",{status:404});
  if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{allow:"GET, HEAD"}});
  const {data:d}=await readIdentity(env.DB);
  const source=await env.WEBSITE.fetch(new Request("https://meansandmeasures.com/about",{headers:{accept:"text/html"}}));
  if(!source.ok)return source;
  const map=[
    ['section[aria-labelledby="about-title"] .hero-title',d.motto],
    ['section[aria-labelledby="about-purpose"] .measure > p',d.purpose],
    ['section[aria-labelledby="about-vision"] .measure > p',d.vision],
    ['section[aria-labelledby="about-mission"] .measure > p',d.mission],
    ['section[aria-labelledby="about-byline"] .measure > p strong',d.byline],
    ['section[aria-labelledby="about-directions"] .measure > p:first-of-type strong',d.tagline],
    ['section[aria-labelledby="about-directions"] .measure > p:nth-of-type(2)',d.doctrine3],
    ['section[aria-labelledby="about-directions"] .measure > p:nth-of-type(3)',d.doctrine4]
  ];
  const rewriter=new HTMLRewriter();
  for(const [selector,value] of map)rewriter.on(selector,{element(e){e.setInnerContent(value);}});
  rewriter.on('section[aria-labelledby="about-byline"] .principles',{element(e){
    e.setInnerContent('<dt>Equity of means</dt><dd>'+esc(d.doctrine1.replace(/^Equity of means\s*[–—-]\s*/,""))+'</dd><dt>Equality of measures</dt><dd>'+esc(d.doctrine2.replace(/^Equality of measures\s*[–—-]\s*/,""))+'</dd>',{html:true});
  }});
  const transformed=rewriter.transform(source);
  const headers=new Headers(transformed.headers);headers.delete("content-length");headers.delete("etag");headers.set("cache-control","no-cache");
  return new Response(request.method==="HEAD"?null:transformed.body,{status:transformed.status,headers});
}};
