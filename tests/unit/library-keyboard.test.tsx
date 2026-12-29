import { act, cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/components/ThemeProvider';
import { PlayableLibraryHall } from '@/components/world/PlayableLibraryHall';

// The 3D world needs WebGL, which jsdom does not have. The shortcuts tested here
// belong to the page around it.
vi.mock('@/components/world/LibraryWorld', () => ({ LibraryWorld: () => null }));

/** Presses a key and reports whether the page stopped the browser from handling it. */
async function press(key: string) {
  const target = document.activeElement ?? document.body;
  const event = createEvent.keyDown(target, { key });
  await act(async () => {
    fireEvent(target, event);
  });
  return event.defaultPrevented;
}

const mapIsOpen = () => screen.queryByTestId('campus-blueprint-modal') !== null;

describe('keyboard shortcuts on the library page', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => cleanup());

  async function renderLibrary() {
    render(
      <ThemeProvider>
        <PlayableLibraryHall roomCode="THE-LIBRARY" roomTitle="The Library" isCommonHall />
      </ThemeProvider>
    );
    await act(async () => {});
  }

  it('leaves Tab to the browser so keyboard users can move between buttons', async () => {
    await renderLibrary();

    expect(await press('Tab')).toBe(false);
    screen.getByRole('button', { name: 'Toggle SFX Mute' }).focus();
    expect(await press('Tab')).toBe(false);

    expect(mapIsOpen()).toBe(false);
  });

  it('still opens the map with M and gives its close button a name', async () => {
    await renderLibrary();

    await press('m');
    expect(mapIsOpen()).toBe(true);
    expect(screen.getByRole('button', { name: 'Close map' })).toBeTruthy();
  });
});
