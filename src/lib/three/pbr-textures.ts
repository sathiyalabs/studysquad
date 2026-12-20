import * as THREE from 'three';
import { ENGINEERING_BOOKS } from '@/config/engineering-books';
import type { ClothWeaveType } from '@/config/wardrobe.config';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap?: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  aoMap?: THREE.CanvasTexture;
}

const pbrSetCache = new Map<string, PbrTextureSet>();
const singleTexCache = new Map<string, THREE.CanvasTexture>();

export function disposePbrTextureCache(): void {
  const disposed = new Set<THREE.Texture>();
  const dispose = (texture?: THREE.Texture) => {
    if (!texture || disposed.has(texture)) return;
    texture.dispose();
    disposed.add(texture);
  };
  pbrSetCache.forEach((set) => {
    dispose(set.map);
    dispose(set.normalMap);
    dispose(set.bumpMap);
    dispose(set.roughnessMap);
    dispose(set.aoMap);
  });
  pbrSetCache.clear();
  singleTexCache.forEach(dispose);
  singleTexCache.clear();
}

/** Progressively upgrades a synchronous CanvasTexture in-place from a CC0 image channel. */
function bindCC0ImageChannel(tex: THREE.CanvasTexture, url: string): THREE.CanvasTexture {
  if (typeof Image === 'undefined') return tex;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const target = tex.image as HTMLCanvasElement | undefined;
    if (!target) return;
    const ctx = target.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(img, 0, 0, target.width, target.height);
    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}

function bindCC0DiffuseAndRoughness(
  tex: THREE.CanvasTexture,
  diffuseUrl: string,
  roughnessUrl: string
): THREE.CanvasTexture {
  if (typeof Image === 'undefined') return tex;
  const images: { diffuse?: HTMLImageElement; roughness?: HTMLImageElement } = {};
  const upload = () => {
    if (!images.diffuse || !images.roughness) return;
    const target = tex.image as HTMLCanvasElement | undefined;
    const ctx = target?.getContext('2d');
    if (!target || !ctx) return;

    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(images.diffuse, 0, 0, target.width, target.height);
    const colorData = ctx.getImageData(0, 0, target.width, target.height);
    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = target.width;
    roughCanvas.height = target.height;
    const roughCtx = roughCanvas.getContext('2d');
    if (!roughCtx) return;
    roughCtx.drawImage(images.roughness, 0, 0, target.width, target.height);
    const roughData = roughCtx.getImageData(0, 0, target.width, target.height);
    for (let i = 0; i < colorData.data.length; i += 4) {
      colorData.data[i + 3] = roughData.data[i];
    }
    ctx.putImageData(colorData, 0, 0);
    tex.needsUpdate = true;
  };

  for (const [channel, url] of [
    ['diffuse', diffuseUrl],
    ['roughness', roughnessUrl],
  ] as const) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      images[channel] = image;
      upload();
    };
    image.onerror = () => console.error(`Unable to load PBR ${channel} map: ${url}`);
    image.src = url;
  }
  return tex;
}

/**
 * Lays the photographed oak out as a real plank floor: staggered boards, each cut from a
 * different part of the photo, with its own tone, a hairline seam and a soft bevel. Roughness
 * follows the same layout so the sheen breaks at every seam, as it would on a real floor.
 */
function bindPlankFloor(tex: THREE.CanvasTexture, diffuseUrl: string, roughnessUrl: string): THREE.CanvasTexture {
  if (typeof Image === 'undefined') return tex;
  const images: { diffuse?: HTMLImageElement; roughness?: HTMLImageElement } = {};
  const upload = () => {
    if (!images.diffuse || !images.roughness) return;
    const target = tex.image as HTMLCanvasElement | undefined;
    const ctx = target?.getContext('2d');
    if (!target || !ctx) return;
    const W = target.width;
    const H = target.height;
    const plankH = Math.round(H / 16);
    const plankW = Math.round(W / 2.5);
    // Deterministic pseudo-random so every load lays the same floor.
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const layout: { x: number; y: number; w: number; sx: number; sy: number; tone: number; flip: boolean }[] = [];
    for (let row = 0; row < 16; row++) {
      let x = -Math.round(rnd() * plankW);
      while (x < W) {
        const w = Math.round(plankW * (0.65 + rnd() * 0.6));
        layout.push({
          x,
          y: row * plankH,
          w,
          sx: rnd() * (images.diffuse.width - images.diffuse.width / 2.5),
          sy: rnd() * (images.diffuse.height - images.diffuse.height / 16),
          tone: (rnd() - 0.5) * 0.16,
          flip: rnd() > 0.5,
        });
        x += w;
      }
    }

    const drawLayer = (c: CanvasRenderingContext2D, img: HTMLImageElement, withTone: boolean) => {
      const sw = img.width / 2.5;
      const sh = img.height / 16;
      for (const p of layout) {
        for (const wrap of [0, W, -W]) {
          const px = p.x + wrap;
          if (px + p.w < 0 || px > W) continue;
          c.save();
          c.beginPath();
          c.rect(px, p.y, p.w, plankH);
          c.clip();
          if (p.flip) {
            c.translate(px + p.w, p.y);
            c.scale(-1, 1);
            c.drawImage(img, p.sx, p.sy, sw, sh, 0, 0, p.w, plankH);
          } else {
            c.drawImage(img, p.sx, p.sy, sw, sh, px, p.y, p.w, plankH);
          }
          c.restore();
          if (withTone) {
            c.fillStyle = p.tone > 0 ? `rgba(255, 236, 210, ${p.tone})` : `rgba(60, 38, 22, ${-p.tone})`;
            c.fillRect(px, p.y, p.w, plankH);
            // Seams: a dark hairline on the long edge and the board ends, a faint bevel highlight.
            c.fillStyle = 'rgba(40, 26, 16, 0.55)';
            c.fillRect(px, p.y, p.w, 1);
            c.fillRect(px, p.y, 1, plankH);
            c.fillStyle = 'rgba(255, 240, 220, 0.12)';
            c.fillRect(px + 1, p.y + 1, p.w - 2, 1);
          } else {
            c.fillStyle = 'rgba(255, 255, 255, 0.9)';
            c.fillRect(px, p.y, p.w, 1);
            c.fillRect(px, p.y, 1, plankH);
          }
        }
      }
    };

    ctx.clearRect(0, 0, W, H);
    drawLayer(ctx, images.diffuse, true);
    const colorData = ctx.getImageData(0, 0, W, H);
    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = W;
    roughCanvas.height = H;
    const roughCtx = roughCanvas.getContext('2d');
    if (!roughCtx) return;
    drawLayer(roughCtx, images.roughness, false);
    const roughData = roughCtx.getImageData(0, 0, W, H);
    for (let i = 0; i < colorData.data.length; i += 4) colorData.data[i + 3] = roughData.data[i];
    ctx.putImageData(colorData, 0, 0);
    tex.needsUpdate = true;
  };
  for (const [channel, url] of [
    ['diffuse', diffuseUrl],
    ['roughness', roughnessUrl],
  ] as const) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      images[channel] = image;
      upload();
    };
    image.onerror = () => console.error(`Unable to load PBR ${channel} map: ${url}`);
    image.src = url;
  }
  return tex;
}

export function configurePackedRoughnessAlpha(material: THREE.MeshStandardMaterial): void {
  const originalCompile = material.onBeforeCompile;
  const originalCacheKey = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    originalCompile.call(material, shader, renderer);
    const roughnessChunk = '#include <roughnessmap_fragment>';
    if (!shader.fragmentShader.includes(roughnessChunk)) {
      throw new Error('Three.js roughness-map shader chunk was not found.');
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      roughnessChunk,
      `#ifdef USE_ROUGHNESSMAP
  float roughnessFactor = roughness * texture2D( roughnessMap, vRoughnessMapUv ).a;
#else
  float roughnessFactor = roughness;
#endif`
    );
  };
  material.customProgramCacheKey = () => `${originalCacheKey()}|packed-roughness-alpha`;
}

function createFlatNormalTexture(
  cacheKey: string,
  url: string,
  repeatX: number,
  repeatY: number,
  anisotropy = 8
): THREE.CanvasTexture {
  const cached = singleTexCache.get(cacheKey);
  if (cached) return cached;
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#8080FF';
  ctx.fillRect(0, 0, 512, 512);
  const tex = finishTexture(c, false, repeatX, repeatY, anisotropy, false);
  bindCC0ImageChannel(tex, url);
  singleTexCache.set(cacheKey, tex);
  return tex;
}

function createRoughnessTexture(
  cacheKey: string,
  url: string,
  repeatX: number,
  repeatY: number,
  anisotropy = 8
): THREE.CanvasTexture {
  const cached = singleTexCache.get(cacheKey);
  if (cached) return cached;
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#B8B8B8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const tex = finishTexture(canvas, false, repeatX, repeatY, anisotropy, false);
  bindCC0ImageChannel(tex, url);
  singleTexCache.set(cacheKey, tex);
  return tex;
}

export function getSharedFabricNormalTexture(anisotropy = 8): THREE.CanvasTexture {
  return createFlatNormalTexture(
    'cc0-fabric-nor',
    '/textures/linen/normal-gl.webp',
    6,
    6,
    anisotropy
  );
}

export function getSharedFabricAlbedoTexture(anisotropy = 8): THREE.CanvasTexture {
  const cached = singleTexCache.get('cc0-fabric-albedo');
  if (cached) return cached;
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#EAE6DF';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, 512, 2);
  }
  const tex = finishTexture(c, true, 5, 5, anisotropy, false);
  bindCC0DiffuseAndRoughness(
    tex,
    '/textures/linen/diffuse.webp',
    '/textures/linen/roughness.webp'
  );
  singleTexCache.set('cc0-fabric-albedo', tex);
  return tex;
}

export function getSharedFabricRoughnessTexture(anisotropy = 8): THREE.CanvasTexture {
  return createRoughnessTexture(
    'cc0-fabric-rough',
    '/textures/linen/roughness.webp',
    5,
    5,
    anisotropy
  );
}

export function getBrushedBrassNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  return createFlatNormalTexture(
    'cc0-brass-nor',
    '/textures/brass/normal-gl.webp',
    2,
    2,
    anisotropy
  );
}

function getSharedGrainBumpTexture(anisotropy = 8): THREE.CanvasTexture {
  const cached = singleTexCache.get('shared-grain-bump');
  if (cached) return cached;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const n = ((x * 19 + y * 37 + ((x ^ y) * 7)) % 36) - 18;
      const v = 128 + n;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = finishTexture(c, false, 10, 10, anisotropy, false);
  singleTexCache.set('shared-grain-bump', tex);
  return tex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const clampedW = Math.min(512, w);
  const clampedH = Math.min(512, h);
  const c = document.createElement('canvas');
  c.width = clampedW;
  c.height = clampedH;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finishTexture(
  canvas: HTMLCanvasElement,
  srgb: boolean,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
  disableMipmaps = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (disableMipmaps) {
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
  } else {
    tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  }
  tex.needsUpdate = true;
  return tex;
}

export function createHerringboneWalnutPbr(anisotropy = 8): PbrTextureSet {
  const cached = pbrSetCache.get('walnut');
  if (cached) return cached;

  const [albedoC, aCtx] = makeCanvas(512, 512);

  // Rich Smoked European Oak Herringbone (#4A3728 base with crisp #3A2A1E pores & #5C4534 highlights)
  aCtx.fillStyle = '#4A3728';
  aCtx.fillRect(0, 0, 512, 512);

  const plankW = 64;
  const plankH = 24;
  for (let row = 0; row < 24; row++) {
    const off = (row % 2) * (plankW * 0.5);
    for (let col = -1; col < 10; col++) {
      const x = col * plankW + off;
      const y = row * plankH;
      const tone = ((row * 17 + col * 31) % 12) - 6;
      aCtx.fillStyle = `rgb(${74 + tone}, ${55 + Math.floor(tone * 0.72)}, ${40 + Math.floor(tone * 0.54)})`;
      aCtx.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);

      aCtx.strokeStyle = '#3A2A1E';
      aCtx.lineWidth = 1.5;
      aCtx.strokeRect(x + 0.75, y + 0.75, plankW - 1.5, plankH - 1.5);
      for (let g = 0; g < 3; g++) {
        aCtx.strokeStyle = g === 1 ? 'rgba(98, 74, 55, 0.28)' : 'rgba(42, 29, 20, 0.42)';
        aCtx.lineWidth = 0.9;
        aCtx.beginPath();
        const gy = y + 5 + g * 6;
        aCtx.moveTo(x + 3, gy);
        aCtx.bezierCurveTo(
          x + plankW * 0.35,
          gy + ((col + g) % 2 ? 1.5 : -1.5),
          x + plankW * 0.65,
          gy + ((row + g) % 2 ? -1 : 1.5),
          x + plankW - 4,
          gy
        );
        aCtx.stroke();
      }
    }
  }

  // A 1024 canvas tiled 9 x 8 across the hall gives boards about 20 cm wide.
  albedoC.width = 1024;
  albedoC.height = 1024;
  aCtx.fillStyle = '#B08A62';
  aCtx.fillRect(0, 0, 1024, 1024);
  const map = finishTexture(albedoC, true, 9, 8, anisotropy);
  bindPlankFloor(map, '/textures/oak/diffuse.webp', '/textures/oak/roughness.webp');
  const normalMap = createFlatNormalTexture(
    'cc0-oak-nor',
    '/textures/oak/normal-gl.webp',
    9,
    8,
    anisotropy
  );
  const set: PbrTextureSet = { map, normalMap, roughnessMap: map };
  pbrSetCache.set('walnut', set);
  return set;
}

export function createVeinedMarblePbr(anisotropy = 4): PbrTextureSet {
  const cached = pbrSetCache.get('marble');
  if (cached) return cached;

  const [albedoC, aCtx] = makeCanvas(512, 512);

  // Quiet-Luxury Smoked European Oak & Ivory Travertine Border Inlay
  aCtx.fillStyle = '#4A3728';
  aCtx.fillRect(0, 0, 512, 512);

  aCtx.strokeStyle = '#3A2A1E';
  aCtx.lineWidth = 1.5;
  for (let i = 0; i <= 512; i += 128) {
    aCtx.strokeRect(0, i, 512, 128);
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i, 512);
    aCtx.stroke();
  }

  for (let i = 0; i < 32; i++) {
    aCtx.strokeStyle =
      i % 2 === 0 ? 'rgba(58, 42, 30, 0.55)' : 'rgba(91, 64, 44, 0.35)';
    aCtx.lineWidth = 1;
    aCtx.beginPath();
    aCtx.moveTo(0, i * 16 + 4);
    aCtx.lineTo(512, i * 16 + 4);
    aCtx.stroke();
  }

  const map = finishTexture(albedoC, true, 6, 5, anisotropy);
  bindCC0DiffuseAndRoughness(
    map,
    '/textures/travertine/diffuse.webp',
    '/textures/travertine/roughness.webp'
  );
  const marbleSet: PbrTextureSet = {
    map,
    normalMap: createFlatNormalTexture(
      'cc0-travertine-nor',
      '/textures/travertine/normal-gl.webp',
      6,
      5,
      anisotropy
    ),
    roughnessMap: map,
  };
  pbrSetCache.set('marble', marbleSet);
  return marbleSet;
}

export function createWarmPlasterPbr(anisotropy = 4): PbrTextureSet {
  const cached = pbrSetCache.get('plaster');
  if (cached) return cached;

  const [albedoC, aCtx] = makeCanvas(512, 512);

  // Soft Warm Architectural Limestone Plaster (#D6CFC4)
  aCtx.fillStyle = '#D6CFC4';
  aCtx.fillRect(0, 0, 512, 512);

  // Recessed cream plaster architectural molding panel seams
  aCtx.strokeStyle = 'rgba(182, 172, 158, 0.65)';
  aCtx.lineWidth = 3;
  aCtx.strokeRect(18, 22, 476, 468);

  for (let i = 0; i < 160; i++) {
    const gx = (i * 53) % 512;
    const gy = (i * 97) % 512;
    aCtx.fillStyle = i % 2 === 0 ? 'rgba(255,250,244,0.16)' : 'rgba(150,140,126,0.1)';
    aCtx.fillRect(gx, gy, 3, 2);
  }

  const map = finishTexture(albedoC, true, 5, 2.5, anisotropy);
  bindCC0DiffuseAndRoughness(
    map,
    '/textures/plaster/diffuse.webp',
    '/textures/plaster/roughness.webp'
  );
  const plasterSet: PbrTextureSet = {
    map,
    normalMap: createFlatNormalTexture(
      'cc0-plaster-nor',
      '/textures/plaster/normal-gl.webp',
      5,
      2.5,
      anisotropy
    ),
    roughnessMap: map,
  };
  pbrSetCache.set('plaster', plasterSet);
  return plasterSet;
}

export function createSlattedOakPbr(anisotropy = 4): PbrTextureSet {
  // Oiled Espresso-Walnut wood joinery, bookcases, beams & chamfered desks backed by CC0 Walnut maps
  const cached = pbrSetCache.get('slatted-oak');
  if (cached) return cached;

  const [albedoC, aCtx] = makeCanvas(512, 512);

  // Espresso-Walnut base (#3B281E) with oiled wood grain fallback before WebP upgrade completes
  aCtx.fillStyle = '#3B281E';
  aCtx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 8) {
    aCtx.fillStyle = y % 16 === 0 ? '#4B3427' : '#2E1E15';
    aCtx.fillRect(0, y, 512, 5);
  }

  const map = finishTexture(albedoC, true, 4, 2, anisotropy);
  bindCC0DiffuseAndRoughness(
    map,
    '/textures/walnut/diffuse.webp',
    '/textures/walnut/roughness.webp'
  );
  const normalMap = createFlatNormalTexture(
    'cc0-walnut-nor',
    '/textures/walnut/normal-gl.webp',
    4,
    2,
    anisotropy
  );
  const set: PbrTextureSet = {
    map,
    normalMap,
    roughnessMap: map,
  };
  pbrSetCache.set('slatted-oak', set);
  return set;
}

export function createClothPbr(
  weave: ClothWeaveType,
  baseHex: string,
  trimHex: string,
  anisotropy = 8
): PbrTextureSet {
  const key = `cloth:${weave}:${baseHex}:${trimHex}`;
  const cached = pbrSetCache.get(key);
  if (cached) return cached;

  const [albedoC, aCtx] = makeCanvas(256, 256);
  aCtx.fillStyle = baseHex;
  aCtx.fillRect(0, 0, 256, 256);

  if (weave === 'denim') {
    // 3x1 diagonal selvedge twill warp/weft grain
    for (let y = 0; y < 256; y += 3) {
      for (let x = 0; x < 256; x += 3) {
        const diag = ((x + y) / 3) % 4;
        aCtx.fillStyle =
          diag === 0
            ? 'rgba(255,255,255,0.08)'
            : diag === 1
              ? 'rgba(0,0,0,0.07)'
              : 'rgba(255,255,255,0.02)';
        aCtx.fillRect(x, y, 3, 2);
      }
    }
  } else if (weave === 'tweed') {
    // Chanel-inspired multi-strand bouclé crosshatch weave
    for (let y = 0; y < 256; y += 6) {
      aCtx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)';
      aCtx.fillRect(0, y, 256, 2);
    }
    for (let x = 0; x < 256; x += 6) {
      aCtx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
      aCtx.fillRect(x, 0, 2, 256);
    }
    aCtx.fillStyle = trimHex;
    aCtx.globalAlpha = 0.16;
    for (let i = 0; i < 64; i++) {
      aCtx.fillRect((i * 41) % 250, (i * 73) % 250, 5, 2);
    }
    aCtx.globalAlpha = 1;
  } else if (weave === 'cashmere' || weave === 'knit') {
    // Vertical fisherman rib / brushed cashmere fibers
    for (let x = 0; x < 256; x += weave === 'knit' ? 5 : 3) {
      aCtx.fillStyle = x % 2 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.06)';
      aCtx.fillRect(x, 0, 2, 256);
    }
    for (let y = 0; y < 256; y += 4) {
      aCtx.fillStyle = 'rgba(0,0,0,0.025)';
      aCtx.fillRect(0, y, 256, 1);
    }
  } else if (weave === 'nylon') {
    // Prada Re-Nylon crisp matte micro-ripstop grid
    aCtx.strokeStyle = 'rgba(255,255,255,0.05)';
    aCtx.lineWidth = 1;
    for (let i = 0; i < 256; i += 8) {
      aCtx.beginPath();
      aCtx.moveTo(i, 0);
      aCtx.lineTo(i, 256);
      aCtx.moveTo(0, i);
      aCtx.lineTo(256, i);
      aCtx.stroke();
    }
  } else if (weave === 'leather') {
    // Subtle pebbled calfskin grain cells
    for (let y = 0; y < 256; y += 6) {
      for (let x = 0; x < 256; x += 6) {
        const shift = ((x * 13 + y * 29) % 5) - 2;
        aCtx.fillStyle = shift > 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)';
        aCtx.fillRect(x + 1, y + 1, 4, 4);
      }
    }
  } else if (weave === 'silk-twill') {
    // Crisp 45-degree diagonal twill weave
    aCtx.strokeStyle = 'rgba(255,255,255,0.045)';
    aCtx.lineWidth = 1.5;
    for (let i = -256; i < 512; i += 6) {
      aCtx.beginPath();
      aCtx.moveTo(i, 0);
      aCtx.lineTo(i + 256, 256);
      aCtx.stroke();
    }
  } else {
    // Cotton piqué honeycomb knit mesh
    for (let y = 0; y < 256; y += 4) {
      for (let x = 0; x < 256; x += 4) {
        const alt = ((x / 4 + y / 4) % 2) === 0;
        aCtx.fillStyle = alt ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.045)';
        aCtx.fillRect(x, y, 3, 3);
      }
    }
  }

  // Subtle heritage trim / rugby weave accents
  aCtx.fillStyle = trimHex;
  aCtx.globalAlpha = weave === 'knit' ? 0.14 : 0.08;
  for (let y = 16; y < 256; y += 48) {
    aCtx.fillRect(0, y, 256, 3);
  }
  aCtx.globalAlpha = 1;

  const set: PbrTextureSet = {
    map: finishTexture(albedoC, true, 5, 5, anisotropy),
    bumpMap: getSharedGrainBumpTexture(anisotropy),
  };
  pbrSetCache.set(key, set);
  return set;
}

export function createCodeScreenTexture(anisotropy = 4): THREE.CanvasTexture {
  const cached = singleTexCache.get('code-screen');
  if (cached) return cached;

  const [c, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#0B1020';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#151D33';
  ctx.fillRect(0, 0, 256, 16);
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('main.c', 8, 11);

  const lines: [string, string][] = [
    ['#include <stdio.h>', '#F472B6'],
    ['int binarySearch(int a[], int k) {', '#38BDF8'],
    ['  int low = 0, high = n - 1;', '#E2E8F0'],
    ['  while (low <= high) {', '#A78BFA'],
    ['    int mid = (low + high) / 2;', '#E2E8F0'],
    ['    if (a[mid] == k) return mid;', '#34D399'],
    ['  }', '#A78BFA'],
    ['  return -1;', '#FB7185'],
    ['}', '#38BDF8'],
  ];
  ctx.font = '7.5px monospace';
  lines.forEach(([text, color], idx) => {
    ctx.fillStyle = color;
    ctx.fillText(text, 10, 32 + idx * 12);
  });

  const tex = finishTexture(c, true, 1, 1, anisotropy, true);
  singleTexCache.set('code-screen', tex);
  return tex;
}

export function createOpenNotebookTexture(
  mode: 'math' | 'chem' | 'code' | 'lang',
  anisotropy = 4
): THREE.CanvasTexture {
  const key = `notebook:${mode}`;
  const cached = singleTexCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = '#F2EAD9';
  ctx.fillRect(0, 0, 256, 192);

  const grad = ctx.createLinearGradient(120, 0, 136, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(118, 0, 20, 192);

  ctx.strokeStyle = 'rgba(59, 130, 246, 0.14)';
  ctx.lineWidth = 1;
  for (let y = 14; y < 185; y += 12) {
    ctx.beginPath();
    ctx.moveTo(8, y);
    ctx.lineTo(118, y);
    ctx.moveTo(138, y);
    ctx.lineTo(248, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 8.5px serif';
  if (mode === 'math') {
    ctx.fillText('Calculus · notes', 12, 24);
    ctx.font = '8px monospace';
    ctx.fillText('det(A - λI) = 0', 12, 48);
    ctx.fillText('∬ f(r,θ) r dr dθ', 144, 48);
  } else if (mode === 'chem') {
    ctx.fillText('26CYB1002J · Orbitals', 12, 24);
    ctx.font = '8px monospace';
    ctx.fillText('Hψ = Eψ · sp³ 109.5°', 12, 48);
  } else if (mode === 'lang') {
    ctx.fillText('Lexicon', 12, 24);
    ctx.font = '8px sans-serif';
    ctx.fillText('Bonjour · Guten Tag', 12, 48);
  } else {
    ctx.fillText('Pointers · notes', 12, 24);
    ctx.font = '8px monospace';
    ctx.fillText('int *p = &arr[0];', 12, 48);
    ctx.fillText('O(n log n)', 144, 48);
  }

  const tex = finishTexture(c, true, 1, 1, anisotropy, true);
  singleTexCache.set(key, tex);
  return tex;
}

export function createOakGlassDoorTexture(anisotropy = 4): {
  map: THREE.CanvasTexture;
} {
  const cachedMap = singleTexCache.get('door-map');
  if (cachedMap) return { map: cachedMap };

  const [albedoC, aCtx] = makeCanvas(128, 256);

  // Heritage Deep Walnut door frame (#352319) with subtle translucent glass panes (#DCE6EE) in single RGBA texture
  aCtx.fillStyle = '#352319';
  aCtx.fillRect(0, 0, 128, 256);

  const paneCols = [17, 67];
  const paneRows = [27, 99, 171];
  paneCols.forEach((px) => {
    paneRows.forEach((py) => {
      aCtx.clearRect(px, py, 44, 61);
      aCtx.fillStyle = 'rgba(220, 230, 238, 0.28)';
      aCtx.fillRect(px, py, 44, 61);
    });
  });

  // Satin Champagne-Brass hardware push-plate (#C6A46C)
  aCtx.fillStyle = '#C6A46C';
  aCtx.fillRect(108, 128, 7, 36);

  aCtx.strokeStyle = 'rgba(198, 164, 108, 0.25)';
  aCtx.lineWidth = 2;
  aCtx.strokeRect(4, 4, 120, 248);

  const map = finishTexture(albedoC, true, 1, 1, anisotropy, true);
  singleTexCache.set('door-map', map);
  return { map };
}

export function createCornerAoMap(anisotropy = 4): THREE.CanvasTexture {
  const cached = singleTexCache.get('corner-ao');
  if (cached) return cached;

  const [aoC, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 128, 128);
  const grad = ctx.createRadialGradient(64, 64, 28, 64, 64, 88);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(1, '#BDBDBD');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = finishTexture(aoC, false, 1, 1, anisotropy, true);
  singleTexCache.set('corner-ao', tex);
  return tex;
}

/**
 * Shared 64x64 radial soft contact shadow disc placed flush under furniture & shoes.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const cached = singleTexCache.get('contact-shadow');
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
  grad.addColorStop(0, 'rgba(6, 4, 3, 0.72)');
  grad.addColorStop(0.55, 'rgba(6, 4, 3, 0.34)');
  grad.addColorStop(1, 'rgba(6, 4, 3, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  singleTexCache.set('contact-shadow', tex);
  return tex;
}

/**
 * Shared 256x256 UV Book Spine Atlas (8 cols x 8 rows = 64 distinct Engineering books).
 */
export function createBookSpineAtlasTexture(anisotropy = 4): THREE.CanvasTexture {
  const cached = singleTexCache.get('book-spine-atlas');
  if (cached) return cached;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#EAE0CE';
  ctx.fillRect(0, 0, 256, 256);

  const cellW = 32;
  const cellH = 32;

  for (let i = 0; i < 64; i++) {
    const col = i % 8;
    const row = Math.floor(i / 8);
    const x = col * cellW;
    const y = row * cellH;
    const book = ENGINEERING_BOOKS[i % ENGINEERING_BOOKS.length];

    ctx.fillStyle = book.spineColor;
    ctx.fillRect(x, y, 24, cellH);
    ctx.fillStyle = '#EFE7D6';
    ctx.fillRect(x + 24, y, 8, cellH);

    // Gilt bands and a small lozenge, like a cloth binding. No lettering: at shelf distance it
    // would only be a smudge, so titles are shown as real text in the shelf picker instead.
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(x + 1, y + 3, 22, 1.5);
    ctx.fillRect(x + 1, y + 6, 22, 0.8);
    ctx.fillRect(x + 1, y + cellH - 7, 22, 0.8);
    ctx.fillRect(x + 1, y + cellH - 4.5, 22, 1.5);
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 11);
    ctx.lineTo(x + 15.5, y + 15.5);
    ctx.lineTo(x + 12, y + 20);
    ctx.lineTo(x + 8.5, y + 15.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = book.accentColor;
    ctx.fillRect(x + 4, y + 23, 16, 2.5);
    // Soft shading across the rounded spine.
    const shade = ctx.createLinearGradient(x, 0, x + 24, 0);
    shade.addColorStop(0, 'rgba(0,0,0,0.28)');
    shade.addColorStop(0.35, 'rgba(255,255,255,0.06)');
    shade.addColorStop(0.7, 'rgba(0,0,0,0.04)');
    shade.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 24, cellH);
  }

  const tex = finishTexture(c, true, 1, 1, anisotropy, true);
  singleTexCache.set('book-spine-atlas', tex);
  return tex;
}

/**
 * Lays the CC0 wool photo over a drawn rug design: the design gives the colours and motifs,
 * the photo (multiplied, finely tiled) gives the woven fibre, and its roughness photo goes
 * into the alpha channel for configurePackedRoughnessAlpha.
 */
function bindWovenDesign(tex: THREE.CanvasTexture, diffuseUrl: string, roughnessUrl: string, tiles: number): void {
  if (typeof Image === 'undefined') return;
  const target = tex.image as HTMLCanvasElement | undefined;
  if (!target) return;
  const design = document.createElement('canvas');
  design.width = target.width;
  design.height = target.height;
  design.getContext('2d')?.drawImage(target, 0, 0);
  const images: { diffuse?: HTMLImageElement; roughness?: HTMLImageElement } = {};
  const tileOver = (c: CanvasRenderingContext2D, img: HTMLImageElement) => {
    const step = target.height / tiles;
    for (let y = 0; y < target.height; y += step) {
      for (let x = 0; x < target.width; x += step) c.drawImage(img, x, y, step, step);
    }
  };
  const upload = () => {
    if (!images.diffuse || !images.roughness) return;
    const ctx = target.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(design, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.85;
    tileOver(ctx, images.diffuse);
    ctx.restore();
    // Keep the design's own transparency (round rugs) by restoring its alpha mask afterwards.
    const colorData = ctx.getImageData(0, 0, target.width, target.height);
    const rough = document.createElement('canvas');
    rough.width = target.width;
    rough.height = target.height;
    const rctx = rough.getContext('2d');
    if (!rctx) return;
    tileOver(rctx, images.roughness);
    const roughData = rctx.getImageData(0, 0, target.width, target.height);
    for (let i = 0; i < colorData.data.length; i += 4) {
      colorData.data[i + 3] = Math.max(150, roughData.data[i]);
    }
    ctx.putImageData(colorData, 0, 0);
    tex.needsUpdate = true;
  };
  for (const [channel, url] of [
    ['diffuse', diffuseUrl],
    ['roughness', roughnessUrl],
  ] as const) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      images[channel] = image;
      upload();
    };
    image.onerror = () => console.error(`Unable to load rug ${channel} map: ${url}`);
    image.src = url;
  }
}

// Rug palette: indigo field, madder red, ivory, turmeric ochre, deep green. Hand-loomed dhurrie colours.
const RUG = {
  indigo: '#26355A',
  indigoDeep: '#1B2643',
  madder: '#9C3A2C',
  ivory: '#E9DFCB',
  ochre: '#CF9A3E',
  green: '#2F5A47',
};

function drawLozenge(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(x, y - ry);
  c.lineTo(x + rx, y);
  c.lineTo(x, y + ry);
  c.lineTo(x - rx, y);
  c.closePath();
  c.fill();
}

/** A long flat-woven runner for the reading-table rows (the plane is 20 m x 4.4 m). */
export function createWovenRugPbr(anisotropy = 4): PbrTextureSet {
  const cached = pbrSetCache.get('woven-rug');
  if (cached) return cached;

  const W = 2048;
  const H = 448;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;

  // Field and borders.
  c.fillStyle = RUG.madder;
  c.fillRect(0, 0, W, H);
  c.fillStyle = RUG.ivory;
  c.fillRect(14, 14, W - 28, H - 28);
  c.fillStyle = RUG.madder;
  c.fillRect(24, 24, W - 48, H - 48);
  const fieldInset = 70;
  c.fillStyle = RUG.ivory;
  c.fillRect(fieldInset - 8, fieldInset - 8, W - (fieldInset - 8) * 2, H - (fieldInset - 8) * 2);
  c.fillStyle = RUG.indigo;
  c.fillRect(fieldInset, fieldInset, W - fieldInset * 2, H - fieldInset * 2);

  // Border: a running chain of small ochre diamonds.
  for (let x = 48; x < W - 40; x += 30) {
    drawLozenge(c, x, 47, 9, 12, RUG.ochre);
    drawLozenge(c, x, H - 47, 9, 12, RUG.ochre);
  }
  for (let y = 78; y < H - 70; y += 30) {
    drawLozenge(c, 47, y, 12, 9, RUG.ochre);
    drawLozenge(c, W - 47, y, 12, 9, RUG.ochre);
  }

  // Field: stepped lozenge medallions alternating with smaller ivory stars.
  const cy = H / 2;
  const span = W - fieldInset * 2;
  const count = 7;
  for (let i = 0; i < count; i++) {
    const x = fieldInset + span * ((i + 0.5) / count);
    drawLozenge(c, x, cy, 118, 130, RUG.ivory);
    drawLozenge(c, x, cy, 104, 116, RUG.madder);
    drawLozenge(c, x, cy, 74, 84, RUG.ochre);
    drawLozenge(c, x, cy, 52, 60, RUG.indigoDeep);
    drawLozenge(c, x, cy, 22, 26, RUG.ivory);
    if (i < count - 1) {
      const mx = fieldInset + span * ((i + 1) / count);
      drawLozenge(c, mx, cy - 92, 16, 18, RUG.green);
      drawLozenge(c, mx, cy + 92, 16, 18, RUG.green);
      drawLozenge(c, mx, cy, 26, 30, RUG.ivory);
      drawLozenge(c, mx, cy, 12, 14, RUG.madder);
    }
  }
  // Faint abrash: hand-dyed wool varies slightly along the length.
  for (let x = 0; x < W; x += 64) {
    c.fillStyle = `rgba(${x % 128 ? '255,240,220' : '10,10,30'}, 0.025)`;
    c.fillRect(x, 0, 64, H);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  bindWovenDesign(map, '/textures/wool/diffuse.webp', '/textures/wool/roughness.webp', 6);
  const set: PbrTextureSet = {
    map,
    normalMap: createFlatNormalTexture('cc0-wool-nor', '/textures/wool/normal-gl.webp', 18, 4, anisotropy),
    roughnessMap: map,
  };
  pbrSetCache.set('woven-rug', set);
  return set;
}

/** A round medallion rug for the centre of the atrium, under the chandelier. */
export function createMedallionRugPbr(anisotropy = 4): PbrTextureSet {
  const cached = pbrSetCache.get('medallion-rug');
  if (cached) return cached;

  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  const r0 = S / 2;
  const ring = (r: number, fill: string) => {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(r0, r0, r, 0, Math.PI * 2);
    c.fill();
  };
  ring(r0 - 2, RUG.madder);
  ring(r0 - 26, RUG.ivory);
  ring(r0 - 36, RUG.indigo);
  // Ring of ochre petals in the outer band.
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    c.save();
    c.translate(r0 + Math.cos(a) * (r0 - 82), r0 + Math.sin(a) * (r0 - 82));
    c.rotate(a);
    drawLozenge(c, 0, 0, 30, 14, i % 2 ? RUG.ochre : RUG.ivory);
    c.restore();
  }
  ring(r0 - 126, RUG.ivory);
  ring(r0 - 136, RUG.madder);
  ring(r0 - 176, RUG.indigoDeep);
  // Eight-point star medallion.
  const star = (outer: number, inner: number, fill: string, rot = 0) => {
    c.fillStyle = fill;
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = rot + (i / 16) * Math.PI * 2;
      const r = i % 2 === 0 ? outer : inner;
      const px = r0 + Math.cos(a) * r;
      const py = r0 + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
  };
  star(r0 - 196, r0 - 270, RUG.ochre);
  star(r0 - 226, r0 - 290, RUG.madder, Math.PI / 8);
  ring(140, RUG.ivory);
  ring(126, RUG.green);
  star(112, 64, RUG.ivory);
  ring(30, RUG.madder);
  // Transparent outside the circle so the plank floor shows through.
  c.globalCompositeOperation = 'destination-in';
  c.beginPath();
  c.arc(r0, r0, r0 - 2, 0, Math.PI * 2);
  c.fill();
  c.globalCompositeOperation = 'source-over';

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  bindWovenDesign(map, '/textures/wool/diffuse.webp', '/textures/wool/roughness.webp', 8);
  const set: PbrTextureSet = {
    map,
    roughnessMap: map,
  };
  pbrSetCache.set('medallion-rug', set);
  return set;
}

/**
 * Serene deep twilight gradient sky (#11192C zenith -> #253352 mid -> #8F5E48 warm horizon glow)
 * with soft blurred atmospheric skyline silhouettes (zero jagged green triangles).
 */
export function createExteriorDuskSkyTexture(): THREE.CanvasTexture {
  const cached = singleTexCache.get('twilight-sky');
  if (cached) return cached;

  const [c, ctx] = makeCanvas(256, 256);
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, '#11192C');
  skyGrad.addColorStop(0.55, '#253352');
  skyGrad.addColorStop(0.86, '#6B4845');
  skyGrad.addColorStop(1, '#8F5E48');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 256, 256);

  const glow = ctx.createRadialGradient(128, 224, 18, 128, 224, 155);
  glow.addColorStop(0, 'rgba(214, 162, 112, 0.36)');
  glow.addColorStop(1, 'rgba(214, 162, 112, 0.0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 120, 256, 136);

  ctx.save();
  ctx.filter = 'blur(4px)';
  ctx.fillStyle = 'rgba(13, 18, 30, 0.72)';
  [
    [0, 218, 52, 38],
    [48, 204, 42, 52],
    [88, 214, 48, 42],
    [134, 202, 54, 54],
    [186, 214, 70, 42],
  ].forEach(([bx, by, bw, bh]) => {
    ctx.fillRect(bx, by, bw, bh);
  });
  ctx.restore();

  const tex = finishTexture(c, true, 1, 1, 1, true);
  singleTexCache.set('twilight-sky', tex);
  return tex;
}

/**
 * Single shared 256x256 Plaque Texture Atlas packing up to 8 brass-framed plaques (2 cols x 4 rows)
 * so all doors share 1 GPU texture instead of allocating 8 separate CanvasTextures.
 */
export function createPlaqueAtlasTexture(
  plaques: { title: string; subtitle: string }[],
  anisotropy = 4
): THREE.CanvasTexture {
  const cached = singleTexCache.get('plaque-atlas');
  if (cached) return cached;

  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#191411';
  ctx.fillRect(0, 0, 512, 512);

  const cellW = 256;
  const cellH = 128;
  plaques.slice(0, 8).forEach((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = col * cellW;
    const y = row * cellH;

    ctx.strokeStyle = '#C8A464';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 8, y + 8, cellW - 16, cellH - 16);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let titlePx = 24;
    ctx.font = `bold ${titlePx}px Georgia, serif`;
    const tw = ctx.measureText(p.title).width;
    if (tw > cellW - 32) {
      titlePx = Math.floor(((cellW - 32) / tw) * titlePx);
      ctx.font = `bold ${titlePx}px Georgia, serif`;
    }
    ctx.fillStyle = '#F8F3EB';
    ctx.fillText(p.title, x + cellW / 2, y + 48);

    let subPx = 15;
    ctx.font = `600 ${subPx}px monospace`;
    const sw = ctx.measureText(p.subtitle).width;
    if (sw > cellW - 32) {
      subPx = Math.floor(((cellW - 32) / sw) * subPx);
      ctx.font = `600 ${subPx}px monospace`;
    }
    ctx.fillStyle = '#E6C27A';
    ctx.fillText(p.subtitle, x + cellW / 2, y + 86);
  });

  const tex = finishTexture(c, true, 1, 1, anisotropy, true);
  singleTexCache.set('plaque-atlas', tex);
  return tex;
}

export function createFloorPlaqueTexture(
  title: string,
  subtitle: string,
  anisotropy = 4
): THREE.CanvasTexture {
  const key = `plaque:${title}:${subtitle}`;
  const cached = singleTexCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#191411';
  ctx.fillRect(0, 0, 256, 96);

  ctx.strokeStyle = '#C68B3C';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 84);

  ctx.fillStyle = '#F8F3EB';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 43);

  ctx.fillStyle = '#FBBF24';
  ctx.font = '11px monospace';
  ctx.fillText(subtitle, 128, 70);

  const tex = finishTexture(c, true, 1, 1, anisotropy, true);
  singleTexCache.set(key, tex);
  return tex;
}

/**
 * Builds detailed subject-specific 3D study props placed on tables AND rendered inside
 * the interactive 3D Inspector inside the Subjects/Vault drawer.
 */
export function buildSubjectPropCluster(
  subjectCode: string,
  anisotropy = 8
): THREE.Group {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.25,
    metalness: 0.85,
  });
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.8,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.08,
    metalness: 0.18,
    transparent: true,
    opacity: 0.58,
  });

  if (subjectCode.startsWith('26CSE')) {
    // Brushed aluminum laptop with sharp C syntax screen + mechanical keyboard + Algorithms book
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.018, 0.27), aluminumMat);
    base.position.set(0, 0.01, 0.06);
    base.castShadow = true;

    const screenGeo = new THREE.PlaneGeometry(0.36, 0.22);
    const screenMat = new THREE.MeshBasicMaterial({
      map: createCodeScreenTexture(anisotropy),
    });
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.014), aluminumMat);
    lid.position.set(0, 0.135, -0.075);
    lid.rotation.x = -0.18;
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(0, 0, 0.008);
    lid.add(screen);

    const kbd = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.022, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 })
    );
    kbd.position.set(0.45, 0.012, 0.08);
    kbd.castShadow = true;

    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.042, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6 })
    );
    book.position.set(-0.46, 0.021, 0.0);
    book.rotation.y = 0.2;
    book.castShadow = true;
    group.add(base, lid, kbd, book);
  } else if (subjectCode.startsWith('26MAB')) {
    // Open gridded notebook + brass compass/ruler + 3D illuminated multivariable saddle surface
    const notebook = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.024, 0.3),
      new THREE.MeshStandardMaterial({
        map: createOpenNotebookTexture('math', anisotropy),
        roughness: 0.85,
      })
    );
    notebook.position.set(-0.22, 0.012, 0.05);
    notebook.castShadow = true;

    const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.008, 0.045), brassMat);
    ruler.position.set(-0.22, 0.028, 0.24);
    ruler.rotation.y = -0.12;

    // 3D Paraboloid / Saddle Sculpture (matte brushed bronze + slate, zero neon glow)
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.03, 20),
      brassMat
    );
    ped.position.set(0.32, 0.015, 0);
    const surf = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.1, 0.026, 48, 10, 2, 3),
      new THREE.MeshStandardMaterial({
        color: 0x3b4a5e,
        roughness: 0.42,
        metalness: 0.48,
      })
    );
    surf.position.set(0.32, 0.18, 0);
    group.add(notebook, ruler, ped, surf);
  } else if (subjectCode.startsWith('26CYB')) {
    // Borosilicate glass flasks + matte archival chemistry volume + engraved brass stand (zero neon orbs)
    const flask1 = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.2, 18),
      glassMat
    );
    flask1.position.set(-0.26, 0.1, 0.06);
    const liquid1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 0.07, 14),
      new THREE.MeshStandardMaterial({
        color: 0xb45309,
        roughness: 0.18,
        metalness: 0.05,
        transparent: true,
        opacity: 0.85,
      })
    );
    liquid1.position.set(-0.26, 0.04, 0.06);

    const openChemNotes = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.02, 0.28),
      new THREE.MeshStandardMaterial({
        map: createOpenNotebookTexture('chem', anisotropy),
        roughness: 0.88,
      })
    );
    openChemNotes.position.set(0.24, 0.01, 0.02);

    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.045, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.78 })
    );
    book.position.set(0, 0.022, -0.14);
    group.add(flask1, liquid1, openChemNotes, book);
  } else if (subjectCode.startsWith('26BTB')) {
    // Open Computational Biology printed journal + brass caliper stand + hardcover reference text (zero neon orbs)
    const journal = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.024, 0.3),
      new THREE.MeshStandardMaterial({
        map: createOpenNotebookTexture('chem', anisotropy),
        roughness: 0.86,
      })
    );
    journal.position.set(-0.22, 0.012, 0.04);

    const bioVol1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.045, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x1e4635, roughness: 0.78 })
    );
    bioVol1.position.set(0.24, 0.022, 0);
    const bioVol2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.23, 0.036, 0.29),
      new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.78 })
    );
    bioVol2.position.set(0.25, 0.063, 0.02);
    bioVol2.rotation.y = 0.12;
    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.22, 8), brassMat);
    pen.rotation.z = Math.PI / 2;
    pen.rotation.y = -0.25;
    pen.position.set(-0.22, 0.028, 0.22);
    group.add(journal, bioVol1, bioVol2, pen);
  } else {
    // 26LCA Foreign Languages: Open multilingual lexicon, embossed dictionaries, fountain pen
    const lexicon = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.022, 0.28),
      new THREE.MeshStandardMaterial({
        map: createOpenNotebookTexture('lang', anisotropy),
        roughness: 0.88,
      })
    );
    lexicon.position.set(0.2, 0.011, 0.04);

    const dict1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.048, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
    );
    dict1.position.set(-0.24, 0.024, 0);
    const dict2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.042, 0.31),
      new THREE.MeshStandardMaterial({ color: 0x6b2137, roughness: 0.8 })
    );
    dict2.position.set(-0.22, 0.069, 0.02);
    dict2.rotation.y = 0.18;

    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.007, 0.24, 8), brassMat);
    pen.rotation.z = Math.PI / 2;
    pen.rotation.y = 0.35;
    pen.position.set(0.22, 0.026, 0.22);
    group.add(lexicon, dict1, dict2, pen);
  }

  return group;
}
