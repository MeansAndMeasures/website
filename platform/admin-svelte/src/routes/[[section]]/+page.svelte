<script>
  import { enhance } from '$app/forms';
  let { data, form } = $props();
  const titles={overview:'Overview',identity:'Corporate identity',records:'Records',users:'Users',site:'Site maintenance',audit:'Audit history'};
  let preview = $state('none');
  let pending = $state(false);
  const enhanced=()=>{pending=true;return async({update})=>{try{await update();}finally{pending=false;}}};
</script>
<svelte:head><title>{titles[data.section]} | Means+Measures Administration</title><meta name="robots" content="noindex"></svelte:head>
<h1>{titles[data.section]}</h1>
{#if form?.message}<p role="alert">{form.message}</p>{/if}
{#if pending}<p role="status">Saving…</p>{/if}
{#if data.section==='overview'}
  <p>Signed in as {data.user.email}</p><p>Replacement platform: {data.result.maintenance ? 'maintenance' : 'open'}</p>
  <dl><dt>Intake submissions</dt><dd>{data.result.intake}</dd><dt>Civic suggestions</dt><dd>{data.result.suggestions}</dd></dl>
  <p><a href="/identity">Manage institutional statements</a></p><p><a href="/records">Review operational records</a></p>
{:else if data.section==='identity'}
  <p>Draft: {data.result.draft_revision}</p><p>Published revision: {data.result.published_revision}</p>
  <form method="POST" use:enhance={enhanced}>
    <input type="hidden" name="action" value="save"><input type="hidden" name="expected" value={data.result.draft_revision}>
    {#each data.fields as [key,label]}<label for={key}>{label}</label><textarea id={key} name={key} required maxlength="12000" rows={key==='vision'||key==='mission'?6:3} value={data.result.content[key]}></textarea>{/each}
    <button disabled={pending}>Save draft</button>
  </form>
  <form method="POST" use:enhance={enhanced}><input type="hidden" name="action" value="publish"><input type="hidden" name="expected" value={data.result.draft_revision}><button disabled={pending}>Set saved draft as published revision</button></form>
  <p>The public site will consume the published revision after validated integration.</p>
  <button type="button" onclick={()=>preview=preview==='draft'?'none':'draft'} aria-expanded={preview==='draft'}>Preview saved draft</button>
  <button type="button" onclick={()=>preview=preview==='published'?'none':'published'} aria-expanded={preview==='published'}>Preview published revision</button>
  {#if preview!=='none'}<section aria-label="Identity preview"><h2>{preview==='draft'?'Saved draft':'Published revision'}</h2>{#each data.fields as [key,label]}<h3>{label}</h3><p>{(preview==='draft'?data.result.content:data.result.published)[key]}</p>{/each}</section>{/if}
  <h2>Revision history</h2><div class="scroll"><table><thead><tr><th scope="col">Created</th><th scope="col">Actor</th><th scope="col">Revision</th><th scope="col">Restore</th></tr></thead><tbody>{#each data.result.history as row}<tr><td>{row.created_at}</td><td>{row.actor}</td><td>{row.id}</td><td><form method="POST" use:enhance={enhanced}><input type="hidden" name="action" value="restore"><input type="hidden" name="expected" value={data.result.draft_revision}><input type="hidden" name="revision" value={row.id}><button disabled={pending}>Restore as draft</button></form></td></tr>{/each}</tbody></table></div>
{:else if data.section==='records'}
  <p><a href="/records?kind=intake">Intake</a> · <a href="/records?kind=suggestion">Suggestions</a></p>
  {#if data.result.record}
    <dl>{#each Object.entries(data.result.record) as [key,value]}<dt>{key.replaceAll('_',' ')}</dt><dd><pre>{value??''}</pre></dd>{/each}</dl>
    <form method="POST" use:enhance={enhanced}><input type="hidden" name="kind" value={data.kind}><input type="hidden" name="id" value={data.result.record.id}><label for="status">Review status</label><select id="status" name="status" value={data.result.record.review_status}>{#each ['new','reviewed','resolved'] as status}<option value={status}>{status}</option>{/each}</select><button disabled={pending}>Save status</button></form>
  {:else}
    <form method="GET"><input type="hidden" name="kind" value={data.kind}><label for="search">Search subject or message</label><input id="search" name="search" value={data.search} maxlength="200"><button>Search</button></form>
    {#if data.result.records.length}<div class="scroll"><table><thead><tr><th scope="col">ID</th><th scope="col">Received</th><th scope="col">Subject</th><th scope="col">Status</th></tr></thead><tbody>{#each data.result.records as row}<tr><td><a href={'/records?kind='+data.kind+'&id='+row.id}>{row.id}</a></td><td>{row.submitted_at}</td><td>{row.subject}</td><td>{row.review_status}</td></tr>{/each}</tbody></table></div>{:else}<p>No records found.</p>{/if}
    {#if data.result.next}<p><a href={'/records?kind='+data.kind+'&search='+encodeURIComponent(data.search)+'&before='+data.result.next}>Next page</a></p>{/if}
  {/if}
{:else if data.section==='users'}
  <p>Current administrator: {data.user.email}. Initial authorization is enforced through Cloudflare Access and signed identity verification.</p>
  <h2>Application principals</h2>
  {#if data.result.length}<ul>{#each data.result as row}<li>{row.email}: {row.roles.join(', ')||'No assigned roles'} ({row.enabled?'enabled':'disabled'})</li>{/each}</ul>{:else}<p>No additional principals enrolled.</p>{/if}
{:else if data.section==='site'}
  <p>Replacement maintenance setting: {data.result.maintenance?'enabled':'disabled'}.</p><p>Production ingress is independent and remains in maintenance until validated release. Cutover controls are not enabled.</p><p><a href="https://meansandmeasures.com/">Public website</a> · <a href="https://github.com/MeansAndMeasures/website/tree/platform-redevelopment">Source</a></p>
{:else if data.section==='audit'}
  {#if data.result.length}<div class="scroll"><table><thead><tr><th scope="col">Time</th><th scope="col">Actor</th><th scope="col">Action</th><th scope="col">Object</th><th scope="col">Detail</th></tr></thead><tbody>{#each data.result as row}<tr><td>{row.occurred_at}</td><td>{row.actor}</td><td>{row.action}</td><td>{row.object_id}</td><td><pre>{JSON.stringify(row.detail)}</pre></td></tr>{/each}</tbody></table></div>{:else}<p>No administrative changes recorded.</p>{/if}
{/if}
