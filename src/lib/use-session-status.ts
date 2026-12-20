'use client';

import { useEffect, useState } from 'react';

export type SessionStatus = 'unknown' | 'signed-in' | 'signed-out';

/** Asks the server whether this browser has a StudySquad session cookie. */
export function useSessionStatus(): SessionStatus {
  const [status, setStatus] = useState<SessionStatus>('unknown');
  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<{ authenticated?: boolean }>) : { authenticated: false }))
      .then((data) => {
        if (active) setStatus(data.authenticated ? 'signed-in' : 'signed-out');
      })
      .catch(() => {
        if (active) setStatus('signed-out');
      });
    return () => {
      active = false;
    };
  }, []);
  return status;
}
