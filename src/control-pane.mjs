/**
 * Pure-read Control Pane generator for context-docs-kit.
 *
 * Compiles a self-contained, zero-dependency HTML dashboard in `.context-kit/control-pane.html`
 * summarizing `context/` foundation docs, `PROGRESS/v<N>/` checklists & changelogs,
 * team-shared `context/MEMORY/`, local `.context-kit/sessions/`, and `shortcut:` debt.
 *
 * Strictly read-only: zero server mutation endpoints, safe for offline `file://` inspection.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ensureGitignore, escapeHtml, resolveKitPaths, safeJsonForHtml } from './kit-paths.mjs';
import { listSessions, readTeamMemory, scanShortcuts } from './memory.mjs';

const FOUNDATION_DOCS = ['PRODUCT.md', 'GLOSSARY.md', 'ARCHITECTURE.md', 'SCHEMA.md', 'DESIGN.md', 'RULES.md'];

function readProjectName(root) {
  const pkgPath = path.join(root, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      if (pkg?.name) return String(pkg.name);
    } catch {
      // Ignore malformed package.json and fall back to folder name.
    }
  }
  return path.basename(root);
}

function parseDocMetadata(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const statusMatch = normalized.match(/^\*?\*?Status:?\*?\*?\s*([^\n|]+)/im);
  const revMatch = normalized.match(/^\*?\*?Revision:?\*?\*?\s*([^\n|]+)/im);
  const updatedMatch = normalized.match(/^\*?\*?Last\s+Updated:?\*?\*?\s*([^\n|]+)/im);
  const headings = normalized
    .split('\n')
    .filter((l) => /^#{1,3}\s+/.test(l))
    .map((l) => l.replace(/^#+\s+/, '').trim())
    .slice(0, 24);

  return {
    status: statusMatch ? statusMatch[1].replace(/\*\*/g, '').trim() : 'unknown',
    revision: revMatch ? revMatch[1].replace(/\*\*/g, '').trim() : '—',
    lastUpdated: updatedMatch ? updatedMatch[1].replace(/\*\*/g, '').trim() : '—',
    lines: normalized.split('\n').length,
    headings,
    preview: normalized.slice(0, 12000),
  };
}

function parseChecklist(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const items = [];
  let currentSection = 'Checklist';

  for (const line of normalized.split('\n')) {
    const heading = line.match(/^#{2,3}\s+(.+)$/);
    if (heading) {
      currentSection = heading[1].trim();
      continue;
    }
    const check = line.match(/^\s*(?:[-*]|\d+\.)\s+\[([ xX])\]\s+(.+)$/);
    if (check) {
      items.push({
        section: currentSection,
        done: check[1].toLowerCase() === 'x',
        text: check[2].trim(),
      });
    }
  }

  // Extract §4 Unsettled / Deferred decisions block if present
  const sec4Match = normalized.match(/^##\s+4\.[^\n]*\n([\s\S]*?)(?=\n##\s+|$)/m);
  const unsettled = sec4Match ? sec4Match[1].trim() : '';

  return {
    doneCount: items.filter((i) => i.done).length,
    openCount: items.filter((i) => !i.done).length,
    items,
    unsettled,
  };
}

function listMarkdownFiles(dir, root) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .reverse()
    .map((name) => {
      const full = path.join(dir, name);
      return {
        name,
        path: path.relative(root, full).replace(/\\/g, '/'),
        content: fs.readFileSync(full, 'utf8').slice(0, 8000),
      };
    });
}

function collectVersions(progressDir, root) {
  if (!fs.existsSync(progressDir)) return [];
  const dirs = fs
    .readdirSync(progressDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && /^v\d+$/i.test(e.name))
    .sort((a, b) => Number.parseInt(b.name.slice(1), 10) - Number.parseInt(a.name.slice(1), 10));

  return dirs.map((d) => {
    const vDir = path.join(progressDir, d.name);
    const checklistPath = path.join(vDir, 'CHECKLIST.md');
    const checklist = fs.existsSync(checklistPath)
      ? parseChecklist(fs.readFileSync(checklistPath, 'utf8'))
      : { doneCount: 0, openCount: 0, items: [], unsettled: '' };

    return {
      version: d.name,
      checklist,
      plans: listMarkdownFiles(path.join(vDir, 'plans'), root),
      specs: listMarkdownFiles(path.join(vDir, 'specs'), root),
      sdd: listMarkdownFiles(path.join(vDir, 'sdd'), root),
      changelog: listMarkdownFiles(path.join(vDir, 'changelog'), root).slice(0, 20),
    };
  });
}

/**
 * Collect all read-only project state for the Control Pane.
 *
 * @param {string} [cwd=process.cwd()]
 */
export function collectControlPaneData(cwd = process.cwd()) {
  const paths = resolveKitPaths(cwd);
  const docs = FOUNDATION_DOCS.map((name) => {
    const full = path.join(paths.contextDir, name);
    if (!fs.existsSync(full)) {
      return { name, exists: false, path: `context/${name}`, status: 'missing', revision: '—', lastUpdated: '—', lines: 0, headings: [], preview: '' };
    }
    const meta = parseDocMetadata(fs.readFileSync(full, 'utf8'));
    return { name, exists: true, path: `context/${name}`, ...meta };
  });

  const versions = collectVersions(paths.progressDir, paths.root);
  const activeVersion = versions[0] || null;
  const teamMemory = readTeamMemory(paths.root);
  const shortcuts = scanShortcuts(paths.root);
  const sessions = listSessions(paths.root).slice(0, 15);

  return {
    generatedAt: new Date().toISOString(),
    projectName: readProjectName(paths.root),
    root: paths.root,
    docs,
    versions,
    activeVersion,
    memory: {
      patterns: teamMemory.patterns,
      decisions: teamMemory.decisions,
      shortcuts,
    },
    sessions,
  };
}

const CONTROL_PANE_STYLES = `
:root {
  --bg: #0c0f16;
  --panel: #141923;
  --panel-2: #1b2230;
  --border: #273042;
  --text: #e7ecf5;
  --muted: #93a0b8;
  --accent: #6ea8fe;
  --accent-bg: rgba(110, 168, 254, 0.14);
  --ok: #3fb950;
  --ok-bg: rgba(63, 185, 80, 0.14);
  --warn: #d29922;
  --warn-bg: rgba(210, 153, 34, 0.14);
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --sans: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
}
body.light {
  --bg: #f6f8fb;
  --panel: #ffffff;
  --panel-2: #eef2f7;
  --border: #d7dfe9;
  --text: #151b26;
  --muted: #5a667a;
  --accent: #0969da;
  --accent-bg: rgba(9, 105, 218, 0.1);
  --ok: #1a7f37;
  --ok-bg: rgba(26, 127, 55, 0.1);
  --warn: #9a6700;
  --warn-bg: rgba(154, 103, 0, 0.1);
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font-family: var(--sans); font-size: 14px; line-height: 1.5; }
.wrap { max-width: 1200px; margin: 0 auto; padding: 20px; }
header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 16px; border-bottom: 1px solid var(--border); margin-bottom: 18px; }
.title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
h1 { margin: 0; font-size: 20px; }
.pill { font-size: 11px; padding: 2px 9px; border-radius: 999px; border: 1px solid var(--border); background: var(--panel-2); color: var(--muted); }
.pill.ro { background: var(--ok-bg); color: var(--ok); border-color: rgba(63,185,80,.35); font-weight: 600; }
.pill.warn { background: var(--warn-bg); color: var(--warn); }
.controls { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
input[type="search"] { background: var(--panel); color: var(--text); border: 1px solid var(--border); border-radius: 7px; padding: 6px 10px; min-width: 220px; font: inherit; }
button { background: var(--panel); color: var(--text); border: 1px solid var(--border); border-radius: 7px; padding: 6px 11px; font: inherit; font-size: 12px; cursor: pointer; }
button.active { background: var(--accent-bg); color: var(--accent); border-color: var(--accent); font-weight: 600; }
.tabs { display: flex; gap: 8px; margin-bottom: 18px; flex-wrap: wrap; }
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 12px; margin-bottom: 18px; }
.kpi { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 14px; }
.kpi-label { font-size: 12px; color: var(--muted); }
.kpi-val { font-size: 24px; font-weight: 700; margin-top: 4px; }
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 16px; margin-bottom: 14px; }
.card h2 { margin: 0 0 10px; font-size: 15px; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
th { color: var(--muted); font-weight: 600; font-size: 12px; }
code, pre { font-family: var(--mono); font-size: 12px; }
pre { background: var(--panel-2); border: 1px solid var(--border); border-radius: 8px; padding: 12px; overflow: auto; max-height: 440px; white-space: pre-wrap; word-break: break-word; }
.item { padding: 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--panel-2); margin-bottom: 8px; }
.item-head { display: flex; justify-content: space-between; gap: 8px; font-weight: 600; margin-bottom: 4px; }
.muted { color: var(--muted); font-size: 12px; }
.check-row { display: flex; gap: 8px; align-items: flex-start; padding: 6px 0; border-bottom: 1px solid var(--border); }
.check-row:last-child { border-bottom: 0; }
.mark { font-family: var(--mono); font-weight: 700; color: var(--muted); }
.mark.done { color: var(--ok); }
.empty { color: var(--muted); padding: 16px; border: 1px dashed var(--border); border-radius: 8px; text-align: center; }
@media (max-width: 820px) { .grid-2 { grid-template-columns: 1fr; } }
`;

/**
 * Render the pure-read Control Pane HTML from collected data.
 *
 * @param {ReturnType<typeof collectControlPaneData>} data
 * @returns {string}
 */
export function renderControlPaneHtml(data) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(data.projectName)} — Control Pane</title>
<style>${CONTROL_PANE_STYLES}</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="title-row">
      <h1>${escapeHtml(data.projectName)}</h1>
      <span class="pill ro">Pure Read</span>
      <span class="pill">${escapeHtml(data.activeVersion ? data.activeVersion.version : 'no version')}</span>
      <span class="pill">Generated ${escapeHtml(data.generatedAt.slice(0, 19).replace('T', ' '))} UTC</span>
    </div>
    <div class="controls">
      <input id="search" type="search" placeholder="Filter docs, checklist, memory, shortcuts..." aria-label="Filter dashboard" />
      <button id="theme-btn" type="button">Light / Dark</button>
    </div>
  </header>

  <nav class="tabs" id="tabs"></nav>
  <main id="view"></main>
</div>
<script id="cdk-control-pane-data" type="application/json">${safeJsonForHtml(data)}</script>
<script>
(function () {
  var DATA = JSON.parse(document.getElementById('cdk-control-pane-data').textContent);
  var tabsEl = document.getElementById('tabs');
  var viewEl = document.getElementById('view');
  var searchEl = document.getElementById('search');
  var state = { tab: 'overview', query: '', selectedDoc: null };

  var TABS = [
    { id: 'overview', label: 'Overview & Checklist' },
    { id: 'docs', label: 'Docs & Drift' },
    { id: 'plans', label: 'Plans & Debt' },
    { id: 'memory', label: 'Memory & Timeline' },
  ];

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'className') n.className = attrs[k];
        else if (k === 'text') n.textContent = attrs[k];
        else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        else n.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (typeof c === 'string') n.appendChild(document.createTextNode(c));
      else if (c) n.appendChild(c);
    });
    return n;
  }

  function matches(text) {
    if (!state.query) return true;
    return String(text || '').toLowerCase().indexOf(state.query) !== -1;
  }

  function renderTabs() {
    tabsEl.innerHTML = '';
    TABS.forEach(function (t) {
      tabsEl.appendChild(el('button', {
        type: 'button',
        className: state.tab === t.id ? 'active' : '',
        text: t.label,
        onClick: function () { state.tab = t.id; render(); },
      }));
    });
  }

  function renderOverview() {
    var active = DATA.activeVersion;
    var presentDocs = DATA.docs.filter(function (d) { return d.exists; }).length;
    var done = active ? active.checklist.doneCount : 0;
    var open = active ? active.checklist.openCount : 0;
    var total = done + open;

    var kpis = el('div', { className: 'kpis' }, [
      kpiCard('Foundation Docs', presentDocs + ' / ' + DATA.docs.length),
      kpiCard('Checklist Progress', total ? done + ' / ' + total : '—'),
      kpiCard('Team Memory', (DATA.memory.patterns.length + DATA.memory.decisions.length) + ' entries'),
      kpiCard('Shortcut Debt', String(DATA.memory.shortcuts.length)),
      kpiCard('Local Sessions', String(DATA.sessions.length)),
    ]);
    viewEl.appendChild(kpis);

    var grid = el('div', { className: 'grid-2' });
    var checkCard = el('section', { className: 'card' }, [el('h2', { text: active ? active.version + ' Acceptance Checklist' : 'No Active Version Checklist' })]);
    var items = active ? active.checklist.items.filter(function (i) { return matches(i.section + ' ' + i.text); }) : [];
    if (!items.length) {
      checkCard.appendChild(el('div', { className: 'empty', text: 'No checklist items match.' }));
    } else {
      items.forEach(function (item) {
        checkCard.appendChild(el('div', { className: 'check-row' }, [
          el('span', { className: 'mark' + (item.done ? ' done' : ''), text: item.done ? '[x]' : '[ ]' }),
          el('div', {}, [
            el('div', { text: item.text }),
            el('div', { className: 'muted', text: item.section }),
          ]),
        ]));
      });
    }

    var unsettledCard = el('section', { className: 'card' }, [el('h2', { text: '§4 Unsettled Decisions & Reversal Costs' })]);
    if (active && active.checklist.unsettled) {
      unsettledCard.appendChild(el('pre', { text: active.checklist.unsettled }));
    } else {
      unsettledCard.appendChild(el('div', { className: 'empty', text: 'No §4 unsettled decisions found.' }));
    }

    grid.appendChild(checkCard);
    grid.appendChild(unsettledCard);
    viewEl.appendChild(grid);
  }

  function kpiCard(label, value) {
    return el('div', { className: 'kpi' }, [
      el('div', { className: 'kpi-label', text: label }),
      el('div', { className: 'kpi-val', text: value }),
    ]);
  }

  function renderDocs() {
    var card = el('section', { className: 'card' }, [el('h2', { text: 'Foundation Docs (context/*.md)' })]);
    var table = el('table');
    table.appendChild(el('thead', {}, [el('tr', {}, [
      el('th', { text: 'Document' }),
      el('th', { text: 'Status' }),
      el('th', { text: 'Revision' }),
      el('th', { text: 'Last Updated' }),
      el('th', { text: 'Lines' }),
      el('th', { text: 'Inspect' }),
    ])]));
    var tbody = el('tbody');
    DATA.docs.filter(function (d) { return matches(d.name + ' ' + d.headings.join(' ')); }).forEach(function (doc) {
      tbody.appendChild(el('tr', {}, [
        el('td', {}, [el('code', { text: doc.path })]),
        el('td', {}, [el('span', { className: 'pill' + (doc.exists ? '' : ' warn'), text: doc.status })]),
        el('td', { text: doc.revision }),
        el('td', { text: doc.lastUpdated }),
        el('td', { text: String(doc.lines) }),
        el('td', {}, [doc.exists ? el('button', { type: 'button', text: 'View', onClick: function () { state.selectedDoc = doc; render(); } }) : el('span', { className: 'muted', text: 'absent' })]),
      ]));
    });
    table.appendChild(tbody);
    card.appendChild(table);
    viewEl.appendChild(card);

    if (state.selectedDoc) {
      viewEl.appendChild(el('section', { className: 'card' }, [
        el('div', { className: 'item-head' }, [
          el('span', { text: state.selectedDoc.path }),
          el('button', { type: 'button', text: 'Close', onClick: function () { state.selectedDoc = null; render(); } }),
        ]),
        el('pre', { text: state.selectedDoc.preview }),
      ]));
    }
  }

  function renderPlans() {
    var active = DATA.activeVersion;
    var grid = el('div', { className: 'grid-2' });

    var plansCard = el('section', { className: 'card' }, [el('h2', { text: 'Plans, Specs & SDD Ledgers' })]);
    var artifacts = active ? [].concat(active.plans, active.specs, active.sdd) : [];
    var filteredArtifacts = artifacts.filter(function (a) { return matches(a.path + ' ' + a.content); });
    if (!filteredArtifacts.length) {
      plansCard.appendChild(el('div', { className: 'empty', text: 'No plans, specs, or SDD ledgers found.' }));
    } else {
      filteredArtifacts.forEach(function (a) {
        plansCard.appendChild(el('div', { className: 'item' }, [
          el('div', { className: 'item-head' }, [el('code', { text: a.path })]),
          el('pre', { text: a.content.slice(0, 1200) }),
        ]));
      });
    }

    var debtCard = el('section', { className: 'card' }, [el('h2', { text: 'Shortcut Debt Ledger (shortcut:)' })]);
    var shortcuts = DATA.memory.shortcuts.filter(function (s) { return matches(s.file + ' ' + s.note); });
    if (!shortcuts.length) {
      debtCard.appendChild(el('div', { className: 'empty', text: 'No active shortcut: comments found.' }));
    } else {
      shortcuts.forEach(function (s) {
        debtCard.appendChild(el('div', { className: 'item' }, [
          el('div', { className: 'item-head' }, [el('code', { text: s.file + ':' + s.line })]),
          el('div', { text: s.note }),
        ]));
      });
    }

    grid.appendChild(plansCard);
    grid.appendChild(debtCard);
    viewEl.appendChild(grid);
  }

  function renderMemory() {
    var grid = el('div', { className: 'grid-2' });

    var teamCard = el('section', { className: 'card' }, [el('h2', { text: 'Team Memory (context/MEMORY/ — committed)' })]);
    var teamEntries = []
      .concat(DATA.memory.patterns.map(function (p) { return Object.assign({ kind: 'pattern' }, p); }))
      .concat(DATA.memory.decisions.map(function (d) { return Object.assign({ kind: 'decision' }, d); }))
      .filter(function (e) { return matches(e.title + ' ' + e.raw); });
    if (!teamEntries.length) {
      teamCard.appendChild(el('div', { className: 'empty', text: 'No team memory entries match.' }));
    } else {
      teamEntries.forEach(function (e) {
        teamCard.appendChild(el('div', { className: 'item' }, [
          el('div', { className: 'item-head' }, [
            el('span', { text: e.title }),
            el('span', { className: 'pill', text: e.kind + ' · ' + e.status }),
          ]),
          el('pre', { text: e.raw }),
        ]));
      });
    }

    var rightCol = el('div');
    var sessCard = el('section', { className: 'card' }, [el('h2', { text: 'Local Sessions (.context-kit/sessions/ — gitignored)' })]);
    var sessions = DATA.sessions.filter(function (s) { return matches(s.task + ' ' + s.content); });
    if (!sessions.length) {
      sessCard.appendChild(el('div', { className: 'empty', text: 'No saved session handoffs.' }));
    } else {
      sessions.forEach(function (s) {
        sessCard.appendChild(el('div', { className: 'item' }, [
          el('div', { className: 'item-head' }, [el('span', { text: s.task }), el('span', { className: 'muted', text: s.savedAt })]),
          el('pre', { text: s.content }),
        ]));
      });
    }

    var logCard = el('section', { className: 'card' }, [el('h2', { text: 'Recent Changelog Entries' })]);
    var logs = DATA.activeVersion ? DATA.activeVersion.changelog.filter(function (c) { return matches(c.name + ' ' + c.content); }) : [];
    if (!logs.length) {
      logCard.appendChild(el('div', { className: 'empty', text: 'No changelog entries.' }));
    } else {
      logs.forEach(function (c) {
        logCard.appendChild(el('div', { className: 'item' }, [
          el('div', { className: 'item-head' }, [el('code', { text: c.path })]),
          el('pre', { text: c.content }),
        ]));
      });
    }

    rightCol.appendChild(sessCard);
    rightCol.appendChild(logCard);
    grid.appendChild(teamCard);
    grid.appendChild(rightCol);
    viewEl.appendChild(grid);
  }

  function render() {
    renderTabs();
    viewEl.innerHTML = '';
    if (state.tab === 'overview') renderOverview();
    else if (state.tab === 'docs') renderDocs();
    else if (state.tab === 'plans') renderPlans();
    else renderMemory();
  }

  searchEl.addEventListener('input', function () {
    state.query = searchEl.value.trim().toLowerCase();
    render();
  });

  document.getElementById('theme-btn').addEventListener('click', function () {
    document.body.classList.toggle('light');
  });

  render();
})();
</script>
</body>
</html>`;
}

function tryOpenFile(filePath) {
  try {
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', filePath], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [filePath], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [filePath], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    // Headless/restricted environments can open the printed file path directly.
  }
}

/**
 * Compile and write the pure-read Control Pane HTML file.
 *
 * @param {{ cwd?: string, out?: string, open?: boolean }} [options]
 */
export function generateControlPane({ cwd = process.cwd(), out, open = false } = {}) {
  const paths = resolveKitPaths(cwd);
  ensureGitignore(paths.root);
  fs.mkdirSync(paths.scratchDir, { recursive: true });

  const data = collectControlPaneData(paths.root);
  const html = renderControlPaneHtml(data);
  const outPath = out ? path.resolve(paths.root, out) : paths.controlPaneFile;
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html);

  if (open) tryOpenFile(outPath);

  return { outPath, data };
}
