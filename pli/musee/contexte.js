/* Pli × Musée 2046 : détection du contexte.
   Le musée n'est pas modifié : on observe seulement ce qu'il écrit déjà dans la page.
   Signaux réels (écrits par js/main.js) :
   - html[data-room]  : 0 entrée, 1 à 5 salles, 6 sortie ;
   - #live            : annonce aria-live de chaque cartel qui s'affiche ;
   - #progRoom        : « Salle 3 sur 5 · objet 2 sur 5 » ;
   - html[data-theme] : frost, night ou light ; html.paused : animations en pause (touche P) ;
   - le défilement lui-même (sens, arrêts, butées en haut et en bas de la page) ;
   - l'absence de toute action (inactivité).
   Sortie : des événements (type, détail) pour Pli, et l'état de la visite (PliMusee.etat). */
(function (g) {
  'use strict';
  var NS = g.PliMusee = g.PliMusee || {};
  var doc = document, html = doc.documentElement;

  var DELAI_ENTREE = 9000;     // ms sans défiler à l'entrée avant de proposer de l'aide
  var DELAI_ARRET = 1800;      // ms d'arrêt avant de signaler des objets passés
  var DELAI_SOUVENIR = 2500;   // ms passées sur un souvenir abîmé avant de proposer son texte
  var DELAI_VU = 800;          // ms à l'écran pour qu'un cartel compte comme vu (une glissade en affiche en passant)
  var DELAI_SALLE = 600;       // ms dans une salle avant de la considérer comme visitée (une glissade en traverse)
  var FENETRE_HESITATION = 8000, DEMI_TOURS = 4;
  var DELAI_INACTIF = 30000;   // ms sans aucune action (molette, touche, doigt, clic, défilement) avant de relancer le visiteur
  var FENETRE_BUTEE = 2500, COUPS_BUTEE = 3;   // gestes contre le haut ou le bas de la page en peu de temps : le visiteur est bloqué

  function texte(el, sel) { var e = el && el.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }

  // Les cartels, lus dans le HTML du musée (21 aujourd'hui ; le compte n'est jamais écrit en dur).
  var cartels = [null], offset = [0, 0], total = 0;
  for (var r = 1; r <= 5; r++) {
    cartels[r] = [].slice.call(doc.querySelectorAll('#salle-' + r + ' .cartels > .cartel'));
    offset[r] = total; total += cartels[r].length;
  }
  function gi(r, i) { return offset[r] + i; }
  function depuisGi(k) { for (var r = 1; r <= 5; r++) if (k < offset[r] + cartels[r].length) return { r: r, i: k - offset[r] }; return null; }

  function infoSalle(r) {
    if (r === 0) return { id: 'entree', label: 'l’entrée du musée' };
    if (r === 6) return { id: 'sortie', label: 'la sortie du musée' };
    var sec = doc.getElementById('salle-' + r), k = texte(sec, '.kicker'), n = texte(sec, '.room-head h2');
    return { id: 'salle-' + r, label: k + ' · ' + n, kicker: k, nom: n, n: cartels[r].length };
  }
  function cartel(r, i) {
    var c = cartels[r] && cartels[r][i];
    if (!c) return null;
    return { r: r, i: i, annee: Math.floor(+c.dataset.year) || '', date: texte(c, '.c-date'), titre: texte(c, 'h3'),
      texte: texte(c, '.c-long') || texte(c, '.c-court'), pourquoi: texte(c, '.why'), medium: c.dataset.medium || '' };
  }

  var E = NS.etat = {
    salle: +html.dataset.room || 0, cartel: null, vus: new Set(), passes: new Set(), salleAvecPasses: {}, sallesFinies: {},
    total: total, cartels: cartels, gi: gi, depuisGi: depuisGi, infoSalle: infoSalle, cartelInfo: cartel
  };
  E.manques = function () { var m = []; for (var k = 0; k < total; k++) if (!E.vus.has(k)) m.push(depuisGi(k)); return m; };

  // Un saut demandé (objet choisi dans le plan, bouton de salle, action de Pli) n'est pas un défilement trop rapide :
  // les objets franchis ne comptent pas comme « passés sans les voir ».
  // cible : l'objet choisi (plan, action de Pli), compté vu dès qu'il s'affiche ; null pour un saut de salle.
  var vouluJusqua = 0, vouluCible = null;
  function voulu(cible) { vouluJusqua = Date.now() + 6000; vouluCible = cible === undefined ? null : cible; }
  NS.contexte = { demarrer: demarrer, infoSalle: infoSalle, cartel: cartel, voulu: voulu };

  function demarrer(h) {
    var dernierGi = null, tArret = 0, tInactif = 0, dernierScroll = 0, butee = { sens: 0, coups: [] }, tSouvenir = 0, tEntree = 0, tVu = 0, tSalle = 0, demiTours = [], dernierSens = 0, dernierY = g.scrollY, dernierCartelA = 0;

    /* ---- salle, thème, pause ---- */
    function lireSalle() {
      var r = +html.dataset.room || 0;
      clearTimeout(tSalle);
      if (r === E.salle && E.salleLue) return;
      if (E.salleLue) { tSalle = setTimeout(function () { if ((+html.dataset.room || 0) === r) entrerSalle(r); }, DELAI_SALLE); return; }
      entrerSalle(r);
    }
    function entrerSalle(r) {
      E.salle = r; E.salleLue = true;
      h.salle(r, infoSalle(r));
      if (r === 6) h.evenement('musee:sortie', { vus: E.vus.size, total: total, manques: E.manques() });
      if (r !== 0) clearTimeout(tEntree);
    }
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.attributeName === 'data-room') lireSalle();
        else if (m.attributeName === 'data-theme') h.theme(html.dataset.theme);
        else if (m.attributeName === 'class') h.pause(html.classList.contains('paused'));
      });
    }).observe(html, { attributes: true, attributeFilter: ['data-room', 'data-theme', 'class'] });
    lireSalle(); h.theme(html.dataset.theme); h.pause(html.classList.contains('paused'));

    /* ---- le cartel affiché : annoncé par #live, situé par #progRoom ---- */
    function cartelAffiche() {
      var m = /Salle (\d) sur 5 · objet (\d+) sur (\d+)/.exec((doc.getElementById('progRoom') || {}).textContent || '');
      if (m) return { r: +m[1], i: +m[2] - 1 };
      var s = g.__musee && g.__musee.shown && g.__musee.shown();   // secours : l'outil de vérification du musée
      if (s) { var p = s.split('-'); return { r: +p[0], i: +p[1] }; }
      return null;
    }
    function surCartel() {
      var c = cartelAffiche();
      if (!c || !cartels[c.r] || !cartels[c.r][c.i]) return;
      var k = gi(c.r, c.i);
      E.cartel = c; dernierCartelA = Date.now(); demiTours = [];
      clearTimeout(tVu); clearTimeout(tSouvenir);
      // vu seulement s'il reste à l'écran : une glissade vers une salle lointaine en affiche plusieurs en passant
      // pendant un saut demandé (bouton de salle, objet du plan), le musée glisse et montre des cartels en passant :
      // un cartel ne compte alors comme vu que si la page s'est arrêtée dessus
      (function attendre(ms) {
        tVu = setTimeout(function () {
          if (!E.cartel || gi(E.cartel.r, E.cartel.i) !== k) return;
          var calme = Date.now() - dernierScroll;
          if (Date.now() < vouluJusqua && k !== vouluCible && calme < DELAI_VU) return attendre(DELAI_VU - calme + 50);
          vu(c, k);
        }, ms);
      })(DELAI_VU);
    }
    function vu(c, k) {
      var saut = Date.now() < vouluJusqua; vouluJusqua = 0;
      if (!saut && dernierGi !== null && k > dernierGi + 1) {
        for (var j = dernierGi + 1; j < k; j++) if (!E.vus.has(j)) { E.passes.add(j); E.salleAvecPasses[depuisGi(j).r] = true; }
      }
      E.vus.add(k); E.passes.delete(k); dernierGi = k; demiTours = [];
      // salle vue en entier
      var r = c.r;
      if (!E.sallesFinies[r] && cartels[r].every(function (x, i) { return E.vus.has(gi(r, i)); })) {
        E.sallesFinies[r] = true;
        h.evenement('musee:salle-complete', { r: r, n: cartels[r].length, retour: !!E.salleAvecPasses[r], salle: infoSalle(r) });
      }
      // salle 5 : les souvenirs les plus abîmés (2043, 2046) sont difficiles à lire à l'écran
      if (r === 5 && c.i >= 2) tSouvenir = setTimeout(function () {
        if (E.cartel && E.cartel.r === r && E.cartel.i === c.i) h.evenement('musee:souvenir-efface', cartel(r, c.i));
      }, DELAI_SOUVENIR - DELAI_VU);
      planifierArret();
    }
    // les boutons clavier « aller à la salle » du musée : un saut voulu
    doc.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.kbd [data-go]')) voulu(); }, true);
    var live = doc.getElementById('live');
    if (live) new MutationObserver(surCartel).observe(live, { childList: true, characterData: true, subtree: true });

    /* ---- objets passés sans être vus : signalés seulement à l'arrêt ---- */
    function planifierArret() {
      clearTimeout(tArret);
      tArret = setTimeout(function () {
        if (E.passes.size < 2) return;
        var liste = Array.from(E.passes).sort(function (a, b) { return a - b; }).map(depuisGi).map(function (p) { return cartel(p.r, p.i); });
        h.evenement('musee:objets-passes', { n: liste.length, premier: liste[0], liste: liste });
      }, DELAI_ARRET);
    }

    /* ---- défilement : arrêts, demi-tours (hésitation) ---- */
    g.addEventListener('scroll', function () {
      var y = g.scrollY, d = y - dernierY;
      dernierY = y; dernierScroll = Date.now();
      if (Math.abs(d) < 3) return;
      planifierArret();
      var sens = d > 0 ? 1 : -1, t = Date.now();
      if (dernierSens && sens !== dernierSens) {
        demiTours.push(t);
        demiTours = demiTours.filter(function (x) { return t - x < FENETRE_HESITATION; });
        if (demiTours.length >= DEMI_TOURS && t - dernierCartelA > FENETRE_HESITATION / 2) {
          h.evenement('musee:hesitation', { n: demiTours.length }); demiTours = [];
        }
      }
      dernierSens = sens;
    }, { passive: true });

    /* ---- l'entrée : rien ne bouge depuis 9 s ---- */
    function relancerEntree() {
      clearTimeout(tEntree);
      if (E.salle !== 0) return;
      tEntree = setTimeout(function () {
        if (E.salle === 0 && g.scrollY < 10) h.evenement('musee:entree-immobile', { secondes: DELAI_ENTREE / 1000 });
      }, DELAI_ENTREE);
    }
    ['wheel', 'keydown', 'touchstart'].forEach(function (t) { g.addEventListener(t, function (e) { if (!(e.target && e.target.closest && e.target.closest('.pli-root'))) relancerEntree(); }, { passive: true }); });
    relancerEntree();

    /* ---- blocage : le visiteur pousse contre le bas (après la sortie) ou le haut (avant l'entrée) ---- */
    // La page ne peut plus défiler dans ce sens : chaque geste reste sans effet. Au 3e en 2,5 s, on le signale.
    function contre(sens) {
      var bas = g.innerHeight + g.scrollY >= doc.documentElement.scrollHeight - 4, haut = g.scrollY <= 2;
      if (!(sens > 0 ? bas : haut)) { butee.coups = []; return; }
      var t = Date.now();
      if (butee.sens !== sens) butee = { sens: sens, coups: [] };
      butee.coups = butee.coups.filter(function (x) { return t - x < FENETRE_BUTEE; });
      butee.coups.push(t);
      if (butee.coups.length >= COUPS_BUTEE) {
        butee.coups = [];
        h.evenement('musee:butee', { sens: sens > 0 ? 'bas' : 'haut', reason: sens > 0 ? 'bas' : 'haut' });
      }
    }
    var dernierToucher = null;
    function horsPli(e) { return !(e.target && e.target.closest && e.target.closest('.pli-root')); }
    g.addEventListener('wheel', function (e) { if (horsPli(e) && Math.abs(e.deltaY) > 1) contre(e.deltaY > 0 ? 1 : -1); }, { passive: true });
    g.addEventListener('keydown', function (e) {
      if (!horsPli(e)) return;
      if (/^(ArrowDown|PageDown|End)$/.test(e.key) || (e.key === ' ' && !e.shiftKey)) contre(1);
      else if (/^(ArrowUp|PageUp|Home)$/.test(e.key) || (e.key === ' ' && e.shiftKey)) contre(-1);
    });
    g.addEventListener('touchstart', function (e) { dernierToucher = horsPli(e) && e.touches[0] ? e.touches[0].clientY : null; }, { passive: true });
    g.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0];
      if (dernierToucher !== null && t && Math.abs(t.clientY - dernierToucher) > 30) contre(t.clientY < dernierToucher ? 1 : -1);   // doigt vers le haut = descendre
      dernierToucher = null;
    }, { passive: true });

    /* ---- inactivité : 30 s sans rien faire, où que l'on soit ---- */
    // Le mouvement seul de la souris ne compte pas : on peut lire en la laissant bouger. Pli ouvert : pas de relance.
    function relancerInactif() {
      clearTimeout(tInactif);
      tInactif = setTimeout(function () {
        var b = doc.querySelector('.pli-bubble');
        if (doc.hidden || (b && !b.hidden)) return relancerInactif();
        h.evenement('musee:inactif', { secondes: DELAI_INACTIF / 1000, salle: E.salle, reason: 'inactif' });
        relancerInactif();
      }, DELAI_INACTIF);
    }
    ['wheel', 'keydown', 'touchstart', 'pointerdown', 'scroll'].forEach(function (t) { g.addEventListener(t, relancerInactif, { passive: true, capture: true }); });
    relancerInactif();
  }
})(window);
