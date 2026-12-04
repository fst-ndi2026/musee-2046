"""Captures d'écran et vérifications du musée v3 (Playwright, Chromium).

Usage : lancer un serveur dans le dossier du projet, puis
    python tools/serve.py
    python tools/captures.py [--url http://127.0.0.1:8765/] [--chrome C:/chemin/chrome.exe] [--skip-shots]
Les images vont dans captures/v3/. Le script s'arrête en erreur si la console contient une erreur
ou si une vérification échoue.

Vérifications :
- molette seule : de l'entrée à la sortie avec `mouse.wheel` uniquement, chaque cartel des cinq salles
  doit avoir été affiché (sa salle et lui à opacité ≥ 0,95) et la sortie atteinte ;
- arrêt sur chaque objet : défilement « à vitesse normale » (rafales de 3 crans, puis une pause) ; après chaque
  pause, la page doit être posée sur un palier (ou au milieu d'un long passage, jamais entre deux objets) et
  chacun des 21 objets doit avoir été un arrêt ;
- défilement rapide : 25 crans d'affilée traversent plusieurs objets sans être retenus ;
- retour en arrière : remonter de 2 crans depuis un mouvement ramène sur l'objet précédent ;
- clavier : flèche bas / espace avancent d'un palier, flèche haut recule ; aria-live annonce chaque cartel ;
- commandes cachées : visibles seulement quand elles ont le focus ;
- contraste mesuré (pixels réels sous le texte) de chaque texte de cartel, sur chaque médium, desktop et mobile ;
- aucun cartel ne masque l'objet actif de la mécanique (salles 1 à 4), desktop et mobile.
"""
import argparse, base64, os, pathlib, re, sys
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'captures' / 'v3'
GL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
DESKTOP = dict(viewport={'width': 1280, 'height': 800})
MOBILE = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
FRAME = 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))'
SETTLED = 'Math.abs(__musee.dispY - scrollY) < 1 && !__musee.gliding'
OBJ = ['salle1-journal-pluton', 'salle1-journal-iphone', 'salle1-journal-bitcoin', 'salle1-journal-higgs',
       'salle2-tv-ondes', 'salle2-tv-accord-de-paris', 'salle2-tv-fusee', 'salle2-tv-trou-noir',
       'salle3-navigateur-arn', 'salle3-navigateur-alphafold', 'salle3-navigateur-webb', 'salle3-navigateur-fusion',
       'salle3-notification-vous-etes-ici',
       'salle4-ra-langues', 'salle4-ra-beton', 'salle4-ra-grippe', 'salle4-ra-mine-urbaine',
       'salle5-memoire-2038', 'salle5-memoire-2041', 'salle5-memoire-2043', 'salle5-memoire-2046']

# contrast: sample the real pixels under every line of text, with the text made transparent
CONTRAST_JS = r'''
async ({ png, rect }) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const px = x.getImageData(0, 0, c.width, c.height).data, k = img.width / rect.width;
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const out = [];
  for (const el of document.querySelectorAll('[data-measure]')) {
    const cs = getComputedStyle(el), m = el.dataset.color.match(/[\d.]+/g).map(Number);   // colour read before the text was hidden
    const Lt = L(m[0], m[1], m[2]);
    const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
    const large = size >= 24 || (size >= 18.66 && bold);
    // only the text itself (not icons inside the element), clipped to the visible box of the element and of its cartel
    const box = el.getBoundingClientRect(), card = el.closest('.cartel').getBoundingClientRect();
    const X0 = Math.max(box.left, card.left), X1 = Math.min(box.right, card.right), Y0 = Math.max(box.top, card.top), Y1 = Math.min(box.bottom, card.bottom);
    const vals = [], tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rects = [];
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!n.textContent.trim()) continue;
      const range = document.createRange(); range.selectNodeContents(n); rects.push(...range.getClientRects());
    }
    for (const r of rects) {
      for (let yy = Math.max(r.top, Y0); yy < Math.min(r.bottom, Y1); yy += 2) for (let xx = Math.max(r.left, X0); xx < Math.min(r.right, X1); xx += 2) {
        const sx = Math.round((xx - rect.x) * k), sy = Math.round((yy - rect.y) * k);
        if (sx < 0 || sy < 0 || sx >= c.width || sy >= c.height) continue;
        const i = (sy * c.width + sx) * 4, Lb = L(px[i], px[i + 1], px[i + 2]);
        vals.push((Math.max(Lt, Lb) + 0.05) / (Math.min(Lt, Lb) + 0.05));
      }
    }
    if (!vals.length) continue;
    vals.sort((a, b) => a - b);
    out.push({ what: el.dataset.measure, ratio: +vals[Math.floor(vals.length * 0.03)].toFixed(2), need: large ? 3 : 4.5 });
  }
  return out;
}
'''
MARK_JS = r'''
(sel) => {
  document.querySelectorAll('[data-measure]').forEach((e) => e.removeAttribute('data-measure'));
  const c = document.querySelector(sel);
  const scope = c.querySelector('.ghost') || c;
  const names = { '.tag': 'étiquette', '.c-date': 'date', 'h3': 'titre', '.c-txt': 'texte', '.why': 'au musée parce que', 'figcaption': 'crédit',
                  '.m-head b': 'nom du journal', '.m-x': 'mention', '.m-url': 'adresse', '.m-clock': 'horloge', '.m-bug b': 'logo chaîne', '.m-app': 'application' };
  for (const [s, n] of Object.entries(names)) scope.querySelectorAll(s).forEach((e) => { if (e.offsetParent !== null && getComputedStyle(e).display !== 'none') { e.dataset.measure = n; e.dataset.color = getComputedStyle(e).color; } });
  document.documentElement.classList.add('measure-bg');
  const r = c.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
}
'''
HIDE_CSS = '''html.measure-bg [data-measure], html.measure-bg [data-measure] * { color: transparent !important; text-shadow: none !important; -webkit-text-fill-color: transparent !important; }
html.measure-bg [data-measure]::before, html.measure-bg [data-measure]::after { color: transparent !important; }'''
# the active part of the mechanic, which a cartel must never cover
ACTIVE_JS = r'''
(r) => {
  const sel = { 1: '.r1 .w-item.front', 2: '.r2 .r-item', 3: '.r3 .g-item.center', 4: '.r4 .t-node.active' }[r];
  let el = [...document.querySelectorAll(sel)];
  if (r === 2) el = el.filter((e) => +getComputedStyle(e).getPropertyValue('--lit') > 0.9);
  const card = [...document.querySelectorAll(`.r${r} .cartels > .cartel`)].find((c) => +getComputedStyle(c).opacity > 0.95);
  if (!el.length || !card) return null;
  const a = el[0].getBoundingClientRect(), b = card.getBoundingClientRect();
  const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)), h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return Math.round(w * h / (a.width * a.height) * 100);
}
'''


# ---------------- veille de Pili (« deux yeux au bord bas ») ----------------
# Lancée seulement avec --only veille : le musée seul (tools/serve.py) n'a pas Pli ; le musée avec Pli est servi par pli/serve.py (port 8766).
VEILLE_INIT = r'''
(store) => {
  if (!sessionStorage.getItem('__veille')) { localStorage.setItem('pli-musee', JSON.stringify(store)); sessionStorage.setItem('__veille', '1'); }
  window.__nap = []; window.__phase = []; window.__blinkOn = [];
  // les déclencheurs (phase data-nap, classe pli-blink), relevés avec les animations qu'ils créent : indépendant de la cadence d'images
  // (avec le WebGL logiciel, une image peut durer une seconde, et un saut de 0,5 s peut ne jamais être peint)
  const anims = (el) => el.getAnimations().filter((a) => a.animationName).map((a) => { const t = a.effect.getTiming(); return [a.animationName, t.duration, t.delay, t.iterations]; });
  const hook = setInterval(() => {
    const root = document.querySelector('.pli-root'), eyes = root && root.querySelector('.pli-sleep-eyes');
    if (!eyes) return;
    clearInterval(hook);
    new MutationObserver(() => { const ph = root.getAttribute('data-nap'); if (!ph) return;
      window.__phase.push({ ph, t: performance.now(), eyes: [...root.querySelectorAll('.pli-sleep-eye')].map(anims) }); }).observe(root, { attributes: true, attributeFilter: ['data-nap'] });
    new MutationObserver(() => { if (eyes.classList.contains('pli-blink')) window.__blinkOn.push({ t: performance.now(), pupil: anims(eyes.querySelector('i')) }); }).observe(eyes, { attributes: true, attributeFilter: ['class'] });
  }, 20);
  addEventListener('animationstart', (e) => {
    if (!/^pli-(hop|nap|blink)/.test(e.animationName)) return;
    window.__nap.push({ n: e.animationName, t: performance.now(), eye: [...document.querySelectorAll('.pli-sleep-eye')].indexOf(e.target), pupil: e.target.tagName === 'I' });
  }, true);
}
'''
VEILLE_GEO = r'''
() => {
  const eyes = [...document.querySelectorAll('.pli-sleep-eye')], box = document.querySelector('.pli-sleep-eyes'), la = document.querySelector('.pli-launcher'), l = la.getBoundingClientRect();
  const r = eyes.map((e) => e.getBoundingClientRect());
  return { n: eyes.length, shown: getComputedStyle(box).display !== 'none', svg: getComputedStyle(document.querySelector('.pli-launcher .pli-svg')).opacity,
    state: document.querySelector('.pli-root').dataset.state, bottom: r.map((x) => +x.bottom.toFixed(1)), vis: r.map((x) => +((innerHeight - x.top) / x.height).toFixed(2)),
    left: Math.round(Math.min(...r.map((x) => x.left))), right: Math.round(Math.max(...r.map((x) => x.right))), H: innerHeight, W: innerWidth,
    hit: [Math.round(l.width), Math.round(l.height)], label: la.getAttribute('aria-label') || '', title: la.title || '', info: pliMusee.sleepInfo() };
}
'''
VEILLE_LOOPS = r'''
async () => {
  const W = (ms) => new Promise((r) => setTimeout(r, ms)), bad = [], root = document.querySelector('.pli-root');
  const scan = (tag) => {
    document.querySelectorAll('.pli-root, .pli-root *').forEach((el) => { if (getComputedStyle(el).animationIterationCount.split(',').some((x) => x.trim() === 'infinite')) bad.push(tag + ':' + (el.getAttribute('class') || el.tagName)); });
    document.getAnimations().forEach((a) => { const t = a.effect && a.effect.target; if (t && t.closest && t.closest('.pli-root') && a.effect.getTiming().iterations === Infinity) bad.push(tag + ':waapi'); });
  };
  const was = root.getAttribute('data-nap');
  for (const ph of ['in', 'rest', 'hop', 'out']) { root.setAttribute('data-nap', ph); await W(60); scan(ph); }
  root.setAttribute('data-nap', was || 'rest');
  return bad;
}
'''
VEILLE_OVERLAP = r'''
() => {
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const eyes = [...document.querySelectorAll('.pli-sleep-eye')].map((e) => e.getBoundingClientRect());
  const box = { left: Math.min(...eyes.map((e) => e.left)), right: Math.max(...eyes.map((e) => e.right)), top: Math.min(...eyes.map((e) => e.top)), bottom: Math.max(...eyes.map((e) => e.bottom)) };
  const prog = document.querySelector('.prog');
  // tout cartel visible (opacité > 0,05), pas seulement l'actif
  const cards = [...document.querySelectorAll('.cartels > .cartel')].filter((c) => { let op = 1; for (let e = c; e && e !== document.body; e = e.parentElement) op *= +getComputedStyle(e).opacity; return op > 0.05 && c.getBoundingClientRect().width > 0; });
  // texte réellement dessiné sous les yeux (Pli exclu, texte presque transparent exclu)
  let ink = 0; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t; (t = tw.nextNode());) {
    const el = t.parentElement; if (!t.nodeValue.trim() || !el || el.closest('.pli-root, script, style')) continue;
    const er = el.getBoundingClientRect(); if (er.width < 2 || er.height < 2) continue;   // texte réservé aux lecteurs d'écran (sr-only)
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    let op = 1; for (let e = el; e && e !== document.body; e = e.parentElement) op *= +getComputedStyle(e).opacity; if (op < 0.3) continue;
    const rg = document.createRange(); rg.selectNodeContents(t); for (const r of rg.getClientRects()) ink += inter(box, r);
  }
  return { prog: prog ? Math.round(inter(box, prog.getBoundingClientRect())) : 0, cartel: Math.round(cards.reduce((s, c) => s + inter(box, c.getBoundingClientRect()), 0)),
    ink: Math.round(ink), shown: getComputedStyle(document.querySelector('.pli-sleep-eyes')).display !== 'none', state: document.querySelector('.pli-root').dataset.state };
}
'''


def veille(browser, url, check, errors, out_dir, settle):
    base = url.split('?')[0]

    def open_(name, query='', store=None, **ctx):
        c = browser.new_context(**(ctx or DESKTOP))
        c.add_init_script(f'({VEILLE_INIT})({__import__("json").dumps(store or {"introduced": True})})')
        p = c.new_page()
        p.on('console', lambda m: m.type == 'error' and errors.append(f'[{name}] console : {m.text}'))
        p.on('pageerror', lambda e: errors.append(f'[{name}] pageerror : {e}'))
        p.goto(base + '?pli_test=veille' + query)
        p.wait_for_function('window.__musee && __musee.total > 0', timeout=30000)
        ok = p.evaluate('!!(window.pliMusee && pliMusee.sleepInfo)')
        if not ok:
            check(f'{name} : Pli est chargé', False, 'Pli absent : lancer python pli/serve.py et passer --url http://127.0.0.1:8766/')
            c.close()
            return None, None
        p.wait_for_timeout(800)
        return c, p

    def asleep(p, settle=1900):
        p.evaluate("pliMusee.mute('session')")
        p.wait_for_function('pliMusee.sleepInfo().napping', timeout=8000)
        p.wait_for_timeout(settle)

    # veille_yeux (1, 2), veille_saut_entree (4), veille_pas_de_boucle (3), veille_silence (8)
    c, p = open_('veille-yeux', viewport={'width': 1440, 'height': 900})
    if p:
        asleep(p)
        g = p.evaluate(VEILLE_GEO)
        check('veille_yeux : « Chut » → data-state="sleep", deux yeux visibles, dessin du pli masqué',
              g['state'] == 'sleep' and g['n'] == 2 and g['shown'] and g['svg'] == '0' and g['info']['napping'], str(g))
        check('veille_yeux : collés au bord bas (bas > innerHeight), 60 à 80 % visibles, coin bas-droite en français',
              all(b > g['H'] for b in g['bottom']) and all(0.6 <= v <= 0.8 for v in g['vis']) and g['right'] > g['W'] - 30 and g['left'] > g['W'] - 80, str(g))
        e = p.evaluate('''() => { const ins = __phase.filter((x) => x.ph === 'in');
          return { entrees: ins.length, eyes: ins.length ? ins[0].eyes : null, painted: __nap.filter((a) => a.n === 'pli-hop').map((a) => a.eye), suite: __phase.map((x) => x.ph) }; }''')
        hop = lambda a: [x for x in a if x[0] == 'pli-hop']
        check('veille_saut_entree : à l’endormissement, exactement un pli-hop par œil (900 ms, 1 itération), le second œil 80 ms après le premier',
              e['entrees'] == 1 and len(e['eyes']) == 2 and all(len(hop(a)) == 1 and hop(a)[0][1] == 900 and hop(a)[0][3] == 1 for a in e['eyes'])
              and hop(e['eyes'][1])[0][2] - hop(e['eyes'][0])[0][2] == 80 and len(e['painted']) <= 2, str(e))
        loops = p.evaluate(VEILLE_LOOPS)
        check('veille_pas_de_boucle : aucune animation infinie (entrée, repos, saut, réveil)', not loops, str(loops))
        s = p.evaluate('''async () => {
          const W = (ms) => new Promise((r) => setTimeout(r, ms));
          const f = document.querySelector('.kbd button'); f.focus({ preventScroll: true });
          const muts = []; const mo = new MutationObserver((m) => muts.push(...m.map((x) => (x.target.id || x.target.className || x.target.nodeName))));
          document.querySelectorAll('[aria-live]').forEach((el) => mo.observe(el, { childList: true, characterData: true, subtree: true }));
          pliMusee.addRules([{ id: 'veille-test', on: 'test:veille', level: 'blocker', text: 'Erreur de test' }]);
          pliMusee.emit('test:veille', {});
          await W(3000);
          mo.disconnect();
          return { muts, bubble: !document.querySelector('.pli-bubble').hidden, focus: document.activeElement === f, state: document.querySelector('.pli-root').dataset.state, hops: pliMusee.sleepInfo().hops };
        }''')
        check('veille_silence : aucune bulle, aucune écriture aria-live, focus inchangé (même avec une erreur, pendant les petits sauts)',
              not s['muts'] and not s['bubble'] and s['focus'] and s['state'] == 'sleep', str(s))
        c.close()

    # veille_sauts_budget (5)
    c, p = open_('veille-sauts')
    if p:
        asleep(p, 300)
        b = p.evaluate('''async () => {
          const W = (ms) => new Promise((r) => setTimeout(r, ms));
          const t0 = performance.now();
          while (performance.now() - t0 < 4500) { dispatchEvent(new Event('scroll')); await W(150); }   // le visiteur défile pendant 4,5 s
          const tStop = performance.now();
          for (let i = 0; i < 150 && pliMusee.sleepInfo().hops < 4; i++) await W(100);
          await W(2500);   // budget épuisé : plus aucun saut
          const small = __phase.filter((x) => x.ph === 'hop');
          const okCss = small.every((x) => x.eyes.every((a) => a.some((n) => n[0] === 'pli-hop-small' && n[1] === 500 && n[3] === 1)));
          const bl = __blinkOn, okBlink = bl.every((x) => x.pupil.some((n) => n[0] === 'pli-blink' && n[3] === 1));
          return { hops: pliMusee.sleepInfo().hops, small: small.length, early: small.filter((x) => x.t < tStop + 2950).length, okCss,
            firstAfter: small.length ? Math.round(small[0].t - tStop) : null, stored: JSON.parse(sessionStorage.getItem('pli-musee') || '{}').napHops, timers: pliMusee.sleepInfo().timers,
            blinks: bl.length, okBlink };
        }''')
        check('veille_sauts_budget : 4 petits sauts au plus par session (compteur en sessionStorage), aucun pendant le défilement ni dans les 3 s après',
              b['hops'] == 4 and b['small'] == 4 and b['early'] == 0 and b['stored'] == 4 and b['okCss'], str(b))
        check('veille_sauts_budget : budget épuisé → plus de minuterie de saut (seul le clignement reste)', b['timers'] == 1, str(b))
        check('veille : les pupilles clignent de temps en temps (pli-blink, 1 fois ; intervalle accéléré)', b['blinks'] >= 4 and b['okBlink'], str(b))
        # rechargement dans la même session : le budget est gardé, Pli dort sans sauter
        p.reload(); p.wait_for_function('window.pliMusee && pliMusee.sleepInfo().napping', timeout=30000); p.wait_for_timeout(2500)
        r = p.evaluate("({ info: pliMusee.sleepInfo(), hops: __phase.filter((x) => x.ph === 'in' || x.ph === 'hop').length })")
        check('veille : après rechargement en veille, les yeux sont là sans saut, budget de session gardé', r['info']['napping'] and r['hops'] == 0 and r['info']['hops'] == 4, str(r))
        c.close()

    # veille_reveil (7, 10)
    c, p = open_('veille-reveil')
    if p:
        asleep(p)
        g = p.evaluate(VEILLE_GEO)
        check('veille_reveil : zone cliquable ≥ 44 × 44 px, aria-label « …, en veille », infobulle « en veille. Cliquez pour me réveiller »',
              g['hit'][0] >= 44 and g['hit'][1] >= 44 and 'en veille' in g['label'] and 'Cliquez pour me réveiller' in g['title'], str(g))
        p.click('.pli-launcher'); p.wait_for_timeout(60)
        w = p.evaluate("({ state: document.querySelector('.pli-root').dataset.state, phase: pliMusee.sleepInfo().phase })")
        p.wait_for_timeout(1100)
        g = p.evaluate(VEILLE_GEO)
        check('veille_reveil : clic → idle, les yeux sautent puis disparaissent, le pli revient, plus aucune minuterie de veille',
              w['state'] != 'sleep' and w['phase'] == 'out' and not g['shown'] and g['svg'] == '1' and not g['info']['napping'] and g['info']['timers'] == 0, str({'w': w, 'g': g}))
        p.keyboard.press('Escape'); p.wait_for_timeout(300)
        d = p.evaluate('''async () => { pliMusee.mute('session'); for (let i = 0; i < 80 && !pliMusee.sleepInfo().napping; i++) await new Promise((r) => setTimeout(r, 50));
          await new Promise((r) => setTimeout(r, 400)); const before = pliMusee.sleepInfo(); pliMusee.destroy(); return { before, after: pliMusee.sleepInfo().timers }; }''')
        check('veille_reveil : destroy() pendant la veille → aucune minuterie de veille restante', d['before']['napping'] and d['before']['timers'] > 0 and d['after'] == 0, str(d))
        c.close()

    # veille_rtl (2)
    for q, name, lab in (('&pli_lang=ar', 'arabe (RTL)', 'في وضع السكون'), ('&pli_pos=start', 'position « start »', 'en veille')):
        c, p = open_('veille-rtl', q)
        if not p:
            continue
        asleep(p)
        g = p.evaluate(VEILLE_GEO)
        check(f'veille_rtl : {name} → deux yeux au coin bas-gauche, collés au bord, aria-label « {lab} »',
              g['n'] == 2 and g['shown'] and g['left'] < 30 and g['right'] < 80 and all(b > g['H'] for b in g['bottom']) and lab in g['label'], str(g))
        c.close()

    # veille_reduit (6) : prefers-reduced-motion, puis réglage « Animations : désactivées » de Pili
    for name, ctx, store in (('prefers-reduced-motion', dict(DESKTOP, reduced_motion='reduce'), None), ('réglage Animations désactivé', DESKTOP, {'introduced': True, 'motion': False})):
        c, p = open_('veille-reduit', store=store, **ctx)
        if not p:
            continue
        asleep(p, 2500)
        before = p.evaluate("getComputedStyle(document.querySelector('.pli-sleep-eyes')).transform")
        p.hover('.pli-launcher'); p.wait_for_timeout(300)
        r = p.evaluate('''() => ({ hops: __nap.filter((a) => /^pli-hop/.test(a.n)).length + __phase.filter((x) => x.ph === 'in' || x.ph === 'hop').length,
          blinks: __nap.filter((a) => a.n === 'pli-blink').length + __blinkOn.length,
          css: document.getAnimations().filter((a) => a.animationName && /^pli-(hop|nap)/.test(a.animationName)).length,
          tf: getComputedStyle(document.querySelector('.pli-sleep-eyes')).transform, shown: getComputedStyle(document.querySelector('.pli-sleep-eyes')).display !== 'none',
          motion: document.querySelector('.pli-root').classList.contains('pli-motion') })''')
        check(f'veille_reduit ({name}) : yeux affichés en fondu, 0 saut, 0 clignement, survol sans mouvement',
              r['shown'] and not r['motion'] and r['hops'] == 0 and r['blinks'] == 0 and r['css'] == 0 and r['tf'] == before, str({'avant': before, **r}))
        c.close()

    # veille_chevauchement (9) : 23 paliers, bureau 1440 × 900 et mobile 390 × 844, captures veille-desktop.png et veille-mobile.png
    for name, ctx, shot in (('bureau 1440 × 900', dict(viewport={'width': 1440, 'height': 900}), 'veille-desktop.png'),
                            ('mobile 390 × 844', dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True), 'veille-mobile.png')):
        c, p = open_('veille-chevauchement', **ctx)
        if not p:
            continue
        asleep(p, 300)
        n = p.evaluate('__musee.stops.length')
        bad, ink, sliding = [], [], []
        for k in range(n):
            p.evaluate(f'scrollTo(0, __musee.stops[{k}]); __musee.applyNow && __musee.applyNow()')
            p.wait_for_timeout(200)
            settle(p)
            p.wait_for_timeout(1200)   # les fondus du musée finissent (une image peut durer ~1 s avec le WebGL logiciel)
            o = p.evaluate(VEILLE_OVERLAP)
            if o['prog'] or o['cartel'] or not o['shown'] or o['state'] != 'sleep':
                bad.append(f'{k}:{o}')
            ink.append(o['ink'])
            if k == 2:
                path = out_dir / shot
                p.screenshot(path=str(path))
        check(f'veille_chevauchement ({name}) : à chacun des {n} paliers, les yeux ne touchent ni .prog ni un cartel visible (capture {shot})', n == 23 and not bad, '; '.join(bad))
        check(f'veille ({name}) : les yeux ne cachent aucun texte du musée', all(a == 0 for a in ink), 'px² par palier : ' + ','.join(map(str, ink)))
        c.close()


def run(url, chrome, skip_shots, only=None):
    want = lambda k: not only or k in only
    OUT.mkdir(parents=True, exist_ok=True)
    errors, report = [], []

    def check(name, ok, detail=''):
        report.append(f"{'OK   ' if ok else 'ÉCHEC'} {name}{(' — ' + detail) if detail else ''}")
        print(report[-1], flush=True)
        if not ok:
            errors.append(f'échec : {name} {detail}')

    with sync_playwright() as pw:
        launch = dict(args=GL_ARGS)
        if chrome:
            launch['executable_path'] = chrome
        browser = pw.chromium.launch(**launch)

        def page_for(name, **ctx):
            c = browser.new_context(**ctx)
            p = c.new_page()
            p.on('console', lambda m: m.type == 'error' and errors.append(f'[{name}] console : {m.text}'))
            p.on('pageerror', lambda e: errors.append(f'[{name}] pageerror : {e}'))
            p.goto(url)
            p.wait_for_function('window.__musee && __musee.total > 0', timeout=30000)
            p.wait_for_timeout(800)
            return c, p

        def go(p, y, extra=250):
            p.evaluate(f'scrollTo(0, {y})')
            p.wait_for_timeout(200)
            p.wait_for_function(SETTLED, timeout=30000)
            p.evaluate(FRAME)
            p.wait_for_timeout(extra)

        def settle(p):
            # wait until the page is still: no glide pending, display caught up, position unchanged for 0.4 s
            for _ in range(8):
                p.wait_for_function(SETTLED, timeout=30000)
                y = p.evaluate('scrollY'); p.wait_for_timeout(400)
                if p.evaluate(f'{SETTLED} && Math.abs(scrollY - {y}) < 1'):
                    return

        def shot(p, prefix, name):
            path = OUT / f'{prefix}-{name}.png'
            p.screenshot(path=str(path))
            report.append(f'capture {path.name}')
            return path

        def timeline(p):
            M = p.evaluate('({U: __musee.U, C: __musee.CRAN, stops: __musee.stops, segs: __musee.segs, total: __musee.total})')
            G = M['segs']
            seg = lambda i, q: G[i]['a'] + (G[i]['b'] - G[i]['a']) * q
            rooms = [g for g in G if g['t'] == 'room']
            objs = [o for g in rooms for o in g['objs']]
            return M, G, seg, objs

        # ---------------- screenshots ----------------
        if not skip_shots:
            for prefix, ctx in (('desktop', DESKTOP), ('mobile', MOBILE)):
                c, p = page_for(prefix, **ctx)
                p.evaluate('__musee.magnet = false')       # keep in-between positions for the shots
                M, G, seg, objs = timeline(p)
                passes = [i for i, g in enumerate(G) if g['t'] == 'pass']
                mid = lambda k, f: objs[k]['a'] + objs[k]['p'] + objs[k]['m'] * f   # during the move after object k
                plan = [('01-entree', 0), ('02-plongee-a-le-texte-s-efface', seg(0, 0.6)), ('03-plongee-b-2006-approche', seg(1, 0.3)),
                        ('04-plongee-c-traversee', seg(1, 0.55)), ('05-plongee-d-arrivee-nuit', seg(1, 0.85))]
                for k, name in enumerate(OBJ):
                    plan.append((f'o{k + 1:02d}-{name}', objs[k]['at']))
                plan += [('m1-salle1-marche-entre-deux-objets', mid(0, 0.5)), ('m2-salle3-collision-adoucie', mid(8, 0.5)),
                         ('m3-salle4-la-branche-pousse', mid(13, 0.55))]
                for n, i in enumerate(passes):
                    plan.append((f'p{n + 1}-passage-{G[i]["from"]}-{G[i]["to"]}', seg(i, 0.45)))
                plan += [('p5-passage-5-sortie', seg(len(G) - 2, 0.5)), ('z-sortie', M['total'])]
                done = {}
                for name, y in plan:
                    go(p, y); done[name] = shot(p, prefix, name)
                # room 5, progressive decay, side by side
                tiles = ['data:image/png;base64,' + base64.b64encode(done[f'o{k:02d}-{OBJ[k - 1]}'].read_bytes()).decode() for k in (18, 19, 20, 21)]
                t = browser.new_page(viewport={'width': 1600, 'height': 500 if prefix == 'desktop' else 870})
                t.set_content('<body style="margin:0;display:flex;gap:8px;background:#222">' + ''.join(f'<img src="{u}" style="width:394px;object-fit:contain">' for u in tiles) + '</body>')
                t.wait_for_timeout(400); t.screenshot(path=str(OUT / f'{prefix}-salle5-degradation-progressive.png')); t.close()
                report.append(f'capture {prefix}-salle5-degradation-progressive.png')
                # hidden keyboard controls, visible on focus
                go(p, objs[5]['at'])
                p.keyboard.press('Tab'); p.keyboard.press('Tab'); p.wait_for_timeout(500)
                shot(p, prefix, 'zz-commandes-clavier-au-focus')
                p.evaluate('document.activeElement.blur()')
                c.close()

            # reduced motion: same steps, no animation
            c, p = page_for('reduit', reduced_motion='reduce', **DESKTOP)
            M, G, seg, objs = timeline(p)
            o = objs[0]
            for name, y in (('01-entree', 0), ('02-plongee', seg(1, 0.6)), ('03-salle1-objet1', o['at']),
                            ('04-salle1-entre-deux-objets-avant-seuil', o['a'] + o['p'] + o['m'] * 0.4),
                            ('05-salle1-entre-deux-objets-apres-seuil', o['a'] + o['p'] + o['m'] * 0.6),
                            ('06-passage-2-3', seg(5, 0.5)), ('07-salle3-vous-etes-ici', objs[12]['at']),
                            ('08-salle4-realite-augmentee', objs[13]['at']), ('09-salle5-2043', objs[19]['at']), ('10-sortie', M['total'])):
                go(p, y, 400); shot(p, 'reduit', name)
            c.close()

        # ---------------- only the wheel, fast, from the entrance to the exit ----------------
        for prefix, ctx in (('desktop', DESKTOP), ('mobile', MOBILE)) if want('molette') else ():
            c, p = page_for(f'molette-{prefix}', **ctx)
            total = p.evaluate('__musee.total')
            p.mouse.move(200, 300)
            seen, steps, stuck = set(), 0, 0
            print(f'  … molette seule {prefix}', flush=True)
            while steps < 3000:
                y0 = p.evaluate('scrollY')
                p.mouse.wheel(0, 200)
                s, y1 = p.evaluate(f'{FRAME}.then(() => [__musee.shown(), scrollY])')
                if s:
                    seen.add(s)
                steps += 1
                stuck = stuck + 1 if y1 <= y0 else 0
                if y1 >= total - 2 or stuck > 15:
                    break
            p.wait_for_timeout(1500)
            expected = {f'{r}-{i}' for r, n in enumerate(p.evaluate('__musee.cards')) for i in range(n) if r}
            missing = sorted(expected - seen)
            check(f'[{prefix}] molette seule : {len(seen)}/{len(expected)} cartels affichés, {steps} crans de 200 px', not missing, 'manquants : ' + ', '.join(missing) if missing else '')
            at_exit = p.evaluate('scrollY') >= total - 2 and p.evaluate("+getComputedStyle(document.querySelector('#sortie')).opacity") > 0.95
            check(f'[{prefix}] molette seule : la sortie est atteinte et affichée', at_exit)
            c.close()

        # ---------------- normal speed: the page settles on every object ----------------
        for prefix, ctx in (('desktop', DESKTOP), ('mobile', MOBILE)) if want('vitesse') else ():
            c, p = page_for(f'vitesse-normale-{prefix}', **ctx)
            M, G, seg, objs = timeline(p)
            total = M['total']
            p.mouse.move(200, 300)
            stops_on, bad, n = set(), [], 0
            while n < 400:
                for _ in range(3):
                    p.mouse.wheel(0, 100); p.wait_for_timeout(60)
                p.wait_for_timeout(250)
                settle(p)
                y, rest, st, shown = p.evaluate('[scrollY, __musee.inRest(scrollY), __musee.stateAt(scrollY), __musee.shown()]')
                n += 1
                if st['t'] == 'room' and not rest:
                    bad.append(f"{round(y)} (salle {st['r']}, pos {st['pos']:.2f})")
                if rest and shown:
                    stops_on.add(shown)
                if n % 20 == 0:
                    print(f'  … {prefix} vitesse normale : rafale {n}, y = {round(y)} / {round(total)}', flush=True)
                if y >= total - 2:
                    break
            check(f'[{prefix}] vitesse normale (rafales de 3 crans) : la page se pose sur chaque objet — {len(stops_on)}/21 objets, {n} rafales', len(stops_on) == 21, '')
            check(f'[{prefix}] vitesse normale : jamais arrêtée entre deux objets', not bad, ', '.join(bad[:6]))
            # fast scroll crosses several objects; going back up returns to the previous object
            go(p, objs[1]['at'], 300)
            y0 = p.evaluate('scrollY')
            for _ in range(25):
                p.mouse.wheel(0, 100); p.wait_for_timeout(16)
            p.wait_for_timeout(400); p.wait_for_function(SETTLED, timeout=20000)
            y1 = p.evaluate('scrollY')
            check(f'[{prefix}] défilement rapide : 25 crans d’affilée traversent plusieurs objets', y1 - y0 >= 2000, f'{round(y1 - y0)} px parcourus')
            k = 9
            go(p, objs[k]['a'] + objs[k]['p'] + objs[k]['m'] * 0.4, 100); settle(p)
            p.evaluate('__musee.magnet = true')
            for _ in range(2):
                p.mouse.wheel(0, -100); p.wait_for_timeout(60)
            p.wait_for_timeout(300); settle(p)
            back = p.evaluate('[__musee.inRest(scrollY), __musee.shown()]')
            check(f'[{prefix}] retour en arrière : remonter depuis un mouvement ramène sur l’objet précédent', back[0] and back[1] == '3-1', str(back))
            c.close()

        # ---------------- contrast and "the cartel never covers the mechanic" ----------------
        for prefix, ctx in (('desktop', DESKTOP), ('mobile', MOBILE)) if want('contraste') else ():
            c, p = page_for(f'contraste-{prefix}', **ctx)
            p.add_style_tag(content=HIDE_CSS)
            M, G, seg, objs = timeline(p)
            worst, fails, covered = {}, [], []
            for k in range(21):
                go(p, objs[k]['at'], 200)
                r = 1 if k < 4 else 2 if k < 8 else 3 if k < 13 else 4 if k < 17 else 5
                i = [0, 4, 8, 13, 17][r - 1]
                if r <= 4:
                    pct = p.evaluate(ACTIVE_JS, r)
                    if pct:
                        covered.append(f'{OBJ[k]} ({pct} %)')
                rect = p.evaluate(MARK_JS, f'.r{r} .cartels > .cartel:nth-child({k - i + 1})')
                p.evaluate(FRAME)
                png = p.screenshot()      # whole viewport: the rectangles below are in viewport coordinates
                vw, vh = ctx['viewport']['width'], ctx['viewport']['height']
                vals = p.evaluate(CONTRAST_JS, {'png': base64.b64encode(png).decode(), 'rect': {'x': 0, 'y': 0, 'width': vw, 'height': vh}})
                p.evaluate("document.documentElement.classList.remove('measure-bg')")
                medium = OBJ[k].split('-')[1]
                faded = k >= 19          # 2043 and 2046: the decay is the point; label, date and fragment line must still pass
                for v in vals:
                    key = f'{medium} · {v["what"]}'
                    worst[key] = min(worst.get(key, 99), v['ratio'])
                    if v['ratio'] < v['need'] and not (faded and v['what'] not in ('étiquette', 'date', 'mention')):
                        fails.append(f'{OBJ[k]} {v["what"]} {v["ratio"]}:1')
            lines = sorted(f'{k} ≥ {v}:1' for k, v in worst.items())
            report.append(f'[{prefix}] contraste mesuré (pire valeur par médium et par texte) :\n      ' + '\n      '.join(lines))
            check(f'[{prefix}] contraste des textes de cartel ≥ 4,5:1 (3:1 en grand) sur chaque médium (2043 et 2046 : dégradation voulue, hors étiquette et date)', not fails, '; '.join(fails[:8]))
            check(f'[{prefix}] aucun cartel ne masque l’objet actif de la mécanique (salles 1 à 4)', not covered, ', '.join(covered))
            c.close()

        # ---------------- keyboard, screen reader, no visible controls ----------------
        c, p = page_for('clavier', **DESKTOP) if want('clavier') else (None, None)
        if p:
            n_stops = len(p.evaluate('__musee.stops'))
            shown, lives = [], set()
            p.focus('body')
            for k in range(n_stops - 1):
                target = p.evaluate('__musee.stops.find(v => v > scrollY + 4)')
                p.keyboard.press('ArrowDown' if k % 2 == 0 else 'Space')
                p.wait_for_function(f'Math.abs(scrollY - {target}) < 3 && !__musee.gliding', timeout=15000)
                p.wait_for_function(SETTLED, timeout=15000)
                p.wait_for_timeout(120); p.evaluate(FRAME)
                shown.append(p.evaluate('__musee.shown()'))
                lives.add(p.evaluate("document.querySelector('#live').textContent"))
            cards = [s for s in shown if s]
            check('clavier : flèche bas / espace passent d’un objet au suivant et montrent chaque cartel', len(set(cards)) == 21 and len(cards) == 21, f'{len(set(cards))} cartels')
            check('clavier : la sortie est atteinte', p.evaluate('scrollY') >= p.evaluate('__musee.total') - 2)
            check('lecteur d’écran : chaque cartel est annoncé (aria-live)', len([t for t in lives if t.startswith('Salle')]) == 21)
            full = p.evaluate("document.querySelector('#live').textContent")
            check('lecteur d’écran : le dernier cartel (2046) est annoncé en entier', 'À vous de le construire' in full, full[:90])
            p.keyboard.press('ArrowUp'); p.wait_for_timeout(400); p.wait_for_function(SETTLED, timeout=15000); p.wait_for_timeout(200); p.evaluate(FRAME)
            check('clavier : flèche haut revient au palier précédent', p.evaluate('__musee.shown()') == '5-3')
            p.keyboard.press('p'); p.wait_for_timeout(100)
            paused = p.evaluate("document.documentElement.classList.contains('paused')")
            p.keyboard.press('p'); p.wait_for_timeout(100)
            check('touche P : met les animations en pause et les relance', paused and not p.evaluate("document.documentElement.classList.contains('paused')"))
            hidden = p.evaluate("document.querySelector('.kbd').getBoundingClientRect().bottom <= 0")
            p.evaluate('scrollTo(0, 0)'); p.wait_for_timeout(400)
            p.keyboard.press('Tab'); p.keyboard.press('Tab'); p.wait_for_timeout(300)
            visible = p.evaluate("document.querySelector('.kbd').getBoundingClientRect().top >= 0")
            check('commandes clavier cachées, visibles au focus', hidden and visible)
            p.focus('.kbd [data-go="3"]'); p.keyboard.press('Enter')
            p.wait_for_function("document.activeElement.id === 't3'", timeout=8000); p.wait_for_function(SETTLED, timeout=8000); p.wait_for_timeout(300); p.evaluate(FRAME)
            check('commande « Salle 3 » : va à la salle 3 et met le focus sur son titre', p.evaluate('__musee.shown()') == '3-0')
            bad = p.evaluate('''(() => {
              const out = [];
              for (const y of __musee.stops.slice(0, -1)) {
                scrollTo(0, y); __musee.applyNow();
                for (const b of document.querySelectorAll('button, a')) {
                  const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
                  let o = 1; for (let e = b; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
                  if (r.width && r.height && r.bottom > 0 && r.top < innerHeight && cs.visibility !== 'hidden' && o > 0.05) out.push(b.textContent.trim());
                }
              }
              return out;
            })()''')
            check('aucun bouton visible pendant la visite', not bad, ', '.join(sorted(set(bad))))
            words = p.evaluate("document.body.innerText")
            found = [w for w in ('Glissez', 'Survolez', 'Provoque', 'Cliquez', 'Appuyez') if re.search(w, words, re.I)]
            check('aucune consigne d’action (glisser, survoler, provoquer, cliquer)', not found, ', '.join(found))
            alts = p.evaluate("[...document.querySelectorAll('.cartel img')].filter(i => !i.closest('.ghost')).map(i => i.alt.trim().length)")
            check('chaque image de cartel a un texte alternatif', len(alts) == 21 and min(alts) > 20, f'{len(alts)} images')
            sizes = {f.name: f.stat().st_size for f in (ROOT / 'assets' / 'images').glob('*.webp')}
            check('photos WebP ≤ 200 Ko', max(sizes.values()) <= 200 * 1024, f'max {max(sizes.values()) // 1024} Ko')
            c.close()

        # ---------------- veille de Pili : deux yeux ronds au bord bas (--only veille ; Pli doit être chargé : python pli/serve.py, --url http://127.0.0.1:8766/) ----------------
        if only and 'veille' in only:
            veille(browser, url, check, errors, OUT, settle)
        browser.close()

        # ---------------- without WebGL ----------------
        if not skip_shots:
            b2 = pw.chromium.launch(args=['--disable-3d-apis', '--disable-gpu'], **({'executable_path': chrome} if chrome else {}))
            c = b2.new_context(**DESKTOP)
            p = c.new_page()
            p.on('pageerror', lambda e: errors.append(f'[sans-webgl] pageerror : {e}'))
            p.on('console', lambda m: m.type == 'error' and 'WebGL' not in m.text and errors.append(f'[sans-webgl] console : {m.text}'))
            p.goto(url); p.wait_for_function('window.__musee && __musee.total > 0'); p.wait_for_timeout(500)
            S = p.evaluate('__musee.stops')
            for name, y in (('01-entree', 0), ('02-salle3', S[10]), ('03-salle5', S[19])):
                go(p, y); shot(p, 'sans-webgl', name)
            report.append(f"sans WebGL : scène = {p.evaluate('__musee.scene')}")
            b2.close()

    print('\n'.join(report))
    if errors:
        print('\nERREURS :\n' + '\n'.join(errors))
        sys.exit(1)
    print('\nAucune erreur console, toutes les vérifications passent.')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://127.0.0.1:8765/')
    ap.add_argument('--chrome', default=os.environ.get('CHROME_PATH'))
    ap.add_argument('--skip-shots', action='store_true')
    ap.add_argument('--only', help='molette,vitesse,contraste,clavier ; veille (Pli chargé : --url http://127.0.0.1:8766/)')
    a = ap.parse_args()
    run(a.url, a.chrome, a.skip_shots, a.only.split(',') if a.only else None)
