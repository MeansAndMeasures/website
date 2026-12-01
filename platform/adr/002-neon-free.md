# ADR 002 — Neon Free

Accepted 2026-12-01. Neon Free is the selected managed PostgreSQL provider. Organization Means+Measures (`org-long-bird-86185866`), project Means+Measures Platform (`young-thunder-04961672`), AWS Ohio, PostgreSQL 17, database `meansandmeasures`. Production branch `br-nameless-lake-bdipxzg4`; redevelopment branch `br-bitter-band-bdqs0hmu`. Apply and test migrations on redevelopment first. Cloudflare Hyperdrive is the proposed application connectivity layer; no credentials in Git. The production database and ingress are not to be cut over until validated.
