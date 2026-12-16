# Safe Refactoring & Connected-Code Review

## 1. Safe Refactoring Rules

- Verify existing tests pass **before** structural edits.
- Keep behavior invariant while reorganizing; avoid mixing behavioral changes and structural moves in the same step when risk is non-trivial.
- Preserve all existing error handling, boundary checks, edge-case guards, and public exports when extracting or merging helpers.
- Delete dead code, unused imports, and obsolete shims immediately instead of keeping parallel legacy paths.

---

## 2. Connected-Code Review (`ponytail-review` Discipline)

Read the **connected callers, types, and tests** — not just the diff. State the **expected-load assumption** up front (e.g., "assuming ~100 req/min, <10k rows") so findings stay grounded in reality.

### Priority Checks
1. **Correctness & Edge Cases:** Null/empty, boundaries, concurrency, and failure modes.
2. **Security & Data Safety:** Missing auth/authz, unvalidated boundaries, secret exposure, destructive migrations.
3. **Blast Radius:** All callers, types, tests, and `context/*.md` docs updated.
4. **Load & Performance:** N+1 queries, unbounded loops/lists, blocking main-thread/event-loop work, missing cleanup.
5. **Test Coverage:** Risky non-trivial logic covered by real behavior tests.
6. **Minimalism (`Lean: -N lines possible`):** Flag abstractions, wrappers, or branches that can be deleted without losing clarity or correctness, and tally the reducible line count.

### Strict Finding Rules
- **Concrete-case requirement ("no case, no finding"):** Every bug, security, or load finding must name a concrete input, sequence, or caller that breaks it. No vague "might be cleaner" or speculative warnings.
- **`shortcut:` exemption:** Do **not** flag a documented `shortcut: <limit>, <when to upgrade>` comment as a defect unless the expected load already exceeds its stated limit.

### 4-Part Plain-English Finding Format
Report each finding clearly for a busy human:
- **What this is:** `<Severity> · <file:line> · <plain-English summary>`
- **Problem:** Concrete input/scenario that fails or degrades.
- **Fix:** Exact minimal change required.
- **If we skip it:** Concrete consequence in production or maintenance.

Close the review with the load assumption and a `Lean: -N lines possible` tally (or `Lean: 0 — nothing to cut`).
