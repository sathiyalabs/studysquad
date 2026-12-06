import { getBookById, type EngineeringBookSpec } from '@/config/engineering-books';

/** Strict 10-minute inactivity auto-return window (600,000 ms) */
export const BOOK_INACTIVITY_RETURN_MS = 10 * 60 * 1000;

export interface BookLoanRecord {
  bookId: string;
  holderId: string;
  holderName: string;
  tableId: string | null;
  takenAt: number;
  lastInteractedAt: number;
  currentPage: number;
  bookmarks: number[];
  highlights: string[];
}

export interface AutoReturnEvent {
  book: EngineeringBookSpec;
  record: BookLoanRecord;
  message: string;
}

export function getBookTimeoutMs(): number {
  if (typeof window !== 'undefined') {
    const custom = (window as unknown as { __STUDYSQUAD_BOOK_TIMEOUT_MS?: number })
      .__STUDYSQUAD_BOOK_TIMEOUT_MS;
    if (typeof custom === 'number' && Number.isFinite(custom) && custom > 0) {
      return custom;
    }
  }
  return BOOK_INACTIVITY_RETURN_MS;
}

export function pickupBook(
  loans: Record<string, BookLoanRecord>,
  bookId: string,
  holderId: string,
  holderName: string,
  nowMs = Date.now()
): Record<string, BookLoanRecord> {
  if (loans[bookId] && loans[bookId].holderId !== holderId) {
    return loans;
  }
  return {
    ...loans,
    [bookId]: {
      bookId,
      holderId,
      holderName,
      tableId: loans[bookId]?.tableId ?? null,
      takenAt: loans[bookId]?.takenAt ?? nowMs,
      lastInteractedAt: nowMs,
      currentPage: loans[bookId]?.currentPage ?? 0,
      bookmarks: loans[bookId]?.bookmarks ?? [],
      highlights: loans[bookId]?.highlights ?? [],
    },
  };
}

export function placeBookOnDesk(
  loans: Record<string, BookLoanRecord>,
  bookId: string,
  tableId: string | null,
  nowMs = Date.now()
): Record<string, BookLoanRecord> {
  const rec = loans[bookId];
  if (!rec) return loans;
  return {
    ...loans,
    [bookId]: {
      ...rec,
      tableId,
      lastInteractedAt: nowMs,
    },
  };
}

export function interactBookPage(
  loans: Record<string, BookLoanRecord>,
  bookId: string,
  nextPage: number,
  nowMs = Date.now(),
  options?: { toggleBookmark?: boolean; addHighlight?: string }
): Record<string, BookLoanRecord> {
  const rec = loans[bookId];
  if (!rec) return loans;

  let bookmarks = rec.bookmarks;
  if (options?.toggleBookmark) {
    bookmarks = bookmarks.includes(nextPage)
      ? bookmarks.filter((p) => p !== nextPage)
      : [...bookmarks, nextPage];
  }

  let highlights = rec.highlights;
  if (options?.addHighlight && !highlights.includes(options.addHighlight)) {
    highlights = [...highlights, options.addHighlight];
  }

  return {
    ...loans,
    [bookId]: {
      ...rec,
      currentPage: Math.max(0, nextPage),
      bookmarks,
      highlights,
      lastInteractedAt: nowMs,
    },
  };
}

export function returnBookToShelf(
  loans: Record<string, BookLoanRecord>,
  bookId: string
): Record<string, BookLoanRecord> {
  if (!loans[bookId]) return loans;
  const next = { ...loans };
  delete next[bookId];
  return next;
}

/**
 * Checks all currently checked-out/taken books and automatically returns any book left
 * untouched for >= timeoutMs (default 10 minutes) back to its exact original shelf slot.
 */
export function collectExpiredInactivityLoans(
  loans: Record<string, BookLoanRecord>,
  nowMs = Date.now(),
  timeoutMs = BOOK_INACTIVITY_RETURN_MS
): {
  nextLoans: Record<string, BookLoanRecord>;
  returned: AutoReturnEvent[];
} {
  const nextLoans: Record<string, BookLoanRecord> = {};
  const returned: AutoReturnEvent[] = [];

  for (const [bookId, rec] of Object.entries(loans)) {
    const idleMs = nowMs - rec.lastInteractedAt;
    if (idleMs >= timeoutMs) {
      const book = getBookById(bookId);
      if (book) {
        returned.push({
          book,
          record: rec,
          message: `Returned '${book.title}' to Shelf ${book.shelfId} (Slot ${book.slotIndex + 1}) after 10 min of inactivity`,
        });
      }
    } else {
      nextLoans[bookId] = rec;
    }
  }

  return { nextLoans, returned };
}
