// lib.js: timing and easing helpers. Every frame is a pure function of t.
const ORANGE = '#f06106';
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t) => t * t * t;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeInOutQuint = (t) => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2);
// Closed-form underdamped spring from 0 to 1 (t in seconds).
function spring(t, freq = 2.2, damp = 0.62) {
  if (t <= 0) return 0;
  const w = 2 * Math.PI * freq;
  const wd = w * Math.sqrt(1 - damp * damp);
  return 1 - Math.exp(-damp * w * t) * (Math.cos(wd * t) + ((damp * w) / wd) * Math.sin(wd * t));
}
// Deterministic hash noise in [0,1).
function hash(a, b = 0) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Camera keys: [time, zoom, x, y, easing?]. Zoom interpolates in log space.
function camAt(keys, t) {
  if (t <= keys[0][0]) return { z: keys[0][1], x: keys[0][2], y: keys[0][3] };
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, z0, x0, y0] = keys[i];
    const [t1, z1, x1, y1, ez] = keys[i + 1];
    if (t <= t1) {
      const e = (ez || easeInOutCubic)(seg(t, t0, t1));
      return { z: Math.exp(lerp(Math.log(z0), Math.log(z1), e)), x: lerp(x0, x1, e), y: lerp(y0, y1, e) };
    }
  }
  const k = keys[keys.length - 1];
  return { z: k[1], x: k[2], y: k[3] };
}
function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}
// Characters typed by time t.
const typeAt = (text, t, t0, cps, pre = 0) => text.slice(0, Math.max(0, Math.min(text.length, pre + Math.floor((t - t0) * cps))));
