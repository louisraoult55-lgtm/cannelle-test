/* ============================================================
   CANNELLE WORLD — PÉTITIONS
   Fichier 100% autonome : injecte son propre CSS et son propre
   HTML dans la section #petition au chargement.
   index.html et style.css n'ont jamais besoin d'être modifiés
   pour les pétitions.

   Signer une pétition (n'importe laquelle, la première fois)
   débloque la photo d'album "secret-5", exactement comme
   l'indice déjà écrit dans album.js le promettait.

   ------------------------------------------------------------
   AJOUTER UNE PÉTITION : rajoute un objet dans PETITIONS
   ci-dessous, avec une clé unique. Rien d'autre à toucher.
   ============================================================ */

(function () {
  'use strict';

  const PT_IMG_DIR = 'images/petitions/';
  const PT_SIGNED_KEY = 'cannellePetitionsSigned';
  // Anciennes signatures conservées ; les nouvelles intrusions ajoutent un pourcentage.
  const PT_ACCOUNTS_KEY = 'cannellePetitionsExtraAccounts';
  const PT_HACK_DATA_KEY = 'cannellePetitionsHackV2';
  // Prénom + nom, mémorisés une fois signés — juste pour ne pas avoir à les retaper à
  // chaque nouvelle pétition (comme sur un vrai site de pétitions).
  const PT_SIGNER_KEY = 'cannellePetitionsSignerName';
  // Commentaires postés par la visiteuse (un seul par pétition, ajouté après signature).
  const PT_USER_COMMENTS_KEY = 'cannellePetitionsUserComments';
  // Pétitions déjà partagées (bouton grisé + coche verte une fois fait).
  const PT_SHARED_KEY = 'cannellePetitionsShared';
  // Horodatage jusqu'auquel le popup d'exploit reste en repos après un cycle complet
  // fermé sans acceptation, ou après un échec du mini-jeu (5 minutes).
  const PT_EXPLOIT_COOLDOWN_KEY = 'cannellePetitionsExploitCooldown';
  // La séquence insistante (message initial + deux relances) ne peut se produire
  // qu'une seule fois sur ce navigateur, même après fermeture ou rechargement.
  const PT_EXPLOIT_INTRO_DONE_KEY = 'cannellePetitionsExploitIntroDone';
  // Maximum trois parties de piratage consécutives sur l'ensemble des pétitions,
  // puis une heure de repos avant le retour de l'inconnu.
  const PT_HACK_USAGE_KEY = 'cannellePetitionsHackUsage';
  // Le mode créateur peut avancer l'ouverture d'une pétition. La valeur enregistrée
  // est son véritable instant de mise en ligne, utilisé aussi pour démarrer l'engouement.
  const PT_UNLOCK_OVERRIDES_KEY = 'cannellePetitionsUnlockOverrides';
  // Réglages manuels de progression, posés depuis le petit panneau réglages de la
  // page (voir plus bas) : { [clé]: { pct, setAt } }. Une fois réglée, une pétition
  // continue de progresser normalement depuis ce nouveau point de départ.
  const PT_PCT_OVERRIDES_KEY = 'cannellePetitionsPctOverrides';
  // Objectif (nombre maximal de signatures) et vitesse de progression par heure,
  // réglables à la main depuis le panneau — mêmes principes que ci-dessus.
  const PT_GOAL_OVERRIDES_KEY = 'cannellePetitionsGoalOverrides';
  const PT_SPEED_OVERRIDES_KEY = 'cannellePetitionsSpeedOverrides';
  // Configuration de ce qui doit se passer à la toute première visite jamais faite
  // (distincte des réglages "état actuel" ci-dessus) : à quel pourcentage chaque
  // pétition doit démarrer, réglable à l'avance, avant même qu'une seule visite
  // n'ait eu lieu.
  const PT_FIRST_VISIT_CONFIG_KEY = 'cannellePetitionsFirstVisitConfig';
  // Ne s'exécute qu'une seule fois, à la toute première visite jamais faite sur ce
  // navigateur : répartit les pétitions à des stades de progression variés et en
  // marque une déjà terminée, pour que le site ait l'air vivant dès le premier coup
  // d'œil plutôt que tout à un stade similaire.
  const PT_FIRST_VISIT_KEY = 'cannellePetitionsFirstVisitDone';

  /* Date de référence fictive du "lancement" des pétitions, sert
     uniquement à faire grimper les compteurs tout seuls avec le temps,
     de façon calculée (jamais aléatoire), pour que ça ait l'air d'un
     site vivant sans jamais rien avoir à stocker. */
  const PT_LAUNCH_TS = new Date('2026-06-01T00:00:00').getTime();

  /* ============================================================
     1. LES PÉTITIONS
     ============================================================ */


  function ptEditorialRefundAt() {
    if(window.CannelleEditorial) return window.CannelleEditorial.petitionAt();
    try {
      const state=JSON.parse(localStorage.getItem('cannelleEditorialCampaignV2')||'null');
      if(!state || !Number.isFinite(state.start))return 0;
      const d=new Date(state.start);d.setDate(d.getDate()+35);d.setHours(14,1,0,0);
      return Date.now()>=d.getTime()?d.getTime():0;
    } catch(_){return 0;}
  }
  function ptEditorialMedia(p) {
    return p.img ? `<img src="${PT_IMG_DIR}${p.img}" alt="${ptEscape(p.title)}">` : '<div style="height:100%;min-height:130px;display:grid;place-items:center;background:#ece3d4;color:#66503a;font:700 14px sans-serif;letter-spacing:.08em">LA VOIX DES LECTEURS</div>';
  }

  const PETITIONS_ALL = [
{
  "key": "remboursement-livre",
  "title": "Remboursez le livre inachevé de Cannelle",
  "img": "",
  "teaser": "Une autobiographie qui s’arrête sur « lorsque », sans suite annoncée : les lecteurs demandent le remboursement de Des biscottes à la gloire.",
  "story": [
    "Nous avons découvert une enfance aux biscottes, une ascension prometteuse et une phrase qui ne se termine pas. Cannelle reconnaît s’être endormi pendant l’écriture de son autobiographie. Aucun chapitre complémentaire n’est annoncé.",
    "Nous demandons que les acheteurs puissent obtenir le remboursement de l’édition papier ou numérique inachevée, et que sa description indique clairement l’absence de fin. Il ne s’agit pas de punir une sieste, mais de respecter les lecteurs qui ont payé pour une histoire complète.",
    "Si la pétition atteint son objectif, les achats enregistrés des éditions papier et numérique seront remboursés en Nuggets le lendemain à 10 h. Chaque édition est remboursée une seule fois, au prix réellement payé. Les lecteurs conservent leur exemplaire."
  ],
  "goal": 2000,
  "baseCount": 0,
  "growthPerHour": 10,
  "capBeforeGoal": 50,
  "comments": [
    {
      "name": "Léa M.",
      "text": "J’ai rechargé la page trois fois. C’était donc bien la fin."
    },
    {
      "name": "Odile P.",
      "text": "Il pourrait au moins terminer sa phrase avant sa prochaine sieste."
    }
  ],
  "articleKey": "livre-inacheve"
},
    {
      key: 'nuggets-gratuits',
      title: 'Nuggets gratuits à vie pour tous les chiens',
      img: 'nuggets-gratuits.webp',
      teaser: "Une injustice vieille comme le monde : pourquoi les chiens doivent-ils encore quémander alors que la science a prouvé leur amour inconditionnel pour le nugget ?",
      story: [
        "Depuis la nuit des temps, le chien regarde. Il attend. Il espère, les yeux grands ouverts, qu'un nugget tombe enfin de la table. Cannelle, lui, a décidé de dire stop.",
        "Cette pétition demande la mise en place d'une distribution gratuite et illimitée de nuggets pour l'ensemble de la population canine mondiale, financée par un impôt symbolique sur les propriétaires qui mangent devant leur chien sans partager.",
        "Des études sérieuses (menées par Cannelle lui-même, dans son salon, sur un échantillon d'un seul chien) démontrent un lien direct entre l'accès aux nuggets et le bonheur canin. Il est temps d'agir."
      ],
      goal: 50000,
      baseCount: 49900,
      growthPerHour: 7,
      capBeforeGoal: 50,
      comments: [
        { name: 'Marina T.', text: "Signé les yeux fermés. Mon chien me regarde différemment depuis que je lui ai lu cette pétition à voix haute." },
        { name: 'Fabien K.', text: "L'étude scientifique sur un échantillon d'un seul chien, c'est ce qui m'a convaincu. Rigueur totale." },
        { name: 'Odile P.', text: "Mon vétérinaire n'est pas au courant de cette pétition et je pense que ça devrait changer." }
      ]
    },
    {
      key: 'candidature-presidentielle',
      title: "Candidature officielle de Cannelle à l'élection présidentielle des États-Unis",
      img: 'candidature-presidentielle.webp',
      teaser: "Un programme clair, un casier judiciaire vierge, et 34 km/h de pointe pour tenir les délais. Que demander de plus à un chef d'État ?",
      story: [
        "Cannelle se porte officiellement candidat à la prochaine élection présidentielle des États-Unis, sur un programme simple : sieste obligatoire à la Maison-Blanche, nuggets classés denrée stratégique, et zéro promesse non tenue (parce qu'aucune promesse ne sera jamais faite, stratégie imparable).",
        "Cette pétition demande l'inscription officielle de sa candidature sur les bulletins de vote, malgré quelques obstacles administratifs mineurs (nationalité, âge légal, le fait d'être un chien).",
        "L'équipe de campagne, composée exclusivement de Cannelle lui-même, promet un mandat calme, une politique étrangère fondée sur la sieste partagée, et aucun débat télévisé qui dépasse l'heure du repas."
      ],
      goal: 15000,
      baseCount: 14920,
      growthPerHour: 21,
      capBeforeGoal: 50,
      comments: [
        { name: 'Grégoire L.', text: "Premier candidat de l'Histoire à ne jamais avoir menti. Ça mérite au moins un second tour." },
        { name: 'Nadia F.', text: "Le programme est court mais je n'ai jamais rien lu d'aussi convaincant." },
        { name: 'Paul-Émile V.', text: "34 km/h de pointe pour fuir les journalistes, c'est déjà plus que la moyenne du secteur." }
      ]
    },
    {
      key: 'prison-abandon',
      title: "Des peines de prison plus lourdes pour l'abandon d'un chien",
      img: 'prison-abandon.webp',
      teaser: "Un engagement pris le jour de l'adoption, brisé sur le bord d'une route. Cannelle demande que la loi le prenne enfin au sérieux.",
      story: [
        "Cannelle n'a jamais connu l'abandon, et c'est bien pour ça qu'il porte la voix de ceux qui en portent encore les séquelles : de vraies peines de prison pour les personnes qui abandonnent leur chien, pas de simples amendes qu'on paie et qu'on oublie.",
        "Cette pétition demande un alourdissement clair des sentences existantes, pour que la loi pèse enfin autant que l'engagement pris le jour de l'adoption.",
        "Aucune excuse n'est recevable ici, ni le déménagement, ni les vacances, ni « il grandissait trop vite ». Un chien, ça s'engage, ça ne se dépose pas."
      ],
      goal: 50000,
      baseCount: 31850,
      growthPerHour: 21,
      capBeforeGoal: 3000,
      comments: [
        { name: 'Camille R.', text: "Bénévole en refuge depuis 6 ans. Signé sans hésiter une seconde." },
        { name: 'Thibault N.', text: "Le jour de l'adoption, c'est un engagement, pas un essai gratuit. Merci pour cette pétition." },
        { name: 'Élodie V.', text: "Ça devrait être une évidence depuis longtemps. Bien content que Cannelle porte le sujet." }
      ]
    },
    {
      key: 'amour-sucre-saison-2',
      title: "Une deuxième saga pour Amour Sucré",
      img: 'amour-sucre-saison-2.webp',
      teaser: "Des années à espérer. Une communauté entière qui attend. Cannelle a décidé de prendre les choses en main.",
      story: [
        "Cannelle a passé (avec l'aide de sa propriétaire, il faut être honnête) un temps considérable sur Amour Sucré, et refuse d'accepter que l'histoire s'arrête là où elle s'est arrêtée.",
        "Cette pétition demande officiellement le lancement d'une deuxième saga, avec de nouveaux personnages, de nouvelles intrigues, et si possible un peu moins d'attente entre deux épisodes.",
        "Aucune exigence particulière sur le scénario n'est formulée ici, juste la promesse d'une communauté entière prête à tout relire depuis le début le jour où ça sortira."
      ],
      goal: 35000,
      baseCount: 24680,
      growthPerHour: 21,
      capBeforeGoal: 3800,
      comments: [
        { name: 'Lisa M.', text: "J'attends ce jour depuis si longtemps que j'ai presque peur d'y croire. Signé évidemment." },
        { name: 'Chloé D.', text: "Toute une génération est derrière cette pétition, ils ne peuvent pas nous ignorer indéfiniment." },
        { name: 'Sarah B.', text: "Cannelle qui milite pour Amour Sucré, c'est exactement le genre de combat qu'on n'attendait pas et qu'on adore." }
      ]
    },
    {
      key: 'plus-grand-chihuahua',
      title: 'Reconnaissance officielle de Cannelle comme le plus grand chihuahua du monde',
      img: 'plus-grand-chihuahua.webp',
      teaser: "6 kg annoncés, aucun concurrent sérieux en vue. Il ne manque plus qu'un tampon officiel.",
      story: [
        "Avec ses 6 kg pesés (plusieurs fois, sur des balances différentes, par souci de rigueur scientifique), Cannelle évolue très largement au-dessus du gabarit moyen de sa race.",
        "Cette pétition demande l'ouverture d'une procédure officielle d'homologation auprès des organismes compétents en matière de records canins, catégorie « plus grand chihuahua du monde ».",
        "Aucun autre chihuahua n'a pour l'instant candidaté pour contester ce titre. Cannelle y voit une preuve supplémentaire, plutôt qu'un simple manque de concurrents informés."
      ],
      goal: 8000,
      baseCount: 4900,
      growthPerHour: 40,
      capBeforeGoal: 1200,
      comments: [
        { name: 'Manon T.', text: "6 kg pesés sur plusieurs balances différentes, difficile de faire plus sérieux comme protocole." },
        { name: 'Hugo P.', text: "Mon chihuahua fait 2,3 kg et n'a jamais semblé aussi petit qu'après avoir lu cette pétition." },
        { name: 'Inès K.', text: "Le titre est amplement mérité, quelqu'un doit bien le dire officiellement un jour." }
      ]
    },
    {
      key: 'plus-rapide-chihuahua',
      title: 'Reconnaissance officielle de Cannelle comme le chihuahua le plus rapide du monde',
      img: 'plus-rapide-chihuahua.webp',
      teaser: "34 km/h chronométrés, jamais démentis. Le monde du sport canin ne peut plus fermer les yeux.",
      story: [
        "34 km/h de pointe, mesurés dans des conditions rigoureuses (un couloir, un chronomètre de téléphone, et un morceau de poulet posé à l'arrivée) : Cannelle détient, de fait, un record que personne n'a encore pensé à lui contester.",
        "Cette pétition demande la reconnaissance officielle de ce chrono par les instances compétentes du sport canin, ainsi que l'ouverture d'une ligne dédiée au classement mondial des chihuahuas.",
        "Le protocole de mesure sera bien sûr communiqué à toute fédération qui souhaiterait le reproduire, à condition de prévoir elle aussi un morceau de poulet à l'arrivée."
      ],
      goal: 10000,
      baseCount: 6900,
      growthPerHour: 40,
      capBeforeGoal: 1500,
      comments: [
        { name: 'Antoine G.', text: "Le poulet posé à l'arrivée, c'est la seule méthode scientifique valable pour ce genre de record." },
        { name: 'Julie F.', text: "34 km/h pour un chihuahua, ça mérite largement sa propre catégorie officielle." },
        { name: 'Karim S.', text: "Signé. Il est temps que le sport canin prenne les petites races au sérieux." }
      ]
    },
    {
      key: 'investisseur-mysterieux',
      title: "Non au rachat de Cannelle World par un mystérieux investisseur milliardaire",
      img: 'investisseur-mysterieux.webp',
      teaser: "Des rumeurs circulent : un riche investisseur, resté anonyme, chercherait à racheter le site pour mettre la main sur Cannelle lui-même.",
      story: [
        "Depuis quelques semaines, une rumeur persistante circule : un investisseur fortuné, dont l'identité n'a jamais été confirmée, chercherait discrètement à racheter Cannelle World, officiellement pour « le site », officieusement, selon plusieurs sources anonymes, surtout pour voir le chien star en personne.",
        "Cette pétition demande le maintien de l'indépendance totale de Cannelle World, quelle que soit la taille du chéquier proposé en coulisses.",
        "Cannelle World n'est pas à vendre. Ni le site, ni surtout le chien qui lui donne son nom."
      ],
      goal: 25000,
      baseCount: 19200,
      growthPerHour: 21,
      capBeforeGoal: 3600,
      comments: [
        { name: 'Noémie L.', text: "Personne ne rachète Cannelle. Personne. Signé sans une seconde d'hésitation." },
        { name: 'Damien R.', text: "Un milliardaire anonyme qui veut « juste voir le chien », ça sent l'excuse à plein nez." },
        { name: 'Alicia P.', text: "Cannelle World doit rester Cannelle World. Point final." }
      ]
    },
    {
      key: 'carte-clash-royale',
      title: 'Une carte Cannelle officielle dans Clash Royale',
      img: 'carte-clash-royale.webp',
      teaser: "Un chihuahua rapide, teigneux au bon moment, et redoutable en soutien. Le jeu ne s'en portera que mieux.",
      story: [
        "Cannelle a toutes les qualités d'une carte de troupe réussie : petite, rapide, capable de surgir de nulle part pour surprendre l'adversaire, et suffisamment increvable pour justifier un coût en élixir raisonnable.",
        "Cette pétition demande l'introduction officielle d'une carte Cannelle dans Clash Royale, avec comme capacité spéciale un sprint à 34 km/h et, en dégât de zone, une haleine post-nuggets dévastatrice.",
        "Aucune contrepartie financière n'est demandée pour l'usage de son image, juste une apparition digne, et si possible une évolution légendaire."
      ],
      goal: 30000,
      baseCount: 21400,
      growthPerHour: 7,
      capBeforeGoal: 3900,
      comments: [
        { name: 'Yohan B.', text: "Une carte rapide et increvable, exactement ce qui manque à mon deck en ce moment." },
        { name: 'Priscilla M.', text: "L'haleine post-nuggets en dégât de zone, c'est le détail qui me fait signer immédiatement." },
        { name: 'Romain C.', text: "Évolution légendaire obligatoire, on ne discute même pas." }
      ]
    },
    {
      key: 'canari-disparu',
      title: "Lancement d'une enquête officielle sur la disparition d'un canari du quartier",
      img: 'canari-disparu.webp',
      teaser: "Un canari, une cage vide, et beaucoup trop de questions sans réponse. Cannelle exige des explications.",
      story: [
        "Un canari du voisinage a disparu de sa cage sans la moindre explication satisfaisante, et Cannelle, en résidente vigilante du quartier, refuse de classer l'affaire sans suite.",
        "Cette pétition demande l'ouverture d'une véritable enquête, avec inspection minutieuse des jardins alentour, des rebords de fenêtre, et de tout endroit qu'un canari curieux aurait pu trouver intéressant.",
        "Cannelle tient à préciser qu'il n'y est pour rien, qu'il n'a jamais vu ce canari de sa vie, et que cette précision spontanée n'a évidemment rien de suspect."
      ],
      goal: 6000,
      baseCount: 1200,
      growthPerHour: 21,
      capBeforeGoal: 600,
      comments: [
        { name: 'Florence D.', text: "« Cette précision spontanée n'a évidemment rien de suspect », phrase qui donne très envie de creuser un peu plus." },
        { name: 'Baptiste L.', text: "Une enquête sérieuse s'impose. On mérite des réponses." },
        { name: 'Justine A.', text: "Je signe, mais je garde un œil sur Cannelle quand même." }
      ]
    },
    {
      key: 'recherche-sopk',
      title: 'Financer enfin une vraie recherche sur le SOPK',
      img: 'sopk-recherche.webp',
      teaser: "Un trouble hormonal qui touche environ une femme en âge de procréer sur dix, et qui n'a toujours, à ce jour, aucun traitement qui s'attaque à sa cause.",
      story: [
        "Le syndrome des ovaires polykystiques (SOPK) est le trouble hormonal le plus fréquent chez les femmes en âge de procréer, avec une femme sur dix environ concernée dans le monde. C'est aussi l'une des toutes premières causes d'infertilité féminine. Pourtant, jusqu'à 70 % des femmes qui en sont atteintes l'ignorent encore aujourd'hui, faute de diagnostic.",
        "Il n'existe à ce jour aucun traitement qui s'attaque directement aux causes du SOPK, seulement des traitements qui atténuent certains symptômes, un par un. La dernière recherche financée à l'échelle européenne sur le sujet remonte à 2020, alors que ce syndrome représenterait à lui seul un coût annuel d'environ 23 milliards d'euros pour le système de santé européen.",
        "Cette pétition demande un financement à la hauteur de ce qu'endurent des millions de femmes : des moyens de recherche dignes de ce nom, un dépistage plus systématique, et enfin des traitements qui visent la cause du SOPK plutôt que ses seuls symptômes. Cannelle porte cette cause pour toutes les femmes de son entourage concernées, et pour toutes les autres."
      ],
      goal: 45000,
      baseCount: 28600,
      growthPerHour: 21,
      capBeforeGoal: 4200,
      comments: [
        { name: 'Camille R.', text: "Diagnostiquée à 24 ans, après des années d'errance médicale. Merci de porter ce sujet, on en a besoin." },
        { name: 'Nadège S.', text: "Un trouble aussi répandu et si peu de recherche derrière, c'est incompréhensible." },
        { name: 'Fatou D.', text: "Signé sans hésiter. Il est temps que ce sujet sorte de l'ombre." }
      ]
    },
    {
      key: 'enquete-snow-tenerife',
      title: 'Enquête sur la situation de Snow, aperçu près du port de Los Cristianos, à Tenerife',
      img: 'enquete-tenerife.webp',
      teaser: "Un chien aperçu dans des circonstances étranges, au sud de Tenerife. Des questions, des témoignages, mais toujours aucune réponse.",
      story: [
        "Un chien répondant au nom de Snow a été aperçu près du port de Los Cristianos, au sud de Tenerife, dans des circonstances qui restent à ce jour inexpliquées. Sur la dernière photo connue de lui, il semble ne pas se sentir bien.",
        "Cette pétition demande l'ouverture d'une véritable enquête sur ce qui se passe réellement à cet endroit : recueillir les témoignages disponibles, comprendre les comportements inhabituels rapportés sur place, et surtout s'assurer que Snow soit rapidement mis en sécurité s'il est encore dans les parages.",
        "Cannelle, en solidarité inter-chiens, ne pouvait pas rester silencieuse. Un lieu connu, des comportements inhabituels : il est temps d'obtenir des réponses, pour Snow et pour tous les animaux qui pourraient se trouver dans la même situation."
      ],
      goal: 25000,
      baseCount: 14300,
      growthPerHour: 5,
      capBeforeGoal: 3600,
      comments: [
        { name: 'Manon L.', text: "Cette histoire me hante depuis que j'ai vu la photo. Il faut vraiment des réponses." },
        { name: 'Rachid B.', text: "Le port de Los Cristianos est un endroit qui devrait être surveillé de près après ça." },
        { name: 'Élise F.', text: "Signé. J'espère que Snow va bien, ou qu'il ira bien très vite." }
      ]
    },
    {
      key: 'rattrapage-examen-quiz',
      title: "Un rattrapage pour l'examen final du Quiz",
      img: 'rattrapage-examen-quiz.png',
      teaser: "Une seule tentative, zéro seconde chance : Cannelle réclame officiellement un droit au rattrapage pour tous les élèves recalés.",
      story: [
        "Cannelle a supervisé l'examen final du Quiz de bout en bout, et il est formel : une seule tentative pour 100 questions chronométrées, c'est sévère. Cette pétition demande la mise en place d'un vrai rattrapage.",
        "Il reconnaît lui-même qu'il aurait probablement calé sur la moitié des questions de génétique. Il plaide donc, en toute objectivité, pour une deuxième chance généralisée.",
        "Si cette pétition atteint son objectif, l'examen final rouvrira ses portes pour tout le monde, sans exception, y compris pour celles et ceux qui ont déjà décroché la meilleure mention, juste pour le plaisir de retenter leur chance."
      ],
      goal: 60,
      baseCount: 0,
      growthPerHour: 1,
      capBeforeGoal: 50,
      comments: [
        { name: 'Sacha M.', text: "Je me suis loupé sur une seule question, ça me hante encore." },
        { name: 'Elodie R.', text: "Cannelle qui plaide contre lui-même sur la génétique, c'est le seul argument dont j'avais besoin." },
        { name: 'Thibault N.', text: "Signé. Une deuxième chance, ce n'est pas trop demander." }
      ]
    }
  ];

  // La pétition de rattrapage de l'examen du Quiz n'existe (n'apparaît nulle
  // part, ne peut pas être signée) QUE si un examen a déjà été passé ET que
  // la mention obtenue n'est pas la meilleure — si l'examen n'a jamais été
  // passé, ou si la meilleure mention est déjà en poche, elle est purement
  // et simplement absente de la liste, pas juste verrouillée.
  function ptExamResultForRetake() {
    try {
      const exam = JSON.parse(localStorage.getItem('cannelleQuizExamResult') || 'null');
      if (exam && exam.mentionLabel !== 'Mention Très Bien') {
        // On garde une copie à part (jamais touchée par quiz.js), pour
        // continuer à savoir de quel examen il s'agissait même après que
        // quiz.js efface le vrai résultat au moment du déverrouillage du
        // rattrapage — sinon la pétition disparaîtrait juste avant que son
        // message ait pu être envoyé.
        try { localStorage.setItem('cannelleAlertPetitionExamCache', JSON.stringify(exam)); } catch (e) { /* silencieux */ }
        return exam;
      }
    } catch (e) { /* silencieux */ }
    try {
      const cached = JSON.parse(localStorage.getItem('cannelleAlertPetitionExamCache') || 'null');
      if (cached) return cached;
    } catch (e) { /* silencieux */ }
    return null;
  }
  const ptExamRetakeExam = ptExamResultForRetake();
  // Réglages ajustables depuis le mode créateur (onglet Pétitions, encadré
  // en jaune) : objectif de signatures, vitesse (en jours visés pour se
  // remplir, comme les autres pétitions planifiées), et délai avant de
  // devenir disponible après l'examen. Valeurs par défaut si jamais réglé.
  function ptExamRetakeConfig() {
    const defaults = { goal: 1500, daysToComplete: 3, daysUntilAvailable: 2 };
    try {
      const saved = JSON.parse(localStorage.getItem('cannelleExamRetakePetitionConfig') || 'null');
      if (saved && typeof saved === 'object') return Object.assign({}, defaults, saved);
    } catch (e) { /* silencieux */ }
    return defaults;
  }
  // Le message de résultat de l'examen arrive déjà 24h après la fin de
  // l'examen (voir quiz.js) — la pétition, elle, ne doit démarrer que
  // "daysUntilAvailable" jours après la date de l'examen (2 par défaut, donc
  // le lendemain de ce message, pas le jour même). Elle reste visible avant
  // ça (verrouillée avec un compte à rebours), mais ne progresse pas tant
  // que ce jour n'est pas arrivé.
  function ptExamRetakeUnlockDate(examDateStr, daysUntilAvailable) {
    const d = new Date(examDateStr + 'T00:00:00');
    d.setDate(d.getDate() + daysUntilAvailable);
    return d.toISOString();
  }
  // Pétitions spéciales liées à une alerte (voir alerte.js) : n'existent que
  // si l'alerte correspondante a été fermée (témoignage envoyé OU passé),
  // et ne démarrent que "delayDays" jours après cette fermeture — réglable
  // depuis le mode créateur, comme le rattrapage de l'examen. Leur texte
  // reprend, quand elles sont fournies, les réponses données dans le
  // formulaire de l'alerte (nom, couleur, taille...).
  function ptAlertClosedAt(alertKey) {
    try {
      const v = parseInt(localStorage.getItem(`cannelleAlerteClosedAt-${alertKey}`) || '', 10);
      return v || null;
    } catch (e) { return null; }
  }
  function ptAlertAnswers(alertKey) {
    try { return JSON.parse(localStorage.getItem(`cannelleAlerteAnswers-${alertKey}`) || 'null') || {}; }
    catch (e) { return {}; }
  }
  function ptAlertPetitionConfig(petitionKey, defaults) {
    try {
      const saved = JSON.parse(localStorage.getItem(`cannelleAlertPetitionConfig-${petitionKey}`) || 'null');
      if (saved && typeof saved === 'object') return Object.assign({}, defaults, saved);
    } catch (e) { /* silencieux */ }
    return defaults;
  }

  function ptFillCanariStory(base, answers) {
    const bits = [];
    if (answers.couleur) bits.push(`de couleur ${answers.couleur}`);
    if (answers.taille) bits.push(`mesurant environ ${answers.taille}`);
    const desc = bits.length ? ` (${bits.join(', ')})` : '';
    const nomPart = answers.nom ? `, peut-être nommé ${answers.nom},` : '';
    return {
      title: answers.nom ? `Lancement d'une enquête officielle sur la disparition de ${answers.nom}, un canari du quartier` : base.title,
      story: [
        `Un canari du voisinage${nomPart}${desc} a disparu de sa cage sans la moindre explication satisfaisante, et Cannelle, en résidente vigilante du quartier, refuse de classer l'affaire sans suite.`,
        base.story[1],
        base.story[2]
      ]
    };
  }

  function ptFillTenerifeStory(base, answers) {
    const nom = answers.nom || 'Snow';
    const bits = [];
    if (answers.couleur) bits.push(`de couleur ${answers.couleur}`);
    const desc = bits.length ? ` (${bits.join(', ')})` : '';
    const lieuPart = answers.lieu ? `, précisément ${answers.lieu},` : '';
    const etatPart = answers.etat ? `Il semblait ${answers.etat}.` : "Il semblait ne pas se sentir bien.";
    return {
      title: `Enquête sur la situation de ${nom}, aperçu${lieuPart ? '' : ' près du port de Los Cristianos'}, à Tenerife`,
      story: [
        `Un chien répondant au nom de ${nom}${desc} a été aperçu${lieuPart} au sud de Tenerife, dans des circonstances qui restent à ce jour inexpliquées. ${etatPart}`,
        base.story[1].replace(/Snow/g, nom),
        base.story[2].replace(/Snow/g, nom)
      ]
    };
  }

  const PT_ALERT_PETITIONS = {
    'canari-disparu': { alertKey: 'alerte-canari', fill: ptFillCanariStory },
    'enquete-snow-tenerife': { alertKey: 'alerte-chien-tenerife', fill: ptFillTenerifeStory }
  };

  /* ============================================================
     APPARITION PROGRESSIVE DES PÉTITIONS NORMALES
     ------------------------------------------------------------
     Comme les publications et le blog, les pétitions ne sont plus
     toutes là dès le jour 0 : chacune apparaît à un jour donné après
     la première visite (rythme irrégulier), et son compteur de
     signatures démarre à son apparition (modèle "unlockDate" : part de
     0, courbe réaliste, aboutit en "days" jours). Pas de spoiler : tant
     qu'elle n'est pas arrivée, elle est masquée (filtrée), pas montrée
     en "à venir". « nuggets-gratuits » reste disponible et déjà gagnée
     dès le jour 0. Les 4 pétitions spéciales gardent leur déclenchement
     par événement.
     ============================================================ */
  const PT_SCHEDULE = {
    'prison-abandon':             { appearDay: 0,  days: 3 },
    'amour-sucre-saison-2':       { appearDay: 0,  days: 6 },  // aboutit ~J7 sans hackeur ; le hackeur permet d'accélérer
    'carte-clash-royale':         { appearDay: 3,  days: 4 },
    'recherche-sopk':             { appearDay: 9,  days: 12 },
    'candidature-presidentielle': { appearDay: 14, days: 8 },
    'investisseur-mysterieux':    { appearDay: 20, days: 3 },
    'plus-rapide-chihuahua':      { appearDay: 24, days: 7 },
    'plus-grand-chihuahua':       { appearDay: 33, days: 9 }
  };
  function ptFirstVisitTs() {
    try {
      const s = localStorage.getItem('cannelleSiteFirstVisitDate');
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
      if (m) return new Date(+m[1], +m[2] - 1, +m[3]).getTime();
    } catch (e) { /* stockage indisponible */ }
    return Date.now(); // repli : aujourd'hui
  }
  function ptRevealTs(appearDay) {
    let abs = 0;
    try { abs = Number(localStorage.getItem('cannelleJoursAbsents')) || 0; } catch (e) { /* silencieux */ }
    return ptFirstVisitTs() + (appearDay + abs) * 86400000; // + le décalage des jours d'absence
  }

  // Pour le carnet : le titre et l'image d'une pétition.
  window.cannellePetitionInfo = key => { const p = PETITIONS_ALL.find(x => x.key === key); return p ? { title: p.title, img: p.img ? PT_IMG_DIR + p.img : '' } : null; };
  const PETITIONS = PETITIONS_ALL
    .filter(p => {
      if (p.key === 'remboursement-livre') return ptEditorialRefundAt() > 0;
      if (p.key === 'rattrapage-examen-quiz') return !!ptExamRetakeExam;
      if (PT_ALERT_PETITIONS[p.key]) return !!ptAlertClosedAt(PT_ALERT_PETITIONS[p.key].alertKey);
      if (PT_SCHEDULE[p.key]) return ptRevealTs(PT_SCHEDULE[p.key].appearDay) <= Date.now(); // masquée tant que son jour n'est pas arrivé
      return true;
    })
    .map(p => {
      if (p.key === 'rattrapage-examen-quiz') {
        const cfg = ptExamRetakeConfig();
        return Object.assign({}, p, {
          goal: cfg.goal,
          growthPerHour: cfg.daysToComplete,
          unlockDate: ptExamRetakeUnlockDate(ptExamRetakeExam.date, cfg.daysUntilAvailable)
        });
      }
      if (PT_ALERT_PETITIONS[p.key]) {
        const { alertKey, fill } = PT_ALERT_PETITIONS[p.key];
        const closedAt = ptAlertClosedAt(alertKey);
        const cfg = ptAlertPetitionConfig(p.key, { goal: p.goal, daysToComplete: p.growthPerHour, delayDays: 1 });
        const unlockTs = closedAt + cfg.delayDays * 24 * 60 * 60 * 1000;
        const filled = fill(p, ptAlertAnswers(alertKey));
        return Object.assign({}, p, filled, {
          goal: cfg.goal,
          growthPerHour: cfg.daysToComplete,
          unlockDate: new Date(unlockTs).toISOString()
        });
      }
      if (PT_SCHEDULE[p.key]) {
        const sc = PT_SCHEDULE[p.key];
        // unlockDate = jour d'apparition ; growthPerHour réinterprété en "jours pour aboutir"
        // (part de 0 à l'apparition, voir ptCurrentCount) → plus de bug de pétition finie d'un coup.
        return Object.assign({}, p, {
          unlockDate: new Date(ptRevealTs(sc.appearDay)).toISOString(),
          growthPerHour: sc.days
        });
      }
      return p;
    });


  // Vérification indépendante et fiable (jamais liée à l'affichage ou pas de
  // la grille) : dès que la pétition de rattrapage est complète, on
  // programme le déverrouillage de l'examen + son message d'annonce, 24h
  // plus tard. La protection "jamais deux fois" se base sur l'existence
  // réelle du message déjà programmé (pas un drapeau séparé) : plus fiable,
  // ça ne peut jamais rester bloqué par un drapeau qui se serait mis à 1
  // sans que le message ait vraiment été programmé avec succès. Appelée
  // tout de suite (couvre le cas où elle était déjà complète avant même ce
  // chargement de page) et à nouveau à chaque progression en direct.
  function ptCheckExamRetakeCompletion() {
    const p = PETITIONS.find(x => x.key === 'rattrapage-examen-quiz');
    if (!p || !ptIsComplete(p)) return;

    // Le déverrouillage de l'examen ne doit JAMAIS dépendre de la réussite
    // de l'envoi du message ci-dessous : on fixe l'heure de déverrouillage
    // dès que la pétition est complète, une seule fois (son propre drapeau),
    // quoi qu'il arrive ensuite pour le message. 1h après avoir atteint
    // l'objectif, comme demandé (pas 24h).
    let unlockAlreadySet = false;
    try { unlockAlreadySet = localStorage.getItem('cannelleExamRetakeAt') !== null; } catch (e) { /* silencieux */ }
    if (!unlockAlreadySet) {
      try { localStorage.setItem('cannelleExamRetakeAt', String(Date.now() + 60 * 60 * 1000)); } catch (e) { /* silencieux */ }
    }

    let alreadyScheduled = false;
    try {
      const dynamicMessages = JSON.parse(localStorage.getItem('cannelleMessagesDynamic') || '[]');
      alreadyScheduled = dynamicMessages.some(m => m.key === 'exam-retake-unlocked');
    } catch (e) { /* silencieux */ }
    if (alreadyScheduled) return;
    if (typeof window.cannelleScheduleDelayedMessage !== 'function') return; // messages.js pas encore chargé : on retentera au prochain appel
    window.cannelleScheduleDelayedMessage({
      key: 'exam-retake-unlocked',
      from: 'Cannelle',
      text: "Bonne nouvelle ! La pétition pour un rattrapage de l'examen final vient d'atteindre son objectif, grâce à tous ceux qui l'ont signée. J'ai tenu ma promesse : l'examen est de nouveau disponible, tu peux aller le retenter directement dans l'onglet Quiz. Attention, ce n'est valable que pour aujourd'hui : tu as 24 heures pile pour t'y mettre, ensuite ce sera trop tard. Cette fois, seul le score de l'examen comptera pour ta note, alors autant bien réviser avant de te lancer. Bonne chance, je crois en toi !",
      reward: 0
    }, 60 * 60 * 1000);
  }
  // Outil de secours pour le mode créateur / la console : force une nouvelle
  // vérification tout de suite (utile si quelque chose semblait bloqué).
  window.cannelleForceCheckExamRetake = function () {
    ptCheckExamRetakeCompletion();
    const p = PETITIONS.find(x => x.key === 'rattrapage-examen-quiz');
    return { exists: !!p, complete: p ? ptIsComplete(p) : false };
  };
  // Outil réservé au mode créateur : force n'importe quelle pétition à 100%
  // instantanément, sans dépendre du système de croissance "réaliste"
  // (rythme jour/nuit, pics d'engouement...), qui rend le temps réel
  // nécessaire imprévisible pour du test. Déclenche aussi tout de suite la
  // vérification du rattrapage, pour tester la chaîne complète d'un coup.
  window.cannelleForcePetitionTo100 = function (key) {
    ptPctOverrides[key] = { pct: 100, setAt: Date.now() };
    ptSavePctOverrides();
    ptCheckExamRetakeCompletion();
    if (typeof ptRenderGrid === 'function') ptRenderGrid();
    return { ok: true };
  };

  /* ============================================================
     2. CSS INJECTÉ
     ============================================================ */

  const ptStyle = document.createElement('style');
  ptStyle.textContent = `
.pt-header {
  position: relative; overflow: hidden; margin-bottom: 10px;
  border-radius: 20px; min-height: 210px; display: flex; align-items: flex-end;
  padding: 24px 28px 22px; text-align: left;
  background:
    linear-gradient(0deg, rgba(10,7,4,0.96) 10%, rgba(10,7,4,0.6) 48%, rgba(10,7,4,0.18) 78%, rgba(10,7,4,0.4) 100%),
    url('${PT_IMG_DIR}prison-abandon.webp');
  background-size: cover; background-position: center 25%;
  box-shadow: 0 14px 34px rgba(58,42,30,0.32);
}
.pt-header-inner { max-width: 640px; }
.pt-header h1 { font-family: 'Playfair Display', serif; font-weight: 700; font-size: clamp(1.7rem, 3.2vw, 2.3rem); margin-bottom: 8px; color: #FFFDF9; text-shadow: 0 2px 10px rgba(0,0,0,0.55); }
.pt-header p { color: #E7DAC6; font-size: 0.88rem; line-height: 1.5; text-shadow: 0 1px 6px rgba(0,0,0,0.45); }

.pt-groups-wrap { position: relative; }
.pt-grid-toolbar { display: none; }
.pt-density-btn {
  width: 38px; height: 38px; border-radius: 10px; border: 1px solid #E5D3B3;
  background: #FFFDF9; color: #6B5142; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background .15s ease, border-color .15s ease;
}
.pt-density-btn:hover { background: #F3E7D6; border-color: #C97B3D; }

#pt-settings-modal.pt-settings-modal { max-width: 520px; max-height: 82vh; overflow-y: auto !important; padding: 24px 22px; }
.pt-settings-title { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.15rem; color: #3A2A1E; margin-bottom: 4px; }
.pt-settings-sub { font-size: 0.8rem; color: #6B5142; margin-bottom: 18px; line-height: 1.5; }
.pt-settings-row { padding: 12px 0; border-top: 1px solid #F0E6D5; }
.pt-settings-row:first-of-type { border-top: none; }
.pt-settings-row-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 8px; }
.pt-settings-row-title { font-size: 0.86rem; font-weight: 800; color: #3A2A1E; }
.pt-settings-row-pct { font-size: 0.86rem; font-weight: 800; color: #C97B3D; font-variant-numeric: tabular-nums; }
.pt-settings-slider { width: 100%; accent-color: #C97B3D; margin-bottom: 8px; }
.pt-settings-row-actions { display: flex; gap: 8px; }
.pt-settings-mini-btn {
  font-family: 'Nunito', sans-serif; font-weight: 700; font-size: 0.72rem; color: #8B713F;
  background: #F3E7D6; border: none; border-radius: 999px; padding: 5px 12px; cursor: pointer;
}
.pt-settings-mini-btn:hover { background: #EAD9BE; }
.pt-settings-mini-btn.pt-settings-finish { background: #E8B84B; color: #3A2A1E; }
.pt-settings-mini-btn.pt-settings-finish:hover { background: #d9a83a; }
.pt-settings-close-row { text-align: right; margin-top: 16px; }
.pt-settings-label { display: block; font-size: 0.72rem; font-weight: 800; color: #8B713F; margin-bottom: 4px; margin-top: 10px; }
.pt-settings-fields { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-top: 4px; }
.pt-settings-field .pt-settings-label { margin-top: 0; }
.pt-settings-number {
  width: 100%; font-family: 'Nunito', sans-serif; font-size: 0.82rem; padding: 7px 9px;
  border: 1.5px solid #E5D3B3; border-radius: 9px; background: #FFFDF9; color: #3A2A1E;
}
.pt-settings-number:focus { outline: none; border-color: #C97B3D; }
@media (max-width: 480px) {
  .pt-settings-fields { grid-template-columns: 1fr; }
}
.pt-density-btn svg { width: 18px; height: 18px; }

.pt-group { margin-bottom: 14px; }
.pt-group-header {
  width: 100%; display: flex; align-items: center; gap: 10px;
  background: none; border: none; border-bottom: 1.5px solid rgba(255,253,249,0.7);
  padding: 10px 4px; cursor: pointer; font-family: 'Nunito', sans-serif; text-align: left;
  transition: border-color .15s ease;
}
.pt-group-header:hover { border-color: #FFFDF9; }
.pt-group-title {
  font-weight: 800; font-size: 0.92rem; color: #3A2A1E;
  background: rgba(255,253,249,0.86); border-radius: 999px; padding: 7px 16px;
  box-shadow: 0 2px 8px rgba(58,42,30,0.12);
  display: inline-flex; align-items: center; gap: 8px;
}
.pt-group-count { font-size: 0.76rem; font-weight: 800; color: #8B713F; background: #F3E7D6; border-radius: 999px; padding: 2px 10px; }
.pt-group-chevron { width: 16px; height: 16px; color: #8B713F; flex-shrink: 0; margin-left: auto; transition: transform .2s ease; display: flex; }
.pt-group.open .pt-group-chevron { transform: rotate(180deg); }
.pt-group-body { display: none; padding-top: 14px; }
.pt-group.open .pt-group-body { display: block; }

.pt-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 22px;
}
/* Chaque pétition se lit comme une affiche de campagne : l'image occupe toute la
   carte, le texte vient en surimpression sur un dégradé sombre en bas — plutôt
   qu'une photo suivie d'un pavé de texte noir sur fond blanc. */
.pt-card {
  position: relative; aspect-ratio: 3/4; border-radius: 18px; overflow: hidden;
  cursor: pointer; box-shadow: 0 8px 24px rgba(58,42,30,0.22);
  transition: transform .18s ease, box-shadow .18s ease;
}
.pt-card:hover { transform: translateY(-5px); box-shadow: 0 18px 36px rgba(58,42,30,0.32); }
.pt-card-img { position: absolute; inset: 0; background: #EAD9BE; }
.pt-card-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
.pt-card-scrim {
  position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(20,14,8,0) 32%, rgba(20,14,8,0.5) 58%, rgba(15,10,6,0.94) 100%);
}
.pt-card-body {
  position: absolute; left: 0; right: 0; bottom: 0; padding: 16px 16px 18px;
  display: flex; flex-direction: column; gap: 8px; color: #FFFDF9;
}
.pt-card-title {
  font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.08rem; line-height: 1.28;
  text-shadow: 0 2px 8px rgba(0,0,0,0.5);
}
.pt-card-progress-label {
  font-size: 0.78rem; font-weight: 800; display: flex; justify-content: space-between; align-items: baseline;
  margin-top: 2px;
}
.pt-card-progress-label span:first-child { color: #FFFDF9; }
.pt-card-progress-label span:last-child { color: #F0C15E; }
.pt-bar { height: 6px; background: rgba(255,255,255,0.22); border-radius: 999px; overflow: hidden; }
.pt-bar-fill { height: 100%; background: linear-gradient(90deg, #E8B84B, #F0C15E); border-radius: 999px; transition: width .4s ease; box-shadow: 0 0 8px rgba(232,184,75,0.6); }
.pt-card-signed-badge, .pt-card-complete-badge, .pt-card-lock-badge {
  align-self: flex-start; font-size: 0.68rem; font-weight: 800;
  border-radius: 999px; padding: 4px 11px;
  display: flex; align-items: center; gap: 5px;
  background: rgba(20,14,8,0.55); backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px);
  color: #FFFDF9;
}
.pt-card-signed-badge { color: #BEE8A8; }
.pt-card-complete-badge { color: #F0C15E; }
.pt-card-signed-badge svg, .pt-card-lock-badge svg { width: 11px; height: 11px; }
.pt-card-badge-row { position: absolute; top: 12px; left: 12px; right: 12px; display: flex; justify-content: space-between; z-index: 1; }
.pt-bar-fill.complete { background: linear-gradient(90deg, #6FA85A, #8BC474); }
.pt-card.pt-card-completing { animation: ptCardCompletePulse 1.1s cubic-bezier(.2,.9,.25,1.2); }
@keyframes ptCardCompletePulse {
  0% { transform: scale(1); }
  45% { transform: scale(1.035); box-shadow: 0 0 0 7px rgba(90,139,74,.22), 0 18px 36px rgba(58,42,30,.32); }
  100% { transform: scale(1); }
}
.pt-card.pt-locked { cursor: default; }
.pt-card.pt-locked .pt-card-img img { filter: grayscale(0.7) brightness(0.75); }
.pt-card.pt-locked:hover { transform: none; box-shadow: 0 8px 24px rgba(58,42,30,0.22); }
.pt-card-unlock-date { font-size: 0.74rem; color: #E7DAC6; font-weight: 700; }

/* ---------- Détail (overlay) ---------- */
.pt-overlay {
  position: fixed; inset: 0; background: rgba(20,14,8,0.72);
  z-index: 400; display: none; align-items: flex-start; justify-content: center;
  padding: 30px 16px; overflow-y: auto;
}
.pt-overlay.active { display: flex; animation: ptFade .2s ease; }
@keyframes ptFade { from { opacity: 0; } to { opacity: 1; } }
.pt-modal {
  background: #FFFDF9; border-radius: 20px; max-width: 620px; width: 100%;
  margin-top: 30px; position: relative; overflow: hidden;
  box-shadow: 0 24px 60px rgba(0,0,0,0.4);
  animation: ptPop .25s cubic-bezier(0.2,0.9,0.3,1.15);
}
@keyframes ptPop { from { transform: scale(0.94); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.pt-modal-close {
  position: absolute; top: 14px; right: 14px; z-index: 2;
  width: 36px; height: 36px; border-radius: 50%;
  background: rgba(20,14,8,0.5); color: #fff; border: none; cursor: pointer;
  font-size: 1.1rem; font-weight: 800; display: flex; align-items: center; justify-content: center;
}
.pt-modal-close:hover { background: rgba(20,14,8,0.7); }
.pt-modal-img { width: 100%; aspect-ratio: 16/9; background: #EAD9BE; overflow: hidden; }
.pt-modal-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
.pt-modal-body { padding: 24px 26px 28px; }
.pt-modal-title { font-family: 'Playfair Display', serif; font-size: 1.3rem; font-weight: 700; color: #3A2A1E; margin-bottom: 14px; line-height: 1.3; }
.pt-modal-story p { font-size: 0.9rem; color: #4A3628; line-height: 1.6; margin-bottom: 12px; }
.pt-modal-progress { margin: 20px 0 18px; }
.pt-modal-progress-label { font-size: 0.8rem; font-weight: 800; color: #8B5A2B; display: flex; justify-content: space-between; margin-bottom: 6px; }
.pt-modal-bar { height: 10px; background: #F3E7D6; border-radius: 999px; overflow: hidden; }
.pt-modal-bar-fill { height: 100%; background: #C97B3D; border-radius: 999px; transition: width .4s ease; }
.pt-modal-bar-fill.complete { background: #5A8B4A; }
/* Effet à chaque ajout de signature (manuelle ou "en direct") : tout le bloc (nombre +
   barre) fait un petit bond, la barre change brièvement de couleur, et le chiffre
   grossit légèrement, deux fois moins marqué qu'avant. */
.pt-modal-progress.pt-bar-bounce { animation: ptProgressPop .6s cubic-bezier(0.3,0.9,0.4,1.3); }
@keyframes ptProgressPop {
  0% { transform: scale(1); }
  30% { transform: scale(1.045); }
  55% { transform: scale(0.985); }
  80% { transform: scale(1.01); }
  100% { transform: scale(1); }
}
.pt-modal-progress.pt-bar-bounce .pt-modal-bar { animation: ptBarGlow .7s ease; }
@keyframes ptBarGlow {
  0% { box-shadow: 0 0 0 0 rgba(201,123,61,0); }
  30% { box-shadow: 0 0 0 3px rgba(201,123,61,0.25); }
  100% { box-shadow: 0 0 0 0 rgba(201,123,61,0); }
}
.pt-modal-progress.pt-bar-bounce .pt-modal-bar-fill:not(.complete) { animation: ptBarColorFlash .7s ease; }
@keyframes ptBarColorFlash {
  0% { background: #C97B3D; }
  30% { background: #E8B84B; }
  100% { background: #C97B3D; }
}
.pt-modal-progress.pt-bar-bounce .pt-modal-bar-fill.complete { animation: ptBarColorFlashComplete .7s ease; }
@keyframes ptBarColorFlashComplete {
  0% { background: #5A8B4A; }
  30% { background: #7fbf6a; }
  100% { background: #5A8B4A; }
}
.pt-modal-progress.pt-bar-bounce .pt-modal-progress-label span:first-child {
  display: inline-block; animation: ptLabelPop .55s ease; color: #C97B3D;
}
@keyframes ptLabelPop {
  0% { transform: scale(1); }
  35% { transform: scale(1.2); }
  100% { transform: scale(1); }
}
/* Même effet que sur la vue détail (ci-dessus), mais pour la carte dans la grille —
   c'était là qu'il manquait, alors que c'est la vue qu'on regarde le plus souvent. */
.pt-card.pt-card-bounce { animation: ptProgressPop .6s cubic-bezier(0.3,0.9,0.4,1.3); }
.pt-card.pt-card-bounce .pt-bar { animation: ptBarGlow .7s ease; }
.pt-card.pt-card-bounce .pt-bar-fill:not(.complete) { animation: ptBarColorFlash .7s ease; }
.pt-card.pt-card-bounce .pt-bar-fill.complete { animation: ptBarColorFlashComplete .7s ease; }
.pt-card.pt-card-bounce .pt-card-progress-label span:first-child {
  display: inline-block; animation: ptLabelPop .55s ease; color: #FFF6DD;
}

.pt-complete-banner {
  background: #E3EFDD; color: #3A5A2E; border-radius: 12px; padding: 12px 16px; margin: -6px 0 16px;
  font-size: 0.84rem; font-weight: 800; display: flex; align-items: center; gap: 8px;
  animation: ptCompleteBannerIn .9s cubic-bezier(.2,.9,.25,1.2);
}
@keyframes ptCompleteBannerIn {
  0% { opacity: 0; transform: translateY(-12px) scale(.94); }
  55% { opacity: 1; transform: translateY(2px) scale(1.04); }
  100% { transform: translateY(0) scale(1); }
}
.pt-sign-btn {
  width: 100%; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.98rem;
  background: #C97B3D; color: #FFFDF9; border: none; border-radius: 14px;
  padding: 15px 18px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;
  transition: background .15s ease, transform .1s ease;
}
.pt-sign-btn svg { width: 18px; height: 18px; }
.pt-sign-btn:hover { background: #B8691F; }
.pt-sign-btn:active { transform: scale(0.98); }
.pt-sign-btn.pt-signed { background: #E3EFDD; color: #3A5A2E; cursor: default; }
.pt-sign-btn.pt-signed:hover { background: #E3EFDD; }
.pt-double-link {
  display: block; text-align: center; margin-top: 12px;
  background: none; border: none; color: #a08769; font-size: 0.78rem;
  font-family: 'Nunito', sans-serif; font-weight: 700; cursor: pointer;
}
.pt-double-link:hover { color: #8B5A2B; text-decoration: underline; }
.pt-double-done { text-align: center; margin-top: 12px; font-size: 0.78rem; font-weight: 800; color: #3A5A2E; }

/* ---------- Déclencheur du mini-jeu : voir le panneau "glitché" plus bas (.pt-hack-zone) ---------- */
.pt-accounts-list { margin-top: 10px; text-align: center; font-family: 'Courier New', monospace; font-size: 0.68rem; color: #a08769; line-height: 1.5; }

/* ---------- Mini-jeu de piratage ---------- */
.pt-hack-modal {
  max-width: 380px; text-align: center; padding: 28px 24px 26px; background: #12100e; color: #d8cdb8;
}
/* L'effet bugué reste réservé aux écrans de message et de transition. Le mini-jeu
   et l'animation qui compose les comptes Kira restent parfaitement stables. */
.pt-hack-loading-modal,
.pt-hack-warning-modal,
.pt-hack-picker-modal { animation: ptHackGlitchFade 4.6s infinite; }
@keyframes ptHackGlitchFade {
  0%, 81%, 100% { opacity: 1; }
  82% { opacity: 0.5; }
  83% { opacity: 1; }
  86% { opacity: 0.72; }
  87% { opacity: 1; }
  92% { opacity: 0.35; }
  93% { opacity: 0.9; }
  94% { opacity: 1; }
}

/* Étape 0a : faux chargement façon terminal, pluie de Matrix en fond */
.pt-hack-loading-modal { padding: 0; background: #000; min-height: 260px; }
.pt-hack-loading-lines { position: relative; z-index: 1; padding: 90px 26px; text-align: left; }
.pt-hack-loading-line {
  font-family: 'Courier New', monospace; color: #3ef25a; font-size: 0.82rem; margin-bottom: 8px;
  text-shadow: 0 0 4px #3ef25a; animation: ptHackLineIn .15s ease;
}
@keyframes ptHackLineIn { from { opacity: 0; transform: translateX(-4px); } to { opacity: 1; transform: translateX(0); } }

/* Étape 0b : faux avertissement SYSTÈME (pas du site) — police neutre façon OS,
   palette grise/noire, boutons "Entrée"/"Sortir" comme une vraie boîte de dialogue
   Windows, pas comme un élément du site (aucune police ni couleur du site ici).
   Le scintillement bugué vient de .pt-hack-modal (commun à tous les panneaux). */
.pt-hack-warning-modal {
  padding: 0; background: #1c1c1c; cursor: default; text-align: left;
  font-family: system-ui, "Segoe UI", Tahoma, Arial, sans-serif;
}
.pt-oswarn-titlebar {
  display: flex; align-items: center; gap: 7px; background: #2b2b2b; padding: 8px 12px;
  border-bottom: 1px solid #444; font-size: 0.78rem; color: #ddd;
}
.pt-oswarn-icon { font-size: 0.85rem; }
.pt-oswarn-body { display: flex; gap: 14px; padding: 24px 22px 8px; align-items: flex-start; }
.pt-oswarn-icon-big { font-size: 2rem; color: #ffcc00; flex-shrink: 0; line-height: 1; }
.pt-oswarn-text strong { display: block; color: #fff; font-size: 0.92rem; margin-bottom: 6px; }
.pt-oswarn-text p { color: #bbb; font-size: 0.78rem; line-height: 1.5; margin: 0; }
.pt-oswarn-actions { display: flex; justify-content: flex-end; gap: 8px; padding: 16px 22px 20px; }
.pt-oswarn-btn { padding: 7px 18px; border-radius: 3px; border: 1px solid #555; background: #3a3a3a; color: #ddd; font-size: 0.78rem; cursor: pointer; }
.pt-oswarn-btn:hover { background: #454545; }
.pt-oswarn-btn-primary { background: #0a5cd6; border-color: #0a5cd6; color: #fff; }
.pt-oswarn-btn-primary:hover { background: #0b6bef; }
.pt-hack-title { font-family: 'Courier New', monospace; font-weight: 800; font-size: 1rem; letter-spacing: 0.04em; color: #E8B84B; margin-bottom: 6px; }
.pt-hack-title.ok { color: #7fbf6a; }
.pt-hack-sub { font-size: 0.78rem; color: #a8916f; margin-bottom: 18px; line-height: 1.4; }
.pt-hack-stage {
  position: relative; width: 260px; height: 300px; margin: 0 auto 14px;
  background: #0a0806; border: 1px solid #3a2f22; border-radius: 10px; overflow: hidden; cursor: none;
  background-image: repeating-linear-gradient(0deg, rgba(232,184,75,0.05) 0px, rgba(232,184,75,0.05) 1px, transparent 1px, transparent 24px);
}
.pt-hack-ball {
  position: absolute; top: 251px; width: 18px; height: 18px; margin-left: -9px;
  border-radius: 50%; background: #E8B84B; box-shadow: 0 0 10px 2px rgba(232,184,75,0.6);
}
.pt-hack-bar {
  position: absolute; top: 0; left: 0; width: 260px; height: 14px;
  background: linear-gradient(90deg, #2F7D43 0%, #2F7D43 var(--gap-x), transparent var(--gap-x), transparent calc(var(--gap-x) + var(--gap-w)), #2F7D43 calc(var(--gap-x) + var(--gap-w)), #2F7D43 100%);
  box-shadow: 0 0 7px rgba(62,242,90,0.52);
}
.pt-hack-status { font-family: 'Courier New', monospace; font-size: 0.72rem; color: #a8916f; }
.pt-hack-status.fail { color: #c96a5a; }

/* Pluie de caractères façon Matrix, en fond de la zone de jeu */
.pt-hack-matrix { position: absolute; inset: 0; overflow: hidden; pointer-events: none; opacity: 0.4; z-index: 0; }
.pt-matrix-col {
  position: absolute; top: -100%; font-family: 'Courier New', monospace; font-size: 12px; line-height: 14px;
  color: #3ef25a; text-shadow: 0 0 4px #3ef25a; white-space: nowrap;
  animation-name: ptMatrixFall; animation-timing-function: linear; animation-iteration-count: infinite;
}
@keyframes ptMatrixFall { from { transform: translateY(0); } to { transform: translateY(220%); } }
.pt-hack-ball { z-index: 1; }
.pt-hack-bar { z-index: 1; }

/* Flash rouge de "dégâts" à chaque brèche manquée */
.pt-hack-stage.pt-hack-damage::after {
  content: ''; position: absolute; inset: 0; z-index: 2; pointer-events: none;
  background: rgba(200,40,40,0.5); animation: ptHackDamageFade 0.35s ease forwards;
}
@keyframes ptHackDamageFade { from { opacity: 1; } to { opacity: 0; } }

/* Disparition brusque du panneau en cas d'échec */
@keyframes ptHackVanish {
  0% { opacity: 1; transform: scale(1); filter: none; }
  25% { opacity: 0.7; transform: scale(1.02) skewX(2deg); filter: hue-rotate(50deg) saturate(2); }
  55% { opacity: 0.25; transform: scale(0.97) skewX(-3deg); }
  100% { opacity: 0; transform: scale(0.88); }
}
.pt-hack-modal.pt-hack-vanish { animation: ptHackVanish 0.48s ease forwards; }

/* ---------- Révélation façon machine à sous ---------- */


/* ---------- Toast ---------- */
.pt-toast-zone {
  position: fixed; top: 90px; left: 50%; transform: translateX(-50%);
  z-index: 500; display: flex; flex-direction: column; gap: 8px; align-items: center;
  pointer-events: none;
}
.pt-toast {
  background: #3A2A1E; color: #F3E7D6; font-family: 'Nunito', sans-serif;
  font-weight: 800; font-size: 0.86rem; padding: 12px 20px; border-radius: 999px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.3); display: inline-flex; align-items: center; gap: 10px;
  animation: ptToastIn .3s cubic-bezier(0.2,0.9,0.3,1.2);
}
.pt-toast svg { width: 16px; height: 16px; flex-shrink: 0; color: #E8B84B; }
.pt-toast.leaving { animation: ptToastOut .3s ease forwards; }
@keyframes ptToastIn { from { transform: translateY(-16px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
@keyframes ptToastOut { to { transform: translateY(-16px); opacity: 0; } }

/* ---------- Palier intermédiaire (25/50/75%), sous la barre de progression ---------- */
.pt-milestone { font-size: 0.78rem; font-style: italic; color: #8B5A2B; margin: -8px 0 4px; }

/* ---------- Bouton "Partager", à côté du bouton de signature ---------- */
.pt-actions-row { display: flex; gap: 10px; }
.pt-actions-row .pt-sign-btn { flex: 1; }
.pt-share-btn {
  position: relative; flex-shrink: 0; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.98rem;
  background: #F7EEDF; color: #8B5A2B; border: none; border-radius: 14px;
  padding: 15px 16px; cursor: pointer; display: flex; align-items: center; justify-content: center;
  transition: background .15s ease;
}
.pt-share-btn:hover:not(:disabled) { background: #F0E1C8; }
.pt-share-btn svg { width: 18px; height: 18px; }
.pt-share-btn.pt-shared { background: #EDEAE3; color: #B7AC9C; cursor: default; }
.pt-share-check {
  position: absolute; top: -6px; right: -6px; width: 18px; height: 18px; border-radius: 50%;
  background: #5A8B4A; color: #fff; display: flex; align-items: center; justify-content: center;
  border: 2px solid #FFFDF9;
}
.pt-share-check svg { width: 10px; height: 10px; }

/* ---------- Fenêtre de partage ---------- */
.pt-share-modal { max-width: 400px; padding: 0; text-align: left; overflow: hidden; }
.pt-share-head {
  padding: 24px 26px 20px; background: linear-gradient(135deg, #C97B3D 0%, #E8B84B 100%);
  color: #fff; text-align: center;
}
.pt-share-head .pt-share-icon {
  width: 44px; height: 44px; border-radius: 50%; background: rgba(255,255,255,0.22);
  display: flex; align-items: center; justify-content: center; margin: 0 auto 12px;
}
.pt-share-head .pt-share-icon svg { width: 22px; height: 22px; }
.pt-share-title { font-family: 'Playfair Display', serif; font-size: 1.15rem; font-weight: 700; margin: 0; line-height: 1.3; }
.pt-share-body { padding: 22px 26px 26px; }
.pt-share-desc { font-size: 0.86rem; color: #6B5142; line-height: 1.55; margin: 0 0 20px; text-align: center; }
.pt-share-option {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  width: 100%; background: #C97B3D; border: none; border-radius: 12px;
  padding: 14px 16px; cursor: pointer; font-family: 'Nunito', sans-serif;
  font-weight: 800; font-size: 0.9rem; color: #FFFDF9; transition: background .15s ease;
}
.pt-share-option:hover { background: #B8691F; }
.pt-share-option svg { width: 16px; height: 16px; }

/* ---------- Commentaires fictifs + réponse officielle ---------- */
.pt-comments { margin-top: 22px; padding-top: 18px; border-top: 1px solid #F0E1C8; }
.pt-comments-header { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.pt-comments-title { font-weight: 800; font-size: 0.86rem; color: #3A2A1E; }
.pt-comment-add-btn {
  display: inline-flex; align-items: center; gap: 6px; background: none; border: none; cursor: pointer;
  color: #8B5A2B; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.76rem;
}
.pt-comment-add-btn svg { width: 13px; height: 13px; }
.pt-comment-add-btn:hover { color: #C97B3D; }
.pt-comment-composer {
  background: linear-gradient(145deg, #FFFDF9, #F7EEDF); border: 1px solid #EAD9BE;
  border-radius: 16px; padding: 14px; margin: 0 0 16px;
  box-shadow: 0 8px 22px rgba(139,90,43,0.08);
}
.pt-comment-composer-label {
  display: block; font-size: 0.76rem; font-weight: 800; color: #4A3628; margin: 0 0 8px;
}
.pt-comment-textarea-wrap { position: relative; }
.pt-comment-composer textarea {
  display: block; width: 100%; min-height: 112px; box-sizing: border-box; resize: vertical;
  border: 1.5px solid #DCC7A7; border-radius: 12px; padding: 13px 14px 34px;
  background: #fff; color: #3A2A1E; font-family: 'Nunito', sans-serif; font-size: 0.9rem;
  line-height: 1.5; transition: border-color .15s ease, box-shadow .15s ease, background .15s ease;
}
.pt-comment-composer textarea::placeholder { color: #A99582; opacity: 1; }
.pt-comment-composer textarea:focus {
  outline: none; border-color: #C97B3D; background: #FFFEFC;
  box-shadow: 0 0 0 4px rgba(201,123,61,0.13);
}
.pt-comment-composer.error textarea { border-color: #E64545; background: #FFF8F8; }
.pt-comment-counter {
  position: absolute; right: 11px; bottom: 9px; color: #A08769;
  font-size: 0.68rem; font-weight: 800; pointer-events: none;
}
.pt-comment-form-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 11px; }
.pt-comment-cancel {
  background: #FFFDF9; border: 1px solid #DCC7A7; border-radius: 10px; color: #7A6250;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.8rem; cursor: pointer; padding: 10px 14px;
}
.pt-comment-cancel:hover { color: #8B5A2B; background: #F7EEDF; }
.pt-comment-submit {
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.86rem;
  background: #C97B3D; color: #FFFDF9; border: none; border-radius: 10px; padding: 10px 17px; cursor: pointer;
}
.pt-comment-submit:hover { background: #B8691F; }
.pt-comment-list { display: flex; flex-direction: column; gap: 10px; }
.pt-comment {
  display: flex; gap: 11px; background: #F7EEDF; border-radius: 14px; padding: 12px 14px;
  border: 1px solid transparent;
}
.pt-comment.pt-comment-mine { background: #EFF7EA; border-color: #C9E0BC; }
.pt-comment-avatar {
  flex-shrink: 0; width: 34px; height: 34px; border-radius: 50%; color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-weight: 800; font-size: 0.72rem; font-family: 'Nunito', sans-serif;
}
.pt-comment-content { flex: 1; min-width: 0; }
.pt-comment-name { display: block; font-weight: 800; font-size: 0.78rem; color: #8B5A2B; margin-bottom: 3px; }
.pt-comment-you { font-weight: 700; color: #5A8B4A; text-transform: none; }
.pt-comment p { font-size: 0.82rem; color: #4A3628; line-height: 1.5; margin: 0; }
.pt-legal-notice {
  background: #FAF6EE; border: 1px solid #E5D3B3; border-radius: 12px;
  padding: 13px 15px; margin-top: 14px; color: #4A3628;
  display: flex; align-items: flex-start; gap: 11px;
}
.pt-legal-notice-seal { flex-shrink: 0; width: 30px; height: 30px; color: #8B713F; margin-top: 1px; }
.pt-legal-notice-head { font-size: .76rem; font-weight: 800; letter-spacing: 0.01em; margin-bottom: 4px; color: #3A2A1E; }
.pt-legal-notice p { margin: 0; font-size: .78rem; line-height: 1.55; color: #6B5142; }

/* ---------- Formulaire obligatoire (prénom + nom) avant de signer ---------- */
.pt-sign-form-modal { max-width: 380px; padding: 26px 24px 24px; text-align: left; }
.pt-sign-form-title { font-family: 'Playfair Display', serif; font-size: 1.05rem; font-weight: 700; color: #3A2A1E; margin-bottom: 6px; text-align: center; }
.pt-sign-form-sub { font-size: 0.8rem; color: #6B5142; text-align: center; margin-bottom: 18px; line-height: 1.4; }
.pt-field { margin-bottom: 14px; text-align: left; }
.pt-field label { display: block; font-size: 0.76rem; font-weight: 800; color: #6B5142; margin-bottom: 5px; }
.pt-field input {
  width: 100%; box-sizing: border-box; padding: 11px 13px; border-radius: 10px;
  border: 1.5px solid #EAD9BE; font-family: 'Nunito', sans-serif; font-size: 0.9rem;
  color: #3A2A1E; background: #FFFDF9;
}
.pt-field input:focus { outline: none; border-color: #C97B3D; }
.pt-field.error input { border-color: #E64545; background: #FDEFEF; }
.pt-field-error { color: #E64545; font-size: 0.7rem; font-weight: 800; margin-top: 3px; min-height: 0; }
.pt-sig-pad-wrap { position: relative; border: 1.5px solid #EAD9BE; border-radius: 12px; overflow: hidden; background: #FFFFFF; }
.pt-sig-pad { display: block; width: 100%; height: 140px; cursor: crosshair; touch-action: none; }
.pt-sig-pad-hint { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: #C9BBA4; font-size: 0.82rem; pointer-events: none; }
.pt-sig-pad-hint.pt-sig-hint-error { color: #E64545; font-weight: 800; }
.pt-sig-clear-btn {
  margin-top: 8px; background: none; border: none; color: #8B713F; font-family: 'Nunito', sans-serif;
  font-weight: 700; font-size: 0.76rem; cursor: pointer; padding: 0; text-decoration: underline;
}
.pt-sig-clear-btn:hover { color: #C97B3D; }
.pt-trace-progress { margin-top: 6px; font-size: 0.74rem; font-weight: 800; color: #8B713F; }

/* ---------- Popup suspect en bas à droite : c'est par là qu'on accède au mini-jeu ---------- */
.pt-exploit-popup {
  position: fixed; bottom: 24px; right: 24px; z-index: 450; width: min(300px, calc(100vw - 32px));
  background: #14100c; border: 1px solid #3a2f22; border-radius: 12px; overflow: hidden;
  box-shadow: 0 14px 40px rgba(0,0,0,0.5); cursor: pointer;
  animation: ptExploitPopIn .3s cubic-bezier(0.2,0.9,0.3,1.2), ptExploitGlitch 2.8s infinite;
}
/* Verrou visuel absolu : même si un ancien minuteur tente de l'afficher, le message
   reste invisible dès que la fenêtre d'une pétition précise n'est pas ouverte. */
#pt-overlay:not(.active) ~ .pt-exploit-popup { display: none !important; }
@keyframes ptExploitPopIn { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
/* Un peu "bugué" en continu : léger tremblement, sauts d'opacité, franges de couleur */
@keyframes ptExploitGlitch {
  0%, 90%, 100% { opacity: 1; transform: translate(0,0); filter: none; }
  91% { opacity: 0.75; transform: translate(-2px,0); filter: hue-rotate(40deg); }
  93% { opacity: 1; transform: translate(2px,0); filter: none; }
  95% { opacity: 0.85; transform: translate(0,1px); filter: hue-rotate(-30deg); }
  97% { opacity: 1; transform: translate(-1px,0); filter: none; }
}
.pt-exploit-popup-body { position: relative; }
.pt-exploit-popup-body::before {
  content: attr(data-glitch); position: absolute; left: 12px; top: 12px; right: 12px;
  color: #ff2b6d; opacity: 0; clip-path: inset(0 0 100% 0); pointer-events: none;
  animation: ptExploitTextGlitch 2.8s infinite;
}
@keyframes ptExploitTextGlitch {
  0%, 90%, 100% { opacity: 0; }
  92% { opacity: 0.7; clip-path: inset(20% 0 60% 0); transform: translateX(-2px); }
  94% { opacity: 0; }
  96% { opacity: 0.5; clip-path: inset(60% 0 10% 0); transform: translateX(2px); }
}
.pt-exploit-popup-head { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: #1e1810; border-bottom: 1px solid #3a2f22; }
.pt-exploit-avatar {
  position: relative; width: 26px; height: 26px; border-radius: 50%; background: #3a2f22; color: #E8B84B; font-weight: 800;
  display: flex; align-items: center; justify-content: center; font-family: 'Courier New', monospace; flex-shrink: 0;
  overflow: hidden;
}
.pt-exploit-avatar img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.pt-exploit-avatar-mark { position: relative; z-index: 0; }
.pt-exploit-from { flex: 1; font-family: 'Courier New', monospace; font-size: 0.74rem; color: #a8916f; font-weight: 700; }
.pt-exploit-popup-close {
  background: none; border: none; color: #6a5a42; cursor: pointer; font-size: 0.9rem; padding: 2px 4px; line-height: 1;
}
.pt-exploit-popup-close:hover { color: #E8B84B; }
.pt-exploit-popup-body {
  padding: 12px; font-family: 'Courier New', monospace; font-size: 0.78rem; color: #d8cdb8; line-height: 1.5;
}
.pt-exploit-popup:hover .pt-exploit-popup-body { color: #E8B84B; }

/* ---------- Mini-jeu : sélection du pourcentage de signatures (1 à 10 %) ---------- */
.pt-hack-stepper { display: flex; align-items: center; justify-content: center; gap: 20px; margin: 18px 0 22px; }
.pt-hack-step-btn {
  width: 40px; height: 40px; border-radius: 10px; border: 1px solid #3a2f22; background: #1a1410;
  color: #E8B84B; font-size: 1.3rem; font-weight: 800; cursor: pointer; line-height: 1;
}
.pt-hack-step-btn:hover:not(:disabled) { background: #241d16; }
.pt-hack-step-btn:disabled { opacity: 0.35; cursor: default; }
.pt-hack-step-value { font-family: 'Courier New', monospace; font-size: 1.5rem; font-weight: 800; color: #E8B84B; min-width: 40px; text-align: center; }
.pt-hack-launch {
  width: 100%; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.94rem;
  background: #E8B84B; color: #1a1410; border: none; border-radius: 12px; padding: 13px 16px; cursor: pointer;
}
.pt-hack-launch:hover { background: #d9a83a; }
.pt-hack-launch:disabled { opacity: .4; cursor: default; background: #8B713F; }

@media (max-width: 560px) {
  .pt-grid { grid-template-columns: 1fr; }
}
`;
  ptStyle.textContent += `
/* Un transfert collectif, sans formulaires ni fenêtres empilées. */
#pt-hack-estimate { font-variant-numeric:tabular-nums; }
#pt-hack-overlay { z-index:1100; }
.pt-modal.pt-hack-modal.pt-transfer-modal { width:min(640px,calc(100vw - 24px)); height:min(620px,calc(100dvh - 24px)); max-height:none; overflow:hidden; margin:0; padding:26px; display:grid; grid-template-rows:auto minmax(0,1fr) auto; gap:18px; background:radial-gradient(ellipse at top,#193541,#0e1b25 75%); border:1px solid #41606a; border-radius:22px; color:#e4ecee; font-family:'Nunito',sans-serif; box-shadow:0 24px 100px #0008; text-align:left; }
#pt-hack-overlay:has(.pt-transfer-modal) { align-items:center; padding:12px; overflow:hidden; }
.pt-transfer-head { padding-right:32px; }
.pt-transfer-kicker { color:#d8b676; letter-spacing:2px; font-size:10px; font-weight:900; margin-bottom:9px; }
.pt-transfer-modal h2 { margin:0; font:700 clamp(22px,4vw,30px)/1.15 'Playfair Display',Georgia,serif; color:#f5e7cc; }
.pt-transfer-sub { font-size:12px; color:#9db6bf; margin:10px 0 0; }
.pt-transfer-grid { min-height:0; overflow:hidden; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); grid-template-rows:repeat(5,minmax(0,1fr)); gap:7px; mask-image:linear-gradient(transparent,#000 5%,#000 95%,transparent); }
.pt-transfer-account { min-height:0; min-width:0; display:flex; align-items:center; gap:10px; padding:7px 10px; border:1px solid #ffffff13; border-radius:10px; background:#ffffff05; color:#d6e6e6; }
.pt-transfer-account>span { width:32px; height:32px; flex-shrink:0; display:grid; place-items:center; border-radius:50%; font-size:10px; font-weight:800; }
.pt-transfer-account>div { min-width:0; }
.pt-transfer-account b { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font:700 11px/1.5 'Nunito',sans-serif; }
.pt-transfer-account small { display:block; font-size:9px; color:#9dbebd; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.pt-transfer-account[data-phase="0"] { animation:ptStreamA .18s ease-out; }
.pt-transfer-account[data-phase="1"] { animation:ptStreamB .18s ease-out; }
@keyframes ptStreamA { from{opacity:.25;transform:translateY(8px)}to{opacity:1;transform:none} }
@keyframes ptStreamB { from{opacity:.25;transform:translateY(8px)}to{opacity:1;transform:none} }
.pt-transfer-modal.complete .pt-transfer-account { animation:none; }
.pt-transfer-result { display:flex; justify-content:center; align-items:baseline; gap:10px; margin:0 0 12px; }
.pt-transfer-result strong { font:800 clamp(26px,5vw,38px)/1 'Nunito',sans-serif; font-variant-numeric:tabular-nums; color:#efd295; }
.pt-transfer-result>span { font-size:12px; color:#aac1c8; }
.pt-transfer-modal progress { display:block; width:100%; height:5px; border:0; border-radius:10px; overflow:hidden; accent-color:#daba7d; background:#263e48; }
.pt-transfer-modal progress::-webkit-progress-bar { background:#263e48; }
.pt-transfer-modal progress::-webkit-progress-value { background:linear-gradient(90deg,#78b8bc,#edcc90); }
.pt-transfer-modal progress::-moz-progress-bar { background:#daba7d; }
#pt-transfer-status { text-align:center; color:#adc3c8; font-size:11px; min-height:32px; margin:10px 0 7px; line-height:1.4; }
.pt-transfer-modal .pt-hack-launch { min-height:44px; background:#e3be7b; color:#30261a; border:0; box-shadow:none; font-family:'Nunito',sans-serif; }
.pt-transfer-modal .pt-hack-launch:hover { background:#f3d8a4; }
#pt-modal .pt-hack-gain { padding:10px 12px; margin-bottom:14px; color:#78501e; background:#f9e6bd; border:1px solid #e9ca8c; border-radius:10px; font:800 14px/1.3 'Nunito',sans-serif; }
@media(max-width:520px){.pt-modal.pt-hack-modal.pt-transfer-modal{padding:20px 14px;gap:14px}.pt-transfer-account{padding:6px;gap:6px}.pt-transfer-account>span{width:26px;height:26px}.pt-transfer-account b{font-size:10px}.pt-transfer-modal .pt-hack-launch{font-size:13px}}
@media(max-height:520px){.pt-modal.pt-hack-modal.pt-transfer-modal{padding:12px 18px;gap:10px}.pt-transfer-head h2{font-size:22px}.pt-transfer-kicker{margin-bottom:4px;font-size:9px}.pt-transfer-sub{display:none}.pt-transfer-grid{gap:3px}.pt-transfer-account{padding:2px 7px;border-radius:6px;gap:7px}.pt-transfer-account>span{width:23px;height:23px;font-size:8px}.pt-transfer-account b{font-size:10px}.pt-transfer-account small{font-size:8px}.pt-transfer-result{margin-bottom:6px}.pt-transfer-result strong{font-size:25px}#pt-transfer-status{margin:5px 0;min-height:16px;font-size:10px}.pt-transfer-modal .pt-hack-launch{padding:9px 12px;min-height:38px;font-size:12px}}
@media(max-height:440px){.pt-transfer-grid{grid-template-rows:repeat(3,minmax(0,1fr))}.pt-transfer-account:nth-child(n+7){display:none}}

`;
  document.head.appendChild(ptStyle);

  /* ============================================================
     2 bis. REFONTE : plateforme de pétitions (préfixe ptx-)
     Surcouche de style : la page d'accueil des pétitions, les
     cartes, et le détail d'une pétition affiché comme une vraie
     page (et plus comme une petite fenêtre).
     ============================================================ */

  const ptxStyle = document.createElement('style');
  ptxStyle.textContent = `
body:has(#petition.active) { overflow-x: hidden; }
body:has(#petition.active) footer.ft-footer { margin-top: 0; }
html.ptx-lock, html.ptx-lock body { overflow: hidden !important; }
.ptx { --ink: #221A14; --mute: #7A6A5C; --line: #EADFCF; --card: #fff; --bg: #FAF6F0; --red: #D2452C; --red2: #B5361F; --green: #2F8A4C; --gold: #E8B84B;
  position: relative; width: 100vw; left: 50%; margin-left: -50vw; margin-top: -40px; margin-bottom: -80px;
  background: var(--bg); color: var(--ink); font-family: 'Nunito', system-ui, sans-serif; -webkit-font-smoothing: antialiased; padding-bottom: 90px; }
.ptx *, .ptx *::before, .ptx *::after, #pt-overlay .ptx-d *, #ptx-thanks * { box-sizing: border-box; }
.ptx button, .ptx-d button, #ptx-thanks button { font-family: inherit; }
.ptx h1, .ptx h2, .ptx h3, .ptx p { margin: 0; }
.ptx-wrap { max-width: 1160px; margin: 0 auto; padding: 0 28px; }

/* ---------- En-tête ---------- */
.ptx-hero { position: relative; overflow: hidden; background: #fff; border-bottom: 1px solid var(--line); }
.ptx-hero::after { content: ""; position: absolute; right: -120px; top: -140px; width: 520px; height: 520px; border-radius: 50%; background: radial-gradient(circle, rgba(210,69,44,.12), transparent 65%); pointer-events: none; }
.ptx-hero-in { position: relative; z-index: 1; display: grid; grid-template-columns: 1.2fr 1fr; gap: 40px; align-items: center; padding: 52px 28px 44px; }
.ptx-brand { display: inline-flex; align-items: center; gap: 8px; font-weight: 900; font-size: .78rem; letter-spacing: .14em; text-transform: uppercase; color: var(--red); margin-bottom: 14px; }
.ptx-brand svg { width: 18px; height: 18px; }
.ptx-hero h1 { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(2.3rem, 5vw, 3.8rem); line-height: 1; letter-spacing: -.02em; }
.ptx-hero h1 em { font-style: italic; color: var(--red); }
.ptx-hero-sub { color: var(--mute); font-size: 1.02rem; line-height: 1.6; margin-top: 14px !important; max-width: 520px; }
.ptx-search { margin-top: 24px; display: flex; align-items: center; gap: 10px; height: 52px; padding: 0 8px 0 18px; border-radius: 999px; background: var(--bg); border: 1.5px solid var(--line); max-width: 520px; transition: border-color .15s, box-shadow .15s; }
.ptx-search:focus-within { border-color: var(--red); box-shadow: 0 0 0 4px rgba(210,69,44,.12); background: #fff; }
.ptx-search svg { width: 18px; height: 18px; color: var(--mute); flex-shrink: 0; }
.ptx-search input { flex: 1; min-width: 0; border: none; background: none; outline: none; font: inherit; font-size: .96rem; color: var(--ink); }
.ptx-search button { border: none; background: none; color: var(--mute); cursor: pointer; font-weight: 800; font-size: .8rem; padding: 8px 10px; display: none; }
.ptx-search.has button { display: block; }
.ptx-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.ptx-stat { background: var(--bg); border: 1px solid var(--line); border-radius: 18px; padding: 18px; }
.ptx-stat b { display: block; font-family: 'Playfair Display', Georgia, serif; font-size: 1.9rem; font-weight: 900; line-height: 1.05; font-variant-numeric: tabular-nums; }
.ptx-stat small { display: block; color: var(--mute); font-size: .78rem; font-weight: 700; margin-top: 4px; }
.ptx-stat.red b { color: var(--red); }
.ptx-stat.green b { color: var(--green); }
.ptx-live { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-radius: 14px; background: #fff; border: 1px solid var(--line); font-size: .84rem; color: var(--mute); min-height: 46px; overflow: hidden; }
.ptx-live i { width: 9px; height: 9px; border-radius: 50%; background: #E33; flex-shrink: 0; box-shadow: 0 0 0 0 rgba(238,51,51,.5); animation: ptxPulse 1.6s infinite; }
@keyframes ptxPulse { 70% { box-shadow: 0 0 0 8px rgba(238,51,51,0); } 100% { box-shadow: 0 0 0 0 rgba(238,51,51,0); } }
.ptx-live span { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ptx-live span.in { animation: ptxSlide .45s ease; }
@keyframes ptxSlide { from { opacity: 0; transform: translateY(8px); } }
.ptx-live b { color: var(--ink); }

/* ---------- À la une ---------- */
.ptx-sec { padding-top: 40px; }
.ptx-sec-h { display: flex; align-items: flex-end; justify-content: space-between; gap: 14px; margin-bottom: 16px; flex-wrap: wrap; }
.ptx-sec-h h2 { font-family: 'Playfair Display', Georgia, serif; font-weight: 800; font-size: clamp(1.4rem, 2.6vw, 1.9rem); }
.ptx-feat { display: grid; grid-template-columns: 1.1fr 1fr; background: #fff; border: 1px solid var(--line); border-radius: 24px; overflow: hidden; box-shadow: 0 16px 40px rgba(34,26,20,.08); cursor: pointer; transition: transform .2s, box-shadow .2s; }
.ptx-feat:hover { transform: translateY(-3px); box-shadow: 0 22px 50px rgba(34,26,20,.12); }
.ptx-feat-img { position: relative; min-height: 320px; background: #EAD9BE; }
.ptx-feat-img img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.ptx-feat-body { padding: 30px 32px; display: flex; flex-direction: column; gap: 14px; }
.ptx-tag { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; font-size: .7rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; padding: 5px 11px; border-radius: 999px; background: rgba(210,69,44,.1); color: var(--red); }
.ptx-tag svg { width: 12px; height: 12px; }
.ptx-feat h3 { font-family: 'Playfair Display', Georgia, serif; font-size: clamp(1.35rem, 2.4vw, 1.8rem); font-weight: 800; line-height: 1.2; }
.ptx-feat p { color: var(--mute); line-height: 1.6; font-size: .95rem; }
.ptx-feat .ptx-cta { margin-top: auto; }

/* ---------- Onglets + outils ---------- */
.ptx-tools { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; border-bottom: 1px solid var(--line); }
.ptx-tabs { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; }
.ptx-tabs::-webkit-scrollbar { display: none; }
.ptx-tab { flex-shrink: 0; height: 46px; padding: 0 14px; border: none; background: none; cursor: pointer; font-weight: 800; font-size: .88rem; color: var(--mute); border-bottom: 3px solid transparent; margin-bottom: -1px; display: inline-flex; align-items: center; gap: 7px; transition: color .15s, border-color .15s; }
.ptx-tab em { font-style: normal; font-size: .72rem; font-weight: 900; background: #F1E8DB; color: #8B7560; padding: 2px 8px; border-radius: 999px; }
.ptx-tab:hover { color: var(--ink); }
.ptx-tab.on { color: var(--ink); border-bottom-color: var(--red); }
.ptx-tab.on em { background: var(--red); color: #fff; }
.ptx-gear { width: 38px; height: 38px; flex-shrink: 0; border-radius: 12px; border: 1px solid var(--line); background: #fff; color: var(--mute); cursor: pointer; display: flex; align-items: center; justify-content: center; }
.ptx-gear:hover { color: var(--ink); }
.ptx-gear svg { width: 17px; height: 17px; }

/* ---------- Cartes ---------- */
.ptx-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
.ptx-card { position: relative; display: flex; flex-direction: column; background: var(--card); border: 1px solid var(--line); border-radius: 20px; overflow: hidden; cursor: pointer; transition: transform .2s, box-shadow .2s; box-shadow: 0 6px 18px rgba(34,26,20,.05); animation: ptxIn .35s ease both; }
.ptx-card:hover { transform: translateY(-4px); box-shadow: 0 18px 38px rgba(34,26,20,.12); }
@keyframes ptxIn { from { opacity: 0; transform: translateY(8px); } }
.ptx-card-img { position: relative; aspect-ratio: 16 / 10; background: #EAD9BE; overflow: hidden; }
.ptx-card-img img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .4s; }
.ptx-card:hover .ptx-card-img img { transform: scale(1.04); }
.ptx-badges { position: absolute; left: 12px; top: 12px; right: 12px; display: flex; gap: 6px; flex-wrap: wrap; }
.ptx-badge { display: inline-flex; align-items: center; gap: 5px; font-size: .68rem; font-weight: 900; padding: 5px 10px; border-radius: 999px; background: rgba(255,255,255,.94); color: var(--ink); box-shadow: 0 4px 12px rgba(0,0,0,.12); }
.ptx-badge svg { width: 12px; height: 12px; }
.ptx-badge.signed { color: var(--green); }
.ptx-badge.win { background: var(--green); color: #fff; }
.ptx-badge.hot { background: var(--red); color: #fff; }
.ptx-badge.soon { background: rgba(34,26,20,.8); color: #fff; }
.ptx-card-body { padding: 16px 18px 18px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
.ptx-card h3 { font-family: 'Nunito', system-ui, sans-serif; font-size: 1.02rem; font-weight: 900; line-height: 1.3; }
.ptx-teaser { color: var(--mute); font-size: .84rem; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ptx-card-prog { margin-top: auto; }
.ptx .pt-card-progress-label { display: flex; justify-content: space-between; align-items: baseline; font-size: .8rem; font-weight: 800; margin-bottom: 7px; }
.ptx .pt-card-progress-label span:first-child { color: var(--ink); }
.ptx .pt-card-progress-label span:last-child { color: var(--red); font-variant-numeric: tabular-nums; }
.ptx .pt-bar { height: 8px; background: #F1E8DB; border-radius: 999px; overflow: hidden; }
.ptx .pt-bar-fill { height: 100%; background: linear-gradient(90deg, var(--red), #EA7B45); border-radius: 999px; box-shadow: none; transition: width .5s ease; }
.ptx .pt-bar-fill.complete { background: linear-gradient(90deg, #2F8A4C, #57B26F); }
.ptx-goal { font-size: .74rem; color: var(--mute); margin-top: 6px; font-weight: 700; }
.ptx-card.win .pt-card-progress-label span:last-child { color: var(--green); }
.ptx-card.pt-locked { cursor: default; }
.ptx-card.pt-locked .ptx-card-img img { filter: grayscale(.8) brightness(.8); }
.ptx-card.pt-locked:hover { transform: none; }
.ptx-soon { display: flex; align-items: center; gap: 8px; font-size: .8rem; font-weight: 800; color: var(--mute); background: var(--bg); border-radius: 12px; padding: 10px 12px; }
.ptx-soon svg { width: 15px; height: 15px; }
.ptx-card.pt-card-bounce { animation: ptxBump .6s cubic-bezier(.3,.9,.4,1.3); }
.ptx-card.pt-card-bounce .pt-card-progress-label span:first-child { animation: ptxFlash .8s ease; }
@keyframes ptxBump { 30% { transform: translateY(-3px) scale(1.015); } }
@keyframes ptxFlash { 30% { color: var(--red); } }
.ptx-card.pt-card-completing { animation: ptxWin 1.1s cubic-bezier(.2,.9,.25,1.2); }
@keyframes ptxWin { 30% { transform: scale(1.05); box-shadow: 0 0 0 4px rgba(47,138,76,.4), 0 20px 40px rgba(47,138,76,.25); } }
.ptx-empty { grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: var(--mute); background: #fff; border: 1px dashed var(--line); border-radius: 20px; }

/* ---------- Boutons ---------- */
.ptx-cta { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 50px; padding: 0 26px; border-radius: 999px; border: none; cursor: pointer; font-weight: 900; font-size: .96rem; background: var(--red); color: #fff; box-shadow: 0 10px 22px rgba(210,69,44,.3); transition: transform .15s, background .15s, box-shadow .2s; }
.ptx-cta:hover { background: var(--red2); transform: translateY(-2px); }
.ptx-cta svg { width: 18px; height: 18px; }
.ptx-cta.ghost { background: #fff; color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--line); }
.ptx-cta.ghost:hover { background: var(--bg); }

/* ---------- Détail : une vraie page ---------- */
#pt-overlay.pt-overlay { padding: 0; background: var(--bg, #FAF6F0); align-items: stretch; z-index: 400; }
#pt-overlay.pt-overlay.active { display: block; animation: ptxPage .28s ease; }
@keyframes ptxPage { from { opacity: 0; transform: translateY(14px); } }
#pt-modal.pt-modal { max-width: none; width: 100%; margin: 0; border-radius: 0; box-shadow: none; overflow: visible; background: transparent; animation: none; }
.ptx-d { --ink: #221A14; --mute: #7A6A5C; --line: #EADFCF; --bg: #FAF6F0; --red: #D2452C; --red2: #B5361F; --green: #2F8A4C;
  min-height: 100vh; background: var(--bg); color: var(--ink); font-family: 'Nunito', system-ui, sans-serif; padding-bottom: 100px; }
.ptx-d-top { position: sticky; top: 0; z-index: 5; background: rgba(255,255,255,.94); backdrop-filter: blur(10px); border-bottom: 1px solid var(--line); }
.ptx-d-top-in { max-width: 1160px; margin: 0 auto; padding: 0 28px; height: 60px; display: flex; align-items: center; gap: 14px; }
#pt-modal .ptx-back { position: static; width: auto; height: 40px; padding: 0 16px 0 12px; border-radius: 999px; background: var(--bg); color: var(--ink); border: 1px solid var(--line); font-weight: 800; font-size: .86rem; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
#pt-modal .ptx-back:hover { background: #F1E8DB; }
.ptx-back svg { width: 16px; height: 16px; }
.ptx-d-brand { margin-left: auto; font-weight: 900; font-size: .76rem; letter-spacing: .14em; text-transform: uppercase; color: var(--red); display: inline-flex; align-items: center; gap: 7px; }
.ptx-d-brand svg { width: 16px; height: 16px; }
.ptx-d-wrap { max-width: 1160px; margin: 0 auto; padding: 30px 28px 0; }
.ptx-d-head { margin-bottom: 22px; max-width: 820px; }
.ptx-d-head h1 { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(1.7rem, 3.6vw, 2.6rem); line-height: 1.12; letter-spacing: -.01em; margin: 10px 0 14px; }
.ptx-d-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; color: var(--mute); font-size: .88rem; }
.ptx-d-meta b { color: var(--ink); }
.ptx-av { width: 34px; height: 34px; border-radius: 50%; background: linear-gradient(135deg, #F0C15E, #C97B3D); color: #3A2A1E; display: inline-flex; align-items: center; justify-content: center; font-weight: 900; overflow: hidden; }
.ptx-av img { width: 100%; height: 100%; object-fit: cover; }
.ptx-d-grid { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 36px; align-items: start; }
.ptx-d-img { border-radius: 22px; overflow: hidden; background: #EAD9BE; aspect-ratio: 16 / 9; box-shadow: 0 16px 40px rgba(34,26,20,.12); }
.ptx-d-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ptx-d-nav { position: sticky; top: 60px; z-index: 3; display: flex; gap: 4px; background: var(--bg); border-bottom: 1px solid var(--line); margin: 22px 0 6px; }
.ptx-d-nav button { height: 46px; padding: 0 14px; border: none; background: none; cursor: pointer; font-weight: 800; font-size: .88rem; color: var(--mute); border-bottom: 3px solid transparent; margin-bottom: -1px; }
.ptx-d-nav button:hover, .ptx-d-nav button.on { color: var(--ink); border-bottom-color: var(--red); }
.ptx-block { padding: 22px 0 8px; scroll-margin-top: 120px; }
.ptx-block h2 { font-family: 'Playfair Display', Georgia, serif; font-size: 1.4rem; font-weight: 800; margin-bottom: 14px; }
.ptx-story p { font-size: 1.02rem; line-height: 1.75; color: #3E3128; margin-bottom: 14px; }
.ptx-story p:first-child::first-letter { font-family: 'Playfair Display', Georgia, serif; float: left; font-size: 3.4rem; line-height: .9; padding: 4px 8px 0 0; color: var(--red); font-weight: 900; }
.ptx-timeline { list-style: none; margin: 0; padding: 0 0 0 22px; position: relative; }
.ptx-timeline::before { content: ""; position: absolute; left: 6px; top: 6px; bottom: 6px; width: 2px; background: var(--line); }
.ptx-timeline li { position: relative; padding: 0 0 18px 10px; }
.ptx-timeline li::before { content: ""; position: absolute; left: -21px; top: 4px; width: 12px; height: 12px; border-radius: 50%; background: #fff; border: 3px solid var(--line); }
.ptx-timeline li.red::before { border-color: var(--red); }
.ptx-timeline li.green::before { border-color: var(--green); background: var(--green); }
.ptx-timeline b { display: block; font-size: .95rem; }
.ptx-timeline small { color: var(--mute); font-size: .8rem; }
#pt-overlay .pt-comments { margin-top: 0; }
#pt-overlay .pt-comments-header { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
#pt-overlay .pt-comments-title { font-family: 'Playfair Display', Georgia, serif; font-size: 1.4rem; font-weight: 800; color: var(--ink); }
#pt-overlay .pt-comment { background: #fff; border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px; margin-bottom: 10px; }
#pt-overlay .pt-comment-mine { border-color: rgba(210,69,44,.4); background: #FFF8F5; }
#pt-overlay .pt-comment-add-btn { background: #fff; border: 1.5px solid var(--line); color: var(--ink); border-radius: 999px; padding: 9px 14px; font-weight: 800; }
#pt-overlay .pt-legal-notice { margin-top: 18px; }

/* Colonne de signature */
.ptx-side { position: sticky; top: 80px; }
.ptx-sign { background: #fff; border: 1px solid var(--line); border-radius: 22px; padding: 22px; box-shadow: 0 16px 40px rgba(34,26,20,.08); }
.ptx-sign .pt-modal-progress { margin: 0 0 12px; }
.ptx-sign .pt-modal-progress-label { display: flex; flex-direction: column; gap: 2px; margin-bottom: 12px; color: var(--mute); font-size: .86rem; font-weight: 700; }
.ptx-sign .pt-modal-progress-label span:first-child { font-family: 'Playfair Display', Georgia, serif; font-size: 2.1rem; font-weight: 900; color: var(--ink); line-height: 1.05; font-variant-numeric: tabular-nums; }
.ptx-sign .pt-modal-bar { height: 12px; background: #F1E8DB; border-radius: 999px; }
.ptx-sign .pt-modal-bar-fill { background: linear-gradient(90deg, var(--red), #EA7B45); }
.ptx-sign .pt-modal-bar-fill.complete { background: linear-gradient(90deg, #2F8A4C, #57B26F); }
.ptx-left { display: flex; justify-content: space-between; font-size: .8rem; color: var(--mute); font-weight: 700; margin-bottom: 16px; }
.ptx-left b { color: var(--red); }
.ptx-sign .pt-milestone { margin: 0 0 14px; }
#pt-overlay .pt-sign-btn { width: 100%; height: 54px; border-radius: 999px; background: var(--red); color: #fff; font-size: 1rem; font-weight: 900; box-shadow: 0 10px 22px rgba(210,69,44,.28); padding: 0 18px; }
#pt-overlay .pt-sign-btn:hover { background: var(--red2); }
#pt-overlay .pt-sign-btn.pt-signed { background: #E7F3EA; color: var(--green); box-shadow: none; }
#pt-overlay .pt-sign-btn:disabled { cursor: default; }
.ptx-share { width: 100%; height: 46px; margin-top: 10px; border-radius: 999px; border: 1.5px solid var(--line); background: #fff; color: var(--ink); font-weight: 800; font-size: .9rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; }
.ptx-share svg { width: 16px; height: 16px; }
.ptx-share:hover:not(:disabled) { background: var(--bg); }
.ptx-share.pt-shared { color: var(--green); border-color: #CFE6D5; cursor: default; }
.ptx-signers { margin-top: 20px; border-top: 1px solid var(--line); padding-top: 16px; }
.ptx-signers h4 { margin: 0 0 10px; font-size: .78rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; color: var(--mute); display: flex; align-items: center; gap: 8px; }
.ptx-signers h4 i { width: 8px; height: 8px; border-radius: 50%; background: #E33; animation: ptxPulse 1.6s infinite; }
.ptx-signers ul { list-style: none; margin: 0; padding: 0; }
.ptx-signers li { display: flex; align-items: center; gap: 10px; padding: 7px 0; font-size: .86rem; }
.ptx-signers li.new { animation: ptxSlide .5s ease; }
.ptx-signers li .a { width: 30px; height: 30px; border-radius: 50%; color: #fff; font-weight: 900; font-size: .72rem; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.ptx-signers li span.t { flex: 1; min-width: 0; line-height: 1.3; }
.ptx-signers li b { font-weight: 800; }
.ptx-signers li small { color: var(--mute); font-size: .74rem; white-space: nowrap; }
.ptx-signers li.me { background: #FFF8F5; margin: 0 -8px; padding: 7px 8px; border-radius: 10px; }
.ptx-win { display: flex; align-items: center; gap: 14px; padding: 18px 20px; border-radius: 18px; background: linear-gradient(135deg, #2F8A4C, #3FA461); color: #fff; margin-bottom: 18px; box-shadow: 0 14px 30px rgba(47,138,76,.28); animation: ptCompleteBannerIn .9s cubic-bezier(.2,.9,.25,1.2); }
.ptx-win svg { width: 34px; height: 34px; flex-shrink: 0; }
.ptx-win b { display: block; font-size: 1.1rem; font-weight: 900; }
.ptx-win span { font-size: .88rem; opacity: .9; }
.ptx-mbar { display: none; }

/* ---------- Merci ! ---------- */
#ptx-thanks { --ink: #221A14; --line: #EADFCF; --bg: #FAF6F0; --red: #D2452C; --red2: #B5361F; --green: #2F8A4C; }
#ptx-thanks .pt-modal { max-width: 440px; text-align: center; padding: 34px 28px 26px; margin-top: 10vh; }
.ptx-ty-ic { width: 76px; height: 76px; border-radius: 50%; margin: 0 auto 16px; background: #E7F3EA; color: #2F8A4C; display: flex; align-items: center; justify-content: center; animation: ptxWin 1s ease; }
.ptx-ty-ic svg { width: 38px; height: 38px; }
#ptx-thanks h3 { font-family: 'Playfair Display', Georgia, serif; font-size: 1.6rem; font-weight: 900; color: #221A14; margin: 0 0 8px; }
#ptx-thanks p { color: #7A6A5C; font-size: .92rem; line-height: 1.55; margin: 0 0 16px; }
.ptx-ty-rew { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 999px; background: #FFF4DC; color: #8B5A2B; font-weight: 900; margin-bottom: 20px; }
.ptx-ty-rew svg { width: 18px; height: 18px; }
.ptx-ty-next { text-align: left; display: flex; gap: 12px; align-items: center; padding: 12px; border-radius: 16px; border: 1px solid #EADFCF; background: #FAF6F0; margin-bottom: 16px; cursor: pointer; }
.ptx-ty-next:hover { border-color: #D2452C; }
.ptx-ty-next img { width: 64px; height: 48px; border-radius: 10px; object-fit: cover; background: #EAD9BE; flex-shrink: 0; }
.ptx-ty-next small { display: block; font-size: .68rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; color: #D2452C; }
.ptx-ty-next b { display: block; font-size: .88rem; color: #221A14; line-height: 1.3; }
.ptx-ty-btns { display: flex; gap: 10px; }
.ptx-ty-btns .ptx-cta { flex: 1; height: 46px; padding: 0 14px; font-size: .88rem; }

/* ---------- Formulaire de signature : même identité ---------- */
#pt-sign-overlay .pt-sign-btn { background: #D2452C; border-radius: 999px; height: 52px; }
#pt-sign-overlay .pt-sign-btn:hover { background: #B5361F; }
#pt-sign-overlay .pt-sign-form-title { font-size: 1.2rem; }

/* ---------- Responsive ---------- */
@media (max-width: 980px) {
  .ptx-hero-in { grid-template-columns: 1fr; gap: 26px; padding-top: 36px; }
  .ptx-grid { grid-template-columns: 1fr 1fr; }
  .ptx-feat { grid-template-columns: 1fr; }
  .ptx-feat-img { min-height: 0; aspect-ratio: 16 / 9; }
  .ptx-d-grid { grid-template-columns: 1fr; }
  .ptx-side { position: static; order: -1; }
  .ptx-d-main { order: 0; }
}
@media (max-width: 620px) {
  .ptx-wrap { padding: 0 14px; }
  .ptx-hero-in { padding: 28px 16px 26px; }
  .ptx-stats { gap: 8px; }
  .ptx-stat { padding: 12px; }
  .ptx-stat b { font-size: 1.3rem; }
  .ptx-grid { grid-template-columns: 1fr; }
  .ptx-feat-body { padding: 20px; }
  .ptx-d-top-in { padding: 0 14px; }
  .ptx-d-brand span { display: none; }
  .ptx-d-wrap { padding: 20px 14px 0; }
  .ptx-sign { padding: 18px; }
  .ptx-d-nav { top: 60px; overflow-x: auto; }
  .ptx-mbar { display: flex; position: fixed; left: 0; right: 0; bottom: 0; z-index: 6; align-items: center; gap: 12px; padding: 10px 14px calc(10px + env(safe-area-inset-bottom)); background: rgba(255,255,255,.97); border-top: 1px solid var(--line); box-shadow: 0 -8px 24px rgba(0,0,0,.08); transform: translateY(110%); transition: transform .25s; }
  .ptx-mbar.on { transform: none; }
  .ptx-mbar span { flex: 1; font-size: .8rem; color: var(--mute); }
  .ptx-mbar span b { display: block; color: var(--ink); font-size: 1rem; }
  .ptx-mbar .ptx-cta { height: 44px; padding: 0 20px; font-size: .9rem; }
}
`;
  document.head.appendChild(ptxStyle);

  /* ============================================================
     3. ICÔNES
     ============================================================ */

  const PT_ICONS = {
    petition: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M3 10.5 13 4v16l-10-6.5z"/><path d="M13 8.5h4a3 3 0 0 1 0 6h-1"/></svg>`,
    pen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M20 6 9 17l-5-5"/></svg>`,
    star: `<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
    share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-3.2M8.6 13.4l6.8 3.2"/></svg>`,
    chevron: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M6 9l6 6 6-6"/></svg>`,
    seal: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="9.2" r="6.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9 14.8 7.2 21l4.8-2.5L16.8 21l-1.8-6.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 5.6l1.05 2.15 2.35.35-1.7 1.65.4 2.35-2.1-1.1-2.1 1.1.4-2.35-1.7-1.65 2.35-.35z" fill="currentColor"/></svg>`,
    settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`
  };



  function ptEscape(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ============================================================
     4. ÉTAT + SAUVEGARDE
     ============================================================ */

  let ptSigned = [];
  let ptExtraAccounts = {}; // { [petitionKey]: ['Kira560XDE', ...] }
  let ptHackData = ptReadHackData();
  let ptSignerName = null; // { prenom, nom } — mémorisé une fois, réutilisé/pré-rempli pour les pétitions suivantes
  let ptUserComments = {}; // { [petitionKey]: { name, text } } — un seul commentaire par pétition
  let ptShared = []; // clés des pétitions déjà partagées
  let ptExploitCooldownUntil = 0; // timestamp (ms) avant lequel le popup d'exploit reste caché
  let ptExploitIntroDone = false;
  let ptHackUsage = { count: 0, cooldownUntil: 0 };
  let ptUnlockOverrides = {}; // { [petitionKey]: timestampDeMiseEnLigne }
  let ptPctOverrides = {}; // { [petitionKey]: { pct, setAt } }
  let ptGoalOverrides = {}; // { [petitionKey]: nouvelObjectif }
  let ptSpeedOverrides = {}; // { [petitionKey]: nouvelleVitesseParHeure }
  let ptFirstVisitConfig = {}; // { [petitionKey]: pctDeDépart }, appliqué à la toute première visite seulement

  try {
    const saved = localStorage.getItem(PT_SIGNED_KEY);
    if (saved) ptSigned = JSON.parse(saved) || [];
  } catch (e) { /* stockage indisponible : progression en mémoire seulement */ }
  try {
    const savedAccounts = localStorage.getItem(PT_ACCOUNTS_KEY);
    if (savedAccounts) ptExtraAccounts = JSON.parse(savedAccounts) || {};
  } catch (e) { /* stockage indisponible */ }
  try {
    const savedName = localStorage.getItem(PT_SIGNER_KEY);
    if (savedName) ptSignerName = JSON.parse(savedName);
  } catch (e) { /* stockage indisponible */ }
  try {
    const savedComments = localStorage.getItem(PT_USER_COMMENTS_KEY);
    if (savedComments) ptUserComments = JSON.parse(savedComments) || {};
  } catch (e) { /* stockage indisponible */ }
  try {
    const savedShared = localStorage.getItem(PT_SHARED_KEY);
    if (savedShared) ptShared = JSON.parse(savedShared) || [];
  } catch (e) { /* stockage indisponible */ }
  try {
    const savedCooldown = localStorage.getItem(PT_EXPLOIT_COOLDOWN_KEY);
    if (savedCooldown) ptExploitCooldownUntil = Number(savedCooldown) || 0;
  } catch (e) { /* stockage indisponible */ }
  try { ptExploitIntroDone = localStorage.getItem(PT_EXPLOIT_INTRO_DONE_KEY) === '1'; } catch (e) { /* stockage indisponible */ }
  try {
    const savedUsage = localStorage.getItem(PT_HACK_USAGE_KEY);
    if (savedUsage) ptHackUsage = { ...ptHackUsage, ...(JSON.parse(savedUsage) || {}) };
  } catch (e) { /* stockage indisponible */ }
  try {
    const savedOverrides = localStorage.getItem(PT_UNLOCK_OVERRIDES_KEY);
    if (savedOverrides) ptUnlockOverrides = JSON.parse(savedOverrides) || {};
  } catch (e) { /* stockage indisponible */ }
  try {
    const savedPct = localStorage.getItem(PT_PCT_OVERRIDES_KEY);
    if (savedPct) ptPctOverrides = JSON.parse(savedPct) || {};
  } catch (e) { /* stockage indisponible */ }
  try {
    const savedGoal = localStorage.getItem(PT_GOAL_OVERRIDES_KEY);
    if (savedGoal) ptGoalOverrides = JSON.parse(savedGoal) || {};
  } catch (e) { /* stockage indisponible */ }
  try {
    const savedSpeed = localStorage.getItem(PT_SPEED_OVERRIDES_KEY);
    if (savedSpeed) ptSpeedOverrides = JSON.parse(savedSpeed) || {};
  } catch (e) { /* stockage indisponible */ }
  try {
    const savedFvc = localStorage.getItem(PT_FIRST_VISIT_CONFIG_KEY);
    if (savedFvc) ptFirstVisitConfig = JSON.parse(savedFvc) || {};
  } catch (e) { /* stockage indisponible */ }

  function ptSavePctOverrides() {
    try { localStorage.setItem(PT_PCT_OVERRIDES_KEY, JSON.stringify(ptPctOverrides)); } catch (e) { /* silencieux */ }
  }
  function ptSaveGoalOverrides() {
    try { localStorage.setItem(PT_GOAL_OVERRIDES_KEY, JSON.stringify(ptGoalOverrides)); } catch (e) { /* silencieux */ }
  }
  function ptSaveSpeedOverrides() {
    try { localStorage.setItem(PT_SPEED_OVERRIDES_KEY, JSON.stringify(ptSpeedOverrides)); } catch (e) { /* silencieux */ }
  }
  function ptSaveFirstVisitConfig() {
    try { localStorage.setItem(PT_FIRST_VISIT_CONFIG_KEY, JSON.stringify(ptFirstVisitConfig)); } catch (e) { /* silencieux */ }
  }
  // Objectif et vitesse "effectifs" : le réglage manuel s'il existe, sinon la
  // valeur d'origine de la pétition. Utilisés PARTOUT à la place de p.goal et
  // p.growthPerHour, pour qu'un changement dans le panneau se répercute
  // immédiatement partout (barre de progression, détail, compteurs...).
  function ptGoalFor(p) {
    const g = ptGoalOverrides[p.key];
    return (g != null && g > 0) ? g : p.goal;
  }
  // La vitesse n'est plus un nombre brut identique pour toutes les pétitions : le
  // réglage (par défaut ou depuis le panneau) représente une DURÉE CIBLE en jours
  // ("Très rapide" = ~2,5 jours, quel que soit l'objectif). La vitesse réelle
  // nécessaire est recalculée pour chaque pétition à partir de son propre
  // objectif — une pétition à 5 000 votes et une à 100 000 mettent alors le même
  // temps à se terminer sur le même réglage, seul le rythme diffère. Résultat mis
  // en cache (objectif + durée cible ne changent pas à chaque appel).
  const ptSpeedSolveCache = {};
  function ptSolveSpeedForDays(key, goal, targetDays) {
    const cacheKey = key + ':' + goal + ':' + targetDays;
    if (ptSpeedSolveCache[cacheKey] != null) return ptSpeedSolveCache[cacheKey];
    const refStart = new Date('2026-01-01T12:00:00').getTime(); // point de référence neutre et fixe
    const targetMs = Math.max(1, targetDays) * 24 * 3600000;
    let lo = 0.01, hi = 200000;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const g = ptIntegratedGrowth(key, refStart, refStart + targetMs, mid * 0.5);
      if (g < goal) lo = mid; else hi = mid;
    }
    ptSpeedSolveCache[cacheKey] = hi;
    return hi;
  }
  function ptSpeedFor(p) {
    const targetDays = ptSpeedOverrides[p.key] != null ? ptSpeedOverrides[p.key] : p.growthPerHour;
    return ptSolveSpeedForDays(p.key, ptGoalFor(p), targetDays);
  }

  /* ============================================================
     RUSH / CREUX D'ENTHOUSIASME
     Plutôt qu'une vitesse plate, le temps écoulé est découpé en
     fenêtres de quelques heures ; chaque fenêtre est, une fois pour
     toutes, soit normale, soit un pic de rush (beaucoup plus vite),
     soit un creux (beaucoup plus lent) — déterminé par un simple
     hachage du nom de la pétition et du numéro de fenêtre, donc
     TOUJOURS le même résultat pour la même période, sans avoir à
     mémoriser quoi que ce soit ni tourner en tâche de fond.
     ============================================================ */
  const PT_RUSH_WINDOW_HOURS = 4;
  function ptStringSeed(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (Math.imul(h, 31) + str.charCodeAt(i)) | 0;
    return h >>> 0;
  }
  // Mélangeur type "finaliseur Murmur" : contrairement à un simple hachage de
  // chaîne, il donne un résultat bien dispersé même pour des fenêtres consécutives
  // (0, 1, 2, 3...) — sans ça, certaines pétitions ne tiraient quasiment jamais de
  // rush, le hachage brut étant trop corrélé d'une fenêtre à l'autre.
  function ptHashInt(seed) {
    let x = seed | 0;
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    x = x ^ (x >>> 16);
    return x >>> 0;
  }
  function ptHashFloat(key, windowIndex) {
    const base = ptStringSeed(key);
    const mixed = ptHashInt((base + windowIndex * 0x9E3779B1) >>> 0);
    return (mixed % 10000) / 10000; // toujours entre 0 et 1, toujours pareil pour la même fenêtre
  }
  function ptRushMultiplier(key, windowIndex) {
    const r = ptHashFloat(key, windowIndex);
    if (r < 0.08) return 3.2;   // pic de rush, ~8% des fenêtres
    if (r < 0.22) return 0.3;   // creux, ~14% des fenêtres
    return 1;                   // rythme normal
  }
  // Vitesse effective déjà intégrée sur toute la durée écoulée, rush et creux compris.
  // Rythme jour/nuit : quasi à l'arrêt en pleine nuit, reprend le matin, pleine
  // activité en journée, redescend en soirée à partir d'environ 20h — comme de
  // vraies personnes qui signent surtout quand elles sont éveillées et devant un
  // écran.
  function ptDayNightMultiplier(hour) {
    if (hour >= 9 && hour < 20) return 1.0;                           // pleine journée
    if (hour >= 6 && hour < 9) return 0.1 + (hour - 6) / 3 * 0.9;      // 6h-9h : ça se réveille
    if (hour >= 20 && hour < 24) return 1.0 - (hour - 20) / 4 * 0.9;   // 20h-minuit : ça redescend
    return 0.1; // minuit-6h : nuit profonde, quasi à l'arrêt
  }
  // Engouement de lancement : juste après son point de départ (premier réglage,
  // déverrouillage, etc.), une pétition avance nettement plus vite pendant un
  // moment — comme un vrai début d'engouement — puis retombe en douceur sur son
  // rythme normal. Décroissance progressive (pas de coupure nette), pour ne jamais
  // avoir un effet robotique. S'applique à TOUTE pétition, pas seulement celles
  // programmées à l'avance.
  function ptLaunchBoost(hoursSinceStart) {
    return 1 + 2.5 * Math.exp(-hoursSinceStart / 14);
  }
  function ptIntegratedGrowth(key, startTs, endTs, hourlySpeed) {
    if (endTs <= startTs || hourlySpeed <= 0) return 0;
    let total = 0;
    let cursor = startTs;
    while (cursor < endTs) {
      const nextBoundary = Math.min(endTs, cursor + 3600000); // avance heure par heure
      const durationHours = (nextBoundary - cursor) / 3600000;
      const dayNightMult = ptDayNightMultiplier(new Date(cursor).getHours());
      const rushWindowIdx = Math.floor((cursor - startTs) / 3600000 / PT_RUSH_WINDOW_HOURS);
      const boostMult = ptLaunchBoost((cursor - startTs) / 3600000);
      total += durationHours * hourlySpeed * dayNightMult * ptRushMultiplier(key, rushWindowIdx) * boostMult;
      cursor = nextBoundary;
    }
    return total;
  }

  function ptSaveSigned() {
    try { localStorage.setItem(PT_SIGNED_KEY, JSON.stringify(ptSigned)); } catch (e) { /* silencieux */ }
  }
  function ptSaveAccounts() {
    try { localStorage.setItem(PT_ACCOUNTS_KEY, JSON.stringify(ptExtraAccounts)); } catch (e) { /* silencieux */ }
  }
  function ptSaveSignerName() {
    try { localStorage.setItem(PT_SIGNER_KEY, JSON.stringify(ptSignerName)); } catch (e) { /* silencieux */ }
  }
  function ptSaveUserComments() {
    try { localStorage.setItem(PT_USER_COMMENTS_KEY, JSON.stringify(ptUserComments)); } catch (e) { /* silencieux */ }
  }
  function ptSaveShared() {
    try { localStorage.setItem(PT_SHARED_KEY, JSON.stringify(ptShared)); } catch (e) { /* silencieux */ }
  }
  function ptSaveExploitCooldown() {
    try { localStorage.setItem(PT_EXPLOIT_COOLDOWN_KEY, String(ptExploitCooldownUntil)); } catch (e) { /* silencieux */ }
  }
  function ptSaveExploitIntroDone() {
    try { localStorage.setItem(PT_EXPLOIT_INTRO_DONE_KEY, '1'); } catch (e) { /* silencieux */ }
  }
  function ptSaveHackUsage() {
    try { localStorage.setItem(PT_HACK_USAGE_KEY, JSON.stringify(ptHackUsage)); } catch (e) { /* silencieux */ }
  }
  function ptNormalizeHackUsage() {
    try { const saved = JSON.parse(localStorage.getItem(PT_HACK_USAGE_KEY) || 'null'); if (saved) ptHackUsage = { count: Math.max(0, Math.min(3, Number(saved.count) || 0)), cooldownUntil: Math.max(0, Number(saved.cooldownUntil) || 0) }; } catch (e) {}
    if (ptHackUsage.cooldownUntil && Date.now() >= ptHackUsage.cooldownUntil) {
      ptHackUsage = { count: 0, cooldownUntil: 0 };
      ptSaveHackUsage();
    }
  }
  function ptHackAttemptsRemaining() {
    ptNormalizeHackUsage();
    return ptHackUsage.cooldownUntil > Date.now() ? 0 : Math.max(0, 3 - ptHackUsage.count);
  }
  function ptRegisterHackAttempt() {
    ptNormalizeHackUsage();
    if (ptHackAttemptsRemaining() <= 0) return false;
    if (!ptScheduleHackNews()) { ptToast('Sauvegarde indisponible. Réessaie avant de lancer l’intrusion.'); return false; }
    ptHackUsage.count += 1;
    if (ptHackUsage.count >= 3) ptHackUsage.cooldownUntil = Date.now() + 60 * 60 * 1000;
    ptSaveHackUsage();
    return true;
  }
  function ptSaveUnlockOverrides() {
    try { localStorage.setItem(PT_UNLOCK_OVERRIDES_KEY, JSON.stringify(ptUnlockOverrides)); } catch (e) { /* silencieux */ }
  }
  function ptIsShared(key) { return ptShared.indexOf(key) !== -1; }
  function ptIsSigned(key) { return ptSigned.indexOf(key) !== -1; }
  window.addEventListener('storage', event => {
    if (event.key !== PT_HACK_DATA_KEY) return;
    ptHackData = ptReadHackData();
    ptRenderGrid();
    const p = PETITIONS.find(item => item.key === ptCurrentKey);
    if (p) ptUpdateModalNumbers(p);
  });
  function ptExtraAccountsFor(key) { return Array.isArray(ptExtraAccounts[key]) ? ptExtraAccounts[key] : []; }

  function ptReadHackData() {
    const data = { version: 2, totals: {}, completed: [], firstAttemptAt: 0, publishAt: 0 };
    try {
      const saved = JSON.parse(localStorage.getItem(PT_HACK_DATA_KEY) || 'null');
      if (saved?.version !== 2) return data;
      for (const [key, value] of Object.entries(saved.totals || {})) if (Number.isSafeInteger(value) && value >= 0) data.totals[key] = value;
      data.completed = Array.isArray(saved.completed) ? saved.completed.filter(id => typeof id === 'string').slice(-200) : [];
      if (Number.isFinite(saved.firstAttemptAt) && saved.firstAttemptAt > 0 && Number.isFinite(saved.publishAt) && saved.publishAt > saved.firstAttemptAt) {
        data.firstAttemptAt = saved.firstAttemptAt; data.publishAt = saved.publishAt;
      }
    } catch (e) { /* sauvegarde absente ou illisible */ }
    return data;
  }
  function ptWriteHackData(data) {
    try { localStorage.setItem(PT_HACK_DATA_KEY, JSON.stringify(data)); ptHackData = data; return true; }
    catch (e) { return false; }
  }
  function ptScheduleHackNews(now = Date.now()) {
    const data = ptReadHackData();
    if (data.firstAttemptAt) { ptHackData = data; return true; }
    const today = new Date(now);
    data.firstAttemptAt = now;
    // Jour civil suivant, heure locale entre 08:00 et 22:59, tirée une seule fois.
    data.publishAt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 8 + Math.floor(Math.random() * 15), Math.floor(Math.random() * 60), 0, 0).getTime();
    if (!ptWriteHackData(data)) return false;
    window.dispatchEvent(new CustomEvent('cannelle:petition-hack'));
    return true;
  }
  function ptHackBonusFor(key) { return ptHackData.totals[key] || 0; }
  function ptHackAmount(p, percent) {
    if (!Number.isInteger(percent) || percent < 1 || percent > 10) return 0;
    return Math.min(Math.max(0, ptGoalFor(p) - ptCurrentCount(p)), Math.max(1, Math.round(ptGoalFor(p) * percent / 100)));
  }
  function ptCommitHack(state) {
    ptHackData = ptReadHackData();
    if (state.cancelled || !state.operationId || ptHackData.completed.includes(state.operationId)) return { ok: false, duplicate: true };
    const p = state.petition;
    if (!ptIsSigned(p.key) || ptIsLocked(p)) return { ok: false };
    const before = ptCurrentCount(p);
    const amount = ptHackAmount(p, state.desiredPercent);
    if (!amount) return { ok: true, amount: 0, before };
    const next = { ...ptHackData, totals: { ...ptHackData.totals, [p.key]: ptHackBonusFor(p.key) + amount }, completed: [...ptHackData.completed, state.operationId].slice(-200) };
    if (!ptWriteHackData(next)) return { ok: false };
    return { ok: true, amount, before };
  }

  /* Compteur "vivant" : grimpe tout seul avec le temps réel écoulé depuis PT_LAUNCH_TS,
     même lorsque le site est fermé. Cette progression de fond tourne à mi-vitesse
     (x0,5) ; les signatures en direct rendent l'activité plus rapide lorsque la page
     est réellement ouverte.
     "capBeforeGoal" (optionnel) : plafonne la partie qui grimpe TOUTE SEULE à
     (objectif - capBeforeGoal), pour qu'une pétition reste "presque complète" quel que
     soit le moment où on visite le site — jamais complétée par la seule progression du
     temps. Seules de VRAIES actions (signer, et plus tard les faux comptes) peuvent
     combler ce dernier écart et dépasser l'objectif. Sans ce plafond, une pétition
     "presque complète" aujourd'hui aurait fini par se compléter toute seule au bout de
     quelques heures/jours à cause de sa propre croissance ambiante — ce qui aurait
     justement supprimé l'effet recherché.

     Une pétition planifiée (avec unlockDate) suit un lancement différent : elle part
     réellement de zéro, atteint progressivement 50 % en trois heures grâce à un fort
     engouement initial, puis revient à la progression de fond lente habituelle. */
  function ptEffectiveUnlockTs(p) {
    if (p.key === 'remboursement-livre') return ptEditorialRefundAt() || Infinity;
    const creatorTs = Number(ptUnlockOverrides[p.key] || 0);
    if (creatorTs > 0) return creatorTs;
    return p.unlockDate ? new Date(p.unlockDate).getTime() : PT_LAUNCH_TS;
  }

  function ptCurrentCount(p) {
    // Un réglage manuel (mode créateur) devient le nouveau point de départ : la
    // pétition continue ensuite de progresser normalement, à son propre rythme,
    // depuis ce pourcentage-là — plutôt que de figer une valeur pour toujours.
    const goal = ptGoalFor(p);
    const speed = ptSpeedFor(p);
    const override = ptPctOverrides[p.key];
    const now = Date.now();
    let ambient;
    if (override) {
      ambient = Math.round(goal * override.pct / 100) + Math.floor(ptIntegratedGrowth(p.key, override.setAt, now, speed * 0.5));
    } else {
      const unlockTs = ptEffectiveUnlockTs(p);
      // L'engouement de lancement (voir ptIntegratedGrowth) s'applique déjà ici
      // automatiquement, qu'il s'agisse d'une pétition programmée à l'avance ou
      // d'une pétition normale — plus besoin d'un traitement séparé pour les deux cas.
      const baseline = p.unlockDate ? 0 : p.baseCount;
      ambient = baseline + Math.floor(ptIntegratedGrowth(p.key, unlockTs, now, speed * 0.5));
    }
    // Plus aucun plafond artificiel ici : une pétition peut désormais atteindre son
    // objectif entièrement toute seule, avec le temps qui passe — y compris quand le
    // site n'est pas ouvert — sans qu'une vraie signature soit nécessaire.
    let count = ambient;
    if (ptIsSigned(p.key)) count += 1;
    count += ptExtraAccountsFor(p.key).length;
    count += ptHackBonusFor(p.key);
    // Les tics "en direct" sont déjà plafonnés à la source (voir ptScheduleLiveTick,
    // qui ne laisse jamais grimper le total au-delà de l'objectif exact). Les
    // additionner tel quel ici, SANS un second plafond basé sur le compteur du moment,
    // est important : un second plafond recalculé à partir de "count" absorbait aussi
    // les vraies signatures (manuelle ou piratée) et empêchait la pétition de jamais
    // atteindre son objectif — exactement le bug remonté.
    count += ptLiveTicksFor(p.key);
    // Aucune source (temps, direct, signature normale ou compte piraté) ne peut faire
    // afficher une valeur supérieure à l'objectif exact.
    return Math.min(goal, count);
  }
  function ptIsComplete(p) { return ptCurrentCount(p) >= ptGoalFor(p); }
  // Verrouillage par date (optionnel — voir "unlockDate" sur une pétition). Une pétition
  // sans unlockDate est toujours disponible, comme avant ce correctif.
  function ptIsLocked(p) {
    return Date.now() < ptEffectiveUnlockTs(p);
  }
  // Texte de compte à rebours lisible, ex. "Disponible dans 3 j 14 h" ou, sous 24h,
  // "Disponible dans 4 h 12 min". Recalculé à chaque rendu de la grille (voir le
  // setInterval de rafraîchissement plus bas) pour rester à jour sans recharger la page.
  function ptCountdownText(p) {
    const remainingMs = Math.max(0, ptEffectiveUnlockTs(p) - Date.now());
    const totalMinutes = Math.ceil(remainingMs / 60000);
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;
    if (days > 0) return `Disponible dans ${days} j ${hours} h`;
    if (hours > 0) return `Disponible dans ${hours} h ${minutes} min`;
    return `Disponible dans ${minutes} min`;
  }
  // Pourcentage entier, jamais "100%" tant que ce n'est pas VRAIMENT complet — un simple
  // arrondi aurait pu afficher 100% alors qu'il manque encore 2 ou 3 signatures, ce qui
  // aurait cassé exactement l'effet "presque complète" recherché.
  function ptPct(p) {
    const count = ptCurrentCount(p);
    const goal = ptGoalFor(p);
    if (count >= goal) return 100;
    return Math.min(99, Math.floor(count / goal * 100));
  }
  // Petit message de palier, affiché sous la barre de progression tant que
  // l'objectif n'est pas atteint (qui a déjà sa propre bannière "Objectif
  // atteint") — un seul message à la fois, celui du palier le plus haut franchi.
  function ptMilestoneText(pct) {
    if (pct >= 75) return "Ça commence à sentir la victoire.";
    if (pct >= 50) return "La moitié du chemin, et pas volée.";
    if (pct >= 25) return "Ça commence à circuler.";
    return null;
  }

  /* ============================================================
     5. HTML DE LA PAGE
     ============================================================ */

  const ptSection = document.getElementById('petition');
  if (!ptSection) return;

  const PTX_ICONS = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2s5 4.5 5 10a5 5 0 0 1-10 0c0-1.5.7-2.6 1.5-3.5C9 9.5 9 11 9.5 11.5 10 9 8.5 6 12 2z"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 4h3a2 2 0 0 1-2 5M7 4H4a2 2 0 0 0 2 5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    nugget: '<svg viewBox="0 0 100 100"><path d="M20,55 Q10,30 35,20 Q55,5 75,20 Q95,30 85,55 Q95,75 70,85 Q45,98 25,80 Q5,75 20,55 Z" fill="#E8B84B" stroke="#B8791F" stroke-width="5"/></svg>'
  };

  ptSection.innerHTML = `
    <div class="ptx" id="ptx">
      <header class="ptx-hero">
        <div class="ptx-wrap ptx-hero-in" style="padding-left:28px;padding-right:28px">
          <div>
            <div class="ptx-brand">${PT_ICONS.petition} Pétitions · Cannelle World</div>
            <h1>Le changement commence<br>par <em>une patte.</em></h1>
            <p class="ptx-hero-sub">Des causes essentielles, portées avec tout le sérieux qu'elles méritent. Signe, partage, et regarde les compteurs grimper en direct.</p>
            <label class="ptx-search" id="ptx-search">${PTX_ICONS.search}<input type="search" id="ptx-search-input" placeholder="Rechercher une pétition" autocomplete="off"><button type="button" id="ptx-search-clear">Effacer</button></label>
          </div>
          <div class="ptx-stats">
            <div class="ptx-stat red"><b id="ptx-s-total">0</b><small>signatures récoltées</small></div>
            <div class="ptx-stat"><b id="ptx-s-open">0</b><small id="ptx-s-open-label">pétitions ouvertes</small></div>
            <div class="ptx-stat green"><b id="ptx-s-win">0</b><small id="ptx-s-win-label">victoires</small></div>
            <div class="ptx-live"><i></i><span id="ptx-live">La communauté se mobilise…</span></div>
          </div>
        </div>
      </header>

      <div class="ptx-wrap">
        <section class="ptx-sec" id="ptx-feat-zone"></section>
        <section class="ptx-sec">
          <div class="ptx-sec-h"><h2 id="ptx-list-title">Toutes les pétitions</h2></div>
          <div class="ptx-tools">
            <div class="ptx-tabs" id="ptx-tabs"></div>
            <button class="ptx-gear" type="button" id="pt-settings-btn" aria-label="Réglages des pétitions" title="Réglages">${PT_ICONS.settings}</button>
          </div>
          <div class="ptx-grid" id="pt-groups"></div>
        </section>
      </div>
    </div>

    <div class="pt-overlay" id="pt-settings-overlay">
      <div class="pt-modal pt-settings-modal" id="pt-settings-modal"></div>
    </div>

    <div class="pt-overlay" id="pt-overlay">
      <div class="pt-modal" id="pt-modal"></div>
    </div>

    <div class="pt-overlay" id="pt-sign-overlay">
      <div class="pt-modal pt-sign-form-modal" id="pt-sign-form-modal"></div>
    </div>

    <div class="pt-overlay" id="ptx-thanks">
      <div class="pt-modal" id="ptx-thanks-modal"></div>
    </div>

    <div class="pt-overlay" id="pt-hack-overlay">
      <div class="pt-modal pt-hack-modal" id="pt-hack-modal"></div>
    </div>

    <div class="pt-overlay" id="pt-share-overlay">
      <div class="pt-modal pt-share-modal" id="pt-share-modal"></div>
    </div>

    <div class="pt-toast-zone" id="pt-toast-zone"></div>

    <div class="pt-exploit-popup" id="pt-exploit-popup" style="display:none;">
      <div class="pt-exploit-popup-head">
        <span class="pt-exploit-avatar">
          <img src="${PT_IMG_DIR}exploit-avatar.png" alt="" onerror="this.style.display='none'">
          <span class="pt-exploit-avatar-mark">?</span>
        </span>
        <span class="pt-exploit-from">inconnu_92</span>
        <button class="pt-exploit-popup-close" id="pt-exploit-popup-close" aria-label="Fermer">✕</button>
      </div>
      <div class="pt-exploit-popup-body" id="pt-exploit-popup-body"></div>
    </div>

  `;

  /* ============================================================
     6. GRILLE DES PÉTITIONS
     ============================================================ */

  // Pour ne jouer les confettis qu'une seule fois par session quand une pétition passe
  // "objectif atteint" — jamais persisté, ce n'est qu'un repère d'affichage, pas une
  // donnée de progression.
  const ptCelebrated = new Set();
  let ptGridHasRendered = false;
  // Toutes les sections restent ouvertes par défaut. Une fois qu'on en ferme une à
  // la main, elle le reste (mémorisé, y compris après un rechargement de page) —
  // rien ne se referme jamais tout seul.
  const PT_GROUP_OPEN_KEY = 'cannellePetitionGroupsOpen';
  function ptLoadGroupOpen() {
    try {
      const saved = JSON.parse(localStorage.getItem(PT_GROUP_OPEN_KEY) || '{}');
      return { unsigned: true, signed: true, complete: true, ...saved };
    } catch (e) { return { unsigned: true, signed: true, complete: true }; }
  }
  const ptGroupOpen = ptLoadGroupOpen();
  function ptSaveGroupOpen() {
    try { localStorage.setItem(PT_GROUP_OPEN_KEY, JSON.stringify(ptGroupOpen)); } catch (e) { /* silencieux */ }
  }

  /* ---------- Activité en direct (fil « X vient de signer ») ---------- */
  // Mémoire de session uniquement : alimentée par les signatures en direct et les
  // toasts d'activité. Sert au bandeau « En direct » et aux « Derniers signataires ».
  const ptxActivity = []; // { key, name, at }
  function ptxPushActivity(p, name, self) {
    if (!p || !name) return;
    ptxActivity.unshift({ key: p.key, name, at: Date.now(), self: !!self });
    if (ptxActivity.length > 80) ptxActivity.length = 80;
    const live = document.getElementById('ptx-live');
    if (live) {
      live.innerHTML = `<b>${ptEscape(name)}</b> vient de signer « ${ptEscape(p.title)} »`;
      live.classList.remove('in'); void live.offsetWidth; live.classList.add('in');
    }
    if (ptCurrentKey === p.key && document.getElementById('pt-overlay').classList.contains('active')) ptxRenderSigners(p, true);
    ptxRenderStats();
  }
  function ptxAgo(ts) {
    const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
    if (s < 60) return `il y a ${s} s`;
    const m = Math.round(s / 60);
    if (m < 60) return `il y a ${m} min`;
    const h = Math.round(m / 60);
    if (h < 24) return `il y a ${h} h`;
    return `il y a ${Math.round(h / 24)} j`;
  }

  /* ---------- Chiffres globaux de l'en-tête ---------- */
  function ptxRenderStats() {
    if (ptHackVisual) return;
    const open = PETITIONS.filter(p => !ptIsLocked(p));
    const total = open.reduce((s, p) => s + ptCurrentCount(p), 0);
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('ptx-s-total', total.toLocaleString('fr-FR'));
    const openCount = open.filter(p => !ptIsComplete(p)).length, winCount = open.filter(p => ptIsComplete(p)).length;
    set('ptx-s-open', openCount.toLocaleString('fr-FR'));
    set('ptx-s-win', winCount.toLocaleString('fr-FR'));
    set('ptx-s-open-label', openCount > 1 ? 'pétitions ouvertes' : 'pétition ouverte');
    set('ptx-s-win-label', winCount > 1 ? 'victoires' : 'victoire');
  }

  /* ---------- Filtres ---------- */
  let ptxTab = 'all';
  let ptxQuery = '';
  const PTX_TABS = [
    { id: 'all', label: 'Toutes' },
    { id: 'tosign', label: 'À signer' },
    { id: 'near', label: 'Presque gagnées' },
    { id: 'mine', label: 'Mes signatures' },
    { id: 'win', label: 'Victoires' },
    { id: 'soon', label: 'Bientôt' }
  ];
  function ptxInTab(p, tab) {
    const locked = ptIsLocked(p), complete = !locked && ptIsComplete(p), signed = ptIsSigned(p.key);
    if (tab === 'tosign') return !locked && !complete && !signed;
    if (tab === 'near') return !locked && !complete && ptPct(p) >= 85;
    if (tab === 'mine') return signed;
    if (tab === 'win') return complete;
    if (tab === 'soon') return locked;
    return true;
  }
  function ptxMatchesQuery(p) {
    if (!ptxQuery) return true;
    const q = ptxQuery.toLowerCase();
    return (p.title + ' ' + (p.teaser || '')).toLowerCase().indexOf(q) !== -1;
  }
  // Ordre « plateforme » : à signer (les plus proches du but d'abord), signées,
  // victoires, puis celles qui ouvrent bientôt.
  function ptxRank(p) {
    if (ptIsLocked(p)) return 3;
    if (ptIsComplete(p)) return 2;
    return ptIsSigned(p.key) ? 1 : 0;
  }
  function ptxSorted(list) {
    return list.slice().sort((a, b) => ptxRank(a) - ptxRank(b) || ptPct(b) - ptPct(a));
  }
  function ptxFeatured() {
    const open = PETITIONS.filter(p => !ptIsLocked(p) && !ptIsComplete(p));
    const unsigned = open.filter(p => !ptIsSigned(p.key));
    const pool = unsigned.length ? unsigned : open;
    return pool.sort((a, b) => ptPct(b) - ptPct(a))[0] || null;
  }

  function ptCardHtml(p, i) {
    const delay = `animation-delay:${Math.min(i || 0, 12) * 35}ms`;
    if (ptIsLocked(p)) {
      return `
      <article class="ptx-card pt-locked" data-pt-locked="${p.key}" style="${delay}">
        <div class="ptx-card-img">${ptEditorialMedia(p)}
          <div class="ptx-badges"><span class="ptx-badge soon">${PT_ICONS.lock} Bientôt</span></div></div>
        <div class="ptx-card-body">
          <h3>${ptEscape(p.title)}</h3>
          <p class="ptx-teaser">${ptEscape(p.teaser || '')}</p>
          <div class="ptx-soon">${PTX_ICONS.clock}<span data-pt-countdown="${p.key}">${ptCountdownText(p)}</span></div>
        </div>
      </article>`;
    }
    const count = ptCurrentCount(p);
    const complete = ptIsComplete(p);
    const pct = ptPct(p);
    const signed = ptIsSigned(p.key);
    const badges = [];
    if (complete) badges.push(`<span class="ptx-badge win">${PTX_ICONS.trophy} Victoire</span>`);
    else if (pct >= 85) badges.push(`<span class="ptx-badge hot">${PTX_ICONS.flame} Presque !</span>`);
    if (signed) badges.push(`<span class="ptx-badge signed">${PT_ICONS.check} Signée</span>`);
    return `
    <article class="ptx-card ${complete ? 'win' : ''}" data-pt-open="${p.key}" style="${delay}" tabindex="0" role="button">
      <div class="ptx-card-img">${ptEditorialMedia(p)}${badges.length ? `<div class="ptx-badges">${badges.join('')}</div>` : ''}</div>
      <div class="ptx-card-body">
        <h3>${ptEscape(p.title)}</h3>
        <p class="ptx-teaser">${ptEscape(p.teaser || '')}</p>
        <div class="ptx-card-prog">
          <div class="pt-card-progress-label"><span>${count.toLocaleString('fr-FR')} signatures</span><span>${pct}%</span></div>
          <div class="pt-bar"><div class="pt-bar-fill ${complete ? 'complete' : ''}" style="width:${pct}%;"></div></div>
          <div class="ptx-goal">${complete ? 'Objectif atteint' : 'Objectif : ' + ptGoalFor(p).toLocaleString('fr-FR')}</div>
        </div>
      </div>
    </article>`;
  }

  function ptxRenderFeatured() {
    const zone = document.getElementById('ptx-feat-zone');
    const p = ptxQuery ? null : ptxFeatured();
    if (!p) { zone.innerHTML = ''; zone.style.display = 'none'; return null; }
    zone.style.display = '';
    const count = ptCurrentCount(p), pct = ptPct(p), left = Math.max(0, ptGoalFor(p) - count);
    zone.innerHTML = `
      <div class="ptx-sec-h"><h2>À la une</h2></div>
      <article class="ptx-feat" data-pt-open="${p.key}">
        <div class="ptx-feat-img">${ptEditorialMedia(p)}</div>
        <div class="ptx-feat-body">
          <span class="ptx-tag">${PTX_ICONS.flame} ${pct >= 85 ? 'Plus que ' + left.toLocaleString('fr-FR') + ' signatures' : 'En pleine mobilisation'}</span>
          <h3>${ptEscape(p.title)}</h3>
          <p>${ptEscape(p.teaser || '')}</p>
          <div>
            <div class="pt-card-progress-label"><span>${count.toLocaleString('fr-FR')} signatures</span><span>${pct}%</span></div>
            <div class="pt-bar"><div class="pt-bar-fill" style="width:${pct}%;"></div></div>
            <div class="ptx-goal">Objectif : ${ptGoalFor(p).toLocaleString('fr-FR')}</div>
          </div>
          <button class="ptx-cta" type="button">${ptIsSigned(p.key) ? PT_ICONS.check + ' Voir la pétition' : PT_ICONS.pen + ' Lire et signer'}</button>
        </div>
      </article>`;
    return p;
  }

  function ptRenderGrid() {
    if (ptHackVisual) return;
    const container = document.getElementById('pt-groups');
    const complete = PETITIONS.filter(p => !ptIsLocked(p) && ptIsComplete(p));
    if(complete.some(p=>p.key==='remboursement-livre')) ptCheckEditorialCompletion();
    const newlyFinished = ptGridHasRendered ? complete.filter(p => !ptCelebrated.has(p.key)) : [];

    ptxRenderStats();
    const featured = ptxRenderFeatured();

    // Onglets avec compteurs
    const tabs = document.getElementById('ptx-tabs');
    tabs.innerHTML = PTX_TABS.map(t => {
      const n = PETITIONS.filter(p => ptxInTab(p, t.id) && ptxMatchesQuery(p)).length;
      if (t.id === 'soon' && !n && ptxTab !== 'soon') return '';
      return `<button type="button" class="ptx-tab ${ptxTab === t.id ? 'on' : ''}" data-ptx-tab="${t.id}">${t.label}<em>${n}</em></button>`;
    }).join('');
    document.getElementById('ptx-list-title').textContent = ptxQuery ? `Résultats pour « ${ptxQuery} »` : (ptxTab === 'all' ? 'Toutes les pétitions' : PTX_TABS.find(t => t.id === ptxTab).label);

    let list = ptxSorted(PETITIONS.filter(p => ptxInTab(p, ptxTab) && ptxMatchesQuery(p)));
    if (ptxTab === 'all' && featured) list = list.filter(p => p.key !== featured.key);
    const emptyMsg = {
      all: 'Aucune pétition ne correspond à ta recherche.',
      tosign: 'Tu as signé toutes les pétitions ouvertes. Cannelle est fier de toi.',
      near: 'Aucune pétition n’est sur le point d’aboutir pour le moment.',
      mine: 'Tu n’as encore signé aucune pétition.',
      win: 'Pas encore de victoire… mais ça ne saurait tarder.',
      soon: 'Aucune pétition en préparation.'
    };
    container.innerHTML = list.length ? list.map(ptCardHtml).join('') : `<div class="ptx-empty">${emptyMsg[ptxTab] || emptyMsg.all}</div>`;

    if (typeof wireImageFallback === 'function') {
      document.querySelectorAll('#ptx .ptx-card-img img, #ptx .ptx-feat-img img').forEach(wireImageFallback);
    }

    // Au premier affichage, on mémorise silencieusement les pétitions déjà terminées.
    // Ensuite, toute nouvelle fin déclenche une vraie animation.
    if (!ptGridHasRendered) {
      complete.forEach(p => ptCelebrated.add(p.key));
      ptGridHasRendered = true;
    } else if (newlyFinished.length) {
      newlyFinished.forEach(p => {
        ptCelebrated.add(p.key);
        const card = container.querySelector(`[data-pt-open="${p.key}"]`);
        if (card) card.classList.add('pt-card-completing');
        // Le lendemain, Cannelle en parle sur son réseau (voir reseau.js).
        if (p.key !== 'remboursement-livre' && typeof window.cannelleQueueSocialPost === 'function') {
          window.cannelleQueueSocialPost(p.key === 'remboursement-livre' ? 'Votre pétition sur mon livre a atteint son objectif. Le remboursement des exemplaires achetés est prévu demain matin. Vous pourrez garder le livre. Je maintiens que le début était très bien.' : `On l'a fait. « ${p.title} » vient d'atteindre son objectif, merci à tous ceux qui ont signé.`);
        }
      });
      if (ptSectionVisible() && typeof launchConfetti === 'function') launchConfetti(70);
    }
  }

  // Clics : un seul écouteur pour toute la page (cartes, « À la une », onglets)
  document.getElementById('ptx').addEventListener('click', e => {
    const tab = e.target.closest('[data-ptx-tab]');
    if (tab) { ptxTab = tab.dataset.ptxTab; ptRenderGrid(); return; }
    const open = e.target.closest('[data-pt-open]');
    if (open) ptOpenDetail(open.dataset.ptOpen);
  });
  document.getElementById('ptx').addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const open = e.target.closest && e.target.closest('.ptx-card[data-pt-open]');
    if (open) { e.preventDefault(); ptOpenDetail(open.dataset.ptOpen); }
  });
  (function ptxWireSearch() {
    const input = document.getElementById('ptx-search-input');
    const box = document.getElementById('ptx-search');
    let t = null;
    input.addEventListener('input', () => {
      box.classList.toggle('has', !!input.value);
      clearTimeout(t);
      t = setTimeout(() => { ptxQuery = input.value.trim(); ptRenderGrid(); }, 200);
    });
    document.getElementById('ptx-search-clear').addEventListener('click', e => {
      e.preventDefault();
      input.value = ''; box.classList.remove('has'); ptxQuery = ''; ptRenderGrid(); input.focus();
    });
  })();

  // Une pétition verrouillée peut se déverrouiller pendant que la personne est sur la
  // page (le compte à rebours arrive à zéro) — on vérifie périodiquement, mais on ne
  // reconstruit vraiment la grille que si un déverrouillage a effectivement eu lieu ;
  // sinon on se contente de rafraîchir le texte du compte à rebours affiché, pour ne
  // jamais provoquer de sursaut visuel sur les cartes qui n'ont pas changé.
  let ptLastLockedKeys = PETITIONS.filter(p => ptIsLocked(p)).map(p => p.key).join(',');
  setInterval(() => {
    if (!ptSectionVisible()) return;
    const stillLocked = PETITIONS.filter(p => ptIsLocked(p));
    const lockedNow = stillLocked.map(p => p.key).join(',');
    if (lockedNow !== ptLastLockedKeys) {
      ptLastLockedKeys = lockedNow;
      ptRenderGrid();
    } else {
      stillLocked.forEach(p => {
        const el = document.querySelector(`[data-pt-countdown="${p.key}"]`);
        if (el) el.textContent = ptCountdownText(p);
      });
    }
  }, 30000);

  /* ============================================================
     7. DÉTAIL D'UNE PÉTITION
     ============================================================ */

  let ptCurrentKey = null;

  function ptOpenDetail(key) {
    ptFinishHackReveal(false);
    const p = PETITIONS.find(x => x.key === key);
    if (!p || ptIsLocked(p)) return;
    ptCurrentKey = key;
    ptRenderModal(p);
    const overlay = document.getElementById('pt-overlay');
    overlay.classList.add('active');
    overlay.scrollTop = 0;
    // Si on arrive directement sur une pétition déjà signée et incomplète (pas
    // seulement juste après l'avoir signée), le message de l'inconnu a sa chance
    // de se manifester aussi, après un court instant.
    setTimeout(ptMaybeShowExploitPopup, 2000);
  }

  // Verrouille le défilement de la page derrière le détail (affiché plein écran)
  new MutationObserver(() => {
    document.documentElement.classList.toggle('ptx-lock', document.getElementById('pt-overlay').classList.contains('active'));
  }).observe(document.getElementById('pt-overlay'), { attributes: true, attributeFilter: ['class'] });

  function ptCloseDetail() {
    ptFinishHackReveal(false);
    ptHideExploitPopup();
    ptClearExploitNagTimer();
    document.getElementById('pt-overlay').classList.remove('active');
  }

  // Initiales + couleur d'avatar dérivées du nom, uniquement pour l'affichage (pas de
  // vraie donnée derrière) — un peu de variété visuelle dans le fil de commentaires.
  const PT_AVATAR_COLORS = ['#C97B3D', '#5A8B4A', '#4A7C9B', '#9B5A8B', '#B8791F', '#6B5142'];
  function ptInitials(name) {
    return String(name).trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }
  function ptAvatarColor(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    return PT_AVATAR_COLORS[hash % PT_AVATAR_COLORS.length];
  }
  function ptCommentCardHtml(c, isMine) {
    return `<div class="pt-comment ${isMine ? 'pt-comment-mine' : ''}">
      <div class="pt-comment-avatar" style="background:${ptAvatarColor(c.name)}">${ptEscape(ptInitials(c.name))}</div>
      <div class="pt-comment-content">
        <span class="pt-comment-name">${ptEscape(c.name)}${isMine ? ' <span class="pt-comment-you">(toi)</span>' : ''}</span>
        <p>${ptEscape(c.text)}</p>
      </div>
    </div>`;
  }

  /* ---------- Derniers signataires (détail) ---------- */
  // Liste crédible et stable : quelques signataires « récents » dérivés de la clé de
  // la pétition et de l'heure (sans rien stocker), complétés par l'activité en
  // direct de la session, les comptes générés et ta propre signature.
  function ptxSeededSigners(p) {
    const hourBucket = Math.floor(Date.now() / 3600000);
    const out = [];
    let seed = ptStringSeed ? ptStringSeed(p.key + ':' + hourBucket) : 7;
    const rate = Math.max(0.2, ptPopularityFor(p)); // plus populaire = signatures plus rapprochées
    let minutes = 1 + (seed % 4);
    for (let i = 0; i < 6; i++) {
      seed = (seed * 1103515245 + 12345) >>> 0;
      const name = PT_FAKE_NAMES[seed % PT_FAKE_NAMES.length];
      const initial = String.fromCharCode(65 + ((seed >>> 8) % 26));
      out.push({ name: `${name} ${initial}.`, at: Date.now() - minutes * 60000 });
      minutes += Math.round((2 + ((seed >>> 4) % 9)) / rate);
    }
    return out;
  }
  function ptxSignersFor(p) {
    const list = [];
    ptxActivity.filter(a => a.key === p.key && !a.self).slice(0, 6).forEach(a => list.push({ name: a.name, at: a.at, fresh: true }));
    ptxSeededSigners(p).forEach(s => list.push(s));
    list.sort((a, b) => b.at - a.at);
    const extra = ptExtraAccountsFor(p.key).slice(-3).reverse().map(n => ({ name: n, at: null, hacked: true }));
    const me = ptIsSigned(p.key) && ptSignerName ? [{ name: `${ptSignerName.prenom} ${ptSignerName.nom.charAt(0)}.`, me: true }] : [];
    return me.concat(extra, list).slice(0, 7);
  }
  function ptxRenderSigners(p, animateFirst) {
    const ul = document.getElementById('ptx-signers');
    if (!ul) return;
    ul.innerHTML = ptxSignersFor(p).map((s, i) => `
      <li class="${s.me ? 'me' : ''} ${animateFirst && i === 0 && s.fresh ? 'new' : ''}">
        <span class="a" style="background:${ptAvatarColor(s.name)}">${ptEscape(ptInitials(s.name))}</span>
        <span class="t"><b>${ptEscape(s.name)}</b>${s.me ? ' (toi)' : ''} a signé</span>
        <small>${s.me ? 'merci !' : s.at ? ptxAgo(s.at) : 'récemment'}</small>
      </li>`).join('');
  }

  /* ---------- Actualités de la pétition ---------- */
  function ptxUpdates(p, count, goal, pct, complete) {
    const items = [];
    const launch = ptEffectiveUnlockTs ? ptEffectiveUnlockTs(p) : 0;
    const launchDate = new Date(launch && launch > 0 ? launch : PT_LAUNCH_TS);
    if(p.key==='remboursement-livre' && window.CannelleEditorial) items.push({cls:'',t:'Remboursement des acheteurs',s:window.CannelleEditorial.refundText()});
    if (complete) items.push({ cls: 'green', t: 'Victoire ! Objectif atteint', s: `${goal.toLocaleString('fr-FR')} personnes ont fait entendre leur voix.` });
    if (ptIsSigned(p.key)) items.push({ cls: 'red', t: 'Tu as signé cette pétition', s: 'Ta signature fait partie du compteur.' });
    [90, 75, 50, 25].forEach(m => {
      if (pct >= m && !(complete && m === 100)) items.push({ cls: '', t: `${m} % de l'objectif dépassé`, s: `Cap des ${Math.round(goal * m / 100).toLocaleString('fr-FR')} signatures franchi.` });
    });
    items.push({ cls: '', t: p.key === 'remboursement-livre' ? 'Pétition lancée par les lecteurs' : 'Pétition lancée par Cannelle', s: launchDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) });
    return `<ul class="ptx-timeline">${items.map(it => `<li class="${it.cls}"><b>${ptEscape(it.t)}</b><small>${ptEscape(it.s)}</small></li>`).join('')}</ul>`;
  }

  function ptRenderModal(p) {
    if (ptHackVisual?.key === p.key) return false;
    const count = ptCurrentCount(p);
    const goal = ptGoalFor(p);
    const complete = ptIsComplete(p);
    const pct = ptPct(p);
    const signed = ptIsSigned(p.key);
    const shared = ptIsShared(p.key);
    const hackedSignatures = ptExtraAccountsFor(p.key).length + ptHackBonusFor(p.key);
    const milestone = !complete ? ptMilestoneText(pct) : null;
    const myComment = ptUserComments[p.key] || null;
    const nComments = (p.comments || []).length + (myComment ? 1 : 0);
    const left = Math.max(0, goal - count);
    const avatar = document.querySelector('[data-rs-profile-avatar]');
    const avatarSrc = avatar && avatar.getAttribute('src');

    document.getElementById('pt-modal').innerHTML = `
      <div class="ptx-d">
        <div class="ptx-d-top"><div class="ptx-d-top-in">
          <button class="ptx-back" id="pt-modal-close" type="button">${PTX_ICONS.back} Toutes les pétitions</button>
          <span class="ptx-d-brand">${PT_ICONS.petition}<span>Pétitions · Cannelle World</span></span>
        </div></div>
        <div class="ptx-d-wrap">
          <header class="ptx-d-head">
            ${complete ? `<div class="ptx-win pt-complete-banner">${PTX_ICONS.trophy}<div><b>Victoire !</b><span>Objectif atteint, merci à toutes les signatures.</span></div></div>` : ''}
            <span class="ptx-tag" ${complete ? 'style="background:rgba(47,138,76,.12);color:#2F8A4C"' : ''}>${complete ? PTX_ICONS.trophy + ' Pétition gagnée' : pct >= 85 ? PTX_ICONS.flame + ' Presque gagnée' : PT_ICONS.petition + ' Pétition'}</span>
            <h1>${ptEscape(p.title)}</h1>
            <div class="ptx-d-meta">
              <span class="ptx-av">${p.key === 'remboursement-livre' ? 'L' : avatarSrc ? `<img src="${avatarSrc}" alt="" onerror="this.remove()">` : 'C'}</span>
              <span>Lancée par <b>${p.key === 'remboursement-livre' ? 'Le collectif des lecteurs' : 'Cannelle'}</b></span><span>·</span><span>${nComments} commentaire${nComments > 1 ? 's' : ''}</span>
            </div>
          </header>
          <div class="ptx-d-grid">
            <div class="ptx-d-main">
              <div class="ptx-d-img pt-modal-img">${ptEditorialMedia(p)}</div>
              <div class="ptx-d-nav">
                <button type="button" class="on" data-ptx-goto="ptx-b-story">L'histoire</button>
                <button type="button" data-ptx-goto="ptx-b-updates">Actualités</button>
                <button type="button" data-ptx-goto="ptx-b-comments">Commentaires (${nComments})</button>
              </div>
              <section class="ptx-block" id="ptx-b-story">
                ${p.articleKey ? `<button type="button" data-petition-source="${p.articleKey}" style="padding:12px;border:1px solid #d8c8b0;border-radius:8px;background:#faf6ee;cursor:pointer">Lire l’aveu de Cannelle dans le journal →</button>` : ''}
                <h2>Pourquoi cette pétition est importante</h2>
                <div class="ptx-story pt-modal-story">${p.story.map(par => `<p>${ptEscape(par)}</p>`).join('')}</div>
              </section>
              <section class="ptx-block" id="ptx-b-updates">
                <h2>Actualités</h2>
                ${ptxUpdates(p, count, goal, pct, complete)}
              </section>
              <section class="ptx-block pt-comments" id="ptx-b-comments">
                <div class="pt-comments-header">
                  <div class="pt-comments-title">Pourquoi les gens signent</div>
                  ${signed && !myComment ? `<button class="pt-comment-add-btn" id="pt-comment-add-btn">${PT_ICONS.pen} Ajouter un avis</button>` : ''}
                </div>
                <div id="pt-comment-form-zone"></div>
                <div class="pt-comment-list">
                  ${myComment ? ptCommentCardHtml(myComment, true) : ''}
                  ${(p.comments || []).map(c => ptCommentCardHtml(c, false)).join('')}
                </div>
                <div class="pt-legal-notice">
                  <div class="pt-legal-notice-seal">${PT_ICONS.seal}</div>
                  <div>
                    <div class="pt-legal-notice-head">Plateforme de pétitions agréée</div>
                    <p>Les pétitions publiées sur Cannelle World sont encadrées par la réglementation en vigueur. La collecte des signatures électroniques est déclarée et reconnue par les autorités compétentes de l'État.</p>
                  </div>
                </div>
              </section>
            </div>
            <div class="ptx-side">
              <div class="ptx-sign">
                <div class="pt-modal-progress">
                  <div class="pt-modal-progress-label"><span>${count.toLocaleString('fr-FR')} signatures</span><span>sur un objectif de ${goal.toLocaleString('fr-FR')}</span></div>
                  <div class="pt-modal-bar"><div class="pt-modal-bar-fill ${complete ? 'complete' : ''}" style="width:${pct}%;"></div></div>
                </div>
                <div class="ptx-left"><span>${pct} % de l'objectif</span>${complete ? '<b style="color:var(--green)">Terminée</b>' : `<span>Plus que <b>${left.toLocaleString('fr-FR')}</b></span>`}</div>
                ${milestone ? `<div class="pt-milestone">${ptEscape(milestone)}</div>` : ''}
                <button class="pt-sign-btn ${(signed || complete) ? 'pt-signed' : ''}" id="pt-sign-btn" ${complete || signed ? 'disabled' : ''}>
                  ${signed ? `${PT_ICONS.check} Tu as signé, merci !` : (complete ? `${PT_ICONS.check} Objectif atteint` : `${PT_ICONS.pen} Signer cette pétition`)}
                </button>
                <button class="ptx-share ${shared ? 'pt-shared' : ''}" id="pt-share-btn" type="button" ${shared ? 'disabled' : ''}>
                  ${shared ? `${PT_ICONS.check} Partagée` : `${PT_ICONS.share} Partager`}
                </button>
                ${hackedSignatures ? `<div class="pt-accounts-list">${hackedSignatures.toLocaleString('fr-FR')} signatures ajoutées par l’inconnu.</div>` : ''}
                ${complete ? '' : `<div class="ptx-signers">
                  <h4><i></i> Derniers signataires</h4>
                  <ul id="ptx-signers"></ul>
                </div>`}
              </div>
            </div>
          </div>
        </div>
        ${!signed && !complete ? `<div class="ptx-mbar" id="ptx-mbar"><span><b>${count.toLocaleString('fr-FR')}</b>signatures · ${pct} %</span><button class="ptx-cta" type="button" id="ptx-mbar-sign">${PT_ICONS.pen} Signer</button></div>` : ''}
      </div>
    `;

    ptxRenderSigners(p, false);
    if (typeof wireImageFallback === 'function') {
      const im = document.querySelector('#pt-modal .ptx-d-img img');
      if (im) wireImageFallback(im);
    }

    document.getElementById('pt-modal-close').addEventListener('click', ptCloseDetail);

    const signBtn = document.getElementById('pt-sign-btn');
    if (!signed && !complete) {
      signBtn.addEventListener('click', () => ptOpenSignForm(p));
      const mb = document.getElementById('ptx-mbar-sign');
      if (mb) mb.addEventListener('click', () => ptOpenSignForm(p));
    }

    if (!shared) {
      document.getElementById('pt-share-btn').addEventListener('click', () => {
        if (!signed) { ptToast('Il faut d’abord signer la pétition pour pouvoir la partager.'); return; }
        ptOpenShare(p);
      });
    }

    const addCommentBtn = document.getElementById('pt-comment-add-btn');
    if (addCommentBtn) {
      addCommentBtn.addEventListener('click', () => {
        if (!signed) { ptToast('Il faut d’abord signer la pétition pour pouvoir ajouter un commentaire.'); return; }
        ptOpenCommentForm(p);
      });
    }

    // Onglets internes : défilement doux vers la section
    const overlay = document.getElementById('pt-overlay');
    document.querySelectorAll('#pt-modal [data-ptx-goto]').forEach(b => b.addEventListener('click', () => {
      const target = document.getElementById(b.dataset.ptxGoto);
      if (!target) return;
      const top = target.getBoundingClientRect().top - overlay.getBoundingClientRect().top + overlay.scrollTop - 112;
      overlay.scrollTo({ top, behavior: 'smooth' });
    }));
    ptxWatchDetailScroll();

    if (complete && !ptCelebrated.has(p.key)) {
      ptCelebrated.add(p.key);
      if (typeof launchConfetti === 'function') launchConfetti(40);
    }
  }

  // Onglet actif selon la section visible + barre « Signer » sur mobile
  let ptxScrollWired = false;
  function ptxWatchDetailScroll() {
    if (ptxScrollWired) return;
    ptxScrollWired = true;
    const overlay = document.getElementById('pt-overlay');
    overlay.addEventListener('scroll', () => {
      const mbar = document.getElementById('ptx-mbar');
      const signBtn = document.getElementById('pt-sign-btn');
      if (mbar && signBtn) mbar.classList.toggle('on', signBtn.getBoundingClientRect().bottom < 0);
      const ids = ['ptx-b-story', 'ptx-b-updates', 'ptx-b-comments'];
      let current = ids[0];
      ids.forEach(id => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < 180) current = id; });
      document.querySelectorAll('#pt-modal [data-ptx-goto]').forEach(b => b.classList.toggle('on', b.dataset.ptxGoto === current));
    }, { passive: true });
  }

  /* ---------- Écran « Merci » après une signature ---------- */
  function ptxShowThanks(p) {
    const next = PETITIONS.filter(x => x.key !== p.key && !ptIsLocked(x) && !ptIsComplete(x) && !ptIsSigned(x.key))
      .sort((a, b) => ptPct(b) - ptPct(a))[0];
    const name = ptSignerName ? ptSignerName.prenom : '';
    document.getElementById('ptx-thanks-modal').innerHTML = `
      <button class="pt-modal-close" id="ptx-thanks-close" aria-label="Fermer">✕</button>
      <div class="ptx-ty-ic">${PT_ICONS.check}</div>
      <h3>Merci${name ? ', ' + ptEscape(name) : ''} !</h3>
      <p>Ta signature a bien été ajoutée à « ${ptEscape(p.title)} ». Chaque voix compte, et la tienne vient de faire bouger le compteur.</p>
      <div class="ptx-ty-rew">${PTX_ICONS.nugget} +30 Nuggets</div>
      ${next ? `<div class="ptx-ty-next" id="ptx-ty-next" role="button" tabindex="0"><img src="${PT_IMG_DIR}${next.img}" alt="" onerror="this.style.visibility='hidden'"><div><small>Signe aussi</small><b>${ptEscape(next.title)}</b></div></div>` : ''}
      <div class="ptx-ty-btns">
        <button class="ptx-cta ghost" type="button" id="ptx-ty-share">${PT_ICONS.share} Partager</button>
        <button class="ptx-cta" type="button" id="ptx-ty-ok">Continuer</button>
      </div>`;
    const ov = document.getElementById('ptx-thanks');
    const close = () => ov.classList.remove('active');
    document.getElementById('ptx-thanks-close').addEventListener('click', close);
    document.getElementById('ptx-ty-ok').addEventListener('click', close);
    document.getElementById('ptx-ty-share').addEventListener('click', () => { close(); if (!ptIsShared(p.key)) ptOpenShare(p); else ptToast('Déjà partagée, merci !'); });
    const nx = document.getElementById('ptx-ty-next');
    if (nx) nx.addEventListener('click', () => { close(); ptOpenDetail(next.key); });
    ov.addEventListener('click', e => { if (e.target === ov) close(); }, { once: true });
    ov.classList.add('active');
  }
  window.addEventListener('cannelle:navigate', e => {
    if (e.detail?.id === 'petition') return;
    if (document.getElementById('pt-hack-overlay').classList.contains('active')) ptCloseHack();
    ptCloseDetail();
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    const ov = document.getElementById('ptx-thanks');
    if (ov && ov.classList.contains('active')) { ov.classList.remove('active'); e.stopImmediatePropagation(); }
  }, true);

  /* ============================================================
     FORMULAIRE OBLIGATOIRE (prénom + nom) AVANT DE SIGNER
     Comme sur un vrai site de pétitions, on ne signe jamais d'un
     simple clic, il faut s'identifier. Le prénom/nom est mémorisé
     pour ne pas avoir à le retaper à chaque nouvelle pétition.
     ============================================================ */

  function ptOpenSignForm(p) {
    document.getElementById('pt-sign-form-modal').innerHTML = `
      <button class="pt-modal-close" id="pt-sign-form-close" aria-label="Fermer">✕</button>
      <div class="pt-sign-form-title">Signer « ${ptEscape(p.title)} »</div>
      <div class="pt-sign-form-sub">Une pétition s'engage avec son nom. Renseigne les informations obligatoires pour valider ta signature.</div>
      <div class="pt-field"><label>Prénom</label><input id="pt-f-prenom" value=""><div class="pt-field-error" id="pt-err-prenom"></div></div>
      <div class="pt-field"><label>Nom de famille</label><input id="pt-f-nom" value=""><div class="pt-field-error" id="pt-err-nom"></div></div>
      <div class="pt-field">
        <label>Ta signature, à la main</label>
        <div class="pt-sig-pad-wrap">
          <canvas id="pt-sig-pad" class="pt-sig-pad" width="380" height="140"></canvas>
          <span class="pt-sig-pad-hint" id="pt-sig-pad-hint">Signe ici avec la souris (ou le doigt)</span>
        </div>
        <button type="button" class="pt-sig-clear-btn" id="pt-sig-clear-btn">Effacer et recommencer</button>
        <div class="pt-field-error" id="pt-err-sig"></div>
      </div>
      <button class="pt-sign-btn" id="pt-sign-form-submit">${PT_ICONS.pen} Valider ma signature</button>
    `;
    document.getElementById('pt-sign-form-close').addEventListener('click', ptCloseSignForm);

    const sigPad = ptSetupSignaturePad(document.getElementById('pt-sig-pad'), document.getElementById('pt-sig-pad-hint'));
    document.getElementById('pt-sig-clear-btn').addEventListener('click', () => sigPad.clear());

    document.getElementById('pt-sign-form-submit').addEventListener('click', () => {
      const prenomInput = document.getElementById('pt-f-prenom');
      const nomInput = document.getElementById('pt-f-nom');
      const prenom = prenomInput.value.trim();
      const nom = nomInput.value.trim();
      const prenomField = prenomInput.closest('.pt-field');
      const nomField = nomInput.closest('.pt-field');
      const NAME_RE = /^[a-zA-ZÀ-ÿ' -]+$/;
      // Une vraie vérification "est-ce un prénom qui existe vraiment" nécessiterait une
      // base de données de prénoms — impossible à garantir à 100% ici. Ces règles
      // couvrent en revanche le charabia tapé au hasard : trop court, une lettre répétée
      // 3 fois d'affilée, 4 consonnes d'affilée ou plus, ou aucune voyelle du tout.
      function ptIsPlausibleName(value) {
        const clean = value.replace(/['\s-]/g, '');
        if (clean.length < 2) return false; // une seule lettre : refusé
        if (/^(.)\1*$/i.test(clean)) return false; // la même lettre répétée partout : refusé
        const VOWELS = 'aeiouyàâäéèêëïîôöùûü';
        const norm = clean.toLowerCase();
        if (!new RegExp(`[${VOWELS}]`).test(norm)) return false; // aucune voyelle : refusé
        if (/(.)\1\1/.test(norm)) return false; // 3 fois la même lettre d'affilée (ex. "aaa") : refusé
        if (new RegExp(`[^${VOWELS}]{4,}`).test(norm)) return false; // 4 consonnes d'affilée ou plus : refusé
        return true;
      }
      let hasError = false;

      if (!prenom || !NAME_RE.test(prenom) || !ptIsPlausibleName(prenom)) {
        prenomField.classList.add('error');
        document.getElementById('pt-err-prenom').textContent = 'Indique un vrai prénom (lettres uniquement).';
        hasError = true;
      } else { prenomField.classList.remove('error'); document.getElementById('pt-err-prenom').textContent = ''; }

      if (!nom || !NAME_RE.test(nom) || !ptIsPlausibleName(nom)) {
        nomField.classList.add('error');
        document.getElementById('pt-err-nom').textContent = 'Indique un vrai nom de famille (lettres uniquement).';
        hasError = true;
      } else { nomField.classList.remove('error'); document.getElementById('pt-err-nom').textContent = ''; }

      const sigErrorEl = document.getElementById('pt-err-sig');
      if (sigPad.isEmpty()) {
        sigErrorEl.textContent = 'Signe dans le cadre ci-dessus avant de valider.';
        hasError = true;
      } else {
        sigErrorEl.textContent = '';
      }

      if (hasError) return;

      ptSignerName = { prenom, nom };
      ptSaveSignerName();
      ptCloseSignForm();
      ptSignPetition(p);
    });
    document.getElementById('pt-sign-overlay').classList.add('active');
  }
  function ptCloseSignForm() {
    document.getElementById('pt-sign-overlay').classList.remove('active');
  }

  /* ============================================================
     SIGNATURE À LA MAIN — pavé de dessin façon Paint (souris et
     doigt), réutilisable partout où on a besoin d'une signature.
     ============================================================ */
  function ptSetupSignaturePad(canvas, hintEl) {
    const ctx = canvas.getContext('2d');
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#3A2A1E';
    let drawing = false;
    let hasDrawn = false;
    let lastX = 0, lastY = 0;

    function pos(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const point = e.touches ? e.touches[0] : e;
      return { x: (point.clientX - rect.left) * scaleX, y: (point.clientY - rect.top) * scaleY };
    }
    function start(e) {
      e.preventDefault();
      drawing = true;
      hasDrawn = true;
      if (hintEl) hintEl.style.display = 'none';
      const p = pos(e);
      lastX = p.x; lastY = p.y;
    }
    function move(e) {
      if (!drawing) return;
      e.preventDefault();
      const p = pos(e);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      lastX = p.x; lastY = p.y;
    }
    function end() { drawing = false; }

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', end);

    return {
      isEmpty: () => !hasDrawn,
      clear: () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        hasDrawn = false;
        if (hintEl) hintEl.style.display = '';
      }
    };
  }

  /* ============================================================
     AJOUT D'UN AVIS (uniquement possible une fois la pétition signée)
     ============================================================ */

  function ptOpenCommentForm(p) {
    const zone = document.getElementById('pt-comment-form-zone');
    const addBtn = document.getElementById('pt-comment-add-btn');
    if (addBtn) addBtn.style.display = 'none';
    zone.innerHTML = `
      <div class="pt-comment-composer" id="pt-comment-composer">
        <label class="pt-comment-composer-label" for="pt-f-comment">Ton commentaire</label>
        <div class="pt-comment-textarea-wrap">
          <textarea id="pt-f-comment" placeholder="Pourquoi cette pétition compte pour toi ?" maxlength="280"></textarea>
          <span class="pt-comment-counter" id="pt-comment-counter">0 / 280</span>
        </div>
        <div class="pt-field-error" id="pt-err-comment"></div>
        <div class="pt-comment-form-actions">
          <button class="pt-comment-cancel" id="pt-comment-cancel">Annuler</button>
          <button class="pt-comment-submit" id="pt-comment-submit">Publier</button>
        </div>
      </div>
    `;
    const commentInput = document.getElementById('pt-f-comment');
    const commentCounter = document.getElementById('pt-comment-counter');
    commentInput.addEventListener('input', () => { commentCounter.textContent = `${commentInput.value.length} / 280`; });
    commentInput.focus();
    document.getElementById('pt-comment-cancel').addEventListener('click', () => ptRenderModal(p));
    document.getElementById('pt-comment-submit').addEventListener('click', () => {
      const textarea = document.getElementById('pt-f-comment');
      const text = textarea.value.trim();
      if (!text) {
        document.getElementById('pt-comment-composer').classList.add('error');
        document.getElementById('pt-err-comment').textContent = 'Écris quelque chose avant de publier.';
        return;
      }
      const name = ptSignerName ? `${ptSignerName.prenom} ${ptSignerName.nom}` : 'Anonyme';
      ptUserComments[p.key] = { name, text };
      ptSaveUserComments();
      ptRenderModal(p);
    });
  }

  /* ============================================================
     PARTAGE — un seul geste réaliste : ça prévient les autres
     visiteurs du site, dans leur fil d'actualité (pont vers un
     éventuel social.js ; sans dépendance directe si absent).
     ============================================================ */

  function ptOpenShare(p) {
    document.getElementById('pt-share-modal').innerHTML = `
      <button class="pt-modal-close" id="pt-share-close" aria-label="Fermer">✕</button>
      <div class="pt-share-head">
        <div class="pt-share-icon">${PT_ICONS.share}</div>
        <div class="pt-share-title">Partager « ${ptEscape(p.title)} »</div>
      </div>
      <div class="pt-share-body">
        <p class="pt-share-desc">En partageant, un message signalant que tu as signé cette pétition apparaîtra automatiquement dans le fil d'actualité des autres visiteurs du site.</p>
        <button class="pt-share-option" id="pt-share-confirm">${PT_ICONS.share} Partager aux autres utilisateurs</button>
      </div>
    `;
    document.getElementById('pt-share-close').addEventListener('click', ptCloseShare);
    document.getElementById('pt-share-confirm').addEventListener('click', () => {
      if (typeof window.cannelleShareToFeed === 'function') {
        window.cannelleShareToFeed({ type: 'petition', title: p.title, name: ptSignerName ? `${ptSignerName.prenom} ${ptSignerName.nom}` : null });
      }
      if (!ptIsShared(p.key)) { ptShared.push(p.key); ptSaveShared(); }
      ptCloseShare();
      ptToast('Partagé ! Ton nom apparaît maintenant dans le fil d\u2019actualité des autres visiteurs.');
      ptRenderModal(p);
    });
    document.getElementById('pt-share-overlay').classList.add('active');
  }
  function ptCloseShare() {
    document.getElementById('pt-share-overlay').classList.remove('active');
  }

  function ptSignPetition(p) {
    if (ptIsSigned(p.key)) return;
    if (ptIsComplete(p)) { ptToast('Cette pétition a déjà atteint son objectif.'); return; }
    ptSigned.push(p.key);
    ptSaveSigned();
    if (typeof launchConfetti === 'function') launchConfetti(30);
    if (typeof window.cannelleEarnNuggets === 'function') window.cannelleEarnNuggets(30, 'Pétition signée');
    ptRenderModal(p);
    ptRenderGrid();
    // Effet marqué sur la jauge pour bien marquer visuellement l'ajout.
    const progressEl = document.querySelector('#pt-modal .pt-modal-progress');
    if (progressEl) { progressEl.classList.remove('pt-bar-bounce'); void progressEl.offsetWidth; progressEl.classList.add('pt-bar-bounce'); }
    // Une seconde après la signature (on est encore sur cette pétition), le message
    // de l'inconnu a sa chance d'apparaître.
    if (!ptIsComplete(p)) setTimeout(ptMaybeShowExploitPopup, 1000);

    /* La toute première pétition signée débloque la photo d'album
       promise par son indice ("Une pétition signée pourrait
       débloquer ceci"), peu importe laquelle. */
    if (window.cannelleUnlockPhoto) window.cannelleUnlockPhoto('secret-5');
    ptxPushActivity(p, `${ptSignerName.prenom} ${ptSignerName.nom.charAt(0)}.`, true);
    setTimeout(() => ptxShowThanks(p), 450);
  }

  /* ============================================================
     8. MINI-JEU DE PIRATAGE (signatures en pourcentage)
     Une balle à faire passer à travers la brèche d'une série de
     barrières qui défilent, ambiance "piratage", rapide.
     On choisit de 1 à 10 % de l’objectif total à ajouter :
     plus on en demande, plus la partie est difficile (plus de
     brèches, plus rapprochées, plus étroites, seuil de réussite plus
     exigeant). Répétable autant de fois que voulu (tant que la
     pétition n'est pas déjà complète).
     ============================================================ */

  const PT_HACK_W = 260, PT_HACK_H = 300;
  const PT_HACK_BALL_Y = 251; // position fixe de la balle, près du bas
  const PT_HACK_MAX_PERCENT = 10;
  const PT_MATRIX_CHARS = 'アイウエオカキクケコサシスセソ0123456789$#%&+=';

  let ptHackState = null; // { petition, desiredPercent, rounds, gapW, spawnMs, passNeeded, ballX, bars, hits, misses, spawned, running, rafId, startTime, lastSpawn, cleanupInput }
  let ptHackPausedKey = null; // clé de la pétition dont les signatures en direct sont en pause pendant le piratage
  let ptHackTimers = []; // minuteries du terminal, nettoyées à la fermeture
  let ptTransferRAF = null;
  let ptHackVisual = null; // Affichage gelé pendant le transfert ; le gain est déjà sauvegardé.
  let ptRevealRAF = null;

  // Difficulté calculée à partir du pourcentage demandé (1 à 10 %) — nettement plus
  // exigeante qu'avant : plus de brèches, plus rapprochées, plus étroites, et un seuil
  // de réussite plus élevé.
  function ptHackDifficulty(desiredPercent) {
    const rounds = 7 + desiredPercent * 2; // 9 à 27 brèches
    return {
      rounds,
      gapW: Math.max(22, 62 - desiredPercent * 4),          // 58px → 22px
      spawnMs: Math.max(420, 950 - desiredPercent * 55),    // 895ms → 420ms entre les brèches
      barSpeed: 0.115 + desiredPercent * 0.008,             // nettement plus rapide qu'avant
      passNeeded: Math.ceil(rounds * 0.75)                // 75% de réussite exigée
    };
  }

  // Fond "pluie de Matrix" purement décoratif, généré une fois par partie.
  function ptBuildMatrixRain(container) {
    container.innerHTML = '';
    const columns = 14;
    for (let i = 0; i < columns; i++) {
      const col = document.createElement('div');
      col.className = 'pt-matrix-col';
      col.style.left = Math.round(i * (PT_HACK_W / columns)) + 'px';
      const len = 10 + Math.floor(Math.random() * 12);
      let html = '';
      for (let j = 0; j < len; j++) html += PT_MATRIX_CHARS[Math.floor(Math.random() * PT_MATRIX_CHARS.length)] + '<br>';
      col.innerHTML = html;
      col.style.animationDuration = (1.6 + Math.random() * 2.2) + 's';
      col.style.animationDelay = (-Math.random() * 4) + 's';
      container.appendChild(col);
    }
  }

  function ptStartHack(p) {
    // Le panneau de la pétition reste actif EN DESSOUS (le fond flouté/assombri de
    // l'overlay de piratage suffit à l'estomper) — plus besoin de le retirer puis le
    // remettre, on le voit toujours derrière tout du long.
    ptFinishHackReveal(false);
    ptHackState = null;
    ptHackVisual = { key: p.key, petition: p, from: ptCurrentCount(p) };
    ptHackPausedKey = p.key; // ses signatures en direct sont en pause jusqu'à la fin du piratage
    document.getElementById('pt-hack-overlay').classList.add('active');
    ptRenderHackLoading(p, ['Connexion au serveur distant...', 'Contournement du pare-feu...', 'Déchiffrement du canal...', 'Accès établi.'], () => ptRenderHackWarning(p));
  }

  // Faux chargement "piratage" façon terminal, avec la pluie de Matrix en fond —
  // réutilisé au tout début (avant l'avertissement) et après avoir cliqué "Entrée"
  // (avant le choix du pourcentage).
  function ptRenderHackLoading(p, steps, next) {
    const modal = document.getElementById('pt-hack-modal');
    modal.className = 'pt-modal pt-hack-modal pt-hack-loading-modal';
    modal.innerHTML = `
      <div class="pt-hack-matrix" id="pt-hack-loading-matrix"></div>
      <div class="pt-hack-loading-lines" id="pt-hack-loading-lines"></div>
    `;
    ptBuildMatrixRain(document.getElementById('pt-hack-loading-matrix'));
    const linesEl = document.getElementById('pt-hack-loading-lines');
    let i = 0;
    function nextLine() {
      if (i >= steps.length) {
        const doneTimer = setTimeout(next, 450);
        ptHackTimers.push(doneTimer);
        return;
      }
      const line = document.createElement('div');
      line.className = 'pt-hack-loading-line';
      line.textContent = steps[i];
      linesEl.appendChild(line);
      i++;
      const t = setTimeout(nextLine, 340);
      ptHackTimers.push(t);
    }
    nextLine();
  }

  // Simple avertissement système d'origine.
  function ptRenderHackWarning(p) {
    const modal = document.getElementById('pt-hack-modal');
    modal.className = 'pt-modal pt-hack-modal pt-hack-warning-modal';
    modal.innerHTML = `
      <div class="pt-oswarn-titlebar"><span class="pt-oswarn-icon">⚠</span><span>Avertissement de sécurité</span></div>
      <div class="pt-oswarn-body">
        <div class="pt-oswarn-icon-big">⚠</div>
        <div class="pt-oswarn-text">
          <strong>Vous n'êtes pas protégé sur ce site.</strong>
          <p>Un programme non identifié a établi une connexion à votre insu.</p>
        </div>
      </div>
      <div class="pt-oswarn-actions">
        <button class="pt-oswarn-btn" id="pt-oswarn-exit">Sortir</button>
        <button class="pt-oswarn-btn pt-oswarn-btn-primary" id="pt-oswarn-enter">Entrée</button>
      </div>
    `;
    document.getElementById('pt-oswarn-enter').addEventListener('click', () => {
      ptRenderHackLoading(p, ['Ouverture du canal...', 'Authentification...'], () => ptRenderHackPicker(p, 1));
    });
    document.getElementById('pt-oswarn-exit').addEventListener('click', ptCloseHack);
  }

  // Étape 1 : quel pourcentage de l’objectif veut-on ajouter ?
  function ptRenderHackPicker(p, initialPercent) {
    const attemptsLeft = ptHackAttemptsRemaining();
    if (attemptsLeft <= 0) {
      ptCloseHack();
      return;
    }
    document.getElementById('pt-hack-modal').className = 'pt-modal pt-hack-modal pt-hack-picker-modal';
    document.getElementById('pt-hack-modal').innerHTML = `
      <button class="pt-modal-close" id="pt-hack-close" aria-label="Fermer">✕</button>
      <div class="pt-hack-title">⚠ ACCÈS NON AUTORISÉ</div>
      <div class="pt-hack-sub">Choisis de 1 à ${PT_HACK_MAX_PERCENT} % de l’objectif total. Après une réussite, les signatures sont ajoutées automatiquement. Plus le pourcentage est élevé, plus l’intrusion est difficile.</div>
      <div class="pt-hack-stepper">
        <button class="pt-hack-step-btn" id="pt-hack-step-minus" aria-label="Diminuer le pourcentage">−</button>
        <div class="pt-hack-step-value" id="pt-hack-step-value" aria-live="polite">${initialPercent} %</div>
        <button class="pt-hack-step-btn" id="pt-hack-step-plus" aria-label="Augmenter le pourcentage">+</button>
      </div>
      <p class="pt-hack-sub" id="pt-hack-estimate" aria-live="polite"></p>
      <button class="pt-hack-launch" id="pt-hack-launch">Lancer l'intrusion</button>
    `;
    document.getElementById('pt-hack-close').addEventListener('click', ptCloseHack);
    let current = Math.max(1, Math.min(PT_HACK_MAX_PERCENT, initialPercent || 1));
    const valueEl = document.getElementById('pt-hack-step-value');
    const minusBtn = document.getElementById('pt-hack-step-minus');
    const plusBtn = document.getElementById('pt-hack-step-plus');
    const launchBtn = document.getElementById('pt-hack-launch');
    function refresh() {
      valueEl.textContent = current + ' %';
      const amount = ptHackAmount(p, current);
      document.getElementById('pt-hack-estimate').textContent = '+' + amount.toLocaleString('fr-FR') + ' signatures sur un objectif de ' + ptGoalFor(p).toLocaleString('fr-FR') + '. Plafonné aux signatures restantes.';
      minusBtn.disabled = current <= 1;
      plusBtn.disabled = current >= PT_HACK_MAX_PERCENT;
      launchBtn.disabled = amount === 0;
      launchBtn.textContent = amount ? `Lancer l’intrusion · ${current} %` : 'Objectif déjà atteint';
    }
    minusBtn.addEventListener('click', () => { current = Math.max(1, current - 1); refresh(); });
    plusBtn.addEventListener('click', () => { current = Math.min(PT_HACK_MAX_PERCENT, current + 1); refresh(); });
    refresh();
    launchBtn.addEventListener('click', async () => {
      if (launchBtn.disabled) return;
      launchBtn.disabled = true;
      const start = () => {
        ptHackData = ptReadHackData();
        if (!document.getElementById('pt-hack-overlay').classList.contains('active') || !ptHackAmount(p, current)) return;
        if (!ptRegisterHackAttempt()) { ptCloseHack(); return; }
        ptStartHackGame(p, current);
      };
      try { if (navigator.locks) await navigator.locks.request('cannelle-petition-hack', start); else start(); }
      catch (e) { launchBtn.disabled = false; ptToast('Impossible de lancer l’intrusion. Réessaie.'); }
    });
  }

  // Étape 2 : la partie elle-même, à la difficulté choisie.
  function ptStartHackGame(p, desiredPercent) {
    const diff = ptHackDifficulty(desiredPercent);

    ptHackState = {
      petition: p, desiredPercent, ...diff,
      operationId: window.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2),
      photoBait: ptExploitPhotoBaitActive, cancelled: false, finished: false,
      ballX: PT_HACK_W / 2, bars: [], hits: 0, misses: 0, spawned: 0,
      running: true, rafId: null, lastSpawn: -diff.spawnMs,
      startTime: (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(),
      cleanupInput: null
    };

    const modal = document.getElementById('pt-hack-modal');
    modal.className = 'pt-modal pt-hack-modal pt-hack-game-modal';
    modal.innerHTML = `
      <button class="pt-modal-close" id="pt-hack-close" aria-label="Fermer">✕</button>
      <div class="pt-hack-title">⚠ ACCÈS NON AUTORISÉ</div>
      <div class="pt-hack-sub">Fais passer le point à travers chaque brèche. Déplace la souris (ou glisse le doigt) dans la zone.</div>
      <div class="pt-hack-stage" id="pt-hack-stage">
        <div class="pt-hack-matrix" id="pt-hack-matrix"></div>
        <div class="pt-hack-ball" id="pt-hack-ball"></div>
      </div>
      <div class="pt-hack-status" id="pt-hack-status">Brèche 0 / ${diff.rounds}, réussies : 0</div>
    `;
    document.getElementById('pt-hack-close').addEventListener('click', ptCloseHack);
    ptBuildMatrixRain(document.getElementById('pt-hack-matrix'));

    const stage = document.getElementById('pt-hack-stage');
    const movePointer = (clientX) => {
      if (!ptHackState || !ptHackState.running || !stage) return;
      const rect = stage.getBoundingClientRect();
      let x = clientX - rect.left;
      if (!rect.width) x = clientX; // repli si getBoundingClientRect n'est pas fiable (tests, environnements atypiques)
      x = Math.max(0, Math.min(PT_HACK_W, x));
      ptHackState.ballX = x;
    };
    const onMouseMove = (e) => movePointer(e.clientX);
    const onTouchMove = (e) => { if (e.touches && e.touches[0]) { movePointer(e.touches[0].clientX); e.preventDefault(); } };
    stage.addEventListener('mousemove', onMouseMove);
    stage.addEventListener('touchmove', onTouchMove, { passive: false });
    ptHackState.cleanupInput = () => {
      stage.removeEventListener('mousemove', onMouseMove);
      stage.removeEventListener('touchmove', onTouchMove);
    };

    ptHackState.rafId = requestAnimationFrame(ptHackTick);
  }

  // Fermeture à n'importe quel moment (bouton, clic dehors, Échap) : annule TOUJOURS la
  // boucle d'animation et retire les écouteurs de mouvement — c'est exactement le genre
  // de fuite (boucle jamais arrêtée) qu'on a déjà corrigée ailleurs sur ce site, donc une
  // attention particulière ici pour ne pas la réintroduire.
  function ptCloseHack() {
    if (!document.getElementById('pt-hack-overlay').classList.contains('active')) return;
    if (ptHackState) {
      ptHackState.cancelled = true;
      ptHackState.running = false;
      if (ptHackState.rafId) cancelAnimationFrame(ptHackState.rafId);
      if (ptHackState.cleanupInput) ptHackState.cleanupInput();
    }
    if (ptTransferRAF !== null) { cancelAnimationFrame(ptTransferRAF); ptTransferRAF = null; }
    ptHackTimers.forEach(t => { clearInterval(t); clearTimeout(t); });
    ptHackTimers = [];
    document.getElementById('pt-hack-overlay').classList.remove('active');
    document.getElementById('pt-hack-modal').classList.remove('pt-hack-vanish');
    document.getElementById('pt-overlay').classList.add('active');
    if (ptHackState?.committed && !ptHackState.revealed) {
      ptHackState.revealed = true;
      ptRevealHackGain(ptHackState);
    } else ptFinishHackReveal(false);
  }

  function ptFlashDamage() {
    const stage = document.getElementById('pt-hack-stage');
    if (!stage) return;
    stage.classList.remove('pt-hack-damage');
    void stage.offsetWidth;
    stage.classList.add('pt-hack-damage');
  }

  function ptHackTick(now) {
    if (!ptHackState || !ptHackState.running) return;
    const state = ptHackState;
    const elapsed = now - state.startTime;
    const stage = document.getElementById('pt-hack-stage');

    if (state.spawned < state.rounds && elapsed - state.lastSpawn >= state.spawnMs) {
      state.lastSpawn = elapsed;
      state.spawned++;
      const gapX = 16 + Math.random() * (PT_HACK_W - 32 - state.gapW);
      state.bars.push({ spawnAt: elapsed, gapX, resolved: false, el: null });
    }

    state.bars.forEach(bar => {
      const y = (elapsed - bar.spawnAt) * state.barSpeed;
      if (!bar.el && stage) {
        bar.el = document.createElement('div');
        bar.el.className = 'pt-hack-bar';
        bar.el.style.setProperty('--gap-x', bar.gapX + 'px');
        bar.el.style.setProperty('--gap-w', state.gapW + 'px');
        stage.appendChild(bar.el);
      }
      if (bar.el) bar.el.style.transform = `translateY(${y}px)`;

      if (!bar.resolved && y >= PT_HACK_BALL_Y) {
        bar.resolved = true;
        const withinGap = state.ballX >= bar.gapX && state.ballX <= bar.gapX + state.gapW;
        if (withinGap) state.hits++; else { state.misses++; ptFlashDamage(); }
        if (bar.el) bar.el.remove();
        const status = document.getElementById('pt-hack-status');
        if (status) status.textContent = `Brèche ${state.hits + state.misses} / ${state.rounds}, réussies : ${state.hits}`;
      }
    });

    const ballEl = document.getElementById('pt-hack-ball');
    if (ballEl) ballEl.style.left = state.ballX + 'px';

    if (state.spawned >= state.rounds && state.bars.every(b => b.resolved)) {
      ptHackFinish();
      return;
    }
    state.rafId = requestAnimationFrame(ptHackTick);
  }

  function ptHackFinish() {
    const state = ptHackState;
    if (!state || state.finished || state.cancelled) return;
    state.finished = true;
    state.running = false;
    if (state.cleanupInput) state.cleanupInput();
    const p = state.petition;

    if (state.hits >= state.passNeeded) {
      ptCompleteHack(state);
    } else {
      // Échec : le panneau disparaît brusquement. Tant que les trois tentatives
      // globales ne sont pas épuisées, l'inconnu peut reproposer immédiatement.
      const status = document.getElementById('pt-hack-status');
      if (status) { status.textContent = `${state.hits}/${state.rounds} brèches franchies, intrusion détectée.`; status.classList.add('fail'); }
      const modal = document.getElementById('pt-hack-modal');
      if (modal) modal.classList.add('pt-hack-vanish');
      ptHackTimers.push(setTimeout(() => {
        ptCloseHack();
        if (ptHackAttemptsRemaining() > 0) setTimeout(ptMaybeShowExploitPopup, 1600);
      }, 480));
    }
  }

  // Animation des signatures automatiques (aucun formulaire à remplir).
  async function ptCompleteHack(state) {
    const status = document.getElementById('pt-hack-status');
    if (status) status.textContent = 'Brèches franchies. Validation des signatures…';
    let result;
    try {
      result = navigator.locks ? await navigator.locks.request('cannelle-petition-hack', () => ptCommitHack(state)) : ptCommitHack(state);
    } catch (e) { result = { ok: false }; }
    if (state.cancelled || ptHackState !== state) return;
    if (!result.ok) {
      if (status) status.textContent = result.duplicate ? 'Cette intrusion a déjà été prise en compte.' : 'La sauvegarde a échoué. Aucune signature ajoutée.';
      return;
    }
    state.committed = true;
    state.gain = result.amount;
    if (ptHackVisual?.key === state.petition.key) ptHackVisual.from = result.before;
    ptExploitPhotoBaitActive = false;
    if (state.photoBait && result.amount && typeof window.cannelleScheduleDelayedMessage === 'function') {
      try { window.cannelleScheduleDelayedMessage({ key: 'msg-inconnu-photo-' + state.petition.key, from: 'inconnu_92', text: 'Comme promis… voici la photo exclusive de Cannelle que j’ai récupérée. Garde ça pour toi.', img: 'photo-piratee-cannelle.png' }, 2 * 60 * 1000); } catch (e) { /* le gain reste enregistré */ }
    }
    ptShowHackTransfer(state, result.amount);
  }

  function ptShowHackTransfer(state, amount) {
    const modal = document.getElementById('pt-hack-modal');
    modal.className = 'pt-modal pt-hack-modal pt-transfer-modal';
    const count = Math.min(10, amount);
    modal.innerHTML = `<button class="pt-modal-close" id="pt-hack-close" aria-label="Fermer et voir les signatures">✕</button>
      <header class="pt-transfer-head"><div class="pt-transfer-kicker">CANAL PRIVÉ · INCONNU_92</div><h2>Une signature après l’autre.</h2>
      <p class="pt-transfer-sub">Les profils défilent. Les signatures s’accumulent.</p></header>
      <div class="pt-transfer-grid" aria-hidden="true">${Array.from({ length: count }, () => '<div class="pt-transfer-account"><span></span><div><b></b><small>Accès obtenu</small></div></div>').join('')}</div>
      <div class="pt-transfer-summary"><div class="pt-transfer-result"><strong id="pt-transfer-count" aria-hidden="true">+0</strong><span>signatures récupérées</span></div>
      <progress id="pt-transfer-progress" max="100" value="0" aria-label="Transfert des signatures"></progress>
      <p id="pt-transfer-status" role="status" aria-live="polite">Traitement des comptes en cours…</p>
      <button class="pt-hack-launch" id="pt-transfer-done">Voir l’impact sur la pétition <span aria-hidden="true">→</span></button></div>`;
    document.getElementById('pt-hack-close').addEventListener('click', ptCloseHack);
    const cells = [...modal.querySelectorAll('.pt-transfer-account')], number = document.getElementById('pt-transfer-count'), bar = document.getElementById('pt-transfer-progress'), status = document.getElementById('pt-transfer-status');
    const names = ['luna','nino','mila','oscar','iris','jade','noa','adam','zoe','leo','ines','sacha','rose','yanis','emma','max'];
    let start, lastPaint = -Infinity, lastShown = -1;
    function paint(ratio, now = Infinity) {
      const shown = Math.round(amount * ratio);
      number.textContent = '+' + shown.toLocaleString('fr-FR');
      bar.value = Math.round(ratio * 100);
      if ((now - lastPaint < 90 || lastShown === shown) && ratio !== 1) return;
      lastPaint = now; lastShown = shown;
      cells.forEach((cell, i) => {
        const seq = shown - i;
        cell.style.visibility = seq > 0 ? 'visible' : 'hidden';
        if (seq < 1 || cell.dataset.sequence === String(seq)) return;
        cell.dataset.sequence = String(seq);
        const alias = names[(seq * 7) % names.length], avatar = cell.querySelector('span');
        avatar.textContent = alias.slice(0, 2).toUpperCase();
        avatar.style.background = 'hsl(' + ((seq * 43) % 360) + ' 22% 29%)';
        cell.querySelector('b').textContent = alias + '_' + String(1000 + seq * 37 % 9000);
        cell.querySelector('small').textContent = i < 2 && ratio < 1 ? 'Accès obtenu → signature' : '✓ Signature envoyée';
        cell.dataset.phase = String(seq % 2);
      });
    }
    function finish() {
      if (ptTransferRAF !== null) cancelAnimationFrame(ptTransferRAF);
      ptTransferRAF = null; paint(1); modal.classList.add('complete');
      status.textContent = amount ? 'Transfert terminé. Ferme ce panneau pour voir la jauge progresser.' : 'L’objectif est déjà atteint.';
    }
    document.getElementById('pt-transfer-done').addEventListener('click', ptCloseHack);
    paint(0, 0);
    if (!amount || window.CannelleUI?.reduced?.() || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
    function frame(now) {
      if (state.cancelled || !modal.isConnected || !document.getElementById('pt-hack-overlay').classList.contains('active')) { ptTransferRAF = null; return; }
      if (start == null) start = now;
      const elapsed = Math.min(1, (now - start) / 4800);
      paint(1 - Math.pow(1 - elapsed, 1.3), now);
      if (elapsed >= 1) finish(); else ptTransferRAF = requestAnimationFrame(frame);
    }
    ptTransferRAF = requestAnimationFrame(frame);
  }

  function ptGainNotice(amount) {
    const progress = document.querySelector('#pt-modal .pt-modal-progress');
    if (!progress) return;
    let notice = progress.querySelector('.pt-hack-gain');
    if (!notice) { notice = document.createElement('div'); notice.className = 'pt-hack-gain'; notice.setAttribute('role', 'status'); progress.prepend(notice); }
    notice.textContent = '+' + amount.toLocaleString('fr-FR') + ' signatures de l’inconnu';
    return progress;
  }

  function ptFinishHackReveal(showNotice = true) {
    if (ptRevealRAF !== null) { cancelAnimationFrame(ptRevealRAF); ptRevealRAF = null; }
    const visual = ptHackVisual;
    ptHackVisual = null; ptHackPausedKey = null;
    if (!visual) return;
    ptRenderGrid();
    if (ptCurrentKey === visual.key && document.getElementById('pt-overlay').classList.contains('active')) {
      // Seuls les éléments qui dépendent de l'atteinte de l'objectif sont reconstruits à la fin.
      ptRenderModal(visual.petition);
      if (showNotice && visual.gain) ptGainNotice(visual.gain);
    }
  }

  function ptRevealHackGain(state) {
    const p = state.petition, visual = ptHackVisual;
    if (!visual || visual.key !== p.key || ptCurrentKey !== p.key) { ptFinishHackReveal(false); return; }
    visual.gain = state.gain;
    const goal = ptGoalFor(p), from = visual.from, to = Math.min(goal, from + state.gain);
    const progress = ptGainNotice(state.gain), label = progress?.querySelector('.pt-modal-progress-label span:first-child'), bar = progress?.querySelector('.pt-modal-bar-fill');
    if (!progress || !label || !bar || !state.gain) { ptFinishHackReveal(false); return; }
    const remaining = document.querySelector('#pt-modal .ptx-left');
    const reduced = window.CannelleUI?.reduced?.() || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    bar.style.transition = 'none';
    function paint(count) {
      const percent = Math.min(100, Math.round(count / goal * 100));
      label.textContent = count.toLocaleString('fr-FR') + ' signatures';
      bar.style.width = Math.min(100, count / goal * 100) + '%';
      if (remaining) { remaining.firstElementChild.textContent = percent + " % de l’objectif"; const left = remaining.querySelector('b'); if (left) left.textContent = Math.max(0, goal - count).toLocaleString('fr-FR'); }
    }
    paint(from);
    // Sur mobile la jauge est sous l'histoire : la ramener à l'écran sans demander de défiler.
    progress.scrollIntoView({ block: 'center', behavior: 'instant' });
    if (reduced) { paint(to); ptFinishHackReveal(); return; }
    let start;
    function frame(now) {
      if (ptHackVisual !== visual || ptCurrentKey !== p.key || !label.isConnected || !document.getElementById('pt-overlay').classList.contains('active')) { ptFinishHackReveal(false); return; }
      if (start == null) start = now;
      const t = Math.max(0, Math.min(1, (now - start - 180) / 1650));
      paint(Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3))));
      if (t < 1) ptRevealRAF = requestAnimationFrame(frame);
      else { ptRevealRAF = null; ptFinishHackReveal(); }
    }
    ptRevealRAF = requestAnimationFrame(frame);
  }

  /* ============================================================
     9. TOAST
     ============================================================ */

  function ptToast(msg) {
    const zone = document.getElementById('pt-toast-zone');
    if (!zone) return;
    const el = document.createElement('div');
    el.className = 'pt-toast';
    el.innerHTML = `${PT_ICONS.star}<span>${ptEscape(msg)}</span>`;
    zone.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 320);
    }, 3200);
  }

  document.getElementById('pt-overlay').addEventListener('click', e => {
    if (e.target.id === 'pt-overlay') ptCloseDetail();
  });
  document.getElementById('pt-sign-overlay').addEventListener('click', e => {
    if (e.target.id === 'pt-sign-overlay') ptCloseSignForm();
  });
  document.getElementById('pt-hack-overlay').addEventListener('click', e => {
    if (e.target.id === 'pt-hack-overlay') ptCloseHack();
  });
  document.getElementById('pt-share-overlay').addEventListener('click', e => {
    if (e.target.id === 'pt-share-overlay') ptCloseShare();
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (document.getElementById('pt-hack-overlay').classList.contains('active')) ptCloseHack();
    else if (document.getElementById('pt-share-overlay').classList.contains('active')) ptCloseShare();
    else if (document.getElementById('pt-sign-overlay').classList.contains('active')) ptCloseSignForm();
    else if (document.getElementById('pt-overlay').classList.contains('active')) ptCloseDetail();
  });

  /* ============================================================
     ACTIVITÉ EN DIRECT (toasts), donne l'impression d'un site vivant,
     avec des signatures qui tombent au hasard pendant qu'on navigue.
     Ne se déclenche que si on est bien sur l'onglet Pétitions (voir
     ptSectionVisible ci-dessous, vérifié à chaque déclenchement).

     Intervalle volontairement irrégulier : petites périodes actives, pauses
     moyennes et vrais creux. Il ne suit donc jamais un rythme de métronome.

     ~200 prénoms en réserve, tirés SANS répétition tant que la liste
     entière n'a pas été utilisée (comme les fausses pubs de
     common.js) — pour ne jamais retomber sur les mêmes prénoms trop
     souvent.
     ============================================================ */

  const PT_FAKE_NAMES = [
    'Léa', 'Hugo', 'Manon', 'Nathan', 'Chloé', 'Enzo', 'Camille', 'Lucas', 'Sarah', 'Adam',
    'Inès', 'Tom', 'Jade', 'Noah', 'Emma', 'Rayan', 'Léon', 'Louise', 'Gabriel', 'Alice',
    'Raphaël', 'Juliette', 'Arthur', 'Lola', 'Jules', 'Zoé', 'Louis', 'Anna', 'Ethan', 'Léna',
    'Nolan', 'Rose', 'Sacha', 'Mia', 'Timéo', 'Nina', 'Mathis', 'Ambre', 'Liam', 'Agathe',
    'Maël', 'Iris', 'Axel', 'Lucie', 'Théo', 'Margaux', 'Paul', 'Elena', 'Victor', 'Léonie',
    'Antoine', 'Clara', 'Mathéo', 'Charlotte', 'Baptiste', 'Eva', 'Simon', 'Léane', 'Gabin', 'Romane',
    'Nathanaël', 'Alicia', 'Aaron', 'Capucine', 'Eliott', 'Victoria', 'Marius', 'Salomé', 'Isaac', 'Mathilde',
    'Malo', 'Apolline', 'Robin', 'Elisa', 'Kylian', 'Anaïs', 'Samuel', 'Jeanne', 'Valentin', 'Océane',
    'Maxence', 'Lina', 'Corentin', 'Justine', 'Ilyes', 'Éléna', 'Yanis', 'Maëlys', 'Bastien', 'Lilou',
    'Basile', 'Adèle', 'Augustin', 'Emy', 'Diego', 'Camélia', 'Côme', 'Chiara', 'Marceau', 'Elyne',
    'Owen', 'Marion', 'Titouan', 'Célia', 'Evan', 'Lisa', 'Noa', 'Léo', 'Alexandre', 'Julien',
    'Maxime', 'Thomas', 'Clément', 'Benjamin', 'Vincent', 'Quentin', 'Kevin', 'Damien', 'Florian', 'Romain',
    'Sébastien', 'Alexis', 'Thibault', 'Pierre', 'Nicolas', 'Guillaume', 'Jean', 'Marc', 'David', 'Olivier',
    'Cédric', 'Jérôme', 'Fabien', 'Yann', 'Loïc', 'Erwan', 'Gaspard', 'Elias', 'Malik', 'Adrien',
    'Rémi', 'Hadrien', 'Léandre', 'Ismaël', 'Wael', 'Nael', 'Elio', 'Tiago', 'Ayoub', 'Amir',
    'Younes', 'Mehdi', 'Maëlle', 'Pauline', 'Marine', 'Laura', 'Julie', 'Sophie', 'Aurélie', 'Céline',
    'Elodie', 'Amandine', 'Mélanie', 'Sandrine', 'Nathalie', 'Isabelle', 'Valérie', 'Delphine', 'Aurore', 'Charlène',
    'Morgane', 'Coralie', 'Fanny', 'Solène', 'Noémie', 'Eugénie', 'Constance', 'Gabrielle', 'Héloïse', 'Garance',
    'Joséphine', 'Faustine', 'Mila', 'Naomi', 'Assia', 'Yasmine', 'Sirine', 'Lyna', 'Kenza', 'Inaya',
    'Amira', 'Safia', 'Nour', 'Rania', 'Sana', 'Dounia', 'Karim', 'Sofiane', 'Ismail', 'Idris',
    'Alix', 'Alma', 'Ariane', 'Bérénice', 'Cassandra', 'Diane', 'Éléonore', 'Flora', 'Giulia', 'Imane',
    'Joana', 'Lison', 'Maïa', 'Nelly', 'Olivia', 'Prune', 'Romy', 'Sabrina', 'Thaïs', 'Zélie',
    'Anis', 'Bilal', 'César', 'Dorian', 'Esteban', 'Félix', 'Grégoire', 'Hamza', 'Ilan', 'Joris',
    'Kamil', 'Loris', 'Marwan', 'Noam', 'Oscar', 'Pablo', 'Reda', 'Selim', 'Tristan', 'Zakaria'
  ];

  // Sac de tirage sans répétition : un prénom n'est jamais tiré deux fois avant que les
  // ~200 aient tous été utilisés une fois, moment où le sac se recharge entièrement.
  let ptUsedNames = [];
  function ptPickFakeName() {
    let pool = PT_FAKE_NAMES.filter(n => !ptUsedNames.includes(n));
    if (pool.length === 0) { ptUsedNames = []; pool = PT_FAKE_NAMES.slice(); }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    ptUsedNames.push(pick);
    return pick;
  }

  function ptSectionVisible() {
    return ptSection.classList.contains('active');
  }

  function ptScheduleActivityToast() {
    // Mélange de trois rythmes : activité courte (55 %), pause normale (30 %) et
    // vrai creux (15 %). Chaque tirage reste continu à l'intérieur de sa plage.
    const pace = Math.random();
    const delay = pace < 0.55
      ? 15000 + Math.random() * 30000       // 15 à 45 s
      : pace < 0.85
        ? 50000 + Math.random() * 65000     // 50 s à 1 min 55
        : 125000 + Math.random() * 95000;   // 2 min 05 à 3 min 40
    setTimeout(() => {
      if (ptSectionVisible()) {
        const candidates = PETITIONS.filter(p => !ptIsLocked(p) && !ptIsComplete(p));
        if (candidates.length) {
          // Tirage pondéré par la popularité (dérivée de l'enthousiasme) : une
          // pétition en mode "Très rapide" a nettement plus de chances d'être
          // choisie qu'une en "Très lent", au lieu d'un tirage uniforme.
          const weights = candidates.map(p => ptPopularityFor(p));
          const total = weights.reduce((s, w) => s + w, 0);
          let roll = Math.random() * total;
          let p = candidates[candidates.length - 1];
          for (let i = 0; i < candidates.length; i++) {
            roll -= weights[i];
            if (roll <= 0) { p = candidates[i]; break; }
          }
          const name = ptPickFakeName();
          ptToast(`${name} vient de signer « ${p.title} »`);
          ptxPushActivity(p, `${name} ${String.fromCharCode(65 + Math.floor(Math.random() * 26))}.`);
        }
      }
      ptScheduleActivityToast(); // se relance indéfiniment, à un nouvel intervalle aléatoire
    }, delay);
  }
  ptScheduleActivityToast();

  /* ============================================================
     POPUP D'EXPLOIT, message suspect en bas à droite, façon message
     privé louche, qui ouvre le mini-jeu au clic. N'apparaît QUE
     lorsqu'on regarde une pétition précise (signée, non complète),
     jamais depuis la liste générale des pétitions.

     Cycle d'introduction UNIQUE : un message, puis (si on ferme avec
     la croix) un 2e plus insistant et enfin un 3e. Cette séquence est
     mémorisée et ne recommence jamais. Les propositions ultérieures
     restent de simples messages isolés.
     ============================================================ */

  const PT_EXPLOIT_LINES = [
    "Psst... tu veux quelques signatures de plus ? Je connais un moyen.",
    "T'as signé, mais ça n'avance pas assez vite ? J'ai un accès qui peut aider.",
    'On peut accélérer ta pétition. Ça t\u2019intéresse ?',
    "Il reste des accès disponibles pour ajouter des signatures. T'es partant ?"
  ];
  const PT_EXPLOIT_NAG_MESSAGES = [
    "Aller, accepte, n'oublie pas qu'en signant des pétitions tu gagnes des Nuggets sur le site.",
    "J'ai des photos de Cannelle exclusives que j'ai piraté..."
  ];

  let ptExploitTargetKey = null;
  let ptExploitPopupShown = false;
  let ptExploitNagStage = 0; // 0 = message normal, 1/2 = messages insistants après fermeture
  let ptExploitPhotoBaitActive = false; // vrai si le message ACCEPTÉ était celui des "photos piratées"
  let ptExploitNagTimer = null;

  // La pétition actuellement ouverte à l'écran (et seulement elle) — jamais une autre
  // pétition au hasard, et jamais quand on est juste sur la liste générale.
  function ptCurrentlyViewedSignablePetition() {
    if (!document.getElementById('pt-overlay').classList.contains('active')) return null;
    const p = PETITIONS.find(x => x.key === ptCurrentKey);
    if (!p || !ptIsSigned(p.key) || ptIsComplete(p)) return null;
    return p;
  }

  function ptShowExploitPopup(p, forcedText) {
    const current = ptCurrentlyViewedSignablePetition();
    if (!current || current.key !== p.key || !ptSectionVisible() || ptHackAttemptsRemaining() <= 0) return;
    ptExploitTargetKey = p.key;
    ptExploitPopupShown = true;
    ptExploitPhotoBaitActive = (forcedText === PT_EXPLOIT_NAG_MESSAGES[1]);
    const text = forcedText || PT_EXPLOIT_LINES[Math.floor(Math.random() * PT_EXPLOIT_LINES.length)];
    const bodyEl = document.getElementById('pt-exploit-popup-body');
    bodyEl.textContent = text;
    bodyEl.setAttribute('data-glitch', text);
    document.getElementById('pt-exploit-popup').style.display = 'block';
  }
  function ptHideExploitPopup() {
    ptExploitPopupShown = false;
    document.getElementById('pt-exploit-popup').style.display = 'none';
  }
  function ptClearExploitNagTimer() {
    if (ptExploitNagTimer) clearTimeout(ptExploitNagTimer);
    ptExploitNagTimer = null;
  }
  function ptFinishExploitIntro() {
    if (ptExploitIntroDone) return;
    ptExploitIntroDone = true;
    ptSaveExploitIntroDone();
  }

  function ptMaybeShowExploitPopup() {
    const p = ptCurrentlyViewedSignablePetition();
    if (!ptSectionVisible() || !p) {
      ptHideExploitPopup();
      ptClearExploitNagTimer();
      return;
    }
    if (ptExploitPopupShown || ptExploitNagTimer) return;
    if (Date.now() < ptExploitCooldownUntil) return;
    if (ptHackAttemptsRemaining() <= 0) return;
    if (document.getElementById('pt-hack-overlay').classList.contains('active')) return; // déjà en plein piratage
    ptExploitNagStage = 0;
    ptShowExploitPopup(p);
  }

  document.getElementById('pt-exploit-popup').addEventListener('click', () => {
    const p = PETITIONS.find(x => x.key === ptExploitTargetKey);
    ptClearExploitNagTimer();
    ptHideExploitPopup();
    ptFinishExploitIntro();
    const current = ptCurrentlyViewedSignablePetition();
    if (p && current && current.key === p.key && ptHackAttemptsRemaining() > 0) ptStartHack(p);
  });
  document.getElementById('pt-exploit-popup-close').addEventListener('click', (e) => {
    e.stopPropagation();
    const p = PETITIONS.find(x => x.key === ptExploitTargetKey);
    ptHideExploitPopup();
    if (!ptExploitIntroDone && p && ptExploitNagStage < PT_EXPLOIT_NAG_MESSAGES.length) {
      const nextMsg = PT_EXPLOIT_NAG_MESSAGES[ptExploitNagStage];
      ptExploitNagStage++;
      ptExploitNagTimer = setTimeout(() => {
        ptExploitNagTimer = null;
        ptShowExploitPopup(p, nextMsg);
      }, 2000);
    } else {
      // Après le troisième refus, la séquence insistante est définitivement consommée.
      // Les futurs refus masquent simplement la proposition pendant cinq minutes.
      ptFinishExploitIntro();
      ptExploitCooldownUntil = Date.now() + 5 * 60 * 1000;
      ptSaveExploitCooldown();
      ptExploitNagStage = 0;
    }
  });

  // Contrôle régulier tant qu'on reste sur la page — n'a d'effet que si on regarde
  // effectivement une pétition signée et non complète (voir ptMaybeShowExploitPopup).
  setInterval(ptMaybeShowExploitPopup, 15000);

  /* ============================================================
     SIGNATURES "EN DIRECT", tourne pour TOUTES les pétitions non
     verrouillées et non complètes en permanence, dès qu'on est sur
     l'onglet Pétitions (liste générale ET détail d'une pétition
     précise) ; s'arrête dès qu'on quitte l'onglet.

     Pensé pour ne pas avoir l'air mécanique :
     - Chaque pétition a sa propre "popularité" (certaines suscitent
       plus d'intérêt que d'autres), qui accélère ou ralentit son
       rythme moyen.
     - L'intervalle entre deux arrivées varie largement (de vraies
       pointes d'activité, et de vrais creux), pas un simple tic
       régulier.
     - La plupart du temps une seule signature arrive, mais parfois
       une petite salve (2, 3, ou plus rarement jusqu'à 5) tombe d'un
       coup.

     Peut combler tout l'écart réservé (capBeforeGoal), y compris la
     toute dernière signature. Une pétition peut donc se terminer
     naturellement sans imposer une dernière action de la personne.
     ============================================================ */

  const PT_LIVE_TICKS_KEY = 'cannellePetitionsLiveTicks';
  let ptLiveTicks = {};
  try {
    const savedTicks = localStorage.getItem(PT_LIVE_TICKS_KEY);
    if (savedTicks) ptLiveTicks = JSON.parse(savedTicks) || {};
  } catch (e) { /* stockage indisponible */ }
  function ptSaveLiveTicks() {
    try { localStorage.setItem(PT_LIVE_TICKS_KEY, JSON.stringify(ptLiveTicks)); } catch (e) { /* silencieux */ }
  }
  function ptLiveTicksFor(key) { return ptLiveTicks[key] || 0; }

  // Popularité stable par pétition (recalculée pareil à chaque chargement, pas besoin
  // de la stocker) : un multiplicateur entre 0,5 (peu suivie) et 2,5 (très suivie), qui
  // accélère ou ralentit son rythme moyen d'arrivée de signatures.
  const ptPopularityCache = {};
  function ptPopularityFor(p) {
    if (ptPopularityCache[p.key] == null) {
      // Important : dérivée de la DURÉE CIBLE (jours), jamais de la vitesse brute
      // réelle (qui peut devenir énorme pour un gros objectif en "Très rapide").
      // Le but : que ça reste calme et crédible sous les yeux de qui regarde le
      // site, quel que soit l'objectif — l'essentiel de la vitesse choisie se
      // rattrape en arrière-plan, pendant qu'on n'est pas là à regarder, pas sous
      // forme d'un déluge de signatures en direct.
      const targetDays = ptSpeedOverrides[p.key] != null ? ptSpeedOverrides[p.key] : p.growthPerHour;
      const minDays = 2.5, maxDays = 90;
      const clamped = Math.min(maxDays, Math.max(minDays, targetDays));
      const t = Math.log(clamped / minDays) / Math.log(maxDays / minDays); // 0 = plus rapide, 1 = plus lente
      ptPopularityCache[p.key] = 2.2 - t * (2.2 - 0.6);
    }
    return ptPopularityCache[p.key];
  }

  function ptScheduleLiveTick(p) {
    const popularity = ptPopularityFor(p);
    // Rythme légèrement accéléré : plage de 6 à 90 secondes, toujours resserrée pour
    // les pétitions populaires et étirée pour les moins suivies, sans effet métronome.
    const baseDelay = 6000 + Math.random() * 84000;
    const delay = baseDelay / popularity;
    setTimeout(() => {
      if (ptSectionVisible() && !ptIsLocked(p) && !ptIsComplete(p) && ptHackPausedKey !== p.key) {
        const roll = Math.random();
        const amount = roll > 0.96 ? 5 : roll > 0.88 ? 3 : roll > 0.70 ? 2 : 1; // le plus souvent 1 seule
        // Plus de marge basée sur l'écart restant : la progression ambiante pouvant
        // désormais atteindre l'objectif toute seule, cet écart pouvait devenir
        // minuscule et empêchait les signatures "en direct" de s'afficher. Le
        // plafond final (voir ptCurrentCount) suffit à ne jamais dépasser l'objectif.
        ptLiveTicks[p.key] = ptLiveTicksFor(p.key) + amount;
        ptSaveLiveTicks();
        ptBumpProgressEverywhere(p);
        for (let k = 0; k < Math.min(amount, 3); k++) ptxPushActivity(p, `${ptPickFakeName()} ${String.fromCharCode(65 + Math.floor(Math.random() * 26))}.`);
      }
      if (!ptIsComplete(p)) ptScheduleLiveTick(p);
    }, delay);
  }

  // Met à jour la liste générale (toujours) et, si c'est justement la pétition
  // affichée en détail, anime aussi son panneau avec le rebond.
  function ptBumpProgressEverywhere(p) {
    if (ptHackVisual?.key === p.key) return false;
    const justCompleted = ptIsComplete(p) && !ptCelebrated.has(p.key);
    if (p.key === 'rattrapage-examen-quiz') ptCheckExamRetakeCompletion();
    // Un simple tick qui avance le compteur n'a pas besoin de reconstruire toute la
    // grille (ça recréait chaque carte à chaque tick de chaque pétition, ce qui
    // causait de petits sursauts visibles, notamment si la souris se trouvait sur
    // une carte au moment du rafraîchissement). Seul un passage à "Terminée"
    // change réellement de groupe et justifie un vrai redessin.
    if (justCompleted) ptRenderGrid();
    else ptBumpCardDisplay(p);
    if (ptCurrentKey === p.key && document.getElementById('pt-overlay').classList.contains('active')) {
      // Une simple mise à jour du compteur ne suffit plus lorsqu'on atteint l'objectif :
      // on redessine le détail pour faire apparaître la bannière et son animation de fin.
      if (justCompleted) ptRenderModal(p);
      else ptBumpProgressDisplay(p);
    }
  }

  // Met à jour juste le chiffre et la barre d'UNE carte dans la grille, sans toucher
  // au reste du DOM (donc sans le moindre sursaut visuel pour les autres cartes).
  // Met juste à jour les chiffres/la barre, sans le petit rebond — utilisé par le
  // rafraîchissement régulier ci-dessous, pour que l'affichage avance vraiment en
  // continu pendant qu'on regarde, sans un flash à chaque coup.
  function ptUpdateCardNumbers(p) {
    if (ptHackVisual?.key === p.key) return false;
    const card = document.querySelector(`#ptx [data-pt-open="${p.key}"]`);
    if (!card) return false;
    const count = ptCurrentCount(p);
    const pct = ptPct(p);
    const labelEl = card.querySelector('.pt-card-progress-label span:first-child');
    const pctEl = card.querySelector('.pt-card-progress-label span:last-child');
    const barEl = card.querySelector('.pt-bar-fill');
    const changed = labelEl && labelEl.textContent !== `${count.toLocaleString('fr-FR')} signatures`;
    if (labelEl) labelEl.textContent = `${count.toLocaleString('fr-FR')} signatures`;
    if (pctEl) pctEl.textContent = pct + '%';
    if (barEl) barEl.style.width = pct + '%';
    return changed;
  }
  function ptBumpCardDisplay(p) {
    const card = document.querySelector(`#ptx [data-pt-open="${p.key}"]`);
    if (!card) return;
    ptUpdateCardNumbers(p);
    card.classList.remove('pt-card-bounce');
    void card.offsetWidth;
    card.classList.add('pt-card-bounce');
  }

  // Met à jour juste le nombre et la barre affichés dans le détail (sans tout
  // redessiner), avec le petit effet — utilisé par le direct ET par une signature
  // manuelle.
  function ptUpdateModalNumbers(p) {
    if (ptHackVisual?.key === p.key) return false;
    if (ptCurrentKey !== p.key) return false;
    const count = ptCurrentCount(p);
    const complete = ptIsComplete(p);
    const pct = ptPct(p);
    const labelEl = document.querySelector('#pt-modal .pt-modal-progress-label span:first-child');
    const barEl = document.querySelector('#pt-modal .pt-modal-bar-fill');
    if (!labelEl || !barEl) return false;
    const changed = labelEl.textContent !== `${count.toLocaleString('fr-FR')} signatures`;
    labelEl.textContent = `${count.toLocaleString('fr-FR')} signatures`;
    barEl.style.width = pct + '%';
    if (complete) barEl.classList.add('complete');
    return changed;
  }
  function ptBumpProgressDisplay(p) {
    if (ptCurrentKey !== p.key) return; // la pétition affichée a changé entre-temps
    ptUpdateModalNumbers(p);
    const progressEl = document.querySelector('#pt-modal .pt-modal-progress');
    if (progressEl) { progressEl.classList.remove('pt-bar-bounce'); void progressEl.offsetWidth; progressEl.classList.add('pt-bar-bounce'); }
  }

  // Rafraîchissement régulier, indépendant des signatures "en direct" (assez rares,
  // surtout sur une pétition lente) : sans lui, l'affichage ne bougeait qu'au hasard
  // d'un tick, ce qui pouvait donner l'impression que "ça n'avance pas en live" en
  // restant sur la page, alors que le temps réel continue bien de compter en
  // coulisses. Toutes les 4 secondes suffit largement pour un rendu fluide, sans
  // faire le moindre travail inutile pendant qu'on n'est pas sur l'onglet Pétitions.
  setInterval(() => {
    if (!ptSectionVisible()) return;
    ptxRenderStats();
    document.querySelectorAll('#ptx [data-pt-open]').forEach(card => {
      const key = card.dataset.ptOpen;
      const p = PETITIONS.find(x => x.key === key);
      if (p) ptUpdateCardNumbers(p);
    });
    if (document.getElementById('pt-overlay').classList.contains('active') && ptCurrentKey) {
      const openP = PETITIONS.find(x => x.key === ptCurrentKey);
      if (openP) ptUpdateModalNumbers(openP);
    }
  }, 4000);

  /* ============================================================
     Densité d'affichage de la grille (façon galerie photo de
     téléphone) : un clic sur l'icône fait défiler 3 densités :
     3 cartes par ligne, puis 4 (réglage par défaut), puis 5 —
     mémorisées d'une visite à l'autre.
     ============================================================ */
  const PT_DENSITY_KEY = 'cannellePetitionsGridDensity';
  const PT_DENSITY_LEVELS = [
    { cols: 3 }, // grandes cartes
    { cols: 4 }, // taille par défaut
    { cols: 5 }  // petites cartes, plus nombreuses par ligne
  ];
  function ptDensityIcon(cols) {
    const gap = 3, size = 20, cell = (size - gap * (cols - 1)) / cols;
    let rects = '';
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (cell + gap) * c, y = (cell + gap) * r;
        rects += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" rx="1.5"/>`;
      }
    }
    return `<svg viewBox="0 0 ${size} ${size}" fill="currentColor" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`;
  }
  // Sur petit écran (voir la media query 560px ci-dessus), une seule colonne reste
  // forcée quel que soit le réglage choisi — le nombre de cartes par ligne n'a de
  // sens que sur un écran assez large.
  function ptApplyDensity(index) {
    const level = PT_DENSITY_LEVELS[index];
    const cols = window.innerWidth <= 560 ? '' : `repeat(${level.cols}, 1fr)`;
    document.querySelectorAll('#pt-groups .pt-grid').forEach(grid => { grid.style.gridTemplateColumns = cols; });
    const btn = document.getElementById('pt-density-btn');
    if (btn) btn.innerHTML = ptDensityIcon(level.cols);
  }
  let ptDensityIndex = 1; // 4 cartes par ligne, par défaut
  try {
    const saved = parseInt(localStorage.getItem(PT_DENSITY_KEY), 10);
    if (!isNaN(saved) && PT_DENSITY_LEVELS[saved]) ptDensityIndex = saved;
  } catch (e) { /* mémoire indisponible : réglage par défaut */ }
  ptApplyDensity(ptDensityIndex);
  window.addEventListener('resize', () => ptApplyDensity(ptDensityIndex));
  const ptDensityBtn = document.getElementById('pt-density-btn');
  if (ptDensityBtn) {
    ptDensityBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      ptDensityIndex = (ptDensityIndex + 1) % PT_DENSITY_LEVELS.length;
      ptApplyDensity(ptDensityIndex);
      try { localStorage.setItem(PT_DENSITY_KEY, String(ptDensityIndex)); } catch (e) { /* silencieux */ }
    });
  }

  /* ============================================================
     PANNEAU RÉGLAGES — un curseur par pétition pour fixer sa
     progression actuelle à la main (elle continue ensuite de
     progresser normalement à partir de là), avec un raccourci
     "Terminer" et un "Réinitialiser" pour revenir au calcul
     habituel. Pensé pour rester simple : une ligne par pétition,
     rien de plus.
     ============================================================ */

  function ptRenderSettingsPanel() {
    const modal = document.getElementById('pt-settings-modal');
    if (!modal) return;
    // Chaque palier représente une DURÉE CIBLE, la même quel que soit l'objectif de
    // la pétition (5 000 ou 100 000 votes) — la vitesse réelle est recalculée pour
    // chacune à partir de son propre objectif (voir ptSolveSpeedForDays).
    const speedTiers = [
      { label: 'Très lent (~3 mois)', value: 90 },
      { label: 'Lent (~2 mois)', value: 60 },
      { label: 'Moyen (~3 semaines)', value: 21 },
      { label: 'Rapide (~1 semaine)', value: 7 },
      { label: 'Très rapide (~2-3 jours)', value: 2.5 }
    ];
    function closestTierValue(days) {
      return speedTiers.reduce((best, t) => Math.abs(t.value - days) < Math.abs(best - days) ? t.value : best, speedTiers[0].value);
    }
    modal.innerHTML = `
      <div class="pt-settings-title">Réglages des pétitions</div>
      <div class="pt-settings-sub">Pour chaque pétition : sa progression actuelle, son objectif (nombre de votes maximum), son enthousiasme (avec des pics de rush et des creux qui arrivent automatiquement, pour un rendu naturel), et le pourcentage auquel elle doit démarrer la toute première fois que quelqu'un ouvre le site.</div>
      ${PETITIONS.map(p => {
        const pct = ptPct(p);
        const goal = ptGoalFor(p);
        const speedValue = closestTierValue(ptSpeedOverrides[p.key] != null ? ptSpeedOverrides[p.key] : p.growthPerHour);
        const fvPct = ptFirstVisitConfig[p.key] != null ? ptFirstVisitConfig[p.key] : (PT_FIRST_VISIT_FALLBACK[p.key] != null ? PT_FIRST_VISIT_FALLBACK[p.key] : 10);
        const locked = ptIsLocked(p);
        const hoursLeft = locked ? Math.max(0, Math.ceil((ptEffectiveUnlockTs(p) - Date.now()) / 3600000)) : 0;
        return `
        <div class="pt-settings-row" data-settings-row="${p.key}">
          <div class="pt-settings-row-head">
            <span class="pt-settings-row-title">${ptEscape(p.title)}</span>
            <span class="pt-settings-row-pct" data-settings-pct="${p.key}">${locked ? 'Verrouillée' : pct + '%'}</span>
          </div>

          <label class="pt-settings-label">Progression actuelle</label>
          <input type="range" class="pt-settings-slider" min="0" max="100" value="${pct}" data-settings-slider="${p.key}">
          <div class="pt-settings-row-actions">
            <button class="pt-settings-mini-btn pt-settings-finish" data-settings-finish="${p.key}">Marquer comme terminée</button>
            <button class="pt-settings-mini-btn" data-settings-reset="${p.key}">Réinitialiser</button>
          </div>

          <div class="pt-settings-fields">
            <div class="pt-settings-field">
              <label class="pt-settings-label">Objectif (votes max)</label>
              <input type="number" min="1" class="pt-settings-number" value="${goal}" data-settings-goal="${p.key}">
            </div>
            <div class="pt-settings-field">
              <label class="pt-settings-label">Enthousiasme</label>
              <select class="pt-settings-number" data-settings-speed="${p.key}">
                ${speedTiers.map(t => `<option value="${t.value}" ${t.value === speedValue ? 'selected' : ''}>${t.label}</option>`).join('')}
              </select>
            </div>
            <div class="pt-settings-field">
              <label class="pt-settings-label">% de départ à la 1ère visite</label>
              <input type="number" min="0" max="100" class="pt-settings-number" value="${fvPct}" data-settings-fv="${p.key}">
            </div>
          </div>

          <label class="pt-settings-label">Verrouillée avec un compte à rebours (grisée, titre seul visible)</label>
          <div class="pt-settings-fields" style="grid-template-columns: 1fr auto;">
            <input type="number" min="0" class="pt-settings-number" value="${hoursLeft}" placeholder="0 = pas verrouillée" data-settings-lock="${p.key}">
            <button class="pt-settings-mini-btn" data-settings-lock-apply="${p.key}">Appliquer (heures)</button>
          </div>
        </div>`;
      }).join('')}
      <div class="pt-settings-close-row"><button class="pt-settings-mini-btn" id="pt-settings-close">Fermer</button></div>
    `;

    function applyPct(key, pct) {
      ptPctOverrides[key] = { pct, setAt: Date.now() };
      ptSavePctOverrides();
      ptRenderGrid();
      const label = modal.querySelector(`[data-settings-pct="${key}"]`);
      if (label) label.textContent = pct + '%';
    }

    modal.querySelectorAll('[data-settings-slider]').forEach(slider => {
      const key = slider.dataset.settingsSlider;
      slider.addEventListener('input', () => {
        const label = modal.querySelector(`[data-settings-pct="${key}"]`);
        if (label) label.textContent = slider.value + '%';
      });
      slider.addEventListener('change', () => applyPct(key, parseInt(slider.value, 10)));
    });
    modal.querySelectorAll('[data-settings-finish]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.settingsFinish;
        const slider = modal.querySelector(`[data-settings-slider="${key}"]`);
        if (slider) slider.value = 100;
        applyPct(key, 100);
      });
    });
    modal.querySelectorAll('[data-settings-reset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.settingsReset;
        delete ptPctOverrides[key];
        ptSavePctOverrides();
        ptRenderGrid();
        const p = PETITIONS.find(x => x.key === key);
        const pct = p ? ptPct(p) : 0;
        const slider = modal.querySelector(`[data-settings-slider="${key}"]`);
        const label = modal.querySelector(`[data-settings-pct="${key}"]`);
        if (slider) slider.value = pct;
        if (label) label.textContent = pct + '%';
      });
    });
    modal.querySelectorAll('[data-settings-goal]').forEach(input => {
      input.addEventListener('change', () => {
        const key = input.dataset.settingsGoal;
        const val = Math.max(1, parseInt(input.value, 10) || 1);
        ptGoalOverrides[key] = val;
        ptSaveGoalOverrides();
        ptRenderGrid();
        const label = modal.querySelector(`[data-settings-pct="${key}"]`);
        const p = PETITIONS.find(x => x.key === key);
        if (label && p) label.textContent = ptPct(p) + '%';
      });
    });
    modal.querySelectorAll('[data-settings-speed]').forEach(input => {
      input.addEventListener('change', () => {
        const key = input.dataset.settingsSpeed;
        const val = Math.max(0, parseFloat(input.value) || 0);
        ptSpeedOverrides[key] = val;
        ptSaveSpeedOverrides();
        ptRenderGrid();
      });
    });
    modal.querySelectorAll('[data-settings-fv]').forEach(input => {
      input.addEventListener('change', () => {
        const key = input.dataset.settingsFv;
        const val = Math.max(0, Math.min(100, parseInt(input.value, 10) || 0));
        ptFirstVisitConfig[key] = val;
        ptSaveFirstVisitConfig();
      });
    });
    modal.querySelectorAll('[data-settings-lock-apply]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.settingsLockApply;
        const input = modal.querySelector(`[data-settings-lock="${key}"]`);
        const hours = Math.max(0, parseFloat(input.value) || 0);
        if (hours > 0) {
          ptUnlockOverrides[key] = Date.now() + hours * 3600000;
        } else {
          delete ptUnlockOverrides[key]; // 0 heure = déverrouillée tout de suite
        }
        ptSaveUnlockOverrides();
        ptRenderGrid();
        ptRenderSettingsPanel();
      });
    });
    document.getElementById('pt-settings-close').addEventListener('click', () => {
      document.getElementById('pt-settings-overlay').classList.remove('active');
    });
  }

  const ptSettingsBtn = document.getElementById('pt-settings-btn');
  if (ptSettingsBtn) {
    ptSettingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      ptRenderSettingsPanel();
      document.getElementById('pt-settings-overlay').classList.add('active');
    });
  }
  const ptSettingsOverlay = document.getElementById('pt-settings-overlay');
  if (ptSettingsOverlay) {
    ptSettingsOverlay.addEventListener('click', e => { if (e.target === ptSettingsOverlay) ptSettingsOverlay.classList.remove('active'); });
  }

  /* ============================================================
     10. INITIALISATION
     ============================================================ */

  // À la toute première visite jamais faite sur ce navigateur : chaque pétition
  // démarre au pourcentage réglé à l'avance dans le panneau (section "Première
  // visite"). Toute pétition non personnalisée retombe sur une valeur par défaut
  // sensée, pour que le site ait déjà l'air vivant même sans réglage préalable.
  const PT_FIRST_VISIT_FALLBACK = {
    'nuggets-gratuits': 100,
    'candidature-presidentielle': 45,
    'prison-abandon': 60,
    'amour-sucre-saison-2': 30,
    'plus-grand-chihuahua': 20,
    'plus-rapide-chihuahua': 25,
    'investisseur-mysterieux': 50,
    'carte-clash-royale': 15,
    'canari-disparu': 5,
    'recherche-sopk': 70,
    'enquete-snow-tenerife': 92
  };
  (function ptApplyFirstVisitDefaults() {
    let done = false;
    try { done = localStorage.getItem(PT_FIRST_VISIT_KEY) === '1'; } catch (e) { /* stockage indisponible */ }
    if (done) return;
    const now = Date.now();
    PETITIONS.forEach(p => {
      if (p.key === 'amour-sucre-saison-2' && ptFirstVisitConfig[p.key] == null) return; // lancée au jour 0, part de zéro
      const pct = ptFirstVisitConfig[p.key] != null ? ptFirstVisitConfig[p.key] : (PT_FIRST_VISIT_FALLBACK[p.key] != null ? PT_FIRST_VISIT_FALLBACK[p.key] : 10);
      ptPctOverrides[p.key] = { pct, setAt: now };
    });
    ptSavePctOverrides();
    try { localStorage.setItem(PT_FIRST_VISIT_KEY, '1'); } catch (e) { /* silencieux */ }
  })();

  ptRenderGrid();
  ptApplyDensity(ptDensityIndex);
  PETITIONS.forEach(p => { if (!ptIsComplete(p)) ptScheduleLiveTick(p); });
  // messages.js se charge APRÈS petition.js dans la page : un appel direct ici
  // arriverait trop tôt pour que window.cannelleScheduleDelayedMessage existe
  // déjà. Le setTimeout(0) reporte l'appel juste après le chargement complet
  // de tous les scripts de la page, une fois messages.js bien disponible.
  setTimeout(ptCheckExamRetakeCompletion, 0);

  // Pont réservé au mode créateur : il lit les vraies pétitions planifiées et peut en
  // publier une maintenant. Toutes ses progressions propres sont remises à zéro afin
  // que la phase d'engouement démarre réellement au moment du clic.

  function ptCheckEditorialCompletion() {
    const ce=window.CannelleEditorial;
    if(!ce||ce.completionRecorded())return;
    const p=PETITIONS.find(p=>p.key==='remboursement-livre');
    if(!p||ptIsLocked(p)||!ptIsComplete(p))return;
    let completion=Date.now();
    const start=ptEffectiveUnlockTs(p),goal=ptGoalFor(p),speed=ptSpeedFor(p)*0.5;
    const override=ptPctOverrides[p.key];
    if(override && override.pct>=100)completion=override.setAt;
    else if(!override && Math.floor(ptIntegratedGrowth(p.key,start,completion,speed))>=goal){
      let low=start,high=completion;
      while(high-low>1000){const mid=Math.floor((low+high)/2);if(Math.floor(ptIntegratedGrowth(p.key,start,mid,speed))>=goal)high=mid;else low=mid;}
      completion=high;
    }
    ce.recordCompletion(true,completion);
  }
  function ptSyncEditorial() {
    if (ptEditorialRefundAt() && !PETITIONS.some(p => p.key === 'remboursement-livre')) {
      PETITIONS.push(PETITIONS_ALL.find(p => p.key === 'remboursement-livre'));
    }
    ptRenderGrid();
  }
  window.addEventListener('cannelle:editorial-updated', ptSyncEditorial);
  setInterval(ptCheckEditorialCompletion,30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)ptSyncEditorial();});
  window.cannelleOpenPetition = function (key) {
    ptSyncEditorial();
    const p = PETITIONS.find(p => p.key === key);
    if (!p || ptIsLocked(p)) return false;
    window.navigateTo?.('petition');
    ptOpenDetail(key);
    return true;
  };
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-petition-source]');
    if (!button) return;
    ptCloseDetail();
    window.cannelleOpenBlogArticle?.(button.dataset.petitionSource);
  });

  window.cannelleGetScheduledPetitions = function () {
    return PETITIONS.filter(p => !!p.unlockDate).map(p => ({
      key: p.key,
      title: p.title,
      scheduledAt: new Date(p.unlockDate).getTime(),
      effectiveAt: ptEffectiveUnlockTs(p),
      forced: Number(ptUnlockOverrides[p.key] || 0) > 0,
      locked: ptIsLocked(p)
    }));
  };
  window.cannelleUnlockPetitionNow = function (key) {
    const p = PETITIONS.find(item => item.key === key && !!item.unlockDate);
    if (!p) return false;
    ptUnlockOverrides[key] = Date.now();
    ptSaveUnlockOverrides();
    ptSigned = ptSigned.filter(item => item !== key);
    ptShared = ptShared.filter(item => item !== key);
    delete ptExtraAccounts[key];
    const hackData = ptReadHackData(); delete hackData.totals[key]; ptWriteHackData(hackData);
    delete ptUserComments[key];
    delete ptLiveTicks[key];
    ptSaveSigned();
    ptSaveShared();
    ptSaveAccounts();
    ptSaveUserComments();
    ptSaveLiveTicks();
    return true;
  };

  // Pont pour les mini-jeux (ex. amour-sucre-2.js), sans dépendance directe :
  // true seulement si la pétition existe, est ouverte ET a atteint son objectif.
  // Pour la pastille de la Mairie : pétitions ouvertes que Kira n'a pas encore signées.
  window.cannelleOpenUnsignedPetitions = function () {
    try { return PETITIONS.filter(p => !ptIsLocked(p) && !ptIsComplete(p) && !ptIsSigned(p.key)).map(p => p.key); } catch (e) { return []; }
  };
  window.cannelleIsPetitionComplete = function (key) {
    const p = PETITIONS.find(item => item.key === key);
    if (!p) return false;
    return !ptIsLocked(p) && ptIsComplete(p);
  };

  // Pont pour ticker.js, sans dépendance directe. Ne renvoie que les pétitions
  // disponibles (ni verrouillées, ni déjà complètes), triées par écart le plus faible.
  window.cannelleGetPetitionsNearComplete = function (maxRemaining) {
    maxRemaining = maxRemaining || 5;
    return PETITIONS
      .filter(p => !ptIsLocked(p) && !ptIsComplete(p))
      .map(p => ({ title: p.title, remaining: ptGoalFor(p) - ptCurrentCount(p) }))
      .filter(p => p.remaining <= maxRemaining)
      .sort((a, b) => a.remaining - b.remaining);
  };

})();
