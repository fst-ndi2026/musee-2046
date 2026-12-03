# Casse-site 🧱

> Défi **Casse-site** (Capgemini) — Nuit de l'Info 2026 · Équipe FST, Université de Nouakchott

**Ce site fonctionne. Pour l'instant.** Chaque lien, bouton, titre et formulaire de la page marche vraiment — et chacun peut être cassé par la balle, avec une vraie conséquence.

**Démo en ligne** : https://ndi2026-casse-site.vercel.app · **Dépôt** : https://github.com/mohamedElvadhel/ndi2026-casse-site

## Défi visé

| Critère du défi | Notre réponse |
|---|---|
| Originalité de l'approche | Pas de jeu dans un cadre : la balle parcourt tout l'écran et les briques sont les vrais éléments du site, qui restent fonctionnels tant qu'ils tiennent debout |
| Qualité de la réalisation | Moteur testé (vitest), API sécurisée et testée (supertest), CI GitHub Actions, partie complète jouée automatiquement dans un navigateur |
| Mécaniques proposées | 12 conséquences réelles (dont l'effondrement du site), solidité selon l'importance (h1 = 3 coups), combo ×5, bonus cachés, débris à rattraper, Ctrl+Z payant, boss final 404 |
| Plaisir | Le site retombe en HTML brut, mélange le français et l'arabe, joue faux, s'effondre ; sons et musique générés, classement des casseurs |

## Tout fonctionne… et tout se casse

| Élément | Fonctionne vraiment | Une fois cassé |
|---|---|---|
| Brique `style.css` | — | Le site retombe en HTML brut |
| Brique `police.woff2` | — | La police saute, le navigateur improvise |
| Sélecteur de thème | Clair / sombre, choix retenu | Couleurs aléatoires |
| Logo | Retour en haut de page | L'onglet devient 💥 (titre + icône) |
| Menu | Navigation vers les sections | Le lien disparaît |
| Bannière cookies | Choix enregistré, « Gérer les cookies » la rappelle | « Tous les cookies acceptés » + multi-balles |
| Recherche 🔍 | Surligne chaque occurrence, compteur, ↑ ↓ (CSS Highlight API, sans toucher au DOM) | Disparaît, le surlignage s'éteint |
| Langue FR / ع | Tout le site en arabe, de droite à gauche, choix retenu | Les deux langues se mélangent, le sens de lecture s'inverse |
| Platine 🎵 | 3 boucles 8 bits générées par le code, lecture, volume | La musique joue faux |
| Fondations 🧱 (3 coups) | — | Le site penche et tous les éléments s'affaissent : viser devient plus dur |
| Classement | Scores réels | Les lignes tombent une à une |
| Tableau de bord (score, vies) | Affiche la partie | +100 chacun, mais on joue à l'aveugle |

Quand tout est cassé, une page **404** apparaît : l'abattre redémarre le site et termine la partie.

## Commandes
Souris ou doigt pour la raquette · `←` `→` · `Espace` lancer / pause · `Ctrl+Z` réparer le dernier élément (−50 pts) · `Échap` pause. Faire défiler la page pendant la partie amène d'autres éléments sous la balle (boutons ▲ ▼ sur écran tactile).

## Accessibilité et éco-conception
- Le site est entièrement utilisable sans jouer ; lien d'évitement, focus visible, annonces `aria-live`
- `prefers-reduced-motion` : pas de chute animée, pas de défilement doux
- Polices système, sons et musique générés par le code (aucun fichier audio), boucle d'animation arrêtée dès qu'il n'y a rien à animer, musique coupée quand l'onglet est caché
- Site entièrement traduit en arabe (RTL) ; un test vérifie que chaque texte français a sa traduction

## Lancer en local
1. `cp .env.example .env` (Windows : `copy .env.example .env`)
2. `npm install`
3. Terminal 1 : `npm run dev:api` · Terminal 2 : `npm run dev:web`
4. Ouvrir http://localhost:5173

PostgreSQL (optionnel) : `docker compose up -d db`, puis
`DATABASE_URL=postgres://ndi:ndi_dev_only@localhost:5432/ndi` dans `.env`.

## Architecture
- `apps/web/src/site` : le site réel (en-tête, recherche, accueil, principe, classement, platine, pied de page, fondations)
- `apps/web/src/i18n` : dictionnaire FR / AR et mode « mélangé »
- `apps/web/src/game` : `engine.ts` (physique pure, testée), `Demolition.ts` (moteur pleine page), `effects.ts` (conséquences réversibles), `sound.ts`, `music.ts`
- `apps/web/src/styles` : `game.css` (toujours actif) et `site.css` (dépend de la classe `.styled`, retirée quand on casse `style.css`)
- `apps/api` : Express (`/api/health`, `GET|POST /api/scores`)
- `api/index.ts` : point d'entrée Vercel · `db/init` : schéma SQL

## Tests
`npm test` (vitest + supertest) · `npm run lint` (TypeScript)

## Déploiement
Vercel : build `npm run build`, sortie `apps/web/dist`, fonctions dans `api/`. En-têtes de sécurité et CSP dans `vercel.json`.
Pour un classement persistant, définir `DATABASE_URL` (Neon) et exécuter `db/init/001_schema.sql`.

## Licence
MIT (voir `LICENSE`).
