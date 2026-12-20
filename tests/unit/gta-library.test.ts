import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearOtpStoreForTests,
  checkEmailRateLimit,
  checkIpRateLimit,
  createOtpChallengeToken,
  issueCampusOtp,
  isValidCampusEmail,
  OTP_TTL_MS,
  signCampusSessionToken,
  verifyCampusOtp,
  verifyCampusSessionToken,
} from '@/lib/campus-otp';
import {
  ACTIVE_2026_TABLE_CODES,
  ALL_LIBRARY_SEATS,
  ALL_LIBRARY_TABLES,
  canGenderSitAtTable,
  computeCameraRelativeMove,
  computeSeatFacingYaw,
  findNearestLibraryDoor,
  FLOOR_HEIGHT,
  FLOOR_SPECS,
  getFloorFromY,
  getStaircaseCenterX,
  LIBRARY_DOORS,
  LIBRARY_STAIRCASES,
  findNearestLibrarySeat,
  resolveGrandLibraryMovement,
  sampleLibraryElevation,
} from '@/lib/three/library-architecture';
import { createSculptedChairGeo } from '@/lib/three/sculpted-architecture';
import {
  clampGroundedWorldY,
  computeShoeSoleOffsetY,
} from '@/lib/three/humanoid-loader';
import {
  CONSENT_TIMEOUT_MS,
  createConsentRequest,
  resolveConsentDecision,
} from '@/lib/seat-consent';
import {
  BLAZER_STYLE_OPTIONS,
  FABRIC_WEAVE_OPTIONS,
  getAvatarAppearanceKey,
  HAIR_STYLE_OPTIONS,
  isModularAvatarCompulsoryDecent,
  isOutfitCompulsoryDecent,
  LUXURY_OUTFITS,
  LUXURY_PERFUMES,
  PANTS_STYLE_OPTIONS,
  SHIRT_STYLE_OPTIONS,
  SHOES_STYLE_OPTIONS,
} from '@/config/wardrobe.config';
import { ENGINEERING_BOOKS } from '@/config/engineering-books';
import { getResourceById } from '@/config/library-catalog';
import {
  CAMPUS_CAFE_TABLES,
  CAMPUS_LANDMARKS,
  CAMPUS_PARK_BENCHES,
  collidesOutdoors,
  detectCampusLandmark,
  findNearestCampusSeat,
} from '@/lib/three/campus-world';
import {
  buildCampusVehicleFleet,
  resolveVehiclePosition,
  stepVehiclePhysics,
} from '@/lib/three/campus-vehicles';
import {
  BOOK_INACTIVITY_RETURN_MS,
  collectExpiredInactivityLoans,
  interactBookPage,
  pickupBook,
  placeBookOnDesk,
} from '@/lib/library-books';
import {
  computePageJaccardSimilarity,
  getBookChapterToc,
  getVirtualBookPage,
  getVirtualBookSpread,
} from '@/lib/real-book-engine';
import {
  applyTableMediaVote,
  createTableMediaRequest,
} from '@/lib/table-media-consent';

describe('Gmail OTP, 8-Floor Gender Zoning & Seat Consent', () => {
  beforeEach(() => {
    clearOtpStoreForTests();
  });

  it('accepts normal email addresses from any provider or college and rejects malformed ones', () => {
    expect(isValidCampusEmail('alex.chen@gmail.com')).toBe(true);
    expect(isValidCampusEmail('  Alex.Chen+study@GMAIL.COM  ')).toBe(true);
    expect(isValidCampusEmail('scholar@ox.ac.uk')).toBe(true);
    expect(isValidCampusEmail('ab1234@srmist.edu.in')).toBe(true);
    expect(isValidCampusEmail('student@outlook.com')).toBe(true);
    expect(isValidCampusEmail('bad-email')).toBe(false);
    expect(isValidCampusEmail('missing@tld')).toBe(false);
    expect(isValidCampusEmail('spaces in@gmail.com')).toBe(false);
    expect(isValidCampusEmail(`${'a'.repeat(65)}@gmail.com`)).toBe(false);
  });

  it('applies separate sliding-window limits by IP and email', () => {
    const now = Date.now();
    for (let request = 0; request < 5; request++) {
      expect(checkEmailRateLimit('alex@gmail.com', 'send', now + request).allowed).toBe(true);
    }
    expect(checkEmailRateLimit('alex@gmail.com', 'send', now + 5).allowed).toBe(false);
    expect(checkEmailRateLimit('other@gmail.com', 'send', now + 5).allowed).toBe(true);

    for (let request = 0; request < 10; request++) {
      expect(checkIpRateLimit('192.0.2.1', now + request).allowed).toBe(true);
    }
    expect(checkIpRateLimit('192.0.2.1', now + 10).allowed).toBe(false);
  });

  it('issues, verifies, and expires 6-digit OTPs and signs session tokens', async () => {
    const t0 = Date.now() - 12_000;
    const issued = await issueCampusOtp({
      email: 'alex.chen@gmail.com',
      name: 'Aarav Sharma',
      gender: 'male',
      nowMs: t0,
    });
    expect(issued.ok).toBe(true);
    if (!issued.ok) return;

    // Cooldown enforced within 30s
    const resendTooFast = await issueCampusOtp({
      email: 'alex.chen@gmail.com',
      name: 'Aarav Sharma',
      gender: 'male',
      nowMs: t0 + 5_000,
    });
    expect(resendTooFast.ok).toBe(false);

    // Wrong OTP fails cleanly
    const bad = await verifyCampusOtp({
      email: 'alex.chen@gmail.com',
      otp: '000000',
      nowMs: t0 + 10_000,
    });
    expect(bad.ok).toBe(false);

    // Correct OTP succeeds & produces valid signed token
    const good = await verifyCampusOtp({
      email: 'alex.chen@gmail.com',
      otp: issued.otp,
      nowMs: t0 + 12_000,
    });
    expect(good.ok).toBe(true);
    if (!good.ok) return;

    const token = await signCampusSessionToken(good.session);
    const parsed = await verifyCampusSessionToken(token);
    expect(parsed?.email).toBe('alex.chen@gmail.com');
    expect(parsed?.gender).toBe('male');

    // Expired OTP rejected
    const issued2 = await issueCampusOtp({
      email: 'meera.study@gmail.com',
      name: 'Meera',
      gender: 'female',
      nowMs: t0,
    });
    expect(issued2.ok).toBe(true);
    if (!issued2.ok) return;
    const expired = await verifyCampusOtp({
      email: 'meera.study@gmail.com',
      otp: issued2.otp,
      nowMs: t0 + OTP_TTL_MS + 1,
    });
    expect(expired.ok).toBe(false);
  });

  it('enforces 6-table-per-floor gender zoning across all 8 levels (48 tables)', () => {
    expect(FLOOR_SPECS.map((floor) => floor.label)).toEqual([
      'G', '1F', '2F', '3F', '4F', '5F', '6F', '7F',
    ]);
    expect(ALL_LIBRARY_TABLES).toHaveLength(48);
    for (let floor = 0; floor <= 7; floor++) {
      const floorTables = ALL_LIBRARY_TABLES.filter((t) => t.floor === floor);
      expect(floorTables).toHaveLength(6);
      expect(floorTables[0].zone).toBe('coed');
      expect(floorTables[1].zone).toBe('women');
      expect(floorTables[2].zone).toBe('women');
      expect(floorTables[3].zone).toBe('men');
      expect(floorTables[4].zone).toBe('men');
      expect(floorTables[5].zone).toBe('men');
    }

    expect(canGenderSitAtTable('male', 'coed').allowed).toBe(true);
    expect(canGenderSitAtTable('female', 'coed').allowed).toBe(true);
    expect(canGenderSitAtTable('male', 'women').allowed).toBe(false);
    expect(canGenderSitAtTable('female', 'women').allowed).toBe(true);
    expect(canGenderSitAtTable('female', 'men').allowed).toBe(false);
    expect(canGenderSitAtTable('male', 'men').allowed).toBe(true);
  });

  it('lets a nearby scholar join an occupied table when the nearest chair is taken', () => {
    const occupiedSeat = ALL_LIBRARY_SEATS.find(
      (seat) => seat.floor === 1 && seat.tableNumber === 1 && seat.seatIndex === 1
    );
    expect(occupiedSeat).toBeDefined();
    if (!occupiedSeat) return;

    const nearbyOccupiedSeat = findNearestLibrarySeat(
      -4.2,
      FLOOR_HEIGHT,
      -4.8,
      new Set([`${occupiedSeat.tableId}:${occupiedSeat.seatIndex}`])
    );
    expect(nearbyOccupiedSeat?.tableNumber).toBe(1);
    expect(nearbyOccupiedSeat?.seatIndex).not.toBe(occupiedSeat.seatIndex);

    const samePositionOnEmptyFloor = findNearestLibrarySeat(-4.2, FLOOR_HEIGHT, -4.8, new Set());
    expect(samePositionOnEmptyFloor?.tableNumber).toBe(1);
    expect(samePositionOnEmptyFloor?.seatIndex).toBe(occupiedSeat.seatIndex);
  });

  it('interpolates continuous staircase elevation from G (0m) to 1F (4.4m)', () => {
    const mid = sampleLibraryElevation(-10.0, 0.0, 2.0);
    expect(mid.onStairs).toBe(true);
    expect(mid.y).toBeCloseTo(FLOOR_HEIGHT / 2, 2);

    const top = sampleLibraryElevation(-10.4, -4.2, FLOOR_HEIGHT - 0.5);
    expect(top.onStairs).toBe(true);
    expect(top.y).toBeCloseTo(FLOOR_HEIGHT, 2);

    const upperStair = LIBRARY_STAIRCASES[6];
    expect(upperStair?.toFloor).toBe(7);
    expect(getFloorFromY(FLOOR_HEIGHT * 7)).toBe(7);
    const upperMid = sampleLibraryElevation(-10.0, 0.0, FLOOR_HEIGHT * 6 + 2.0);
    expect(upperMid.onStairs).toBe(true);
    expect(upperMid.y).toBeCloseTo(FLOOR_HEIGHT * 6.5, 2);
  });

  it('handles seat consent allow, decline, and 20s timeout cleanly', () => {
    const t0 = 1_700_000_000_000;
    const req = createConsentRequest({
      tableId: 'f0-t1',
      floorLabel: 'G',
      tableNumber: 1,
      seatIndex: 1,
      requesterId: 'u2',
      requesterName: 'Rohan',
      requesterGender: 'male',
      nowMs: t0,
    });

    const allowed = resolveConsentDecision({
      request: req,
      responderId: 'u1',
      responderName: 'Meera',
      decision: 'allow',
      nowMs: t0 + 3000,
    });
    expect(allowed.accepted).toBe(true);

    const declined = resolveConsentDecision({
      request: req,
      responderId: 'u1',
      responderName: 'Meera',
      decision: 'decline',
      nowMs: t0 + 3000,
    });
    expect(declined.accepted).toBe(false);

    const timedOut = resolveConsentDecision({
      request: req,
      responderId: 'u1',
      responderName: 'Meera',
      decision: 'allow',
      nowMs: t0 + CONSENT_TIMEOUT_MS + 10,
    });
    expect(timedOut.accepted).toBe(false);
  });

  it('enforces strict compulsory decency across all 10 luxury outfits and 10 luxury perfumes', () => {
    expect(LUXURY_OUTFITS).toHaveLength(10);
    expect(LUXURY_PERFUMES).toHaveLength(10);

    for (const outfit of LUXURY_OUTFITS) {
      expect(isOutfitCompulsoryDecent(outfit)).toBe(true);
      expect(outfit.hasFullTop).toBe(true);
      expect(outfit.hasFullBottom).toBe(true);
      expect(outfit.hasFootwear).toBe(true);
      expect(outfit.coverage).toBe('modest-campus');
    }

    expect(
      isOutfitCompulsoryDecent({
        ...LUXURY_OUTFITS[0],
        title: 'Shirtless Summer Look',
      })
    ).toBe(false);

    for (const scent of LUXURY_PERFUMES) {
      expect(scent.brand.length).toBeGreaterThan(1);
      expect(scent.notes.length).toBeGreaterThan(4);
      expect(scent.shimmerHex.startsWith('#')).toBe(true);
    }
  });

  it('detects Ground Floor grand entrance and floor stairwell door proximity accurately', () => {
    expect(LIBRARY_DOORS.length).toBeGreaterThanOrEqual(5);
    const entrance = findNearestLibraryDoor(0, 0, 9.2);
    expect(entrance?.id).toBe('door-entrance');
    expect(entrance?.plaqueTitle).toBe('GROUND FLOOR');

    const floor1Door = findNearestLibraryDoor(-10.4, FLOOR_HEIGHT, -4.0);
    expect(floor1Door?.plaqueTitle).toBe('FLOOR 01');

    const farAway = findNearestLibraryDoor(0, 0, 0);
    expect(farAway).toBeNull();
  });

  it('grounds character shoe soles at y = 0.0 and clamps world y to floor/stair surface', () => {
    expect(computeShoeSoleOffsetY(-0.38)).toBeCloseTo(0.38, 4);
    expect(computeShoeSoleOffsetY(0.12)).toBeCloseTo(-0.12, 4);
    expect(clampGroundedWorldY(0, -0.5)).toBe(0);
    expect(clampGroundedWorldY(FLOOR_HEIGHT, FLOOR_HEIGHT - 0.8)).toBe(FLOOR_HEIGHT);
    expect(clampGroundedWorldY(0, 2.3)).toBe(2.3);
  });

  it('computes strictly camera-relative horizontal WASD vectors across orbit angles', () => {
    // Camera facing North (-Z): W moves -Z, D moves +X
    const northW = computeCameraRelativeMove(0, -1, 1, 0);
    expect(northW.moveX).toBeCloseTo(0, 4);
    expect(northW.moveZ).toBeCloseTo(-1, 4);
    const northD = computeCameraRelativeMove(0, -1, 0, 1);
    expect(northD.moveX).toBeCloseTo(1, 4);
    expect(northD.moveZ).toBeCloseTo(0, 4);

    // Camera orbited 90 deg East (+X): W moves +X, A moves -Z
    const eastW = computeCameraRelativeMove(1, 0, 1, 0);
    expect(eastW.moveX).toBeCloseTo(1, 4);
    expect(eastW.moveZ).toBeCloseTo(0, 4);
    const eastA = computeCameraRelativeMove(1, 0, 0, -1);
    expect(eastA.moveX).toBeCloseTo(0, 4);
    expect(eastA.moveZ).toBeCloseTo(-1, 4);
  });

  it('blocks closed doors solidly and allows passage once opened, with left/right stair anti-fall bounds', () => {
    const closedDoors = new Set(['door-g-stairs']);
    // Try walking straight through closed stairwell door at (-10.4, z=4.45) from z=5.1
    const blocked = resolveGrandLibraryMovement(-10.4, 0, 5.1, 0, -1.0, 0.34, closedDoors);
    expect(blocked.z).toBeGreaterThanOrEqual(4.95);

    // Open door: passage succeeds cleanly onto staircase
    const opened = resolveGrandLibraryMovement(-10.4, 0, 5.1, 0, -1.2, 0.34, new Set());
    expect(opened.z).toBeLessThan(4.4);

    // Anti-fall railing collision prevents walking off left/right side while climbing mid-staircase
    const stair = LIBRARY_STAIRCASES[0];
    const cx = getStaircaseCenterX(stair, 0);
    const clampedRight = resolveGrandLibraryMovement(cx + 0.7, 2.2, 0, 1.0, 0, 0.34, new Set());
    expect(clampedRight.x).toBeLessThanOrEqual(cx + stair.halfWidth);
  });

  it('displays only active 2026 theory and 26LCA language codes on tables with matte cloth PBR', () => {
    for (const tb of ALL_LIBRARY_TABLES) {
      expect(tb.subjectCode).not.toBe('26MEE1001L');
      expect((ACTIVE_2026_TABLE_CODES as readonly string[]).includes(tb.subjectCode)).toBe(true);
    }
    for (const outfit of LUXURY_OUTFITS) {
      expect(outfit.roughness).toBeGreaterThanOrEqual(0.8);
      expect(outfit.roughness).toBeLessThanOrEqual(0.93);
      expect(outfit.metalness).toBeLessThanOrEqual(0.04);
    }
  });

  it('shelves 64 copies of openly licensed books with O(1) virtualized spreads and 10-min auto-return', () => {
    expect(ENGINEERING_BOOKS).toHaveLength(64);
    const floors = new Set(ENGINEERING_BOOKS.map((b) => b.floor));
    expect(Array.from(floors).sort()).toEqual([0, 1, 2, 3]);

    for (const b of ENGINEERING_BOOKS) {
      expect(b.pageCount).toBeGreaterThanOrEqual(50);
      expect(b.pageCount).toBeLessThanOrEqual(600);
      // Every shelf book is a real catalogue entry with an open licence and its own source page.
      const resource = getResourceById(b.nptelUrl.replace('/library/', ''));
      expect(resource?.license.kind).toBe('open');
      expect(resource?.title).toBe(b.title);
      expect(b.pdfUrl).toBe(resource?.readerPdfUrl);
      expect(b.opacUrl).toBe(resource?.source.url);
    }
    // No shelf book carries the title of a copyrighted textbook it doesn't actually contain.
    const titles = ENGINEERING_BOOKS.map((b) => b.title.toLowerCase()).join('|');
    for (const banned of ['let us c', 'the c programming language', 'higher engineering mathematics', "thomas' calculus"]) {
      expect(titles).not.toContain(banned);
    }

    const clrs = ENGINEERING_BOOKS.find((b) => b.title.includes('Algorithms')) ?? ENGINEERING_BOOKS[0];
    const toc = getBookChapterToc(clrs);
    expect(toc.length).toBeGreaterThanOrEqual(2);
    const spread1 = getVirtualBookSpread(clrs, 1);
    expect(spread1.leftPage.pageNumber).toBe(1);
    expect(spread1.rightPage?.pageNumber).toBe(2);
    const highPage = getVirtualBookPage(clrs, clrs.pageCount);
    expect(highPage.pageNumber).toBe(clrs.pageCount);
    expect(highPage.workedExample.problem.length).toBeGreaterThan(15);

    const t0 = 1_700_000_000_000;
    const book = ENGINEERING_BOOKS[0];
    let loans = pickupBook({}, book.id, 'u1', 'Aarav', t0);
    loans = placeBookOnDesk(loans, book.id, 'f1-t1', t0 + 10_000);
    loans = interactBookPage(loans, book.id, 1, t0 + 120_000, {
      toggleBookmark: true,
      addHighlight: 'Pointer indirection rule',
    });
    expect(loans[book.id].currentPage).toBe(1);
    expect(loans[book.id].bookmarks).toContain(1);

    // At 9m59s after last interaction -> still held
    const beforeExpiry = collectExpiredInactivityLoans(
      loans,
      t0 + 120_000 + BOOK_INACTIVITY_RETURN_MS - 1_000
    );
    expect(beforeExpiry.returned).toHaveLength(0);
    expect(beforeExpiry.nextLoans[book.id]).toBeDefined();

    // At 10m01s after last interaction -> auto-returned to original shelf slot
    const afterExpiry = collectExpiredInactivityLoans(
      loans,
      t0 + 120_000 + BOOK_INACTIVITY_RETURN_MS + 1_000
    );
    expect(afterExpiry.returned).toHaveLength(1);
    expect(afterExpiry.returned[0].book.shelfId).toBe(book.shelfId);
    expect(afterExpiry.returned[0].book.slotIndex).toBe(book.slotIndex);
    expect(afterExpiry.nextLoans[book.id]).toBeUndefined();
  });

  it('enforces single-veto 100% unanimous YouTube table consent', () => {
    const t0 = 1_700_000_000_000;
    const soloReq = createTableMediaRequest({
      tableId: 'f1-t1',
      requesterId: 'u1',
      requesterName: 'Aarav',
      youtubeUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
      videoTitle: 'Lo-Fi Study',
      otherSeatedIds: [],
      nowMs: t0,
    });
    expect(soloReq.status).toBe('approved');

    const groupReq = createTableMediaRequest({
      tableId: 'f1-t1',
      requesterId: 'u1',
      requesterName: 'Aarav',
      youtubeUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
      videoTitle: 'Lo-Fi Study',
      otherSeatedIds: ['u2', 'u3'],
      nowMs: t0,
    });
    expect(groupReq.status).toBe('pending');

    // One Allow keeps pending waiting on u3
    const partial = applyTableMediaVote(
      groupReq,
      { requestId: groupReq.id, tableId: 'f1-t1', voterId: 'u2', voterName: 'Diya', decision: 'allow' },
      t0 + 2_000
    );
    expect(partial.status).toBe('pending');

    // Even ONE Reject vetoes the entire table stream
    const vetoed = applyTableMediaVote(
      partial,
      { requestId: groupReq.id, tableId: 'f1-t1', voterId: 'u3', voterName: 'Kabir', decision: 'reject' },
      t0 + 3_000
    );
    expect(vetoed.status).toBe('rejected');

    // Unanimous Allow approves immediately
    const unanimous = applyTableMediaVote(
      partial,
      { requestId: groupReq.id, tableId: 'f1-t1', voterId: 'u3', voterName: 'Kabir', decision: 'allow' },
      t0 + 3_000
    );
    expect(unanimous.status).toBe('approved');
  });

  it('guarantees zero-duplication unique engineering pages across sampled pages (Jaccard < 0.35)', () => {
    const samplePages = [1, 2, 10, 45, 90, 140];
    const thickBooks = ENGINEERING_BOOKS.filter((b) => b.pageCount >= 180).slice(0, 8);
    expect(thickBooks.length).toBeGreaterThanOrEqual(4);

    for (const book of thickBooks) {
      const rendered = samplePages.map((n) => getVirtualBookPage(book, n));
      for (let i = 0; i < rendered.length; i++) {
        for (let j = i + 1; j < rendered.length; j++) {
          const sim = computePageJaccardSimilarity(rendered[i], rendered[j]);
          expect(sim).toBeLessThan(0.35);
        }
      }
    }
  });

  it('validates modular wardrobe components and caps stateless OTP challenge attempts', async () => {
    const maleHair = HAIR_STYLE_OPTIONS.filter((h) => h.gender === 'male');
    const femaleHair = HAIR_STYLE_OPTIONS.filter((h) => h.gender === 'female');
    expect(maleHair.length).toBeGreaterThanOrEqual(6);
    expect(femaleHair.length).toBeGreaterThanOrEqual(6);
    expect(SHIRT_STYLE_OPTIONS.length).toBeGreaterThanOrEqual(5);
    expect(BLAZER_STYLE_OPTIONS.length).toBeGreaterThanOrEqual(6);
    expect(PANTS_STYLE_OPTIONS.length).toBeGreaterThanOrEqual(4);
    expect(SHOES_STYLE_OPTIONS.length).toBeGreaterThanOrEqual(4);
    expect(FABRIC_WEAVE_OPTIONS.length).toBeGreaterThanOrEqual(8);

    const cfgA = {
      gender: 'male' as const,
      outfitColor: '#3B82F6',
      hairColor: '#1B1817',
      skinTone: '#D4A37E',
      accessory: 'none' as const,
      outfitId: 'dior',
      hairStyleId: 'curtain-flow' as const,
      blazerStyleId: 'double-breasted' as const,
      pantsStyleId: 'baggy-cargo' as const,
      shoesStyleId: 'chelsea-boots' as const,
    };
    const cfgB = { ...cfgA, hairStyleId: 'wolf-cut' as const, blazerStyleId: 'varsity-bomber' as const };
    expect(isModularAvatarCompulsoryDecent(cfgA)).toBe(true);
    expect(getAvatarAppearanceKey(cfgA)).not.toBe(getAvatarAppearanceKey(cfgB));

    // Verify stateless HMAC challenge works cleanly even after cold memory reset
    const t0 = 1_700_000_000_000;
    const challengeToken = await createOtpChallengeToken({
      email: 'global@gmail.com',
      name: 'Cloud Scholar',
      gender: 'female',
      otp: '482910',
      expiresAt: t0 + 300_000,
    });
    clearOtpStoreForTests();
    const res = await verifyCampusOtp({
      email: 'global@gmail.com',
      otp: '482910',
      challengeToken,
      nowMs: t0 + 10_000,
    });
    expect(res.ok).toBe(true);

    const leadingZeroToken = await createOtpChallengeToken({
      email: 'leading@gmail.com',
      name: 'Leading Zero',
      gender: 'male',
      otp: '004812',
      expiresAt: t0 + 300_000,
    });
    const leadingZeroResult = await verifyCampusOtp({
      email: 'leading@gmail.com',
      otp: '004812',
      challengeToken: leadingZeroToken,
      nowMs: t0 + 10_000,
    });
    expect(leadingZeroResult.ok).toBe(true);

    let attemptsToken = challengeToken;
    for (let attempt = 0; attempt < 5; attempt++) {
      const failed = await verifyCampusOtp({
        email: 'global@gmail.com',
        otp: '000000',
        challengeToken: attemptsToken,
        nowMs: t0 + 20_000 + attempt,
      });
      expect(failed.ok).toBe(false);
      if (!failed.ok) {
        expect(failed.challengeToken).toBeDefined();
        attemptsToken = failed.challengeToken ?? attemptsToken;
      }
    }
    const locked = await verifyCampusOtp({
      email: 'global@gmail.com',
      otp: '482910',
      challengeToken: attemptsToken,
      nowMs: t0 + 30_000,
    });
    expect(locked.ok).toBe(false);
  });

  it('keeps biology notes on topic (zero Navier-Stokes / Diffie-Hellman) and all books link real PDFs', () => {
    const bioBooks = ENGINEERING_BOOKS.filter((b) => b.department === 'Biology');
    expect(bioBooks.length).toBeGreaterThanOrEqual(2);
    for (const b of bioBooks) {
      expect(b.pdfUrl).toMatch(/^https:\/\//);
      for (const p of [1, 2, 5, 14, 30, 50]) {
        const page = getVirtualBookPage(b, p);
        const text = [page.sectionTitle, ...page.bodyParagraphs, ...page.equations, page.workedExample.problem]
          .join(' ')
          .toLowerCase();
        expect(text).not.toContain('navier-stokes');
        expect(text).not.toContain('diffie-hellman');
        expect(text).not.toContain('tresca');
        expect(text).not.toContain('aes-gcm');
      }
    }
  });

  it('blocks walking through bookshelves and lets open Ground Floor doors lead cleanly into the Entrance Vestibule', () => {
    // Sprinting straight West from (-12.5, 5.4) into West Shelf A (center -13.85, halfW 0.52) stops outside wood
    const shelfBlocked = resolveGrandLibraryMovement(-12.5, 0, 5.4, -3.5, 0, 0.34, new Set());
    expect(shelfBlocked.x).toBeGreaterThanOrEqual(-13.02);

    // Sprinting straight East into East Shelf A (center +13.85, halfW 0.52) stops outside wood
    const eastBlocked = resolveGrandLibraryMovement(12.5, 0, 5.4, 3.5, 0, 0.34, new Set());
    expect(eastBlocked.x).toBeLessThanOrEqual(13.02);

    // Passing through open Ground Floor entrance doors (z = 11.2) leads into connected South Entrance Vestibule (z >= 12.8)
    const vestWalk = resolveGrandLibraryMovement(0, 0, 10.2, 0, 3.0, 0.34, new Set());
    expect(vestWalk.z).toBeGreaterThanOrEqual(12.8);
  });

  it('orients all 192 chairs & seated avatars strictly INTO table center with backrests strictly outside', () => {
    expect(ALL_LIBRARY_SEATS).toHaveLength(192);

    // Inspect actual sculpted chair vertices above seat height (backrest slab y > 0.1) to prove backrest lies in local -Z
    const chairGeo = createSculptedChairGeo();
    const pos = chairGeo.getAttribute('position');
    let backrestSumZ = 0;
    let backrestCount = 0;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0.14) {
        backrestSumZ += pos.getZ(i);
        backrestCount++;
      }
    }
    expect(backrestCount).toBeGreaterThan(20);
    expect(backrestSumZ / backrestCount).toBeLessThan(-0.12);
    chairGeo.dispose();

    const tableMap = new Map(ALL_LIBRARY_TABLES.map((t) => [t.id, t]));
    for (const seat of ALL_LIBRARY_SEATS) {
      const table = tableMap.get(seat.tableId)!;
      const dx = table.x - seat.seatX;
      const dz = table.z - seat.seatZ;
      const len = Math.hypot(dx, dz);
      const toTableX = dx / len;
      const toTableZ = dz / len;

      const yaw = computeSeatFacingYaw(seat.seatX, seat.seatZ, table.x, table.z);
      expect(seat.facingAngle).toBeCloseTo(yaw, 5);

      // 1. Chair & avatar local +Z front vector dotted toward table center > 0.98
      const frontX = Math.sin(seat.facingAngle);
      const frontZ = Math.cos(seat.facingAngle);
      const dot = frontX * toTableX + frontZ * toTableZ;
      expect(dot).toBeGreaterThan(0.98);

      // 2. Backrest point (local z = -0.24) in world space strictly FURTHER from table than seat center
      const backWorldX = seat.seatX + Math.sin(seat.facingAngle) * -0.24;
      const backWorldZ = seat.seatZ + Math.cos(seat.facingAngle) * -0.24;
      const distBack = Math.hypot(backWorldX - table.x, backWorldZ - table.z);
      const distSeat = Math.hypot(seat.seatX - table.x, seat.seatZ - table.z);
      expect(distBack).toBeGreaterThan(distSeat);
    }
  });

  it('verifies 5 global campus landmarks, 16 inward outdoor café chairs, solid fountain/building colliders & vehicle chase physics', () => {
    expect(CAMPUS_LANDMARKS).toHaveLength(5);
    expect(detectCampusLandmark(-32, 6)?.id).toBe('park');
    expect(detectCampusLandmark(32, 4)?.id).toBe('cafe');
    expect(detectCampusLandmark(-32, -29)?.id).toBe('amphitheater');
    expect(detectCampusLandmark(32, -29)?.id).toBe('innovation');

    // All 16 outdoor café chairs mathematically face INTO their café table center
    expect(CAMPUS_CAFE_TABLES).toHaveLength(4);
    for (const tb of CAMPUS_CAFE_TABLES) {
      expect(tb.seats).toHaveLength(4);
      for (const s of tb.seats) {
        const dx = tb.x - s.seatX;
        const dz = tb.z - s.seatZ;
        const len = Math.hypot(dx, dz);
        const dot = Math.sin(s.facingAngle) * (dx / len) + Math.cos(s.facingAngle) * (dz / len);
        expect(dot).toBeGreaterThan(0.98);
      }
    }

    for (const bench of CAMPUS_PARK_BENCHES) {
      const targetId = bench.id === 'bench-quad-ne' ? 'innovation' : 'park';
      const target = CAMPUS_LANDMARKS.find((landmark) => landmark.id === targetId);
      expect(target).toBeDefined();
      if (!target) continue;

      const dx = target.x - bench.x;
      const dz = target.z - bench.z;
      const len = Math.hypot(dx, dz);
      const dot =
        Math.sin(bench.facingAngle) * (dx / len) +
        Math.cos(bench.facingAngle) * (dz / len);
      expect(dot).toBeGreaterThan(0.98);
      expect(findNearestCampusSeat(bench.x, bench.z)?.facingAngle).toBeCloseTo(
        bench.facingAngle,
        5
      );
    }

    // Outdoor fountain & building safety colliders
    expect(collidesOutdoors(-32, 6, 0.34)).toBe(true);
    expect(collidesOutdoors(0, 26.8, 0.34)).toBe(false);

    // Vehicle fleet acceleration, steering, cornering lean & barrier collision
    const fleet = buildCampusVehicleFleet();
    expect(fleet.runtimes).toHaveLength(4);
    const coupe = fleet.runtimes[0];
    const bike = fleet.runtimes[2];
    stepVehiclePhysics({
      vehicle: coupe,
      allVehicles: fleet.runtimes,
      throttle: 1,
      steer: 1,
      handbrake: false,
      dt: 0.2,
    });
    expect(coupe.speed).toBeGreaterThan(1.0);
    stepVehiclePhysics({
      vehicle: bike,
      allVehicles: fleet.runtimes,
      throttle: 1,
      steer: -1,
      handbrake: false,
      dt: 0.25,
    });
    expect(Math.abs(bike.leanAngle)).toBeGreaterThan(0.01);

    // Vehicle cannot clip into Botanical Fountain
    const hitFountain = resolveVehiclePosition(-32, 6, coupe.spec.radius, fleet.runtimes, coupe.spec.id);
    expect(hitFountain.collided).toBe(true);
    fleet.dispose();
  });
});
