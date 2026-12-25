#!/usr/bin/env node
/**
 * No test framework, no dependencies. These check the two things that would
 * silently break the kit: an installer that writes to the wrong place or eats a
 * user's files, and shared references that have drifted between skill copies.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

import { parseTargets, resolvePlan, TARGET_NAMES, TARGETS } from '../src/targets.mjs';
import { planInstall, applyInstall, planUninstall, applyUninstall, shippedSkills, shippedAgents, inspect } from '../src/install.mjs';
import { sync } from '../src/sync-shared.mjs';
import { compactChangelog, compactChangelogFile, compactChangelogDir, findCurrentChangelog } from '../src/compact-changelog.mjs';
import {
  ECOSYSTEM_CATEGORIES,
  ECOSYSTEM_ITEMS,
  TEAM_PRESETS,
  resolveEcosystemSelection,
  buildEcosystemInstallCommands,
  buildEcosystemUpdateCommands,
  CORE_SKILLS,
  COMPANION_SKILLS,
  findMissingCompanions,
  findMissingProjectSkills,
} from '../src/ecosystem.mjs';
import { ensureGitignore, resolveKitPaths, safeJsonForHtml } from '../src/kit-paths.mjs';
import {
  initMemory,
  saveSession,
  resumeSession,
  rememberEntry,
  searchMemory,
  syncShortcuts,
  promoteMemory,
  supersedeMemory,
  validateMemory,
  MEMORY_TRUST_NOTICE,
} from '../src/memory.mjs';
import { parsePlanMarkdown, writeStaticCanvas, startCanvasServer, appendCanvasReply } from '../src/canvas.mjs';
import { collectControlPaneData, generateControlPane } from '../src/control-pane.mjs';
import {
  lookupDesign,
  formatDesignLookup,
  persistDesignLookup,
  synthesizeDesignBrief,
  formatDesignBrief,
  persistDesignBrief,
} from '../src/design-lookup.mjs';
import { runUiCheck, formatUiCheck } from '../src/ui-check.mjs';
import { formatSyncSkillsReport, syncSkills } from '../src/sync-skills.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok   ${name}`);
  } catch (err) {
    failed += 1;
    console.log(`  FAIL ${name}`);
    console.log(`       ${err.message.split('\n').join('\n       ')}`);
  }
}

async function testAsync(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  ok   ${name}`);
  } catch (err) {
    failed += 1;
    console.log(`  FAIL ${name}`);
    console.log(`       ${err.message.split('\n').join('\n       ')}`);
  }
}

function tmpHome() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'cdk-test-'));
}

console.log('\ntargets');

test('parseTargets defaults to claude', () => {
  assert.deepEqual(parseTargets(undefined), ['claude']);
});

test('parseTargets expands all', () => {
  assert.deepEqual(parseTargets('all'), TARGET_NAMES);
});

test('parseTargets rejects an unknown name', () => {
  assert.throws(() => parseTargets('claude,notahost'), /unknown target: notahost/);
});

test('parseTargets dedupes', () => {
  assert.deepEqual(parseTargets('claude,claude'), ['claude']);
});

test('codex and antigravity share one project directory', () => {
  const plan = resolvePlan(['codex', 'antigravity'], { project: true, cwd: '/repo' });
  assert.equal(plan.length, 1, 'expected a single deduped destination');
  assert.deepEqual(plan[0].targets, ['codex', 'antigravity']);
  assert.equal(plan[0].skillsDir, path.join('/repo', '.agents', 'skills'));
});

test('codex and antigravity do NOT share a user directory', () => {
  const plan = resolvePlan(['codex', 'antigravity'], { home: '/home/u' });
  assert.equal(plan.length, 2);
});

test('claude and codex install persona agents, in their own formats', () => {
  for (const name of TARGET_NAMES) {
    const [group] = resolvePlan([name], { home: '/home/u' });
    const expected = { claude: 'md', codex: 'toml' }[name] ?? null;
    assert.equal(group.agentFormat, expected, `${name} agentFormat`);
    assert.equal(Boolean(group.agentsDir), Boolean(expected), `${name} agentsDir`);
  }
});

test('the codex/antigravity shared project group keeps the codex agents dir', () => {
  const [group] = resolvePlan(['antigravity', 'codex'], { project: true, cwd: '/repo' });
  assert.equal(group.agentsDir, path.join('/repo', '.codex', 'agents'));
});

test('all targets use AGENTS.md as the agent file', () => {
  for (const name of TARGET_NAMES) {
    assert.equal(TARGETS[name].agentFile, 'AGENTS.md', `${name} agentFile`);
  }
});

console.log('\ninstall');

test('install writes every skill to every host root', () => {
  const home = tmpHome();
  const plan = planInstall(TARGET_NAMES, { home });
  applyInstall(plan);

  const skills = shippedSkills();
  assert.ok(skills.length > 0, 'package ships no skills');

  for (const group of plan) {
    for (const skill of skills) {
      const md = path.join(group.skillsDir, skill, 'SKILL.md');
      assert.ok(fs.existsSync(md), `missing ${md}`);
    }
    assert.ok(fs.existsSync(path.join(group.skillsDir, '.context-docs-kit.json')), 'missing manifest');
  }

  fs.rmSync(home, { recursive: true, force: true });
});

test('persona agents land under claude as markdown and codex as TOML', () => {
  const home = tmpHome();
  applyInstall(planInstall(TARGET_NAMES, { home }));

  for (const file of shippedAgents()) {
    assert.ok(fs.existsSync(path.join(home, '.claude', 'agents', file)), `missing ${file}`);
    const toml = fs.readFileSync(path.join(home, '.codex', 'agents', file.replace(/\.md$/, '.toml')), 'utf8');
    assert.match(toml, /^name = "[a-z-]+"$/m);
    assert.match(toml, /^description = ".+"$/m);
    assert.ok(toml.includes('developer_instructions = """\n'), 'developer_instructions block');
  }
  const critic = fs.readFileSync(path.join(home, '.codex', 'agents', 'context-doc-critic.toml'), 'utf8');
  assert.match(critic, /You are read-only/, 'critic must stay read-only on codex');
  assert.ok(!fs.existsSync(path.join(home, '.agents', 'agents')), 'no agents dir inside the skills root');

  fs.rmSync(home, { recursive: true, force: true });
});

test('a second install is a no-op', () => {
  const home = tmpHome();
  applyInstall(planInstall(TARGET_NAMES, { home }));

  const second = planInstall(TARGET_NAMES, { home });
  const actions = new Set(second.flatMap((g) => g.items.map((i) => i.action)));
  assert.deepEqual([...actions], ['current'], `expected all current, got ${[...actions]}`);

  fs.rmSync(home, { recursive: true, force: true });
});

test('a foreign skill directory blocks instead of being overwritten', () => {
  const home = tmpHome();
  const skill = shippedSkills()[0];
  const dest = path.join(home, '.claude', 'skills', skill);
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, 'SKILL.md'), 'hand written, do not clobber\n');

  const plan = planInstall(['claude'], { home });
  const item = plan.find((g) => g.targets.includes('claude')).items.find((i) => i.name === skill);
  assert.equal(item.action, 'blocked');

  applyInstall(plan);
  assert.equal(fs.readFileSync(path.join(dest, 'SKILL.md'), 'utf8'), 'hand written, do not clobber\n');

  fs.rmSync(home, { recursive: true, force: true });
});

test('--force overwrites a foreign directory', () => {
  const home = tmpHome();
  const skill = shippedSkills()[0];
  const dest = path.join(home, '.claude', 'skills', skill);
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, 'SKILL.md'), 'hand written\n');

  const plan = planInstall(['claude'], { home, force: true });
  assert.equal(plan.find((g) => g.targets.includes('claude')).items.find((i) => i.name === skill).action, 'relink');
  applyInstall(plan);
  assert.ok(fs.lstatSync(dest).isSymbolicLink(), 'forced install should leave a link into the store');
  assert.notEqual(fs.readFileSync(path.join(dest, 'SKILL.md'), 'utf8'), 'hand written\n');

  fs.rmSync(home, { recursive: true, force: true });
});

test('skills live once in .agents/skills and every other host links to it', () => {
  const home = tmpHome();
  applyInstall(planInstall(['claude', 'gemini'], { home }));

  for (const skill of shippedSkills()) {
    const real = path.join(home, '.agents', 'skills', skill);
    assert.ok(!fs.lstatSync(real).isSymbolicLink(), 'the store holds real files');
    for (const host of [['.claude', 'skills'], ['.gemini', 'skills']]) {
      const link = path.join(home, ...host, skill);
      assert.ok(fs.lstatSync(link).isSymbolicLink(), `${link} should be a link`);
      assert.equal(fs.realpathSync(link), fs.realpathSync(real));
    }
  }
  const store = JSON.parse(fs.readFileSync(path.join(home, '.agents', 'skills', '.context-docs-kit.json'), 'utf8'));
  assert.deepEqual(store.targets, ['claude', 'gemini']);
  const codexRow = inspect({ home }).find((r) => r.target === 'codex' && r.scope === 'user');
  assert.equal(codexRow.installed.length, 0, 'codex must not look installed just because it shares the store dir');

  fs.rmSync(home, { recursive: true, force: true });
});

test('--copy writes a full copy per host and no store', () => {
  const home = tmpHome();
  applyInstall(planInstall(['claude'], { home, copy: true }));
  const skill = shippedSkills()[0];
  assert.ok(!fs.lstatSync(path.join(home, '.claude', 'skills', skill)).isSymbolicLink());
  assert.ok(!fs.existsSync(path.join(home, '.agents', 'skills', skill)), 'copy mode should not create a store');
  fs.rmSync(home, { recursive: true, force: true });
});

test('a copied install migrates to links on the next default install', () => {
  const home = tmpHome();
  applyInstall(planInstall(['claude'], { home, copy: true }));
  const second = planInstall(['claude'], { home });
  const claude = second.find((g) => g.targets.includes('claude'));
  assert.ok(claude.items.filter((i) => i.kind === 'skill').every((i) => i.action === 'relink'));
  applyInstall(second);
  assert.ok(fs.lstatSync(path.join(home, '.claude', 'skills', shippedSkills()[0])).isSymbolicLink());
  fs.rmSync(home, { recursive: true, force: true });
});

test('project links are relative, so they survive cloning or moving the repo', () => {
  if (process.platform === 'win32') return; // junctions are always absolute
  const base = tmpHome();
  const cwd = path.join(base, 'repo');
  const moved = path.join(base, 'moved');
  const skill = shippedSkills()[0];
  const hosts = [['.claude', 'skills'], ['.gemini', 'skills']];
  applyInstall(planInstall(['claude', 'gemini'], { project: true, cwd }));

  fs.renameSync(cwd, moved);
  for (const host of hosts) {
    const link = path.join(moved, ...host, skill);
    assert.equal(fs.readlinkSync(link), path.join('..', '..', '.agents', 'skills', skill));
    assert.ok(fs.existsSync(path.join(link, 'SKILL.md')), `${link} is broken after the move`);
  }
  const again = planInstall(['claude', 'gemini'], { project: true, cwd: moved });
  assert.ok(again.flatMap((g) => g.items).every((i) => i.action === 'current'), 'reinstall should be a no-op');
  fs.rmSync(base, { recursive: true, force: true });
});

test('reinstalling a project replaces absolute links from older versions', () => {
  if (process.platform === 'win32') return;
  const cwd = tmpHome();
  const skill = shippedSkills()[0];
  const link = path.join(cwd, '.claude', 'skills', skill);
  applyInstall(planInstall(['claude'], { project: true, cwd }));

  // One that still works here, and one left broken by a clone.
  for (const target of [path.join(cwd, '.agents', 'skills', skill), path.join(cwd, 'gone', skill)]) {
    fs.rmSync(link);
    fs.symlinkSync(target, link);
    const plan = planInstall(['claude'], { project: true, cwd });
    const item = plan.find((g) => g.targets.includes('claude')).items.find((i) => i.name === skill);
    assert.equal(item.action, 'relink');
    applyInstall(plan);
    assert.ok(!path.isAbsolute(fs.readlinkSync(link)));
    assert.ok(fs.existsSync(path.join(link, 'SKILL.md')));
  }
  fs.rmSync(cwd, { recursive: true, force: true });
});

test('--link symlinks the skill back to the package', () => {
  const home = tmpHome();
  applyInstall(planInstall(['claude'], { home, link: true }), { link: true });

  const skill = shippedSkills()[0];
  const dest = path.join(home, '.claude', 'skills', skill);
  assert.ok(fs.lstatSync(dest).isSymbolicLink(), 'expected a symlink');
  assert.equal(fs.realpathSync(dest), fs.realpathSync(path.join(ROOT, 'skills', skill)));

  fs.rmSync(home, { recursive: true, force: true });
});

console.log('\nuninstall');

test('uninstalling one host keeps the store while another host links to it', () => {
  const home = tmpHome();
  applyInstall(planInstall(['claude', 'codex'], { home }));
  applyUninstall(planUninstall(['claude'], { home }));

  const skill = shippedSkills()[0];
  assert.ok(!fs.existsSync(path.join(home, '.claude', 'skills', skill)), 'claude link survived');
  assert.ok(fs.existsSync(path.join(home, '.agents', 'skills', skill, 'SKILL.md')), 'store removed while codex uses it');
  const store = JSON.parse(fs.readFileSync(path.join(home, '.agents', 'skills', '.context-docs-kit.json'), 'utf8'));
  assert.deepEqual(store.targets, ['codex']);

  applyUninstall(planUninstall(['codex'], { home }));
  assert.ok(!fs.existsSync(path.join(home, '.agents', 'skills', skill)), 'store survived its last user');
  fs.rmSync(home, { recursive: true, force: true });
});

test('uninstall removes exactly what was installed', () => {
  const home = tmpHome();
  applyInstall(planInstall(TARGET_NAMES, { home }));

  const bystander = path.join(home, '.claude', 'skills', 'someone-elses-skill');
  fs.mkdirSync(bystander, { recursive: true });
  fs.writeFileSync(path.join(bystander, 'SKILL.md'), 'not ours\n');

  applyUninstall(planUninstall(TARGET_NAMES, { home }));

  for (const skill of shippedSkills()) {
    assert.ok(!fs.existsSync(path.join(home, '.claude', 'skills', skill)), `${skill} survived`);
    assert.ok(!fs.existsSync(path.join(home, '.agents', 'skills', skill)), `codex ${skill} survived`);
  }
  assert.ok(fs.existsSync(bystander), 'uninstall removed a directory it did not install');
  assert.ok(!fs.existsSync(path.join(home, '.claude', 'skills', '.context-docs-kit.json')), 'manifest survived');

  fs.rmSync(home, { recursive: true, force: true });
});

test('uninstall is idempotent', () => {
  const home = tmpHome();
  applyInstall(planInstall(['claude'], { home }));
  applyUninstall(planUninstall(['claude'], { home }));

  const second = planUninstall(['claude'], { home });
  assert.equal(second.reduce((n, g) => n + g.items.length, 0), 0);

  fs.rmSync(home, { recursive: true, force: true });
});

console.log('\nshared references');

test('every skill carries an identical copy of every shared reference', () => {
  const { drifted, files, skills } = sync({ check: true });
  assert.ok(files.length > 0, 'shared/references is empty');
  assert.ok(skills.length > 0, 'no skills found');
  assert.deepEqual(drifted, [], `drifted: ${drifted.join(', ')} - run: npm run sync`);
});

test('every skill has valid frontmatter with name and description', () => {
  for (const skill of shippedSkills()) {
    const raw = fs.readFileSync(path.join(ROOT, 'skills', skill, 'SKILL.md'), 'utf8');
    const body = raw.replace(/\r\n/g, '\n');
    assert.ok(body.startsWith('---\n'), `${skill}: no frontmatter`);
    const fm = body.slice(4, body.indexOf('\n---', 4));
    assert.match(fm, /^name:\s*\S+/m, `${skill}: no name`);
    assert.match(fm, /^description:\s*\S+/m, `${skill}: no description`);
    const declared = fm.match(/^name:\s*(\S+)/m)[1];
    assert.equal(declared, skill, `${skill}: frontmatter name is "${declared}"`);
  }
});

test('the claude @-import appears only behind a host capability check', () => {
  const offenders = [];
  for (const skill of shippedSkills()) {
    const dir = path.join(ROOT, 'skills', skill);
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith('.md')) {
          const body = fs.readFileSync(p, 'utf8');
          if (!body.includes('@context/RULES.md')) continue;
          // Every file mentioning the import must also say when it does not apply.
          if (!/supportsImport|import support|hosts\.md|no `@file` import|without import/i.test(body)) {
            offenders.push(path.relative(ROOT, p));
          }
        }
      }
    };
    walk(dir);
  }
  assert.deepEqual(offenders, [], `unguarded @context/RULES.md in: ${offenders.join(', ')}`);
});

test('no skeleton or agent template emits an Open Questions section', () => {
  // The rule is only real if the templates obey it: a skeleton with
  // "## N. Open Questions" in it puts the hole straight back into every doc.
  const offenders = [];
  const scan = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) scan(p);
      else if (e.name.endsWith('.md')) {
        for (const [i, line] of fs.readFileSync(p, 'utf8').split('\n').entries()) {
          // A heading emitted into a generated doc, not prose about the rule.
          if (/^#{1,3} (\d+\. )?Open Questions\s*$/.test(line)) {
            offenders.push(`${path.relative(ROOT, p)}:${i + 1}`);
          }
        }
      }
    }
  };
  scan(path.join(ROOT, 'skills'));
  scan(path.join(ROOT, 'agents'));
  scan(path.join(ROOT, 'shared'));
  assert.deepEqual(offenders, [], `Open Questions heading in: ${offenders.join(', ')}`);
});

test('every skill ships the closing-questions reference', () => {
  for (const skill of shippedSkills()) {
    const ref = path.join(ROOT, 'skills', skill, 'references', 'closing-questions.md');
    assert.ok(fs.existsSync(ref), `${skill} is missing closing-questions.md`);
    const body = fs.readFileSync(path.join(ROOT, 'skills', skill, 'SKILL.md'), 'utf8');
    assert.match(body, /closing-questions\.md/, `${skill}/SKILL.md never points at it`);
  }
});

console.log('\nchangelog discipline & compaction');

test('compactChangelog keeps recent entries and compacts entries older than 30 days', () => {
  const sample = `# Sample — v1 Change Log

## 2026-01-15 — Task: Setup Auth
**Completed:** Implemented JWT login and password hashing.
**Why:** User authentication requirement.
**Affects:** src/auth.ts, test/auth.test.ts.

## 2026-03-25 — Task: Checkout UI
**Completed:** Added billing checkout page.
**Why:** Monetization.
**Affects:** src/checkout.tsx.
`;

  const now = new Date('2026-04-01T00:00:00Z');
  const result = compactChangelog(sample, { days: 30, now });

  assert.equal(result.compactedCount, 1, 'expected 1 entry compacted');
  assert.equal(result.activeCount, 1, 'expected 1 entry active');
  assert.match(result.content, /## Active Log \(Last 30 Days\)/);
  assert.match(result.content, /## 2026-03-25 — Task: Checkout UI/);
  assert.match(result.content, /## Compacted History \(> 30 days\)/);
  assert.match(result.content, /### 2026-01 \(Compacted\)/);
  assert.match(result.content, /- \*\*2026-01-15 \(Task: Setup Auth\):\*\* Implemented JWT login and password hashing/);
});

test('compactChangelog handles multiple runs and merges months gracefully', () => {
  const sample = `# Sample — v1 Change Log

## 2026-01-10 — Task: Database setup
**Completed:** Setup Postgres migrations.
**Why:** Persistent storage.
**Affects:** src/db/schema.ts.

## 2026-01-20 — Task: User model
**Completed:** Added user table.
**Why:** User storage.
**Affects:** src/db/user.ts.
`;

  const now = new Date('2026-04-01T00:00:00Z');
  const res1 = compactChangelog(sample, { days: 30, now });
  assert.equal(res1.compactedCount, 2);

  // Run compaction again on the already-compacted content
  const res2 = compactChangelog(res1.content, { days: 30, now });
  assert.equal(res2.compactedCount, 0, 'subsequent run should compact 0 new entries');
  assert.equal(res2.activeCount, 0);

  // Check that the two January entries are grouped under a single 2026-01 header
  const monthMatches = res2.content.match(/### 2026-01 \(Compacted\)/g);
  assert.equal(monthMatches.length, 1, 'expected single month heading');
  assert.match(res2.content, /Database setup/);
  assert.match(res2.content, /User model/);
});

test('compactChangelog respects custom day thresholds', () => {
  const sample = `# Sample — v1 Change Log

## 2026-03-20 — Task: Feature A
**Completed:** Built feature A.
**Why:** Needed.
**Affects:** src/a.ts.
`;
  const now = new Date('2026-04-01T00:00:00Z'); // 12 days later
  const res30 = compactChangelog(sample, { days: 30, now });
  assert.equal(res30.compactedCount, 0, '12 days old should not compact with days=30');

  const res10 = compactChangelog(sample, { days: 10, now });
  assert.equal(res10.compactedCount, 1, '12 days old should compact with days=10');
});

test('RULES.md references and engineering-standards agent enforce Rule 11 and changelog discipline', () => {
  const rulesPath = path.join(ROOT, 'skills', 'bootstrapping-context-docs', 'references', 'rules.md');
  const rulesContent = fs.readFileSync(rulesPath, 'utf8');
  assert.match(rulesContent, /11\.\s+\*\*Always log when a task or conversation is done\.\*\*/);
  assert.match(rulesContent, /compact.*30 days/i);

  const agentPath = path.join(ROOT, 'agents', 'engineering-standards.md');
  const agentContent = fs.readFileSync(agentPath, 'utf8');
  assert.match(agentContent, /11\.\s+\*\*Always log when a task or conversation is done\.\*\*/);
  assert.match(agentContent, /compact.*30 days/i);

  const historyPath = path.join(ROOT, 'shared', 'references', 'history-discipline.md');
  const historyContent = fs.readFileSync(historyPath, 'utf8');
  assert.match(historyContent, /The 30-Day Compaction Protocol/);
  assert.match(historyContent, /Always log when a task or conversation is done/);
});

test('CLI compact-changelog command works and respects --dry-run', () => {
  const home = tmpHome();
  const changelogPath = path.join(home, 'CHANGELOG.md');
  const sample = `# Sample — v1 Change Log\n\n## 2025-01-01 — Task: Old task\n**Completed:** Setup.\n**Why:** Init.\n**Affects:** root.\n`;
  fs.writeFileSync(changelogPath, sample, 'utf8');

  // Dry run
  const binPath = path.join(ROOT, 'bin', 'cli.mjs');
  const dryOutput = execFileSync(process.execPath, [binPath, 'compact-changelog', '--file', changelogPath, '--dry-run']).toString();
  assert.match(dryOutput, /Dry run - nothing was written/);
  assert.equal(fs.readFileSync(changelogPath, 'utf8'), sample);

  // Real run
  const realOutput = execFileSync(process.execPath, [binPath, 'compact-changelog', '--file', changelogPath]).toString();
  assert.match(realOutput, /Updated .* successfully/);
  const updated = fs.readFileSync(changelogPath, 'utf8');
  assert.match(updated, /## Compacted History \(> 30 days\)/);
  assert.match(updated, /### 2025-01 \(Compacted\)/);

  fs.rmSync(home, { recursive: true, force: true });
});

test('compactChangelogDir rolls day files older than 30 days into a month file', () => {
  const home = tmpHome();
  const dir = path.join(home, 'context', 'PROGRESS', 'v1', 'changelog');
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(home, 'context', 'PROGRESS', 'v2'), { recursive: true }); // no changelog yet
  const day = (title) => `# P — v1\n\n## ${title}\n**Completed:** Did it.\n**Why:** Needed.\n**Affects:** src/.\n`;
  fs.writeFileSync(path.join(dir, '2026-01-05.md'), day('Old A'));
  fs.writeFileSync(path.join(dir, '2026-01-20.md'), day('Old B'));
  fs.writeFileSync(path.join(dir, '2026-03-10.md'), day('Recent'));
  const now = new Date('2026-03-15T00:00:00Z');

  assert.equal(findCurrentChangelog(home), dir, 'highest version with a changelog folder');

  const dry = compactChangelogDir(dir, { now, dryRun: true });
  assert.equal(dry.compactedCount, 2);
  assert.ok(fs.existsSync(path.join(dir, '2026-01-05.md')), 'dry run writes nothing');

  const res = compactChangelogDir(dir, { now });
  assert.deepEqual([res.compactedCount, res.activeCount], [2, 1]);
  assert.ok(!fs.existsSync(path.join(dir, '2026-01-05.md')));
  assert.ok(fs.existsSync(path.join(dir, '2026-03-10.md')));
  const rollup = fs.readFileSync(path.join(dir, '2026-01.md'), 'utf8');
  assert.match(rollup, /^# v1 — 2026-01 \(Compacted\)/);
  assert.match(rollup, /\*\*2026-01-05 \(Old A\):\*\*/);
  assert.match(rollup, /\*\*2026-01-20 \(Old B\):\*\*/);

  assert.equal(compactChangelogDir(dir, { now }).compactedCount, 0, 'second run is a no-op');
  fs.rmSync(home, { recursive: true, force: true });
});

console.log('\necosystem & startup team integration');

test('ecosystem registers all 5 external categories and 10 upstream integrations', () => {
  assert.equal(Object.keys(ECOSYSTEM_CATEGORIES).length, 5);
  assert.equal(ECOSYSTEM_ITEMS.length, 10);
  const fullTeam = resolveEcosystemSelection('full-team');
  assert.equal(fullTeam.length, 10);
  assert.deepEqual(
    resolveEcosystemSelection('startup').map((i) => i.id),
    fullTeam.map((i) => i.id),
  );
  assert.deepEqual(
    resolveEcosystemSelection('company').map((i) => i.id),
    fullTeam.map((i) => i.id),
  );
});

test('product and growth presets use the exact same unified skill stack', () => {
  const productSkills = resolveEcosystemSelection('product').map((i) => i.id);
  const growthSkills = resolveEcosystemSelection('growth').map((i) => i.id);
  const pgSkills = resolveEcosystemSelection('product-growth').map((i) => i.id);

  assert.deepEqual(productSkills, growthSkills, 'product and growth presets must be identical');
  assert.deepEqual(productSkills, pgSkills, 'product-growth preset must match');
  for (const required of [
    'doc-coauthoring',
    'internal-comms',
    'brand-discovery',
    'brand-guidelines',
    'marketingskills',
    'writing-beats',
    'remotion-best-practices',
    'hyperframes',
    'brag',
  ]) {
    assert.ok(productSkills.includes(required), `missing ${required} in unified product/growth preset`);
  }
});

test('buildEcosystemInstallCommands builds skills-cli commands accurately', () => {
  const items = resolveEcosystemSelection('brand-guidelines,writing-beats,marketingskills');
  const globalCmds = buildEcosystemInstallCommands(items, { targets: ['claude', 'antigravity'], project: false });
  assert.equal(globalCmds.length, 3);

  const beatsCmd = globalCmds.find((c) => c.id === 'writing-beats');
  assert.match(beatsCmd.fullCommand, /npx skills add https:\/\/github\.com\/mattpocock\/skills --skill writing-beats -g -a claude-code -a antigravity -y/);

  const brandCmd = globalCmds.find((c) => c.id === 'brand-guidelines');
  assert.match(brandCmd.fullCommand, /npx skills add anthropics\/skills@brand-guidelines -g -a claude-code -a antigravity -y/);

  const projCmds = buildEcosystemInstallCommands(items, { targets: ['codex'], project: true });
  const projBeats = projCmds.find((c) => c.id === 'writing-beats');
  assert.ok(!projBeats.args.includes('-g'), 'project scope should not include -g');
  assert.ok(projBeats.args.includes('codex'));
});

test('buildEcosystemUpdateCommands updates skills via npx skills update', () => {
  const cmds = buildEcosystemUpdateCommands({ project: false, includeCustomCli: true });
  assert.equal(cmds.length, 1);
  assert.equal(cmds[0].fullCommand, 'npx skills update -g -y');
});

test('every skill ships references/ecosystem.md and points to it in SKILL.md', () => {
  for (const skill of shippedSkills()) {
    const ref = path.join(ROOT, 'skills', skill, 'references', 'ecosystem.md');
    assert.ok(fs.existsSync(ref), `${skill} is missing ecosystem.md`);
    const body = fs.readFileSync(path.join(ROOT, 'skills', skill, 'SKILL.md'), 'utf8');
    assert.match(body, /ecosystem\.md/, `${skill}/SKILL.md never points at ecosystem.md`);
  }
});

test('CLI ecosystem list, ecosystem install --dry-run, and update --dry-run work', () => {
  const binPath = path.join(ROOT, 'bin', 'cli.mjs');
  const listOut = execFileSync(process.execPath, [binPath, 'ecosystem', 'list']).toString();
  assert.match(listOut, /Unified Product & Growth stack/);
  assert.match(listOut, /remotion-best-practices/);
  assert.match(listOut, /writing-beats/);

  const installDry = execFileSync(process.execPath, [binPath, 'ecosystem', 'install', '--bundle', 'product', '--dry-run']).toString();
  assert.match(installDry, /\[dry-run\] npx skills add/);

  const updateDry = execFileSync(process.execPath, [binPath, 'update', '--dry-run']).toString();
  assert.match(updateDry, /npx skills update/);
});

console.log('\ncompanion skills');

test('every companion is a registered ecosystem item and the companions preset resolves to all of them', () => {
  const ids = ECOSYSTEM_ITEMS.map((i) => i.id);
  for (const id of COMPANION_SKILLS) assert.ok(ids.includes(id), `${id} is not in ECOSYSTEM_ITEMS`);
  assert.deepEqual(resolveEcosystemSelection('companions').map((i) => i.id).sort(), [...COMPANION_SKILLS].sort());
});

test('findMissingCompanions detects skills in host dirs and the shared .agents/skills dir', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'cdk-comp-'));
  assert.equal(findMissingCompanions(['claude'], { home }).length, COMPANION_SKILLS.length);

  for (const [dir, name] of [['.claude/skills', 'brand-guidelines'], ['.agents/skills', 'webapp-testing']]) {
    fs.mkdirSync(path.join(home, dir, name), { recursive: true });
    fs.writeFileSync(path.join(home, dir, name, 'SKILL.md'), '---\nname: x\n---\n');
  }
  const missing = findMissingCompanions(['claude'], { home }).map((i) => i.id);
  assert.ok(!missing.includes('brand-guidelines'), 'claude skills dir not searched');
  assert.ok(!missing.includes('webapp-testing'), '.agents/skills not searched');
  assert.equal(missing.length, COMPANION_SKILLS.length - 2);
  fs.rmSync(home, { recursive: true, force: true });
});

test('findMissingProjectSkills checks ONLY <repo>/.agents/skills (11 core + 4 companions + optional ecosystem, never global)', () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'cdk-proj-'));
  const initial = findMissingProjectSkills(repo);
  assert.deepEqual(initial.missingCore, CORE_SKILLS);
  assert.deepEqual(initial.missingBootstrap.sort(), ['bootstrapping-context-docs', 'grilling-and-planning']);
  assert.equal(initial.allMissing.length, CORE_SKILLS.length + ECOSYSTEM_ITEMS.length);

  // Install all 11 core skills into project folder
  for (const name of CORE_SKILLS) {
    fs.mkdirSync(path.join(repo, '.agents', 'skills', name), { recursive: true });
    fs.writeFileSync(path.join(repo, '.agents', 'skills', name, 'SKILL.md'), `---\nname: ${name}\n---\n`);
  }
  const afterCore = findMissingProjectSkills(repo);
  assert.deepEqual(afterCore.missingCore, []);
  assert.deepEqual(afterCore.missingBootstrap, []);

  fs.rmSync(repo, { recursive: true, force: true });
});

test('bootstrap integrates interactive HTML wireframe Canvas with grilling-and-planning and project-only preflight', () => {
  const bootstrapDir = path.join(ROOT, 'skills', 'bootstrapping-context-docs');
  const skillBody = fs.readFileSync(path.join(bootstrapDir, 'SKILL.md'), 'utf8');
  const wireframeRef = path.join(bootstrapDir, 'references', 'wireframe-loop.md');
  const productRef = fs.readFileSync(path.join(bootstrapDir, 'references', 'product.md'), 'utf8');
  const depsRef = fs.readFileSync(path.join(ROOT, 'shared', 'references', 'dependencies.md'), 'utf8');

  assert.ok(fs.existsSync(wireframeRef), 'bootstrapping-context-docs is missing references/wireframe-loop.md');
  const wireframeBody = fs.readFileSync(wireframeRef, 'utf8');

  assert.match(skillBody, /references\/wireframe-loop\.md/);
  assert.match(skillBody, /HTML wireframe/i);
  assert.match(skillBody, /grilling-and-planning/);
  assert.match(skillBody, /npx context-docs-kit canvas/);
  assert.match(productRef, /references\/wireframe-loop\.md/);
  assert.match(productRef, /Product Wireframe Gate/);
  assert.match(wireframeBody, /npx context-docs-kit canvas/);
  assert.match(wireframeBody, /\.context-kit\/canvas\/v1-app-wireframe\.html/);
  assert.match(wireframeBody, /Product Wireframe Gate/);

  // dependencies.md checks all 11 core skills and 4 external companions strictly in project folder
  for (const core of CORE_SKILLS) {
    assert.ok(depsRef.includes(core), `dependencies.md must check core skill ${core}`);
  }
  for (const comp of COMPANION_SKILLS) {
    assert.ok(depsRef.includes(comp), `dependencies.md must check external companion ${comp}`);
  }
  assert.match(depsRef, /NEVER pass `-g`/);
  assert.match(depsRef, /<repo>\/\.agents\/skills\/<name>\/SKILL\.md/);
});

test('every skill runs the companion preflight and ships the persona agents', () => {
  for (const skill of shippedSkills()) {
    const dir = path.join(ROOT, 'skills', skill);
    assert.ok(fs.existsSync(path.join(dir, 'references', 'dependencies.md')), `${skill} is missing dependencies.md`);
    assert.match(fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8'), /references\/dependencies\.md/);
    for (const agent of shippedAgents()) {
      assert.ok(fs.existsSync(path.join(dir, 'agents', agent)), `${skill} is missing agents/${agent}`);
    }
  }
});

test('RULES.md template always writes §2.1 skill usage, §2.2 caveman, and auto-invokes grilling-and-planning', () => {
  for (const file of [
    path.join(ROOT, 'skills', 'bootstrapping-context-docs', 'references', 'rules.md'),
    path.join(ROOT, 'agents', 'engineering-standards.md'),
  ]) {
    const body = fs.readFileSync(file, 'utf8');
    assert.match(body, /### 2\.1 Skill Usage \(Mandatory\)/, file);
    assert.match(body, /### 2\.2 Output Style: Caveman \(Always On\)/, file);
    assert.match(body, /### 2\.3 Operating Rules/, file);
    assert.match(body, /\*\*Auto-invoke `grilling-and-planning`\.\*\*/, file);
  }
});

test('plugin dependencies are allowlisted, and install installs companions unless skipped', () => {
  const mp = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'marketplace.json'), 'utf8'));
  const allow = mp.allowCrossMarketplaceDependenciesOn;
  for (const dep of mp.plugins[0].dependencies) assert.ok(allow.includes(dep.marketplace), `${dep.marketplace} not allowlisted`);

  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'cdk-cli-'));
  const run = (...extra) =>
    execFileSync(process.execPath, [path.join(ROOT, 'bin', 'cli.mjs'), 'install', '--target', 'claude', '--dry-run', ...extra], {
      env: { ...process.env, HOME: home, USERPROFILE: home },
    }).toString();

  const out = run();
  assert.match(out, /Companion skills \(4 missing/);
  assert.match(out, /\[dry-run\] npx skills add anthropics\/skills@brand-guidelines -g -a claude-code -y/);
  assert.doesNotMatch(run('--skip-companions'), /Companion skills/);

  // A real (non-dry) install with no terminal must not fetch third-party code unasked.
  const real = execFileSync(process.execPath, [path.join(ROOT, 'bin', 'cli.mjs'), 'install', '--target', 'claude'], {
    env: { ...process.env, HOME: home, USERPROFILE: home },
    stdio: ['pipe', 'pipe', 'pipe'],
  }).toString();
  assert.match(real, /Skipped: no terminal to confirm on\. Re-run with --yes/);
  assert.doesNotMatch(real, /-> Running/);
});

console.log('\nkit upgrade');

/** The §2.1 + §2.2 block: from the 2.1 heading up to (not including) the next heading after 2.2's paragraph. */
function section2Block(body) {
  body = body.replace(/\r\n/g, '\n');
  // The heading at the start of a line, not a mention of it in prose.
  const start = body.search(/^### 2\.1 Skill Usage \(Mandatory\)$/m);
  assert.ok(start >= 0, 'no §2.1 heading');
  const caveman = body.indexOf('### 2.2 Output Style: Caveman (Always On)', start);
  assert.ok(caveman > start, 'no §2.2 heading after §2.1');
  const end = body.indexOf('\n#', caveman + 1);
  const fence = body.indexOf('\n```', caveman);
  const cut = [end, fence].filter((i) => i > 0);
  return body.slice(start, cut.length ? Math.min(...cut) : undefined).replace(/\r\n/g, '\n').trim();
}

test('the §2.1/§2.2 block is identical in rules.md, engineering-standards and kit-upgrade', () => {
  const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
  const canonical = section2Block(read('shared', 'references', 'kit-upgrade.md'));
  assert.equal(section2Block(read('skills', 'bootstrapping-context-docs', 'references', 'rules.md')), canonical, 'rules.md drifted');
  assert.equal(section2Block(read('agents', 'engineering-standards.md')), canonical, 'engineering-standards drifted');
});

test('aligning checks the kit template first, and the drift scan points at it', () => {
  const align = fs.readFileSync(path.join(ROOT, 'skills', 'aligning-context-docs', 'SKILL.md'), 'utf8');
  assert.match(align, /Check the kit template first.*references\/kit-upgrade\.md/s);
  const scan = fs.readFileSync(path.join(ROOT, 'shared', 'references', 'drift-scan.md'), 'utf8');
  assert.ok(scan.indexOf('## First: the kit template') < scan.indexOf('## PRODUCT.md'), 'kit check must come before the doc scans');
  for (const skill of shippedSkills()) {
    assert.ok(fs.existsSync(path.join(ROOT, 'skills', skill, 'references', 'kit-upgrade.md')), `${skill} is missing kit-upgrade.md`);
  }
});

test('kit changelog leads with the package version, and the upgrade skill uses it', () => {
  const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
  const log = fs.readFileSync(path.join(ROOT, 'shared', 'references', 'kit-changelog.md'), 'utf8');
  assert.equal(log.match(/^## (\d+\.\d+\.\d+)$/m)?.[1], version, 'newest kit-changelog entry must equal package.json version');
  const upgrade = fs.readFileSync(path.join(ROOT, 'skills', 'upgrading-context-docs', 'SKILL.md'), 'utf8');
  assert.match(upgrade, /references\/kit-changelog\.md/);
  assert.match(upgrade, /references\/kit-upgrade\.md/);
});

test('every manifest carries the same version', () => {
  const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
  const read = (...p) => JSON.parse(fs.readFileSync(path.join(ROOT, ...p), 'utf8'));
  assert.equal(read('.claude-plugin', 'plugin.json').version, version);
  assert.equal(read('.codex-plugin', 'plugin.json').version, version);
  assert.equal(read('.claude-plugin', 'marketplace.json').plugins[0].version, version);
});

console.log('\nphase 1 runtime (memory, canvas, control-pane, design-lookup)');

test('ensureGitignore adds .context-kit/ idempotently and safeJsonForHtml escapes script breaks', () => {
  const repo = tmpHome();
  fs.writeFileSync(path.join(repo, '.gitignore'), 'node_modules/\n');
  const first = ensureGitignore(repo, { includeSuperpowers: true });
  assert.equal(first.updated, true);
  assert.deepEqual(first.added, ['.context-kit/', '.superpowers/']);
  const second = ensureGitignore(repo, { includeSuperpowers: true });
  assert.equal(second.updated, false);
  assert.equal(safeJsonForHtml({ bad: '</script><script>alert(1)</script>' }).includes('</script>'), false);
  fs.rmSync(repo, { recursive: true, force: true });
});

test('unified memory initializes team context/MEMORY and gitignored sessions, syncs shortcuts, and promotes patterns', () => {
  const repo = tmpHome();
  const initRes = initMemory(repo);
  assert.equal(initRes.created.length, 3);
  assert.match(fs.readFileSync(path.join(repo, '.gitignore'), 'utf8'), /\.context-kit\//);

  rememberEntry(
    { kind: 'pattern', title: 'Token expiry uses seconds', body: 'JWT exp is Unix seconds, not ms.', tags: 'auth,jwt' },
    repo,
  );
  saveSession(
    { task: 'Wire JWT refresh', slice: 'Slice 2', files: 'src/auth.js', next: 'Run auth tests', checks: 'npm test passing' },
    repo,
  );

  const resumed = resumeSession({}, repo);
  assert.equal(resumed.session.task, 'Wire JWT refresh');
  assert.equal(resumed.teamMemory.patterns.length, 1);

  const hits = searchMemory('Unix seconds', {}, repo);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].kind, 'pattern');

  fs.mkdirSync(path.join(repo, 'src'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'src', 'cache.js'), '// shortcut: in-memory map, move to Redis past 1k keys\nexport const m = new Map();\n');
  const synced = syncShortcuts(repo);
  assert.equal(synced.count, 1);
  assert.match(fs.readFileSync(path.join(repo, 'context', 'MEMORY', 'shortcuts.md'), 'utf8'), /src\/cache\.js:1/);

  const promoted = promoteMemory('Token expiry', { to: 'rules' }, repo);
  assert.match(promoted.targetDoc, /RULES\.md/);
  assert.match(fs.readFileSync(path.join(repo, 'context', 'MEMORY', 'patterns.md'), 'utf8'), /promoted -> context\/RULES\.md/);

  fs.rmSync(repo, { recursive: true, force: true });
});

test('canvas parses plan markdown and writes static plan and wireframe HTML into gitignored .context-kit/canvas', () => {
  const repo = tmpHome();
  const planFile = path.join(repo, 'plan.md');
  fs.writeFileSync(
    planFile,
    '# Auth Plan\n\n## Step 1: Middleware\n- [ ] Check token in `src/auth.js`\n- [x] Validate env\n',
  );
  const parsed = parsePlanMarkdown(fs.readFileSync(planFile, 'utf8'));
  assert.equal(parsed.title, 'Auth Plan');
  assert.equal(parsed.sections[0].tasks.length, 2);
  assert.deepEqual(parsed.sections[0].files, ['src/auth.js']);

  const staticPlan = writeStaticCanvas(planFile, { cwd: repo });
  assert.ok(fs.existsSync(staticPlan.htmlPath));
  assert.match(fs.readFileSync(staticPlan.htmlPath, 'utf8'), /Portable Canvas/);

  const wfFile = path.join(repo, 'app.html');
  fs.writeFileSync(wfFile, '<!doctype html><html><body><button id="go">Go</button></body></html>');
  const staticWf = writeStaticCanvas(wfFile, { cwd: repo });
  assert.equal(staticWf.mode, 'wireframe');
  assert.match(fs.readFileSync(staticWf.htmlPath, 'utf8'), /Mobile 390px/);

  fs.rmSync(repo, { recursive: true, force: true });
});

await testAsync('canvas live server enforces key auth and records Approve / Request Changes feedback JSON', async () => {
  const repo = tmpHome();
  const planFile = path.join(repo, 'plan.md');
  fs.writeFileSync(planFile, '# Live Plan\n\n## Step 1\n- [ ] Build endpoint in `src/api.js`\n');

  const srv = await startCanvasServer(planFile, { cwd: repo });
  try {
    const baseUrl = `http://127.0.0.1:${srv.port}`;
    const forbidden = await fetch(baseUrl);
    assert.equal(forbidden.status, 403);

    const page = await fetch(srv.url);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Live Canvas/);

    const waitPromise = srv.waitForFeedback();
    const postRes = await fetch(`${baseUrl}/api/feedback?key=${srv.token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        verdict: 'request-changes',
        summary: 'Split Step 1',
        annotations: [{ targetId: 'task-1', targetLabel: 'Build endpoint', kind: 'change', comment: 'Add validation' }],
      }),
    });
    assert.equal(postRes.status, 200);
    const feedback = await waitPromise;
    assert.equal(feedback.verdict, 'request-changes');
    assert.equal(feedback.annotations.length, 1);
    assert.ok(fs.existsSync(srv.feedbackPath));
  } finally {
    await srv.close();
    fs.rmSync(repo, { recursive: true, force: true });
  }
});

test('pure-read control pane compiles context docs, checklist, memory, shortcuts, and escapes script breaks', () => {
  const repo = tmpHome();
  const paths = resolveKitPaths(repo);
  fs.mkdirSync(path.join(paths.progressDir, 'v1', 'plans'), { recursive: true });
  fs.writeFileSync(path.join(paths.contextDir, 'PRODUCT.md'), '# Product\n**Status:** Approved\n**Revision:** 2\n</script><script>alert(1)</script>\n');
  fs.writeFileSync(path.join(paths.progressDir, 'v1', 'CHECKLIST.md'), '# v1\n## Slice 1\n- [x] Done item\n- [ ] Open item\n## 4. Unsettled\n- Billing deferred\n');
  fs.writeFileSync(path.join(paths.progressDir, 'v1', 'plans', '2026-12-16-init.md'), '# Plan\n- [ ] Step A\n');

  initMemory(repo);
  rememberEntry({ kind: 'decision', title: 'Use SQLite', body: 'Single-node v1.' }, repo);
  saveSession({ task: 'Bootstrap check', next: 'Inspect control pane' }, repo);

  const data = collectControlPaneData(repo);
  assert.equal(data.activeVersion.checklist.doneCount, 1);
  assert.equal(data.activeVersion.checklist.openCount, 1);
  assert.equal(data.memory.decisions.length, 1);
  assert.equal(data.sessions.length, 1);

  const { outPath } = generateControlPane({ cwd: repo });
  const html = fs.readFileSync(outPath, 'utf8');
  assert.match(html, /Pure Read/);
  assert.equal(html.includes('</script><script>alert(1)</script>'), false);
  fs.rmSync(repo, { recursive: true, force: true });
});

test('design-lookup searches palettes, fonts, styles, ux rules, and stacks without Python', () => {
  const res = lookupDesign('fintech dashboard', { limit: 4 });
  assert.ok(res.length > 0);
  assert.equal(res[0].item.id, 'fintech-ledger');
  assert.match(formatDesignLookup(res), /Fintech Slate/);

  const ux = lookupDesign('popover container', { category: 'ux', limit: 3 });
  assert.ok(ux.some((r) => r.item.id === 'native-popover-anchor'));
  assert.throws(() => lookupDesign('x', { category: 'bogus' }), /unknown design category/);
});

test('CLI smoke test runs memory, control-pane, static canvas, and design-lookup', () => {
  const repo = tmpHome();
  const binPath = path.join(ROOT, 'bin', 'cli.mjs');
  const runCli = (args) =>
    execFileSync(process.execPath, [binPath, ...args], { cwd: repo }).toString();

  runCli(['memory', 'init']);
  runCli(['memory', 'remember', '--title', 'CLI pattern', '--body', 'Works end to end']);
  const paneOut = runCli(['control-pane']);
  assert.match(paneOut, /Control pane \(pure read\) generated:/);

  const designJson = JSON.parse(runCli(['design-lookup', 'devtools', '--category', 'palette', '--json']));
  assert.equal(designJson[0].item.id, 'devtools-obsidian');

  fs.writeFileSync(path.join(repo, 'p.md'), '# P\n## S\n- [ ] Task\n');
  const canvasJson = JSON.parse(runCli(['canvas', 'p.md', '--static', '--json']));
  assert.equal(canvasJson.mode, 'plan');
  assert.ok(fs.existsSync(canvasJson.htmlPath));

  fs.rmSync(repo, { recursive: true, force: true });
});

console.log('\nsuper-skills integrity & audit regression checks');

test('all 7 super-skills stay under 8 KB, have zero broken references/ links, and use portable npx context-docs-kit', () => {
  const superSkills = [
    'grilling-and-planning',
    'engineering-craft',
    'frontend-craft',
    'comms-and-prose',
    'unified-memory',
    'mcp-engineering',
    'skill-authoring',
  ];
  for (const name of superSkills) {
    const dir = path.join(ROOT, 'skills', name);
    const skillPath = path.join(dir, 'SKILL.md');
    const body = fs.readFileSync(skillPath, 'utf8');
    const bytes = Buffer.byteLength(body, 'utf8');
    assert.ok(bytes <= 8192, `${name}/SKILL.md is ${bytes} bytes (> 8 KB Codex cap)`);
    assert.ok(!body.includes('node bin/cli.mjs'), `${name}/SKILL.md must use npx context-docs-kit, not node bin/cli.mjs`);

    for (const m of body.matchAll(/references\/([a-zA-Z0-9._-]+\.md)/g)) {
      const refPath = path.join(dir, 'references', m[1]);
      assert.ok(fs.existsSync(refPath), `${name}/SKILL.md links to missing references/${m[1]}`);
    }
  }
});

test('memory supports supersede, validate, stale filtering, trust notice, cross-harness routing, and ponytail no-trigger detection', () => {
  const repo = tmpHome();
  initMemory(repo);
  rememberEntry({ kind: 'pattern', title: 'Old Cache Rule', body: 'Uses local LRU map.' }, repo);
  rememberEntry({ kind: 'pattern', title: 'Auth Header Rule', body: 'Bearer token required.' }, repo);

  supersedeMemory('Old Cache Rule', { by: 'Redis Cache Rule', reason: 'multi-node' }, repo);
  validateMemory('Auth Header Rule', repo);

  // Default search hides superseded entries; includeStale reveals them
  assert.equal(searchMemory('local LRU', {}, repo).length, 0);
  assert.equal(searchMemory('local LRU', { includeStale: true }, repo).length, 1);

  saveSession({ task: 'Handoff test', from: 'codex', target: 'claude', next: 'Run e2e' }, repo);
  const resumed = resumeSession({}, repo);
  assert.equal(resumed.trustNotice, MEMORY_TRUST_NOTICE);
  assert.equal(resumed.session.from, 'codex');
  assert.equal(resumed.session.target, 'claude');
  assert.equal(resumed.teamMemory.patterns.length, 1);
  assert.equal(resumed.teamMemory.staleCount, 1);

  // Shortcut + legacy ponytail comment scanning with no-trigger rot risk detection
  fs.mkdirSync(path.join(repo, 'src'), { recursive: true });
  fs.writeFileSync(
    path.join(repo, 'src', 'a.js'),
    '// shortcut: in-memory map, move to Redis past 1k keys\n// ponytail: quick hack\nexport const x = 1;\n',
  );
  const synced = syncShortcuts(repo);
  assert.equal(synced.count, 2);
  assert.equal(synced.noTriggerCount, 1);
  const ledger = fs.readFileSync(path.join(repo, 'context', 'MEMORY', 'shortcuts.md'), 'utf8');
  assert.match(ledger, /2 markers, 1 with no trigger/);
  assert.match(ledger, /no-trigger/);

  fs.rmSync(repo, { recursive: true, force: true });
});

await testAsync('canvas extracts mermaid diagrams, supports live-reload /api/version, and two-way /api/chat + --reply', async () => {
  const repo = tmpHome();
  const planFile = path.join(repo, 'plan.md');
  fs.writeFileSync(
    planFile,
    '# Diagram Plan\n\n## Flow\n```mermaid\ngraph LR\n  A[Client] --> B[API]\n```\n- [ ] Wire route\n',
  );

  const parsed = parsePlanMarkdown(fs.readFileSync(planFile, 'utf8'));
  assert.equal(parsed.sections[0].diagrams.length, 1);
  assert.match(parsed.sections[0].diagrams[0], /A\[Client\] --> B\[API\]/);

  const srv = await startCanvasServer(planFile, { cwd: repo });
  try {
    const base = `http://127.0.0.1:${srv.port}`;
    const pageHtml = await (await fetch(`${base}/?key=${srv.token}`)).text();
    assert.ok(!/window\.location\.reload/.test(pageHtml), 'live-reload must update in place without window.location.reload');
    assert.match(pageHtml, /syncLiveState/, 'live-reload must fetch /api/state in place');
    assert.match(pageHtml, /sessionStorage/, 'draft pins must be persisted in sessionStorage');

    const v1 = (await (await fetch(`${base}/api/version?key=${srv.token}`)).json()).version;
    appendCanvasReply(planFile, 'Looks good, split step 2.', { cwd: repo });
    const chatRes = await (await fetch(`${base}/api/chat?key=${srv.token}`)).json();
    assert.equal(chatRes.messages.length, 1);
    assert.equal(chatRes.messages[0].role, 'assistant');
    const v2 = (await (await fetch(`${base}/api/version?key=${srv.token}`)).json()).version;
    assert.notEqual(v1, v2, 'version must change after reply/file update');

    const postRes = await fetch(`${base}/api/chat?key=${srv.token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'user',
        text: 'Can we move auth to step 1?',
        annotations: [{ targetId: 'sec-1-flow', targetLabel: 'Flow', kind: 'change', comment: 'Reorder step' }],
      }),
    });
    assert.equal(postRes.status, 200);
    const woken = await srv.waitForFeedback();
    assert.equal(woken.verdict, 'chat');
    assert.equal(woken.message.text, 'Can we move auth to step 1?');
    assert.equal(woken.annotations.length, 1);
    assert.equal(woken.chat.length, 2);
  } finally {
    await srv.close();
    fs.rmSync(repo, { recursive: true, force: true });
  }
});

test('design-lookup supports chart, icon, rtl categories, --rtl flag, and persistDesignLookup', () => {
  const repo = tmpHome();
  const charts = lookupDesign('timeseries dashboard', { category: 'chart', limit: 2 });
  assert.ok(charts.length > 0 && charts[0].category === 'chart');
  const icons = lookupDesign('svg stroke', { category: 'icon', limit: 2 });
  assert.ok(icons.length > 0 && icons[0].category === 'icon');
  const withRtl = lookupDesign('fintech dashboard', { limit: 2, rtl: true });
  assert.ok(withRtl.some((r) => r.category === 'rtl'));
  const persisted = persistDesignLookup('fintech dashboard', withRtl, { cwd: repo });
  assert.ok(fs.existsSync(persisted.outPath));
  fs.rmSync(repo, { recursive: true, force: true });
});

test('design-lookup --brief synthesizes a full design system brief and persists cleanly', () => {
  const repo = tmpHome();
  const brief = synthesizeDesignBrief('cafe hospitality booking', { rtl: true });
  assert.equal(brief.businessKind, 'place');
  assert.equal(brief.palette.id, 'hospitality-linen');
  assert.ok(brief.font && brief.style && brief.stack && brief.ux.length >= 3);
  assert.ok(brief.rtl.length >= 2);
  const md = formatDesignBrief(brief);
  assert.match(md, /Design System Brief/);
  assert.match(md, /Taste Dials/);

  const saved = persistDesignBrief('cafe hospitality booking', brief, { cwd: repo });
  assert.ok(fs.existsSync(saved.outPath));

  const binPath = path.join(ROOT, 'bin', 'cli.mjs');
  const cliBrief = JSON.parse(
    execFileSync(process.execPath, [binPath, 'design-lookup', 'fintech react dashboard', '--brief', '--json'], {
      cwd: repo,
    }).toString(),
  );
  assert.equal(cliBrief.palette.id, 'fintech-ledger');
  assert.equal(cliBrief.stack.id, 'react-nextjs-tailwind');
  fs.rmSync(repo, { recursive: true, force: true });
});

test('ui-check catches craft/a11y/anti-slop defects and passes clean UI files', () => {
  const repo = tmpHome();
  fs.mkdirSync(path.join(repo, 'src'), { recursive: true });
  fs.writeFileSync(
    path.join(repo, 'src', 'bad.html'),
    '<div style="height: 100vh; color: #D97757; transition: all 0.2s"><img src="a.png"><p>Lorem ipsum</p><a href="https://example.com" target="_blank">x</a></div>\n',
  );
  fs.writeFileSync(
    path.join(repo, 'src', 'bad.css'),
    'button:focus { outline: none; }\n.x { color: red !important; }\n',
  );
  const report = runUiCheck('src', { cwd: repo });
  assert.equal(report.filesScanned, 2);
  assert.ok(report.errors >= 3, `expected >=3 errors, got ${report.errors}`);
  assert.ok(report.warnings >= 4, `expected >=4 warnings, got ${report.warnings}`);
  const ruleIds = new Set(report.findings.map((f) => f.rule));
  assert.ok(ruleIds.has('no-lorem-ipsum'));
  assert.ok(ruleIds.has('no-img-missing-alt'));
  assert.ok(ruleIds.has('no-unreplaced-outline-none'));
  assert.ok(ruleIds.has('no-100vh-mobile'));
  assert.ok(ruleIds.has('no-transition-all'));
  assert.ok(ruleIds.has('no-terracotta-ai-default'));
  assert.match(formatUiCheck(report), /\[ERROR\]/);

  fs.mkdirSync(path.join(repo, 'clean'), { recursive: true });
  fs.writeFileSync(
    path.join(repo, 'clean', 'good.html'),
    '<main style="min-height: 100dvh"><img src="a.png" alt="Product preview"><p>Real copy</p></main>\n',
  );
  const binPath = path.join(ROOT, 'bin', 'cli.mjs');
  const cleanJson = JSON.parse(
    execFileSync(process.execPath, [binPath, 'ui-check', 'clean', '--json'], { cwd: repo }).toString(),
  );
  assert.equal(cleanJson.errors, 0);
  assert.equal(cleanJson.warnings, 0);
  fs.rmSync(repo, { recursive: true, force: true });
});

test('frontend-craft ships all 5 deep progressive-disclosure playbooks with zero external impeccable delegation', () => {
  const dir = path.join(ROOT, 'skills', 'frontend-craft', 'references');
  for (const file of [
    'craft-floor.md',
    'design-process.md',
    'steer-and-enhance.md',
    'impeccable-audit.md',
    'modern-web-platform.md',
  ]) {
    const full = path.join(dir, file);
    assert.ok(fs.existsSync(full), `missing frontend-craft reference: ${file}`);
  }
  const skillMd = fs.readFileSync(path.join(ROOT, 'skills', 'frontend-craft', 'SKILL.md'), 'utf8');
  assert.ok(!/delegate.*impeccable/i.test(skillMd), 'frontend-craft must be self-contained and not delegate to external impeccable');
});

test('canvas --mode variants supports directory and JSON manifests for side-by-side UI comparison', () => {
  const repo = tmpHome();
  const varDir = path.join(repo, 'hero-variants');
  fs.mkdirSync(varDir, { recursive: true });
  fs.writeFileSync(path.join(varDir, 'a-editorial.html'), '<main><h1>Variant A</h1></main>');
  fs.writeFileSync(path.join(varDir, 'b-workbench.html'), '<main><h1>Variant B</h1></main>');

  const resDir = writeStaticCanvas(varDir, { cwd: repo, mode: 'variants' });
  assert.equal(resDir.mode, 'variants');
  assert.equal(resDir.variants.length, 2);
  const htmlDir = fs.readFileSync(resDir.htmlPath, 'utf8');
  assert.match(htmlDir, /Compare Grid/);
  assert.match(htmlDir, /Pick Winner/);
  assert.match(htmlDir, /Variant A/);

  const manifestPath = path.join(repo, 'variants.json');
  fs.writeFileSync(
    manifestPath,
    JSON.stringify({
      title: 'Pricing Variants',
      variants: [
        { id: 'v1', label: 'Tiered Grid', file: 'hero-variants/a-editorial.html' },
        { id: 'v2', label: 'Single Focus', html: '<section><h2>Focus</h2></section>' },
      ],
    }),
  );
  const binPath = path.join(ROOT, 'bin', 'cli.mjs');
  const cliOut = JSON.parse(
    execFileSync(process.execPath, [binPath, 'canvas', 'variants.json', '--static', '--json'], { cwd: repo }).toString(),
  );
  assert.equal(cliOut.mode, 'variants');
  assert.ok(fs.existsSync(cliOut.htmlPath));
  fs.rmSync(repo, { recursive: true, force: true });
});

test('syncSkills tracks added/updated/removed skills, flags unrouted custom skills, and emits rereadPaths', () => {
  const repo = tmpHome();
  const skillDir = (name) => path.join(repo, '.agents', 'skills', name);
  fs.mkdirSync(skillDir('grilling-and-planning'), { recursive: true });
  fs.writeFileSync(
    path.join(skillDir('grilling-and-planning'), 'SKILL.md'),
    '---\nname: grilling-and-planning\ndescription: Grill and plan.\n---\n# Grill\n',
  );
  fs.mkdirSync(skillDir('custom-deploy'), { recursive: true });
  fs.writeFileSync(
    path.join(skillDir('custom-deploy'), 'SKILL.md'),
    '---\nname: custom-deploy\ndescription: Deploy workflow.\n---\n# Deploy\n',
  );
  fs.mkdirSync(path.join(repo, 'context'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'context', 'RULES.md'), '# Rules\n');
  fs.writeFileSync(path.join(repo, 'AGENTS.md'), '# Repo\n<!-- context-docs-kit:version 2.3.0 -->\n');

  const first = syncSkills({ cwd: repo });
  assert.equal(first.counts.total, 2);
  assert.deepEqual(first.diff.added, ['custom-deploy', 'grilling-and-planning']);
  assert.deepEqual(first.unroutedCustomSkills, ['custom-deploy']);
  assert.equal(first.needsTemplateUpgrade, true);
  assert.equal(first.rereadPaths.length, 2);

  // Second run with no edits has empty rereadPaths
  const second = syncSkills({ cwd: repo });
  assert.deepEqual(second.rereadPaths, []);
  assert.equal(second.diff.unchanged.length, 2);

  // Editing one skill surfaces only that skill in rereadPaths
  fs.writeFileSync(
    path.join(skillDir('custom-deploy'), 'SKILL.md'),
    '---\nname: custom-deploy\ndescription: Deploy workflow v2.\n---\n# Deploy v2\n',
  );
  const third = syncSkills({ cwd: repo });
  assert.deepEqual(third.diff.updated, ['custom-deploy']);
  assert.deepEqual(third.rereadPaths, ['.agents/skills/custom-deploy/SKILL.md']);

  // --all returns all skills even when unchanged
  const fourth = syncSkills({ cwd: repo, all: true });
  assert.equal(fourth.rereadPaths.length, 2);
  assert.match(formatSyncSkillsReport(fourth), /Re-read from disk in this session:/);

  // Removing a skill records removal
  fs.rmSync(skillDir('custom-deploy'), { recursive: true, force: true });
  const fifth = syncSkills({ cwd: repo });
  assert.deepEqual(fifth.diff.removed, ['custom-deploy']);

  // CLI sync-skills --apply --json + --pull --dry-run
  const binPath = path.join(ROOT, 'bin', 'cli.mjs');
  const cliOut = JSON.parse(
    execFileSync(process.execPath, [binPath, 'sync-skills', '--apply', '--json'], { cwd: repo }).toString(),
  );
  assert.equal(cliOut.counts.core, CORE_SKILLS.length);
  assert.equal(cliOut.missingCore.length, 0);

  const pullDry = execFileSync(process.execPath, [binPath, 'sync-skills', '--pull', '--dry-run'], { cwd: repo }).toString();
  assert.match(pullDry, /\[dry-run\] npx --yes skills add gbcstro\/context-docs-kit/);
  assert.match(pullDry, /\[dry-run\] npx --yes skills update -p -y/);

  fs.rmSync(repo, { recursive: true, force: true });
});

test('vN/CHECKLIST.md template focuses on product use cases with simple setup lines and no file citations', () => {
  const history = fs.readFileSync(path.join(ROOT, 'shared', 'references', 'history-discipline.md'), 'utf8');
  const templateStart = history.indexOf('# <Project> — v1');
  const templateEnd = history.indexOf('```', templateStart);
  assert.ok(templateStart > 0 && templateEnd > templateStart, 'missing v1 checklist template');
  const template = history.slice(templateStart, templateEnd);

  assert.match(template, /### Product features/);
  assert.match(template, /### Setup & foundation/);
  assert.match(template, /\*\*Use case:\*\*/);
  assert.match(template, /\*\*How it works:\*\*/);
  assert.doesNotMatch(template, /Source:/);
  assert.doesNotMatch(template, /\b(PRODUCT|ARCHITECTURE|SCHEMA|DESIGN|RULES)\.md\b/);
  assert.doesNotMatch(template, /Recorded in:/);
  assert.match(history, /No test items in the checklist\./);
  assert.match(history, /E2E tests/);
  assert.match(
    fs.readFileSync(path.join(ROOT, 'skills', 'bootstrapping-context-docs', 'references', 'wiring.md'), 'utf8'),
    /Adding test items\./,
  );
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
