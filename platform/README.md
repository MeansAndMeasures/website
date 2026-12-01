# Means+Measures web platform redevelopment

This branch preserves the existing Astro public website and adds independently deployable native Web API Workers. The administrative app uses server-rendered semantic HTML and progressive form submission rather than adding a frontend framework before a need for it is established.

- `admin`: owner-only Cloudflare Access application; independently verifies the Access assertion and database authorization. Corporate identity editor, revisions, preview, publish, review and JSON export of submission records, and audit history.
- `publication`: internal Worker reading published identity from D1 and rendering it in the existing website shell. Public routing is not switched until validation.
- `shared`: reusable identity rendering and authentication code.
- `meansandmeasures-platform` D1: fresh journal and submission tables (existing migration schemas), identity drafts/revisions, settings, administrators, review state, audit. Legacy database remains attached to the previous website deployment pending cutover.
- `meansandmeasures-maintenance` remains the ingress layer; public maintenance stays enabled until replacement functionality and conformance are verified.

The approved institutional identity is seeded from the authoritative corporate statements. D1 revisions are the proposed operational source for dashboard-managed identity publication; the existing Git source remains the preserved baseline. Other publication content remains authoritative in Git until integrated.

The initial authorization scope is the existing owner. Public user registration, provider-side user management, GitHub publishing/release integration, arbitrary page editing, and the new notary/submission API cutover are not implemented by this first increment. Do not treat an available administrative page as proof of complete platform readiness.

No credential or private journal content belongs in this repository. The existing institutional PKI, OID, DNS, and external services are not replaced.
