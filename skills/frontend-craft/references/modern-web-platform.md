# Modern Web Platform Standards, Tailwind v4 & React 19

Prefer native browser primitives over JavaScript workarounds whenever possible, with clean progressive-enhancement fallbacks.

## 1. Baseline Policy (Widely Available vs. Newly Available)
- **Baseline Widely Available** (`<dialog>`, `@container`, `:has()`, `subgrid`, `oklch()`, `100dvh`, logical properties): use directly as default.
- **Baseline Newly Available / Limited** (CSS Anchor Positioning, `@starting-style`, `field-sizing: content`, scroll-driven animations, cross-document `@view-transition`): wrap enhancements in `@supports (...)` and ensure core functionality remains usable without them.

---

## 2. Layout, Responsive & CSS Hygiene
- **Container Queries (`@container`):** Reusable cards, sidebars, and widgets adapt via `container-type: inline-size` rather than global viewport assumptions.
- **CSS Subgrid & `:has()`:** Align sibling card headers/footers with `grid-template-rows: subgrid`; use `:has()` for parent-state styling (e.g., invalid field groups, empty lists) instead of JS toggle classes.
- **Logical Properties & Mobile Viewports:** Use `margin-inline`, `padding-block`, `inset-inline-start`, `text-align: start` for RTL readiness, and `min-height: 100dvh` (not `100vh`) to avoid mobile browser chrome jump.
- **Specificity Hygiene:** Keep selectors flat, group base/component/utility rules inside `@layer`, and avoid `!important` hacks.

---

## 3. Native Top-Layer UI, Forms & Security
- **Modals & Popovers:** Use native `<dialog>` with `.showModal()` for modal focus trapping and `::backdrop`; use HTML `popover` + CSS Anchor Positioning for non-blocking menus/tooltips.
- **SSR / React Framework Traps:**
  - Never trigger `.showModal()`, `.showPopover()`, or `moveBefore()` during render — invoke them in `useEffect` / event handlers via refs.
  - Generate unique per-instance CSS `anchor-name` values with React `useId()` (sanitized for CSS identifiers) so multiple mounted instances don't collide.
  - Keep `@starting-style` and `:root` custom properties at top-level CSS (not nested inside brittle hydrated wrappers).
- **Forms, Autofill, Passkeys & Sanitization:**
  - Pair native input types with proper `autocomplete` tokens (`email`, `current-password`, `webauthn`, `one-time-code`) and support Passkeys (`navigator.credentials`) where auth allows.
  - Never inject untrusted HTML into `dangerouslySetInnerHTML` / `innerHTML` without strict sanitization (e.g., DOMPurify / Sanitizer API).

---

## 4. Color, Motion & Core Web Vitals
- **Color (`oklch()` + `color-mix()`):** Define semantic tokens with WCAG AA contrast (>= 4.5:1 normal text, >= 3:1 large text & UI controls).
- **Motion:** Animate only `transform` and `opacity`. Use scroll-driven animations (`animation-timeline: view()`) behind `@supports` + `@media (prefers-reduced-motion: no-preference)`.
- **LCP / CLS / INP:** Reserve `aspect-ratio`/skeleton dimensions (`CLS ~ 0`), mark LCP hero media `fetchpriority="high"` without `loading="lazy"`, and yield heavy work via `scheduler.yield()`.

---

## 5. Tailwind v4 & React 19 Patterns
- **Tailwind v4:** Use `@import "tailwindcss";`, define dark mode explicitly with `@custom-variant dark (&:where(.dark, .dark *));`, and register design tokens + keyframes (`--animate-*`, `@starting-style`) inside `@theme`.
- **React 19:** Prefer **Server Components** for data fetching with tight `'use client'` leaves; use **Actions**, `useActionState`, and `useOptimistic` for form mutations, and wrap async boundaries in `<Suspense>` + Error Boundaries.
