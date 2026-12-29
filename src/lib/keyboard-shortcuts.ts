/**
 * True when a key press is held with Ctrl, Cmd or Alt. Those combinations belong to
 * the browser or the operating system (paste, save, Back), so the game's single-key
 * shortcuts must leave them alone. Shift is not included: it is the jog key.
 */
export function isBrowserShortcut(
  event: Pick<KeyboardEvent, 'ctrlKey' | 'metaKey' | 'altKey'>
): boolean {
  return event.ctrlKey || event.metaKey || event.altKey;
}
