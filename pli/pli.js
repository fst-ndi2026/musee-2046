/*!
 * Pli — mascotte d'interface contextuelle, discrète et accessible.
 * Nuit de l'Info 2026 · défi « Faire revenir une mascotte d'antan ».
 * Vanilla JS, aucune dépendance. Un seul fichier : il injecte son CSS.
 *
 *   <script src="pli.js"><\/script>
 *   const pli = Pli.create({ rules: [...] });
 *   pli.emit('field:error', { field: 'email', el: input });
 *
 * Licence : MIT. Personnage original (aucune reprise d'un personnage existant).
 */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Textes de l'interface (le contenu des conseils vient des règles)   */
  /* ------------------------------------------------------------------ */
  var I18N = {
    fr: {
      assistant: 'assistant', pending: function (n) { return n === 1 ? '1 conseil en attente' : n + ' conseils en attente'; },
      asleep: 'en veille', close: 'Fermer', hush: 'Chut', notUseful: 'Pas utile', why: 'Pourquoi je dis ça ?',
      settings: 'Réglages', back: 'Retour', freq: 'Quand puis-je parler ?',
      freqNormal: 'Quand vous semblez bloqué', freqDiscreet: 'Seulement en cas d’erreur', freqSilent: 'Jamais de moi-même', freqChatty: 'Dès que je peux aider',
      retro: 'Mode d’antan : je propose mon aide à chaque nouvelle étape, comme les assistants d’autrefois', mini: 'Me faire tout petit', grow: 'Agrandir', shrink: 'Réduire',
      retroOffer: function (t) { return 'On dirait que vous visitez « ' + t + ' ». Voulez-vous de l’aide ?'; }, retroYes: 'Oui, montrez-moi', retroNo: 'Non merci',
      hushFor: 'Me taire pendant…', h15: '15 minutes', hSession: 'cette session', hForever: 'jusqu’à ce que vous me rappeliez',
      wake: 'Réveiller', sleeping: 'Je suis en veille. Cliquez pour me réveiller.', motion: 'Animations', motionOn: 'Activées', motionOff: 'Désactivées',
      forget: 'Oublier mes préférences', nothing: 'Rien à signaler. Je reste là si besoin.', hushed: 'D’accord, je me tais.',
      noted: 'Noté, je ne le redirai plus.', missed: function (n) { return n === 1 ? 'Pendant ma veille, j’ai gardé 1 conseil.' : 'Pendant ma veille, j’ai gardé ' + n + ' conseils.'; },
      intro: 'Bonjour, je suis Pli, le coin de votre page. Je n’interviens que si vous semblez bloqué. Dites « Chut » et je me replie.', gotIt: 'Compris', helpTitle: 'Je peux vous aider sur :', show: 'Voir', shortcut: 'Raccourci : Alt+Maj+B', said: 'dit',
      resume: function (t) { return 'Vous étiez sur « ' + t + ' ». J’ai corné la page : on y retourne ?'; }, resumeGo: 'Y retourner',
      tooMuch: 'Je parle peut-être trop. Je passe en mode discret, seulement pour les erreurs ?', tooMuchYes: 'Oui, mode discret', tooMuchNo: 'Non, restez ainsi', discreetOn: 'Mode discret activé.',
      watch: 'Voir la vidéo', seeOnScreen: 'Voir à l’écran', videoClose: 'Fermer la vidéo', videoOpen: function (t) { return 'Vidéo : ' + t + '. Échap pour la fermer.'; }
    },
    en: {
      assistant: 'assistant', pending: function (n) { return n === 1 ? '1 tip waiting' : n + ' tips waiting'; },
      asleep: 'asleep', close: 'Close', hush: 'Hush', notUseful: 'Not helpful', why: 'Why am I saying this?',
      settings: 'Settings', back: 'Back', freq: 'When may I speak?',
      freqNormal: 'When you seem stuck', freqDiscreet: 'Only on errors', freqSilent: 'Never on my own', freqChatty: 'Whenever I can help',
      retro: 'Old-school mode: I offer help at every new step, like the assistants of the past', mini: 'Make me small', grow: 'Enlarge', shrink: 'Shrink',
      retroOffer: function (t) { return 'It looks like you are visiting “' + t + '”. Would you like help?'; }, retroYes: 'Yes, show me', retroNo: 'No thanks',
      hushFor: 'Stay quiet for…', h15: '15 minutes', hSession: 'this session', hForever: 'until you call me',
      wake: 'Wake up', sleeping: 'I am asleep. Click to wake me.', motion: 'Animations', motionOn: 'On', motionOff: 'Off',
      forget: 'Forget my preferences', nothing: 'All good. I’m here if you need me.', hushed: 'Okay, going quiet.',
      noted: 'Noted, I won’t say that again.', missed: function (n) { return 'While asleep I kept ' + n + (n === 1 ? ' tip.' : ' tips.'); },
      intro: 'Hi, I’m Pli, the corner of your page. I only step in if you seem stuck. Say “Hush” and I fold away.', gotIt: 'Got it', helpTitle: 'I can help with:', show: 'Show', shortcut: 'Shortcut: Alt+Shift+B', said: 'says',
      resume: function (t) { return 'You were on “' + t + '”. I folded the page corner: go back there?'; }, resumeGo: 'Go back',
      tooMuch: 'Maybe I talk too much. Switch to discreet mode, errors only?', tooMuchYes: 'Yes, discreet', tooMuchNo: 'No, keep as is', discreetOn: 'Discreet mode on.',
      watch: 'Watch the video', seeOnScreen: 'Show on screen', videoClose: 'Close the video', videoOpen: function (t) { return 'Video: ' + t + '. Press Esc to close.'; }
    },
    ar: {
      assistant: 'مساعد', pending: function (n) { return n === 1 ? 'نصيحة واحدة في الانتظار' : n + ' نصائح في الانتظار'; },
      asleep: 'في وضع السكون', close: 'إغلاق', hush: 'صمتًا', notUseful: 'غير مفيد', why: 'لماذا أقول هذا؟',
      settings: 'الإعدادات', back: 'رجوع', freq: 'متى يمكنني التحدث؟',
      freqNormal: 'عندما تبدو متعثرًا', freqDiscreet: 'عند الأخطاء فقط', freqSilent: 'لا أتحدث من تلقاء نفسي', freqChatty: 'كلما استطعت المساعدة',
      retro: 'وضع الزمن القديم: أعرض مساعدتي عند كل خطوة جديدة، كمساعدي الأمس', mini: 'صغّرني', grow: 'تكبير', shrink: 'تصغير',
      retroOffer: function (t) { return 'يبدو أنك تزور «' + t + '». هل تريد مساعدة؟'; }, retroYes: 'نعم، أرني', retroNo: 'لا، شكرًا',
      hushFor: 'الصمت لمدة…', h15: '15 دقيقة', hSession: 'هذه الجلسة', hForever: 'حتى تناديني',
      wake: 'إيقاظ', sleeping: 'أنا في وضع السكون. انقر لإيقاظي.', motion: 'الحركة', motionOn: 'مفعّلة', motionOff: 'معطّلة',
      forget: 'نسيان تفضيلاتي', nothing: 'لا شيء يستدعي التنبيه. أنا هنا عند الحاجة.', hushed: 'حسنًا، سألتزم الصمت.',
      noted: 'تم، لن أكرر ذلك.', missed: function (n) { return 'احتفظت بـ ' + n + ' من النصائح أثناء السكون.'; },
      intro: 'مرحبًا، أنا «بلي»، زاوية صفحتك. لا أتدخل إلا إذا بدوت متعثرًا. قل «صمتًا» وسأنطوي.', gotIt: 'فهمت', helpTitle: 'يمكنني مساعدتك في:', show: 'عرض', shortcut: 'اختصار: Alt+Shift+B', said: 'يقول',
      resume: function (t) { return 'كنت في «' + t + '». طويتُ زاوية الصفحة: هل نعود إليها؟'; }, resumeGo: 'العودة',
      tooMuch: 'ربما أتكلم كثيرًا. هل أنتقل إلى الوضع الهادئ، للأخطاء فقط؟', tooMuchYes: 'نعم، الوضع الهادئ', tooMuchNo: 'لا، ابقَ كما أنت', discreetOn: 'تم تفعيل الوضع الهادئ.',
      watch: 'مشاهدة الفيديو', seeOnScreen: 'عرض على الشاشة', videoClose: 'إغلاق الفيديو', videoOpen: function (t) { return 'فيديو: ' + t + '. اضغط Esc للإغلاق.'; }
    }
  };

  var FREQ = { normal: { budget: 3, levels: ['blocker', 'hint'] }, discreet: { budget: 1, levels: ['blocker'] }, silent: { budget: 0, levels: [] },
    chatty: { budget: 6, levels: ['blocker', 'hint'], direct: true },          // Bavard : plus de messages, astuces dites tout de suite
    retro: { budget: 10, levels: ['blocker', 'hint'], direct: true } };        // mode d'antan (option, désactivé par défaut) : réglage à part

  /* ------------------------------------------------------------------ */
  /* Dessin : Pli est un petit feuillet de papier au coin corné, debout  */
  /* sur deux jambes, coiffé d'un chapeau de papier plié.                */
  /* Mode papier (par défaut) : papier blanc naturel, encre noire et     */
  /* grise, aucune couleur d'interface. Mode numérique (data-digital sur */
  /* la racine) : la même silhouette devient un petit appareil noir aux  */
  /* yeux cyan ; seules les couleurs changent, le dessin est le même.    */
  /* Repère (viewBox 0 -12 80 132) : page 16..64 × 22..88, épaules à     */
  /* y = 48, hanches à y = 87,5. Les états sont des postures en CSS.     */
  /* ------------------------------------------------------------------ */
  var EYES = '<g class="pli-eyes pli-eyes-open"><g class="pli-eye pli-eye-l"><ellipse cx="32" cy="47" rx="4.3" ry="5.7"/><circle class="pli-catch" cx="33.5" cy="44.6" r="1.35"/></g><g class="pli-eye pli-eye-r"><ellipse cx="48" cy="47" rx="4.3" ry="5.7"/><circle class="pli-catch" cx="49.5" cy="44.6" r="1.35"/></g></g>' +
    '<g class="pli-eyes pli-eyes-happy"><path d="M27.5 49 q4.5 -7 9 0"/><path d="M43.5 49 q4.5 -7 9 0"/></g>' +
    '<g class="pli-eyes pli-eyes-concern"><ellipse cx="32" cy="48.5" rx="3.7" ry="4.5"/><ellipse cx="48" cy="48.5" rx="3.7" ry="4.5"/><circle class="pli-catch" cx="33.2" cy="46.6" r="1.1"/><circle class="pli-catch" cx="49.2" cy="46.6" r="1.1"/><path class="pli-brow" d="M26 41 l8.5 -2.8"/><path class="pli-brow" d="M54 41 l-8.5 -2.8"/></g>' +
    '<g class="pli-eyes pli-eyes-closed"><path d="M28 49.5 q4 2.6 8 0"/><path d="M44 49.5 q4 2.6 8 0"/></g>';
  // chapeau en papier plié, comme dans une page de journal ; il se pose sur le haut de la page (≈ 35 % du corps)
  var HAT = '<g class="pli-hat"><path class="pli-hat-peak" d="M14 19.5 L31.5 -1 L49 19.5 Z"/><path class="pli-hat-print" d="M24 7 h5 M31 7 h4 M21.5 11.5 h8 M31.5 11.5 h7"/>' +
    '<path class="pli-hat-band" d="M11 17.5 C24 16.9 38 17.1 51 17.4 L51.2 24.8 C38 25.2 24 25 10.8 24.9 Z"/><path class="pli-hat-seam" d="M12.5 21.2 H49.5"/><path class="pli-hat-fold" d="M26 24.8 L31.5 18.3 L37 24.8"/></g>';
  // Quand Pli parle, sa page se déplie : on retrouve ses yeux en haut de la page, son chapeau dessus, ses mains qui la tiennent.
  var SHEET_FACE = '<svg class="pli-sheet-face" viewBox="22 38 36 18" aria-hidden="true" focusable="false"><g class="pli-gaze">' + EYES + '</g></svg>';
  var SHEET_HAT = '<svg class="pli-sheet-hat" viewBox="8 -3 46 29" aria-hidden="true" focusable="false">' + HAT + '</svg>';
  var FOLD = '<svg class="pli-fold" viewBox="0 0 26 26" aria-hidden="true" focusable="false"><polygon points="0,0 0,26 26,26"/></svg>';
  // la page : bords de papier légèrement irréguliers (coupés à la main), coin supérieur corné
  var PAGE = 'M16.5 22.6 C24 21.8 40 22.4 50 22 L64 36 C64.4 50 63.6 72 64.2 88.2 C48 88.9 30 87.6 16.2 88.4 C15.6 70 16.8 40 16.5 22.6 Z';
  // une main de papier : une moufle arrondie, sans doigts, qui prolonge la bande du bras (pli au poignet)
  // le contour continue celui du bras (même largeur au poignet) : la main ne se détache pas comme une boule
  var MITT = '<path class="pli-palm" d="M-3 0 C-3.3 2.4 -4.4 4 -4.4 6.5 C-4.4 9.4 -2.3 11 0 11 C2.3 11 4.4 9.4 4.4 6.5 C4.4 4 3.3 2.4 3 0 Z"/>' +
    '<path class="pli-palm-o" d="M-3 0 C-3.3 2.4 -4.4 4 -4.4 6.5 C-4.4 9.4 -2.3 11 0 11 C2.3 11 4.4 9.4 4.4 6.5 C4.4 4 3.3 2.4 3 0"/><path class="pli-wrist" d="M-2.5 1.8 H2.5"/>';
  // pied : un chausson de papier tourné vers l'extérieur
  var FOOT_A = 'M22.5 113.6 C22.5 110 25.5 108.2 29.5 108 L35.5 107.6 C37.6 107.6 38.4 109.6 38.4 113.6 Z', FOOT_B = 'M57.5 113.6 C57.5 110 54.5 108.2 50.5 108 L44.5 107.6 C42.4 107.6 41.6 109.6 41.6 113.6 Z';

  // Veille : Pli se roule en deux yeux ronds qui dépassent du bord bas de l'écran (décoratif ; le bouton garde son nom)
  var SLEEP_EYES = '<span class="pli-sleep-eyes" aria-hidden="true"><span class="pli-sleep-eye"><i></i></span><span class="pli-sleep-eye"><i></i></span></span>';

  var SVG = [
    '<svg class="pli-svg" viewBox="0 -12 80 132" aria-hidden="true" focusable="false">',
    '<defs><linearGradient id="pli-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--pli-back-hi)"/><stop offset=".55" stop-color="var(--pli-back)"/><stop offset="1" stop-color="var(--pli-back-lo)"/></linearGradient>' +
      /* mode numérique : coque noire, un peu plus claire en haut à gauche */
      '<linearGradient id="pli-grad-d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2A3036"/><stop offset=".5" stop-color="#16191C"/><stop offset="1" stop-color="#0A0C0E"/></linearGradient>' +
      /* vieillissement : les bords du papier sont un peu plus gris que le centre */
      '<radialGradient id="pli-age" cx=".45" cy=".42" r=".75"><stop offset=".5" stop-color="var(--pli-age)" stop-opacity="0"/><stop offset="1" stop-color="var(--pli-age)" stop-opacity=".14"/></radialGradient>' +
      /* grain du papier (gris neutre), limité à la forme de la page */
      '<filter id="pli-grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.25" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .28  0 0 0 0 .28  0 0 0 0 .28  .17 0 0 0 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>' +
      /* lueur des yeux et des pistes : seulement en mode numérique */
      '<filter id="pli-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>',
    '<ellipse class="pli-shadow" cx="40" cy="115.6" rx="23" ry="2.8"/>',
    '<g class="pli-figure">',
    /* deux jambes en bandes de papier (pli au genou), deux chaussons */
    '  <g class="pli-legs"><g class="pli-leg pli-leg-a"><path class="pli-strip-o" d="M33 87.5 L32.6 97.5 L32 107"/><path class="pli-strip-i" d="M33 87.5 L32.6 97.5 L32 107"/><path class="pli-crease-j" d="M30.2 97.6 L35 97.4"/><path class="pli-foot" d="' + FOOT_A + '"/><path class="pli-sole" d="M30.4 108.2 L31.6 113.4"/></g>' +
      '<g class="pli-leg pli-leg-b"><path class="pli-strip-o" d="M47 87.5 L47.4 97.5 L48 107"/><path class="pli-strip-i" d="M47 87.5 L47.4 97.5 L48 107"/><path class="pli-crease-j" d="M45 97.4 L49.8 97.6"/><path class="pli-foot" d="' + FOOT_B + '"/><path class="pli-sole" d="M49.6 108.2 L48.4 113.4"/></g></g>',
    '  <g class="pli-body">',
    /* le corps : une page dont le coin est corné (c'est le « pli ») */
    '    <path class="pli-page" d="' + PAGE + '"/>',
    '    <path class="pli-age" d="' + PAGE + '"/><path class="pli-grain" d="' + PAGE + '"/>',
    /* mode numérique : l'écran sombre et ses circuits fins (cachés sur le papier) */
    '    <path class="pli-screen-in" d="M20.5 26.5 H48.6 L59.6 37.5 V84.2 H20.5 Z"/>',
    '    <g class="pli-circuits"><path d="M22.5 81 H30 L33 78 H38 M57.5 72 H52.5 L49.5 69 V62 M22.5 58 H26.5 L28.5 56 V54.5 M57.5 82 V77 L54.5 74 M41 29 V32.5 L44 35.5 H47.5 M22.5 66 H25 L27 68 H31"/>' +
      '<circle cx="38" cy="78" r=".75"/><circle cx="49.5" cy="62" r=".75"/><circle cx="28.5" cy="54.5" r=".75"/><circle cx="54.5" cy="74" r=".75"/><circle cx="47.5" cy="35.5" r=".75"/><circle cx="31" cy="68" r=".75"/></g>',
    /* un pli central discret : cette feuille a déjà été pliée, autrefois */
    '    <path class="pli-crease-h" d="M17 61.5 H63"/><path class="pli-crease-hl" d="M17 62.6 H63"/>',
    /* trait d'encre plus appuyé du côté de l'ombre (droite et bas) */
    '    <path class="pli-edge" d="M64 36 C64.4 50 63.6 72 64.2 88.2 C48 88.9 30 87.6 16.2 88.4"/>',
    '    <path class="pli-dogear-sh" d="M50.6 35.6 L64 36 L52.5 39.5 Z"/>',
    '    <path class="pli-dogear" d="M50 22 C50.4 27 50.2 31 50.6 35.6 C55 35.8 59 36 64 36 Z"/>',
    '    <path class="pli-seam" d="M50.6 23.2 L62.8 35.4"/>',
    '    <path class="pli-shine" d="M20 27.5 H44"/>',
    '    <g class="pli-fibers"><path d="M21 58 q5 -2 9 1"/><path d="M50 62 q4 2 8 0"/><path d="M38 31 q4 -2 7 1"/></g>',
    /* trois lignes d'écriture au crayon : le « passé » de Pli */
    '    <g class="pli-lines"><path d="M23 68 q2 -1.2 4 0 t4 0 t4 0 t4 0 t4 0 t4 0 t4 0"/><path d="M23 74 q2 -1.2 4 0 t4 0 t4 0 t4 0 t4 0 t4 0"/><path d="M23 80 q2 -1.2 4 0 t4 0 t4 0 t4 0"/></g>',
    '    <path class="pli-crinkle" d="M64 40 L61.4 44 L64 48 L61.4 52 L64 56 L61.4 60 L64 64"/>',
    '    <g class="pli-face">',
    '    <g class="pli-gaze">',
    EYES,
    '    </g>',
    /* signal : une tache d'encre près du chapeau ; joie : trois petits traits (aucune forme d'étoile) */
    '    <g class="pli-glyph pli-glyph-notice"><circle cx="60" cy="12" r="2.4"/><circle class="pli-glyph-ring" cx="60" cy="12" r="4.2"/></g>',
    '    <g class="pli-glyph pli-glyph-happy"><path d="M57 12 l4.5 -4"/><path d="M60 19 l5.5 -.8"/><path d="M53.5 7.5 l1.2 -5"/></g>',
    '    </g>',
    '  </g>',
    /* chapeau en papier plié, comme dans une page de journal (dessiné avant les bras : une main qui le tient passe devant) */
    '  ' + HAT,
    /* bras droit : bande de papier pliée au coude, main en moufle (sans doigts) */
    '  <g class="pli-arm pli-arm-r"><path class="pli-strip-o" d="M63.6 48 L69.4 60 L71.4 69"/><path class="pli-strip-i" d="M63.6 48 L69.4 60 L71.4 69"/><path class="pli-crease-j" d="M71.6 58.9 L67.1 61"/><g transform="translate(71.4 69) rotate(-12.7)">' + MITT + '</g></g>',
    /* bras gauche : c'est lui qui joue avec le chapeau */
    '  <g class="pli-arm pli-arm-l"><path class="pli-strip-o" d="M16.4 48 L10.6 60 L8.6 69"/><path class="pli-strip-i" d="M16.4 48 L10.6 60 L8.6 69"/><path class="pli-crease-j" d="M8.4 58.9 L12.9 61"/><g transform="translate(8.6 69) rotate(12.7)">' + MITT + '</g></g>',
    '</g>',
    '</svg>'
  ].join('');


  // Le coin que Pli « corne » sur le champ concerné (haut-fin du champ).
  var MARK_SVG = '<svg viewBox="0 0 20 20" focusable="false"><polygon class="pli-mark-hole" points="0,0 20,0 20,20"/><polygon class="pli-mark-flap" points="0,0 20,20 1.5,18.5"/></svg>';

  /* ------------------------------------------------------------------ */
  /* Cailloux de lumière : Pli se défait en centaines de petits cailloux  */
  /* lumineux (formes irrégulières, minérales) suivis d'une fine          */
  /* poussière ; ils volent en un flux courbe jusqu'à la place de         */
  /* l'écran et le construisent. Tout est calculé une fois, avec une      */
  /* graine fixe : chaque transformation rejoue le même voyage, et la     */
  /* fermeture le rejoue exactement à l'envers.                           */
  /* Coordonnées normalisées (0..1) dans la page, le chapeau, les yeux.   */
  /* ------------------------------------------------------------------ */
  function halton(i, b) { var f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
  function buildMorph() {
    var seed = 20261203;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    // un caillou : 5 à 8 sommets, rayons inégaux (jamais un rond, jamais un carré)
    function shape() {
      var n = 5 + Math.floor(rnd() * 4), a0 = rnd() * 6.2832, pts = [];
      for (var i = 0; i < n; i++) { var a = a0 + i / n * 6.2832 + (rnd() - 0.5) * 0.7, r = 0.58 + rnd() * 0.42; pts.push([Math.cos(a) * r, Math.sin(a) * r * (0.75 + rnd() * 0.25)]); }
      return pts;
    }
    function pebble(kind, k, src, size) {
      return { kind: kind, k: k, s: src, size: size, shape: shape(), rot: rnd() * 6.2832, spin: (rnd() - 0.5) * 5, j: rnd(), arc: rnd() - 0.5,
        lum: 0.72 + rnd() * 0.28, blue: rnd() < 0.25, burst: 5 + rnd() * 10, j2: rnd(), wob: rnd() - 0.5 };
    }
    var peb = [], i, k, u, v, edge = 0, inner = 0;
    // la page : semée sans trous (suite de Halton), hors du coin corné.
    // Les gros cailloux dessinent le contour de l'écran, les petits remplissent la surface.
    for (i = 1, k = 0; k < 230; i++) {
      u = halton(i, 2); v = halton(i, 3);
      if (u > 0.71 + 0.29 * v / 0.21) continue;
      var p = pebble('page', k, [u, v], 1.4 + Math.pow(rnd(), 1.5) * 2.8);
      if (p.size > 2.45) { p.edge = halton(++edge, 2); }
      else { inner++; p.d = [0.08 + halton(inner, 3) * 0.84, 0.1 + halton(inner, 5) * 0.82]; if (p.d[0] > 0.71 + 0.29 * p.d[1] / 0.21) p.d[0] -= 0.25; }
      peb.push(p); k++;
    }
    // le chapeau de papier plié : un triangle
    for (i = 1, k = 0; k < 40; i++) {
      u = halton(i, 2); v = halton(i, 3);
      if (Math.abs(u - 0.5) > v * 0.48 || v > 0.9) continue;
      var q = pebble('hat', k, [u, 0.05 + v * 0.85], 1.3 + rnd() * 1.8); q.d = q.s; peb.push(q); k++;
    }
    // les yeux : deux petits ovales
    for (k = 0; k < 30; k++) {
      var a = halton(k + 1, 2) * 6.2832, rr = Math.sqrt(halton(k + 1, 3)), e = [(k % 2 ? 0.7 : 0.3) + Math.cos(a) * rr * 0.11, 0.5 + Math.sin(a) * rr * 0.3];
      var w = pebble('eyes', k, e, 1.2 + rnd() * 1.4); w.d = e; peb.push(w);
    }
    // les membres : jambes, pieds, bras et mains se défont aussi, dans le même flux (coordonnées du dessin, viewBox 80 × 132)
    var LIMB = [
      { seg: [33, 87.5, 32, 107], n: 14 }, { seg: [47, 87.5, 48, 107], n: 14 },
      { ell: [30.5, 110.8, 8, 3], n: 10 }, { ell: [49.5, 110.8, 8, 3], n: 10 },
      { seg: [63.6, 48, 71.4, 69], n: 12 }, { seg: [16.4, 48, 8.6, 69], n: 12 },
      { ell: [72.6, 74.3, 4.7, 5.2], n: 6 }, { ell: [7.4, 74.3, 4.7, 5.2], n: 6 }
    ];
    var limbPts = [];
    LIMB.forEach(function (L) {
      for (var k = 0; k < L.n; k++) {
        var t = (k + 0.5) / L.n, q;
        if (L.seg) q = [L.seg[0] + (L.seg[2] - L.seg[0]) * t, L.seg[1] + (L.seg[3] - L.seg[1]) * t];
        else { var a = halton(k + 1, 2) * 6.2832, rr = Math.sqrt(halton(k + 1, 3)); q = [L.ell[0] + Math.cos(a) * rr * L.ell[2], L.ell[1] + Math.sin(a) * rr * L.ell[3]]; }
        limbPts.push(q);
      }
    });
    limbPts.forEach(function (q, k) {
      var w = pebble('limb', k, null, 1.2 + rnd() * 1.8);
      w.vb = q; w.d = [0.1 + halton(k + 1, 2) * 0.8, 0.1 + halton(k + 1, 3) * 0.8];
      peb.push(w);
    });
    // la poussière fine : elle suit un caillou de la page, un peu en retard, et s'éteint en arrivant
    var dust = [];
    for (k = 0; k < 220; k++) dust.push({ k: k, lead: Math.floor(rnd() * 140), lag: 0.04 + rnd() * 0.16, off: [(rnd() - 0.5) * 9, (rnd() - 0.5) * 9], size: 0.7 + rnd() * 0.9, j: rnd() });
    // les racines électroniques (storyboard, image 6) : 12 pistes à angle droit qui partent des bords de la plaque
    // (gauche, droite, bas, haut hors du coin corné) et s'enfoncent vers l'intérieur, terminées par un point
    var circ = [], sides = ['l', 'r', 'b', 'l', 'r', 'b', 't', 'l', 'r', 'b', 't', 'b'];
    sides.forEach(function (sd) {
      var a = 0.12 + rnd() * 0.76, d1 = 0.14 + rnd() * 0.16, d2 = 0.1 + rnd() * 0.14, side = rnd() < 0.5 ? -1 : 1, pts;
      if (sd === 'l' || sd === 'r') {
        var x0 = sd === 'l' ? 0 : 1, s = sd === 'l' ? 1 : -1, xa = x0 + s * d1, ya = Math.max(0.08, Math.min(0.92, a + side * d2));
        pts = [[x0, a], [xa, a], [xa, ya], [xa + s * 0.07, ya]];
      } else {
        var y0 = sd === 't' ? 0 : 1, t = sd === 't' ? 1 : -1, xb = sd === 't' ? 0.08 + rnd() * 0.55 : a, yb = y0 + t * d1, xc = Math.max(0.06, Math.min(0.94, xb + side * d2));
        pts = [[xb, y0], [xb, yb], [xc, yb], [xc, yb + t * 0.07]];
      }
      circ.push(pts);
    });
    // la nuée dense du storyboard : ~4 700 cailloux sur ordinateur (~1 500 sur mobile), chacun issu d'un point de la feuille.
    // Les cailloux au bord de la feuille partent les premiers ; un sur cinq dessine le contour de l'écran à l'arrivée.
    // Rayon de 2,6 à 5 px (storyboard) ; le couplage départ → arrivée est fait dans shatter(), par tri.
    var grains = [];
    for (k = 0; k < 4700; k++) {
      var gu = halton(k + 11, 2), gv = halton(k + 11, 3);
      var contour = k % 5 === 0;
      grains.push({ k: k, s: [gu, gv], sd: Math.min(1, 2 * Math.min(gu, 1 - gu, gv, 1 - gv)), edge: contour ? halton(k + 1, 5) : null,
        d: contour ? null : [0.05 + halton(k + 1, 7) * 0.9, 0.08 + halton(k + 1, 11) * 0.84],
        size: 2.6 + Math.pow(rnd(), 1.2) * 2.4, shape: shape(), rot: rnd() * 6.2832, spin: (rnd() - 0.5) * 4,
        j: rnd(), j2: rnd(), arc: rnd() - 0.5, wob: rnd() - 0.5, halo: k % 4 === 0, trail: k % 8 === 0 });
    }
    // Les mêmes racines pour la CSS de l'écran allumé (elles restent à 30 % pendant une vidéo) : un SVG étiré sur la plaque.
    var veins = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">' + circ.map(function (c) {
      var e = c[c.length - 1];
      return '<polyline points="' + c.map(function (q) { return (q[0] * 100).toFixed(1) + ',' + (q[1] * 100).toFixed(1); }).join(' ') +
        '" fill="none" stroke="#3BE38A" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linecap="round"/>' +
        '<circle cx="' + (e[0] * 100).toFixed(1) + '" cy="' + (e[1] * 100).toFixed(1) + '" r="1" fill="#3BE38A"/>';
    }).join('') + '</svg>';
    return { peb: peb, dust: dust, circ: circ, grains: grains, veins: 'url("data:image/svg+xml,' + encodeURIComponent(veins).replace(/'/g, '%27') + '")' };
  }
  var MORPH = buildMorph();
  var MORPH_MAX = { page: 230, hat: 40, eyes: 30, limb: 100, dust: 220, grain: 2600 }, MORPH_SMALL = { page: 140, hat: 26, eyes: 20, limb: 60, dust: 120, grain: 900 };   // moins de particules sur petit écran (la nuée en garde 4 700 en réserve)
  // Couleurs du storyboard : papier → or #E8B54A en 18 % du vol (fait dans shatter), puis or → cyan #35E3E0 jusqu'à 85 % du vol.
  // Le bleu électrique n'est plus utilisé.
  var RAMP = [[0, [232, 181, 74]], [0.18, [232, 181, 74]], [0.85, [53, 227, 224]], [1, [53, 227, 224]]];
  var PAPER_TO = 0.18;
  var RAMP_BLUE = [0.86, [96, 168, 255]];
  var GREEN = [59, 227, 138];   // pistes de la plaque (#3BE38A)
  // Bord de feuille coupé à la main : un polygone fixe (au plus 1,2 px d'écart), coin supérieur corné de 26 px
  var DECKLE = (function () {
    var seed = 7, j = function () { seed = (seed * 16807) % 2147483647; return ((seed - 1) / 2147483646 * 1.2).toFixed(2); }, pts = [], i;
    for (i = 0; i <= 8; i++) pts.push((i * 10) + '% ' + j() + 'px');
    pts.push('calc(100% - 26px) 0px', '100% 26px');
    for (i = 1; i <= 8; i++) pts.push('calc(100% - ' + j() + 'px) ' + (i * 12.5) + '%');
    for (i = 9; i >= 0; i--) pts.push((i * 10) + '% calc(100% - ' + j() + 'px)');
    for (i = 7; i >= 1; i--) pts.push(j() + 'px ' + (i * 12.5) + '%');
    return 'polygon(' + pts.join(',') + ')';
  })();
  // Dessins au crayon pour l'interface papier (masques : la couleur vient de l'encre du thème)
  function svgUrl(body, vb) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" preserveAspectRatio="none">' + body + '</svg>').replace(/'/g, '%27') + '")'; }
  var RING = svgUrl('<path d="M7 7 C30 3 70 4 94 6 C98 13 98 28 93 34 C68 38 30 37 7 35 C2 27 2 14 9 5" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" vector-effect="non-scaling-stroke"/>', '0 0 100 40');
  var ARROW = svgUrl('<path d="M1.5 8.6 C6 8 11 8.3 16.5 7.9 M11.8 3.6 C13.6 5.4 15.3 6.7 17 7.9 C15.2 9.3 13.6 10.7 12 12.6" fill="none" stroke="#000" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>', '0 0 18 16');

  var CSS = [
    /* rayon de l'écran qui s'étend : propriété animable */
    '@property --pli-r{syntax:"<percentage>";inherits:true;initial-value:-15%}',
    '.pli-root{--pli-back:#FBFAF7;--pli-back-hi:#FFFFFD;--pli-back-lo:#E6E4DE;--pli-hole:#FFFFFF;--pli-hole-line:#C9C7C0;--pli-line:#262626;--pli-eye:#1C1C1C;--pli-ink:#1D1D1B;',
    '--pli-bubble:#FCFBF8;--pli-muted:#55534E;--pli-accent:#262626;--pli-on-accent:#fff;--pli-glyph:var(--pli-line);--pli-wave:rgba(0,0,0,.42);--pli-rule:rgba(0,0,0,.045);',
    '--pli-btn-bg:transparent;--pli-hover:rgba(0,0,0,.05);--pli-sep:rgba(0,0,0,.13);--pli-why-line:#CFCDC6;--pli-fiber:#A9A7A0;--pli-hat:#F5F4F0;--pli-hat-print:#A9A7A0;--pli-age:#8E8C85;--pli-ink-line:#9A9891;--pli-margin:rgba(0,0,0,.1);--pli-age-soft:rgba(0,0,0,.06);--pli-gx:0px;--pli-gy:0px;',
    '--pli-hand:"Segoe Print","Bradley Hand","Noteworthy","Comic Neue",cursive;--pli-serif:Georgia,"Iowan Old Style","Times New Roman",serif;',
    '--pli-h:112px;--pli-w:68px;--pli-x:0px;--pli-bx:0px;--pli-tx:34px;--pli-screen:#0F1519;--pli-screen-hi:#1D2C30;--pli-screen-ink:#E6F1EE;--pli-glow:#6FF3E8;--pli-glow-soft:rgba(111,243,232,.22);--pli-walk:0ms;--pli-steps:1;--pli-lift:0px;',
    /* la racine couvre le bas de l'écran ; seuls Pli et sa bulle reçoivent les clics */
    'position:fixed;z-index:2147483000;left:0;right:0;bottom:0;height:0;',
    'font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Arabic",sans-serif;color:var(--pli-ink);pointer-events:none}',
    '.pli-root:lang(ar){--pli-hand:"Sakkal Majalla","Arabic Typesetting","Noto Naskh Arabic","Segoe UI",sans-serif;--pli-serif:"Sakkal Majalla","Simplified Arabic","Noto Naskh Arabic","Times New Roman",serif}',
    /* le porteur se déplace le long du bas de l'écran ; la bulle voyage avec lui */
    '.pli-carrier{position:absolute;left:0;bottom:0;width:var(--pli-w);transform:translateX(var(--pli-x));transition:transform var(--pli-walk) linear;pointer-events:none}',
    '.pli-launcher{all:unset;pointer-events:auto;box-sizing:border-box;cursor:pointer;touch-action:none;position:absolute;left:0;bottom:0;display:block;width:var(--pli-w);height:var(--pli-h);transform:translateY(var(--pli-lift))}',
    '.pli-launcher:focus-visible{outline:2.5px dashed var(--pli-accent);outline-offset:2px;border-radius:12px}',
    '.pli-svg{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible;transition:transform .2s ease}',
    '.pli-root[data-face="left"] .pli-svg{transform:scaleX(-1)}',
    '.pli-shadow{fill:rgba(0,0,0,.13)}',
    '.pli-page{fill:url(#pli-grad);stroke:var(--pli-line);stroke-width:1.5;stroke-linejoin:round;filter:drop-shadow(1px 2px 1.5px rgba(0,0,0,.12))}',
    '.pli-edge{fill:none;stroke:var(--pli-line);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}',
    '.pli-dogear{fill:var(--pli-back-lo);stroke:var(--pli-line);stroke-width:1.4;stroke-linejoin:round}.pli-dogear-sh{fill:rgba(0,0,0,.07)}',
    '.pli-age{fill:url(#pli-age);pointer-events:none}.pli-grain{fill:#fff;filter:url(#pli-grain);pointer-events:none}',
    '.pli-crease-h{fill:none;stroke:var(--pli-back-lo);stroke-width:1}.pli-crease-hl{fill:none;stroke:#fff;stroke-width:.8;opacity:.6}',
    /* écriture à l'encre sépia : le « passé » de Pli */
    '.pli-lines path{fill:none;stroke:var(--pli-ink-line);stroke-width:.9;stroke-linecap:round;stroke-linejoin:round}',
    '.pli-crinkle{display:none;fill:none;stroke:var(--pli-line);stroke-width:1.1;stroke-linejoin:round}',
    '.pli-root[data-state="concern"] .pli-crinkle{display:inline}',
    '.pli-launcher:hover .pli-page{filter:drop-shadow(2px 3px 2.5px rgba(0,0,0,.22))}',
    '.pli-eyes ellipse{fill:var(--pli-eye)}.pli-catch{fill:#fff}',
    '.pli-eyes path{fill:none;stroke:var(--pli-eye);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}',
    '.pli-glyph-happy path{fill:none;stroke:var(--pli-glyph);stroke-width:1.6;stroke-linecap:round}',
    '.pli-shine{fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;opacity:.7}',
    '.pli-brow{stroke:var(--pli-line)!important;stroke-width:1.7!important}',
    '.pli-glyph-notice circle{fill:var(--pli-glyph)}.pli-glyph-notice .pli-glyph-ring{fill:none;stroke:var(--pli-glyph);stroke-width:.8;opacity:.35}',
    '.pli-eyes,.pli-glyph{display:none}',
    '.pli-eyes-open{display:inline;transform-origin:40px 47px;transition:transform .25s}',
    /* regard : la direction est calculée en JS (vers la bulle ou vers le champ concerné) */
    '.pli-gaze{transform:translate(var(--pli-gx),var(--pli-gy));transform-origin:40px 47px;transition:transform .3s ease}',
    /* discrétion visible : pendant la frappe, Pli baisse les yeux (il vous laisse écrire) */
    '.pli-root[data-typing="1"]:is([data-state="idle"],[data-state="notice"]) .pli-gaze{transform:translate(0,4px) scale(1,.5)}',
    /* membres et chapeau : chaque état est une posture ; transitions courtes, jamais en boucle */
    '.pli-strip-o{fill:none;stroke:var(--pli-line);stroke-width:7.2;stroke-linecap:round;stroke-linejoin:round}',
    '.pli-strip-i{fill:none;stroke:var(--pli-back-hi);stroke-width:4.6;stroke-linecap:round;stroke-linejoin:round}',
    '.pli-leg .pli-strip-o{stroke-width:8}.pli-leg .pli-strip-i{stroke-width:5.4}',
    '.pli-foot{fill:var(--pli-back-hi);stroke:var(--pli-line);stroke-width:1.4;stroke-linejoin:round}.pli-palm{fill:var(--pli-back-hi)}',
    '.pli-palm-o{fill:none;stroke:var(--pli-line);stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}',
    '.pli-wrist,.pli-crease-j,.pli-sole{fill:none;stroke:var(--pli-line);stroke-width:.85;stroke-linecap:round;opacity:.75}.pli-sole,.pli-wrist{opacity:.45}',
    '.pli-hat-peak,.pli-hat-band{fill:var(--pli-hat);stroke:var(--pli-line);stroke-width:1.3;stroke-linejoin:round}',
    '.pli-hat-print{fill:none;stroke:var(--pli-hat-print);stroke-width:1;stroke-linecap:round}',
    '.pli-hat-seam{fill:none;stroke:var(--pli-hole-line);stroke-width:.8}',
    '.pli-hat-fold{fill:none;stroke:var(--pli-line);stroke-width:1;stroke-linejoin:round;opacity:.8}',
    '.pli-arm,.pli-hat,.pli-figure,.pli-leg{transition:transform .35s ease}',
    '.pli-arm-l{transform-origin:16.4px 48px}.pli-arm-r{transform-origin:63.6px 48px}.pli-hat{transform-origin:31px 21px}.pli-figure{transform-origin:40px 114px}',
    '.pli-leg-a{transform-origin:33px 87.5px}.pli-leg-b{transform-origin:47px 87.5px}.pli-body{transform-origin:40px 88px}',
    /* signal : il soulève un peu son chapeau (« j'ai remarqué quelque chose ») */
    '.pli-root[data-state="notice"] .pli-arm-l{transform:rotate(167deg)}.pli-root[data-state="notice"] .pli-hat{transform:translate(0,-2.5px) rotate(-4deg)}',
    /* parole : la main ouverte présente la bulle */
    '.pli-root[data-state="talk"] .pli-arm-r{transform:rotate(-58deg)}',
    /* content : coup de chapeau et petit saut */
    '.pli-root[data-state="happy"] .pli-arm-l{transform:rotate(167deg)}.pli-root[data-state="happy"] .pli-arm-r{transform:rotate(-22deg)}.pli-root[data-state="happy"] .pli-hat{transform:translate(-1px,-4px) rotate(-8deg)}',
    /* inquiet : il retient son chapeau à deux mains */
    '.pli-root[data-state="concern"] .pli-arm-l{transform:rotate(167deg)}.pli-root[data-state="concern"] .pli-arm-r{transform:rotate(-191deg)}.pli-root[data-state="concern"] .pli-hat{transform:translate(-1px,2.5px) rotate(-4deg)}',
    /* chut : adossé au bord de l'écran, mains sur le ventre, chapeau sur les yeux, jambes croisées */
    '.pli-root[data-state="sleep"] .pli-figure{transform:rotate(6deg)}.pli-root[data-state="sleep"][data-home="left"] .pli-figure{transform:rotate(-6deg)}',
    '.pli-root[data-state="sleep"] .pli-hat{transform:translate(1.5px,19px) rotate(6deg)}',
    '.pli-root[data-state="sleep"] .pli-arm-l{transform:rotate(-62deg)}.pli-root[data-state="sleep"] .pli-arm-r{transform:rotate(63deg)}',
    '.pli-root[data-state="sleep"] .pli-leg-a{transform:rotate(-24deg)}.pli-root[data-state="sleep"] .pli-leg-b{transform:rotate(22deg)}',
    /* en chemin vers le bord, il marche normalement ; il ne s'adosse qu'une fois arrivé */
    '.pli-root[data-state="sleep"][data-walk] .pli-figure,.pli-root[data-state="sleep"][data-walk] .pli-hat{transform:none}',
    /* accueil : il soulève son chapeau pour saluer (sur Pli debout comme sur la page) */
    '.pli-root[data-state="welcome"] .pli-arm-l{transform:rotate(167deg)}.pli-root[data-state="welcome"] .pli-hat{transform:translate(-1px,-4px) rotate(-8deg)}',
    /* réflexion : les yeux montent, le chapeau penche un peu, la main touche le chapeau */
    '.pli-root[data-state="think"] .pli-gaze{transform:translate(2.5px,-3.5px)}.pli-root[data-state="think"] .pli-hat{transform:rotate(7deg)}',
    '.pli-root[data-state="think"] .pli-arm-r{transform:rotate(-175deg)}',
    /* prêt : il se ramasse, juste avant de se transformer */
    '.pli-root[data-state="ready"] .pli-figure{transform:scale(1.03,.94)}.pli-root[data-state="ready"] .pli-hat{transform:translateY(-3px)}',
    /* affichage : le chapeau reste droit ; la main ouverte présente le panneau vidéo (Pli se tourne vers lui) */
    '.pli-root[data-state="display"] .pli-hat{transform:none}.pli-root[data-state="display"] .pli-arm-r{transform:rotate(-110deg)}',
    /* survol : le coin corné se soulève, Pli se hisse un peu */
    '.pli-dogear{transform-origin:57px 29px;transition:transform .2s ease}.pli-launcher:hover .pli-dogear{transform:translate(-1px,1px) scale(1.12)}',
    '.pli-root:not([data-state="sleep"]) .pli-launcher:hover .pli-body{transform:translateY(-2px);transition:transform .2s ease}',
    /* respiration : un seul souffle de temps en temps (pas de boucle), arrêtée avec « Animations : désactivées » */
    '.pli-root.pli-motion:not([data-state="sleep"]) .pli-launcher.pli-breathe .pli-body{animation:pli-breathe .9s ease-in-out}',
    '.pli-root.pli-motion .pli-launcher.pli-breathe .pli-dogear{animation:pli-dogear .9s ease-in-out}',
    '@keyframes pli-breathe{50%{transform:scale(1.025,1.04)}}',
    '@keyframes pli-dogear{40%{transform:translate(-1.5px,1.5px) scale(1.18)}}',
    '.pli-root:not(.pli-motion) .pli-arm,.pli-root:not(.pli-motion) .pli-hat,.pli-root:not(.pli-motion) .pli-figure,.pli-root:not(.pli-motion) .pli-leg,.pli-root:not(.pli-motion) .pli-carrier,.pli-root:not(.pli-motion) .pli-svg{transition:none}',
    '.pli-fibers path{fill:none;stroke:var(--pli-fiber);stroke-width:1.1;stroke-linecap:round;opacity:.55}',
    '.pli-root[data-state="notice"] .pli-glyph-notice,.pli-root:not([data-pending="0"]):not([data-state="sleep"]) .pli-glyph-notice{display:inline}',
    '.pli-root[data-state="concern"] .pli-eyes-open,.pli-root[data-state="happy"] .pli-eyes-open,.pli-root[data-state="sleep"] .pli-eyes-open{display:none}',
    '.pli-root[data-state="sleep"] .pli-eyes-closed{display:inline}',
    '.pli-root[data-state="concern"] .pli-eyes-concern{display:inline}',
    '.pli-root[data-state="happy"] .pli-eyes-happy,.pli-root[data-state="happy"] .pli-glyph-happy{display:inline}',
    /* marche : pas alternés, bras qui balancent ; le nombre de pas est calculé (jamais en boucle infinie) */
    '.pli-root[data-walk] .pli-leg-a{animation:pli-step .3s ease-in-out var(--pli-steps)}.pli-root[data-walk] .pli-leg-b{animation:pli-step .3s ease-in-out var(--pli-steps) reverse}',
    '.pli-root[data-walk] .pli-arm-l{animation:pli-swing .3s ease-in-out var(--pli-steps) reverse}.pli-root[data-walk] .pli-arm-r{animation:pli-swing .3s ease-in-out var(--pli-steps)}',
    '.pli-root[data-walk] .pli-body,.pli-root[data-walk] .pli-hat{animation:pli-bob .15s ease-in-out calc(var(--pli-steps) * 2)}',
    '@keyframes pli-step{0%,100%{transform:rotate(-16deg)}50%{transform:rotate(16deg)}}',
    '@keyframes pli-swing{0%,100%{transform:rotate(12deg)}50%{transform:rotate(-12deg)}}',
    '@keyframes pli-bob{50%{transform:translateY(-2px)}}',
    /* animations ponctuelles : courtes, jamais en boucle infinie */
    '.pli-root.pli-motion .pli-launcher.pli-blink .pli-eyes-open{animation:pli-blink .18s ease-in-out}',
    '@keyframes pli-blink{50%{transform:scaleY(.1)}}',
    /* Vague des yeux : l'œil gauche saute, puis le droit (0,12 s après) ; 0,55 s en tout, jamais en boucle (voir scheduleWave) */
    '.pli-eye{transform-box:fill-box;transform-origin:50% 100%}',
    '.pli-root.pli-motion[data-state="idle"]:not([data-walk]):not([data-digital]) .pli-launcher.pli-wave .pli-eye{animation:pli-eyewave .43s ease-in-out}',
    '.pli-root.pli-motion[data-state="idle"]:not([data-walk]):not([data-digital]) .pli-launcher.pli-wave .pli-eye-r{animation-delay:.12s}',
    '@keyframes pli-eyewave{0%,100%{transform:none}35%{transform:translateY(-3.2px) scale(.94,1.06)}65%{transform:translateY(.4px) scale(1.06,.94)}}',
    '.pli-root.pli-motion[data-state="happy"] .pli-figure{animation:pli-joy .5s ease-out 1}',
    '@keyframes pli-joy{40%{transform:translateY(-9px)}}',
    /* veille : deux yeux ronds au bord bas, dans son coin (data-nap posé par le JS, une fois Pli arrivé au bord).
       in = entrée (le pli se rabat, les yeux sortent à 0,6 s puis sautent une fois) ; rest = repos ; hop = petit saut de présence ; out = réveil.
       Aucune boucle : chaque animation joue une fois et dure moins d'une seconde. */
    '.pli-sleep-eyes{display:none}',
    '.pli-root[data-nap] .pli-carrier{transform:none;transition:none;left:auto;right:0;width:52px}.pli-root[data-nap][data-home="left"] .pli-carrier{left:0;right:auto}',
    '.pli-root[data-nap] .pli-launcher{width:52px;height:44px;zoom:1;transform:none}',
    '.pli-root[data-nap] .pli-svg{inset:auto 0 0 auto;width:68px;height:112px;pointer-events:none;opacity:0;transform:scale(1,.06);transform-origin:50% 100%;transition:opacity .3s ease .2s,transform .45s ease-in}',
    '.pli-root[data-nap][data-home="left"] .pli-svg{inset:auto auto 0 0}.pli-root[data-nap][data-face="left"] .pli-svg{transform:scale(-1,.06)}',
    '.pli-root[data-nap] .pli-sleep-eyes{display:flex;gap:6px;position:absolute;left:50%;bottom:0;width:42px;height:18px;margin-left:-21px;pointer-events:none;transform:translateY(calc(-1 * var(--pli-nap-lift, 6px)));transition:transform .15s ease-out}',
    '.pli-sleep-eye{position:relative;box-sizing:border-box;width:18px;height:18px;flex:none;border-radius:50%;background:var(--pli-back);border:1.5px solid var(--pli-line);transform-origin:50% 100%;box-shadow:0 1px 2px rgba(0,0,0,.12)}',
    '.pli-sleep-eye i{position:absolute;left:calc(50% - 3.5px);top:calc(50% - 5.5px);width:7px;height:7px;border-radius:50%;background:var(--pli-eye);translate:0 0;transition:translate .15s ease-out}',
    '.pli-root.pli-motion[data-nap="in"] .pli-sleep-eyes{animation:pli-nap-in .25s ease-out .6s 1 backwards}',
    '.pli-root.pli-motion[data-nap="in"] .pli-sleep-eye{animation:pli-hop .9s ease-out .85s 1}',
    '.pli-root.pli-motion[data-nap="hop"] .pli-sleep-eye,.pli-root.pli-motion[data-nap="out"] .pli-sleep-eye{animation:pli-hop-small .5s ease-out 1}',
    '.pli-root.pli-motion[data-nap="in"] .pli-sleep-eye+.pli-sleep-eye{animation-delay:.93s}.pli-root.pli-motion[data-nap="hop"] .pli-sleep-eye+.pli-sleep-eye{animation-delay:150ms}',
    '.pli-root.pli-motion[data-nap="out"] .pli-sleep-eyes{animation:pli-nap-down .2s ease-in .5s 1 forwards}',
    /* survol et focus clavier : « je suis là si vous voulez » (les yeux montent, les pupilles regardent la page) */
    '.pli-root.pli-motion[data-nap]:not([data-nap="out"]) .pli-launcher:is(:hover,:focus-visible) .pli-sleep-eyes{transform:translateY(calc(-1 * var(--pli-nap-lift, 6px) - 6px))}',
    '.pli-root.pli-motion[data-nap] .pli-launcher:is(:hover,:focus-visible) .pli-sleep-eye i{translate:-1px -1.5px}.pli-root.pli-motion[data-nap][data-home="left"] .pli-launcher:is(:hover,:focus-visible) .pli-sleep-eye i{translate:1px -1.5px}',
    '.pli-root.pli-motion[data-nap] .pli-sleep-eyes.pli-blink i{animation:pli-blink .18s ease-in-out 1}',
    '.pli-root:not(.pli-motion) .pli-sleep-eyes,.pli-root:not(.pli-motion) .pli-sleep-eye i{transition:none}',
    '@keyframes pli-hop{0%{transform:none}30%{transform:translateY(-12px)}50%{transform:scale(1.08,.9)}70%{transform:translateY(-5px)}85%{transform:scale(1.04,.95)}100%{transform:none}}',
    '@keyframes pli-hop-small{0%,100%{transform:none}40%{transform:translateY(-6px)}75%{transform:scale(1.04,.95)}}',
    '@keyframes pli-nap-in{from{transform:translateY(100%)}to{transform:translateY(calc(-1 * var(--pli-nap-lift, 6px)))}}',
    '@keyframes pli-nap-down{from{transform:translateY(calc(-1 * var(--pli-nap-lift, 6px)))}to{transform:translateY(105%)}}',
    '.pli-root.pli-motion[data-state="notice"] .pli-body{animation:pli-flip .45s ease-out 1}',
    '@keyframes pli-flip{40%{transform:scale(1.05)}}',
    '.pli-root.pli-motion[data-state="concern"] .pli-body{animation:pli-shake .3s ease-in-out 1}',
    '@keyframes pli-shake{25%{transform:rotate(-2deg)}75%{transform:rotate(2deg)}}',
    /* la page se déplie depuis Pli (et se replie en sens inverse) */
    '.pli-root.pli-motion .pli-bubble{animation:pli-unfold .34s cubic-bezier(.2,.9,.3,1.15)}',
    '@keyframes pli-unfold{from{opacity:0;transform:scale(.22,.3)}}',
    /* geste : pendant qu'on le déplace ou qu'on le soulève, il suit le doigt sans transition */
    '.pli-root[data-drag] .pli-carrier,.pli-root[data-drag] .pli-launcher{transition:none}.pli-root[data-drag] .pli-launcher{cursor:grabbing}',
    /* Pli corne le champ concerné : petit coin replié, aux couleurs du papier */
    '.pli-mark{position:fixed;width:18px;height:18px;pointer-events:none;z-index:2147482999;transform-origin:100% 0}',
    '.pli-mark[hidden]{display:none}',
    '.pli-mark svg{display:block;width:100%;height:100%;overflow:visible}',
    '.pli-mark .pli-mark-flap{fill:var(--pli-back);stroke:var(--pli-line);stroke-width:1.6;stroke-linejoin:round;filter:drop-shadow(-1px 1px 1px rgba(0,0,0,.2))}',
    '.pli-mark .pli-mark-hole{fill:var(--pli-hole-line)}',
    '.pli-mark[data-side="left"]{transform-origin:0 0}.pli-mark[data-side="left"] svg{transform:scaleX(-1)}',
    '.pli-motion-mark{animation:pli-fold .28s ease-out}',
    '@keyframes pli-fold{from{transform:scale(0)}}',
    /* bulle : au-dessus de Pli, gardée dans l'écran ; la pointe vise Pli */
    /* la page dépliée : Pli devient la page sur laquelle s'écrit le message ; ses jambes restent dessous */
    '.pli-bubble{position:absolute;z-index:1;bottom:26px;left:var(--pli-bx);box-sizing:border-box;width:max-content;pointer-events:auto;filter:drop-shadow(0 6px 12px rgba(0,0,0,.16));transform-origin:var(--pli-tx) 100%;transition:opacity .2s ease,left .5s cubic-bezier(.4,0,.2,1)}',
    '.pli-bubble[hidden]{display:none}',
    /* panneau vidéo : un objet séparé que Pli (devenu appareil) présente de la main ; il n'a ni visage, ni chapeau, ni mains */
    '.pli-bubble[data-free] .pli-name{min-width:0;flex:1 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',   /* panneau réduit à la place libre : le titre tient sur une ligne */
    '.pli-bubble[data-free] :is(.pli-sheet-hat,.pli-sheet-face,.pli-hand){display:none}',
    '.pli-bubble[data-free] .pli-sheet{border-color:#3E464D}.pli-bubble[data-free] .pli-fold polygon{fill:#2C3338;stroke:#59626B}',
    '.pli-bubble[data-free="modal"] .pli-x{width:44px;height:44px}',
    '.pli-root[data-walk] .pli-bubble{opacity:0}',   /* la page se déplie quand Pli est arrivé */
    '.pli-sheet{position:relative;box-sizing:border-box;width:min(300px,calc(100vw - 16px));padding:12px 16px 14px 22px;background:linear-gradient(90deg,transparent 12px,var(--pli-margin) 12px,var(--pli-margin) 13px,transparent 13px),repeating-linear-gradient(transparent 0 25px,var(--pli-rule) 25px 26px),radial-gradient(ellipse at 45% 35%,transparent 55%,var(--pli-age-soft) 100%),url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27140%27 height=%27140%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%271.15%27 numOctaves=%272%27 stitchTiles=%27stitch%27/%3E%3CfeColorMatrix values=%270 0 0 0 .3 0 0 0 0 .3 0 0 0 0 .3 .2 0 0 0 0%27/%3E%3C/filter%3E%3Crect width=%27140%27 height=%27140%27 filter=%27url(%23n)%27/%3E%3C/svg%3E"),linear-gradient(165deg,var(--pli-back-hi),var(--pli-bubble) 45%);border:1.6px solid var(--pli-line);border-radius:2px;clip-path:' + DECKLE + '}',
    '.pli-fold{position:absolute;top:-2px;right:-2px;width:26px;height:26px}.pli-fold polygon{fill:var(--pli-back-lo);stroke:var(--pli-line);stroke-width:1.6;stroke-linejoin:round}',
    '.pli-sheet-face{width:46px;height:23px;flex:none;overflow:visible}',
    '.pli-sheet-hat{position:absolute;left:18px;top:-43px;width:74px;height:47px;overflow:visible;pointer-events:none}',
    /* les mains de Pli tiennent sa page : deux moufles de papier, sans doigts */
    '.pli-hand{position:absolute;top:56%;width:13px;height:17px;box-sizing:border-box;border-radius:50% 50% 46% 46%/40% 40% 60% 60%;background:var(--pli-back-hi);border:1.6px solid var(--pli-line)}.pli-hand-l{left:-7px;transform:rotate(14deg)}.pli-hand-r{right:-7px;transform:rotate(-14deg)}',
    /* quand la page est dépliée (ou la tablette sortie), Pli debout ne garde que ses jambes */
    '.pli-launcher :is(.pli-body,.pli-arm,.pli-hat){transition:opacity .2s ease}',
    '.pli-root:has(.pli-bubble:not([hidden])):not([data-walk]):not([data-screen-free]) .pli-launcher :is(.pli-body,.pli-arm,.pli-hat){opacity:0}',
    /* le message s'écrit mot à mot, comme à l'encre (moins d'une seconde ; un clic l'achève) */
    '.pli-writing .pli-w{opacity:0;filter:blur(1.5px);transition:opacity .14s ease,filter .14s ease}.pli-writing .pli-w.pli-on{opacity:1;filter:none}',
    '.pli-sheet :is(.pli-actions,.pli-foot){transition:opacity .25s ease}.pli-writing :is(.pli-actions,.pli-foot){opacity:.35}',
    /* ===== La signature de Pli : la page de papier devient un écran, puis redevient papier =====
       phases (attribut data-phase de la page) : ready → ink → glow → screen, puis unscreen → paperback */
    '.pli-sheet{transition:width .5s cubic-bezier(.4,0,.2,1),height .5s cubic-bezier(.4,0,.2,1),transform .14s ease}',
    '.pli-root:not(.pli-motion) .pli-sheet,.pli-sheet.pli-measuring{transition:none!important}',
    '.pli-sheet>:not(.pli-fx):not(.pli-fold){position:relative;z-index:1}.pli-fold{z-index:2}',
    /* anticipation : la page se ramasse un instant avant de se transformer */
    '.pli-bubble[data-phase="ready"] .pli-sheet{transform:scale(.97,.95)}',
    /* encre : l'écriture s'efface, le coin corné frémit */
    '.pli-paper{transition:opacity .2s ease}',
    '.pli-bubble[data-phase="ink"] .pli-paper{opacity:0}',
    '.pli-bubble:is([data-phase="glow"],[data-phase="screen"],[data-phase="unscreen"],[data-phase="paperback"]) .pli-paper{display:none}',
    '.pli-fold{transform-origin:0 100%}.pli-root.pli-motion .pli-bubble:is([data-phase="ink"],[data-phase="paperback"]) .pli-fold{animation:pli-flutter .32s ease-in-out}',
    '@keyframes pli-flutter{50%{transform:rotate(-14deg) translate(-1px,2px)}}',
    /* l'écran : l'obscurité s'étend depuis le centre ; un liseré de papier reste autour (le passé encadre le futur) */
    '.pli-fx{position:absolute;inset:3px;border-radius:2px;pointer-events:none;z-index:0;overflow:hidden;--pli-r:-15%;transition:--pli-r .55s cubic-bezier(.5,0,.3,1)}',
    '.pli-fx::before,.pli-fx::after{content:"";position:absolute;inset:0;-webkit-mask:radial-gradient(circle at 50% 55%,#000 var(--pli-r),transparent calc(var(--pli-r) + 14%));mask:radial-gradient(circle at 50% 55%,#000 var(--pli-r),transparent calc(var(--pli-r) + 14%))}',
    '.pli-fx::before{background:radial-gradient(ellipse at 50% 35%,var(--pli-screen-hi),var(--pli-screen) 72%)}',
    '.pli-fx::after{background-image:linear-gradient(var(--pli-glow-soft) 1px,transparent 1px),linear-gradient(90deg,var(--pli-glow-soft) 1px,transparent 1px);background-size:6px 6px;opacity:0;transition:opacity .3s ease}',
    '.pli-bubble:is([data-phase="glow"],[data-phase="screen"],[data-phase="unscreen"]) .pli-fx{--pli-r:150%}',
    '.pli-bubble:is([data-phase="glow"],[data-phase="unscreen"]) .pli-fx::after{opacity:1}',   /* les pixels apparaissent (ou se défont) */
    '.pli-bubble[data-phase="screen"] .pli-fx::after{opacity:.1}',
    // panneau numérique : la grille cède la place aux racines vertes de la transformation, qui restent à 30 % pendant une vidéo
    '.pli-bubble[data-free] .pli-fx::after{background-image:' + MORPH.veins + ';background-size:100% 100%}',
    '.pli-bubble[data-free]:is([data-phase="screen"],[data-phase="unscreen"]) .pli-fx::after{opacity:.14}',
    '.pli-bubble[data-free]:is([data-phase="screen"],[data-phase="unscreen"]):has(.pli-screen[data-media]) .pli-fx::after{opacity:.3}',
    /* la ligne lumineuse balaie la page à l'aller, la remonte au retour */
    '.pli-scan{position:absolute;left:0;right:0;top:-30%;height:30%;opacity:0;background:linear-gradient(to bottom,transparent,var(--pli-glow-soft) 70%,var(--pli-glow) 97%,transparent)}',
    '.pli-root.pli-motion .pli-bubble[data-phase="glow"] .pli-scan{animation:pli-scan .55s ease-in-out}',
    '.pli-root.pli-motion .pli-bubble[data-phase="paperback"] .pli-scan{animation:pli-scan .5s ease-in-out reverse}',
    '@keyframes pli-scan{0%{top:-30%;opacity:0}15%{opacity:.85}100%{top:100%;opacity:0}}',
    /* le contenu numérique apparaît une fois l'écran prêt */
    '.pli-screen{display:none;opacity:0;transition:opacity .28s ease}',
    '.pli-bubble:is([data-phase="glow"],[data-phase="screen"],[data-phase="unscreen"]) .pli-screen{display:block}',
    '.pli-bubble[data-phase="screen"] .pli-screen{opacity:1}',
    '.pli-bubble:is([data-phase="glow"],[data-phase="screen"],[data-phase="unscreen"]) :is(.pli-name,.pli-x){color:var(--pli-screen-ink);transition:color .3s ease}',
    '.pli-bubble:is([data-phase="glow"],[data-phase="screen"],[data-phase="unscreen"]) .pli-x:hover{background:rgba(255,255,255,.1)}',
    '.pli-sheet-face .pli-eyes ellipse{transition:fill .3s ease}.pli-bubble:is([data-phase="glow"],[data-phase="screen"],[data-phase="unscreen"]) .pli-sheet-face .pli-eyes ellipse{fill:var(--pli-glow)}',
    '.pli-bubble:is([data-phase="glow"],[data-phase="screen"],[data-phase="unscreen"]) .pli-sheet-face .pli-eyes path{stroke:var(--pli-glow)}',
    '.pli-screen-body{max-height:calc(100vh - 190px);overflow:auto;color:var(--pli-screen-ink)}',
    '.pli-media{aspect-ratio:var(--pli-aspect,16/9);background:#000;border-radius:6px;overflow:hidden}',
    '.pli-media video{display:block;width:100%;height:100%;object-fit:contain}',
    '.pli-screen-body:focus{outline:none}.pli-screen-body:focus-visible{outline:2px solid var(--pli-glow);outline-offset:2px;border-radius:6px}',
    '.pli-img{margin:0}.pli-img img{display:block;width:100%;height:auto;border-radius:6px;background:#0B1013}',
    '.pli-img figcaption{margin-top:8px;font-size:13px;color:var(--pli-screen-ink);opacity:.85}',
    '.pli-steps{list-style:none;margin:2px 0;padding:0;display:grid;gap:12px}',
    '.pli-steps li{display:flex;gap:12px;align-items:flex-start;line-height:1.45}',
    '.pli-steps.pli-reveal li{opacity:0;transform:translateY(5px);transition:opacity .3s ease,transform .3s ease}.pli-steps.pli-reveal li.pli-on{opacity:1;transform:none}',
    '.pli-step-n{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;border:1.5px solid var(--pli-glow);color:var(--pli-glow);font-weight:700;font-size:13px;box-shadow:0 0 8px var(--pli-glow-soft)}',
    '.pli-screen-text{margin:2px 0;line-height:1.5}',
    /* particules : encre à l'aller, pixels au retour ; une douzaine, une fois, jamais en boucle */
    '.pli-particles{position:absolute;inset:0;pointer-events:none;overflow:visible;z-index:3}',
    '.pli-p{position:absolute;width:5px;height:5px;animation:pli-burst .6s ease-out forwards}',
    '.pli-p-ink{background:var(--pli-line);border-radius:50%}',
    '.pli-p-px{background:var(--pli-glow);border-radius:1px;box-shadow:0 0 6px var(--pli-glow)}',
    '@keyframes pli-burst{to{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}',
    /* ===== Cailloux de lumière : un seul <canvas> temporaire au-dessus de la page, retiré à la fin ===== */
    '.pli-shards{position:fixed;pointer-events:none;z-index:3}',
    /* pendant l'assemblage, la vraie tablette attend, invisible mais déjà là (le focus peut y entrer) */
    '.pli-bubble.pli-assembling{opacity:0!important;visibility:hidden!important;transition:none!important}.pli-bubble.pli-assembling .pli-x{visibility:visible!important;opacity:0}',
    /* pendant l'assemblage, un clic ne traverse pas jusqu'à la page et ne déclenche rien d'invisible ; seule la croix ferme */
    '.pli-bubble.pli-assembling *{pointer-events:none!important}.pli-bubble.pli-assembling .pli-x{pointer-events:auto!important}',
    '.pli-root.pli-snap .pli-launcher *{transition:none!important}',
    '.pli-root.pli-motion .pli-bubble[data-mode]{animation:none}',   /* la tablette n'est pas dépliée : elle est construite */
    /* ===== La tablette : l'interface de Pli, version numérique ; le liseré, le rabat, le chapeau et les mains restent papier ===== */
    '.pli-bubble[data-mode="tablet"] .pli-fx{--pli-r:150%}',
    '.pli-bubble[data-mode="tablet"] .pli-fx::after{opacity:.08}',
    '.pli-bubble[data-mode="tablet"] .pli-paper{color:var(--pli-screen-ink)}',
    '.pli-bubble[data-mode="tablet"] :is(.pli-name,.pli-x){color:var(--pli-screen-ink)}',
    '.pli-bubble[data-mode="tablet"] .pli-x:hover{background:rgba(255,255,255,.1)}',
    '.pli-bubble[data-mode="tablet"] .pli-sheet-face .pli-eyes ellipse{fill:var(--pli-glow)}.pli-bubble[data-mode="tablet"] .pli-sheet-face .pli-eyes path{stroke:var(--pli-glow)}',
    '.pli-bubble[data-mode="tablet"] .pli-why{color:#B4C7C2;border-inline-start-color:rgba(127,227,210,.4)}',
    '.pli-bubble[data-mode="tablet"] .pli-btn{background:rgba(255,255,255,.04);border-color:rgba(127,227,210,.5);color:var(--pli-screen-ink)}',
    '.pli-bubble[data-mode="tablet"] .pli-btn:hover{background:rgba(127,227,210,.14)}',
    '.pli-bubble[data-mode="tablet"] .pli-btn-primary{background:var(--pli-glow);border-color:var(--pli-glow);color:#0B1A18}',
    '.pli-bubble[data-mode="tablet"] .pli-link{color:var(--pli-glow)}',
    '.pli-bubble[data-mode="tablet"] .pli-foot{border-top-color:rgba(127,227,210,.22)}',
    '.pli-bubble[data-mode="tablet"] .pli-opt input{accent-color:var(--pli-glow)}',
    '.pli-bubble[data-mode] :is(.pli-x,.pli-btn,.pli-link):focus-visible,.pli-bubble[data-mode] .pli-opt input:focus-visible+span{outline-color:var(--pli-glow)}',
    /* fin : la page se replie dans Pli (une copie muette joue le repli, la vraie page est déjà fermée) */
    '.pli-root .pli-bubble.pli-ghost{pointer-events:none;animation:pli-refold .28s ease-in forwards}',
    '@keyframes pli-refold{to{transform:scale(.22,.3);opacity:0}}',
    '.pli-head{display:flex;align-items:center;gap:8px;margin:0 22px 6px 0}',
    '.pli-name{font:400 17px/1.2 var(--pli-hand);color:var(--pli-ink);flex:1}',
    '.pli-x{all:unset;cursor:pointer;width:40px;height:40px;margin:-4px;display:grid;place-items:center;border-radius:8px;font:22px/1 var(--pli-hand);color:var(--pli-ink)}',
    '.pli-x:hover{background:var(--pli-hover)}.pli-x:focus-visible,.pli-btn:focus-visible,.pli-link:focus-visible,.pli-opt input:focus-visible+span{outline:2px dashed var(--pli-accent);outline-offset:3px;border-radius:4px}',
    '.pli-text{margin:0 0 10px;font:16px/1.5 var(--pli-serif)}',
    '.pli-why{margin:-4px 0 10px;font:italic 14px/1.45 var(--pli-serif);color:var(--pli-muted);border-inline-start:2px solid var(--pli-why-line);padding-inline-start:8px}',
    '.pli-actions{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center}',
    '.pli-btn{all:unset;box-sizing:border-box;position:relative;cursor:pointer;min-height:40px;padding:8px 6px;border-radius:6px;background:var(--pli-btn-bg);color:var(--pli-ink);font:16px/1.3 var(--pli-hand);text-decoration:underline wavy var(--pli-wave) 1px;text-underline-offset:6px;text-decoration-skip-ink:none}',
    '.pli-btn:hover{background:var(--pli-hover)}',
    '.pli-btn-primary{text-decoration:none;padding:8px 16px}',
    '.pli-btn-primary::before{content:"";position:absolute;inset:0;background:var(--pli-accent);-webkit-mask:' + RING + ' center/100% 100% no-repeat;mask:' + RING + ' center/100% 100% no-repeat;pointer-events:none}',
    '.pli-foot{display:flex;flex-wrap:wrap;gap:0 18px;margin-top:10px;padding-top:2px;border-top:1px solid var(--pli-sep)}',
    '.pli-link{all:unset;cursor:pointer;font:14px/1.2 var(--pli-hand);color:var(--pli-muted);text-decoration:underline dotted var(--pli-wave) 1px;text-underline-offset:4px;min-height:40px;min-width:44px;padding:0 8px;margin:0 -8px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center}',
    '.pli-link:hover{color:var(--pli-ink)}',
    '.pli-list{margin:0 0 6px;padding:0;list-style:none;display:grid;gap:2px}',
    /* menu : une liste écrite à la main, chaque choix précédé d'une flèche au crayon */
    '.pli-list .pli-btn{width:100%;text-align:start;text-decoration:none;padding-block:8px;padding-inline:30px 8px}',
    '.pli-list .pli-btn::before{content:"";position:absolute;inset-inline-start:6px;top:50%;width:18px;height:16px;margin-top:-8px;background:var(--pli-ink);-webkit-mask:' + ARROW + ' center/100% 100% no-repeat;mask:' + ARROW + ' center/100% 100% no-repeat}',
    '.pli-root[dir="rtl"] .pli-list .pli-btn::before{transform:scaleX(-1)}',
    '.pli-fieldset{border:0;margin:0 0 10px;padding:0}',
    '.pli-fieldset legend{font:17px/1.3 var(--pli-hand);margin-bottom:4px;padding:0}',
    '.pli-opt{display:flex;align-items:center;gap:8px;min-height:32px;cursor:pointer;font-family:var(--pli-serif)}',
    '.pli-opt input{width:18px;height:18px;accent-color:var(--pli-accent);margin:0}',
    '.pli-root:lang(ar) .pli-text{font-size:19px}.pli-root:lang(ar) :is(.pli-btn,.pli-name,.pli-fieldset legend){font-size:19px}.pli-root:lang(ar) .pli-link{font-size:17px}',
    /* la tablette et l'écran (numériques) gardent une écriture d'écran */
    '.pli-bubble[data-mode]:not([data-paper]) :is(.pli-text,.pli-why,.pli-opt){font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Arabic",sans-serif;font-style:normal}',
    '.pli-bubble[data-mode]:not([data-paper]) .pli-name{font:700 13px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Arabic",sans-serif;letter-spacing:.02em}',
    '.pli-bubble[data-mode]:not([data-paper]) .pli-x{font:20px/1 system-ui,sans-serif}',
    '.pli-bubble[data-mode="tablet"] .pli-btn-primary::before{display:none}.pli-bubble[data-mode="tablet"] .pli-btn{font-family:system-ui,sans-serif;text-decoration:none;border:1.5px solid rgba(111,243,232,.5)}',
    '.pli-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}',
    '@media (prefers-reduced-motion:reduce){.pli-root *{animation:none!important;transition:none!important}}',
    /* thème sombre « papier à la lampe » : theme:"dark", ou theme:"auto" qui suit le système */
    /* réduit : Pli garde sa forme, en plus petit (zoom : sa vraie taille compte pour la marche et les placements) */
    '.pli-root:is([data-mini],[data-compact]) .pli-launcher{zoom:.62}',
    '.pli-root[data-theme="dark"]{--pli-back:#5A5853;--pli-back-hi:#686660;--pli-back-lo:#46443F;--pli-hole:#1E2128;--pli-hole-line:#6A6863;--pli-line:#ECEAE4;--pli-eye:#FFFFFF;--pli-ink:#EFEDE8;--pli-bubble:#25282F;--pli-muted:#BDBAB2;--pli-accent:#ECEAE4;--pli-on-accent:#1A1A1A;--pli-btn-bg:transparent;--pli-hover:rgba(255,255,255,.07);--pli-sep:rgba(255,255,255,.14);--pli-why-line:#5A5852;--pli-fiber:#85837C;--pli-hat:#686660;--pli-hat-print:#8D8B84;--pli-age:#000;--pli-ink-line:#A9A7A0;--pli-margin:rgba(255,255,255,.12);--pli-age-soft:rgba(0,0,0,.3);--pli-wave:rgba(255,255,255,.5);--pli-rule:rgba(255,255,255,.05)}',
    '@media (prefers-color-scheme:dark){.pli-root[data-theme="auto"]{--pli-back:#5A5853;--pli-back-hi:#686660;--pli-back-lo:#46443F;--pli-hole:#1E2128;--pli-hole-line:#6A6863;--pli-line:#ECEAE4;--pli-eye:#FFFFFF;--pli-ink:#EFEDE8;--pli-bubble:#25282F;--pli-muted:#BDBAB2;--pli-accent:#ECEAE4;--pli-on-accent:#1A1A1A;--pli-btn-bg:transparent;--pli-hover:rgba(255,255,255,.07);--pli-sep:rgba(255,255,255,.14);--pli-why-line:#5A5852;--pli-fiber:#85837C;--pli-hat:#686660;--pli-hat-print:#8D8B84;--pli-age:#000;--pli-ink-line:#A9A7A0;--pli-margin:rgba(255,255,255,.12);--pli-age-soft:rgba(0,0,0,.3);--pli-wave:rgba(255,255,255,.5);--pli-rule:rgba(255,255,255,.05)}}',
    /* contraste renforcé demandé par le système */
    '@media (prefers-contrast:more){.pli-root{--pli-line:#000;--pli-eye:#000;--pli-muted:#333;--pli-hole-line:#777;--pli-accent:#000;--pli-wave:#000;--pli-ink-line:#555}.pli-bubble{border-width:3px}.pli-page{filter:none}}',
    /* couleurs forcées (mode contraste élevé de Windows) */
    '@media (forced-colors:active){.pli-fx,.pli-shards{display:none}.pli-bubble[data-mode] .pli-paper,.pli-bubble[data-mode] :is(.pli-name,.pli-x){color:CanvasText}.pli-bubble,.pli-btn{border-color:CanvasText}.pli-btn-primary{background:Highlight;color:HighlightText}',
    '.pli-lines path{stroke:GrayText}.pli-page,.pli-dogear{fill:Canvas;stroke:CanvasText;filter:none}.pli-crinkle{stroke:CanvasText}.pli-shadow{display:none}',
    '.pli-eyes ellipse{fill:CanvasText}.pli-eyes path{stroke:CanvasText}.pli-glyph circle{fill:Highlight}.pli-shine,.pli-fibers,.pli-age,.pli-grain,.pli-crease-h,.pli-crease-hl{display:none}.pli-bubble::after{border-color:CanvasText}.pli-mark-flap{fill:Canvas;stroke:CanvasText}.pli-mark-hole{fill:Highlight}',
    '.pli-strip-o,.pli-hat-fold,.pli-edge,.pli-wrist,.pli-crease-j,.pli-sole{stroke:CanvasText}.pli-strip-i{stroke:Canvas}.pli-foot,.pli-hat-peak,.pli-hat-band{fill:Canvas;stroke:CanvasText}.pli-palm{fill:Canvas}.pli-palm-o{stroke:CanvasText}.pli-hat-print,.pli-hat-seam{stroke:GrayText}',
    '.pli-catch{fill:Canvas}.pli-glyph-happy path{stroke:Highlight}.pli-screen-in,.pli-circuits,.pli-seam,.pli-dogear-sh{display:none}.pli-btn-primary::before,.pli-list .pli-btn::before{background:CanvasText}}',
    /* ===== Mode numérique (data-digital sur la racine) : Pli devient un petit appareil noir, de sa taille ===== */
    '.pli-screen-in,.pli-circuits,.pli-seam{display:none}',
    '.pli-screen-in{fill:#06090B;stroke:#1E262C;stroke-width:.6}.pli-circuits path{fill:none;stroke:rgba(111,243,232,.45);stroke-width:.45}.pli-circuits circle{fill:rgba(111,243,232,.8)}',
    '.pli-seam{fill:none;stroke:var(--pli-glow);stroke-width:.6;opacity:.85}',
    '.pli-root[data-digital] .pli-launcher{--pli-line:#59626B;--pli-eye:var(--pli-glow);--pli-back-hi:#15181B;--pli-back-lo:#30373D;--pli-hat:#16191C;--pli-hat-print:rgba(111,243,232,.5);--pli-hole-line:var(--pli-glow);--pli-glyph:var(--pli-glow)}',
    '.pli-root[data-digital] .pli-page{fill:url(#pli-grad-d)}',
    '.pli-root[data-digital] :is(.pli-age,.pli-grain,.pli-fibers,.pli-lines,.pli-crease-h,.pli-crease-hl,.pli-shine){display:none}',
    '.pli-root[data-digital] :is(.pli-screen-in,.pli-circuits,.pli-seam){display:inline}',
    '.pli-root[data-digital] .pli-launcher :is(.pli-eyes ellipse,.pli-eyes path,.pli-glyph){filter:url(#pli-glow)}',
    '.pli-root[data-digital] .pli-edge{stroke:#000}.pli-root[data-digital] .pli-dogear-sh{fill:rgba(0,0,0,.35)}',
    '.pli-root[data-digital] :is(.pli-crease-j,.pli-sole,.pli-wrist){stroke:var(--pli-glow);opacity:.8}.pli-root[data-digital] .pli-hat-seam{stroke:var(--pli-glow);opacity:.8}',
    '.pli-root[data-digital] .pli-shadow{fill:rgba(111,243,232,.16)}',
    '.pli-root[data-digital] .pli-brow{stroke:var(--pli-glow)!important}',
    /* ===== Contenu papier (étapes, texte, image) : il s'écrit sur la feuille, sans écran ni lueur ===== */
    '.pli-bubble[data-paper] .pli-fx{display:none}',
    '.pli-bubble[data-paper] :is(.pli-name,.pli-x){color:var(--pli-ink)}',
    '.pli-bubble[data-paper] .pli-sheet-face .pli-eyes ellipse{fill:var(--pli-eye)}.pli-bubble[data-paper] .pli-sheet-face .pli-eyes path{stroke:var(--pli-eye)}',
    '.pli-bubble[data-paper] .pli-screen-body{color:var(--pli-ink);font-family:var(--pli-serif)}',
    '.pli-bubble[data-paper] .pli-screen-body:focus-visible{outline:2px dashed var(--pli-accent)}',
    '.pli-bubble[data-paper] .pli-step-n{border-color:var(--pli-line);color:var(--pli-ink);box-shadow:none;font:16px/1 var(--pli-hand)}',
    '.pli-bubble[data-paper] .pli-img figcaption{color:var(--pli-muted);font-family:var(--pli-hand)}.pli-bubble[data-paper] .pli-img img{background:transparent}',
    '@media print{.pli-root{display:none}}'
  ].join('\n');

  /* ------------------------------------------------------------------ */
  /* Contenus que l'écran sait montrer. Ajouter un type : Pli.registerContent('nom', function (contenu, kit) { ... }) */
  /* Un type renvoie { el, aspect?, maxWidth?, focus?, media?, onShow?, onHide?, onDestroy? }                        */
  /* ------------------------------------------------------------------ */
  // Classification des tâches : un contenu « numérique » (lecteur vidéo…) fait passer Pli en tablette ; le reste reste sur le papier.
  var DIGITAL = { video: true };
  var CONTENT = {
    video: function (c) {
      var v = document.createElement('video');
      v.controls = true; v.setAttribute('playsinline', ''); v.preload = 'metadata'; v.src = c.src;
      if (c.poster) v.poster = c.poster;
      if (c.title) v.setAttribute('aria-label', c.title);
      if (c.captions) {
        var tr = document.createElement('track');
        tr.kind = 'captions'; tr.src = c.captions; tr.srclang = c.lang || 'fr'; tr.label = c.captionsLabel || (c.lang || 'fr').toUpperCase(); tr.default = true;
        v.appendChild(tr);
      }
      var wrap = document.createElement('div'); wrap.className = 'pli-media'; wrap.appendChild(v);
      var portrait = c.orientation === 'portrait';
      return {
        el: wrap, media: v, focus: v, aspect: portrait ? 9 / 16 : 16 / 9, maxWidth: portrait ? 260 : 560,
        onShow: function () { if (c.autoplay !== false) { var p = v.play(); if (p && p.catch) p.catch(function () { }); } },
        onHide: function () { v.pause(); },
        onDestroy: function () { v.pause(); v.removeAttribute('src'); v.load(); }   // on arrête le téléchargement
      };
    },
    // Image : le texte alternatif est obligatoire ; largeur et hauteur réservent la place (pas de saut à l'affichage).
    image: function (c) {
      var img = document.createElement('img');
      img.src = c.src; img.alt = c.alt || ''; img.decoding = 'async';
      if (c.width) img.width = c.width;
      if (c.height) img.height = c.height;
      var fig = document.createElement('figure'); fig.className = 'pli-img'; fig.appendChild(img);
      if (c.caption) { var cap = document.createElement('figcaption'); cap.textContent = c.caption; fig.appendChild(cap); }
      return { el: fig, maxWidth: c.maxWidth || 520 };
    },
    // Étapes : elles s'allument l'une après l'autre, comme des lignes qu'on écrit au tableau.
    steps: function (c) {
      var ol = document.createElement('ol'); ol.className = 'pli-steps';
      (c.steps || []).forEach(function (t, i) {
        var li = document.createElement('li'), n = document.createElement('span'), tx = document.createElement('span');
        n.className = 'pli-step-n'; n.textContent = String(i + 1); n.setAttribute('aria-hidden', 'true'); tx.textContent = t;
        li.appendChild(n); li.appendChild(tx); ol.appendChild(li);
      });
      var timers = [];
      return {
        el: ol, maxWidth: c.maxWidth || 420,
        onShow: function (kit) {
          if (!kit.motion) return;
          ol.classList.add('pli-reveal');
          // toutes les étapes allumées en moins d'une demi-seconde, quel que soit leur nombre (règle 10)
          var n = ol.children.length, gap = n > 1 ? Math.min(150, 300 / (n - 1)) : 0;
          Array.prototype.forEach.call(ol.children, function (li, i) { timers.push(setTimeout(function () { li.classList.add('pli-on'); }, 80 + i * gap)); });
        },
        onDestroy: function () { timers.forEach(clearTimeout); }
      };
    },
    // Texte simple, sur l'écran.
    text: function (c) {
      var p = document.createElement('p'); p.className = 'pli-screen-text'; p.textContent = c.text || '';
      return { el: p, maxWidth: c.maxWidth || 380 };
    }
  };
  var KIT = {};

  /* ------------------------------------------------------------------ */
  /* Outils                                                             */
  /* ------------------------------------------------------------------ */
  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'html') el.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (children || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function val(x, a, b) { return typeof x === 'function' ? x(a, b) : x; }
  function now() { return Date.now(); }
  var uid = 0;

  function makeStore(key) {
    function area(n) { try { return global[n]; } catch (e) { return null; } }   // peut lever une erreur en iframe isolée
    function read(n) { try { return JSON.parse(area(n).getItem(key) || '{}'); } catch (e) { return {}; } }
    function write(n, o) { try { area(n).setItem(key, JSON.stringify(o)); } catch (e) { /* stockage indisponible : on garde en mémoire */ } }
    var mem = { local: null, session: null };
    return {
      get local() { return mem.local || (mem.local = read('localStorage')); },
      get session() { return mem.session || (mem.session = read('sessionStorage')); },
      save: function () { write('localStorage', this.local); write('sessionStorage', this.session); },
      clear: function () { mem.local = {}; mem.session = {}; this.save(); }
    };
  }

  /* ------------------------------------------------------------------ */
  /* Pli                                                                */
  /* ------------------------------------------------------------------ */
  function create(options) {
    var o = Object.assign({
      name: 'Pli',
      lang: (document.documentElement.lang || 'fr').slice(0, 2),
      position: 'end',              // 'end' (droite en LTR) ou 'start'
      rules: [],
      storageKey: 'pli-mascotte',
      typingPause: 1500,            // ms de calme clavier avant de parler
      intro: true,                  // se présente une seule fois (première visite)
      autoSensors: true,            // erreurs de formulaire, inactivité, clics répétés
      idleDelay: 25000,             // ms d'inactivité sur un champ vide avant l'événement 'user:idle'
      shortcut: true,
      blink: true,
      eyeWave: true,                // au repos, les yeux sautent en vague toutes les 2 s, 3 fois au plus, puis attendent une action
      container: document.body,
      trackRoutes: false,           // SPA : émet 'route:change' (history.pushState, popstate, hashchange)
      routeContext: null,           // facultatif : function (url) -> nom de contexte, appelé à chaque changement de route
      theme: 'light',               // 'light', 'dark' ou 'auto' (suit le système)
      bookmark: true,               // garde votre place : propose d'y revenir au retour (SPA)
      glance: 3500,                 // ms : pour une astuce, Pli regarde d'abord le champ en silence (0 = parler directement)
      gestures: true,               // tirer le coin vers l'intérieur ouvre, le rabattre fait taire
      debug: false,                 // 'fps' : mesure de la transformation (compteur en coin, window.__pliPerf) ; aussi ?debug=fps dans l'adresse
      morphMs: 3600,                // ms : durée de la transformation papier → écran (cailloux de lumière) ; le retour prend 70 % de ce temps
      avoidText: false,             // au repos, Pli se poste au sol là où il ne cache aucun texte (pages qui changent sous lui)
      sleepHopEvery: [2000, 2000],      // ms : en veille, les deux yeux sautent en vague à cet intervalle (décision de l'équipe, 4 décembre : toutes les 2 s)
      sleepHopMax: 0,                   // nombre de sauts au plus par session ; 0 = sans limite (avant le 4 décembre : 4)
      sleepBlinkEvery: [15000, 30000],  // ms : en veille, un clignement de temps en temps
      onEvent: null                 // journal (démo, analytics)
    }, options || {});

    if (!I18N[o.lang]) o.lang = 'fr';
    var T = function (k, n) { var s = I18N[o.lang][k]; return typeof s === 'function' ? s(n) : s; };

    if (!document.getElementById('pli-style')) {
      document.head.appendChild(h('style', { id: 'pli-style', text: CSS }));
    }

    var store = makeStore(o.storageKey);
    var L = store.local, S = store.session;
    L.freq = L.freq || 'normal';
    L.rules = L.rules || {};        // { id: { dismissed: n, useless: bool } }
    S.shown = S.shown || {};        // { id: { count, last } }
    S.spoken = S.spoken || 0;
    L.stats = L.stats || {};        // compteurs cumulés (tableau de mesure pour le jury)

    var state = 'idle', ctx = { context: null, data: {}, lang: o.lang, pli: null }, queue = [], current = null;
    var lastKey = 0, speakTimer = null, idleTimer = null, blinkTimer = null, listeners = [];
    var nap = { on: false, leaving: false, timers: [], hop: 0, blink: 0, sync: 0 }, lastAct = 0;   // veille « deux yeux » ; lastAct : dernier défilement, frappe ou clic
    var reduced = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

    /* --- DOM --- */
    var id = 'pli-' + (++uid);
    var live = h('div', { class: 'pli-sr', 'aria-live': 'polite', 'aria-atomic': 'true' });
    var bubble = h('section', { class: 'pli-bubble', id: id + '-bubble', role: 'region', 'aria-label': o.name, hidden: true });
    var launcher = h('button', { class: 'pli-launcher', type: 'button', 'aria-expanded': 'false', 'aria-controls': id + '-bubble', 'aria-keyshortcuts': o.shortcut ? 'Alt+Shift+B' : null, html: SVG + SLEEP_EYES });
    var napEyes = launcher.querySelector('.pli-sleep-eyes');
    var root = h('div', { class: 'pli-root', 'data-state': 'idle', 'data-pos': o.position, 'data-pending': '0', 'data-theme': o.theme, lang: o.lang, dir: o.lang === 'ar' ? 'rtl' : null }, [h('div', { class: 'pli-carrier' }, [bubble, launcher]), live]);
    // dans la racine : la marque hérite des couleurs, du thème et du contraste (position fixe, donc libre de se placer)
    var mark = h('div', { class: 'pli-mark', 'aria-hidden': 'true', hidden: true, html: MARK_SVG });
    root.appendChild(mark);
    o.container.appendChild(root);

    // Compteurs mesurables : ce que Pli a dit, et comment l'utilisateur a réagi.
    var COUNTED = { present: 1, video: 1, walk: 1, say: 1, queued: 1, dismiss: 1, useless: 1, action: 1, why: 1, mute: 1, unmute: 1, intro: 1, resolved: 1, glance: 1, selfSolved: 1, gesture: 1, bookmark: 1 };
    function log(type, detail) {
      if (COUNTED[type]) {
        var k = type === 'say' ? (detail && detail.proactive ? 'say:proactive' : 'say:asked') : type;
        L.stats[k] = (L.stats[k] || 0) + 1; persist();
      }
      if (o.onEvent) try { o.onEvent(type, detail); } catch (e) { }
    }
    // Annonce aux lecteurs d'écran : on vide puis on remplit, sinon un texte identique n'est pas relu.
    function announce(text) { live.textContent = ''; setTimeout(function () { live.textContent = text; }, 60); }
    function persist() { store.save(); }
    var hostPaused = false;          // l'application met ses animations en pause (ex. touche P du musée) : Pli aussi
    function motionOK() { return !reduced.matches && L.motion !== false && !hostPaused; }
    function freq() { return L.retro ? FREQ.retro : (FREQ[L.freq] || FREQ.normal); }   // le mode d'antan, quand il est activé, prime sur la fréquence
    function syncMotion() { root.classList.toggle('pli-motion', motionOK()); }
    function isMuted() { return !!(L.mutedUntil && (L.mutedUntil === 'forever' || L.mutedUntil > now())) || !!S.muted; }

    function setState(s) {
      if (isMuted() && s !== 'sleep' && !bubbleOpen()) s = 'sleep';
      if (state === s) return;
      state = s;
      // relance l'animation CSS ponctuelle
      root.removeAttribute('data-state'); void root.offsetWidth; root.setAttribute('data-state', s);
      updateLabel();
      napSyncSoon();
      if (s === 'idle') scheduleWave(); else { clearTimeout(waveTimer); waveTimer = null; launcher.classList.remove('pli-wave'); }
      log('state', s);
    }
    function updateLabel() {
      var n = queue.length, label = o.name + ', ' + T('assistant');
      if (state === 'sleep') label += ', ' + T('asleep');
      else if (n) label += '. ' + T('pending', n);
      launcher.setAttribute('aria-label', label);
      launcher.title = label + ' · ' + (state === 'sleep' ? T('sleeping') : T('shortcut'));
      root.setAttribute('data-pending', String(n));
      root.setAttribute('data-freq', L.freq);
    }
    function bubbleOpen() { return !bubble.hidden; }
    function busy() { return bubbleOpen() && !bubble.dataset.intro; }   // la présentation cède sa place à un vrai conseil

    /* --- Regard : les yeux désignent ce dont Pli parle --- */
    var glanceTip = null, glanceTimer = null, markEl = null, frame = 0, typingTimer = null, dragEndAt = 0;
    function focusOf() {
      if (glanceTip) return glanceTip.detail.el;
      if (current && current.detail && current.detail.el) return current.detail.el;
      return bubbleOpen() ? bubble : null;              // sinon il regarde sa bulle
    }

    /* --- Pli marche le long du bas de l'écran --- */
    var posX = null, walkTimer = null, homeTimer = null;
    function vw() { return document.documentElement.clientWidth || global.innerWidth; }
    function charW() { return launcher.offsetWidth || 68; }
    function homeSide() { return (o.position === 'start') !== (root.getAttribute('dir') === 'rtl') ? 'left' : 'right'; }
    function clampX(x) { return Math.max(4, Math.min(x, vw() - charW() - 4)); }
    function edgeX() { return homeSide() === 'left' ? 0 : vw() - charW(); }   // adossé au bord
    function homeX() {
      if (typeof L.homeFrac === 'number') return clampX(L.homeFrac * (vw() - charW()));   // l'utilisateur l'a déplacé
      return homeSide() === 'left' ? 12 : vw() - charW() - 12;
    }
    function faceCenter() {
      var tx = vw() / 2;
      if (screen && screen.box && bubble.hasAttribute('data-free')) tx = screen.box.left + screen.box.width / 2;   // il regarde le panneau qu'il présente
      root.setAttribute('data-face', posX + charW() / 2 > tx ? 'left' : 'right');
    }
    function setX(x, ms) {
      posX = x;
      root.style.setProperty('--pli-walk', (ms || 0) + 'ms');
      root.style.setProperty('--pli-x', Math.round(x) + 'px');
      layoutBubble();
      if (screen && screen.box && bubble.hasAttribute('data-free') && !ms) pinFree(screen);   // le panneau reste à sa place dans la page
    }
    function walkTo(x, done) {
      clearTimeout(walkTimer);
      var from = posX == null ? x : posX, dist = Math.abs(x - from);
      if (dist < 3 || !motionOK()) {                     // mouvement réduit : il se place sans marcher
        setX(x, 0); root.removeAttribute('data-walk'); faceCenter(); updateGaze();
        if (done) done();
        napSyncSoon();
        return;
      }
      var ms = Math.round(Math.min(900, Math.max(260, dist / 0.9)));   // moins d'une seconde, toujours
      root.setAttribute('data-face', x < from ? 'left' : 'right');
      root.style.setProperty('--pli-steps', String(Math.max(1, Math.round(ms / 300))));
      root.setAttribute('data-walk', '');
      log('walk', Math.round(dist));
      setX(x, ms);
      walkTimer = setTimeout(function () {
        root.removeAttribute('data-walk'); faceCenter(); updateGaze(); placeMark();
        if (!bubble.hidden && motionOK()) { bubble.style.animation = 'none'; void bubble.offsetWidth; bubble.style.animation = ''; }
        if (done) done();
        napSyncSoon();
      }, ms + 30);
    }
    // Se placer sous le champ concerné, en faisant le moins de pas possible.
    function walkToEl(el, done) {
      if (L.mini) { if (done) done(); return; }   // réduit : il reste dans son coin
      var r = el.getBoundingClientRect(), w = charW();
      if (!r.width && !r.height) { if (done) done(); return; }
      var x = r.width > w ? Math.max(r.left, Math.min(posX, r.right - w)) : r.left + r.width / 2 - w / 2;
      walkTo(clampX(x), done);
    }
    function walkHome(delay) {
      clearTimeout(homeTimer);
      homeTimer = setTimeout(function () {
        if (bubbleOpen() || glanceTip || drag || nap.on) return;   // en veille, les yeux restent dans leur coin
        walkTo(restX(), isMuted() ? function () { setState('sleep'); } : null);
      }, delay || 0);
    }
    /* --- Une place sans texte (option avoidText) : au repos, Pli ne cache jamais le texte de la page ---
       Les lignes de texte réellement dessinées comptent, pas les boîtes entières (un titre centré laisse ses bords libres).
       Il ne bouge que si sa place cache du texte, et revient chez lui dès qu'elle est libre. */
    function inkRects(top) {
      var out = [], V = vw(), H = global.innerHeight, els = document.body.querySelectorAll('*'), rg = document.createRange();
      for (var i = 0; i < els.length; i++) {
        var el = els[i], tag = el.tagName, c;
        if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(tag) || root.contains(el)) continue;
        var box = /^(IMG|VIDEO|IFRAME|INPUT|SELECT|TEXTAREA|BUTTON)$/.test(tag), text = false;
        if (!box) for (c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) { text = true; break; }
        if (!box && !text) continue;
        var r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || r.bottom < top || r.top > H || r.right < 0 || r.left > V) continue;   // < 2 px : texte masqué pour lecteurs d'écran
        if (box && el.closest('[aria-hidden="true"]')) continue;   // image décorative ; un texte, lui, se lit même caché aux lecteurs d'écran
        if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        if (box) { out.push(r); continue; }
        for (c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) {
          rg.selectNodeContents(c);
          var rs = rg.getClientRects();
          for (var k = 0; k < rs.length; k++) if (rs[k].width > 0 && rs[k].bottom >= top) out.push(rs[k]);
        }
      }
      return out;
    }
    function spotScan(hx, fixed) {   // la meilleure place au sol à sa taille actuelle : { x, c = texte caché en px² }
      var lr = launcher.getBoundingClientRect(), w = lr.width || charW(), T = lr.bottom - lr.height - 16, Hh = lr.bottom - T;   // 16 px : le chapeau
      var dx = lr.left - posX, ink = inkRects(T);
      var cov = function (x) { return coveredArea(ink, x + dx - 6, T, w + 12, Hh); };
      var best = hx, bc = cov(hx), sig = ink.length;
      for (var j = 0; j < ink.length; j++) sig += '|' + Math.round(ink[j].left) + ',' + Math.round(ink[j].top) + ',' + Math.round(ink[j].width);
      if (bc > 0 && !fixed) for (var x = 4; x <= vw() - w - 4; x += 8) {
        var c = cov(x);
        if (c < bc - 1 || (Math.abs(c - bc) <= 1 && Math.abs(x - hx) < Math.abs(best - hx))) { best = x; bc = c; }
      }
      return { x: best, c: bc, sig: sig };
    }
    function peekScan() {   // reculer hors du bord : seule une bande de 24 px dépasse, le coin corné tourné vers la page
      var lr = launcher.getBoundingClientRect(), w = lr.width, T = lr.bottom - lr.height - 16, Hh = lr.bottom - T, dx = lr.left - posX, ink = inkRects(T), V = vw(), P = 24;
      var right = { x: V - P - dx, c: coveredArea(ink, V - P - 6, T, P + 6, Hh) }, left = { x: P - w - dx, c: coveredArea(ink, 0, T, P + 6, Hh) };
      var pref = homeSide() === 'left' ? left : right, other = pref === left ? right : left;
      return other.c < pref.c - 1 ? other : pref;
    }
    function placeMode() { return root.hasAttribute('data-peek') ? 'peek' : root.hasAttribute('data-compact') ? 'compact' : ''; }
    function restX() {   // où se tenir au repos : chez lui (ou adossé au bord s'il se tait) si la place est libre, sinon la place sans texte la plus proche
      var muted = isMuted(), hx = muted ? edgeX() : homeX();
      if (!o.avoidText || posX == null) return hx;
      root.removeAttribute('data-compact'); root.removeAttribute('data-peek');
      var r = spotScan(hx, muted), mode = '', sig = r.sig;
      if (r.c > 1 && !L.mini) {   // aucune place libre à sa taille : il se fait petit, si cela libère le texte
        root.setAttribute('data-compact', '');
        var r2 = spotScan(hx, muted);
        root.removeAttribute('data-compact');
        if (r2.c < r.c - 1) { r = r2; mode = 'compact'; }
      }
      if (r.c > 1) {              // toujours pas de place (téléphone) : il recule hors du bord, comme un marque-page qui dépasse du livre
        var r3 = peekScan();
        if (r3.c < r.c - 1) { r = r3; mode = 'peek'; }
      }
      if (mode) root.setAttribute('data-' + mode, '');
      spot = { x: Math.round(r.x), covered: Math.round(r.c), mode: mode };
      Object.defineProperty(spot, 'sig', { value: sig });   // l'état du texte au sol, pour savoir si la page bouge encore
      return r.x;
    }
    function unpeek() {   // il ressort du bord pour parler, ou quand le clavier le désigne
      if (!root.hasAttribute('data-peek')) return;
      root.removeAttribute('data-peek');
      setX(clampX(posX), motionOK() ? 220 : 0);
    }
    var spot = null, spotTimer = 0;
    function relocate() {
      if (bubbleOpen() || screen || drag || glanceTip || shatterRun || nap.on || root.hasAttribute('data-walk')) return false;
      var was = placeMode(), x = restX();
      if (posX != null && Math.abs(x - posX) < 3 && was === spot.mode) return false;
      log('spot', spot);
      walkTo(x, isMuted() ? function () { setState('sleep'); } : null);
      return true;
    }
    // Après l'arrêt : au moins trois regards (0,6 s, 1,3 s, 2 s), puis d'autres tant que le texte au sol change encore
    // (fondus et amortis de la page, plus lents sur un appareil chargé) ; huit au plus. Rien ne tourne en continu.
    function relocateSoon(ms) {
      if (!o.avoidText) return;
      clearTimeout(spotTimer);
      var tries = 0, last = null;
      spotTimer = setTimeout(function look() {
        relocate();
        var sig = spot && spot.sig;
        if (++tries < 8 && (tries < 3 || sig !== last)) spotTimer = setTimeout(look, 700);
        last = sig;
      }, ms == null ? 600 : ms);
    }
    /* --- La signature : la page de papier devient un écran, montre un contenu, puis redevient papier --- */
    var screen = null, morphTimers = [];
    var tablet = false, shatterRun = null;   // tablette ouverte à la demande ; transformation en morceaux en cours
    function later(fn, ms) { morphTimers.push(setTimeout(fn, ms)); }
    function clearMorph() { morphTimers.forEach(clearTimeout); morphTimers = []; }
    function sheetEl() { return bubble.querySelector('.pli-sheet'); }
    function screenWidth(def) {
      var w = Math.min(def.maxWidth || 520, vw() - 16);
      if (def.aspect) w = Math.min(w, (global.innerHeight - 200) * def.aspect + 38);   // la vidéo tient dans la hauteur
      return Math.max(Math.min(240, vw() - 16), Math.round(w));
    }
    // Quelques particules, une seule fois : de l'encre à l'aller, des pixels au retour.
    function spawnParticles(kind, n) {
      var box = bubble.querySelector('.pli-particles');
      if (!box || !motionOK()) return;
      for (var i = 0; i < n; i++) {
        var p = h('span', { class: 'pli-p pli-p-' + kind });
        p.style.left = (12 + Math.random() * 76) + '%'; p.style.top = (22 + Math.random() * 60) + '%';
        p.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 70) + 'px');
        p.style.setProperty('--dy', Math.round(kind === 'px' ? -18 - Math.random() * 46 : (Math.random() - 0.5) * 46) + 'px');
        p.style.animationDelay = Math.round(Math.random() * 140) + 'ms';
        box.appendChild(p);
      }
      later(function () { box.innerHTML = ''; }, 900);
    }
    /* ===== Cailloux de lumière : la transformation papier ↔ numérique =====
       Une seule ligne de temps p (0 = Pli de papier, 1 = Pli appareil + panneau vidéo). L'aller la parcourt de 0 à 1, le retour de 1 à 0 :
       le retour est exactement l'inverse de l'aller, et un demi-tour en cours de route repart du point atteint.
       Pli garde sa taille et sa place : il ne devient jamais le grand écran. Étapes (fractions de la durée) :
         0,03–0,17  la feuille de Pli se défait en cailloux couleur papier, en commençant par le coin corné (membres compris) ;
         0,20       sous les cailloux, la matière change : papier → coque noire (data-digital) ;
         0,22–0,36  les cailloux de Pli reviennent à leur place et refont Pli en petit appareil noir (yeux cyan) ;
         0,03–0,70  la nuée dense part de Pli en un flux courbe (or puis cyan) jusqu'à la place libre du panneau ;
         0,46–0,68  elle dessine le contour du panneau puis remplit sa surface ; 0,56–0,74 la plaque sombre apparaît ;
         0,66–0,80  les circuits s'allument ; 0,76–0,86 le panneau s'active ; 0,95–1 la vraie interface (la vidéo) prend le relais. */
    function canShatter() {
      return motionOK() && !(global.matchMedia && global.matchMedia('(forced-colors: active)').matches) && !!document.createElement('canvas').getContext;
    }
    function morphMs() { return Math.max(600, +o.morphMs || 3600); }
    var OUT_RATE = 0.7;   // le retour (l'écran redevient Pli) est plus rapide que l'aller
    function rectOf(r) { return { left: r.left, top: r.top, width: r.width, height: r.height }; }
    // La feuille de Pli debout (son corps), lue dans le dessin : page, yeux et chapeau, au repos.
    function bodyBox() {
      var svg = launcher.firstChild, r = svg.getBoundingClientRect(), mir = getComputedStyle(svg).transform !== 'none';
      var kx = r.width / 80, ky = r.height / 132;
      function box(x0, y0, x1, y1) { return { left: r.left + (mir ? 80 - x1 : x0) * kx, top: r.top + (y0 + 12) * ky, width: (x1 - x0) * kx, height: (y1 - y0) * ky }; }
      var b = box(16, 22, 64, 88);
      b.eyes = box(22, 38, 58, 56); b.hat = box(9, -2, 53, 26); b.mir = mir; b.fx = 14 / 48; b.fy = 14 / 66;
      b.vb = function (x, y) { return [r.left + (mir ? 80 - x : x) * kx, r.top + (y + 12) * ky]; };   // un point du dessin (jambe, bras…)
      return b;
    }
    // La page dépliée (papier ou tablette) : son rectangle, ses yeux, son chapeau.
    function sheetBox() {
      var sh = sheetEl();
      if (!sh) return null;
      var b = rectOf(sh.getBoundingClientRect());
      if (!b.width || !b.height) return null;
      var face = bubble.querySelector('.pli-sheet-face'), hat = bubble.querySelector('.pli-sheet-hat');
      b.eyes = face ? rectOf(face.getBoundingClientRect()) : null; b.hat = hat ? rectOf(hat.getBoundingClientRect()) : null;
      if (b.eyes && !b.eyes.width) b.eyes = null;
      if (b.hat && !b.hat.width) b.hat = null;   // le panneau vidéo n'a ni visage ni chapeau : ils sont restés sur Pli
      b.mir = false; b.fx = Math.min(0.28, 26 / b.width); b.fy = Math.min(0.2, 26 / b.height);
      return b;
    }
    // Ce que construit la nuée : le panneau lui-même, à sa place libre (vidéo : au plus 30 % de la largeur, près de Pli).
    function displayBox(A, B) {
      var d = { left: B.left, top: B.top, width: B.width, height: B.height, fx: B.fx, fy: B.fy, mir: false };
      d.eyes = B.eyes || { left: d.left + 0.3 * d.width, top: d.top + 0.3 * d.height, width: 0.4 * d.width, height: 0.2 * d.height };
      d.hat = B.hat || { left: d.left + 0.2 * d.width, top: d.top - 0.2 * d.height, width: 0.6 * d.width, height: 0.2 * d.height };
      return d;
    }
    // Point t (0..1) sur le contour de la page en forme de Pli : haut, coupe du coin corné, droite, bas, gauche.
    function edgePoint(B, t) {
      var P = [[0, 0], [1 - B.fx, 0], [1, B.fy], [1, 1], [0, 1]], L = [], tot = 0, j;
      for (j = 0; j < 5; j++) { var a = P[j], b = P[(j + 1) % 5], l = Math.sqrt(Math.pow((b[0] - a[0]) * B.width, 2) + Math.pow((b[1] - a[1]) * B.height, 2)); L.push(l); tot += l; }
      var x = t * tot;
      for (j = 0; j < 5; j++) {
        if (x <= L[j] || j === 4) { var q = L[j] ? Math.min(1, x / L[j]) : 0, A0 = P[j], A1 = P[(j + 1) % 5]; return [A0[0] + (A1[0] - A0[0]) * q, A0[1] + (A1[1] - A0[1]) * q]; }
        x -= L[j];
      }
    }
    function at(box, p, mir) { return [box.left + (mir ? 1 - p[0] : p[0]) * box.width, box.top + p[1] * box.height]; }
    function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function smooth(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
    function smoother(x) { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function lerpRect(a, b, t) { return { left: lerp(a.left, b.left, t), top: lerp(a.top, b.top, t), width: lerp(a.width, b.width, t), height: lerp(a.height, b.height, t) }; }
    function ramp(t, blue) {
      var R = blue ? RAMP.slice(0, 3).concat([RAMP_BLUE]) : RAMP, i = 1;
      while (i < R.length - 1 && t > R[i][0]) i++;
      var a = R[i - 1], b = R[i], q = clamp01((t - a[0]) / (b[0] - a[0] || 1));
      return [lerp(a[1][0], b[1][0], q), lerp(a[1][1], b[1][1], q), lerp(a[1][2], b[1][2], q)];
    }
    function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a.toFixed(3) + ')'; }
    function hexRgb(hex, def) {
      var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
      if (!m) return def;
      var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];
    }
    // Pli tout entier (corps, chapeau, bras, jambes, ombre) suit la ligne de temps : il se défait, puis se refait en appareil.
    var bodyEls = null, bodyKey = '';
    function setBody(v) {
      // une feuille de papier ouverte cache déjà le corps et les bras (règle CSS) : on ne les rend pas visibles par erreur ;
      // le panneau vidéo, lui, est un objet à part : Pli reste entier à côté.
      // Appelée à chaque image de la transformation : elle n'écrit dans le DOM que si la valeur a changé.
      var open = bubbleOpen() && !root.hasAttribute('data-screen-free');
      var k = v == null ? '' : (Math.round(v * 200) / 200) + (open ? 'o' : '');
      if (k === bodyKey && (v == null || bodyEls)) return;
      bodyKey = k;
      if (!bodyEls || v == null) bodyEls = launcher.querySelectorAll('.pli-body,.pli-hat,.pli-arm,.pli-legs,.pli-shadow');
      Array.prototype.forEach.call(bodyEls, function (e) {
        if (v == null) { e.style.removeProperty('opacity'); e.style.removeProperty('transition'); return; }
        var base = open && !/pli-legs|pli-shadow/.test(e.getAttribute('class')) ? 0 : 1;
        e.style.setProperty('opacity', (v * base).toFixed(3), 'important'); e.style.setProperty('transition', 'none', 'important');
      });
    }
    // La matière de Pli : papier (par défaut) ou appareil noir (seulement pour une tâche numérique)
    function setDigital(on) { if (root.hasAttribute('data-digital') !== !!on) { if (on) root.setAttribute('data-digital', ''); else root.removeAttribute('data-digital'); } }
    function isDigital() { return root.hasAttribute('data-digital'); }
    // Visibilité de Pli selon p : la feuille se défait (0,03–0,17), l'appareil se refait (0,24–0,36)
    var SWAP = 0.2;
    function bodyAt(p) { return p < SWAP ? 1 - smooth((p - 0.03) / 0.14) : smooth((p - 0.24) / 0.12); }
    // Ouverture ou fermeture verticale, comme un tube cathodique (une ligne au centre, puis la pleine hauteur).
    // L'extinction garde son état final (fill: forwards) jusqu'à ce que l'écran soit défait : il faut ensuite la retirer,
    // sinon la bulle suivante (menu, conseil) s'ouvre découpée en une ligne invisible et il ne reste de Pli que ses jambes.
    function clearCrt() {
      if (!bubble.getAnimations) return;
      bubble.getAnimations().forEach(function (a) {
        var k = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
        if (k.length && 'clipPath' in k[0]) a.cancel();
      });
    }
    function crtAnim(el, open, ms) {
      if (!el || !el.animate || !motionOK()) return null;
      var closed = 'inset(50% 0% 50% 0%)', full = 'inset(0% 0% 0% 0%)';
      return el.animate(open ? [{ clipPath: closed }, { clipPath: full }] : [{ clipPath: full }, { clipPath: closed }],
        { duration: ms, easing: open ? 'ease-out' : 'ease-in', fill: open ? 'none' : 'forwards' });
    }
    /* ----- Atlas des cailloux : chaque forme et chaque couleur dessinée une seule fois dans un petit canevas hors écran.
       Colonnes : 4 formes « grain » (nuée) puis 4 formes « caillou » (Pli : cœur lumineux, bord brillant), chacune sous 8 angles,
       puis 1 halo dégradé. Lignes : 16 couleurs de la rampe (papier → or → cyan).
       Pendant la transformation, chaque caillou n'est qu'un drawImage, sans changement de matrice. ----- */
    var atlasCache = null;
    function prewarmAtlas() {
      try { spriteAtlas(hexRgb(getComputedStyle(root).getPropertyValue('--pli-back').trim(), [234, 223, 200]), Math.min(Math.min(vw(), global.innerHeight) < 520 ? 1.25 : 1.5, global.devicePixelRatio || 1)); } catch (e) { /* le dessin se fera sans préparation */ }
    }
    function spriteAtlas(paper, dpr) {
      var key = paper.join(',') + '|' + dpr;
      if (atlasCache && atlasCache.key === key) return atlasCache;
      var NS = 4, NR = 8, NCc = 16, cs = Math.ceil(24 * dpr), R0 = 10 * dpr, css = [];
      var cv = document.createElement('canvas'); cv.width = cs * (2 * NS * NR + 1); cv.height = cs * NCc;
      var c = cv.getContext('2d');
      function poly(sh, x, y, r, a) {
        var ca = Math.cos(a), sa = Math.sin(a);
        c.beginPath();
        for (var i = 0; i < sh.length; i++) { var px = x + (sh[i][0] * ca - sh[i][1] * sa) * r, py = y + (sh[i][0] * sa + sh[i][1] * ca) * r; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
        c.closePath();
      }
      function add(col, d) { return [Math.min(255, col[0] + d), Math.min(255, col[1] + d), Math.min(255, col[2] + d)]; }
      for (var row = 0; row < NCc; row++) {
        var u = row / (NCc - 1), g0 = RAMP[0][1];
        var col = u < PAPER_TO ? [lerp(paper[0], g0[0], u / PAPER_TO), lerp(paper[1], g0[1], u / PAPER_TO), lerp(paper[2], g0[2], u / PAPER_TO)] : ramp(u, false);
        var cy = row * cs + cs / 2;
        css.push(rgba(col, 1));
        for (var s = 0; s < NS; s++) for (var k = 0; k < NR; k++) {
          var sh = MORPH.grains[s].shape, a = k / NR * 6.2832;
          poly(sh, (s * NR + k) * cs + cs / 2, cy, R0, a); c.fillStyle = rgba(col, 1); c.fill();
          var x2 = ((NS + s) * NR + k) * cs + cs / 2;
          poly(sh, x2, cy, R0 * 0.94, a); c.fillStyle = rgba([col[0] * 0.78, col[1] * 0.78, col[2] * 0.78], 0.88); c.fill();
          c.lineWidth = 1.6 * dpr; c.strokeStyle = rgba(add(col, 50), 1); c.stroke();
          c.fillStyle = rgba(add(col, 70), 0.55); c.beginPath(); c.arc(x2 - R0 * 0.12, cy - R0 * 0.12, R0 * 0.32, 0, 6.2832); c.fill();
        }
        var hx = 2 * NS * NR * cs + cs / 2, gr = c.createRadialGradient(hx, cy, 0, hx, cy, cs / 2 - 1);
        gr.addColorStop(0, rgba(col, 0.9)); gr.addColorStop(0.45, rgba(col, 0.35)); gr.addColorStop(1, rgba(col, 0));
        c.fillStyle = gr; c.fillRect(hx - cs / 2, cy - cs / 2, cs, cs);
      }
      atlasCache = { key: key, cv: cv, cs: cs, nc: NCc, ns: NS, nr: NR, halo: 2 * NS * NR, css: css };
      return atlasCache;
    }
    /* ----- Mesure (debug 'fps' seulement) : durée de chaque image, part de chaque étape du dessin, longues tâches ----- */
    function debugSkip(k) { var m = debugOn() && /[?&]skip=([\w,]+)/.exec(global.location.search); return !!(m && m[1].split(',').indexOf(k) >= 0); }
    function debugOn() { return o.debug === 'fps' || o.debug === true || /[?&]debug=fps\b/.test((global.location && global.location.search) || ''); }
    function perfRun(dir, cv) {
      var P = global.__pliPerf = global.__pliPerf || { runs: [] }, R = { dir: dir, frames: [], parts: {}, long: 0, n: +cv.getAttribute('data-n') || 0 }, t0 = 0, last = 0, mark = 0, cur = null;
      var hud = document.getElementById('pli-perf-hud');
      if (!hud) { hud = h('div', { id: 'pli-perf-hud', 'aria-hidden': 'true' }); hud.style.cssText = 'position:fixed;left:6px;top:6px;z-index:2147483647;font:11px/1.35 monospace;background:rgba(0,0,0,.78);color:#7FFFD4;padding:4px 6px;border-radius:4px;pointer-events:none;white-space:pre'; document.body.appendChild(hud); }
      var obs = null;
      try { obs = new PerformanceObserver(function (l) { R.long += l.getEntries().length; }); obs.observe({ entryTypes: ['longtask'] }); } catch (e) { obs = null; }
      function q(a, f) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.min(b.length - 1, Math.floor(b.length * f))]; }
      return {
        setup: function (ms) { R.setupMs = +ms.toFixed(1); },
        begin: function (p) { var n = performance.now(); if (last) R.frames.push(n - last); last = n; t0 = mark = n; cur = { p: p }; },
        mark: function (k) { var n = performance.now(); R.parts[k] = (R.parts[k] || 0) + n - mark; mark = n; },
        end: function () {
          var f = R.frames, k = f.length, lastF = f[k - 1] || 0, avg = k ? f.reduce(function (a, b) { return a + b; }, 0) / k : 0;
          R.draw = (R.draw || 0) + performance.now() - t0;
          if (k % 6 === 0) hud.textContent = 'Pli ' + R.dir + '  ' + (lastF ? Math.round(1000 / lastF) : 0) + ' i/s (moy. ' + (avg ? Math.round(1000 / avg) : 0) + ')\nimage ' + lastF.toFixed(1) + ' ms · dessin ' + (R.draw / Math.max(1, k)).toFixed(1) + ' ms\n> 20 ms : ' + f.filter(function (x) { return x > 20; }).length + ' · > 33 ms : ' + f.filter(function (x) { return x > 33; }).length + '\ncailloux : ' + R.n + ' · longues tâches : ' + R.long;
        },
        done: function () {
          if (obs) obs.disconnect();
          var f = R.frames, avg = f.length ? f.reduce(function (a, b) { return a + b; }, 0) / f.length : 0;
          R.summary = { frames: f.length, fps: avg ? Math.round(10000 / avg) / 10 : 0, p50: +q(f, 0.5).toFixed(1), p95: +q(f, 0.95).toFixed(1), over20: f.filter(function (x) { return x > 20; }).length, over33: f.filter(function (x) { return x > 33; }).length, longtasks: R.long, pebbles: R.n, setupMs: R.setupMs, cut: +(cv.getAttribute('data-cut') || 0),
            drawMs: +(R.draw / Math.max(1, f.length + 1)).toFixed(2), parts: Object.keys(R.parts).reduce(function (a, k) { a[k] = +(R.parts[k] / Math.max(1, f.length + 1)).toFixed(2); return a; }, {}) };
          P.runs.push(R); log('perf', R.summary);
        }
      };
    }
    function cancelShatter() {
      var run = shatterRun;
      if (!run) return;
      shatterRun = null;
      run.stop();
      root.classList.add('pli-snap');
      setBody(null);
      requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('pli-snap'); }); });
      root.removeAttribute('data-shatter');
      bubble.classList.remove('pli-assembling');
      setDigital(!!(screen && screen.free && !bubble.hidden && run.dir === 'in'));   // interrompu : Pli garde la matière de ce qui reste à l'écran
    }
    // dir 'in' : la feuille A devient la tablette B ; 'out' : B redevient A. done() à l'arrivée (pour 'in' : quand l'interface prend le relais).
    function shatter(dir, A, B, done) {
      var setupT0 = performance.now();
      cancelShatter();
      if (!A || !B || !canShatter()) { if (done) done(); return 0; }
      var Tin = morphMs(), Tout = Math.round(Tin * OUT_RATE), T = dir === 'in' ? Tin : Tout, vwp = vw(), vhp = global.innerHeight;
      var D = displayBox(A, B);
      // le canevas couvre seulement la zone du voyage (moins de pixels à peindre)
      var bx0 = Math.min(A.left, A.hat ? A.hat.left : A.left, B.left, D.hat.left) - 60, by0 = Math.min(A.hat ? A.hat.top : A.top, B.top, D.hat.top) - 70;
      var bx1 = Math.max(A.left + A.width, B.left + B.width, D.hat.left + D.hat.width) + 60, by1 = Math.max(A.top + A.height, B.top + B.height) + 40;
      var box = { left: Math.max(0, Math.floor(bx0)), top: Math.max(0, Math.floor(by0)) };
      box.width = Math.min(vwp, Math.ceil(bx1)) - box.left; box.height = Math.min(vhp, Math.ceil(by1)) - box.top;
      var dpr = Math.min(Math.min(vwp, vhp) < 520 ? 1.25 : 1.5, global.devicePixelRatio || 1);   // canevas plafonné à 1,5 (1,25 sur téléphone) : à 2, la carte graphique a 4 fois plus de pixels à remplir
      var cv = h('canvas', { class: 'pli-shards pli-morph', 'aria-hidden': 'true' });
      cv.style.willChange = 'transform';
      cv.width = Math.max(1, Math.round(box.width * dpr)); cv.height = Math.max(1, Math.round(box.height * dpr));
      cv.style.left = box.left + 'px'; cv.style.top = box.top + 'px'; cv.style.width = box.width + 'px'; cv.style.height = box.height + 'px';
      var ctx = cv.getContext('2d');
      if (!ctx) { if (done) done(); return 0; }
      var cs = getComputedStyle(root), col = function (n, d) { return cs.getPropertyValue(n).trim() || d; };
      var paperC = hexRgb(col('--pli-back', ''), [234, 223, 200]), paperLo = hexRgb(col('--pli-back-lo', ''), [217, 203, 174]);
      var screenC = col('--pli-screen', '#0F1519'), screenHi = col('--pli-screen-hi', '#1D2C30'), glowC = hexRgb(col('--pli-glow', ''), [127, 227, 210]);
      // Budget de cailloux selon l'appareil (2 600 sur ordinateur, 900 sur petit écran ; × 0,65 sur un appareil modeste),
      // réduit encore en route si les images sont trop longues (voir adapt()). Moins de cailloux, un peu plus gros : le rendu reste dense.
      var small = Math.min(vwp, vhp) < 520, nav = global.navigator || {};
      var modest = (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) || (nav.deviceMemory && nav.deviceMemory <= 4);
      var lim = small ? MORPH_SMALL : MORPH_MAX, NG = Math.min(MORPH.grains.length, Math.round(lim.grain * (modest ? 0.65 : 1))), gk = (small ? 1.15 : 1.1) * (modest ? 1.1 : 1);
      var SP = spriteAtlas(paperC, dpr), CS = SP.cs, NC = SP.nc;
      // le flux : tous les cailloux suivent la même grande courbe, chacun avec sa petite variation
      var cA = [A.left + A.width / 2, A.top + A.height / 2], cD = [D.left + D.width / 2, D.top + D.height / 2];
      var V = [cD[0] - cA[0], cD[1] - cA[1]], VL = Math.sqrt(V[0] * V[0] + V[1] * V[1]) || 1, N = [-V[1] / VL, V[0] / VL];
      if (N[1] > 0) N = [-N[0], -N[1]];   // la courbe monte d'abord : le flux s'élève au-dessus de Pli
      var P = [];
      var LB = A.vb ? A : bodyBox();   // les membres partent de leur place sur le dessin de Pli, même quand la feuille est ouverte (les jambes restent visibles)
      // les cailloux de Pli (page, chapeau, yeux, membres) : ils quittent leur place, tournent un instant au-dessus de lui
      // et reviennent au même endroit, où ils refont Pli en appareil (Pli ne grandit pas et ne se déplace pas)
      MORPH.peb.forEach(function (g) {
        if (g.k >= lim[g.kind]) return;
        var sb = g.kind === 'page' || g.kind === 'limb' ? A : (A[g.kind] || A);
        var S = g.vb ? LB.vb(g.vb[0], g.vb[1]) : at(sb, g.s, A.mir);
        var ux = S[0] - cA[0], uy = S[1] - cA[1], n = Math.sqrt(ux * ux + uy * uy) || 1;
        var lift = 26 + g.burst * 2.4;   // 38 à 50 px : un tourbillon court, autour de Pli
        // départ : le coin corné se défait le premier, puis la page, le chapeau, les membres
        var d0 = g.kind === 'page' ? Math.min(1, Math.sqrt(Math.pow(1 - g.s[0], 2) + g.s[1] * g.s[1]) / 1.3) : g.kind === 'hat' ? 0.1 + g.s[1] * 0.3 : g.kind === 'limb' ? 0.2 + g.j * 0.3 : 0.55;
        P.push({ g: g, sx: S[0], sy: S[1], bx: ux / n * g.burst, by: uy / n * g.burst - 4,
          c1x: S[0] + ux / n * (14 + g.burst * 1.6) + g.wob * 18, c1y: S[1] - lift + uy / n * 6,
          c2x: S[0] + ux / n * (8 + g.burst) - g.wob * 12, c2y: S[1] - lift * 0.55,
          td: 0.03 + d0 * 0.08 + g.j * 0.05, ta: 0.22 + g.j2 * 0.1, sq: g.size * Math.min(1.4, Math.max(0.85, A.height / 56)), sh: g.k % SP.ns, eyes: g.kind === 'eyes' });
      });
      // La nuée (storyboard) : départs et arrivées triés selon 0,55·x + 0,45·y dans leur boîte, le i-ème départ va à la i-ème arrivée.
      // Départ : bords de la feuille d'abord ; arrivée : contour de l'écran d'abord, puis vers le centre. Un bruit stable de ± 25 %
      // sur chaque instant casse les bandes régulières. Vol d'au moins 0,9 s. Données en Float32Array : rien n'est créé à chaque image.
      var srcG = MORPH.grains.slice(0, NG);
      var tgtG = srcG.map(function (g) {
        var d = g.edge != null ? edgePoint(D, g.edge) : g.d;
        return { d: d, dt: g.edge != null ? 0 : Math.min(1, 2 * Math.min(d[0], 1 - d[0], d[1], 1 - d[1])) };
      });
      var key = function (x, y) { return 0.55 * x + 0.45 * y; };
      var sOrd = srcG.slice().sort(function (a, b) { return key(A.mir ? 1 - a.s[0] : a.s[0], a.s[1]) - key(A.mir ? 1 - b.s[0] : b.s[0], b.s[1]); });
      tgtG.sort(function (a, b) { return key(a.d[0], a.d[1]) - key(b.d[0], b.d[1]); });
      var F = function () { return new Float32Array(NG); };
      var Gsx = F(), Gsy = F(), Gex = F(), Gey = F(), G1x = F(), G1y = F(), G2x = F(), G2y = F(), Gtd = F(), Gta = F(), Gsz = F(), Grot = F(), Gspin = F(), Gph = F(), Gdx = F(), Gdy = F(), Grc = F(), Gcut = F();
      var Gsh = new Uint8Array(NG), Ghalo = new Uint8Array(NG), sw0 = Math.min(170, Math.max(60, VL * 0.3)), cxD = D.left + D.width / 2, cyD = D.top + D.height / 2;
      sOrd.forEach(function (g, i) {
        var t = tgtG[i], S = at(A, g.s, A.mir), E = at(D, t.d, false), jw = g.wob + 0.5;
        var sw = sw0 * (1 + g.arc * 0.7), lane = g.wob * 30;   // arc commun d'environ 170 px ± 35 %, couloir propre à chaque caillou
        var td = 0.03 + 0.15 * g.sd * (0.75 + 0.5 * g.j) + 0.012 * (g.j2 - 0.5);
        var ta = Math.max(td + 0.25, 0.44 + 0.04 * (jw - 0.5) + 0.3 * t.dt * (0.75 + 0.5 * jw));
        Gsx[i] = S[0]; Gsy[i] = S[1]; Gex[i] = E[0]; Gey[i] = E[1];
        G1x[i] = lerp(S[0], E[0], 0.3) + N[0] * (sw + lane); G1y[i] = lerp(S[1], E[1], 0.3) + N[1] * (sw + lane) - 12;
        G2x[i] = lerp(S[0], E[0], 0.72) + N[0] * (sw * 0.4 + lane * 0.5); G2y[i] = lerp(S[1], E[1], 0.72) + N[1] * (sw * 0.4 + lane * 0.5) - 6;
        var ddx = E[0] - G2x[i], ddy = E[1] - G2y[i], dl = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
        Gdx[i] = ddx / dl; Gdy[i] = ddy / dl;   // sens de l'arrivée : le caillou dépasse un peu sa place et s'y pose (≤ 4 px)
        Gtd[i] = td; Gta[i] = ta; Gsz[i] = g.size * gk; Grot[i] = g.rot; Gspin[i] = g.spin; Gph[i] = g.j * 6.2832;
        Gsh[i] = g.k % SP.ns; Ghalo[i] = g.halo ? 1 : 0; Gcut[i] = g.j2;
        // seuil de recouvrement par l'anneau de la plaque : 0 au bord, 1 au centre
        Grc[i] = 1 - Math.min(1, Math.max(Math.abs(E[0] - cxD) / (D.width / 2 || 1), Math.abs(E[1] - cyD) / (D.height / 2 || 1)));
      });
      // l'anneau de la plaque commence quand 85 % des cailloux sont posés, et dure ≈ 0,4 s
      var taS = Array.from(Gta).sort(function (a, b) { return a - b; });
      var ringA = Math.min(0.74, taS.length ? taS[Math.floor(taS.length * 0.85)] : 0.72), ringW = Math.max(0.09, 400 / Tin);
      // la poussière fine suit la nuée vers le panneau, un peu en retard
      var DU = NG ? MORPH.dust.filter(function (d) { return d.k < lim.dust; }).map(function (d) { return { d: d, i: (d.lead * 31) % NG }; }) : [];
      cv.setAttribute('data-n', String(P.length + NG)); cv.setAttribute('data-dust', String(DU.length)); cv.setAttribute('data-grain', String(NG));
      function easeIO(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
      function panelPath(R, fxp, fyp) {
        ctx.beginPath(); ctx.moveTo(R.left, R.top); ctx.lineTo(R.left + R.width - fxp, R.top); ctx.lineTo(R.left + R.width, R.top + fyp);
        ctx.lineTo(R.left + R.width, R.top + R.height); ctx.lineTo(R.left, R.top + R.height); ctx.closePath();
      }
      // un sprite de l'atlas, centré en (x, y), de rayon r (px) ; la forme est prise sous l'angle le plus proche de rot (8 angles) :
      // une seule copie d'image, ni tracé ni changement de matrice
      var NR = SP.nr, TAU = 6.2832;
      function sprite(shapeCol, row, x, y, r, rot) {
        var s = r * 1.2, col = shapeCol < 0 ? SP.halo : shapeCol * NR + ((Math.floor(((rot % TAU) + TAU) % TAU / TAU * NR + 0.5)) % NR);
        ctx.drawImage(SP.cv, col * CS, row * CS, CS, CS, x - s, y - s, 2 * s, 2 * s);
      }
      function colorRow(u) { return Math.max(0, Math.min(NC - 1, Math.round(u * (NC - 1)))); }
      var perf = debugOn() ? perfRun(dir, cv) : null, skipFade = debugSkip('fade'), skipGrains = debugSkip('grains'), skipHalo = debugSkip('halo'), skipPeb = debugSkip('pebbles'), skipBody = debugSkip('body');
      function mk(k) { if (perf) perf.mark(k); }
      function draw(p) {
        var Tc = run.T, ts = performance.now() / 1000;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        // un léger sillage : l'image précédente s'efface à moitié au lieu de disparaître (pas de traînée tracée caillou par caillou)
        ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(0,0,0,.42)';
        if (skipFade) ctx.clearRect(0, 0, cv.width, cv.height); else ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.globalCompositeOperation = 'source-over';
        ctx.setTransform(dpr, 0, 0, dpr, -box.left * dpr, -box.top * dpr);
        var hw = Math.max(0.05, 200 / Tc), q = smoother((p - 0.86) / 0.1), hand = 1 - smooth((p - (1 - hw)) / hw);
        var ew = Math.min(0.08, 220 / Tc), edgeIn = smooth(p / ew);   // ni apparition ni disparition en une image aux deux bouts
        var R = lerpRect(D, B, q), fxp = lerp(D.fx * D.width, B.fx * B.width, q), fyp = lerp(D.fy * D.height, B.fy * B.height, q);
        mk('clear');
        // 1. la plaque sombre : elle se révèle en anneau, du bord vers le centre, quand 85 % des cailloux sont posés ;
        // au retour, le même anneau rouvre un trou du centre vers les bords.
        var rv = smoother((p - ringA) / ringW), cxm = R.left + R.width / 2, cym = R.top + R.height / 2;
        var ix = R.width * 0.5 * (1 - rv), iy = R.height * 0.5 * (1 - rv);
        var surf = smooth((p - ringA + 0.03) / 0.06) * hand;
        if (surf > 0) {
          ctx.globalAlpha = surf;
          ctx.save();
          ctx.beginPath(); ctx.rect(R.left - 2, R.top - 2, R.width + 4, R.height + 4); ctx.rect(cxm - ix, cym - iy, 2 * ix, 2 * iy); ctx.clip('evenodd');
          ctx.globalAlpha = hand;   // plaque opaque : la page ne transparaît pas sous l'écran
          panelPath(R, fxp, fyp); ctx.fillStyle = screenC; ctx.fill();
          ctx.restore(); ctx.globalAlpha = surf;
          panelPath(R, fxp, fyp); ctx.lineWidth = 1.2; ctx.strokeStyle = rgba(GREEN, 0.75 * rv); ctx.stroke();
          // le rabat du coin reste papier
          ctx.beginPath(); ctx.moveTo(R.left + R.width - fxp, R.top); ctx.lineTo(R.left + R.width - fxp, R.top + fyp); ctx.lineTo(R.left + R.width, R.top + fyp); ctx.closePath();
          ctx.fillStyle = rgba(paperC, 1); ctx.fill(); ctx.strokeStyle = rgba(paperLo, 1); ctx.lineWidth = 0.8; ctx.stroke();
          // 2. les racines électroniques poussent depuis les bords, puis restent à 30 % (comme dans l'écran allumé).
          // Lueur sans shadowBlur : un trait large et pâle sous le trait fin.
          var c0 = ringA + 0.02, cfade = 1 - 0.7 * smooth((p - c0 - 0.13) / 0.06);
          if (p > c0) {
            ctx.lineCap = 'round';
            for (var k = 0; k < MORPH.circ.length; k++) {
              var f = smooth((p - c0 - k * 0.006) / 0.1);
              if (f <= 0) continue;
              var c = MORPH.circ[k], len = 0, i;
              for (i = 1; i < c.length; i++) len += Math.abs(c[i][0] - c[i - 1][0]) * R.width + Math.abs(c[i][1] - c[i - 1][1]) * R.height;
              for (var pass = 0; pass < 2; pass++) {
                var left = len * f, x0 = R.left + c[0][0] * R.width, y0 = R.top + c[0][1] * R.height;
                ctx.beginPath(); ctx.moveTo(x0, y0);
                for (i = 1; i < c.length && left > 0; i++) {
                  var x1 = R.left + c[i][0] * R.width, y1 = R.top + c[i][1] * R.height, l = Math.abs(x1 - x0) + Math.abs(y1 - y0), t = Math.min(1, left / (l || 1));
                  ctx.lineTo(lerp(x0, x1, t), lerp(y0, y1, t)); left -= l; x0 = x1; y0 = y1;
                }
                ctx.lineWidth = pass ? 2.2 : 6.5; ctx.strokeStyle = rgba(GREEN, (pass ? 0.7 : 0.16) * cfade * surf); ctx.stroke();
              }
              if (f >= 1) { var e = c[c.length - 1]; ctx.beginPath(); ctx.arc(R.left + e[0] * R.width, R.top + e[1] * R.height, 1.6, 0, 6.2832); ctx.fillStyle = rgba(GREEN, cfade * surf); ctx.fill(); }
            }
          }
          // 3. l'écran s'active : une lumière douce le parcourt de haut en bas
          var s0 = ringA + 0.09;
          if (p > s0 && p < s0 + 0.12) {
            var sp = (p - s0) / 0.1, y = R.top - R.height * 0.3 + sp * R.height * 1.6, bell = Math.sin(Math.PI * clamp01(sp));
            ctx.save(); panelPath(R, fxp, fyp); ctx.clip();
            var band = ctx.createLinearGradient(0, y - R.height * 0.3, 0, y + R.height * 0.3);
            band.addColorStop(0, rgba(glowC, 0)); band.addColorStop(0.5, rgba(glowC, 0.38 * bell)); band.addColorStop(1, rgba(glowC, 0));
            ctx.fillStyle = band; ctx.fillRect(R.left, R.top, R.width, R.height); ctx.restore();
          }
          ctx.globalAlpha = 1;
        }
        mk('plaque');
        // 4. la nuée : papier → or en 18 % du vol, or → cyan jusqu'à 85 % (atlas de couleurs ; au retour, l'inverse) ;
        // un sur quatre porte un halo. Posés, ils respirent (1 à 2 px) jusqu'à l'anneau, qui les efface en fondu.
        var cutNow = run.cut ? performance.now() - run.cut.at : 0, cutF = run.cut ? clamp01(cutNow / 150) : 0;
        var keepPrev = run.cut ? Math.pow(0.6, run.cut.level - 1) : 1, keep = run.cut ? Math.pow(0.6, run.cut.level) : 1, grow = 1 + 0.15 * ((run.cut ? run.cut.level - 1 : 0) + cutF * (run.cut ? 1 : 0));
        var settleW = 300 / Tc;
        for (var gi = 0; gi < (skipGrains ? 0 : NG); gi++) {
          var cj = Gcut[gi], cutA = 1;
          if (cj >= keep) { if (cj >= keepPrev || cutF >= 1) continue; cutA = 1 - cutF; }   // réduction en route : ils s'effacent en 150 ms
          var td = Gtd[gi], ta = Gta[gi];
          var vis = smooth((p - td + 0.06) / 0.06) * edgeIn * cutA;
          if (vis <= 0.01) continue;
          var covA = 1 - smooth((rv - Grc[gi] * 0.55) / 0.45);
          if (covA <= 0.01) continue;
          var u = clamp01((p - td) / (ta - td)), x, y;
          if (u <= 0) { x = Gsx[gi]; y = Gsy[gi]; }
          else {
            var e = easeIO(u), m = 1 - e, a = m * m * m, b = 3 * m * m * e, cc = 3 * m * e * e, d = e * e * e;
            x = a * Gsx[gi] + b * G1x[gi] + cc * G2x[gi] + d * Gex[gi]; y = a * Gsy[gi] + b * G1y[gi] + cc * G2y[gi] + d * Gey[gi];
            if (u >= 1) {
              var st = (p - ta) / settleW;
              if (st < 1) { var ov = 3.6 * Math.sin(Math.PI * st) * (1 - st); x += Gdx[gi] * ov; y += Gdy[gi] * ov; }
              else { var br = smooth((st - 1) / 0.5); x += 1.3 * br * Math.sin(Gph[gi] + ts * 5.2); y += 1.3 * br * Math.cos(Gph[gi] * 1.3 + ts * 4.4); }
            }
          }
          var r = (1 + 0.35 * Math.sin(Math.PI * u)) * Gsz[gi] * grow, row = colorRow(u), al = vis * covA;   // grossit jusqu'à × 1,35 à mi-vol (cloche)
          if (Ghalo[gi] && !skipHalo) { ctx.globalAlpha = al * 0.3; sprite(-1, row, x, y, r * 2.2, 0); }
          ctx.globalAlpha = al * 0.92; sprite(Gsh[gi], row, x, y, r, Grot[gi] + Gspin[gi] * u);
        }
        ctx.setTransform(dpr, 0, 0, dpr, -box.left * dpr, -box.top * dpr);
        ctx.globalAlpha = 1;
        mk('grains');
        // 5. la poussière fine, dans le sillage des cailloux
        for (var di = 0; di < DU.length; di++) {
          var xd = DU[di], li = xd.i, span = Gta[li] - Gtd[li], ud = clamp01((p - Gtd[li] - xd.d.lag * span) / span);
          var ad = Math.min(smooth(ud / 0.12), smooth((1 - ud) / 0.2)) * edgeIn;
          if (ad <= 0.02 || Gcut[li] >= keep) continue;
          var ed = easeIO(ud), md = 1 - ed, px = md * md * md * Gsx[li] + 3 * md * md * ed * G1x[li] + 3 * md * ed * ed * G2x[li] + ed * ed * ed * Gex[li], py = md * md * md * Gsy[li] + 3 * md * md * ed * G1y[li] + 3 * md * ed * ed * G2y[li] + ed * ed * ed * Gey[li];
          ctx.globalAlpha = 0.6 * ad; ctx.fillStyle = SP.css[colorRow(ud)];
          ctx.fillRect(px + xd.d.off[0] * (1 - ud * 0.6), py + xd.d.off[1] * (1 - ud * 0.6), xd.d.size, xd.d.size);
        }
        ctx.globalAlpha = 1;
        mk('dust');
        // 6. les cailloux de Pli (atlas « caillou » : cœur lumineux, bord brillant) ; ils se fondent dans l'appareil à leur retour
        var fuse = 1 - smooth((p - 0.3) / 0.08);
        for (var pi = 0; pi < (skipPeb ? 0 : P.length); pi++) {
          var it = P[pi], g = it.g;
          var alpha = smooth((p - g.j * 0.02) / 0.05) * fuse * edgeIn;
          if (alpha <= 0.01) continue;
          var up = clamp01((p - it.td) / (it.ta - it.td)), ep = easeIO(up), loosen = smooth((p - (it.td - 0.05)) / 0.05), xp, yp, rowp;
          if (up <= 0) {   // encore sur la feuille : couleur papier qui se met à luire, il se détache doucement
            xp = it.sx + it.bx * 0.3 * loosen; yp = it.sy + it.by * 0.3 * loosen;
            if (it.eyes && loosen < 0.5) {   // les yeux sont d'encre : un petit point sombre, tant qu'il ne luit pas
              ctx.globalAlpha = alpha; ctx.fillStyle = '#1C1C1C'; ctx.beginPath(); ctx.arc(xp, yp, it.sq * 0.8, 0, 6.2832); ctx.fill(); continue;
            }
            rowp = colorRow(PAPER_TO * loosen * 0.85);
          } else {
            var mp = 1 - ep; xp = mp * mp * mp * it.sx + 3 * mp * mp * ep * it.c1x + 3 * mp * ep * ep * it.c2x + ep * ep * ep * it.sx; yp = mp * mp * mp * it.sy + 3 * mp * mp * ep * it.c1y + 3 * mp * ep * ep * it.c2y + ep * ep * ep * it.sy;
            rowp = colorRow(ep);
          }
          var glow = up <= 0 ? 0.25 + loosen * 0.75 : 1, sz = it.sq * (up > 0 && up < 1 ? 1 + Math.sin(Math.PI * up) * 0.15 : 1);
          if (glow > 0.3) { ctx.globalAlpha = alpha * 0.22 * glow * g.lum; sprite(-1, rowp, xp, yp, sz * 1.8, 0); }
          ctx.globalAlpha = alpha * (0.82 + 0.18 * g.lum); sprite(SP.ns + it.sh, rowp, xp, yp, sz, g.rot + g.spin * ep);
        }
        ctx.setTransform(dpr, 0, 0, dpr, -box.left * dpr, -box.top * dpr);
        ctx.globalAlpha = 1;
        mk('pebbles');
        // Pli suit la même ligne de temps : la feuille se défait, la matière change sous les cailloux, l'appareil se refait
        setDigital(p >= SWAP); if (!skipBody) setBody(bodyAt(p));
        if (run.dir === 'in' && p >= 0.36 && !run.posed) { run.posed = true; setState('display'); }   // refait : il présente le panneau qui se construit
      }
      var run = { dir: dir, T: T, raf: 0, timer: null, clock: 0, last: 0, start: 0, done: done || null, handed: false, layer: cv, ghost: null, cut: null, ft: [] };
      run.p = function () { var f = run.clock / run.T; return clamp01(run.dir === 'in' ? f : 1 - f); };
      // L'horloge de la transformation avance image par image, par pas bornés à 50 ms : une image lente ralentit un instant au lieu
      // de faire sauter les cailloux, et un onglet qui revient ne « rattrape » pas d'un coup. Sur un appareil très lent, le pas monte
      // à 250 ms passé 1,25 fois la durée prévue, pour que la transformation ne s'éternise pas.
      run.tick = function (now) {
        if (!run.last) { run.last = now; run.start = now - run.clock; return 0; }   // la préparation ne compte pas : l'horloge part à la première image
        var gap = now - run.last, step = gap > 250 && document.hidden ? 16.7 : gap; run.last = now;
        run.clock = Math.min(run.T, run.clock + Math.min(step, now - run.start > run.T * 1.25 ? 250 : 50));
        return gap;
      };
      run.stop = function () {
        cancelAnimationFrame(run.raf); clearTimeout(run.timer);
        if (cv.parentNode) cv.parentNode.removeChild(cv);
        if (run.ghost && run.ghost.parentNode) run.ghost.parentNode.removeChild(run.ghost);
      };
      // demi-tour : la même ligne de temps, parcourue dans l'autre sens à partir du point atteint
      run.flip = function (newDone) {
        var p = run.p();
        run.dir = 'out'; run.T = Tout; run.clock = (1 - p) * Tout; run.start = performance.now() - run.clock; run.done = newDone || null;
        root.setAttribute('data-shatter', 'out'); bubble.classList.remove('pli-assembling');
        armSafety();
        log('shatter', 'flip');
        return Math.round(p * Tout);
      };
      function finish() {
        if (shatterRun !== run) return;
        shatterRun = null;
        var reverse = run.dir === 'out', cb = run.done;
        if (!reverse && !run.handed) { run.handed = true; if (cb) cb(); cb = null; }
        run.stop();
        if (perf) perf.done();
        root.removeAttribute('data-shatter');
        root.classList.add('pli-snap'); setBody(null); setDigital(!reverse);
        requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('pli-snap'); }); });
        if (reverse && cb) cb();
      }
      // onglet en arrière-plan : requestAnimationFrame s'arrête, la minuterie termine proprement ; si les images arrivent encore,
      // la transformation est seulement ralentie et la minuterie attend
      function armSafety() { clearTimeout(run.timer); run.timer = setTimeout(safety, run.T - run.clock + 250); }
      function safety() { if (shatterRun !== run) return; if (!document.hidden && performance.now() - run.last < 2000) armSafety(); else finish(); }
      // Réduction en route : toutes les 300 ms (deux fois au plus), si le p90 de la durée d'image dépasse 18 ms,
      // 40 % des cailloux s'effacent en 150 ms et les autres grossissent un peu (aucun saut visible)
      function adapt(gap, now) {
        if (!gap || !run.ft || (run.cut && run.cut.level >= 2) || now - run.start < 200) return;   // 200 ms de grâce : la première image envoie l'atlas à la carte graphique
        run.ft.push(gap);
        var waited = now - (run.cut ? run.cut.at : run.start), sorted = run.ft.slice().sort(function (a, b) { return a - b; });
        var veryslow = run.ft.length >= 3 && sorted[run.ft.length >> 1] > 50;   // appareil très lent : décider sans attendre 6 images
        if (!veryslow && (waited < 300 || run.ft.length < 6)) return;
        var p90 = sorted[Math.floor(sorted.length * 0.9)];
        run.ft = [];
        if (p90 > 18) { run.cut = { level: (run.cut ? run.cut.level : 0) + 1, at: now }; cv.setAttribute('data-cut', String(run.cut.level)); log('shatter', 'reduce ' + run.cut.level); }
      }
      function frame() {
        if (shatterRun !== run) return;
        var now = performance.now(), gap = run.tick(now), p = run.p();
        adapt(gap, now);
        if (perf) perf.begin(p);
        draw(p);
        if (perf) { mk('dom'); perf.end(); }
        if (run.dir === 'in' && p >= 1 - Math.max(0.05, 200 / run.T) && !run.handed) {
          // la vraie interface prend le relais sous le dessin, qui s'efface
          run.handed = true;
          var cb = run.done; run.done = null;
          if (cb) cb();
          if (!bubble.hidden) crtAnim(screen && screen.free ? screen.node : bubble, true, 220);   // allumage vertical de l'image, sans fondu (tube cathodique) ; la plaque est déjà là
        }
        if ((run.dir === 'in' && p >= 1) || (run.dir === 'out' && p <= 0)) { finish(); return; }
        run.raf = requestAnimationFrame(frame);
      }
      // au retour, l'interface s'éteint doucement pendant que le dessin de l'écran la remplace
      if (dir === 'out' && !bubble.hidden && bubble.parentNode) {
        var g = bubble.cloneNode(true);
        g.removeAttribute('id'); g.classList.add('pli-ghost'); g.setAttribute('aria-hidden', 'true'); g.setAttribute('inert', '');
        Array.prototype.forEach.call(g.querySelectorAll('[id]'), function (e) { e.removeAttribute('id'); });
        Array.prototype.forEach.call(g.querySelectorAll('video,.pli-particles'), function (e) { e.parentNode.removeChild(e); });
        g.style.animation = 'none';
        if (bubble.hasAttribute('data-free')) Array.prototype.forEach.call(g.querySelectorAll('.pli-screen'), function (e) { e.style.visibility = 'hidden'; });   // l'image est déjà repliée : seule la plaque reste
        bubble.parentNode.insertBefore(g, bubble.nextSibling);
        var gd = Math.max(200, Math.round(T * 0.05));   // fondu enchaîné d'au moins 200 ms avec la plaque dessinée
        if (g.animate) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: gd, easing: 'ease-in', fill: 'forwards' });
        run.ghost = g;
        setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, gd + 80);
      }
      run.start = performance.now(); run.last = 0;
      if (perf) perf.setup(run.start - setupT0);
      // Mesure seulement : rejoue la ligne de temps image par image (pas de 16,7 ms) et rend la plus grande part de pixels
      // qui change d'une image à l'autre (une coupe sèche se voit comme un pic).
      if (perf) global.__pliPerf.scrub = function (from, to) {
        cancelAnimationFrame(run.raf); clearTimeout(run.timer);
        var step = (to > from ? 1 : -1) * 16.7 / run.T, prev = null, worst = 0, at = from, n = 0;
        var sm = document.createElement('canvas'), W = sm.width = Math.max(1, Math.round(cv.width / 4)), H = sm.height = Math.max(1, Math.round(cv.height / 4)), sx = sm.getContext('2d', { willReadFrequently: true });
        for (var pp = from; step > 0 ? pp <= to + 1e-9 : pp >= to - 1e-9; pp += step) {
          draw(clamp01(pp));
          sx.clearRect(0, 0, W, H); sx.drawImage(cv, 0, 0, W, H);   // copie réduite : on ne relit jamais le grand canevas
          var d = sx.getImageData(0, 0, W, H).data;
          if (prev) {
            var ch = 0, tot = 0;
            for (var i = 0; i < d.length; i += 4) { tot++; if (Math.abs(d[i] - prev[i]) + Math.abs(d[i + 1] - prev[i + 1]) + Math.abs(d[i + 2] - prev[i + 2]) + Math.abs(d[i + 3] - prev[i + 3]) > 96) ch++; }
            var fr = ch / tot; n++; if (fr > worst) { worst = fr; at = pp; }
          }
          prev = d;
        }
        run.raf = requestAnimationFrame(frame); armSafety();
        return { worst: +worst.toFixed(3), at: +at.toFixed(3), frames: n };
      };
      if (dir === 'in') setState('ready');   // il se ramasse avant de se défaire
      root.appendChild(cv);
      root.setAttribute('data-shatter', dir);
      shatterRun = run;
      draw(dir === 'in' ? 0 : 1);
      run.raf = requestAnimationFrame(frame);
      armSafety();
      log('shatter', dir);
      return T;
    }
    // Fermer : la tablette se défait en cailloux qui refont Pli ; une feuille de papier, elle, se replie.
    function foldOrShatter() {
      if (shatterRun && shatterRun.dir === 'out') return Math.round(shatterRun.p() * shatterRun.T);
      var wasTablet = tablet;
      tablet = false;
      if (shatterRun) return shatterRun.flip();          // fermé en route : les cailloux font demi-tour d'où ils sont
      if (wasTablet && !bubble.hidden && canShatter() && isDigital()) {
        var B = sheetBox();
        if (B) return shatter('out', bodyBox(), B);
      }
      setDigital(false);
      foldAway();
      return 0;
    }
    // Pose l'écran dans sa taille finale, sans animation (mesure, puis place la bulle).
    /* ===== Panneau vidéo : un objet séparé, posé dans un espace vide de la page, que Pli (devenu appareil) présente de la main =====
       Largeur : au plus 30 % de la page sur grand écran (560 px au plus), adaptée à la place trouvée.
       Position : la place sans texte ni contrôle la plus proche de Pli. S'il n'y en a pas (téléphone) : feuille modale centrée. */
    var FREE_SEL = 'h1,h2,h3,h4,h5,h6,p,li,img,video,iframe,button,input,select,textarea,table,pre,figure,label,a,figcaption,summary,blockquote';
    function freeWidth() {
      var V = vw(), H = global.innerHeight;
      return Math.max(Math.min(240, V - 16), Math.round(Math.min(0.3 * V, 560, (H - 200) * 1.56, V - 16)));   // ≤ 30 % de la largeur, sans dépasser la hauteur
    }
    // Les obstacles : tout ce qui porte du texte ou un contrôle, tel qu'il est affiché (hors Pli et hors scripts)
    function obstacles() {
      var out = [], V = vw(), H = global.innerHeight, els = document.body.querySelectorAll('*');
      for (var i = 0; i < els.length; i++) {
        var el = els[i], tag = el.tagName;
        if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(tag) || root.contains(el)) continue;
        var text = false;
        for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) { text = true; break; }
        if (!text && !/^(IMG|VIDEO|IFRAME|CANVAS|SVG|INPUT|SELECT|TEXTAREA|BUTTON)$/.test(tag)) continue;
        if (!text && el.closest && el.closest('[aria-hidden="true"]')) continue;   // image décorative ; un texte visible compte, même caché aux lecteurs d'écran
        var r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > V) continue;
        // invisible (opacité 0, visibility:hidden, display:none d'un parent) : ne cache rien, la place est libre
        // (ex. les salles inactives d'une page en calques superposés)
        if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        out.push(r);
      }
      return out;
    }
    function hits(obst, L, T, w, h) {   // nombre d'obstacles touchés (avec une marge de 6 px)
      var n = 0;
      for (var j = 0; j < obst.length; j++) {
        var r = obst[j];
        if (L < r.right + 6 && L + w > r.left - 6 && T < r.bottom + 6 && T + h > r.top - 6) n++;
      }
      return n;
    }
    function coveredArea(obst, L, T, w, h) {   // surface de texte cachée (px²), pour le repli quand aucune place n'est vide
      var a = 0;
      for (var j = 0; j < obst.length; j++) {
        var r = obst[j], ox = Math.min(L + w, r.right) - Math.max(L, r.left), oy = Math.min(T + h, r.bottom) - Math.max(T, r.top);
        if (ox > 0 && oy > 0) a += ox * oy;
      }
      return a;
    }
    // La place libre : la plus grande largeur (≤ w, ≥ 240 px) qui tient dans une zone sans texte ni contrôle, la plus proche de Pli :
    // à côté de lui, du côté du centre de l'écran, posée au sol comme lui. Pli lui-même compte comme un obstacle (le panneau ne le cache jamais).
    // Rien ne tient : null (feuille modale).
    function freeRect(w, h) {
      var V = vw(), H = global.innerHeight, aspect = w / h, bottom = H - 8;
      var obst = obstacles(), pc = posX == null ? V - 46 : posX + charW() / 2;
      var lr = launcher.getBoundingClientRect();
      if (lr.width) obst.push({ left: lr.left - 12, right: lr.right + 12, top: lr.top - 34, bottom: lr.bottom });   // Pli, son chapeau et sa main levée
      var PAD = 10, minW = Math.min(w, 240), step = Math.max(8, Math.round(w * 0.05)), best = null;
      for (var cw = w; cw >= minW && !best; cw -= step) {
        var ch = Math.round(cw / aspect);
        if (ch + 2 * PAD > bottom - 16 || cw > V - 16) continue;
        var tx = pc + (pc > V / 2 ? -1 : 1) * (cw / 2 + 50), ty = bottom - ch / 2;   // à côté de Pli, au sol comme lui
        for (var iy = 0; iy <= 16; iy++) for (var ix = 0; ix <= 24; ix++) {
          var L = 8 + (V - cw - 16) * ix / 24, T = PAD + 8 + (bottom - ch - 2 * PAD - 8) * iy / 16;
          if (hits(obst, L, T - PAD, cw, ch + 2 * PAD)) continue;
          var d = Math.abs(L + cw / 2 - tx) + 0.8 * Math.abs(T + ch / 2 - ty);
          if (!best || d < best.d) best = { left: L, top: T, width: cw, height: ch, d: d, free: true };
        }
      }
      return best;
    }
    // Feuille modale (petit écran sans place vide) : centrée, dans l'écran, au-dessus de Pli,
    // à la hauteur qui cache le moins de contenu ; la page reste utilisable autour (aucun voile qui bloque).
    function modalRect(aspect) {
      var V = vw(), H = global.innerHeight, bottom = H - 120;
      var w = Math.min(V - 16, 560), hh = Math.round(w / aspect);
      if (hh > bottom - 16) { hh = bottom - 16; w = Math.round(hh * aspect); }
      var L = Math.round((V - w) / 2), obst = obstacles(), best = null;
      for (var i = 0; i <= 8; i++) {
        var T = Math.round(8 + (bottom - hh - 8) * i / 8), a = coveredArea(obst, L, T, w, hh);
        if (!best || a < best.a - 1) best = { left: L, top: T, width: w, height: hh, a: a };
      }
      best.modal = true;
      return best;
    }
    // Pose le panneau sur sa place (coordonnées converties dans le porteur, qui se déplace avec Pli).
    // Le contenu s'adapte à la place trouvée : largeur imposée, hauteur mesurée.
    function placeFree(sc) {
      var car = bubble.offsetParent, sheet = sheetEl();
      if (!car || !sc.size || !sheet) return;
      bubble.setAttribute('data-free', ''); root.setAttribute('data-screen-free', '');
      var f = freeRect(sc.size.w, sc.size.h) || modalRect(sc.size.w / sc.size.h);
      bubble.setAttribute('data-free', f.modal ? 'modal' : '');
      sheet.classList.add('pli-measuring');
      sheet.style.width = f.width + 'px'; sheet.style.height = 'auto';
      var hgt = Math.min(sheet.offsetHeight, Math.max(140, global.innerHeight - 8 - f.top));   // jamais plus bas que l'écran
      sheet.style.height = hgt + 'px'; f.height = hgt;
      void sheet.offsetWidth; sheet.classList.remove('pli-measuring');
      sc.size = { w: f.width, h: hgt };
      sc.box = f;
      pinFree(sc);
      sc.overlap = hits(obstacles(), f.left, f.top, f.width, f.height);
    }
    // Recale le panneau sur sa place dans la page (après une marche de Pli, qui déplace le porteur)
    function pinFree(sc) {
      var car = bubble.offsetParent, f = sc && sc.box;
      if (!car || !f) return;
      var pr = car.getBoundingClientRect();
      // La place cible du porteur (--pli-x), pas sa place affichée : appelé à la fin d'une marche, la transition
      // du porteur peut ne pas être finie, et le panneau serait emporté par la fin de la course.
      var x0 = posX == null || root.hasAttribute('data-nap') ? pr.left : root.getBoundingClientRect().left + Math.round(posX);
      bubble.style.transition = 'none'; bubble.style.bottom = 'auto';
      bubble.style.left = Math.round(f.left - x0) + 'px'; bubble.style.top = Math.round(f.top - pr.top) + 'px';
      void bubble.offsetWidth; bubble.style.transition = '';
    }
    function clearFree() {
      bubble.removeAttribute('data-free'); root.removeAttribute('data-screen-free');
      bubble.style.left = ''; bubble.style.top = ''; bubble.style.bottom = '';
    }
    // Avant de se transformer, Pli s'approche du panneau et se tourne vers lui : du côté où il ne cache aucun texte
    // (lui aussi, casquette comprise), puis du côté le plus dégagé au-dessus de lui (un contenu qui s'allonge,
    // comme un journal, ne glissera pas sous lui), puis le moins de pas possible.
    function headroom(obst, L, W, T) {   // distance jusqu'au premier texte situé au-dessus (plafonnée à 400 px)
      var g = 400;
      for (var j = 0; j < obst.length; j++) { var r = obst[j]; if (r.right > L && r.left < L + W && r.bottom <= T + 1) g = Math.min(g, T - r.bottom); }
      return g;
    }
    function approach(sc, go) {
      var f = sc.box, w = charW();
      if (!f || f.modal || posX == null) { faceCenter(); go(); return; }
      var lr = launcher.getBoundingClientRect(), dx = lr.left - posX, obst = obstacles();
      var cand = [f.left - 14 - lr.width - dx, f.left + f.width + 14 - dx].filter(function (x) { return x >= 4 && x <= vw() - w - 4; }).map(function (x) {
        var T = lr.top - 34;
        return { x: x, a: coveredArea(obst, x + dx - 6, T, lr.width + 12, lr.height + 34), g: headroom(obst, x + dx, lr.width, T), d: Math.abs(x - posX) };
      });
      function better(b, a) { return b.a < a.a - 1 || (Math.abs(b.a - a.a) <= 1 && (b.g > a.g + 8 || (Math.abs(b.g - a.g) <= 8 && b.d < a.d))); }
      var x = cand.length ? cand.reduce(function (a, b) { return better(b, a) ? b : a; }).x : posX;
      if (Math.abs(x - posX) < 60 || !motionOK()) { faceCenter(); go(); return; }
      walkTo(x, function () { if (screen !== sc) return; pinFree(sc); faceCenter(); go(); });
    }
    function settleScreen(sc) {
      var sheet = sheetEl(), name = bubble.querySelector('.pli-name');
      sc.paper = { w: sheet.offsetWidth, h: sheet.offsetHeight, name: name ? name.textContent : '' };
      var toW = sc.free ? freeWidth() : screenWidth(sc.def);
      sheet.classList.add('pli-measuring'); bubble.style.transition = 'none';
      bubble.setAttribute('data-mode', 'screen'); bubble.setAttribute('data-phase', 'screen');
      if (name && sc.title) name.textContent = sc.title;
      sheet.style.width = toW + 'px'; sheet.style.height = 'auto';
      var toH = Math.min(sheet.offsetHeight, global.innerHeight - 110);
      sheet.style.height = toH + 'px'; sc.size = { w: toW, h: toH };
      if (sc.free) placeFree(sc); else layoutBubble(toW);
      void bubble.offsetWidth; sheet.classList.remove('pli-measuring'); bubble.style.transition = '';
    }

    function present(content) {
      content = content || {};
      var make = CONTENT[content.type];
      if (!make) return false;
      clearMorph(); clearTimeout(homeTimer);
      if (shatterRun) cancelShatter();                 // une transformation en cours s'achève d'un coup et cède à la nouvelle demande
      if (screen) teardownScreen();
      var open = bubbleOpen();
      // Tâche numérique : Pli lui-même se transforme (à sa taille) et construit le panneau à côté de lui.
      // Une feuille de papier ouverte se replie d'abord dans Pli. Appareil et panneau déjà là : le contenu change sur place.
      var digital = !!DIGITAL[content.type];
      var src = digital && !(open && tablet) ? 'pli' : null;
      if (src && open) { foldAway(); current = null; }
      if (!open || src) { renderBubble([h('p', { class: 'pli-text', text: content.intro || content.title || '' })], { assemble: false }); current = null; }
      if (!digital && !tablet) bubble.setAttribute('data-paper', '');   // contenu papier : il s'écrit sur la feuille
      if (digital) tablet = true;
      var def = make(content, KIT);
      var node = h('div', { class: 'pli-screen', role: 'group', 'aria-label': content.title || null }, [h('div', { class: 'pli-screen-body' }, [def.el])]);
      if (def.aspect) node.style.setProperty('--pli-aspect', String(def.aspect));
      if (def.media) node.setAttribute('data-media', '');   // vidéo : les racines de la plaque restent visibles à 30 %
      screen = { def: def, node: node, title: content.title || '', free: digital };   // écran numérique : place libre dans la page
      sheetEl().appendChild(node);
      if (def.media) def.media.addEventListener('ended', function () { if (screen && screen.def === def) later(dismiss, 900); });   // fin : retour au papier
      log(content.type === 'video' ? 'video' : 'present', content.title || content.type);
      if (!digital && !tablet) { settleScreen(screen); screenReady(); }   // tâche sur papier : pas de transformation, l'écran s'écrit sur la feuille
      else if (src && canShatter()) {                   // Pli se défait en cailloux, se refait en appareil ; la nuée construit le panneau
        settleScreen(screen);
        bubble.classList.add('pli-assembling');
        var sc = screen;
        prewarmAtlas();                                 // l'atlas des cailloux est prêt avant le premier mouvement
        approach(sc, function () {
          if (screen !== sc) return;
          shatter('in', bodyBox(), sheetBox(), function () { bubble.classList.remove('pli-assembling'); if (screen === sc) screenReady(); });
        });
      } else if (src) { settleScreen(screen); setDigital(true); faceCenter(); screenReady(); }   // mouvement réduit : appareil et panneau sont là, sans transformation
      else morphIn();                                   // appareil et panneau déjà ouverts : le nouveau contenu prend place
      return true;
    }
    function morphIn() {
      var sheet = sheetEl(), sc = screen;
      if (!sheet || !sc) return;
      var name = bubble.querySelector('.pli-name');
      sc.paper = { w: sheet.offsetWidth, h: sheet.offsetHeight, name: name ? name.textContent : '' };
      var toW = sc.free ? freeWidth() : screenWidth(sc.def);
      // mesurer la taille finale de l'écran, sans animation
      sheet.classList.add('pli-measuring');
      bubble.setAttribute('data-mode', 'screen'); bubble.setAttribute('data-phase', 'screen');
      if (name && sc.title) name.textContent = sc.title;
      sheet.style.width = toW + 'px'; sheet.style.height = 'auto';
      var toH = Math.min(sheet.offsetHeight, global.innerHeight - 110);
      sc.size = { w: toW, h: toH };
      if (!motionOK()) {                                    // mouvement réduit : l'écran est là, sans transformation
        sheet.style.height = toH + 'px'; sheet.classList.remove('pli-measuring');
        if (sc.free) placeFree(sc); else layoutBubble(toW); screenReady();
        return;
      }
      bubble.setAttribute('data-phase', 'ready');
      sheet.style.width = sc.paper.w + 'px'; sheet.style.height = sc.paper.h + 'px';
      void sheet.offsetWidth; sheet.classList.remove('pli-measuring');
      setState('ready');
      later(function () {                                   // l'encre s'efface, la page s'agrandit
        bubble.setAttribute('data-phase', 'ink'); spawnParticles('ink', 12);
        sheet.style.width = toW + 'px'; sheet.style.height = toH + 'px';
        if (sc.free) placeFree(sc); else layoutBubble(toW);
      }, 120);
      later(function () { bubble.setAttribute('data-phase', 'glow'); }, 300);   // lumière, pixels, l'écran s'allume
      later(screenReady, 760);
    }
    function screenReady() {
      var sc = screen;
      if (!sc) return;
      bubble.setAttribute('data-phase', 'screen');
      setState('display');
      var target = sc.def.focus || sc.node.querySelector('.pli-screen-body');
      if (target && !target.hasAttribute('tabindex') && !sc.def.focus) target.setAttribute('tabindex', '-1');
      if (target) target.focus({ preventScroll: true });   // ouvert à la demande : le focus suit
      announce(T('videoOpen', sc.title || ''));
      if (sc.def.onShow) sc.def.onShow({ motion: motionOK(), lang: o.lang });
      var m = sc.def.media;
      if (m && m.readyState < 2) {                           // le média se charge : Pli réfléchit
        setState('think');
        m.addEventListener('loadeddata', function () { if (screen === sc) setState('display'); }, { once: true });
      }
    }
    // Retour vers le passé : le contenu s'éteint, les pixels se défont, l'écran se rétracte, le papier revient, la page se replie.
    function dismiss() {
      var sc = screen, sheet = sheetEl();
      if (!sc) return;
      clearMorph();
      // le contenu va disparaître : le focus se pose sur la croix (toujours visible) puis reviendra à Pli
      var x = bubble.querySelector('.pli-x'); if (x && bubble.contains(document.activeElement)) x.focus({ preventScroll: true });
      if (sc.def.onHide) sc.def.onHide();
      if (!motionOK() || !sheet || (shatterRun && shatterRun.dir === 'in')) { finishDismiss(); return; }   // fermé pendant l'assemblage : les cailloux font demi-tour
      bubble.setAttribute('data-phase', 'unscreen'); spawnParticles('px', 14);   // le contenu s'éteint, les pixels se défont
      if (bubble.hasAttribute('data-free')) {   // écran libre (storyboard, image 8) : l'image se replie en une ligne, la plaque reste ;
        crtAnim(sc.node, false, 180);           // puis un trou s'ouvre du centre vers les bords et libère les cailloux, le centre d'abord
        later(finishDismiss, 180); return;
      }
      later(finishDismiss, 180);                                                 // puis l'écran se brise et reconstruit Pli
    }
    function finishDismiss() { foldOrShatter(); teardownScreen(); log('video:close'); close(false); }
    function teardownScreen() {
      var sc = screen;
      if (!sc) return;
      screen = null;
      clearCrt();
      bubble.classList.remove('pli-assembling');   // fermé pendant que Pli marchait vers le panneau : plus rien à assembler
      if (sc.def.onDestroy) sc.def.onDestroy();
      if (sc.node.parentNode) sc.node.parentNode.removeChild(sc.node);
      clearFree();
      bubble.removeAttribute('data-mode'); bubble.removeAttribute('data-phase'); bubble.removeAttribute('data-paper');
      var sheet = sheetEl(); if (sheet) { sheet.style.width = ''; sheet.style.height = ''; }
    }
    function layoutScreen() {
      var sheet = sheetEl();
      if (!screen || !screen.size || !sheet) return;
      var w = screen.free ? freeWidth() : screenWidth(screen.def);
      sheet.classList.add('pli-measuring'); sheet.style.width = w + 'px'; sheet.style.height = 'auto';
      var hgt = Math.min(sheet.offsetHeight, global.innerHeight - 110);
      sheet.style.height = hgt + 'px'; screen.size = { w: w, h: hgt };
      void sheet.offsetWidth; sheet.classList.remove('pli-measuring');
      if (screen.free) placeFree(screen); else layoutBubble(w);
    }
    // La page se replie dans Pli : une copie muette joue le repli, la vraie page est fermée tout de suite.
    function foldAway() {
      if (bubble.hidden || !motionOK() || !bubble.parentNode) return;
      var g = bubble.cloneNode(true);
      g.removeAttribute('id'); g.classList.add('pli-ghost'); g.setAttribute('aria-hidden', 'true'); g.setAttribute('inert', '');
      Array.prototype.forEach.call(g.querySelectorAll('[id]'), function (e) { e.removeAttribute('id'); });
      Array.prototype.forEach.call(g.querySelectorAll('video,.pli-particles'), function (e) { e.parentNode.removeChild(e); });
      bubble.parentNode.insertBefore(g, bubble.nextSibling);
      setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 320);
    }
    function showVideo(src, opts) { return present(Object.assign({}, opts || {}, { type: 'video', src: src })); }
    function closeVideo() { dismiss(); }

    // La bulle reste dans l'écran ; sa pointe vise Pli.
    function layoutBubble(wOverride) {
      if (bubble.hidden || posX == null || bubble.hasAttribute('data-free')) return;   // l'écran libre ne suit pas Pli
      var bw = wOverride || bubble.offsetWidth, w = charW(), v = vw();
      var left = Math.max(8, Math.min(posX + w / 2 - bw / 2, v - bw - 8));
      root.style.setProperty('--pli-bx', Math.round(left - posX) + 'px');
      root.style.setProperty('--pli-tx', Math.round(Math.max(20, Math.min(posX + w / 2 - left, bw - 20))) + 'px');
    }
    // Ne jamais cacher le champ concerné : si la bulle ou Pli le recouvre, la page défile.
    function ensureVisible(el) {
      if (!el || !el.getBoundingClientRect || bubble.hidden) return;
      var er = el.getBoundingClientRect(), br = bubble.getBoundingClientRect();
      var top = Math.min(br.top, launcher.getBoundingClientRect().top);
      if (er.bottom > top - 8 && er.top < global.innerHeight && er.right > br.left && er.left < br.right) {
        global.scrollBy({ top: er.bottom - top + 28, behavior: motionOK() ? 'smooth' : 'auto' });
      }
    }
    function setGaze(x, y) { root.style.setProperty('--pli-gx', x + 'px'); root.style.setProperty('--pli-gy', y + 'px'); }
    function updateGaze() {
      var el = focusOf(), svg = launcher.firstChild;
      if (el && el.isConnected && svg && svg.getBoundingClientRect) {
        var r = svg.getBoundingClientRect(), t = el.getBoundingClientRect();
        var mirrored = getComputedStyle(svg).transform !== 'none';
        var ex = r.left + 0.5 * r.width, ey = r.top + (59 / 132) * r.height;
        var dx = t.left + t.width / 2 - ex, dy = t.top + t.height / 2 - ey, d = Math.sqrt(dx * dx + dy * dy) || 1;
        // coordonnées du dessin : si le SVG est retourné (Pli regarde à gauche), l'axe x l'est aussi
        setGaze(Math.round((mirrored ? -dx : dx) / d * 35) / 10, Math.round(dy / d * 35) / 10);
      } else {                                            // rien à désigner : regard droit, puis la curiosité reprend si le pointeur est proche
        curiousOn = false; setGaze(0, 0);
        if (pointer && !curiousFrame) curiousFrame = requestAnimationFrame(curious);
      }
    }

    /* --- Pli corne le champ concerné : un petit coin replié sur le champ --- */
    function placeMark() {
      frame = 0;
      if (!markEl) return;
      var r = markEl.getBoundingClientRect();
      if (!markEl.isConnected || (!r.width && !r.height)) { mark.hidden = true; return; }
      var rtl = getComputedStyle(markEl).direction === 'rtl';
      mark.hidden = false;
      mark.setAttribute('data-side', rtl ? 'left' : 'right');
      mark.style.left = (rtl ? r.left + 1 : r.right - 19) + 'px';   // 1 px à l'intérieur du bord du champ
      mark.style.top = (r.top + 1) + 'px';
      updateGaze();
    }
    function schedulePlace() { if ((markEl || focusOf()) && !frame) frame = requestAnimationFrame(placeMark); }
    function showMark(el) {
      if (!el || !el.getBoundingClientRect || root.contains(el)) return;
      markEl = el; placeMark();
      if (motionOK()) { mark.classList.remove('pli-motion-mark'); void mark.offsetWidth; mark.classList.add('pli-motion-mark'); }
    }
    function hideMark() { markEl = null; mark.hidden = true; }
    function markTyping() {
      root.setAttribute('data-typing', '1');
      clearTimeout(typingTimer);
      typingTimer = setTimeout(function () { root.removeAttribute('data-typing'); }, o.typingPause);
    }

    /* --- Escalade douce : pour une simple astuce, Pli regarde d'abord le champ en silence --- */
    // Le champ visé peut être un groupe (fieldset, liste) : on agit « dedans » si la cible y est contenue.
    function within(el, t) { return !!el && (el === t || (el.contains && el.contains(t))); }
    function startGlance(tip) {
      glanceTip = tip; pendingTip = tip;
      setState('notice'); showMark(tip.detail.el); updateGaze();
      log('glance', { rule: tip.rule.id });
      glanceTimer = setTimeout(function () {
        if (glanceTip !== tip) return;
        glanceTip = null; pendingTip = null; hideMark();
        speakSoon(tip);                   // toujours bloqué : maintenant, il parle
      }, o.glance);
    }
    function cancelGlance() {
      if (!glanceTip) return;
      var t = glanceTip;
      clearTimeout(glanceTimer); glanceTip = null; pendingTip = null; hideMark();
      setState(isMuted() ? 'sleep' : queue.length ? 'notice' : 'idle'); updateGaze();
      log('selfSolved', t.rule.id);       // l'utilisateur s'en est sorti seul : Pli n'a rien eu à dire
    }

    /* --- Autorégulation : trop de refus dans la session → Pli propose de parler moins --- */
    function selfTuneDue() {
      S.rejects = (S.rejects || 0) + 1; persist();
      if (S.rejects >= 3 && L.freq === 'normal' && !S.tuneOffered) { S.tuneOffered = true; persist(); return true; }
      return false;
    }
    function selfTuneActions() {
      return [
        { label: T('tooMuchYes'), run: function () { setFrequency('discreet'); announce(T('discreetOn')); } },
        { label: T('tooMuchNo') }
      ];
    }

    /* --- Bulle --- */
    function renderBubble(parts, opts) {
      opts = opts || {};
      var wasOpen = bubbleOpen();
      if (!wasOpen) { if (shatterRun) cancelShatter(); tablet = !!opts.tablet; napEnd(); unpeek(); clearCrt(); }   // une nouvelle ouverture choisit sa forme
      clearTimeout(writeTimer);
      clearMorph(); if (screen) teardownScreen();
      clearFree();
      bubble.removeAttribute('data-paper');
      bubble.innerHTML = '';
      delete bubble.dataset.intro;
      var head = h('div', { class: 'pli-head' }, [
        h('span', { html: SHEET_FACE, style: 'display:contents' }),
        h('span', { class: 'pli-name', text: o.name }),
        h('button', { class: 'pli-x', type: 'button', 'aria-label': T('close'), text: '×', onclick: function () { if (screen) dismiss(); else close(true); } })
      ]);
      var paper = h('div', { class: 'pli-paper' });
      parts.forEach(function (p) { if (p) paper.appendChild(p); });
      var sheet = h('div', { class: 'pli-sheet', html: FOLD }, [h('div', { class: 'pli-fx', 'aria-hidden': 'true' }, [h('div', { class: 'pli-scan' })]), head, paper]);
      bubble.insertAdjacentHTML('beforeend', SHEET_HAT);
      bubble.appendChild(sheet);
      bubble.appendChild(h('span', { class: 'pli-hand pli-hand-l', 'aria-hidden': 'true' }));
      bubble.appendChild(h('span', { class: 'pli-hand pli-hand-r', 'aria-hidden': 'true' }));
      bubble.appendChild(h('div', { class: 'pli-particles', 'aria-hidden': 'true' }));
      if (tablet) bubble.setAttribute('data-mode', 'tablet'); else bubble.removeAttribute('data-mode');
      bubble.hidden = false;
      if (opts.write) writeIn(sheet);
      launcher.setAttribute('aria-expanded', 'true');
      clearTimeout(homeTimer);
      layoutBubble();
      if (opts.focus) {
        var f = bubble.querySelector('.pli-btn, .pli-link, input');
        (f || bubble.querySelector('.pli-x')).focus();
      }
    }
    // Le message s'écrit sur la page, mot à mot (le lecteur d'écran, lui, reçoit la phrase entière d'un coup).
    var writeTimer = null;
    function writeIn(sheet) {
      var words = [];
      Array.prototype.forEach.call(sheet.querySelectorAll('.pli-text'), function (p) {
        var t = p.textContent; p.textContent = '';
        t.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { p.appendChild(document.createTextNode(w)); return; }
          var span = h('span', { class: 'pli-w', text: w }); p.appendChild(span); words.push(span);
        });
      });
      if (!words.length || !motionOK()) return;
      sheet.classList.add('pli-writing');
      var step = Math.max(25, Math.min(70, 850 / words.length)), i = 0;
      function finish() { clearTimeout(writeTimer); words.forEach(function (w) { w.classList.add('pli-on'); }); sheet.classList.remove('pli-writing'); }
      (function next() {
        if (root.hasAttribute('data-walk')) { writeTimer = setTimeout(next, 80); return; }   // il écrit une fois arrivé
        if (i >= words.length) { sheet.classList.remove('pli-writing'); return; }
        words[i++].classList.add('pli-on');
        writeTimer = setTimeout(next, step);
      })();
      sheet.addEventListener('click', finish, { once: true });   // un clic achève l'écriture
    }

    function foot(tip) {
      var links = [];
      bubble._why = null;
      if (tip && tip.rule.why) {
        var whyBox = h('p', { class: 'pli-why', hidden: true, id: id + '-why', text: val(tip.rule.why, ctx, tip.detail) });
        links.push(h('button', { class: 'pli-link', type: 'button', 'aria-expanded': 'false', 'aria-controls': id + '-why', text: T('why'), onclick: function (e) {
          whyBox.hidden = !whyBox.hidden; e.target.setAttribute('aria-expanded', String(!whyBox.hidden));
          log('why', tip.rule.id);
        } }));
        bubble._why = whyBox;
      }
      if (tip) links.push(h('button', { class: 'pli-link', type: 'button', text: T('notUseful'), onclick: function () { markUseless(tip); } }));
      links.push(h('button', { class: 'pli-link', type: 'button', text: T('hush'), onclick: function () { showHush(); } }));
      links.push(h('button', { class: 'pli-link', type: 'button', text: T('settings'), onclick: function () { showSettings(); } }));
      return h('div', { class: 'pli-foot' }, links);
    }
    function showTip(tip, focus) {
      current = tip;
      var text = val(tip.rule.text, ctx, tip.detail);
      var actionDefs = (tip.rule.actions || []).slice();
      if (tip.rule.video) {
        var vid = tip.rule.video;
        actionDefs.unshift({ label: T('watch'), keepOpen: true, run: function () { showVideo(vid.src, vid); } });
      } else if (tip.rule.present) {
        var pres = tip.rule.present;
        actionDefs.unshift({ label: pres.label || T('seeOnScreen'), keepOpen: true, run: function () { present(pres); } });
      }
      var acts = actionDefs.map(function (a, i) {
        return h('button', { class: 'pli-btn' + (i === 0 ? ' pli-btn-primary' : ''), type: 'button', text: val(a.label, ctx, tip.detail), onclick: function () {
          log('action', { rule: tip.rule.id, action: val(a.label, ctx, tip.detail) });
          if (!a.keepOpen) close(false);
          if (a.run) a.run(ctx, tip.detail);
        } });
      });
      var parts = [h('p', { class: 'pli-text', text: text })];
      var f = foot(tip);
      if (bubble._why) parts.push(bubble._why);
      if (acts.length) parts.push(h('div', { class: 'pli-actions' }, acts));
      parts.push(f);
      renderBubble(parts, { focus: focus, write: !focus && (tip.rule.level || 'hint') !== 'blocker' });
      setState(tip.rule.mood === 'happy' ? 'happy' : tip.rule.mood === 'concern' ? 'concern' : 'talk');
      hideMark();
      if (tip.detail && tip.detail.el) showMark(tip.detail.el);
      updateGaze();
      if (!focus) announce(o.name + ' ' + T('said') + ' : ' + text);
      var target = tip.detail && tip.detail.el;
      if (target && target.getBoundingClientRect && !root.contains(target)) {
        if (focus) ensureVisible(target);
        else walkToEl(target, function () { if (current === tip) ensureVisible(target); });   // il va jusqu'au champ
      }
      var sh = S.shown[tip.rule.id] = S.shown[tip.rule.id] || { count: 0 };
      sh.count++; sh.last = now(); persist();
      log('say', { rule: tip.rule.id, text: text, proactive: !focus });
    }
    function close(byUser) {
      if (byUser && current) {
        var r = L.rules[current.rule.id] = L.rules[current.rule.id] || {};
        r.dismissed = (r.dismissed || 0) + 1; persist();
        log('dismiss', { rule: current.rule.id, times: r.dismissed });
        if (selfTuneDue()) {
          // proposé en silence : un simple signal, l'utilisateur l'ouvrira s'il le veut
          queue.push({ rule: { id: 'pli-self-tune', level: 'hint', text: T('tooMuch'), actions: selfTuneActions() }, detail: {} });
        }
      }
      current = null;
      hideMark();
      var rebuild = foldOrShatter();   // mesuré avant de défaire l'écran : les morceaux partent de sa vraie taille
      clearMorph(); if (screen) teardownScreen();
      var hadFocus = bubble.contains(document.activeElement);
      bubble.hidden = true; bubble.innerHTML = ''; bubble.removeAttribute('data-mode');
      launcher.setAttribute('aria-expanded', 'false');
      // On ne rend le focus au lanceur que s'il était dans la bulle : Échap tapé dans un champ y laisse le curseur.
      if (hadFocus) launcher.focus({ preventScroll: true });
      setState(isMuted() ? 'sleep' : queue.length ? 'notice' : 'idle');
      updateGaze();
      walkHome(Math.max(700, rebuild + 120));   // il ne repart qu'une fois reconstruit
    }
    // Le problème signalé est réglé (champ redevenu valide, élément retiré) : le conseil n'a plus lieu d'être.
    function isStale(tip) {
      var el = tip.detail && tip.detail.el;
      if (!el) return false;
      if (el.isConnected === false) return true;
      return tip.rule.on === 'field:error' && el.validity && el.validity.valid;
    }
    function pruneResolved() {
      var before = queue.length;
      queue = queue.filter(function (q) { return !isStale(q); });
      if (current && isStale(current)) { log('resolved', current.rule.id); close(false); }
      else if (queue.length !== before) { updateLabel(); if (!queue.length && state === 'notice') setState('idle'); }
    }
    function markUseless(tip) {
      var r = L.rules[tip.rule.id] = L.rules[tip.rule.id] || {};
      r.useless = true; persist();
      log('useless', tip.rule.id);
      current = null; hideMark();
      if (selfTuneDue()) {
        showTip({ rule: { id: 'pli-self-tune', level: 'hint', text: T('noted') + ' ' + T('tooMuch'), actions: selfTuneActions() }, detail: {} }, true);
        return;
      }
      renderBubble([h('p', { class: 'pli-text', text: T('noted') })], { focus: true });
      setTimeout(function () { if (!current && bubbleOpen() && !bubble.querySelector('fieldset')) close(false); }, 2200);
    }

    function showHush() {
      var name = id + '-hush';
      function opt(v, label) {
        return h('label', { class: 'pli-opt' }, [h('input', { type: 'radio', name: name, value: v, onchange: function () { mute(v); } }), h('span', { text: label })]);
      }
      renderBubble([h('fieldset', { class: 'pli-fieldset' }, [h('legend', { text: T('hushFor') }), opt('15', T('h15')), opt('session', T('hSession')), opt('forever', T('hForever'))])], { focus: true });
    }
    function showSettings() {
      var nameF = id + '-freq', nameM = id + '-motion';
      function radio(n, v, label, checked, fn) {
        return h('label', { class: 'pli-opt' }, [h('input', { type: 'radio', name: n, value: v, checked: checked, onchange: fn }), h('span', { text: label })]);
      }
      var setF = function (e) { setFrequency(e.target.value); };
      var setM = function (e) { L.motion = e.target.value === 'on'; persist(); syncMotion(); log('motion', L.motion); };
      renderBubble([
        h('fieldset', { class: 'pli-fieldset' }, [h('legend', { text: T('freq') }),
          radio(nameF, 'chatty', T('freqChatty'), L.freq === 'chatty', setF),
          radio(nameF, 'normal', T('freqNormal'), L.freq === 'normal', setF),
          radio(nameF, 'discreet', T('freqDiscreet'), L.freq === 'discreet', setF),
          radio(nameF, 'silent', T('freqSilent'), L.freq === 'silent', setF)]),
        h('label', { class: 'pli-opt' }, [h('input', { type: 'checkbox', checked: !!L.retro, onchange: function (e) { setRetro(e.target.checked); } }), h('span', { text: T('retro') })]),
        h('label', { class: 'pli-opt' }, [h('input', { type: 'checkbox', checked: !!L.mini, onchange: function (e) { minimize(e.target.checked); } }), h('span', { text: T('mini') })]),
        h('fieldset', { class: 'pli-fieldset' }, [h('legend', { text: T('motion') }),
          radio(nameM, 'on', T('motionOn'), L.motion !== false, setM),
          radio(nameM, 'off', T('motionOff'), L.motion === false, setM)]),
        h('div', { class: 'pli-foot' }, [
          h('button', { class: 'pli-link', type: 'button', text: T('forget'), onclick: function () { forget(); showSettings(); } }),
          h('button', { class: 'pli-link', type: 'button', text: T('hush'), onclick: function () { showHush(); } })
        ])
      ], { focus: true });
    }
    function showHelp() {
      // Ouverture à la demande : conseils en attente d'abord, sinon aide contextuelle.
      queue = queue.filter(function (q) { return !isStale(q); });
      if (queue.length) { showTip(queue.shift(), true); updateLabel(); return; }   // ouvert à la demande : la feuille de papier
      var asks = o.rules.filter(function (r) { return r.on === 'ask' && (!r.context || r.context === ctx.context) && (!r.when || r.when(ctx, {})); });
      if (!asks.length) { renderBubble([h('p', { class: 'pli-text', text: T('nothing') }), foot(null)], { focus: true }); setState('talk'); return; }
      var list = h('ul', { class: 'pli-list' }, asks.map(function (r) {
        return h('li', null, [h('button', { class: 'pli-btn', type: 'button', text: val(r.label, ctx), onclick: function () { showTip({ rule: r, detail: {} }, true); } })]);
      }));
      renderBubble([h('p', { class: 'pli-text', text: T('helpTitle') }), list, foot(null)], { focus: true });
      setState('talk');
    }

    /* --- Moteur de règles --- */
    function eligible(rule, detail, ignoreBudget) {
      var mem = L.rules[rule.id] || {}, sh = S.shown[rule.id] || { count: 0 };
      if (mem.useless) return false;
      if ((mem.dismissed || 0) >= (rule.maxDismiss || 2)) return false;
      if (rule.maxShows && sh.count >= rule.maxShows) return false;
      if (rule.cooldown && sh.last && now() - sh.last < rule.cooldown) return false;
      if (rule.context && rule.context !== ctx.context) return false;
      if (rule.when && !rule.when(ctx, detail)) return false;
      return true;
    }
    function emit(type, detail) {
      detail = detail || {};
      if (state === 'sleep' && !isMuted() && !bubbleOpen()) setState(queue.length ? 'notice' : 'idle');   // fin d'un « Chut 15 min »
      log('event', { type: type, detail: detail.field || detail.reason || '' });
      var level = { blocker: 2, hint: 1, praise: 0 };
      var matches = o.rules.filter(function (r) { return r.on === type && eligible(r, detail); })
        .sort(function (a, b) { return (level[b.level || 'hint'] - level[a.level || 'hint']) || ((b.priority || 0) - (a.priority || 0)); });
      if (!matches.length) return false;
      var rule = matches[0], tip = { rule: rule, detail: detail, at: now() };
      route(tip);
      return true;
    }
    function route(tip) {
      var lvl = tip.rule.level || 'hint';
      var f = freq();
      if (current && current.rule.id === tip.rule.id) return;           // déjà affiché
      var canSpeak = !isMuted() && f.levels.indexOf(lvl === 'praise' ? 'hint' : lvl) !== -1 && (lvl === 'praise' || lvl === 'blocker' || S.spoken < f.budget)   // une erreur ou un blocage est toujours dit (sauf « Jamais »)
        && (!L.mini || lvl === 'blocker');   // réduit : seules les erreurs sont dites, le reste devient un signal
      if (lvl === 'praise') {
        // Félicitations : seulement si la bulle est libre et l'utilisateur sortait d'une difficulté.
        if (canSpeak && !bubbleOpen()) speakSoon(tip, true);
        return;
      }
      if (canSpeak && !busyFor(tip)) { speakSoon(tip); return; }
      // Sinon : on garde le conseil, Pli affiche un simple signal (point sur le rabat).
      if (!queue.some(function (q) { return q.rule.id === tip.rule.id; })) queue.push(tip);
      if (queue.length > 3) queue.shift();
      if (!bubbleOpen() && !isMuted()) setState('notice');
      updateLabel();
      log('queued', tip.rule.id);
    }
    // Un « bravo » encore affiché ne bloque jamais une aide : le conseil prend sa place.
    // Un blocage prend aussi la place d'une simple astuce affichée d'elle-même, si l'utilisateur n'est pas dedans.
    function busyFor(tip) {
      var lvl = tip.rule.level || 'hint';
      if (busy() && current && lvl === 'blocker' && (current.rule.level || 'hint') === 'hint' && !bubble.contains(document.activeElement) && !bubble.matches(':hover')) {
        var prev = current;
        if (prev.rule.on !== 'ask' && !queue.some(function (q) { return q.rule.id === prev.rule.id; })) queue.push(prev);   // gardée pour plus tard
        return false;
      }
      return busy() && !(current && current.rule.level === 'praise' && lvl !== 'praise');
    }
    var pendingTip = null;
    function speakSoon(tip, isPraise) {
      if (pendingTip) { if (!isPraise && !queue.some(function (q) { return q.rule.id === tip.rule.id; })) { queue.push(tip); updateLabel(); } return; }
      pendingTip = tip;
      (function wait() {
        var calm = now() - lastKey;
        if (calm < o.typingPause) { speakTimer = setTimeout(wait, o.typingPause - calm + 50); return; }
        pendingTip = null;
        if (busyFor(tip) || isMuted()) { if (!isPraise) route(tip); return; }
        if (isStale(tip)) { log('resolved', tip.rule.id); return; }   // corrigé pendant qu'on attendait la pause
        if (!isPraise && (tip.rule.level || 'hint') === 'hint' && o.glance > 0 && !freq().direct && tip.detail && tip.detail.el && !tip.glanced && !bubbleOpen()) {
          tip.glanced = true; startGlance(tip); return;
        }
        if (!isPraise) { S.spoken++; persist(); }
        showTip(tip, false);
        // Un bravo se range seul, sauf si l'utilisateur est en train de le lire (survol ou focus).
        if (isPraise) setTimeout(function praiseOut() {
          if (current !== tip) return;
          if (bubble.matches(':hover') || bubble.contains(document.activeElement)) { setTimeout(praiseOut, 2000); return; }
          close(false);
        }, 6000);
      })();
    }

    /* --- Contrôles --- */
    function mute(how) {
      if (how === '15') L.mutedUntil = now() + 15 * 60000;
      else if (how === 'forever') L.mutedUntil = 'forever';
      else { S.muted = true; }
      persist();
      clearTimeout(speakTimer); pendingTip = null;
      if (glanceTip) { clearTimeout(glanceTimer); glanceTip = null; }
      current = null; hideMark();
      var hadFocus = bubble.contains(document.activeElement);
      renderBubble([h('p', { class: 'pli-text', text: T('hushed') })]);
      announce(T('hushed'));
      setTimeout(function () {
        var rebuild = foldOrShatter();
        var focusHome = hadFocus || bubble.contains(document.activeElement);
        bubble.hidden = true; bubble.innerHTML = ''; bubble.removeAttribute('data-mode'); launcher.setAttribute('aria-expanded', 'false');
        if (focusHome) launcher.focus({ preventScroll: true });   // pas de vol de focus si mute() vient du code
        if (!isMuted()) return;                                   // réveillé entre-temps (unmute avant la fin du message)
        setState('sleep');
        // il va s'adosser au bord de l'écran (posture neutre tant qu'il marche), une fois reconstruit
        if (rebuild) setTimeout(function () { if (isMuted() && !bubbleOpen()) walkTo(edgeX()); }, rebuild + 60); else walkTo(edgeX());
      }, 900);
      log('mute', how);
    }
    function unmute(then) {
      L.mutedUntil = null; S.muted = false; persist();
      queue = queue.filter(function (q) { return !isStale(q); });
      state = 'sleep'; setState(queue.length ? 'notice' : 'idle');
      napLeave(function () {   // les yeux sautent une fois et redescendent (0,7 s) ; le pli corné revient
        walkTo(homeX());
        if (queue.length && !bubbleOpen()) {
          renderBubble([h('p', { class: 'pli-text', text: T('missed', queue.length) }), h('div', { class: 'pli-actions' }, [
            h('button', { class: 'pli-btn pli-btn-primary', type: 'button', text: T('show'), onclick: function () { showTip(queue.shift(), true); updateLabel(); } })
          ])], { focus: true });
        }
        if (typeof then === 'function') then();
      });
      log('unmute');
    }
    function setFrequency(f) { if (!FREQ[f] || f === 'retro') return; L.freq = f; persist(); updateLabel(); log('freq', f); }
    function setRetro(on) { L.retro = !!on; persist(); log('retro', L.retro); }
    // Réduit : Pli reste dans son coin, plus petit ; il ne marche plus jusqu'aux champs et ne dit spontanément que les erreurs.
    function minimize(on) {
      L.mini = on === undefined ? true : !!on; persist();
      root.toggleAttribute('data-mini', L.mini);
      if (!bubbleOpen()) setX(restX(), 0);
      log('mini', L.mini);
    }
    function forget() { store.clear(); L = store.local; S = store.session; L.freq = 'normal'; L.rules = {}; L.stats = {}; S.shown = {}; S.spoken = 0; persist(); queue = []; syncMotion(); updateLabel(); setState('idle'); log('forget'); }

    function userOpen() {
      if (isMuted()) { unmute(function () { if (!bubbleOpen()) showHelp(); }); return; }
      if (nap.leaving) return;   // déjà en train de se réveiller
      showHelp();
    }
    launcher.addEventListener('focus', function () { if (launcher.matches(':focus-visible')) unpeek(); });   // au clavier, il sort du bord pour être vu
    launcher.addEventListener('blur', function () { relocateSoon(300); });
    launcher.addEventListener('click', function () {
      if (now() - dragEndAt < 350) return;          // c'était la fin d'un geste, pas un clic
      if (shatterRun) return;                       // transformation en cours : un clic de plus ne la contredit pas (Échap, lui, ferme toujours)
      if (bubbleOpen()) { close(false); return; }
      userOpen();
    });
    on(document, 'keydown', function (e) {
      if (e.key === 'Escape' && screen) { dismiss(); e.preventDefault(); e.stopPropagation(); return; }
      if (e.key === 'Escape' && bubbleOpen() && !e.defaultPrevented && (bubble.contains(document.activeElement) || current)) { close(true); e.stopPropagation(); }
      else if (o.shortcut && e.altKey && e.shiftKey && e.code === 'KeyB') { e.preventDefault(); launcher.click(); }
    }, true);

    /* --- Capteurs automatiques (facultatifs) --- */
    function on(t, ev, fn, cap) { t.addEventListener(ev, fn, cap); listeners.push([t, ev, fn, cap]); }
    if (o.autoSensors) {
      on(document, 'input', function (e) {
        if (root.contains(e.target)) return;
        lastKey = now(); markTyping(); armIdle(); pruneResolved();
        if (glanceTip && within(glanceTip.detail.el, e.target)) cancelGlance();
      }, true);
      on(document, 'change', function (e) {
        if (root.contains(e.target)) return;
        pruneResolved();
        if (glanceTip && within(glanceTip.detail.el, e.target)) cancelGlance();
      }, true);
      on(document, 'keydown', function (e) { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || (e.target && e.target.isContentEditable)) { lastKey = now(); markTyping(); } }, true);
      on(document, 'invalid', function (e) {
        var el = e.target; emit('field:error', { field: el.name || el.id, el: el, reason: el.validationMessage, validity: el.validity });
      }, true);
      on(document, 'focusin', function (e) {
        if (root.contains(e.target)) return;
        if (glanceTip && !within(glanceTip.detail.el, e.target)) cancelGlance();   // l'utilisateur est passé à autre chose
        if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { armIdle(e.target); emit('field:focus', { field: e.target.name || e.target.id, el: e.target }); }
      });
      var clicks = [];
      on(document, 'click', function (e) {
        if (!e.target || !e.target.closest || root.contains(e.target)) return;
        // On compare l'élément interactif, pas la cible brute : un clic sur l'icône ou le texte d'un bouton compte pour le bouton.
        var el = e.target.closest('button,a,[role=button],label,input,select,summary') || e.target;
        var t = now(); clicks = clicks.filter(function (c) { return t - c.t < 700 && c.el === el; });
        clicks.push({ t: t, el: el });
        if (clicks.length >= 3) { clicks = []; emit('user:rageclick', { el: el, field: el.id || el.name, disabled: !!el.disabled || el.getAttribute('aria-disabled') === 'true' }); }
      }, true);
    }
    var idleEl = null;
    function armIdle(el) {
      if (el) idleEl = el;
      clearTimeout(idleTimer);
      if (!idleEl) return;
      idleTimer = setTimeout(function () {
        if (document.activeElement === idleEl && !idleEl.value) emit('user:idle', { field: idleEl.name || idleEl.id, el: idleEl });
      }, o.idleDelay);
    }

    /* --- Clignement occasionnel (arrêté en veille, en mouvement réduit, ou si désactivé) --- */
    function scheduleBlink() {
      if (!o.blink) return;
      blinkTimer = setTimeout(function () {
        if (motionOK() && state !== 'sleep') {
          launcher.classList.remove('pli-blink', 'pli-breathe'); void launcher.offsetWidth; launcher.classList.add('pli-blink');
          if (Math.random() < 0.45) launcher.classList.add('pli-breathe');   // de temps en temps, un souffle et le coin qui frémit
        }
        scheduleBlink();
      }, 7000 + Math.random() * 7000);
    }
    /* --- Vague des yeux (demande de l'équipe, 4 décembre) : présence légère, dans les limites de la règle 10 ---
       Au repos seulement, 2 s après l'arrivée au repos ou après la dernière action (défilement, frappe, clic),
       puis toutes les 2 s, 3 fois au plus ; ensuite plus rien jusqu'à la prochaine action. Jamais en marche,
       bulle ouverte, en appareil numérique, en mouvement réduit ou avec « Animations : non ». */
    var waveTimer = null, waveLeft = 0;
    function waveOK() {
      return o.eyeWave && motionOK() && state === 'idle' && !bubbleOpen() && !document.hidden &&
        !root.hasAttribute('data-walk') && !root.hasAttribute('data-digital') && !shatterRun && !drag;
    }
    function scheduleWave() {
      clearTimeout(waveTimer); waveTimer = null;
      if (!o.eyeWave) return;
      waveLeft = 3;
      waveTimer = setTimeout(waveTick, 2000);
    }
    function waveTick() {
      waveTimer = null;
      if (!waveOK()) return;   // l'état a changé : la prochaine arrivée au repos relancera la vague
      launcher.classList.remove('pli-wave'); void launcher.offsetWidth; launcher.classList.add('pli-wave');
      if (--waveLeft > 0) waveTimer = setTimeout(waveTick, 2000);
    }
    if (reduced.addEventListener) reduced.addEventListener('change', syncMotion);

    /* --- Veille « deux yeux » : présence sans parole ---
       Pas de bulle, pas d'annonce, pas de focus déplacé. Un saut à l'endormissement, puis un petit saut en vague toutes les 2 s (sleepHopEvery ; sleepHopMax pour un budget),
       jamais pendant (ni dans les 3 s après) un défilement, une frappe ou un clic, ni pendant une glissade du musée.
       Aucune boucle requestAnimationFrame : de simples minuteries, toutes annulées au réveil et dans destroy(). */
    function napTimeout(fn, ms) {
      var t = setTimeout(function () { nap.timers = nap.timers.filter(function (x) { return x !== t; }); fn(); }, ms);
      nap.timers.push(t); return t;
    }
    function napClear() { nap.timers.forEach(clearTimeout); nap.timers = []; nap.hop = nap.blink = 0; }
    function napTimerCount() { return nap.timers.length + (nap.sync ? 1 : 0); }
    function napWanted() { return state === 'sleep' && !root.hasAttribute('data-walk') && !bubbleOpen() && !shatterRun && !screen && !drag; }
    function napSyncSoon() { if (!nap.sync) nap.sync = setTimeout(function () { nap.sync = 0; napSync(); }, 0); }
    function napSync() {
      if (napWanted()) { if (!nap.on) napEnter(); }
      else if (nap.on && !nap.leaving && state !== 'sleep') napLeave(function () { walkTo(restX()); });
    }
    function napFade(to, done) {   // mouvement réduit : un simple fondu de 150 ms (opacité seulement)
      if (napEyes.animate) napEyes.animate([{ opacity: to ? 0 : 1 }, { opacity: to ? 1 : 0 }], { duration: 150, easing: 'ease-out', fill: to ? 'none' : 'forwards' });
      if (done) napTimeout(done, 160);
    }
    function napEnter(quiet) {
      napClear();
      nap.on = true; nap.leaving = false;
      root.removeAttribute('data-compact'); root.removeAttribute('data-peek');
      napEyes.classList.remove('pli-blink');
      napEyes.getAnimations && napEyes.getAnimations().forEach(function (a) { if (!a.animationName) a.cancel(); });   // un ancien fondu de sortie
      if (motionOK() && !quiet) {
        root.setAttribute('data-nap', 'in');
        napTimeout(function () { if (root.getAttribute('data-nap') === 'in') root.setAttribute('data-nap', 'rest'); }, 1900);   // 0,85 s + 0,9 s + 80 ms
      } else { root.setAttribute('data-nap', 'rest'); napFade(1); }
      napPlanHop(); napPlanBlink();
      log('nap', 'in');
    }
    function napRand(r) { r = r || [60000, 120000]; return r[0] + Math.random() * Math.max(0, r[1] - r[0]); }
    function napCanHop() {
      return motionOK() && !document.hidden && now() - lastAct >= 3000 && root.getAttribute('data-nap') === 'rest' &&
        !(global.__musee && global.__musee.gliding) && !launcher.matches(':hover');
    }
    function napPlanHop() {
      if (o.sleepHopMax > 0 && (S.napHops || 0) >= o.sleepHopMax) return;   // budget de la session épuisé (si on en a fixé un) : plus aucun saut, plus aucune minuterie
      nap.hop = napTimeout(function () {
        nap.hop = 0;
        if (!nap.on || nap.leaving) return;
        if (napCanHop()) {
          S.napHops = (S.napHops || 0) + 1; persist();
          root.setAttribute('data-nap', 'hop');
          napTimeout(function () { if (root.getAttribute('data-nap') === 'hop') root.setAttribute('data-nap', 'rest'); }, 720);   // 0,15 s + 0,5 s
          log('napHop', S.napHops);
        }
        napPlanHop();   // reporté au créneau suivant si le moment ne convenait pas
      }, napRand(o.sleepHopEvery));
    }
    function napPlanBlink() {
      nap.blink = napTimeout(function () {
        nap.blink = 0;
        if (!nap.on || nap.leaving) return;
        if (motionOK() && !document.hidden) { napEyes.classList.remove('pli-blink'); void napEyes.offsetWidth; napEyes.classList.add('pli-blink'); }
        napPlanBlink();
      }, napRand(o.sleepBlinkEvery));
    }
    function napLeave(then) {
      if (!nap.on) { if (then) then(); return; }
      napClear(); nap.leaving = true;
      var finish = function () { napEnd(); if (then) then(); };
      if (motionOK()) { root.setAttribute('data-nap', 'out'); napTimeout(finish, 700); }   // petit saut (0,5 s) puis les yeux redescendent (0,2 s)
      else napFade(0, finish);
      log('nap', 'out');
    }
    function napEnd() {   // retour immédiat au pli corné, à sa place au bord (sans glisser depuis le coin)
      if (!nap.on) return;
      napClear(); nap.on = false; nap.leaving = false;
      root.style.setProperty('--pli-walk', '0ms');
      root.removeAttribute('data-nap');
      napEyes.classList.remove('pli-blink');
      setX(edgeX(), 0); void root.offsetWidth;
    }
    var markAct = function () { lastAct = now(); if (state === 'idle') scheduleWave(); };
    on(global, 'scroll', markAct, { capture: true, passive: true });
    on(global, 'wheel', markAct, { capture: true, passive: true });
    on(global, 'touchmove', markAct, { capture: true, passive: true });
    on(document, 'keydown', markAct, true);
    on(document, 'pointerdown', markAct, true);

    /* --- Applications à une seule page (SPA) : changement de route sans rechargement --- */
    var restoreHistory = null, lastUrl = global.location ? global.location.href : '';
    function onRoute() {
      var url = global.location.href;
      if (url === lastUrl) return;
      var from = lastUrl; lastUrl = url;
      if (o.routeContext) { try { var c = o.routeContext(global.location); if (c) api.setContext(c); } catch (e) { } }
      emit('route:change', { from: from, to: url, path: global.location.pathname, hash: global.location.hash });
    }
    if (o.trackRoutes && global.history) {
      var H = global.history, push = H.pushState, replace = H.replaceState;
      var wPush = function () { var r = push.apply(this, arguments); setTimeout(onRoute, 0); return r; };
      var wReplace = function () { var r = replace.apply(this, arguments); setTimeout(onRoute, 0); return r; };
      H.pushState = wPush; H.replaceState = wReplace;
      on(global, 'popstate', onRoute); on(global, 'hashchange', onRoute);
      // On ne retire nos enveloppes que si personne ne les a enveloppées à son tour.
      restoreHistory = function () { if (H.pushState === wPush) H.pushState = push; if (H.replaceState === wReplace) H.replaceState = replace; };
    }

    /* --- Curiosité : quand le pointeur passe près de lui (et qu'il n'a rien d'autre à regarder), Pli le suit des yeux --- */
    var pointer = null, curiousFrame = 0, curiousOn = false;
    function curious() {
      curiousFrame = 0;
      if (!pointer || bubbleOpen() || glanceTip || drag || current || state === 'sleep' || root.hasAttribute('data-walk') || root.hasAttribute('data-typing')) return;
      var svg = launcher.firstChild, r = svg.getBoundingClientRect();
      var ex = r.left + r.width / 2, ey = r.top + (59 / 132) * r.height;
      var dx = pointer.x - ex, dy = pointer.y - ey, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 260 || d < 2) { if (curiousOn) { curiousOn = false; setGaze(0, 0); } return; }
      var mirrored = getComputedStyle(svg).transform !== 'none';
      setGaze(Math.round((mirrored ? -dx : dx) / d * 30) / 10, Math.round(dy / d * 30) / 10);
      curiousOn = true;
    }
    on(document, 'pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      pointer = { x: e.clientX, y: e.clientY };
      if (!curiousFrame) curiousFrame = requestAnimationFrame(curious);
    });

    /* --- La marque et le regard suivent le champ quand la page défile --- */
    on(global, 'scroll', schedulePlace, true);
    on(global, 'scroll', function () { relocateSoon(); }, true);   // la page a bougé sous lui : sa place cache-t-elle du texte ?
    on(global, 'resize', schedulePlace);
    on(global, 'resize', function () {
      if (drag || nap.on) return;
      if (bubbleOpen()) setX(clampX(posX), 0);
      else setX(restX(), 0);
      faceCenter(); layoutScreen();
    });

    /* --- Gestes : glisser Pli à gauche ou à droite le déplace (s'il gêne) ;
           le soulever vers le haut l'ouvre ; l'appuyer vers le bas le fait taire --- */
    var drag = null;
    if (o.gestures) {
      launcher.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || nap.on) return;   // en veille : un clic réveille, rien ne se glisse
        drag = { x: e.clientX, y: e.clientY, x0: posX, moved: false, mode: null, dy: 0, id: e.pointerId };
      });
      on(document, 'pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
        if (!drag.moved) {
          drag.moved = true; drag.mode = Math.abs(dx) > Math.abs(dy) ? 'move' : 'lift';
          root.setAttribute('data-drag', ''); clearTimeout(homeTimer);
          try { launcher.setPointerCapture(e.pointerId); } catch (err) { }
        }
        if (drag.mode === 'move') { setX(clampX(drag.x0 + dx), 0); root.setAttribute('data-face', dx < 0 ? 'left' : 'right'); }
        else { drag.dy = dy; root.style.setProperty('--pli-lift', Math.max(-44, Math.min(dy, 10)) + 'px'); }
      });
      var endDrag = function (e) {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        var d = drag; drag = null;
        if (!d.moved) return;
        dragEndAt = now();
        root.removeAttribute('data-drag'); root.style.setProperty('--pli-lift', '0px');
        if (e && e.type === 'pointercancel') return;
        if (d.mode === 'move') {                                // nouvelle place, gardée en mémoire
          L.homeFrac = posX / Math.max(1, vw() - charW()); persist();
          faceCenter(); updateGaze(); log('gesture', 'move');
        } else if (d.dy < -30) {                                // soulevé : Pli s'ouvre
          log('gesture', 'open');
          if (isMuted()) unmute(function () { if (!bubbleOpen()) showHelp(); });
          else if (!bubbleOpen()) showHelp();
        } else if (d.dy > 6 && !isMuted()) {                    // appuyé vers le bas : Pli se tait 15 minutes
          log('gesture', 'hush');
          mute('15');
        }
      };
      on(document, 'pointerup', endDrag);
      on(document, 'pointercancel', endDrag);
    }

    /* --- Marque-page : Pli garde votre place et propose d'y revenir --- */
    var BM_KEY = o.storageKey + ':page';
    function saveBookmark() {
      if (!o.bookmark) return;
      var a = document.activeElement;
      var field = a && a.id && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && !root.contains(a) ? a.id : null;
      try { global.localStorage.setItem(BM_KEY, JSON.stringify({ url: global.location.href, title: document.title, scroll: Math.round(global.scrollY || 0), field: field, at: now() })); } catch (e) { }
    }
    function offerBookmark() {
      var b = null;
      try { b = JSON.parse(global.localStorage.getItem(BM_KEY) || 'null'); global.localStorage.removeItem(BM_KEY); } catch (e) { }
      if (!o.bookmark || !b || !b.url || now() - b.at > 7 * 86400000) return;
      if (b.url === global.location.href) return;             // même page : le navigateur restaure déjà la position
      try { if (new URL(b.url).origin !== global.location.origin) return; } catch (e) { return; }
      var title = (b.title || '').split(/ [·|–-] /)[0] || b.url;
      setTimeout(function () {
        log('bookmark', 'offer');
        route({ rule: { id: 'pli-bookmark', level: 'hint', text: T('resume', title), actions: [{ label: T('resumeGo'), run: function () {
          var samePage = b.url.split('#')[0] === global.location.href.split('#')[0];
          global.location.href = b.url;
          if (samePage) setTimeout(function () {
            global.scrollTo(0, b.scroll || 0);
            var f = b.field && document.getElementById(b.field);
            if (f) f.focus({ preventScroll: true });
          }, 350);
        } }] }, detail: {} });
      }, 1500);
    }
    on(global, 'pagehide', saveBookmark);
    on(document, 'visibilitychange', function () { if (document.visibilityState === 'hidden') saveBookmark(); });

    /* --- Démarrage --- */
    syncMotion();
    if (L.mutedUntil && L.mutedUntil !== 'forever' && L.mutedUntil <= now()) { L.mutedUntil = null; persist(); }
    state = '';
    root.setAttribute('data-home', homeSide());
    if (L.mini) root.setAttribute('data-mini', '');
    setState(isMuted() ? 'sleep' : 'idle');
    if (o.intro && !L.introduced && !isMuted() && motionOK()) {
      setX(homeSide() === 'left' ? -charW() : vw(), 0);      // première visite : il entre en marchant
      setTimeout(function () { walkTo(restX()); }, 250);
    } else setX(isMuted() ? edgeX() : homeX(), 0);
    if (isMuted()) { clearTimeout(nap.sync); nap.sync = 0; napEnter(true); }   // rechargement en veille : les yeux sont déjà là, sans saut
    relocateSoon(900);   // la page a fini de se mettre en place
    faceCenter();
    if (motionOK()) setTimeout(function () { launcher.classList.add('pli-blink'); }, 400);
    scheduleBlink();
    if (state === 'idle') scheduleWave();
    offerBookmark();
    // Présentation unique : sans elle, un coin replié peut passer pour un bug d'affichage ou une publicité.
    if (o.intro && !L.introduced && !isMuted() && L.freq !== 'silent') {
      setTimeout(function () {
        if (L.introduced || bubbleOpen() || isMuted() || now() - lastKey < o.typingPause) return;
        L.introduced = true; persist();
        renderBubble([h('p', { class: 'pli-text', text: T('intro') }), h('div', { class: 'pli-actions' }, [
          h('button', { class: 'pli-btn pli-btn-primary', type: 'button', text: T('gotIt'), onclick: function () { close(false); } })
        ]), foot(null)], { write: true });
        bubble.dataset.intro = '1';
        setState('welcome');
        announce(T('intro'));
        log('intro');
      }, 1200);
    }

    var api = {
      emit: emit,
      say: function (text, opts) { opts = opts || {}; var rule = Object.assign({ id: 'say-' + now(), text: text, level: 'hint' }, opts); route({ rule: rule, detail: opts.detail || {} }); },
      open: function () { if (!bubbleOpen()) { if (shatterRun) cancelShatter(); userOpen(); } },
      close: function () { close(false); },
      setContext: function (c, data) {
        if (ctx.context === c && !data) return;
        ctx.context = c; if (data) ctx.data = data;
        relocateSoon();
        queue = queue.filter(function (q) { return !q.rule.context || q.rule.context === c; });
        // Un conseil propre à l'écran précédent n'a plus de sens sur le nouvel écran.
        if (current && current.rule.context && current.rule.context !== c) close(false);
        updateLabel(); if (!queue.length && state === 'notice') setState('idle');
        log('context', c);
        if (L.retro && !isMuted() && c) {
          var label = (data && data.label) || c;
          if (!emit('context:enter', { context: c, label: label })) route({ rule: { id: 'pli-retro-' + c, context: c, level: 'hint', maxShows: 1, text: T('retroOffer', label),   // propre à cet écran : oubliée si on le quitte
            why: function () { return T('retro'); },
            actions: [{ label: T('retroYes'), keepOpen: true, run: function () { showHelp(); } }, { label: T('retroNo'), run: function () { } }] }, detail: {} });
        }
      },
      setState: setState,
      mute: mute, unmute: unmute, isMuted: isMuted,
      setFrequency: setFrequency, getFrequency: function () { return L.freq; },
      setRetro: setRetro, isRetro: function () { return !!L.retro; },
      relocate: function () { return relocate(); },
      minimize: function (on) { minimize(on === undefined ? true : on); }, restore: function () { minimize(false); }, isMinimized: function () { return !!L.mini; },
      setTheme: function (t) { root.setAttribute('data-theme', t || 'light'); },
      pause: function (on) { hostPaused = on === undefined ? true : !!on; syncMotion(); },
      addRules: function (rs) { o.rules = o.rules.concat(rs); },
      forget: forget,
      present: present,
      dismiss: dismiss,
      showVideo: showVideo,
      closeVideo: closeVideo,
      // Mesures cumulées (navigateur courant) : messages spontanés / demandés, fermetures, « pas utile », actions…
      stats: function () {
        var s = Object.assign({}, L.stats), said = (s['say:proactive'] || 0) + (s['say:asked'] || 0);
        s.said = said;
        s.actionRate = said ? Math.round(100 * (s.action || 0) / said) : 0;          // part des conseils suivis d'une action
        s.rejectRate = said ? Math.round(100 * ((s.dismiss || 0) + (s.useless || 0)) / said) : 0;
        s.spokenThisSession = S.spoken; s.budget = freq().budget; s.frequency = L.freq; s.retro = !!L.retro; s.mini = !!L.mini; s.place = spot;
        return s;
      },
      resetStats: function () { L.stats = {}; persist(); },
      get state() { return state; },
      // diagnostic de la veille (tests) : yeux affichés, phase, minuteries en cours, petits sauts joués dans la session
      sleepInfo: function () { return { napping: nap.on, phase: root.getAttribute('data-nap') || '', timers: napTimerCount(), hops: S.napHops || 0 }; },
      get context() { return ctx; },
      destroy: function () {
        clearTimeout(speakTimer); clearTimeout(idleTimer); clearTimeout(blinkTimer); clearTimeout(waveTimer); clearTimeout(glanceTimer); clearTimeout(typingTimer); clearTimeout(walkTimer); clearTimeout(homeTimer); clearTimeout(spotTimer);
        if (frame) cancelAnimationFrame(frame);
        if (curiousFrame) cancelAnimationFrame(curiousFrame);
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
        if (restoreHistory) restoreHistory();
        clearTimeout(writeTimer); clearMorph(); teardownScreen(); cancelShatter();
        napClear(); clearTimeout(nap.sync); nap.sync = 0;
        if (reduced.removeEventListener) reduced.removeEventListener('change', syncMotion);
        root.remove();
      }
    };
    ctx.pli = api;
    return api;
  }

  global.Pli = { registerContent: function (type, fn, opts) { CONTENT[type] = fn; if (opts && opts.digital) DIGITAL[type] = true; else delete DIGITAL[type]; }, create: create, i18n: I18N, svg: SVG, css: CSS, version: '0.14.0' };
})(typeof window !== 'undefined' ? window : this);
