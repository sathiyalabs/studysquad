import { act, cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/components/ThemeProvider';
import { PlayableLibraryHall } from '@/components/world/PlayableLibraryHall';

// The 3D world needs WebGL and the voice engine needs WebRTC, which jsdom does not
// have. The shortcuts tested here belong to the page around them, so the stand-ins
// only record what the page passes down.
const world = vi.hoisted(() => ({
  sit: null as null | ((seat: object, members: []) => void),
  micMuted: true,
}));
vi.mock('@/components/world/LibraryWorld', () => ({
  LibraryWorld: (props: { onSeatChange: (seat: object, members: []) => void }) => {
    world.sit = props.onSeatChange;
    return null;
  },
}));
vi.mock('@/components/room/VoiceEngine', () => ({
  VoiceEngine: (props: { voiceState: { isMuted: boolean } }) => {
    world.micMuted = props.voiceState.isMuted;
    return null;
  },
}));

/** Presses a key and reports whether the page stopped the browser from handling it. */
async function press(key: string, modifiers: KeyboardEventInit = {}) {
  const target = document.activeElement ?? document.body;
  const event = createEvent.keyDown(target, { key, ...modifiers });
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

  it.each([
    ['Ctrl', { ctrlKey: true }],
    ['Cmd', { metaKey: true }],
    ['Alt', { altKey: true }],
  ])('ignores %s key combinations, which belong to the browser', async (_name, modifier) => {
    await renderLibrary();
    await act(async () => {
      world.sit!({ floor: 0, tableId: 'f0-t1', seatIndex: 0, tableLabel: 'Table 1' }, []);
    });
    expect(world.micMuted).toBe(true);

    await press('v', modifier); // paste must not unmute the microphone
    await press('h', modifier);
    await press('m', modifier);

    expect(world.micMuted).toBe(true);
    expect(screen.queryByTestId('wardrobe-floating-btn')).not.toBeNull();
    expect(mapIsOpen()).toBe(false);

    await press('v');
    expect(world.micMuted).toBe(false);
  });
});
