import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VoiceEngine } from '@/components/room/VoiceEngine';
import { createInitialVoiceState } from '@/lib/voice-logic';
import type { VoiceState } from '@/lib/types';

const track = { kind: 'audio', enabled: true, stop: vi.fn() };
const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
const getUserMedia = vi.fn();

// Signaling stand-ins: `emit` plays a message arriving from another student at the table.
const handlers: Record<string, (message: { payload: unknown }) => unknown> = {};
const channel = {
  on: vi.fn((_type: string, filter: { event: string }, handler: (typeof handlers)[string]) => {
    handlers[filter.event] = handler;
    return channel;
  }),
  subscribe: vi.fn((callback: (status: string) => void) => {
    callback('SUBSCRIBED');
    return channel;
  }),
  send: vi.fn(),
};
const emit = (event: string, payload: unknown) => handlers[event]?.({ payload });

vi.mock('@/lib/env', () => ({ isSupabaseConfigured: () => true, getIceServers: () => [] }));
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({ channel: () => channel, removeChannel: vi.fn() }),
}));

const peers: FakePeer[] = [];
class FakePeer {
  addTrack = vi.fn();
  addTransceiver = vi.fn();
  close = vi.fn();
  createOffer = async () => ({ type: 'offer', sdp: '' });
  setLocalDescription = async () => undefined;
  constructor() {
    peers.push(this);
  }
}

// Every render passes brand new callback functions, like the library hall does.
function engine(voiceState: Partial<VoiceState> = {}) {
  return (
    <VoiceEngine
      roomCode="CSE2026:table:1:t1"
      currentUserId="me"
      voiceState={{ ...createInitialVoiceState(), ...voiceState }}
      onPermissionChange={() => undefined}
      onSpeakingChange={() => undefined}
      onDevicesDetected={() => undefined}
    />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  peers.length = 0;
  vi.stubGlobal('RTCPeerConnection', FakePeer);
  getUserMedia.mockReset().mockResolvedValue(stream);
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia, enumerateDevices: async () => [] },
  });
});

afterEach(cleanup);

describe('VoiceEngine microphone', () => {
  it.each(['', 'default'])('asks for the default mic when the chosen device is "%s"', async (id) => {
    render(engine({ selectedInputId: id }));

    await waitFor(() => expect(getUserMedia).toHaveBeenCalled());
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true, video: false });
  });

  it('asks for the exact device once one has been picked', async () => {
    render(engine({ selectedInputId: 'usb-mic' }));

    await waitFor(() => expect(getUserMedia).toHaveBeenCalled());
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: { deviceId: { exact: 'usb-mic' } },
      video: false,
    });
  });

  it('keeps the same mic open when the parent re-renders', async () => {
    const view = render(engine());
    await waitFor(() => expect(getUserMedia).toHaveBeenCalled());

    view.rerender(engine());
    view.rerender(engine());

    expect(track.stop).not.toHaveBeenCalled();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });
});

describe('VoiceEngine table call', () => {
  it('joins only after the mic is ready, so your voice is in the first offer', async () => {
    let allowMic!: (value: typeof stream) => void;
    getUserMedia.mockReturnValue(new Promise((resolve) => { allowMic = resolve; }));
    render(engine());

    expect(channel.subscribe).not.toHaveBeenCalled();
    allowMic(stream);
    await waitFor(() => expect(channel.subscribe).toHaveBeenCalled());
    await emit('voice:join', { from: 'friend' });

    expect(peers[0].addTrack).toHaveBeenCalledWith(track, stream);
  });

  it('still joins when the mic is blocked, and asks to receive the others', async () => {
    getUserMedia.mockRejectedValue(new DOMException('no', 'NotAllowedError'));
    render(engine());

    await waitFor(() => expect(channel.subscribe).toHaveBeenCalled());
    await emit('voice:join', { from: 'friend' });

    expect(peers[0].addTransceiver).toHaveBeenCalledWith('audio', { direction: 'recvonly' });
  });

  it('starts a fresh connection when a student rejoins, and hangs up when they leave', async () => {
    render(engine());
    await waitFor(() => expect(channel.subscribe).toHaveBeenCalled());

    await emit('voice:join', { from: 'friend' });
    await emit('voice:join', { from: 'friend' });
    expect(peers).toHaveLength(2);
    expect(peers[0].close).toHaveBeenCalled();

    await emit('voice:leave', { from: 'friend' });
    expect(peers[1].close).toHaveBeenCalled();
  });

  it('tells the table when you leave', async () => {
    const view = render(engine());
    await waitFor(() => expect(channel.subscribe).toHaveBeenCalled());

    view.unmount();

    expect(channel.send).toHaveBeenCalledWith({
      type: 'broadcast',
      event: 'voice:leave',
      payload: { from: 'me' },
    });
  });
});
