/* Page de secours : si le moteur de visite ne démarre pas (fichier absent ou en erreur),
   le contenu passe en page simple, lisible. Script classique, avant le contenu : il ne dépend d'aucun module. */
addEventListener('error', function (e) {
  if (window.__musee) return;   // le moteur a démarré : rien à secourir
  var t = e.target;
  var broken = t === window ? /\/js\/(main|rooms|icons)\.js/.test(e.filename || '') : t && t.tagName === 'SCRIPT' && /js\/main\.js$/.test(t.src);
  if (!broken) return;
  document.documentElement.classList.add('degrade');
  var css = document.querySelector('link[href="css/musee.css"]');
  if (css) css.disabled = true;
}, true);
