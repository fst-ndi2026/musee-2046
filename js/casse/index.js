/* Casse-musée — point d'entrée léger.
   Le musée se visite au seul défilement, sans aucun bouton : on respecte cette règle.
   Le bouton « Casser le musée » n'apparaît qu'à la sortie, à côté de « Revenir à l'entrée » :
   on a tout vu, on peut tout casser. Le mode démolition n'est chargé qu'au premier clic. */
const exit = document.querySelector('#sortie .exit-inner');

if (exit) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn casse-launch';
  btn.textContent = 'Casser le musée';
  btn.setAttribute('aria-describedby', 'casse-launch-help');

  const help = document.createElement('span');
  help.id = 'casse-launch-help';
  help.className = 'sr-only';
  help.textContent = 'Défi Casse-site : on revient à l\u2019entrée et un casse-briques détruit le musée page par page. Facultatif.';

  btn.addEventListener('click', async () => {
    const mode = await import('./demolition.js');
    // le musée revient lui-même à l'entrée (son propre bouton), puis la démolition commence
    document.querySelector('#sortie [data-go="0"]')?.click();
    const t0 = performance.now();
    const ready = () => {
      if (document.documentElement.dataset.room === '0' || performance.now() - t0 > 4000) setTimeout(mode.start, 400);
      else requestAnimationFrame(ready);
    };
    ready();
  });

  (exit.querySelector('.exit-actions') || exit).append(btn, help);
}
