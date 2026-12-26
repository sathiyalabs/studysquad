'use client';

import { useEffect, useRef, useState } from 'react';
import { getIceServers, isSupabaseConfigured } from '@/lib/env';
import { createClient } from '@/lib/supabase/client';
import { isEffectivelyTransmitting } from '@/lib/voice-logic';
import type { VoiceState } from '@/lib/types';

interface VoiceEngineProps {
  roomCode: string;
  currentUserId: string;
  voiceState: VoiceState;
  screenShareStream?: MediaStream | null;
  onRemoteScreenStream?: (peerId: string, stream: MediaStream | null) => void;
  onPermissionChange: (status: VoiceState['permissionStatus']) => void;
  onSpeakingChange: (userId: string, isSpeaking: boolean) => void;
  onDevicesDetected: (inputs: MediaDeviceInfo[], outputs: MediaDeviceInfo[]) => void;
}

export function VoiceEngine({
  roomCode,
  currentUserId,
  voiceState,
  screenShareStream = null,
  onRemoteScreenStream,
  onPermissionChange,
  onSpeakingChange,
  onDevicesDetected,
}: VoiceEngineProps) {
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenShareStreamRef = useRef<MediaStream | null>(screenShareStream);
  const onRemoteScreenStreamRef = useRef(onRemoteScreenStream);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const voiceStateRef = useRef(voiceState);
  // True once the browser has answered the mic request, whether it said yes or no.
  const [micSettled, setMicSettled] = useState(false);
  // The parent passes new callback functions on every render. Reading them through a
  // ref keeps them out of the mic effect's dependencies, so a re-render can't restart it.
  const callbacksRef = useRef({ onPermissionChange, onSpeakingChange, onDevicesDetected });

  useEffect(() => {
    callbacksRef.current = { onPermissionChange, onSpeakingChange, onDevicesDetected };
  }, [onPermissionChange, onSpeakingChange, onDevicesDetected]);

  useEffect(() => {
    voiceStateRef.current = voiceState;
  }, [voiceState]);

  useEffect(() => {
    screenShareStreamRef.current = screenShareStream;
  }, [screenShareStream]);

  useEffect(() => {
    onRemoteScreenStreamRef.current = onRemoteScreenStream;
  }, [onRemoteScreenStream]);

  // Acquire microphone + enumerate audio devices + setup Web Audio VAD
  useEffect(() => {
    let active = true;
    let vadTimer: number | null = null;
    let audioCtx: AudioContext | null = null;

    async function initMic() {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        if (active) callbacksRef.current.onPermissionChange('unavailable');
        return;
      }

      try {
        // '' and 'default' both mean "no device picked". An exact '' matches no mic at all.
        const inputId = voiceStateRef.current.selectedInputId;
        const constraints: MediaStreamConstraints = {
          audio: inputId && inputId !== 'default' ? { deviceId: { exact: inputId } } : true,
          video: false,
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        localStreamRef.current = stream;
        callbacksRef.current.onPermissionChange('granted');

        // Apply initial track mute state
        const transmitting = isEffectivelyTransmitting(voiceStateRef.current);
        stream.getAudioTracks().forEach((t) => {
          t.enabled = transmitting;
        });

        // Enumerate devices
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (active) {
          callbacksRef.current.onDevicesDetected(
            devices.filter((d) => d.kind === 'audioinput'),
            devices.filter((d) => d.kind === 'audiooutput')
          );
        }

        // Web Audio API AnalyserNode for Voice Activity Detection (VAD)
        const AudioContextCtor = window.AudioContext;
        if (AudioContextCtor) {
          audioCtx = new AudioContextCtor();
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          let lastSpeaking = false;
          vadTimer = window.setInterval(() => {
            if (!isEffectivelyTransmitting(voiceStateRef.current)) {
              if (lastSpeaking) {
                lastSpeaking = false;
                callbacksRef.current.onSpeakingChange(currentUserId, false);
              }
              return;
            }
            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i += 1) {
              sum += dataArray[i];
            }
            const avg = sum / dataArray.length;
            const speakingNow = avg > 16;
            if (speakingNow !== lastSpeaking) {
              lastSpeaking = speakingNow;
              callbacksRef.current.onSpeakingChange(currentUserId, speakingNow);
            }
          }, 90);
        }
      } catch (err) {
        if (active) {
          const errName = err instanceof DOMException ? err.name : '';
          if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
            callbacksRef.current.onPermissionChange('unavailable');
          } else {
            callbacksRef.current.onPermissionChange('denied');
          }
        }
      }
    }

    initMic().finally(() => {
      if (active) setMicSettled(true);
    });

    return () => {
      active = false;
      if (vadTimer !== null) window.clearInterval(vadTimer);
      if (audioCtx) {
        audioCtx.close().catch(() => undefined);
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
    };
  }, [currentUserId, voiceState.selectedInputId]);

  // Sync mic track enabled state when mute/deafen/PTT changes
  useEffect(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const transmitting = isEffectivelyTransmitting(voiceState);
    stream.getAudioTracks().forEach((track) => {
      track.enabled = transmitting;
    });
  }, [voiceState]);

  // Sync per-peer output volume and deafen state
  useEffect(() => {
    audioElsRef.current.forEach((audioEl, peerId) => {
      if (voiceState.isDeafened) {
        audioEl.volume = 0;
      } else {
        audioEl.volume = voiceState.peerVolumes[peerId] ?? 1;
      }
    });
  }, [voiceState.isDeafened, voiceState.peerVolumes]);

  // WebRTC Mesh Signaling via Supabase Realtime Broadcast (active when Supabase is configured)
  useEffect(() => {
    // Wait for the mic first: a connection made before it exists would never send your voice.
    if (!isSupabaseConfigured() || !micSettled) return;

    const supabase = createClient();
    const channel = supabase.channel(`room:${roomCode}:voice`, {
      config: { broadcast: { self: false } },
    });

    const peersMap = peersRef.current;
    const audioMap = audioElsRef.current;
    let joined = false;

    function closePeer(peerId: string) {
      peersMap.get(peerId)?.close();
      peersMap.delete(peerId);
      const audioEl = audioMap.get(peerId);
      if (audioEl) audioEl.srcObject = null;
      audioMap.delete(peerId);
    }

    function closeAllPeers() {
      Array.from(peersMap.keys()).forEach(closePeer);
    }

    function getOrCreatePeer(peerId: string): RTCPeerConnection {
      const existing = peersRef.current.get(peerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection({ iceServers: getIceServers() });
      const localStream = localStreamRef.current;
      if (localStream) {
        localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
      }
      const screenStream = screenShareStreamRef.current;
      if (screenStream) {
        screenStream.getTracks().forEach((track) => pc.addTrack(track, screenStream));
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          channel.send({
            type: 'broadcast',
            event: 'voice:ice',
            payload: { from: currentUserId, to: peerId, candidate: event.candidate },
          });
        }
      };

      pc.ontrack = (event) => {
        const [remoteStream] = event.streams;
        if (!remoteStream) return;
        if (event.track.kind === 'video' || remoteStream.getVideoTracks().length > 0) {
          onRemoteScreenStreamRef.current?.(peerId, remoteStream);
          return;
        }
        let audioEl = audioElsRef.current.get(peerId);
        if (!audioEl) {
          audioEl = document.createElement('audio');
          audioEl.autoplay = true;
          audioElsRef.current.set(peerId, audioEl);
        }
        audioEl.srcObject = remoteStream;
        audioEl.volume = voiceStateRef.current.isDeafened
          ? 0
          : (voiceStateRef.current.peerVolumes[peerId] ?? 1);
      };

      peersRef.current.set(peerId, pc);
      return pc;
    }

    channel
      .on('broadcast', { event: 'voice:join' }, async ({ payload }) => {
        const peerId = payload?.from as string | undefined;
        if (!peerId || peerId === currentUserId) return;
        closePeer(peerId); // they are starting over, so an old connection to them is dead
        const pc = getOrCreatePeer(peerId);
        // With no mic track the offer would carry no audio at all, so ask to receive it.
        if (!localStreamRef.current) pc.addTransceiver('audio', { direction: 'recvonly' });
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        channel.send({
          type: 'broadcast',
          event: 'voice:offer',
          payload: { from: currentUserId, to: peerId, sdp: offer },
        });
      })
      .on('broadcast', { event: 'voice:offer' }, async ({ payload }) => {
        if (payload?.to !== currentUserId) return;
        const peerId = payload.from as string;
        const pc = getOrCreatePeer(peerId);
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        channel.send({
          type: 'broadcast',
          event: 'voice:answer',
          payload: { from: currentUserId, to: peerId, sdp: answer },
        });
      })
      .on('broadcast', { event: 'voice:answer' }, async ({ payload }) => {
        if (payload?.to !== currentUserId) return;
        const pc = peersRef.current.get(payload.from as string);
        if (pc && pc.signalingState !== 'stable') {
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        }
      })
      .on('broadcast', { event: 'voice:ice' }, async ({ payload }) => {
        if (payload?.to !== currentUserId) return;
        const pc = peersRef.current.get(payload.from as string);
        if (pc && payload.candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
        }
      })
      .on('broadcast', { event: 'voice:leave' }, ({ payload }) => {
        if (payload?.from) closePeer(payload.from as string);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          joined = true;
          closeAllPeers(); // others replace their side when they see this join
          channel.send({
            type: 'broadcast',
            event: 'voice:join',
            payload: { from: currentUserId },
          });
        }
      });

    return () => {
      if (joined) {
        channel.send({
          type: 'broadcast',
          event: 'voice:leave',
          payload: { from: currentUserId },
        });
      }
      closeAllPeers();
      supabase.removeChannel(channel);
    };
  }, [roomCode, currentUserId, micSettled]);

  return null;
}
