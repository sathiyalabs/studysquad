// film.js v2: the StudySquad launch film, 47.06 s at 1920x1080. window.seek(t) draws frame t.
// Every cut, callout and line sits on the beat the Taste Skill reference uses (beat n = 0.5*n s).
// The content is StudySquad's own: its real screens, its own words, its own mark.
const DUR = 47.06;
const INK = '#141414';
const INK_D = '#f2f0ee';
const GREY = '#a3a09c';
const stage = document.getElementById('stage');
const cam = document.getElementById('cam');
const ovl = document.getElementById('ovl');
const bgL = document.getElementById('bgL');
const bgD = document.getElementById('bgD');
const px = (v) => v + 'px';
const LIN = (x) => x;

function el(tag, parent, style = {}, text, cls) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  Object.assign(e.style, style);
  if (text != null) e.textContent = text;
  parent.appendChild(e);
  return e;
}
const groups = [];
function grp() { const g = el('div', cam, {}, null, 'grp'); groups.push(g); return g; }
function show(g) { groups.forEach((x) => (x.style.display = x === g ? 'block' : 'none')); }
function mode(m) {
  bgL.style.display = m === 'light' ? 'block' : 'none';
  bgD.style.display = m === 'dark' ? 'block' : 'none';
  stage.style.background = m === 'light' ? '#f4f2f0' : '#0a0a0a';
}
let CUR = { z: 1, x: 0, y: 0, scene: '' };
const RULER = { ox: 0, oy: 0 };
function setCam(c, rx = 0, ry = 0, scene = '') {
  cam.style.transform = `translate(${960 - c.x * c.z}px, ${540 - c.y * c.z}px) scale(${c.z})`;
  RULER.ox = -(c.x - rx); RULER.oy = -(c.y - ry);
  CUR = { z: c.z, x: c.x, y: c.y, scene };
}
const padRect = (r, ax, ay = ax) => ({ x: r.x - ax, y: r.y - ay, w: r.w + 2 * ax, h: r.h + 2 * ay });
const lerpRect = (a, b, e) => ({ x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), w: lerp(a.w, b.w, e), h: lerp(a.h, b.h, e) });
function elRect(e, pad = 0) { const r = e.getBoundingClientRect(); return padRect({ x: r.left, y: r.top, w: r.width, h: r.height }, pad); }

// ---------- light canvas: dashed grid fixed to the frame, rulers that scroll with the camera ----------
bgL.querySelector('.grid').style.display = 'none';
const bgc = el('canvas', bgL, { position: 'absolute', left: '0px', top: '0px', width: '1920px', height: '1080px' });
bgc.width = 1920; bgc.height = 1080;
bgL.appendChild(bgL.querySelector('.vig'));
function drawLightBg() {
  const g = bgc.getContext('2d');
  g.clearRect(0, 0, 1920, 1080);
  g.lineWidth = 1;
  g.strokeStyle = 'rgba(0,0,0,0.075)';
  g.setLineDash([8, 6]);
  g.beginPath();
  for (let x = 118; x < 1920; x += 168) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, 1080); }
  for (let y = 140; y < 1080; y += 168) { g.moveTo(0, y + 0.5); g.lineTo(1920, y + 0.5); }
  g.stroke();
  g.setLineDash([]);
  g.strokeStyle = 'rgba(0,0,0,0.17)';
  g.fillStyle = 'rgba(0,0,0,0.32)';
  g.font = '500 12px GeistMono';
  g.beginPath();
  g.moveTo(30, 30.5); g.lineTo(1920, 30.5);
  g.moveTo(30.5, 30); g.lineTo(30.5, 1080);
  const ox = Math.round(RULER.ox), oy = Math.round(RULER.oy);
  for (let v = Math.ceil((30 - ox) / 24) * 24; v + ox < 1920; v += 24) {
    const x = v + ox + 0.5, major = v % 120 === 0;
    g.moveTo(x, 30); g.lineTo(x, major ? 15 : 24);
    if (major) g.fillText(String(v), x + 4, 16);
  }
  for (let v = Math.ceil((30 - oy) / 24) * 24; v + oy < 1080; v += 24) {
    const y = v + oy + 0.5, major = v % 120 === 0;
    g.moveTo(30, y); g.lineTo(major ? 15 : 24, y);
    if (major) { g.save(); g.translate(16, y - 4); g.rotate(-Math.PI / 2); g.fillText(String(v), 0, 0); g.restore(); }
  }
  g.stroke();
}

// ---------- reusable pieces ----------
function makeScreen(parent, src, x = 0, y = 0, w = 1440, h = 900, radius = 14) {
  const box = el('div', parent, { left: px(x), top: px(y), width: px(w), height: px(h), borderRadius: px(radius) }, null, 'scr');
  const img = el('img', box);
  img.src = src;
  const dim = el('div', box, { background: '#0a0a0a', opacity: 0 }, null, 'dim');
  return { box, img, dim };
}
// An invisible target: a rect in a screen's own pixels, measured on screen each frame for the brackets.
function T(parent, r) { return el('div', parent, { left: px(r[0]), top: px(r[1]), width: px(r[2]), height: px(r[3]) }, null, 'tgt'); }

// A line of big type, one span per word. With mask, each word rises into view from behind its baseline.
function makeLine(parent, text, { size = 84, weight = 600, track = -0.025, color = INK, mask = false } = {}) {
  const box = el('div', parent, {
    position: 'absolute', whiteSpace: 'pre', fontFamily: 'Inter', fontWeight: weight, fontSize: px(size),
    letterSpacing: track + 'em', lineHeight: '1.18', color, left: '0px', top: '0px',
  });
  const words = text.split(' ');
  const spans = words.map((w, i) => {
    let s;
    if (mask) {
      const m = el('span', box, { display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', padding: '0 0.04em 0.1em', margin: '0 -0.04em -0.1em' });
      s = el('span', m, { display: 'inline-block' }, w);
    } else s = el('span', box, {}, w, 'w');
    if (i < words.length - 1) box.appendChild(document.createTextNode(' '));
    return s;
  });
  return { box, spans, words, size, mask };
}
function placeLine(line, x, y) {
  line.box.style.left = px(x - line.box.offsetWidth / 2);
  line.box.style.top = px(y - line.box.offsetHeight / 2);
}
// Newest word comes in orange and faded, rising, then settles to ink. Optional word-by-word exit.
function animWords(line, t, tIn, gap, o = {}) {
  const ink = o.ink || INK, keep = o.keep || {};
  const s0 = o.s0 ?? 0.06, s1 = o.s1 ?? 0.3;
  line.box.style.display = 'block';
  line.spans.forEach((s, i) => {
    const ti = tIn + i * gap;
    let op = 0, dy = 0;
    if (t >= ti) {
      if (line.mask) { op = 1; dy = (1 - easeOutCubic(clamp01((t - ti) / 0.24))) * 105; }
      else { const p = easeOutCubic(clamp01((t - ti) / 0.2)); op = lerp(0.35, 1, p); dy = (1 - p) * 10; }
    }
    const fin = keep[i] || ink;
    const col = fin === ORANGE ? ORANGE : mixHex(ORANGE, fin, easeInOutCubic(clamp01((t - ti - s0) / (s1 - s0))));
    if (o.tOut != null) {
      const q = clamp01((t - (o.tOut + i * (o.outGap ?? 0.07))) / 0.2);
      op *= 1 - easeInCubic(q);
      if (!line.mask) dy -= q * 8;
    }
    s.style.opacity = op;
    s.style.transform = line.mask ? `translateY(${dy}%)` : `translateY(${dy}px)`;
    s.style.color = col;
  });
}
function lineRect(line) {
  let r = null;
  line.spans.forEach((s) => {
    const b = s.getBoundingClientRect();
    const q = { x: b.left, y: b.top, w: b.width, h: b.height };
    r = r ? { x: Math.min(r.x, q.x), y: Math.min(r.y, q.y), w: Math.max(r.x + r.w, q.x + q.w) - Math.min(r.x, q.x), h: Math.max(r.y + r.h, q.y + q.h) - Math.min(r.y, q.y) } : q;
  });
  return r;
}

// Composer pill: text, orange block caret, round send button.
function makeComposer(parent, { w = 1170, h = 100, font = 36, dark = false } = {}) {
  const pill = el('div', parent, {
    position: 'absolute', left: px(-w / 2), top: px(-h / 2), width: px(w), height: px(h), borderRadius: px(h / 2),
    background: dark ? '#161616' : '#ffffff',
    boxShadow: dark ? '0 0 0 1.5px rgba(255,255,255,0.10), 0 24px 60px rgba(0,0,0,0.6)' : '0 24px 56px rgba(0,0,0,0.075), 0 2px 8px rgba(0,0,0,0.06)',
  });
  const txt = el('span', pill, {
    position: 'absolute', left: px(h * 0.44), top: '50%', transform: 'translateY(-50%)', fontFamily: 'Inter', fontWeight: 500,
    fontSize: px(font), color: dark ? INK_D : '#161616', whiteSpace: 'pre', letterSpacing: '-0.01em', lineHeight: '1',
  });
  const caret = el('div', pill, { position: 'absolute', top: '50%', width: px(font * 0.46), height: px(font * 1.12), marginTop: px(-font * 0.56), background: ORANGE });
  const b = h - 30;
  const btn = el('div', pill, {
    position: 'absolute', right: px(15), top: '50%', width: px(b), height: px(b), marginTop: px(-b / 2), borderRadius: '50%',
    background: dark ? '#f2f0ee' : '#8f3d1b', display: 'flex', alignItems: 'center', justifyContent: 'center',
  });
  btn.innerHTML = `<svg width="${b * 0.42}" height="${b * 0.42}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>`;
  btn.style.color = dark ? '#111' : '#fff';
  return { pill, txt, caret, btn, w, h, font };
}
function setComposerText(c, s) {
  if (c.txt.textContent !== s) c.txt.textContent = s;
  c.caret.style.left = px(c.h * 0.44 + c.txt.offsetWidth + 3);
}

// ---------- overlay, bottom to top: spotlight, lines, end card, brackets, chip, label, tag ----------
const spot = el('div', ovl, { position: 'absolute', display: 'none', borderRadius: '6px' });
function drawSpot(r, a, light) {
  if (!r || a <= 0.001) { spot.style.display = 'none'; return; }
  const q = padRect(r, 4);
  Object.assign(spot.style, { display: 'block', left: px(q.x), top: px(q.y), width: px(q.w), height: px(q.h) });
  spot.style.boxShadow = light ? `0 0 0 4000px rgba(244,242,240,${0.86 * a})` : `0 0 0 4000px rgba(8,8,8,${0.74 * a})`;
}
const lineLayer = el('div', ovl, { position: 'absolute', left: '0px', top: '0px', width: '1920px', height: '1080px' });
const END = el('div', ovl, { position: 'absolute', left: '0px', top: '0px', width: '1920px', height: '1080px', display: 'none' });
const SQ = 16;
const squares = [0, 1, 2, 3].map(() => el('div', ovl, { position: 'absolute', width: px(SQ), height: px(SQ), background: ORANGE, display: 'none' }));
const chip = el('div', ovl, {
  position: 'absolute', display: 'none', background: ORANGE, color: '#141414', fontSize: '26px', lineHeight: '1',
  padding: '7px 12px 7px', borderRadius: '4px', whiteSpace: 'pre',
}, null, 'mono');
const label = el('div', ovl, {
  position: 'absolute', left: '88px', bottom: '53px', display: 'none', fontSize: '28px', lineHeight: '1', padding: '8px 13px 7px',
  borderRadius: '6px', whiteSpace: 'pre',
}, null, 'mono');
const tag = el('div', ovl, {
  position: 'absolute', right: '100px', top: '58px', display: 'none', fontSize: '32px', lineHeight: '1', padding: '9px 15px 8px',
  borderRadius: '6px', whiteSpace: 'pre', color: '#141414',
}, null, 'mono');

function drawSquares(r, alpha = 1, size = SQ) {
  if (!r || alpha <= 0) { squares.forEach((s) => (s.style.display = 'none')); return; }
  const pts = [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]];
  squares.forEach((s, i) => {
    Object.assign(s.style, { display: 'block', width: px(size), height: px(size), left: px(pts[i][0] - size / 2), top: px(pts[i][1] - size / 2), opacity: alpha });
  });
}
function placeChip(r, pos) {
  const w = chip.offsetWidth, h = chip.offsetHeight, g = 12, s = SQ / 2;
  let x = r.x - s, y = r.y - s - h - g;
  if (pos === 'bl') y = r.y + r.h + s + g;
  if (pos === 'br') { x = r.x + r.w + s - w; y = r.y + r.h + s + g; }
  if (pos === 'tr') x = r.x + r.w + s - w;
  chip.style.left = px(x); chip.style.top = px(y);
}
// Bracket keys: {t, rect(t) -> screen rect, cut, dur, chip, chipAt, chipPos, alpha(t)}.
function runBrackets(keys, t) {
  let i = -1;
  for (let j = 0; j < keys.length; j++) if (keys[j].t <= t) i = j;
  if (i < 0 || keys[i].off) { drawSquares(null); chip.style.display = 'none'; return null; }
  const k = keys[i];
  let r = k.rect(t);
  const prev = keys[i - 1];
  if (prev && !prev.off && !k.cut) {
    const e = easeInOutCubic(seg(t, k.t, k.t + (k.dur ?? 0.25)));
    if (e < 1) r = lerpRect(prev.rect(t), r, e);
  }
  drawSquares(r, k.alpha ? k.alpha(t) : 1);
  const ca = k.chipAt ?? k.t + 0.05;
  if (k.chip && t >= ca) {
    const s = k.chip.slice(0, Math.min(k.chip.length, Math.floor((t - ca) * 80) + 1));
    chip.style.display = 'block';
    if (chip.textContent !== s) chip.textContent = s;
    placeChip(r, k.chipPos || 'tl');
  } else chip.style.display = 'none';
  return r;
}
function showLabel(text, t, t0, dark) {
  if (t < t0) return;
  label.style.display = 'block';
  const s = text.slice(0, Math.min(text.length, Math.floor((t - t0) * 45) + 1));
  if (label.textContent !== s) label.textContent = s;
  label.style.background = dark ? '#000' : '#f6f6f3';
  label.style.color = dark ? '#fff' : '#141414';
  label.style.boxShadow = dark ? '0 0 0 1px rgba(255,255,255,0.10)' : '0 0 0 1px rgba(0,0,0,0.08)';
}
function showTag(text, orange) {
  tag.style.display = 'block';
  if (tag.textContent !== text) tag.textContent = text;
  tag.style.background = orange ? ORANGE : '#ebeae4';
}

// =================== scene content ===================
// Scenes 1-2: brief and promise (light)
const g1 = grp();
const BRIEF = 'Core Finals · PPS pointers and recursion';
const comp1 = makeComposer(g1, {});
const g2 = grp();
const line2 = makeLine(g2, 'Now your squad is live.', { size: 82 });
let FX115 = 0, LIVE = { x: 0, y: 0 };
const R0 = { x: 620, y: 372, w: 1208, h: 268 };

// Scenes 3-4: overview, exams counted down (dark)
const g3 = grp();
const tilt3 = el('div', g3, { position: 'absolute', left: '0px', top: '0px', width: '1440px', height: '900px', transformOrigin: '50% 50%' });
const s3 = makeScreen(tilt3, 'screens/overview.png');
const t3frame = T(tilt3, [0, 0, 1440, 900]);
const t3list = T(tilt3, [950, 351, 458, 479]);
const t3badge = [[1358, 686, 25, 20], [1358, 613, 25, 20], [1358, 540, 25, 20]].map((r) => T(tilt3, r));
const t3row1 = T(tilt3, [975, 441, 408, 73]);
const t3row2 = T(tilt3, [975, 514, 408, 73]);
const line4 = makeLine(lineLayer, 'Your exams, counted down.', { size: 84, color: INK_D });

// Scene 5: syllabus (light canvas, the screen fills the frame)
const g5 = grp();
const s5 = makeScreen(g5, 'screens/syllabus.png');
const t5head = T(g5, [306, 178, 692, 63]);
const line5 = makeLine(lineLayer, 'Your syllabus, unit by unit.', { size: 84 });

// Scenes 6-7: SGPA predictor, then every theme
const g6 = grp();
const s6 = makeScreen(g6, 'screens/sgpa_imperial.png');
const themeImgs = {};
for (const [k, src] of Object.entries({ imperial: 'screens/sgpa_imperial.png', cyber: 'screens/sgpa_cyber.png', cricket: 'screens/sgpa_cricket.png', zen: 'screens/sgpa_zen.png' })) {
  themeImgs[k] = el('img', s6.box, { display: 'none' });
  themeImgs[k].src = src;
}
s6.box.appendChild(s6.dim);
const t6in = [675, 784, 892, 1001].map((x) => T(g6, [x, 259, 100, 30]));
const t6row = T(g6, [305, 223, 1078, 83]);
const t7card = T(g6, [288, 96, 1112, 312]);
const line6 = makeLine(lineLayer, 'Numbers that add up.', { size: 84 });
const line7 = makeLine(lineLayer, 'Every theme.', { size: 100 });

// Scene 8: every screen (dark)
const g8 = grp();
const s8 = makeScreen(g8, 'screens/overview.png');
const t8desk = T(g8, [0, 0, 1440, 900]);
const outline8 = el('div', g8, { position: 'absolute', left: '511px', top: '71px', width: '418px', height: '872px', border: '3px solid rgba(255,255,255,0.30)', borderRadius: '54px', boxSizing: 'border-box', display: 'none' });
const s8p = makeScreen(g8, 'screens/phone.png', 525, 85, 390, 844, 40);
const t8phone = T(g8, [525, 85, 390, 844]);
const t8card = T(g8, [550, 175, 340, 220]);
const line8a = makeLine(lineLayer, 'Every theme.', { size: 100, color: INK_D });
const line8 = makeLine(lineLayer, 'Every screen.', { size: 100, color: INK_D });

// Scene 9: four flash cuts, each whipped in with brackets on one thing
const g9 = grp();
const FLASH = [
  { src: 'screens/library.png', z: 1.7, x: 600, y: 322, r: [425, 15, 335, 40] },
  { src: 'screens/focus.png', z: 1.6, x: 720, y: 340, r: [292, 142, 866, 124] },
  { src: 'screens/seated.png', z: 1.6, x: 690, y: 560, r: [546, 798, 264, 38] },
  { src: 'screens/landing.png', z: 1.5, x: 720, y: 420, r: [598, 390, 358, 66] },
].map((f) => { const s = makeScreen(g9, f.src, 0, 0, 1440, 900, 0); return { ...f, s, tgt: T(s.box, f.r) }; });

// Scenes 10-11: pull up a chair (dark): walk into the library, then sit down
const g10 = grp();
const s10 = makeScreen(g10, 'screens/library.png');
const wipeCanvas = el('canvas', s10.box, { position: 'absolute', left: '0px', top: '0px', width: '1440px', height: '900px', display: 'none' });
wipeCanvas.width = 1440; wipeCanvas.height = 900;
const s10b = el('img', s10.box, { position: 'absolute', left: '0px', top: '0px', width: '100%', height: '100%', display: 'none' });
s10b.src = 'screens/seated.png';
s10.box.appendChild(s10.dim);
const t10frame = T(g10, [0, 0, 1440, 900]);
const t10t1 = T(g10, [300, 303, 116, 42]);
const t10head = T(g10, [425, 15, 335, 40]);
const t11timer = T(g10, [546, 798, 264, 38]);
const line10 = makeLine(lineLayer, 'Pull up a chair.', { size: 190, color: INK_D, track: -0.035, mask: true });

// Scene 12: landing, a library you can walk into (light)
const g12 = grp();
const scr12 = makeScreen(g12, 'screens/landing.png');
const t12hall = T(g12, [60, 470, 1320, 230]);
const t12head = T(g12, [598, 390, 358, 66]);
const line12 = makeLine(lineLayer, 'A library you can walk into.', { size: 84 });

// Scene 12b: One library. and the command (black)
const g12b = grp();
const COMMAND = 'npm install && npm run dev';
const comp12 = makeComposer(g12b, { w: 1130, h: 96, font: 34, dark: true });
comp12.pill.style.top = px(36 - 48);
const line12b = makeLine(g12b, 'One library.', { size: 172, color: INK_D, track: -0.03, mask: true });

// Scene 13: montage. Each screen opens a small copy of the next one, and the camera dives into it.
const g13 = grp();
const MON = ['overview', 'syllabus', 'sgpa_imperial', 'focus', 'library', 'seated'];
const INSET = [[540, 300], [610, 380], [700, 330], [560, 390], [650, 300]];
const MS = 0.2;
const MF = { z: 1.4, x: 720, y: 450 };
// Speed 1.6x average at both ends and 0.4x in the middle: eases out after each cut, then dives.
const diveEase = (u) => u + 0.6 * Math.sin(2 * Math.PI * u) / (2 * Math.PI);
const mon = MON.map((n, i) => {
  const s = makeScreen(g13, `screens/${n}.png`, 0, 0, 1440, 900, 14);
  const frame = T(s.box, [0, 0, 1440, 900]);
  let inset = null, itgt = null;
  if (i < MON.length - 1) {
    inset = el('div', s.box, { position: 'absolute', left: px(INSET[i][0]), top: px(INSET[i][1]), width: px(1440 * MS), height: px(900 * MS), overflow: 'hidden', borderRadius: '3px', boxShadow: '0 6px 18px rgba(0,0,0,0.35)' });
    const im = el('img', inset, { position: 'absolute', left: '0px', top: '0px', width: '100%', height: '100%' });
    im.src = `screens/${MON[i + 1]}.png`;
    itgt = T(s.box, [INSET[i][0], INSET[i][1], 1440 * MS, 900 * MS]);
  }
  s.box.appendChild(s.dim);
  return { s, frame, inset, itgt };
});

// End card: the dot drops into StudySquad's hexagon mark, the wordmark wipes out of it.
const MARK = 182;
const lock = el('div', END, { position: 'absolute', left: '0px', top: '0px' });
const markWrap = el('div', lock, { position: 'absolute', left: '0px', top: '325px', width: px(MARK), height: px(MARK) });
const MARK_PATHS = ['M14 2.5L24.5 8.5V19.5L14 25.5L3.5 19.5V8.5L14 2.5Z', 'M9.5 11.5C9.5 10.1 10.6 9 12 9H16C17.4 9 18.5 10.1 18.5 11.5C18.5 12.9 17.4 13.7 14 14C10.6 14.3 9.5 15.1 9.5 16.5C9.5 17.9 10.6 19 12 19H16C17.4 19 18.5 17.9 18.5 16.5'];
markWrap.innerHTML = `
<svg class="dotted" width="${MARK}" height="${MARK}" viewBox="0 0 28 28" fill="none" style="position:absolute;left:0;top:0">
  ${MARK_PATHS.map((d) => `<path d="${d}" stroke="#9e9b96" stroke-width="0.42" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.01 0.72"/>`).join('')}
</svg>
<svg class="solid" width="${MARK}" height="${MARK}" viewBox="0 0 28 28" fill="none" style="position:absolute;left:0;top:0">
  ${MARK_PATHS.map((d) => `<path d="${d}" stroke="${INK}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
</svg>`;
const dotted = markWrap.querySelector('.dotted');
const solid = markWrap.querySelector('.solid');
const ring = el('div', END, { position: 'absolute', width: '58px', height: '58px', borderRadius: '50%', border: '2px dotted #b3b0ab', boxSizing: 'border-box' });
const dot = el('div', END, { position: 'absolute', background: ORANGE });
const wordWrap = el('div', lock, { position: 'absolute', overflow: 'hidden', whiteSpace: 'pre', top: '0px' });
const word = el('div', wordWrap, { fontFamily: 'Inter', fontWeight: 600, fontSize: '136px', letterSpacing: '-0.035em', lineHeight: '1.12', whiteSpace: 'pre' });
word.innerHTML = `<span class="wn">StudySquad</span> <span class="wv">v0.1.0</span>`;
const wn = word.querySelector('.wn'), wv = word.querySelector('.wv');
const tagline = makeLine(END, 'Quietly brilliant.', { size: 86 });
const cmdRow = el('div', END, { position: 'absolute', display: 'flex', alignItems: 'center', gap: '24px', whiteSpace: 'pre' });
const cmdPill = el('div', cmdRow, { background: '#111', color: '#f4f2f0', borderRadius: '999px', padding: '18px 30px 18px', fontSize: '36px', lineHeight: '1', display: 'flex', alignItems: 'center', gap: '10px' }, null, 'mono');
cmdPill.textContent = COMMAND;
const cmdCaret = el('span', cmdPill, { display: 'inline-block', width: '16px', height: '36px', background: ORANGE });
el('div', cmdRow, { fontFamily: 'Inter', fontWeight: 500, fontSize: '34px', color: '#3a3835', letterSpacing: '-0.01em' }, 'github.com/sathiyalabs/studysquad');
const LOCK = { w: 0, l0: 0, l1: 0 };

// ---------- layout once fonts are in (everything measured while shown) ----------
let LAID = false;
function layout() {
  groups.forEach((g) => (g.style.display = 'block'));
  END.style.display = 'block';
  line2.box.style.left = px(-line2.box.offsetWidth / 2);
  line2.box.style.top = px(-line2.box.offsetHeight / 2);
  const lv = line2.spans[4];
  LIVE = { x: lv.offsetLeft + lv.offsetWidth / 2 - line2.box.offsetWidth / 2, y: 0 };
  setComposerText(comp1, typeAt(BRIEF, 1.15, 0, 27, 7));
  const tl = -comp1.w / 2 + comp1.h * 0.44;
  FX115 = Math.max(tl - (110 - 960) / 2.4, tl + comp1.txt.offsetWidth + 3 - (1320 - 960) / 2.4);
  placeLine(line4, 960, 350);
  placeLine(line5, 960, 452);
  placeLine(line6, 960, 610);
  placeLine(line7, 960, 172);
  placeLine(line8a, 960, 163);
  placeLine(line8, 960, 163);
  placeLine(line10, 960, 540);
  placeLine(line12, 960, 168);
  line12b.box.style.left = px(-line12b.box.offsetWidth / 2);
  line12b.box.style.top = px(-250 - line12b.box.offsetHeight / 2);
  // end card lockup: starts centred on the mark, ends centred as a whole
  const ww = word.offsetWidth, wh = word.offsetHeight;
  wordWrap.style.left = px(MARK + 28); wordWrap.style.top = px(366);
  wordWrap.style.width = px(ww + 24); wordWrap.style.height = px(wh);
  const side = (MARK * 3.5) / 28;
  LOCK.w = MARK + 28 + ww;
  LOCK.l0 = 960 - MARK / 2;
  LOCK.l1 = 950 - (LOCK.w - side) / 2 - side;
  placeLine(tagline, 960, 660);
  cmdRow.style.left = px(960 - cmdRow.offsetWidth / 2); cmdRow.style.top = px(798 - cmdRow.offsetHeight / 2);
  END.style.display = 'none';
  groups.forEach((g) => (g.style.display = 'none'));
  LAID = true;
}

// =================== the timeline ===================
const lines = [line4, line5, line6, line7, line8a, line8, line10, line12, tagline];
function s01(t, F) { // Scene 1. Brief, 0-2 s
  mode('light'); show(g1);
  setComposerText(comp1, typeAt(BRIEF, t, 0, 27, 7));
  const tl = -comp1.w / 2 + comp1.h * 0.44;
  const caretX = tl + comp1.txt.offsetWidth + 3;
  const z0 = 2.4;
  let c = { z: z0, x: Math.max(tl - (110 - 960) / z0, caretX - (1320 - 960) / z0), y: 0 };
  if (t > 1.15) c = camAt([[1.15, z0, FX115, 0], [1.75, 1.0, 0, 0, easeOutExpo]], t);
  setCam(c, 0, 0, 's1');
  const done = 7 + t * 27 >= BRIEF.length;
  comp1.caret.style.opacity = !done || t < 1.35 || (t >= 1.45 && t < 1.75) ? 1 : 0;
  const f = easeInCubic(seg(t, 1.84, 2.0));
  comp1.pill.style.opacity = 1 - f;
  comp1.pill.style.transform = `translateY(${f * 10}px)`;
  F.br = [{ t: 1.78, rect: () => ({ x: 976, y: 426, w: 0, h: 0 }), cut: true }, { t: 1.7801, rect: () => R0, dur: 0.22 }];
}
function s02(t, F) { // Scene 2. Promise, 2-4 s
  mode('light'); show(g2);
  animWords(line2, t, 2.02, 0.1, { keep: { 4: GREY } });
  const q = easeInCubic(seg(t, 3.45, 3.62));
  for (let i = 0; i < 4; i++) line2.spans[i].style.opacity = (+line2.spans[i].style.opacity) * (1 - q);
  const c = camAt([[3.6, 1, 0, 0], [3.95, 2.0, LIVE.x, LIVE.y, easeInOutCubic], [4.0, 2.02, LIVE.x, LIVE.y, LIN]], t);
  setCam(c, 0, 0, 's2');
  F.br = [{ t: 2.0, rect: () => R0, cut: true }, { t: 2.0001, rect: () => padRect(elRect(line2.spans[4]), 12, 16), dur: 0.42 }];
}
function s0304(t, F) { // Scenes 3-4. Overview, exams counted down, 4-10 s
  mode('dark'); show(g3);
  const flat = easeOutCubic(seg(t, 4.0, 4.6));
  tilt3.style.transform = `perspective(2200px) rotateX(${20 * (1 - flat)}deg) rotateY(${-8 * (1 - flat)}deg)`;
  const c = camAt([
    [4.0, 1.25, 720, 450], [4.6, 1.22, 704, 432, easeOutCubic], [6.15, 2.2, 1000, 470, easeInOutCubic],
    [9.2, 2.3, 1000, 468, LIN], [9.65, 2.3, 1000, 540, easeInOutCubic], [10.0, 2.32, 1000, 542, LIN],
  ], t);
  setCam(c, 720, 450, 's3');
  s3.dim.style.opacity = 0.7 * easeInCubic(seg(t, 9.8, 10.0));
  F.br = [
    { t: 4.0, rect: () => elRect(t3frame), cut: true },
    { t: 4.55, rect: () => elRect(t3list), dur: 0.3 },
    { t: 5.5, rect: () => elRect(t3badge[0], 8), dur: 0.22 },
    { t: 5.8, rect: () => elRect(t3badge[1], 8), dur: 0.2 },
    { t: 6.1, rect: () => elRect(t3badge[2], 8), dur: 0.2 },
    { t: 6.4, rect: () => elRect(t3row1, 4), dur: 0.22, chip: 'counted down', chipAt: 6.45 },
    { t: 9.25, rect: () => elRect(t3row2, 4), dur: 0.35, chip: 'counted down', chipAt: 6.45 },
  ];
  F.spot = easeOutCubic(seg(t, 6.9, 7.05));
  if (t >= 6.99) animWords(line4, t, 7.0, 0.12, { ink: INK_D, tOut: 9.3, outGap: 0.08 });
  F.label = ['Overview / exam planner', 7.28, true];
}
function s05(t, F) { // Scene 5. Syllabus, 10-13 s
  mode('light'); show(g5);
  const c = camAt([[10.0, 1.6, 700, 384], [10.25, 1.75, 650, 356, easeOutCubic], [13.0, 1.8, 646, 356, LIN]], t);
  setCam(c, 720, 450, 's5');
  F.br = [
    { t: 10.0, rect: () => ({ x: 1480, y: 230, w: 70, h: 40 }), cut: true },
    { t: 10.0001, rect: () => elRect(t5head, 8), dur: 0.3, chip: 'unit progress', chipAt: 10.7, chipPos: 'bl' },
  ];
  F.spot = easeOutCubic(seg(t, 10.85, 11.0)); F.spotLight = true;
  if (t >= 10.87) animWords(line5, t, 10.88, 0.11, { tOut: 12.5, outGap: 0.06 });
  F.label = ['Syllabus & Vault / unit tracker', 10.42, false];
}
const THEMES = [[16.5, 'imperial', 'imperial prestige'], [17.0, 'cyber', 'cyber tokyo'], [18.0, 'cricket', 'cricket floodlights'], [18.5, 'zen', 'zen monochrome'], [19.5, 'imperial', 'imperial prestige']];
function s0607(t, F) { // Scenes 6-7. Numbers that add up, every theme, 13-20 s
  mode('light'); show(g6);
  let cur = 'imperial';
  for (const s of THEMES) if (t >= s[0]) cur = s[1];
  Object.entries(themeImgs).forEach(([k, im]) => (im.style.display = t >= 16.5 && k === cur ? 'block' : 'none'));
  s6.img.style.display = t >= 16.5 ? 'none' : 'block';
  const c = camAt([
    [13.0, 1.55, 840 + 260, 350], [13.15, 1.55, 840, 350, easeOutExpo], [16.2, 1.6, 836, 352, LIN],
    [16.62, 1.12, 760, 277, easeInOutCubic], [20.0, 1.13, 760, 278, LIN],
  ], t);
  setCam(c, 720, 450, 's6');
  F.br = [
    { t: 13.25, rect: () => elRect(t6in[0], 6), cut: true },
    { t: 13.45, rect: () => elRect(t6in[1], 6), dur: 0.15 },
    { t: 13.65, rect: () => elRect(t6in[2], 6), dur: 0.15 },
    { t: 13.85, rect: () => elRect(t6in[3], 6), dur: 0.15 },
    { t: 14.0, rect: () => elRect(t6row, 6), dur: 0.2, chip: 'adds up', chipAt: 14.05 },
    ...THEMES.map((s, i) => ({ t: i === 0 ? 16.3 : s[0], rect: () => elRect(t7card, 6), dur: 0.32, chip: s[2], chipAt: i === 0 ? 16.3 : s[0] })),
  ];
  F.spot = t < 16.1 ? easeOutCubic(seg(t, 13.5, 13.6)) : 1 - easeOutCubic(seg(t, 16.1, 16.35));
  if (t >= 13.25 && t < 14.0) F.spotRect = elRect(t6row, 6);
  F.spotLight = true;
  if (t >= 14.44 && t < 16.5) animWords(line6, t, 14.45, 0.12, { tOut: 16.05, outGap: 0.07 });
  if (t >= 16.75) {
    animWords(line7, t, 16.76, 0.1);
    const q = easeInCubic(seg(t, 19.85, 20.0));
    line7.spans[1].style.opacity = (+line7.spans[1].style.opacity) * (1 - q);
    line7.spans[1].style.transform = `translateY(${-24 * q}px) scale(${1 - 0.25 * q})`;
  }
  F.label = ['SGPA Predictor / O-grade targets', 13.05, false];
}
function s08(t, F) { // Scene 8. Every screen, 20-23 s
  mode('dark'); show(g8);
  const phone = t >= 21.0;
  s8.box.style.display = phone ? 'none' : 'block';
  s8p.box.style.display = phone ? 'block' : 'none';
  outline8.style.display = phone ? 'block' : 'none';
  const c = phone
    ? camAt([[21.0, 0.8, 720, 450], [21.55, 0.8, 720, 448, LIN], [21.95, 2.75, 720, 270, easeInOutCubic], [23.0, 2.8, 720, 268, LIN]], t)
    : camAt([[20.0, 1.15, 720, 329], [20.2, 1.0, 720, 328.6, easeOutCubic], [21.0, 1.0, 720, 327, LIN]], t);
  setCam(c, 720, 450, phone ? 's8p' : 's8d');
  F.br = [
    { t: 20.0, rect: () => elRect(t8desk), cut: true, chip: '1440 px', chipAt: 20.1 },
    { t: 21.0, rect: () => elRect(t8phone), dur: 0.3 },
    { t: 21.85, rect: () => elRect(t8card), dur: 0.25, chip: '390 px', chipAt: 21.9, chipPos: 'bl' },
  ];
  const out = easeInCubic(seg(t, 21.55, 21.75));
  if (t < 20.15) {
    animWords(line8a, 99, 0, 0, { ink: INK_D });
    line8a.spans[0].style.opacity = 0;
    const q = easeInCubic(seg(t, 20.0, 20.15));
    line8a.spans[1].style.opacity = 1 - q;
    line8a.spans[1].style.transform = `translateY(${-24 * q}px)`;
  }
  animWords(line8, t, 20.02, 0, { ink: INK_D, s0: 0.25, s1: 0.75 });
  line8.spans[0].style.color = INK_D; line8.spans[0].style.opacity = 1; line8.spans[0].style.transform = 'none';
  if (t < 20.15) line8.spans[1].style.opacity = (+line8.spans[1].style.opacity) * easeOutCubic(seg(t, 20.05, 20.15));
  line8.box.style.opacity = 1 - out;
  line8.box.style.transform = `translateY(${-30 * out}px)`;
  F.label = ['Overview / exam planner', 20.1, true];
}
function s09(t, F) { // Scene 9. Flash cuts, 23-24 s
  mode('dark'); show(g9);
  const i = Math.min(3, Math.floor((t - 23.0) / 0.25));
  const loc = t - (23.0 + 0.25 * i);
  FLASH.forEach((f, k) => (f.s.box.style.display = k === i ? 'block' : 'none'));
  const f = FLASH[i];
  const w = 1 - easeOutCubic(clamp01(loc / 0.08));
  setCam({ z: f.z * (1 + 0.03 * loc), x: f.x + 520 * w, y: f.y }, 720, 450, 's9' + i);
  F.br = [{ t: 23.0 + 0.25 * i + 0.06, rect: () => elRect(f.tgt, 8), cut: true }];
}
// Orange pixel wipe from the library to the seat: blocks flicker at the left edge, then sweep right.
function drawWipe(t) {
  const g = wipeCanvas.getContext('2d');
  const B = 48, cols = 30, rows = 19;
  const flick = Math.floor(t * 30);
  g.drawImage(s10.img, 0, 0, 1440, 900);
  const sweep = t >= 30.03;
  const front = sweep ? easeInOutCubic(seg(t, 30.03, 30.22)) * (cols + 6) - 3 : -99;
  g.fillStyle = ORANGE;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * B, y = r * B;
      if (sweep) {
        const d = front - c + (hash(c, r) * 4 - 2);
        if (d > 2) g.drawImage(s10b, x * 2, y * 2, B * 2, B * 2, x, y, B, B);
        else if (d > -1.5 && hash(r * 7 + flick, c) < 0.8) g.fillRect(x, y, B, B);
      } else if (c < 3) {
        const p = lerp(0.12, 0.5, seg(t, 29.7, 30.03)) * (1 - c / 3.5);
        if (hash(c * 13 + flick, r * 3 + 1) < p) g.fillRect(x, y, B, B);
      }
    }
  }
}
function s1011(t, F) { // Scenes 10-11. Pull up a chair, 24-33 s
  mode('dark');
  if (t < 25.5) {
    show(null);
    setCam({ z: 1, x: 0, y: 0 }, 0, 0, 's10a');
    animWords(line10, t, 23.99, 0.045, { ink: INK_D, s0: 0.12, s1: 0.4 });
    const drift = easeInOutCubic(seg(t, 25.0, 25.5));
    line10.box.style.transform = `scale(${1 - 0.04 * drift})`;
    F.br = [{ t: 24.0, rect: () => padRect(lineRect(line10), 40, 22), cut: true }];
    return;
  }
  line10.box.style.transform = '';
  show(g10);
  const rv = easeOutCubic(seg(t, 25.5, 25.78));
  s10.box.style.clipPath = `inset(${(1 - rv) * 38}% 0 ${(1 - rv) * 38}% 0 round 14px)`;
  const c = camAt([
    [25.5, 0.86, 720, 450], [25.8, 0.93, 720, 450, easeOutCubic], [26.3, 0.94, 720, 450, LIN],
    [26.55, 2.4, 420, 340, easeInOutCubic], [27.8, 2.46, 424, 338, LIN],
    [28.1, 2.4, 600, 226, easeInOutCubic], [28.9, 2.44, 602, 226, LIN],
    [29.4, 0.94, 720, 450, easeInOutCubic], [30.62, 0.94, 720, 450, LIN],
    [30.98, 2.5, 740, 720, easeInOutCubic], [33.0, 2.55, 741, 720, LIN],
  ], t);
  setCam(c, 720, 450, 's10');
  if (t >= 29.7 && t < 30.24) { wipeCanvas.style.display = 'block'; s10b.style.display = 'none'; drawWipe(t); }
  else { wipeCanvas.style.display = 'none'; s10b.style.display = t >= 30.24 ? 'block' : 'none'; }
  const band = () => { const r = elRect(t10frame); const k = (1 - rv) * 0.38; return { x: r.x, y: r.y + r.h * k, w: r.w, h: r.h * (1 - 2 * k) }; };
  F.br = [
    { t: 25.5, rect: band, cut: true },
    { t: 26.35, rect: () => elRect(t10t1, 8), dur: 0.22, chip: '4 seats', chipAt: 26.42, chipPos: 'br' },
    { t: 27.85, rect: () => elRect(t10head, 8), dur: 0.25, chip: 'live count', chipAt: 27.98, chipPos: 'br' },
    { t: 29.05, rect: () => elRect(t10frame), dur: 0.35 },
    { t: 30.9, rect: () => elRect(t11timer, 8), dur: 0.25, chip: 'synced timer', chipAt: 31.85, chipPos: 'tr' },
  ];
  const after = t >= 30.12;
  showTag(after ? 'Sit down' : 'Walk in', after);
  F.label = after ? ['Study Table / 4 seats', 30.12, true] : ['The Library / 3D study hall', 25.75, true];
}
function s12(t, F) { // Scene 12. A library you can walk into, 33-36 s
  mode('light'); show(g12);
  const c = camAt([[33.0, 1.02, 720 + 420, 304], [33.2, 1.02, 720, 304, easeOutExpo], [36.0, 1.03, 720, 306, LIN]], t);
  setCam(c, 720, 450, 's12');
  F.br = [
    { t: 33.3, rect: () => elRect(t12hall), cut: true, chip: '3d library', chipAt: 33.32 },
    { t: 34.85, rect: () => elRect(t12head, 8), dur: 0.25, chip: 'headline', chipAt: 34.9 },
  ];
  if (t >= 34.0) animWords(line12, t, 34.02, 0.075);
  F.label = ['Landing / The Library', 33.3, false];
}
function s12b(t, F) { // Scene 12b. One library. and the command, 36-38 s
  mode('dark'); show(g12b);
  setCam({ z: lerp(1.0, 1.06, easeInOutCubic(seg(t, 36.0, 38.0))), x: 0, y: 0 }, 0, 0, 's12b');
  setComposerText(comp12, typeAt(COMMAND, t, 36.05, 30, 1));
  comp12.caret.style.opacity = t < 36.95 || Math.floor((t - 36.95) * 2.4) % 2 === 1 ? 1 : 0;
  animWords(line12b, t, 35.98, 0.08, { ink: INK_D, s0: 0.15, s1: 0.42 });
  comp12.btn.style.background = t >= 37.82 ? ORANGE : '#f2f0ee';
  F.br = [
    { t: 36.0, rect: () => elRect(comp12.pill, 14), cut: true },
    { t: 37.78, rect: () => elRect(comp12.btn, 10), dur: 0.15 },
  ];
}
function s13m(t, F) { // Scene 13. Montage, 38-41.65 s
  mode('light'); show(g13);
  const i = Math.min(5, Math.floor((t - 38.0) / 0.5));
  const b = 38.0 + 0.5 * i;
  mon.forEach((m, k) => (m.s.box.style.display = k === i ? 'block' : 'none'));
  const m = mon[i];
  if (i < 5) {
    const R = INSET[i];
    const tx = R[0] + MF.x * MS, ty = R[1] + MF.y * MS;
    const c = camAt([[b, MF.z, MF.x, MF.y], [b + 0.5, MF.z / MS, tx, ty, diveEase]], t);
    setCam(c, 720, 450, 's13');
    m.inset.style.opacity = easeOutCubic(seg(t, b + 0.08, b + 0.14));
    F.br = [{ t: b, rect: () => elRect(m.frame), cut: true }, { t: b + 0.1, rect: () => elRect(m.itgt), dur: 0.08 }];
  } else {
    const c = camAt([[40.5, MF.z, MF.x, MF.y], [40.8, 1.68, 706, 500, easeOutCubic], [41.2, 1.75, 700, 520, LIN], [41.55, 0.2, 820, 1550, easeInOutCubic], [41.65, 0.17, 820, 1720, LIN]], t);
    setCam(c, 720, 450, 's13');
    m.s.box.style.opacity = 1 - easeInCubic(seg(t, 41.45, 41.6));
    const cluster = { x: 950 - 14, y: 310 - 14, w: 28, h: 28 };
    F.br = [{ t: 40.5, rect: () => elRect(m.frame), cut: true }, { t: 41.48, rect: () => cluster, dur: 0.14 }];
  }
}
function s13e(t, F) { // Scene 13b. The mark builds into the end card, 41.65-47.06 s
  mode('light'); show(null);
  setCam({ z: 1, x: 960, y: 540 }, 960, 540, 's13e');
  END.style.display = 'block';
  // the four squares close in and merge into one, which rounds into the dot
  const SQX = 958, SQY = 310;
  F.br = null;
  if (t < 41.82) {
    const k = easeInOutCubic(seg(t, 41.7, 41.82));
    const half = lerp(14, 0, k);
    drawSquares({ x: SQX - half, y: SQY - half, w: half * 2, h: half * 2 }, 1, lerp(16, 70, k));
  } else drawSquares(null);
  const lx = lerp(LOCK.l0, LOCK.l1, easeInOutCubic(seg(t, 42.7, 43.3)));
  const rise = 170 * (1 - easeOutCubic(seg(t, 41.95, 42.5)));
  lock.style.transform = `translateX(${lx}px)`;
  const markCx = lx + MARK / 2;
  const restY = 325 + (25.5 / 28) * MARK + 28;
  const drop = easeInCubic(seg(t, 42.15, 42.5));
  const dsz = t < 42.15 ? 70 : lerp(70, 61, drop);
  const dx = t < 42.15 ? lerp(SQX, markCx, easeInOutCubic(seg(t, 41.9, 42.15))) : markCx;
  const dy = lerp(SQY, restY, drop) - (t < 42.15 ? 8 * Math.sin(seg(t, 41.9, 42.15) * Math.PI) : 0);
  const sq = seg(t, 42.5, 42.64);
  const squash = t >= 42.5 ? Math.sin(sq * Math.PI) * (1 - sq * 0.3) : 0;
  dot.style.display = t >= 41.82 ? 'block' : 'none';
  Object.assign(dot.style, {
    width: px(dsz), height: px(dsz), left: px(dx - dsz / 2), top: px(dy - dsz / 2),
    borderRadius: t < 41.92 ? px(lerp(0, dsz / 2, seg(t, 41.82, 41.92))) : '50%',
    transform: `scale(${1 + 0.28 * squash}, ${1 - 0.24 * squash})`, transformOrigin: '50% 100%',
  });
  // dotted outline of the mark and of the dot's landing ring, then the mark fills from the top
  const draw = easeInOutCubic(seg(t, 41.9, 42.45));
  const fill = easeOutCubic(seg(t, 42.55, 42.78));
  markWrap.style.display = t >= 41.9 ? 'block' : 'none';
  markWrap.style.transform = `translateY(${rise}px)`;
  dotted.style.clipPath = `inset(0 0 ${(1 - draw) * 100}% 0)`;
  dotted.style.opacity = 1 - fill;
  solid.style.clipPath = `inset(0 0 ${(1 - fill) * 100}% 0)`;
  ring.style.display = t >= 41.9 && t < 42.52 ? 'block' : 'none';
  ring.style.opacity = easeOutCubic(seg(t, 41.95, 42.2));
  ring.style.left = px(markCx - 29); ring.style.top = px(restY - 29 + rise);
  // the wordmark wipes out to the right of the mark, grey to ink, the version in orange
  const wipe = easeOutCubic(seg(t, 42.7, 42.95));
  wordWrap.style.display = t >= 42.7 ? 'block' : 'none';
  wordWrap.style.clipPath = `inset(0 ${(1 - wipe) * 100}% 0 0)`;
  word.style.transform = `translateX(${(1 - wipe) * -40}px)`;
  const ink = easeInOutCubic(seg(t, 42.75, 43.0));
  wn.style.color = mixHex('#9a9792', INK, ink);
  wv.style.color = mixHex('#f4b48a', ORANGE, ink);
  if (t >= 43.55) animWords(tagline, t, 43.55, 0.15, { keep: { 1: ORANGE } });
  const cp = easeOutCubic(seg(t, 44.47, 44.67));
  cmdRow.style.display = t >= 44.47 ? 'flex' : 'none';
  cmdRow.style.opacity = cp;
  cmdRow.style.transform = `translateY(${(1 - cp) * 10}px)`;
  cmdCaret.style.opacity = Math.floor((t - 44.47) * 2.4) % 2 === 0 ? 1 : 0;
}

const SCENES = [
  [0, 2.0, s01], [2.0, 4.0, s02], [4.0, 10.0, s0304], [10.0, 13.0, s05], [13.0, 20.0, s0607], [20.0, 23.0, s08],
  [23.0, 24.0, s09], [24.0, 33.0, s1011], [33.0, 36.0, s12], [36.0, 38.0, s12b], [38.0, 41.65, s13m], [41.65, 99, s13e],
];
function seek(t) {
  if (!LAID) layout();
  t = Math.max(0, Math.min(DUR - 1e-6, t));
  lines.forEach((l) => (l.box.style.display = 'none'));
  line8.box.style.opacity = 1; line8.box.style.transform = '';
  END.style.display = 'none';
  label.style.display = 'none';
  tag.style.display = 'none';
  const F = { br: [], spot: 0, spotLight: false, label: null };
  for (const [a, b, fn] of SCENES) if (t >= a && t < b) { fn(t, F); break; }
  let r = null;
  if (F.br) r = runBrackets(F.br, t); else chip.style.display = 'none';
  drawSpot(F.spotRect || r, F.spot, F.spotLight);
  if (F.label) showLabel(F.label[0], t, F.label[1], F.label[2]);
  if (bgL.style.display !== 'none') drawLightBg();
}

// How far the picture moves in one frame at t, in screen px, so the renderer blends subframes only where it shows.
function motionAt(t) {
  const dt = 1 / 60;
  seek(t); const a = CUR;
  seek(t + dt); const b = CUR;
  seek(t);
  let m = 0;
  if (a.scene === b.scene) {
    for (const [sx, sy] of [[0, 0], [1920, 0], [0, 1080], [1920, 1080], [960, 540]]) {
      const wx = a.x + (sx - 960) / a.z, wy = a.y + (sy - 540) / a.z;
      m = Math.max(m, Math.hypot(960 + (wx - b.x) * b.z - sx, 540 + (wy - b.y) * b.z - sy));
    }
  }
  for (const [p, q] of [[4.0, 4.6], [41.45, 41.66], [41.95, 42.66], [42.7, 43.35]]) if (t >= p && t < q) m = Math.max(m, 30);
  return m;
}

window.seek = seek;
window.motionAt = motionAt;
window.filmReady = (async () => {
  await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})));
  await document.fonts.ready;
  const imgs = [...document.images];
  await Promise.all(imgs.map((im) => (im.complete ? Promise.resolve() : new Promise((r) => { im.onload = r; im.onerror = r; }))));
  await Promise.all(imgs.map((im) => im.decode().catch(() => {})));
  layout();
  seek(0);
  return true;
})();
