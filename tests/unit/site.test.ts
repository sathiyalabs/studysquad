import { describe, expect, it } from 'vitest';
import {
  LIBRARY_RESOURCES,
  READER_PDF_HOSTS,
  READER_PDF_RESOURCES,
  filterResources,
  getResourceById,
} from '@/config/library-catalog';
import { INSTITUTIONS, searchInstitutions } from '@/config/institutions';
import { isStudyProfileComplete, parseStudyProfile } from '@/lib/study-profile';
import { buildGoogleCampusSession } from '@/lib/google-auth';
import { pickGraphicsTier } from '@/lib/three/graphics-tier';
import {
  calculateProjectedSgpa,
  createBlankCourse,
  parseSavedSgpaCourses,
  projectCourseSgpa,
  toFourPointScale,
} from '@/lib/sgpa-logic';

describe('library catalogue', () => {
  it('has unique ids, a source and a licence on every entry', () => {
    const ids = new Set<string>();
    for (const r of LIBRARY_RESOURCES) {
      expect(ids.has(r.id)).toBe(false);
      ids.add(r.id);
      expect(r.title.length).toBeGreaterThan(2);
      expect(r.authors.length).toBeGreaterThan(0);
      expect(r.license.name.length).toBeGreaterThan(2);
      expect(r.source.url).toMatch(/^(https:\/\/|\/library\/)/);
      if (r.readUrl) expect(r.readUrl).toMatch(/^https:\/\//);
    }
  });

  it('only lets openly licensed PDFs into the in-app reader', () => {
    for (const r of LIBRARY_RESOURCES) {
      if (r.readerPdfUrl) expect(r.license.kind).toBe('open');
    }
    expect(READER_PDF_RESOURCES.length).toBeGreaterThan(15);
    expect(READER_PDF_HOSTS.has('web.stanford.edu')).toBe(false);
  });

  it('marks original notes and practice as samples with real content', () => {
    for (const r of LIBRARY_RESOURCES.filter((x) => x.license.kind === 'original')) {
      expect(r.sample).toBe(true);
      expect((r.sections?.length ?? 0) + (r.questions?.length ?? 0)).toBeGreaterThan(2);
    }
  });

  it('searches every word and filters by kind, subject and licence', () => {
    const pointers = filterResources(LIBRARY_RESOURCES, { query: 'c pointers' });
    expect(pointers[0].id).toMatch(/pointers/);
    const reading = filterResources(LIBRARY_RESOURCES, { kind: 'reading' });
    expect(reading.every((r) => r.kind === 'reading')).toBe(true);
    const openMaths = filterResources(LIBRARY_RESOURCES, { subject: 'mathematics', license: 'open' });
    expect(openMaths.every((r) => r.subjects.includes('mathematics') && r.license.kind === 'open')).toBe(true);
    expect(filterResources(LIBRARY_RESOURCES, { query: 'qqqqzzzz' })).toEqual([]);
    expect(getResourceById('gitanjali')?.authors).toContain('Rabindranath Tagore');
  });
});

describe('institutions and study profile', () => {
  it('finds colleges by short name, name and city', () => {
    expect(searchInstitutions('srm')[0].short).toMatch(/^SRM/);
    expect(searchInstitutions('iit madras')[0].id).toBe('iit-madras');
    expect(searchInstitutions('chennai').length).toBeGreaterThan(3);
    expect(searchInstitutions('zzzz')).toEqual([]);
    // StudySquad is for students across India, at every year.
    expect(INSTITUTIONS.every((i) => i.country === 'India')).toBe(true);
    expect(new Set(INSTITUTIONS.map((i) => i.id)).size).toBe(INSTITUTIONS.length);
    expect(INSTITUTIONS.length).toBeGreaterThan(80);
    expect(new Set(INSTITUTIONS.map((i) => i.id)).size).toBe(INSTITUTIONS.length);
  });

  it('parses saved profiles defensively', () => {
    expect(parseStudyProfile('not json').institutionId).toBeNull();
    const p = parseStudyProfile(JSON.stringify({ institutionId: 'unknown', customInstitution: 'My College', program: 'BCA', year: 2 }));
    expect(p.institutionId).toBeNull();
    expect(isStudyProfileComplete(p)).toBe(true);
    expect(isStudyProfileComplete(parseStudyProfile(JSON.stringify({ institutionId: 'iit-madras', year: 9 })))).toBe(false);
  });
});

describe('Google sign-in session', () => {
  const user = {
    email: 'Student@College.edu',
    email_confirmed_at: '2026-12-20T00:00:00Z',
    user_metadata: { full_name: 'Priya R' },
    app_metadata: { provider: 'google' },
  };

  it('builds a session from a confirmed Google account', () => {
    const s = buildGoogleCampusSession(user, 'female', 1000);
    expect(s).toEqual({ email: 'student@college.edu', name: 'Priya R', gender: 'female', verifiedAt: 1000 });
  });

  it('refuses unconfirmed emails and other providers', () => {
    expect(buildGoogleCampusSession({ ...user, email_confirmed_at: null }, null)).toBeNull();
    expect(buildGoogleCampusSession({ ...user, app_metadata: { provider: 'github' } }, null)).toBeNull();
    expect(buildGoogleCampusSession({ ...user, email: 'nope' }, null)).toBeNull();
    expect(buildGoogleCampusSession(null, null)).toBeNull();
  });
});

describe('grade predictor', () => {
  it('handles custom end-semester weights and internal-only courses', () => {
    const c = { ...createBlankCourse(0), ca1Score: 20, ca2Score: 20, ca3Score: 10, endSemWeight: 60, endSemExpected: 100 };
    // 50/50 internal marks scale to 40, plus 60 from the exam
    expect(projectCourseSgpa(c).projectedTotalOutOf100).toBe(100);
    const internalOnly = { ...createBlankCourse(1), ca1Max: 40, ca2Max: 30, ca3Max: 30, ca1Score: 40, ca2Score: 30, ca3Score: 25, endSemWeight: 0 };
    expect(projectCourseSgpa(internalOnly).projectedTotalOutOf100).toBe(95);
    expect(projectCourseSgpa(internalOnly).endSemNeededForOOutOf100).toBeNull();
  });

  it('returns 0 for an empty list and converts to a 4-point scale', () => {
    expect(calculateProjectedSgpa([]).sgpa).toBe(0);
    expect(toFourPointScale(9)).toBe(3.6);
  });

  it('rejects malformed saved course lists', () => {
    expect(parseSavedSgpaCourses('[{"code":1}]')).toBeNull();
    expect(parseSavedSgpaCourses('nope')).toBeNull();
    expect(parseSavedSgpaCourses(JSON.stringify([createBlankCourse(0)]))?.length).toBe(1);
  });
});

describe('3D quality', () => {
  it('starts phones and low-memory devices on Ultra-Lite', () => {
    expect(pickGraphicsTier({ deviceMemory: 4, hardwareConcurrency: 8 })).toBe('ultra-lite');
    expect(pickGraphicsTier({ coarsePointer: true, shortestScreenSide: 390, hardwareConcurrency: 8 })).toBe('ultra-lite');
    expect(pickGraphicsTier({ deviceMemory: 16, hardwareConcurrency: 12 })).toBe('smooth');
    expect(pickGraphicsTier({ saveData: true, deviceMemory: 16, hardwareConcurrency: 12 })).toBe('ultra-lite');
  });
});
