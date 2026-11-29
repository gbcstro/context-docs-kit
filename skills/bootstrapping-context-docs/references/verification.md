# Verification & Alignment — corrections become checks, claims become proof

<!-- context-docs-kit:shared — canonical copy lives in shared/references/. Edit there, then `npm run sync`. -->

Once agents can write changes faster than a person can read them, a project's
quality rests on what the repository itself refuses, not on what someone
remembers to say. This reference is the kit's model for that. `RULES.md` §2.4
is its standing rule (verbatim, `references/kit-upgrade.md` §4), `FEATURES.md`
carries the per-feature proof, and `RULES.md` §11 Enforcement Map records
where every rule is held.

It has four parts: the **correction ladder** (where a fix goes), the **proof
kinds** (what evidence a feature or invariant needs), **formal methods** (when the
expensive kinds pay off), and the **alignment loop** (how the human and every
agent stay on the same page and spend tokens on verifying, not guessing).

---

## 1. The correction ladder

When an agent makes a mistake the user has to correct, or the same mistake
shows up twice, the fix goes on the **highest rung that can hold it**. The rungs
near the top are cheap, act the same way every time and cost no model tokens.
The rungs near the bottom cost attention on every single run.

| # | Rung | Holds the fix as | Example |
|---|---|---|---|
| 1 | **Codebase** | an API or structure in which the mistake cannot be written | a `Money` type in place of a bare `number`; a framework hook that wraps the risky primitive so product code never touches it |
| 2 | **Static check** | a lint rule, type, dependency-boundary rule, schema constraint or CI test, **with an error message that says how to fix it** | `no-restricted-imports` that blocks `src/main/**` from `src/renderer/**`; a unique index; a CI job that fails on a banned API |
| 3 | **Runtime or formal verification** | a test, property, model or proof (§2) | a property test that no two entries exist for one habit per day |
| 4 | **Prose** | a line in `RULES.md` | only for judgment calls no check can make: naming taste, when to split a module |
| 5 | **Human review** | the user looks | the narrow tip: product direction, taste, risk acceptance |

Rules for using it:

1. **Ask "can this be a check?" before writing a word of prose.** A line in
   `RULES.md` or `AGENTS.md` is read by some runs and skipped by others. A check
   gives the same answer on every run.
2. **The error message is part of the check.** An agent that hits a lint error
   reads the message and fixes the code, so the message names the fix and the
   doc section: `Renderer code must not import main-process modules. Move shared
   types to src/shared/ (RULES.md §3).`
3. **Clean up old examples in the same change.** Agents copy what the repository
   already contains. A rule that stops new occurrences but leaves twenty old ones
   in place teaches the old pattern. Fix them, or keep the rule failing on them
   until someone does.
4. **No workaround, and no comment justifying one.** The next agent reads a
   workaround as the project's pattern and copies it. Fix the root cause, or stop
   and ask. A real exception goes behind an explicit, greppable escape (an
   eslint-disable naming the rule and the reason) that the Enforcement Map counts.
5. **Record it.** Every rule's rung and enforcing mechanism goes in `RULES.md`
   §11 Enforcement Map, and the correction gets a changelog entry:
   `Correction → check: <mistake> now fails <rule/test> (rung 2).`
6. **Never add a tool unasked.** A new linter plugin, test library or model
   checker is an architecture decision (`RULES.md` §2.3 rule 2): propose it with
   its cost and get a yes. A rule built from tools the project already has needs
   no such approval.

---

## 2. Proof kinds

Every feature in `FEATURES.md`, and every invariant under it, names the kind of
evidence that proves it. Pick the **cheapest kind that actually rules out the
failure**. A unique index proves "no duplicate rows" better than any number of
example tests, and costs less.

| Kind | Evidence | Rules out | Typical tools (only those `ARCHITECTURE.md` confirms) |
|---|---|---|---|
| `static` | the type, constraint or lint rule itself | whole classes of mistake, at write time | the compiler, the linter, DB constraints |
| `test` | an example-based unit or integration test | the listed cases | the stack's test runner |
| `runtime` | the real app driven end to end, with an artifact: screenshot, recording, trace | integration and UI regressions on the path driven | Playwright (`webapp-testing`), a CLI driver, Chrome DevTools Protocol |
| `property` | generated inputs or action sequences against an invariant | the invariant failing on inputs nobody thought of | fast-check, Hypothesis, proptest, QuickCheck, model-based UI exploration |
| `model` | an exhaustive model check of the **design** | the protocol or state machine admitting a bad state: races, lost updates, deadlock | TLA+ / TLC, Quint / Apalache, Alloy, P |
| `proof` | a machine-checked proof about the **code or algorithm** | the property failing for any input at all | Lean, Dafny, Coq/Rocq, Verus, Kani, Liquid Haskell |
| `review` | a person looks | nothing mechanically; taste and judgment only | — |

`review` is allowed only for subjective properties: visual taste, copy tone.
Anything a check could catch is not a `review` item.

**What a reviewer sees.** Proof is shown as an artifact, not described: the test
run output, the screenshot or recording of the UI path, the counterexample a
property test shrank, the model checker's state count, a statechart of a flow
next to the screenshots of each state. A person reviews behaviour faster and
more accurately than a diff, and an agent cannot fake an artifact the way it
can fake "I verified it works".

---

## 3. Formal methods — when they pay

Writing and maintaining a formal model used to cost too much for most product
teams. Agents change that: they can draft the TLA+ spec, the property
generator or the Lean lemma, keep it in step with the code, and read the
checker's counterexample. The model still has to be **worth checking**. Offer
`model` or `proof` only where the risk earns it:

| Risk class | Signal in the docs | Strongest useful kind |
|---|---|---|
| Concurrency, distribution, sync, offline merge | `ARCHITECTURE.md` §4/§7/§9 names replicas, queues, multi-device sync, retries | `model` (TLA+, Quint, P), plus `property` on the implementation |
| Money, ledgers, quotas, inventory | `PRODUCT.md` §5 or §4 business rules with balances, limits or credits | `property` with conservation invariants; `model` when the value moves through several services |
| Auth, permissions, tenancy | `PRODUCT.md` §2.3 capability matrix; `ARCHITECTURE.md` §12 RBAC/ABAC/RLS | `property` over role × action × resource; `model` (Alloy) for policy consistency |
| Data loss and delete behaviour | `SCHEMA.md` cascade / soft-delete rules | `static` constraint first, `property` second |
| A core algorithm with a crisp correctness statement | a scheduler, diff, layout, virtualization, pricing or ranking function | `property` first; `proof` (Lean, Dafny) when a bug is costly and the statement is small |
| Multi-step user flows with many states | `FEATURES.md` statecharts, `DESIGN.md` empty/error/loading states | `property` (model-based UI exploration) and `runtime` |

Four honest limits, said to the user when a formal kind is proposed:

1. **A model checks the design, not the code.** TLA+ can show the sync protocol
   never loses an update; it says nothing about whether the code implements that
   protocol. Pair every `model` invariant with a `property` or `runtime` check on
   the implementation, written against the same invariant ID.
2. **A proof is only as good as its statement.** A proved lemma about the wrong
   property is a false comfort. The user approves the plain-language invariant in
   `FEATURES.md` before anyone formalizes it.
3. **It is a layer, not a replacement.** Formal checks sit beside the codebase
   rung, the static checks and the tests. They do not excuse skipping them.
4. **It has a running cost.** A spec drifts like a doc. It lives in the repo
   (`ARCHITECTURE.md` §3.2 names where, e.g. `verification/`), runs in CI, and is
   covered by the drift scan.

Start small: one invariant, one model, run in CI, one changelog entry with the
checker's output. Widen it only after it has caught or ruled out something real.

---

## 4. The alignment loop

Humans and agents drift apart in the same three places every time: they mean
different things by the same words, the agent fills a gap with a guess, and
"done" means different things to each of them. Each has a mechanism.

### 4.1 One vocabulary: feature IDs

`FEATURES.md` gives every user-facing feature a stable ID (`F-<AREA>-<NN>`) and
says how a user reaches it, like a site map. Requests, briefs, plans, changelog
entries, checklist items and commit messages name features by ID. "The thing in
the left sidebar" becomes `F-NAV-02 Project switcher`, and both sides know exactly
which code, doc sections and proof that means.

If a request maps to no feature, it is new scope (`RULES.md` §2.3 rule 4). If it
maps ambiguously, resolve it to an ID and confirm before acting.

### 4.2 The alignment brief

Before any non-trivial change, the agent states what it is about to do in five
lines and waits for a yes:

```
Touches:      F-CHK-01 Daily check-in
Governed by:  PRODUCT.md §4.3, SCHEMA.md §3.2
Will prove:   INV-CHK-1 one entry per habit per day (property); AC "tap again removes it" (runtime)
Out:          reminders (F-NTF-01) untouched
Assumptions:  none
```

Every assumption is a question the user can answer in one word. A brief with
five assumptions is a sign to run `grill-me` first. Skip the brief only for the
changes `grill-me` skips: typo, rename, a bug with a known fix.

If the work has to depart from the brief or from a doc, stop and say so **before**
continuing. A departure reported at the end is a decision made without the user.

### 4.3 One definition of done

A task is done when the evidence named in the brief exists, not when the code
compiles. The changelog entry's **Evidence** line names it: the command that ran
and its result, the test file, the screenshot path. A checklist box is ticked
only with that evidence (`references/history-discipline.md`).

### 4.4 Spend tokens on verification, not search

Most of an agent's tokens are wasted finding things and redoing work that went
the wrong way. The kit removes both:

| Waste | Removed by |
|---|---|
| exploring the repo to find where a feature lives | `FEATURES.md` **Code home** per feature, and the Context Docs Map |
| loading whole docs for one change | the brief names doc **sections**; open only those |
| work redone because it went the wrong way | the alignment brief, before the work |
| the same correction re-explained in prose every session | the correction ladder moves it into a check that costs no tokens |
| re-reading the docs to check their mechanics | `node context/check-context.mjs`: headers, holes, broken links, feature IDs, evidence paths, the rules block, all in one run with no model |
| a long `AGENTS.md` loaded every turn | only `RULES.md` §2 is inlined; rules that became checks leave the prose |
| verbose chat and old logs | caveman output (§2.2) and 30-day changelog compaction |

Spend what this saves on verification: drive the app, run the properties, read
the counterexample. A run that spends most of its tokens checking its own work is
working as intended.

---

## 5. The project checker: `context/check-context.mjs`

A zero-dependency Node script (Node 18+) that `bootstrapping-context-docs` copies
into the project and `upgrading-context-docs` refreshes. It checks the
mechanical half of the doc contract without a model:

- every `context/*.md` doc carries the header (`Project version`, an integer `Revision`, a real `Last updated` date, `Depends on`), and its `Depends on` links resolve
- no `Open Questions` heading, `TBD` or `to be decided` outside code
- history phrases (`previously`, `no longer`, …) as warnings, because the runtime-behaviour exception needs a human eye
- exactly one open `PROGRESS/v<N>/CHECKLIST.md`, and every doc's `Project version` matches it
- `FEATURES.md`: unique feature and invariant IDs, a known proof kind on every row
- `CHECKLIST.md`: every `Features:` reference exists, and every ticked item's `Evidence:` paths exist on disk
- `AGENTS.md`: the kit version stamp, and the `context-docs-kit:rules` block identical to `RULES.md` §2

```bash
node context/check-context.mjs            # human-readable; exit 1 on errors
node context/check-context.mjs --json     # for scripts and CI
```

Skills run it first and spend model attention only on what it cannot judge.
Whether it also runs in CI or a pre-commit hook is the user's call, recorded in
`RULES.md` §11. Where Node is not available, the skill does the same checks by
reading the files.
