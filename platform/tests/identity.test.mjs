import test from "node:test";
import assert from "node:assert/strict";
import {fields,esc,parseIdentity,aboutContent,readIdentity} from "../shared/identity.mjs";
import {authenticate} from "../shared/access.mjs";
import admin from "../admin/worker.mjs";
import publication from "../publication/worker.mjs";
function sample(){return Object.fromEntries(fields.map(([key])=>[key,"Sample "+key]));}
test("every institutional field is required and retained verbatim",()=>{
  const data=sample();data.purpose="  literal text \n";
  assert.deepEqual(parseIdentity(new URLSearchParams(data)),data);
  const bad=new URLSearchParams(data);bad.delete("mission");
  assert.throws(()=>parseIdentity(bad),/Mission must contain/);
});
test("content is escaped, not executable markup",()=>{
  const data=sample();data.mission='<script>alert("x")</script>';
  assert.equal(esc(data.mission),"&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  const html=aboutContent(data);
  assert.ok(html.includes(esc(data.mission)));assert.ok(!html.includes("<script>"));
  assert.equal((html.match(/<h1 /g)||[]).length,1);
  for(const [,label] of fields.slice(1,6))assert.ok(html.includes(label));
});
test("identity queries select only the permitted draft or published pointer",async()=>{
  const db={prepare(sql){return {first:async()=>({id:sql.includes("draft_revision")?"draft":"published",content:JSON.stringify(sample())})}}};
  assert.equal((await readIdentity(db,"draft")).id,"draft");
  assert.equal((await readIdentity(db,"invalid")).id,"published");
});
test("unsigned and malformed Access assertions are rejected",async()=>{
  assert.equal(await authenticate(new Request("https://admin.meansandmeasures.com"),{}),null);
  assert.equal(await authenticate(new Request("https://admin.meansandmeasures.com",{headers:{"cf-access-jwt-assertion":"invalid.invalid.invalid"}}),{}),null);
  const r=await admin.fetch(new Request("https://admin.meansandmeasures.com/identity"),{});
  assert.equal(r.status,401);
  assert.equal(r.headers.get("content-type"),"application/problem+json");
});
test("publication cannot access other routes or accept mutations",async()=>{
  assert.equal((await publication.fetch(new Request("https://meansandmeasures.com/notary"),{})).status,404);
  assert.equal((await publication.fetch(new Request("https://meansandmeasures.com/about",{method:"POST"}),{})).status,405);
});
