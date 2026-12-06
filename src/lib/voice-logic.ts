import type { VoiceState } from '@/lib/types';

export function createInitialVoiceState(): VoiceState {
  return {
    isMuted: false,
    isDeafened: false,
    pushToTalkEnabled: false,
    isPttKeyHeld: false,
    pttHotkey: 'Space',
    permissionStatus: 'prompt',
    peerVolumes: {},
    selectedInputId: 'default',
    selectedOutputId: 'default',
  };
}

export function toggleMute(state: VoiceState): VoiceState {
  // Unmuting while deafened also undeafens so the user can hear & speak
  if (state.isMuted && state.isDeafened) {
    return { ...state, isMuted: false, isDeafened: false };
  }
  return { ...state, isMuted: !state.isMuted };
}

export function toggleDeafen(state: VoiceState): VoiceState {
  const nextDeafened = !state.isDeafened;
  return {
    ...state,
    isDeafened: nextDeafened,
    // Deafening automatically mutes mic; undeafening restores unmuted state
    isMuted: nextDeafened ? true : false,
  };
}

export function togglePushToTalk(state: VoiceState): VoiceState {
  const nextPtt = !state.pushToTalkEnabled;
  return {
    ...state,
    pushToTalkEnabled: nextPtt,
    isPttKeyHeld: false,
  };
}

export function handlePushToTalkKey(
  state: VoiceState,
  code: string,
  isDown: boolean,
  isTypingInInput: boolean
): VoiceState {
  if (!state.pushToTalkEnabled || isTypingInInput) {
    return state;
  }
  if (code !== state.pttHotkey) {
    return state;
  }
  return {
    ...state,
    isPttKeyHeld: isDown,
  };
}

export function setMicPermissionDenied(state: VoiceState): VoiceState {
  return {
    ...state,
    permissionStatus: 'denied',
    isMuted: true,
  };
}

export function setPeerVolume(
  state: VoiceState,
  peerId: string,
  volume: number
): VoiceState {
  const clamped = Math.min(1, Math.max(0, volume));
  return {
    ...state,
    peerVolumes: {
      ...state.peerVolumes,
      [peerId]: clamped,
    },
  };
}

export function isEffectivelyTransmitting(state: VoiceState): boolean {
  if (state.permissionStatus === 'denied' || state.permissionStatus === 'unavailable') {
    return false;
  }
  if (state.isDeafened || state.isMuted) {
    return false;
  }
  if (state.pushToTalkEnabled) {
    return state.isPttKeyHeld;
  }
  return true;
}
