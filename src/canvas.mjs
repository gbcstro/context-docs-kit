/**
 * Interactive Plan & Wireframe Canvas runtime (Node HTTP server + static HTML fallback).
 *
 * Replaces external bash/python companion servers with a pure Node built-in implementation.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ensureGitignore, resolveKitPaths, slugify } from './kit-paths.mjs';
import { injectBridgeIntoWireframe, renderCanvasHtml } from './canvas-html.mjs';

const FILE_PATH_RE = /`([a-zA-Z0-9_./-]+\.[a-zA-Z0-9]+)`/g;

/**
 * Parse a Markdown plan/spec into structured sections, tasks, and referenced files.
 *
 * @param {string} markdown
 * @param {string} [fallbackTitle='Plan']
 */
export function parsePlanMarkdown(markdown, fallbackTitle = 'Plan') {
  const normalized = String(markdown || '').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  let title = fallbackTitle;
  const sections = [];
  let current = null;
  let taskSeq = 0;

  const ensureSection = (secTitle) => {
    current = {
      id: `sec-${sections.length + 1}-${slugify(secTitle, 'section')}`,
      title: secTitle,
      bodyLines: [],
      tasks: [],
      diagrams: [],
      files: new Set(),
    };
    sections.push(current);
  };

  let inMermaid = false;
  let mermaidLines = [];

  for (const line of lines) {
    if (inMermaid) {
      if (/^```\s*$/.test(line.trim())) {
        if (!current) ensureSection('Overview');
        current.diagrams.push(mermaidLines.join('\n').trim());
        mermaidLines = [];
        inMermaid = false;
      } else {
        mermaidLines.push(line);
      }
      continue;
    }

    if (/^```mermaid\s*$/i.test(line.trim())) {
      if (!current) ensureSection('Overview');
      inMermaid = true;
      mermaidLines = [];
      continue;
    }

    const h1 = line.match(/^#\s+(.+)$/);
    if (h1 && title === fallbackTitle && sections.length === 0) {
      title = h1[1].trim();
      continue;
    }

    const heading = line.match(/^#{2,3}\s+(.+)$/);
    if (heading) {
      ensureSection(heading[1].trim());
      continue;
    }

    if (!current) ensureSection('Overview');

    for (const m of line.matchAll(FILE_PATH_RE)) {
      current.files.add(m[1]);
    }

    const taskMatch = line.match(/^\s*(?:[-*]|\d+\.)\s+\[([ xX])\]\s+(.+)$/);
    if (taskMatch) {
      taskSeq += 1;
      current.tasks.push({
        id: `task-${taskSeq}`,
        done: taskMatch[1].toLowerCase() === 'x',
        text: taskMatch[2].trim(),
      });
      continue;
    }

    const bulletMatch = line.match(/^\s*(?:[-*]|\d+\.)\s+(.+)$/);
    if (bulletMatch && current.tasks.length > 0) {
      taskSeq += 1;
      current.tasks.push({
        id: `task-${taskSeq}`,
        done: false,
        text: bulletMatch[1].trim(),
      });
      continue;
    }

    current.bodyLines.push(line);
  }

  return {
    title,
    sections: sections
      .map((s) => ({
        id: s.id,
        title: s.title,
        body: s.bodyLines.join('\n').trim(),
        tasks: s.tasks,
        diagrams: s.diagrams,
        files: [...s.files],
      }))
      .filter((s) => s.body || s.tasks.length || s.diagrams.length || s.files.length),
  };
}

/**
 * Load a plan, wireframe, or variants input file/directory and infer mode.
 *
 * @param {string} inputPath
 * @param {{ cwd?: string, mode?: 'auto'|'plan'|'wireframe'|'variants', title?: string }} [options]
 */
export function loadCanvasInput(inputPath, { cwd = process.cwd(), mode = 'auto', title } = {}) {
  const root = path.resolve(cwd);
  const abs = path.isAbsolute(inputPath) ? inputPath : path.resolve(root, inputPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`canvas input file not found: ${abs}`);
  }

  const stat = fs.statSync(abs);
  const rel = path.relative(root, abs).replace(/\\/g, '/');

  if (stat.isDirectory()) {
    const htmlFiles = fs
      .readdirSync(abs)
      .filter((f) => /\.html?$/i.test(f))
      .sort();
    if (!htmlFiles.length) {
      throw new Error(`canvas variants directory has no .html files: ${abs}`);
    }
    const variants = htmlFiles.map((file, idx) => {
      const base = path.basename(file, path.extname(file));
      return {
        id: slugify(base, `variant-${idx + 1}`),
        label: base.replace(/[-_]+/g, ' '),
        notes: file,
        html: fs.readFileSync(path.join(abs, file), 'utf8'),
      };
    });
    return {
      mode: 'variants',
      title: title || path.basename(abs),
      sourcePath: rel || '.',
      planData: null,
      wireframeHtml: '',
      variants,
    };
  }

  const raw = fs.readFileSync(abs, 'utf8');
  const ext = path.extname(abs).toLowerCase();
  const baseTitle = title || path.basename(abs, ext);

  let parsedJson = null;
  if (ext === '.json') {
    parsedJson = JSON.parse(raw);
  }

  const resolvedMode =
    mode === 'auto'
      ? parsedJson && Array.isArray(parsedJson.variants)
        ? 'variants'
        : ext === '.html' || ext === '.htm'
          ? 'wireframe'
          : 'plan'
      : mode;

  if (!['plan', 'wireframe', 'variants'].includes(resolvedMode)) {
    throw new Error(`invalid canvas mode: ${resolvedMode} (expected plan, wireframe, or variants)`);
  }

  if (resolvedMode === 'variants') {
    const baseDir = path.dirname(abs);
    const list = parsedJson && Array.isArray(parsedJson.variants) ? parsedJson.variants : [];
    if (!list.length) {
      throw new Error(`canvas variants manifest must contain a non-empty variants array: ${abs}`);
    }
    const variants = list.map((v, idx) => {
      const html =
        typeof v.html === 'string'
          ? v.html
          : v.file
            ? fs.readFileSync(path.resolve(baseDir, v.file), 'utf8')
            : '';
      return {
        id: slugify(v.id || v.label || `variant-${idx + 1}`, `variant-${idx + 1}`),
        label: String(v.label || v.id || `Variant ${idx + 1}`),
        notes: String(v.notes || ''),
        html,
      };
    });
    return {
      mode: 'variants',
      title: title || parsedJson.title || baseTitle,
      sourcePath: rel,
      planData: null,
      wireframeHtml: '',
      variants,
    };
  }

  if (resolvedMode === 'wireframe') {
    return {
      mode: 'wireframe',
      title: baseTitle,
      sourcePath: rel,
      planData: null,
      wireframeHtml: raw,
      variants: [],
    };
  }

  let planData;
  if (parsedJson) {
    planData = Array.isArray(parsedJson.sections)
      ? parsedJson
      : { title: parsedJson.title || baseTitle, sections: [{ id: 'sec-1', title: baseTitle, body: JSON.stringify(parsedJson, null, 2), tasks: [], files: [] }] };
  } else {
    planData = parsePlanMarkdown(raw, baseTitle);
  }

  return {
    mode: 'plan',
    title: title || planData.title || baseTitle,
    sourcePath: rel,
    planData,
    wireframeHtml: '',
    variants: [],
  };
}

/**
 * Write a portable standalone HTML canvas into `.context-kit/canvas/` (gitignored).
 *
 * @param {string} inputPath
 * @param {{ cwd?: string, mode?: 'auto'|'plan'|'wireframe', title?: string, out?: string }} [options]
 */
export function writeStaticCanvas(inputPath, { cwd = process.cwd(), mode = 'auto', title, out } = {}) {
  const paths = resolveKitPaths(cwd);
  ensureGitignore(paths.root, { includeSuperpowers: true });
  fs.mkdirSync(paths.canvasDir, { recursive: true });

  const loaded = loadCanvasInput(inputPath, { cwd: paths.root, mode, title });
  const slug = slugify(loaded.title, 'canvas');
  const htmlPath = out ? path.resolve(paths.root, out) : path.join(paths.canvasDir, `${slug}.html`);
  fs.mkdirSync(path.dirname(htmlPath), { recursive: true });

  const html = renderCanvasHtml({ ...loaded, liveMode: false });
  fs.writeFileSync(htmlPath, html);

  return {
    ...loaded,
    htmlPath,
    feedbackPath: path.join(paths.canvasDir, `${slug}.feedback.json`),
  };
}

function tryOpenBrowser(url) {
  try {
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    // Headless or restricted environments can still open the printed URL manually.
  }
}

/**
 * Append an assistant or user message to the canvas two-way chat ledger (`<slug>.chat.json`).
 *
 * @param {string} inputPath
 * @param {string} message
 * @param {{ cwd?: string, role?: 'assistant'|'user', mode?: 'auto'|'plan'|'wireframe', title?: string }} [options]
 */
export function appendCanvasReply(
  inputPath,
  message,
  { cwd = process.cwd(), role = 'assistant', mode = 'auto', title } = {},
) {
  const text = String(message || '').trim();
  if (!text) throw new Error('canvas --reply requires a non-empty message');

  const paths = resolveKitPaths(cwd);
  ensureGitignore(paths.root, { includeSuperpowers: true });
  fs.mkdirSync(paths.canvasDir, { recursive: true });

  const loaded = loadCanvasInput(inputPath, { cwd: paths.root, mode, title });
  const slug = slugify(loaded.title, 'canvas');
  const chatPath = path.join(paths.canvasDir, `${slug}.chat.json`);
  const existing = fs.existsSync(chatPath) ? JSON.parse(fs.readFileSync(chatPath, 'utf8')) : [];
  const entry = { role, text, at: new Date().toISOString() };
  existing.push(entry);
  fs.writeFileSync(chatPath, JSON.stringify(existing, null, 2) + '\n');
  return { chatPath, entry, messages: existing };
}

/**
 * Start a local HTTP server for the interactive Plan/Wireframe Canvas.
 * Supports live-reload when the source file changes and two-way chat (`/api/chat`).
 *
 * @param {string} inputPath
 * @param {{ cwd?: string, mode?: 'auto'|'plan'|'wireframe', title?: string, port?: number, open?: boolean }} [options]
 */
export async function startCanvasServer(
  inputPath,
  { cwd = process.cwd(), mode = 'auto', title, port = 0, open = false } = {},
) {
  const paths = resolveKitPaths(cwd);
  ensureGitignore(paths.root, { includeSuperpowers: true });
  fs.mkdirSync(paths.canvasDir, { recursive: true });

  const absInput = path.isAbsolute(inputPath) ? inputPath : path.resolve(paths.root, inputPath);
  const initialLoaded = loadCanvasInput(absInput, { cwd: paths.root, mode, title });
  const slug = slugify(initialLoaded.title, 'canvas');
  const feedbackPath = path.join(paths.canvasDir, `${slug}.feedback.json`);
  const chatPath = path.join(paths.canvasDir, `${slug}.chat.json`);
  const token = crypto.randomBytes(12).toString('hex');

  const readChat = () => (fs.existsSync(chatPath) ? JSON.parse(fs.readFileSync(chatPath, 'utf8')) : []);
  const getVersion = () => {
    try {
      const stat = fs.statSync(absInput);
      const chatStat = fs.existsSync(chatPath) ? fs.statSync(chatPath).mtimeMs : 0;
      return `${stat.mtimeMs}:${stat.size}:${chatStat}`;
    } catch {
      return '0';
    }
  };
  const loadFresh = () => loadCanvasInput(absInput, { cwd: paths.root, mode, title });

  let resolveFeedback;
  const feedbackPromise = new Promise((resolve) => {
    resolveFeedback = resolve;
  });

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    if (reqUrl.searchParams.get('key') !== token) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'invalid or missing key' }));
      return;
    }

    if (req.method === 'GET' && reqUrl.pathname === '/') {
      const fresh = loadFresh();
      const html = renderCanvasHtml({ ...fresh, token, liveMode: true, chatMessages: readChat() });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    if (req.method === 'GET' && reqUrl.pathname === '/api/version') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ version: getVersion() }));
      return;
    }

    if (req.method === 'GET' && reqUrl.pathname === '/api/state') {
      const fresh = loadFresh();
      const feedback = fs.existsSync(feedbackPath)
        ? JSON.parse(fs.readFileSync(feedbackPath, 'utf8'))
        : null;
      const wireframeSrcDoc = fresh.mode === 'wireframe' ? injectBridgeIntoWireframe(fresh.wireframeHtml) : '';
      const variantFrames =
        fresh.mode === 'variants'
          ? (fresh.variants || []).map((v) => ({
              id: v.id,
              label: v.label,
              notes: v.notes || '',
              srcDoc: injectBridgeIntoWireframe(v.html || '', v.id, v.label),
            }))
          : [];
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({ ...fresh, wireframeSrcDoc, variantFrames, feedback, chat: readChat(), version: getVersion() }),
      );
      return;
    }

    if (req.method === 'GET' && reqUrl.pathname === '/api/chat') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ messages: readChat() }));
      return;
    }

    if (req.method === 'POST' && reqUrl.pathname === '/api/chat') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 256 * 1024) req.destroy();
      });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          const text = String(parsed.text || '').trim();
          const role = parsed.role === 'assistant' ? 'assistant' : 'user';
          if (!text) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'text is required' }));
            return;
          }
          const messages = readChat();
          const entry = { role, text, at: new Date().toISOString() };
          messages.push(entry);
          fs.writeFileSync(chatPath, JSON.stringify(messages, null, 2) + '\n');
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, entry, messages }));
          if (role === 'user') {
            const fresh = loadFresh();
            resolveFeedback({
              verdict: 'chat',
              mode: fresh.mode,
              sourcePath: fresh.sourcePath,
              message: entry,
              annotations: Array.isArray(parsed.annotations) ? parsed.annotations : [],
              chat: messages,
              submittedAt: entry.at,
            });
          }
        } catch (err) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        }
      });
      return;
    }

    if (req.method === 'POST' && reqUrl.pathname === '/api/feedback') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 1024 * 1024) req.destroy();
      });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          if (!['approve', 'request-changes'].includes(parsed.verdict)) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'verdict must be approve or request-changes' }));
            return;
          }
          const fresh = loadFresh();
          const saved = {
            verdict: parsed.verdict,
            mode: fresh.mode,
            sourcePath: fresh.sourcePath,
            summary: String(parsed.summary || '').trim(),
            annotations: Array.isArray(parsed.annotations) ? parsed.annotations : [],
            chat: readChat(),
            submittedAt: parsed.submittedAt || new Date().toISOString(),
          };
          fs.writeFileSync(feedbackPath, JSON.stringify(saved, null, 2) + '\n');
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, feedbackPath }));
          resolveFeedback(saved);
        } catch (err) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        }
      });
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'not found' }));
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });

  const addr = server.address();
  const url = `http://127.0.0.1:${addr.port}/?key=${token}`;
  if (open) tryOpenBrowser(url);

  return {
    url,
    port: addr.port,
    token,
    feedbackPath,
    chatPath,
    mode: initialLoaded.mode,
    title: initialLoaded.title,
    waitForFeedback: () => feedbackPromise,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
