/* Casse-musée — la destruction du fond.
   Le décor 3D (#gl) n'est jamais modifié : on le fissure PAR-DESSUS (calque SVG),
   on le ternit avec un filtre CSS au fil des dégâts, et à la fin on le fait voler en éclats
   avec une image figée de lui-même. Tout disparaît avec reset(). */

const NS = 'http://www.w3.org/2000/svg';
const root = document.documentElement;
const rnd = (a, b) => a + Math.random() * (b - a);
const MAX_CRACKS = 70;

let svg = null, count = 0, lastAt = 0, shards = null;

function layer() {
  if (svg?.isConnected) return svg;
  svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'casse-cracks');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs><filter id="casseGlow" x="-20%" y="-20%" width="140%" height="140%">
    <feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter></defs>`;
  // juste au-dessus du décor 3D, sous les salles
  (document.getElementById('gl') ?? document.body.firstChild).after(svg);
  return svg;
}

/** Une ligne brisée qui part de (x, y) dans la direction a. */
function branch(x, y, a, len, seg, out, st = 'glass') {
  const pts = [[x, y]];
  const jit = { ink: 0.5, holo: 0, pixel: 0 }[st] ?? 0.22;
  if (st === 'pixel') a = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
  for (let d = 0; d < len; d += seg) {
    a += rnd(-jit, jit);
    if (st === 'pixel' && Math.random() < 0.35) a += (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2;
    x += Math.cos(a) * seg; y += Math.sin(a) * seg;
    pts.push([x, y]);
    if (out.length < 5 && Math.random() < 0.07) branch(x, y, a + rnd(-1, 1), len * 0.4, seg * 0.8, out, st);
  }
  out.push(pts);
  return out;
}

/** Fissure au point d'impact, dans le style du média de la salle :
    glass (entrée), ink (journal), tv (parasites), pixel (navigateur), holo (lunettes AR), memo (mémoire).
    power : 0.5 (rebond) → 1.6 (souvenir détruit). */
export function crack(x, y, power = 1, st = 'glass') {
  const now = performance.now();
  if (count >= MAX_CRACKS || now - lastAt < 90) return;
  lastAt = now; count += 1;
  const n = Math.round(3 + power * 3), len = 40 + power * 110;
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', `casse-crack--${st}`);
  if (st === 'tv') {
    // le JT : des bandes de parasites horizontales
    let h = '';
    for (let k = 0; k < n * 2; k++) {
      const w = rnd(30, 160) * power, yy = y + rnd(-40, 40) * power;
      h += `<rect x="${(x - w / 2 + rnd(-30, 30)).toFixed(1)}" y="${yy.toFixed(1)}" width="${w.toFixed(1)}" height="${rnd(1, 4).toFixed(1)}" class="casse-static"/>`;
    }
    g.innerHTML = h;
    layer().append(g);
    g.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0.4, offset: 0.4 }, { opacity: 0.85 }], { duration: 400, fill: 'forwards' });
    return;
  }
  const lines = [];
  const a0 = rnd(0, Math.PI * 2);
  for (let k = 0; k < n; k++) branch(x, y, a0 + (k / n) * Math.PI * 2 + rnd(-0.3, 0.3), len * rnd(0.5, 1.1), st === 'pixel' ? 10 : 14, lines, st);
  const d = lines.map((p) => `M${p.map(([u, v]) => `${u.toFixed(1)} ${v.toFixed(1)}`).join('L')}`).join('');
  g.innerHTML = `<path d="${d}" class="casse-crack-shadow"/><path d="${d}" class="casse-crack"/>
    <circle cx="${x}" cy="${y}" r="${1.5 + power * 1.5}" class="casse-crack-core"/>`;
  layer().append(g);
  if (st === 'memo') {
    g.animate([{ opacity: 0, filter: 'blur(3px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 500, fill: 'forwards' });
    return;
  }
  const total = g.querySelector('.casse-crack').getTotalLength?.() || 600;
  for (const p of g.querySelectorAll('path')) {
    p.style.strokeDasharray = `${total}`;
    p.animate([{ strokeDashoffset: total }, { strokeDashoffset: 0 }], { duration: 260 + power * 160, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
  }
}

/** Le décor se ternit et tremble à mesure que le musée est détruit (ratio 0 → 1). */
export function damage(ratio) {
  root.style.setProperty('--casse-dmg', Math.min(1, Math.max(0, ratio)).toFixed(3));
}
export function shake(power = 1) {
  const gl = document.getElementById('gl');
  if (!gl || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const p = 3 * power;
  gl.animate([{ translate: '0 0' }, { translate: `${p}px ${-p}px` }, { translate: `${-p}px ${p * 0.6}px` }, { translate: '0 0' }], { duration: 220 });
}

/** Image figée du décor 3D : lue juste après son rendu, dans une image d'animation. */
function snapshot() {
  const gl = document.getElementById('gl');
  return new Promise((resolve) => {
    if (!gl || !gl.width) return resolve('');
    let tries = 0;
    const grab = () => {
      try {
        const c = document.createElement('canvas');
        c.width = Math.round(gl.width / 2); c.height = Math.round(gl.height / 2);
        const x = c.getContext('2d');
        x.drawImage(gl, 0, 0, c.width, c.height);
        const px = x.getImageData(0, 0, c.width, c.height).data;
        let lit = 0;
        for (let i = 0; i < px.length; i += 4 * 97) if (px[i + 3] > 0 && px[i] + px[i + 1] + px[i + 2] > 30) lit += 1;
        if (lit > 20) return resolve(c.toDataURL('image/jpeg', 0.8));
      } catch { /* lecture refusée : on passera au verre sombre */ }
      if (++tries < 6) requestAnimationFrame(grab); else resolve('');
    };
    requestAnimationFrame(grab);
  });
}

/** Fin : tout le décor vole en éclats et laisse le vide. */
export async function collapse() {
  if (shards) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { root.dataset.casseVoid = 'true'; shards = document.createElement('div'); return; }
  const img = await snapshot();
  const W = innerWidth, H = innerHeight, cols = 7, rows = 5;
  shards = document.createElement('div');
  shards.className = 'casse-shards';
  shards.setAttribute('aria-hidden', 'true');
  // grille déformée, chaque case coupée en deux triangles
  const P = [];
  for (let j = 0; j <= rows; j++) {
    P.push([]);
    for (let i = 0; i <= cols; i++) {
      const edge = i === 0 || j === 0 || i === cols || j === rows;
      P[j].push([(i / cols) * W + (edge ? 0 : rnd(-0.3, 0.3) * W / cols), (j / rows) * H + (edge ? 0 : rnd(-0.3, 0.3) * H / rows)]);
    }
  }
  const tris = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i + 1], d = P[j + 1][i];
    if (Math.random() < 0.5) tris.push([a, b, c], [a, c, d]); else tris.push([a, b, d], [b, c, d]);
  }
  for (const t of tris) {
    const s = document.createElement('div');
    s.className = 'casse-shard';
    s.style.clipPath = `polygon(${t.map(([x, y]) => `${x}px ${y}px`).join(',')})`;
    if (img) s.style.backgroundImage = `url(${img})`;
    const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
    s.style.transformOrigin = `${cx}px ${cy}px`;
    shards.append(s);
    const delay = (cy / H) * 300 + rnd(0, 500);
    s.animate([
      { translate: '0 0', rotate: '0deg', opacity: 1 },
      { translate: `${rnd(-6, 6)}px ${rnd(-4, 4)}px`, rotate: '0deg', opacity: 1, offset: 0.25 },
      { translate: `${(cx - W / 2) * rnd(0.2, 0.6)}px ${H * 1.2}px`, rotate: `${rnd(-50, 50)}deg`, opacity: 0.2 },
    ], { duration: rnd(1400, 2200), delay: 400 + delay, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' });
  }
  document.body.append(shards);
  root.dataset.casseVoid = 'true';
}

export function reset() {
  svg?.remove(); svg = null; count = 0;
  shards?.remove(); shards = null;
  root.style.removeProperty('--casse-dmg');
  delete root.dataset.casseVoid;
}
