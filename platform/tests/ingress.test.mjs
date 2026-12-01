import test from "node:test";
import assert from "node:assert/strict";
import ingress,{decide} from "../ingress/worker.mjs";
test("maintenance blocks public writes, regular pages and journal access",()=>{
 for(const [p,m] of [["/","GET"],["/about","GET"],["/api/intake","POST"],["/notary","GET"],["/api/notary/records","GET"]])assert.equal(decide(p,m,true),"maintenance");
});
test("critical public resources survive maintenance, not similarly named routes",()=>{
 for(const p of ["/kc/crisis","/es/kc/crisis/","/kc/crisis.json","/.well-known/did.json","/oid","/means-measures/means-measures.css"])assert.equal(decide(p,"GET",true),"website");
 assert.equal(decide("/kc/crisis-other","GET",true),"maintenance");
 assert.equal(decide("/.well-known/did.json","POST",true),"maintenance");
});
test("open ingress selects independent services while preserving existing publication routes",()=>{
 assert.equal(decide("/about","GET",false),"publication");
 assert.equal(decide("/api/intake","POST",false),"operations");
 assert.equal(decide("/api/notary/records","GET",false),"operations");
 assert.equal(decide("/research/example","GET",false),"website");
});
test("database failure defaults to unavailable rather than opening the site",async()=>{
 const r=await ingress.fetch(new Request("https://meansandmeasures.com/about"),{DB:{prepare(){throw Error("unavailable")}}});
 assert.equal(r.status,503);
 assert.equal(r.headers.get("cache-control"),"no-store");
});
