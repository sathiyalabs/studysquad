import { isSupabaseConfigured } from '@/lib/env';
import type { BookLoanRecord } from '@/lib/library-books';
import type { SeatConsentRequest, SeatConsentResponse } from '@/lib/seat-consent';
import { createClient } from '@/lib/supabase/client';
import type {
  TableMediaConsentRequest,
  TableMediaVote,
} from '@/lib/table-media-consent';
import type { WorldPlayerState } from '@/lib/types';
import {
  parseBookLoans,
  parseMediaRequest,
  parseMediaState,
  parseMediaVote,
  parsePlayerLeaveId,
  parseScreenShareState,
  parseSeatConsentRequest,
  parseSeatConsentResponse,
  parseWorldPlayerState,
} from '@/lib/world-sync-messages';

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

  // Every incoming payload is untrusted: drop anything that fails its schema
  // instead of letting it reach the render loop or the table UI.
  const receive = {
    player(raw: unknown) {
      const player = parseWorldPlayerState(raw);
      if (player) callbacks.onPlayerUpdate(player);
    },
    leave(raw: unknown) {
      const playerId = parsePlayerLeaveId(raw);
      if (playerId) callbacks.onPlayerLeave(playerId);
    },
    consentRequest(raw: unknown) {
      const req = parseSeatConsentRequest(raw);
      if (req) callbacks.onConsentRequest?.(req);
    },
    consentResponse(raw: unknown) {
      const res = parseSeatConsentResponse(raw);
      if (res) callbacks.onConsentResponse?.(res);
    },
    bookLoans(raw: unknown) {
      const loans = parseBookLoans(raw);
      if (loans) callbacks.onBookLoansSync?.(loans);
    },
    mediaRequest(raw: unknown) {
      const req = parseMediaRequest(raw);
      if (req) callbacks.onMediaRequest?.(req);
    },
    mediaVote(raw: unknown) {
      const vote = parseMediaVote(raw);
      if (vote) callbacks.onMediaVote?.(vote);
    },
    mediaState(raw: unknown) {
      const state = parseMediaState(raw);
      if (state) callbacks.onMediaState?.(state);
    },
    screenShare(raw: unknown) {
      const state = parseScreenShareState(raw);
      if (state) callbacks.onScreenShareState?.(state);
    },
  };

  if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
    bc = new BroadcastChannel(channelName);
    bc.onmessage = (ev) => {
      const msg: unknown = ev.data;
      if (!msg || typeof msg !== 'object') return;
      const m = msg as Record<string, unknown>;
      if (m.type === 'PLAYER_STATE') receive.player(m.player);
      else if (m.type === 'PLAYER_LEAVE') receive.leave(m.playerId);
      else if (m.type === 'CONSENT_REQ') receive.consentRequest(m.request);
      else if (m.type === 'CONSENT_RES') receive.consentResponse(m.response);
      else if (m.type === 'BOOK_LOANS_SYNC') receive.bookLoans(m.loans);
      else if (m.type === 'MEDIA_CONSENT_REQ') receive.mediaRequest(m.request);
      else if (m.type === 'MEDIA_CONSENT_VOTE') receive.mediaVote(m.vote);
      else if (m.type === 'MEDIA_STATE') receive.mediaState(m.state);
      else if (m.type === 'SCREEN_SHARE_STATE') receive.screenShare(m.state);
    };
  }

  let sbChannel: ReturnType<ReturnType<typeof createClient>['channel']> | null = null;
  if (typeof window !== 'undefined' && isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      sbChannel = supabase.channel(`world:${roomCode}`);
      sbChannel
        .on('broadcast', { event: 'player_state' }, ({ payload }) => receive.player(payload))
        .on('broadcast', { event: 'player_leave' }, ({ payload }) =>
          receive.leave(payload?.playerId)
        )
        .on('broadcast', { event: 'consent_req' }, ({ payload }) =>
          receive.consentRequest(payload)
        )
        .on('broadcast', { event: 'consent_res' }, ({ payload }) =>
          receive.consentResponse(payload)
        )
        .on('broadcast', { event: 'book_loans' }, ({ payload }) =>
          receive.bookLoans(payload?.loans)
        )
        .on('broadcast', { event: 'media_req' }, ({ payload }) => receive.mediaRequest(payload))
        .on('broadcast', { event: 'media_vote' }, ({ payload }) => receive.mediaVote(payload))
        .on('broadcast', { event: 'media_state' }, ({ payload }) => receive.mediaState(payload))
        .on('broadcast', { event: 'screen_share' }, ({ payload }) => receive.screenShare(payload))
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
