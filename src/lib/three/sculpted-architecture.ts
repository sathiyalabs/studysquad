import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function normalizeWithColor(
  geo: THREE.BufferGeometry,
  colorHex?: string
): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const count = g.getAttribute('position').count;
  if (!g.getAttribute('uv')) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (colorHex) {
    const col = new THREE.Color(colorHex);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = col.r;
      arr[i * 3 + 1] = col.g;
      arr[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  }
  return g;
}

export function createChamferedTableGeo(w: number, d: number, h: number): THREE.BufferGeometry {
  const hw = w / 2 - 0.05;
  const hd = d / 2 - 0.05;
  const r = 0.06;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const top = new THREE.ExtrudeGeometry(shape, {
    depth: h * 0.72,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.028,
    bevelSegments: 2,
  });
  top.rotateX(-Math.PI / 2);
  top.translate(0, -h * 0.36, 0);

  // Recessed chamfered apron rail under tabletop
  const apron = new THREE.BoxGeometry(w - 0.24, 0.055, d - 0.24);
  apron.translate(0, -h * 0.78, 0);

  const merged = mergeGeometries(
    [normalizeWithColor(top), normalizeWithColor(apron)],
    false
  );
  top.dispose();
  apron.dispose();
  return merged ?? top;
}

export function createSculptedChairGeo(): THREE.BufferGeometry {
  // 1. Rounded ergonomic beveled cushion seat
  const sw = 0.44;
  const sd = 0.42;
  const cr = 0.065;
  const seatShape = new THREE.Shape();
  seatShape.moveTo(-sw / 2 + cr, -sd / 2);
  seatShape.lineTo(sw / 2 - cr, -sd / 2);
  seatShape.quadraticCurveTo(sw / 2, -sd / 2, sw / 2, -sd / 2 + cr);
  seatShape.lineTo(sw / 2, sd / 2 - cr);
  seatShape.quadraticCurveTo(sw / 2, sd / 2, sw / 2 - cr, sd / 2);
  seatShape.lineTo(-sw / 2 + cr, sd / 2);
  seatShape.quadraticCurveTo(-sw / 2, sd / 2, -sw / 2, sd / 2 - cr);
  seatShape.lineTo(-sw / 2, -sd / 2 + cr);
  seatShape.quadraticCurveTo(-sw / 2, -sd / 2, -sw / 2 + cr, -sd / 2);

  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  seatGeo.rotateX(-Math.PI / 2);
  seatGeo.translate(0, -0.024, 0);

  // 2. Curved wrap-around lumbar backrest strictly on local -Z (faces AWAY from table; +Z open front faces table)
  const arcShape = new THREE.Shape();
  const rOuter = 0.255;
  const rInner = 0.205;
  const aStart = Math.PI * 0.14;
  const aEnd = Math.PI * 0.86;
  arcShape.absarc(0, 0, rOuter, aStart, aEnd, false);
  arcShape.absarc(0, 0, rInner, aEnd, aStart, true);
  arcShape.closePath();

  const backArc = new THREE.ExtrudeGeometry(arcShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  backArc.rotateX(-Math.PI / 2);
  backArc.translate(0, 0.075, 0.02);

  // Upholstered rear lumbar spine strut tucked cleanly into the -Z rear backrest curve
  const strut = new THREE.CylinderGeometry(0.024, 0.028, 0.14, 8);
  strut.translate(0, 0.07, -0.215);

  const merged = mergeGeometries(
    [
      normalizeWithColor(seatGeo),
      normalizeWithColor(backArc),
      normalizeWithColor(strut),
    ],
    false
  );
  seatGeo.dispose();
  backArc.dispose();
  strut.dispose();
  return merged ?? seatGeo;
}

export function createTurnedLampLatheGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.115, 0),
    new THREE.Vector2(0.105, 0.024),
    new THREE.Vector2(0.04, 0.058),
    new THREE.Vector2(0.024, 0.16),
    new THREE.Vector2(0.032, 0.175),
    new THREE.Vector2(0.02, 0.32),
    new THREE.Vector2(0.048, 0.345),
    new THREE.Vector2(0.21, 0.42),
    new THREE.Vector2(0.12, 0.54),
    new THREE.Vector2(0.022, 0.55),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

export function createTurnedTableLegGeo(): THREE.BufferGeometry {
  // Total height 0.72 centered at y=0 (-0.36 .. +0.36)
  const pts = [
    new THREE.Vector2(0.0, -0.36),
    new THREE.Vector2(0.02, -0.36),
    new THREE.Vector2(0.024, -0.29),
    new THREE.Vector2(0.02, -0.28),
    new THREE.Vector2(0.034, 0.18),
    new THREE.Vector2(0.042, 0.32),
    new THREE.Vector2(0.038, 0.36),
    new THREE.Vector2(0.0, 0.36),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

export function createTurnedChairLegGeo(): THREE.BufferGeometry {
  // Total height 0.44 centered at y=0 (-0.22 .. +0.22)
  const pts = [
    new THREE.Vector2(0.0, -0.22),
    new THREE.Vector2(0.011, -0.22),
    new THREE.Vector2(0.014, -0.17),
    new THREE.Vector2(0.019, 0.18),
    new THREE.Vector2(0.022, 0.22),
    new THREE.Vector2(0.0, 0.22),
  ];
  return new THREE.LatheGeometry(pts, 8);
}

export function createColumnCapitalLatheGeo(): THREE.BufferGeometry {
  // Stepped classical Attic capital profile (~0.32m height)
  const pts = [
    new THREE.Vector2(0.22, -0.16),
    new THREE.Vector2(0.27, -0.12),
    new THREE.Vector2(0.25, -0.06),
    new THREE.Vector2(0.32, 0.04),
    new THREE.Vector2(0.36, 0.11),
    new THREE.Vector2(0.36, 0.16),
    new THREE.Vector2(0.0, 0.16),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

export function createRibbedPlanterPotGeo(): THREE.BufferGeometry {
  // Ribbed architectural ceramic planter pot (~0.46m height centered y=0)
  const pts = [
    new THREE.Vector2(0.0, -0.23),
    new THREE.Vector2(0.16, -0.23),
    new THREE.Vector2(0.2, -0.12),
    new THREE.Vector2(0.19, -0.1),
    new THREE.Vector2(0.23, 0.02),
    new THREE.Vector2(0.22, 0.04),
    new THREE.Vector2(0.25, 0.18),
    new THREE.Vector2(0.26, 0.23),
    new THREE.Vector2(0.22, 0.23),
    new THREE.Vector2(0.2, 0.16),
    new THREE.Vector2(0.0, 0.16),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

export function createSculptedFicusCanopyGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Woody central stem rising slightly above planter rim
  const stem = new THREE.CylinderGeometry(0.018, 0.03, 0.42, 6);
  stem.translate(0, 0.02, 0);
  parts.push(normalizeWithColor(stem));
  stem.dispose();

  // Organic layered botanical leaf fronds arranged via golden-angle phyllotaxis
  const fronds = 9;
  for (let i = 0; i < fronds; i++) {
    const phi = i * 2.399963;
    const ring = i < 4 ? 0.15 : i < 7 ? 0.1 : 0.04;
    const py = i < 4 ? 0.02 + (i % 2) * 0.06 : i < 7 ? 0.18 : 0.3;
    const leaf = new THREE.SphereGeometry(0.105, 8, 6);
    leaf.scale(0.85, 0.38, 1.45);
    leaf.rotateX(0.45);
    leaf.rotateY(phi);
    leaf.translate(Math.sin(phi) * ring, py, Math.cos(phi) * ring);
    parts.push(normalizeWithColor(leaf));
    leaf.dispose();
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.SphereGeometry(0.18, 8, 6);
}

export function createBullnoseStairTreadGeo(w: number, d: number): THREE.BufferGeometry {
  const tread = new THREE.BoxGeometry(w, 0.044, d);
  const lipF = new THREE.CylinderGeometry(0.024, 0.024, w, 10);
  lipF.rotateZ(Math.PI / 2);
  lipF.translate(0, 0, d / 2);
  const lipB = new THREE.CylinderGeometry(0.024, 0.024, w, 10);
  lipB.rotateZ(Math.PI / 2);
  lipB.translate(0, 0, -d / 2);

  const merged = mergeGeometries(
    [normalizeWithColor(tread), normalizeWithColor(lipF), normalizeWithColor(lipB)],
    false
  );
  tread.dispose();
  lipF.dispose();
  lipB.dispose();
  return merged ?? tread;
}

/**
 * Unit-normalized carved Walnut Stiles + Glazing Muntins + Brass Push-Bar door leaf geometry
 * (pivots around x = 0 toward +X width = [0..1], y = [0..1]).
 */
export function createUnitSculptedDoorLeafGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const depth = 0.056;
  const woodColor = '#FFFFFF';
  const brassColor = '#E6C27A';

  const addWoodBox = (x0: number, x1: number, y0: number, y1: number, zScale = 1) => {
    const bw = Math.max(0.01, x1 - x0);
    const bh = Math.max(0.01, y1 - y0);
    const g = new THREE.BoxGeometry(bw, bh, depth * zScale);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
    parts.push(normalizeWithColor(g, woodColor));
    g.dispose();
  };

  // Outer walnut stiles (0..0.11 & 0.89..1) & kick/mid/top rails
  addWoodBox(0, 0.115, 0, 1);
  addWoodBox(0.885, 1, 0, 1);
  addWoodBox(0.115, 0.885, 0, 0.12);
  addWoodBox(0.115, 0.885, 0.34, 0.39, 0.88);
  addWoodBox(0.115, 0.885, 0.65, 0.69, 0.88);
  addWoodBox(0.115, 0.885, 0.92, 1);
  // Subtle central vertical muntin bar
  addWoodBox(0.485, 0.515, 0.12, 0.92, 0.72);

  // Satin Champagne-Brass architectural pull handles on both sides
  [-depth * 0.85, depth * 0.85].forEach((hz) => {
    const bar = new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8);
    bar.translate(0.91, 0.44, hz);
    parts.push(normalizeWithColor(bar, brassColor));
    bar.dispose();
  });

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.BoxGeometry(1, 1, depth);
}

export function createUnitDoorGlassPaneGeo(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(0.77, 0.8, 0.016);
  g.translate(0.5, 0.52, 0);
  return g;
}

export function createSculptedLaptopMesh(mat: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const baseGeo = createChamferedTableGeo(0.38, 0.25, 0.014);
  const lidGeo = createChamferedTableGeo(0.38, 0.24, 0.01);
  lidGeo.rotateX(1.36);
  lidGeo.translate(0, 0.125, -0.115);
  const scrGeo = new THREE.PlaneGeometry(0.34, 0.205);
  scrGeo.rotateX(-0.21);
  scrGeo.translate(0, 0.126, -0.108);

  const mergedLaptop = mergeGeometries(
    [
      normalizeWithColor(baseGeo, '#CBD5E1'),
      normalizeWithColor(lidGeo, '#CBD5E1'),
      normalizeWithColor(scrGeo, '#182A46'),
    ],
    false
  );
  baseGeo.dispose();
  lidGeo.dispose();
  scrGeo.dispose();
  if (mergedLaptop) {
    group.add(new THREE.Mesh(mergedLaptop, mat));
  }
  return group;
}
