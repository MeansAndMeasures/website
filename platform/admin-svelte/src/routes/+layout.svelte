<script>
  let { children } = $props();
  const navigation=[['/','Overview'],['/identity','Corporate identity'],['/records','Records'],['/users','Users'],['/site','Site maintenance'],['/audit','Audit']];
</script>
<a class="skip" href="#main">Skip to main content</a>
<header><strong>Means+Measures Administration</strong><nav aria-label="Administration"><ul>{#each navigation as item}<li><a href={item[0]}>{item[1]}</a></li>{/each}</ul></nav></header>
<main id="main" tabindex="-1">{@render children()}</main>
<footer><a href="/cdn-cgi/access/logout">Sign out</a></footer>
<style>
  :global(*){box-sizing:border-box}
  :global(body){margin:0;font:1.05rem/1.55 system-ui,sans-serif;background:var(--mm-canvas,#f4f7f8);color:var(--mm-text,#263238)}
  header,main,footer{max-width:76rem;padding:1.25rem;margin:auto}
  header{border-bottom:1px solid var(--mm-control-border,#5b6067)}
  nav ul{display:flex;flex-wrap:wrap;gap:1rem;padding:0;list-style:none}
  :global(a){color:var(--mm-link,#127290);text-underline-offset:.15em}
  .skip{position:absolute;left:-9999px}.skip:focus{left:1rem;padding:1rem;background:var(--mm-surface,#faf3e7)}
  :global(label){display:block;font-weight:600;margin-top:1rem}
  :global(input:not([type=hidden])),:global(textarea),:global(select){font:inherit;display:block;width:100%;max-width:64rem;padding:.65rem;border:1px solid var(--mm-control-border,#5b6067);background:var(--mm-surface,#faf3e7);color:inherit}
  :global(button){font:inherit;padding:.6rem 1rem;margin:.5rem 0;color:var(--mm-action,#006d75);background:transparent;border:1px solid currentColor;cursor:pointer}
  :global(table){width:100%;border-collapse:collapse}
  :global(th),:global(td){padding:.65rem;text-align:left;vertical-align:top;border-bottom:1px solid var(--mm-control-border,#5b6067);overflow-wrap:anywhere}
  :global(.scroll){overflow:auto}
  :global(pre){white-space:pre-wrap;overflow-wrap:anywhere}
  :global(h1),:global(h2){line-height:1.2}
</style>
