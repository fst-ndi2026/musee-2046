/* Tests de bout en bout : Pli dans le vrai musée (aucun fichier du musée modifié).
   Prérequis : python pli/serve.py 8766   (le musée avec Pli injecté ; ?pli=0 = le musée seul)
   Lancer :    node pli/tests/musee.e2e.js
   Variables : MUSEE_URL (défaut http://127.0.0.1:8766/), CHROME_PATH, PUPPETEER_DIR.
   Les groupes tournent en parallèle, chacun dans son propre contexte de navigateur. */
'use strict';
const path = require('path');
function loadPuppeteer() {
  const tries = [process.env.PUPPETEER_DIR, 'puppeteer', path.join(__dirname, '../../../NuitInfo-Starter/mascotte-pli/node_modules/puppeteer')].filter(Boolean);
  for (const t of tries) { try { return require(t); } catch (e) { /* suivant */ } }
  throw new Error('Puppeteer introuvable : PUPPETEER_DIR=<dossier node_modules/puppeteer>');
}
const puppeteer = loadPuppeteer();
const URL = process.env.MUSEE_URL || 'http://127.0.0.1:8766/';
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// En conteneur (root, CI), Chrome refuse de démarrer sans --no-sandbox.
const ARGS = process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function check(name, ok, info) { results.push({ name, ok: !!ok, info }); }

/* ---------- outils ---------- */
async function openPage(browser, o = {}) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  const w = o.w || 1366, h = o.h || 768;
  await p.setViewport({ width: w, height: h, isMobile: !!o.mobile, hasTouch: !!o.mobile });
  if (o.reduced) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const store = o.store === undefined ? { introduced: true } : o.store;
  await p.evaluateOnNewDocument((s) => {
    if (s && !sessionStorage.getItem('__init')) { localStorage.setItem('pli-musee', JSON.stringify(s)); sessionStorage.setItem('__init', '1'); }
    window.__ls = 0; addEventListener('scroll', () => { window.__ls = performance.now(); }, true);
  }, store);
  await p.goto(URL + (o.query || ''), { waitUntil: 'load', timeout: 60000 });
  await p.waitForFunction((q) => window.__musee && (q === '?pli=0' || window.pliMusee), { timeout: 30000, polling: 100 }, o.query || '');
  await wait(300);
  p.errors = errors; p.ctx = ctx;
  return p;
}
// Aller à un palier du musée (0 entrée, 1..21 cartels, 22 sortie) comme un défilement, puis attendre son affichage.
async function goStop(p, k) {
  await p.evaluate((k) => { scrollTo(0, __musee.stops[k]); __musee.applyNow(); }, k);
  if (k >= 1 && k <= 21) await p.waitForFunction((k) => { const c = PliMusee.etat.cartel; return c && PliMusee.etat.gi(c.r, c.i) === k - 1; }, { timeout: 6000, polling: 50 }, k);
  else await wait(300);
}
const bubbleText = (p) => p.evaluate(() => { const b = document.querySelector('.pli-bubble'); return b && !b.hidden ? b.innerText : ''; });
async function waitTip(p, re, timeout = 8000) {
  try {
    await p.waitForFunction((src) => { const b = document.querySelector('.pli-bubble'); return b && !b.hidden && new RegExp(src).test(b.innerText); }, { timeout, polling: 100 }, re.source);
  } catch (e) {
    const d = await p.evaluate(() => ({ bulle: document.querySelector('.pli-bubble').hidden ? '(fermée)' : document.querySelector('.pli-bubble').innerText.replace(/\s+/g, ' ').slice(0, 160),
      journal: (PliMusee.journal || []).slice(-6).map((x) => x[0] + ' ' + JSON.stringify(x[1]).slice(0, 70)) }));
    throw new Error(`attendu ${re} — ${JSON.stringify(d)}`);
  }
}
const VU = 1000;   // un cartel compte comme vu après 0,8 s à l'écran
async function clickBtn(p, re) {
  const ok = await p.evaluate((src) => {
    const b = [...document.querySelectorAll('.pli-bubble button')].find((x) => new RegExp(src).test(x.textContent));
    if (b) b.click(); return !!b;
  }, re.source);
  if (!ok) throw new Error('bouton introuvable : ' + re + ' — bulle : ' + (await bubbleText(p)).replace(/\s+/g, ' ').slice(0, 160));
}
const settle = (p, ms = 3600) => p.waitForFunction((ms) => performance.now() - window.__ls > ms && !document.querySelector('.pli-root').hasAttribute('data-walk'), { timeout: 15000, polling: 100 }, ms);
// Texte de la page caché par une boîte : lignes de texte réellement dessinées (px²), Pli exclu, éléments invisibles exclus.
const INK = `window.__ink = function (box) {
  let a = 0; const inter = (r) => Math.max(0, Math.min(box.right, r.right) - Math.max(box.left, r.left)) * Math.max(0, Math.min(box.bottom, r.bottom) - Math.max(box.top, r.top));
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t; (t = tw.nextNode());) {
    const el = t.parentElement; if (!t.nodeValue.trim() || !el || el.closest('.pli-root, script, style')) continue;
    const er = el.getBoundingClientRect(); if (er.width < 2 || er.height < 2) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    let op = 1; for (let e = el; e && e !== document.body; e = e.parentElement) op *= +getComputedStyle(e).opacity; if (op < 0.3) continue;
    const rg = document.createRange(); rg.selectNodeContents(t); for (const r of rg.getClientRects()) a += inter(r);
  }
  return Math.round(a);
};`;

/* ---------- groupes ---------- */
const groups = {
  async museeSeul(b) {
    const p = await openPage(b, { query: '?pli=0' });
    const r = await p.evaluate(() => ({ pli: !!document.querySelector('.pli-root'), lib: typeof window.Pli }));
    await p.keyboard.press('ArrowDown'); await wait(1500);
    const y = await p.evaluate(() => scrollY);
    check('musée seul (?pli=0) : aucun Pli chargé, la visite au clavier marche, aucune erreur', !r.pli && r.lib === 'undefined' && y > 0 && !p.errors.length, { ...r, y, errors: p.errors });
    await p.ctx.close();
  },

  async avecPli(b) {
    const p = await openPage(b);
    const r0 = await p.evaluate(() => ({ pli: !!document.querySelector('.pli-root'), ctx: pliMusee.context.context, theme: document.querySelector('.pli-root').dataset.theme }));
    await p.mouse.move(400, 300);
    await p.keyboard.press('ArrowDown'); await wait(1500);
    const y1 = await p.evaluate(() => scrollY);
    await p.mouse.wheel({ deltaY: 900 }); await wait(1500);
    const y2 = await p.evaluate(() => scrollY);
    check('avec Pli : le musée défile toujours (flèche bas, molette), aucune erreur', r0.pli && y1 > 0 && y2 > y1 && !p.errors.length, { y1, y2, errors: p.errors });
    // salle par salle : le contexte et la matière suivent le musée
    const seen = [];
    for (const r of [3, 5, 6]) {
      await p.evaluate((r) => document.querySelector(`.kbd [data-go="${r}"]`).click(), r);
      await p.waitForFunction((r) => pliMusee.context.context === (r === 6 ? 'sortie' : 'salle-' + r), { timeout: 8000, polling: 100 }, r);
      seen.push(await p.evaluate(() => ({ room: document.documentElement.dataset.room, ctx: pliMusee.context.context, label: pliMusee.context.data.label, mt: document.documentElement.dataset.theme, pt: document.querySelector('.pli-root').dataset.theme })));
    }
    const TH = { frost: 'light', light: 'light', night: 'dark' };
    check('contexte : entrée, puis salle 3, salle 5, sortie ; le thème de Pli suit celui de la salle', r0.ctx === 'entree'
      && seen[0].ctx === 'salle-3' && /Salle 3/.test(seen[0].label) && seen[1].ctx === 'salle-5' && seen[2].ctx === 'sortie'
      && seen.every((s) => s.pt === TH[s.mt]), { r0, seen });
    await p.ctx.close();
  },

  async scenario1(b) {
    const p = await openPage(b);
    await p.evaluate(() => { window.__lives = []; document.querySelectorAll('.pli-root [aria-live]').forEach((r) => new MutationObserver(() => { if (r.textContent.trim()) window.__lives.push(r.textContent.trim()); }).observe(r, { childList: true, characterData: true, subtree: true })); });
    await waitTip(p, /se visite en faisant défiler/, 14000);
    // l'annonce suit la bulle de 60 ms (announce() vide puis réécrit la région) : l'attendre, au plus 2 s
    await p.waitForFunction(() => window.__lives.some((x) => /défiler/.test(x)), { timeout: 2000, polling: 50 }).catch(() => {});
    const dt = Math.round(await p.evaluate(() => performance.now()));
    const r = await p.evaluate(() => ({ focusIn: document.querySelector('.pli-bubble').contains(document.activeElement), live: window.__lives.join(' | ') }));
    await clickBtn(p, /Entrer dans la salle 1/);
    await p.waitForFunction(() => +document.documentElement.dataset.room === 1, { timeout: 8000, polling: 100 });
    check('scénario 1 (accueil) : immobile 9 s à l’entrée → Pli explique comment visiter, sans voler le focus ; « Entrer dans la salle 1 » y mène', dt > 9000 && !r.focusIn && /défiler/.test(r.live), { dt, ...r });
    await p.ctx.close();
  },

  async scenario2(b) {
    const p = await openPage(b);
    const n1 = await p.evaluate(() => PliMusee.etat.cartels[1].length);
    await goStop(p, 1);                       // premier objet de la salle 1
    await wait(VU);
    await goStop(p, 4);                       // défilement trop rapide : 2 objets sautés
    await waitTip(p, /passé 2 objets sans les voir/, 8000);
    const txt = await bubbleText(p);
    await clickBtn(p, /^Revenir à \d{4}/);
    await p.waitForFunction(() => { const c = PliMusee.etat.cartel; return c && c.r === 1 && c.i === 1; }, { timeout: 8000, polling: 100 });
    await wait(VU);
    check('scénario 2 (difficulté) : 2 objets sautés → Pli le dit à l’arrêt et « Revenir à… » ramène au premier oublié', /Revenir à \d{4}/.test(txt), { txt });
    for (let k = 3; k <= n1; k++) { await goStop(p, k); await wait(VU); }
    await waitTip(p, /Salle 1 complète/, 8000);
    check('scénario 3 (réussite) : salle 1 complétée après la difficulté → bravo, qui se range seul', true);
    await p.waitForFunction(() => document.querySelector('.pli-bubble').hidden, { timeout: 12000, polling: 200 }).then(() => true, () => false)
      .then((closed) => check('le bravo se replie seul (≈ 6 s)', closed));
    await p.ctx.close();
  },

  async souvenir(b) {
    const p = await openPage(b);
    const gi = await p.evaluate(() => 1 + PliMusee.etat.gi(5, 0));
    await goStop(p, gi); await wait(300); await goStop(p, gi + 1); await wait(300); await goStop(p, gi + 2);
    await waitTip(p, /Ce souvenir s’efface/, 8000);
    const full = await p.evaluate(() => PliMusee.etat.cartelInfo(5, 2).texte);
    await clickBtn(p, /Lire le texte complet/);
    await p.waitForFunction((s) => document.querySelector('.pli-bubble').innerText.includes(s), { timeout: 6000, polling: 100 }, full.slice(0, 40));
    const r = await p.evaluate(() => ({ digital: document.querySelector('.pli-root').hasAttribute('data-digital'), canvas: !!document.querySelector('canvas.pli-morph, .pli-root canvas') }));
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => document.querySelector('.pli-bubble').hidden, { timeout: 4000, polling: 100 });
    check('scénario 2 bis (salle 5) : le souvenir abîmé → Pli écrit le texte complet sur papier (sans transformation) ; Échap ferme', !r.digital && full.length > 40, { ...r, len: full.length });
    await p.ctx.close();
  },

  async sortieComplete(b) {
    const p = await openPage(b);
    for (let k = 1; k <= 21; k++) { await goStop(p, k); await wait(VU + 300); }
    await goStop(p, 22);
    await waitTip(p, /traversé quarante ans : 21 objets sur 21/, 8000);
    const j = await p.evaluate(() => PliMusee.journal.filter((e) => e[0] === 'say' || e[0] === 'queued').map((e) => JSON.stringify(e[1])));
    check('scénario 3 (réussite) : les 21 objets vus dans l’ordre → bravo à la sortie, aucun conseil inutile en route', !j.some((s) => /objets-passes|hesitation/.test(s)), { j });
    await p.ctx.close();
  },

  async sortieManques(b) {
    const p = await openPage(b);
    await goStop(p, 1); await wait(VU);
    await p.evaluate(() => document.querySelector('.kbd [data-go="6"]').click());
    await waitTip(p, /Vous avez vu 1 objet sur 21\. Voir les 20 manqués/, 10000);
    await clickBtn(p, /Voir le premier manqué/);
    const ok = await p.waitForFunction(() => { const c = PliMusee.etat.cartel; return c && c.r === 1 && c.i === 1; }, { timeout: 10000, polling: 100 }).then(() => true, () => false);
    check('sortie avec des objets manqués → Pli compte (1 sur 21) et mène au premier manqué', ok);
    await p.ctx.close();
  },

  async plan(b) {
    const p = await openPage(b, { store: { introduced: true, rules: { 'entree-immobile': { useless: true } } } });
    await p.addScriptTag({ content: INK });
    await settle(p, 1200);
    await p.click('.pli-launcher');
    await waitTip(p, /Plan du musée/, 4000);
    const menu = await bubbleText(p);
    await clickBtn(p, /^Plan du musée$/);
    await waitTip(p, /Vous avez vu 0 objet sur 21/, 4000);
    const t0 = Date.now();
    await clickBtn(p, /Voir le plan/);
    await p.waitForFunction(() => { const b = document.querySelector('.pli-bubble'); return b.dataset.phase === 'screen' && !b.classList.contains('pli-assembling') && b.querySelectorAll('.pli-musee-obj').length === 21; }, { timeout: 12000, polling: 100 });
    const dt = Date.now() - t0;
    await wait(300);
    const r = await p.evaluate(() => {
      const b = document.querySelector('.pli-bubble'), br = b.querySelector('.pli-sheet').getBoundingClientRect(), f = document.activeElement;
      return { free: b.getAttribute('data-free'), digital: document.querySelector('.pli-root').hasAttribute('data-digital'), focus: f && f.className, focusLabel: f && f.getAttribute('aria-label'),
        ink: window.__ink(br), inView: br.left >= 0 && br.top >= 0 && br.right <= innerWidth && br.bottom <= innerHeight, w: Math.round(br.width) };
    });
    check('plan du musée (contenu numérique réel) : demandé → transformation (≈ 3,6 s) en appareil, panneau des 21 cartels, focus sur le premier objet non vu',
      /Où suis-je/.test(menu) && r.digital && dt > 2500 && /pli-musee-obj/.test(r.focus) && /pas encore vu/.test(r.focusLabel), { dt, ...r });
    check('plan : le panneau est dans l’écran et ne cache aucun texte du musée', r.inView && (r.free === 'modal' || r.ink === 0), r);
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => document.querySelector('.pli-bubble').hidden && !document.querySelector('.pli-root').hasAttribute('data-digital'), { timeout: 12000, polling: 100 });
    const f = await p.evaluate(() => document.activeElement && document.activeElement.className);
    check('plan : Échap défait le panneau, Pli redevient papier, le focus revient à Pli', /pli-launcher/.test(f), { f });
    await p.ctx.close();
  },

  // Défaut signalé par l'utilisateur : après le plan, Pli disparaissait (il ne restait que ses jambes) et ne se rouvrait plus.
  async apresPlan(b) {
    const p = await openPage(b);
    await goStop(p, 3); await wait(VU);
    const vis = () => p.evaluate(() => {
      const R = document.querySelector('.pli-root'), bu = document.querySelector('.pli-bubble'), sh = bu.querySelector('.pli-sheet'), sr = sh ? sh.getBoundingClientRect() : null;
      const e = sr && document.elementFromPoint(sr.left + sr.width / 2, sr.top + Math.min(sr.height / 2, 30));
      return { open: !bu.hidden, clip: getComputedStyle(bu).clipPath, h: sr ? Math.round(sr.height) : 0, hit: !!(e && bu.contains(e)), body: getComputedStyle(document.querySelector('.pli-launcher .pli-body')).opacity, shatter: R.hasAttribute('data-shatter'), digital: R.hasAttribute('data-digital') };
    });
    const out = {};
    for (const how of ['objet', 'croix']) {
      await p.click('.pli-launcher'); await wait(600);
      await clickBtn(p, /^Plan du musée$/); await wait(500);
      await clickBtn(p, /Voir le plan/);
      await p.waitForFunction(() => document.querySelector('.pli-bubble').dataset.phase === 'screen' && !document.querySelector('.pli-bubble').classList.contains('pli-assembling'), { timeout: 12000, polling: 100 });
      await wait(300);
      if (how === 'objet') await p.evaluate(() => document.querySelectorAll('.pli-musee-obj')[6].click());
      else await p.click('.pli-bubble .pli-x');
      await p.waitForFunction(() => { const R = document.querySelector('.pli-root'); return !R.hasAttribute('data-shatter') && !R.hasAttribute('data-digital') && !R.hasAttribute('data-walk'); }, { timeout: 14000, polling: 100 });
      await wait(4500);   // le temps qu'un éventuel conseil « objets passés » arrive (0,8 s + 1,8 s)
      const rest = await vis();
      await p.click('.pli-launcher'); await wait(700);
      out[how] = { rest, reopen: await vis() };
      await p.keyboard.press('Escape'); await wait(500);
    }
    const j = await p.evaluate(() => PliMusee.journal.filter((e) => e[0] === 'say').map((e) => e[1].rule));
    const ok = (o) => !o.rest.open && o.rest.body === '1' && o.reopen.open && o.reopen.clip === 'none' && o.reopen.h > 40 && o.reopen.hit;
    check('après le plan (fermé par un objet choisi ou par la croix) : Pli revient entier, et un nouveau clic montre sa feuille', ok(out.objet) && ok(out.croix), out);
    check('choisir un objet dans le plan n’est pas « passer des objets » : aucun faux conseil', !j.includes('objets-passes'), j);
    await p.ctx.close();
  },

  async preferences(b) {
    const p = await openPage(b);
    await p.evaluate(() => { pliMusee.setFrequency('chatty'); pliMusee.setRetro(true); pliMusee.minimize(true); });
    await p.reload({ waitUntil: 'load', timeout: 60000 });
    await p.waitForFunction(() => window.pliMusee, { timeout: 30000, polling: 100 });
    const r = await p.evaluate(() => ({ f: pliMusee.getFrequency(), retro: pliMusee.isRetro(), mini: pliMusee.isMinimized(), attr: document.querySelector('.pli-root').hasAttribute('data-mini') }));
    check('préférences gardées après rechargement : « dès que je peux aider », mode d’antan, tout petit', r.f === 'chatty' && r.retro && r.mini && r.attr, r);
    await p.evaluate(() => { pliMusee.restore(); document.querySelector('.kbd [data-go="2"]').click(); });
    await waitTip(p, /On dirait que vous visitez « Salle 2/, 8000);
    check('mode d’antan (Clippy) : à chaque nouvelle salle, Pli propose son aide', true);
    await clickBtn(p, /Non merci/);
    await p.evaluate(() => pliMusee.mute('session'));
    await p.evaluate(() => document.querySelector('.kbd [data-go="4"]').click());
    await p.waitForFunction(() => +document.documentElement.dataset.room === 4, { timeout: 8000, polling: 100 });
    await wait(2500);
    const m = await p.evaluate(() => ({ open: !document.querySelector('.pli-bubble').hidden, state: document.querySelector('.pli-root').dataset.state }));
    check('« Chut » : Pli se tait, même en mode d’antan, et dort (deux yeux au bord bas)', !m.open && m.state === 'sleep', m);
    await p.click('.pli-launcher'); await wait(1200);   // réveil : les yeux sautent et redescendent (0,7 s), puis l'aide s'ouvre
    await clickBtn(p, /Réglages/);
    const s = await bubbleText(p);
    check('réglages : fréquence (dont « dès que je peux aider »), mode d’antan, tout petit, animations', /Dès que je peux aider/.test(s) && /Mode d’antan/.test(s) && /tout petit/.test(s), { s: s.slice(0, 300) });
    await p.ctx.close();
  },

  /* ---------- scénario du jury (Défi CESI — Mascotte) : les quatre étapes, comme un visiteur ---------- */
  async juryTache(b) {
    // a. tâche principale : visiter une salle et lire un objet → Pli ouvert sait où l'on est
    const p = await openPage(b);
    await goStop(p, 3); await wait(VU);
    await p.click('.pli-launcher'); await wait(600);
    await clickBtn(p, /Où suis-je/);
    await waitTip(p, /Salle 1 sur 5.*Objet 3 sur \d/);
    const t = await bubbleText(p);
    check('jury a (tâche principale) : en salle 1, objet 3 → « Où suis-je ? » donne la salle et l’objet affichés, avec « Objet suivant »', /Objet suivant/.test(t) && !p.errors.length, { t: t.slice(0, 160), errors: p.errors });
    await p.ctx.close();
  },

  async juryBlocage(b) {
    // b. blocage volontaire : pousser contre le bas de la page à la sortie (le geste reste sans effet)
    const p = await openPage(b);
    await goStop(p, 22);
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await wait(800);
    await p.mouse.move(600, 400);
    for (let i = 0; i < 3; i++) { await p.mouse.wheel({ deltaY: 300 }); await wait(250); }
    await waitTip(p, /C’est la fin du musée/, 6000);
    const r = await p.evaluate(() => ({ focusIn: document.querySelector('.pli-root').contains(document.activeElement), t: document.querySelector('.pli-bubble').innerText }));
    await clickBtn(p, /Revenir à l’entrée/);
    const back = await p.waitForFunction(() => +document.documentElement.dataset.room === 0, { timeout: 10000, polling: 100 }).then(() => true, () => false);
    check('jury b (blocage) : 3 coups de molette contre le bas de la sortie → Pli le dit (sans voler le focus) et « Revenir à l’entrée » y mène', !r.focusIn && back, { ...r, back });
    // et contre le haut, à l'entrée, même en mode discret (un blocage est toujours dit)
    await settle(p, 1500);
    await p.evaluate(() => { pliMusee.dismiss && pliMusee.dismiss(); pliMusee.setFrequency('discreet'); scrollTo(0, 0); }); await wait(600);
    for (let i = 0; i < 3; i++) { await p.mouse.wheel({ deltaY: -300 }); await wait(250); }
    await waitTip(p, /tout en haut/, 6000);
    check('jury b bis : en mode discret, 3 coups contre le haut de l’entrée → Pli indique le sens de la visite', true);
    await p.ctx.close();
  },

  async juryInactif(b) {
    // c. rester inactif ~30 s en salle 2 (rien : ni molette, ni touche, ni clic) → Pli relance le visiteur
    const p = await openPage(b);
    await goStop(p, 6); await wait(VU);
    const t0 = Date.now();
    await waitTip(p, /Toujours là \? Vous êtes en salle 2/, 40000);
    const dt = Date.now() - t0;
    await clickBtn(p, /Objet suivant/);
    const went = await p.waitForFunction(() => { const c = PliMusee.etat.cartel; return c && PliMusee.etat.gi(c.r, c.i) === 6; }, { timeout: 8000, polling: 100 }).then(() => true, () => false);
    check('jury c (inactivité) : ≈ 30 s sans rien faire → « Toujours là ? » et « Objet suivant » fait avancer la visite', dt > 25000 && dt < 40000 && went, { dt, went });
    await p.ctx.close();
  },

  async juryReglages(b) {
    // d. régler par l'interface : « Seulement en cas d'erreur » + tout petit, puis « Chut » jusqu'au rappel ; recharger ; rappeler
    const p = await openPage(b);
    await goStop(p, 3); await settle(p, 800);   // en salle 1 : l'aide d'accueil de l'entrée (9 s) ne s'en mêle pas
    await p.$eval('.pli-launcher', (l) => l.click());
    await p.waitForFunction(() => [...document.querySelectorAll('.pli-bubble button')].some((x) => /Réglages/.test(x.textContent)), { timeout: 10000, polling: 100 });
    await clickBtn(p, /Réglages/);
    await p.evaluate(() => {
      const pick = (re) => [...document.querySelectorAll('.pli-bubble label')].find((l) => re.test(l.textContent)).querySelector('input').click();
      pick(/Seulement en cas d’erreur/); pick(/tout petit/);
    });
    await clickBtn(p, /^Chut$/);
    await p.evaluate(() => [...document.querySelectorAll('.pli-bubble label')].find((l) => /jusqu’à ce que vous me rappeliez/.test(l.textContent)).querySelector('input').click());
    await p.waitForFunction(() => document.querySelector('.pli-root').dataset.state === 'sleep', { timeout: 8000, polling: 100 });
    await p.reload({ waitUntil: 'load', timeout: 60000 });
    await p.waitForFunction(() => window.pliMusee, { timeout: 30000, polling: 100 }); await wait(800);
    const r = await p.evaluate(() => ({ f: pliMusee.getFrequency(), mini: pliMusee.isMinimized(), muted: pliMusee.isMuted(), state: document.querySelector('.pli-root').dataset.state }));
    check('jury d (réglages) : après rechargement, Pli reste discret, tout petit et endormi (deux yeux au bord bas)', r.f === 'discreet' && r.mini && r.muted && r.state === 'sleep', r);
    await p.$eval('.pli-launcher', (l) => l.click());
    await p.waitForFunction(() => { const b = document.querySelector('.pli-bubble'); return b && !b.hidden && /Réglages/.test(b.innerText); }, { timeout: 10000, polling: 100 })
      .catch(async () => { throw new Error('rappel : ' + JSON.stringify(await p.evaluate(() => ({ b: document.querySelector('.pli-bubble').innerText.slice(0, 120), s: document.querySelector('.pli-root').dataset.state, j: PliMusee.journal.slice(-8).map((x) => x[0] + ' ' + JSON.stringify(x[1]).slice(0, 50)) })))); });
    const w = await p.evaluate(() => ({ muted: pliMusee.isMuted(), state: document.querySelector('.pli-root').dataset.state }));
    check('jury d bis : un clic sur les yeux rappelle Pli, son aide s’ouvre', !w.muted && w.state !== 'sleep', w);
    await p.ctx.close();
  },

  async reduitEtPause(b) {
    const p = await openPage(b, { reduced: true });
    const r0 = await p.evaluate(() => document.querySelector('.pli-root').classList.contains('pli-motion'));
    const t0 = Date.now();
    await p.evaluate(() => pliMusee.present({ type: 'plan-musee', title: 'Plan du musée' }));
    await p.waitForFunction(() => document.querySelectorAll('.pli-bubble .pli-musee-obj').length === 21 && !document.querySelector('.pli-bubble').classList.contains('pli-assembling'), { timeout: 3000, polling: 50 });
    const dt = Date.now() - t0;
    const canv = await p.evaluate(() => document.querySelectorAll('.pli-root canvas').length);
    await p.evaluate(() => { const b = [...document.querySelectorAll('.pli-musee-obj')].find((x) => /pas encore vu/.test(x.getAttribute('aria-label')) && x.closest('section').getAttribute('aria-label').includes('Salle 3')); b.click(); });
    const went = await p.waitForFunction(() => { const c = PliMusee.etat.cartel; return c && c.r === 3 && c.i === 0; }, { timeout: 6000, polling: 100 }).then(() => true, () => false);
    check('mouvement réduit : pas d’animation, le plan est là tout de suite, sans cailloux ; choisir un objet y mène', !r0 && dt < 1500 && !canv && went, { r0, dt, canv, went });
    await p.ctx.close();

    const q = await openPage(b);
    await q.mouse.move(400, 300);
    const a = await q.evaluate(() => document.querySelector('.pli-root').classList.contains('pli-motion'));
    await q.keyboard.press('p'); await wait(200);
    const paused = await q.evaluate(() => ({ html: document.documentElement.classList.contains('paused'), motion: document.querySelector('.pli-root').classList.contains('pli-motion') }));
    await q.keyboard.press('p'); await wait(200);
    const back = await q.evaluate(() => document.querySelector('.pli-root').classList.contains('pli-motion'));
    check('touche P du musée (pause des animations) : Pli s’arrête aussi, puis reprend', a && paused.html && !paused.motion && back, { a, paused, back });
    await q.ctx.close();
  },

  async clavier(b) {
    const p = await openPage(b);
    await p.mouse.move(400, 300);
    await p.keyboard.down('Alt'); await p.keyboard.down('Shift'); await p.keyboard.press('KeyB'); await p.keyboard.up('Shift'); await p.keyboard.up('Alt');
    await wait(500);
    const y0 = await p.evaluate(() => scrollY);
    const r = await p.evaluate(() => ({ open: !document.querySelector('.pli-bubble').hidden, focusIn: document.querySelector('.pli-bubble').contains(document.activeElement) }));
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press(' ');
    await wait(1200);
    const y1 = await p.evaluate(() => scrollY);
    await p.keyboard.press('Escape'); await wait(400);
    const e = await p.evaluate(() => ({ closed: document.querySelector('.pli-bubble').hidden, f: document.activeElement && document.activeElement.className }));
    check('clavier : Alt+Maj+B ouvre Pli (focus dedans) ; flèches et espace restent à Pli (le musée ne bouge pas) ; Échap ferme et rend le focus', r.open && r.focusIn && y1 === y0 && e.closed && /pli-launcher/.test(e.f), { r, y0, y1, e });
    // dans le plan (mouvement réduit pour aller vite) : flèche bas = objet suivant, la visite ne bouge pas
    await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await p.evaluate(() => pliMusee.present({ type: 'plan-musee', title: 'Plan du musée' }));
    await p.waitForFunction(() => document.activeElement && document.activeElement.classList.contains('pli-musee-obj'), { timeout: 4000, polling: 50 });
    const a0 = await p.evaluate(() => document.activeElement.getAttribute('aria-label'));
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await wait(600);
    const a1 = await p.evaluate(() => ({ l: document.activeElement.getAttribute('aria-label'), y: scrollY }));
    await p.keyboard.press('Enter');
    const went = await p.waitForFunction(() => { const c = PliMusee.etat.cartel; return c && c.r === 1 && c.i === 2; }, { timeout: 6000, polling: 100 }).then(() => true, () => false);
    check('clavier dans le plan : flèches = objet suivant (le musée reste immobile), Entrée y mène', a0 !== a1.l && a1.y === y0 && went, { a0, a1, went });
    await p.ctx.close();
  },

  async placesSansTexte(b) {
    const out = [];
    for (const [w, h, mobile] of [[390, 844, true], [1366, 768, false]]) {
      const p = await openPage(b, { w, h, mobile });
      await p.addScriptTag({ content: INK });
      await p.evaluate(() => pliMusee.setFrequency('silent'));   // au repos : les sauts de palier ne le font pas parler (en parlant, il se tient près de sa bulle)
      for (const k of [0, 2, 7, 12, 16, 20, 22]) {
        await goStop(p, k); await wait(1200); await settle(p, 6200);
        const r = await p.evaluate(() => { const l = document.querySelector('.pli-launcher').getBoundingClientRect(); return { ink: document.querySelector('.pli-bubble').hidden ? window.__ink(l) : 'bulle ouverte', place: pliMusee.stats().place }; });
        out.push(`${w}:${k}:${r.ink}:${r.place ? r.place.mode || 'sol' : 'chez lui'}`);
      }
      await p.ctx.close();
    }
    check('au repos, Pli ne cache aucun texte du musée (téléphone et ordinateur, 7 paliers chacun)', out.every((s) => s.split(':')[2] === '0'), out);
  },

  // veille_chevauchement : en veille, les deux yeux au bord bas ne touchent ni la mini-frise .prog ni le cartel affiché, à chaque palier
  async veilleChevauchement(b) {
    const fs = require('fs');
    const dir = path.join(__dirname, '..', 'preuves'); fs.mkdirSync(dir, { recursive: true });
    const out = [], ink = [];
    for (const [w, h, mobile, shot] of [[1440, 900, false, 'veille-desktop.png'], [390, 844, true, 'veille-mobile.png']]) {
      const p = await openPage(b, { w, h, mobile });
      await p.addScriptTag({ content: INK });
      await p.evaluate(() => pliMusee.mute('session'));
      await p.waitForFunction(() => pliMusee.sleepInfo().napping, { timeout: 8000, polling: 100 });
      for (let k = 0; k <= 22; k++) {
        await goStop(p, k); await wait(k >= 1 && k <= 21 ? 500 : 300);
        const r = await p.evaluate(() => {
          const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
          const eyes = [...document.querySelectorAll('.pli-sleep-eye')].map((e) => e.getBoundingClientRect());
          const box = { left: Math.min(...eyes.map((e) => e.left)), right: Math.max(...eyes.map((e) => e.right)), top: Math.min(...eyes.map((e) => e.top)), bottom: Math.max(...eyes.map((e) => e.bottom)) };
          const prog = document.querySelector('.prog'), pr = prog ? prog.getBoundingClientRect() : null;
          const c = PliMusee.etat.cartel, el = c ? document.querySelectorAll('#salle-' + c.r + ' .cartels > .cartel')[c.i] : null;
          return { prog: pr ? Math.round(inter(box, pr)) : 0, cartel: el ? Math.round(inter(box, el.getBoundingClientRect())) : 0, ink: window.__ink(box), shown: getComputedStyle(document.querySelector('.pli-sleep-eyes')).display !== 'none', state: pliMusee.state };
        });
        out.push(`${w}:${k}:${r.prog}:${r.cartel}:${r.shown && r.state === 'sleep' ? 'veille' : r.state}`);
        ink.push(r.ink);
        if (k === 2) await p.screenshot({ path: path.join(dir, shot) });
      }
      if (p.errors.length) out.push('erreurs:' + p.errors.join('|'));
      await p.ctx.close();
    }
    check('veille_chevauchement : à 1440 × 900 et 390 × 844, à chacun des 23 paliers, les yeux ne touchent ni .prog ni le cartel affiché (captures pli/preuves/veille-*.png)',
      out.every((s) => /^\d+:\d+:0:0:veille$/.test(s)), out.filter((s) => !/^\d+:\d+:0:0:veille$/.test(s)));
    check('veille : les yeux ne cachent aucun texte du musée (23 paliers × 2 tailles)', ink.every((a) => a === 0), 'texte caché (px²) par palier : ' + ink.join(','));
  },

  async telephone(b) {
    const p = await openPage(b, { w: 390, h: 844, mobile: true });
    await goStop(p, 7); await wait(800);
    await p.evaluate(() => pliMusee.present({ type: 'plan-musee', title: 'Plan du musée' }));
    await p.waitForFunction(() => { const b = document.querySelector('.pli-bubble'); return b.dataset.phase === 'screen' && !b.classList.contains('pli-assembling'); }, { timeout: 12000, polling: 100 });
    const r = await p.evaluate(() => { const b = document.querySelector('.pli-bubble'), br = b.querySelector('.pli-sheet').getBoundingClientRect(), x = b.querySelector('.pli-x').getBoundingClientRect();
      return { free: b.getAttribute('data-free'), inView: br.left >= 0 && br.right <= innerWidth && br.top >= 0 && br.bottom <= innerHeight, cross: Math.round(Math.min(x.width, x.height)), peek: document.querySelector('.pli-root').hasAttribute('data-peek') }; });
    await p.keyboard.press('Escape');
    const closed = await p.waitForFunction(() => document.querySelector('.pli-bubble').hidden, { timeout: 12000, polling: 100 }).then(() => true, () => false);
    check('téléphone : le plan s’ouvre en fenêtre dans l’écran, croix ≥ 40 px, Pli sorti du bord ; Échap ferme', r.inView && r.cross >= 40 && !r.peek && closed, { ...r, closed });
    await p.ctx.close();
  }
};

(async () => {
  const t0 = Date.now();
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ARGS });
  // WebGL réel (rendu logiciel) : le musée complet avec Pli, sans erreur
  const gl = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: [...ARGS, '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  const names = Object.keys(groups).filter((n) => !process.env.ONLY || process.env.ONLY.split(',').includes(n));   // ONLY=veilleChevauchement,preferences
  const pool = names.slice(), running = [];
  const runOne = async (n) => { try { await groups[n](browser); } catch (e) { check(`${n} : ${e.message.split('\n')[0]}`, false); } };
  const glRun = (async () => {
    const p = await openPage(gl);
    const r = await p.evaluate(() => ({ gl: document.documentElement.classList.contains('gl'), pli: !!document.querySelector('.pli-root'), ctx: pliMusee.context.context }));
    await goStop(p, 3);
    check('WebGL actif : le musée complet et Pli ensemble, aucune erreur JavaScript', r.gl && r.pli && r.ctx === 'entree' && !p.errors.length, { ...r, errors: p.errors });
    await p.ctx.close();
  })().catch((e) => check('WebGL : ' + e.message.split('\n')[0], false));
  const LIMIT = +process.env.PARALLEL || 3;
  await new Promise((done) => {
    const next = () => {
      if (!pool.length && !running.length) return done();
      while (running.length < LIMIT && pool.length) {
        const n = pool.shift(), pr = runOne(n).then(() => { running.splice(running.indexOf(pr), 1); next(); });
        running.push(pr);
      }
    };
    next();
  });
  await glRun;
  await browser.close(); await gl.close();
  let fail = 0;
  for (const r of results) { console.log((r.ok ? '✓ ' : '✗ ') + r.name + (r.ok ? '' : '\n    ' + JSON.stringify(r.info))); if (!r.ok) fail++; }
  console.log(`\n${results.length - fail}/${results.length} vérifications, ${Math.round((Date.now() - t0) / 1000)} s`);
  process.exit(fail ? 1 : 0);
})();
