import { NextResponse } from 'next/server';
import { READER_PDF_HOSTS, READER_PDF_RESOURCES } from '@/config/library-catalog';

// Only the hosts of openly licensed PDFs in the library catalogue.
const ALLOWED_BOOK_HOSTS = READER_PDF_HOSTS;
const ALLOWED_BOOK_URLS = new Set(READER_PDF_RESOURCES.map((r) => r.readerPdfUrl));

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const target = searchParams.get('url');
  if (!target) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    return NextResponse.json({ error: 'Invalid textbook URL' }, { status: 400 });
  }

  if (
    parsed.protocol !== 'https:' ||
    !ALLOWED_BOOK_HOSTS.has(parsed.hostname) ||
    !ALLOWED_BOOK_URLS.has(parsed.toString())
  ) {
    return NextResponse.json({ error: 'Host not in open-license allowlist' }, { status: 403 });
  }

  const upstreamHeaders = new Headers();
  const rangeHeader = request.headers.get('range');
  if (rangeHeader) {
    upstreamHeaders.set('Range', rangeHeader);
  }
  upstreamHeaders.set('User-Agent', 'StudySquad-Global-Library/1.0');

  try {
    const upstream = await fetch(parsed.toString(), {
      headers: upstreamHeaders,
      redirect: 'follow',
      signal: AbortSignal.timeout(12_000),
    });

    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: `Upstream returned ${upstream.status}` },
        { status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502 }
      );
    }

    // A redirect must stay on an approved host, and only PDFs are passed through.
    const finalHost = new URL(upstream.url || parsed.toString()).hostname;
    const upstreamType = (upstream.headers.get('content-type') ?? '').toLowerCase();
    if (!ALLOWED_BOOK_HOSTS.has(finalHost) || !upstreamType.includes('application/pdf')) {
      await upstream.body?.cancel().catch(() => undefined);
      return NextResponse.json({ error: 'Upstream did not return a PDF' }, { status: 502 });
    }

    const headers = new Headers();
    const copyKeys = [
      'content-type',
      'content-length',
      'content-range',
      'accept-ranges',
      'etag',
      'last-modified',
    ];
    copyKeys.forEach((key) => {
      const val = upstream.headers.get(key);
      if (val) headers.set(key, val);
    });
    headers.set('Content-Type', 'application/pdf');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
    headers.set('Content-Disposition', 'inline');
    if (!headers.has('accept-ranges')) {
      headers.set('Accept-Ranges', 'bytes');
    }
    headers.set('Cache-Control', 'public, max-age=86400');

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to reach open textbook host' }, { status: 502 });
  }
}
