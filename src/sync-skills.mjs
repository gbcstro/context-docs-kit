/**
 * Project skill sync, upstream pull, and session reload inventory for context-docs-kit.
 *
 * Gives users and AI assistants one command (`npx context-docs-kit sync-skills`) to:
 *   1. Optionally pull upstream skill updates (`--pull`) or apply local package updates (`--apply`)
 *   2. Detect added, updated, removed, or oversized (>8 KB) skills in `.agents/skills/`
 *   3. Detect custom project skills missing from `context/RULES.md` §2.1 and stale kit version stamps
 *   4. Emit exact `rereadPaths` so an active assistant session re-reads updated `SKILL.md` files from disk
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ensureGitignore, resolveKitPaths } from './kit-paths.mjs';
import { applyInstall, inspect, packageVersion, planInstall } from './install.mjs';
import { readManifest } from './manifest.mjs';
import {
  COMPANION_SKILLS,
  CORE_SKILLS,
  ECOSYSTEM_ITEMS,
  TARGET_TO_SKILLS_AGENT,
  executeEcosystemCommands,
} from './ecosystem.mjs';
import { TARGET_NAMES, TARGETS } from './targets.mjs';

const CODEX_SKILL_BYTE_CAP = 8192;
const CORE_SET = new Set(CORE_SKILLS);
const COMPANION_SET = new Set(COMPANION_SKILLS);
const ECOSYSTEM_SET = new Set(ECOSYSTEM_ITEMS.map((i) => i.id));

function hashSkillDir(dir) {
  const h = crypto.createHash('sha256');
  const walk = (d, prefix) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      const abs = path.join(d, entry.name);
      if (entry.isDirectory()) {
        walk(abs, rel);
      } else if (entry.isFile()) {
        h.update(rel).update('\0').update(fs.readFileSync(abs)).update('\0');
      }
    }
  };
  walk(dir, '');
  return h.digest('hex');
}

function parseSkillFrontmatter(raw) {
  const normalized = String(raw || '').replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return { valid: false, name: '', description: '' };

  let name = '';
  let description = '';
  const lines = match[1].split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const nameMatch = line.match(/^name:\s*(.+)$/);
    if (nameMatch) {
      name = nameMatch[1].trim().replace(/^["']|["']$/g, '');
      continue;
    }
    const descMatch = line.match(/^description:\s*(.*)$/);
    if (descMatch) {
      const val = descMatch[1].trim();
      if (val === '>' || val === '|') {
        const block = [];
        for (let j = i + 1; j < lines.length && (/^\s+/.test(lines[j]) || lines[j].trim() === ''); j += 1) {
          block.push(lines[j].trim());
          i = j;
        }
        description = block.filter(Boolean).join(' ');
      } else {
        description = val.replace(/^["']|["']$/g, '');
      }
    }
  }

  return { valid: Boolean(name && description), name, description };
}

function classifyTier(dirName) {
  if (CORE_SET.has(dirName)) return 'core';
  if (COMPANION_SET.has(dirName)) return 'companion';
  if (ECOSYSTEM_SET.has(dirName)) return 'ecosystem';
  return 'custom';
}

function isSymlink(p) {
  try {
    return fs.lstatSync(p).isSymbolicLink();
  } catch {
    return false;
  }
}

/**
 * Scan project skill directories (`.agents/skills/` plus non-symlinked host dirs).
 *
 * @param {string} root
 */
export function scanProjectSkills(root) {
  const absRoot = path.resolve(root);
  const storeRoot = path.join(absRoot, '.agents', 'skills');
  const rootsToScan = [{ dir: storeRoot, source: '.agents/skills' }];

  for (const targetName of TARGET_NAMES) {
    const hostDir = TARGETS[targetName].projectSkills(absRoot);
    if (hostDir !== storeRoot) {
      rootsToScan.push({ dir: hostDir, source: path.relative(absRoot, hostDir).replace(/\\/g, '/') });
    }
  }

  const seenNames = new Set();
  const skills = [];

  for (const { dir, source } of rootsToScan) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const entryPath = path.join(dir, entry.name);
      if (source !== '.agents/skills' && isSymlink(entryPath)) continue;
      if (!entry.isDirectory() && !isSymlink(entryPath)) continue;

      const skillMd = path.join(entryPath, 'SKILL.md');
      if (!fs.existsSync(skillMd)) continue;
      if (seenNames.has(entry.name)) continue;
      seenNames.add(entry.name);

      const raw = fs.readFileSync(skillMd, 'utf8');
      const stat = fs.statSync(skillMd);
      const fm = parseSkillFrontmatter(raw);
      const bytes = Buffer.byteLength(raw, 'utf8');

      skills.push({
        id: entry.name,
        name: fm.name || entry.name,
        description: fm.description,
        validFrontmatter: fm.valid,
        tier: classifyTier(entry.name),
        source,
        path: path.relative(absRoot, skillMd).replace(/\\/g, '/'),
        bytes,
        overCodexCap: bytes > CODEX_SKILL_BYTE_CAP,
        hash: hashSkillDir(entryPath),
        mtime: stat.mtime.toISOString(),
      });
    }
  }

  return skills;
}

function readKitStamp(root) {
  for (const name of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) {
    const file = path.join(root, name);
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, 'utf8');
    const match = raw.match(/<!--\s*context-docs-kit:version\s+([0-9]+\.[0-9]+\.[0-9]+)\s*-->/);
    if (match) return { file: name, version: match[1] };
  }
  return { file: null, version: null };
}

function findUnroutedCustomSkills(root, skills) {
  const rulesPath = path.join(root, 'context', 'RULES.md');
  if (!fs.existsSync(rulesPath)) return [];
  const rulesText = fs.readFileSync(rulesPath, 'utf8');
  return skills
    .filter((s) => s.tier === 'custom')
    .filter((s) => !rulesText.includes(`\`${s.id}\``) && !rulesText.includes(s.id))
    .map((s) => s.id);
}

/**
 * Sync, audit, and index project skills so an assistant can re-read updated skills immediately.
 *
 * @param {object} [options]
 * @param {string} [options.cwd=process.cwd()]
 * @param {string[]} [options.targets=['claude']]
 * @param {boolean} [options.pull=false] - Fetch upstream skill updates via `npx skills`
 * @param {boolean} [options.apply=false] - Sync core kit skills from local package into `.agents/skills/`
 * @param {boolean} [options.all=false] - Return all skill paths in `rereadPaths` (not just changed ones)
 * @param {boolean} [options.force=false]
 * @param {boolean} [options.dryRun=false]
 */
export function syncSkills({
  cwd = process.cwd(),
  targets = ['claude'],
  pull = false,
  apply = false,
  all = false,
  force = false,
  dryRun = false,
} = {}) {
  const paths = resolveKitPaths(cwd);
  const root = paths.root;
  const pkgVer = packageVersion();
  const indexPath = path.join(paths.scratchDir, 'skills-index.json');
  const pullResults = [];
  let appliedPlan = null;

  // 1. Optional upstream pull via `npx skills` (project scope)
  if (pull) {
    const agentFlags = targets
      .map((t) => TARGET_TO_SKILLS_AGENT[t])
      .filter(Boolean)
      .flatMap((a) => ['-a', a]);
    const cmds = [
      {
        id: 'context-docs-kit-core',
        category: 'core',
        kind: 'skills-cli',
        displayCommand: `npx skills add gbcstro/context-docs-kit ${agentFlags.join(' ')} -y`.trim(),
        executable: 'npx',
        args: ['--yes', 'skills', 'add', 'gbcstro/context-docs-kit', ...agentFlags, '-y'],
        fullCommand: `npx --yes skills add gbcstro/context-docs-kit ${agentFlags.join(' ')} -y`.trim(),
      },
      {
        id: 'skills-update-project',
        category: 'all',
        kind: 'skills-update',
        displayCommand: 'npx skills update -p -y',
        executable: 'npx',
        args: ['--yes', 'skills', 'update', '-p', '-y'],
        fullCommand: 'npx --yes skills update -p -y',
      },
    ];
    pullResults.push(...executeEcosystemCommands(cmds, { dryRun, cwd: root }));
  }

  // 2. Sync local package skills if requested OR if project store carries a kit manifest
  const storeSkillsDir = path.join(root, '.agents', 'skills');
  const hasProjectManifest = Boolean(readManifest(storeSkillsDir));
  const installedProjectRows = inspect({ cwd: root }).filter((r) => r.scope === 'project' && r.installed.length);

  if (apply || hasProjectManifest || installedProjectRows.length) {
    const syncTargets = installedProjectRows.length
      ? [...new Set(installedProjectRows.map((r) => r.target))]
      : targets;
    const link = installedProjectRows.some((r) => r.linked);
    const copy = installedProjectRows.some((r) => r.mode === 'copy');
    const plan = planInstall(syncTargets, { project: true, cwd: root, link, copy, force });
    if (!dryRun) applyInstall(plan);
    appliedPlan = plan.map((g) => ({
      skillsDir: g.skillsDir,
      changed: g.items.filter((i) => i.action !== 'current' && i.action !== 'blocked').map((i) => ({ name: i.name, action: i.action })),
      blocked: g.items.filter((i) => i.action === 'blocked').map((i) => i.name),
    }));
  }

  // 3. Scan skills on disk and diff against `.context-kit/skills-index.json`
  const skills = scanProjectSkills(root);
  const hadPreviousIndex = fs.existsSync(indexPath);
  const previousIndex = hadPreviousIndex
    ? JSON.parse(fs.readFileSync(indexPath, 'utf8'))
    : { skills: {} };
  const prevMap = previousIndex.skills || {};
  const nextMap = {};

  const added = [];
  const updated = [];
  const unchanged = [];
  for (const s of skills) {
    nextMap[s.id] = { hash: s.hash, path: s.path, tier: s.tier, bytes: s.bytes, mtime: s.mtime };
    if (!prevMap[s.id]) added.push(s.id);
    else if (prevMap[s.id].hash !== s.hash) updated.push(s.id);
    else unchanged.push(s.id);
  }
  const removed = Object.keys(prevMap).filter((id) => !nextMap[id]).sort();

  if (!dryRun) {
    ensureGitignore(root);
    fs.mkdirSync(paths.scratchDir, { recursive: true });
    fs.writeFileSync(
      indexPath,
      JSON.stringify({ syncedAt: new Date().toISOString(), packageVersion: pkgVer, skills: nextMap }, null, 2) + '\n',
    );
  }

  const skillById = new Map(skills.map((s) => [s.id, s]));
  const missingCore = CORE_SKILLS.filter((id) => !skillById.has(id));
  const missingCompanions = COMPANION_SKILLS.filter((id) => !skillById.has(id));
  const oversized = skills.filter((s) => s.overCodexCap).map((s) => ({ id: s.id, path: s.path, bytes: s.bytes }));
  const invalidFrontmatter = skills.filter((s) => !s.validFrontmatter).map((s) => ({ id: s.id, path: s.path }));
  const unroutedCustomSkills = findUnroutedCustomSkills(root, skills);
  const stamp = readKitStamp(root);
  const needsTemplateUpgrade = Boolean(
    fs.existsSync(path.join(root, 'context', 'RULES.md')) && stamp.version !== pkgVer,
  );

  const changedIds = new Set([...added, ...updated]);
  const rereadPaths = (all || !hadPreviousIndex ? skills : skills.filter((s) => changedIds.has(s.id))).map(
    (s) => s.path,
  );

  return {
    syncedAt: new Date().toISOString(),
    packageVersion: pkgVer,
    projectStamp: stamp,
    needsTemplateUpgrade,
    dryRun,
    pullResults,
    appliedPlan,
    diff: { added, updated, removed, unchanged },
    counts: {
      total: skills.length,
      core: skills.filter((s) => s.tier === 'core').length,
      companion: skills.filter((s) => s.tier === 'companion').length,
      ecosystem: skills.filter((s) => s.tier === 'ecosystem').length,
      custom: skills.filter((s) => s.tier === 'custom').length,
    },
    missingCore,
    missingCompanions,
    oversized,
    invalidFrontmatter,
    unroutedCustomSkills,
    rereadPaths,
    skills,
  };
}

/**
 * Format a `syncSkills()` report for terminal / assistant output.
 *
 * @param {ReturnType<typeof syncSkills>} report
 */
export function formatSyncSkillsReport(report) {
  const lines = [
    `Skill sync (${report.packageVersion})${report.dryRun ? ' [dry-run]' : ''}:`,
    `  Discovered: ${report.counts.total} skill(s) (core=${report.counts.core}, companion=${report.counts.companion}, ecosystem=${report.counts.ecosystem}, custom=${report.counts.custom})`,
    `  Changes:    +${report.diff.added.length} added, ~${report.diff.updated.length} updated, -${report.diff.removed.length} removed, ${report.diff.unchanged.length} unchanged`,
  ];

  if (report.diff.added.length) lines.push(`  Added:      ${report.diff.added.join(', ')}`);
  if (report.diff.updated.length) lines.push(`  Updated:    ${report.diff.updated.join(', ')}`);
  if (report.diff.removed.length) lines.push(`  Removed:    ${report.diff.removed.join(', ')}`);
  if (report.missingCore.length) lines.push(`  Missing core skills: ${report.missingCore.join(', ')}`);
  if (report.missingCompanions.length) lines.push(`  Missing §2.1 companions: ${report.missingCompanions.join(', ')}`);
  if (report.unroutedCustomSkills.length) {
    lines.push(`  Unrouted custom skills (not in RULES.md): ${report.unroutedCustomSkills.join(', ')}`);
  }
  if (report.oversized.length) {
    lines.push(`  Over 8 KB Codex cap: ${report.oversized.map((s) => `${s.id} (${s.bytes} B)`).join(', ')}`);
  }
  if (report.needsTemplateUpgrade) {
    lines.push(
      `  Template stamp: ${report.projectStamp.version ?? 'none'} (behind ${report.packageVersion}) -> run upgrading-context-docs`,
    );
  }
  if (report.rereadPaths.length) {
    lines.push('  Re-read from disk in this session:');
    for (const p of report.rereadPaths) lines.push(`    - ${p}`);
  } else {
    lines.push('  All skills on disk match the last sync index.');
  }

  return lines.join('\n');
}
