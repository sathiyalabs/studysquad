// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as proxyBook } from '@/app/api/books/proxy/route';

function upstream(body: string, init: { status?: number; type: string; url: string }) {
  const res = new Response(body, { status: init.status ?? 200, headers: { 'content-type': init.type } });
  Object.defineProperty(res, 'url', { value: init.url });
  return res;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('textbook proxy', () => {
  it('relays a PDF from an allowlisted host', async () => {
    const pdfUrl = 'https://greenteapress.com/thinkpython2/thinkpython2.pdf';
    vi.stubGlobal('fetch', vi.fn(async () => upstream('%PDF-1.7', { type: 'application/pdf', url: pdfUrl })));
    const res = await proxyBook(new Request(`http://localhost/api/books/proxy?url=${encodeURIComponent(pdfUrl)}`));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('refuses to relay an HTML page from a personal directory on an allowlisted host', async () => {
    const pageUrl = 'https://pages.cs.wisc.edu/~someone/index.html';
    vi.stubGlobal('fetch', vi.fn(async () => upstream('<script>alert(1)</script>', { type: 'text/html', url: pageUrl })));
    const res = await proxyBook(new Request(`http://localhost/api/books/proxy?url=${encodeURIComponent(pageUrl)}`));
    expect(res.status).toBe(415);
    expect(await res.text()).not.toContain('<script>');
  });

  it('refuses content reached by a redirect off the allowlist', async () => {
    const start = 'https://www.ibiblio.org/some/redirect';
    vi.stubGlobal('fetch', vi.fn(async () => upstream('%PDF-1.7', { type: 'application/pdf', url: 'https://evil.example/x.pdf' })));
    const res = await proxyBook(new Request(`http://localhost/api/books/proxy?url=${encodeURIComponent(start)}`));
    expect(res.status).toBe(403);
  });
});
