# Fluidité de la transformation de Pli dans le musée

**Date :** 3 décembre 2026.

**Ce qui est mesuré :** le plan du musée. Pli se défait en cailloux, les cailloux construisent le panneau, puis le panneau redevient Pli. Pendant ce temps, la scène WebGL du musée tourne.

**Outil :** `node pli/tests/perf-particules.js`, avec `python pli/serve.py` lancé. Le musée n'est pas modifié. Pour le mode de mesure, on ajoute `?debug=fps` à l'adresse : un compteur s'affiche en coin, et `window.__pliPerf` donne la durée des images et le coût de chaque étape du dessin.

**Machine :** Intel UHD Graphics 620 (carte graphique intégrée), écran 60 Hz.

**Conditions :**
- Chrome dans une vraie fenêtre (`HEADFUL=1`) : sans fenêtre, WebGL passe en rendu logiciel et les chiffres ne veulent rien dire.
- Taille 1280 × 720.
- Salle 1 du musée.

## Avant / après (dans le musée)

| Configuration | Musée seul (plancher) | Avant : aller | Avant : retour | Après : aller | Après : retour |
| --- | --- | --- | --- | --- | --- |
| DPR 1 | 60 i/s, 0 image > 33 ms | **6,4 i/s**, p95 300 ms | 10,1 i/s, p95 267 ms | **35 i/s**, p95 50 ms, max 98 ms | **40 i/s**, p95 50 ms |
| DPR 2 | 34 i/s, 53 images > 33 ms en 3 s | 6,9 i/s, p95 333 ms | 8,4 i/s | 22 i/s, p95 83 ms | 19 i/s |
| Processeur ralenti × 4 | non mesuré | 0,2 i/s | 0,2 i/s | 0,4 i/s | 1,2 i/s |

**Continuité** (la ligne de temps rejouée image par image, à 60 images/s) :
- au plus 10 % des pixels du canevas changent d'une image à l'autre à l'aller ;
- au plus 18 % au retour ;
- la limite fixée est 25 %.

Aucune coupe sèche n'est détectée sur le canevas.

**Durées tenues :** aller 3,7 s (prévu 3,6 s), retour 2,6 s (prévu 2,5 s). À la fin, Pli est au repos, le canevas est retiré, et il n'y a aucune erreur.

## Ce qui coûtait (mesuré avant de corriger)

Dans une vraie fenêtre, une image de l'aller coûtait 150 à 530 ms. Les trois postes les plus coûteux :

1. **5 084 cailloux tracés un par un** : un polygone, plus un halo et une traînée pour certains. Chacun avait sa couleur écrite en texte `rgba(...)`, que le navigateur doit relire à chaque fois. La carte graphique recevait des milliers de tracés par image.
2. **Les cailloux de Pli** : environ 400, avec 4 tracés chacun.
3. **Le DOM à chaque image** : `setBody()` cherchait les éléments et réécrivait leurs styles. Les racines vertes utilisaient `shadowBlur`.

## Ce qui a été changé (dans `pli/pli.js`, copie de `mascotte-pli/pli.js`)

| Changement | Gain mesuré |
| --- | --- |
| Atlas de sprites : 4 formes × 8 angles × 16 couleurs, plus un halo dégradé, dessinés une seule fois avant que Pli se mette à marcher. Chaque caillou devient un seul `drawImage`, sans tracé ni changement de matrice. Données en `Float32Array`, rien n'est créé à chaque image. | Démo, DPR 1 : de 6,4 à 46 i/s à l'aller ; dessin JS d'environ 23 ms à 6 à 8 ms par image |
| Budget de cailloux : 2 600 sur ordinateur et 900 sur téléphone (× 0,65 sur un appareil modeste), un peu plus gros. La réduction se fait en route : si le p90 de la durée d'image dépasse 18 ms, 40 % des cailloux s'effacent en 150 ms, deux fois au plus. | Inclus dans la ligne précédente. Dans le musée, la réduction se déclenche toujours (niveau 2). |
| Canevas plafonné à 1,5 (1,25 sur téléphone) | Démo, DPR 2 : de 9,5 à 53 i/s à l'aller |
| Racines sans `shadowBlur` (trait large et pâle sous le trait fin) ; pas de traînée tracée caillou par caillou | Non isolé |
| `setBody()` n'écrit dans le DOM que si la valeur change | Non isolé (moins de 0,2 ms par image) |
| Horloge pilotée par les images, par pas bornés à 50 ms. La préparation n'est pas comptée, et l'onglet ne rattrape pas le temps à son retour. | Supprime les sauts |
| Minuterie de sécurité qui attend tant que les images arrivent. Avant, elle coupait la transformation dès qu'une image dépassait 200 ms. | Corrige une fin brutale sur un appareil lent |
| Panneau caché sans être peint pendant l'assemblage (`visibility:hidden`) | Pas de gain mesurable dans le musée |

**Mouvement :**
- un bruit stable de ± 25 % sur les départs et les arrivées casse les bandes régulières ;
- l'accélération se fait en `easeInOutCubic`, et chaque caillou dépasse sa place de 4 px au plus avant de s'y poser ;
- les cailloux posés respirent de 1 à 2 px, ce qui supprime le temps mort ;
- l'anneau de la plaque commence quand 85 % des cailloux sont posés et dure 0,4 s ; les cailloux recouverts s'effacent en fondu ;
- la remise de la plaque dessinée à la vraie interface et le retour du fantôme durent au moins 200 ms ;
- rien n'apparaît ni ne disparaît en une image aux deux bouts.

## Critères non tenus, et pourquoi

| Critère | Résultat | Explication |
| --- | --- | --- |
| ≥ 58 i/s, p95 ≤ 20 ms, ≤ 2 images > 33 ms (DPR 1) | 35 à 40 i/s, p95 50 ms | Le dessin JavaScript ne prend plus que 6 à 9 ms par image. Le reste du temps, Chrome attend la carte graphique, partagée avec la scène WebGL du musée, que le musée redessine à chaque image (`js/main.js`, `scene.render`). Même sans dessiner un seul caillou (`PERF_QUERY=skip=grains,pebbles,fade,halo`), le musée tombe à environ 51 i/s pendant la transformation. |
| Même critère à DPR 2 | 19 à 22 i/s | Le musée seul ne tient que 34 i/s sur cette machine. |
| Processeur ralenti × 4 : ≥ 45 i/s, aucune image > 100 ms | 0,4 à 1,2 i/s | Non tenu. Sous ce ralentissement, une image du canevas coûte des secondes, et non 4 fois plus. Je suppose (sans l'avoir vérifié) que le ralentissement simulé par Chrome bloque aussi les échanges avec la carte graphique. À vérifier sur un vrai appareil lent. |
| Mettre three.js en pause pendant la transformation | Non fait | Cela demande de modifier le musée (`js/main.js`). C'est une décision d'équipe : Pli ne touche pas au musée. Une ligne suffirait : ne pas appeler `scene.render` pendant que `html` porte un attribut posé par Pli. |
| Vidéo de contrôle à 60 i/s | Non faite | Pas de `ffmpeg` sur la machine. |
| Coupe dans le DOM (passage de la plaque dessinée à la vraie interface) | Non mesurée | Le contrôle de continuité ne lit que le canevas. Le passage est un fondu de 200 ms, mais ce n'est pas vérifié par une capture. |

## Commandes

```sh
python pli/serve.py
HEADFUL=1 node pli/tests/perf-particules.js                       # trois configurations, plus la continuité
HEADFUL=1 PERF_ONLY="DPR 1" PERF_QUERY=skip=halo node pli/tests/perf-particules.js --no-check   # couper une étape
```
