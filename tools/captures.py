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
- aucun cartel ne masque l'objet actif de la mécanique (salles 1 à 4), desktop et mobile ;
- loader Litha : desktop, mobile, mouvement réduit, sans WebGL, puis pannes (image, three.js, moteur).
"""
import argparse, base64, os, pathlib, re, sys
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'captures' / 'v3'
GL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
DESKTOP = dict(viewport={'width': 1280, 'height': 800})
MOBILE = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
OPEN = "window.__musee && __musee.total > 0 && !document.querySelector('.litha-ov')"   # le loader est parti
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


def litha(pw, browser, url, chrome, errors, check, shot):
    """Quatre cas normaux (zéro erreur console), puis les pannes (les erreurs réseau y sont attendues)."""
    nogl = pw.chromium.launch(args=['--disable-3d-apis', '--disable-gpu'], **({'executable_path': chrome} if chrome else {}))
    state = """(() => { const q = (s) => document.querySelector(s); return {
        open: !!q('.litha-ov'), title: q('.litha-t')?.textContent, num: q('.litha-num')?.textContent,
        error: !!q('.litha-card.litha-error'), anim: q('.litha-steam path') && getComputedStyle(q('.litha-machine')).animationName,
        transition: q('.litha-card') && getComputedStyle(q('.litha-card')).transitionDuration }; })()"""
    # name, browser, context, request to hold back, request to break
    cases = [('desktop', browser, DESKTOP, True, None), ('mobile', browser, MOBILE, True, None),
             ('reduit', browser, dict(reduced_motion='reduce', **DESKTOP), True, None), ('sans-webgl', nogl, DESKTOP, True, None),
             ('panne-image', browser, DESKTOP, False, '**/s2-ligo.webp'), ('panne-three', browser, DESKTOP, False, '**/three.module.min.js'),
             ('panne-moteur', browser, DESKTOP, False, '**/js/rooms.js')]
    for name, b, ctx, hold, broken in cases:
        c = b.new_context(**ctx)
        p = c.new_page()
        p.on('pageerror', lambda e, n=name: errors.append(f'[litha {n}] pageerror : {e}'))
        if not broken:
            p.on('console', lambda m, n=name: m.type == 'error' and errors.append(f'[litha {n}] console : {m.text}'))
        held = []
        if hold:
            p.route('**/s3-webb.webp', lambda r: held.append(r))
        if broken:
            p.route(broken, lambda r: r.abort())
        p.goto(url, wait_until='commit')
        if hold:
            p.wait_for_function("parseInt(document.querySelector('.litha-num')?.textContent) >= 60", timeout=30000)
            p.wait_for_timeout(700)
            s = p.evaluate(state)
            check(f'[litha {name}] le loader attend le vrai chargement (une image retenue)', s['open'] and s['title'].startswith('Le musée prépare') and s['num'] != '100 %', f"{s['num']}")
            y = p.evaluate('scrollY'); p.mouse.move(200, 300); p.mouse.wheel(0, 600); p.keyboard.press('ArrowDown'); p.wait_for_timeout(500)
            check(f'[litha {name}] le musée ne défile pas derrière le loader', p.evaluate('scrollY') == y)
            if name == 'reduit':
                check('[litha reduit] mouvement réduit : ni animation ni transition', s['anim'] == 'none' and s['transition'] == '0s', f"{s['anim']} / {s['transition']}")
            shot(p, 'litha', f'{name}-1-chargement')
            # relevé au moment exact où le café est prêt ; fermeture retardée seulement pour la capture
            p.evaluate("""() => { const l = __litha.loader, after = l.opts.onDone; window.__delai = l.opts.autoClose; l.opts.autoClose = 8000;
                l.opts.onDone = () => { after?.(l); window.__pret = [document.querySelector('.litha-t').textContent,
                    [...document.querySelectorAll('.litha-card button')].filter(b => b.offsetParent).length]; }; }""")
            held[0].continue_()
            p.wait_for_function('window.__pret', timeout=30000)
            p.wait_for_timeout(500)
            shot(p, 'litha', f'{name}-2-pret')
            ready, delay = p.evaluate('[window.__pret, window.__delai]')
            check(f'[litha {name}] « Votre visite est prête », sans bouton, fermeture à 900 ms', ready == ['Votre visite est prête', 0] and delay == 900, f'{ready} {delay}')
        else:
            p.wait_for_function("document.querySelector('.litha-card.litha-error')", timeout=30000)
            p.wait_for_timeout(500)
            shot(p, 'litha', f'{name}-1-echec')
        p.wait_for_function("!document.querySelector('.litha-ov')", timeout=30000)
        p.wait_for_timeout(1200)
        shot(p, 'litha', f'{name}-3-entree')
        check(f'[litha {name}] fermeture seule, entrée visible', p.locator('#titre').is_visible())
        if name == 'panne-moteur':
            ok = p.evaluate("document.documentElement.classList.contains('degrade') && document.documentElement.scrollHeight > innerHeight * 3")
            check('[litha panne-moteur] page de secours lisible, qui défile', ok)
        else:
            y = p.evaluate('scrollY'); p.mouse.move(200, 300); p.mouse.wheel(0, 300); p.wait_for_timeout(1500)
            check(f'[litha {name}] le défilement reprend', p.evaluate('scrollY') > y)
        if name in ('sans-webgl', 'panne-three'):
            check(f'[litha {name}] version sans WebGL affichée', p.evaluate("!__musee.scene && !document.querySelector('#noGl').hidden"))
        c.close()
    nogl.close()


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
        # ---------------- défi Litha : le loader avant l'entrée ----------------
        if want('litha'):
            litha(pw, browser, url, chrome, errors, check, shot)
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
    ap.add_argument('--only', help='molette,vitesse,contraste,clavier,litha')
    a = ap.parse_args()
    run(a.url, a.chrome, a.skip_shots, a.only.split(',') if a.only else None)
