# Project-Folder Skill Preflight (Core + All Plugin-Used Skills)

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
- Host plugins and plugin caches (`superpowers:brainstorming`, `context-docs-kit@context-docs-kit`, `~/.claude/plugins/`, `~/.codex/plugins/`)
- Skills loaded from another repo or workspace

**Never** skip installation because a global or plugin copy already exists.
Leave global and plugin copies alone (do not uninstall them), and install the
missing project copy into `<repo>/.agents/skills/`. The project copy is the
point: it is committed with the repo, pinned in `skills-lock.json`, and reaches
every teammate, host, and CI run regardless of global setup.

Check silently. Do not narrate the file-existence checks.

---

## 2. Skills to Check in `<repo>/.agents/skills/`

Check **all three tiers** — every core skill and every external skill used
anywhere in this plugin or package:

### Tier 1 — Core `context-docs-kit` Skills (install first)

| Detect in `<repo>/.agents/skills/` | Used for | Project-scope install command |
|---|---|---|
| `bootstrapping-context-docs` | bootstrapping `context/` docs + wireframe loop | `npx skills add gbcstro/context-docs-kit` |
| `aligning-context-docs` | fixing drift & in-version changes | *(same command — installs all 4 core skills)* |
| `versioning-context-docs` | closing a version & opening the next | *(same command)* |
| `upgrading-context-docs` | upgrading an existing project's kit template | *(same command)* |

### Tier 2 — Bootstrap Interrogation, Brainstorming & Wireframe Skills (required before the first question)

| Detect in `<repo>/.agents/skills/` | Used for | Project-scope install command |
|---|---|---|
| `grill-me` | Stage 2 single-question decision-tree interrogation (`RULES.md` §2.1 auto-invoke) | `npx skills add https://github.com/mattpocock/skills --skill grill-me` |
| `using-superpowers` **AND** `brainstorming` *(both must exist; also brings `systematic-debugging`, `test-driven-development`, `verification-before-completion`, `writing-plans`)* | Bootstrap Socratic discovery, interactive HTML wireframe Visual Companion, planning, TDD, debugging | `npx skills add obra/superpowers` |

### Tier 3 — All Other Companion & Plugin-Used Ecosystem Skills

| Detect in `<repo>/.agents/skills/` | Used for | Project-scope install command |
|---|---|---|
| `ponytail` *(+ `ponytail-review`, `ponytail-audit`)* | writing and reviewing code (`RULES.md` §2.1) | `npx skills add DietrichGebert/ponytail` |
| `impeccable` | UI layer 4 craft audit (`DESIGN.md`, `RULES.md` §2.1) | `npx impeccable install --providers=<claude\|codex\|gemini\|antigravity> --scope=project` |
| `design-taste-frontend` | UI layer 2 anti-slop calibration (`DESIGN.md`, `RULES.md` §2.1) | `npx skills add Leonxlnx/taste-skill --skill design-taste-frontend` |
| `frontend-design` | UI layer 3 component implementation (`DESIGN.md`, `RULES.md` §2.1) | `npx skills add anthropics/skills --skill frontend-design` |
| `brand-guidelines` | UI layer 1 brand governance (`PRODUCT.md`, `DESIGN.md`, `RULES.md` §2.1) | `npx skills add anthropics/skills --skill brand-guidelines` |
| `webapp-testing` | live Playwright browser evidence (`RULES.md` §2.1, §2.3 Rule 10) | `npx skills add anthropics/skills --skill webapp-testing` |
| `doc-coauthoring` | Stage 3 drafting, specs, ADRs (`RULES.md` §2.1) | `npx skills add anthropics/skills --skill doc-coauthoring` |
| `internal-comms` | release notes, 3P status updates (`RULES.md` §2.1) | `npx skills add anthropics/skills --skill internal-comms` |
| `skill-creator` | packaging repeatable workflows (`RULES.md` §2.1) | `npx skills add anthropics/skills --skill skill-creator` |
| `caveman` | §2.2 output style | `npx skills add JuliusBrussee/caveman --skill caveman` |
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

## 3. Install Missing Skills Automatically — Project Scope Only

If every skill in Tiers 1–3 already exists in `<repo>/.agents/skills/`, say
nothing and continue.

Otherwise install every missing skill **now, in Tier order (Tier 1 → Tier 2 → Tier 3)**,
into the project folder, without asking. Run each command **from the repo root**,
separately:

```bash
npx skills add <source> [--skill <name>] -a <agent> -y
```

- **Project scope, ALWAYS.** **NEVER pass `-g` or `--global` or `--scope=global`.**
  The skills CLI writes the one real copy to `<repo>/.agents/skills/<name>/` and
  records it in `<repo>/skills-lock.json`.
- **Symlink, never copy.** Never pass `--copy`. Hosts that read another project
  directory (`.claude/skills/`, `.gemini/skills/`) get a symlink to
  `<repo>/.agents/skills/`, so one update reaches every host.
- **`-a <agent>`:** `claude-code`, `codex`, `gemini-cli`, or `antigravity`
  (resolved in `references/hosts.md`).
- **`impeccable`** uses its own installer — **always project scope**:
  `npx impeccable install --providers=<claude|codex|gemini|antigravity> --scope=project`.

Then send **one** short status line: what was installed into `.agents/skills/`,
and any command that failed with its error. A failed non-core companion degrades
the pass; it does not block it. If `grill-me` or `brainstorming` failed to
install (for example, offline environment), say so explicitly and fall back to
the inline rules in `SKILL.md` and `references/wireframe-loop.md`.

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
  1. `<repo>/.agents/skills/grill-me/SKILL.md`
  2. `<repo>/.agents/skills/brainstorming/SKILL.md`
  3. `<repo>/.agents/skills/brainstorming/visual-companion.md` *(if present — used for the live HTML wireframe loop)*
- **Commit `.agents/skills/` and `skills-lock.json`** with the docs, unless the
  repo ignores them. A teammate restores them with
  `npx skills experimental_install`.
- **Check again at the end of the pass**, before the closing summary. Install
  anything still missing in `<repo>/.agents/skills/` the same way. A bootstrap,
  align, version, or upgrade run never ends with a core or plugin-used skill
  absent from `<repo>/.agents/skills/` without saying why.

The companions stay listed in `RULES.md` §2.1 either way. That table tells the
next assistant which skill to reach for in `.agents/skills/`.
