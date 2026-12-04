# Le musée des réussites de l'Humanité · 2006 → 2046

Projet de l'équipe TechNova (FST – Université de Nouakchott) pour la Nuit de l'Info 2026 : une entrée, cinq salles de 2006 à 2046, et une sortie.
Le visiteur ne fait qu'une chose : **faire défiler** (molette, pavé tactile, doigt). Aucun clic, aucun glisser, aucun bouton à presser : la visite est complète au seul défilement (le guide Pli et les trois portes de simulation sont facultatifs).

## Défis → où les voir dans le musée

| Défi | Objet du musée | Où le voir | Dans la simulation |
|---|---|---|---|
| **TELEVORA** | Salle 1 · 2006 · *Elephants Dream*, le premier « film ouvert » | 1er objet de la salle 1 (`#salle-1`) | « Entrer dans la simulation » : l'écran de projection de la vidéo TELEVORA (emplacement prêt : indiquer le fichier dans `data-src` de la balise `video` du modèle `tpl-sim-televora`, dans `index.html`) |
| **Mascotte** (Pli) | Salle 1 · 2007 · Clippy quitte Office | 4e objet de la salle 1 ; Pli guide toute la visite | « Entrer dans la simulation » : le même cartel, un assistant insistant (mode Clippy) à côté de Pli en réglage sobre |
| **Casse-site** | Salle 2 · 2013 · Breakout dans Google Images | 1er objet de la salle 2 (`#salle-2`) ; aussi « Casser le musée » à la sortie | « Entrer dans la simulation » : le casse-briques `/casse/`, au-dessus du musée |

## Mode simulation

- Trois cartels seulement ont une petite porte **« Entrer dans la simulation »** : un vrai bouton (Tab, Entrée ou Espace), avec un focus visible.
- La simulation s'ouvre en plein écran au-dessus du musée (`<dialog>` modal : le reste de la page est inerte, le musée ne défile pas derrière).
- **« Revenir au musée »** ou **Échap** (ou « Retour au musée » dans le casse-briques) : retour exactement à la même position de défilement (position sauvegardée à l'ouverture et rendue au pixel près ; si la fenêtre a changé de taille entre-temps, retour sur le même objet) ; le focus revient sur la porte.
- Mouvement réduit : la démonstration Clippy s'affiche d'un coup, sans animation. Sans WebGL : les simulations n'en ont pas besoin.

## Défi Mascotte

**Pli**, le coin corné des archives, revient guider le musée. C'est un petit feuillet de papier au coin replié, coiffé d'un chapeau en papier plié : le coin qu'on cornait dans les livres d'antan pour retrouver sa place, le même que celui d'une page de « La Gazette du Musée ». Il se tient dans un coin de l'écran, parle peu et ne demande jamais rien : la visite se fait toujours au seul défilement.

- Mascotte créée par **abdellahi** (coéquipier, dépôt GitHub `abdellahi123k-gif/practice-nuitinfo`), licence MIT.
- Fichier source : `mascotte-pli/pli.js` v0.11.0 (démo autonome : `mascotte-pli/pli-demo-autonome.html`), copié dans `vendor/pli/pli.js`. Deux ajouts, marqués `[musée]` : `setHome()`, pour que la page choisisse le coin libre où Pli se tient, et une marge de 10 px quand il s'adosse au bord (ses bras restent dans l'écran).
- Branchement sur le modèle de `src/repetition/pli.ts` du même auteur (une seule instance, un contexte par écran, une règle par moment difficile) : `js/pli-musee.js` et `css/pli-musee.css`.

| Exigence du défi | Où la voir |
|---|---|
| 1. Mascotte originale, cohérente avec le musée et le sujet | Le coin de page corné, comme celui des coupures de journal de la salle 1 ; il se présente une seule fois à la première visite. |
| 2. Réactive au contexte (5 situations réelles) | **Arrêt de 20 s sur un cartel** sans défiler → une explication ciblée de l'objet (une par objet). **Remontées répétées** (3 en 90 s) → « Vous êtes en salle 2 sur 5, objet 1 sur 4 ». **Arrivée en salle 5** → pourquoi les souvenirs sont flous. **Défilement très rapide** → « l'arrêt doux vous pose sur chaque objet ». **Sortie** → résumé du parcours (objets vus sur 24, durée, salle manquée). |
| 3. Aide réellement utile | « Début de la salle 2 » (passe par l'ancre `#salle-2`), « Objet suivant », « Lire le texte complet » sur téléphone (le cartel affiche alors la version longue), « Lire sans le flou » en salle 5. Au clic sur Pli : « Où en suis-je ? », « Revenir au début de la salle », « Lire ce cartel en entier ». |
| 4. Contrôle | **Échap** fait taire Pli 15 minutes quand il a parlé de lui-même ; « Chut » (15 min, la session, ou jusqu'au rappel) ; la croix referme la bulle. Clic sur Pli → « Régler Pli : discret ↔ bavard » : un **curseur à trois crans** (silencieux, discret, normal), gardé dans `localStorage` ; « Petit format » pour le réduire ; **mode Clippy** volontairement insistant (il parle à chaque objet), pour comparer. |
| 5. Accessibilité | Pli est un bouton (Tab, Entrée, raccourci Alt+Maj+B) ; ses messages passent par une région `aria-live` polie, sans voler le focus ; mouvement réduit : il se place sans marcher et sans animation ; il change de coin selon le cartel affiché et sa bulle monte dans la place libre : il ne cache jamais un cartel. |
| 6. Discret, jamais bloquant | Au plus 3 conseils spontanés par visite (1 en mode discret, 0 en silencieux), chacun une seule fois ; aucune action obligatoire ; la molette sur sa bulle fait toujours défiler le musée. Un conseil sur un objet se replie quand l'objet change. |

## Défi Casse-site

**Où le voir** : à la sortie du musée, « Casser le musée » (ou directement `/casse/`). Un casse-briques où les briques sont les vrais éléments de la page, dont les titres et les années des cinq salles. « ← Retour au musée », en haut, ne se casse pas.

- Jeu créé par **mohamedElvadhel** (coéquipier, Équipe FST – Université de Nouakchott), licence MIT.
- Dépôt d'origine : <https://github.com/mohamedElvadhel/ndi2026-casse-site> · version seule en ligne : <https://ndi2026-casse-site.vercel.app>
- `casse-src/` : copie de ses sources avec les adaptations au musée ; `casse/` : le résultat construit, versionné pour que le musée reste un site statique sans étape de build.

Adaptations : base `/casse/` ; classement gardé sur l'appareil (`localStorage`, aucun appel à `/api`) ; Lexend et palette de l'entrée ; un bandeau du musée au-dessus de l'en-tête (le lien de retour et les fichiers `style.css` / `police.woff2` en onglets), pour que l'en-tête tienne sur une ligne dès 1024 px ; section « Les salles du musée ».

Pour reconstruire :

```sh
cd casse-src
npm ci && npm test && npm run build
cd ..
rm -rf casse && cp -r casse-src/apps/web/dist casse && cp casse-src/LICENSE casse/
```

## Lancer

Il faut un petit serveur local (les modules JavaScript ne se chargent pas en `file://`) :

```sh
python tools/serve.py          # ou : python -m http.server 8765
```

puis ouvrir <http://localhost:8765/>. Aucune installation, aucune étape de build pour visiter (`casse/` est déjà construit).

Accès direct : `#salle-1` à `#salle-5`, `#sortie`.

## La visite

| Moment | Ce qui se passe au défilement |
|---|---|
| Entrée | Frise 2006 → 2046 sur toute la largeur, nette jusqu'en 2026 puis qui se défait ; sphère de particules sur 2006, entièrement visible. Le texte d'entrée s'efface lentement (7 crans de molette). |
| Plongée | La frise grossit depuis 2006, la caméra traverse la sphère puis un « 2006 » géant qui glisse vers la gauche ; les étoiles s'étirent en traînées, le ciel passe du clair au bleu nuit. |
| Salle 1 · 2006 → 2012 | Roue en orbite, six objets (Elephants Dream, Pluton, iPhone, Clippy, Bitcoin, Higgs) ; les cartels sont des **coupures de journal** (« La Gazette du Musée », reconstitution), avec photo en trame de points. |
| Salle 2 · 2013 → 2019 | Cinéma, rail et projecteur, cinq objets (Breakout, ondes gravitationnelles, Accord de Paris, Falcon 9, trou noir) ; les cartels sont des **journaux télévisés** (« Musée TV », bandeau « Flash spécial »). |
| Salle 3 · 2020 → 2026 | Grille et collisions ; les cartels sont des **pages d'encyclopédie dans un navigateur** (« musee.wiki », domaine fictif). « Vous êtes ici » arrive comme une **notification de téléphone**, puis l'ambiance passe de l'ambre à une aube froide. |
| Salle 4 · 2027 → 2036 | Une branche pousse et fleurit sur chaque objet ; les cartels sont des **affichages de lunettes de réalité augmentée**. |
| Salle 5 · 2037 → 2046 | Les souvenirs arrivent du fond et s'effacent ; les cartels sont des **fragments de mémoire** au bord brisé. 2038 et 2041 restent lisibles, 2043 est très abîmé, 2046 presque illisible. |
| Sortie | Retour au clair de l'entrée. Seules commandes visibles du parcours : « Revenir à l'entrée » et le lien « Casser le musée ». |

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

### Tenir dans l'écran

- Rien ne sort de la fenêtre, de 320 × 568 à 1440 × 900 et au zoom 200 % (vérifié par `tools/debordement.py`).
- Chaque cartel a une hauteur maximale : l'écran moins l'en-tête, la mini-frise du bas et la mécanique de sa salle. Si son texte ne tient toujours pas, **il défile à l'intérieur** (molette, doigt, ou flèches une fois qu'il a le focus) ; un fondu en haut ou en bas montre qu'il y a une suite ; arrivé au bout, le même geste continue la visite.
- Fenêtre basse et étroite (téléphone en paysage, zoom 200 %) : les mécaniques s'effacent, le cartel prend la hauteur.
- Pli : sa bulle ne sort jamais de l'écran (son contenu défile si elle est trop haute) et ne recouvre ni le cartel ni la mini-frise ; sur un très petit écran sans place libre, la mini-frise s'efface le temps de la bulle.

## Accessibilité

- Tout le contenu est du vrai HTML : chaque cartel est un `article` dans le DOM, chaque image a un texte alternatif. Le décor des médias (en-tête du journal, logo de chaîne, barre d'adresse…) est décoratif (`aria-hidden`).
- Chaque cartel qui s'affiche est lu en entier par la région `aria-live`. En salle 5, le texte effacé à l'écran est une copie décorative ; le texte complet reste dans le HTML.
- Clavier : flèche bas, Page suivante ou espace = objet suivant ; flèche haut, Page précédente ou Maj + espace = objet précédent ; Début / Fin = entrée / sortie ; **P = mettre les animations en pause**.
- Commandes clavier invisibles jusqu'au focus (Tab) : étape précédente / suivante, entrée, salles 1 à 5, sortie, pause des animations.
- `prefers-reduced-motion` : mêmes paliers, sans lissage, sans arrêt doux, sans glissement latéral ni zoom ; les objets changent d'un coup.
- Contraste des textes de cartel mesuré sur chaque médium (voir `audit-ux-v3.md`).
- Sans WebGL : fond en dégradé par salle, tout le contenu reste utilisable.
- Si le moteur de visite ne démarre pas : le contenu s'affiche en page simple.

## Structure

```
index.html            tout le contenu (titres, cartels, images, textes longs et courts) en HTML
css/musee.css         compositions des salles, médias des cartels, thèmes, mobile, mouvement réduit
js/main.js            moteur de défilement : chronologie, paliers, lissage, arrêt doux, marche latérale, clavier, aria-live
js/rooms.js           les cinq mécaniques, chacune fonction de la position de défilement
js/scene.js           un seul canvas WebGL : ciel en shader, nuage de particules (6 formes), bloom
js/icons.js           icônes des objets exposés (SVG)
js/secours.js         page de secours si le moteur de visite ne démarre pas
css/secours.css       mise en page de ce secours
js/pli-musee.js       Pli, guide du musée : signaux du défilement, règles, réglages, placement
css/pli-musee.css     Pli dans le musée : petit format, bulle hors du cartel, réglages
assets/images/        photos d'archive (WebP), illustrations originales (SVG), CREDITS.md
vendor/               three.js r170 et ses modules de post-traitement  ; pli/ (mascotte 0.11.0)
fonts/                Lexend
casse/                défi Casse-site, construit (servi tel quel)
casse-src/            sources du jeu (React + Vite), adaptées au musée
js/sim.js             mode simulation : portes, plein écran, retour à la même position
tools/captures.py     captures d'écran et vérifications (Playwright)
tools/debordement.py  audit du débordement : chaque palier, 8 tailles d'écran et le zoom 200 %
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
python tools/debordement.py --sim   # ce qui sort de l'écran ou de son conteneur, à chaque palier
```

Le script prend les captures, puis vérifie :
- qu'on traverse tout le musée **avec la seule molette** et que chacun des 24 cartels a été affiché ;
- qu'à vitesse normale (rafales de 3 crans) la page **se pose sur chacun des 24 objets**, jamais entre deux ;
- qu'un défilement rapide traverse plusieurs objets, et que remonter ramène à l'objet précédent ;
- le clavier, la pause, les annonces `aria-live`, les commandes cachées ;
- le **contraste mesuré** des textes de chaque cartel (pixels réels sous le texte), desktop et mobile ;
- qu'aucun cartel ne masque l'objet actif de la mécanique ;
- la page de secours quand le moteur de visite ne se charge pas ;
- Pli (desktop, mobile, mouvement réduit) : chacune des 5 situations le fait parler (le délai d'arrêt est raccourci pour le test), ses aides font la chose, Échap le fait taire, le réglage « discret » reste après rechargement, sa bulle ne recouvre jamais le cartel et ne retient pas la molette, le mode Clippy parle à chaque objet ;
- Casse-site : le lien de la sortie, une balle lancée et un élément cassé, le score gardé sur l'appareil, le retour au musée ;
- mode simulation (desktop, mobile, mouvement réduit) : les trois portes au clavier avec un focus visible, la simulation en plein écran, le musée immobile derrière, et le retour (Échap, « Revenir au musée », « Retour au musée » du jeu) à la même position au pixel près, focus rendu à la porte ;
- qu'il n'y a aucune erreur dans la console.

Pour refaire les photos : `python tools/images.py --src <dossier des originaux>` (les originaux, téléchargés depuis les pages Commons listées dans les crédits, ne sont pas versionnés).
