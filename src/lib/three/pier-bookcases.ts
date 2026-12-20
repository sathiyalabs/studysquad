import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Tall walnut bookcases standing against the masonry piers between windows, filled with
 * books of varied height, thickness and colour (with the odd leaning book and gap), so the
 * walls read as a working library rather than bare plaster.
 *
 * Built facing +z with the back on z = 0 and the base on y = 0, centred on x = 0.
 * The frame is one merged geometry; books come back as instance matrices and colours so a
 * whole floor of books costs one draw call.
 */
export interface PierBookcase {
  frame: THREE.BufferGeometry;
  bookMatrices: THREE.Matrix4[];
  bookColors: THREE.Color[];
}

const BOOK_COLOURS = [
  '#1D2F47', '#25395C', '#5C1F26', '#7A2E2A', '#1C3D2E', '#2F5A47', '#8C6B4A',
  '#A9814F', '#2E333B', '#D8CEBE', '#C9B79A', '#4B2E39', '#B5652E', '#3C4F6B',
];

export function createPierBookcase(width = 1.72, height = 3.3, depth = 0.34, seed = 1): PierBookcase {
  let s = seed * 9973 + 17;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const parts: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    parts.push(g);
  };
  const side = 0.05;
  const plinth = 0.12;
  const cornice = 0.1;
  // Back, sides, plinth, cornice with a small projecting lip.
  box(width, height, 0.02, 0, height / 2, 0.01);
  box(side, height, depth, -width / 2 + side / 2, height / 2, depth / 2);
  box(side, height, depth, width / 2 - side / 2, height / 2, depth / 2);
  box(width, plinth, depth, 0, plinth / 2, depth / 2);
  box(width + 0.06, cornice, depth + 0.04, 0, height - cornice / 2, (depth + 0.04) / 2);
  box(width + 0.1, 0.03, depth + 0.07, 0, height + 0.015, (depth + 0.07) / 2);

  const shelves = 6;
  const usableBottom = plinth;
  const usableTop = height - cornice;
  const pitch = (usableTop - usableBottom) / shelves;
  const shelfT = 0.028;
  const bookMatrices: THREE.Matrix4[] = [];
  const bookColors: THREE.Color[] = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();

  for (let i = 0; i < shelves; i++) {
    const y0 = usableBottom + i * pitch;
    if (i > 0) box(width - side * 2, shelfT, depth - 0.02, 0, y0, depth / 2);
    // Fill the shelf from left to right.
    let x = -width / 2 + side + 0.02;
    const xEnd = width / 2 - side - 0.02;
    const maxH = pitch - shelfT - 0.04;
    while (x < xEnd - 0.03) {
      const r = rnd();
      if (r < 0.04) {
        x += 0.06 + rnd() * 0.12; // a gap where a book is out on loan
        continue;
      }
      const t = 0.022 + rnd() * 0.04;
      if (x + t > xEnd) break;
      const h = Math.min(maxH, 0.2 + rnd() * 0.17);
      const d = 0.17 + rnd() * 0.08;
      const lean = r > 0.97 && x + 0.12 < xEnd ? 0.22 : 0;
      e.set(0, 0, -lean);
      q.setFromEuler(e);
      v.set(x + t / 2 + (lean ? h * 0.1 : 0), y0 + shelfT / 2 + (h * Math.cos(lean)) / 2, 0.03 + d / 2);
      sc.set(t, h, d);
      m.compose(v, q, sc);
      bookMatrices.push(m.clone());
      const base = new THREE.Color(BOOK_COLOURS[Math.floor(rnd() * BOOK_COLOURS.length)]);
      base.offsetHSL(0, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.06);
      bookColors.push(base);
      x += t + (lean ? h * 0.22 : 0.002);
    }
  }

  const frame = mergeGeometries(parts, false) ?? new THREE.BufferGeometry();
  parts.forEach((p) => p.dispose());
  return { frame, bookMatrices, bookColors };
}
