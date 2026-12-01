# SvelteKit administration

Target implementation under ADR 001 and ADR 002. SvelteKit 3 uses the Cloudflare adapter and standard progressive form actions. PostgreSQL access is server-only via node-postgres and a Hyperdrive binding named `HYPERDRIVE`. The service module is independent of Svelte rendering and is shared by form actions and versioned HTTP endpoints.

The dedicated development role is `platform_admin_app`, scoped to the `platform` and `submissions` schemas; it is not a database owner and has no journal schema access.

Hyperdrive creation was blocked during the credential handoff. Create the configuration `meansandmeasures-admin-development` in Cloudflare using the direct (non-pooler) Neon endpoint for the redevelopment branch and the dedicated role. Disable query caching. Add the resulting non-secret configuration ID to wrangler.jsonc as a hyperdrive binding named HYPERDRIVE. Do not commit the connection string or password. No deployment is authorized by the verification workflow.

The owner-only Access application already exists. The app verifies signed Access assertions for its audience and owner email. Principal enrollment, full content/document management, live ingress controls, publication service cutover, separate journal service, and production database migration remain outstanding.

Build with Node 24. Verify dependencies and commit a generated package lock before any deployment. The CI workflow tests and builds; authenticated runtime integration still needs the Hyperdrive binding.
