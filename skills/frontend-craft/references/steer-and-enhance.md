# Surface Modes, Visual Steering & Enhancement Playbooks

Use this reference to match a surface's visual register to its job, steer an off-tone design, or run targeted enhancement passes (`bolder`, `quieter`, `distill`, `colorize`, `typeset`, `layout`, `animate`, `delight`, `overdrive`, `adapt`).

---

## 1. Surface Modes (Choose Per Surface, Never Mix in One Viewport)

Choose from the requested surface's job — not the company's category. A developer tool's landing page is `Persuade`; a fashion house's help docs are `Read`.

| Surface Mode | Visitor's Goal | Density, Hierarchy & Rules |
|---|---|---|
| **`Persuade`** | Decide and act (landing pages, pricing, campaigns) | High typographic contrast, 1 clear primary CTA per screen, ~60–80 word hero cap, real visual proof or live product fragment. |
| **`Operate`** | Complete a task (dashboards, editors, CRMs, admin, settings) | Compact controls, keyboard shortcuts, sticky headers, `tabular-nums`, scannable tables, zero marketing fluff. |
| **`Read`** | Understand (docs, articles, guides, specs, changelogs) | `60–72ch` line measure, `>= 1.55` line-height, calm low-glare ground, sticky unobtrusive TOC/anchors. |
| **`Experience`** | Be inside the work (portfolios, galleries, interactive canvases) | Full-bleed artifact from pixel zero, minimal floating edge HUD, tactile direct manipulation. |

---

## 2. Visual Steering Playbooks

### `bolder` — Amplify Safe or Bland Designs
- **Diagnose:** Flat type hierarchy, timid spacing, washed-out contrast, generic centered hero with small headline.
- **Execute:** Increase display-to-body ratio (`>= 2.5x`), tighten display tracking (`-0.02em` to `-0.04em`), commit to one decisive focal anchor (oversized type, full-bleed media, or high-contrast surface block), and sharpen the primary CTA contrast.
- **Guardrail:** Spend boldness in **one** place; keep secondary chrome disciplined.

### `quieter` — Tone Down Loud or Overstimulating Designs
- **Diagnose:** Competing accent colors, heavy drop shadows, badge clutter on every row, constant motion, or noisy backgrounds.
- **Execute:** Collapse accents to one primary + neutral grays, replace heavy shadows with `1px` hairlines or subtle surface elevation steps, drop decorative badges/gradients, and calm transitions to `< 150ms`.

### `distill` — Strip to Essence & Remove Complexity
- **Diagnose:** Too many boxes, redundant headers/subtitles, nested cards, visible secondary settings crowding the main task.
- **Execute:** Remove every element that doesn't earn its pixels; merge redundant labels; move infrequent controls into a native `popover` menu or `<details>` disclosure; replace boxed containers with alignment and whitespace.

### `colorize` — Add Strategic Color to Monochromatic UIs
- **Diagnose:** Flat grey-on-grey hierarchy where primary actions, active tabs, and semantic states blend together.
- **Execute:** Introduce calibrated `oklch()` surface steps (tinted neutrals rather than pure `#888`), one intentional primary accent reserved for interactive focus/CTAs, and semantic status tokens (`success`, `warn`, `danger`) with `>= 4.5:1` text contrast.

### `typeset` — Fix Typography Hierarchy, Rhythm & Fonts
- **Diagnose:** Weak heading-to-body separation, > 85ch unreadable lines, mismatched weights, jittery metric columns, or default system/Inter everywhere without intent.
- **Execute:** Establish a modular scale (`1.2–1.333`), cap prose at `60–72ch`, set body line-height `1.5–1.65` (tighter `1.05–1.2` on display), enable `font-variant-numeric: tabular-nums` on prices/tables/KPIs, and remove ALL-CAPS eyebrows and single-word headline gimmicks.

### `layout` — Fix Spacing, Alignment & Spatial Rhythm
- **Diagnose:** Arbitrary padding (`13px`, `22px`), misaligned grid gutters, awkward wrapping, or cramped containers.
- **Execute:** Snap all spacing to a `4px / 8px` scale, align sibling card headers/footers with CSS `subgrid`, enforce outer-radius = inner-radius + padding, and use `@container` queries so embedded widgets adapt cleanly.

---

## 3. Enhancement Playbooks

### `animate` — Purposeful, Physics-Grounded Motion
1. Use motion to **explain spatial change** (opening, expanding, reordering, confirming) — never decorate static blocks with generic scroll fade-ups.
2. Animate **only `transform` and `opacity`**; keep UI micro-transitions `120–240ms` with ease-out curves (fast start, crisp settle).
3. Use View Transitions (`document.startViewTransition`) or `@starting-style` for discrete show/hide; wrap all non-essential motion in `@media (prefers-reduced-motion: reduce)`.

### `delight` — Memorable Craft Touches Without Bloat
- Add 1–2 restrained, tactile details tied directly to the user's action (e.g., crisp copy-to-clipboard morph, spring-settled toggle, subtle keyboard shortcut hint, contextual empty-state illustration).
- Never block user speed, add sound by default, or scatter confetti on routine CRUD actions.

### `overdrive` — Technically Extraordinary Signature Moments
- Use only when the brief explicitly calls for an unforgettable showcase (`Experience` or flagship `Persuade`).
- Commit to **one** high-craft centerpiece (scroll-driven narrative timeline, interactive WebGL/Canvas artifact, fluid shared-element transition) backed by a clean reduced-motion / low-power fallback and `>= 60fps` frame budget.

### `adapt` — Multi-Device, Responsive Web & Native Mobile Craft
1. **Web viewports:** Audit across **`1440px` (desktop), `1024px` (laptop), `768px` (tablet), and `390px` (mobile)** — not just desktop + one narrow guess.
2. **Interaction parity:** Convert desktop hover-only actions into visible/reachable touch controls; turn wide multi-column tables into priority columns or stacked rows on narrow viewports.
3. **Web mobile hygiene:** Enforce `>= 44x44px` tap targets, `100dvh` full-height layouts, `env(safe-area-inset-*)` bottom bars, and zero horizontal overflow.
4. **Native iOS (HIG / SwiftUI / Expo):** Honor `44x44pt` touch targets, `SafeAreaView` / safe-area insets, Dynamic Type scaling without clipping, native `NavigationStack`/sheets/materials, `accessibilityReduceMotion`, and VoiceOver labels on every icon-only control.
5. **Native Android (Material 3 / Compose / Expo):** Honor `48x48dp` touch targets, edge-to-edge system bar insets, font-scale `200%` legibility, TalkBack traversal order, predictive back gestures, and native elevation/tonal surfaces.

---

## 4. Visual Variant Iteration Playbooks (`live` & `generate`)

Built directly into `context-docs-kit` via the interactive HTML Canvas — no external browser-variant plugin required:

### `live [target]` — Element-Picking & Live Browser Iteration
1. Render the target screen or component preview into a self-contained HTML file under gitignored `.context-kit/canvas/` (importing or inlining the project's real `DESIGN.md` tokens).
2. Launch the live interactive canvas:
   ```bash
   npx context-docs-kit canvas .context-kit/canvas/<screen>.html --mode wireframe --open
   ```
3. In the browser, toggle **Pick Element: ON** to click any DOM element and pin change notes, switch `Desktop | Tablet 768px | Mobile 390px` and `Populated | Empty | Error` states, and iterate via two-way chat (`--reply`) until the user clicks **Approve**.

### `generate [n] [action] [element]` — Side-by-Side Visual Variants
1. Produce `N` distinct, genuinely different HTML/CSS alternatives (default `3`, e.g., *Variant A: Editorial Minimal*, *Variant B: Asymmetric Bold*, *Variant C: Compact Workbench*) in a gitignored directory `.context-kit/canvas/<slug>-variants/` (or a JSON manifest `{ "title": "...", "variants": [{ "id", "label", "notes", "file" }] }`).
2. Launch the built-in side-by-side Variant Canvas:
   ```bash
   npx context-docs-kit canvas .context-kit/canvas/<slug>-variants --mode variants --open
   ```
   *(Use `--static` in headless environments.)*
3. The user compares all variants in **Compare Grid** or **Focus** view across `Desktop | Tablet 768px | Mobile 390px`, pins element-level feedback, clicks **Pick Winner**, and submits **Approve** (recorded in `selectedVariant` inside `.context-kit/canvas/<slug>.feedback.json`).
4. Implement the winning variant cleanly in production code and run `npx context-docs-kit ui-check`.
