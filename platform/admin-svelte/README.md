# SvelteKit administration

Target implementation under ADR 001 and ADR 002. SvelteKit 3 uses the Cloudflare adapter and standard progressive form actions. PostgreSQL access is server-only via node-postgres and a Hyperdrive binding named `HYPERDRIVE`. The service module is independent of Svelte rendering and is shared by form actions and versioned HTTP endpoints.

The dedicated application role is `platform_admin_app`, scoped to the `platform` and `submissions` schemas; it is not a database owner and has no journal schema access.

Hyperdrive creation was blocked during the credential handoff. Create the configuration `meansandmeasures-production` in Cloudflare using the direct (non-pooler) Neon endpoint for the production branch and the dedicated role. Disable query caching. Add the resulting non-secret configuration ID to wrangler.jsonc as a hyperdrive binding named HYPERDRIVE. Do not commit the connection string or password. No deployment is authorized by the verification workflow.

The owner-only Access application already exists. The app verifies signed Access assertions for its audience and owner email. Principal enrollment, full content/document management, live ingress controls, publication service cutover, separate journal service, and production release remain outstanding.

Build with Node 24. Verify dependencies and commit a generated package lock before any deployment. The CI workflow tests and builds; authenticated runtime integration still needs the Hyperdrive binding.

## Production target

The owner's instruction is: production is Prime is live is goal. Git `Prime` corresponds to the Neon `production` branch (`br-nameless-lake-bdipxzg4`), database `meansandmeasures`. The production schema and least-privilege role have been initialized and independently queried. The direct host is `ep-spring-darkness-bdk466ib.c-8.us-east-2.aws.neon.tech`. Only the permanent production Hyperdrive binding requires manual setup. The redevelopment branch is retained for engineering verification, not as a user-facing deliverable. Make bounded changes directly on Prime. Maintenance is not a mandatory staging gate; the immediate goal is the functioning live platform. Do not expose unavailable or unprotected services.
