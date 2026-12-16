# Design Process — Two-Pass Plan, Taste Dials & Build Playbooks

Use this playbook when starting a new UI surface, redesigning an existing screen, planning UX before coding (`shape`), documenting an existing codebase's visual system (`document`), extracting reusable components (`extract`), or designing first-run/empty experiences (`onboard`).

---

## 1. Business-Kind Gate (Apply Before Picking Any Visual World)

| Business Kind | Examples | Visual Direction Rules |
|---|---|---|
| **`software / gaming / tech`** | DevTools, SaaS workbenches, AI studios, analytics, games | Dark or light precision workbenches, hairline grids, data visualizations, and subtle technical motion fit well. |
| **`product / service / place`** | Cafes, restaurants, clinics, hotels, retail shops, physical goods | **Dark tech / neon / sci-fi shaders are forbidden.** Lead with real (or realistic stand-in) photography, natural matte surfaces, clear typography, and immediate location/hours/booking/buy actions. |

---

## 2. Taste Dial Calibration Matrix

Set all three dials explicitly before writing layout or motion code (or pull baseline defaults via `npx context-docs-kit design-lookup "<domain>" --brief`):

| Dial | Low (`1–3`) | Mid (`4–6`) | High (`7–10`) |
|---|---|---|---|
| **`DESIGN_VARIANCE`** | Disciplined symmetry, predictable dashboard rails, conventional nav (`Operate` / clinical / banking) | Controlled asymmetry, strong typographic scale jump, intentional focal block (`Persuade` / SaaS / editorial) | Editorial/gallery composition, bold scale contrast, unconventional rhythm (`Experience` / brand launches) |
| **`MOTION_INTENSITY`** | `< 120ms` crisp opacity/state snaps; zero decorative entrance motion | Purposeful micro-interactions + one orchestrated hero/route transition | Signature choreographed reveal or tactile physics (`transform`/`opacity` only, reduced-motion safe) |
| **`VISUAL_DENSITY`** | Airy showcase/reading rhythm, generous whitespace (`>= 48–96px` section gaps), 1 idea per viewport | Balanced product UI (`16–24px` card padding, `40–44px` controls, 2-column splits) | High-density command workbench (`32–36px` table rows, compact toolbars, sticky headers, `tabular-nums`) |

---

## 3. The Two-Pass Design Plan Ritual (Mandatory for New Surfaces & Redesigns)

Never jump straight from a prompt into JSX/CSS. Work in two explicit passes:

### Pass 1 — Draft the Compact Plan
1. **Subject, Audience & Surface Mode:** Name the concrete subject, target user, Business Kind, and Surface Mode (`Persuade`, `Operate`, `Read`, or `Experience`).
2. **Seed Catalog Lookup:** Run `npx context-docs-kit design-lookup "<industry + stack>" --brief [--rtl] [--persist]` and reconcile with `context/DESIGN.md` if present.
3. **Token Core (4–6 Named Hex/OKLCH Values):** `--bg-base`, `--surface`, `--surface-elevated`, `--text-primary`, `--text-muted`, `--accent-primary`.
4. **Typography Roles:** Display, body, and mono families + scale ratio + alignment strategy (left-aligned default; centered only for short focal headlines).
5. **Layout Concept (ASCII Wireframe):** Sketch the above-the-fold composition and key responsive breakpoints in 8–15 lines of ASCII.
6. **Signature Choice:** State the *one* place where boldness lives and what stays quiet around it.

### Pass 2 — Uniqueness Critique Before Coding
Test your Pass 1 plan against a generic prompt for the same industry:
- Does it fall into any of the 5 AI-tell clusters in `references/craft-floor.md`?
- Would swapping the logo make it indistinguishable from any template?
- If yes, **revise the weak axis** (palette, type contrast, hero structure, or density) and note what changed and why before writing code.

---

## 4. Build Command Playbooks

### `shape [feature]` — UX & UI Planning Before Code (Synced With `grilling-and-planning`)
1. If requirements, scope, or user journeys are still ambiguous, run **`grilling-and-planning`** Stage 1–3 (one question at a time, 2–3 approaches, Play It Back summaries) so product/UX decisions are locked in `context/PROGRESS/v<N>/specs/` before coding.
2. Clarify the user's primary job, Business Kind, Surface Mode, entry point, and success outcome on this surface.
3. Map the information architecture: primary action, secondary actions, and what belongs in progressive disclosure.
4. Enumerate all 8 interactive states (`default`, `hover`, `active`, `focus-visible`, `disabled`, `loading`, `empty`, `error`) and responsive breakpoints (`1440px`, `1024px`, `768px`, `390px`).
5. Preview single flows via `npx context-docs-kit canvas <wireframe.html> --mode wireframe --open` or compare 2–3 visual directions via `--mode variants --open`, and record the approved `selectedVariant` in the Design Spec before writing production code.

### `document` — Extract `context/DESIGN.md` From Existing Code
1. Scan stylesheets, Tailwind `@theme` / config, CSS custom properties, font imports, and shared UI primitives.
2. Inventory actual used tokens (colors, type scale, spacing rhythm, radii, shadows, motion timings) — report real evidence, never invent aspirational tokens.
3. Identify inconsistencies (e.g., 6 near-identical grays or conflicting button radii) as an explicit **Token Debt** list.
4. Write or update `context/DESIGN.md` with canonical semantic tokens and component rules.

### `extract [target]` — Pull Reusable Tokens & Components Into a Design System
1. Audit the target screen/files for repeated visual primitives (buttons, inputs, badges, cards, dialogs, spacing/color literals).
2. Promote repeated literals into 3-layer tokens (primitive -> semantic -> component) in `@theme` / `:root`.
3. Extract components only when used in 2+ places (or clearly part of the core kit); keep APIs small with explicit variants and all 8 states.
4. Replace inline duplicates with the extracted primitive and verify zero visual regressions.

### `onboard [target]` — First-Run Flows, Empty States & Activation
1. Identify the user's "aha" moment and remove every non-essential field or modal standing in front of it.
2. Design empty states as actionable invitations: 1-line explanation + realistic preview/sample option + single primary CTA.
3. Use progressive disclosure (checklist, contextual inline hints, or sample data toggle) instead of multi-step blocking tooltip tours.
4. Ensure returning/dismissed state persists cleanly and never re-interrupts experienced users.
