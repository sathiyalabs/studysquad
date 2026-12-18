// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as proxyBook } from '@/app/api/books/proxy/route';
import { POST as moderate } from '@/app/api/moderate/route';
import { CAMPUS_SESSION_COOKIE, signCampusSessionToken } from '@/lib/campus-otp';

function upstream(body: string, init: { status?: number; type: string; url: string }) {
  const res = new Response(body, { status: init.status ?? 200, headers: { 'content-type': init.type } });
  Object.defineProperty(res, 'url', { value: init.url });
  return res;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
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

describe('moderation endpoint', () => {
  const body = JSON.stringify({ text: 'hello table' });

  it('does not call the paid classifier for anonymous callers', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const res = await moderate(new NextRequest('https://studysquad.example/api/moderate', { method: 'POST', body }));
    expect(res.status).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('still classifies text for a signed-in student', async () => {
    const token = await signCampusSessionToken({
      email: 'student@gmail.com',
      name: 'Student',
      gender: 'female',
      verifiedAt: Date.now() - 1000,
    });
    const res = await moderate(
      new NextRequest('https://studysquad.example/api/moderate', {
        method: 'POST',
        body,
        headers: { cookie: `${CAMPUS_SESSION_COOKIE}=${token}` },
      })
    );
    expect(res.status).toBe(200);
    expect((await res.json()).flagged).toBe(false);
  });
});
