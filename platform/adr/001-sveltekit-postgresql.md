# ADR 001 — SvelteKit and PostgreSQL

Status: accepted by the owner, 2026-12-01.

## Decision

SvelteKit is the target administrative and interactive application framework. PostgreSQL is the authoritative relational database. Astro remains available for document-oriented public publishing. Preserve the Cloudflare ingress, existing organizational identity, institutional PKI, OID, design system and standards-based independent service boundaries.

The current native HTML administration and D1 database are a transitional implementation, not the final platform. D1 is permitted for justified edge-local workloads, not as an organization-wide relational persistence constraint.

## Acceptance criteria

- Administration and application frontends can be independently replaced without rebuilding domain services.
- Documented, framework-independent interfaces support web, native and external clients.
- PostgreSQL migrations and integrity constraints are version controlled.
- Interactive forms, data grids, real-time dashboards, visual composition, rich editors, modular administration and distinct user populations are supported by the architecture. These capabilities are not all implemented yet.
- Existing public content, institutional identities, accessibility and machine-readable interfaces survive cutover.
- Single organizational sign-on for routine administration; specialized cryptographic journal authorization remains distinct.
- Preserve maintenance until tested cutover. Historical journal and submission records need not be migrated; do not erase unrelated data.

## Implementation boundaries

Select a PostgreSQL host and connection mechanism after verifying actual availability, security, cost and recovery. Do not place database credentials in source. Preserve the prior D1 prototype and legacy production deployment until replacement services pass end-to-end validation. The public account enrollment model is not yet decided.

No production deployment or PostgreSQL instance is established by this decision record.
