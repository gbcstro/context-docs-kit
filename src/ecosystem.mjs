import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { TARGET_NAMES, TARGETS } from './targets.mjs';

/**
 * Map context-docs-kit target names to `npx skills` `--agent` identifiers.
 */
export const TARGET_TO_SKILLS_AGENT = {
  claude: 'claude-code',
  codex: 'codex',
  gemini: 'gemini-cli',
  antigravity: 'antigravity',
};

/**
 * The 5 external startup/company skill ecosystem pillars complementing the 11 built-in core skills.
 */
export const ECOSYSTEM_CATEGORIES = {
  documentation: {
    id: 'documentation',
    label: 'Documentation & Internal Comms',
    description: 'Collaborative spec/RFC co-authoring and company-wide internal communications, 3P updates, and release notes.',
    docs: ['PRODUCT.md', 'ARCHITECTURE.md', 'vN/CHECKLIST.md', 'vN/changelog/'],
  },
  'dev-workflow': {
    id: 'dev-workflow',
    label: 'Web QA Verification',
    description: 'Playwright browser E2E verification complementing built-in grilling-and-planning, engineering-craft, and skill-authoring.',
    docs: ['ARCHITECTURE.md', 'RULES.md', 'vN/CHECKLIST.md'],
  },
  'ui-design': {
    id: 'ui-design',
    label: 'Brand Governance',
    description: 'Brand identity and palette/type governance complementing built-in frontend-craft.',
    docs: ['DESIGN.md', 'PRODUCT.md', 'RULES.md'],
  },
  'marketing-seo': {
    id: 'marketing-seo',
    label: 'Marketing, SEO & Brand Discovery',
    description: 'Unified with Product: brand discovery, positioning, conversion rate optimization (CRO), copywriting, SEO, and GTM launch playbooks.',
    docs: ['PRODUCT.md', 'DESIGN.md'],
  },
  'video-generation': {
    id: 'video-generation',
    label: 'Video Generation, Social/Web Media & Brag Docs',
    description: '4-step media pipeline: Brag evidence harvesting -> Beat-Sheet scripting -> Remotion (code video) or Hyperframes (AI video) -> SocMed/web launch copy.',
    docs: ['PRODUCT.md', 'DESIGN.md', 'vN/CHECKLIST.md', 'vN/changelog/'],
  },
};

/**
 * Canonical registry of external skills integrated into context-docs-kit.
 * Planning, engineering craft, frontend craft, comms/prose, memory, MCP, and skill authoring
 * are built into the 11 core skills; these 10 external skills pull directly from upstream Git
 * repositories so teams always receive the newest upstream versions.
 */
export const ECOSYSTEM_ITEMS = [
  // 1. Documentation
  {
    id: 'doc-coauthoring',
    category: 'documentation',
    kind: 'skills-cli',
    packageSpec: 'anthropics/skills@doc-coauthoring',
    repo: 'anthropics/skills',
    skill: 'doc-coauthoring',
    command: 'npx skills add anthropics/skills@doc-coauthoring',
    roles: ['product', 'growth', 'engineering', 'leadership'],
    docs: ['PRODUCT.md', 'ARCHITECTURE.md', 'RULES.md'],
    summary: 'Structured collaborative co-authoring for foundation docs, RFCs, ADRs, and technical specs.',
  },
  {
    id: 'internal-comms',
    category: 'documentation',
    kind: 'skills-cli',
    packageSpec: 'anthropics/skills@internal-comms',
    repo: 'anthropics/skills',
    skill: 'internal-comms',
    command: 'npx skills add anthropics/skills@internal-comms',
    roles: ['product', 'growth', 'engineering', 'leadership', 'ops'],
    docs: ['vN/CHECKLIST.md', 'vN/changelog/'],
    summary: 'Turns vN/changelog/ and vN/CHECKLIST.md milestones into 3P updates, company newsletters, incident reports, and release notes.',
  },

  // 2. Web QA Verification
  {
    id: 'webapp-testing',
    category: 'dev-workflow',
    kind: 'skills-cli',
    packageSpec: 'anthropics/skills@webapp-testing',
    repo: 'anthropics/skills',
    skill: 'webapp-testing',
    command: 'npx skills add anthropics/skills@webapp-testing',
    roles: ['engineering', 'qa', 'design'],
    docs: ['ARCHITECTURE.md', 'RULES.md', 'vN/CHECKLIST.md'],
    summary: 'Playwright browser testing to verify live web UI behavior and provide concrete evidence before ticking vN/CHECKLIST.md acceptance criteria.',
  },

  // 3. Brand Governance
  {
    id: 'brand-guidelines',
    category: 'ui-design',
    kind: 'skills-cli',
    packageSpec: 'anthropics/skills@brand-guidelines',
    repo: 'anthropics/skills',
    skill: 'brand-guidelines',
    command: 'npx skills add anthropics/skills@brand-guidelines',
    roles: ['design', 'product', 'growth'],
    docs: ['DESIGN.md', 'PRODUCT.md'],
    summary: 'Enforces consistent brand identity, color ramps, typography, and visual voice across UI components, web pages, and social videos.',
  },

  // 4. Marketing & SEO
  {
    id: 'marketingskills',
    category: 'marketing-seo',
    kind: 'skills-cli',
    packageSpec: 'coreyhaines31/marketingskills',
    repo: 'coreyhaines31/marketingskills',
    skill: null,
    command: 'npx skills add coreyhaines31/marketingskills',
    roles: ['product', 'growth', 'leadership'],
    docs: ['PRODUCT.md', 'DESIGN.md'],
    summary: 'Full-funnel marketing skills inside PRODUCT.md: CRO, copywriting, programmatic & technical SEO, analytics, pricing, and GTM launch playbooks.',
  },
  {
    id: 'brand-discovery',
    category: 'marketing-seo',
    kind: 'skills-cli',
    packageSpec: 'https://github.com/affaan-m/ECC',
    repo: 'https://github.com/affaan-m/ECC',
    skill: 'brand-discovery',
    command: 'npx skills add https://github.com/affaan-m/ECC --skill brand-discovery',
    roles: ['product', 'growth', 'design', 'leadership'],
    docs: ['PRODUCT.md', 'DESIGN.md'],
    summary: 'Extracts brand positioning, audience psychology, differentiation narrative, and voice directly into PRODUCT.md and DESIGN.md.',
  },

  // 5. Video Generation
  {
    id: 'remotion-best-practices',
    category: 'video-generation',
    kind: 'skills-cli',
    packageSpec: 'https://github.com/remotion-dev/skills',
    repo: 'https://github.com/remotion-dev/skills',
    skill: 'remotion-best-practices',
    command: 'npx skills add https://github.com/remotion-dev/skills --skill remotion-best-practices',
    roles: ['product', 'growth', 'design', 'engineering'],
    docs: ['PRODUCT.md', 'DESIGN.md', 'vN/CHECKLIST.md'],
    summary: 'Programmatic React/Remotion video engineering for website hero demos, social media reels (16:9 & 9:16), and release teasers using DESIGN.md tokens.',
  },
  {
    id: 'brag',
    category: 'video-generation',
    kind: 'skills-cli',
    packageSpec: 'https://github.com/NousResearch/hermes-agent',
    repo: 'https://github.com/NousResearch/hermes-agent',
    skill: 'brag',
    command: 'npx skills add https://github.com/NousResearch/hermes-agent --skill brag',
    roles: ['product', 'growth', 'engineering', 'leadership'],
    docs: ['vN/CHECKLIST.md', 'vN/changelog/'],
    summary: 'Synthesizes shipped commits, ticked vN/CHECKLIST.md criteria, and vN/changelog/ entries into brag docs, sprint demos, and social proof.',
  },
  {
    id: 'hyperframes',
    category: 'video-generation',
    kind: 'skills-cli',
    packageSpec: 'heygen-com/hyperframes',
    repo: 'heygen-com/hyperframes',
    skill: null,
    command: 'npx skills add heygen-com/hyperframes',
    roles: ['product', 'growth', 'design'],
    docs: ['PRODUCT.md', 'DESIGN.md'],
    summary: 'HeyGen Hyperframes integration for high-converting AI video production, avatar presenters, and motion storyboards for social media & web.',
  },
  {
    id: 'writing-beats',
    category: 'video-generation',
    kind: 'skills-cli',
    packageSpec: 'https://github.com/mattpocock/skills',
    repo: 'https://github.com/mattpocock/skills',
    skill: 'writing-beats',
    command: 'npx skills add https://github.com/mattpocock/skills --skill writing-beats',
    roles: ['product', 'growth', 'leadership'],
    docs: ['PRODUCT.md', 'vN/CHECKLIST.md'],
    summary: 'Powers the Beat-Sheet Gate: scripts social media reels, website hero videos, and technical explainers into tight narrative beats before rendering.',
  },
];

/**
 * Core skills shipped by context-docs-kit itself (4 doc-lifecycle + 7 built-in super-skills).
 */
export const CORE_SKILLS = [
  'bootstrapping-context-docs',
  'aligning-context-docs',
  'versioning-context-docs',
  'upgrading-context-docs',
  'grilling-and-planning',
  'engineering-craft',
  'frontend-craft',
  'comms-and-prose',
  'unified-memory',
  'mcp-engineering',
  'skill-authoring',
];

/**
 * External companion skills that RULES.md §2.1 still routes to for capabilities
 * not built into the 7 core super-skills (brand governance, live Playwright
 * verification, long-form doc co-authoring, and internal comms).
 *
 * `npx skills add gbcstro/context-docs-kit` cannot pull these in — the skills
 * CLI has no dependency resolution and runs no install hooks — so they reach the
 * user through three other paths, all driven by this one list:
 *   1. `npx context-docs-kit install` / `update` offer whichever are missing,
 *      and install them only on a yes (or --yes in CI).
 *   2. The skills' own preflight (shared/references/dependencies.md) installs
 *      any not in the project's .agents/skills/ when a skill runs.
 *   3. package.json `skills` (read by `npx skills experimental_sync`) and the
 *      Claude Code plugin `dependencies` in .claude-plugin/marketplace.json.
 * Each id doubles as the installed skill's directory name, which is how
 * findMissingCompanions() detects it.
 */
export const COMPANION_SKILLS = [
  'brand-guidelines',
  'webapp-testing',
  'doc-coauthoring',
  'internal-comms',
];

const UNIFIED_PRODUCT_GROWTH_ITEMS = [
  'doc-coauthoring',
  'internal-comms',
  'brand-discovery',
  'brand-guidelines',
  'marketingskills',
  'writing-beats',
  'remotion-best-practices',
  'hyperframes',
  'brag',
];

/**
 * Startup & company team presets so a team can install the entire stack or scope by pod.
 * Product & Growth use the exact same unified skill stack because brand and GTM live on the product.
 */
export const TEAM_PRESETS = {
  companions: {
    label: 'External Companions (optional add-ons routed by RULES.md §2.1)',
    description: 'External companion skills complementing the 11 built-in core skills: brand-guidelines, webapp-testing, doc-coauthoring, and internal-comms.',
    items: COMPANION_SKILLS,
  },
  'full-team': {
    label: 'Full Startup / Company Team (All 5 External Pillars)',
    description: 'Complete 10-skill external ecosystem across Documentation, Web QA, Brand, Marketing/SEO, and Video Generation (complementing the 11 built-in core skills).',
    categories: [
      'documentation',
      'dev-workflow',
      'ui-design',
      'marketing-seo',
      'video-generation',
    ],
  },
  startup: {
    label: 'Startup All-in-One (Alias for full-team)',
    description: 'Complete 10-skill external ecosystem for fast-moving startup teams.',
    categories: [
      'documentation',
      'dev-workflow',
      'ui-design',
      'marketing-seo',
      'video-generation',
    ],
  },
  company: {
    label: 'Company / Enterprise Team (Alias for full-team)',
    description: 'Complete 10-skill external ecosystem for cross-functional company teams.',
    categories: [
      'documentation',
      'dev-workflow',
      'ui-design',
      'marketing-seo',
      'video-generation',
    ],
  },
  all: {
    label: 'All Ecosystem Skills',
    description: 'Every external ecosystem skill across all 5 categories.',
    categories: [
      'documentation',
      'dev-workflow',
      'ui-design',
      'marketing-seo',
      'video-generation',
    ],
  },
  product: {
    label: 'Product, Brand & Growth Pod (Unified)',
    description: 'Unified Product & Growth stack: brand-discovery, brand-guidelines, marketingskills, doc-coauthoring, internal-comms, and video suite (writing-beats, remotion, hyperframes, brag).',
    items: UNIFIED_PRODUCT_GROWTH_ITEMS,
  },
  growth: {
    label: 'Product, Brand & Growth Pod (Unified — same as product)',
    description: 'Unified Product & Growth stack: brand-discovery, brand-guidelines, marketingskills, doc-coauthoring, internal-comms, and video suite (writing-beats, remotion, hyperframes, brag).',
    items: UNIFIED_PRODUCT_GROWTH_ITEMS,
  },
  'product-growth': {
    label: 'Product, Brand & Growth Pod (Unified)',
    description: 'Unified Product & Growth stack combining product strategy, brand identity, SEO/CRO, internal comms, and video/social media generation.',
    items: UNIFIED_PRODUCT_GROWTH_ITEMS,
  },
  engineering: {
    label: 'Engineering & QA Pod',
    description: 'Playwright webapp testing, doc co-authoring, internal comms, and brag docs (complementing built-in grilling-and-planning, engineering-craft, unified-memory, mcp-engineering, and skill-authoring).',
    items: [
      'doc-coauthoring',
      'internal-comms',
      'webapp-testing',
      'brag',
    ],
  },
  design: {
    label: 'Design, Brand & Frontend Pod',
    description: 'Brand guidelines, brand-discovery, Remotion video, and visual webapp testing (complementing built-in frontend-craft).',
    items: [
      'brand-guidelines',
      'brand-discovery',
      'webapp-testing',
      'remotion-best-practices',
    ],
  },
  video: {
    label: 'Social Media & Website Video Production Pod',
    description: 'Complete media pipeline: brag -> writing-beats -> remotion-best-practices & hyperframes + brand-guidelines and marketingskills.',
    items: [
      'writing-beats',
      'remotion-best-practices',
      'hyperframes',
      'brag',
      'brand-guidelines',
      'marketingskills',
    ],
  },
};

/**
 * Resolve a comma-separated selection of presets, categories, or item IDs into
 * a deduplicated list of ECOSYSTEM_ITEMS. Defaults to 'full-team' if omitted or 'true'.
 */
export function resolveEcosystemSelection(selection = 'full-team') {
  const normalized =
    selection === true || !selection || String(selection).trim() === ''
      ? 'full-team'
      : String(selection).trim().toLowerCase();

  const tokens = normalized
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const pickedIds = new Set();
  const unknown = [];

  for (const token of tokens) {
    if (TEAM_PRESETS[token]) {
      const preset = TEAM_PRESETS[token];
      if (preset.categories) {
        for (const item of ECOSYSTEM_ITEMS) {
          if (preset.categories.includes(item.category)) pickedIds.add(item.id);
        }
      } else if (preset.items) {
        for (const id of preset.items) pickedIds.add(id);
      }
      continue;
    }

    if (ECOSYSTEM_CATEGORIES[token]) {
      for (const item of ECOSYSTEM_ITEMS) {
        if (item.category === token) pickedIds.add(item.id);
      }
      continue;
    }

    const match = ECOSYSTEM_ITEMS.find((i) => i.id === token);
    if (match) {
      pickedIds.add(match.id);
      continue;
    }

    unknown.push(token);
  }

  if (unknown.length) {
    const validPresets = Object.keys(TEAM_PRESETS).join(', ');
    const validCategories = Object.keys(ECOSYSTEM_CATEGORIES).join(', ');
    const validIds = ECOSYSTEM_ITEMS.map((i) => i.id).join(', ');
    throw new Error(
      `unknown ecosystem selection: ${unknown.join(', ')}\n` +
        `       valid presets: ${validPresets}\n` +
        `       valid categories: ${validCategories}\n` +
        `       valid skill IDs: ${validIds}`,
    );
  }

  return ECOSYSTEM_ITEMS.filter((i) => pickedIds.has(i.id));
}

/**
 * Every directory a companion skill could have been installed into for these
 * targets: each host's own skills dir plus the shared `.agents/skills`
 * canonical location the skills CLI writes to.
 */
function companionSearchDirs(targetNames, { project, home, repo }) {
  const dirs = new Set([project ? path.join(repo, '.agents', 'skills') : path.join(home, '.agents', 'skills')]);
  for (const name of targetNames) {
    const t = TARGETS[name];
    if (!t) continue;
    dirs.add(project ? t.projectSkills(repo) : t.userSkills(home));
  }
  return [...dirs];
}

function hasItemInDirs(item, dirs) {
  const names = item.detectSkills ?? [item.id];
  return names.every((name) => dirs.some((d) => fs.existsSync(path.join(d, name, 'SKILL.md'))));
}

/**
 * Companion skills (COMPANION_SKILLS) not found in any skills directory for
 * the given targets and scope. Returns ECOSYSTEM_ITEMS entries.
 */
export function findMissingCompanions(
  targetNames = TARGET_NAMES,
  { project = false, home = os.homedir(), repo = process.cwd() } = {},
) {
  const dirs = companionSearchDirs(targetNames, { project, home, repo });
  return ECOSYSTEM_ITEMS.filter(
    (item) => COMPANION_SKILLS.includes(item.id) && !hasItemInDirs(item, dirs),
  );
}

/**
 * Strictly inspect the project folder (`<repo>/.agents/skills/`) — NEVER global
 * user directories or plugin caches — for the core context-docs-kit skills and
 * every external skill used by this plugin/package.
 */
export function findMissingProjectSkills(repo = process.cwd()) {
  const projectStore = path.join(repo, '.agents', 'skills');
  const dirs = [projectStore];

  const missingCore = CORE_SKILLS.filter(
    (name) => !fs.existsSync(path.join(projectStore, name, 'SKILL.md')),
  );
  const missingBootstrap = ['bootstrapping-context-docs', 'grilling-and-planning'].filter(
    (name) => !fs.existsSync(path.join(projectStore, name, 'SKILL.md')),
  );
  const missingCompanions = ECOSYSTEM_ITEMS.filter(
    (item) => COMPANION_SKILLS.includes(item.id) && !hasItemInDirs(item, dirs),
  );
  const missingEcosystem = ECOSYSTEM_ITEMS.filter(
    (item) => !COMPANION_SKILLS.includes(item.id) && !hasItemInDirs(item, dirs),
  );

  return {
    projectStore,
    missingCore,
    missingBootstrap,
    missingCompanions,
    missingEcosystem,
    allMissing: [
      ...missingCore,
      ...missingCompanions.map((i) => i.id),
      ...missingEcosystem.map((i) => i.id),
    ],
  };
}

/**
 * Convert context-docs-kit target list into `npx skills` `-a` agent flags.
 */
export function mapTargetsToSkillsAgents(targetNames = TARGET_NAMES) {
  return [...new Set(targetNames.map((t) => TARGET_TO_SKILLS_AGENT[t]).filter(Boolean))];
}

/**
 * Build the concrete CLI commands to install a list of ecosystem items.
 *
 * When `nonInteractive` is true (default for automated batch runs), passes `-y`
 * and `-a <agents>` to `npx skills add`, plus `-g` when installing globally (`project === false`).
 */
export function buildEcosystemInstallCommands(
  items,
  { targets = TARGET_NAMES, project = false, nonInteractive = true } = {},
) {
  const agents = mapTargetsToSkillsAgents(targets);

  return items.map((item) => {
    if (item.kind === 'skills-cli') {
      const args = ['skills', 'add', item.packageSpec];
      if (item.skill && !item.packageSpec.includes('@')) {
        args.push('--skill', item.skill);
      }
      if (!project) {
        args.push('-g');
      }
      if (nonInteractive) {
        for (const agent of agents) {
          args.push('-a', agent);
        }
        args.push('-y');
      }
      return {
        id: item.id,
        category: item.category,
        kind: item.kind,
        displayCommand: item.command,
        executable: 'npx',
        args,
        fullCommand: `npx ${args.join(' ')}`,
      };
    }

    // Custom CLI installers (e.g. `npx impeccable install`, `npx @caveman-ai/cli@latest`)
    const parts = item.command.replace(/^npx\s+/, '').split(/\s+/);
    if (project && item.id === 'impeccable') {
      parts.push('--scope=project');
    }
    return {
      id: item.id,
      category: item.category,
      kind: item.kind,
      displayCommand: item.command,
      executable: 'npx',
      args: ['--yes', ...parts],
      fullCommand: `npx --yes ${parts.join(' ')}`,
    };
  });
}

/**
 * Build the commands that keep all ecosystem skills and CLI tools always updated.
 *
 * 1. `npx skills update` (-p for project scope or -g for global scope, -y for non-interactive)
 *    fetches the latest upstream commits for all 16 `skills`-managed items.
 * 2. Re-runs `@latest` installers for custom CLI tools (`impeccable`, `@caveman-ai/cli`)
 *    so they stay on their newest published versions.
 */
export function buildEcosystemUpdateCommands({
  project = false,
  bothScopes = false,
  includeCustomCli = true,
} = {}) {
  const commands = [];

  if (bothScopes) {
    commands.push({
      id: 'skills-update-global',
      category: 'all',
      kind: 'skills-update',
      displayCommand: 'npx skills update -g -y',
      executable: 'npx',
      args: ['skills', 'update', '-g', '-y'],
      fullCommand: 'npx skills update -g -y',
    });
    commands.push({
      id: 'skills-update-project',
      category: 'all',
      kind: 'skills-update',
      displayCommand: 'npx skills update -p -y',
      executable: 'npx',
      args: ['skills', 'update', '-p', '-y'],
      fullCommand: 'npx skills update -p -y',
    });
  } else {
    const scopeFlag = project ? '-p' : '-g';
    commands.push({
      id: `skills-update-${project ? 'project' : 'global'}`,
      category: 'all',
      kind: 'skills-update',
      displayCommand: `npx skills update ${scopeFlag} -y`,
      executable: 'npx',
      args: ['skills', 'update', scopeFlag, '-y'],
      fullCommand: `npx skills update ${scopeFlag} -y`,
    });
  }

  if (includeCustomCli) {
    for (const item of ECOSYSTEM_ITEMS.filter((i) => i.kind === 'custom-cli')) {
      const raw = item.updateCommand || item.command;
      const parts = raw.replace(/^npx\s+/, '').split(/\s+/);
      commands.push({
        id: item.id,
        category: item.category,
        kind: item.kind,
        displayCommand: raw,
        executable: 'npx',
        args: ['--yes', ...parts],
        fullCommand: `npx --yes ${parts.join(' ')}`,
      });
    }
  }

  return commands;
}

/**
 * Execute a list of ecosystem commands sequentially.
 */
export function executeEcosystemCommands(commands, { dryRun = false, cwd = process.cwd(), logger = console } = {}) {
  const results = [];

  for (const cmd of commands) {
    if (dryRun) {
      logger.log(`  [dry-run] ${cmd.fullCommand}`);
      results.push({ ...cmd, status: 'dry-run', exitCode: 0 });
      continue;
    }

    logger.log(`  -> Running: ${cmd.displayCommand}`);
    const res = spawnSync(cmd.executable, cmd.args, {
      cwd,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });

    const ok = res.status === 0;
    results.push({
      ...cmd,
      status: ok ? 'ok' : 'failed',
      exitCode: res.status ?? 1,
    });

    if (!ok) {
      logger.error(`     [warning] command exited with status ${res.status ?? 1}: ${cmd.displayCommand}`);
    }
  }

  return results;
}

