# The Three-Way Drift Scan

<!-- context-docs-kit:shared — canonical copy lives in shared/references/. Edit there, then `npm run sync`. -->

For each doc in the set, hold three sources against each other:

- **the doc** — what was decided (intent)
- **the code** — what exists (evidence)
- **`v<N>/CHECKLIST.md`** — what this version committed to (scope)

Read the doc, then read the code the table points at, then read the matching
product feature items in `v<N>/CHECKLIST.md`. A finding is any place two of
the three disagree.

**Do not scan everything at once.** Go doc by doc in dependency order, the same
way the docs were written. A `SCHEMA.md` finding often dissolves once you have
looked at `ARCHITECTURE.md`, and finding it twice wastes the user's attention.

---

## First: the kit template

Before any doc, check whether the project was bootstrapped by an older
`context-docs-kit`: `references/kit-upgrade.md`. It compares `RULES.md` §2 and the
agent file against the current template, not against the code, and reports as
its own group at the top of the report. When the agent file's
`context-docs-kit:version` stamp is older than `references/kit-changelog.md`, or
missing, also tell the user that `upgrading-context-docs` shows everything the
new kit changes and applies it in one pass.

---

## PRODUCT.md

| Read | Compare against |
|---|---|
| `README.md`, package metadata, landing copy | §1 product identity, positioning, core purpose, and named core functions/features |
| auth middleware, RBAC guards, organization/tenancy scoping | §2.3 user roles & capability matrix |
| the app's routes, navigation surfaces, screens, CLI verbs | §4.1 functional surface map — does every key surface exist? |
| onboarding routes, first-run screens, core workflows | §4.2 end-to-end user journeys — does the actual user path match? |
| feature actions, validation schemas, calculations, state machines | §4.3+ feature specs — are capabilities, business rules, and state transitions implemented as specified? |
| inputs, forms, API payloads, serializers | §4.3+ field contracts — do captured data fields and derived values match? |
| feature flags, config toggles | features claimed as shipped that are actually gated off |
| pricing/billing code, payment SDKs, tier/quota limit checks | §5 monetization, tier entitlements & usage quotas |
| platform targets, offline/sync handlers, notification & export services | §6 platform, ergonomics & touchpoints |
| analytics events, telemetry, metric collection | §7 success metrics — is anything actually measured? |
| the current checklist | does every §4 feature in scope for this version have an item? |

**What drift looks like here:** a feature in the product that the PRD never
mentions (usually scope that crept in), or a §4 feature with no code, no
checklist item and no register entry (usually scope that quietly died). Both
matter; the second is easier to miss.

User roles and field lists are the highest-value parts of
`PRODUCT.md`. Business rules or tier limits modified in code without an update
to §4 or §5 leave the product doc describing fantasy logic.

---

## GLOSSARY.md

| Read | Compare against |
|---|---|
| `SCHEMA.md` table/column/enum names, domain models, API payloads | §2–§3 canonical domain terms, actions, and lifecycle states |
| UI copy, button labels, badges, empty states, CLI commands | §2–§4 canonical nouns, verbs, roles, metrics, and units |
| code identifiers, comments, docs, and PRs | §5 aliases & terms to avoid — flag synonym drift |
| abbreviations in routes, env/config names, UI copy | §6 acronyms & abbreviations |

**What drift looks like here:** one concept called two different names across
code, schema, and UI; a new domain noun/status added in code with no entry in
`GLOSSARY.md`; or a term whose meaning shifted in the app without updating its
definition and logging why in `v<N>/changelog/`.

---

## ARCHITECTURE.md

| Read | Compare against |
|---|---|
| `package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `*.csproj` | §1.1 stack block & §1.3 approved libraries registry — every dependency of consequence named, every named one present |
| lockfile diffs since the doc's `Last updated` | libraries added without a doc change |
| workspace configs (`pnpm-workspace.yaml`, `turbo.json`, `nx.json`), real directory layout, and internal imports | §3.1 repo strategy, §3.2 approved repo tree, §3.3 package placement rules, and §3.4 module dependency direction rules |
| runtime services, processes, and RPC/event wiring | §4.1 system design principles (CAP/PACELC/ACID vs. BASE), §4.2 system diagram, §4.3 component ownership boundaries, and §4.4 inter-component communication matrix |
| client routing, rendering mode, state stores, and build/bundle scripts | §5 client & frontend architecture |
| API route handlers, OpenAPI/GraphQL/tRPC/gRPC schemas, response envelopes, pagination, validation, rate limiters, and WebSockets/SSE | §6 API structure & backend architecture |
| DB client, connection pooler config, ORM, migration tooling, sync/conflict code, and full-text/vector search indexes | §7 database & data storage architecture |
| Redis/Valkey/Memcached/CDN/client caching code, key prefixes, TTLs, and mutation invalidation hooks | §8 caching architecture |
| queue brokers (BullMQ, SQS, RabbitMQ, Kafka, Inngest), pub/sub topics, worker concurrency, retries, DLQs, and cron schedules | §9 queues, pub/sub, background workers & event architecture |
| S3/R2/GCS/Supabase storage SDKs, presigned upload/download flows, MIME/size checks, media processing, quota enforcement, and CDN headers | §10 file storage, media processing & CDN architecture |
| inbound/outbound webhook routes, HMAC signature verification, event deduplication, third-party SDKs, and email/push/SMS dispatchers | §11 webhooks, third-party integrations & notification architecture |
| auth provider SDKs, JWT/session cookie config, refresh rotation, RBAC/ABAC/RLS guards, CORS/CSP/CSRF middleware, and `.env.example` | §12 authentication, authorization & security architecture |
| `Dockerfile*`, `docker-compose*.yml`, cloud compute manifests, VPC/ingress/load-balancer configs | §13 containers, cloud infrastructure & networking |
| `terraform/`, `*.tf`, `opentofu/`, `pulumi/`, `sst.config.*`, `cdk.json`, `fly.toml`, `render.yaml`, `.github/workflows/`, CI/CD & rollback scripts | §14 Infrastructure as Code (IaC), environments & CI/CD deployment architecture, plus §2's constraint resolution if build/infra-related |
| API/DB timeout settings, auto-scaling configs, replica/pooling setup, backup schedules, and load test thresholds | §15 target response times (`p50`/`p95`/`p99`), throughput budgets, scaling triggers, and HA/RPO/RTO targets |
| logger config, OpenTelemetry/Sentry setup, `/healthz` & `/readyz` routes, and test runner configs | §16 observability, error handling & testing architecture |

**The highest-value check in the whole scan:** a service in compose/IaC, a
queue/cache/storage client, or a dependency in the manifest that appears nowhere
in the doc. That is an architectural decision made inline — exactly what
`RULES.md` §2 rule 2 exists to prevent — and it is where the doc becomes
actively misleading rather than merely incomplete.

**Also check §2, the binding constraint.** Constraints expire: a team grows, a
budget arrives, a Mac gets bought. A resolved constraint whose mechanism is still
described as necessary sends every future decision down a path nobody needs
anymore. Ask; do not assume it still binds.

**And check the artifacts.** §3.2's tree and §4.2's diagram were approved as
pictures at the bootstrap gate. A tree that no longer matches `ls`, or a diagram
missing a new queue, cache, or storage bucket, is drift with a high blast radius,
because it is the thing a new contributor trusts first.

---

## SCHEMA.md

| Read | Compare against |
|---|---|
| `prisma/schema.prisma`, `drizzle/`, `models/`, entity classes | the entity list — every table present in both |
| `migrations/`, `*.sql`, migration history | columns, types, nullability, defaults |
| index definitions | §on indexes |
| foreign keys and `onDelete` behaviour | stated delete behaviour — this is the one most often silently wrong |
| `PRODUCT.md` §4 field lists | every product field has a home: column, derived value, or parked question |

**What drift looks like here:** a migration applied that the doc never absorbed.
Check the migration directory against the doc's `Last updated` — anything newer
is unreviewed by definition.

Delete behaviour deserves its own pass. `onDelete: cascade` in code against
"soft delete, history retained" in the doc is a data-loss bug that reads as a
documentation nit.

If the project keeps two schemas in lockstep (local and server), check both, and
check that they still agree with each other.

---

## DESIGN.md

| Read | Compare against |
|---|---|
| the design token file, theme config, CSS variables | color palette ramps, semantic token taxonomy, surface hierarchy, and contrast/pairing rules |
| font loading, type scale config, typography constants | the typography ramp (Display through Code), font families, weights, and line heights |
| spacing/padding/margin constants, radius values | spacing scale, border radius scale, and elevation/shadow tokens |
| layout grid, responsive breakpoint config, container rules | responsive breakpoints, container max-widths, and layout grid system |
| navigation bar, header, sidebar, and layout frame components | app shell architecture, navbar anatomy, sidebar (if any), and mobile navigation behavior |
| UI components (buttons, inputs, cards, tables, badges, avatars) | component specs — variants, sizes, and interactive states (default, hover, active, focus-visible, disabled, loading) |
| modal, drawer, dropdown, tooltip, popover, toast, alert components | overlay system contracts (backdrop, dismiss, focus trap, stacking/z-index hierarchy) |
| empty state, error state, loading state patterns | standard component empty states, skeleton shimmer loader patterns, and error fallbacks |
| CSS transitions, keyframe animations, motion libraries | animation system (duration tokens, easing curves, per-component table, reduced-motion handling) |
| icon usage and library | icon set, default sizes, stroke weight, color inheritance |

**What drift looks like here:** raw hex values scattered in components instead of semantic tokens, broken WCAG AA contrast ratios, navbar components missing mobile collapse or active indicators, components with missing interactive or loading/error states, overlay implementations that bypass placement or z-index rules, dropdown menus without keyboard navigation or ARIA, toast notifications with inconsistent timing or positioning, and animation durations or easing that diverge from the token system.

---

## RULES.md

| Read | Compare against |
|---|---|
| `.eslintrc*`, `eslint.config.*`, `.prettierrc*`, `ruff.toml`, `tsconfig*.json` | §5 language & style — is the strictness the doc claims actually enabled? |
| `.github/workflows/`, `.husky/`, `lint-staged` | every rule's stated enforcement path — is the check that enforces it still there? |
| recent git history | §6 git workflow — branch naming and commit style in practice, not in aspiration |
| test files and coverage | §7 testing conventions — is the stated standard the standard being held? |
| `.gitignore`, tracked files | §8 secrets. **Report a tracked secret immediately and prominently, before anything else in the report.** |
| the migration commands actually used | §9 |
| the code at the seams §4's examples describe | do the worked examples still compile and still describe the real structure? |
| `RULES.md` §2 and `AGENTS.md` | **Kit template check** (`references/kit-upgrade.md`): §2.1 Skill Usage and §2.2 Output Style present verbatim; the eleven rules under §2.3 (with 4-layer UI craft, Beat-Sheet Video/Media Gate, Playwright `webapp-testing`, and 30-day changelog compaction); `AGENTS.md` carrying the current §2 between its markers and the `## Team Skill Ecosystem` routing table from `references/agent-file.md` |

**Two checks unique to this doc:**

**Enforcement paths that have gone.** A rule whose CI check was deleted is now
decoration, and the doc still claims it is enforced. That is worse than an
unenforced rule honestly labelled.

**Worked examples that have rotted.** §4's examples reference real files and real
structures. When the code moves, an example can end up describing a seam that no
longer exists — and an example that is wrong teaches the wrong thing more
effectively than no example at all. Re-render it against the current code and
show the user, or park the principle.

---

## v<N>/CHECKLIST.md

| Read | Compare against |
|---|---|
| `§1` version goal | does it still match what this version is delivering? |
| each product feature's **Use case** and **How it works** bullets | the approved docs and the real app/code that deliver them |
| each `### Setup & foundation` one-liner | whether the simple setup outcome actually works |
| unticked items | is anything already done? |
| ticked items | is anything **no longer** true — a regression, or a feature removed? |
| `§4` provisional decisions | is each still the decision in force in the matching doc? has the code settled one — or quietly departed from one? |

**A ticked item that has regressed is the most damaging state in the file**,
because it is the one nobody re-checks. If evidence for a ticked criterion has
disappeared, report it as CRITICAL.

**A §4 entry the code has silently departed from is the second.** The register
says the decision in force is X, the code does Y, and the doc still says X. That
is a decision made inline without going through the change protocol — report it
as CRITICAL, not as a stale register entry.

---

## Reporting order

Report by severity, not by doc:

**CRITICAL** — a doc asserts something the code contradicts; a tracked secret; a
ticked criterion that has regressed; a delete behaviour mismatch.

**MAJOR** — a library, service or entity in the code that no doc mentions; an
enforcement path that has disappeared; an architecture artifact that no longer
matches disk; a worked example that no longer compiles.

**MINOR** — stale wording; an unticked item that is met; numbering; a `§1` goal
line that drifted slightly; a §4 entry whose question is settled in practice
but not yet retired.

Any `Open Questions` section, `TBD`, or `to be decided` surviving in a doc is
**MAJOR** — a hole left where a decision belongs, per
`references/closing-questions.md`.

Every finding carries its evidence — file and line, manifest entry, migration
name. A finding the user cannot verify in ten seconds is a finding they cannot
act on.
