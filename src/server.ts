/**
 * Rayan web server — `rayan serve`.
 *
 * Serves bilingual `.ری.html` templates (rendered fresh per request, PHP-style)
 * and static files, with zero dependencies — only Node's `http` module.
 *
 * The per-request `درخواست` / `request` dict exposes:
 *   مسیر / path        — decoded URL path
 *   روش / method       — GET / HEAD
 *   پارامترها / params — query parameters as a dict (decoded strings)
 */

import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import { AddressInfo } from 'net';
import { renderTemplate } from './template';
import { escapeHtml, RayDict, Value } from './values';
import { RayanError } from './errors';

export interface ServerOptions {
  /** Root folder containing templates and static assets. Default: `site`. */
  root?: string;
  /** TCP port. Default: 3000. */
  port?: number;
  /** Bind address. Default: 0.0.0.0 (all interfaces). */
  host?: string;
}

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

const SERVER_NAME = 'Rayan';

export function startServer(options: ServerOptions = {}): http.Server {
  const root = path.resolve(options.root ?? 'site');
  const server = http.createServer((req, res) => {
    void handleRequest(req, res, root).catch((err) => {
      internalError(res, err);
    });
  });
  server.listen(options.port ?? 3000, options.host ?? '0.0.0.0');
  return server;
}

/** Resolves once the server is listening; returns the bound port. */
export function whenListening(server: http.Server): Promise<number> {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    if (addr) {
      resolve((addr as AddressInfo).port);
      return;
    }
    server.once('listening', () => resolve((server.address() as AddressInfo).port));
    server.once('error', reject);
  });
}

// ------------------------------------------------------------------ routing

function isTemplateFile(file: string): boolean {
  return file.endsWith('.ری.html') || file.endsWith('.rayan.html');
}

/** Maps a URL path to an absolute file path inside `root` (or null). */
function resolveRoute(root: string, pathname: string): string | null {
  const clean = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/g, '');
  let p = path.join(root, clean);
  if (!p.startsWith(root)) return null; // traversal guard
  if (pathname === '/' || pathname === '') {
    p = path.join(root, 'index.ری.html');
  } else if (path.extname(p) === '') {
    p += '.ری.html';
  }
  return p;
}

// ------------------------------------------------------------------ handling

interface ReqInfo {
  pathname: string;
  method: string;
  params: RayDict;
}

async function handleRequest(req: http.IncomingMessage, res: http.ServerResponse, root: string): Promise<void> {
  const started = Date.now();
  const u = new URL(req.url ?? '/', 'http://local');
  let pathname = u.pathname;
  try {
    pathname = decodeURIComponent(u.pathname);
  } catch {
    // keep raw pathname when malformed escapes arrive
  }
  const method = (req.method ?? 'GET').toUpperCase();

  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/html; charset=utf-8', 'X-Powered-By': SERVER_NAME, Allow: 'GET, HEAD' });
    res.end(errorPage('روش مجاز نیست', 'method not allowed', `فقط GET و HEAD پشتیبانی می‌شوند — ${method} مجاز نیست`, 405));
    log(req, pathname, 405, started);
    return;
  }

  const file = resolveRoute(root, pathname);
  if (!file || !isFile(file)) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'X-Powered-By': SERVER_NAME });
    res.end(notFoundPage(pathname));
    log(req, pathname, 404, started);
    return;
  }

  if (isTemplateFile(file)) {
    const params = new RayDict();
    for (const [k, v] of u.searchParams) params.set(k, v);
    const info: ReqInfo = { pathname, method, params };
    const requestDict = new RayDict([
      ['مسیر', pathname],
      ['path', pathname],
      ['روش', method],
      ['method', method],
      ['پارامترها', params],
      ['params', params],
    ]);

    let source: string;
    try {
      source = fs.readFileSync(file, 'utf8');
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(errorPage('خطای سرور', 'server error', `قالب خوانده نشد: ${file}`, 500));
      return;
    }

    const result = renderTemplate(source, { request: requestDict });
    if (result.error) {
      res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8', 'X-Powered-By': SERVER_NAME });
      res.end(templateErrorPage(file, result.error));
      log(req, pathname, 500, started);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'X-Powered-By': SERVER_NAME });
    res.end(method === 'HEAD' ? undefined : result.html);
    log(req, pathname, 200, started);
    return;
  }

  // static file
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(notFoundPage(pathname));
      log(req, pathname, 404, started);
      return;
    }
    const type = CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'X-Powered-By': SERVER_NAME });
    res.end(method === 'HEAD' ? undefined : data);
    log(req, pathname, 200, started);
  });
}

function isFile(p: string): boolean {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function log(req: http.IncomingMessage, pathname: string, status: number, started: number): void {
  console.log(`[rayan] ${(req.method ?? 'GET').padEnd(4)} ${pathname} → ${status} (${Date.now() - started}ms)`);
}

// ------------------------------------------------------------------ pages

const PAGE_STYLE = `
  body { font-family: Vazirmatn, Tahoma, sans-serif; background: #0f172a; color: #e2e8f0;
         display: flex; align-items: center; justify-content: center; min-height: 90vh; margin: 0; }
  .box { background: #1e293b; border: 1px solid #334155; border-radius: 16px;
         padding: 40px 48px; max-width: 560px; text-align: center; }
  h1 { margin: 0 0 8px; font-size: 42px; } .code { color: #f87171; direction: ltr; font-size: 13px;
  font-family: monospace; white-space: pre-wrap; text-align: left; background:#0f172a; padding:12px;
  border-radius:8px; } a { color: #38bdf8; }
  small { color: #94a3b8; }`;

function errorPage(faTitle: string, enTitle: string, detail: string, status: number): string {
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>${status} — ${enTitle}</title><style>${PAGE_STYLE}</style></head>
<body><div class="box"><h1>${status}</h1><p><b>${faTitle}</b> — <span dir="ltr">${enTitle}</span></p><p class="code">${escapeHtml(detail)}</p><a href="/">خانه / home</a></div></body></html>`;
}

function notFoundPage(pathname: string): string {
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>۴۰۴</title><style>${PAGE_STYLE}</style></head>
<body><div class="box"><h1>۴۰۴</h1><p><b>صفحه پیدا نشد</b> — <span dir="ltr">Page not found</span></p>
<p>مسیر <span dir="ltr"><code>${escapeHtml(pathname)}</code></span> در این سرور وجود ندارد.</p><a href="/">بازگشت به خانه / back home</a></div></body></html>`;
}

function templateErrorPage(file: string, err: RayanError): string {
  const detail = `${err.fa}\n${err.en}\n(خط ${err.line}، ستون ${err.col} داخل بلوک کد — قالب: ${path.basename(file)})`;
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>۵۰۰</title><style>${PAGE_STYLE}</style></head>
<body><div class="box"><h1>۵۰۰</h1><p><b>خطای اجرای قالب</b> — <span dir="ltr">template runtime error</span></p>
<p class="code">${escapeHtml(detail)}</p><small>نکته: با تلاش/بگیر داخل قالب می‌توانید خطاها را بگیرید.</small></div></body></html>`;
}

function internalError(res: http.ServerResponse, err: unknown): void {
  try {
    res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(errorPage('خطای داخلی سرور', 'internal server error', String(err), 500));
  } catch {
    // response already sent — nothing else to do
  }
}
