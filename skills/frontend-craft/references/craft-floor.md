# Craft Floor — Mandatory Pre-Edit Quality Gate

Read this before any UI edit, including small refinements. It defines the non-negotiable quality floor, core design laws, AI-slop bans, and UI copywriting standards.

---

## 1. Non-Negotiable Design Laws

1. **The brief wins.** Honor explicitly pinned aesthetics, eras, materials, fonts, and palettes even when they overlap with a saturated-pattern warning. Redirecting a clear user brief toward your own taste is failure.
2. **Refinement preserves; redesign replaces.**
   - **Refinement** keeps incumbent identity, tokens, behavior, factual copy, and everything outside scope. Ask before changing factual claims or brand copy.
   - **Redesign** keeps product truth, content, function, and native affordances, but treats the old look as anti-reference: commit to a new visual world and update `context/DESIGN.md`. Never split the difference by half-polishing a discarded look.
3. **Spend boldness in one place.** Let one focal element be the memorable thing (hero typography, a tactile interactive artifact, a disciplined color accent). Keep surrounding chrome quiet and cut decoration that does not serve the brief.
4. **Visual authority is evidence, not a filename.** A missing `context/DESIGN.md` does not make an existing app greenfield; inspect existing tokens, stylesheets, and live screens first.

---

## 2. The Five AI-Tell Clusters (Avoid When Free to Choose)

When the user's brief leaves an axis open, do **not** spend that freedom on these overused LLM defaults:

1. **Warm cream + terracotta default:** `#F4F1EA` ground + high-contrast serif + `#D97757` terracotta accent.
2. **Cyber-neon dark default:** Near-black `#0B0B0B` + glowing purple-cyan gradients or acid-green/vermilion highlights on non-tech subjects.
3. **Fake broadsheet:** Hairline newspaper grids with `border-radius: 0` and dense columns regardless of subject matter.
4. **SaaS card kit:** Every section chopped into identical rounded cards with the same `rgba(0,0,0,.1)` drop shadow, uniform radius, and decorative gradient washes.
5. **Template chrome:**
   - Tracked-out `ALL-CAPS` eyebrow labels above every heading
   - Meta strings joined with middle dots (`A · B · C`) or spaced em-dash labels (`WORD — fragment`)
   - Arbitrary `01 / 02 / 03` numbering on non-sequential lists
   - Single-word italic/color highlights inside every headline
   - Monospace fonts used for ordinary UI prose/labels
   - Raw Unicode emoji used as navigation or feature icons
   - `→` appended to every button or link

---

## 3. Hard Quality Floor (Absolute Bans)

- **No Lorem Ipsum or fake PII:** Never use Lorem Ipsum, real postcodes, real phone numbers, or consumer email domains (`@gmail.com`). Use `.example` domains (`alex@acme.example`) and realistic domain data.
- **No stripped focus indicators:** Never use `outline: none` / `outline-none` without a visible `:focus-visible` ring (`>= 3:1` contrast).
- **No `100vh` mobile traps:** Use `100dvh` (or `svh`) so mobile browser address bars do not clip CTAs or cause scroll jumps.
- **No `transition: all`:** Animate only compositor-friendly `transform` and `opacity`, and respect `@media (prefers-reduced-motion: reduce)`.
- **No color-only status:** Always pair status color (error/success/warning) with an icon shape or explicit text label.
- **No nested cards-inside-cards:** Use surface steps, typography, and whitespace before adding another bordered box.
- **No silent or broken touch targets:** Keep mobile interactive hit areas `>= 44x44px` with zero horizontal overflow at `390px`.

---

## 4. All 8 Interactive States

Every interactive control, form, list, and async view must explicitly handle:

| State | Requirement |
|---|---|
| `default` | Clear affordance and readable contrast (`>= 4.5:1` text, `>= 3:1` UI controls) |
| `hover` | Subtle pointer-only feedback (`@media (hover: hover)`) without layout shift |
| `active` | Tactile press feedback (`< 120ms` response) |
| `focus-visible` | Unmistakable keyboard focus ring with offset |
| `disabled` | Reduced contrast + `aria-disabled` or native `disabled` + non-interactive cursor |
| `loading` | Reserved dimensions (zero CLS), disabled duplicate submit, spinner/skeleton with `aria-busy="true"` |
| `empty` | One-sentence explanation of what belongs here + primary create/import CTA |
| `error` | Inline, non-apologetic statement of what failed + exact recovery action (retry / fix field) |

---

## 5. UI Copywriting Craft

- **Write from the user's world, not the schema:** "Notifications", not "Webhook Config"; "Save changes", not "Submit".
- **Action-to-feedback verb parity:** Button `"Publish"` -> toast `"Published"`; `"Archive"` -> `"Archived"`; `"Delete workspace"` -> `"Workspace deleted"`.
- **Non-apologetic, actionable errors:** State what happened and what to do next (`"Card declined — check the expiry date or try another card."`), never `"Oops! Something went wrong :("`.
- **Screen copy ceiling (`Persuade`):** One primary section per screen, no redundant captions under self-explanatory visuals, and ~60–80 words per visual hero.
