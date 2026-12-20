'use client';

import { Suspense, useState } from 'react';
import { useParams } from 'next/navigation';
import { PlayableLibraryHall } from '@/components/world/PlayableLibraryHall';
import { loadDemoDatabase } from '@/lib/demo-store';

function RoomPageInner() {
  const params = useParams<{ code: string }>();
  const rawCode = typeof params?.code === 'string' ? params.code : 'DEMO-7K2';
  const roomCode = rawCode.toUpperCase();
  const [roomTitle] = useState(() => {
    if (typeof window === 'undefined') return `Study Squad · ${roomCode}`;
    const db = loadDemoDatabase();
    return db.rooms[roomCode]?.room?.name ?? `Study Squad · ${roomCode}`;
  });

  return (
    <PlayableLibraryHall
      roomCode={roomCode}
      roomTitle={roomTitle}
      isCommonHall={false}
    />
  );
}

export default function RoomPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--panel-deep)] text-sm text-zinc-300">
          Loading 3D Study Room...
        </div>
      }
    >
      <RoomPageInner />
    </Suspense>
  );
}
