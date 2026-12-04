# Le musée des réussites de l'Humanité · 2006 → 2046

Projet de l'équipe TechNova (FST – Université de Nouakchott) pour la Nuit de l'Info 2026 : une entrée, cinq salles de 2006 à 2046, et une sortie.
Le visiteur ne fait qu'une chose : **faire défiler** (molette, pavé tactile, doigt). Aucun clic, aucun glisser, aucun bouton à presser.

## Défi CESI — Mascotte

**À tester ici :** <https://abdellahi123k-gif.github.io/pili/> (aucune installation ; ordinateur ou téléphone).

**Vidéo de démonstration (1 min 16) :** <https://abdellahi123k-gif.github.io/pili/demo-pli.mp4>

**Le concept.** Pli est un marque-page de papier plié qui vit dans le coin bas de l'écran. Il observe la visite (salle, objet affiché, défilement) et ne parle que lorsqu'il est utile : une phrase courte, une action qui la fait, et un lien « Pourquoi je dis ça ? ». Quand on lui demande le silence, il se roule en deux yeux au bord bas de l'écran.

**Situations à tester (moins de 30 s chacune)**

| # | Situation | Comment la reproduire | Ce que fait Pli |
|---|---|---|---|
| 1 | Tâche principale : visiter | Faire défiler jusqu'à un objet de la salle 1, puis cliquer sur Pli → « Où suis-je ? » | Il donne la salle et l'objet affichés, et propose « Objet suivant ». En salle 5, il propose seul le texte complet d'un souvenir effacé. |
| 2 | Erreur ou blocage | Aller à la fin (touche Fin) puis donner 3 coups de molette vers le bas ; ou, tout en haut, 3 coups vers le haut. Autre blocage : faire défiler très vite au-delà de 2 objets, puis s'arrêter. | « C'est la fin du musée : on ne descend plus » avec « Revenir à l'entrée » ; ou « Vous avez passé 2 objets sans les voir » avec « Revenir à… ». |
| 3 | Inactivité ~30 s | Ne plus toucher à rien (la souris peut rester sur la page) | « Toujours là ? » avec l'action qui fait avancer la visite. À l'entrée, une première aide arrive dès 9 s sans défiler. |
| 4 | Réduire, couper, régler, mémoriser, rappeler | Cliquer sur Pli → « Réglages » : choisir le niveau d'intrusion, cocher « Me faire tout petit » ; puis « Chut » → « jusqu'à ce que vous me rappeliez ». Recharger la page. | Les réglages et le silence sont gardés (`localStorage`). Pli dort en deux yeux au bord bas ; un clic sur les yeux (ou Alt+Maj+B) le rappelle. |

**Régler ou couper l'intrusion** (Pli → Réglages → « Quand puis-je parler ? ») : *Dès que je peux aider* (bavard), *Quand vous semblez bloqué* (par défaut), *Seulement en cas d'erreur* (discret : seuls les blocages sont dits), *Jamais de moi-même* (il ne répond qu'à la demande). « Chut » le fait taire 15 minutes, pour la session ou jusqu'au rappel. « Me faire tout petit » le réduit. « Animations : désactivées » coupe tout mouvement (respecte aussi `prefers-reduced-motion`). « Oublier mes préférences » remet tout à zéro. Musée sans Pli : ajouter `?pli=0` à l'adresse.

**Bonus.** *Mode d'antan* (Réglages, case à cocher) : comme les assistants d'autrefois, Pli propose son aide à chaque nouvelle salle. *Plan du musée* (Pli → « Plan du musée ») : Pli se transforme en petit appareil numérique et affiche les 21 objets, vus ou non, pour y aller directement.

Détails techniques et tests : [pli/README.md](pli/README.md).

## Lancer

Il faut un petit serveur local (les modules JavaScript ne se chargent pas en `file://`) :

```sh
python tools/serve.py          # ou : python -m http.server 8765
```

puis ouvrir <http://localhost:8765/>. Aucune installation, aucune étape de build.

Accès direct : `#salle-1` à `#salle-5`, `#sortie`.

## La visite

| Moment | Ce qui se passe au défilement |
|---|---|
| Entrée | Frise 2006 → 2046 sur toute la largeur, nette jusqu'en 2026 puis qui se défait ; sphère de particules sur 2006, entièrement visible. Le texte d'entrée s'efface lentement (7 crans de molette). |
| Plongée | La frise grossit depuis 2006, la caméra traverse la sphère puis un « 2006 » géant qui glisse vers la gauche ; les étoiles s'étirent en traînées, le ciel passe du clair au bleu nuit. |
| Salle 1 · 2006 → 2012 | Roue en orbite ; les cartels sont des **coupures de journal** (« La Gazette du Musée », reconstitution), avec photo en trame de points. |
| Salle 2 · 2013 → 2019 | Cinéma, rail et projecteur ; les cartels sont des **journaux télévisés** (« Musée TV », bandeau « Flash spécial »). |
| Salle 3 · 2020 → 2026 | Grille et collisions ; les cartels sont des **pages d'encyclopédie dans un navigateur** (« musee.wiki », domaine fictif). « Vous êtes ici » arrive comme une **notification de téléphone**, puis l'ambiance passe de l'ambre à une aube froide. |
| Salle 4 · 2027 → 2036 | Une branche pousse et fleurit sur chaque objet ; les cartels sont des **affichages de lunettes de réalité augmentée**. |
| Salle 5 · 2037 → 2046 | Les souvenirs arrivent du fond et s'effacent ; les cartels sont des **fragments de mémoire** au bord brisé. 2038 et 2041 restent lisibles, 2043 est très abîmé, 2046 presque illisible. |
| Sortie | Retour au clair de l'entrée. Seul bouton du parcours : « Revenir à l'entrée ». |

Tous les médias sont fictifs et marqués « reconstitution » ; aucun vrai journal, aucune vraie chaîne ni encyclopédie n'est imité.

### Rythme

- **Longueurs** (en crans de molette, environ 100 px ; un écran ≈ 8 crans) : texte d'entrée 7, plongée 14, début de salle 4, passage 10, puis pour chaque objet un **palier** de 6 à 14 crans (selon la longueur du texte affiché) et un **mouvement** de 3 crans vers l'objet suivant.
- **Arrêt doux** : quand le visiteur s'arrête de défiler entre deux objets, la page glisse et se pose sur le palier suivant (sur le précédent s'il remontait). Un défilement continu ou rapide n'est jamais retenu, et le moindre geste interrompt le glissement.
- **Défilement lissé** : ce qui est dessiné suit une copie lissée de la position de défilement, interpolée à chaque image.
- **Marche vers la gauche** : pendant une salle, le décor lointain glisse lentement vers la gauche, la mécanique un peu plus vite ; les cartels arrivent par la droite et repartent par la gauche. Aux passages, la salle quittée part à gauche et la suivante arrive de la droite.
- **Repères** : en haut à droite, « Salle 3 sur 5 · objet 2 sur 5 » ; en bas, la mini-frise 2006 → 2046 avec l'année.

### Images

Les photos d'archive viennent de Wikimedia Commons (domaine public, CC0, CC BY, CC BY-SA) ; chacune est créditée sous l'image et dans [`assets/images/CREDITS.md`](assets/images/CREDITS.md). Elles passent dans la palette de leur salle (trame de points bleu nuit, bichromie argent, bichromie ambre) avec `tools/images.py`. Les souvenirs du futur et « Vous êtes ici » sont des illustrations originales en SVG.

Textes : version longue sur grand écran, version courte sur téléphone.

## Accessibilité

- Tout le contenu est du vrai HTML : chaque cartel est un `article` dans le DOM, chaque image a un texte alternatif. Le décor des médias (en-tête du journal, logo de chaîne, barre d'adresse…) est décoratif (`aria-hidden`).
- Chaque cartel qui s'affiche est lu en entier par la région `aria-live`. En salle 5, le texte effacé à l'écran est une copie décorative ; le texte complet reste dans le HTML.
- Clavier : flèche bas, Page suivante ou espace = objet suivant ; flèche haut, Page précédente ou Maj + espace = objet précédent ; Début / Fin = entrée / sortie ; **P = mettre les animations en pause**.
- Commandes clavier invisibles jusqu'au focus (Tab) : étape précédente / suivante, entrée, salles 1 à 5, sortie, pause des animations.
- `prefers-reduced-motion` : mêmes paliers, sans lissage, sans arrêt doux, sans glissement latéral ni zoom ; les objets changent d'un coup.
- Contraste des textes de cartel mesuré sur chaque médium (voir `audit-ux-v3.md`).
- Sans WebGL : fond en dégradé par salle, tout le contenu reste utilisable.

## Structure

```
index.html            tout le contenu (titres, cartels, images, textes longs et courts) en HTML
css/musee.css         compositions des salles, médias des cartels, thèmes, mobile, mouvement réduit
js/main.js            moteur de défilement : chronologie, paliers, lissage, arrêt doux, marche latérale, clavier, aria-live
js/rooms.js           les cinq mécaniques, chacune fonction de la position de défilement
js/scene.js           un seul canvas WebGL : ciel en shader, nuage de particules (6 formes), bloom
js/icons.js           icônes des objets exposés (SVG)
assets/images/        photos d'archive (WebP), illustrations originales (SVG), CREDITS.md
vendor/               three.js r170 et ses modules de post-traitement
fonts/                Lexend
tools/captures.py     captures d'écran et vérifications (Playwright)
tools/serve.py        serveur local (file d'attente plus longue que http.server)
tools/images.py       préparation des photos (recadrage, palette de la salle, WebP)
audit-ux-v3.md        audit de la v3 règle par règle
```

## Choix techniques

- Le défilement reste natif : une zone vide donne la hauteur de la page, et la position de défilement est découpée en tranches (entrée, plongée, salles, passages, sortie). Pas de `scroll-snap` CSS : avec un palier long, il ramènerait le visiteur en arrière à chaque petit cran. L'arrêt doux est un petit aimant en JavaScript qui n'agit qu'à l'arrêt, entre deux objets.
- Chaque salle est un calque fixe ; sa mécanique est une fonction pure de la position, donc revenir en arrière remet exactement le même état.
- Le nuage de particules est calculé dans le vertex shader ; aucune donnée n'est renvoyée au GPU à chaque image.
- Mobile : 3 200 particules au lieu de 9 000, bloom à demi-résolution, densité de pixels limitée.

## Vérifier

```sh
python tools/serve.py
python tools/captures.py            # option --chrome <chemin> si besoin, --skip-shots pour les seuls tests
```

Le script prend les captures, puis vérifie :
- qu'on traverse tout le musée **avec la seule molette** et que chacun des 21 cartels a été affiché ;
- qu'à vitesse normale (rafales de 3 crans) la page **se pose sur chacun des 21 objets**, jamais entre deux ;
- qu'un défilement rapide traverse plusieurs objets, et que remonter ramène à l'objet précédent ;
- le clavier, la pause, les annonces `aria-live`, les commandes cachées ;
- le **contraste mesuré** des textes de chaque cartel (pixels réels sous le texte), desktop et mobile ;
- qu'aucun cartel ne masque l'objet actif de la mécanique ;
- qu'il n'y a aucune erreur dans la console.

Pour refaire les photos : `python tools/images.py --src <dossier des originaux>` (les originaux, téléchargés depuis les pages Commons listées dans les crédits, ne sont pas versionnés).
