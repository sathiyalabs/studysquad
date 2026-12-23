import type { Room, RoomMember, TimerState } from '@/lib/types';

export const MAX_ROOM_MEMBERS = 4;

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 3; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SEM1-${suffix}`;
}

export type JoinRoomResult =
  | { ok: true; seatNumber: 1 | 2 | 3 | 4; members: RoomMember[]; room: Room }
  | { ok: false; reason: 'LOCKED' | 'FULL' | 'ALREADY_JOINED' };

export function canJoinRoom(
  room: Room,
  members: RoomMember[],
  userId: string
): { allowed: boolean; reason?: 'LOCKED' | 'FULL' | 'ALREADY_JOINED' } {
  if (members.some((m) => m.user_id === userId)) {
    return { allowed: true, reason: 'ALREADY_JOINED' };
  }
  if (room.is_locked) {
    return { allowed: false, reason: 'LOCKED' };
  }
  if (members.length >= MAX_ROOM_MEMBERS) {
    return { allowed: false, reason: 'FULL' };
  }
  return { allowed: true };
}

export function findNextAvailableSeat(members: RoomMember[]): (1 | 2 | 3 | 4) | null {
  const taken = new Set(members.map((m) => m.seat_number));
  for (const seat of [1, 2, 3, 4] as const) {
    if (!taken.has(seat)) return seat;
  }
  return null;
}

export function joinRoomSeat(
  room: Room,
  members: RoomMember[],
  incoming: Omit<RoomMember, 'seat_number' | 'joined_at'>
): JoinRoomResult {
  const existing = members.find((m) => m.user_id === incoming.user_id);
  if (existing) {
    return { ok: true, seatNumber: existing.seat_number, members, room };
  }

  if (room.is_locked) {
    return { ok: false, reason: 'LOCKED' };
  }

  if (members.length >= MAX_ROOM_MEMBERS) {
    return { ok: false, reason: 'FULL' };
  }

  const seatNumber = findNextAvailableSeat(members);
  if (!seatNumber) {
    return { ok: false, reason: 'FULL' };
  }

  const newMember: RoomMember = {
    ...incoming,
    seat_number: seatNumber,
    joined_at: new Date().toISOString(),
  };

  const nextMembers = [...members, newMember];
  // Auto-lock the instant the 4th member takes the final seat
  const nextRoom: Room = {
    ...room,
    is_locked: nextMembers.length >= MAX_ROOM_MEMBERS ? true : room.is_locked,
  };

  return { ok: true, seatNumber, members: nextMembers, room: nextRoom };
}

export function leaveRoomSeat(
  room: Room,
  members: RoomMember[],
  userId: string
): { room: Room; members: RoomMember[] } {
  const nextMembers = members
    .filter((m) => m.user_id !== userId)
    .sort((a, b) => a.joined_at.localeCompare(b.joined_at));

  let nextHostId = room.host_id;
  if (room.host_id === userId && nextMembers.length > 0) {
    nextHostId = nextMembers[0].user_id;
  }

  return {
    room: {
      ...room,
      host_id: nextHostId,
    },
    members: nextMembers,
  };
}

export function toggleRoomLock(
  room: Room,
  actorUserId: string,
  nextLocked?: boolean
): { ok: boolean; room: Room } {
  if (room.host_id !== actorUserId) {
    return { ok: false, room };
  }
  return {
    ok: true,
    room: {
      ...room,
      is_locked: nextLocked !== undefined ? nextLocked : !room.is_locked,
    },
  };
}

export function kickRoomMember(
  room: Room,
  members: RoomMember[],
  actorUserId: string,
  targetUserId: string
): { ok: boolean; room: Room; members: RoomMember[] } {
  if (room.host_id !== actorUserId || actorUserId === targetUserId) {
    return { ok: false, room, members };
  }
  const { room: updatedRoom, members: updatedMembers } = leaveRoomSeat(
    room,
    members,
    targetUserId
  );
  return { ok: true, room: updatedRoom, members: updatedMembers };
}

export function computeRemainingSeconds(timer: TimerState, nowMs = Date.now()): number {
  if (!timer.isRunning || !timer.startedAt) {
    return Math.max(0, timer.remainingSec);
  }
  const elapsedSec = Math.floor((nowMs - new Date(timer.startedAt).getTime()) / 1000);
  return Math.max(0, timer.remainingSec - Math.max(0, elapsedSec));
}

export type FocusPreset = '25/5' | '50/10' | '90/15';

const FOCUS_PRESET_SECONDS: Record<FocusPreset, number> = {
  '25/5': 25 * 60,
  '50/10': 50 * 60,
  '90/15': 90 * 60,
};

/** A stopped focus timer at the full length of the preset. */
export function createFocusTimer(preset: FocusPreset): TimerState {
  const durationSec = FOCUS_PRESET_SECONDS[preset];
  return {
    mode: 'focus',
    durationSec,
    remainingSec: durationSec,
    isRunning: false,
    startedAt: null,
    preset,
  };
}

/**
 * Starts (or resumes) a timer by remembering when it started. The remaining time is
 * then worked out from the clock with computeRemainingSeconds, so it stays correct
 * even when the browser delays or skips setInterval ticks (background tabs, a busy
 * render loop).
 */
export function startTimer(timer: TimerState, nowMs = Date.now()): TimerState {
  if (timer.isRunning) return timer;
  return { ...timer, isRunning: true, startedAt: new Date(nowMs).toISOString() };
}

/** Pauses a running timer, freezing the time that was left at nowMs. */
export function pauseTimer(timer: TimerState, nowMs = Date.now()): TimerState {
  if (!timer.isRunning) return timer;
  return {
    ...timer,
    isRunning: false,
    startedAt: null,
    remainingSec: computeRemainingSeconds(timer, nowMs),
  };
}
