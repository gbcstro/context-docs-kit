# Pacing — a full doc set in under an hour, with nothing guessed

<!-- context-docs-kit:shared — canonical copy lives in shared/references/. Edit there, then `npm run sync`. -->

Asking every question one at a time, across six docs, with a gate and a review
between each, costs two to three hours. Most of that time goes on decisions that
have an obvious default the user would accept in one word, asked one by one,
plus waiting for drafts to finish. This file keeps every guarantee of the kit
(no invented decision, every cost stated, nothing left open) and removes the waits.

Five moves do it:

1. **Pick a pace** once, at the start.
2. **Take one brief** from the user that pre-answers most questions.
3. **Ask one at a time only the one-way doors**: decisions that are expensive to
   reverse and have no default the repo, the brief or the kit can supply.
4. **Put every two-way door on a decision sheet**, one table per doc, approved in
   one reply.
5. **Draft and review in the background** while the next doc's questions run,
   and keep each gate to a short summary.

---

## 1. Pick the pace

Ask once, before the brief, with a recommendation:

> How deep should this go?
> - **standard** (recommended): one-way doors one at a time, everything else on
>   one decision sheet per doc. Roughly 45–90 minutes.
> - **quick**: for a prototype or a side project. Only the product and the
>   binding constraint are asked; the rest is sheets and one combined review at
>   the end. Roughly 20–40 minutes.
> - **deep**: every question one at a time, for regulated, high-stakes or
>   multi-team projects. Two to three hours.

The times are rough targets; they depend on how many features the product has
and how fast the user replies. The user can change pace at any point ("go deeper
on the schema", "speed up"); apply it from the next question. Record the pace in
the first changelog entry after bootstrap, not in any doc.

| | standard | quick | deep |
|---|---|---|---|
| Brief (§2) | yes | yes | yes |
| One-way doors (§3) asked one at a time | all | `PRODUCT.md` and the `ARCHITECTURE.md` binding constraint and stack; the rest go on sheets, marked **one-way** | all, plus every question bank item |
| Decision sheets (§4) | yes | yes, larger | no |
| Architecture Presentation Gate | yes | yes, as one picture | yes |
| `RULES.md` worked examples | at most 3 principles, at most 2 rounds each | on the sheet, each with its example sketch | the full loop |
| Drafting and review | in the background (§5) | in the background | in the background |
| Gates | short, per doc (§6) | one combined gate at the end | full, per doc |
| Project personas | offered | offered later, through `aligning-context-docs` | offered |

---

## 2. Take one brief

One message, before any per-doc question. It is an intake, not a bundle of
decisions, so it is the one place several things are asked at once:

> Tell me about the project in one go, in any order. Bullets are fine; skip what
> you don't know.
> 1. What it is and who it's for
> 2. The one thing it must do well
> 3. Hard limits: deadline, budget, team size, platforms, compliance, where it must run
> 4. Stack: must use, never use, or no preference
> 5. Money: free, paid (how), or not decided
> 6. What is not in v1
>
> Or point me at existing notes, a PRD, a README or a pitch, and I'll read those.

On a brownfield repo, run the scans first and ask only what the code and the
existing docs did not answer.

Everything in the brief is pre-fill, not a decision: a fact from the brief still
reaches a doc only through a one-way-door question or an approved sheet row. Cite
it as the source ("from your brief") so the user sees where a default came from.

---

## 3. One-way doors, one at a time

A **one-way door** is a decision that is expensive to reverse **and** has no
default the repo, the brief or the kit's Decision Guides can justify. These are
asked exactly as the grilling rules say: one question, with a recommendation,
its cost and the runner-up, and the downside confirmed before it is recorded.

Each `references/<doc>.md` lists its one-way doors under **Fast path**. Typical
ones: what the product is and for whom, the binding constraint, the data store,
tenancy, money, the design direction. If the brief already answers one clearly,
state the answer back as a one-line confirmation instead of asking it fresh:

> From your brief: single-user, no accounts in v1. Cost: adding accounts later
> means a `user_id` on every table and a migration. Confirm?

---

## 4. The decision sheet

Every other decision in the doc goes on **one sheet**, sent as one message after
the one-way doors are settled and after the persona's SCAN and ADVISE reports are
in:

```
ARCHITECTURE.md — 12 decisions. Reply "ok", or "ok except 4, 9: <what you want>".

| # | Decision     | Recommended                      | Cost / runner-up                                    | From      |
|---|--------------|----------------------------------|-----------------------------------------------------|-----------|
| 1 | API style    | REST + zod-validated handlers    | tRPC: less boilerplate, ties clients to TypeScript  | advise    |
| 2 | Cache        | none in v1                       | add Redis when p95 > 300 ms; one service, no rework | advise    |
| 3 | Uploads      | presigned S3 PUT, 10 MB cap      | proxy upload: simpler, but every byte hits the API  | brief     |
| 4 | Background   | none; email sent inline          | a queue when sends exceed ~1/s or need retries      | advise    |
| … |              |                                  |                                                     |           |
```

Rules:

- **Every row has a cost and a source.** The cost is the row's main downside or
  its runner-up; that is what makes a one-word approval an informed one. The
  source is `scan`, `advise`, `brief`, or `kit default`. A row with no source is
  invented and does not go on the sheet.
- **At most 15 rows.** A longer sheet gets skimmed. Split it by section and send
  the second when the first is approved.
- **"ok" approves every row not excepted.** Silence or a change of subject is
  not approval. An excepted or questioned row is grilled on its own, one at a
  time, then the sheet stands.
- **"Not sure" on a row** goes through `references/closing-questions.md`: the
  cheapest-to-reverse option, its reversal cost, assent, and a §4 register entry.
  A whole sheet of "not sure" is a sign to switch that doc to deep.
- **No one-way door rides on a sheet** in standard or deep. In quick, a one-way
  door that is not asked is still marked **one-way** in its row, so the user can
  except it.
- **A library, service or tool appears only as a row.** Approving the row is the
  explicit confirmation `RULES.md` §2.3 rule 2 requires. Nothing reaches a doc
  that was not on an approved row or answered as a one-way door.

Use the same shape for long, uniform material: `PRODUCT.md` feature specs go out as
one compact card per feature (outcome, actions, rules, fields, edge cases) in one
message; `FEATURES.md` invariants and proofs, `RULES.md` §11, and the
`v1/CHECKLIST.md` items all go out as sheets.

---

## 5. Draft and review in the background

The next doc's questions depend on this doc's **decisions**, not on its prose. So
once a doc's one-way doors and sheet are approved:

1. Dispatch its DRAFT, then its critic, **in the background** (`references/hosts.md`),
   with the approved answers and sheet.
2. Start the next doc's SCAN and ADVISE in the background too, and open its
   one-way doors right away.
3. When a draft and its review land, take the gate (§6) between two questions,
   not after the whole set.

Without background subagents the stages run inline and in order: the questions
still shrink, the waiting does not.

Critic findings that only need a fix are fixed before the gate. Findings that need
the user are collected into the gate message, never sent one by one.

---

## 6. Short gates

A gate shows what the user is approving, not the whole file:

```
PRODUCT.md is ready (context/PRODUCT.md, 214 lines).
- Habit tracker for solo users; streaks and a daily view
- 7 features in 3 areas; free in v1, no accounts
- 2 provisional decisions registered (target frequency, export format)
Critic: 3 issues fixed, 0 need you.
Approve, or tell me what to change. Open the file for the full text.
```

The user may read the file; the gate never makes them. In quick, the gates for all
docs are one message at the end, one block per doc.

---

## 7. What never changes, at any pace

- No invented specific: a default comes from the scan, ADVISE, the brief or a
  kit Decision Guide, and reaches a doc only through an approved row.
- Every consequential decision has its cost stated before it is recorded.
- Nothing is left open: no `TBD`, no `Open Questions` section.
- The Architecture Presentation Gate happens: the stack, tree and diagram are
  approved as a picture.
- Docs are written in dependency order, and every doc has a gate.
- The critic reviews every draft, independently.
