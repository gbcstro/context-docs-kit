---
name: frontend-craft
description: Use when designing, building, reshaping, steering, iterating visual variants, auditing, hardening, or polishing any web or mobile UI, design system, landing page, dashboard, or frontend component. Fully self-contained super-skill unifying zero-Python design-system briefs (npx context-docs-kit design-lookup --brief), interactive wireframe & side-by-side variant canvas (npx context-docs-kit canvas --mode wireframe|variants), static UI craft/a11y checks (npx context-docs-kit ui-check), Taste dials, modern web recipes (Tailwind v4, React 19), and all Impeccable-style command playbooks with zero external design-skill dependencies.
license: MIT
---

# Frontend Craft

Build distinctive, accessible, fast interfaces backed by real tokens, native browser capabilities, interactive variant comparison, and systematic craft playbooks — 100% self-contained inside `context-docs-kit`, with zero external design-skill installs required.

## Shared Context

Read `references/hosts.md`, `references/dependencies.md`, `references/closing-questions.md`, and `references/ecosystem.md` when resolving host capabilities or optional QA/brand/media companions.

---

## Mandatory Setup, Planning Sync & Pre-Edit Rule

1. **Read `context/DESIGN.md`, `context/GLOSSARY.md`, `context/PRODUCT.md`, and any active spec/plan** in `context/PROGRESS/v<N>/specs/` or `plans/` first (never invent conflicting tokens, rename canonical terms, or re-grill already-approved decisions).
2. **Sync with `grilling-and-planning` on ambiguous or multi-screen UI:** If requirements, user flows, or redesign scope are unsettled, invoke **`grilling-and-planning`** first (1 question per turn, 2–3 approaches, Design Spec + Plan Canvas approval). Supply `design-lookup --brief`, the Two-Pass Design Plan, and Canvas `--mode wireframe` / `--mode variants` during its Stage 2–3, then execute the approved spec/plan in Stage 3–4 below.
3. **Always read `references/craft-floor.md` before any UI edit**, including small refinements. It enforces *"The brief wins"*, *"Refinement preserves; redesign replaces"*, the 5 AI-tell bans, all 8 interactive states, and UI copywriting rules.
4. **Load only the playbook(s) needed for the current task** from the command router below.

---

## Built-In Command & Playbook Router

| Task / Command | Load Reference | Built-In Capability |
|---|---|---|
| **Any UI edit (mandatory)** | `references/craft-floor.md` | Quality floor, core laws, 5 AI-tell bans, all 8 states, UI copy rules |
| **New UI / redesign / `shape` / `document` / `extract` / `onboard`** | `references/design-process.md` | Business-Kind Gate, Taste dials, Two-Pass Design Plan, token extraction, empty/first-run flows |
| **Surface modes, steering & variants (`bolder`, `quieter`, `distill`, `colorize`, `typeset`, `layout`, `animate`, `delight`, `overdrive`, `adapt`, `live`, `generate`)** | `references/steer-and-enhance.md` | `Persuade` / `Operate` / `Read` / `Experience`, visual steering, responsive web + native iOS/Android, built-in Canvas `live` & `generate` variants |
| **Platform code (`<dialog>`, `popover`, Anchor Positioning, `@container`, Subgrid, `oklch()`, Tailwind v4, React 19)** | `references/modern-web-platform.md` | Copy-ready native CSS/HTML recipes, `@supports` fallbacks, SSR/React 19 traps, 3-layer `@theme` tokens |
| **Evaluate, harden, ship & repair (`critique`, `audit`, `harden`, `clarify`, `optimize`, `polish`, `doctor`)** | `references/impeccable-audit.md` | 6-point UX rubric, web + native mobile a11y audit, edge-case hardening, microcopy clarity, CWV perf, `doctor` drift repair, bounded polish ceiling |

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

### Stage 2 — Interactive Wireframe & Visual Variant Gate
For multi-screen interfaces, redesigns, or `live` / `generate` variant exploration:
- **Single wireframe / element picking (`live`):** `npx context-docs-kit canvas <wireframe.html> --mode wireframe --open` (or `--static`) with `Populated | Empty | Error`, `Desktop | Tablet 768px | Mobile 390px`, and **Pick Element: ON** annotations.
- **Side-by-side variants (`generate`):** `npx context-docs-kit canvas <variants-dir-or-json> --mode variants --open` to compare alternatives side-by-side and record the chosen `selectedVariant`.
- Keep all preview HTML/JSON files in gitignored `.context-kit/canvas/`, never inside `context/*.md`.

### Stage 3 — Modern Web Construction
Load `references/modern-web-platform.md` and build with:
- Semantic tokens in `oklch()` / Tailwind v4 `@theme`, `@layer` specificity hygiene, and `100dvh` mobile sizing.
- Native `<dialog>`, `popover`, CSS Anchor Positioning (with `@supports` fallbacks), `@container`, Subgrid, and `:has()`.
- All 8 interactive states (`default`, `hover`, `active`, `focus-visible`, `disabled`, `loading`, `empty`, `error`) and tight React 19 `'use client'` boundaries.

### Stage 4 — Static Check, Critique & Bounded Polish
Load `references/impeccable-audit.md` before shipping:
1. Run the built-in static craft, a11y & anti-slop detector:
   ```bash
   npx context-docs-kit ui-check <target-dir-or-file>
   ```
2. Follow the **Bounded Polish Ceiling**: one batched live inspect pass across **`1440px`, `1024px`, `768px`, and `390px`** (using `webapp-testing`, Playwright, or Chrome DevTools MCP if available), one consolidated fix batch, and at most one confirmation pass.
