# Rapport d'intégration : Pli dans le musée 2046

**Date :** 3 décembre 2026.

**Dépôt et branche :**
- dépôt `fst-ndi2026/musee-2046` ;
- branche locale `feat/pli` (rien n'a été envoyé sur GitHub) ;
- Pli v0.13.0.

**Règle tenue :** aucun fichier du musée n'est modifié. `git status` ne montre que le nouveau dossier `pli/`, et `git diff` est vide.

## Comment lire les statuts

- **VÉRIFIÉ :** un test automatique l'exerce dans le vrai musée et il passe.
- **IMPLÉMENTÉ, NON VÉRIFIÉ :** le code existe, mais aucun test ne l'exerce.
- **PARTIEL :** une partie seulement est faite ou vérifiée.
- **NON IMPLÉMENTÉ :** pas fait.

**Tests lancés le 3 décembre :**
- `node pli/tests/musee.e2e.js` : **26/26** dans le musée (Chrome sans tête ; une vérification avec WebGL réel en rendu logiciel).
- `npm test` dans `mascotte-pli` : **77/77**, aucune régression du composant.
- Script de mesure hors suite : 0 recouvrement de texte par Pli au repos sur les 23 paliers, en 6 tailles d'écran (360, 390, 768, 1280, 1366 et 1920 px).

## Exigences CESI et intégration

| Exigence | Statut | Preuve |
| --- | --- | --- |
| Intégration sans modifier le musée | VÉRIFIÉ | `git status` ; serveur `pli/serve.py` qui injecte au moment de l'envoi |
| Pli désactivable sans casser le musée (`?pli=0`) | VÉRIFIÉ | test « musée seul » : aucun script de Pli, visite au clavier, 0 erreur |
| Le musée fonctionne avec Pli (clavier, molette, WebGL) | VÉRIFIÉ | tests « avec Pli » et « WebGL actif », 0 erreur JavaScript |
| Contexte réel : salle, thème, pause | VÉRIFIÉ | test « contexte » (entrée, salles 3 et 5, sortie, thème) et test « touche P » |
| Scénario 1, accueil : 9 s immobile à l'entrée → explication, puis « Entrer dans la salle 1 » | VÉRIFIÉ | test « scénario 1 », sans vol du focus, annoncé par la région `aria-live` |
| Questions à la demande : « Où suis-je ? », « Comment visiter ? », « Plan du musée » | VÉRIFIÉ (menu et plan) ; NON VÉRIFIÉ pour le texte de « Où suis-je ? » | test « plan » |
| Scénario 2, objets sautés → « Revenir à 2007 » | VÉRIFIÉ | test « scénario 2 » |
| Scénario 2 bis, souvenir abîmé (salle 5) → texte complet sur papier | VÉRIFIÉ | test « souvenir » |
| Hésitation (allers-retours) → « Objet suivant » | IMPLÉMENTÉ, NON VÉRIFIÉ | aucun test ne reproduit les demi-tours |
| Scénario 3, salle complétée après une difficulté → bravo qui se range seul | VÉRIFIÉ | test « scénario 2 », suite |
| Scénario 3, sortie avec les 21 objets vus → bravo | VÉRIFIÉ | test « sortie complète » |
| Sortie avec des manques → compte et premier manqué | VÉRIFIÉ | test « sortie avec manques » |
| Contenu numérique réel : le plan des 21 cartels (transformation en appareil, panneau sans texte caché) | VÉRIFIÉ | test « plan » : 3,6 s, focus sur le premier objet non vu, Échap, retour du focus |
| Contrôle : Chut, fréquence (dont « dès que je peux aider »), mode d'antan (Clippy), tout petit, gardés | VÉRIFIÉ | test « préférences » (rechargement), test « Chut », test « réglages » |
| Clavier : Alt+Maj+B, flèches gardées par Pli, flèches dans le plan, Entrée, Échap | VÉRIFIÉ | tests « clavier » et « clavier dans le plan » |
| Après le plan, Pli revient entier et se rouvre (défaut signalé par l'utilisateur) | VÉRIFIÉ | test « après le plan » (fermé par un objet choisi et par la croix) ; test « rouvrir Pli après l'écran » dans `mascotte-pli` |
| Mouvement réduit | VÉRIFIÉ | test « mouvement réduit » : plan immédiat, sans cailloux |
| Ne jamais cacher le texte (Pli au repos) | VÉRIFIÉ | test « au repos » (2 tailles × 7 paliers) et mesure complète (6 tailles × 23 paliers) |
| Téléphone : plan en fenêtre dans l'écran, croix ≥ 40 px | VÉRIFIÉ | test « téléphone » |
| Lecteur d'écran réel (NVDA) | NON VÉRIFIÉ | à faire par un humain (grille : `mascotte-pli/docs/TESTS-HUMAINS.md`) |
| Gestes tactiles sur un vrai téléphone | NON VÉRIFIÉ | émulation seulement |
| Tests avec des visiteurs non développeurs | NON VÉRIFIÉ | à faire |
| Mise en ligne sans `serve.py` (4 lignes dans `index.html`) | NON IMPLÉMENTÉ | décision d'équipe, voir `pli/README.md` |

## Ce que Pli a appris pour ce musée (dans `pli.js`, réutilisable ailleurs)

- **Une place sans texte** (`avoidText`) :
  - au repos, Pli se poste au sol là où il ne cache aucun texte ;
  - sinon, il se fait petit ;
  - sinon, il recule hors du bord, et seule une bande de 24 px dépasse, comme un marque-page qui dépasse du livre ;
  - il ressort pour parler, ou quand le clavier le désigne ;
  - il vérifie trois fois après l'arrêt, puis encore tant que la page bouge (8 fois au plus, rien en continu).
- **Un texte visible compte,** même s'il est marqué `aria-hidden` (dates décoratives, barre de progression), pour le panneau comme pour la place au sol.
- `pause()`, `setTheme()`, `minimize()` / `restore()`, `setRetro()` (mode d'antan) et la fréquence `chatty`.
- L'offre du mode d'antan est liée à son écran : quitter la salle l'efface.
- **Transformation du plan alignée sur le storyboard** : couleur papier → or → cyan, flux ordonné (bords d'abord, contour d'abord), plaque révélée en anneau, racines vertes depuis les bords, retour par un trou qui s'ouvre au centre. Après ce changement : 26/26 (`PARALLEL=2`) et 77/77.
- Test « scénario 1 » rendu fiable : il attend l'annonce `aria-live`, qui suit la bulle de 60 ms.

## Défauts trouvés et corrigés pendant l'intégration

1. **Objets sautés :** la liste était vide (`[].slice.call` sur un `Set`), et le conseil plantait. Corrigé avec `Array.from`.
2. **Glissade vers une salle lointaine :** le musée affiche les cartels intermédiaires une fraction de seconde. Ils étaient comptés comme vus, et les salles traversées déclenchaient le mode d'antan. Désormais, un cartel compte après 0,8 s à l'écran et une salle après 0,6 s.
3. **Flèches dans Pli :** le musée ne les recevait plus, mais le navigateur faisait défiler la page tout seul, donc la visite bougeait quand même. Le défilement natif est maintenant bloqué ; les champs et les boutons gardent leurs touches.
4. **Panneau du plan :** il était posé sur du texte `aria-hidden` visible. Corrigé.
5. **Place de Pli :** il décidait avant la fin des fondus du musée. Les vérifications sont maintenant répétées.
6. **Signalé par l'utilisateur, après le plan :**
   - Pli disparaissait, il ne restait que ses jambes, et il ne se rouvrait plus. L'animation d'extinction de l'écran (`clip-path`, gardée à la fin) restait accrochée à la bulle, et toute bulle suivante s'ouvrait découpée et invisible. Corrigé dans `pli.js` (`clearCrt()`). Le défaut existait aussi dans la démo de la mascotte, après une vidéo.
   - Choisir un objet dans le plan déclenchait à tort « Vous avez passé N objets ». Un saut demandé (plan, bouton de salle, action de Pli) ne compte plus comme des objets passés.

## Points à arbitrer par l'équipe

- **« Aucun bouton à presser » :** Pli propose des boutons facultatifs. Garde-fous :
  - il parle peu ;
  - son premier conseil explique le défilement ;
  - aucune action n'est nécessaire ;
  - toutes passent par les commandes du musée ;
  - Chut et `?pli=0` existent.
- **Dépendances fragiles :**
  - la position du cartel est lue dans le texte français de `#progRoom` (« Salle X sur 5 · objet Y sur Z »), avec un repli sur `window.__musee.shown()` ;
  - aller à un objet précis utilise `window.__musee.stops`, avec un repli au début de la salle.

  Si l'équipe change ces textes ou retire cet outil, la détection des cartels s'arrête, mais Pli et le musée continuent de fonctionner.
- **« Vu » est une estimation :** un cartel resté 0,8 s à l'écran.
