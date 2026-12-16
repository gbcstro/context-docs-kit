---
name: frontend-craft
description: Use when designing, building, reviewing, or polishing any web UI, design system, landing page, or frontend component. Unifies zero-Python design-catalog lookup (npx context-docs-kit design-lookup), anti-slop Taste calibration and business-kind gating, cohesive frontend construction, Google Modern Web Guidance (Baseline fallbacks, SSR/React traps, Tailwind v4, React 19), and Impeccable Surface Modes and bounded critique/hardening passes.
license: MIT
---

# Frontend Craft

Build distinctive, accessible, fast web interfaces backed by real tokens, native browser capabilities, and a systematic craft audit — never generic AI templates.

## Shared Context

Read `references/hosts.md`, `references/dependencies.md`, `references/closing-questions.md`, and `references/ecosystem.md` when resolving host capabilities or optional media/testing add-ons.

---

## Stage 1 — Business-Kind Gate, Catalog Lookup & Taste Calibration

1. **Read `context/DESIGN.md` and `context/PRODUCT.md` first** when present. Use existing semantic tokens (`--bg-base`, `--surface`, `--text-primary`, `--accent-primary`) rather than inventing new hex values.
2. **Apply the Business-Kind Gate first:**
   - **`software / gaming / tech`:** Structural dark/light workbenches, precision grids, and subtle shaders/data visualizations fit.
   - **`product / service / place` (cafes, clinics, shops, hospitality, physical goods):** Dark tech/shader/neon effects are **forbidden**. Lead with real or realistic stand-in photography, natural surfaces, and clear service/booking actions.
3. **Query the built-in Node design catalog** (curated baseline seed — override/extend in `context/DESIGN.md`):
   ```bash
   npx context-docs-kit design-lookup "<industry or stack>" [--category palette|font|style|ux|stack|chart|icon|rtl] [--rtl] [--persist]
   ```
4. **Calibrate Taste dials explicitly** before coding:
   - `DESIGN_VARIANCE` (1–10): structural boldness & asymmetry vs. disciplined workbench symmetry
   - `MOTION_INTENSITY` (1–10): quiet <120ms micro-transitions vs. expressive reveals
   - `VISUAL_DENSITY` (1–10): airy editorial vs. compact high-density tables/dashboards
5. **Layout, Copy & Hygiene Guardrails:**
   - **Two-pass uniqueness check:** Reject generic AI clichés — purple-cyan gradients, warm cream + terracotta `#D97757` defaults, arbitrary `01/02/03` numbering, identical 3-box icon grids, and cards nested inside cards.
   - **Screen discipline:** One primary section per screen on marketing/landing pages, no redundant captions under self-explanatory visuals, and a ~60–80 word/screen copy ceiling on visual heroes.
   - **UI copywriting:** Keep button-to-toast verb parity (`"Publish"` → `"Published"`, `"Archive"` → `"Archived"`), and write non-apologetic, actionable error messages.
   - **PII & placeholder hygiene:** Never use Lorem Ipsum, real postcodes, real phone numbers, or real emails — use `.example` domains and realistic domain data.

---

## Stage 2 — Interactive Wireframe Gate

Before implementing production UI surfaces (when `context/DESIGN.md` exists or building a multi-screen interface):
- Preview the layout in the built-in Canvas (`npx context-docs-kit canvas <wireframe.html> --mode wireframe --open`, or `--static`) with `Populated | Empty | Error` states and `Desktop | Mobile 390px` toggles.
- Never save raw HTML wireframes inside `context/*.md`; keep them in gitignored `.context-kit/canvas/`.

---

## Stage 3 — Modern Web Construction

Load `references/modern-web-platform.md` for native platform standards, Baseline fallbacks, SSR/React 19 traps, and Tailwind v4 conventions:
- **Layout:** Prefer CSS Grid, Subgrid, `@container` queries, logical properties (`inline`/`block`), and `100dvh` on mobile.
- **Native Overlays:** Prefer `<dialog>`, HTML `popover`, and CSS Anchor Positioning with Baseline progressive-enhancement fallbacks.
- **Color, Specificity & Motion:** Use semantic CSS custom properties (`oklch()` / `color-mix()`), low flat CSS specificity (`@layer`), animate only `transform` and `opacity`, and honor `prefers-reduced-motion: reduce`.
- **All 8 Interactive States:** Every interactive control handles `default`, `hover`, `active`, `focus-visible`, `disabled`, `loading`, `empty`, and `error`.

---

## Stage 4 — Impeccable Critique, Harden & Bounded Polish

Load `references/impeccable-audit.md` before shipping UI work:
- **Pick the Surface Mode** (`Persuade`, `Operate`, `Read`, `Experience`) so density and hierarchy match the surface's job.
- **Steer when off-tone:** `bolder`, `quieter`, `distill`, `colorize`, `typeset`, `layout`.
- **Bounded polish ceiling:** One batched inspect pass, one fix batch, at most one confirm pass — stop over-iterating.
- **4-Viewport Live Verification:** Inspect in a real browser (`playwright` / Chrome DevTools / `webapp-testing` if installed) across **`1440px`, `1024px`, `768px`, and `390px`** before ticking UI acceptance criteria.
