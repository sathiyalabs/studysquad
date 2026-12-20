'use client';

import { useEffect, useRef } from 'react';
import { Navigation } from 'lucide-react';
import { AnimatedFloorCompassIcon } from '@/components/ui/MotionIcons';
import {
  ALL_LIBRARY_TABLES,
  ATRIUM_OPENING,
  FLOOR_SPECS,
  getStaircaseCenterX,
  GRAND_HALL_BOUNDS,
  LIBRARY_BOOKSHELF_COLLIDERS,
  LIBRARY_STAIRCASES,
  VESTIBULE_BOUNDS,
  type FloorIndex,
} from '@/lib/three/library-architecture';
import { CAMPUS_LANDMARKS, CAMPUS_OUTER_BOUNDS } from '@/lib/three/campus-world';
import type { WorldPlayerState } from '@/lib/types';

export interface MinimapLiveState {
  floor: FloorIndex;
  playerX: number;
  playerZ: number;
  playerRotationY: number;
  isOutdoor?: boolean;
  vehicles?: { id: string; kind: 'car' | 'bike'; x: number; z: number; yaw: number }[];
  otherPlayers: WorldPlayerState[];
  gpsTarget: { x: number; z: number; floor: FloorIndex; label: string } | null;
}

interface LibraryMinimapProps {
  floor: FloorIndex;
  liveRef: React.MutableRefObject<MinimapLiveState>;
  gpsTarget: { x: number; z: number; floor: FloorIndex; label: string } | null;
  onSelectGpsTarget: (target: { x: number; z: number; floor: FloorIndex; label: string }) => void;
  onExpandBlueprint: () => void;
}

const W = 216;
const H = 166;
const PAD_X = 14;
const PAD_TOP = 12;
const PAD_BOTTOM = 22;

function worldToCanvas(wx: number, wz: number): { cx: number; cy: number } {
  const nx = (wx - GRAND_HALL_BOUNDS.minX) / (GRAND_HALL_BOUNDS.maxX - GRAND_HALL_BOUNDS.minX);
  const nz = (wz - GRAND_HALL_BOUNDS.minZ) / (GRAND_HALL_BOUNDS.maxZ - GRAND_HALL_BOUNDS.minZ);
  return {
    cx: PAD_X + nx * (W - PAD_X * 2),
    cy: PAD_TOP + nz * (H - PAD_TOP - PAD_BOTTOM),
  };
}

function canvasToWorld(cx: number, cy: number): { wx: number; wz: number } {
  const nx = (cx - PAD_X) / (W - PAD_X * 2);
  const nz = (cy - PAD_TOP) / (H - PAD_TOP - PAD_BOTTOM);
  return {
    wx: GRAND_HALL_BOUNDS.minX + nx * (GRAND_HALL_BOUNDS.maxX - GRAND_HALL_BOUNDS.minX),
    wz: GRAND_HALL_BOUNDS.minZ + nz * (GRAND_HALL_BOUNDS.maxZ - GRAND_HALL_BOUNDS.minZ),
  };
}

function outdoorToCanvas(wx: number, wz: number): { cx: number; cy: number } {
  const nx = (wx - CAMPUS_OUTER_BOUNDS.minX) / (CAMPUS_OUTER_BOUNDS.maxX - CAMPUS_OUTER_BOUNDS.minX);
  const nz = (wz - CAMPUS_OUTER_BOUNDS.minZ) / (CAMPUS_OUTER_BOUNDS.maxZ - CAMPUS_OUTER_BOUNDS.minZ);
  return {
    cx: PAD_X + nx * (W - PAD_X * 2),
    cy: PAD_TOP + nz * (H - PAD_TOP - PAD_BOTTOM),
  };
}

function canvasToOutdoor(cx: number, cy: number): { wx: number; wz: number } {
  const nx = (cx - PAD_X) / (W - PAD_X * 2);
  const nz = (cy - PAD_TOP) / (H - PAD_TOP - PAD_BOTTOM);
  return {
    wx: CAMPUS_OUTER_BOUNDS.minX + nx * (CAMPUS_OUTER_BOUNDS.maxX - CAMPUS_OUTER_BOUNDS.minX),
    wz: CAMPUS_OUTER_BOUNDS.minZ + nz * (CAMPUS_OUTER_BOUNDS.maxZ - CAMPUS_OUTER_BOUNDS.minZ),
  };
}

/**
 * Animated Architectural Floorplan Minimap (zero-setState requestAnimationFrame canvas loop).
 */
export function LibraryMinimap({
  floor,
  liveRef,
  gpsTarget,
  onSelectGpsTarget,
  onExpandBlueprint,
}: LibraryMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const floorSpec = FLOOR_SPECS[floor];

  useEffect(() => {
    let rafId = 0;
    let lastDrawMs = 0;

    const drawFrame = (nowMs: number) => {
      if (nowMs - lastDrawMs < 33) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      lastDrawMs = nowMs;
      const tSec = nowMs / 1000;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const state = liveRef.current;
      const fl = state.floor;

      ctx.clearRect(0, 0, W, H);

      // Warm dark obsidian architectural backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#1c2747');
      bgGrad.addColorStop(1, '#121a33');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      if (state.isOutdoor) {
        // Outdoor Global Campus Map Mode
        const mapW = W - PAD_X * 2;
        const mapH = H - PAD_TOP - PAD_BOTTOM;
        ctx.fillStyle = 'rgba(34, 54, 34, 0.36)';
        ctx.fillRect(PAD_X, PAD_TOP, mapW, mapH);

        // Road Loop & Parking Apron
        const rTL = outdoorToCanvas(-49.5, -45);
        const rBR = outdoorToCanvas(49.5, 33);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
        ctx.lineWidth = 6;
        ctx.strokeRect(rTL.cx, rTL.cy, rBR.cx - rTL.cx, rBR.cy - rTL.cy);

        // All 5 Campus Landmarks
        CAMPUS_LANDMARKS.forEach((lm) => {
          const pos = outdoorToCanvas(lm.x, lm.z);
          ctx.fillStyle = `${lm.accentHex}33`;
          ctx.strokeStyle = lm.accentHex;
          ctx.lineWidth = 1.2;
          if (lm.id === 'library') {
            const lTL = outdoorToCanvas(-14.2, -11.2);
            const lBR = outdoorToCanvas(14.2, 11.2);
            ctx.fillRect(lTL.cx, lTL.cy, lBR.cx - lTL.cx, lBR.cy - lTL.cy);
            ctx.strokeRect(lTL.cx, lTL.cy, lBR.cx - lTL.cx, lBR.cy - lTL.cy);
          } else {
            ctx.beginPath();
            ctx.arc(pos.cx, pos.cy, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(250, 245, 238, 0.85)';
          ctx.font = '600 8px ui-monospace, SFMono-Regular, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(lm.shortLabel, pos.cx, pos.cy + 14);
        });

        // Vehicles
        (state.vehicles ?? []).forEach((v) => {
          const vp = outdoorToCanvas(v.x, v.z);
          ctx.save();
          ctx.translate(vp.cx, vp.cy);
          ctx.rotate(-v.yaw);
          ctx.fillStyle = v.kind === 'car' ? '#FDE68A' : '#38BDF8';
          ctx.fillRect(v.kind === 'car' ? -2.2 : -1.3, v.kind === 'car' ? -3.4 : -2.2, v.kind === 'car' ? 4.4 : 2.6, v.kind === 'car' ? 6.8 : 4.4);
          ctx.restore();
        });

        // GPS Trail outdoors
        if (state.gpsTarget) {
          const src = outdoorToCanvas(state.playerX, state.playerZ);
          const dst = outdoorToCanvas(state.gpsTarget.x, state.gpsTarget.z);
          ctx.save();
          ctx.strokeStyle = '#5FB08C';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.lineDashOffset = -(tSec * 18) % 14;
          ctx.beginPath();
          ctx.moveTo(src.cx, src.cy);
          ctx.lineTo(dst.cx, dst.cy);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = '#5FB08C';
          ctx.beginPath();
          ctx.arc(dst.cx, dst.cy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Player Beacon
        const mePos = outdoorToCanvas(state.playerX, state.playerZ);
        ctx.save();
        ctx.translate(mePos.cx, mePos.cy);
        ctx.rotate(-state.playerRotationY);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(-4, -3.5);
        ctx.lineTo(0, -1.5);
        ctx.lineTo(4, -3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      // Subtle warm oak floorplan zone inside hall walls
      const wallTL = worldToCanvas(GRAND_HALL_BOUNDS.minX, GRAND_HALL_BOUNDS.minZ);
      const wallBR = worldToCanvas(GRAND_HALL_BOUNDS.maxX, GRAND_HALL_BOUNDS.maxZ);
      ctx.fillStyle = 'rgba(199, 169, 138, 0.16)';
      ctx.fillRect(wallTL.cx, wallTL.cy, wallBR.cx - wallTL.cx, wallBR.cy - wallTL.cy);

      // Subtle architectural grid
      ctx.strokeStyle = 'rgba(216, 184, 128, 0.055)';
      ctx.lineWidth = 1;
      for (let x = PAD_X; x <= W - PAD_X; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, PAD_TOP);
        ctx.lineTo(x, wallBR.cy);
        ctx.stroke();
      }
      for (let y = PAD_TOP; y <= wallBR.cy; y += 22) {
        ctx.beginPath();
        ctx.moveTo(wallTL.cx, y);
        ctx.lineTo(wallBR.cx, y);
        ctx.stroke();
      }

      // Heritage woven carpet runners under North & South study bays
      [-6.8, 6.8].forEach((rz) => {
        const ctl = worldToCanvas(-9.6, rz - 2.0);
        const cbr = worldToCanvas(9.6, rz + 2.0);
        ctx.fillStyle = 'rgba(30, 42, 58, 0.52)';
        ctx.fillRect(ctl.cx, ctl.cy, cbr.cx - ctl.cx, cbr.cy - ctl.cy);
        ctx.strokeStyle = 'rgba(200, 164, 100, 0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(ctl.cx, ctl.cy, cbr.cx - ctl.cx, cbr.cy - ctl.cy);
      });

      // Floor G South Entrance Vestibule extension
      if (fl === 0) {
        const vtl = worldToCanvas(VESTIBULE_BOUNDS.minX, GRAND_HALL_BOUNDS.maxZ);
        const vbr = worldToCanvas(VESTIBULE_BOUNDS.maxX, VESTIBULE_BOUNDS.maxZ);
        ctx.fillStyle = 'rgba(72, 52, 36, 0.34)';
        ctx.fillRect(vtl.cx, vtl.cy, vbr.cx - vtl.cx, Math.min(H - 2, vbr.cy) - vtl.cy);
        ctx.strokeStyle = 'rgba(232, 197, 110, 0.42)';
        ctx.strokeRect(vtl.cx, vtl.cy, vbr.cx - vtl.cx, Math.min(H - 2, vbr.cy) - vtl.cy);
      }

      // Hall perimeter wall line
      ctx.strokeStyle = 'rgba(232, 197, 110, 0.38)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(wallTL.cx, wallTL.cy, wallBR.cx - wallTL.cx, wallBR.cy - wallTL.cy);

      // Atrium balcony cutout on 1F–3F
      if (fl > 0) {
        const tl = worldToCanvas(ATRIUM_OPENING.minX, ATRIUM_OPENING.minZ);
        const br = worldToCanvas(ATRIUM_OPENING.maxX, ATRIUM_OPENING.maxZ);
        ctx.fillStyle = 'rgba(18, 26, 51, 0.9)';
        ctx.fillRect(tl.cx, tl.cy, br.cx - tl.cx, br.cy - tl.cy);
        ctx.strokeStyle = 'rgba(200, 164, 100, 0.45)';
        ctx.strokeRect(tl.cx, tl.cy, br.cx - tl.cx, br.cy - tl.cy);
      }

      // Wall-mounted Bookshelves with miniature colorful book-spine dashes
      LIBRARY_BOOKSHELF_COLLIDERS.forEach((sh) => {
        if (sh.floor !== fl) return;
        const stl = worldToCanvas(sh.x - sh.halfW, sh.z - sh.halfD);
        const sbr = worldToCanvas(sh.x + sh.halfW, sh.z + sh.halfD);
        const sw = Math.max(4, sbr.cx - stl.cx);
        const shH = Math.max(16, sbr.cy - stl.cy);
        ctx.fillStyle = '#4B3222';
        ctx.fillRect(stl.cx, stl.cy, sw, shH);
        ctx.strokeStyle = 'rgba(212, 175, 110, 0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(stl.cx, stl.cy, sw, shH);

        const colors = ['#1D2F47', '#7C2D22', '#1C3D2E', '#D9A441'];
        for (let k = 0; k < 5; k++) {
          ctx.fillStyle = colors[k % colors.length];
          ctx.fillRect(stl.cx + 1, stl.cy + 2 + k * ((shH - 4) / 5), Math.max(2, sw - 2), 1.8);
        }
      });

      // Curved Grand Walnut Staircases with animated tread pulse chevrons
      LIBRARY_STAIRCASES.forEach((st) => {
        if (st.fromFloor !== fl && st.toFloor !== fl) return;
        const goingUp = st.fromFloor === fl;
        const steps = 10;
        ctx.strokeStyle = goingUp ? 'rgba(245, 194, 92, 0.82)' : 'rgba(96, 165, 250, 0.78)';
        ctx.lineWidth = 1.2;

        for (let i = 0; i <= steps; i++) {
          const z = st.startZ + ((st.endZ - st.startZ) * i) / steps;
          const cx = getStaircaseCenterX(st, z);
          const pL = worldToCanvas(cx - st.halfWidth * 0.85, z);
          const pR = worldToCanvas(cx + st.halfWidth * 0.85, z);
          const phase = ((tSec * 2.2 + (goingUp ? -i : i) * 0.14) % 1 + 1) % 1;
          ctx.globalAlpha = 0.25 + 0.65 * Math.max(0, 1 - Math.abs(phase - 0.5) * 3);
          ctx.beginPath();
          ctx.moveTo(pL.cx, pL.cy);
          ctx.lineTo(pR.cx, pR.cy);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      });

      // Tables + Sculpted Chair Dots Around Every Table
      const floorTables = ALL_LIBRARY_TABLES.filter((t) => t.floor === fl);
      floorTables.forEach((tb) => {
        const { cx, cy } = worldToCanvas(tb.x, tb.z);
        const occ = state.otherPlayers.filter((p) => p.tableId === tb.id).length;
        const zoneColor =
          tb.zone === 'coed' ? '#E8A831' : tb.zone === 'women' ? '#D76F61' : '#8EAEE0';

        // 4 real chair indicators
        tb.seats.forEach((seat) => {
          const sc = worldToCanvas(seat.seatX, seat.seatZ);
          const taken = state.otherPlayers.some(
            (p) => p.tableId === tb.id && p.seatIndex === seat.seatIndex
          );
          ctx.fillStyle = taken ? '#5FB08C' : 'rgba(214, 198, 174, 0.5)';
          ctx.beginPath();
          ctx.arc(sc.cx, sc.cy, taken ? 2.1 : 1.5, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.fillStyle = '#3B281B';
        ctx.fillRect(cx - 10, cy - 5.5, 20, 11);
        ctx.strokeStyle = zoneColor;
        ctx.lineWidth = 1.3;
        ctx.strokeRect(cx - 10, cy - 5.5, 20, 11);

        ctx.fillStyle = '#FAF5EE';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${tb.tableNumber}:${occ}`, cx, cy + 0.5);
      });

      // Flowing Animated GPS Route & Target Pulse
      if (state.gpsTarget) {
        const me = worldToCanvas(state.playerX, state.playerZ);
        const dst = worldToCanvas(state.gpsTarget.x, state.gpsTarget.z);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = -(tSec * 22) % 16;
        ctx.strokeStyle = '#5FB08C';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(me.cx, me.cy);
        ctx.lineTo(dst.cx, dst.cy);
        ctx.stroke();
        ctx.restore();

        const pPulse = 4 + (Math.sin(tSec * 5) + 1) * 2.2;
        ctx.strokeStyle = 'rgba(95, 176, 140, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(dst.cx, dst.cy, pPulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#5FB08C';
        ctx.beginPath();
        ctx.arc(dst.cx, dst.cy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Remote Live Human Scholars with Subtle Voice Wave Ring
      state.otherPlayers
        .filter((p) => (p.floor ?? 0) === fl)
        .forEach((p) => {
          const { cx, cy } = worldToCanvas(p.x, p.z);
          if (p.isSpeaking) {
            ctx.strokeStyle = 'rgba(95, 176, 140, 0.65)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(cx, cy, 4 + Math.sin(tSec * 7) * 1.6, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = p.isSpeaking ? '#5FB08C' : '#F8FAFC';
          ctx.beginPath();
          ctx.arc(cx, cy, 3.0, 0, Math.PI * 2);
          ctx.fill();
        });

      // Local Scholar Pulsing Radar Aura + View Cone + Directional Chevron
      const mePos = worldToCanvas(state.playerX, state.playerZ);
      const auraR = 6 + ((Math.sin(tSec * 3.4) + 1) * 0.5) * 5;
      ctx.strokeStyle = 'rgba(232, 197, 110, 0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(mePos.cx, mePos.cy, auraR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(mePos.cx, mePos.cy);
      ctx.rotate(-state.playerRotationY);

      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
      grad.addColorStop(0, 'rgba(232, 197, 110, 0.42)');
      grad.addColorStop(1, 'rgba(232, 197, 110, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 28, Math.PI / 2 - 0.42, Math.PI / 2 + 0.42);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, 6.5);
      ctx.lineTo(-4.5, -4);
      ctx.lineTo(0, -1.8);
      ctx.lineTo(4.5, -4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [liveRef]);

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    if (liveRef.current.isOutdoor) {
      const { wx, wz } = canvasToOutdoor(cx, cy);
      let nearestLm = CAMPUS_LANDMARKS[0];
      let bestD = Infinity;
      for (const lm of CAMPUS_LANDMARKS) {
        const d = Math.hypot(wx - lm.x, wz - lm.z);
        if (d < bestD) {
          bestD = d;
          nearestLm = lm;
        }
      }
      onSelectGpsTarget({
        x: nearestLm.x,
        z: nearestLm.z,
        floor: 0,
        label: nearestLm.name,
      });
      return;
    }
    const { wx, wz } = canvasToWorld(cx, cy);
    const fl = liveRef.current.floor;
    const floorTables = ALL_LIBRARY_TABLES.filter((t) => t.floor === fl);
    let nearest = floorTables[0];
    let bestD = Infinity;
    for (const tb of floorTables) {
      const d = Math.hypot(wx - tb.x, wz - tb.z);
      if (d < bestD) {
        bestD = d;
        nearest = tb;
      }
    }
    if (nearest) {
      onSelectGpsTarget({
        x: nearest.x,
        z: nearest.z,
        floor: fl,
        label: nearest.label,
      });
    }
  }

  return (
    <div
      data-testid="gta-minimap"
      data-floor={floorSpec.label}
      className="pointer-events-auto fixed bottom-4 left-14 z-30 origin-bottom-left overflow-hidden max-sm:left-3 max-sm:scale-[0.72] rounded-2xl border border-[#D9A441]/28 bg-zinc-950/92 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-2.5 py-1.5">
        <div className="flex items-center gap-1.5">
          <AnimatedFloorCompassIcon className="h-3.5 w-3.5 text-amber-400" />
          <span
            data-testid="minimap-floor-badge"
            className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[12px] font-bold text-white"
          >
            {floorSpec.label}
          </span>
          <span className="text-[12px] font-medium text-white/75">
            {floorSpec.name}
          </span>
        </div>
        <button
          type="button"
          onClick={onExpandBlueprint}
          className="rounded px-1.5 py-0.5 text-[12px] font-medium text-amber-300 transition hover:bg-white/10"
        >
          Map [M]
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onClick={handleCanvasClick}
        title="Click any table on the blueprint to set GPS route"
        className="block cursor-crosshair"
      />

      <div className="flex items-center justify-between border-t border-white/10 px-2.5 py-1 text-[12.5px] text-white/70">
        {gpsTarget ? (
          <span className="flex items-center gap-1 text-emerald-300">
            <Navigation className="h-2.5 w-2.5" />
            Path to {gpsTarget.label}
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> T1 all
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> T2–3 women
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" /> T4–6 men
            </span>
          </span>
        )}
      </div>
    </div>
  );
}
