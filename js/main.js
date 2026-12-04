/* Musée 2006 → 2046 — scroll engine (v3).
   The page scrolls natively (wheel, trackpad, finger, keys, scrollbar). The scroll position is cut into segments:
     entry text · dive (→ 2006) · room 1 · passage · room 2 · … · room 5 · fade out · exit.
   Inside a room, each object has a plateau (long, in proportion to its text: nothing moves, the cartel is read),
   then a short move to the next object.
   v3:
   - lengths are counted in wheel notches (CRAN ≈ 100 px, one screen ≈ 8 notches);
   - what is drawn follows a smoothed copy of the scroll position (interpolated every frame), never the raw notches;
   - soft magnet: when the visitor stops scrolling between two objects, the page glides on and settles on the next
     plateau (or back on the previous one when going up). A continuous or fast scroll is never held back, and any
     input cancels the glide at once;
   - walking: while a room scrolls by, its far layers glide slowly to the left and the near ones faster;
   - prefers-reduced-motion: no smoothing, no magnet, no glide, objects change at once (same plateaus). */
import { paintIcons } from './icons.js';
import { createRooms, cartelVis } from './rooms.js';
import './sim.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bell = (x, a, b, c, d) => smooth(a, b, x) * (1 - smooth(c, d, x));
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, t) => a + (b - a) * t;

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 760px)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const root = document.documentElement;
const simOpen = () => root.classList.contains('sim-open');

/* lengths, in wheel notches (CRAN) */
const LEN = { entry: 7, dive: 14, intro: 4, move: 3, pass: 10, out: 12, exit: 8 };
const SNAP = 6;          // the magnet only acts within 6 notches of a plateau
const ROOMS = [null,
  { name: 'Le monde se connecte', from: 2006, to: 2012 },
  { name: "Écouter l'Univers", from: 2013, to: 2019 },
  { name: 'Le présent', from: 2020, to: 2026 },
  { name: 'Le futur proche', from: 2027, to: 2036 },
  { name: 'Le futur lointain', from: 2037, to: 2046 }];

const entry = $('#entree'), frise = $('#frise'), orbEl = $('#orb'), hint = $('#hint');
const entryParts = [$('#titre'), $('.entry-sub')];
const fly = $('#fly'), flyL = $$('.fly-l'), flySub = $('.fly-sub');
const roomEls = [null, ...[1, 2, 3, 4, 5].map((n) => $(`.r${n}`)), $('#sortie')];
const headings = [$('#titre'), $('#t1'), $('#t2'), $('#t3'), $('#t4'), $('#t5'), $('#tSortie')];
const cards = roomEls.map((r, k) => (k >= 1 && k <= 5 ? [...r.querySelectorAll('.cartels > .cartel')] : []));
const prog = $('#prog'), progYear = $('#progYear'), progRoom = $('#progRoom'), live = $('#live'), scroller = $('#scroller'), exitFrise = $('#exitFrise');

/* ---------- frises ---------- */
function buildFrise() {
  const P = (y) => ((y - 2006) / 40 * 100).toFixed(3);
  let fade = '';
  for (let y = 2026; y < 2046; y++) {
    const k = (y - 2026) / 20, op = (0.85 * Math.pow(1 - k, 1.3) + 0.06).toFixed(3), blur = (k * 2.2).toFixed(2), dy = ((y % 3) - 1) * k * 7;
    for (let h = 0; h < 2; h++) {
      const left = (+P(y) + h * 1.25).toFixed(3);
      fade += k < 0.55
        ? `<i style="left:${left}%;width:${(0.95 - k * 1.1).toFixed(2)}%;opacity:${op};filter:blur(${blur}px);transform:translateY(${dy.toFixed(1)}px) rotate(${(dy * 0.6).toFixed(1)}deg)"></i>`
        : `<i class="dot" style="left:${left}%;opacity:${op};filter:blur(${blur}px);transform:translateY(${(dy * 1.6).toFixed(1)}px)"></i>`;
    }
  }
  $('#friseFade').innerHTML = fade;
  const majors = { 2006: 'first', 2012: '', 2019: '', 2026: '', 2036: 'fut', 2046: 'last' };
  let marks = '';
  for (let y = 2006; y <= 2046; y++) {
    const fut = y > 2026, k = fut ? (y - 2026) / 20 : 0;
    const style = `left:${P(y)}%;opacity:${(1 - k * 0.85).toFixed(2)};${fut ? `filter:blur(${(k * 2).toFixed(1)}px)` : ''}`;
    if (y in majors) marks += `<span class="fm major ${majors[y]}${y === 2012 || y === 2019 || y === 2036 ? ' minor-label' : ''}" style="${style}"><i></i><b>${y === 2046 ? '2046 ?' : y}</b></span>`;
    else if (y < 2026) marks += `<span class="fm" style="${style}"><i></i></span>`;
  }
  ROOMS.slice(1).forEach((r) => {
    const mid = (Math.max(r.from, 2006) + r.to) / 2, k = clamp((mid - 2026) / 20);
    marks += `<span class="fp" style="left:${P(mid)}%;opacity:${(1 - k * 0.8).toFixed(2)};filter:blur(${(k * 1.6).toFixed(1)}px)">${r.name}</span>`;
  });
  $('#friseMarks').innerHTML = marks;
  let e = '';
  for (let i = 0; i < 28; i++) e += `<i style="left:${(i / 28 * 100).toFixed(2)}%;width:${(2.4 - i * 0.05).toFixed(2)}%;--i:${i};--dy:${i % 2 ? -16 : 14}px"></i>`;
  exitFrise.innerHTML = e;
  document.querySelectorAll('.r3-broken i').forEach((el, k) => {
    el.style.setProperty('--k', k);
    el.style.setProperty('--dx', `${(k * 3 + (k % 2) * 6).toFixed(0)}px`);
    el.style.setProperty('--dy', `${((k % 3) - 1) * (4 + k * 3)}px`);
    el.style.setProperty('--rot', `${((k % 2 ? 1 : -1) * (3 + k * 2.2)).toFixed(1)}deg`);
  });
}

/* ---------- « Ce que vous avez traversé »: every news of the visit (image, year, title), at the exit ---------- */
function buildTraverse() {
  const list = $('#traverseList');
  if (!list) return;
  cards.forEach((l, r) => l.forEach((c, i) => {
    if (!r) return;
    const img = c.querySelector('.c-fig img'), title = (c.querySelector('h3')?.textContent || '').replace(/\s*\(titre effacé\)/, '').trim();
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.className = 'tv-item'; b.dataset.card = `${r}-${i}`;
    b.innerHTML = `<img src="${img?.getAttribute('src') || ''}" alt="" width="64" height="40" loading="lazy" decoding="async"><span class="tv-year">${Math.floor(+c.dataset.year)}</span><span class="tv-title"></span>`;
    b.querySelector('.tv-title').textContent = title || '…';
    li.append(b); list.append(li);
  }));
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-card]'); if (!b) return;
    anim = null; scrollTo(0, cardAt[b.dataset.card]);
  });
  // « Passer la visite »: straight to the exit, the list open
  $$('[data-traverse]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); anim = null; scrollTo(0, total);
    const d = $('#traverse'); d.open = true; setTimeout(() => d.querySelector('summary').focus(), 60);
  }));
}

/* ---------- the medium of each era: decorative chrome around the same content (aria-hidden) ---------- */
function decorateCartels() {
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const slug = (s) => s.replace(/[.…]/g, '').trim().replace(/\s+/g, '_').replace(/['’]/g, '’');
  const clocks = ['20:02', '20:06', '20:09', '20:14'];
  cards.forEach((list, r) => list.forEach((c, i) => {
    const m = c.dataset.medium, fig = c.querySelector('.c-fig'), date = c.querySelector('.c-date').textContent.trim();
    if (m === 'journal') c.prepend(el(`<div class="m-head" aria-hidden="true"><b>La Gazette du Musée</b><span class="m-x">Reconstitution · ${date}</span></div>`));
    else if (m === 'tv') {
      fig.append(el('<span class="m-bug" aria-hidden="true"><b>Musée TV</b><span class="m-x">Reconstitution</span></span>'));
      fig.append(el(`<span class="m-clock" aria-hidden="true">${clocks[i % 4]}</span>`));
    } else if (m === 'wiki') c.prepend(el(`<div class="m-bar" aria-hidden="true"><i></i><i></i><i></i><span class="m-url">musee.wiki/${slug(c.querySelector('h3').textContent)}</span><span class="m-x">reconstitution</span></div>`));
    else if (m === 'notif') c.prepend(el('<div class="m-app" aria-hidden="true"><i></i><b>Musée</b> · maintenant<span class="m-x">reconstitution</span></div>'));
    else if (m === 'ar') {
      c.prepend(el(`<div class="m-hud" aria-hidden="true"><span class="m-x">◉ Réalité augmentée · reconstitution</span><span class="m-x">${i + 1} / ${list.length}</span></div>`));
      for (let k = 0; k < 4; k++) c.append(el('<span class="m-c" aria-hidden="true"></span>'));
    } else if (m === 'memoire') c.prepend(el(`<p class="m-x m-frag" aria-hidden="true">Fragment de mémoire ${i + 1} · reconstitution</p>`));
  }));
}

buildFrise();
paintIcons();
buildTraverse();
decorateCartels();

/* ---------- WebGL (optional) ---------- */
let scene = null;
let createScene = null;
try {
  ({ createScene } = await import('./scene.js'));
} catch (err) { console.warn('Module 3D non chargé :', err.message); }
// asked first on a throwaway canvas: without WebGL, three.js would log an error before giving up
const hasGL = !!document.createElement('canvas').getContext('webgl2');
try {
  if (createScene && hasGL) scene = createScene($('#gl'), { mobile, reduce });
} catch (err) { console.warn('WebGL indisponible :', err.message); scene = null; }
if (scene) root.classList.add('gl'); else $('#noGl').hidden = false;

const rooms = createRooms({ reduce, mobile });
const N = rooms.count;

/* plateau length of an object, in notches: in proportion to what there is to read on screen */
function plateauOf(card) {
  const txt = card.querySelector(mobile ? '.c-court' : '.c-long')?.textContent ?? '';
  const words = (txt + ' ' + (card.querySelector('h3')?.textContent ?? '') + ' ' + (card.querySelector('.why')?.textContent ?? '')).split(/\s+/).filter(Boolean).length;
  return clamp(Math.round(4 + words / 9), 6, 14);
}

/* ---------- timeline ---------- */
let U = 800, CRAN = 100, segs = [], stops = [], goStops = [], rests = [], total = 0, yearKeys = [], orb = { x: 0, y: 0, r: 60 }, cardAt = {};
function layout() {
  const keep = total ? scrollY / total : 0;
  U = innerHeight; CRAN = touch ? U / 8 : 100;
  const C = (n) => n * CRAN;
  segs = []; stops = [0]; goStops = [0]; rests = [{ a: 0, b: C(0.5), at: 0 }]; yearKeys = [[0, 2006]];
  let y = 0;
  const add = (s, len) => { s.a = y; s.b = y + len; segs.push(s); y = s.b; return s; };
  add({ t: 'entry' }, C(LEN.entry));
  add({ t: 'dive' }, C(LEN.dive));
  yearKeys.push([y, 2006]);
  let lastYear = 2006;
  for (let r = 1; r <= 5; r++) {
    const objs = cards[r].map((c, i) => ({ p: C(plateauOf(c)), m: i < N[r] - 1 ? C(LEN.move) : 0 }));
    const s = add({ t: 'room', r, objs }, C(LEN.intro) + objs.reduce((t, o) => t + o.p + o.m, 0));
    let o0 = s.a + C(LEN.intro);
    objs.forEach((o, i) => {
      o.a = o0; o0 += o.p + o.m;
      o.at = o.a + Math.min(C(1), o.p * 0.15);           // where a keyboard step or the magnet lands
      stops.push(o.at); rests.push({ a: o.a, b: o.a + o.p, at: o.at }); cardAt[`${r}-${i}`] = o.at;
      lastYear = Math.max(lastYear, +cards[r][i].dataset.year);
      yearKeys.push([o.at, lastYear]);
    });
    goStops[r] = objs[0].at;
    if (r < 5) add({ t: 'pass', from: r, to: r + 1 }, C(LEN.pass));
  }
  add({ t: 'out' }, C(LEN.out));
  const ex = add({ t: 'exit' }, C(LEN.exit));
  total = y;
  rests.push({ a: ex.a, b: total, at: total });
  stops.push(total); goStops[6] = total; yearKeys.push([ex.a, 2046], [total, 2046]);
  scroller.style.height = (total + innerHeight) + 'px';
  // the entry sphere sits on the 2006 mark
  frise.style.transform = 'none';
  const fr = frise.getBoundingClientRect(), o = orbEl.getBoundingClientRect();
  orb = { x: o.left + o.width / 2, y: o.top + o.height / 2, r: o.width * 0.42 };
  frise.style.transformOrigin = `${orb.x - fr.left}px ${orb.y - fr.top}px`;
  scene?.resize();
  if (keep > 0 && !simOpen()) { scrollTo(0, keep * total); dispY = keep * total; }
  dirty = true;
  fitCartels();
}

/* ---------- a cartel too long for the screen scrolls inside itself ----------
   Its height is capped in CSS (the screen minus the landmarks and the mechanic). When the text still does not fit,
   the cartel becomes a scrolling region: wheel, finger or arrow keys (it takes the focus) move its text first;
   at its top or bottom the same gesture goes on moving the visit. A fade at the top / bottom says there is more. */
function fitCartels() { cards.forEach((list) => list.forEach(fitCartel)); }
function fitCartel(c) {
  {
    // the content's real height (the corner marks of the AR glasses stick out on purpose: not counted)
    const cr = c.getBoundingClientRect(), cs = getComputedStyle(c);
    let low = cr.top;
    for (const k of c.children) {
      if (k.classList.contains('m-c') || k.classList.contains('sr-only')) continue;
      const kr = k.getBoundingClientRect(); if (kr.height) low = Math.max(low, kr.bottom);
    }
    const need = low - cr.top - c.clientTop + c.scrollTop + parseFloat(cs.paddingBottom);
    const over = need > c.clientHeight + 2;
    c.classList.toggle('c-scroll', over);
    if (over) {
      c.tabIndex = 0;
      c.setAttribute('role', 'region');
      c.setAttribute('aria-label', `Cartel : ${(c.querySelector('h3')?.textContent || '').replace(/\s*\(titre effacé\)/, '').trim()} (texte à faire défiler)`);
    } else if (c.hasAttribute('tabindex')) { c.removeAttribute('tabindex'); c.removeAttribute('role'); c.removeAttribute('aria-label'); c.scrollTop = 0; }
    shade(c);
  }
}
function shade(c) {
  const more = c.classList.contains('c-scroll');
  c.classList.toggle('c-more-top', more && c.scrollTop > 2);
  c.classList.toggle('c-more-bot', more && c.scrollTop + c.clientHeight < c.scrollHeight - 2);
}
const atEdge = (c, dir) => (dir > 0 ? c.scrollTop + c.clientHeight >= c.scrollHeight - 1 : c.scrollTop <= 0);
cards.forEach((list) => list.forEach((c) => {
  c.addEventListener('scroll', () => shade(c), { passive: true });
  // at its edge, the wheel goes on with the visit (the cartel itself never lets the scroll leak: overscroll contained)
  c.addEventListener('wheel', (e) => {
    if (!c.classList.contains('c-scroll') || e.ctrlKey) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    if (dy && atEdge(c, Math.sign(dy))) { e.preventDefault(); scrollBy(0, dy); }
  }, { passive: false });
  let ty = null;
  c.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  c.addEventListener('touchmove', (e) => {
    if (ty === null || !c.classList.contains('c-scroll')) return;
    const y = e.touches[0].clientY, dy = ty - y; ty = y;
    if (dy && atEdge(c, Math.sign(dy))) scrollBy(0, dy);
  }, { passive: true });
}));
document.fonts?.ready.then(() => fitCartels());
addEventListener('load', () => fitCartels());

/* scroll y → where we are */
function stateAt(y) {
  y = clamp(y, 0, total);
  const s = segs.find((g) => y < g.b) || segs[segs.length - 1];
  const q = clamp((y - s.a) / (s.b - s.a));
  if (s.t === 'entry') return { t: 'dive', d: q * 0.14 };
  if (s.t === 'dive') return { t: 'dive', d: 0.14 + q * 0.86 };
  if (s.t === 'room') {
    const walk = q, intro = (y - s.a) / (LEN.intro * CRAN);
    if (intro < 1) return { t: 'room', r: s.r, pos: 0, intro, walk };
    let i = s.objs.findIndex((o) => y < o.a + o.p + o.m);
    if (i < 0) i = s.objs.length - 1;
    const o = s.objs[i];
    let pos = i;
    if (o.m && y > o.a + o.p) { const u = (y - o.a - o.p) / o.m; pos += reduce ? (u > 0.5 ? 1 : 0) : smooth(0, 1, u); }
    return { t: 'room', r: s.r, pos, intro: 1, walk };
  }
  return { t: s.t, from: s.from, to: s.to, q };
}

/* ---------- scrolling: smoothed display, soft magnet, keyboard steps ---------- */
let dispY = scrollY, prevY = scrollY, userDir = 0, lastUser = 0, lastInput = -1e9, settled = true, touching = false, anim = null;
let pendingFocus = null, ignoreFocusUntil = 0, paused = false, magnetOn = true;

function glideTo(y, { dur, curve = ease, focusEl } = {}) {
  y = clamp(Math.round(y), 0, total);
  const dist = Math.abs(y - scrollY);
  if (dur === undefined) dur = clamp(260 + dist * 0.45, 320, 950);
  ignoreFocusUntil = performance.now() + dur + 600;
  pendingFocus = focusEl ? { el: focusEl, y, until: performance.now() + dur + 3000 } : null;
  if (reduce || dur <= 0 || dist > 5 * U) { anim = null; scrollTo(0, y); if (reduce) dispY = y; return; }
  anim = { from: scrollY, to: y, t0: performance.now(), dur, curve, expect: scrollY };
}
const inRest = (y) => rests.some((z) => y >= z.a - 1 && y <= z.b + 1);
function magnetTarget(y, dir) {
  const lim = SNAP * CRAN;
  if (dir >= 0) { const z = rests.find((r) => r.a > y); if (z && z.a - y <= lim) return z.at; }
  if (dir <= 0) { const z = [...rests].reverse().find((r) => r.b < y); if (z && y - z.b <= lim) return z.b - Math.min(CRAN * 0.5, (z.b - z.a) / 2); }
  return null;
}
function magnet() {
  const y = scrollY;
  if (inRest(y)) return;
  const t = magnetTarget(y, userDir);
  if (t !== null) glideTo(t, { curve: easeOut });
}

addEventListener('scroll', () => {
  dirty = true;
  const y = scrollY;
  if (anim) {
    // our own glide, or a late echo of an old wheel animation: keep gliding; a fresh input means the visitor took over
    if (Math.abs(y - anim.expect) <= 3 || performance.now() - lastInput > 250) { prevY = y; return; }
    anim = null;
  }
  if (y !== prevY) { userDir = Math.sign(y - prevY); lastUser = performance.now(); settled = false; }
  prevY = y;
}, { passive: true });
const stopGlide = () => { anim = null; lastInput = performance.now(); };
addEventListener('wheel', stopGlide, { passive: true });
addEventListener('mousedown', stopGlide, { passive: true });
addEventListener('touchstart', () => { touching = true; stopGlide(); }, { passive: true });
addEventListener('touchend', () => { touching = false; lastUser = performance.now(); }, { passive: true });
addEventListener('touchcancel', () => { touching = false; }, { passive: true });

function step(dir) {
  const y = anim ? anim.to : scrollY;
  const target = dir > 0 ? stops.find((v) => v > y + 4) ?? total : [...stops].reverse().find((v) => v < y - 4) ?? 0;
  glideTo(target);
}
function go(i) { glideTo(goStops[i], { focusEl: headings[i] }); }
function setPaused(v) {
  paused = v; root.classList.toggle('paused', v);
  $$('[data-pause]').forEach((b) => { b.setAttribute('aria-pressed', String(v)); b.textContent = v ? 'Reprendre les animations' : 'Mettre les animations en pause'; });
}
$$('[data-go]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); go(+b.dataset.go); }));
$$('[data-step]').forEach((b) => b.addEventListener('click', () => step(+b.dataset.step)));
$$('[data-pause]').forEach((b) => b.addEventListener('click', () => setPaused(!paused)));
addEventListener('keydown', (e) => {
  if (simOpen()) return;
  stopGlide();
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.closest?.('input, textarea, select')) return;
  const onButton = e.target.closest?.('button, a');
  const k = e.key;
  const inCard = e.target.closest?.('.cartel.c-scroll');
  if (inCard) {
    const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[k];
    if (dir && !atEdge(inCard, dir) && !onButton) return;      // the browser scrolls the cartel
  }
  if (k === 'ArrowDown' || k === 'PageDown' || k === 'ArrowRight' || (k === ' ' && !e.shiftKey && !onButton)) { e.preventDefault(); step(1); }
  else if (k === 'ArrowUp' || k === 'PageUp' || k === 'ArrowLeft' || (k === ' ' && e.shiftKey && !onButton)) { e.preventDefault(); step(-1); }
  else if (k === 'Home' && !onButton) { e.preventDefault(); go(0); }
  else if (k === 'End' && !onButton) { e.preventDefault(); go(6); }
  else if ((k === 'p' || k === 'P') && !onButton) { e.preventDefault(); setPaused(!paused); }
});
// a focused element that is not on screen (Tab to the exit button, a heading…) brings its room
document.addEventListener('focusin', (e) => {
  if (performance.now() < ignoreFocusUntil) return;
  if (simOpen()) return;
  const r = roomEls.findIndex((el) => el && el.contains(e.target));
  const card = e.target.closest?.('.cartel'), i = card && r > 0 ? cards[r].indexOf(card) : -1;
  if (i >= 0 && cur.card !== `${r}-${i}`) glideTo(cardAt[`${r}-${i}`]);
  else if (r > 0 && cur.room !== r) glideTo(goStops[r]);
  else if (entry.contains(e.target) && scrollY > U * 0.4) glideTo(0);
});
let rT = 0; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(layout, 120); });

/* ---------- apply a state to the page ---------- */
let dirty = true, cur = { room: -1, card: null, label: '' }, time = 0, last = performance.now();
const seen = new Set();
const sceneSt = {};

function roomPresence(st) {
  // opacity (v), scale, horizontal shift (x, in px), walk and mechanic position of every layer
  const W = innerWidth, slide = W * (mobile ? 0.12 : 0.09);
  const L = Array.from({ length: 7 }, () => ({ v: 0, sc: 1, x: 0, pos: 0, intro: 1, walk: 0 }));
  if (st.t === 'dive') { const v = smooth(0.74, 0.96, st.d); L[1] = { v, sc: 0.9 + 0.1 * v, x: slide * (1 - v), pos: 0, intro: 0, walk: 0 }; }
  else if (st.t === 'room') { L[st.r] = { v: 1, sc: 1, x: 0, pos: st.pos, intro: st.intro, walk: st.walk }; }
  else if (st.t === 'pass') {
    const a = 1 - smooth(0.04, 0.3, st.q), b = smooth(0.7, 0.96, st.q);
    L[st.from] = { v: a, sc: 1 + 0.22 * smooth(0, 0.34, st.q), x: -slide * smooth(0, 0.34, st.q), pos: N[st.from] - 1, intro: 1, walk: 1 };
    L[st.to] = { v: b, sc: 0.9 + 0.1 * b, x: slide * (1 - smooth(0.7, 1, st.q)), pos: 0, intro: 0, walk: 0 };
  } else if (st.t === 'out') {
    const a = 1 - smooth(0.1, 0.55, st.q), b = smooth(0.55, 0.95, st.q);
    L[5] = { v: a, sc: 1 + 0.12 * smooth(0.1, 0.55, st.q), x: -slide * 0.5 * smooth(0.1, 0.55, st.q), pos: N[5] - 1, intro: 1, walk: 1 };
    L[6] = { v: b, sc: 0.96 + 0.04 * b, x: 0 };
  } else if (st.t === 'exit') L[6] = { v: 1, sc: 1, x: 0 };
  if (reduce) L.forEach((l) => { l.v = l.v >= 0.5 ? 1 : 0; l.sc = 1; l.x = 0; l.walk = 0.5; });
  return L;
}

function setFly(text, sub, t, dark) {
  // three copies of the year at increasing depth; the camera moves through them (scale = 1 / depth) while walking left
  fly.classList.toggle('is-on', t > 0 && t < 1);
  if (!(t > 0 && t < 1)) return;
  const dx = reduce ? 0 : (0.5 - t) * innerWidth * 0.1;
  flyL.forEach((el, k) => {
    if (el.textContent !== text) el.textContent = text;
    let o, tf;
    if (reduce) { o = k === 0 && t > 0.2 && t < 0.8 ? 1 : 0; tf = 'scale(1)'; }
    else {
      const depth = 2.6 + k * 0.55 - t * 3.1, s = 1 / Math.max(0.025, depth);
      o = smooth(3.8, 2.5, depth) * smooth(0.04, 0.32, depth) * [1, 0.55, 0.3][k];
      tf = `translateX(${(dx * (1 + k * 0.4)).toFixed(1)}px) scale(${s.toFixed(4)})`;
    }
    el.style.opacity = o.toFixed(3); el.style.transform = tf;
  });
  if (flySub.textContent !== sub) flySub.textContent = sub;
  flySub.style.opacity = (reduce ? (t > 0.2 && t < 0.8 ? 1 : 0) : bell(t, 0.28, 0.42, 0.62, 0.76)).toFixed(3);
  flySub.style.transform = `translateX(${(dx * 0.6).toFixed(1)}px)`;
  fly.style.setProperty('--fly-fill', dark);
}

function yearAt(y) {
  for (let i = 1; i < yearKeys.length; i++) {
    const [y1, v1] = yearKeys[i];
    if (y <= y1) { const [y0, v0] = yearKeys[i - 1]; return y1 > y0 ? lerp(v0, v1, (y - y0) / (y1 - y0)) : v1; }
  }
  return 2046;
}

function cartelText(r, i) {
  const c = cards[r][i];
  const src = c.querySelector(':scope > .sr-only') || c;
  const t = (s) => src.querySelector(s)?.textContent.trim() ?? '';
  return `Salle ${r}, ${ROOMS[r].name}. ${t('.tag')}, ${t('.c-date')} : ${t('h3')} ${t(mobile ? '.c-court' : '.c-long')} ${t('.why')}`;
}

function apply(st, yNow) {
  const d = st.t === 'dive' ? st.d : 1;
  // --- entry and its frise
  if (reduce) {
    entry.style.visibility = d < 0.5 ? 'visible' : 'hidden';
  } else {
    const o1 = 1 - smooth(0.0, 0.14, d);
    entryParts.forEach((el, i) => {
      el.style.opacity = o1.toFixed(3);
      el.style.filter = o1 < 1 ? `blur(${((1 - o1) * 12).toFixed(1)}px)` : '';
      el.style.transform = `translateY(${(-(1 - o1) * (30 + i * 20)).toFixed(1)}px)`;
    });
    hint.style.opacity = (1 - smooth(0, 0.04, d)).toFixed(3);
    frise.style.transform = `scale(${(1 + ease(smooth(0.1, 0.48, d)) * 18).toFixed(3)})`;
    frise.style.opacity = (1 - smooth(0.24, 0.4, d)).toFixed(3);
    entry.style.visibility = d < 0.42 ? 'visible' : 'hidden';
  }
  // --- the flying year
  if (st.t === 'dive') setFly('2006', 'Salle 1 · Le monde se connecte', clamp((d - 0.18) / 0.74), `rgba(10, 22, 52, ${(0.35 + 0.6 * smooth(0.3, 0.6, d)).toFixed(2)})`);
  else if (st.t === 'pass') {
    const R = ROOMS[st.to], fills = [null, null, 'rgba(14,16,22,.92)', 'rgba(70,24,4,.92)', 'rgba(16,70,40,.9)', 'rgba(235,235,230,.95)'];
    // in the gallery the walk itself carries the passage (doors, the broken wall): no flying year over it
    const k = !scene ? clamp((st.q - 0.04) / 0.9) : 0;
    if (k > 0) setFly(String(R.from), `Salle ${st.to} · ${R.name} · ${R.from} → ${R.to}`, k, fills[st.to]); else setFly('', '', 0);
  } else setFly('', '', 0);

  // --- rooms
  const L = roomPresence(st), W = innerWidth;
  const FAR = W * (mobile ? 0.05 : 0.035), MID = W * (mobile ? 0.07 : 0.08);
  let flash = 0, here = 0, grow = 0, decay = 0;
  for (let k = 1; k <= 6; k++) {
    const el = roomEls[k], l = L[k];
    el.style.opacity = l.v.toFixed(3);
    el.style.transform = l.sc === 1 && !l.x ? 'none' : `translateX(${l.x.toFixed(1)}px) scale(${l.sc.toFixed(4)})`;
    el.classList.toggle('is-off', l.v === 0);
    el.classList.toggle('is-on', l.v > 0.5);
    if (k <= 5 && l.v > 0) {
      const w = reduce ? 0 : 0.5 - l.walk;
      el.style.setProperty('--far', `${(w * FAR).toFixed(1)}px`);
      el.style.setProperty('--mid', `${(w * MID).toFixed(1)}px`);
      const out = rooms.update(k, l.pos, l.intro);
      if (k === 3) { flash = out.flash * l.v; here = out.here * l.v; }
      if (k === 4) grow = out.grow;
      if (k === 5) decay = out.decay;
      if (k <= 4) {
        // the first cartel only appears once the room is in place
        const c0 = cards[k][0]; if (l.pos < 0.5) c0.style.opacity = (cartelVis(l.pos, 0) * smooth(0.35, 0.8, l.intro)).toFixed(3);
      }
    }
  }
  // dominant room, theme, accents
  let room = 0;
  if (st.t === 'dive') room = d >= 0.5 ? 1 : 0;
  else if (st.t === 'room') room = st.r;
  else if (st.t === 'pass') room = st.q < 0.5 ? st.from : st.to;
  else if (st.t === 'out') room = st.q < 0.5 ? 5 : 6;
  else room = 6;
  if (room !== cur.room) {
    root.dataset.room = room;
    root.dataset.theme = room === 0 || room === 6 ? 'frost' : room === 5 ? 'light' : 'night';
    cur.room = room;
    signal('salle');
  }
  root.style.setProperty('--bars', (reduce ? (L[2].v >= 0.5 ? 1 : 0) : L[2].v).toFixed(3));
  root.style.setProperty('--grain', (L[5].v * (0.08 + decay * 0.3) + (st.t === 'out' ? 0.1 * (1 - st.q) : 0)).toFixed(3));
  exitFrise.classList.toggle('is-gone', L[6].v > 0.9);

  // --- the cartel on show: announce it, remember it
  let card = null;
  if (st.t === 'room' && st.intro >= 0.8) {
    const i = Math.round(st.pos);
    if (Math.abs(st.pos - i) < 0.12) card = `${st.r}-${i}`;
  }
  if (card && card !== cur.card) {
    const [r, i] = card.split('-').map(Number);
    seen.add(card);
    if (cur.card !== null || scrollY > 0) live.textContent = cartelText(r, i);
  }
  if (card && card !== cur.card) {
    const prev = cur.card && __cardEl(cur.card);
    if (prev && prev.scrollTop) { prev.scrollTop = 0; shade(prev); }
    cur.card = card; fitCartel(__cardEl(card)); signal('cartel');
  }

  // --- progress mini-frise: year, room, object
  const yr = yearAt(yNow);
  prog.style.setProperty('--p', ((yr - 2006) / 40).toFixed(4));
  progYear.textContent = Math.floor(yr + 0.001);
  const lab = room >= 1 && room <= 5 ? `Salle ${room} sur 5 · ${st.t === 'room' ? `objet ${Math.min(N[room], Math.round(st.pos) + 1)} sur ${N[room]}` : ROOMS[room].name}` : '';
  if (lab !== cur.label) { progRoom.textContent = lab; cur.label = lab; }
  prog.classList.toggle('is-on', (st.t !== 'dive' || d > 0.85) && L[6].v < 0.5);
  prog.classList.toggle('is-future', yr > 2026.95);

  // --- scene parameters (oxA / oxB: horizontal shift of the clouds, in half-screens)
  Object.assign(sceneSt, { d, flash, here, grow, decay, warp: 0, pal: 0, from: 1, to: 1, k: 0, oxA: 0, oxB: 0 });
  if (st.t === 'dive') { sceneSt.warp = bell(d, 0.2, 0.38, 0.7, 0.9); sceneSt.pal = smooth(0.32, 0.62, d); sceneSt.oxB = 0.06; }
  else if (st.t === 'room') { sceneSt.from = sceneSt.to = st.r; sceneSt.pal = st.r; sceneSt.oxA = sceneSt.oxB = (0.5 - st.walk) * 0.12; }
  else if (st.t === 'pass') {
    sceneSt.from = st.from; sceneSt.to = st.to; sceneSt.k = smooth(0.25, 0.75, st.q);
    sceneSt.oxA = -0.06 - 0.25 * smooth(0, 0.6, st.q); sceneSt.oxB = 0.06 + 0.25 * (1 - smooth(0.4, 1, st.q));
    sceneSt.warp = 0.75 * bell(st.q, 0.08, 0.3, 0.7, 0.92); sceneSt.pal = st.from + smooth(0.3, 0.7, st.q);
    if (st.from === 3) sceneSt.here = 1 - smooth(0.2, 0.7, st.q);
    if (st.to === 5) sceneSt.decay = 0.15 * smooth(0.5, 1, st.q);
  } else { sceneSt.from = sceneSt.to = 5; sceneSt.oxA = sceneSt.oxB = -0.06; sceneSt.pal = st.t === 'out' ? 5 + smooth(0.2, 0.8, st.q) : 6; sceneSt.decay = st.t === 'out' ? lerp(decay || 0.9, 1, st.q) : 1; }
  if (scene && st.t === 'pass') sceneSt.warp = 0;   // walking through the gallery: no speed streaks
  if (reduce) { sceneSt.warp = 0; sceneSt.pal = Math.round(sceneSt.pal); sceneSt.k = Math.round(sceneSt.k); sceneSt.oxA = sceneSt.oxB = 0; }
  // mission F: room 1 is a gallery (only with WebGL; without it the flat version stays)
  sceneSt.gal = st.t === 'dive' ? { t: 'dive', d }
    : st.t === 'room' ? { t: 'room', r: st.r, pos: st.pos, intro: st.intro, aim: galAim }
    : st.t === 'pass' ? { t: 'pass', from: st.from, q: st.q, aim: galAim }
    : st.t === 'out' ? { t: 'out', q: st.q } : { t: 'none' };
  if (scene) {
    // F2–F3: one walk from room 1 to room 5 (past in corridors, the present wall breaks, the future without walls)
    const on = (st.t === 'dive' && d > 0.62) || st.t === 'room' || st.t === 'pass' || (st.t === 'out' && st.q < 0.5);
    document.body.classList.toggle('galerie', on);
    // the projection room and the night garden are dark: the interface turns light there
    const sombre = (st.t === 'room' && (st.r === 2 || st.r === 4)) || (st.t === 'pass' && ((st.from === 1 && st.q >= 0.75) || (st.from === 2 && st.q < 0.75) || (st.from === 3 && st.q >= 0.45) || (st.from === 4 && st.q < 0.5)));
    document.body.classList.toggle('galerie-sombre', on && sombre);
    // desktop: the cartel goes to the side opposite the work (works alternate: right wall first)
    if (st.t === 'room') document.body.classList.toggle('galerie-g', Math.round(st.pos) % 2 === 0);
  }
}

/* mission F · where painting k of room 1 must land on screen (CSS px): beside its cartel (wide screens) or in the band
   between the header and the cartel (narrow screens), and never under Pli's bubble when it is open. */
const narrowMQ = matchMedia('(max-width: 760px)'), hdEl = $('.hd');
let aimCache = { k: -1, t: 0, r: null };
function galAim(r, k) {
  const now = performance.now();
  if (aimCache.k === `${r}-${k}` && now - aimCache.t < 120) return aimCache.r;
  const W = innerWidth, H = innerHeight, c = cards[r]?.[k];
  if (!c) return null;
  const top = hdEl.getBoundingClientRect().bottom + 10;
  const bottom = (prog.classList.contains('is-on') ? prog.getBoundingClientRect().top - 30 : H - 10);
  const cr = c.getBoundingClientRect();
  let R;
  if (narrowMQ.matches) R = { l: 10, r: W - 10, t: top, b: Math.min(bottom, cr.top - 10) };
  else if (k % 2 === 0) R = { l: cr.right + 28, r: W - 28, t: top, b: bottom };   // right wall: the cartel is on the left
  else R = { l: 28, r: cr.left - 28, t: top, b: bottom };
  // Pli's bubble (its sheet and the paper hat on it): the painting takes the largest part of the space it leaves free
  const bub = document.querySelector('.pli-root .pli-bubble:not([hidden])');
  if (bub) {
    const rs = ['.pli-sheet', '.pli-sheet-hat'].map((s) => bub.querySelector(s)?.getBoundingClientRect()).filter((x) => x && x.width);
    if (rs.length) {
      const B = { l: Math.min(...rs.map((x) => x.left)), r: Math.max(...rs.map((x) => x.right)), t: Math.min(...rs.map((x) => x.top)), b: Math.max(...rs.map((x) => x.bottom)) };
      if (B.r > R.l && B.l < R.r && B.b > R.t && B.t < R.b) {
        const score = (z) => Math.max(0, Math.min(z.r - z.l, (z.b - z.t) * 4 / 3));
        R = [{ ...R, b: B.t - 10 }, { ...R, t: B.b + 10 }, { ...R, r: B.l - 14 }, { ...R, l: B.r + 14 }].sort((a, z) => score(z) - score(a))[0];
      }
    }
  }
  // Pli himself (its launcher, at the foot of the screen): the work stays above it when they meet
  const la = document.querySelector('.pli-root .pli-launcher')?.getBoundingClientRect();
  if (la && la.width && la.right > R.l && la.left < R.r && la.top < R.b) R.b = Math.max(R.t + 30, la.top - 10);
  // F1b: the work takes ~45 % of the width on a wide screen, ~70 % on a narrow one; it sits towards the left of its
  // free space, which leaves room on its right for the wall label (painted on the wall, in 3D)
  const maxW = W * (narrowMQ.matches ? 0.72 : 0.46), extra = R.r - R.l - maxW;
  if (extra > 0) { R.l += extra * (narrowMQ.matches ? 0.3 : 0.12); R.r = R.l + maxW; }
  if (!narrowMQ.matches && !bub) { R.t += H * 0.04; R.b -= H * 0.01; }   // air above and below the work
  if (R.r - R.l < 40 || R.b - R.t < 30) R = null;
  aimCache = { k: `${r}-${k}`, t: now, r: R };
  return R;
}

function __cardEl(key) { const [r, i] = String(key).split('-').map(Number); return cards[r]?.[i] ?? null; }

/* what the guide (js/pli-musee.js) listens to: the room or the cartel on show has changed */
function signal(kind) {
  document.dispatchEvent(new CustomEvent('musee:etat', { detail: { kind, room: cur.room, card: cur.card } }));
}

let appliedY = -1;
function frame(now) {
  const raw = Math.min(0.5, (now - last) / 1000), dt = Math.min(0.05, raw); last = now;
  if (!paused) time += dt;
  // a glide in progress (magnet or keyboard)
  if (anim) {
    const t = clamp((now - anim.t0) / anim.dur), y = lerp(anim.from, anim.to, anim.curve(t));
    anim.expect = Math.round(y); scrollTo(0, y);
    if (t >= 1) anim = null;
  }
  // the soft magnet: once the visitor has stopped scrolling between two plateaus
  if (!reduce && !anim && !settled && !touching && now - lastUser > 160) { settled = true; if (magnetOn && !simOpen()) magnet(); }
  // what is drawn follows a smoothed copy of the scroll position
  const target = scrollY;
  if (reduce) dispY = target;
  else { dispY += (target - dispY) * (1 - Math.exp(-raw * 11)); if (Math.abs(target - dispY) < 0.4) dispY = target; }
  if (dirty || dispY !== appliedY) { apply(stateAt(dispY), dispY); appliedY = dispY; dirty = false; }
  if (pendingFocus && (Math.abs(scrollY - pendingFocus.y) < 2 || now > pendingFocus.until)) {
    ignoreFocusUntil = now + 300; pendingFocus.el?.focus({ preventScroll: true }); pendingFocus = null;
  }
  if (scene && !document.hidden) scene.render({ ...sceneSt, orb, time });
  requestAnimationFrame(frame);
}

layout();
const start = { '#salle-1': 1, '#salle-2': 2, '#salle-3': 3, '#salle-4': 4, '#salle-5': 5, '#sortie': 6 }[location.hash];
if (start) scrollTo(0, goStops[start]);
// the room anchors (#salle-1 … #sortie) also work once the visit has started
const anchorRoom = (h) => ({ '#entree': 0, '#salle-1': 1, '#salle-2': 2, '#salle-3': 3, '#salle-4': 4, '#salle-5': 5, '#sortie': 6 })[h];
addEventListener('hashchange', () => { const r = anchorRoom(location.hash); if (r !== undefined) go(r); });
dispY = scrollY; prevY = scrollY;
apply(stateAt(dispY), dispY);
requestAnimationFrame(frame);

/* for the checks in tools/captures.py */
window.__musee = {
  get stops() { return stops; }, get goStops() { return goStops; }, get total() { return total; }, get U() { return U; }, get CRAN() { return CRAN; },
  get segs() { return segs.map((s) => ({ t: s.t, a: s.a, b: s.b, r: s.r, from: s.from, to: s.to, objs: s.objs?.map((o) => ({ a: o.a, p: o.p, m: o.m, at: o.at })) })); },
  get rests() { return rests; }, get gliding() { return !!anim || (!settled && !reduce); }, get dispY() { return dispY; },
  get magnet() { return magnetOn; }, set magnet(v) { magnetOn = !!v; },
  stateAt, seen, scene: !!scene, cards: cards.map((c) => c.length), inRest,
  // for the guide: where the visitor is, and the same moves as the keyboard controls
  get room() { return cur.room; }, get card() { return cur.card; }, get reduce() { return reduce; }, get mobile() { return mobile; },
  cardEl: __cardEl,
  go, step, fitCartels,
  // back on an object (after a simulation, when the window changed size meanwhile)
  toCard(key) { if (cardAt[key] !== undefined) { anim = null; scrollTo(0, cardAt[key]); } },
  get cardAt() { return cardAt; },
  // mission F: the painting on show in the gallery (CSS px) and the camera, for the checks
  paint() { return scene && document.body.classList.contains('galerie') ? scene.paintRect() : null; },
  cam() { return scene ? scene.cam() : null; },
  applyNow() { dispY = scrollY; apply(stateAt(dispY), dispY); appliedY = dispY; },
  // which cartel is really on screen right now (its room and itself fully opaque)
  shown() {
    for (let r = 1; r <= 5; r++) {
      if (+getComputedStyle(roomEls[r]).opacity < 0.95) continue;
      const i = cards[r].findIndex((c) => +getComputedStyle(c).opacity > 0.95);
      if (i >= 0) return `${r}-${i}`;
    }
    return null;
  }
};
document.dispatchEvent(new CustomEvent('musee:pret'));
