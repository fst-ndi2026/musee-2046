/* Casse-musée — chaque souvenir se casse avec une technique de son époque.
   On n'anime que la copie (« fantôme ») et des particules posées dans un calque fixe :
   le cartel d'origine n'est jamais touché, Ctrl+Z le fait simplement réapparaître. */

const rnd = (a, b) => a + Math.random() * (b - a);
const H = () => innerHeight;
const W = () => innerWidth;

/* ---------- calque des particules ---------- */
let fx = null;
function layer() {
  if (!fx || !fx.isConnected) {
    fx = document.createElement('div');
    fx.className = 'casse-fx';
    fx.setAttribute('aria-hidden', 'true');
    document.body.append(fx);
  }
  return fx;
}
export function clearFx() { fx?.remove(); fx = null; }

/** Petit élément posé dans le calque, retiré à la fin de son animation. */
function bit(x, y, w, h, css = {}, text = '') {
  const d = document.createElement('div');
  d.className = 'casse-bit';
  Object.assign(d.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` }, css);
  if (text) d.textContent = text;
  layer().append(d);
  return d;
}
function play(el, kf, opts) {
  const a = el.animate(kf, { fill: 'forwards', ...opts });
  a.onfinish = () => el.remove();
  return a;
}
/** Le fantôme disparaît avec ces images clés, puis est retiré. */
function vanish(g, kf, opts) {
  const a = g.animate(kf, { fill: 'forwards', ...opts });
  a.onfinish = () => g.remove();
  return g;
}
const later = (g, ms, fn) => setTimeout(() => { if (g.isConnected) fn(); }, ms);

/* ---------- mesures ---------- */
const box = (g) => g.getBoundingClientRect();
function pic(g) {
  const img = g.querySelector('.c-fig img');
  const r = img?.getBoundingClientRect();
  return img && r.width > 0 ? { src: img.currentSrc || img.src, r } : { src: '', r: box(g) };
}
const mid = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

/** Découpe l'image du cartel en tuiles (cols × rows) ; fn anime chacune. */
function tiles(g, cols, rows, fn, css = {}) {
  const { src, r } = pic(g);
  const tw = r.width / cols, th = r.height / rows;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const t = bit(r.left + i * tw, r.top + j * th, tw + 0.5, th + 0.5, {
        backgroundImage: src ? `url("${src}")` : 'none',
        backgroundColor: src ? 'transparent' : 'var(--plate)',
        backgroundSize: `${r.width}px ${r.height}px`,
        backgroundPosition: `${-i * tw}px ${-j * th}px`,
        ...css,
      });
      fn(t, i, j, cols, rows);
    }
  }
}
/** Gerbe de points autour de (x, y). */
function burst(x, y, n, color, dist = 160, size = 6, ms = 700) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rnd(-0.2, 0.2), d = rnd(dist * 0.5, dist);
    const p = bit(x - size / 2, y - size / 2, size, size, { borderRadius: '50%', background: color, boxShadow: `0 0 10px ${color}` });
    play(p, [{ translate: '0 0', opacity: 1 }, { translate: `${Math.cos(a) * d}px ${Math.sin(a) * d}px`, opacity: 0 }],
      { duration: rnd(ms * 0.7, ms), easing: 'cubic-bezier(.2,.7,.3,1)' });
  }
}
function flash(r, color = '#fff', ms = 350) {
  const f = bit(r.left, r.top, r.width, r.height, { background: color, borderRadius: '16px', mixBlendMode: 'screen' });
  play(f, [{ opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.4 }], { duration: ms });
}
/** Chute avec gravité (pour éclats, grains, briques). */
function fallBit(t, dx, ms = 1100, spin = 360) {
  play(t, [{ translate: '0 0', rotate: '0deg', opacity: 1 },
    { translate: `${dx}px ${H() * 0.8}px`, rotate: `${rnd(-spin, spin)}deg`, opacity: 0 }],
  { duration: rnd(ms * 0.8, ms * 1.2), easing: 'cubic-bezier(.5,0,.9,.6)' });
}

/* ---------- les destructions, salle par salle ---------- */
const EFFETS = {
  /* Salle 1 · le journal */
  // 2006 : Pluton est éjectée de l'orbite des planètes.
  's1-pluton'(g) {
    const s = W() * 0.7;
    return vanish(g, [
      { translate: '0 0', rotate: '0deg', scale: 1, opacity: 1 },
      { translate: `${-s * 0.25}px ${-120}px`, rotate: '-40deg', scale: 0.8, opacity: 1, offset: 0.3 },
      { translate: `${-s * 0.6}px ${-60}px`, rotate: '-130deg', scale: 0.5, opacity: 0.8, offset: 0.6 },
      { translate: `${-s}px ${H() * 0.5}px`, rotate: '-300deg', scale: 0.1, opacity: 0 },
    ], { duration: 1700, easing: 'cubic-bezier(.3,0,.7,1)' });
  },
  // 2007 : l'écran tactile se fissure et tombe en éclats de verre.
  's1-iphone'(g) {
    tiles(g, 5, 4, (t, i, j, c) => {
      t.style.clipPath = `polygon(${rnd(0, 20)}% 0, 100% ${rnd(0, 20)}%, ${rnd(80, 100)}% 100%, 0 ${rnd(80, 100)}%)`;
      t.style.boxShadow = 'inset 0 0 0 1px rgba(255,255,255,.7)';
      fallBit(t, (i - c / 2) * rnd(30, 70), 1200, 200);
    });
    return vanish(g, [{ opacity: 1, translate: '0 0' }, { opacity: 1, translate: '4px 0', offset: 0.1 },
      { opacity: 0.6, translate: '-4px 0', offset: 0.2 }, { opacity: 0, translate: '0 30px' }], { duration: 700 });
  },
  // 2008 : la page se défait en blocs chaînés, chacun avec son empreinte.
  's1-blocs'(g) {
    tiles(g, 4, 3, (t, i, j) => {
      t.style.outline = '1.5px solid var(--accent)';
      t.style.outlineOffset = '-2px';
      const h = bit(0, 0, 0, 0, { font: '600 11px/1 ui-monospace, monospace', color: 'var(--accent)', width: 'auto', height: 'auto',
        left: t.style.left, top: t.style.top }, `0x${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`);
      const dx = (i - 1.5) * 90, dy = (j - 1) * 70 - 40;
      for (const n of [t, h]) {
        play(n, [{ translate: '0 0', opacity: 1 }, { translate: `${dx}px ${dy}px`, opacity: 1, offset: 0.5 },
          { translate: `${dx * 1.4}px ${dy - 160}px`, opacity: 0 }], { duration: 1500, delay: (i + j) * 40, easing: 'ease-out' });
      }
    });
    return vanish(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 });
  },
  // 2012 : deux faisceaux de protons se percutent au milieu de la page.
  's1-cms'(g) {
    const r = box(g), c = mid(r);
    for (const side of [-1, 1]) {
      const p = bit(c.x - 5, c.y - 5, 10, 10, { borderRadius: '50%', background: 'var(--accent)', boxShadow: '0 0 18px var(--accent)' });
      play(p, [{ translate: `${side * W() * 0.5}px 0` }, { translate: '0 0' }], { duration: 380, easing: 'ease-in' });
    }
    later(g, 380, () => { burst(c.x, c.y, 26, '#fff', 260, 5); burst(c.x, c.y, 14, 'var(--accent)', 180, 4); flash(r, '#fff'); });
    return vanish(g, [{ scale: 1, opacity: 1 }, { scale: 1, opacity: 1, offset: 0.45 }, { scale: 1.25, opacity: 0, filter: 'brightness(3)' }],
      { duration: 850 });
  },

  /* Salle 2 · le journal télévisé */
  // 2015 : une onde gravitationnelle étire et comprime l'espace.
  's2-ligo'(g) {
    const r = box(g), c = mid(r);
    for (let k = 0; k < 3; k++) {
      const ring = bit(c.x - 40, c.y - 40, 80, 80, { borderRadius: '50%', border: '1.5px solid var(--accent)', boxShadow: '0 0 14px var(--accent)' });
      play(ring, [{ scale: 0.2, opacity: 0.9 }, { scale: 9, opacity: 0 }], { duration: 1200, delay: k * 220, easing: 'ease-out' });
    }
    return vanish(g, [
      { scale: '1 1', opacity: 1 }, { scale: '1.12 0.88', offset: 0.15 }, { scale: '0.88 1.12', offset: 0.3 },
      { scale: '1.1 0.9', offset: 0.45 }, { scale: '0.92 1.08', offset: 0.6 }, { scale: '1.4 0.2', opacity: 0 },
    ], { duration: 1300, easing: 'ease-in-out' });
  },
  // 2015 : l'Accord de Paris… fond comme la banquise.
  's2-cop21'(g) {
    const r = box(g);
    for (let k = 0; k < 9; k++) {
      const d = bit(r.left + rnd(10, r.width - 10), r.bottom - 6, 8, 14, { borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: 'var(--accent)', boxShadow: '0 0 8px var(--accent)' });
      play(d, [{ translate: '0 0', opacity: 0.9 }, { translate: `0 ${H() * 0.5}px`, opacity: 0 }], { duration: rnd(900, 1500), delay: rnd(0, 700), easing: 'ease-in' });
    }
    g.style.transformOrigin = '50% 100%';
    return vanish(g, [{ scale: '1 1', filter: 'blur(0)', opacity: 1 }, { scale: '1.05 0.7', filter: 'blur(2px)', opacity: 0.8, offset: 0.5 },
      { scale: '1.3 0.05', filter: 'blur(6px)', opacity: 0 }], { duration: 1600, easing: 'ease-in' });
  },
  // 2015 : la fusée décolle… puis explose en altitude.
  's2-falcon9'(g) {
    const r = box(g), c = mid(r);
    const fire = setInterval(() => {
      if (!g.isConnected) return clearInterval(fire);
      const b = box(g);
      const f = bit(b.left + b.width / 2 + rnd(-30, 30), b.bottom, 10, 10, { borderRadius: '50%', background: Math.random() < 0.5 ? '#ff9f1c' : '#ffd166' });
      play(f, [{ translate: '0 0', scale: 1, opacity: 1 }, { translate: `${rnd(-20, 20)}px 80px`, scale: 0.2, opacity: 0 }], { duration: 500 });
    }, 40);
    const top = -(r.top + r.height * 0.3);
    later(g, 1150, () => { clearInterval(fire); burst(c.x, c.y + top, 30, '#ff7b00', 220, 8, 900); burst(c.x, c.y + top, 16, '#ffd166', 140, 6); });
    return vanish(g, [{ translate: '0 0', rotate: '0deg', opacity: 1 }, { translate: '2px 0', offset: 0.1 }, { translate: '-2px 0', offset: 0.18 },
      { translate: `0 ${top}px`, rotate: '-6deg', opacity: 1, offset: 0.95 }, { translate: `0 ${top}px`, opacity: 0 }],
    { duration: 1200, easing: 'cubic-bezier(.6,0,.9,.7)' });
  },
  // 2019 : le trou noir avale le cartel en spirale.
  's2-m87'(g) {
    const r = box(g), c = mid(r), s = Math.min(r.width, r.height) * 0.5;
    const hole = bit(c.x - s / 2, c.y - s / 2, s, s, { borderRadius: '50%', background: 'radial-gradient(circle,#000 45%,#ff8a00 52%,rgba(255,80,0,.4) 62%,transparent 70%)' });
    play(hole, [{ scale: 0, rotate: '0deg' }, { scale: 1, rotate: '180deg', offset: 0.2 }, { scale: 1, rotate: '540deg', offset: 0.8 }, { scale: 0, rotate: '720deg' }],
      { duration: 1700 });
    return vanish(g, [{ scale: 1, rotate: '0deg', opacity: 1, filter: 'blur(0)' }, { scale: 0.6, rotate: '-200deg', opacity: 1, offset: 0.5 },
      { scale: 0, rotate: '-720deg', opacity: 0, filter: 'blur(4px)' }], { duration: 1400, delay: 200, easing: 'cubic-bezier(.5,0,.9,.4)' });
  },

  /* Salle 3 · le navigateur */
  // 2020 : l'ARN se déroule et se défait en bases A, U, G, C.
  's3-arn'(g) {
    const r = box(g);
    for (let k = 0; k < 44; k++) {
      const L = 'AUGC'[k % 4], x = r.left + (k / 44) * r.width, y = r.top + r.height / 2 + Math.sin(k / 3) * 40;
      const n = bit(x, y, 0, 0, { width: 'auto', height: 'auto', font: '600 17px/1 var(--font)', color: k % 2 ? '#fff' : 'var(--accent)', textShadow: '0 0 10px var(--accent)' }, L);
      play(n, [{ translate: '0 0', opacity: 0 }, { translate: '0 0', opacity: 1, offset: 0.2 },
        { translate: `${rnd(-60, 60)}px ${rnd(200, 420)}px`, rotate: `${rnd(-180, 180)}deg`, opacity: 0 }],
      { duration: 1500, delay: k * 18, easing: 'ease-in' });
    }
    return vanish(g, [{ opacity: 1, scale: '1 1' }, { opacity: 0, scale: '1 0.1' }], { duration: 500 });
  },
  // 2020 : AlphaFold replie la page comme une protéine.
  's3-proteine'(g) {
    return vanish(g, [
      { transform: `${g.style.transform} perspective(900px)`, scale: 1, rotate: '0deg', opacity: 1 },
      { transform: `${g.style.transform} perspective(900px) rotateX(70deg)`, scale: 0.8, offset: 0.35 },
      { transform: `${g.style.transform} perspective(900px) rotateX(70deg) rotateY(80deg)`, scale: 0.5, rotate: '45deg', offset: 0.7 },
      { transform: `${g.style.transform} perspective(900px) rotateX(160deg) rotateY(170deg)`, scale: 0, rotate: '120deg', opacity: 0 },
    ], { duration: 1400, easing: 'ease-in-out' });
  },
  // 2022 : le miroir de James Webb se sépare en 18 hexagones dorés.
  's3-webb'(g) {
    tiles(g, 6, 3, (t, i, j) => {
      t.style.clipPath = 'polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)';
      t.style.filter = 'sepia(.6) saturate(1.6)';
      const a = Math.atan2(j - 1, i - 2.5), d = rnd(200, 380);
      play(t, [{ translate: '0 0', rotate: '0deg', opacity: 1 }, { translate: `${Math.cos(a) * d}px ${Math.sin(a) * d}px`, rotate: `${rnd(-120, 120)}deg`, opacity: 0 }],
        { duration: 1500, delay: (i + j) * 30, easing: 'cubic-bezier(.2,.6,.3,1)' });
    });
    return vanish(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
  },
  // 2022 : 192 lasers compriment la cible jusqu'à l'allumage.
  's3-nif'(g) {
    const r = box(g), c = mid(r);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 360, L = Math.max(W(), H());
      const beam = bit(c.x, c.y - 1, L, 2, { background: 'linear-gradient(90deg, transparent, #fff 40%, var(--accent))', boxShadow: '0 0 10px var(--accent)', transformOrigin: '0 50%', rotate: `${a}deg` });
      play(beam, [{ scale: '1 1', translate: `${L}px 0`, opacity: 0.9 }, { scale: '1 1', translate: '0 0', opacity: 0.9, offset: 0.6 }, { opacity: 0 }],
        { duration: 700, easing: 'ease-in' });
    }
    later(g, 650, () => { flash(r); burst(c.x, c.y, 30, '#fff', 240, 5); });
    return vanish(g, [{ scale: 1, opacity: 1 }, { scale: 0.05, opacity: 1, offset: 0.9 }, { scale: 0.05, opacity: 0 }],
      { duration: 720, easing: 'cubic-bezier(.7,0,1,.6)' });
  },
  // 2026 : « Vous êtes ici » devient un mur de briques… qui s'effondre.
  'f-nuit'(g) {
    const r = box(g), cols = 8, rows = 6, w = r.width / cols, h = r.height / rows;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const b = bit(r.left + i * w + 1, r.top + j * h + 1, w - 2, h - 2, {
          background: `color-mix(in srgb, var(--accent) ${18 + ((i + j) % 3) * 10}%, transparent)`,
          border: '1px solid color-mix(in srgb, #fff 55%, transparent)', borderRadius: '4px',
          boxShadow: '0 0 12px -4px var(--accent)', backdropFilter: 'blur(4px)' });
        play(b, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: (i + j) * 15 })
          .onfinish = () => { b.style.opacity = 1; fallBit(b, rnd(-80, 80), 1100, 90); };
      }
    }
    return vanish(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
  },

  /* Salle 4 · les lunettes de réalité augmentée */
  // 2029 : le texte passe par tous les alphabets du monde avant de s'éteindre.
  'f-langues'(g) {
    const abc = 'ABCabcАБВабвΑΒΓαβγابتثجحאבגדあいうアイウ漢字文한글ㄱㄴअआइকখ'.split('');
    const nodes = [];
    const walk = document.createTreeWalker(g, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) if (walk.currentNode.nodeValue.trim()) nodes.push([walk.currentNode, walk.currentNode.nodeValue]);
    let t = 0;
    const id = setInterval(() => {
      if (!g.isConnected || ++t > 20) return clearInterval(id);
      for (const [n, s] of nodes) n.nodeValue = s.replace(/\S/g, () => abc[Math.floor(Math.random() * abc.length)]);
    }, 55);
    return vanish(g, [{ opacity: 1, filter: 'hue-rotate(0deg)' }, { opacity: 1, filter: 'hue-rotate(360deg)', offset: 0.75 }, { opacity: 0, filter: 'hue-rotate(540deg) blur(3px)' }],
      { duration: 1400 });
  },
  // 2031 : le béton s'effrite… et l'herbe repousse dessus.
  'f-beton'(g) {
    const r = box(g);
    for (let k = 0; k < 34; k++) {
      const s = rnd(4, 10);
      fallBit(bit(r.left + rnd(0, r.width), r.top + rnd(0, r.height), s, s, { background: ['#8d8d8d', '#a8a8a8', '#6f6f6f'][k % 3] }), rnd(-40, 40), 1000, 180);
    }
    for (let k = 0; k < 22; k++) {
      const blade = bit(r.left + rnd(0, r.width), r.bottom - 2, 3, rnd(18, 40), { background: 'linear-gradient(var(--accent), #3e8a4e)', borderRadius: '3px 3px 0 0', transformOrigin: '50% 100%' });
      blade.style.top = `${r.bottom - parseFloat(blade.style.height)}px`;
      play(blade, [{ scale: '1 0', rotate: '0deg' }, { scale: '1 1', rotate: `${rnd(-12, 12)}deg`, offset: 0.4 }, { scale: '1 1', opacity: 1, offset: 0.85 }, { opacity: 0 }],
        { duration: 2000, delay: 300 + rnd(0, 300), easing: 'ease-out' });
    }
    return vanish(g, [{ opacity: 1, filter: 'grayscale(0)' }, { opacity: 0.7, filter: 'grayscale(1) contrast(1.4)', offset: 0.4 }, { opacity: 0 }], { duration: 900 });
  },
  // 2033 : des anticorps en Y neutralisent la page-virus.
  'f-grippe'(g) {
    const r = box(g), c = mid(r);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2, d = Math.max(r.width, r.height);
      const y = bit(c.x - 10, c.y - 14, 0, 0, { width: 'auto', height: 'auto', font: '800 26px/1 var(--font)', color: 'var(--accent)', textShadow: '0 0 10px var(--accent)', rotate: `${(a * 180) / Math.PI + 90}deg` }, 'Y');
      play(y, [{ translate: `${Math.cos(a) * d}px ${Math.sin(a) * d}px`, opacity: 0 }, { translate: `${Math.cos(a) * 60}px ${Math.sin(a) * 60}px`, opacity: 1, offset: 0.6 },
        { translate: `${Math.cos(a) * 20}px ${Math.sin(a) * 20}px`, opacity: 0 }], { duration: 1100, delay: k * 20, easing: 'ease-out' });
    }
    return vanish(g, [{ scale: 1, opacity: 1, filter: 'saturate(1)' }, { scale: 0.92, offset: 0.5, filter: 'saturate(0)' }, { scale: 0.92, translate: '3px 0', offset: 0.6 },
      { scale: 0.4, opacity: 0, filter: 'saturate(0)' }], { duration: 1200, delay: 200 });
  },
  // 2035 : la mine urbaine passe le cartel au broyeur à recyclage.
  'f-mine'(g) {
    const r = box(g), n = 10, w = r.width / n;
    for (let k = 0; k < n; k++) {
      const strip = bit(r.left + k * w + 1, r.bottom, w - 2, 20, { background: 'linear-gradient(var(--plate), #9aa)', borderRadius: '2px' });
      play(strip, [{ scale: '1 0', translate: '0 0', opacity: 1 }, { scale: '1 1', translate: '0 0', offset: 0.4, opacity: 1 },
        { scale: '1 1', translate: `${rnd(-30, 30)}px ${rnd(120, 260)}px`, rotate: `${rnd(-60, 60)}deg`, opacity: 0 }],
      { duration: 1300, delay: k * 60, easing: 'ease-in' });
    }
    const bar = bit(r.left - 10, r.bottom - 6, r.width + 20, 12, { background: 'var(--plate)', borderRadius: '6px', boxShadow: '0 0 0 1.5px var(--accent), 0 0 18px var(--accent)' });
    play(bar, [{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1500 });
    return vanish(g, [{ clipPath: 'inset(0 0 0 0)', translate: '0 0' }, { clipPath: `inset(0 0 ${r.height}px 0)`, translate: `0 ${r.height}px` }],
      { duration: 1100, easing: 'linear' });
  },

  /* Salle 5 · la mémoire qui s'efface */
  // 2038 : en gravité lunaire, le cartel flotte… jusqu'à la météorite.
  'f-lune'(g) {
    const r = box(g);
    later(g, 900, () => {
      const m = bit(W() + 20, -20, 14, 14, { borderRadius: '50%', background: '#ffb703', boxShadow: '0 0 16px #fb8500' });
      const b = box(g), t = mid(b);
      play(m, [{ translate: '0 0' }, { translate: `${t.x - W() - 20}px ${t.y + 20}px` }], { duration: 350, easing: 'ease-in' })
        .onfinish = () => { m.remove(); if (g.isConnected) { burst(t.x, t.y, 22, '#e8e8e8', 200, 5, 1200); flash(box(g), '#ffe8b0'); } };
    });
    return vanish(g, [{ translate: '0 0', rotate: '0deg', opacity: 1 }, { translate: `20px ${-r.height * 0.25}px`, rotate: '8deg', opacity: 1, offset: 0.7 },
      { translate: `26px ${-r.height * 0.27}px`, rotate: '10deg', opacity: 0 }], { duration: 1300, easing: 'cubic-bezier(.2,.5,.4,1)' });
  },
  // 2041 : une tempête de sable balaie la Grande Muraille verte.
  'f-muraille'(g) {
    const r = box(g);
    for (let k = 0; k < 60; k++) {
      const s = rnd(2, 5);
      const grain = bit(r.left + rnd(-r.width * 0.3, r.width), r.top + rnd(0, r.height), s, s, { borderRadius: '50%', background: ['#d4a373', '#e9c46a', '#c9a15b'][k % 3] });
      play(grain, [{ translate: '0 0', opacity: 0 }, { opacity: 1, offset: 0.2 }, { translate: `${rnd(250, 600)}px ${rnd(-40, 40)}px`, opacity: 0 }],
        { duration: rnd(700, 1300), delay: rnd(0, 500), easing: 'ease-in' });
    }
    return vanish(g, [{ translate: '0 0', filter: 'blur(0) sepia(0)', opacity: 1 }, { translate: '30px 0', filter: 'blur(1px) sepia(.8)', opacity: 0.8, offset: 0.4 },
      { translate: '260px 0', filter: 'blur(8px) sepia(1)', opacity: 0 }], { duration: 1500, easing: 'ease-in' });
  },
  // 2043 : surcharge sur le réseau, la centrale saute.
  'f-fusion'(g) {
    const r = box(g), c = mid(r);
    later(g, 800, () => { flash(r, '#fff', 500); burst(c.x, c.y, 24, '#fff', 260, 4, 600); });
    return vanish(g, [
      { opacity: 1, filter: 'brightness(1)' }, { opacity: 0.2, offset: 0.1 }, { opacity: 1, offset: 0.18 }, { opacity: 0.3, offset: 0.3 },
      { opacity: 1, filter: 'brightness(2)', offset: 0.45 }, { opacity: 0.1, offset: 0.55 }, { opacity: 1, filter: 'brightness(3.5)', offset: 0.85 },
      { opacity: 0, filter: 'brightness(6)' },
    ], { duration: 950, easing: 'steps(1, end)' });
  },
  // 2046 : le dernier souvenir s'efface pixel par pixel.
  'f-vide'(g) {
    const r = box(g), size = 24, cols = Math.ceil(r.width / size), rows = Math.ceil(r.height / size);
    const order = Array.from({ length: cols * rows }, (_, k) => k).sort(() => Math.random() - 0.5);
    g.style.clipPath = 'inset(0)';
    order.forEach((k, n) => {
      const p = bit(r.left + (k % cols) * size, r.top + Math.floor(k / cols) * size, size, size, { background: 'var(--frost-bg)', opacity: 0 });
      play(p, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
        { duration: 1600, delay: (n / order.length) * 900, easing: 'steps(2, end)' });
    });
    return vanish(g, [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 1500 });
  },
};

/** Clé d'une pièce : le nom de son illustration (s1-pluton, f-vide…). */
export function keyOf(card) {
  const src = card.querySelector('.c-fig img')?.getAttribute('src') || '';
  return src.split('/').pop().replace(/\.\w+$/, '');
}

/** Lance la destruction d'époque sur le fantôme ; null si la pièce n'a pas d'effet propre. */
export function destroy(g, card) {
  const fn = EFFETS[keyOf(card)];
  return fn ? fn(g) : null;
}
