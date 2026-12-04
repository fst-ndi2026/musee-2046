/* Pli × Musée 2046 : la logique d'aide (les règles de Pli pour ce musée).
   Chaque règle répond à un signal réel (voir contexte.js), dit une seule chose (20 mots au plus, vouvoiement),
   propose une action qui la fait, et dit pourquoi elle parle. Les actions passent par les commandes du musée
   lui-même (boutons clavier .kbd, défilement natif) : Pli ne contourne jamais le moteur de visite. */
(function (g) {
  'use strict';
  var NS = g.PliMusee = g.PliMusee || {};
  var pl = function (n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); };

  // A : les actions fournies par hote.js (allerSalle, allerCartel, etape, basculerPause, enPause, presenter, etat)
  NS.regles = function (A) {
    var E = NS.etat;
    var ici = function () {
      var s = E.salle, c = E.cartel;
      if (s >= 1 && s <= 5) {
        var info = E.infoSalle(s), n = E.cartels[s].length, k = c && c.r === s ? c.i + 1 : 1;
        return 'Salle ' + s + ' sur 5, ' + info.nom + ' (' + info.kicker.replace(/^Salle \d · /, '') + '). Objet ' + k + ' sur ' + n + '.';
      }
      return s === 6 ? 'Vous êtes à la sortie du musée.' : 'Vous êtes à l’entrée : le musée commence en 2006.';
    };
    return [
      /* ---------- Scénario 1 : accueil et orientation ---------- */
      { id: 'entree-immobile', on: 'musee:entree-immobile', level: 'hint', context: 'entree', maxShows: 1,
        text: 'Ce musée se visite en faisant défiler : molette, doigt ou flèche bas.',
        why: function (ctx, d) { return 'Vous êtes à l’entrée depuis ' + ((d && d.secondes) || 9) + ' secondes sans avoir fait défiler.'; },
        actions: [{ label: 'Entrer dans la salle 1', run: function () { A.allerSalle(1); } }] },
      { id: 'hesitation', on: 'musee:hesitation', level: 'hint', maxShows: 1,
        text: 'Les flèches haut et bas passent d’un objet au suivant, sans rien manquer.',
        why: function (ctx, d) { return 'Vous avez changé de sens ' + d.n + ' fois en quelques secondes sans arriver sur un nouvel objet.'; },
        actions: [{ label: 'Objet suivant', run: function () { A.etape(1); } }] },
      { id: 'ou-suis-je', on: 'ask', label: 'Où suis-je ?', when: function (ctx) { return ctx.context !== 'sortie'; },
        text: function () { return ici(); },
        why: 'Je lis la salle et l’objet affichés par le musée.',
        actions: [{ label: 'Objet suivant', run: function () { A.etape(1); } },
                  { label: 'Salle suivante', run: function () { A.allerSalle(Math.min(6, E.salle + 1)); } }] },
      { id: 'comment-visiter', on: 'ask', label: 'Comment visiter ?',
        text: 'Faites défiler. Flèches : objet suivant ou précédent. Touche P : pause des animations.',
        actions: [{ label: function () { return A.enPause() ? 'Reprendre les animations' : 'Mettre les animations en pause'; }, run: function () { A.basculerPause(); } }] },
      { id: 'plan', on: 'ask', label: 'Plan du musée',
        text: function () { return 'Vous avez vu ' + pl(E.vus.size, 'objet', 'objets') + ' sur ' + E.total + '. Le plan montre aussi ceux qui restent.'; },
        why: 'Je compte les cartels que le musée a affichés pendant votre visite.',
        actions: [{ label: 'Voir le plan', keepOpen: true, run: function () { A.presenter({ type: 'plan-musee', title: 'Plan du musée' }); } }] },

      /* ---------- Scénario 2 : une vraie difficulté, et sa solution ---------- */
      { id: 'objets-passes', on: 'musee:objets-passes', level: 'hint', mood: 'concern', maxShows: 2, cooldown: 60000, maxDismiss: 2,
        text: function (ctx, d) { return 'Vous avez passé ' + pl(d.n, 'objet', 'objets') + ' sans le' + (d.n > 1 ? 's' : '') + ' voir. Revenir au premier ?'; },
        why: function (ctx, d) { return 'Le défilement rapide a sauté : ' + d.liste.map(function (c) { return c.annee + ', ' + c.titre; }).join(' ; '); },
        actions: [{ label: function (ctx, d) { return 'Revenir à ' + d.premier.annee; }, run: function (ctx, d) { A.allerCartel(d.premier.r, d.premier.i); } }] },
      { id: 'souvenir-efface', on: 'musee:souvenir-efface', level: 'hint', context: 'salle-5', maxShows: 2,
        text: 'Ce souvenir s’efface à l’écran. Je peux vous en écrire le texte complet.',
        why: 'En salle 5, le texte affiché est volontairement abîmé ; le texte complet reste dans la page.',
        actions: [{ label: 'Lire le texte complet', keepOpen: true, run: function (ctx, d) {
          A.presenter({ type: 'text', title: d.annee + ' · ' + d.titre, text: d.texte + ' ' + d.pourquoi });
        } }] },

      /* ---------- Blocage : le visiteur pousse contre le bout de la page (le geste reste sans effet) ---------- */
      { id: 'butee-bas', on: 'musee:butee', level: 'blocker', mood: 'concern', maxShows: 3, cooldown: 15000,
        when: function (ctx, d) { return d.sens === 'bas'; },
        text: function () { return E.vus.size < E.total ? 'C’est la fin du musée : on ne descend plus. Le plan montre les objets qui restent.' : 'C’est la fin du musée : on ne descend plus. Revenir à l’entrée ?'; },
        why: 'Vous avez fait défiler vers le bas trois fois de suite alors que la page ne bouge plus.',
        actions: [{ label: 'Revenir à l’entrée', run: function () { A.allerSalle(0); } },
                  { label: 'Voir le plan', keepOpen: true, run: function () { A.presenter({ type: 'plan-musee', title: 'Plan du musée' }); } }] },
      { id: 'butee-haut', on: 'musee:butee', level: 'blocker', mood: 'concern', maxShows: 3, cooldown: 15000,
        when: function (ctx, d) { return d.sens === 'haut'; },
        text: 'Vous êtes tout en haut : le musée se visite vers le bas, de 2006 à 2046.',
        why: 'Vous avez fait défiler vers le haut trois fois de suite alors que la page ne bouge plus.',
        actions: [{ label: 'Entrer dans la salle 1', run: function () { A.allerSalle(1); } }] },

      /* ---------- Inactivité : 30 s sans rien faire ---------- */
      { id: 'inactif', on: 'musee:inactif', level: 'hint', maxShows: 3, cooldown: 60000,
        text: function () {
          var s = E.salle;
          if (s >= 1 && s <= 5) return 'Toujours là ? Vous êtes en salle ' + s + '. On passe à l’objet suivant ?';
          return s === 6 ? 'Toujours là ? La visite est finie : on recommence depuis 2006 ?' : 'Toujours là ? Faites défiler vers le bas pour entrer en 2006.';
        },
        why: function (ctx, d) { return 'Rien n’a bougé depuis ' + ((d && d.secondes) || 30) + ' secondes : ni molette, ni touche, ni doigt.'; },
        actions: [{ label: function () { var s = E.salle; return s >= 1 && s <= 5 ? 'Objet suivant' : s === 6 ? 'Revenir à l’entrée' : 'Entrer dans la salle 1'; },
                    run: function () { var s = E.salle; if (s >= 1 && s <= 5) A.etape(1); else A.allerSalle(s === 6 ? 0 : 1); } },
                  { label: 'Voir le plan', keepOpen: true, run: function () { A.presenter({ type: 'plan-musee', title: 'Plan du musée' }); } }] },

      /* ---------- Scénario 3 : la réussite ---------- */
      { id: 'salle-retrouvee', on: 'musee:salle-complete', level: 'praise', mood: 'happy', maxShows: 5,
        when: function (ctx, d) { return d.retour; },            // un bravo seulement après une difficulté surmontée
        text: function (ctx, d) { return 'Salle ' + d.r + ' complète : vous avez retrouvé les objets passés.'; },
        actions: [{ label: 'Salle suivante', run: function (ctx, d) { A.allerSalle(Math.min(6, d.r + 1)); } }] },
      { id: 'sortie-complete', on: 'musee:sortie', level: 'praise', mood: 'happy', maxShows: 1,
        when: function (ctx, d) { return d.manques.length === 0; },
        text: function (ctx, d) { return 'Vous avez traversé quarante ans : ' + d.vus + ' objets sur ' + d.total + '.'; },
        actions: [{ label: 'Revenir à l’entrée', run: function () { A.allerSalle(0); } }] },
      { id: 'sortie-manques', on: 'musee:sortie', level: 'hint', maxShows: 1,
        when: function (ctx, d) { return d.manques.length > 0 && d.vus > 0; },
        text: function (ctx, d) { return 'Vous avez vu ' + pl(d.vus, 'objet', 'objets') + ' sur ' + d.total + '. ' + (d.manques.length > 1 ? 'Voir les ' + d.manques.length + ' manqués ?' : 'Voir celui qui manque ?'); },
        why: 'Je compte les cartels que le musée a affichés pendant votre visite.',
        actions: [{ label: 'Voir le premier manqué', run: function (ctx, d) { A.allerCartel(d.manques[0].r, d.manques[0].i); } },
                  { label: 'Voir le plan', keepOpen: true, run: function () { A.presenter({ type: 'plan-musee', title: 'Plan du musée' }); } }] }
    ];
  };
})(window);
