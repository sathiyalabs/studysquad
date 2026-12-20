'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { createDadoPanellingGeo } from '@/lib/three/dado-panelling';
import { createPierBookcase } from '@/lib/three/pier-bookcases';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  buildOutdoorCampusGroup,
  CAMPUS_OUTER_BOUNDS,
  detectCampusLandmark,
  findNearestCampusSeat,
  resolveOutdoorMovement,
} from '@/lib/three/campus-world';
import {
  buildCampusVehicleFleet,
  stepVehiclePhysics,
  type CampusVehicleRuntime,
} from '@/lib/three/campus-vehicles';
import {
  findNearestBookshelf,
  getBookById,
  ENGINEERING_BOOKS,
} from '@/config/engineering-books';
import { getAvatarAppearanceKey, getPerfumeById } from '@/config/wardrobe.config';
import type { BookLoanRecord } from '@/lib/library-books';
import {
  createConsentRequest,
  isConsentExpired,
  type SeatConsentRequest,
  type SeatConsentResponse,
} from '@/lib/seat-consent';
import { sfx } from '@/lib/sfx-engine';
import type {
  TableMediaConsentRequest,
  TableMediaVote,
} from '@/lib/table-media-consent';
import {
  applyWardrobeToHumanoid,
  clampGroundedWorldY,
  createHumanoidInstance,
  disposeObject3D,
  setHumanoidHeldBook,
  triggerPerfumeShimmer,
  updateHumanoidAnimation,
  type EmoteKind,
  type HumanoidAnimState,
  type HumanoidInstance,
} from '@/lib/three/humanoid-loader';
import {
  ALL_LIBRARY_TABLES,
  ARCHITECTURAL_PILLAR_COORDS,
  ATRIUM_OPENING,
  canGenderSitAtTable,
  computeCameraRelativeMove,
  findNearestLibraryDoor,
  findNearestLibrarySeat,
  FLOOR_HEIGHT,
  FLOOR_SPECS,
  getFloorFromY,
  getStaircaseCenterX,
  GRAND_HALL_BOUNDS,
  LIBRARY_DOORS,
  LIBRARY_STAIRCASES,
  resolveGrandLibraryMovement,
  tableSubjectName,
  VESTIBULE_BOUNDS,
  zoneLabel,
  type FloorIndex,
  type LibraryDoorSpec,
  type SeatAnchor,
} from '@/lib/three/library-architecture';
import { LIBRARY_3D_THEMES } from '@/lib/three/library-themes';
import { WEBGL_FAILED_EVENT } from '@/lib/library-view';
import { forceFullRendering, skipPostProcessing } from '@/lib/three/render-profile';
import { createPostFx, type PostFx } from '@/lib/three/post-fx';
import {
  createDustMotesShaderMaterial,
  createLampHaloShaderMaterial,
  createSeatBeaconShaderMaterial,
} from '@/lib/three/library-vfx';
import {
  createBookSpineAtlasTexture,
  createContactShadowTexture,
  configurePackedRoughnessAlpha,
  createHerringboneWalnutPbr,
  createPlaqueAtlasTexture,
  createSlattedOakPbr,
  createVeinedMarblePbr,
  createWarmPlasterPbr,
  createWovenRugPbr,
  createMedallionRugPbr,
  disposePbrTextureCache,
  getBrushedBrassNormalTexture,
  getSharedFabricAlbedoTexture,
  getSharedFabricNormalTexture,
} from '@/lib/three/pbr-textures';
import {
  createBullnoseStairTreadGeo,
  createChamferedTableGeo,
  createColumnCapitalLatheGeo,
  createRibbedPlanterPotGeo,
  createSculptedChairGeo,
  createSculptedFicusCanopyGeo,
  createSculptedLaptopMesh,
  createTurnedChairLegGeo,
  createTurnedLampLatheGeo,
  createTurnedTableLegGeo,
  createUnitDoorGlassPaneGeo,
  createUnitSculptedDoorLeafGeo,
} from '@/lib/three/sculpted-architecture';
import type { AvatarConfig, ThemeId, WorldPlayerState } from '@/lib/types';
import {
  createWorldSyncBridge,
  isWorldPlayerFresh,
  type TableScreenShareStatus,
} from '@/lib/world-sync';
import { LibraryMinimap, type MinimapLiveState } from '@/components/world/LibraryMinimap';

export type GraphicsTier = 'ultra-lite' | 'smooth' | '4k-studio';

export interface TableOccupancyInfo {
  tableId: string;
  floor: FloorIndex;
  floorLabel: string;
  tableNumber: number;
  label: string;
  subjectCode: string;
  zone: 'coed' | 'women' | 'men';
  members: WorldPlayerState[];
}

interface LibraryWorldProps {
  roomCode: string;
  themeId: ThemeId;
  graphicsTier?: GraphicsTier;
  localPlayer: {
    id: string;
    name: string;
    gmail: string;
    avatar: AvatarConfig;
    isSpeaking: boolean;
    subjectFocus?: string;
  };
  previewOnly?: boolean;
  previewJourneyRef?: React.MutableRefObject<number>;
  previewPointerRef?: React.MutableRefObject<{ x: number; y: number }>;
  enteringLibrary?: boolean;
  onSceneReady?: () => void;
  autoAcceptConsent?: boolean;
  lookbookOpen?: boolean;
  bookLoans?: Record<string, BookLoanRecord>;
  activeBookId?: string | null;
  lastAutoReturnedBookId?: string | null;
  onSeatChange?: (seat: SeatAnchor | null, tableMembers: WorldPlayerState[]) => void;
  onTablesUpdate?: (tables: TableOccupancyInfo[]) => void;
  onPresenceCountChange?: (onlineCount: number) => void;
  onInspectShelf?: (shelf: { shelfId: string; floor: FloorIndex; label: string }) => void;
  onBookLoansSync?: (loans: Record<string, BookLoanRecord>) => void;
  onMediaRequest?: (req: TableMediaConsentRequest) => void;
  onMediaVote?: (vote: TableMediaVote) => void;
  onMediaState?: (state: { tableId: string; youtubeUrl: string | null }) => void;
  onScreenShareState?: (state: TableScreenShareStatus) => void;
  worldBridgeRef?: React.MutableRefObject<ReturnType<typeof createWorldSyncBridge> | null>;
  externalStandTrigger?: number;
  externalGpsTarget?: { x: number; z: number; floor: FloorIndex; label: string } | null;
  externalTeleportFloor?: FloorIndex | null;
  onExpandBlueprint?: () => void;
}

interface ProjectedLabel {
  id: string;
  x: number;
  y: number;
  text: string;
  subtext?: string;
  isSpeaking?: boolean;
  kind: 'table' | 'player';
}

interface AnimatedDoorRig {
  spec: LibraryDoorSpec;
  frameW: number;
  frameH: number;
  leafW: number;
  instIdxLeft: number;
  instIdxRight: number;
  isOpen: boolean;
  manualOverride: boolean;
  swingSign: 1 | -1;
  angle: number;
  velocity: number;
}

export function LibraryWorld({
  roomCode,
  themeId,
  graphicsTier = 'smooth',
  localPlayer,
  previewOnly = false,
  previewJourneyRef,
  previewPointerRef,
  enteringLibrary = false,
  onSceneReady,
  autoAcceptConsent = false,
  lookbookOpen = false,
  bookLoans = {},
  activeBookId = null,
  lastAutoReturnedBookId = null,
  onSeatChange,
  onTablesUpdate,
  onPresenceCountChange,
  onInspectShelf,
  onBookLoansSync,
  onMediaRequest,
  onMediaVote,
  onMediaState,
  onScreenShareState,
  worldBridgeRef,
  externalStandTrigger = 0,
  externalGpsTarget = null,
  externalTeleportFloor = null,
  onExpandBlueprint,
}: LibraryWorldProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const localPlayerRef = useRef(localPlayer);
  const themeRef = useRef(LIBRARY_3D_THEMES[themeId]);
  const autoAcceptRef = useRef(autoAcceptConsent);
  const lookbookRef = useRef(lookbookOpen);
  const graphicsRef = useRef<GraphicsTier>(graphicsTier);
  const enteringRef = useRef(enteringLibrary);
  const onSceneReadyRef = useRef(onSceneReady);
  const bookLoansRef = useRef(bookLoans);
  const activeBookIdRef = useRef(activeBookId);
  useEffect(() => {
    enteringRef.current = enteringLibrary;
  }, [enteringLibrary]);
  useEffect(() => {
    onSceneReadyRef.current = onSceneReady;
  }, [onSceneReady]);
  const callbacksRef = useRef({
    onSeatChange,
    onTablesUpdate,
    onPresenceCountChange,
    onInspectShelf,
    onBookLoansSync,
    onMediaRequest,
    onMediaVote,
    onMediaState,
    onScreenShareState,
  });

  useEffect(() => {
    callbacksRef.current = {
      onSeatChange,
      onTablesUpdate,
      onPresenceCountChange,
      onInspectShelf,
      onBookLoansSync,
      onMediaRequest,
      onMediaVote,
      onMediaState,
      onScreenShareState,
    };
  }, [
    onSeatChange,
    onTablesUpdate,
    onPresenceCountChange,
    onInspectShelf,
    onBookLoansSync,
    onMediaRequest,
    onMediaVote,
    onMediaState,
    onScreenShareState,
  ]);

  const worldDivRef = useRef<HTMLDivElement | null>(null);
  const minimapLiveRef = useRef<MinimapLiveState>({
    floor: 0,
    playerX: 0,
    playerZ: 4.6,
    playerRotationY: Math.PI,
    otherPlayers: [],
    gpsTarget: null,
  });

  const [currentFloor, setCurrentFloor] = useState<FloorIndex>(0);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [nearestSeat, setNearestSeat] = useState<SeatAnchor | null>(null);
  const [nearestDoor, setNearestDoor] = useState<LibraryDoorSpec | null>(null);
  const [nearestShelf, setNearestShelf] = useState<{
    shelfId: string;
    floor: FloorIndex;
    label: string;
  } | null>(null);
  const [openDoorIds, setOpenDoorIds] = useState<string[]>([]);
  const [closedDoorIds, setClosedDoorIds] = useState<string[]>(() =>
    LIBRARY_DOORS.map((d) => d.id)
  );
  const [seatedAnchor, setSeatedAnchor] = useState<SeatAnchor | null>(null);
  const [waitingConsent, setWaitingConsent] = useState<SeatConsentRequest | null>(null);
  const [incomingConsent, setIncomingConsent] = useState<SeatConsentRequest | null>(null);
  const [zoneNotice, setZoneNotice] = useState<string | null>(null);
  const [gpsTarget, setGpsTarget] = useState<{
    x: number;
    z: number;
    floor: FloorIndex;
    label: string;
  } | null>(null);
  const [activeVehicle, setActiveVehicle] = useState<{
    id: string;
    name: string;
    kind: 'car' | 'bike';
  } | null>(null);
  const [nearestVehicle, setNearestVehicle] = useState<{
    id: string;
    name: string;
    kind: 'car' | 'bike';
  } | null>(null);
  const [isOutdoorZone, setIsOutdoorZone] = useState(false);
  const [campusLandmarkName, setCampusLandmarkName] = useState('The Library');

  const gpsTargetRef = useRef(gpsTarget);
  const nearestSeatRef = useRef(nearestSeat);
  const nearestDoorRef = useRef(nearestDoor);
  const nearestShelfRef = useRef(nearestShelf);
  const doorRigsRef = useRef<AnimatedDoorRig[]>([]);
  const closedDoorsSetRef = useRef<Set<string>>(new Set(LIBRARY_DOORS.map((d) => d.id)));
  const localInstRef = useRef<HumanoidInstance | null>(null);
  const activeVehicleRef = useRef<CampusVehicleRuntime | null>(null);
  const nearestVehicleRef = useRef<CampusVehicleRuntime | null>(null);
  const vehicleRuntimesRef = useRef<CampusVehicleRuntime[]>([]);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const maxAnisoRef = useRef(4);
  const prevPerfumeRef = useRef<string | undefined>(localPlayer.avatar.perfumeId);

  const interactiveBooksInstRef = useRef<THREE.InstancedMesh | null>(null);
  const interactiveBookBaseMatricesRef = useRef<THREE.Matrix4[]>([]);
  const deskBookMeshRef = useRef<THREE.Mesh | null>(null);
  const returnFxRef = useRef<{
    active: boolean;
    from: THREE.Vector3;
    to: THREE.Vector3;
    age: number;
  }>({
    active: false,
    from: new THREE.Vector3(),
    to: new THREE.Vector3(),
    age: 0,
  });

  const waitingConsentRef = useRef<{
    req: SeatConsentRequest;
    seat: SeatAnchor;
  } | null>(null);

  useEffect(() => {
    localPlayerRef.current = localPlayer;
    const inst = localInstRef.current;
    if (inst) {
      const nextKey = getAvatarAppearanceKey(localPlayer.avatar);
      if (inst.appliedAppearanceKey !== nextKey) {
        applyWardrobeToHumanoid(inst, localPlayer.avatar, maxAnisoRef.current);
      }
      if (
        localPlayer.avatar.perfumeId &&
        localPlayer.avatar.perfumeId !== prevPerfumeRef.current
      ) {
        prevPerfumeRef.current = localPlayer.avatar.perfumeId;
        const scent = getPerfumeById(localPlayer.avatar.perfumeId);
        if (scent) {
          triggerPerfumeShimmer(inst, scent.shimmerHex);
        }
      }
    }
  }, [localPlayer]);

  // Sync physical shelf book gaps & carried hand book cleanly when loans change
  useEffect(() => {
    bookLoansRef.current = bookLoans;
    const instMesh = interactiveBooksInstRef.current;
    const baseMatrices = interactiveBookBaseMatricesRef.current;
    if (instMesh && baseMatrices.length === ENGINEERING_BOOKS.length) {
      const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
      ENGINEERING_BOOKS.forEach((book, idx) => {
        const isCheckedOut = Boolean(bookLoans[book.id]);
        instMesh.setMatrixAt(idx, isCheckedOut ? zeroMat : baseMatrices[idx]);
      });
      instMesh.instanceMatrix.needsUpdate = true;
    }
  }, [bookLoans]);

  useEffect(() => {
    activeBookIdRef.current = activeBookId;
    if (localInstRef.current) {
      const spec = activeBookId ? getBookById(activeBookId) : undefined;
      setHumanoidHeldBook(localInstRef.current, spec ? spec.spineColor : null);
    }
  }, [activeBookId]);

  const simRef = useRef({
    x: 0,
    y: 0,
    // Spawn in the centre aisle, so the camera frames the student and the far tables
    // instead of sitting behind the lamp on table 5.
    z: 0.8,
    vx: 0,
    vz: 0,
    rotationY: Math.PI,
    camYaw: 0,
    camPitch: 0.16,
    camDist: 4.8,
    isDragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
    state: 'idle' as HumanoidAnimState,
    emote: 'none' as EmoteKind,
    emoteUntil: 0,
    seatedAnchor: null as SeatAnchor | null,
    remotePlayers: new Map<string, WorldPlayerState>(),
    keys: new Set<string>(),
    lastPublishMs: 0,
    lastPublishedStateKey: '',
    shockwave: { active: false, x: 0, y: 0, z: 0, age: 0 },
  });

  // Trigger golden dust arc particle VFX when an untouched book auto-returns to shelf
  useEffect(() => {
    if (!lastAutoReturnedBookId) return;
    const spec = getBookById(lastAutoReturnedBookId);
    if (!spec) return;
    const pos = simRef.current;
    const shelfX = spec.shelfId.includes('west') ? -13.6 : 13.6;
    const shelfZ = spec.shelfId.includes('south') ? 5.4 : -5.4;
    const shelfY = spec.floor * FLOOR_HEIGHT + 1.4;
    returnFxRef.current = {
      active: true,
      from: new THREE.Vector3(pos.x, pos.y + 0.85, pos.z),
      to: new THREE.Vector3(shelfX, shelfY, shelfZ),
      age: 0,
    };
  }, [lastAutoReturnedBookId]);

  useEffect(() => {
    themeRef.current = LIBRARY_3D_THEMES[themeId];
  }, [themeId]);

  useEffect(() => {
    graphicsRef.current = graphicsTier;
    const renderer = rendererRef.current;
    if (renderer) {
      const isSoft = !forceFullRendering() && !skipPostProcessing() && typeof navigator !== 'undefined' && Boolean(navigator.webdriver);
      const cap =
        previewOnly && isSoft
          ? 0.6
          : isSoft && graphicsTier === 'ultra-lite'
            ? 0.65
            : isSoft
              ? 0.9
              : graphicsTier === 'ultra-lite'
                ? 1.0
                : graphicsTier === '4k-studio'
                  ? 2.0
                  : 1.5;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
      renderer.shadowMap.enabled = graphicsTier !== 'ultra-lite' && !isSoft;
    }
  }, [graphicsTier, previewOnly]);

  useEffect(() => {
    gpsTargetRef.current = gpsTarget;
    minimapLiveRef.current.gpsTarget = gpsTarget;
  }, [gpsTarget]);

  useEffect(() => {
    autoAcceptRef.current = autoAcceptConsent;
  }, [autoAcceptConsent]);

  useEffect(() => {
    lookbookRef.current = lookbookOpen;
  }, [lookbookOpen]);

  useEffect(() => {
    nearestSeatRef.current = nearestSeat;
  }, [nearestSeat]);

  useEffect(() => {
    nearestDoorRef.current = nearestDoor;
  }, [nearestDoor]);

  useEffect(() => {
    nearestShelfRef.current = nearestShelf;
  }, [nearestShelf]);

  useEffect(() => {
    if (externalGpsTarget) {
      queueMicrotask(() => setGpsTarget(externalGpsTarget));
    }
  }, [externalGpsTarget]);

  const bridgeRef = useRef<ReturnType<typeof createWorldSyncBridge> | null>(null);

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    hemi: THREE.HemisphereLight;
    sun: THREE.DirectionalLight;
    deskLamps: THREE.PointLight[];
    particles: THREE.Points;
    floorMats: THREE.MeshStandardMaterial[];
    wallMat: THREE.MeshStandardMaterial;
    seatRing: THREE.Mesh;
    shockRing: THREE.Mesh;
    gpsLine: THREE.Line;
  } | null>(null);

  const syncDoorStatusState = useCallback(() => {
    const openIds: string[] = [];
    const closedIds: string[] = [];
    const nextClosed = new Set<string>();
    doorRigsRef.current.forEach((r) => {
      if (r.isOpen) {
        openIds.push(r.spec.id);
      } else {
        closedIds.push(r.spec.id);
        nextClosed.add(r.spec.id);
      }
    });
    closedDoorsSetRef.current = nextClosed;
    setOpenDoorIds(openIds);
    setClosedDoorIds(closedIds);
  }, []);

  const toggleDoorById = useCallback(
    (doorId: string) => {
      const rig = doorRigsRef.current.find((r) => r.spec.id === doorId);
      if (!rig) return;
      rig.manualOverride = true;
      rig.isOpen = !rig.isOpen;
      sfx.playDoorLatch();
      syncDoorStatusState();
    },
    [syncDoorStatusState]
  );

  const commitSeat = useCallback((seat: SeatAnchor) => {
    const sim = simRef.current;
    sim.x = seat.seatX;
    sim.y = seat.seatY;
    sim.z = seat.seatZ;
    sim.vx = 0;
    sim.vz = 0;
    sim.rotationY = seat.facingAngle;
    sim.state = 'seated';
    sim.seatedAnchor = seat;
    setSeatedAnchor(seat);
    setWaitingConsent(null);
    waitingConsentRef.current = null;
    setGpsTarget(null);
    sfx.playSitSound();
    sfx.playTableJoinChime();
    sim.lastPublishMs = 0;
    sim.shockwave = { active: true, x: sim.x, y: sim.y, z: sim.z, age: 0 };
  }, []);

  const standUp = useCallback(() => {
    const sim = simRef.current;
    if (sim.state !== 'seated' || !sim.seatedAnchor) return;
    sim.x = sim.seatedAnchor.standX;
    sim.z = sim.seatedAnchor.standZ;
    sim.y = sim.seatedAnchor.seatY;
    sim.state = 'idle';
    sim.seatedAnchor = null;
    setSeatedAnchor(null);
    sfx.playStandSound();
    sim.lastPublishMs = 0;
    sim.shockwave = { active: true, x: sim.x, y: sim.y, z: sim.z, age: 0 };
    callbacksRef.current.onSeatChange?.(null, []);
  }, []);

  const attemptInteractE = useCallback(
    (targetSeat?: SeatAnchor | null) => {
      const sim = simRef.current;
      if (sim.state === 'seated') {
        standUp();
        return;
      }

      if (activeVehicleRef.current) {
        const v = activeVehicleRef.current;
        activeVehicleRef.current = null;
        setActiveVehicle(null);
        sfx.stopVehiclePurr();
        sfx.playStandSound();
        const exitX = v.x + Math.cos(v.yaw) * 1.75;
        const exitZ = v.z - Math.sin(v.yaw) * 1.75;
        const resolvedExit = resolveOutdoorMovement(v.x, v.z, exitX - v.x, exitZ - v.z, 0.34);
        sim.x = resolvedExit.x;
        sim.y = 0;
        sim.z = resolvedExit.z;
        sim.vx = 0;
        sim.vz = 0;
        if (localInstRef.current) {
          localInstRef.current.root.visible = true;
          localInstRef.current.root.rotation.z = 0;
        }
        return;
      }

      if (nearestVehicleRef.current) {
        const v = nearestVehicleRef.current;
        activeVehicleRef.current = v;
        v.speed = 0;
        sim.vx = 0;
        sim.vz = 0;
        setActiveVehicle({ id: v.spec.id, name: v.spec.name, kind: v.spec.kind });
        sfx.playSitSound();
        return;
      }

      const seatToTake = targetSeat ?? nearestSeatRef.current;
      if (seatToTake) {
        const lp = localPlayerRef.current;
        const zoneCheck = canGenderSitAtTable(lp.avatar.gender, seatToTake.zone);
        if (!zoneCheck.allowed) {
          setZoneNotice(zoneCheck.reason);
          setTimeout(() => setZoneNotice(null), 4500);
          return;
        }

        // Only real live human players seated at this table are queried for consent
        const seatedAtTarget = Array.from(sim.remotePlayers.values()).filter(
          (p) => p.state === 'seated' && p.tableId === seatToTake.tableId
        );

        if (seatedAtTarget.length === 0) {
          commitSeat(seatToTake);
          return;
        }

        const req = createConsentRequest({
          tableId: seatToTake.tableId,
          floorLabel: seatToTake.floorLabel,
          tableNumber: seatToTake.tableNumber,
          seatIndex: seatToTake.seatIndex,
          requesterId: lp.id,
          requesterName: lp.name,
          requesterGender: lp.avatar.gender,
        });
        setWaitingConsent(req);
        waitingConsentRef.current = { req, seat: seatToTake };
        bridgeRef.current?.sendConsentRequest(req);
        return;
      }

      // Near a bookcase? Open Engineering Shelf Picker
      if (nearestShelfRef.current) {
        sfx.playUiClick();
        callbacksRef.current.onInspectShelf?.(nearestShelfRef.current);
        return;
      }

      const nearDoor = nearestDoorRef.current;
      if (nearDoor) {
        toggleDoorById(nearDoor.id);
      }
    },
    [commitSeat, standUp, toggleDoorById]
  );

  const handleRespondConsent = useCallback(
    (decision: 'allow' | 'decline') => {
      if (!incomingConsent) return;
      const lp = localPlayerRef.current;
      const response: SeatConsentResponse = {
        requestId: incomingConsent.id,
        tableId: incomingConsent.tableId,
        requesterId: incomingConsent.requesterId,
        responderId: lp.id,
        responderName: lp.name,
        decision,
      };
      bridgeRef.current?.sendConsentResponse(response);
      setIncomingConsent(null);
      sfx.playUiClick();
    },
    [incomingConsent]
  );

  useEffect(() => {
    if (!waitingConsent) return;
    const id = window.setInterval(() => {
      if (isConsentExpired(waitingConsent)) {
        setWaitingConsent(null);
        waitingConsentRef.current = null;
        setZoneNotice("Seat request wasn't accepted — try another open table on the minimap.");
        setTimeout(() => setZoneNotice(null), 4500);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [waitingConsent]);

  useEffect(() => {
    if (externalStandTrigger > 0 && simRef.current.state === 'seated') {
      queueMicrotask(() => standUp());
    }
  }, [externalStandTrigger, standUp]);

  useEffect(() => {
    if (externalTeleportFloor === null || externalTeleportFloor === undefined) return;
    const sim = simRef.current;
    if (sim.state === 'seated') {
      queueMicrotask(() => standUp());
    }
    sim.x = -4.2;
    sim.z = -4.8;
    sim.y = externalTeleportFloor * FLOOR_HEIGHT;
    sim.shockwave = { active: true, x: sim.x, y: sim.y, z: sim.z, age: 0 };
    sfx.playUiClick();
  }, [externalTeleportFloor, standUp]);

  // Apply 8-Theme architectural atmosphere without washing out contrast
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const t = LIBRARY_3D_THEMES[themeId];
    if (refs.scene.background instanceof THREE.Color) {
      refs.scene.background = new THREE.Color('#11192C');
    }
    refs.scene.fog = new THREE.FogExp2('#161311', Math.min(0.016, t.fogDensity + 0.004));
    refs.hemi.color.set('#FFEBD2');
    refs.hemi.groundColor.set('#1C1612');
    refs.hemi.intensity = refs.sun.castShadow ? 0.5 : 0.48;
    refs.sun.color.set('#FFD3A0');
    refs.sun.intensity = refs.sun.castShadow ? 3.1 : 1.2;
    refs.deskLamps.forEach((l) => {
      l.color.set('#FFBE73');
      l.intensity = 1.05;
    });
    (refs.particles.material as THREE.PointsMaterial).color.set('#F5DEB3');
    (refs.seatRing.material as THREE.MeshBasicMaterial).color.set('#D4AF6E');
    (refs.shockRing.material as THREE.MeshBasicMaterial).color.set('#D4AF6E');
  }, [themeId]);

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      // No usable WebGL here: hand over to the 2D view instead of leaving a blank screen.
      window.dispatchEvent(new CustomEvent(WEBGL_FAILED_EVENT));
      return;
    }
    rendererRef.current = renderer;

    const width = mountEl.clientWidth || window.innerWidth;
    const height = mountEl.clientHeight || window.innerHeight;
    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    maxAnisoRef.current = maxAniso;

    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugExt
      ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const isSoftwareWebGL =
      !forceFullRendering() && !skipPostProcessing() &&
      (/SwiftShader|llvmpipe|Software/i.test(rendererStr) ||
        (typeof navigator !== 'undefined' && Boolean(navigator.webdriver)));

    const tierCap =
      previewOnly && isSoftwareWebGL
        ? 0.6
        : isSoftwareWebGL && graphicsRef.current === 'ultra-lite'
          ? 0.65
          : isSoftwareWebGL
            ? 0.9
            : graphicsRef.current === 'ultra-lite'
              ? 1.0
              : graphicsRef.current === '4k-studio'
                ? 2.0
                : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tierCap));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = graphicsRef.current !== 'ultra-lite' && !isSoftwareWebGL;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const t0 = themeRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#11192C');
    scene.fog = new THREE.FogExp2('#161311', Math.min(0.016, t0.fogDensity + 0.004));

    // Immediate room fallback, upgraded asynchronously by the CC0 golden-hour HDRI.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    let activeEnvRT = pmrem.fromScene(roomEnv, 0.04);
    let activeSkyTex: THREE.Texture | null = null;
    scene.environment = activeEnvRT.texture;
    scene.environmentIntensity = 0.58;
    roomEnv.dispose();
    pmrem.dispose();

    new RGBELoader().load(
      '/textures/hdr/bambanani_sunset_1k.hdr',
      (skyTex) => {
        if (disposed) {
          skyTex.dispose();
          return;
        }
        skyTex.mapping = THREE.EquirectangularReflectionMapping;
        skyTex.colorSpace = THREE.LinearSRGBColorSpace;
        activeSkyTex = skyTex;
        scene.background = skyTex;
        scene.backgroundBlurriness = isSoftwareWebGL ? 0 : 0.02;
        scene.backgroundIntensity = 0.9;

        const envGen = new THREE.PMREMGenerator(renderer);
        envGen.compileEquirectangularShader();
        const nextEnvRT = envGen.fromEquirectangular(skyTex);
        envGen.dispose();
        const prevRT = activeEnvRT;
        activeEnvRT = nextEnvRT;
        scene.environment = activeEnvRT.texture;
        scene.environmentIntensity = 0.65;
        prevRT.dispose();
      },
      undefined,
      () => undefined
    );

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 88);
    camera.position.set(0, 2.4, 5.8);

    // Cinema Golden-Hour & Warm Lamp Architectural Contrast Lighting
    const hemi = new THREE.HemisphereLight('#FFEBD2', '#443225', 0.72);
    scene.add(hemi);

    // Low golden-hour sun from the north-west, so it pours through the tall north
    // windows and lays long window shafts across the floor. When real shadows are
    // available the walls block it, so it can be much stronger without washing out.
    const sunCastsShadow = graphicsRef.current !== 'ultra-lite' && !isSoftwareWebGL;
    const sun = new THREE.DirectionalLight('#FFD3A0', sunCastsShadow ? 3.1 : 1.2);
    sun.position.set(-7, 10.5, -19);
    sun.castShadow = sunCastsShadow;
    if (sunCastsShadow) hemi.intensity = 0.5;
    const shadowSize =
      graphicsRef.current === 'ultra-lite' ? 1024 : graphicsRef.current === '4k-studio' ? 4096 : 2048;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 48;
    sun.shadow.camera.left = -19;
    sun.shadow.camera.right = 19;
    sun.shadow.camera.top = 17;
    sun.shadow.camera.bottom = -17;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.025;
    scene.add(sun);

    // CC0 Poly Haven 1K PBR sets shared across the active library and campus surfaces.
    const europeanOakPbr = createHerringboneWalnutPbr(maxAniso);
    const walnutPbr = createSlattedOakPbr(maxAniso);
    const warmPlasterPbr = createWarmPlasterPbr(maxAniso);
    const rugPbr = createWovenRugPbr(maxAniso);
    const travertinePbr = createVeinedMarblePbr(maxAniso);
    const sharedFabricNor = getSharedFabricNormalTexture(maxAniso);
    const sharedFabricAlbedo = getSharedFabricAlbedoTexture(maxAniso);
    const bookAtlasTex = createBookSpineAtlasTexture(maxAniso);
    const contactShadowTex = createContactShadowTexture();

    const floorMats: THREE.MeshStandardMaterial[] = [];
    const oakFloorMat = new THREE.MeshStandardMaterial({
      map: europeanOakPbr.map,
      normalMap: europeanOakPbr.normalMap,
      roughnessMap: europeanOakPbr.roughnessMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      // Honey-toned oak: the photo alone reads pale and flat under warm light.
      color: new THREE.Color('#C7A98A'),
      roughness: 0.72,
      metalness: 0.02,
    });
    configurePackedRoughnessAlpha(oakFloorMat);
    floorMats.push(oakFloorMat);

    const wallMat = new THREE.MeshStandardMaterial({
      map: warmPlasterPbr.map,
      normalMap: warmPlasterPbr.normalMap,
      roughnessMap: warmPlasterPbr.roughnessMap,
      color: new THREE.Color('#E4D6C4'),
      roughness: 0.9,
      metalness: 0.01,
    });
    configurePackedRoughnessAlpha(wallMat);
    const oakFurnitureMat = new THREE.MeshStandardMaterial({
      map: walnutPbr.map,
      normalMap: walnutPbr.normalMap,
      roughnessMap: walnutPbr.roughnessMap,
      color: new THREE.Color('#B8967A'),
      roughness: 0.46,
      metalness: 0.04,
    });
    configurePackedRoughnessAlpha(oakFurnitureMat);
    // Darker oiled walnut for the wall panelling, so it reads as wood and not as a painted stripe.
    const walnutDadoMat = new THREE.MeshStandardMaterial({
      map: walnutPbr.map,
      normalMap: walnutPbr.normalMap,
      roughnessMap: walnutPbr.roughnessMap,
      color: new THREE.Color('#5E4332'),
      roughness: 0.52,
      metalness: 0.02,
    });
    configurePackedRoughnessAlpha(walnutDadoMat);
    const dadoGeo = createDadoPanellingGeo(29.3, 0.62, [{ from: -2.05, to: 2.05 }]);
    // Four bookcase variants (different book runs) for the piers between the north windows.
    const pierXs = [-7.8, -2.6, 2.6, 7.8];
    const pierBookcases = pierXs.map((_, i) => createPierBookcase(1.72, 3.3, 0.34, i + 1));
    const pierBookMat = new THREE.MeshStandardMaterial({ roughness: 0.74, metalness: 0.0 });
    const unitBookGeo = new THREE.BoxGeometry(1, 1, 1);
    const doorWoodBrassMat = new THREE.MeshStandardMaterial({
      map: walnutPbr.map,
      vertexColors: true,
      roughness: 0.42,
      metalness: 0.14,
    });
    const doorGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdce9f5,
      transparent: true,
      opacity: 0.28,
      roughness: 0.06,
      metalness: 0.08,
      reflectivity: 0.9,
      envMapIntensity: 1.45,
      depthWrite: false,
    });
    const alabasterCeilingMat = new THREE.MeshStandardMaterial({
      color: 0xe2dad0,
      roughness: 0.9,
      metalness: 0.0,
    });
    const matteIronMat = new THREE.MeshStandardMaterial({
      color: 0x1c1b1a,
      roughness: 0.5,
      metalness: 0.74,
    });
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xc8a464,
      roughness: 0.24,
      metalness: 0.88,
      envMapIntensity: 1.25,
      normalMap: getBrushedBrassNormalTexture(maxAniso),
      normalScale: new THREE.Vector2(0.24, 0.24),
    });
    const chairFabricMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: sharedFabricAlbedo,
      normalMap: sharedFabricNor,
      roughnessMap: sharedFabricAlbedo,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.82,
      sheen: 0.38,
      sheenRoughness: 0.66,
      sheenColor: new THREE.Color('#EAE0D0'),
      metalness: 0.02,
    });
    configurePackedRoughnessAlpha(chairFabricMat);
    const rugMat = new THREE.MeshStandardMaterial({
      map: rugPbr.map,
      normalMap: rugPbr.normalMap,
      roughnessMap: rugPbr.roughnessMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.94,
      metalness: 0.0,
    });
    configurePackedRoughnessAlpha(rugMat);
    const medallionRugPbr = createMedallionRugPbr(maxAniso);
    const medallionRugMat = new THREE.MeshStandardMaterial({
      // No normal map of its own: the woven detail is in the colour map, and one fewer
      // texture keeps the hall inside its GPU memory budget.
      map: medallionRugPbr.map,
      roughnessMap: medallionRugPbr.roughnessMap,
      roughness: 0.95,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    configurePackedRoughnessAlpha(medallionRugMat);
    const foliageMat = new THREE.MeshStandardMaterial({
      color: 0x2a4b34,
      roughness: 0.68,
      metalness: 0.02,
    });
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    // Low-roughness architectural window glass (lightweight transparent pass on software renderers)
    const winMat = isSoftwareWebGL
      ? new THREE.MeshBasicMaterial({
          color: 0xe6f2fa,
          transparent: true,
          opacity: 0.08,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xe6f2fa,
          transparent: true,
          opacity: 0.14,
          roughness: 0.05,
          metalness: 0.08,
          reflectivity: 0.92,
          depthWrite: false,
        });

    const deskLamps: THREE.PointLight[] = [];

    // Active-floor groups keep rendering limited to the player floor and adjacent levels.
    const floorGroups: THREE.Group[] = FLOOR_SPECS.map(() => {
      const g = new THREE.Group();
      scene.add(g);
      return g;
    });
    const stairGroups: THREE.Group[] = LIBRARY_STAIRCASES.map(() => {
      const g = new THREE.Group();
      scene.add(g);
      return g;
    });

    const addInstancedTo = (
      target: THREE.Group | THREE.Scene,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      matrices: THREE.Matrix4[],
      opts?: { colors?: THREE.Color[]; castShadow?: boolean; receiveShadow?: boolean }
    ) => {
      if (matrices.length === 0) return null;
      const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
      inst.castShadow = Boolean(opts?.castShadow);
      inst.receiveShadow = opts?.receiveShadow ?? true;
      matrices.forEach((m, i) => {
        inst.setMatrixAt(i, m);
        if (opts?.colors?.[i]) inst.setColorAt(i, opts.colors[i]);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      target.add(inst);
      return inst;
    };

    const addMergedBatchTo = (
      target: THREE.Group | THREE.Scene,
      parts: { geo: THREE.BufferGeometry; matrices: THREE.Matrix4[] }[],
      prebuilt: THREE.BufferGeometry[],
      mat: THREE.Material,
      opts?: { castShadow?: boolean; receiveShadow?: boolean }
    ) => {
      const normalized: THREE.BufferGeometry[] = [];
      const pushNorm = (g: THREE.BufferGeometry) => {
        const ng = g.index ? g.toNonIndexed() : g.clone();
        if (!ng.getAttribute('uv')) {
          const count = ng.getAttribute('position').count;
          ng.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
        }
        normalized.push(ng);
      };
      prebuilt.forEach((g) => pushNorm(g));
      parts.forEach(({ geo, matrices }) => {
        const base = geo.index ? geo.toNonIndexed() : geo;
        matrices.forEach((m) => {
          const cloned = base.clone();
          cloned.applyMatrix4(m);
          pushNorm(cloned);
        });
      });
      if (normalized.length === 0) return;
      const merged = mergeGeometries(normalized, false);
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = Boolean(opts?.castShadow);
      mesh.receiveShadow = opts?.receiveShadow ?? true;
      target.add(mesh);
    };

    // Per-floor geometry/matrix builders so hidden floors cull 100% of their GPU calls
    const dummy = new THREE.Object3D();
    interface FloorBuilder {
      decorBooks: { matrix: THREE.Matrix4; color: THREE.Color }[];
      cols: THREE.Matrix4[];
      colCaps: THREE.Matrix4[];
      wainscot: THREE.Matrix4[];
      beams: THREE.Matrix4[];
      rugs: THREE.Matrix4[];
      pots: THREE.Matrix4[];
      leaves: THREE.Matrix4[];
      shelfFrames: THREE.Matrix4[];
      shelfPlanks: THREE.Matrix4[];
      windows: THREE.Matrix4[];
      mullions: THREE.Matrix4[];
      balusterPosts: THREE.Matrix4[];
      tableTops: THREE.Matrix4[];
      tableLegs: THREE.Matrix4[];
      tablePlaques: { matrix: THREE.Matrix4; color: THREE.Color }[];
      deskBlotters: { matrix: THREE.Matrix4; color: THREE.Color }[];
      lamps: THREE.Matrix4[];
      chairs: THREE.Matrix4[];
      chairColors: THREE.Color[];
      chairLegs: THREE.Matrix4[];
      openBooks: THREE.Matrix4[];
      closedBooks: { matrix: THREE.Matrix4; color: THREE.Color }[];
      upperSlabs: THREE.Matrix4[];
      balconyCaps: THREE.Matrix4[];
      doorPosts: THREE.Matrix4[];
      doorLintels: THREE.Matrix4[];
      doorWings: THREE.Matrix4[];
      plaqueGeos: THREE.BufferGeometry[];
      contactShadows: THREE.Matrix4[];
      lampHalos: THREE.Matrix4[];
    }
    const perFloor: FloorBuilder[] = FLOOR_SPECS.map(() => ({
      decorBooks: [],
      cols: [],
      colCaps: [],
      wainscot: [],
      beams: [],
      rugs: [],
      pots: [],
      leaves: [],
      shelfFrames: [],
      shelfPlanks: [],
      windows: [],
      mullions: [],
      balusterPosts: [],
      tableTops: [],
      tableLegs: [],
      tablePlaques: [],
      deskBlotters: [],
      lamps: [],
      chairs: [],
      chairColors: [],
      chairLegs: [],
      openBooks: [],
      closedBooks: [],
      upperSlabs: [],
      balconyCaps: [],
      doorPosts: [],
      doorLintels: [],
      doorWings: [],
      plaqueGeos: [],
      contactShadows: [],
      lampHalos: [],
    }));
    const pushShadow = (flIdx: FloorIndex, x: number, fy: number, z: number, sx: number, sz: number) => {
      dummy.position.set(x, fy + 0.005, z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(sx, sz, 1);
      dummy.updateMatrix();
      perFloor[flIdx].contactShadows.push(dummy.matrix.clone());
    };

    // Refined Quiet-Luxury Academic Cloth/Leather Book Palette
    const decorBookPalette = [
      new THREE.Color('#1D2F47'), // Oxford Navy
      new THREE.Color('#5C1F26'), // Burgundy
      new THREE.Color('#1C3D2E'), // Forest Green
      new THREE.Color('#8C6B4A'), // Warm Buckram Tan
      new THREE.Color('#2E333B'), // Charcoal
      new THREE.Color('#D8CEBE'), // Ivory
      new THREE.Color('#7A2E2A'), // Madder red
      new THREE.Color('#A9814F'), // Ochre buckram
      new THREE.Color('#3C4F6B'), // Slate blue
      new THREE.Color('#B5652E'), // Rust
    ];

    // Perimeter Architectural Limestone Plaster Walls + Open North Window Bays + Exterior Terrace Balustrades
    const totalWallH = FLOOR_HEIGHT * FLOOR_SPECS.length;
    const northZ = GRAND_HALL_BOUNDS.minZ - 0.5;
    const southZ = GRAND_HALL_BOUNDS.maxZ + 0.5;
    const wallGeos: { x: number; y: number; z: number; w: number; h: number; d: number }[] = [
      // South wall carved around the 3.4m x 3.1m Grand Entrance oak-and-glass double doors
      { x: -8.35, y: totalWallH / 2, z: southZ, w: 13.3, h: totalWallH, d: 0.3 },
      { x: 8.35, y: totalWallH / 2, z: southZ, w: 13.3, h: totalWallH, d: 0.3 },
      { x: 0, y: (3.1 + totalWallH) / 2, z: southZ, w: 3.4, h: totalWallH - 3.1, d: 0.3 },
      // Architectural South Entrance Vestibule side walls & sunny courtyard piers (z: 11.2 -> 15.6)
      { x: -3.55, y: FLOOR_HEIGHT / 2, z: 13.4, w: 0.3, h: FLOOR_HEIGHT, d: 4.5 },
      { x: 3.55, y: FLOOR_HEIGHT / 2, z: 13.4, w: 0.3, h: FLOOR_HEIGHT, d: 4.5 },
      { x: -2.65, y: FLOOR_HEIGHT / 2, z: 15.6, w: 2.0, h: FLOOR_HEIGHT, d: 0.32 },
      { x: 2.65, y: FLOOR_HEIGHT / 2, z: 15.6, w: 2.0, h: FLOOR_HEIGHT, d: 0.32 },
      { x: 0, y: 3.78, z: 15.6, w: 3.4, h: 1.24, d: 0.32 },
      { x: GRAND_HALL_BOUNDS.minX - 0.5, y: totalWallH / 2, z: 0, w: 0.3, h: totalWallH, d: 23 },
      { x: GRAND_HALL_BOUNDS.maxX + 0.5, y: totalWallH / 2, z: 0, w: 0.3, h: totalWallH, d: 23 },
      // North Masonry Piers flanking the 5 open window bays (wx = -10.4, -5.2, 0, 5.2, 10.4; span +-1.6)
      { x: -13.575, y: totalWallH / 2, z: northZ, w: 3.15, h: totalWallH, d: 0.34 },
      { x: -7.8, y: totalWallH / 2, z: northZ, w: 2.0, h: totalWallH, d: 0.34 },
      { x: -2.6, y: totalWallH / 2, z: northZ, w: 2.0, h: totalWallH, d: 0.34 },
      { x: 2.6, y: totalWallH / 2, z: northZ, w: 2.0, h: totalWallH, d: 0.34 },
      { x: 7.8, y: totalWallH / 2, z: northZ, w: 2.0, h: totalWallH, d: 0.34 },
      { x: 13.575, y: totalWallH / 2, z: northZ, w: 3.15, h: totalWallH, d: 0.34 },
    ];
    FLOOR_SPECS.forEach((fs) => {
      const fy = fs.y;
      // North wall lower sill spandrels (0..0.65) and top lintels (3.65..FLOOR_HEIGHT)
      wallGeos.push({ x: 0, y: fy + 0.325, z: northZ, w: 30, h: 0.65, d: 0.34 });
      wallGeos.push({ x: 0, y: fy + 4.025, z: northZ, w: 30, h: 0.75, d: 0.34 });
      // Exterior Limestone Terrace Floor Ledge & Classical Stone Balustrade outside North Windows
      wallGeos.push({ x: 0, y: fy + 0.04, z: northZ - 0.55, w: 28.5, h: 0.14, d: 1.05 });
      wallGeos.push({ x: 0, y: fy + 0.88, z: northZ - 0.96, w: 28.0, h: 0.09, d: 0.16 });
      for (let bx = -12.6; bx <= 12.61; bx += 1.4) {
        wallGeos.push({ x: bx, y: fy + 0.48, z: northZ - 0.96, w: 0.1, h: 0.72, d: 0.1 });
      }
      // Carved Exterior Limestone Window Sills under each bay
      for (let i = -2; i <= 2; i++) {
        wallGeos.push({ x: i * 5.2, y: fy + 0.63, z: northZ - 0.14, w: 3.55, h: 0.12, d: 0.48 });
      }
    });
    LIBRARY_DOORS.forEach((dSpec) => {
      if (dSpec.kind !== 'floor-portal') return;
      const frameW = dSpec.halfWidth * 2;
      const wingStartX = dSpec.x < 0 ? GRAND_HALL_BOUNDS.minX - 0.35 : dSpec.x + frameW / 2 + 0.18;
      const wingEndX = dSpec.x < 0 ? dSpec.x - frameW / 2 - 0.18 : GRAND_HALL_BOUNDS.maxX + 0.35;
      const wingW = Math.max(0.4, wingEndX - wingStartX);
      wallGeos.push({
        x: (wingStartX + wingEndX) / 2,
        y: dSpec.y + FLOOR_HEIGHT / 2,
        z: dSpec.z,
        w: wingW,
        h: FLOOR_HEIGHT,
        d: 0.24,
      });
    });
    const wallsMerged = mergeGeometries(
      wallGeos.map((wl) => {
        const g = new THREE.BoxGeometry(wl.w, wl.h, wl.d);
        g.translate(wl.x, wl.y, wl.z);
        return g;
      })
    );
    if (wallsMerged) {
      const mesh = new THREE.Mesh(wallsMerged, wallMat);
      mesh.receiveShadow = true;
      mesh.castShadow = sunCastsShadow;
      scene.add(mesh);
    }

    // Build Connected Outdoor Global Campus + Drivable Vehicle Fleet
    const travertineMat = new THREE.MeshStandardMaterial({
      map: travertinePbr.map,
      normalMap: travertinePbr.normalMap,
      roughnessMap: travertinePbr.roughnessMap,
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.02,
    });
    configurePackedRoughnessAlpha(travertineMat);
    const outdoorCampus = buildOutdoorCampusGroup({
      oakMat: oakFloorMat,
      walnutMat: oakFurnitureMat,
      stoneMat: travertineMat,
      wallMat,
      brassMat,
      glassMat: doorGlassMat,
      chairSeatMat: chairFabricMat,
      shadowTex: contactShadowTex,
    });
    scene.add(outdoorCampus.group);

    const vehicleFleet = buildCampusVehicleFleet();
    vehicleRuntimesRef.current = vehicleFleet.runtimes;
    scene.add(vehicleFleet.fleetGroup);

    // Track 64 exact interactive Engineering Book Slot Transforms (8x8 UV Atlas)
    const interactiveBookMatrices: THREE.Matrix4[] = new Array(ENGINEERING_BOOKS.length);
    const interactiveUvOffsets = new Float32Array(ENGINEERING_BOOKS.length * 4);

    // Populate each floor builder from the shared floor specification.
    FLOOR_SPECS.forEach((fSpec) => {
      const fy = fSpec.y;
      const fb = perFloor[fSpec.index];
      const fg = floorGroups[fSpec.index];

      if (fSpec.index === 0) {
        const ground = new THREE.Mesh(new THREE.BoxGeometry(30, 0.25, 22.8), oakFloorMat);
        ground.position.set(0, fy - 0.125, 0);
        ground.receiveShadow = true;
        fg.add(ground);

        // Connected South Entrance Vestibule oak floor + coffered ceiling + sunlit courtyard windows
        const vestFloor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.25, 4.6), oakFloorMat);
        vestFloor.position.set(0, fy - 0.125, 13.4);
        vestFloor.receiveShadow = true;
        fg.add(vestFloor);

        // Round medallion rug under the chandelier, so the open atrium reads as a place to gather.
        const medallion = new THREE.Mesh(new THREE.CircleGeometry(3.05, 96), medallionRugMat);
        medallion.rotation.x = -Math.PI / 2;
        medallion.position.set(0, fy + 0.012, -0.2);
        medallion.receiveShadow = true;
        fg.add(medallion);

        const vestCeil = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 4.6), alabasterCeilingMat);
        vestCeil.position.set(0, fy + FLOOR_HEIGHT - 0.07, 13.4);
        fg.add(vestCeil);

        // Sunny courtyard window glass + mullions at south end of Entrance Vestibule (z = 15.56)
        dummy.position.set(0, fy + 1.65, 15.56);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.06, 1.05, 1);
        dummy.updateMatrix();
        fb.windows.push(dummy.matrix.clone());
        [-1.1, 0, 1.1].forEach((mx) => {
          dummy.position.set(mx, fy + 1.65, 15.52);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1.02, 1);
          dummy.updateMatrix();
          fb.mullions.push(dummy.matrix.clone());
        });

        // Warm Alabaster Coffered Ceiling Canopies merged into 1 draw call (#E6DFD5)
        const ceilNGeo = new THREE.BoxGeometry(30, 0.12, 7.2);
        ceilNGeo.translate(0, fy + FLOOR_HEIGHT - 0.06, -7.8);
        const ceilSGeo = new THREE.BoxGeometry(30, 0.12, 7.2);
        ceilSGeo.translate(0, fy + FLOOR_HEIGHT - 0.06, 7.8);
        const mergedCeil = mergeGeometries([ceilNGeo, ceilSGeo], false);
        ceilNGeo.dispose();
        ceilSGeo.dispose();
        if (mergedCeil) {
          fg.add(new THREE.Mesh(mergedCeil, alabasterCeilingMat));
        }
      } else {
        const westCutout = fSpec.index === 1 || fSpec.index === 3;
        const slabs = [
          { x: 0, z: -7.8, w: 30, d: 7.2 },
          { x: 0, z: 7.8, w: 30, d: 7.2 },
          ...(westCutout
            ? [
                { x: -13.4, z: 0, w: 3.2, d: 8.4 },
                { x: -5.8, z: 0, w: 4.4, d: 8.4 },
                { x: 9.3, z: 0, w: 11.4, d: 8.4 },
              ]
            : [
                { x: -9.3, z: 0, w: 11.4, d: 8.4 },
                { x: 5.8, z: 0, w: 4.4, d: 8.4 },
                { x: 13.4, z: 0, w: 3.2, d: 8.4 },
              ]),
        ];
        slabs.forEach((s) => {
          dummy.position.set(s.x, fy - 0.13, s.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(s.w / 10, 1, s.d / 7.6);
          dummy.updateMatrix();
          fb.upperSlabs.push(dummy.matrix.clone());
        });

        const railH = 1.02;
        [
          { x: 0, z: ATRIUM_OPENING.minZ, len: 7.2, rotY: 0 },
          { x: 0, z: ATRIUM_OPENING.maxZ, len: 7.2, rotY: 0 },
          { x: ATRIUM_OPENING.minX, z: 0, len: 7.6, rotY: Math.PI / 2 },
          { x: ATRIUM_OPENING.maxX, z: 0, len: 7.6, rotY: Math.PI / 2 },
        ].forEach((r) => {
          dummy.position.set(r.x, fy + railH, r.z);
          dummy.rotation.set(0, r.rotY, 0);
          dummy.scale.set(r.len / 7.2, 1, 1);
          dummy.updateMatrix();
          fb.balconyCaps.push(dummy.matrix.clone());

          const count = Math.floor(r.len / 0.28);
          for (let b = 0; b <= count; b++) {
            const offset = -r.len / 2 + (b / count) * r.len;
            const bx = r.rotY === 0 ? r.x + offset : r.x;
            const bz = r.rotY === 0 ? r.z : r.z + offset;
            dummy.position.set(bx, fy + railH / 2, bz);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, railH / 0.92, 1);
            dummy.updateMatrix();
            fb.balusterPosts.push(dummy.matrix.clone());
          }
        });
      }

      // Raised-panel walnut dado along the north wall (under the window sills) and
      // the south wall (open at the entrance doors).
      [
        { z: GRAND_HALL_BOUNDS.minZ - 0.33, rotY: 0 },
        { z: GRAND_HALL_BOUNDS.maxZ + 0.34, rotY: Math.PI },
      ].forEach(({ z, rotY }) => {
        dummy.position.set(0, fy, z);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fb.wainscot.push(dummy.matrix.clone());
      });

      // Coffered architectural walnut beams overhead (#241D18)
      [-6.8, 6.8].forEach((bz) => {
        dummy.position.set(0, fy + FLOOR_HEIGHT - 0.22, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fb.beams.push(dummy.matrix.clone());
      });

      // Woven rugs under North & South reading zones
      [-6.8, 6.8].forEach((rz) => {
        dummy.position.set(0, fy + 0.008, rz);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fb.rugs.push(dummy.matrix.clone());
      });

      // Indoor potted botanicals flanking atrium hubs (sculpted ribbed pots + phyllotactic Ficus foliage)
      if (fSpec.index <= 1) {
        [
          [-3.8, 4.1],
          [3.8, 4.1],
        ].forEach(([px, pz], pIdx) => {
          dummy.position.set(px, fy + 0.24, pz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          fb.pots.push(dummy.matrix.clone());
          pushShadow(fSpec.index, px, fy, pz, 0.78, 0.78);

          dummy.position.set(px, fy + 0.62, pz);
          dummy.rotation.set(0, pIdx * 1.15, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          fb.leaves.push(dummy.matrix.clone());
        });
      }

      // Fluted Columns + Capitals + Contact Shadows
      ARCHITECTURAL_PILLAR_COORDS.forEach(([cx, cz]) => {
        dummy.position.set(cx, fy + FLOOR_HEIGHT / 2, cz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fb.cols.push(dummy.matrix.clone());
        pushShadow(fSpec.index, cx, fy, cz, 0.95, 0.95);

        dummy.position.set(cx, fy + FLOOR_HEIGHT - 0.16, cz);
        dummy.updateMatrix();
        fb.colCaps.push(dummy.matrix.clone());
      });

      // Tall Mullioned Clear Glass Windows opening to exterior terrace balustrades + bronze lanterns
      for (let i = -2; i <= 2; i++) {
        const wx = i * 5.2;
        const wy = fy + 2.15;
        const wz = GRAND_HALL_BOUNDS.minZ - 0.44;
        dummy.position.set(wx, wy, wz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fb.windows.push(dummy.matrix.clone());

        [-1.6, 0, 1.6].forEach((mx) => {
          dummy.position.set(wx + mx, wy, wz + 0.04);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          fb.mullions.push(dummy.matrix.clone());
        });

        if (i === -1 || i === 1) {
          // Exterior bronze cornice lantern flanking terrace pier
          dummy.position.set(wx - 2.6, fy + 2.85, wz - 0.34);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.75, 0.75, 0.75);
          dummy.updateMatrix();
          fb.lamps.push(dummy.matrix.clone());
        }
      }

      // Wall-Mounted Oak Bookcases + Contact Shadows + Warm Stack Cove Lighting + 64 Engineering Books
      const floorBooks = ENGINEERING_BOOKS.filter((b) => b.floor === fSpec.index);
      let floorBookCursor = 0;
      [-11.8, 11.8].forEach((lx) => {
        const covePt = new THREE.PointLight('#FFE0B5', 1.05, 11.5, 1.6);
        covePt.position.set(lx, fy + 2.85, 0);
        fg.add(covePt);
        deskLamps.push(covePt);
      });

      [-13.85, 13.85].forEach((sx) => {
        const dir = sx < 0 ? 1 : -1;
        [-5.4, 5.4].forEach((sz) => {
          dummy.position.set(sx, fy + 1.85, sz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          fb.shelfFrames.push(dummy.matrix.clone());
          pushShadow(fSpec.index, sx, fy, sz, 1.15, 4.4);

          for (let tier = 0; tier < 5; tier++) {
            const ty = fy + 0.35 + tier * 0.72;
            dummy.position.set(sx + dir * 0.22, ty, sz);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            fb.shelfPlanks.push(dummy.matrix.clone());

            let cursorZ = sz - 1.92;
            // Fill the whole shelf run (about 3.8 m), not just its first metre.
            for (let b = 0; b < 64; b++) {
              const isInteractiveTier =
                (tier === 1 || tier === 2) &&
                b % 4 === 1 &&
                floorBookCursor < floorBooks.length &&
                // Only take the next borrowable book if it fits, so none is left unplaced.
                cursorZ + 0.062 * floorBooks[floorBookCursor].thicknessScale + 0.02 <= sz + 1.88;
              if (isInteractiveTier) {
                const book = floorBooks[floorBookCursor++];
                const bh = 0.3 * book.heightScale;
                const bt = 0.062 * book.thicknessScale;
                cursorZ += bt + 0.02;
                dummy.position.set(sx + dir * 0.24, ty + 0.022 + bh / 2, cursorZ);
                dummy.rotation.set(0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
                dummy.scale.set(bt / 0.06, bh / 0.32, 1);
                dummy.updateMatrix();

                interactiveBookMatrices[book.index] = dummy.matrix.clone();
                const col = book.index % 8;
                const row = Math.floor(book.index / 8) % 8;
                interactiveUvOffsets[book.index * 4] = col / 8;
                interactiveUvOffsets[book.index * 4 + 1] = 1 - (row + 1) / 8;
                interactiveUvOffsets[book.index * 4 + 2] = 0.72 / 8;
                interactiveUvOffsets[book.index * 4 + 3] = 1 / 8;
              } else {
                const bh = 0.25 + ((b * 13 + tier * 7 + Math.abs(Math.round(sz)) * 3) % 6) * 0.028;
                const bt = 0.032 + ((b * 7 + tier * 5) % 5) * 0.009;
                const lean = b % 23 === 22 ? 0.16 * dir : 0;
                // An occasional gap, as on any shelf that people actually borrow from.
                if ((b * 11 + tier * 17 + Math.round(sz)) % 29 === 0) cursorZ += 0.09;
                cursorZ += bt + (lean ? 0.06 : 0.004);
                if (cursorZ > sz + 1.9) break;
                dummy.position.set(sx + dir * 0.24, ty + 0.022 + bh / 2, cursorZ);
                dummy.rotation.set(lean, 0, 0);
                dummy.scale.set(1, bh / 0.32, bt / 0.055);
                dummy.updateMatrix();
                fb.decorBooks.push({
                  matrix: dummy.matrix.clone(),
                  color: decorBookPalette[(b * 7 + tier * 3 + fSpec.index + (b >> 2)) % decorBookPalette.length],
                });
              }
            }
          }
        });
      });
    });

    // Central Atrium Brass Chandelier Ring + Light merged into 1 single draw call (no broken cones/sheets!)
    const chandGroup = new THREE.Group();
    const chandGeos: THREE.BufferGeometry[] = [];
    const ringGeo = new THREE.TorusGeometry(1.15, 0.028, 10, 32);
    ringGeo.rotateX(Math.PI / 2);
    ringGeo.translate(0, FLOOR_HEIGHT * 2.2, 0);
    chandGeos.push(ringGeo.index ? ringGeo.toNonIndexed() : ringGeo);
    const baseRod = new THREE.CylinderGeometry(0.008, 0.008, 2.2, 6);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rod = baseRod.toNonIndexed();
      rod.translate(Math.cos(a) * 1.15, FLOOR_HEIGHT * 2.2 - 1.1, Math.sin(a) * 1.15);
      chandGeos.push(rod);
    }
    baseRod.dispose();
    const mergedChand = mergeGeometries(chandGeos, false);
    chandGeos.forEach((g) => g.dispose());
    if (mergedChand) {
      chandGroup.add(new THREE.Mesh(mergedChand, brassMat));
    }
    const chandLight = new THREE.PointLight('#FFBE73', 0.95, 8.0, 1.8);
    chandLight.position.set(0, FLOOR_HEIGHT * 2.2 - 1.0, 0);
    chandGroup.add(chandLight);
    scene.add(chandGroup);
    deskLamps.push(chandLight);

    // Curved Dual-Railing Staircases partitioned into stairGroups[idx]
    LIBRARY_STAIRCASES.forEach((st, stIdx) => {
      const sg = stairGroups[stIdx];
      const stepCount = 20;
      const w = st.halfWidth * 2;
      const dz = (st.endZ - st.startZ) / stepCount;
      const dy = (st.endY - st.startY) / stepCount;

      const leftRailPts: THREE.Vector3[] = [];
      const rightRailPts: THREE.Vector3[] = [];
      const leftStringerPts: THREE.Vector3[] = [];
      const rightStringerPts: THREE.Vector3[] = [];
      const treads: THREE.Matrix4[] = [];
      const risers: THREE.Matrix4[] = [];
      const posts: THREE.Matrix4[] = [];
      const rings: THREE.Matrix4[] = [];
      const newels: THREE.Matrix4[] = [];
      const rails: THREE.BufferGeometry[] = [];
      const stringers: THREE.BufferGeometry[] = [];

      for (let i = 0; i <= stepCount; i++) {
        const zEdge = st.startZ + dz * i;
        const yEdge = st.startY + dy * i;
        const cx = getStaircaseCenterX(st, zEdge);

        leftRailPts.push(new THREE.Vector3(cx - st.halfWidth + 0.06, yEdge + 0.94, zEdge));
        rightRailPts.push(new THREE.Vector3(cx + st.halfWidth - 0.06, yEdge + 0.94, zEdge));
        leftStringerPts.push(new THREE.Vector3(cx - st.halfWidth + 0.02, yEdge - 0.08, zEdge));
        rightStringerPts.push(new THREE.Vector3(cx + st.halfWidth - 0.02, yEdge - 0.08, zEdge));

        if (i < stepCount) {
          const zMid = st.startZ + dz * (i + 0.5);
          const yMid = st.startY + dy * (i + 0.5);
          const cxMid = getStaircaseCenterX(st, zMid);
          const nextCx = getStaircaseCenterX(st, st.startZ + dz * (i + 1));
          const yaw =
            Math.atan2(nextCx - cx, Math.abs(dz)) * (dz < 0 ? -1 : 1) * 0.65;

          dummy.position.set(cxMid, st.startY + dy * (i + 1) - 0.025, zMid);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(w / 2.5, 1, (Math.abs(dz) + 0.08) / 0.46);
          dummy.updateMatrix();
          treads.push(dummy.matrix.clone());

          dummy.position.set(cxMid, yMid, zMid - Math.sign(dz) * (Math.abs(dz) * 0.42));
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(w / 2.5, (Math.abs(dy) + 0.03) / 0.24, 1);
          dummy.updateMatrix();
          risers.push(dummy.matrix.clone());

          [-st.halfWidth + 0.06, st.halfWidth - 0.06].forEach((sideX) => {
            [0.25, 0.75].forEach((sub) => {
              const zB = st.startZ + dz * (i + sub);
              const yB = st.startY + dy * (i + sub);
              const cxB = getStaircaseCenterX(st, zB);
              dummy.position.set(cxB + sideX, yB + 0.47, zB);
              dummy.rotation.set(0, 0, 0);
              dummy.scale.set(1, 1, 1);
              dummy.updateMatrix();
              posts.push(dummy.matrix.clone());

              if (sub === 0.25) {
                dummy.position.set(cxB + sideX, yB + 0.52, zB);
                dummy.rotation.set(0, Math.PI / 2, 0);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                rings.push(dummy.matrix.clone());
              }
            });
          });
        }
      }

      [leftRailPts, rightRailPts].forEach((pts) => {
        rails.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.048, 8, false));
      });
      [leftStringerPts, rightStringerPts].forEach((pts) => {
        stringers.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.135, 8, false));
      });
      // Center sculpted limestone curved carriage soffit beneath walnut treads (eliminates thin ramp silhouette)
      const soffitPts = leftRailPts.map((lp, idx) =>
        new THREE.Vector3((lp.x + rightRailPts[idx].x) * 0.5, lp.y - 1.12, lp.z)
      );
      const soffitGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(soffitPts), 24, 0.34, 8, false);
      soffitGeo.scale(2.8, 0.48, 1);
      [
        { z: st.startZ, y: st.startY },
        { z: st.endZ, y: st.endY },
      ].forEach(({ z, y }) => {
        const cx = getStaircaseCenterX(st, z);
        [-st.halfWidth + 0.06, st.halfWidth - 0.06].forEach((sideX) => {
          dummy.position.set(cx + sideX, y + 0.52, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          newels.push(dummy.matrix.clone());
        });
      });

      addInstancedTo(sg, createBullnoseStairTreadGeo(2.5, 0.46), oakFurnitureMat, treads, {
        castShadow: graphicsRef.current !== 'ultra-lite',
      });
      addMergedBatchTo(sg, [], [soffitGeo, ...stringers], wallMat, { receiveShadow: true });
      addMergedBatchTo(
        sg,
        [
          { geo: new THREE.BoxGeometry(2.48, 0.24, 0.045), matrices: risers },
        ],
        [],
        alabasterCeilingMat
      );
      addMergedBatchTo(
        sg,
        [
          { geo: new THREE.CylinderGeometry(0.016, 0.016, 0.92, 6), matrices: posts },
        ],
        [],
        matteIronMat
      );
      addMergedBatchTo(
        sg,
        [{ geo: new THREE.TorusGeometry(0.048, 0.01, 6, 12), matrices: rings }],
        [],
        brassMat
      );
      addMergedBatchTo(
        sg,
        [{ geo: new THREE.BoxGeometry(0.16, 1.08, 0.16), matrices: newels }],
        rails,
        oakFurnitureMat,
        { castShadow: graphicsRef.current !== 'ultra-lite' }
      );
    });

    // Populate Tables + Brass Lamps + Chairs + Contact Shadows per Floor
    ALL_LIBRARY_TABLES.forEach((table) => {
      const fb = perFloor[table.floor];
      const fg = floorGroups[table.floor];
      const zoneColor =
        table.zone === 'coed'
          ? new THREE.Color('#D97706')
          : table.zone === 'women'
            ? new THREE.Color('#E11D48')
            : new THREE.Color('#0284C7');

      dummy.position.set(table.x, table.y + 0.75, table.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fb.tableTops.push(dummy.matrix.clone());
      pushShadow(table.floor, table.x, table.y, table.z, 3.1, 1.9);

      [
        [-table.width / 2 + 0.14, -table.depth / 2 + 0.14],
        [table.width / 2 - 0.14, -table.depth / 2 + 0.14],
        [-table.width / 2 + 0.14, table.depth / 2 - 0.14],
        [table.width / 2 - 0.14, table.depth / 2 - 0.14],
      ].forEach(([lx, lz]) => {
        dummy.position.set(table.x + lx, table.y + 0.36, table.z + lz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fb.tableLegs.push(dummy.matrix.clone());
      });

      dummy.position.set(table.x, table.y + 0.795, table.z + table.depth / 2 - 0.04);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fb.tablePlaques.push({ matrix: dummy.matrix.clone(), color: zoneColor });

      dummy.position.set(table.x, table.y + 0.795, table.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fb.lamps.push(dummy.matrix.clone());

      // Crossed vertical soft GLSL lamp halo planes around banker shade
      [0, Math.PI / 2].forEach((rotY) => {
        dummy.position.set(table.x, table.y + 1.15, table.z);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fb.lampHalos.push(dummy.matrix.clone());
      });

      if (table.tableNumber === 1 || table.tableNumber === 4) {
        const pt = new THREE.PointLight('#FFBE73', 1.05, 5.8, 1.8);
        pt.position.set(table.x, table.y + 1.24, table.z);
        fg.add(pt);
        deskLamps.push(pt);
      }

      // Inlaid Charcoal Leather Writing Blotter (#1E2229) flush on walnut tabletop
      dummy.position.set(table.x, table.y + 0.788, table.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fb.deskBlotters.push({
        matrix: dummy.matrix.clone(),
        color: new THREE.Color('#1E2229'),
      });

      dummy.position.set(table.x - 0.45, table.y + 0.805, table.z + 0.05);
      dummy.rotation.set(0, 0.16, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fb.openBooks.push(dummy.matrix.clone());

      dummy.position.set(table.x + 0.52, table.y + 0.815, table.z - 0.08);
      dummy.rotation.set(0, -0.22, 0);
      dummy.scale.set(1.1, 0.16, 4.8);
      dummy.updateMatrix();
      fb.closedBooks.push({
        matrix: dummy.matrix.clone(),
        color: decorBookPalette[(table.tableNumber + table.floor) % decorBookPalette.length],
      });

      const chairUpholstery =
        table.zone === 'coed'
          ? new THREE.Color('#7A4B2E') // Cognac Saddle Leather
          : table.zone === 'women'
            ? new THREE.Color('#4B2E39') // Deep Burgundy-Plum Velvet
            : new THREE.Color('#232C3B'); // Deep Oxford Navy Leather

      table.seats.forEach((seat) => {
        const cos = Math.cos(seat.facingAngle);
        const sin = Math.sin(seat.facingAngle);

        dummy.position.set(seat.seatX, seat.seatY + 0.45, seat.seatZ);
        dummy.rotation.set(0, seat.facingAngle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fb.chairs.push(dummy.matrix.clone());
        fb.chairColors.push(chairUpholstery);
        pushShadow(table.floor, seat.seatX, seat.seatY, seat.seatZ, 0.76, 0.76);

        [
          [-0.17, -0.16],
          [0.17, -0.16],
          [-0.17, 0.16],
          [0.17, 0.16],
        ].forEach(([lx, lz]) => {
          const rx = seat.seatX + lx * cos + lz * sin;
          const rz = seat.seatZ - lx * sin + lz * cos;
          dummy.position.set(rx, seat.seatY + 0.22, rz);
          dummy.rotation.set(0, seat.facingAngle, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          fb.chairLegs.push(dummy.matrix.clone());
        });
      });
    });

    // 1. Interactive 64 Engineering Book UV Atlas (256x256 8x8 -> 1 single draw call)
    const interactiveBookGeo = new THREE.BoxGeometry(0.06, 0.32, 0.22);
    interactiveBookGeo.setAttribute(
      'aBookUv',
      new THREE.InstancedBufferAttribute(interactiveUvOffsets, 4)
    );
    const interactiveBookMat = new THREE.MeshStandardMaterial({
      map: bookAtlasTex,
      roughness: 0.72,
      metalness: 0.04,
    });
    interactiveBookMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aBookUv;')
        .replace(
          '#include <uv_vertex>',
          '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = uv * aBookUv.zw + aBookUv.xy;\n#endif'
        );
    };
    // Any book that found no shelf slot is hidden rather than left at the origin.
    for (let i = 0; i < interactiveBookMatrices.length; i++) {
      if (!interactiveBookMatrices[i]) interactiveBookMatrices[i] = new THREE.Matrix4().makeScale(0, 0, 0);
    }
    interactiveBookBaseMatricesRef.current = interactiveBookMatrices;
    const interactiveInst = addInstancedTo(
      scene,
      interactiveBookGeo,
      interactiveBookMat,
      interactiveBookMatrices
    );
    interactiveBooksInstRef.current = interactiveInst;

    // Shared sculpted geometries reused across all floor groups.
    const plaqueColorMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15 });
    const mergedChairGeo = createSculptedChairGeo();
    const openBookMat = new THREE.MeshStandardMaterial({ color: 0xece3d1, roughness: 0.88, metalness: 0.01 });
    const sharedLampGeo = createTurnedLampLatheGeo();
    const sharedShadowGeo = new THREE.PlaneGeometry(1, 1);
    const sharedLampHaloGeo = new THREE.PlaneGeometry(1.15, 1.15);
    const sharedLampHaloMat = createLampHaloShaderMaterial();

    // Sculpted Real-Glass Oak & Brass Double Doors batched into just 2 scene-wide InstancedMeshes
    const doorRigs: AnimatedDoorRig[] = [];
    const plaqueAtlasTex = createPlaqueAtlasTexture(
      LIBRARY_DOORS.map((d) => ({ title: d.plaqueTitle, subtitle: d.plaqueSubtitle })),
      maxAniso
    );
    const sharedPlaqueAtlasMat = new THREE.MeshBasicMaterial({
      map: plaqueAtlasTex,
      side: THREE.FrontSide,
    });
    const instDoorWood = new THREE.InstancedMesh(
      createUnitSculptedDoorLeafGeo(),
      doorWoodBrassMat,
      LIBRARY_DOORS.length * 2
    );
    instDoorWood.frustumCulled = false;
    instDoorWood.castShadow = graphicsRef.current !== 'ultra-lite';
    instDoorWood.receiveShadow = true;
    const instDoorGlass = new THREE.InstancedMesh(
      createUnitDoorGlassPaneGeo(),
      doorGlassMat,
      LIBRARY_DOORS.length * 2
    );
    instDoorGlass.frustumCulled = false;
    scene.add(instDoorWood, instDoorGlass);

    LIBRARY_DOORS.forEach((dSpec, dIdx) => {
      const fb = perFloor[dSpec.floor];
      const frameW = dSpec.halfWidth * 2;
      const frameH = dSpec.kind === 'entrance' ? 3.1 : 2.7;
      const leafW = frameW / 2 - 0.04;

      [-frameW / 2 - 0.09, frameW / 2 + 0.09].forEach((px) => {
        dummy.position.set(dSpec.x + px, dSpec.y + frameH / 2, dSpec.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, frameH / 2.7, 1);
        dummy.updateMatrix();
        fb.doorPosts.push(dummy.matrix.clone());
      });
      dummy.position.set(dSpec.x, dSpec.y + frameH + 0.13, dSpec.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set((frameW + 0.4) / 2.7, 1, 1);
      dummy.updateMatrix();
      fb.doorLintels.push(dummy.matrix.clone());

      const pushOrientedPlaque = (rotY: number, zOff: number) => {
        const plaqueGeo = new THREE.PlaneGeometry(1.48, 0.52);
        const col = dIdx % 2;
        const row = Math.floor(dIdx / 2) % 4;
        const uv = plaqueGeo.getAttribute('uv');
        const u0 = col / 2;
        const v0 = 1 - (row + 1) / 4;
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, u0 + uv.getX(i) * 0.5, v0 + uv.getY(i) * 0.25);
        }
        uv.needsUpdate = true;
        if (rotY !== 0) plaqueGeo.rotateY(rotY);
        plaqueGeo.translate(dSpec.x, dSpec.y + frameH + 0.42, dSpec.z + zOff);
        fb.plaqueGeos.push(plaqueGeo);
      };

      pushOrientedPlaque(0, 0.14);
      pushOrientedPlaque(Math.PI, -0.14);

      doorRigs.push({
        spec: dSpec,
        frameW,
        frameH,
        leafW,
        instIdxLeft: dIdx * 2,
        instIdxRight: dIdx * 2 + 1,
        isOpen: false,
        manualOverride: false,
        swingSign: 1,
        angle: 0,
        velocity: 0,
      });
    });
    doorRigsRef.current = doorRigs;

    const updateDoorInstanceMatrices = (activeFl: FloorIndex, climbing: boolean) => {
      doorRigs.forEach((rig) => {
        const isVisible =
          rig.spec.floor === activeFl || (climbing && Math.abs(rig.spec.floor - activeFl) <= 1);
        if (!isVisible) {
          dummy.position.set(0, -100, 0);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          instDoorWood.setMatrixAt(rig.instIdxLeft, dummy.matrix);
          instDoorGlass.setMatrixAt(rig.instIdxLeft, dummy.matrix);
          instDoorWood.setMatrixAt(rig.instIdxRight, dummy.matrix);
          instDoorGlass.setMatrixAt(rig.instIdxRight, dummy.matrix);
          return;
        }
        const hScale = rig.frameH - 0.1;
        dummy.position.set(rig.spec.x - rig.frameW / 2, rig.spec.y, rig.spec.z);
        dummy.rotation.set(0, rig.angle, 0);
        dummy.scale.set(rig.leafW, hScale, 1);
        dummy.updateMatrix();
        instDoorWood.setMatrixAt(rig.instIdxLeft, dummy.matrix);
        instDoorGlass.setMatrixAt(rig.instIdxLeft, dummy.matrix);

        dummy.position.set(rig.spec.x + rig.frameW / 2, rig.spec.y, rig.spec.z);
        dummy.rotation.set(0, Math.PI - rig.angle, 0);
        dummy.scale.set(rig.leafW, hScale, 1);
        dummy.updateMatrix();
        instDoorWood.setMatrixAt(rig.instIdxRight, dummy.matrix);
        instDoorGlass.setMatrixAt(rig.instIdxRight, dummy.matrix);
      });
      instDoorWood.instanceMatrix.needsUpdate = true;
      instDoorGlass.instanceMatrix.needsUpdate = true;
    };
    updateDoorInstanceMatrices(0, false);

    const scaleBox = new THREE.Matrix4().makeScale(0.22, 0.32, 0.055);
    const scalePlaque = new THREE.Matrix4().makeScale(0.55, 0.018, 0.035);
    const scaleClosed = new THREE.Matrix4().makeScale(0.22, 0.32, 0.055);
    const scaleBlotter = new THREE.Matrix4().makeScale(1.18, 0.01, 0.66);

    // Emit merged & instanced batches into each floor group.
    perFloor.forEach((fb, fIdx) => {
      const fg = floorGroups[fIdx];

      // Combine all colored small boxes (Shelf Decor Books + Table Stacks + Blotters + Zone Plaques) -> 1 draw call per floor!
      const coloredMats: THREE.Matrix4[] = [];
      const coloredCols: THREE.Color[] = [];
      fb.decorBooks.forEach((b) => {
        coloredMats.push(b.matrix.clone().multiply(scaleBox));
        coloredCols.push(b.color);
      });
      fb.closedBooks.forEach((b) => {
        coloredMats.push(b.matrix.clone().multiply(scaleClosed));
        coloredCols.push(b.color);
      });
      fb.tablePlaques.forEach((p) => {
        coloredMats.push(p.matrix.clone().multiply(scalePlaque));
        coloredCols.push(p.color);
      });
      fb.deskBlotters.forEach((bl) => {
        coloredMats.push(bl.matrix.clone().multiply(scaleBlotter));
        coloredCols.push(bl.color);
      });
      addInstancedTo(fg, new THREE.BoxGeometry(1, 1, 1), plaqueColorMat, coloredMats, {
        colors: coloredCols,
      });

      addInstancedTo(fg, new THREE.PlaneGeometry(20.0, 4.4), rugMat, fb.rugs, { receiveShadow: true });
      addInstancedTo(fg, createSculptedFicusCanopyGeo(), foliageMat, fb.leaves, {
        castShadow: graphicsRef.current !== 'ultra-lite',
      });
      addInstancedTo(fg, new THREE.PlaneGeometry(3.2, 3.0), winMat, fb.windows, { receiveShadow: false });
      addInstancedTo(fg, sharedLampGeo, brassMat, fb.lamps);
      addInstancedTo(fg, mergedChairGeo, chairFabricMat, fb.chairs, {
        colors: fb.chairColors,
        castShadow: graphicsRef.current !== 'ultra-lite',
      });
      addInstancedTo(fg, new THREE.BoxGeometry(0.4, 0.02, 0.28), openBookMat, fb.openBooks);
      addInstancedTo(fg, new THREE.BoxGeometry(10, 0.26, 7.6), oakFloorMat, fb.upperSlabs, {
        castShadow: graphicsRef.current !== 'ultra-lite',
      });

      // Single merged matte-bronze hardware + turned chair legs + ribbed ceramic planter vessel batch per floor
      addMergedBatchTo(
        fg,
        [
          { geo: new THREE.CylinderGeometry(0.015, 0.015, 0.92, 6), matrices: fb.balusterPosts },
          { geo: createTurnedTableLegGeo(), matrices: fb.tableLegs },
          { geo: createTurnedChairLegGeo(), matrices: fb.chairLegs },
          { geo: createRibbedPlanterPotGeo(), matrices: fb.pots },
        ],
        [],
        matteIronMat
      );

      // Single merged oiled-walnut fluted columns, Attic capitals, wainscoting & chamfered furniture batch
      addMergedBatchTo(
        fg,
        [
          { geo: new THREE.CylinderGeometry(0.24, 0.25, FLOOR_HEIGHT, 16), matrices: fb.cols },
          { geo: createColumnCapitalLatheGeo(), matrices: fb.colCaps },
          { geo: new THREE.BoxGeometry(0.58, 3.7, 4.2), matrices: fb.shelfFrames },
          { geo: new THREE.BoxGeometry(0.52, 0.045, 4.05), matrices: fb.shelfPlanks },
          { geo: new THREE.BoxGeometry(0.1, 3.1, 0.12), matrices: fb.mullions },
          { geo: createChamferedTableGeo(2.6, 1.5, 0.075), matrices: fb.tableTops },
          { geo: new THREE.BoxGeometry(7.2, 0.06, 0.08), matrices: fb.balconyCaps },
          { geo: new THREE.BoxGeometry(0.18, 2.7, 0.24), matrices: fb.doorPosts },
          { geo: new THREE.BoxGeometry(2.7, 0.26, 0.26), matrices: fb.doorLintels },
        ],
        [],
        oakFurnitureMat,
        { castShadow: graphicsRef.current !== 'ultra-lite', receiveShadow: true }
      );

      addMergedBatchTo(fg, [{ geo: dadoGeo, matrices: fb.wainscot }], [], walnutDadoMat, {
        castShadow: false,
        receiveShadow: true,
      });
      // Bookcases against the north piers, each filled with its own run of books.
      {
        const fy = FLOOR_SPECS[fIdx].y;
        const caseMatrices: THREE.Matrix4[][] = pierXs.map(() => []);
        const bookMs: THREE.Matrix4[] = [];
        const bookCs: THREE.Color[] = [];
        pierXs.forEach((px, i) => {
          const placement = new THREE.Matrix4().makeTranslation(px, fy, GRAND_HALL_BOUNDS.minZ - 0.33);
          caseMatrices[i].push(placement);
          const variant = pierBookcases[(i + fIdx) % pierBookcases.length];
          variant.bookMatrices.forEach((bm, k) => {
            bookMs.push(placement.clone().multiply(bm));
            bookCs.push(variant.bookColors[k]);
          });
          pushShadow(fIdx as FloorIndex, px, fy, GRAND_HALL_BOUNDS.minZ - 0.1, 2.0, 0.6);
        });
        addMergedBatchTo(
          fg,
          pierXs.map((_, i) => ({ geo: pierBookcases[i].frame, matrices: caseMatrices[i] })),
          [],
          walnutDadoMat,
          { castShadow: false, receiveShadow: true }
        );
        addInstancedTo(fg, unitBookGeo, pierBookMat, bookMs, { colors: bookCs, receiveShadow: true });
      }
      addMergedBatchTo(fg, [{ geo: new THREE.BoxGeometry(29.2, 0.34, 0.42), matrices: fb.beams }], [], walnutDadoMat, {
        castShadow: graphicsRef.current !== 'ultra-lite',
        receiveShadow: true,
      });

      // Grounded Baked Contact Shadows under every table, chair, bookcase, column & planter
      addInstancedTo(fg, sharedShadowGeo, contactShadowMat, fb.contactShadows, {
        castShadow: false,
        receiveShadow: false,
      });

      // Soft GLSL Lamp Halos
      addInstancedTo(fg, sharedLampHaloGeo, sharedLampHaloMat, fb.lampHalos, {
        castShadow: false,
        receiveShadow: false,
      });

      if (fb.plaqueGeos.length > 0) {
        const mergedPlaques = mergeGeometries(fb.plaqueGeos, false);
        fb.plaqueGeos.forEach((g) => g.dispose());
        if (mergedPlaques) {
          fg.add(new THREE.Mesh(mergedPlaques, sharedPlaqueAtlasMat));
        }
      }
    });

    dadoGeo.dispose();
    pierBookcases.forEach((b) => b.frame.dispose());

    // Active Taken Book Placed on Seated Desk
    const deskBookMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.032, 0.26),
      openBookMat
    );
    deskBookMesh.visible = false;
    scene.add(deskBookMesh);
    deskBookMeshRef.current = deskBookMesh;

    // Grounded Baked Contact Shadow directly beneath character shoes
    const playerShadow = new THREE.Mesh(sharedShadowGeo, contactShadowMat);
    playerShadow.rotation.x = -Math.PI / 2;
    playerShadow.scale.set(0.76, 0.76, 1);
    playerShadow.position.set(0, 0.006, 0.8);
    scene.add(playerShadow);

    // Sculpted Chamfered Aluminum Laptop neatly beside Table 1 lamp (no mesh overlap)
    const lapGroup = createSculptedLaptopMesh(
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.65 })
    );
    lapGroup.position.set(-6.54, 0.792, -6.58);
    lapGroup.rotation.y = 0.38;
    floorGroups[0].add(lapGroup);

    // Wineglass-Smooth GLSL Champagne-Gold Pulsing Ring under nearby chair (#D4AF6E)
    const seatRingMat = createSeatBeaconShaderMaterial();
    const seatRing = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.92),
      seatRingMat
    );
    seatRing.rotation.x = -Math.PI / 2;
    seatRing.visible = false;
    scene.add(seatRing);

    const shockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.36, 24),
      new THREE.MeshBasicMaterial({
        color: 0xd4af6e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      })
    );
    shockRing.rotation.x = -Math.PI / 2;
    shockRing.visible = false;
    scene.add(shockRing);

    const returnArcCount = 24;
    const returnArcPos = new Float32Array(returnArcCount * 3);
    const returnArcGeo = new THREE.BufferGeometry();
    returnArcGeo.setAttribute('position', new THREE.BufferAttribute(returnArcPos, 3));
    const returnArcPts = new THREE.Points(
      returnArcGeo,
      new THREE.PointsMaterial({
        color: 0xfde68a,
        size: 0.08,
        transparent: true,
        opacity: 0,
      })
    );
    returnArcPts.visible = false;
    scene.add(returnArcPts);

    const gpsGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const gpsLine = new THREE.Line(
      gpsGeo,
      new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85 })
    );
    gpsLine.visible = false;
    scene.add(gpsLine);

    // Custom GLSL Bokeh Sunlit Dust Motes (72 GPU-animated particles, zero CPU buffer re-uploads)
    const pCount = 72;
    const pPos = new Float32Array(pCount * 3);
    const pPhase = new Float32Array(pCount);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 26;
      pPos[i * 3 + 1] = Math.random() * 14 + 0.5;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 20;
      pPhase[i] = Math.random() * Math.PI * 2;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('aPhase', new THREE.BufferAttribute(pPhase, 1));
    const dustMat = createDustMotesShaderMaterial();
    dustMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 1.5);
    const particles = new THREE.Points(pGeo, dustMat);
    scene.add(particles);

    sceneRefs.current = {
      scene,
      hemi,
      sun,
      deskLamps,
      particles,
      floorMats,
      wallMat,
      seatRing,
      shockRing,
      gpsLine,
    };

    // Lettra-Style Spatial In-Scene 3D Editorial Typography & Hero Chapter Props (previewOnly Landing only)
    const camCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.45, 2.75, 7.8),
      new THREE.Vector3(-4.6, 2.28, 4.45),
      new THREE.Vector3(-4.1, 2.65, -4.15),
      new THREE.Vector3(-0.35, 1.98, 5.8),
    ]);
    const lookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.1, 2.55, -1.8),
      new THREE.Vector3(-7.4, 2.02, 1.75),
      new THREE.Vector3(-6.0, 0.98, -6.8),
      new THREE.Vector3(0.0, 1.82, 11.2),
    ]);

    const makeSpatialTextMesh = (
      eyebrow: string,
      headline: string,
      subtitle: string,
      w: number,
      h: number
    ) => {
      const c = document.createElement('canvas');
      c.width = 1536;
      c.height = 384;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const fitAndDraw = (
        text: string,
        fontSpec: (px: number) => string,
        basePx: number,
        maxW: number,
        y: number,
        color: string,
        withShadow = false
      ) => {
        let px = basePx;
        ctx.font = fontSpec(px);
        const measured = ctx.measureText(text).width;
        if (measured > maxW) {
          px = Math.floor((maxW / measured) * px);
          ctx.font = fontSpec(px);
        }
        ctx.fillStyle = color;
        if (withShadow) {
          ctx.shadowColor = 'rgba(0,0,0,0.42)';
          ctx.shadowBlur = 18;
        }
        ctx.fillText(text, c.width / 2, y);
        ctx.shadowBlur = 0;
      };

      fitAndDraw(
        eyebrow,
        (px) => `600 ${px}px ui-monospace, SFMono-Regular, monospace`,
        26,
        1340,
        82,
        '#E6C27A'
      );
      fitAndDraw(
        headline,
        (px) => `700 ${px}px Georgia, "Times New Roman", serif`,
        118,
        1320,
        196,
        '#FAF5EE',
        true
      );
      fitAndDraw(
        subtitle,
        (px) => `500 ${px}px Inter, system-ui, sans-serif`,
        28,
        1340,
        296,
        'rgba(240, 232, 220, 0.92)'
      );

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
      });
      return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    };

    let heroOpenBookGroup: THREE.Group | null = null;
    let heroTitleMesh: THREE.Mesh | null = null;
    let tableTitleMesh: THREE.Mesh | null = null;
    const acousticRipples: THREE.Mesh[] = [];

    if (previewOnly) {
      floorGroups.forEach((fg, idx) => {
        fg.visible = idx <= 1;
      });
      stairGroups.forEach((sg, idx) => {
        sg.visible = idx === 0;
      });
      updateDoorInstanceMatrices(0, false);

      const heroTitle = makeSpatialTextMesh(
        'StudySquad',
        'Quietly brilliant.',
        'The Library',
        5.8,
        1.64
      );
      heroTitle.position.set(1.65, 2.82, -1.65);
      scene.add(heroTitle);
      heroTitleMesh = heroTitle;

      // Chapter 2 Sculpted Hero 3D Open Engineering Textbook with curved paper & crisp formulas
      const bookGrp = new THREE.Group();
      const coverMat = new THREE.MeshStandardMaterial({ color: 0x5c1f26, roughness: 0.55 });
      const coverMesh = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.03, 0.64), coverMat);
      bookGrp.add(coverMesh);

      const buildSpreadPageTex = (heading: string, lines: string[], pageLabel: string) => {
        const pc = document.createElement('canvas');
        pc.width = 512;
        pc.height = 640;
        const pctx = pc.getContext('2d')!;
        pctx.fillStyle = '#F7F1E2';
        pctx.fillRect(0, 0, 512, 640);
        pctx.fillStyle = '#8C6B4A';
        pctx.font = '600 18px monospace';
        pctx.fillText(heading, 38, 68);
        pctx.fillStyle = '#1D1712';
        pctx.font = '700 30px Georgia, serif';
        pctx.fillText('Algorithms & Sequences', 38, 120);
        pctx.font = '400 22px Georgia, serif';
        pctx.fillStyle = '#362B20';
        lines.forEach((ln, idx) => {
          pctx.fillText(ln, 38, 195 + idx * 54);
        });
        pctx.font = '600 18px monospace';
        pctx.fillStyle = '#6B5845';
        pctx.fillText(pageLabel, 38, 592);
        const tex = new THREE.CanvasTexture(pc);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      };

      const makeCurvedPageGeo = (isRight: boolean) => {
        const pg = new THREE.PlaneGeometry(0.42, 0.58, 8, 1);
        pg.rotateX(-Math.PI / 2);
        const pos = pg.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          const lx = pos.getX(i);
          const u = isRight ? (lx + 0.21) / 0.42 : (0.21 - lx) / 0.42;
          pos.setY(i, Math.sin(u * Math.PI) * 0.032 + u * 0.008);
        }
        pg.computeVertexNormals();
        return pg;
      };

      const leftPg = new THREE.Mesh(
        makeCurvedPageGeo(false),
        new THREE.MeshStandardMaterial({
          map: buildSpreadPageTex(
            'Dynamic programming · notes',
            [
              'F(i,j) = max(F(i-1,j-1)+s,',
              '  F(i-1,j)-d, F(i,j-1)-d)',
              'T(n) = a T(n/b) + O(n^d)',
              'O((V + E) log V) Heap Graph',
            ],
            'p. 42 · Open University PDF'
          ),
          roughness: 0.88,
        })
      );
      leftPg.position.set(-0.22, 0.02, 0);
      const rightPg = new THREE.Mesh(
        makeCurvedPageGeo(true),
        new THREE.MeshStandardMaterial({
          map: buildSpreadPageTex(
            'OPEN ENGINEERING STACK',
            [
              'H(i,j) >= 0 Local Motif DP',
              'Q = -10 log10(P_err) Phred',
              'De Bruijn Eulerian Assembly',
              '10-Min Shelf Auto-Return',
            ],
            'p. 43 · Byte-Range Stream'
          ),
          roughness: 0.88,
        })
      );
      rightPg.position.set(0.22, 0.02, 0);
      bookGrp.add(leftPg, rightPg);
      bookGrp.position.set(-7.35, 2.02, 1.75);
      bookGrp.rotation.set(0.42, 0.72, -0.08);
      scene.add(bookGrp);
      heroOpenBookGroup = bookGrp;

      // Chapter 3 Spatial Table Caption + Animated Acoustic Isolation Ripples
      const tableTitle = makeSpatialTextMesh(
        'CH. 03 · 4-SEAT AUDIO ISOLATION',
        'Silence, until you sit.',
        'Co-Ed · Women Only · Men Only · Unanimous YouTube Veto',
        3.6,
        0.92
      );
      tableTitle.position.set(-6.0, 1.85, -7.2);
      tableTitle.rotation.y = 0.25;
      tableTitle.visible = false;
      scene.add(tableTitle);
      tableTitleMesh = tableTitle;

      for (let r = 0; r < 3; r++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1.0, 48),
          new THREE.MeshBasicMaterial({
            color: 0xd4af6e,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.45,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(-6.0, 0.84, -6.8);
        ring.userData.phase = r / 3;
        scene.add(ring);
        acousticRipples.push(ring);
      }
    }

    let disposed = false;
    const pendingUiTimers = new Set<number>();
    const deferUiUpdate = (update: () => void) => {
      const timer = window.setTimeout(() => {
        pendingUiTimers.delete(timer);
        if (!disposed) update();
      }, 0);
      pendingUiTimers.add(timer);
    };
    if (!previewOnly) {
      createHumanoidInstance(localPlayerRef.current.avatar, maxAniso)
        .then((inst) => {
          if (disposed) {
            disposeObject3D(inst.root);
            return;
          }
          const groundedY = clampGroundedWorldY(0, simRef.current.y);
          simRef.current.y = groundedY;
          inst.root.position.set(simRef.current.x, groundedY, simRef.current.z);
          inst.root.rotation.y = simRef.current.rotationY;
          if (activeBookIdRef.current) {
            const spec = getBookById(activeBookIdRef.current);
            setHumanoidHeldBook(inst, spec ? spec.spineColor : null);
          }
          scene.add(inst.root);
          localInstRef.current = inst;
        })
        .catch(() => undefined);
    }

    const remoteInsts = new Map<string, HumanoidInstance>();
    const spawningRemotes = new Set<string>();

    const bridge = previewOnly
      ? null
      : createWorldSyncBridge(roomCode, {
          onPlayerUpdate: (incoming) => {
            if (incoming.id === localPlayerRef.current.id) return;
            simRef.current.remotePlayers.set(incoming.id, {
              ...incoming,
              updatedAt: Date.now(),
            });
          },
          onPlayerLeave: (leftId) => {
            simRef.current.remotePlayers.delete(leftId);
          },
          onConsentRequest: (req) => {
            const sim = simRef.current;
            if (sim.state === 'seated' && sim.seatedAnchor?.tableId === req.tableId) {
              if (autoAcceptRef.current) {
                bridge?.sendConsentResponse({
                  requestId: req.id,
                  tableId: req.tableId,
                  requesterId: req.requesterId,
                  responderId: localPlayerRef.current.id,
                  responderName: localPlayerRef.current.name,
                  decision: 'allow',
                });
              } else {
                setIncomingConsent(req);
              }
            }
          },
          onConsentResponse: (res) => {
            const pending = waitingConsentRef.current;
            if (!pending || pending.req.id !== res.requestId) return;
            if (res.decision === 'allow') {
              commitSeat(pending.seat);
            } else {
              setWaitingConsent(null);
              waitingConsentRef.current = null;
              setZoneNotice(
                `${res.responderName} prefers quiet focus right now — try another open seat.`
              );
              setTimeout(() => setZoneNotice(null), 4500);
            }
          },
          onBookLoansSync: (loans) => callbacksRef.current.onBookLoansSync?.(loans),
          onMediaRequest: (req) => callbacksRef.current.onMediaRequest?.(req),
          onMediaVote: (vote) => callbacksRef.current.onMediaVote?.(vote),
          onMediaState: (st) => callbacksRef.current.onMediaState?.(st),
          onScreenShareState: (st) => callbacksRef.current.onScreenShareState?.(st),
        });
    bridgeRef.current = bridge;
    if (worldBridgeRef) worldBridgeRef.current = bridge;

    const hiddenPresenceTimer = window.setInterval(() => {
      if (!bridge || !document.hidden) return;
      const sim = simRef.current;
      const lp = localPlayerRef.current;
      const now = performance.now();
      const stateKey = `${sim.x.toFixed(2)},${sim.y.toFixed(2)},${sim.z.toFixed(2)},${sim.rotationY.toFixed(2)},${sim.state},${sim.seatedAnchor?.tableId ?? ''},${lp.isSpeaking},${getAvatarAppearanceKey(lp.avatar)},${lp.avatar.perfumeId ?? ''}`;
      sim.lastPublishMs = now;
      sim.lastPublishedStateKey = stateKey;
      bridge.publish({
        id: lp.id,
        name: lp.name,
        gmail: lp.gmail,
        avatar: lp.avatar,
        x: sim.x,
        y: sim.y,
        z: sim.z,
        floor: getFloorFromY(sim.y),
        rotationY: sim.rotationY,
        state: sim.state,
        emote: sim.emote,
        tableId: sim.seatedAnchor?.tableId ?? null,
        seatIndex: sim.seatedAnchor?.seatIndex ?? null,
        isSpeaking: lp.isSpeaking,
        subjectFocus: lp.subjectFocus,
        updatedAt: Date.now(),
      });
    }, 3_000);

    const handleBeforeUnload = () => {
      bridge?.leave(localPlayerRef.current.id);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    const onKeyDown = (e: KeyboardEvent) => {
      if (previewOnly) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'shift', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        if (k === ' ' && activeVehicleRef.current) e.preventDefault();
        simRef.current.keys.add(k);
      } else if (k === 'e') {
        e.preventDefault();
        attemptInteractE(null);
      } else if (k === 'escape' && simRef.current.state === 'seated') {
        standUp();
      } else if (['1', '2', '3', '4'].includes(k)) {
        const map: Record<string, EmoteKind> = {
          '1': 'wave',
          '2': 'thumbs',
          '3': 'stretch',
          '4': 'focus',
        };
        simRef.current.emote = map[k];
        simRef.current.emoteUntil = performance.now() + 2600;
        sfx.playUiClick();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.key.toLowerCase());
    };

    const onMouseDown = (e: MouseEvent) => {
      if (previewOnly) return;
      simRef.current.isDragging = true;
      simRef.current.lastMouseX = e.clientX;
      simRef.current.lastMouseY = e.clientY;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!simRef.current.isDragging) return;
      const dx = e.clientX - simRef.current.lastMouseX;
      const dy = e.clientY - simRef.current.lastMouseY;
      simRef.current.lastMouseX = e.clientX;
      simRef.current.lastMouseY = e.clientY;
      simRef.current.camYaw -= dx * 0.005;
      simRef.current.camPitch = THREE.MathUtils.clamp(
        simRef.current.camPitch + dy * 0.004,
        0.16,
        1.02
      );
    };
    const onMouseUp = () => {
      simRef.current.isDragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (previewOnly) return;
      simRef.current.camDist = THREE.MathUtils.clamp(
        simRef.current.camDist + e.deltaY * 0.004,
        3.2,
        10.2
      );
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    mountEl.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    mountEl.addEventListener('wheel', onWheel, { passive: true });

    // One finger dragged across the view looks around, like the mouse.
    const onTouchStart = (e: TouchEvent) => {
      if (previewOnly || e.touches.length !== 1) return;
      const t = e.touches[0];
      simRef.current.isDragging = true;
      simRef.current.lastMouseX = t.clientX;
      simRef.current.lastMouseY = t.clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      onMouseMove({ clientX: t.clientX, clientY: t.clientY } as MouseEvent);
    };
    const onTouchEnd = () => {
      simRef.current.isDragging = false;
    };
    mountEl.addEventListener('touchstart', onTouchStart, { passive: true });
    mountEl.addEventListener('touchmove', onTouchMove, { passive: true });
    mountEl.addEventListener('touchend', onTouchEnd);
    mountEl.addEventListener('touchcancel', onTouchEnd);

    const onResize = () => {
      if (!mountEl) return;
      const w = mountEl.clientWidth || window.innerWidth;
      const h = mountEl.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      postFx?.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    let postFx: PostFx | null = null;
    let postFxFailed = false;

    let rafId = 0;
    let lastTime = performance.now();
    let lastRenderMs = 0;
    let frameCounter = 0;
    let lastHudSyncMs = 0;
    let lastFloorTracked: FloorIndex = 0;
    let lastOccupancyKey = '';
    let lastNearestSeatKey = '';
    let lastNearestDoorId = '';
    let lastNearestShelfId = '';
    let lastSeatedTablePeersKey = '';
    let lastLabelsKey = '';
    let lastNearestVehicleId = '';
    let lastOutdoorFlag = false;
    let lastLandmarkId = 'library';
    const projVec = new THREE.Vector3();
    const desiredCamPos = new THREE.Vector3();
    const camTarget = new THREE.Vector3(0, 1.2, 0.8);
    const tmpLookTarget = new THREE.Vector3();
    const tmpGpsStart = new THREE.Vector3();
    const tmpGpsEnd = new THREE.Vector3();
    const camFwd = new THREE.Vector3();
    const qTarget = new THREE.Quaternion();
    const qCur = new THREE.Quaternion();
    const upAxis = new THREE.Vector3(0, 1, 0);
    const tmpEuler = new THREE.Euler();

    let dampedJourney = 0;
    let dampedPtrX = 0;
    let dampedPtrY = 0;
    let openElapsed = 0;
    let dollyElapsed = 0;
    const splineTmpPos = new THREE.Vector3();
    const splineTmpLook = new THREE.Vector3();

    let readyNotified = false;
    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.12);
      lastTime = now;
      const wallNow = Date.now();
      const tSec = now / 1000;
      const sim = simRef.current;

      if (sim.emote !== 'none' && now > sim.emoteUntil) {
        sim.emote = 'none';
      }

      // Drive custom GLSL shader time uniforms smoothly in O(1) GPU calls
      sharedLampHaloMat.uniforms.uTime.value = tSec;
      dustMat.uniforms.uTime.value = tSec;
      seatRingMat.uniforms.uTime.value = tSec;

      if (previewOnly) {
        openElapsed = Math.min(1.4, openElapsed + dt);
        const openEase = 1 - Math.pow(1 - openElapsed / 1.4, 3);
        const targetJ = THREE.MathUtils.clamp(previewJourneyRef?.current ?? 0, 0, 1);
        dampedJourney = THREE.MathUtils.lerp(dampedJourney, targetJ, 1 - Math.exp(-5.5 * dt));

        if (heroTitleMesh) {
          heroTitleMesh.visible = dampedJourney < 0.38;
        }
        if (tableTitleMesh) {
          tableTitleMesh.visible = dampedJourney >= 0.45 && dampedJourney <= 0.88;
        }
        if (heroOpenBookGroup) {
          heroOpenBookGroup.position.y = 2.02 + Math.sin(tSec * 1.4) * 0.045;
          heroOpenBookGroup.rotation.y = 0.72 + dampedPtrX * 0.14;
        }
        acousticRipples.forEach((ring) => {
          const ph = ((tSec * 0.42 + (ring.userData.phase as number)) % 1);
          const sc = 1 + ph * 1.35;
          ring.scale.set(sc, sc, 1);
          (ring.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.42;
        });

        const ptr = previewPointerRef?.current ?? { x: 0, y: 0 };
        const pAlpha = 1 - Math.exp(-6.5 * dt);
        dampedPtrX = THREE.MathUtils.lerp(dampedPtrX, ptr.x, pAlpha);
        dampedPtrY = THREE.MathUtils.lerp(dampedPtrY, ptr.y, pAlpha);

        if (enteringRef.current) {
          dollyElapsed = Math.min(1, dollyElapsed + dt / 0.65);
          const entranceRig = doorRigsRef.current[0];
          if (entranceRig) {
            entranceRig.isOpen = true;
            entranceRig.swingSign = -1;
            entranceRig.angle = THREE.MathUtils.lerp(
              entranceRig.angle,
              -(92 * Math.PI) / 180,
              1 - Math.exp(-9 * dt)
            );
            updateDoorInstanceMatrices(0, false);
          }
          const dollyEase = 1 - Math.pow(1 - dollyElapsed, 2);
          camera.position.set(
            THREE.MathUtils.lerp(-0.35, 0.0, dollyEase),
            THREE.MathUtils.lerp(1.98, 1.82, dollyEase),
            THREE.MathUtils.lerp(5.8, 12.6, dollyEase)
          );
          camera.lookAt(0, 1.8, 15.2);
        } else {
          camCurve.getPoint(dampedJourney, splineTmpPos);
          lookCurve.getPoint(dampedJourney, splineTmpLook);
          const startYOff = (1 - openEase) * 2.2;
          const startZOff = (1 - openEase) * 1.4;
          camera.position.set(
            splineTmpPos.x + dampedPtrX * 0.55,
            splineTmpPos.y + startYOff - dampedPtrY * 0.24,
            splineTmpPos.z + startZOff
          );
          camera.lookAt(
            splineTmpLook.x + dampedPtrX * 0.28,
            splineTmpLook.y - dampedPtrY * 0.14,
            splineTmpLook.z
          );
        }
      } else {
        let turnDelta = 0;
        const drivingVehicle = activeVehicleRef.current;
        if (drivingVehicle) {
          const throttle =
            (sim.keys.has('w') || sim.keys.has('arrowup') ? 1 : 0) -
            (sim.keys.has('s') || sim.keys.has('arrowdown') ? 1 : 0);
          const steer =
            (sim.keys.has('a') || sim.keys.has('arrowleft') ? 1 : 0) -
            (sim.keys.has('d') || sim.keys.has('arrowright') ? 1 : 0);
          const handbrake = sim.keys.has(' ');
          stepVehiclePhysics({
            vehicle: drivingVehicle,
            allVehicles: vehicleRuntimesRef.current,
            throttle,
            steer,
            handbrake,
            dt,
          });
          sim.x = drivingVehicle.x;
          sim.y = 0;
          sim.z = drivingVehicle.z;
          sim.rotationY = drivingVehicle.yaw;
          sim.vx = Math.sin(drivingVehicle.yaw) * drivingVehicle.speed;
          sim.vz = Math.cos(drivingVehicle.yaw) * drivingVehicle.speed;
          sim.state = 'idle';
          sfx.updateVehiclePurr(
            Math.abs(drivingVehicle.speed) / drivingVehicle.spec.maxSpeed,
            drivingVehicle.spec.kind
          );
        } else if (sim.state !== 'seated') {
          let inputFwd = 0;
          let inputRight = 0;
          if (sim.keys.has('w') || sim.keys.has('arrowup')) inputFwd += 1;
          if (sim.keys.has('s') || sim.keys.has('arrowdown')) inputFwd -= 1;
          if (sim.keys.has('a') || sim.keys.has('arrowleft')) inputRight -= 1;
          if (sim.keys.has('d') || sim.keys.has('arrowright')) inputRight += 1;

          camera.getWorldDirection(camFwd);
          const { moveX, moveZ } = computeCameraRelativeMove(
            camFwd.x,
            camFwd.z,
            inputFwd,
            inputRight
          );

          const hasInput = Math.hypot(moveX, moveZ) > 0.01;
          if (hasInput) {
            const isJog = sim.keys.has('shift');
            const speed = isJog ? 6.4 : 4.2;
            const accel = 1 - Math.exp(-10 * dt);
            sim.vx = THREE.MathUtils.lerp(sim.vx, moveX * speed, accel);
            sim.vz = THREE.MathUtils.lerp(sim.vz, moveZ * speed, accel);

            const targetAngle = Math.atan2(moveX, moveZ);
            qCur.setFromAxisAngle(upAxis, sim.rotationY);
            qTarget.setFromAxisAngle(upAxis, targetAngle);
            qCur.slerp(qTarget, 1 - Math.exp(-12 * dt));
            tmpEuler.setFromQuaternion(qCur, 'YXZ');
            turnDelta = tmpEuler.y - sim.rotationY;
            sim.rotationY = tmpEuler.y;

            if (sim.y < 1.0 && sim.z > 15.1) {
              const outRes = resolveOutdoorMovement(sim.x, sim.z, sim.vx * dt, sim.vz * dt, 0.34);
              sim.x = outRes.x;
              sim.z = outRes.z;
              sim.y = 0;
              sim.state = isJog ? 'jog' : 'walk';
            } else {
              const resolved = resolveGrandLibraryMovement(
                sim.x,
                sim.y,
                sim.z,
                sim.vx * dt,
                sim.vz * dt,
                0.34,
                closedDoorsSetRef.current
              );
              sim.x = resolved.x;
              const floorBaseY = getFloorFromY(resolved.y) * FLOOR_HEIGHT;
              sim.y = clampGroundedWorldY(resolved.onStairs ? 0 : floorBaseY, resolved.y);
              sim.z = resolved.z;
              sim.state = resolved.onStairs ? 'climb' : isJog ? 'jog' : 'walk';
            }
            sfx.playFootstep();
          } else {
            const decel = 1 - Math.exp(-14 * dt);
            sim.vx = THREE.MathUtils.lerp(sim.vx, 0, decel);
            sim.vz = THREE.MathUtils.lerp(sim.vz, 0, decel);
            if (Math.hypot(sim.vx, sim.vz) < 0.08) {
              sim.vx = 0;
              sim.vz = 0;
              sim.state = 'idle';
            } else if (sim.y < 1.0 && sim.z > 15.1) {
              const outRes = resolveOutdoorMovement(sim.x, sim.z, sim.vx * dt, sim.vz * dt, 0.34);
              sim.x = outRes.x;
              sim.z = outRes.z;
              sim.y = 0;
            } else {
              const resolved = resolveGrandLibraryMovement(
                sim.x,
                sim.y,
                sim.z,
                sim.vx * dt,
                sim.vz * dt,
                0.34,
                closedDoorsSetRef.current
              );
              sim.x = resolved.x;
              sim.y = resolved.y;
              sim.z = resolved.z;
            }
          }
        }

        const groundSpeed = Math.hypot(sim.vx, sim.vz);
        const myFloor = getFloorFromY(sim.y);
        const onStairsSpan = Math.abs(sim.y - myFloor * FLOOR_HEIGHT) > 0.25;
        const isOutNow = myFloor === 0 && sim.z > 15.1;

        outdoorCampus.waterUniforms.uTime.value = tSec;
        outdoorCampus.windUniforms.uTime.value = tSec;

        // Strict Indoor/Outdoor Zone Culling
        outdoorCampus.group.visible = myFloor === 0;
        vehicleFleet.fleetGroup.visible = myFloor === 0;
        floorGroups.forEach((fg, idx) => {
          if (isOutNow) {
            fg.visible = idx === 0;
          } else {
            fg.visible = idx === myFloor || (onStairsSpan && Math.abs(idx - myFloor) <= 1);
          }
        });
        stairGroups.forEach((sg, idx) => {
          const st = LIBRARY_STAIRCASES[idx];
          sg.visible = !isOutNow && (st.fromFloor === myFloor || st.toFloor === myFloor);
        });
        chandGroup.visible = myFloor >= 1;
        particles.visible = graphicsRef.current !== 'ultra-lite';

        // Keep player contact shadow flush with floor beneath shoe soles
        playerShadow.position.set(sim.x, sim.y + 0.006, sim.z);

        // Real Live Connected Humans (NO bots/companions)
        const activePeers = new Map<string, WorldPlayerState>();
        sim.remotePlayers.forEach((p, id) => {
          if (isWorldPlayerFresh(p.updatedAt, wallNow)) activePeers.set(id, p);
        });

        // Automatic Proximity Detection Doors on visible active floor only
        const targetOpenAngle = (92 * Math.PI) / 180;
        let doorStateDirty = false;
        let doorAnimDirty = myFloor !== lastFloorTracked;
        doorRigsRef.current.forEach((rig) => {
          if (Math.abs(rig.spec.floor - myFloor) > 1) return;
          let closestDist =
            rig.spec.floor === myFloor
              ? Math.hypot(sim.x - rig.spec.x, sim.z - rig.spec.z)
              : Infinity;
          let closestZ = rig.spec.floor === myFloor ? sim.z : rig.spec.z;
          activePeers.forEach((peer) => {
            if ((peer.floor ?? 0) === rig.spec.floor) {
              const d = Math.hypot(peer.x - rig.spec.x, peer.z - rig.spec.z);
              if (d < closestDist) {
                closestDist = d;
                closestZ = peer.z;
              }
            }
          });

          if (!rig.manualOverride) {
            if (closestDist <= 2.6 && !rig.isOpen) {
              rig.isOpen = true;
              rig.swingSign = closestZ >= rig.spec.z ? 1 : -1;
              sfx.playDoorLatch();
              doorStateDirty = true;
            } else if (closestDist > 3.2 && rig.isOpen) {
              rig.isOpen = false;
              doorStateDirty = true;
            }
          } else if (closestDist > 3.8) {
            rig.manualOverride = false;
          }

          const target = rig.isOpen ? rig.swingSign * targetOpenAngle : 0;
          if (Math.abs(target - rig.angle) > 0.001) {
            rig.angle = THREE.MathUtils.lerp(rig.angle, target, 1 - Math.exp(-7 * dt));
            doorAnimDirty = true;
          } else if (rig.angle !== target) {
            rig.angle = target;
            doorAnimDirty = true;
          }
        });
        if (doorAnimDirty) {
          updateDoorInstanceMatrices(myFloor, onStairsSpan);
        }
        if (doorStateDirty) {
          syncDoorStatusState();
        }

        // Physical Open Book Resting on Seated Desk if User Has an Active Taken Book
        if (deskBookMeshRef.current) {
          if (sim.state === 'seated' && sim.seatedAnchor && activeBookIdRef.current) {
            const tb = ALL_LIBRARY_TABLES.find((t) => t.id === sim.seatedAnchor?.tableId);
            if (tb) {
              deskBookMeshRef.current.visible = true;
              deskBookMeshRef.current.position.set(
                (sim.x + tb.x) * 0.5,
                tb.y + 0.805,
                (sim.z + tb.z) * 0.5
              );
            }
          } else {
            deskBookMeshRef.current.visible = false;
          }
        }

        // Update Local Rig locked cleanly to ground/stair surface or active vehicle saddle
        if (localInstRef.current) {
          if (drivingVehicle) {
            if (drivingVehicle.spec.kind === 'car') {
              localInstRef.current.root.visible = false;
            } else {
              localInstRef.current.root.visible = true;
              localInstRef.current.root.position.set(drivingVehicle.x, 0.42, drivingVehicle.z);
              localInstRef.current.root.rotation.y = drivingVehicle.yaw;
              localInstRef.current.root.rotation.z = drivingVehicle.leanAngle * 0.65;
              updateHumanoidAnimation(localInstRef.current, 'seated', dt, tSec, false, undefined, 0, 0);
            }
          } else {
            localInstRef.current.root.visible = true;
            localInstRef.current.root.rotation.z = 0;
            localInstRef.current.root.position.set(sim.x, sim.y, sim.z);
            localInstRef.current.root.rotation.y = sim.rotationY;
            updateHumanoidAnimation(
              localInstRef.current,
              sim.state,
              dt,
              tSec,
              localPlayerRef.current.isSpeaking,
              sim.emote,
              groundSpeed,
              turnDelta
            );
          }
        }

        // Camera Modes: Lookbook vs Seated vs Vehicle GTA Chase vs Follow
        const camSpring = 1 - Math.exp(-8 * dt);
        if (drivingVehicle) {
          const chaseDist = drivingVehicle.spec.kind === 'bike' ? 4.4 : 6.2;
          const chaseHeight = drivingVehicle.spec.kind === 'bike' ? 2.15 : 2.65;
          const fwdYaw = drivingVehicle.yaw;
          desiredCamPos.set(
            drivingVehicle.x - Math.sin(fwdYaw) * chaseDist,
            chaseHeight,
            drivingVehicle.z - Math.cos(fwdYaw) * chaseDist
          );
          tmpLookTarget.set(
            drivingVehicle.x + Math.sin(fwdYaw) * 2.4,
            1.15,
            drivingVehicle.z + Math.cos(fwdYaw) * 2.4
          );
          camTarget.lerp(tmpLookTarget, camSpring);
        } else if (lookbookRef.current) {
          const orbitAngle = sim.rotationY + 0.24;
          desiredCamPos.set(
            sim.x + Math.sin(orbitAngle) * 2.65,
            sim.y + 1.18,
            sim.z + Math.cos(orbitAngle) * 2.65
          );
          tmpLookTarget.set(sim.x, sim.y + 0.88, sim.z);
          camTarget.lerp(tmpLookTarget, camSpring);
        } else if (sim.state === 'seated' && sim.seatedAnchor) {
          const tb = ALL_LIBRARY_TABLES.find((t) => t.id === sim.seatedAnchor?.tableId);
          const tx = tb ? tb.x : sim.x;
          const tz = tb ? tb.z : sim.z;
          const behindZ = sim.seatedAnchor.seatZ > tz ? 2.85 : -2.85;
          desiredCamPos.set(sim.x * 0.55 + tx * 0.45, sim.y + 2.65, tz + behindZ);
          tmpLookTarget.set(tx, sim.y + 0.95, tz);
          camTarget.lerp(tmpLookTarget, camSpring);
        } else {
          const horiz = Math.cos(sim.camPitch) * sim.camDist;
          const vert = Math.sin(sim.camPitch) * sim.camDist + 1.12;
          desiredCamPos.set(
            sim.x + Math.sin(sim.camYaw) * horiz,
            sim.y + vert,
            sim.z + Math.cos(sim.camYaw) * horiz
          );
          tmpLookTarget.set(sim.x, sim.y + 1.18, sim.z);
          camTarget.lerp(tmpLookTarget, camSpring);
        }
        const inVestibuleCam =
          myFloor === 0 && (sim.z > 10.2 || (sim.z > 7.0 && Math.abs(sim.x) < 2.6));
        const minCamX = isOutNow
          ? CAMPUS_OUTER_BOUNDS.minX + 0.6
          : inVestibuleCam && sim.z > 11.2
            ? VESTIBULE_BOUNDS.minX + 0.35
            : GRAND_HALL_BOUNDS.minX + 0.45;
        const maxCamX = isOutNow
          ? CAMPUS_OUTER_BOUNDS.maxX - 0.6
          : inVestibuleCam && sim.z > 11.2
            ? VESTIBULE_BOUNDS.maxX - 0.35
            : GRAND_HALL_BOUNDS.maxX - 0.45;
        const minCamZ = isOutNow ? CAMPUS_OUTER_BOUNDS.minZ + 0.6 : GRAND_HALL_BOUNDS.minZ + 0.45;
        const maxCamZ = isOutNow
          ? CAMPUS_OUTER_BOUNDS.maxZ - 0.6
          : inVestibuleCam
            ? VESTIBULE_BOUNDS.maxZ - 0.35
            : GRAND_HALL_BOUNDS.maxZ - 0.45;

        // Radial spring-arm wall pullback so camera NEVER flips past player onto wrong side of sim
        const offX = desiredCamPos.x - sim.x;
        const offZ = desiredCamPos.z - sim.z;
        let armScale = 1;
        if (offX > 0.01 && sim.x + offX > maxCamX) {
          armScale = Math.min(armScale, Math.max(0.18, (maxCamX - sim.x) / offX));
        } else if (offX < -0.01 && sim.x + offX < minCamX) {
          armScale = Math.min(armScale, Math.max(0.18, (minCamX - sim.x) / offX));
        }
        if (offZ > 0.01 && sim.z + offZ > maxCamZ) {
          armScale = Math.min(armScale, Math.max(0.18, (maxCamZ - sim.z) / offZ));
        } else if (offZ < -0.01 && sim.z + offZ < minCamZ) {
          armScale = Math.min(armScale, Math.max(0.18, (minCamZ - sim.z) / offZ));
        }
        desiredCamPos.x = THREE.MathUtils.clamp(sim.x + offX * armScale, minCamX, maxCamX);
        desiredCamPos.z = THREE.MathUtils.clamp(sim.z + offZ * armScale, minCamZ, maxCamZ);
        camera.position.lerp(desiredCamPos, camSpring);
        camera.lookAt(camTarget);

        // Dynamic cinematic FOV breathing (50 walk -> 42 seated/lookbook -> up to 58 driving chase)
        const targetFov = drivingVehicle
          ? 50 + (Math.abs(drivingVehicle.speed) / drivingVehicle.spec.maxSpeed) * 8
          : lookbookRef.current || sim.state === 'seated'
            ? 42
            : 50;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
          camera.updateProjectionMatrix();
        }

        // Shockwave VFX
        if (sim.shockwave.active) {
          shockRing.visible = true;
          sim.shockwave.age += dt;
          const p = sim.shockwave.age / 0.5;
          if (p >= 1) {
            sim.shockwave.active = false;
            shockRing.visible = false;
            (shockRing.material as THREE.MeshBasicMaterial).opacity = 0;
          } else {
            shockRing.position.set(sim.shockwave.x, sim.shockwave.y + 0.04, sim.shockwave.z);
            shockRing.scale.set(1 + p * 2.4, 1 + p * 2.4, 1);
            (shockRing.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
          }
        }

        // Auto-Return Shelf Arc Particle VFX
        if (returnFxRef.current.active) {
          returnArcPts.visible = true;
          returnFxRef.current.age += dt;
          const p = returnFxRef.current.age / 1.4;
          const mat = returnArcPts.material as THREE.PointsMaterial;
          if (p >= 1) {
            returnFxRef.current.active = false;
            returnArcPts.visible = false;
            mat.opacity = 0;
          } else {
            const attr = returnArcGeo.getAttribute('position') as THREE.BufferAttribute;
            for (let i = 0; i < returnArcCount; i++) {
              const frac = THREE.MathUtils.clamp(p - i * 0.015, 0, 1);
              const px = THREE.MathUtils.lerp(returnFxRef.current.from.x, returnFxRef.current.to.x, frac);
              const pz = THREE.MathUtils.lerp(returnFxRef.current.from.z, returnFxRef.current.to.z, frac);
              const py =
                THREE.MathUtils.lerp(returnFxRef.current.from.y, returnFxRef.current.to.y, frac) +
                Math.sin(frac * Math.PI) * 1.4;
              attr.setXYZ(i, px, py, pz);
            }
            attr.needsUpdate = true;
            mat.opacity = Math.sin(p * Math.PI) * 0.9;
          }
        }

        const gps = gpsTargetRef.current;
        if (gps) {
          gpsLine.visible = true;
          const gy = gps.floor * FLOOR_HEIGHT;
          tmpGpsStart.set(sim.x, sim.y + 0.08, sim.z);
          tmpGpsEnd.set(gps.x, gy + 0.08, gps.z);
          gpsLine.geometry.setFromPoints([tmpGpsStart, tmpGpsEnd]);
        } else {
          gpsLine.visible = false;
        }

        // Sync Remote Real Human Rigs Only
        remoteInsts.forEach((inst, id) => {
          if (!activePeers.has(id)) {
            scene.remove(inst.root);
            disposeObject3D(inst.root);
            remoteInsts.delete(id);
          }
        });

        activePeers.forEach((peer, id) => {
          const inst = remoteInsts.get(id);
          if (!inst) {
            if (!spawningRemotes.has(id)) {
              spawningRemotes.add(id);
              createHumanoidInstance(peer.avatar, maxAniso)
                .then((created) => {
                  spawningRemotes.delete(id);
                  if (disposed) {
                    disposeObject3D(created.root);
                    return;
                  }
                  const py = Math.max(0, peer.y ?? 0);
                  created.root.position.set(peer.x, py, peer.z);
                  created.root.rotation.y = peer.rotationY;
                  scene.add(created.root);
                  remoteInsts.set(id, created);
                })
                .catch(() => spawningRemotes.delete(id));
            }
          } else {
            const peerKey = getAvatarAppearanceKey(peer.avatar);
            if (inst.appliedAppearanceKey !== peerKey) {
              applyWardrobeToHumanoid(inst, peer.avatar, maxAniso);
            }
            const peerDx = peer.x - inst.root.position.x;
            const peerDz = peer.z - inst.root.position.z;
            const peerSpd = Math.hypot(peerDx, peerDz) / Math.max(dt, 0.016);
            inst.root.position.x = THREE.MathUtils.lerp(inst.root.position.x, peer.x, 0.25);
            inst.root.position.y = THREE.MathUtils.lerp(
              inst.root.position.y,
              Math.max(0, peer.y ?? 0),
              0.25
            );
            inst.root.position.z = THREE.MathUtils.lerp(inst.root.position.z, peer.z, 0.25);
            inst.root.rotation.y = THREE.MathUtils.lerp(inst.root.rotation.y, peer.rotationY, 0.25);
            updateHumanoidAnimation(
              inst,
              peer.state,
              dt,
              tSec,
              peer.isSpeaking,
              peer.emote ?? 'none',
              peerSpd,
              0
            );
          }
        });

        // Low-Data Bandwidth Delta Sync: transmit at 12Hz ONLY when moving/state changed or 3s heartbeat
        const stateKey = `${sim.x.toFixed(2)},${sim.y.toFixed(2)},${sim.z.toFixed(2)},${sim.rotationY.toFixed(2)},${sim.state},${sim.seatedAnchor?.tableId ?? ''},${localPlayerRef.current.isSpeaking},${getAvatarAppearanceKey(localPlayerRef.current.avatar)},${localPlayerRef.current.avatar.perfumeId ?? ''}`;
        const stateChanged = stateKey !== sim.lastPublishedStateKey;
        if (bridge && ((stateChanged && now - sim.lastPublishMs >= 80) || now - sim.lastPublishMs >= 2800)) {
          sim.lastPublishMs = now;
          sim.lastPublishedStateKey = stateKey;
          const lp = localPlayerRef.current;
          bridge.publish({
            id: lp.id,
            name: lp.name,
            gmail: lp.gmail,
            avatar: lp.avatar,
            x: sim.x,
            y: sim.y,
            z: sim.z,
            floor: myFloor,
            rotationY: sim.rotationY,
            state: sim.state,
            emote: sim.emote,
            tableId: sim.seatedAnchor?.tableId ?? null,
            seatIndex: sim.seatedAnchor?.seatIndex ?? null,
            isSpeaking: lp.isSpeaking,
            subjectFocus: lp.subjectFocus,
            updatedAt: wallNow,
          });
        }

        frameCounter++;
        if (frameCounter % 2 === 0 && now - lastHudSyncMs >= 75) {
          lastHudSyncMs = now;
          const lp = localPlayerRef.current;
          const selfState: WorldPlayerState = {
            id: lp.id,
            name: lp.name,
            gmail: lp.gmail,
            avatar: lp.avatar,
            x: sim.x,
            y: sim.y,
            z: sim.z,
            floor: myFloor,
            rotationY: sim.rotationY,
            state: sim.state,
            emote: sim.emote,
            tableId: sim.seatedAnchor?.tableId ?? null,
            seatIndex: sim.seatedAnchor?.seatIndex ?? null,
            isSpeaking: lp.isSpeaking,
            subjectFocus: lp.subjectFocus,
            updatedAt: wallNow,
          };

          const peersArr = Array.from(activePeers.values());
          const onlineCount = 1 + peersArr.length;
          const allList = [selfState, ...peersArr];

          const occupied = new Set<string>();
          allList.forEach((p) => {
            if (p.state === 'seated' && p.tableId !== null && p.seatIndex !== null) {
              occupied.add(`${p.tableId}:${p.seatIndex}`);
            }
          });
          const occupancyKey = `${onlineCount}|${myFloor}|${Array.from(occupied).sort().join(',')}|${peersArr.map((p) => `${p.id}:${p.x.toFixed(1)}`).join(',')}`;
          if (occupancyKey !== lastOccupancyKey) {
            lastOccupancyKey = occupancyKey;
            minimapLiveRef.current.otherPlayers = peersArr;
            deferUiUpdate(() => callbacksRef.current.onPresenceCountChange?.(onlineCount));
          }

          if (myFloor !== lastFloorTracked) {
            lastFloorTracked = myFloor;
            deferUiUpdate(() => setCurrentFloor(myFloor));
          }

          if (sim.state !== 'seated' && !drivingVehicle) {
            const near = isOutNow
              ? findNearestCampusSeat(sim.x, sim.z)
              : findNearestLibrarySeat(sim.x, sim.y, sim.z, occupied);
            const nearKey = near ? `${near.tableId}:${near.seatIndex}` : '';
            if (nearKey !== lastNearestSeatKey) {
              lastNearestSeatKey = nearKey;
              deferUiUpdate(() => setNearestSeat(near));
            }
            let nearVeh: CampusVehicleRuntime | null = null;
            if (myFloor === 0 && sim.z > 14.0) {
              let bestVd = 2.85;
              for (const vr of vehicleRuntimesRef.current) {
                const vd = Math.hypot(sim.x - vr.x, sim.z - vr.z);
                if (vd < bestVd) {
                  bestVd = vd;
                  nearVeh = vr;
                }
              }
            }
            const nearVid = nearVeh ? nearVeh.spec.id : '';
            if (nearVid !== lastNearestVehicleId) {
              lastNearestVehicleId = nearVid;
              nearestVehicleRef.current = nearVeh;
              const nextNearestVehicle = nearVeh
                ? { id: nearVeh.spec.id, name: nearVeh.spec.name, kind: nearVeh.spec.kind }
                : null;
              deferUiUpdate(() => setNearestVehicle(nextNearestVehicle));
            }
            const nearDoor = findNearestLibraryDoor(sim.x, sim.y, sim.z);
            const nearDoorId = nearDoor ? nearDoor.id : '';
            if (nearDoorId !== lastNearestDoorId) {
              lastNearestDoorId = nearDoorId;
              deferUiUpdate(() => setNearestDoor(nearDoor));
            }
            const nearSh = findNearestBookshelf(sim.x, myFloor, sim.z);
            const nearShId = nearSh ? nearSh.shelfId : '';
            if (nearShId !== lastNearestShelfId) {
              lastNearestShelfId = nearShId;
              deferUiUpdate(() => setNearestShelf(nearSh));
            }

            if (near) {
              seatRing.visible = true;
              seatRing.position.set(near.seatX, near.seatY + 0.04, near.seatZ);
              const pulse = 1 + Math.sin(tSec * 4.5) * 0.06;
              seatRing.scale.set(pulse, pulse, 1);
            } else {
              seatRing.visible = false;
            }
          } else {
            seatRing.visible = false;
            if (lastNearestSeatKey !== '') {
              lastNearestSeatKey = '';
              deferUiUpdate(() => setNearestSeat(null));
            }
            if (lastNearestDoorId !== '') {
              lastNearestDoorId = '';
              deferUiUpdate(() => setNearestDoor(null));
            }
            if (lastNearestShelfId !== '') {
              lastNearestShelfId = '';
              deferUiUpdate(() => setNearestShelf(null));
            }
            if (sim.seatedAnchor) {
              const tablePeers = allList.filter(
                (p) => p.state === 'seated' && p.tableId === sim.seatedAnchor?.tableId
              );
              const tpKey = tablePeers
                .map((p) => `${p.id}:${p.isSpeaking}:${p.avatar.outfitId ?? ''}`)
                .join('|');
              if (tpKey !== lastSeatedTablePeersKey) {
                lastSeatedTablePeersKey = tpKey;
                deferUiUpdate(() =>
                  callbacksRef.current.onSeatChange?.(sim.seatedAnchor, tablePeers)
                );
              }
            }
          }

          // Mutable ref + DOM dataset writes cleanly with ZERO React setState calls inside tick()
          minimapLiveRef.current.floor = myFloor;
          minimapLiveRef.current.playerX = sim.x;
          minimapLiveRef.current.playerZ = sim.z;
          minimapLiveRef.current.playerRotationY = sim.rotationY;
          minimapLiveRef.current.isOutdoor = isOutNow;
          minimapLiveRef.current.vehicles = vehicleRuntimesRef.current.map((vr) => ({
            id: vr.spec.id,
            kind: vr.spec.kind,
            x: vr.x,
            z: vr.z,
            yaw: vr.yaw,
          }));

          if (isOutNow !== lastOutdoorFlag) {
            lastOutdoorFlag = isOutNow;
            deferUiUpdate(() => setIsOutdoorZone(isOutNow));
          }
          const lmNow = isOutNow ? detectCampusLandmark(sim.x, sim.z) : null;
          const lmIdNow = lmNow ? lmNow.id : isOutNow ? 'campus-grounds' : 'library';
          if (lmIdNow !== lastLandmarkId) {
            lastLandmarkId = lmIdNow;
            const nextLandmarkName = lmNow
              ? lmNow.name
              : isOutNow
                ? 'Campus Grounds'
                : 'The Library';
            deferUiUpdate(() => setCampusLandmarkName(nextLandmarkName));
          }

          const wd = worldDivRef.current;
          if (wd) {
            wd.dataset.playerX = sim.x.toFixed(2);
            wd.dataset.playerY = sim.y.toFixed(2);
            wd.dataset.playerZ = sim.z.toFixed(2);
            wd.dataset.playerFloor = String(myFloor);
            wd.dataset.playerState = sim.state;
            wd.dataset.zone = isOutNow ? 'outdoor' : 'indoor';
            wd.dataset.vehicle = drivingVehicle ? drivingVehicle.spec.id : 'none';
            wd.dataset.campusLandmark = lmIdNow;
            wd.dataset.onlineCount = String(onlineCount);
            wd.dataset.drawCalls = String(renderer.info.render.calls);
            wd.dataset.textures = String(renderer.info.memory.textures);
            wd.dataset.geometries = String(renderer.info.memory.geometries);
          }

          const tableSummaries: TableOccupancyInfo[] = ALL_LIBRARY_TABLES.map((tb) => ({
            tableId: tb.id,
            floor: tb.floor,
            floorLabel: tb.floorLabel,
            tableNumber: tb.tableNumber,
            label: tb.label,
            subjectCode: tb.subjectCode,
            zone: tb.zone,
            members: allList.filter((p) => p.state === 'seated' && p.tableId === tb.id),
          }));
          if (frameCounter % 24 === 0) {
            deferUiUpdate(() => callbacksRef.current.onTablesUpdate?.(tableSummaries));
          }

          if (frameCounter % 10 === 0) {
            const cw = mountEl.clientWidth || width;
            const ch = mountEl.clientHeight || height;
            const nextLabels: ProjectedLabel[] = [];

            if (!isOutNow) {
              tableSummaries
                .filter((tb) => tb.floor === myFloor)
                .forEach((tb) => {
                  const spec = ALL_LIBRARY_TABLES.find((t) => t.id === tb.tableId)!;
                  projVec.set(spec.x, spec.y + 1.56, spec.z).project(camera);
                  if (projVec.z < 1) {
                    nextLabels.push({
                      id: tb.tableId,
                      x: Math.round((projVec.x * 0.5 + 0.5) * cw),
                      y: Math.round((-projVec.y * 0.5 + 0.5) * ch),
                      text: `T${tb.tableNumber} · ${zoneLabel(tb.zone)}`,
                      subtext: `${tb.members.length}/4 · ${tableSubjectName(tb.subjectCode)}`,
                      kind: 'table',
                    });
                  }
                });
            }

            allList
              .filter((p) => p.floor === myFloor)
              .forEach((p) => {
                const isSelf = p.id === lp.id;
                projVec.set(p.x, (p.y ?? 0) + 2.08, p.z).project(camera);
                if (projVec.z < 1) {
                  nextLabels.push({
                    id: `pl-${p.id}`,
                    x: Math.round((projVec.x * 0.5 + 0.5) * cw),
                    y: Math.round((-projVec.y * 0.5 + 0.5) * ch),
                    text: isSelf ? `${p.name} (You)` : p.name,
                    subtext: undefined,
                    isSpeaking: p.isSpeaking,
                    kind: 'player',
                  });
                }
              });

            const lblKey = nextLabels
              .map((l) => `${l.id}:${l.x}:${l.y}:${l.subtext ?? ''}:${l.isSpeaking ? 1 : 0}`)
              .join('|');
            if (lblKey !== lastLabelsKey) {
              lastLabelsKey = lblKey;
              deferUiUpdate(() => setLabels(nextLabels));
            }
          }
        }
      }

      // Adaptive GPU frame-pacing: pause hidden tabs, ease background preview on CPU WebGL, and 30fps on Ultra-Lite
      const minRenderInterval = document.hidden
        ? 500
        : previewOnly && isSoftwareWebGL
          ? 90
          : graphicsRef.current === 'ultra-lite'
            ? isSoftwareWebGL
              ? 55
              : 32
            : 0;
      if (now - lastRenderMs >= minRenderInterval) {
        const frameDt = now - lastRenderMs;
        lastRenderMs = now;
        // Smooth and 4K Studio get the post-processed look; Ultra-Lite and software GL render direct.
        const wantFx =
          graphicsRef.current !== 'ultra-lite' && !isSoftwareWebGL && !previewOnly && !skipPostProcessing();
        if (wantFx && !postFx && !postFxFailed) {
          try {
            postFx = createPostFx(renderer, scene, camera, graphicsRef.current, { watchdog: !forceFullRendering() });
          } catch (err) {
            console.warn('Post-processing unavailable, rendering directly.', err);
          }
          postFxFailed = !postFx;
          renderer.domElement.dataset.postfx = postFx ? 'on' : 'off';
        } else if (!wantFx && postFx) {
          postFx.dispose();
          postFx = null;
          renderer.domElement.dataset.postfx = 'off';
        }
        if (postFx) {
          postFx.setTier(graphicsRef.current);
          postFx.render(frameDt);
        } else {
          renderer.render(scene, camera);
        }
        if (!readyNotified) {
          readyNotified = true;
          onSceneReadyRef.current?.();
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    renderer.compile(scene, camera);
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      pendingUiTimers.forEach((timer) => window.clearTimeout(timer));
      pendingUiTimers.clear();
      cancelAnimationFrame(rafId);
      window.clearInterval(hiddenPresenceTimer);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      mountEl.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      mountEl.removeEventListener('wheel', onWheel);
      mountEl.removeEventListener('touchstart', onTouchStart);
      mountEl.removeEventListener('touchmove', onTouchMove);
      mountEl.removeEventListener('touchend', onTouchEnd);
      mountEl.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('resize', onResize);
      if (bridge) {
        bridge.leave(localPlayerRef.current.id);
        bridge.dispose();
      }
      sfx.stopVehiclePurr();
      outdoorCampus.dispose();
      vehicleFleet.dispose();
      disposeObject3D(scene);
      activeEnvRT.dispose();
      activeSkyTex?.dispose();
      disposePbrTextureCache();
      postFx?.dispose();
      renderer.dispose();
      rendererRef.current = null;
      sceneRefs.current = null;
      localInstRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, previewOnly]);

  const activeTheme = useMemo(() => LIBRARY_3D_THEMES[themeId], [themeId]);
  const nearDoorIsOpen = nearestDoor ? openDoorIds.includes(nearestDoor.id) : false;

  return (
    <div
      ref={worldDivRef}
      className="relative h-full w-full overflow-hidden select-none"
      data-testid={previewOnly ? 'library-world-preview' : 'library-world'}
      data-player-x="0"
      data-player-y="0"
      data-player-z="4.6"
      data-player-floor={currentFloor}
      data-player-state="idle"
      data-zone={isOutdoorZone ? 'outdoor' : 'indoor'}
      data-vehicle={activeVehicle?.id ?? 'none'}
      data-campus-landmark={isOutdoorZone ? campusLandmarkName : 'library'}
      data-online-count="1"
      data-door-target={nearestDoor?.id ?? ''}
      data-open-doors={openDoorIds.join(',')}
      data-closed-doors={closedDoorIds.join(',')}
      data-draw-calls="0"
      data-textures="0"
      data-geometries="0"
    >
      <div
        ref={mountRef}
        data-testid={previewOnly ? 'library-world-preview-canvas' : 'library-world-canvas'}
        className="h-full w-full touch-none"
      />

      {/* Touch walking: shown only on touch screens, where there is no keyboard. Drag the
          view with one finger to look around. */}
      {!previewOnly && !seatedAnchor && !waitingConsent && (
        <div
          role="group"
          aria-label="Walk"
          className="pointer-events-auto absolute bottom-6 right-4 z-20 hidden grid-cols-3 gap-1.5 pointer-coarse:grid"
        >
          {(
            [
              ['', ''],
              ['arrowup', 'Walk forward'],
              ['', ''],
              ['arrowleft', 'Walk left'],
              ['arrowdown', 'Walk back'],
              ['arrowright', 'Walk right'],
            ] as const
          ).map(([key, label], i) =>
            key ? (
              <button
                key={key}
                type="button"
                aria-label={label}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  simRef.current.keys.add(key);
                }}
                onPointerUp={() => simRef.current.keys.delete(key)}
                onPointerCancel={() => simRef.current.keys.delete(key)}
                onLostPointerCapture={() => simRef.current.keys.delete(key)}
                onContextMenu={(e) => e.preventDefault()}
                className="flex h-14 w-14 touch-none items-center justify-center rounded-xl border border-white/20 bg-[rgba(18,26,51,0.82)] text-white shadow-lg active:bg-[#e8a831] active:text-[#121a33]"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                  style={{ transform: `rotate(${key === 'arrowup' ? 0 : key === 'arrowright' ? 90 : key === 'arrowdown' ? 180 : 270}deg)` }}
                >
                  <path d="M12 19V5M5 12l7-7 7 7" />
                </svg>
              </button>
            ) : (
              <span key={`gap-${i}`} aria-hidden="true" />
            )
          )}
        </div>
      )}

      {!previewOnly && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 58%, rgba(10, 8, 6, 0.38) 100%)',
          }}
        />
      )}

      {!previewOnly && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {labels.map((lbl) =>
            lbl.kind === 'table' ? (
              <div
                key={lbl.id}
                style={{
                  transform: `translate(-50%, -50%) translate(${lbl.x}px, ${lbl.y}px)`,
                }}
                className="absolute left-0 top-0 rounded-full border border-white/15 bg-black/60 px-2.5 py-0.5 text-center backdrop-blur-md"
              >
                <p className="text-[12px] font-semibold tracking-wide text-white">
                  {lbl.text}
                </p>
                {lbl.subtext && (
                  <p className="font-mono text-[12.5px] tabular-nums text-white/70">
                    {lbl.subtext}
                  </p>
                )}
              </div>
            ) : (
              <div
                key={lbl.id}
                style={{
                  transform: `translate(-50%, -100%) translate(${lbl.x}px, ${lbl.y}px)`,
                }}
                className="absolute left-0 top-0 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-[12px] font-medium text-white backdrop-blur-md"
              >
                {lbl.isSpeaking && (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                )}
                <span>{lbl.text}</span>
                {lbl.subtext && (
                  <span className="text-[12.5px] text-amber-200/85">· {lbl.subtext}</span>
                )}
              </div>
            )
          )}
        </div>
      )}

      {!previewOnly && (
        <LibraryMinimap
          floor={currentFloor}
          liveRef={minimapLiveRef}
          gpsTarget={gpsTarget}
          onSelectGpsTarget={setGpsTarget}
          onExpandBlueprint={() => onExpandBlueprint?.()}
        />
      )}

      {!previewOnly && zoneNotice && (
        <div
          data-testid="zone-or-consent-notice"
          className="pointer-events-auto fixed top-20 left-1/2 z-40 -translate-x-1/2 rounded-2xl border border-amber-400/45 bg-black/85 px-4 py-2.5 text-xs font-medium text-amber-200 shadow-2xl backdrop-blur-xl"
        >
          {zoneNotice}
        </div>
      )}

      {!previewOnly && waitingConsent && (
        <div
          data-testid="waiting-consent-banner"
          className="pointer-events-auto fixed bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-2xl border border-sky-400/45 bg-black/85 px-4 py-2.5 text-xs font-medium text-sky-200 shadow-2xl backdrop-blur-xl"
        >
          Waiting for tablemate consent at {waitingConsent.floorLabel} · Table{' '}
          {waitingConsent.tableNumber}...
        </div>
      )}

      {!previewOnly && incomingConsent && (
        <div
          data-testid="incoming-consent-card"
          className="pointer-events-auto fixed top-20 right-4 z-50 w-80 rounded-2xl border border-white/25 bg-black/85 p-4 shadow-2xl backdrop-blur-2xl"
        >
          <p className="text-[12px] font-semibold text-amber-300">
            Seat Consent Request
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-white">
            <strong>{incomingConsent.requesterName}</strong> (
            <span className="capitalize">{incomingConsent.requesterGender}</span> · Scholar)
            wants to sit next to you at{' '}
            <strong>
              {incomingConsent.floorLabel} · Table {incomingConsent.tableNumber}
            </strong>
            . Are you comfortable if they sit here?
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => handleRespondConsent('allow')}
              className="btn-theme-primary flex-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              Yes, Comfortable (Allow)
            </button>
            <button
              type="button"
              onClick={() => handleRespondConsent('decline')}
              className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
            >
              Not Now
            </button>
          </div>
        </div>
      )}

      {/* Outdoor Campus Landmark & Driving Status Indicator */}
      {!previewOnly && (isOutdoorZone || activeVehicle) && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-20 -translate-x-1/2 flex items-center gap-2 rounded-full border border-white/15 bg-[var(--panel-deep)]/85 px-4 py-1.5 text-xs font-medium text-[#FAF5EE] shadow-xl backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>{activeVehicle ? `Driving · ${activeVehicle.name} · WASD Steer · Space Brake · [E] Exit` : campusLandmarkName}</span>
        </div>
      )}

      {/* Interactive Proximity Controls (Sit / Vehicle / Inspect Shelf / Door) */}
      {!previewOnly && !seatedAnchor && !waitingConsent && (activeVehicle || nearestVehicle || nearestSeat || nearestShelf || nearestDoor) && (
        <div className="pointer-events-auto fixed bottom-24 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 pointer-coarse:bottom-44">
          {activeVehicle && (
            <button
              type="button"
              data-testid="vehicle-exit-btn"
              onClick={() => attemptInteractE(null)}
              className="flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-[var(--panel-deep)]/90 px-4 py-2.5 text-xs font-semibold text-amber-100 shadow-2xl backdrop-blur-xl transition hover:scale-[1.02]"
            >
              <kbd className="rounded-md border border-white/30 bg-white/15 px-1.5 py-0.5 font-mono text-[12.5px]">
                E
              </kbd>
              <span>{activeVehicle.kind === 'car' ? 'Exit Car' : 'Dismount Bike'}</span>
            </button>
          )}
          {!activeVehicle && nearestVehicle && (
            <button
              type="button"
              data-testid="vehicle-interact-btn"
              onClick={() => attemptInteractE(null)}
              className="flex items-center gap-2 rounded-2xl border border-[#E8A831]/50 bg-[var(--panel-deep)]/90 px-4 py-2.5 text-xs font-semibold text-[#FAF5EE] shadow-2xl backdrop-blur-xl transition hover:scale-[1.02]"
            >
              <kbd className="rounded-md border border-white/30 bg-white/15 px-1.5 py-0.5 font-mono text-[12.5px]">
                E
              </kbd>
              <span>{nearestVehicle.kind === 'car' ? `Drive ${nearestVehicle.name}` : `Ride ${nearestVehicle.name}`}</span>
            </button>
          )}
          {!activeVehicle && nearestSeat && (
            <button
              type="button"
              data-testid="seat-interact-btn"
              onClick={() => attemptInteractE(nearestSeat)}
              className="flex items-center gap-2 rounded-2xl border border-white/25 bg-black/75 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl backdrop-blur-xl transition hover:scale-[1.02]"
              style={{ boxShadow: `0 8px 24px ${activeTheme.accentHex}30` }}
            >
              <kbd className="rounded-md border border-white/30 bg-white/15 px-1.5 py-0.5 font-mono text-[12.5px]">
                E
              </kbd>
              <span>{`Sit at ${nearestSeat.tableLabel} · Seat ${nearestSeat.seatIndex + 1}`}</span>
            </button>
          )}
          {nearestShelf && !nearestSeat && (
            <button
              type="button"
              data-testid="shelf-inspect-btn"
              onClick={() => {
                sfx.playUiClick();
                callbacksRef.current.onInspectShelf?.(nearestShelf);
              }}
              className="flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-black/80 px-4 py-2.5 text-xs font-semibold text-amber-100 shadow-2xl backdrop-blur-xl transition hover:scale-[1.02]"
            >
              <kbd className="rounded-md border border-white/30 bg-white/15 px-1.5 py-0.5 font-mono text-[12.5px]">
                E
              </kbd>
              <span>Browse {nearestShelf.label} Books</span>
            </button>
          )}
          {nearestDoor && (
            <button
              type="button"
              data-testid="door-toggle-btn"
              onClick={() => toggleDoorById(nearestDoor.id)}
              className="flex items-center gap-2 rounded-2xl border border-white/25 bg-black/75 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl backdrop-blur-xl transition hover:scale-[1.02]"
              style={{ boxShadow: `0 8px 24px ${activeTheme.accentHex}30` }}
            >
              <kbd className="rounded-md border border-white/30 bg-white/15 px-1.5 py-0.5 font-mono text-[12.5px]">
                E
              </kbd>
              <span>{nearDoorIsOpen ? 'Close Door' : 'Open Door'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
