/**
 * Zero-dependency static UI craft, accessibility, and anti-slop defect checker
 * for `frontend-craft`. Scans frontend source files and reports actionable findings.
 */
import fs from 'node:fs';
import path from 'node:path';

const UI_EXTENSIONS = new Set(['.html', '.htm', '.css', '.scss', '.jsx', '.tsx', '.vue', '.svelte', '.astro']);
const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.astro',
  '.context-kit',
  'dist',
  'build',
  'out',
  'coverage',
]);

const RULES = [
  {
    id: 'no-lorem-ipsum',
    severity: 'error',
    extensions: UI_EXTENSIONS,
    test: (line) => /\blorem\s+ipsum\b|\bdolor\s+sit\s+amet\b/i.test(line),
    message: 'Placeholder Lorem Ipsum copy found — replace with realistic domain copy.',
  },
  {
    id: 'no-unreplaced-outline-none',
    severity: 'error',
    extensions: UI_EXTENSIONS,
    test: (line) =>
      (/\boutline\s*:\s*(none|0)\b/i.test(line) || /\boutline-none\b/.test(line)) &&
      !/focus-visible|ring-|outline-2|box-shadow/i.test(line),
    message: 'Focus outline stripped without a visible :focus-visible replacement.',
  },
  {
    id: 'no-img-missing-alt',
    severity: 'error',
    extensions: new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro']),
    test: (line) => /<img\b(?![^>]*\balt\s*=)[^>]*>/i.test(line),
    message: '<img> element is missing an alt attribute (use alt="" for decorative images).',
  },
  {
    id: 'no-100vh-mobile',
    severity: 'warn',
    extensions: UI_EXTENSIONS,
    test: (line) => /\b100vh\b|\bh-screen\b|\bmin-h-screen\b/.test(line) && !/\bdvh\b/.test(line),
    message: 'Uses 100vh/h-screen without 100dvh — mobile browser chrome can clip or jump layout.',
  },
  {
    id: 'no-transition-all',
    severity: 'warn',
    extensions: UI_EXTENSIONS,
    test: (line) => /\btransition\s*:\s*all\b/i.test(line) || /\btransition-all\b/.test(line),
    message: 'Avoid transition: all — animate explicit compositor properties (transform, opacity).',
  },
  {
    id: 'no-terracotta-ai-default',
    severity: 'warn',
    extensions: UI_EXTENSIONS,
    test: (line) => /#d97757\b/i.test(line),
    message: 'Default AI terracotta hex (#D97757) detected — verify this is an intentional brand token.',
  },
  {
    id: 'no-unsafe-innerhtml',
    severity: 'warn',
    extensions: new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro']),
    test: (line) =>
      (/\bdangerouslySetInnerHTML\b|\.innerHTML\s*=/.test(line)) &&
      !/DOMPurify|sanitize/i.test(line),
    message: 'Unchecked innerHTML/dangerouslySetInnerHTML — sanitize untrusted HTML or use textContent.',
  },
  {
    id: 'no-target-blank-unsafe',
    severity: 'warn',
    extensions: new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro']),
    test: (line) => /target\s*=\s*["']_blank["']/i.test(line) && !/noopener|noreferrer/i.test(line),
    message: 'target="_blank" link without rel="noopener noreferrer".',
  },
  {
    id: 'no-important-hack',
    severity: 'warn',
    extensions: new Set(['.css', '.scss']),
    test: (line) => /!important\b/.test(line),
    message: '!important override detected — prefer flat selectors and CSS @layer ordering.',
  },
  {
    id: 'no-raw-placeholder-email',
    severity: 'warn',
    extensions: UI_EXTENSIONS,
    test: (line) => /[a-z0-9._%+-]+@(gmail|yahoo|hotmail)\.com\b/i.test(line),
    message: 'Consumer email domain in UI template — use .example (e.g. alex@acme.example) for placeholder data.',
  },
];

function collectFiles(targetPath, out = []) {
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    if (UI_EXTENSIONS.has(path.extname(targetPath).toLowerCase())) out.push(targetPath);
    return out;
  }
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else if (entry.isFile() && UI_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Scan a file or directory of frontend sources for craft/a11y/anti-slop defects.
 *
 * @param {string} [targetDir=process.cwd()]
 * @param {{ cwd?: string }} [options]
 */
export function runUiCheck(targetDir = '.', { cwd = process.cwd() } = {}) {
  const root = path.resolve(cwd);
  const resolved = path.resolve(root, targetDir);
  if (!fs.existsSync(resolved)) {
    throw new Error(`ui-check target not found: ${resolved}`);
  }

  const files = collectFiles(resolved);
  const findings = [];

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const rel = path.relative(root, file).replace(/\\/g, '/');
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);

    lines.forEach((line, idx) => {
      for (const rule of RULES) {
        if (!rule.extensions.has(ext)) continue;
        if (rule.test(line)) {
          findings.push({
            file: rel,
            line: idx + 1,
            rule: rule.id,
            severity: rule.severity,
            message: rule.message,
          });
        }
      }
    });
  }

  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.filter((f) => f.severity === 'warn').length;

  return {
    target: path.relative(root, resolved).replace(/\\/g, '/') || '.',
    filesScanned: files.length,
    errors,
    warnings,
    findings,
  };
}

/**
 * Format ui-check findings for concise terminal output.
 *
 * @param {ReturnType<typeof runUiCheck>} report
 */
export function formatUiCheck(report) {
  const header = `ui-check: scanned ${report.filesScanned} file(s) in ${report.target} — ${report.errors} error(s), ${report.warnings} warning(s)`;
  if (!report.findings.length) return `${header}\nNo craft or anti-slop defects found.`;

  const lines = [header, ''];
  for (const f of report.findings) {
    lines.push(`  [${f.severity.toUpperCase()}] ${f.file}:${f.line} (${f.rule}) — ${f.message}`);
  }
  return lines.join('\n');
}
