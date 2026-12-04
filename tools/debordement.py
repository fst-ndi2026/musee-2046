"""Audit du débordement : tout ce qui sort de l'écran ou de son conteneur, à chaque palier de la visite.

Usage (serveur lancé dans le dossier du projet) :
    python tools/debordement.py [--url http://127.0.0.1:8765/] [--chrome chemin/chrome.exe] [--out avant] [--shots]
Écrit captures/v3/debordement-<out>.json (et des captures des paliers en défaut avec --shots).
Sort en erreur s'il reste un débordement ou une erreur console.

Pour chaque taille de fenêtre (et le zoom 200 %, rendu comme une fenêtre deux fois plus petite en pixels CSS) :
entrée, chaque objet de chaque salle, chaque passage, sortie, Pli (bulle et réglages), /casse/ et les simulations.
Un élément est en défaut si :
- sa partie visible (après le découpage de ses ancêtres) sort de la fenêtre ;
- c'est un texte coupé : un élément qui cache ce qui dépasse (overflow hidden/clip) et dont le contenu est plus grand
  que lui (sauf les fenêtres décoratives aria-hidden, comme le compteur d'années, et les points de suspension voulus) ;
- c'est une zone qui défile sans pouvoir être atteinte au clavier ;
- c'est le cartel affiché et il touche un repère (en-tête « Salle n sur 5 », mini-frise du bas) ;
- c'est la bulle de Pli et elle touche la mini-frise, ou sort de l'écran.
"""
import argparse, json, os, pathlib, sys
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'captures' / 'v3'
GL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
OPEN = "window.__musee && __musee.total > 0"
FRAME = 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))'

VIEWS = [
    ('1440x900', dict(viewport={'width': 1440, 'height': 900})),
    ('1280x800', dict(viewport={'width': 1280, 'height': 800})),
    ('1024x768', dict(viewport={'width': 1024, 'height': 768})),
    ('768x1024', dict(viewport={'width': 768, 'height': 1024}, has_touch=True)),
    ('633x585', dict(viewport={'width': 633, 'height': 585})),
    ('390x844', dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)),
    ('360x640', dict(viewport={'width': 360, 'height': 640}, device_scale_factor=2, is_mobile=True, has_touch=True)),
    ('320x568', dict(viewport={'width': 320, 'height': 568}, device_scale_factor=2, is_mobile=True, has_touch=True)),
    ('zoom200-1280x800', dict(viewport={'width': 640, 'height': 400}, device_scale_factor=2)),
]

# every visible element of the page, measured against the window, its clipping ancestors and the landmarks
AUDIT_JS = r'''
(where) => {
  const vw = innerWidth, vh = innerHeight, out = [];
  // not measured: the page frame, full-bleed textures, and what is hidden on purpose (screen-reader text,
  // the skip link and keyboard controls until they get the focus)
  const srOnly = (e) => { for (let a = e; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if ((cs.clip !== 'auto' && cs.position === 'absolute') || cs.clipPath === 'inset(50%)' || (a.offsetWidth <= 1 && a.offsetHeight <= 1 && cs.overflow === 'hidden')) return true; } return false; };
  const skip = (e) => e === document.documentElement || e === document.body || e.matches('main, #scroller, #gl, .grain, .bars, .bar, script, style, br')
    || e.closest('.sr-only, [hidden], template, svg defs, .skip:not(:focus), .kbd:not(:focus-within)') || srOnly(e);
  // text, controls and media must be whole on screen; a decoration may be trimmed by its frame
  const isContent = (e) => e.matches('button, a, input, img, video, iframe, label') || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  // frames that show only a part of their content by design: the year odometer, the year the camera flies through
  const windowed = (a) => a.matches('.r1-years, .fly');
  const name = (e) => {
    let s = e.tagName.toLowerCase();
    if (e.id) s += '#' + e.id;
    if (e.classList.length) s += '.' + [...e.classList].slice(0, 2).join('.');
    const t = (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
    return t ? `${s} « ${t.slice(0, 40)} »` : s;
  };
  const shown = (e) => {
    let o = 1;
    for (let a = e; a && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.display === 'none') return false;
      o *= +cs.opacity;
    }
    const cs = getComputedStyle(e);
    return o > 0.05 && cs.visibility !== 'hidden';
  };
  const clipOf = (e) => {
    // what is left visible after the ancestors that hide their overflow
    let r = e.getBoundingClientRect(), box = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible' || cs.clipPath !== 'none' || cs.contain.includes('paint')) {
        const q = a.getBoundingClientRect();
        if (cs.overflowX !== 'visible' || cs.clipPath !== 'none') { box.l = Math.max(box.l, q.left); box.r = Math.min(box.r, q.right); }
        if (cs.overflowY !== 'visible' || cs.clipPath !== 'none') { box.t = Math.max(box.t, q.top); box.b = Math.min(box.b, q.bottom); }
      }
      if (cs.position === 'fixed') break;
    }
    return box;
  };
  const hit = (a, b) => Math.max(0, Math.min(a.r, b.right) - Math.max(a.l, b.left)) * Math.max(0, Math.min(a.b, b.bottom) - Math.max(a.t, b.top));
  for (const e of document.querySelectorAll('body *')) {
    if (skip(e) || !shown(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const v0 = clipOf(e);
    if (v0.r - v0.l < 1 || v0.b - v0.t < 1) continue;
    let v = v0;
    if (isContent(e)) {
      // whole: not trimmed by a frame (except the windowed decorations), not off screen
      let framed = false;
      for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { if (windowed(a)) { framed = true; break; } if (getComputedStyle(a).position === 'fixed') break; }
      if (!framed) {
        v = { l: r.left, t: r.top, r: r.right, b: r.bottom };
        if (v0.l > r.left + 1 || v0.r < r.right - 1 || v0.t > r.top + 1 || v0.b < r.bottom - 1) {
          const inner = (() => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && a.scrollHeight > a.clientHeight) return true; } return false; })();
          if (!inner) out.push({ kind: 'texte coupé', el: name(e), detail: `visible ${Math.round(v0.r - v0.l)}×${Math.round(v0.b - v0.t)} sur ${Math.round(r.width)}×${Math.round(r.height)}` });
          v = v0;   // inside a scrolling cartel, the rest is reached by scrolling
        }
      }
    }
    const d = [];
    if (v.l < -1) d.push(`gauche ${Math.round(-v.l)} px`);
    if (v.r > vw + 1) d.push(`droite ${Math.round(v.r - vw)} px`);
    if (v.t < -1) d.push(`haut ${Math.round(-v.t)} px`);
    if (v.b > vh + 1) d.push(`bas ${Math.round(v.b - vh)} px`);
    if (d.length) out.push({ kind: 'fenêtre', el: name(e), detail: d.join(', ') });
    const cs = getComputedStyle(e);
    const hides = (x) => x === 'hidden' || x === 'clip';
    const scrolls = (x) => x === 'auto' || x === 'scroll';
    const deco = e.closest('[aria-hidden="true"]');
    const overX = e.scrollWidth > e.clientWidth + 1, overY = e.scrollHeight > e.clientHeight + 1;
    if (!deco && !e.matches('.room') && cs.textOverflow !== 'ellipsis' && ((hides(cs.overflowX) && overX) || (hides(cs.overflowY) && overY)) && e.innerText.trim())
      out.push({ kind: 'texte coupé', el: name(e), detail: `${e.scrollWidth}×${e.scrollHeight} dans ${e.clientWidth}×${e.clientHeight}` });
    if (((scrolls(cs.overflowY) && overY) || (scrolls(cs.overflowX) && overX)) && e.tabIndex < 0 && !e.querySelector('a, button, input, [tabindex]'))
      out.push({ kind: 'défilement sans clavier', el: name(e), detail: `${e.scrollHeight} px dans ${e.clientHeight} px` });
  }
  // the cartel on show must stay clear of the landmarks (room / object counter at the top, mini-frise at the bottom)
  const k = window.__musee && __musee.card, room = window.__musee && __musee.room;
  if (k && +k.split('-')[0] === room) {
    const c = __musee.cardEl(k), v = c && clipOf(c);
    if (c && shown(c)) {
      const marks = [['en-tête', '.hd-where'], ['en-tête', '.hd-brand'], ['mini-frise', '.prog.is-on .prog-track'], ['année de la mini-frise', '.prog.is-on .prog-head span']];
      for (const [lab, s] of marks) {
        const m = document.querySelector(s); if (!m || !m.textContent && !m.offsetWidth) continue;
        const a = hit(v, m.getBoundingClientRect());
        if (a > 4) out.push({ kind: 'repère couvert', el: name(c), detail: `${lab} (${Math.round(a)} px²)` });
      }
    }
  }
  // Pli: its sheet stays on screen and off the mini-frise
  const sheet = document.querySelector('.pli-bubble:not([hidden]) .pli-sheet');
  if (sheet && shown(sheet)) {
    const p = document.querySelector('.prog.is-on');
    if (p && +getComputedStyle(p).opacity > 0.05) { const a = hit(clipOf(sheet), p.getBoundingClientRect()); if (a > 4) out.push({ kind: 'Pli sur la mini-frise', el: name(sheet), detail: `${Math.round(a)} px²` }); }
  }
  return out.map((o) => ({ ...o, where }));
}
'''


STILL_JS = """async () => {
  // Pli and its bubble glide (walk, bubble moving to a free place): measure once they stand still
  const box = () => [...document.querySelectorAll('.pli-bubble, .pli-carrier')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(','); }).join('|');
  // stable over two of Pli's placement rounds (every 300 ms)
  for (let i = 0, a = box(), n = 0; i < 30; i++) { await new Promise((r) => setTimeout(r, 200)); const b = box(); n = b === a && !document.querySelector('.pli-root[data-walk]') ? n + 1 : 0; if (n >= 3) return; a = b; }
}"""


def audit_museum(p, tag, shots, problems, extra_steps):
    p.evaluate('__musee.magnet = false')
    M = p.evaluate('({ segs: __musee.segs, total: __musee.total })')
    plan = [('entrée', 0)]
    n = 0
    for g in M['segs']:
        if g['t'] == 'room':
            for i, o in enumerate(g['objs']):
                n += 1
                plan.append((f'salle {g["r"]} · objet {i + 1}', o['at']))
        elif g['t'] in ('pass', 'out'):
            plan.append((f'passage {g.get("from") or 5} → {g.get("to") or "sortie"}', g['a'] + (g['b'] - g['a']) * 0.5))
    plan.append(('sortie', M['total']))
    found = []
    for where, y in plan:
        p.evaluate(f'scrollTo(0, {y})')
        p.wait_for_timeout(120)
        p.evaluate('__musee.applyNow()')
        p.evaluate(FRAME)
        p.wait_for_timeout(60)
        p.evaluate(STILL_JS)
        r = p.evaluate(AUDIT_JS, where)
        if r and shots:
            p.screenshot(path=str(OUT / f'debordement-{shots}-{tag}-{len(found):02d}.png'))
        found += r
    found += extra_steps(p, M)
    for f in found:
        f['view'] = tag
    problems += found
    return n


def pli_steps(p, M):
    """The keyboard controls once focused; Pli: a long tip over a cartel, its settings panel, the exit summary."""
    p.evaluate('scrollTo(0, 0)'); p.wait_for_timeout(150); p.evaluate('__musee.applyNow()')
    p.evaluate("document.querySelector('.kbd [data-go=\"3\"]').focus({ preventScroll: true })"); p.wait_for_timeout(400)
    out = p.evaluate(AUDIT_JS, 'commandes clavier au focus')
    p.evaluate('document.activeElement.blur()')
    if not p.evaluate('!!window.__pli'):
        return out
    segs = M['segs']
    first = next(g for g in segs if g['t'] == 'room')['objs'][0]['at']
    for where, y, act in (
            ('Pli · conseil sur un cartel', first, "__pli.pli.say('« Pluton devient planète naine » vous retient ? Planète naine : assez ronde, mais elle partage son orbite avec d’autres corps.', { id: 'essai', level: 'hint', actions: [{ label: 'Objet suivant', run: function () {} }] })"),
            ('Pli · réglages', first, "__pli.openSettings()"),
            ('Pli · sortie', M['total'], "__pli.pli.say('Merci de votre visite : 21 objets vus sur 24, en 3 min. La salle 2 vous attend encore.', { id: 'essai2', level: 'praise', actions: [{ label: 'Revoir la salle 2', run: function () {} }] })")):
        p.evaluate('__pli.pli.close()')
        p.evaluate(f'scrollTo(0, {y})'); p.wait_for_timeout(150); p.evaluate('__musee.applyNow()')
        p.evaluate(f'(() => {{ {act}; }})()')
        p.wait_for_timeout(1100)
        p.evaluate(STILL_JS)
        out += p.evaluate(AUDIT_JS, where)
    p.evaluate('__pli.pli.close()')
    return out


def audit_casse(p, url, tag):
    p.goto(url + 'casse/')
    p.wait_for_selector('.board-local', timeout=20000)
    p.evaluate('document.fonts.ready'); p.wait_for_timeout(500)
    r = p.evaluate(r'''() => {
      const out = [], vw = innerWidth;
      if (document.documentElement.scrollWidth > vw + 1) out.push({ kind: 'fenêtre', el: 'page', detail: `largeur ${document.documentElement.scrollWidth} px pour ${vw} px` });
      for (const e of document.querySelectorAll('body *')) {
        const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
        if (cs.position === 'fixed' || e.closest('canvas')) continue;
        let clipped = false; for (let a = e.parentElement; a; a = a.parentElement) { const c = getComputedStyle(a); if (c.overflowX !== 'visible') { const q = a.getBoundingClientRect(); if (r.left >= q.left - 1 && r.right <= q.right + 1) break; clipped = true; break; } }
        if (!clipped && (r.left < -1 || r.right > vw + 1)) out.push({ kind: 'fenêtre', el: e.tagName.toLowerCase() + '.' + [...e.classList].join('.'), detail: `${Math.round(r.left)} → ${Math.round(r.right)}` });
      }
      // the header holds on one line from 1024 px
      const h = document.querySelector('header'); if (h && vw >= 1024) {
        const kids = [...h.querySelectorAll('a, button, nav, h1, .brand, strong')].filter((k) => k.offsetWidth);
        const tops = new Set(kids.map((k) => Math.round(k.getBoundingClientRect().top / 8)));
        if (h.getBoundingClientRect().height > 90 || tops.size > 2) out.push({ kind: 'en-tête sur deux lignes', el: 'header', detail: `${Math.round(h.getBoundingClientRect().height)} px de haut` });
      }
      return out;
    }''')
    for f in r:
        f['where'] = '/casse/'; f['view'] = tag
    return r


def run(url, chrome, out, shots, only_views, with_sim):
    OUT.mkdir(parents=True, exist_ok=True)
    problems, errors, counts = [], [], {}
    with sync_playwright() as pw:
        launch = dict(args=GL_ARGS)
        if chrome:
            launch['executable_path'] = chrome
        b = pw.chromium.launch(**launch)
        for tag, ctx in VIEWS:
            if only_views and tag not in only_views:
                continue
            c = b.new_context(**ctx)
            p = c.new_page()
            p.on('console', lambda m, t=tag: m.type == 'error' and errors.append(f'[{t}] console : {m.text}'))
            p.on('pageerror', lambda e, t=tag: errors.append(f'[{t}] pageerror : {e}'))
            p.goto(url)
            p.wait_for_function(OPEN, timeout=30000)
            p.evaluate('document.fonts.ready')
            p.wait_for_timeout(3500)   # Pli's first greeting has appeared and settled
            before = len(problems)
            try:
                n = audit_museum(p, tag, shots and f'{out}', problems, pli_steps)
                if with_sim:
                    problems.extend(f | {'view': tag} for f in sim_steps(p))
                problems.extend(audit_casse(p, url, tag))
            except Exception as e:   # the software-rendered test browser sometimes crashes on small phones
                errors.append(f'[{tag}] arrêt du navigateur de test : {str(e)[:120]}')
                n = 0
            counts[tag] = len(problems) - before
            print(f'{tag:>18} : {counts[tag]:3d} débordement(s) · {n} objets', flush=True)
            c.close()
            (OUT / f'debordement-{out}.json').write_text(json.dumps({'counts': counts, 'problems': problems, 'errors': errors}, ensure_ascii=False, indent=1), encoding='utf-8')
        b.close()
    (OUT / f'debordement-{out}.json').write_text(json.dumps({'counts': counts, 'problems': problems, 'errors': errors}, ensure_ascii=False, indent=1), encoding='utf-8')
    uniq = {}
    for f in problems:
        uniq.setdefault((f['kind'], f['el'].split(' « ')[0]), []).append(f"{f['view']} · {f['where']} ({f['detail']})")
    for (k, e), w in sorted(uniq.items()):
        print(f'- {k} · {e} : {len(w)} fois, ex. {w[0]}')
    if errors:
        print('ERREURS console :\n' + '\n'.join(errors[:20]))
    total = sum(counts.values())
    print(f'TOTAL : {total} débordement(s), {len(errors)} erreur(s) console')
    sys.exit(1 if total or errors else 0)


def sim_steps(p):
    """Each simulation (door on the cartel → full-screen layer), measured like the rest; the brick-breaker inside its frame."""
    out = []
    for sim in p.evaluate("[...document.querySelectorAll('[data-sim]')].map((b) => b.dataset.sim)"):
        p.evaluate(f"__sim.open({sim!r})")
        p.wait_for_timeout(2500 if sim == 'casse' else 4000 if sim == 'clippy' else 900)
        out += p.evaluate(AUDIT_JS, f'simulation {sim}')
        if sim == 'casse':
            fr = p.frame_locator('.sim-frame')
            try:
                fr.locator('.board-local').wait_for(timeout=15000)
                w = p.evaluate("(() => { const d = document.querySelector('.sim-frame').contentDocument; return [d.documentElement.scrollWidth, d.documentElement.clientWidth]; })()")
                if w[0] > w[1] + 1:
                    out.append({'kind': 'fenêtre', 'el': 'casse dans la simulation', 'detail': f'largeur {w[0]} px pour {w[1]} px', 'where': 'simulation casse'})
            except Exception as e:
                out.append({'kind': 'chargement', 'el': 'casse dans la simulation', 'detail': str(e)[:80], 'where': 'simulation casse'})
        p.keyboard.press('Escape'); p.wait_for_timeout(500)
    return out


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://127.0.0.1:8765/')
    ap.add_argument('--chrome', default=os.environ.get('CHROME_PATH'))
    ap.add_argument('--out', default='audit')
    ap.add_argument('--shots', action='store_true')
    ap.add_argument('--views', help='liste séparée par des virgules (par défaut : toutes)')
    ap.add_argument('--sim', action='store_true', help='mesurer aussi les simulations')
    a = ap.parse_args()
    run(a.url, a.chrome, a.out, a.shots, a.views.split(',') if a.views else None, a.sim)
