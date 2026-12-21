---
name: bootstrapping-context-docs
description: Use when starting a new project or repo that has no context/ or foundation docs yet, when the user asks to set up a PRD, product doc, architecture doc, schema doc, design doc or coding conventions before writing code, when an existing project's context/ folder is missing or incomplete, when a project's stack and constraints have never been written down, or when scattered docs (prd.md, blueprint.md, ai-rules.md) need consolidating into a single source of truth. Combines built-in grilling-and-planning with an interactive back-and-forth HTML wireframe Canvas during product discovery. Do not use to fix docs that have drifted from the code (use aligning-context-docs) or to close a version and open the next one (use versioning-context-docs).
license: MIT
---

# Bootstrapping Context Docs

## Overview

A context doc records **decisions that have been earned by interrogation** — not fields filled into a template. The folder is the contract every later change is checked against, so a doc containing a guess is worse than a doc containing an admitted unknown.

**Core principle:** you are not producing documents. You are extracting decisions the user already half-holds, pricing the ones they haven't costed, **making the product visible and clickable in a live HTML wireframe while they explain it**, and forcing unsettled choices into the cheapest form that can still be reversed.

Bootstrap combines built-in **`grilling-and-planning`** (one-question decision-tree interrogation, open Socratic discovery, continuous playback, side-by-side approaches) with a **living interactive HTML wireframe Canvas** (`npx context-docs-kit canvas`, `references/wireframe-loop.md`) that evolves turn-by-turn as the user describes their app — so they can click through screens, flows, forms, and states and immediately see how their idea actually works before a single doc is drafted.

A generated template and a grilled doc look similar and behave nothing alike. The template is full of gaps nobody can see. The grilled doc has none — every question in it was closed before it was written, and the ones that could not be settled are decisions the user made knowingly, registered where they stay visible.

## When to Use

- A project has no `context/`, `docs/`, or foundation docs and code is about to be written
- The user asks for a PRD, product doc, architecture doc, schema, design doc, or coding conventions
- A `context/` folder exists but is empty or partial (resume it — see `references/wiring.md`)
- Scattered docs exist under other names and need consolidating into one chain
- Nobody has written down the stack, the constraints, or why they were chosen

**Do NOT use for:** docs that exist but no longer match the code — that is `aligning-context-docs`; closing a version and opening the next — that is `versioning-context-docs`; adding one section to an already-complete doc set (just edit it); project-specific conventions that belong in the repo's agent file rather than a doc; or a throwaway script.

## Before the First Question

Four files, in this strict order — **run the project-folder skill preflight before anything else**:

1. **`references/hosts.md`** — which host you are on (`-a <agent>`), whether you have persona subagents, and whether the agent file supports `@file` imports. Two of the three answers change what you write into the user's repo, so resolve them first.
2. **`references/dependencies.md`** — **mandatory project-folder skill preflight (NEVER global).** Before asking a single product question, verify that all **11 core `context-docs-kit` skills** (4 doc-lifecycle + 7 built-in super-skills) and the **4 external companions** (`brand-guidelines`, `webapp-testing`, `doc-coauthoring`, `internal-comms`) exist inside `<repo>/.agents/skills/<name>/SKILL.md`. Global installs (`~/.agents/skills/`, `~/.claude/skills/`, `~/.gemini/skills/`) and host plugin copies do **NOT** count — report any missing skills and ask the user before installing them into the project folder (`npx skills add ...`, never `-g`), then read `<repo>/.agents/skills/grilling-and-planning/SKILL.md` directly if installed mid-session. Check again before the closing summary.
3. **`references/wiring.md`** — where you enter: greenfield, brownfield, or resume. Also ensure `.context-kit/` (and `.superpowers/` if present) is listed in `<repo>/.gitignore` before writing any wireframe scratch files.
4. **`references/wireframe-loop.md`** — how to run the interactive HTML wireframe back-and-forth loop via `npx context-docs-kit canvas <wireframe.html>` (live local server preferred; `--static` portable `.context-kit/canvas/` HTML fallback) alongside `grilling-and-planning`.

## The Doc Contract

Every doc in the set carries the same header and closing sections. Read **`references/doc-contract.md`** before drafting anything — it holds the exact header skeleton, field rules, and closing-section template.

Three things it is worth carrying in your head for the whole pass:

- **`v` means the project version, never a doc's revision.** A doc's revision is a bare integer. `v1` is the product; `Revision: 3` is the file.
- **Present tense only.** A doc says what is decided now, never how it got there. Reasons live in `context/PROGRESS/v1/changelog/`. See `references/history-discipline.md`.
- **No doc ships with a hole in it.** There is no `## Open Questions` section anywhere in the set. Every question closes before its doc is drafted. See `references/closing-questions.md`.

## Flow

```dot
digraph bootstrap {
    "Resolve host\n(references/hosts.md)" [shape=box];
    "Project-folder skill preflight\n(11 core skills + 4 external companions\nin .agents/skills/)" [shape=box];
    "context/ docs exist?" [shape=diamond];
    "Resume at first missing doc" [shape=box];
    "Repo has existing code or docs?" [shape=diamond];
    "Scan and reconcile\n(pre-fill decisions)" [shape=box];
    "Propose doc set, confirm with user" [shape=box];
    "Start v1 progress\n(context/PROGRESS/v1/)" [shape=box];
    "Run per-doc pass for next doc in dependency order\n(PRODUCT: grilling-and-planning + HTML wireframe Canvas)" [shape=box];
    "User approved doc?" [shape=diamond];
    "More docs in set?" [shape=diamond];
    "Wire into agent file" [shape=box];
    "Finalize v1/CHECKLIST.md\nchecklist + acceptance criteria" [shape=box];
    "User approved v1 scope?" [shape=diamond];
    "Propose project personas" [shape=box];
    "Final project-folder skill check" [shape=box];
    "Done" [shape=doublecircle];

    "Resolve host\n(references/hosts.md)" -> "Project-folder skill preflight\n(11 core skills + 4 external companions\nin .agents/skills/)";
    "Project-folder skill preflight\n(11 core skills + 4 external companions\nin .agents/skills/)" -> "context/ docs exist?";
    "context/ docs exist?" -> "Resume at first missing doc" [label="yes, partial"];
    "context/ docs exist?" -> "Repo has existing code or docs?" [label="no"];
    "Repo has existing code or docs?" -> "Scan and reconcile\n(pre-fill decisions)" [label="yes"];
    "Repo has existing code or docs?" -> "Propose doc set, confirm with user" [label="no"];
    "Scan and reconcile\n(pre-fill decisions)" -> "Propose doc set, confirm with user";
    "Resume at first missing doc" -> "Run per-doc pass for next doc in dependency order\n(PRODUCT: grilling-and-planning + HTML wireframe Canvas)";
    "Propose doc set, confirm with user" -> "Start v1 progress\n(context/PROGRESS/v1/)";
    "Start v1 progress\n(context/PROGRESS/v1/)" -> "Run per-doc pass for next doc in dependency order\n(PRODUCT: grilling-and-planning + HTML wireframe Canvas)";
    "Run per-doc pass for next doc in dependency order\n(PRODUCT: grilling-and-planning + HTML wireframe Canvas)" -> "User approved doc?";
    "User approved doc?" -> "Run per-doc pass for next doc in dependency order\n(PRODUCT: grilling-and-planning + HTML wireframe Canvas)" [label="no, revise"];
    "User approved doc?" -> "More docs in set?" [label="yes"];
    "More docs in set?" -> "Run per-doc pass for next doc in dependency order\n(PRODUCT: grilling-and-planning + HTML wireframe Canvas)" [label="yes"];
    "More docs in set?" -> "Wire into agent file" [label="no"];
    "Wire into agent file" -> "Finalize v1/CHECKLIST.md\nchecklist + acceptance criteria";
    "Finalize v1/CHECKLIST.md\nchecklist + acceptance criteria" -> "User approved v1 scope?";
    "User approved v1 scope?" -> "Finalize v1/CHECKLIST.md\nchecklist + acceptance criteria" [label="no, revise"];
    "User approved v1 scope?" -> "Propose project personas" [label="yes"];
    "Propose project personas" -> "Final project-folder skill check";
    "Final project-folder skill check" -> "Done";
}
```

## The Doc Set

Confirm the set with the user before writing anything. Default is adaptive, not fixed:

| Doc | Include when | Persona |
|---|---|---|
| `PRODUCT.md` | always | `product-strategist` |
| `GLOSSARY.md` | always | `product-strategist` |
| `ARCHITECTURE.md` | always | `solutions-architect` |
| `SCHEMA.md` | the project has persistent data | `data-modeler` |
| `DESIGN.md` | the project has a user interface | `product-designer` |
| `RULES.md` | always | `engineering-standards` |

Additional docs when the project warrants them — see `references/optional-docs.md`. A CLI tool with no persistence gets four docs, not six with two stubs. Say which you are dropping and why, then let the user correct you.

As soon as the doc set is confirmed, start `context/PROGRESS/v1/` (`CHECKLIST.md` with `Status: open` plus empty `changelog/`, `specs/`, `plans/`, and `sdd/` folders holding `.gitkeep`). As each doc is grilled and approved, the **decision itself** goes into the main context file (`PRODUCT.md`, `GLOSSARY.md`, `ARCHITECTURE.md`, `SCHEMA.md`, `DESIGN.md`, `RULES.md`, etc.) in present tense, **why that decision was made** (rationale, rejected alternatives, accepted trade-offs) is logged in `context/PROGRESS/v1/changelog/YYYY-MM-DD.md`, and provisional decisions are registered in `v1/CHECKLIST.md` §4. Always `v1`; there is no path that starts anywhere else.

## The Per-Doc Pass

Five stages. **Only stages 2 and 5 involve the user.**

| # | Stage | Who | Interactive |
|---|---|---|---|
| 1 | Scan | the doc's persona | no |
| 2 | **Grill** | you, in the main conversation, wearing the persona | **yes** |
| 3 | Draft | the doc's persona | no |
| 4 | Review | the critic | no |
| 5 | **Gate** | the user | **yes** |

**Subagents cannot talk to the user.** They run in isolation with no channel to ask anything. The interview therefore happens in the main conversation — you adopt the persona from `references/<doc>.md` and grill directly. Never dispatch an agent to "interview the user."

On a host without subagents, stages 1, 3 and 4 run inline instead of being dispatched. The sequence does not change. `references/hosts.md` says exactly how, and why stage 4 must be its own turn.

Stage 1 reads manifests, layout, migrations, CI, and pre-existing docs, and returns facts to pre-fill your questions. Skip it on a truly empty repo.

**`ARCHITECTURE.md` and `RULES.md` add an advise step at the end of stage 1**, on empty repos too. Dispatch the persona in ADVISE mode with the approved upstream docs and the scan report. `solutions-architect` returns the infrastructure and approach this project should follow; `engineering-standards` returns the code organization, principles and workflow. Each recommendation comes with its cost and the trigger to move up a rung. Those recommendations are what you grill with: every question in stage 2 opens with the advised option, its cost, and the runner-up. The user decides; an advised option never reaches the draft unless the user approved it. For `ARCHITECTURE.md`, settle the binding constraint before dispatching: ADVISE without it returns only constraint candidates.

Stage 3 writes the doc from **approved answers only** — stating what is decided in present tense, not why alternatives were rejected.

Stage 4 is adversarial and independent — `references/critic.md`. A persona reviewing its own draft carries the blind spots that produced it. Fix what the critic finds, or park it, before the gate.

Stage 5 is a hard stop. Do not begin the next doc until the user approves this one. Once approved, log the **why** behind its key decisions (rationale, rejected alternatives, accepted trade-offs) to today's `context/PROGRESS/v1/changelog/YYYY-MM-DD.md` — keeping the main context file clean of history and decision-justification prose.

### Passes with extra interactive gates

- **`PRODUCT.md`** — the **Interactive HTML Wireframe Loop & Product Wireframe Gate** (for any product with a UI). During Stage 2, combine `grilling-and-planning` with a living clickable HTML wireframe in gitignored `.context-kit/canvas/` via `npx context-docs-kit canvas` (live server or `--static` portable HTML). Build the first clickable wireframe early as the user explains the product and iterate it back-and-forth after every turn so they see and click how their idea works as an app — surfaces, navigation, actions, forms, business rules, and empty/error states. Get explicit approval on the converged wireframe before Stage 3 drafts `PRODUCT.md`. `references/wireframe-loop.md`, `references/product.md`.
- **`ARCHITECTURE.md`** — the **Architecture Presentation Gate** sits between stages 2 and 3. You present the stack, the repo tree and the system diagram (in chat, and optionally in the interactive Canvas if open), and the user approves the picture before a word of the doc is written. `references/architecture.md`.
- **`DESIGN.md`** — **Visual Direction Preview** (when the HTML wireframe exists). Use `frontend-craft` (`npx context-docs-kit design-lookup`) and apply candidate design directions (theme palettes, typography ramp, radii, component states) onto a styled preview of the converged wireframe in `.context-kit/canvas/` so the user compares real visual directions before drafting `DESIGN.md`. `references/design.md`, `references/wireframe-loop.md`.
- **`RULES.md`** — design principles are settled by the **worked-example loop**, not by a question. Every principle arrives with a concrete scenario from this codebase and is agreed on the example, not the abstraction. `references/rules.md`.

## Grilling, Brainstorming & Wireframe Rules

Combine built-in **`grilling-and-planning`** (`<repo>/.agents/skills/grilling-and-planning/SKILL.md`) and **`references/wireframe-loop.md`** throughout Stage 2:

1. **One question at a time.** Never bundle. Walk down each branch of the decision tree resolving dependencies before dependents.
2. **Get them describing first, then recommend.** At the start of `PRODUCT.md`, let the user describe their idea and *why* in their own words before steering with option menus. On every concrete decision thereafter, include a recommendation with your reasoning ("Postgres — you already run it in compose, and the relational shape here is obvious. Object here if you expect document-shaped data.").
3. **Iterate a live clickable HTML wireframe while they explain (`wireframe-loop.md` + `npx context-docs-kit canvas`).** For any product with a UI, build the first clickable HTML wireframe within the first 2–3 product turns and update it every round as the user refines features, flows, and fields. Play back what changed concisely, read any pinned Canvas annotations/verdicts, and anchor the next single question directly to a screen, button, or field on the wireframe.
4. **Lay out real approaches before locking big directions.** When multiple product, UX, or architectural shapes are viable, sketch 2–3 realistic options (side-by-side in the HTML wireframe for UI/UX choices) with honest trade-offs and a recommendation.
5. **Explore the codebase instead of asking anything the code answers.** Reading `package.json` is faster than asking, and asking a question the repo already answers erodes trust in every other question.
6. **Dependencies before dependents & hardest constraint early.** Resolve the decision that constrains others first, and give the binding constraint its own top-level section in `ARCHITECTURE.md`.
7. **Show, don't state, when a decision has a shape.** A screen or workflow (HTML wireframe Canvas), a repo layout and data flow (architecture diagram), a visual palette (styled wireframe preview), a coding principle (worked code example) — render it and let the user react to the concrete artifact.

Load `grilling-and-planning` and `doc-coauthoring` directly from `<repo>/.agents/skills/` (never assuming global copies). Use `doc-coauthoring`'s structured collaborative drafting discipline during Stage 3. See `references/ecosystem.md` for the built-in super-skills and optional startup/company skill ecosystem.

## Pros/Cons Discipline

For every **consequential** decision — anything a future change would be expensive to reverse — do all three:

1. **Name the realistic options with their actual cost.** Two or three, not an encyclopedia. Costs must be real, not symmetrical filler.
2. **Recommend one, with the reason tied to this project's constraints**, not to general popularity.
3. **Never let a choice be recorded blind.** If the user picks an option without acknowledging its main downside, state that downside once and ask them to confirm. Then record it as settled and move on.

```
> "Let's use SQLite."

  Confirming the cost: SQLite means you own
  conflict resolution when sync arrives, since
  there's no server-side merge. Accept, or want
  to look at the alternative?
```

**Calibrate depth to demonstrated fluency, not to a self-assessment.** When answers show the user already knows a domain, compress to one-line tradeoffs. When answers are hesitant or generic, expand. Never skip step 3 regardless of fluency — it costs one sentence and prevents silent regret.

**Never introduce a library, service, or architectural approach the user has not explicitly confirmed.** Recording an unconfirmed vendor choice as settled is the single most damaging thing this skill can do, because every later doc inherits it.

## Closing Questions — No Parking

**A question is closed before the doc is drafted, one of three ways.** There is
no `## Open Questions` section in any doc. Full procedure in
`references/closing-questions.md`; the shape of it:

| Closure | When | What the doc says |
|---|---|---|
| **Decided** | the user picks, knowing the cost | the decision, present tense |
| **Provisionally decided** | they genuinely cannot settle it yet | the decision, present tense — and it is registered in `v1/CHECKLIST.md` §4 |
| **Descoped** | nothing sensible can be decided at all | nothing; the thing it concerns moves to `## Out of Scope for v1` |

The middle one is the work. "I don't know yet" is not an answer you accept and
write down — it is the start of a shorter conversation:

1. Name the option that is **cheapest to reverse**, not the one that is best if the guess is right.
2. State the reversal cost concretely.
3. Get it accepted as the decision **in force**, not as a placeholder.
4. Write it into the doc with **no hedging language** — no `TBD`, no "for now", no "probably".
5. Register it in `v1/CHECKLIST.md` §4 with what would settle it and what changing it costs.

**None of this softens the rule against inventing.** A provisional decision and an
invented specific look identical on the page; what separates them is that the
user chose it, knew it was unsettled, and it is registered with a reversal cost.
A `$4.99/mo` you supplied because it sounded reasonable is still the worst defect
available to this skill. `v1 is free` after an actual exchange is a decision.

Closing costs more effort than parking, not less — that is the point. The cost
moves from a future reader, who cannot pay it, to this conversation, where it is
cheap.

## Closing the Pass

Not done when the last doc is approved. Three steps remain, in order (`context/PROGRESS/v1/` and its `changelog/`, `specs/`, `plans/`, and `sdd/` folders were already started right after doc-set confirmation):

1. **Wire the agent file** — `references/wiring.md` §3, using the import or the inline block per `references/hosts.md`. An unwired `context/` is inert.
2. **Finalize `context/PROGRESS/v1/CHECKLIST.md`** — read every approved doc and complete the v1 checklist in plain product language: product features with **Use case** and **How it works** bullets, very simple one-liners for setup/non-product work, explicit out-of-scope items, and no file references or `Source:` citations. Keep every §4 provisional decision registered during the passes. Confirm `.context-kit/` is in `.gitignore`, and gate the checklist with the user like any other doc. Full spec in `references/history-discipline.md`.
3. **Propose project personas** — `references/project-agents.md`. From the approved docs, propose up to five project-specific agents (domain expert, stack reviewer, schema guardian, …), let the user pick, write them to `context/agents/`, render them for each host, and add the Project Agents table to the agent file. The user may decline; then skip it.

Then tell the user what happens next: changes inside v1 go through `aligning-context-docs`, and v1 closes only when they say so, through `versioning-context-docs`.

## Red Flags — STOP

| Rationalization | Reality |
|---|---|
| "I'll draft the docs and let them edit" | Editing a template is not deciding. Grill first. |
| "I already have these skills installed globally, skip preflight" | Global and plugin installs do NOT satisfy the project check. Verify all 11 core skills + 4 external companions in `<repo>/.agents/skills/` (never `-g`), and ask the user before installing any missing ones. |
| "Let's finish all `PRODUCT.md` questions in text first and draw a wireframe later" | Users catch missing flows, awkward navigation, and unlisted fields in seconds when clicking an HTML wireframe, and miss them in paragraphs. Build the first clickable wireframe early and iterate it back-and-forth while they explain the product. |
| "I'll save the HTML wireframe inside `context/` so it's preserved" | Never. HTML wireframes live only in gitignored `.context-kit/canvas/`. Only earned decisions, surfaces, journeys, field contracts, and tokens enter `context/*.md`. |
| "I'll put Lorem Ipsum / placeholder boxes in the wireframe" | Placeholder text hides product flaws. Use real domain nouns, actions, and realistic sample records. |
| "This project is simple, skip the doc-set confirmation" | Simple projects are where unexamined assumptions cost most. |
| "I'll write SCHEMA now and reconcile with PRODUCT later" | Dependents after dependencies. Always. |
| "I don't know their price point, I'll put something reasonable" | Inventing decisions is the main failure. Close it: cheapest-to-reverse option, reversal cost, user's assent, register it. |
| "They don't know, so I'll note it as an open question" | Docs carry no open questions. Convert it into a provisional decision or descope it. |
| "I'll write TBD, it's honest" | It is a hole that reads as honesty. Downstream docs get written against it. |
| "They clearly know this, tradeoffs would be condescending" | One sentence naming the cost. Always. |
| "I'll ask these five things together to save time" | One question at a time. |
| "The stack is obvious for this kind of project" | Never record an unconfirmed library or service. |
| "I'll dispatch an agent to interview them" | Subagents cannot talk to the user. |
| "No subagents here, so I'll skip the review stage" | Run it inline, in its own turn. The review is the stage, not the agent. |
| "There's an existing prd.md, I'll just rename it" | Reconcile and interrogate it. Inherited docs carry unexamined assumptions. |
| "Five docs is the standard, write all five" | Adaptive set. A stub doc teaches nothing. |
| "The docs are written, we're done" | Not done until the agent file is wired and `v1/CHECKLIST.md` is approved. |
| "I'll describe the architecture in the doc, that's clearer than a diagram" | Present the tree and the diagram first. The user corrects a picture; they nod at a paragraph. |
| "They agreed to the principle, the example is busywork" | The example is what they agreed to. A principle with no accepted example does not enter `RULES.md`. |
| "This project already shipped, so start at v2" | The first `PROGRESS` file is always `v1`. What shipped before was never tracked here. |
| "The checklist is obvious, acceptance criteria are overkill" | Without them nobody can say whether v1 is done, so v1 never ends. |
| "v1 looks complete, I'll mark it done" | Only the user closes a version. |
| "I'll note in the doc that this replaced the earlier approach" | History is never inline. It goes in `v1/changelog/`; the doc stays present tense. |
| "This `@context/RULES.md` line works everywhere" | Only on hosts with import support. Check `references/hosts.md` or the rules silently never apply. |

## Reference Index

Load only what the current pass needs.

| File | When |
|---|---|
| `references/hosts.md` | first, before anything else |
| `references/dependencies.md` | second, before the first question — project-folder-only check for all 11 core skills + 4 external companions |
| `references/wiring.md` | third, and again at the end |
| `references/wireframe-loop.md` | during `PRODUCT.md` (interactive HTML wireframe loop & gate) and `DESIGN.md` (visual direction preview) |
| `references/doc-contract.md` | before drafting any doc |
| `references/closing-questions.md` | any time the user cannot answer, and before every gate |
| `references/product.md` | PRODUCT.md pass |
| `references/glossary.md` | GLOSSARY.md pass |
| `references/architecture.md` | ARCHITECTURE.md pass |
| `references/schema.md` | SCHEMA.md pass |
| `references/design.md` | DESIGN.md pass |
| `references/rules.md` | RULES.md pass |
| `references/ecosystem.md` | mapping the 6-pillar startup/company skill ecosystem & video/media workflow into docs and `AGENTS.md` |
| `references/critic.md` | stage 4 of every pass |
| `references/optional-docs.md` | doc-set proposal, if the core six don't fit |
| `references/history-discipline.md` | closing the pass, and any revision to a doc already approved |
| `references/project-agents.md` | closing the pass, step 4 — project-specific personas |
