#!/usr/bin/env node
// context-docs-kit:check-context 2.3.0
/**
 * Deterministic checker for a project's context/ docs. Zero dependencies, Node 18+.
 *
 * It checks the mechanical half of the context-docs-kit doc contract, so the
 * assistant spends no tokens re-reading docs for things a script can see:
 * headers, holes (Open Questions / TBD), Depends-on links, the open version,
 * FEATURES.md ids and proof kinds, CHECKLIST.md feature references and evidence
 * paths, BOARD.md statuses, and the RULES.md §2 block wired into AGENTS.md.
 *
 * The canonical copy lives in the kit's src/; `npm run sync` copies it into every
 * skill's scripts/, and bootstrapping-context-docs copies it into a project as
 * context/check-context.mjs.
 *
 *   node context/check-context.mjs [--root <repo>] [--json]
 *
 * Exit code 1 when there are errors. Warnings never fail the run.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROOF_KINDS = ['static', 'test', 'runtime', 'property', 'model', 'proof', 'review'];

const HISTORY_PHRASES = [
  'previously', 'used to', 'we switched', 'changed from', 'as of v', 'originally',
  'no longer', 'instead of the', 'migrated from', 'formerly', 'moved away from', 'we now',
];

const FEATURE_ID = /\bF-[A-Z0-9]+-\d+\b/g;
const RULES_START = '<!-- context-docs-kit:rules:start -->';
const RULES_END = '<!-- context-docs-kit:rules:end -->';

/** Lines of a markdown file with fenced code blocks, inline code and one-line HTML comments blanked out. */
function proseLines(text) {
  const out = [];
  let fence = null;
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*(`{3,}|~{3,})/);
    if (m) {
      if (!fence) fence = m[1];
      else if (m[1][0] === fence[0] && m[1].length >= fence.length) fence = null;
      out.push('');
      continue;
    }
    if (fence) {
      out.push('');
      continue;
    }
    out.push(line.replace(/`[^`]*`/g, '').replace(/<!--.*?-->/g, ''));
  }
  return out;
}

function readText(file) {
  return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
}

function isRealDate(s) {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Split a markdown table row into trimmed cells (without the outer pipes). */
function cells(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}

export function checkContext(root = process.cwd(), { today = new Date() } = {}) {
  const findings = [];
  const rel = (p) => path.relative(root, p).split(path.sep).join('/');
  const add = (level, file, line, rule, message) => findings.push({ level, file: rel(file), line, rule, message });
  const contextDir = path.join(root, 'context');

  if (!fs.existsSync(contextDir)) {
    add('error', contextDir, 0, 'no-context', 'no context/ folder - run bootstrapping-context-docs first');
    return summarize(findings, {});
  }

  // --- version state --------------------------------------------------------
  const progressDir = path.join(contextDir, 'PROGRESS');
  const versions = [];
  if (fs.existsSync(progressDir)) {
    for (const e of fs.readdirSync(progressDir, { withFileTypes: true })) {
      const m = e.isDirectory() && e.name.match(/^v(\d+)$/);
      if (!m) continue;
      const file = path.join(progressDir, e.name, 'CHECKLIST.md');
      if (!fs.existsSync(file)) continue;
      const status = readText(file).match(/^\*\*Status:\*\*\s*(\w+)/m)?.[1]?.toLowerCase() ?? 'unknown';
      versions.push({ n: Number(m[1]), file, status });
    }
  }
  versions.sort((a, b) => a.n - b.n);
  const open = versions.filter((v) => v.status === 'open');
  if (!versions.length) {
    add('warn', progressDir, 0, 'no-checklist', 'no context/PROGRESS/v<N>/CHECKLIST.md - scope and acceptance criteria are not tracked');
  } else if (open.length > 1) {
    add('error', progressDir, 0, 'many-open', `more than one open version: ${open.map((v) => `v${v.n}`).join(', ')}`);
  } else if (!open.length) {
    add('warn', progressDir, 0, 'between-versions', `v${versions.at(-1).n} is closed and no version is open - open the next with versioning-context-docs`);
  }
  const current = open.at(-1) ?? null;

  // --- docs -------------------------------------------------------------------
  const docs = fs.readdirSync(contextDir).filter((f) => f.endsWith('.md')).sort();
  const todayStr = today.toISOString().slice(0, 10);
  const tomorrow = new Date(today.getTime() + 86400000).toISOString().slice(0, 10);

  for (const name of docs) {
    const file = path.join(contextDir, name);
    const text = readText(file);
    const lines = text.split('\n');
    const head = lines.slice(0, 20).join('\n');
    const lineOf = (re) => lines.findIndex((l) => re.test(l)) + 1;

    const pv = head.match(/^\*\*Project version:\*\*\s*(\S+)/m)?.[1];
    const revision = head.match(/^\*\*Revision:\*\*\s*(\S+)/m)?.[1];
    const updated = head.match(/^\*\*Last updated:\*\*\s*(\S+)/m)?.[1];
    const depends = head.match(/^\*\*Depends on:\*\*\s*(.*)$/m)?.[1];

    if (/^\*\*Status:\*\*\s*Draft v\d+/m.test(head)) {
      add('warn', file, lineOf(/^\*\*Status:\*\*/), 'legacy-header', 'legacy "Status: Draft vN" header - migrate per doc-contract.md');
    }
    if (!pv) add('error', file, 1, 'header', 'missing **Project version:**');
    else if (!/^v\d+$/.test(pv)) add('error', file, lineOf(/^\*\*Project version:/), 'header', `Project version "${pv}" is not v<N>`);
    else if (current && pv !== `v${current.n}`) {
      add('error', file, lineOf(/^\*\*Project version:/), 'version-mismatch', `Project version ${pv} but the open version is v${current.n}`);
    }
    if (!revision) add('error', file, 1, 'header', 'missing **Revision:**');
    else if (!/^\d+$/.test(revision)) add('error', file, lineOf(/^\*\*Revision:/), 'header', `Revision "${revision}" must be a bare integer (v is reserved for the project version)`);
    if (!updated) add('error', file, 1, 'header', 'missing **Last updated:**');
    else if (!isRealDate(updated)) add('error', file, lineOf(/^\*\*Last updated:/), 'header', `Last updated "${updated}" is not a YYYY-MM-DD date`);
    else if (updated > tomorrow) add('error', file, lineOf(/^\*\*Last updated:/), 'header', `Last updated ${updated} is after today (${todayStr})`);
    if (depends === undefined && name !== 'PRODUCT.md') add('error', file, 1, 'header', 'missing **Depends on:**');
    if (depends) {
      for (const [, target] of depends.matchAll(/\]\(([^)#\s]+)/g)) {
        if (!fs.existsSync(path.resolve(contextDir, target))) {
          add('error', file, lineOf(/^\*\*Depends on:/), 'broken-depends', `Depends on ${target}, which does not exist`);
        }
      }
    }

    proseLines(text).forEach((line, i) => {
      if (/^#{1,6}\s+(\d+(\.\d+)*\.?\s+)?Open Questions\s*$/i.test(line)) {
        add('error', file, i + 1, 'hole', 'Open Questions section - close every question (closing-questions.md)');
      }
      if (/\bTBD\b|\bto be decided\b/i.test(line)) add('error', file, i + 1, 'hole', 'TBD / "to be decided" - a hole where a decision belongs');
      const lower = line.toLowerCase();
      for (const phrase of HISTORY_PHRASES) {
        if (new RegExp(`\\b${phrase}\\b`).test(lower)) {
          add('warn', file, i + 1, 'history-phrase', `"${phrase}" - history belongs in the changelog unless this describes runtime behaviour`);
        }
      }
    });
  }

  // --- FEATURES.md --------------------------------------------------------------
  const featuresFile = path.join(contextDir, 'FEATURES.md');
  const features = new Set();
  let featureCount = 0;
  let invariantCount = 0;
  if (fs.existsSync(featuresFile)) {
    const lines = proseLines(readText(featuresFile));
    const sectionIds = new Map();
    const indexIds = new Map();
    const invariants = new Map();
    let proofCol = -1;

    lines.forEach((line, i) => {
      const heading = line.match(/^#{2,4}\s+(F-[A-Z0-9]+-\d+)\b/);
      if (heading) {
        const id = heading[1];
        if (sectionIds.has(id)) add('error', featuresFile, i + 1, 'duplicate-id', `${id} has two sections (first at line ${sectionIds.get(id)})`);
        else sectionIds.set(id, i + 1);
        return;
      }
      if (!line.trim().startsWith('|')) {
        proofCol = -1;
        return;
      }
      const row = cells(line);
      if (row.every((c) => /^:?-+:?$/.test(c))) return;
      const first = row[0];
      if (!/^(F|INV)-[A-Z0-9]+-\d+$/.test(first)) {
        proofCol = row.findIndex((c) => /^proof$/i.test(c));
        return;
      }
      const isInv = first.startsWith('INV-');
      const seen = isInv ? invariants : indexIds;
      if (seen.has(first)) add('error', featuresFile, i + 1, 'duplicate-id', `${first} appears twice in a table (first at line ${seen.get(first)})`);
      else seen.set(first, i + 1);
      if (proofCol < 0) return;
      const proof = row[proofCol] ?? '';
      const kinds = proof.split(/[+,/]/).map((k) => k.trim().toLowerCase()).filter(Boolean);
      if (!kinds.length) add('error', featuresFile, i + 1, 'no-proof', `${first} has no proof kind`);
      for (const k of kinds) {
        if (!PROOF_KINDS.includes(k)) add('error', featuresFile, i + 1, 'proof-kind', `${first}: unknown proof kind "${k}" (use ${PROOF_KINDS.join(', ')})`);
      }
    });

    if (sectionIds.size && indexIds.size) {
      for (const [id, line] of indexIds) if (!sectionIds.has(id)) add('error', featuresFile, line, 'index-mismatch', `${id} is in the index but has no ### section`);
      for (const [id, line] of sectionIds) if (!indexIds.has(id)) add('error', featuresFile, line, 'index-mismatch', `${id} has a section but no index row`);
    }
    for (const id of [...sectionIds.keys(), ...indexIds.keys()]) features.add(id);
    featureCount = features.size;
    invariantCount = invariants.size;
  }

  // --- CHECKLIST.md -------------------------------------------------------------
  if (current) {
    const lines = readText(current.file).split('\n');
    let item = null;
    const finish = () => {
      if (!item) return;
      if (item.ticked && !item.evidence) {
        add('warn', current.file, item.line, 'no-evidence', `"${item.title}" is ticked with no Evidence: line`);
      }
      if (features.size && !item.features) {
        add('warn', current.file, item.line, 'no-features', `"${item.title}" names no Features: - which feature IDs does it deliver?`);
      }
    };
    lines.forEach((line, i) => {
      const m = line.match(/^\s*- \[( |x|X)\]\s+\*\*(.+?)\*\*/);
      if (m) {
        finish();
        item = { title: m[2], ticked: m[1] !== ' ', line: i + 1, evidence: false, features: false };
        return;
      }
      if (!item) return;
      if (/^#{1,6}\s/.test(line)) {
        finish();
        item = null;
        return;
      }
      const feat = line.match(/^\s*-?\s*\**Features:?\**:?\s*(.*)$/i);
      if (feat) {
        item.features = true;
        for (const [id] of feat[1].matchAll(FEATURE_ID)) {
          if (!features.size) add('warn', current.file, i + 1, 'no-feature-map', `${id} referenced but context/FEATURES.md does not exist`);
          else if (!features.has(id)) add('error', current.file, i + 1, 'unknown-feature', `${id} is not in FEATURES.md`);
        }
      }
      const ev = line.match(/^\s*-?\s*\**Evidence:?\**:?\s*(.*)$/i);
      if (ev) {
        item.evidence = true;
        for (const [, ref] of ev[1].matchAll(/`([^`]+)`/g)) {
          const p = ref.replace(/(#L\d+(-L?\d+)?|:\d+(-\d+)?)$/, '');
          if (!/[/.]/.test(p) || /\s/.test(p)) continue;
          if (!fs.existsSync(path.resolve(root, p))) add('error', current.file, i + 1, 'missing-evidence', `evidence ${p} does not exist`);
        }
      }
    });
    finish();
  }

  // --- BOARD.md -------------------------------------------------------------------
  const board = { Todo: 0, Working: 0, Blocked: 0, 'Ready for Review': 0, Done: 0 };
  let boardFound = false;
  if (current) {
    const boardFile = path.join(path.dirname(current.file), 'BOARD.md');
    if (!fs.existsSync(boardFile)) {
      add('warn', boardFile, 0, 'no-board', 'no BOARD.md - live work and handoffs have nowhere to survive the session');
    } else {
      boardFound = true;
      let cols = null;
      proseLines(readText(boardFile)).forEach((line, i) => {
        if (!line.trim().startsWith('|')) {
          cols = null;
          return;
        }
        const row = cells(line);
        if (row.every((c) => /^:?-+:?$/.test(c))) return;
        if (!cols) {
          const lower = row.map((c) => c.toLowerCase());
          if (lower.includes('status')) cols = { status: lower.indexOf('status'), note: lower.indexOf('note'), features: lower.indexOf('features'), task: 0 };
          return;
        }
        const status = row[cols.status] ?? '';
        const task = row[cols.task] || `row ${i + 1}`;
        const known = Object.keys(board).find((s) => s.toLowerCase() === status.toLowerCase());
        if (!known) {
          add('error', boardFile, i + 1, 'board-status', `"${task}": status "${status}" is not one of ${Object.keys(board).join(', ')}`);
          return;
        }
        board[known] += 1;
        if (known === 'Blocked' && !(row[cols.note] ?? '').trim()) add('error', boardFile, i + 1, 'blocked-no-reason', `"${task}" is Blocked with no reason in Note`);
        if (known === 'Done') add('warn', boardFile, i + 1, 'done-on-board', `"${task}" is Done - log it to the changelog and remove the row`);
        if (cols.features >= 0 && features.size) {
          for (const [id] of (row[cols.features] ?? '').matchAll(FEATURE_ID)) {
            if (!features.has(id)) add('error', boardFile, i + 1, 'unknown-feature', `${id} is not in FEATURES.md`);
          }
        }
      });
    }
  }

  // --- AGENTS.md ----------------------------------------------------------------
  const agentsFile = path.join(root, 'AGENTS.md');
  const rulesFile = path.join(contextDir, 'RULES.md');
  if (!fs.existsSync(agentsFile)) {
    add('warn', agentsFile, 0, 'unwired', 'no AGENTS.md - the context docs are not wired into any agent file');
  } else {
    const agents = readText(agentsFile);
    if (!/<!-- context-docs-kit:version \d+\.\d+\.\d+ -->/.test(agents)) {
      add('warn', agentsFile, 1, 'no-stamp', 'no context-docs-kit:version stamp - upgrading-context-docs cannot tell which template this is');
    }
    const starts = agents.split(RULES_START).length - 1;
    if (starts > 1) add('error', agentsFile, 0, 'rules-duplicated', 'two context-docs-kit:rules blocks - keep exactly one');
    if (starts === 1 && fs.existsSync(rulesFile)) {
      const block = agents.slice(agents.indexOf(RULES_START) + RULES_START.length, agents.indexOf(RULES_END));
      const section = rulesSection2(readText(rulesFile));
      if (section === null) add('error', rulesFile, 0, 'no-section-2', 'RULES.md has no "## 2. AI Assistant Rules" section');
      else if (normalize(block) !== normalize(section)) {
        add('error', agentsFile, agents.slice(0, agents.indexOf(RULES_START)).split('\n').length, 'rules-drift', 'the rules block differs from RULES.md §2 - refresh it between the markers');
      }
    } else if (starts === 0 && !/^@context\/RULES\.md\s*$/m.test(agents)) {
      add('warn', agentsFile, 0, 'rules-unwired', 'RULES.md §2 is neither imported nor inlined between context-docs-kit:rules markers');
    }
  }

  return summarize(findings, {
    version: current ? `v${current.n}` : null,
    docs: docs.length,
    features: featureCount,
    invariants: invariantCount,
    ...(boardFound ? { board } : {}),
  });
}

/** RULES.md §2 body: from the "## 2." heading's next line to the next "## " heading. */
function rulesSection2(text) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => /^## 2\.\s/.test(l));
  if (start < 0) return null;
  let end = lines.findIndex((l, i) => i > start && /^## /.test(l));
  if (end < 0) end = lines.length;
  return lines.slice(start + 1, end).join('\n');
}

function normalize(s) {
  return s
    .split('\n')
    .filter((l) => !/^## 2\.\s/.test(l))
    .map((l) => l.trimEnd())
    .join('\n')
    .trim();
}

function summarize(findings, info) {
  const order = { error: 0, warn: 1 };
  findings.sort((a, b) => order[a.level] - order[b.level] || a.file.localeCompare(b.file) || a.line - b.line);
  return {
    ok: !findings.some((f) => f.level === 'error'),
    errors: findings.filter((f) => f.level === 'error').length,
    warnings: findings.filter((f) => f.level === 'warn').length,
    info,
    findings,
  };
}

export function formatReport(result) {
  const out = [];
  const { info } = result;
  const facts = [
    info.version && `version ${info.version}`,
    info.docs != null && `${info.docs} docs`,
    info.features && `${info.features} features`,
    info.invariants && `${info.invariants} invariants`,
    info.board && `board ${Object.entries(info.board).filter(([, n]) => n).map(([s, n]) => `${n} ${s}`).join(', ') || 'empty'}`,
  ].filter(Boolean);
  out.push(`context check: ${result.errors} error(s), ${result.warnings} warning(s)${facts.length ? ` - ${facts.join(', ')}` : ''}`);
  for (const f of result.findings) {
    const where = f.line ? `${f.file}:${f.line}` : f.file;
    out.push(`  ${f.level === 'error' ? 'ERROR' : 'warn '} ${where}  [${f.rule}] ${f.message}`);
  }
  return out.join('\n');
}

/** Run as a script: `node check-context.mjs [--root <dir>] [--json]`. */
export function main(argv = process.argv.slice(2)) {
  const json = argv.includes('--json');
  const i = argv.indexOf('--root');
  let root = i >= 0 ? path.resolve(argv[i + 1] ?? '.') : null;
  if (!root) {
    // Installed as <repo>/context/check-context.mjs: the repo is its parent.
    const here = path.dirname(fileURLToPath(import.meta.url));
    root = path.basename(here) === 'context' ? path.dirname(here) : process.cwd();
  }
  const result = checkContext(root);
  console.log(json ? JSON.stringify(result, null, 2) : formatReport(result));
  return result.ok ? 0 : 1;
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) process.exitCode = main();
