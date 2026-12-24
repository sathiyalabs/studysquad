import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VoiceEngine } from '@/components/room/VoiceEngine';
import { createInitialVoiceState } from '@/lib/voice-logic';
import type { VoiceState } from '@/lib/types';

const track = { kind: 'audio', enabled: true, stop: vi.fn() };
const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
const getUserMedia = vi.fn();

// Every render passes brand new callback functions, like the library hall does.
function engine(voiceState: Partial<VoiceState> = {}) {
  return (
    <VoiceEngine
      roomCode="CSE2026:table:1:t1"
      currentUserId="me"
      members={[]}
      voiceState={{ ...createInitialVoiceState(), ...voiceState }}
      onPermissionChange={() => undefined}
      onSpeakingChange={() => undefined}
      onDevicesDetected={() => undefined}
    />
  );
}

beforeEach(() => {
  track.stop.mockClear();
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
