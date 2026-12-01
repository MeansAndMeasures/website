import {readIdentity,aboutContent} from "../shared/identity.mjs";
export default {async fetch(request,env){
  const p=new URL(request.url).pathname;
  if(p!=="/about"&&p!=="/about/")return new Response("Not found",{status:404});
  if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{allow:"GET, HEAD"}});
  const d=await readIdentity(env.DB);
  const source=await env.WEBSITE.fetch(new Request("https://meansandmeasures.com/about",{headers:{accept:"text/html"}}));
  if(!source.ok)return source;
  const transformed=new HTMLRewriter().on("main#main-content",{element(e){e.setInnerContent(aboutContent(d.data),{html:true});}}).transform(source);
  const headers=new Headers(transformed.headers);headers.delete("content-length");headers.delete("etag");headers.set("cache-control","no-cache");
  return new Response(request.method==="HEAD"?null:transformed.body,{status:transformed.status,headers});
}};
