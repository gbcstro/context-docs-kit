/**
 * Canonical workspace paths and .gitignore hygiene for context-docs-kit runtime tools.
 *
 * Team-shared memory lives under `context/MEMORY/` (committed).
 * Ephemeral canvas artifacts, session handoffs, and the compiled control pane
 * live under `.context-kit/` (gitignored).
 */
import fs from 'node:fs';
import path from 'node:path';

export const SCRATCH_DIR_NAME = '.context-kit';
export const MEMORY_SUBDIR = path.join('context', 'MEMORY');

/**
 * Resolve all kit runtime paths for a repository root.
 *
 * @param {string} [cwd=process.cwd()]
 */
export function resolveKitPaths(cwd = process.cwd()) {
  const root = path.resolve(cwd);
  const contextDir = path.join(root, 'context');
  const memoryDir = path.join(root, 'context', 'MEMORY');
  const progressDir = path.join(contextDir, 'PROGRESS');
  const scratchDir = path.join(root, SCRATCH_DIR_NAME);
  const canvasDir = path.join(scratchDir, 'canvas');
  const sessionsDir = path.join(scratchDir, 'sessions');
  const controlPaneFile = path.join(scratchDir, 'control-pane.html');

  return {
    root,
    contextDir,
    memoryDir,
    progressDir,
    scratchDir,
    canvasDir,
    sessionsDir,
    controlPaneFile,
    patternsFile: path.join(memoryDir, 'patterns.md'),
    decisionsFile: path.join(memoryDir, 'decisions.md'),
    shortcutsFile: path.join(memoryDir, 'shortcuts.md'),
  };
}

/**
 * Ensure `.context-kit/` (and `.superpowers/` when requested) are present in `.gitignore`.
 * Creates `.gitignore` if missing; preserves existing lines and line endings.
 *
 * @param {string} [cwd=process.cwd()]
 * @param {{ includeSuperpowers?: boolean }} [options]
 * @returns {{ updated: boolean, path: string, added: string[] }}
 */
export function ensureGitignore(cwd = process.cwd(), { includeSuperpowers = false } = {}) {
  const root = path.resolve(cwd);
  const gitignorePath = path.join(root, '.gitignore');
  const required = [`${SCRATCH_DIR_NAME}/`];
  if (includeSuperpowers) required.push('.superpowers/');

  const existing = fs.existsSync(gitignorePath) ? fs.readFileSync(gitignorePath, 'utf8') : '';
  const eol = existing.includes('\r\n') ? '\r\n' : '\n';
  const lines = existing
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const added = [];
  for (const entry of required) {
    const bare = entry.replace(/\/$/, '');
    const present = lines.some((l) => l === entry || l === bare || l === `/${entry}` || l === `/${bare}`);
    if (!present) added.push(entry);
  }

  if (!added.length) {
    return { updated: false, path: gitignorePath, added: [] };
  }

  const trimmed = existing.replace(/[\r\n]+$/, '');
  const prefix = trimmed ? `${trimmed}${eol}` : '';
  const block = added.join(eol) + eol;
  fs.writeFileSync(gitignorePath, `${prefix}${block}`);
  return { updated: true, path: gitignorePath, added };
}

/**
 * Escape text safely for HTML interpolation.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Serialize JSON safely for embedding inside an HTML `<script>` tag.
 * Escapes `<` so `</script>` or `<!--` in user strings can never break out.
 *
 * @param {unknown} data
 * @returns {string}
 */
export function safeJsonForHtml(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * Convert arbitrary text into a safe kebab-case filename slug.
 *
 * @param {string} text
 * @param {string} [fallback='item']
 * @returns {string}
 */
export function slugify(text, fallback = 'item') {
  const slug = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || fallback;
}
