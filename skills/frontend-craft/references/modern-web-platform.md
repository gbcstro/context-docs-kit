# Modern Web Platform Recipes, Tailwind v4 & React 19

Prefer native browser primitives over JavaScript workarounds whenever possible, with clean progressive-enhancement fallbacks.

---

## 1. Baseline Policy (Widely Available vs. Newly Available)

- **Baseline Widely Available (use directly):** `<dialog>`, `@container`, `:has()`, `subgrid`, `oklch()`, `color-mix()`, `100dvh`, logical properties (`margin-inline`, `padding-block`), `@layer`.
- **Baseline Newly Available / Limited (wrap in `@supports`):** CSS Anchor Positioning (`anchor-name`, `position-anchor`), `@starting-style`, `transition-behavior: allow-discrete`, `field-sizing: content`, scroll-driven animations (`animation-timeline: view()`), cross-document `@view-transition`. Core UX must remain functional without them.

---

## 2. Copy-Ready Native Recipes

### A. Native `<dialog>` With Smooth Entry/Exit & Focus Return
```css
dialog.modal {
  margin: auto;
  border: 1px solid var(--border-subtle);
  background: var(--surface);
  color: var(--text-primary);
  opacity: 0;
  transform: translateY(8px) scale(0.98);
  transition:
    opacity 180ms ease-out,
    transform 180ms ease-out,
    overlay 180ms allow-discrete,
    display 180ms allow-discrete;
}
dialog.modal[open] {
  opacity: 1;
  transform: translateY(0) scale(1);
}
@starting-style {
  dialog.modal[open] {
    opacity: 0;
    transform: translateY(8px) scale(0.98);
  }
}
@media (prefers-reduced-motion: reduce) {
  dialog.modal { transition: none; transform: none; }
}
```
- **React/SSR trap:** Never call `.showModal()` or `.showPopover()` during render — invoke in event handlers or `useEffect` via refs, and restore focus to the trigger element on close.

### B. Native `popover` + CSS Anchor Positioning (With `@supports` Fallback)
```css
.menu-trigger { anchor-name: --menu-btn; }
.menu-popover {
  position: fixed;
  inset-block-start: 4rem;
  inset-inline-end: 1rem; /* Fallback when Anchor Positioning is unsupported */
}
@supports (position-anchor: --menu-btn) {
  .menu-popover {
    inset: auto;
    position-anchor: --menu-btn;
    top: anchor(bottom);
    left: anchor(left);
    margin-block-start: 0.5rem;
    position-try-fallbacks: flip-block, flip-inline;
  }
}
```
- **React multi-instance trap:** Generate unique per-instance CSS `anchor-name` values via `useId()` (sanitized to `--anchor-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`) so multiple mounted menus never collide.

### C. Container Queries (`@container`), Subgrid & `:has()`
```css
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 1.5rem;
}
.card-slot { container-type: inline-size; display: grid; grid-row: span 3; grid-template-rows: subgrid; }
@container (min-width: 28rem) {
  .card-header { display: flex; justify-content: space-between; align-items: baseline; }
}
/* Parent-state styling without JS classes */
.field:has(:user-invalid) .field-error { display: block; }
```

### D. Perceptual Color (`oklch()` + `color-mix()`) & Scroll-Driven Motion
```css
:root {
  --accent: oklch(0.58 0.19 255);
  --accent-hover: color-mix(in oklch, var(--accent) 88%, black);
  --accent-subtle: color-mix(in oklch, var(--accent) 12%, transparent);
}
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .reveal-on-view {
      animation: fade-in linear both;
      animation-timeline: view();
      animation-range: entry 10% cover 30%;
    }
  }
}
```

---

## 3. Forms, Security & Core Web Vitals

- **Autofill & Passkeys:** Use semantic input types + `autocomplete` tokens (`email`, `current-password`, `one-time-code`, `webauthn`), visible `<label for>`, and `:user-invalid` rather than eager red errors on first keystroke.
- **Sanitization:** Never pass untrusted HTML to `innerHTML` or `dangerouslySetInnerHTML` without strict sanitization (DOMPurify / Sanitizer API). Add `rel="noopener noreferrer"` on `target="_blank"`.
- **Specificity Hygiene:** Group styles with `@layer base, components, utilities;` and avoid `!important` overrides.
- **LCP / CLS / INP:** Reserve `aspect-ratio` on media/skeletons (`CLS ~ 0`), mark LCP hero `fetchpriority="high"` without `loading="lazy"`, and yield long handlers via `await scheduler.yield()` (with `setTimeout(0)` fallback).

---

## 4. Tailwind v4 — 3-Layer `@theme` Token Architecture

Use `@import "tailwindcss";` and separate primitive scales, semantic aliases, and component slots so themes/dark mode swap cleanly without editing component JSX:

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

@theme {
  /* Layer 1: Semantic tokens mapped to utilities (bg-surface, text-ink, border-hairline) */
  --color-canvas: var(--bg-base);
  --color-surface: var(--surface);
  --color-ink: var(--text-primary);
  --color-muted: var(--text-muted);
  --color-accent: var(--accent-primary);
  --color-hairline: var(--border-subtle);
  --font-display: var(--font-family-display);
  --font-sans: var(--font-family-body);
  --font-mono: var(--font-family-mono);
}

:root {
  --bg-base: oklch(0.985 0.004 250);
  --surface: oklch(1 0 0);
  --text-primary: oklch(0.18 0.015 255);
  --text-muted: oklch(0.46 0.015 255);
  --accent-primary: oklch(0.55 0.2 258);
  --border-subtle: oklch(0.88 0.01 255);
}
.dark {
  --bg-base: oklch(0.15 0.012 255);
  --surface: oklch(0.2 0.014 255);
  --text-primary: oklch(0.95 0.006 255);
  --text-muted: oklch(0.7 0.012 255);
  --accent-primary: oklch(0.68 0.17 255);
  --border-subtle: oklch(0.3 0.015 255);
}
```

---

## 5. React 19 Server/Client & Async Hygiene

- **Tight `'use client'` leaves:** Fetch data in Server Components; push `'use client'` down to the smallest interactive control (button, filter bar, dialog trigger) so static markup ships zero JS.
- **Mutations & Pending States:** Use Server Actions + `useActionState` (inline pending/error state) and `useOptimistic` (instant reversible feedback with automatic rollback).
- **Streaming Boundaries:** Wrap independent async panels in `<Suspense fallback={<Skeleton />}>` paired with an Error Boundary that offers a concrete retry action.
