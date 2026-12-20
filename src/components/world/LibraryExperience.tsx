'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { LibraryLoading } from '@/components/world/LibraryLoading';
import { LibraryMap2D } from '@/components/world/LibraryMap2D';
import {
  detectWebGL,
  LIBRARY_VIEW_EVENT,
  loadLibraryView,
  saveLibraryView,
  WEBGL_FAILED_EVENT,
  type LibraryView,
} from '@/lib/library-view';

// three.js and the hall load only when the 3D view is actually shown.
const PlayableLibraryHall = dynamic(
  () => import('@/components/world/PlayableLibraryHall').then((m) => m.PlayableLibraryHall),
  { ssr: false, loading: () => <LibraryLoading /> }
);

interface Props {
  roomCode: string;
  roomTitle: string;
  isCommonHall?: boolean;
}

type Reason = 'no-webgl' | 'webgl-failed' | null;

/** Chooses between the 3D hall and the 2D view, and lets students switch either way. */
export function LibraryExperience({ roomCode, roomTitle, isCommonHall = false }: Props) {
  const [view, setView] = useState<LibraryView | null>(null);
  const [webgl, setWebgl] = useState(true);
  const [reason, setReason] = useState<Reason>(null);

  useEffect(() => {
    queueMicrotask(() => {
      const ok = detectWebGL();
      setWebgl(ok);
      if (!ok) {
        setReason('no-webgl');
        setView('2d');
        return;
      }
      setView(loadLibraryView() ?? '3d');
    });

    const onSwitch = (e: Event) => {
      const next = (e as CustomEvent<LibraryView>).detail;
      if (next !== '2d' && next !== '3d') return;
      saveLibraryView(next);
      setReason(null);
      setView(next);
    };
    const onFailed = () => {
      setWebgl(false);
      setReason('webgl-failed');
      setView('2d');
    };
    window.addEventListener(LIBRARY_VIEW_EVENT, onSwitch);
    window.addEventListener(WEBGL_FAILED_EVENT, onFailed);
    return () => {
      window.removeEventListener(LIBRARY_VIEW_EVENT, onSwitch);
      window.removeEventListener(WEBGL_FAILED_EVENT, onFailed);
    };
  }, []);

  if (view === null) return <LibraryLoading />;

  if (view === '2d') {
    return (
      <LibraryMap2D
        roomTitle={roomTitle}
        webglAvailable={webgl}
        reason={reason}
        onTry3D={() => {
          saveLibraryView('3d');
          setView('3d');
        }}
      />
    );
  }

  return <PlayableLibraryHall roomCode={roomCode} roomTitle={roomTitle} isCommonHall={isCommonHall} />;
}
