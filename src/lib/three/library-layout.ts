export interface SeatAnchor {
  tableId: string;
  tableLabel: string;
  subjectCode: string;
  seatIndex: number; // 0..3
  seatX: number;
  seatZ: number;
  standX: number;
  standZ: number;
  facingAngle: number;
}

export interface StudyTableSpec {
  id: string;
  label: string;
  subjectCode: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  seats: SeatAnchor[];
}

export interface AabbCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const HALL_BOUNDS = {
  minX: -12.6,
  maxX: 12.6,
  minZ: -9.8,
  maxZ: 9.8,
};

function makeTable(
  id: string,
  label: string,
  subjectCode: string,
  x: number,
  z: number
): StudyTableSpec {
  const width = 2.8;
  const depth = 1.65;
  const seatOffsetZ = 1.18;
  const seatOffsetX = 0.72;
  const standExtra = 0.72;

  const seats: SeatAnchor[] = [
    {
      tableId: id,
      tableLabel: label,
      subjectCode,
      seatIndex: 0,
      seatX: x - seatOffsetX,
      seatZ: z + seatOffsetZ,
      standX: x - seatOffsetX,
      standZ: z + seatOffsetZ + standExtra,
      facingAngle: Math.PI, // face -Z toward table
    },
    {
      tableId: id,
      tableLabel: label,
      subjectCode,
      seatIndex: 1,
      seatX: x + seatOffsetX,
      seatZ: z + seatOffsetZ,
      standX: x + seatOffsetX,
      standZ: z + seatOffsetZ + standExtra,
      facingAngle: Math.PI,
    },
    {
      tableId: id,
      tableLabel: label,
      subjectCode,
      seatIndex: 2,
      seatX: x - seatOffsetX,
      seatZ: z - seatOffsetZ,
      standX: x - seatOffsetX,
      standZ: z - seatOffsetZ - standExtra,
      facingAngle: 0, // face +Z toward table
    },
    {
      tableId: id,
      tableLabel: label,
      subjectCode,
      seatIndex: 3,
      seatX: x + seatOffsetX,
      seatZ: z - seatOffsetZ,
      standX: x + seatOffsetX,
      standZ: z - seatOffsetZ - standExtra,
      facingAngle: 0,
    },
  ];

  return { id, label, subjectCode, x, z, width, depth, seats };
}

export const LIBRARY_TABLES: StudyTableSpec[] = [
  makeTable('table-1', 'Table 01 · PPS', '26CSE1002J', -5.0, -3.4),
  makeTable('table-2', 'Table 02 · Math', '26MAB1001T', 5.0, -3.4),
  makeTable('table-3', 'Table 03 · Chemistry', '26CYB1002J', -5.0, 3.8),
  makeTable('table-4', 'Table 04 · Bio & Lang', '26BTB1001T', 5.0, 3.8),
];

export const ALL_SEAT_ANCHORS: SeatAnchor[] = LIBRARY_TABLES.flatMap((t) => t.seats);

export const LIBRARY_COLLIDERS: AabbCollider[] = [
  // Study tables
  ...LIBRARY_TABLES.map((t) => ({
    minX: t.x - t.width / 2 - 0.12,
    maxX: t.x + t.width / 2 + 0.12,
    minZ: t.z - t.depth / 2 - 0.12,
    maxZ: t.z + t.depth / 2 + 0.12,
  })),
  // Left & right wall bookshelves
  { minX: -14.2, maxX: -12.3, minZ: -11, maxZ: 11 },
  { minX: 12.3, maxX: 14.2, minZ: -11, maxZ: 11 },
  // Architectural pillars
  { minX: -9.8, maxX: -8.6, minZ: -7.6, maxZ: -6.4 },
  { minX: 8.6, maxX: 9.8, minZ: -7.6, maxZ: -6.4 },
  { minX: -9.8, maxX: -8.6, minZ: 6.4, maxZ: 7.6 },
  { minX: 8.6, maxX: 9.8, minZ: 6.4, maxZ: 7.6 },
];

function collidesAt(x: number, z: number, radius: number): boolean {
  if (
    x - radius < HALL_BOUNDS.minX ||
    x + radius > HALL_BOUNDS.maxX ||
    z - radius < HALL_BOUNDS.minZ ||
    z + radius > HALL_BOUNDS.maxZ
  ) {
    return true;
  }
  for (const box of LIBRARY_COLLIDERS) {
    if (
      x + radius > box.minX &&
      x - radius < box.maxX &&
      z + radius > box.minZ &&
      z - radius < box.maxZ
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Slides player smoothly along walls and furniture AABBs.
 */
export function resolveWorldMovement(
  curX: number,
  curZ: number,
  dx: number,
  dz: number,
  radius = 0.36
): { x: number; z: number } {
  let nextX = curX + dx;
  let nextZ = curZ + dz;

  if (collidesAt(nextX, curZ, radius)) {
    nextX = curX;
  }
  if (collidesAt(nextX, nextZ, radius)) {
    nextZ = curZ;
  }

  return { x: nextX, z: nextZ };
}

export function findNearestAvailableSeat(
  playerX: number,
  playerZ: number,
  occupiedKeys: Set<string>,
  maxDistance = 1.95
): SeatAnchor | null {
  let best: SeatAnchor | null = null;
  let bestDist = maxDistance;
  for (const seat of ALL_SEAT_ANCHORS) {
    const key = `${seat.tableId}:${seat.seatIndex}`;
    if (occupiedKeys.has(key)) continue;
    const d = Math.hypot(playerX - seat.seatX, playerZ - seat.seatZ);
    if (d <= bestDist) {
      bestDist = d;
      best = seat;
    }
  }
  return best;
}
