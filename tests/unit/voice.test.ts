import { describe, expect, it } from 'vitest';
import {
  createInitialVoiceState,
  handlePushToTalkKey,
  isEffectivelyTransmitting,
  setMicPermissionDenied,
  setPeerVolume,
  toggleDeafen,
  toggleMute,
  togglePushToTalk,
} from '@/lib/voice-logic';

describe('Voice State Transitions (Mute, Deafen, Push-to-Talk, Fallback)', () => {
  it('handles mute and deafen transitions cleanly', () => {
    let state = createInitialVoiceState();
    expect(isEffectivelyTransmitting(state)).toBe(true);

    state = toggleMute(state);
    expect(state.isMuted).toBe(true);
    expect(isEffectivelyTransmitting(state)).toBe(false);

    state = toggleDeafen(state);
    expect(state.isDeafened).toBe(true);
    expect(state.isMuted).toBe(true);

    // Unmuting while deafened also undeafens
    state = toggleMute(state);
    expect(state.isMuted).toBe(false);
    expect(state.isDeafened).toBe(false);
    expect(isEffectivelyTransmitting(state)).toBe(true);
  });

  it('supports Push-to-Talk Spacebar only when not typing in an input', () => {
    let state = togglePushToTalk(createInitialVoiceState());
    expect(state.pushToTalkEnabled).toBe(true);
    expect(isEffectivelyTransmitting(state)).toBe(false);

    // Typing in chat input should NOT trigger PTT
    state = handlePushToTalkKey(state, 'Space', true, true);
    expect(state.isPttKeyHeld).toBe(false);
    expect(isEffectivelyTransmitting(state)).toBe(false);

    // Pressing Space outside input transmits
    state = handlePushToTalkKey(state, 'Space', true, false);
    expect(state.isPttKeyHeld).toBe(true);
    expect(isEffectivelyTransmitting(state)).toBe(true);

    // Releasing Space stops transmitting
    state = handlePushToTalkKey(state, 'Space', false, false);
    expect(isEffectivelyTransmitting(state)).toBe(false);
  });

  it('handles microphone permission denied fallback and clamps peer volume', () => {
    let state = setMicPermissionDenied(createInitialVoiceState());
    expect(state.permissionStatus).toBe('denied');
    expect(state.isMuted).toBe(true);
    expect(isEffectivelyTransmitting(state)).toBe(false);

    state = setPeerVolume(state, 'peer-2', 1.5);
    expect(state.peerVolumes['peer-2']).toBe(1);
    state = setPeerVolume(state, 'peer-2', -0.2);
    expect(state.peerVolumes['peer-2']).toBe(0);
  });
});
