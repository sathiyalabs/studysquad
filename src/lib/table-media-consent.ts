export const MEDIA_CONSENT_TIMEOUT_MS = 25 * 1000;

export type MediaConsentDecision = 'allow' | 'reject';
export type MediaConsentStatus = 'pending' | 'approved' | 'rejected' | 'expired';

export interface TableMediaConsentRequest {
  id: string;
  tableId: string;
  requesterId: string;
  requesterName: string;
  youtubeUrl: string;
  videoTitle: string;
  requiredVoterIds: string[];
  approvedVoterIds: string[];
  rejectedBy: { userId: string; userName: string } | null;
  status: MediaConsentStatus;
  createdAt: number;
  expiresAt: number;
}

export interface TableMediaVote {
  requestId: string;
  tableId: string;
  voterId: string;
  voterName: string;
  decision: MediaConsentDecision;
}

export function createTableMediaRequest(params: {
  tableId: string;
  requesterId: string;
  requesterName: string;
  youtubeUrl: string;
  videoTitle: string;
  otherSeatedIds: string[];
  nowMs?: number;
}): TableMediaConsentRequest {
  const now = params.nowMs ?? Date.now();
  const others = Array.from(new Set(params.otherSeatedIds.filter((id) => id !== params.requesterId)));

  return {
    id: `ytc-${now}-${Math.random().toString(36).slice(2, 7)}`,
    tableId: params.tableId,
    requesterId: params.requesterId,
    requesterName: params.requesterName,
    youtubeUrl: params.youtubeUrl,
    videoTitle: params.videoTitle,
    requiredVoterIds: others,
    approvedVoterIds: [],
    rejectedBy: null,
    // Solo table study auto-approves immediately; otherwise requires 100% unanimous approval
    status: others.length === 0 ? 'approved' : 'pending',
    createdAt: now,
    expiresAt: now + MEDIA_CONSENT_TIMEOUT_MS,
  };
}

/**
 * Enforces strict single-veto unanimous table consent:
 * even ONE Reject immediately cancels YouTube streaming for the entire table.
 */
export function applyTableMediaVote(
  request: TableMediaConsentRequest,
  vote: TableMediaVote,
  nowMs = Date.now()
): TableMediaConsentRequest {
  if (request.status !== 'pending') return request;
  if (nowMs > request.expiresAt) {
    return { ...request, status: 'expired' };
  }
  if (vote.requestId !== request.id) return request;

  if (vote.decision === 'reject') {
    return {
      ...request,
      status: 'rejected',
      rejectedBy: { userId: vote.voterId, userName: vote.voterName },
    };
  }

  const approvedSet = new Set(request.approvedVoterIds);
  if (request.requiredVoterIds.includes(vote.voterId)) {
    approvedSet.add(vote.voterId);
  }
  const approvedVoterIds = Array.from(approvedSet);
  const allApproved = request.requiredVoterIds.every((id) => approvedSet.has(id));

  return {
    ...request,
    approvedVoterIds,
    status: allApproved ? 'approved' : 'pending',
  };
}

export function isTableMediaExpired(
  request: TableMediaConsentRequest,
  nowMs = Date.now()
): boolean {
  return request.status === 'pending' && nowMs > request.expiresAt;
}
