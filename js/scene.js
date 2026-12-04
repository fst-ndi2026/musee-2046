/* One canvas, one point cloud, six shapes computed in the vertex shader:
   0 entry sphere · 1 orbits (room 1) · 2 concentric gravitational waves (room 2) · 3 accelerator ring, collisions, crack (room 3)
   4 seed that grows into branches (room 4) · 5 dispersion and blur (room 5, exit).
   Morph = per-particle lag. The sky shader carries the palette, stars, the speed streaks of the dive and the frost dots. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createGallery } from './galerie.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* palettes: sky top, sky bottom, glow, glow strength, stars, frost dots, bloom, light (1 = light sky) */
const PAL = [
  { top: '#e6e8ea', bot: '#f4f5f6', glow: '#f8c8a8', g: 0.3, stars: 0, dots: 1, bloom: 0, light: 1 },         // 0 entry
  { top: '#030816', bot: '#0d1d42', glow: '#2a4fa0', g: 0.6, stars: 1, dots: 0, bloom: 0.75, light: 0 },       // 1 night
  { top: '#030405', bot: '#12161c', glow: '#4d5d74', g: 0.35, stars: 0.15, dots: 0, bloom: 0.6, light: 0 },    // 2 cinema
  { top: '#140602', bot: '#3a1406', glow: '#ff7a2a', g: 0.45, stars: 0.25, dots: 0, bloom: 0.85, light: 0 },   // 3 energy
  { top: '#0f3322', bot: '#4fa36e', glow: '#d9ffb0', g: 0.5, stars: 0.1, dots: 0, bloom: 0.55, light: 0 },     // 4 growth
  { top: '#f3f2ee', bot: '#ffffff', glow: '#fffdf0', g: 0.5, stars: 0, dots: 0, bloom: 0, light: 1 },          // 5 overexposed
  { top: '#e6e8ea', bot: '#f4f5f6', glow: '#e9ebee', g: 0.2, stars: 0, dots: 1, bloom: 0, light: 1 }          // 6 exit
].map((p) => ({ ...p, top: new THREE.Color(p.top), bot: new THREE.Color(p.bot), glow: new THREE.Color(p.glow) }));
/* "you are here": the amber room cools down into a pale dawn */
const DIVE = { top: new THREE.Color('#1b3a8c'), bot: new THREE.Color('#5a86e0'), glow: new THREE.Color('#9fc0ff') };
const HERE = { top: new THREE.Color('#0d1c1d'), bot: new THREE.Color('#4a625c'), glow: new THREE.Color('#c8ffe0') };

export function createScene(canvas, { mobile, reduce }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
  } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 200);
  camera.position.set(0, 0, 7);

  /* ---------- sky ---------- */
  const skyMat = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: {
      uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uG: { value: 0 },
      uStars: { value: 0 }, uDots: { value: 0 }, uT: { value: 0 }, uWarp: { value: 0 }, uWarpPh: { value: 0 }, uWarpCol: { value: new THREE.Color() },
      uGlowAt: { value: new THREE.Vector2(0.5, 0.5) }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) }, uDpr: { value: dpr }
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: `
      uniform vec3 uTop, uBot, uGlow, uWarpCol; uniform float uG, uStars, uDots, uT, uWarp, uWarpPh, uDpr; uniform vec2 uRes, uGlowAt; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 c = mix(uBot, uTop, smoothstep(0.0, 1.0, vUv.y));
        vec2 a = vec2(uRes.x / uRes.y, 1.0);
        float g = 1.0 - smoothstep(0.0, 0.8, distance(vUv * a, uGlowAt * a));
        c = mix(c, uGlow, g * uG);
        vec2 px = gl_FragCoord.xy / uDpr;
        // stars
        vec2 sp = (px + vec2(uT * 4.0, 0.0)) / 3.0;
        vec2 cell = floor(sp); vec2 f = fract(sp) - 0.5;
        float r = h(cell); float star = step(0.985, r) * (1.0 - smoothstep(0.05, 0.22, length(f)));
        star *= 0.55 + 0.45 * sin(uT * (1.0 + r * 3.0) + r * 40.0);
        c += vec3(0.85, 0.9, 1.0) * star * uStars * (1.0 - uWarp);
        // speed: stars stretched into streaks running out from the centre
        if (uWarp > 0.001) {
          vec2 q = (vUv - 0.5) * a; float rad = length(q);
          float an = atan(q.y, q.x) / 6.2831853 + 0.5;
          float n = 300.0; float b = floor(an * n); float fb = fract(an * n) - 0.5;
          float h1 = h(vec2(b, 1.7)), h2 = h(vec2(b, 9.1));
          float head = fract(h2 + uWarpPh * (0.6 + h1)) * 1.3;
          float len = uWarp * (0.05 + 0.55 * head);
          float along = smoothstep(head - len, head, rad) * step(rad, head);
          float wpx = abs(fb) / n * 6.2831853 * rad * uRes.y;
          float line = 1.0 - smoothstep(0.4, 1.5, wpx);
          float s = along * line * step(0.45, h1) * smoothstep(0.03, 0.2, rad) * uWarp;
          c = mix(c, uWarpCol, clamp(s * 1.3, 0.0, 1.0));
          c = mix(c, uWarpCol * 0.6 + c * 0.4, uWarp * 0.25 * (1.0 - smoothstep(0.0, 0.25, rad)));   // the tunnel's vanishing point glows
        }
        // frost dot matrix (entry, exit)
        vec2 p = mod(gl_FragCoord.xy, 24.0 * uDpr) - 12.0 * uDpr;
        float dt = (1.0 - smoothstep(1.0 * uDpr, 1.7 * uDpr, length(p))) * smoothstep(0.55, 1.0, vUv.y) * 0.35;
        c = mix(c, vec3(1.0), dt * uDots);
        gl_FragColor = vec4(c, 1.0);
      }`
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  /* ---------- the cloud ---------- */
  const N = mobile ? 3200 : 9000;
  const aR = new Float32Array(N * 4), aSph = new Float32Array(N * 3), aLag = new Float32Array(N);
  const GA = Math.PI * (3 - Math.sqrt(5));
  seed = 11;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), t = GA * i, j = 0.95 + rnd() * 0.07;
    aSph.set([Math.cos(t) * r * j, y * j, Math.sin(t) * r * j], i * 3);
    aR.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    aLag[i] = rnd();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(aSph, 3));
  geo.setAttribute('aSph', new THREE.BufferAttribute(aSph, 3));
  geo.setAttribute('aR', new THREE.BufferAttribute(aR, 4));
  geo.setAttribute('aLag', new THREE.BufferAttribute(aLag, 1));

  const cloudMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uFrom: { value: 0 }, uTo: { value: 0 }, uK: { value: 0 }, uT: { value: 0 },
      uOffA: { value: new THREE.Vector3() }, uOffB: { value: new THREE.Vector3() }, uScA: { value: 1 }, uScB: { value: 1 },
      uFlash: { value: 0 }, uHere: { value: 0 }, uGrow: { value: 0 }, uDecay: { value: 0 }, uInk: { value: 0 }, uScale: { value: innerHeight * dpr * 0.03 }
    },
    vertexShader: `
      attribute vec3 aSph; attribute vec4 aR; attribute float aLag;
      uniform float uFrom, uTo, uK, uT, uScA, uScB, uFlash, uHere, uGrow, uDecay, uScale, uInk;
      uniform vec3 uOffA, uOffB;
      varying vec3 vCol; varying float vA; varying float vSoft;
      const float TAU = 6.2831853;
      mat3 rx(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
      mat3 ry(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
      mat3 rz(float a){ float c = cos(a), s = sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
      float hs(float x){ return fract(sin(x * 91.7) * 43758.5453); }

      vec3 shape(float id, out vec3 col, out float al, out float sz, out float soft){
        sz = 0.6 + aR.w * 1.1; al = 0.95; soft = 0.0;
        if (id < 0.5) {                               // 0 · entry sphere
          vec3 p = ry(uT * 0.25) * aSph;
          bool core = length(aSph.xy) < 0.55 && aSph.z > -0.2;
          vec3 grey = vec3(0.43, 0.46, 0.53), ember = vec3(1.0, 0.54, 0.24), peach = vec3(0.97, 0.78, 0.66);
          col = core ? mix(ember, peach, aR.x * 0.5) : (aR.y < 0.35 ? vec3(1.0) : grey);
          return p * (1.0 + 0.04 * sin(uT * 1.6 + aR.z * 6.0));
        }
        if (id < 1.5) {                               // 1 · orbits
          if (aR.x < 0.05) {
            float rr = 0.16 * pow(aR.y, 0.5); float th = aR.z * TAU, ph = acos(2.0 * aR.w - 1.0);
            col = vec3(1.0, 0.86, 0.6); sz *= 1.3;
            return vec3(sin(ph) * cos(th), cos(ph), sin(ph) * sin(th)) * rr;
          }
          float j = floor((aR.x - 0.05) / 0.95 * 9.0);
          float r = 0.42 + j * 0.2;
          float sp = 0.55 / pow(r, 1.5);
          float ph0 = fract(j * 0.618) * TAU;
          bool body = aR.z < 0.1;
          float a = body ? ph0 + uT * sp + (aR.y - 0.5) * 0.14 : aR.y * TAU + uT * sp * 0.25;
          vec3 p;
          if (j > 7.5) {
            float e = 0.25; float rr = 1.95 * (1.0 - e * e) / (1.0 + e * cos(a));
            p = rx(0.3) * vec3(cos(a) * rr + 0.35, 0.0, sin(a) * rr);
            col = vec3(0.62, 0.66, 0.74); al = body ? 0.55 : 0.28;
          } else {
            p = vec3(cos(a) * r, 0.0, sin(a) * r);
            col = mix(vec3(0.55, 0.7, 1.0), vec3(0.9, 0.95, 1.0), aR.w);
            al = body ? 1.0 : 0.6;
          }
          if (body) { p += (aR.wzy - 0.5) * 0.06; sz *= 1.25; col = mix(col, vec3(1.0, 0.95, 0.85), 0.4); }
          else p.y += (aR.w - 0.5) * 0.015;
          return rx(1.12) * rz(-0.12) * p;
        }
        if (id < 2.5) {                               // 2 · two black holes spiralling, gravitational waves rolling out
          if (aR.x < 0.07) {
            float w = uT * 2.4; float side = aR.x < 0.035 ? 0.0 : 3.14159;
            vec3 c = vec3(cos(w + side), 0.0, sin(w + side)) * 0.16;
            float th = aR.z * TAU, ph = acos(2.0 * aR.w - 1.0);
            col = vec3(0.95, 0.97, 1.0); sz *= 1.2;
            return rx(1.15) * (c + vec3(sin(ph) * cos(th), cos(ph), sin(ph) * sin(th)) * 0.05 * pow(aR.y, 0.4));
          }
          float ring = floor(aR.y * 11.0);
          float rad = 0.25 + fract(ring / 11.0 + uT * 0.035) * 2.5;
          float a = aR.z * TAU;
          rad *= 1.0 + 0.05 * cos(2.0 * a - uT * 2.4) * (1.0 - rad / 3.0);          // quadrupole stretch
          vec3 p = vec3(cos(a) * rad, 0.0, sin(a) * rad);
          p.y = sin(rad * 5.0 - uT * 2.0) * 0.06 * (1.0 - rad / 3.0) + (aR.w - 0.5) * 0.02;
          float fade = smoothstep(2.75, 1.2, rad) * smoothstep(0.2, 0.45, rad);
          col = mix(vec3(0.5, 0.6, 0.75), vec3(0.92, 0.96, 1.0), fade);
          al = 0.85 * fade; sz *= 0.8;
          return rx(1.15) * rz(0.1) * p;
        }
        if (id < 3.5) {                               // 3 · accelerator ring, collisions, crack at "you are here"
          bool fast = aR.x < 0.22;
          float a0 = aR.y * TAU;
          float a = a0 + (fast ? uT * (2.2 + aR.z * 2.5) : uT * 0.04);
          float R = 1.75, tube = fast ? 0.02 : 0.07 * sqrt(aR.z);
          float tw = aR.w * TAU;
          vec3 p = vec3(cos(a) * (R + cos(tw) * tube), sin(tw) * tube, sin(a) * (R + cos(tw) * tube));
          col = fast ? vec3(1.0, 0.88, 0.62) : mix(vec3(1.0, 0.42, 0.1), vec3(1.0, 0.66, 0.3), aR.z);
          al = fast ? 1.0 : 0.7; sz *= fast ? 1.35 : 0.9;
          vec3 hit = vec3(aR.x < 0.5 ? R : -R, 0.0, 0.0);
          vec3 d = normalize(p - hit * 0.98 + (aR.wzy - 0.5) * 0.4);
          p += d * uFlash * (0.15 + aR.w * 0.45);
          col = mix(col, vec3(1.0, 0.9, 0.75), uFlash * 0.25);   // soft: no big brightness jump (MOT-09)
          // crack: the ring breaks into 7 arcs that drift apart and cool down
          float sg = floor(fract(a / TAU) * 7.0), ma = (sg + 0.5) / 7.0 * TAU;
          float gap = smoothstep(0.0, 0.05, abs(fract(fract(a / TAU) * 7.0) - 0.5) - 0.42);
          p += vec3(cos(ma), (hs(sg) - 0.5) * 0.8, sin(ma)) * uHere * (0.25 + hs(sg + 3.0) * 0.5);
          al *= 1.0 - uHere * gap;
          col = mix(col, vec3(0.78, 1.0, 0.88), uHere * 0.75);
          return rx(1.18) * rz(0.18 + uHere * 0.25) * p;
        }
        if (id < 4.5) {                               // 4 · a seed, then branches growing upwards
          vec3 base = vec3(0.0, -1.5, 0.0);
          if (aR.x < 0.1) {
            float th = aR.z * TAU, ph = acos(2.0 * aR.w - 1.0);
            col = vec3(0.92, 1.0, 0.75); sz *= 1.2;
            return base + vec3(sin(ph) * cos(th), cos(ph) * 1.3, sin(ph) * sin(th)) * 0.14 * pow(aR.y, 0.5) * (1.0 + 0.4 * uGrow);
          }
          if (aR.x < 0.24) {                          // spores drifting up
            float y = fract(aR.y + uT * 0.025) * 3.6 - 1.6;
            col = vec3(0.85, 1.0, 0.8); al = 0.5 * smoothstep(2.0, 1.2, y); sz *= 0.7;
            return vec3((aR.z - 0.5) * 3.4 + sin(uT * 0.4 + aR.w * 9.0) * 0.1, y, (aR.w - 0.5) * 1.5);
          }
          float b = floor(aR.y * 9.0), t = aR.z;
          float th = (b / 8.0 - 0.5) * 1.9 + (hs(b) - 0.5) * 0.3;
          float reach = 0.45 + 0.55 * hs(b + 7.0);
          float g = clamp(uGrow * 1.25 - b * 0.03, 0.0, 1.0) * reach;      // how far this branch has grown
          float tt = min(t, g);
          vec3 p = base + vec3(sin(th) * tt * 2.0 + sin(tt * 4.0 + b) * 0.18 * tt, tt * 2.9 * cos(th * 0.5), cos(b * 1.7) * 0.4 * tt);
          bool leaf = aR.w > 0.86;
          if (leaf) { p += (vec3(hs(aR.w * 13.0), hs(aR.w * 7.0), hs(aR.w * 3.0)) - 0.5) * 0.18; }
          float tip = smoothstep(g - 0.08, g, t);
          col = leaf ? vec3(0.78, 1.0, 0.55) : mix(vec3(0.55, 0.85, 0.6), vec3(0.95, 1.0, 0.85), tip);
          al = (t > g + 0.001 ? 0.25 : 0.95); sz *= leaf ? 1.3 : 0.85;
          return p;
        }
        // 5 · dispersion: memories scatter and go soft
        float spread = 1.3 + aR.w * 2.0 * (0.5 + uDecay);
        vec3 p = aSph * spread + vec3(sin(uT * 0.1 + aR.x * 6.0), cos(uT * 0.08 + aR.y * 6.0), sin(uT * 0.07 + aR.z * 6.0)) * (0.2 + uDecay * 0.5);
        col = vec3(0.42, 0.44, 0.5) + aR.z * 0.15; al = (0.25 + 0.3 * aR.z) * (1.0 - uDecay * 0.6); sz *= 0.9 + uDecay * 1.4; soft = uDecay;
        return p;
      }

      void main(){
        vec3 cA, cB; float aA, aB, sA, sB, fA, fB;
        vec3 A = shape(uFrom, cA, aA, sA, fA) * uScA + uOffA;
        vec3 B = shape(uTo, cB, aB, sB, fB) * uScB + uOffB;
        float k = clamp(uK * 1.6 - aLag * 0.6, 0.0, 1.0);
        k = k * k * (3.0 - 2.0 * k);
        vec3 p = mix(A, B, k);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vCol = mix(cA, cB, k) * (1.0 + uFlash * 0.1);
        // in the white gallery of room 1 the orrery is drawn in ink (pale points would vanish on white)
        vCol = mix(vCol, vCol * vec3(0.16, 0.18, 0.24), uInk);
        vSoft = mix(fA, fB, k);
        vA = mix(aA, aB, k) * smoothstep(0.08, 0.6, -mv.z);
        float s = mix(sA, sB, k) * uScale * pow(mix(uScA, uScB, k), 0.55) / max(0.05, -mv.z);
        gl_PointSize = min(s, 56.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec3 vCol; varying float vA; varying float vSoft;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, mix(0.12, 0.0, vSoft), d) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vCol, a); }`
  });
  const cloud = new THREE.Points(geo, cloudMat);
  cloud.frustumCulled = false; scene.add(cloud);
  /* mission F: room 1 is a gallery (js/galerie.js); the cloud of room 1 becomes the orrery at the far end */
  const gallery = createGallery({ scene, mobile, reduce });
  const baseCam = new THREE.Vector3(), camDelta = new THREE.Vector3();
  let lastGr = { g: 0, drive: false, ink: 0, dark: 0 };

  function puffTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const puff = puffTexture();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#f8c8a8', transparent: true, depthWrite: false, opacity: 0.5 }));
  scene.add(halo);
  const flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#ffb37a', transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }));
  scene.add(flashSprite);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth * (mobile ? 0.5 : 1), innerHeight * (mobile ? 0.5 : 1)), 0.3, 0.6, 0.6);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const tTop = new THREE.Color(), tBot = new THREE.Color(), tGlow = new THREE.Color();
  const halfH = Math.tan(THREE.MathUtils.degToRad(17.5));
  let lastT = 0, phase = 0;

  function palette(pv, here) {
    const a = Math.floor(clamp(pv, 0, 5.999)), k = pv - a, A = PAL[a], B = PAL[Math.min(6, a + 1)];
    tTop.copy(A.top).lerp(B.top, k); tBot.copy(A.bot).lerp(B.bot, k); tGlow.copy(A.glow).lerp(B.glow, k);
    if (a === 0 && k > 0) { const w = Math.sin(Math.PI * k) * 0.75; tTop.lerp(DIVE.top, w); tBot.lerp(DIVE.bot, w); tGlow.lerp(DIVE.glow, w); }   // light → deep blue, never grey
    if (here > 0) { tTop.lerp(HERE.top, here); tBot.lerp(HERE.bot, here); tGlow.lerp(HERE.glow, here); }
    return { g: lerp(A.g, B.g, k), stars: lerp(A.stars, B.stars, k), dots: lerp(A.dots, B.dots, k), bloom: lerp(A.bloom, B.bloom, k), light: lerp(A.light, B.light, k) };
  }

  /* where each room's cloud sits, so it frames the room's own composition (x, y in half-screens, scale) */
  function place(id, hw, hh, portrait) {
    if (portrait) return [[0, 0.1, 0.62], [0, 0.18, 0.62], [0, -0.1, 0.6], [0, 0.2, 0.55], [0, 0.0, 0.62], [0, 0.0, 0.8]][id];
    return [[0, 0, 1], [-0.28, -0.08, 1.05], [0.3, 0.0, 1.0], [0.3, 0.02, 0.95], [-0.05, -0.05, 1.0], [0, 0, 1.1]][id];
  }

  /* st: d (entry dive 0..1), from, to, k (room shapes and morph), pal, here, warp, flash, grow, decay, orb {x,y,r}, time */
  function render(st) {
    const vw = innerWidth, vh = innerHeight, aspect = vw / vh, t = st.time;
    const D = 7, hh = halfH * D, hw = hh * aspect, portrait = aspect < 0.9;
    const ox = (st.orb.x / vw * 2 - 1) * hw, oy = -(st.orb.y / vh * 2 - 1) * hh, orad = st.orb.r / (vh / 2) * hh;
    const roomZ = -13;
    const z = st.d;
    const dive = reduce ? (z < 0.5 ? 0 : 1) : ease(smooth(0.0, 0.5, z));
    const settle = reduce ? (z < 0.5 ? 0 : 1) : smooth(0.3, 0.75, z);
    const f = dive * (D + 6) / D;
    camera.position.set(ox * f * (1 - settle), oy * f * (1 - settle), D - dive * (D + 6));
    camera.lookAt(camera.position.x, camera.position.y, camera.position.z - 1);

    const u = cloudMat.uniforms;
    const pA = place(st.from, hw, hh, portrait), pB = place(st.to, hw, hh, portrait);
    if (z < 1) {
      u.uFrom.value = 0; u.uTo.value = 1; u.uK.value = reduce ? (z < 0.5 ? 0 : 1) : smooth(0.25, 0.85, z);
      u.uOffA.value.set(ox, oy, 0); u.uScA.value = orad;
      u.uOffB.value.set((pB[0] + (st.oxB || 0)) * hw, pB[1] * hh, roomZ); u.uScB.value = pB[2];
    } else {
      u.uFrom.value = st.from; u.uTo.value = st.to; u.uK.value = st.k;
      // passing through a doorway: the old cloud comes at the camera, the new one arrives from the back
      const push = reduce ? 0 : smooth(0, 0.6, st.k) * 6, pull = reduce ? 0 : (1 - smooth(0.4, 1, st.k)) * 8;
      u.uOffA.value.set((pA[0] + (st.oxA || 0)) * hw, pA[1] * hh, roomZ + push); u.uScA.value = pA[2];
      u.uOffB.value.set((pB[0] + (st.oxB || 0)) * hw, pB[1] * hh, roomZ - pull); u.uScB.value = pB[2];
    }
    u.uT.value = reduce ? 0 : t;
    u.uFlash.value = reduce ? 0 : st.flash;
    u.uHere.value = st.here; u.uGrow.value = st.grow; u.uDecay.value = st.decay;

    const entryVis = 1 - smooth(0.1, 0.3, z);
    halo.position.set(ox, oy, -0.2); halo.scale.setScalar(orad * 3.4);
    halo.material.opacity = 0.5 * entryVis; halo.visible = entryVis > 0;
    flashSprite.position.set(pB[0] * hw, pB[1] * hh, roomZ + 0.5);
    flashSprite.material.opacity = u.uFlash.value * 0.12; flashSprite.scale.setScalar(2 + u.uFlash.value * 1.5);

    const P = palette(st.pal, st.here);
    const s = skyMat.uniforms;
    s.uTop.value.copy(tTop); s.uBot.value.copy(tBot); s.uGlow.value.copy(tGlow);
    s.uG.value = P.g; s.uStars.value = P.stars; s.uDots.value = P.dots; s.uT.value = reduce ? 0 : t;
    const g = z < 1 ? [0.5, 0.5] : [0.5 + pB[0] * 0.5, 0.5 + pB[1] * 0.5];
    s.uGlowAt.value.set(g[0], g[1]);
    const dt = clamp(t - lastT, 0, 0.1); lastT = t; phase += dt * (0.25 + st.warp * 0.9);
    s.uWarp.value = st.warp; s.uWarpPh.value = phase;
    s.uWarpCol.value.set(P.light > 0.5 ? '#2a3f78' : '#dfe8ff');

    // the gallery of room 1 takes the camera when it shows; the room-1 cloud hangs at the orrery
    baseCam.copy(camera.position);
    const gr = lastGr = gallery.pose(st.gal || { t: 'none' }, camera, vw, vh);
    if (gr.drive) {
      // the visitor walks the corridor: the clouds keep their place on screen (they travel with the eyes), so the
      // moment the corridor hands the camera back, at the doorway of room 2, nothing jumps
      camDelta.subVectors(camera.position, baseCam);
      u.uOffA.value.add(camDelta); u.uOffB.value.add(camDelta);
    }
    if (gr.g > 0.001) {
      // each room of the past shows its cloud as its central work (room 1 the orrery, 2 the black holes, 3 the ring)
      const SA = gallery.sculpture(z < 1 ? 0 : st.from), SB = gallery.sculpture(z < 1 ? 1 : st.to);
      if (SA) { u.uOffA.value.lerp(SA.p, gr.g); u.uScA.value = lerp(u.uScA.value, SA.sc, gr.g); }
      if (SB) { u.uOffB.value.lerp(SB.p, gr.g); u.uScB.value = lerp(u.uScB.value, SB.sc, gr.g); }
      halo.visible = halo.visible && gr.g < 0.5; flashSprite.material.opacity *= 1 - gr.g;
    }
    bloom.threshold = lerp(0.55, 1.0, P.light);
    bloom.strength = P.bloom * (1 - P.light) + u.uFlash.value * 0.08;
    // the white gallery: (almost) no bloom
    // the white rooms: (almost) no bloom; the projection room keeps a little, for its screens and aisle lights
    if (gr.g > 0.001) { const w = gr.g * (1 - (gr.dark || 0) * 0.6); bloom.strength *= 1 - 0.97 * w; bloom.threshold = lerp(bloom.threshold, 1.0, w); }
    u.uInk.value = gr.ink ?? 0;
    composer.render();
  }

  function resize() {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    gallery.framing(innerWidth / innerHeight);
    renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
    skyMat.uniforms.uRes.value.set(innerWidth, innerHeight);
    cloudMat.uniforms.uScale.value = innerHeight * dpr * 0.03;
  }

  return {
    render, resize, gallery,
    // for the checks: the painting on show, on screen (CSS px), and the camera
    paintRect: () => gallery.frameRect(camera, innerWidth, innerHeight),
    cam: () => ({ x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: camera.rotation.y, fov: camera.fov, zoom: camera.zoom, g: lastGr.g, drive: lastGr.drive, off: camera.view && camera.view.enabled ? [camera.view.offsetX, camera.view.offsetY] : [0, 0] })
  };
}
