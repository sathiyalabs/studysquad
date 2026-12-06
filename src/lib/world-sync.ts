import { isSupabaseConfigured } from '@/lib/env';
import type { BookLoanRecord } from '@/lib/library-books';
import type { SeatConsentRequest, SeatConsentResponse } from '@/lib/seat-consent';
import { createClient } from '@/lib/supabase/client';
import type {
  TableMediaConsentRequest,
  TableMediaVote,
} from '@/lib/table-media-consent';
import type { WorldPlayerState } from '@/lib/types';

export interface TableScreenShareStatus {
  tableId: string;
  sharerId: string;
  sharerName: string;
  active: boolean;
  title?: string;
}

export interface WorldSyncBridge {
  publish: (player: WorldPlayerState) => void;
  leave: (playerId: string) => void;
  sendConsentRequest: (req: SeatConsentRequest) => void;
  sendConsentResponse: (res: SeatConsentResponse) => void;
  syncBookLoans: (loans: Record<string, BookLoanRecord>) => void;
  sendMediaRequest: (req: TableMediaConsentRequest) => void;
  sendMediaVote: (vote: TableMediaVote) => void;
  sendMediaState: (state: { tableId: string; youtubeUrl: string | null }) => void;
  sendScreenShareState: (state: TableScreenShareStatus) => void;
  dispose: () => void;
}

export function isWorldPlayerFresh(updatedAt: number, now = Date.now()): boolean {
  const age = now - updatedAt;
  return Number.isFinite(age) && age >= 0 && age < 8_500;
}

/**
 * Real-humans-only live multiplayer sync across BroadcastChannel (multi-tab local)
 * and Supabase Realtime Presence/Broadcast (production). Zero fake bots or companions.
 */
export function createWorldSyncBridge(
  roomCode: string,
  callbacks: {
    onPlayerUpdate: (player: WorldPlayerState) => void;
    onPlayerLeave: (playerId: string) => void;
    onConsentRequest?: (req: SeatConsentRequest) => void;
    onConsentResponse?: (res: SeatConsentResponse) => void;
    onBookLoansSync?: (loans: Record<string, BookLoanRecord>) => void;
    onMediaRequest?: (req: TableMediaConsentRequest) => void;
    onMediaVote?: (vote: TableMediaVote) => void;
    onMediaState?: (state: { tableId: string; youtubeUrl: string | null }) => void;
    onScreenShareState?: (state: TableScreenShareStatus) => void;
  }
): WorldSyncBridge {
  const channelName = `studysquad_world_${roomCode}`;
  let bc: BroadcastChannel | null = null;

  if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
    bc = new BroadcastChannel(channelName);
    bc.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg) return;
      if (msg.type === 'PLAYER_STATE' && msg.player) {
        callbacks.onPlayerUpdate(msg.player as WorldPlayerState);
      } else if (msg.type === 'PLAYER_LEAVE' && msg.playerId) {
        callbacks.onPlayerLeave(msg.playerId as string);
      } else if (msg.type === 'CONSENT_REQ' && msg.request) {
        callbacks.onConsentRequest?.(msg.request as SeatConsentRequest);
      } else if (msg.type === 'CONSENT_RES' && msg.response) {
        callbacks.onConsentResponse?.(msg.response as SeatConsentResponse);
      } else if (msg.type === 'BOOK_LOANS_SYNC' && msg.loans) {
        callbacks.onBookLoansSync?.(msg.loans as Record<string, BookLoanRecord>);
      } else if (msg.type === 'MEDIA_CONSENT_REQ' && msg.request) {
        callbacks.onMediaRequest?.(msg.request as TableMediaConsentRequest);
      } else if (msg.type === 'MEDIA_CONSENT_VOTE' && msg.vote) {
        callbacks.onMediaVote?.(msg.vote as TableMediaVote);
      } else if (msg.type === 'MEDIA_STATE' && msg.state) {
        callbacks.onMediaState?.(msg.state as { tableId: string; youtubeUrl: string | null });
      } else if (msg.type === 'SCREEN_SHARE_STATE' && msg.state) {
        callbacks.onScreenShareState?.(msg.state as TableScreenShareStatus);
      }
    };
  }

  let sbChannel: ReturnType<ReturnType<typeof createClient>['channel']> | null = null;
  if (typeof window !== 'undefined' && isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      sbChannel = supabase.channel(`world:${roomCode}`);
      sbChannel
        .on('broadcast', { event: 'player_state' }, ({ payload }) => {
          if (payload) callbacks.onPlayerUpdate(payload as WorldPlayerState);
        })
        .on('broadcast', { event: 'player_leave' }, ({ payload }) => {
          if (payload?.playerId) callbacks.onPlayerLeave(payload.playerId as string);
        })
        .on('broadcast', { event: 'consent_req' }, ({ payload }) => {
          if (payload) callbacks.onConsentRequest?.(payload as SeatConsentRequest);
        })
        .on('broadcast', { event: 'consent_res' }, ({ payload }) => {
          if (payload) callbacks.onConsentResponse?.(payload as SeatConsentResponse);
        })
        .on('broadcast', { event: 'book_loans' }, ({ payload }) => {
          if (payload?.loans) {
            callbacks.onBookLoansSync?.(payload.loans as Record<string, BookLoanRecord>);
          }
        })
        .on('broadcast', { event: 'media_req' }, ({ payload }) => {
          if (payload) callbacks.onMediaRequest?.(payload as TableMediaConsentRequest);
        })
        .on('broadcast', { event: 'media_vote' }, ({ payload }) => {
          if (payload) callbacks.onMediaVote?.(payload as TableMediaVote);
        })
        .on('broadcast', { event: 'media_state' }, ({ payload }) => {
          if (payload) {
            callbacks.onMediaState?.(payload as { tableId: string; youtubeUrl: string | null });
          }
        })
        .on('broadcast', { event: 'screen_share' }, ({ payload }) => {
          if (payload) callbacks.onScreenShareState?.(payload as TableScreenShareStatus);
        })
        .subscribe();
    } catch {
      sbChannel = null;
    }
  }

  const send = (bcMsg: Record<string, unknown>, sbEvent: string, sbPayload: unknown) => {
    if (bc) {
      try {
        bc.postMessage(bcMsg);
      } catch {
        // ignore
      }
    }
    if (sbChannel) {
      void sbChannel.send({
        type: 'broadcast',
        event: sbEvent,
        payload: sbPayload,
      });
    }
  };

  return {
    publish(player: WorldPlayerState) {
      send({ type: 'PLAYER_STATE', player }, 'player_state', player);
    },
    leave(playerId: string) {
      send({ type: 'PLAYER_LEAVE', playerId }, 'player_leave', { playerId });
    },
    sendConsentRequest(request: SeatConsentRequest) {
      send({ type: 'CONSENT_REQ', request }, 'consent_req', request);
    },
    sendConsentResponse(response: SeatConsentResponse) {
      send({ type: 'CONSENT_RES', response }, 'consent_res', response);
    },
    syncBookLoans(loans: Record<string, BookLoanRecord>) {
      send({ type: 'BOOK_LOANS_SYNC', loans }, 'book_loans', { loans });
    },
    sendMediaRequest(request: TableMediaConsentRequest) {
      send({ type: 'MEDIA_CONSENT_REQ', request }, 'media_req', request);
    },
    sendMediaVote(vote: TableMediaVote) {
      send({ type: 'MEDIA_CONSENT_VOTE', vote }, 'media_vote', vote);
    },
    sendMediaState(state: { tableId: string; youtubeUrl: string | null }) {
      send({ type: 'MEDIA_STATE', state }, 'media_state', state);
    },
    sendScreenShareState(state: TableScreenShareStatus) {
      send({ type: 'SCREEN_SHARE_STATE', state }, 'screen_share', state);
    },
    dispose() {
      if (bc) {
        bc.close();
        bc = null;
      }
      if (sbChannel) {
        void sbChannel.unsubscribe();
        sbChannel = null;
      }
    },
  };
}
