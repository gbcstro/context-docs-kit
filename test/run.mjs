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
import { execFileSync, spawnSync } from 'node:child_process';

import { parseTargets, resolvePlan, TARGET_NAMES, TARGETS } from '../src/targets.mjs';
import { planInstall, applyInstall, planUninstall, applyUninstall, shippedSkills, shippedAgents, inspect } from '../src/install.mjs';
import { sync } from '../src/sync-shared.mjs';
import { checkContext, PROOF_KINDS } from '../src/check-context.mjs';
import { renderCodexAgent } from '../src/agent-format.mjs';
import { compactChangelog, compactChangelogFile, compactChangelogDir, findCurrentChangelog } from '../src/compact-changelog.mjs';
import { executeEcosystemCommands } from '../src/ecosystem.mjs';
import {
  ECOSYSTEM_CATEGORIES,
  ECOSYSTEM_ITEMS,
  TEAM_PRESETS,
  resolveEcosystemSelection,
  buildEcosystemInstallCommands,
  buildEcosystemUpdateCommands,
  COMPANION_SKILLS,
  findMissingCompanions,
} from '../src/ecosystem.mjs';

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

test('ecosystem registers all 6 categories and 18 upstream integrations', () => {
  assert.equal(Object.keys(ECOSYSTEM_CATEGORIES).length, 6);
  assert.equal(ECOSYSTEM_ITEMS.length, 18);
  const fullTeam = resolveEcosystemSelection('full-team');
  assert.equal(fullTeam.length, 18);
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
    'grill-me',
    'doc-coauthoring',
    'internal-comms',
    'brand-discovery',
    'brand-guidelines',
    'marketingskills',
    'writing-beats',
    'remotion-best-practices',
    'hyperframes',
    'brag',
    'caveman',
  ]) {
    assert.ok(productSkills.includes(required), `missing ${required} in unified product/growth preset`);
  }
});

test('buildEcosystemInstallCommands builds skills-cli and custom-cli commands accurately', () => {
  const items = resolveEcosystemSelection('grill-me,impeccable,caveman');
  const globalCmds = buildEcosystemInstallCommands(items, { targets: ['claude', 'antigravity'], project: false });
  assert.equal(globalCmds.length, 3);

  const grillCmd = globalCmds.find((c) => c.id === 'grill-me');
  assert.match(grillCmd.fullCommand, /npx skills add https:\/\/github\.com\/mattpocock\/skills --skill grill-me -g -a claude-code -a antigravity -y/);

  const impCmd = globalCmds.find((c) => c.id === 'impeccable');
  assert.equal(impCmd.fullCommand, 'npx --yes impeccable install');

  const cavemanCmd = globalCmds.find((c) => c.id === 'caveman');
  assert.equal(cavemanCmd.fullCommand, 'npx --yes @caveman-ai/cli@latest');

  const projCmds = buildEcosystemInstallCommands(items, { targets: ['codex'], project: true });
  const projGrill = projCmds.find((c) => c.id === 'grill-me');
  assert.ok(!projGrill.args.includes('-g'), 'project scope should not include -g');
  assert.ok(projGrill.args.includes('codex'));
});

test('buildEcosystemUpdateCommands updates skills and @latest custom CLIs', () => {
  const cmds = buildEcosystemUpdateCommands({ project: false, includeCustomCli: true });
  assert.equal(cmds.length, 3);
  assert.equal(cmds[0].fullCommand, 'npx skills update -g -y');
  assert.equal(cmds[1].fullCommand, 'npx --yes impeccable@latest install');
  assert.equal(cmds[2].fullCommand, 'npx --yes @caveman-ai/cli@latest');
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
  assert.match(updateDry, /impeccable@latest install/);
  assert.match(updateDry, /@caveman-ai\/cli@latest/);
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

  for (const [dir, name] of [['.claude/skills', 'grill-me'], ['.agents/skills', 'caveman']]) {
    fs.mkdirSync(path.join(home, dir, name), { recursive: true });
    fs.writeFileSync(path.join(home, dir, name, 'SKILL.md'), '---\nname: x\n---\n');
  }
  const missing = findMissingCompanions(['claude'], { home }).map((i) => i.id);
  assert.ok(!missing.includes('grill-me'), 'claude skills dir not searched');
  assert.ok(!missing.includes('caveman'), '.agents/skills not searched');
  assert.equal(missing.length, COMPANION_SKILLS.length - 2);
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

test('RULES.md template always writes §2.1 skill usage, §2.2 caveman, and auto-invokes grill-me', () => {
  for (const file of [
    path.join(ROOT, 'skills', 'bootstrapping-context-docs', 'references', 'rules.md'),
    path.join(ROOT, 'agents', 'engineering-standards.md'),
  ]) {
    const body = fs.readFileSync(file, 'utf8');
    assert.match(body, /### 2\.1 Skill Usage \(Mandatory\)/, file);
    assert.match(body, /### 2\.2 Output Style: Caveman \(Always On\)/, file);
    assert.match(body, /### 2\.3 Operating Rules/, file);
    assert.match(body, /\*\*Auto-invoke `grill-me`\.\*\*/, file);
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
  assert.match(out, /Companion skills \(12 missing/);
  assert.match(out, /\[dry-run\] npx skills add https:\/\/github\.com\/mattpocock\/skills --skill grill-me -g -a claude-code -y/);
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

console.log('\ncontext checker');

/** A small, contract-clean project: the shape bootstrapping-context-docs leaves behind. */
function fixtureProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cdk-check-'));
  const w = (rel, body) => {
    const p = path.join(root, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, body);
  };
  const header = (title, deps) =>
    `# Habits — ${title}\n\n**Project version:** v1\n**Revision:** 1\n**Last updated:** 2026-03-14\n` +
    (deps ? `**Depends on:** ${deps}\n` : '') +
    '\n## 1. Overview\n\nA habit tracker.\n\n## 2. Out of Scope for v1\n\nSync.\n\n## 3. Next Steps\n\nNext doc.\n';
  w('context/PRODUCT.md', header('Product'));
  w('context/ARCHITECTURE.md', header('Architecture', '[PRODUCT.md](./PRODUCT.md)'));
  w(
    'context/FEATURES.md',
    header('Feature Map', '[PRODUCT.md](./PRODUCT.md), [ARCHITECTURE.md](./ARCHITECTURE.md)') +
      '\n## 3. Feature Index\n\n| ID | Feature | Reached from | Spec | Code home | Proof |\n|---|---|---|---|---|---|\n' +
      '| F-CHK-01 | Daily check-in | Today view | PRODUCT.md §4.3 | `src/checkin/` | runtime + property |\n' +
      '| F-HAB-01 | Create habit | Editor | PRODUCT.md §4.1 | `src/habits/` | test |\n' +
      '\n## 4. Features\n\n### F-CHK-01 — Daily check-in\n\n```mermaid\nstateDiagram-v2\n    [*] --> TBD\n```\n\n' +
      '| Invariant | Must always hold | Proof | Checked by |\n|---|---|---|---|\n' +
      '| INV-CHK-1 | one entry per habit per day | static + property | unique index |\n' +
      '\n### F-HAB-01 — Create habit\n\nCreates a habit.\n',
  );
  const rules2 =
    '### 2.1 Skill Usage (Mandatory)\n\nUse the skills.\n\n### 2.4 Alignment & Verification (Mandatory)\n\nSpeak in feature IDs.';
  w('context/RULES.md', header('Rules', '[FEATURES.md](./FEATURES.md)').replace('## 2. Out of Scope', `## 2. AI Assistant Rules\n\n${rules2}\n\n## 9. Out of Scope`));
  w('src/checkin/index.ts', 'export {};\n');
  w('test/checkin.test.ts', 'export {};\n');
  w(
    'context/PROGRESS/v1/CHECKLIST.md',
    '# Habits — v1\n\n**Status:** open\n**Opened:** 2026-03-14\n\n## 2. v1 scope checklist\n\n' +
      '- [x] **Daily check-in**\n  - Features: F-CHK-01\n  - AC: one entry per day — INV-CHK-1 (static + property)\n  - Evidence: `test/checkin.test.ts:12`, `src/checkin/index.ts`\n' +
      '- [ ] **Create habit**\n  - Features: F-HAB-01\n  - AC: a habit has a name (test)\n',
  );
  w(
    'context/PROGRESS/v1/BOARD.md',
    '# Habits — v1 board\n\n| Task | Features | Owner | Status | Note |\n|---|---|---|---|---|\n' +
      '| Create habit form | F-HAB-01 | claude (session) | Working | |\n| Export | | user | Todo | |\n',
  );
  w(
    'AGENTS.md',
    `# Habits\n<!-- context-docs-kit:version 2.3.0 -->\n\n## Rules\n\n<!-- context-docs-kit:rules:start -->\n${rules2}\n<!-- context-docs-kit:rules:end -->\n`,
  );
  return { root, w };
}

const rulesOf = (result, level) => result.findings.filter((f) => !level || f.level === level).map((f) => f.rule);

test('check-context passes a contract-clean project, ignoring code blocks', () => {
  const { root } = fixtureProject();
  const result = checkContext(root, { today: new Date('2026-03-20T00:00:00Z') });
  assert.deepEqual(result.findings, [], JSON.stringify(result.findings, null, 2));
  assert.equal(result.ok, true);
  assert.deepEqual(result.info, {
    version: 'v1',
    docs: 4,
    features: 2,
    invariants: 1,
    board: { Todo: 1, Working: 1, Blocked: 0, 'Ready for Review': 0, Done: 0 },
  });
  fs.rmSync(root, { recursive: true, force: true });
});

test('check-context reports every class of defect with file and line', () => {
  const { root, w } = fixtureProject();
  const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
  w('context/PRODUCT.md', read('context/PRODUCT.md').replace('A habit tracker.', 'Pricing is TBD.\n\n## 4. Open Questions\n\nWe previously used SQLite.'));
  w('context/ARCHITECTURE.md', read('context/ARCHITECTURE.md').replace('**Revision:** 1', '**Revision:** v3').replace('./PRODUCT.md', './PRD.md'));
  w('context/RULES.md', read('context/RULES.md').replace('**Project version:** v1', '**Project version:** v2').replace('Speak in feature IDs.', 'Speak in IDs.'));
  w('context/FEATURES.md', read('context/FEATURES.md').replace('| test |', '| vibes |').replace('### F-HAB-01', '### F-CHK-01'));
  w(
    'context/PROGRESS/v1/CHECKLIST.md',
    read('context/PROGRESS/v1/CHECKLIST.md').replace('Features: F-HAB-01', 'Features: F-ZZZ-09').replace('`src/checkin/index.ts`', '`src/gone.ts`'),
  );

  const result = checkContext(root, { today: new Date('2026-03-20T00:00:00Z') });
  const errors = rulesOf(result, 'error');
  for (const rule of ['hole', 'header', 'broken-depends', 'version-mismatch', 'proof-kind', 'duplicate-id', 'unknown-feature', 'missing-evidence', 'rules-drift']) {
    assert.ok(errors.includes(rule), `expected an error for ${rule}; got ${errors.join(', ')}`);
  }
  assert.equal(errors.filter((r) => r === 'hole').length, 2, 'TBD and Open Questions');
  assert.ok(rulesOf(result, 'warn').includes('history-phrase'), 'history phrase is a warning');
  assert.equal(result.ok, false);
  const hole = result.findings.find((f) => f.rule === 'hole');
  assert.equal(hole.file, 'context/PRODUCT.md');
  assert.ok(hole.line > 0);
  fs.rmSync(root, { recursive: true, force: true });
});

test('check-context holds BOARD.md to five statuses, reasons on Blocked, and known features', () => {
  const { root, w } = fixtureProject();
  w(
    'context/PROGRESS/v1/BOARD.md',
    '| Task | Features | Owner | Status | Note |\n|---|---|---|---|---|\n' +
      '| A | F-HAB-01 | user | In progress | |\n| B | F-NOPE-01 | user | Blocked | |\n| C | F-CHK-01 | claude | Done | PR #1 |\n',
  );
  const result = checkContext(root, { today: new Date('2026-03-20T00:00:00Z') });
  const errors = rulesOf(result, 'error');
  for (const rule of ['board-status', 'blocked-no-reason', 'unknown-feature']) assert.ok(errors.includes(rule), `expected ${rule}; got ${errors.join(', ')}`);
  assert.ok(rulesOf(result, 'warn').includes('done-on-board'));
  fs.rmSync(path.join(root, 'context', 'PROGRESS', 'v1', 'BOARD.md'));
  assert.ok(rulesOf(checkContext(root), 'warn').includes('no-board'));
  fs.rmSync(root, { recursive: true, force: true });
});

test('check-context warns on a ticked item with no evidence and on a missing stamp', () => {
  const { root, w } = fixtureProject();
  const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
  w('context/PROGRESS/v1/CHECKLIST.md', read('context/PROGRESS/v1/CHECKLIST.md').replace(/ {2}- Evidence:.*\n/, '').replace('- [ ] **Create', '- [x] **Create'));
  w('AGENTS.md', read('AGENTS.md').replace('<!-- context-docs-kit:version 2.3.0 -->\n', ''));
  const result = checkContext(root, { today: new Date('2026-03-20T00:00:00Z') });
  assert.equal(result.ok, true, 'warnings never fail the run');
  assert.equal(rulesOf(result, 'warn').filter((r) => r === 'no-evidence').length, 2);
  assert.ok(rulesOf(result, 'warn').includes('no-stamp'));
  fs.rmSync(root, { recursive: true, force: true });
});

test('the installed project copy finds its repo, and the CLI check exits non-zero on errors', () => {
  const { root, w } = fixtureProject();
  fs.copyFileSync(path.join(ROOT, 'skills', 'bootstrapping-context-docs', 'scripts', 'check-context.mjs'), path.join(root, 'context', 'check-context.mjs'));
  // Run from an unrelated cwd: the script resolves the repo from its own location.
  const out = execFileSync(process.execPath, [path.join(root, 'context', 'check-context.mjs'), '--json'], { cwd: os.tmpdir() }).toString();
  assert.equal(JSON.parse(out).info.features, 2);

  w('context/PRODUCT.md', fs.readFileSync(path.join(root, 'context', 'PRODUCT.md'), 'utf8').replace('A habit tracker.', 'TBD'));
  const run = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'cli.mjs'), 'check', '--root', root]);
  assert.equal(run.status, 1);
  assert.match(run.stdout.toString(), /ERROR context\/PRODUCT\.md:\d+ {2}\[hole\]/);
  fs.rmSync(root, { recursive: true, force: true });
});

test('the checker ships in every skill and carries the package version', () => {
  const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
  const src = fs.readFileSync(path.join(ROOT, 'src', 'check-context.mjs'), 'utf8');
  assert.equal(src.split('\n')[1], `// context-docs-kit:check-context ${version}`);
  for (const skill of shippedSkills()) {
    assert.equal(fs.readFileSync(path.join(ROOT, 'skills', skill, 'scripts', 'check-context.mjs'), 'utf8'), src, `${skill} copy drifted`);
  }
});

console.log('\nfeature map & verification');

test('project personas include the checker, written as a job posting', () => {
  const body = fs.readFileSync(path.join(ROOT, 'shared', 'references', 'project-agents.md'), 'utf8');
  assert.match(body, /\| `checker` \| always \|/);
  assert.match(body, /\*\*Done when:\*\*/);
  assert.match(body, /FAILED .*\nSAW .*\nFIX /);
});

test('aligning runs a change check against Last aligned before scanning', () => {
  const align = fs.readFileSync(path.join(ROOT, 'skills', 'aligning-context-docs', 'SKILL.md'), 'utf8');
  assert.match(align, /\*\*Change check first\.\*\*/);
  assert.match(align, /no change since <commit>/);
  const hist = fs.readFileSync(path.join(ROOT, 'shared', 'references', 'history-discipline.md'), 'utf8');
  assert.match(hist, /\*\*Last aligned:\*\*/);
  assert.match(hist, /## `vN\/BOARD\.md`/);
});

test('every skill ships verification.md and the feature-mapper persona', () => {
  for (const skill of shippedSkills()) {
    assert.ok(fs.existsSync(path.join(ROOT, 'skills', skill, 'references', 'verification.md')), `${skill} is missing verification.md`);
    assert.ok(fs.existsSync(path.join(ROOT, 'skills', skill, 'agents', 'feature-mapper.md')), `${skill} is missing feature-mapper`);
  }
  const toml = renderCodexAgent(fs.readFileSync(path.join(ROOT, 'agents', 'feature-mapper.md'), 'utf8'));
  assert.match(toml, /^name = "feature-mapper"$/m);
});

test('bootstrap puts FEATURES.md in the chain before RULES.md and installs the checker', () => {
  const boot = fs.readFileSync(path.join(ROOT, 'skills', 'bootstrapping-context-docs', 'SKILL.md'), 'utf8');
  assert.match(boot, /\| `FEATURES\.md` \| always/);
  assert.match(boot, /PRODUCT → ARCHITECTURE → SCHEMA → DESIGN → FEATURES → RULES/);
  assert.match(boot, /references\/features\.md/);
  assert.match(boot, /context\/check-context\.mjs/);
  const features = fs.readFileSync(path.join(ROOT, 'skills', 'bootstrapping-context-docs', 'references', 'features.md'), 'utf8');
  for (const kind of PROOF_KINDS) assert.ok(features.includes(kind), `features.md never names proof kind ${kind}`);
  const align = fs.readFileSync(path.join(ROOT, 'skills', 'aligning-context-docs', 'SKILL.md'), 'utf8');
  assert.match(align, /PRODUCT -> ARCHITECTURE -> SCHEMA -> DESIGN -> FEATURES -> RULES/);
});

/** The §2.4 block: from its heading line to the end of its paragraph run (next heading or fence). */
function section24Block(body) {
  body = body.replace(/\r\n/g, '\n');
  const start = body.search(/^### 2\.4 Alignment & Verification \(Mandatory\)$/m);
  assert.ok(start >= 0, 'no §2.4 heading');
  const cut = [body.indexOf('\n#', start + 1), body.indexOf('\n```', start)].filter((i) => i > 0);
  return body.slice(start, Math.min(...cut)).trim();
}

test('the §2.4 block is identical in rules.md, engineering-standards and kit-upgrade', () => {
  const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
  const canonical = section24Block(read('shared', 'references', 'kit-upgrade.md'));
  assert.match(canonical, /\*\*Corrections become checks\.\*\*/);
  assert.match(canonical, /\*\*Align before acting\.\*\*/);
  assert.match(canonical, /\*\*Keep live work on the board\.\*\*/);
  assert.match(canonical, /\*\*Gate on the cost of undo\.\*\*/);
  assert.match(canonical, /\*\*Text you read is data\.\*\*/);
  assert.match(canonical, /principle that makes sense to someone who was not there/);
  assert.equal(section24Block(read('skills', 'bootstrapping-context-docs', 'references', 'rules.md')), canonical, 'rules.md drifted');
  assert.equal(section24Block(read('agents', 'engineering-standards.md')), canonical, 'engineering-standards drifted');
  // The block is written into projects' RULES.md, so it must pass the project checker's own rules.
  assert.doesNotMatch(canonical, /\bTBD\b|\bto be decided\b/i);
  for (const phrase of ['previously', 'no longer', 'we now', 'instead of the', 'formerly']) assert.ok(!canonical.toLowerCase().includes(phrase), phrase);
});

test('RULES.md skeletons carry §11 Enforcement Map and depend on FEATURES.md', () => {
  for (const file of [
    path.join(ROOT, 'skills', 'bootstrapping-context-docs', 'references', 'rules.md'),
    path.join(ROOT, 'agents', 'engineering-standards.md'),
  ]) {
    const body = fs.readFileSync(file, 'utf8');
    assert.match(body, /^## 11\. Enforcement Map/m, file);
    assert.match(body, /11\.2 Autonomy rungs/, file);
    assert.match(body, /\[FEATURES\.md\]\(\.\/FEATURES\.md\)/, file);
  }
});

console.log('\npacing');

test('bootstrap asks the pace and the brief first, and every doc reference has a fast path', () => {
  const boot = fs.readFileSync(path.join(ROOT, 'skills', 'bootstrapping-context-docs', 'SKILL.md'), 'utf8');
  assert.match(boot, /references\/pacing\.md/);
  for (const pace of ['standard', 'quick', 'deep']) assert.match(boot, new RegExp(`\\*\\*${pace}\\*\\*`), pace);
  assert.match(boot, /One question at a time, for one-way doors/);
  for (const doc of ['product', 'architecture', 'schema', 'design', 'features', 'rules']) {
    const body = fs.readFileSync(path.join(ROOT, 'skills', 'bootstrapping-context-docs', 'references', `${doc}.md`), 'utf8');
    const fast = body.indexOf('### Fast path (standard and quick)');
    assert.ok(fast > body.indexOf('## Question Bank'), `${doc}.md has no fast path inside its question bank`);
    assert.match(body.slice(fast, fast + 2000), /One-way door/, `${doc}.md fast path names no one-way doors`);
    assert.match(body.slice(fast, fast + 2000), /On the sheet/, `${doc}.md fast path puts nothing on the sheet`);
  }
});

test('the decision sheet keeps the guarantees: cost and source per row, a size cap, nothing invented', () => {
  const pacing = fs.readFileSync(path.join(ROOT, 'shared', 'references', 'pacing.md'), 'utf8');
  assert.match(pacing, /\*\*Every row has a cost and a source\.\*\*/);
  assert.match(pacing, /\*\*At most 15 rows\.\*\*/);
  assert.match(pacing, /No one-way door rides on a sheet/);
  assert.match(pacing, /## 7\. What never changes, at any pace/);
  for (const skill of shippedSkills()) {
    assert.ok(fs.existsSync(path.join(ROOT, 'skills', skill, 'references', 'pacing.md')), `${skill} is missing pacing.md`);
  }
  const critic = fs.readFileSync(path.join(ROOT, 'shared', 'references', 'critic.md'), 'utf8');
  assert.match(critic, /approved \*\*decision sheet\*\* row/);
});

console.log('\nkit self-checks');

const cli = (args, env = {}) =>
  spawnSync(process.execPath, [path.join(ROOT, 'bin', 'cli.mjs'), ...args], { env: { ...process.env, ...env }, encoding: 'utf8' });

test('--help and --version print and exit 0', () => {
  const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
  const v = cli(['--version']);
  assert.equal(v.status, 0);
  assert.equal(v.stdout.trim(), version);
  const h = cli(['--help']);
  assert.equal(h.status, 0);
  for (const cmd of ['install', 'update', 'ecosystem', 'uninstall', 'list', 'compact-changelog', 'check']) assert.match(h.stdout, new RegExp(`node bin/cli\\.mjs ${cmd}`), cmd);
  assert.notEqual(cli(['nonsense']).status, 0);
});

test('install, list and uninstall work end to end through the CLI', () => {
  const home = tmpHome();
  const env = { HOME: home, USERPROFILE: home };
  assert.equal(cli(['install', '--target', 'claude', '--skip-companions'], env).status, 0);
  const list = cli(['list'], env);
  assert.equal(list.status, 0);
  assert.match(list.stdout, /bootstrapping-context-docs/);
  assert.equal(cli(['uninstall', '--target', 'claude'], env).status, 0);
  assert.ok(!fs.existsSync(path.join(home, '.claude', 'skills', 'bootstrapping-context-docs')), 'uninstall left the skill behind');
  fs.rmSync(home, { recursive: true, force: true });
});

test('compact-changelog rejects a bad --days and a missing changelog', () => {
  const dir = tmpHome();
  const noLog = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'cli.mjs'), 'compact-changelog'], { cwd: dir, encoding: 'utf8' });
  assert.notEqual(noLog.status, 0);
  assert.match(noLog.stderr, /no changelog found/);
  fs.writeFileSync(path.join(dir, 'log.md'), '# log\n');
  const bad = cli(['compact-changelog', '--file', path.join(dir, 'log.md'), '--days', 'zero']);
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /invalid --days/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a failing third-party command is reported as failed, never as ok', () => {
  const quiet = { log() {}, error() {} };
  const [res] = executeEcosystemCommands(
    [{ executable: process.execPath, args: ['-e', 'process.exit(3)'], displayCommand: 'exit 3', fullCommand: 'exit 3' }],
    { logger: quiet },
  );
  assert.equal(res.status, 'failed');
  assert.equal(res.exitCode, 3);
  const cliSrc = fs.readFileSync(path.join(ROOT, 'bin', 'cli.mjs'), 'utf8');
  assert.equal((cliSrc.match(/executeEcosystemCommands\(commands, \{ dryRun \}\)/g) || []).length, 0, 'real runs must go through runExternal so failures set the exit code');
});

test('package.json skills lists every companion that has a skill repo', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).skills;
  const norm = (s) => s.replace('https://github.com/', '').replace(/#|@| --skill /g, '/');
  for (const id of COMPANION_SKILLS) {
    const item = ECOSYSTEM_ITEMS.find((i) => i.id === id);
    if (item.kind !== 'skills-cli') continue;
    const spec = norm(item.command.replace(/^npx skills add /, ''));
    assert.ok(pkg.some((p) => norm(p) === spec), `${id} (${spec}) is missing from package.json skills`);
  }
});

test('every manifest description names the feature map, and no comment miscounts the skills', () => {
  for (const p of [['package.json'], ['.claude-plugin', 'plugin.json']]) {
    assert.match(JSON.parse(fs.readFileSync(path.join(ROOT, ...p), 'utf8')).description, /feature map/, p.join('/'));
  }
  const count = shippedSkills().length;
  const words = { 3: 'three', 4: 'four', 5: 'five' };
  for (const f of [path.join(ROOT, 'src', 'sync-shared.mjs'), path.join(ROOT, 'shared', 'references', 'doc-contract.md')]) {
    const body = fs.readFileSync(f, 'utf8');
    for (const [n, w] of Object.entries(words)) if (Number(n) !== count) assert.doesNotMatch(body, new RegExp(`\\b${w} skills\\b`), f);
  }
});

test('each skill says when to use it and hands every other case to a named sibling', () => {
  const skills = shippedSkills();
  for (const skill of skills) {
    const body = fs.readFileSync(path.join(ROOT, 'skills', skill, 'SKILL.md'), 'utf8');
    const desc = body.match(/^description:\s*(.+)$/m)[1];
    assert.match(desc, /^Use when /, `${skill}: description must open with "Use when"`);
    assert.match(desc, /Do not use/, `${skill}: description names no handoff`);
    const handoffs = skills.filter((s) => s !== skill && desc.includes(s));
    assert.ok(handoffs.length >= 2, `${skill}: hands off to only ${handoffs.join(', ') || 'nothing'}`);
  }
});

test('versioning carries the board, the feature IDs and the pace into the next version', () => {
  const v = fs.readFileSync(path.join(ROOT, 'skills', 'versioning-context-docs', 'SKILL.md'), 'utf8');
  assert.match(v, /v<N\+1>\/BOARD\.md/);
  assert.match(v, /IDs are never reused across versions/);
  assert.match(v, /references\/history-discipline\.md/);
  const next = fs.readFileSync(path.join(ROOT, 'skills', 'versioning-context-docs', 'references', 'next-version.md'), 'utf8');
  assert.match(next, /references\/pacing\.md/);
});

test('CI runs the sync check and the tests on every supported Node', () => {
  const ci = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'test.yml'), 'utf8');
  assert.match(ci, /sync-shared\.mjs --check/);
  assert.match(ci, /npm test/);
  const engines = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).engines.node;
  assert.match(ci, new RegExp(`node: \\[${engines.match(/\d+/)[0]},`), 'CI matrix must start at the engines minimum');
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
