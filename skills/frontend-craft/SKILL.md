---
name: frontend-craft
description: Use when designing, building, reshaping, steering, auditing, hardening, or polishing any web UI, design system, landing page, dashboard, or frontend component. Unifies zero-Python design-system brief generation (npx context-docs-kit design-lookup --brief), static UI defect checks (npx context-docs-kit ui-check), two-pass anti-slop design planning, Taste dials, modern web platform recipes (Baseline fallbacks, Tailwind v4, React 19), full Impeccable-style command playbooks, and clean delegation to upstream impeccable when installed.
license: MIT
---

# Frontend Craft

Build distinctive, accessible, fast web interfaces backed by real tokens, native browser capabilities, and systematic craft playbooks — never generic AI templates.

## Shared Context

Read `references/hosts.md`, `references/dependencies.md`, `references/closing-questions.md`, and `references/ecosystem.md` when resolving host capabilities or optional media/testing add-ons.

---

## Mandatory Setup & Pre-Edit Rule

1. **Read `context/DESIGN.md` and `context/PRODUCT.md` first** when present (never invent conflicting hex tokens if semantic tokens already exist).
2. **Always read `references/craft-floor.md` before any UI edit**, including small refinements. It enforces *"The brief wins"*, *"Refinement preserves; redesign replaces"*, the 5 AI-tell bans, all 8 interactive states, and UI copywriting rules.
3. **Load only the playbook(s) needed for the current task** from the command router below.

---

## Command & Playbook Router

| Task / Command | Load Reference | When to Use |
|---|---|---|
| **Any UI edit (mandatory)** | `references/craft-floor.md` | Quality floor, core laws, AI-tell bans, 8 states, UI copy rules |
| **New UI / redesign / `shape` / `document` / `extract` / `onboard`** | `references/design-process.md` | Business-Kind Gate, Taste dials, Two-Pass Design Plan, token extraction, empty/first-run flows |
| **Surface modes & visual steering (`bolder`, `quieter`, `distill`, `colorize`, `typeset`, `layout`, `animate`, `delight`, `overdrive`, `adapt`)** | `references/steer-and-enhance.md` | Pick `Persuade` / `Operate` / `Read` / `Experience`, steer off-tone UI, add purposeful motion or responsive craft |
| **Platform code (`<dialog>`, `popover`, Anchor Positioning, `@container`, Subgrid, `oklch()`, Tailwind v4, React 19)** | `references/modern-web-platform.md` | Copy-ready native CSS/HTML recipes, `@supports` fallbacks, SSR/React 19 traps, 3-layer `@theme` tokens |
| **Evaluate, fix & ship (`critique`, `audit`, `harden`, `clarify`, `optimize`, `polish`)** | `references/impeccable-audit.md` | 6-point UX rubric, a11y/semantics audit, edge-case hardening, microcopy clarity, CWV perf, bounded polish ceiling |

---

## Core 4-Stage Workflow (New Surface or Redesign)

### Stage 1 — Brief, Business-Kind Gate & Two-Pass Plan
1. Read `references/design-process.md` and `references/craft-floor.md`.
2. Generate a baseline Design System Brief (palette, fonts, style, Surface Mode, Taste dials, UX/stack rules, anti-patterns):
   ```bash
   npx context-docs-kit design-lookup "<industry and stack>" --brief [--rtl] [--persist]
   ```
   *(Use `--category palette|font|style|ux|stack|chart|icon|rtl` for targeted lookups.)*
3. Complete the **Two-Pass Design Plan** (Pass 1: tokens, type roles, ASCII wireframe, signature focal point -> Pass 2: uniqueness critique against the 5 AI-tell clusters) before writing production code.

### Stage 2 — Interactive Wireframe Gate
For multi-screen interfaces or when `context/DESIGN.md` exists:
- Preview layout structure in the built-in Canvas (`npx context-docs-kit canvas <wireframe.html> --mode wireframe --open`, or `--static`) with `Populated | Empty | Error` and `Desktop | Mobile 390px` toggles.
- Keep raw HTML wireframes in gitignored `.context-kit/canvas/`, never inside `context/*.md`.

### Stage 3 — Modern Web Construction
Load `references/modern-web-platform.md` and build with:
- Semantic tokens in `oklch()` / Tailwind v4 `@theme`, `@layer` specificity hygiene, and `100dvh` mobile sizing.
- Native `<dialog>`, `popover`, CSS Anchor Positioning (with `@supports` fallbacks), `@container`, Subgrid, and `:has()`.
- All 8 interactive states (`default`, `hover`, `active`, `focus-visible`, `disabled`, `loading`, `empty`, `error`) and tight React 19 `'use client'` boundaries.

### Stage 4 — Static Check, Critique & Bounded Polish
Load `references/impeccable-audit.md` before shipping:
1. Run the built-in static craft & anti-slop scanner:
   ```bash
   npx context-docs-kit ui-check <target-dir-or-file>
   ```
2. Follow the **Bounded Polish Ceiling**: one batched inspect pass across **`1440px`, `1024px`, `768px`, and `390px`** (via `webapp-testing` / Playwright / Chrome DevTools if installed), one consolidated fix batch, and at most one confirmation pass.

---

## Ecosystem Delegation (When Upstream Tools Are Installed)

`frontend-craft` is fully self-contained for all planning, building, steering, and auditing passes. When optional companion or external skills are present, delegate their specialized runtime capabilities:
- **Upstream `impeccable`** (if installed): delegate interactive browser variant picking (`live`), multi-variant live browser generation (`generate`), post-edit detector hooks (`hooks`), artifact drift repair (`doctor`), and native iOS/Android audits (`audit.native` / `adapt.native`).
- **`webapp-testing` / Playwright / Chrome DevTools MCP**: delegate live 4-viewport screenshots, console/network checks, and keyboard/focus verification.
- **`brand-guidelines` / `brand-discovery`**: delegate brand voice, positioning, and visual identity governance when present.
