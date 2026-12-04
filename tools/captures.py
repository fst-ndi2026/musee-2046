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
  chacun des 24 objets doit avoir été un arrêt ;
- défilement rapide : 25 crans d'affilée traversent plusieurs objets sans être retenus ;
- retour en arrière : remonter de 2 crans depuis un mouvement ramène sur l'objet précédent ;
- clavier : flèche bas / espace avancent d'un palier, flèche haut recule ; aria-live annonce chaque cartel ;
- commandes cachées : visibles seulement quand elles ont le focus ;
- contraste mesuré (pixels réels sous le texte) de chaque texte de cartel, sur chaque médium, desktop et mobile ;
- aucun cartel ne masque l'objet actif de la mécanique (salles 1 à 4), desktop et mobile ;
- page de secours : si le moteur de visite ne se charge pas, le contenu reste lisible et défile ;
- Casse-site (casse/) : lien de la sortie, balle lancée et élément cassé, classement local, retour au musée ;
- mode simulation : la porte des trois cartels (bouton réel, clavier, focus visible), la simulation au-dessus du musée,
  « Revenir au musée » et Échap rendent exactement la même position de défilement et le focus à la porte.
"""
import argparse, base64, os, pathlib, re, sys
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'captures' / 'v3'
GL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
DESKTOP = dict(viewport={'width': 1280, 'height': 800})
MOBILE = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
OPEN = "window.__musee && __musee.total > 0"
FRAME = 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))'
SETTLED = 'Math.abs(__musee.dispY - scrollY) < 1 && !__musee.gliding'
OBJ = ['salle1-journal-elephants-dream', 'salle1-journal-pluton', 'salle1-journal-iphone', 'salle1-journal-clippy', 'salle1-journal-bitcoin', 'salle1-journal-higgs',
       'salle2-tv-breakout', 'salle2-tv-ondes', 'salle2-tv-accord-de-paris', 'salle2-tv-fusee', 'salle2-tv-trou-noir',
       'salle3-navigateur-arn', 'salle3-navigateur-alphafold', 'salle3-navigateur-webb', 'salle3-navigateur-fusion',
       'salle3-notification-vous-etes-ici',
       'salle4-ra-langues', 'salle4-ra-beton', 'salle4-ra-grippe', 'salle4-ra-mine-urbaine',
       'salle5-memoire-2038', 'salle5-memoire-2041', 'salle5-memoire-2043', 'salle5-memoire-2046']
NOBJ = len(OBJ)                                   # 24
FIRST = {1: 0, 2: 6, 3: 11, 4: 16, 5: 20}         # index of the first object of each room
SIMS = {'televora': '1-0', 'clippy': '1-3', 'casse': '2-0'}   # the three cartels with a simulation door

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
html.measure-bg [data-measure]::before, html.measure-bg [data-measure]::after { color: transparent !important; }
html.measure-bg .room .cartel.c-more-top, html.measure-bg .room .cartel.c-more-bot { -webkit-mask: none !important; mask: none !important; }'''
# (le fondu « il y a une suite » d'un cartel qui défile n'est pas mesuré : le texte s'y lit en le faisant défiler)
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


def secours(browser, url, errors, check, shot):
    """Le moteur de visite ne se charge pas (l'erreur réseau est attendue : la console n'est pas relevée)."""
    c = browser.new_context(**DESKTOP)
    p = c.new_page()
    p.on('pageerror', lambda e: errors.append(f'[secours] pageerror : {e}'))
    p.route('**/js/rooms.js', lambda r: r.abort())
    p.goto(url)
    p.wait_for_function("document.documentElement.classList.contains('degrade')", timeout=30000)
    p.mouse.move(200, 300); p.mouse.wheel(0, 600); p.wait_for_timeout(1200)
    check('[secours] moteur absent : page simple, lisible, qui défile', p.locator('#titre').count() == 1 and p.evaluate('document.documentElement.scrollHeight > innerHeight * 3 && scrollY > 0'))
    shot(p, 'secours', '1-page-simple')
    c.close()


# ---------------- défi Casse-site ----------------
def casse(browser, url, errors, check, shot):
    for prefix, ctx in (('desktop', DESKTOP), ('mobile', MOBILE)):
        T = f'[casse {prefix}]'
        c = browser.new_context(**ctx)
        p = c.new_page()
        bad, api = [], []
        p.on('console', lambda m: m.type == 'error' and errors.append(f'{T} console : {m.text}'))
        p.on('pageerror', lambda e: errors.append(f'{T} pageerror : {e}'))
        p.on('response', lambda r: r.status >= 400 and bad.append(f'{r.status} {r.url}'))
        p.on('request', lambda r: '/api/' in r.url and api.append(r.url))

        # de la sortie du musée au jeu
        p.goto(url + '#sortie')
        p.wait_for_function(OPEN, timeout=30000)
        p.wait_for_function("+getComputedStyle(document.querySelector('#sortie')).opacity > 0.95", timeout=30000)
        p.wait_for_timeout(1500)
        link = p.locator('#sortie a.btn-casse')
        shot(p, 'casse', f'{prefix}-1-sortie')
        free = link.evaluate("a => { const r = a.getBoundingClientRect(); return a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }")
        check(f'{T} sortie : « Casser le musée » visible et non couvert', link.is_visible() and free)
        over = p.evaluate("""(() => { const a = document.querySelector(__musee.mobile ? '.exit-inner' : '.exit-actions').getBoundingClientRect(); let n = 0;
          for (const e of document.querySelectorAll('.pli-bubble:not([hidden]) .pli-sheet, .pli-bubble:not([hidden]) .pli-sheet-hat, .pli-launcher svg')) {
            const b = e.getBoundingClientRect();
            n += Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)); }
          return Math.round(n); })()""")
        check(f'{T} sortie : Pli ne couvre pas les deux commandes', over == 0, f'{over} px²')
        link.click()
        p.wait_for_url('**/casse/')
        p.wait_for_selector('.board-local')
        p.evaluate('document.fonts.ready')
        p.wait_for_function(r"/^\d+$/.test(document.querySelector('.stats b').textContent)", timeout=15000)
        shot(p, 'casse', f'{prefix}-2-jeu')
        check(f'{T} le classement est annoncé comme local', 'Classement local' in p.inner_text('.board-local'))
        check(f'{T} police Lexend chargée', p.evaluate("document.fonts.check('16px Lexend') && [...document.fonts].some(f => f.family.includes('Lexend') && f.status === 'loaded')"))
        check(f'{T} pas de débordement horizontal', p.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        check(f'{T} le retour au musée n’est pas une brique', p.evaluate("!document.querySelector('.museum-back').closest('[data-brick]')"))

        # une balle lancée, un élément cassé
        p.locator('.hero .cta').click()
        p.wait_for_function("document.documentElement.dataset.phase === 'ready'")
        p.keyboard.press('Space')
        p.wait_for_function("document.documentElement.dataset.phase === 'playing'", timeout=5000)
        p.wait_for_function("document.querySelector('.brick-broken')", timeout=60000)
        shot(p, 'casse', f'{prefix}-3-casse')
        check(f'{T} balle lancée, élément cassé', True, p.evaluate("document.querySelector('.brick-broken').dataset.label"))

        # fin de partie : le score reste sur l'appareil (la raquette est tenue à l'écart de la balle)
        if prefix == 'desktop':
            for _ in range(240):
                phase = p.evaluate('document.documentElement.dataset.phase')
                if phase in ('lost', 'won'):
                    break
                if phase == 'ready':
                    p.keyboard.press('Space')
                p.mouse.move(2, 400)
                p.wait_for_timeout(500)
            p.wait_for_selector('#result-pseudo', timeout=5000)
            p.fill('#result-pseudo', 'Visiteur')
            p.keyboard.press('Enter')
            p.wait_for_selector('.board li', state='attached', timeout=5000)
            p.reload()
            p.wait_for_selector('.board li')
            check(f'{T} score gardé après rechargement', 'Visiteur' in p.inner_text('.board'))

        # retour au musée
        p.reload()
        p.locator('.museum-back').click()
        p.wait_for_function(OPEN, timeout=30000)
        check(f'{T} retour au musée', '/casse' not in p.url, p.url)
        check(f'{T} aucune réponse en erreur, aucun appel à /api', not bad and not api, '; '.join(bad + api))
        c.close()


# ---------------- défi Mascotte ----------------
PLI_READY = 'window.__pli && document.querySelector(".pli-root")'
BUBBLE = "(() => { const b = document.querySelector('.pli-bubble'); return b && !b.hidden ? b.innerText.replace(/\\s+/g, ' ') : ''; })()"
# surface (px²) du cartel affiché recouverte par Pli : sa feuille, son chapeau, son corps
PLI_OVER = '''(() => {
  const k = __musee.card, c = __musee.cardEl(k); if (!c || __musee.room < 1 || __musee.room > 5 || +k.split('-')[0] !== __musee.room) return 0;
  const a = c.getBoundingClientRect(); let worst = 0;
  for (const s of ['.pli-bubble:not([hidden]) .pli-sheet', '.pli-bubble:not([hidden]) .pli-sheet-hat', '.pli-launcher svg']) {
    const e = document.querySelector(s); if (!e) continue;
    const b = e.getBoundingClientRect();
    const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)), h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    worst = Math.max(worst, Math.round(w * h));
  }
  return worst;
})()'''


def pli_checks(p_for, prefix, ctx, check, shot, go, settle, timeline):
    """Chaque situation déclenche Pli (délai d'arrêt raccourci à 1,5 s pour le test), Échap le fait taire,
    le réglage est gardé après rechargement, Pli ne cache jamais le cartel et ne retient pas le défilement."""
    T = f'[pli {prefix}]'
    c, p = p_for(f'pli-{prefix}', **ctx)
    p.wait_for_function(PLI_READY, timeout=10000)
    M, G, seg, objs = timeline(p)
    bubble = lambda: p.evaluate(BUBBLE)
    wait_bubble = lambda txt, ms=8000: p.wait_for_function(f"{BUBBLE}.includes({txt!r})", timeout=ms)
    btn = lambda txt: p.locator('.pli-bubble .pli-btn', has_text=txt).first
    fresh = lambda: p.evaluate('__pli.pli.forget(); __pli.pli.close(); __pli.cfg.arret = 20000')

    # première visite : Pli se présente une fois, en peu de mots
    p.wait_for_function(f"{BUBBLE}.includes('Bonjour')", timeout=8000)
    p.wait_for_timeout(900)
    shot(p, 'pli', f'{prefix}-01-presentation')
    check(f'{T} présentation unique à la première visite', 'Échap' in bubble())
    btn('Compris').click(); p.wait_for_timeout(300)

    # 1. arrêt long sur un cartel
    fresh(); go(p, objs[1]['at'], 300); settle(p)
    p.evaluate('__pli.cfg.arret = 1500; window.dispatchEvent(new Event("scroll"))')
    wait_bubble('vous retient')
    p.wait_for_timeout(900)
    shot(p, 'pli', f'{prefix}-02-arret-long')
    check(f'{T} arrêt long sur un cartel → explication ciblée', 'Pluton' in bubble() and 'Planète naine' in bubble(), bubble()[:90])
    check(f'{T} Pli et sa bulle ne cachent pas le cartel', p.evaluate(PLI_OVER) == 0, f"{p.evaluate(PLI_OVER)} px²")
    live = p.evaluate("document.querySelector('.pli-root [aria-live]').getAttribute('aria-live')")
    check(f'{T} message lisible sans son (aria-live poli)', live == 'polite')
    if prefix == 'mobile':
        btn('Lire le texte complet').click(); p.wait_for_timeout(400)
        ok = p.evaluate("(() => { const c = __musee.cardEl('1-1'); return c.classList.contains('musee-long') && c.querySelector('.c-long').offsetHeight > 0 && c.querySelector('.c-court').offsetHeight === 0; })()")
        shot(p, 'pli', f'{prefix}-03-texte-complet')
        check(f'{T} aide utile : le texte complet s’affiche dans le cartel', ok)
    else:
        btn('Objet suivant').click(); p.wait_for_timeout(300); settle(p)
        check(f'{T} aide utile : « Objet suivant » pose le visiteur sur l’objet suivant', p.evaluate('__musee.shown()') == '1-2', str(p.evaluate('__musee.shown()')))
    # Pli ne retient pas le défilement : la molette sur sa bulle fait défiler le musée
    fresh(); go(p, objs[1]['at'], 300); settle(p)
    p.evaluate('__pli.pli.say("Test de défilement", { id: "essai", level: "blocker" })')
    wait_bubble('Test de défilement')
    box = p.locator('.pli-bubble .pli-text').bounding_box()
    y0 = p.evaluate('scrollY')
    p.mouse.move(box['x'] + 20, box['y'] + 8); p.mouse.wheel(0, 300)
    try:   # sans GPU, la page peut mettre plus d'une seconde à réagir
        p.wait_for_function(f'scrollY > {y0}', timeout=8000)
    except Exception:
        pass
    check(f'{T} la molette sur la bulle fait défiler le musée (aucun blocage)', p.evaluate('scrollY') > y0)

    # Échap le fait taire
    p.keyboard.press('Escape'); p.wait_for_timeout(1300)
    check(f'{T} Échap fait taire Pli (veille 15 min)', p.evaluate("__pli.pli.isMuted() && __pli.pli.state === 'sleep'"))
    shot(p, 'pli', f'{prefix}-04-echap-veille')
    p.evaluate('__pli.pli.unmute(); __pli.pli.close()'); p.wait_for_timeout(300)

    # 2. retours en arrière répétés
    fresh(); go(p, objs[FIRST[2] + 1]['at'], 300); settle(p)
    p.mouse.move(640 if prefix != 'mobile' else 200, 60)
    for _ in range(3):
        for _ in range(3):
            p.mouse.wheel(0, 100); p.wait_for_timeout(60)
        p.wait_for_timeout(500)
        for _ in range(2):
            p.mouse.wheel(0, -100); p.wait_for_timeout(60)
        p.wait_for_timeout(500)
    try:
        wait_bubble('sur 5')
    except Exception:
        print('  signaux :', p.evaluate('__pli.signaux'), p.evaluate('__pli.pli.stats()'), p.evaluate('[__pli.pli.state, __pli.pli.isMuted()]'))
        raise
    p.wait_for_timeout(900)
    shot(p, 'pli', f'{prefix}-05-retours-en-arriere')
    check(f'{T} retours en arrière répétés → « Salle 2 sur 5 »', 'salle 2 sur 5' in bubble(), bubble()[:80])
    check(f'{T} (retours) Pli ne cache pas le cartel', p.evaluate(PLI_OVER) == 0, f"{p.evaluate(PLI_OVER)} px²")
    btn('Début de la salle 2').click(); p.wait_for_timeout(500); settle(p)
    check(f'{T} aide utile : « Début de la salle 2 » passe par l’ancre #salle-2', p.evaluate("location.hash") == '#salle-2' and p.evaluate('__musee.shown()') == '2-0',
          f"{p.evaluate('location.hash')} {p.evaluate('__musee.shown()')}")

    # 3. défilement très rapide
    fresh(); go(p, objs[1]['at'], 300); settle(p)
    # 25 crans en 0,4 s, joués dans la page : le Chromium de test (rendu logiciel) met plus d'une seconde par vrai cran
    p.evaluate('''async () => { for (let i = 0; i < 25; i++) {
        window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 })); scrollBy(0, __musee.CRAN); await new Promise((r) => setTimeout(r, 16)); } }''')
    wait_bubble('Vous allez vite')
    p.wait_for_timeout(900); settle(p)
    shot(p, 'pli', f'{prefix}-06-defilement-rapide')
    want_txt = 'flèche bas' if prefix == 'reduit' else 'arrêt doux'
    check(f'{T} défilement très rapide → conseil de ralentir', want_txt in bubble(), bubble()[:90])

    # 4. arrivée en salle 5
    fresh(); go(p, objs[FIRST[5]]['at'] - 4 * M['C'], 300)
    wait_bubble('Salle 5')
    go(p, objs[FIRST[5]]['at'], 300); settle(p); p.wait_for_timeout(900)    # le premier souvenir arrive : la bulle reste, hors du cartel
    shot(p, 'pli', f'{prefix}-07-salle5')
    check(f'{T} arrivée en salle 5 → pourquoi c’est flou', 'le flou est voulu' in bubble().lower(), bubble()[:90])
    check(f'{T} (salle 5) Pli ne cache pas le cartel', p.evaluate(PLI_OVER) == 0, f"{p.evaluate(PLI_OVER)} px²")
    btn('Lire sans le flou').click(); p.wait_for_timeout(300)
    check(f'{T} aide utile : « Lire sans le flou »', p.evaluate("document.documentElement.classList.contains('musee-net')"))

    # 5. sortie : le résumé du parcours
    fresh(); go(p, M['total'], 300)
    wait_bubble('Merci de votre visite')
    p.wait_for_timeout(900)
    shot(p, 'pli', f'{prefix}-08-sortie-resume')
    check(f'{T} sortie → résumé du parcours', re.search(r'\d+ objets vus sur 24', bubble()) is not None, bubble()[:90])

    # réglage « discret ↔ bavard » au clavier, gardé après rechargement
    fresh(); go(p, objs[2]['at'], 300); p.wait_for_timeout(1000)
    p.focus('.pli-launcher'); p.keyboard.press('Enter'); p.wait_for_timeout(500)
    btn('Régler Pli').click(); p.wait_for_timeout(300)
    btn('Ouvrir les réglages').click()
    p.wait_for_selector('#mp-freq', state='visible', timeout=5000); p.wait_for_timeout(600)
    shot(p, 'pli', f'{prefix}-09-reglages')
    focused = p.evaluate("document.activeElement.id")
    p.keyboard.press('ArrowLeft'); p.wait_for_timeout(200)
    check(f'{T} curseur au clavier : le focus y est, flèche gauche → discret', focused == 'mp-freq' and p.evaluate('__pli.pli.getFrequency()') == 'discreet',
          f"{focused} {p.evaluate('__pli.pli.getFrequency()')}")
    p.keyboard.press('Escape'); p.wait_for_timeout(1000)
    check(f'{T} Échap ferme les réglages sans faire taire Pli', not p.evaluate('__pli.pli.isMuted()') and bubble() == '')
    p.reload(); p.wait_for_function(OPEN, timeout=30000); p.wait_for_function(PLI_READY, timeout=10000)
    p.wait_for_timeout(2200); p.evaluate('__pli.pli.close()')    # forget() a aussi effacé « déjà présenté » : la présentation revient, on la ferme
    stored = p.evaluate("JSON.parse(localStorage.getItem('musee-pli') || '{}').freq")
    check(f'{T} le choix « discret » est gardé après rechargement (localStorage)', p.evaluate('__pli.pli.getFrequency()') == 'discreet' and stored == 'discreet', str(stored))
    # en discret, un simple arrêt ne fait pas parler Pli
    go(p, objs[5]['at'], 300); settle(p)
    p.evaluate('__pli.cfg.arret = 800; window.dispatchEvent(new Event("scroll"))'); p.wait_for_timeout(2500)
    check(f'{T} en mode discret, un arrêt long ne déclenche rien', bubble() == '', bubble()[:60])

    # mode Clippy : volontairement insistant, pour comparer
    p.evaluate('__pli.cfg.arret = 20000; __pli.setClippy(true)')
    p.evaluate('__musee.step(1)'); p.wait_for_timeout(300); settle(p)
    wait_bubble('?', 6000)
    p.wait_for_timeout(700)
    shot(p, 'pli', f'{prefix}-10-mode-clippy')
    said = bubble()
    p.evaluate('__musee.step(1)'); p.wait_for_timeout(300); settle(p)
    p.wait_for_function(f"{BUBBLE} && {BUBBLE} !== {said!r}", timeout=6000)
    check(f'{T} mode Clippy : il parle à chaque objet', True)
    p.evaluate('__pli.setClippy(false)')
    check(f'{T} quitter le mode Clippy rend le réglage d’avant', p.evaluate('__pli.pli.getFrequency()') == 'discreet')

    if prefix == 'reduit':
        p.evaluate('__pli.pli.setHome(0)'); p.wait_for_timeout(50)
        check(f'{T} mouvement réduit : Pli change de coin sans marcher', not p.evaluate("document.querySelector('.pli-root').hasAttribute('data-walk')"))
    if prefix == 'mobile':
        check(f'{T} petit format par défaut sur mobile', p.evaluate("document.querySelector('.pli-root').hasAttribute('data-mini')"))
    c.close()


# ---------------- mode simulation ----------------
def simulation(p_for, prefix, ctx, check, shot, go, settle, timeline):
    """Les trois portes : un vrai bouton, au clavier, focus visible ; la simulation s'ouvre au-dessus du musée ;
    « Revenir au musée » ou Échap rendent exactement la même position de défilement et le focus à la porte."""
    T = f'[simulation {prefix}]'
    c, p = p_for(f'simulation-{prefix}', **ctx)
    p.evaluate('window.__pli && __pli.pli.close()')
    M, G, seg, objs = timeline(p)
    doors = p.evaluate("[...document.querySelectorAll('[data-sim]')].map((b) => [b.dataset.sim, b.tagName, b.type, b.textContent.trim(), b.closest('.cartel') && b.closest('.cartel').dataset.year])")
    check(f'{T} trois portes seulement, sur Elephants Dream, Clippy et Breakout', [d[0] for d in doors] == ['televora', 'clippy', 'casse'] and all(d[1] == 'BUTTON' and d[2] == 'button' and d[3].startswith('Entrer dans la simulation') for d in doors), str(doors))
    for n, (sim, key) in enumerate(SIMS.items()):
        y = p.evaluate(f'__musee.cardAt[{key!r}]')
        go(p, y, 300); settle(p)
        # un peu plus loin que le palier exact : la position rendue doit être celle-ci, au pixel près
        p.evaluate(f'scrollTo(0, {y} + 37)'); p.wait_for_timeout(250); p.evaluate('__musee.applyNow()')
        y0 = p.evaluate('scrollY')
        door = p.locator(f'[data-sim="{sim}"]')
        check(f'{T} {sim} : la porte est visible sur son cartel', door.is_visible() and p.evaluate('__musee.shown()') == key, str(p.evaluate('__musee.shown()')))
        p.keyboard.press('Shift')
        door.focus()
        fv = door.evaluate("(b) => b.matches(':focus-visible') && getComputedStyle(b).outlineStyle !== 'none' && parseFloat(getComputedStyle(b).outlineWidth) >= 2")
        check(f'{T} {sim} : focus visible sur la porte', fv)
        p.keyboard.press('Enter')
        p.wait_for_function("document.getElementById('sim').open", timeout=5000)
        p.wait_for_timeout(900 if sim != 'clippy' else 5200)
        check(f'{T} {sim} : la simulation s’ouvre en plein écran, le focus sur « Revenir au musée »',
              p.evaluate("(() => { const d = document.getElementById('sim').getBoundingClientRect(); return Math.abs(d.width - innerWidth) < 2 && Math.abs(d.height - innerHeight) < 2 && document.activeElement.matches('[data-sim-close]'); })()"))
        if sim == 'televora':
            check(f'{T} televora : l’écran attend la vidéo (emplacement prêt)', p.locator('.sim-wait').is_visible())
        if sim == 'clippy':
            counts = p.evaluate("[...document.querySelectorAll('.demo-count b')].map((b) => +b.textContent)")
            check(f'{T} clippy : trois interruptions à gauche, un seul conseil à droite', counts == [3, 1], str(counts))
        if sim == 'casse':
            fr = p.frame_locator('.sim-frame')
            fr.locator('.board-local').wait_for(timeout=20000)
            check(f'{T} casse : le casse-briques est chargé dans la simulation', fr.locator('.museum-back').count() == 1)
        shot(p, 'simulation', f'{prefix}-{n + 1}-{sim}')
        p.mouse.wheel(0, 400); p.wait_for_timeout(400)
        check(f'{T} {sim} : le musée ne bouge pas derrière la simulation', p.evaluate('scrollY') == y0, f"{p.evaluate('scrollY')} / {y0}")
        if sim == 'casse':
            p.frame_locator('.sim-frame').locator('.museum-back').click()          # son propre « Retour au musée »
        elif sim == 'clippy':
            p.locator('[data-sim-close]').click()
        else:
            p.keyboard.press('Escape')
        p.wait_for_function("!document.getElementById('sim').open", timeout=5000)
        p.wait_for_timeout(500)
        back = p.evaluate("[scrollY, document.activeElement && document.activeElement.dataset.sim, __musee.shown()]")
        how = {'casse': '« Retour au musée » du jeu', 'clippy': '« Revenir au musée »', 'televora': 'Échap'}[sim]
        check(f'{T} {sim} : {how} → même position ({round(y0)} px) et focus rendu à la porte', back[0] == y0 and back[1] == sim and back[2] == key, str(back))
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
            p.wait_for_function(OPEN, timeout=30000)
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
                plan += [('m1-salle1-marche-entre-deux-objets', mid(1, 0.5)), ('m2-salle3-collision-adoucie', mid(FIRST[3], 0.5)),
                         ('m3-salle4-la-branche-pousse', mid(FIRST[4], 0.55))]
                for n, i in enumerate(passes):
                    plan.append((f'p{n + 1}-passage-{G[i]["from"]}-{G[i]["to"]}', seg(i, 0.45)))
                plan += [('p5-passage-5-sortie', seg(len(G) - 2, 0.5)), ('z-sortie', M['total'])]
                done = {}
                for name, y in plan:
                    go(p, y); done[name] = shot(p, prefix, name)
                # room 5, progressive decay, side by side
                tiles = ['data:image/png;base64,' + base64.b64encode(done[f'o{k:02d}-{OBJ[k - 1]}'].read_bytes()).decode() for k in range(FIRST[5] + 1, NOBJ + 1)]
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
                            ('06-passage-2-3', seg(5, 0.5)), ('07-salle3-vous-etes-ici', objs[FIRST[4] - 1]['at']),
                            ('08-salle4-realite-augmentee', objs[FIRST[4]]['at']), ('09-salle5-2043', objs[NOBJ - 2]['at']), ('10-sortie', M['total'])):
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
            check(f'[{prefix}] vitesse normale (rafales de 3 crans) : la page se pose sur chaque objet — {len(stops_on)}/{NOBJ} objets, {n} rafales', len(stops_on) == NOBJ, '')
            check(f'[{prefix}] vitesse normale : jamais arrêtée entre deux objets', not bad, ', '.join(bad[:6]))
            # fast scroll crosses several objects; going back up returns to the previous object
            go(p, objs[1]['at'], 300)
            y0 = p.evaluate('scrollY')
            for _ in range(25):
                p.mouse.wheel(0, 100); p.wait_for_timeout(16)
            p.wait_for_timeout(400); p.wait_for_function(SETTLED, timeout=20000)
            y1 = p.evaluate('scrollY')
            check(f'[{prefix}] défilement rapide : 25 crans d’affilée traversent plusieurs objets', y1 - y0 >= 2000, f'{round(y1 - y0)} px parcourus')
            k = FIRST[3] + 1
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
            for k in range(NOBJ):
                go(p, objs[k]['at'], 200)
                r = max(n for n, f in FIRST.items() if k >= f)
                i = FIRST[r]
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
                faded = k >= NOBJ - 2    # 2043 and 2046: the decay is the point; label, date and fragment line must still pass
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
            check('clavier : flèche bas / espace passent d’un objet au suivant et montrent chaque cartel', len(set(cards)) == NOBJ and len(cards) == NOBJ, f'{len(set(cards))} cartels')
            check('clavier : la sortie est atteinte', p.evaluate('scrollY') >= p.evaluate('__musee.total') - 2)
            check('lecteur d’écran : chaque cartel est annoncé (aria-live)', len([t for t in lives if t.startswith('Salle')]) == NOBJ)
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
                  if (b.closest('.pli-root')) continue;   // Pli (défi Mascotte) : un guide facultatif, pas une commande de visite
                  if (b.closest('.sim-door, dialog')) continue;   // les portes de simulation (trois cartels) sont facultatives
                  const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
                  let o = 1; for (let e = b; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
                  if (r.width && r.height && r.bottom > 0 && r.top < innerHeight && cs.visibility !== 'hidden' && o > 0.05) out.push(b.textContent.trim());
                }
              }
              return out;
            })()''')
            check('aucun bouton visible pendant la visite', not bad, ', '.join(sorted(set(bad))))
            # Pli (défi Mascotte) est mis de côté le temps de la lecture : ses menus d'aide sont facultatifs
            words = p.evaluate("(() => { const r = document.querySelector('.pli-root'); if (r) r.style.display = 'none'; const t = document.body.innerText; if (r) r.style.display = ''; return t; })()")
            found = [w for w in ('Glissez', 'Survolez', 'Provoque', 'Cliquez', 'Appuyez') if re.search(w, words, re.I)]
            check('aucune consigne d’action (glisser, survoler, provoquer, cliquer)', not found, ', '.join(found))
            alts = p.evaluate("[...document.querySelectorAll('.cartel img')].filter(i => !i.closest('.ghost')).map(i => i.alt.trim().length)")
            check('chaque image de cartel a un texte alternatif', len(alts) == NOBJ and min(alts) > 20, f'{len(alts)} images')
            sizes = {f.name: f.stat().st_size for f in (ROOT / 'assets' / 'images').glob('*.webp')}
            check('photos WebP ≤ 200 Ko', max(sizes.values()) <= 200 * 1024, f'max {max(sizes.values()) // 1024} Ko')
            c.close()
        # ---------------- défi Mascotte : Pli, guide du musée ----------------
        for prefix, ctx in (('desktop', DESKTOP), ('mobile', MOBILE), ('reduit', dict(reduced_motion='reduce', **DESKTOP))) if want('pli') else ():
            pli_checks(p_for=lambda n, **k: page_for(n, **k), prefix=prefix, ctx=ctx, check=check, shot=shot, go=go, settle=settle, timeline=timeline)

        # ---------------- mode simulation ----------------
        for prefix, ctx in (('desktop', DESKTOP), ('mobile', MOBILE), ('reduit', dict(reduced_motion='reduce', **DESKTOP))) if want('simulation') else ():
            simulation(p_for=lambda n, **k: page_for(n, **k), prefix=prefix, ctx=ctx, check=check, shot=shot, go=go, settle=settle, timeline=timeline)

        # ---------------- page de secours ----------------
        if want('secours'):
            secours(browser, url, errors, check, shot)
        # ---------------- défi Casse-site : de la sortie au jeu, et retour ----------------
        if want('casse'):
            casse(browser, url, errors, check, shot)
        browser.close()

        # ---------------- without WebGL ----------------
        if not skip_shots:
            b2 = pw.chromium.launch(args=['--disable-3d-apis', '--disable-gpu'], **({'executable_path': chrome} if chrome else {}))
            c = b2.new_context(**DESKTOP)
            p = c.new_page()
            p.on('pageerror', lambda e: errors.append(f'[sans-webgl] pageerror : {e}'))
            p.on('console', lambda m: m.type == 'error' and errors.append(f'[sans-webgl] console : {m.text}'))
            p.goto(url); p.wait_for_function(OPEN, timeout=30000); p.wait_for_timeout(500)
            S = p.evaluate('__musee.stops')
            for name, y in (('01-entree', 0), ('02-salle3', S[10]), ('03-salle5', S[19])):
                go(p, y); shot(p, 'sans-webgl', name)
            report.append(f"sans WebGL : scène = {p.evaluate('__musee.scene')}")
            go(p, p.evaluate("__musee.cardAt['1-3']")); y0 = p.evaluate('scrollY')
            p.evaluate("__sim.open('clippy')"); p.wait_for_timeout(800); shot(p, 'sans-webgl', '04-simulation-clippy')
            p.keyboard.press('Escape'); p.wait_for_timeout(400)
            check('sans WebGL : la simulation s’ouvre et se referme au même endroit', p.evaluate('scrollY') == y0)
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
    ap.add_argument('--only', help='molette,vitesse,contraste,clavier,pli,simulation,secours,casse')
    a = ap.parse_args()
    run(a.url, a.chrome, a.skip_shots, a.only.split(',') if a.only else None)
