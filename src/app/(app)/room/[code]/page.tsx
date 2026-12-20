'use client';

import { Suspense, useState } from 'react';
import { useParams } from 'next/navigation';
import { LibraryExperience } from '@/components/world/LibraryExperience';
import { LibraryLoading } from '@/components/world/LibraryLoading';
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
    <LibraryExperience roomCode={roomCode} roomTitle={roomTitle} isCommonHall={false} />
  );
}

export default function RoomPage() {
  return (
    <Suspense
      fallback={<LibraryLoading label="Opening your study room…" />}
    >
      <RoomPageInner />
    </Suspense>
  );
}
