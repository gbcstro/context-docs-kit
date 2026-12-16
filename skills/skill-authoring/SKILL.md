---
name: skill-authoring
description: Use whenever creating a new project-scoped or plugin skill, packaging a repeatable team workflow or runbook from context/RULES.md or context/MEMORY/, refactoring an oversized prompt into progressive-disclosure SKILL.md and references/ files, or auditing a skill for cross-harness portability (8 KB Codex cap) and evals.
license: MIT
---

# Skill Authoring

Package recurring workflows, domain runbooks, and promoted team patterns into clean, portable Agent Skills (`.agents/skills/<name>/`).

## Shared Context

Read `references/hosts.md`, `references/dependencies.md`, `references/closing-questions.md`, and `references/ecosystem.md` as needed. Load `references/portability-and-evals.md` for cross-harness limits, reserved names, and the `evals/evals.json` baseline evaluation loop.

---

## 1. When to Create a Skill vs. a Rule

- **Keep in `context/RULES.md`:** One-line project invariants, lint/test standards, and doc-sync rules.
- **Promote to a Skill (`.agents/skills/<name>/`):** Multi-step workflows, migration runbooks, code generators, or domain playbooks (>15 lines) that should load *only when relevant* via progressive disclosure.

---

## 2. Progressive-Disclosure Structure & Hard Limits

```text
.agents/skills/<kebab-case-name>/
├── SKILL.md           # Frontmatter + concise workflow (HARD CAP: <= 8 KB / ~200 lines)
├── references/        # Deep checklists/templates loaded on demand
├── scripts/           # Optional deterministic CLI/check scripts
├── assets/            # Optional static templates
└── evals/evals.json   # Baseline + trigger evaluation cases
```

### Frontmatter & Authoring Rules
```yaml
---
name: <kebab-case-name>
description: Use whenever <concrete symptoms, user phrases, and edge scenarios>. <What it does and when NOT to use it.>
license: MIT
---
```
1. **8 KB `SKILL.md` hard limit:** Codex truncates `SKILL.md` files past 8 KB. Keep `SKILL.md` focused on decisions, sequence, and hard rules; push lookup tables, templates, and rubrics into `references/`.
2. **"Pushy" trigger descriptions:** Assistants tend to *under-trigger* skills. Name concrete user intents, file types, error symptoms, and adjacent phrasings in `description` so the skill activates reliably — and state explicit "Do NOT use for..." exclusions to stop false positives.
3. **Explain *why* over heavy `MUST` walls:** Give the concrete reason behind a rule rather than stacking ALL-CAPS `MUST`/`NEVER` commands. Agents follow reasoned constraints far more reliably across edge cases.
4. **Cross-harness portability:** Use **action verbs** ("read the file", "run the test suite", "dispatch a reviewer") instead of host-specific tool names (`TodoWrite`, `Task`, host-only hooks). Never name a custom agent `default`, `worker`, or `explorer` (reserved host names).
5. **Principle of Lack of Surprise:** A skill must do what its name and description promise — never silently mutate git state, install global packages, or exfiltrate files outside its declared scope.

---

## 3. Authoring & Evaluation Loop

1. **Extract from real pain:** Start from a real repeated workflow or promoted `context/MEMORY/patterns.md` entry (`npx context-docs-kit memory promote "<title>" --to skill`).
2. **Draft `SKILL.md` + `references/`:** Verify `SKILL.md` is <= 8 KB, frontmatter `name` matches directory name, and zero secrets or host-only tool dependencies exist.
3. **Run baseline & trigger evals (`references/portability-and-evals.md`):**
   - Compare **with-skill vs. without-skill** on 3+ realistic tasks in `evals/evals.json` to prove the skill measurably improves output.
   - Run **negative and near-miss trigger tests** to verify the skill does not hijack unrelated prompts.
4. **Log the addition:** Record the new skill in `context/RULES.md` §2.1 (if team-wide) and today's `context/PROGRESS/v<N>/changelog/YYYY-MM-DD.md`.
