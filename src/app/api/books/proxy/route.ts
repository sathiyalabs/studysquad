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

    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: `Upstream returned ${upstream.status}` },
        { status: upstream.status }
      );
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
