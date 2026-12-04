# Pli dans le musée 2046

Pli, le marque-page plié, est une mascotte d'interface (défi CESI « Faire revenir une mascotte d'antan »). Ce dossier l'ajoute au musée **sans modifier un seul fichier du musée**.

## Lancer

```sh
python pli/serve.py            # http://127.0.0.1:8766/
```

Ce serveur sert le musée tel quel et ajoute les quatre scripts de Pli juste avant `</body>`, au moment de l'envoi.
- **Le musée seul :** <http://127.0.0.1:8766/?pli=0>, ou `python tools/serve.py` comme d'habitude.

## Tests

```sh
python pli/serve.py                      # dans un terminal
node pli/tests/musee.e2e.js              # dans un autre : 33 vérifications, environ 4 min (PARALLEL=1 sur une machine lente)
python tools/captures.py --url http://127.0.0.1:8766/ --skip-shots --only veille   # la veille « deux yeux » (Playwright)
```

- `ONLY=veilleChevauchement,preferences node pli/tests/musee.e2e.js` : seulement certains groupes.
- Paramètres d'adresse réservés aux tests (lus par `musee/hote.js`) : `?pli_test=veille` (sauts de veille toutes les 0,6 à 1,2 s, clignement toutes les 0,4 à 0,6 s), `?pli_lang=ar`, `?pli_pos=start`.

- **Puppeteer :** le test le prend dans `../NuitInfo-Starter/mascotte-pli/node_modules`, ou dans le dossier indiqué par `PUPPETEER_DIR`.
- **Chrome :** `CHROME_PATH`.

## Veille : deux yeux au bord bas

Quand le visiteur demande le silence (« Chut »), Pli marche jusqu'au bord, puis se roule en **deux yeux ronds** qui dépassent du bord bas de l'écran, dans son coin (bas-droite ; bas-gauche en arabe ou avec `position: 'start'`). Ils ne disent rien.
- Entrée : le pli se rabat, les yeux sortent à 0,6 s et sautent une fois (12 px puis 5 px, 900 ms, le second œil 80 ms après).
- Ensuite : un clignement toutes les 15 à 30 s ; un petit saut de 6 px toutes les 60 à 120 s, **4 au plus par session** (compteur en `sessionStorage`), jamais pendant un défilement, une frappe ou un clic (ni dans les 3 s après), ni pendant une glissade du musée (`__musee.gliding`).
- Survol ou focus clavier : les yeux montent de 6 px. Clic, Entrée ou Alt+Maj+B : petit saut, les yeux redescendent, le pli revient (0,7 s).
- Mouvement réduit ou « Animations : désactivées » : fondu de 150 ms, aucun saut, aucun clignement, aucun mouvement au survol.
- Aucune bulle, aucune annonce, aucun focus déplacé ; aucune boucle (`requestAnimationFrame` ou `infinite`) ; minuteries annulées au réveil et dans `destroy()`. Diagnostic : `pliMusee.sleepInfo()`.
- Zone cliquable 52 × 44 px ; les yeux ne touchent ni `.prog` ni un cartel, aux 23 paliers (1440 × 900 et 390 × 844).

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `pli.js` | le composant Pli (copie de `mascotte-pli/pli.js`, v0.14.0 : veille « deux yeux »), sans dépendance |
| `musee/contexte.js` | détection : lit ce que le musée écrit déjà (salle, cartel affiché, thème, pause, défilement) et en tire des événements |
| `musee/regles.js` | la logique d'aide : une règle par situation (3 scénarios), plus les questions « Où suis-je ? », « Comment visiter ? » et « Plan du musée » |
| `musee/hote.js` | l'intégration : crée Pli, branche la détection, fournit les actions (par les commandes clavier du musée) et le plan du musée (contenu numérique) |
| `serve.py` | serveur de développement qui ajoute Pli |
| `tests/musee.e2e.js` | tests de bout en bout dans le vrai musée |
| `tests/perf-particules.js` | fluidité de la transformation dans le musée (`HEADFUL=1`), résultats dans `PERF-PARTICULES.md` |
| `PERF-PARTICULES.md` | mesures avant / après de la transformation, ce qui a été changé, critères non tenus |

## Désactiver Pli

- **Une visite :** ajouter `?pli=0` à l'adresse.
- **Pour de bon :** ne pas charger les scripts. Le musée ne dépend de rien dans ce dossier.
- **Pour le visiteur :** il peut faire taire Pli d'un geste (« Chut », Échap), le réduire (« Me faire tout petit ») ou régler sa fréquence. Ces choix sont gardés.

## Mise en ligne (décision d'équipe, non faite)

Pour que Pli soit présent sans `serve.py`, il faudrait ajouter ces quatre lignes à la fin de `index.html`, juste avant `</body>`. Ce serait la seule modification du musée :

```html
<script defer src="pli/pli.js"></script>
<script defer src="pli/musee/contexte.js"></script>
<script defer src="pli/musee/regles.js"></script>
<script defer src="pli/musee/hote.js"></script>
```
