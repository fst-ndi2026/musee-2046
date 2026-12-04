# Défi Casse-site — « Casser le musée »

Équipe FST · Nuit de l'Info 2026 · intégré au défi national *Le musée des réussites de l'Humanité · 2006 → 2046*

## Accéder au jeu en 10 secondes

1. Ouvrir le musée (lien du défi national).
2. Appuyer sur la touche **Fin** (ou faire défiler jusqu'au bout) : on arrive à la **sortie** du musée.
3. Cliquer sur **Casser le musée**. Le musée revient de lui-même à l'entrée et la partie commence.

Le musée se visite au seul défilement, sans aucun bouton : c'est la règle du défi national, et nous la respectons.
Le bouton du casse-briques n'existe donc qu'à la sortie : *on a tout vu, on peut tout casser.*

## Commandes

| Action | Clavier / souris | Tactile |
|---|---|---|
| Déplacer la raquette | souris, ← → | glisser à l'horizontale |
| Lancer la balle | clic, Entrée | toucher l'écran |
| Pause | Échap | bouton Pause |
| Réparer le dernier élément (−50 points) | Ctrl+Z | bouton Ctrl+Z |
| Tout réparer / quitter | boutons Réparer et Quitter | idem |

Astuce pour aller vite : **Fin** pendant la partie mène directement à la dernière page.

## Ce que l'on casse : le site lui-même

- **Les briques sont les vrais éléments de la page** : les 21 souvenirs du musée, les titres, l'en-tête, la frise, la barre de progression, les décors des salles. Rien n'est dessiné à part.
- **La balle devient le souvenir qu'elle vient de détruire**, en 3D, avec un pouvoir tiré de ce souvenir :

| Pouvoir | Objets |
|---|---|
| traverse tout | la fusée Falcon 9, le laser de fusion, le boson de Higgs, la mine urbaine |
| avale ce qui l'entoure | le trou noir, la Lune, Pluton, le vide de 2046 |
| casse au premier choc | la Terre, l'iPhone, James Webb, le béton vivant, « Vous êtes ici » |
| se divise en trois | le Bitcoin, l'ARN messager, l'anticorps, la Grande Muraille verte |
| envoie des ondes de choc | l'onde gravitationnelle, la protéine, les langues, la centrale à fusion |

- **Chaque salle a sa raquette et son projectile**, dans la technique de son média : colonne de journal et boulette de papier (salle 1), bandeau du JT et satellite (salle 2), barre d'adresse et curseur (salle 3), viseur de réalité augmentée et drone (salle 4), mémoire qui s'effrite (salle 5). La toute première balle est une étincelle qui jaillit de la sphère de 2006.
- **Page par page** : quand tout ce qui est à l'écran est cassé, le musée passe seul à la page suivante.
- **La fin** : sur la dernière page, le fond du musée devient la dernière brique. Trois coups en haut de l'écran, et le ciel se brise. *« Vous avez effacé l'avenir. »* Un bouton ramène au début du musée, intact.

## Fidèle au genre, et détourné

On garde les codes du casse-briques (raquette, balle, briques, vies, score, combo), mais les briques sont le site,
la balle change de nature à chaque souvenir détruit, et la partie suit le parcours du musée jusqu'à son effacement.
Casser reste réversible : Ctrl+Z, Réparer et Quitter remettent tout en place.

## Accessibilité

Jouable au clavier et au doigt ; les événements sont annoncés aux lecteurs d'écran ;
avec « réduire les animations », ni objets 3D ni tremblements : les éléments s'effacent simplement.

## Sous le capot

- Le moteur du musée n'est pas modifié : seulement deux lignes dans `index.html` (une feuille de style, un module).
- Tout le jeu est dans `js/casse/` et `css/casse.css`, chargé seulement au premier clic sur le bouton.
- Les 21 objets 3D sont construits en code avec le Three.js déjà présent dans le musée (aucun modèle téléchargé), dans une scène séparée.
- Un élément cassé est seulement masqué ; une copie tombe à sa place. Les tests du musée (`tools/captures.py`) passent entièrement.
