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
import { clearFx, destroy, keyOf } from './effets.js';
import { collapse, crack, damage, reset as resetFond, shake } from './fond.js';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// :not(.casse-ghost) : la copie qui tombe ne doit jamais redevenir une brique.
const PIECES = '.room .cartels > .cartel:not(.casse-ghost)';
// Tout le reste du site casse aussi : en-tête, frise, barre de progression, décors des salles.
const DECOR = '.frise, .wheel, .rail, .tree';
const ELEMENTS = ['.entry h1', '.entry-sub', '.room-head h2', '.room-head .kicker', '.room-note', '.hd-brand', '.hd-where',
  '#tSortie', '.prog', ...DECOR.split(', ')]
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
let sparked = false;
// bonus : le ralenti du trou noir et la raquette élargie de James Webb
let slowUntil = 0, wideUntil = 0;
const cur = () => (elapsed < slowUntil ? speed * 0.65 : speed);

/* ---------- utilitaires ---------- */

const room = () => Number(root.dataset.room) || 0;
const CRACK = ['glass', 'ink', 'tv', 'pixel', 'holo', 'memo', 'glass'];
const crackStyle = () => CRACK[room()] ?? 'glass';
const emit = (name, detail) => dispatchEvent(new CustomEvent(name, { detail }));
const isPiece = (el) => el.matches(PIECES);
const maxHp = (el) => (isPiece(el) ? 3 : el.matches(`h1, h2, ${DECOR}`) ? 2 : 1);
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
      <span><b data-k="score">0</b> pts</span>
      <span class="casse-lives" data-k="lives" aria-label="Vies"></span>
      <span><b data-k="left"></b> souvenirs</span>
      <span class="casse-combo">×<b data-k="combo">1</b></span>
    </p>
    <p class="casse-actions">
      <button type="button" data-a="primary">Lancer</button>
      <button type="button" data-a="undo" title="Réparer le dernier élément cassé (−${UNDO_COST} pts)">Ctrl+Z</button>
      <button type="button" data-a="repair" title="Tout réparer">Réparer</button>
      <button type="button" data-a="quit" title="Quitter le mode démolition">Quitter</button>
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
  const lv = hud.querySelector('[data-k="lives"]');
  lv.innerHTML = Array.from({ length: LIVES }, (_, i) => `<i${i < lives ? ' class="on"' : ''}></i>`).join('');
  lv.setAttribute('aria-label', `${Math.max(lives, 0)} vies`);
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
  score = 0; lives = LIVES; combo = 0; broken = 0; elapsed = 0; speed = BASE; sparked = false; slowUntil = 0; wideUntil = 0; paddle.w = PW;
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
  // première balle de l'entrée : une étincelle jaillit de la sphère de 2006
  const orb = room() === 0 && !sparked && document.getElementById('orb');
  const o = orb && shown(orb) && orb.getBoundingClientRect();
  if (o && o.width) {
    sparked = true;
    const b = balls[0], cx = o.left + o.width / 2, cy = o.top + o.height / 2;
    const d = Math.atan2(H * 0.25 - cy, W * 0.5 - cx);
    Object.assign(b, { x: cx, y: cy, vx: speed * Math.cos(d), vy: speed * Math.sin(d) });
    say('Une étincelle s’échappe de 2006…');
  }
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
  clearFx();
  resetFond();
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
  damage(1 - remaining() / total);
  say(`Souvenir réparé : ${info(el).title} (−${UNDO_COST}).`);
  renderHud();
}

function repairAll(announce) {
  document.querySelectorAll(ALL).forEach(restore);
  resetFond();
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
  if (wideUntil && elapsed > wideUntil) { const c = paddle.x + paddle.w / 2; wideUntil = 0; paddle.w = PW; movePaddle(c - PW / 2); }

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
  const hits = new Set(), impacts = [];
  for (const b of balls) {
    const steps = Math.max(1, Math.ceil((cur() * dt) / (R * 0.8)));
    for (let i = 0; i < steps; i++) {
      b.x += (b.vx * dt) / steps;
      b.y += (b.vy * dt) / steps;
      if (bounceWalls(b, W) && b.y < H - R * 2) { crack(b.x, b.y, 0.55, crackStyle()); shake(0.4); }
      if (paddleBounce(b, paddle, cur())) combo = 0;
      for (const br of bricks) {
        if (!hits.has(br.el) && collideBallRect(b, br.rect)) { hits.add(br.el); impacts.push([b.x, b.y]); break; }
      }
      normalizeSpeed(b, cur());
    }
  }

  // 3. écriture
  for (const [x, y] of impacts) crack(x, y, 0.7, crackStyle());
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
  const r = el.getBoundingClientRect();
  const g = ghost(el, piece);
  ghosts.set(el, (piece && !reduce && destroy(g, el)) || fall(g));
  el.classList.remove('casse-hit1', 'casse-hit2');
  el.classList.add('casse-broken');
  stack.push(el);
  combo += 1; broken += 1;
  score += points(combo);
  speed = Math.min(MAX, speed + 6);

  crack(r.left + r.width / 2, r.top + r.height / 2, piece ? 1.5 : 0.9, crackStyle());
  if (piece) bonus(keyOf(el));
  shake(piece ? 1.4 : 0.7);
  damage(1 - remaining() / total);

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

/** Trois souvenirs donnent un pouvoir de leur époque. */
function bonus(key) {
  if (phase !== 'playing') return;
  if (key === 's2-falcon9' && balls.length) {
    // la fusée : deux balles de plus, comme des étages qui se séparent
    const b = balls[0];
    for (const da of [-0.5, 0.5]) {
      const a = Math.atan2(b.vy, b.vx) + da;
      balls.push({ x: b.x, y: b.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: R });
    }
    say('Bonus fusée : trois balles en vol !');
  } else if (key === 's3-webb') {
    wideUntil = elapsed + 12000;
    const c = paddle.x + paddle.w / 2;
    paddle.w = PW * 1.6; movePaddle(c - paddle.w / 2);
    say('Bonus James Webb : raquette élargie (12 s).');
  } else if (key === 's2-m87') {
    slowUntil = elapsed + 10000;
    say('Bonus trou noir : le temps ralentit (10 s).');
  }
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
  if (won) collapse();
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

const trails = new WeakMap();

/** Couleur de la salle en cours (celle du musée) et thème clair / sombre. */
function look() {
  const cs = getComputedStyle(root);
  const night = root.dataset.theme === 'night';
  return { acc: cs.getPropertyValue('--accent').trim() || '#9cc2ff', ink: night ? '255,255,255' : '12,15,19', night };
}

/* Chaque salle a sa propre raquette et son propre projectile, dans la technique de son époque. */

function drawPaddle(r, c) {
  const p = paddle, x = p.x, w = p.w, y = p.y, { acc, ink, night } = c;
  ctx.save();
  if (r === 1) {
    // la Gazette : une colonne de journal pliée
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#efeadf'; ctx.beginPath(); ctx.roundRect(x, y - 2, w, 16, 2); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#1b1b1b'; ctx.font = '700 9px Georgia, serif'; ctx.textBaseline = 'middle';
    ctx.fillText('LA GAZETTE', x + 6, y + 4);
    ctx.fillStyle = 'rgba(27,27,27,.45)';
    for (let k = 0; k < 5; k++) ctx.fillRect(x + 66 + k * ((w - 72) / 5), y + 2, (w - 80) / 5, 1.2), ctx.fillRect(x + 66 + k * ((w - 72) / 5), y + 7, (w - 84) / 5, 1.2);
  } else if (r === 2) {
    // le JT : un bandeau « flash info »
    ctx.fillStyle = '#05070b'; ctx.beginPath(); ctx.roundRect(x, y, w, 14, 2); ctx.fill();
    ctx.fillStyle = acc; ctx.fillRect(x, y, 34, 14);
    ctx.fillStyle = '#05070b'; ctx.font = '700 8px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('DIRECT', x + 3, y + 7.5);
    ctx.fillStyle = '#d9e6f4'; ctx.font = '500 8px system-ui, sans-serif';
    ctx.save(); ctx.beginPath(); ctx.rect(x + 36, y, w - 36, 14); ctx.clip();
    ctx.fillText('MUSÉE 2046 · ÉDITION SPÉCIALE · LES SOUVENIRS DISPARAISSENT ·', x + 40 - ((performance.now() / 30) % 160), y + 7.5);
    ctx.restore();
  } else if (r === 3) {
    // le navigateur : une barre d'adresse
    ctx.shadowColor = acc; ctx.shadowBlur = 12;
    ctx.fillStyle = '#f5f5f7'; ctx.beginPath(); ctx.roundRect(x, y, w, 16, 8); ctx.fill();
    ctx.shadowBlur = 0;
    ['#ff5f57', '#febc2e', '#28c840'].forEach((col, k) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 10 + k * 9, y + 8, 2.8, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#5f6368'; ctx.font = '500 8px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('musee-2046.fr', x + 38, y + 8.5);
  } else if (r === 4) {
    // les lunettes AR : un viseur holographique
    ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.shadowColor = acc; ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(x + 10, y); ctx.lineTo(x, y); ctx.lineTo(x, y + 14); ctx.lineTo(x + 10, y + 14);
    ctx.moveTo(x + w - 10, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + 14); ctx.lineTo(x + w - 10, y + 14);
    ctx.stroke();
    ctx.globalAlpha = 0.25; ctx.fillStyle = acc; ctx.fillRect(x + 4, y + 3, w - 8, 8);
    ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + w / 2 - 6, y + 7); ctx.lineTo(x + w / 2 + 6, y + 7); ctx.stroke();
  } else if (r === 5) {
    // la mémoire : une barre qui s'effrite aux deux bouts
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.2, `rgba(${ink},.55)`); g.addColorStop(0.8, `rgba(${ink},.55)`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x, y + 3, w, 8);
    ctx.fillStyle = `rgba(${ink},.5)`;
    for (let k = 0; k < 10; k++) { const t = (performance.now() / 900 + k * 0.37) % 1; ctx.globalAlpha = 1 - t; ctx.fillRect(x + (k % 2 ? w - 6 - t * 26 : 2 + t * 26), y + 4 + ((k * 5) % 7), 2, 2); }
  } else {
    // l'entrée et la sortie : une raquette de verre
    const ph = 10, py = y + 2;
    ctx.shadowColor = acc; ctx.shadowBlur = night ? 22 : 12;
    const gr = ctx.createLinearGradient(0, py, 0, py + ph);
    gr.addColorStop(0, `rgba(${ink},${night ? 0.55 : 0.35})`); gr.addColorStop(1, `rgba(${ink},${night ? 0.12 : 0.08})`);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(x, py, w, ph, ph / 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.lineWidth = 1.5; ctx.strokeStyle = acc; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.roundRect(x + 10, py + 2, w - 20, 2, 1); ctx.fill();
  }
  ctx.restore();
}

function drawBall(b, r, c) {
  const { acc, night } = c, t = performance.now() / 1000, ang = Math.atan2(b.vy, b.vx);
  ctx.save();
  ctx.translate(b.x, b.y);
  if (r === 1) {
    // boulette de papier journal
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 6;
    ctx.fillStyle = '#ece6d8'; ctx.beginPath();
    for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283, rr = b.r * (0.82 + ((k * 7) % 5) * 0.06); ctx.lineTo(Math.cos(a + t) * rr, Math.sin(a + t) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(40,40,40,.55)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(2, 1); ctx.lineTo(-1, 5); ctx.moveTo(3, -5); ctx.lineTo(1, -1); ctx.stroke();
  } else if (r === 2) {
    // satellite qui tourne
    ctx.rotate(t * 2.5);
    ctx.shadowColor = acc; ctx.shadowBlur = 12;
    ctx.fillStyle = '#d9e6f4'; ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = '#3a6ea5'; ctx.fillRect(-14, -3, 8, 6); ctx.fillRect(6, -3, 8, 6);
    ctx.strokeStyle = '#d9e6f4'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -9); ctx.stroke();
  } else if (r === 3) {
    // curseur de souris, pointé dans le sens du mouvement
    ctx.rotate(ang + Math.PI * 0.75);
    ctx.shadowColor = acc; ctx.shadowBlur = 14;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 7); ctx.lineTo(4, 3); ctx.lineTo(7, 9); ctx.lineTo(9, 8); ctx.lineTo(6, 2); ctx.lineTo(11, 2); ctx.closePath();
    ctx.translate(-4, 0); ctx.fill(); ctx.stroke();
  } else if (r === 4) {
    // drone à quatre hélices
    ctx.rotate(ang + Math.PI / 2);
    ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.shadowColor = acc; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, 8); ctx.moveTo(8, -8); ctx.lineTo(-8, 8); ctx.stroke();
    ctx.fillStyle = '#0c0f13'; ctx.fillRect(-3, -3, 6, 6);
    ctx.lineWidth = 1;
    for (const [u, v] of [[-8, -8], [8, -8], [8, 8], [-8, 8]]) { ctx.beginPath(); ctx.ellipse(u, v, 5, 1.6, t * 30, 0, 7); ctx.stroke(); }
  } else if (r === 5) {
    // éclat de mémoire qui clignote
    ctx.rotate(t * 1.4);
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 13);
    ctx.shadowColor = night ? '#fff' : '#0c0f13'; ctx.shadowBlur = 16;
    ctx.fillStyle = night ? '#f4f6fa' : '#3b3f47';
    ctx.beginPath(); ctx.moveTo(0, -b.r - 2); ctx.lineTo(b.r * 0.7, 0); ctx.lineTo(0, b.r + 2); ctx.lineTo(-b.r * 0.7, 0); ctx.closePath(); ctx.fill();
  } else {
    // l'étincelle née de la sphère de 2006
    ctx.shadowColor = '#ff8a3d'; ctx.shadowBlur = 26;
    const g = ctx.createRadialGradient(-2, -2, 0.5, 0, 0, b.r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#ffe2c8'); g.addColorStop(1, '#ff8a3d');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  if (phase === 'off' || phase === 'over') return;
  const c = look(), r = room();
  drawPaddle(r, c);
  for (const b of balls) {
    const tr = trails.get(b) ?? [];
    tr.push([b.x, b.y]); if (tr.length > 12) tr.shift();
    trails.set(b, tr);
    ctx.save();
    tr.forEach(([x, y], i) => {
      ctx.globalAlpha = (i / tr.length) * 0.3;
      ctx.fillStyle = r === 0 || r === 6 ? '#ff8a3d' : c.acc;
      ctx.beginPath(); ctx.arc(x, y, b.r * (0.25 + 0.5 * (i / tr.length)), 0, 7); ctx.fill();
    });
    ctx.restore();
    drawBall(b, r, c);
  }
}
