/* The five room mechanics. Each one is a pure function of `pos`, the room position given by the scroll:
   pos = 0, 1, 2 … rests on an object (a plateau, to read it); between two integers the mechanic moves on.
   Nothing here listens to the pointer: the visitor only scrolls.
   v3: cartels slide in from the right and leave to the left (the visitor walks along the wall); the room-3 tiles
   meet without piling up; the room-5 memories fade progressively (2038 and 2041 readable, 2043 damaged, 2046 almost gone). */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const $$ = (root, s) => [...root.querySelectorAll(s)];

/* how much cartel i shows for a room position pos (1 on its plateau, 0 half-way to the next one) */
export const cartelVis = (pos, i) => 1 - smooth(0.12, 0.45, Math.abs(pos - i));

function cartelsOf(room) { return $$(room, '.cartels > .cartel'); }
let SLIDE = 120, REDUCE = false;
function showCartels(cards, pos) {
  cards.forEach((c, i) => {
    const v = cartelVis(pos, i), d = pos - i;
    c.style.opacity = v.toFixed(3);
    c.style.transform = v > 0.999 || REDUCE ? 'none' : `translateX(${(-d * SLIDE).toFixed(1)}px)`;
    c.style.visibility = v < 0.001 ? 'hidden' : 'visible';   // keeps the stacked plates from catching anything
  });
}

/* ---------- 1 · wheel in orbit: the angle follows the scroll ---------- */
function wheel(room) {
  const box = room.querySelector('.wheel'), items = $$(box, '.w-item'), cards = cartelsOf(room), odo = room.querySelector('.odo');
  const N = items.length, STEP = (Math.PI * 2) / N;
  return (pos) => {
    const W = box.clientWidth, H = box.clientHeight, RX = W * 0.4, RY = H * 0.36;
    items.forEach((b, i) => {
      const a = (i - pos) * STEP, x = Math.sin(a) * RX, z = Math.cos(a), y = z * RY, k = (z + 1) / 2;
      const s = 0.5 + 0.55 * k;
      b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
      b.style.opacity = (0.3 + 0.7 * k).toFixed(3);
      b.style.zIndex = Math.round(k * 100);
      b.classList.toggle('front', Math.abs(i - pos) < 0.2);
    });
    odo.style.transform = `translateY(${(-pos / N * 100).toFixed(3)}%)`;
    showCartels(cards, pos);
  };
}

/* ---------- 2 · curved rail: the spotlight slides from one object to the next ---------- */
function rail(room) {
  const box = room.querySelector('.rail'), path = room.querySelector('#railPath'), beam = room.querySelector('.rail-beam');
  const items = $$(box, '.r-item'), cards = cartelsOf(room), N = items.length;
  let xs = [];
  function place() {
    const L = path.getTotalLength();
    xs = items.map((el, i) => {
      const pt = path.getPointAtLength(L * (0.1 + 0.8 * i / (N - 1)));
      el.style.left = (pt.x / 10) + '%'; el.style.top = (pt.y / 4) + '%';
      return pt.x / 10;
    });
  }
  place(); addEventListener('resize', place);
  return (pos) => {
    const i = Math.min(N - 2, Math.floor(pos)), f = pos - i;
    beam.style.left = lerp(xs[i], xs[i + 1], clamp(f)).toFixed(2) + '%';
    items.forEach((el, k) => el.style.setProperty('--lit', (1 - clamp(Math.abs(pos - k) * 1.6)).toFixed(3)));
    showCartels(cards, pos);
  };
}

/* ---------- 3 · grid: at every threshold the tiles collide in the middle and a new object lands in the centre ---------- */
function grid(room) {
  const box = room.querySelector('.grid'), items = $$(box, '.g-item'), badge = box.querySelector('.g-badge'), cards = cartelsOf(room);
  const N = items.length;
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  // slot of item i when object k is in the centre: centre, or one of the four corners
  const slot = (k, i) => { if (i === k) return [0, 0, 1]; const r = ((i - k - 1) % N + N) % N; return [...ring[r], 0]; };
  return (pos) => {
    const S = box.clientWidth, R = S * 0.33;
    const k = Math.min(N - 1, Math.floor(pos)), m = k >= N - 1 ? 0 : pos - k;
    const flash = Math.pow(Math.sin(Math.PI * m), 6);
    items.forEach((el, i) => {
      const A = slot(k, i), B = slot(Math.min(N - 1, k + 1), i);
      // where it bounces in the crash: on a ring wide enough for the tiles to touch without covering each other
      const ja = (i / N) * Math.PI * 2 + k * 0.6 - Math.PI / 2, J = [Math.cos(ja) * 0.9, Math.sin(ja) * 0.9];
      let x, y, c;
      if (m < 0.5) { const t = ease(m * 2); x = lerp(A[0], J[0], t); y = lerp(A[1], J[1], t); c = lerp(A[2], 0.2, t); }
      else { const t = ease((m - 0.5) * 2); x = lerp(J[0], B[0], t); y = lerp(J[1], B[1], t); c = lerp(0.2, B[2], t); }
      const s = 0.82 + 0.6 * c;
      el.style.transform = `translate(${(x * R).toFixed(1)}px,${(y * R).toFixed(1)}px) scale(${s.toFixed(3)}) rotate(${(flash * (i % 2 ? 5 : -5)).toFixed(1)}deg)`;
      el.style.zIndex = Math.round(10 + c * 10);
      el.classList.toggle('center', c > 0.9);
    });
    badge.style.opacity = (1 - smooth(0.02, 0.15, Math.min(m, 1 - m))).toFixed(3);
    const here = smooth(N - 1.55, N - 1, pos);
    room.style.setProperty('--here', here.toFixed(3));
    showCartels(cards, pos);
    return { flash, here };
  };
}

/* ---------- 4 · a branch that grows with the scroll and blooms on each object ---------- */
function tree(room, mobile) {
  const box = room.querySelector('.tree'), main = room.querySelector('#treeMain'), twigsG = room.querySelector('#treeTwigs');
  const nodes = $$(box, '.t-node'), cards = cartelsOf(room), wrap = room.querySelector('.cartels');
  const P = mobile
    ? { root: [120, 600], n: [[300, 470], [700, 330], [330, 190], [760, 40]] }
    : { root: [975, 630], n: [[860, 440], [720, 240], [590, 420], [430, 120]] };
  const pts = [P.root, ...P.n];
  // smooth cubic through the points (Catmull-Rom → Bézier)
  const seg = (i) => {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    return ` C ${c1.join(' ')}, ${c2.join(' ')}, ${p2.join(' ')}`;
  };
  let d = `M ${pts[0].join(' ')}`; const prefix = [];
  for (let i = 0; i < pts.length - 1; i++) { d += seg(i); prefix.push(d); }
  main.setAttribute('d', d);
  const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const L = prefix.map((pd) => { tmp.setAttribute('d', pd); return tmp.getTotalLength(); });
  const total = L[L.length - 1];
  main.setAttribute('pathLength', total); main.style.strokeDasharray = `${total} ${total}`;
  // side twigs, each with its own leaf, attached along the main branch
  let html = ''; const twigAt = [];
  [0.16, 0.3, 0.42, 0.55, 0.63, 0.74, 0.84, 0.93].forEach((f, j) => {
    const pt = main.getPointAtLength(total * f), side = (j % 2 ? 1 : -1) * (mobile ? 1 : -1), len = 60 + (j * 37) % 70;
    const ex = pt.x + side * len * 0.8, ey = pt.y - len;
    html += `<path pathLength="1" d="M ${pt.x} ${pt.y} Q ${pt.x + side * len * 0.1} ${pt.y - len * 0.7}, ${ex} ${ey}"/>`
      + `<path pathLength="1" d="M ${ex} ${ey} q ${side * 14} -12 ${side * 26} -4 q ${-side * 10} 14 ${-side * 26} 4" />`;
    twigAt.push(total * f);
  });
  twigsG.innerHTML = html;
  const twigs = [...twigsG.children];
  twigs.forEach((t) => { t.style.strokeDasharray = '1 1'; });
  nodes.forEach((el, i) => { el.style.left = (P.n[i][0] / 10) + '%'; el.style.top = (P.n[i][1] / 6) + '%'; });

  return (pos, intro) => {
    const i = Math.min(L.length - 2, Math.floor(pos)), f = clamp(pos - i);
    const G = pos <= 0 ? L[0] * ease(clamp(intro)) : lerp(L[i], L[i + 1], f);
    main.style.strokeDashoffset = (total - G).toFixed(1);
    twigs.forEach((t, j) => { const a = twigAt[j >> 1]; t.style.strokeDashoffset = (1 - clamp((G - a) / 110)).toFixed(3); });
    nodes.forEach((el, k) => {
      el.style.setProperty('--b', smooth(L[k] - 50, L[k], G + 0.5).toFixed(3));
      el.classList.toggle('active', Math.abs(pos - k) < 0.2 && G >= L[k] - 1);
    });
    showCartels(cards, pos);
    if (!mobile && wrap.offsetWidth) {   // the cartel walks beside the bud that is opening
      const W = box.clientWidth, H = box.clientHeight, top0 = box.offsetTop, cw = wrap.offsetWidth, ch = wrap.offsetHeight;
      const at = (k) => {
        const nx = P.n[k][0] / 1000 * W, ny = top0 + P.n[k][1] / 600 * H;
        const x = Math.max(24, nx - 64 - cw);                       // always on the left of the bud, the branch stays visible
        const y = clamp(ny - ch * 0.35, Math.min(200, innerHeight - ch - 64), innerHeight - ch - 64);   // below the room title
        return [x, y];
      };
      const a = at(i), b = at(i + 1), t = ease(f);
      wrap.style.transform = `translate(${lerp(a[0], b[0], t).toFixed(1)}px,${lerp(a[1], b[1], t).toFixed(1)}px)`;
    }
    return { grow: G / total };
  };
}

/* ---------- 5 · memories arrive from the back, stay a moment, pass and fade; each one more than the last ---------- */
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function ghostify(card) {
  // the visual copy is aria-hidden and split into letters; the original text stays (visually hidden) for screen readers
  const src = document.createElement('div'); src.className = 'sr-only';
  while (card.firstChild) src.appendChild(card.firstChild);
  const ghost = src.cloneNode(true); ghost.className = 'ghost'; ghost.setAttribute('aria-hidden', 'true');
  ghost.querySelectorAll('.sr-only').forEach((n) => n.remove());
  // the label and the year never fade: the visitor must always know this is an imagined memory
  const walk = (n) => {
    if (n.nodeType === 3) {
      const f = document.createDocumentFragment();
      for (const ch of n.textContent) {
        if (/\s/.test(ch)) { f.appendChild(document.createTextNode(ch)); continue; }
        const i = document.createElement('i'); i.textContent = ch; i.style.setProperty('--r', rnd().toFixed(3)); f.appendChild(i);
      }
      n.replaceWith(f);
    } else if (!n.classList?.contains('tag') && !n.classList?.contains('c-date') && !n.classList?.contains('m-frag')) [...n.childNodes].forEach(walk);
  };
  walk(ghost);
  card.append(src, ghost);
}
function depth(room, reduce) {
  const cards = cartelsOf(room), years = $$(room, '.r5-year span');
  cards.forEach(ghostify);
  const base = [0, 0.05, 0.6, 0.86];   // 2038, 2041: readable · 2043: badly damaged · 2046: almost gone
  return (pos) => {
    cards.forEach((c, i) => {
      const dz = i - pos;
      let op, tf;
      if (reduce) { op = Math.abs(dz) < 0.5 ? 1 : 0; tf = 'none'; }
      else if (dz >= 0) { op = clamp(1 - dz * 0.8); tf = `translate3d(0,${(-dz * 40).toFixed(1)}px,${(-dz * 620).toFixed(1)}px)`; }
      else { op = clamp(1 + dz * 2.6); tf = `translate3d(0,${(dz * 30).toFixed(1)}px,${(-dz * 420).toFixed(1)}px)`; }
      c.style.opacity = op.toFixed(3); c.style.transform = tf; c.style.visibility = op < 0.001 ? 'hidden' : 'visible';
      c.style.zIndex = 10 - i;
      const d = clamp(base[i] + 0.1 * clamp(pos - i) + (dz > 0 ? dz * 0.2 : 0));
      c.style.setProperty('--d', d.toFixed(3));
    });
    years.forEach((y, i) => { y.style.opacity = (1 - clamp(Math.abs(pos - i) * 1.4)).toFixed(3); });
    return { decay: clamp(0.15 + pos / (cards.length - 1) * 0.75) };
  };
}

export function createRooms({ reduce, mobile }) {
  SLIDE = mobile ? 48 : 120; REDUCE = reduce;
  const R = (n) => document.querySelector(`.r${n}`);
  const fns = [null, wheel(R(1)), rail(R(2)), grid(R(3)), tree(R(4), mobile), depth(R(5), reduce)];
  const count = fns.map((f, r) => (r ? cartelsOf(R(r)).length : 0));
  return {
    count,
    update: (r, pos, intro) => fns[r](pos, intro) || {}
  };
}
