/**
 * Self-contained single-file HTML generator for the interactive Plan & Wireframe Canvas.
 * Zero external CSS/JS/CDN dependencies. Works both live (local Node server) and static.
 */
import { escapeHtml, safeJsonForHtml } from './kit-paths.mjs';

const CANVAS_STYLES = `
:root {
  --bg: #0f1117;
  --panel: #161a23;
  --panel-2: #1d2330;
  --border: #2a3142;
  --text: #e6ebf5;
  --muted: #98a3b8;
  --accent: #6ea8fe;
  --accent-bg: rgba(110, 168, 254, 0.14);
  --ok: #3fb950;
  --ok-bg: rgba(63, 185, 80, 0.14);
  --warn: #d29922;
  --warn-bg: rgba(210, 153, 34, 0.14);
  --danger: #f85149;
  --danger-bg: rgba(248, 81, 73, 0.14);
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --sans: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; height: 100%; background: var(--bg); color: var(--text); font-family: var(--sans); font-size: 14px; line-height: 1.5; }
.app { display: grid; grid-template-rows: 54px 1fr; height: 100vh; }
.topbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 16px; border-bottom: 1px solid var(--border); background: var(--panel); }
.brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
.badge { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; padding: 2px 8px; border-radius: 999px; background: var(--accent-bg); color: var(--accent); border: 1px solid rgba(110,168,254,.3); }
.badge.live { background: var(--ok-bg); color: var(--ok); border-color: rgba(63,185,80,.3); }
.title { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.seg { display: inline-flex; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; background: var(--panel-2); }
.seg button { border: 0; background: transparent; color: var(--muted); padding: 5px 10px; font-size: 12px; cursor: pointer; }
.seg button.active { background: var(--accent-bg); color: var(--accent); font-weight: 600; }
.workspace { display: grid; grid-template-columns: 1fr 360px; min-height: 0; }
.main { overflow: auto; padding: 20px; }
.main.wireframe-host { display: flex; justify-content: center; align-items: flex-start; background: #0a0c10; }
.sidebar { border-left: 1px solid var(--border); background: var(--panel); display: flex; flex-direction: column; min-height: 0; }
.sidebar-head { padding: 14px 16px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
.sidebar-body { flex: 1; overflow: auto; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; }
.sidebar-foot { padding: 14px 16px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px; background: var(--panel-2); }
.card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 16px; margin-bottom: 14px; transition: border-color .15s; }
.card.selected { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.card-title { font-size: 15px; font-weight: 600; margin: 0; }
.btn { border: 1px solid var(--border); background: var(--panel-2); color: var(--text); border-radius: 7px; padding: 6px 11px; font-size: 12px; font-weight: 500; cursor: pointer; }
.btn:hover { border-color: var(--accent); }
.btn.primary { background: var(--accent); color: #08101c; border-color: var(--accent); font-weight: 600; }
.btn.approve { background: var(--ok); color: #06140a; border-color: var(--ok); font-weight: 600; }
.btn.changes { background: var(--warn-bg); color: var(--warn); border-color: rgba(210,153,34,.45); font-weight: 600; }
.btn.small { padding: 3px 8px; font-size: 11px; }
.task-list { list-style: none; padding: 0; margin: 8px 0 0; display: flex; flex-direction: column; gap: 6px; }
.task-item { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: 7px; background: var(--panel-2); border: 1px solid transparent; cursor: pointer; }
.task-item:hover { border-color: var(--border); }
.task-item.selected { border-color: var(--accent); }
.task-left { display: flex; gap: 8px; align-items: flex-start; }
.dot { width: 8px; height: 8px; border-radius: 50%; margin-top: 6px; flex-shrink: 0; background: var(--muted); }
.dot.done { background: var(--ok); }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.chip { font-family: var(--mono); font-size: 11px; padding: 2px 7px; border-radius: 5px; background: var(--panel-2); border: 1px solid var(--border); color: var(--muted); }
.body-copy { color: var(--muted); white-space: pre-wrap; margin: 6px 0; font-size: 13px; }
.flow-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
.flow-node { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 12px; cursor: pointer; }
.flow-node:hover { border-color: var(--accent); }
.flow-step { font-size: 11px; color: var(--accent); font-family: var(--mono); }
.anno-card { background: var(--panel-2); border: 1px solid var(--border); border-radius: 8px; padding: 10px; }
.anno-meta { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 11px; color: var(--muted); margin-bottom: 4px; }
.tag { padding: 1px 6px; border-radius: 4px; font-weight: 600; text-transform: uppercase; font-size: 10px; }
.tag.change { background: var(--warn-bg); color: var(--warn); }
.tag.question { background: var(--accent-bg); color: var(--accent); }
.tag.blocker { background: var(--danger-bg); color: var(--danger); }
.tag.note { background: rgba(152,163,184,.16); color: var(--text); }
textarea, input, select { width: 100%; background: var(--bg); color: var(--text); border: 1px solid var(--border); border-radius: 7px; padding: 8px; font: inherit; font-size: 13px; }
textarea { min-height: 68px; resize: vertical; }
.row { display: flex; gap: 8px; }
.row > * { flex: 1; }
.wireframe-shell { background: #fff; border: 1px solid var(--border); border-radius: 10px; overflow: hidden; transition: width .2s ease; width: 100%; height: calc(100vh - 96px); }
.wireframe-shell.mobile { width: 390px; }
.wireframe-shell iframe { width: 100%; height: 100%; border: 0; display: block; }
.status-banner { padding: 8px 10px; border-radius: 7px; font-size: 12px; display: none; }
.status-banner.show { display: block; }
.status-banner.ok { background: var(--ok-bg); color: var(--ok); border: 1px solid rgba(63,185,80,.35); }
.status-banner.warn { background: var(--warn-bg); color: var(--warn); border: 1px solid rgba(210,153,34,.35); }
.empty { color: var(--muted); font-size: 12px; text-align: center; padding: 18px 8px; border: 1px dashed var(--border); border-radius: 8px; }
@media (max-width: 920px) { .workspace { grid-template-columns: 1fr; } .sidebar { border-left: 0; border-top: 1px solid var(--border); max-height: 48vh; } }
`;

function buildWireframeBridgeScript() {
  return `
<script>
(function () {
  var annotate = false;
  window.addEventListener('message', function (ev) {
    if (!ev.data || typeof ev.data !== 'object') return;
    if (ev.data.type === 'cdk:set-state') {
      document.documentElement.setAttribute('data-cdk-state', ev.data.state || 'populated');
      window.dispatchEvent(new CustomEvent('cdk:state-change', { detail: { state: ev.data.state } }));
    }
    if (ev.data.type === 'cdk:set-annotate') {
      annotate = Boolean(ev.data.enabled);
      document.body.style.cursor = annotate ? 'crosshair' : '';
    }
  });
  document.addEventListener('click', function (ev) {
    if (!annotate) return;
    ev.preventDefault();
    ev.stopPropagation();
    var el = ev.target;
    var label = (el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('data-testid'))) ||
      (el.textContent || '').trim().slice(0, 60) || el.tagName.toLowerCase();
    var id = el.id ? '#' + el.id : el.tagName.toLowerCase();
    window.parent.postMessage({ type: 'cdk:wireframe-pick', targetId: id, targetLabel: label }, '*');
  }, true);
})();
</script>`;
}

function injectBridgeIntoWireframe(html) {
  const bridge = buildWireframeBridgeScript();
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${bridge}\n</body>`);
  }
  return `${html}\n${bridge}`;
}

/**
 * Render the single-file interactive Plan or Wireframe Canvas HTML.
 *
 * @param {object} payload
 * @param {'plan'|'wireframe'} payload.mode
 * @param {string} payload.title
 * @param {string} payload.sourcePath
 * @param {object|null} [payload.planData]
 * @param {string} [payload.wireframeHtml]
 * @param {string} [payload.token]
 * @param {boolean} [payload.liveMode=false]
 * @returns {string}
 */
export function renderCanvasHtml({
  mode,
  title,
  sourcePath,
  planData = null,
  wireframeHtml = '',
  token = '',
  liveMode = false,
}) {
  const state = {
    mode,
    title,
    sourcePath,
    liveMode,
    token,
    planData,
    wireframeSrcDoc: mode === 'wireframe' ? injectBridgeIntoWireframe(wireframeHtml) : '',
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)} — context-docs-kit Canvas</title>
<style>${CANVAS_STYLES}</style>
</head>
<body>
<div class="app">
  <header class="topbar">
    <div class="brand">
      <span class="badge ${liveMode ? 'live' : ''}">${liveMode ? 'Live Canvas' : 'Portable Canvas'}</span>
      <span class="badge">${escapeHtml(mode)}</span>
      <span class="title">${escapeHtml(title)}</span>
      <span class="chip">${escapeHtml(sourcePath)}</span>
    </div>
    <div class="toolbar" id="toolbar"></div>
  </header>
  <div class="workspace">
    <main class="main ${mode === 'wireframe' ? 'wireframe-host' : ''}" id="main"></main>
    <aside class="sidebar">
      <div class="sidebar-head">
        <strong>Review &amp; Annotations</strong>
        <span class="chip" id="anno-count">0 pins</span>
      </div>
      <div class="sidebar-body">
        <div id="composer" class="anno-card">
          <div class="anno-meta">
            <span>Target: <strong id="selected-label">General / Plan</strong></span>
            <button class="btn small" id="clear-target" type="button">Reset</button>
          </div>
          <div class="row" style="margin-bottom:8px;">
            <select id="anno-tag" aria-label="Annotation type">
              <option value="change">Change</option>
              <option value="question">Question</option>
              <option value="blocker">Blocker</option>
              <option value="note">Note</option>
            </select>
            <button class="btn primary" id="add-anno" type="button">Pin Comment</button>
          </div>
          <textarea id="anno-text" placeholder="Pin feedback to the selected step or UI element..."></textarea>
        </div>
        <div id="anno-list"></div>
      </div>
      <div class="sidebar-foot">
        <textarea id="summary-text" placeholder="Overall verdict summary or conditions (optional)..." style="min-height:48px;"></textarea>
        <div class="row">
          <button class="btn approve" id="btn-approve" type="button">Approve</button>
          <button class="btn changes" id="btn-changes" type="button">Request Changes</button>
        </div>
        <div class="row">
          <button class="btn" id="btn-copy" type="button">Copy Feedback JSON</button>
        </div>
        <div class="status-banner" id="status-banner"></div>
      </div>
    </aside>
  </div>
</div>
<script id="cdk-canvas-data" type="application/json">${safeJsonForHtml(state)}</script>
<script>
(function () {
  var DATA = JSON.parse(document.getElementById('cdk-canvas-data').textContent);
  var mainEl = document.getElementById('main');
  var toolbarEl = document.getElementById('toolbar');
  var annoListEl = document.getElementById('anno-list');
  var annoCountEl = document.getElementById('anno-count');
  var selectedLabelEl = document.getElementById('selected-label');
  var statusEl = document.getElementById('status-banner');

  var ui = {
    view: 'cards',
    viewport: 'desktop',
    wfState: 'populated',
    annotateMode: false,
    selected: { id: 'general', label: 'General / Overview' },
    annotations: [],
  };

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'className') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k.indexOf('on') === 0) node.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        else node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (typeof c === 'string') node.appendChild(document.createTextNode(c));
      else if (c) node.appendChild(c);
    });
    return node;
  }

  function selectTarget(id, label) {
    ui.selected = { id: id, label: label };
    selectedLabelEl.textContent = label;
    if (DATA.mode === 'plan') renderPlanMain();
  }

  function renderToolbar() {
    toolbarEl.innerHTML = '';
    if (DATA.mode === 'plan') {
      var seg = el('div', { className: 'seg' }, [
        el('button', { type: 'button', className: ui.view === 'cards' ? 'active' : '', text: 'Cards', onClick: function () { ui.view = 'cards'; renderToolbar(); renderPlanMain(); } }),
        el('button', { type: 'button', className: ui.view === 'flow' ? 'active' : '', text: 'Flow Map', onClick: function () { ui.view = 'flow'; renderToolbar(); renderPlanMain(); } }),
      ]);
      toolbarEl.appendChild(seg);
      return;
    }

    var stateSeg = el('div', { className: 'seg' }, ['populated', 'empty', 'error'].map(function (st) {
      return el('button', {
        type: 'button',
        className: ui.wfState === st ? 'active' : '',
        text: st[0].toUpperCase() + st.slice(1),
        onClick: function () {
          ui.wfState = st;
          var frame = document.getElementById('wireframe-frame');
          if (frame && frame.contentWindow) frame.contentWindow.postMessage({ type: 'cdk:set-state', state: st }, '*');
          renderToolbar();
        },
      });
    }));

    var vpSeg = el('div', { className: 'seg' }, [
      el('button', { type: 'button', className: ui.viewport === 'desktop' ? 'active' : '', text: 'Desktop', onClick: function () { ui.viewport = 'desktop'; updateWireframeFrame(); renderToolbar(); } }),
      el('button', { type: 'button', className: ui.viewport === 'mobile' ? 'active' : '', text: 'Mobile 390px', onClick: function () { ui.viewport = 'mobile'; updateWireframeFrame(); renderToolbar(); } }),
    ]);

    var annBtn = el('button', {
      type: 'button',
      className: ui.annotateMode ? 'btn primary' : 'btn',
      text: ui.annotateMode ? 'Annotate: ON' : 'Annotate: OFF',
      onClick: function () {
        ui.annotateMode = !ui.annotateMode;
        var frame = document.getElementById('wireframe-frame');
        if (frame && frame.contentWindow) frame.contentWindow.postMessage({ type: 'cdk:set-annotate', enabled: ui.annotateMode }, '*');
        renderToolbar();
      },
    });

    toolbarEl.appendChild(stateSeg);
    toolbarEl.appendChild(vpSeg);
    toolbarEl.appendChild(annBtn);
  }

  function renderPlanMain() {
    mainEl.innerHTML = '';
    var sections = (DATA.planData && DATA.planData.sections) || [];
    if (!sections.length) {
      mainEl.appendChild(el('div', { className: 'empty', text: 'No structured sections detected in source.' }));
      return;
    }

    if (ui.view === 'flow') {
      var grid = el('div', { className: 'flow-grid' });
      sections.forEach(function (sec, idx) {
        var node = el('div', {
          className: 'flow-node' + (ui.selected.id === sec.id ? ' selected' : ''),
          onClick: function () { selectTarget(sec.id, sec.title); },
        }, [
          el('div', { className: 'flow-step', text: 'STEP ' + (idx + 1) }),
          el('div', { style: 'font-weight:600;margin:4px 0;', text: sec.title }),
          el('div', { className: 'body-copy', text: sec.tasks.length + ' task(s) · ' + sec.files.length + ' file(s)' }),
        ]);
        grid.appendChild(node);
      });
      mainEl.appendChild(grid);
      return;
    }

    sections.forEach(function (sec) {
      var isSel = ui.selected.id === sec.id;
      var card = el('section', { className: 'card' + (isSel ? ' selected' : '') });
      card.appendChild(el('div', { className: 'card-head' }, [
        el('h2', { className: 'card-title', text: sec.title }),
        el('button', { type: 'button', className: 'btn small', text: 'Annotate Section', onClick: function () { selectTarget(sec.id, sec.title); } }),
      ]));

      if (sec.body) card.appendChild(el('div', { className: 'body-copy', text: sec.body }));

      if (sec.tasks.length) {
        var ul = el('ul', { className: 'task-list' });
        sec.tasks.forEach(function (task) {
          var tSel = ui.selected.id === task.id;
          ul.appendChild(el('li', {
            className: 'task-item' + (tSel ? ' selected' : ''),
            onClick: function () { selectTarget(task.id, task.text.slice(0, 60)); },
          }, [
            el('div', { className: 'task-left' }, [
              el('span', { className: 'dot' + (task.done ? ' done' : '') }),
              el('span', { text: task.text }),
            ]),
            el('span', { className: 'chip', text: task.done ? 'done' : 'open' }),
          ]));
        });
        card.appendChild(ul);
      }

      if (sec.files.length) {
        card.appendChild(el('div', { className: 'chips' }, sec.files.map(function (f) {
          return el('span', { className: 'chip', text: f });
        })));
      }
      mainEl.appendChild(card);
    });
  }

  function updateWireframeFrame() {
    var shell = document.getElementById('wireframe-shell');
    if (shell) shell.className = 'wireframe-shell' + (ui.viewport === 'mobile' ? ' mobile' : '');
  }

  function renderWireframeMain() {
    mainEl.innerHTML = '';
    var shell = el('div', { id: 'wireframe-shell', className: 'wireframe-shell' });
    var iframe = el('iframe', { id: 'wireframe-frame', title: DATA.title });
    iframe.srcdoc = DATA.wireframeSrcDoc;
    shell.appendChild(iframe);
    mainEl.appendChild(shell);
  }

  function renderAnnotations() {
    annoCountEl.textContent = ui.annotations.length + (ui.annotations.length === 1 ? ' pin' : ' pins');
    annoListEl.innerHTML = '';
    if (!ui.annotations.length) {
      annoListEl.appendChild(el('div', { className: 'empty', text: 'Click any section, task, or wireframe element to pin an annotation.' }));
      return;
    }
    ui.annotations.forEach(function (a, idx) {
      annoListEl.appendChild(el('div', { className: 'anno-card' }, [
        el('div', { className: 'anno-meta' }, [
          el('span', { className: 'tag ' + a.kind, text: a.kind }),
          el('span', { text: a.targetLabel }),
          el('button', { type: 'button', className: 'btn small', text: '×', onClick: function () { ui.annotations.splice(idx, 1); renderAnnotations(); } }),
        ]),
        el('div', { text: a.comment }),
      ]));
    });
  }

  function showStatus(msg, kind) {
    statusEl.textContent = msg;
    statusEl.className = 'status-banner show ' + (kind || 'ok');
  }

  function buildPayload(verdict) {
    return {
      verdict: verdict,
      mode: DATA.mode,
      sourcePath: DATA.sourcePath,
      submittedAt: new Date().toISOString(),
      summary: document.getElementById('summary-text').value.trim(),
      annotations: ui.annotations.slice(),
    };
  }

  async function submitVerdict(verdict) {
    var payload = buildPayload(verdict);
    if (!DATA.liveMode) {
      try {
        await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
        showStatus('Static canvas: feedback JSON copied to clipboard (' + verdict + '). Paste it back to your assistant.', 'warn');
      } catch (_) {
        showStatus('Verdict prepared (' + verdict + '). Use Copy Feedback JSON or check console.', 'warn');
      }
      return;
    }
    try {
      var res = await fetch('/api/feedback?key=' + encodeURIComponent(DATA.token), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      showStatus('Submitted "' + verdict + '" to context-docs-kit. You can return to your terminal/assistant.', 'ok');
    } catch (err) {
      showStatus('Submit failed: ' + err.message, 'warn');
    }
  }

  document.getElementById('clear-target').addEventListener('click', function () {
    selectTarget('general', 'General / Overview');
  });

  document.getElementById('add-anno').addEventListener('click', function () {
    var input = document.getElementById('anno-text');
    var comment = input.value.trim();
    if (!comment) return;
    ui.annotations.push({
      targetId: ui.selected.id,
      targetLabel: ui.selected.label,
      kind: document.getElementById('anno-tag').value,
      comment: comment,
    });
    input.value = '';
    renderAnnotations();
  });

  document.getElementById('btn-approve').addEventListener('click', function () { submitVerdict('approve'); });
  document.getElementById('btn-changes').addEventListener('click', function () { submitVerdict('request-changes'); });
  document.getElementById('btn-copy').addEventListener('click', async function () {
    var payload = buildPayload('pending');
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      showStatus('Feedback JSON copied to clipboard.', 'ok');
    } catch (err) {
      showStatus('Clipboard unavailable: ' + err.message, 'warn');
    }
  });

  window.addEventListener('message', function (ev) {
    if (ev.data && ev.data.type === 'cdk:wireframe-pick') {
      selectTarget(ev.data.targetId, ev.data.targetLabel);
    }
  });

  renderToolbar();
  if (DATA.mode === 'wireframe') renderWireframeMain();
  else renderPlanMain();
  renderAnnotations();
})();
</script>
</body>
</html>`;
}
