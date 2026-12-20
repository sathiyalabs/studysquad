/**
 * `?render=full` asks for the full renderer (shadows, ambient occlusion, bloom) even where the
 * browser reports software WebGL or automation. Used to review the art on any machine; real
 * players on a GPU get the full renderer anyway.
 */
export function forceFullRendering(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('render') === 'full';
  } catch {
    return false;
  }
}

/** `?render=direct` keeps shadows but skips post-processing, to compare the two. */
export function skipPostProcessing(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('render') === 'direct';
  } catch {
    return false;
  }
}
