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

export const DESIGN_CATEGORIES = ['palette', 'font', 'style', 'ux', 'stack'];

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
export function lookupDesign(query, { category = 'all', limit = 5, catalogPath = DEFAULT_CATALOG_PATH } = {}) {
  const catalog = loadDesignCatalog(catalogPath);
  const tokens = tokenize(query);
  const catNorm = String(category || 'all').toLowerCase();

  let keys;
  if (catNorm === 'all') {
    keys = ['palettes', 'fonts', 'styles', 'ux', 'stacks'];
  } else {
    const mapped = CATEGORY_TO_KEY[catNorm];
    if (!mapped) {
      throw new Error(`unknown design category: ${category} (expected all, ${DESIGN_CATEGORIES.join(', ')})`);
    }
    keys = [mapped];
  }

  const results = [];
  for (const key of keys) {
    const singular = key.replace(/s$/, '');
    const catLabel = key === 'ux' ? 'ux' : singular;
    for (const item of catalog[key] || []) {
      const score = scoreItem(item, tokens);
      if (score > 0) results.push({ category: catLabel, score, item });
    }
  }

  results.sort((a, b) => b.score - a.score || a.category.localeCompare(b.category));
  return results.slice(0, Math.max(1, limit));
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
