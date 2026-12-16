# API & Database Patterns

*(For input validation, AuthZ, uploads, CSRF, SSRF, and secrets, see `references/security-boundaries.md`.)*

## 1. REST API Design & Versioning

- Use consistent resource nouns, explicit HTTP status codes, and stable error envelopes (`code`, `message`, `details`).
- Enforce bounded pagination (`limit` + opaque `cursor` preferred over deep `OFFSET`) on list endpoints — never unbounded `SELECT *`.
- Make state-mutating webhooks and payment/job endpoints idempotent via `Idempotency-Key` headers or deduplication records.
- **API Versioning:** Prefer additive, backward-compatible evolution first (new optional fields). When a breaking contract change is unavoidable, use explicit URI versioning (`/v1/`, `/v2/`) or header/media-type versioning with a documented deprecation header (`Deprecation`, `Sunset`) and migration window.

---

## 2. GraphQL API Patterns (When Used)

- **Prevent N+1:** Batch every nested field resolver through per-request **DataLoaders** (never issue per-item DB queries inside field resolvers).
- **Pagination:** Use Relay-style cursor connections (`edges { node cursor }`, `pageInfo { hasNextPage endCursor }`) with enforced `first`/`last` upper bounds.
- **Query protection:** Enforce maximum query depth, query complexity cost budgets, and disable introspection in production if the schema is private.

---

## 3. PostgreSQL & Relational Table Design

- **Types:** Use `TIMESTAMPTZ` (never bare `TIMESTAMP`), `NUMERIC(p,s)` or integer minor units for money (never `FLOAT`/`DOUBLE`), `TEXT` over arbitrary `VARCHAR(N)` unless a domain length constraint applies, and `BIGINT GENERATED ALWAYS AS IDENTITY` or UUIDv7 for primary keys.
- **Foreign keys & indexes:** PostgreSQL does **not** auto-index foreign key columns — add explicit B-tree indexes on FK columns used in joins/deletes, and declare explicit `ON DELETE` behavior (`CASCADE`, `RESTRICT`, `SET NULL`).
- **Constraints:** Use `UNIQUE NULLS NOT DISTINCT` (PG 15+) when nullable columns should allow at most one `NULL`, `CHECK` constraints for domain invariants, and `EXCLUDE USING gist` for non-overlapping time ranges/bookings.
- **Query performance:** Eliminate N+1 queries with explicit joins/batching and add composite/partial indexes matching real `WHERE`, `JOIN`, and `ORDER BY` predicates.

---

## 4. Database Migration Discipline

- Keep migrations forward-only and reviewable; never edit an already-applied migration in shared environments.
- For zero-downtime column renames, type changes, or drops, follow **expand -> migrate -> contract** across separate deploys (add new column → dual-write & backfill → switch reads → drop old column).
- Use `CREATE INDEX CONCURRENTLY` on large live tables so writes are not blocked.
- Update `context/SCHEMA.md` in lockstep with every schema migration.
