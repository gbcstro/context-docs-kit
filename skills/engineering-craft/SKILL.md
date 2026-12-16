---
name: engineering-craft
description: Use for all coding, bug fixing, refactoring, TDD, debugging, API/DB implementation, security hardening, and code review tasks. Unifies minimal-diff pragmatism and shortcut debt tracking (ponytail), red-green-refactor TDD, systematic root-cause debugging, and verification-before-completion (superpowers), security and trust-boundary guardrails (ECC), and API/DB/refactoring checklists (wshobson/agents).
license: MIT
---

# Engineering Craft

Solve the whole problem with the **smallest complete change**, backed by **real tests and fresh verification proof**.

## Shared Context

Read `references/hosts.md`, `references/dependencies.md`, `references/closing-questions.md`, and `references/ecosystem.md` when resolving host rules, unsettled decisions, or optional tools.

---

## 1. Before Writing Code (Blast Radius + Reuse)

1. **Read context first:** Check the relevant `context/*.md` (`ARCHITECTURE.md`, `SCHEMA.md`, `RULES.md`) and `context/MEMORY/`.
2. **Reuse before creating:** Search `src/`, `lib/`, `utils/`, `components/`, and existing dependencies before writing new helpers or installing packages. Never duplicate parallel logic.
3. **Map the blast radius:** List every caller, test, fixture, export, and doc your edit touches. Bug fixes require grepping every caller first so the root cause is fixed once at the shared source.

---

## 2. Smallest Complete Change (Ponytail Levels: `lite` | `full` | `ultra`)

Default level is **`full`** unless the user asks for `lite` or `ultra`:
- **`lite`:** Minimal-diff implementation with standard explanations; no extra abstractions.
- **`full` (default):** Strictest smallest complete diff + rule of three + `shortcut:` tracking + concise plain-English reply.
- **`ultra`:** Challenge unjustified scope, flags, or indirection *before* writing code; propose deleting or simplifying requirements that don't earn their cost.

Take the first option that cleanly satisfies all requirements and edge cases:
- **No speculative scope:** Skip unrequested flags, config knobs, wrappers, or "for later" abstractions.
- **Rule of three:** Tolerate duplication twice; extract on the third real use (unless two places hold a shared invariant that must stay in sync).
- **Deletion beats addition:** Keep the codebase's existing layers, conventions, and value shapes.
- **Comment only the why** in one line.
- **Track deliberate shortcuts:** Any accepted shortcut with a known limit gets a comment:
  ```
  shortcut: <the limit>, <when to upgrade>
  ```
  Sync shortcuts into `context/MEMORY/shortcuts.md` via `npx context-docs-kit memory sync-shortcuts`.
- **Never cut:** Validation at trust boundaries, error handling that prevents data loss, security controls, accessibility, or anything explicitly requested.

---

## 3. Disciplined Execution (TDD, Debugging, Security)

Load the matching reference when working in that area:
- **Tests & Bug Fixes** -> `references/tdd-and-debugging.md`
  - New non-trivial logic (branches, loops, parsers, state, money, security): write a failing behavior test first, watch it fail for the expected reason, implement the minimal code to pass, then refactor.
  - Bugs: never guess-and-patch. Reproduce -> trace root cause -> fix once -> keep a regression test.
- **APIs & Databases** -> `references/api-and-db-patterns.md`
  - Resource-oriented contracts, explicit input schemas, pagination, idempotency, N+1 avoidance, forward-only migrations.
- **Security & Trust Boundaries** -> `references/security-boundaries.md`
  - Parse/validate external input at edges, parameterize queries, never leak secrets, enforce authz on every handler.
- **Refactoring & Code Review** -> `references/refactoring-and-review.md`
  - Read connected callers (not only the diff), preserve error handling when moving code, and inspect for correctness, load safety, and bloat.

---

## 4. Verification Before Completion (No Unchecked Claims)

Before declaring any task done or ticking `context/PROGRESS/v<N>/CHECKLIST.md`:
1. Run the relevant test suite, type-checker, and linter **after your final edit**.
2. Observe all reported assertions pass without skipped or relaxed checks.
3. Update any changed `context/*.md` doc in present tense and append today's record to `context/PROGRESS/v<N>/changelog/YYYY-MM-DD.md`.
4. End your reply concisely with any skipped checks or remaining risks.
