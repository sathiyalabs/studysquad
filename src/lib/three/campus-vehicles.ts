import * as THREE from 'three';
import {
  CAMPUS_CIRCLE_COLLIDERS,
  CAMPUS_OUTER_BOUNDS,
  CAMPUS_RECT_COLLIDERS,
} from './campus-world';

export type VehicleKind = 'car' | 'bike';

export interface CampusVehicleSpec {
  id: 'car-pearl' | 'car-emerald' | 'bike-graphite' | 'bike-bronze';
  kind: VehicleKind;
  name: string;
  paintHex: number;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  radius: number;
  maxSpeed: number;
  accel: number;
}

export const CAMPUS_VEHICLES: CampusVehicleSpec[] = [
  {
    id: 'car-pearl',
    kind: 'car',
    name: 'Aurelia GT Coupe · Satin Pearl',
    paintHex: 0xf4f0e8,
    spawnX: -7.5,
    spawnZ: 27.5,
    spawnYaw: Math.PI * 0.5,
    radius: 1.55,
    maxSpeed: 19.5,
    accel: 13.0,
  },
  {
    id: 'car-emerald',
    kind: 'car',
    name: 'Meridian EV Coupe · British Emerald',
    paintHex: 0x174636,
    spawnX: 7.5,
    spawnZ: 27.5,
    spawnYaw: -Math.PI * 0.5,
    radius: 1.55,
    maxSpeed: 19.5,
    accel: 13.0,
  },
  {
    id: 'bike-graphite',
    kind: 'bike',
    name: 'Veloce 750 Café Racer · Graphite',
    paintHex: 0x2c303a,
    spawnX: -3.2,
    spawnZ: 26.8,
    spawnYaw: Math.PI,
    radius: 0.95,
    maxSpeed: 22.0,
    accel: 16.5,
  },
  {
    id: 'bike-bronze',
    kind: 'bike',
    name: 'Solstice Moto · Champagne Bronze',
    paintHex: 0xb98d52,
    spawnX: 3.2,
    spawnZ: 26.8,
    spawnYaw: Math.PI,
    radius: 0.95,
    maxSpeed: 22.0,
    accel: 16.5,
  },
];

export interface CampusVehicleRuntime {
  spec: CampusVehicleSpec;
  root: THREE.Group;
  chassis: THREE.Group;
  wheels: THREE.Object3D[];
  frontPivots: THREE.Object3D[];
  brakeMat: THREE.MeshBasicMaterial;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  leanAngle: number;
  pitchAngle: number;
}

function createCoupeMesh(
  paintHex: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: paintHex,
      roughness: 0.2,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );
  const cabinGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x161d29,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })
  );
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.88 }));
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd5dbe4, roughness: 0.2, metalness: 0.9 })
  );
  const drlMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff5db }));
  const brakeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x991b1b }));

  // Sculpted extruded aerodynamic side profile (x = width, y = height, z = length; front = +Z)
  const shape = new THREE.Shape();
  shape.moveTo(-2.15, 0.28);
  shape.lineTo(2.12, 0.28);
  shape.lineTo(2.2, 0.56);
  shape.quadraticCurveTo(1.78, 0.82, 0.88, 0.88);
  shape.lineTo(0.28, 1.3);
  shape.lineTo(-0.98, 1.28);
  shape.lineTo(-1.82, 0.88);
  shape.lineTo(-2.18, 0.68);
  shape.closePath();

  const bodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(shape, {
      depth: 1.72,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.08,
      bevelSegments: 3,
    })
  );
  // Extrude runs along +Z; rotate -PI/2 around Y so profile length sits on Z (+Z = front)
  bodyGeo.translate(0, 0, -0.86);
  bodyGeo.rotateY(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
  bodyMesh.castShadow = true;
  chassis.add(bodyMesh);

  // Tinted Greenhouse Canopy
  const glassMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.44, 1.95)), cabinGlassMat);
  glassMesh.position.set(0, 1.04, -0.22);
  chassis.add(glassMesh);

  // Front LED DRL Strips & Rear Brake Tail Lights
  const drlL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.08, 0.06)), drlMat);
  drlL.position.set(-0.62, 0.56, 2.22);
  const drlR = drlL.clone();
  drlR.position.x = 0.62;
  chassis.add(drlL, drlR);

  const tailStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.09, 0.06)), brakeMat);
  tailStrip.position.set(0, 0.68, -2.21);
  chassis.add(tailStrip);

  // 4 Real Wheels with Independent Front Steering Pivots
  const tireGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 20));
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12));
  rimGeo.rotateZ(Math.PI / 2);

  const wheelCoords: [number, number, boolean][] = [
    [-0.92, 1.38, true],
    [0.92, 1.38, true],
    [-0.92, -1.34, false],
    [0.92, -1.34, false],
  ];
  const wheels: THREE.Object3D[] = [];
  const frontPivots: THREE.Object3D[] = [];

  wheelCoords.forEach(([wx, wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.36, wz);
    const wheelSpin = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.castShadow = true;
    wheelSpin.add(tire, rim);
    pivot.add(wheelSpin);
    root.add(pivot);
    wheels.push(wheelSpin);
    if (isFront) frontPivots.push(pivot);
  });

  return { root, chassis, wheels, frontPivots, brakeMat };
}

function createCafeBikeMesh(
  paintHex: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: paintHex,
      roughness: 0.26,
      metalness: 0.55,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    })
  );
  const seatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2417, roughness: 0.78 }));
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.9 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.2, metalness: 0.9 }));
  const drlMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff4d4 }));
  const brakeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x991b1b }));

  // Sculpted Café Racer Frame + Teardrop Fuel Tank + Leather Saddle
  const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.34, 1.38)), chromeMat);
  frame.position.set(0, 0.56, 0);
  chassis.add(frame);

  const tank = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.2, 0.42, 6, 12)), paintMat);
  tank.rotation.x = Math.PI / 2;
  tank.position.set(0, 0.82, 0.24);
  tank.castShadow = true;
  chassis.add(tank);

  const saddle = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.16, 0.44, 6, 10)), seatMat);
  saddle.rotation.x = Math.PI / 2;
  saddle.position.set(0, 0.76, -0.34);
  chassis.add(saddle);

  const tailLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.08, 0.06)), brakeMat);
  tailLamp.position.set(0, 0.72, -0.86);
  chassis.add(tailLamp);

  // Wheels + Front Steering Fork & Headlamp
  const tireGeo = trackGeo(new THREE.TorusGeometry(0.31, 0.095, 10, 22));
  tireGeo.rotateY(Math.PI / 2);
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12));
  rimGeo.rotateZ(Math.PI / 2);

  const rearSpin = new THREE.Group();
  rearSpin.position.set(0, 0.39, -0.74);
  rearSpin.add(new THREE.Mesh(tireGeo, tireMat), new THREE.Mesh(rimGeo, chromeMat));
  chassis.add(rearSpin);

  const frontPivot = new THREE.Group();
  frontPivot.position.set(0, 0.39, 0.78);
  const frontSpin = new THREE.Group();
  frontSpin.add(new THREE.Mesh(tireGeo, tireMat), new THREE.Mesh(rimGeo, chromeMat));
  const forkL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 8)), chromeMat);
  forkL.position.set(-0.1, 0.34, -0.08);
  forkL.rotation.x = -0.32;
  const forkR = forkL.clone();
  forkR.position.x = 0.1;
  const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8)), chromeMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.66, -0.18);
  const lamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 10)), drlMat);
  lamp.position.set(0, 0.56, 0.04);
  frontPivot.add(frontSpin, forkL, forkR, bar, lamp);
  chassis.add(frontPivot);

  return {
    root,
    chassis,
    wheels: [rearSpin, frontSpin],
    frontPivots: [frontPivot],
    brakeMat,
  };
}

export function buildCampusVehicleFleet() {
  const fleetGroup = new THREE.Group();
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

  const runtimes: CampusVehicleRuntime[] = CAMPUS_VEHICLES.map((spec) => {
    const built =
      spec.kind === 'car'
        ? createCoupeMesh(spec.paintHex, trackGeo, trackMat)
        : createCafeBikeMesh(spec.paintHex, trackGeo, trackMat);
    built.root.position.set(spec.spawnX, 0, spec.spawnZ);
    built.root.rotation.y = spec.spawnYaw;
    fleetGroup.add(built.root);
    return {
      spec,
      root: built.root,
      chassis: built.chassis,
      wheels: built.wheels,
      frontPivots: built.frontPivots,
      brakeMat: built.brakeMat,
      x: spec.spawnX,
      z: spec.spawnZ,
      yaw: spec.spawnYaw,
      speed: 0,
      steerAngle: 0,
      leanAngle: 0,
      pitchAngle: 0,
    };
  });

  return {
    fleetGroup,
    runtimes,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export function resolveVehiclePosition(
  nx: number,
  nz: number,
  radius: number,
  allVehicles: CampusVehicleRuntime[],
  selfId: string
): { x: number; z: number; collided: boolean } {
  let x = Math.max(CAMPUS_OUTER_BOUNDS.minX + radius, Math.min(CAMPUS_OUTER_BOUNDS.maxX - radius, nx));
  let z = Math.max(CAMPUS_OUTER_BOUNDS.minZ + radius, Math.min(CAMPUS_OUTER_BOUNDS.maxZ - radius, nz));
  let collided = x !== nx || z !== nz;

  for (const box of CAMPUS_RECT_COLLIDERS) {
    const cx = Math.max(box.minX, Math.min(box.maxX, x));
    const cz = Math.max(box.minZ, Math.min(box.maxZ, z));
    const dx = x - cx;
    const dz = z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < radius * radius) {
      collided = true;
      const d = Math.sqrt(d2) || 0.001;
      const push = radius - d;
      x += (dx / d) * push;
      z += (dz / d) * push;
    }
  }

  for (const c of CAMPUS_CIRCLE_COLLIDERS) {
    const minDist = radius + c.radius;
    const dx = x - c.x;
    const dz = z - c.z;
    const d = Math.hypot(dx, dz);
    if (d < minDist) {
      collided = true;
      const nxv = d > 0.001 ? dx / d : 0;
      const nzv = d > 0.001 ? dz / d : 1;
      x = c.x + nxv * minDist;
      z = c.z + nzv * minDist;
    }
  }

  for (const other of allVehicles) {
    if (other.spec.id === selfId) continue;
    const minDist = radius + other.spec.radius;
    const dx = x - other.x;
    const dz = z - other.z;
    const d = Math.hypot(dx, dz);
    if (d < minDist) {
      collided = true;
      const nxv = d > 0.001 ? dx / d : 1;
      const nzv = d > 0.001 ? dz / d : 0;
      x = other.x + nxv * minDist;
      z = other.z + nzv * minDist;
    }
  }

  return { x, z, collided };
}

export function stepVehiclePhysics(params: {
  vehicle: CampusVehicleRuntime;
  allVehicles: CampusVehicleRuntime[];
  throttle: number; // +1 W, -1 S, 0 coast
  steer: number; // +1 left (A), -1 right (D)
  handbrake: boolean;
  dt: number;
}) {
  const { vehicle, allVehicles, throttle, steer, handbrake, dt } = params;
  const maxFwd = vehicle.spec.maxSpeed;
  const maxRev = -6.5;

  let targetAccel = 0;
  if (handbrake) {
    targetAccel = -Math.sign(vehicle.speed) * 24.0;
  } else if (throttle > 0) {
    targetAccel = vehicle.spec.accel;
  } else if (throttle < 0) {
    targetAccel = vehicle.speed > 0.4 ? -22.0 : -vehicle.spec.accel * 0.65;
  } else {
    targetAccel = -vehicle.speed * 1.8;
  }

  const prevSpeed = vehicle.speed;
  vehicle.speed += targetAccel * dt;
  if (handbrake && Math.abs(vehicle.speed) < 0.35) vehicle.speed = 0;
  vehicle.speed = Math.max(maxRev, Math.min(maxFwd, vehicle.speed));

  const targetSteer = steer * 0.48;
  vehicle.steerAngle += (targetSteer - vehicle.steerAngle) * Math.min(1, dt * 10);

  const speedFactor = Math.min(1, Math.abs(vehicle.speed) / 3.2);
  const turnSign = vehicle.speed >= -0.05 ? 1 : -1;
  vehicle.yaw += vehicle.steerAngle * speedFactor * turnSign * dt * 2.7;

  const nx = vehicle.x + Math.sin(vehicle.yaw) * vehicle.speed * dt;
  const nz = vehicle.z + Math.cos(vehicle.yaw) * vehicle.speed * dt;
  const resolved = resolveVehiclePosition(nx, nz, vehicle.spec.radius, allVehicles, vehicle.spec.id);
  vehicle.x = resolved.x;
  vehicle.z = resolved.z;
  if (resolved.collided) {
    vehicle.speed *= 0.22;
  }

  // Visual suspension pitch & motorcycle cornering lean
  const accelDelta = (vehicle.speed - prevSpeed) / Math.max(dt, 0.008);
  const targetPitch = THREE.MathUtils.clamp(-accelDelta * 0.004, -0.06, 0.06);
  vehicle.pitchAngle += (targetPitch - vehicle.pitchAngle) * Math.min(1, dt * 8);

  const targetLean =
    vehicle.spec.kind === 'bike'
      ? THREE.MathUtils.clamp(-vehicle.steerAngle * speedFactor * 0.55, -0.34, 0.34)
      : THREE.MathUtils.clamp(vehicle.steerAngle * speedFactor * 0.06, -0.05, 0.05);
  vehicle.leanAngle += (targetLean - vehicle.leanAngle) * Math.min(1, dt * 9);

  vehicle.root.position.set(vehicle.x, 0, vehicle.z);
  vehicle.root.rotation.y = vehicle.yaw;
  vehicle.chassis.rotation.x = vehicle.pitchAngle;
  vehicle.chassis.rotation.z = vehicle.leanAngle;

  const wheelSpinDelta = (vehicle.speed * dt) / 0.34;
  vehicle.wheels.forEach((w) => {
    w.rotation.x += wheelSpinDelta;
  });
  vehicle.frontPivots.forEach((fp) => {
    fp.rotation.y = vehicle.steerAngle;
  });

  const braking = handbrake || (throttle < 0 && vehicle.speed > 0.2);
  vehicle.brakeMat.color.setHex(braking ? 0xff3b30 : 0x881818);
}
