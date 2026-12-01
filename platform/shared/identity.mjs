export const fields = [
  ["motto","Motto"],["purpose","Purpose"],["vision","Vision"],["mission","Mission"],
  ["byline","Governing byline"],["tagline","Tagline"],["doctrine1","Equity of means"],
  ["doctrine2","Equality of measures"],["doctrine3","Institutional responsibility"],["doctrine4","Constituent authority"]
];
export const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function parseIdentity(form) {
  return Object.fromEntries(fields.map(([key,label])=>{
    const value=form.get(key);
    if(typeof value!=="string"||!value.trim()||value.length>12000)throw new Error(label+" must contain 1–12,000 characters.");
    return [key,value];
  }));
}
export function aboutContent(d) {
  const section=(key,title)=>'<section class="section section--compact" aria-labelledby="about-'+key+'"><div class="measure"><h2 id="about-'+key+'">'+esc(title)+'</h2><p>'+esc(d[key])+'</p></div></section>';
  return '<section class="section" aria-labelledby="about-title"><div class="measure"><h1 id="about-title">About Means+Measures</h1><p>Motto</p><p class="hero-title">'+esc(d.motto)+'</p><hr class="gold-bar"><nav aria-label="On this page"><ul>'+[["purpose","Purpose"],["vision","Vision"],["mission","Mission"],["byline","Governing byline"],["directions","Tagline"],["entity","Institutional identities"]].map(([k,t])=>'<li><a href="#about-'+k+'">'+esc(t)+'</a></li>').join("")+'</ul></nav></div></section>'+
  section("purpose","Purpose")+section("vision","Vision")+section("mission","Mission")+
  '<section class="section section--compact" aria-labelledby="about-byline"><div class="measure"><h2 id="about-byline">Governing byline</h2><p><strong>'+esc(d.byline)+'</strong></p><p>'+esc(d.doctrine1)+'</p><p>'+esc(d.doctrine2)+'</p></div></section>'+
  '<section class="section section--compact" aria-labelledby="about-directions"><div class="measure"><h2 id="about-directions">Tagline</h2><p><strong>'+esc(d.tagline)+'</strong></p><p>'+esc(d.doctrine3)+'</p><p>'+esc(d.doctrine4)+'</p></div></section>'+
  '<section class="section section--compact" aria-labelledby="about-entity"><div class="measure"><h2 id="about-entity">Institutional identities</h2><dl class="entry-meta"><dt>Public name</dt><dd>Means+Measures</dd><dt>Legal name</dt><dd>Means and Measures LLC</dd><dt>Entity type</dt><dd>Missouri limited liability company</dd><dt>Historical public identity</dt><dd>CivicBrands</dd><dt>EIN</dt><dd>39-2829761</dd><dt>Official domain</dt><dd><a href="https://meansandmeasures.com">meansandmeasures.com</a></dd><dt>Decentralized identifier</dt><dd><a href="https://meansandmeasures.com/.well-known/did.json">did:web:meansandmeasures.com</a></dd><dt>Private enterprise number</dt><dd>64875</dd><dt>Enterprise object identifier</dt><dd>1.3.6.1.4.1.64875</dd><dt>Root certificate authority</dt><dd>Means+Measures Root CA 01</dd><dt>Issuing certificate authority</dt><dd>Means+Measures AD Issuing CA 01</dd></dl><p>See <a href="https://meansandmeasures.com/procurement">procurement</a> and the <a href="https://meansandmeasures.com/brand">brand reference</a> for additional information.</p></div></section>';
}
export async function readIdentity(db,kind="published") {
  const col=kind==="draft"?"draft_revision":"published_revision";
  const row=await db.prepare("SELECT r.id,r.content,r.created_at FROM documents d JOIN document_revisions r ON r.id=d."+col+" WHERE d.slug='identity'").first();
  if(!row)throw new Error("Identity document is unavailable.");
  return {...row,data:JSON.parse(row.content)};
}
