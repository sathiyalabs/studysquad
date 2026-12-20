import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * A raised-panel walnut dado (the panelling along the lower part of a wall).
 *
 * Built along the x axis, centred on x = 0, with its back on z = 0 and its face
 * pointing towards +z. `gaps` are x ranges left open, such as a doorway.
 * Everything is merged into one geometry so a whole wall costs one draw call.
 */
export function createDadoPanellingGeo(
  length: number,
  height = 0.62,
  gaps: { from: number; to: number }[] = []
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const half = length / 2;
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    parts.push(g);
  };

  // Split the wall into solid runs around the gaps.
  const sorted = [...gaps].sort((a, b) => a.from - b.from);
  const runs: { from: number; to: number }[] = [];
  let cursor = -half;
  for (const gap of sorted) {
    if (gap.from > cursor) runs.push({ from: cursor, to: gap.from });
    cursor = Math.max(cursor, gap.to);
  }
  if (cursor < half) runs.push({ from: cursor, to: half });

  const skirtH = 0.11;
  const railH = 0.07;
  const panelTarget = 1.05;
  for (const run of runs) {
    const w = run.to - run.from;
    if (w < 0.2) continue;
    const cx = (run.from + run.to) / 2;
    // Backing board, skirting at the floor and a rounded-over cap rail on top.
    box(w, height, 0.03, cx, height / 2, 0.015);
    box(w, skirtH, 0.055, cx, skirtH / 2, 0.0275);
    box(w + 0.02, railH, 0.075, cx, height - railH / 2, 0.0375);
    box(w + 0.02, 0.018, 0.09, cx, height + 0.009, 0.045);

    // Stiles and raised panels between them.
    const count = Math.max(1, Math.round(w / panelTarget));
    const pitch = w / count;
    const stileW = 0.07;
    const innerBottom = skirtH + 0.05;
    const innerTop = height - railH - 0.05;
    for (let i = 0; i <= count; i++) {
      const sx = run.from + i * pitch;
      box(stileW, height - skirtH - railH, 0.045, sx, skirtH + (height - skirtH - railH) / 2, 0.0225);
    }
    for (let i = 0; i < count; i++) {
      const px = run.from + (i + 0.5) * pitch;
      const pw = pitch - stileW - 0.12;
      const ph = innerTop - innerBottom;
      if (pw <= 0.1 || ph <= 0.08) continue;
      // Bevelled field: a thin frame moulding plus a slightly proud centre panel.
      box(pw, ph, 0.04, px, innerBottom + ph / 2, 0.02);
      box(pw - 0.1, ph - 0.1, 0.052, px, innerBottom + ph / 2, 0.026);
    }
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.BufferGeometry();
}
