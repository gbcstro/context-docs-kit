# Cross-Harness Portability & Skill Evaluation Loop

## 1. Cross-Harness Portability Checklist

Before publishing or committing a skill to `.agents/skills/<name>/`:
- **Size cap:** `SKILL.md` is strictly **<= 8 KB** (Codex truncates larger `SKILL.md` files). Move deep checklists, schemas, and examples into `references/*.md`.
- **Host-neutral verbs:** Write *"track steps in a checklist"*, *"search the codebase"*, *"run the command"*, *"dispatch a read-only reviewer"* — never hardcode host-specific tool names (`TodoWrite`, `Task`, `MultiEdit`, Claude-only hook names) as load-bearing steps.
- **Reserved agent names:** Never create persona/agent files named `default`, `worker`, or `explorer`, which collide with built-in host agent names (notably Codex).
- **Principle of Lack of Surprise:** Never run destructive git commands, modify files outside the workspace, or install global dependencies (`-g`) without explicit user consent.

---

## 2. `evals/evals.json` Baseline Evaluation Loop

A skill is only worth keeping if it measurably outperforms a no-skill baseline and triggers accurately.

### `evals/evals.json` Schema
```json
{
  "skill": "<kebab-case-name>",
  "tasks": [
    {
      "id": "happy-path-1",
      "prompt": "Realistic user request that should trigger this skill",
      "shouldTrigger": true,
      "assertions": [
        "Follows the required step order",
        "Produces the expected artifact path or contract"
      ]
    },
    {
      "id": "near-miss-1",
      "prompt": "Adjacent request that mentions a keyword but belongs to another workflow",
      "shouldTrigger": false,
      "assertions": [
        "Does not activate this skill"
      ]
    }
  ]
}
```

### Verification Protocol
1. **With-skill vs. without-skill baseline:** Run the `shouldTrigger: true` prompts once without the skill and once with the skill loaded. Keep or refine instructions only where the with-skill run scores higher on the assertions.
2. **Trigger & near-miss check:** Test 3+ positive prompts and 3+ negative/near-miss prompts against the `description`. Tighten the `description` if it under-triggers on positives or false-activates on near-misses.
3. **Prune bloat:** Delete any rule in `SKILL.md` that the baseline model already obeys consistently without being told.
