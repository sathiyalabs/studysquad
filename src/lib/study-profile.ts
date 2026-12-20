'use client';

import { useCallback, useEffect, useState } from 'react';
import { INSTITUTIONS } from '@/config/institutions';
import type { SubjectKey } from '@/config/library-catalog';

/** What a student tells StudySquad about where and what they study. Kept on this device. */
export interface StudyProfile {
  institutionId: string | null;
  /** Used when the student's college isn't in the list. */
  customInstitution: string;
  program: string;
  year: number | null;
  subjects: SubjectKey[];
  updatedAt: string;
}

export const STUDY_PROFILE_KEY = 'studysquad_study_profile_v1';

export const EMPTY_STUDY_PROFILE: StudyProfile = {
  institutionId: null,
  customInstitution: '',
  program: '',
  year: null,
  subjects: [],
  updatedAt: '',
};

export function parseStudyProfile(raw: string | null): StudyProfile {
  if (!raw) return EMPTY_STUDY_PROFILE;
  try {
    const data = JSON.parse(raw) as Partial<StudyProfile>;
    const known = INSTITUTIONS.some((i) => i.id === data.institutionId);
    return {
      institutionId: known ? (data.institutionId as string) : null,
      customInstitution: typeof data.customInstitution === 'string' ? data.customInstitution.slice(0, 120) : '',
      program: typeof data.program === 'string' ? data.program.slice(0, 80) : '',
      year: typeof data.year === 'number' && data.year >= 1 && data.year <= 6 ? data.year : null,
      subjects: Array.isArray(data.subjects) ? (data.subjects.filter((s) => typeof s === 'string') as SubjectKey[]).slice(0, 12) : [],
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
    };
  } catch {
    return EMPTY_STUDY_PROFILE;
  }
}

export function institutionLabel(profile: StudyProfile): string | null {
  if (profile.institutionId) {
    const inst = INSTITUTIONS.find((i) => i.id === profile.institutionId);
    if (inst) return inst.short ?? inst.name;
  }
  return profile.customInstitution.trim() || null;
}

export function isStudyProfileComplete(profile: StudyProfile): boolean {
  return Boolean((profile.institutionId || profile.customInstitution.trim()) && profile.program && profile.year);
}

export function useStudyProfile() {
  const [profile, setProfile] = useState<StudyProfile>(EMPTY_STUDY_PROFILE);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setProfile(parseStudyProfile(window.localStorage.getItem(STUDY_PROFILE_KEY)));
      setLoaded(true);
    });
  }, []);

  const save = useCallback((next: Omit<StudyProfile, 'updatedAt'>) => {
    const value: StudyProfile = { ...next, updatedAt: new Date().toISOString() };
    window.localStorage.setItem(STUDY_PROFILE_KEY, JSON.stringify(value));
    setProfile(value);
    return value;
  }, []);

  const clear = useCallback(() => {
    window.localStorage.removeItem(STUDY_PROFILE_KEY);
    setProfile(EMPTY_STUDY_PROFILE);
  }, []);

  return { profile, loaded, save, clear };
}
