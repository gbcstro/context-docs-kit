# context-docs-kit

Four Agent Skills that build a project's `context/` foundation docs — product, architecture, schema, design, a feature map, rules — by **interviewing you** rather than filling in a template, then keep them true as the code moves.

Every project should start with these docs. The problem is that generated docs and decided docs look identical and behave nothing alike: a template is full of gaps nobody can see. A grilled doc has none — every question in it was closed before it was written. This kit exists to produce the second kind, and to stop the first kind quietly replacing it six weeks later.

Runs on **Claude Code, Codex, Gemini CLI and Antigravity**, and installs as a plugin on Claude Code and Codex.

---

## Install

| Assistant | Recommended | Gets you |
|---|---|---|
| **Claude Code** | the plugin | skills, persona subagents, and all 12 companion skills as plugin dependencies |
| **Codex** | the kit's CLI, from a clone (`node bin/cli.mjs install --target codex`) | skills, persona subagents (as Codex custom agents), and all 12 companion skills |
| Gemini CLI / Antigravity | `npx skills add gbcstro/context-docs-kit -a gemini-cli` (or `antigravity`) | skills; companions installed into the project on first run |

Restart your assistant after any install.

### Claude Code

**Option 1: plugin (recommended).** The companion skills are plugin dependencies from other marketplaces. Claude Code only installs a dependency whose marketplace you have added, and keeps the kit disabled until they all resolve, so add those marketplaces first:

```
/plugin marketplace add obra/superpowers-marketplace
/plugin marketplace add DietrichGebert/ponytail
/plugin marketplace add mattpocock/skills
/plugin marketplace add anthropics/skills
/plugin marketplace add Leonxlnx/taste-skill
/plugin marketplace add pbakaus/impeccable
/plugin marketplace add JuliusBrussee/caveman
/plugin marketplace add gbcstro/context-docs-kit
/plugin install context-docs-kit@context-docs-kit
```

The same from a shell: `claude plugin marketplace add <repo>` for each, then `claude plugin install context-docs-kit@context-docs-kit`. If you added the kit before its dependencies, add the missing marketplaces and run `/reload-plugins`. Claude Code then installs what it can resolve.

**Option 2: the kit's CLI.** The package is not on npm, so run it from a clone of this repo (see [Development](#development)). Installs the skills, the persona subagents to `~/.claude/agents`, and offers to install any missing companion skills:

```bash
node bin/cli.mjs install                # your user account
node bin/cli.mjs install --project      # this repo (.claude/), shared with the team
```

**Option 3: the `skills` CLI.**

```bash
npx skills add gbcstro/context-docs-kit -a claude-code        # this project
npx skills add gbcstro/context-docs-kit -a claude-code -g     # all projects
```

This installs the skills only. On first run, the skill installs any missing companion skills into the project's `.agents/skills/` (symlinked to each host), and runs its scan, draft and review stages as general-purpose subagents briefed from the persona files it ships with.

### Codex

**Option 1: the kit's CLI (recommended), from a clone.** This is the only route that gives Codex the named persona subagents. It renders each persona as a Codex custom agent (TOML), and offers to install any missing companion skills:

```bash
node bin/cli.mjs install --target codex             # ~/.agents/skills + ~/.codex/agents
node bin/cli.mjs install --target codex --project   # .agents/skills + .codex/agents, shared with the team
```

**Option 2: Codex plugin.** Codex reads the kit's marketplace directly:

```bash
codex plugin marketplace add gbcstro/context-docs-kit
codex plugin add context-docs-kit@context-docs-kit
```

Or run `/plugins` inside Codex and pick it from the `context-docs-kit` tab. Codex plugins carry skills only: the skill installs missing companions into the project's `.agents/skills/` on first run, and briefs Codex's built-in `default` agent with each persona instead of using named ones.

**Option 3: the `skills` CLI.**

```bash
npx skills add gbcstro/context-docs-kit -a codex        # .agents/skills
npx skills add gbcstro/context-docs-kit -a codex -g     # ~/.agents/skills
```

Same as the plugin: skills only, with companions offered on first run.

### Gemini CLI and Antigravity

```bash
npx skills add gbcstro/context-docs-kit -a gemini-cli     # or -a antigravity
```

### Companion skills

Every `RULES.md` the kit writes routes work to 12 companion skills (§2.1): `superpowers`, `ponytail`, `grill-me`, `impeccable`, `design-taste-frontend`, `frontend-design`, `brand-guidelines`, `webapp-testing`, `doc-coauthoring`, `internal-comms`, `skill-creator` and `caveman`.

`npx skills add` and `npx skills update` **cannot install them**. Eleven have a skill repo, listed in `package.json` `skills`. `impeccable` has none and installs through its own CLI (`npx impeccable install`); `caveman` is installed through its CLI (`@caveman-ai/cli`) and also has a skill repo. The test suite checks that list against the companion registry. The skills CLI copies skill folders only: it has no dependency resolution and runs no install hooks. So they arrive another way, and never without your say-so: they are third-party code, installed at their latest upstream version rather than pinned:

| You installed with | Companions |
|---|---|
| Claude Code plugin | Plugin dependencies: installed with the kit once their marketplaces are added. |
| the kit's CLI (`install` / `update`) | Lists the missing ones with their sources and asks once (`[Y/n]`). With no terminal (CI, scripts) they are skipped unless you pass `--yes`. `--skip-companions` turns the offer off. |
| `npx skills add`, or the Codex plugin | Each bootstrap, align or versioning run installs any that are missing into the project's `.agents/skills/` (symlinked to each host, recorded in `skills-lock.json`), and re-checks before it finishes. |

### Updating

| Installed with | Update |
|---|---|
| Claude Code plugin | `/plugin marketplace update context-docs-kit`, then `/plugin update context-docs-kit@context-docs-kit` |
| Codex plugin | `codex plugin marketplace upgrade`, then reinstall from `/plugins` |
| the kit's CLI | `git pull`, then `node bin/cli.mjs update`: updates the kit's skills and persona agents, offers any missing companions, runs `npx skills update -y`, and refreshes the `@latest` CLIs (`impeccable`, `@caveman-ai/cli`) |
| `skills` CLI | `npx skills update` (the kit, and any companions installed the same way) |

### After updating

1. **Restart your assistant.** Skills are loaded at startup.
2. **New projects:** nothing else. `set up the context docs for this project` writes the current template.
3. **Projects that already have `context/` docs:** ask

   ```
   > what's new in context-docs-kit? upgrade the context docs
   ```

   `upgrading-context-docs` reads the project's kit version stamp in `AGENTS.md` (`<!-- context-docs-kit:version X.Y.Z -->`), lists what every newer release brings (`references/kit-changelog.md`), and the exact steps it would apply to this project: layout migration, `RULES.md` §2 template, companion installs, the stamp. You approve the list once and can drop items. Your own rules and decisions are moved as they are, never reworded, and one changelog entry records the upgrade. Nothing changes without your yes.

<details>
<summary>CLI reference</summary>

| Flag | Effect |
|---|---|
| `--target <list>` | `claude`, `codex`, `gemini`, `antigravity`, or `all` (default: `claude`) |
| `--project` | install into this repo instead of your home directory, so the team shares it |
| `--skip-companions` | don't offer the 12 companion skills `RULES.md` §2.1 routes to |
| `-y`, `--yes` | install missing companion skills without asking (needed in CI and scripts, where there is no terminal to ask on) |
| `--ecosystem` | install the 6-pillar Startup & Company Skill Ecosystem alongside `context-docs-kit` |
| `--bundle <list>` | install a specific team preset (`full-team`, `product`/`growth`, `engineering`, `design`, `video`), category, or skill ID |
| `--copy` | write a full copy into each host's directory instead of linking it to `.agents/skills` (for filesystems without links) |
| `--link` | link the `.agents/skills` store back to this package, for working on the kit itself |
| `--force` | replace files this tool did not install |
| `--dry-run` | print what would happen, write nothing |

| Command | Does |
|---|---|
| `install` | install the skills and persona agents, and offer missing companions |
| `update` | update the kit, offer missing companions, run `npx skills update -y`, refresh the `@latest` CLIs |
| `ecosystem list \| install \| update` | list, install or update the Startup & Company ecosystem (`--bundle` takes a preset: `full-team`, `startup`, `company`, `all`, `companions`, `product`, `growth`, `product-growth`, `engineering`, `design`, `video`; a category; or skill IDs). Defaults to every host (`--target all`) |
| `uninstall` | remove exactly what the kit installed |
| `list` | show what is installed where |
| `compact-changelog` | roll changelog day files older than `--days` (30) into monthly files |
| `check` | run the context checker against `--root <repo>` (`--json` for scripts); exits 1 on errors |

A third-party install or update command that fails is reported, the rest of the run continues, and the run exits non-zero.

`node bin/cli.mjs list` shows what is installed where. `node bin/cli.mjs uninstall` removes it — and only ever removes what it installed, tracked in a manifest at each install root, so a hand-written skill sitting in the same directory is never touched.

`node bin/cli.mjs compact-changelog [--days 30]` compacts changelog entries older than 30 days into monthly rollups, keeping the active log clean.

</details>

<details>
<summary>Where the files go</summary>

Every skill is stored **once**, in `.agents/skills` (`~/.agents/skills` for a user install, `<repo>/.agents/skills` with `--project`). That is the same shared location the `skills` CLI uses, and Codex reads it directly. Every other assistant's skills folder gets a link to it (a junction on Windows, so no admin rights are needed), so installing for four assistants costs the disk space of one.

| Host | Skills (user install) | Skills (`--project`) | Persona agents (copied) |
|---|---|---|---|
| *(store)* | `~/.agents/skills` | `.agents/skills` | |
| Claude Code | `~/.claude/skills` → links to the store | `.claude/skills` → links | `.claude/agents/*.md` |
| Codex | reads the store directly | reads the store directly | `.codex/agents/*.toml` |
| Gemini CLI | `~/.gemini/skills` → links | `.gemini/skills` → links | |
| Antigravity | `~/.gemini/config/skills` → links | reads the store directly | |

The store's manifest records which assistants depend on it, so `uninstall --target claude` removes Claude's links and keeps the store while Codex still uses it. An install made before the store existed is converted to links on the next `install` or `update`; pass `--copy` to keep full copies instead.

Persona agents are always copied: they are a few KB each, and the Codex ones are generated from `agents/*.md` (edit the markdown, never the TOML).

</details>

## Usage

In a project with no foundation docs:

```
> set up the context docs for this project
```

It asks how deep to go (**standard** by default, **quick** for a prototype, **deep** for high-stakes work), asks for one brief about the project, scans, proposes a doc set, then starts on `PRODUCT.md`. Only one-way doors (the product, the binding constraint, the data store, money, the design direction) are asked one at a time. Everything with a sensible default arrives as one **decision sheet** per doc: every row has its recommendation, its cost and where it came from, and you approve it with "ok" or "ok except 4, 9". Drafts and reviews run in the background while the next doc's questions continue, and each gate is a short summary. A full set takes roughly 45–90 minutes in standard and 20–40 in quick, instead of two to three hours. You can stop after any doc and pick up later — the headers record where things stand.

Later, when things have moved:

```
> the docs don't match the code any more
> I want to change the storage decision
> v1 is done, let's start v2
```

Day to day, the agent opens each non-trivial change with an alignment brief and closes it with evidence:

```
Touches:      F-CHK-01 Daily check-in
Governed by:  PRODUCT.md §4.3, SCHEMA.md §3.2
Done when:    INV-CHK-1 one entry per habit per day (property); AC "tap again removes it" (runtime)
Out:          reminders (F-NTF-01) untouched
Assumptions:  none
```

## The four skills

| Skill | Runs when |
|---|---|
| **`bootstrapping-context-docs`** | there are no foundation docs yet, or the set is partial |
| **`aligning-context-docs`** | the docs and the code have drifted, or a decision changes inside the current version |
| **`versioning-context-docs`** | a version is finished and the next one opens |
| **`upgrading-context-docs`** | the kit was updated and an existing project should move onto the new template |

Each has one job and one trigger, so your assistant picks the right one without being told.

## What it actually does

One question at a time for the decisions that are expensive to reverse; one decision sheet per doc for the rest. A recommendation with every question. The realistic options and their costs for every consequential decision — and if you pick one without acknowledging its main downside, it says the downside once and asks you to confirm before recording it as settled.

When you don't know something, it doesn't invent a plausible answer — and it doesn't leave a `TBD` either. **Both are holes; the second just looks honest.** An invented `$4.99/mo` reads as decided and three docs downstream inherit it. A "pricing TBD" is worse in a different way: `SCHEMA.md` still has to decide whether a price is a column, so it guesses, and nobody notices.

Instead the question gets *closed*. It finds the option that's **cheapest to reverse**, tells you what reversing it would actually cost, and asks you to accept it as the decision in force. The doc then reads like any other decision — "v1 is free, there is no billing" — and the fact that it's unsettled is registered in one place, `v1/CHECKLIST.md` §4, with what would settle it and what changing it costs.

That's more work than parking a question, not less. The point is that the cost moves from a future reader, who can't pay it, to the conversation you're already having.

Docs are written one at a time in dependency order, each behind an approval gate. On a repo that already has code it reads the code first, so you confirm what's there instead of restating it from memory.

Two passes go further than a question:

**Architecture is presented, not described.** Before a word of `ARCHITECTURE.md` is written, you get the stack block, an ASCII repo tree and a system diagram with the binding constraint annotated where it bites — and you approve the picture. A paragraph gets nodded at; a diagram gets corrected. On an existing repo you get two: what's there, what's proposed, and every delta named.

**Principles are agreed on examples, not names.** Everyone says yes to "single responsibility" and nobody means the same thing. So `RULES.md` §4 runs a loop: a principle tied to a named seam in *your* codebase, then a worked example — a before/after in your real language and paths, showing the actual consequence — and you accept, adjust or reject **the example**. Adjust and it re-renders with your correction. Three rounds without agreement and the principle simply isn't written down; that absence is the decision. A principle with no accepted example never enters the doc.

## Staying aligned: feature map, verification, token savings

Agents now write changes faster than anyone can read them, so the kit keeps you and every agent aligned through what the repo checks, not what someone remembers to say. Adapted from Lauren Tan's *All Code Is Slop (Except Mine)* (AI Engineer CODE 2026), fix the codebase and its checks before you automate more of the work, and from field reports on running agent teams: a board instead of a chat, a gate priced by undo, and a bill that is wake-ups times re-reads.

| Problem | Mechanism | Where |
|---|---|---|
| You and the agent mean different things by "the thing in the sidebar" | **Feature map.** Every feature gets a stable ID (`F-NAV-02`), its entry point, code home, invariants and proof. Requests, briefs, plans, checklist items and logs all use the ID | `context/FEATURES.md` |
| The agent fills a gap with a guess | **Alignment brief.** Before non-trivial work: features touched, governing doc sections, what it will prove, what it leaves alone, assumptions as yes/no questions. It waits for your yes | `RULES.md` §2.4 |
| "Done" means different things to each of you | **Proof, not claims.** Done means the evidence the brief promised exists. It goes on the changelog's **Evidence** line and the checklist's `Evidence:` line | §2.4, `CHECKLIST.md` |
| The same correction, every session | **Corrections become checks.** Each fix goes on the highest rung that can hold it: codebase → static check → runtime/formal verification → prose → human review. Each rule's rung is recorded | `RULES.md` §11 Enforcement Map |
| Invariants that tests can't fully cover | **Proof kinds**, including formal methods: `static`, `test`, `runtime`, `property`, `model` (TLA+, Quint, Alloy, P), `proof` (Lean, Dafny, …), `review`. Formal kinds are offered only for concurrency, money, auth, data-loss or core-algorithm risk, with their limits stated | `FEATURES.md`, `references/verification.md` |
| Work lost when a session ends; ten chat windows to read | **The board.** Live tasks with owner and one of five statuses in `v<N>/BOARD.md`; unfinished work leaves a handoff (objective, artifacts, decisions, next gate), never a transcript | `BOARD.md`, §2.4 |
| A 3 a.m. mistake you cannot take back | **Gate on the cost of undo.** Reversible steps finish without asking; the run stops at the first irreversible one (push, merge, deploy, migrate, delete, spend, permissions) and reports `COMPLETED / SENT / WAITING`. Each area has an autonomy rung: `investigate`, `draft`, `autopilot` | §2.4, `RULES.md` §11.2 |
| A builder grading its own work | **A `checker` project persona.** It passes a `Ready for Review` task only with its evidence, and reports `FAILED / SAW / FIX` | `context/agents/checker.md` |
| Tokens spent on search and mechanics | **Code homes** per feature, briefs that name doc sections, and `node context/check-context.mjs`: one run with no model checks headers, holes, links, feature IDs, proof kinds, evidence paths, the board and the rules block | `context/check-context.mjs` |
| 75–88% of tokens spent re-reading old conversation | **One job per session**, a handoff and a fresh session when the job changes; a `Last aligned` commit so a drift pass with nothing to do stops at `no change`; scripts for anything that gives the same answer every time | `references/verification.md` §6 |

Run the checker against any project from a clone of the kit: `node bin/cli.mjs check --root <repo>`.

## Versions, and why the docs stay readable

The set is versioned as a product, not as files:

```
context/
  PRODUCT.md  ARCHITECTURE.md  SCHEMA.md  DESIGN.md  FEATURES.md  RULES.md
  check-context.mjs     zero-dependency doc-contract checker
  PROGRESS/
    v1/
      CHECKLIST.md      v1's scope, checklist, acceptance criteria,
                        and the register of provisional decisions
      changelog/        one YYYY-MM-DD.md per day: completed tasks, session
                        logs, why anything changed (older than 30 days
                        rolled into YYYY-MM.md)
      specs/            design specs (superpowers brainstorming)
      plans/            implementation plans (superpowers writing-plans)
      sdd/              finished subagent-driven-development ledgers
```

Superpowers writes into `v<N>/specs/` and `v<N>/plans/` instead of `docs/superpowers/` — `RULES.md` §2.1 sets that location, and superpowers honors it as a user preference. Its SDD scratch workspace (`.superpowers/sdd/`) has a fixed path, so it stays git-ignored, and each finished plan's ledger is copied into `v<N>/sdd/`. Projects on the old flat `PROGRESS_v1.md` / `CHANGELOG_v1.md` layout are migrated by `aligning-context-docs` as part of the kit-upgrade check.

**`v1/CHECKLIST.md` is written from every approved doc** at the end of the bootstrap, and it is a commitment, not a summary: the shippable slices v1 owes, each with acceptance criteria you could actually check, each pointing at the doc section it came from. Boxes get ticked as work lands, with evidence — the file or test that satisfies the criterion. It is always `v1` on a first run, and **only you close it**.

**The docs never explain themselves.** When a decision changes and the version doesn't move, the doc is rewritten so it reads as if it had always said this — no "previously", no "we switched from X" — and the reason goes in `v1/changelog/`, with a list of every doc the change touched. That list is what makes a decision's blast radius findable later, and it's why the docs stay readable: a doc arguing with its own history buries the one fact you opened it for.

**Always log on completion, compact after 30 days.** Whenever an AI assistant or contributor finishes a task, resolves a bug, or ends a conversation session, it logs what was completed to today's `v<current>/changelog/YYYY-MM-DD.md` before declaring completion. To avoid bloating LLM context with old granular entries, day files older than 30 days are compacted into one monthly rollup file.

Then the cascade, which is the part that usually gets skipped: a change is not finished until every doc downstream of it agrees. `aligning-context-docs` walks the `Depends on` chain and fixes them in the same pass.

## The mechanisms

| Mechanism | What it does |
|---|---|
| **Dependency chain** — `Depends on:` in each header | Decisions flow downhill, so docs are written in an order where nothing depends on an unwritten doc |
| **No open questions, anywhere** | Every question closes before its doc is drafted; what can't be settled becomes a registered provisional decision |
| **`Project version` + `Revision`** | Two separate axes: `v1` is the product, `Revision: 3` is the file. `v` never means both |
| **Agent-file wiring** — docs map + rules | Without it the folder is inert. Excellent docs nobody opens change nothing |
| **`vN/CHECKLIST.md` + `vN/changelog/`** | Docs stay present-tense; scope is committed with criteria; completed tasks & reasons stay findable; compacted after 30 days |

Agent-file wiring is the step most often skipped, and the one that decides whether any of this has an effect. The kit uses `@context/RULES.md` on hosts that support imports, and copies §2 verbatim between markers on hosts that don't — so the rules apply on Codex and Antigravity too, instead of sitting there as an inert line.

## The doc set is adaptive

`PRODUCT.md`, `ARCHITECTURE.md`, `FEATURES.md` and `RULES.md` always. `SCHEMA.md` only if something is persisted. `DESIGN.md` only if there's a user interface. Extra docs (`PROTOCOL.md`, `SECURITY.md`, `ML.md`) when the project warrants them.

A CLI tool with no persistence gets four docs, not six with two stubs — a stub doc is worse than a missing one, because it implies the concern was considered.

## Personas

Each doc has a lens and its own list of things it won't let slide:

| Persona | Doc | Won't let slide |
|---|---|---|
| `product-strategist` | `PRODUCT.md` | An app with no identity or purpose; differentiation with no named competitor; undefined user roles or anti-personas; missing value loop or user journeys; feature names without functional specs, business rules, and field lists; success metrics you can't fail |
| `solutions-architect` | `ARCHITECTURE.md` | A stack proposed before the binding constraint is known; unconfirmed libraries or cloud/IaC services; unstated API contracts, DB pooling/migrations, cache invalidation, worker retries/DLQ, file upload flows, webhook verification, auth/tenant isolation, or response-time/scaling targets; a system described only in prose |
| `data-modeler` | `SCHEMA.md` | Entities invented rather than derived from the product's field lists; unstated delete behaviour |
| `product-designer` | `DESIGN.md` | Raw hex instead of semantic tokens; unverified color contrast; incomplete type scale; components without all interactive states; overlays without contracts; animations without durations and reduced-motion posture |
| `feature-mapper` | `FEATURES.md` | A feature with no way in; a feature or invariant with no proof; `review` where a check would do; formal methods with no risk to justify them |
| `engineering-standards` | `RULES.md` | Omitting the AI-assistant rules section; rules with no enforcement path; a rule held in prose that a check could hold; a principle with no worked example |
| `context-doc-critic` | all | Reviews every draft before it reaches you — independently, because an author can't see its own blind spots |

On Claude Code and Codex these run as named subagents (Markdown agents on Claude Code, TOML custom agents on Codex). Where the named agents are not installed, a general-purpose subagent is briefed from the persona file the skill ships with; where there are no subagents at all, the same personas run inline in the main conversation — the sequence doesn't change, and the review still happens in its own turn, because a writer checking a sentence as it writes it finds nothing.

**Project personas.** Once your docs are approved, the bootstrap proposes up to five agents specific to *your* project — a `<domain>-expert` built from your business rules, a `<stack>-reviewer` from your architecture and rules, a `schema-guardian`, a `design-reviewer`, a `security-reviewer`, and a `context-keeper` that checks every change is tracked in `context/`. You pick which ones you want. Each is written once to `context/agents/<name>.md`, and points at doc sections instead of copying them. It's rendered to `.claude/agents/` and `.codex/agents/`, and `aligning-context-docs` rewrites it when a section it cites changes.

**One structural note.** Subagents can't ask you anything, so the interview always happens in the main conversation. Five stages per doc, and only two involve you — the grilling and the approval gate.

## Why `RULES.md` matters most

Its §2 is addressed to the AI, not to you: *read before writing*, *no undocumented architecture decisions*, *keep the docs living, not frozen*, *no speculative scope beyond the current version's checklist*, *ask, don't guess*, *wireframe before building UI*, *reuse before creating*, *code like a senior engineer (pragmatic principles per scenario)*, *follow official documentation per language & framework*, *test and verify thoroughly*, and *always log completed tasks and conversations to the changelog (compacting entries older than 30 days)*.

Bootstrap ends when the skill exits. §2 is what stops the docs drifting on every change after that — and it's the one section that reaches your agent file unconditionally, rather than only when someone chooses to read it. That makes `RULES.md` the loop-closer, not the throwaway fifth file.

## Startup & Company Team Skill Ecosystem

`context-docs-kit` acts as the conductor and shared source of truth (`context/`) for an always-updated ecosystem of 18 external skills and CLI tools across 6 company pillars:

```bash
# Install context-docs-kit + all 18 startup/company ecosystem skills across all assistants
node bin/cli.mjs install --target all --ecosystem

# Or install by team pod (--bundle)
node bin/cli.mjs install --bundle full-team      # All 6 categories (18 integrations)
node bin/cli.mjs install --bundle product        # Unified Product, Brand & Growth pod (same as --bundle growth)
node bin/cli.mjs install --bundle engineering    # Dev workflow, Playwright QA, docs, brag, caveman
node bin/cli.mjs install --bundle design         # 4-layer UI craft, brand, Remotion, QA
node bin/cli.mjs install --bundle video          # Social media & website video production suite

# Always keep context-docs-kit + all upstream skills updated
node bin/cli.mjs update
```

| Pillar | Integrated Skills & Tools | How `context-docs-kit` Orchestrates Them |
|---|---|---|
| **Documentation & Internal Comms** | `anthropics/skills@doc-coauthoring`, `anthropics/skills@internal-comms` | Co-authors `PRODUCT.md`, `ARCHITECTURE.md`, and RFCs; turns `vN/changelog/` & `vN/CHECKLIST.md` into 3P updates and release notes |
| **Dev Workflow & QA** | `obra/superpowers`, `anthropics/skills@webapp-testing`, `anthropics/skills@skill-creator`, `DietrichGebert/ponytail`, `mattpocock/skills` (`grill-me`) | Single-question interrogation (`grill-me`), TDD execution (`using-superpowers`, `ponytail`), live Playwright browser verification (`webapp-testing`), and custom repo skills (`skill-creator`) |
| **UI Principles, Brand & Craft** | `anthropics/skills@brand-guidelines` -> `Leonxlnx/taste-skill@design-taste-frontend` -> `anthropics/skills@frontend-design` -> `npx impeccable install` | Sequenced 4-layer pipeline around `DESIGN.md` and `RULES.md` §2 Rule 6 |
| **Marketing, SEO & Brand (Unified with Product)** | `coreyhaines31/marketingskills`, `affaan-m/ECC` (`brand-discovery`) | Unified directly into `PRODUCT.md` and the `product`/`growth` pod: brand voice, positioning, CRO, copywriting, technical/programmatic SEO, and GTM launch playbooks |
| **Token Efficiency** | `npx @caveman-ai/cli@latest` + `compact-changelog` | High-signal low-token communication paired with present-tense docs and 30-day changelog compaction |
| **Video Generation, Social/Web Media & Brag** | `NousResearch/hermes-agent` (`brag`) -> `mattpocock/skills` (`writing-beats`) -> `remotion-dev/skills` (`remotion-best-practices`) / `heygen-com/hyperframes` | 4-step pipeline for social media reels (`16:9` / `9:16`), website hero walkthroughs, AI avatar explainers, and sprint brag docs |

### Creating Videos & Media for Social Media or Websites

When you ask your assistant to create a launch video, social media reel, or website hero demo, `RULES.md` §2.3 rule 6 and the `AGENTS.md` routing table tell the assistant to follow a 4-step pipeline (the kit installs the skills; the assistant runs them):
1. **Harvest `context/` Truth:** Reads `PRODUCT.md` (brand voice, incumbent pain, differentiation, CRO hook), `DESIGN.md` (exact semantic color tokens, fonts, radii, motion curves), and `vN/changelog/` / `vN/CHECKLIST.md` (via `brag`).
2. **Beat-Sheet Gate (`writing-beats`):** Presents a 30–60s narrative Beat Sheet (*Hook -> Mechanism -> Live Proof -> CTA*) in chat for your approval before rendering.
3. **Render by Target Channel:** Uses `remotion-best-practices` + `design-taste-frontend` + `frontend-design` for programmatic React/UI videos (website embeds or `16:9` / `9:16` social reels), or `hyperframes` for HeyGen AI presenter/storyboard videos.
4. **Companion Copy (`marketingskills`):** Writes the matching X thread, LinkedIn post, or landing page copy aligned with the video beats.

## Layout

```
bin/cli.mjs                    install / update / ecosystem / uninstall / list / compact-changelog / check
src/                           targets, installer, manifest, shared-reference sync, check-context.mjs
shared/references/             canonical copies of everything more than one skill needs
skills/
  bootstrapping-context-docs/  process, gates, grilling, architecture gate, worked-example loop
  aligning-context-docs/       three-way drift scan, in-version change protocol, cascade
  versioning-context-docs/     close a version, account for every item, open the next
  upgrading-context-docs/      what's new in the kit, migrate a project onto it
agents/                        six doc personas + the critic (source; rendered to TOML for Codex)
.claude-plugin/                Claude Code plugin + marketplace manifests (Codex reads the marketplace too)
.codex-plugin/                 Codex plugin manifest
```

Reference files are loaded per pass, not up front — the `DESIGN.md` questions have no business being in context while you're still deciding what the product is.

Shared references live once in `shared/references/`, personas once in `agents/`, and the project checker once in `src/check-context.mjs`. `npm run sync` copies them into each skill (`references/`, `agents/`, `scripts/`); `npm test` fails if a copy has drifted.

## Development

```bash
git clone https://github.com/gbcstro/context-docs-kit.git
cd context-docs-kit
node bin/cli.mjs install --link # symlink the skills so edits are live
npm test                      # installer behaviour + shared-reference drift
```

`--link` links the `.agents/skills` store back to the repo (and every host to the store), so editing `SKILL.md` needs no re-sync. Agent files are always copied — re-run after editing one.

## License

MIT
