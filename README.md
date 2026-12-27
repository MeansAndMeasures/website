# Means+Measures website

Public website, KC resource navigation and exports, research/artifact publishing,
contact intake, and the private Kansas notary journal. Astro renders the site on
Cloudflare Workers; `wrangler.jsonc` targets `meansandmeasures.com` and
`www.meansandmeasures.com`. Production branch: `Prime`.

## Structure

- `src/pages/`: public pages, discovery/export endpoints, intake and notary APIs.
- `src/content/` and `src/content.config.ts`: validated services, work, research
  and artifacts. Update source records rather than generated exports.
- `src/data/kcMachine.ts`, `src/lib/kcMachine.ts`, `src/lib/resourceGraph.ts`:
  journey/relationship definitions, validation and common resource representations.
- `src/components/`, `src/layouts/`, `src/styles/`: shared presentation and KC controls.
- `public/`: identity assets, documents and browser-side notary application.
- `migrations/`: D1 schema history; `tests/`: focused Node regression checks.
- `dist/`, `.astro/`, `.wrangler/`: generated output or local runtime state.

## Homepage and finder

`src/pages/index.astro` is a landing page, not an index of pages, and it is
one screen. The name and the mark hold still while the page scrolls; the
statement beside them crossfades in place, one per scroll step: the intro with
the primary action, the two principles, the two directions (each draws its
rule down or up), and the close. The halves of the tagline and a four-item
index jump to their statement; the index line fills with progress; arrow keys
step through. Behaviour is `public/lib/stage.js` (static file, CSP). Each
statement is sized to fill the visible screen. Where one cannot fit at a
readable size, and without script, the statements follow one another as
ordinary content. Do not add link
lists, tiles or a search field to it.

The finder (`src/components/SiteFinder.astro`) is opened from the header on
every page (the Find button, or `/`) and sits inline on the 404 page.

- `src/data/finder.ts`: the hand-kept routes, each with the words a person is
  likely to type. The finder lists nothing until someone types.
- `src/pages/find.json.ts`: prerendered index; adds work, research and
  artifacts from the content collections automatically. The KC directory is
  one project: it has one entry plus the crisis page, and its own pages and
  services are searched at `/kc/directory`, not here.
- `public/lib/finder.js`: matching and the combobox behaviour. A static file
  because the site CSP allows only same-origin script files and no inline
  script or style. Crisis words always put `/kc/crisis` first.
- Without script the field submits to `/sitemap`. `tests/finder.test.mjs` covers the matching rules.

`public/means-measures/assets/web/` holds 8-bit sRGB derivatives of the logo
masters for the header, icons and error page. Regenerate them from the masters
when the masters change; do not edit them by hand.

## Development and deployment

From the repository root, using Node.js 24 and npm:

```sh
git pull --ff-only origin Prime
npm run deploy
```

The root deployment command installs dependencies, builds the public Astro application and the SvelteKit administration application, and deploys both directly with Wrangler. Wrangler uses your local Cloudflare login; if necessary it prompts for authentication. There is no GitHub Actions release pipeline. `npm run build` builds both applications without publishing. `npm run setup` installs dependencies for local development; `npm run dev` starts the public site and `npm run dev:admin` starts administration from the root. The public application retains its existing D1 endpoints until their PostgreSQL replacements are implemented. Administration uses the production Hyperdrive binding.

After changing bindings, run
`npx wrangler types src/worker-configuration.d.ts --include-runtime false`.
Runtime APIs come from the pinned Workers types. Keep Cloudflare secrets out of
source and command arguments. Local bindings use local data and simulate email
unless explicitly configured as remote; a local success is not delivery evidence.

## Intake operation

`POST /api/intake` validates input and stores it in `INTAKE_DB` before sending a
notification through `INTAKE_EMAIL`. General inquiries go to
`contact@meansandmeasures.com`; procurement goes to `procurement@meansandmeasures.com`.
Sender: `website@contact.meansandmeasures.com`, using the existing enabled sending
subdomain. The submitter's address becomes Reply-To, never the envelope sender.
Inbound mailbox DNS is independent of this outgoing binding.

Migration `0006_intake_email.sql` adds notification status, message ID and timestamp.
An email failure retains the submission and records `failed`; HTTP 202 acknowledges
durable receipt. Automatic email retries are not implemented. Review pending/failed
notifications through the authenticated export or D1, and follow up manually.
`GET /api/intake/export` requires `Authorization: Bearer INTAKE_EXPORT_TOKEN` and
returns the latest 250 submissions with notification status. Keep exports private.
KC suggestions have a separate export token and review workflow.

## Notary journal

`public/notary/` contains the browser UI; 
`/api/notary/records` stores encrypted records in D1. 
Cloudflare Access login, the API's verified identity, workspace signatures and journal encryption serve different purposes. Preserve the browser's IndexedDB keys and recovery bundle; a login alone does not recover encryption keys.
KC departure only removes `kc-` preference keys and preserves journal state.
Journal migrations are `0003`–`0005`; verify production migration state before use.

## Release and contribution

Follow `AGENTS.md` and the hub's master TODO/claim workflow. Preserve existing
uncommitted work; use bounded commits and meaningful checks. Content uses stable
slugs and source references. Follow neighboring TypeScript/Astro conventions
(four-space indentation in most application files); no formatter/linter script
is configured. Explain behavior, validation and remaining limits in pull requests.

Deploy from the root using `npm run deploy`. The existing database and unrelated Workers are not reset or migrated by this command. GitHub is the source repository, not a deployment service.
