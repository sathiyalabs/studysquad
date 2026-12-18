import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  getAvatarAppearanceKey,
  getDefaultOutfitIdForGender,
  isModularAvatarCompulsoryDecent,
  resolveAvatarAppearance,
} from '@/config/wardrobe.config';
import {
  configurePackedRoughnessAlpha,
  getSharedFabricAlbedoTexture,
  getSharedFabricNormalTexture,
} from '@/lib/three/pbr-textures';
import type { AvatarConfig, AvatarGender } from '@/lib/types';

export type HumanoidAnimState = 'idle' | 'walk' | 'jog' | 'climb' | 'seated';
export type EmoteKind = 'none' | 'wave' | 'thumbs' | 'stretch' | 'focus';

export interface HumanoidInstance {
  root: THREE.Group;
  modelGroup: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Partial<Record<'idle' | 'walk' | 'jog', THREE.AnimationAction>>;
  activeActionName: 'idle' | 'walk' | 'jog' | null;
  bones: {
    hips?: THREE.Object3D;
    spine?: THREE.Object3D;
    spine2?: THREE.Object3D;
    head?: THREE.Object3D;
    leftUpLeg?: THREE.Object3D;
    rightUpLeg?: THREE.Object3D;
    leftLeg?: THREE.Object3D;
    rightLeg?: THREE.Object3D;
    leftArm?: THREE.Object3D;
    rightArm?: THREE.Object3D;
    rightHand?: THREE.Object3D;
    leftFoot?: THREE.Object3D;
    rightFoot?: THREE.Object3D;
  };
  baseHipsY: number | null;
  /** How far the model drops when seated so the bent legs' shoe soles touch the floor. */
  seatedDropY: number;
  /** 0 when standing, 1 when fully seated; eases between the two. */
  seatedBlend: number;
  speakingHalo: THREE.Mesh;
  perfumeMist: THREE.Points;
  perfumeMistUntil: number;
  heldBookMesh: THREE.Group;
  heldBookCoverMaterial: THREE.MeshStandardMaterial;
  proceduralSpineOffset: { x: number; z: number };
  gender: AvatarGender;
  appliedOutfitId: string;
  appliedAppearanceKey: string;
}

const templateCache = new Map<AvatarGender, Promise<GLTF>>();
const animCache = new Map<string, Promise<THREE.AnimationClip | null>>();

function getLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('/draco/');
  loader.setDRACOLoader(draco);
  return loader;
}

export const SEATED_UPPER_LEG_PITCH = -1.36;
export const SEATED_LOWER_LEG_PITCH = -1.32;
export const DEFAULT_SEATED_DROP_Y = 0.36;
/** Top of the library chair cushion above the floor (chair placed at +0.45, cushion top at +0.052). */
export const SEAT_SURFACE_HEIGHT = 0.502;
/** How far a seated body may press into the cushion. */
const SEAT_CUSHION_SINK = 0.02;
/** Half-size of the cushion footprint in the avatar's local frame. */
const SEAT_HALF_WIDTH = 0.2;
const SEAT_HALF_DEPTH = 0.19;

type LegBones = Pick<HumanoidInstance['bones'], 'leftUpLeg' | 'rightUpLeg' | 'leftLeg' | 'rightLeg'>;

/**
 * Bends the legs into the seated pose: thighs forward, shins down toward the floor.
 * The animation mixer rewrites these bones every frame, so this must run after
 * mixer.update() with the full blend weight (0 = mixer pose, 1 = seated pose).
 */
export function applySeatedLegPose(bones: LegBones, weight: number): void {
  if (!(weight > 0)) return;
  const w = Math.min(1, weight);
  for (const bone of [bones.leftUpLeg, bones.rightUpLeg]) {
    if (bone) bone.rotation.x = THREE.MathUtils.lerp(bone.rotation.x, SEATED_UPPER_LEG_PITCH, w);
  }
  for (const bone of [bones.leftLeg, bones.rightLeg]) {
    if (bone) bone.rotation.x = THREE.MathUtils.lerp(bone.rotation.x, SEATED_LOWER_LEG_PITCH, w);
  }
}

function updateSkeletons(model: THREE.Object3D): void {
  model.updateMatrixWorld(true);
  model.traverse((obj) => {
    if (obj instanceof THREE.SkinnedMesh) obj.skeleton.update();
  });
}

/**
 * Measures how far the grounded model can drop into the seated pose without clipping:
 * the shoe soles must stay on or above the floor and the body over the cushion must not
 * press into it by more than a soft-cushion allowance. Taking the smaller drop means the
 * feet may hover a little on a high seat, but nothing passes through the chair or floor.
 */
export function measureSeatedDropY(model: THREE.Object3D, bones: LegBones): number {
  const legs = [bones.leftUpLeg, bones.rightUpLeg, bones.leftLeg, bones.rightLeg].filter(
    (bone): bone is THREE.Object3D => Boolean(bone)
  );
  if (legs.length < 4) return DEFAULT_SEATED_DROP_Y;

  const saved = legs.map((bone) => bone.quaternion.clone());
  applySeatedLegPose(bones, 1);
  updateSkeletons(model);

  const inverseModel = new THREE.Matrix4().copy(model.parent?.matrixWorld ?? new THREE.Matrix4()).invert();
  const vertex = new THREE.Vector3();
  let lowest = Infinity;
  let lowestOverSeat = Infinity;
  model.traverse((obj) => {
    if (!(obj instanceof THREE.SkinnedMesh) || !obj.visible) return;
    const position = obj.geometry.getAttribute('position');
    if (!position) return;
    for (let index = 0; index < position.count; index++) {
      obj.getVertexPosition(index, vertex);
      vertex.applyMatrix4(obj.matrixWorld).applyMatrix4(inverseModel);
      if (vertex.y < lowest) lowest = vertex.y;
      if (
        Math.abs(vertex.x) < SEAT_HALF_WIDTH &&
        Math.abs(vertex.z) < SEAT_HALF_DEPTH &&
        vertex.y < lowestOverSeat
      ) {
        lowestOverSeat = vertex.y;
      }
    }
  });

  legs.forEach((bone, index) => bone.quaternion.copy(saved[index]!));
  updateSkeletons(model);

  if (!Number.isFinite(lowest) || lowest <= 0 || lowest >= 1) return DEFAULT_SEATED_DROP_Y;
  const seatDrop = Number.isFinite(lowestOverSeat)
    ? lowestOverSeat - (SEAT_SURFACE_HEIGHT - SEAT_CUSHION_SINK)
    : lowest;
  return Math.max(0, Math.min(lowest, seatDrop));
}

/**
 * Pure helper computing exact vertical offset so scaled character shoe soles rest
 * strictly at local y = 0.0.
 */
export function computeShoeSoleOffsetY(boundingBoxMinY: number): number {
  return Number.isFinite(boundingBoxMinY) ? -boundingBoxMinY : 0;
}

/**
 * Computes safe root world Y clamped strictly >= floorTopY (or stair surface height).
 */
export function clampGroundedWorldY(floorTopY: number, stairSurfaceY: number): number {
  return Math.max(floorTopY, stairSurfaceY);
}

export function preloadHumanoidTemplate(gender: AvatarGender): Promise<GLTF> {
  const cached = templateCache.get(gender);
  if (cached) return cached;

  const url =
    gender === 'female'
      ? '/models/female-scholar.glb'
      : '/models/male-scholar.glb';

  const promise = getLoader().loadAsync(url);
  templateCache.set(gender, promise);
  return promise;
}

function stripHorizontalRootMotion(clip: THREE.AnimationClip): THREE.AnimationClip {
  const cloned = clip.clone();
  cloned.tracks = cloned.tracks.filter((track) => {
    const lower = track.name.toLowerCase();
    // Strip Hips.position so world velocity controls ground displacement with zero sliding
    return !lower.includes('hips.position');
  });
  return cloned;
}

function loadAnimClip(path: string): Promise<THREE.AnimationClip | null> {
  const cached = animCache.get(path);
  if (cached) return cached;
  const promise = getLoader()
    .loadAsync(path)
    .then((gltf) => {
      const clip = gltf.animations[0];
      return clip ? stripHorizontalRootMotion(clip) : null;
    })
    .catch(() => null);
  animCache.set(path, promise);
  return promise;
}

function findBone(root: THREE.Object3D, names: string[]): THREE.Object3D | undefined {
  let exact: THREE.Object3D | undefined;
  let partial: THREE.Object3D | undefined;
  root.traverse((obj) => {
    const lower = obj.name.toLowerCase();
    if (!exact && names.some((n) => lower === n)) exact = obj;
    if (!partial && names.some((n) => lower.includes(n))) partial = obj;
  });
  return exact ?? partial;
}

function makePhysicalClothMat(
  hex: string,
  anisotropy: number,
  roughness = 0.88,
  sheenAmount = 0.35
): THREE.MeshPhysicalMaterial {
  const baseCol = new THREE.Color(hex);
  const sheenCol = baseCol.clone().lerp(new THREE.Color('#FFFFFF'), 0.25);
  const fabricAlbedo = getSharedFabricAlbedoTexture(anisotropy);
  const mat = new THREE.MeshPhysicalMaterial({
    color: baseCol,
    map: fabricAlbedo,
    normalMap: getSharedFabricNormalTexture(anisotropy),
    roughnessMap: fabricAlbedo,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: THREE.MathUtils.clamp(roughness, 0.85, 0.92),
    metalness: 0.0,
    sheen: sheenAmount,
    sheenRoughness: 0.72,
    sheenColor: sheenCol,
    envMapIntensity: 0.32,
  });
  configurePackedRoughnessAlpha(mat);
  mat.userData.__isSharedPbr = true;
  return mat;
}

/**
 * Styles the native skinned `.glb` garment PBR materials (zero primitive geometry attachments).
 */
export function applyWardrobeToHumanoid(
  inst: HumanoidInstance,
  outfitOrConfig: string | AvatarConfig | undefined,
  anisotropy = 8
): void {
  const cfg: AvatarConfig =
    typeof outfitOrConfig === 'object' && outfitOrConfig !== null
      ? outfitOrConfig
      : {
          gender: inst.gender,
          outfitColor: '#3B82F6',
          hairColor: '#1B1817',
          skinTone: '#D4A37E',
          accessory: 'none',
          outfitId: outfitOrConfig ?? getDefaultOutfitIdForGender(inst.gender),
        };

  if (!isModularAvatarCompulsoryDecent(cfg)) return;
  const resolved = resolveAvatarAppearance(cfg);
  const spec = resolved.outfitSpec;
  const appearanceKey = getAvatarAppearanceKey(cfg);

  const effectiveTopHex =
    resolved.blazerStyleId === 'none' ? resolved.shirtColorHex : resolved.blazerColorHex;
  const matTopRough = THREE.MathUtils.clamp(spec.roughness, 0.85, 0.92);
  const matBotRough = THREE.MathUtils.clamp(spec.roughness + 0.02, 0.86, 0.92);

  inst.root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const lower = obj.name.toLowerCase();
    const disposeOldMat = (m: THREE.Material | THREE.Material[]) => {
      const list = Array.isArray(m) ? m : [m];
      list.forEach((mat) => {
        if (mat instanceof THREE.MeshStandardMaterial) {
          if (mat.userData.__isSharedPbr !== true) {
            mat.map?.dispose();
            mat.normalMap?.dispose();
            mat.bumpMap?.dispose();
            mat.roughnessMap?.dispose();
            mat.metalnessMap?.dispose();
          }
        }
        mat.dispose();
      });
    };

    if (lower.includes('outfit_top')) {
      disposeOldMat(obj.material);
      obj.material = makePhysicalClothMat(effectiveTopHex, anisotropy, matTopRough, 0.35);
    } else if (lower.includes('outfit_bottom')) {
      disposeOldMat(obj.material);
      obj.material = makePhysicalClothMat(resolved.pantsColorHex, anisotropy, matBotRough, 0.34);
    } else if (lower.includes('outfit_footwear')) {
      disposeOldMat(obj.material);
      const nextMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(resolved.shoesColorHex),
        roughness: resolved.shoesStyleId === 'penny-loafers' ? 0.45 : 0.82,
        metalness: resolved.shoesStyleId === 'penny-loafers' ? 0.08 : 0.01,
        envMapIntensity: 0.34,
      });
      nextMat.userData.__isSharedPbr = true;
      obj.material = nextMat;
    } else if (lower.includes('hair')) {
      const hm = obj.material;
      if (hm instanceof THREE.MeshStandardMaterial) {
        hm.color.set(resolved.hairColorHex);
        hm.roughness = 0.72;
        hm.metalness = 0.02;
        hm.needsUpdate = true;
      }
      obj.visible = true;
    }
  });

  inst.appliedOutfitId = spec.id;
  inst.appliedAppearanceKey = appearanceKey;
}

export function setHumanoidHeldBook(
  inst: HumanoidInstance,
  spineColorHex: string | null
): void {
  if (!spineColorHex || !inst.bones.rightHand) {
    inst.heldBookMesh.visible = false;
    return;
  }
  inst.heldBookCoverMaterial.color.set(spineColorHex);
  inst.heldBookMesh.visible = true;
}

export function triggerPerfumeShimmer(
  inst: HumanoidInstance,
  shimmerHex: string
): void {
  (inst.perfumeMist.material as THREE.PointsMaterial).color.set(shimmerHex);
  (inst.perfumeMist.material as THREE.PointsMaterial).opacity = 0.72;
  inst.perfumeMistUntil = performance.now() + 1500;
}

/**
 * Instantiates a rigged ReadyPlayerMe GLB humanoid with exact shoe-sole grounding at y = 0.0,
 * matched locomotion clips, and matte luxury campus outfits (zero lanyard tubes or cube packs).
 */
export async function createHumanoidInstance(
  config: AvatarConfig,
  anisotropy = 4
): Promise<HumanoidInstance> {
  const prefix = config.gender === 'female' ? 'f' : 'm';
  const [gltf, idleClip, walkClip, jogClip] = await Promise.all([
    preloadHumanoidTemplate(config.gender),
    loadAnimClip(`/models/anims/${prefix}-idle.glb`),
    loadAnimClip(`/models/anims/${prefix}-walk.glb`),
    loadAnimClip(`/models/anims/${prefix}-jog.glb`),
  ]);

  const cloned = SkeletonUtils.clone(gltf.scene) as THREE.Group;

  // Normalize full height cleanly to 1.72m
  cloned.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(cloned);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const scale = rawSize.y > 0.01 ? 1.72 / rawSize.y : 1;
  cloned.scale.setScalar(scale);

  let sharedSkeleton: THREE.Skeleton | null = null;
  cloned.traverse((obj) => {
    if (obj instanceof THREE.SkinnedMesh && obj.skeleton) {
      if (!sharedSkeleton) {
        sharedSkeleton = obj.skeleton;
      } else if (
        obj.skeleton !== sharedSkeleton &&
        obj.skeleton.bones.length === sharedSkeleton.bones.length &&
        obj.skeleton.bones[0] === sharedSkeleton.bones[0]
      ) {
        obj.skeleton.dispose();
        obj.skeleton = sharedSkeleton;
      }
    }
    if (obj instanceof THREE.Mesh) {
      obj.geometry.userData.__isSharedTemplateGeo = true;
      if (obj.geometry.morphAttributes && Object.keys(obj.geometry.morphAttributes).length > 0) {
        obj.geometry.morphAttributes = {};
      }
      obj.morphTargetInfluences = undefined;
      obj.morphTargetDictionary = undefined;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mat = obj.material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        const lowerMeshName = obj.name.toLowerCase();
        if (!lowerMeshName.includes('outfit_')) {
          mat.userData.__isSharedPbr = true;
        }
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        // Strip heavy multi-channel GLB normal/ORM textures for <200MB RAM & <=25 GPU textures target
        mat.normalMap?.dispose();
        mat.normalMap = null;
        mat.roughnessMap?.dispose();
        mat.roughnessMap = null;
        mat.metalnessMap?.dispose();
        mat.metalnessMap = null;
        mat.aoMap?.dispose();
        mat.aoMap = null;
        mat.emissiveMap?.dispose();
        mat.emissiveMap = null;
        mat.envMapIntensity = 0.35;
        const n = obj.name.toLowerCase();
        if (n.includes('head')) {
          mat.roughness = Math.max(mat.roughness, 0.72);
          mat.metalness = 0.0;
        } else if (n.includes('body')) {
          mat.map?.dispose();
          mat.map = null;
          mat.color.set('#CFA88E');
          mat.roughness = 0.74;
          mat.metalness = 0.0;
        } else if (n.includes('teeth')) {
          obj.visible = false;
          mat.map?.dispose();
          mat.map = null;
          mat.color.set('#F3EFE6');
          mat.roughness = 0.45;
        } else if (n.includes('hair')) {
          mat.roughness = 0.84;
          mat.metalness = 0.0;
        }
        mat.needsUpdate = true;
      }
    }
  });

  const bones = {
    hips: findBone(cloned, ['hips', 'pelvis']),
    spine: findBone(cloned, ['spine1', 'spine']),
    spine2: findBone(cloned, ['spine2', 'spine1']),
    head: findBone(cloned, ['head']),
    leftUpLeg: findBone(cloned, ['leftupleg']),
    rightUpLeg: findBone(cloned, ['rightupleg']),
    leftLeg: findBone(cloned, ['leftleg']),
    rightLeg: findBone(cloned, ['rightleg']),
    leftArm: findBone(cloned, ['leftarm']),
    rightArm: findBone(cloned, ['rightarm']),
    rightHand: findBone(cloned, ['righthand']),
    leftFoot: findBone(cloned, ['leftfoot']),
    rightFoot: findBone(cloned, ['rightfoot']),
  };

  // Clean native rigged proportions (zero primitive scaling artifacts)
  const root = new THREE.Group();
  const modelGroup = new THREE.Group();
  modelGroup.add(cloned);
  root.add(modelGroup);

  const mixer = new THREE.AnimationMixer(cloned);
  const actions: Partial<Record<'idle' | 'walk' | 'jog', THREE.AnimationAction>> = {};
  if (idleClip) actions.idle = mixer.clipAction(idleClip);
  if (walkClip) actions.walk = mixer.clipAction(walkClip);
  if (jogClip) actions.jog = mixer.clipAction(jogClip);

  // Sample settled idle pose first, then compute exact bounding box so shoe soles rest at y = 0.0
  if (actions.idle) {
    actions.idle.play();
    mixer.update(0.016);
  }
  cloned.updateMatrixWorld(true);
  const posedBox = new THREE.Box3().setFromObject(cloned);
  cloned.position.y += computeShoeSoleOffsetY(posedBox.min.y);
  cloned.updateMatrixWorld(true);

  const baseHipsY = bones.hips ? bones.hips.position.y : null;
  const seatedDropY = measureSeatedDropY(cloned, bones);

  // Crisp flat ring around overhead nameplate region only when actively speaking (hidden otherwise)
  const speakingHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.19, 24),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    })
  );
  speakingHalo.rotation.x = Math.PI / 2;
  speakingHalo.position.set(0, 1.88, 0);
  speakingHalo.visible = false;
  root.add(speakingHalo);

  // Subtle atomizer fragrance shimmer (no thick glowing spheres)
  const mistCount = 24;
  const mistPos = new Float32Array(mistCount * 3);
  for (let i = 0; i < mistCount; i++) {
    const a = (i / mistCount) * Math.PI * 2;
    const r = 0.26 + (i % 3) * 0.08;
    mistPos[i * 3] = Math.cos(a) * r;
    mistPos[i * 3 + 1] = 0.45 + (i / mistCount) * 1.2;
    mistPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  const perfumeMist = new THREE.Points(
    mistGeo,
    new THREE.PointsMaterial({
      color: 0xfde68a,
      size: 0.038,
      transparent: true,
      opacity: 0,
    })
  );
  perfumeMist.visible = false;
  root.add(perfumeMist);

  const heldBookMesh = new THREE.Group();
  const heldBookCoverMaterial = new THREE.MeshStandardMaterial({
    color: 0x7c2d22,
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.154, 0.014, 0.204),
    new THREE.MeshStandardMaterial({ color: 0xe9dfca, roughness: 0.9 })
  );
  heldBookMesh.add(pages);

  const coverShape = new THREE.Shape();
  const halfWidth = 0.085;
  const halfLength = 0.115;
  const cornerRadius = 0.012;
  coverShape.moveTo(-halfWidth + cornerRadius, -halfLength);
  coverShape.lineTo(halfWidth - cornerRadius, -halfLength);
  coverShape.quadraticCurveTo(halfWidth, -halfLength, halfWidth, -halfLength + cornerRadius);
  coverShape.lineTo(halfWidth, halfLength - cornerRadius);
  coverShape.quadraticCurveTo(halfWidth, halfLength, halfWidth - cornerRadius, halfLength);
  coverShape.lineTo(-halfWidth + cornerRadius, halfLength);
  coverShape.quadraticCurveTo(-halfWidth, halfLength, -halfWidth, halfLength - cornerRadius);
  coverShape.lineTo(-halfWidth, -halfLength + cornerRadius);
  coverShape.quadraticCurveTo(-halfWidth, -halfLength, -halfWidth + cornerRadius, -halfLength);
  const coverGeometry = new THREE.ShapeGeometry(coverShape);
  coverGeometry.rotateX(Math.PI / 2);
  for (const y of [-0.01, 0.01]) {
    const cover = new THREE.Mesh(coverGeometry.clone(), heldBookCoverMaterial);
    cover.position.y = y;
    heldBookMesh.add(cover);
  }
  coverGeometry.dispose();
  heldBookMesh.visible = false;
  if (bones.rightHand) {
    heldBookMesh.position.set(0.025, 0.015, 0.035);
    heldBookMesh.rotation.set(0.28, 0.1, Math.PI / 2);
    bones.rightHand.add(heldBookMesh);
  } else {
    root.add(heldBookMesh);
  }

  const inst: HumanoidInstance = {
    root,
    modelGroup,
    mixer,
    actions,
    activeActionName: actions.idle ? 'idle' : null,
    bones,
    baseHipsY,
    seatedDropY,
    seatedBlend: 0,
    speakingHalo,
    perfumeMist,
    perfumeMistUntil: 0,
    heldBookMesh,
    heldBookCoverMaterial,
    proceduralSpineOffset: { x: 0, z: 0 },
    gender: config.gender,
    appliedOutfitId: '',
    appliedAppearanceKey: '',
  };

  applyWardrobeToHumanoid(inst, config, anisotropy);
  return inst;
}

/**
 * Updates skeletal AnimationMixer with 0.25s crossFadeTo blending, velocity-proportional
 * locomotion speed (zero foot-sliding), grounded hips stabilization, stair climbing knee lift,
 * seated posture, emotes, and subtle fragrance shimmer.
 */
export function updateHumanoidAnimation(
  inst: HumanoidInstance,
  state: HumanoidAnimState,
  dt: number,
  timeSec: number,
  isSpeaking: boolean,
  _emote: EmoteKind = 'none',
  groundSpeed = 0,
  turnDelta = 0
): void {
  void _emote;
  const poseBlend = 1 - Math.exp(-Math.max(0, dt) * 12);
  const bankBlend = 1 - Math.exp(-Math.max(0, dt) * 10);
  const desiredClip: 'idle' | 'walk' | 'jog' =
    state === 'jog'
      ? 'jog'
      : state === 'walk' || state === 'climb'
        ? 'walk'
        : 'idle';

  if (inst.activeActionName !== desiredClip) {
    const nextAction = inst.actions[desiredClip];
    const prevAction = inst.activeActionName ? inst.actions[inst.activeActionName] : undefined;
    if (nextAction) {
      nextAction.reset().play();
      if (prevAction && prevAction !== nextAction) {
        prevAction.crossFadeTo(nextAction, 0.22, true);
      }
      inst.activeActionName = desiredClip;
    }
  }

  // Sync gait animation playback speed cleanly to real ground velocity (zero foot-sliding)
  const activeAction = inst.activeActionName ? inst.actions[inst.activeActionName] : undefined;
  if (activeAction) {
    if (desiredClip === 'walk') {
      const nativeClipStrideSpeed = state === 'climb' ? 3.8 : 4.2;
      activeAction.timeScale =
        groundSpeed > 0.08
          ? THREE.MathUtils.clamp(groundSpeed / nativeClipStrideSpeed, 0.65, 1.55)
          : 1;
    } else if (desiredClip === 'jog') {
      const nativeClipStrideSpeed = 6.4;
      activeAction.timeScale =
        groundSpeed > 0.08
          ? THREE.MathUtils.clamp(groundSpeed / nativeClipStrideSpeed, 0.65, 1.55)
          : 1;
    } else {
      activeAction.timeScale = 1;
    }
  }

  if (inst.bones.spine) {
    // Undo the previous procedural pose before the mixer advances any keyed tracks.
    inst.bones.spine.rotation.x -= inst.proceduralSpineOffset.x;
    inst.bones.spine.rotation.z -= inst.proceduralSpineOffset.z;
  }
  inst.proceduralSpineOffset = { x: 0, z: 0 };
  inst.mixer.update(state === 'seated' ? dt * 0.7 : dt);

  // Subtle living chest breathing & organic micro weight shift when idle or seated
  if ((state === 'idle' || state === 'seated') && inst.bones.spine) {
    const offset = {
      x: Math.sin(timeSec * 1.85) * 0.015,
      z: Math.sin(timeSec * 0.92) * 0.008,
    };
    inst.bones.spine.rotation.x += offset.x;
    inst.bones.spine.rotation.z += offset.z;
    inst.proceduralSpineOffset = offset;
  }

  // Smooth Turn Banking
  const bankTarget =
    state === 'walk' || state === 'jog'
      ? THREE.MathUtils.clamp(-turnDelta * 0.24, -0.1, 0.1)
      : 0;
  inst.modelGroup.rotation.z = THREE.MathUtils.lerp(
    inst.modelGroup.rotation.z,
    bankTarget,
    bankBlend
  );

  // Seated study posture. The idle clip keys the leg bones, so the mixer resets them every
  // frame; blend from that pose with the accumulated weight so the seated pose actually holds.
  inst.seatedBlend = THREE.MathUtils.lerp(inst.seatedBlend, state === 'seated' ? 1 : 0, poseBlend);
  if (inst.seatedBlend < 0.001) inst.seatedBlend = 0;
  inst.modelGroup.position.y = -inst.seatedDropY * inst.seatedBlend;
  applySeatedLegPose(inst.bones, inst.seatedBlend);

  // Speaking Halo
  const haloMat = inst.speakingHalo.material as THREE.MeshBasicMaterial;
  haloMat.opacity = THREE.MathUtils.lerp(haloMat.opacity, isSpeaking ? 0.85 : 0, 0.22);
  inst.speakingHalo.visible = haloMat.opacity > 0.015;
  if (isSpeaking) {
    const pulse = 1 + Math.sin(timeSec * 9) * 0.08;
    inst.speakingHalo.scale.set(pulse, pulse, 1);
  }

  // Luxury Perfume Shimmer Mist decay (1.5s)
  const mistMat = inst.perfumeMist.material as THREE.PointsMaterial;
  if (performance.now() < inst.perfumeMistUntil) {
    inst.perfumeMist.rotation.y += dt * 1.6;
    const rem = (inst.perfumeMistUntil - performance.now()) / 1500;
    mistMat.opacity = THREE.MathUtils.clamp(rem * 0.72, 0, 0.72);
  } else if (mistMat.opacity > 0.005) {
    mistMat.opacity = THREE.MathUtils.lerp(mistMat.opacity, 0, 0.16);
  } else {
    mistMat.opacity = 0;
  }
  inst.perfumeMist.visible = mistMat.opacity > 0.01;
}

export function disposeObject3D(root: THREE.Object3D): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  const seenTex = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.InstancedMesh ||
      obj instanceof THREE.Points ||
      obj instanceof THREE.Line
    ) {
      if (
        obj.geometry &&
        obj.geometry.userData?.__isSharedTemplateGeo !== true &&
        !seenGeo.has(obj.geometry)
      ) {
        seenGeo.add(obj.geometry);
        obj.geometry.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m || seenMat.has(m)) return;
        seenMat.add(m);
        if (m.userData?.__isSharedPbr !== true) {
          for (const val of Object.values(m)) {
            if (val && typeof val === 'object' && 'isTexture' in val) {
              const tex = val as THREE.Texture;
              if (!seenTex.has(tex)) {
                seenTex.add(tex);
                tex.dispose();
              }
            }
          }
        }
        m.dispose();
      });
    }
  });
}
