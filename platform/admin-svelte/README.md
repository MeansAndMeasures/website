# SvelteKit administration

Target implementation under ADR 001 and ADR 002. SvelteKit 3 uses the Cloudflare adapter and standard progressive form actions. PostgreSQL access is server-only via node-postgres and a Hyperdrive binding named `HYPERDRIVE`. The service module is independent of Svelte rendering and is shared by form actions and versioned HTTP endpoints.

The dedicated application role is `platform_admin_app`, scoped to the `platform` and `submissions` schemas; it is not a database owner and has no journal schema access.

Production Hyperdrive `meansandmeasures-website-admin` (`718ed766b23e4137bb56b38b89af5740`) was created by the owner and verified. The `HYPERDRIVE` binding is now configured in wrangler.jsonc. Credentials remain in Cloudflare; no connection string or password belongs in Git. Prime releases use the existing production Cloudflare deployment credentials after verification.

The owner-only Access application already exists. The app verifies signed Access assertions for its audience and owner email. Principal enrollment, full content/document management, live ingress controls, publication service cutover, separate journal service, and production release remain outstanding.

Build with Node 24. Verify dependencies and commit a generated package lock before any deployment. CI tests, builds, and releases the SvelteKit Worker on Prime after verification. Runtime authentication and database integration still require live verification.

## Production target

The owner's instruction is: production is Prime is live is goal. Git `Prime` corresponds to the Neon `production` branch (`br-nameless-lake-bdipxzg4`), database `meansandmeasures`. The production schema and least-privilege role have been initialized and independently queried. The direct host is `ep-spring-darkness-bdk466ib.c-8.us-east-2.aws.neon.tech`. The permanent production Hyperdrive binding is configured. The redevelopment branch is retained for engineering verification, not as a user-facing deliverable. Make bounded changes directly on Prime. Maintenance is not a mandatory staging gate; the immediate goal is the functioning live platform. Do not expose unavailable or unprotected services.
