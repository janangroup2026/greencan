/* GreenCan Isometric Loop — standalone zero-dependency canvas widget (2026-11-24) */
(function (global) {
  "use strict";
  
// =====================================================================
//  GREENCAN INDUSTRY LOOP — 16:9 (1920x1080), 16.0s @ 120 BPM, 24fps (384 frames).
//  Zero text. Branded Light isometric style for GreenCan (Dalo Green Can Company).
//  4 stations joined by 3 shape morphs on the 8th-note grid, returning seamlessly to Frame 0.
// =====================================================================
const FORMATS = { '16:9': [1920, 1080], '1:1': [1080, 1080] };
const FORMAT = '16:9';
const FPS = 24, [W, H] = FORMATS[FORMAT];

const BPM = typeof BEATS !== 'undefined' ? BEATS.bpm : 120, GRID0 = typeof BEATS !== 'undefined' ? BEATS.offset : 0;
const BEAT = 60 / BPM, E8 = BEAT / 2, E16 = BEAT / 4;
const DURATION = 16.0;
const NFRAMES = Math.round(DURATION * FPS);
const LOOP_T = NFRAMES / FPS;
const SAFE = { '16:9': { top: 60, bottom: 110, right: 60 }, '1:1': { top: 60, bottom: 110, right: 60 } }[FORMAT];
const HAND = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const CX = W / 2;

const onBeat = (t) => +(GRID0 + Math.round((t - GRID0) / E8) * E8).toFixed(4);
const M1 = onBeat(3.5);
const M2 = onBeat(7.0);
const M3 = onBeat(12.5);

const ERA_LIST = [
  [0.0, M1, () => sceneCoilCup()],
  [M1,  M2, () => sceneBodymaker()],
  [M2,  M3, () => sceneInspect()],
  [M3,  DURATION, () => sceneRecycle()],
];
const SHOTS = [
  ['coil',    0, 0.0, M1,       'aluminum coil feeds the cupping press'],
  ['forming', 1, M1,  M2,       'progressive drawing, trimming, and necking'],
  ['inspect', 2, M2,  M3,       'rotary green coating, optical scan, and five Slim/Sleek formats'],
  ['recycle', 3, M3,  DURATION, 'circular recycling loop folds back into fresh coil'],
];
const TIMELINE = {
  width: W, height: H, fps: FPS, bpm: BPM, gridOffset: GRID0, duration: DURATION, frames: NFRAMES, loop: LOOP_T, safe: SAFE, aspect: FORMAT,
  format: 'morph-chain',
  shots: SHOTS.map(([key, era, t0, t1, title], i) => ({ id: i + 1, key, era, t0, t1, title })),
  cuts: [],
  morphs: [M1, M2, M3],
  cues: {
    feed:   onBeat(0.25),
    stamp:  onBeat(1.5),
    eject:  onBeat(2.25),
    ram1:   onBeat(4.0),
    ram2:   onBeat(4.75),
    ram3:   onBeat(5.5),
    coat:   onBeat(7.5),
    fleet:  onBeat(8.25),
    scan0:  onBeat(9.5),
    pass:   onBeat(10.5),
    ring:   onBeat(13.0),
    compact:onBeat(14.5),
    return0:onBeat(15.25),
  },
  acts: [
    { name: '1 Coil & Cup',  role: 'build',   t0: 0.0,  t1: M1 },
    { name: '2 Forming',     role: 'journey', t0: M1,   t1: M2 },
    { name: '3 Coat & Fleet',role: 'peak',    t0: M2,   t1: 9.5 },
    { name: '4 Scan Hold',   role: 'silence', t0: 9.5,  t1: 10.5 },
    { name: '5 Pass Fleet',  role: 'gift',    t0: 10.5, t1: M3 },
    { name: '6 Recycle',     role: 'goodbye', t0: M3,   t1: DURATION },
  ],
  board: [
    { t: 2.35, title: 'coil & cupping press',  sound: 'soft feed pulse, hydraulic stamp hit', next: 'cup morphs into bodymaker' },
    { t: 5.75, title: 'progressive forming',   sound: 'rhythmic die groove, rising pitch',    next: 'silver can morphs to coater' },
    { t: 8.75, title: 'rotary green coating',  sound: 'peak conveyor groove, swirling wrap',  next: 'halts at optical gate' },
    { t: 10.0, title: 'optical scan hold',     sound: 'hard drop to near-silence (1.0s)',     next: 'green pass chime' },
    { t: 11.25,title: 'five-can pass & swoosh',sound: 'loudest hit: chord stab + sub',        next: 'can morphs to recycling loop' },
    { t: 13.75,title: '3-arrow recycling loop',sound: 'warm decay, folding smoothly to start',next: 'loops seamlessly to frame 0' },
  ],
  narration: [],
};


// =====================================================================
//  kit/core.js — seeded RNG, math, easing, palette, geometry, the hand-drawn drawing kit
//  (wobble on the boil, ink, paint, hatch, pencil, stipple, grain), cameras, mono text.
//  Needs from the piece head: FPS, W, H. Render state: ctx, F (frame), B (boil = floor(F/2)).
// =====================================================================

// ---------------------------------------------------------------------
//  seeded RNG
// ---------------------------------------------------------------------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(...xs) {
  let h = 2166136261 >>> 0;
  for (const x of xs) {
    const s = String(x);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= 124; h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function RNG(...xs) {
  const f = mulberry32(hash(...xs));
  return {
    f,
    r: (a, b) => a + (b - a) * f(),
    n: (amt) => (f() * 2 - 1) * amt,
    i: (a, b) => a + Math.floor(f() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(f() * arr.length)],
  };
}

// ---------------------------------------------------------------------
//  math
// ---------------------------------------------------------------------
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
// has absolute time t reached cut time c? (cuts snap to the nearest frame, like shot boundaries)
const past = (t, c) => Math.round(t * FPS + 1e-6) >= Math.round(c * FPS);
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const EZ = {
  o2: (t) => 1 - (1 - clamp(t)) ** 2,
  o3: (t) => 1 - (1 - clamp(t)) ** 3,
  i2: (t) => clamp(t) ** 2,
  i3: (t) => clamp(t) ** 3,
  io: (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; },
  back: (t) => { t = clamp(t) - 1; return 1 + 2.70158 * t * t * t + 1.70158 * t * t; },
};

// ---------------------------------------------------------------------
//  render state
// ---------------------------------------------------------------------
let ctx = null;   // current 2d context
let F = 0;        // absolute frame index
let B = 0;        // boil index — reseeds every 2 frames (Math.floor(t*12))

const C = {
  ink: '#3a2417', cream: '#efe5cf', paper: '#f4ecd9', paperLine: 'rgba(90,130,190,0.32)',
  orange: '#e58a4e', orangeD: '#c3622e', orangeL: '#f4b27c', terra: '#d97757',
  rose: '#d98b8b', roseD: '#b0616a', roseL: '#efb9b0',
  wood: '#d6a466', woodD: '#a8773f', woodL: '#e9c48f',
  sky: '#9cc4d6', skyD: '#6f9fb8', skyL: '#c9e1ea',
  teal: '#3d9f96', tealL: '#86c9be',
  yellow: '#f0c55a', yellowL: '#f7dd92',
  green: '#5f9c5c', greenL: '#a3cf92',
  red: '#d4382c', redL: '#ea7a6c',
  skin: '#ebb68f', skinD: '#c7815d', skinL: '#f7d4b4',
  lav: 'rgba(104,112,214,0.7)', lavS: 'rgba(104,112,214,0.42)',
  navy: '#0c0d1c', navy2: '#15173a', peri: '#c8d0f0', periD: '#7c86c4', periS: 'rgba(150,164,230,0.20)',
  cyan: '#52d6c4', mag: '#e0368f', glow: '#5de37a', white: '#f4f6ff',
};
const RAINBOW = ['#f0d042', '#e050b8', '#46cde0', '#7ad866', '#a47ef0'];
const MONO = 'Consolas, "Cascadia Mono", Menlo, "DejaVu Sans Mono", "Courier New", monospace';   // Windows first, then macOS / Linux

// ---------------------------------------------------------------------
//  geometry
// ---------------------------------------------------------------------
function ellipsePts(cx, cy, rx, ry, rot = 0, n = 64, a0 = 0, a1 = TAU) {
  const P = [], c = Math.cos(rot), s = Math.sin(rot), full = Math.abs(a1 - a0 - TAU) < 1e-6;
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * i / (full ? n : n - 1);
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    P.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return P;
}
function rrectPts(x, y, w, h, r, n = 6) {
  r = Math.min(r, w / 2, h / 2);
  const P = [], cs = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
  for (const [cx, cy, a0] of cs) for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI / 2) * i / n; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return P;
}
function arcPts(cx, cy, r, a0, a1, n = 18, sy = 1) {
  const P = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * sy]); }
  return P;
}
function xform(P, tx, ty, rot = 0, sx = 1, sy = sx) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return P.map(([x, y]) => [tx + x * sx * c - y * sy * s, ty + x * sx * s + y * sy * c]);
}
function bbox(P, pad = 0) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of P) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
}
function resample(P, closed, step) {
  const out = [], n = P.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = P[i], b = P[(i + 1) % n], k = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
  }
  if (!closed) out.push(P[n - 1]);
  return out;
}
function pathLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += dist(P[i - 1], P[i]); return L; }
function subPath(P, frac) {
  let want = pathLen(P) * clamp(frac);
  const out = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const d = dist(P[i - 1], P[i]);
    if (want >= d) { out.push(P[i]); want -= d; }
    else { const k = want / (d || 1); out.push([lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)]); break; }
  }
  return out;
}
function pointAt(P, frac) { const S = subPath(P, frac); return S[S.length - 1]; }

// ---------------------------------------------------------------------
//  drawing kit — boil, sketchy lines, hatching, stipple, pencil, grain
// ---------------------------------------------------------------------
// smooth hand wobble along the normal; reseeded every boil step
function wobble(P, closed, amt, key, step = 7) {
  const Q = resample(P, closed, step), n = Q.length;
  const R = RNG('wob', key, B);
  const f1 = R.r(0.012, 0.03), f2 = R.r(0.05, 0.1), p1 = R.r(0, TAU), p2 = R.r(0, TAU);
  const sx = R.n(amt * 0.5), sy = R.n(amt * 0.5);
  const out = new Array(n); let s = 0;
  for (let i = 0; i < n; i++) {
    const a = Q[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = Q[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const nx = a[1] - b[1], ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1;
    if (i) s += dist(Q[i - 1], Q[i]);
    const o = amt * (0.75 * Math.sin(s * f1 + p1) + 0.35 * Math.sin(s * f2 + p2));
    out[i] = [Q[i][0] + nx / l * o + sx, Q[i][1] + ny / l * o + sy];
  }
  return out;
}
function trace(P, closed) {
  ctx.beginPath();
  const n = P.length; if (n < 2) return;
  if (closed) {
    ctx.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2);
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    ctx.closePath();
  } else {
    ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < n - 1; i++) { const p = P[i], q = P[i + 1]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    ctx.lineTo(P[n - 1][0], P[n - 1][1]);
  }
}
// sketchy stroke. o: closed, color, w, amt, key, alpha, frac (write-on), double
function ink(P, o = {}) {
  const closed = !!o.closed, key = o.key ?? 'ink';
  let Q = o.raw ? P : wobble(P, closed, o.amt ?? 1.8, key);
  let cl = closed;
  if (o.frac != null && o.frac < 1) { if (o.frac <= 0) return Q; Q = subPath(closed ? [...Q, Q[0]] : Q, o.frac); cl = false; }
  ctx.strokeStyle = o.color || C.ink; ctx.lineWidth = o.w ?? 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.globalAlpha = o.alpha ?? 1;
  trace(Q, cl); ctx.stroke();
  if (o.double) {
    let Q2 = wobble(P, closed, (o.amt ?? 1.8) * 1.6 + 0.8, key + '~');
    if (!cl && closed) Q2 = subPath([...Q2, Q2[0]], o.frac ?? 1);
    ctx.lineWidth = (o.w ?? 3) * 0.4; ctx.globalAlpha = (o.alpha ?? 1) * 0.55; trace(Q2, cl); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return Q;
}
// filled shape + textures (clipped) + ink outline
function paint(P, o = {}) {
  const key = o.key || 'paint';
  const Q = o.raw ? P : wobble(P, true, o.amt ?? 1.6, key);
  ctx.save();
  trace(Q, true);
  if (o.fill) { ctx.globalAlpha = o.fillAl ?? 1; ctx.fillStyle = o.fill; ctx.fill(); ctx.globalAlpha = 1; }
  if (o.tex) { ctx.clip(); const bb = bbox(Q, 6); o.tex.forEach((t, i) => texture(bb, { key: key + ':' + i, ...t })); }
  ctx.restore();
  if (o.line !== false) {
    ctx.strokeStyle = o.line || C.ink; ctx.lineWidth = o.w ?? 3; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha = o.lineAl ?? 1; trace(Q, true); ctx.stroke(); ctx.globalAlpha = 1;
  }
  return Q;
}
function texture(bb, t) {
  if (t.k === 'hatch') hatch(bb, t);
  else if (t.k === 'cross') { hatch(bb, t); hatch(bb, { ...t, a: (t.a ?? 0.7) + (t.a2 ?? 1.25), key: t.key + 'x' }); }
  else if (t.k === 'pencil') pencil(bb, t);
  else if (t.k === 'stipple') stipple(bb, t);
  else if (t.k === 'fn') t.fn(bb);
}
// parallel hatching inside current clip. t: a angle, gap, c, w, al, dash [min,max], skip, dens(x,y)
function hatch(bb, t) {
  const a = t.a ?? 0.7, gap = t.gap ?? 7, S = RNG('hs', t.key), R = RNG('hj', t.key, B);
  const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2, rad = Math.hypot(bb.x1 - bb.x0, bb.y1 - bb.y0) / 2 + 4;
  const ca = Math.cos(a), sa = Math.sin(a), dens = t.dens, jit = t.jit ?? 0.9, dash = t.dash;
  ctx.beginPath();
  for (let d = -rad; d <= rad; d += gap) {
    const dd = d + S.n(gap * 0.3);
    let u = -rad + (dash ? S.r(0, dash[1]) : 0);
    while (u < rad) {
      const len = dash ? S.r(dash[0], dash[1]) : rad * 2, u2 = Math.min(rad, u + len);
      const mu = (u + u2) / 2, mx = cx + ca * mu - sa * dd, my = cy + sa * mu + ca * dd, p = S.f();
      if (!dens || p < dens(mx, my)) {
        const e1 = R.n(jit), e2 = R.n(jit);
        ctx.moveTo(cx + ca * u - sa * (dd + e1), cy + sa * u + ca * (dd + e1));
        ctx.lineTo(cx + ca * u2 - sa * (dd + e2), cy + sa * u2 + ca * (dd + e2));
      }
      u = u2 + (dash ? S.r(t.skip?.[0] ?? 3, t.skip?.[1] ?? 12) : 0);
    }
  }
  ctx.strokeStyle = t.c || C.ink; ctx.lineWidth = t.w ?? 1.2; ctx.globalAlpha = t.al ?? 0.5; ctx.lineCap = 'round';
  ctx.stroke(); ctx.globalAlpha = 1;
}
// colored-pencil diagonal strokes
function pencil(bb, t) {
  const S = RNG('ps', t.key), R = RNG('pj', t.key, B);
  const area = (bb.x1 - bb.x0) * (bb.y1 - bb.y0);
  const n = Math.min(t.max ?? 6000, t.n ?? Math.floor(area / (t.per ?? 700)));
  const a = t.a ?? -0.95, L = t.len ?? 14, dens = t.dens;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = S.r(bb.x0, bb.x1), y = S.r(bb.y0, bb.y1), p = S.f(), aa = a + S.n(0.22), l = L * (0.5 + S.f() * 0.7);
    if (dens && p > dens(x, y)) continue;
    const jx = R.n(1.1), jy = R.n(1.1), dx = Math.cos(aa) * l / 2, dy = Math.sin(aa) * l / 2;
    ctx.moveTo(x - dx + jx, y - dy + jy); ctx.lineTo(x + dx + jx, y + dy + jy);
  }
  ctx.strokeStyle = t.c; ctx.lineWidth = t.w ?? 1.4; ctx.globalAlpha = t.al ?? 0.45; ctx.lineCap = 'round';
  ctx.stroke(); ctx.globalAlpha = 1;
}
// square stipple dots
function stipple(bb, t) {
  const S = RNG('ss', t.key), R = RNG('sj', t.key, B);
  const n = t.n ?? 400, sz = t.s ?? 2.2, dens = t.dens, jit = t.jit ?? 0.8;
  ctx.fillStyle = t.c; ctx.globalAlpha = t.al ?? 1; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = S.r(bb.x0, bb.x1), y = S.r(bb.y0, bb.y1), p = S.f(), s = sz * (0.6 + S.f() * 0.8);
    if (dens && p > dens(x, y)) continue;
    ctx.rect(x + R.n(jit), y + R.n(jit), s, s);
  }
  ctx.fill(); ctx.globalAlpha = 1;
}
// screen-space paper grain, reseeded with the boil
function grain(o = {}) {
  ctx.save(); screen();
  const R = RNG('grain', B), n = o.n ?? 2600;
  ctx.fillStyle = o.dark || 'rgba(70,45,25,0.13)'; ctx.beginPath();
  for (let i = 0; i < n; i++) ctx.rect(R.r(0, W), R.r(0, H), 1.7, 1.7);
  ctx.fill();
  ctx.fillStyle = o.light || 'rgba(255,250,236,0.20)'; ctx.beginPath();
  for (let i = 0; i < n; i++) ctx.rect(R.r(0, W), R.r(0, H), 1.9, 1.9);
  ctx.fill();
  // a few paper fibres
  ctx.strokeStyle = 'rgba(80,55,35,0.07)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 0; i < 90; i++) { const x = R.r(0, W), y = R.r(0, H), a = R.r(0, TAU), l = R.r(6, 22); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------
//  construction lines, rulers, sparks, bursts, rainbow contours
// ---------------------------------------------------------------------
function construct(cx, cy, r, o = {}) {
  const R = RNG('con', o.key ?? 'c', B);
  ctx.save();
  ctx.strokeStyle = o.c || C.lav; ctx.lineWidth = o.w ?? 1.4; ctx.globalAlpha = o.al ?? 1; ctx.lineCap = 'round';
  const a0 = (o.a0 ?? R.r(0, TAU)), sw = o.sweep ?? 1.05;
  ctx.beginPath(); ctx.ellipse(cx + R.n(1.2), cy + R.n(1.2), r, r * (o.sq ?? 1), o.rot ?? 0, a0, a0 + TAU * sw); ctx.stroke();
  if (o.cross) { const k = o.cross; ctx.beginPath(); ctx.moveTo(cx - k, cy); ctx.lineTo(cx + k, cy); ctx.moveTo(cx, cy - k); ctx.lineTo(cx, cy + k); ctx.stroke(); }
  if (o.ticks) {
    ctx.beginPath();
    for (let i = 0; i < o.ticks; i++) { const a = i / o.ticks * TAU + (o.rot ?? 0); ctx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6)); ctx.lineTo(cx + Math.cos(a) * (r + 6), cy + Math.sin(a) * (r + 6)); }
    ctx.stroke();
  }
  ctx.restore();
}
function cline(x1, y1, x2, y2, o = {}) {
  const R = RNG('cl', o.key ?? 'l', B);
  ctx.save(); ctx.strokeStyle = o.c || C.lavS; ctx.lineWidth = o.w ?? 1.2; ctx.globalAlpha = o.al ?? 1;
  ctx.beginPath(); ctx.moveTo(x1 + R.n(1), y1 + R.n(1)); ctx.lineTo(x2 + R.n(1), y2 + R.n(1)); ctx.stroke(); ctx.restore();
}
function ruler(x1, y1, x2, y2, o = {}) {
  const R = RNG('rul', o.key ?? 'r', B);
  const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux;
  const frac = clamp(o.frac ?? 1), step = o.step ?? 16, tk = o.tick ?? 7, side = o.side ?? 1;
  ctx.save(); ctx.strokeStyle = o.c || C.periD; ctx.lineWidth = o.w ?? 1.5; ctx.globalAlpha = o.al ?? 1; ctx.lineCap = 'round';
  const jx = R.n(0.8), jy = R.n(0.8);
  ctx.beginPath(); ctx.moveTo(x1 + jx, y1 + jy); ctx.lineTo(x1 + ux * L * frac + jx, y1 + uy * L * frac + jy);
  const n = Math.floor(L * frac / step);
  for (let i = 0; i <= n; i++) {
    const k = i % 5 === 0 ? tk * 1.9 : tk, px = x1 + ux * i * step + jx, py = y1 + uy * i * step + jy;
    ctx.moveTo(px, py); ctx.lineTo(px + nx * k * side, py + ny * k * side);
  }
  ctx.moveTo(x1 - nx * tk * 1.6, y1 - ny * tk * 1.6); ctx.lineTo(x1 + nx * tk * 2.2, y1 + ny * tk * 2.2);
  if (frac >= 1) { ctx.moveTo(x2 - nx * tk * 1.6, y2 - ny * tk * 1.6); ctx.lineTo(x2 + nx * tk * 2.2, y2 + ny * tk * 2.2); }
  ctx.stroke(); ctx.restore();
}
// glowing radial spark (dark world)
function sparkBurst(cx, cy, r, o = {}) {
  if (r <= 0.5) return;
  const R = RNG('spk', o.key ?? 's', B), n = o.n ?? 18, rays = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + R.n(0.14); rays.push([a, r * R.r(0.28, 0.5), r * R.r(0.72, 1.15)]); }
  const path = () => { ctx.beginPath(); for (const [a, r0, r1] of rays) { ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); } };
  ctx.save(); ctx.lineCap = 'round';
  path(); ctx.strokeStyle = o.glow || 'rgba(82,214,196,0.22)'; ctx.lineWidth = (o.w ?? 2.4) * 3.4; ctx.stroke();
  path(); ctx.strokeStyle = o.c || '#8ff5e6'; ctx.lineWidth = o.w ?? 2.4; ctx.stroke();
  if (o.core !== false) {
    const cr = Math.max(2.5, r * (o.coreR ?? 0.15));
    ctx.beginPath(); ctx.arc(cx, cy, cr * 2.2, 0, TAU); ctx.fillStyle = 'rgba(190,215,255,0.16)'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, TAU); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.periD; ctx.stroke();
  }
  if (o.specks) { ctx.fillStyle = o.c || '#8ff5e6'; for (let i = 0; i < o.specks; i++) { const a = R.r(0, TAU), d = r * R.r(0.2, 1.4); ctx.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2, 2); } }
  ctx.restore();
}
// radial tick burst (warm world impact)
function burst(cx, cy, r0, r1, o = {}) {
  const R = RNG('bur', o.key ?? 'b', B), n = o.n ?? 12;
  ctx.save(); ctx.strokeStyle = o.c || C.ink; ctx.lineWidth = o.w ?? 3; ctx.lineCap = 'round'; ctx.globalAlpha = o.al ?? 1; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + R.n(0.15) + (o.rot ?? 0), a1 = r0 * R.r(0.85, 1.1), b1 = r1 * R.r(0.75, 1.15);
    ctx.moveTo(cx + Math.cos(a) * a1, cy + Math.sin(a) * a1); ctx.lineTo(cx + Math.cos(a) * b1, cy + Math.sin(a) * b1);
  }
  ctx.stroke(); ctx.restore();
}
function star4(x, y, s, c) {
  ctx.save(); ctx.fillStyle = c; ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s); ctx.fill(); ctx.restore();
}
// rainbow contour strokes around a moving part
function rainbow(P, o = {}) {
  const bb = bbox(P), cx = o.cx ?? (bb.x0 + bb.x1) / 2, cy = o.cy ?? (bb.y0 + bb.y1) / 2, n = o.n ?? 3;
  for (let i = 0; i < n; i++) {
    const S = RNG('rb', o.key, i, B), sc = 1 + (o.spread ?? 0.07) * (i + 1) + S.n(0.02);
    const Q = P.map(([x, y]) => [cx + (x - cx) * sc + S.n(o.drift ?? 3), cy + (y - cy) * sc + S.n(o.drift ?? 3)]);
    ink(Q, { closed: o.closed ?? true, color: RAINBOW[(i + (o.off ?? 0)) % RAINBOW.length], w: o.w ?? 1.6, amt: o.amt ?? 3.5, key: o.key + 'rb' + i, alpha: o.al ?? 0.85 });
  }
}
// hex cell grid inside current clip
function hexGrid(bb, size, o = {}) {
  const h = size * Math.sqrt(3), R = RNG('hex', o.key ?? 'h', B);
  ctx.save(); ctx.strokeStyle = o.c || C.periS; ctx.lineWidth = o.w ?? 1.2; ctx.globalAlpha = o.al ?? 1; ctx.beginPath();
  let row = 0;
  for (let y = bb.y0 - h; y < bb.y1 + h; y += h * 0.5, row++) {
    for (let x = bb.x0 - size * 3 + (row % 2) * size * 1.5; x < bb.x1 + size * 3; x += size * 3) {
      const jx = R.n(0.6), jy = R.n(0.6);
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * TAU, b = (k + 1) / 6 * TAU;
        if (k === 0) ctx.moveTo(x + Math.cos(a) * size + jx, y + Math.sin(a) * size + jy);
        ctx.lineTo(x + Math.cos(b) * size + jx, y + Math.sin(b) * size + jy);
      }
    }
  }
  ctx.stroke(); ctx.restore();
}

// ---------------------------------------------------------------------
//  iris, camera, text
// ---------------------------------------------------------------------
// ragged hatched rim; dir=+1 strokes reach outward, -1 inward
function irisRim(cx, cy, r, dir, o = {}) {
  const R = RNG('irisR', o.key ?? 'i', B), n = Math.min(1600, Math.floor(r * TAU / 2.0));
  ctx.strokeStyle = o.c || '#0b0c17'; ctx.lineWidth = o.w ?? 1.6; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = R.r(0, TAU), L = R.r(3, 11) + (R.f() < 0.28 ? R.r(10, 34) : 0), sl = R.n(0.4);
    const r0 = r - dir * R.r(2, 6), r1 = r + dir * L, ax = Math.cos(a), ay = Math.sin(a);
    ctx.moveTo(cx + ax * r0, cy + ay * r0); ctx.lineTo(cx + ax * r1 - ay * L * sl, cy + ay * r1 + ax * L * sl);
  }
  ctx.stroke();
}
// iris into a black hole (screen space)
function irisHole(cx, cy, r, o = {}) {
  if (r <= 0.5) return;
  ctx.save(); screen();
  const col = o.c || '#0b0c17';
  const P = wobble(ellipsePts(cx, cy, r, r, 0, 140), true, Math.min(4, 0.6 + r * 0.02), 'ih' + (o.key ?? ''), 9);
  trace(P, true); ctx.fillStyle = col; ctx.fill();
  irisRim(cx, cy, r, +1, { c: col, key: o.key });
  if (o.inner) { ctx.save(); trace(P, true); ctx.clip(); o.inner(r); ctx.restore(); }
  ctx.restore();
}
// world point (cx,cy) lands at screen centre
function camera(cx, cy, zoom = 1, rot = 0, sx = 0, sy = 0) {
  const c = Math.cos(rot) * zoom, s = Math.sin(rot) * zoom;
  ctx.setTransform(c, s, -s, c, W / 2 + sx - (c * cx - s * cy), H / 2 + sy - (s * cx + c * cy));
}
function screen() { ctx.setTransform(1, 0, 0, 1, 0, 0); }
function toScreen(x, y) { const p = ctx.getTransform().transformPoint(new DOMPoint(x, y)); return [p.x, p.y]; }
function fillAll(color) { ctx.save(); screen(); ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore(); }

// monospace text with per-glyph hand jitter
function monoText(str, x, y, size, color, o = {}) {
  ctx.save();
  ctx.font = `${o.weight ?? 700} ${size}px ${MONO}`; ctx.fillStyle = color; ctx.textBaseline = 'alphabetic';
  const cw = ctx.measureText('M').width, R = RNG('txt', o.key ?? str, B), jit = o.jit ?? 0.9;
  const n = Math.min(o.count ?? str.length, str.length);
  ctx.globalAlpha = o.al ?? 1;
  for (let i = 0; i < n; i++) {
    const ch = str[i]; if (ch === ' ') continue;
    ctx.save(); ctx.translate(x + i * cw + R.n(jit), y + R.n(jit)); ctx.rotate(R.n(0.045)); ctx.fillText(ch, 0, 0); ctx.restore();
  }
  ctx.restore();
  return cw;
}
function monoW(size) { ctx.save(); ctx.font = `700 ${size}px ${MONO}`; const w = ctx.measureText('M').width; ctx.restore(); return w; }

// single-stroke hand lettering (x-height 0.5, ascender 1.0, baseline 0)
const GLYPHS = {
  ' ': { w: 0.26, s: [] },
  c: { w: 0.5, s: [arcPts(0.26, -0.25, 0.25, -35 * DEG, -322 * DEG, 22)] },
  o: { w: 0.52, s: [arcPts(0.26, -0.25, 0.25, -95 * DEG, -460 * DEG, 30)] },
  a: { w: 0.54, s: [[...arcPts(0.25, -0.25, 0.235, -28 * DEG, -335 * DEG, 24)], [[0.49, -0.5], [0.49, -0.05], [0.55, 0.0]]] },
  d: { w: 0.56, s: [[...arcPts(0.25, -0.25, 0.235, -28 * DEG, -335 * DEG, 24)], [[0.49, -1.0], [0.49, -0.05], [0.56, 0.0]]] },
  l: { w: 0.24, s: [[[0.08, -1.0], [0.08, -0.1], [0.12, -0.01], [0.2, 0.0]]] },
  u: { w: 0.54, s: [[[0.03, -0.5], [0.03, -0.22], ...arcPts(0.255, -0.22, 0.225, 180 * DEG, 0, 14), [0.48, -0.5]], [[0.48, -0.5], [0.48, -0.04], [0.54, 0.0]]] },
  e: { w: 0.52, s: [[[0.03, -0.26], [0.5, -0.26], ...arcPts(0.265, -0.25, 0.245, -4 * DEG, -318 * DEG, 26)]] },
};
function handwrite(str, x, y, size, o = {}) {
  const strokes = []; let pen = 0;
  for (const ch of str) {
    const g = GLYPHS[ch] || GLYPHS[' '];
    for (const s of g.s) strokes.push(s.map(([u, v]) => [x + (pen + u) * size, y + v * size]));
    pen += g.w + 0.1;
  }
  const lens = strokes.map(pathLen), total = lens.reduce((a, b) => a + b, 0);
  let budget = clamp(o.frac ?? 1) * total;
  for (let i = 0; i < strokes.length && budget > 0; i++) {
    const f = Math.min(1, budget / lens[i]); budget -= lens[i];
    if (o.glow) ink(strokes[i], { color: o.glow, w: (o.w ?? size * 0.06) * 3, amt: o.amt ?? 1.0, key: 'hw' + i + str, frac: f });
    ink(strokes[i], { color: o.c, w: o.w ?? size * 0.06, amt: o.amt ?? 1.0, key: 'hw' + i + str, frac: f });
  }
  return pen * size;
}

// =====================================================================
// ---- small props and helpers
function drawPencil(tx, ty, ang, len, k = 1, key = 'pencil') {
  ctx.save(); ctx.translate(tx, ty); ctx.rotate(ang); ctx.scale(k, k);
  paint([[46, -16], [len, -16], [len, 16], [46, 16]], {
    fill: C.yellow, key: key + 'b', w: 3,
    tex: [{ k: 'hatch', a: 0.05, gap: 5, c: '#a8741d', al: 0.55, w: 1.1, dash: [20, 90], dens: (x, y) => (y > 5 ? 1 : 0.08) }, { k: 'pencil', c: '#fff1b8', al: 0.5, a: 0.05, len: 30, per: 120, dens: (x, y) => (y < -4 ? 1 : 0.1) }],
  });
  ink([[50, -5], [len, -5]], { w: 1.6, key: key + 'f1', alpha: 0.7 });
  ink([[50, 6], [len, 6]], { w: 1.6, key: key + 'f2', alpha: 0.7 });
  paint([[1, 0], [46, -15], [46, 15]], { fill: '#efcf9f', key: key + 'c', w: 2.6, tex: [{ k: 'hatch', a: 1.2, gap: 4, al: 0.35, dens: (x, y) => (y > 2 ? 1 : 0.1) }] });
  paint([[0, 0], [15, -5], [15, 5]], { fill: '#3b3438', key: key + 't', w: 2 });
  paint([[len, -17], [len + 26, -17], [len + 26, 17], [len, 17]], { fill: '#bcb7ab', key: key + 'fe', w: 2.6, tex: [{ k: 'hatch', a: Math.PI / 2, gap: 5, al: 0.5 }] });
  paint(rrectPts(len + 24, -16, 34, 32, 10), { fill: '#e58f8c', key: key + 'e', w: 2.6, tex: [{ k: 'pencil', c: C.roseD, al: 0.5, per: 60 }] });
  ctx.restore();
}
// smoothstep of x between a and b (NOT manim's `smooth` rate function — the math style calls that smoothM)
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const mod = (a, n) => ((a % n) + n) % n;
function asterisk(x, y, r0, r1, n, rot, color, w) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i < n; i++) { const a = i / n * TAU + rot; ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); }
  ctx.stroke(); ctx.restore();
}

// ---------------------------------------------------------------------
//  time (set by the renderer): TT = absolute time on the motion step (on 2s unless STYLE.ones);
//  E0 = the current era's start; DEFER = overlay queue (captions drawn after the camera); SPARK_AT = the hero's screen spot
//  ev(t, d) = 0..1 progress of an event at t over d seconds; popS(t) = back-eased pop-in scale
// ---------------------------------------------------------------------
let TT = 0, E0 = 0, DEFER = null, SPARK_AT = null;
const ev = (t, d = 0.25) => clamp((TT - t) / d);
const popS = (t) => (TT < t ? 0 : EZ.back(clamp((TT - t) / 0.25)));

// ---------------------------------------------------------------------
//  springs: closed-form, so any frame can be drawn on its own (deterministic, no state)
//  springEase(t, k, d)       0 -> 1 over time t >= 0 (stiffness k, damping d): accelerates, overshoots a hair, settles
//  springMove(t0, a, b, p)   a value moving from a to b, starting at time t0 (p = a SPRING preset)
//  springTrack(keys, p)      a value with many targets: keys = [[t, value], ...] sorted by t. One spring per change,
//                            added up, so a target change mid-move stays continuous (cursors, widths, positions)
// ---------------------------------------------------------------------
const SPRING = {
  snappy: { k: 320, d: 30 },    // UI: buttons, toggles, leading edges
  smooth: { k: 170, d: 26 },    // cards, containers, the camera
  heavy: { k: 90, d: 19 },      // big type, logos, large objects
  playful: { k: 260, d: 14 },   // mascots, stickers: visible overshoot
};
function springEase(t, k = 170, d = 26) {
  if (t <= 0) return 0;
  const w0 = Math.sqrt(k), z = d / (2 * w0);
  if (z < 1) { const wd = w0 * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t)); }
  return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
}
const springMove = (t0, a, b, p = SPRING.smooth) => a + (b - a) * springEase(TT - t0, p.k, p.d);
function springTrack(keys, p = SPRING.smooth) {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) v += (keys[i][1] - keys[i - 1][1]) * springEase(TT - keys[i][0], p.k, p.d);
  return v;
}

// ---------------------------------------------------------------------
//  layout for several formats (9:16, 1:1, 16:9, 4:5 from one piece): place things by fractions of the frame,
//  size them by UNIT (1 at 1080 on the short side). LX(0.5), LY(0.62), 120 * UNIT. PORTRAIT / WIDE pick layouts.
// ---------------------------------------------------------------------
const LX = (f) => f * W, LY = (f) => f * H, UNIT = Math.min(W, H) / 1080, PORTRAIT = H > W * 1.2, WIDE = W > H * 1.2;

// ---------------------------------------------------------------------
//  the user's own assets (screenshots, logos): files in <piece>/assets/ that tools/build.mjs embeds in the page.
//  asset('logo.png') -> the Image (or null); drawAsset(name, x, y, w, h, { fit: 'contain'|'cover', r, alpha })
//  Real product UI only: never redraw a product screen from imagination when a screenshot exists.
// ---------------------------------------------------------------------
const asset = (name) => (typeof ASSETS !== 'undefined' && ASSETS[name] && ASSETS[name].complete ? ASSETS[name] : null);
function drawAsset(name, x, y, w, h, o = {}) {
  const img = asset(name); if (!img) return false;
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const s = (o.fit === 'cover' ? Math.max : Math.min)(w / iw, h / ih), dw = iw * s, dh = ih * s;
  ctx.save(); ctx.globalAlpha *= o.alpha ?? 1;
  if (o.r || o.fit === 'cover') { ctx.beginPath(); ctx.roundRect(x, y, w, h, o.r || 0); ctx.clip(); }
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore(); return true;
}

// =====================================================================
//  styles/greencan-iso/kit.js — Branded isometric product & industrial line art for GreenCan.
//  Built on kit/core.js: 2:1 dimetric projection, constant screen-pixel hairlines,
//  hidden-line occlusion, lathed aluminum cans with DaloGreen Can logo & curved band,
//  horizontal coils, roller conveyors, and GreenCan's catalog palette.
//  Motion on 1s with closed-form springs.
// =====================================================================

const PAL = {
  paper: '#ffffff',
  face: '#ffffff',
  plinthHi: '#f4f8f6',   // clean mist-white upper deck
  plinthLo: '#d8e3de',   // cool architectural sage-slate lower plinth
  steel: '#e6eeeb',      // anodized steel panels / beds
  steelD: '#cfdcd7',     // shaded conveyor bed / recessed channel
  slate: '#1c3530',      // dark architectural charcoal-forest (catalog building cladding)
  alu: '#eaefed',        // brushed raw aluminum body tint
  aluD: '#cfd8d5',       // cool metallic shadow crescent on cans/coils
  edge: '#5c6966',       // crisp steel-slate hairline
  inner: '#b8c5c0',      // receding creases, rollers, vents, contact rings
  forest: '#01322c',     // GreenCan deep forest green (exact catalog RGB)
  emerald: '#045935',    // GreenCan mid emerald (exact catalog RGB)
  sage: '#436a55',       // GreenCan sage trim (exact catalog RGB)
  lime: '#85c60a',       // GreenCan vibrant lime green (exact catalog RGB)
  limeD: '#659b01',      // GreenCan darker lime (exact catalog RGB)
  accent: '#85c60a',     // single active transformation/sustainability accent
  text: '#01322c',
  textD: '#5c6966',
};
const SANS = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const ISOMONO = 'Consolas, Menlo, "DejaVu Sans Mono", monospace';
const HAIR = 2.2;        // constant screen px at 1920 wide

// ---------------------------------------------------------------------
//  projection: 2:1 dimetric (x right-down, y left-down, z up)
// ---------------------------------------------------------------------
const ZK = 1.2247;
const ISO_VIEW = [0.6124, 0.6124, 0.5];
let ISO = { ox: 960, oy: 540, u: 1 };
function setIso(o) { ISO = { ox: o.ox ?? 960, oy: o.oy ?? 540, u: o.u ?? 1 }; return ISO; }
function iso(x, y, z = 0) { return [ISO.ox + (x - y) * ISO.u, ISO.oy + ((x + y) * 0.5 - z * ZK) * ISO.u]; }
const isoP = (p) => iso(p[0], p[1], p[2]);
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vsc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---- hairlines: constant width in screen pixels under any camera zoom
function zoomNow() { const m = ctx.getTransform(); return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1; }
function hair(color, w = HAIR) { ctx.strokeStyle = color; ctx.lineWidth = w / zoomNow(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
function polyPath(P, closed) {
  ctx.beginPath(); if (!P.length) return;
  ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
  if (closed) ctx.closePath();
}
function line3(P3, color = PAL.edge, w = HAIR) { polyPath(P3.map(isoP), false); hair(color, w); ctx.stroke(); }
function hull2(P) {
  const S = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of S) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = S.length - 1; i >= 0; i--) { const p = S[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// ---------------------------------------------------------------------
//  solids: rounded slabs, boxes, panels, cylinders, plates, grids
// ---------------------------------------------------------------------
function isoSlab(o, a, b, n, w, d, h, opt = {}) {
  const r = Math.max(0, Math.min(opt.r ?? 0, w / 2, d / 2));
  const R2 = r > 0.01 ? rrectPts(0, 0, w, d, r, opt.seg ?? 6) : [[0, 0], [w, 0], [w, d], [0, d]];
  const at = (u, v, s = 0) => [o[0] + a[0] * u + b[0] * v + n[0] * h * s, o[1] + a[1] * u + b[1] * v + n[1] * h * s, o[2] + a[2] * u + b[2] * v + n[2] * h * s];
  const front = vdot(n, ISO_VIEW) >= 0 ? 1 : 0;
  const S0 = R2.map(([u, v]) => isoP(at(u, v, 0))), S1 = h > 0 ? R2.map(([u, v]) => isoP(at(u, v, 1))) : S0;
  ctx.save();
  polyPath(hull2(S0.concat(S1)), true);
  ctx.fillStyle = opt.fill ?? PAL.face; ctx.fill();
  hair(opt.edge ?? PAL.edge, opt.w ?? HAIR); ctx.stroke();
  polyPath(front ? S1 : S0, true);
  if (opt.capFill) { ctx.fillStyle = opt.capFill; ctx.fill(); }
  hair(opt.capEdge ?? opt.edge ?? PAL.edge, opt.w ?? HAIR); ctx.stroke();
  if (opt.crease !== false && h > 0) {
    const k = r * 0.2929, mids = [[w - k, k], [w - k, d - k], [k, d - k], [k, k]];
    let best = mids[0], bd = -1e9;
    for (const m of mids) { const q = vdot(at(m[0], m[1], front), ISO_VIEW); if (q > bd) { bd = q; best = m; } }
    polyPath([isoP(at(best[0], best[1], front)), isoP(at(best[0], best[1], 1 - front))], false);
    hair(opt.creaseC ?? (r > 2 ? PAL.inner : (opt.edge ?? PAL.edge)), opt.w ?? HAIR); ctx.stroke();
  }
  ctx.restore();
  return { front, at, w, d, h };
}
function isoBox(x, y, z, w, d, h, o = {}) { return isoSlab([x, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1], w, d, h, o); }
function isoPanelY(x, y, z, w, ht, t, o = {}) { return isoSlab([x, y, z], [1, 0, 0], [0, 0, 1], [0, 1, 0], w, ht, t, o); }
function isoPanelX(x, y, z, d, ht, t, o = {}) { return isoSlab([x, y, z], [0, 1, 0], [0, 0, 1], [1, 0, 0], d, ht, t, o); }
function isoCyl(x, y, z, r, h, o = {}) { return isoSlab([x - r, y - r, z], [1, 0, 0], [0, 1, 0], [0, 0, 1], 2 * r, 2 * r, h, { seg: 10, ...o, r, crease: false }); }
function isoPlates(x, y, z, w, d, layers, o = {}) {
  let zz = z;
  for (const L of layers) {
    const i = L.inset ?? 0; zz += L.gap ?? 0;
    isoBox(x + i, y + i, zz + (L.dz ?? 0), w - 2 * i, d - 2 * i, L.h, { r: L.r ?? o.r ?? 18, fill: L.fill ?? o.fill, capFill: L.capFill ?? o.capFill, edge: L.edge ?? o.edge, creaseC: L.creaseC ?? o.creaseC });
    zz += L.h + (L.dz ?? 0);
  }
  return zz;
}
function isoGrid(nx, ny, fn) {
  for (let s = 0; s <= nx + ny - 2; s++) for (let i = Math.max(0, s - ny + 1); i <= Math.min(nx - 1, s); i++) fn(i, s - i);
}

// ---------------------------------------------------------------------
//  faces: flat drawings skewed cleanly onto any 3D plane
// ---------------------------------------------------------------------
const faceOf = (o, a, b) => (u, v) => [o[0] + a[0] * u + b[0] * v, o[1] + a[1] * u + b[1] * v, o[2] + a[2] * u + b[2] * v];
const slabFace = (S, flipV = true) => (u, v) => S.at(u, flipV ? S.d - v : v, S.front);
function facePath(fp, P2, closed = true) { polyPath(P2.map(([u, v]) => isoP(fp(u, v))), closed); }
function faceRR(fp, x, y, w, h, r, o = {}) {
  facePath(fp, r > 0.01 ? rrectPts(x, y, w, h, Math.min(r, w / 2, h / 2), o.seg ?? 5) : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true);
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (o.stroke !== false) { hair(o.stroke ?? PAL.inner, o.w ?? HAIR); ctx.stroke(); }
}
function faceEll(fp, u, v, rx, ry, o = {}) {
  facePath(fp, ellipsePts(u, v, rx, ry, 0, o.n ?? 24), true);
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (o.stroke) { hair(o.stroke, o.w ?? HAIR); ctx.stroke(); }
}
function faceSlab(fp, x, y, w, h, t, o = {}) {
  const p0 = fp(0, 0), a = vsub(fp(1, 0), p0), b = vsub(fp(0, 1), p0);
  let nrm = vcross(a, b); const l = Math.hypot(...nrm) || 1; nrm = vsc(nrm, (vdot(nrm, ISO_VIEW) < 0 ? -1 : 1) / l);
  return isoSlab(fp(x, y), a, b, nrm, w, h, t, { r: Math.min(w, h) / 2, seg: 4, ...o });
}
function faceLine(fp, P2, color = PAL.inner, w = HAIR) { facePath(fp, P2, false); hair(color, w); ctx.stroke(); }
const facePts = (fp, P2) => P2.map(([u, v]) => isoP(fp(u, v)));
function accentDot(fp, u, v, r, color = PAL.lime) { faceEll(fp, u, v, r, r, { fill: color }); }
function lamp(fp, u, v, r, lit, litC = PAL.lime) { faceEll(fp, u, v, r, r, { fill: lit ? litC : PAL.face, stroke: lit ? PAL.forest : PAL.edge }); }

// ---------------------------------------------------------------------
//  DaloGreen Can emblem (twin crescent swooshes + DALOGREEN / CAN)
//  Draws in unit local coords centered at (0, 0) with width = w.
// ---------------------------------------------------------------------
function drawDaloMark2D(w, o = {}) {
  const swooshC = o.swoosh ?? PAL.lime, textC = o.text ?? PAL.forest;
  const s = w;
  ctx.save();
  // Upper sweeping crescent swoosh matching official greencan-logo.png:
  // flat horizontal base above ALO..N, sweeping arch peaking above RE, curved outer right shoulder
  ctx.fillStyle = swooshC;
  ctx.beginPath();
  ctx.moveTo(-0.275 * s, -0.095 * s);
  ctx.bezierCurveTo(-0.04 * s, -0.275 * s, 0.37 * s, -0.355 * s, 0.455 * s, -0.205 * s);
  ctx.bezierCurveTo(0.475 * s, -0.165 * s, 0.455 * s, -0.115 * s, 0.435 * s, -0.095 * s);
  ctx.lineTo(0.325 * s, -0.095 * s);
  ctx.bezierCurveTo(0.37 * s, -0.185 * s, 0.345 * s, -0.235 * s, 0.24 * s, -0.235 * s);
  ctx.bezierCurveTo(0.06 * s, -0.235 * s, -0.10 * s, -0.155 * s, -0.125 * s, -0.125 * s);
  ctx.lineTo(-0.095 * s, -0.095 * s);
  ctx.closePath();
  ctx.fill();

  // Lower sweeping crescent swoosh matching official greencan-logo.png:
  // flat horizontal cut under D, wide crescent sweep down-left, flared flat cut left of CAN
  ctx.beginPath();
  ctx.moveTo(-0.465 * s, 0.065 * s);
  ctx.lineTo(-0.375 * s, 0.065 * s);
  ctx.bezierCurveTo(-0.415 * s, 0.165 * s, -0.37 * s, 0.235 * s, -0.23 * s, 0.235 * s);
  ctx.bezierCurveTo(-0.07 * s, 0.235 * s, 0.055 * s, 0.145 * s, 0.095 * s, 0.095 * s);
  ctx.lineTo(0.055 * s, 0.065 * s);
  ctx.lineTo(0.265 * s, 0.065 * s);
  ctx.bezierCurveTo(0.145 * s, 0.215 * s, -0.045 * s, 0.315 * s, -0.255 * s, 0.315 * s);
  ctx.bezierCurveTo(-0.455 * s, 0.315 * s, -0.505 * s, 0.195 * s, -0.465 * s, 0.065 * s);
  ctx.closePath();
  ctx.fill();

  // Bold geometric wordmark: DALOGREEN + tucked CAN below right
  ctx.fillStyle = textC;
  ctx.font = `800 ${Math.max(4, s * 0.152)}px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DALOGREEN', 0, -0.012 * s);

  ctx.font = `800 ${Math.max(3, s * 0.092)}px ${SANS}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText('CAN', 0.47 * s, 0.068 * s);
  ctx.restore();
}

// Skew DaloGreen Can logo onto any 3D isometric face fp(u, v)
function isoDaloLogo(fp, u, v, w, o = {}) {
  const p0 = isoP(fp(u, v)), pu = isoP(fp(u + 1, v)), pv = isoP(fp(u, v + 1));
  ctx.save();
  ctx.transform(pu[0] - p0[0], pu[1] - p0[1], pv[0] - p0[0], pv[1] - p0[1], p0[0], p0[1]);
  drawDaloMark2D(w, o);
  ctx.restore();
}

// ---------------------------------------------------------------------
//  springs & timing helpers (closed-form, deterministic)
// ---------------------------------------------------------------------
function spring(t, t0, o = {}) {
  if (t <= t0) return 0;
  const w0 = Math.sqrt(o.k ?? 170), z = Math.min(0.98, o.damp ?? 0.45), wd = w0 * Math.sqrt(1 - z * z), s = t - t0;
  return 1 - Math.exp(-z * w0 * s) * (Math.cos(wd * s) + (z * w0 / wd) * Math.sin(wd * s));
}
function kick(t, t0, o = {}) {
  if (t <= t0) return 0;
  const w0 = Math.sqrt(o.k ?? 260), z = Math.min(0.98, o.damp ?? 0.3), wd = w0 * Math.sqrt(1 - z * z), s = t - t0;
  return Math.exp(-z * w0 * s) * Math.sin(wd * s);
}
const springTo = (t, t0, a, b, o) => lerp(a, b, spring(t, t0, o));
const blinkOn = (t, period = 1.0, phase = 0) => mod(t + phase, period) < period / 2;

// ---------------------------------------------------------------------
//  GreenCan industrial & packaging geometry primitives
// ---------------------------------------------------------------------

function isoCirclePts(x, y, z, r, a0 = 0, a1 = TAU, n = 28) {
  const c = iso(x, y, z), rx = r * Math.SQRT2 * ISO.u, ry = rx * 0.5;
  const P = [];
  for (let i = 0; i <= n; i++) {
    const ph = lerp(a0, a1, i / n);
    P.push([c[0] + rx * Math.cos(ph), c[1] + ry * Math.sin(ph)]);
  }
  return P;
}

function isoLathePts(x, y, z, profile, seg = 18) {
  const n = profile.length, P = [];
  for (let i = 0; i < n; i++) { const [dz, r] = profile[i], c = iso(x, y, z + dz); P.push([c[0] + r * Math.SQRT2 * ISO.u, c[1]]); }
  const [zt, rt] = profile[n - 1], ct = iso(x, y, z + zt), rxt = rt * Math.SQRT2 * ISO.u, ryt = rxt * 0.5;
  for (let i = 1; i < seg; i++) { const ph = -Math.PI * (i / seg); P.push([ct[0] + rxt * Math.cos(ph), ct[1] + ryt * Math.sin(ph)]); }
  for (let i = n - 1; i >= 0; i--) { const [dz, r] = profile[i], c = iso(x, y, z + dz); P.push([c[0] - r * Math.SQRT2 * ISO.u, c[1]]); }
  const [zb, rb] = profile[0], cb = iso(x, y, z + zb), rxb = rb * Math.SQRT2 * ISO.u, ryb = rxb * 0.5;
  for (let i = 1; i < seg; i++) { const ph = Math.PI * (1 - i / seg); P.push([cb[0] + rxb * Math.cos(ph), cb[1] + ryb * Math.sin(ph)]); }
  return P;
}

// Two-piece aluminum beverage can with optional curved GreenCan wave & DaloGreen Can emblem.
function isoCan(x, y, z, r, h, o = {}) {
  const draw = clamp(o.draw ?? 1), neck = clamp(o.neck ?? 1), coated = clamp(o.coated ?? 0), spin = o.spin ?? 0;
  const rBody = r * lerp(1.24, 1.0, draw), hCur = h * lerp(0.32, 1.0, draw);
  const rBase = rBody * lerp(0.92, 0.84, draw);
  const rNeck = rBody * lerp(1.0, 0.83, neck);
  const hChime = hCur * 0.08, hShoulder = hCur * lerp(0.98, 0.84, neck), hNeckTop = hCur * lerp(0.99, 0.96, neck);
  const prof = [
    [0, rBase],
    [hChime, rBody],
    [hShoulder, rBody],
    ...(neck > 0.04 ? [[hNeckTop, rNeck], [hCur, rNeck * 1.025]] : [[hCur, rBody]]),
  ];
  const sil = isoLathePts(x, y, z, prof, 18);

  if (o.shadowRing) {
    polyPath(isoCirclePts(x, y, z - 1, rBody * 1.18, 0, TAU, 28), true);
    hair(PAL.inner, HAIR * 0.85); ctx.stroke();
  }

  ctx.save();
  polyPath(sil, true);
  ctx.fillStyle = o.fill ?? PAL.alu; ctx.fill();
  ctx.clip();

  // metallic shading bands along the cylinder (right cool shade + left specular gleam)
  const bandPts = (ph0, ph1, z0, z1, rad) => {
    const A = [], B = [], cb = iso(x, y, z + z0), ct = iso(x, y, z + z1), rx = rad * Math.SQRT2 * ISO.u, ry = rx * 0.5;
    for (let i = 0; i <= 8; i++) { const ph = lerp(ph0, ph1, i / 8); A.push([cb[0] + rx * Math.cos(ph), cb[1] + ry * Math.sin(ph)]); }
    for (let i = 8; i >= 0; i--) { const ph = lerp(ph0, ph1, i / 8); B.push([ct[0] + rx * Math.cos(ph), ct[1] + ry * Math.sin(ph)]); }
    return A.concat(B);
  };
  polyPath(bandPts(0.06 * Math.PI, 0.34 * Math.PI, 0, hCur, rBody), true);
  ctx.fillStyle = PAL.aluD; ctx.fill();
  polyPath(bandPts(0.56 * Math.PI, 0.72 * Math.PI, 0, hCur, rBody), true);
  ctx.fillStyle = '#ffffff'; ctx.fill();

  // GreenCan curved forest + lime band (catalog p.12)
  if (coated > 0.01) {
    const rev = coated;
    const zMax = hShoulder * 0.44 * rev;
    const wavePts = (zBase, amp, lift, zLo) => {
      const top = [], bot = [];
      for (let i = 0; i <= 20; i++) {
        const ph = Math.PI * (i / 20);
        const wv = Math.sin(ph - 0.55 + spin) * amp + Math.cos(ph * 0.5 + spin * 0.5) * lift;
        const zz = Math.max(0, Math.min(hShoulder, zBase + wv));
        const cb = iso(x, y, z + zz), rx = rBody * Math.SQRT2 * ISO.u, ry = rx * 0.5;
        top.push([cb[0] + rx * Math.cos(ph), cb[1] + ry * Math.sin(ph)]);
        const cl = iso(x, y, z + zLo);
        bot.push([cl[0] + rx * Math.cos(ph), cl[1] + ry * Math.sin(ph)]);
      }
      return top.concat(bot.reverse());
    };
    polyPath(wavePts(zMax, hCur * 0.13 * rev, hCur * 0.03, 0), true);
    ctx.fillStyle = PAL.lime; ctx.fill();
    polyPath(wavePts(zMax * 0.66, hCur * 0.11 * rev, hCur * 0.02, 0), true);
    ctx.fillStyle = PAL.forest; ctx.fill();
    const crest = [];
    for (let i = 0; i <= 20; i++) {
      const ph = Math.PI * (i / 20);
      const zz = Math.max(0, Math.min(hShoulder, zMax + Math.sin(ph - 0.55 + spin) * hCur * 0.13 * rev + Math.cos(ph * 0.5 + spin * 0.5) * hCur * 0.03));
      const c = iso(x, y, z + zz), rx = rBody * Math.SQRT2 * ISO.u, ry = rx * 0.5;
      crest.push([c[0] + rx * Math.cos(ph), c[1] + ry * Math.sin(ph)]);
    }
    polyPath(crest, false); hair(PAL.edge, HAIR * 0.7); ctx.stroke();

    // DaloGreen Can emblem centered cleanly on the front face of the coated can (catalog p.12)
    if (o.logo !== false && coated > 0.55 && rBody * ISO.u >= 24) {
      const phMid = 0.5 * Math.PI + Math.sin(spin * 0.6) * 0.16;
      const rx = rBody * Math.SQRT2 * ISO.u, ry = rx * 0.5;
      const zLogo = z + hShoulder * 0.67;
      const cLogo = iso(x, y, zLogo);
      const lx = cLogo[0] + rx * Math.cos(phMid);
      const ly = cLogo[1] + ry * Math.sin(phMid);
      const foreshorten = Math.max(0.45, Math.sin(phMid));
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(foreshorten, 1);
      ctx.globalAlpha = clamp((coated - 0.55) / 0.45);
      drawDaloMark2D(rx * 1.36, { swoosh: PAL.lime, text: PAL.forest });
      ctx.restore();
    }
  }

  // subtle shoulder & chime contour lines across the front arc
  polyPath(isoCirclePts(x, y, z + hChime, rBody, 0.03 * Math.PI, 0.97 * Math.PI, 18), false);
  hair(coated > 0.5 ? 'rgba(255,255,255,0.24)' : PAL.inner, HAIR * 0.8); ctx.stroke();
  if (neck > 0.08) {
    polyPath(isoCirclePts(x, y, z + hShoulder, rBody, 0.03 * Math.PI, 0.97 * Math.PI, 18), false);
    hair(PAL.edge, HAIR * 0.8); ctx.stroke();
    polyPath(isoCirclePts(x, y, z + hNeckTop, rNeck, 0.03 * Math.PI, 0.97 * Math.PI, 18), false);
    hair(PAL.inner, HAIR * 0.8); ctx.stroke();
  }
  ctx.restore();

  polyPath(sil, true); hair(PAL.edge); ctx.stroke();

  const rTop = neck > 0.04 ? rNeck * 1.025 : rBody;
  if (o.openTop) {
    polyPath(isoCirclePts(x, y, z + hCur, rTop * 0.86, 0, TAU, 24), true);
    ctx.fillStyle = PAL.aluD; ctx.fill(); hair(PAL.edge, HAIR * 0.85); ctx.stroke();
    polyPath(isoCirclePts(x, y, z + hCur, rTop, 0, TAU, 24), true);
    hair(PAL.edge); ctx.stroke();
  } else {
    polyPath(isoCirclePts(x, y, z + hCur, rTop, 0, TAU, 24), true);
    ctx.fillStyle = PAL.face; ctx.fill(); hair(PAL.edge); ctx.stroke();
    polyPath(isoCirclePts(x, y, z + hCur - 1, rTop * 0.82, 0, TAU, 22), true);
    ctx.fillStyle = PAL.alu; ctx.fill(); hair(PAL.inner, HAIR * 0.85); ctx.stroke();
    const dir = [Math.cos(spin + 0.5), Math.sin(spin + 0.5), 0], side = [-dir[1], dir[0], 0];
    const fp = faceOf([x, y, z + hCur], dir, side);
    faceRR(fp, -rTop * 0.2, -rTop * 0.16, rTop * 0.68, rTop * 0.32, rTop * 0.15, { fill: PAL.face, stroke: PAL.edge, w: HAIR * 0.75 });
    faceEll(fp, 0, 0, rTop * 0.1, rTop * 0.1, { fill: PAL.edge });
  }

  if ((o.ringGlow ?? 0) > 0.02) {
    const gz = z + hCur * (0.18 + 0.68 * clamp(o.scanPos ?? 0.5));
    const rr = (gz > z + hShoulder ? lerp(rBody, rNeck, (gz - (z + hShoulder)) / Math.max(1, hCur - hShoulder)) : rBody) * 1.035;
    polyPath(isoCirclePts(x, y, gz, rr, 0.02 * Math.PI, 0.98 * Math.PI, 20), false);
    hair(PAL.lime, HAIR * 1.35 * clamp(o.ringGlow, 0, 1)); ctx.stroke();
  }
  return { top: z + hCur, rBody, rTop };
}

function isoHorizCyl(cx, cy, cz, axis, r, len, o = {}) {
  const ax = axis === 'x' ? [1, 0, 0] : [0, 1, 0];
  const uV = axis === 'x' ? [0, 1, 0] : [1, 0, 0], vV = [0, 0, 1];
  const cap = (s) => {
    const c = vadd([cx, cy, cz], vsc(ax, (s - 0.5) * len)), P = [];
    for (let i = 0; i < (o.seg ?? 28); i++) {
      const a = (i / (o.seg ?? 28)) * TAU;
      P.push(isoP(vadd(c, vadd(vsc(uV, Math.cos(a) * r), vsc(vV, Math.sin(a) * r)))));
    }
    return P;
  };
  const C0 = cap(0), C1 = cap(1), front = vdot(ax, ISO_VIEW) >= 0 ? C1 : C0;
  ctx.save();
  polyPath(hull2(C0.concat(C1)), true);
  ctx.fillStyle = o.fill ?? PAL.alu; ctx.fill();
  hair(o.edge ?? PAL.edge, o.w ?? HAIR); ctx.stroke();
  polyPath(front, true);
  ctx.fillStyle = o.capFill ?? PAL.face; ctx.fill();
  hair(o.edge ?? PAL.edge, o.w ?? HAIR); ctx.stroke();
  ctx.restore();
  return { front, ax, uV, vV, cFront: vadd([cx, cy, cz], vsc(ax, (vdot(ax, ISO_VIEW) >= 0 ? 0.5 : -0.5) * len)) };
}

function isoCoil(cx, cy, cz, axis, rOut, rIn, len, o = {}) {
  const res = isoHorizCyl(cx, cy, cz, axis, rOut, len, { fill: PAL.aluD, capFill: PAL.alu });
  const fp = faceOf(res.cFront, res.uV, res.vV);
  const rings = o.rings ?? 4;
  for (let i = 1; i <= rings; i++) {
    const rr = lerp(rIn, rOut, i / (rings + 1));
    faceEll(fp, 0, 0, rr, rr, { stroke: i % 2 ? PAL.inner : PAL.edge, w: HAIR * 0.75 });
  }
  faceEll(fp, 0, 0, rIn, rIn, { fill: PAL.slate, stroke: PAL.edge, w: HAIR });
  faceEll(fp, 0, 0, rIn * 0.65, rIn * 0.65, { fill: PAL.paper, stroke: PAL.edge, w: HAIR * 0.75 });
  return res;
}

function isoConveyor(x, y, z, len, w, h, phase = 0, o = {}) {
  const axis = o.axis ?? 'x', railT = 10, legH = o.legH ?? 0;
  const railC = o.railFill ?? PAL.steel, beltC = o.beltFill ?? PAL.steelD;
  if (legH > 0) {
    const lx0 = axis === 'x' ? x + 28 : x + 8, ly0 = axis === 'x' ? y + 8 : y + 28;
    const lx1 = axis === 'x' ? x + len - 44 : x + w - 24, ly1 = axis === 'x' ? y + w - 24 : y + len - 44;
    isoBox(lx0, ly0, z - legH, 16, 16, legH, { r: 4, fill: railC });
    if (axis === 'x') isoBox(lx0, y + w - 24, z - legH, 16, 16, legH, { r: 4, fill: railC });
    else isoBox(x + w - 24, ly0, z - legH, 16, 16, legH, { r: 4, fill: railC });
    isoBox(lx1, ly1, z - legH, 16, 16, legH, { r: 4, fill: railC });
    if (axis === 'x') isoBox(lx1, y + 8, z - legH, 16, 16, legH, { r: 4, fill: railC });
    else isoBox(x + 8, ly1, z - legH, 16, 16, legH, { r: 4, fill: railC });
  }
  if (axis === 'x') {
    isoBox(x, y, z, len, railT, h, { r: 6, fill: railC, capFill: PAL.plinthHi });
    isoBox(x, y + railT, z + 4, len, w - 2 * railT, h - 8, { r: 4, fill: beltC });
    const top = faceOf([x, y + railT, z + h - 4], [1, 0, 0], [0, 1, 0]);
    const pitch = 34, off = mod(phase, 1) * pitch;
    for (let u = off + 10; u < len - 12; u += pitch) faceLine(top, [[u, 4], [u, w - 2 * railT - 4]], PAL.edge, HAIR * 0.6);
    isoBox(x, y + w - railT, z, len, railT, h, { r: 6, fill: railC, capFill: PAL.plinthHi });
  } else {
    isoBox(x, y, z, railT, len, h, { r: 6, fill: railC, capFill: PAL.plinthHi });
    isoBox(x + railT, y, z + 4, w - 2 * railT, len, h - 8, { r: 4, fill: beltC });
    const top = faceOf([x + railT, y, z + h - 4], [1, 0, 0], [0, 1, 0]);
    const pitch = 34, off = mod(phase, 1) * pitch;
    for (let v = off + 10; v < len - 12; v += pitch) faceLine(top, [[4, v], [w - 2 * railT - 4, v]], PAL.edge, HAIR * 0.6);
    isoBox(x + w - railT, y, z, railT, len, h, { r: 6, fill: railC, capFill: PAL.plinthHi });
  }
}

function isoSwoosh(cx, cy, sc = 1, prog = 1, o = {}) {
  if (prog <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(sc, sc);
  const p = clamp(prog);
  ctx.globalAlpha = o.alpha ?? 0.16;
  ctx.beginPath();
  ctx.moveTo(-420, 260);
  ctx.quadraticCurveTo(-40, 210, 210 * p - 60 * (1 - p), -90 * p + 180 * (1 - p));
  ctx.lineTo(140 * p - 60 * (1 - p), -125 * p + 180 * (1 - p));
  ctx.lineTo(310 * p - 20 * (1 - p), -135 * p + 180 * (1 - p));
  ctx.lineTo(255 * p - 20 * (1 - p), 25 * p + 180 * (1 - p));
  ctx.lineTo(215 * p - 20 * (1 - p), -22 * p + 180 * (1 - p));
  ctx.quadraticCurveTo(10, 235, -390, 295);
  ctx.closePath();
  ctx.fillStyle = o.fill ?? PAL.lime;
  ctx.fill();
  ctx.restore();
}

function isoArcArrow(cx, cy, cz, rIn, rOut, thick, a0, a1, o = {}) {
  const seg = o.seg ?? 20, headSpan = o.headSpan ?? 0.36, flare = o.flare ?? 16;
  const aBody1 = a1 - headSpan;
  const pts2 = [], corners = new Set();
  for (let i = 0; i <= seg; i++) { const a = lerp(a0, aBody1, i / seg); pts2.push([cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut]); }
  corners.add(0); corners.add(pts2.length - 1);
  pts2.push([cx + Math.cos(aBody1) * (rOut + flare), cy + Math.sin(aBody1) * (rOut + flare)]); corners.add(pts2.length - 1);
  const rMid = (rIn + rOut) * 0.5;
  pts2.push([cx + Math.cos(a1) * rMid, cy + Math.sin(a1) * rMid]); corners.add(pts2.length - 1);
  pts2.push([cx + Math.cos(aBody1) * (rIn - flare * 0.8), cy + Math.sin(aBody1) * (rIn - flare * 0.8)]); corners.add(pts2.length - 1);
  const innerStart = pts2.length;
  for (let i = seg; i >= 0; i--) { const a = lerp(a0, aBody1, i / seg); pts2.push([cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn]); }
  corners.add(innerStart); corners.add(pts2.length - 1);

  const S0 = pts2.map(([px, py]) => iso(px, py, cz));
  const S1 = pts2.map(([px, py]) => iso(px, py, cz + thick));
  ctx.save();
  const quads = [];
  for (let i = 0; i < pts2.length; i++) {
    const j = (i + 1) % pts2.length;
    const mx = (pts2[i][0] + pts2[j][0]) * 0.5, my = (pts2[i][1] + pts2[j][1]) * 0.5;
    quads.push({ i, j, depth: vdot([mx, my, cz + thick * 0.5], ISO_VIEW) });
  }
  quads.sort((a, b) => a.depth - b.depth);
  for (const q of quads) {
    polyPath([S0[q.i], S0[q.j], S1[q.j], S1[q.i]], true);
    ctx.fillStyle = o.sideFill ?? PAL.limeD; ctx.fill();
    ctx.strokeStyle = o.sideFill ?? PAL.limeD; ctx.lineWidth = 0.8 / zoomNow(); ctx.stroke();
    polyPath([S0[q.i], S0[q.j]], false);
    hair(o.edge ?? PAL.forest, HAIR * 0.8); ctx.stroke();
  }
  for (const k of corners) {
    const d = vdot([pts2[k][0] - cx, pts2[k][1] - cy, 0], ISO_VIEW);
    if (d > -0.25 * rOut) {
      polyPath([S0[k], S1[k]], false);
      hair(o.edge ?? PAL.forest, HAIR * 0.85); ctx.stroke();
    }
  }
  polyPath(S1, true);
  ctx.fillStyle = o.fill ?? PAL.lime; ctx.fill();
  hair(o.edge ?? PAL.forest, HAIR * 0.95); ctx.stroke();
  ctx.restore();
}

// =====================================================================
//  STYLE — renderer hooks (kit/morph.js)
// =====================================================================
const thickDrop = (P, t = 10) => P.map(([x, y]) => [x, y + t]);
const STYLE = {
  name: 'greencan-iso',
  paper: PAL.paper,
  backdrop(c) { fillAll(c); },
  window(P, key, src) {
    polyPath(thickDrop(P), true); hair(PAL.inner); ctx.stroke();
    ctx.save(); polyPath(P, true); ctx.clip(); ctx.drawImage(src, 0, 0); ctx.restore();
    polyPath(P, true); hair(PAL.edge); ctx.stroke();
  },
  blob(P, c, key) {
    polyPath(thickDrop(P), true); ctx.fillStyle = PAL.face; ctx.fill(); hair(PAL.inner); ctx.stroke();
    polyPath(P, true); ctx.fillStyle = c || PAL.alu; ctx.fill();
    hair(PAL.edge); ctx.stroke();
  },
  hero(x, y, r, o = {}) {
    const keep = ISO; setIso({ ox: x, oy: y + r * 0.7, u: r / 55 });
    isoCan(0, 0, 0, 32, 95, { draw: 1, neck: 1, coated: 1, spin: 0.2 });
    ISO = keep;
  },
  heroColor: PAL.lime,
  heroPts(x, y, r) {
    const keep = ISO; setIso({ ox: x, oy: y + r * 0.7, u: r / 55 });
    const P = isoLathePts(0, 0, 0, [[0, 27], [8, 32], [80, 32], [91, 26.5], [95, 27]], 16);
    ISO = keep; return P;
  },
  post() { },
  ones: true,
};

// =====================================================================
//  SCENES — GreenCan 16:9 Isometric Industry Loop.
//  All drawings in 2:1 dimetric isometric, painter's order back-to-front.
//  Richer GreenCan palette (sage-slate plinths, anodized steel frames, deep forest
//  and emerald machine housings, brushed aluminum, lime active highlights) +
//  authentic DaloGreen Can logos on presses, canopies, and coated cans.
// =====================================================================
const cu = TIMELINE.cues;

// Shared plinth geometry (Era 0 and Era 3 share the exact stage for seamless looping)
const ISO0 = { ox: 960, oy: 650, u: 1.32 };
const PL0 = { x: -370, y: -175, w: 740, d: 350 };
const PZ0 = 20 + 6 + 14;   // top of 2-layer stepped plinth (40 units)

// Era 1 (Bodymaker): scaled & positioned with generous white breathing room around gantry
const ISO1 = { ox: 960, oy: 775, u: 1.06 };
const PL1 = { x: -360, y: -165, w: 720, d: 330 };
const PZ1 = 40;

// Era 2 (Coating, Optical Gate & 5-Can Fleet): exact x-y screen separation with full plinth margin inside 16:9 card
const ISO2 = { ox: 960, oy: 642, u: 1.11 };
const PL2 = { x: -450, y: -230, w: 920, d: 470 };
const PZ2 = 40;

function drawPlinth(pl, z = 0) {
  return isoPlates(pl.x, pl.y, z, pl.w, pl.d, [
    { h: 20, r: 42, fill: PAL.plinthLo, capFill: PAL.plinthLo },
    { h: 14, gap: 6, inset: 14, r: 34, fill: PAL.steel, capFill: PAL.plinthHi },
  ]);
}

// =====================================================================
//  ERA 0 (0.0 - 3.5s): Aluminum Coil Uncoiler & Cupping Press
// =====================================================================
const CUP_OUT = { x: 245, y: 0, z: PZ0 + 26, r: 42, h: 112 };

function drawCoilPressRig(rise, sheetLen, feedU, punch, coilX = -210, coilZ = PZ0 + 104) {
  // Subtle floor track / guide recess
  const topF = faceOf([PL0.x + 14, PL0.y + 14, PZ0], [1, 0, 0], [0, 1, 0]);
  faceRR(topF, 44, 92, PL0.w - 116, PL0.d - 212, 16, { fill: PAL.paper, stroke: PAL.inner });

  // 1. Rear Uncoiler Pedestal
  isoBox(-270, -108, PZ0, 120, 26, Math.max(4, 125 * rise), { r: 10, fill: PAL.steel, capFill: PAL.plinthHi });
  if (rise > 0.7) {
    const rp = faceOf([-270, -82, PZ0 + 125 * rise], [1, 0, 0], [0, 0, -1]);
    faceRR(rp, 22, 24, 76, 16, 6, { fill: PAL.emerald, stroke: PAL.forest });
  }

  // 2. Central Aluminum Coil
  isoCoil(coilX, 0, coilZ, 'y', 82, 26, 146, { rings: 5 });

  // 3. Unrolling Aluminum Sheet Strip + Pinch Rollers
  const sheetZ = PZ0 + 24;
  if (sheetLen > 4) {
    isoBox(coilX + 2, -56, sheetZ, Math.min(338, sheetLen), 112, 6, { r: 2, fill: PAL.alu });
    const stTop = faceOf([coilX + 2, -56, sheetZ + 6], [1, 0, 0], [0, 1, 0]);
    for (let u = 18; u < Math.min(320, sheetLen - 16); u += 46) {
      faceLine(stTop, [[u, 14], [u + 24, 14]], PAL.edge, HAIR * 0.65);
      faceLine(stTop, [[u, 98], [u + 24, 98]], PAL.edge, HAIR * 0.65);
    }
  }
  if (rise > 0.55) {
    const rScale = clamp((rise - 0.55) / 0.45);
    isoHorizCyl(-28, 0, sheetZ + 14, 'y', 11 * rScale, 134, { fill: PAL.aluD, capFill: PAL.emerald });
    isoHorizCyl(-28, 0, sheetZ - 8, 'y', 11 * rScale, 134, { fill: PAL.alu, capFill: PAL.steel });
  }

  // 4. Front Uncoiler Pedestal with Control Panel & Brand Emblem
  isoBox(-270, 82, PZ0, 120, 26, Math.max(4, 125 * rise), { r: 10, fill: PAL.steel, capFill: PAL.plinthHi });
  if (rise > 0.85) {
    const fpU = faceOf([-270, 108, PZ0 + 125 * rise], [1, 0, 0], [0, 0, -1]);
    faceRR(fpU, 16, 18, 88, 84, 8, { fill: PAL.paper, stroke: PAL.edge });
    faceRR(fpU, 24, 24, 72, 16, 4, { fill: PAL.forest, stroke: false });
    lamp(fpU, 34, 56, 5, true, PAL.lime);
    lamp(fpU, 54, 56, 5, blinkOn(TT, 1.0), PAL.emerald);
    isoDaloLogo(fpU, 60, 84, 56, { swoosh: PAL.lime, text: PAL.forest });
  }

  // 5. Cupping Press Base & Outfeed Conveyor
  isoBox(25, -86, PZ0, 150, 172, Math.max(4, 28 * rise), { r: 12, fill: PAL.steel, capFill: PAL.plinthHi });
  isoConveyor(165, -48, PZ0, 145, 96, Math.max(8, 26 * rise), feedU, { railFill: PAL.emerald, beltFill: PAL.steelD });

  // 6. Cupping Press Rear Column
  isoBox(75, -96, PZ0 + 28 * rise, 56, 30, Math.max(6, 188 * rise), { r: 10, fill: PAL.plinthHi });
}

function drawPressHead(rise, punch) {
  const baseZ = PZ0 + 28 * rise;
  const colH = Math.max(6, 188 * rise);
  const crownZ = baseZ + colH;
  const ramZ = PZ0 + (150 - punch * 98) * rise;
  if (rise > 0.25) {
    isoCyl(102, 0, ramZ + 38 * rise, 22, 86 * rise, { fill: PAL.aluD, capFill: PAL.alu });
    isoCyl(102, 0, ramZ, 44, 40 * rise, { fill: PAL.forest, capFill: PAL.emerald, edge: PAL.forest });
    if (rise > 0.7) {
      polyPath(isoCirclePts(102, 0, ramZ + 12 * rise, 45, 0.02 * Math.PI, 0.98 * Math.PI, 20), false);
      hair(PAL.lime, HAIR * 1.35); ctx.stroke();
    }
  }

  // Front Column & Heavy Crown Header
  isoBox(75, 66, baseZ, 56, 30, colH, { r: 10, fill: PAL.plinthHi });
  isoBox(25, -108, crownZ, 152, 216, Math.max(8, 52 * rise), { r: 16, fill: PAL.steel, capFill: PAL.plinthHi });
  if (rise > 0.85) {
    const cp = faceOf([25, 108, crownZ + 52 * rise], [1, 0, 0], [0, 0, -1]);
    faceRR(cp, 14, 10, 124, 32, 6, { fill: PAL.slate, stroke: PAL.forest });
    accentDot(cp, 28, 26, 5.5, punch > 0.25 ? PAL.lime : PAL.emerald);
    isoDaloLogo(cp, 84, 26, 74, { swoosh: PAL.lime, text: '#ffffff' });
    isoCyl(70, -45, crownZ + 52 * rise, 20, 32 * rise, { fill: PAL.emerald, capFill: PAL.alu });
    isoCyl(130, 35, crownZ + 52 * rise, 20, 32 * rise, { fill: PAL.emerald, capFill: PAL.alu });
  }
}

function sceneCoilCup() {
  setIso(ISO0);
  drawPlinth(PL0);

  const feedU = EZ.io(seg(TT, cu.feed, cu.stamp));
  const punch = spring(TT, cu.stamp, { k: 220, damp: 0.45 }) * (1 - spring(TT, cu.stamp + 0.48, { k: 150, damp: 0.65 }));
  const stamped = clamp((TT - (cu.stamp + 0.16)) / 0.2);
  const ejectU = spring(TT, cu.eject, { k: 130, damp: 0.65 });

  drawCoilPressRig(1, 140 + feedU * 235, ejectU * 2.4, punch);

  if (stamped > 0.05) {
    const cupX = lerp(102, CUP_OUT.x, ejectU);
    const cupZ = lerp(PZ0 + 30, CUP_OUT.z, ejectU);
    const rise = 0.15 + 0.85 * stamped;
    isoCan(cupX, 0, cupZ, CUP_OUT.r, CUP_OUT.h * rise, {
      draw: 0.04, neck: 0, coated: 0, openTop: true, shadowRing: true,
    });
  } else {
    isoCyl(102, 0, PZ0 + 29, 48, 5, { fill: PAL.alu });
  }

  drawPressHead(1, punch);
}

// =====================================================================
//  ERA 1 (3.5 - 7.0s): Stolle-Style Progressive Forming & Necking
// =====================================================================
const ST_X = [-215, -72, 72, 215];
const ST_Z = PZ1 + 36;
const CAN1_OUT = { x: ST_X[3], y: 0, z: ST_Z, r: 34, h: 122 };

function sceneBodymaker() {
  setIso(ISO1);
  drawPlinth(PL1);

  // Continuous transfer bed & emerald-railed conveyor across all 4 progressive stations
  isoConveyor(-310, -56, PZ1, 620, 112, 36, (TT - M1) * 1.1, { railFill: PAL.emerald, beltFill: PAL.steelD });

  // Rear gantry pillars
  for (const sx of [-285, 0, 245]) {
    isoBox(sx, -110, PZ1, 40, 32, 290, { r: 10, fill: PAL.steel, capFill: PAL.plinthHi });
  }

  const strokes = [
    spring(TT, cu.ram1, { k: 210, damp: 0.45 }) * (1 - spring(TT, cu.ram1 + 0.55, { k: 140, damp: 0.7 })),
    spring(TT, cu.ram2, { k: 210, damp: 0.45 }) * (1 - spring(TT, cu.ram2 + 0.55, { k: 140, damp: 0.7 })),
    spring(TT, cu.ram3, { k: 210, damp: 0.45 }) * (1 - spring(TT, cu.ram3 + 0.55, { k: 140, damp: 0.7 })),
    spring(TT, cu.ram3 + 0.35, { k: 210, damp: 0.45 }) * (1 - spring(TT, cu.ram3 + 0.9, { k: 140, damp: 0.7 })),
  ];
  const stDraw = [0.06, 0.55 + 0.14 * spring(TT, cu.ram1, { k: 140, damp: 0.7 }), 0.96, 1.0];
  const stNeck = [0, 0, 0.12 * spring(TT, cu.ram2, { k: 140, damp: 0.7 }), 0.35 + 0.65 * spring(TT, cu.ram3, { k: 120, damp: 0.65 })];

  for (let i = 0; i < 4; i++) {
    const sx = ST_X[i];
    isoCyl(sx, 0, PZ1 + 32, 42, 6, { fill: PAL.emerald, capFill: PAL.plinthHi });
    isoCan(sx, 0, ST_Z, 34, 122, {
      draw: stDraw[i],
      neck: stNeck[i],
      coated: 0,
      openTop: i < 3,
      spin: i === 3 ? (TT - M1) * 1.1 : 0,
      ringGlow: i === 3 ? clamp(spring(TT, cu.ram3 + 0.3, { k: 120, damp: 0.7 })) : strokes[i] * 0.9,
      scanPos: i === 3 ? 0.88 : 0.45,
      shadowRing: false,
    });
    const headZ = PZ1 + 236 - strokes[i] * 54;
    isoCyl(sx, 0, headZ + 38, 16, 70, { fill: PAL.aluD });
    isoCyl(sx, 0, headZ, 36, 40, { fill: PAL.forest, capFill: PAL.emerald, edge: PAL.forest });
    polyPath(isoCirclePts(sx, 0, headZ + 10, 37, 0.02 * Math.PI, 0.98 * Math.PI, 20), false);
    hair(i === 3 || strokes[i] > 0.25 ? PAL.lime : PAL.sage, HAIR * (i === 3 || strokes[i] > 0.25 ? 1.3 : 0.9)); ctx.stroke();
  }

  // Front gantry pillars
  isoBox(-285, 78, PZ1, 40, 32, 290, { r: 10, fill: PAL.steel, capFill: PAL.plinthHi });
  isoBox(245, 78, PZ1, 40, 32, 290, { r: 10, fill: PAL.steel, capFill: PAL.plinthHi });

  // Heavy Overhead Stolle Press Header Beam (matching catalog p.11: dark housing + left DaloGreen logo + lime band)
  isoBox(-305, -120, PZ1 + 290, 610, 240, 66, { r: 18, fill: PAL.slate, capFill: PAL.plinthHi });
  const hp = faceOf([-305, 120, PZ1 + 356], [1, 0, 0], [0, 0, -1]);
  faceRR(hp, 16, 10, 578, 46, 10, { fill: PAL.slate, stroke: PAL.forest });
  // DaloGreen Can logo on the top-left of the Stolle housing (catalog p.11!)
  isoDaloLogo(hp, 98, 30, 118, { swoosh: PAL.lime, text: '#ffffff' });
  // Sweeping lime accent stripe across the right portion
  faceRR(hp, 186, 40, 386, 7, 3.5, { fill: PAL.lime, stroke: false });
  for (let i = 0; i < 4; i++) {
    const lit = i === 3 || strokes[i] > 0.25;
    lamp(hp, 220 + i * 105, 24, 5.5, lit, i === 3 ? PAL.lime : PAL.face);
  }
  for (let i = 0; i < 4; i++) {
    isoBox(ST_X[i] - 28, -32, PZ1 + 356, 56, 64, 22, { r: 8, fill: PAL.emerald, capFill: PAL.steel });
  }
}

// =====================================================================
//  ERA 2 (7.0 - 12.5s): Rotary Coating, Optical Inspection & 5-Can Fleet
// =====================================================================
const FLEET = [
  { r: 23, h: 86  },  // 150ml Slim
  { r: 23, h: 98  },  // 185ml Slim
  { r: 23, h: 112 },  // 250ml Slim
  { r: 27, h: 120 },  // 330ml Sleek
  { r: 28, h: 132 },  // 355ml Sleek (Hero)
];
const HERO_CAN2 = { x: 265, y: 120, z: PZ2 + 32, r: 28, h: 132 };

function sceneInspect() {
  setIso(ISO2);
  drawPlinth(PL2);

  const passU = spring(TT, cu.pass, { k: 130, damp: 0.62 });
  const scanning = TT >= cu.scan0 - 0.1 && TT < cu.pass + 0.1;
  const scanProg = clamp((TT - cu.scan0) / (cu.pass - cu.scan0));

  // 1. Elevated Rear Gallery Shelf for the 5 Slim & Sleek Formats (richer steel + emerald edge trim)
  isoBox(-115, -195, PZ2, 540, 124, 30, { r: 14, fill: PAL.emerald, capFill: PAL.plinthHi });
  const gpTop = faceOf([-115, -195, PZ2 + 30], [1, 0, 0], [0, 1, 0]);
  if (passU > 0.02) faceLine(gpTop, [[24, 108], [24 + 492 * passU, 108]], PAL.lime, HAIR * 1.4);

  for (let i = 0; i < FLEET.length; i++) {
    const f = FLEET[i];
    const pop = spring(TT, cu.fleet + i * 0.12, { k: 170, damp: 0.56 });
    if (pop <= 0.01) continue;
    const cx = -55 + i * 102, cy = -133;
    const cz = PZ2 + 30 + (1 - pop) * 140;
    isoCan(cx, cy, cz, f.r, f.h, {
      draw: 1,
      neck: 1,
      coated: 1,
      spin: 0.18 + (TT - M2) * 0.45,
      shadowRing: true,
    });
  }

  // 2. Front Production Conveyor
  const beltStop = TT >= cu.scan0 && TT < cu.pass;
  const beltPhase = beltStop ? (cu.scan0 - M2) * 1.15 : (TT - M2) * 1.15 - (TT >= cu.pass ? 1.0 : 0);
  isoConveyor(-395, 63, PZ2, 770, 114, 32, beltPhase, { railFill: PAL.emerald, beltFill: PAL.steelD });

  // Rear pillars for Rotary Coater and Optical Inspection Gate
  isoBox(-245, 35, PZ2, 34, 24, 215, { r: 8, fill: PAL.steel });
  isoBox(65, 35, PZ2, 34, 24, 215, { r: 8, fill: PAL.steel });

  // 3. Three active cans along the front conveyor:
  const coatProg = clamp((TT - cu.coat) / 1.1);
  isoCan(-345, 120, PZ2 + 32, 27, 116, {
    draw: 1, neck: 1, coated: 0, spin: (TT - M2) * 1.4,
  });
  isoCan(-165, 120, PZ2 + 32, 28, 122, {
    draw: 1, neck: 1, coated: clamp(0.15 + coatProg * 0.85), spin: (TT - M2) * 2.2,
  });
  const heroX = lerp(45, HERO_CAN2.x, passU * 0.9);
  isoCan(heroX, HERO_CAN2.y, HERO_CAN2.z, HERO_CAN2.r, HERO_CAN2.h, {
    draw: 1, neck: 1, coated: 1,
    spin: scanning ? 0.25 : 0.25 + (TT - M2) * 0.8,
    ringGlow: scanning ? 1.15 : passU * 0.95,
    scanPos: scanning ? scanProg : 0.65,
    shadowRing: true,
  });

  // 4. Rotary Coating Turret above x = -165 (dark forest housing with DaloGreen logo + emerald bell)
  isoBox(-245, 179, PZ2, 34, 24, 215, { r: 8, fill: PAL.steel });
  const coatZ = PZ2 + 165;
  isoCyl(-165, 120, coatZ + 32, 58, 30, { fill: PAL.steel });
  isoCyl(-165, 120, coatZ + 12, 50, 20, { fill: PAL.forest, edge: PAL.forest });
  polyPath(isoCirclePts(-165, 120, coatZ + 17, 52, 0.02 * Math.PI, 0.98 * Math.PI, 20), false);
  hair(PAL.lime, HAIR * 1.3); ctx.stroke();
  isoCyl(-165, 120, coatZ - 6, 36, 16, { fill: PAL.alu });
  isoBox(-255, 27, PZ2 + 215, 175, 182, 38, { r: 12, fill: PAL.slate, capFill: PAL.plinthHi });
  const cpTur = faceOf([-255, 209, PZ2 + 253], [1, 0, 0], [0, 0, -1]);
  faceRR(cpTur, 12, 6, 151, 26, 6, { fill: PAL.slate, stroke: PAL.forest });
  isoDaloLogo(cpTur, 88, 19, 76, { swoosh: PAL.lime, text: '#ffffff' });

  // 5. Front Optical Inspection Arch at x = 65 (sage green architectural finish + forest sensor window)
  isoBox(65, 179, PZ2, 34, 24, 215, { r: 8, fill: PAL.steel });
  isoBox(48, 27, PZ2 + 206, 68, 182, 38, { r: 12, fill: PAL.sage, capFill: PAL.plinthHi, edge: PAL.forest });
  const gp = faceOf([48, 209, PZ2 + 244], [1, 0, 0], [0, 0, -1]);
  faceRR(gp, 10, 9, 48, 20, 5, { fill: PAL.forest, stroke: PAL.forest });
  accentDot(gp, 34, 19, 5, scanning || passU > 0.05 ? PAL.lime : PAL.emerald);

  if (scanning) {
    const lz = PZ2 + 34 + scanProg * 128;
    polyPath([iso(82, 55, PZ2 + 206), iso(82, 180, PZ2 + 206), iso(heroX + 18, 152, lz), iso(heroX - 18, 88, lz)], true);
    ctx.fillStyle = 'rgba(133, 198, 10, 0.16)'; ctx.fill();
    line3([[heroX - 24, 86, lz], [heroX + 24, 154, lz]], PAL.lime, HAIR * 1.25);
  }
}

// =====================================================================
//  ERA 3 (12.5 - 16.0s): Circular Recycling Loop & Seamless Return to Frame 0
// =====================================================================
function sceneRecycle() {
  setIso(ISO0);
  drawPlinth(PL0);

  const ringIn = spring(TT, cu.ring, { k: 130, damp: 0.66 });
  const compU = EZ.io(seg(TT, cu.compact, cu.return0));
  const retU = EZ.io(seg(TT, cu.return0, DURATION - 0.12));

  if (retU < 0.92) {
    const topF = faceOf([PL0.x + 14, PL0.y + 14, PZ0], [1, 0, 0], [0, 1, 0]);
    faceRR(topF, 44, 92, PL0.w - 116, PL0.d - 212, 16, { fill: PAL.paper, stroke: PAL.inner });

    const arrowFade = clamp(1 - seg(TT, cu.compact + 0.25, cu.return0 + 0.15));
    const scaleDown = 1 - compU * 0.28;

    // Circular raised turntable stage with emerald side rim
    const stageFade = 1 - retU;
    isoCyl(0, 0, PZ0, 138 * stageFade, 16, { fill: PAL.emerald, capFill: PAL.plinthHi });
    polyPath(isoCirclePts(0, 0, PZ0 + 16, 118 * stageFade, 0, TAU, 32), true);
    ctx.fillStyle = PAL.steel; ctx.fill();
    hair(PAL.edge, HAIR * 0.85); ctx.stroke();

    const rot = (TT - M3) * 1.35;
    const rIn = 114 * scaleDown * ringIn, rOut = 158 * scaleDown * ringIn;
    const thick = 22 * arrowFade;
    const drawCenterPayload = () => {
      if (compU < 0.72) {
        isoCan(0, 0, PZ0 + 16, 40 * (1 - compU * 0.22), 148 * (1 - compU * 0.52), {
          draw: 1 - compU * 0.45, neck: 1 - compU * 0.8, coated: 1 - compU, spin: rot * 0.8,
          shadowRing: true,
        });
      } else {
        const cScale = clamp((compU - 0.55) / 0.45);
        const rCoil = 68 * cScale + 14;
        const czElevated = PZ0 + 22 + rCoil + thick * 1.1;
        isoCoil(0, 0, czElevated, 'y', rCoil, 22, 126, { rings: 4 });
      }
    };

    if (ringIn > 0.05 && thick > 2) {
      const arrows = [0, 1, 2].map((k) => {
        const aMid = rot + (k * TAU) / 3;
        return { aMid, depth: Math.cos(aMid) + Math.sin(aMid) };
      }).sort((a, b) => a.depth - b.depth);

      let drawn = false;
      for (const ar of arrows) {
        if (!drawn && ar.depth > 0) { drawn = true; drawCenterPayload(); }
        isoArcArrow(0, 0, PZ0 + 36, rIn, rOut, thick, ar.aMid - 0.85, ar.aMid + 0.85, {
          fill: PAL.lime, sideFill: PAL.limeD, edge: PAL.forest, flare: 18 * scaleDown,
        });
      }
      if (!drawn) drawCenterPayload();
    } else if (retU <= 0.02) {
      drawCenterPayload();
    }
  }

  // Exact match to Frame 0 during [15.25, 16.0] so loop seam is pixel-identical!
  if (retU > 0.02) {
    const coilX = lerp(0, -210, clamp(retU * 1.4));
    const coilZ = PZ0 + 104;
    const sheetL = 140 * clamp((retU - 0.55) / 0.45);
    drawCoilPressRig(retU, sheetL, 0, 0, coilX, coilZ);
    if (retU > 0.65) isoCyl(102, 0, PZ0 + 29, 48, 5, { fill: PAL.alu });
    drawPressHead(retU, 0);
  }
}

// =====================================================================
//  BRIDGES — GreenCan Isometric Loop (morph-chain on 8th-note grid)
// =====================================================================
const ERA_BG = [PAL.paper, PAL.paper, PAL.paper, PAL.paper];

function pieceCam(era, t) {
  if (era === 2) return push(t, 10.5, 12.0, { z: 1.04, p: [960, 560], to: [960, 560] }, 12.0, 12.4);
  return null;
}

const BRIDGES = [
  // Bridge 1 (3.5s): shallow aluminum cup exiting cupping press -> Station 1 cup in bodymaker
  {
    tc: M1, d: 0.5, m: 0.167,
    A: () => {
      setIso(ISO0);
      return { P: isoLathePts(CUP_OUT.x, CUP_OUT.y, CUP_OUT.z, [[0, CUP_OUT.r * 1.1], [36, CUP_OUT.r * 1.24]], 16), c: PAL.alu };
    },
    B: () => {
      setIso(ISO1);
      return { P: isoLathePts(ST_X[0], 0, ST_Z, [[0, 38], [36, 42]], 16), c: PAL.alu };
    },
  },
  // Bridge 2 (7.0s): Station 4 necked silver can -> incoming bare can at coating line
  {
    tc: M2, d: 0.5, m: 0.167,
    A: () => {
      setIso(ISO1);
      return { P: isoLathePts(CAN1_OUT.x, CAN1_OUT.y, CAN1_OUT.z, [[0, 29], [10, 34], [102, 34], [117, 28], [122, 29]], 16), c: PAL.alu };
    },
    B: () => {
      setIso(ISO2);
      return { P: isoLathePts(-345, 120, PZ2 + 32, [[0, 23], [9, 27], [97, 27], [111, 22], [116, 23]], 16), c: PAL.alu };
    },
  },
  // Bridge 3 (12.5s): Hero 355ml GreenCan -> GreenCan inside 3-arrow recycling loop
  {
    tc: M3, d: 0.5, m: 0.167,
    A: () => {
      setIso(ISO2);
      return { P: isoLathePts(HERO_CAN2.x, HERO_CAN2.y, HERO_CAN2.z, [[0, 24], [10, 29], [110, 29], [126, 24], [132, 25]], 16), c: PAL.lime };
    },
    B: () => {
      setIso(ISO0);
      return { P: isoLathePts(0, 0, PZ0 + 16, [[0, 34], [12, 40], [124, 40], [142, 33], [148, 34]], 16), c: PAL.lime };
    },
  },
];


// =====================================================================
//  kit/morph.js — the renderer for pieces built from ERAS (scenes) joined by SHAPE MORPHS.
//
//  At each bridge time tc:
//    shrink [tc-d, tc-m]      the old era is seen through a window shaped like the bridge object (STYLE.window),
//                             shrinking onto the object while the backdrop fades to blank paper
//    morph  [tc-m, tc+m]      on blank paper, the object's outline blends into its counterpart's
//                             (both resampled by angle around their centroids; colour lerped). Hero-to-hero
//                             bridges draw the hero itself with blended position, size and ray count.
//    grow   [tc+m, tc+d]      the new era opens out of a window shaped like the counterpart
//    d = the bridge's half-length (default 0.6s, so a bridge costs 1.2s), m = the morph's half (default 0.2s, or d/3 when d is set).
//    Short pieces: { tc, d: 0.4 } (0.8s) or fewer bridges — see craft.md -> Transitions.
//  Era boundaries WITHOUT a bridge are hard cuts (keep at most one: the slam).
//
//  The piece defines (in its head / src):
//    ERA_LIST = [[t0, t1, () => drawScene()], ...]      scenes draw in world coords, call yearTag()/capStrip()
//    ERA_BG   = ['#hex', ...]                          each era's dominant colour (for the fade to paper)
//    BRIDGES  = [{ tc, A: () => shape, B: () => shape, d?, m? }]   shape = { P: points, c: '#hex' } or SP(x, y, r, rays)
//    function pieceCam(era, t) { return null | CAM }   optional; use push() / bump() below
//  Shapes are in each era's world coords; the bridge object must be in frame at tc (pull push-ins back first).
//  The look comes from the style kit's STYLE hooks (paper, backdrop, window, blob, hero, post, ones):
//  this file draws nothing itself, so the same piece structure works in any style.
// =====================================================================
// ---- cameras: CAM = { z, tx, ty }; camOf({ z, p, to }) puts world point p on screen point to
const CAM0 = { z: 1, tx: 0, ty: 0 };
const camOf = (c) => ({ z: c.z, tx: c.to[0] - c.z * c.p[0], ty: c.to[1] - c.z * c.p[1] });
const camMix = (a, b, u) => ({ z: lerp(a.z, b.z, u), tx: lerp(a.tx, b.tx, u), ty: lerp(a.ty, b.ty, u) });
// an eased push-in over [a, b] to cam, optionally pulled back over [oa, ob]
function push(t, a, b, cam, oa, ob) { let u = EZ.io(seg(t, a, b)); if (oa != null) u *= 1 - EZ.io(seg(t, oa, ob)); return u > 0 ? camMix(CAM0, camOf(cam), u) : null; }
// a zoom bump on every beat from t0, centred on point p (the hero keeps its screen spot)
function bump(t, t0, p, amt = 0.3, every = 0.5) { return camOf({ z: 1 + amt * Math.exp(-mod(t - t0, every) * 7), p, to: p }); }
function camAt(era, t) { return (typeof pieceCam === 'function' && pieceCam(era, t)) || CAM0; }
const camPts = (P, c) => P.map(([x, y]) => [c.z * x + c.tx, c.z * y + c.ty]);
// ---- bridge shapes
function starPts(x, y, r, n, r0 = -Math.PI / 2, m = 96) {
  const P = []; for (let i = 0; i < m; i++) { const a = i / m * TAU, k = 0.42 + 0.58 * (0.5 + 0.5 * Math.cos(n * (a - r0))) ** 3; P.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]); }
  return P;
}
const SP = (x, y, r, n) => ({ spark: [x, y, r, n] });
const shapeOf = (s) => (s.spark ? { P: (STYLE.heroPts || starPts)(...s.spark), c: STYLE.heroColor, spark: s.spark } : s);
function byAngle(P, m = 96) {   // resample a closed outline to m points by angle around its centroid
  const c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), Q = resample(P, true, 4), out = [];
  for (let i = 0; i < m; i++) {
    const a = -Math.PI + i / m * TAU; let best = null, bd = 1e9;
    for (const q of Q) { let d = Math.atan2(q[1] - c[1], q[0] - c[0]) - a; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); const r = Math.hypot(q[0] - c[0], q[1] - c[1]); if (d < bd - 1e-4 || (Math.abs(d - bd) < 1e-4 && r > best[2])) { bd = d; best = [q[0], q[1], r]; } }
    out.push([best[0], best[1]]);
  }
  return { P: out, c };
}
const mixHex = (a, b, u) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], u))).join(',')})`; };
function maskK(P) {   // how far the window must scale about its centroid to cover the frame
  const c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
  const rmin = Math.max(8, Math.min(...byAngle(P, 48).P.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]))));
  const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map((q) => Math.hypot(q[0] - c[0], q[1] - c[1])));
  return { c, kmax: far / rmin * 1.1 };
}
const scaled = (P, c, k) => P.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);
// ---- layers and windows
const LAYER = [];
function layer(i) { if (!LAYER[i]) { const c = document.createElement('canvas'); c.width = W; c.height = H; LAYER[i] = c; } return LAYER[i]; }
function renderEra(e, target) {   // draws era e into target; returns its overlay queue (year tag, caption)
  const saved = ctx; ctx = target.getContext('2d');
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.setLineDash([]);
  ctx.fillStyle = STYLE.paper; ctx.fillRect(0, 0, W, H);   // a clean sheet every frame: nothing carries over between frames
  const cam = camAt(e, TT); ctx.setTransform(cam.z, 0, 0, cam.z, cam.tx, cam.ty);
  DEFER = []; ERA_LIST[e][2](); const q = DEFER; DEFER = null;
  ctx.restore(); ctx = saved;
  return q;
}
function flush(q, e) { const keep = E0; E0 = ERA_LIST[e][0]; ctx.setTransform(1, 0, 0, 1, 0, 0); q.forEach((f) => f()); E0 = keep; }
function shotAtFrame(fr) {
  for (const s of TIMELINE.shots) if (fr >= Math.round(s.t0 * FPS) && fr < Math.round(s.t1 * FPS)) return s;
  return TIMELINE.shots[TIMELINE.shots.length - 1];
}
const eraAt = (t) => ERA_LIST.findIndex(([a, b]) => t >= a - 1e-6 && t < b - 1e-6);
// renderFrame(t, canvas, sub): sub = true draws the exact time t between frames (motion blur sub-frames, styles on 1s)
function renderFrame(t, canvas, sub) {
  const cv = canvas || document.getElementById('c');
  ctx = cv.getContext('2d');
  F = ((Math.floor(sub ? t * FPS + 1e-6 : Math.round(t * FPS)) % NFRAMES) + NFRAMES) % NFRAMES;
  B = Math.floor(F / 2);
  TT = (STYLE.ones ? (sub ? F + (t * FPS - Math.floor(t * FPS + 1e-6)) : F) : B * 2) / FPS;
  // the era is picked by the real frame, so a cut on an odd frame (a 16th at 24fps) lands on that frame;
  // on its first frame the new era is drawn at its own start time (motion stays on 2s inside it)
  const s = shotAtFrame(F), e = Math.max(0, eraAt(F / FPS));
  E0 = ERA_LIST[e][0];
  if (TT < E0 - 1e-6) TT = E0;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.setLineDash([]); ctx.filter = 'none';
  SPARK_AT = null;
  const bd = (r) => r.d ?? 0.6, bm = (r) => r.m ?? (r.d != null ? r.d / 3 : 0.2);
  const tr = BRIDGES.find((r) => TT >= r.tc - bd(r) - 1e-6 && TT < r.tc + bd(r) - 1e-6);
  if (!tr) {
    const q = renderEra(e, layer(0)); ctx.drawImage(layer(0), 0, 0); flush(q, e);
  } else {
    const ea = eraAt(tr.tc - 0.01), eb = eraAt(tr.tc + 0.01);
    const sa = shapeOf(tr.A()), sb = shapeOf(tr.B());
    const PA = camPts(sa.P, camAt(ea, TT)), PB = camPts(sb.P, camAt(eb, TT));
    const D = bd(tr), M = bm(tr);
    if (TT < tr.tc - M) {
      const u = EZ.i2(seg(TT, tr.tc - D, tr.tc - M)), { c, kmax } = maskK(PA), k = Math.exp(lerp(Math.log(kmax), 0, u));
      STYLE.backdrop(mixHex(ERA_BG[ea], STYLE.paper, 0.5 + u * 0.5), { eraA: ea, eraB: eb, u, phase: 'shrink' });
      const q = renderEra(ea, layer(0));
      STYLE.window(scaled(PA, c, k), 'mA' + tr.tc, layer(0), { c: sa.c, u, phase: 'shrink', eraA: ea, eraB: eb });
      flush(q, ea);
    } else if (TT < tr.tc + M) {
      const u = EZ.io(seg(TT, tr.tc - M, tr.tc + M));
      STYLE.backdrop(STYLE.paper, { eraA: ea, eraB: eb, u, phase: 'morph' });
      if (sa.spark && sb.spark) {
        const ca = camAt(ea, TT), cb = camAt(eb, TT), [ax, ay] = camPts([sa.spark.slice(0, 2)], ca)[0], [bx, by] = camPts([sb.spark.slice(0, 2)], cb)[0];
        STYLE.hero(lerp(ax, bx, u), lerp(ay, by, u), lerp(sa.spark[2] * ca.z, sb.spark[2] * cb.z, u), { rays: Math.round(lerp(sa.spark[3], sb.spark[3], u)), mood: 'wow', key: 'morphspark' });
      } else {
        const A2 = byAngle(PA), B2 = byAngle(PB), M = A2.P.map((p, i) => [lerp(p[0], B2.P[i][0], u), lerp(p[1], B2.P[i][1], u)]);
        STYLE.blob(M, mixHex(sa.c, sb.c, u), 'morph' + tr.tc, u, { eraA: ea, eraB: eb, phase: 'morph' });
        if (sb.spark && u > 0.6) STYLE.hero(...camPts([sb.spark.slice(0, 2)], camAt(eb, TT))[0], sb.spark[2] * clamp((u - 0.6) / 0.4), { rays: sb.spark[3], mood: 'wow', key: 'morphspark2' });
      }
    } else {
      const u = EZ.o2(seg(TT, tr.tc + M, tr.tc + D)), { c, kmax } = maskK(PB), k = Math.exp(lerp(0, Math.log(kmax), u));
      STYLE.backdrop(mixHex(STYLE.paper, ERA_BG[eb], u * 0.5), { eraA: ea, eraB: eb, u, phase: 'grow' });
      const q = renderEra(eb, layer(0));
      STYLE.window(scaled(PB, c, k), 'mB' + tr.tc, layer(0), { c: sb.c, u, phase: 'grow', eraA: ea, eraB: eb });
      flush(q, eb);
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (STYLE.post) STYLE.post();
  ctx.restore();
  return s.id;
}




  function mount(target, opts) {
    const o = opts || {};
    const canvas = typeof target === 'string' ? document.querySelector(target) : target;
    if (!canvas) throw new Error('GreenCanLoop: canvas element not found');
    canvas.width = W;
    canvas.height = H;

    let raf = 0, running = false, visible = true, startMs = 0, elapsed = 0;
    const speed = Number.isFinite(o.speed) ? o.speed : 1;
    const fps = o.smooth ? 60 : FPS;
    const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function drawAt(sec) {
      const t = ((sec % LOOP_T) + LOOP_T) % LOOP_T;
      renderFrame(o.smooth ? t : Math.floor(t * fps) / fps, canvas, !!o.smooth);
    }

    function step(now) {
      if (!running || !visible) return;
      if (!startMs) startMs = now - elapsed;
      elapsed = now - startMs;
      drawAt((elapsed / 1000) * speed);
      raf = requestAnimationFrame(step);
    }

    function start() {
      if (running) return;
      running = true;
      startMs = 0;
      if (reduced && !o.ignoreReducedMotion) { drawAt(11.25); return; }
      raf = requestAnimationFrame(step);
    }

    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    let io = null;
    if (o.pauseOffscreen !== false && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver((entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible && running && !raf) { startMs = 0; raf = requestAnimationFrame(step); }
        else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
      }, { threshold: 0.05 });
      io.observe(canvas);
    }

    drawAt(o.initialTime ?? 0);
    if (o.autoplay !== false) start();
    return { start, stop, drawAt, duration: LOOP_T, width: W, height: H, destroy() { stop(); if (io) io.disconnect(); } };
  }

  function autoMount() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('canvas[data-greencan-loop]').forEach((el) => {
      if (!el.__gcLoop) el.__gcLoop = mount(el);
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount);
    else autoMount();
  }

  global.GreenCanLoop = { mount, autoMount, width: W, height: H, duration: LOOP_T };
})(typeof window !== 'undefined' ? window : globalThis);
