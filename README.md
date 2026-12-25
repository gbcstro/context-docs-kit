# context-docs-kit

Eleven built-in Agent Skills — **4 foundation-doc lifecycle skills** (`bootstrapping-context-docs`, `aligning-context-docs`, `versioning-context-docs`, `upgrading-context-docs`) plus **7 engineering, design, and memory super-skills** (`grilling-and-planning`, `engineering-craft`, `frontend-craft`, `comms-and-prose`, `unified-memory`, `mcp-engineering`, `skill-authoring`) — and 12 persona agents that build a project's `context/` foundation docs by **interviewing you** rather than filling in a template, then keep code, design, and docs aligned.

Every project should start with these docs. The problem is that generated docs and decided docs look identical and behave nothing alike: a template is full of gaps nobody can see. A grilled doc has none — every question in it was closed before it was written. This kit exists to produce the second kind, and to stop the first kind quietly replacing it six weeks later.

Runs on **Claude Code, Codex, Gemini CLI and Antigravity**, and installs as a plugin on Claude Code and Codex.

---

## Install

| Assistant | Recommended | Gets you |
|---|---|---|
| **Claude Code** | the plugin | all 11 built-in skills, persona subagents, and the 4 external companion skills (`anthropic-agent-skills`) |
| **Codex** | the kit's CLI (`npx context-docs-kit install --target codex`) | all 11 built-in skills, persona subagents (as Codex custom agents), and the 4 external companion skills |
| Gemini CLI / Antigravity | `npx skills add gbcstro/context-docs-kit -a gemini-cli` (or `antigravity`) | all 11 built-in skills; 4 external companions installed into the project on first run |

Restart your assistant after any install.

### Claude Code

**Option 1: plugin (recommended).** The 4 external companion skills come from `anthropics/skills`. Add that marketplace and `context-docs-kit`, then install:

```
/plugin marketplace add anthropics/skills
/plugin marketplace add gbcstro/context-docs-kit
/plugin install context-docs-kit@context-docs-kit
```

The same from a shell: `claude plugin marketplace add <repo>` for each, then `claude plugin install context-docs-kit@context-docs-kit`. If you added the kit before its dependencies, add the missing marketplaces and run `/reload-plugins`. Claude Code then installs what it can resolve.

**Option 2: the kit's CLI.** Until the package is published to npm, install the CLI globally from a clone (`npm install -g .` or `npm link`) so `npx context-docs-kit ...` resolves in any project, or run `node bin/cli.mjs` directly from the clone (see [Development](#development)). Installs the skills, the persona subagents to `~/.claude/agents`, and offers to install any missing companion skills:

```bash
npm install -g .                        # makes `npx context-docs-kit` work in any repo
context-docs-kit install                # your user account
context-docs-kit install --project      # this repo (.claude/), shared with the team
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

Planning, TDD/debugging/review, frontend craft, terse/humanized prose, unified memory, MCP engineering, and skill authoring are **built into the 11 core skills**. Every `RULES.md` §2.1 routes to those 11 built-in skills plus **4 external companion skills**: `brand-guidelines`, `webapp-testing`, `doc-coauthoring`, and `internal-comms`.

`npx skills add` and `npx skills update` **cannot install them**. The skills CLI copies skill folders only: it has no dependency resolution and runs no install hooks. So they arrive another way, and never without your say-so: they are third-party code, installed at their latest upstream version rather than pinned:

| You installed with | Companions |
|---|---|
| Claude Code plugin | Plugin dependencies: installed with the kit once their marketplaces are added. |
| the kit's CLI (`install` / `update`) | Lists the missing ones with their sources and asks once (`[Y/n]`). With no terminal (CI, scripts) they are skipped unless you pass `--yes`. `--skip-companions` turns the offer off. |
| `npx skills add`, or the Codex plugin | Before the first question, each run checks `<repo>/.agents/skills/` (project folder only, never counting global or plugin copies) for all 11 core kit skills and the 4 external companions — installing any missing ones into `.agents/skills/` (symlinked to each host, recorded in `skills-lock.json`), and re-checks before it finishes. |

### Updating

| Installed with | Update |
|---|---|
| Claude Code plugin | `/plugin marketplace update context-docs-kit`, then `/plugin update context-docs-kit@context-docs-kit` |
| Codex plugin | `codex plugin marketplace upgrade`, then reinstall from `/plugins` |
| the kit's CLI | `git pull`, then `node bin/cli.mjs update` (or `context-docs-kit update`): updates the kit's skills and persona agents, offers any missing companions, and runs `npx skills update -y` |
| `skills` CLI (project) | `npx context-docs-kit sync-skills --pull` (pulls upstream updates for the kit & companions, diffs `.agents/skills/`, and lists changed `SKILL.md` files to re-read) |
| `skills` CLI (global) | `npx skills update` (the kit, and any companions installed the same way) |

### After updating

1. **Sync & re-read mid-session (no restart needed for `.agents/skills/`):**
   ```
   > sync the skills and look at them again
   ```
   `upgrading-context-docs` runs `npx context-docs-kit sync-skills` (add `--pull` to fetch upstream updates), re-reads changed `SKILL.md` files directly from disk so the active chat adopts them immediately, and flags any custom skills missing from `RULES.md` §2.1. *(Restart your assistant if you also need host `/slash` autocomplete menus refreshed.)*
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
| `--skip-companions` | don't offer the 4 external companion skills `RULES.md` §2.1 routes to |
| `-y`, `--yes` | install missing companion skills without asking (needed in CI and scripts, where there is no terminal to ask on) |
| `--ecosystem` | install the 6-pillar Startup & Company Skill Ecosystem alongside `context-docs-kit` |
| `--bundle <list>` | install a specific team preset (`full-team`, `product`/`growth`, `engineering`, `design`, `video`), category, or skill ID |
| `--copy` | write a full copy into each host's directory instead of linking it to `.agents/skills` (for filesystems without links) |
| `--link` | link the `.agents/skills` store back to this package, for working on the kit itself |
| `--force` | replace files this tool did not install |
| `--dry-run` | print what would happen, write nothing |

`node bin/cli.mjs list` shows what is installed where. `node bin/cli.mjs uninstall` removes it — and only ever removes what it installed, tracked in a manifest at each install root, so a hand-written skill sitting in the same directory is never touched.

`node bin/cli.mjs compact-changelog [--days 30]` compacts changelog entries older than 30 days into monthly rollups, keeping the active log clean.

</details>

<details>
<summary>Where the files go</summary>

Every skill is stored **once**, in `.agents/skills` (`~/.agents/skills` for a user install, `<repo>/.agents/skills` with `--project`). That is the same shared location the `skills` CLI uses, and Codex reads it directly. Every other assistant's skills folder gets a link to it (a junction on Windows, so no admin rights are needed), so installing for four assistants costs the disk space of one. With `--project` on macOS and Linux the links are relative, so they keep working when you commit them and someone else clones the repo. Junctions on Windows are always absolute, so commit a project install from macOS or Linux, or use `--copy`.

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

It scans, proposes a doc set for you to confirm, then starts on `PRODUCT.md`. You can stop after any doc and pick up later — the headers record where things stand.

Later, when things have moved:

```
> the docs don't match the code any more
> I want to change the storage decision
> v1 is done, let's start v2
```

## The 11 built-in skills

Four doc-lifecycle skills plus seven standalone super-skills — so you do not have to install or wire external marketplaces separately:

| Skill | Runs when |
|---|---|
| **`bootstrapping-context-docs`** | there are no foundation docs yet, or the set is partial |
| **`aligning-context-docs`** | the docs and the code have drifted, or a decision changes inside the current version |
| **`versioning-context-docs`** | a version is finished and the next one opens |
| **`upgrading-context-docs`** | the kit was updated, an existing project should move onto the new template, or you ask to sync/re-read skills (`npx context-docs-kit sync-skills`) |
| **`grilling-and-planning`** | starting any new feature, spec, plan, ADR, interactive HTML Canvas review, or worktree SDD |
| **`engineering-craft`** | writing, fixing, TDD, debugging, security hardening, DB/API design, refactoring, or code review |
| **`frontend-craft`** | designing or building UI, running `design-lookup` / `ui-check`, modern web platform APIs, or craft audits |
| **`comms-and-prose`** | terse chat output (`caveman`) and removing AI writing patterns from docs/PRs/copy (`humanizer`) |
| **`unified-memory`** | saving/resuming cross-session handoffs, team `context/MEMORY/`, `shortcut:` debt, or the pure-read Control Pane |
| **`mcp-engineering`** | designing, implementing, securing, and evaluating MCP servers |
| **`skill-authoring`** | packaging repeatable workflows or promoted patterns into `.agents/skills/` with evals |

Each has one job and one trigger, so your assistant picks the right one without being told.

### Built-in super-skills & upstream lineage

The 7 built-in super-skills and 6 engineering/review persona agents (`code-reviewer`, `security-auditor`, `test-engineer`, `debugger`, `performance-optimizer`, `refactor-architect`) synthesize and credit these open-source projects:

| Built-in Super-Skill / Agents | Source Skills & Repositories Combined | What Was Integrated |
|---|---|---|
| **`grilling-and-planning`** | • [Grill Me](https://github.com/mattpocock/skills/blob/main/docs/productivity/grill-me.md) ([mattpocock/skills](https://github.com/mattpocock/skills))<br>• [Superpowers](https://github.com/obra/superpowers) (`brainstorming`, `writing-plans`, `using-git-worktrees`, `subagent-driven-development`)<br>• [Everything Claude Code (ECC)](https://github.com/affaan-m/everything-claude-code) (`plan-canvas`)<br>• [WS Hobson Agents](https://github.com/wshobson/agents) (`architecture-patterns`, `architecture-decision-records`) | Single-question decision-tree interrogation, Socratic brainstorming, 2–3 approach comparison, Design Spec First + Spec Self-Review gate, micro-step plans, interactive HTML Plan/Wireframe Canvas (`npx context-docs-kit canvas`), ADRs, git worktrees, and two-stage SDD review |
| **`engineering-craft`** | • [Ponytail](https://github.com/DietrichGebert/ponytail)<br>• [Superpowers](https://github.com/obra/superpowers) (`test-driven-development`, `systematic-debugging`, `verification-before-completion`)<br>• [Everything Claude Code (ECC)](https://github.com/affaan-m/everything-claude-code)<br>• [WS Hobson Agents](https://github.com/wshobson/agents) (`api-design-principles`, `database-design`, `database-migrations`, `comprehensive-review`, `code-refactoring`, `debugging-toolkit`, testing patterns) | Smallest complete diff, reuse-first search, rule of three, `shortcut:` debt tags, red-green-refactor TDD, 4-phase root-cause debugging, verification-before-completion, trust-boundary security guardrails, API/DB patterns, and safe refactoring |
| **`frontend-craft`** | • [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)<br>• [Taste](https://github.com/Leonxlnx/taste-skill) (`design-taste-frontend`)<br>• [Anthropic Frontend](https://github.com/anthropics/skills/tree/main/skills/frontend-design)<br>• [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)<br>• [Impeccable](https://github.com/pbakaus/impeccable)<br>• [WS Hobson Agents](https://github.com/wshobson/agents) (`tailwind-design-system`, `responsive-design`, `frontend-developer`) | Pure-Node design catalog (`design-lookup` + `--brief` + `--rtl`), anti-slop taste dials, cohesive aesthetic direction, native web APIs (`<dialog>`, Popover, Anchor Positioning, `@container`, Subgrid, `oklch()`, View Transitions, INP/LCP/CLS), visual steering/audit passes, and deterministic `ui-check` |
| **`comms-and-prose`** | • [Caveman](https://github.com/JuliusBrussee/caveman)<br>• [Humanizer](https://github.com/blader/humanizer) | Dual-scope contract: terse, zero-filler `caveman` chat/terminal replies paired with `humanizer` AI-pattern removal on committed docs, PRs, release notes, and copy |
| **`unified-memory`** | • [Everything Claude Code (ECC)](https://github.com/affaan-m/everything-claude-code) (`unified-memory`, `control-pane`)<br>• [Ponytail](https://github.com/DietrichGebert/ponytail) (`shortcut:` ledger) | Committed team patterns/decisions (`context/MEMORY/`), gitignored session handoffs (`.context-kit/sessions/`), `shortcut:` debt sync, pattern promotion/superseding, and pure-read HTML Control Pane |
| **`mcp-engineering`** | • [MCP Builder (Anthropic)](https://github.com/anthropics/skills/tree/main/skills/mcp-builder) | 4-phase MCP server workflow: API research & workflow tools, TypeScript/Python SDK patterns, `stdio`/HTTP security review, and multi-step evaluation suites |
| **`skill-authoring`** | • [Skill Creator (Anthropic)](https://github.com/anthropics/skills/tree/main/skills/skill-creator)<br>• [WS Hobson Agents](https://github.com/wshobson/agents) | Progressive-disclosure `SKILL.md` authoring (8 KB cap), trigger-tuned descriptions, baseline/trigger `evals/evals.json`, and `context/MEMORY/` promotion |
| **Build & review agents** (`agents/*.md`) | • [WS Hobson Agents](https://github.com/wshobson/agents)<br>• [Everything Claude Code (ECC)](https://github.com/affaan-m/everything-claude-code)<br>• [Ponytail](https://github.com/DietrichGebert/ponytail) (`ponytail-review`) | Six engineering/review personas (`code-reviewer`, `security-auditor`, `test-engineer`, `debugger`, `performance-optimizer`, `refactor-architect`) alongside the 6 doc-bootstrap personas |

## What it actually does

One question at a time. A recommendation with every question. The realistic options and their costs for every consequential decision — and if you pick one without acknowledging its main downside, it says the downside once and asks you to confirm before recording it as settled.

When you don't know something, it doesn't invent a plausible answer — and it doesn't leave a `TBD` either. **Both are holes; the second just looks honest.** An invented `$4.99/mo` reads as decided and three docs downstream inherit it. A "pricing TBD" is worse in a different way: `SCHEMA.md` still has to decide whether a price is a column, so it guesses, and nobody notices.

Instead the question gets *closed*. It finds the option that's **cheapest to reverse**, tells you what reversing it would actually cost, and asks you to accept it as the decision in force. The doc then reads like any other decision — "v1 is free, there is no billing" — and the fact that it's unsettled is registered in one place, `v1/CHECKLIST.md` §4, with what would settle it and what changing it costs.

That's more work than parking a question, not less. The point is that the cost moves from a future reader, who can't pay it, to the conversation you're already having.

Docs are written one at a time in dependency order, each behind an approval gate. On a repo that already has code it reads the code first, so you confirm what's there instead of restating it from memory.

Three passes go further than a question:

**The product is wireframed live as you explain it (`grilling-and-planning` + built-in Canvas).** Before anything else, bootstrap checks that the 11 built-in kit skills and the 4 external companion skills are installed in the **project folder** (`.agents/skills/`, never counting global copies). Then during `PRODUCT.md`, you and the assistant go back and forth over a **clickable interactive HTML wireframe** (launched via `npx context-docs-kit canvas .context-kit/canvas/v1-app-wireframe.html --mode wireframe --open`, or `--static` in headless environments) — updated in place after every turn with real domain copy, working navigation, forms, and `Populated` / `Empty` / `Error` toggles so you can see and click how your idea actually works as an app before a single doc is drafted. During `DESIGN.md`, candidate palettes, typography, and component states can be previewed right onto that wireframe.

**Architecture is presented, not described.** Before a word of `ARCHITECTURE.md` is written, you get the stack block, an ASCII repo tree and a system diagram with the binding constraint annotated where it bites — and you approve the picture. A paragraph gets nodded at; a diagram gets corrected. On an existing repo you get two: what's there, what's proposed, and every delta named.

**Principles are agreed on examples, not names.** Everyone says yes to "single responsibility" and nobody means the same thing. So `RULES.md` §4 runs a loop: a principle tied to a named seam in *your* codebase, then a worked example — a before/after in your real language and paths, showing the actual consequence — and you accept, adjust or reject **the example**. Adjust and it re-renders with your correction. Three rounds without agreement and the principle simply isn't written down; that absence is the decision. A principle with no accepted example never enters the doc.

## Versions, and why the docs stay readable

The set is versioned as a product, not as files:

```
context/
  PRODUCT.md  GLOSSARY.md  ARCHITECTURE.md  SCHEMA.md  DESIGN.md  RULES.md
  PROGRESS/
    v1/
      CHECKLIST.md      v1's scope, checklist, acceptance criteria,
                        and the register of provisional decisions
      changelog/        one YYYY-MM-DD.md per day: completed tasks, session
                        logs, why anything changed (older than 30 days
                        rolled into YYYY-MM.md)
      specs/            design specs (grilling-and-planning)
      plans/            implementation plans (superpowers writing-plans)
      sdd/              finished subagent-driven-development ledgers
```

Superpowers writes into `v<N>/specs/` and `v<N>/plans/` instead of `docs/superpowers/` — `RULES.md` §2.1 sets that location, and superpowers honors it as a user preference. Its SDD scratch workspace (`.superpowers/sdd/`) has a fixed path, so it stays git-ignored, and each finished plan's ledger is copied into `v<N>/sdd/`. Projects on the old flat `PROGRESS_v1.md` / `CHANGELOG_v1.md` layout are migrated by `aligning-context-docs` as part of the kit-upgrade check.

**`v1/CHECKLIST.md` is written from every approved doc** at the end of the bootstrap, and it stays purely product-focused — no file names, doc citations, code tasks, or test items (like E2E or integration tests): each product feature states its **use case** and **how it works** for the user, while non-product setup or scaffolding work is kept to one simple line. Boxes get ticked after verification (proof and tests live in chat and `v1/changelog/`, not inside the checklist). It is always `v1` on a first run, and **only you close it**.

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

`PRODUCT.md`, `GLOSSARY.md`, `ARCHITECTURE.md` and `RULES.md` always. `SCHEMA.md` only if something is persisted. `DESIGN.md` only if there's a user interface. Extra docs (`PROTOCOL.md`, `SECURITY.md`, `ML.md`) when the project warrants them.

A CLI tool with no persistence gets three docs, not five with two stubs — a stub doc is worse than a missing one, because it implies the concern was considered.

## Personas

Each doc has a lens and its own list of things it won't let slide:

| Persona | Doc | Won't let slide |
|---|---|---|
| `product-strategist` | `PRODUCT.md` | An app with no identity or purpose; differentiation with no named competitor; undefined user roles or anti-personas; missing value loop or user journeys; feature names without functional specs, business rules, and field lists; success metrics you can't fail |
| `solutions-architect` | `ARCHITECTURE.md` | A stack proposed before the binding constraint is known; unconfirmed libraries or cloud/IaC services; unstated API contracts, DB pooling/migrations, cache invalidation, worker retries/DLQ, file upload flows, webhook verification, auth/tenant isolation, or response-time/scaling targets; a system described only in prose |
| `data-modeler` | `SCHEMA.md` | Entities invented rather than derived from the product's field lists; unstated delete behaviour |
| `product-designer` | `DESIGN.md` | Raw hex instead of semantic tokens; unverified color contrast; incomplete type scale; components without all interactive states; overlays without contracts; animations without durations and reduced-motion posture |
| `engineering-standards` | `RULES.md` | Omitting the AI-assistant rules section; rules with no enforcement path; a principle with no worked example |
| `context-doc-critic` | all | Reviews every draft before it reaches you — independently, because an author can't see its own blind spots |

On Claude Code and Codex these run as named subagents (Markdown agents on Claude Code, TOML custom agents on Codex). Where the named agents are not installed, a general-purpose subagent is briefed from the persona file the skill ships with; where there are no subagents at all, the same personas run inline in the main conversation — the sequence doesn't change, and the review still happens in its own turn, because a writer checking a sentence as it writes it finds nothing.

**Project personas.** Once your docs are approved, the bootstrap proposes up to five agents specific to *your* project — a `<domain>-expert` built from your business rules, a `<stack>-reviewer` from your architecture and rules, a `schema-guardian`, a `design-reviewer`, a `security-reviewer`, and a `context-keeper` that checks every change is tracked in `context/`. You pick which ones you want. Each is written once to `context/agents/<name>.md`, and points at doc sections instead of copying them. It's rendered to `.claude/agents/` and `.codex/agents/`, and `aligning-context-docs` rewrites it when a section it cites changes.

**One structural note.** Subagents can't ask you anything, so the interview always happens in the main conversation. Five stages per doc, and only two involve you — the grilling and the approval gate.

## Why `RULES.md` matters most

Its §2 is addressed to the AI, not to you: *read before writing*, *no undocumented architecture decisions*, *keep the docs living, not frozen*, *no speculative scope beyond the current version's checklist*, *ask, don't guess*, *wireframe before building UI*, *reuse before creating*, *code like a senior engineer (pragmatic principles per scenario)*, *follow official documentation per language & framework*, *test and verify thoroughly*, and *always log completed tasks and conversations to the changelog (compacting entries older than 30 days)*.

Bootstrap ends when the skill exits. §2 is what stops the docs drifting on every change after that — and it's the one section that reaches your agent file unconditionally, rather than only when someone chooses to read it. That makes `RULES.md` the loop-closer, not the throwaway fifth file.

## Startup & Company Team Skill Ecosystem

`context-docs-kit` ships **11 built-in core skills** (covering doc lifecycle, grilling/planning, engineering craft, frontend craft, comms/prose, unified memory, MCP engineering, and skill authoring) and acts as the conductor and shared source of truth (`context/`) for **10 external upstream skills** across 5 external pillars:

```bash
# Install context-docs-kit + all 10 external startup/company ecosystem skills across all assistants
npx context-docs-kit install --target all --ecosystem

# Or install by team pod (--bundle)
npx context-docs-kit install --bundle full-team      # All 5 external pillars (10 skills)
npx context-docs-kit install --bundle product        # Unified Product, Brand & Growth pod (same as --bundle growth)
npx context-docs-kit install --bundle engineering    # Playwright QA, docs, internal comms, brag
npx context-docs-kit install --bundle design         # Brand guidelines, brand-discovery, Remotion, QA
npx context-docs-kit install --bundle video          # Social media & website video production suite

# Always keep context-docs-kit + all upstream skills updated
npx context-docs-kit update
```

| Pillar | Integrated External Skills | How `context-docs-kit` Orchestrates Them |
|---|---|---|
| **Documentation & Internal Comms** | `anthropics/skills@doc-coauthoring`, `anthropics/skills@internal-comms` | Co-authors `PRODUCT.md`, `ARCHITECTURE.md`, and RFCs; turns `vN/changelog/` & `vN/CHECKLIST.md` into 3P updates and release notes |
| **Web QA Verification** | `anthropics/skills@webapp-testing` | Live Playwright browser verification before ticking web acceptance criteria (complements built-in `grilling-and-planning`, `engineering-craft`, `unified-memory`, `mcp-engineering`, and `skill-authoring`) |
| **Brand Governance** | `anthropics/skills@brand-guidelines` | Brand identity, color ramps, and typographic voice paired with built-in `frontend-craft` (`npx context-docs-kit design-lookup`) and `RULES.md` §2 Rule 6 |
| **Marketing, SEO & Brand (Unified with Product)** | `coreyhaines31/marketingskills`, `affaan-m/ECC` (`brand-discovery`) | Unified directly into `PRODUCT.md` and the `product`/`growth` pod: brand voice, positioning, CRO, copywriting, technical/programmatic SEO, and GTM launch playbooks |
| **Video Generation, Social/Web Media & Brag** | `NousResearch/hermes-agent` (`brag`) -> `mattpocock/skills` (`writing-beats`) -> `remotion-dev/skills` (`remotion-best-practices`) / `heygen-com/hyperframes` | 4-step pipeline for social media reels (`16:9` / `9:16`), website hero walkthroughs, AI avatar explainers, and sprint brag docs |

### Creating Videos & Media for Social Media or Websites

When you ask your assistant to create a launch video, social media reel, or website hero demo, `RULES.md` §2 Rule 6 and `AGENTS.md` automatically run a 4-step pipeline:
1. **Harvest `context/` Truth:** Reads `PRODUCT.md` (brand voice, incumbent pain, differentiation, CRO hook), `DESIGN.md` (exact semantic color tokens, fonts, radii, motion curves), and `vN/changelog/` / `vN/CHECKLIST.md` (via `brag`).
2. **Beat-Sheet Gate (`writing-beats`):** Presents a 30–60s narrative Beat Sheet (*Hook -> Mechanism -> Live Proof -> CTA*) in chat for your approval before rendering.
3. **Render by Target Channel:** Uses `remotion-best-practices` + `frontend-craft` for programmatic React/UI videos (website embeds or `16:9` / `9:16` social reels), or `hyperframes` for HeyGen AI presenter/storyboard videos.
4. **Companion Copy (`marketingskills`):** Writes the matching X thread, LinkedIn post, or landing page copy aligned with the video beats.

## Layout

```
bin/cli.mjs                    install / update / sync-skills / uninstall / list / canvas / control-pane / memory / design-lookup / ui-check
src/                           targets, installer, manifest, runtime tools, shared-reference sync
shared/references/             canonical copies of everything more than one skill needs
skills/
  bootstrapping-context-docs/  process, gates, grilling, architecture gate, worked-example loop
  aligning-context-docs/       three-way drift scan, in-version change protocol, cascade
  versioning-context-docs/     close a version, account for every item, open the next
  upgrading-context-docs/      what's new in the kit, migrate a project, sync & re-read skills
  grilling-and-planning/       grill + brainstorm + spec-first + plan canvas + worktrees/SDD
  engineering-craft/           minimal diffs + TDD + debugging + API/DB + security + review
  frontend-craft/              design-lookup + taste + modern web + impeccable audit + ui-check
  comms-and-prose/             caveman chat mode + humanizer prose cleanup
  unified-memory/              team memory + session handoffs + shortcut debt + control pane
  mcp-engineering/             4-phase MCP server design, security, and evals
  skill-authoring/             progressive-disclosure skill authoring and evals
agents/                        6 doc personas + 6 engineering/review personas (rendered to TOML for Codex)
.claude-plugin/                Claude Code plugin + marketplace manifests (Codex reads the marketplace too)
.codex-plugin/                 Codex plugin manifest
```

Reference files are loaded per pass, not up front — the `DESIGN.md` questions have no business being in context while you're still deciding what the product is.

Shared references live once in `shared/references/`, and personas once in `agents/`. `npm run sync` copies both into each skill (`references/`, `agents/`); `npm test` fails if a copy has drifted.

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
