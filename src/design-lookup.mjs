/**
 * Pure Node design-catalog search for `frontend-craft` and `DESIGN.md` passes.
 * Replaces external Python/CSV lookup tools with a zero-dependency Node module.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_CATALOG_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  'data',
  'design-catalog.json',
);

export const DESIGN_CATEGORIES = ['palette', 'font', 'style', 'ux', 'stack', 'chart', 'icon', 'rtl'];

const CATEGORY_TO_KEY = {
  palette: 'palettes',
  palettes: 'palettes',
  font: 'fonts',
  fonts: 'fonts',
  typography: 'fonts',
  style: 'styles',
  styles: 'styles',
  ux: 'ux',
  a11y: 'ux',
  stack: 'stacks',
  stacks: 'stacks',
  chart: 'charts',
  charts: 'charts',
  icon: 'icons',
  icons: 'icons',
  rtl: 'rtl',
  i18n: 'rtl',
};

let cachedCatalog = null;

/**
 * Load the bundled design catalog JSON.
 *
 * @param {string} [catalogPath=DEFAULT_CATALOG_PATH]
 */
export function loadDesignCatalog(catalogPath = DEFAULT_CATALOG_PATH) {
  if (catalogPath === DEFAULT_CATALOG_PATH && cachedCatalog) return cachedCatalog;
  const parsed = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  if (catalogPath === DEFAULT_CATALOG_PATH) cachedCatalog = parsed;
  return parsed;
}

function tokenize(query) {
  return String(query || '')
    .toLowerCase()
    .split(/[^a-z0-9+-]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function scoreItem(item, tokens) {
  if (!tokens.length) return 1;
  const domains = (item.domains || []).join(' ').toLowerCase();
  const title = `${item.id || ''} ${item.name || ''}`.toLowerCase();
  const body = JSON.stringify(item).toLowerCase();

  let score = 0;
  for (const tok of tokens) {
    if (domains.includes(tok)) score += 5;
    if (title.includes(tok)) score += 4;
    else if (body.includes(tok)) score += 1;
  }
  return score;
}

/**
 * Search the design catalog across one or all categories.
 *
 * @param {string} query
 * @param {{ category?: string, limit?: number, catalogPath?: string }} [options]
 */
export function lookupDesign(
  query,
  { category = 'all', limit = 5, rtl = false, catalogPath = DEFAULT_CATALOG_PATH } = {},
) {
  const catalog = loadDesignCatalog(catalogPath);
  const tokens = tokenize(query);
  const catNorm = String(category || 'all').toLowerCase();

  let keys;
  if (catNorm === 'all') {
    keys = ['palettes', 'fonts', 'styles', 'ux', 'stacks', 'charts', 'icons', 'rtl'];
  } else {
    const mapped = CATEGORY_TO_KEY[catNorm];
    if (!mapped) {
      throw new Error(`unknown design category: ${category} (expected all, ${DESIGN_CATEGORIES.join(', ')})`);
    }
    keys = [mapped];
  }

  const results = [];
  for (const key of keys) {
    const singular = key === 'ux' || key === 'rtl' ? key : key.replace(/s$/, '');
    for (const item of catalog[key] || []) {
      const score = scoreItem(item, tokens);
      if (score > 0) results.push({ category: singular, score, item });
    }
  }

  results.sort(
    (a, b) =>
      b.score - a.score ||
      DESIGN_CATEGORIES.indexOf(a.category) - DESIGN_CATEGORIES.indexOf(b.category),
  );
  const sliced = results.slice(0, Math.max(1, limit));

  if (rtl) {
    const existingIds = new Set(sliced.map((r) => r.item.id));
    for (const item of catalog.rtl || []) {
      if (!existingIds.has(item.id)) {
        sliced.push({ category: 'rtl', score: 1, item });
      }
    }
  }

  return sliced;
}

function pickTop(catalog, key, tokens) {
  const list = catalog[key] || [];
  if (!list.length) return null;
  let best = list[0];
  let bestScore = -1;
  for (const item of list) {
    const score = scoreItem(item, tokens);
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return best;
}

function pickTopN(catalog, key, tokens, count) {
  const list = catalog[key] || [];
  return list
    .map((item) => ({ item, score: scoreItem(item, tokens) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((entry) => entry.item);
}

/**
 * Synthesize a cohesive Design System Brief (palette + font + style + dials + UX + stack + anti-patterns).
 *
 * @param {string} query
 * @param {{ rtl?: boolean, catalogPath?: string }} [options]
 */
export function synthesizeDesignBrief(query, { rtl = false, catalogPath = DEFAULT_CATALOG_PATH } = {}) {
  const catalog = loadDesignCatalog(catalogPath);
  const tokens = tokenize(query);

  const palette = pickTop(catalog, 'palettes', tokens);
  const font = pickTop(catalog, 'fonts', rtl ? [...tokens, 'arabic', 'rtl'] : tokens);
  const style = pickTop(catalog, 'styles', tokens);
  const stack = pickTop(catalog, 'stacks', tokens);
  const ux = pickTopN(catalog, 'ux', tokens, 4);
  const rtlRules = rtl ? catalog.rtl || [] : [];

  const antiPatterns = [...new Set([...(palette?.antiPatterns || []), ...(style?.avoid || [])])];

  return {
    query: query || 'Baseline Seed',
    businessKind: palette?.businessKind || 'software',
    surfaceMode: style?.surfaceMode || 'Operate',
    dials: style?.dials || { DESIGN_VARIANCE: 5, MOTION_INTENSITY: 3, VISUAL_DENSITY: 5 },
    palette,
    font,
    style,
    stack,
    ux,
    rtl: rtlRules,
    antiPatterns,
  };
}

/**
 * Format a synthesized Design System Brief as concise Markdown/terminal text.
 *
 * @param {ReturnType<typeof synthesizeDesignBrief>} brief
 */
export function formatDesignBrief(brief) {
  const lines = [
    `# Design System Brief — ${brief.query}`,
    '',
    `- **Business Kind:** \`${brief.businessKind}\``,
    `- **Surface Mode:** \`${brief.surfaceMode}\``,
    `- **Taste Dials:** \`DESIGN_VARIANCE=${brief.dials.DESIGN_VARIANCE}\` | \`MOTION_INTENSITY=${brief.dials.MOTION_INTENSITY}\` | \`VISUAL_DENSITY=${brief.dials.VISUAL_DENSITY}\``,
    '',
  ];

  if (brief.palette) {
    lines.push(`## Palette — ${brief.palette.name} (\`${brief.palette.id}\`)`);
    for (const [k, v] of Object.entries(brief.palette.tokens || {})) {
      lines.push(`- \`${k}\`: \`${v}\``);
    }
    if (brief.palette.contrastNote) lines.push(`- **Contrast:** ${brief.palette.contrastNote}`);
    lines.push('');
  }

  if (brief.font) {
    lines.push(`## Typography — ${brief.font.name} (\`${brief.font.id}\`)`);
    lines.push(`- **Display:** ${brief.font.display}`);
    lines.push(`- **Body:** ${brief.font.body}`);
    lines.push(`- **Mono:** ${brief.font.mono}`);
    if (brief.font.scaleRatio) lines.push(`- **Scale Ratio:** ${brief.font.scaleRatio}`);
    if (brief.font.notes) lines.push(`- **Notes:** ${brief.font.notes}`);
    lines.push('');
  }

  if (brief.style) {
    lines.push(`## Layout & Style — ${brief.style.name} (\`${brief.style.id}\`)`);
    for (const p of brief.style.principles || []) lines.push(`- ${p}`);
    lines.push('');
  }

  if (brief.stack) {
    lines.push(`## Stack Guidance — ${brief.stack.name}`);
    for (const g of brief.stack.guidance || []) lines.push(`- ${g}`);
    lines.push('');
  }

  if (brief.ux?.length) {
    lines.push('## Core UX & Platform Rules');
    for (const u of brief.ux) lines.push(`- **${u.name}:** ${u.rule}`);
    lines.push('');
  }

  if (brief.rtl?.length) {
    lines.push('## RTL & BiDi Rules');
    for (const r of brief.rtl) lines.push(`- **${r.name}:** ${r.rule}`);
    lines.push('');
  }

  if (brief.antiPatterns?.length) {
    lines.push('## Anti-Patterns to Reject');
    for (const a of brief.antiPatterns) lines.push(`- ${a}`);
    lines.push('');
  }

  return lines.join('\n').trimEnd();
}

/**
 * Persist a synthesized Design System Brief as Markdown.
 *
 * @param {string} query
 * @param {ReturnType<typeof synthesizeDesignBrief>} brief
 * @param {{ outPath?: string, cwd?: string }} [options]
 */
export function persistDesignBrief(query, brief, { outPath, cwd = process.cwd() } = {}) {
  const root = path.resolve(cwd);
  const dest = outPath
    ? path.resolve(root, outPath)
    : path.join(root, '.context-kit', 'design-brief.md');
  fs.mkdirSync(path.dirname(dest), { recursive: true });

  const content = [
    formatDesignBrief(brief),
    '',
    `_Generated by \`npx context-docs-kit design-lookup --brief\` on ${new Date().toISOString().slice(0, 10)}_`,
    '',
  ].join('\n');
  fs.writeFileSync(dest, content);
  return { outPath: dest };
}

/**
 * Persist a design lookup result set as a Markdown brief (e.g. `.context-kit/design-brief.md` or custom path).
 *
 * @param {string} query
 * @param {ReturnType<typeof lookupDesign>} results
 * @param {{ outPath?: string, cwd?: string }} [options]
 */
export function persistDesignLookup(query, results, { outPath, cwd = process.cwd() } = {}) {
  const root = path.resolve(cwd);
  const dest = outPath
    ? path.resolve(root, outPath)
    : path.join(root, '.context-kit', 'design-brief.md');
  fs.mkdirSync(path.dirname(dest), { recursive: true });

  const lines = [
    `# Design Brief — ${query || 'Baseline Seed'}`,
    '',
    `_Generated by \`npx context-docs-kit design-lookup\` on ${new Date().toISOString().slice(0, 10)}_`,
    '',
    '```text',
    formatDesignLookup(results),
    '```',
    '',
  ];
  fs.writeFileSync(dest, lines.join('\n'));
  return { outPath: dest, count: results.length };
}

/**
 * Format design lookup results as concise terminal text.
 *
 * @param {ReturnType<typeof lookupDesign>} results
 */
export function formatDesignLookup(results) {
  if (!results.length) return 'No matching design catalog entries found.';
  const lines = [];
  for (const { category, item } of results) {
    lines.push(`[${category}] ${item.name} (${item.id})`);
    if (item.domains?.length) lines.push(`  domains: ${item.domains.join(', ')}`);
    if (item.tokens) {
      lines.push(
        `  tokens:  bg=${item.tokens['--bg-base']} surface=${item.tokens['--surface']} text=${item.tokens['--text-primary']} accent=${item.tokens['--accent-primary']}`,
      );
      if (item.contrastNote) lines.push(`  note:    ${item.contrastNote}`);
    }
    if (item.display) {
      lines.push(`  fonts:   display=${item.display} | body=${item.body} | mono=${item.mono}`);
    }
    if (item.dials) {
      lines.push(
        `  dials:   variance=${item.dials.DESIGN_VARIANCE} motion=${item.dials.MOTION_INTENSITY} density=${item.dials.VISUAL_DENSITY}`,
      );
    }
    if (item.rule) lines.push(`  rule:    ${item.rule}`);
    if (item.principles) {
      for (const p of item.principles) lines.push(`  - ${p}`);
    }
    if (item.guidance) {
      for (const g of item.guidance) lines.push(`  - ${g}`);
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}
