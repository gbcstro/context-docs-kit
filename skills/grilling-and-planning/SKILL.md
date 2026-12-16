---
name: grilling-and-planning
description: Use before starting any new feature, architecture decision, spec, or multi-step implementation, or whenever requirements are ambiguous. Combines Socratic brainstorming, Size-the-Work fast path, Play It Back summaries, 2-3 approach comparisons, mandatory design specs with spec self-review before plans, single-question decision-tree interrogation (grill-me), interactive HTML Spec/Plan/Wireframe Canvas review (npx context-docs-kit canvas), ADR/Clean Architecture patterns, git worktree isolation, and two-stage subagent-driven execution.
license: MIT
---

# Grilling and Planning

Never jump from a vague prompt into a plan, and never jump from a brainstorm into code without a **Design Spec first**. Brainstorm and grill one question at a time, compare 2–3 candidate approaches, lock and review the **Design Spec**, and only then break the approved spec into a micro-step **Implementation Plan**.

## When to Use

- Any new feature, ambiguous requirement, product change, or architecture decision
- Before writing a design spec (`context/PROGRESS/v<N>/specs/`) or implementation plan (`context/PROGRESS/v<N>/plans/`)
- When comparing competing approaches or isolating risky changes in a git worktree
- Skip only for trivial, fully specified tasks (typo, rename, or single-line bug with known root cause)

## Shared Context

Read `references/hosts.md`, `references/dependencies.md`, `references/closing-questions.md`, and `references/ecosystem.md` as needed for host capabilities, closing unsettled questions, and optional add-ons.

---

## Stage 1 — Explore Project Context

Never ask the user facts the repository already answers:
1. Read relevant `context/*.md` docs (`PRODUCT.md`, `ARCHITECTURE.md`, `SCHEMA.md`, `DESIGN.md`, `RULES.md`) and `context/MEMORY/`.
2. Check recent session context with `npx context-docs-kit memory resume` when continuing ongoing work.
3. Inspect the target modules, manifests, and tests directly. Summarize confirmed facts in 2–4 bullets before asking the first question.
4. **Size the work first:** If the entire fix or feature fits cleanly in one message with no architectural trade-offs, show the proposed change inline and ask for approval — skip the full spec document. If the technical shape is genuinely uncertain, offer a **throwaway spike** (time-boxed prototype on a scratch branch, deleted after learning) before locking a spec.

---

## Stage 2 — Brainstorm & Grill (One Question at a Time)

Combine open discovery (purpose, constraints, and success criteria) with systematic decision-tree grilling (walking every branch before locking a design):

1. **Dependencies before dependents.** Settle user capability, data ownership, and trust boundaries before picking libraries, schemas, or UI layout.
2. **One question per turn.** Never dump a 10-question survey. Prefer crisp multiple-choice options when branches are bounded; keep it open-ended when exploring product intent.
3. **Always bring a recommendation.** State your recommended option, why it fits the repo's constraints, and its main cost/downside.
4. **Play it back every 2–3 turns.** Alternate questions with a concise 200–300 word playback summary that explicitly separates **User-confirmed facts** from **AI proposals / assumptions** so nothing sneaks in unapproved.
5. **Close unknowns cleanly.** If the user says "not sure yet", never invent a silent default or leave `TBD` — resolve it with the cheapest-to-reverse option per `references/closing-questions.md` and register it in `context/PROGRESS/v<N>/CHECKLIST.md` §4.
6. **Propose 2–3 approaches with trade-offs.** Before locking the design, present 2–3 genuinely different architectural/UX approaches side by side (pros, cons, complexity, reversibility) and state your recommendation.
7. **UI / Frontend Sync (`frontend-craft`):** Whenever the task includes user-facing UI, pull in `frontend-craft` during grilling to settle the **Business-Kind Gate**, **Surface Mode** (`Persuade` | `Operate` | `Read` | `Experience`), **Taste Dials** (`DESIGN_VARIANCE`, `MOTION_INTENSITY`, `VISUAL_DENSITY`) via `npx context-docs-kit design-lookup "<domain>" --brief`, and **Refinement vs. Redesign** scope before drafting the spec.
8. **Keep scope focused (YAGNI).** If the idea bundles multiple independent subsystems, decompose them and focus the current spec on the core slice first.

---

## Stage 3 — Design Spec First (Mandatory Before Any Plan)

**Never write an implementation plan until the Design Spec is written, reviewed, and approved.** All scratch HTML stays in gitignored `.context-kit/canvas/` (never inside `context/*.md`).

1. **UI / User-Facing Flows (`frontend-craft` Two-Pass + Wireframe/Variants Loop):** Run `frontend-craft`'s Two-Pass Design Plan (tokens, type roles, ASCII wireframe, AI-tell check) and preview in the built-in Canvas:
   ```bash
   npx context-docs-kit canvas <wireframe.html> --mode wireframe --open
   npx context-docs-kit canvas <variants-dir-or-json> --mode variants --open
   ```
   *(Use `--static` in headless/restricted environments.)* Toggle `Populated | Empty | Error`, `Desktop | Tablet 768px | Mobile 390px`, and **Pick Element: ON**; for 2–3 visual directions, use `--mode variants` and record the chosen `selectedVariant` in the Design Spec.
2. **Present & Draft the Design Spec:** Walk through the design section-by-section (architecture, components, data flow, error handling, testing — plus for UI work: Surface Mode, Taste dials, `DESIGN.md` token deltas, and all 8 interactive states) scaled to the task's complexity, then save the settled spec to:
   ```text
   context/PROGRESS/v<N>/specs/YYYY-MM-DD-<topic>-design.md
   ```
   Follow the **Design Spec Template** in `references/adr-and-planning.md`.
3. **Spec Self-Review & Approval Gate:**
   - Run the **Spec Self-Review Checklist** (`references/adr-and-planning.md` §2): zero `TBD`/placeholders, no unapproved specifics, no internal contradictions with `context/*.md`, all error/edge cases covered.
   - Review the spec with the user (in chat or via `npx context-docs-kit canvas context/PROGRESS/v<N>/specs/YYYY-MM-DD-<topic>-design.md --open`; reply into the live canvas thread with `--reply "<message>"`).
   - **Hard Gate:** Do **not** write an implementation plan or touch production code until the user explicitly approves the Spec.

---

## Stage 4 — Implementation Plan & Canvas Gate

Only *after* the Design Spec is approved, translate it into a micro-step Implementation Plan:

1. Write the plan to `context/PROGRESS/v<N>/plans/YYYY-MM-DD-<feature>.md` using `references/adr-and-planning.md` §3 (include `Global Constraints`, `Review Focus`, and per-task `Interfaces: Consumes / Produces`, plus 2–5 minute verifiable tasks naming exact file paths and commands; for UI tasks, include `npx context-docs-kit ui-check <target>` and 4-viewport verification `1440px / 1024px / 768px / 390px` so execution hands off cleanly to `frontend-craft`).
2. Open the interactive Plan Canvas for pinned annotations, Mermaid flow diagrams, highlighted text anchors, and explicit approval:
   ```bash
   npx context-docs-kit canvas context/PROGRESS/v<N>/plans/YYYY-MM-DD-<feature>.md --open
   ```
   Wait for `verdict: "approve"` (or resolve every `"request-changes"` annotation and re-present) before writing production code.

---

## Stage 5 — Worktrees & Subagent Execution

Load `references/worktrees-and-sdd.md` for worktree isolation and subagent-driven execution:
1. **Worktree isolation:** Run Step 0 isolation/submodule checks, verify `START_HEAD` ancestry and `.gitignore` before `.worktrees/`, and prefer native worktree tools when available.
2. **Fresh subagent execution (SDD) with Two-Stage Per-Task Review:** Dispatch focused tasks with exact file paths, `Interfaces`, and verification commands. After *each* task, run **Stage 1: Spec Compliance review** then **Stage 2: Code Quality review**; record `Rulings` for minor ambiguities instead of stalling; keep the ledger at `context/PROGRESS/v<N>/sdd/<plan-basename>.md`.
3. **Never write to `docs/superpowers/`.** All specs, plans, and ledgers belong under `context/PROGRESS/v<N>/`.
