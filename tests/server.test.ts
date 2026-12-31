import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import * as path from 'path';
import { startServer, whenListening } from '../src/server';

const server = startServer({ root: path.join(__dirname, '..', 'site'), port: 0, host: '127.0.0.1' });
let port = 0;
let base = '';

beforeAll(async () => {
  port = await whenListening(server);
  base = `http://127.0.0.1:${port}`;
}, 15000);

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

async function get(p: string): Promise<Response> {
  return fetch(base + p);
}

describe('rayan web server', () => {
  it('renders the index template with loop output', async () => {
    const res = await get('/');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    const html = await res.text();
    expect(html).toContain('رایان تحت وب');
    expect(html).toContain('کتاب آموزش زبان رایان');
    expect(html).toContain('۱۰۶۵۰۰۰'); // 120000 + 45000 + 900000 in Persian digits
    expect(html).toContain('موجود ✓');
    expect(html).toContain('تمام شد ✗');
  });

  it('reads query parameters (bilingual param name)', async () => {
    const res = await get('/سلام?نام=سارا');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('سلام سارا');
    expect(html).not.toContain('<form'); // greeting branch replaced the form
  });

  it('shows the form when no name is given', async () => {
    const res = await get('/سلام');
    const html = await res.text();
    expect(html).toContain('<form');
    expect(html).not.toContain('خوش اومدی');
  });

  it('escapes HTML in query values (XSS-safe)', async () => {
    const res = await get('/سلام?نام=' + encodeURIComponent('<script>alert(1)</script>'));
    const html = await res.text();
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('serves static files with correct content type', async () => {
    const res = await get('/static/style.css');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/css');
    expect(await res.text()).toContain('رایان');
  });

  it('returns a bilingual 404 page', async () => {
    const res = await get('/نبود');
    expect(res.status).toBe(404);
    const html = await res.text();
    expect(html).toContain('صفحه پیدا نشد');
    expect(html).toContain('Page not found');
  });

  it('rejects traversal outside the root', async () => {
    const res = await get('/../package.json');
    expect([403, 404]).toContain(res.status);
    expect(await res.text()).not.toContain('"name"');
  });

  it('returns 405 for POST', async () => {
    const res = await fetch(base + '/', { method: 'POST' });
    expect(res.status).toBe(405);
  });
});
