/* Casse-musée — mode démolition (défi « Casse-site »).
   La balle parcourt l'écran entier ; les briques sont les vrais éléments du musée :
   les 21 souvenirs (cartels) et quelques éléments (titres, en-tête).
   Le moteur du musée n'est jamais modifié : quand un élément casse, on anime une COPIE posée au même endroit
   et l'original est seulement masqué (classe .casse-broken). Quitter remet tout en place.

   Événements émis sur window (CustomEvent, données dans event.detail) :
     casse:start  { lives, total }
     casse:break  { kind: 'piece' | 'element', year, title, room, score, combo, remaining }
     casse:end    { won, score, broken, durationMs }
     casse:quit   { broken, score } */
import { bounceWalls, collideBallRect, normalizeSpeed, paddleBounce, points } from './engine.js';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// :not(.casse-ghost) : la copie qui tombe ne doit jamais redevenir une brique.
const PIECES = '.room .cartels > .cartel:not(.casse-ghost)';
const ELEMENTS = ['.entry h1', '.entry-sub', '.room-head h2', '.room-head .kicker', '.hd-brand', '#tSortie']
  .map((s) => `${s}:not(.casse-ghost)`).join(', ');
const ALL = `${PIECES}, ${ELEMENTS}`;

const R = 9, PW = 140, PH = 14, BASE = 440, MAX = 720, LIVES = 3, UNDO_COST = 50;

let phase = 'off';
let W = 0, H = 0, raf = 0, last = 0;
let ctx = null, canvas = null, hud = null, msg = null, msgTimer = 0;
let balls = [], speed = BASE;
const paddle = { x: 0, y: 0, w: PW, h: PH };
const keys = { l: false, r: false };
let score = 0, lives = LIVES, combo = 0, broken = 0, elapsed = 0;
let hp = new WeakMap();
let stack = [];
const ghosts = new Map();
let total = 0;

/* ---------- utilitaires ---------- */

const emit = (name, detail) => dispatchEvent(new CustomEvent(name, { detail }));
const isPiece = (el) => el.matches(PIECES);
const maxHp = (el) => (isPiece(el) ? 3 : el.matches('h1, h2') ? 2 : 1);
const remaining = () => total - document.querySelectorAll(`${PIECES}.casse-broken`).length;

function info(el) {
  const card = el.closest('.cartel');
  const room = el.closest('.room');
  return {
    year: card ? Math.floor(parseFloat(card.dataset.year)) : null,
    title: (card?.querySelector('h3') ?? el).textContent.trim().replace(/\s+/g, ' ').slice(0, 80),
    room: room ? Number(room.dataset.room) : null,
  };
}

/** Un élément n'est touchable que s'il est vraiment visible à l'écran. */
function shown(el) {
  for (let n = el, o = 1; n && n !== document.body; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    o *= parseFloat(cs.opacity);
    if (o < 0.5) return false;
  }
  return true;
}

/* ---------- interface ---------- */

function buildUi() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.className = 'casse-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  ctx = canvas.getContext('2d');

  hud = document.createElement('div');
  hud.className = 'casse-hud';
  hud.setAttribute('role', 'region');
  hud.setAttribute('aria-label', 'Casse-musée');
  hud.innerHTML = `
    <p class="casse-stats">
      <span>Score <b data-k="score">0</b></span>
      <span>Vies <b data-k="lives"></b></span>
      <span>Souvenirs <b data-k="left"></b></span>
      <span class="casse-combo">×<b data-k="combo">1</b></span>
    </p>
    <p class="casse-actions">
      <button type="button" data-a="primary">Lancer</button>
      <button type="button" data-a="undo" title="Réparer le dernier élément cassé (−${UNDO_COST})">Ctrl+Z</button>
      <button type="button" data-a="repair">Tout réparer</button>
      <button type="button" data-a="quit">Quitter</button>
    </p>`;
  hud.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'primary') primary();
    else if (a === 'undo') undo();
    else if (a === 'repair') repairAll(true);
    else if (a === 'quit') quit();
  });

  msg = document.createElement('p');
  msg.className = 'casse-msg';
  msg.setAttribute('aria-live', 'polite');

  document.body.append(canvas, hud, msg);
}

function say(text) {
  msg.textContent = text;
  msg.dataset.on = 'true';
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => (msg.dataset.on = 'false'), 3800);
}

function renderHud() {
  const set = (k, v) => (hud.querySelector(`[data-k="${k}"]`).textContent = v);
  set('score', score);
  set('lives', '♥'.repeat(Math.max(lives, 0)) || '–');
  set('left', `${remaining()}/${total}`);
  set('combo', Math.min(Math.max(combo, 1), 5));
  const b = hud.querySelector('[data-a="primary"]');
  b.textContent = phase === 'ready' ? 'Lancer' : phase === 'paused' ? 'Reprendre' : phase === 'over' ? 'Rejouer' : 'Pause';
  hud.querySelector('[data-a="undo"]').disabled = !stack.length;
}

function setPhase(p) {
  phase = p;
  root.dataset.casse = p;
  renderHud();
}

/* ---------- commandes ---------- */

export function start() {
  buildUi();
  repairAll(false);
  total = document.querySelectorAll(PIECES).length;
  score = 0; lives = LIVES; combo = 0; broken = 0; elapsed = 0; speed = BASE;
  fit();
  paddle.x = (W - paddle.w) / 2;
  balls = [newBall()];
  if (!listening) listen(true);
  (document.activeElement)?.blur?.();
  setPhase('ready');
  say('Mode démolition : déplacez la raquette (souris, ← →) et lancez la balle (clic ou Entrée). Faites défiler pour changer de souvenir.');
  emit('casse:start', { lives, total });
  loop();
}

function launch() {
  if (phase !== 'ready') return;
  const a = ((Math.random() * 50 - 25) * Math.PI) / 180;
  for (const b of balls) { b.vx = speed * Math.sin(a); b.vy = -speed * Math.cos(a); }
  setPhase('playing');
  loop();
}

function primary() {
  if (phase === 'ready') launch();
  else if (phase === 'playing') setPhase('paused');
  else if (phase === 'paused') { setPhase('playing'); loop(); }
  else if (phase === 'over') start();
}

function togglePause() {
  if (phase === 'playing') setPhase('paused');
  else if (phase === 'paused') { setPhase('playing'); loop(); }
}

export function quit() {
  if (phase === 'off') return;
  emit('casse:quit', { broken, score });
  repairAll(false);
  balls = [];
  listen(false);
  setPhase('off');
  delete root.dataset.casse;
  ctx?.clearRect(0, 0, W, H);
  cancelAnimationFrame(raf); raf = 0;
}

/** Ctrl+Z : répare le dernier élément cassé, contre des points. */
function undo() {
  const el = stack[stack.length - 1];
  if (!el || phase === 'off') return;
  if (score < UNDO_COST) { say(`Ctrl+Z coûte ${UNDO_COST} points : pas assez pour réparer.`); return; }
  stack.pop();
  score -= UNDO_COST;
  restore(el);
  say(`Souvenir réparé : ${info(el).title} (−${UNDO_COST}).`);
  renderHud();
}

function repairAll(announce) {
  document.querySelectorAll(ALL).forEach(restore);
  stack = [];
  hp = new WeakMap();
  if (announce) { say('Le musée est réparé.'); renderHud(); }
}

function restore(el) {
  el.classList.remove('casse-broken', 'casse-hit1', 'casse-hit2');
  hp.delete(el);
  const g = ghosts.get(el);
  if (g) { g.getAnimations().forEach((a) => a.cancel()); g.remove(); ghosts.delete(el); }
}

/* ---------- entrées ---------- */

let listening = false;
const onKey = (e) => {
  if (phase === 'off' || e.target.closest?.('input, textarea, select')) return;
  const k = e.key, down = e.type === 'keydown';
  if (k === 'ArrowLeft' || k === 'ArrowRight') {
    // ← → déplacent la raquette : le musée ne doit pas les recevoir pendant la partie.
    e.preventDefault(); e.stopImmediatePropagation();
    keys[k === 'ArrowLeft' ? 'l' : 'r'] = down;
    if (down) loop();
  } else if (down && k === 'Enter' && !e.target.closest?.('button, a')) {
    e.preventDefault(); primary();
  } else if (down && k === 'Escape') {
    e.preventDefault(); togglePause();
  } else if (down && (e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') {
    e.preventDefault(); undo();
  }
};
const onMove = (e) => {
  if (phase === 'ready' || phase === 'playing') movePaddle(e.clientX - paddle.w / 2);
};
const onDown = (e) => {
  onMove(e);
  if (phase === 'ready' && !e.target.closest?.('button, a, input, .casse-hud')) launch();
};
const onResize = () => { fit(); };

function listen(on) {
  const m = on ? 'addEventListener' : 'removeEventListener';
  window[m]('keydown', onKey, true);
  window[m]('keyup', onKey, true);
  window[m]('pointermove', onMove);
  window[m]('pointerdown', onDown);
  window[m]('resize', onResize);
  listening = on;
}

/* ---------- boucle ---------- */

function loop() {
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}

function frame(t) {
  const dt = Math.min(0.033, (t - last) / 1000);
  last = t;
  if (innerWidth !== W || innerHeight !== H) fit();
  const dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
  if (dir && (phase === 'ready' || phase === 'playing')) movePaddle(paddle.x + dir * 640 * dt);
  if (phase === 'playing') update(dt);
  draw();
  raf = phase === 'ready' || phase === 'playing' ? requestAnimationFrame(frame) : 0;
}

function update(dt) {
  elapsed += dt * 1000;

  // 1. lecture : les briques visibles en ce moment
  const bricks = [];
  for (const el of document.querySelectorAll(ALL)) {
    if (el.classList.contains('casse-broken')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
    if (!shown(el)) continue;
    bricks.push({ el, rect: { x: r.left, y: r.top, w: r.width, h: r.height } });
  }

  // 2. physique, en sous-pas pour ne pas traverser les briques fines
  const hits = new Set();
  for (const b of balls) {
    const steps = Math.max(1, Math.ceil((speed * dt) / (R * 0.8)));
    for (let i = 0; i < steps; i++) {
      b.x += (b.vx * dt) / steps;
      b.y += (b.vy * dt) / steps;
      bounceWalls(b, W);
      if (paddleBounce(b, paddle, speed)) combo = 0;
      for (const br of bricks) {
        if (!hits.has(br.el) && collideBallRect(b, br.rect)) { hits.add(br.el); break; }
      }
      normalizeSpeed(b, speed);
    }
  }

  // 3. écriture
  for (const el of hits) hit(el);
  if (phase !== 'playing') return;

  balls = balls.filter((b) => b.y - b.r <= H);
  if (!balls.length) loseLife();
  renderHud();
}

function hit(el) {
  const left = (hp.get(el) ?? maxHp(el)) - 1;
  hp.set(el, left);
  if (left > 0) {
    el.classList.add(left === 1 && maxHp(el) > 2 ? 'casse-hit2' : 'casse-hit1');
    return;
  }
  breakEl(el);
}

function breakEl(el) {
  const piece = isPiece(el);
  ghosts.set(el, fall(ghost(el, piece)));
  el.classList.remove('casse-hit1', 'casse-hit2');
  el.classList.add('casse-broken');
  stack.push(el);
  combo += 1; broken += 1;
  score += points(combo);
  speed = Math.min(MAX, speed + 6);

  const i = info(el);
  emit('casse:break', { kind: piece ? 'piece' : 'element', ...i, score, combo, remaining: remaining() });
  if (piece) say(`${i.year} · « ${i.title} » : souvenir détruit.`);
  if (piece && remaining() === 0) end(true);
}

/** Copie de l'élément, posée exactement au même endroit, que l'on anime à sa place. */
function ghost(el, piece) {
  const g = el.cloneNode(true);
  g.removeAttribute('id');
  g.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  g.classList.remove('casse-hit1', 'casse-hit2', 'casse-broken');
  g.classList.add('casse-ghost');
  g.setAttribute('aria-hidden', 'true');
  g.inert = true;
  if (!piece) {
    Object.assign(g.style, {
      position: 'absolute', left: `${el.offsetLeft}px`, top: `${el.offsetTop}px`,
      width: `${el.offsetWidth}px`, height: `${el.offsetHeight}px`, margin: '0',
    });
  }
  g.style.transform = el.style.transform || '';
  g.style.opacity = el.style.opacity || '1';
  el.after(g);
  return g;
}

/** Casse générique : la copie tombe en tournant (les destructions par époque viendront la remplacer). */
function fall(g) {
  const anim = reduce
    ? g.animate([{ opacity: g.style.opacity }, { opacity: 0 }], { duration: 250, fill: 'forwards' })
    : g.animate(
        [
          { translate: '0 0', rotate: '0deg', opacity: g.style.opacity },
          { translate: `${Math.round(Math.random() * 240 - 120)}px ${Math.round(H * 0.9)}px`, rotate: `${Math.round(Math.random() * 60 - 30)}deg`, opacity: 0 },
        ],
        { duration: 1100, easing: 'cubic-bezier(.45,0,.8,.4)', fill: 'forwards' },
      );
  anim.onfinish = () => { g.remove(); };
  return g;
}

function loseLife() {
  lives -= 1; combo = 0;
  if (lives <= 0) { end(false); return; }
  balls = [newBall()];
  setPhase('ready');
  say(`Balle perdue. Vies restantes : ${lives}.`);
}

function end(won) {
  balls = [];
  setPhase('over');
  emit('casse:end', { won, score, broken, durationMs: Math.round(elapsed) });
  say(won
    ? `Les 21 souvenirs sont détruits : ${score} points. (La vraie fin arrive bientôt.)`
    : `Partie terminée : ${broken} éléments cassés, ${score} points. « Rejouer » ou « Quitter ».`);
}

/* ---------- géométrie et dessin ---------- */

function newBall() {
  return { x: paddle.x + paddle.w / 2, y: paddle.y - R, vx: 0, vy: 0, r: R };
}

function movePaddle(x) {
  paddle.x = Math.min(Math.max(x, 0), Math.max(0, W - paddle.w));
  if (phase === 'ready') for (const b of balls) b.x = paddle.x + paddle.w / 2;
}

function fit() {
  W = innerWidth; H = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  paddle.y = H - 86;
  movePaddle(paddle.x);
  if (phase === 'ready') for (const b of balls) { b.y = paddle.y - R; }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  if (phase === 'off' || phase === 'over') return;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.fillStyle = '#d4561a';
  ctx.beginPath();
  ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 7);
  ctx.fill(); ctx.stroke();
  for (const b of balls) {
    const g = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.r);
    g.addColorStop(0, '#fff3e6'); g.addColorStop(1, '#ff8a3d');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}
