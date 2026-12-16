# Git Worktrees & Subagent-Driven Execution

## 1. Git Worktree Safety Protocol

Use an isolated worktree when a feature touches >3 modules, runs in parallel with another stream, or needs a clean rollback baseline.

### Step 0 — Isolation & Submodule Check
1. Check if you are **already inside an isolated worktree** (`git rev-parse --git-dir` vs `--git-common-dir`). Never nest a worktree inside a worktree.
2. Check `.gitmodules`: if submodules exist, note that `git worktree add` requires `git submodule update --init --recursive` inside the new worktree.
3. **Prefer native worktree tools** when the host provides one (e.g., workspace branch/worktree mode) before falling back to manual `git worktree add`.

### Creating & Verifying the Worktree
1. Record `START_HEAD=$(git rev-parse HEAD)` before branching.
2. If placing the worktree inside the repo (`.worktrees/<feature>`), **verify `.worktrees/` is listed in `.gitignore` first** (`git check-ignore -q .worktrees`) so it is never committed. Prefer sibling directories (`../<repo>-<feature>`) when possible:
   ```bash
   git worktree add ../<repo>-<feature> -b feat/<feature> "$START_HEAD"
   ```
3. Verify ancestry (`git merge-base --is-ancestor "$START_HEAD" HEAD`) and run the baseline test suite *before* making edits.
4. Clean up (`git worktree remove <path>`) after merging.

---

## 2. Subagent-Driven Development (SDD) Ledger

Track multi-step execution in `context/PROGRESS/v<N>/sdd/<plan-basename>.md`:

| Step | Owner / Agent | Spec Review | Quality Review | Status | Evidence (`test` / `lint` / file:line) |
|---|---|---|---|---|---|
| Step 1 | `test-engineer` + main | pass | pass | done | `npm test` (56 passed) |

### Briefing Rules for Dispatched Subagents
1. Pass exact file paths, `Global Constraints`, task `Interfaces: Consumes / Produces`, `context/*.md` rules, and relevant `context/MEMORY/` patterns.
2. Specify write boundaries clearly (read-only reviewers never edit files).
3. Require fresh post-edit verification output before marking any step complete.

### Two-Stage Per-Task Review (Mandatory After Each Task)
Do not wait until the end of the branch to review:
1. **Stage 1 — Spec Compliance Review:** Verify the diff satisfies the exact `Spec`, `Global Constraints`, and `Interfaces` — nothing missing and no speculative scope added.
2. **Stage 2 — Code Quality Review:** Only after Stage 1 passes, run `code-reviewer` (and `security-auditor` on auth/trust boundaries) against connected callers, error handling, tests, and minimalism.

### Rulings, Not Stalls
Do not halt execution for minor, easily reversible ambiguities (e.g., internal helper name, default log message). Record an explicit ruling in the SDD ledger and keep moving:
```text
Ruling: <decision> — <why> — <cost if wrong>
```
Stop and ask the user only when a decision changes an external contract, security posture, schema, or `Global Constraints`.
