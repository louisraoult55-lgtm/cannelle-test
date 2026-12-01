/* ============================================================
   CANNELLE WORLD — "PARLER À CANNELLE EN DIRECT" (chat scripté)
   Fichier 100% autonome : injecte sa propre bulle flottante et sa
   propre fenêtre de chat. index.html et style.css n'ont jamais
   besoin d'être modifiés pour ce fichier.

   ------------------------------------------------------------
   COMMENT ÇA MARCHE, EN CLAIR :
   Ce fichier ne touche jamais à commande.js : il relit simplement
   la liste des commandes déjà enregistrées par commande.js dans
   localStorage ("cannelleOrders") pour repérer celles qui
   correspondent au produit "Parler à Cannelle en direct", et en
   déduit tout seul quand le rendez-vous réservé arrive à échéance.

   Pas d'intelligence artificielle ici, volontairement : tout est
   scripté à l'avance (banque de répliques), dans le ton et les
   private jokes de Cannelle déjà établis ailleurs sur le site
   (nuggets, Shelby, les chaussettes, la couverture, la peur de
   l'eau...). Une fois le créneau réservé atteint, une bulle
   flottante apparaît ; en cliquant dessus, la conversation
   s'ouvre : Cannelle "se réveille", un vrai chrono de 10 minutes
   démarre, et jusqu'à 10 messages peuvent être échangés avant la
   fin automatique de la session.
   ============================================================ */

(function () {
  'use strict';

  const TC_ORDERS_KEY = 'cannelleOrders'; // écrit par commande.js, jamais réécrit ici
  const TC_LABEL = 'Parler à Cannelle en direct'; // doit rester identique à CM_PRODUCTS.talk.label dans commande.js
  const TC_SESSIONS_KEY = 'cannelleTalkSessions';
  // Photo de profil de Cannelle, utilisée PARTOUT dans ce chat : bulle
  // flottante, en-tête, avatar rond à côté de ses messages (façon
  // Instagram/WhatsApp), et le gros cercle de la salle d'attente. Dépose
  // simplement une photo carrée à cet emplacement exact, dans le dossier du
  // site — même image que la bulle IA gratuite (cannelle-ai.js), les deux
  // se mettent à jour automatiquement. Tant qu'aucune photo n'est présente,
  // un repli en silhouette de patte s'affiche à la place, jamais de vide.
  const TC_AVATAR_SRC = 'images/reseau/avatar-cannelle-01.webp';

  const TC_SESSION_SECONDS = 10 * 60; // vrai chrono de 10 minutes
  const TC_MAX_MESSAGES = 10; // jusqu'à 10 messages envoyés par la personne, comme annoncé à l'achat

  const TC_RUSH_COST = 300; // Nuggets pour réveiller Cannelle plus vite pendant qu'elle traîne

  // Un chien met du temps à écrire un message : jamais la même durée deux
  // fois, toujours entre 10 et 22 secondes, pour que ce soit crédible.
  function tcTypingDelay() {
    return 10000 + Math.floor(Math.random() * 12000);
  }
  // Combien de temps Cannelle traîne encore après l'heure du rendez-vous
  // avant d'arriver pour de vrai (entre 2 min et 2 min 40, proche de
  // l'exemple donné : ni instantané, ni interminable).
  function tcRandomWakeDelay() {
    return 120000 + Math.floor(Math.random() * 40000);
  }

  /* ============================================================
     1. BANQUE DE RÉPLIQUES DE CANNELLE
     ============================================================ */

  const TC_WAKE_LINES = [
    "Mmmh... c'est qui ? Ah, salut, attends deux secondes que je me réveille pour de vrai.",
    "Pile au milieu d'un rêve de nuggets, mais bon, pour toi je fais une exception. Salut !",
    "Une seconde, je retrouve ma couverture, et j'arrive.",
    "Alors ALORS. Qui ose déranger le sommeil d'un président officieux des États-Unis ? Ah, toi. Salut !",
    "Bonjour, chère fan officielle du plus beau chien du game. Désolé pour l'attente, la sieste était sérieuse."
  ];

  const TC_RECOGNITION_LINES = [
    "Bien sûr que je te reconnais, tu crois que j'oublierais l'odeur de la seule humaine qui compte vraiment ?",
    "Kira... comme si j'avais besoin qu'on me le dise, je le sais depuis toujours.",
    "Évidemment que je sais qui tu es. Tu es celle qui gratte derrière mes oreilles exactement là où il faut.",
    "Te reconnaître ? Je pourrais te reconnaître les yeux fermés, à l'odorat, à des kilomètres."
  ];

  const TC_SON_LINES = [
    "Fils, maman, tout ça... on n'a jamais eu besoin des papiers pour le savoir, hein ?",
    "Officiellement chien, officieusement ton fils à 100%, oui.",
    "Ça me touche à chaque fois que tu dis ça, même si je fais style que non.",
    "Fils un jour, fils toujours, même avec 34 km/h de pointe et une passion pour les nuggets."
  ];

  const TC_SHOCKED_LINES = [
    "Surprise, hein ? Disons que je gardais ça pour une occasion spéciale.",
    "Oui, je parle. Je préférais économiser mes mots pour les moments qui comptent vraiment, comme celui-ci.",
    "Choc culturel, je sais, mais fallait bien te le dire un jour.",
    "Étonnant, non ? Et pourtant je gère ça avec un calme olympien."
  ];

  const TC_WHY_NOT_REAL_LINES = [
    "Disons que je garde ça pour les grandes occasions, et toi, tu en es une.",
    "Si je parlais tout le temps, tu m'écouterais moins, la rareté ça a du charme, non ?",
    "Peut-être que je parle, juste... à ma façon, avec les yeux, la queue, les câlins.",
    "Un jour peut-être. En attendant, savoure, c'est une exclusivité rien que pour toi."
  ];

  const TC_STAY_IN_TOUCH_LINES = [
    "Pas besoin de numéro, reviens juste ici, je t'attendrai, promis.",
    "Ce chat restera toujours ouvert pour toi, tu n'as qu'à revenir.",
    "Mon numéro c'est cette page, tu peux revenir autant que tu veux.",
    "Toujours partante pour te reparler, tant qu'il me reste des nuggets pour tenir le coup."
  ];

  const TC_FOOD_LINES = [
    "Manger, toujours partant, tu connais la réponse avant même de demander.",
    "Si ça se mange, je suis intéressé. Si c'est un nugget, je suis TRÈS intéressé.",
    "J'ai un appétit de président officieux, c'est-à-dire illimité.",
    "Parle-moi encore de nourriture, mon cœur de chien s'emballe."
  ];

  const TC_WALK_LINES = [
    "Une balade ? Je signe tout de suite, où et quand.",
    "Rien de tel qu'une sortie pour marquer mon territoire, tu sais ce que c'est.",
    "Dehors c'est bien, mais ma couverture me manque déjà rien qu'à y penser.",
    "Promenade validée, à condition qu'on évite le quartier de Shelby."
  ];

  const TC_PLAY_LINES = [
    "Jouer, oui, mais seulement si ça ne dérange pas ma sieste de 15h.",
    "J'adore jouer, surtout à faire semblant de rapporter la balle et la garder pour moi.",
    "Un jouet en plus dans ma collection ne serait pas de refus, je précise juste comme ça.",
    "Je suis champion du monde toutes catégories de « qui-fait-semblant-de-courir-après-la-balle »."
  ];

  const TC_SLEEP_LINES = [
    "La sieste, mon sport national, je m'y entraîne tous les jours.",
    "Dormir, c'est un peu ma spécialité, avec la course à 34 km/h.",
    "Fatigué rien qu'en en parlant, tu vois l'effet que ça me fait.",
    "Ma couverture m'appelle, mais toi tu passes avant, pour l'instant."
  ];

  const TC_WEATHER_LINES = [
    "Tant que c'est pas de l'eau qui tombe du ciel, ça me va.",
    "S'il fait beau, sieste au soleil. S'il pleut, sieste sous la couette. Je m'adapte.",
    "Le froid, ça va, j'ai le poil pour ça. La flotte, en revanche, jamais.",
    "Peu importe le temps qu'il fait, mon programme reste le même : nuggets et sieste."
  ];

  const TC_MISS_YOU_LINES = [
    "Toi aussi tu me manques, mais chut, ça reste entre nous deux.",
    "Forcément que tu me manques, qui d'autre m'écoute parler de Shelby pendant des heures.",
    "Je garde une place au chaud sous la couverture pour toi, en attendant."
  ];

  const TC_THANKS_LINES = [
    "De rien, c'est le minimum syndical pour un président officieux.",
    "Avec plaisir, tu peux me remercier en nuggets si le cœur t'en dit.",
    "Je note ce merci, il rejoint ma collection de compliments mérités."
  ];

  const TC_LAUGH_LINES = [
    "Content de te faire rire, c'est mon deuxième talent après la course.",
    "Je sais, je sais, je suis hilarant sans même essayer.",
    "Ravi que ça te fasse marrer, moi aussi ça m'arrive de rire de moi-même."
  ];

  const TC_SAD_LINES = [
    "Hey, tout va bien ? Je peux envoyer une sieste réconfortante par la pensée si besoin.",
    "Je suis là, tu sais. Enfin, dans la mesure de mes moyens de chien, mais je suis là.",
    "Raconte-moi, ou pas, je suis doué pour juste écouter sans juger."
  ];

  const TC_TRICK_LINES = [
    "Assis, je maîtrise. Coucher, ça dépend de mon humeur du jour.",
    "Je fais surtout un tour de génie : celui de disparaître pile quand on veut me laver.",
    "Mon vrai talent c'est de voler des chaussettes sans un bruit, ça compte comme un tour."
  ];

  const TC_HOME_LINES = [
    "Chez toi, chez moi, chez ma couverture, c'est un peu tout pareil pour moi.",
    "La maison c'est bien, mais mon vrai chez-moi c'est là où sont les nuggets.",
    "J'ai investi toutes les pièces stratégiques de la maison, si tu vois ce que je veux dire."
  ];

  const TC_MUSIC_LINES = [
    "La seule musique que j'apprécie vraiment, c'est le bruit d'un paquet de nuggets qu'on ouvre.",
    "Je chante parfois, enfin, ça ressemble plus à un hurlement quand une sirène passe.",
    "Pas très musicien, mais très doué pour aboyer en rythme, ça compte non ?"
  ];

  const TC_JOKE_LINES = [
    "Pourquoi les chiens ne jouent jamais aux cartes ? Parce que Shelby triche toujours.",
    "Une blague de chien : je cours après ma queue, je ne l'attrape jamais, et pourtant je recommence. Voilà, c'est toute ma vie.",
    "Ma meilleure blague c'est de faire croire à tout le monde que je suis sage."
  ];

  const TC_NAME_LINES = [
    "Cannelle, comme l'épice, mais en beaucoup plus mignon.",
    "On m'appelle Cannelle, ou président officieux, les deux fonctionnent.",
    "Cannelle. Retiens bien ce nom, il va devenir légendaire."
  ];

  const TC_TEASE_LINES = [
    "Wow, direct comme ça ? Je préfère largement les compliments, pour info.",
    "Je choisis d'ignorer ça et de penser plutôt aux nuggets, bien plus agréable.",
    "Aïe, mon petit cœur de chien vient de se fissurer un peu, mais je survivrai."
  ];

  const TC_GENERAL_LINES = [
    "Bon, qu'est-ce qu'on raconte aujourd'hui ?",
    "Tu sais que je cours à 34 km/h de pointe chronométrée ? Personne ne me le demande jamais, alors je le dis moi-même.",
    "J'ai 6 kg de muscle pur, ne te fie pas à ma taille.",
    "Franchement, la vie de chien c'est fatigant. Entre les siestes et les siestes, je ne m'arrête jamais.",
    "Tu veux un scoop ? J'ai été président officieux des États-Unis, le temps d'une sieste. Vrai de vrai.",
    "Raconte-moi un truc marrant, moi j'ai déjà donné pour aujourd'hui.",
    "J'espère que tu ne caches pas de chaussettes, parce que moi si, plein.",
    "10 minutes ensemble, c'est court, mais c'est déjà 10 minutes de plus que ce que Shelby aura jamais.",
    "Franchement je suis flatté que tu paies pour me parler. Je vais essayer d'être à la hauteur.",
    "Au fait tu sais compter les nuggets qu'il me reste dans la journée ? Moi non plus, et ça m'angoisse un peu."
  ];

  const TC_NUGGET_LINES = [
    "Ah, tu parles de nourriture, tu as toute mon attention d'un coup.",
    "Les nuggets, c'est un peu ma seule vraie religion, tu vois.",
    "Si tu m'en apportais un jour, je crois que je pleurerais de joie, littéralement.",
    "Je ne dis jamais non à un nugget. Jamais. Retiens bien ça."
  ];

  const TC_SHELBY_LINES = [
    "Shelby ? On n'en parle pas ici, c'est mon repos.",
    "Shelby pense qu'il est plus rapide que moi. 34 km/h chronométrés disent le contraire.",
    "Disons juste que Shelby et moi, c'est une rivalité amicale. Très amicale. Presque pas du tout amicale."
  ];

  const TC_LOVE_LINES = [
    "Aw, tu vas me faire rougir sous le poil.",
    "C'est officiel, tu es sur la liste des humains que je tolère le plus.",
    "Je garderais bien ce message dans ma couverture pour le relire plus tard.",
    "Moi aussi je t'aime, mais chut, ne le répète à personne, ça ferait mauvais genre pour ma réputation.",
    "Je t'aime aussi, énormément, autant que les nuggets, c'est pour dire.",
    "Moi je t'adore depuis toujours, toi tu n'as juste jamais eu de preuve écrite avant aujourd'hui."
  ];

  const TC_COMPLIMENT_LINES = [
    "Je sais, je sais, pas besoin de me le dire, mais continue quand même.",
    "Merci, merci, je travaille beaucoup ma posture de sieste, ça se voit apparemment.",
    "Flatteuse. J'aime beaucoup ça chez toi, continue comme ça.",
    "34 km/h et jolie en plus, la nature a été généreuse avec moi, je te l'accorde."
  ];

  const TC_HOWAREYOU_LINES = [
    "Ça va super, si on oublie que Shelby existe encore, mais sinon nickel.",
    "Ça va, ça va, fatigué d'avoir autant dormi, tu sais ce que c'est.",
    "Impeccable, tant qu'il y a des nuggets quelque part sur cette planète."
  ];

  const TC_BYE_LINES = [
    "Déjà ? Bon, va falloir que j'aille dormir pour m'en remettre.",
    "À bientôt ! Je retourne surveiller le territoire, on sait jamais avec Shelby.",
    "Salut ! Pense à moi la prochaine fois que tu manges des nuggets, steuplé."
  ];

  const TC_AGE_LINES = [
    "J'ai 2 ans, mais mentalement je me sens beaucoup plus vieux, la sagesse d'un président officieux tu vois.",
    "Techniquement 2 ans. En âge de chien c'est beaucoup plus, mais chut, ça reste entre nous.",
    "Je préfère dire que j'ai l'âge de mes nuggets, c'est-à-dire éternellement jeune."
  ];

  const TC_DOING_LINES = [
    "Là maintenant ? Je discute avec toi, et accessoirement je surveille mon territoire.",
    "Je fais une pause stratégique entre deux siestes, comme d'habitude.",
    "Officiellement je me repose. Officieusement je réfléchis à comment avoir plus de nuggets."
  ];

  const TC_LOCATION_LINES = [
    "Je suis dans mon quartier général, autrement dit sous ma couverture.",
    "Là où il y a le plus de chances de trouver des nuggets, comme toujours.",
    "Sur mon territoire, à distance raisonnable de Shelby, comme il se doit."
  ];

  const TC_WHY_LINES = [
    "Pourquoi pas, c'est ma philosophie de vie.",
    "Bonne question. La vraie réponse : les nuggets, c'est toujours la réponse.",
    "Parce que je suis un président officieux, j'ai pas de comptes à rendre."
  ];

  const TC_QUESTION_GENERAL_LINES = [
    "Bonne question. Laisse-moi y réfléchir... bon en fait non, je préfère penser aux nuggets.",
    "Hmm, question sérieuse. Je dirais... 34 km/h, ça répond à tout en général.",
    "Je note ta question, elle rejoint la liste de celles auxquelles je répondrai un jour peut-être.",
    "Excellente question. Réponse tout aussi excellente : demande à Shelby, il croit tout savoir."
  ];

  const TC_GREETING_LINES = [
    "Bonjour toi ! J'espère que t'as pas oublié d'apporter des nuggets, on sait jamais.",
    "Salut salut, président officieux des États-Unis à ton service, enfin, ex-président, le temps d'une sieste.",
    "Coucou ! J'étais en pleine sieste stratégique, mais pour toi je fais une pause."
  ];

  const TC_SOCK_LINES = [
    "Les chaussettes, c'est un sujet sensible. Disons que j'en ai... quelques-unes en stock.",
    "Chaque chaussette volée a une histoire. Aucune ne sera jamais racontée."
  ];

  const TC_WATER_LINES = [
    "Alerte, sujet sensible : l'eau et moi, ça fait deux. Et les sirènes encore moins, je hurle direct.",
    "On change de sujet avant que je me mette à hurler comme un loup, s'il te plaît."
  ];

  const TC_VANISH_OPENERS = [
    "Attends, j'ai envie de nuggets, je reviens...",
    "Deux secondes, j'ai cru entendre le frigo s'ouvrir...",
    "Stop tout, ma couverture vient de bouger toute seule, je vérifie...",
    "Attends, je crois que j'ai senti l'odeur de nuggets, je reviens."
  ];

  const TC_VANISH_FOLLOWUPS = [
    "Bon, me revoilà. Fausse alerte, mais ça valait le coup de vérifier.",
    "Ok je suis de retour, où est-ce qu'on en était déjà ?",
    "Retour au poste ! Alors, on disait ?",
    "Alors, où on en était ?"
  ];

  const TC_END_LINES = [
    "Bon, je retourne à ma sieste, elle m'attend. Merci d'être passée, c'était top !",
    "10 minutes c'est court quand on a une vie de chien aussi remplie que la mienne. À charge de revanche !",
    "Et voilà, temps écoulé ! Au revoir, à la prochaine !",
    "Session terminée officiellement par le président officieux en personne. On se recroise vite !"
  ];

  // Petit "bag" anti-répétition : pioche dans un tableau sans jamais répéter
  // la même réplique deux fois de suite tant qu'il en reste d'autres.
  function tcMakeBag(arr) {
    let pool = [];
    return function next() {
      if (!pool.length) pool = arr.slice();
      const i = Math.floor(Math.random() * pool.length);
      return pool.splice(i, 1)[0];
    };
  }
  const tcNextGeneral = tcMakeBag(TC_GENERAL_LINES);
  const tcNextNugget = tcMakeBag(TC_NUGGET_LINES);
  const tcNextShelby = tcMakeBag(TC_SHELBY_LINES);
  const tcNextLove = tcMakeBag(TC_LOVE_LINES);
  const tcNextCompliment = tcMakeBag(TC_COMPLIMENT_LINES);
  const tcNextHowAreYou = tcMakeBag(TC_HOWAREYOU_LINES);
  const tcNextBye = tcMakeBag(TC_BYE_LINES);
  const tcNextGreeting = tcMakeBag(TC_GREETING_LINES);
  const tcNextSock = tcMakeBag(TC_SOCK_LINES);
  const tcNextWater = tcMakeBag(TC_WATER_LINES);
  const tcNextAge = tcMakeBag(TC_AGE_LINES);
  const tcNextDoing = tcMakeBag(TC_DOING_LINES);
  const tcNextLocation = tcMakeBag(TC_LOCATION_LINES);
  const tcNextWhy = tcMakeBag(TC_WHY_LINES);
  const tcNextQuestionGeneral = tcMakeBag(TC_QUESTION_GENERAL_LINES);
  const tcNextWake = tcMakeBag(TC_WAKE_LINES);
  const tcNextEnd = tcMakeBag(TC_END_LINES);
  const tcNextVanishOpener = tcMakeBag(TC_VANISH_OPENERS);
  const tcNextVanishFollowup = tcMakeBag(TC_VANISH_FOLLOWUPS);
  const tcNextFood = tcMakeBag(TC_FOOD_LINES);
  const tcNextWalk = tcMakeBag(TC_WALK_LINES);
  const tcNextPlay = tcMakeBag(TC_PLAY_LINES);
  const tcNextSleep = tcMakeBag(TC_SLEEP_LINES);
  const tcNextWeather = tcMakeBag(TC_WEATHER_LINES);
  const tcNextMissYou = tcMakeBag(TC_MISS_YOU_LINES);
  const tcNextThanks = tcMakeBag(TC_THANKS_LINES);
  const tcNextLaugh = tcMakeBag(TC_LAUGH_LINES);
  const tcNextSad = tcMakeBag(TC_SAD_LINES);
  const tcNextTrick = tcMakeBag(TC_TRICK_LINES);
  const tcNextHome = tcMakeBag(TC_HOME_LINES);
  const tcNextMusic = tcMakeBag(TC_MUSIC_LINES);
  const tcNextJoke = tcMakeBag(TC_JOKE_LINES);
  const tcNextName = tcMakeBag(TC_NAME_LINES);
  const tcNextTease = tcMakeBag(TC_TEASE_LINES);
  const tcNextRecognition = tcMakeBag(TC_RECOGNITION_LINES);
  const tcNextSon = tcMakeBag(TC_SON_LINES);
  const tcNextShocked = tcMakeBag(TC_SHOCKED_LINES);
  const tcNextWhyNotReal = tcMakeBag(TC_WHY_NOT_REAL_LINES);
  const tcNextStayInTouch = tcMakeBag(TC_STAY_IN_TOUCH_LINES);

  // Ordre volontaire : du plus spécifique au plus générique. Une vraie
  // question qui ne correspond à aucun sujet précis retombe quand même sur
  // une réplique "qui répond" (TC_QUESTION_GENERAL_LINES) plutôt qu'une
  // simple anecdote hors sujet — repérée au point d'interrogation.
  // Kira écrit vite, sans accents, sans apostrophes, avec des fautes de
  // conjugaison. On normalise donc le texte (minuscules, accents retirés,
  // apostrophes retirées) avant toute comparaison, pour que "N'est-ce pas ?"
  // et "Nest ce pas" matchent pareil, "Ça va ?" et "Ca va" aussi, etc.
  function tcNormalize(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/['’]/g, '');
  }

  function tcPickReply(userText) {
    // Si elle vient de poser une question de sa propre initiative, la
    // toute prochaine réponse de la personne réagit à CETTE question
    // précise, pas à la détection par mots-clés habituelle.
    if (tcActiveInitiativeReactions) {
      const pick = tcActiveInitiativeReactions();
      tcActiveInitiativeReactions = null;
      return pick;
    }
    const t = tcNormalize(userText);
    if (/nugget/.test(t)) return tcNextNugget();
    if (/shelby/.test(t)) return tcNextShelby();
    if (/chaussette|sock/.test(t)) return tcNextSock();
    if (/eau|mer\b|piscine|sirene|bain/.test(t)) return tcNextWater();
    if (/kira|tu me reconnais|me reconnais.tu|tu sais qui je suis|reconnais.tu/.test(t)) return tcNextRecognition();
    if (/mon fils|mon bebe|mon cheri|tes mon fils|tu es mon fils/.test(t)) return tcNextSon();
    if (/aime|amour|adore|love/.test(t)) return tcNextLove();
    if (/tu parles vraiment|comment tu parles|depuis quand tu parles|tu sais parler|tu peux parler|cest possible que tu parles|choqu/.test(t)) return tcNextShocked();
    if (/pourquoi tu (ne )?me parles pas en vrai|pourquoi tu parles pas (dans la vraie vie|vraiment)|parle.moi en vrai/.test(t)) return tcNextWhyNotReal();
    if (/ton numero|continuer a te parler|je peux te reparler|on peut se reparler|on peut continuer a se parler/.test(t)) return tcNextStayInTouch();
    if (/bete|idiote|idiot|nulle|nul\b|moche|stupide|debile/.test(t)) return tcNextTease();
    if (/beau|belle|mignon|adorable|craquant|magnifique/.test(t)) return tcNextCompliment();
    if (/au revoir|a bientot|bye|ciao|a plus/.test(t)) return tcNextBye();
    if (/ca va|comment tu vas|comment vas.tu|tout va bien|est.ce que tout va bien/.test(t)) return tcNextHowAreYou();
    if (/tu me manques|me manque|manques.tu/.test(t)) return tcNextMissYou();
    if (/merci/.test(t)) return tcNextThanks();
    if (/mdr|haha|hihi|lol|drole|marrant|rigolo/.test(t)) return tcNextLaugh();
    if (/triste|pas bien|deprim|dur en ce moment|fatiguee moralement/.test(t)) return tcNextSad();
    if (/quel age|ton age/.test(t)) return tcNextAge();
    if (/comment tu tappelles|ton nom|quel est ton nom/.test(t)) return tcNextName();
    if (/tu fais quoi|tu fais koi|quest.ce que tu fais|que fais.tu/.test(t)) return tcNextDoing();
    if (/ou es.tu|tes ou|tu es ou/.test(t)) return tcNextLocation();
    if (/promenade|balade|dehors|jardin|parc\b/.test(t)) return tcNextWalk();
    if (/jouer|jouet|jeu\b|balle/.test(t)) return tcNextPlay();
    if (/dormir|sieste|fatigu|sommeil/.test(t)) return tcNextSleep();
    if (/manger|faim|repas|croquette|nourriture|gouter/.test(t)) return tcNextFood();
    if (/temps quil fait|meteo|pluie|froid|chaud|soleil|neige/.test(t)) return tcNextWeather();
    if (/assis|donne la patte|fais le mort|roule|debout|un tour/.test(t)) return tcNextTrick();
    if (/maison|appartement|chez toi|chez moi/.test(t)) return tcNextHome();
    if (/musique|chanson|chante|chanter/.test(t)) return tcNextMusic();
    if (/blague|fais.moi rire/.test(t)) return tcNextJoke();
    if (/pourquoi/.test(t)) return tcNextWhy();
    if (/^\s*(bonjour|salut+|coucou|hello|hey|bjr|cc)\b/.test(t)) return tcNextGreeting();
    if (t.includes('?')) return tcNextQuestionGeneral();
    return tcNextGeneral();
  }

  /* ============================================================
     2. CSS INJECTÉ
     ============================================================ */

  const tcStyle = document.createElement('style');
  tcStyle.textContent = `
.tc-fab {
  position: fixed; bottom: 22px; right: 22px; z-index: 900;
  width: 58px; height: 58px; border-radius: 50%; border: none; cursor: pointer;
  background: #C97B3D; box-shadow: 0 8px 24px rgba(0,0,0,0.3);
  display: none; align-items: center; justify-content: center; overflow: hidden;
  font-family: 'Nunito', sans-serif;
}
.tc-fab.visible { display: flex; }
.tc-fab img { width: 100%; height: 100%; object-fit: cover; }
.tc-fab-badge {
  position: absolute; top: -3px; right: -3px; background: #E85C4A; color: #fff;
  border-radius: 50%; min-width: 20px; height: 20px; padding: 0 4px; font-size: 0.72rem;
  font-weight: 800; display: flex; align-items: center; justify-content: center;
  border: 2px solid #FFFDF9;
}
.tc-overlay {
  position: fixed; inset: 0; background: rgba(20,14,8,0.6); z-index: 5000;
  display: none; align-items: center; justify-content: center; padding: 16px;
}
.tc-overlay.active { display: flex; animation: tcFadeIn .2s ease; }
@keyframes tcFadeIn { from { opacity: 0; } to { opacity: 1; } }
.tc-panel {
  background: #FFFDF9; border-radius: 24px; width: 100%; max-width: 560px;
  height: min(700px, 88vh); max-height: 88vh;
  box-shadow: 0 30px 80px rgba(0,0,0,0.45); display: flex; flex-direction: column;
  overflow: hidden; font-family: 'Nunito', sans-serif;
  animation: tcPop .25s cubic-bezier(0.2,0.9,0.3,1.1);
}
@keyframes tcPop { from { transform: scale(0.94); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.tc-head {
  display: flex; align-items: center; gap: 13px; padding: 16px 20px;
  background: linear-gradient(135deg, #3A2A1E, #2A1D14); color: #F3E7D6; flex-shrink: 0;
}
.tc-head-avatar { position: relative; flex-shrink: 0; width: 50px; height: 50px; border-radius: 50%; }
.tc-head-avatar img { width: 50px; height: 50px; border-radius: 50%; object-fit: cover; display: block; border: 2px solid rgba(255,255,255,0.15); }
.tc-head-avatar-fallback { width: 100%; height: 100%; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: linear-gradient(160deg, #6B5142, #4A3628); color: #cbb89a; }
.tc-head-avatar-fallback svg { width: 60%; height: 60%; }
.tc-head-dot {
  position: absolute; bottom: 1px; right: 1px; width: 13px; height: 13px; border-radius: 50%;
  background: #6FCF6F; border: 2.5px solid #3A2A1E; transition: background .3s ease;
}
.tc-head-dot.tc-dot-absent { background: #E8A23D; }
.tc-head-info { flex: 1; min-width: 0; }
.tc-head-name { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.1rem; }
.tc-head-status { font-size: 0.78rem; color: #cbb89a; margin-top: 1px; }
.tc-head-timer {
  font-weight: 800; font-size: 0.95rem; background: rgba(255,255,255,0.14);
  padding: 5px 12px; border-radius: 999px; flex-shrink: 0; font-variant-numeric: tabular-nums;
}
.tc-head-timer.tc-low { background: #E85C4A; }
.tc-head-timer.tc-expired { animation: tcExpirePulse 0.9s ease-in-out 2; }
@keyframes tcExpirePulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.18); } }
.tc-head-close {
  background: none; border: none; color: #F3E7D6; font-size: 1.3rem; cursor: pointer;
  padding: 2px 6px; flex-shrink: 0; opacity: 0.75; transition: opacity .15s ease;
}
.tc-head-close:hover { opacity: 1; }
.tc-body {
  flex: 1; overflow-y: auto; padding: 20px 20px 16px; display: flex; flex-direction: column; gap: 10px;
  background:
    radial-gradient(circle at 15% 20%, rgba(201,123,61,0.05) 0%, transparent 45%),
    radial-gradient(circle at 85% 75%, rgba(201,123,61,0.05) 0%, transparent 45%),
    #FBF3E7;
}
@keyframes tcMsgIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
.tc-msg-row { display: flex; align-items: flex-end; gap: 7px; max-width: 100%; }
.tc-msg-row-cannelle { justify-content: flex-start; }
.tc-msg-row-user { justify-content: flex-end; }
.tc-msg-avatar {
  width: 26px; height: 26px; border-radius: 50%; overflow: hidden; flex-shrink: 0;
  background: #E8DCC4; box-shadow: 0 1px 3px rgba(58,42,30,0.15);
}
.tc-msg-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
.tc-msg-avatar-fallback { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: linear-gradient(160deg, #E8DCC4, #D8C4A0); color: #a08769; }
.tc-msg-avatar-fallback svg { width: 65%; height: 65%; }
.tc-msg { max-width: 78%; padding: 11px 15px; border-radius: 18px; font-size: 0.94rem; line-height: 1.45; animation: tcMsgIn .22s ease; box-shadow: 0 1px 2px rgba(58,42,30,0.05); }
.tc-msg-cannelle { align-self: flex-start; background: #fff; border: 1px solid #EBDCC4; border-bottom-left-radius: 5px; color: #3A2A1E; }
.tc-msg-user { align-self: flex-end; background: linear-gradient(135deg, #D28B4F, #C97B3D); color: #fff; border-bottom-right-radius: 5px; box-shadow: 0 3px 10px rgba(201,123,61,0.3); }
.tc-msg-system { align-self: center; background: rgba(58,42,30,0.08); color: #7a6a56; font-size: 0.78rem; padding: 6px 14px; border-radius: 999px; text-align: center; box-shadow: none; margin: 0 auto; }
.tc-typing-row { display: flex; align-items: flex-end; gap: 7px; }
.tc-typing { align-self: flex-start; display: flex; gap: 4px; padding: 12px 15px; background: #fff; border: 1px solid #EBDCC4; border-radius: 18px; border-bottom-left-radius: 5px; animation: tcMsgIn .22s ease; }
.tc-typing span { width: 6px; height: 6px; border-radius: 50%; background: #a08769; animation: tcBlink 1.2s infinite ease-in-out; }
.tc-typing span:nth-child(2) { animation-delay: .2s; }
.tc-typing span:nth-child(3) { animation-delay: .4s; }
@keyframes tcBlink { 0%, 80%, 100% { opacity: 0.25; } 40% { opacity: 1; } }
.tc-foot { padding: 12px 16px 16px; border-top: 1px solid #EBDCC4; flex-shrink: 0; background: #FFFDF9; }
.tc-foot-count { font-size: 0.72rem; color: #a08769; margin-bottom: 8px; text-align: right; }
.tc-foot-row { display: flex; align-items: center; gap: 10px; background: #F7EEDF; border-radius: 999px; padding: 5px 6px 5px 16px; border: 1px solid #EAD9BE; }
.tc-foot input {
  flex: 1; min-width: 0; border: none; padding: 8px 0;
  font-family: 'Nunito', sans-serif; font-size: 0.92rem; background: transparent; color: #3A2A1E;
}
.tc-foot input:focus { outline: none; }
.tc-foot input:disabled { opacity: 0.5; }
.tc-foot input::placeholder { color: #a08769; }
.tc-foot button.tc-send {
  border: none; background: #C97B3D; color: #fff; border-radius: 50%; width: 38px; height: 38px;
  display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0;
  transition: background .15s ease, transform .1s ease;
}
.tc-foot button.tc-send svg { width: 17px; height: 17px; transform: translateX(1px); }
.tc-foot button.tc-send:hover:not(:disabled) { background: #B8691F; }
.tc-foot button.tc-send:active:not(:disabled) { transform: scale(0.92); }
.tc-foot button.tc-send:disabled { opacity: 0.4; cursor: default; }
.tc-foot-ended { text-align: center; }
.tc-foot-ended button { width: 100%; }
.tc-wait-panel {
  padding: 20px 24px 30px; text-align: center; flex: 1; display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  background:
    radial-gradient(circle at 50% 30%, rgba(201,123,61,0.10) 0%, transparent 60%),
    radial-gradient(circle at 15% 85%, rgba(201,123,61,0.06) 0%, transparent 50%),
    radial-gradient(circle at 85% 80%, rgba(201,123,61,0.06) 0%, transparent 50%);
}
.tc-wait-avatar { position: relative; width: 168px; height: 168px; margin-bottom: 20px; }
.tc-wait-avatar-glow {
  position: absolute; inset: -14px; border-radius: 50%;
  background: radial-gradient(circle, rgba(201,123,61,0.22) 0%, transparent 72%);
  animation: tcBreathe 3.6s ease-in-out infinite;
}
.tc-wait-avatar-ring {
  position: absolute; inset: 0; border-radius: 50%; overflow: hidden;
  box-shadow: 0 16px 36px rgba(58,42,30,0.25); border: 4px solid #FFFDF9;
  animation: tcBreathe 3.6s ease-in-out infinite;
}
.tc-wait-avatar-ring img { width: 100%; height: 100%; object-fit: cover; display: block; filter: grayscale(0.25) brightness(0.9) saturate(0.9); }
.tc-wait-avatar-fallback {
  width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(160deg, #E8DCC4, #D8C4A0); color: #a08769;
}
.tc-wait-avatar-fallback svg { width: 58%; height: 58%; }
@keyframes tcBreathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.035); } }
.tc-wait-zzz { position: absolute; top: -6px; right: -10px; font-size: 2rem; z-index: 2; animation: tcZzzFloat 2.4s ease-in-out infinite; filter: drop-shadow(0 3px 6px rgba(58,42,30,0.25)); }
@keyframes tcZzzFloat { 0%, 100% { transform: translateY(0) rotate(-4deg); opacity: 0.85; } 50% { transform: translateY(-9px) rotate(4deg); opacity: 1; } }
.tc-wait-card { background: #F7EEDF; border: 1.5px dashed #D8C4A0; border-radius: 14px; padding: 12px 22px; margin-bottom: 20px; }
.tc-wait-label { font-size: 0.7rem; font-weight: 800; color: #a08769; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
.tc-wait-date { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.02rem; color: #3A2A1E; }
.tc-wait-count-label { font-size: 0.78rem; color: #8a7261; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; }
.tc-wait-count { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 2rem; color: #C97B3D; margin: 4px 0 14px; }
.tc-wait-panel p { font-size: 0.9rem; color: #6B5142; line-height: 1.55; margin: 0; max-width: 320px; }

.tc-wake-offer {
  align-self: center; max-width: 88%; background: #FFF6E8; border: 1.5px solid #EAD9BE; border-radius: 16px;
  padding: 14px 16px; text-align: center; display: flex; flex-direction: column; gap: 10px;
  box-shadow: 0 4px 14px rgba(58,42,30,0.08); animation: tcMsgIn .22s ease;
}
.tc-wake-offer-text { font-size: 0.86rem; color: #4A3628; font-weight: 700; line-height: 1.4; }
.tc-wake-offer-btn {
  border: none; background: #C97B3D; color: #fff; border-radius: 999px; padding: 9px 16px;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.84rem; cursor: pointer;
}
.tc-wake-offer-btn:hover { background: #B8691F; }
`;
  document.head.appendChild(tcStyle);

  /* ============================================================
     3. SESSIONS : LECTURE DES COMMANDES, SUIVI PROPRE
     ============================================================ */

  function tcReadOrders() {
    try { return JSON.parse(localStorage.getItem(TC_ORDERS_KEY) || '[]') || []; } catch (e) { return []; }
  }
  function tcLoadSessions() {
    try { return JSON.parse(localStorage.getItem(TC_SESSIONS_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function tcSaveSessions(sessions) {
    try { localStorage.setItem(TC_SESSIONS_KEY, JSON.stringify(sessions)); } catch (e) { /* silencieux */ }
  }
  function tcSlotDate(slot) {
    if (!slot || !slot.date || !slot.time) return null;
    const d = new Date(`${slot.date}T${slot.time}:00`);
    return isNaN(d.getTime()) ? null : d;
  }

  const TC_REMINDER_MS = 30 * 60 * 1000; // rappel envoyé dans la boîte de messages 30 min avant le rendez-vous
  const TC_REMINDER_5MIN_MS = 5 * 60 * 1000; // 2e message, 5 min avant, avec le bouton qui ouvre directement le panneau

  // Programme, une seule fois par commande, le message de rappel "30 minutes
  // avant" (voir messages.js / cannelleScheduleDelayedMessage). Si on rouvre
  // le site à moins de 30 minutes de l'échéance (donc après l'heure normale
  // d'envoi), le rappel part quand même, tout de suite, pour ne jamais le
  // manquer.
  function tcMaybeScheduleReminder(order, s) {
    if (s.reminderScheduled) return;
    if (typeof window.cannelleScheduleDelayedMessage !== 'function') return;
    const d = tcSlotDate(s.slot);
    if (!d) return;
    const reminderAt = d.getTime() - TC_REMINDER_MS;
    const delay = Math.max(1000, reminderAt - Date.now());
    window.cannelleScheduleDelayedMessage({
      key: 'talk-reminder-' + order.id,
      from: 'Cannelle',
      text: `Rappel : notre rendez-vous en direct, c'est dans 30 minutes (${s.slot.label || ''}) ! Sois prête, je me prépare déjà psychologiquement. Tu recevras un autre message juste avant le début, 5 minutes avant, avec un bouton pour rejoindre directement le salon de discussion.`
    }, delay);
    s.reminderScheduled = true;
  }

  // Programme, une seule fois par commande, le 2e message "5 minutes avant" :
  // celui-ci contient un vrai bouton (m.link, voir messages.js) qui ouvre
  // directement le panneau de discussion pour CE rendez-vous précis (via
  // cannelleTalkOpenFromMessage, tout en bas de ce fichier), sans avoir à
  // chercher la bulle flottante.
  function tcMaybeScheduleReminder5(order, s) {
    if (s.reminder5Scheduled) return;
    if (typeof window.cannelleScheduleDelayedMessage !== 'function') return;
    const d = tcSlotDate(s.slot);
    if (!d) return;
    const reminderAt = d.getTime() - TC_REMINDER_5MIN_MS;
    const delay = Math.max(1000, reminderAt - Date.now());
    window.cannelleScheduleDelayedMessage({
      key: 'talk-reminder-5min-' + order.id,
      from: 'Cannelle',
      text: `C'est bientôt l'heure ! Notre rendez-vous en direct commence dans 5 minutes. Clique sur le bouton ci-dessous pour patienter avec moi jusqu'au top départ.`,
      link: { label: 'Rejoindre le chat', action: 'cannelleTalkOpenFromMessage', arg: order.id }
    }, delay);
    s.reminder5Scheduled = true;
  }

  // Relit les commandes "Parler à Cannelle en direct" et met à jour l'état
  // local (pending/ready/used) en fonction de l'heure du rendez-vous. Ne
  // touche jamais à cannelleOrders, seulement à son propre suivi.
  function tcSync() {
    const orders = tcReadOrders().filter(o => o.label === TC_LABEL && o.slot);
    const sessions = tcLoadSessions();
    orders.forEach(order => {
      if (!order.id) return;
      if (!sessions[order.id]) {
        sessions[order.id] = { orderId: order.id, slot: order.slot, status: 'pending' };
      }
      const s = sessions[order.id];
      if (s.status === 'pending') {
        tcMaybeScheduleReminder(order, s);
        tcMaybeScheduleReminder5(order, s);
        const d = tcSlotDate(s.slot);
        if (d && Date.now() >= d.getTime()) {
          s.status = 'ready';
          // À partir de maintenant, Cannelle "arrive" mais prend son temps —
          // et surtout, le vrai chrono de 10 minutes démarre ICI, pas quand
          // elle se réveille : c'est tout l'intérêt de la blague, le temps
          // tourne même si elle traîne. Ces horodatages sont posés une seule
          // fois, pour que le décompte et l'offre de réveil restent cohérents
          // même si la personne ferme puis rouvre le panneau entre-temps.
          s.waitStartedAt = Date.now();
          s.wakeAt = s.waitStartedAt + tcRandomWakeDelay();
          s.chatEndsAt = s.waitStartedAt + TC_SESSION_SECONDS * 1000;
        }
      }
    });
    tcSaveSessions(sessions);
    return sessions;
  }

  function tcNextReady(sessions) {
    return Object.values(sessions)
      .filter(s => s.status === 'ready')
      .sort((a, b) => (tcSlotDate(a.slot) || 0) - (tcSlotDate(b.slot) || 0))[0] || null;
  }
  function tcNextPending(sessions) {
    return Object.values(sessions)
      .filter(s => s.status === 'pending')
      .sort((a, b) => (tcSlotDate(a.slot) || 0) - (tcSlotDate(b.slot) || 0))[0] || null;
  }

  /* ============================================================
     4. BULLE FLOTTANTE
     ============================================================ */

  document.body.insertAdjacentHTML('beforeend', `
    <button class="tc-fab" id="tc-fab" aria-label="Parler à Cannelle">
      <img src="${TC_AVATAR_SRC}" alt="" onerror="this.style.display='none'; this.parentElement.textContent='🐕';">
      <span class="tc-fab-badge" id="tc-fab-badge" style="display:none;"></span>
    </button>
    <div class="tc-overlay" id="tc-overlay"><div class="tc-panel" id="tc-panel"></div></div>
  `);
  const tcFab = document.getElementById('tc-fab');
  const tcOverlay = document.getElementById('tc-overlay');
  const tcPanelEl = document.getElementById('tc-panel');

  function tcRenderFab() {
    const sessions = tcSync();
    const ready = tcNextReady(sessions);
    const pending = tcNextPending(sessions);
    const badge = document.getElementById('tc-fab-badge');
    if (ready) {
      tcFab.classList.add('visible');
      badge.style.display = 'flex';
      badge.textContent = '!';
    } else if (pending) {
      tcFab.classList.add('visible');
      badge.style.display = 'none';
    } else {
      tcFab.classList.remove('visible');
    }
  }
  tcRenderFab();
  setInterval(tcRenderFab, 30000);
  window.addEventListener('focus', tcRenderFab);

  tcFab.addEventListener('click', () => {
    const sessions = tcSync();
    const ready = tcNextReady(sessions);
    if (ready) { tcOpenChat(ready); return; }
    const pending = tcNextPending(sessions);
    if (pending) { tcOpenWaitPanel(pending); return; }
  });

  function tcOpenModal() { tcOverlay.classList.add('active'); }
  function tcCloseModal() { tcOverlay.classList.remove('active'); tcPanelEl.innerHTML = ''; }
  tcOverlay.addEventListener('click', e => { if (e.target === tcOverlay) tcCloseModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && tcOverlay.classList.contains('active')) tcCloseModal(); });

  /* ---------- Écran d'attente (rendez-vous pas encore atteint) ---------- */

  function tcOpenWaitPanel(session) {
    tcPanelEl.innerHTML = `
      <div class="tc-head">
        <div class="tc-head-avatar"><img src="${TC_AVATAR_SRC}" alt="" onerror="tcAvatarFallback(this);"></div>
        <div class="tc-head-info">
          <div class="tc-head-name">Cannelle</div>
          <div class="tc-head-status">Rendez-vous à venir</div>
        </div>
        <button class="tc-head-close" id="tc-wait-close">✕</button>
      </div>
      <div class="tc-wait-panel">
        <div class="tc-wait-avatar">
          <div class="tc-wait-avatar-glow"></div>
          <div class="tc-wait-avatar-ring"><img src="${TC_AVATAR_SRC}" alt="" onerror="tcAvatarFallback(this);"></div>
          <span class="tc-wait-zzz">💤</span>
        </div>
        <div class="tc-wait-card">
          <div class="tc-wait-label">Rendez-vous réservé</div>
          <div class="tc-wait-date">${tcEscape(session.slot.label || '')}</div>
        </div>
        <div class="tc-wait-count-label">Ça commence dans</div>
        <div class="tc-wait-count" id="tc-wait-count">—</div>
        <p id="tc-wait-note">Reviens sur le site à ce moment-là : une bulle apparaîtra pour démarrer la conversation.</p>
      </div>
    `;
    document.getElementById('tc-wait-close').addEventListener('click', tcCloseModal);
    const countEl = document.getElementById('tc-wait-count');
    const noteEl = document.getElementById('tc-wait-note');
    let interval = null;
    function tick() {
      const d = tcSlotDate(session.slot);
      const remaining = d ? d.getTime() - Date.now() : 0;
      if (remaining <= 0) {
        // L'heure est arrivée pendant que la personne regardait ce panneau :
        // on enchaîne directement sur la vraie conversation, sans qu'elle ait
        // besoin de refermer puis recliquer sur la bulle.
        clearInterval(interval);
        const sessions = tcSync();
        tcOpenChat(sessions[session.orderId] || session);
        return;
      }
      const days = Math.floor(remaining / 86400000);
      const hours = Math.floor((remaining % 86400000) / 3600000);
      const mins = Math.floor((remaining % 3600000) / 60000);
      const secs = Math.floor((remaining % 60000) / 1000);
      if (days > 0) {
        countEl.textContent = `${days}j ${hours}h`;
      } else if (hours > 0) {
        countEl.textContent = `${hours}h ${String(mins).padStart(2, '0')}min`;
      } else {
        // Sous l'heure : vrai chrono qui défile seconde par seconde, plus
        // parlant pour les tout derniers instants avant le début.
        countEl.textContent = `${mins}min ${String(secs).padStart(2, '0')}s`;
        if (noteEl) noteEl.textContent = 'La conversation démarrera automatiquement ici, pas besoin de refermer cette fenêtre.';
      }
    }
    tick();
    interval = setInterval(() => { if (!tcOverlay.classList.contains('active')) { clearInterval(interval); return; } tick(); }, 1000);
    tcOpenModal();
  }

  /* ============================================================
     PONT — ouvre directement ce panneau (attente ou chat, selon
     l'heure) pour UN rendez-vous précis, depuis le bouton d'un
     message de la boîte (voir tcMaybeScheduleReminder5 plus haut
     et messages.js / m.link.action).
     ============================================================ */
  window.cannelleTalkOpenFromMessage = function (orderId) {
    if (!orderId) return;
    const sessions = tcSync();
    const s = sessions[orderId];
    if (!s) return;
    if (s.status === 'used') { tcOpenExpiredPanel(); return; }
    if (s.status === 'ready') tcOpenChat(s);
    else tcOpenWaitPanel(s);
  };

  // Panneau simple affiché quand on essaie de rouvrir une conversation déjà
  // terminée (ex. en recliquant sur le bouton d'un vieux message de rappel) :
  // pas question de revoir l'historique ni de relancer quoi que ce soit,
  // juste un message clair.
  function tcOpenExpiredPanel() {
    tcPanelEl.innerHTML = `
      <div class="tc-head">
        <div class="tc-head-avatar"><img src="${TC_AVATAR_SRC}" alt="" onerror="tcAvatarFallback(this);"></div>
        <div class="tc-head-info">
          <div class="tc-head-name">Cannelle</div>
          <div class="tc-head-status">Session terminée</div>
        </div>
        <button class="tc-head-close" id="tc-expired-close">✕</button>
      </div>
      <div class="tc-wait-panel">
        <div class="tc-wait-avatar">
          <div class="tc-wait-avatar-ring"><img src="${TC_AVATAR_SRC}" alt="" onerror="tcAvatarFallback(this);"></div>
        </div>
        <p>Session expirée.</p>
      </div>
    `;
    document.getElementById('tc-expired-close').addEventListener('click', tcCloseModal);
    tcOpenModal();
  }

  /* ---------- Conversation ---------- */

  function tcEscape(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  let tcTimerInterval = null;
  let tcRemaining = TC_SESSION_SECONDS;
  let tcMsgCount = 0;
  let tcEnded = false;
  let tcActiveSession = null;
  let tcWakeTimer = null;
  let tcOfferTimer = null;
  let tcOnline = false; // affiché "En ligne" / "Absent" dans l'en-tête
  let tcReplying = false; // une réponse (avec ou sans disparition) est en cours
  let tcPendingText = null; // dernier message envoyé pas encore traité (écrit pendant qu'elle est absente, ou pendant qu'elle répond déjà à un précédent)
  let tcReplyCycleIndex = 0; // compte les cycles de réponse (pas les messages) pour caler les 3 disparitions
  let tcVanishDurationQueue = []; // durées des 3 disparitions, dans l'ordre où elles doivent survenir
  let tcVanishTriggerCycles = []; // les 3 numéros de cycle tirés au hasard où une disparition doit se déclencher

  // Choisit 3 cycles de réponse distincts (parmi les 8 premiers, largement
  // suffisant sur une conversation de 10 messages) où une disparition doit
  // avoir lieu — comme ça elle "peut le faire à n'importe quel moment",
  // mais on garantit bien 3 disparitions au total, pas une de plus ou moins.
  function tcPickVanishCycles() {
    const pool = [1, 2, 3, 4, 5, 6, 7, 8];
    const picked = [];
    while (picked.length < 3 && pool.length) {
      const i = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(i, 1)[0]);
    }
    return picked;
  }

  function tcClearWakeTimers() {
    clearTimeout(tcWakeTimer);
    clearTimeout(tcOfferTimer);
    tcWakeTimer = null;
    tcOfferTimer = null;
  }

  // Centralise l'affichage "En ligne" (point vert) / "Absent" (point orange)
  // — la partie VISUELLE uniquement, sans toucher au vrai statut tcOnline.
  // Utile pour la mise en scène initiale : elle "a l'air" en ligne un court
  // instant, mais tant que ce n'est pas via tcSetOnlineStatus, elle ne
  // répondra pas vraiment si on lui écrit pendant ce court instant.
  function tcSetStatusDisplay(isOnline) {
    const statusEl = document.getElementById('tc-status');
    if (statusEl) statusEl.textContent = isOnline ? 'En ligne' : 'Absent';
    const avatarEl = document.getElementById('tc-head-avatar');
    if (avatarEl) {
      let dot = avatarEl.querySelector('.tc-head-dot');
      if (!dot) {
        avatarEl.insertAdjacentHTML('beforeend', '<span class="tc-head-dot"></span>');
        dot = avatarEl.querySelector('.tc-head-dot');
      }
      dot.classList.toggle('tc-dot-absent', !isOnline);
    }
  }

  // Version complète : met à jour l'affichage ET le vrai statut (tcOnline),
  // qui conditionne si elle répond vraiment tout de suite à un message —
  // utilisée partout SAUF pour la mise en scène cosmétique initiale.
  function tcSetOnlineStatus(isOnline) {
    tcOnline = isOnline;
    tcSetStatusDisplay(isOnline);
  }

  // Vrai si, d'après les horodatages réels (posés par tcSync), Cannelle est
  // déjà censée être arrivée avant même l'ouverture de ce panneau (ex. : la
  // personne rouvre le chat bien après son réveil naturel ou accéléré).
  function tcSessionAlreadyAwake(session) {
    if (!session || !session.wakeAt) return false;
    const effective = session.rushWakeAt ? Math.min(session.rushWakeAt, session.wakeAt) : session.wakeAt;
    return Date.now() >= effective;
  }

  function tcOpenChat(session) {
    tcActiveSession = session;
    tcMsgCount = 0;
    tcEnded = false;
    tcReplying = false;
    tcPendingText = null;
    tcReplyCycleIndex = 0;
    tcVanishDurationQueue = [108000, 40000, 80000]; // 1min48, 40s, 1min20 — dans cet ordre d'apparition
    tcVanishTriggerCycles = tcPickVanishCycles();
    tcActiveInitiativeReactions = null;
    tcInitiativesUsed = 0;
    clearTimeout(tcInitiativeTimer);
    tcPanelEl.innerHTML = `
      <div class="tc-head">
        <div class="tc-head-avatar" id="tc-head-avatar"><img src="${TC_AVATAR_SRC}" alt="" onerror="tcAvatarFallback(this);"></div>
        <div class="tc-head-info">
          <div class="tc-head-name">Cannelle</div>
          <div class="tc-head-status" id="tc-status">En ligne</div>
        </div>
        <div class="tc-head-timer" id="tc-timer">10:00</div>
        <button class="tc-head-close" id="tc-chat-close">✕</button>
      </div>
      <div class="tc-body" id="tc-body"></div>
      <div class="tc-foot" id="tc-foot">
        <div class="tc-foot-count" id="tc-foot-count">0 / ${TC_MAX_MESSAGES} messages</div>
        <div class="tc-foot-row">
          <input type="text" id="tc-input" placeholder="Écris ton message..." maxlength="200">
          <button class="tc-send" id="tc-send" aria-label="Envoyer">
            <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M3 11.5 20.5 3l-6 18-4-7-7.5-2.5z"/></svg>
          </button>
        </div>
      </div>
    `;
    document.getElementById('tc-chat-close').addEventListener('click', () => {
      tcCloseModal();
      clearInterval(tcTimerInterval);
      tcClearWakeTimers();
      clearTimeout(tcInitiativeTimer);
    });
    tcOpenModal();

    if (tcSessionAlreadyAwake(session)) {
      // Rouverture tardive : elle est déjà vraiment arrivée entre-temps,
      // pas besoin de rejouer la petite mise en scène "en ligne puis absente".
      tcSetOnlineStatus(true);
      tcAddSystem('Cannelle est en ligne.');
      tcAddMsg('cannelle', tcNextWake());
    } else {
      // Petite mise en scène de connexion : elle a l'air en ligne un court
      // instant (visuel seulement, tcOnline reste false — pas de vraie
      // réponse possible pendant ces 10 secondes), puis affiche "Absent" en
      // attendant sa vraie arrivée (gérée en tâche de fond par
      // tcScheduleWake ci-dessous, avec son propre délai réaliste).
      tcSetStatusDisplay(true);
      tcAddSystem('Cannelle est en ligne.');
      setTimeout(() => {
        // Si elle s'est déjà vraiment réveillée entre-temps (réveil accéléré
        // aux Nuggets, très rapide, ou réveil naturel si jamais plus court
        // que 10s), tcOnline est déjà passé à true : on ne doit surtout pas
        // revenir en arrière et réafficher "Absent" par-dessus.
        if (tcEnded || tcOnline) return;
        tcAddSystem("Tu es connectée. Cannelle n'est pas encore là.");
        tcSetOnlineStatus(false);
      }, 10000);
      tcScheduleWake(session);
    }

    // Le vrai chrono de 10 minutes démarre dès maintenant, pas seulement
    // quand elle arrive : c'est le principe même de la blague. Calculé à
    // partir de l'heure d'échéance réelle (session.chatEndsAt), pour rester
    // juste même si la fenêtre est refermée puis rouverte en cours de route.
    const endsAt = session.chatEndsAt || (Date.now() + TC_SESSION_SECONDS * 1000);
    tcRemaining = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
    tcStartTimer();
    // On peut écrire dès l'ouverture, même si elle n'est pas encore là — les
    // messages restent juste en attente, elle les découvrira à son arrivée.
    tcWireInput();
  }

  function tcBody() { return document.getElementById('tc-body'); }

  // Repli propre si la photo n'existe pas ou pas encore : remplace l'image
  // cassée par une silhouette de patte plutôt qu'un vide, pour que ça reste
  // joli même avant que la vraie photo soit ajoutée (voir tout en haut du
  // fichier pour le chemin exact où la déposer). PAW_SVG est une constante
  // globale définie dans common.js, chargé avant ce fichier.
  function tcAvatarFallback(imgEl) {
    imgEl.style.display = 'none';
    const wrap = imgEl.parentElement;
    if (!wrap || wrap.querySelector('.tc-msg-avatar-fallback, .tc-wait-avatar-fallback, .tc-head-avatar-fallback')) return;
    const ph = document.createElement('div');
    ph.className = wrap.classList.contains('tc-wait-avatar-ring') ? 'tc-wait-avatar-fallback'
      : wrap.classList.contains('tc-head-avatar') ? 'tc-head-avatar-fallback' : 'tc-msg-avatar-fallback';
    try { ph.innerHTML = (typeof PAW_SVG !== 'undefined' && PAW_SVG) ? PAW_SVG : ''; } catch (e) { /* silencieux */ }
    wrap.appendChild(ph);
  }
  window.tcAvatarFallback = tcAvatarFallback; // accessible depuis les onerror="" inline du HTML injecté

  function tcAvatarImgTag() {
    return `<img src="${TC_AVATAR_SRC}" alt="" onerror="tcAvatarFallback(this);">`;
  }

  function tcAddSystem(text) {
    const body = tcBody();
    if (!body) return;
    body.insertAdjacentHTML('beforeend', `<div class="tc-msg tc-msg-system">${tcEscape(text)}</div>`);
    body.scrollTop = body.scrollHeight;
  }
  function tcAddMsg(from, text) {
    const body = tcBody();
    if (!body) return;
    // Style messagerie (façon Instagram/WhatsApp) : un petit rond avec la
    // photo de Cannelle à côté de SES messages uniquement, jamais des tiens.
    const avatar = from === 'cannelle' ? `<div class="tc-msg-avatar">${tcAvatarImgTag()}</div>` : '';
    body.insertAdjacentHTML('beforeend', `
      <div class="tc-msg-row tc-msg-row-${from}">
        ${avatar}
        <div class="tc-msg tc-msg-${from}">${tcEscape(text)}</div>
      </div>
    `);
    body.scrollTop = body.scrollHeight;
  }
  function tcShowTyping() {
    const body = tcBody();
    if (!body) return;
    body.insertAdjacentHTML('beforeend', `
      <div class="tc-typing-row" id="tc-typing-row">
        <div class="tc-msg-avatar">${tcAvatarImgTag()}</div>
        <div class="tc-typing" id="tc-typing"><span></span><span></span><span></span></div>
      </div>
    `);
    body.scrollTop = body.scrollHeight;
  }
  function tcHideTyping() {
    const el = document.getElementById('tc-typing-row');
    if (el) el.remove();
  }

  /* ---------- Attente avant l'arrivée (avec offre de réveil accéléré) ---------- */

  function tcShowWakeOffer() {
    if (tcEnded || document.getElementById('tc-wake-offer')) return;
    const body = tcBody();
    if (!body) return;
    body.insertAdjacentHTML('beforeend', `
      <div class="tc-wake-offer" id="tc-wake-offer">
        <div class="tc-wake-offer-text">Envie que Cannelle se réveille plus vite ?</div>
        <button class="tc-wake-offer-btn" id="tc-wake-offer-btn" type="button">Réveiller pour ${TC_RUSH_COST.toLocaleString('fr-FR')} Nuggets</button>
      </div>
    `);
    body.scrollTop = body.scrollHeight;
    document.getElementById('tc-wake-offer-btn').addEventListener('click', tcBuyRushWake);
  }
  function tcRemoveWakeOffer() {
    const el = document.getElementById('tc-wake-offer');
    if (el) el.remove();
  }
  function tcBuyRushWake() {
    if (!tcActiveSession || tcEnded) return;
    const balance = window.cannelleGetNuggets ? window.cannelleGetNuggets() : 0;
    if (balance < TC_RUSH_COST) {
      tcAddSystem(`Il te manque ${(TC_RUSH_COST - balance).toLocaleString('fr-FR')} Nuggets pour réveiller Cannelle plus vite.`);
      return;
    }
    if (!(window.cannelleSpendNuggets && window.cannelleSpendNuggets(TC_RUSH_COST))) return;
    tcRemoveWakeOffer();
    tcAddSystem('Cannelle a été réveillé en douceur (merci les Nuggets) !');

    const rushAt = Date.now() + 4000 + Math.floor(Math.random() * 2000); // ~5 secondes (4 à 6s)
    const sessions = tcLoadSessions();
    if (sessions[tcActiveSession.orderId]) {
      sessions[tcActiveSession.orderId].rushWakeAt = rushAt;
      tcSaveSessions(sessions);
    }
    tcActiveSession.rushWakeAt = rushAt;
    clearTimeout(tcWakeTimer);
    tcWakeTimer = setTimeout(tcBeginWakeSequence, Math.max(0, rushAt - Date.now()));
  }

  // Gère toute l'attente entre "le rendez-vous est arrivé" et "Cannelle
  // parle vraiment" : programme le réveil naturel (session.wakeAt, posé une
  // fois pour toutes par tcSync), programme l'offre de réveil accéléré à
  // session.waitStartedAt + 20s, et rattrape correctement l'état si la
  // personne ferme puis rouvre le panneau en cours de route.
  function tcScheduleWake(session) {
    tcClearWakeTimers();
    const now = Date.now();
    let waitStartedAt = session.waitStartedAt;
    let wakeAt = session.wakeAt;
    if (!wakeAt) {
      // Filet de sécurité si jamais appelé sans être passé par tcSync avant.
      waitStartedAt = now;
      wakeAt = now + tcRandomWakeDelay();
      const sessions = tcLoadSessions();
      if (sessions[session.orderId]) {
        sessions[session.orderId].waitStartedAt = waitStartedAt;
        sessions[session.orderId].wakeAt = wakeAt;
        tcSaveSessions(sessions);
      }
      session.waitStartedAt = waitStartedAt;
      session.wakeAt = wakeAt;
    }
    const effectiveWakeAt = session.rushWakeAt ? Math.min(session.rushWakeAt, wakeAt) : wakeAt;
    if (now >= effectiveWakeAt) { tcBeginWakeSequence(); return; }
    tcWakeTimer = setTimeout(tcBeginWakeSequence, effectiveWakeAt - now);

    if (!session.rushWakeAt) {
      const offerAt = (waitStartedAt || now) + 20000;
      if (now >= offerAt) tcShowWakeOffer();
      else tcOfferTimer = setTimeout(tcShowWakeOffer, offerAt - now);
    }
  }

  // Combien de temps entre "elle est de retour" (statut + éventuel message
  // système) et son premier vrai message : jamais instantané, toujours une
  // tranche réaliste — même principe que le reste de la conversation.
  const TC_INITIATIVES = [
    {
      prompt: "Dis, ça fait quoi de parler avec moi comme ça, sérieusement ?",
      reactions: [
        "Content(e) de l'entendre, ça me touche plus que je ne le montre.",
        "Je le savais, je suis irrésistible même à l'écrit.",
        "Aw, pareil pour moi, même si d'habitude je fais style que non."
      ]
    },
    {
      prompt: "Tu te souviens de la première fois qu'on s'est vus ?",
      reactions: [
        "Moi je m'en souviens très bien, j'ai adoré direct, mais chut, ça reste entre nous.",
        "Un souvenir en or, je le garde précieusement sous ma couverture.",
        "Évidemment que je m'en souviens, ma mémoire de chien est meilleure que tu ne crois."
      ]
    },
    {
      prompt: "Raconte, tu fais quoi de beau en ce moment ?",
      reactions: [
        "Ça a l'air pas mal du tout, moi pendant ce temps je gérais des trucs de président officieux.",
        "Intéressant. Beaucoup moins intéressant que ma sieste de cet après-midi, mais intéressant quand même.",
        "Merci de partager, je note ça dans mes archives officielles de chien."
      ]
    },
    {
      prompt: "Avoue, je suis quand même le chien le plus stylé que tu connaisses, non ?",
      reactions: [
        "Voilà, enfin un peu de reconnaissance, merci.",
        "Je le savais déjà mais ça fait toujours plaisir de l'entendre.",
        "Retenu, noté, gravé dans le marbre officiel."
      ]
    },
    {
      prompt: "Sérieusement, tu m'apporterais des nuggets si je te le demandais gentiment ?",
      reactions: [
        "C'est tout ce que je voulais entendre, journée réussie.",
        "Parfait, je compte sur toi, foi de président officieux.",
        "Je savais que je pouvais te faire confiance pour l'essentiel."
      ]
    }
  ];
  // Anti-répétition sur QUEL sujet d'initiative elle choisit d'aborder.
  const tcNextInitiative = tcMakeBag(TC_INITIATIVES);

  let tcActiveInitiativeReactions = null; // bag-picker vers la réaction attendue à sa dernière question spontanée, ou null
  let tcInitiativeTimer = null;
  let tcInitiativesUsed = 0;
  const TC_INITIATIVE_MAX = 2; // reste léger, pas une question toutes les 10 secondes

  // Programme, très légèrement, une prise d'initiative de sa part pendant un
  // moment calme de la conversation (elle est vraiment en ligne, personne ne
  // vient de lui écrire). Plafonnée à TC_INITIATIVE_MAX par session.
  function tcMaybeScheduleInitiative() {
    clearTimeout(tcInitiativeTimer);
    if (tcEnded || !tcOnline || tcInitiativesUsed >= TC_INITIATIVE_MAX) return;
    const delay = 25000 + Math.floor(Math.random() * 30000); // 25 à 55s
    tcInitiativeTimer = setTimeout(tcSendInitiative, delay);
  }

  function tcSendInitiative() {
    if (tcEnded || !tcOnline || tcReplying) return;
    const init = tcNextInitiative();
    tcInitiativesUsed++;
    tcShowTyping();
    setTimeout(() => {
      if (tcEnded) return;
      tcHideTyping();
      tcAddMsg('cannelle', init.prompt);
      // La PROCHAINE réponse de la personne, quelle qu'elle soit, doit
      // réagir à CETTE question précise plutôt que retomber sur la
      // détection par mots-clés habituelle.
      tcActiveInitiativeReactions = tcMakeBag(init.reactions);
      tcMaybeScheduleInitiative();
    }, tcTypingDelay());
  }

  function tcArrivalDelay() {
    return 8000 + Math.floor(Math.random() * 6000);
  }

  // Étape 1 du réveil (naturel ou accéléré) : elle redevient "En ligne" et
  // le dit, mais met encore un peu de temps avant son premier vrai message
  // (tcArrivalDelay) — jamais un message instantané dès l'arrivée.
  function tcBeginWakeSequence() {
    if (tcEnded) return;
    tcClearWakeTimers();
    tcRemoveWakeOffer();
    tcAddSystem('Cannelle est de nouveau en ligne !');
    tcSetOnlineStatus(true);
    tcShowTyping();
    setTimeout(() => {
      if (tcEnded) return;
      tcHideTyping();
      tcAddMsg('cannelle', tcNextWake());
      // Si des messages étaient restés sans réponse pendant qu'elle n'était
      // pas là, elle les découvre à son arrivée et répond au plus récent.
      if (tcPendingText && !tcReplying) tcStartReply(tcPendingText);
      else tcMaybeScheduleInitiative();
    }, tcArrivalDelay());
  }

  function tcStartTimer() {
    clearInterval(tcTimerInterval);
    const timerEl = document.getElementById('tc-timer');
    tcTimerInterval = setInterval(() => {
      tcRemaining--;
      if (timerEl) {
        const m = Math.floor(Math.max(0, tcRemaining) / 60);
        const s = Math.max(0, tcRemaining) % 60;
        timerEl.textContent = `${m}:${String(s).padStart(2, '0')}`;
        timerEl.classList.toggle('tc-low', tcRemaining <= 60);
      }
      if (tcRemaining <= 0) { clearInterval(tcTimerInterval); tcEndSession('time'); }
    }, 1000);
  }

  // Lance un cycle de réponse pour CE texte précis, en tenant le drapeau
  // tcReplying à jour ; à la fin, s'il reste un message plus récent en
  // attente (écrit pendant qu'elle répondait, ou pendant une disparition),
  // enchaîne dessus tout seul.
  function tcStartReply(text) {
    tcReplying = true;
    tcPendingText = null;
    clearTimeout(tcInitiativeTimer); // elle ne relance pas une question pendant qu'elle répond déjà
    tcReplyTo(text, () => {
      tcReplying = false;
      if (tcEnded) return;
      if (tcPendingText && tcOnline) { tcStartReply(tcPendingText); return; }
      if (tcMsgCount >= TC_MAX_MESSAGES) { tcEndSession('count'); return; }
      tcMaybeScheduleInitiative();
    });
  }

  function tcWireInput() {
    const input = document.getElementById('tc-input');
    const send = document.getElementById('tc-send');
    if (!input || !send) return;
    function submit() {
      const text = input.value.trim();
      if (!text || tcEnded) return;
      tcAddMsg('user', text);
      input.value = '';
      tcMsgCount++;
      const countEl = document.getElementById('tc-foot-count');
      if (countEl) countEl.textContent = `${tcMsgCount} / ${TC_MAX_MESSAGES} messages`;
      if (tcMsgCount >= TC_MAX_MESSAGES) {
        // Le dernier message part quand même (et aura sa réponse si elle est
        // là pour la lire), mais on ne peut plus en envoyer d'autres après.
        input.disabled = true;
        send.disabled = true;
      }
      // Toujours possible d'écrire, même si elle n'est pas encore là ou
      // qu'elle est en train de répondre à un message précédent : le texte
      // attend simplement son tour (tcPendingText), elle ne répond jamais
      // instantanément de toute façon.
      if (tcOnline && !tcReplying) tcStartReply(text);
      else tcPendingText = text;
    }
    send.onclick = submit;
    input.onkeydown = e => { if (e.key === 'Enter') submit(); };
  }

  // Une tranche de secondes avant même que les petits points "en train
  // d'écrire" n'apparaissent — jamais une réaction instantanée à ce qu'on
  // vient d'envoyer, même quand elle est en ligne (jusqu'à 8 secondes).
  function tcPreTypingDelay() {
    return 2000 + Math.floor(Math.random() * 6000);
  }

  // Sur les 3 disparitions programmées pour cette conversation (voir
  // tcVanishTriggerCycles / tcVanishDurationQueue, posées dans tcOpenChat),
  // celle-ci se déclenche-t-elle à ce cycle de réponse précis ? Peut
  // survenir à n'importe quel moment de la conversation, mais toujours
  // exactement 3 fois au total.
  function tcReplyTo(userText, done) {
    tcReplyCycleIndex++;
    const doVanish = tcVanishTriggerCycles.includes(tcReplyCycleIndex) && tcVanishDurationQueue.length > 0;
    setTimeout(() => {
      if (tcEnded) return;
      tcShowTyping();
      // Même principe partout, y compris pour l'interruption qui précède
      // une disparition : elle met du temps à écrire, jamais instantané.
      setTimeout(() => {
        if (tcEnded) return;
        tcHideTyping();
        if (doVanish) {
          tcAddMsg('cannelle', tcNextVanishOpener());
          tcAddSystem('Cannelle est parti(e)...');
          tcSetOnlineStatus(false);
          const awayMs = tcVanishDurationQueue.shift();
          setTimeout(() => {
            if (tcEnded) return;
            tcAddSystem('Cannelle est de nouveau en ligne !');
            tcSetOnlineStatus(true);
            tcShowTyping();
            setTimeout(() => {
              if (tcEnded) return;
              tcHideTyping();
              tcAddMsg('cannelle', tcNextVanishFollowup());
              // Répond au texte le plus récent si un nouveau message est
              // arrivé entre-temps (envoyé pendant qu'elle n'était pas là).
              const toAnswer = tcPendingText || userText;
              tcPendingText = null;
              // Puis la vraie réponse, avec son propre temps de frappe réaliste.
              tcShowTyping();
              setTimeout(() => {
                if (tcEnded) return;
                tcHideTyping();
                tcAddMsg('cannelle', tcPickReply(toAnswer));
                done();
              }, tcTypingDelay());
            }, tcArrivalDelay());
          }, awayMs);
        } else {
          tcAddMsg('cannelle', tcPickReply(userText));
          done();
        }
      }, tcTypingDelay());
    }, tcPreTypingDelay());
  }


  function tcEndSession(reason) {
    if (tcEnded) return;
    tcEnded = true;
    clearInterval(tcTimerInterval);
    tcClearWakeTimers();
    clearTimeout(tcInitiativeTimer);
    tcHideTyping();
    tcRemoveWakeOffer();

    if (reason === 'time') {
      // Effet visuel sur le chrono : "Écoulé" à la place de 0:00, avec un
      // petit pulse pour marquer le coup.
      const timerEl = document.getElementById('tc-timer');
      if (timerEl) {
        timerEl.textContent = 'Écoulé';
        timerEl.classList.add('tc-low', 'tc-expired');
      }
      tcAddSystem('⏰ Temps écoulé !');
      tcAddMsg('cannelle', tcNextEnd());
    } else if (reason === 'count') {
      // Demande explicite : pas de mise en scène, juste ce message-là, et
      // le panneau reste ouvert (bouton Fermer) plutôt que de se refermer
      // tout seul.
      tcAddSystem("Tu n'as plus de messages disponibles. La discussion est terminée.");
    } else {
      tcAddSystem('— Fin de la conversation —');
      tcAddMsg('cannelle', tcNextEnd());
    }

    const statusEl = document.getElementById('tc-status');
    if (statusEl) statusEl.textContent = 'Session terminée';
    const dotEl = document.querySelector('#tc-head-avatar .tc-head-dot');
    if (dotEl) dotEl.remove();
    const foot = document.getElementById('tc-foot');
    if (foot) {
      foot.innerHTML = `<div class="tc-foot-ended"><button class="btn-primary" id="tc-end-close">Fermer</button></div>`;
      document.getElementById('tc-end-close').addEventListener('click', tcCloseModal);
    }
    if (tcActiveSession) {
      const sessions = tcLoadSessions();
      if (sessions[tcActiveSession.orderId]) {
        sessions[tcActiveSession.orderId].status = 'used';
        sessions[tcActiveSession.orderId].usedAt = Date.now();
        tcSaveSessions(sessions);
      }
    }
    tcRenderFab();
  }

  /* ============================================================
     5. OUTILS DE PRÉVISUALISATION (mode créateur — voir creator.js,
     onglet "Chat live"). Jamais utilisés par une visiteuse normale,
     seulement par Louis pour voir en direct ce que ça donne, sans
     attendre un vrai rendez-vous ni les 30 minutes du rappel.
     ============================================================ */

  // Fabrique commune : cale (ou crée, si aucune commande "Parler à Cannelle
  // en direct" n'existe encore) un rendez-vous dans `seconds` secondes, et
  // réinitialise son suivi pour rejouer le scénario depuis le début.
  // Utilisée à la fois par "Lancer l'aperçu" et par l'aperçu du message des
  // 5 minutes ci-dessous, chacun avec son propre nombre de secondes.
  function tcForceSlotIn(seconds) {
    const secs = Math.max(3, parseInt(seconds, 10) || 10);
    const target = new Date(Date.now() + secs * 1000);
    const dateKey = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`;
    const timeKey = `${String(target.getHours()).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`;
    const formatted = target.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const slot = { date: dateKey, time: timeKey, label: `${formatted} à ${timeKey}` };

    const orders = tcReadOrders();
    let order = orders.find(o => o.label === TC_LABEL);
    if (!order) {
      order = {
        id: 'test-' + Date.now(), label: TC_LABEL, payLabel: 'Outil de test (mode créateur)',
        slot, status: 'Commande enregistrée', date: new Date().toISOString()
      };
      orders.push(order);
    } else {
      order.slot = slot;
    }
    try { localStorage.setItem(TC_ORDERS_KEY, JSON.stringify(orders)); } catch (e) { /* silencieux */ }

    const sessions = tcLoadSessions();
    sessions[order.id] = { orderId: order.id, slot, status: 'pending', reminderScheduled: false, reminder5Scheduled: false };
    tcSaveSessions(sessions);
    return { order, slot, seconds: secs };
  }

  window.cannelleTalkForceSlotSoon = function (seconds) {
    const res = tcForceSlotIn(seconds);
    tcRenderFab();
    return { ok: true, label: res.slot.label, seconds: res.seconds, orderId: res.order.id };
  };

  // Déclenche, en aperçu, le message de rappel "30 minutes avant" dans la
  // boîte de messages — avec une clé toujours unique, pour ne jamais
  // interférer avec un vrai rappel déjà programmé pour un vrai rendez-vous.
  window.cannelleTalkPreviewReminder30 = function () {
    if (typeof window.cannelleScheduleDelayedMessage !== 'function') return false;
    const orders = tcReadOrders().filter(o => o.label === TC_LABEL && o.slot);
    const label = orders.length ? orders[orders.length - 1].slot.label : 'ton prochain rendez-vous';
    window.cannelleScheduleDelayedMessage({
      key: 'talk-reminder-preview-' + Date.now(),
      from: 'Cannelle',
      text: `Rappel : notre rendez-vous en direct, c'est dans 30 minutes (${label}) ! Sois prête, je me prépare déjà psychologiquement. Tu recevras un autre message juste avant le début, 5 minutes avant, avec un bouton pour rejoindre directement le salon de discussion.`
    }, 1000);
    return true;
  };

  // Déclenche, en aperçu, le message "5 minutes avant" — avec son VRAI
  // bouton fonctionnel. Recale systématiquement le rendez-vous à VRAIMENT
  // 5 minutes à partir de maintenant (indépendamment de ce que "Lancer
  // l'aperçu" a pu régler avant), pour que l'attente simulée soit fidèle à
  // la réalité : cliquer sur le bouton du message tout de suite ouvre bien
  // le panneau d'attente avec 5 minutes à attendre, pas la conversation
  // directement.
  window.cannelleTalkPreviewReminder5 = function () {
    if (typeof window.cannelleScheduleDelayedMessage !== 'function') return false;
    const res = tcForceSlotIn(TC_REMINDER_5MIN_MS / 1000);
    tcRenderFab();
    window.cannelleScheduleDelayedMessage({
      key: 'talk-reminder-5min-preview-' + Date.now(),
      from: 'Cannelle',
      text: `C'est bientôt l'heure ! Notre rendez-vous en direct commence dans 5 minutes. Clique sur le bouton ci-dessous pour patienter avec moi jusqu'au top départ.`,
      link: { label: 'Rejoindre le chat', action: 'cannelleTalkOpenFromMessage', arg: res.order.id }
    }, 1000);
    return true;
  };

  // Passe directement le chrono des 10 minutes à "Écoulé", sans attendre —
  // uniquement utile pendant qu'une vraie conversation est ouverte
  // (tc-panel affiché), pour vérifier tout de suite le rendu de fin de
  // session sans patienter 10 minutes.
  window.cannelleTalkSkipTimer = function () {
    if (!tcActiveSession || tcEnded) return false;
    tcRemaining = 0;
    tcEndSession('time');
    return true;
  };

})();
