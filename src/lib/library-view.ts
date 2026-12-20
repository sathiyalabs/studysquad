/** Which way a student sees the library: the 3D hall or the simple 2D view. */
export type LibraryView = '3d' | '2d';

export const LIBRARY_VIEW_KEY = 'studysquad_library_view_v1';
export const LIBRARY_VIEW_EVENT = 'studysquad:library-view';
export const WEBGL_FAILED_EVENT = 'studysquad:webgl-failed';

/** True when this browser can create a WebGL context at all. */
export function detectWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    const ok = Boolean(gl);
    // Free the probe context straight away; browsers cap how many can exist.
    (gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

export function loadLibraryView(): LibraryView | null {
  try {
    const v = window.localStorage.getItem(LIBRARY_VIEW_KEY);
    return v === '2d' || v === '3d' ? v : null;
  } catch {
    return null;
  }
}

export function saveLibraryView(view: LibraryView): void {
  try {
    window.localStorage.setItem(LIBRARY_VIEW_KEY, view);
  } catch {
    // Not saved; the choice still applies to this visit.
  }
}
