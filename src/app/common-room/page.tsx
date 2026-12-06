'use client';

import { PlayableLibraryHall } from '@/components/world/PlayableLibraryHall';

export default function CommonRoomPage() {
  return (
    <PlayableLibraryHall
      roomCode="GLOBAL-COMMON-HALL"
      roomTitle="Central Engineering Library & Campus"
      isCommonHall
    />
  );
}
