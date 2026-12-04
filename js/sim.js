/* Mode simulation : trois cartels (2006 Elephants Dream, 2007 Clippy, 2013 Breakout) ont une petite porte
   « Entrer dans la simulation ». La simulation s'ouvre en plein écran au-dessus du musée (un <dialog> modal) :
     televora → la vidéo du défi TELEVORA (emplacement prêt tant que la vidéo n'est pas fournie) ;
     clippy   → démonstration côte à côte : un assistant insistant, puis Pli en réglage sobre ;
     casse    → le casse-briques /casse/, dans le musée.
   « Revenir au musée » ou Échap : le musée retrouve exactement sa position (le défilement est gelé pendant la
   simulation, puis restauré : scrollY, ou l'objet affiché si la fenêtre a changé de taille) et le focus revient
   sur la porte. La visite elle-même reste complète au seul défilement : les portes sont facultatives. */
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dlg = document.getElementById('sim'), body = document.getElementById('simBody');
const titleEl = document.getElementById('simTitle'), kicker = document.getElementById('simKicker'), live = document.getElementById('live');

const SIMS = {
  televora: { kicker: 'Simulation · Salle 1 · 2006', title: 'La vidéo TELEVORA' },
  clippy: { kicker: 'Simulation · Salle 1 · 2007', title: 'Aider sans interrompre' },
  casse: { kicker: 'Simulation · Salle 2 · 2013', title: 'Casser le musée' }
};

let saved = null, door = null, timers = [], current = null;
const later = (fn, ms) => timers.push(setTimeout(fn, reduce ? 0 : ms));

function build(name) {
  const t = document.getElementById(`tpl-sim-${name}`);
  body.replaceChildren(t.content.cloneNode(true));
  body.dataset.sim = name;
  if (name === 'televora') televora();
  if (name === 'clippy') clippyDemo();
  if (name === 'casse') casse();
}

/* --- 2006 · la vidéo TELEVORA : si le fichier est indiqué (data-src), il est projeté ; sinon l'emplacement attend --- */
function televora() {
  const v = body.querySelector('video'), wait = body.querySelector('.sim-wait');
  const src = v.dataset.src;
  if (src) { v.src = src; v.hidden = false; wait.hidden = true; }
  else { v.remove(); }
}

/* --- 2007 · un assistant insistant à gauche, Pli en réglage sobre à droite, sur le même cartel --- */
function clippyDemo() {
  const loud = body.querySelector('[data-demo="clippy"]'), calm = body.querySelector('[data-demo="sobre"]');
  const replay = body.querySelector('[data-replay]');
  function run() {
    timers.forEach(clearTimeout); timers = [];
    [loud, calm].forEach((p) => { p.querySelectorAll('.demo-say').forEach((s) => { s.hidden = true; }); p.querySelector('.demo-count b').textContent = '0'; });
    const says = [...loud.querySelectorAll('.demo-say')];
    says.forEach((s, i) => later(() => {
      says.forEach((o) => { o.hidden = o !== s; });
      loud.querySelector('.demo-count b').textContent = String(i + 1);
    }, 700 + i * 1500));
    later(() => {
      calm.querySelector('.demo-say').hidden = false;
      calm.querySelector('.demo-count b').textContent = '1';
    }, 700 + says.length * 1500);
  }
  replay.addEventListener('click', run);
  run();
}

/* --- 2013 · le casse-briques, dans un cadre : son « Retour au musée » et Échap ramènent ici --- */
function casse() {
  const f = body.querySelector('iframe');
  f.addEventListener('load', () => {
    let d; try { d = f.contentDocument; } catch (e) { return; }
    if (!d) return;
    d.addEventListener('click', (e) => { if (e.target.closest?.('.museum-back')) { e.preventDefault(); close(); } }, true);
    f.contentWindow.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  });
  f.src = 'casse/';
}

export function open(name, from) {
  if (!SIMS[name] || dlg.open) return;
  const M = window.__musee;
  saved = { y: scrollY, card: M?.card ?? null, total: M?.total ?? 0, hash: location.hash };
  door = from || document.querySelector(`[data-sim="${name}"]`);
  current = name;
  kicker.textContent = SIMS[name].kicker;
  titleEl.textContent = SIMS[name].title;
  build(name);
  root.classList.add('sim-open');
  dlg.showModal();
  dlg.querySelector('[data-sim-close]').focus();
  if (live) live.textContent = `Simulation ouverte : ${SIMS[name].title}. Échap ou « Revenir au musée » pour reprendre la visite au même endroit.`;
}

export function close() {
  if (!dlg.open) return;
  timers.forEach(clearTimeout); timers = [];
  dlg.close();
  body.replaceChildren(); delete body.dataset.sim;
  root.classList.remove('sim-open');
  const M = window.__musee;
  // la même position : scrollY si la page n'a pas changé de mesure, sinon l'objet qui était affiché
  if (M && saved) {
    if (Math.abs(M.total - saved.total) < 1) scrollTo(0, saved.y);
    else if (saved.card) M.toCard(saved.card);
    M.applyNow();
  }
  if (location.hash !== saved?.hash) history.replaceState(null, '', saved.hash || location.pathname + location.search);
  door?.focus({ preventScroll: true });
  if (live) live.textContent = 'Retour au musée, au même endroit.';
  current = null;
}

dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
dlg.querySelector('[data-sim-close]').addEventListener('click', close);
// Échap ferme la simulation avant tout autre usage (Pli, le jeu)
addEventListener('keydown', (e) => { if (e.key === 'Escape' && dlg.open) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
document.querySelectorAll('[data-sim]').forEach((b) => b.addEventListener('click', () => open(b.dataset.sim, b)));

window.__sim = { open, close, get current() { return current; }, get saved() { return saved; } };
