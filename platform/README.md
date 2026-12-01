> **Architecture decision, 2026-12-01:** [ADR 001](adr/001-sveltekit-postgresql.md) selects SvelteKit and PostgreSQL as the target. The implementation described below is the preserved transitional prototype; it is not the target architecture.

# Means+Measures web platform redevelopment

This branch preserves the existing Astro public website and adds independently deployable native Web API Workers. The administrative app uses server-rendered semantic HTML and progressive form submission rather than adding a frontend framework before a need for it is established.

- `admin`: owner-only Cloudflare Access application; independently verifies the Access assertion and database authorization. Corporate identity editor, revisions, preview, publish, review and JSON export of submission records, and audit history.
- `publication`: internal Worker reading published identity from D1 and rendering it in the existing website shell. Public routing is not switched until validation.
- `shared`: reusable identity rendering and authentication code.
- `meansandmeasures-platform` D1: fresh journal and submission tables (existing migration schemas), identity drafts/revisions, settings, administrators, review state, audit. Legacy database remains attached to the previous website deployment pending cutover.
- `meansandmeasures-maintenance` remains the ingress layer; public maintenance stays enabled until replacement functionality and conformance are verified.

The approved institutional identity is seeded from the authoritative corporate statements. D1 revisions are the proposed operational source for dashboard-managed identity publication; the existing Git source remains the preserved baseline. Other publication content remains authoritative in Git until integrated.

The initial authorization scope is the existing owner. Public user registration, provider-side user management, GitHub publishing/release integration, arbitrary page editing, and the production notary/submission API cutover remain unfinished. Do not treat an available administrative page as proof of complete platform readiness.

No credential or private journal content belongs in this repository. The existing institutional PKI, OID, DNS, and external services are not replaced.

## Independently deployable service boundaries

The operations adapter preserves the existing submission and journal handlers, and binds them to the fresh operational database. It deliberately retires the old token-based export routes in favor of the authenticated administrative records interface when the replacement is activated. Existing clients using those exports must be accounted for before cutover.

The ingress application is configured as an independent Worker without public routes. Its tested maintenance decision is fail-closed and keeps critical resource/identity reads available. It is **not** attached to either production hostname. The original live maintenance Worker remains separate until the new service bindings, Access checks, email delivery, route behavior, and recovery procedure pass end-to-end testing.

All four applications now have versioned Wrangler configurations. The admin and publication direct deployment request was blocked before either service was uploaded; these configurations are source artifacts, not evidence of live deployment.

Existing notarial browser keys remain a separate cryptographic requirement. A fresh database does not automatically reset or recover browser-local journal identity.

The administrative user population remains owner-only until external/internal account requirements are resolved. This is not a general-purpose user directory.
