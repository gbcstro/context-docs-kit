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
import { renderCanvasHtml } from './canvas-html.mjs';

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
      files: new Set(),
    };
    sections.push(current);
  };

  for (const line of lines) {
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
        files: [...s.files],
      }))
      .filter((s) => s.body || s.tasks.length || s.files.length),
  };
}

/**
 * Load a plan or wireframe input file and infer mode (`plan` vs `wireframe`).
 *
 * @param {string} inputPath
 * @param {{ cwd?: string, mode?: 'auto'|'plan'|'wireframe', title?: string }} [options]
 */
export function loadCanvasInput(inputPath, { cwd = process.cwd(), mode = 'auto', title } = {}) {
  const root = path.resolve(cwd);
  const abs = path.isAbsolute(inputPath) ? inputPath : path.resolve(root, inputPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`canvas input file not found: ${abs}`);
  }

  const raw = fs.readFileSync(abs, 'utf8');
  const ext = path.extname(abs).toLowerCase();
  const resolvedMode = mode === 'auto' ? (ext === '.html' || ext === '.htm' ? 'wireframe' : 'plan') : mode;
  if (!['plan', 'wireframe'].includes(resolvedMode)) {
    throw new Error(`invalid canvas mode: ${resolvedMode} (expected plan or wireframe)`);
  }

  const rel = path.relative(root, abs).replace(/\\/g, '/');
  const baseTitle = title || path.basename(abs, ext);

  if (resolvedMode === 'wireframe') {
    return {
      mode: 'wireframe',
      title: baseTitle,
      sourcePath: rel,
      planData: null,
      wireframeHtml: raw,
    };
  }

  let planData;
  if (ext === '.json') {
    const parsed = JSON.parse(raw);
    planData = Array.isArray(parsed.sections)
      ? parsed
      : { title: parsed.title || baseTitle, sections: [{ id: 'sec-1', title: baseTitle, body: JSON.stringify(parsed, null, 2), tasks: [], files: [] }] };
  } else {
    planData = parsePlanMarkdown(raw, baseTitle);
  }

  return {
    mode: 'plan',
    title: title || planData.title || baseTitle,
    sourcePath: rel,
    planData,
    wireframeHtml: '',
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
 * Start a local HTTP server for the interactive Plan/Wireframe Canvas.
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

  const loaded = loadCanvasInput(inputPath, { cwd: paths.root, mode, title });
  const slug = slugify(loaded.title, 'canvas');
  const feedbackPath = path.join(paths.canvasDir, `${slug}.feedback.json`);
  const token = crypto.randomBytes(12).toString('hex');
  const html = renderCanvasHtml({ ...loaded, token, liveMode: true });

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
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    if (req.method === 'GET' && reqUrl.pathname === '/api/state') {
      const feedback = fs.existsSync(feedbackPath)
        ? JSON.parse(fs.readFileSync(feedbackPath, 'utf8'))
        : null;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ...loaded, feedback }));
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
          const saved = {
            verdict: parsed.verdict,
            mode: loaded.mode,
            sourcePath: loaded.sourcePath,
            summary: String(parsed.summary || '').trim(),
            annotations: Array.isArray(parsed.annotations) ? parsed.annotations : [],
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
    mode: loaded.mode,
    title: loaded.title,
    waitForFeedback: () => feedbackPromise,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
