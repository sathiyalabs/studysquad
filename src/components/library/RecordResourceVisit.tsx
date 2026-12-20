'use client';

import { useEffect } from 'react';
import { recordBookOpened } from '@/lib/progress';

/** Counts a visit to a resource page toward the student's private progress. */
export function RecordResourceVisit({ id }: { id: string }) {
  useEffect(() => {
    recordBookOpened(id);
  }, [id]);
  return null;
}
