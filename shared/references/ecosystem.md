# Built-In Core Skills & Startup Ecosystem

<!-- context-docs-kit:shared — canonical copy lives in shared/references/. Edit there, then `npm run sync`. -->

`context-docs-kit` ships **11 built-in core skills** (4 foundation-doc lifecycle skills: `bootstrapping-context-docs`, `aligning-context-docs`, `versioning-context-docs`, `upgrading-context-docs`; plus 7 engineering/design/memory super-skills: `grilling-and-planning`, `engineering-craft`, `frontend-craft`, `comms-and-prose`, `unified-memory`, `mcp-engineering`, `skill-authoring`), paired with **4 external companion skills** (`brand-guidelines`, `webapp-testing`, `doc-coauthoring`, `internal-comms`) and **6 optional startup/company ecosystem add-ons** across 5 external pillars. Together they turn `context/` from a solo developer's folder into an operating system for a full startup or company team across **Product & Growth (Unified)**, **Engineering & QA**, **Design & Brand**, **Internal Comms**, and **Social Media / Website Video Production**.

---

## 1. Built-In Core Capabilities (No External Install Required)

These capabilities are shipped directly inside `context-docs-kit` (replacing the former external `grill-me`, `obra/superpowers`, `ponytail`, `skill-creator`, `design-taste-frontend`, `frontend-design`, `impeccable`, and `@caveman-ai/cli` dependencies):

| Built-In Super-Skill | Capability |
|---|---|
| **`grilling-and-planning`** | Single-question interrogation, Socratic discovery, ADR/spec planning, git worktree/SDD execution, and interactive HTML Canvas (`npx context-docs-kit canvas`). |
| **`engineering-craft`** | Strict TDD, systematic root-cause debugging, verification-before-completion, API/DB patterns, refactoring, code review, and security boundaries. |
| **`frontend-craft`** | Anti-slop visual taste calibration, local design catalog lookup (`npx context-docs-kit design-lookup`), production component craft, modern web platform APIs, and final UI/a11y/motion audit. |
| **`comms-and-prose`** | High-signal terse communication (caveman mode), natural human-sounding prose (humanizer), and 30-day changelog compaction. |
| **`unified-memory`** | Cross-session handoffs, team pattern/decision memory with trust boundaries, shortcut debt ledger, and read-only Control Pane (`npx context-docs-kit memory`, `control-pane`). |
| **`mcp-engineering`** | Model Context Protocol server architecture, SDK v2 patterns, security boundaries, and XML evaluation harnesses. |
| **`skill-authoring`** | Authoring, testing (`evals.json`), and packaging portable Agent Skills (including Codex 8 KB limits). |

---

## 2. The Five External Ecosystem Pillars

### A. Documentation & Internal Comms
| Skill / Tool | Upstream Command | Role in `context-docs-kit` |
|---|---|---|
| **`doc-coauthoring`** | `npx skills add anthropics/skills@doc-coauthoring` | Structured collaborative co-authoring when drafting or refining `PRODUCT.md`, `ARCHITECTURE.md`, RFCs, ADRs, and technical specs with stakeholders. |
| **`internal-comms`** | `npx skills add anthropics/skills@internal-comms` | Converts `v<N>/changelog/` entries, `v<N>/CHECKLIST.md` milestone ticks, and drift reports into 3P updates (Progress, Plans, Problems), company newsletters, executive status updates, and incident reports. |

### B. Web QA Verification
| Skill / Tool | Upstream Command | Role in `context-docs-kit` |
|---|---|---|
| **`webapp-testing`** | `npx skills add anthropics/skills@webapp-testing` | Drives live Playwright browser verification of web UI surfaces. Required by `RULES.md` §2 Rule 10 and `aligning-context-docs` Step 6 to supply concrete browser evidence before ticking web acceptance criteria. |

### C. Brand Governance
| Skill / Tool | Upstream Command | Role in `context-docs-kit` |
|---|---|---|
| **`brand-guidelines`** | `npx skills add anthropics/skills@brand-guidelines` | Governs brand identity, palette consistency, typographic voice, and visual rules across `PRODUCT.md`, `DESIGN.md`, `frontend-craft`, and video/social media assets. |

### D. Marketing, SEO & Brand Discovery (Unified with Product in `PRODUCT.md`)
Because brand identity, positioning, SEO, and growth live directly on the product, **Product & Growth use the exact same skill stack** and record their decisions in `PRODUCT.md` (with visual tokens in `DESIGN.md`):

| Skill / Tool | Upstream Command | Role in `context-docs-kit` |
|---|---|---|
| **`brand-discovery`** | `npx skills add https://github.com/affaan-m/ECC --skill brand-discovery` | Extracts brand positioning, audience psychology, anti-personas, competitive differentiation, and brand voice during `PRODUCT.md` (§1–§3) and `DESIGN.md` (§1) interrogation. |
| **`marketingskills`** | `npx skills add coreyhaines31/marketingskills` | Powers `PRODUCT.md` (§5 monetization/packaging/CRO, §6 SEO, landing page & GTM touchpoints): conversion rate optimization, copywriting, technical & programmatic SEO, pricing strategy, and launch playbooks. |

### E. Video Generation, Social/Website Media & Brag Docs
| Skill / Tool | Upstream Command | Role in `context-docs-kit` |
|---|---|---|
| **`brag`** | `npx skills add https://github.com/NousResearch/hermes-agent --skill brag` | Synthesizes completed `v<N>/CHECKLIST.md` acceptance criteria and `v<N>/changelog/` logs into engineering brag documents, sprint review summaries, and social proof for launches. |
| **`writing-beats`** | `npx skills add https://github.com/mattpocock/skills --skill writing-beats` | Powers the **Beat-Sheet Gate**: scripts social media reels, website hero demos, and technical explainers into tight narrative beats before rendering. |
| **`remotion-best-practices`** | `npx skills add https://github.com/remotion-dev/skills --skill remotion-best-practices` | Builds programmatic React/Remotion launch videos, animated UI walkthroughs, and social media reels (`16:9` and `9:16`) directly from `DESIGN.md` tokens and `PRODUCT.md` specs. |
| **`hyperframes`** | `npx skills add heygen-com/hyperframes` | Produces AI-driven video presentations, HeyGen avatar explainers, and hyperframe storyboards for social media and website onboarding flows. |

---

## 3. How to Generate Video & Media for Social Media or Websites

Whenever a user asks to generate a video, reel, teaser, or animated walkthrough for **social media** (X/Twitter, LinkedIn, Reels, TikTok, Shorts, Product Hunt) or **websites** (Hero animation, feature demo, onboarding explainer), execute this **4-Step Media Pipeline**:

1. **Step 1 — Harvest `context/` Truth Automatically (Never Re-Ask Known Facts):**
   - Read `context/PRODUCT.md` for Brand Voice (`brand-discovery`), Named Incumbent Pain (§3.1), Structural Differentiation (§3.2), Core Value Loop (§3.3), and CRO/GTM hooks (`marketingskills`).
   - Read `context/DESIGN.md` for exact Brand Palette tokens (`--bg-base`, `--accent-primary`), Typography (`Display`, `Body`, `Mono`), Radii, and Motion curves (`brand-guidelines` + `frontend-craft`).
   - Read `context/PROGRESS/v<N>/CHECKLIST.md` and `v<N>/changelog/` via **`brag`** if the media highlights a shipped feature, sprint milestone, or version release.
2. **Step 2 — Present the Beat-Sheet Gate in Chat (`writing-beats`):**
   - Before writing video code or triggering renders, use **`writing-beats`** to present a concise 30–60s Beat Sheet in chat (*Beat 1: Hook / Incumbent Pain -> Beat 2: Structural Mechanism -> Beat 3: Live UI Proof -> Beat 4: Primary CTA*, with visual + audio per beat) and get user approval. Never save beat sheets inside `context/*.md`.
3. **Step 3 — Render by Target Channel:**
   - **Website Hero / Interactive Product Walkthrough:** Chain `writing-beats` -> `remotion-best-practices` + `frontend-craft` to build a React/Remotion composition (or `@remotion/player` embed) importing the repo's real `DESIGN.md` tokens and UI components.
   - **Social Media Launch / "What We Shipped" Reel (`16:9` for X/LinkedIn, `9:16` for Reels/Shorts/TikTok):** Chain `brag` -> `writing-beats` -> `remotion-best-practices` + `brand-guidelines` for kinetic typography + animated UI motion clips.
   - **AI Presenter / Storyboard Explainer:** Chain `writing-beats` -> `hyperframes` + `brand-guidelines`.
4. **Step 4 — Draft Companion Social / Web Copy (`marketingskills` + `internal-comms`):**
   - Pair the video output with the launch X thread, LinkedIn post, landing page headline, or internal 3P release note aligned to the exact same beats.

---

## 4. Installing & Keeping Everything Always Updated

External skills are **never frozen as static copies** inside `context-docs-kit`. Each one installs live from its upstream repository into the project, with the command in the tables above:

```bash
# Install one skill into this repo (.agents/skills, symlinked to each host) after user confirmation
npx skills add <source> [--skill <name>] -a <claude-code|codex|gemini-cli|antigravity>

# Keep every skill installed this way at its latest upstream version
npx skills update
```
