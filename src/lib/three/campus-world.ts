import * as THREE from 'three';
import { computeSeatFacingYaw, type SeatAnchor, type StudyTableSpec } from './library-architecture';
import { createSculptedChairGeo } from './sculpted-architecture';

export const CAMPUS_OUTER_BOUNDS = {
  minX: -64,
  maxX: 64,
  minZ: -56,
  maxZ: 60,
} as const;

export interface CampusLandmarkSpec {
  id: 'library' | 'park' | 'cafe' | 'amphitheater' | 'innovation';
  name: string;
  shortLabel: string;
  subtitle: string;
  x: number;
  z: number;
  radius: number;
  accentHex: string;
}

export const CAMPUS_LANDMARKS: CampusLandmarkSpec[] = [
  {
    id: 'library',
    name: 'The Library',
    shortLabel: 'Library',
    subtitle: '4-Floor Silent Stacks & 24 Study Tables',
    x: 0,
    z: 0,
    radius: 17,
    accentHex: '#E5B968',
  },
  {
    id: 'park',
    name: 'Botanical Study Park',
    shortLabel: 'Park',
    subtitle: 'Reflecting Fountain & Outdoor Reading Benches',
    x: -32,
    z: 6,
    radius: 15,
    accentHex: '#4ADE80',
  },
  {
    id: 'cafe',
    name: 'Courtyard Espresso Café',
    shortLabel: 'Café',
    subtitle: 'Timber Pavilion & 4 Outdoor Café Tables',
    x: 32,
    z: 4,
    radius: 14,
    accentHex: '#FB923C',
  },
  {
    id: 'amphitheater',
    name: 'Stepped Lecture Amphitheater',
    shortLabel: 'Amphitheater',
    subtitle: 'Travertine Tiered Seating & Stage',
    x: -32,
    z: -29,
    radius: 13,
    accentHex: '#60A5FA',
  },
  {
    id: 'innovation',
    name: 'Engineering Innovation Hub',
    shortLabel: 'Innovation Hub',
    subtitle: 'Solar Canopy Quad & Studio Pavilion',
    x: 32,
    z: -29,
    radius: 13,
    accentHex: '#A78BFA',
  },
];

export interface CampusBenchAnchor {
  id: string;
  label: string;
  x: number;
  z: number;
  facingAngle: number;
}

export const CAMPUS_PARK_BENCHES: CampusBenchAnchor[] = [
  { id: 'bench-park-w', label: 'Botanical Fountain · West Bench', x: -38.5, z: 6.0, facingAngle: Math.PI / 2 },
  { id: 'bench-park-n', label: 'Botanical Fountain · North Bench', x: -32.0, z: -0.5, facingAngle: 0 },
  { id: 'bench-park-s', label: 'Botanical Fountain · South Bench', x: -32.0, z: 12.5, facingAngle: Math.PI },
  { id: 'bench-quad-ne', label: 'Innovation Quad · Plaza Bench', x: 25.5, z: -22.5, facingAngle: computeSeatFacingYaw(25.5, -22.5, 32, -29) },
];

export interface CampusRectCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CampusCircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
}

// Strict exterior colliders so walkers & vehicles never clip into buildings, walls, fountain, or trees
export const CAMPUS_RECT_COLLIDERS: CampusRectCollider[] = [
  // Library Exterior Perimeter (leaves South entrance portico opening [-1.5 .. 1.5] at z: 10.6..15.3 open)
  { id: 'ext-lib-north', minX: -14.8, maxX: 14.8, minZ: -12.0, maxZ: -10.8 },
  { id: 'ext-lib-west', minX: -14.8, maxX: -13.6, minZ: -12.0, maxZ: 12.0 },
  { id: 'ext-lib-east', minX: 13.6, maxX: 14.8, minZ: -12.0, maxZ: 12.0 },
  { id: 'ext-lib-south-l', minX: -14.8, maxX: -3.2, minZ: 10.7, maxZ: 12.1 },
  { id: 'ext-lib-south-r', minX: 3.2, maxX: 14.8, minZ: 10.7, maxZ: 12.1 },
  // Vestibule exterior side walls (leaves front steps open at z = 15.1)
  { id: 'ext-vest-l', minX: -3.7, maxX: -3.1, minZ: 10.8, maxZ: 15.3 },
  { id: 'ext-vest-r', minX: 3.1, maxX: 3.7, minZ: 10.8, maxZ: 15.3 },
  // Café Espresso Pavilion House
  { id: 'ext-cafe-house', minX: 33.8, maxX: 41.2, minZ: -4.2, maxZ: 4.8 },
  // Amphitheater Stage Screen Wall
  { id: 'ext-amphi-stage', minX: -36.5, maxX: -27.5, minZ: -37.2, maxZ: -35.0 },
  // Innovation Hub Studio Pavilion
  { id: 'ext-innov-hub', minX: 27.0, maxX: 38.0, minZ: -35.5, maxZ: -26.2 },
];

export const CAMPUS_TREE_POSITIONS: readonly [number, number, number][] = [
  [-22, 16, 1.05],
  [-26, 20, 0.92],
  [-41, 16, 1.12],
  [-43, 6, 1.0],
  [-41, -5, 1.08],
  [-24, -4, 0.95],
  [-21, 5, 0.88],
  [21, 18, 1.0],
  [44, 15, 1.05],
  [44, -12, 0.96],
  [-46, -24, 1.06],
  [46, -24, 1.02],
  [-17, 29, 0.94],
  [17, 29, 0.94],
];

export const CAMPUS_CIRCLE_COLLIDERS: CampusCircleCollider[] = [
  // Botanical Reflecting Fountain
  { id: 'park-fountain', x: -32, z: 6, radius: 4.35 },
  // Portico Flank Columns
  { id: 'portico-col-l', x: -2.9, z: 16.5, radius: 0.65 },
  { id: 'portico-col-r', x: 2.9, z: 16.5, radius: 0.65 },
  // Innovation Quad Monument
  { id: 'quad-obelisk', x: 22.5, z: -28.0, radius: 1.15 },
  // Every Botanical Tree Trunk
  ...CAMPUS_TREE_POSITIONS.map(([tx, tz], i) => ({
    id: `campus-tree-${i}`,
    x: tx,
    z: tz,
    radius: 0.72,
  })),
];

function buildCafeTables(): StudyTableSpec[] {
  const centers: { num: number; x: number; z: number }[] = [
    { num: 1, x: 26.5, z: 1.5 },
    { num: 2, x: 26.5, z: 8.5 },
    { num: 3, x: 32.0, z: 11.0 },
    { num: 4, x: 37.5, z: 11.0 },
  ];
  const width = 1.65;
  const depth = 1.15;
  const ox = 0.45;
  const oz = 0.82;

  return centers.map((c) => {
    const id = `cafe-t${c.num}`;
    const coords = [
      { idx: 0, sx: c.x - ox, sz: c.z + oz },
      { idx: 1, sx: c.x + ox, sz: c.z + oz },
      { idx: 2, sx: c.x - ox, sz: c.z - oz },
      { idx: 3, sx: c.x + ox, sz: c.z - oz },
    ];
    const seats: SeatAnchor[] = coords.map((pt) => ({
      tableId: id,
      floor: 0,
      floorLabel: 'G',
      tableNumber: c.num,
      tableLabel: `Courtyard Café · Table ${c.num} (Co-Ed)`,
      subjectCode: 'CAFÉ',
      zone: 'coed',
      seatIndex: pt.idx,
      seatX: pt.sx,
      seatY: 0,
      seatZ: pt.sz,
      standX: pt.sx,
      standZ: pt.sz + (pt.sz > c.z ? 0.65 : -0.65),
      facingAngle: computeSeatFacingYaw(pt.sx, pt.sz, c.x, c.z),
    }));
    return {
      id,
      floor: 0,
      floorLabel: 'G',
      tableNumber: c.num,
      label: `Courtyard Café · Table ${c.num}`,
      subjectCode: 'CAFÉ',
      zone: 'coed',
      x: c.x,
      y: 0,
      z: c.z,
      width,
      depth,
      seats,
    };
  });
}

export const CAMPUS_CAFE_TABLES: StudyTableSpec[] = buildCafeTables();

export function detectCampusLandmark(x: number, z: number): CampusLandmarkSpec | null {
  for (const lm of CAMPUS_LANDMARKS) {
    if (lm.id === 'library' && z <= 16.5 && Math.abs(x) <= 15.5) return lm;
    const dist = Math.hypot(x - lm.x, z - lm.z);
    if (dist <= lm.radius) return lm;
  }
  return null;
}

export function collidesOutdoors(x: number, z: number, radius = 0.34): boolean {
  if (
    x - radius < CAMPUS_OUTER_BOUNDS.minX ||
    x + radius > CAMPUS_OUTER_BOUNDS.maxX ||
    z - radius < CAMPUS_OUTER_BOUNDS.minZ ||
    z + radius > CAMPUS_OUTER_BOUNDS.maxZ
  ) {
    return true;
  }
  for (const box of CAMPUS_RECT_COLLIDERS) {
    if (
      x + radius > box.minX &&
      x - radius < box.maxX &&
      z + radius > box.minZ &&
      z - radius < box.maxZ
    ) {
      return true;
    }
  }
  for (const tb of CAMPUS_CAFE_TABLES) {
    const hw = tb.width * 0.5 + 0.1;
    const hd = tb.depth * 0.5 + 0.1;
    if (
      x + radius > tb.x - hw &&
      x - radius < tb.x + hw &&
      z + radius > tb.z - hd &&
      z - radius < tb.z + hd
    ) {
      return true;
    }
  }
  for (const c of CAMPUS_CIRCLE_COLLIDERS) {
    if (Math.hypot(x - c.x, z - c.z) < c.radius + radius) {
      return true;
    }
  }
  return false;
}

export function resolveOutdoorMovement(
  curX: number,
  curZ: number,
  dx: number,
  dz: number,
  radius = 0.34
): { x: number; z: number } {
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.min(6, Math.ceil(dist / 0.15)));
  let nx = curX;
  let nz = curZ;
  for (let i = 0; i < steps; i++) {
    const sx = dx / steps;
    const sz = dz / steps;
    if (!collidesOutdoors(nx + sx, nz, radius)) nx += sx;
    if (!collidesOutdoors(nx, nz + sz, radius)) nz += sz;
  }
  return { x: nx, z: nz };
}

export function findNearestCampusSeat(
  x: number,
  z: number,
  maxDistance = 1.9
): SeatAnchor | null {
  let best: SeatAnchor | null = null;
  let bestDist = maxDistance;
  for (const tb of CAMPUS_CAFE_TABLES) {
    for (const s of tb.seats) {
      const d = Math.hypot(x - s.seatX, z - s.seatZ);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
  }
  for (const b of CAMPUS_PARK_BENCHES) {
    const d = Math.hypot(x - b.x, z - b.z);
    if (d < bestDist) {
      bestDist = d;
      best = {
        tableId: b.id,
        floor: 0,
        floorLabel: 'G',
        tableNumber: 1,
        tableLabel: b.label,
        subjectCode: 'PARK',
        zone: 'coed',
        seatIndex: 0,
        seatX: b.x,
        seatY: 0,
        seatZ: b.z,
        standX: b.x + Math.sin(b.facingAngle) * 0.9,
        standZ: b.z + Math.cos(b.facingAngle) * 0.9,
        facingAngle: b.facingAngle,
      };
    }
  }
  return best;
}

export interface OutdoorCampusBuild {
  group: THREE.Group;
  waterUniforms: { uTime: { value: number } };
  windUniforms: { uTime: { value: number } };
  dispose: () => void;
}

export function buildOutdoorCampusGroup(params: {
  oakMat: THREE.MeshStandardMaterial;
  walnutMat: THREE.MeshStandardMaterial;
  wallMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  chairSeatMat: THREE.MeshStandardMaterial;
  shadowTex: THREE.CanvasTexture;
}): OutdoorCampusBuild {
  const { walnutMat, wallMat, brassMat, glassMat, chairSeatMat, shadowTex } = params;
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // 1. Campus Manicured Lawn & Stone Courtyard Base
  const lawnMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b5c39,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const groundMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(168, 152)), lawnMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(0, -0.06, 2);
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // Warm Travertine Central Plaza & Walkways (batched InstancedMesh)
  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9cfbe,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  const plazaPieces: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [
    // Grand Library Portico & Entrance Steps
    { x: 0, y: -0.025, z: 16.5, sx: 14, sy: 0.05, sz: 6.5 },
    { x: 0, y: -0.04, z: 20.5, sx: 8.5, sy: 0.04, sz: 3.5 },
    // West Pathway to Botanical Park
    { x: -16.5, y: -0.045, z: 12.0, sx: 17.5, sy: 0.03, sz: 3.2 },
    // East Pathway to Café Plaza
    { x: 24.5, y: -0.045, z: 7.0, sx: 22.0, sy: 0.03, sz: 14.5 },
    // North-West Amphitheater Pad
    { x: -32.0, y: -0.04, z: -29.0, sx: 20.0, sy: 0.04, sz: 18.0 },
    // North-East Innovation Quad Pad
    { x: 32.0, y: -0.04, z: -29.0, sx: 20.0, sy: 0.04, sz: 18.0 },
  ];
  const plazaBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const plazaInst = new THREE.InstancedMesh(plazaBox, stoneMat, plazaPieces.length);
  plazaInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  plazaPieces.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(p.sx, p.sy, p.sz);
    dummy.updateMatrix();
    plazaInst.setMatrixAt(idx, dummy.matrix);
  });
  plazaInst.instanceMatrix.needsUpdate = true;
  group.add(plazaInst);

  // 2. Smooth Asphalt Perimeter Road Loop + South Parking Plaza
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262930,
      roughness: 0.88,
      metalness: 0.06,
    })
  );
  const roadSegments: { x: number; z: number; sx: number; sz: number }[] = [
    // South Main Avenue
    { x: 0, z: 33.0, sx: 96, sz: 8.5 },
    // North Boulevard
    { x: 0, z: -45.0, sx: 96, sz: 7.5 },
    // West Campus Drive
    { x: -49.5, z: -6.0, sx: 7.5, sz: 85.0 },
    // East Campus Drive
    { x: 49.5, z: -6.0, sx: 7.5, sz: 85.0 },
    // Dedicated Campus Parking Apron (South of Portico)
    { x: 0, z: 26.8, sx: 22.0, sz: 7.2 },
  ];
  const roadInst = new THREE.InstancedMesh(plazaBox, roadMat, roadSegments.length);
  roadInst.receiveShadow = true;
  roadSegments.forEach((r, idx) => {
    dummy.position.set(r.x, -0.038, r.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(r.sx, 0.028, r.sz);
    dummy.updateMatrix();
    roadInst.setMatrixAt(idx, dummy.matrix);
  });
  roadInst.instanceMatrix.needsUpdate = true;
  group.add(roadInst);

  // Crisp Parking Bay Markings (4 bays for the 2 Coupes & 2 Motorcycles)
  const stripeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe6c88a, transparent: true, opacity: 0.72 }));
  const bayCoords = [-7.5, -3.2, 3.2, 7.5];
  const stripeInst = new THREE.InstancedMesh(plazaBox, stripeMat, bayCoords.length * 2);
  bayCoords.forEach((bx, idx) => {
    dummy.position.set(bx - 1.3, -0.02, 26.8);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.08, 0.01, 4.2);
    dummy.updateMatrix();
    stripeInst.setMatrixAt(idx * 2, dummy.matrix);
    dummy.position.set(bx + 1.3, -0.02, 26.8);
    dummy.updateMatrix();
    stripeInst.setMatrixAt(idx * 2 + 1, dummy.matrix);
  });
  stripeInst.instanceMatrix.needsUpdate = true;
  group.add(stripeInst);

  // 3. Landmark 1: Neoclassical Library Exterior Portico Columns & Cornice
  const portColGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 5.2, 16));
  const colPositions: [number, number][] = [
    [-2.9, 16.5],
    [2.9, 16.5],
    [-8.5, 11.4],
    [8.5, 11.4],
    [-14.2, 0],
    [14.2, 0],
  ];
  const portColInst = new THREE.InstancedMesh(portColGeo, wallMat, colPositions.length);
  portColInst.castShadow = true;
  colPositions.forEach(([cx, cz], idx) => {
    dummy.position.set(cx, 2.6, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    portColInst.setMatrixAt(idx, dummy.matrix);
  });
  portColInst.instanceMatrix.needsUpdate = true;
  group.add(portColInst);

  const porticoCanopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 0.45, 5.6)), wallMat);
  porticoCanopy.position.set(0, 5.35, 14.3);
  porticoCanopy.castShadow = true;
  group.add(porticoCanopy);

  // 4. Landmark 2: Botanical Study Park — GLSL Reflecting Fountain + Wind-Sway Trees + Benches
  const waterUniforms = { uTime: { value: 0 } };
  const fountainRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.1, 0.34, 12, 40)), wallMat);
  fountainRim.rotation.x = Math.PI / 2;
  fountainRim.position.set(-32, 0.28, 6);
  group.add(fountainRim);

  const fountainSpire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.72, 1.85, 16)), wallMat);
  fountainSpire.position.set(-32, 0.92, 6);
  group.add(fountainSpire);

  const waterMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - vec2(0.5);
          float r = length(p);
          float ripple = sin(r * 46.0 - uTime * 2.8) * 0.5 + 0.5;
          vec3 deep = vec3(0.11, 0.34, 0.44);
          vec3 crest = vec3(0.42, 0.76, 0.85);
          vec3 col = mix(deep, crest, ripple * 0.35 + (1.0 - smoothstep(0.0, 0.5, r)) * 0.25);
          gl_FragColor = vec4(col, 0.88);
        }
      `,
    })
  );
  const waterDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.95, 36)), waterMat);
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.set(-32, 0.24, 6);
  group.add(waterDisc);

  // Sculpted Trees with custom GLSL Vertex Wind Sway (batched InstancedMesh)
  const windUniforms = { uTime: { value: 0 } };
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.36, 3.2, 8));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4c3424, roughness: 0.92 }));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, CAMPUS_TREE_POSITIONS.length);
  trunkInst.castShadow = true;

  const crownGeo = trackGeo(new THREE.IcosahedronGeometry(2.15, 1));
  const crownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b6e3c,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  crownMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `
        #include <begin_vertex>
        float sway = sin(uTime * 1.45 + position.y * 1.7 + position.x * 0.8) * 0.14 * max(0.0, position.y + 1.2);
        transformed.x += sway;
        transformed.z += sway * 0.65;
      `
    );
  };
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, CAMPUS_TREE_POSITIONS.length * 2);
  crownInst.castShadow = true;

  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const shadowQuad = trackGeo(new THREE.PlaneGeometry(4.4, 4.4));
  const treeShadowInst = new THREE.InstancedMesh(shadowQuad, shadowMat, CAMPUS_TREE_POSITIONS.length);

  CAMPUS_TREE_POSITIONS.forEach(([tx, tz, sc], idx) => {
    dummy.position.set(tx, 1.55 * sc, tz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 3.65 * sc, tz);
    dummy.scale.set(sc * 1.05, sc * 0.88, sc * 1.05);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx * 2, dummy.matrix);

    dummy.position.set(tx + 0.4 * sc, 4.55 * sc, tz - 0.3 * sc);
    dummy.scale.set(sc * 0.78, sc * 0.72, sc * 0.78);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx * 2 + 1, dummy.matrix);

    dummy.position.set(tx, -0.03, tz);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(sc, sc, 1);
    dummy.updateMatrix();
    treeShadowInst.setMatrixAt(idx, dummy.matrix);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  treeShadowInst.instanceMatrix.needsUpdate = true;
  group.add(trunkInst, crownInst, treeShadowInst);

  // Outdoor Park & Quad Reading Benches (batched)
  const benchSeatGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.14, 0.62));
  const benchInst = new THREE.InstancedMesh(benchSeatGeo, walnutMat, CAMPUS_PARK_BENCHES.length * 2);
  CAMPUS_PARK_BENCHES.forEach((b, idx) => {
    dummy.position.set(b.x, 0.46, b.z);
    dummy.rotation.set(0, b.facingAngle, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    benchInst.setMatrixAt(idx * 2, dummy.matrix);

    dummy.position.set(
      b.x - Math.sin(b.facingAngle) * 0.25,
      0.84,
      b.z - Math.cos(b.facingAngle) * 0.25
    );
    dummy.rotation.set(-0.15, b.facingAngle, 0);
    dummy.scale.set(1, 2.2, 0.14);
    dummy.updateMatrix();
    benchInst.setMatrixAt(idx * 2 + 1, dummy.matrix);
  });
  benchInst.instanceMatrix.needsUpdate = true;
  group.add(benchInst);

  // 5. Landmark 3: Courtyard Espresso Café Pavilion & 4 Outdoor Café Tables (16 verified chairs)
  const cafeHouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 4.2, 8.8)), walnutMat);
  cafeHouse.position.set(37.5, 2.1, 0.3);
  cafeHouse.castShadow = true;
  group.add(cafeHouse);

  const cafeGlassFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 3.2, 7.6)), glassMat);
  cafeGlassFront.position.set(33.85, 1.8, 0.3);
  group.add(cafeGlassFront);

  const cafeCanopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.4, 0.22, 11.4)), walnutMat);
  cafeCanopy.position.set(36.0, 4.3, 1.0);
  group.add(cafeCanopy);

  // Café tables & 16 mathematically facing chairs
  const cafeTopGeo = trackGeo(new THREE.BoxGeometry(1.65, 0.08, 1.15));
  const cafeTopInst = new THREE.InstancedMesh(cafeTopGeo, walnutMat, CAMPUS_CAFE_TABLES.length);
  const cafeChairGeo = trackGeo(createSculptedChairGeo());
  const cafeChairInst = new THREE.InstancedMesh(cafeChairGeo, chairSeatMat, CAMPUS_CAFE_TABLES.length * 4);
  cafeChairInst.castShadow = true;

  CAMPUS_CAFE_TABLES.forEach((tb, tIdx) => {
    dummy.position.set(tb.x, 0.74, tb.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cafeTopInst.setMatrixAt(tIdx, dummy.matrix);

    tb.seats.forEach((seat, sIdx) => {
      dummy.position.set(seat.seatX, 0, seat.seatZ);
      dummy.rotation.set(0, seat.facingAngle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cafeChairInst.setMatrixAt(tIdx * 4 + sIdx, dummy.matrix);
    });
  });
  cafeTopInst.instanceMatrix.needsUpdate = true;
  cafeChairInst.instanceMatrix.needsUpdate = true;
  group.add(cafeTopInst, cafeChairInst);

  // 6. Landmark 4: Stepped Lecture Amphitheater (North-West)
  const tierMat = wallMat;
  for (let t = 0; t < 3; t++) {
    const tierGeo = trackGeo(
      new THREE.CylinderGeometry(8.5 - t * 2.1, 8.8 - t * 2.1, 0.55, 24, 1, false, Math.PI * 0.15, Math.PI * 0.7)
    );
    const tierMesh = new THREE.Mesh(tierGeo, tierMat);
    tierMesh.position.set(-32, 0.28 + t * 0.52, -26.5);
    tierMesh.rotation.y = Math.PI;
    tierMesh.receiveShadow = true;
    group.add(tierMesh);
  }
  const amphiStage = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 2.8, 1.6)), walnutMat);
  amphiStage.position.set(-32, 1.4, -36.0);
  amphiStage.castShadow = true;
  group.add(amphiStage);

  const stageScreenMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xeaf2ff })
  );
  const stageScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 2.1)), stageScreenMat);
  stageScreen.position.set(-32, 1.65, -35.15);
  group.add(stageScreen);

  // 7. Landmark 5: Engineering Innovation Hub & Solar Canopy (North-East)
  const innovBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.8, 5.0, 9.0)), glassMat);
  innovBody.position.set(32.5, 2.5, -30.8);
  group.add(innovBody);

  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.35, metalness: 0.78 })
  );
  const solarCanopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.2, 0.25, 11.4)), steelMat);
  solarCanopy.position.set(32.5, 5.2, -30.8);
  solarCanopy.rotation.x = 0.08;
  group.add(solarCanopy);

  const obelisk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.25, 0.62, 4.4, 4)), brassMat);
  obelisk.position.set(22.5, 2.2, -28.0);
  obelisk.castShadow = true;
  group.add(obelisk);

  return {
    group,
    waterUniforms,
    windUniforms,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
