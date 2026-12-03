/* Casse-musée — point d'entrée léger.
   Ajoute le bouton « Casser le musée » à l'entrée. Le mode démolition n'est chargé qu'au premier clic :
   tant que le visiteur ne le demande pas, le musée reste exactement le même. */
const entry = document.querySelector('#entree');

if (entry) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'casse-launch';
  btn.textContent = 'Casser le musée';
  btn.setAttribute('aria-describedby', 'casse-launch-help');

  const help = document.createElement('span');
  help.id = 'casse-launch-help';
  help.className = 'sr-only';
  help.textContent = 'Défi Casse-site : un casse-briques où la balle détruit les souvenirs du musée. Facultatif.';

  btn.addEventListener('click', async () => {
    const mode = await import('./demolition.js');
    mode.start();
  });

  entry.append(btn, help);
}
