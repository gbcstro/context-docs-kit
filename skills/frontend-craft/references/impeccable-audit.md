# Evaluation, Hardening & Bounded Polish Playbooks

Use this reference to run structured evaluation and pre-ship finishing passes (`critique`, `audit`, `harden`, `clarify`, `optimize`, `polish`) plus automated static checks and 4-viewport browser verification.

---

## 1. Bounded Polish Ceiling (Stop Over-Iterating)

Follow a strict bounded verification cycle — never loop endlessly tweaking pixels:
1. **Build fully** against `references/craft-floor.md`.
2. **Run one static scan:** `npx context-docs-kit ui-check <target>` (fix all errors and justified warnings).
3. **Run one batched live inspect round** across `1440px`, `1024px`, `768px`, and `390px` (plus keyboard-only pass).
4. **Apply one consolidated fix batch** addressing every finding from steps 2–3.
5. **Run at most one confirmation round** — stop once checks pass.

---

## 2. `critique [target]` — UX Design Review & Heuristic Scoring

Score the target surface `1–5` on each heuristic (report exact file/element evidence and concrete fixes for anything `< 4`):

1. **First-Impression Clarity (< 2s):** Can a first-time visitor immediately identify what this surface is and the primary action?
2. **Surface Mode Fit:** Does density and hierarchy match its mode (`Persuade` / `Operate` / `Read` / `Experience`) without mixing modes?
3. **Visual Hierarchy & Restraint:** Is there one clear focal point, or are multiple cards/badges/accents fighting for attention?
4. **Information Architecture & Cognitive Load:** Are secondary controls tucked into progressive disclosure rather than crowding the main flow?
5. **Destructive Friction & Safety:** Are reversible actions instant with Undo, and irreversible actions gated by explicit consequence naming?
6. **AI-Slop & Originality Check:** Free of the 5 AI-tell clusters in `references/craft-floor.md`?

---

## 3. `audit [target]` — Technical Quality (A11y, Semantics, Responsive, Perf)

Check and fix every failing item:
- **Landmarks & Headings:** `<header>`, `<nav>`, `<main>`, skip-to-content link, single `<h1>`, no skipped heading levels.
- **Keyboard Navigation:** Full `Tab` / `Shift+Tab` / `Enter` / `Space` / `Escape` flow, logical DOM order, visible `:focus-visible` ring, focus restored to trigger when modals/popovers close.
- **Contrast & Targets:** `>= 4.5:1` normal text, `>= 3:1` large text & UI controls/borders, `>= 44x44px` touch targets on mobile.
- **Semantics & ARIA:** Native `<button>` for actions, `<a href>` for navigation, `<label for>` on all inputs, `aria-label` on icon-only buttons, `aria-hidden="true"` on decorative icons, `aria-live="polite"` on async status/toasts.
- **Native Mobile (when auditing iOS/Android/Expo/SwiftUI):** Verify `44x44pt` (iOS) / `48x48dp` (Android) tap targets, VoiceOver / TalkBack labels and reading order, Dynamic Type / `200%` font scaling without truncation, safe-area/edge-to-edge insets, and reduced-motion compliance.
- **Static Check:** Zero errors from `npx context-docs-kit ui-check <target>`.

---

## 4. `harden [target]` — Edge Cases, Resilience & i18n/RTL

Stress-test the UI against real production failure modes:
- **All 8 Interactive States:** Verify `default`, `hover`, `active`, `focus-visible`, `disabled`, `loading`, `empty`, and `error` actually render and recover cleanly.
- **Text & Data Extremes:** Test 2x long user names/titles (ellipsis or graceful wrap, never overlapping siblings), 0 items, 1 item, and 100+ items (pagination/virtualization).
- **Network & Mutation Resilience:** Double-click submit prevention, optimistic rollback or clear retry action on API failure, offline/timeout message.
- **Localization & RTL (when localized):** Logical CSS (`margin-inline`, `padding-inline`, `text-align: start`), `dir="rtl"` mirroring, `<bdi>` around embedded LTR emails/URLs/IDs, directional chevron flip, no `letter-spacing` on Arabic.
- **Mobile 390px Overflow:** Zero horizontal scroll (`document.documentElement.scrollWidth <= window.innerWidth`).

---

## 5. `clarify [target]` — UX Microcopy, Labels & Error Messages

- Replace vague buttons (`"Submit"`, `"OK"`, `"Click here"`) with concrete action verbs (`"Save changes"`, `"Publish post"`, `"Delete project"`).
- Enforce **button-to-toast verb parity** (`"Archive"` -> `"Archived"`).
- Rewrite apologetic or cryptic errors (`"Oops! Error 500"`) into clear cause + recovery (`"Could not save changes — check your connection and retry."`).
- Cut filler labels, redundant subtitles under self-explanatory headings, and internal engineering jargon.

---

## 6. `optimize [target]` — Frontend Performance & Core Web Vitals

- **LCP (`< 2.5s`):** Mark hero image `fetchpriority="high"` (never `loading="lazy"`), preload critical webfont or use system stack, avoid client-side fetch waterfalls before above-the-fold paint.
- **CLS (`< 0.1`):** Set explicit `width`/`height` or `aspect-ratio` on images, videos, embeds, and loading skeletons; never inject banners above already-painted content.
- **INP (`< 200ms`):** Break up heavy synchronous JS handlers with `scheduler.yield()`, avoid layout thrashing (`getBoundingClientRect` inside write loops), and keep `'use client'` islands small.
- **Bundle & CSS:** Lazy-load heavy charts/editors/modals, use compositor-only animations (`transform`/`opacity`), and eliminate unused third-party scripts.

---

## 7. `polish [target]` — Final Pre-Ship Pass

1. Verify optical alignment across grid edges, icon-to-text baselines, and card padding.
2. Confirm consistent border-radius hierarchy (`outer = inner + padding`) and hover/active parity across sibling controls.
3. Verify zero console errors, zero broken images/404s, and clean light/dark theme contrast.
4. Capture 4-viewport verification (`1440px`, `1024px`, `768px`, `390px`) via `webapp-testing`, Playwright, or Chrome DevTools MCP before ticking UI acceptance criteria.

---

## 8. `doctor` — Design Artifact & Token Drift Repair (Built-In)

Run when the user asks what is stale, drifted, or out of sync across design docs and UI code (never repair drift silently as a side effect of an unrelated UI edit):
1. Compare `context/PRODUCT.md` and `context/DESIGN.md` against actual stylesheets, `@theme` tokens, and UI components.
2. Run `npx context-docs-kit ui-check <src-dir>` to surface static craft, a11y, and anti-slop regressions.
3. Report three concrete lists:
   - **Token drift:** hardcoded hex/px values in UI code that contradict `context/DESIGN.md`.
   - **Doc drift:** tokens or component rules documented in `context/DESIGN.md` that no longer match shipped code.
   - **Craft defects:** errors/warnings from `ui-check`.
4. Only apply repairs after the user confirms which side (code or `DESIGN.md`) is the source of truth.
