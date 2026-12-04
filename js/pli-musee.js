/* Défi Mascotte : Pli, le coin corné des archives, guide le visiteur du musée.
   Le visiteur ne fait que défiler : Pli lit donc ce défilement (via les événements de js/main.js) et ne parle
   que dans cinq situations réelles, au plus 3 fois par visite en réglage normal :
     - arrêt long sur un cartel (≈ 20 s sans défiler)  → explication en deux mots, texte complet sur mobile ;
     - retours en arrière répétés (3 remontées en 90 s) → « Salle X sur 5 », objet suivant, début de la salle ;
     - arrivée en salle 5                               → pourquoi c'est flou, et lire sans le flou ;
     - défilement très rapide                           → l'arrêt doux pose sur chaque objet ;
     - sortie                                           → résumé du parcours (objets vus, durée).
   Contrôles : Échap ou « Chut » le font taire, réglage « discret ↔ bavard » gardé dans localStorage,
   petit format, et un mode « Clippy » volontairement insistant, pour comparer.
   Pli se tient toujours dans un coin libre : il change de côté selon le cartel affiché et décale sa bulle. */
(function () {
  'use strict';
  if (!window.Pli) return;

  var KEY = 'musee-pli-reglages';
  var cfg = {
    arret: 20000,          // ms sans défiler sur un même cartel
    perdu: 3,              // remontées…
    perduFenetre: 90000,   // …dans cette fenêtre
    rapide: 18,            // crans parcourus…
    rapideFenetre: 1500,   // …en si peu de temps
    clippy: 7000           // mode Clippy : il relance après ce silence
  };
  var FREQS = ['silent', 'discreet', 'normal'];
  var FREQ_TXT = {
    silent: ['Silencieux', 'Je ne parle que si vous m’appelez.'],
    discreet: ['Discret', 'Seulement si vous semblez perdu, une fois par visite.'],
    normal: ['Normal', 'Au plus 3 conseils par visite, quand ils servent.']
  };
  // Une explication ciblée par objet (clé « salle-objet »), en deux mots.
  var GLOSE = {
    '1-0': 'Film ouvert : les fichiers du film sont publiés, chacun peut les étudier et les réutiliser.',
    '1-1': 'Planète naine : assez ronde, mais elle partage son orbite avec d’autres corps.',
    '1-2': 'Multipoint : l’écran suit plusieurs doigts à la fois, d’où le zoom à deux doigts.',
    '1-3': 'La leçon du trombone : une aide qui interrompt finit désactivée. Je m’en souviens.',
    '1-4': 'Une chaîne de blocs : un registre public où chaque bloc garde l’empreinte du précédent.',
    '1-5': 'Ce boson trahit le champ qui donne leur masse aux particules.',
    '2-0': 'Les vignettes de résultats deviennent des briques : on casse la page elle-même.',
    '2-1': 'Une onde gravitationnelle étire et comprime l’espace-temps, comme une vague.',
    '2-2': '1,5 °C : la limite visée par rapport au climat d’avant l’industrie.',
    '2-3': 'Le premier étage, la partie la plus chère, peut enfin resservir.',
    '2-4': 'On voit l’ombre du trou noir, découpée sur un anneau de gaz brûlant.',
    '3-0': 'L’ARN messager donne aux cellules une recette provisoire, pas le virus.',
    '3-1': 'La forme d’une protéine décide de son rôle : la prédire fait gagner des mois.',
    '3-2': 'En infrarouge, Webb voit à travers la poussière, donc très loin dans le passé.',
    '3-3': 'Ignition : la cible rend plus d’énergie que les lasers ne lui en apportent.',
    '3-4': 'Ce cartel, c’est aujourd’hui : après lui commencent les souvenirs du futur.',
    '4-0': 'Souvenir imaginé : la traduction instantanée devient un outil d’école.',
    '4-1': 'Souvenir imaginé : un béton qui stocke du CO₂ au lieu d’en ajouter.',
    '4-2': 'Souvenir imaginé : viser la partie du virus qui ne change presque pas.',
    '4-3': 'Souvenir imaginé : recycler les batteries plutôt que creuser de nouvelles mines.',
    '5-0': 'Souvenir lointain : la glace des cratères donnerait eau, oxygène et carburant.',
    '5-1': 'Le chantier existe depuis 2007 ; son achèvement, lui, est imaginé.',
    '5-2': 'Souvenir lointain : la fusion de 2022 devenue l’électricité d’une ville.',
    '5-3': 'Ce souvenir est effacé exprès : 2046 reste à écrire.'
  };
  var CLIPPY = [
    'On dirait que vous visitez un musée ! Voulez-vous de l’aide ?',
    'Cet objet a l’air passionnant ! Voulez-vous que je vous en parle ?',
    'Encore un objet ! Saviez-vous que vous pouvez faire défiler ?',
    'Vous ne bougez plus. Tout va bien ? Je peux aider !'
  ];

  var prefs = load();
  var M = null, pli = null, root = null, bubble = null;
  var t0 = Date.now(), visitStart = 0, userPlaced = false, side = null, lastProactive = false, openTip = null;
  var s5 = false, exitDone = false, nClippy = 0, clippyTimer = 0, stopTimer = 0, arretVu = {};
  var narrow = matchMedia('(max-width: 760px)');

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* stockage indisponible */ } }
  function now() { return Date.now(); }
  function text(el, sel) { var n = el && el.querySelector(sel); return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function inRoom() { return M.room >= 1 && M.room <= 5; }
  function cardKey() { return inRoom() && M.card && +M.card.split('-')[0] === M.room ? M.card : null; }
  function roomName(r) { var h = document.getElementById(r === 6 ? 'tSortie' : 't' + r); return h ? h.textContent.trim() : ''; }
  function where() {
    var k = cardKey();
    if (!k) return inRoom() ? 'Vous entrez en salle ' + M.room + ' sur 5, « ' + roomName(M.room) + ' ».' : 'Vous êtes à l’entrée du musée.';
    var i = +k.split('-')[1];
    return 'Vous êtes en salle ' + M.room + ' sur 5, objet ' + (i + 1) + ' sur ' + M.cards[M.room] + '.';
  }
  function seenCount() { return M.seen.size; }
  function totalCount() { return M.cards.reduce(function (a, b) { return a + b; }, 0); }

  /* --- les aides qui font la chose --- */
  // aller à une salle par son ancre (#salle-n) : le moteur de visite glisse jusqu'à elle
  function goRoom(n) {
    var h = n === 0 ? '#entree' : n === 6 ? '#sortie' : '#salle-' + n;
    if (location.hash === h) M.go(n); else location.hash = h;
  }
  function longText(key) {
    var c = M.cardEl(key);
    if (!c) return;
    c.classList.add('musee-long');
    var live = document.getElementById('live');
    if (live) live.textContent = text(c, 'h3') + ' ' + text(c, '.c-long');
  }
  function setNet(on) {
    document.documentElement.classList.toggle('musee-net', on);
    var live = document.getElementById('live');
    if (live) live.textContent = on ? 'Salle 5 : les souvenirs sont affichés sans flou.' : 'Salle 5 : le flou des souvenirs est revenu.';
  }
  function firstMissing() {
    for (var r = 1; r <= 5; r++) for (var i = 0; i < M.cards[r]; i++) if (!M.seen.has(r + '-' + i)) return r;
    return 0;
  }

  /* --- les règles : une par situation, plus le menu « à la demande » --- */
  var rules = [
    { id: 'musee-arret', on: 'musee:arret', level: 'hint', maxShows: 2, cooldown: 120000,
      text: function (c, d) { return '« ' + d.titre + ' » vous retient ? ' + d.glose; },
      why: 'Vous êtes resté plus de 20 secondes sur ce cartel sans faire défiler.',
      actions: [{ label: function (c, d) { return d.court ? 'Lire le texte complet' : 'Objet suivant'; },
        run: function (c, d) { if (d.court) longText(d.key); else M.step(1); } }] },
    { id: 'musee-perdu', on: 'musee:perdu', level: 'blocker', maxShows: 2, cooldown: 120000,
      text: function (c, d) { return d.ou + ' Pour avancer, faites défiler vers le bas.'; },
      why: 'Vous êtes remonté plusieurs fois en peu de temps.',
      actions: [{ label: 'Objet suivant', run: function () { M.step(1); } },
        { label: function (c, d) { return 'Début de la salle ' + d.r; }, run: function (c, d) { goRoom(d.r); } }] },
    { id: 'musee-salle5', on: 'musee:salle5', level: 'hint', maxShows: 1, context: 'salle-5',
      text: 'Salle 5 : plus le souvenir est lointain, plus il s’efface. Le flou est voulu.',
      why: 'Vous venez d’entrer dans la salle 5, celle des souvenirs qui s’effacent.',
      actions: [{ label: 'Lire sans le flou', run: function () { setNet(true); } }] },
    { id: 'musee-rapide', on: 'musee:rapide', level: 'hint', maxShows: 1,
      text: function () {
        return M.reduce ? 'Vous allez vite ! La flèche bas avance d’un objet à la fois.'
          : 'Vous allez vite ! Ralentissez : l’arrêt doux vous pose sur chaque objet.';
      },
      why: 'Vous avez passé plusieurs objets en moins de deux secondes.',
      actions: [{ label: function (c, d) { return 'Revenir au début de la salle ' + d.r; }, run: function (c, d) { goRoom(d.r); } }] },
    { id: 'musee-sortie', on: 'musee:sortie', level: 'praise', mood: 'happy', maxShows: 1,
      text: function (c, d) {
        return 'Merci de votre visite : ' + d.vus + ' objets vus sur ' + d.total + ', en ' + d.min + ' min.' +
          (d.manque ? ' La salle ' + d.manque + ' vous attend encore.' : '');
      },
      why: 'Vous êtes arrivé à la sortie du musée.',
      actions: [{ label: function (c, d) { return d.manque ? 'Revoir la salle ' + d.manque : 'Revenir à l’entrée'; },
        run: function (c, d) { goRoom(d.manque || 0); } }] },

    // à la demande (clic sur Pli, ou Alt+Maj+B)
    { id: 'ask-ou', on: 'ask', label: 'Où en suis-je ?',
      text: function () { return where() + ' ' + seenCount() + ' objets vus sur ' + totalCount() + '.'; },
      actions: [{ label: 'Objet suivant', run: function () { M.step(1); } }] },
    { id: 'ask-salle', on: 'ask', when: function () { return inRoom(); },
      label: function () { return 'Revenir au début de la salle ' + M.room; },
      text: function () { return 'Je vous ramène au premier objet de la salle ' + M.room + ', « ' + roomName(M.room) + ' ».'; },
      actions: [{ label: 'Y aller', run: function () { goRoom(M.room); } }] },
    { id: 'ask-long', on: 'ask', when: function () { return M.mobile && !!cardKey(); },
      label: 'Lire ce cartel en entier',
      text: 'Le texte complet s’affiche dans le cartel, à la place du résumé.',
      actions: [{ label: 'Afficher', run: function () { longText(cardKey()); } }] },
    { id: 'ask-net', on: 'ask', when: function () { return M.room === 5; },
      label: function () { return document.documentElement.classList.contains('musee-net') ? 'Remettre le flou' : 'Lire sans le flou'; },
      text: 'Le flou raconte l’oubli. Vous pouvez l’enlever pour lire, puis le remettre.',
      actions: [{ label: 'Changer', run: function () { setNet(!document.documentElement.classList.contains('musee-net')); } }] },
    { id: 'ask-reglages', on: 'ask', label: 'Régler Pli : discret ↔ bavard',
      text: 'Choisissez combien je parle. Votre choix est gardé pour la prochaine visite.',
      actions: [{ label: 'Ouvrir les réglages', keepOpen: true, run: function () { openSettings(); } }] }
  ];

  /* --- réglages : un curseur à trois crans, le petit format, le mode Clippy --- */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  Pli.registerContent('musee-reglages', function () {
    var f = FREQS.indexOf(pli.getFrequency());
    var out = el('p', { class: 'mp-out', id: 'mp-out', 'aria-live': 'polite' });
    var range = el('input', { type: 'range', id: 'mp-freq', min: 0, max: 2, step: 1, value: f < 0 ? 2 : f, 'aria-describedby': 'mp-out' });
    function show() {
      var t = FREQ_TXT[FREQS[+range.value]];
      range.setAttribute('aria-valuetext', t[0]);
      out.textContent = t[0] + ' : ' + t[1];
    }
    range.addEventListener('input', function () { pli.setFrequency(FREQS[+range.value]); show(); });
    show();
    var mini = el('input', { type: 'checkbox', id: 'mp-mini', checked: isMini(),
      onchange: function () { prefs.mini = mini.checked; save(); applyMini(); } });
    var clip = el('input', { type: 'checkbox', id: 'mp-clippy', checked: !!prefs.clippy,
      onchange: function () { setClippy(clip.checked); range.value = FREQS.indexOf(pli.getFrequency()); show(); } });
    var box = el('div', { class: 'mp-reglages' }, [
      el('label', { for: 'mp-freq', class: 'mp-lab', text: 'Quand puis-je parler ?' }),
      el('div', { class: 'mp-range' }, [el('span', { 'aria-hidden': 'true', text: 'discret' }), range, el('span', { 'aria-hidden': 'true', text: 'bavard' })]),
      out,
      el('label', { class: 'mp-check' }, [mini, ' Petit format (Pli réduit)']),
      el('label', { class: 'mp-check' }, [clip, ' Mode Clippy : insistant, pour comparer']),
      el('button', { type: 'button', class: 'mp-chut', text: 'Chut : se taire 15 minutes', onclick: function () { pli.dismiss(); setTimeout(function () { pli.mute('15'); }, 50); } })
    ]);
    return { el: box, maxWidth: 340, focus: range };
  });
  function openSettings() { pli.present({ type: 'musee-reglages', title: 'Réglages de Pli' }); }

  /* --- petit format --- */
  function isMini() { return typeof prefs.mini === 'boolean' ? prefs.mini : narrow.matches; }
  function applyMini() { if (root) root.toggleAttribute('data-mini', isMini()); place(); }

  /* --- mode Clippy : volontairement insistant (pour comparer) --- */
  function setClippy(on) {
    if (on && !prefs.clippy) { prefs.freqAvant = pli.getFrequency(); pli.setFrequency('normal'); }
    if (!on && prefs.clippy && prefs.freqAvant) pli.setFrequency(prefs.freqAvant);
    prefs.clippy = on; save();
    if (root) root.toggleAttribute('data-clippy', on);
    clearTimeout(clippyTimer);
  }
  function clippySay(extra) {
    if (!prefs.clippy || pli.isMuted() || !inRoom()) return;
    if (openTip && openTip.rule !== 'clippy' && bubbleOpen()) return;   // une vraie aide affichée n'est pas écrasée
    if (bubbleOpen() && openTip && openTip.rule === 'clippy') pli.close();
    var k = cardKey(), t = k ? text(M.cardEl(k), 'h3').replace(/[.…]+$/, '') : '';
    var msg = extra || (t && nClippy % 2 ? 'Vous regardez « ' + t + ' » ! Voulez-vous que je vous aide ?' : CLIPPY[nClippy % CLIPPY.length]);
    nClippy++;
    setTimeout(function () {
      pli.say(msg, { id: 'clippy', level: 'praise', mood: 'happy', why: 'Mode Clippy : je parle à chaque objet, exprès.',
        actions: [{ label: 'Quitter le mode Clippy', run: function () { setClippy(false); } }] });
    }, 250);
  }

  /* --- placement : un coin libre, jamais sur le cartel --- */
  function bubbleOpen() { return bubble && !bubble.hidden; }
  function cartelRect() {
    var k = cardKey(), c = k && M.cardEl(k);
    if (!c && M.room === 6) c = document.querySelector(M.mobile ? '.exit-inner' : '.exit-actions');   // à la sortie : ne pas couvrir les commandes (ni le titre sur petit écran)
    return c ? c.getBoundingClientRect() : null;
  }
  function overlap(a, b) {
    var x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)), y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return x * y;
  }
  function place() {
    if (!pli) return;
    if (!userPlaced) {
      var c = cartelRect(), w = innerWidth, h = innerHeight, zone = Math.min(330, w);
      var s = 1;
      if (c) {
        // la zone de Pli et de sa bulle, à gauche ou à droite, en bas de l'écran
        var L = overlap(c, { left: 0, right: zone, top: h - 340, bottom: h }), R = overlap(c, { left: w - zone, right: w, top: h - 340, bottom: h });
        s = L < R ? 0 : 1;
        // dans la galerie blanche (grand écran), le tableau occupe le côté opposé au cartel : Pli se tient sous le cartel
        if (document.body.classList.contains('galerie') && w > 760) s = (c.left + c.right) / 2 < w / 2 ? 0 : 1;
      }
      // un peu en retrait du bord : ses bras, quand il se tourne, ne sortent pas de l'écran
      var lw = (root.querySelector('.pli-launcher') || {}).offsetWidth || 68, room = Math.max(1, document.documentElement.clientWidth - lw);
      if (s !== side) { side = s; root.setAttribute('data-side', s ? 'droite' : 'gauche'); pli.setHome(s ? Math.max(0, room - 24) / room : Math.min(1, 24 / room)); }
    }
    fitBubble();
  }
  // la bulle telle qu'on la voit : la feuille et le chapeau de papier posé dessus
  function bubbleBox() {
    var r = ['.pli-sheet', '.pli-sheet-hat'].map(function (s) { var e = bubble.querySelector(s); return e && e.getBoundingClientRect(); })
      .filter(function (x) { return x && x.width; });
    if (!r.length) r = [bubble.getBoundingClientRect()];
    var b = { left: Math.min.apply(null, r.map(function (x) { return x.left; })), right: Math.max.apply(null, r.map(function (x) { return x.right; })),
      top: Math.min.apply(null, r.map(function (x) { return x.top; })), bottom: Math.max.apply(null, r.map(function (x) { return x.bottom; })) };
    b.height = b.bottom - b.top;
    return b;
  }
  // la bulle ne recouvre pas le cartel : elle monte au-dessus, ou se loge dans la plus grande place libre
  // (recalculé d'un coup, sans image intermédiaire : remise à zéro, mesure, nouvelle place)
  function fitBubble() {
    if (!root) return;
    var open = bubbleOpen() && !bubble.hasAttribute('data-free');
    var c = open ? cartelRect() : null;
    root.removeAttribute('data-bulle'); root.removeAttribute('data-serre'); root.removeAttribute('data-haut');
    document.documentElement.classList.remove('pli-sur-frise');
    root.style.removeProperty('--mp-bas'); root.style.removeProperty('--mp-max'); root.style.removeProperty('--mp-max-h');
    if (!open) return;
    placeBubble();
    // trop haute pour l'écran (petite fenêtre, réglages) : son contenu défile à l'intérieur, sous l'en-tête
    var hd = document.querySelector('.hd'), top = (hd ? hd.getBoundingClientRect().bottom : 0) + 6, b = bubbleBox();
    if (b.top < top) {
      var sheet = bubble.querySelector('.pli-sheet');
      if (sheet && sheet.offsetHeight) { root.setAttribute('data-haut', ''); root.style.setProperty('--mp-max-h', Math.max(90, Math.round(sheet.offsetHeight - (top - b.top))) + 'px'); }
    }
  }
  function placeBubble() {
    var c = cartelRect();
    var b = bubbleBox();
    // la mini-frise du bas est un repère : la bulle reste au-dessus d'elle
    var pg = document.querySelector('.prog.is-on'), pr = pg && pg.getBoundingClientRect();
    if (pr) pr = { left: pr.left, right: pr.right, top: pr.top - 26, bottom: pr.bottom };   // avec l'année, au-dessus du trait
    var onProg = pr && overlap(pr, b) > 0;
    if (!(c && overlap(c, b)) && !onProg) return;
    var h = innerHeight, hd = document.querySelector('.hd'), top = hd ? hd.getBoundingClientRect().bottom : 0;
    var floor = pr && Math.min(pr.right, b.right) > Math.max(pr.left, b.left) ? pr.top - 6 : h - 8;
    var make = function (fl) {
      return (c ? [{ top: top + 6, bottom: c.top - 8 }, { top: c.bottom + 8, bottom: fl }] : [{ top: top + 6, bottom: fl }])
        .map(function (z) { z.h = z.bottom - z.top; return z; }).filter(function (z) { return z.h > 64; });
    };
    var bands = make(floor);
    // pas de place entre le cartel et la mini-frise : la bulle prend la place de la mini-frise, le temps d'être lue
    var big = function (bs) { return bs.some(function (z) { return z.h >= Math.min(b.height, 120); }); };
    if (floor < h - 8 && !big(bands)) { var b2 = make(h - 8); if (big(b2) || !bands.length) { bands = b2; document.documentElement.classList.add('pli-sur-frise'); } }
    if (!bands.length) return;
    var fits = function (bb) { return bands.filter(function (z) { return z.h >= bb.height; })[0]; };
    // dans la galerie, sur petit écran, la bande au-dessus du cartel est aussi celle du tableau : la feuille se fait compacte
    if (document.body.classList.contains('galerie') && innerWidth <= 760) { root.setAttribute('data-serre', ''); b = bubbleBox(); }
    var fit = fits(b);
    // trop peu de place : la feuille se fait compacte (le texte et son action ; × et Échap restent)
    if (!fit) { root.setAttribute('data-serre', ''); b = bubbleBox(); fit = fits(b); }
    if (!fit) {
      fit = bands.sort(function (a, z) { return z.h - a.h; })[0];
      var paper = bubble.querySelector('.pli-paper');
      if (paper) root.style.setProperty('--mp-max', Math.max(60, Math.round(paper.offsetHeight - (b.height - fit.h))) + 'px');
    }
    root.setAttribute('data-bulle', '');
    // le bas de la bulle se pose en bas de la place libre (la feuille est en bas de la bulle, le chapeau au-dessus)
    root.style.setProperty('--mp-bas', Math.round(h - fit.bottom) + 'px');
  }

  /* --- les signaux : ce que fait la main du visiteur --- */
  var lastInput = 0, lastY = 0, down = 0, up = 0, armed = false, ups = [], moves = [];
  function hand(e) {
    if (e.type === 'keydown' && !/^(Arrow(Up|Down)|Page(Up|Down)| )$/.test(e.key)) return;
    lastInput = now();
  }
  ['wheel', 'touchmove', 'touchend', 'keydown'].forEach(function (t) { addEventListener(t, hand, { passive: true, capture: true }); });

  function onScroll() {
    if (!M) return;
    var y = scrollY, dy = y - lastY, t = now();
    lastY = y;
    armStop();
    if (t - lastInput > 400 || !dy) return;            // une glissade du moteur, pas la main du visiteur
    // défilement très rapide
    moves.push([t, Math.abs(dy)]);
    moves = moves.filter(function (m) { return t - m[0] < cfg.rapideFenetre; });
    var sum = moves.reduce(function (a, m) { return a + m[1]; }, 0);
    if (sum > cfg.rapide * M.CRAN && inRoom()) { moves = []; emit('musee:rapide', { r: M.room }); }
    // retours en arrière : une remontée compte quand elle suit une descente
    if (dy > 0) { down += dy; if (down > M.CRAN) { armed = true; up = 0; } }
    else {
      down = 0; up -= dy;
      if (armed && up >= 1.5 * M.CRAN) {
        armed = false; up = 0;
        ups.push(t); ups = ups.filter(function (u) { return t - u < cfg.perduFenetre; });
        if (ups.length >= cfg.perdu && inRoom()) { ups = []; emit('musee:perdu', { r: M.room, ou: where() }); }
      }
    }
  }
  // arrêt long : aucun défilement pendant cfg.arret sur le même cartel
  function armStop() {
    clearTimeout(stopTimer); stopTimer = setTimeout(stopped, cfg.arret);
    clearTimeout(clippyTimer); if (prefs.clippy) clippyTimer = setTimeout(function () { clippySay(CLIPPY[3]); }, cfg.clippy);
  }
  function stopped() {
    var k = cardKey();
    if (document.hidden || bubbleOpen()) { armStop(); return; }
    if (!k || arretVu[k]) return;
    var c = M.cardEl(k);
    if (!c || +getComputedStyle(c).opacity < 0.5) return;
    arretVu[k] = true;
    emit('musee:arret', { key: k, titre: text(c, 'h3').replace(/\s*\(titre effacé\)/, '').replace(/[.]+$/, ''), glose: GLOSE[k] || '', court: M.mobile });
  }
  function emit(type, d) { if (pli) pli.emit(type, d || {}); }

  function onState(e) {
    var d = e.detail;
    place(); setTimeout(place, 750);
    armStop();
    var ctx = d.room >= 1 && d.room <= 5 ? 'salle-' + d.room : d.room === 6 ? 'sortie' : 'entree';
    pli.setContext(ctx);
    // un conseil sur un objet se replie quand l'objet change ; un conseil sur une salle, quand la salle change
    if (openTip && bubbleOpen() && lastProactive) {
      if (d.kind === 'cartel' && (openTip.rule === 'musee-arret' || openTip.rule === 'clippy')) pli.close();
      else if (d.kind === 'salle' && openTip.room !== d.room && now() - openTip.at > 1500) pli.close();
    }
    if (d.kind === 'salle' && d.room === 5 && !s5) { s5 = true; emit('musee:salle5'); }
    if (d.kind === 'salle' && d.room === 6 && !exitDone) {
      exitDone = true;
      emit('musee:sortie', { vus: seenCount(), total: totalCount(), min: Math.max(1, Math.round((now() - visitStart) / 60000)), manque: firstMissing() });
    }
    if (d.kind === 'cartel') clippySay();
  }

  /* --- Échap : Pli se tait (15 minutes) quand il a pris la parole de lui-même --- */
  addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !pli || !bubbleOpen() || document.documentElement.classList.contains('sim-open')) return;
    if (bubble.querySelector('.pli-screen, .pli-list, fieldset')) return;   // un menu ouvert : Pli le ferme lui-même
    if (!lastProactive && !bubble.dataset.intro) return;
    e.preventDefault(); e.stopImmediatePropagation();
    pli.mute('15');
  }, true);

  /* --- démarrage : une fois le moteur de visite prêt --- */
  function ready() { return window.__musee && window.__musee.total > 0; }
  function start() {
    if (pli || !ready()) return;
    M = window.__musee;
    Pli.i18n.fr.intro = 'Bonjour, je suis Pli, le coin corné des archives. Je parle peu ; Échap ou « Chut » me fait taire.';
    pli = Pli.create({
      lang: 'fr', rules: rules, storageKey: 'musee-pli', autoSensors: false, bookmark: false, position: 'end',
      onEvent: function (type, d) {
        if (type === 'say') { lastProactive = !!(d && d.proactive); openTip = { rule: d && d.rule, room: M.room, at: now() }; requestAnimationFrame(fitBubble); }
        if (type === 'gesture' && d === 'move') { userPlaced = true; pli.setHome(null); }   // le visiteur l'a déplacé : sa place est respectée
      }
    });
    root = document.querySelector('.pli-root'); bubble = root.querySelector('.pli-bubble');
    // la bulle s'ouvre ou se ferme : on la loge hors du cartel ; fermée, plus rien n'est « spontané »
    new MutationObserver(function () { if (!bubbleOpen()) { lastProactive = false; openTip = null; } requestAnimationFrame(fitBubble); })
      .observe(bubble, { attributes: true, attributeFilter: ['hidden'], childList: true });
    // son contenu grandit (texte, menu) : elle se reloge tout de suite, sans attendre
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(fitBubble); }).observe(bubble);
    root.toggleAttribute('data-clippy', !!prefs.clippy);
    applyMini();
    visitStart = now(); lastY = scrollY;
    document.addEventListener('musee:etat', onState);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', function () { side = null; place(); });
    narrow.addEventListener('change', applyMini);
    setInterval(function () { if (bubbleOpen()) fitBubble(); }, 300);   // le cartel bouge (salle 4, salle 5) : la bulle suit
    pli.setContext(inRoom() ? 'salle-' + M.room : 'entree');
    armStop();
    window.__pli = { pli: pli, cfg: cfg, prefs: prefs, place: place, setClippy: setClippy, openSettings: openSettings,
      get signaux() { return { remontees: ups.length, arme: armed, haut: up, bas: down, dernierGeste: lastInput }; } };
  }
  document.addEventListener('musee:pret', start);
  start();
})();
