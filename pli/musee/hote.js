/* Pli × Musée 2046 : intégration dans la page (l'hôte).
   - crée Pli (pli/pli.js) avec les règles du musée (regles.js) et le branche sur la détection (contexte.js) ;
   - suit le thème de la salle, la pause des animations (touche P) et la salle courante ;
   - fournit les actions de Pli en passant par les commandes du musée lui-même ;
   - ajoute un contenu numérique réel : le plan du musée (les cartels, vus ou non), présenté par Pli en mode numérique ;
   - ne laisse pas les touches de visite du musée (flèches, espace, P…) agir quand le focus est dans Pli.
   Désactiver Pli : ?pli=0 dans l'adresse (ou ne pas charger ces scripts) ; le musée fonctionne sans lui. */
(function (g) {
  'use strict';
  var NS = g.PliMusee, doc = document, html = doc.documentElement;
  if (!g.Pli || !NS || !NS.contexte || !NS.regles) return;
  if (/[?&]pli=0(&|$)/.test(g.location.search)) return;

  var reduce = g.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var THEMES = { frost: 'light', light: 'light', night: 'dark' };   // thème de la salle → matière de Pli (papier clair ou « papier à la lampe »)
  var pli = null, E = NS.etat;

  /* ---------- actions : les commandes du musée, jamais un raccourci qui le contourne ---------- */
  function bouton(sel) { return doc.querySelector('.kbd ' + sel); }
  var A = {
    allerSalle: function (r) { var b = bouton('[data-go="' + r + '"]'); if (b) b.click(); },
    etape: function (d) { var b = bouton('[data-step="' + (d > 0 ? 1 : -1) + '"]'); if (b) b.click(); },
    basculerPause: function () { var b = bouton('[data-pause]'); if (b) b.click(); },
    enPause: function () { return html.classList.contains('paused'); },
    // Aller à un objet précis : position du palier lue dans le musée ; à défaut, le début de sa salle.
    allerCartel: function (r, i) {
      var m = g.__musee, k = E.gi(r, i);
      NS.contexte.voulu(k);   // l'utilisateur a choisi cet objet : les objets franchis en route ne sont pas « passés »
      if (m && m.stops && m.stops.length === E.total + 2) g.scrollTo({ top: m.stops[1 + k], behavior: reduce ? 'auto' : 'smooth' });
      else A.allerSalle(r);
    },
    presenter: function (c) { if (pli) pli.present(c); }
  };

  /* ---------- contenu numérique : le plan du musée ---------- */
  function el(tag, attrs, kids) {
    var e = doc.createElement(tag);
    for (var k in attrs || {}) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  g.Pli.registerContent('plan-musee', function () {
    var first = null, wrap = el('div', { class: 'pli-musee-plan' });
    wrap.appendChild(el('p', { class: 'pli-musee-plan-n', text: 'Vus : ' + E.vus.size + ' sur ' + E.total + '. Choisissez un objet pour y aller.' }));
    for (var r = 1; r <= 5; r++) {
      var info = E.infoSalle(r), ol = el('ol');
      E.cartels[r].forEach(function (_, i) {
        var R = r, c = E.cartelInfo(R, i), vu = E.vus.has(E.gi(R, i)), ici = !!(E.cartel && E.cartel.r === R && E.cartel.i === i);
        var b = el('button', { type: 'button', class: 'pli-musee-obj' + (vu ? ' is-vu' : '') + (ici ? ' is-ici' : ''),
          'aria-label': c.annee + ', ' + c.titre + (ici ? ', vous êtes ici' : vu ? ', déjà vu' : ', pas encore vu') }, [
          el('span', { class: 'pli-musee-an', 'aria-hidden': 'true', text: String(c.annee) }),
          el('span', { class: 'pli-musee-t', 'aria-hidden': 'true', text: c.titre }),
          el('span', { class: 'pli-musee-etat', 'aria-hidden': 'true', text: ici ? 'ici' : vu ? '✓ vu' : 'à voir' })]);
        b.addEventListener('click', function () { if (pli) pli.dismiss(); A.allerCartel(R, i); });
        if (!first && !vu) first = b;
        ol.appendChild(el('li', {}, [b]));
      });
      wrap.appendChild(el('section', { 'aria-label': info.kicker + ', ' + info.nom }, [el('h4', { text: info.kicker + ' · ' + info.nom }), ol]));
    }
    // Flèches haut/bas, Début/Fin : d'un objet à l'autre dans le plan (le musée, lui, ne bouge pas)
    wrap.addEventListener('keydown', function (e) {
      var all = [].slice.call(wrap.querySelectorAll('.pli-musee-obj')), k = all.indexOf(doc.activeElement), to = null;
      if (k < 0) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to = all[Math.min(all.length - 1, k + 1)];
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to = all[Math.max(0, k - 1)];
      else if (e.key === 'Home') to = all[0];
      else if (e.key === 'End') to = all[all.length - 1];
      if (to) { e.preventDefault(); to.focus(); }
    });
    return { el: wrap, maxWidth: 520, focus: first || wrap.querySelector('button') };
  }, { digital: true });

  var STYLE = [
    '.pli-musee-plan{max-height:min(56vh,440px);overflow:auto;font:14px/1.35 system-ui,"Segoe UI",sans-serif;padding-inline-end:4px}',
    '.pli-musee-plan-n{margin:0 0 6px;font-size:13px;opacity:.85}',
    '.pli-musee-plan h4{margin:10px 0 4px;font-size:12px;font-weight:600;letter-spacing:.04em;opacity:.8}',
    '.pli-musee-plan ol{list-style:none;margin:0;padding:0;display:grid;gap:2px}',
    '.pli-musee-obj{all:unset;pointer-events:auto;box-sizing:border-box;display:grid;grid-template-columns:3.2em 1fr auto;gap:8px;align-items:center;width:100%;min-height:40px;padding:4px 8px;border-radius:8px;cursor:pointer}',
    '.pli-musee-obj:hover{background:rgba(111,243,232,.12)}',
    '.pli-musee-obj:focus-visible{outline:2px solid #6FF3E8;outline-offset:1px}',
    '.pli-musee-an{font-variant-numeric:tabular-nums;opacity:.8}',
    '.pli-musee-etat{font-size:12px;opacity:.75;white-space:nowrap}',
    '.pli-musee-obj.is-ici .pli-musee-etat{opacity:1;font-weight:700}',
    '@media (forced-colors:active){.pli-musee-obj:focus-visible{outline-color:Highlight}}'
  ].join('\n');

  /* ---------- démarrage ---------- */
  function demarrer() {
    if (!doc.getElementById('pli-musee-style')) doc.head.appendChild(el('style', { id: 'pli-musee-style', text: STYLE }));
    // paramètres réservés aux tests (tools/captures.py --only veille) : sauts de veille accélérés, langue, coin
    var q = g.location.search, test = /[?&]pli_test=veille(&|$)/.test(q);
    var qLang = (q.match(/[?&]pli_lang=(fr|en|ar)(&|$)/) || [])[1], qPos = (q.match(/[?&]pli_pos=(start|end)(&|$)/) || [])[1];
    pli = g.Pli.create(Object.assign({
      name: 'Pli', lang: qLang || 'fr', position: qPos || 'end', storageKey: 'pli-musee',
      theme: THEMES[html.dataset.theme] || 'light', bookmark: false, avoidText: true,   // salles en calques : la place libre change d'un objet à l'autre
      rules: NS.regles(A),
      onEvent: function (type, detail) { (NS.journal = NS.journal || []).push([type, detail]); if (NS.journal.length > 200) NS.journal.shift(); }
    }, test ? { sleepHopEvery: [600, 1200], sleepBlinkEvery: [400, 600] } : {}));
    NS.pli = g.pliMusee = pli;

    NS.contexte.demarrer({
      salle: function (r, info) { pli.setContext(info.id, { label: info.label, salle: r }); },
      theme: function (t) { pli.setTheme(THEMES[t] || 'light'); },
      pause: function (p) { pli.pause(p); },
      evenement: function (type, detail) { pli.emit(type, detail); }
    });

    // Focus dans Pli : les touches de visite (flèches, espace, Début/Fin, P) restent à Pli, la visite ne bouge pas.
    // Le musée se pilote au défilement : il faut aussi empêcher le défilement natif de la page que ces touches provoquent.
    var KEYS = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1, ' ': 1, p: 1, P: 1 };
    var root = doc.querySelector('.pli-root');
    if (root) root.addEventListener('keydown', function (e) {
      var t = e.target;
      if (!KEYS[e.key] || !t.closest || !t.closest('.pli-bubble')) return;
      e.stopPropagation();
      if (e.defaultPrevented || e.key === 'p' || e.key === 'P') return;
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;                    // les champs gardent leurs touches (boutons radio des réglages…)
      if (e.key === ' ' && /^(BUTTON|A|SUMMARY)$/.test(t.tagName)) return;          // espace active le bouton
      e.preventDefault();
    });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})(window);
