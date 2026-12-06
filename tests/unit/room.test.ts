import { describe, expect, it } from 'vitest';
import {
  canJoinRoom,
  joinRoomSeat,
  leaveRoomSeat,
  toggleRoomLock,
} from '@/lib/room-logic';
import type { Room, RoomMember } from '@/lib/types';

function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    id: 'room-1',
    room_code: 'SEM1-9X4',
    host_id: 'u1',
    name: 'Test Library Table',
    is_locked: false,
    max_members: 4,
    active_timer_state: {
      mode: 'focus',
      durationSec: 1500,
      remainingSec: 1500,
      isRunning: false,
      startedAt: null,
      preset: '25/5',
    },
    shared_youtube_url: null,
    scratchpad_text: '',
    created_at: '2026-12-05T00:00:00Z',
    ...overrides,
  };
}

function makeMember(userId: string, seatNumber: 1 | 2 | 3 | 4, joinedAt: string): RoomMember {
  return {
    id: `rm-${userId}`,
    room_id: 'room-1',
    user_id: userId,
    seat_number: seatNumber,
    full_name: `Scholar ${userId}`,
    avatar_url: null,
    current_subject: 'Mathematics',
    current_chapter: 'Matrices',
    status: 'Studying',
    is_muted: false,
    joined_at: joinedAt,
  };
}

describe('4-Member Hard Cap, Auto-Lock & Locked Room Rejection', () => {
  it('allows up to 4 members and auto-locks on the 4th member', () => {
    let room = makeRoom();
    let members: RoomMember[] = [
      makeMember('u1', 1, '2026-12-05T00:00:00Z'),
      makeMember('u2', 2, '2026-12-05T00:01:00Z'),
      makeMember('u3', 3, '2026-12-05T00:02:00Z'),
    ];

    expect(room.is_locked).toBe(false);

    const fourthJoin = joinRoomSeat(room, members, {
      id: 'rm-u4',
      room_id: room.id,
      user_id: 'u4',
      full_name: 'Scholar u4',
      avatar_url: null,
      current_subject: 'Chemistry',
      current_chapter: 'Atomic Structure',
      status: 'Studying',
      is_muted: false,
    });

    expect(fourthJoin.ok).toBe(true);
    if (fourthJoin.ok) {
      room = fourthJoin.room;
      members = fourthJoin.members;
      expect(fourthJoin.seatNumber).toBe(4);
      expect(members).toHaveLength(4);
      expect(room.is_locked).toBe(true);
    }

    // 5th user is rejected
    const fifthJoin = joinRoomSeat(room, members, {
      id: 'rm-u5',
      room_id: room.id,
      user_id: 'u5',
      full_name: 'Scholar u5',
      avatar_url: null,
      current_subject: 'Chemistry',
      current_chapter: 'Polymers',
      status: 'Studying',
      is_muted: false,
    });
    expect(fifthJoin.ok).toBe(false);
    if (!fifthJoin.ok) {
      expect(fifthJoin.reason).toBe('LOCKED');
    }
  });

  it('rejects joining a manually locked room even when seats are open', () => {
    const room = makeRoom({ is_locked: true });
    const members = [makeMember('u1', 1, '2026-12-05T00:00:00Z')];

    const check = canJoinRoom(room, members, 'u2');
    expect(check.allowed).toBe(false);
    expect(check.reason).toBe('LOCKED');

    const res = joinRoomSeat(room, members, {
      id: 'rm-u2',
      room_id: room.id,
      user_id: 'u2',
      full_name: 'Scholar u2',
      avatar_url: null,
      current_subject: 'Math',
      current_chapter: 'Calculus',
      status: 'Studying',
      is_muted: false,
    });
    expect(res.ok).toBe(false);
  });

  it('transfers host to earliest remaining member when host leaves, and restricts lock toggle to host', () => {
    const room = makeRoom({ host_id: 'u1' });
    const members = [
      makeMember('u1', 1, '2026-12-05T00:00:00Z'),
      makeMember('u2', 2, '2026-12-05T00:01:00Z'),
      makeMember('u3', 3, '2026-12-05T00:02:00Z'),
    ];

    // Non-host cannot lock
    const unauthorized = toggleRoomLock(room, 'u2', true);
    expect(unauthorized.ok).toBe(false);

    // Host leaves -> u2 becomes host
    const afterLeave = leaveRoomSeat(room, members, 'u1');
    expect(afterLeave.room.host_id).toBe('u2');
    expect(afterLeave.members).toHaveLength(2);

    // New host u2 can lock
    const authorized = toggleRoomLock(afterLeave.room, 'u2', true);
    expect(authorized.ok).toBe(true);
    expect(authorized.room.is_locked).toBe(true);
  });
});
