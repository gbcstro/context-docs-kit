---
name: bootstrapping-context-docs
description: Use when starting a new project or repo that has no context/ or foundation docs yet, when the user asks to set up a PRD, product doc, architecture doc, schema doc, design doc, feature map or coding conventions before writing code, when an existing project's context/ folder is missing or incomplete, when a project's stack and constraints have never been written down, or when scattered docs (prd.md, blueprint.md, ai-rules.md) need consolidating into a single source of truth. Do not use to fix docs that have drifted from the code (use aligning-context-docs) or to close a version and open the next one (use versioning-context-docs).
license: MIT
---

# Bootstrapping Context Docs

## Overview

A context doc records **decisions that have been earned by interrogation** — not fields filled into a template. The folder is the contract every later change is checked against, so a doc containing a guess is worse than a doc containing an admitted unknown.

**Core principle:** you are not producing documents. You are extracting decisions the user already half-holds, pricing the ones they haven't costed, and forcing the ones they haven't made into the cheapest form that can still be reversed.

A generated template and a grilled doc look similar and behave nothing alike. The template is full of gaps nobody can see. The grilled doc has none — every question in it was closed before it was written, and the ones that could not be settled are decisions the user made knowingly, registered where they stay visible.

## When to Use

- A project has no `context/`, `docs/`, or foundation docs and code is about to be written
- The user asks for a PRD, product doc, architecture doc, schema, design doc, feature map, or coding conventions
- A `context/` folder exists but is empty or partial (resume it — see `references/wiring.md`)
- Scattered docs exist under other names and need consolidating into one chain
- Nobody has written down the stack, the constraints, or why they were chosen

**Do NOT use for:** docs that exist but no longer match the code — that is `aligning-context-docs`; closing a version and opening the next — that is `versioning-context-docs`; adding one section to an already-complete doc set (just edit it); project-specific conventions that belong in the repo's agent file rather than a doc; or a throwaway script.

## Before the First Question

Four files, in this order:

1. **`references/hosts.md`** — which host you are on, whether you have persona subagents, and whether the agent file supports `@file` imports. Two of the three answers change what you write into the user's repo, so resolve them now, not at the wiring step.
2. **`references/dependencies.md`** — the companion-skill preflight. `npx skills add` cannot install the skills `RULES.md` §2.1 routes to, so check for them now and install any that are missing into the project's `.agents/skills/` (symlinked to each host). Check again before the closing summary.
3. **`references/wiring.md`** — where you enter: greenfield, brownfield, or resume.
4. **`references/pacing.md`** — ask the pace once (**standard** recommended, **quick**, or **deep**), then take one brief from the user that pre-answers most of the set. The pace decides which questions are asked one at a time and which go on a decision sheet, and it is why a full set takes under an hour instead of three.

## The Doc Contract

Every doc in the set carries the same header and closing sections. The full contract is in **`references/doc-contract.md`** — read it before drafting anything.

```markdown
# <Project> — <Doc Title>

**Project version:** v1
**Revision:** 1
**Last updated:** YYYY-MM-DD          <- the real current date, never invented
**Depends on:** [PRODUCT.md](./PRODUCT.md), [ARCHITECTURE.md](./ARCHITECTURE.md)
```

Three things it is worth carrying in your head for the whole pass:

- **`v` means the project version, never a doc's revision.** A doc's revision is a bare integer. `v1` is the product; `Revision: 3` is the file.
- **Present tense only.** A doc says what is decided now, never how it got there. Reasons live in `context/PROGRESS/v1/changelog/`. See `references/history-discipline.md`.
- **No doc ships with a hole in it.** There is no `## Open Questions` section anywhere in the set. Every question closes before its doc is drafted. See `references/closing-questions.md`.

## Flow

```dot
digraph bootstrap {
    "Resolve host\n(references/hosts.md)" [shape=box];
    "Pick pace, take one brief\n(references/pacing.md)" [shape=box];
    "context/ docs exist?" [shape=diamond];
    "Resume at first missing doc" [shape=box];
    "Repo has existing code or docs?" [shape=diamond];
    "Scan and reconcile\n(pre-fill decisions)" [shape=box];
    "Propose doc set, confirm with user" [shape=box];
    "Run per-doc pass for next doc\nin dependency order" [shape=box];
    "User approved doc?" [shape=diamond];
    "More docs in set?" [shape=diamond];
    "Wire into agent file" [shape=box];
    "Draft v1/CHECKLIST.md\nchecklist + acceptance criteria" [shape=box];
    "User approved v1 scope?" [shape=diamond];
    "Create empty v1/ folders" [shape=box];
    "Install context/check-context.mjs\nand run it" [shape=box];
    "Propose project personas" [shape=box];
    "Done" [shape=doublecircle];

    "Resolve host\n(references/hosts.md)" -> "Pick pace, take one brief\n(references/pacing.md)";
    "Pick pace, take one brief\n(references/pacing.md)" -> "context/ docs exist?";
    "context/ docs exist?" -> "Resume at first missing doc" [label="yes, partial"];
    "context/ docs exist?" -> "Repo has existing code or docs?" [label="no"];
    "Repo has existing code or docs?" -> "Scan and reconcile\n(pre-fill decisions)" [label="yes"];
    "Repo has existing code or docs?" -> "Propose doc set, confirm with user" [label="no"];
    "Scan and reconcile\n(pre-fill decisions)" -> "Propose doc set, confirm with user";
    "Resume at first missing doc" -> "Run per-doc pass for next doc\nin dependency order";
    "Propose doc set, confirm with user" -> "Run per-doc pass for next doc\nin dependency order";
    "Run per-doc pass for next doc\nin dependency order" -> "User approved doc?";
    "User approved doc?" -> "Run per-doc pass for next doc\nin dependency order" [label="no, revise"];
    "User approved doc?" -> "More docs in set?" [label="yes"];
    "More docs in set?" -> "Run per-doc pass for next doc\nin dependency order" [label="yes"];
    "More docs in set?" -> "Wire into agent file" [label="no"];
    "Wire into agent file" -> "Draft v1/CHECKLIST.md\nchecklist + acceptance criteria";
    "Draft v1/CHECKLIST.md\nchecklist + acceptance criteria" -> "User approved v1 scope?";
    "User approved v1 scope?" -> "Draft v1/CHECKLIST.md\nchecklist + acceptance criteria" [label="no, revise"];
    "User approved v1 scope?" -> "Create empty v1/ folders" [label="yes"];
    "Create empty v1/ folders" -> "Install context/check-context.mjs\nand run it";
    "Install context/check-context.mjs\nand run it" -> "Propose project personas";
    "Propose project personas" -> "Done";
}
```

## The Doc Set

Confirm the set with the user before writing anything. Default is adaptive, not fixed:

| Doc | Include when | Persona |
|---|---|---|
| `PRODUCT.md` | always | `product-strategist` |
| `ARCHITECTURE.md` | always | `solutions-architect` |
| `SCHEMA.md` | the project has persistent data | `data-modeler` |
| `DESIGN.md` | the project has a user interface | `product-designer` |
| `FEATURES.md` | always — the feature map: every feature, how a user reaches it, what proves it works | `feature-mapper` |
| `RULES.md` | always | `engineering-standards` |

The chain is `PRODUCT → ARCHITECTURE → SCHEMA → DESIGN → FEATURES → RULES`. `FEATURES.md` comes after every doc it maps and before `RULES.md`, which builds its testing conventions and Enforcement Map on it. For a CLI or library it maps commands or public API calls instead of screens.

Additional docs when the project warrants them — see `references/optional-docs.md`. A CLI tool with no persistence gets three docs, not five with two stubs. Say which you are dropping and why, then let the user correct you.

The pass ends with two more files that are not docs and are not optional: `context/PROGRESS/v1/CHECKLIST.md` and `context/PROGRESS/v1/changelog/`.

## The Per-Doc Pass

Five stages. **Only stages 2 and 5 involve the user.**

| # | Stage | Who | Interactive |
|---|---|---|---|
| 1 | Scan (and Advise) | the doc's persona, in the background | no |
| 2 | **Grill** — one-way doors one at a time, then one decision sheet | you, in the main conversation, wearing the persona | **yes** |
| 3 | Draft | the doc's persona, in the background | no |
| 4 | Review | the critic, in the background | no |
| 5 | **Gate** — a short summary, not the whole file | the user | **yes** |

**Pipeline the passes.** The next doc depends on this doc's approved *decisions*, not its prose. As soon as stage 2 ends, dispatch stages 3–4 in the background, start the next doc's stage 1, and open its one-way doors. Take each gate when its draft and review land, between two questions. `references/pacing.md` §5–§6. In **deep**, the bank in `references/<doc>.md` runs one question at a time; in standard and quick, its **Fast path** block says which questions are one-way doors and what goes on the sheet.

**Subagents cannot talk to the user.** They run in isolation with no channel to ask anything. The interview therefore happens in the main conversation — you adopt the persona from `references/<doc>.md` and grill directly. Never dispatch an agent to "interview the user."

On a host without subagents, stages 1, 3 and 4 run inline instead of being dispatched. The sequence does not change. `references/hosts.md` says exactly how, and why stage 4 must be its own turn.

Stage 1 reads manifests, layout, migrations, CI, and pre-existing docs, and returns facts to pre-fill your questions. Skip it on a truly empty repo.

**`ARCHITECTURE.md`, `FEATURES.md` and `RULES.md` add an advise step at the end of stage 1**, on empty repos too. `feature-mapper` returns the proof each invariant needs, including formal methods where the risk earns them (`references/verification.md` §3). Dispatch the persona in ADVISE mode with the approved upstream docs and the scan report. `solutions-architect` returns the infrastructure and approach this project should follow; `engineering-standards` returns the code organization, principles and workflow. Each recommendation comes with its cost and the trigger to move up a rung. Those recommendations are what you grill with: every question in stage 2 opens with the advised option, its cost, and the runner-up. The user decides; an advised option never reaches the draft unless the user approved it. For `ARCHITECTURE.md`, settle the binding constraint before dispatching: ADVISE without it returns only constraint candidates.

Stage 3 writes the doc from **approved answers only**, with unknowns parked.

Stage 4 is adversarial and independent — `references/critic.md`. A persona reviewing its own draft carries the blind spots that produced it. Fix what the critic finds, or park it, before the gate.

Stage 5 is a hard stop for this doc: nothing downstream is drafted against it until the user approves it. The next doc's questions may run while it waits, because they depend only on decisions the user already approved. If the gate changes a decision, re-check the questions already asked downstream before continuing.

### Three passes have an extra gate

- **`ARCHITECTURE.md`** — the **Architecture Presentation Gate** sits between stages 2 and 3. You present the stack, the repo tree and the system diagram, and the user approves the picture before a word of the doc is written. `references/architecture.md`.
- **`FEATURES.md`** — the **surface map** is approved as a picture before any feature gets an ID, and every stateful feature's statechart is agreed on the diagram. `references/features.md`.
- **`RULES.md`** — design principles are settled by the **worked-example loop**, not by a question. Every principle arrives with a concrete scenario from this codebase and is agreed on the example, not the abstraction. `references/rules.md`.

## Grilling Rules

1. **One question at a time, for one-way doors.** Never bundle them. A question whose answer changes later questions must be answered first. Decisions with a defensible default go on the doc's **decision sheet** instead (`references/pacing.md` §4): one table, every row with its cost and source, approved in one reply. The brief at the start is the one other multi-part message.
2. **Always include a recommendation** with your reasoning. "What database do you want?" is lazy; "Postgres — you already run it in compose, and the relational shape here is obvious. Object here if you expect document-shaped data." is a question.
3. **Explore the codebase instead of asking anything the code answers.** Reading `package.json` is faster than asking, and asking a question the repo already answers erodes trust in every other question.
4. **Dependencies before dependents.** Resolve the decision that constrains others first. Do not ask about caching strategy before the storage model exists.
5. **Elicit the hardest constraint early**, and give it its own top-level section in `ARCHITECTURE.md`. A binding constraint ("no Mac available", "must run air-gapped", "one engineer, part-time") reshapes every downstream choice and belongs in writing, not in your head.
6. **Show, don't state, when a decision has a shape.** A principle, a repo layout, a data flow, a screen — render it and let the user react to the artifact. People correct a concrete thing accurately and nod at an abstract one vaguely.

If the user has the `grill-me` skill (`mattpocock/skills`) and `doc-coauthoring` skill (`anthropics/skills`) installed, apply `grill-me`'s single-question decision-tree walk during Stage 2 and `doc-coauthoring`'s structured collaborative drafting discipline during Stage 3. See `references/ecosystem.md` for the full 6-pillar startup/company skill ecosystem.

## Pros/Cons Discipline

For every **consequential** decision — anything a future change would be expensive to reverse — do all three:

1. **Name the realistic options with their actual cost.** Two or three, not an encyclopedia. Costs must be real, not symmetrical filler.
2. **Recommend one, with the reason tied to this project's constraints**, not to general popularity.
3. **Never let a choice be recorded blind.** If the user picks an option without acknowledging its main downside, state that downside once and ask them to confirm. Then record it as settled and move on. On a decision sheet, the downside is written on the row, so approving the row acknowledges it.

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

Not done when the last doc is approved. Five steps remain, in order:

1. **Wire the agent file** — `references/wiring.md` §3, using the import or the inline block per `references/hosts.md`. An unwired `context/` is inert.
2. **Draft `context/PROGRESS/v1/CHECKLIST.md`** — read every approved doc and derive the v1 scope checklist with acceptance criteria. Gate it with the user like any other doc. Always `v1`; there is no path that starts anywhere else. Full spec in `references/history-discipline.md`.
3. **Create the rest of `context/PROGRESS/v1/`** — an empty `BOARD.md` for live work, and `changelog/`, `specs/`, `plans/` and `sdd/`, each holding only a `.gitkeep`, and add `.superpowers/` to `.gitignore`. A first draft is not a revision of anything, so there is nothing to log yet. Specs, plans and SDD ledgers from superpowers land in these folders from now on (`RULES.md` §2.1).
4. **Install the checker** — copy `scripts/check-context.mjs` from this skill's folder to `context/check-context.mjs`, run `node context/check-context.mjs`, and fix what it reports before the summary. It checks the doc contract without a model, so every later session saves the tokens of re-reading the docs for mechanics (`references/verification.md` §5). Where Node is not available, skip the copy, run the same checks by reading, and say so.
5. **Propose project personas** — `references/project-agents.md`. From the approved docs, propose up to five project-specific agents (domain expert, stack reviewer, schema guardian, …), let the user pick, write them to `context/agents/`, render them for each host, and add the Project Agents table to the agent file. The user may decline; then skip it.

Then tell the user what happens next: every non-trivial change opens with the `RULES.md` §2.4 alignment brief and ends with evidence; corrections become checks; changes inside v1 go through `aligning-context-docs`, and v1 closes only when they say so, through `versioning-context-docs`.

## Red Flags — STOP

| Rationalization | Reality |
|---|---|
| "I'll draft the docs and let them edit" | Editing a template is not deciding. Grill first. |
| "This project is simple, skip the doc-set confirmation" | Simple projects are where unexamined assumptions cost most. |
| "I'll write SCHEMA now and reconcile with PRODUCT later" | Dependents after dependencies. Always. |
| "I don't know their price point, I'll put something reasonable" | Inventing decisions is the main failure. Close it: cheapest-to-reverse option, reversal cost, user's assent, register it. |
| "They don't know, so I'll note it as an open question" | Docs carry no open questions. Convert it into a provisional decision or descope it. |
| "I'll write TBD, it's honest" | It is a hole that reads as honesty. Downstream docs get written against it. |
| "They clearly know this, tradeoffs would be condescending" | One sentence naming the cost. Always. |
| "I'll ask these five things together to save time" | One-way doors one at a time. Defaults go on the decision sheet, each row with its cost and source. |
| "The binding constraint has an obvious default, it can go on the sheet" | It is a one-way door. Every doc's **Fast path** lists them; they are asked on their own. |
| "Twenty rows on one sheet is fine" | At most 15. A long sheet gets skimmed, and a skimmed approval is a blind one. |
| "They said 'ok', so the row they questioned is approved too" | An excepted or questioned row is grilled on its own before the sheet stands. |
| "I'll wait for the draft before asking the next doc's questions" | Pipeline: the next doc depends on approved decisions, not prose. Draft in the background. |
| "The stack is obvious for this kind of project" | Never record an unconfirmed library or service. |
| "I'll dispatch an agent to interview them" | Subagents cannot talk to the user. |
| "No subagents here, so I'll skip the review stage" | Run it inline, in its own turn. The review is the stage, not the agent. |
| "There's an existing prd.md, I'll just rename it" | Reconcile and interrogate it. Inherited docs carry unexamined assumptions. |
| "Five docs is the standard, write all five" | Adaptive set. A stub doc teaches nothing. |
| "The docs are written, we're done" | Not done until the agent file is wired, `v1/CHECKLIST.md` is approved and `check-context.mjs` passes. |
| "The feature map just repeats PRODUCT.md" | It gives every feature an ID, an entry point, a code home and a proof. That is what lets a user and an agent mean the same thing. |
| "Every invariant gets TLA+, to be safe" | Formal kinds only on a risk class, with the tool confirmed. The cheapest kind that rules the failure out wins. |
| "This rule is important, I'll write it in bold in RULES.md" | Ask whether a check can hold it first. Prose is the weakest rung. |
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
| `references/pacing.md` | before the first question: pace, brief, one-way doors, decision sheets, background drafting, short gates |
| `references/wiring.md` | second, and again at the end |
| `references/doc-contract.md` | before drafting any doc |
| `references/closing-questions.md` | any time the user cannot answer, and before every gate |
| `references/product.md` | PRODUCT.md pass |
| `references/architecture.md` | ARCHITECTURE.md pass |
| `references/schema.md` | SCHEMA.md pass |
| `references/design.md` | DESIGN.md pass |
| `references/features.md` | FEATURES.md pass |
| `references/verification.md` | FEATURES.md and RULES.md passes: the correction ladder, proof kinds, formal methods, the alignment brief, the checker |
| `references/rules.md` | RULES.md pass |
| `references/ecosystem.md` | mapping the 6-pillar startup/company skill ecosystem & video/media workflow into docs and `AGENTS.md` |
| `references/critic.md` | stage 4 of every pass |
| `references/optional-docs.md` | doc-set proposal, if the core five don't fit |
| `references/history-discipline.md` | closing the pass, and any revision to a doc already approved |
| `references/project-agents.md` | closing the pass, step 4 — project-specific personas |
