# Project-Folder Skill Preflight (Core + External Companions)

<!-- context-docs-kit:shared — canonical copy lives in shared/references/. Edit there, then `npm run sync`. -->

Run this preflight **before everything else** — before the first question, before
scanning the repo, and before drafting anything — and check again before the
closing summary.

`npx skills add gbcstro/context-docs-kit` copies `SKILL.md` folders and nothing
else: no dependency resolution, no install hooks. Even when the kit or a
companion is already installed globally or via a host plugin, **this project
must carry its own project-local copies inside `<repo>/.agents/skills/`**.

---

## 1. Strict Project-Folder-Only Rule (Never Global)

A skill is **present** **ONLY** if:

```
<repo>/.agents/skills/<name>/SKILL.md
```

exists inside the current project folder.

**Anything outside `<repo>/.agents/skills/` is MISSING**, including:
- Global / user-home skill stores (`~/.agents/skills/`, `~/.claude/skills/`, `~/.gemini/skills/`, `~/.gemini/config/skills/`, `~/.codex/`)
- Host plugins and plugin caches (`context-docs-kit@context-docs-kit`, `~/.claude/plugins/`, `~/.codex/plugins/`)
- Skills loaded from another repo or workspace

**Never** skip installation because a global or plugin copy already exists.
Leave global and plugin copies alone (do not uninstall them), and install the
missing project copy into `<repo>/.agents/skills/`. The project copy is the
point: it is committed with the repo, pinned in `skills-lock.json`, and reaches
every teammate, host, and CI run regardless of global setup.

Report any missing skills clearly before installing anything.

---

## 2. Skills to Check in `<repo>/.agents/skills/`

Check **all three tiers** — all 11 built-in core skills, the 4 external companions
routed by `RULES.md` §2.1, and optional ecosystem skills used by the project:

### Tier 1 — Core `context-docs-kit` Skills (11 built-in; install first)

| Detect in `<repo>/.agents/skills/` | Used for | Project-scope install command |
|---|---|---|
| `bootstrapping-context-docs` | bootstrapping `context/` docs + interactive Canvas wireframe loop | `npx skills add gbcstro/context-docs-kit` |
| `aligning-context-docs` | fixing drift & in-version changes | *(same command — installs all 11 core skills)* |
| `versioning-context-docs` | closing a version & opening the next | *(same command)* |
| `upgrading-context-docs` | upgrading an existing project's kit template | *(same command)* |
| `grilling-and-planning` | Stage 2 single-question decision-tree interrogation, Canvas review, plans, ADRs, worktree SDD | *(same command)* |
| `engineering-craft` | lean implementation, TDD, debugging, security, DB/API design, code review | *(same command)* |
| `frontend-craft` | design-lookup, taste calibration, modern web platform, UI audit | *(same command)* |
| `comms-and-prose` | terse chat output (`caveman`) + humanizing committed docs/prose | *(same command)* |
| `unified-memory` | team memory (`context/MEMORY/`), session handoffs, `shortcut:` ledger, Control Pane | *(same command)* |
| `mcp-engineering` | building, securing, and evaluating MCP servers | *(same command)* |
| `skill-authoring` | creating, evaluating, and packaging repeatable repo skills | *(same command)* |

### Tier 2 — External Companion Skills Routed by `RULES.md` §2.1 (4 skills)

| Detect in `<repo>/.agents/skills/` | Used for | Project-scope install command |
|---|---|---|
| `brand-guidelines` | UI brand governance (`PRODUCT.md`, `DESIGN.md`, `RULES.md` §2.1) | `npx skills add anthropics/skills --skill brand-guidelines` |
| `webapp-testing` | live Playwright browser evidence (`RULES.md` §2.1, §2.3 Rule 10) | `npx skills add anthropics/skills --skill webapp-testing` |
| `doc-coauthoring` | Stage 3 collaborative drafting, specs, RFCs, ADRs (`RULES.md` §2.1) | `npx skills add anthropics/skills --skill doc-coauthoring` |
| `internal-comms` | release notes, 3P status updates (`RULES.md` §2.1) | `npx skills add anthropics/skills --skill internal-comms` |

### Tier 3 — Optional Startup / Company Ecosystem Add-Ons (install when the project uses them)

| Detect in `<repo>/.agents/skills/` | Used for | Project-scope install command |
|---|---|---|
| `brand-discovery` | brand positioning & voice (`PRODUCT.md`, `DESIGN.md`) | `npx skills add https://github.com/affaan-m/ECC --skill brand-discovery` |
| `marketingskills` | CRO, SEO, pricing, GTM copy (`PRODUCT.md`, `RULES.md` §2.3 Rule 6) | `npx skills add coreyhaines31/marketingskills` |
| `writing-beats` | Beat-Sheet Gate for videos (`PRODUCT.md`, `RULES.md` §2.3 Rule 6) | `npx skills add https://github.com/mattpocock/skills --skill writing-beats` |
| `remotion-best-practices` | programmatic React/Remotion videos (`RULES.md` §2.3 Rule 6) | `npx skills add https://github.com/remotion-dev/skills --skill remotion-best-practices` |
| `hyperframes` | AI presenter/storyboard videos (`RULES.md` §2.3 Rule 6) | `npx skills add heygen-com/hyperframes` |
| `brag` | sprint brag docs & shipped proof (`RULES.md` §2.3 Rules 6 & 11) | `npx skills add https://github.com/NousResearch/hermes-agent --skill brag` |

**Catch-all rule:** If any skill is referenced or used anywhere by this plugin
or package (in a doc pass, `RULES.md`, `AGENTS.md`, or `references/ecosystem.md`),
verify `<repo>/.agents/skills/<name>/SKILL.md` exists in the project folder
before relying on it — never assume a global install covers it.

---

## 3. Install Missing Skills — Project Scope Only (Ask First)

If every skill in Tiers 1–2 already exists in `<repo>/.agents/skills/`, say
nothing and continue (offer Tier 3 skills when the project uses marketing/video
workflows or on request).

Otherwise, **list the missing Tier 1–2 skills and their exact upstream sources/commands, and ask the user for confirmation before installing any of them** — especially third-party repositories in Tiers 2 and 3. Never install external repositories silently or automatically.

After the user approves, run each approved command **from the repo root**, separately:

```bash
npx skills add <source> [--skill <name>] -a <agent>
```

- **Confirm every third-party source.** Only run commands the user approved (do not pass `-y` to bypass confirmation prompts unless the user explicitly asked for non-interactive install).

- **Project scope, ALWAYS.** **NEVER pass `-g` or `--global` or `--scope=global`.**
  The skills CLI writes the one real copy to `<repo>/.agents/skills/<name>/` and
  records it in `<repo>/skills-lock.json`.
- **Symlink, never copy.** Never pass `--copy`. Hosts that read another project
  directory (`.claude/skills/`, `.gemini/skills/`) get a symlink to
  `<repo>/.agents/skills/`, so one update reaches every host.
- **`-a <agent>`:** `claude-code`, `codex`, `gemini-cli`, or `antigravity`
  (resolved in `references/hosts.md`).

Then send **one** short status line: what was installed into `.agents/skills/`,
and any command that failed with its error. A failed external companion degrades
the pass; it does not block it.

---

## 4. After the Install (Mid-Session Load & Final Verification)

- **Verify** each installed skill at `<repo>/.agents/skills/<name>/SKILL.md`
  (and for Claude Code or Gemini CLI, confirm `.claude/skills/<name>` or
  `.gemini/skills/<name>` exists in the project folder). On Windows without
  symlink permission the CLI may copy instead; that still works — say so in the
  status line.
- **Load bootstrap-critical skills immediately.** A skill installed mid-session
  is not registered in the host's startup catalog until restart. For the rest of
  this session, **read the project-local files directly from disk** before
  asking the first question:
  1. `<repo>/.agents/skills/grilling-and-planning/SKILL.md`
  2. `<repo>/.agents/skills/bootstrapping-context-docs/references/wireframe-loop.md`
- **Commit `.agents/skills/` and `skills-lock.json`** with the docs, unless the
  repo ignores them. A teammate restores them with
  `npx skills experimental_install`.
- **Check again at the end of the pass**, before the closing summary. Report any
  still-missing core or Tier 2 companion skill in `<repo>/.agents/skills/` and
  offer the project-scope install command. A bootstrap, align, version, or upgrade
  run should never finish with a missing dependency left unmentioned.

The companions stay listed in `RULES.md` §2.1 either way. That table tells the
next assistant which skill to reach for in `.agents/skills/`.
