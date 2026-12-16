/**
 * Unified Memory runtime for context-docs-kit.
 *
 * Manages:
 *   - Team-shared memory in `context/MEMORY/{patterns,decisions,shortcuts}.md` (committed)
 *   - Ephemeral session handoffs in `.context-kit/sessions/` (gitignored)
 *   - Codebase `shortcut: <limit>, <when to upgrade>` comment scanning
 *   - Pattern promotion hints into RULES.md / ARCHITECTURE.md / repo skills
 */
import fs from 'node:fs';
import path from 'node:path';
import { ensureGitignore, resolveKitPaths, slugify } from './kit-paths.mjs';

const SKIP_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.next',
  '.nuxt',
  '.context-kit',
  '.superpowers',
  '.agents',
  '.claude',
  '.codex',
  '.gemini',
]);

const TEXT_EXTENSIONS = new Set([
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
  '.py', '.go', '.rs', '.rb', '.java', '.kt', '.swift',
  '.cs', '.php', '.sh', '.bash', '.zsh', '.ps1',
  '.css', '.scss', '.html', '.svelte', '.vue', '.astro',
  '.sql', '.yaml', '.yml', '.toml',
]);

const PATTERNS_HEADER = `# Team Memory — Patterns & Gotchas

Learned codebase conventions, edge cases, and repeatable lessons.
Mature patterns should be promoted to \`context/RULES.md\`, \`context/ARCHITECTURE.md\`, or a project skill.
`;

const DECISIONS_HEADER = `# Team Memory — Micro-Decisions

Lightweight trade-off notes captured between formal \`context/*.md\` revisions.
`;

const SHORTCUTS_HEADER = `# Technical Debt Ledger — \`shortcut:\` Comments

Auto-synced from \`shortcut: <limit>, <when to upgrade>\` comments in source files.
`;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function timestampSlug(now = new Date()) {
  return now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

function splitList(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

/**
 * Initialize `context/MEMORY/` templates, `.context-kit/sessions/`, and `.gitignore`.
 * Never overwrites existing memory files.
 *
 * @param {string} [cwd=process.cwd()]
 */
export function initMemory(cwd = process.cwd()) {
  const paths = resolveKitPaths(cwd);
  fs.mkdirSync(paths.memoryDir, { recursive: true });
  fs.mkdirSync(paths.sessionsDir, { recursive: true });
  const gitignore = ensureGitignore(paths.root);

  const created = [];
  const files = [
    [paths.patternsFile, PATTERNS_HEADER],
    [paths.decisionsFile, DECISIONS_HEADER],
    [paths.shortcutsFile, SHORTCUTS_HEADER],
  ];

  for (const [file, content] of files) {
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, content);
      created.push(path.relative(paths.root, file));
    }
  }

  return { paths, created, gitignore };
}

/**
 * Save a structured session handoff in `.context-kit/sessions/`.
 *
 * @param {object} data
 * @param {string} [cwd=process.cwd()]
 */
export function saveSession(data, cwd = process.cwd()) {
  const task = String(data?.task || '').trim();
  if (!task) throw new Error('memory save requires --task "<summary>"');

  const { paths } = initMemory(cwd);
  const now = new Date();
  const id = `${timestampSlug(now)}-${slugify(task, 'session')}`;
  const entry = {
    id,
    savedAt: now.toISOString(),
    task,
    slice: data.slice ? String(data.slice).trim() : '',
    files: splitList(data.files),
    blockers: splitList(data.blockers),
    checks: data.checks ? String(data.checks).trim() : '',
    next: data.next ? String(data.next).trim() : '',
    notes: data.notes ? String(data.notes).trim() : '',
  };

  const mdLines = [
    `# Session Handoff — ${entry.task}`,
    '',
    `- **Saved:** ${entry.savedAt}`,
    ...(entry.slice ? [`- **Slice:** ${entry.slice}`] : []),
    ...(entry.checks ? [`- **Verification:** ${entry.checks}`] : []),
    ...(entry.files.length ? [`- **Files:** ${entry.files.map((f) => `\`${f}\``).join(', ')}`] : []),
    ...(entry.blockers.length ? [`- **Blockers:** ${entry.blockers.join('; ')}`] : []),
    ...(entry.next ? ['', '## Next Exact Step', '', entry.next] : []),
    ...(entry.notes ? ['', '## Notes', '', entry.notes] : []),
    '',
  ];

  const mdPath = path.join(paths.sessionsDir, `${id}.md`);
  const latestPath = path.join(paths.sessionsDir, 'latest.json');
  fs.writeFileSync(mdPath, mdLines.join('\n'));
  fs.writeFileSync(latestPath, JSON.stringify(entry, null, 2) + '\n');

  return { entry, mdPath, latestPath };
}

/**
 * List saved session handoffs newest-first.
 *
 * @param {string} [cwd=process.cwd()]
 */
export function listSessions(cwd = process.cwd()) {
  const paths = resolveKitPaths(cwd);
  if (!fs.existsSync(paths.sessionsDir)) return [];

  return fs
    .readdirSync(paths.sessionsDir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .reverse()
    .map((file) => {
      const fullPath = path.join(paths.sessionsDir, file);
      const content = fs.readFileSync(fullPath, 'utf8');
      const titleMatch = content.match(/^#\s+Session Handoff\s+[—-]\s+(.+)$/m);
      const savedMatch = content.match(/^\-\s+\*\*Saved:\*\*\s+(.+)$/m);
      return {
        id: file.replace(/\.md$/, ''),
        file: path.relative(paths.root, fullPath),
        task: titleMatch ? titleMatch[1].trim() : file,
        savedAt: savedMatch ? savedMatch[1].trim() : '',
        content,
      };
    });
}

/**
 * Resume the latest (or named) session handoff plus recent team memory highlights.
 *
 * @param {{ id?: string }} [options]
 * @param {string} [cwd=process.cwd()]
 */
export function resumeSession({ id } = {}, cwd = process.cwd()) {
  const paths = resolveKitPaths(cwd);
  const latestPath = path.join(paths.sessionsDir, 'latest.json');
  let session = null;

  if (id) {
    const sessions = listSessions(cwd);
    const match = sessions.find((s) => s.id === id || s.id.includes(id));
    if (!match) throw new Error(`session not found: ${id}`);
    session = match;
  } else if (fs.existsSync(latestPath)) {
    const parsed = JSON.parse(fs.readFileSync(latestPath, 'utf8'));
    const mdFile = path.join(paths.sessionsDir, `${parsed.id}.md`);
    session = {
      ...parsed,
      content: fs.existsSync(mdFile) ? fs.readFileSync(mdFile, 'utf8') : '',
    };
  } else {
    const sessions = listSessions(cwd);
    if (sessions.length) session = sessions[0];
  }

  const teamMemory = readTeamMemory(cwd);
  return { session, teamMemory };
}

/**
 * Append a dated pattern or micro-decision to `context/MEMORY/`.
 *
 * @param {{ kind?: 'pattern'|'decision', title: string, body: string, tags?: string|string[], source?: string }} entry
 * @param {string} [cwd=process.cwd()]
 */
export function rememberEntry(entry, cwd = process.cwd()) {
  const kind = (entry?.kind || 'pattern').toLowerCase();
  if (!['pattern', 'decision'].includes(kind)) {
    throw new Error(`unknown memory kind: ${kind} (expected pattern or decision)`);
  }
  const title = String(entry?.title || '').trim();
  const body = String(entry?.body || '').trim();
  if (!title) throw new Error('memory remember requires --title "<title>"');
  if (!body) throw new Error('memory remember requires --body "<details>"');

  const { paths } = initMemory(cwd);
  const targetFile = kind === 'decision' ? paths.decisionsFile : paths.patternsFile;
  const tags = splitList(entry.tags);
  const source = entry.source ? String(entry.source).trim() : '';

  const block = [
    '',
    `## ${todayIso()} — ${title}`,
    ...(tags.length ? [`- **Tags:** ${tags.map((t) => `\`${t}\``).join(', ')}`] : []),
    ...(source ? [`- **Source:** ${source}`] : []),
    '- **Status:** active',
    '',
    body,
    '',
  ].join('\n');

  fs.appendFileSync(targetFile, block);
  return { kind, title, file: path.relative(paths.root, targetFile) };
}

/**
 * Parse `## ...` entries from a memory markdown file.
 *
 * @param {string} content
 */
export function parseMemoryEntries(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const parts = normalized.split(/\n(?=##\s+)/);
  const entries = [];

  for (const part of parts) {
    const match = part.match(/^##\s+(?:(\d{4}-\d{2}-\d{2})\s+[—-]\s+)?(.+)\n([\s\S]*)$/);
    if (!match) continue;
    const date = match[1] || '';
    const title = match[2].trim();
    const rest = match[3].trim();
    const statusMatch = rest.match(/^\-\s+\*\*Status:\*\*\s+(.+)$/m);
    const tagsMatch = rest.match(/^\-\s+\*\*Tags:\*\*\s+(.+)$/m);
    entries.push({
      date,
      title,
      status: statusMatch ? statusMatch[1].trim() : 'active',
      tags: tagsMatch ? tagsMatch[1].replace(/`/g, '').split(',').map((t) => t.trim()).filter(Boolean) : [],
      raw: part.trim(),
    });
  }

  return entries;
}

/**
 * Read all team memory files in `context/MEMORY/`.
 *
 * @param {string} [cwd=process.cwd()]
 */
export function readTeamMemory(cwd = process.cwd()) {
  const paths = resolveKitPaths(cwd);
  const readSafe = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
  const patternsRaw = readSafe(paths.patternsFile);
  const decisionsRaw = readSafe(paths.decisionsFile);
  const shortcutsRaw = readSafe(paths.shortcutsFile);

  return {
    patterns: parseMemoryEntries(patternsRaw),
    decisions: parseMemoryEntries(decisionsRaw),
    patternsRaw,
    decisionsRaw,
    shortcutsRaw,
  };
}

/**
 * Search across team memory (`context/MEMORY/`) and/or local sessions (`.context-kit/sessions/`).
 *
 * @param {string} query
 * @param {{ scope?: 'all'|'team'|'sessions' }} [options]
 * @param {string} [cwd=process.cwd()]
 */
export function searchMemory(query, { scope = 'all' } = {}, cwd = process.cwd()) {
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) throw new Error('memory search requires a query');

  const paths = resolveKitPaths(cwd);
  const hits = [];

  const scanFile = (filePath, kind) => {
    if (!fs.existsSync(filePath)) return;
    const text = fs.readFileSync(filePath, 'utf8');
    const lines = text.split(/\r?\n/);
    let currentHeading = path.basename(filePath);
    for (let i = 0; i < lines.length; i += 1) {
      if (lines[i].startsWith('## ') || lines[i].startsWith('# ')) {
        currentHeading = lines[i].replace(/^#+\s*/, '').trim();
      }
      if (lines[i].toLowerCase().includes(needle)) {
        hits.push({
          kind,
          file: path.relative(paths.root, filePath),
          line: i + 1,
          heading: currentHeading,
          text: lines[i].trim(),
        });
      }
    }
  };

  if (scope === 'all' || scope === 'team') {
    scanFile(paths.patternsFile, 'pattern');
    scanFile(paths.decisionsFile, 'decision');
    scanFile(paths.shortcutsFile, 'shortcut');
  }

  if ((scope === 'all' || scope === 'sessions') && fs.existsSync(paths.sessionsDir)) {
    for (const file of fs.readdirSync(paths.sessionsDir).filter((f) => f.endsWith('.md')).sort().reverse()) {
      scanFile(path.join(paths.sessionsDir, file), 'session');
    }
  }

  return hits;
}

/**
 * Scan repository source files for `shortcut: <limit>, <when to upgrade>` comments.
 *
 * @param {string} [cwd=process.cwd()]
 */
export function scanShortcuts(cwd = process.cwd()) {
  const root = path.resolve(cwd);
  const results = [];

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name));
        continue;
      }
      const ext = path.extname(entry.name).toLowerCase();
      if (!TEXT_EXTENSIONS.has(ext)) continue;

      const full = path.join(dir, entry.name);
      const content = fs.readFileSync(full, 'utf8');
      if (!content.includes('shortcut:')) continue;

      const lines = content.split(/\r?\n/);
      for (let i = 0; i < lines.length; i += 1) {
        const match = lines[i].match(/(?:\/\/|#|\/\*|<!--)\s*shortcut:\s*(.+?)(?:\*\/|-->)?$/i);
        if (match) {
          results.push({
            file: path.relative(root, full).replace(/\\/g, '/'),
            line: i + 1,
            note: match[1].trim(),
          });
        }
      }
    }
  };

  walk(root);
  return results;
}

/**
 * Scan the repo for `shortcut:` comments and sync `context/MEMORY/shortcuts.md`.
 *
 * @param {string} [cwd=process.cwd()]
 */
export function syncShortcuts(cwd = process.cwd()) {
  const { paths } = initMemory(cwd);
  const items = scanShortcuts(cwd);

  const lines = [
    SHORTCUTS_HEADER.trimEnd(),
    '',
    `_Last synced: ${todayIso()} (${items.length} active shortcut${items.length === 1 ? '' : 's'})_`,
    '',
  ];

  if (!items.length) {
    lines.push('_No `shortcut:` comments found in source files._', '');
  } else {
    lines.push('| Location | Limit & Upgrade Trigger |', '|---|---|');
    for (const item of items) {
      const safeNote = item.note.replace(/\|/g, '\\|');
      lines.push(`| \`${item.file}:${item.line}\` | ${safeNote} |`);
    }
    lines.push('');
  }

  fs.writeFileSync(paths.shortcutsFile, lines.join('\n'));
  return { count: items.length, items, file: path.relative(paths.root, paths.shortcutsFile) };
}

/**
 * Mark an active pattern/decision as promoted and return a target guidance snippet.
 *
 * @param {string} query
 * @param {{ to?: 'rules'|'architecture'|'skill' }} [options]
 * @param {string} [cwd=process.cwd()]
 */
export function promoteMemory(query, { to = 'rules' } = {}, cwd = process.cwd()) {
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) throw new Error('memory promote requires a pattern title or substring');

  const target = to.toLowerCase();
  const targetDoc = {
    rules: 'context/RULES.md (§2.3 or §4)',
    architecture: 'context/ARCHITECTURE.md',
    skill: '.agents/skills/<name>/SKILL.md',
  }[target];
  if (!targetDoc) throw new Error(`unknown --to target: ${to} (expected rules, architecture, or skill)`);

  const paths = resolveKitPaths(cwd);
  for (const filePath of [paths.patternsFile, paths.decisionsFile]) {
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    const entries = parseMemoryEntries(raw);
    const hit = entries.find((e) => e.title.toLowerCase().includes(needle));
    if (!hit) continue;

    const updatedEntry = hit.raw.includes('- **Status:**')
      ? hit.raw.replace(/^\-\s+\*\*Status:\*\*.*$/m, `- **Status:** promoted -> ${targetDoc} (${todayIso()})`)
      : `${hit.raw}\n- **Status:** promoted -> ${targetDoc} (${todayIso()})`;

    fs.writeFileSync(filePath, raw.replace(hit.raw, updatedEntry));
    return {
      title: hit.title,
      sourceFile: path.relative(paths.root, filePath),
      targetDoc,
      entry: hit.raw,
    };
  }

  throw new Error(`no memory entry matching "${query}" found in context/MEMORY/`);
}
