'use client';

import { PlayableLibraryHall } from '@/components/world/PlayableLibraryHall';

export default function CommonRoomPage() {
  return (
    <PlayableLibraryHall
      roomCode="THE-LIBRARY"
      roomTitle="The Library"
      isCommonHall
    />
  );
}
