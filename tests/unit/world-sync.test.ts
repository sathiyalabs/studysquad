import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWorldSyncBridge, isWorldPlayerFresh, type WorldSyncBridge } from '@/lib/world-sync';
import { DEFAULT_AVATAR_CONFIG } from '@/lib/demo-store';
import type { WorldPlayerState } from '@/lib/types';

describe('world player presence freshness', () => {
  it('uses the receiving tab clock for the freshness window', () => {
    expect(isWorldPlayerFresh(100_000, 108_499)).toBe(true);
    expect(isWorldPlayerFresh(100_000, 108_500)).toBe(false);
    expect(isWorldPlayerFresh(100_000, 99_999)).toBe(false);
  });
});

describe('world sync bridge incoming messages', () => {
  let bridge: WorldSyncBridge | null = null;
  let sender: BroadcastChannel | null = null;

  afterEach(() => {
    bridge?.dispose();
    sender?.close();
    bridge = null;
    sender = null;
  });

  const goodPlayer: WorldPlayerState = {
    id: 'scholar-2',
    name: 'Ravi',
    gmail: 'ravi@example.com',
    avatar: DEFAULT_AVATAR_CONFIG,
    x: 2,
    y: 0,
    z: 4,
    floor: 0,
    rotationY: 0,
    state: 'idle',
    tableId: null,
    seatIndex: null,
    isSpeaking: false,
    updatedAt: 1,
  };

  it('drops malformed messages from another tab and still delivers valid ones', async () => {
    const onPlayerUpdate = vi.fn();
    const onMediaState = vi.fn();
    const delivered = new Promise<void>((resolve) => onMediaState.mockImplementation(() => resolve()));

    bridge = createWorldSyncBridge('SAFE1', {
      onPlayerUpdate,
      onPlayerLeave: vi.fn(),
      onMediaState,
    });
    sender = new BroadcastChannel('studysquad_world_SAFE1');

    // A player with no avatar used to reach the render loop and throw every frame.
    sender.postMessage({ type: 'PLAYER_STATE', player: { ...goodPlayer, avatar: undefined } });
    sender.postMessage({ type: 'PLAYER_STATE', player: { ...goodPlayer, x: 'far away' } });
    sender.postMessage({ type: 'MEDIA_STATE', state: { tableId: 't-1', youtubeUrl: 42 } });
    sender.postMessage({ type: 'PLAYER_STATE', player: goodPlayer });
    sender.postMessage({ type: 'MEDIA_STATE', state: { tableId: 't-1', youtubeUrl: null } });

    await delivered;

    expect(onPlayerUpdate).toHaveBeenCalledTimes(1);
    expect(onPlayerUpdate).toHaveBeenCalledWith(goodPlayer);
    expect(onMediaState).toHaveBeenCalledTimes(1);
    expect(onMediaState).toHaveBeenCalledWith({ tableId: 't-1', youtubeUrl: null });
  });
});
