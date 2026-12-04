/* Mission F · the museum becomes a gallery.
   F1b–F2: rooms 1 → 3 are one building (white gallery, projection room, white cube), ending on the present wall. The visitor walks along it at eye height (1.6 m); the news hang on the
   side walls like works of art, large, in thin black frames with a wide white mat; on each plateau the head turns
   towards the work. Everything is drawn with MeshBasic materials and canvas textures (no real-time light, no shadow):
   the light is painted — gradients down the walls, soft ambient occlusion in the corners, a scallop of light above
   each work, a waxed concrete floor that softly reflects the walls and the light slits of the ceiling, a pale fog in
   the distance. The cartels stay in HTML (main.js). This module only drives the 3D: scene.js calls `pose()`. */
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const D2R = Math.PI / 180;
const lerpAngle = (a, b, t) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* the space, in metres. The eye is at y = 0 (1.6 m above the floor), the gallery runs towards -z. */
const EYE = 1.6, FLOOR = -EYE, CEIL = 4.2 - EYE, HALF = 3.5;
const ENTRY_Z = -6;                 // where the dive leaves the camera
const PORTAL_Z = -11;               // the entrance wall of room 1
const FIRST_Z = -16.5, GAP = 5.4;   // the works, alternately on the right and left walls
const LONG = 1.9;                   // the long side of a picture (its format follows the image)
const MAT = 0.24, FR = 0.03, FD = 0.045;   // the white mat around the picture; the black frame: face width, depth
const FY = -0.06;                   // centre of the works: 1.54 m above the floor
const SLIT_X = 1.25;                // the two light slits of the ceiling
export const OLD_FOV = 35;

const FONT = 'Lexend, system-ui, sans-serif';

/* ---------------- canvas textures ---------------- */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, { repeat, srgb = true, aniso = 4, wrap = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat || wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  if (repeat) t.repeat.set(...repeat);
  t.anisotropy = aniso;
  return t;
}
/* a few grey levels of noise: no banding in the long gradients */
function dither(x, w, h, amp = 3, n = 0) {
  const img = x.getImageData(0, 0, w, h), d = img.data;
  seed = 77 + n;
  for (let i = 0; i < d.length; i += 4) { const e = (rnd() - 0.5) * amp; d[i] += e; d[i + 1] += e; d[i + 2] += e; }
  x.putImageData(img, 0, 0);
}
const stops = (g, list) => list.forEach(([p, c]) => g.addColorStop(p, c));

/* a white wall, lit from the ceiling: brighter high up, darker towards the floor, a soft occlusion in the corners
   (wall / ceiling, wall / floor) and the thin shadow line of the recessed skirting at its foot. v = 0 is the floor. */
const WALL_WHITE = [[0, '#c6c2bb'], [0.06, '#d1cec8'], [0.22, '#d8d5d0'], [0.5, '#dddbd6'], [0.82, '#e4e2de'], [0.95, '#e2e0dc'], [1, '#d0cec9']];
function wallTexture(H, pal = WALL_WHITE, { skirt = '#a19c94', aoA = 0.16, noise = 2.4 } = {}) {
  const PX = 1024, [c, x] = canvas(8, PX), k = PX / H, Y = (m) => PX - m * k;   // m: metres above the floor
  const g = x.createLinearGradient(0, PX, 0, 0);
  stops(g, pal);
  x.fillStyle = g; x.fillRect(0, 0, 8, PX);
  // occlusion at the foot of the wall (the last 30 cm), then the skirting's shadow (4 cm)
  const ao = x.createLinearGradient(0, Y(0.3), 0, Y(0));
  stops(ao, [[0, 'rgba(70,60,50,0)'], [1, `rgba(70,60,50,${aoA})`]]);
  x.fillStyle = ao; x.fillRect(0, Y(0.3), 8, 0.3 * k);
  x.fillStyle = skirt; x.fillRect(0, Y(0.035), 8, 0.035 * k);
  x.fillStyle = 'rgba(60,52,44,.35)'; x.fillRect(0, Y(0.04), 8, 0.006 * k);
  // occlusion under the ceiling
  const at = x.createLinearGradient(0, Y(H), 0, Y(H - 0.35));
  stops(at, [[0, 'rgba(80,72,64,.14)'], [1, 'rgba(80,72,64,0)']]);
  x.fillStyle = at; x.fillRect(0, 0, 8, 0.35 * k);
  dither(x, 8, PX, noise, 1);
  const t = tex(c, { aniso: 1 }); t.magFilter = THREE.LinearFilter;
  return t;
}

/* the same wall, seen across (the entrance wall, the end wall) */
const FACADE_WHITE = [[0, '#cfcbc4'], [0.03, '#dbd8d2'], [0.12, '#e4e2dd'], [0.3, '#ebe9e5'], [0.5, '#f1f0ec'], [1, '#eeede9']];
function facadeTexture(H, pal = FACADE_WHITE, skirt = '#a19c94') {
  const [c, x] = canvas(8, 1024), k = 1024 / H;
  const g = x.createLinearGradient(0, 1024, 0, 0);
  stops(g, pal);
  x.fillStyle = g; x.fillRect(0, 0, 8, 1024);
  const ao = x.createLinearGradient(0, 1024 - 0.3 * k, 0, 1024);
  stops(ao, [[0, 'rgba(70,60,50,0)'], [1, 'rgba(70,60,50,.14)']]);
  x.fillStyle = ao; x.fillRect(0, 1024 - 0.3 * k, 8, 0.3 * k);
  x.fillStyle = skirt; x.fillRect(0, 1024 - 0.035 * k, 8, 0.035 * k);
  dither(x, 8, 1024, 2.4, 2);
  return tex(c, { aniso: 1 });
}

/* a soft shade along an edge (the corners where two walls meet): dark at u = 1, clear at u = 0 */
function edgeTexture() {
  const [c, x] = canvas(128, 4);
  const g = x.createLinearGradient(0, 0, 128, 0);
  stops(g, [[0, 'rgba(70,60,50,0)'], [0.6, 'rgba(70,60,50,.08)'], [1, 'rgba(70,60,50,.3)']]);
  x.fillStyle = g; x.fillRect(0, 0, 128, 4);
  return tex(c, { aniso: 1 });
}

/* the ceiling: white, slightly grey in its corners, two long recessed light slits */
function ceilingTexture() {
  const W = 512, [c, x] = canvas(W, 8), k = W / (HALF * 2), X = (m) => (m + HALF) * k;
  x.fillStyle = '#eeedea'; x.fillRect(0, 0, W, 8);
  const ao = x.createLinearGradient(0, 0, W, 0);
  stops(ao, [[0, 'rgba(80,72,64,.18)'], [0.1, 'rgba(80,72,64,0)'], [0.9, 'rgba(80,72,64,0)'], [1, 'rgba(80,72,64,.18)']]);
  x.fillStyle = ao; x.fillRect(0, 0, W, 8);
  [-SLIT_X, SLIT_X].forEach((s) => {
    const glow = x.createLinearGradient(X(s - 0.6), 0, X(s + 0.6), 0);
    stops(glow, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]);
    x.fillStyle = glow; x.fillRect(X(s - 0.6), 0, 1.2 * k, 8);
    x.fillStyle = '#b9b5ae'; x.fillRect(X(s - 0.075), 0, 0.15 * k, 8);         // the recess
    x.fillStyle = '#ffffff'; x.fillRect(X(s - 0.055), 0, 0.11 * k, 8);         // the diffuser
  });
  const t = tex(c, { aniso: 1 });
  return t;
}

/* waxed concrete, warm light grey: a slow cloudy mottle, a few trowel marks, darker in the corners at the foot of the
   walls, and the blurred reflections of the walls and of the ceiling slits running along it. u = across, v = along. */
function floorTexture(plain = false) {
  const W = 512, H = 1024, [c, x] = canvas(W, H), k = W / (HALF * 2), X = (m) => (m + HALF) * k;
  const g = x.createLinearGradient(0, 0, W, 0);
  stops(g, plain ? [[0, '#b3aea5'], [1, '#b3aea5']] : [[0, '#a9a49b'], [0.5, '#bdb8b0'], [1, '#a9a49b']]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  seed = 9;
  for (let i = 0; i < 320; i++) {
    const cx = rnd() * W, cy = rnd() * H, r = 14 + rnd() * 60, dark = rnd() < 0.5;
    const b = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    const a = (0.012 + rnd() * 0.022).toFixed(3);
    stops(b, [[0, dark ? `rgba(80,72,62,${a})` : `rgba(235,230,222,${a})`], [1, 'rgba(0,0,0,0)']]);
    x.fillStyle = b;
    for (const dy of [-H, 0, H]) x.fillRect(cx - r, cy - r + dy, 2 * r, 2 * r);   // seamless along v
  }
  // trowel arcs, very faint
  x.lineWidth = 1;
  for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(255,252,245,${(0.02 + rnd() * 0.03).toFixed(3)})`; x.beginPath(); x.arc(rnd() * W, rnd() * H, 40 + rnd() * 160, rnd() * 6, rnd() * 6 + 0.8); x.stroke(); }
  if (plain) { dither(x, W, H, 4, 3); return tex(c, { wrap: true, aniso: 8 }); }
  // the reflections: the white walls (a pale band near each wall) and the two light slits (soft streaks)
  [[X(-HALF + 0.55), 0.55], [X(HALF - 0.55), 0.55]].forEach(([cx, w]) => {
    const r = x.createLinearGradient(cx - w * k, 0, cx + w * k, 0);
    stops(r, [[0, 'rgba(240,238,232,0)'], [0.5, 'rgba(240,238,232,.22)'], [1, 'rgba(240,238,232,0)']]); x.fillStyle = r; x.fillRect(cx - w * k, 0, 2 * w * k, H);
  });
  [-SLIT_X, SLIT_X].forEach((s) => {
    const r = x.createLinearGradient(X(s - 0.35), 0, X(s + 0.35), 0);
    stops(r, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,.15)'], [1, 'rgba(255,255,255,0)']]); x.fillStyle = r; x.fillRect(X(s - 0.35), 0, 0.7 * k, H);
  });
  // occlusion along the walls
  const ao = x.createLinearGradient(0, 0, W, 0);
  stops(ao, [[0, 'rgba(60,52,44,.32)'], [0.045, 'rgba(60,52,44,0)'], [0.955, 'rgba(60,52,44,0)'], [1, 'rgba(60,52,44,.32)']]);
  x.fillStyle = ao; x.fillRect(0, 0, W, H);
  dither(x, W, H, 4, 3);
  return tex(c, { wrap: true, aniso: 8 });
}

/* the shade a frame casts on its mat, along the inner edge: dark at v = 1 (the frame), clear at v = 0 */
function innerShadowTexture() {
  const [c, x] = canvas(4, 64);
  const g = x.createLinearGradient(0, 0, 0, 64);
  stops(g, [[0, 'rgba(40,34,28,.32)'], [0.35, 'rgba(40,34,28,.1)'], [1, 'rgba(40,34,28,0)']]);
  x.fillStyle = g; x.fillRect(0, 0, 4, 64);
  return tex(c, { aniso: 1 });
}

/* soft dark blot (shadow of a frame on the wall, its reflection on the floor, the plinth's contact shadow) */
function blurTexture(round = false) {
  const [c, x] = canvas(128, 128);
  x.filter = 'blur(10px)';
  x.fillStyle = '#fff';
  if (round) { x.beginPath(); x.arc(64, 64, 34, 0, 7); x.fill(); } else x.fillRect(24, 24, 80, 80);
  return tex(c, { srgb: false, aniso: 1 });
}

/* the scallop of light a ceiling spot throws on the wall: a bright arc on top, fading downwards */
function scallopTexture() {
  const [c, x] = canvas(256, 256);
  x.save(); x.translate(128, 30); x.scale(1, 1.25);
  const g = x.createRadialGradient(0, 0, 0, 0, 30, 150);
  stops(g, [[0, 'rgba(255,253,248,1)'], [0.25, 'rgba(255,252,246,.8)'], [0.6, 'rgba(255,251,244,.3)'], [1, 'rgba(255,251,244,0)']]);
  x.fillStyle = g; x.fillRect(-128, -30, 256, 256); x.restore();
  return tex(c);
}

function fitFont(x, text, weight, max, width) {
  let s = max; do { x.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (x.measureText(text).width > width && s > 10);
  return s + 2;
}
function wrap(x, text, width) {
  const words = text.split(/\s+/), lines = []; let line = '';
  words.forEach((w) => { const t = line ? `${line} ${w}` : w; if (x.measureText(t).width > width && line) { lines.push(line); line = w; } else line = t; });
  if (line) lines.push(line);
  return lines;
}

/* the wall label beside each work: year in large, title, one line (the credit) */
function labelTexture({ year, title, line, sim, dark }) {
  const W = 600, H = 420, [c, x] = canvas(W, H), ink = dark ? '#ece9e3' : '#141414';
  x.fillStyle = dark ? '#1d1e23' : '#fbfaf8'; x.fillRect(0, 0, W, H);
  x.textBaseline = 'alphabetic'; x.fillStyle = ink;
  x.font = `600 104px ${FONT}`; x.fillText(year, 44, 136);
  x.font = `500 38px ${FONT}`;
  const tl = wrap(x, title, W - 88).slice(0, 3);
  tl.forEach((l, i) => x.fillText(l, 44, 206 + i * 48));
  let y = 206 + tl.length * 48 + 18;
  x.fillStyle = dark ? '#9d9a94' : '#5c5a56'; fitFont(x, line, 400, 26, W - 88); x.fillText(line, 44, y);
  if (sim) { y += 46; x.fillStyle = ink; x.font = `600 24px ${FONT}`; x.fillText('▸ Simulation à vivre', 44, y); }
  return tex(c);
}

/* black cut letters on the entrance wall (they stand 1 cm off it: a very soft shadow) */
function lettersTexture(lines, W, H, ink = '#111111') {
  const [c, x] = canvas(W, H);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const rows = lines.map(([text, weight, frac]) => ({ text, weight, size: fitFont(x, text, weight, Math.round(frac * H), W - 40) }));
  const tot = rows.reduce((t, r) => t + r.size * 1.18, 0);
  let y = (H - tot) / 2;
  rows.forEach((r) => {
    x.font = `${r.weight} ${r.size}px ${FONT}`; const cy = y + r.size * 0.59;
    if (ink === '#111111') { x.save(); x.filter = 'blur(5px)'; x.fillStyle = 'rgba(40,32,24,.22)'; x.fillText(r.text, W / 2 + 4, cy + 7); x.restore(); }
    x.fillStyle = ink; x.fillText(r.text, W / 2, cy);
    y += r.size * 1.18;
  });
  return tex(c, { aniso: 8 });
}

/* a small year engraved in the concrete, beside the inlaid line */
function yearTexture(text, major, ink = '#4b4842') {
  const [c, x] = canvas(256, 96);
  x.textBaseline = 'middle'; x.fillStyle = ink;
  x.font = `${major ? 600 : 500} ${major ? 64 : 54}px ${FONT}`; x.fillText(text, 8, 50);
  return tex(c, { aniso: 8 });
}

/* load an image of the cartel (WebP or SVG) into a texture ≤ 1024 px, in its own format */
function pictureTexture(src, ratio, bg = '#ffffff') {
  const w = ratio >= 1 ? 1024 : Math.round(1024 * ratio), h = ratio >= 1 ? Math.round(1024 / ratio) : 1024;
  const [c, x] = canvas(w, h);
  x.fillStyle = '#efeeea'; x.fillRect(0, 0, w, h);
  const t = tex(c, { aniso: 8 });
  const img = new Image(); img.decoding = 'async';
  img.onload = () => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h); t.needsUpdate = true; };
  img.src = src;
  return t;
}


/* ---------------- room 2 (projection room) and room 3 (white cube) ---------------- */
const DOOR_T = 0.3;
const VELVET = [[0, '#121317'], [0.06, '#17181d'], [0.3, '#1d1e24'], [0.7, '#23242b'], [0.95, '#202128'], [1, '#141519']];
const CUBE = [[0, '#c9ccd0'], [0.06, '#d5d8dc'], [0.25, '#dfe2e5'], [0.55, '#e6e8eb'], [0.85, '#eceef0'], [1, '#dde0e3']];

/* dark carpet: a fine, irregular pile */
function carpetTexture() {
  const W = 256, [c, x] = canvas(W, W);
  x.fillStyle = '#1c1d22'; x.fillRect(0, 0, W, W);
  seed = 13;
  for (let i = 0; i < 9000; i++) { const l = 18 + rnd() * 22; x.fillStyle = `rgba(${l + 10},${l + 10},${l + 16},.5)`; x.fillRect(rnd() * W, rnd() * W, 1, 1); }
  return tex(c, { wrap: true, aniso: 4 });
}
/* the skylight of the white cube: panes of cold light in a thin grey grid, darker along the walls */
function skylightTexture() {
  const W = 512, H = 512, [c, x] = canvas(W, H), k = W / (HALF * 2);
  x.fillStyle = '#f4f7fa'; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W, 0);
  stops(g, [[0, 'rgba(120,130,140,.35)'], [0.14, 'rgba(120,130,140,0)'], [0.86, 'rgba(120,130,140,0)'], [1, 'rgba(120,130,140,.35)']]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#b8bec5';
  for (let m = -HALF + 0.75; m < HALF; m += 1.4) x.fillRect((m + HALF) * k - 2, 0, 4, H);   // mullions along
  x.fillRect(0, 0, W, 5); x.fillRect(0, H / 2 - 2, W, 4);                                      // and across
  return tex(c, { wrap: true, aniso: 8 });
}
/* pale grey resin floor with a faint 1 m grid (the grid of the old room 3) */
function gridFloorTexture() {
  const W = 512, H = 512, [c, x] = canvas(W, H), k = W / (HALF * 2);
  x.fillStyle = '#cfd2d6'; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W, 0);
  stops(g, [[0, 'rgba(60,66,74,.3)'], [0.05, 'rgba(60,66,74,0)'], [0.3, 'rgba(255,255,255,.12)'], [0.5, 'rgba(255,255,255,0)'], [0.7, 'rgba(255,255,255,.12)'], [0.95, 'rgba(60,66,74,0)'], [1, 'rgba(60,66,74,.3)']]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(120,128,138,.35)';
  for (let m = -HALF + 0.5; m < HALF; m += 1) x.fillRect((m + HALF) * k - 1, 0, 2, H);
  for (let v = 0; v < H; v += H / 3) x.fillRect(0, v, W, 2);
  dither(x, W, H, 3, 5);
  return tex(c, { wrap: true, aniso: 8 });
}
/* the browser bar on top of a room-3 frame: three dots and the address */
function browserBarTexture(url) {
  const W = 1024, H = 72, [c, x] = canvas(W, H);
  x.fillStyle = '#e4e7eb'; x.fillRect(0, 0, W, H);
  ['#e3867f', '#e8c46f', '#7cc48a'].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(34 + i * 30, H / 2, 9, 0, 7); x.fill(); });
  x.fillStyle = '#ffffff'; x.beginPath(); if (x.roundRect) x.roundRect(140, 14, W - 180, H - 28, 22); else x.rect(140, 14, W - 180, H - 28); x.fill();
  x.fillStyle = '#4a5058'; x.textBaseline = 'middle'; fitFont(x, url, 400, 26, W - 240); x.fillText(url, 168, H / 2 + 1);
  return tex(c, { aniso: 8 });
}
/* gravitational-wave rings, projected on the floor */
function ringsTexture() {
  const [c, x] = canvas(512, 512);
  for (let i = 1; i <= 9; i++) {
    const r = i * 27; x.strokeStyle = `rgba(170,200,255,${(0.55 * (1 - i / 10)).toFixed(3)})`; x.lineWidth = 3;
    x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke();
  }
  return tex(c, { aniso: 4 });
}
/* cracks running out from the frame of the present wall: straight, angular fractures with a few forks (like broken
   plaster), in wall uv; fx, fy the frame centre, fw, fh its half size (uv) */
function crackTexture(aspect, fx, fy, fw, fh) {
  const W = 1024, H = Math.round(1024 / aspect), [c, x] = canvas(W, H);
  x.lineCap = 'round'; x.lineJoin = 'miter';
  seed = 61;
  const segs = [];
  const branch = (px, py, ang, n, w) => {
    const pts = [[px, py]];
    for (let i = 0; i < n; i++) {
      ang += (rnd() - 0.5) * 0.5; const step = 26 + rnd() * 40;
      px += Math.cos(ang) * step; py += Math.sin(ang) * step; pts.push([px, py]);
      if (rnd() < 0.18 && w > 1.2) branch(px, py, ang + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), Math.ceil(n * 0.5), w * 0.6);
    }
    segs.push({ pts, w });
  };
  for (let i = 0; i < 16; i++) {
    // from a point on the frame's edge, outwards
    const a = (i / 16) * Math.PI * 2 + (rnd() - 0.5) * 0.3, ca = Math.cos(a), sa = Math.sin(a);
    const k = Math.min(fw * W / Math.abs(ca || 1e-6), fh * H / Math.abs(sa || 1e-6));
    branch(fx * W + ca * k, fy * H + sa * k, a, 6 + Math.floor(rnd() * 6), 3);
  }
  // a light lip beside each dark fracture: the plaster splits
  segs.forEach(({ pts, w }) => {
    x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = w; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px + 1.5, py + 1.5) : x.moveTo(px + 1.5, py + 1.5))); x.stroke();
    x.strokeStyle = '#30343a'; x.lineWidth = w; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke();
  });
  return tex(c, { aniso: 4 });
}

/* additive cone of light, soft at its silhouette */
function coneMaterial(col, op) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uOp: { value: op }, uCol: { value: new THREE.Color(col) } },
    vertexShader: `varying float vV; varying float vF;
      void main(){ vV = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal);
        vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uOp; uniform vec3 uCol; varying float vV; varying float vF;
      void main(){ float a = uOp * pow(vF, 1.8) * (0.3 + 0.7 * vV); gl_FragColor = vec4(uCol * a, a); }`
  });
}

/* the particles of the present wall: each leaves the wall, flies towards and around the visitor, and fades */
function shardMaterial(scale) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uP: { value: 0 }, uScale: { value: scale } },
    vertexShader: `attribute vec3 aDir; attribute vec3 aCol; attribute float aDelay; attribute float aSize;
      uniform float uP, uScale; varying vec3 vCol; varying float vA;
      void main(){
        float t = clamp((uP - aDelay) / 0.55, 0.0, 1.0); float e = t * t;
        vec3 p = position + aDir * e * 11.0 + vec3(0.0, -0.4 * e * e, 0.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vCol = aCol; vA = smoothstep(0.0, 0.04, t) * (1.0 - smoothstep(0.55, 1.0, t)) * smoothstep(0.05, 0.6, -mv.z);
        gl_PointSize = min(aSize * uScale / max(0.05, -mv.z), 40.0);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vCol; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.12, d) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vCol, a); }`
  });
}

export function createGallery({ scene, mobile, reduce }) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const M = (o, op = 1) => new THREE.MeshBasicMaterial({ transparent: op < 1, opacity: op, ...o });
  const add = (geo, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const WH = CEIL - FLOOR;

  /* ----- the three rooms of the past, read from the HTML cartels (the content stays there) ----- */
  const R = [null];
  const items = [];
  let z = PORTAL_Z;
  for (let r = 1; r <= 3; r++) {
    const cards = [...document.querySelectorAll(`.r${r} .cartels > .cartel`)];
    const last = r === 3;
    const nSide = last ? cards.length - 1 : cards.length;
    const room = { r, start: z, first: z - 5.5, items: [] };
    room.lastSide = room.first - (nSide - 1) * GAP;
    if (!last) { room.end = room.lastSide - 8; room.sculpt = new THREE.Vector3(-1.7, r === 1 ? -0.12 : 0.1, room.end + 3); }
    else { room.narrow = room.lastSide - 3.5; room.end = room.wall = room.narrow - 8; room.HN = 2.2; room.sculpt = new THREE.Vector3(0, 1.7, (room.first + room.lastSide) / 2); }
    cards.forEach((c, k) => {
      const img = c.querySelector('.c-fig img');
      const ratio = img ? (+img.getAttribute('width') || 4) / (+img.getAttribute('height') || 3) : 4 / 3;
      const isHere = last && k === cards.length - 1;
      const L = isHere ? 2.2 : LONG;
      const pw = ratio >= 1 ? L : L * ratio, ph = ratio >= 1 ? L / ratio : L;
      const kind = isHere ? 'here' : r === 1 ? 'black' : r === 2 ? 'tv' : 'browser';
      const ow = kind === 'tv' ? pw + 0.1 : kind === 'browser' ? pw + 0.04 : pw + 2 * (MAT + FR);
      const oh = kind === 'tv' ? ph + 0.1 : kind === 'browser' ? ph + 0.04 + 0.13 : ph + 2 * (MAT + FR);
      const it = {
        r, k, kind, side: isHere ? 0 : (k % 2 === 0 ? 1 : -1), z: isHere ? room.wall : room.first - k * GAP,
        year: +c.dataset.year, ratio, pw, ph, ow, oh, src: img?.getAttribute('src'),
        title: c.dataset.plaque || c.querySelector('h3')?.textContent.replace(/\s*\(titre effacé\)/, '').replace(/\.$/, '').trim() || '',
        credit: c.querySelector('figcaption')?.textContent.trim() || c.querySelector('.c-date')?.textContent.trim() || '',
        url: `musee.wiki/${(c.querySelector('h3')?.textContent || '').replace(/[.…]/g, '').trim().replace(/\s+/g, '_')}`,
        sim: c.classList.contains('cartel-sim'), light: 0
      };
      room.items.push(it); items.push(it);
    });
    R[r] = room;
    z = room.end;
  }
  const r1 = R[1], r2 = R[2], r3 = R[3];

  /* ----- shared textures and materials ----- */
  const blot = blurTexture(), blotRound = blurTexture(true), scallop = scallopTexture();
  const room3Mats = [];   // dimmed in front of the present wall (silence: only its frame keeps the light)
  const keep3 = (m) => { m.userData.base = m.color.clone(); room3Mats.push(m); return m; };
  const M3 = (o, op) => keep3(M(o, op));
  const blackFrame = ['#262626', '#262626', '#3c3c3c', '#0b0b0b', '#1a1a1a', '#1a1a1a'].map((c) => M({ color: new THREE.Color(c) }));
  const tvFrame = ['#1b1b20', '#1b1b20', '#2e2e35', '#08080a', '#121216', '#121216'].map((c) => M({ color: new THREE.Color(c) }));
  const aluFrame = ['#a9aeb5', '#a9aeb5', '#d5d9de', '#7e848c', '#c2c7cd', '#c2c7cd'].map((c) => M3({ color: new THREE.Color(c) }));
  const matMat = M({ color: new THREE.Color('#f7f6f2') }), bevelMat = M({ color: new THREE.Color('#d9d6cf') });
  const innerMat = M({ map: innerShadowTexture(), transparent: true, depthWrite: false });
  const shadowMat = M({ map: blot, color: new THREE.Color('#2b241c'), depthWrite: false }, 0.34);
  const shadow3 = M3({ map: blot, color: new THREE.Color('#2a3038'), depthWrite: false }, 0.26);
  const labelShadow = M({ map: blot, color: new THREE.Color('#2b241c'), depthWrite: false }, 0.3);
  const cardEdge = M({ color: new THREE.Color('#cdcac4') }), cardEdgeDark = M({ color: new THREE.Color('#0c0c0f') });
  const trackMat = M({ color: new THREE.Color('#55534f') });
  const reflMat = M({ map: blot, color: new THREE.Color('#3b352d'), depthWrite: false }, 0.12);

  /* ----- a corridor: floor, two walls, ceiling ----- */
  function corridor(room, { wall, floor, ceil, floorRepeat = 6, ceilRepeat = 3, until }) {
    const z0 = room.start, z1 = until ?? room.end, len = z0 - z1, mid = (z0 + z1) / 2, flen = z0 - room.end, fmid = (z0 + room.end) / 2;
    [-1, 1].forEach((s) => { const w = add(new THREE.PlaneGeometry(len, WH), wall, s * HALF, (FLOOR + CEIL) / 2, mid); w.rotation.y = -s * Math.PI / 2; });
    const fm = floor; if (fm.map) fm.map.repeat.set(1, flen / floorRepeat);
    const f = add(new THREE.PlaneGeometry(HALF * 2, flen), fm, 0, FLOOR, fmid); f.rotation.x = -Math.PI / 2;
    const cm = ceil; if (cm.map) cm.map.repeat.set(1, flen / ceilRepeat);
    const ce = add(new THREE.PlaneGeometry(HALF * 2, flen), cm, 0, CEIL, fmid); ce.rotation.x = Math.PI / 2;
  }

  /* ----- a wall across the gallery, with a clean opening (no frame): its reveals show the wall's thickness ----- */
  function crossWall(z, { DW, DH, title, top = CEIL, face, reveal = '#d9d6d0', soffit = '#c9c6bf', ink }) {
    const T = DOOR_T, SW = 10;
    const g = new THREE.Group(); g.position.z = z; root.add(g);
    const sideW = SW - DW / 2;
    [-1, 1].forEach((s) => add(new THREE.PlaneGeometry(sideW, top - FLOOR), face, s * (DW / 2 + sideW / 2), (FLOOR + top) / 2, 0, g));
    const lm = face.clone(); lm.map = face.map.clone(); lm.map.needsUpdate = true;
    lm.map.repeat.set(1, (top - FLOOR - DH) / (top - FLOOR)); lm.map.offset.set(0, DH / (top - FLOOR));
    add(new THREE.PlaneGeometry(DW, top - FLOOR - DH), lm, 0, (FLOOR + DH + top) / 2, 0, g);
    const rv = M({ color: new THREE.Color(reveal) }), so = M({ color: new THREE.Color(soffit) });
    [-1, 1].forEach((s) => { const r = add(new THREE.PlaneGeometry(T, DH), rv, s * DW / 2, FLOOR + DH / 2, -T / 2, g); r.rotation.y = -s * Math.PI / 2; });
    const sf = add(new THREE.PlaneGeometry(DW, T), so, 0, FLOOR + DH, -T / 2, g); sf.rotation.x = Math.PI / 2;
    let letters = null;
    if (title) {
      const { lines, w, h, y } = title, cw = 2048, ch = Math.round(2048 * h / w);
      letters = add(new THREE.PlaneGeometry(w, h), M({ map: lettersTexture(lines, cw, ch, ink), transparent: true, depthWrite: false }), 0, y, 0.01, g);
      letters.renderOrder = 2; letters.userData = { lines, ink };
    }
    return { g, letters };
  }
  const walls = [];

  /* ===== room 1 · the white gallery ===== */
  corridor(r1, { wall: M({ map: wallTexture(WH) }), floor: M({ map: floorTexture() }), ceil: M({ map: ceilingTexture() }) });
  const hallTex = floorTexture(true); hallTex.repeat.set(3, 10 / 6);
  const hall = add(new THREE.PlaneGeometry(HALF * 6, 10), M({ map: hallTex }), 0, FLOOR - 0.002, PORTAL_Z + 5); hall.rotation.x = -Math.PI / 2;
  [-1, 1].forEach((s) => add(new THREE.BoxGeometry(0.018, 0.018, r1.start - r1.end - 0.4), trackMat, s * (HALF - 0.95), CEIL - 0.0125, (r1.start + r1.end) / 2));
  const titleW = mobile ? 2.3 : 3.4, titleH = titleW * 0.19;
  walls.push(crossWall(PORTAL_Z, { DW: 2.6, DH: 2.6, top: CEIL + 3, face: M({ map: facadeTexture(CEIL + 3 - FLOOR) }),
    title: { w: titleW, h: titleH, y: FLOOR + 2.6 + (mobile ? 0.62 : 0.14) + titleH / 2, lines: [['Salle 1 — 2006 → 2012', 600, 0.46], ['Le monde se connecte', 400, 0.3]] } }));
  walls.push(crossWall(r1.end, { DW: 2.2, DH: 2.75, face: M({ map: facadeTexture(WH) }),
    title: { w: 2.4, h: 0.22, y: FLOOR + 2.75 + 0.3, lines: [['Salle 2 — 2013 → 2019 · Écouter l’Univers', 500, 0.6]] } }));
  const cornerTex = edgeTexture();
  [-1, 1].forEach((s) => {
    const a = add(new THREE.PlaneGeometry(0.7, WH), M({ map: cornerTex, depthWrite: false }, 0.5), s * (HALF - 0.35), (FLOOR + CEIL) / 2, r1.end + 0.006); a.scale.x = s; a.renderOrder = 1;
    const b = add(new THREE.PlaneGeometry(0.7, WH), M({ map: cornerTex, depthWrite: false }, 0.5), s * (HALF - 0.006), (FLOOR + CEIL) / 2, r1.end + 0.35); b.rotation.y = -s * Math.PI / 2; b.scale.x = -1; b.renderOrder = 1;
  });
  {
    // the orrery on a white plinth, to the left of the way to room 2
    const O = r1.sculpt, PT = O.y - 0.5, PW = 0.62;
    const plinth = ['#dedbd5', '#dedbd5', '#f6f5f2', '#cfccc6', '#e9e7e3', '#e9e7e3'].map((c) => M({ color: new THREE.Color(c) }));
    add(new THREE.BoxGeometry(PW, PT - FLOOR, PW), plinth, O.x, (FLOOR + PT) / 2, O.z);
    const ct = add(new THREE.PlaneGeometry(PW * 2.2, PW * 2.2), M({ map: blot, color: new THREE.Color('#2b241c'), depthWrite: false }, 0.4), O.x, FLOOR + 0.003, O.z); ct.rotation.x = -Math.PI / 2; ct.renderOrder = 1;
    const pl = add(new THREE.PlaneGeometry(2.4, 2.4), M({ map: blotRound, color: new THREE.Color('#ffffff'), depthWrite: false }, 0.18), O.x, FLOOR + 0.004, O.z); pl.rotation.x = -Math.PI / 2; pl.renderOrder = 1;
  }

  /* ===== room 2 · the projection room: anthracite velvet, carpet with aisle lights, TVs on the walls ===== */
  corridor(r2, { wall: M({ map: wallTexture(WH, VELVET, { skirt: '#0a0a0c', aoA: 0.4, noise: 5 }) }), floor: M({ map: carpetTexture() }), floorRepeat: 1.4,
    ceil: M({ color: new THREE.Color('#0f1014') }) });
  walls.push(crossWall(r2.end, { DW: 2.2, DH: 2.75, face: M({ map: facadeTexture(WH, [[0, '#121317'], [0.1, '#1a1b20'], [0.5, '#22232a'], [1, '#1c1d23']], '#0a0a0c') }),
    reveal: '#e6e8eb', soffit: '#d9dce0', ink: '#d8d6d0',
    title: { w: 2.4, h: 0.22, y: FLOOR + 2.75 + 0.3, lines: [['Salle 3 — 2020 → 2026 · Le présent', 500, 0.6]] } }));
  {
    // the aisle lights along the carpet
    const dot = new THREE.PlaneGeometry(0.05, 0.05), dm = M({ color: new THREE.Color('#ffd49a') });
    const gm = M({ map: blotRound, color: new THREE.Color('#ffb860'), blending: THREE.AdditiveBlending, depthWrite: false }, 0.3), gg = new THREE.PlaneGeometry(0.7, 0.7);
    for (let zz = r2.start - 1; zz > r2.end + 0.5; zz -= 1.6) [-1, 1].forEach((s) => {
      const d = add(dot, dm, s * (HALF - 0.22), FLOOR + 0.004, zz); d.rotation.x = -Math.PI / 2;
      const gl = add(gg, gm, s * (HALF - 0.22), FLOOR + 0.005, zz); gl.rotation.x = -Math.PI / 2; gl.renderOrder = 1;
    });
  }
  // the projector at the back, its beam crossing the room down to the black holes; their waves roll on the floor
  const ringsMat = M({ map: ringsTexture(), blending: THREE.AdditiveBlending, depthWrite: false }, 0.6);
  ringsMat.map.center.set(0.5, 0.5);
  const rings = add(new THREE.PlaneGeometry(3.6, 3.6), ringsMat, r2.sculpt.x, FLOOR + 0.006, r2.sculpt.z); rings.rotation.x = -Math.PI / 2; rings.renderOrder = 1;
  {
    const src = new THREE.Vector3(1.6, CEIL - 0.35, r2.start - 1.6), dst = r2.sculpt.clone();
    add(new THREE.BoxGeometry(0.34, 0.24, 0.42), tvFrame, src.x, src.y + 0.05, src.z);
    const dir = dst.clone().sub(src), L = dir.length(); dir.normalize();
    const cone = add(new THREE.ConeGeometry(1.0, L, 40, 1, true), coneMaterial('#b9cdfa', 0.09), 0, 0, 0);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); cone.position.copy(src).addScaledVector(dir, L / 2); cone.renderOrder = 3;
  }

  /* ===== room 3 · the white cube: skylight, grid, aluminium browser frames; the corridor narrows to the present ===== */
  const cubeWall = M3({ map: wallTexture(WH, CUBE, { skirt: '#9aa1a8', aoA: 0.12 }) });
  corridor(r3, { wall: cubeWall, floor: M3({ map: gridFloorTexture() }), ceil: M3({ map: skylightTexture() }), until: r3.narrow });
  [-1, 1].forEach((s) => {
    // the narrowing walls (their normal turned towards the middle)
    const ax = s * HALF, az = r3.narrow, bx = s * r3.HN, bz = r3.wall, dx = bx - ax, dz = bz - az;
    const w = add(new THREE.PlaneGeometry(Math.hypot(dx, dz), WH), cubeWall, (ax + bx) / 2, (FLOOR + CEIL) / 2, (az + bz) / 2);
    w.rotation.y = Math.atan2(s * dz, -s * dx);
  });
  const hereIt0 = r3.items[r3.items.length - 1];
  const presentMat = M3({ map: facadeTexture(WH, [[0, '#c9ccd0'], [0.05, '#d6d9dd'], [0.3, '#e2e5e8'], [0.7, '#e9ebee'], [1, '#e2e5e8']], '#9aa1a8') });
  presentMat.transparent = true;
  const presentWall = add(new THREE.PlaneGeometry(r3.HN * 2 + 0.02, WH), presentMat, 0, (FLOOR + CEIL) / 2, r3.wall);
  const crackMat = new THREE.MeshBasicMaterial({ map: crackTexture((r3.HN * 2) / WH, 0.5, 1 - (FY + 0.05 - FLOOR) / WH, (hereIt0.ow / 2 + 0.03) / (r3.HN * 2), (hereIt0.oh / 2 + 0.03) / WH), transparent: true, depthWrite: false, opacity: 0 });
  const cracks = add(new THREE.PlaneGeometry(r3.HN * 2, WH), crackMat, 0, (FLOOR + CEIL) / 2, r3.wall + 0.004); cracks.renderOrder = 2;
  {
    const pl = add(new THREE.PlaneGeometry(3, 3), M3({ map: blotRound, color: new THREE.Color('#ffffff'), depthWrite: false }, 0.22), 0, FLOOR + 0.004, r3.sculpt.z); pl.rotation.x = -Math.PI / 2; pl.renderOrder = 1;
  }

  /* ----- the line in the floor: the visitor walks on time, through the three rooms ----- */
  const keys = [[2006, PORTAL_Z - 0.8]];
  [1, 2, 3].forEach((r) => {
    R[r].items.forEach((it) => keys.push([it.year, it.kind === 'here' ? it.z + 1.2 : it.z]));
    if (r < 3) keys.push([r === 1 ? 2013 : 2020, R[r].end - 1.4]);
  });
  const zOf = (y) => {
    for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) { const [y0, z0] = keys[i - 1], [y1, z1] = keys[i]; return lerp(z0, z1, (y - y0) / (y1 - y0 || 1)); }
    return keys[keys.length - 1][1];
  };
  const LX = 0.62, yearMeshes = [];
  const inks = { 1: '#57534c', 2: '#8d909a', 3: '#5b636d' };
  [1, 2, 3].forEach((r) => {
    const room = R[r], lm = M({ color: new THREE.Color(inks[r]), depthWrite: false }, 0.85);
    if (r === 3) keep3(lm);
    const a = room.start - 0.4, b = room.end + 0.6;
    const fl = add(new THREE.PlaneGeometry(0.012, a - b), lm, LX, FLOOR + 0.003, (a + b) / 2); fl.rotation.x = -Math.PI / 2; fl.renderOrder = 1;
    for (let y = [0, 2006, 2013, 2020][r]; y <= [0, 2012, 2019, 2026][r]; y++) {
      const zz = zOf(y), major = y === 2006 || y === 2013 || y === 2020 || y === 2026;
      if (zz > a || zz < b) continue;
      const tk = add(new THREE.PlaneGeometry(major ? 0.12 : 0.07, 0.012), lm, LX, FLOOR + 0.003, zz); tk.rotation.x = -Math.PI / 2; tk.renderOrder = 1;
      const ym = M({ map: yearTexture(String(y), major, inks[r]), transparent: true, depthWrite: false }, 0.9);
      if (r === 3) keep3(ym);
      const lab = add(new THREE.PlaneGeometry(0.4, 0.15), ym, LX + 0.075 + 0.2, FLOOR + 0.003, zz - 0.04); lab.rotation.x = -Math.PI / 2; lab.renderOrder = 1;
      yearMeshes.push({ ym, y, major, ink: inks[r] });
    }
  });

  /* ----- the works ----- */
  items.forEach((it) => {
    const g = new THREE.Group();
    if (it.kind === 'here') g.position.set(0, FY + 0.05, it.z + 0.006);
    else { g.position.set(it.side * (HALF - 0.005), FY, it.z); g.rotation.y = -it.side * Math.PI / 2; }
    root.add(g); it.group = g;
    const dark = it.r === 2;
    // the light on the wall: a scallop from a ceiling spot (rooms 1 and 3), the glow of the screen (room 2)
    it.haloMat = dark ? M({ map: blotRound, color: new THREE.Color('#7f9fe0'), blending: THREE.AdditiveBlending, depthWrite: false }, 0.3)
      : M({ map: scallop, transparent: true, depthWrite: false }, 0.7);
    const halo = dark ? add(new THREE.PlaneGeometry(it.ow * 1.9, it.oh * 2.4), it.haloMat, 0, 0, 0.002, g)
      : add(new THREE.PlaneGeometry(it.ow * 1.8, 3.2), it.haloMat, 0, it.oh / 2 - 0.97, 0.002, g);
    halo.renderOrder = 1;
    const bar = (w, h, d, mats, x, y) => add(new THREE.BoxGeometry(w, h, d), mats, x, y, d / 2, g);
    const four = (fr, fd, mats) => {
      bar(it.ow, fr, fd, mats, 0, it.oh / 2 - fr / 2); bar(it.ow, fr, fd, mats, 0, -it.oh / 2 + fr / 2);
      bar(fr, it.oh - 2 * fr, fd, mats, -it.ow / 2 + fr / 2, 0); bar(fr, it.oh - 2 * fr, fd, mats, it.ow / 2 - fr / 2, 0);
    };
    if (it.kind === 'black' || it.kind === 'here') {
      const sh = add(new THREE.PlaneGeometry(it.ow * 1.32, it.oh * 1.32), it.r === 3 ? shadow3 : shadowMat, 0.03, -0.07, 0.004, g); sh.renderOrder = 2;
      four(FR, FD, blackFrame);
      const iw = it.ow - 2 * FR, ih = it.oh - 2 * FR, MZ = 0.014;
      add(new THREE.PlaneGeometry(iw, ih), matMat, 0, 0, MZ, g);
      const ish = add(new THREE.PlaneGeometry(iw, 0.07), innerMat, 0, ih / 2 - 0.035, MZ + 0.0004, g); ish.renderOrder = 2;
      [-1, 1].forEach((sx) => { const e = add(new THREE.PlaneGeometry(ih, 0.035), innerMat, sx * (iw / 2 - 0.0175), 0, MZ + 0.0004, g); e.rotation.z = sx * Math.PI / 2; e.renderOrder = 2; });
      add(new THREE.PlaneGeometry(it.pw + 0.012, it.ph + 0.012), bevelMat, 0, 0, MZ + 0.0008, g);
      add(new THREE.PlaneGeometry(it.pw, it.ph), it.picMat = M({ map: pictureTexture(it.src, it.ratio) }), 0, 0, MZ + 0.0012, g);
    } else if (it.kind === 'tv') {
      // a flat TV: a thin black bezel in volume, the screen glowing slightly
      four(0.05, 0.06, tvFrame);
      add(new THREE.PlaneGeometry(it.ow - 0.1, it.oh - 0.1), M({ color: new THREE.Color('#050507') }), 0, 0, 0.03, g);
      add(new THREE.PlaneGeometry(it.pw, it.ph), it.picMat = M({ map: pictureTexture(it.src, it.ratio) }), 0, 0, 0.031, g);
    } else {
      // a browser window in a thin aluminium frame, lit from behind
      const back = add(new THREE.PlaneGeometry(it.ow * 1.5, it.oh * 1.6), M3({ map: blotRound, color: new THREE.Color('#ffffff'), depthWrite: false }, 0.55), 0, 0, 0.003, g); back.renderOrder = 1;
      const sh = add(new THREE.PlaneGeometry(it.ow * 1.25, it.oh * 1.25), shadow3, 0.02, -0.05, 0.004, g); sh.renderOrder = 2;
      four(0.02, 0.03, aluFrame);
      add(new THREE.PlaneGeometry(it.ow - 0.04, 0.13), M3({ map: browserBarTexture(it.url) }), 0, it.oh / 2 - 0.02 - 0.065, 0.016, g);
      add(new THREE.PlaneGeometry(it.pw, it.ph), it.picMat = M({ map: pictureTexture(it.src, it.ratio) }), 0, -0.065, 0.016, g);
    }
    // the wall label, on the right of the work (not for the present: its cartel says it all)
    if (it.kind !== 'here') {
      it.labelMat = M({ map: labelTexture({ year: String(Math.floor(it.year)), title: it.title, line: it.credit, sim: it.sim, dark }) });
      if (it.r === 3) keep3(it.labelMat);
      const lx = it.ow / 2 + 0.24 + 0.15, ly = -0.2;
      if (!dark) { const ls = add(new THREE.PlaneGeometry(0.36, 0.27), labelShadow, lx + 0.006, ly - 0.012, 0.0008, g); ls.renderOrder = 2; }
      add(new THREE.BoxGeometry(0.3, 0.21, 0.003), dark ? cardEdgeDark : cardEdge, lx, ly, 0.0015, g);
      add(new THREE.PlaneGeometry(0.3, 0.21), it.labelMat, lx, ly, 0.0031, g);
    }
    if (it.r === 1) {
      const rf = add(new THREE.PlaneGeometry(it.ow * 0.9, 0.9), reflMat, 0, 0, 0, root);
      rf.rotation.x = -Math.PI / 2; rf.position.set(it.side * (HALF - 0.5), FLOOR + 0.002, it.z); rf.rotation.z = Math.PI / 2; rf.renderOrder = 1;
      const spot = add(new THREE.CylinderGeometry(0.045, 0.035, 0.16, 16), trackMat, it.side * (HALF - 0.95), CEIL - 0.1, it.z + 0.35);
      spot.rotation.z = it.side * 0.7; spot.rotation.x = 0.25;
    }
  });
  root.updateMatrixWorld(true);
  items.forEach((it) => {
    it.corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => it.group.localToWorld(new THREE.Vector3(a * it.ow / 2, b * it.oh / 2, it.kind === 'tv' ? 0.06 : FD)));
  });
  const hereIt = r3.items[r3.items.length - 1];

  // the canvas texts again once Lexend is ready (the first ones may have used the fallback font)
  document.fonts?.load(`600 64px ${FONT}`).then(() => {
    items.forEach((it) => { if (!it.labelMat) return; it.labelMat.map.dispose(); it.labelMat.map = labelTexture({ year: String(Math.floor(it.year)), title: it.title, line: it.credit, sim: it.sim, dark: it.r === 2 }); });
    walls.forEach((w) => { if (!w.letters) return; const m = w.letters.material, img = m.map.image; m.map.dispose(); m.map = lettersTexture(w.letters.userData.lines, img.width, img.height, w.letters.userData.ink); });
    yearMeshes.forEach((o) => { o.ym.map.dispose(); o.ym.map = yearTexture(String(o.y), o.major, o.ink); });
  }).catch(() => {});

  /* ----- the present wall breaking: particles sampled on its surface and on its frame; the dotted line beyond ----- */
  const shards = new THREE.Group(); shards.visible = false; scene.add(shards);
  const pxScale = innerHeight * Math.min(1.5, devicePixelRatio || 1) * 0.02;
  function cloudOf(n, sample, seedN) {
    seed = seedN;
    const pos = new Float32Array(n * 3), dir = new Float32Array(n * 3), col = new Float32Array(n * 3), del = new Float32Array(n), size = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = sample();
      pos.set(s.p, i * 3); col.set(s.c, i * 3);
      const dx = s.p[0] * 0.25 + (rnd() - 0.5) * 0.9, dy = s.p[1] * 0.22 + (rnd() - 0.5) * 0.7, sp = 0.6 + rnd() * 0.7;
      const l = Math.hypot(dx, dy, 1); dir.set([dx / l * sp, dy / l * sp, 1 / l * sp], i * 3);
      del[i] = s.d; size[i] = 0.9 + rnd() * 1.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
    geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aDelay', new THREE.BufferAttribute(del, 1)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const pts = new THREE.Points(geo, shardMaterial(pxScale)); pts.frustumCulled = false; shards.add(pts);
    return pts;
  }
  const hx = hereIt.ow / 2, hy0 = FY + 0.05, hh = hereIt.oh / 2;
  const wallPts = cloudOf(mobile ? 6000 : 12000, () => {
    let x, y; do { x = (rnd() - 0.5) * r3.HN * 2; y = FLOOR + rnd() * WH; } while (Math.abs(x) < hx && Math.abs(y - hy0) < hh);
    const l = 0.8 + 0.12 * (y - FLOOR) / WH + (rnd() - 0.5) * 0.06;
    const dist = Math.hypot(x / r3.HN, (y - hy0) / (WH / 2));
    return { p: [x, y, r3.wall + 0.02], c: [l * 0.97, l * 0.98, l], d: clamp(dist * 0.3 + rnd() * 0.08, 0, 0.45) };
  }, 71);
  const framePts = cloudOf(mobile ? 2200 : 4000, () => {
    const x = (rnd() - 0.5) * hx * 2, y = hy0 + (rnd() - 0.5) * hh * 2;
    const edge = Math.abs(x) > hx - 0.05 || Math.abs(y - hy0) > hh - 0.05, accent = rnd() < 0.12;
    const c = edge ? [0.16, 0.16, 0.17] : accent ? [1, 0.7, 0.48] : [0.93, 0.93, 0.92];
    return { p: [x, y, r3.wall + 0.06], c, d: rnd() * 0.25 };
  }, 83);
  const dotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#dfe6ff'), transparent: true, opacity: 0, depthWrite: false });
  const dotGeo = new THREE.PlaneGeometry(0.05, 0.05);

  /* ===== the future: a museum without walls, beyond the broken wall (rooms 4 and 5) ===== */
  const future = new THREE.Group(); future.visible = false; scene.add(future);
  const FM = (o, op = 1) => new THREE.MeshBasicMaterial({ transparent: op < 1, opacity: op, ...o });
  const C4 = new THREE.Vector3(0, 0.5, r3.wall - 25);                 // the tree of light, centre of the spiral
  const Z5 = r3.wall - 46;                                             // where the fog begins
  const futureCards = (r) => [...document.querySelectorAll(`.r${r} .cartels > .cartel`)];
  R[4] = { r: 4, items: [], sculpt: C4, start: r3.wall, end: Z5 };
  R[5] = { r: 5, items: [], start: Z5, sculpt: new THREE.Vector3(0, 0.8, Z5 - 22) };
  const DAMAGE = [0, 0.05, 0.6, 0.86];   // 2038, 2041: readable · 2043: badly damaged · 2046: almost gone (rule of room 5)
  futureCards(4).forEach((c, k) => {
    const img = c.querySelector('.c-fig img'), ratio = img ? (+img.getAttribute('width') || 16) / (+img.getAttribute('height') || 10) : 1.6;
    const pw = 1.7, ph = pw / ratio, ow = pw + 0.28, oh = ph + 0.28;
    const ang = (25 + k * 82) * D2R, rad = 5.4 - k * 0.45, y = -0.25 + k * 0.3;
    R[4].items.push({ r: 4, k, kind: 'glass', ang, rad, pos: new THREE.Vector3(C4.x + Math.sin(ang) * rad, y, C4.z + Math.cos(ang) * rad), ratio, pw, ph, ow, oh, src: img?.getAttribute('src'), light: 0 });
  });
  futureCards(5).forEach((c, k) => {
    const img = c.querySelector('.c-fig img'), ratio = img ? (+img.getAttribute('width') || 16) / (+img.getAttribute('height') || 10) : 1.6;
    const pw = 1.6, ph = pw / ratio, ow = pw + 0.36, oh = ph + 0.5;
    const side = k % 2 === 0 ? 1 : -1;
    R[5].items.push({ r: 5, k, kind: 'fragment', side, pos: new THREE.Vector3(side * 1.3, -0.1 + (k % 2) * 0.35, Z5 - 6 - k * 6.5), ratio, pw, ph, ow, oh, src: img?.getAttribute('src'), damage: DAMAGE[k] ?? 0.9, year: c.dataset.year, light: 0 });
  });
  R[5].end = R[5].items[R[5].items.length - 1].pos.z - 8;
  items.push(...R[4].items, ...R[5].items);

  // the glass floor: a mint grid on dark glass, lost at the horizon (it lets the night show through), then breaking up
  const glassMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uCam: { value: new THREE.Vector3() }, uZ5: { value: Z5 }, uOp: { value: 1 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uCam; uniform float uZ5, uOp; varying vec3 vW;
      float line(float x, float w){ float f = abs(fract(x) - 0.5); return smoothstep(0.5 - w, 0.5, f); }
      void main(){
        vec2 p = vW.xz; float d = distance(p, uCam.xz);
        float g = max(line(p.x + 0.5, 0.012), line(p.y + 0.5, 0.012));
        float g5 = max(line(p.x * 0.2 + 0.5, 0.006), line(p.y * 0.2 + 0.5, 0.006));
        float far = 1.0 - smoothstep(14.0, 60.0, d);
        float near5 = 1.0 - smoothstep(uZ5 + 4.0, uZ5 - 10.0, vW.z);          // into the fog, the floor comes apart
        vec3 col = mix(vec3(0.03, 0.12, 0.1), vec3(0.75, 1.0, 0.86), g * 0.8 + g5 * 0.4);
        float a = (0.42 + 0.5 * g + 0.3 * g5) * far * near5 * uOp;
        gl_FragColor = vec4(col, a); }`
  });
  const glass = add(new THREE.PlaneGeometry(160, 160), glassMat, C4.x, FLOOR, C4.z - 20, future); glass.rotation.x = -Math.PI / 2; glass.renderOrder = 1;
  // a soft mint pool of light under the tree
  const pool4 = add(new THREE.PlaneGeometry(9, 9), FM({ map: blotRound, color: new THREE.Color('#9dffcf'), blending: THREE.AdditiveBlending, depthWrite: false }, 0.35), C4.x, FLOOR + 0.01, C4.z, future);
  pool4.rotation.x = -Math.PI / 2; pool4.renderOrder = 2;

  // the glass panels (the « augmented reality » cartels), facing out of the spiral; the picture floats in the glass
  R[4].items.forEach((it) => {
    const g = new THREE.Group(); g.position.copy(it.pos); g.rotation.y = it.ang; future.add(g); it.group = g;
    it.haloMat = FM({ map: blotRound, color: new THREE.Color('#7dffc4'), blending: THREE.AdditiveBlending, depthWrite: false }, 0.25);
    add(new THREE.PlaneGeometry(it.ow * 2, it.oh * 2.2), it.haloMat, 0, 0, -0.03, g).renderOrder = 2;
    add(new THREE.PlaneGeometry(it.ow, it.oh), FM({ color: new THREE.Color('#a8f0d4'), depthWrite: false, side: THREE.DoubleSide }, 0.13), 0, 0, 0, g).renderOrder = 3;
    const edge = FM({ color: new THREE.Color('#d8ffe9') }), e = 0.012;
    [[0, it.oh / 2, it.ow, e], [0, -it.oh / 2, it.ow, e], [-it.ow / 2, 0, e, it.oh], [it.ow / 2, 0, e, it.oh]].forEach(([x, y, w, h]) => add(new THREE.BoxGeometry(w, h, 0.02), edge, x, y, 0, g));
    // the corner marks of the glasses
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
      add(new THREE.PlaneGeometry(0.14, 0.02), edge, sx * (it.ow / 2 - 0.1), sy * (it.oh / 2 - 0.06), 0.012, g);
      add(new THREE.PlaneGeometry(0.02, 0.14), edge, sx * (it.ow / 2 - 0.06), sy * (it.oh / 2 - 0.1), 0.012, g);
    });
    it.picMat = FM({ map: pictureTexture(it.src, it.ratio, '#0d2a21'), depthWrite: false }, 0.94);
    add(new THREE.PlaneGeometry(it.pw, it.ph), it.picMat, 0, 0, 0.01, g).renderOrder = 4;
  });

  // the fog room: dust where the floor was, torn fragments of memory drifting
  const dustN = mobile ? 2500 : 5000, dpos = new Float32Array(dustN * 3);
  seed = 97;
  for (let i = 0; i < dustN; i++) dpos.set([(rnd() - 0.5) * 16, FLOOR + rnd() * rnd() * 2.5, Z5 + 6 - rnd() * 44], i * 3);
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dustMat = new THREE.PointsMaterial({ color: new THREE.Color('#9aa0a8'), size: 0.035, transparent: true, opacity: 0.7, depthWrite: false });
  const dust = new THREE.Points(dustGeo, dustMat); future.add(dust);
  function fragmentTexture(it) {
    const W = 1024, H = Math.round(W * it.oh / it.ow), [c, x] = canvas(W, H), t = tex(c, { aniso: 8 });
    seed = 140 + it.k * 7;
    // a torn sheet: jagged outline
    const pts = [], jag = (n, f) => { for (let i = 0; i <= n; i++) pts.push(f(i / n, (rnd() - 0.5) * 18)); };
    jag(24, (u, j) => [16 + u * (W - 32), 16 + j]); jag(14, (u, j) => [W - 16 + j, 16 + u * (H - 32)]);
    jag(24, (u, j) => [W - 16 - u * (W - 32), H - 16 + j]); jag(14, (u, j) => [16 + j, H - 16 - u * (H - 32)]);
    const draw = (img) => {
      x.clearRect(0, 0, W, H);
      x.save(); x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); x.clip();
      x.fillStyle = '#f7f5f0'; x.fillRect(0, 0, W, H);
      const m = 0.09 * W, iw = W - 2 * m, ih = iw / it.ratio;
      if (img) { x.globalAlpha = 1 - it.damage * 0.5; x.drawImage(img, m, m, iw, ih); x.globalAlpha = 1; }
      x.fillStyle = '#4d535e'; x.font = `600 ${Math.round(H * 0.07)}px ${FONT}`; x.textBaseline = 'middle';
      x.fillText(String(Math.floor(+it.year)), m, m + ih + (H - m - ih) / 2);
      x.restore();
      // the memory wears away: holes, a wash of white
      x.globalCompositeOperation = 'destination-out';
      seed = 190 + it.k;
      for (let i = 0; i < it.damage * 90; i++) {
        const cx = rnd() * W, cy = rnd() * H, r = 20 + rnd() * 120 * it.damage, gr = x.createRadialGradient(cx, cy, 0, cx, cy, r);
        stops(gr, [[0, 'rgba(0,0,0,.9)'], [1, 'rgba(0,0,0,0)']]); x.fillStyle = gr; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      }
      x.globalCompositeOperation = 'source-over';
      if (it.damage > 0.3) { x.fillStyle = `rgba(250,250,250,${(it.damage * 0.55).toFixed(2)})`; x.globalCompositeOperation = 'source-atop'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
      t.needsUpdate = true;
    };
    draw(null);
    if (it.src) { const img = new Image(); img.decoding = 'async'; img.onload = () => draw(img); img.src = it.src; }
    return t;
  }
  R[5].items.forEach((it) => {
    const g = new THREE.Group(); g.position.copy(it.pos); g.rotation.set(0, -it.side * 0.12, (it.k % 2 ? 1 : -1) * 0.03); future.add(g); it.group = g;
    it.base = it.pos.clone();
    it.haloMat = FM({ map: blot, color: new THREE.Color('#6b707a'), depthWrite: false }, 0.12);
    add(new THREE.PlaneGeometry(it.ow * 1.2, it.oh * 1.2), it.haloMat, 0.04, -0.06, -0.02, g).renderOrder = 2;
    it.picMat = FM({ map: fragmentTexture(it), transparent: true, depthWrite: false, side: THREE.DoubleSide }, 1);
    add(new THREE.PlaneGeometry(it.ow, it.oh), it.picMat, 0, 0, 0, g).renderOrder = 3;
  });
  future.updateMatrixWorld(true);
  const cornersOf = (it) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => it.group.localToWorld(new THREE.Vector3(a * it.ow / 2, b * it.oh / 2, 0.01)));
  [...R[4].items, ...R[5].items].forEach((it) => { it.corners = cornersOf(it); });
  // the time line goes on, dotted, through the future
  for (let zz = r3.wall - 0.6; zz > R[5].end; zz -= 0.5) { const d = add(dotGeo, dotMat, LX, FLOOR + 0.004, zz, future); d.rotation.x = -Math.PI / 2; }

  /* the reduced-motion cross-fade, and the white flash into the gallery: a veil in front of everything */
  const veilMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { uOp: { value: 0 } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform float uOp; void main(){ gl_FragColor = vec4(0.955, 0.95, 0.94, uOp); }'
  });
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), veilMat); veil.frustumCulled = false; veil.renderOrder = 100; scene.add(veil); veil.visible = false;

  // the haze of each room (pale in the white rooms, dark in the projection room), mixed at the doors
  const fog = new THREE.FogExp2(new THREE.Color('#e7e5e0'), 0.02);
  const FOGS = { 1: [new THREE.Color('#e7e5e0'), 0.02], 2: [new THREE.Color('#0c0d11'), 0.03], 3: [new THREE.Color('#eef1f4'), 0.018], 4: [new THREE.Color('#1d4537'), 0.016], 5: [new THREE.Color('#e9eaec'), 0.05] };

  /* ----- the walk: a line of stops (nodes) through the three rooms ----- */
  let P = null, nodes = [], futFirst = 1e9;
  function framing(aspect) {
    P = mobile
      ? { fov: 60, theta: 78, yaw: 74, fracH: 0.25, fracW: 0.74, aim: [-0.08, 0.45] }
      : { fov: 48, theta: 83, yaw: 84, fracH: 0.36, fracW: 0.46, aim: [0.3, 0.04] };
    const tv = Math.tan(P.fov / 2 * D2R), th = tv * aspect;
    const s = Math.sin(P.theta * D2R), c = Math.cos(P.theta * D2R);
    nodes = [{ x: 0, z: ENTRY_Z, yaw: 0 }];
    for (let r = 1; r <= 3; r++) {
      const room = R[r];
      if (r > 1) { room.doorNode = nodes.length; nodes.push({ x: 0, z: room.start - 1.4, yaw: 0 }); }
      room.firstNode = nodes.length;
      room.items.forEach((it) => {
        if (it.kind === 'here') {
          // the only frontal stop of the visit
          const d = Math.max(it.oh / (P.fracH * 2 * tv), it.ow / (P.fracW * 2 * th));
          nodes.push({ x: 0, z: it.z + Math.min(d, r3.narrow - r3.wall + 2), yaw: 0, it, side: 0 });
          return;
        }
        const d = Math.max(it.oh / (P.fracH * 2 * tv), it.ow * s / (P.fracW * 2 * th));
        const x = clamp(it.side * HALF - it.side * d * s, -HALF + 0.45, HALF - 0.45);
        nodes.push({ x, z: it.z + d * c, yaw: it.side * P.yaw, it, side: it.side });
      });
      room.lastNode = nodes.length - 1;
      if (r < 3) {
        // a last look at the room's own work (its cloud), on the left of the way out
        const S = room.sculpt, ex = 1.0, dz = 4.6;
        room.endNode = nodes.length; nodes.push({ x: ex, z: S.z + dz, yaw: -Math.atan2(ex - S.x, dz) / D2R * 0.8 });
      }
    }
    // the future: beyond the broken wall, around the tree of light (each stop faces its panel), then into the fog
    const R4 = R[4], R5 = R[5];
    const frontal = (it) => Math.max(it.oh / (P.fracH * 2 * tv), it.ow / (P.fracW * 2 * th));
    R4.doorNode = r3.beyondNode = nodes.length; nodes.push({ x: 0, z: r3.wall - 7, yaw: 0, fut: true });
    R4.firstNode = nodes.length;
    R4.items.forEach((it) => {
      const d = frontal(it) * 1.15, rr = it.rad + d;
      nodes.push({ x: C4.x + Math.sin(it.ang) * rr, z: C4.z + Math.cos(it.ang) * rr, head: it.ang, it, side: it.k % 2 === 0 ? 1 : -1, fut: true });
    });
    R4.lastNode = nodes.length - 1;
    R5.doorNode = nodes.length; nodes.push({ x: 0, z: Z5 + 2, yaw: 0, fut: true });
    R5.firstNode = nodes.length;
    R5.items.forEach((it) => {
      const d = frontal(it), x = it.pos.x * 0.45, z = it.pos.z + d;
      nodes.push({ x, z, head: Math.atan2(-(it.pos.x - x), -(it.pos.z - z)), it, side: it.side, fut: true });
    });
    R5.lastNode = nodes.length - 1;
    R5.endNode = nodes.length; nodes.push({ x: 0, z: R5.items[R5.items.length - 1].pos.z - 5, yaw: 0, fut: true });
    futFirst = R4.doorNode;
  }
  framing(innerWidth / innerHeight);

  const v = new THREE.Vector3();
  let lastNow = performance.now(), focus = null, lastKey = null, veilT = -1, aimS = null, wasShown = false;

  /* the work on show lands in the free part of the screen that main.js gives (gs.aim(r, k), CSS px): a zoom scales it
     to fit, a lens shift moves it there. The target eases (Pli's bubble opening or closing), not from one work to the next. */
  function frameOn(it, node, gs, camera, W, H, f, dt) {
    const Rr = gs.aim ? gs.aim(it.r, it.k) : null;
    let tgt;
    if (Rr) {
      const toX = (x) => x / innerWidth * 2 - 1, toY = (y) => 1 - y / innerHeight * 2;
      tgt = { cx: (toX(Rr.l) + toX(Rr.r)) / 2, cy: (toY(Rr.t) + toY(Rr.b)) / 2, w: toX(Rr.r) - toX(Rr.l), h: toY(Rr.t) - toY(Rr.b) };
    } else tgt = { cx: (node.side || 1) * P.aim[0], cy: P.aim[1], w: 0, h: 0 };
    if (!aimS || aimS.it !== it || reduce) aimS = { it, ...tgt };
    else { const e = 1 - Math.exp(-dt * 7); for (const key of ['cx', 'cy', 'w', 'h']) aimS[key] += (tgt[key] - aimS[key]) * e; }
    let l = 9, r = -9, b = 9, t = -9;
    it.corners.forEach((c) => { v.copy(c).project(camera); l = Math.min(l, v.x); r = Math.max(r, v.x); b = Math.min(b, v.y); t = Math.max(t, v.y); });
    let zoom = 1;
    if (aimS.w > 0) zoom = clamp(Math.min(aimS.w / (r - l), aimS.h / (t - b)), 0.3, 2.4);
    zoom = lerp(1, zoom, f);
    camera.zoom = zoom; camera.updateProjectionMatrix();
    const cx = (l + r) / 2 * zoom, cy = (t + b) / 2 * zoom;
    camera.setViewOffset(W, H, (cx - aimS.cx) / 2 * W * f, -(cy - aimS.cy) / 2 * H * f, W, H);
  }

  /* gs: { t: 'dive' | 'room' | 'pass' | other, r, from, d, intro, pos, q }. g: how much the clouds hang as the rooms'
     works; drive: the gallery holds the camera. */
  function presence(gs) {
    if (gs.t === 'dive') return { g: reduce ? (gs.d >= 0.5 ? 1 : 0) : smooth(0.62, 0.9, gs.d), drive: false };
    if (gs.t === 'room' && gs.r <= 5) return { g: 1, drive: true };
    if (gs.t === 'pass' && gs.from <= 4) return { g: 1, drive: true };
    // leaving room 5: everything goes white, then the exit (the scene takes the camera back under the white)
    if (gs.t === 'out') return { g: gs.q < 0.5 ? 1 : 0, drive: gs.q < 0.5 };
    return { g: 0, drive: false };
  }
  // where the visitor is along the line of nodes
  function pathU(gs) {
    if (gs.t === 'room') {
      const room = R[gs.r], prev = gs.r === 1 ? 0 : room.doorNode;
      if (gs.intro < 1) return reduce ? (gs.intro < 0.5 ? prev : room.firstNode) : lerp(prev, room.firstNode, smooth(0, 1, gs.intro));
      return room.firstNode + (reduce ? Math.round(gs.pos) : gs.pos);
    }
    if (gs.t === 'pass' && gs.from <= 2) {
      const room = R[gs.from], next = R[gs.from + 1];
      if (reduce) return gs.q < 0.5 ? room.endNode : next.doorNode;
      return gs.q < 0.5 ? lerp(room.lastNode, room.endNode, smooth(0, 0.5, gs.q)) : lerp(room.endNode, next.doorNode, smooth(0.5, 1, gs.q));
    }
    if (gs.t === 'pass' && gs.from === 3) return reduce ? (gs.q < 0.5 ? r3.lastNode : R[4].doorNode) : lerp(r3.lastNode, R[4].doorNode, smooth(0.3, 0.95, gs.q));
    if (gs.t === 'pass' && gs.from === 4) return reduce ? (gs.q < 0.5 ? R[4].lastNode : R[5].doorNode) : lerp(R[4].lastNode, R[5].doorNode, smooth(0, 1, gs.q));
    if (gs.t === 'out') return reduce ? R[5].lastNode : lerp(R[5].lastNode, R[5].endNode, smooth(0, 0.5, gs.q));
    return 0;
  }

  const fogCol = new THREE.Color();
  function pose(gs, camera, W, H) {
    const now = performance.now(), dt = Math.min(0.1, (now - lastNow) / 1000); lastNow = now;
    const pr = presence(gs);
    let fov = OLD_FOV, f = 0, nodeAt = null;
    camera.clearViewOffset(); camera.zoom = 1;
    if (gs.t === 'dive') fov = lerp(OLD_FOV, P.fov, reduce ? (gs.d >= 0.5 ? 1 : 0) : smooth(0.6, 0.92, gs.d));
    if (pr.drive) {
      const u = pathU(gs);
      const i = clamp(Math.floor(u), 0, nodes.length - 2), t = clamp(u - i);
      const A = nodes[i], B = nodes[i + 1];
      const n = Math.round(u); nodeAt = nodes[n];
      if (nodeAt.yaw || nodeAt.it) f = reduce ? 1 : 1 - smooth(0.06, 0.42, Math.abs(u - n));
      if (reduce && nodeAt.fut && !nodeAt.it) f = 0;
      const te = reduce ? t : smooth(0, 1, t) * 0.35 + t * 0.65;
      camera.position.set(lerp(A.x, B.x, te), 0, lerp(A.z, B.z, te));
      let base = 0;
      if (u > futFirst - 0.6) {
        const at = (w) => { const j = clamp(Math.floor(w), 0, nodes.length - 2), s2 = clamp(w - j), e2 = smooth(0, 1, s2) * 0.35 + s2 * 0.65; return [lerp(nodes[j].x, nodes[j + 1].x, e2), lerp(nodes[j].z, nodes[j + 1].z, e2)]; };
        const a = at(u), b = at(Math.min(nodes.length - 1, u + 0.6));
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-3) base = lerpAngle(0, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), smooth(futFirst - 0.6, futFirst, u));
      }
      const head = nodeAt.head ?? -nodeAt.yaw * D2R;
      camera.rotation.set(0, lerpAngle(base, head, f), 0);
      fov = P.fov;
      camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (nodeAt.it && f > 0) frameOn(nodeAt.it, nodeAt, gs, camera, W, H, f, dt);
      else aimS = null;
      if (reduce) { const key = String(u); if (lastKey !== null && key !== lastKey) veilT = now; lastKey = key; }
    } else lastKey = null;
    // the gallery shows while it holds the camera (and from the white flash at the end of the dive); once the visitor
    // has gone through the broken wall, it is behind him
    const cz = pr.drive ? camera.position.z : ENTRY_Z;
    const q3 = gs.t === 'pass' && gs.from === 3 ? gs.q : 0;
    const breakP = reduce ? 0 : clamp((q3 - 0.28) / 0.47);
    root.visible = gs.t === 'dive' ? pr.g >= 0.5 : pr.drive && cz > r3.wall - 0.3;
    future.visible = pr.drive && (cz < r3.wall + 0.5 || breakP > 0);
    if (reduce && root.visible !== wasShown) veilT = now;
    wasShown = root.visible;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    focus = f > 0.9 && nodeAt?.it ? nodeAt.it : null;

    // the haze of the room the visitor is in (mixed at the doors; the night garden after the wall; the fog thickens)
    let wa = 1, wb = 1, wd = 0;
    if (cz < r1.end + 1.5) { wa = 1; wb = 2; wd = smooth(r1.end + 1.5, r1.end - 1.5, cz); }
    if (cz < r2.end + 1.5) { wa = 2; wb = 3; wd = smooth(r2.end + 1.5, r2.end - 1.5, cz); }
    if (cz < r3.wall + 0.5) { wa = 3; wb = 4; wd = smooth(r3.wall + 0.5, r3.wall - 6, cz); }
    if (cz < Z5 + 8) { wa = 4; wb = 5; wd = smooth(Z5 + 8, Z5 - 4, cz); }
    fogCol.copy(FOGS[wa][0]).lerp(FOGS[wb][0], wd); fog.color.copy(fogCol); fog.density = lerp(FOGS[wa][1], FOGS[wb][1], wd);
    if (wb === 5) fog.density *= 1 + 0.9 * smooth(Z5, R[5].end, cz);
    scene.fog = root.visible || future.visible ? fog : null;
    const darkOf = (r) => (r === 2 || r === 4 ? 1 : 0), inkOf = (r) => (r === 1 || r === 3 ? 1 : 0);
    const dark = lerp(darkOf(wa), darkOf(wb), wd), ink = lerp(inkOf(wa), inkOf(wb), wd);
    glassMat.uniforms.uCam.value.copy(camera.position);

    // the works are all lit; the one on show a little more (its light comes up in 300 ms)
    items.forEach((it) => {
      const want = it === focus ? 1 : 0;
      it.light = reduce ? want : clamp(it.light + Math.sign(want - it.light) * dt / 0.3);
      const e = smooth(0, 1, it.light);
      it.picMat.color.setScalar(it.r === 2 ? lerp(0.82, 1, e) : lerp(0.9, 1, e));
      it.haloMat.opacity = it.r === 2 ? lerp(0.18, 0.42, e) : it.r === 4 ? lerp(0.16, 0.4, e) : it.r === 5 ? 0.12 : lerp(0.7, 1, e);
    });
    // the fragments of memory drift (slowly; not in reduced motion)
    if (future.visible) R[5].items.forEach((it) => {
      if (!reduce) { const t = now / 1000; it.group.position.y = it.base.y + Math.sin(t * 0.45 + it.k * 1.7) * 0.05; it.group.rotation.z = (it.k % 2 ? 1 : -1) * 0.03 + Math.sin(t * 0.3 + it.k) * 0.02; }
      it.group.updateMatrixWorld(); it.corners = cornersOf(it);
    });
    // the last memory dissolves into the white
    const qo = gs.t === 'out' ? gs.q : 0, lastFrag = R[5].items[R[5].items.length - 1];
    lastFrag.picMat.opacity = 1 - smooth(0.05, 0.4, qo);
    dustMat.opacity = 0.7 * (1 - smooth(0.1, 0.45, qo));
    if (!reduce) ringsMat.map.rotation = now / 9000;

    // in front of the present: silence, only its frame keeps the light; then the wall cracks and breaks
    const hereF = q3 > 0 ? 1 : nodeAt?.it === hereIt ? f : 0;
    const dim = lerp(1, 0.45, smooth(0, 1, hereF));
    room3Mats.forEach((m) => m.color.copy(m.userData.base).multiplyScalar(dim));
    hereIt.haloMat.opacity = 1;
    const crackP = reduce ? 0 : smooth(0.04, 0.3, q3);
    crackMat.opacity = crackP * (1 - smooth(0.02, 0.35, breakP));
    presentWall.visible = breakP < 0.35; presentMat.opacity = 1 - smooth(0.02, 0.35, breakP);
    hereIt.group.visible = breakP < 0.42;
    shards.visible = breakP > 0 && breakP < 1;
    wallPts.material.uniforms.uP.value = breakP;
    framePts.material.uniforms.uP.value = clamp((breakP - 0.38) / 0.62);
    dotMat.opacity = 0.75 * (cz < r3.wall ? 1 : smooth(0.05, 0.3, breakP));

    let vo = gs.t === 'dive' && !reduce ? 1 - smooth(0, 0.5, Math.abs(pr.g - 0.5)) : 0;
    if (gs.t === 'out') vo = reduce ? 0 : qo < 0.5 ? smooth(0.15, 0.5, qo) : 1 - smooth(0.5, 0.9, qo);
    if (veilT >= 0) { const k = (now - veilT) / 450; vo = Math.max(vo, 1 - clamp(k)); if (k >= 1) veilT = -1; }
    veilMat.uniforms.uOp.value = vo; veil.visible = vo > 0.001;
    return { g: pr.g, drive: pr.drive, ink: pr.g * ink, dark };
  }

  return {
    pose, framing,
    orrery: r1.sculpt, oldFov: OLD_FOV,
    /* the cloud of room r hangs here as the room's work (world position and scale), or null */
    sculpture(r) { return r >= 1 && r <= 5 ? { p: R[r].sculpt, sc: [0, 0.2, 0.26, 0.34, 1.4, 1.2][r] } : null; },
    get count() { return items.length; },
    /* where the work on show is on screen (for the checks): { x, y, w, h, r, k } in CSS px, or null */
    frameRect(camera, W, H) {
      if (!focus) return null;
      let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
      focus.corners.forEach((c) => {
        v.copy(c).project(camera);
        const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
        l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
      });
      return { x: l, y: t, w: r - l, h: b - t, k: focus.k, r: focus.r };
    }
  };
}
