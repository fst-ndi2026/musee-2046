/* Casse-musée — la balle prend la forme du souvenir qu'elle vient de détruire.
   21 objets en 3D, construits en code avec le Three.js du musée (aucun modèle téléchargé).
   Une scène à part, dans son propre canvas transparent : la scène du musée n'est jamais touchée.
   Caméra orthographique en pixels : un objet se place exactement aux coordonnées de la balle. */
import * as THREE from 'three';

/* ---------- les pouvoirs ---------- */
// pierce : traverse et casse tout sur sa ligne · gravity : avale les éléments proches
// heavy : plus gros, casse au premier choc · split : se divise en trois · wave : onde de choc à chaque impact
export const POWER = {
  's1-pluton': 'gravity', 's1-iphone': 'heavy', 's1-blocs': 'split', 's1-cms': 'pierce',
  's2-ligo': 'wave', 's2-cop21': 'heavy', 's2-falcon9': 'pierce', 's2-m87': 'gravity',
  's3-arn': 'split', 's3-proteine': 'wave', 's3-webb': 'heavy', 's3-nif': 'pierce', 'f-nuit': 'heavy',
  'f-langues': 'wave', 'f-beton': 'heavy', 'f-grippe': 'split', 'f-mine': 'pierce',
  'f-lune': 'gravity', 'f-muraille': 'split', 'f-fusion': 'wave', 'f-vide': 'gravity',
};
export const NAME = {
  's1-pluton': 'Pluton', 's1-iphone': 'iPhone', 's1-blocs': 'Bitcoin', 's1-cms': 'Boson de Higgs',
  's2-ligo': 'Onde gravitationnelle', 's2-cop21': 'La Terre', 's2-falcon9': 'Falcon 9', 's2-m87': 'Trou noir',
  's3-arn': 'ARN messager', 's3-proteine': 'Protéine', 's3-webb': 'James Webb', 's3-nif': 'Laser de fusion', 'f-nuit': 'Vous êtes ici',
  'f-langues': 'Toutes les langues', 'f-beton': 'Béton vivant', 'f-grippe': 'Anticorps', 'f-mine': 'Mine urbaine',
  'f-lune': 'La Lune', 'f-muraille': 'Grande Muraille verte', 'f-fusion': 'Centrale à fusion', 'f-vide': 'Le vide de 2046',
};

/* ---------- matériaux et petites formes ---------- */
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1, ...o });
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, blending: opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: opacity >= 1 });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const group = (...k) => { const g = new THREE.Group(); k.forEach((c) => g.add(c)); return g; };

function canvasTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function sprite(text, color = '#fff', size = 64) {
  const t = canvasTex(128, 128, (x) => { x.fillStyle = color; x.font = `700 ${size}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 68); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  return s;
}
/** Sphère déformée (cratères, relief) par une fonction du point unitaire. */
function bumpy(r, detail, f, mat) {
  const geo = new THREE.IcosahedronGeometry(r, detail), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); v.multiplyScalar(r * (1 + f(v))); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}
const craters = (n, seed) => {
  const c = Array.from({ length: n }, (_, k) => new THREE.Vector3(Math.sin(k * 12.9 + seed), Math.cos(k * 78.2 + seed), Math.sin(k * 3.7 + seed * 2)).normalize());
  return (v) => c.reduce((s, q, k) => { const d = v.distanceTo(q); return s - (d < 0.35 ? (0.35 - d) * (k % 3 ? 0.18 : 0.3) : 0); }, 0);
};

/* ---------- les 21 objets (taille de référence : rayon 1, mis à l'échelle ensuite) ---------- */
// Chaque fonction rend { obj, spin(obj, t, ball) } ; spin anime l'objet à chaque image.
const MODELS = {
  's1-pluton'() {
    const p = bumpy(1, 4, craters(10, 1), std(0xc8ab8e, { flatShading: true }));
    const heart = mesh(new THREE.SphereGeometry(0.55, 24, 16), std(0xf1e4d2), 0.35, -0.2, 0.75);
    heart.scale.set(1, 0.85, 0.3);
    return { obj: group(p, heart), spin: (o, t) => { o.rotation.y = t * 0.8; o.rotation.x = 0.3; } };
  },
  's1-iphone'() {
    const body = mesh(new THREE.BoxGeometry(1.05, 2, 0.12), std(0x111216, { metalness: 0.35, roughness: 0.25 }));
    const scr = canvasTex(128, 256, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1d4ed8'); g.addColorStop(1, '#9333ea');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      const col = ['#34c759', '#ff9500', '#ff3b30', '#5ac8fa', '#ffcc00', '#af52de', '#fff', '#ff2d55'];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = col[(i + j * 4) % 8]; x.beginPath(); x.roundRect(14 + i * 28, 30 + j * 34, 20, 20, 5); x.fill(); }
    });
    const screen = mesh(new THREE.PlaneGeometry(0.92, 1.8), new THREE.MeshBasicMaterial({ map: scr }), 0, 0, 0.065);
    return { obj: group(body, screen), spin: (o, t) => { o.rotation.y = Math.sin(t * 1.6) * 0.9; o.rotation.z = t * 0.6; } };
  },
  's1-blocs'() {
    const face = canvasTex(256, 256, (x) => { x.fillStyle = '#f7931a'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff'; x.font = '700 170px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('₿', 128, 138); });
    const gold = std(0xd99a1e, { metalness: 0.35, roughness: 0.3 }), fm = new THREE.MeshStandardMaterial({ map: face, metalness: 0.5, roughness: 0.35 });
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 48), [gold, fm, fm]);
    coin.rotation.x = Math.PI / 2;
    return { obj: group(coin), spin: (o, t) => { o.rotation.y = t * 3; } };
  },
  's1-cms'() {
    const rings = [0.55, 0.8, 1.05].map((r, k) => mesh(new THREE.TorusGeometry(r, 0.06, 10, 48), std([0x9cc2ff, 0xffd166, 0xff6b6b][k], { emissive: [0x1d3a66, 0x553d00, 0x551818][k] })));
    const core = mesh(new THREE.SphereGeometry(0.22, 20, 14), glow(0xffffff));
    const halo = mesh(new THREE.SphereGeometry(0.45, 20, 14), glow(0x9cc2ff, 0.35));
    return { obj: group(...rings, core, halo), spin: (o, t) => { o.children.slice(0, 3).forEach((r, k) => { r.rotation.x = t * (1 + k * 0.6); r.rotation.y = t * (0.7 + k * 0.4); }); halo.scale.setScalar(1 + Math.sin(t * 9) * 0.2); } };
  },
  's2-ligo'() {
    const arm = std(0xd6e4f2, { metalness: 0.6 });
    const a = mesh(new THREE.BoxGeometry(2, 0.14, 0.14), arm, 0.9, -0.9, 0), b = mesh(new THREE.BoxGeometry(0.14, 2, 0.14), arm, -0.1, 0.1, 0);
    const hub = mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), std(0xffffff), -0.1, -0.9, 0);
    const waves = [0, 1, 2].map(() => mesh(new THREE.RingGeometry(0.95, 1, 48), glow(0x9cc2ff, 0.6)));
    const g = group(a, b, hub, ...waves);
    g.position.set(-0.3, 0.3, 0);
    return { obj: group(g), spin: (o, t) => { o.rotation.z = Math.sin(t) * 0.2; o.rotation.x = 0.5; waves.forEach((w, k) => { const s = ((t * 0.9 + k / 3) % 1); w.scale.setScalar(0.3 + s * 1.6); w.material.opacity = 0.7 * (1 - s); }); } };
  },
  's2-cop21'() {
    const map = canvasTex(512, 256, (x, w, h) => {
      x.fillStyle = '#1f5fa8'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#3f9a52';
      [[90, 80, 60, 45], [150, 160, 40, 55], [260, 70, 80, 40], [290, 150, 40, 50], [400, 90, 60, 35], [430, 190, 30, 20]].forEach(([cx, cy, rx, ry]) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0.4, 0, 7); x.fill(); });
      x.fillStyle = '#f2f6fa'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 16, w, 16);
    });
    const earth = mesh(new THREE.SphereGeometry(1, 48, 32), std(0xffffff, { map }));
    const air = mesh(new THREE.SphereGeometry(1.08, 32, 24), glow(0x8fd3ff, 0.25));
    return { obj: group(earth, air), spin: (o, t) => { earth.rotation.y = t * 0.9; o.rotation.z = 0.4; } };
  },
  's2-falcon9'() {
    const white = std(0xf1f3f6, { metalness: 0.2 }), dark = std(0x1c1f26);
    const body = mesh(new THREE.CylinderGeometry(0.22, 0.22, 2, 24), white);
    const nose = mesh(new THREE.ConeGeometry(0.22, 0.5, 24), white, 0, 1.25, 0);
    const band = mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.25, 24), dark, 0, 0.55, 0);
    const fins = [0, 1, 2, 3].map((k) => { const f = mesh(new THREE.BoxGeometry(0.04, 0.45, 0.35), dark, Math.cos(k * Math.PI / 2) * 0.25, -0.8, Math.sin(k * Math.PI / 2) * 0.25); f.rotation.y = -k * Math.PI / 2; return f; });
    const flame = mesh(new THREE.ConeGeometry(0.2, 0.9, 16), glow(0xff8a00, 0.9), 0, -1.45, 0); flame.rotation.x = Math.PI;
    const core = mesh(new THREE.ConeGeometry(0.1, 0.5, 12), glow(0xfff1b0), 0, -1.25, 0); core.rotation.x = Math.PI;
    const r = group(body, nose, band, ...fins, flame, core);
    // la fusée pointe toujours dans le sens de sa course
    return { obj: group(r), spin: (o, t, b) => { o.rotation.z = Math.atan2(-b.vy, b.vx) - Math.PI / 2; r.rotation.y = t * 4; flame.scale.set(1, 0.8 + Math.random() * 0.6, 1); } };
  },
  's2-m87'() {
    const disk = canvasTex(256, 256, (x) => {
      const g = x.createRadialGradient(128, 128, 40, 128, 128, 128);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.32, 'rgba(255,240,200,1)'); g.addColorStop(0.5, 'rgba(255,140,20,.95)'); g.addColorStop(0.8, 'rgba(160,40,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    });
    const ring = mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: disk, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = -1.2;
    const photon = mesh(new THREE.TorusGeometry(0.62, 0.05, 12, 64), glow(0xffd9a0, 0.9));
    const hole = mesh(new THREE.SphereGeometry(0.55, 32, 24), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    return { obj: group(ring, photon, hole), spin: (o, t) => { ring.rotation.z = t * 2.2; o.rotation.z = 0.25; } };
  },
  's3-arn'() {
    const g = new THREE.Group(), col = [0xff6b6b, 0xffd166, 0x06d6a0, 0x4cc9f0], ball = new THREE.SphereGeometry(0.1, 12, 8);
    for (let k = 0; k < 16; k++) {
      const a = k * 0.55, y = -1.1 + k * 0.15;
      g.add(mesh(ball, std(0xffffff, { emissive: 0x334455 }), Math.cos(a) * 0.5, y, Math.sin(a) * 0.5));
      const rung = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6), std(col[k % 4], { emissive: col[k % 4], emissiveIntensity: 0.35 }), Math.cos(a) * 0.25, y, Math.sin(a) * 0.25);
      rung.rotation.z = Math.PI / 2; rung.rotation.y = -a;
      g.add(rung);
    }
    return { obj: group(g), spin: (o, t) => { g.rotation.y = t * 2; o.rotation.z = 0.5; } };
  },
  's3-proteine'() {
    const pts = Array.from({ length: 14 }, (_, k) => new THREE.Vector3(Math.sin(k * 1.7) * 0.8, Math.cos(k * 2.3) * 0.8, Math.sin(k * 0.9 + 1) * 0.7));
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.09, 10, false);
    const c = new THREE.Color(), cols = [];
    for (let i = 0; i < geo.attributes.position.count; i++) { c.setHSL(0.6 - (i / geo.attributes.position.count) * 0.6, 0.85, 0.6); cols.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const tube = new THREE.Mesh(geo, std(0xffffff, { vertexColors: true }));
    return { obj: group(tube), spin: (o, t) => { o.rotation.y = t * 1.2; o.rotation.x = t * 0.5; } };
  },
  's3-webb'() {
    const g = new THREE.Group(), hex = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 6), gold = std(0xf2c230, { metalness: 0.35, roughness: 0.3, emissive: 0x6b4a00 });
    const cells = [[0, 0]];
    for (let k = 0; k < 6; k++) cells.push([Math.cos(k * Math.PI / 3) * 0.54, Math.sin(k * Math.PI / 3) * 0.54]);
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + (k % 2 ? 0 : 0), r = k % 2 ? 0.94 : 1.08; cells.push([Math.cos(a) * r, Math.sin(a) * r]); }
    cells.slice(1).forEach(([x, y]) => { const h = mesh(hex, gold, x, y, 0); h.rotation.x = Math.PI / 2; h.rotation.y = Math.PI / 6; g.add(h); });
    const strut = std(0x222222);
    [0, 1, 2].forEach((k) => { const s = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), strut, Math.cos(k * 2.1) * 0.35, Math.sin(k * 2.1) * 0.35, 0.55); s.rotation.x = Math.PI / 2 - 0.3; g.add(s); });
    g.add(mesh(new THREE.SphereGeometry(0.1, 12, 8), strut, 0, 0, 1.1));
    return { obj: group(g), spin: (o, t) => { o.rotation.y = Math.sin(t * 0.9) * 0.7; o.rotation.x = Math.cos(t * 0.7) * 0.4; } };
  },
  's3-nif'() {
    const target = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.55, 20), std(0xd4af37, { metalness: 0.35, roughness: 0.2 }));
    const fuel = mesh(new THREE.SphereGeometry(0.16, 16, 12), glow(0xffffff));
    const beams = new THREE.Group();
    for (let k = 0; k < 12; k++) {
      const b = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 6), glow(0xff3b6b, 0.85));
      b.position.y = 1.05; const pivot = group(b); pivot.rotation.set((k % 2 ? 1 : -1) * 0.6, 0, k * 0.52); beams.add(pivot);
    }
    return { obj: group(target, fuel, beams), spin: (o, t) => { o.rotation.y = t * 1.4; fuel.scale.setScalar(1 + Math.sin(t * 20) * 0.35); } };
  },
  'f-nuit'() {
    const pin = mesh(new THREE.ConeGeometry(0.45, 1.1, 32), std(0xff4d4d, { emissive: 0x551111 }), 0, -0.35, 0); pin.rotation.x = Math.PI;
    const head = mesh(new THREE.SphereGeometry(0.5, 32, 24), std(0xff4d4d, { emissive: 0x551111 }), 0, 0.35, 0);
    const dot = mesh(new THREE.SphereGeometry(0.2, 20, 14), std(0xffffff), 0, 0.35, 0.38);
    const ring = mesh(new THREE.RingGeometry(0.4, 0.5, 40), glow(0xffffff, 0.6), 0, -0.95, 0); ring.rotation.x = -Math.PI / 2;
    const bob = group(pin, head, dot);
    return { obj: group(bob, ring), spin: (o, t) => { o.rotation.y = t * 2; bob.position.y = Math.sin(t * 5) * 0.15; ring.scale.setScalar(1 + ((t * 1.5) % 1)); } };
  },
  'f-langues'() {
    const core = mesh(new THREE.IcosahedronGeometry(0.45, 1), std(0xc9ffb8, { flatShading: true, emissive: 0x1b3b14 }));
    const glyphs = ['A', 'Я', 'ب', '文', 'あ', 'Ω', 'अ', '한'].map((c, k) => { const s = sprite(c, ['#fff', '#c9ffb8'][k % 2]); s.scale.setScalar(0.95); return s; });
    return { obj: group(core, ...glyphs), spin: (o, t) => { core.rotation.y = t; glyphs.forEach((s, k) => { const a = t * 1.5 + k * (Math.PI / 4); s.position.set(Math.cos(a) * 1.05, Math.sin(a * 0.5 + k) * 0.35, Math.sin(a) * 1.05); }); } };
  },
  'f-beton'() {
    const tex = canvasTex(128, 128, (x) => { x.fillStyle = '#8f8f8b'; x.fillRect(0, 0, 128, 128); for (let k = 0; k < 400; k++) { x.fillStyle = `rgba(${k % 2 ? 255 : 0},${k % 2 ? 255 : 0},${k % 2 ? 255 : 0},.12)`; x.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } });
    const block = mesh(new THREE.BoxGeometry(1.3, 1, 1.3), std(0xffffff, { map: tex, roughness: 0.95 }));
    const grass = new THREE.Group(), blade = new THREE.ConeGeometry(0.05, 0.4, 4), green = std(0x4caf50, { emissive: 0x0f2b10 });
    for (let k = 0; k < 40; k++) { const g = mesh(blade, green, Math.random() * 1.2 - 0.6, 0.65, Math.random() * 1.2 - 0.6); g.rotation.z = Math.random() * 0.5 - 0.25; grass.add(g); }
    return { obj: group(block, grass), spin: (o, t) => { o.rotation.y = t * 0.9; o.rotation.x = 0.35; } };
  },
  'f-grippe'() {
    const m = std(0x7fd8ff, { emissive: 0x0b2a3a });
    const stem = mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.1, 12), m, 0, -0.5, 0);
    const armA = mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 12), m, -0.33, 0.35, 0); armA.rotation.z = 0.7;
    const armB = mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 12), m, 0.33, 0.35, 0); armB.rotation.z = -0.7;
    const tips = [[-0.66, 0.74], [0.66, 0.74]].map(([x, y]) => mesh(new THREE.SphereGeometry(0.17, 16, 12), glow(0xffffff), x, y, 0));
    return { obj: group(stem, armA, armB, ...tips), spin: (o, t) => { o.rotation.y = t * 2.2; o.rotation.z = Math.sin(t * 2) * 0.3; } };
  },
  'f-mine'() {
    const gear = new THREE.Group(), steel = std(0xb8bec7, { metalness: 0.35, roughness: 0.3 });
    gear.add(mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.25, 40), steel));
    for (let k = 0; k < 12; k++) { const tooth = mesh(new THREE.BoxGeometry(0.22, 0.25, 0.3), steel, Math.cos(k * Math.PI / 6) * 0.92, 0, Math.sin(k * Math.PI / 6) * 0.92); tooth.rotation.y = -k * Math.PI / 6; gear.add(tooth); }
    gear.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 24), std(0xd4af37, { metalness: 0.35, roughness: 0.2 })));
    gear.rotation.x = Math.PI / 2;
    return { obj: group(gear), spin: (o, t) => { gear.rotation.y = t * 4; o.rotation.x = 0.4; } };
  },
  'f-lune'() {
    const moon = bumpy(1, 5, craters(18, 4), std(0xd8d8d2, { flatShading: false, roughness: 1 }));
    const base = mesh(new THREE.SphereGeometry(0.18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), glow(0x9cc2ff, 0.9), 0, 0.98, 0);
    return { obj: group(moon, base), spin: (o, t) => { o.rotation.y = t * 0.7; o.rotation.z = 0.3; } };
  },
  'f-muraille'() {
    const trunk = mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.9, 10), std(0x7a5230), 0, -0.55, 0);
    const leaves = [[0, 0.2, 0, 0.6], [-0.35, 0.05, 0.1, 0.42], [0.35, 0.1, -0.1, 0.45], [0, 0.55, 0, 0.42]].map(([x, y, z, r]) => mesh(new THREE.IcosahedronGeometry(r, 1), std(0x3f9a52, { flatShading: true, emissive: 0x0e2a12 }), x, y, z));
    const sand = mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.18, 24), std(0xd4a373, { roughness: 1 }), 0, -1.05, 0);
    return { obj: group(trunk, ...leaves, sand), spin: (o, t) => { o.rotation.y = t * 1.1; o.rotation.z = Math.sin(t * 3) * 0.08; } };
  },
  'f-fusion'() {
    const shell = mesh(new THREE.TorusGeometry(0.8, 0.32, 20, 48), std(0xc3cad6, { metalness: 0.35, roughness: 0.35, transparent: true, opacity: 0.5 }));
    const plasma = mesh(new THREE.TorusGeometry(0.8, 0.14, 16, 64), glow(0xff5ad7, 0.95));
    const coils = new THREE.Group();
    for (let k = 0; k < 10; k++) { const c = mesh(new THREE.TorusGeometry(0.36, 0.05, 8, 20), std(0xd4af37, { metalness: 0.35 }), Math.cos(k * Math.PI / 5) * 0.8, Math.sin(k * Math.PI / 5) * 0.8, 0); c.rotation.y = Math.PI / 2; c.rotation.x = 0; c.lookAt(0, 0, 0); c.rotateY(Math.PI / 2); coils.add(c); }
    return { obj: group(shell, plasma, coils), spin: (o, t) => { o.rotation.x = 1.1; o.rotation.z = t * 0.8; plasma.material.color.setHSL(0.85 + Math.sin(t * 8) * 0.05, 1, 0.65); } };
  },
  'f-vide'() {
    const g = new THREE.Group(), box = new THREE.BoxGeometry(0.28, 0.28, 0.28), cubes = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
      if (Math.abs(i) < 2 && Math.abs(j) < 2 && Math.abs(k) < 2) continue;
      const c = mesh(box, std(0xf4f6fa, { transparent: true, emissive: 0x222222 }), i * 0.3, j * 0.3, k * 0.3); g.add(c); cubes.push(c);
    }
    return { obj: group(g), spin: (o, t) => { g.rotation.set(t * 0.6, t * 0.9, 0); cubes.forEach((c, n) => { const v = (Math.sin(t * 3 + n * 1.7) + 1) / 2; c.material.opacity = v < 0.3 ? 0.08 : 1; }); } };
  },
};

/* ---------- la scène 3D ---------- */
let renderer = null, scene = null, cam = null, canvas = null, key = null, model = null;
const insts = []; // un objet par balle en vol

function init() {
  if (renderer) return true;
  canvas = document.createElement('canvas');
  canvas.className = 'casse-3d';
  canvas.setAttribute('aria-hidden', 'true');
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
  } catch { renderer = null; return false; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  cam = new THREE.OrthographicCamera(0, 1, 0, -1, -2000, 2000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-1, 1.4, 2); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9cc2ff, 1.2); rim.position.set(1, -0.5, -1); scene.add(rim);
  document.body.append(canvas);
  resize();
  return true;
}
function resize() {
  if (!renderer) return;
  renderer.setSize(innerWidth, innerHeight, false);
  cam.right = innerWidth; cam.bottom = -innerHeight; cam.updateProjectionMatrix();
}

/** Rayon affiché d'un objet en pixels (un peu plus grand que la balle, pour bien le voir). */
export const SIZE = (k) => (POWER[k] === 'heavy' ? 34 : 26);

/** La balle devient l'objet k (ou redevient une simple étincelle si k est null). */
export function become(k) {
  if (!init()) return false;
  clearInsts();
  key = MODELS[k] ? k : null;
  model = null;
  canvas.dataset.on = key ? 'true' : 'false';
  return !!key;
}
function clearInsts() {
  for (const i of insts.splice(0)) scene.remove(i.obj);
}

/** Une image : un objet par balle, posé à ses coordonnées. */
export function render(balls, t) {
  if (!renderer || !key) return;
  if (innerWidth !== cam.right || -innerHeight !== cam.bottom) resize();
  while (insts.length < balls.length) {
    const m = MODELS[key]();
    m.obj.scale.setScalar(SIZE(key));
    scene.add(m.obj);
    insts.push(m);
  }
  while (insts.length > balls.length) scene.remove(insts.pop().obj);
  balls.forEach((b, n) => {
    const m = insts[n];
    m.obj.position.set(b.x, -b.y, 0);
    m.spin(m.obj, t + n * 0.7, b);
  });
  renderer.render(scene, cam);
}

export function active() { return key; }

export function dispose() {
  if (!renderer) return;
  clearInsts();
  key = null;
  renderer.dispose();
  canvas.remove();
  renderer = null; scene = null; cam = null; canvas = null;
}
