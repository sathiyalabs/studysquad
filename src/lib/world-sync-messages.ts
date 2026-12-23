import { z } from 'zod';
import type { BookLoanRecord } from '@/lib/library-books';
import type { SeatConsentRequest, SeatConsentResponse } from '@/lib/seat-consent';
import type {
  TableMediaConsentRequest,
  TableMediaVote,
} from '@/lib/table-media-consent';
import type { AvatarConfig, WorldPlayerState } from '@/lib/types';
import type { TableScreenShareStatus } from '@/lib/world-sync';

/**
 * Runtime checks for messages that arrive over BroadcastChannel or Supabase
 * Realtime. TypeScript types vanish at runtime, and anyone holding the public
 * Supabase key (or an old cached tab) can broadcast any JSON on a room's
 * channel, so every incoming payload is checked here before the 3D world or
 * the table UI touches it. Invalid messages are dropped.
 */

const MAX_ID = 200;
const MAX_TEXT = 300;
const MAX_URL = 2048;

const idString = z.string().min(1).max(MAX_ID);
const text = z.string().max(MAX_TEXT);
const optionalText = text.optional();
// z.number() in zod 4 already rejects NaN and ±Infinity.
const finite = z.number();
const avatarGender = z.enum(['male', 'female']);

// Style ids are looked up with fallbacks (an unknown id renders the default),
// so any short string is safe. Unknown keys are kept for newer wardrobe fields.
const avatarSchema = z.looseObject({
  gender: avatarGender,
  outfitColor: optionalText,
  hairColor: optionalText,
  skinTone: optionalText,
  accessory: optionalText,
  outfitId: optionalText,
  perfumeId: optionalText,
  hairStyleId: optionalText,
  hairColorHex: optionalText,
  shirtStyleId: optionalText,
  shirtColorHex: optionalText,
  blazerStyleId: optionalText,
  blazerColorHex: optionalText,
  pantsStyleId: optionalText,
  pantsColorHex: optionalText,
  shoesStyleId: optionalText,
  shoesColorHex: optionalText,
  fabricWeave: optionalText,
}) as unknown as z.ZodType<AvatarConfig>;

const worldPlayerSchema: z.ZodType<WorldPlayerState> = z.object({
  id: idString,
  name: text,
  gmail: text,
  avatar: avatarSchema,
  x: finite,
  y: finite.optional(),
  z: finite,
  floor: z.number().int().optional(),
  rotationY: finite,
  state: z.enum(['idle', 'walk', 'jog', 'climb', 'seated']),
  emote: z.enum(['none', 'wave', 'thumbs', 'stretch', 'focus']).optional(),
  tableId: idString.nullable(),
  seatIndex: z.number().int().nullable(),
  isSpeaking: z.boolean(),
  subjectFocus: optionalText,
  updatedAt: finite,
});

const seatConsentRequestSchema: z.ZodType<SeatConsentRequest> = z.object({
  id: idString,
  tableId: idString,
  floorLabel: text,
  tableNumber: finite,
  seatIndex: z.number().int(),
  requesterId: idString,
  requesterName: text,
  requesterGender: avatarGender,
  createdAt: finite,
  expiresAt: finite,
});

const seatConsentResponseSchema: z.ZodType<SeatConsentResponse> = z.object({
  requestId: idString,
  tableId: idString,
  requesterId: idString,
  responderId: idString,
  responderName: text,
  decision: z.enum(['allow', 'decline']),
});

const bookLoanSchema: z.ZodType<BookLoanRecord> = z.object({
  bookId: idString,
  holderId: idString,
  holderName: text,
  tableId: idString.nullable(),
  takenAt: finite,
  lastInteractedAt: finite,
  currentPage: finite,
  bookmarks: z.array(finite).max(1000),
  highlights: z.array(z.string()).max(1000),
});

const bookLoansSchema = z.record(idString, bookLoanSchema);

const mediaRequestSchema: z.ZodType<TableMediaConsentRequest> = z.object({
  id: idString,
  tableId: idString,
  requesterId: idString,
  requesterName: text,
  youtubeUrl: z.string().max(MAX_URL),
  videoTitle: text,
  requiredVoterIds: z.array(idString).max(64),
  approvedVoterIds: z.array(idString).max(64),
  rejectedBy: z.object({ userId: idString, userName: text }).nullable(),
  status: z.enum(['pending', 'approved', 'rejected', 'expired']),
  createdAt: finite,
  expiresAt: finite,
});

const mediaVoteSchema: z.ZodType<TableMediaVote> = z.object({
  requestId: idString,
  tableId: idString,
  voterId: idString,
  voterName: text,
  decision: z.enum(['allow', 'reject']),
});

const mediaStateSchema = z.object({
  tableId: idString,
  youtubeUrl: z.string().max(MAX_URL).nullable(),
});

const screenShareSchema: z.ZodType<TableScreenShareStatus> = z.object({
  tableId: idString,
  sharerId: idString,
  sharerName: text,
  active: z.boolean(),
  title: optionalText,
});

function parseOrNull<T>(schema: z.ZodType<T>, raw: unknown): T | null {
  const result = schema.safeParse(raw);
  return result.success ? result.data : null;
}

export const parseWorldPlayerState = (raw: unknown) => parseOrNull(worldPlayerSchema, raw);
export const parsePlayerLeaveId = (raw: unknown) => parseOrNull(idString, raw);
export const parseSeatConsentRequest = (raw: unknown) =>
  parseOrNull(seatConsentRequestSchema, raw);
export const parseSeatConsentResponse = (raw: unknown) =>
  parseOrNull(seatConsentResponseSchema, raw);
export const parseBookLoans = (raw: unknown) => parseOrNull(bookLoansSchema, raw);
export const parseMediaRequest = (raw: unknown) => parseOrNull(mediaRequestSchema, raw);
export const parseMediaVote = (raw: unknown) => parseOrNull(mediaVoteSchema, raw);
export const parseMediaState = (raw: unknown) => parseOrNull(mediaStateSchema, raw);
export const parseScreenShareState = (raw: unknown) => parseOrNull(screenShareSchema, raw);
