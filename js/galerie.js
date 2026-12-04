/* Mission F · the museum becomes a gallery.
   F1b: room 1 is a white contemporary gallery. The visitor walks along it at eye height (1.6 m); the news hang on the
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
function wallTexture(H) {
  const PX = 1024, [c, x] = canvas(8, PX), k = PX / H, Y = (m) => PX - m * k;   // m: metres above the floor
  const g = x.createLinearGradient(0, PX, 0, 0);
  stops(g, [[0, '#c6c2bb'], [0.06, '#d1cec8'], [0.22, '#d8d5d0'], [0.5, '#dddbd6'], [0.82, '#e4e2de'], [0.95, '#e2e0dc'], [1, '#d0cec9']]);
  x.fillStyle = g; x.fillRect(0, 0, 8, PX);
  // occlusion at the foot of the wall (the last 30 cm), then the skirting's shadow (4 cm)
  const ao = x.createLinearGradient(0, Y(0.3), 0, Y(0));
  stops(ao, [[0, 'rgba(70,60,50,0)'], [1, 'rgba(70,60,50,.16)']]);
  x.fillStyle = ao; x.fillRect(0, Y(0.3), 8, 0.3 * k);
  x.fillStyle = '#a19c94'; x.fillRect(0, Y(0.035), 8, 0.035 * k);
  x.fillStyle = 'rgba(60,52,44,.35)'; x.fillRect(0, Y(0.04), 8, 0.006 * k);
  // occlusion under the ceiling
  const at = x.createLinearGradient(0, Y(H), 0, Y(H - 0.35));
  stops(at, [[0, 'rgba(80,72,64,.14)'], [1, 'rgba(80,72,64,0)']]);
  x.fillStyle = at; x.fillRect(0, 0, 8, 0.35 * k);
  dither(x, 8, PX, 2.4, 1);
  const t = tex(c, { aniso: 1 }); t.magFilter = THREE.LinearFilter;
  return t;
}

/* the same wall, seen across (the entrance wall, the end wall) */
function facadeTexture(H) {
  const [c, x] = canvas(8, 1024), k = 1024 / H;
  const g = x.createLinearGradient(0, 1024, 0, 0);
  stops(g, [[0, '#cfcbc4'], [0.03, '#dbd8d2'], [0.12, '#e4e2dd'], [0.3, '#ebe9e5'], [0.5, '#f1f0ec'], [1, '#eeede9']]);
  x.fillStyle = g; x.fillRect(0, 0, 8, 1024);
  const ao = x.createLinearGradient(0, 1024 - 0.3 * k, 0, 1024);
  stops(ao, [[0, 'rgba(70,60,50,0)'], [1, 'rgba(70,60,50,.14)']]);
  x.fillStyle = ao; x.fillRect(0, 1024 - 0.3 * k, 8, 0.3 * k);
  x.fillStyle = '#a19c94'; x.fillRect(0, 1024 - 0.035 * k, 8, 0.035 * k);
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
function labelTexture({ year, title, line, sim }) {
  const W = 600, H = 420, [c, x] = canvas(W, H);
  x.fillStyle = '#fbfaf8'; x.fillRect(0, 0, W, H);
  x.textBaseline = 'alphabetic'; x.fillStyle = '#141414';
  x.font = `600 104px ${FONT}`; x.fillText(year, 44, 136);
  x.font = `500 38px ${FONT}`;
  const tl = wrap(x, title, W - 88).slice(0, 3);
  tl.forEach((l, i) => x.fillText(l, 44, 206 + i * 48));
  let y = 206 + tl.length * 48 + 18;
  x.fillStyle = '#5c5a56'; fitFont(x, line, 400, 26, W - 88); x.fillText(line, 44, y);
  if (sim) { y += 46; x.fillStyle = '#141414'; x.font = `600 24px ${FONT}`; x.fillText('▸ Simulation à vivre', 44, y); }
  return tex(c);
}

/* black cut letters on the entrance wall (they stand 1 cm off it: a very soft shadow) */
function lettersTexture(lines, W, H) {
  const [c, x] = canvas(W, H);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const rows = lines.map(([text, weight, frac]) => ({ text, weight, size: fitFont(x, text, weight, Math.round(frac * H), W - 40) }));
  const tot = rows.reduce((t, r) => t + r.size * 1.18, 0);
  let y = (H - tot) / 2;
  rows.forEach((r) => {
    x.font = `${r.weight} ${r.size}px ${FONT}`; const cy = y + r.size * 0.59;
    x.save(); x.filter = 'blur(5px)'; x.fillStyle = 'rgba(40,32,24,.22)'; x.fillText(r.text, W / 2 + 4, cy + 7); x.restore();
    x.fillStyle = '#111111'; x.fillText(r.text, W / 2, cy);
    y += r.size * 1.18;
  });
  return tex(c, { aniso: 8 });
}

/* a small year engraved in the concrete, beside the inlaid line */
function yearTexture(text, major) {
  const [c, x] = canvas(256, 96);
  x.textBaseline = 'middle'; x.fillStyle = '#4b4842';
  x.font = `${major ? 600 : 500} ${major ? 64 : 54}px ${FONT}`; x.fillText(text, 8, 50);
  return tex(c, { aniso: 8 });
}

/* load an image of the cartel (WebP or SVG) into a texture ≤ 1024 px, in its own format */
function pictureTexture(src, ratio) {
  const w = ratio >= 1 ? 1024 : Math.round(1024 * ratio), h = ratio >= 1 ? Math.round(1024 / ratio) : 1024;
  const [c, x] = canvas(w, h);
  x.fillStyle = '#efeeea'; x.fillRect(0, 0, w, h);
  const t = tex(c, { aniso: 8 });
  const img = new Image(); img.decoding = 'async';
  img.onload = () => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h); t.needsUpdate = true; };
  img.src = src;
  return t;
}

export function createGallery({ scene, mobile, reduce }) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const mats = [];   // every material: faded together with the gallery (op = its own opacity)
  const M = (o, op = 1) => { const m = new THREE.MeshBasicMaterial({ transparent: op < 1, opacity: op, ...o }); mats.push(m); return m; };
  const add = (geo, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  /* ----- room 1 data, read from the HTML cartels (the content stays there) ----- */
  const cards = [...document.querySelectorAll('.r1 .cartels > .cartel')];
  const N = cards.length;
  const END_Z = FIRST_Z - (N - 1) * GAP - 5.5;
  const LEN = PORTAL_Z - END_Z;
  const items = cards.map((c, k) => {
    const img = c.querySelector('.c-fig img');
    const ratio = img ? (+img.getAttribute('width') || 4) / (+img.getAttribute('height') || 3) : 4 / 3;
    const pw = ratio >= 1 ? LONG : LONG * ratio, ph = ratio >= 1 ? LONG / ratio : LONG;
    return {
      k, side: k % 2 === 0 ? 1 : -1, z: FIRST_Z - k * GAP, year: +c.dataset.year, ratio, pw, ph,
      ow: pw + 2 * (MAT + FR), oh: ph + 2 * (MAT + FR),
      src: img?.getAttribute('src'),
      title: c.dataset.plaque || c.querySelector('h3')?.textContent.replace(/\s*\(titre effacé\)/, '').replace(/\.$/, '').trim() || '',
      credit: c.querySelector('figcaption')?.textContent.trim() || c.querySelector('.c-date')?.textContent.trim() || '',
      sim: c.classList.contains('cartel-sim'), light: 0
    };
  });
  // years ↔ depth along the gallery (the line in the floor)
  const keys = [[2006, PORTAL_Z - 0.8], ...items.map((it) => [it.year, it.z]), [2013, END_Z + 1.2]];
  const zOf = (y) => {
    for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) { const [y0, z0] = keys[i - 1], [y1, z1] = keys[i]; return lerp(z0, z1, (y - y0) / (y1 - y0 || 1)); }
    return keys[keys.length - 1][1];
  };

  /* ----- materials ----- */
  const wallMat = M({ map: wallTexture(CEIL - FLOOR) });
  const floorTex = floorTexture(); floorTex.repeat.set(1, LEN / 6);
  const floorMat = M({ map: floorTex });
  const ceilMat = M({ map: ceilingTexture() });
  const blackMat = M({ color: new THREE.Color('#151515') });
  const matMat = M({ color: new THREE.Color('#f7f6f2') });
  const bevelMat = M({ color: new THREE.Color('#d9d6cf') });
  const trackMat = M({ color: new THREE.Color('#55534f') });
  const blot = blurTexture(), blotRound = blurTexture(true), scallop = scallopTexture();

  /* ----- the gallery ----- */
  const midZ = (PORTAL_Z + END_Z) / 2, WH = CEIL - FLOOR;
  const wallGeo = new THREE.PlaneGeometry(LEN, WH);
  const wl = add(wallGeo, wallMat, -HALF, (FLOOR + CEIL) / 2, midZ); wl.rotation.y = Math.PI / 2;
  const wr = add(wallGeo, wallMat, HALF, (FLOOR + CEIL) / 2, midZ); wr.rotation.y = -Math.PI / 2;
  const floor = add(new THREE.PlaneGeometry(HALF * 2, LEN), floorMat, 0, FLOOR, midZ); floor.rotation.x = -Math.PI / 2;
  // in front of the entrance wall the same concrete goes on, wider (the hall)
  const hallTex = floorTexture(true); hallTex.repeat.set(3, 10 / 6);
  const hall = add(new THREE.PlaneGeometry(HALF * 6, 10), M({ map: hallTex }), 0, FLOOR - 0.002, PORTAL_Z + 5); hall.rotation.x = -Math.PI / 2;
  const ceil = add(new THREE.PlaneGeometry(HALF * 2, LEN), ceilMat, 0, CEIL, midZ); ceil.rotation.x = Math.PI / 2;
  // the two picture-light tracks, close to the walls, under the ceiling
  [-1, 1].forEach((s) => add(new THREE.BoxGeometry(0.018, 0.018, LEN - 0.4), trackMat, s * (HALF - 0.95), CEIL - 0.0125, midZ));

  /* ----- a wall across the gallery, with a clean opening (no frame): its reveals show the wall's thickness ----- */
  const facadeMat = M({ map: facadeTexture(CEIL + 3 - FLOOR) });
  function crossWall(z, { DW, DH, title, glow }) {
    const T = 0.3, SW = 10, top = CEIL + 3;
    const g = new THREE.Group(); g.position.z = z; root.add(g);
    const sideW = SW - DW / 2;
    [-1, 1].forEach((s) => add(new THREE.PlaneGeometry(sideW, top - FLOOR), facadeMat, s * (DW / 2 + sideW / 2), (FLOOR + top) / 2, 0, g));
    // above the opening: the same wall (its texture cut to the same heights)
    const lm = M({ map: facadeMat.map.clone() }); lm.map.needsUpdate = true;
    lm.map.repeat.set(1, (top - FLOOR - DH) / (top - FLOOR)); lm.map.offset.set(0, DH / (top - FLOOR));
    add(new THREE.PlaneGeometry(DW, top - FLOOR - DH), lm, 0, (FLOOR + DH + top) / 2, 0, g);
    // the reveals (a touch darker: they face sideways) and the soffit
    const rv = M({ color: new THREE.Color('#d9d6d0') }), so = M({ color: new THREE.Color('#c9c6bf') });
    [-1, 1].forEach((s) => { const r = add(new THREE.PlaneGeometry(T, DH), rv, s * DW / 2, FLOOR + DH / 2, -T / 2, g); r.rotation.y = -s * Math.PI / 2; });
    const sf = add(new THREE.PlaneGeometry(DW, T), so, 0, FLOOR + DH, -T / 2, g); sf.rotation.x = Math.PI / 2;
    let letters = null;
    if (title) {
      const { lines, w, h, y } = title, cw = 2048, ch = Math.round(2048 * h / w);
      letters = add(new THREE.PlaneGeometry(w, h), M({ map: lettersTexture(lines, cw, ch), transparent: true, depthWrite: false }), 0, y, 0.01, g);
      letters.renderOrder = 2; letters.userData.lines = lines;
    }
    if (glow) {
      // beyond the opening: light (the next room), and its spill on the floor in front of it
      add(new THREE.PlaneGeometry(DW + 0.6, DH + 0.6), M({ color: new THREE.Color('#fffefb'), fog: false }), 0, FLOOR + DH / 2, -T - 0.4, g);
      const sp = add(new THREE.PlaneGeometry(DW * 1.5, 2.6), M({ map: blotRound, color: new THREE.Color('#ffffff'), depthWrite: false }, 0.35), 0, FLOOR + 0.004, 0.9, g);
      sp.rotation.x = -Math.PI / 2; sp.renderOrder = 1;
    }
    return { g, letters };
  }
  const titleW = mobile ? 2.3 : 3.4, titleH = titleW * 0.19;
  const entrance = crossWall(PORTAL_Z, {
    DW: 2.6, DH: 2.6,
    title: { w: titleW, h: titleH, y: FLOOR + 2.6 + (mobile ? 0.62 : 0.14) + titleH / 2, lines: [['Salle 1 — 2006 → 2012', 600, 0.46], ['Le monde se connecte', 400, 0.3]] }
  });
  const exitWall = crossWall(END_Z, {
    DW: 2.2, DH: 2.75, glow: true,
    title: { w: 2.4, h: 0.22, y: FLOOR + 2.75 + 0.3, lines: [['Salle 2 — 2013 → 2019 · Écouter l’Univers', 500, 0.6]] }
  });
  // soft occlusion in the two far corners (end wall / long walls)
  const cornerTex = edgeTexture();
  [-1, 1].forEach((s) => {
    const a = add(new THREE.PlaneGeometry(0.7, WH), M({ map: cornerTex, depthWrite: false }, 0.5), s * (HALF - 0.35), (FLOOR + CEIL) / 2, END_Z + 0.006);
    a.scale.x = s; a.renderOrder = 1;
    const b = add(new THREE.PlaneGeometry(0.7, WH), M({ map: cornerTex, depthWrite: false }, 0.5), s * (HALF - 0.006), (FLOOR + CEIL) / 2, END_Z + 0.35);
    b.rotation.y = -s * Math.PI / 2; b.scale.x = -1; b.renderOrder = 1;
  });

  /* ----- the line in the floor: the visitor walks on time ----- */
  const LX = 0.62;                       // a little to the right of the middle: not under the eyes
  const lineMat = M({ color: new THREE.Color('#57534c'), depthWrite: false }, 0.85);
  const fz0 = PORTAL_Z - 0.3, fz1 = END_Z + 0.6;
  const fl = add(new THREE.PlaneGeometry(0.012, fz0 - fz1), lineMat, LX, FLOOR + 0.003, (fz0 + fz1) / 2); fl.rotation.x = -Math.PI / 2; fl.renderOrder = 1;
  const yearMeshes = [];
  for (let y = 2006; y <= 2013; y++) {
    const z = zOf(y), major = y === 2006 || y === 2012;
    const tk = add(new THREE.PlaneGeometry(major ? 0.12 : 0.07, 0.012), lineMat, LX, FLOOR + 0.003, z); tk.rotation.x = -Math.PI / 2; tk.renderOrder = 1;
    const ym = M({ map: yearTexture(String(y), major), transparent: true, depthWrite: false }, 0.9);
    const lab = add(new THREE.PlaneGeometry(0.4, 0.15), ym, LX + 0.075 + 0.2, FLOOR + 0.003, z - 0.04); lab.rotation.x = -Math.PI / 2; lab.renderOrder = 1;
    yearMeshes.push({ ym, y, major });
  }

  /* ----- the works ----- */
  const shadowMat = M({ map: blot, color: new THREE.Color('#2b241c'), depthWrite: false }, 0.34);
  const reflMat = M({ map: blot, color: new THREE.Color('#3b352d'), depthWrite: false }, 0.12);
  const labelShadow = M({ map: blot, color: new THREE.Color('#2b241c'), depthWrite: false }, 0.3);
  const cardEdge = M({ color: new THREE.Color('#cdcac4') });
  // the frame's faces: front, the top face catches the light, the bottom one is in shade
  const frameMats = ['#262626', '#262626', '#3c3c3c', '#0b0b0b', '#1a1a1a', '#1a1a1a'].map((c) => M({ color: new THREE.Color(c) }));
  const innerMat = M({ map: innerShadowTexture(), transparent: true, depthWrite: false });
  items.forEach((it) => {
    const g = new THREE.Group();
    g.position.set(it.side * (HALF - 0.005), FY, it.z); g.rotation.y = -it.side * Math.PI / 2; root.add(g);
    it.group = g;
    // the light from the ceiling spot (painted on the wall)
    it.haloMat = new THREE.MeshBasicMaterial({ map: scallop, transparent: true, depthWrite: false, opacity: 0 });
    const halo = add(new THREE.PlaneGeometry(it.ow * 1.8, 3.2), it.haloMat, 0, it.oh / 2 - 0.97, 0.002, g); halo.renderOrder = 1;
    // the frame's soft shadow, cast down and slightly to the side
    const sh = add(new THREE.PlaneGeometry(it.ow * 1.32, it.oh * 1.32), shadowMat, 0.03, -0.07, 0.004, g); sh.renderOrder = 2;
    // a real black frame: four bars in volume (4.5 cm deep, clean corners), lit from above (each face its own shade)
    const top = new THREE.BoxGeometry(it.ow, FR, FD), side = new THREE.BoxGeometry(FR, it.oh - 2 * FR, FD);
    add(top, frameMats, 0, it.oh / 2 - FR / 2, FD / 2, g);
    add(top, frameMats, 0, -it.oh / 2 + FR / 2, FD / 2, g);
    add(side, frameMats, -it.ow / 2 + FR / 2, 0, FD / 2, g);
    add(side, frameMats, it.ow / 2 - FR / 2, 0, FD / 2, g);
    // the wide white mat, recessed in the frame, the picture centred in it; the frame's shade on the mat (top, sides)
    const iw = it.ow - 2 * FR, ih = it.oh - 2 * FR, MZ = 0.014;
    add(new THREE.PlaneGeometry(iw, ih), matMat, 0, 0, MZ, g);
    const ish = add(new THREE.PlaneGeometry(iw, 0.07), innerMat, 0, ih / 2 - 0.035, MZ + 0.0004, g); ish.renderOrder = 2;
    [-1, 1].forEach((sx) => { const e = add(new THREE.PlaneGeometry(ih, 0.035), innerMat, sx * (iw / 2 - 0.0175), 0, MZ + 0.0004, g); e.rotation.z = sx * Math.PI / 2; e.renderOrder = 2; });
    add(new THREE.PlaneGeometry(it.pw + 0.012, it.ph + 0.012), bevelMat, 0, 0, MZ + 0.0008, g);
    it.picMat = M({ map: pictureTexture(it.src, it.ratio) });
    add(new THREE.PlaneGeometry(it.pw, it.ph), it.picMat, 0, 0, MZ + 0.0012, g);
    // the wall label, on the right of the work, at eye level
    it.labelMat = M({ map: labelTexture({ year: String(Math.floor(it.year)), title: it.title, line: it.credit, sim: it.sim }) });
    const lx = it.ow / 2 + 0.24 + 0.15, ly = -0.2;
    // a card 3 mm thick, glued flat on the wall, its small shadow just under it
    const ls = add(new THREE.PlaneGeometry(0.36, 0.27), labelShadow, lx + 0.006, ly - 0.012, 0.0008, g); ls.renderOrder = 2;
    add(new THREE.BoxGeometry(0.3, 0.21, 0.003), cardEdge, lx, ly, 0.0015, g);
    add(new THREE.PlaneGeometry(0.3, 0.21), it.labelMat, lx, ly, 0.0031, g);
    // its reflection in the waxed floor
    const rf = add(new THREE.PlaneGeometry(it.ow * 0.9, 0.9), reflMat, 0, 0, 0, root);
    rf.rotation.x = -Math.PI / 2; rf.position.set(it.side * (HALF - 0.5), FLOOR + 0.002, it.z); rf.rotation.z = Math.PI / 2; rf.renderOrder = 1;
    // the spot on the track
    const sx = it.side * (HALF - 0.95);
    const spot = add(new THREE.CylinderGeometry(0.045, 0.035, 0.16, 16), trackMat, sx, CEIL - 0.1, it.z + 0.35);
    spot.rotation.z = it.side * 0.7; spot.rotation.x = 0.25;
  });
  root.updateMatrixWorld(true);
  items.forEach((it) => {
    it.center = it.group.localToWorld(new THREE.Vector3(0, 0, 0.04));
    it.corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => it.group.localToWorld(new THREE.Vector3(a * it.ow / 2, b * it.oh / 2, FD)));
  });

  // the canvas texts again once Lexend is ready (the first ones may have used the fallback font)
  document.fonts?.load(`600 64px ${FONT}`).then(() => {
    items.forEach((it) => { it.labelMat.map.dispose(); it.labelMat.map = labelTexture({ year: String(Math.floor(it.year)), title: it.title, line: it.credit, sim: it.sim }); });
    [entrance, exitWall].forEach((w) => { if (!w.letters) return; const m = w.letters.material, img = m.map.image; m.map.dispose(); m.map = lettersTexture(w.letters.userData.lines, img.width, img.height); });
    yearMeshes.forEach((o) => { o.ym.map.dispose(); o.ym.map = yearTexture(String(o.y), o.major); });
  }).catch(() => {});

  /* ----- the far end: the orrery on a white plinth, lit ----- */
  const ORRERY = new THREE.Vector3(0, -0.12, END_Z + 2.6);
  const PT = ORRERY.y - 0.5, PW = 0.62;
  const plinthMats = ['#dedbd5', '#dedbd5', '#f6f5f2', '#cfccc6', '#e9e7e3', '#e9e7e3'].map((c) => M({ color: new THREE.Color(c) }));
  add(new THREE.BoxGeometry(PW, PT - FLOOR, PW), plinthMats, 0, (FLOOR + PT) / 2, ORRERY.z);
  const contact = add(new THREE.PlaneGeometry(PW * 2.2, PW * 2.2), M({ map: blot, color: new THREE.Color('#2b241c'), depthWrite: false }, 0.4), 0, FLOOR + 0.003, ORRERY.z); contact.rotation.x = -Math.PI / 2; contact.renderOrder = 1;
  const pool = add(new THREE.PlaneGeometry(2.4, 2.4), M({ map: blotRound, color: new THREE.Color('#ffffff'), depthWrite: false }, 0.18), 0, FLOOR + 0.004, ORRERY.z); pool.rotation.x = -Math.PI / 2; pool.renderOrder = 1;

  /* the reduced-motion cross-fade: a pale veil in front of everything */
  const veilMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { uOp: { value: 0 } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform float uOp; void main(){ gl_FragColor = vec4(0.955, 0.95, 0.94, uOp); }'
  });
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), veilMat); veil.frustumCulled = false; veil.renderOrder = 100; scene.add(veil); veil.visible = false;

  // a pale haze in the distance (the white gallery seems to go on)
  const fog = new THREE.FogExp2(new THREE.Color('#e7e5e0'), 0.02);

  /* ----- the walk ----- */
  const OW = items[0]?.ow ?? 2.4, OH = items[0]?.oh ?? 1.9;
  let P = null, stations = [];
  function framing(aspect) {
    // mobile layout (cartel below): the work in the upper part; desktop: beside the cartel
    P = mobile
      ? { fov: 60, theta: 68, yaw: 60, fracH: 0.25, fracW: 0.74, aim: [-0.08, 0.45] }
      : { fov: 48, theta: 78, yaw: 76, fracH: 0.36, fracW: 0.46, aim: [0.3, 0.04] };
    const tv = Math.tan(P.fov / 2 * D2R), th = tv * aspect;
    stations = [{ x: 0, z: ENTRY_Z, yaw: 0, k: -1 }];
    items.forEach((it) => {
      const s = Math.sin(P.theta * D2R), c = Math.cos(P.theta * D2R);
      const r = Math.max(OH / (P.fracH * 2 * tv), OW * s / (P.fracW * 2 * th));
      const x = clamp(it.side * HALF - it.side * r * s, -HALF + 0.45, HALF - 0.45);
      stations.push({ x, z: it.z + r * c, yaw: it.side * P.yaw, k: it.k, side: it.side });
    });
    stations.push({ x: 0, z: ORRERY.z + 6.2, yaw: 0, k: -1 });
  }
  framing(innerWidth / innerHeight);

  const v = new THREE.Vector3();
  let lastNow = performance.now(), focusK = -1, lastStation = null, veilT = -1, aimS = null, wasShown = false;

  /* the work on show lands in the free part of the screen that main.js gives (gs.aim(k), CSS px: beside the cartel,
     or between the header and the cartel on a narrow screen, never under Pli's bubble): a zoom scales it to fit, a lens
     shift moves it there. The target eases (Pli's bubble opening or closing), except from one work to the next. */
  function frameOn(n, st, gs, camera, W, H, f, now, dt) {
    const R = gs.aim ? gs.aim(n) : null;
    let tgt;
    if (R) {
      const toX = (x) => x / innerWidth * 2 - 1, toY = (y) => 1 - y / innerHeight * 2;
      tgt = { cx: (toX(R.l) + toX(R.r)) / 2, cy: (toY(R.t) + toY(R.b)) / 2, w: toX(R.r) - toX(R.l), h: toY(R.t) - toY(R.b) };
    } else tgt = { cx: st.side * P.aim[0], cy: P.aim[1], w: 0, h: 0 };
    if (!aimS || aimS.n !== n || reduce) aimS = { n, ...tgt };
    else { const e = 1 - Math.exp(-dt * 7); for (const key of ['cx', 'cy', 'w', 'h']) aimS[key] += (tgt[key] - aimS[key]) * e; }
    // the work's footprint on screen at zoom 1 (its frame, seen at an angle)
    let l = 9, r = -9, b = 9, t = -9;
    items[n].corners.forEach((c) => { v.copy(c).project(camera); l = Math.min(l, v.x); r = Math.max(r, v.x); b = Math.min(b, v.y); t = Math.max(t, v.y); });
    let zoom = 1;
    if (aimS.w > 0) zoom = clamp(Math.min(aimS.w / (r - l), aimS.h / (t - b)), 0.3, 2.4);
    zoom = lerp(1, zoom, f);
    camera.zoom = zoom; camera.updateProjectionMatrix();
    const cx = (l + r) / 2 * zoom, cy = (t + b) / 2 * zoom;
    camera.setViewOffset(W, H, (cx - aimS.cx) / 2 * W * f, -(cy - aimS.cy) / 2 * H * f, W, H);
  }

  /* gs: the visit state for room 1 — { t: 'dive' | 'room' | 'pass' | other, d, intro, pos, q }.
     Returns how much of the gallery shows and what the cloud and the camera must do. */
  function presence(gs) {
    const cutQ = reduce ? 0.5 : 0.42;
    if (gs.t === 'dive') return { g: reduce ? (gs.d >= 0.5 ? 1 : 0) : smooth(0.62, 0.9, gs.d), drive: false, cutQ };
    if (gs.t === 'room') return { g: 1, drive: true, cutQ };
    if (gs.t === 'pass') return { g: reduce ? (gs.q < cutQ ? 1 : 0) : 1 - smooth(0.12, cutQ, gs.q), drive: gs.q < cutQ, cutQ };
    return { g: 0, drive: false, cutQ };
  }
  function pathParam(gs, cutQ) {
    if (gs.t === 'room' && gs.intro < 1) return reduce ? (gs.intro < 0.5 ? -1 : 0) : -1 + smooth(0, 1, gs.intro);
    if (gs.t === 'room') return reduce ? Math.round(gs.pos) : gs.pos;
    if (gs.t === 'pass') return reduce ? N - 1 : N - 1 + smooth(0, cutQ, gs.q);
    return -1;
  }

  /* camera: the dive camera, or the visitor's eyes in the gallery. */
  function pose(gs, camera, W, H) {
    const now = performance.now(), dt = Math.min(0.1, (now - lastNow) / 1000); lastNow = now;
    const pr = presence(gs);
    // the gallery comes and goes through white (no see-through walls): the veil peaks when it switches
    root.visible = pr.g >= 0.5;
    scene.fog = root.visible ? fog : null;
    let fov = OLD_FOV, s = -1, f = 0, n = -1;
    camera.clearViewOffset(); camera.zoom = 1;
    if (gs.t === 'dive') fov = lerp(OLD_FOV, P.fov, reduce ? (gs.d >= 0.5 ? 1 : 0) : smooth(0.6, 0.92, gs.d));
    if (pr.drive) {
      s = pathParam(gs, pr.cutQ);
      const i = clamp(Math.floor(s + 1), 0, stations.length - 2), t = clamp(s + 1 - i);
      const A = stations[i], Bs = stations[i + 1];
      n = Math.round(s);
      // the head turn (and the framing) also eases out at the start of the passage: no jump at the room's end
      if (n >= 0 && n < N) f = reduce ? 1 : 1 - smooth(0.06, 0.42, Math.abs(s - n));
      const st = n >= 0 && n < N ? stations[n + 1] : null;
      // the walk itself eases between two stops (a glide, not a march)
      const te = reduce ? t : smooth(0, 1, t) * 0.35 + t * 0.65;
      camera.position.set(lerp(A.x, Bs.x, te), 0, lerp(A.z, Bs.z, te));
      camera.rotation.set(0, st ? -st.yaw * D2R * f : 0, 0);
      fov = gs.t === 'pass' ? lerp(P.fov, OLD_FOV, smooth(0.1, pr.cutQ, gs.q)) : P.fov;
      camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (st && f > 0) frameOn(n, st, gs, camera, W, H, f, now, dt);
      else aimS = null;
      // reduced motion: no travelling, the stops follow each other through a short fade
      if (reduce) {
        const key = String(s);
        if (lastStation !== null && key !== lastStation) veilT = now;
        lastStation = key;
      }
    } else { lastStation = null; }
    // reduced motion: the gallery itself also comes and goes through the fade (entry from the dive, exit to room 2)
    if (reduce && root.visible !== wasShown) veilT = now;
    wasShown = root.visible;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    focusK = f > 0.9 ? n : -1;
    // the works are all lit; the one on show a little more (its spot comes up in 300 ms)
    items.forEach((it) => {
      const want = it.k === focusK ? 1 : 0;
      it.light = reduce ? want : clamp(it.light + Math.sign(want - it.light) * dt / 0.3);
      const e = smooth(0, 1, it.light);
      it.picMat.color.setScalar(lerp(0.9, 1, e));
      it.haloMat.opacity = lerp(0.7, 1, e);
    });
    let vo = reduce ? 0 : 1 - smooth(0, 0.5, Math.abs(pr.g - 0.5));
    if (veilT >= 0) { const k = (now - veilT) / 450; vo = Math.max(vo, 1 - clamp(k)); if (k >= 1) veilT = -1; }
    veilMat.uniforms.uOp.value = vo; veil.visible = vo > 0.001;
    return { g: pr.g, drive: pr.drive, cutQ: pr.cutQ, s };
  }

  return {
    pose, framing,
    orrery: ORRERY, oldFov: OLD_FOV,
    get count() { return N; },
    /* where the work on show is on screen (for the checks): { x, y, w, h } in CSS px, or null */
    frameRect(camera, W, H) {
      if (focusK < 0) return null;
      let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
      items[focusK].corners.forEach((c) => {
        v.copy(c).project(camera);
        const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
        l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
      });
      return { x: l, y: t, w: r - l, h: b - t, k: focusK };
    }
  };
}
