# Interactive HTML Wireframe & Discovery Loop (`grilling-and-planning` + Canvas)

Bootstrap is not a text-only questionnaire. When a user explains a product idea
in paragraphs, gaps hide in plain sight — missing navigation, awkward forms,
unlisted fields, and forgotten empty states. When they **click through an
interactive HTML wireframe of their own idea** while talking it through with
you, those gaps surface immediately and get settled before a single doc or line
of production code is written.

This playbook fuses two built-in disciplines into one back-and-forth loop:

1. **`grilling-and-planning`** (`<repo>/.agents/skills/grilling-and-planning/SKILL.md`) — open discovery in the user's own words, continuous playback, side-by-side approaches, relentless single-question decision-tree interrogation, dependencies before dependents, and codebase exploration over asking known facts.
2. **Living Interactive HTML Wireframe Canvas** (`npx context-docs-kit canvas`) — a clickable browser prototype wrapped in the built-in Canvas review shell (Desktop/Mobile viewport toggle, Populated/Empty/Error state toggle, click-to-annotate pins, live-reload, and structured Approve / Request Changes feedback JSON).

---

## 1. When to Run vs. Skip

- **Run** for any project with a user-facing interface: web app, mobile app, desktop app, SaaS dashboard, browser extension, or hybrid UI.
- **Skip** for pure headless backends, SDKs/libraries, or non-visual CLIs. Say so in one line and run `grilling-and-planning` in text (`ARCHITECTURE.md` still runs its presentation gate).

---

## 2. Scratch Hygiene First (Before Writing Any HTML)

HTML wireframes are **interactive discovery scratch**, never committed docs:

1. **Before writing the first HTML file**, check `<repo>/.gitignore`. Ensure `.context-kit/` is listed in `.gitignore` (`npx context-docs-kit canvas` also adds it automatically).
2. **Never save HTML wireframes or raw markup inside `context/` or `context/*.md`.** `context/PRODUCT.md` records the earned surfaces, journeys, actions, field contracts, and business rules; `context/DESIGN.md` records the design tokens and component contracts. The HTML files stay strictly in gitignored `.context-kit/canvas/`.

---

## 3. Delivery Modes (Works on Every Host)

Write your clickable prototype HTML to `.context-kit/canvas/v1-app-wireframe.html` (self-contained inline `<style>` + `<script>`, zero external CDN dependencies), then present it via **Mode 1** (live server) or **Mode 2** (portable static HTML).

### Mode 1 — Live Interactive Canvas Server (Preferred)

Launch the built-in Node HTTP server from the repo root:

```bash
npx context-docs-kit canvas .context-kit/canvas/v1-app-wireframe.html --mode wireframe --open
```

- Shares a key-protected localhost URL (`http://127.0.0.1:<port>/?key=<token>`).
- Gives the user **Populated / Empty / Error** state toggles, **Desktop / Mobile 390px** viewport toggles, **Annotate ON/OFF** click-to-pin feedback, live-reload when you edit the wireframe file, and **Approve / Request Changes** submission saved to `.context-kit/canvas/<slug>.feedback.json`.
- Use `--no-wait` if you want the URL returned immediately while continuing chat turns in parallel.

### Mode 2 — Portable Static Canvas HTML (Universal Fallback)

If a local HTTP server cannot bind (restricted sandbox or headless CI):

```bash
npx context-docs-kit canvas .context-kit/canvas/v1-app-wireframe.html --mode wireframe --static
```

- Emits a single self-contained HTML file into `.context-kit/canvas/` with the exact same viewport/state/annotation controls and a **Copy Feedback JSON** button.
- Update the source file and re-run `--static` on each round so a single browser reload always shows the latest state.

---

## 4. What Makes the HTML Wireframe Actually Useful

A static box diagram teaches almost nothing. Every wireframe iteration MUST be a **clickable, low-to-mid-fidelity interactive app prototype**:

1. **Working App Navigation & Screens:** Clickable sidebar/topbar/bottom tabs that actually switch between every v1 functional surface (e.g., Dashboard, Capture/Create, Detail View, Settings).
2. **Real Interactive Flows (Lightweight Vanilla JS):**
   - Clicking primary CTAs opens modals, slide-over drawers, or inline editors.
   - Submitting a form validates required fields and appends/updates a live mock item in the UI so the user experiences the core value loop end-to-end.
   - Filters, search inputs, tabs, and state transitions (e.g., `Draft -> Active -> Archived`) actually work.
3. **Respond to Canvas State Events:** Listen for `window.addEventListener('cdk:state-change', e => ...)` or `[data-cdk-state="empty"|"error"]` so the Canvas toolbar's `Populated | Empty | Error` toggle switches onboarding, zero-data, and failure states live.
   - Include a **Role toggle** *(when multi-role)* directly in the wireframe header (e.g., `Owner | Member | Guest`) to validate `PRODUCT.md` §2.3 permissions.
4. **Real Domain Language & Sample Data — NEVER Lorem Ipsum:**
   - Use the user's exact nouns, verbs, statuses, and realistic sample records. Placeholder copy hides broken assumptions; real sample data exposes them in two seconds.
5. **Fidelity Discipline by Pass:**
   - **During `PRODUCT.md`:** Clean neutral wireframe/blueprint styling (light slate/neutral canvas, crisp 1px borders, readable system typography, one highlight accent for primary actions). Focus 100% on *how the app works* — surfaces, journeys, actions, fields, business rules, edge cases — not brand colors yet.
   - **During approach selection:** Side-by-side clickable comparison (`Approach A` vs `Approach B`) when 2–3 genuinely different UX shapes are viable.
   - **During `DESIGN.md`:** Use `frontend-craft` (`npx context-docs-kit design-lookup`) and apply 2–3 candidate **Visual Directions** (theme posture, semantic color tokens, type ramp, radii, elevation, and component states) directly onto the converged wireframe screens before drafting `DESIGN.md`.

---

## 5. The Back-and-Forth Turn Protocol

Run this loop during `PRODUCT.md` Stage 2 (The Grill):

### Phase A — Open Discovery (Turns 1–2)
- On brownfield repos, summarize what Stage 1's scan found first so you never re-ask known facts.
- Ask the user to explain the product idea, who it is for, and the core problem in their own words — **one question at a time**, open-ended at first (no rigid menus before you understand the *why*).
- Clarify the named incumbent / status quo failure and the core value loop (trigger → action → system response → outcome).

### Phase B — First Clickable Wireframe (Early, by Turn 3–4)
- Do **not** wait until all product questions are answered. As soon as you understand the core premise and primary workflow, generate **Wireframe v1** showing:
  - Entry / onboarding or primary workspace
  - The main core value loop (creating/acting on the core domain object)
  - Empty / first-run state toggle
- Play back your understanding in 3–4 crisp bullets, share the Canvas URL / file path, and ask:
  > *"Click through this first wireframe — does this match how you picture the app working? Pin any changes or tell me what's missing, wrong, or in the wrong place."*

### Phase C — Iterative Back-and-Forth Loop (Rounds 2..N)
Repeat until every `PRODUCT.md` decision branch is resolved:

1. **Absorb reaction:** Read the user's reply and any Canvas annotations/feedback JSON. Note what they corrected, added, or rejected.
2. **Update the HTML wireframe immediately** whenever a screen, flow, action, field, role permission, business rule, or state changes.
3. **Play it back concisely:** Summarize what changed in the wireframe in 2–3 bullets, share the URL (or note live-reload), and call out any inferred defaults out loud so nothing sneaks in unapproved.
4. **Ask ONE question** down the next unresolved branch of the decision tree, anchored to a concrete element on the wireframe, with your recommendation and cost/reasoning.
5. **Apply Pros/Cons & Closing Rules:** For consequential product trade-offs, name the cost once before recording. If the user says "I don't know yet", close it via `references/closing-questions.md` (cheapest-to-reverse option + reversal cost + register in `v1/CHECKLIST.md` §4).

### Phase D — Product Wireframe Gate (Hard Stop Before `PRODUCT.md` Stage 3)
Before dispatching `product-strategist` in DRAFT mode:

1. Confirm the converged wireframe includes every v1 functional surface, onboarding/first-run state, primary workflow, key user actions, captured fields, and error/limit states.
2. Present a short **Wireframe → `PRODUCT.md` Coverage Check** listing the confirmed surfaces, journeys, features, and any provisional decisions.
3. Ask for explicit sign-off (via Canvas **Approve** or chat reply):
   > *"Click through the final wireframe one last time. Does this accurately reflect everything v1 should do so I can draft `context/PRODUCT.md` from these approved decisions?"*
4. Only on explicit approval, dispatch Stage 3 (`DRAFT`), passing the confirmed decisions (surfaces, journeys, actions, business rules, captured field contracts, edge cases) — **never raw HTML**.

---

## 6. Downstream Continuity (Reuse Across Later Docs)

- **`ARCHITECTURE.md`:** You may render the system architecture plan/Mermaid diagram in the Canvas alongside the ASCII tree and diagram in chat at the Architecture Presentation Gate.
- **`SCHEMA.md`:** Every field and state transition confirmed on the wireframe + recorded in `PRODUCT.md` §4 maps directly into entities, columns, and constraints.
- **`DESIGN.md`:** Reuse the converged wireframe screens to preview candidate visual directions before drafting `DESIGN.md`.
- **Never commit `.context-kit/`.** The wireframe is a living bridge to rock-solid `context/` docs, not a duplicate source of truth.
