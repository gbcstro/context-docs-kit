# Interactive HTML Wireframe & Discovery Loop (`grill-me` + `brainstorming`)

Bootstrap is not a text-only questionnaire. When a user explains a product idea
in paragraphs, gaps hide in plain sight — missing navigation, awkward forms,
unlisted fields, and forgotten empty states. When they **click through an
interactive HTML wireframe of their own idea** while talking it through with
you, those gaps surface immediately and get settled before a single doc or line
of production code is written.

This playbook fuses three disciplines into one back-and-forth loop:

1. **`superpowers:brainstorming`** (`<repo>/.agents/skills/brainstorming/SKILL.md` + `visual-companion.md`) — open discovery in the user's own words, continuous playback, side-by-side approaches, and the browser Visual Companion.
2. **`grill-me`** (`<repo>/.agents/skills/grill-me/SKILL.md`) — relentless single-question decision-tree interrogation, dependencies before dependents, recommended answer with reasoning on every concrete branch, codebase exploration over asking known facts.
3. **Living Interactive HTML Wireframe** — a clickable browser prototype updated turn-by-turn as the user explains the product, so they always see how their idea actually works when built as an app.

---

## 1. When to Run vs. Skip

- **Run** for any project with a user-facing interface: web app, mobile app, desktop app, SaaS dashboard, browser extension, or hybrid UI.
- **Skip** for pure headless backends, SDKs/libraries, or non-visual CLIs. Say so in one line and run `grill-me` + `brainstorming` in text (`ARCHITECTURE.md` still runs its presentation gate).

---

## 2. Scratch Hygiene First (Before Writing Any HTML)

HTML wireframes are **interactive discovery scratch**, never committed docs:

1. **Before writing the first HTML file**, check `<repo>/.gitignore`. If `.superpowers/` is not listed, add `.superpowers/` to `.gitignore` immediately.
2. **Never save HTML wireframes or raw markup inside `context/` or `context/*.md`.** `context/PRODUCT.md` records the earned surfaces, journeys, actions, field contracts, and business rules; `context/DESIGN.md` records the design tokens and component contracts. The HTML files stay strictly in gitignored `.superpowers/`.

---

## 3. Delivery Modes (Works on Every Host)

Pick **Mode 1** whenever the project-local `brainstorming` skill includes its Visual Companion server; otherwise use **Mode 2**.

### Mode 1 — Superpowers Visual Companion (Preferred)

If `<repo>/.agents/skills/brainstorming/scripts/start-server.sh` exists:

1. Read `<repo>/.agents/skills/brainstorming/visual-companion.md` for your host's exact background launch instructions.
2. Start the server with `--project-dir <repo> --open`:
   ```bash
   bash .agents/skills/brainstorming/scripts/start-server.sh --project-dir <repo> --open
   ```
   *(On hosts that reap detached processes or on Windows, follow `visual-companion.md`'s `--foreground` + background-task guidance and read `$STATE_DIR/server-info`.)*
3. Save `url` (always keep the full `?key=...` query string!), `screen_dir`, and `state_dir`.
4. **Each wireframe round writes a fresh versioned file** into `screen_dir` (`product-wireframe-v1.html`, `product-wireframe-v2.html`, `approach-compare-v1.html`, `design-preview-v1.html`). Never reuse a filename; the server auto-serves the newest file and live-reloads the user's tab.
   - Use a **full `<!DOCTYPE html>` document** for clickable multi-screen app wireframes (the server serves it as-is and still injects its helper script for event capture).
   - Use **content fragments** (`.options`, `.cards`, `.split`) for quick side-by-side approach comparisons.
5. **On every turn:**
   - Check `$STATE_DIR/server-info` exists and `$STATE_DIR/server-stopped` does not (restart with the same `--project-dir` if needed).
   - Read `$STATE_DIR/events` to inspect any browser clicks/selections the user made, and merge them with their chat reply.
   - Remind the user of the full URL in your message.
6. When moving temporarily to purely conceptual questions (monetization tiers, legal/compliance constraints, success metrics), push a `waiting-N.html` screen (`Continuing in terminal...`) so stale wireframes don't distract the user.
7. Stop the server cleanly with `stop-server.sh` after the final visual pass (`DESIGN.md` preview, or `PRODUCT.md` if there is no `DESIGN.md`).

### Mode 2 — Standalone Clickable HTML Wireframe (Universal Fallback)

If the Visual Companion server is unavailable (missing script, restricted shell, or user prefers a direct file):

1. Write a **single, self-contained HTML file** (inline `<style>` + `<script>`, zero external CDN dependencies) to:
   ```
   <repo>/.superpowers/wireframes/v1-app-wireframe.html
   ```
2. Open it in the user's browser if the environment allows, or provide the clickable `file://` path (or a one-line local preview command) and tell the user to refresh after each update.
3. Update `v1-app-wireframe.html` in place on each round (optionally keeping a version label in the wireframe toolbar like `Wireframe v3`) so a single browser reload always shows the latest state.

---

## 4. What Makes the HTML Wireframe Actually Useful

A static box diagram teaches almost nothing. Every wireframe iteration MUST be a **clickable, low-to-mid-fidelity interactive app prototype**:

1. **Working App Navigation & Screens:** Clickable sidebar/topbar/bottom tabs that actually switch between every v1 functional surface (e.g., Dashboard, Capture/Create, Detail View, Settings).
2. **Real Interactive Flows (Lightweight Vanilla JS):**
   - Clicking primary CTAs opens modals, slide-over drawers, or inline editors.
   - Submitting a form validates required fields and appends/updates a live mock item in the UI so the user experiences the core value loop end-to-end.
   - Filters, search inputs, tabs, and state transitions (e.g., `Draft -> Active -> Archived`) actually work.
3. **Pinned Wireframe Controls Bar** (clearly separated from the app UI itself):
   - **State toggle:** `Populated` | `Empty / First-Run` | `Error / Limit` — so the user sees onboarding, zero-data empty states, and failure handling concretely.
   - **Role toggle** *(when multi-role)*: e.g., `Owner` | `Member` | `Guest` — visibly hiding/disabling actions per role to validate `PRODUCT.md` §2.3.
   - **Viewport toggle** *(when mobile/responsive)*: `Desktop` | `Mobile (390px)` frame preview.
   - **Decision Callouts toggle** (`Annotations ON/OFF`): numbered pins on specific buttons, fields, or workflows linking straight to the current `grill-me` question or provisional decision.
4. **Real Domain Language & Sample Data — NEVER Lorem Ipsum:**
   - Use the user's exact nouns, verbs, statuses, and realistic sample records. Placeholder copy hides broken assumptions; real sample data exposes them in two seconds.
5. **Fidelity Discipline by Pass:**
   - **During `PRODUCT.md`:** Clean neutral wireframe/blueprint styling (light slate/neutral canvas, crisp 1px borders, readable system typography, one highlight accent for primary actions and active callouts). Focus 100% on *how the app works* — surfaces, journeys, actions, fields, business rules, edge cases — not brand colors yet.
   - **During approach selection:** Side-by-side clickable comparison (`Approach A` vs `Approach B`) when 2–3 genuinely different UX shapes are viable (e.g., single-page command palette vs. multi-tab workspace vs. guided wizard).
   - **During `DESIGN.md`:** Apply 2–3 candidate **Visual Directions** (theme posture, semantic color tokens, type ramp, radii, elevation, and component states) directly onto the converged wireframe screens so the user approves the design system visually on their real app before `DESIGN.md` is drafted.

---

## 5. The Back-and-Forth Turn Protocol

Run this loop during `PRODUCT.md` Stage 2 (The Grill):

### Phase A — Open Discovery (Turns 1–2, `brainstorming` + `grill-me`)
- On brownfield repos, summarize what Stage 1's scan found first so you never re-ask known facts.
- Ask the user to explain the product idea, who it is for, and the core problem in their own words — **one question at a time**, open-ended at first (no rigid menus before you understand the *why*).
- Clarify the named incumbent / status quo failure and the core value loop (trigger → action → system response → outcome).

### Phase B — First Clickable Wireframe (Early, by Turn 3–4)
- Do **not** wait until all product questions are answered. As soon as you understand the core premise and primary workflow, generate **Wireframe v1** showing:
  - Entry / onboarding or primary workspace
  - The main core value loop (creating/acting on the core domain object)
  - Empty / first-run state toggle
- Play back your understanding in 3–4 crisp bullets, share the browser URL / file path, and ask:
  > *"Click through this first wireframe — does this match how you picture the app working? Tell me what's missing, wrong, or in the wrong place."*

### Phase C — Iterative Back-and-Forth Loop (Rounds 2..N)
Repeat until every `PRODUCT.md` decision branch is resolved:

1. **Absorb reaction:** Read the user's reply (and `$STATE_DIR/events` if using Visual Companion). Note what they corrected, added, or rejected.
2. **Update the HTML wireframe immediately** whenever a screen, flow, action, field, role permission, business rule, or state changes.
3. **Play it back concisely:** Summarize what changed in the wireframe in 2–3 bullets, share the URL (or remind them to reload), and call out any inferred defaults out loud so nothing sneaks in unapproved.
4. **Ask ONE `grill-me` question** down the next unresolved branch of the decision tree, anchored to a concrete element on the wireframe, with your recommendation and cost/reasoning:
   > *"Updated the wireframe (v3): added the Quick Log drawer and wired the Empty/Populated toggle. Looking at the drawer fields (Title, Category, Amount, Date) — I recommend making only Title and Amount required so capture stays under 5 seconds, with Date defaulting to today. Does that match your rule, or is Category mandatory too?"*
5. **Apply Pros/Cons & Closing Rules:** For consequential product trade-offs, name the cost once before recording. If the user says "I don't know yet", close it via `references/closing-questions.md` (cheapest-to-reverse option + reversal cost + register in `v1/CHECKLIST.md` §4).

### Phase D — Product Wireframe Gate (Hard Stop Before `PRODUCT.md` Stage 3)
Before dispatching `product-strategist` in DRAFT mode:

1. Confirm the converged wireframe includes every v1 functional surface, onboarding/first-run state, primary workflow, key user actions, captured fields, and error/limit states.
2. Present a short **Wireframe → `PRODUCT.md` Coverage Check** listing the confirmed surfaces, journeys, features, and any provisional decisions.
3. Ask for explicit sign-off:
   > *"Click through the final wireframe one last time. Does this accurately reflect everything v1 should do so I can draft `context/PRODUCT.md` from these approved decisions?"*
4. Only on explicit approval, dispatch Stage 3 (`DRAFT`), passing the confirmed decisions (surfaces, journeys, actions, business rules, captured field contracts, edge cases) — **never raw HTML**.

---

## 6. Downstream Continuity (Reuse Across Later Docs)

- **`ARCHITECTURE.md`:** If the Visual Companion is active, you may render the system architecture diagram in the browser alongside the ASCII tree and diagram in chat at the Architecture Presentation Gate.
- **`SCHEMA.md`:** Every field and state transition confirmed on the wireframe + recorded in `PRODUCT.md` §4 maps directly into entities, columns, and constraints.
- **`DESIGN.md`:** Reuse the converged wireframe screens to preview candidate visual directions (dark/light theme, semantic color tokens, typography scale, spacing, radii, and interactive button/input/modal/empty/error states) before drafting `DESIGN.md`.
- **Never commit `.superpowers/`.** The wireframe is a living bridge to rock-solid `context/` docs, not a duplicate source of truth.
