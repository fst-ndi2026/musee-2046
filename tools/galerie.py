"""Salle 1 en galerie (mission F1) : captures et vérifications.

Usage (serveur lancé : python tools/serve.py) :
    python tools/galerie.py [--url http://127.0.0.1:8765/] [--chrome chemin/chrome.exe] [--skip-shots]
Captures : captures/galerie/F1b-*.png (préfixe : variable GALERIE_PREFIXE). Sort en erreur si une vérification échoue ou si la console a une erreur.

Vérifications :
- sur chaque œuvre des salles 1 à 3 (la galerie), à 9 tailles : le tableau est entier à l'écran, sous l'en-tête, au-dessus de la
  mini-frise, ne touche ni le cartel ni la bulle de Pli (bulle ouverte et fermée), et garde une taille lisible ;
- continuité : de la fin de la plongée à la salle 2, pas à pas, la caméra (position, cap, champ, zoom, décalage)
  ne fait aucun saut ;
- mouvement réduit : pas de travelling (la caméra ne prend que les positions des paliers) ;
- sans WebGL : la version plate (roue, titre de salle) est intacte, sans classe « galerie ».
"""
import argparse, base64, os, pathlib, sys
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'captures' / 'galerie'
GL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
OPEN = "window.__musee && __musee.total > 0"
STEPS = int(os.environ.get('GALERIE_PAS', 300))
PRE = os.environ.get('GALERIE_PREFIXE', 'F1b')
FRAME = 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))'
VIEWS = {
    '1440x900': dict(viewport={'width': 1440, 'height': 900}),
    '1280x800': dict(viewport={'width': 1280, 'height': 800}),
    '1024x768': dict(viewport={'width': 1024, 'height': 768}),
    '768x1024': dict(viewport={'width': 768, 'height': 1024}, has_touch=True),
    '633x585': dict(viewport={'width': 633, 'height': 585}),
    '390x844': dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True),
    '360x640': dict(viewport={'width': 360, 'height': 640}, device_scale_factor=2, is_mobile=True, has_touch=True),
    '320x568': dict(viewport={'width': 320, 'height': 568}, device_scale_factor=2, is_mobile=True, has_touch=True),
    'zoom200-1280x800': dict(viewport={'width': 640, 'height': 400}, device_scale_factor=2),
}
SHOTS = {'1280x800': 'bureau-1280', '633x585': '633x585', '390x844': 'mobile-390'}

# what lies on the screen around the painting on show
LAYOUT_JS = r'''
([r, k]) => {
  const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
  const bub = document.querySelector('.pli-root .pli-bubble:not([hidden])');
  const parts = bub ? ['.pli-sheet', '.pli-sheet-hat'].map((s) => R(bub.querySelector(s))).filter(Boolean) : [];
  const B = parts.length ? { l: Math.min(...parts.map((x) => x.l)), t: Math.min(...parts.map((x) => x.t)), r: Math.max(...parts.map((x) => x.r)), b: Math.max(...parts.map((x) => x.b)) } : null;
  const p = __musee.paint();
  const prog = document.querySelector('#prog.is-on');
  return { paint: p && { l: p.x, t: p.y, r: p.x + p.w, b: p.y + p.h, k: p.k, room: p.r }, card: R(__musee.cardEl(r + '-' + k)), hd: R(document.querySelector('.hd')),
           prog: prog && R(prog), bubble: B, shown: __musee.shown(), W: innerWidth, H: innerHeight,
           head: +getComputedStyle(document.querySelector('.r' + r + ' .room-head')).opacity };
}
'''

# mean absolute difference (0–255) between two pairs of screenshots: [ordinary step, hand-over]
DIFF_JS = r'''
async (pngs) => {
  const load = async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
    return x.getImageData(0, 0, c.width, c.height).data; };
  const [a, b, c, d] = await Promise.all(pngs.map(load));
  const md = (u, v) => { let s = 0; for (let k = 0; k < u.length; k += 4) s += Math.abs(u[k] - v[k]) + Math.abs(u[k + 1] - v[k + 1]) + Math.abs(u[k + 2] - v[k + 2]); return s / (u.length / 4) / 3; };
  return [md(a, b), md(c, d)];
}
'''


def inter(a, b, m=0):
    if not a or not b:
        return 0
    w = min(a['r'], b['r']) - max(a['l'], b['l']) + m
    h = min(a['b'], b['b']) - max(a['t'], b['t']) + m
    return max(0, w) * max(0, h)


def run(url, chrome, skip_shots, views=None, parts=None):
    want = lambda x: not parts or x in parts
    OUT.mkdir(parents=True, exist_ok=True)
    errors, fails = [], []

    def check(name, ok, detail=''):
        print(f"{'OK   ' if ok else 'ÉCHEC'} {name}{(' — ' + detail) if detail else ''}", flush=True)
        if not ok:
            fails.append(name)

    with sync_playwright() as pw:
        launch = dict(args=GL_ARGS)
        if chrome:
            launch['executable_path'] = chrome
        browser = pw.chromium.launch(**launch)

        def page(tag, ctx, reduce=False, gl=True):
            c = browser.new_context(**ctx, reduced_motion='reduce' if reduce else 'no-preference')
            p = c.new_page()
            p.on('console', lambda m: m.type == 'error' and errors.append(f'[{tag}] console : {m.text}'))
            p.on('pageerror', lambda e: errors.append(f'[{tag}] pageerror : {e}'))
            if not gl:
                p.add_init_script("HTMLCanvasElement.prototype.getContext = function () { return null; };")
            p.goto(url)
            p.wait_for_function(OPEN, timeout=30000)
            p.evaluate('document.fonts.ready')
            p.wait_for_timeout(3500)          # Pli's first greeting is open
            return c, p

        def at(p, y, wait=700):
            p.evaluate(f'__musee.magnet = false; scrollTo(0, {y})')
            p.wait_for_timeout(150)
            p.evaluate('__musee.applyNow()')
            p.evaluate(FRAME)
            p.wait_for_timeout(wait)          # the picture lamp (300 ms) and the framing ease

        # ---------- every painting, at every size, with and without Pli's bubble ----------
        for tag, ctx in VIEWS.items():
            if not want('tableaux') or (views and tag not in views):
                continue
            try:
                c, p = page(tag, ctx)
            except Exception as e:
                errors.append(f'[{tag}] ouverture : {str(e)[:120]}'); continue
            counts = p.evaluate('__musee.cards')     # works per room: rooms 1 → 3 are the gallery (F2)
            for bubble in (True, False):
                if not bubble:
                    p.evaluate('window.__pli && __pli.pli.close()')
                for r, k in [(r, k) for r in (1, 2, 3) for k in range(counts[r])]:
                    if bubble and (r > 1 or (k > 0 and tag not in SHOTS)):
                        continue                  # the bubble checks: room 1, first work everywhere, all of them on the shot sizes
                    y = p.evaluate(f"__musee.cardAt['{r}-{k}']")
                    at(p, y)
                    if bubble:
                        # Pli's greeting, as on arrival (it says it again so it is open on each painting)
                        p.evaluate("window.__pli && __pli.pli.say('Bonjour, je suis Pli, le coin corné des archives. Je parle peu ; Échap ou « Chut » me fait taire.', { id: 'test-galerie' })")
                        p.wait_for_timeout(1600)
                    L = p.evaluate(LAYOUT_JS, [r, k])
                    P = L['paint']
                    name = f'[{tag}] salle {r} tableau {k + 1}{" (bulle de Pli ouverte)" if bubble and L["bubble"] else ""}'
                    if not P:
                        check(f'{name} : tableau à l’arrêt', False, str(L['shown'])); continue
                    detail = f"tableau {[round(P[x]) for x in 'ltrb']}"
                    check(f'{name} : entier à l’écran, sous l’en-tête', P['l'] >= -1 and P['r'] <= L['W'] + 1 and P['t'] >= L['hd']['b'] - 1 and P['b'] <= L['H'] + 1, detail)
                    check(f'{name} : ne touche pas le cartel', inter(P, L['card']) == 0, f"{detail} cartel {[round(L['card'][x]) for x in 'ltrb']}")
                    if L['prog']:
                        check(f'{name} : au-dessus de la mini-frise', inter(P, L['prog']) == 0, detail)
                    if L['bubble']:
                        check(f'{name} : la bulle de Pli ne le recouvre pas', inter(P, L['bubble']) == 0, f"{detail} bulle {[round(L['bubble'][x]) for x in 'ltrb']}")
                    # very short narrow windows (zoom 200 %, small phones with the bubble open): the cartel takes the height,
                    # the painting becomes a thumbnail above it rather than going under it
                    tight = L['W'] <= 760 and (L['H'] <= 560 or (L['bubble'] and L['H'] < 700))
                    if not tight:
                        check(f'{name} : taille lisible (≥ 22 % de la largeur ou de la hauteur)', (P['r'] - P['l']) >= 0.22 * L['W'] or (P['b'] - P['t']) >= 0.22 * L['H'], f"{round(P['r'] - P['l'])}×{round(P['b'] - P['t'])}")
                    else:
                        check(f'{name} : vignette visible au-dessus du cartel (petite fenêtre)', (P['r'] - P['l']) >= 30, f"{round(P['r'] - P['l'])}×{round(P['b'] - P['t'])}")
                    if k == 0 and not bubble:
                        check(f'[{tag}] salle {r} : titre de salle effacé en mode galerie', L['head'] < 0.05, str(L['head']))
                    if not skip_shots and tag in SHOTS and r == 1 and k in (0, 3):
                        p.screenshot(path=str(OUT / f'{PRE}-{SHOTS[tag]}-tableau{k + 1}{"-pli" if bubble else ""}.png'))
            # the way in (end of the dive) and the corridor seen from the doorway
            if not skip_shots and tag in SHOTS:
                segs = p.evaluate('__musee.segs')
                dive = next(s for s in segs if s['t'] == 'dive')
                at(p, dive['a'] + 0.97 * (dive['b'] - dive['a']), 400)
                p.screenshot(path=str(OUT / f'{PRE}-{SHOTS[tag]}-entree.png'))
                pas = next(s for s in segs if s['t'] == 'pass' and s['from'] == 1)
                at(p, pas['a'] + 0.08 * (pas['b'] - pas['a']), 400)      # leaving: the far end, the orrery, the lit doorway
                p.screenshot(path=str(OUT / f'{PRE}-{SHOTS[tag]}-sortie.png'))
            c.close()

        # ---------- continuity: from the end of the dive to room 2, the camera never jumps ----------
        for tag in ((views or ('1280x800', '390x844')) if want('continuite') else ()):
            c, p = page(f'continuité {tag}', VIEWS[tag])
            p.evaluate('window.__pli && __pli.pli.close()')
            segs = p.evaluate('__musee.segs')
            dive = next(s for s in segs if s['t'] == 'dive')
            pas = next(s for s in segs if s['t'] == 'pass' and s['from'] == 1)
            y0, y1 = dive['a'] + 0.5 * (dive['b'] - dive['a']), pas['a'] + 0.7 * (pas['b'] - pas['a'])
            ys = [y0 + (y1 - y0) * i / STEPS for i in range(STEPS + 1)]
            cams = p.evaluate('''async (ys) => { const out = [];
                for (const y of ys) { scrollTo(0, y); __musee.applyNow(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); out.push([y, __musee.cam()]); }
                return out; }''', ys)
            # change per step of each quantity; a jump is a step far above the typical (95th percentile) step.
            # One step is a hand-over on purpose: at the doorway of room 2 the corridor gives the camera back to the scene
            # (the gallery is already gone, the clouds travelled with the eyes); that one is checked on the image itself.
            hand = [i for i in range(len(cams) - 1) if cams[i][1]['drive'] != cams[i + 1][1]['drive'] and max(cams[i][1]['g'], cams[i + 1][1]['g']) < 0.1]
            for key, f in (('position', lambda a, b: ((a['x'] - b['x']) ** 2 + (a['z'] - b['z']) ** 2) ** 0.5), ('cap', lambda a, b: abs(a['yaw'] - b['yaw'])),
                           ('champ', lambda a, b: abs(a['fov'] - b['fov'])), ('zoom', lambda a, b: abs(a['zoom'] - b['zoom'])),
                           ('décalage', lambda a, b: abs(a['off'][0] - b['off'][0]) + abs(a['off'][1] - b['off'][1]))):
                d = [0 if (i in hand and key == 'position') else f(cams[i][1], cams[i + 1][1]) for i in range(len(cams) - 1)]
                q = sorted(d)[int(len(d) * 0.95)]
                m = max(d); i = d.index(m)
                lim = {'position': 0.6, 'cap': 0.06, 'champ': 1.5, 'zoom': 0.08, 'décalage': 40}[key]
                check(f'[continuité {tag}] {key} : pas de saut de la plongée à la salle 2', m <= max(lim, 6 * q), f'plus grand pas {m:.3f} à y={cams[i][0]:.0f} (95 % des pas ≤ {q:.3f})')
            # the hand-over, on the image: the frames just before and just after differ no more than an ordinary step
            if hand:
                i = hand[0]; ya, yb = cams[i][0], cams[i + 1][0]
                def img(y):
                    p.evaluate(f'scrollTo(0, {y}); __musee.applyNow()'); p.evaluate(FRAME)
                    return base64.b64encode(p.screenshot()).decode()
                ref = [img(ya - (yb - ya)), img(ya)]
                cut = [img(ya), img(yb)]
                diff = p.evaluate(DIFF_JS, [ref[0], ref[1], cut[0], cut[1]])
                check(f'[continuité {tag}] passage couloir → salle 2 : l’image ne saute pas', diff[1] <= max(4, 2.5 * diff[0]), f'écart moyen au passage {diff[1]:.2f} (pas ordinaire {diff[0]:.2f})')
            else:
                check(f'[continuité {tag}] passage couloir → salle 2 trouvé', False)
            if not skip_shots and tag == '1280x800':
                # a frame in the middle of a walk between two paintings
                at(p, (p.evaluate("__musee.cardAt['1-1']") + p.evaluate("__musee.cardAt['1-2']")) / 2, 300)
                p.screenshot(path=str(OUT / f'{PRE}-bureau-1280-marche.png'))
            c.close()

        # ---------- reduced motion: no travelling, fades ----------
        if want('reduit'):
            c, p = page('réduit', VIEWS['1280x800'], reduce=True)
            p.evaluate('window.__pli && __pli.pli.close()')
            st = [p.evaluate(f"__musee.cardAt['1-{k}']") for k in range(2)]
            poses = set()
            for i in range(41):
                y = st[0] + (st[1] - st[0]) * i / 40
                p.evaluate(f'scrollTo(0, {y})'); p.evaluate('__musee.applyNow()'); p.evaluate(FRAME)
                cm = p.evaluate('__musee.cam()'); poses.add((round(cm['x'], 3), round(cm['z'], 3)))
            check('[réduit] pas de travelling entre deux tableaux (deux positions seulement)', len(poses) <= 2, str(sorted(poses)))
            for k in (0, 1):
                p.evaluate(f"__musee.magnet = false; scrollTo(0, __musee.cardAt['1-{k}'])"); p.evaluate('__musee.applyNow()'); p.wait_for_timeout(700)
                L = p.evaluate(LAYOUT_JS, [1, k])
                check(f'[réduit] tableau {k + 1} à l’arrêt, hors du cartel', bool(L['paint']) and inter(L['paint'], L['card']) == 0)
                if not skip_shots:
                    p.screenshot(path=str(OUT / f'{PRE}-reduit-tableau{k + 1}.png'))
            c.close()

        # ---------- without WebGL: the flat version ----------
        if want('sansgl'):
            c, p = page('sans WebGL', VIEWS['1280x800'], gl=False)
            p.evaluate("__musee.magnet = false; scrollTo(0, __musee.cardAt['1-0'])"); p.evaluate('__musee.applyNow()'); p.wait_for_timeout(600)
            flat = p.evaluate("[__musee.scene, document.body.classList.contains('galerie'), getComputedStyle(document.querySelector('.r1 .wheel')).visibility, +getComputedStyle(document.querySelector('.r1 .room-head')).opacity, __musee.shown()]")
            check('[sans WebGL] version plate intacte (roue, titre de salle, pas de galerie)', flat[0] is False and flat[1] is False and flat[2] == 'visible' and flat[3] > 0.9 and flat[4] == '1-0', str(flat))
            if not skip_shots:
                p.screenshot(path=str(OUT / f'{PRE}-sans-webgl.png'))
            c.close()
        browser.close()

    errs = [e for e in errors if 'WebGL indisponible' not in e]
    if errs:
        print('ERREURS console :\n' + '\n'.join(errs[:20]))
    print(f'TOTAL : {len(fails)} échec(s), {len(errs)} erreur(s) console')
    sys.exit(1 if fails or errs else 0)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://127.0.0.1:8765/')
    ap.add_argument('--chrome', default=os.environ.get('CHROME_PATH'))
    ap.add_argument('--skip-shots', action='store_true')
    ap.add_argument('--views', help='1280x800,390x844,…')
    ap.add_argument('--parts', help='tableaux,continuite,reduit,sansgl')
    a = ap.parse_args()
    run(a.url, a.chrome, a.skip_shots, a.views and a.views.split(','), a.parts and a.parts.split(','))
