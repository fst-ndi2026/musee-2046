/* Défi Litha : la machine à café (vendor/litha) ouvre le musée et suit le vrai chargement :
   police, images des salles, module 3D (three.js + scène) et moteur de visite.
   Script classique, avant le contenu : il fonctionne même si les modules ne se chargent pas.
   Sans lui (fichier absent), le musée s'ouvre normalement. */
(function () {
  if (typeof LithaCoffeeLoader === 'undefined') return;
  var root = document.documentElement;
  var WATCHDOG = 15000;    // sans aucune avancée pendant ce temps, on n'attend plus
  var ERROR_DELAY = 2800;  // le temps de lire le message d'échec
  var done = 0, total = 0, engine = false, failed = false, delayOver = false, closed = false;

  var loader = new LithaCoffeeLoader({
    drink: 'cappuccino',
    title: 'Le musée prépare votre visite…',
    readyText: 'Votre visite est prête',
    errorText: 'Il manque une pièce au musée',
    steps: [[0, 'Mouture des grains…'], [20, 'Accrochage des œuvres…'], [45, 'Réglage des lumières…'], [80, 'Dernier tour des salles…']],
    autoClose: 900,
    theme: { body: '#0c0f13', accent: '#b3420d', card: '#ffffff', ink: '#0c0f13' },
    onError: function () { setTimeout(function () { delayOver = true; maybeClose(); }, ERROR_DELAY); },
    onClose: function () {
      closed = true;
      clearTimeout(timer);
      root.classList.remove('litha-attente');
      ['wheel', 'touchmove', 'keydown'].forEach(function (t) { removeEventListener(t, hold, true); });
    }
  });
  loader.show();
  root.classList.add('litha-attente');

  // pendant l'attente, le musée ne défile pas derrière la fenêtre
  function hold(e) {
    if (e.type === 'keydown') {
      // seules les touches de visite sont retenues (F5, F12, Tab, Échap… restent libres)
      if (!/^(Arrow(Up|Down|Left|Right)|Page(Up|Down)|Home|End| |p|P)$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ' && e.target.closest && e.target.closest('.litha-card button')) { e.stopImmediatePropagation(); return; }
      e.stopImmediatePropagation();
    }
    e.preventDefault();
  }
  ['wheel', 'touchmove', 'keydown'].forEach(function (t) { addEventListener(t, hold, { capture: true, passive: false }); });

  function maybeClose() { if (failed && delayOver && engine) loader.hide(); }
  function fail() {
    if (failed || closed || loader.isDone) return;
    failed = true;
    loader.fail('Le musée ouvre quand même, avec ce qui est arrivé.');
  }
  function step() { done++; if (!closed) arm(); if (!failed && !closed) loader.setProgress(done / total * 100); }

  // le moteur de visite ne démarrera pas (ou pas à temps) : le contenu passe en page simple, lisible
  function plain(on) {
    root.classList.toggle('degrade', on);
    var css = document.querySelector('link[href="css/musee.css"]');
    if (css) css.disabled = on;
  }
  function broken() {
    if (engine) return;
    fail();
    plain(true);
    engine = true;
    maybeClose();
  }
  addEventListener('error', function (e) {
    var t = e.target;
    if (t === window ? /\/js\/[^/]+\.js/.test(e.filename || '') : t && t.tagName === 'SCRIPT' && /js\/main\.js$/.test(t.src)) broken();
  }, true);
  var timer;
  function arm() { clearTimeout(timer); timer = setTimeout(stalled, WATCHDOG); }
  function stalled() {
    if (total && done === total) return loader.hide();   // tout est là, seule la jauge traîne
    fail();
    if (!engine) { plain(true); engine = true; }
    maybeClose();
  }
  arm();

  // signaux envoyés par js/main.js
  var moduleReady;
  var modulePromise = new Promise(function (ok, ko) { moduleReady = { ok: ok, ko: ko }; });
  var engineReady;
  var enginePromise = new Promise(function (ok) { engineReady = ok; });
  window.__litha = {
    loader: loader,
    sceneLoaded: function () { moduleReady.ok(); },
    sceneFailed: function (err) { moduleReady.ko(err); },
    ready: function () {
      if (root.classList.contains('degrade')) { plain(false); setTimeout(function () { dispatchEvent(new Event('resize')); }, 100); }
      engine = true;
      engineReady();
      maybeClose();
    }
  };

  function image(img) {
    return new Promise(function (ok, ko) {
      function check() { if (img.naturalWidth > 0) ok(); else ko(new Error(img.src)); }
      if (img.complete) return check();
      img.addEventListener('load', check, { once: true });
      img.addEventListener('error', check, { once: true });
    });
  }
  document.addEventListener('DOMContentLoaded', function () {
    var font = document.fonts.load('1em Lexend').then(function (f) { if (!f.length) throw new Error('police'); });
    var work = [font, modulePromise, enginePromise].concat([].map.call(document.querySelectorAll('main img'), image));
    total = work.length;
    work.forEach(function (p) { p.then(step, function () { step(); fail(); }); });
  });
})();
