# TDD, Systematic Debugging & Verification Gate

## 1. Red-Green-Refactor & The TDD Iron Law

**Iron Law:** No production code for non-trivial logic without a failing test first. If you wrote production code before the failing test, **delete the code and start over from the failing test** — do not keep it as "reference" and rationalize retrofitting a test around it.

1. **Red:** Write one focused test describing the expected behavior (or failing edge case). Run it and confirm it fails for the expected reason — not a syntax or setup error.
2. **Green:** Write the smallest amount of production code required to make the test pass.
3. **Refactor:** Remove duplication or clarify names only *after* green, keeping all tests passing.

### Testing Patterns (AAA, Isolation & Async)
- **Arrange-Act-Assert (AAA):** Keep each test clearly structured into setup, single action, and observable assertion.
- **Test isolation:** Never share mutable state across tests; use fresh temp dirs, transactions, or per-test fixtures so tests pass in any order.
- **Observable behavior over internals:** Test public contracts, empty/boundary inputs, and failure modes. Mock only external I/O you do not own (third-party HTTP, email, payments); never mock your own domain modules to fake a pass.
- **Condition-based waiting (no `sleep` flakes):** Never use arbitrary `sleep(500)` in async tests. Poll/await a concrete condition, event, or promise with a bounded timeout.
- Trivial changes (typos, comments, formatting) need no new tests, but still run existing verification.

---

## 2. Systematic 4-Phase Debugging

Never apply blind trial-and-error edits:
1. **Reproduce & Isolate:** Capture the exact failing command, input, stack trace, or browser error. Shrink to the smallest deterministic reproduction.
2. **Trace Upstream & Instrument Boundaries:** In multi-component systems (client → API → worker → DB), add targeted diagnostics at each component boundary to prove which boundary first emits wrong data instead of guessing.
3. **Hypothesize & Verify:** Form one concrete hypothesis and test it with the smallest change. If 3 consecutive hypotheses fail, stop and question the architectural assumption.
4. **Fix Once & Lock It:** Fix the root cause at the responsible layer, add a regression test proving the failure cannot return, and run the full relevant suite.

---

## 3. Verification Gate Function & Rationalization Table

Before claiming any fix, feature, or refactor is complete, run the **Gate Function**:
1. **Identify** the exact command(s) that prove the claim (tests, build, typecheck, lint).
2. **Run** them fresh *after* your final edit — never rely on earlier output.
3. **Read** the full exit code and pass/fail counts (no skipped/relaxed assertions).
4. **Report** the exact observed result, plus any checks you could not run.

| Rationalization | Reality |
|---|---|
| "The linter passed, so it compiles" | **Linter != compiler.** Run the actual typecheck/build command. |
| "The subagent reported all tests pass" | **Agent report != verified diff.** Inspect the diff and observe fresh verification output. |
| "It's a one-line change, no need to re-run tests" | One-line edits break imports, types, and edge cases constantly. Re-run. |
| "Tests passed before my last cleanup edit" | Any edit after the last run invalidates the previous pass. |
