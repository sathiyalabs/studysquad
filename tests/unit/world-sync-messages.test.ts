import { describe, expect, it } from 'vitest';
import {
  parseBookLoans,
  parseMediaState,
  parseMediaVote,
  parsePlayerLeaveId,
  parseSeatConsentRequest,
  parseWorldPlayerState,
} from '@/lib/world-sync-messages';
import { DEFAULT_AVATAR_CONFIG } from '@/lib/demo-store';
import type { WorldPlayerState } from '@/lib/types';

function validPlayer(): WorldPlayerState {
  return {
    id: 'scholar-1',
    name: 'Asha',
    gmail: 'asha@example.com',
    avatar: { ...DEFAULT_AVATAR_CONFIG },
    x: 1.5,
    y: 0,
    z: -3.25,
    floor: 1,
    rotationY: 0.4,
    state: 'walk',
    emote: 'none',
    tableId: null,
    seatIndex: null,
    isSpeaking: false,
    subjectFocus: 'Maths',
    updatedAt: 1_766_000_000_000,
  };
}

describe('parseWorldPlayerState', () => {
  it('accepts the payload a real client publishes', () => {
    expect(parseWorldPlayerState(validPlayer())).toEqual(validPlayer());
  });

  it('keeps wardrobe fields it does not know about yet', () => {
    const player = { ...validPlayer(), avatar: { ...DEFAULT_AVATAR_CONFIG, capId: 'beret' } };
    expect(parseWorldPlayerState(player)?.avatar).toMatchObject({ capId: 'beret' });
  });

  it('rejects a player without an avatar (this used to crash the render loop)', () => {
    const noAvatar: Partial<WorldPlayerState> = validPlayer();
    delete noAvatar.avatar;
    expect(parseWorldPlayerState(noAvatar)).toBeNull();
    expect(parseWorldPlayerState({ ...validPlayer(), avatar: null })).toBeNull();
  });

  it.each([
    ['NaN x', { x: Number.NaN }],
    ['Infinity z', { z: Number.POSITIVE_INFINITY }],
    ['string rotation', { rotationY: '0.4' }],
    ['unknown animation state', { state: 'fly' }],
    ['empty id', { id: '' }],
    ['non-boolean isSpeaking', { isSpeaking: 'yes' }],
  ])('rejects %s', (_label, patch) => {
    expect(parseWorldPlayerState({ ...validPlayer(), ...patch })).toBeNull();
  });

  it('rejects things that are not objects at all', () => {
    for (const raw of [null, undefined, 42, 'player', []]) {
      expect(parseWorldPlayerState(raw)).toBeNull();
    }
  });
});

describe('other world sync messages', () => {
  it('only accepts a non-empty string as a leaving player id', () => {
    expect(parsePlayerLeaveId('scholar-1')).toBe('scholar-1');
    expect(parsePlayerLeaveId('')).toBeNull();
    expect(parsePlayerLeaveId({ id: 'scholar-1' })).toBeNull();
  });

  it('checks the media state url type', () => {
    expect(parseMediaState({ tableId: 't-1', youtubeUrl: null })).toEqual({
      tableId: 't-1',
      youtubeUrl: null,
    });
    expect(parseMediaState({ tableId: 't-1', youtubeUrl: { src: 'x' } })).toBeNull();
  });

  it('only accepts allow or reject votes', () => {
    const vote = { requestId: 'r', tableId: 't', voterId: 'v', voterName: 'V', decision: 'allow' };
    expect(parseMediaVote(vote)).toEqual(vote);
    expect(parseMediaVote({ ...vote, decision: 'maybe' })).toBeNull();
  });

  it('rejects a seat request with an unknown gender', () => {
    const req = {
      id: 'consent-1',
      tableId: 't-1',
      floorLabel: 'Ground',
      tableNumber: 3,
      seatIndex: 1,
      requesterId: 'scholar-2',
      requesterName: 'Ravi',
      requesterGender: 'male',
      createdAt: 1,
      expiresAt: 2,
    };
    expect(parseSeatConsentRequest(req)).toEqual(req);
    expect(parseSeatConsentRequest({ ...req, requesterGender: 'robot' })).toBeNull();
  });

  it('rejects a book loan map if any record is malformed', () => {
    const loan = {
      bookId: 'b-1',
      holderId: 'scholar-1',
      holderName: 'Asha',
      tableId: null,
      takenAt: 1,
      lastInteractedAt: 2,
      currentPage: 4,
      bookmarks: [2, 4],
      highlights: ['Ohm’s law'],
    };
    expect(parseBookLoans({ 'b-1': loan })).toEqual({ 'b-1': loan });
    expect(parseBookLoans({ 'b-1': loan, 'b-2': { ...loan, bookmarks: 'all' } })).toBeNull();
  });
});
