# Design Spec, Self-Review, ADR & Micro-Step Plan Templates

Always produce, self-review, and get approval for the **Design Spec** (§1–§2) *before* writing the **Implementation Plan** (§3).

## 1. Design Spec Template (`context/PROGRESS/v<N>/specs/YYYY-MM-DD-<topic>-design.md`)

```markdown
# <Topic> — Design Spec

**Version:** v<N>
**Date:** YYYY-MM-DD
**Context docs:** `context/PRODUCT.md`, `context/ARCHITECTURE.md`

## 1. Problem, Goal & Success Criteria
- What problem this solves, the binding constraint, and measurable success criteria.

## 2. Scope & Non-Goals (YAGNI)
- **In scope:** ...
- **Explicitly out of scope:** ...

## 3. Brainstormed Approaches & Chosen Design
- **Approaches compared:** 2–3 distinct options explored during brainstorming with pros/cons.
- **Chosen mechanism:** Architecture, module boundaries, and why it fits the constraint.
- **Cost & reversal trigger:** Operational/complexity cost and what would trigger revisiting it.

## 4. Interfaces, Data Flows & Components
- Inputs, outputs, schemas, API/CLI contracts, component boundaries, or UI states (`Populated | Empty | Error`).

## 5. Edge Cases & Error Handling
- Failure modes, trust-boundary validation, and fallback behavior.

## 6. Verification Strategy
- Exact unit, integration, or browser checks that will prove the design works.
```

---

## 2. Spec Self-Review Checklist (Before Asking for Approval)

Check every line of the drafted spec before presenting it to the user:
- [ ] **No placeholders:** Zero `TBD`, `TODO`, "handle later", or empty sections.
- [ ] **No unapproved specifics:** Every limit, schema, library, or price traces to user confirmation or existing repo code.
- [ ] **Doc alignment:** Matches `context/PRODUCT.md`, `context/ARCHITECTURE.md`, `context/SCHEMA.md`, and `context/DESIGN.md` (or explicitly flags required doc updates).
- [ ] **Scope discipline:** Focused on the agreed slice without speculative extras.
- [ ] **Implementable & testable:** Interfaces, error modes, and verification checks are concrete enough to decompose directly into micro-steps.

---

## 3. Implementation Plan Template (`context/PROGRESS/v<N>/plans/YYYY-MM-DD-<feature>.md`)

Write only **after** the Design Spec is approved. Use `##` sections and `- [ ]` tasks with backticked file paths so `npx context-docs-kit canvas` parses steps, tasks, Mermaid diagrams, and impacted files accurately:

```markdown
# <Feature> Implementation Plan

**Version:** v<N>
**Spec:** `context/PROGRESS/v<N>/specs/YYYY-MM-DD-<topic>-design.md`
**Goal:** <one sentence>

## Global Constraints
- <Verbatim spec ceilings: latency, bundle size, zero-dependency, auth/tenant invariants, backward compatibility>

## Review Focus
1. <Implied failure mode #1 not directly exercised by unit tests>
2. <Implied failure mode #2 (e.g., concurrency, partial failure, migration order)>
3. <Implied failure mode #3 (e.g., trust boundary / authz bypass)>
4. <Implied failure mode #4 (e.g., stale cache / rollback behavior)>
5. <Implied failure mode #5 (e.g., cross-module contract drift)>

## Step 1: <Narrowest foundational slice>
- **Interfaces:**
  - **Consumes:** `<exact function/type/schema signature>`
  - **Produces:** `<exact exported signature / return shape>`
- [ ] Write failing behavior test in `test/<feature>.test.mjs`
- [ ] Implement minimal module in `src/<module>.mjs`
- [ ] Run `<test command>` and confirm green

## Step 2: <Integration / UI / Wiring>
- **Interfaces:**
  - **Consumes:** `<Step 1 output>`
  - **Produces:** `<route/CLI/UI contract>`
- [ ] Wire into `src/<entry>.mjs`
- [ ] Verify end-to-end behavior and edge cases
```

---

## 4. Architecture Decision Record (ADR) Checklist & Lifecycle

**Lifecycle states:** `Proposed` → `Accepted` → `Deprecated` → `Superseded` (linking the replacement ADR) | `Rejected`. Never delete an accepted ADR; supersede it cleanly.

When a spec or plan introduces a consequential technical decision (storage, auth, queue, protocol, third-party dependency):
1. **Context & Binding Constraint** — What problem and constraint force a choice now?
2. **Decision** — What was chosen (present tense, concrete, with lifecycle status)?
3. **Alternatives Considered** — 1–2 realistic runners-up and why they were rejected.
4. **Cost & Operational Burden** — Latency, money, complexity, or lock-in accepted.
5. **Reversal Trigger** — What measurable signal would trigger revisiting this choice?

Record settled architectural decisions in `context/ARCHITECTURE.md` (present tense) and log the *why* in `context/PROGRESS/v<N>/changelog/YYYY-MM-DD.md`.

---

## 5. Architecture Patterns (Clean / Hexagonal & DDD Bounded Contexts)

Apply only when `ARCHITECTURE.md` or domain complexity justifies moving above simple feature slices:
- **Dependency Rule (Clean / Hexagonal):** Domain logic depends only on domain types and narrow **Ports** (interfaces). Database drivers, HTTP clients, queues, and UI frameworks live in outer **Adapters** that implement those ports.
- **In-Memory Adapter Testability:** Because ports isolate I/O, core domain rules and state transitions can be unit-tested deterministically against fast in-memory fake adapters without spinning up external services.
- **DDD Bounded Contexts:** Keep each domain's ubiquitous language, invariants, and persistence model inside its own boundary; translate across contexts via explicit DTOs or anti-corruption layers rather than sharing mutable ORM entities.
