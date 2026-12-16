# Impeccable Surface Modes, Steering & Bounded Polish

## 1. Pick the Surface Mode First

Every screen has one dominant job. Do not mix modes on the same viewport:

| Surface Mode | Job | Density & Hierarchy |
|---|---|---|
| **`Persuade`** | Landing pages, pricing, product launches | High typographic contrast, one clear CTA per screen, 60–80 word cap, strong visual proof |
| **`Operate`** | Dashboards, editors, CRMs, admin tools | Compact controls, keyboard shortcuts, sticky headers, tabular numerals, zero marketing fluff |
| **`Read`** | Docs, articles, specs, changelogs | 60–72ch line measure, >= 1.5 line-height, calm warm/neutral ground, clear TOC/anchors |
| **`Experience`** | Interactive showcases, canvases, media tools | Full-bleed viewport canvas, minimal floating HUD, tactile direct manipulation |

---

## 2. Visual Direction Steering

| Symptom | Mode | Action |
|---|---|---|
| Generic, safe, forgettable | `bolder` | Strengthen typographic scale contrast, focal hierarchy, or primary surface framing |
| Chaotic, noisy, competing accents | `quieter` | Reduce accent saturation, drop redundant badges/borders, restore visual calm |
| Cluttered, too many boxes/widgets | `distill` | Remove non-essential chrome and collapse secondary controls into progressive disclosure |
| Flat monochrome grey-on-grey | `colorize` | Introduce calibrated semantic surface steps and one intentional accent |
| Weak reading flow | `typeset` | Fix heading-to-body ratio, line-height, tracking, and tabular numerals |
| Misaligned spacing/grids | `layout` | Snap spacing to the 4/8px scale and align grids/gutters cleanly |

---

## 3. Pre-Ship Hardening & Bounded Polish Ceiling

**Bounded polish ceiling:** Run **one** batched inspect pass (across `1440px`, `1024px`, `768px`, and `390px`), apply **one** consolidated fix batch, and at most **one** confirmation pass. Stop once all checks pass — do not endlessly tweak pixels.

1. **`critique` (UX & Hierarchy):** Primary action identifiable in <2s? Destructive action friction proportional to risk?
2. **`audit` (A11y & Semantics):** Landmarks (`header`, `nav`, `main`), single `<h1>`, keyboard Tab/Enter/Escape flow, visible `:focus-visible`, 44x44px mobile touch targets.
3. **`harden` (Edge Cases):** Empty states, loading skeletons, failed API recovery, 2x long strings/names, RTL check if localized, and `390px` viewport with zero horizontal scroll.
4. **`clarify` (Microcopy):** Concrete domain verbs, button-to-toast verb parity (`"Save"` → `"Saved"`), non-apologetic actionable errors.
5. **`polish` (Final Pass):** Alignment, hover/active state parity, consistent radii, zero console errors.
