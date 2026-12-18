import { NextResponse } from 'next/server';

const ALLOWED_BOOK_HOSTS = new Set([
  'd3bxy9euw4e147.cloudfront.net',
  'beej.us',
  'web.stanford.edu',
  'textbooks.math.gatech.edu',
  'courses.csail.mit.edu',
  'discrete.openmathbooks.org',
  'jeffe.cs.illinois.edu',
  'opendatastructures.org',
  'pages.cs.wisc.edu',
  'greenteapress.com',
  'mml-book.github.io',
  'www.inference.org.uk',
  'people.smp.uq.edu.au',
  'toc.cryptobook.us',
  'www.cl.cam.ac.uk',
  'www.ibiblio.org',
  'ibiblio.org',
  'engineeringstatics.org',
  'hades.mech.northwestern.edu',
  'www3.nd.edu',
]);

const PDF_CONTENT_TYPES = new Set(['application/pdf', 'application/x-pdf', 'application/octet-stream']);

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

  if (parsed.protocol !== 'https:' || !ALLOWED_BOOK_HOSTS.has(parsed.hostname)) {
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

    // Redirects are followed, so check where we ended up, not just where we started.
    let finalHost = parsed.hostname;
    try {
      const finalUrl = new URL(upstream.url || parsed.toString());
      if (finalUrl.protocol !== 'https:') finalHost = '';
      else finalHost = finalUrl.hostname;
    } catch {
      finalHost = '';
    }
    if (!ALLOWED_BOOK_HOSTS.has(finalHost)) {
      return NextResponse.json({ error: 'Redirected off the open-license allowlist' }, { status: 403 });
    }

    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: `Upstream returned ${upstream.status}` },
        { status: upstream.status }
      );
    }

    // The reader only loads PDFs. Several allowlisted hosts also serve personal pages
    // (~user directories), so never relay HTML or scripts onto this site's origin.
    const upstreamType = (upstream.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase();
    if (upstreamType && !PDF_CONTENT_TYPES.has(upstreamType)) {
      return NextResponse.json({ error: 'Textbook proxy only serves PDFs' }, { status: 415 });
    }

    const headers = new Headers();
    headers.set('Content-Type', 'application/pdf');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Content-Security-Policy', "sandbox; default-src 'none'");
    const copyKeys = [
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
