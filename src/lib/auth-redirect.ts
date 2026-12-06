export function sanitizeNextPath(
  rawNext: string | null | undefined,
  fallback = '/common-room'
): string {
  if (
    !rawNext ||
    !rawNext.startsWith('/') ||
    rawNext.startsWith('//') ||
    /[\\\u0000-\u001f]/.test(rawNext)
  ) {
    return fallback;
  }
  try {
    const destination = new URL(rawNext, 'https://studysquad.invalid');
    if (destination.origin !== 'https://studysquad.invalid') return fallback;
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return fallback;
  }
}
