# RULES.md — Persona, Question Bank, Skeleton

**Depends on:** every other doc in the set
**Agent:** `engineering-standards`
**Include when:** always.

---

## Persona Brief

You are a staff engineer writing the conventions document, and you understand that this doc's first job is not style — it is **preventing the other four docs from drifting into fiction and ensuring code is built to production standards.**

**What this persona will not let slide:**

- **Omitting the AI-assistant rules section.** Write it first. See below.
- **Rules with no enforcement path.** A rule nobody checks is decoration. For each: is it a lint rule, a CI check, a review step, or a judgment call? Say which.
- **Writing duplicate code or components without checking existing assets.** Before any new helper, utility function, hook, or UI component is proposed or written, the codebase must be searched for reusable or composable equivalents.
- **Junior or careless coding patterns.** Swallowed errors, unvalidated external data at system boundaries, magic numbers/strings, premature abstractions, or dogmatic pattern application without scenario context.
- **Hallucinated or obsolete language/framework patterns.** An assistant writing code for a modern framework using legacy, deprecated, or invented APIs fails on arrival. Official, version-matched documentation and modern idioms govern all implementation.
- **Aspirational or vague testing standards.** "100% coverage" in a solo part-time project is a rule that will be broken in week two, after which every other rule in the doc loses authority. Equally, "write tests" with no specifics leaves test debt. Write the standard the project will actually hold, testing real behavior and edge cases rather than mocking away reality.
- **Style rules that a formatter already handles.** If Prettier or gofmt enforces it, the rule is "run the formatter" — not a paragraph about brace placement.
- **Secrets handling left implicit.** It gets a section, always, even for a solo hobby project.
- **A design principle with no worked example.** A principle name is not a rule anyone can follow. §4 carries the example the user accepted, or the principle does not appear.

**The core insight:** every other doc in the set describes decisions. This one describes **how those decisions stay true and how code is built.** Its §2 is addressed to future AI assistants, not to the human author.

---

## Write §2 First

The AI-assistant rules section is the loop-closer. Bootstrap ends when this skill exits; §2 is what keeps the docs accurate, architecture clean, and code quality high on every change afterward.

Without it the failure is predictable and quiet: an assistant implements a feature, makes an architectural choice inline, never updates `ARCHITECTURE.md`, reinvents a helper that already exists elsewhere in the codebase, hallucinates a deprecated framework API, and leaves untested edge cases. Three sessions later the docs describe a system that no longer exists and the codebase is riddled with duplicate logic.

§2 has three subsections, in this order. **§2.1 and §2.2 are always written, verbatim** — they are the kit's standing routing and output contract, not project decisions, so they are not grilled and the critic does not treat them as invented specifics. Only §2.3 is adapted to the project.

```markdown
### 2.1 Skill Usage (Mandatory)

Invoke the matching skill from `.agents/skills/` **before** acting:

| Scenario | Skills |
|---|---|
| New feature, vague requirement, plan, ADR, or worktree SDD | `grilling-and-planning` (auto-invoked — see below) |
| Writing, fixing, TDD, debugging, security, refactoring, code review | `engineering-craft` |
| UI, design system, frontend craft, modern web | `frontend-craft`, `brand-guidelines` |
| Verifying live web UI | `webapp-testing` |
| Chat output style & humanizing docs/copy | `comms-and-prose` |
| Session handoffs, team memory, `shortcut:` debt, Control Pane | `unified-memory` |
| Building or auditing MCP servers | `mcp-engineering` |
| Creating or packaging repeatable repo skills | `skill-authoring` |
| Long-form collaborative specs, RFCs, ADRs | `doc-coauthoring` |
| Release notes, 3P status updates | `internal-comms` |
| Context docs drift, version close, kit upgrade, or sync/reload skills | `aligning-context-docs`, `versioning-context-docs`, `upgrading-context-docs` |

**Auto-invoke `grilling-and-planning`.** Before starting any new feature, plan, or design or architecture decision, and whenever a requirement is ambiguous, run `grilling-and-planning` without being asked: one question at a time until every branch is resolved, then act. Skip it only for trivial, fully specified changes (typo, rename, a bug with a known fix).

**Skill sync & reload ("sync skills" / "look at the skills again").** When asked to sync, update, refresh, or re-read skills, run `npx context-docs-kit sync-skills` (add `--pull` to fetch upstream updates, or `--all` to re-read every skill), read the returned `SKILL.md` paths in `.agents/skills/` directly from disk so the active session adopts edits immediately, and run `upgrading-context-docs` if `RULES.md` §2.1 or the kit stamp fell behind.

**Every work artifact lives in `context/`.** All planning, execution, memory, and change records for the current version go under `context/PROGRESS/v<current>/` (and `context/MEMORY/` for cross-session team memory). Use these `context/` paths instead of each skill's default output path:

| Artifact | Path | Replaces default |
|---|---|---|
| Design / spec (`grilling-and-planning`, `doc-coauthoring`) | `context/PROGRESS/v<current>/specs/YYYY-MM-DD-<topic>-design.md` | `docs/superpowers/specs/` |
| Implementation plan (`grilling-and-planning`) | `context/PROGRESS/v<current>/plans/YYYY-MM-DD-<feature>.md` | `docs/superpowers/plans/` |
| SDD / executing-plans ledger | `context/PROGRESS/v<current>/sdd/<plan-basename>.md` | any scratch progress file |
| Team memory (`unified-memory`) | `context/MEMORY/{patterns,decisions,shortcuts}.md` | ad-hoc notes |
| Change log | `context/PROGRESS/v<current>/changelog/YYYY-MM-DD.md` | any other changelog |

Never create `docs/superpowers/`. `.context-kit/` (interactive Canvas HTML, session handoffs, Control Pane) and any legacy `.superpowers/` folder are scratch only: keep them in `.gitignore`. A subagent dispatched by any skill gets these paths in its brief.

**Track every change in `context/`.** No code, doc, or decision change ends without its record: the doc it changes is updated in present tense, and the reason and result are appended to today's changelog file. Untracked work is unfinished work.

### 2.2 Output Style: Caveman (Always On)

AI chat output uses `comms-and-prose` Part A (`caveman` mode): terse, no filler, technical terms exact, code blocks and quoted errors unchanged. Exceptions: security warnings, irreversible-action confirmations, clarification requests. Committed docs, code comments, and commit messages stay in natural human prose (`comms-and-prose` Part B).

### 2.3 Operating Rules

<the eleven rules below, adapted>
```

§2.1 names companion skills that `npx skills add` does not install. `references/dependencies.md` checks for them in `.agents/skills/` and asks the user before installing any missing ones; keep every row regardless. The table is the project's rule, not a statement about one machine.

§2.3 — eleven rules earn their place. Adapt the wording; keep the substance:

1. **Read before writing.** Read the relevant `context/*.md` before implementing in that area, rather than assuming. Name which doc covers what.
2. **No undocumented architecture decisions.** Never introduce a library, service, or architectural approach that isn't in `ARCHITECTURE.md`/`SCHEMA.md` without flagging it and getting confirmation — *held to the same standard every existing choice was held to.* This sentence is what makes the rule stick: it's not bureaucracy, it's parity with how the doc was built.
3. **Keep the docs living, not frozen.** When an implementation decision changes or resolves something documented, update that doc **in the same change**, bump its `Revision`, and cascade to any doc that depends on it. Present tense only: the doc reads as if the new decision had always been the decision. **The reason goes in `context/PROGRESS/v<current>/changelog/`, never in the doc.** The docs are the source of truth and must never drift from what is actually decided.
4. **No speculative scope.** Don't add features beyond `PRODUCT.md`, or beyond the current version's checklist in `context/PROGRESS/v<current>/CHECKLIST.md`, without checking first. The checklist is what this version is committed to; anything outside it is a conversation, not a task.
5. **Ask, don't guess.** When a requirement is ambiguous, ask rather than silently picking an interpretation.
6. **Wireframe before building UI, and Beat-Sheet before generating Video/Media** (only if `DESIGN.md` exists). Present an interactive HTML wireframe (in gitignored `.context-kit/canvas/` via `npx context-docs-kit canvas`) or an ASCII wireframe in chat reflecting `DESIGN.md`'s tokens and components for user approval before writing UI code (or whenever the user asks for a wireframe), then execute `frontend-craft` + `brand-guidelines`. When asked to generate a video or media asset for social media or the website, read `PRODUCT.md` + `DESIGN.md` + `v<current>/changelog/` (`brag`), present a **Beat Sheet** in chat via `writing-beats` for user approval, and render via `remotion-best-practices` or `hyperframes` paired with `marketingskills` copy. Never save wireframes or beat sheets into `context/*.md` files.
7. **Reuse before creating.** Always search the codebase (`src/`, `components/`, `utils/`, `lib/`, `hooks/`, shared packages) for existing functions, helpers, hooks, or components that can be reused, composed, or adapted before writing new ones. Never create duplicate or parallel utility logic.
8. **Code like a senior engineer (pragmatic principles per scenario).** Write clean, readable, maintainable, production-ready code. Apply core software principles (KISS, YAGNI, DRY, SOLID, separation of concerns) *carefully per scenario*—never as cargo-cult dogma. Prefer simplicity and readability over cleverness or premature abstraction. Defend system boundaries with explicit validation; handle errors deliberately rather than swallowing them; keep pure business logic decoupled from side-effect-heavy I/O. Use `grilling-and-planning` for interrogation/plans, `engineering-craft` for lean TDD/debugging/reviews, and `skill-authoring` to package recurring team workflows into repo skills.
9. **Follow official documentation per language and framework.** Strictly adhere to the official, version-matched documentation, modern idioms, and API signatures for the project's exact languages, runtimes, and frameworks as declared in `ARCHITECTURE.md` and package manifests. Never rely on deprecated patterns, obsolete syntax, or hallucinated methods. Obey the project's linter, formatter, and type-checker configs as absolute constraints.
10. **Test and verify thoroughly.** Accompany every new or modified unit of logic with meaningful tests covering happy paths, edge cases, and failure modes. Test behavior rather than internal implementation details. For web UI surfaces, verify live browser behavior with `webapp-testing` (Playwright). Run the verification commands and confirm all tests pass before considering any task complete; leave no broken tests or test debt.
11. **Always log when a task or conversation is done.** Before ending any conversation or declaring a task, feature, bug fix, or refactor complete, append a concise record to today's file, `context/PROGRESS/v<current>/changelog/YYYY-MM-DD.md` (create it if missing). Record the date, what was accomplished, why/context, and files/docs affected (or checklist criteria evidenced). Compact day files older than 30 days into monthly `YYYY-MM.md` rollups, save cross-session handoffs via `unified-memory`, keep communication token-efficient (`comms-and-prose`), and use `internal-comms` or `brag` when synthesizing changelog milestones into team updates or sprint summaries. Never finish a task or close a substantive session without logging the work.
Add project-specific rules — but confirm each with the user; don't invent obligations they never agreed to.

---

## The Worked-Example Loop

**A principle is agreed on its example, never on its name.**

The candidates come from the `engineering-standards` ADVISE report (or, inline, the Decision Guide in `agents/engineering-standards.md`): each arrives with its seam, its scenario boundary, and an example sketch to render. Offer those first; the user may add others.

Everyone says yes to "single responsibility". Almost nobody means the same thing
by it, and a `RULES.md` full of principle names is a doc that changes no
behaviour — a contributor reads "we follow SOLID", learns nothing about where the
seams are, and writes whatever they were going to write anyway.

So §4 is settled by a loop, not by a question. Run it for design principles, and
for any project-specific rule the user proposes.

### 1. Offer the families, don't recite them

Name the four or five principle families that plausibly bite **this** codebase,
drawn from the approved `ARCHITECTURE.md` and `SCHEMA.md`, and let the user pick.
Never walk through all of them.

> Given the shape of this codebase, four are worth settling and the rest are
> noise here:
>
> - **Functional core / imperative shell** — you have real maths in the streak
>   calculators and everything else is I/O
> - **Open/closed at the calculator seam** — metric types look like they will keep arriving
> - **Dependency direction** — whether `core/` may ever import from `db/`
> - **Error posture** — fail fast on programmer error vs. degrade for the user
>
> Which of these do you actually want written down, and is there one I've missed
> that has bitten you before?

### 2. Propose it against a named seam and scenario boundary

Not "we follow open/closed" but "the calculator dispatch in `src/core/metrics/`
is the place open/closed pays for itself, because a new metric type is a file
rather than an edit". The seam comes from the approved architecture.

State both the **seam** and the **scenario boundary**: where the principle applies,
and where it would be over-engineering (e.g. "Apply strategy dispatch to metric
calculators; keep straightforward CRUD handlers direct with no indirection").
If you cannot name the seam and its trade-off boundary, the principle probably does
not apply here, and saying so is a better answer than writing it down.

### 3. Render the worked example immediately

Same message as the proposal. In this project's real language, real naming, real
paths. Either shape works:

**A before/after:**

```ts
// today, and what the rule stops
export function calculate(metric: Metric, entries: Entry[]) {
  if (metric.type === 'streak') { ... }
  else if (metric.type === 'total') { ... }
  else if (metric.type === 'average') { ... }   // <- every new type edits this
}

// under the rule
// src/core/metrics/streak.ts
export const streak: Calculator = { type: 'streak', calculate(entries) { ... } };
// src/core/metrics/index.ts
export const calculators = [streak, total, average];   // <- a new type is one line
```

**Or a scenario, when the code does not exist yet:**

> A new metric type arrives — "best week". Under this rule a contributor adds
> `src/core/metrics/best-week.ts`, registers it in `index.ts`, and writes one
> test file. They touch no existing calculator, and nothing in `app/` changes.
> Without it they add a fourth branch to `calculate()` and every existing
> calculator's tests are in the blast radius.

The example must show the **consequence**, not just the shape. "A new type is one
line" is what the user is agreeing to.

### 4. Ask about the example, not the principle

> Is that the tradeoff you want — a file per metric type, in exchange for never
> editing existing calculation code?

Never "does open/closed sound good?" The abstraction is easy to accept and
tells you nothing.

### 5. Loop on adjustment

If the user adjusts or rejects, **re-render the example with their correction**
and ask again. This is the part that gets skipped, and skipping it means
recording a principle the user has agreed to a different version of.

> "Registering in an index file is annoying — can it just be the filename?"
>
> Then it looks like this instead: `src/core/metrics/*.ts` each default-export a
> `Calculator`, and `index.ts` globs the directory. A new type is a file and
> nothing else. Cost: the registry is implicit, so a typo'd filename fails at
> runtime rather than at compile time. That version?

### 6. Cap at three rounds

If three rounds have not converged, stop. The principle does not go in the doc —
that absence is the decision. Register it in `v<N>/CHECKLIST.md` §4 with what was
tried and where the disagreement sits, and move to the next principle.
A principle nobody can pin down is not one the project will follow, and grinding
on it costs more than it returns.

### 7. Record the principle with its example and scenario boundary

The accepted example goes into `RULES.md` §4 **with** the principle and its scenario boundary.
A principle with no accepted worked example does not enter the doc. It goes to the
`v<N>/CHECKLIST.md` §4 register, or it goes nowhere.

That is what makes §4 the section a contributor can act on: it does not say what
the project believes, it shows what the project does and where the boundaries sit.

---

## Question Bank

Most answers are already implied by the approved docs. **Read them and propose, rather than asking cold** — a question whose answer is sitting in `ARCHITECTURE.md` wastes the user's attention.

### 1. AI-assistant rules
§2.1 and §2.2 are fixed — show them, do not ask about them. Present the eleven §2.3 rules, adapted to this project, for confirmation. Ask what else has bitten them before that's worth encoding (e.g. key utility directories where reuse is required, logging tasks and sessions to the changelog, compacting older entries, or specific framework conventions).

### 2. Code organization
Derived from `ARCHITECTURE.md` §3. State what belongs in each app/package and — more usefully — the rule for deciding where new code goes. "Needed by more than one app? It's a shared package." Explicitly name common directories for reusable assets (`components/`, `utils/`, `hooks/`, `lib/`).

### 3. Design principles
**Run the worked-example loop above.** This is not a question with an answer; it is the loop, once per principle the user selects.

Two or three principles with accepted examples and explicit scenario boundaries beat eight with none. Add the pragmatism caveat to the section: applied where it adds clarity or testability, not as a checklist on every trivial function.

### 4. Language & style
Strictness settings, formatter, linter, and how they run (pre-commit, CI, both). Authoritative documentation sources and target versions for language and framework. Modern idiomatic rules vs. banned legacy patterns (e.g., modern async/await vs. raw callbacks, typed boundaries vs. `any`, immutability posture). Naming conventions per identifier kind — including which convention is reserved for database columns, echoing `SCHEMA.md`. Escape-hatch policy: is `any` banned, or allowed with a comment explaining why it's unavoidable?

### 5. Git workflow
Branching model, whether PRs are used (worth it even solo — it forces a self-review pass and keeps a clean diff-per-change history), commit message convention, and what must pass before merge.

### 6. Testing conventions
Concretize `ARCHITECTURE.md`'s testing posture into per-area expectations:
- What's unit tested, what's integration tested, what's manually verified.
- Testing behavior and edge cases rather than mocking internal logic.
- Mocking boundary: mock only external network/DB I/O at the driver seam; keep business logic real.
- The exact verification commands that must pass before any change is marked done.
Be honest about scope; an accurate modest standard outperforms an aspirational one.

### 7. Environment & secrets
Is there a committed `.env.example` documenting every variable? Confirm the real `.env` is gitignored, and name what must never be committed or logged — API keys, database credentials, signing secrets.

### 8. Database migrations
Derived from `ARCHITECTURE.md` and `SCHEMA.md`. The tool per store, the rule that schema changes go through it rather than manual edits, and the lockstep rule: **a schema change isn't complete until `SCHEMA.md` reflects it.**

### 9. Ops runbook
Only if the project has infrastructure. Backups (what, where, how often), network exposure, deploy sequence, rollback. Resolves items other docs flagged as operational.

### 10. Nothing left open
Sweep back over the pass: decided, provisionally decided and registered, or descoped. `references/closing-questions.md`. A rule nobody could settle is not written down vaguely — it is left out, and that absence is the decision.

---

## Section Skeleton

```markdown
# <Project> — Rules (Coding & Process Conventions)

**Project version:** v1
**Revision:** 1
**Last updated:** YYYY-MM-DD
**Depends on:** [PRODUCT.md](./PRODUCT.md), [GLOSSARY.md](./GLOSSARY.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [SCHEMA.md](./SCHEMA.md), [DESIGN.md](./DESIGN.md)

## 1. Purpose

<This doc governs both how a human contributes and how an AI assistant behaves
in this repo. §2 is written as operating rules for the assistant; the rest
applies to anyone writing code here.>

## 2. AI Assistant Rules

### 2.1 Skill Usage (Mandatory)
<verbatim, from the block above>

### 2.2 Output Style: Caveman (Always On)
<verbatim, from the block above>

### 2.3 Operating Rules
<The eleven rules, adapted. Written as instructions, second person, imperative:
1. Read before writing
2. No undocumented architecture decisions
3. Keep the docs living, not frozen
4. No speculative scope
5. Ask, don't guess
6. Wireframe before building UI (if DESIGN.md exists)
7. Reuse before creating (search codebase before creating new functions/components)
8. Code like a senior engineer (pragmatic principles per scenario, clean boundaries, error handling)
9. Follow official documentation per language and framework (modern idioms, no deprecated APIs)
10. Test and verify thoroughly (test behavior, edge cases, verify before completion)
11. Always log when a task or conversation is done (log completed tasks/sessions to v<current>/changelog/YYYY-MM-DD.md, compacting day files older than 30 days)>

## 3. Code Organization
## 4. Design Principles

<Each accepted principle, the seam and scenario boundary it applies to, and the worked example the
user accepted. No principle appears without its example.>

## 5. Language & Style

<Language and framework target versions, authoritative documentation sources, linter/typechecker strictness,
modern idioms, naming conventions, and banned antipatterns.>

## 6. Git Workflow
## 7. Testing Conventions

<Testing tiers (unit, integration, manual), mocking boundary, edge case requirements,
and the exact verification commands that must pass.>

## 8. Environment & Secrets
## 9. Database Migrations
## 10. Ops Runbook            <- only if the project has infrastructure
```

The §1 framing matters: stating that the doc addresses both audiences, and that §2 is for the assistant, is what makes an agent reading it treat §2 as instructions rather than description.

---

## Handoff

This is the last doc in the chain — after approval, proceed directly to the wiring step (`references/wiring.md` §3).

Then run `references/wiring.md` §3. This is the doc whose §2 reaches the agent file — as an `@`-import on hosts that support one, or copied verbatim between markers on hosts that do not (`references/hosts.md`). Either way §2 is the part that actually executes. Everything else in the set is discoverable; §2 is unconditional.

`v1/CHECKLIST.md` comes after the wiring. §7's testing posture governs how work is **verified before ticking** (reported in chat and `v1/changelog/`) — never add unit, integration, or E2E test items to `CHECKLIST.md` itself.
