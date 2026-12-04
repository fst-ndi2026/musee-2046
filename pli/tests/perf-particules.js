// Fluidité de la transformation de Pli DANS LE MUSÉE (plan du musée : Pli → cailloux → panneau → Pli), à sa vraie durée,
// pendant que la scène WebGL du musée tourne. Mesure seulement : le musée n'est pas modifié.
// Prérequis : python pli/serve.py (port 8766). Usage : node pli/tests/perf-particules.js [--json fichier] [--no-check]
// HEADFUL=1 : vraie fenêtre Chrome (carte graphique réelle ; sans tête, WebGL passe en rendu logiciel et ne veut rien dire).
// PERF_QUERY=skip=halo,fade : couper une étape du dessin pour la mesurer. PERF_ONLY="DPR 1" : une seule configuration.
const path = require('path');
const fs = require('fs');
const puppeteer = (() => {
  const tries = [process.env.PUPPETEER_DIR, 'puppeteer', path.join(__dirname, '../../../NuitInfo-Starter/mascotte-pli/node_modules/puppeteer')].filter(Boolean);
  for (const t of tries) { try { return require(t); } catch (e) { /* suivant */ } }
  throw new Error('puppeteer introuvable (PUPPETEER_DIR)');
})();
const BASE = process.env.MUSEE_URL || 'http://127.0.0.1:8766/';
const URL = BASE + '?debug=fps' + (process.env.PERF_QUERY ? '&' + process.env.PERF_QUERY : '');
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const args = process.argv.slice(2);
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
const CONFIGS = [
  { name: 'DPR 1', dpr: 1, cpu: 1 },
  { name: 'DPR 2', dpr: 2, cpu: 1 },
  { name: 'CPU × 4', dpr: 1, cpu: 4 },
].filter((c) => !process.env.PERF_ONLY || process.env.PERF_ONLY.split(',').includes(c.name));

async function open(browser, dpr) {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('__init')) { localStorage.setItem('pli-musee', JSON.stringify({ introduced: true })); sessionStorage.setItem('__init', '1'); } });
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: dpr });
  await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => window.__musee && window.pliMusee, { timeout: 30000 });
  await page.evaluate(() => document.querySelector('.kbd [data-go="1"]').click());   // salle 1 : la scène du musée est en mouvement
  await new Promise((r) => setTimeout(r, 2500));
  return { ctx, page, errors };
}
function stat(f) {
  if (!f.length) return { frames: 0, fps: 0, p50: 0, p95: 0, over33: 0, max: 0 };
  const s = f.slice().sort((a, b) => a - b), avg = f.reduce((a, b) => a + b, 0) / f.length;
  return { frames: f.length, fps: Math.round(10000 / avg) / 10, p50: +s[Math.floor(s.length * 0.5)].toFixed(1), p95: +s[Math.min(s.length - 1, Math.floor(s.length * 0.95))].toFixed(1), over33: f.filter((x) => x > 33).length, max: Math.round(s[s.length - 1]) };
}
// le musée seul, sans transformation : le plancher de la machine (le WebGL du musée tourne à chaque image)
async function idle(browser, cfg) {
  const { ctx, page } = await open(browser, cfg.dpr);
  const f = await page.evaluate(() => new Promise((res) => { const f = []; let last = 0; const t0 = performance.now(); const k = (t) => { if (last) f.push(t - last); last = t; if (t - t0 < 3000) requestAnimationFrame(k); else res(f); }; requestAnimationFrame(k); }));
  await ctx.close();
  return stat(f);
}
async function measure(browser, cfg) {
  const { ctx, page, errors } = await open(browser, cfg.dpr);
  const cdp = await page.createCDPSession();
  if (cfg.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cfg.cpu });
  const res = await page.evaluate(async () => {
    const W = (ms) => new Promise((r) => setTimeout(r, ms));
    const root = document.querySelector('.pli-root');
    const until = (f, max) => new Promise((res) => { const t0 = performance.now(); const k = () => (f() || performance.now() - t0 > max) ? res() : setTimeout(k, 30); k(); });
    const all = { in: [], out: [] }; let last = 0, on = true;
    const tick = (t) => { const d = root.getAttribute('data-shatter'); if (d && last) all[d].push(t - last); last = t; if (on) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    window.__pliPerf = { runs: [] };
    pliMusee.present({ type: 'plan-musee', title: 'Plan du musée' });
    await until(() => root.getAttribute('data-shatter') === 'in', 4000);
    const tIn = performance.now();
    await until(() => !root.hasAttribute('data-shatter'), 30000);
    const durIn = performance.now() - tIn;
    await W(800);
    pliMusee.dismiss();
    await until(() => root.getAttribute('data-shatter') === 'out', 3000);
    const tOut = performance.now();
    await until(() => !root.hasAttribute('data-shatter'), 30000);
    const durOut = performance.now() - tOut;
    await W(300); on = false;
    const rest = { canvas: document.querySelectorAll('.pli-morph').length, digital: root.hasAttribute('data-digital'), hidden: document.querySelector('.pli-bubble').hidden };
    return { runs: window.__pliPerf.runs.map((r) => ({ dir: r.dir, ...r.summary })), all, durIn: Math.round(durIn), durOut: Math.round(durOut), rest };
  });
  if (cfg.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await ctx.close();
  return { cfg, ...res, errors };
}
// la ligne de temps rejouée image par image (60 images/s) : part des pixels du canevas qui change entre deux images
async function continuity(browser) {
  const { ctx, page } = await open(browser, 1);
  const res = await page.evaluate(async () => {
    const root = document.querySelector('.pli-root');
    const until = (f, max) => new Promise((res) => { const t0 = performance.now(); const k = () => (f() || performance.now() - t0 > max) ? res() : setTimeout(k, 20); k(); });
    pliMusee.present({ type: 'plan-musee', title: 'Plan du musée' });
    await until(() => root.getAttribute('data-shatter') === 'in', 4000);
    const aller = window.__pliPerf.scrub(0, 1);
    await until(() => !root.hasAttribute('data-shatter'), 30000);
    await new Promise((r) => setTimeout(r, 600));
    pliMusee.dismiss();
    await until(() => root.getAttribute('data-shatter') === 'out', 3000);
    const retour = window.__pliPerf.scrub(1, 0);
    await until(() => !root.hasAttribute('data-shatter'), 30000);
    return { aller, retour };
  });
  await ctx.close();
  return res;
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: process.env.HEADFUL ? false : 'new', args: ['--no-sandbox'] });
  const floors = {}, out = [];
  const cont = args.includes('--no-continuity') ? null : await continuity(browser);
  for (const cfg of CONFIGS) { if (cfg.cpu === 1) floors[cfg.name] = await idle(browser, cfg); out.push(await measure(browser, cfg)); }
  await browser.close();
  let failed = 0;
  const check = (ok, label) => { if (!ok) failed++; console.log((ok ? '✓ ' : '✗ ') + label); };
  const doCheck = !args.includes('--no-check');
  for (const r of out) {
    const both = stat(r.all.in.concat(r.all.out)), fl = floors[r.cfg.name];
    console.log(`\n== Musée, ${r.cfg.name} (1280 × 720${process.env.HEADFUL ? ', fenêtre réelle' : ', sans tête'}) : aller ${r.durIn} ms, retour ${r.durOut} ms`);
    if (fl) console.log(`  musée seul, sans transformation (plancher) : ${fl.fps} i/s, p95 ${fl.p95} ms, > 33 ms : ${fl.over33} en 3 s`);
    console.log(`  aller-retour : ${both.fps} i/s, p95 ${both.p95} ms, > 33 ms : ${both.over33}, max ${both.max} ms`);
    for (const d of ['in', 'out']) {
      const s = stat(r.all[d]), pr = r.runs.find((x) => x.dir === d) || {};
      console.log(`  ${d === 'in' ? 'aller ' : 'retour'} : ${s.fps} i/s, p50 ${s.p50} ms, p95 ${s.p95} ms, > 33 ms : ${s.over33}, max ${s.max} ms, longues tâches ${pr.longtasks}, cailloux ${pr.pebbles}, réduction ${pr.cut}, préparation ${pr.setupMs} ms`);
      if (pr.parts) console.log(`           dessin JS ${pr.drawMs} ms/image : ` + Object.entries(pr.parts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
    }
    if (doCheck) {
      if (r.cfg.cpu === 1) {
        check(both.fps >= 58, `${r.cfg.name} : FPS moyen ≥ 58 (${both.fps} ; musée seul ${fl && fl.fps})`);
        check(both.p95 <= 20, `${r.cfg.name} : p95 de la durée d'image ≤ 20 ms (${both.p95})`);
        check(both.over33 <= 2, `${r.cfg.name} : au plus 2 images > 33 ms sur l'aller-retour (${both.over33})`);
      } else {
        check(both.fps >= 45, `${r.cfg.name} : FPS moyen ≥ 45 (${both.fps})`);
        check(both.max <= 100, `${r.cfg.name} : aucune image > 100 ms (${both.max})`);
      }
      check(!r.rest.canvas && r.rest.hidden && !r.rest.digital && !r.errors.length, `${r.cfg.name} : repos à la fin (canevas retiré, Pli papier), aucune erreur ${JSON.stringify({ ...r.rest, errors: r.errors })}`);
    }
  }
  if (cont) {
    console.log(`\n== Continuité (60 images/s rejouées) : aller ${JSON.stringify(cont.aller)}, retour ${JSON.stringify(cont.retour)}`);
    if (doCheck) {
      check(cont.aller.frames > 100 && cont.aller.worst <= 0.25, `aucune coupe à l'aller : au plus ${Math.round(cont.aller.worst * 100)} % des pixels changent d'une image à l'autre (≤ 25 %)`);
      check(cont.retour.frames > 60 && cont.retour.worst <= 0.25, `aucune coupe au retour : au plus ${Math.round(cont.retour.worst * 100)} % (≤ 25 %)`);
    }
  }
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ floors, cont, runs: out.map((r) => ({ cfg: r.cfg, durIn: r.durIn, durOut: r.durOut, in: stat(r.all.in), out: stat(r.all.out), pli: r.runs })) }, null, 2));
  if (doCheck) console.log(failed ? `\n${failed} critère(s) non tenu(s)` : '\nTous les critères sont tenus');
  process.exit(failed ? 1 : 0);
})();
