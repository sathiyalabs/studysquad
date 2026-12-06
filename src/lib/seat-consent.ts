import type { AvatarGender } from '@/lib/types';

export const CONSENT_TIMEOUT_MS = 20_000;

export interface SeatConsentRequest {
  id: string;
  tableId: string;
  floorLabel: string;
  tableNumber: number;
  seatIndex: number;
  requesterId: string;
  requesterName: string;
  requesterGender: AvatarGender;
  createdAt: number;
  expiresAt: number;
}

export interface SeatConsentResponse {
  requestId: string;
  tableId: string;
  requesterId: string;
  responderId: string;
  responderName: string;
  decision: 'allow' | 'decline';
}

export function createConsentRequest(params: {
  tableId: string;
  floorLabel: string;
  tableNumber: number;
  seatIndex: number;
  requesterId: string;
  requesterName: string;
  requesterGender: AvatarGender;
  nowMs?: number;
}): SeatConsentRequest {
  const now = params.nowMs ?? Date.now();
  return {
    id: `consent-${now}-${Math.random().toString(36).slice(2, 7)}`,
    tableId: params.tableId,
    floorLabel: params.floorLabel,
    tableNumber: params.tableNumber,
    seatIndex: params.seatIndex,
    requesterId: params.requesterId,
    requesterName: params.requesterName,
    requesterGender: params.requesterGender,
    createdAt: now,
    expiresAt: now + CONSENT_TIMEOUT_MS,
  };
}

export function isConsentExpired(req: SeatConsentRequest, nowMs = Date.now()): boolean {
  return nowMs >= req.expiresAt;
}

export function resolveConsentDecision(params: {
  request: SeatConsentRequest;
  responderId: string;
  responderName: string;
  decision: 'allow' | 'decline';
  nowMs?: number;
}): { accepted: boolean; response: SeatConsentResponse; reason?: string } {
  const now = params.nowMs ?? Date.now();
  if (isConsentExpired(params.request, now)) {
    return {
      accepted: false,
      reason: 'Seat request timed out — try another open table on the minimap.',
      response: {
        requestId: params.request.id,
        tableId: params.request.tableId,
        requesterId: params.request.requesterId,
        responderId: params.responderId,
        responderName: params.responderName,
        decision: 'decline',
      },
    };
  }

  return {
    accepted: params.decision === 'allow',
    reason:
      params.decision === 'decline'
        ? 'Seat request wasn’t accepted — try another open table on the minimap.'
        : undefined,
    response: {
      requestId: params.request.id,
      tableId: params.request.tableId,
      requesterId: params.request.requesterId,
      responderId: params.responderId,
      responderName: params.responderName,
      decision: params.decision,
    },
  };
}
