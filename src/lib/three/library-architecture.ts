import type { AvatarGender } from '@/lib/types';

export type FloorIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type FloorLabel = 'G' | '1F' | '2F' | '3F' | '4F' | '5F' | '6F' | '7F';
export type TableGenderZone = 'coed' | 'women' | 'men';

export const FLOOR_HEIGHT = 4.4;

const FLOOR_DETAILS: { label: FloorLabel; name: string; subtitle: string }[] = [
  { label: 'G', name: 'Main Library Atrium', subtitle: 'Grand Atrium & General Reference' },
  { label: '1F', name: 'Engineering & Applied Mechanics', subtitle: 'Engineering, Robotics & Thermodynamics' },
  { label: '2F', name: 'Computer Science, AI & Systems', subtitle: 'Algorithms, Networks & Machine Learning' },
  { label: '3F', name: 'Medicine & Life Sciences', subtitle: 'Anatomy, Biochemistry & Neuroscience' },
  { label: '4F', name: 'Mathematics & Physical Sciences', subtitle: 'Mathematics, Physics & Chemistry' },
  { label: '5F', name: 'Arts, Literature & History', subtitle: 'Arts, Philosophy, Design & World History' },
  { label: '6F', name: 'Economics, Business & Psychology', subtitle: 'Finance, Management & Psychology' },
  { label: '7F', name: 'Law, Policy & Research', subtitle: 'Research Library & Sky-Lit Reading Lounge' },
];

export const FLOOR_SPECS: {
  index: FloorIndex;
  label: FloorLabel;
  name: string;
  subtitle: string;
  y: number;
}[] = FLOOR_DETAILS.map((detail, index) => ({
  ...detail,
  index: index as FloorIndex,
  y: FLOOR_HEIGHT * index,
}));

export const GRAND_HALL_BOUNDS = {
  minX: -14.3,
  maxX: 14.3,
  minZ: -10.8,
  maxZ: 10.8,
};

// Real architectural South Entrance Vestibule extending beyond door-entrance (z = 11.2)
export const VESTIBULE_BOUNDS = {
  minX: -3.25,
  maxX: 3.25,
  minZ: 10.6,
  maxZ: 15.1,
};

export const LIBRARY_BOOKSHELF_COLLIDERS: {
  shelfId: string;
  floor: FloorIndex;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}[] = FLOOR_SPECS.flatMap(({ index: floor }) => [
  { shelfId: `f${floor}-west-south`, floor, x: -13.85, z: 5.4, halfW: 0.52, halfD: 2.15 },
  { shelfId: `f${floor}-west-north`, floor, x: -13.85, z: -5.4, halfW: 0.52, halfD: 2.15 },
  { shelfId: `f${floor}-east-south`, floor, x: 13.85, z: 5.4, halfW: 0.52, halfD: 2.15 },
  { shelfId: `f${floor}-east-north`, floor, x: 13.85, z: -5.4, halfW: 0.52, halfD: 2.15 },
]);

export const ATRIUM_OPENING = {
  minX: -3.6,
  maxX: 3.6,
  minZ: -3.8,
  maxZ: 3.8,
};

export interface StaircaseSpec {
  id: string;
  fromFloor: FloorIndex;
  toFloor: FloorIndex;
  centerBaseX: number;
  curveAmplitude: number;
  halfWidth: number;
  minX: number;
  maxX: number;
  startZ: number;
  endZ: number;
  startY: number;
  endY: number;
}

export const LIBRARY_STAIRCASES: StaircaseSpec[] = FLOOR_SPECS.slice(0, -1).map(
  ({ index: fromFloor }) => {
    const toFloor = (fromFloor + 1) as FloorIndex;
    const west = fromFloor % 2 === 0;
    const centerBaseX = west ? -10.4 : 10.4;
    const curveAmplitude = west ? 1.1 : -1.1;
    const startZ = west ? 4.2 : -4.2;
    const endZ = -startZ;
    return {
      id: `stair-${FLOOR_DETAILS[fromFloor]?.label.toLowerCase()}-${FLOOR_DETAILS[toFloor]?.label.toLowerCase()}`,
      fromFloor,
      toFloor,
      centerBaseX,
      curveAmplitude,
      halfWidth: 1.25,
      minX: centerBaseX - 1.65,
      maxX: centerBaseX + 1.65,
      startZ,
      endZ,
      startY: fromFloor * FLOOR_HEIGHT,
      endY: toFloor * FLOOR_HEIGHT,
    };
  }
);

export function getStaircaseCenterX(stair: StaircaseSpec, z: number): number {
  const minZ = Math.min(stair.startZ, stair.endZ);
  const maxZ = Math.max(stair.startZ, stair.endZ);
  const clampedZ = Math.max(minZ, Math.min(maxZ, z));
  const t = (clampedZ - stair.startZ) / (stair.endZ - stair.startZ);
  return stair.centerBaseX + stair.curveAmplitude * Math.sin(t * Math.PI);
}

export interface SeatAnchor {
  tableId: string;
  floor: FloorIndex;
  floorLabel: FloorLabel;
  tableNumber: number; // 1..6
  tableLabel: string;
  subjectCode: string;
  zone: TableGenderZone;
  seatIndex: number; // 0..3
  seatX: number;
  seatY: number;
  seatZ: number;
  standX: number;
  standZ: number;
  facingAngle: number;
}

export interface StudyTableSpec {
  id: string;
  floor: FloorIndex;
  floorLabel: FloorLabel;
  tableNumber: number;
  label: string;
  subjectCode: string;
  zone: TableGenderZone;
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  seats: SeatAnchor[];
}

export const ACTIVE_2026_TABLE_CODES = [
  '26CSE1002J',
  '26MAB1001T',
  '26CYB1002J',
  '26BTB1001T',
  '26LCA1003J',
  '26LCA1004J',
  '26LCA1005J',
  '26LCA1002J',
] as const;

const TABLE_TEMPLATES: {
  tableNumber: number;
  zone: TableGenderZone;
  x: number;
  z: number;
}[] = [
  { tableNumber: 1, zone: 'coed', x: -6.0, z: -6.8 },
  { tableNumber: 2, zone: 'women', x: 0.0, z: -6.8 },
  { tableNumber: 3, zone: 'women', x: 6.0, z: -6.8 },
  { tableNumber: 4, zone: 'men', x: -6.0, z: 6.8 },
  { tableNumber: 5, zone: 'men', x: 0.0, z: 6.8 },
  { tableNumber: 6, zone: 'men', x: 6.0, z: 6.8 },
];

const FLOOR_SUBJECT_CODES: Record<FloorIndex, readonly string[]> = {
  0: ['26CSE1002J', '26MAB1001T', '26CYB1002J', '26BTB1001T', '26LCA1003J', '26LCA1004J'],
  1: ['26CSE1002J', '26MAB1001T', '26CYB1002J', '26BTB1001T', '26LCA1005J', '26LCA1002J'],
  2: ['26CYB1002J', '26BTB1001T', '26CSE1002J', '26MAB1001T', '26LCA1003J', '26LCA1004J'],
  3: ['26MAB1001T', '26CSE1002J', '26BTB1001T', '26CYB1002J', '26LCA1005J', '26LCA1002J'],
  4: ['26MAB1001T', '26CYB1002J', '26MAB1001T', '26CYB1002J', '26LCA1003J', '26LCA1004J'],
  5: ['26LCA1003J', '26LCA1004J', '26LCA1005J', '26LCA1002J', '26MAB1001T', '26CSE1002J'],
  6: ['26MAB1001T', '26CSE1002J', '26LCA1003J', '26LCA1004J', '26LCA1005J', '26LCA1002J'],
  7: ['26LCA1005J', '26LCA1002J', '26MAB1001T', '26CSE1002J', '26CYB1002J', '26BTB1001T'],
};

/** What a table is for, in plain words. The codes stay internal (they pick desk props). */
const TABLE_SUBJECT_NAMES: Record<string, string> = {
  '26CSE1002J': 'Programming',
  '26MAB1001T': 'Mathematics',
  '26CYB1002J': 'Chemistry',
  '26BTB1001T': 'Biology',
  '26LCA1003J': 'Languages',
  '26LCA1004J': 'Physics',
  '26LCA1005J': 'Electronics',
  '26LCA1002J': 'Open study',
};

export function tableSubjectName(code: string): string {
  return TABLE_SUBJECT_NAMES[code] ?? 'Open study';
}

export function zoneLabel(zone: TableGenderZone): string {
  if (zone === 'coed') return 'Co-Ed';
  if (zone === 'women') return 'Women Only';
  return 'Men Only';
}

export function computeSeatFacingYaw(
  seatX: number,
  seatZ: number,
  tableX: number,
  tableZ: number
): number {
  return Math.atan2(tableX - seatX, tableZ - seatZ);
}

function buildFloorTables(floorSpec: (typeof FLOOR_SPECS)[number]): StudyTableSpec[] {
  const width = 2.6;
  const depth = 1.5;
  const seatOffsetX = 0.68;
  const seatOffsetZ = 0.9;
  const standExtra = 0.72;
  const floorCodes = FLOOR_SUBJECT_CODES[floorSpec.index];

  return TABLE_TEMPLATES.map((tpl, idx) => {
    const id = `f${floorSpec.index}-t${tpl.tableNumber}`;
    const subjectCode = floorCodes[idx] ?? '26CSE1002J';
    const label = `${floorSpec.label} · Table ${tpl.tableNumber} (${zoneLabel(tpl.zone)})`;
    const y = floorSpec.y;

    const coords: { seatIndex: number; sx: number; sz: number; standX: number; standZ: number }[] = [
      {
        seatIndex: 0,
        sx: tpl.x - seatOffsetX,
        sz: tpl.z + seatOffsetZ,
        standX: tpl.x - seatOffsetX,
        standZ: tpl.z + seatOffsetZ + standExtra,
      },
      {
        seatIndex: 1,
        sx: tpl.x + seatOffsetX,
        sz: tpl.z + seatOffsetZ,
        standX: tpl.x + seatOffsetX,
        standZ: tpl.z + seatOffsetZ + standExtra,
      },
      {
        seatIndex: 2,
        sx: tpl.x - seatOffsetX,
        sz: tpl.z - seatOffsetZ,
        standX: tpl.x - seatOffsetX,
        standZ: tpl.z - seatOffsetZ - standExtra,
      },
      {
        seatIndex: 3,
        sx: tpl.x + seatOffsetX,
        sz: tpl.z - seatOffsetZ,
        standX: tpl.x + seatOffsetX,
        standZ: tpl.z - seatOffsetZ - standExtra,
      },
    ];

    const seats: SeatAnchor[] = coords.map((c) => ({
      tableId: id,
      floor: floorSpec.index,
      floorLabel: floorSpec.label,
      tableNumber: tpl.tableNumber,
      tableLabel: label,
      subjectCode,
      zone: tpl.zone,
      seatIndex: c.seatIndex,
      seatX: c.sx,
      seatY: y,
      seatZ: c.sz,
      standX: c.standX,
      standZ: c.standZ,
      facingAngle: computeSeatFacingYaw(c.sx, c.sz, tpl.x, tpl.z),
    }));

    return {
      id,
      floor: floorSpec.index,
      floorLabel: floorSpec.label,
      tableNumber: tpl.tableNumber,
      label,
      subjectCode,
      zone: tpl.zone,
      x: tpl.x,
      y,
      z: tpl.z,
      width,
      depth,
      seats,
    };
  });
}

export const ALL_LIBRARY_TABLES: StudyTableSpec[] = FLOOR_SPECS.flatMap(buildFloorTables);
export const ALL_LIBRARY_SEATS: SeatAnchor[] = ALL_LIBRARY_TABLES.flatMap((t) => t.seats);

export const ARCHITECTURAL_PILLAR_COORDS: readonly [number, number][] = [
  [-13.4, -9.8],
  [13.4, -9.8],
  [-13.4, 9.8],
  [13.4, 9.8],
];

export interface LibraryDoorSpec {
  id: string;
  floor: FloorIndex;
  plaqueTitle: string;
  plaqueSubtitle: string;
  x: number;
  y: number;
  z: number;
  halfWidth: number;
  kind: 'entrance' | 'floor-portal';
}

export const LIBRARY_DOORS: LibraryDoorSpec[] = [
  {
    id: 'door-entrance',
    floor: 0,
    plaqueTitle: 'GROUND FLOOR',
    plaqueSubtitle: 'GLOBAL ENGINEERING LIBRARY',
    x: 0,
    y: 0,
    z: 11.2,
    halfWidth: 1.7,
    kind: 'entrance',
  },
  ...LIBRARY_STAIRCASES.flatMap((st, index) => {
    const from = FLOOR_SPECS[st.fromFloor];
    const to = FLOOR_SPECS[st.toFloor];
    const startId =
      index === 0 ? 'door-g-stairs' : `door-${from.label.toLowerCase()}-stairs-up`;
    const endId =
      index === 0 ? 'door-1f-stairs' : `door-${to.label.toLowerCase()}-stairs-down`;
    return [
      {
        id: startId,
        floor: st.fromFloor,
        plaqueTitle: from.label === 'G' ? 'GROUND FLOOR' : `FLOOR ${String(st.fromFloor).padStart(2, '0')}`,
        plaqueSubtitle: `${from.name.toUpperCase()} · STAIR`,
        x: getStaircaseCenterX(st, st.startZ),
        y: st.startY,
        z: st.startZ + Math.sign(st.startZ) * 0.25,
        halfWidth: 1.15,
        kind: 'floor-portal' as const,
      },
      {
        id: endId,
        floor: st.toFloor,
        plaqueTitle: `FLOOR ${String(st.toFloor).padStart(2, '0')}`,
        plaqueSubtitle: `${to.name.toUpperCase()} · STAIR`,
        x: getStaircaseCenterX(st, st.endZ),
        y: st.endY,
        z: st.endZ + Math.sign(st.endZ) * 0.25,
        halfWidth: 1.15,
        kind: 'floor-portal' as const,
      },
    ];
  }),
];

export function canGenderSitAtTable(
  gender: AvatarGender,
  zone: TableGenderZone
): { allowed: true } | { allowed: false; reason: string } {
  if (zone === 'coed') return { allowed: true };
  if (zone === 'women' && gender !== 'female') {
    return {
      allowed: false,
      reason:
        'Women-Only Study Table — Please use Table 1 (Co-Ed) or Tables 4–6 (Men Only).',
    };
  }
  if (zone === 'men' && gender !== 'male') {
    return {
      allowed: false,
      reason:
        'Men-Only Study Table — Please use Table 1 (Co-Ed) or Tables 2–3 (Women Only).',
    };
  }
  return { allowed: true };
}

export function getFloorFromY(y: number): FloorIndex {
  const idx = Math.round(y / FLOOR_HEIGHT);
  return Math.max(0, Math.min(FLOOR_SPECS.length - 1, idx)) as FloorIndex;
}

/**
 * Computes strictly camera-relative horizontal XZ movement vector from camera forward direction.
 */
export function computeCameraRelativeMove(
  camDirX: number,
  camDirZ: number,
  inputForward: number,
  inputRight: number
): { moveX: number; moveZ: number } {
  const rawLen = Math.hypot(inputForward, inputRight);
  if (rawLen < 1e-4) return { moveX: 0, moveZ: 0 };

  const fwdLen = Math.hypot(camDirX, camDirZ);
  const fx = fwdLen > 1e-5 ? camDirX / fwdLen : 0;
  const fz = fwdLen > 1e-5 ? camDirZ / fwdLen : -1;
  // Right vector = forward × UP(0, 1, 0) = (-fz, 0, fx)
  const rx = -fz;
  const rz = fx;

  let mx = fx * inputForward + rx * inputRight;
  let mz = fz * inputForward + rz * inputRight;
  const outLen = Math.hypot(mx, mz);
  if (outLen > 1e-5) {
    mx /= outLen;
    mz /= outLen;
  }
  return { moveX: mx, moveZ: mz };
}

function findActiveStaircase(
  x: number,
  z: number,
  currentY: number
): { stair: StaircaseSpec; rampY: number } | null {
  for (const stair of LIBRARY_STAIRCASES) {
    const minZ = Math.min(stair.startZ, stair.endZ);
    const maxZ = Math.max(stair.startZ, stair.endZ);
    if (z >= minZ && z <= maxZ) {
      const cx = getStaircaseCenterX(stair, z);
      if (Math.abs(x - cx) <= stair.halfWidth + 0.12) {
        const t = (z - stair.startZ) / (stair.endZ - stair.startZ);
        const rampY = stair.startY + t * (stair.endY - stair.startY);
        if (Math.abs(currentY - rampY) <= 2.4) {
          return { stair, rampY };
        }
      }
    }
  }
  return null;
}

/**
 * Continuous height-map physics for walking up/down curved staircases between all library floors,
 * locked strictly to >= floorTopY.
 */
export function sampleLibraryElevation(
  x: number,
  z: number,
  currentY: number
): { y: number; onStairs: boolean } {
  const hit = findActiveStaircase(x, z, currentY);
  if (hit) {
    const minFloorY = Math.min(hit.stair.startY, hit.stair.endY);
    return { y: Math.max(minFloorY, hit.rampY), onStairs: true };
  }

  const floorIdx = getFloorFromY(currentY);
  return { y: floorIdx * FLOOR_HEIGHT, onStairs: false };
}

function collidesOnFloor(
  x: number,
  z: number,
  y: number,
  radius: number,
  closedDoorIds?: Set<string>
): boolean {
  const floorIdx = getFloorFromY(y);
  const inEntranceVestibule =
    floorIdx === 0 &&
    z + radius > GRAND_HALL_BOUNDS.maxZ &&
    (z > GRAND_HALL_BOUNDS.maxZ + 0.55
      ? x - radius >= VESTIBULE_BOUNDS.minX && x + radius <= VESTIBULE_BOUNDS.maxX
      : Math.abs(x) <= 1.7 - radius);

  // When outdoors beyond the Vestibule threshold on Ground Floor, outdoor campus colliders take over
  if (floorIdx === 0 && z > VESTIBULE_BOUNDS.maxZ) {
    return false;
  }

  // Perimeter walls (allowing smooth transition through South Entrance archway into Vestibule & Outdoor Campus)
  if (
    x - radius < GRAND_HALL_BOUNDS.minX ||
    x + radius > GRAND_HALL_BOUNDS.maxX ||
    z - radius < GRAND_HALL_BOUNDS.minZ ||
    (z + radius > GRAND_HALL_BOUNDS.maxZ && !inEntranceVestibule) ||
    (z + radius > VESTIBULE_BOUNDS.maxZ && Math.abs(x) > 2.45)
  ) {
    return true;
  }

  // Solid wall-mounted shelf AABBs prevent character clipping.
  for (const shelf of LIBRARY_BOOKSHELF_COLLIDERS) {
    if (shelf.floor !== floorIdx) continue;
    if (
      x + radius > shelf.x - shelf.halfW &&
      x - radius < shelf.x + shelf.halfW &&
      z + radius > shelf.z - shelf.halfD &&
      z - radius < shelf.z + shelf.halfD
    ) {
      return true;
    }
  }

  // Left & Right anti-fall staircase railing barriers when climbing/descending
  const activeStair = findActiveStaircase(x, z, y);
  if (activeStair) {
    const cx = getStaircaseCenterX(activeStair.stair, z);
    if (Math.abs(x - cx) + radius > activeStair.stair.halfWidth - 0.06) {
      return true;
    }
  }

  const onMidStairSpan =
    activeStair !== null &&
    y > Math.min(activeStair.stair.startY, activeStair.stair.endY) + 0.25 &&
    y < Math.max(activeStair.stair.startY, activeStair.stair.endY) - 0.25;

  // Central atrium balustrade + stairwell opening railings on upper floors.
  if (floorIdx > 0 && !onMidStairSpan) {
    if (
      x + radius > ATRIUM_OPENING.minX &&
      x - radius < ATRIUM_OPENING.maxX &&
      z + radius > ATRIUM_OPENING.minZ &&
      z - radius < ATRIUM_OPENING.maxZ
    ) {
      return true;
    }

    // Prevent falling off the upper-floor side into stairwells below except via active stair landing
    for (const st of LIBRARY_STAIRCASES) {
      if (st.toFloor === floorIdx || st.fromFloor === floorIdx) {
        const minZ = Math.min(st.startZ, st.endZ);
        const maxZ = Math.max(st.startZ, st.endZ);
        if (z + radius > minZ + 0.35 && z - radius < maxZ - 0.35) {
          const cx = getStaircaseCenterX(st, Math.max(minZ, Math.min(maxZ, z)));
          const onThisStair =
            Math.abs(y - (st.startY + ((z - st.startZ) / (st.endZ - st.startZ)) * (st.endY - st.startY))) <= 1.2;
          if (!onThisStair && Math.abs(x - cx) < st.halfWidth + radius) {
            return true;
          }
        }
      }
    }
  }

  // Architectural Corner Columns
  for (const [px, pz] of ARCHITECTURAL_PILLAR_COORDS) {
    const hp = 0.28;
    if (
      x + radius > px - hp &&
      x - radius < px + hp &&
      z + radius > pz - hp &&
      z - radius < pz + hp
    ) {
      return true;
    }
  }

  // Study Table colliders
  for (const t of TABLE_TEMPLATES) {
    const hw = 1.3 + 0.12;
    const hd = 0.75 + 0.12;
    if (
      x + radius > t.x - hw &&
      x - radius < t.x + hw &&
      z + radius > t.z - hd &&
      z - radius < t.z + hd
    ) {
      return true;
    }
  }

  // Closed Oak-and-Glass Door Leaf + Architrave Post colliders
  if (!onMidStairSpan) {
    for (const door of LIBRARY_DOORS) {
      if (door.floor !== floorIdx) continue;
      // Solid flanking door jamb posts always block
      const postHalf = 0.18;
      const leftPostX = door.x - door.halfWidth - 0.12;
      const rightPostX = door.x + door.halfWidth + 0.12;
      const dz = Math.abs(z - door.z);
      if (dz < 0.24 + radius) {
        if (
          Math.abs(x - leftPostX) < postHalf + radius ||
          Math.abs(x - rightPostX) < postHalf + radius
        ) {
          return true;
        }
        // Closed door leaves solidly block passage across the doorway opening
        if (closedDoorIds?.has(door.id) && Math.abs(x - door.x) < door.halfWidth + radius) {
          return true;
        }
        // Solid stairwell wing walls connecting portal jambs to perimeter walls
        if (door.kind === 'floor-portal') {
          if (door.x < 0 && x - radius < leftPostX) {
            return true;
          }
          if (door.x > 0 && x + radius > rightPostX) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

export function resolveGrandLibraryMovement(
  curX: number,
  curY: number,
  curZ: number,
  dx: number,
  dz: number,
  radius = 0.34,
  closedDoorIds?: Set<string>
): { x: number; y: number; z: number; onStairs: boolean } {
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.min(6, Math.ceil(dist / 0.12)));
  let nextX = curX;
  let nextZ = curZ;
  for (let i = 0; i < steps; i++) {
    const sx = dx / steps;
    const sz = dz / steps;
    if (!collidesOnFloor(nextX + sx, nextZ, curY, radius, closedDoorIds)) {
      nextX += sx;
    }
    if (!collidesOnFloor(nextX, nextZ + sz, curY, radius, closedDoorIds)) {
      nextZ += sz;
    } else {
      // Smooth curved-staircase handrail slide: gently guide along staircase tangent when climbing/descending
      const curStair = findActiveStaircase(nextX, nextZ, curY);
      if (curStair) {
        const targetCx = getStaircaseCenterX(curStair.stair, nextZ + sz);
        const guideStep = Math.sign(targetCx - nextX) * Math.min(Math.abs(targetCx - nextX), Math.abs(sz) * 0.85);
        if (
          guideStep !== 0 &&
          !collidesOnFloor(nextX + guideStep, nextZ + sz, curY, radius, closedDoorIds)
        ) {
          nextX += guideStep;
          nextZ += sz;
        }
      }
    }
  }

  const elev = sampleLibraryElevation(nextX, nextZ, curY);
  return { x: nextX, y: elev.y, z: nextZ, onStairs: elev.onStairs };
}

export function findNearestLibrarySeat(
  playerX: number,
  playerY: number,
  playerZ: number,
  occupiedKeys: Set<string>,
  maxDistance = 1.9
): SeatAnchor | null {
  const floor = getFloorFromY(playerY);
  const occupiedTableIds = new Set<string>();
  for (const seat of ALL_LIBRARY_SEATS) {
    if (occupiedKeys.has(`${seat.tableId}:${seat.seatIndex}`)) {
      occupiedTableIds.add(seat.tableId);
    }
  }
  let best: SeatAnchor | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const seat of ALL_LIBRARY_SEATS) {
    if (seat.floor !== floor) continue;
    const key = `${seat.tableId}:${seat.seatIndex}`;
    if (occupiedKeys.has(key)) continue;
    const d = Math.hypot(playerX - seat.seatX, playerZ - seat.seatZ);
    const interactionDistance = maxDistance + (occupiedTableIds.has(seat.tableId) ? 1 : 0);
    if (d <= interactionDistance && d < bestDist) {
      bestDist = d;
      best = seat;
    }
  }
  return best;
}

export function findNearestLibraryDoor(
  playerX: number,
  playerY: number,
  playerZ: number,
  maxDistance = 3.2
): LibraryDoorSpec | null {
  const floor = getFloorFromY(playerY);
  let best: LibraryDoorSpec | null = null;
  let bestDist = maxDistance;
  for (const door of LIBRARY_DOORS) {
    if (door.floor !== floor) continue;
    const d = Math.hypot(playerX - door.x, playerZ - door.z);
    if (d <= bestDist) {
      bestDist = d;
      best = door;
    }
  }
  return best;
}
