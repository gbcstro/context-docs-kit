#!/usr/bin/env node
import { parseArgs } from 'node:util';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';

import { parseTargets, TARGET_NAMES, TARGETS, DEFAULT_TARGET } from '../src/targets.mjs';
import { planInstall, applyInstall, planUninstall, applyUninstall, inspect, packageVersion } from '../src/install.mjs';
import fs from 'node:fs';
import { compactChangelogFile, compactChangelogDir, findCurrentChangelog } from '../src/compact-changelog.mjs';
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
} from '../src/memory.mjs';
import { appendCanvasReply, startCanvasServer, writeStaticCanvas } from '../src/canvas.mjs';
import { collectControlPaneData, generateControlPane } from '../src/control-pane.mjs';
import {
  DESIGN_CATEGORIES,
  formatDesignBrief,
  formatDesignLookup,
  lookupDesign,
  persistDesignBrief,
  persistDesignLookup,
  synthesizeDesignBrief,
} from '../src/design-lookup.mjs';
import { formatUiCheck, runUiCheck } from '../src/ui-check.mjs';
import { formatSyncSkillsReport, syncSkills } from '../src/sync-skills.mjs';
import {
  ECOSYSTEM_CATEGORIES,
  ECOSYSTEM_ITEMS,
  TEAM_PRESETS,
  COMPANION_SKILLS,
  findMissingCompanions,
  resolveEcosystemSelection,
  buildEcosystemInstallCommands,
  buildEcosystemUpdateCommands,
  executeEcosystemCommands,
} from '../src/ecosystem.mjs';

const USAGE = `
context-docs-kit ${packageVersion()}

  Bootstraps and maintains a project's context/ foundation docs, integrated with
  the Full-Team Startup & Company Skill Ecosystem (Documentation, Dev Workflow,
  UI/Brand, Marketing/SEO, Token Saving, and Video Generation).
  Installs into Claude Code, Codex, Gemini CLI or Antigravity.

Usage
  npx context-docs-kit install           [options]
  npx context-docs-kit update            [options]
  npx context-docs-kit sync-skills       [options]
  npx context-docs-kit ecosystem         [list|install|update] [options]
  npx context-docs-kit uninstall         [options]
  npx context-docs-kit list
  npx context-docs-kit compact-changelog [options]
  npx context-docs-kit canvas            <file> [options]
  npx context-docs-kit control-pane      [options]
  npx context-docs-kit memory            <init|save|resume|remember|search|sync-shortcuts|promote|supersede|validate> [options]
  npx context-docs-kit design-lookup     <query> [options]
  npx context-docs-kit ui-check          [path] [options]

Options
  --target <list>   ${TARGET_NAMES.join(', ')}, or all      (default: ${DEFAULT_TARGET})
  --project         install/update in this repo instead of your home directory
  --skip-companions do not offer the ${COMPANION_SKILLS.length} companion skills RULES.md §2.1 routes to
                    (install and update list missing ones and ask before installing)
  -y, --yes         install missing companion skills without asking (scripts and CI;
                    without a terminal and without --yes they are skipped)
  --ecosystem       install the full startup/company ecosystem alongside context-docs-kit
  --bundle <list>   team preset, category, or skill IDs (default with --ecosystem: full-team)
                    presets: ${Object.keys(TEAM_PRESETS).join(', ')}
                    categories: ${Object.keys(ECOSYSTEM_CATEGORIES).join(', ')}
  --copy            copy the skills into every host's directory instead of keeping one
                    copy in .agents/skills and symlinking each host to it (the default)
  --link            link the .agents/skills store back to this package (for developing the kit)
  --force           replace files this tool did not install
  --days <number>   cutoff age in days for compact-changelog (default: 30)
  --file <path>     changelog file or v<N>/changelog/ folder for compact-changelog
  --mode <mode>     canvas mode: auto, plan, wireframe, or variants (default: auto)
  --static          emit a portable static HTML canvas without starting a server
  --wait            block canvas server until verdict or chat message (default: true when live)
  --no-wait         start canvas server and return URL immediately without blocking
  --reply <text>    append an assistant reply to the canvas two-way chat thread
  --port <number>   local port for canvas server (default: 0 = ephemeral)
  --out <path>      output file path for static canvas, control-pane, or design-lookup --persist
  --open            open generated canvas or control-pane in default browser
  --from <agent>    source agent/host label for memory save (e.g. claude, codex)
  --include-stale   include promoted/superseded entries in memory resume or search
  --user-scope      read/write user-level memory (~/.context-kit/memory/) instead of project
  --stdin           read memory remember body from stdin
  --body-file <p>   read memory remember body from a file
  --category <cat>  design-lookup filter: all, ${DESIGN_CATEGORIES.join(', ')}
  --limit <number>  max design-lookup results (default: 5)
  --brief           synthesize a full Design System Brief in design-lookup
  --rtl             include RTL/Arabic layout guidance in design-lookup
  --persist         write design-lookup output to a markdown brief
  --pull            fetch upstream skill updates via npx skills during sync-skills
  --apply           sync local package core skills into .agents/skills/ during sync-skills
  --all             include all discovered skills in sync-skills re-read paths
  --json            machine-readable JSON output where supported
  --dry-run         print what would happen, write nothing
  -h, --help        this text
  -v, --version     print the version

Examples
  npx context-docs-kit install
  npx context-docs-kit install --target all --ecosystem
  npx context-docs-kit install --skip-companions
  npx context-docs-kit install --target all --bundle startup --project
  npx context-docs-kit install --bundle product,design
  npx context-docs-kit update
  npx context-docs-kit sync-skills --all
  npx context-docs-kit sync-skills --pull --target all
  npx context-docs-kit ecosystem list
  npx context-docs-kit ecosystem install --bundle full-team
  npx context-docs-kit ecosystem update
  npx context-docs-kit compact-changelog --days 30
  npx context-docs-kit canvas context/PROGRESS/v1/plans/feature.md --static
  npx context-docs-kit canvas context/PROGRESS/v1/plans/feature.md --reply "Split Step 2 into auth + tests."
  npx context-docs-kit control-pane
  npx context-docs-kit memory save --task "Implement auth middleware" --next "Add refresh token test"
  npx context-docs-kit design-lookup "fintech dark dashboard" --brief --rtl
  npx context-docs-kit ui-check src/
`.trimStart();

const ACTION_LABEL = {
  create: 'installed',
  update: 'updated',
  replace: 'replaced',
  link: 'linked',
  relink: 'relinked',
  current: 'already current',
  blocked: 'SKIPPED',
  remove: 'removed',
  missing: 'already gone',
};

function fail(message) {
  console.error(`context-docs-kit: ${message}`);
  process.exit(1);
}

async function promptTargets() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) return [DEFAULT_TARGET];

  console.log('Which assistants should this be installed for?\n');
  TARGET_NAMES.forEach((name, i) => {
    const mark = name === DEFAULT_TARGET ? ' (default)' : '';
    console.log(`  ${i + 1}. ${TARGETS[name].label}${mark}`);
  });
  console.log(`  a. all of them\n`);

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise((resolve) =>
    rl.question(`Numbers, comma separated [${TARGET_NAMES.indexOf(DEFAULT_TARGET) + 1}]: `, resolve),
  );
  rl.close();
  console.log('');

  const trimmed = answer.trim().toLowerCase();
  if (!trimmed) return [DEFAULT_TARGET];
  if (trimmed === 'a' || trimmed === 'all') return [...TARGET_NAMES];

  const picked = trimmed
    .split(',')
    .map((s) => Number.parseInt(s.trim(), 10))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= TARGET_NAMES.length)
    .map((n) => TARGET_NAMES[n - 1]);

  return picked.length ? [...new Set(picked)] : [DEFAULT_TARGET];
}

function reportGroup(group, { dryRun }) {
  const hosts = group.targets.length
    ? group.targets.map((n) => TARGETS[n].label).join(' + ') + (group.store ? '  (shared skill store)' : '')
    : 'Shared skill store (.agents/skills)';
  console.log(`${hosts}`);
  console.log(`  ${group.skillsDir}`);

  const skills = group.items.filter((i) => i.kind === 'skill');
  const agents = group.items.filter((i) => i.kind === 'agent');

  for (const item of skills) {
    console.log(`    ${dryRun ? 'would be ' : ''}${ACTION_LABEL[item.action]}  ${item.name}`);
  }

  if (agents.length) {
    console.log(`  ${path.dirname(agents[0].dest)}`);
    const counts = agents.reduce((acc, i) => ({ ...acc, [i.action]: (acc[i.action] ?? 0) + 1 }), {});
    for (const [action, n] of Object.entries(counts)) {
      console.log(`    ${dryRun ? 'would be ' : ''}${ACTION_LABEL[action]}  ${n} persona agent(s)`);
    }
  }

  console.log('');
}

function reportBlocked(plan) {
  const blocked = plan.flatMap((g) => g.items.filter((i) => i.action === 'blocked'));
  if (!blocked.length) return false;

  console.error('Some destinations already exist and were not written by this tool:\n');
  for (const item of blocked) console.error(`  ${item.dest}`);
  console.error('\nMove them, or re-run with --force if they are disposable.\n');
  return true;
}

function runEcosystemInstallStep(targets, values) {
  const selection = values.bundle || 'full-team';
  const items = resolveEcosystemSelection(selection);
  const project = Boolean(values.project);
  const dryRun = Boolean(values['dry-run']);

  console.log(`\nEcosystem bundle (${selection} — ${items.length} integration(s)):`);
  const commands = buildEcosystemInstallCommands(items, { targets, project, nonInteractive: true });
  executeEcosystemCommands(commands, { dryRun });
  console.log('');
}

/**
 * Ask before installing companions: they are third-party code, fetched at
 * their latest upstream version. No terminal to ask on means no, unless the
 * caller passed --yes.
 */
async function confirmCompanions(count, values) {
  if (values.yes) return true;
  if (!process.stdin.isTTY || !process.stdout.isTTY) return false;

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise((resolve) =>
    rl.question(`Install ${count} missing companion skill(s) from these third-party sources? [Y/n] `, resolve),
  );
  rl.close();
  return ['', 'y', 'yes'].includes(answer.trim().toLowerCase());
}

/**
 * Offer to install whichever companion skills (COMPANION_SKILLS) are missing
 * for these targets and scope. `npx skills add` cannot do this for us, so
 * install and update both offer it unless --skip-companions is passed.
 */
async function runCompanionStep(targets, values) {
  if (values['skip-companions']) return;
  const project = Boolean(values.project);
  const missing = findMissingCompanions(targets, { project });

  if (!missing.length) {
    console.log(`Companion skills: all ${COMPANION_SKILLS.length} present.
`);
    return;
  }

  console.log(
    `Companion skills (${missing.length} missing - required by RULES.md §2.1).
` +
      'These come from third-party repositories and npm, at their latest version:',
  );
  for (const item of missing) console.log(`  - ${item.id.padEnd(22)} ${item.command}`);

  const commands = buildEcosystemInstallCommands(missing, { targets, project, nonInteractive: true });
  if (values['dry-run']) {
    executeEcosystemCommands(commands, { dryRun: true });
    console.log('');
    return;
  }

  if (!(await confirmCompanions(missing.length, values))) {
    const retry = `node bin/cli.mjs install --target ${targets.join(',')}${project ? ' --project' : ''} --yes`;
    console.log(
      process.stdin.isTTY && !values.yes
        ? `Skipped. Install them later with: ${retry}
`
        : `Skipped: no terminal to confirm on. Re-run with --yes to install them: ${retry}
`,
    );
    return;
  }

  // Project installs must run in the repo (skills add writes to ./.agents/skills);
  // global ones run from home, away from whatever the current directory holds.
  executeEcosystemCommands(commands, { cwd: project ? process.cwd() : os.homedir() });
  console.log('');
}

async function cmdInstall(values) {
  const targets = values.target ? parseTargets(values.target) : await promptTargets();
  const opts = {
    project: Boolean(values.project),
    link: Boolean(values.link),
    copy: Boolean(values.copy),
    force: Boolean(values.force),
  };
  const plan = planInstall(targets, opts);
  const dryRun = Boolean(values['dry-run']);

  console.log('');
  for (const group of plan) reportGroup(group, { dryRun });

  const hadBlocked = reportBlocked(plan);

  if (!dryRun) {
    applyInstall(plan, { link: opts.link });
  }

  await runCompanionStep(targets, values);

  if (values.ecosystem || values.bundle) {
    runEcosystemInstallStep(targets, values);
  }

  if (dryRun) {
    console.log('Dry run - nothing was written.');
    return;
  }

  const restarts = [...new Set(plan.flatMap((g) => g.targets).map((n) => TARGETS[n].label))];
  console.log(`Restart ${restarts.join(' / ')} to pick up the skills.`);
  console.log('Then ask: "set up the context docs for this project"');

  if (hadBlocked) process.exitCode = 1;
}

function cmdUninstall(values) {
  const targets = parseTargets(values.target);
  const plan = planUninstall(targets, { project: Boolean(values.project) });
  const dryRun = Boolean(values['dry-run']);

  const total = plan.reduce((n, g) => n + g.items.length, 0);
  console.log('');

  if (!total) {
    console.log('Nothing installed by context-docs-kit was found at those locations.\n');
    return;
  }

  for (const group of plan) reportGroup(group, { dryRun });

  if (dryRun) {
    console.log('Dry run - nothing was removed.');
    return;
  }

  applyUninstall(plan);
  console.log('Removed. Anything not installed by this tool was left alone.');
}

function cmdList() {
  const rows = inspect().filter((r) => r.installed.length);

  console.log('');
  if (!rows.length) {
    console.log('context-docs-kit is not installed anywhere yet.');
    console.log('Run: node bin/cli.mjs install\n');
    return;
  }

  for (const row of rows) {
    const mode = row.store
      ? row.mode === 'link' ? 'shared store, linked to the package' : 'shared store'
      : { link: 'linked to the package', symlink: 'symlinked to .agents/skills' }[row.mode] ?? 'copied';
    console.log(`${row.label}  (${row.scope}, ${mode}, v${row.version})`);
    console.log(`  ${row.dir}`);
    for (const name of row.installed) console.log(`    ${name}`);
    console.log('');
  }
}

function cmdEcosystemList() {
  console.log(`\ncontext-docs-kit — Startup & Company Team Skill Ecosystem\n`);
  console.log(`Team Presets (--bundle <preset>):`);
  for (const [name, preset] of Object.entries(TEAM_PRESETS)) {
    console.log(`  ${name.padEnd(16)} ${preset.description}`);
  }

  console.log('');
  for (const cat of Object.values(ECOSYSTEM_CATEGORIES)) {
    console.log(`${cat.label} (${cat.id}) — powers ${cat.docs.join(', ')}`);
    const catItems = ECOSYSTEM_ITEMS.filter((i) => i.category === cat.id);
    for (const item of catItems) {
      console.log(`  - ${item.id.padEnd(24)} ${item.command}`);
      console.log(`    ${''.padEnd(24)} ${item.summary}`);
    }
    console.log('');
  }
}

function cmdEcosystem(positionals, values) {
  const sub = (positionals[1] || 'list').toLowerCase();

  if (sub === 'list' || sub === 'ls') {
    return cmdEcosystemList();
  }

  if (sub === 'install' || sub === 'add' || sub === 'i') {
    const targets = parseTargets(values.target || 'all');
    return runEcosystemInstallStep(targets, values);
  }

  if (sub === 'update' || sub === 'up' || sub === 'upgrade') {
    const dryRun = Boolean(values['dry-run']);
    const project = Boolean(values.project);
    console.log(`\nUpdating external ecosystem skills & CLI tools (${project ? 'project' : 'global'} scope):`);
    const commands = buildEcosystemUpdateCommands({ project, includeCustomCli: true });
    executeEcosystemCommands(commands, { dryRun });
    if (dryRun) {
      console.log('\nDry run - nothing was executed.');
    } else {
      console.log('\nEcosystem skills and CLI tools updated to latest upstream versions.');
    }
    return;
  }

  return fail(`unknown ecosystem subcommand: ${sub} (expected list, install, or update)`);
}

async function cmdUpdate(values) {
  const dryRun = Boolean(values['dry-run']);
  const installedRows = inspect().filter((r) => r.installed.length);

  console.log('\n1. Updating context-docs-kit core skills & persona agents:');
  if (values.target) {
    const targets = parseTargets(values.target);
    const plan = planInstall(targets, {
      project: Boolean(values.project),
      link: Boolean(values.link),
      copy: Boolean(values.copy),
      force: Boolean(values.force),
    });
    for (const group of plan) reportGroup(group, { dryRun });
    if (!dryRun) applyInstall(plan);
  } else if (installedRows.length) {
    for (const scope of ['user', 'project']) {
      const scopeRows = installedRows.filter((r) => r.scope === scope);
      if (!scopeRows.length) continue;
      const targets = [...new Set(scopeRows.map((r) => r.target))];
      // Keep each install's mode: --link stays linked, --copy stays copied, and
      // anything else (including installs from before the store) moves to symlinks.
      const link = scopeRows.some((r) => r.linked);
      const copy = Boolean(values.copy) || scopeRows.some((r) => r.mode === 'copy');
      const plan = planInstall(targets, { project: scope === 'project', link, copy, force: Boolean(values.force) });
      for (const group of plan) reportGroup(group, { dryRun });
      if (!dryRun) applyInstall(plan);
    }
  } else {
    const plan = planInstall([DEFAULT_TARGET], { project: Boolean(values.project) });
    for (const group of plan) reportGroup(group, { dryRun });
    if (!dryRun) applyInstall(plan);
  }

  console.log('2. Installing missing companion skills:');
  if (values.target) {
    await runCompanionStep(parseTargets(values.target), values);
  } else if (installedRows.length) {
    for (const scope of ['user', 'project']) {
      const scopeRows = installedRows.filter((r) => r.scope === scope);
      if (!scopeRows.length) continue;
      const targets = [...new Set(scopeRows.map((r) => r.target))];
      await runCompanionStep(targets, { ...values, project: scope === 'project' });
    }
  } else {
    await runCompanionStep([DEFAULT_TARGET], values);
  }

  console.log('3. Updating integrated startup/company ecosystem skills to latest upstream versions:');
  const commands = buildEcosystemUpdateCommands({
    project: Boolean(values.project),
    bothScopes: !values.project && installedRows.some((r) => r.scope === 'project'),
    includeCustomCli: true,
  });
  executeEcosystemCommands(commands, { dryRun });

  if (dryRun) {
    console.log('\nDry run - nothing was written.');
  } else {
    console.log('\nAll context-docs-kit and ecosystem skills are up to date.');
  }
}

function cmdCompactChangelog(values) {
  const filePath = values.file || findCurrentChangelog();
  if (!filePath) {
    return fail('no changelog found in context/PROGRESS/ or current directory. Specify one with --file <path>');
  }

  const days = values.days ? Number.parseInt(values.days, 10) : 30;
  if (Number.isNaN(days) || days < 1) {
    return fail(`invalid --days value: ${values.days}`);
  }

  const dryRun = Boolean(values['dry-run']);
  const isDir = fs.existsSync(filePath) && fs.statSync(filePath).isDirectory();
  const result = isDir
    ? compactChangelogDir(filePath, { days, dryRun })
    : compactChangelogFile(filePath, { days, dryRun });

  console.log(`\nCompacting ${filePath} (entries older than ${days} days):`);
  console.log(`  Compacted: ${result.compactedCount} entry/entries`);
  console.log(`  Active:    ${result.activeCount} entry/entries`);

  if (dryRun) {
    console.log('\nDry run - nothing was written.');
  } else if (result.compactedCount > 0) {
    console.log(`\nUpdated ${filePath} successfully.`);
  } else {
    console.log('\nAll entries are within the active window. No compaction needed.');
  }
}

async function cmdCanvas(positionals, values) {
  const inputFile = positionals[1] || values.file;
  if (!inputFile) {
    return fail('canvas requires a file path: npx context-docs-kit canvas <plan-or-wireframe-file>');
  }

  const mode = values.mode || 'auto';
  const open = Boolean(values.open);

  if (values.reply) {
    const res = appendCanvasReply(inputFile, values.reply, { mode, title: values.title, role: 'assistant' });
    if (values.json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(`Canvas reply appended to ${res.chatPath}`);
    }
    return;
  }

  if (values.static) {
    const res = writeStaticCanvas(inputFile, { mode, title: values.title, out: values.out });
    if (values.json) {
      console.log(JSON.stringify({ mode: res.mode, title: res.title, htmlPath: res.htmlPath, feedbackPath: res.feedbackPath }, null, 2));
    } else {
      console.log(`Static ${res.mode} canvas written: ${res.htmlPath}`);
      console.log(`Feedback path: ${res.feedbackPath}`);
    }
    return;
  }

  const port = values.port ? Number.parseInt(values.port, 10) : 0;
  if (Number.isNaN(port) || port < 0) return fail(`invalid --port value: ${values.port}`);

  const server = await startCanvasServer(inputFile, { mode, title: values.title, port, open });
  const wait = values['no-wait'] ? false : true;

  if (!wait) {
    console.log(JSON.stringify({ url: server.url, mode: server.mode, feedbackPath: server.feedbackPath }, null, 2));
    return;
  }

  console.error(`Canvas (${server.mode}) ready at: ${server.url}`);
  console.error('Waiting for Approve / Request Changes or chat message in browser (Ctrl+C to cancel)...');

  const cleanup = async () => {
    await server.close();
    process.exit(0);
  };
  process.once('SIGINT', cleanup);
  process.once('SIGTERM', cleanup);

  const feedback = await server.waitForFeedback();
  await server.close();
  console.log(JSON.stringify(feedback, null, 2));
}

function cmdControlPane(values) {
  if (values.json) {
    const data = collectControlPaneData(process.cwd());
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  const { outPath, data } = generateControlPane({ out: values.out, open: Boolean(values.open) });
  console.log(`Control pane (pure read) generated: ${outPath}`);
  console.log(
    `  Docs: ${data.docs.filter((d) => d.exists).length}/${data.docs.length}` +
      ` | Patterns: ${data.memory.patterns.length}` +
      ` | Shortcuts: ${data.memory.shortcuts.length}` +
      ` | Sessions: ${data.sessions.length}`,
  );
}

function cmdMemory(positionals, values) {
  const sub = (positionals[1] || '').toLowerCase();
  switch (sub) {
    case 'init': {
      const res = initMemory(process.cwd());
      if (values.json) return console.log(JSON.stringify(res, null, 2));
      console.log(res.created.length ? `Initialized: ${res.created.join(', ')}` : 'Memory store already initialized.');
      return;
    }
    case 'save': {
      const res = saveSession({
        task: values.task || positionals.slice(2).join(' '),
        from: values.from,
        target: values.target,
        slice: values.slice,
        files: values.files,
        blockers: values.blockers,
        checks: values.checks,
        next: values.next,
        notes: values.notes,
      });
      if (values.json) return console.log(JSON.stringify(res.entry, null, 2));
      console.log(`Saved session handoff: ${res.mdPath}`);
      return;
    }
    case 'resume': {
      const res = resumeSession({ id: values.id, includeStale: Boolean(values['include-stale']) });
      if (values.json) return console.log(JSON.stringify(res, null, 2));
      console.log(`[Trust Boundary] ${res.trustNotice}\n`);
      if (res.session) {
        console.log(res.session.content || JSON.stringify(res.session, null, 2));
      } else {
        console.log('No saved session handoffs found.');
      }
      console.log(
        `Team memory: ${res.teamMemory.patterns.length} active pattern(s), ${res.teamMemory.decisions.length} active decision(s)` +
          (res.teamMemory.staleCount ? ` (${res.teamMemory.staleCount} promoted/superseded hidden; pass --include-stale to view)` : '') +
          '.',
      );
      return;
    }
    case 'remember': {
      let body = values.body;
      if (values['body-file']) {
        body = fs.readFileSync(path.resolve(process.cwd(), values['body-file']), 'utf8');
      } else if (values.stdin) {
        body = fs.readFileSync(0, 'utf8');
      }
      const res = rememberEntry({
        kind: values.kind || 'pattern',
        title: values.title,
        body,
        tags: values.tags,
        source: values.source,
        userScope: Boolean(values['user-scope']),
      });
      if (values.json) return console.log(JSON.stringify(res, null, 2));
      console.log(`Recorded ${res.kind} in ${res.file}: ${res.title}`);
      return;
    }
    case 'search': {
      const query = positionals.slice(2).join(' ') || values.query;
      const hits = searchMemory(query, {
        scope: values.scope || 'all',
        includeStale: Boolean(values['include-stale']),
        userScope: Boolean(values['user-scope']),
      });
      if (values.json) return console.log(JSON.stringify(hits, null, 2));
      if (!hits.length) return console.log('No memory matches found.');
      for (const h of hits) console.log(`[${h.kind}] ${h.file}:${h.line} (${h.heading}) — ${h.text}`);
      return;
    }
    case 'sync-shortcuts': {
      const res = syncShortcuts(process.cwd());
      if (values.json) return console.log(JSON.stringify(res, null, 2));
      console.log(`Synced ${res.count} marker(s) (${res.noTriggerCount} with no trigger) into ${res.file}`);
      return;
    }
    case 'promote': {
      const target = positionals.slice(2).join(' ') || values.title;
      const res = promoteMemory(target, { to: values.to || 'rules' });
      if (values.json) return console.log(JSON.stringify(res, null, 2));
      console.log(`Promoted "${res.title}" (${res.sourceFile}) -> ${res.targetDoc}`);
      return;
    }
    case 'supersede': {
      const target = positionals.slice(2).join(' ') || values.title;
      const res = supersedeMemory(target, { by: values.by, reason: values.reason });
      if (values.json) return console.log(JSON.stringify(res, null, 2));
      console.log(`Superseded "${res.title}" (${res.sourceFile}) -> ${res.status}`);
      return;
    }
    case 'validate': {
      const target = positionals.slice(2).join(' ') || values.title;
      const res = validateMemory(target);
      if (values.json) return console.log(JSON.stringify(res, null, 2));
      console.log(`Validated "${res.title}" (${res.sourceFile}) -> ${res.status}`);
      return;
    }
    default:
      return fail(
        `unknown memory subcommand: ${sub || '(none)'} (expected init, save, resume, remember, search, sync-shortcuts, promote, supersede, validate)`,
      );
  }
}

function cmdDesignLookup(positionals, values) {
  const query = positionals.slice(1).join(' ') || values.query || '';
  const limit = values.limit ? Number.parseInt(values.limit, 10) : 5;
  if (Number.isNaN(limit) || limit < 1) return fail(`invalid --limit value: ${values.limit}`);

  if (values.brief) {
    const brief = synthesizeDesignBrief(query, { rtl: Boolean(values.rtl) });
    if (values.persist) {
      const saved = persistDesignBrief(query, brief, { outPath: values.out });
      if (values.json) {
        console.log(JSON.stringify({ persisted: saved.outPath, brief }, null, 2));
      } else {
        console.log(formatDesignBrief(brief));
        console.log(`\nPersisted design brief: ${saved.outPath}`);
      }
      return;
    }
    if (values.json) {
      console.log(JSON.stringify(brief, null, 2));
    } else {
      console.log(formatDesignBrief(brief));
    }
    return;
  }

  const results = lookupDesign(query, {
    category: values.category || 'all',
    limit,
    rtl: Boolean(values.rtl),
  });

  if (values.persist) {
    const saved = persistDesignLookup(query, results, { outPath: values.out });
    if (values.json) {
      console.log(JSON.stringify({ persisted: saved.outPath, results }, null, 2));
    } else {
      console.log(formatDesignLookup(results));
      console.log(`\nPersisted design brief: ${saved.outPath}`);
    }
    return;
  }

  if (values.json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    console.log(formatDesignLookup(results));
  }
}

function cmdUiCheck(positionals, values) {
  const target = positionals[1] || '.';
  const report = runUiCheck(target);
  if (values.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatUiCheck(report));
  }
  if (report.errors > 0) process.exitCode = 1;
}

function cmdSyncSkills(values) {
  const targets = parseTargets(values.target);
  const report = syncSkills({
    cwd: process.cwd(),
    targets,
    pull: Boolean(values.pull),
    apply: Boolean(values.apply),
    all: Boolean(values.all),
    force: Boolean(values.force),
    dryRun: Boolean(values['dry-run']),
  });

  if (values.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatSyncSkillsReport(report));
  }
}

async function main() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        target: { type: 'string' },
        project: { type: 'boolean' },
        ecosystem: { type: 'boolean' },
        'skip-companions': { type: 'boolean' },
        yes: { type: 'boolean', short: 'y' },
        bundle: { type: 'string' },
        link: { type: 'boolean' },
        copy: { type: 'boolean' },
        force: { type: 'boolean' },
        days: { type: 'string' },
        file: { type: 'string' },
        mode: { type: 'string' },
        title: { type: 'string' },
        static: { type: 'boolean' },
        wait: { type: 'boolean' },
        'no-wait': { type: 'boolean' },
        port: { type: 'string' },
        out: { type: 'string' },
        open: { type: 'boolean' },
        reply: { type: 'string' },
        task: { type: 'string' },
        from: { type: 'string' },
        slice: { type: 'string' },
        files: { type: 'string' },
        blockers: { type: 'string' },
        checks: { type: 'string' },
        next: { type: 'string' },
        notes: { type: 'string' },
        id: { type: 'string' },
        kind: { type: 'string' },
        body: { type: 'string' },
        'body-file': { type: 'string' },
        stdin: { type: 'boolean' },
        tags: { type: 'string' },
        source: { type: 'string' },
        query: { type: 'string' },
        scope: { type: 'string' },
        'include-stale': { type: 'boolean' },
        'user-scope': { type: 'boolean' },
        to: { type: 'string' },
        by: { type: 'string' },
        reason: { type: 'string' },
        category: { type: 'string' },
        limit: { type: 'string' },
        brief: { type: 'boolean' },
        rtl: { type: 'boolean' },
        persist: { type: 'boolean' },
        pull: { type: 'boolean' },
        apply: { type: 'boolean' },
        all: { type: 'boolean' },
        json: { type: 'boolean' },
        'dry-run': { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
    });
  } catch (err) {
    fail(err.message);
  }

  const { values, positionals } = parsed;
  const command = positionals[0];

  if (values.version) return console.log(packageVersion());
  if (values.help || !command) return console.log(USAGE);

  try {
    switch (command) {
      case 'install':
      case 'i':
        return await cmdInstall(values);
      case 'update':
      case 'up':
      case 'upgrade':
        return await cmdUpdate(values);
      case 'sync-skills':
      case 'skills-sync':
      case 'refresh-skills':
        return cmdSyncSkills(values);
      case 'ecosystem':
      case 'eco':
      case 'skills':
        return cmdEcosystem(positionals, values);
      case 'uninstall':
      case 'remove':
        return cmdUninstall(values);
      case 'list':
      case 'ls':
        return cmdList();
      case 'compact-changelog':
      case 'compact':
        return cmdCompactChangelog(values);
      case 'canvas':
        return await cmdCanvas(positionals, values);
      case 'control-pane':
      case 'dashboard':
        return cmdControlPane(values);
      case 'memory':
      case 'mem':
        return cmdMemory(positionals, values);
      case 'design-lookup':
      case 'design':
        return cmdDesignLookup(positionals, values);
      case 'ui-check':
        return cmdUiCheck(positionals, values);
      default:
        return fail(`unknown command: ${command}\n${USAGE}`);
    }
  } catch (err) {
    fail(err.message);
  }
}

main();
