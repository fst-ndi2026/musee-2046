/* Mission F · the museum becomes a gallery.
   F1: room 1 is a corridor. The visitor walks along it at eye height (1.6 m); the news hang on the side walls like
   paintings; on each plateau the head turns 20–30° towards the painting and a picture lamp lights it in 300 ms.
   One kit (floor, two walls, beamed ceiling, light strips, frames, lintel, doorway), set per era. Everything is drawn
   with MeshBasic materials and canvas textures (no real-time light, no shadow); the light is painted (additive cone +
   pool on the wall). The cartels stay in HTML (main.js). This module only drives the 3D: scene.js calls `pose()`. */
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const D2R = Math.PI / 180;
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* the kit, in metres. The eye is at y = 0 (1.6 m above the floor), the corridor runs towards -z. */
const EYE = 1.6, FLOOR = -EYE, CEIL = 4.3 - EYE, HALF = 2.4;
const ENTRY_Z = -6;                 // where the dive leaves the camera
const PORTAL_Z = -11;               // the doorway of room 1 and its lintel
const FIRST_Z = -15.5, GAP = 4.2;   // the paintings, alternately on the right and left walls
const FW = 1.6, FH = 1.2, B = 0.11; // painting 4:3 and its frame
const FY = 0.05;                    // painting centre: eye level
export const OLD_FOV = 35;

/* ---------------- canvas textures ---------------- */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, { repeat, srgb = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = aniso;
  return t;
}

/* warm paper covered with very pale newspaper columns (the archives room) */
function paperTexture() {
  const [c, x] = canvas(1024, 1024);
  const g = x.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0, '#b9aa8c'); g.addColorStop(0.22, '#d9cbac'); g.addColorStop(0.62, '#e2d5b8'); g.addColorStop(1, '#a8987a');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  seed = 21;
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(90,70,40,${(rnd() * 0.05).toFixed(3)})`; x.fillRect(rnd() * 1024, rnd() * 1024, 1 + rnd() * 2, 1 + rnd() * 2); }
  // two newspaper pages side by side, five columns each
  for (let page = 0; page < 2; page++) {
    const px = page * 512 + 26, top = 150;
    x.fillStyle = 'rgba(60,44,24,.16)'; x.fillRect(px + 40, top - 92, 380, 30);                     // masthead
    x.fillStyle = 'rgba(60,44,24,.12)'; x.fillRect(px, top - 44, 460, 3); x.fillRect(px, top - 38, 460, 1.5);
    for (let col = 0; col < 5; col++) {
      const cx = px + col * 94; let y = top;
      while (y < 900) {
        if (rnd() < 0.08) { x.fillStyle = 'rgba(60,44,24,.15)'; x.fillRect(cx, y, 70 + rnd() * 12, 14); y += 26; continue; }   // headline
        if (rnd() < 0.025) { x.fillStyle = 'rgba(60,44,24,.07)'; x.fillRect(cx, y, 82, 70); y += 82; continue; }              // photo
        const w = rnd() < 0.12 ? 30 + rnd() * 40 : 82;
        x.fillStyle = 'rgba(60,44,24,.09)'; x.fillRect(cx, y, w, 4); y += 9;
      }
      if (col < 4) { x.fillStyle = 'rgba(60,44,24,.07)'; x.fillRect(cx + 88, top, 1, 760); }
    }
  }
  return tex(c, { repeat: [1, 1] });
}

/* dark parquet */
function parquetTexture() {
  const [c, x] = canvas(512, 1024);
  x.fillStyle = '#2a1a10'; x.fillRect(0, 0, 512, 1024);
  seed = 33;
  for (let col = 0; col < 4; col++) {
    let y = -rnd() * 300;
    while (y < 1024) {
      const h = 220 + rnd() * 200, l = 26 + rnd() * 16;
      x.fillStyle = `hsl(${22 + rnd() * 8} 38% ${l * 0.42}%)`; x.fillRect(col * 128 + 2, y + 2, 124, h - 4);
      for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(0,0,0,${(0.05 + rnd() * 0.08).toFixed(3)})`; x.fillRect(col * 128 + 4 + rnd() * 118, y, 1.2, h); }
      y += h;
    }
  }
  return tex(c);
}

/* polished brass (lamps, plaques, letters) */
function brass(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f2d58f'); g.addColorStop(0.45, '#c99a45'); g.addColorStop(0.55, '#b8862f'); g.addColorStop(1, '#8c6322');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  seed = 41;
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,240,200,${(rnd() * 0.18).toFixed(3)})`; x.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 40, 1); }
}
function fit(x, text, weight, max, width) {
  let s = max; do { x.font = `${weight} ${s}px Lexend, system-ui, sans-serif`; s -= 2; } while (x.measureText(text).width > width && s > 10);
}
function engrave(x, text, cx, cy) {
  x.fillStyle = 'rgba(255,244,214,.55)'; x.fillText(text, cx, cy + 2);
  x.fillStyle = '#2a1a08'; x.fillText(text, cx, cy);
}
function plaqueTexture(year, title, sim) {
  const W = 512, H = sim ? 200 : 140, [c, x] = canvas(W, H);
  brass(x, W, H);
  x.strokeStyle = 'rgba(60,36,8,.75)'; x.lineWidth = 4; x.strokeRect(8, 8, W - 16, H - 16);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  fit(x, year, 600, 34, W - 60); engrave(x, year, W / 2, 44);
  fit(x, title, 500, 34, W - 60); engrave(x, title, W / 2, 92);
  if (sim) {
    x.fillStyle = '#2a1a08'; x.fillRect(30, 124, W - 60, 52);
    fit(x, 'Exposition interactive · Entrer', 600, 26, W - 96); x.fillStyle = '#f6dc98'; x.fillText('Exposition interactive · Entrer', W / 2, 151);
  }
  return tex(c);
}
/* the lintel above a doorway: brass letters on dark walnut */
function lintelTexture(text) {
  const W = 2048, H = 240, [c, x] = canvas(W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b1c12'); g.addColorStop(1, '#170e08');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#b8862f'; x.lineWidth = 6; x.strokeRect(14, 14, W - 28, H - 28);
  x.strokeStyle = 'rgba(184,134,47,.45)'; x.lineWidth = 2; x.strokeRect(30, 30, W - 60, H - 60);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  fit(x, text, 600, 112, W - 180);
  const t = x.createLinearGradient(0, 60, 0, 180); t.addColorStop(0, '#ffe7a6'); t.addColorStop(1, '#d9a44a');
  x.shadowColor = 'rgba(255,200,110,.55)'; x.shadowBlur = 18; x.fillStyle = t; x.fillText(text, W / 2, H / 2 + 6);
  return tex(c);
}
/* radial pool of light (painted on the wall around a painting) */
function poolTexture() {
  const [c, x] = canvas(256, 256);
  const g = x.createRadialGradient(128, 110, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,226,170,1)'); g.addColorStop(0.45, 'rgba(255,210,150,.45)'); g.addColorStop(1, 'rgba(255,200,140,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return tex(c);
}
/* the floor timeline: a luminous band graduated in years, solid up to 2026 and dotted after (like the entry frise) */
function friseTexture(z0, z1, years, marks, zOf) {
  const PPM = 128, W = 256, H = Math.min(4096, Math.ceil((z0 - z1) * PPM));
  const k = H / (z0 - z1), Y = (z) => (z0 - z) * k;   // canvas top = far end (the text reads walking forward)
  const [c, x] = canvas(W, H);
  const mid = 96;
  for (let y = years[0]; y < years[1]; y += 1 / 12) {
    const a = Y(zOf(y)), b = Y(zOf(Math.min(years[1], y + 1 / 12)));
    x.fillStyle = '#fff1d6';
    if (y < 2026) x.fillRect(mid - 4, b, 8, a - b + 0.5);
    else { const r = Math.max(2, (a - b) * 0.25); x.beginPath(); x.arc(mid, (a + b) / 2, r, 0, 7); x.fill(); }
  }
  x.textAlign = 'left'; x.textBaseline = 'middle';
  for (let y = Math.ceil(years[0]); y <= Math.floor(years[1]); y++) {
    const v = Y(zOf(y)), major = y === years[0] || y === Math.floor(years[1]) || y === 2026;
    x.fillStyle = '#fff1d6'; x.fillRect(mid - (major ? 30 : 18), v - 3, major ? 60 : 36, 6);
    x.font = `600 ${major ? 64 : 46}px Lexend, system-ui, sans-serif`;
    x.fillText(String(y), mid + 34, v);
  }
  // a small dot at the exact date of each painting
  marks.forEach((m) => { const v = Y(zOf(m)); x.beginPath(); x.arc(mid, v, 11, 0, 7); x.fillStyle = '#fff1d6'; x.fill(); x.beginPath(); x.arc(mid, v, 5, 0, 7); x.fillStyle = '#8c6322'; x.fill(); });
  return tex(c, { aniso: 8 });
}

/* load an image of the cartel (WebP or SVG) into a texture ≤ 1024 px */
function pictureTexture(src) {
  const [c, x] = canvas(1024, 768);
  x.fillStyle = '#e7e9ee'; x.fillRect(0, 0, 1024, 768);
  const t = tex(c);
  const img = new Image(); img.decoding = 'async';
  img.onload = () => { x.drawImage(img, 0, 0, 1024, 768); t.needsUpdate = true; };
  img.src = src;
  return t;
}

/* additive light cone, soft at its silhouette and towards its base */
function coneMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uOp: { value: 0 }, uCol: { value: new THREE.Color('#ffd9a0') } },
    vertexShader: `varying float vV; varying float vF;
      void main(){ vV = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal);
        vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uOp; uniform vec3 uCol; varying float vV; varying float vF;
      void main(){ float a = uOp * pow(vF, 1.6) * (0.25 + 0.75 * vV) * smoothstep(0.0, 0.25, vV + 0.05); gl_FragColor = vec4(uCol * a, a); }`
  });
}

export function createGallery({ scene, mobile, reduce }) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const mats = [];   // every ordinary material: faded together with the gallery
  const M = (o) => { const m = new THREE.MeshBasicMaterial({ transparent: true, ...o }); m.userData.base = m.color.clone(); mats.push(m); return m; };
  const add = (geo, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  /* ----- room 1 data, read from the HTML cartels (the content stays there) ----- */
  const cards = [...document.querySelectorAll('.r1 .cartels > .cartel')];
  const N = cards.length;
  const END_Z = FIRST_Z - (N - 1) * GAP - 4.5;
  const LEN = PORTAL_Z - END_Z;
  const items = cards.map((c, k) => ({
    k, side: k % 2 === 0 ? 1 : -1, z: FIRST_Z - k * GAP, year: +c.dataset.year,
    src: c.querySelector('.c-fig img')?.getAttribute('src'),
    plaque: c.dataset.plaque || c.querySelector('h3')?.textContent.replace(/\.$/, '') || '',
    sim: c.classList.contains('cartel-sim'), light: 0
  }));
  // years ↔ depth along the corridor (the frise on the floor)
  const keys = [[2006, PORTAL_Z - 0.6], ...items.map((it) => [it.year, it.z]), [2013, END_Z + 0.4]];
  const zOf = (y) => {
    for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) { const [y0, z0] = keys[i - 1], [y1, z1] = keys[i]; return lerp(z0, z1, (y - y0) / (y1 - y0 || 1)); }
    return keys[keys.length - 1][1];
  };

  /* ----- textures and shared materials ----- */
  const paper = paperTexture(); paper.repeat.set(LEN / 4.6, 1);
  const parquet = parquetTexture(); parquet.wrapS = parquet.wrapT = THREE.RepeatWrapping; parquet.repeat.set(HALF * 2 / 1.6, (PORTAL_Z - END_Z + 12) / 3.2);
  const wallMat = M({ map: paper, color: new THREE.Color(0.52, 0.49, 0.45) });
  const facadeMat = M({ map: paper.clone(), color: new THREE.Color(0.3, 0.27, 0.24) });
  facadeMat.map.repeat.set(16 / 4.6, 1.6); facadeMat.map.needsUpdate = true;
  const floorMat = M({ map: parquet, color: new THREE.Color(0.75, 0.72, 0.7) });
  const ceilMat = M({ color: new THREE.Color('#120c08') });
  const beamMat = M({ color: new THREE.Color('#2a1c12') });
  const stripMat = M({ color: new THREE.Color('#ffcf8a') });
  const brassMat = M({ color: new THREE.Color('#c99a45') });
  const darkMat = M({ color: new THREE.Color('#0d0906') });
  const poolTex = poolTexture();

  /* ----- the corridor ----- */
  const midZ = (PORTAL_Z + END_Z) / 2;
  const wallGeo = new THREE.PlaneGeometry(LEN, CEIL - FLOOR);
  const wl = add(wallGeo, wallMat, -HALF, (FLOOR + CEIL) / 2, midZ); wl.rotation.y = Math.PI / 2;
  const wr = add(wallGeo, wallMat, HALF, (FLOOR + CEIL) / 2, midZ); wr.rotation.y = -Math.PI / 2;
  const floor = add(new THREE.PlaneGeometry(HALF * 2, LEN + 12), floorMat, 0, FLOOR, midZ + 6); floor.rotation.x = -Math.PI / 2;
  // outside the doorway the hall floor goes on in the dark, wider
  const hall = add(new THREE.PlaneGeometry(16, 8), M({ map: parquet.clone(), color: new THREE.Color(0.32, 0.3, 0.29) }), 0, FLOOR - 0.002, PORTAL_Z + 4); hall.rotation.x = -Math.PI / 2;
  hall.material.map.repeat.set(16 / 1.6, 8 / 3.2); hall.material.map.needsUpdate = true;
  const ceil = add(new THREE.PlaneGeometry(HALF * 2, LEN), ceilMat, 0, CEIL, midZ); ceil.rotation.x = Math.PI / 2;
  const beamGeo = new THREE.BoxGeometry(HALF * 2, 0.26, 0.22);
  for (let z = PORTAL_Z - 1.2; z > END_Z + 0.5; z -= 2.1) add(beamGeo, beamMat, 0, CEIL - 0.13, z);
  // light strips: along the foot of the walls and under the ceiling
  const stripGeo = new THREE.PlaneGeometry(0.035, LEN);
  [-1, 1].forEach((s) => {
    const a = add(stripGeo, stripMat, s * (HALF - 0.05), FLOOR + 0.004, midZ); a.rotation.x = -Math.PI / 2;
    const b = add(new THREE.PlaneGeometry(LEN, 0.03), stripMat, s * (HALF - 0.004), CEIL - 0.34, midZ); b.rotation.y = -s * Math.PI / 2;
  });

  /* ----- a wall with a doorway and its lintel ----- */
  function doorway(z, text, faceZ = 1) {
    const DW = 2.6, DH = 2.8, top = FLOOR + 7;
    const g = new THREE.Group(); g.position.z = z; if (faceZ < 0) g.rotation.y = Math.PI; root.add(g);
    const side = new THREE.PlaneGeometry(8 - DW / 2, top - FLOOR);
    add(side, facadeMat, -(DW / 2 + (8 - DW / 2) / 2), (FLOOR + top) / 2, 0, g);
    add(side, facadeMat, DW / 2 + (8 - DW / 2) / 2, (FLOOR + top) / 2, 0, g);
    add(new THREE.PlaneGeometry(DW, top - FLOOR - DH), facadeMat, 0, (FLOOR + DH + top) / 2, 0, g);
    // brass trim around the opening
    add(new THREE.BoxGeometry(DW + 0.16, 0.08, 0.1), brassMat, 0, FLOOR + DH + 0.04, 0.05, g);
    [-1, 1].forEach((s) => add(new THREE.BoxGeometry(0.08, DH, 0.1), brassMat, s * (DW / 2 + 0.04), FLOOR + DH / 2, 0.05, g));
    const lin = add(new THREE.PlaneGeometry(5.6, 0.66), M({ map: lintelTexture(text) }), 0, FLOOR + DH + 0.5, 0.03, g);
    return { g, lin };
  }
  const portal = doorway(PORTAL_Z, 'Salle 1 · 2006 → 2012 · Le monde se connecte');
  const portalEnd = doorway(END_Z, 'Salle 2 · 2013 → 2019 · Écouter l’Univers');
  // seen from inside the corridor, the walls of the first doorway are the back of the facade (dark)
  const back = add(new THREE.PlaneGeometry(HALF * 2, CEIL - FLOOR), darkMat, 0, (FLOOR + CEIL) / 2, PORTAL_Z - 0.01); back.rotation.y = Math.PI;
  back.visible = false;

  /* ----- the floor frise: the visitor walks on time ----- */
  const fz0 = PORTAL_Z + 0.4, fz1 = END_Z + 0.2;
  const friseMat = M({ map: friseTexture(fz0, fz1, [2006, 2012], items.map((it) => it.year), zOf), color: new THREE.Color(1, 1, 1), depthWrite: false });
  const frise = add(new THREE.PlaneGeometry(1.0, fz0 - fz1), friseMat, 0.38, FLOOR + 0.006, (fz0 + fz1) / 2); frise.rotation.x = -Math.PI / 2;
  frise.renderOrder = 1;
  // the same frise rebuilt once Lexend is ready (the canvas may have used the fallback font)
  document.fonts?.load('600 64px Lexend').then(() => {
    friseMat.map.dispose(); friseMat.map = friseTexture(fz0, fz1, [2006, 2012], items.map((it) => it.year), zOf);
    [portal, portalEnd].forEach((p, i) => { p.lin.material.map.dispose(); p.lin.material.map = lintelTexture(i ? 'Salle 2 · 2013 → 2019 · Écouter l’Univers' : 'Salle 1 · 2006 → 2012 · Le monde se connecte'); });
    items.forEach((it) => { it.plaqueMat.map.dispose(); it.plaqueMat.map = plaqueTexture(String(Math.floor(it.year)), it.plaque, it.sim); });
  }).catch(() => {});

  /* ----- the paintings ----- */
  const woodGeo = new THREE.BoxGeometry(FW + 2 * B, FH + 2 * B, 0.07);
  const picGeo = new THREE.PlaneGeometry(FW, FH);
  const poolGeo = new THREE.PlaneGeometry(3.6, 3.3);
  const coneGeo = new THREE.ConeGeometry(0.95, 1.15, 40, 1, true);
  items.forEach((it) => {
    const g = new THREE.Group();
    g.position.set(it.side * (HALF - 0.01), FY, it.z); g.rotation.y = -it.side * Math.PI / 2; root.add(g);
    it.group = g;
    it.poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const pool = add(poolGeo, it.poolMat, 0, 0.15, 0.006, g); pool.renderOrder = 2;
    it.woodMat = M({ color: new THREE.Color('#3b2414') });
    add(woodGeo, it.woodMat, 0, 0, 0.035, g);
    add(new THREE.PlaneGeometry(FW + 0.05, FH + 0.05), M({ color: new THREE.Color('#c99a45') }), 0, 0, 0.0705, g);   // thin gilt fillet
    it.picMat = M({ map: pictureTexture(it.src) });
    add(picGeo, it.picMat, 0, 0, 0.072, g);
    // the brass plaque, under the frame
    it.plaqueMat = M({ map: plaqueTexture(String(Math.floor(it.year)), it.plaque, it.sim) });
    const ph = it.sim ? 0.17 : 0.12;
    add(new THREE.PlaneGeometry(0.44, ph), it.plaqueMat, 0, -FH / 2 - B - 0.12 - ph / 2, 0.012, g);
    // the picture lamp above the frame
    const ly = FH / 2 + B + 0.2, lz = 0.34;
    const lamp = add(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 16), brassMat, 0, ly, lz, g); lamp.rotation.z = Math.PI / 2;
    add(new THREE.BoxGeometry(0.03, 0.03, lz), brassMat, 0, ly + 0.02, lz / 2, g);
    // its beam: an additive cone from the lamp down to the painting
    it.cone = coneMaterial();
    const tgt = new THREE.Vector3(0, -0.15, 0.08), src = new THREE.Vector3(0, ly - 0.03, lz - 0.02);
    const dir = tgt.clone().sub(src).normalize();
    const cone = add(coneGeo, it.cone, 0, 0, 0, g);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    cone.position.copy(src).addScaledVector(dir, 1.15 / 2); cone.scale.set(1, 1, 0.55); cone.renderOrder = 3;
    it.center = new THREE.Vector3(); g.localToWorld(it.center.set(0, 0, 0.07));
    it.corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => g.localToWorld(new THREE.Vector3(a * (FW / 2 + B), b * (FH / 2 + B), 0.07)));
  });
  root.updateMatrixWorld(true);
  items.forEach((it) => { it.group.localToWorld(it.center.set(0, 0, 0.07)); it.corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => it.group.localToWorld(new THREE.Vector3(a * (FW / 2 + B), b * (FH / 2 + B), 0.07))); });

  // the orrery hangs from the ceiling at the far end: a brass rod down to its sun
  const ORRERY = new THREE.Vector3(0, 0.95, END_Z + 2.4);
  add(new THREE.CylinderGeometry(0.012, 0.012, CEIL - ORRERY.y), brassMat, 0, (CEIL + ORRERY.y) / 2, ORRERY.z);

  /* the reduced-motion cross-fade: a veil in front of everything */
  const veilMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { uOp: { value: 0 } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform float uOp; void main(){ gl_FragColor = vec4(0.03, 0.02, 0.015, uOp); }'
  });
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), veilMat); veil.frustumCulled = false; veil.renderOrder = 100; scene.add(veil); veil.visible = false;

  const FOG = new THREE.Color('#0c0906');
  const fog = new THREE.FogExp2(FOG.clone(), 0.028);

  /* ----- the walk ----- */
  let P = null, stations = [];
  function framing(aspect) {
    // mobile layout (cartel below): the painting in the upper part; desktop: on its side of the screen, the cartel opposite
    P = mobile
      ? { fov: 60, theta: 44, yaw: 30, fracH: 0.25, fracW: 0.78, aim: [0, 0.5] }
      : { fov: 48, theta: 40, yaw: 26, fracH: 0.46, fracW: 0.36, aim: [0.42, 0.04] };
    const tv = Math.tan(P.fov / 2 * D2R), th = tv * aspect;
    stations = [{ x: 0, z: ENTRY_Z, yaw: 0, k: -1 }];
    items.forEach((it) => {
      const s = Math.sin(P.theta * D2R), c = Math.cos(P.theta * D2R);
      const r = Math.max((FH + 2 * B) / (P.fracH * 2 * tv), (FW + 2 * B) * s / (P.fracW * 2 * th));
      const x = clamp(it.side * (HALF - 0.01) - it.side * r * s, -HALF + 0.45, HALF - 0.45);
      stations.push({ x, z: it.z + r * c, yaw: it.side * P.yaw, k: it.k, side: it.side });
    });
    stations.push({ x: 0, z: ORRERY.z + 6.5, yaw: 0, k: -1 });
  }
  framing(innerWidth / innerHeight);

  const v = new THREE.Vector3();
  let lastNow = performance.now(), focusK = -1, lastStation = null, veilT = -1, aimS = null, wasShown = false;

  /* the painting on show lands in the free part of the screen that main.js gives (gs.aim(k), CSS px: beside the cartel,
     or between the header and the cartel on a narrow screen, never under Pli's bubble): a zoom scales it to fit, a lens
     shift moves it there. The target eases (Pli's bubble opening or closing), except from one painting to the next. */
  function frameOn(n, st, gs, camera, W, H, f, now, dt) {
    const R = gs.aim ? gs.aim(n) : null;
    let tgt;
    if (R) {
      const toX = (x) => x / innerWidth * 2 - 1, toY = (y) => 1 - y / innerHeight * 2;
      tgt = { cx: (toX(R.l) + toX(R.r)) / 2, cy: (toY(R.t) + toY(R.b)) / 2, w: toX(R.r) - toX(R.l), h: toY(R.t) - toY(R.b) };
    } else tgt = { cx: st.side * P.aim[0], cy: P.aim[1], w: 0, h: 0 };
    if (!aimS || aimS.n !== n || reduce) aimS = { n, ...tgt };
    else { const e = 1 - Math.exp(-dt * 7); for (const key of ['cx', 'cy', 'w', 'h']) aimS[key] += (tgt[key] - aimS[key]) * e; }
    // the painting's footprint on screen at zoom 1 (its frame, seen at an angle)
    let l = 9, r = -9, b = 9, t = -9;
    items[n].corners.forEach((c) => { v.copy(c).project(camera); l = Math.min(l, v.x); r = Math.max(r, v.x); b = Math.min(b, v.y); t = Math.max(t, v.y); });
    let zoom = 1;
    if (aimS.w > 0) zoom = clamp(Math.min(aimS.w * 0.94 / (r - l), aimS.h * 0.94 / (t - b)), 0.3, 2.4);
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

  /* camera: the dive camera, or the visitor's eyes in the corridor. old = { fov } the scene's own framing. */
  function pose(gs, camera, W, H) {
    const now = performance.now(), dt = Math.min(0.1, (now - lastNow) / 1000); lastNow = now;
    const pr = presence(gs);
    root.visible = pr.g > 0.001;
    mats.forEach((m) => { m.opacity = pr.g; });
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
      camera.position.set(lerp(A.x, Bs.x, t), 0, lerp(A.z, Bs.z, t));
      camera.rotation.set(0, st ? -st.yaw * D2R * f : 0, 0);
      fov = gs.t === 'pass' ? lerp(P.fov, OLD_FOV, smooth(0.1, pr.cutQ, gs.q)) : P.fov;
      camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (st && f > 0) frameOn(n, st, gs, camera, W, H, f, now, dt);
      else aimS = null;
      // reduced motion: no travelling, the stations follow each other through a short fade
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
    // the lights: the painting on show lights up in 300 ms, the others stay in the half-light
    items.forEach((it) => {
      const want = it.k === focusK ? 1 : 0;
      it.light = reduce ? want : clamp(it.light + Math.sign(want - it.light) * dt / 0.3);
      const L = it.light, e = smooth(0, 1, L);
      it.picMat.color.setScalar(lerp(0.34, 0.86, e));
      it.woodMat.color.copy(it.woodMat.userData.base).multiplyScalar(lerp(0.55, 1.25, e));
      it.plaqueMat.color.setScalar(lerp(0.4, 1, e));
      it.poolMat.opacity = lerp(0.05, 0.42, e) * pr.g;
      it.cone.uniforms.uOp.value = 0.16 * e * pr.g;
    });
    veil.visible = veilT >= 0;
    if (veilT >= 0) { const k = (now - veilT) / 450; veilMat.uniforms.uOp.value = 1 - clamp(k); if (k >= 1) veilT = -1; }
    return { g: pr.g, drive: pr.drive, cutQ: pr.cutQ, s };
  }

  return {
    pose, framing,
    orrery: ORRERY, oldFov: OLD_FOV,
    get count() { return N; },
    /* where the painting on show is on screen (for the checks): { x, y, w, h } in CSS px, or null */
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
