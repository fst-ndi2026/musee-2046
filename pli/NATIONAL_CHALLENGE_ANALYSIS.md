# Analyse du sujet principal : le musée 2046, et la place de Pli

Sources lues : `README.md`, `index.html`, `js/main.js`, `css/musee.css` et `audit-ux-v3.md` du dépôt `fst-ndi2026/musee-2046`, plus la page elle-même dans un navigateur. Rien n'est inventé. Ce que le dépôt ne dit pas est signalé « à confirmer ».

## 1. Ce que fait l'application

**« Le musée des réussites de l'Humanité · 2006 → 2046 »**, de l'équipe TechNova (FST, Université de Nouakchott).
- **Parcours :** une entrée, cinq salles et une sortie, soit 21 cartels lus dans le HTML.
- **Principe annoncé :** le visiteur ne fait qu'une chose, faire défiler. « Aucun clic, aucun glisser, aucun bouton à presser. »
- **Technique :** HTML statique, modules ES et three.js (WebGL), avec un repli sans WebGL. Aucune étape de build.

**À confirmer :** le texte officiel du sujet national 2026 n'est pas dans le dépôt. Cette analyse part du produit tel qu'il est.

## 2. Les signaux réels que Pli peut lire, sans modifier le musée

| Signal (écrit par `js/main.js`) | Sens | Usage par Pli |
| --- | --- | --- |
| `html[data-room]` | 0 entrée, 1 à 5 salles, 6 sortie | contexte (`setContext`) et événement de sortie |
| `#live` (`aria-live`) | annonce de chaque cartel affiché | cartel courant, objets vus ou sautés |
| `#progRoom` | « Salle 3 sur 5 · objet 2 sur 5 » | position exacte du cartel |
| `html[data-theme]` | `frost`, `night` ou `light` | matière de Pli (papier clair ou sombre) |
| `html.paused` (touche P) | animations du musée en pause | Pli arrête aussi les siennes |
| boutons `.kbd` (`data-go`, `data-step`, `data-pause`) | commandes clavier du musée | les actions de Pli passent par elles |
| `window.__musee` (outil de vérification du musée) | positions des paliers, cartel affiché | aide facultative, avec un repli si elle disparaît |

## 3. Où un visiteur bloque (observé dans le produit)

1. **À l'entrée :** rien n'indique qu'il faut faire défiler, en dehors d'une petite ligne qui s'efface. Un visiteur qui attend un bouton reste immobile.
2. **Défilement rapide :** la molette ou le doigt peut faire passer plusieurs cartels sans qu'on les lise.
3. **Salle 5 :** les souvenirs de 2043 et 2046 sont volontairement abîmés à l'écran. Le texte complet existe dans le HTML, mais il n'est pas lisible à l'écran.
4. **Orientation :** savoir où l'on est (salle et objet) et ce qui reste à voir.
5. **Hésitation :** des allers-retours sans arriver sur un nouvel objet.

## 4. Ce que Pli apporte, dans le respect du musée

- **Scénario 1, accueil :** 9 s immobile à l'entrée, et Pli explique le défilement, avec « Entrer dans la salle 1 ». Sur demande, il répond à « Où suis-je ? », « Comment visiter ? » et « Plan du musée ».
- **Scénario 2, difficulté réelle :**
  - objets sautés : « Revenir à 2007 » ;
  - souvenir abîmé en salle 5 : Pli écrit le texte complet sur papier.
- **Scénario 3, réussite :**
  - salle terminée après avoir rattrapé des objets oubliés : bravo ;
  - sortie : bravo si tout a été vu, sinon Pli compte les objets manqués et mène au premier.

**Tension à arbitrer par l'équipe.** Le musée se veut « sans bouton » ; Pli propose des boutons, toujours facultatifs. Garde-fous :
- Pli ne parle que si le visiteur semble bloqué ;
- son premier conseil explique précisément le défilement ;
- aucune de ses actions n'est nécessaire pour visiter ;
- toutes passent par les commandes du musée ;
- un geste ou Échap le fait taire ;
- `?pli=0` le retire entièrement.
