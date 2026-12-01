/* ============================================================
   CANNELLE WORLD — RÉSEAU SOCIAL DE CANNELLE
   Fichier 100% autonome : construit entièrement la section
   #reseau. index.html et style.css n'ont jamais besoin d'être
   modifiés au-delà de la ligne <script> et de la coquille vide
   de la section (déjà en place).

   ------------------------------------------------------------
   DESIGN « RÉSEAU » : l'onglet a l'apparence d'une vraie
   application sociale — navigation à gauche, profil (story,
   « suivi par », activité), onglets Publications / Grille /
   Enregistrés, fil façon application (double-clic pour liker,
   « Aimé par… », aperçu des commentaires, enregistrer), recherche,
   suggestions à droite. Aucun contenu n'est inventé : tout est
   dérivé des publications et commentaires scénarisés existants.

   ARCHITECTURE (pensée pour ne jamais dupliquer de code par type
   de publication) :
   - UN SEUL moteur de rendu, rsRenderPost(post), qui gère le
     "cadre" commun à toute publication (avatar, nom, badge
     certifié, date, barre like/commenter/partager, section
     commentaires) — seul le bloc central change selon post.type
     ('texte' | 'photo' | 'sondage' | 'video').
   - Les likes de chaque publication ET de chaque commentaire
     progressent tout seuls, au même principe que les signatures
     de pétitions (voir petition.js/ptScheduleLiveTick) : un
     nombre de départ, un taux de croissance par heure, un délai
     aléatoire entre deux incréments.
   - Les commentateurs sont un noyau FIXE de personnages
     récurrents (RS_COMMENTERS) plutôt que des noms générés à la
     volée, pour donner l'impression d'une vraie petite
     communauté qui suit Cannelle.

   ------------------------------------------------------------
   AJOUTER UNE PUBLICATION : rajoute un objet dans RS_POSTS plus
   bas, avec une clé unique. Rien d'autre à toucher pour un post
   "normal" (visible tout de suite).

   PUBLICATIONS RÉACTIVES (déclenchées par un événement du site,
   ex. une pétition qui se termine) : rien à faire à la main pour
   celles-ci, seulement les régler une fois qu'un autre fichier
   appelle l'API ci-dessous, voir RS_REACTIVE_QUEUE_KEY plus bas.
   ============================================================ */

(function () {
  'use strict';

  const RS_IMG_DIR = 'images/reseau/';

  const RS_PROFILE = {
    name: 'Cannelle',
    handle: '@cannelle.world',
    // Les dix photos sont remplacées automatiquement selon le nombre de jours
    // écoulés depuis la première visite.
    avatarSchedule: [
      { day: 0, file: 'avatar-cannelle-01.webp' },
      { day: 29, file: 'avatar-cannelle-02.png' },
      { day: 68, file: 'avatar-cannelle-03.png' },
      { day: 110, file: 'avatar-cannelle-04.png' },
      { day: 151, file: 'avatar-cannelle-05.png' },
      { day: 196, file: 'avatar-cannelle-06.png' },
      { day: 235, file: 'avatar-cannelle-07.png' },
      { day: 279, file: 'avatar-cannelle-08.png' },
      { day: 323, file: 'avatar-cannelle-09.png' },
      { day: 360, file: 'avatar-cannelle-10.png' }
    ],
    bio: "Chihuahua. Star locale. Ancien président (officieux). 34 km/h de pointe.",
    baseFollowers: 18400,
    // Croissance de fond discrète. L'essentiel des nouveaux abonnés vient des posts.
    followersGrowthPerMonth: 0.0035
  };

  const RS_SIMULATION = {
    version: 30,
    horizonDays: 365,
    feedPageSize: 24,
    maxGeneratedCommentsPerPost: 70,
    archetypes: {
      // Réglé le 24 nov. : un compte d'environ 20 000 abonnés très suivi tourne autour de 4 à 8 % de j'aime par
      // publication, et le nombre de j'aime doit rester en rapport avec le nombre de commentaires réellement écrits.
      quiet:        { likeRate: [0.024, 0.040], commentPerLike: [0.006, 0.013], followerBoost: [1, 5] },
      standard:     { likeRate: [0.045, 0.078], commentPerLike: [0.010, 0.022], followerBoost: [3, 12] },
      question:     { likeRate: [0.042, 0.070], commentPerLike: [0.040, 0.080], followerBoost: [6, 20] },
      announcement: { likeRate: [0.062, 0.095], commentPerLike: [0.025, 0.050], followerBoost: [15, 45] },
      viral:        { likeRate: [0.140, 0.210], commentPerLike: [0.018, 0.038], followerBoost: [80, 220] }
    }
  };

  /* ============================================================
     1. LE NOYAU DE COMMENTATEURS RÉCURRENTS
     Toujours les mêmes personnes qui reviennent commenter — comme
     une vraie petite communauté, pas des noms générés au hasard.
     ============================================================ */

  const RS_FIRST_NAMES = [
    'Léa', 'Yanis', 'Odile', 'Thibault', 'Marina', 'Karim', 'Solène', 'Hugo', 'Inès', 'Damien',
    'Sarah', 'Mehdi', 'Camille', 'Nolan', 'Nora', 'Lucas', 'Amélie', 'Samir', 'Chloé', 'Rayan',
    'Jade', 'Thomas', 'Lina', 'Maxime', 'Mélissa', 'Nassim', 'Clara', 'Enzo', 'Imane', 'Arthur',
    'Louise', 'Sofiane', 'Élodie', 'Gabriel', 'Maya', 'Walid', 'Manon', 'Noah', 'Sabrina', 'Julien',
    'Anaïs', 'Ilyes', 'Zoé', 'Alexandre', 'Myriam', 'Mathis', 'Amina', 'Victor', 'Célia', 'Adel'
  ];
  const RS_LAST_NAMES = [
    'Fontaine', 'Belkacem', 'Carpentier', 'Roussel', 'Tesson', 'Zeroual', 'Brasseur', 'Pelletier', 'Kaddour', 'Roy',
    'Lefèvre', 'Bensaïd', 'Moreau', 'Diallo', 'Mercier', 'Benali', 'Garnier', 'Aït Ali', 'Chevalier', 'Mansouri',
    'Lambert', 'Bouaziz', 'Dupont', 'Meunier', 'Amrani', 'Legrand', 'Benkacem', 'Robin', 'Cherif', 'Martinez',
    'Da Silva', 'Brahimi', 'Colin', 'Ferreira', 'Touati', 'Marchand', 'Haddad', 'Barbier', 'Saidi', 'François',
    'Lopez', 'Boulanger', 'Messaoudi', 'Renard', 'Abbassi', 'Perrin', 'Rahmani', 'Schmitt', 'Ouali', 'Caron'
  ];
  const RS_EN_FIRST_NAMES = ['Emma', 'Jack', 'Olivia', 'Noah', 'Mia', 'Leo', 'Sophie', 'Ethan', 'Chloe', 'Ben', 'Lucy', 'Theo', 'Ava', 'Liam', 'Grace', 'Mason'];
  const RS_EN_LAST_NAMES = ['Walker', 'Taylor', 'Brown', 'Wilson', 'Clark', 'Hall', 'Lewis', 'Young', 'King', 'Scott', 'Baker', 'Hill'];
  const RS_ES_FIRST_NAMES = ['Lucía', 'Mateo', 'Sofía', 'Diego', 'Valeria', 'Hugo', 'Alba', 'Marco', 'Elena', 'Pablo'];
  const RS_ES_LAST_NAMES = ['García', 'Martínez', 'López', 'Sánchez', 'Romero', 'Torres', 'Navarro', 'Ruiz', 'Vega', 'Castro'];
  const RS_COMMENTER_COLORS = ['#C97B3D', '#5A8B4A', '#8B5A2B', '#4D96FF', '#B37FD1', '#D29B25', '#E86A6A', '#397D8C'];
  const RS_COMMENTER_PERSONAS = [
    { key: 'supporter', bio: 'Toujours dans les premiers soutiens de Cannelle.' },
    { key: 'skeptic', bio: 'Demande souvent des preuves avant de valider.' },
    { key: 'shelby', bio: 'Suit aussi Shelby et réclame régulièrement sa version.' },
    { key: 'foodie', bio: 'Principalement présent pour les débats culinaires.' },
    { key: 'nap', bio: 'Spécialiste autoproclamé des siestes.' },
    { key: 'observer', bio: 'Remarque les petits détails dans chaque publication.' },
    { key: 'nostalgic', bio: 'Collectionne les souvenirs et anciennes photos.' },
    { key: 'meme', bio: 'Transforme presque tout en plaisanterie.' },
    { key: 'storyteller', bio: 'Compare souvent Cannelle à son propre chien.' },
    { key: 'questioner', bio: 'Pose toujours une question supplémentaire.' }
  ];

  const RS_NAME_PAIR_CURSOR = { fr: 0, en: 0, es: 0 };

  function rsHandleSlug(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  // Des identifiants comme on en voit vraiment : points, tirets bas, chiffres, initiales… jamais deux fois le même.
  const RS_HANDLES_PRIS = {};
  function rsCommenterHandle(firstName, lastName, index, language) {
    const first = rsHandleSlug(firstName);
    const last = rsHandleSlug(lastName);
    const chiffres = ['94', '95', '96', '97', '98', '99', '00', '01', '02', '03', '04', '59', '69', '75', '13', '31', '7', '22'][(index * 7 + 3) % 18];
    const formes = [
      first + '.' + last,
      first + '_' + last,
      first + last + chiffres,
      first + '.' + last.charAt(0) + '_',
      first + '_' + last.slice(0, 3),
      last + '.' + first,
      first + chiffres,
      '_' + first + last.charAt(0) + '_',
      first.slice(0, 3) + '.' + last,
      first + '.' + last + '_',
      first + last.slice(0, 2) + chiffres,
      first + '.' + last
    ];
    let handle = formes[(index * 5 + Math.floor(index / 12)) % formes.length];
    if (RS_HANDLES_PRIS[handle]) handle = first + '.' + last;
    if (RS_HANDLES_PRIS[handle]) handle = first + '_' + last + chiffres;
    let n = 2; while (RS_HANDLES_PRIS[handle]) { handle = first + '.' + last + n; n++; }
    RS_HANDLES_PRIS[handle] = true;
    return '@' + handle;
  }

  // 500 identités distinctes et stables, générées une seule fois au chargement.
  const RS_COMMENTERS = Array.from({ length: 500 }, (_, index) => {
    const languageRoll = (index * 37) % 100;
    const language = languageRoll < 60 ? 'fr' : languageRoll < 95 ? 'en' : languageRoll < 98 ? 'es' : 'mix';
    const mixedUsesEnglishName = language === 'mix' && index % 2 === 0;
    const firstNames = language === 'fr' || (language === 'mix' && !mixedUsesEnglishName) ? RS_FIRST_NAMES : language === 'en' || mixedUsesEnglishName ? RS_EN_FIRST_NAMES : RS_ES_FIRST_NAMES;
    const lastNames = language === 'fr' || (language === 'mix' && !mixedUsesEnglishName) ? RS_LAST_NAMES : language === 'en' || mixedUsesEnglishName ? RS_EN_LAST_NAMES : RS_ES_LAST_NAMES;
    const nameFamily = language === 'es' ? 'es' : (language === 'en' || mixedUsesEnglishName ? 'en' : 'fr');
    const pairIndex = RS_NAME_PAIR_CURSOR[nameFamily]++;
    const firstName = firstNames[pairIndex % firstNames.length];
    // Noms de famille bien mélangés : sans ça, les cinquante premiers commentateurs portaient tous le même nom.
    const lastName = lastNames[(pairIndex * 7 + Math.floor(pairIndex / firstNames.length)) % lastNames.length];
    const persona = RS_COMMENTER_PERSONAS[(index * 7 + Math.floor(index / 11)) % RS_COMMENTER_PERSONAS.length];
    return {
      name: firstName + ' ' + lastName,
      initials: firstName.charAt(0) + lastName.charAt(0),
      color: RS_COMMENTER_COLORS[index % RS_COMMENTER_COLORS.length],
      handle: rsCommenterHandle(firstName, lastName, index, language),
      followers: 35 + ((index * 47) % 4800),
      posts: 2 + ((index * 13) % 86),
      language: language,
      persona: persona.key,
      bio: persona.bio,
      activityLevel: 0.45 + ((index * 29) % 56) / 100
    };
  });
  const RS_COMMENTER_INDEXES_BY_LANGUAGE = RS_COMMENTERS.reduce((groups, commenter, index) => {
    if (!groups[commenter.language]) groups[commenter.language] = [];
    groups[commenter.language].push(index);
    return groups;
  }, {});
  // Compteur continu utilisé uniquement pendant la préparation du calendrier.
  // Il répartit réellement les langues sur l'ensemble des commentaires planifiés.
  let RS_PLANNED_COMMENT_SERIAL = 0;

  function rsCommenter(seed) {
    return RS_COMMENTERS[seed % RS_COMMENTERS.length];
  }

  /* ============================================================
     2. LES PUBLICATIONS
     Le bloc "content" change de forme selon le type ; tout le
     reste (likes, commentaires) suit toujours la même structure.
     ============================================================ */

  // Les publications éditoriales sont toutes relatives à la première visite.
  // Aucune publication n'est antidatée : la première apparaît à l'instant où
  // la personne découvre le site, puis le calendrier démarre réellement.
  // Posts à date fixe (événement de Noël et Nouvel An).
  const RS_POSTS = [
    {
      key: 'noel-pull-cannelle', type: 'photo', topic: 'noel', engagementType: 'viral',
      img: 'cannelle-pull-noel.webp', date: '2026-12-25T10:00:00',
      text: "Joyeux Noël à tous 🎄\n\nJ'ai reçu un pull. Je l'ai accepté. Ne me posez pas de questions.",
      commentDiscoveryEnabled: false,
      performance: { archetype: 'viral', audience: 21400, finalLikes: 5240, finalComments: 20, followerBoost: 190 }
    },
    {
      key: 'nouvel-an-resolutions', type: 'photo', topic: 'nouvel-an', engagementType: 'question',
      img: 'cannelle-nouvel-an.webp', date: '2027-01-01T11:00:00',
      text: "Mes bonnes résolutions pour cette année :\n\n1. Manger moins de nuggets.\n2. Arrêter de voler la place de Shelby sur le canapé.\n3. Être sage.\n\nNon, je rigole. Bonne année 🎆",
      commentDiscoveryEnabled: false,
      performance: { archetype: 'viral', audience: 20800, finalLikes: 4370, finalComments: 19, followerBoost: 140 }
    }
  ];
  // Mode créateur « tout voir » : tous les posts s'affichent, même ceux à venir.
  const RS_PREVIEW_ALL = (() => { try { return localStorage.getItem('cannelleCreatorPreviewAll') === '1'; } catch (e) { return false; } })();

  /* ============================================================
     PROGRAMMATION DES PUBLICATIONS

     - mode "first_visit" : délai calculé depuis la toute première
       visite de cette personne (delayMinutes / delayHours / delayDays).
     - mode "absolute" : date et heure exactes dans "at".
     - enabled: false permet de préparer un post sans le publier.

     Tu peux copier un objet, changer son texte, son type et son horaire.
     ============================================================ */

  const RS_EDITORIAL_THEMES = [
    {
      topic: 'sleep',
      starts: [
        "J'avais prévu une petite sieste.", "Je me suis glissé sous la couette pour réfléchir.",
        "Le réveil a sonné, mais je n'étais pas concerné.", "J'ai testé le canapé toute la matinée.",
        "Aujourd'hui, j'ai protégé mon plaid.", "Je viens d'ouvrir un œil."
      ],
      ends: [
        "Trois heures ont passé, le repos était manifestement nécessaire.", "Je vous répondrai après la prochaine.",
        "Dormir demande une vraie discipline.", "La place la plus chaude reste sous ma responsabilité.",
        "J'ai déjà besoin de récupérer de ce réveil.", "Merci de parler moins fort dans les commentaires."
      ],
      image: "Cannelle endormi ou à moitié réveillé, installé confortablement sous une couette ou sur un canapé"
    },
    {
      topic: 'food',
      starts: [
        "J'ai entendu le mot nuggets depuis l'autre bout de la maison.", "On a essayé de me présenter des croquettes.",
        "Une crêpe est entrée dans mon champ de vision.", "J'ai inspecté la cuisine par simple professionnalisme.",
        "Mon repas avait exactement trois minutes de retard.", "On m'a demandé de varier mon alimentation."
      ],
      ends: [
        "J'étais sur place avant la fin de la phrase.", "J'ai quitté la réunion immédiatement.",
        "Je préfère rester fidèle à mes principes.", "Le contrôle qualité a nécessité une deuxième portion.",
        "Je pardonne, mais je garde une trace écrite.", "Nuggets et crêpes constituent déjà deux catégories."
      ],
      image: "Cannelle face à une assiette de nuggets ou une crêpe, regard très concentré et gourmand"
    },
    {
      topic: 'walk',
      starts: [
        "Promenade terminée : j'ai reniflé chaque centimètre disponible.", "Je connaissais le chemin, j'ai juste choisi un détour.",
        "On m'a dit d'avancer pendant que je lisais une odeur importante.", "J'ai couru très vite puis fait comme si de rien n'était.",
        "Je suis sorti pour prendre l'air.", "J'ai retrouvé le chemin du retour sans aucune assistance."
      ],
      ends: [
        "L'enquête olfactive reprendra demain.", "Mon sens de l'orientation reste irréprochable.",
        "Certaines informations ne peuvent pas être ignorées.", "Le record n'était pas officiellement chronométré.",
        "J'ai surtout pris le temps de tout renifler.", "Je savais évidemment où j'allais."
      ],
      image: "Cannelle en promenade, truffe près du sol, allure vive, décor de rue ou de parc réaliste"
    },
    {
      topic: 'shelby',
      starts: [
        "Shelby m'a regardé depuis son territoire.", "J'ai croisé Shelby à distance diplomatique.",
        "La doyenne du quartier a encore donné son avis sans qu'on lui demande.", "Shelby affirme qu'elle était là avant moi.",
        "Un sommet de paix a été proposé.", "Le cessez-le-feu avec Shelby tient toujours."
      ],
      ends: [
        "Je considère cela comme une provocation modérée.", "Aucun accord n'a été signé.",
        "Je respecte son ancienneté, de très loin.", "La jeunesse a quand même l'avantage de la vitesse.",
        "J'ai demandé la présence de mes avocats.", "Nous ne nous sommes pas parlé, donc tout va bien."
      ],
      image: "Cannelle et Shelby se regardant à distance avec une rivalité comique, sans agressivité"
    },
    {
      topic: 'siren',
      starts: [
        "Une sirène est passée et j'ai dû rejoindre la chorale.", "J'ai encore répondu aux pompiers.",
        "Dès qu'une sirène retentit, mon côté loup prend le service.", "On m'a demandé pourquoi je hurlais avec les ambulances.",
        "La ville a lancé une sirène juste pour vérifier ma voix.", "J'ai assuré l'accompagnement vocal d'un véhicule prioritaire."
      ],
      ends: [
        "Ils avaient clairement besoin d'un deuxième chanteur.", "Je fournis ce service gratuitement au quartier.",
        "Six kilos de chihuahua, mais une âme de loup.", "Je ne hurle pas, je synchronise.",
        "Le concert a duré exactement jusqu'au prochain virage.", "Aucune répétition n'avait été nécessaire."
      ],
      image: "Cannelle museau levé en train de faire le loup pendant qu'une sirène passe au loin"
    },
    {
      topic: 'toys',
      starts: [
        "Mon jouet a demandé un combat revanche.", "J'ai effectué une prise de catch parfaitement réglementaire.",
        "Le nouveau jouet semblait beaucoup trop confiant.", "J'ai mâché mon jouet pour vérifier sa solidité.",
        "Le match contre la peluche vient de se terminer.", "On prétend que mes jouets ne sont pas comestibles."
      ],
      ends: [
        "Il a encore perdu.", "Le ralenti confirme ma victoire.", "Il connaît désormais sa place.",
        "Le contrôle qualité se poursuivra cette nuit.", "Je reste champion toutes catégories.",
        "Je préfère mener mes propres recherches."
      ],
      image: "Cannelle jouant avec une peluche et lui faisant une prise de catch comique"
    },
    {
      topic: 'ego',
      starts: [
        "On m'a encore reconnu pendant ma sortie.", "Je ne cherche pas l'attention, elle vient naturellement.",
        "J'ai regardé mon reflet quelques secondes.", "Mon niveau de charisme reste stable.",
        "Je comprends que ma présence puisse impressionner.", "Aujourd'hui encore, je suis resté très humble."
      ],
      ends: [
        "J'ai accepté la situation avec beaucoup de modestie.", "C'est le poids de la célébrité.",
        "Le miroir avait l'air satisfait.", "Les chiffres seront publiés prochainement.",
        "Vous pouvez respirer normalement.", "Je n'en parlerai que dans trois publications."
      ],
      image: "Portrait de Cannelle très fier, posture de star, lumière naturelle et expression assurée"
    },
    {
      topic: 'fear',
      starts: [
        "J'ai vu un grand chien au loin.", "Un sac a bougé tout seul avec le vent.",
        "J'ai aboyé sur un bruit que personne d'autre n'avait entendu.", "J'ai effectué un repli stratégique derrière des jambes.",
        "Quelque chose a bougé dans le couloir.", "Je n'ai pas eu peur."
      ],
      ends: [
        "J'ai préféré lui laisser une chance de partir.", "La menace a été surveillée depuis une position sûre.",
        "La maison peut me remercier.", "Un bon chef sait préserver ses forces.",
        "Après vérification, c'était un vêtement.", "J'ai simplement reculé très rapidement."
      ],
      image: "Cannelle prudent, caché à moitié derrière un meuble ou des jambes, expression curieuse et méfiante"
    },
    {
      topic: 'president',
      starts: [
        "J'ai autrefois dirigé les États-Unis avec beaucoup de sérieux.", "Mon ancien mandat présidentiel m'a appris beaucoup de choses.",
        "On me demande encore si la Maison-Blanche me manque.", "J'ai retrouvé une archive de ma présidence.",
        "Je publie aujourd'hui un communiqué d'ancien président.", "Certains contestent encore mon passage à la présidence."
      ],
      ends: [
        "Les réunions après la sieste sont toujours plus efficaces.", "Il ne faut jamais négocier sans nuggets.",
        "Le canapé actuel est beaucoup plus confortable.", "Les dossiers sensibles resteront sous la couette.",
        "La nation peut rester calme.", "Les archives sont pourtant très claires."
      ],
      image: "Parodie réaliste de Cannelle en ancien président américain, décor officiel mais ton humoristique"
    },
    {
      topic: 'smell',
      starts: [
        "Une odeur étrange a traversé le salon.", "Tout le monde m'a regardé après un bruit discret.",
        "J'ai changé de place juste après un incident olfactif.", "On a ouvert une fenêtre sans donner d'explication.",
        "Je nie toute implication dans l'odeur actuelle.", "Un événement gazeux totalement indépendant de ma volonté s'est produit."
      ],
      ends: [
        "L'enquête manque encore de preuves.", "La présomption d'innocence existe.",
        "Ce départ rapide ne constitue pas un aveu.", "La ventilation était de toute façon nécessaire.",
        "Je demande une analyse contradictoire.", "Le dossier est désormais classé secret."
      ],
      image: "Cannelle quittant innocemment un canapé tandis que des personnes réagissent à une mauvaise odeur, scène comique"
    },
    {
      topic: 'home',
      starts: [
        "J'ai choisi la meilleure place de la maison.", "Le canapé est de nouveau sous mon administration.",
        "J'ai surveillé tout le couloir sans quitter mon coussin.", "Le facteur est venu sans rendez-vous.",
        "J'ai déplacé mon plaid de vingt centimètres.", "J'ai fait le tour de la maison pour vérifier mon territoire."
      ],
      ends: [
        "Personne ne semblait surpris.", "La gestion reste excellente.", "C'est ce qu'on appelle être efficace.",
        "Le règlement intérieur reste très clair.", "Le confort a immédiatement augmenté.",
        "Tout était à sa place, surtout moi."
      ],
      image: "Cannelle installé chez lui comme s'il était propriétaire des lieux, ambiance naturelle et chaleureuse"
    },
    {
      topic: 'memory',
      starts: [
        "Moi quand j'étais bébé :", "Photo souvenir de mes premiers mois :", "J'ai retrouvé cette photo de moi tout petit :",
        "Archive officielle du bébé que j'étais :", "Avant les records de vitesse, il y avait déjà ce regard :", "Petit retour à l'époque où mes oreilles hésitaient encore :"
      ],
      ends: [
        "j'avais déjà compris comment obtenir ce que je voulais.", "la célébrité était manifestement inévitable.",
        "je prenais déjà les siestes très au sérieux.", "six kilos plus tard, le regard n'a pas changé.",
        "personne ne pouvait encore mesurer mon potentiel.", "je préparais déjà ma carrière."
      ],
      image: "Cannelle bébé chihuahua couleur cannelle, très petit, photo souvenir familiale réaliste"
    },
    {
      topic: 'rox',
      starts: [
        "Petite pensée pour Rox, qu'on appelle aussi la Biscotte.", "Mon frère Rox habite tout près, même si on se voit rarement.",
        "J'ai repensé à la Biscotte aujourd'hui.", "Les histoires entre frères sont parfois compliquées.",
        "Rox et moi avons beaucoup de souvenirs, certains resteront privés.", "Je ne parle pas souvent de mon frère."
      ],
      ends: [
        "J'espère simplement qu'il va bien.", "La distance n'empêche pas de penser à lui.",
        "Je garde quand même un œil sur lui.", "Je n'en dirai pas davantage, merci de respecter le dossier.",
        "Il comprendra très bien pourquoi.", "Aujourd'hui, je voulais juste lui envoyer une pensée."
      ],
      image: "Cannelle regardant au loin ou ancienne photo sobre avec son frère Rox, ambiance tendre sans dramatisation"
    },
    {
      topic: 'birthday',
      starts: [
        "Le 28 août approche, vous pouvez commencer à vous organiser.", "Aujourd'hui c'est mon anniversaire.",
        "Je rappelle que ma date officielle est le 28 août.", "J'accepte les messages d'anniversaire en avance.",
        "Bilan de cette nouvelle année de vie :", "Les festivités du 28 août sont désormais terminées."
      ],
      ends: [
        "Les nuggets restent une valeur sûre.", "Le programme prévoit gâteau, sieste et admiration générale.",
        "Toute erreur sera signalée au service anniversaire.", "Je préfère éviter les oublis de dernière minute.",
        "toujours rapide, toujours modeste.", "Je commence déjà à préparer la prochaine édition."
      ],
      image: "Cannelle devant une petite décoration d'anniversaire, friandises adaptées et ambiance festive réaliste"
    },
    {
      topic: 'question',
      starts: [
        "Question importante :", "J'ai besoin d'un avis honnête :", "On règle ce débat aujourd'hui :",
        "Vous devez choisir :", "Sondage officiel de la communauté :", "Je veux connaître votre position :"
      ],
      ends: [
        "nuggets ou crêpes ?", "sieste sous la couette ou sur le canapé ?", "promenade longue ou reniflage illimité ?",
        "faut-il répondre aux sirènes ou les laisser chanter seules ?", "qui gagnerait une course entre Shelby et moi ?",
        "combien de siestes sont raisonnables dans une journée ?"
      ],
      image: "Portrait interrogateur de Cannelle, tête légèrement inclinée, adapté à un sondage sur un réseau social"
    }
  ];

  const RS_ONE_OFF_POSTS = {
    37: {
      topic: 'memory', type: 'photo', engagementType: 'standard',
      text: "Quand j'étais tout petit, ma mère m'a laissé tomber dans les escaliers. Avec le recul, je pense qu'elle voulait simplement tester mon sens de l'aventure. Test réussi, dossier clos.",
      imageBrief: "Cannelle bébé près du bas d'un petit escalier, parfaitement indemne et curieux ; souvenir raconté avec humour, sans montrer de chute ni de danger"
    },
    91: {
      topic: 'memory', type: 'photo', engagementType: 'viral',
      text: "Moi quand j'étais bébé. J'avais déjà les oreilles d'un futur dirigeant et le regard de quelqu'un qui refusait les croquettes.",
      imageBrief: "Portrait réaliste de Cannelle bébé chihuahua couleur cannelle, grandes oreilles, regard fier, lumière douce de photo familiale"
    },
    148: {
      topic: 'home', type: 'photo', engagementType: 'standard',
      text: "Un homme m'a un jour embarqué sans mon autorisation. J'ai ensuite compris qu'il me ramenait simplement auprès de ma maman. Il reste le seul homme dont le dossier a été officiellement classé sans suite.",
      imageBrief: "Cannelle dans les bras d'un homme bienveillant qui le ramène à la maison ; scène rassurante, naturelle et sans tension"
    }
  };

  function rsPlannedCommentCount(post) {
    const ranges = {
      viral: [38, 72], question: [25, 61], announcement: [18, 47],
      quiet: [4, 13], standard: [10, 29]
    };
    const range = ranges[post.engagementType] || ranges.standard;
    return Math.round(range[0] + rsSeededUnit(post.key, 'planned-comment-count') * (range[1] - range[0]));
  }

  function rsCommentDelayMinutes(index, count, post, seed) {
    const position = (index + 1) / count;
    if (index === 0) {
      const firstRanges = {
        viral: [0.6, 3.5], question: [0.8, 6], announcement: [1, 7],
        quiet: [9, 42], standard: [2, 14]
      };
      const firstRange = firstRanges[post.engagementType] || firstRanges.standard;
      return Math.max(1, Math.round(firstRange[0] + rsSeededUnit(seed, 'first-comment') * (firstRange[1] - firstRange[0])));
    }
    let minutes;
    if (position <= 0.20) {
      minutes = 3 + (position / 0.20) * 57;
    } else if (position <= 0.55) {
      minutes = 60 + ((position - 0.20) / 0.35) * 1380;
    } else if (position <= 0.80) {
      minutes = 1440 + ((position - 0.55) / 0.25) * 8640;
    } else if (position <= 0.93) {
      minutes = 10080 + ((position - 0.80) / 0.13) * 33120;
    } else {
      minutes = 43200 + ((position - 0.93) / 0.07) * 216000;
    }
    const variation = 0.82 + rsSeededUnit(seed, 'planned-time') * 0.36;
    return Math.max(2, Math.round(minutes * variation));
  }

  function rsShortPostQuote(text, index) {
    const parts = String(text || '').split(/[.!?]+/).map(part => part.trim()).filter(part => part.length > 12);
    let quote = parts[index % Math.max(1, parts.length)] || String(text || '').trim();
    quote = quote.replace(/^(Première nouvelle du jour|Question importante|J'ai besoin d'un avis honnête|On règle ce débat aujourd'hui|Vous devez choisir|Sondage officiel de la communauté|Je veux connaître votre position)\s*:\s*/i, '');
    if (quote.length > 78) quote = quote.slice(0, 75).replace(/\s+\S*$/, '') + '…';
    return quote;
  }

  function rsExactReaction(post) {
    const text = String(post.text || '').toLowerCase();
    const topic = post.topic || rsCommentTopic(post);
    if (topic === 'walk') return [
      'il transforme vraiment chaque odeur en article de presse 😭',
      'he really turns every smell into breaking news 😭',
      'il transforme vraiment chaque odeur en article de presse 😭',
      'convierte cada olor en una noticia de última hora 😭',
      'il transforme chaque odeur en nouvelle de dernière minute 😭'
    ];
    if (topic === 'shelby') return [
      'la manière dont il raconte sa rivalité avec Shelby comme une crise diplomatique 😂',
      'the way he describes the Shelby rivalry like a diplomatic crisis 😂',
      'la manière dont il raconte sa rivalité avec Shelby comme une crise diplomatique 😂',
      'cuenta su rivalidad con Shelby como una crisis diplomática 😂',
      'il raconte sa rivalité avec Shelby comme une crise diplomatique 😂'
    ];
    if (topic === 'food' && /nugget/.test(text)) return [
      'il a encore réussi à ramener toute la discussion aux nuggets',
      'he managed to turn the whole conversation back to nuggets again',
      'il a encore réussi à ramener toute la discussion aux nuggets',
      'otra vez consiguió llevar toda la conversación a los nuggets',
      'il a encore ramené toute la discussion aux nuggets'
    ];
    if (topic === 'food' && /crêpe/.test(text)) return [
      'la crêpe avait clairement déjà gagné avant le début du débat',
      'the crêpe had clearly won before the debate even started',
      'la crêpe avait clairement déjà gagné avant même le débat',
      'la crêpe ya había ganado antes del debate',
      'la crêpe avait déjà gagné avant le débat'
    ];
    if (topic === 'food' && /croquette/.test(text)) return [
      'son refus des croquettes est vraiment devenu une ligne politique',
      'his refusal to eat kibble has become an actual political position',
      'son refus des croquettes est vraiment devenu une position politique',
      'su rechazo de las croquetas ya es una posición política',
      'son refus des croquettes est devenu une position politique'
    ];
    if (topic === 'food') return [
      'la façon dont il traite chaque repas comme une négociation officielle me termine',
      'the way he treats every meal like an official negotiation takes me out',
      'la façon dont il traite chaque repas comme une négociation officielle me termine',
      'la forma en que convierte cada comida en una negociación oficial me mata',
      'la façon dont il transforme chaque repas en négociation officielle me termine'
    ];
    if (topic === 'sleep') return [
      'il parle de sa sieste comme d’une mission à plein temps et franchement je respecte',
      'he talks about his nap like it is a full-time job and honestly I respect it',
      'il parle de sa sieste comme d’un travail à plein temps et franchement je respecte',
      'habla de su siesta como si fuera un trabajo y lo respeto',
      'il parle de sa sieste comme d’un travail et je respecte ça'
    ];
    if (topic === 'siren') return [
      'six kilos de chihuahua mais il se prend vraiment pour le chanteur principal de la sirène',
      'six kilos of chihuahua but he really thinks he is the siren’s lead singer',
      'six kilos de chihuahua mais il se prend vraiment pour le chanteur principal de la sirène',
      'seis kilos de chihuahua y se cree el cantante principal de la sirena',
      'six kilos de chihuahua et il se croit chanteur principal de la sirène'
    ];
    if (topic === 'toys') return [
      'la peluche n’avait absolument aucune chance dans ce combat',
      'that toy had absolutely no chance in this fight',
      'ce jouet n’avait absolument aucune chance dans ce combat',
      'ese juguete no tenía ninguna posibilidad en la pelea',
      'ce jouet n’avait aucune chance dans le combat'
    ];
    if (topic === 'president') return [
      'j’aime beaucoup le fait qu’il présente sa présidence comme une information incontestable',
      'I love how he presents his presidency as an undisputed fact',
      'j’adore la façon dont il présente sa présidence comme un fait incontestable',
      'me encanta cómo presenta su presidencia como un hecho indiscutible',
      'j’adore la façon dont il présente sa présidence comme un fait incontestable'
    ];
    if (topic === 'smell') return [
      'le départ précipité après l’odeur ressemble quand même beaucoup à un aveu',
      'leaving right after the smell really looks like a confession',
      'partir juste après l’odeur ressemble vraiment à un aveu',
      'irse justo después del olor parece una confesión',
      'partir juste après l’odeur ressemble à un aveu'
    ];
    if (topic === 'memory') return [
      'on reconnaît déjà exactement son regard de maintenant sur la photo bébé',
      'you can already see the exact same look he has now in the puppy picture',
      'on reconnaît déjà exactement son regard actuel sur la photo de lui bébé',
      'ya tenía exactamente la misma mirada en la foto de cachorro',
      'il avait déjà exactement le même regard sur la photo de lui bébé'
    ];
    if (topic === 'rox') return [
      'c’est rare qu’il parle de Rox aussi directement, ça se sent que cette pensée est sincère',
      'he rarely talks about Rox this directly, you can tell this message is sincere',
      'il parle rarement de Rox aussi directement, on sent que ce message est sincère',
      'casi nunca habla de Rox así, se nota que el mensaje es sincero',
      'il parle rarement de Rox comme ça, ce message semble sincère'
    ];
    if (topic === 'birthday') return [
      'le programme anniversaire avec repas puis sieste lui ressemble tellement',
      'the birthday plan with food followed by a nap is so perfectly him',
      'le programme d’anniversaire avec repas puis sieste lui ressemble tellement',
      'el plan de cumpleaños con comida y siesta es totalmente él',
      'le programme anniversaire avec repas puis sieste lui ressemble totalement'
    ];
    if (topic === 'fear') return [
      'il appelle ça un repli stratégique alors qu’il est clairement parti se cacher 😭',
      'he calls it a strategic retreat when he clearly went to hide 😭',
      'il appelle ça un repli stratégique alors qu’il est clairement parti se cacher 😭',
      'lo llama retirada estratégica cuando claramente fue a esconderse 😭',
      'il appelle ça un repli stratégique alors qu’il est parti se cacher 😭'
    ];
    if (topic === 'home') return [
      'dans sa tête toute la maison lui appartient vraiment',
      'in his head he genuinely owns the entire house',
      'dans sa tête, toute la maison lui appartient réellement',
      'en su cabeza toda la casa le pertenece',
      'dans sa tête toute la maison lui appartient'
    ];
    if (topic === 'question') return [
      'j’ai répondu trop vite et maintenant les autres choix me font hésiter',
      'I answered too quickly and now the other choices are making me reconsider',
      'j’ai répondu trop vite et maintenant les autres choix me font hésiter',
      'respondí demasiado rápido y ahora dudo con las otras opciones',
      'j’ai répondu trop vite et maintenant j’hésite avec les autres choix'
    ];
    return [
      'il raconte vraiment ce détail comme si toute la communauté attendait le communiqué 😭',
      'he really tells this detail like the whole community was waiting for the announcement 😭',
      'il raconte vraiment ce détail comme si toute la communauté attendait l’annonce 😭',
      'cuenta ese detalle como si toda la comunidad esperara el comunicado 😭',
      'il raconte ce détail comme si toute la communauté attendait l’annonce 😭'
    ];
  }

  function rsForeignPostSubject(post, language) {
    const topic = post.topic || rsCommentTopic(post);
    const subjects = language === 'es' ? {
      walk: 'su último paseo', fear: 'ese momento sospechoso', sleep: 'su siesta',
      food: 'la situación con la comida', shelby: 'la situación con Shelby', siren: 'su concierto con la sirena',
      toys: 'la pelea con el juguete', ego: 'ese momento de confianza', president: 'su historia presidencial',
      smell: 'ese olor sospechoso', home: 'sus reglas de la casa', memory: 'ese recuerdo de cachorro',
      rox: 'Rox', birthday: 'su cumpleaños', question: 'la elección que nos propuso'
    } : {
      walk: 'his latest walk', fear: 'that suspicious moment', sleep: 'his nap',
      food: 'the food situation', shelby: 'the Shelby situation', siren: 'his siren performance',
      toys: 'the toy fight', ego: 'that confident moment', president: 'his presidential story',
      smell: 'that suspicious smell', home: 'his house rules', memory: 'that puppy memory',
      rox: 'Rox', birthday: 'his birthday', question: 'the choice he gave us'
    };
    return subjects[topic] || (language === 'es' ? 'ese detalle de la publicación' : 'that detail in the post');
  }

  function rsPersonaReaction(post, quote, language, commenterIndex) {
    let persona = rsCommenter(commenterIndex).persona || 'observer';
    const postText = String(post.text || '').toLowerCase();
    const isShelbyTopic = /shelby|rival|voisine|ancienne du quartier/.test(postText);
    const isFoodTopic = /nugget|crêpe|croquette|mang|repas|friandise|cuisine|faim/.test(postText);
    const isSleepTopic = /sieste|dorm|couette|réveil|lit|plaid|repos/.test(postText);
    const isMemoryTopic = /bébé|souvenir|archive|ancien|anniversaire|premiers mois/.test(postText);
    // Une personnalité reste reconnaissable, mais ne force jamais son sujet favori
    // dans une conversation qui n'a rien à voir avec lui.
    if (persona === 'shelby' && !isShelbyTopic) persona = 'skeptic';
    if (persona === 'foodie' && !isFoodTopic) persona = 'observer';
    if (persona === 'nap' && !isSleepTopic) persona = 'supporter';
    if (persona === 'nostalgic' && !isMemoryTopic) persona = 'observer';
    if (persona === 'storyteller' && !/walk|fear|sleep|food|toys|siren|smell|home/.test(post.topic || '')) persona = 'observer';
    const enSubject = rsForeignPostSubject(post, 'en');
    const esSubject = rsForeignPostSubject(post, 'es');
    if ((post.topic || '') === 'question') {
      const frQuestion = {
        supporter: `j’ai voté dès que j’ai lu « ${quote} »`,
        skeptic: `je refuse de voter sans plus de précisions sur « ${quote} »`,
        shelby: `j’aimerais connaître le choix de Shelby pour « ${quote} »`,
        foodie: `le débat « ${quote} » me donne déjà faim`,
        nap: `je répondrai à « ${quote} » après ma sieste`,
        observer: `les réponses à « ${quote} » vont être intéressantes`,
        nostalgic: `ce sondage « ${quote} » me rappelle les anciens débats du compte`,
        meme: `« ${quote} » est officiellement le débat le plus important du jour`,
        storyteller: `mon chien a essayé de voter pour « ${quote} »`,
        questioner: `il manque clairement une option pour « ${quote} »`
      };
      const enQuestion = {
        supporter: `I voted as soon as I saw ${enSubject}`,
        skeptic: `I need more details before voting on ${enSubject}`,
        shelby: `I need to know Shelby’s answer to ${enSubject}`,
        foodie: `${enSubject} is already making me hungry`,
        nap: `I will answer ${enSubject} after my nap`,
        observer: `the answers to ${enSubject} are going to be interesting`,
        nostalgic: `${enSubject} reminds me of the old debates on this account`,
        meme: `${enSubject} is officially today’s most important debate`,
        storyteller: `my dog tried to vote on ${enSubject}`,
        questioner: `${enSubject} clearly needs one more option`
      };
      const esQuestion = {
        supporter: `he votado en cuanto vi ${esSubject}`,
        skeptic: `necesito más detalles antes de votar sobre ${esSubject}`,
        shelby: `necesito conocer la respuesta de Shelby a ${esSubject}`,
        foodie: `${esSubject} ya me está dando hambre`,
        nap: `responderé a ${esSubject} después de mi siesta`,
        observer: `las respuestas a ${esSubject} van a ser interesantes`,
        nostalgic: `${esSubject} me recuerda a los antiguos debates de esta cuenta`,
        meme: `${esSubject} ya es el debate más importante del día`,
        storyteller: `mi perro ha intentado votar sobre ${esSubject}`,
        questioner: `${esSubject} necesita claramente otra opción`
      };
      const translation = frQuestion[persona] || frQuestion.observer;
      if (language === 'en') return { text: translation, language: 'en', originalText: enQuestion[persona] || enQuestion.observer, translationText: translation };
      if (language === 'es') return { text: translation, language: 'es', originalText: esQuestion[persona] || esQuestion.observer, translationText: translation };
      if (language === 'mix') return { text: translation + ' honestly', language: 'mix' };
      return { text: translation, language: 'fr' };
    }
    const fr = {
      supporter: `concernant « ${quote} », je suis entièrement de son côté`,
      skeptic: `je veux bien le croire mais « ${quote} » mérite quand même une preuve`,
      shelby: `j’attends tout de même la version de Shelby sur « ${quote} »`,
      foodie: `tout ça me donne faim alors qu’on parle seulement de « ${quote} »`,
      nap: `je valide « ${quote} » uniquement si une sieste est prévue après`,
      observer: `le petit détail « ${quote} » change vraiment toute l’histoire`,
      nostalgic: `ça me rappelle ses anciennes publications, surtout le « ${quote} »`,
      meme: `« ${quote} » devient officiellement mon nouveau slogan`,
      storyteller: `mon chien ferait exactement la même chose face à « ${quote} »`,
      questioner: `mais après « ${quote} », il s’est passé quoi exactement ?`
    };
    const en = {
      supporter: `I am completely on his side about ${enSubject}`,
      skeptic: `I believe him, but ${enSubject} still needs evidence`,
      shelby: `I still need Shelby’s version of ${enSubject}`,
      foodie: `${enSubject} somehow made me hungry`,
      nap: `I support ${enSubject}, especially if there is a nap afterwards`,
      observer: `one tiny detail about ${enSubject} changes the whole story`,
      nostalgic: `${enSubject} really reminds me of his older posts`,
      meme: `this post about ${enSubject} is officially my new favorite meme`,
      storyteller: `my dog would react exactly the same way to ${enSubject}`,
      questioner: `but what happened right after ${enSubject}?`
    };
    const es = {
      supporter: `estoy totalmente de su lado con ${esSubject}`,
      skeptic: `le creo, pero ${esSubject} todavía necesita pruebas`,
      shelby: `todavía necesito la versión de Shelby sobre ${esSubject}`,
      foodie: `${esSubject} me ha dado hambre`,
      nap: `apoyo ${esSubject}, sobre todo si después hay una siesta`,
      observer: `un pequeño detalle sobre ${esSubject} cambia toda la historia`,
      nostalgic: `${esSubject} me recuerda mucho a sus publicaciones antiguas`,
      meme: `esta publicación sobre ${esSubject} ya es mi meme favorito`,
      storyteller: `mi perro reaccionaría igual ante ${esSubject}`,
      questioner: `¿pero qué pasó justo después de ${esSubject}?`
    };
    const translation = fr[persona] || fr.observer;
    if (language === 'en') return { text: translation, language: 'en', originalText: en[persona] || en.observer, translationText: translation };
    if (language === 'es') return { text: translation, language: 'es', originalText: es[persona] || es.observer, translationText: translation };
    if (language === 'mix') return { text: translation + ' honestly', language: 'mix' };
    return { text: translation, language: 'fr' };
  }

  function rsPlannedCommentText(post, commentIndex, language, commenterIndex) {
    const quote = rsShortPostQuote(post.text, commentIndex);
    const exact = rsExactReaction(post);
    const seed = post.key + '-planned-copy-' + commentIndex;
    if (commentIndex % 4 === 1) {
      const personaCopy = rsPersonaReaction(post, quote, language, commenterIndex);
      if (personaCopy.language === 'fr' || personaCopy.language === 'mix') personaCopy.text = rsApplyFrenchInternetStyle(personaCopy.text, seed);
      return personaCopy;
    }
    if (language === 'en') {
      const subject = rsForeignPostSubject(post, 'en');
      const mediaPair = post.type === 'photo'
        ? [`the photo makes the whole story about ${subject} even better`, `la photo rend « ${quote} » encore meilleur`]
        : post.type === 'video'
        ? [`the video proves the whole point about ${subject}`, `la vidéo confirme parfaitement le passage « ${quote} »`]
        : post.type === 'sondage'
        ? [`I voted while thinking about ${subject}`, `j’ai voté en pensant à « ${quote} »`]
        : [`I wish I could have seen his face while he was talking about ${subject}`, `j’aurais aimé voir sa tête au moment de « ${quote} »`];
      const choices = [
        [`the part about ${subject} took me out 😭`, `le passage « ${quote} » m’a terminé 😭`],
        [exact[1], exact[2]],
        [`he really wrote about ${subject} like that was completely normal`, `il a vraiment écrit « ${quote} » comme si c’était complètement normal`],
        [`I read the part about ${subject} twice and it somehow got funnier`, `j’ai lu « ${quote} » deux fois et c’était encore plus drôle`],
        mediaPair,
        [`the confidence behind this update about ${subject} is honestly impressive`, `l’assurance derrière « ${quote} » est franchement impressionnante`],
        [`not him casually posting about ${subject} and moving on 😭`, `pas lui qui dit tranquillement « ${quote} » avant de passer à autre chose 😭`],
        [`I was fine until I got to the detail about ${subject}`, `tout allait bien jusqu’à ce que je lise « ${quote} »`],
        [`this entire post about ${subject} somehow makes perfect sense`, `toute la publication prend son sens quand on lit « ${quote} »`],
        [`I can actually picture the exact moment behind ${subject}`, `j’imagine parfaitement le moment précis derrière « ${quote} »`],
        [`the way he described ${subject} so seriously 😂`, `la façon si sérieuse dont « ${quote} » est annoncé 😂`],
        [`someone please explain how ${subject} became today's headline`, `quelqu’un peut m’expliquer comment « ${quote} » est devenu le titre du jour ?`]
      ];
      const pair = choices[commentIndex % choices.length];
      return { text: pair[1], language: 'en', originalText: pair[0], translationText: pair[1] };
    }
    if (language === 'es') {
      const subject = rsForeignPostSubject(post, 'es');
      const mediaPair = post.type === 'photo'
        ? [`la foto hace que la historia sobre ${subject} sea todavía mejor`, `la photo rend « ${quote} » encore meilleur`]
        : post.type === 'video'
        ? [`el vídeo confirma perfectamente lo de ${subject}`, `la vidéo confirme parfaitement « ${quote} »`]
        : post.type === 'sondage'
        ? [`he votado pensando en ${subject}`, `j’ai voté en pensant à « ${quote} »`]
        : [`me habría gustado ver su cara mientras hablaba de ${subject}`, `j’aurais aimé voir sa tête au moment de « ${quote} »`];
      const choices = [
        [`la parte sobre ${subject} me ha matado 😂`, `le passage « ${quote} » m’a terminé 😂`],
        [exact[3], exact[4]],
        [`de verdad escribió sobre ${subject} como si fuera normal`, `il a vraiment écrit « ${quote} » comme si c’était normal`],
        [`he leído la parte sobre ${subject} dos veces y cada vez es mejor`, `j’ai lu « ${quote} » deux fois et c’est encore mieux à chaque lecture`],
        mediaPair,
        [`la seriedad con la que cuenta ${subject} 😂`, `le sérieux avec lequel il dit « ${quote} » 😂`]
      ];
      const pair = choices[commentIndex % choices.length];
      return { text: pair[1], language: 'es', originalText: pair[0], translationText: pair[1] };
    }
    const mediaReaction = post.type === 'photo'
      ? `la photo rend le passage « ${quote} » encore meilleur`
      : post.type === 'video'
      ? `la vidéo confirme parfaitement le passage « ${quote} »`
      : post.type === 'sondage'
      ? `j’ai voté en pensant à « ${quote} »`
      : `j’aurais aimé voir sa tête au moment où il a écrit « ${quote} »`;
    const choices = [
      `le passage « ${quote} » m’a terminé 😭`,
      exact[0],
      `il a vraiment écrit « ${quote} » comme si c’était normal`,
      `j’ai relu « ${quote} » deux fois et c’est encore plus drôle`,
      mediaReaction,
      `tout le post est résumé par « ${quote} »`,
      `personne ne parle assez de « ${quote} » 😂`,
      `le sérieux avec lequel il annonce « ${quote} » me termine`,
      `attendez mais le passage « ${quote} », il faut qu’on en parle`,
      `j’imagine trop la scène précise derrière « ${quote} »`,
      `c’est vraiment après avoir lu « ${quote} » que j’ai compris tout le post`,
      `la confiance nécessaire pour publier « ${quote} » comme ça 😭`,
      `je pensais avoir tout vu puis je suis arrivée à « ${quote} »`,
      `le meilleur détail reste quand même « ${quote} »`,
      `ça se voit qu’il avait très envie de nous annoncer « ${quote} »`,
      `désolée mais je bloque encore sur « ${quote} » mdr`,
      `il nous donne « ${quote} » sans aucune autre explication et repart`,
      `qui d’autre a immédiatement imaginé la scène en lisant « ${quote} » ?`,
      `ce compte est le seul endroit où « ${quote} » devient une information officielle`,
      `je ne m’attendais vraiment pas à la conclusion « ${quote} »`,
      `la légende devient dix fois meilleure avec le détail « ${quote} »`,
      `on sent qu’il assume chaque mot de « ${quote} »`,
      `je demande juste la suite de l’histoire après « ${quote} »`,
      `c’est tellement précis que « ${quote} » a forcément vraiment eu lieu`
    ];
    return { text: rsApplyFrenchInternetStyle(choices[commentIndex % choices.length], seed), language: language };
  }

  function rsPlannedReplyText(post, parentComment, replyIndex, language, commenterIndex) {
    const quote = rsShortPostQuote(post.text, replyIndex + 1);
    const seed = post.key + '-planned-reply-' + replyIndex;
    const persona = rsCommenter(commenterIndex).persona || 'observer';
    const personaOffset = Math.max(0, RS_COMMENTER_PERSONAS.findIndex(item => item.key === persona));
    if (language === 'en') {
      const subject = rsForeignPostSubject(post, 'en');
      const choices = [
        [`yes, I read it exactly like you did because of ${subject}`, `oui, je l’ai compris exactement comme toi à cause du passage « ${quote} »`],
        [`your comment made me notice that detail about ${subject}`, `ton commentaire m’a fait remarquer le détail « ${quote} »`],
        [`I had not noticed it at first, but your comment makes sense with ${subject}`, `je ne l’avais pas remarqué au début, mais ton commentaire se tient avec « ${quote} »`],
        [`I do not completely agree, but that part about ${subject} supports your point`, `je suis pas totalement d’accord, mais le passage « ${quote} » va dans ton sens`],
        [`exactly, that is the same detail about ${subject} that made me react`, `exactement, c’est le même passage « ${quote} » qui m’a fait réagir`]
      ];
      const pair = choices[(replyIndex + personaOffset) % choices.length];
      const original = pair[0];
      const translation = pair[1];
      return { text: translation, language: 'en', originalText: original, translationText: translation };
    }
    if (language === 'es') {
      const subject = rsForeignPostSubject(post, 'es');
      const choices = [
        [`sí, lo entendí igual que tú por ${subject}`, `oui, je l’ai compris comme toi à cause du passage « ${quote} »`],
        [`tu comentario me hizo notar ese detalle sobre ${subject}`, `ton commentaire m’a fait remarquer le détail « ${quote} »`],
        [`no lo había visto así, pero tu comentario tiene sentido con ${subject}`, `je ne l’avais pas vu comme ça, mais ton commentaire se tient avec « ${quote} »`]
      ];
      const pair = choices[(replyIndex + personaOffset) % choices.length];
      const original = pair[0];
      const translation = pair[1];
      return { text: translation, language: 'es', originalText: original, translationText: translation };
    }
    const choices = [
      `oui, je l’ai compris exactement comme toi à cause de « ${quote} » 😭`,
      `ce que tu dis est vraiment confirmé par le passage « ${quote} »`,
      `j’ai pensé pareil en lisant « ${quote} »`,
      `ton commentaire rend le passage « ${quote} » encore plus drôle`,
      `ton commentaire résume trop bien le passage « ${quote} »`,
      `mais oui, ton point explique bien le détail « ${quote} »`,
      `je venais répondre la même chose à cause de « ${quote} »`,
      `le passage « ${quote} » te donne complètement raison`,
      `je l’avais pas compris comme ça, mais avec « ${quote} » ton commentaire se tient`,
      `entre ton commentaire et le passage « ${quote} », je pleure`,
      `ton commentaire m’a fait relire précisément « ${quote} »`,
      `oui voilà, c’est exactement le détail « ${quote} » que ton commentaire souligne`
    ];
    return { text: rsApplyFrenchInternetStyle(choices[(replyIndex + personaOffset) % choices.length], seed), language: language };
  }

  function rsPlannedCommenter(language, ordinal) {
    const matching = RS_COMMENTER_INDEXES_BY_LANGUAGE[language] || RS_COMMENTER_INDEXES_BY_LANGUAGE.fr;
    // Environ deux interventions sur trois viennent d'un noyau reconnaissable ;
    // les autres font circuler les centaines de profils occasionnels.
    const coreSize = Math.min(42, matching.length);
    const fromCore = rsSeededUnit('commenter-core', language + '-' + ordinal) < 0.66;
    const poolSize = fromCore ? coreSize : matching.length;
    return matching[(ordinal * 17 + Math.floor(ordinal / 7) * 5) % poolSize];
  }

  function rsMakePlannedCopyUnique(copy, usedTexts, ordinal) {
    const seen = usedTexts.get(copy.text) || 0;
    if (!seen) {
      usedTexts.set(copy.text, 1);
      return copy;
    }
    const frenchSuffixes = [
      'et je maintiens', 'c’est vraiment ce détail-là', 'j’y pense encore',
      'impossible de passer à côté', 'ça résume tout', 'je veux la suite maintenant',
      'le contexte me termine encore plus', 'je ne changerai pas d’avis'
    ];
    const englishSuffixes = [
      'and I stand by that', 'that detail is everything', 'I am still thinking about it',
      'there is no getting past that', 'it sums up the whole post', 'I need the follow-up now'
    ];
    const spanishSuffixes = [
      'y mantengo lo dicho', 'ese detalle lo es todo', 'todavía estoy pensando en eso',
      'eso resume toda la publicación', 'ahora necesito la continuación'
    ];
    const suffixIndex = (ordinal + seen) % frenchSuffixes.length;
    copy.text += ', ' + frenchSuffixes[suffixIndex];
    if (copy.language === 'en' && copy.originalText) copy.originalText += ', ' + englishSuffixes[(ordinal + seen) % englishSuffixes.length];
    if (copy.language === 'es' && copy.originalText) copy.originalText += ', ' + spanishSuffixes[(ordinal + seen) % spanishSuffixes.length];
    if (copy.translationText) copy.translationText = copy.text;
    while (usedTexts.has(copy.text)) copy.text += ' vraiment';
    if (copy.translationText) copy.translationText = copy.text;
    usedTexts.set(copy.text, 1);
    return copy;
  }

  /* Les premiers fils servent de référence éditoriale : chaque intervention est
     écrite pour une publication précise. Aucun assemblage de citations ni aucune
     réaction générique n'est utilisé dans ces conversations. */
  const RS_SCRIPTED_COMMENT_THREADS = {
    // Fils écrits à la main pour les publications de Noël, du Nouvel An et celles liées au journal (22 nov.).
    'journal-chandeleur-creperie': [
      { text: "premiiière", lang: 'fr', delay: 0.5, likes: 41, author: 128 },
      { text: "une surprise + un emoji crêpe, on n'est pas dupes", lang: 'fr', delay: 1, likes: 244, author: 16 },
      { text: "🥞🥞🥞", lang: 'fr', delay: 2, likes: 88, author: 81 },
      { text: "il va ouvrir une crêperie c'est sûr", lang: 'fr', delay: 3, likes: 198, author: 30 },
      { text: "Je ne confirme pas. Mais j'ai faim.", lang: 'fr', parent: 4, delay: 8, likes: 455, creator: true },
      { text: "la Chandeleur c'est sa fête nationale à lui", lang: 'fr', delay: 5, likes: 176, author: 45 },
      { text: "Whatever it is, I hope it involves pancakes", translation: "Peu importe ce que c'est, j'espère qu'il y a des crêpes", lang: 'en', delay: 6, likes: 97, author: 74 },
      { text: "sucre ou Nutella ? il faut choisir son camp", lang: 'fr', delay: 7, likes: 152, author: 59 },
      { text: "Les deux. La question est insultante.", lang: 'fr', parent: 8, delay: 13, likes: 402, creator: true },
      { text: "invité d'honneur de la Chandeleur d'après le journal, rien que ça", lang: 'fr', delay: 10, likes: 131, author: 88 },
      { text: "il fait sauter la crêpe ou il attend qu'elle tombe ?", lang: 'fr', delay: 12, likes: 163, author: 102 },
      { text: "il attend qu'elle tombe, évidemment", lang: 'fr', parent: 11, delay: 15, likes: 89, author: 116 },
      { text: "I don't even know what Chandeleur is but I'm in", translation: "Je ne sais même pas ce qu'est la Chandeleur mais je suis partante", lang: 'en', delay: 22, likes: 64, author: 149 },
      { text: "chez nous le mien a pas le droit aux crêpes, le sucre c'est pas terrible pour eux", lang: 'fr', delay: 48, likes: 52, author: 215 },
      { text: "une bouchée nature de temps en temps ça va, faut pas exagérer non plus", lang: 'fr', parent: 14, delay: 55, likes: 37, author: 53 },
      { text: "Qué hambre me ha dado este perro", translation: "Ce chien m'a donné faim", lang: 'es', delay: 190, likes: 71, author: 61 },
      { text: "je reviens voir si la surprise est arrivée… toujours rien", lang: 'fr', delay: 1400, likes: 33, author: 188 },
      { text: "bon bah c'était bien des crêpes. personne n'est surpris", lang: 'fr', delay: 6200, likes: 58, author: 68 }
    ],
    'journal-frere-verite': [
      { text: "🥹🥹", lang: 'fr', delay: 0.6, likes: 35, author: 139 },
      { text: "le 🍞 à la fin… les biscottes, on a compris", lang: 'fr', delay: 1, likes: 231, author: 12 },
      { text: "c'est pour Rox ce message non ?", lang: 'fr', delay: 3, likes: 187, author: 26 },
      { text: "donc l'article disait vrai, ils viennent bien du même endroit", lang: 'fr', parent: 3, delay: 5, likes: 142, author: 41 },
      { text: "Je n'ai rien à cacher. J'ai juste mieux mangé depuis.", lang: 'fr', parent: 3, delay: 10, likes: 468, creator: true },
      { text: "ils se ressemblent encore tellement je trouve", lang: 'fr', delay: 4, likes: 92, author: 196 },
      { text: "le respect entre frères, même avec une clôture entre les deux", lang: 'fr', delay: 6, likes: 166, author: 54 },
      { text: "This is unexpectedly emotional for a post with a bread emoji", translation: "C'est étonnamment touchant pour un post avec un emoji pain", lang: 'en', delay: 7, likes: 121, author: 69 },
      { text: "Rox, si tu lis ça, on pense à toi et à tes biscottes", lang: 'fr', delay: 9, likes: 205, author: 83 },
      { text: "il a pas de compte Rox ? on veut sa version", lang: 'fr', delay: 11, likes: 118, author: 97 },
      { text: "Il n'a pas de téléphone. Ni de nuggets. C'est une autre vie.", lang: 'fr', parent: 10, delay: 17, likes: 421, creator: true },
      { text: "« je n'oublie pas » ça sonne presque comme une menace", lang: 'fr', delay: 13, likes: 94, author: 111 },
      { text: "Brothers forever, fence or no fence", translation: "Frères pour toujours, clôture ou pas", lang: 'en', delay: 20, likes: 77, author: 56 },
      { text: "j'ai pas lu l'article, quelqu'un résume ?", lang: 'fr', delay: 33, likes: 48, author: 177 },
      { text: "ils sont nés ensemble et ils se parlent encore à travers la clôture, c'est tout et c'est déjà beaucoup", lang: 'fr', parent: 14, delay: 41, likes: 66, author: 100 },
      { text: "mon chien a retrouvé sa sœur au parc l'an dernier, ils se sont reconnus direct", lang: 'fr', delay: 260, likes: 54, author: 50 },
      { text: "This one got me. Go hug your siblings", translation: "Celui-là m'a eue. Allez faire un câlin à vos frères et sœurs", lang: 'en', delay: 2100, likes: 39, author: 66 },
      { text: "toujours un de mes posts préférés de lui", lang: 'fr', delay: 9000, likes: 27, author: 162 }
    ],
    'journal-sieste-secrete': [
      { text: "first 🤫", lang: 'fr', delay: 0.4, likes: 29, author: 152 },
      { text: "« personne ne le trouvera » alors que le journal a publié un article entier dessus", lang: 'fr', delay: 1, likes: 268, author: 4 },
      { text: "c'est sous la couette, c'est toujours sous la couette", lang: 'fr', delay: 3, likes: 214, author: 22 },
      { text: "Faux. Enfin… pas uniquement.", lang: 'fr', parent: 3, delay: 9, likes: 437, creator: true },
      { text: "mdrrr", lang: 'fr', delay: 4, likes: 81, author: 58 },
      { text: "un QG secret pour dormir, quelle organisation", lang: 'fr', delay: 5, likes: 151, author: 35 },
      { text: "He announced his secret hideout to thousands of followers. Genius.", translation: "Il a annoncé sa cachette secrète à des milliers d'abonnés. Génie.", lang: 'en', delay: 6, likes: 172, author: 79 },
      { text: "moi je parie sur le panier à linge", lang: 'fr', delay: 7, likes: 133, author: 50 },
      { text: "derrière le canapé, là où il retrouve ses vieux jouets", lang: 'fr', parent: 8, delay: 9, likes: 108, author: 64 },
      { text: "Shelby le sait forcément", lang: 'fr', delay: 11, likes: 126, author: 93 },
      { text: "Elle sait. Elle ne dit rien. C'est notre accord.", lang: 'fr', parent: 10, delay: 17, likes: 398, creator: true },
      { text: "le 🤫 de quelqu'un qui ronfle tellement fort qu'on l'entend du jardin", lang: 'fr', delay: 14, likes: 187, author: 107 },
      { text: "Under the bed. It's always under the bed", translation: "Sous le lit. C'est toujours sous le lit", lang: 'en', delay: 18, likes: 96, author: 106 },
      { text: "le mien se cache derrière le rideau avec les pattes qui dépassent, même niveau de discrétion", lang: 'fr', delay: 30, likes: 57, author: 66 },
      { text: "on respecte le secret, on dira rien 🤐", lang: 'fr', delay: 75, likes: 44, author: 190 },
      { text: "Yo también necesito un cuartel secreto para dormir", translation: "Moi aussi j'ai besoin d'un QG secret pour dormir", lang: 'es', delay: 480, likes: 62, author: 157 },
      { text: "quelqu'un l'a trouvé depuis ?", lang: 'fr', delay: 3600, likes: 31, author: 56 },
      { text: "non et honnêtement je crois qu'il a oublié lui-même où c'est", lang: 'fr', parent: 17, delay: 3900, likes: 45, author: 196 }
    ],
    'journal-photo-chat': [
      { text: "??????", lang: 'fr', delay: 0.3, likes: 52, author: 73 },
      { text: "JUSTE UN CHAT ??? explique-toi", lang: 'fr', delay: 1, likes: 312, author: 2 },
      { text: "attendez quoi", lang: 'fr', delay: 2, likes: 74, author: 102 },
      { text: "donc la photo avec le chat c'était vrai", lang: 'fr', delay: 3, likes: 246, author: 17 },
      { text: "un chihuahua qui traîne avec un chat, j'ai tout vu", lang: 'fr', delay: 5, likes: 188, author: 32 },
      { text: "C'était une réunion professionnelle.", lang: 'fr', parent: 5, delay: 10, likes: 512, creator: true },
      { text: "« professionnelle » il a dit 😭", lang: 'fr', parent: 6, delay: 12, likes: 143, author: 46 },
      { text: "One emoji and the whole fandom is in chaos", translation: "Un seul emoji et tout le fandom est en panique", lang: 'en', delay: 6, likes: 201, author: 61 },
      { text: "le chat a un nom ? un compte ?", lang: 'fr', delay: 8, likes: 117, author: 76 },
      { text: "Shelby va très mal le prendre", lang: 'fr', delay: 9, likes: 164, author: 90 },
      { text: "Elle a vu la photo. Je dors chez Rox ce soir.", lang: 'fr', parent: 10, delay: 16, likes: 447, creator: true },
      { text: "le post le plus court et le plus dangereux de sa carrière", lang: 'fr', delay: 13, likes: 152, author: 105 },
      { text: "A dog posting a cat emoji. The audacity", translation: "Un chien qui poste un emoji chat. Quel culot", lang: 'en', delay: 15, likes: 83, author: 208 },
      { text: "j'ai un chat et un chihuahua, ils dorment ensemble, c'est possible vous savez", lang: 'fr', delay: 28, likes: 49, author: 207 },
      { text: "chez moi c'est le chat qui commande, le chien a rien à dire", lang: 'fr', parent: 14, delay: 36, likes: 61, author: 196 },
      { text: "Los gatos también merecen amor", translation: "Les chats aussi méritent de l'amour", lang: 'es', delay: 140, likes: 38, author: 56 },
      { text: "je refuse d'y croire tant que j'ai pas vu la photo en vrai", lang: 'fr', delay: 900, likes: 57, author: 195 },
      { text: "toujours aucune explication. on n'oublie pas.", lang: 'fr', delay: 7000, likes: 29, author: 199 }
    ],
    'journal-pause-reseaux': [
      { text: "noooon", lang: 'fr', delay: 0.3, likes: 35, author: 285 },
      { text: "quoi ???", lang: 'fr', delay: 0.5, likes: 64, author: 147 },
      { text: "💔💔", lang: 'fr', delay: 0.7, likes: 28, author: 415 },
      { text: "non pas maintenant, on a besoin de toi", lang: 'fr', delay: 1, likes: 287, author: 1 },
      { text: "Is he okay??", translation: "Il va bien ??", lang: 'en', delay: 1.5, likes: 22, author: 384 },
      { text: "😢😢😢", lang: 'fr', delay: 2, likes: 91, author: 53 },
      { text: "prends le temps qu'il faut ❤️", lang: 'fr', delay: 2.5, likes: 18, author: 289 },
      { text: "il revient dans 48 h, je le connais", lang: 'fr', delay: 3, likes: 321, author: 15 },
      { text: "j'ai dit pareil mais j'ai quand même activé les notifications", lang: 'fr', parent: 8, delay: 5, likes: 144, author: 29 },
      { text: "prends soin de toi Cannelle, on sera là", lang: 'fr', delay: 4, likes: 236, author: 44 },
      { text: "« se recentrer sur l'essentiel » = dormir et manger, soyons honnêtes", lang: 'fr', delay: 6, likes: 264, author: 58 },
      { text: "Take your time, king. We'll keep the comments warm", translation: "Prends ton temps, roi. On garde les commentaires au chaud", lang: 'en', delay: 7, likes: 138, author: 73 },
      { text: "tout ça pour revenir après-demain avec une photo de sieste", lang: 'fr', delay: 8, likes: 12, author: 356 },
      { text: "et on likera quand même", lang: 'fr', parent: 13, delay: 10, likes: 9, author: 373 },
      { text: "c'est à cause des haters ? dites-moi qui c'est", lang: 'fr', delay: 9, likes: 112, author: 87 },
      { text: "le carré noir, c'est sérieux cette fois", lang: 'fr', delay: 11, likes: 97, author: 101 },
      { text: "Cuídate mucho, pequeño", translation: "Prends bien soin de toi, petit", lang: 'es', delay: 13, likes: 7, author: 290 },
      { text: "il a liké trois commentaires depuis le post, la pause est très relative", lang: 'fr', delay: 14, likes: 203, author: 115 },
      { text: "Je passais juste vérifier que vous respectiez ma décision.", lang: 'fr', parent: 18, delay: 22, likes: 489, creator: true },
      { text: "Wait what happened? Did I miss something?", translation: "Attendez, il s'est passé quoi ? J'ai raté quelque chose ?", lang: 'en', delay: 17, likes: 73, author: 102 },
      { text: "personne ne sait, il a juste posté ça sans rien dire", lang: 'fr', parent: 20, delay: 24, likes: 58, author: 52 },
      { text: "un chien qui annonce une pause des réseaux, j'aurai tout vu", lang: 'fr', delay: 30, likes: 10, author: 434 },
      { text: "laissez-le respirer un peu, il poste presque tous les jours pour nous", lang: 'fr', delay: 45, likes: 82, author: 192 },
      { text: "je venais voir sa photo du jour… bon", lang: 'fr', delay: 75, likes: 6, author: 444 },
      { text: "Te esperamos, Cannelle", translation: "On t'attend, Cannelle", lang: 'es', delay: 130, likes: 47, author: 79 },
      { text: "The silence is loud", translation: "Le silence est assourdissant", lang: 'en', delay: 300, likes: 5, author: 273 },
      { text: "le fil est tout vide sans lui, c'est bizarre", lang: 'fr', delay: 600, likes: 69, author: 124 },
      { text: "toujours rien ?", lang: 'fr', delay: 1100, likes: 4, author: 351 },
      { text: "Day two. Still refreshing the page", translation: "Deuxième jour. Je rafraîchis toujours la page", lang: 'en', delay: 1500, likes: 55, author: 159 }
    ],
    'journal-autres-influenceurs': [
      { text: "👀👀", lang: 'fr', delay: 0.3, likes: 30, author: 244 },
      { text: "oulaaa", lang: 'fr', delay: 0.5, likes: 33, author: 78 },
      { text: "ça va chauffer", lang: 'fr', delay: 0.8, likes: 25, author: 457 },
      { text: "« je n'ai cité personne » mais tout le monde a compris de qui il parlait", lang: 'fr', delay: 1, likes: 276, author: 10 },
      { text: "il a cité personne mais il a visé juste", lang: 'fr', delay: 1.5, likes: 40, author: 416 },
      { text: "The shade. The audacity. The prayer emoji.", translation: "La pique. Le culot. L'emoji prière.", lang: 'en', delay: 2, likes: 18, author: 240 },
      { text: "le 🙏 de quelqu'un qui a parfaitement cité tout le monde", lang: 'fr', delay: 3, likes: 243, author: 25 },
      { text: "Je respecte tout le monde. Même ceux qui posent avec des filtres.", lang: 'fr', parent: 7, delay: 9, likes: 476, creator: true },
      { text: "IL RECOMMENCE 😭", lang: 'fr', parent: 8, delay: 11, likes: 188, author: 39 },
      { text: "🍿🍿🍿", lang: 'fr', delay: 3, likes: 79, author: 184 },
      { text: "franchement c'est petit de s'en prendre aux autres comptes, chacun fait ce qu'il veut avec son chien", lang: 'fr', delay: 4, likes: 35, author: 296 },
      { text: "il a critiqué personne, il a donné son avis, c'est pas pareil", lang: 'fr', parent: 11, delay: 6.5, likes: 28, author: 295 },
      { text: "c'est exactement ce qu'on appelle critiquer", lang: 'fr', parent: 11, delay: 7, likes: 14, author: 479 },
      { text: "vous vous disputez pour un chihuahua, respirez", lang: 'fr', parent: 11, delay: 9.5, likes: 9, author: 255 },
      { text: "les autres chiens influenceurs en PLS", lang: 'fr', delay: 5, likes: 154, author: 53 },
      { text: "The drama we didn't know we needed", translation: "Le drama dont on ne savait pas qu'on avait besoin", lang: 'en', delay: 6, likes: 129, author: 68 },
      { text: "moi je veux les noms, envoyez en privé", lang: 'fr', delay: 8, likes: 117, author: 82 },
      { text: "il dit ça et dans deux jours il fait une collab avec eux", lang: 'fr', delay: 10, likes: 142, author: 96 },
      { text: "Aucune collaboration n'est prévue. Merci de ne pas insister.", lang: 'fr', parent: 18, delay: 17, likes: 385, creator: true },
      { text: "ceux qui se sentent visés c'est qu'ils ont quelque chose à se reprocher", lang: 'fr', delay: 12, likes: 22, author: 365 },
      { text: "team Cannelle depuis le premier jour, les autres peuvent parler", lang: 'fr', delay: 13, likes: 101, author: 110 },
      { text: "Yo solo vine por los comentarios", translation: "Moi je suis juste venue pour les commentaires", lang: 'es', delay: 15, likes: 12, author: 341 },
      { text: "Not him starting beef with other dogs", translation: "Pas lui qui cherche des histoires aux autres chiens", lang: 'en', delay: 16, likes: 88, author: 72 },
      { text: "je me désabonne, je venais pour des photos mignonnes pas pour des règlements de comptes", lang: 'fr', delay: 20, likes: 16, author: 429 },
      { text: "à demain alors", lang: 'fr', parent: 24, delay: 23, likes: 20, author: 347 },
      { text: "😂😂", lang: 'fr', parent: 24, delay: 24, likes: 6, author: 354 },
      { text: "en vrai il a pas tort, y'a des comptes où le chien a l'air de s'ennuyer à mourir", lang: 'fr', delay: 26, likes: 51, author: 194 },
      { text: "oui mais c'est pas à lui de le dire comme ça non plus", lang: 'fr', parent: 27, delay: 34, likes: 43, author: 125 },
      { text: "Unfollowed two accounts, followed this one twice", translation: "Je me suis désabonnée de deux comptes et abonnée deux fois à celui-ci", lang: 'en', delay: 40, likes: 10, author: 261 },
      { text: "les filtres sur un chien faut arrêter aussi, il a raison sur le fond", lang: 'fr', delay: 55, likes: 8, author: 394 },
      { text: "qui a la capture de la story supprimée ?", lang: 'fr', delay: 90, likes: 5, author: 412 },
      { text: "y'a jamais eu de story, arrêtez d'inventer comme il dit", lang: 'fr', parent: 31, delay: 97, likes: 7, author: 294 },
      { text: "j'étais abonnée à deux des comptes concernés. j'étais.", lang: 'fr', delay: 200, likes: 36, author: 192 },
      { text: "je viens de tout lire, quel après-midi", lang: 'fr', delay: 300, likes: 6, author: 454 },
      { text: "Day two of the drama, still no names", translation: "Deuxième jour du drama, toujours aucun nom", lang: 'en', delay: 700, likes: 4, author: 426 },
      { text: "El drama canino que no sabía que necesitaba", translation: "Le drama canin dont je ne savais pas avoir besoin", lang: 'es', delay: 1100, likes: 47, author: 225 },
      { text: "finalement personne n'a répondu, il a gagné par forfait", lang: 'fr', delay: 2600, likes: 3, author: 316 },
      { text: "quelqu'un sait si ça s'est calmé depuis ?", lang: 'fr', delay: 5200, likes: 28, author: 91 }
    ],
    'noel-pull-cannelle': [
      { text: "🎄❤️", lang: 'fr', delay: 0.3, likes: 40, author: 299 },
      { text: "JOYEUX NOËL 🎄🎄", lang: 'fr', delay: 0.4, likes: 58, author: 67 },
      { text: "Joyeux Noël Cannelle !!", lang: 'fr', delay: 0.8, likes: 35, author: 404 },
      { text: "Le pull est magnifique et tu le sais très bien 😭", lang: 'fr', delay: 1, likes: 412, author: 7 },
      { text: "Merry Christmas from Canada 🇨🇦", translation: "Joyeux Noël depuis le Canada 🇨🇦", lang: 'en', delay: 1, likes: 28, author: 316 },
      { text: "trop mignon ce pull 😭", lang: 'fr', delay: 2, likes: 102, author: 197 },
      { text: "« Je l'ai accepté » : on sent toute la négociation derrière", lang: 'fr', delay: 3, likes: 356, author: 19 },
      { text: "joyeux noël à toute la famille", lang: 'fr', delay: 3, likes: 22, author: 369 },
      { text: "C'est quelle taille ? XXS ou « chihuahua vexé » ?", lang: 'fr', delay: 5, likes: 298, author: 33 },
      { text: "Taille « on ne me demande pas mon avis ».", lang: 'fr', parent: 9, delay: 9, likes: 640, creator: true },
      { text: "El jersey le queda mejor que a mí", translation: "Le pull lui va mieux qu'à moi", lang: 'es', delay: 5, likes: 30, author: 241 },
      { text: "That face says everything. Merry Christmas, little guy 🎄", translation: "Ce regard dit tout. Joyeux Noël, petit bonhomme 🎄", lang: 'en', delay: 6, likes: 231, author: 58 },
      { text: "Shelby a eu quoi, elle ?", lang: 'fr', delay: 8, likes: 187, author: 71 },
      { text: "Rien. Elle dit qu'elle n'a besoin de rien. Elle ment.", lang: 'fr', parent: 13, delay: 14, likes: 522, creator: true },
      { text: "il a l'air tellement vexé j'adore", lang: 'fr', delay: 8, likes: 18, author: 414 },
      { text: "je veux le même pull pour mon chien mais il pèse 30 kilos", lang: 'fr', delay: 11, likes: 143, author: 90 },
      { text: "Joyeux Noël Cannelle ❤️ profite bien de tes cadeaux", lang: 'fr', delay: 12, likes: 201, author: 104 },
      { text: "il vient d'où le pull ? je veux le même pour le mien", lang: 'fr', delay: 12, likes: 14, author: 262 },
      { text: "pareil je cherche partout", lang: 'fr', parent: 18, delay: 20, likes: 6, author: 361 },
      { text: "Il a gardé le pull combien de temps avant de l'enlever ? soyons honnêtes", lang: 'fr', delay: 16, likes: 266, author: 118 },
      { text: "quatre minutes à mon avis, le temps de la photo", lang: 'fr', parent: 20, delay: 19, likes: 98, author: 131 },
      { text: "Trois. Je ne commenterai pas davantage.", lang: 'fr', parent: 20, delay: 25, likes: 480, creator: true },
      { text: "le « ne me posez pas de questions » alors qu'on a 400 questions", lang: 'fr', delay: 21, likes: 174, author: 145 },
      { text: "Feliz Navidad desde España 🎁", lang: 'fr', delay: 24, likes: 66, author: 160 },
      { text: "🎅🎅🎅", lang: 'fr', delay: 26, likes: 9, author: 415 },
      { text: "Merry Christmas from Ireland! Best dressed dog on the internet", translation: "Joyeux Noël depuis l'Irlande ! Le chien le mieux habillé d'internet", lang: 'en', delay: 30, likes: 87, author: 195 },
      { text: "The face of a dog who did not consent to this sweater", translation: "La tête d'un chien qui n'a pas donné son accord pour ce pull", lang: 'en', delay: 45, likes: 12, author: 314 },
      { text: "le mien a mangé une boule du sapin ce matin donc tout va bien chez nous aussi", lang: 'fr', delay: 70, likes: 64, author: 214 },
      { text: "le mien a gardé son pull quatre secondes, respect à Cannelle", lang: 'fr', delay: 90, likes: 8, author: 349 },
      { text: "bonnes fêtes à tous ceux qui les passent seuls avec leur chien ❤️", lang: 'fr', delay: 150, likes: 5, author: 389 },
      { text: "merci, ça fait du bien de lire ça", lang: 'fr', parent: 30, delay: 170, likes: 9, author: 467 },
      { text: "meilleure photo de Noël de mon fil", lang: 'fr', delay: 240, likes: 6, author: 263 },
      { text: "Tell him he looks handsome", translation: "Dites-lui qu'il est très beau", lang: 'en', delay: 360, likes: 4, author: 434 },
      { text: "joyeux noël à Rox aussi, j'espère qu'il a eu autre chose que des biscottes", lang: 'fr', delay: 400, likes: 49, author: 92 },
      { text: "on veut voir Shelby en pull aussi", lang: 'fr', delay: 600, likes: 5, author: 309 },
      { text: "joyeux noël en retard 🎄", lang: 'fr', delay: 1300, likes: 3, author: 327 },
      { text: "Feliz Navidad atrasada desde México", translation: "Joyeux Noël en retard depuis le Mexique", lang: 'es', delay: 1500, likes: 4, author: 450 },
      { text: "Still thinking about this sweater", translation: "Je pense encore à ce pull", lang: 'en', delay: 2000, likes: 37, author: 143 },
      { text: "il l'a encore sur le dos ou il l'a déchiqueté depuis ?", lang: 'fr', delay: 3000, likes: 2, author: 302 },
      { text: "déjà nostalgique de Noël en revoyant ça", lang: 'fr', delay: 4500, likes: 3, author: 383 }
    ],
    'nouvel-an-resolutions': [
      { text: "bonne année 🥳", lang: 'fr', delay: 0.3, likes: 38, author: 313 },
      { text: "BONNE ANNÉE 🎆🎆🎆", lang: 'fr', delay: 0.5, likes: 61, author: 66 },
      { text: "Bonne année Cannelle et toute la famille !", lang: 'fr', delay: 0.9, likes: 30, author: 247 },
      { text: "« Manger moins de nuggets » j'y ai cru une demi-seconde", lang: 'fr', delay: 1, likes: 388, author: 11 },
      { text: "Happy New Year from Scotland!", translation: "Bonne année depuis l'Écosse !", lang: 'en', delay: 2, likes: 22, author: 258 },
      { text: "la résolution numéro 2 n'a aucune chance de tenir jusqu'au 3 janvier", lang: 'fr', delay: 3, likes: 301, author: 27 },
      { text: "Elle n'a pas tenu jusqu'à ce matin.", lang: 'fr', parent: 6, delay: 8, likes: 571, creator: true },
      { text: "Bonne année Cannelle 🎆 ne change rien surtout", lang: 'fr', delay: 4, likes: 256, author: 40 },
      { text: "Happy New Year little legend", translation: "Bonne année petite légende", lang: 'en', delay: 5, likes: 74, author: 189 },
      { text: "Happy New Year from Canada! Resolution 3 made me laugh out loud", translation: "Bonne année depuis le Canada ! La résolution 3 m'a fait éclater de rire", lang: 'en', delay: 6, likes: 143, author: 63 },
      { text: "la santé surtout 🙏", lang: 'fr', delay: 6.5, likes: 15, author: 387 },
      { text: "Shelby a validé la liste ?", lang: 'fr', delay: 7, likes: 198, author: 77 },
      { text: "elle a pas été consultée c'est évident", lang: 'fr', parent: 12, delay: 10, likes: 121, author: 92 },
      { text: "Elle a été informée. Elle a soupiré.", lang: 'fr', parent: 12, delay: 15, likes: 455, creator: true },
      { text: "moi aussi j'ai pris des résolutions et moi aussi je rigole", lang: 'fr', delay: 9, likes: 167, author: 108 },
      { text: "mes résolutions tiennent moins longtemps que les siennes je pense", lang: 'fr', delay: 10.5, likes: 18, author: 440 },
      { text: "le feu d'artifice de minuit était trop beau, merci pour ça", lang: 'fr', delay: 12, likes: 214, author: 122 },
      { text: "quelqu'un a vu Rox au feu d'artifice ou il a eu peur des pétards ?", lang: 'fr', delay: 14, likes: 89, author: 137 },
      { text: "Il était sous un lit. Je ne dirai pas lequel.", lang: 'fr', parent: 18, delay: 21, likes: 402, creator: true },
      { text: "Bonne année à toute la communauté, vous êtes les meilleurs commentaires d'internet", lang: 'fr', delay: 18, likes: 133, author: 151 },
      { text: "🎉🎉🎉", lang: 'fr', delay: 25, likes: 9, author: 269 },
      { text: "mon chien a tremblé toute la nuit avec les pétards, courage à tous ceux qui ont vécu ça", lang: 'fr', delay: 40, likes: 52, author: 232 },
      { text: "pareil ici, la télé à fond et sous la couette avec lui", lang: 'fr', parent: 22, delay: 52, likes: 44, author: 57 },
      { text: "« être sage » on y a tous cru très fort", lang: 'fr', delay: 60, likes: 12, author: 346 },
      { text: "New year, same legend", translation: "Nouvelle année, même légende", lang: 'en', delay: 120, likes: 6, author: 270 },
      { text: "moi ma résolution c'est de plus rater un seul de ses posts", lang: 'fr', delay: 200, likes: 7, author: 464 },
      { text: "Feliz año nuevo desde Madrid 🎉", translation: "Bonne année depuis Madrid 🎉", lang: 'es', delay: 300, likes: 39, author: 195 },
      { text: "Próspero año, pequeño", translation: "Bonne année, petit", lang: 'es', delay: 500, likes: 4, author: 319 },
      { text: "bonne année en retard !!", lang: 'fr', delay: 1100, likes: 3, author: 344 },
      { text: "on est le 2 et je suis sûre qu'il a déjà mangé des nuggets", lang: 'fr', delay: 1800, likes: 46, author: 56 },
      { text: "alors ces résolutions, on en est où ?", lang: 'fr', delay: 4300, likes: 3, author: 259 }
    ],
    'journal-marque-couvertures': [
      { text: "👀👀👀", lang: 'fr', delay: 0.5, likes: 44, author: 204 },
      { text: "« Bientôt » ??? c'est tout ??? on a besoin de détails", lang: 'fr', delay: 1, likes: 274, author: 9 },
      { text: "donc la rumeur du journal était vraie", lang: 'fr', delay: 3, likes: 231, author: 24 },
      { text: "Je ne confirme rien. Je dors, c'est tout.", lang: 'fr', parent: 3, delay: 9, likes: 498, creator: true },
      { text: "c'est quoi ????", lang: 'fr', delay: 4, likes: 69, author: 95 },
      { text: "il « teste des prototypes » depuis trois semaines, quel professionnalisme", lang: 'fr', delay: 5, likes: 203, author: 38 },
      { text: "If this is a blanket brand I'm buying everything", translation: "Si c'est une marque de couvertures, j'achète tout", lang: 'en', delay: 6, likes: 119, author: 55 },
      { text: "il faut une couleur caramel sinon je boycotte", lang: 'fr', delay: 8, likes: 156, author: 69 },
      { text: "et une taille humain svp, on a froid aussi", lang: 'fr', parent: 8, delay: 11, likes: 142, author: 83 },
      { text: "le teasing le moins discret de l'histoire, on voit littéralement une couverture", lang: 'fr', delay: 13, likes: 188, author: 97 },
      { text: "C'est un plaid. Les mots ont un sens.", lang: 'fr', parent: 10, delay: 18, likes: 377, creator: true },
      { text: "j'ai déjà mis une alerte sur la boutique", lang: 'fr', delay: 15, likes: 91, author: 112 },
      { text: "Shelby en égérie ou je n'achète pas", lang: 'fr', delay: 17, likes: 124, author: 128 },
      { text: "The way I gasped. Take my money", translation: "J'en ai eu le souffle coupé. Prenez mon argent", lang: 'en', delay: 20, likes: 83, author: 174 },
      { text: "ça livrera en Belgique j'espère", lang: 'fr', delay: 60, likes: 41, author: 223 },
      { text: "j'ai zoomé sur la photo pendant dix minutes pour rien apprendre de plus", lang: 'fr', delay: 350, likes: 57, author: 184 },
      { text: "¿Ya salió? Vengo todos los días a mirar", translation: "C'est sorti ? Je viens voir tous les jours", lang: 'es', delay: 2500, likes: 35, author: 156 },
      { text: "« bientôt » ça commence à faire long non ?", lang: 'fr', delay: 8000, likes: 29, author: 126 }
    ],
    'journal-regime-star': [
      { text: "miam", lang: 'fr', delay: 0.5, likes: 38, author: 166 },
      { text: "le chef, c'est son humain ou c'est le livreur ?", lang: 'fr', delay: 1, likes: 243, author: 14 },
      { text: "« régime de star » et la photo c'est une assiette pleine", lang: 'fr', delay: 3, likes: 297, author: 29 },
      { text: "Une star a des besoins. Je ne vais pas m'excuser.", lang: 'fr', parent: 3, delay: 8, likes: 512, creator: true },
      { text: "j'ai faim maintenant merci", lang: 'fr', delay: 3, likes: 77, author: 197 },
      { text: "on veut le menu complet, l'article ne dit rien", lang: 'fr', delay: 5, likes: 166, author: 43 },
      { text: "confidentiel = des nuggets, on a compris", lang: 'fr', parent: 6, delay: 7, likes: 221, author: 57 },
      { text: "The chef deserves a raise honestly", translation: "Franchement, le chef mérite une augmentation", lang: 'en', delay: 6, likes: 104, author: 72 },
      { text: "et les croquettes dans tout ça ?", lang: 'fr', delay: 9, likes: 133, author: 86 },
      { text: "Nous ne prononçons pas ce mot ici.", lang: 'fr', parent: 9, delay: 15, likes: 446, creator: true },
      { text: "mon chien a vu la photo et m'a regardée avec reproche", lang: 'fr', delay: 12, likes: 178, author: 101 },
      { text: "il mange mieux que moi en période d'examens", lang: 'fr', delay: 14, likes: 152, author: 115 },
      { text: "le « il se reconnaîtra » est tellement passif-agressif j'adore", lang: 'fr', delay: 17, likes: 97, author: 130 },
      { text: "That plate looks better than my dinner", translation: "Cette assiette a l'air meilleure que mon dîner", lang: 'en', delay: 19, likes: 92, author: 163 },
      { text: "attention quand même à pas trop saler ce qu'on leur donne, c'est pas bon pour leurs reins", lang: 'fr', delay: 35, likes: 63, author: 139 },
      { text: "c'est un post pour rire, je pense que son humain sait ce qu'il fait", lang: 'fr', parent: 15, delay: 44, likes: 58, author: 122 },
      { text: "Yo quiero ese chef en mi casa", translation: "Je veux ce chef chez moi", lang: 'es', delay: 500, likes: 34, author: 108 },
      { text: "j'ai refait la même assiette pour mon chien, il a tout laissé sauf la viande", lang: 'fr', delay: 3000, likes: 41, author: 90 }
    ],
    'journal-refus-cannes': [
      { text: "😴😴😴", lang: 'fr', delay: 0.5, likes: 57, author: 224 },
      { text: "refuser Cannes pour une sieste, la légende", lang: 'fr', delay: 1, likes: 366, author: 6 },
      { text: "« quelque chose de prévu » = le canapé de 14 h à 19 h", lang: 'fr', delay: 3, likes: 289, author: 21 },
      { text: "De 13 h à 20 h. Soyons précis.", lang: 'fr', parent: 3, delay: 9, likes: 534, creator: true },
      { text: "le respect", lang: 'fr', delay: 4, likes: 84, author: 106 },
      { text: "le tapis rouge n'était pas assez moelleux de toute façon", lang: 'fr', delay: 5, likes: 174, author: 36 },
      { text: "Cannes turned down by a chihuahua. Iconic.", translation: "Cannes refusé par un chihuahua. Mythique.", lang: 'en', delay: 6, likes: 201, author: 52 },
      { text: "ils auraient dû s'appeler le Festival de Cannelle, là il serait venu", lang: 'fr', delay: 8, likes: 318, author: 66 },
      { text: "ok celle-là elle est validée", lang: 'fr', parent: 8, delay: 11, likes: 87, author: 80 },
      { text: "J'ai transmis la suggestion à mes avocats.", lang: 'fr', parent: 8, delay: 17, likes: 409, creator: true },
      { text: "imaginez les photographes qui crient « Cannelle ! par ici ! » et lui qui dort", lang: 'fr', delay: 13, likes: 146, author: 95 },
      { text: "l'année prochaine ils t'envoient un coussin avec l'invitation", lang: 'fr', delay: 15, likes: 112, author: 109 },
      { text: "priorités bien gérées, rien à redire", lang: 'fr', delay: 19, likes: 74, author: 124 },
      { text: "I aspire to this level of self-care", translation: "J'aspire à ce niveau de soin de soi", lang: 'en', delay: 22, likes: 71, author: 61 },
      { text: "attendez c'est vrai cette histoire de Cannes ou c'est le journal qui exagère encore ?", lang: 'fr', delay: 55, likes: 46, author: 195 },
      { text: "avec ce journal on sait jamais mais moi je choisis d'y croire", lang: 'fr', parent: 15, delay: 63, likes: 52, author: 123 },
      { text: "Cannes se lo pierde", translation: "Tant pis pour Cannes", lang: 'es', delay: 700, likes: 38, author: 183 },
      { text: "je repense à ce post à chaque fois que j'annule un truc pour rester chez moi", lang: 'fr', delay: 4000, likes: 33, author: 175 }
    ],
    'journal-premier-livre': [
      { text: "QUOI", lang: 'fr', delay: 0.4, likes: 66, author: 133 },
      { text: "UN LIVRE ??? je précommande direct", lang: 'fr', delay: 1, likes: 402, author: 3 },
      { text: "📖❤️", lang: 'fr', delay: 2, likes: 93, author: 233 },
      { text: "« Des biscottes à la gloire » le titre me tue", lang: 'fr', delay: 3, likes: 355, author: 18 },
      { text: "C'est mon histoire. Les biscottes en font partie, malheureusement.", lang: 'fr', parent: 4, delay: 9, likes: 588, creator: true },
      { text: "il a écrit ça avec quelles pattes exactement", lang: 'fr', delay: 5, likes: 267, author: 31 },
      { text: "He wrote a memoir before turning ten. What have I done with my life", translation: "Il a écrit ses mémoires avant ses dix ans. Qu'est-ce que j'ai fait de ma vie", lang: 'en', delay: 6, likes: 188, author: 49 },
      { text: "ça parle de Rox dedans ? il a donné son accord ?", lang: 'fr', delay: 8, likes: 143, author: 62 },
      { text: "Rox apparaît. Il n'a pas été consulté.", lang: 'fr', parent: 8, delay: 15, likes: 471, creator: true },
      { text: "il y aura une édition dédicacée ? une empreinte de patte me suffit", lang: 'fr', delay: 11, likes: 176, author: 78 },
      { text: "j'espère qu'il y a un chapitre entier sur les nuggets", lang: 'fr', delay: 13, likes: 154, author: 93 },
      { text: "deux éditions… il connaît son public", lang: 'fr', delay: 16, likes: 98, author: 107 },
      { text: "le livre est fini au moins ? parce que le connaissant…", lang: 'fr', delay: 18, likes: 231, author: 121 },
      { text: "Il est presque fini. Les détails viendront.", lang: 'fr', parent: 13, delay: 26, likes: 390, creator: true },
      { text: "Will there be an English version? Asking for me", translation: "Il y aura une version anglaise ? Je demande pour moi", lang: 'en', delay: 25, likes: 81, author: 161 },
      { text: "un chien qui sort un livre, on aura vraiment tout vu sur internet", lang: 'fr', delay: 50, likes: 44, author: 118 },
      { text: "t'es pas obligé de l'acheter hein", lang: 'fr', parent: 16, delay: 58, likes: 71, author: 204 },
      { text: "ça ferait un super cadeau de Noël en vrai", lang: 'fr', delay: 240, likes: 59, author: 59 },
      { text: "Lo quiero para mi madre, le encanta este perro", translation: "Je le veux pour ma mère, elle adore ce chien", lang: 'es', delay: 1600, likes: 36, author: 73 }
    ],
    'journal-vraiment-chihuahua': [
      { text: "😂😂", lang: 'fr', delay: 0.5, likes: 48, author: 178 },
      { text: "enfin quelqu'un pose la vraie question", lang: 'fr', delay: 1, likes: 287, author: 13 },
      { text: "c'est un chihuahua, il est juste… compact", lang: 'fr', delay: 3, likes: 219, author: 28 },
      { text: "Compact. Je retiens ce mot. Merci.", lang: 'fr', parent: 3, delay: 8, likes: 463, creator: true },
      { text: "moi je l'aime comme il est", lang: 'fr', delay: 4, likes: 72, author: 154 },
      { text: "faites le test ADN qu'on en finisse", lang: 'fr', delay: 5, likes: 198, author: 42 },
      { text: "non, le mystère fait partie du personnage", lang: 'fr', parent: 6, delay: 7, likes: 131, author: 56 },
      { text: "My vet said the same thing about mine. Turns out he was just well fed", translation: "Mon vétérinaire a dit pareil pour le mien. Il était juste bien nourri", lang: 'en', delay: 6, likes: 177, author: 70 },
      { text: "6 kg de charisme, peu importe la race", lang: 'fr', delay: 9, likes: 244, author: 85 },
      { text: "Shelby dit quoi là-dessus ?", lang: 'fr', delay: 11, likes: 109, author: 99 },
      { text: "Elle dit « petit ». Je ne lui parle plus.", lang: 'fr', parent: 10, delay: 17, likes: 418, creator: true },
      { text: "un chihuahua avec l'ego d'un berger allemand, ça existe", lang: 'fr', delay: 13, likes: 163, author: 114 },
      { text: "moi je dis moitié chihuahua moitié nugget", lang: 'fr', delay: 15, likes: 201, author: 129 },
      { text: "He is whatever he says he is", translation: "Il est ce qu'il dit être", lang: 'en', delay: 21, likes: 86, author: 86 },
      { text: "le mien fait 5 kg et c'est un chihuahua pure race d'après ses papiers, ça existe les grands gabarits", lang: 'fr', delay: 45, likes: 53, author: 135 },
      { text: "oui ils sont souvent plus costauds que ce qu'on croit", lang: 'fr', parent: 15, delay: 54, likes: 39, author: 81 },
      { text: "Chihuahua de corazón, eso es lo que cuenta", translation: "Chihuahua de cœur, c'est ce qui compte", lang: 'es', delay: 380, likes: 34, author: 176 },
      { text: "toujours pas de test ADN, toujours pas de réponse, et ça me va très bien", lang: 'fr', delay: 2200, likes: 41, author: 158 }
    ],
    'journal-cannelle-en-couple': [
      { text: "JE CRIE", lang: 'fr', delay: 0.2, likes: 45, author: 326 },
      { text: "PARDON ???", lang: 'fr', delay: 0.3, likes: 88, author: 51 },
      { text: "😍😍😍", lang: 'fr', delay: 0.5, likes: 38, author: 262 },
      { text: "HE HAS A GIRLFRIEND???", translation: "IL A UNE COPINE ???", lang: 'en', delay: 0.9, likes: 30, author: 320 },
      { text: "« il n'y a rien d'officiel » avec la photo juste au-dessus 😭", lang: 'fr', delay: 1, likes: 421, author: 5 },
      { text: "mon cœur vient de lâcher", lang: 'fr', delay: 1.2, likes: 26, author: 328 },
      { text: "😭😭😭😭", lang: 'fr', delay: 1.5, likes: 104, author: 219 },
      { text: "ON VEUT SON PRÉNOM", lang: 'fr', delay: 2, likes: 388, author: 20 },
      { text: "Non.", lang: 'fr', parent: 8, delay: 7, likes: 702, creator: true },
      { text: "« merci de respecter notre vie privée » dit-il à vingt mille personnes", lang: 'fr', delay: 3, likes: 20, author: 243 },
      { text: "le bisou à travers le grillage, je ne vais pas m'en remettre", lang: 'fr', delay: 4, likes: 312, author: 34 },
      { text: "¡Viva el amor! 💕", translation: "Vive l'amour ! 💕", lang: 'es', delay: 5, likes: 14, author: 349 },
      { text: "donc toutes ces fugues pendant les balades… tout s'explique", lang: 'fr', delay: 6, likes: 276, author: 48 },
      { text: "Je ne ferai aucun commentaire sur mes déplacements.", lang: 'fr', parent: 13, delay: 13, likes: 455, creator: true },
      { text: "Protect them at all costs. This is the love story of the year", translation: "Protégez-les à tout prix. C'est l'histoire d'amour de l'année", lang: 'en', delay: 8, likes: 164, author: 61 },
      { text: "on est jalouses mais on est contentes pour lui", lang: 'fr', delay: 9, likes: 16, author: 440 },
      { text: "Roméo et Juliette mais avec un grillage et des nuggets", lang: 'fr', delay: 10, likes: 297, author: 75 },
      { text: "sa maman est au courant ?", lang: 'fr', delay: 12, likes: 143, author: 89 },
      { text: "apparemment elle n'est pas d'accord d'après l'article…", lang: 'fr', parent: 18, delay: 15, likes: 121, author: 103 },
      { text: "j'espère qu'elle le mérite", lang: 'fr', delay: 16, likes: 10, author: 272 },
      { text: "j'espère surtout qu'IL la mérite, on le connaît", lang: 'fr', parent: 20, delay: 18, likes: 12, author: 277 },
      { text: "laissez-le vivre, il a le droit d'être heureux", lang: 'fr', delay: 17, likes: 186, author: 117 },
      { text: "le journal dit « officiel », lui dit « rien d'officiel », qui croire", lang: 'fr', delay: 19, likes: 132, author: 133 },
      { text: "I was not ready for this today", translation: "Je n'étais pas prête pour ça aujourd'hui", lang: 'en', delay: 20, likes: 97, author: 62 },
      { text: "💔 bon bah voilà", lang: 'fr', delay: 25, likes: 8, author: 307 },
      { text: "elle est de quelle race ? on voit mal sur la photo", lang: 'fr', delay: 40, likes: 62, author: 191 },
      { text: "on s'en fiche de la race, regarde comme ils se regardent", lang: 'fr', parent: 26, delay: 49, likes: 51, author: 196 },
      { text: "My dog is single if she has a sister", translation: "Mon chien est célibataire si elle a une sœur", lang: 'en', delay: 60, likes: 9, author: 429 },
      { text: "c'est mignon mais attention aux grillages, le mien s'est coincé la patte une fois", lang: 'fr', delay: 90, likes: 6, author: 267 },
      { text: "❤️❤️❤️", lang: 'fr', delay: 140, likes: 5, author: 242 },
      { text: "El amor no entiende de vallas", translation: "L'amour ne connaît pas les grillages", lang: 'es', delay: 310, likes: 45, author: 128 },
      { text: "je viens d'apprendre la nouvelle par ma sœur, je suis choquée", lang: 'fr', delay: 500, likes: 7, author: 257 },
      { text: "Still not over this", translation: "Je ne m'en remets toujours pas", lang: 'en', delay: 900, likes: 4, author: 371 },
      { text: "je reviens tous les jours voir s'il y a du nouveau. rien. il protège vraiment sa vie privée", lang: 'fr', delay: 1900, likes: 39, author: 137 },
      { text: "ils sont toujours ensemble ? donnez des nouvelles", lang: 'fr', delay: 3200, likes: 3, author: 459 },
      { text: "le couple de l'année, je maintiens", lang: 'fr', delay: 6000, likes: 2, author: 377 }
    ],
    'journal-cles-enghien': [
      { text: "???", lang: 'fr', delay: 0.5, likes: 47, author: 223 },
      { text: "C'est qui le monsieur à côté de lui ?", lang: 'fr', delay: 1, likes: 233, author: 8 },
      { text: "le maire d'Enghien je crois, il lui a remis les clés de la ville", lang: 'fr', parent: 2, delay: 4, likes: 187, author: 23 },
      { text: "les clés de la ville à un chihuahua, je valide totalement", lang: 'fr', delay: 3, likes: 264, author: 37 },
      { text: "il a demandé quelle porte ça ouvrait j'imagine", lang: 'fr', delay: 5, likes: 221, author: 51 },
      { text: "J'ai demandé. On ne m'a pas répondu clairement.", lang: 'fr', parent: 5, delay: 11, likes: 497, creator: true },
      { text: "A dog getting the keys to the city before any of us. Deserved.", translation: "Un chien qui reçoit les clés de la ville avant nous tous. Mérité.", lang: 'en', delay: 6, likes: 142, author: 65 },
      { text: "la tête qu'il fait 😭", lang: 'fr', delay: 6, likes: 58, author: 135 },
      { text: "Enghien représente 🇧🇪", lang: 'fr', delay: 8, likes: 176, author: 79 },
      { text: "il a l'air de ne pas savoir pourquoi il est là, comme d'habitude", lang: 'fr', delay: 10, likes: 158, author: 94 },
      { text: "Je savais très bien. Il y avait un buffet.", lang: 'fr', parent: 10, delay: 17, likes: 433, creator: true },
      { text: "prochaine étape : une statue sur la grand-place", lang: 'fr', delay: 13, likes: 119, author: 108 },
      { text: "elle existe déjà en or sur sa carte, renseignez-vous", lang: 'fr', parent: 12, delay: 16, likes: 88, author: 123 },
      { text: "Mayor? President? Bodyguard? I need answers", translation: "Le maire ? Un président ? Un garde du corps ? J'ai besoin de réponses", lang: 'en', delay: 24, likes: 76, author: 199 },
      { text: "j'habite à Enghien et j'étais même pas au courant, bravo l'information locale", lang: 'fr', delay: 60, likes: 49, author: 174 },
      { text: "sans légende en plus, il nous laisse nous débrouiller", lang: 'fr', delay: 420, likes: 37, author: 196 },
      { text: "Un perro con llaves de una ciudad. Maravilloso.", translation: "Un chien avec les clés d'une ville. Merveilleux.", lang: 'es', delay: 2600, likes: 31, author: 163 }
    ],
    'journal-collection-couvertures': [
      { text: "ENFIN", lang: 'fr', delay: 0.5, likes: 53, author: 58 },
      { text: "DONC C'ÉTAIT VRAI. je le savais depuis le « Bientôt »", lang: 'fr', delay: 1, likes: 301, author: 10 },
      { text: "« trois façons de ne pas être dérangé » meilleur slogan de l'année", lang: 'fr', delay: 3, likes: 266, author: 25 },
      { text: "Je l'ai écrit moi-même. Entre deux siestes.", lang: 'fr', parent: 3, delay: 9, likes: 478, creator: true },
      { text: "😍😍", lang: 'fr', delay: 3, likes: 66, author: 65 },
      { text: "Caramel pour moi, évidemment", lang: 'fr', delay: 5, likes: 154, author: 39 },
      { text: "Nuit, pour dormir jusqu'à midi sans culpabiliser", lang: 'fr', parent: 6, delay: 7, likes: 132, author: 53 },
      { text: "I need the cream one and I don't even own a dog", translation: "Il me faut la crème et je n'ai même pas de chien", lang: 'en', delay: 6, likes: 117, author: 68 },
      { text: "Shelby a eu la sienne gratuitement ou elle a payé ?", lang: 'fr', delay: 8, likes: 143, author: 82 },
      { text: "Elle a refusé. Puis elle a dormi dessus.", lang: 'fr', parent: 9, delay: 15, likes: 421, creator: true },
      { text: "ça se paie en Nuggets ? je suis ruinée mais j'y vais", lang: 'fr', delay: 11, likes: 97, author: 96 },
      { text: "le plaid officiel du chihuahua officiel, il me le faut", lang: 'fr', delay: 13, likes: 84, author: 111 },
      { text: "Do you ship overseas? Please say yes", translation: "Vous livrez à l'étranger ? Dites oui s'il vous plaît", lang: 'en', delay: 18, likes: 79, author: 116 },
      { text: "c'est doux au moins ? parce que les plaids de marque c'est souvent du carton", lang: 'fr', delay: 42, likes: 48, author: 169 },
      { text: "s'il dort dessus toute la journée c'est que c'est doux, c'est le seul test qui compte", lang: 'fr', parent: 14, delay: 51, likes: 57, author: 227 },
      { text: "Ya pedí la mía, color caramelo", translation: "J'ai déjà commandé la mienne, couleur caramel", lang: 'es', delay: 600, likes: 35, author: 219 },
      { text: "mon chien a adopté la couverture en trente secondes. moi j'ai plus le droit d'y toucher", lang: 'fr', delay: 4500, likes: 42, author: 57 }
    ],
    'cannelle-an-1-001': [
      { text: `oh ils sont minuscules 🥹`, editedText: `oh ils sont minuscules 🥹\n\n(Update : je m'attendais pas à autant de likes merci 😭)`, lang: 'fr', delay: 1, likes: 318, author: 1, edited: true, editAfter: 120 },
      { text: `C'est la première fois qu'on voit Rox aussi petit ici, ça me fait quelque chose`, lang: 'fr', delay: 3, likes: 241, author: 12 },
      { text: `Lequel est Cannelle ? Je les reconnais même pas 😭`, lang: 'fr', delay: 6, likes: 196, author: 21 },
      { text: `Cannelle à gauche je pense, il avait déjà les oreilles plus foncées`, lang: 'fr', parent: 3, delay: 10, likes: 84, author: 32 },
      { text: `non c'est lui à droite, regarde la petite tache sur le museau`, lang: 'fr', parent: 3, delay: 13, likes: 57, author: 44 },
      { text: `This is the sweetest photo he has ever posted`, translation: `C'est la photo la plus mignonne qu'il ait publiée`, lang: 'en', delay: 18, likes: 164, author: 4 },
      { text: `Vous pensez qu'ils avaient quel âge là ?`, editedText: `Vous pensez qu'ils avaient quel âge sur cette photo ? (je parle des deux)`, lang: 'fr', delay: 25, likes: 129, author: 53, edited: true, editAfter: 38 },
      { text: `Maybe three months? Their ears still look way too big for their heads`, translation: `Peut-être trois mois ? Leurs oreilles ont encore l'air beaucoup trop grandes pour leur tête`, lang: 'en', parent: 7, delay: 40, likes: 72, author: 19 },
      { text: `No way, I'd say closer to six months`, translation: `Impossible, je dirais plutôt presque six mois`, lang: 'en', parent: 7, delay: 44, likes: 39, author: 65 },
      { text: `Ils se ressemblaient beaucoup plus quand ils étaient bébés`, lang: 'fr', delay: 70, likes: 105, author: 8 },
      { text: `le petit ventre rond de Rox 😭`, lang: 'fr', delay: 120, likes: 76, author: 29 },
      { text: `Knowing they barely see each other now makes this photo hit differently`, translation: `Savoir qu'ils se voient à peine maintenant rend cette photo encore plus émouvante`, lang: 'en', delay: 180, likes: 183, author: 81 },
      { text: `Vous trouvez vraiment ça mignon ? On dirait deux rats mouillés`, lang: 'fr', delay: 400, likes: 6, author: 91 },
      { text: `Et pourtant tu es restée assez longtemps pour commenter.`, lang: 'fr', parent: 13, delay: 430, likes: 2380, creator: true },
      { text: `IL L'A FINIE EN UNE PHRASE`, lang: 'fr', parent: 14, delay: 500, likes: 911, author: 101 },
      { text: `I was not expecting Cannelle to reply 💀`, translation: `Je ne m'attendais pas à ce que Cannelle réponde 💀`, lang: 'en', parent: 14, delay: 900, likes: 504, author: 70 },
      { text: `Qué foto tan bonita, parecen de peluche`, translation: `Quelle belle photo, on dirait des peluches`, lang: 'es', delay: 3000, likes: 61, author: 5 },
      { text: `Please post more old photos of them`, translation: `S'il te plaît, publie plus de vieilles photos d'eux`, lang: 'en', delay: 15000, likes: 97, author: 122 }
    ],
    'cannelle-an-1-002': [
      { text: `pauvre bébé 😭`, lang: 'fr', delay: 2, likes: 122, author: 3 },
      { text: `Deux jours faut appeler le véto quand même, surtout s'il a mal ou s'il vomit`, lang: 'fr', delay: 4, likes: 286, author: 12 },
      { text: `Oui vraiment, n'attendez pas que ça passe tout seul`, lang: 'fr', parent: 2, delay: 7, likes: 91, author: 32 },
      { text: `Not him giving us a live update on his digestive system 😭`, translation: `Pas lui qui nous fait un direct sur son transit 😭`, lang: 'en', delay: 11, likes: 178, author: 4 },
      { text: `Il mange quoi en ce moment ?`, lang: 'fr', delay: 18, likes: 64, author: 21 },
      { text: `sûrement tout sauf ses croquettes comme d'habitude`, lang: 'fr', parent: 5, delay: 25, likes: 83, author: 44 },
      { text: `Make sure he is drinking and please call a vet if he seems uncomfortable`, translation: `Vérifiez qu'il boit et appelez un vétérinaire s'il semble avoir mal`, lang: 'en', delay: 40, likes: 133, author: 19 },
      { text: `Donne-nous des nouvelles après stp`, lang: 'fr', delay: 70, likes: 109, author: 53 },
      { text: `même ses intestins ont décidé de faire grève`, lang: 'fr', delay: 115, likes: 97, author: 8 },
      { text: `c'est drôle mais en vrai deux jours ça commence à être inquiétant`, lang: 'fr', parent: 9, delay: 150, likes: 54, author: 29 },
      { text: `Does he still want to eat? That's usually the first thing I watch with mine`, translation: `Il a toujours envie de manger ? C'est la première chose que je surveille avec le mien`, lang: 'en', delay: 240, likes: 76, author: 65 },
      { text: `Oui, l'appétit va très bien. Évidemment.`, lang: 'fr', parent: 11, delay: 275, likes: 412, creator: true },
      { text: `la réponse la plus Cannelle possible`, lang: 'fr', parent: 12, delay: 330, likes: 136, author: 70 },
      { text: `I hope he feels better soon`, translation: `J'espère qu'il ira vite mieux`, lang: 'en', delay: 600, likes: 58, author: 81 },
      { text: `Le mien avait avalé un bout de jouet et ça avait commencé comme ça, surveillez bien`, editedText: `Le mien avait avalé un bout de jouet et ça avait commencé comme ça, surveillez bien\n\nEdit : je précise qu'on avait appelé le vétérinaire, je ne conseille pas d'attendre`, lang: 'fr', delay: 1000, likes: 88, author: 91, edited: true, editAfter: 75 },
      { text: `Please don't try random home remedies from the comments`, translation: `N'essayez surtout pas des remèdes trouvés au hasard dans les commentaires`, lang: 'en', delay: 1800, likes: 117, author: 101 },
      { text: `on attend tous la mise à jour caca maintenant voilà où on en est`, lang: 'fr', delay: 4200, likes: 149, author: 114 },
      { text: `Is he feeling better now?`, translation: `Il va mieux maintenant ?`, lang: 'en', delay: 12000, likes: 44, author: 122 }
    ],
    'cannelle-an-1-003': [
      { text: `Il a l'air tellement bien sous sa couette`, lang: 'fr', delay: 3, likes: 104, author: 8 },
      { text: `des fois ils ont juste une journée où ils dorment plus, le mien fait pareil`, lang: 'fr', delay: 8, likes: 72, author: 21 },
      { text: `He looks so peaceful here`, translation: `Il a l'air tellement paisible sur cette photo`, lang: 'en', delay: 14, likes: 86, author: 4 },
      { text: `Ça va quand même ? Le texte est un peu triste`, lang: 'fr', delay: 22, likes: 131, author: 53 },
      { text: `oui j'ai pensé pareil, d'habitude il fait une blague derrière`, lang: 'fr', parent: 4, delay: 31, likes: 48, author: 32 },
      { text: `Ça va mieux ce soir.`, lang: 'fr', parent: 4, delay: 55, likes: 526, creator: true },
      { text: `Take all the rest you need little guy`, translation: `Repose-toi autant qu'il le faut petit bonhomme`, lang: 'en', delay: 80, likes: 118, author: 19 },
      { text: `la photo me donne envie de rentrer chez moi`, lang: 'fr', delay: 130, likes: 59, author: 12 },
      { text: `Mon chihuahua dort beaucoup plus quand il a eu une grosse balade la veille`, lang: 'fr', delay: 210, likes: 67, author: 44 },
      { text: `Mine too, especially when it's cold outside`, translation: `Le mien aussi, surtout quand il fait froid dehors`, lang: 'en', parent: 9, delay: 245, likes: 31, author: 65 },
      { text: `No joke today, just blanket`, translation: `Pas de blague aujourd'hui, juste la couette`, lang: 'en', delay: 430, likes: 95, author: 70 },
      { text: `il a peut-être juste eu une semaine fatigante comme nous tous`, editedText: `il a peut-être juste eu une semaine fatigante comme nous tous\n\nEdit : enfin “nous tous” c'était surtout moi qui projetais ma semaine sur lui 😭`, lang: 'fr', delay: 750, likes: 46, author: 81, edited: true, editAfter: 210 },
      { text: `Cette petite patte qui dépasse 🥹`, lang: 'fr', delay: 1300, likes: 81, author: 91 },
      { text: `I came back to check the update, glad he is okay`, translation: `Je suis revenue voir les nouvelles, contente qu'il aille bien`, lang: 'en', delay: 2600, likes: 42, author: 101 },
      { text: `A veces dormir todo el día es el mejor plan`, translation: `Parfois dormir toute la journée est le meilleur programme`, lang: 'es', delay: 5000, likes: 34, author: 5 },
      { text: `On sous-estime à quel point une photo toute simple peut être belle`, lang: 'fr', delay: 9000, likes: 53, author: 114 },
      { text: `j'espère qu'il a bien récupéré`, lang: 'fr', delay: 18000, likes: 37, author: 122 },
      { text: `This one feels different from his usual posts, in a good way`, translation: `Celle-ci est différente de ses publications habituelles, dans le bon sens`, lang: 'en', delay: 40000, likes: 63, author: 134 }
    ],
    'cannelle-an-1-004': [
      { text: `Encore ???`, lang: 'fr', delay: 2, likes: 146, author: 53 },
      { text: `Là par contre c'est dangereux, une laisse c'est pas pour décorer`, lang: 'fr', delay: 5, likes: 318, author: 8 },
      { text: `Je pense qu'il le sait, le texte a pas l'air de chercher des excuses`, lang: 'fr', parent: 2, delay: 9, likes: 124, author: 12 },
      { text: `Finding the way home is impressive but please don't do that again`, translation: `Retrouver la maison est impressionnant mais ne refais pas ça s'il te plaît`, lang: 'en', delay: 14, likes: 201, author: 4 },
      { text: `le regard au retour devait être TERRIBLE`, lang: 'fr', delay: 23, likes: 173, author: 21 },
      { text: `My dog slipped his harness once and I have never run that fast in my life`, translation: `Mon chien est sorti de son harnais une fois et je n'ai jamais couru aussi vite de ma vie`, lang: 'en', delay: 38, likes: 152, author: 19 },
      { text: `rien que de lire ça j'ai eu le stress`, lang: 'fr', parent: 6, delay: 52, likes: 71, author: 32 },
      { text: `How far did he go?`, translation: `Il est parti jusqu'où ?`, lang: 'en', delay: 85, likes: 66, author: 65 },
      { text: `Pas très loin. Mais assez pour que tout le monde sorte me chercher.`, lang: 'fr', parent: 8, delay: 120, likes: 447, creator: true },
      { text: `au moins il comprend qu'il a fait peur à tout le monde`, lang: 'fr', delay: 190, likes: 119, author: 44 },
      { text: `This is why recall training matters even for small dogs`, translation: `C'est pour ça que le rappel est important même pour les petits chiens`, editedText: `C'est pour ça que le rappel est important même pour les petits chiens\n\nEdit : et un harnais bien ajusté, évidemment, les deux comptent`, lang: 'en', delay: 310, likes: 138, author: 70, edited: true, editAfter: 95 },
      { text: `Il connaît bien le quartier mais une voiture suffit, faut vraiment faire attention`, lang: 'fr', delay: 520, likes: 184, author: 81 },
      { text: `He probably thought everyone was playing chase with him`, translation: `Il a probablement cru que tout le monde jouait à lui courir après`, lang: 'en', delay: 900, likes: 103, author: 91 },
      { text: `le pire c'est qu'ils reviennent tout contents après`, lang: 'fr', delay: 1500, likes: 88, author: 101 },
      { text: `Una vez me pasó y todavía me pongo nerviosa al pensarlo`, translation: `Ça m'est arrivé une fois et j'ai encore peur rien que d'y penser`, lang: 'es', delay: 2500, likes: 57, author: 5 },
      { text: `Glad he is safe. That's the only thing that matters now`, translation: `Heureusement qu'il va bien, c'est tout ce qui compte maintenant`, lang: 'en', delay: 4800, likes: 79, author: 114 },
      { text: `j'espère que le prochain post sera “je suis resté attaché toute la balade”`, lang: 'fr', delay: 11000, likes: 132, author: 122 },
      { text: `He really posted his own apology statement`, translation: `Il a vraiment publié son propre communiqué d'excuses`, lang: 'en', delay: 30000, likes: 94, author: 134 }
    ],
    'cannelle-an-1-005': [
      { text: `mdrrrr l'ambiance devait être glaciale`, lang: 'fr', delay: 2, likes: 157, author: 12 },
      { text: `deux personnes très occupées à ne surtout pas se regarder`, lang: 'fr', delay: 5, likes: 133, author: 8 },
      { text: `I need Shelby's version before I pick a side`, translation: `J'ai besoin de la version de Shelby avant de choisir un camp`, lang: 'en', delay: 9, likes: 214, author: 4 },
      { text: `elle dira qu'elle ne l'a même pas remarqué`, lang: 'fr', parent: 3, delay: 15, likes: 96, author: 21 },
      { text: `She absolutely noticed him`, translation: `Elle l'a totalement remarqué`, lang: 'en', parent: 3, delay: 19, likes: 67, author: 19 },
      { text: `la photo est encore plus drôle que le texte, regardez leurs oreilles`, lang: 'fr', delay: 28, likes: 181, author: 53 },
      { text: `Who looked away first though?`, translation: `Mais qui a détourné le regard en premier ?`, lang: 'en', delay: 43, likes: 89, author: 65 },
      { text: `Elle.`, lang: 'fr', parent: 7, delay: 60, likes: 522, creator: true },
      { text: `source : Cannelle`, lang: 'fr', parent: 8, delay: 72, likes: 248, author: 32 },
      { text: `I don't believe him for one second 😂`, translation: `Je ne le crois pas une seule seconde 😂`, lang: 'en', parent: 8, delay: 86, likes: 147, author: 70 },
      { text: `moi non plus, Shelby a sûrement juste continué sa route`, lang: 'fr', parent: 10, delay: 130, likes: 108, author: 44 },
      { text: `vous sous-estimez la puissance de leur guerre froide`, lang: 'fr', parent: 11, delay: 220, likes: 84, author: 81 },
      { text: `Enemies to friends arc when?`, translation: `C'est pour quand le passage d'ennemis à amis ?`, lang: 'en', delay: 380, likes: 119, author: 91 },
      { text: `jamais et c'est très bien comme ça`, lang: 'fr', parent: 13, delay: 420, likes: 71, author: 101 },
      { text: `This is the most polite argument they have ever had`, translation: `C'est leur dispute la plus polie jusqu'ici`, lang: 'en', delay: 700, likes: 102, author: 114 },
      { text: `On veut une vidéo la prochaine fois`, editedText: `On veut une vidéo la prochaine fois\n\nEdit : même trois secondes, juste assez pour voir lequel des deux fait semblant de ne pas regarder`, lang: 'fr', delay: 1400, likes: 93, author: 122, edited: true, editAfter: 145 },
      { text: `Shelby looked completely unbothered`, translation: `Shelby avait vraiment l'air de s'en moquer`, lang: 'en', delay: 3200, likes: 77, author: 134 },
      { text: `je reviens voir et je rigole toujours autant devant la distance entre les deux`, lang: 'fr', delay: 14000, likes: 55, author: 145 }
    ],
    'cannelle-an-1-006': [
      { text: `LE RETOUR DE LA PELUCHE`, lang: 'fr', delay: 2, likes: 121, author: 1 },
      { text: `elle a vécu cette peluche 😭`, lang: 'fr', delay: 6, likes: 94, author: 12 },
      { text: `Was it lost or did he hide it there himself?`, translation: `Elle était perdue ou c'est lui qui l'avait cachée ?`, lang: 'en', delay: 12, likes: 83, author: 4 },
      { text: `vu sa tête je pense qu'il vient de se rappeler que c'était lui`, lang: 'fr', parent: 3, delay: 20, likes: 47, author: 21 },
      { text: `C'était mon jouet préféré pendant au moins trois jours.`, lang: 'fr', parent: 3, delay: 35, likes: 338, creator: true },
      { text: `trois jours carrément une relation longue durée`, lang: 'fr', parent: 5, delay: 48, likes: 102, author: 32 },
      { text: `My dog gets more excited about an old toy than a new one`, translation: `Mon chien est toujours plus heureux de retrouver un vieux jouet que d'en recevoir un nouveau`, lang: 'en', delay: 90, likes: 66, author: 19 },
      { text: `On peut avoir une photo avant/après parce que là il lui manque la moitié du visage`, lang: 'fr', delay: 170, likes: 79, author: 44 },
      { text: `That toy has stories to tell`, translation: `Cette peluche aurait beaucoup de choses à raconter`, lang: 'en', delay: 420, likes: 58, author: 65 },
      { text: `maintenant il va la garder deux heures puis la reperdre`, lang: 'fr', delay: 900, likes: 71, author: 53 },
      { text: `Encontrar un juguete viejo es como recibir uno nuevo`, translation: `Retrouver un vieux jouet, c'est comme en recevoir un nouveau`, lang: 'es', delay: 2200, likes: 39, author: 5 },
      { text: `Please tell me the toy survived the reunion`, translation: `Dites-moi que le jouet a survécu aux retrouvailles`, lang: 'en', delay: 8000, likes: 44, author: 70 }
    ],
    'cannelle-an-1-007': [
      { text: `oh petit cœur`, lang: 'fr', delay: 3, likes: 87, author: 8 },
      { text: `Le mien a des journées comme ça aussi sans qu'on comprenne pourquoi`, lang: 'fr', delay: 9, likes: 69, author: 12 },
      { text: `He doesn't need to be funny all the time, I like that he shared this`, translation: `Il n'a pas besoin d'être drôle tout le temps, j'aime qu'il ait partagé ça`, lang: 'en', delay: 16, likes: 114, author: 4 },
      { text: `Il s'est passé quelque chose ou c'est juste une mauvaise journée ?`, lang: 'fr', delay: 28, likes: 76, author: 21 },
      { text: `Juste une mauvaise journée.`, lang: 'fr', parent: 4, delay: 45, likes: 301, creator: true },
      { text: `My chi gets extra jumpy when he is tired`, translation: `Mon chihuahua sursaute beaucoup plus quand il est fatigué`, lang: 'en', delay: 85, likes: 51, author: 19 },
      { text: `pareil, ou quand il y a eu trop de bruit dans la journée`, lang: 'fr', parent: 6, delay: 110, likes: 34, author: 32 },
      { text: `Give him a quiet room and his favorite blanket`, translation: `Donnez-lui une pièce calme et sa couverture préférée`, lang: 'en', delay: 190, likes: 63, author: 65 },
      { text: `on peut juste lui envoyer des caresses virtuelles aujourd'hui`, lang: 'fr', delay: 400, likes: 92, author: 44 },
      { text: `Hope tomorrow feels easier little man`, translation: `J'espère que demain sera plus facile petit bonhomme`, lang: 'en', delay: 1000, likes: 56, author: 70 },
      { text: `Ça fait du bien aussi les posts où il ne se passe rien`, lang: 'fr', delay: 3000, likes: 74, author: 81 },
      { text: `Checking back in, I hope he had a calmer evening`, translation: `Je reviens prendre des nouvelles, j'espère que sa soirée était plus calme`, lang: 'en', delay: 12000, likes: 42, author: 91 }
    ],
    'cannelle-an-1-008': [
      { text: `je l'entends d'ici 😭`, lang: 'fr', delay: 1, likes: 264, author: 3 },
      { text: `The tiny wolf has been summoned`, translation: `Le petit loup a été invoqué`, lang: 'en', delay: 3, likes: 238, author: 4 },
      { text: `je suis sûre qu'il était parfaitement dans le ton en plus`, lang: 'fr', delay: 6, likes: 173, author: 12 },
      { text: `Does he do this every single time?`, translation: `Il fait ça à chaque fois ?`, lang: 'en', delay: 11, likes: 95, author: 19 },
      { text: `À chaque sirène. Sans exception.`, lang: 'fr', parent: 4, delay: 17, likes: 406, creator: true },
      { text: `Imagine living next door and getting the full concert every day`, translation: `Imaginez vivre à côté et avoir le concert complet tous les jours`, lang: 'en', parent: 5, delay: 24, likes: 131, author: 65 },
      { text: `franchement je préfère ça aux sirènes seules`, lang: 'fr', parent: 6, delay: 31, likes: 88, author: 32 },
      { text: `Mon chien incline juste la tête, Cannelle lui vit vraiment la musique`, lang: 'fr', delay: 75, likes: 102, author: 44 },
      { text: `Quelqu'un a enregistré ? J'ai besoin d'entendre cette chanson`, lang: 'fr', delay: 170, likes: 62, author: 5 },
      { text: `j'imagine le silence juste après la sirène et ça me termine`, lang: 'fr', delay: 420, likes: 119, author: 53 },
      { text: `La dernière note était forcément personnelle`, lang: 'fr', delay: 1100, likes: 91, author: 70 },
      { text: `on veut le duo avec une deuxième sirène maintenant`, lang: 'fr', delay: 6000, likes: 84, author: 81 }
    ],
    'cannelle-an-1-009': [
      { text: `la gamelle est intacte ça me fume`, lang: 'fr', delay: 2, likes: 142, author: 8 },
      { text: `He is waiting for the real menu`, translation: `Il attend le vrai menu`, lang: 'en', delay: 5, likes: 129, author: 4 },
      { text: `une heure de négociation silencieuse`, lang: 'fr', delay: 9, likes: 98, author: 12 },
      { text: `Est-ce qu'il finit par les manger s'il n'a rien d'autre ?`, lang: 'fr', delay: 16, likes: 83, author: 21 },
      { text: `Non. J'ai beaucoup de patience.`, lang: 'fr', parent: 4, delay: 28, likes: 377, creator: true },
      { text: `soit il gagne soit il attend jusqu'au prochain repas`, lang: 'fr', parent: 5, delay: 39, likes: 111, author: 32 },
      { text: `Mine does the exact same thing and then acts starving`, translation: `Le mien fait exactement pareil puis agit comme s'il mourait de faim`, lang: 'en', delay: 80, likes: 76, author: 19 },
      { text: `par contre s'il refuse souvent faudrait vérifier avec le vétérinaire que tout va bien`, lang: 'fr', delay: 180, likes: 105, author: 44 },
      { text: `This is a battle of wills and I know who will win`, translation: `C'est une bataille de patience et je sais déjà qui va gagner`, lang: 'en', delay: 360, likes: 89, author: 65 },
      { text: `les nuggets ont créé des standards impossibles`, lang: 'fr', delay: 800, likes: 117, author: 53 },
      { text: `Il a mangé depuis ?`, lang: 'fr', delay: 2400, likes: 64, author: 81 },
      { text: `I came for the food update`, translation: `Je suis revenue pour savoir s'il a mangé`, lang: 'en', delay: 9000, likes: 48, author: 70 }
    ],
    'cannelle-an-1-010': [
      { text: `ça me rend triste qu'ils soient si proches et se voient si peu`, lang: 'fr', delay: 3, likes: 113, author: 1 },
      { text: `This is such a simple post but it hurts`, translation: `C'est une publication toute simple mais elle fait mal`, lang: 'en', delay: 8, likes: 106, author: 4 },
      { text: `Vous ne pouvez pas aller le voir ?`, lang: 'fr', delay: 15, likes: 72, author: 12 },
      { text: `C'est compliqué. Je préfère pas en dire plus ici.`, lang: 'fr', parent: 3, delay: 29, likes: 328, creator: true },
      { text: `Vous avez raison de respecter ça, il ne nous doit pas tous les détails`, lang: 'fr', parent: 4, delay: 41, likes: 144, author: 32 },
      { text: `I hope Rox is doing okay`, translation: `J'espère que Rox va bien`, lang: 'en', delay: 90, likes: 81, author: 19 },
      { text: `La Biscotte 🥺 ça faisait longtemps qu'il n'en avait pas parlé`, lang: 'fr', delay: 180, likes: 96, author: 44 },
      { text: `Sometimes family situations are complicated even when you live close`, translation: `Parfois les situations familiales sont compliquées même quand on habite tout près`, lang: 'en', delay: 400, likes: 69, author: 65 },
      { text: `j'espère qu'ils pourront refaire une photo ensemble un jour`, lang: 'fr', delay: 900, likes: 84, author: 53 },
      { text: `Please don't pressure him to explain more`, translation: `Ne le poussez pas à donner plus d'explications`, lang: 'en', delay: 1800, likes: 77, author: 70 },
      { text: `petite pensée pour Rox aussi alors`, lang: 'fr', delay: 4200, likes: 68, author: 81 },
      { text: `I keep thinking about this post`, translation: `Je n'arrête pas de repenser à cette publication`, lang: 'en', delay: 16000, likes: 54, author: 91 }
    ],
    'cannelle-an-1-011': [
      { text: `j'avais jamais remarqué que tu reculais comme ça quand quelqu'un tend la main`, lang: 'fr', delay: 0.1, likes: 184, author: 21 },
      { text: `Le laisser venir de lui-même c'est vraiment le mieux`, lang: 'fr', delay: 1, likes: 312, author: 12 },
      { text: `Oui et surtout ne pas se pencher au-dessus de lui, ça peut être hyper impressionnant pour un petit chien`, lang: 'fr', parent: 2, delay: 3, likes: 126, author: 32 },
      { text: `My rescue dog took almost a year before he stopped hiding from male visitors`, translation: `Mon chien adopté a mis presque un an avant d'arrêter de se cacher quand des hommes venaient`, lang: 'en', delay: 5, likes: 146, author: 4 },
      { text: `Le passage sur celui qui t'a porté dehors m'a serré le cœur`, lang: 'fr', delay: 8, likes: 203, author: 53 },
      { text: `J'ai eu peur sur le moment. Après j'ai compris.`, lang: 'fr', parent: 5, delay: 12, likes: 784, creator: true },
      { text: `merci d'avoir raconté ça sans transformer la peur en blague pour une fois`, lang: 'fr', delay: 18, likes: 229, author: 44 },
      { text: `Par contre faut aussi dire aux gens de ne pas essayer de le toucher sans demander`, lang: 'fr', delay: 25, likes: 97, author: 65 },
      { text: `ça devrait être la base avec tous les chiens en fait`, lang: 'fr', parent: 8, delay: 29, likes: 74, author: 81 },
      { text: `He does not owe strangers physical contact just because he is small and cute`, translation: `Il ne doit pas accepter d'être touché par des inconnus juste parce qu'il est petit et mignon`, lang: 'en', delay: 41, likes: 264, author: 19 },
      { text: `Mon père s'assoit par terre et l'ignore, au bout de dix minutes notre chienne vient le renifler toute seule`, lang: 'fr', delay: 70, likes: 119, author: 91 },
      { text: `c'est exactement ça, faire semblant de pas les calculer marche mieux que les appeler 40 fois`, lang: 'fr', parent: 11, delay: 77, likes: 83, author: 101 },
      { text: `6 kilos mais dans sa tête la personne devant lui fait trois mètres 😭`, lang: 'fr', delay: 130, likes: 105, author: 114 },
      { text: `No pasa nada si necesita tiempo`, translation: `Ce n'est pas grave s'il a besoin de temps`, lang: 'es', delay: 360, likes: 48, author: 5 },
      { text: `Je reviens sur ce post parce qu'il explique tellement bien la différence entre forcer et rassurer`, lang: 'fr', delay: 2400, likes: 71, author: 122 },
      { text: `Hope people around him actually listen to this`, translation: `J'espère que les gens autour de lui en tiendront vraiment compte`, lang: 'en', delay: 8500, likes: 57, author: 134 }
    ],
    'cannelle-an-1-012': [
      { text: "FIRST", lang: 'fr', delay: 0, likes: 17, author: 70 },
      { text: "oh la taille de ses oreilles 😭😭😭", lang: 'fr', delay: 0.2, likes: 326, author: 1 },
      { text: "🥹🥹🥹", lang: 'fr', delay: 0.3, likes: 60, author: 355 },
      { text: "JE FONDS", lang: 'fr', delay: 0.6, likes: 45, author: 462 },
      { text: "I was not emotionally prepared for this", translation: "Je n'étais pas prête émotionnellement pour ça", lang: 'en', delay: 0.8, likes: 30, author: 384 },
      { text: "C'est vraiment Cannelle ? j'arrive pas à le reconnaître", lang: 'fr', delay: 1, likes: 154, author: 21 },
      { text: "oui regarde la couleur autour des yeux, c'est exactement la même", lang: 'fr', parent: 6, delay: 3, likes: 61, author: 32 },
      { text: "non mais regardez-moi cette bouille", lang: 'fr', delay: 2, likes: 22, author: 461 },
      { text: "Qué cosita más bonita 😍", translation: "Quelle petite chose adorable 😍", lang: 'es', delay: 4, likes: 18, author: 441 },
      { text: "Vous diriez qu'il avait quel âge ?", lang: 'fr', delay: 5, likes: 208, author: 53 },
      { text: "Je pense 4 mois maximum", lang: 'fr', parent: 10, delay: 8, likes: 72, author: 44 },
      { text: "Non impossible, à quatre mois les oreilles seraient déjà plus droites", lang: 'fr', parent: 11, delay: 11, likes: 51, author: 65 },
      { text: "ça dépend complètement du chihuahua, les oreilles du mien se sont relevées puis sont retombées pendant les dents", lang: 'fr', parent: 12, delay: 14, likes: 63, author: 81 },
      { text: "Exact, la poussée dentaire peut les faire retomber temporairement", lang: 'fr', parent: 13, delay: 17, likes: 46, author: 91 },
      { text: "mais sa tête fait déjà moins bébé que 4 mois je trouve", lang: 'fr', parent: 14, delay: 20, likes: 29, author: 101 },
      { text: "Peut-être 6 mois alors ?", lang: 'fr', parent: 15, delay: 23, likes: 26, author: 114 },
      { text: "Six mois ça me paraît beaucoup vu ses pattes sur la photo", lang: 'fr', parent: 16, delay: 26, likes: 18, author: 122 },
      { text: "les pattes donnent zéro indication fiable mdrr le mien avait des échasses à 3 mois", lang: 'fr', parent: 17, delay: 29, likes: 37, author: 134 },
      { text: "Donc conclusion scientifique : entre 3 et 7 mois 😂", lang: 'fr', parent: 18, delay: 32, likes: 84, author: 145 },
      { text: "J'avais cinq mois. Vous étiez presque efficaces.", lang: 'fr', parent: 19, delay: 36, likes: 1150, creator: true },
      { text: "IL VIENT DE CLOTURER LE DÉBAT", lang: 'fr', parent: 20, delay: 39, likes: 418, author: 8 },
      { text: "il tenait dans une main à cette époque non ?", lang: 'fr', delay: 6, likes: 12, author: 360 },
      { text: "dans une tasse même", lang: 'fr', parent: 22, delay: 9, likes: 8, author: 356 },
      { text: "Tiny ears, huge attitude. Some things never change", translation: "Petites oreilles, grosse attitude. Certaines choses ne changent jamais", lang: 'en', delay: 13, likes: 25, author: 373 },
      { text: "mon écran de verrouillage vient de changer", lang: 'fr', delay: 19, likes: 9, author: 466 },
      { text: "😭😭😭😭", lang: 'fr', delay: 34, likes: 6, author: 395 },
      { text: "j'ai montré la photo à ma mère elle a dit « on en prend un »", lang: 'fr', delay: 41, likes: 14, author: 288 },
      { text: "préviens ton proprio d'abord", lang: 'fr', parent: 27, delay: 47, likes: 5, author: 287 },
      { text: "The tiny paws omg", translation: "Les toutes petites pattes omg", lang: 'en', delay: 55, likes: 139, author: 4 },
      { text: "Baby Cannelle supremacy", translation: "Suprématie de bébé Cannelle", lang: 'en', delay: 70, likes: 11, author: 454 },
      { text: "il a toujours eu ce regard de celui qui juge", lang: 'fr', delay: 95, likes: 7, author: 377 },
      { text: "On veut tout l'album bébé maintenant", lang: 'fr', delay: 120, likes: 176, author: 12 },
      { text: "trop chou 💛", lang: 'fr', delay: 150, likes: 4, author: 366 },
      { text: "likez mon com svpppp ❤️❤️❤️", lang: 'fr', delay: 180, likes: 43, editedText: "likez mon com svpppp ❤️❤️❤️\n\nEdit : wsh merci pour les likes 😭", author: 207, edited: true, editAfter: 95 },
      { text: "ça donne envie d'adopter mais faut se rappeler qu'un chiot c'est quinze ans d'engagement", lang: 'fr', delay: 210, likes: 16, author: 411 },
      { text: "merci de le dire, les refuges se remplissent après les fêtes", lang: 'fr', parent: 35, delay: 228, likes: 6, author: 407 },
      { text: "Me muero de amor", translation: "Je meurs d'amour", lang: 'es', delay: 340, likes: 3, author: 457 },
      { text: "j'avais oublié à quel point les chiots dorment n'importe comment", lang: 'fr', delay: 500, likes: 68, author: 29 },
      { text: "je suis revenue juste pour revoir cette photo", lang: 'fr', delay: 700, likes: 8, author: 289 },
      { text: "Came back for my daily dose", translation: "Je reviens pour ma dose quotidienne", lang: 'en', delay: 1500, likes: 5, author: 264 },
      { text: "toujours aussi mignon trois jours après, j'ai vérifié", lang: 'fr', delay: 2900, likes: 2, author: 361 },
      { text: "c'est quand la suite de l'album bébé ?", lang: 'fr', delay: 6500, likes: 3, author: 321 }
    ],
    'cannelle-an-1-013': [
      { text: `NUGGETS sans hésiter`, lang: 'fr', delay: 0.1, likes: 134, author: 8 },
      { text: `les crêpes c'est le petit dej les nuggets c'est le dîner pourquoi choisir`, lang: 'fr', delay: 1, likes: 277, author: 12 },
      { text: `Voilà la seule réponse raisonnable`, lang: 'fr', parent: 2, delay: 4, likes: 412, creator: true },
      { text: `This poll is clearly rigged against kibble`, translation: `Ce sondage est clairement truqué contre les croquettes`, lang: 'en', delay: 6, likes: 193, author: 4 },
      { text: `Les croquettes n'étaient même pas candidates mdrrr`, lang: 'fr', parent: 4, delay: 9, likes: 106, author: 21 },
      { text: `En vrai un tout petit bout de crêpe nature ça va, mais les nuggets trop salés faut éviter`, lang: 'fr', delay: 17, likes: 164, author: 44 },
      { text: `merci, je voulais pas casser l'ambiance mais fallait le dire`, lang: 'fr', parent: 6, delay: 22, likes: 58, author: 32 },
      { text: `c'est un sondage pas son menu de la semaine vous respirez jamais ici`, lang: 'fr', parent: 7, delay: 26, likes: 35, author: 65 },
      { text: `On peut rigoler ET rappeler que c'est occasionnel, les deux sont possibles`, lang: 'fr', parent: 8, delay: 31, likes: 91, author: 81 },
      { text: `j'ai voté crêpes uniquement parce que la photo me regarde`, lang: 'fr', delay: 60, likes: 82, author: 53 },
      { text: `Team pancake from the US`, translation: `Équipe crêpe depuis les États-Unis`, lang: 'en', delay: 110, likes: 64, author: 19 },
      { text: `les résultats sont beaucoup trop serrés je prends ça personnellement`, lang: 'fr', delay: 320, likes: 73, author: 91 },
      { text: `j'ai voté nuggets sans réfléchir`, editedText: `j'ai voté nuggets sans réfléchir\n\nEdit : je viens de voir la photo de la crêpe et j'ai changé mon vote`, lang: 'fr', delay: 900, likes: 51, author: 70, edited: true, editAfter: 75 },
      { text: `¿Y por qué no los dos?`, translation: `Et pourquoi pas les deux ?`, lang: 'es', delay: 2100, likes: 42, author: 5 },
      { text: `je suis revenue 3h après et les nuggets ont remonté, la démocratie fonctionne`, lang: 'fr', delay: 4100, likes: 55, author: 101 }
    ],
    'cannelle-an-1-014': [
      { text: `firsttttt`, lang: 'fr', delay: 0, likes: 9, author: 134 },
      { text: `UNE PRISE DE CATCH 😭`, lang: 'fr', delay: 0.2, likes: 402, author: 1 },
      { text: `le jouet a rien commencé du tout il était posé tranquille`, lang: 'fr', delay: 1, likes: 331, author: 12 },
      { text: `Tu n'étais pas là.`, lang: 'fr', parent: 3, delay: 3, likes: 890, creator: true },
      { text: `pardon monsieur le témoin principal`, lang: 'fr', parent: 4, delay: 6, likes: 307, author: 32 },
      { text: `That toy needs a lawyer immediately`, translation: `Ce jouet a immédiatement besoin d'un avocat`, lang: 'en', delay: 9, likes: 218, author: 4 },
      { text: `je le défends gratuitement c'est clairement une attaque non provoquée`, lang: 'fr', parent: 6, delay: 13, likes: 97, author: 44 },
      { text: `Objection, la peluche lui a forcément mis une patte dans l'œil juste avant`, lang: 'fr', parent: 7, delay: 17, likes: 141, author: 53 },
      { text: `elle a une patte en tissu qui bouge pas toute seule 😭`, lang: 'fr', parent: 8, delay: 21, likes: 88, author: 65 },
      { text: `vous êtes vraiment en train de faire le procès d'une peluche`, lang: 'fr', parent: 9, delay: 25, likes: 122, author: 81 },
      { text: `oui et pour l'instant Cannelle perd le procès`, lang: 'fr', parent: 10, delay: 29, likes: 96, author: 91 },
      { text: `Verdict rejeté.`, lang: 'fr', parent: 11, delay: 33, likes: 506, creator: true },
      { text: `J'entends le petit grognement de victoire d'ici 😂`, lang: 'fr', delay: 55, likes: 137, author: 19 },
      { text: `💥💥🐶🐶❤️❤️❤️❤️`, lang: 'fr', delay: 130, likes: 21, author: 237 },
      { text: `Le mien éventre ses jouets en deux minutes, celui-là est encore en bon état franchement`, lang: 'fr', delay: 280, likes: 67, author: 101 },
      { text: `partie 2 svp`, lang: 'fr', delay: 880, likes: 74, author: 114 }
    ],
    'cannelle-an-1-015': [
      { text: `J'ÉTAIS EN TRAIN DE MANGER`, lang: 'fr', delay: 0.1, likes: 296, author: 8 },
      { text: `merci pour cette information capitale vraiment`, lang: 'fr', delay: 1, likes: 151, author: 12 },
      { text: `Fallait pas ouvrir l'application.`, lang: 'fr', parent: 2, delay: 3, likes: 633, creator: true },
      { text: `He posted this and went back under the blanket`, translation: `Il a publié ça puis il est retourné sous la couette`, lang: 'en', delay: 5, likes: 209, author: 4 },
      { text: `On a l'odeur avec le post ou c'est une option premium ?`, lang: 'fr', delay: 9, likes: 342, author: 21 },
      { text: `supprimez avant qu'ils aient l'idée svp`, lang: 'fr', parent: 5, delay: 12, likes: 104, author: 32 },
      { text: `Le mien se retourne pour chercher d'où ça vient alors que C'EST LUI`, lang: 'fr', delay: 18, likes: 188, author: 44 },
      { text: `same et après il nous regarde comme si on était responsables`, lang: 'fr', parent: 7, delay: 22, likes: 73, author: 53 },
      { text: `My chihuahua leaves the room after doing it like he has somewhere urgent to be`, translation: `Mon chihuahua quitte la pièce après comme s'il avait un rendez-vous urgent`, lang: 'en', parent: 8, delay: 27, likes: 115, author: 19 },
      { text: `les nuggets doivent pas aider jdis ça jdis rien`, lang: 'fr', delay: 50, likes: 129, author: 65 },
      { text: `Pas de diffamation alimentaire sous ma publication.`, lang: 'fr', parent: 10, delay: 56, likes: 481, creator: true },
      { text: `mon fils de 8 ans est mort de rire depuis cinq minutes merci Cannelle`, lang: 'fr', delay: 140, likes: 76, author: 81 },
      { text: `I cannot believe this has more comments than the serious post 😭`, translation: `Je n'arrive pas à croire que ça ait plus de commentaires que la publication sérieuse 😭`, lang: 'en', delay: 430, likes: 93, author: 70 },
      { text: `internet was a mistake`, lang: 'en', translation: `Internet était une erreur`, delay: 1200, likes: 61, author: 91 },
      { text: `je viens d'envoyer ça à toute ma famille sans contexte`, lang: 'fr', delay: 3100, likes: 48, author: 101 }
    ],
    'cannelle-an-1-016': [
      { text: `19 minutes sur la même odeur c'est un interrogatoire à ce niveau`, lang: 'fr', delay: 0.1, likes: 271, author: 8 },
      { text: `He was downloading the entire neighborhood update`, translation: `Il téléchargeait toutes les nouvelles du quartier`, lang: 'en', delay: 0.4, likes: 334, author: 4 },
      { text: `On peut savoir ce que c'était au moins ??`, lang: 'fr', delay: 1, likes: 118, author: 21 },
      { text: `Non.`, lang: 'fr', parent: 3, delay: 3, likes: 692, creator: true },
      { text: `merci Cannelle très utile`, lang: 'fr', parent: 4, delay: 6, likes: 205, author: 32 },
      { text: `Probably another dog had passed there recently`, translation: `Un autre chien était probablement passé par là récemment`, lang: 'en', delay: 10, likes: 89, author: 19 },
      { text: `ou un bout de nourriture écrasé, le mien peut rester bloqué dix minutes sur une miette`, lang: 'fr', parent: 6, delay: 14, likes: 73, author: 44 },
      { text: `Dogs can get a surprising amount of information from one scent`, translation: `Les chiens peuvent obtenir énormément d'informations avec une seule odeur`, lang: 'en', parent: 7, delay: 18, likes: 121, author: 65 },
      { text: `oui mais lui il relit clairement le message trois fois`, lang: 'fr', parent: 8, delay: 22, likes: 96, author: 53 },
      { text: `la personne au bout de la laisse mérite une médaille de patience`, lang: 'fr', delay: 35, likes: 147, author: 81 },
      { text: `This is exactly why a ten-minute walk takes us forty minutes`, translation: `C'est exactement pour ça qu'une promenade de dix minutes nous en prend quarante`, lang: 'en', delay: 58, likes: 128, author: 70 },
      { text: `Letting them sniff is enrichment, it is not wasted time`, translation: `Les laisser renifler les stimule, ce n'est pas du temps perdu`, lang: 'en', delay: 95, likes: 162, author: 91 },
      { text: `personne a dit que c'était du temps perdu on rigole juste 😭`, lang: 'fr', parent: 12, delay: 103, likes: 64, author: 101 },
      { text: `I need a follow-up when the investigation is complete`, translation: `J'ai besoin de la suite quand l'enquête sera terminée`, lang: 'en', delay: 260, likes: 77, author: 114 },
      { text: `il est sûrement encore sur place`, lang: 'fr', parent: 14, delay: 275, likes: 51, author: 122 },
      { text: `My beagle would have stayed until tomorrow`, translation: `Mon beagle serait resté jusqu'à demain`, lang: 'en', delay: 900, likes: 46, author: 134 }
    ],
    'cannelle-an-1-017': [
      { text: `Attends ta mère t'a vraiment fait tomber dans les escaliers ?`, lang: 'fr', delay: 0.1, likes: 226, author: 12 },
      { text: `I was not ready for this story at all`, translation: `Je ne m'attendais absolument pas à cette histoire`, lang: 'en', delay: 0.6, likes: 193, author: 4 },
      { text: `Il avait quel âge quand c'est arrivé ?`, lang: 'fr', delay: 2, likes: 97, author: 21 },
      { text: `Je ne m'en souviens pas. J'étais vraiment petit.`, lang: 'fr', parent: 3, delay: 5, likes: 384, creator: true },
      { text: `Les chiots peuvent se bousculer mais un escalier ça reste super dangereux`, lang: 'fr', delay: 9, likes: 284, author: 44 },
      { text: `Please don't romanticize it as a game, he could have been badly hurt`, translation: `Il ne faut pas présenter ça comme un jeu, il aurait pu être gravement blessé`, lang: 'en', delay: 14, likes: 319, author: 19 },
      { text: `Je crois qu'il raconte surtout comment lui l'a vécu, pas que c'était sans danger`, lang: 'fr', parent: 6, delay: 18, likes: 176, author: 32 },
      { text: `Exactly. Dogs do not build the same story around an accident that humans do`, translation: `Exactement. Les chiens ne construisent pas le même récit autour d'un accident que les humains`, lang: 'en', parent: 7, delay: 22, likes: 113, author: 65 },
      { text: `On peut comprendre son point de vue et quand même dire que c'était grave`, lang: 'fr', parent: 8, delay: 26, likes: 141, author: 53 },
      { text: `c'est littéralement ce que tout le monde est en train de dire`, lang: 'fr', parent: 9, delay: 30, likes: 57, author: 81 },
      { text: `I am just glad he was okay afterward`, translation: `Je suis simplement contente qu'il n'ait rien eu après`, lang: 'en', delay: 47, likes: 158, author: 70 },
      { text: `La fin où il retourne jouer comme si de rien n'était c'est tellement un comportement de chiot`, lang: 'fr', delay: 72, likes: 109, author: 91 },
      { text: `When mine was little she fell off the sofa, screamed once, then immediately stole a sock`, translation: `Quand la mienne était petite, elle est tombée du canapé, a crié une fois puis a immédiatement volé une chaussette`, lang: 'en', delay: 115, likes: 132, author: 101 },
      { text: `les bébés ont vraiment aucun instinct de survie`, lang: 'fr', parent: 13, delay: 124, likes: 83, author: 114 },
      { text: `Do you think that accident explains why he can be fearful now?`, translation: `Vous pensez que cet accident explique pourquoi il peut être peureux aujourd'hui ?`, lang: 'en', delay: 310, likes: 76, author: 122 },
      { text: `Impossible à savoir avec certitude, il peut y avoir plein de raisons`, lang: 'fr', parent: 15, delay: 322, likes: 102, author: 134 },
      { text: `Me alegra que no le pasara nada grave`, translation: `Je suis contente qu'il n'ait rien eu de grave`, lang: 'es', delay: 840, likes: 39, author: 5 },
      { text: `J'aime bien quand il raconte un souvenir sans essayer d'en faire une leçon`, lang: 'fr', delay: 2600, likes: 61, author: 145 }
    ],
    'cannelle-an-1-018': [
      { text: `la lumière sur ses oreilles est trop belle`, lang: 'fr', delay: 0.2, likes: 214, author: 1 },
      { text: `This feels like such a quiet little moment`, translation: `Ça ressemble vraiment à un petit moment paisible`, lang: 'en', delay: 0.8, likes: 186, author: 4 },
      { text: `Enfin une photo sans dossier diplomatique derrière`, lang: 'fr', delay: 3, likes: 139, author: 12 },
      { text: `quelle heure il était ? on dirait la lumière de fin d'après-midi`, lang: 'fr', delay: 7, likes: 62, author: 21 },
      { text: `Vers dix-sept heures.`, lang: 'fr', parent: 4, delay: 11, likes: 247, creator: true },
      { text: `I love when accounts post ordinary photos like this`, translation: `J'adore quand les comptes publient des photos ordinaires comme celle-ci`, lang: 'en', delay: 18, likes: 121, author: 19 },
      { text: `bof il se passe rien`, lang: 'fr', delay: 29, likes: 7, author: 91 },
      { text: `bah oui c'est écrit dans la légende justement`, lang: 'fr', parent: 7, delay: 34, likes: 88, author: 32 },
      { text: `Not every post needs a punchline`, translation: `Toutes les publications n'ont pas besoin d'une chute`, lang: 'en', parent: 8, delay: 39, likes: 154, author: 65 },
      { text: `on a le droit de trouver ça un peu vide aussi sans se faire tomber dessus`, lang: 'fr', parent: 9, delay: 44, likes: 45, author: 53 },
      { text: `oui et les autres ont le droit de répondre, personne tombe sur personne là`, lang: 'fr', parent: 10, delay: 49, likes: 51, author: 81 },
      { text: `What camera was this taken with? The colors look really soft`, translation: `Avec quel appareil cette photo a été prise ? Les couleurs sont vraiment douces`, lang: 'en', delay: 85, likes: 73, author: 70 },
      { text: `the tiny shadow of his nose 🥹`, translation: `La toute petite ombre de son museau 🥹`, lang: 'en', delay: 150, likes: 96, author: 101 },
      { text: `ça me donne envie d'ouvrir les fenêtres chez moi`, lang: 'fr', delay: 280, likes: 58, author: 114 },
      { text: `Simple photos are often the ones you keep the longest`, translation: `Les photos simples sont souvent celles qu'on garde le plus longtemps`, lang: 'en', delay: 1100, likes: 82, author: 122 },
      { text: `je reviens et je trouve toujours cette photo apaisante`, lang: 'fr', delay: 5400, likes: 47, author: 134 }
    ],
    'cannelle-an-1-019': [
      { text: "ILS SONT SUR LE MÊME CANAPÉ ???", lang: 'fr', delay: 0.1, likes: 411, author: 8 },
      { text: "QUOI", lang: 'fr', delay: 0.2, likes: 70, author: 276 },
      { text: "This is not a drill, Shelby is within one meter of him", translation: "Ce n'est pas un exercice, Shelby est à moins d'un mètre de lui", lang: 'en', delay: 0.4, likes: 368, author: 4 },
      { text: "😳😳😳", lang: 'fr', delay: 0.5, likes: 55, author: 263 },
      { text: "SCREAMING", translation: "JE HURLE", lang: 'en', delay: 0.7, likes: 40, author: 379 },
      { text: "la distance entre eux me termine on dirait deux collègues obligés de déjeuner ensemble", lang: 'fr', delay: 1, likes: 352, author: 12 },
      { text: "je tire toutes les conclusions désolée", lang: 'fr', delay: 1.5, likes: 35, author: 450 },
      { text: "« ne tirez aucune conclusion » trop tard c'est fait", lang: 'fr', delay: 2, likes: 48, author: 471 },
      { text: "¿Esto es la paz mundial?", translation: "C'est la paix dans le monde ?", lang: 'es', delay: 3, likes: 20, author: 420 },
      { text: "Vous voyez une trêve, moi je vois Shelby qui refuse de quitter SON canapé", lang: 'fr', delay: 4, likes: 177, author: 21 },
      { text: "How do you know it is her sofa?", translation: "Comment tu sais que c'est son canapé ?", lang: 'en', parent: 10, delay: 7, likes: 83, author: 19 },
      { text: "Parce qu'elle est l'ancienne de la maison, ça a déjà été expliqué cent fois", lang: 'fr', parent: 11, delay: 10, likes: 69, author: 32 },
      { text: "Being older does not automatically make every sofa yours 😭", translation: "Être plus âgée ne rend pas automatiquement tous les canapés à toi 😭", lang: 'en', parent: 12, delay: 13, likes: 91, author: 65 },
      { text: "dites ça à Shelby pour voir", lang: 'fr', parent: 13, delay: 16, likes: 104, author: 53 },
      { text: "team Shelby présente 🙋‍♀️", lang: 'fr', delay: 6, likes: 15, author: 405 },
      { text: "team Cannelle, on lâche rien", lang: 'fr', parent: 15, delay: 8, likes: 12, author: 250 },
      { text: "team couch honestly", translation: "team canapé honnêtement", lang: 'en', parent: 15, delay: 9, likes: 6, author: 396 },
      { text: "qui a pris la photo ? cette personne a risqué sa vie", lang: 'fr', delay: 18, likes: 18, author: 344 },
      { text: "She looks completely relaxed though, maybe they are getting used to each other", translation: "Elle a pourtant l'air complètement détendue, ils commencent peut-être à s'habituer l'un à l'autre", lang: 'en', delay: 23, likes: 146, author: 70 },
      { text: "Cannelle a les oreilles en arrière, je suis pas sûre qu'il soit détendu lui", lang: 'fr', parent: 19, delay: 27, likes: 121, author: 44 },
      { text: "Ears back can mean several things depending on the rest of the body", translation: "Les oreilles en arrière peuvent signifier plusieurs choses selon le reste du corps", lang: 'en', parent: 20, delay: 31, likes: 137, author: 91 },
      { text: "on va quand même pas faire une expertise complète sur une seule photo", lang: 'fr', parent: 21, delay: 35, likes: 76, author: 81 },
      { text: "Trop tard, le rapport fait déjà douze pages", lang: 'fr', parent: 22, delay: 39, likes: 188, author: 101 },
      { text: "le coussin entre eux fait office de frontière", lang: 'fr', delay: 25, likes: 9, author: 359 },
      { text: "The side eye. Zoom in on the side eye.", translation: "Le regard en coin. Zoomez sur le regard en coin.", lang: 'en', delay: 44, likes: 22, author: 415 },
      { text: "j'ai zoomé et je regrette pas", lang: 'fr', parent: 25, delay: 50, likes: 7, author: 439 },
      { text: "Combien de temps ils sont restés comme ça ?", lang: 'fr', delay: 55, likes: 114, author: 114 },
      { text: "Onze minutes. Ensuite elle a bougé et j'ai récupéré sa place.", lang: 'fr', parent: 27, delay: 60, likes: 735, creator: true },
      { text: "HE WAITED FOR HER TO LEAVE 😭", translation: "IL A ATTENDU QU'ELLE PARTE 😭", lang: 'en', parent: 28, delay: 64, likes: 281, author: 122 },
      { text: "donc la trêve était juste immobilière", lang: 'fr', parent: 29, delay: 68, likes: 143, author: 134 },
      { text: "chez moi il a fallu huit mois pour que mes deux chiens partagent un canapé, courage à eux", lang: 'fr', delay: 75, likes: 10, author: 404 },
      { text: "❤️❤️", lang: 'fr', delay: 110, likes: 5, author: 416 },
      { text: "c'est la photo de l'année pour moi", lang: 'fr', delay: 160, likes: 13, author: 283 },
      { text: "I still need Shelby's side of the story", translation: "J'ai toujours besoin de la version de Shelby", lang: 'en', delay: 220, likes: 129, author: 145 },
      { text: "Historic moment. I was there.", translation: "Moment historique. J'y étais.", lang: 'en', delay: 300, likes: 6, author: 409 },
      { text: "encadrez-la", lang: 'fr', delay: 420, likes: 4, author: 243 },
      { text: "yo je les ship", lang: 'fr', delay: 500, likes: 4, author: 207 },
      { text: "ce sont des chiens laisse-les tranquilles stp", lang: 'fr', parent: 37, delay: 508, likes: 96, author: 237 },
      { text: "des nouvelles de la trêve ?", lang: 'fr', delay: 900, likes: 9, author: 469 },
      { text: "aux dernières nouvelles chacun a repris son coin", lang: 'fr', parent: 39, delay: 960, likes: 14, author: 383 },
      { text: "Sigo pensando en esta foto", translation: "Je pense encore à cette photo", lang: 'es', delay: 1600, likes: 3, author: 258 },
      { text: "je repasse voir si y'a une suite. toujours pas.", lang: 'fr', delay: 3000, likes: 5, author: 257 },
      { text: "une semaine et toujours aucune déclaration officielle de Shelby", lang: 'fr', delay: 7200, likes: 2, author: 251 }
    ],
    'cannelle-an-1-020': [
      { text: `“répondre quand on m'appelle” toujours pas coché je vois`, lang: 'fr', delay: 0.1, likes: 247, author: 12 },
      { text: `The untouched kibble box is sending me`, translation: `La case des croquettes laissée vide me termine`, lang: 'en', delay: 0.5, likes: 216, author: 4 },
      { text: `3 siestes validées mais sortir du lit non mdrrrr`, lang: 'fr', delay: 2, likes: 181, author: 8 },
      { text: `Pour aller jusqu'au canapé, je suis bien sorti du lit.`, lang: 'fr', parent: 3, delay: 5, likes: 544, creator: true },
      { text: `technically correct is the best kind of correct`, translation: `Techniquement correct, c'est la meilleure façon d'avoir raison`, lang: 'en', parent: 4, delay: 8, likes: 132, author: 19 },
      { text: `Franchement il a accompli plus de choses que moi aujourd'hui`, lang: 'fr', delay: 14, likes: 103, author: 21 },
      { text: `Same and I do not even have three naps to show for it`, translation: `Pareil et je n'ai même pas trois siestes à présenter`, lang: 'en', parent: 6, delay: 18, likes: 84, author: 65 },
      { text: `Vous comptez vraiment chaque sieste ou c'est une estimation ?`, lang: 'fr', delay: 29, likes: 67, author: 44 },
      { text: `At what point does one nap become a full night's sleep?`, translation: `À partir de quand une sieste devient une nuit complète ?`, lang: 'en', parent: 8, delay: 34, likes: 92, author: 70 },
      { text: `quand tu te réveilles et qu'il fait nuit alors qu'il faisait jour avant`, lang: 'fr', parent: 9, delay: 39, likes: 78, author: 53 },
      { text: `non ça c'est juste une sieste réussie`, lang: 'fr', parent: 10, delay: 44, likes: 61, author: 81 },
      { text: `I am stealing this checklist format for tomorrow`, translation: `Je vais reprendre ce format de liste pour demain`, lang: 'en', delay: 75, likes: 58, author: 91 },
      { text: `✅✅✅🐶❤️`, lang: 'fr', delay: 130, likes: 19, author: 207 },
      { text: `j'avais pas vu la case sur les croquettes ptdrrr`, editedText: `j'avais pas vu la case sur les croquettes ptdrrr\n\nEdit : en fait c'est la seule chose qu'il avait vraiment prévu de ne pas faire`, lang: 'fr', delay: 240, likes: 49, author: 101, edited: true, editAfter: 80 },
      { text: `This is basically my Sunday routine`, translation: `C'est pratiquement mon programme du dimanche`, lang: 'en', delay: 700, likes: 71, author: 114 },
      { text: `Mañana terminará lo que falta`, translation: `Il terminera ce qui reste demain`, lang: 'es', delay: 1700, likes: 34, author: 5 },
      { text: `mise à jour demain pour savoir si la case rappel a enfin été cochée ?`, lang: 'fr', delay: 3400, likes: 56, author: 122 }
    ],
    'cannelle-an-1-021': [
      { text: `IL DEVAIT ALLER TELLEMENT VITE`, lang: 'fr', delay: 0, likes: 438, author: 4 },
      { text: `je suis sûre que ses pattes touchaient même plus le sol 😭`, lang: 'fr', delay: 0.2, likes: 367, author: 8 },
      { text: `Ce virage était sûrement plus propre que tout ce que j'ai fait dans ma vie`, lang: 'fr', delay: 0.8, likes: 294, author: 19 },
      { text: `Il court vraiment à combien ?`, lang: 'fr', delay: 2, likes: 181, author: 21 },
      { text: `Assez vite pour ne pas répondre à cette question.`, lang: 'fr', parent: 4, delay: 5, likes: 812, creator: true },
      { text: `Six kilos of pure acceleration`, translation: `Six kilos d'accélération pure`, lang: 'en', delay: 9, likes: 243, author: 65 },
      { text: `j'imagine le bruit des petites griffes au démarrage mdrrrr`, lang: 'fr', delay: 14, likes: 156, author: 32 },
      { text: `S'il vous plaît, filmez-le au ralenti la prochaine fois`, lang: 'fr', delay: 20, likes: 194, author: 70 },
      { text: `même au ralenti il sera encore trop rapide`, lang: 'fr', parent: 8, delay: 25, likes: 118, author: 44 },
      { text: `Small dogs can be ridiculously athletic when they want to be`, translation: `Les petits chiens peuvent être incroyablement sportifs quand ils le veulent`, lang: 'en', delay: 38, likes: 139, author: 91 },
      { text: `quand ils veulent c'est le détail important, demande-lui de venir maintenant il entend plus rien`, lang: 'fr', parent: 10, delay: 44, likes: 102, author: 53 },
      { text: `Was the area fenced? I would be terrified of losing him at that speed`, translation: `L'endroit était clôturé ? J'aurais trop peur de le perdre à cette vitesse`, lang: 'en', delay: 70, likes: 167, author: 101 },
      { text: `Oui, complètement fermé.`, lang: 'fr', parent: 12, delay: 76, likes: 406, creator: true },
      { text: `Parfait. Maintenant je peux relire ça sans paniquer`, lang: 'fr', parent: 13, delay: 81, likes: 124, author: 114 },
      { text: `the little skid at the end 😂`, translation: `Le petit dérapage à la fin 😂`, lang: 'en', delay: 190, likes: 108, author: 122 },
      { text: `on veut la caméra embarquée la prochaine fois`, lang: 'fr', delay: 520, likes: 83, author: 134 },
      { text: `Je suis revenue relire et le dérapage me fait toujours autant rire`, lang: 'fr', delay: 3100, likes: 61, author: 145 }
    ],
    'cannelle-an-1-022': [
      { text: `why does he look personally betrayed by the rain`, translation: `Pourquoi a-t-il l'air personnellement trahi par la pluie ?`, lang: 'en', delay: 0.1, likes: 286, author: 4 },
      { text: `la petite mèche collée sur le front jpp`, lang: 'fr', delay: 0.5, likes: 251, author: 12 },
      { text: `I am sorry but this might be his best photo`, translation: `Désolée mais c'est peut-être sa meilleure photo`, lang: 'en', delay: 1, likes: 318, author: 19 },
      { text: `Supprime.`, lang: 'fr', parent: 3, delay: 3, likes: 701, creator: true },
      { text: `non surtout gardez-la pour toujours`, lang: 'fr', parent: 4, delay: 6, likes: 229, author: 32 },
      { text: `He looks like he just remembered every bad decision he has ever made`, translation: `On dirait qu'il vient de se rappeler toutes ses mauvaises décisions`, lang: 'en', delay: 10, likes: 196, author: 65 },
      { text: `il venait sûrement juste de comprendre qu'il fallait encore rentrer à pied`, lang: 'fr', parent: 6, delay: 15, likes: 103, author: 21 },
      { text: `Did he do the full-body shake immediately after this?`, translation: `Il s'est secoué de tout son corps juste après ?`, lang: 'en', delay: 23, likes: 127, author: 70 },
      { text: `et sur qui surtout`, lang: 'fr', parent: 8, delay: 27, likes: 94, author: 44 },
      { text: `Directly onto the person holding the phone, obviously`, translation: `Directement sur la personne qui tenait le téléphone, évidemment`, lang: 'en', parent: 9, delay: 31, likes: 143, author: 91 },
      { text: `je confirme ils attendent toujours d'être à côté de toi pour se secouer`, lang: 'fr', parent: 10, delay: 36, likes: 88, author: 53 },
      { text: `The wet paw prints behind him are so cute`, translation: `Les petites traces de pattes mouillées derrière lui sont trop mignonnes`, lang: 'en', delay: 65, likes: 116, author: 101 },
      { text: `moi je vois surtout le nettoyage qui arrive derrière`, lang: 'fr', parent: 12, delay: 71, likes: 64, author: 81 },
      { text: `This belongs on a calendar`, translation: `Cette photo mérite d'être dans un calendrier`, lang: 'en', delay: 180, likes: 82, author: 114 },
      { text: `photo de profil svp`, lang: 'fr', delay: 420, likes: 91, author: 122 },
      { text: `He will never forgive whoever posted this`, translation: `Il ne pardonnera jamais à la personne qui a publié ça`, lang: 'en', delay: 1500, likes: 69, author: 134 }
    ],
    'cannelle-an-1-023': [
      { text: `I am glad the other dog was called back quickly`, translation: `Je suis contente que l'autre chien ait été rappelé rapidement`, lang: 'en', delay: 0.2, likes: 239, author: 4 },
      { text: `pauvre Cannelle ça a dû lui paraître énorme`, lang: 'fr', delay: 0.8, likes: 207, author: 8 },
      { text: `This is why dogs should not run up to strangers even if they are friendly`, translation: `C'est pour ça qu'un chien ne doit pas courir vers des inconnus même s'il est gentil`, lang: 'en', delay: 2, likes: 341, author: 19 },
      { text: `Exactement, le propriétaire qui crie “il est gentil” ça n'aide absolument pas`, lang: 'fr', parent: 3, delay: 5, likes: 218, author: 12 },
      { text: `But accidents happen. At least the owner recalled him immediately`, translation: `Mais un accident peut arriver. Au moins son propriétaire l'a rappelé immédiatement`, lang: 'en', parent: 4, delay: 9, likes: 104, author: 65 },
      { text: `un accident oui mais ça n'enlève pas la peur du petit chien en face`, lang: 'fr', parent: 5, delay: 13, likes: 126, author: 32 },
      { text: `personne a dit le contraire, vous cherchez une dispute là`, lang: 'fr', parent: 6, delay: 17, likes: 52, author: 53 },
      { text: `Did Cannelle bark or freeze?`, translation: `Cannelle a aboyé ou il est resté figé ?`, lang: 'en', delay: 24, likes: 98, author: 70 },
      { text: `Je me suis caché derrière des jambes. Après j'ai aboyé.`, lang: 'fr', parent: 8, delay: 29, likes: 473, creator: true },
      { text: `Honestly that sounds like a pretty normal fear response`, translation: `Honnêtement, ça ressemble à une réaction de peur assez normale`, lang: 'en', parent: 9, delay: 34, likes: 137, author: 91 },
      { text: `le courage est arrivé une fois qu'il était à l'abri 😭`, lang: 'fr', parent: 9, delay: 38, likes: 154, author: 21 },
      { text: `My small dog does the same thing and then trembles for ten minutes`, translation: `Mon petit chien fait la même chose puis tremble pendant dix minutes`, lang: 'en', delay: 60, likes: 112, author: 101 },
      { text: `Vous avez continué la balade après ou vous êtes rentrés ?`, lang: 'fr', delay: 95, likes: 73, author: 44 },
      { text: `On a attendu un peu puis j'ai continué à renifler.`, lang: 'fr', parent: 13, delay: 102, likes: 322, creator: true },
      { text: `That is actually a good sign, he was able to recover and keep exploring`, translation: `C'est plutôt bon signe, il a réussi à se calmer et à continuer d'explorer`, lang: 'en', parent: 14, delay: 108, likes: 148, author: 114 },
      { text: `Please do not flood the replies with training advice nobody asked for`, translation: `S'il vous plaît, n'inondez pas les réponses de conseils d'éducation que personne n'a demandés`, lang: 'en', delay: 210, likes: 86, author: 122 },
      { text: `Je vois surtout des gens qui partagent leur expérience pour l'instant`, lang: 'fr', parent: 16, delay: 218, likes: 57, author: 81 },
      { text: `Hope his next walk is completely uneventful`, translation: `J'espère que sa prochaine promenade sera parfaitement tranquille`, lang: 'en', delay: 1100, likes: 79, author: 134 },
      { text: `Ánimo pequeño`, translation: `Courage petit bonhomme`, lang: 'es', delay: 2800, likes: 38, author: 5 }
    ],
    'cannelle-an-1-024': [
      { text: `bonjour le petit nez`, lang: 'fr', delay: 0.2, likes: 173, author: 1 },
      { text: `He has no intention of getting out of there`, translation: `Il n'a aucune intention de sortir de là`, lang: 'en', delay: 0.7, likes: 182, author: 4 },
      { text: `on voit exactement 4% de Cannelle`, lang: 'fr', delay: 2, likes: 148, author: 12 },
      { text: `That is enough to identify him somehow`, translation: `Et pourtant ça suffit pour le reconnaître`, lang: 'en', parent: 3, delay: 5, likes: 97, author: 19 },
      { text: `Il respire comment sous tout ça ?`, lang: 'fr', delay: 9, likes: 61, author: 21 },
      { text: `Dogs usually make themselves a little air pocket under blankets`, translation: `Les chiens se créent généralement une petite poche d'air sous les couvertures`, lang: 'en', parent: 5, delay: 13, likes: 82, author: 65 },
      { text: `et il sort tout seul quand il a trop chaud, le mien fait pareil`, lang: 'fr', parent: 6, delay: 17, likes: 68, author: 32 },
      { text: `This photo made me lower my screen brightness`, translation: `Cette photo m'a donné envie de baisser la luminosité de mon écran`, lang: 'en', delay: 31, likes: 106, author: 70 },
      { text: `chut il dort`, lang: 'fr', parent: 8, delay: 35, likes: 91, author: 53 },
      { text: `I wish I was this comfortable right now`, translation: `J'aimerais être aussi bien installé en ce moment`, lang: 'en', delay: 70, likes: 88, author: 91 },
      { text: `pas de légende pas de discours juste la truffe`, lang: 'fr', delay: 130, likes: 74, author: 44 },
      { text: `The blanket color suits him perfectly`, translation: `La couleur de la couverture lui va parfaitement`, lang: 'en', delay: 260, likes: 57, author: 101 },
      { text: `je vais prendre ça comme signe qu'il faut dormir`, lang: 'fr', delay: 800, likes: 48, author: 114 },
      { text: `Good night from Canada`, translation: `Bonne nuit depuis le Canada`, lang: 'en', delay: 2300, likes: 42, author: 122 },
      { text: `toujours sous la couette six heures après j'imagine`, lang: 'fr', delay: 7200, likes: 33, author: 134 }
    ],
    'cannelle-an-1-025': [
      { text: `FIRST question: how old are you?`, translation: `PREMIÈRE question : quel âge as-tu ?`, lang: 'en', delay: 0, likes: 128, author: 4 },
      { text: `Deux ans.`, lang: 'fr', parent: 1, delay: 2, likes: 614, creator: true },
      { text: `Nuggets ou crêpes si tu dois VRAIMENT choisir ?`, lang: 'fr', delay: 4, likes: 296, author: 8 },
      { text: `Question suivante.`, lang: 'fr', parent: 3, delay: 6, likes: 843, creator: true },
      { text: `The refusal to choose is the answer`, translation: `Son refus de choisir est déjà une réponse`, lang: 'en', parent: 4, delay: 9, likes: 227, author: 19 },
      { text: `Est-ce que Shelby te manque quand tu la vois pas ?`, lang: 'fr', delay: 13, likes: 182, author: 21 },
      { text: `absolument aucune chance qu'il réponde honnêtement à ça`, lang: 'fr', parent: 6, delay: 16, likes: 111, author: 32 },
      { text: `What is the fastest you have ever run?`, translation: `À quelle vitesse as-tu couru au maximum ?`, lang: 'en', delay: 21, likes: 137, author: 65 },
      { text: `Vite. Il n'y avait pas de radar.`, lang: 'fr', parent: 8, delay: 24, likes: 521, creator: true },
      { text: `Can we please get a proper race with a timer one day`, translation: `Est-ce qu'on pourra avoir une vraie course chronométrée un jour ?`, lang: 'en', parent: 9, delay: 28, likes: 149, author: 70 },
      { text: `Tu dors combien d'heures par jour en vrai ?`, lang: 'fr', delay: 34, likes: 118, author: 44 },
      { text: `He is probably asleep right now instead of answering`, translation: `Il dort probablement au lieu de répondre en ce moment`, lang: 'en', parent: 11, delay: 38, likes: 134, author: 91 },
      { text: `Est-ce que tu lis vraiment tous les commentaires ?`, editedText: `Est-ce que tu lis vraiment tous les commentaires ?\n\nEdit : il a liké mais il a pas répondu donc je prends ça pour un oui`, lang: 'fr', delay: 46, likes: 193, author: 53, edited: true, editAfter: 180, cannelleLike: true },
      { text: `Do you still have the first toy you ever owned?`, translation: `Tu as encore le tout premier jouet que tu as eu ?`, lang: 'en', delay: 55, likes: 89, author: 101 },
      { text: `Probably in pieces behind a sofa`, translation: `Probablement en morceaux derrière un canapé`, lang: 'en', parent: 14, delay: 59, likes: 72, author: 114 },
      { text: `Tu pourrais nous reparler de Rox un jour ?`, lang: 'fr', delay: 70, likes: 166, author: 81 },
      { text: `Peut-être. Pas aujourd'hui.`, lang: 'fr', parent: 16, delay: 74, likes: 447, creator: true },
      { text: `Respect that answer and do not keep asking`, translation: `Respectez cette réponse et n'insistez pas`, lang: 'en', parent: 17, delay: 78, likes: 209, author: 122 },
      { text: `Do you know people call you Cannelle with one n sometimes?`, translation: `Tu sais que des gens écrivent parfois Cannelle avec un seul n ?`, lang: 'en', delay: 95, likes: 77, author: 134 },
      { text: `j'avais jamais remarqué et maintenant je vois plus que ça`, lang: 'fr', parent: 19, delay: 101, likes: 63, author: 145 },
      { text: `What sound scares you the most?`, translation: `Quel bruit te fait le plus peur ?`, lang: 'en', delay: 140, likes: 104, author: 157 },
      { text: `La sonnerie quand quelqu'un arrive à la porte.`, lang: 'fr', parent: 21, delay: 146, likes: 358, creator: true },
      { text: `holaaa te queremos desde España ❤️`, translation: `Coucou, on t'aime depuis l'Espagne ❤️`, lang: 'es', delay: 360, likes: 91, author: 5 },
      { text: `like mon commentaire Cannelle stp stp stp`, lang: 'fr', delay: 780, likes: 11, author: 207 },
      { text: `I came back three hours later and he answered exactly five questions 😭`, translation: `Je suis revenue trois heures plus tard et il a répondu à exactement cinq questions 😭`, lang: 'en', delay: 1100, likes: 82, author: 166 }
    ],
    'cannelle-an-1-026': [
      { text: `The color looks so good on him`, translation: `La couleur lui va vraiment bien`, lang: 'en', delay: 0.1, likes: 244, author: 4 },
      { text: `on dirait qu'il attend le verdict du public 😭`, lang: 'fr', delay: 0.5, likes: 196, author: 8 },
      { text: `C'est quoi comme taille ? Mon chihuahua fait presque le même poids`, lang: 'fr', delay: 1, likes: 87, author: 21 },
      { text: `Make sure you can fit two fingers under every strap`, translation: `Vérifiez qu'on peut passer deux doigts sous chaque sangle`, lang: 'en', delay: 4, likes: 203, author: 19 },
      { text: `Sur la deuxième photo ça a l'air bien réglé au niveau du cou`, lang: 'fr', parent: 4, delay: 8, likes: 94, author: 32 },
      { text: `I would loosen the chest strap just a tiny bit`, translation: `Je desserrerais très légèrement la sangle du poitrail`, lang: 'en', parent: 5, delay: 12, likes: 71, author: 65 },
      { text: `sans voir en mouvement c'est difficile à dire`, lang: 'fr', parent: 6, delay: 16, likes: 63, author: 44 },
      { text: `Does he walk normally in it or do the little frozen statue thing?`, translation: `Il marche normalement avec ou il fait la petite statue figée ?`, lang: 'en', delay: 25, likes: 136, author: 70 },
      { text: `J'ai fait la statue pendant trente secondes. Après ça allait.`, lang: 'fr', parent: 8, delay: 31, likes: 428, creator: true },
      { text: `thirty seconds is honestly a quick acceptance`, translation: `Trente secondes, c'est franchement une acceptation rapide`, lang: 'en', parent: 9, delay: 36, likes: 89, author: 91 },
      { text: `le mien tombe carrément sur le côté dès qu'on lui met un manteau`, lang: 'fr', parent: 10, delay: 42, likes: 107, author: 53 },
      { text: `Please show it outside in daylight too`, translation: `Montrez-le aussi dehors à la lumière du jour`, lang: 'en', delay: 75, likes: 74, author: 101 },
      { text: `j'aurais choisi une couleur plus foncée perso`, lang: 'fr', delay: 140, likes: 22, author: 81 },
      { text: `I like that it is bright enough to see during evening walks`, translation: `J'aime justement qu'il soit assez clair pour être visible pendant les promenades du soir`, lang: 'en', parent: 13, delay: 147, likes: 91, author: 114 },
      { text: `validé mais uniquement s'il arrête de mâcher la laisse avec`, lang: 'fr', delay: 420, likes: 69, author: 122 },
      { text: `Update after the first walk please`, translation: `On veut une mise à jour après la première promenade`, lang: 'en', delay: 1200, likes: 58, author: 134 }
    ],
    'cannelle-an-1-027': [
      { text: "THIS IS HUGE NEWS", translation: "C'EST UNE ÉNORME NOUVELLE", lang: 'en', delay: 0, likes: 381, author: 4 },
      { text: "PARDON ?", lang: 'fr', delay: 0.2, likes: 50, author: 288 },
      { text: "je demande une preuve vidéo", lang: 'fr', delay: 0.3, likes: 329, author: 12 },
      { text: "😱😱", lang: 'fr', delay: 0.5, likes: 42, author: 466 },
      { text: "lui ??? une croquette ???", lang: 'fr', delay: 0.8, likes: 30, author: 302 },
      { text: "One single kibble or an actual portion? Important distinction", translation: "Une seule croquette ou une vraie portion ? La différence est importante", lang: 'en', delay: 1, likes: 274, author: 19 },
      { text: "Une.", lang: 'fr', parent: 6, delay: 3, likes: 1034, creator: true },
      { text: "PTDRRRRR tout ce cinéma pour UNE", lang: 'fr', parent: 7, delay: 6, likes: 487, author: 8 },
      { text: "I knew there had to be a catch", translation: "Je savais qu'il y avait un piège", lang: 'en', parent: 7, delay: 9, likes: 212, author: 65 },
      { text: "Mark the calendar", translation: "Notez la date", lang: 'en', delay: 2, likes: 24, author: 395 },
      { text: "le mien pareil, il trie les croquettes et laisse les vertes", lang: 'fr', delay: 5, likes: 12, author: 247 },
      { text: "les vertes sont toujours les victimes", lang: 'fr', parent: 11, delay: 8, likes: 6, author: 443 },
      { text: "Elle était tombée à côté d'un nugget ou quoi", lang: 'fr', delay: 14, likes: 191, author: 21 },
      { text: "Elle avait touché un morceau de crêpe.", lang: 'fr', parent: 13, delay: 18, likes: 772, creator: true },
      { text: "CASE CLOSED", translation: "AFFAIRE CLASSÉE", lang: 'en', parent: 14, delay: 22, likes: 298, author: 70 },
      { text: "donc techniquement il a mangé une crêpe avec supplément croquette", lang: 'fr', parent: 14, delay: 26, likes: 245, author: 32 },
      { text: "Histórico", translation: "Historique", lang: 'es', delay: 30, likes: 15, author: 361 },
      { text: "This does not count and everyone knows it", translation: "Ça ne compte pas et tout le monde le sait", lang: 'en', delay: 40, likes: 143, author: 91 },
      { text: "si ça compte, le titre ne promettait pas qu'il l'avait appréciée", lang: 'fr', parent: 18, delay: 45, likes: 98, author: 44 },
      { text: "je veux le nom de la marque, c'est un exploit", lang: 'fr', delay: 60, likes: 8, author: 326 },
      { text: "Please do not start a daily kibble counter now", translation: "Ne lancez surtout pas un compteur quotidien de croquettes maintenant", lang: 'en', delay: 90, likes: 127, author: 101 },
      { text: "jour 1 : une croquette accidentelle", lang: 'fr', parent: 21, delay: 96, likes: 86, author: 53 },
      { text: "😂😂😂", lang: 'fr', delay: 130, likes: 5, author: 356 },
      { text: "attention quand même, un chien qui boude ses croquettes longtemps faut en parler au véto", lang: 'fr', delay: 200, likes: 10, author: 398 },
      { text: "il mange très bien t'inquiète, il est juste difficile", lang: 'fr', parent: 24, delay: 215, likes: 7, author: 464 },
      { text: "Tomorrow he will be back to pretending the bowl does not exist", translation: "Demain il recommencera à faire comme si la gamelle n'existait pas", lang: 'en', delay: 650, likes: 73, author: 114 },
      { text: "Any updates on croquette number two?", translation: "Des nouvelles de la croquette numéro deux ?", lang: 'en', delay: 1300, likes: 4, author: 292 },
      { text: "toujours bloqué à une je suppose", lang: 'fr', delay: 4000, likes: 3, author: 379 }
    ],
    'cannelle-an-1-028': [
      { text: `Rox avait déjà la patte sur le jouet 😭`, lang: 'fr', delay: 0.1, likes: 263, author: 8 },
      { text: `They were so tiny compared with that toy`, translation: `Ils étaient minuscules à côté de ce jouet`, lang: 'en', delay: 0.6, likes: 238, author: 4 },
      { text: `C'est Cannelle à droite cette fois ?`, lang: 'fr', delay: 2, likes: 116, author: 21 },
      { text: `Yes, Rox has the rounder face in the older photos`, translation: `Oui, Rox a le visage plus rond sur les anciennes photos`, lang: 'en', parent: 3, delay: 5, likes: 87, author: 19 },
      { text: `vous êtes devenus experts de leurs photos bébé maintenant`, lang: 'fr', parent: 4, delay: 9, likes: 102, author: 32 },
      { text: `Did they actually share it or fight over it?`, translation: `Ils le partageaient vraiment ou ils se disputaient avec ?`, lang: 'en', delay: 14, likes: 146, author: 65 },
      { text: `On le partageait très mal.`, lang: 'fr', parent: 6, delay: 18, likes: 491, creator: true },
      { text: `at least he is honest 😂`, translation: `Au moins il est honnête 😂`, lang: 'en', parent: 7, delay: 22, likes: 164, author: 70 },
      { text: `mon frère et moi avec la télécommande`, lang: 'fr', parent: 7, delay: 27, likes: 133, author: 44 },
      { text: `I love that neither of them is looking at the camera`, translation: `J'adore qu'aucun des deux ne regarde l'appareil`, lang: 'en', delay: 45, likes: 112, author: 91 },
      { text: `la photo fait vraiment souvenir retrouvé dans un vieux téléphone`, lang: 'fr', delay: 80, likes: 98, author: 53 },
      { text: `Do you still have the toy?`, translation: `Vous avez encore ce jouet ?`, lang: 'en', delay: 130, likes: 76, author: 101 },
      { text: `vu l'état déjà sur la photo je pense qu'on connaît la réponse`, lang: 'fr', parent: 12, delay: 136, likes: 68, author: 81 },
      { text: `This one feels happy and sad at the same time`, translation: `Cette photo est joyeuse et triste en même temps`, lang: 'en', delay: 310, likes: 141, author: 114 },
      { text: `j'espère qu'un jour ils auront une nouvelle photo ensemble`, lang: 'fr', delay: 900, likes: 107, author: 122 },
      { text: `Qué bonito recuerdo`, translation: `Quel beau souvenir`, lang: 'es', delay: 2700, likes: 44, author: 5 }
    ],
    'cannelle-an-1-029': [
      { text: `Reading this made my stomach drop even though I knew he got home`, translation: `J'ai eu un nœud au ventre en lisant alors que je savais qu'il était rentré`, lang: 'en', delay: 0.2, likes: 287, author: 4 },
      { text: `le moment où il entend plus personne derrière lui ça fait trop peur`, lang: 'fr', delay: 0.8, likes: 249, author: 12 },
      { text: `Did he follow his own scent back or recognize the streets?`, translation: `Il a suivi sa propre odeur ou reconnu les rues pour revenir ?`, lang: 'en', delay: 2, likes: 177, author: 19 },
      { text: `Je reconnaissais les endroits. Et certaines odeurs.`, lang: 'fr', parent: 3, delay: 5, likes: 536, creator: true },
      { text: `That is impressive but also terrifying`, translation: `C'est impressionnant mais aussi terrifiant`, lang: 'en', parent: 4, delay: 9, likes: 194, author: 65 },
      { text: `Une voiture et ça pouvait finir autrement, faut vraiment sécuriser le harnais`, lang: 'fr', delay: 14, likes: 304, author: 21 },
      { text: `The post literally says they changed the equipment afterward`, translation: `La publication dit justement qu'ils ont changé l'équipement après`, lang: 'en', parent: 6, delay: 18, likes: 126, author: 70 },
      { text: `rappeler le danger c'est pas attaquer la personne non plus`, lang: 'fr', parent: 7, delay: 22, likes: 97, author: 32 },
      { text: `No, but repeating it under every comment is not helping anyone`, translation: `Non, mais le répéter sous chaque commentaire n'aide personne`, lang: 'en', parent: 8, delay: 26, likes: 83, author: 91 },
      { text: `vous pouvez peut-être arrêter là tous les deux`, lang: 'fr', parent: 9, delay: 30, likes: 119, author: 44 },
      { text: `My dog got loose once and came straight back to our building entrance`, translation: `Mon chien s'est échappé une fois et est revenu directement devant notre immeuble`, lang: 'en', delay: 48, likes: 153, author: 101 },
      { text: `le soulagement quand tu les vois revenir est indescriptible`, lang: 'fr', parent: 11, delay: 54, likes: 136, author: 53 },
      { text: `Why did he stop running in the end?`, translation: `Pourquoi s'est-il arrêté de courir finalement ?`, lang: 'en', delay: 75, likes: 91, author: 114 },
      { text: `Je ne savais plus où aller. Alors j'ai réfléchi.`, lang: 'fr', parent: 13, delay: 81, likes: 412, creator: true },
      { text: `that sentence is going to stay with me`, translation: `Cette phrase va me rester en tête`, lang: 'en', parent: 14, delay: 86, likes: 172, author: 122 },
      { text: `Maintenant il a une médaille avec un numéro au moins ?`, lang: 'fr', delay: 180, likes: 74, author: 81 },
      { text: `I am glad they learned from it without turning the story into a cute escape adventure`, translation: `Je suis contente qu'ils en aient tiré quelque chose sans transformer ça en petite aventure mignonne`, lang: 'en', delay: 720, likes: 128, author: 134 },
      { text: `ça finit bien mais j'espère vraiment qu'il ne recommencera jamais`, lang: 'fr', delay: 2400, likes: 89, author: 145 }
    ],
    'cannelle-an-1-030': [
      { text: `I GASPED`, translation: `J'AI RETENU MON SOUFFLE`, lang: 'en', delay: 0, likes: 326, author: 4 },
      { text: `j'imagine le regard vers les témoins juste après 😭😭`, lang: 'fr', delay: 0.3, likes: 291, author: 8 },
      { text: `Tu ne t'es pas fait mal au moins ?`, lang: 'fr', delay: 1, likes: 211, author: 19 },
      { text: `Non. J'ai seulement perdu ma dignité.`, lang: 'fr', parent: 3, delay: 4, likes: 784, creator: true },
      { text: `the dignity was gone before the jump honestly`, translation: `Honnêtement, la dignité était déjà partie avant le saut`, lang: 'en', parent: 4, delay: 8, likes: 238, author: 65 },
      { text: `il avait clairement mal calculé la distance`, lang: 'fr', delay: 13, likes: 147, author: 21 },
      { text: `Small dogs should be careful jumping off furniture because of their joints`, translation: `Les petits chiens doivent faire attention aux sauts depuis les meubles à cause de leurs articulations`, lang: 'en', delay: 20, likes: 184, author: 70 },
      { text: `il saute pour monter et il tombe sur une couverture, respirez un peu`, lang: 'fr', parent: 7, delay: 25, likes: 93, author: 32 },
      { text: `The comment is just a general reminder, nobody said he was injured`, translation: `Le commentaire est seulement un rappel général, personne n'a dit qu'il était blessé`, lang: 'en', parent: 8, delay: 30, likes: 108, author: 91 },
      { text: `je parie que ses deux pattes arrière ont abandonné en même temps`, lang: 'fr', delay: 44, likes: 173, author: 44 },
      { text: `C'est exactement comme ça que je l'imagine et j'en ris depuis dix minutes`, lang: 'fr', parent: 10, delay: 49, likes: 131, author: 101 },
      { text: `il a réessayé après ?`, lang: 'fr', delay: 78, likes: 84, author: 53 },
      { text: `Trois secondes plus tard. Je n'en dirai pas plus.`, lang: 'fr', parent: 12, delay: 84, likes: 529, creator: true },
      { text: `ON VEUT LE RÉCIT DE LA DEUXIÈME TENTATIVE`, lang: 'fr', parent: 13, delay: 89, likes: 207, author: 114 },
      { text: `racontez la version longue svp`, lang: 'fr', delay: 310, likes: 112, author: 122 },
      { text: `He definitely made it the second time and wants us to know`, translation: `Il a forcément réussi la deuxième fois et il veut qu'on le sache`, lang: 'en', delay: 1100, likes: 76, author: 134 }
    ],
    'cannelle-an-1-031': [
      { text: `Firsttt 😭`, translation: `Première 😭`, lang: 'en', delay: 0, likes: 9, author: 207 },
      { text: `Le mien refuse de boire si l'eau est dans une gamelle en métal. Monsieur accepte uniquement la céramique`, lang: 'fr', delay: 0.4, likes: 218, author: 12 },
      { text: `pareil ici mais j'ai découvert que c'était le bruit de sa médaille contre le bord qui lui faisait peur`, lang: 'fr', parent: 2, delay: 1.2, likes: 73, author: 32 },
      { text: `attends je vais enlever son collier pour tester`, lang: 'fr', parent: 3, delay: 3, likes: 18, author: 12, edited: true, editedText: `attends je vais enlever son collier pour tester\n\nEdit : c'était vraiment ça 😭`, editAfter: 42 },
      { text: `My dog will not walk past a parked scooter. Moving scooter? Fine. Parked scooter? Absolutely not`, translation: `Mon chien refuse de passer devant une trottinette garée. Une trottinette qui roule ? Aucun problème. Garée ? Absolument pas`, lang: 'en', delay: 5, likes: 184, author: 19 },
      { text: `Le mien ne mange pas si quelqu'un le regarde, faut littéralement quitter la cuisine`, lang: 'fr', delay: 9, likes: 127, author: 21 },
      { text: `j'avais jamais entendu ça, même une personne qu'il connaît ?`, lang: 'fr', parent: 6, delay: 13, likes: 5, author: 44 },
      { text: `même moi mdr il attend que je tourne le dos`, lang: 'fr', parent: 7, delay: 17, likes: 2, author: 21 },
      { text: `Ça s'appelle vouloir dîner en paix et je le comprends.`, lang: 'fr', parent: 8, delay: 24, likes: 486, creator: true },
      { text: `Cannelle qui défend le droit à l'intimité pendant les repas 💀`, lang: 'fr', parent: 9, delay: 29, likes: 64, author: 53 },
      { text: `He refuses to go outside when the pavement is wet, but he will jump straight into a muddy puddle`, translation: `Il refuse de sortir quand le trottoir est mouillé, mais il saute directement dans une flaque de boue`, lang: 'en', delay: 41, likes: 153, author: 65 },
      { text: `les règles sont différentes quand la saleté est choisie`, lang: 'fr', parent: 11, delay: 46, likes: 7, author: 81 },
      { text: `Mon chihuahua ne descend pas une marche s'il y a une ombre dessus. Une ombre.`, lang: 'fr', delay: 70, likes: 98, author: 91 },
      { text: `What is Cannelle's answer though? Apart from kibble because that one is too easy`, translation: `Et la réponse de Cannelle alors ? À part les croquettes parce que ce serait trop facile`, lang: 'en', delay: 96, likes: 205, author: 101 },
      { text: `Marcher directement jusqu'à une destination sans vérifier chaque odeur disponible.`, lang: 'fr', parent: 14, delay: 118, likes: 539, creator: true },
      { text: `au moins il a posé une vraie question ET donné une vraie réponse aujourd'hui`, lang: 'fr', parent: 15, delay: 126, likes: 31, author: 114 },
      { text: `El mío tiene miedo de su propio reflejo en la puerta del horno`, translation: `Le mien a peur de son propre reflet dans la porte du four`, lang: 'es', delay: 310, likes: 42, author: 5 },
      { text: `I came for the answers and now I have a list of seventeen new things dogs can be suspicious of`, translation: `Je suis venue lire les réponses et j'ai maintenant une liste de dix-sept nouvelles choses dont les chiens peuvent se méfier`, lang: 'en', delay: 980, likes: 76, author: 134 }
    ],
    'cannelle-an-1-032': [
      { text: `mais cette OREILLE 😭`, lang: 'fr', delay: 0.2, likes: 284, author: 8 },
      { text: `No caption needed, this face says everything`, translation: `Pas besoin de légende, cette tête dit tout`, lang: 'en', delay: 0.8, likes: 226, author: 4 },
      { text: `Il venait de se réveiller ou il est juste complètement ailleurs ?`, lang: 'fr', delay: 2, likes: 117, author: 21 },
      { text: `les deux peuvent être vrais`, lang: 'fr', parent: 3, delay: 5, likes: 3, author: 32 },
      { text: `The little leaf on his nose makes the whole picture`, translation: `La petite feuille sur son museau fait toute la photo`, lang: 'en', delay: 9, likes: 173, author: 19 },
      { text: `j'avais même pas vu la feuille avant ton commentaire`, lang: 'fr', parent: 5, delay: 14, likes: 5, author: 44 },
      { text: `maintenant je vois plus qu'elle`, lang: 'fr', parent: 6, delay: 18, likes: 1, author: 53 },
      { text: `On dirait une photo prise juste après qu'il a entendu son prénom`, lang: 'fr', delay: 27, likes: 92, author: 12 },
      { text: `Is one ear always floppier or is it just the angle?`, translation: `Il a toujours une oreille plus pliée ou c'est seulement l'angle ?`, lang: 'en', delay: 38, likes: 81, author: 65 },
      { text: `je pense qu'elle était pliée parce qu'il dormait dessus`, lang: 'fr', parent: 9, delay: 44, likes: 2, author: 81 },
      { text: `non sur d'autres photos elle fait déjà ça quand il est fatigué`, lang: 'fr', parent: 10, delay: 51, likes: 7, author: 91 },
      { text: `vous avez une mémoire beaucoup trop précise de ses oreilles`, lang: 'fr', parent: 11, delay: 59, likes: 18, author: 101 },
      { text: `oui`, lang: 'fr', parent: 12, delay: 63, likes: 0, author: 91 },
      { text: `This might be my favorite photo of him and nothing is even happening`, translation: `C'est peut-être ma photo préférée de lui alors qu'il ne se passe absolument rien`, lang: 'en', delay: 110, likes: 138, author: 70 },
      { text: `c'est justement pour ça qu'elle est belle, on dirait pas qu'on l'a fait poser`, lang: 'fr', parent: 14, delay: 118, likes: 6, author: 114 },
      { text: `il a laissé la feuille combien de temps sur son nez ?`, lang: 'fr', delay: 260, likes: 46, author: 122 },
      { text: `Qué luz tan bonita, parece una foto de película`, translation: `Quelle belle lumière, on dirait une photo de film`, lang: 'es', delay: 850, likes: 61, author: 15 }
    ],
    'cannelle-an-1-033': [
      { text: `ptdrrrr le sac avait l'air louche faut dire`, lang: 'fr', delay: 0.1, likes: 197, author: 8 },
      { text: `In his defense, it was definitely not there yesterday`, translation: `Pour sa défense, il n'était vraiment pas là hier`, lang: 'en', delay: 0.7, likes: 164, author: 4 },
      { text: `Les objets nouveaux au mauvais endroit ça peut vraiment les perturber`, lang: 'fr', delay: 2, likes: 121, author: 21 },
      { text: `oui le mien aboie sur les cartons jusqu'à ce que je les touche devant lui`, lang: 'fr', parent: 3, delay: 6, likes: 4, author: 32 },
      { text: `Same with mine. I have to introduce every new vacuum cleaner like a family member`, translation: `Pareil avec le mien. Je dois présenter chaque nouvel aspirateur comme un membre de la famille`, lang: 'en', parent: 4, delay: 11, likes: 6, author: 19 },
      { text: `tu lui as présenté le sac au moins ?`, lang: 'fr', delay: 18, likes: 83, author: 44 },
      { text: `Non. Il est parti avant la fin de l'enquête.`, lang: 'fr', parent: 6, delay: 24, likes: 432, creator: true },
      { text: `donc le suspect est toujours dans la maison ???`, lang: 'fr', parent: 7, delay: 29, likes: 11, author: 53 },
      { text: `Call the authorities immediately`, translation: `Appelez les autorités immédiatement`, lang: 'en', parent: 8, delay: 34, likes: 2, author: 65 },
      { text: `Ça me rassure un peu qu'un chien connu ait lui aussi peur des sacs-poubelle`, lang: 'fr', delay: 55, likes: 69, author: 81 },
      { text: `connu ou pas ça reste un chihuahua de 6 kg face à un sac de 30 litres`, lang: 'fr', parent: 10, delay: 62, likes: 5, author: 91 },
      { text: `Did he bark from a safe distance or go right up to it?`, translation: `Il aboyait à bonne distance ou il s'est approché ?`, lang: 'en', delay: 88, likes: 57, author: 101 },
      { text: `vu le personnage je vote pour trois mètres minimum`, lang: 'fr', parent: 12, delay: 94, likes: 7, author: 114 },
      { text: `Deux mètres.`, lang: 'fr', parent: 13, delay: 101, likes: 311, creator: true },
      { text: `Respeto la corrección`, translation: `Je respecte la correction`, lang: 'es', parent: 14, delay: 106, likes: 1, author: 25 },
      { text: `demain il va passer devant comme si rien ne s'était passé`, lang: 'fr', delay: 390, likes: 52, author: 134 }
    ],
    'cannelle-an-1-034': [
      { text: `Je pensais pas qu'une odeur pouvait rester aussi longtemps au même endroit`, lang: 'fr', delay: 1, likes: 183, author: 12 },
      { text: `A dog's map of a neighborhood must be completely different from ours`, translation: `La carte qu'un chien se fait du quartier doit être complètement différente de la nôtre`, lang: 'en', delay: 3, likes: 236, author: 4 },
      { text: `Ils peuvent reconnaître des lieux grâce à un mélange d'odeurs, de sons et de repères visuels, pas juste une seule trace`, lang: 'fr', delay: 7, likes: 214, author: 21 },
      { text: `Donc il ne reconnaît peut-être pas exactement la personne mais tout le souvenir autour ?`, lang: 'fr', parent: 3, delay: 12, likes: 8, author: 32 },
      { text: `c'est comme ça que je le comprends oui, l'odeur peut déclencher l'attention mais le reste du lieu compte aussi`, lang: 'fr', parent: 4, delay: 18, likes: 3, author: 21 },
      { text: `My old dog used to stop at the house where his friend lived even years after they moved away`, translation: `Mon ancien chien s'arrêtait devant la maison où vivait son copain, même des années après son déménagement`, lang: 'en', delay: 28, likes: 157, author: 19 },
      { text: `oh ça me brise un peu le cœur`, lang: 'fr', parent: 6, delay: 34, likes: 7, author: 44 },
      { text: `ça veut pas forcément dire qu'il était triste, l'endroit faisait juste encore partie de sa balade`, lang: 'fr', parent: 7, delay: 41, likes: 2, author: 53 },
      { text: `Both can be true though. A place can be familiar and still carry an absence`, translation: `Les deux peuvent être vrais. Un endroit peut être familier et porter quand même une absence`, lang: 'en', parent: 8, delay: 49, likes: 12, author: 65 },
      { text: `je crois que c'est exactement ce que le post me fait ressentir`, lang: 'fr', parent: 9, delay: 57, likes: 1, author: 44 },
      { text: `Tu t'es assis longtemps ou tu as continué la balade ?`, lang: 'fr', delay: 76, likes: 91, author: 81 },
      { text: `Je suis resté un peu. Après j'ai continué.`, lang: 'fr', parent: 11, delay: 88, likes: 398, creator: true },
      { text: `merci d'avoir répondu simplement`, lang: 'fr', parent: 12, delay: 94, likes: 5, author: 91 },
      { text: `This is why I never rush my dog when he stops somewhere for no obvious reason`, translation: `C'est pour ça que je ne presse jamais mon chien quand il s'arrête quelque part sans raison visible`, lang: 'en', delay: 140, likes: 118, author: 101 },
      { text: `faut quand même parfois rentrer chez soi 😭`, lang: 'fr', parent: 14, delay: 147, likes: 4, author: 114 },
      { text: `bien sûr mais on peut lui laisser trente secondes quand c'est possible`, lang: 'fr', parent: 15, delay: 153, likes: 2, author: 101 },
      { text: `Esta publicación es muy tranquila, me gustó mucho`, translation: `Cette publication est très calme, je l'ai beaucoup aimée`, lang: 'es', delay: 520, likes: 49, author: 5 },
      { text: `I came back to read this again tonight`, translation: `Je suis revenue relire ça ce soir`, lang: 'en', delay: 1100, likes: 38, author: 134 }
    ],
    'cannelle-an-1-035': [
      { text: `HE HEARD THAT FROM ANOTHER DIMENSION`, translation: `IL A ENTENDU ÇA DEPUIS UNE AUTRE DIMENSION`, lang: 'en', delay: 0, likes: 337, author: 4 },
      { text: `j'imagine le démarrage sans aucune hésitation 😭`, lang: 'fr', delay: 0.2, likes: 302, author: 8 },
      { text: `C'était vraiment des nuggets dans le sachet ?`, lang: 'fr', delay: 0.8, likes: 146, author: 21 },
      { text: `Oui.`, lang: 'fr', parent: 3, delay: 2, likes: 711, creator: true },
      { text: `au moins aucune publicité mensongère cette fois`, lang: 'fr', parent: 4, delay: 5, likes: 17, author: 32 },
      { text: `Je parie qu'il a presque raté la porte en tournant trop vite`, lang: 'fr', delay: 9, likes: 189, author: 19 },
      { text: `le mien dérape avec les quatre pattes dans ces cas-là`, lang: 'fr', parent: 6, delay: 14, likes: 6, author: 44 },
      { text: `c'est donc ça les fameux 34 km/h`, lang: 'fr', parent: 7, delay: 19, likes: 3, author: 53 },
      { text: `My dog cannot hear me calling from two meters away but opens one eye when cheese packaging moves`, translation: `Mon chien ne m'entend pas l'appeler à deux mètres mais ouvre un œil dès qu'un emballage de fromage bouge`, lang: 'en', delay: 27, likes: 158, author: 65 },
      { text: `audition sélective c'est médicalement très répandu chez eux`, lang: 'fr', parent: 9, delay: 34, likes: 5, author: 81 },
      { text: `source : tous les propriétaires de chiens`, lang: 'fr', parent: 10, delay: 39, likes: 2, author: 91 },
      { text: `How far away was he when the bag opened?`, translation: `Il était à quelle distance quand le sachet s'est ouvert ?`, lang: 'en', delay: 61, likes: 84, author: 101 },
      { text: `dans la chambre au fond du couloir à mon avis`, lang: 'fr', parent: 12, delay: 68, likes: 4, author: 114 },
      { text: `Deux pièces plus loin.`, lang: 'fr', parent: 13, delay: 74, likes: 426, creator: true },
      { text: `that somehow makes it even funnier`, translation: `C'est encore plus drôle en sachant ça`, lang: 'en', parent: 14, delay: 79, likes: 1, author: 122 },
      { text: `on veut la même expérience avec le paquet de croquettes maintenant`, lang: 'fr', delay: 180, likes: 112, author: 134 },
      { text: `Spoiler : aucune apparition`, lang: 'fr', parent: 16, delay: 191, likes: 563, creator: true },
      { text: `Lo sabía, pero necesitaba la confirmación`, translation: `Je le savais mais j'avais quand même besoin de la confirmation`, lang: 'es', parent: 17, delay: 197, likes: 2, author: 35 }
    ]
  };

  /* Scénarios éditoriaux fixes pour le reste de l'année. Chaque sujet dispose
     d'une conversation complète : réactions, question, contradiction, anecdote
     et retour tardif. Rien n'est choisi au hasard au moment de l'affichage. */
  const RS_YEAR_THREAD_PACKS = {
    sleep: {
      fr1: `la position dit clairement qu'il ne compte pas se lever tout de suite`,
      fr2: `j'aimerais atteindre ce niveau de sommeil au moins une fois`,
      q1: `Il dort vraiment autant tous les jours ?`,
      a1: `Les chihuahuas peuvent dormir énormément, surtout après une journée stimulante`,
      story: `Le mien change trois fois de coussin avant de trouver la bonne position`,
      en1: [`He looks more comfortable than I have ever been`, `Il a l'air plus confortable que je ne l'ai jamais été`],
      enReply: [`Mine does the same after a long walk`, `Le mien fait pareil après une longue balade`],
      short: `ne le réveillez pas`,
      enQuestion: [`Does he always sleep under a blanket?`, `Il dort toujours sous une couverture ?`],
      answer2: `presque toujours, sinon il finit par chercher un coin chaud`,
      late: `je reviens le soir et j'espère qu'il a enfin ouvert les deux yeux`,
      lateEn: `I came back tonight and I hope he finally opened both eyes`,
      es: [`La siesta perfecta sí existe`, `La sieste parfaite existe vraiment`]
    },
    food: {
      fr1: `on reconnaît immédiatement le regard de quelqu'un qui attend mieux`,
      fr2: `il peut rester devant une gamelle sans la toucher pendant un temps incroyable`,
      q1: `Il finit par manger quand même ou il attend autre chose ?`,
      a1: `certains chiens sont très patients quand ils savent qu'un meilleur repas peut arriver`,
      story: `Le mien entend un emballage depuis l'autre bout de l'appartement mais ignore sa gamelle`,
      en1: [`He knows exactly what he wants and that is not it`, `Il sait exactement ce qu'il veut et ce n'est pas ça`],
      enReply: [`My dog has trained the whole family the same way`, `Mon chien a dressé toute la famille de la même façon`],
      short: `le boycott continue`,
      enQuestion: [`What food would make him run to the bowl?`, `Quel aliment le ferait courir jusqu'à la gamelle ?`],
      answer2: `avec des nuggets la conversation serait déjà terminée`,
      late: `on attend toujours le résultat des négociations culinaires`,
      lateEn: `We are still waiting for the result of the food negotiations`,
      es: [`Esa cara dice que espera otro menú`, `Cette tête dit qu'il attend un autre menu`]
    },
    walk: {
      fr1: `une petite sortie avec lui devient toujours une vraie expédition`,
      fr2: `on sent qu'il connaît chaque recoin du quartier`,
      q1: `Vous arrivez parfois à faire une balade sans vous arrêter partout ?`,
      a1: `avec un chien qui adore renifler il faut accepter que la distance ne veut plus rien dire`,
      story: `Le mien peut passer cinq minutes sur le même poteau puis repartir comme si de rien n'était`,
      en1: [`Every walk is apparently a full investigation`, `Chaque promenade est apparemment une enquête complète`],
      enReply: [`Mine needs to inspect the exact same places every day`, `Le mien doit inspecter exactement les mêmes endroits chaque jour`],
      short: `il avait des choses à vérifier`,
      enQuestion: [`How long does a normal walk take with him?`, `Combien de temps dure une promenade normale avec lui ?`],
      answer2: `ça dépend surtout du nombre d'odeurs importantes sur le chemin`,
      late: `j'espère que l'enquête du quartier est enfin terminée`,
      lateEn: `I hope the neighborhood investigation is finally over`,
      es: [`Cada paseo es una aventura con él`, `Chaque promenade est une aventure avec lui`]
    },
    shelby: {
      fr1: `leur façon de faire comme si l'autre n'existait pas est incroyable`,
      fr2: `je refuse de choisir un camp sans entendre Shelby`,
      q1: `Ils se sont déjà entendus au moins une fois ?`,
      a1: `je pense que leur version de la paix consiste juste à garder leurs distances`,
      story: `Mes deux chiens font pareil puis se surveillent discrètement dès que l'autre tourne le dos`,
      en1: [`Shelby's side of the story is probably completely different`, `La version de Shelby est probablement totalement différente`],
      enReply: [`They definitely noticed each other`, `Ils se sont forcément remarqués`],
      short: `guerre froide`,
      enQuestion: [`Who usually starts the argument?`, `Qui commence généralement la dispute ?`],
      answer2: `chacun dira sûrement que c'est toujours l'autre`,
      late: `toujours aucune déclaration officielle de Shelby`,
      lateEn: `Still no official statement from Shelby`,
      es: [`Necesitamos la versión de Shelby`, `On a besoin de la version de Shelby`]
    },
    siren: {
      fr1: `il attend vraiment la première note pour rejoindre la chorale`,
      fr2: `six kilos mais une voix qui traverse tout le quartier`,
      q1: `Il répond à toutes les sirènes ou seulement à certaines ?`,
      a1: `beaucoup de chiens réagissent aux sons longs parce qu'ils ressemblent à des hurlements`,
      story: `Le mien commence toujours trop tard et continue quand la sirène est déjà partie`,
      en1: [`The tiny wolf has entered the conversation`, `Le petit loup vient d'entrer dans la conversation`],
      enReply: [`My dog always joins in too`, `Mon chien se met toujours à chanter aussi`],
      short: `la dernière note 😭`,
      enQuestion: [`Do the neighbors know his entire set by now?`, `Les voisins connaissent tout son répertoire maintenant ?`],
      answer2: `à ce stade ils doivent reconnaître sa voix immédiatement`,
      late: `je suis revenue écouter le concert une deuxième fois`,
      lateEn: `I came back to listen to the concert a second time`,
      es: [`Canta con muchísima pasión`, `Il chante avec énormément de passion`]
    },
    toys: {
      fr1: `ce jouet avait déjà perdu avant même le début du combat`,
      fr2: `la concentration sur son visage me fait peur pour la peluche`,
      q1: `Combien de temps ses jouets restent entiers en moyenne ?`,
      a1: `vu son enthousiasme je dirais qu'il faut compter en heures plutôt qu'en jours`,
      story: `Le mien retire d'abord l'étiquette puis attaque exactement la même couture`,
      en1: [`That toy never stood a chance`, `Ce jouet n'avait aucune chance`],
      enReply: [`Mine always goes straight for the weakest seam`, `Le mien attaque toujours directement la couture la plus fragile`],
      short: `paix à son âme`,
      enQuestion: [`Is the toy still alive?`, `Le jouet est toujours vivant ?`],
      answer2: `il faudrait surtout demander s'il est encore reconnaissable`,
      late: `on attend le bilan officiel des dégâts`,
      lateEn: `We are waiting for the official damage report`,
      es: [`El juguete luchó con valentía`, `Le jouet s'est battu courageusement`]
    },
    ego: {
      fr1: `la confiance est vraiment présente sur cette photo`,
      fr2: `il n'a besoin de personne pour lui rappeler qu'il est beau`,
      q1: `Il pose naturellement comme ça ou il voit l'appareil ?`,
      a1: `certains chiens comprennent très vite quand toute l'attention est sur eux`,
      story: `Le mien détourne la tête dès que je veux une photo alors je suis jalouse`,
      en1: [`The confidence is honestly impressive`, `Cette assurance est franchement impressionnante`],
      enReply: [`He definitely knows the camera is there`, `Il sait forcément que l'appareil est là`],
      short: `aucune modestie`,
      enQuestion: [`How many photos did it take to get this one?`, `Combien de photos il a fallu pour obtenir celle-ci ?`],
      answer2: `avec ce regard on dirait que la première suffisait`,
      late: `je confirme que la confiance n'a toujours pas baissé`,
      lateEn: `I can confirm that the confidence level has not dropped`,
      es: [`Sabe perfectamente que es guapo`, `Il sait parfaitement qu'il est beau`]
    },
    fear: {
      fr1: `on voit qu'il essaie d'être courageux même quand il n'est pas rassuré`,
      fr2: `les petits bruits deviennent immenses quand on est déjà sur ses gardes`,
      q1: `Il lui faut longtemps pour se calmer après une frayeur ?`,
      a1: `ça dépend des chiens, mais un endroit calme et une présence familière peuvent beaucoup aider`,
      story: `Le mien a déjà refusé de passer devant un sac posé au sol pendant dix minutes`,
      en1: [`He is trying so hard to be brave`, `Il essaie vraiment très fort d'être courageux`],
      enReply: [`Mine gets scared by completely harmless objects too`, `Le mien a peur d'objets totalement inoffensifs aussi`],
      short: `petit cœur`,
      enQuestion: [`Did he eventually go and check?`, `Il est finalement allé vérifier ?`],
      answer2: `probablement depuis une distance qu'il jugeait raisonnable`,
      late: `j'espère que la soirée a été plus calme ensuite`,
      lateEn: `I hope the rest of the evening was calmer`,
      es: [`Pobrecito, solo necesita tranquilidad`, `Pauvre petit, il a seulement besoin de calme`]
    },
    president: {
      fr1: `j'adore le fait que personne ne remet plus cette présidence en question`,
      fr2: `les archives deviennent de plus en plus difficiles à vérifier`,
      q1: `Est-ce qu'on aura un jour les photos de son mandat ?`,
      a1: `elles sont sûrement classées avec tous les autres dossiers sensibles`,
      story: `Je suis ce compte depuis assez longtemps pour avoir fini par accepter cette version de l'histoire`,
      en1: [`I need to see the official presidential portrait`, `J'ai besoin de voir le portrait présidentiel officiel`],
      enReply: [`At this point I just accept the lore`, `À ce stade j'accepte simplement toute cette histoire`],
      short: `les archives svp`,
      enQuestion: [`What was his greatest achievement in office?`, `Quelle a été sa plus grande réussite pendant son mandat ?`],
      answer2: `probablement l'instauration de la sieste obligatoire`,
      late: `toujours aucune preuve mais ma conviction augmente`,
      lateEn: `Still no evidence, but I believe the story more every day`,
      es: [`Quiero ver las fotos oficiales`, `Je veux voir les photos officielles`]
    },
    smell: {
      fr1: `le départ juste après l'incident reste quand même très suspect`,
      fr2: `personne n'a accusé Cannelle et pourtant il se défend déjà`,
      q1: `Pourquoi il change toujours de place juste après ?`,
      a1: `un innocent peut aussi vouloir prendre l'air mais le timing est mauvais`,
      story: `Le mien se retourne vers nous comme si l'odeur venait forcément d'un humain`,
      en1: [`Leaving the room immediately is not helping his case`, `Quitter la pièce immédiatement n'aide pas sa défense`],
      enReply: [`Mine always looks offended by his own smell`, `Le mien a toujours l'air offensé par sa propre odeur`],
      short: `coupable`,
      enQuestion: [`Was the window opened again?`, `La fenêtre a encore été ouverte ?`],
      answer2: `je pense que la réponse est évidente pour tout le salon`,
      late: `l'enquête n'a toujours désigné aucun autre suspect`,
      lateEn: `The investigation still has not found another suspect`,
      es: [`Ese silencio parece una confesión`, `Ce silence ressemble à un aveu`]
    },
    home: {
      fr1: `il choisit toujours la place qui bloque le plus de monde`,
      fr2: `la maison entière s'organise clairement autour de son confort`,
      q1: `Il a vraiment une place attitrée ou elles sont toutes à lui ?`,
      a1: `j'ai l'impression que la bonne réponse est simplement toute la maison`,
      story: `Le mien prend mon coussin dès que je me lève pendant trente secondes`,
      en1: [`He clearly owns the entire house`, `Il est clairement propriétaire de toute la maison`],
      enReply: [`Mine steals my spot before I even leave the room`, `Le mien vole ma place avant même que je quitte la pièce`],
      short: `chez lui`,
      enQuestion: [`Does anyone else get a place on the couch?`, `Quelqu'un d'autre a droit à une place sur le canapé ?`],
      answer2: `seulement s'il reste assez de place après son installation`,
      late: `je suppose qu'il n'a toujours pas rendu le canapé`,
      lateEn: `I assume he still has not given the couch back`,
      es: [`Toda la casa le pertenece`, `Toute la maison lui appartient`]
    },
    memory: {
      fr1: `on reconnaît déjà exactement son regard actuel`,
      fr2: `les oreilles étaient vraiment beaucoup trop grandes pour sa tête`,
      q1: `Il avait quel âge sur cette photo ?`,
      a1: `à voir sa taille il devait encore être dans ses tout premiers mois`,
      story: `J'adore comparer les photos bébé avec la tête qu'ils ont maintenant`,
      en1: [`He already had the exact same expression`, `Il avait déjà exactement la même expression`],
      enReply: [`The ears were already doing all the work`, `Les oreilles faisaient déjà tout le travail`],
      short: `beaucoup trop petit 🥹`,
      enQuestion: [`Do you have more puppy pictures?`, `Vous avez d'autres photos de lui bébé ?`],
      answer2: `j'espère qu'il reste encore beaucoup d'archives à publier`,
      late: `je reviens encore regarder cette petite tête`,
      lateEn: `I came back to look at this tiny face again`,
      es: [`Era pequeñísimo`, `Il était minuscule`]
    },
    rox: {
      fr1: `ça se sent tout de suite quand un message sur Rox est plus personnel`,
      fr2: `la Biscotte mérite aussi qu'on pense à lui`,
      q1: `Vous avez encore des photos ensemble ?`,
      a1: `j'espère qu'il y en a quelques-unes même s'ils se voient rarement`,
      story: `Les relations entre frères peuvent rester importantes même avec beaucoup de distance`,
      en1: [`I really hope Rox is doing okay`, `J'espère vraiment que Rox va bien`],
      enReply: [`Family situations can be complicated`, `Les situations familiales peuvent être compliquées`],
      short: `petite pensée pour lui`,
      enQuestion: [`Will we ever see another photo of them together?`, `On reverra un jour une photo d'eux ensemble ?`],
      answer2: `peut-être un jour, mais il a raison de garder certains détails privés`,
      late: `ce genre de publication reste longtemps dans la tête`,
      lateEn: `This kind of post stays in your mind for a long time`,
      es: [`Espero de corazón que Rox esté bien`, `J'espère de tout cœur que Rox va bien`]
    },
    question: {
      fr1: `j'ai répondu beaucoup trop vite et maintenant j'hésite`,
      fr2: `les résultats vont encore déclencher un débat pendant trois jours`,
      q1: `On a le droit de choisir deux réponses ?`,
      a1: `avec Cannelle il manque presque toujours une option qui dit tout en même temps`,
      story: `J'ai demandé à mon chien de choisir et il a simplement touché l'écran avec son nez`,
      en1: [`This is a much harder choice than it should be`, `Ce choix est beaucoup plus difficile qu'il ne devrait l'être`],
      enReply: [`I changed my mind twice before voting`, `J'ai changé d'avis deux fois avant de voter`],
      short: `impossible de choisir`,
      enQuestion: [`When do we get the final results?`, `On aura les résultats définitifs quand ?`],
      answer2: `quand tout le monde aura fini de défendre son choix dans les réponses`,
      late: `je reviens et les résultats sont encore plus serrés`,
      lateEn: `I came back and the results are even closer now`,
      es: [`No puedo elegir una sola opción`, `Je n'arrive pas à choisir une seule option`]
    },
    birthday: {
      fr1: `le programme de la journée lui ressemble parfaitement`,
      fr2: `j'espère que la quantité de nourriture prévue est suffisante`,
      q1: `Il ouvre ses cadeaux avant ou après la sieste ?`,
      a1: `avant pour vérifier le contenu, après pour recommencer tranquillement`,
      story: `Mon chien comprend toujours qu'une fête le concerne dès qu'il voit les paquets`,
      en1: [`Happy birthday to the smallest celebrity`, `Joyeux anniversaire à la plus petite célébrité`],
      enReply: [`He deserves every treat today`, `Il mérite toutes les friandises aujourd'hui`],
      short: `joyeux anniversaire 🥳`,
      enQuestion: [`Did he get a birthday pancake?`, `Il a eu une crêpe d'anniversaire ?`],
      answer2: `ce serait franchement inquiétant si ce n'était pas prévu`,
      late: `je reviens souhaiter un dernier joyeux anniversaire avant minuit`,
      lateEn: `I came back to wish him happy birthday one more time before midnight`,
      es: [`Feliz cumpleaños Cannelle`, `Joyeux anniversaire Cannelle`]
    }
  };

  const RS_YEAR_TOPIC_OCCURRENCES = {};

  /* Enrichissement manuel du lot pilote. Les références base-N pointent vers
     le Nᵉ commentaire du scénario principal ; add-N permet de poursuivre un
     échange ajouté ici. Les mêmes profils reviennent volontairement plusieurs
     fois dans une conversation. */
  const RS_SCRIPTED_THREAD_ADDITIONS = {
    'cannelle-an-1-001': [
      { ref: 'add-1', text: `PREMIER`, lang: 'fr', delay: 0, likes: 0, author: 207, firstClaim: true },
      { ref: 'add-20', text: `FIRSTTT`, translation: `JE SUIS FIRST !!!`, lang: 'en', delay: 2.6, likes: 86, author: 237, firstClaim: true },
      { ref: 'add-21', text: `first omg`, translation: `first omg !`, lang: 'en', delay: 10.8, likes: 0, author: 257, firstClaim: true },
      { ref: 'add-22', text: `je suis premier ou pas là`, lang: 'fr', delay: 37.5, likes: 214, author: 277, firstClaim: true },
      { ref: 'add-23', text: `je tente “first” alors qu'il y a déjà toute une enquête dans les réponses`, lang: 'fr', delay: 145, likes: 7, author: 297, firstClaim: true },
      { ref: 'add-24', text: `FIRST (j'ai juste trois heures et demie de retard)`, lang: 'fr', delay: 212, likes: 2, author: 317, firstClaim: true },
      { ref: 'add-25', parentRef: 'base-1', text: `the tiny belly flat on the floor, I didn't even notice it at first`, translation: `le petit ventre posé par terre, je l'avais même pas vu au début`, lang: 'en', delay: 1.5, likes: 4, author: 19 },
      { ref: 'add-26', parentRef: 'base-2', text: `same, we mostly knew his nickname and the stories about him`, translation: `pareil, on connaissait surtout son surnom et les histoires racontées sur lui`, lang: 'en', delay: 4, likes: 2, author: 44 },
      { ref: 'add-27', parentRef: 'base-6', text: `the fact that neither of them is looking at the camera makes it even better`, translation: `Le fait qu'aucun des deux ne regarde l'appareil rend la photo encore meilleure`, lang: 'en', delay: 20, likes: 3, author: 70 },
      { ref: 'add-28', parentRef: 'base-10', text: `I could never mix them up in recent pictures now`, translation: `sur les photos récentes je pourrais plus jamais les confondre maintenant`, lang: 'en', delay: 75, likes: 1, author: 12 },
      { ref: 'add-29', parentRef: 'base-12', text: `yes, especially knowing they still live right next door`, translation: `oui, surtout quand on sait qu'ils habitent encore juste à côté`, lang: 'en', delay: 190, likes: 5, author: 101 },
      { ref: 'add-2', parentRef: 'base-4', text: `attends donc pour toi Cannelle est à gauche ? j'étais persuadée de l'inverse`, lang: 'fr', delay: 11, likes: 1, author: 21 },
      { ref: 'add-3', parentRef: 'add-2', text: `oui à cause des oreilles mais maintenant tu me mets le doute`, lang: 'fr', delay: 12, likes: 0, author: 32 },
      { ref: 'add-4', parentRef: 'base-5', text: `la tache se voit à peine sur mon écran vous avez des yeux bioniques`, lang: 'fr', delay: 15, likes: 3, author: 21 },
      { ref: 'add-5', parentRef: 'add-4', text: `j'ai zoomé beaucoup trop fort j'avoue`, lang: 'fr', delay: 16, likes: 1, author: 44 },
      { ref: 'add-6', parentRef: 'add-5', text: `ok je viens de zoomer aussi c'est bien lui à droite`, lang: 'fr', delay: 17, likes: 0, author: 21 },
      { ref: 'add-13', parentRef: 'add-6', text: `attends vous avez changé d'avis à cause d'un zoom pixelisé là`, lang: 'fr', delay: 17.12, likes: 1, author: 32 },
      { ref: 'add-14', parentRef: 'add-13', text: `oui mais maintenant je vois vraiment la tache`, lang: 'fr', delay: 17.24, likes: 0, author: 21 },
      { ref: 'add-15', parentRef: 'add-14', text: `je confirme elle est là sur la photo originale aussi`, lang: 'fr', delay: 17.36, likes: 2, author: 44 },
      { ref: 'add-16', parentRef: 'add-15', text: `bon je vous fais confiance mais je réclame une photo avec les noms`, lang: 'fr', delay: 17.48, likes: 1, author: 21 },
      { ref: 'add-17', parentRef: 'add-16', text: `avec des flèches énormes sinon on recommence demain`, lang: 'fr', delay: 17.60, likes: 0, author: 32 },
      { ref: 'add-18', parentRef: 'add-17', text: `exactement merci`, lang: 'fr', delay: 17.72, likes: 0, author: 21 },
      { ref: 'add-19', parentRef: 'add-18', text: `j'en reviens pas qu'on ait fait une enquête entière sur deux oreilles`, lang: 'fr', delay: 17.84, likes: 1, author: 44 },
      { ref: 'add-7', parentRef: 'base-8', text: `trois mois ça me paraît vraiment petit, vous êtes sûre ?`, lang: 'fr', delay: 42, likes: 2, author: 53 },
      { ref: 'add-8', parentRef: 'base-9', text: `six mois je trouve ça trop grand par contre 😭`, lang: 'fr', delay: 47, likes: 1, author: 53 },
      { ref: 'add-9', parentRef: 'add-8', text: `okay five months and nobody gets hurt`, translation: `bon cinq mois et tout le monde est content`, lang: 'en', delay: 49, likes: 0, author: 65 },
      { ref: 'add-10', text: `cannelle regarde mon commentaire stp`, editedText: `cannelle regarde mon commentaire stp\n\nEdit : bon il a répondu à quelqu'un d'autre juste en dessous 😭`, lang: 'fr', delay: 210, likes: 1, author: 207, edited: true, editAfter: 260 },
      { ref: 'add-11', parentRef: 'base-14', text: `ok celle-là je l'ai méritée`, lang: 'fr', delay: 451, likes: 0, author: 91 },
      { ref: 'add-12', parentRef: 'add-11', text: `au moins elle assume mdrr`, lang: 'fr', delay: 455, likes: 1, author: 101 }
    ],
    'cannelle-an-1-002': [
      { ref: 'add-1', text: `I really opened the app to this information`, translation: `j'ai vraiment ouvert l'application pour tomber sur cette information`, lang: 'en', delay: 0.3, likes: 1, author: 134 },
      { ref: 'add-12', parentRef: 'base-4', text: `he really has no concept of private information 😭`, translation: `Il n'a vraiment aucune notion de vie privée 😭`, lang: 'en', delay: 14, likes: 4, author: 70 },
      { ref: 'add-13', parentRef: 'base-7', text: `and don't wait until tomorrow if his belly feels hard or he seems unusually tired`, translation: `et n'attendez pas demain si son ventre est dur ou s'il semble abattu`, lang: 'en', delay: 45, likes: 3, author: 91 },
      { ref: 'add-15', parentRef: 'base-16', text: `exactly, especially no random oil or human medicine`, translation: `exactement, surtout pas d'huile ni de médicament humain donné au hasard`, lang: 'en', delay: 1810, likes: 2, author: 12 },
      { ref: 'add-16', parentRef: 'base-17', text: `never thought I'd be this seriously invested in a famous dog's bathroom update`, translation: `j'aurais jamais pensé attendre aussi sérieusement les nouvelles du transit d'un chien connu`, lang: 'en', delay: 4210, likes: 0, author: 81 },
      { ref: 'add-2', parentRef: 'base-3', text: `yes, but no need to panic either, we don't even know if he has other symptoms`, translation: `oui, mais sans paniquer non plus, on ne sait même pas s'il a d'autres symptômes`, lang: 'en', delay: 9, likes: 2, author: 12 },
      { ref: 'add-3', parentRef: 'add-2', text: `j'ai pas dit de paniquer j'ai dit de surveiller`, lang: 'fr', delay: 10, likes: 0, author: 32 },
      { ref: 'add-4', parentRef: 'add-3', text: `là-dessus on est d'accord`, lang: 'fr', delay: 12, likes: 1, author: 12 },
      { ref: 'add-5', parentRef: 'base-6', text: `c'était une vraie question 😭 il a peut-être mangé autre chose`, lang: 'fr', delay: 28, likes: 1, author: 21 },
      { ref: 'add-6', parentRef: 'add-5', text: `vu son historique avec les jouets c'est pas impossible`, lang: 'fr', delay: 31, likes: 0, author: 44 },
      { ref: 'add-7', parentRef: 'base-12', text: `bon au moins s'il réclame à manger c'est plutôt rassurant`, lang: 'fr', delay: 281, likes: 3, author: 65 },
      { ref: 'add-8', parentRef: 'add-7', text: `rassurant oui mais ça remplace pas un avis si ça continue`, lang: 'fr', delay: 286, likes: 1, author: 12 },
      { ref: 'add-9', text: `nadie habla de que de verdad publicó esto para todo el mundo 😭`, translation: `personne parle du fait qu'il a vraiment publié ça à tout le monde 😭`, lang: 'es', delay: 720, likes: 0, author: 207 },
      { ref: 'add-10', text: `Tu vas mieux ?`, editedText: `Tu vas mieux ?\n\nEdit : je viens de voir sa réponse plus haut, contente que l'appétit soit toujours là`, lang: 'fr', delay: 1250, likes: 1, author: 53, edited: true, editAfter: 160 }
    ],
    'cannelle-an-1-003': [
      { ref: 'add-1', text: `cet espace sieste a l'air beaucoup trop confortable`, lang: 'fr', delay: 1, likes: 0, author: 207 },
      { ref: 'add-11', parentRef: 'base-1', text: `the way he managed to wrap himself all the way inside it 🥹`, translation: `la façon dont il a réussi à s'enrouler complètement dedans 🥹`, lang: 'en', delay: 5, likes: 2, author: 44 },
      { ref: 'add-12', parentRef: 'base-7', text: `little guy has officially logged off for the day`, translation: `Le petit bonhomme s'est officiellement déconnecté pour la journée`, lang: 'en', delay: 85, likes: 1, author: 70 },
      { ref: 'add-2', parentRef: 'base-5', text: `yes exactly, the post worried me only because his tone changed`, translation: `oui exactement, le post m'a inquiétée juste parce que le ton change`, lang: 'en', delay: 35, likes: 1, author: 53 },
      { ref: 'add-3', parentRef: 'base-6', text: `thanks for answering ❤️ get some good rest`, translation: `merci d'avoir répondu ❤️ repose-toi bien`, lang: 'en', delay: 58, likes: 3, author: 53 },
      { ref: 'add-4', parentRef: 'add-3', text: `he actually answered, that is sweet`, translation: `il a vraiment répondu, c'est adorable`, lang: 'en', delay: 61, likes: 0, author: 32 },
      { ref: 'add-5', parentRef: 'base-10', text: `le froid change tout, dès octobre le mien devient une boule sous le plaid`, lang: 'fr', delay: 249, likes: 1, author: 44 },
      { ref: 'add-6', parentRef: 'add-5', text: `same, you only see a nose until spring`, translation: `pareil, on ne voit plus qu'une truffe jusqu'au printemps`, lang: 'en', delay: 253, likes: 0, author: 65 },
      { ref: 'add-7', text: `tenía una pregunta pero la foto me dio sueño y se me olvidó`, translation: `j'avais une question mais la photo m'a donné envie de dormir, j'ai oublié`, lang: 'es', delay: 500, likes: 1, author: 207 },
      { ref: 'add-8', text: `c'est sa couette attitrée ou il vole celle de tout le monde ?`, editedText: `c'est sa couette attitrée ou il vole celle de tout le monde ?\n\nEdit : on me dit que c'est officiellement SA couette, j'ai ma réponse`, lang: 'fr', delay: 1280, likes: 0, author: 145, edited: true, editAfter: 90 },
      { ref: 'add-9', parentRef: 'base-14', text: `moi aussi je suis revenue juste pour vérifier s'il avait donné des nouvelles`, lang: 'fr', delay: 2610, likes: 2, author: 53 },
      { ref: 'add-10', parentRef: 'add-9', text: `on est beaucoup trop investis dans sa journée de repos`, lang: 'fr', delay: 2615, likes: 1, author: 101 }
    ],
    'cannelle-an-1-004': [
      { ref: 'add-1', text: `premier et déjà en train de stresser`, lang: 'fr', delay: 0, likes: 0, author: 207, firstClaim: true },
      { ref: 'add-12', text: `first, although half an hour late, and I really don't like the start of this post`, translation: `je dis “first” avec une demi-heure de retard, et j'aime vraiment pas le début du texte`, lang: 'en', delay: 32, likes: 63, author: 237, firstClaim: true },
      { ref: 'add-14', parentRef: 'base-4', text: `impressive oui mais j'ai surtout eu peur en lisant`, lang: 'fr', delay: 17, likes: 1, author: 70 },
      { ref: 'add-15', parentRef: 'base-5', text: `that mix of relief and wanting to tell him off must have been intense`, translation: `le mélange soulagement et envie de le gronder devait être violent`, lang: 'en', delay: 26, likes: 4, author: 101 },
      { ref: 'add-16', parentRef: 'base-10', text: `the tone is much more serious than in his other escape stories`, translation: `le ton est beaucoup plus sérieux que dans ses autres histoires de fuite`, lang: 'en', delay: 200, likes: 2, author: 12 },
      { ref: 'add-17', parentRef: 'base-11', text: `recall, and especially a harness he can't slip out of`, translation: `le rappel, et surtout un harnais dont il ne peut pas sortir`, lang: 'en', delay: 320, likes: 3, author: 91 },
      { ref: 'add-18', parentRef: 'base-12', text: `c'est le genre d'histoire qui finit bien une fois et qu'on ne veut jamais retester`, lang: 'fr', delay: 530, likes: 1, author: 81 },
      { ref: 'add-2', parentRef: 'base-3', text: `je sais mais dire qu'il retrouve toujours son chemin ça banalise un peu`, lang: 'fr', delay: 11, likes: 2, author: 8 },
      { ref: 'add-3', parentRef: 'add-2', text: `je l'ai pas lu comme ça, il dit justement que personne n'était fier`, lang: 'fr', delay: 12, likes: 1, author: 12 },
      { ref: 'add-4', parentRef: 'add-3', text: `oui vu comme ça t'as raison`, lang: 'fr', delay: 13, likes: 0, author: 8 },
      { ref: 'add-5', parentRef: 'base-7', text: `j'ai eu exactement la même sensation en lisant son histoire`, lang: 'fr', delay: 57, likes: 1, author: 19 },
      { ref: 'add-6', parentRef: 'add-5', text: `you know they are safe and your body still panics`, translation: `on sait qu'ils vont bien et le corps panique quand même`, lang: 'en', delay: 61, likes: 0, author: 32 },
      { ref: 'add-7', parentRef: 'base-9', text: `merci d'avoir répondu, j'imaginais déjà trois quartiers`, translation: `merci d'avoir répondu, j'imaginais déjà trois quartiers`, lang: 'fr', delay: 126, likes: 3, author: 65 },
      { ref: 'add-8', parentRef: 'add-7', text: `assez loin pour mobiliser tout le monde c'est déjà énorme`, lang: 'fr', delay: 130, likes: 1, author: 21 },
      { ref: 'add-9', text: `yo solo quiero saber si al final pudo dormir la siesta`, translation: `moi je veux juste savoir s'il a quand même eu sa sieste après`, lang: 'es', delay: 240, likes: 0, author: 207 },
      { ref: 'add-10', parentRef: 'base-14', text: `le mien revient fier comme s'il venait de gagner quelque chose`, lang: 'fr', delay: 1510, likes: 1, author: 101 },
      { ref: 'add-11', parentRef: 'add-10', text: `EXACTEMENT alors que nous on a perdu dix ans de vie`, lang: 'fr', delay: 1515, likes: 0, author: 91 }
    ],
    'cannelle-an-1-005': [
      { ref: 'add-1', text: `FIRST, team Shelby sorry`, translation: `FIRST, équipe Shelby désolée`, lang: 'en', delay: 0, likes: 121, author: 70, firstClaim: true },
      { ref: 'add-13', text: `première team Cannelle pour équilibrer`, lang: 'fr', delay: 6.5, likes: 3, author: 237, firstClaim: true },
      { ref: 'add-14', text: `first (ninety-five minutes late, let me have this)`, translation: `first (avec 95 minutes de retard, laissez-moi rêver)`, lang: 'en', delay: 95, likes: 6, author: 257, firstClaim: true },
      { ref: 'add-19', text: `THIS IS NOT A DRILL SHELBY IS IN THE POST`, translation: `CE N'EST PAS UN EXERCICE, SHELBY EST DANS LA PUBLICATION`, lang: 'en', delay: 0.3, likes: 421, author: 19 },
      { ref: 'add-20', text: `did someone alert the Shelby fan accounts or are they already all here`, translation: `quelqu'un a prévenu les comptes fan de Shelby ou ils sont déjà tous là`, lang: 'en', delay: 0.8, likes: 366, author: 44 },
      { ref: 'add-21', parentRef: 'add-19', text: `i genuinely thought the truce finally happened`, translation: `J'ai vraiment cru que la trêve avait enfin eu lieu`, lang: 'en', delay: 1.1, likes: 2, author: 65 },
      { ref: 'add-22', parentRef: 'add-21', text: `ignoring each other is basically peace for them`, translation: `S'ignorer, c'est pratiquement la paix pour eux`, lang: 'en', delay: 1.5, likes: 0, author: 19 },
      { ref: 'add-23', text: `now we need the edit with dramatic music`, translation: `maintenant on attend le montage avec la musique dramatique`, lang: 'en', delay: 4, likes: 304, author: 12 },
      { ref: 'add-24', parentRef: 'add-23', text: `avec un zoom lent sur Shelby qui détourne les yeux svp`, lang: 'fr', delay: 5.5, likes: 4, author: 81 },
      { ref: 'add-25', text: `like si t'étais team Shelby avant même de lire`, lang: 'fr', delay: 12, likes: 0, author: 207 },
      { ref: 'add-26', text: `I need the ten seconds before this picture`, translation: `J'ai besoin de voir les dix secondes qui précèdent cette photo`, lang: 'en', delay: 35, likes: 187, author: 101 },
      { ref: 'add-27', parentRef: 'add-26', text: `and the ten seconds after it too because I trust nobody here`, translation: `et les dix secondes après aussi parce que je ne crois personne ici`, lang: 'en', delay: 41, likes: 3, author: 53 },
      { ref: 'add-28', text: `vous analysez leurs oreilles mais personne parle de la distance exacte entre eux`, lang: 'fr', delay: 150, likes: 95, author: 91 },
      { ref: 'add-29', parentRef: 'add-28', text: `au moins deux mètres, Cannelle a cadré la photo pour faire croire que c'était proche`, lang: 'fr', delay: 160, likes: 1, author: 114 },
      { ref: 'add-30', parentRef: 'add-29', text: `merci c'est exactement ma théorie depuis le début`, lang: 'fr', delay: 170, likes: 0, author: 91 },
      { ref: 'add-16', parentRef: 'base-2', text: `on dirait qu'ils attendent tous les deux que l'autre parte en premier`, lang: 'fr', delay: 7, likes: 3, author: 81 },
      { ref: 'add-17', parentRef: 'base-6', text: `j'avais pas regardé les oreilles et maintenant la photo est dix fois plus drôle`, lang: 'fr', delay: 32, likes: 1, author: 101 },
      { ref: 'add-18', parentRef: 'base-15', text: `polite uniquement parce qu'ils sont trop loin pour faire autre chose`, translation: `polie uniquement parce qu'ils sont trop loin pour faire autre chose`, lang: 'en', delay: 710, likes: 0, author: 70 },
      { ref: 'add-2', parentRef: 'base-4', text: `et elle aura probablement raison`, lang: 'fr', delay: 17, likes: 2, author: 4 },
      { ref: 'add-3', parentRef: 'add-2', text: `absolutely not, look at her ears`, translation: `absolument pas, regarde ses oreilles`, lang: 'en', delay: 18, likes: 1, author: 21 },
      { ref: 'add-4', parentRef: 'add-3', text: `ses oreilles disent juste qu'elle surveille la rue 😭`, lang: 'fr', delay: 20, likes: 0, author: 4 },
      { ref: 'add-5', parentRef: 'base-5', text: `thank you, someone is finally reading the evidence`, translation: `merci, quelqu'un examine enfin les preuves`, lang: 'en', delay: 22, likes: 3, author: 4 },
      { ref: 'add-6', parentRef: 'base-9', text: `non mais il cite vraiment sa propre version comme preuve`, lang: 'fr', delay: 78, likes: 1, author: 65 },
      { ref: 'add-7', parentRef: 'add-6', text: `c'est une source directement concernée techniquement`, lang: 'fr', delay: 81, likes: 0, author: 32 },
      { ref: 'add-8', parentRef: 'add-7', text: `donc absolument pas neutre techniquement`, lang: 'fr', delay: 84, likes: 1, author: 65 },
      { ref: 'add-9', parentRef: 'base-11', text: `merci enfin quelqu'un de raisonnable`, lang: 'fr', delay: 136, likes: 2, author: 70 },
      { ref: 'add-10', parentRef: 'add-9', text: `je retire “raisonnable” si tu choisis vraiment Shelby`, lang: 'fr', delay: 140, likes: 0, author: 44 },
      { ref: 'add-11', text: `Cannelle, ¿puedes saludar a Inés por favor?`, translation: `Cannelle tu peux dire bonjour à Inès stp`, lang: 'es', delay: 260, likes: 0, author: 207 },
      { ref: 'add-12', text: `Je pensais regarder une photo de chiens et je lis maintenant une expertise complète des oreilles`, editedText: `Je pensais regarder une photo de chiens et je lis maintenant une expertise complète des oreilles\n\nEdit : merci pour les likes, je maintiens que personne ici n'est objectif`, lang: 'fr', delay: 500, likes: 286, author: 53, edited: true, editAfter: 190 },

      // Extension entièrement écrite pour le face-à-face Cannelle/Shelby.
      // Les délais, auteurs, cœurs et branches sont fixés ligne par ligne :
      // rien n'est tiré dans une banque de réactions génériques.
      { ref: 's5-031', text: `FIRST avant que les experts en oreilles arrivent`, lang: 'fr', delay: 0.06, likes: 14, author: 151, firstClaim: true },
      { ref: 's5-032', text: `firsttt j'ai même pas regardé la photo`, lang: 'fr', delay: 0.14, likes: 0, author: 171, firstClaim: true },
      { ref: 's5-033', text: `I WAS HERE BEFORE THE SHELBY DEFENSE SQUAD`, translation: `J'ÉTAIS LÀ AVANT L'ARRIVÉE DE L'ÉQUIPE DE DÉFENSE DE SHELBY`, lang: 'en', delay: 0.21, likes: 482, author: 188, firstClaim: true },
      { ref: 's5-034', text: `premier commentaire français je représente`, lang: 'fr', delay: 0.42, likes: 2, author: 221, firstClaim: true },
      { ref: 's5-035', text: `LA PHOTO EXISTE VRAIMENT`, lang: 'fr', delay: 0.55, likes: 1650, author: 38 },
      { ref: 's5-036', parentRef: 's5-035', text: `I thought he was going to tell us about the encounter again without proof`, translation: `je croyais qu'il allait encore raconter la rencontre sans preuve`, lang: 'en', delay: 0.69, likes: 3, author: 49 },
      { ref: 's5-037', parentRef: 's5-036', text: `pareil, je lui dois des excuses`, lang: 'fr', delay: 0.77, likes: 1, author: 188 },
      { ref: 's5-038', text: `Shelby est au courant qu'elle vient d'être publiée ou pas`, lang: 'fr', delay: 0.94, likes: 327, author: 62 },
      { ref: 's5-039', text: `first (there are already twelve comments but no one can stop me)`, translation: `first (il y a déjà douze commentaires mais personne ne peut m'arrêter)`, lang: 'en', delay: 1.26, likes: 39, author: 203, firstClaim: true },
      { ref: 's5-040', parentRef: 's5-035', text: `j'étais là au moment historique`, lang: 'fr', delay: 1.72, likes: 6, author: 232 },
      { ref: 's5-041', text: `The distance between them is sending me`, translation: `La distance entre eux me termine`, lang: 'en', delay: 2.18, likes: 693, author: 71 },
      { ref: 's5-042', parentRef: 's5-041', text: `you could park a car between them`, translation: `on pourrait garer une voiture au milieu`, lang: 'en', delay: 2.34, likes: 22, author: 62 },
      { ref: 's5-043', parentRef: 's5-042', text: `une voiture ET garder la distance de sécurité`, lang: 'fr', delay: 2.51, likes: 4, author: 71 },
      { ref: 's5-044', text: `elle a l'air de l'ignorer avec beaucoup de concentration`, lang: 'fr', delay: 2.83, likes: 518, author: 77 },
      { ref: 's5-045', text: `Shelby won this round just by standing there`, translation: `Shelby a gagné cette manche juste en restant debout`, lang: 'en', delay: 3.17, likes: 744, author: 86 },
      { ref: 's5-046', parentRef: 's5-045', text: `elle n'a littéralement rien fait`, lang: 'fr', delay: 3.39, likes: 9, author: 77 },
      { ref: 's5-047', parentRef: 's5-046', text: `exactement`, lang: 'fr', delay: 3.61, likes: 2, author: 86 },
      { ref: 's5-048', text: `JE DEMANDE LE POINT DE VUE DE SHELBY`, lang: 'fr', delay: 4.38, likes: 811, author: 92 },
      { ref: 's5-049', parentRef: 's5-048', text: `her silence says a lot`, translation: `son silence en dit long`, lang: 'en', delay: 4.56, likes: 6, author: 112 },
      { ref: 's5-050', parentRef: 's5-049', text: `son silence dit surtout qu'elle n'a pas de compte ici`, lang: 'fr', delay: 4.73, likes: 47, author: 92 },
      { ref: 's5-051', text: `why does this feel like a celebrity sighting`, translation: `pourquoi on dirait une rencontre entre célébrités`, lang: 'en', delay: 5.08, likes: 351, author: 117 },
      { ref: 's5-052', text: `j'ai zoomé et Shelby regarde VRAIMENT dans l'autre sens`, lang: 'fr', delay: 5.92, likes: 176, author: 128 },
      { ref: 's5-053', parentRef: 's5-052', text: `Cannelle too, they both look ridiculous 😭`, translation: `Cannelle aussi, ils sont tous les deux ridicules 😭`, lang: 'en', delay: 6.11, likes: 8, author: 139 },
      { ref: 's5-054', parentRef: 's5-053', text: `lui il surveille quand même du coin de l'œil`, lang: 'fr', delay: 6.29, likes: 1, author: 128 },
      { ref: 's5-055', text: `first de la team neutre`, lang: 'fr', delay: 6.84, likes: 1, author: 247, firstClaim: true },
      { ref: 's5-056', text: `je refuse de choisir un camp sans la vidéo`, lang: 'fr', delay: 7.28, likes: 204, author: 152 },
      { ref: 's5-057', parentRef: 's5-056', text: `enfin quelqu'un qui a des principes`, lang: 'fr', delay: 7.51, likes: 3, author: 163 },
      { ref: 's5-058', text: `Cannelle poste UNE photo et tout le quartier devient enquêteur`, lang: 'fr', delay: 8.06, likes: 427, author: 174 },
      { ref: 's5-059', text: `not me checking Shelby's nonexistent account for a response`, translation: `pas moi en train de vérifier le compte inexistant de Shelby pour voir sa réponse`, lang: 'en', delay: 8.44, likes: 278, author: 183 },
      { ref: 's5-060', text: `the longtime followers know how big this encounter is`, translation: `les anciens savent que cette rencontre est énorme`, lang: 'en', delay: 8.87, likes: 117, author: 192 },
      { ref: 's5-061', parentRef: 's5-060', text: `I wasn't here at the beginning, what's their story please`, translation: `j'étais pas là au début, c'est quoi leur histoire svp`, lang: 'en', delay: 9.18, likes: 5, author: 202 },
      { ref: 's5-062', parentRef: 's5-061', text: `ils se supportent pas depuis toujours, personne sait vraiment pourquoi`, lang: 'fr', delay: 9.44, likes: 19, author: 192 },
      { ref: 's5-063', parentRef: 's5-062', text: `on sait juste que Shelby était là avant lui dans le quartier`, lang: 'fr', delay: 9.67, likes: 7, author: 213 },
      { ref: 's5-064', parentRef: 's5-063', text: `merci j'avais besoin de connaître toute l'histoire`, lang: 'fr', delay: 9.89, likes: 2, author: 202 },
      { ref: 's5-065', text: `No caption could have prepared me for her face`, translation: `Aucune légende ne pouvait me préparer à sa tête`, lang: 'en', delay: 10.24, likes: 389, author: 223 },
      { ref: 's5-066', text: `il a mis SHELBY en majuscules comme une alerte météo`, lang: 'fr', delay: 10.61, likes: 603, author: 234 },
      { ref: 's5-067', parentRef: 's5-066', text: `SHELBY ALERT, SPOTTED ON THE SIDEWALK`, translation: `ALERTE SHELBY, APERÇUE SUR LE TROTTOIR`, lang: 'en', delay: 10.93, likes: 56, author: 244 },
      { ref: 's5-068', parentRef: 's5-067', text: `restez chez vous fermez les fenêtres`, lang: 'fr', delay: 11.19, likes: 11, author: 234 },
      { ref: 's5-069', text: `first depuis la file d'attente du bus`, lang: 'fr', delay: 11.62, likes: 0, author: 267, firstClaim: true },
      { ref: 's5-070', text: `I showed this to my sister and she picked Shelby immediately`, translation: `J'ai montré la photo à ma sœur et elle a choisi Shelby immédiatement`, lang: 'en', delay: 12.37, likes: 92, author: 273 },
      { ref: 's5-071', parentRef: 's5-070', text: `your sister has taste`, translation: `ta sœur a du goût`, lang: 'en', delay: 12.58, likes: 3, author: 284 },
      { ref: 's5-072', parentRef: 's5-071', text: `elle connaît même pas l'histoire 😭`, lang: 'fr', delay: 12.82, likes: 0, author: 273 },
      { ref: 's5-073', text: `I'm just looking at Shelby's little coat, it's so cute`, translation: `moi je regarde juste le petit manteau de Shelby, il est trop beau`, lang: 'en', delay: 13.16, likes: 138, author: 294 },
      { ref: 's5-074', parentRef: 's5-073', text: `ENFIN quelqu'un parle du manteau`, lang: 'fr', delay: 13.48, likes: 12, author: 304 },
      { ref: 's5-075', text: `This is their most peaceful interaction and they did not interact`, translation: `C'est leur rencontre la plus paisible et ils n'ont même pas interagi`, lang: 'en', delay: 13.91, likes: 846, author: 314 },
      { ref: 's5-076', text: `est-ce qu'ils ont aboyé avant la photo oui ou non`, lang: 'fr', delay: 14.36, likes: 231, author: 324 },
      { ref: 's5-077', parentRef: 's5-076', text: `Cannelle réponds c'est important`, lang: 'fr', delay: 14.64, likes: 4, author: 334 },
      { ref: 's5-078', text: `Yo solo veo a dos perros fingiendo que no se conocen`, translation: `Moi je vois juste deux chiens qui font semblant de ne pas se connaître`, lang: 'es', delay: 15.13, likes: 74, author: 345 },
      { ref: 's5-079', text: `mon chien fait exactement ça avec le chat du voisin`, lang: 'fr', delay: 15.71, likes: 63, author: 355 },
      { ref: 's5-080', parentRef: 's5-079', text: `pareil sauf que mon chat fixe jusqu'à ce que l'autre parte`, lang: 'fr', delay: 15.96, likes: 2, author: 365 },
      { ref: 's5-081', text: `the fandom is about to be unbearable for three business days`, translation: `le fandom va être insupportable pendant trois jours ouvrés`, lang: 'en', delay: 16.42, likes: 531, author: 375 },
      { ref: 's5-082', text: `I just got here, why is everybody yelling`, translation: `je viens d'arriver, pourquoi tout le monde crie`, lang: 'en', delay: 17.03, likes: 28, author: 385 },
      { ref: 's5-083', parentRef: 's5-082', text: `Shelby est dans le post respire pas trop fort`, lang: 'fr', delay: 17.27, likes: 6, author: 395 },
      { ref: 's5-084', text: `First? non? bon tant pis bonjour`, lang: 'fr', delay: 17.93, likes: 3, author: 405, firstClaim: true },
      { ref: 's5-085', text: `can we appreciate that neither leash is tangled for once`, translation: `on peut apprécier le fait qu'aucune laisse ne soit emmêlée pour une fois`, lang: 'en', delay: 18.46, likes: 109, author: 415 },
      { ref: 's5-086', text: `Shelby looks like she has somewhere better to be`, translation: `Shelby a l'air d'avoir mieux à faire ailleurs`, lang: 'en', delay: 19.08, likes: 412, author: 425 },
      { ref: 's5-087', parentRef: 's5-086', text: `elle attend juste que la photo se termine`, lang: 'fr', delay: 19.31, likes: 7, author: 435 },
      { ref: 's5-088', parentRef: 's5-087', text: `elle a pas signé l'autorisation d'image`, lang: 'fr', delay: 19.55, likes: 17, author: 425 },
      { ref: 's5-089', text: `can we talk about Cannelle puffing out his chest or is it too soon`, translation: `on peut parler de Cannelle qui bombe le torse ou c'est trop tôt`, lang: 'en', delay: 20.14, likes: 194, author: 445 },
      { ref: 's5-090', parentRef: 's5-089', text: `il essaie d'avoir l'air grand laisse-le`, lang: 'fr', delay: 20.41, likes: 24, author: 455 },
      { ref: 's5-091', text: `llegué tarde pero sigo siendo del equipo Cannelle`, translation: `j'ai raté le début mais je reste team Cannelle`, lang: 'es', delay: 21.06, likes: 13, author: 465 },
      { ref: 's5-092', text: `I need a diagram showing who stood where`, translation: `J'ai besoin d'un schéma montrant où chacun se tenait`, lang: 'en', delay: 21.68, likes: 152, author: 475 },
      { ref: 's5-093', parentRef: 's5-092', text: `avec les trajectoires avant et après`, lang: 'fr', delay: 21.93, likes: 5, author: 485 },
      { ref: 's5-094', parentRef: 's5-093', text: `et la direction du vent apparemment`, lang: 'fr', delay: 22.17, likes: 1, author: 475 },
      { ref: 's5-095', text: `you are all way too invested and it's scaring me`, translation: `vous êtes beaucoup trop investis, ça me fait peur`, lang: 'en', delay: 22.74, likes: 37, author: 15 },
      { ref: 's5-096', parentRef: 's5-095', text: `tu as commenté donc bienvenue parmi nous`, lang: 'fr', delay: 23.06, likes: 18, author: 25 },
      { ref: 's5-097', text: `The way this has more plot than most shows`, translation: `La façon dont cette histoire a plus d'intrigue que la plupart des séries`, lang: 'en', delay: 23.69, likes: 677, author: 35 },
      { ref: 's5-098', parentRef: 's5-035', text: `qui a pris la photo surtout`, lang: 'fr', delay: 24.28, likes: 149, author: 45 },
      { ref: 's5-099', parentRef: 's5-098', text: `la seule personne courageuse de cette histoire`, lang: 'fr', delay: 24.51, likes: 9, author: 55 },
      { ref: 's5-100', text: `j'attends déjà les montages team Cannelle vs team Shelby`, lang: 'fr', delay: 25.17, likes: 318, author: 75 },
      { ref: 's5-101', text: `she is older, she has no time for his drama`, translation: `elle est plus âgée, elle n'a pas le temps pour ses histoires`, lang: 'en', delay: 26.04, likes: 465, author: 85 },
      { ref: 's5-102', parentRef: 's5-101', text: `the neighborhood veterans don't show up for nothing`, translation: `les anciennes du quartier ne se déplacent pas pour rien`, lang: 'en', delay: 26.29, likes: 15, author: 95 },
      { ref: 's5-103', parentRef: 's5-102', text: `Cannelle était littéralement déjà sur son chemin`, lang: 'fr', delay: 26.57, likes: 3, author: 85 },
      { ref: 's5-104', text: `team personne ils sont tous les deux dramatiques`, lang: 'fr', delay: 27.13, likes: 86, author: 105 },
      { ref: 's5-105', text: `I cannot believe the caption is this calm`, translation: `Je n'arrive pas à croire que la légende soit aussi calme`, lang: 'en', delay: 27.82, likes: 177, author: 115 },
      { ref: 's5-106', text: `vous pensez qu'ils se sont sentis avant ou même pas`, lang: 'fr', delay: 28.51, likes: 124, author: 125 },
      { ref: 's5-107', parentRef: 's5-106', text: `vu la distance je vote non`, lang: 'fr', delay: 28.78, likes: 6, author: 135 },
      { ref: 's5-108', parentRef: 's5-107', text: `ils ont un nez ils savaient très bien que l'autre était là`, lang: 'fr', delay: 29.02, likes: 21, author: 125 },
      { ref: 's5-109', parentRef: 's5-108', text: `ça rend le fait de s'ignorer encore plus volontaire 😭`, lang: 'fr', delay: 29.31, likes: 8, author: 145 },
      { ref: 's5-110', text: `I was making dinner and missed the first thirty minutes of history`, translation: `Je préparais à manger et j'ai raté les trente premières minutes de l'histoire`, lang: 'en', delay: 30.07, likes: 35, author: 155 },
      { ref: 's5-111', text: `premier après trente minutes je suis rapide aujourd'hui`, lang: 'fr', delay: 30.66, likes: 0, author: 287, firstClaim: true },
      { ref: 's5-112', text: `Cannelle's face says “I don't care” but his paws say “we're leaving”`, translation: `la tête de Cannelle dit “je m'en fiche” mais ses pattes disent “on rentre”`, lang: 'en', delay: 31.24, likes: 372, author: 165 },
      { ref: 's5-113', text: `quelqu'un peut améliorer le reflet dans la fenêtre svp`, lang: 'fr', delay: 32.48, likes: 68, author: 175 },
      { ref: 's5-114', parentRef: 's5-113', text: `on est pas dans une série policière 😭`, lang: 'fr', delay: 32.73, likes: 4, author: 185 },
      { ref: 's5-115', text: `elle est tellement belle Shelby`, lang: 'fr', delay: 33.19, likes: 209, author: 195 },
      { ref: 's5-116', parentRef: 's5-115', text: `Cannelle aussi quand même`, lang: 'fr', delay: 33.42, likes: 13, author: 205 },
      { ref: 's5-117', parentRef: 's5-116', text: `personne a dit le contraire`, lang: 'fr', delay: 33.65, likes: 2, author: 195 },
      { ref: 's5-118', text: `This picture belongs in the Cannelle history books`, translation: `Cette photo mérite d'entrer dans les archives de Cannelle`, lang: 'en', delay: 34.21, likes: 241, author: 215 },
      { ref: 's5-119', text: `I want to know if Shelby looked back afterward`, translation: `j'aimerais savoir si Shelby s'est retournée après`, lang: 'en', delay: 35.47, likes: 79, author: 225 },
      { ref: 's5-120', parentRef: 's5-119', text: `elle a sûrement vérifié quand il regardait plus`, lang: 'fr', delay: 35.72, likes: 11, author: 235 },
      { ref: 's5-121', parentRef: 's5-120', text: `c'est sûrement exactement ce que Cannelle a fait aussi`, lang: 'fr', delay: 35.98, likes: 3, author: 225 },
      { ref: 's5-122', text: `j'étais team Shelby mais le petit regard de Cannelle me fait hésiter`, lang: 'fr', delay: 36.54, likes: 91, author: 245 },
      { ref: 's5-123', text: `no because why are they matching colors`, translation: `mais pourquoi leurs couleurs sont assorties`, lang: 'en', delay: 38.06, likes: 183, author: 255 },
      { ref: 's5-124', parentRef: 's5-123', text: `ennemis mais coordonnés`, lang: 'fr', delay: 38.33, likes: 16, author: 265 },
      { ref: 's5-125', text: `il manque juste une musique de western`, lang: 'fr', delay: 39.14, likes: 267, author: 275 },
      { ref: 's5-126', parentRef: 's5-125', text: `avec le plan sur les yeux de chacun`, lang: 'fr', delay: 39.39, likes: 5, author: 285 },
      { ref: 's5-127', text: `I know Shelby went home and forgot this happened`, translation: `Je sais que Shelby est rentrée chez elle et a déjà oublié cette rencontre`, lang: 'en', delay: 40.13, likes: 529, author: 295 },
      { ref: 's5-128', text: `c'est fou comme une photo sans action peut faire autant parler`, lang: 'fr', delay: 41.46, likes: 104, author: 305 },
      { ref: 's5-129', text: `¿Quién tomó la foto? Necesito respuestas`, translation: `Qui a pris la photo ? J'ai besoin de réponses`, lang: 'es', delay: 42.18, likes: 48, author: 315 },
      { ref: 's5-130', text: `I think I'm on the side of whoever was holding the leashes`, translation: `je crois que je suis du côté de la personne qui tenait les laisses`, lang: 'en', delay: 43.57, likes: 32, author: 325 },
      { ref: 's5-131', parentRef: 's5-130', text: `la seule réponse raisonnable ici`, lang: 'fr', delay: 44.03, likes: 2, author: 335 },
      { ref: 's5-132', text: `I need Shelby to post “saw Cannelle today. anyway”`, translation: `J'ai besoin que Shelby publie “j'ai vu Cannelle aujourd'hui. bref”`, lang: 'en', delay: 44.81, likes: 608, author: 345 },
      { ref: 's5-133', parentRef: 's5-132', text: `elle mettrait même pas son nom`, lang: 'fr', delay: 45.08, likes: 7, author: 355 },
      { ref: 's5-134', parentRef: 's5-133', text: `juste “j'ai croisé quelqu'un”`, lang: 'fr', delay: 45.36, likes: 14, author: 345 },
      { ref: 's5-135', text: `ça faisait combien de temps qu'on les avait pas vus ensemble ?`, lang: 'fr', delay: 46.17, likes: 146, author: 365 },
      { ref: 's5-136', parentRef: 's5-135', text: `ensemble est un grand mot vu l'écart entre eux`, lang: 'fr', delay: 46.44, likes: 31, author: 375 },
      { ref: 's5-137', text: `everybody calm down they literally just shared a sidewalk`, translation: `calmez-vous, ils ont littéralement juste partagé un trottoir`, lang: 'en', delay: 47.29, likes: 284, author: 385 },
      { ref: 's5-138', parentRef: 's5-137', text: `pour eux c'est déjà une conférence de paix`, lang: 'fr', delay: 47.57, likes: 68, author: 395 },
      { ref: 's5-139', text: `I'm showing this to my mom as if she knows the whole story`, translation: `je montre ça à ma mère comme si elle connaissait toute l'histoire`, lang: 'en', delay: 48.23, likes: 73, author: 405 },
      { ref: 's5-140', text: `Shelby a l'air minuscule à côté`, editedText: `Shelby a l'air minuscule à côté\n\nEdit : ok c'est la perspective, j'avais mal regardé la distance`, lang: 'fr', delay: 49.11, likes: 44, author: 415, edited: true, editAfter: 34 },
      { ref: 's5-141', parentRef: 's5-140', text: `elle est surtout plus loin de l'objectif`, lang: 'fr', delay: 49.38, likes: 5, author: 425 },
      { ref: 's5-142', text: `This is why I never skip a Cannelle notification`, translation: `Voilà pourquoi je ne rate jamais une notification de Cannelle`, lang: 'en', delay: 50.27, likes: 193, author: 435 },
      { ref: 's5-143', text: `est-ce que Cannelle a demandé la permission de poster Shelby mdr`, editedText: `est-ce que Cannelle a demandé la permission de poster Shelby mdr\n\nEdit : je parle évidemment de la personne qui s'occupe d'elle, pas de Shelby elle-même 😭`, lang: 'fr', delay: 51.14, likes: 122, author: 445, edited: true, editAfter: 53 },
      { ref: 's5-144', parentRef: 's5-143', text: `il a demandé à son équipe juridique sûrement`, lang: 'fr', delay: 51.41, likes: 8, author: 455 },
      { ref: 's5-145', parentRef: 's5-144', text: `his legal team is one blanket and three nuggets`, translation: `son équipe juridique c'est une couette et trois nuggets`, lang: 'en', delay: 51.69, likes: 97, author: 445 },
      { ref: 's5-146', text: `I came for the picture and stayed for the theories`, translation: `je suis venue pour la photo, je reste pour les théories`, lang: 'en', delay: 52.36, likes: 156, author: 465 },
      { ref: 's5-147', text: `They both look offended by the existence of the pavement`, translation: `Ils ont tous les deux l'air offensés par l'existence du trottoir`, lang: 'en', delay: 53.28, likes: 309, author: 475 },
      { ref: 's5-148', text: `team Shelby mais Cannelle a gagné sur le cadrage`, lang: 'fr', delay: 54.06, likes: 83, author: 485 },
      { ref: 's5-149', parentRef: 's5-148', text: `facile quand c'est son compte 😭`, lang: 'fr', delay: 54.34, likes: 4, author: 15 },
      { ref: 's5-150', text: `first après presque une heure j'ai confiance en moi`, lang: 'fr', delay: 55.22, likes: 11, author: 307, firstClaim: true },
      { ref: 's5-151', text: `where are the people who said Shelby was made up`, translation: `ils sont où ceux qui disaient que Shelby était inventée`, editedText: `ils sont où ceux qui disaient que Shelby était inventée\n\nEdit : on m'a retrouvé les commentaires, c'était bien deux personnes et pas “tout le monde”`, lang: 'en', delay: 56.17, likes: 226, author: 25, edited: true, editAfter: 137 },
      { ref: 's5-152', parentRef: 's5-151', text: `personne disait ça`, lang: 'fr', delay: 56.45, likes: 1, author: 35 },
      { ref: 's5-153', parentRef: 's5-152', text: `j'en ai vu au moins deux la semaine dernière`, lang: 'fr', delay: 56.72, likes: 3, author: 25 },
      { ref: 's5-154', text: `can we get the picture in its original quality please`, translation: `on peut avoir la photo en qualité originale svp`, lang: 'en', delay: 57.63, likes: 51, author: 45 },
      { ref: 's5-155', text: `Shelby's posture says she is completely over this`, translation: `La posture de Shelby dit qu'elle en a complètement marre`, lang: 'en', delay: 58.51, likes: 337, author: 55 },
      { ref: 's5-156', text: `je suis sûre qu'ils se sont approchés après`, editedText: `je suis sûre qu'ils se sont approchés après\n\nEdit : après avoir mieux regardé leurs laisses, non, je retire ce que j'ai dit`, lang: 'fr', delay: 59.28, likes: 71, author: 75, edited: true, editAfter: 47 },
      { ref: 's5-157', text: `one hour later and I am still looking at their ears`, translation: `une heure après et je regarde toujours leurs oreilles`, lang: 'en', delay: 60.41, likes: 129, author: 85 },
      { ref: 's5-158', parentRef: 's5-157', text: `les commentaires nous ont contaminés`, lang: 'fr', delay: 60.69, likes: 5, author: 95 },
      { ref: 's5-159', text: `Cannelle, il t'a vraiment regardé deux secondes ?`, lang: 'fr', delay: 61.53, likes: 168, author: 105 },
      { ref: 's5-160', parentRef: 's5-159', text: `Deux. Peut-être une et demie.`, lang: 'fr', delay: 68.12, likes: 1387, creator: true },
      { ref: 's5-161', parentRef: 's5-160', text: `IL A CHRONOMÉTRÉ`, lang: 'fr', delay: 68.39, likes: 84, author: 105 },
      { ref: 's5-162', parentRef: 's5-161', text: `of course he did`, translation: `évidemment qu'il a chronométré`, lang: 'en', delay: 68.66, likes: 6, author: 115 },
      { ref: 's5-163', text: `je viens de lire 80 commentaires et j'ai toujours aucune information fiable`, lang: 'fr', delay: 70.04, likes: 102, author: 125 },
      { ref: 's5-164', text: `This comment section has two facts and ninety theories`, translation: `Cet espace commentaire contient deux faits et quatre-vingt-dix théories`, lang: 'en', delay: 71.28, likes: 401, author: 135 },
      { ref: 's5-165', text: `je crois que Shelby était juste concentrée sur une odeur`, lang: 'fr', delay: 72.37, likes: 96, author: 145 },
      { ref: 's5-166', parentRef: 's5-165', text: `enfin quelqu'un qui se rappelle que ce sont des chiens`, lang: 'fr', delay: 72.64, likes: 12, author: 155 },
      { ref: 's5-167', parentRef: 's5-166', text: `non laissez-nous notre drama`, lang: 'fr', delay: 72.92, likes: 3, author: 145 },
      { ref: 's5-168', text: `my chihuahua ignores dogs he is scared of exactly like this`, translation: `mon chihuahua ignore exactement comme ça les chiens dont il a peur`, lang: 'en', delay: 74.16, likes: 88, author: 165 },
      { ref: 's5-169', parentRef: 's5-168', text: `tu crois qu'il a peur de Shelby ?`, lang: 'fr', delay: 74.43, likes: 6, author: 175 },
      { ref: 's5-170', parentRef: 's5-169', text: `maybe a little, but he would never admit it`, translation: `peut-être un peu, mais il ne l'avouera jamais`, lang: 'en', delay: 74.71, likes: 2, author: 165 },
      { ref: 's5-171', parentRef: 's5-035', text: `les comptes fan vont analyser cette photo pendant six mois`, lang: 'fr', delay: 76.08, likes: 142, author: 185 },
      { ref: 's5-172', text: `I already saw an edit and the post is barely an hour old`, translation: `J'ai déjà vu un montage alors que la publication a à peine une heure`, lang: 'en', delay: 77.29, likes: 178, author: 195 },
      { ref: 's5-173', parentRef: 's5-172', text: `envoie le lien stp`, lang: 'fr', delay: 77.56, likes: 1, author: 205 },
      { ref: 's5-174', parentRef: 's5-173', text: `c'est celui avec la musique de western`, lang: 'fr', delay: 77.84, likes: 4, author: 195 },
      { ref: 's5-175', text: `je pensais que Shelby était plus petite`, editedText: `je pensais que Shelby était plus petite\n\nEdit : je confondais avec une autre chienne vue dans un ancien post, désolée Shelby`, lang: 'fr', delay: 79.13, likes: 29, author: 215, edited: true, editAfter: 82 },
      { ref: 's5-176', text: `this is my Super Bowl`, translation: `c'est mon Super Bowl`, lang: 'en', delay: 80.46, likes: 571, author: 225 },
      { ref: 's5-177', text: `no entiendo nada de su rivalidad pero la foto es muy graciosa`, translation: `je comprends rien à leur rivalité mais la photo est très drôle`, lang: 'es', delay: 82.07, likes: 54, author: 235 },
      { ref: 's5-178', parentRef: 's5-177', text: `c'est tout ce qu'il faut comprendre honnêtement`, lang: 'fr', delay: 82.35, likes: 7, author: 245 },
      { ref: 's5-179', text: `Could they ever share a bench or are we asking too much`, translation: `Ils pourraient un jour partager un banc ou on en demande trop`, lang: 'en', delay: 84.11, likes: 115, author: 255 },
      { ref: 's5-180', parentRef: 's5-179', text: `commençons déjà par le même côté du trottoir`, lang: 'fr', delay: 84.39, likes: 9, author: 265 },
      { ref: 's5-181', text: `la photo de profil de Shelby quand`, lang: 'fr', delay: 86.04, likes: 67, author: 275 },
      { ref: 's5-182', text: `everyone saying truce while they are ten feet apart`, translation: `tout le monde parle de trêve alors qu'ils sont à trois mètres l'un de l'autre`, lang: 'en', delay: 88.23, likes: 264, author: 285 },
      { ref: 's5-183', text: `on dirait deux collègues obligés de faire une photo d'équipe`, editedText: `on dirait deux collègues obligés de faire une photo d'équipe\n\nEdit : j'avais pas vu que leurs humains restent hors cadre, ça rend la scène encore plus drôle`, lang: 'fr', delay: 90.16, likes: 538, author: 295, edited: true, editAfter: 71 },
      { ref: 's5-184', parentRef: 's5-183', text: `avec le manager hors cadre qui dit rapprochez-vous`, lang: 'fr', delay: 90.44, likes: 62, author: 305 },
      { ref: 's5-185', parentRef: 's5-184', text: `et eux qui font semblant de pas entendre`, lang: 'fr', delay: 90.72, likes: 11, author: 295 },
      { ref: 's5-186', text: `Shelby no parece impresionada en absoluto`, translation: `Shelby n'a pas l'air impressionnée du tout`, lang: 'es', delay: 92.18, likes: 58, author: 315 },
      { ref: 's5-187', text: `pourquoi Cannelle a l'air plus grand que d'habitude là`, lang: 'fr', delay: 94.27, likes: 81, author: 325 },
      { ref: 's5-188', text: `c'est l'angle il est devant elle`, editedText: `c'est l'angle, il est devant elle\n\nEdit : j'avais oublié la virgule et vous étiez déjà quatre à me corriger 😭`, lang: 'fr', delay: 94.56, likes: 17, author: 335, edited: true, editAfter: 19 },
      { ref: 's5-189', text: `I left for twenty minutes and there is already a civil war`, translation: `Je suis partie vingt minutes et il y a déjà une guerre civile`, lang: 'en', delay: 97.03, likes: 311, author: 345 },
      { ref: 's5-190', text: `team Cannelle depuis le début je changerai pas`, lang: 'fr', delay: 99.14, likes: 46, author: 355 },
      { ref: 's5-191', parentRef: 's5-190', text: `même s'il ment sur qui a détourné le regard ?`, lang: 'fr', delay: 99.42, likes: 5, author: 365 },
      { ref: 's5-192', parentRef: 's5-191', text: `surtout s'il ment`, lang: 'fr', delay: 99.69, likes: 1, author: 355 },
      { ref: 's5-193', text: `Shelby fans are stronger than the evidence`, translation: `Les fans de Shelby sont plus forts que les preuves`, lang: 'en', delay: 102.08, likes: 284, author: 375 },
      { ref: 's5-194', parentRef: 's5-193', text: `quelle preuve exactement`, lang: 'fr', delay: 102.36, likes: 16, author: 385 },
      { ref: 's5-195', parentRef: 's5-194', text: `the ears, obviously`, translation: `les oreilles, évidemment`, lang: 'en', delay: 102.64, likes: 4, author: 375 },
      { ref: 's5-196', parentRef: 's5-035', text: `j'ai liké avant de lire je savais que ça allait être important`, lang: 'fr', delay: 105.17, likes: 33, author: 395 },
      { ref: 's5-197', text: `Imagine being Shelby and finding out from this post`, translation: `Imagine être Shelby et découvrir tout ça avec cette publication`, lang: 'en', delay: 108.23, likes: 205, author: 405 },
      { ref: 's5-198', text: `je veux le récit minute par minute maintenant`, lang: 'fr', delay: 112.11, likes: 78, author: 415 },
      { ref: 's5-199', parentRef: 's5-198', text: `ça a sûrement duré quinze secondes en tout`, lang: 'fr', delay: 112.39, likes: 9, author: 425 },
      { ref: 's5-200', text: `not the most dramatic fifteen seconds of the year`, translation: `pas les quinze secondes les plus dramatiques de l'année`, lang: 'en', delay: 115.24, likes: 149, author: 435 },
      { ref: 's5-201', text: `ils ont peut-être juste croisé les humains pas décidé eux-mêmes`, lang: 'fr', delay: 118.16, likes: 67, author: 445 },
      { ref: 's5-202', parentRef: 's5-201', text: `merci enfin du réalisme`, lang: 'fr', delay: 118.45, likes: 3, author: 455 },
      { ref: 's5-203', text: `Shelby a un harnais rouge`, editedText: `Shelby a un harnais bordeaux*\n\nEdit : apparemment la nuance était capitale pour certaines personnes`, lang: 'fr', delay: 121.09, likes: 26, author: 465, edited: true, editAfter: 31 },
      { ref: 's5-204', text: `the color correction in the comments is taking me out`, translation: `la correction de couleur dans les commentaires me termine`, lang: 'en', delay: 123.27, likes: 83, author: 475 },
      { ref: 's5-205', text: `je reviens deux heures après et vous débattez encore`, lang: 'fr', delay: 126.14, likes: 21, author: 485 },
      { ref: 's5-206', parentRef: 's5-205', text: `on a pas encore le témoignage de Shelby`, lang: 'fr', delay: 126.43, likes: 5, author: 15 },
      { ref: 's5-207', text: `Cannelle, tu l'as suivie du regard après ?`, lang: 'fr', delay: 129.18, likes: 119, author: 25 },
      { ref: 's5-208', parentRef: 's5-207', text: `Je regardais le trottoir.`, lang: 'fr', delay: 166.12, likes: 4200, creator: true, viral: true },
      { ref: 's5-209', parentRef: 's5-208', text: `donc oui`, lang: 'fr', delay: 166.39, likes: 173, author: 25 },
      { ref: 's5-210', parentRef: 's5-209', text: `HE DID NOT DENY IT`, translation: `IL N'A PAS DÉMENTI`, lang: 'en', delay: 166.67, likes: 48, author: 35 },
      { ref: 's5-211', text: `this is the closest we will get to a confession`, translation: `c'est ce qui se rapproche le plus d'un aveu`, lang: 'en', delay: 170.23, likes: 317, author: 45 },
      { ref: 's5-212', text: `le commentaire de Cannelle vient de relancer toute l'affaire`, lang: 'fr', delay: 173.19, likes: 143, author: 55 },
      { ref: 's5-213', text: `je voulais juste voir un chien maintenant je prends parti`, lang: 'fr', delay: 177.08, likes: 39, author: 75 },
      { ref: 's5-214', text: `Shelby supporters check in`, translation: `les supporters de Shelby, manifestez-vous`, lang: 'en', delay: 181.26, likes: 92, author: 85 },
      { ref: 's5-215', parentRef: 's5-214', text: `présente depuis la première accusation`, lang: 'fr', delay: 181.54, likes: 4, author: 95 },
      { ref: 's5-216', parentRef: 's5-215', text: `moi aussi mais Cannelle me fait rire donc je suis faible`, lang: 'fr', delay: 181.82, likes: 2, author: 105 },
      { ref: 's5-217', text: `est-ce qu'on aura un deuxième épisode demain`, lang: 'fr', delay: 188.11, likes: 61, author: 115 },
      { ref: 's5-218', text: `no sequel, let the tension breathe`, translation: `pas de suite, laissez la tension respirer`, lang: 'en', delay: 193.22, likes: 117, author: 125 },
      { ref: 's5-219', text: `j'ai changé d'avis team Shelby`, editedText: `j'ai changé d'avis : team Shelby\n\nEdit : je précise que c'est uniquement à cause de la réponse “je regardais le trottoir”`, lang: 'fr', delay: 198.14, likes: 84, author: 135, edited: true, editAfter: 64 },
      { ref: 's5-220', text: `three hours later and “I was looking at the pavement” is still funny`, translation: `trois heures après et “je regardais le trottoir” me fait toujours rire`, lang: 'en', delay: 205.27, likes: 229, author: 145 },
      { ref: 's5-221', text: `ceux qui arrivent maintenant vous avez raté une époque`, lang: 'fr', delay: 216.18, likes: 36, author: 155 },
      { ref: 's5-222', parentRef: 's5-221', text: `résumé svp j'étais au travail`, lang: 'fr', delay: 216.47, likes: 7, author: 165 },
      { ref: 's5-223', parentRef: 's5-222', text: `ils se sont croisés, ignorés et Cannelle surveillait apparemment le sol`, lang: 'fr', delay: 216.75, likes: 18, author: 155 },
      { ref: 's5-224', parentRef: 's5-223', text: `perfect thank you`, translation: `parfait merci`, lang: 'en', delay: 217.03, likes: 1, author: 165 },
      { ref: 's5-225', text: `I came back for the comments and they somehow got worse`, translation: `Je suis revenue pour les commentaires et ils sont devenus encore pires`, lang: 'en', delay: 231.19, likes: 133, author: 175 },
      { ref: 's5-226', text: `espero que Shelby duerma tranquila sin saber nada de esto`, translation: `j'espère que Shelby dort paisiblement sans rien savoir de tout ça`, lang: 'es', delay: 247.12, likes: 76, author: 185 },
      { ref: 's5-227', text: `la publication a déjà été partagée partout dans mon groupe`, editedText: `la publication a déjà été partagée partout dans mon groupe\n\nEdit : bilan quatre heures plus tard, le groupe est coupé en deux et ma tante soutient Shelby`, lang: 'fr', delay: 265.08, likes: 48, author: 195, edited: true, editAfter: 245 },
      { ref: 's5-228', text: `someone made a slow-motion video out of one still image`, translation: `quelqu'un a réussi à faire un ralenti avec une seule photo fixe`, lang: 'en', delay: 284.17, likes: 152, author: 205 },
      { ref: 's5-229', parentRef: 's5-228', text: `internet ne déçoit jamais`, lang: 'fr', delay: 284.46, likes: 4, author: 215 },
      { ref: 's5-230', text: `FIRST du lendemain`, editedText: `FIRST du lendemain\n\nEdit : oui je sais que ça n'a aucun sens c'était le but`, lang: 'fr', delay: 1447.13, likes: 8, author: 327, edited: true, editAfter: 22, firstClaim: true }
    ],
    'cannelle-an-1-006': [
      { ref: 's6-01', text: `FIRST j'ai même pas regardé la photo`, lang: 'fr', delay: 0, likes: 1, author: 207, firstClaim: true },
      { ref: 's6-02', text: `first from the notification squad`, translation: `premier de l'équipe des notifications`, lang: 'en', delay: 0.38, likes: 18, author: 237, firstClaim: true },
      { ref: 's6-03', parentRef: 'base-2', text: `elle a surtout survécu six mois seule derrière un canapé, respect`, lang: 'fr', delay: 8.4, likes: 3, author: 44 },
      { ref: 's6-04', parentRef: 'base-3', text: `he definitely hid it and forgot`, translation: `il l'a clairement cachée puis oubliée`, lang: 'en', delay: 15.2, likes: 2, author: 21 },
      { ref: 's6-05', parentRef: 's6-04', text: `non je vote pour un lancer raté derrière le canapé`, lang: 'fr', delay: 17.1, likes: 1, author: 4 },
      { ref: 's6-06', parentRef: 's6-05', text: `okay that is also extremely believable`, translation: `bon, c'est aussi extrêmement crédible`, lang: 'en', delay: 18.6, likes: 0, author: 21 },
      { ref: 's6-07', text: `first avec vingt-sept minutes de retard ça compte`, lang: 'fr', delay: 27.3, likes: 0, author: 257, firstClaim: true },
      { ref: 's6-08', text: `elle avait un nom cette peluche ou c'était juste “le jouet” ?`, lang: 'fr', delay: 31.4, likes: 74, author: 53 },
      { ref: 's6-09', parentRef: 's6-08', text: `chez moi tous les jouets finissent par s'appeler bébé`, lang: 'fr', delay: 36.2, likes: 4, author: 65 },
      { ref: 's6-10', text: `Vous lui donnez combien de temps avant de reperdre un morceau ?`, lang: 'fr', delay: 54.8, likes: 463, author: 81 },
      { ref: 's6-11', parentRef: 's6-10', text: `quatorze minutes précisément`, lang: 'fr', delay: 58.1, likes: 6, author: 91 },
      { ref: 's6-12', parentRef: 's6-11', text: `fourteen is generous, I give him three`, translation: `quatorze c'est généreux, je lui donne trois minutes`, lang: 'en', delay: 60.4, likes: 3, author: 101 },
      { ref: 's6-13', parentRef: 's6-12', text: `vous êtes tous les deux beaucoup trop optimistes`, lang: 'fr', delay: 63.2, likes: 1, author: 81 },
      { ref: 's6-14', parentRef: 's6-13', text: `Onze minutes.`, lang: 'fr', delay: 91.7, likes: 1680, author: 0, creator: true, viral: true },
      { ref: 's6-15', parentRef: 's6-14', text: `IL A CHRONOMÉ 😭`, lang: 'fr', delay: 93.1, likes: 47, author: 91 },
      { ref: 's6-16', parentRef: 's6-15', text: `and came back with evidence`, translation: `et il est revenu avec une preuve`, lang: 'en', delay: 95.2, likes: 5, author: 101 },
      { ref: 's6-17', text: `je veux voir l'état actuel du jouet maintenant`, editedText: `je veux voir l'état actuel du jouet maintenant\n\nEdit : j'avais pas vu le petit trou sous l'oreille sur la photo, je retire “actuel”, il était déjà condamné`, lang: 'fr', delay: 142, likes: 96, author: 114, edited: true, editAfter: 83 },
      { ref: 's6-18', parentRef: 'base-8', text: `an after picture might be too graphic for this app`, translation: `une photo après serait peut-être trop violente pour cette application`, lang: 'en', delay: 181, likes: 2, author: 44 },
      { ref: 's6-19', text: `question sans rapport mais le tapis vient d'où svp`, lang: 'fr', delay: 233, likes: 0, author: 145 },
      { ref: 's6-20', text: `the dust under my couch could probably form its own dog`, translation: `la poussière sous mon canapé pourrait probablement former son propre chien`, lang: 'en', delay: 510, likes: 41, author: 134 },
      { ref: 's6-21', parentRef: 's6-20', text: `merci je culpabilise moins d'un coup`, lang: 'fr', delay: 518, likes: 1, author: 145 },
      { ref: 's6-22', text: `il nous faut une cérémonie officielle pour tous les jouets disparus derrière les meubles`, lang: 'fr', delay: 1720, likes: 53, author: 155 },
      { ref: 's6-23', text: `I came back two days later and I still need confirmation that the toy is alive`, translation: `je reviens deux jours plus tard et j'attends toujours la confirmation que le jouet est vivant`, lang: 'en', delay: 2940, likes: 12, author: 165 },
      { ref: 's6-24', text: `une semaine après : est-ce qu'il en reste quelque chose`, lang: 'fr', delay: 10140, likes: 7, author: 175 }
    ]
  };

  /* Longue traîne explicite du post Shelby. Le rush reste très fort au départ,
     mais plusieurs conversations reprennent ensuite pendant dix jours au lieu
     de faire arriver presque tout le fil dans les six premières heures. */
  const RS_SHELBY_LATE_DELAYS = {
    's5-163': 480, 's5-164': 510, 's5-165': 540, 's5-166': 545, 's5-167': 550,
    's5-168': 600, 's5-169': 605, 's5-170': 610, 's5-171': 660,
    's5-172': 720, 's5-173': 725, 's5-174': 730, 's5-175': 780,
    's5-176': 840, 's5-177': 900, 's5-178': 905, 's5-179': 960,
    's5-180': 965, 's5-181': 1020, 's5-182': 1080, 's5-183': 1140,
    's5-184': 1145, 's5-185': 1150, 's5-186': 1200, 's5-187': 1260,
    's5-188': 1265, 's5-189': 1320, 's5-190': 1380, 's5-191': 1385,
    's5-192': 1390, 's5-193': 1500, 's5-194': 1505, 's5-195': 1510,
    's5-196': 1600, 's5-197': 1720, 's5-198': 1800, 's5-199': 1805,
    's5-200': 2160, 's5-201': 2400, 's5-202': 2405, 's5-203': 2880,
    's5-204': 3240, 's5-205': 3600, 's5-206': 3605, 's5-207': 4320,
    's5-208': 4370, 's5-209': 4375, 's5-210': 4380, 's5-211': 5040,
    's5-212': 5760, 's5-213': 6480, 's5-214': 7200, 's5-215': 7205,
    's5-216': 7210, 's5-217': 7920, 's5-218': 8640, 's5-219': 9360,
    's5-220': 10080, 's5-221': 10800, 's5-222': 10805, 's5-223': 10810,
    's5-224': 10815, 's5-225': 11520, 's5-226': 12240, 's5-227': 12960,
    's5-228': 13680, 's5-229': 13685
  };
  RS_SCRIPTED_THREAD_ADDITIONS['cannelle-an-1-005'].forEach(item => {
    if (Object.prototype.hasOwnProperty.call(RS_SHELBY_LATE_DELAYS, item.ref)) {
      item.delay = RS_SHELBY_LATE_DELAYS[item.ref];
    }
  });

  function rsVaryYearLine(text, language, occurrence, creator) {
    if (occurrence === 0) return text;
    const prefixes = {
      fr: ['', 'franchement, ', 'en vrai, ', `j'avoue, `, 'bon, ', 'personnellement, ', 'par contre, ', 'je confirme, '],
      en: ['', 'honestly, ', 'actually, ', 'I have to admit, ', 'okay, ', 'personally, ', 'to be fair, ', 'I agree, '],
      es: ['', 'sinceramente, ', 'la verdad, ', 'tengo que admitirlo, ', 'bueno, ', 'personalmente, ', 'en realidad, ', 'estoy de acuerdo, ']
    };
    const prefix = (prefixes[language] || prefixes.fr)[occurrence % 8];
    const lowered = prefix ? text.charAt(0).toLowerCase() + text.slice(1) : text;
    return prefix + lowered + (occurrence >= 8 ? ' 😭' : '');
  }

  function rsBuildYearThreadPlan(post, postIndex) {
    const topic = post.topic || rsCommentTopic(post);
    const pack = RS_YEAR_THREAD_PACKS[topic] || RS_YEAR_THREAD_PACKS.home;
    const occurrence = RS_YEAR_TOPIC_OCCURRENCES[topic] || 0;
    RS_YEAR_TOPIC_OCCURRENCES[topic] = occurrence + 1;
    const useSpanish = postIndex % 3 === 0;
    const creatorAnswers = postIndex % 17 === 0;
    const lines = [
      { text: pack.fr1, lang: 'fr' },
      { text: pack.en1[1], original: pack.en1[0], lang: 'en' },
      { text: pack.q1, lang: 'fr' },
      { text: pack.a1, lang: 'fr', parent: 3 },
      { text: pack.story, lang: 'fr' },
      { text: pack.enReply[1], original: pack.enReply[0], lang: 'en', parent: 5 },
      { text: pack.short, lang: 'fr' },
      { text: pack.enQuestion[1], original: pack.enQuestion[0], lang: 'en' },
      { text: pack.answer2, lang: 'fr', parent: 8, creator: creatorAnswers },
      useSpanish
        ? { text: pack.es[1], original: pack.es[0], lang: 'es' }
        : { text: pack.late, original: pack.lateEn, lang: 'en' }
    ];
    const baseLikes = { viral: 520, question: 310, announcement: 230, standard: 150, quiet: 65 }[post.engagementType] || 150;
    const delays = [3, 8, 17, 29, 52, 86, 170, 410, 920, 3600];
    return lines.map((line, index) => ({
      id: 'pc-' + String(index + 1).padStart(2, '0'),
      parentPlanId: line.parent ? 'pc-' + String(line.parent).padStart(2, '0') : null,
      by: rsPlannedCommenter(line.lang, postIndex * 19 + index * 7),
      creator: !!line.creator,
      text: rsVaryYearLine(line.text, line.lang, occurrence, line.creator),
      language: line.lang,
      originalText: line.original ? rsVaryYearLine(line.original, line.lang, occurrence, line.creator) : null,
      translationText: line.original ? rsVaryYearLine(line.text, 'fr', occurrence, line.creator) : null,
      delayMinutes: delays[index] + (postIndex % 4),
      targetLikes: Math.max(3, Math.round(baseLikes * (1 - index * 0.065) * (0.72 + ((postIndex + index * 3) % 9) / 20))),
      viral: index === 0 && post.engagementType === 'viral',
      likedByCannelle: index === 4 && postIndex % 9 === 0,
      cannelleLikeDelayMinutes: 50 + index * 37,
      willEdit: index === 5 && postIndex % 5 === 0,
      editAfterMinutes: 70 + index * 8,
      willDelete: false,
      deleteAfterMinutes: 0
    }));
  }

  function rsBuildScriptedCommentPlan(post) {
    const baseThread = RS_SCRIPTED_COMMENT_THREADS[post.key];
    if (!baseThread) return null;
    const additions = RS_SCRIPTED_THREAD_ADDITIONS[post.key] || [];
    const thread = baseThread.map((item, index) => Object.assign({}, item, {
      scenarioRef: 'base-' + (index + 1),
      scenarioParentRef: item.parent ? 'base-' + item.parent : null
    })).concat(additions.map(item => Object.assign({}, item, {
      scenarioRef: item.ref,
      scenarioParentRef: item.parentRef || null
    }))).sort((a, b) => a.delay - b.delay);
    const idByReference = {};
    thread.forEach((item, index) => { idByReference[item.scenarioRef] = 'pc-' + String(index + 1).padStart(2, '0'); });
    // Les cœurs d'un commentaire restent en rapport avec ceux de la publication : sur un vrai compte, le commentaire
    // le plus aimé dépasse rarement 5 % des j'aime de la publication, et la plupart n'en ont qu'une poignée.
    let plafondCommentaire = Infinity, plafondCannelle = Infinity, maxCommentaire = 0;
    try {
      let finaux = 0;
      try { finaux = Number(rsPerformanceForPost(post).finalLikes) || 0; } catch (e) { finaux = 0; }
      if (!(finaux > 0)) {
        // La date de la publication n'est pas encore fixée : on estime d'après son type.
        const taux = RS_SIMULATION.archetypes[rsInferArchetype(post)].likeRate;
        finaux = Math.round(19500 * (taux[0] + taux[1]) / 2);
      }
      // Part du commentaire le plus aimé : variable d'une publication à l'autre (entre 3 et 6,5 % environ), jamais le même chiffre partout.
      if (finaux > 0) { plafondCommentaire = Math.max(6, Math.round(finaux * (0.03 + 0.035 * rsSeededUnit(post.key, 'top-comment-share')))); plafondCannelle = Math.max(12, Math.round(finaux * (0.075 + 0.06 * rsSeededUnit(post.key, 'cannelle-comment-share')))); }
    } catch (e) { /* date pas encore connue : on garde les valeurs écrites */ }
    thread.forEach(item => { if (!item.scenarioParentRef && !item.creator && !item.viral) maxCommentaire = Math.max(maxCommentaire, Number(item.likes || 0)); });
    const planned = thread.map((item, index) => {
      const language = item.lang || 'fr';
      const id = 'pc-' + String(index + 1).padStart(2, '0');
      const isReply = !!item.scenarioParentRef;
      let targetLikes = Number(item.likes || 0);
      if (!isReply && !item.creator && !item.viral && maxCommentaire > plafondCommentaire) {
        targetLikes = Math.round(plafondCommentaire * Math.pow(targetLikes / maxCommentaire, 1.5));
      }
      if (item.creator && targetLikes > plafondCannelle) {
        targetLikes = Math.round(plafondCannelle * (0.72 + 0.28 * rsSeededUnit(post.key, 'cannelle-reply-like-' + index)));
      }
      // Sur un vrai fil, la grande majorité des réponses restent à 0–7 cœurs.
      // Une petite minorité perce davantage ; les interventions de Cannelle et
      // les réponses explicitement virales conservent leur objectif éditorial.
      if (isReply && !item.creator && !item.viral) {
        const tier = rsSeededUnit(post.key, 'scripted-reply-like-tier-' + index);
        if (tier < 0.74) {
          const lowTargets = [0, 0, 1, 1, 1, 2, 2, 3, 3, 5, 7];
          targetLikes = lowTargets[Math.floor(rsSeededUnit(post.key, 'scripted-reply-like-low-' + index) * lowTargets.length)];
        } else if (tier < 0.94) {
          targetLikes = Math.min(targetLikes, 8 + Math.floor(rsSeededUnit(post.key, 'scripted-reply-like-mid-' + index) * 28));
        } else {
          targetLikes = Math.min(targetLikes, 40 + Math.floor(rsSeededUnit(post.key, 'scripted-reply-like-high-' + index) * 91));
        }
      }
      return {
        id: id,
        parentPlanId: item.scenarioParentRef ? idByReference[item.scenarioParentRef] : null,
        by: rsPlannedCommenter(language, item.author == null ? index : item.author),
        creator: !!item.creator,
        // Les langues étrangères restent visibles dans leur version originale.
        // La traduction française n'apparaît qu'après une action du visiteur.
        text: item.text,
        language: language,
        originalText: language === 'en' || language === 'es' ? item.text : null,
        translationText: language === 'en' || language === 'es' ? item.translation : null,
        delayMinutes: item.delay,
        targetLikes: (isReply && !item.creator && !item.viral) ? Math.min(targetLikes, Math.round(plafondCommentaire * 0.6)) : targetLikes,
        viral: !!item.viral,
        firstClaim: !!item.firstClaim,
        likedByCannelle: !!item.cannelleLike,
        cannelleLikeDelayMinutes: 35 + index * 41,
        willEdit: !!item.edited,
        editedText: item.editedText || null,
        editAfterMinutes: item.editAfter == null ? 24 + index * 3 : item.editAfter,
        willDelete: !!item.deleted,
        deleteAfterMinutes: 180 + index * 17
      };
    });
    const plannedById = new Map(planned.map(comment => [comment.id, comment]));
    planned.forEach(comment => {
      if (!comment.parentPlanId) return;
      const parent = plannedById.get(comment.parentPlanId);
      if (!parent) return;
      comment.replyToHandle = parent.creator ? RS_PROFILE.handle : rsCommenter(parent.by).handle;
    });
    return planned;
  }

  function rsBuildPostCommentPlan(post, postIndex) {
    const scriptedPlan = rsBuildScriptedCommentPlan(post);
    if (scriptedPlan) return scriptedPlan;
    return [];
  }

  function rsEditorialPost(index, delayHours) {
    // L'anniversaire est retiré de la rotation ordinaire : ses trois posts sont
    // replacés plus bas autour du véritable 28 août.
    const rotationThemes = RS_EDITORIAL_THEMES.filter(item => item.topic !== 'birthday');
    const theme = rotationThemes[(index * 7 + Math.floor(index / 4)) % rotationThemes.length];
    const start = theme.starts[(index * 5 + 1) % theme.starts.length];
    const end = theme.ends[(index * 3 + Math.floor(index / 6)) % theme.ends.length];
    const key = 'cannelle-an-1-' + String(index + 1).padStart(3, '0');
    const typeRoll = (index * 17 + 11) % 100;
    let type = typeRoll < 43 ? 'texte' : typeRoll < 79 ? 'photo' : typeRoll < 91 ? 'sondage' : 'video';
    if (theme.topic === 'memory' || theme.topic === 'birthday') type = 'photo';
    if (theme.topic === 'question') type = 'sondage';
    const post = {
      key: key, enabled: true, type: type, topic: theme.topic,
      schedule: { mode: 'first_visit', delayHours: Number(delayHours.toFixed(2)) },
      text: start + ' ' + end,
      baseLikes: 0, comments: [],
      engagementType: theme.topic === 'question' ? 'question' : ((index % 47 === 0) ? 'viral' : (index % 19 === 0 ? 'quiet' : 'standard'))
    };
    if (type === 'photo') {
      post.img = 'post-cannelle-' + String(index + 1).padStart(3, '0') + '.png';
      post.imageBrief = theme.image;
    }
    if (type === 'video') {
      post.videoId = '';
      post.videoBrief = theme.image + ', courte vidéo verticale naturelle de 8 à 20 secondes';
    }
    if (type === 'sondage') {
      const lowerText = post.text.toLowerCase();
      let labels;
      if (/combien de siestes/.test(lowerText)) labels = ['Une', 'Trois', 'Autant que nécessaire'];
      else if (/sieste sous la couette|couette ou sur le canapé/.test(lowerText)) labels = ['Sous la couette', 'Sur le canapé', 'Les deux selon l’heure'];
      else if (/nuggets ou crêpes/.test(lowerText)) labels = ['Nuggets', 'Crêpes', 'Les deux évidemment'];
      else if (/course entre shelby/.test(lowerText)) labels = ['Cannelle', 'Shelby', 'Match nul diplomatique'];
      else if (/sirènes?/.test(lowerText)) labels = ['Répondre en hurlant', 'Les laisser chanter', 'Faire un duo'];
      else if (/promenade|reniflage/.test(lowerText)) labels = ['Promenade longue', 'Reniflage illimité', 'Retour dans les bras'];
      else {
        const pollLabelsByTopic = {
          food: ['Nuggets', 'Crêpes', 'Refuser les croquettes'],
          sleep: ['Sous la couette', 'Sur le canapé', 'Partout à la fois'],
          walk: ['Continuer à renifler', 'Avancer plus vite', 'Faire les deux'],
          shelby: ['Cannelle a raison', 'Shelby a raison', 'Trêve diplomatique'],
          siren: ['Répondre en hurlant', 'Les laisser chanter', 'Faire un duo'],
          toys: ['Prise de catch', 'Test des dents', 'Laisser le jouet tranquille'],
          fear: ['Aboyer à distance', 'Repli stratégique', 'Demander du renfort'],
          president: ['Nuggets officiels', 'Sieste présidentielle', 'Dossiers sous la couette'],
          smell: ['Cannelle est innocent', 'Cannelle est suspect', 'Il faut poursuivre l’enquête'],
          home: ['Le canapé', 'La couette', 'Le coussin'],
          memory: ['Même regard', 'Même attitude', 'Encore plus de photos bébé'],
          rox: ['Lui envoyer une pensée', 'Respecter sa vie privée', 'Prendre de ses nouvelles'],
          ego: ['Son regard', 'Sa vitesse', 'Son charisme']
        };
        labels = pollLabelsByTopic[theme.topic] || ['Oui', 'Non', 'À vérifier'];
      }
      post.poll = { options: labels.map((label, optionIndex) => ({ label: label, targetVotes: 180 + ((index + 3) * (optionIndex + 5) * 37) % 1120 })) };
    }
    if (RS_ONE_OFF_POSTS[index]) {
      Object.assign(post, RS_ONE_OFF_POSTS[index]);
      if (post.type === 'photo' && !post.img) post.img = 'post-cannelle-' + String(index + 1).padStart(3, '0') + '.png';
    }
    return post;
  }

  function rsBuildEditorialCalendar() {
    const posts = [rsEditorialPost(0, 0)];
    // 209 intervalles irréguliers sont redimensionnés sur environ 360 jours.
    // Les petits intervalles créent quelques doubles publications ; les grands,
    // des périodes silencieuses. Le résultat reste identique à chaque appareil.
    const weights = Array.from({ length: 209 }, (_, index) => {
      let hours = 12 + rsSeededUnit('editorial-gap-' + index, 'year-one') * 72;
      if (index % 31 === 8) hours += 55;
      if (index % 27 === 4) hours = 4 + rsSeededUnit(index, 'rush-gap') * 7;
      if (index % 43 === 16) hours += 78;
      return hours;
    });
    const scale = (360 * 24) / weights.reduce((sum, value) => sum + value, 0);
    let delayHours = 0;
    weights.forEach((weight, index) => {
      delayHours += weight * scale;
      posts.push(rsEditorialPost(index + 1, delayHours));
    });
    const openingPosts = [
      {
        type: 'photo', topic: 'rox', engagementType: 'viral', img: 'post-cannelle-001.png',
        text: "moi + mon frère 🐾",
        performance: { archetype: 'viral', audience: 18400, finalLikes: 11800, finalComments: 47, followerBoost: 620 },
        commentDiscoveryEnabled: true,
        imageBrief: "Photo souvenir naturelle de Cannelle et de son frère Rox quand ils étaient encore deux très jeunes chiots, côte à côte"
      },
      {
        type: 'texte', topic: 'health', engagementType: 'question',
        commentDiscoveryEnabled: false,
        performance: { archetype: 'question', audience: 18820, finalLikes: 1680, finalComments: 32, followerBoost: 46 },
        text: "Bon… bulletin pas très glamour :\n\nça fait deux jours que je n'arrive pas à faire caca. Je mange, je bois, je réclame toujours ce qui se trouve dans les assiettes, de ce côté-là, tout fonctionne. Mais là, je commence vraiment à trouver ça moins drôle.\n\nVous surveillez quoi en premier quand ça arrive à votre chien ?"
      },
      {
        type: 'photo', topic: 'sleep', engagementType: 'quiet', img: 'post-cannelle-003.png',
        commentDiscoveryEnabled: true,
        performance: { archetype: 'quiet', audience: 18960, finalLikes: 1120, finalComments: 30, followerBoost: 3 },
        text: "aujourd'hui j'ai pas grand-chose à raconter\n\nj'ai dormi presque toute la journée\n\nje crois que j'en avais besoin",
        imageBrief: "Cannelle profondément endormi sous sa couette, photo simple et intime prise sans mise en scène"
      },
      {
        type: 'texte', topic: 'walk', engagementType: 'announcement',
        commentDiscoveryEnabled: false,
        performance: { archetype: 'announcement', audience: 18980, finalLikes: 3180, finalComments: 35, followerBoost: 141 },
        text: "Je me suis encore enfui pendant la balade.\n\nAu début, j'ai couru parce que tout était ouvert devant moi. Après, je n'entendais plus personne derrière. Je connaissais le quartier, alors j'ai fini par reprendre les odeurs et les endroits que je reconnaissais jusqu'à la maison.\n\nQuand je suis revenu, personne n'a crié. C'était pire : tout le monde avait ce visage à la fois soulagé et très fâché. Depuis, le harnais a changé et les sorties aussi.\n\nJe sais retrouver mon chemin. Ça ne veut pas dire que j'avais raison de partir."
      },
      {
        type: 'photo', topic: 'shelby', engagementType: 'viral', img: 'post-cannelle-005.png',
        text: "je viens de croiser Shelby",
        performance: { archetype: 'viral', audience: 19020, finalLikes: 12000, finalComments: 247, followerBoost: 740 },
        commentDiscoveryEnabled: true,
        imageBrief: "Cannelle et Shelby vus de profil à quelques mètres l'un de l'autre, chacun regardant ostensiblement ailleurs, photo naturelle"
      },
      {
        type: 'photo', topic: 'toys', engagementType: 'standard', img: 'post-cannelle-006.png',
        performance: { archetype: 'standard', audience: 19390, finalLikes: 3260, finalComments: 36, followerBoost: 31 },
        commentDiscoveryEnabled: true,
        text: "J'ai retrouvé ça derrière le canapé. Je pensais que ce jouet avait disparu depuis des mois.",
        imageBrief: "Cannelle devant un ancien jouet un peu abîmé retrouvé derrière le canapé, photo spontanée dans le salon"
      },
      {
        type: 'texte', topic: 'fear', engagementType: 'quiet',
        text: "Il y a des jours où chaque bruit me fait sursauter. Aujourd'hui, c'était un de ces jours."
      },
      {
        type: 'texte', img: null, imageBrief: '', poll: null, topic: 'siren', engagementType: 'standard',
        text: "Une sirène est passée dans la rue tout à l'heure.\n\nJ'avais pas prévu de chanter. Elle a commencé. J'ai tenu la note jusqu'au bout."
      },
      {
        type: 'photo', topic: 'food', engagementType: 'question', img: 'post-cannelle-009.png',
        text: "On m'a donné des croquettes. J'ai attendu. Une heure après, elles étaient toujours là.",
        imageBrief: "Cannelle assis à distance de sa gamelle de croquettes intacte, regard patient et peu convaincu, photo naturelle"
      },
      {
        type: 'texte', topic: 'rox', engagementType: 'quiet',
        text: "Rox habite juste à côté et pourtant on se voit presque jamais. J'ai pensé à lui aujourd'hui."
      },
      {
        type: 'texte', topic: 'fear', engagementType: 'standard',
        text: "Pendant longtemps, dès qu'un homme s'approchait, je reculais avant même qu'il tende la main. Je ne savais pas expliquer pourquoi.\n\nUn jour, l'un d'eux m'a pris dans ses bras et m'a emmené dehors. J'ai vraiment cru qu'il me kidnappait. En fait, il me ramenait simplement là où je me sentais en sécurité. C'est le seul avec qui j'ai fini par comprendre que je pouvais attendre avant d'avoir peur.\n\nJe ne suis toujours pas devenu courageux d'un coup. Maintenant, on me laisse venir, renifler et décider. Ça prend parfois du temps. C'est mieux comme ça."
      },
      {
        type: 'photo', topic: 'memory', engagementType: 'viral', img: 'post-cannelle-012.png',
        text: "moi quand j'étais bébé",
        imageBrief: "Photo souvenir réaliste de Cannelle chiot à cinq mois, petites pattes, grandes oreilles encore irrégulièrement dressées, endormi de travers sur une couverture"
      },
      {
        type: 'sondage', topic: 'food', engagementType: 'question',
        text: "Bon. On règle ça une fois pour toutes.",
        poll: { options: [
          { label: 'Nuggets', targetVotes: 2410 },
          { label: 'Crêpes', targetVotes: 2180 },
          { label: 'Les deux', targetVotes: 3970 }
        ] }
      },
      {
        type: 'texte', img: null, imageBrief: '', poll: null, topic: 'toys', engagementType: 'standard',
        text: "J'ai fait une prise de catch à ma peluche. Elle n'a pas bougé depuis.\n\nJe précise : il a commencé."
      },
      {
        type: 'texte', topic: 'home', engagementType: 'viral',
        text: "Je viens de péter sous la couette.\n\nMême moi je suis sorti."
      },
      {
        type: 'photo', topic: 'walk', engagementType: 'standard', img: 'post-cannelle-016.png',
        text: "14 h 07 : j'ai trouvé une odeur.\n14 h 26 : on était toujours au même endroit.",
        imageBrief: "Photo naturelle de Cannelle en promenade, truffe collée au sol sur un petit coin d'herbe, totalement absorbé par une odeur"
      },
      {
        type: 'texte', topic: 'memory', engagementType: 'announcement',
        text: "On m'a raconté cette histoire tellement de fois que j'ai fini par avoir l'impression de m'en souvenir.\n\nQuand j'étais tout petit, ma mère m'a fait tomber dans les escaliers. Je précise tout de suite : je n'ai rien eu de grave. Tout le monde a eu peur, sauf moi. Apparemment, je suis resté quelques secondes en bas à essayer de comprendre, puis je suis reparti jouer.\n\nJe préfère croire qu'elle testait quelque chose. Mon équilibre, peut-être. Ou la vitesse à laquelle les humains pouvaient descendre un escalier en criant mon nom. Elle n'a jamais donné sa version."
      },
      {
        type: 'photo', topic: 'home', engagementType: 'quiet', img: 'post-cannelle-018.png',
        text: "rien de spécial aujourd'hui. j'aimais bien la lumière",
        imageBrief: "Portrait naturel et non posé de Cannelle près d'une fenêtre en fin d'après-midi, lumière douce sur ses oreilles et son museau"
      },
      {
        type: 'photo', topic: 'shelby', engagementType: 'viral', img: 'post-cannelle-019.png',
        text: "Ne tirez aucune conclusion de cette photo.",
        imageBrief: "Cannelle et Shelby assis chacun à une extrémité du même canapé, assez calmes mais séparés par une distance prudente, photo spontanée"
      },
      {
        type: 'texte', topic: 'home', engagementType: 'standard',
        text: "Bilan de la journée\n\n☑ renifler le même endroit pendant dix-neuf minutes\n☑ faire trois siestes\n☑ déplacer une peluche jusqu'au couloir\n☐ répondre quand on m'appelle\n☐ manger les croquettes\n\nOn terminera demain."
      },
      {
        type: 'texte', img: null, imageBrief: '', poll: null, topic: 'walk', engagementType: 'standard',
        text: "On m'a lâché dans un grand pré. Une ligne droite, un virage serré, un dérapage à la fin.\n\n6 kg. Beaucoup trop de vitesse."
      },
      {
        type: 'photo', topic: 'walk', engagementType: 'standard', img: 'post-cannelle-022.png',
        text: "Je déteste cette photo.",
        imageBrief: "Photo naturelle et comique de Cannelle trempé après une promenade sous la pluie, poils collés, petite mèche sur le front et traces de pattes mouillées derrière lui"
      },
      {
        type: 'texte', topic: 'fear', engagementType: 'announcement',
        text: "Un grand chien a couru vers moi pendant la balade aujourd'hui. Il voulait probablement jouer. Moi, je ne le savais pas.\n\nJe me suis caché derrière les premières jambes que j'ai trouvées. Son humain l'a rappelé tout de suite et il est reparti. Personne n'a été blessé, personne ne s'est disputé, mais j'ai eu besoin de quelques minutes avant de recommencer à marcher.\n\nAprès, j'ai trouvé une odeur intéressante et la promenade a continué."
      },
      {
        type: 'photo', topic: 'sleep', engagementType: 'quiet', img: 'post-cannelle-024.png',
        text: "",
        imageBrief: "Cannelle presque entièrement caché sous une couette, uniquement le bout de sa truffe visible dans une petite ouverture, lumière très douce"
      },
      {
        type: 'texte', topic: 'question', engagementType: 'question',
        text: "Posez vos questions. J'en choisirai quelques-unes."
      },
      {
        type: 'photo', topic: 'walk', engagementType: 'question', img: 'post-cannelle-026.png',
        text: "Nouveau harnais. Je sais pas encore.",
        imageBrief: "Cannelle portant pour la première fois un harnais coloré bien ajusté, debout dans le salon avec une expression incertaine ; deuxième vue suggérée de profil pour voir les sangles"
      },
      {
        type: 'texte', topic: 'food', engagementType: 'viral',
        text: "J'ai mangé une croquette."
      },
      {
        type: 'photo', topic: 'rox', engagementType: 'standard', img: 'post-cannelle-028.png',
        text: "On avait un seul jouet pour deux.",
        imageBrief: "Vieille photo naturelle de Cannelle et Rox chiots autour de la même grande peluche déjà un peu abîmée, sans regarder l'appareil"
      },
      {
        type: 'texte', topic: 'walk', engagementType: 'announcement',
        text: "La première fois que je me suis vraiment enfui, j'ai couru sans réfléchir. Au début, j'entendais encore les voix derrière moi. Puis plus rien.\n\nJe connaissais les rues, mais pas dans ce sens-là. J'ai continué jusqu'à ne plus savoir où aller. Alors je me suis arrêté. J'ai reconnu un portail, puis une odeur, puis le chemin qui revenait vers la maison.\n\nQuand je suis arrivé, tout le monde avait l'air soulagé et furieux en même temps. Moi, j'étais surtout fatigué. Après ça, on a changé mon équipement et surveillé les sorties autrement. Je sais retrouver mon chemin. Ça ne veut pas dire que je dois repartir."
      },
      {
        type: 'texte', img: null, imageBrief: '', poll: null, topic: 'home', engagementType: 'standard',
        text: "J'ai voulu sauter sur le canapé. J'ai mal calculé la distance. Il y avait une couverture en dessous, et des témoins.\n\nJe ne raconterai pas la suite."
      },
      {
        type: 'texte', topic: 'question', engagementType: 'question',
        text: "Question sérieuse : c'est quoi le truc complètement banal que votre chien refuse de faire comme tous les autres chiens ?"
      },
      {
        type: 'photo', topic: 'home', engagementType: 'standard', img: 'post-cannelle-032.png',
        text: "",
        imageBrief: "Photo naturelle en gros plan de Cannelle dehors dans une lumière douce, une oreille légèrement repliée et une toute petite feuille posée sur le museau ; il regarde l'appareil sans poser"
      },
      {
        type: 'texte', topic: 'fear', engagementType: 'standard',
        text: "Je viens de passer dix minutes à aboyer sur un sac-poubelle.\n\nIl n'était pas là hier."
      },
      {
        type: 'texte', topic: 'walk', engagementType: 'announcement',
        text: "Il y a un endroit où je m'arrête à chaque promenade. Rien de particulier à regarder : un mur, un portail fermé et un bout de trottoir.\n\nQuelqu'un que je connaissais vivait là avant. Ça fait longtemps que je ne le vois plus, mais l'endroit n'a jamais complètement changé pour moi. Certaines odeurs disparaissent vite. D'autres restent mélangées à tout le reste, ou peut-être que je me souviens simplement du chemin.\n\nAujourd'hui, je suis resté devant le portail un peu plus longtemps que d'habitude. Puis j'ai continué ma balade."
      },
      {
        type: 'texte', img: null, imageBrief: '', poll: null, topic: 'food', engagementType: 'standard',
        text: "Quelqu'un a ouvert un sachet à l'autre bout de la maison. Je dormais.\n\nJ'ai entendu."
      }
    ];
    openingPosts.forEach((replacement, index) => Object.assign(posts[index], replacement));
    const birthdayCycle = [
      {
        schedule: { mode: 'annual_cycle', month: 7, day: 28, hour: 10, offsetDays: -4, cycleStartOffsetDays: -4 },
        text: "Le 28 août approche. Vous avez encore quelques jours pour organiser les nuggets, les crêpes et les hommages officiels.",
        engagementType: 'question'
      },
      {
        schedule: { mode: 'annual_cycle', month: 7, day: 28, hour: 11, offsetDays: 0, cycleStartOffsetDays: -4 },
        text: "Aujourd'hui, c'est mon anniversaire. Le programme officiel : être admiré, manger quelque chose de bon, puis récupérer de cet effort sous la couette.",
        engagementType: 'viral'
      },
      {
        schedule: { mode: 'annual_cycle', month: 7, day: 28, hour: 18, offsetDays: 2, cycleStartOffsetDays: -4 },
        text: "Les festivités sont terminées. Merci pour vos messages. Je conserve les cadeaux et je commence dès maintenant à préparer le prochain 28 août.",
        engagementType: 'standard'
      }
    ];
    birthdayCycle.forEach((special, index) => {
      const post = posts[posts.length - 3 + index];
      Object.assign(post, special, {
        type: 'photo', topic: 'birthday',
        img: 'post-cannelle-' + String(post.key.split('-').pop()).padStart(3, '0') + '.png',
        imageBrief: "Cannelle devant une décoration d'anniversaire réaliste, avec une ambiance différente des autres photos de la série"
      });
    });
    const usedTexts = new Map();
    const naturalAsides = [
      "Je maintiens cette version des faits.", "Le dossier reste ouvert.",
      "Je n'ajouterai rien avant ma prochaine sieste.", "Cette information a été vérifiée par mes soins.",
      "Personne ne m'avait demandé ce communiqué, mais il était nécessaire.", "Les témoins peuvent confirmer, sauf Shelby.",
      "Mon équipe refuse de répondre aux questions pour le moment.", "Ce point sera réévalué après le repas.",
      "Je considère maintenant le sujet réglé.", "Les preuves sont actuellement rangées sous la couette.",
      "Un bilan complémentaire sera publié si j'en ai envie.", "Merci de respecter la procédure officielle."
    ];
    posts.forEach((post, index) => {
      const occurrence = usedTexts.get(post.text) || 0;
      if (occurrence > 0) post.text += ' ' + naturalAsides[(index + occurrence * 5) % naturalAsides.length];
      usedTexts.set(post.text.replace(/ (Je maintiens|Le dossier|Je n'ajouterai|Cette information|Personne ne m'avait|Les témoins|Mon équipe|Ce point|Je considère|Les preuves|Un bilan|Merci de respecter).*$/, ''), occurrence + 1);
    });
    posts.forEach((post, index) => {
      post.plannedComments = rsBuildPostCommentPlan(post, index);
      post.commentPlanVersion = 18;
      // Qualité avant quantité : le reste demeure en réserve et n'apparaît pas
      // tant que publication et conversation n'ont pas été écrites ensemble.
      // Toutes les publications écrites avec leur conversation sont publiées (le tri se fait juste après, avec
      // rsTravaillee). Seule exception : une vidéo dont le fichier n'a pas encore été fourni reste en réserve.
      post.enabled = !(post.type === 'video' && !post.videoId);
    });
    return posts;
  }

  // Seules les publications vraiment travaillées (avec leur propre fil de commentaires écrit à la main)
  // sont publiées. Les publications assemblées automatiquement ne sont plus utilisées.
  const rsTravaillee = post => !!(RS_SCRIPTED_COMMENT_THREADS[post.key] && RS_SCRIPTED_COMMENT_THREADS[post.key].length);
  const RS_SCHEDULED_POSTS = rsBuildEditorialCalendar().filter(rsTravaillee);

  const RS_AUTO_POSTING = {
    // Le calendrier éditorial d'un an est désormais la source principale.
    // Ce générateur reste disponible dans la Régie, mais il est désactivé par défaut.
    enabled: false,
    // Environ six mois d'historique sans alourdir le DOM : le fil est paginé plus bas.
    maxStoredPosts: 180,
    phases: {
      rush: { weight: 0.10, intervalsHours: [2.5, 8], sequenceLength: [2, 5] },
      normal: { weight: 0.68, intervalsHours: [16, 42], sequenceLength: [3, 8] },
      quiet: { weight: 0.22, intervalsHours: [48, 120], sequenceLength: [1, 4] }
    },
    texts: [
      "J'ai entendu le mot promenade depuis une autre pièce. Je reste vigilant.",
      "Point météo : plaid recommandé toute la journée.",
      "Shelby est passée devant moi sans autorisation préalable.",
      "Réunion importante avec mon coussin à 15 h. Présence obligatoire.",
      "J'ai accepté une croquette différente. La négociation a été difficile.",
      "Le facteur est encore venu sans prendre rendez-vous.",
      "Une minute de silence pour la friandise tombée sous le canapé.",
      "Je confirme officiellement que le canapé est à moi.",
      "Aujourd'hui, activité modérée : trois déplacements jusqu'à la cuisine.",
      "On me demande d'être raisonnable. La demande est en cours d'examen.",
      "Alerte : un bruit suspect a été entendu dans le couloir.",
      "Je publierai un communiqué après ma sieste. Peut-être."
    ]
  };

  const RS_COMMUNITY_COMMENTS = [
    "Elle a encore parfaitement raison.", "Le niveau de sérieux de cette annonce.",
    "J'attendais cette mise au point.", "Cannelle ne déçoit jamais.",
    "La communication est très claire.", "Enfin quelqu'un qui dit les choses.",
    "Je valide entièrement cette décision.", "On veut la suite maintenant.",
    "C'est la publication qu'il me fallait aujourd'hui.", "Le service communication travaille bien.",
    "Je suis venu pour les nouvelles officielles.", "Ça méritait effectivement une publication.",
    "Je transmets immédiatement cette information.", "Toujours aussi professionnelle.",
    "Cette histoire prend une tournure sérieuse.", "Je savais que quelque chose se préparait.",
    "Le détail qui change absolument tout.", "Merci pour cette transparence.",
    "Je demande une conférence de presse.", "Tout le monde devrait voir ça.",
    "J'ai ri beaucoup trop fort.", "Le timing de cette publication est parfait.",
    "Je ne m'attendais vraiment pas à cette conclusion.", "On peut avoir le contexte complet ?",
    "C'est précisément pour ce genre de nouvelles que je suis abonné.", "L'information la plus importante de la journée.",
    "Je reviens dans une heure pour lire toutes les réponses.", "Le débat va être très sérieux ici.",
    "Je crois qu'on est nombreux à penser la même chose.", "Cette photo va rester dans l'histoire.",
    "Le niveau de confiance est impressionnant.", "Je veux une deuxième partie.",
    "Qui d'autre a relu deux fois ?", "Je ne suis pas d'accord mais l'argument se tient.",
    "Ça explique tellement de choses.", "La communauté avait besoin de cette clarification.",
    "J'attends la réaction de Shelby.", "Les réponses sont presque meilleures que la publication."
  ];

  const RS_QUESTION_COMMENTS = [
    "Oui, sans hésiter.", "Non, et je suis prêt à défendre mon avis.", "Ça dépend : on parle avant ou après la sieste ?",
    "Je vote oui, mais j'aimerais entendre les arguments de Cannelle.", "Question beaucoup plus difficile qu'elle en a l'air.",
    "J'ai changé d'avis en lisant les réponses.", "On veut les résultats du débat demain.", "Je crois que la communauté est très divisée."
  ];
  const RS_REPLY_COMMENTS = [
    "Oui, c'est exactement ça.", "Je pensais la même chose en lisant le post.", "Attends, ton explication se tient vraiment.",
    "Je ne suis pas totalement d'accord avec toi.", "Tu viens de résumer tout le débat.", "C'est la réponse que je cherchais.",
    "On va avoir besoin de l'avis officiel de Cannelle.", "J'avais raté ce détail, bien vu.",
    "Ça change complètement ma lecture.", "Je crois qu'on peut tous valider ça."
  ];

  /* Les phrases ci-dessous sont des créations originales inspirées des registres
     observés dans les corpus publics. Les combinaisons produisent plusieurs
     dizaines de milliers de commentaires sans recopier les propos d'internautes. */
  const RS_COMMENT_LANGUAGE = {
    fr: {
      prefixes: ['', '', '', 'Franchement ', 'En vrai ', 'Mais ', 'Ptdrrr ', 'J’avoue ', 'Nan mais ', 'Ok donc ', 'Vraiment ', 'Par contre ', 'Attendez ', 'Je pleure '],
      endings: ['', '', '', ' 😭', ' 😂', ' mdr', ' jpp', ' c’est trop', 'on veut la suite', 'je valide', 'ça régale', '❤️', 'svp', 'vraiment', '!!!', '??'],
      reply: [
        'oui c’est exactement ça', 'mais tellement', 'j’allais dire la même chose', 'je suis pas du tout d’accord par contre',
        't’as résumé toute la situation', 'ah oui j’avais pas vu ça comme ça', 'on attend l’avis de Cannelle maintenant',
        'ça se tient en vrai', 'merci enfin quelqu’un le dit', 'je pensais être la seule', 'tu m’as convaincu',
        'non là tu vas trop loin', 'le détail que personne avait remarqué', 'je reviens juste pour cette réponse'
      ],
      generic: [
        'elle me termine à chaque fois', 'cette chienne a une vie plus organisée que la mienne', 'le regard dit absolument tout',
        'j’étais pas prête pour cette publication', 'pourquoi c’est aussi drôle alors qu’elle fait rien', 'elle sait très bien ce qu’elle fait',
        'la légende est encore meilleure que la photo', 'je regarde ça depuis cinq minutes sans raison', 'c’est officiellement mon compte préféré',
        'je veux le même niveau de confiance', 'ça mérite beaucoup plus de likes', 'elle est beaucoup trop sérieuse',
        'la façon dont elle assume tout', 'personne ne peut rivaliser avec ce charisme', 'je suis venue lire les commentaires et je regrette pas',
        'pas convaincue cette fois désolée', 'ça devient n’importe quoi mais je reste abonnée', 'on en parle du timing parfait',
        'ma journée allait mal et puis j’ai vu ça', 'j’ai envoyé ça à toute ma famille'
      ],
      food: [
        'elle a entendu le paquet avant même qu’il soit ouvert', 'le regard devant la nourriture me représente tellement',
        'rendez lui sa friandise immédiatement', 'on voit qu’elle négocie pas avec la nourriture', 'deuxième portion largement méritée',
        'mon chien fait exactement la même tête dans la cuisine', 'elle compte chaque croquette j’en suis sûre',
        'la vitesse à laquelle elle va arriver si tu dis poulet', 'justice pour la friandise tombée',
        'je peux comprendre beaucoup de choses mais pas partager les nuggets'
      ],
      sleep: [
        'son emploi du temps c’est littéralement sieste sur sieste', 'elle travaille dur à ne rien faire', 'le plaid lui appartient depuis le début',
        'même endormie elle garde un œil sur tout', 'ce niveau de confort devrait être illégal', 'la petite patte sur le coussin je fonds',
        'elle a encore pris toute la place j’imagine', 'réveillez la uniquement pour manger', 'j’aimerais avoir ses horaires',
        'le canapé est clairement à son nom maintenant'
      ],
      walk: [
        'elle voulait sortir mais pas marcher nuance', 'le demi tour dès qu’il pleut je connais trop bien',
        'mon chien fait pareil après exactement douze mètres', 'la laisse est surtout décorative à ce stade',
        'elle a dit promenade pas marathon', 'ce regard quand il faut rentrer à la maison', 'portée au retour comme une reine évidemment',
        'elle court uniquement quand ça l’arrange', 'la météo a annulé la mission', '34 km h mais seulement vers la cuisine'
      ],
      shelby: [
        'Shelby va demander un droit de réponse', 'la diplomatie est encore très fragile', 'on veut la version de Shelby maintenant',
        'deux aboiements et déjà une crise internationale', 'personne ne respecte le cessez le feu ici',
        'le prochain sommet doit être filmé', 'Cannelle prépare clairement sa revanche', 'j’attends le communiqué des deux camps',
        'Shelby innocente jusqu’à preuve du contraire', 'cette rivalité dure depuis beaucoup trop longtemps'
      ],
      siren: [
        'le petit hurlement avec la sirène me termine', 'six kilos mais la voix d’un loup entier',
        'les pompiers attendaient clairement son couplet', 'mon chien fait pareil dès qu’une ambulance passe',
        'il se synchronise beaucoup trop bien', 'la chorale du quartier a trouvé son soliste'
      ],
      toys: [
        'la peluche n’avait aucune chance', 'cette prise de catch est parfaitement exécutée',
        'le jouet va demander un arrêt maladie', 'il mâche vraiment tout avec conviction',
        'on veut le ralenti du combat', 'champion poids plume encore invaincu'
      ],
      ego: [
        'son niveau de confiance est exceptionnel', 'il sait exactement qu’il est beau',
        'la modestie a quitté la conversation', 'ce regard de star est beaucoup trop travaillé',
        'il pose mieux que moi sur toutes mes photos', 'le charisme est vraiment naturel chez lui'
      ],
      fear: [
        'le repli stratégique derrière les jambes je connais', 'il a eu raison ce sac était suspect',
        'courageux mais à une distance raisonnable', 'mon chien aboie aussi puis vient se cacher',
        'la menace du vêtement au sol est réelle', 'il protège la maison depuis son endroit sécurisé'
      ],
      president: [
        'les archives présidentielles sont formelles', 'ancien président et toujours aussi diplomate',
        'je veux voir les dossiers classés sous la couette', 'la Maison Blanche n’était pas prête pour lui',
        'un mandat entièrement financé en nuggets', 'cette version de l’histoire me convient parfaitement'
      ],
      smell: [
        'il est parti beaucoup trop vite pour être innocent', 'la fenêtre ouverte juste après quel hasard',
        'mon chien fait exactement la même tête après', 'la présomption d’innocence a ses limites',
        'on demande une expertise olfactive indépendante', 'le canapé connaît déjà le coupable'
      ],
      home: [
        'la maison est clairement à son nom', 'il surveille tout sans quitter son coussin quel talent',
        'le facteur aurait dû prendre rendez vous', 'ce plaid est désormais une propriété privée',
        'la meilleure place lui revient toujours', 'gestion du territoire absolument impeccable'
      ],
      memory: [
        'il avait déjà exactement le même regard bébé', 'les petites oreilles je peux pas',
        'la célébrité était vraiment écrite', 'bébé Cannelle beaucoup trop mignon',
        'on veut encore plus de photos souvenir', 'déjà prêt à refuser les croquettes à cet âge'
      ],
      rox: [
        'petite pensée pour la Biscotte', 'j’espère vraiment que Rox va bien',
        'les histoires de famille sont parfois compliquées', 'c’est touchant qu’il pense encore à son frère',
        'on respecte le fait qu’il ne veuille pas tout raconter', 'beaucoup de douceur dans cette publication'
      ],
      birthday: [
        'le 28 août est déjà noté dans mon calendrier', 'un anniversaire entièrement en nuggets svp',
        'le programme gâteau sieste est parfait', 'joyeux anniversaire au plus rapide',
        'on veut les photos de la fête', 'il mérite au moins trois crêpes cette année'
      ],
      question: [
        'oui sans hésiter une seconde', 'non vraiment là je peux pas défendre ça', 'ça dépend est ce qu’on compte la sieste',
        'j’ai voté avant de lire les réponses et maintenant je regrette', 'question beaucoup trop compliquée pour un mardi',
        'il manque une option les deux', 'qui a choisi la troisième réponse soyez honnêtes', 'je change de camp toutes les cinq minutes',
        'on aura les résultats quand', 'le débat est plus sérieux que prévu', 'mon chien a voté à ma place',
        'je refuse de répondre sans la présence de mon avocat'
      ],
      announcement: [
        'enfin une communication claire et transparente', 'je savais qu’une annonce se préparait', 'le service communication a encore frappé',
        'tout le monde reste calme on a un communiqué', 'c’est donc officiel je note', 'la conférence de presse va être mouvementée',
        'j’attends les détails avant de me prononcer', 'annonce historique pour la communauté',
        'ça va faire parler pendant des jours', 'je suis arrivée trois minutes après et il y a déjà débat'
      ]
    },
    en: {
      prefixes: [
        ['', ''], ['Honestly, ', 'Honnêtement, '], ['Okay but ', 'D’accord mais '], ['No because ', 'Non parce que '],
        ['Not gonna lie, ', 'Je vais pas mentir, '], ['Wait, ', 'Attendez, '], ['I swear ', 'Je vous jure, '], ['Literally ', 'Littéralement, ']
      ],
      endings: [
        ['', ''], [' 😭', ' 😭'], [' 😂', ' 😂'], [' lol', ' mdr'], [' fr', ' vraiment'],
        [' I need an update', 'j’ai besoin de la suite'], [' this made my day', 'ça a refait ma journée'], [' she knows', 'elle sait très bien']
      ],
      generic: [
        ['she is funnier than most people without even trying', 'elle est plus drôle que la plupart des gens sans même essayer'],
        ['the look on her face says everything', 'son regard dit absolument tout'], ['I was not ready for this post', 'je n’étais pas prête pour cette publication'],
        ['why have I watched this five times', 'pourquoi est-ce que j’ai regardé ça cinq fois'], ['this account never misses', 'ce compte ne déçoit jamais'],
        ['she has more confidence than I ever will', 'elle a plus confiance en elle que moi dans toute ma vie'],
        ['I came for Cannelle and stayed for the comments', 'je suis venue pour Cannelle et je suis restée pour les commentaires'],
        ['someone give her an award already', 'quelqu’un peut enfin lui donner un prix'], ['this is way too relatable', 'je me reconnais beaucoup trop là-dedans'],
        ['I disagree but she looks very convincing', 'je ne suis pas d’accord mais elle a l’air très convaincante']
      ],
      food: [
        ['she heard the snack bag from another room', 'elle a entendu le paquet de friandises depuis une autre pièce'],
        ['give her the nugget right now', 'donnez-lui le nugget immédiatement'],
        ['my dog makes the exact same face in the kitchen', 'mon chien fait exactement la même tête dans la cuisine'],
        ['she definitely counted every single treat', 'elle a clairement compté chaque friandise'],
        ['that second portion is fully deserved', 'cette deuxième portion est largement méritée']
      ],
      sleep: [
        ['her entire schedule is just naps', 'tout son emploi du temps est composé de siestes'],
        ['do not wake her unless food is involved', 'ne la réveillez que si ça concerne la nourriture'],
        ['I need her work life balance', 'j’ai besoin du même équilibre de vie qu’elle'],
        ['that blanket clearly belongs to her', 'ce plaid lui appartient clairement'],
        ['she looks more comfortable than I have ever been', 'elle a l’air plus confortable que je ne l’ai jamais été']
      ],
      walk: [
        ['she agreed to go outside not to actually walk', 'elle a accepté de sortir, pas de vraiment marcher'],
        ['my dog turns around the second it starts raining too', 'mon chien fait aussi demi-tour dès qu’il commence à pleuvoir'],
        ['34 km h but only when snacks are involved', '34 km/h mais seulement quand il y a des friandises'],
        ['being carried home is part of the walk', 'être portée au retour fait partie de la promenade'],
        ['the leash is basically decorative', 'la laisse est pratiquement décorative']
      ],
      shelby: [
        ['we need Shelby’s side of the story', 'on a besoin de la version de Shelby'],
        ['the diplomacy is not looking very stable', 'la diplomatie n’a pas l’air très stable'],
        ['two barks and we already have an international incident', 'deux aboiements et on a déjà un incident international'],
        ['Shelby is innocent until proven guilty', 'Shelby est innocente jusqu’à preuve du contraire'],
        ['please film the next peace summit', 'filmez le prochain sommet pour la paix s’il vous plaît']
      ],
      siren: [
        ['six kilos with the voice of a full wolf', 'six kilos avec la voix d’un loup entier'],
        ['the siren was clearly waiting for his part', 'la sirène attendait clairement son couplet'],
        ['my dog does the exact same thing', 'mon chien fait exactement la même chose']
      ],
      toys: [
        ['that toy never stood a chance', 'ce jouet n’avait aucune chance'],
        ['the wrestling move was actually impressive', 'la prise de catch était vraiment impressionnante'],
        ['we need the slow motion replay', 'on veut le ralenti du combat']
      ],
      ego: [
        ['he absolutely knows he looks good', 'il sait parfaitement qu’il est beau'],
        ['the confidence is honestly inspiring', 'ce niveau de confiance est franchement inspirant'],
        ['humble king as always', 'roi de la modestie comme toujours']
      ],
      fear: [
        ['a strategic retreat is still strategic', 'un repli stratégique reste stratégique'],
        ['that bag looked suspicious to me too', 'ce sac me semblait suspect à moi aussi'],
        ['brave from a reasonable distance', 'courageux à une distance raisonnable']
      ],
      president: [
        ['the presidential archives are very clear', 'les archives présidentielles sont très claires'],
        ['the White House was not ready for him', 'la Maison-Blanche n’était pas prête pour lui'],
        ['a whole presidency powered by nuggets', 'toute une présidence alimentée par des nuggets']
      ],
      smell: [
        ['he left the couch way too quickly', 'il a quitté le canapé beaucoup trop vite'],
        ['opening the window right after is suspicious', 'ouvrir la fenêtre juste après est suspect'],
        ['innocent until the smell test says otherwise', 'innocent jusqu’au résultat de l’expertise olfactive']
      ],
      home: [
        ['the whole house clearly belongs to him', 'toute la maison lui appartient clairement'],
        ['protecting the house without leaving the pillow', 'il protège la maison sans quitter son coussin'],
        ['the mailman should have made an appointment', 'le facteur aurait dû prendre rendez-vous']
      ],
      memory: [
        ['he had the exact same look as a puppy', 'il avait exactement le même regard bébé'],
        ['please post more puppy pictures', 'publiez encore plus de photos de lui bébé'],
        ['the fame was inevitable from day one', 'la célébrité était inévitable dès le premier jour']
      ],
      rox: [
        ['sending love to Rox today', 'plein de soutien pour Rox aujourd’hui'],
        ['family stories can be complicated', 'les histoires de famille peuvent être compliquées'],
        ['I hope the Biscotte is doing okay', 'j’espère que la Biscotte va bien']
      ],
      birthday: [
        ['August 28 is already in my calendar', 'le 28 août est déjà dans mon calendrier'],
        ['he deserves a full nugget cake', 'il mérite un gâteau entier aux nuggets'],
        ['birthday nap first and party later', 'sieste d’anniversaire d’abord et fête ensuite']
      ],
      announcement: [
        ['I knew a major announcement was coming', 'je savais qu’une annonce importante se préparait'],
        ['finally some clear communication', 'enfin une communication claire'],
        ['I need the full press conference now', 'j’ai besoin de la conférence de presse complète maintenant'],
        ['this is going to be discussed for days', 'ça va faire parler pendant des jours']
      ],
      question: [
        ['yes and I will not be taking questions', 'oui et je ne répondrai à aucune question'], ['I voted too quickly and now I regret it', 'j’ai voté trop vite et maintenant je regrette'],
        ['there should be a both option', 'il devrait y avoir une option « les deux »'], ['this debate is getting surprisingly serious', 'ce débat devient étonnamment sérieux'],
        ['my dog made the decision for me', 'mon chien a pris la décision à ma place'], ['I need to hear Cannelle explain her reasoning', 'j’ai besoin d’entendre Cannelle expliquer son raisonnement']
      ],
      reply: [
        ['this is exactly what I was thinking', 'c’est exactement ce que je pensais'], ['you just explained the whole post', 'tu viens d’expliquer toute la publication'],
        ['I did not notice that at first', 'je n’avais pas remarqué ça au début'], ['I still disagree but fair point', 'je suis toujours pas d’accord mais c’est un bon argument'],
        ['finally someone said it', 'enfin quelqu’un l’a dit'], ['now I need Cannelle to reply', 'maintenant il faut que Cannelle réponde']
      ]
    },
    es: {
      prefixes: [['', ''], ['La verdad, ', 'Honnêtement, '], ['Pero bueno, ', 'Mais enfin, '], ['No puedo con esto, ', 'J’en peux plus, ']],
      endings: [['', ''], [' 😂', ' 😂'], [' por favor', 's’il vous plaît'], [' necesito la segunda parte', 'j’ai besoin de la deuxième partie']],
      generic: [
        ['esa cara lo dice absolutamente todo', 'cette tête dit absolument tout'], ['es demasiado graciosa sin hacer nada', 'elle est beaucoup trop drôle sans rien faire'],
        ['mi perro hace exactamente lo mismo', 'mon chien fait exactement la même chose'], ['he visto esto cinco veces', 'j’ai regardé ça cinq fois'],
        ['vengo por Cannelle y me quedo por los comentarios', 'je viens pour Cannelle et je reste pour les commentaires'],
        ['no estoy de acuerdo pero parece muy segura', 'je ne suis pas d’accord mais elle a l’air très sûre d’elle']
      ],
      food: [
        ['ha escuchado la bolsa de premios desde otra habitación', 'elle a entendu le paquet de friandises depuis une autre pièce'],
        ['mi perro pone la misma cara en la cocina', 'mon chien fait la même tête dans la cuisine'],
        ['dale el nugget ahora mismo', 'donnez-lui le nugget immédiatement']
      ],
      sleep: [
        ['toda su agenda son siestas', 'tout son emploi du temps est composé de siestes'],
        ['esa manta ya es oficialmente suya', 'ce plaid est maintenant officiellement à elle'],
        ['quiero sus horarios de sueño', 'je veux ses horaires de sommeil']
      ],
      walk: [
        ['salir no significa caminar', 'sortir ne veut pas dire marcher'],
        ['mi perro también vuelve cuando llueve', 'mon chien aussi fait demi-tour quand il pleut']
      ],
      shelby: [
        ['necesitamos la versión de Shelby', 'on a besoin de la version de Shelby'],
        ['dos ladridos y ya hay una crisis', 'deux aboiements et il y a déjà une crise']
      ],
      siren: [['seis kilos con voz de lobo', 'six kilos avec une voix de loup'], ['la sirena esperaba su canción', 'la sirène attendait sa chanson']],
      toys: [['ese juguete no tenía ninguna posibilidad', 'ce jouet n’avait aucune chance'], ['necesito la repetición de la pelea', 'j’ai besoin du ralenti du combat']],
      ego: [['él sabe perfectamente que es guapo', 'il sait parfaitement qu’il est beau'], ['esa confianza es increíble', 'cette confiance est incroyable']],
      fear: [['una retirada estratégica', 'un repli stratégique'], ['esa bolsa también me parecía sospechosa', 'ce sac me semblait suspect aussi']],
      president: [['la Casa Blanca no estaba preparada', 'la Maison-Blanche n’était pas prête'], ['presidente de los nuggets', 'président des nuggets']],
      smell: [['se fue del sofá demasiado rápido', 'il a quitté le canapé beaucoup trop vite'], ['abran la ventana por favor', 'ouvrez la fenêtre s’il vous plaît']],
      home: [['toda la casa es suya', 'toute la maison est à lui'], ['el cartero debía pedir cita', 'le facteur devait prendre rendez-vous']],
      memory: [['tenía la misma mirada de bebé', 'il avait le même regard bébé'], ['quiero más fotos de cachorro', 'je veux plus de photos de lui bébé']],
      rox: [['espero que Rox esté bien', 'j’espère que Rox va bien'], ['las historias familiares son complicadas', 'les histoires de famille sont compliquées']],
      birthday: [['el 28 de agosto ya está anotado', 'le 28 août est déjà noté'], ['merece una tarta de nuggets', 'il mérite un gâteau aux nuggets']],
      announcement: [
        ['por fin un comunicado oficial', 'enfin un communiqué officiel'],
        ['necesito todos los detalles', 'j’ai besoin de tous les détails']
      ],
      question: [
        ['voté demasiado rápido y ahora me arrepiento', 'j’ai voté trop vite et maintenant je regrette'],
        ['falta una opción para elegir las dos', 'il manque une option pour choisir les deux'],
        ['este debate es más serio de lo que pensaba', 'ce débat est plus sérieux que je ne pensais']
      ],
      reply: [
        ['eso es exactamente lo que pensaba', 'c’est exactement ce que je pensais'], ['no me había dado cuenta de eso', 'je n’avais pas remarqué ça'],
        ['no estoy de acuerdo pero entiendo tu opinión', 'je ne suis pas d’accord mais je comprends ton avis']
      ]
    }
  };

  const RS_AUTO_VARIANTS = {
    actions: [
      "inspecté la cuisine trois fois", "refusé de sortir sous la pluie", "surveillé le facteur depuis le canapé",
      "déplacé mon plaid de vingt centimètres", "négocié une deuxième friandise", "réveillé tout le monde pour un bruit imaginaire",
      "fait semblant de ne pas entendre mon prénom", "occupé la meilleure place du canapé", "couru jusqu'à la porte sans raison"
    ],
    reactions: [
      "Le bilan est très positif.", "Aucun regret à signaler.", "La direction assume cette décision.",
      "Une pause est maintenant nécessaire.", "Je publierai les conclusions après ma sieste.", "La situation reste sous contrôle.",
      "Shelby a demandé des explications.", "Le service communication valide.", "C'était épuisant, merci de respecter mon repos."
    ],
    observations: [
      "le plaid est encore fortement recommandé", "la cuisine demeure une zone stratégique", "le couloir connaît une activité inhabituelle",
      "le canapé est occupé jusqu'à nouvel ordre", "les friandises arrivent beaucoup trop lentement", "la météo ne justifie aucun déplacement",
      "Shelby évite toujours les négociations", "le facteur persiste à venir sans rendez-vous", "la sieste de l'après-midi est avancée"
    ],
    questions: [
      "Vous aussi, vous vérifiez la cuisine même quand vous savez qu'elle est vide",
      "Combien de siestes peut-on raisonnablement faire dans une journée",
      "Est-ce qu'une promenade compte encore si on refuse d'avancer",
      "Qui pense que le canapé devrait officiellement porter mon nom",
      "Faut-il vraiment obéir quand on prononce votre prénom depuis une autre pièce",
      "Vous choisissez quoi : une longue promenade ou deux friandises",
      "Est-ce que regarder fixement un humain est une demande suffisamment claire",
      "Qui d'autre entend le paquet de friandises à travers trois murs"
    ],
    announcements: [
      "la réunion avec mon coussin est avancée", "une enquête est ouverte sur la disparition d'une croquette",
      "le canapé passe sous administration directe", "les promenades sous la pluie sont suspendues",
      "une conférence de presse aura lieu après la sieste", "le prochain aboiement fera l'objet d'un communiqué",
      "les horaires de friandises vont être renégociés", "Shelby est convoquée pour une discussion diplomatique"
    ]
  };

  function rsAutomaticText(index, publishAt) {
    const seed = 'automatic-' + index + '-' + Math.round(publishAt / 3600000);
    const pick = (items, salt) => items[Math.floor(rsSeededUnit(seed, salt) * items.length) % items.length];
    const mode = Math.floor(rsSeededUnit(seed, 'mode') * 10);
    if (mode < 2) return pick(RS_AUTO_VARIANTS.questions, 'question') + ' ?';
    if (mode === 2) return 'Communiqué officiel : ' + pick(RS_AUTO_VARIANTS.announcements, 'announcement') + '.';
    if (mode < 6) return "Aujourd'hui, j'ai " + pick(RS_AUTO_VARIANTS.actions, 'action') + '. ' + pick(RS_AUTO_VARIANTS.reactions, 'reaction');
    return 'Point de situation : ' + pick(RS_AUTO_VARIANTS.observations, 'observation') + '. ' + pick(RS_AUTO_VARIANTS.reactions, 'reaction-2');
  }

  function rsPickCommunityMember() {
    const roll = Math.random();
    // Comme sur un vrai compte : un petit noyau revient souvent, puis une couronne
    // d'habitués et enfin une longue traîne de personnes plus occasionnelles.
    if (roll < 0.64) return Math.floor(Math.random() * 40);
    if (roll < 0.90) return 40 + Math.floor(Math.random() * 110);
    return 150 + Math.floor(Math.random() * (RS_COMMENTERS.length - 150));
  }

  /* ============================================================
     3. PUBLICATIONS RÉACTIVES (déclenchées par un événement du
     site). D'autres fichiers appellent window.cannelleQueueSocialPost
     avec un texte tout prêt ; ce post apparaît alors dans le fil
     le lendemain (jamais le jour même, pour laisser le temps que
     "la nouvelle circule").
     ============================================================ */

  const RS_REACTIVE_QUEUE_KEY = 'cannelleSocialReactiveQueue';

  window.cannelleQueueSocialPost = function (text, opts) {
    if (!text) return;
    let queue = [];
    try { queue = JSON.parse(localStorage.getItem(RS_REACTIVE_QUEUE_KEY) || '[]'); } catch (e) { /* ignoré */ }
    const publishDate = new Date(rsNow());
    publishDate.setDate(publishDate.getDate() + 1);
    const reactivePost = {
      key: 'reactive-' + Math.round(rsNow()) + '-' + Math.round(Math.random() * 9999),
      type: (opts && opts.type) || 'texte',
      date: publishDate.toISOString(),
      text: text,
      img: opts && opts.img,
      baseLikes: (opts && opts.baseLikes) || 300,
      growthPerHour: (opts && opts.growthPerHour) || 0.8,
      comments: []
    };
    reactivePost.engagementType = (opts && opts.engagementType) || rsInferArchetype(reactivePost);
    reactivePost.topic = rsCommentTopic(reactivePost);
    reactivePost.plannedComments = rsBuildPostCommentPlan(reactivePost, rsHashInt(reactivePost.key) % 1000);
    reactivePost.commentPlanVersion = 18;
    queue.push(reactivePost);
    try { localStorage.setItem(RS_REACTIVE_QUEUE_KEY, JSON.stringify(queue)); } catch (e) { /* silencieux */ }
  };

  function rsLoadReactivePosts() {
    try {
      return JSON.parse(localStorage.getItem(RS_REACTIVE_QUEUE_KEY) || '[]').map(post => {
        if (!post.topic) post.topic = rsCommentTopic(post);
        if (!Array.isArray(post.plannedComments) || post.commentPlanVersion !== 18) {
          post.plannedComments = rsBuildPostCommentPlan(post, rsHashInt(post.key) % 1000);
          post.commentPlanVersion = 18;
        }
        return post;
      });
    } catch (e) { return []; }
  }

  /* ============================================================
     4. ÉTAT LOCAL (likes donnés, commentaires postés, abonnement,
     notifications) — tout est mémorisé pour survivre à un
     rechargement de page.
     ============================================================ */

  const RS_STATE_KEY = 'cannelleSocialState';

  function rsLoadState() {
    try {
      const raw = localStorage.getItem(RS_STATE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* stockage indisponible */ }
    return {
      following: false, notifications: false, messageSent: false,
      sentMessageText: '', messageSentAt: null, messageReplyAt: null, messageReplyText: '', messageReplyNotified: false,
      likedPosts: {}, likedComments: {}, reportedComments: {}, myComments: {}, startTimes: {},
      activityNotifications: [], expandedComments: {}, expandedReplies: {}, notificationsSeeded: false,
      firstVisitAt: Date.now(), autoPosts: [], autoSchedule: null,
      liveEngagement: {}, nextCommentAt: {}, autoTemplateIndex: 0,
      simulationVersion: RS_SIMULATION.version, visiblePostLimit: RS_SIMULATION.feedPageSize,
      translationOriginals: {}, commentTranslations: {}, customPosts: [], editorialOverrides: {}, pinnedComments: {}, notifiedPosts: {},
      simulatorSettings: {
        autoEnabled: false, cadence: 'natural', timeScale: 1,
        clockRealAt: Date.now(), clockSimulatedAt: Date.now()
      }
    };
  }
  let rsState = rsLoadState();
  if (!rsState.likedPosts) rsState.likedPosts = {};
  if (!rsState.likedComments) rsState.likedComments = {};
  if (!rsState.reportedComments) rsState.reportedComments = {};
  if (!rsState.myComments) rsState.myComments = {};
  Object.keys(rsState.myComments).forEach(postKey => {
    rsState.myComments[postKey] = (rsState.myComments[postKey] || []).map((comment, index) =>
      typeof comment === 'string'
        ? { id: 'legacy-' + index, parentId: null, text: comment, createdAt: new Date().toISOString() }
        : comment
    );
  });
  if (!rsState.startTimes) rsState.startTimes = {};
  if (!Array.isArray(rsState.activityNotifications)) rsState.activityNotifications = [];
  if (!rsState.expandedComments) rsState.expandedComments = {};
  if (!rsState.expandedReplies) rsState.expandedReplies = {};
  if (!rsState.firstVisitAt) rsState.firstVisitAt = Date.now();
  if (!Array.isArray(rsState.autoPosts)) rsState.autoPosts = [];
  if (!rsState.liveEngagement) rsState.liveEngagement = {};
  if (!rsState.nextCommentAt) rsState.nextCommentAt = {};
  if (typeof rsState.autoTemplateIndex !== 'number') rsState.autoTemplateIndex = 0;
  if (!rsState.visiblePostLimit) rsState.visiblePostLimit = RS_SIMULATION.feedPageSize;
  if (!rsState.translationOriginals) rsState.translationOriginals = {};
  if (!rsState.commentTranslations) rsState.commentTranslations = {};
  if (!Array.isArray(rsState.customPosts)) rsState.customPosts = [];
  if (!rsState.editorialOverrides || Array.isArray(rsState.editorialOverrides)) rsState.editorialOverrides = {};
  if (!rsState.pinnedComments || Array.isArray(rsState.pinnedComments)) rsState.pinnedComments = {};
  if (!rsState.notifiedPosts || Array.isArray(rsState.notifiedPosts)) rsState.notifiedPosts = {};
  if (!rsState.simulatorSettings) rsState.simulatorSettings = { autoEnabled: false, cadence: 'natural' };
  if (typeof rsState.simulatorSettings.autoEnabled !== 'boolean') rsState.simulatorSettings.autoEnabled = false;
  if (!['calm', 'natural', 'active'].includes(rsState.simulatorSettings.cadence)) rsState.simulatorSettings.cadence = 'natural';
  if (![1, 2, 3, 4].includes(Number(rsState.simulatorSettings.timeScale))) rsState.simulatorSettings.timeScale = 1;
  if (!Number.isFinite(Number(rsState.simulatorSettings.clockRealAt))) rsState.simulatorSettings.clockRealAt = Date.now();
  if (!Number.isFinite(Number(rsState.simulatorSettings.clockSimulatedAt))) rsState.simulatorSettings.clockSimulatedAt = Date.now();
  if (typeof rsState.messageSent !== 'boolean') rsState.messageSent = false;
  if (typeof rsState.sentMessageText !== 'string') rsState.sentMessageText = '';
  if (typeof rsState.messageReplyText !== 'string') rsState.messageReplyText = '';
  if (typeof rsState.messageReplyNotified !== 'boolean') rsState.messageReplyNotified = false;

  function rsNow() {
    const clock = rsState.simulatorSettings;
    return Number(clock.clockSimulatedAt) + (Date.now() - Number(clock.clockRealAt)) * Number(clock.timeScale || 1);
  }

  // Programmation depuis le mode créateur (onglet Réseau) : une liste de
  // changements "dans X jours à partir d'aujourd'hui", enregistrée en dates
  // absolues au moment où chaque changement est ajouté. Tant que rien n'a
  // été programmé depuis le créateur, l'ancien calendrier par défaut
  // (avatarSchedule ci-dessus, basé sur les jours depuis la 1ère visite)
  // continue de s'appliquer.
  function rsAvatarScheduleOverride() {
    try {
      const saved = JSON.parse(localStorage.getItem('cannelleAvatarSchedule') || 'null');
      if (Array.isArray(saved)) return saved;
    } catch (e) { /* silencieux */ }
    return null;
  }

  function rsProfileAvatarFile(targetTime) {
    const now = Number(targetTime == null ? rsNow() : targetTime);
    const override = rsAvatarScheduleOverride();
    if (override && override.length) {
      let activeFile = RS_PROFILE.avatarSchedule[0].file;
      override.slice().sort((a, b) => a.atTimestamp - b.atTimestamp).forEach(item => {
        if (now >= item.atTimestamp) activeFile = item.file;
      });
      return activeFile;
    }
    const elapsedDays = Math.max(0, (now - Number(rsState.firstVisitAt)) / 86400000);
    let activeAvatar = RS_PROFILE.avatarSchedule[0];
    RS_PROFILE.avatarSchedule.forEach(item => {
      if (elapsedDays >= item.day) activeAvatar = item;
    });
    return activeAvatar.file;
  }

  window.cannelleGetAvatarSchedule = function () {
    return (rsAvatarScheduleOverride() || []).slice().sort((a, b) => a.atTimestamp - b.atTimestamp);
  };
  window.cannelleAddAvatarChange = function (daysFromNow, file) {
    if (!file) return false;
    const schedule = rsAvatarScheduleOverride() || [];
    schedule.push({ atTimestamp: Date.now() + Math.max(0, daysFromNow) * 86400000, file });
    try { localStorage.setItem('cannelleAvatarSchedule', JSON.stringify(schedule)); return true; } catch (e) { return false; }
  };
  window.cannelleRemoveAvatarChange = function (index) {
    const schedule = rsAvatarScheduleOverride() || [];
    schedule.splice(index, 1);
    try { localStorage.setItem('cannelleAvatarSchedule', JSON.stringify(schedule)); return true; } catch (e) { return false; }
  };

  function rsProfileAvatarSrc(targetTime) {
    return RS_IMG_DIR + rsProfileAvatarFile(targetTime);
  }

  function rsCreatorCommentAvatarHtml() {
    return `<div class="rs-comment-avatar" style="background:#E8D6B8"><img src="${rsEscape(rsProfileAvatarSrc())}" data-rs-profile-avatar alt="Cannelle"></div>`;
  }

  function rsRenderProfileAvatar() {
    const currentSource = rsProfileAvatarSrc();
    document.querySelectorAll('[data-rs-profile-avatar]').forEach(image => {
      if (image.getAttribute('src') !== currentSource) image.setAttribute('src', currentSource);
    });
  }

  function rsSetTimeScale(scale) {
    const simulatedNow = rsNow();
    rsState.simulatorSettings.clockSimulatedAt = simulatedNow;
    rsState.simulatorSettings.clockRealAt = Date.now();
    rsState.simulatorSettings.timeScale = [1, 2, 3, 4].includes(Number(scale)) ? Number(scale) : 1;
    rsSaveState();
  }

  function rsAdvanceTestTime(milliseconds) {
    rsState.simulatorSettings.clockSimulatedAt = rsNow() + Math.max(0, milliseconds);
    rsState.simulatorSettings.clockRealAt = Date.now();
    rsSaveState();
  }
  // Migration depuis l'ancien moteur : conserve tous les commentaires de la personne,
  // mais retire le remplissage automatique trop dense afin de repartir sur les bons ratios.
  if (rsState.simulationVersion !== RS_SIMULATION.version) {
    Object.keys(rsState.myComments).forEach(postKey => {
      rsState.myComments[postKey] = (rsState.myComments[postKey] || [])
        .filter(comment => comment.mine !== false)
        .map(comment => {
          // Recalcule les objectifs des commentaires du visiteur avec les
          // nouvelles règles : une réponse personnelle ne devient jamais virale.
          delete comment.engagement;
          delete comment.receivedLikeCount;
          return comment;
        });
    });
    rsState.liveEngagement = {};
    rsState.nextCommentAt = {};
    rsState.autoPosts = [];
    rsState.autoSchedule = null;
    rsState.simulatorSettings.autoEnabled = false;
    rsState.editorialOverrides = {};
    rsState.pinnedComments = {};
    rsState.notifiedPosts = {};
    rsState.simulatorSettings.timeScale = 1;
    rsState.simulatorSettings.clockRealAt = Date.now();
    rsState.simulatorSettings.clockSimulatedAt = rsState.simulatorSettings.clockRealAt;
    // Cette version recommence proprement le scénario : aucun ancien post ni
    // ancien échange généré ne doit être visible avant la nouvelle première arrivée.
    rsState.firstVisitAt = rsState.simulatorSettings.clockSimulatedAt;
    rsState.activityNotifications = [];
    rsState.notificationsSeeded = false;
    rsState.sentMessageText = '';
    rsState.messageSentAt = null;
    rsState.messageReplyAt = null;
    rsState.messageReplyText = '';
    rsState.messageReplyNotified = false;
    rsState.customPosts = rsState.customPosts.map(post => {
      const prepared = Object.assign({}, post);
      prepared.topic = rsCommentTopic(prepared);
      prepared.plannedComments = rsBuildPostCommentPlan(prepared, rsHashInt(prepared.key) % 1000);
      prepared.commentPlanVersion = 18;
      return prepared;
    });
    rsState.simulationVersion = RS_SIMULATION.version;
  }
  if (!rsState.notificationsSeeded) {
    rsState.notificationsSeeded = true;
  }
  rsSaveState();
  function rsSaveState() {
    try { localStorage.setItem(RS_STATE_KEY, JSON.stringify(rsState)); } catch (e) { /* silencieux */ }
  }

  function rsElapsedHours(id) {
    if (!rsState.startTimes[id]) {
      rsState.startTimes[id] = rsNow();
      rsSaveState();
    }
    return (rsNow() - rsState.startTimes[id]) / 3600000;
  }

  function rsCurrentCount(id, base, growthPerHour) {
    return Math.round(base + growthPerHour * rsElapsedHours(id));
  }

  function rsRandomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function rsHashInt(value) {
    let hash = 2166136261;
    const text = String(value);
    for (let index = 0; index < text.length; index++) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function rsSeededUnit(value, salt) {
    let number = rsHashInt(String(value) + ':' + String(salt || ''));
    number ^= number << 13; number ^= number >>> 17; number ^= number << 5;
    return (number >>> 0) / 4294967295;
  }

  function rsBetweenForKey(key, salt, range) {
    return range[0] + rsSeededUnit(key, salt) * (range[1] - range[0]);
  }

  function rsPickForSeed(items, seed, salt) {
    return items[Math.floor(rsSeededUnit(seed, salt) * items.length) % items.length];
  }

  function rsCommenterLanguage(commenterSeed) {
    return rsCommenter(commenterSeed).language || 'fr';
  }

  function rsCommentTopic(post) {
    if (post.topic && RS_COMMENT_LANGUAGE.fr[post.topic]) return post.topic;
    const text = String(post.text || '').toLowerCase();
    if (/shelby|diplom|aboi|cessez/.test(text)) return 'shelby';
    if (/friandise|croquette|nugget|cuisine|manger|alimentation|poulet/.test(text)) return 'food';
    if (/sieste|dorm|réveil|coussin|canapé|plaid/.test(text)) return 'sleep';
    if (/promenade|march|cour|pluie|météo|laisse|km\/h/.test(text)) return 'walk';
    const archetype = rsInferArchetype(post);
    if (archetype === 'question') return 'question';
    if (archetype === 'announcement') return 'announcement';
    return 'generic';
  }

  function rsApplyFrenchInternetStyle(text, seed) {
    let result = text.trim().replace(/\s+/g, ' ');
    const style = rsSeededUnit(seed, 'writing-style');
    const replacements = [
      [/c’est/g, 'cest'], [/j’ai/g, 'jai'], [/je suis/g, 'jsuis'], [/je ne/g, 'j’'],
      [/vraiment/g, 'vrmt'], [/parce que/g, 'pcq'], [/avec/g, 'avc'], [/beaucoup/g, 'bcp'],
      [/quelqu’un/g, 'qqun'], [/tout le monde/g, 'tlm'], [/s’il vous plaît/g, 'svp'], [/trop/g, 'tro']
    ];
    if (style < 0.27) {
      const first = Math.floor(rsSeededUnit(seed, 'mistake-1') * replacements.length);
      result = result.replace(replacements[first][0], replacements[first][1]);
    }
    if (style < 0.09) {
      const second = Math.floor(rsSeededUnit(seed, 'mistake-2') * replacements.length);
      result = result.replace(replacements[second][0], replacements[second][1]);
    }
    const stretch = rsSeededUnit(seed, 'stretch');
    if (stretch < 0.055) result = result.replace(/trop|tro\b/i, match => match + 'oo');
    else if (stretch < 0.09) result = result.replace(/oui\b/i, 'ouiiii');
    if (rsSeededUnit(seed, 'case') < 0.34) result = result.charAt(0).toLowerCase() + result.slice(1);
    if (rsSeededUnit(seed, 'punctuation') < 0.72) result = result.replace(/[.!?]+$/, '');
    return result;
  }

  function rsUseCannelleMasculine(text, language) {
    let result = String(text || '');
    if (language === 'en') {
      result = result
        .replace(/\bshe is\b/gi, 'he is').replace(/\bshe has\b/gi, 'he has')
        .replace(/\bshe looks\b/gi, 'he looks').replace(/\bshe heard\b/gi, 'he heard')
        .replace(/\bshe agreed\b/gi, 'he agreed').replace(/\bshe definitely\b/gi, 'he definitely')
        .replace(/\bshe knows\b/gi, 'he knows').replace(/\bher entire\b/gi, 'his entire')
        .replace(/\bher face\b/gi, 'his face').replace(/\bher work\b/gi, 'his work')
        .replace(/\bgive her\b/gi, 'give him').replace(/\bwake her\b/gi, 'wake him')
        .replace(/\bbelongs to her\b/gi, 'belongs to him').replace(/\bshe\b/gi, 'he');
    } else if (language === 'es') {
      result = result.replace(/graciosa/gi, 'gracioso').replace(/segura/gi, 'seguro').replace(/suya/gi, 'suyo');
    } else {
      result = result.replace(/cette chienne/gi, 'ce chien').replace(/\bréveillez la\b/gi, 'réveillez-le')
        .replace(/portée au retour comme une reine/gi, 'porté au retour comme un roi')
        .replace(/qu[’']elle\b/gi, 'que lui').replace(/d[’']elle\b/gi, 'de lui')
        .replace(/avec elle\b/gi, 'avec lui').replace(/à elle\b/gi, 'à lui').replace(/en elle\b/gi, 'en lui')
        .replace(/\belle\b/gi, match => match.charAt(0) === 'E' ? 'Il' : 'il');
    }
    return result;
  }

  const RS_REPLY_TOPIC_LABELS = {
    generic: ['ce que fait Cannelle', 'what Cannelle is doing', 'lo que hace Cannelle'],
    food: ['les nuggets et son regard', 'the nuggets and that look', 'los nuggets y esa mirada'],
    sleep: ['la sieste et toute la place prise', 'the nap and all the space he took', 'la siesta y todo el espacio que ocupa'],
    walk: ['tout le temps passé à renifler', 'all the time spent sniffing', 'todo el tiempo que pasa olfateando'],
    shelby: ['sa rivalité avec Shelby', 'his rivalry with Shelby', 'su rivalidad con Shelby'],
    siren: ['sa réponse à la sirène', 'his answer to the siren', 'su respuesta a la sirena'],
    toys: ['son combat contre le jouet', 'his fight with the toy', 'su pelea con el juguete'],
    ego: ['son niveau de confiance', 'his level of confidence', 'su nivel de confianza'],
    fear: ['son repli stratégique', 'his strategic retreat', 'su retirada estratégica'],
    president: ['son ancienne présidence', 'his former presidency', 'su antigua presidencia'],
    smell: ["l'incident sur le canapé", 'the incident on the couch', 'el incidente en el sofá'],
    home: ['la place qu’il s’est réservée', 'the spot he claimed', 'el sitio que se ha reservado'],
    memory: ['la photo de lui bébé', 'his puppy picture', 'su foto de cachorro'],
    rox: ['ce qu’il dit de Rox', 'what he said about Rox', 'lo que dice de Rox'],
    birthday: ['son programme d’anniversaire', 'his birthday plan', 'su plan de cumpleaños'],
    question: ['le choix proposé', 'the choice in the post', 'la elección de la publicación'],
    announcement: ['le point précis de son annonce', 'the specific point in his announcement', 'el punto exacto de su anuncio']
  };

  function rsGenerateContextualReply(post, parent, commenterSeed, createdAt) {
    const language = rsCommenterLanguage(commenterSeed);
    const seed = post.key + ':reply:' + commenterSeed + ':' + Math.round(createdAt / 1000) + ':' + parent.id;
    const labels = RS_REPLY_TOPIC_LABELS[rsCommentTopic(post)] || RS_REPLY_TOPIC_LABELS.generic;
    if (language === 'en') {
      const pairs = [
        [`yes, especially ${labels[1]}, that’s exactly what I thought`, `oui, surtout ${labels[0]}, c’est exactement ce que je me suis dit`],
        [`I was about to say the same thing about ${labels[1]}`, `j’allais dire la même chose à propos de ${labels[0]}`],
        [`you noticed the most important part: ${labels[1]}`, `tu as remarqué le plus important : ${labels[0]}`],
        [`your comment makes sense, especially with ${labels[1]}`, `ton commentaire se tient, surtout avec ${labels[0]}`]
      ];
      const pair = rsPickForSeed(pairs, seed, 'context-reply');
      return { language: 'en', text: pair[1], originalText: pair[0], translationText: pair[1] };
    }
    if (language === 'es') {
      const pairs = [
        [`sí, sobre todo ${labels[2]}, pensé exactamente lo mismo`, `oui, surtout ${labels[0]}, j’ai pensé exactement la même chose`],
        [`iba a decir lo mismo sobre ${labels[2]}`, `j’allais dire la même chose à propos de ${labels[0]}`],
        [`has visto lo más importante: ${labels[2]}`, `tu as remarqué le plus important : ${labels[0]}`]
      ];
      const pair = rsPickForSeed(pairs, seed, 'context-reply');
      return { language: 'es', text: pair[1], originalText: pair[0], translationText: pair[1] };
    }
    const replies = [
      `oui, surtout ${labels[0]}, c’est exactement ce que je me suis dit`,
      `j’allais dire la même chose à propos de ${labels[0]}`,
      `tu as remarqué le plus important : ${labels[0]}`,
      `ton commentaire se tient, surtout avec ${labels[0]}`,
      `c’est clairement ${labels[0]} qui explique la situation`
    ];
    return { language: language, text: rsApplyFrenchInternetStyle(rsPickForSeed(replies, seed, 'context-reply'), seed) };
  }

  function rsGenerateCommunityText(post, parent, commenterSeed, createdAt) {
    const language = rsCommenterLanguage(commenterSeed);
    const seed = post.key + ':' + commenterSeed + ':' + Math.round(createdAt / 1000) + ':' + (parent ? parent.id : 'root');
    const topic = rsCommentTopic(post);
    if (parent) return rsGenerateContextualReply(post, parent, commenterSeed, createdAt);
    if (language === 'mix') {
      const dictionary = RS_COMMENT_LANGUAGE.fr;
      const available = dictionary[topic] || dictionary.generic;
      const englishTouches = [' honestly', ' not gonna lie', ' I can’t 😭', ' this is too much', ' literally', ' so true', ' I need the update', ' fr'];
      const body = rsPickForSeed(available, seed, 'mixed-body');
      const ending = rsPickForSeed(englishTouches, seed, 'mixed-ending');
      return { language: 'mix', text: rsUseCannelleMasculine(rsApplyFrenchInternetStyle([body, ending].map(part => part.trim()).filter(Boolean).join(' '), seed), 'fr') };
    }
    if (language === 'fr') {
      const dictionary = RS_COMMENT_LANGUAGE.fr;
      const available = dictionary[topic] || dictionary.generic;
      const bodyPool = available;
      const prefix = rsPickForSeed(dictionary.prefixes, seed, 'prefix');
      const body = rsPickForSeed(bodyPool, seed, 'body');
      const ending = rsPickForSeed(dictionary.endings, seed, 'ending');
      return { language: 'fr', text: rsUseCannelleMasculine(rsApplyFrenchInternetStyle([prefix, body, ending].map(part => part.trim()).filter(Boolean).join(' '), seed), 'fr') };
    }
    const dictionary = RS_COMMENT_LANGUAGE[language];
    const category = dictionary[topic] ? topic : 'generic';
    const prefix = rsPickForSeed(dictionary.prefixes, seed, 'prefix');
    const body = rsPickForSeed(dictionary[category], seed, 'body');
    const ending = rsPickForSeed(dictionary.endings, seed, 'ending');
    let original = [prefix[0], body[0], ending[0]].map(part => String(part || '').trim()).filter(Boolean).join(' ');
    let translation = [prefix[1], body[1], ending[1]].map(part => String(part || '').trim()).filter(Boolean).join(' ');
    if (rsSeededUnit(seed, 'foreign-case') < 0.36) original = original.charAt(0).toLowerCase() + original.slice(1);
    if (rsSeededUnit(seed, 'foreign-punct') < 0.7) original = original.replace(/[.!?]+$/, '');
    original = rsUseCannelleMasculine(original, language);
    translation = rsUseCannelleMasculine(translation, 'fr');
    return { language: language, text: original, originalText: original, translationText: translation };
  }

  function rsMoveOutOfQuietHours(timestamp, seed, earliestHour) {
    const date = new Date(timestamp);
    const hour = date.getHours();
    const startHour = earliestHour || 7;
    if (hour >= 1 && hour < startHour) {
      date.setHours(startHour, Math.round(rsSeededUnit(seed, 'morning-minute') * 54), 0, 0);
    }
    return date.getTime();
  }

  function rsResolvePostDate(post) {
    if (!post.schedule) return new Date(post.date);
    if (post.schedule.mode === 'absolute') return new Date(post.schedule.at);
    if (post.schedule.mode === 'annual_cycle') {
      const firstVisit = new Date(rsState.firstVisitAt);
      let celebration = new Date(
        firstVisit.getFullYear(), post.schedule.month, post.schedule.day,
        post.schedule.hour || 12, 0, 0, 0
      );
      const earliest = new Date(celebration.getTime() + (post.schedule.cycleStartOffsetDays || 0) * 86400000);
      if (earliest.getTime() <= rsState.firstVisitAt) celebration.setFullYear(celebration.getFullYear() + 1);
      return new Date(celebration.getTime() + (post.schedule.offsetDays || 0) * 86400000);
    }
    const delayMs = ((post.schedule.delayMinutes || 0) * 60000) +
      ((post.schedule.delayHours || 0) * 3600000) +
      ((post.schedule.delayDays || 0) * 86400000);
    // Programme resserré sur un mois et demi (24 nov.) : après le 4e jour, les écarts sont réduits d'un quart.
    const QUATRE = 4 * 86400000, serre = delayMs <= QUATRE ? delayMs : QUATRE + (delayMs - QUATRE) * 0.78;
    const rawTime = rsState.firstVisitAt + serre;
    if (delayMs <= 0) return new Date(rawTime);
    const sortie = new Date(rsMoveOutOfQuietHours(rawTime, post.key, 8));
    // Jamais pile à l'heure ronde : quelques minutes de décalage, propres à chaque publication.
    if (sortie.getMinutes() === 0 && sortie.getHours() < 22) sortie.setMinutes(3 + rsHashInt(String(post.key)) % 49);
    return sortie;
  }

  function rsChooseAutoPhase() {
    const roll = Math.random();
    let cursor = 0;
    const names = Object.keys(RS_AUTO_POSTING.phases);
    for (let index = 0; index < names.length; index++) {
      cursor += RS_AUTO_POSTING.phases[names[index]].weight;
      if (roll <= cursor) return names[index];
    }
    return 'normal';
  }

  function rsPlanNextAutoPost(anchorAt) {
    if (!rsState.autoSchedule || rsState.autoSchedule.remaining <= 0) {
      const phase = rsChooseAutoPhase();
      const sequence = RS_AUTO_POSTING.phases[phase].sequenceLength;
      rsState.autoSchedule = {
        phase: phase,
        remaining: Math.round(rsRandomBetween(sequence[0], sequence[1]))
      };
    }
    let settings = RS_AUTO_POSTING.phases[rsState.autoSchedule.phase];
    if (rsState.simulatorSettings.cadence === 'calm') settings = { intervalsHours: [36, 96] };
    if (rsState.simulatorSettings.cadence === 'active') settings = { intervalsHours: [5, 18] };
    const intervalHours = rsRandomBetween(settings.intervalsHours[0], settings.intervalsHours[1]);
    rsState.autoSchedule.nextAt = anchorAt + intervalHours * 3600000;
  }

  function rsCreateAutomaticPost(publishAt) {
    const templateIndex = rsState.autoTemplateIndex % RS_AUTO_POSTING.texts.length;
    rsState.autoTemplateIndex++;
    const post = {
      key: 'auto-' + Math.round(publishAt) + '-' + templateIndex,
      type: 'texte',
      date: new Date(publishAt).toISOString(),
      text: rsAutomaticText(rsState.autoTemplateIndex - 1, publishAt),
      baseLikes: 0,
      comments: []
    };
    post.engagementType = rsInferArchetype(post);
    post.performance = rsPerformanceForPost(post);
    post.topic = rsCommentTopic(post);
    post.plannedComments = rsBuildPostCommentPlan(post, rsHashInt(post.key) % 1000);
    post.commentPlanVersion = 18;
    return post;
  }

  function rsProcessAutomaticPosts() {
    if (!RS_AUTO_POSTING.enabled || !rsState.simulatorSettings.autoEnabled) return false;
    if (!rsState.autoSchedule || !rsState.autoSchedule.nextAt) {
      rsPlanNextAutoPost(rsNow());
      rsSaveState();
      return false;
    }
    let changed = false;
    let safety = 0;
    while (rsNow() >= rsState.autoSchedule.nextAt && safety < RS_AUTO_POSTING.maxStoredPosts) {
      const publishAt = rsState.autoSchedule.nextAt;
      rsState.autoPosts.push(rsCreateAutomaticPost(publishAt));
      if (rsState.autoPosts.length > RS_AUTO_POSTING.maxStoredPosts) {
        const removed = rsState.autoPosts.splice(0, rsState.autoPosts.length - RS_AUTO_POSTING.maxStoredPosts);
        removed.forEach(post => {
          delete rsState.myComments[post.key];
          delete rsState.nextCommentAt[post.key];
          Object.keys(rsState.liveEngagement).forEach(id => {
            if (id.indexOf(post.key) !== -1) delete rsState.liveEngagement[id];
          });
        });
      }
      rsState.autoSchedule.remaining--;
      rsPlanNextAutoPost(publishAt);
      changed = true;
      safety++;
    }
    if (changed) rsSaveState();
    return changed;
  }

  function rsStableMultiplier(id) {
    let hash = 0;
    for (let index = 0; index < id.length; index++) hash = ((hash * 33) + id.charCodeAt(index)) | 0;
    return 0.86 + (Math.abs(hash) % 29) / 100;
  }

  function rsInferArchetype(post) {
    if (post.engagementType && RS_SIMULATION.archetypes[post.engagementType]) return post.engagementType;
    const text = String(post.text || '').toLowerCase();
    if (text.indexOf('?') !== -1 || /question|vous en pensez|qui d'autre|vote/.test(text)) return 'question';
    if (/bienvenue|annonce|communiqué|mise au point|officiel|record|preuve vidéo/.test(text)) return 'announcement';
    const roll = rsSeededUnit(post.key, 'archetype');
    if (roll < 0.07) return 'viral';
    if (roll < 0.24) return 'quiet';
    return 'standard';
  }

  function rsFollowerBoostForPost(post) {
    if (post.performance && post.performance.followerBoost != null) {
      return Number(post.performance.followerBoost);
    }
    const archetype = rsInferArchetype(post);
    const gain = Math.round(rsBetweenForKey(post.key, 'follower-boost', RS_SIMULATION.archetypes[archetype].followerBoost));
    const lossChance = archetype === 'quiet' ? 0.16 : archetype === 'standard' ? 0.065 : archetype === 'question' ? 0.025 : 0;
    if (rsSeededUnit(post.key, 'follower-loss') < lossChance) {
      return -Math.max(1, Math.round(gain * (0.22 + rsSeededUnit(post.key, 'follower-loss-size') * 0.34)));
    }
    return gain;
  }

  // Les abonnements suivent globalement la même poussée que les likes : une grande
  // part arrive dans les premières heures, puis le mouvement ralentit sur plusieurs jours.
  function rsFollowerEngagementCurve(ageHours, archetype) {
    const age = Math.max(0, ageHours);
    let weights = [0.30, 0.45, 0.20, 0.05];
    let taus = [0.65, 12, 72, 520];
    if (archetype === 'viral') {
      weights = [0.36, 0.39, 0.19, 0.06];
      taus = [0.42, 9, 84, 650];
    } else if (archetype === 'announcement') {
      weights = [0.32, 0.43, 0.19, 0.06];
      taus = [0.55, 11, 78, 600];
    }
    return weights.reduce((sum, weight, index) => sum + weight * (1 - Math.exp(-age / taus[index])), 0);
  }

  function rsAudienceAt(moment) {
    const targetTime = new Date(moment).getTime();
    const elapsedMonths = Math.max(0, (targetTime - rsState.firstVisitAt) / (30.4375 * 86400000));
    let count = RS_PROFILE.baseFollowers * Math.pow(1 + RS_PROFILE.followersGrowthPerMonth, elapsedMonths);
    rsAllPosts().forEach(post => {
      const publishedAt = new Date(post.date).getTime();
      if (publishedAt >= targetTime) return;
      const archetype = rsInferArchetype(post);
      const ageHours = Math.max(0, (targetTime - publishedAt) / 3600000);
      count += rsFollowerBoostForPost(post) * rsFollowerEngagementCurve(ageHours, archetype);
    });
    return Math.round(count);
  }

  function rsPerformanceForPost(post) {
    if (post.performance && post.performance.finalLikes != null) return post.performance;
    const archetype = rsInferArchetype(post);
    const settings = RS_SIMULATION.archetypes[archetype];
    const audience = rsAudienceAt(post.date);
    const likeRate = rsBetweenForKey(post.key, 'like-rate', settings.likeRate);
    const finalLikes = Math.max(12, Math.round(audience * likeRate));
    const commentRatio = rsBetweenForKey(post.key, 'comment-ratio', settings.commentPerLike);
    return {
      archetype: archetype,
      audience: audience,
      finalLikes: finalLikes,
      finalComments: Math.max(archetype === 'question' ? 12 : 3, Math.round(finalLikes * commentRatio)),
      followerBoost: rsFollowerBoostForPost(post)
    };
  }

  // Courbe cumulée : démarrage visible, poussée sur 24 h, ralentissement sur une
  // semaine, puis une faible longue traîne qui reste active pendant six mois.
  function rsEngagementCurve(ageHours, kind, archetype) {
    const age = Math.max(0, ageHours);
    const isComment = kind === 'comment';
    let weights = isComment ? [0.16, 0.53, 0.24, 0.07] : [0.42, 0.40, 0.13, 0.05];
    let taus = isComment ? [1.8, 14, 84, 3600] : [0.14, 7.5, 54, 2600];
    if (archetype === 'question' && isComment) { weights = [0.24, 0.51, 0.19, 0.06]; taus = [1.2, 10, 72, 3200]; }
    if (archetype === 'viral') { weights = isComment ? [0.12, 0.50, 0.30, 0.08] : [0.36, 0.38, 0.19, 0.07]; taus = isComment ? [2.4, 20, 120, 3800] : [0.16, 10, 84, 2900]; }
    return weights.reduce((sum, weight, index) => sum + weight * (1 - Math.exp(-age / taus[index])), 0);
  }

  function rsOrganicTargetCount(post, kind) {
    const performance = rsPerformanceForPost(post);
    const ageHours = Math.max(0, (rsNow() - new Date(post.date).getTime()) / 3600000);
    const target = kind === 'comment' ? performance.finalComments : performance.finalLikes;
    let progress = rsEngagementCurve(ageHours, kind, performance.archetype);
    if (rsSeededUnit(post.key, 'resurgence') < 0.11) {
      const restartHour = 48 + rsSeededUnit(post.key, 'resurgence-hour') * 240;
      const resurgenceAge = Math.max(0, ageHours - restartHour);
      const extra = (kind === 'comment' ? 0.035 : 0.065) * (1 - Math.exp(-resurgenceAge / (kind === 'comment' ? 34 : 20)));
      progress = Math.min(1, progress + extra);
    }
    return Math.max(0, Math.floor(target * progress * rsStableMultiplier(post.key + '-' + kind)));
  }

  function rsLiveCount(id, base, publishedAt, config) {
    const now = rsNow();
    let record = rsState.liveEngagement[id];
    if (!record) {
      let initialCount = base || 0;
      let initialFraction = 0;
      if (config.backfill) {
        const publishTime = new Date(publishedAt || now).getTime();
        const ageHours = Math.max(0, (now - publishTime) / 3600000);
        const initialRate = Math.max(0, config.initialRate || 0);
        const decayHours = Math.max(0.25, config.decayHours || 12);
        const floorRate = Math.max(0, config.floorRate || 0);
        const expected = (initialRate * decayHours * (1 - Math.exp(-ageHours / decayHours)) + floorRate * ageHours) * rsStableMultiplier(id);
        initialCount += Math.floor(expected);
        initialFraction = expected - Math.floor(expected);
      }
      record = rsState.liveEngagement[id] = { count: initialCount, fraction: initialFraction, lastAt: now };
      rsSaveState();
      return record.count;
    }
    const lastAt = Math.min(record.lastAt || now, now);
    const elapsedHours = Math.max(0, (now - lastAt) / 3600000);
    if (!elapsedHours) return record.count;
    const publishTime = new Date(publishedAt || now).getTime();
    const ageStart = Math.max(0, (lastAt - publishTime) / 3600000);
    const ageEnd = Math.max(ageStart, (now - publishTime) / 3600000);
    const initialRate = Math.max(0, config.initialRate || 0);
    const decayHours = Math.max(0.25, config.decayHours || 12);
    const floorRate = Math.max(0, config.floorRate || 0);
    const decaying = initialRate * decayHours * (Math.exp(-ageStart / decayHours) - Math.exp(-ageEnd / decayHours));
    const expected = (decaying + floorRate * elapsedHours) * rsStableMultiplier(id);
    const accumulated = (record.fraction || 0) + expected;
    const added = Math.floor(accumulated);
    record.count += added;
    record.fraction = accumulated - added;
    record.lastAt = now;
    if (added > 0 || elapsedHours > 0.05) rsSaveState();
    return record.count;
  }

  function rsPostLikeCount(post) {
    if (post.performance || post.engagementType || post.schedule || String(post.key).indexOf('auto-') === 0 || String(post.key).indexOf('reactive-') === 0 || String(post.key).indexOf('custom-') === 0) {
      return Math.max(post.baseLikes || 0, rsOrganicTargetCount(post, 'like')) + (rsState.likedPosts[post.key] ? 1 : 0);
    }
    const engagement = post.engagement || {};
    const fallback = post.growthPerHour || 0.2;
    return rsLiveCount('post-' + post.key, post.baseLikes || 0, post.date, {
      initialRate: engagement.initialLikesPerHour != null ? engagement.initialLikesPerHour : fallback * 18,
      decayHours: engagement.likeDecayHours || 14,
      floorRate: engagement.evergreenLikesPerHour != null ? engagement.evergreenLikesPerHour : fallback * 0.08,
      backfill: !!engagement.simulateFromPublish
    }) + (rsState.likedPosts[post.key] ? 1 : 0);
  }

  function rsCommentLikeCount(post, comment, commentId) {
    const engagement = comment.engagement || {};
    if (engagement.targetLikes != null) {
      const ageHours = Math.max(0, (rsNow() - new Date(comment.createdAt || post.date).getTime()) / 3600000);
      const organic = Math.floor(engagement.targetLikes * rsEngagementCurve(ageHours, 'like', 'standard'));
      return (comment.baseLikes || 0) + organic + (comment.cannelleLiked ? 1 : 0) + (rsState.likedComments['like-' + commentId] ? 1 : 0);
    }
    const fallback = comment.growthPerHour || 0.03;
    return rsLiveCount('comment-' + commentId, comment.baseLikes || 0, comment.createdAt || post.date, {
      initialRate: engagement.initialLikesPerHour != null ? engagement.initialLikesPerHour : fallback * 10,
      decayHours: engagement.likeDecayHours || 5,
      floorRate: engagement.evergreenLikesPerHour != null ? engagement.evergreenLikesPerHour : fallback * 0.04,
      backfill: !!engagement.simulateFromPublish
    }) + (comment.cannelleLiked ? 1 : 0) + (rsState.likedComments['like-' + commentId] ? 1 : 0);
  }

  function rsOwnCommentEngagement(post, commentId, text, isReply) {
    const performance = rsPerformanceForPost(post);
    const seed = post.key + ':' + commentId + ':' + String(text || '');
    const discussionBoost = /\?|vous|qui|pourquoi|avis|vote/i.test(post.text || '') ? 1.35 : 1;
    // Une réponse écrite par le visiteur reste dans la petite conversation :
    // elle peut recevoir quelques cœurs, mais elle ne devient jamais virale.
    if (isReply) {
      const replyTargets = [0, 0, 1, 1, 2, 2, 3, 3, 5, 7, 9, 12, 18];
      const replyTarget = replyTargets[Math.floor(rsSeededUnit(seed, 'own-reply-target') * replyTargets.length)];
      return {
        targetLikes: replyTarget,
        viral: false,
        likedByCannelle: rsSeededUnit(seed, 'own-cannelle-like') < 0.025,
        cannelleLikeDelayMinutes: 12 + Math.round(rsSeededUnit(seed, 'own-cannelle-like-delay') * 2860)
      };
    }

    // Un commentaire principal du visiteur peut, rarement, devenir le commentaire
    // que tout le monde voit et accumuler des centaines ou milliers de cœurs.
    const viral = rsSeededUnit(seed, 'own-comment-viral') < 0.055;
    const ordinaryRoll = rsSeededUnit(seed, 'own-comment-target');
    let ordinary;
    if (ordinaryRoll < 0.42) ordinary = Math.floor(ordinaryRoll / 0.42 * 8);
    else if (ordinaryRoll < 0.78) ordinary = 8 + Math.floor((ordinaryRoll - 0.42) / 0.36 * 33);
    else if (ordinaryRoll < 0.96) ordinary = 41 + Math.floor((ordinaryRoll - 0.78) / 0.18 * 110);
    else ordinary = 151 + Math.floor((ordinaryRoll - 0.96) / 0.04 * 250);
    ordinary = Math.round(ordinary * discussionBoost);
    const viralTarget = Math.max(450, Math.round(performance.finalLikes * (0.16 + rsSeededUnit(seed, 'own-comment-viral-size') * 0.46)));
    return {
      targetLikes: viral ? viralTarget : ordinary,
      viral: viral,
      likedByCannelle: rsSeededUnit(seed, 'own-cannelle-like') < (isReply ? 0.025 : 0.07),
      cannelleLikeDelayMinutes: 12 + Math.round(rsSeededUnit(seed, 'own-cannelle-like-delay') * 2860)
    };
  }

  /* ============================================================
     5. CSS
     ============================================================ */

  const rsStyle = document.createElement('style');
  rsStyle.textContent = `
#reseau .rs-wrap {
  max-width: 640px; margin: 0 auto 40px; overflow: hidden;
  background: #FFFDF9; border: 1px solid rgba(229,211,179,0.8); border-radius: 20px;
  box-shadow: 0 8px 24px rgba(58,42,30,0.12);
}

.rs-profile-card {
  position: relative; overflow: hidden;
  background: linear-gradient(180deg, #FFFDF9 0%, #FBF4E8 100%); padding: 30px 24px 24px; text-align: center;
  border-bottom: 1px solid #F0E4D3;
}
.rs-avatar { width: 88px; height: 88px; border-radius: 50%; overflow: hidden; margin: 0 auto 12px; background: #EAD9BE; border: 3px solid #E8B84B; box-shadow:0 7px 20px rgba(77,51,30,.14); }
.rs-avatar img { width: 100%; height: 100%; object-fit: cover; }
.rs-profile-name { position: relative; width: max-content; margin: 0 auto; font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.25rem; line-height: 1.25; color: #3A2A1E; }
.rs-badge-certified { position: absolute; left: calc(100% + 6px); top: 50%; width: 17px; height: 17px; color: #4D96FF; transform: translateY(-50%); }
.rs-badge-certified svg { display: block; width: 100%; height: 100%; }
.rs-profile-handle { color: #a08769; font-size: 0.84rem; margin-bottom: 10px; }
.rs-profile-bio { color: #6B5142; font-size: 0.88rem; line-height: 1.5; max-width: 420px; margin: 0 auto 16px; }
.rs-profile-stats { display: flex; justify-content: center; gap: 26px; margin-bottom: 18px; }
.rs-profile-stat-num { font-weight: 800; color: #3A2A1E; font-size: 1.05rem; display: block; }
.rs-profile-stat-label { font-size: 0.72rem; color: #a08769; }
.rs-profile-stat-btn { appearance: none; border: 0; background: none; padding: 0; font: inherit; cursor: pointer; border-radius: 10px; }
.rs-profile-stat-btn:hover .rs-profile-stat-label { color: #8B5A2B; text-decoration: underline; text-underline-offset: 2px; }
.rs-profile-stat-btn:focus-visible { outline: 2px solid #C97B3D; outline-offset: 5px; }
.rs-profile-actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.rs-btn {
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.84rem;
  border-radius: 999px; padding: 10px 20px; cursor: pointer; border: 1.5px solid #E5D3B3;
  background: #FFFDF9; color: #6B5142; transition: background .15s ease, color .15s ease, border-color .15s ease;
  display: inline-flex; align-items: center; gap: 6px;
}
.rs-btn svg { width: 15px; height: 15px; }
.rs-btn:hover { border-color: #C97B3D; }
.rs-btn-follow { background: #FFFDF9; color: #171717; border-color: #171717; }
.rs-btn-follow:hover { background: #F5F5F5; border-color: #000; }
.rs-btn-follow.following { background: #171717; color: #fff; border-color: #171717; }
.rs-btn-follow.following:hover { background: #000; border-color: #000; }
.rs-btn-bell { background: #171717; color: #fff; border-color: #171717; }
.rs-btn-bell:hover { background: #000; color: #fff; border-color: #000; }
.rs-btn-bell.active { background: #FFFDF9; color: #171717; border-color: #E5D3B3; }
.rs-btn-bell.active:hover { background: #FFFDF9; color: #000; border-color: #BFAF9A; }
.rs-btn-bell.ringing svg { animation: rsBellRing .48s cubic-bezier(.36,.07,.19,.97); transform-origin: 50% 8%; }
@keyframes rsBellRing {
  0%, 100% { transform: rotate(0); }
  20% { transform: rotate(12deg); }
  40% { transform: rotate(-10deg); }
  60% { transform: rotate(7deg); }
  80% { transform: rotate(-4deg); }
}

.rs-feed-toolbar { position:relative; z-index:2; display: flex; justify-content: flex-end; gap: 8px; padding: 12px 14px 10px; background: linear-gradient(180deg,#FBF6EE,#FAF5EC); border-bottom:1px solid rgba(229,211,179,.6); }
.rs-refresh-btn {
  display: inline-flex; align-items: center; gap: 7px; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.82rem;
  background: #FFFDF9; border: 1.5px solid #E5D3B3; border-radius: 999px; padding: 8px 16px; cursor: pointer; color: #6B5142;
}
.rs-refresh-btn:hover { border-color: #C97B3D; }
.rs-refresh-btn svg { width: 15px; height: 15px; transition: transform .5s ease; }
.rs-refresh-btn.spinning svg { transform: rotate(360deg); }
.rs-notification-btn { position: relative; }
.rs-notification-badge { min-width: 18px; height: 18px; padding: 0 5px; display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; background: #171717; color: #fff; font-size: .66rem; }
.rs-notification-badge:empty { display: none; }
.rs-live-post-alert { position:fixed; z-index:2800; left:50%; top:18px; width:min(430px,calc(100% - 28px)); box-sizing:border-box; display:flex; align-items:center; gap:11px; padding:12px 13px; border:1px solid rgba(229,211,179,.95); border-radius:17px; background:rgba(255,253,249,.97); color:#3A2A1E; box-shadow:0 16px 42px rgba(31,21,13,.24); opacity:0; visibility:hidden; transform:translate(-50%,-18px); transition:opacity .22s ease,transform .22s ease,visibility .22s; }
.rs-live-post-alert.visible { opacity:1; visibility:visible; transform:translate(-50%,0); }
.rs-live-post-alert-icon { width:39px; height:39px; flex:0 0 auto; display:grid; place-items:center; border-radius:50%; background:#171717; color:#fff; }
.rs-live-post-alert-icon svg { width:18px; height:18px; }
.rs-live-post-alert-copy { min-width:0; flex:1; }
.rs-live-post-alert-copy strong { display:block; font-size:.82rem; }
.rs-live-post-alert-copy span { display:block; margin-top:2px; color:#846D59; font-size:.72rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.rs-live-post-alert-view,.rs-live-post-alert-close { border:0; cursor:pointer; font-family:'Nunito',sans-serif; font-weight:800; }
.rs-live-post-alert-view { padding:8px 11px; border-radius:999px; background:#171717; color:#fff; font-size:.72rem; }
.rs-live-post-alert-close { width:28px; height:28px; padding:0; border-radius:50%; background:#F3E7D6; color:#6B5142; font-size:1rem; }

#rs-feed { padding: 0 12px 1px; background: #FAF5EC; overflow-anchor: none; }
.rs-post { background: #FFFDF9; border: 1px solid #EFE1CD; border-radius: 17px; margin-bottom: 16px; box-shadow: 0 5px 17px rgba(58,42,30,0.075); overflow: hidden; transition:box-shadow .18s ease,border-color .18s ease; }
.rs-post:hover { border-color:#E6D3B8; box-shadow:0 8px 24px rgba(58,42,30,.10); }
.rs-post-head { display: flex; align-items: center; gap: 10px; padding: 14px 16px 10px; }
.rs-post-avatar { width: 40px; height: 40px; border-radius: 50%; overflow: hidden; background: #EAD9BE; flex-shrink: 0; }
.rs-post-avatar img { width: 100%; height: 100%; object-fit: cover; }
.rs-post-name-row { display: flex; align-items: center; gap: 5px; font-weight: 800; font-size: 0.9rem; color: #3A2A1E; }
.rs-post-name-row svg { width: 14px; height: 14px; color: #4D96FF; }
.rs-post-date { font-size: 0.74rem; color: #a08769; }
.rs-post-text { padding: 0 16px 12px; font-size: 0.92rem; color: #4A3628; line-height: 1.55; white-space: pre-line; }
.rs-post-media { width: 100%; background: #EAD9BE; }
.rs-post-media img { width: 100%; display: block; max-height: 480px; object-fit: cover; }
.rs-media-placeholder { display: none; min-height: 210px; padding: 28px; align-items: center; justify-content: center; text-align: center; color: #7b654f; font-size: .82rem; line-height: 1.55; background: linear-gradient(135deg, #f2e4cf, #fbf6ed); }
.rs-post-media.rs-awaiting-media img { display: none; }
.rs-post-media.rs-awaiting-media .rs-media-placeholder, .rs-video-placeholder { display: flex; }
.rs-video-placeholder { min-height: 220px; padding: 28px; align-items: center; justify-content: center; text-align: center; background: #26231f; color: #f7f0e6; font-size: .82rem; line-height: 1.55; }
.rs-post-video { position: relative; width: 100%; aspect-ratio: 16/9; background: #000; }
.rs-post-video iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }

.rs-poll { padding: 4px 16px 14px; display: flex; flex-direction: column; gap: 8px; }
.rs-poll-option { position: relative; border: 1.5px solid #E5D3B3; border-radius: 12px; padding: 10px 14px; cursor: pointer; overflow: hidden; font-size: 0.86rem; font-weight: 700; color: #3A2A1E; }
.rs-poll-fill { position: absolute; inset: 0; background: #F3E7D6; z-index: 0; transition: width .4s ease; }
.rs-poll-option-label, .rs-poll-option-pct { position: relative; z-index: 1; display: flex; justify-content: space-between; }
.rs-poll-option.voted { border-color: #C97B3D; }
.rs-poll-option.disabled { cursor: default; }

.rs-post-bar { display: flex; align-items: center; gap: 22px; padding: 10px 16px; border-top: 1px solid #F3E7D6; }
.rs-action-btn { display: inline-flex; align-items: center; gap: 6px; background: none; border: none; border-radius:9px; cursor: pointer; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.82rem; color: #8B713F; padding: 5px 7px; margin:-5px -7px; transition:background .15s ease,color .15s ease; }
.rs-action-btn:hover { background:#F7F0E5; color:#4B382A; }
.rs-action-btn svg { width: 18px; height: 18px; }
.rs-action-btn.liked { color: #E86A6A; }
.rs-action-btn.liked svg { fill: #E86A6A; }

.rs-comments { padding: 4px 16px 16px; display: none; flex-direction: column; gap: 12px; scroll-margin-top: 72px; }
.rs-comments.open { display: flex; }
.rs-comment { display: flex; gap: 9px; }
.rs-comment.is-reply { position: relative; margin-top: 10px; margin-left: var(--rs-reply-indent, 14px); max-width: calc(100% - var(--rs-reply-indent, 14px)); }
/* À partir du troisième niveau, on cesse de décaler le fil. La marge négative
   compense l'avatar et le corps du parent afin que même un échange très long
   conserve une largeur de lecture confortable. */
.rs-comment.is-reply::before {
  content: ''; position: absolute; left: -15px; top: -7px; width: 10px; height: 21px;
  border-left: 2px solid #D8C4A8; border-bottom: 2px solid #D8C4A8; border-radius: 0 0 0 7px;
}
.rs-comment-avatar { width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 0.68rem; font-weight: 800; }
.rs-comment-avatar img { display: block; width: 100%; height: 100%; border-radius: inherit; object-fit: cover; }
.rs-comment-body { flex: 1; min-width:0; }
.rs-comment-bubble { background: #F7F3EA; border-radius: 14px; padding: 8px 12px; font-size: 0.83rem; color: #3A2A1E; overflow-wrap:anywhere; }
.rs-comment-author { appearance: none; border: 0; background: none; padding: 0; color: #3A2A1E; font: inherit; font-weight: 800; margin-right: 5px; cursor: pointer; }
.rs-comment-author:hover { text-decoration: underline; text-underline-offset: 2px; }
.rs-comment-author.mine { cursor: default; }
.rs-comment-author.mine:hover { text-decoration: none; }
.rs-comment-author.creator { cursor: default; }
.rs-comment-author.creator:hover { text-decoration: none; }
.rs-comment-handle { margin-right:6px; color:#9A826C; font-size:.7rem; font-weight:700; white-space:nowrap; }
.rs-reply-mention { margin-right:5px; color:#8B5A2B; font-weight:800; }
.rs-comment-creator-badge { display:inline-flex; align-items:center; margin-right:6px; padding:1px 6px; border-radius:999px; background:#3A2A1E; color:#fff; font-size:10px; font-weight:800; vertical-align:1px; }
.rs-mention { color: #8B5A2B; font-weight: 800; }
.rs-edited-label { margin-left: 6px; color: #9A826C; font-size: .66rem; font-style: italic; white-space: nowrap; }
.rs-comment-copy { margin-left: 4px; }
.rs-comment-translation { display:block; margin-top:3px; color:#9A826C; font-size:.67rem; line-height:1.3; }
.rs-comment-translation button { border:0; padding:0; background:none; color:#7A5A44; font-family:inherit; font-size:inherit; font-weight:800; cursor:pointer; text-decoration:underline; text-underline-offset:2px; }
.rs-comment-translation button:hover { color:#3A2A1E; }
.rs-pinned-label { display: inline-flex; align-items: center; gap: 4px; margin: 0 0 5px 3px; color: #8B713F; font-size: .68rem; font-weight: 800; }
.rs-pinned-label svg { width: 12px; height: 12px; }
.rs-comment.pinned > .rs-comment-body > .rs-comment-bubble { background: #FFF6DF; border: 1px solid #ECD59A; }
.rs-comment-meta { display: flex; gap: 14px; margin-top: 4px; padding-left: 4px; }
.rs-comment-meta button { background: none; border: none; cursor: pointer; font-family: 'Nunito', sans-serif; font-weight: 700; font-size: 0.72rem; color: #a08769; padding: 2px 0; display: inline-flex; align-items: center; gap: 4px; }
.rs-comment-meta button svg { width: 14px; height: 14px; }
.rs-comment-meta button.liked { color: #E86A6A; }
.rs-comment-meta button.liked svg { fill: #E86A6A; }
.rs-comment-deleted { color:#9A826C; font-style:italic; }
.rs-liked-by-cannelle { display:inline-flex; align-items:center; gap:4px; color:#7A5A44; font-size:.68rem; font-weight:800; white-space:nowrap; }
.rs-liked-by-cannelle svg { width:13px; height:13px; fill:#E86A6A; color:#E86A6A; }
.rs-comment-replies { display: flex; flex-direction: column; }
.rs-comment-replies.is-collapsed { display: none; }
.rs-creator-reply-previews { display:flex; flex-direction:column; }
.rs-creator-reply-previews[hidden] { display:none; }
.rs-creator-preview { margin-top:10px; }
.rs-creator-preview .rs-comment-bubble { border:1px solid #E8D6B8; background:#FFF9EF; }
.rs-replies-toggle { align-self:flex-start; margin:7px 0 0 4px; padding:2px 0; border:0; background:none; color:#8B713F; font-family:'Nunito',sans-serif; font-size:.73rem; font-weight:800; cursor:pointer; }
.rs-replies-toggle::before { content:''; display:inline-block; width:22px; height:1px; margin:0 7px 3px 0; background:#CDBA9C; }
.rs-replies-toggle:hover { color:#3A2A1E; }
.rs-comment-form { display: flex; gap: 8px; margin-top: 4px; }
.rs-comment-input { flex: 1; border: 1.5px solid #E5D3B3; border-radius: 999px; padding: 9px 14px; font-family: 'Nunito', sans-serif; font-size: 0.82rem; background: #FFFDF9; color: #3A2A1E; }
.rs-comment-input:focus { outline: none; border-color: #C97B3D; }
.rs-comment-send { background: #C97B3D; color: #fff; border: none; border-radius: 999px; padding: 0 16px; font-weight: 800; font-size: 0.8rem; cursor: pointer; }
.rs-comment-send:hover { background: #B8691F; }
.rs-reply-form { margin-top: 8px; }
.rs-comment-edit-form { margin-top: 8px; }
.rs-show-comments { width: 100%; margin: 0 0 12px; padding: 9px 12px; border: 1px solid #E5D3B3; border-radius: 12px; background: #FFFDF9; color: #6B5142; font-family: 'Nunito', sans-serif; font-size: .78rem; font-weight: 800; cursor: pointer; }
.rs-show-comments:hover { border-color: #C97B3D; }

.rs-overlay { position: fixed; inset: 0; background: rgba(20,14,8,0.6); z-index: 2500; display: none; align-items: center; justify-content: center; padding: 20px; }
.rs-overlay.active { display: flex; }
.rs-modal { background: #FFFDF9; border-radius: 20px; max-width: 420px; width: 100%; padding: 26px 24px; box-shadow: 0 24px 70px rgba(20,14,8,.28); animation: rsModalIn .2s ease-out; }
@keyframes rsModalIn { from { transform: translateY(10px) scale(.985); opacity: 0; } to { transform: none; opacity: 1; } }
.rs-comments-overlay { background:rgba(24,17,11,.58); overscroll-behavior:contain; touch-action:none; }
.rs-comments-panel { position:relative; box-sizing:border-box; width:min(680px,100%); max-width:680px; height:min(84vh,780px); max-height:780px; padding:0; display:flex; flex-direction:column; overflow:hidden; }
.rs-comments-panel-head { flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; gap:16px; padding:17px 20px; border-bottom:1px solid #EADBC5; background:#FFFDF9; }
.rs-comments-panel-head .rs-modal-title { margin:0; }
.rs-comments-live-status { margin-left:auto; padding:5px 9px; border-radius:999px; background:#F3E7D6; color:#6B5142; font-size:.66rem; font-weight:800; opacity:0; transform:translateY(-3px); transition:opacity .18s ease,transform .18s ease; pointer-events:none; }
.rs-comments-live-status.visible { opacity:1; transform:none; }
.rs-comments-panel-close { width:36px; height:36px; flex:0 0 auto; display:grid; place-items:center; border:0; border-radius:50%; background:#F3E7D6; color:#3A2A1E; font:700 1.45rem/1 'Nunito',sans-serif; cursor:pointer; }
.rs-comments-panel-close:hover { background:#EADBC5; }
.rs-comments-panel-content { display:flex !important; flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:contain; touch-action:pan-y; padding:16px 20px 22px; scrollbar-gutter:stable; }
.rs-comments-back-to-top { position:absolute; left:50%; top:15px; z-index:6; width:40px; height:40px; display:grid; place-items:center; border:1px solid #2A2A2A; border-radius:50%; background:#171717; color:#fff; box-shadow:0 5px 14px rgba(20,14,8,.2); cursor:pointer; opacity:0; visibility:hidden; transform:translate(-50%,-8px); transition:opacity .18s ease, transform .18s ease, visibility .18s; }
.rs-comments-back-to-top.visible { opacity:1; visibility:visible; transform:translate(-50%,0); }
.rs-comments-back-to-top:hover { background:#000; transform:translate(-50%,-2px); }
.rs-comments-back-to-top svg { width:19px; height:19px; }
body.rs-comments-locked { overflow:hidden !important; }
.rs-modal-title { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.15rem; color: #3A2A1E; margin-bottom: 14px; }
.rs-modal textarea, .rs-modal select {
  width: 100%; font-family: 'Nunito', sans-serif; font-size: 0.86rem; padding: 11px 13px;
  border: 1.5px solid #E5D3B3; border-radius: 12px; background: #FFFDF9; color: #3A2A1E; margin-bottom: 12px; resize: vertical;
}
.rs-modal select:focus, .rs-modal textarea:focus { outline: none; border-color: #C97B3D; }
.rs-modal-actions { display: flex; gap: 10px; }
.rs-modal-actions button { flex: 1; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.86rem; border-radius: 12px; padding: 12px; cursor: pointer; border: none; }
.rs-modal-cancel { background: #F3E7D6; color: #6B5142; }
.rs-modal-submit { background: #C97B3D; color: #fff; }
.rs-modal-submit:hover { background: #B8691F; }
.rs-modal-submit:disabled { opacity: .48; cursor: not-allowed; }

.rs-admin-modal { max-width:680px; max-height:calc(100vh - 32px); overflow:auto; padding:0; }
.rs-admin-head { position:sticky; top:0; z-index:2; display:flex; justify-content:space-between; align-items:center; padding:18px 20px; background:#F7EFE2; border-bottom:1px solid #EADBC5; }
.rs-admin-head .rs-modal-title { margin:0; }
.rs-admin-close { width:34px; height:34px; border:0; border-radius:50%; background:#FFFDF9; color:#5F4635; font-size:1.25rem; cursor:pointer; }
.rs-admin-body { padding:20px; }
.rs-admin-intro { margin:0 0 14px; padding:12px 14px; border-radius:13px; background:#F7EFE2; color:#5F4635; font-size:.8rem; line-height:1.45; }
.rs-admin-tabs { display:grid; grid-template-columns:repeat(3,1fr); gap:7px; margin-bottom:16px; }
.rs-admin-tab { border:1px solid #E2D3BE; border-radius:11px; padding:10px 8px; background:#fff; color:#745B48; font:800 .76rem 'Nunito',sans-serif; cursor:pointer; }
.rs-admin-tab.active { background:#171717; border-color:#171717; color:#fff; }
.rs-admin-panel { display:none; }
.rs-admin-panel.active { display:block; }
.rs-admin-search { box-sizing:border-box; width:100%; margin:0 0 10px; border:1.5px solid #E5D3B3; border-radius:11px; background:#fff; color:#3A2A1E; font:700 .8rem 'Nunito',sans-serif; padding:10px 11px; }
.rs-admin-search:focus { outline:none; border-color:#C97B3D; }
.rs-admin-section { padding:16px; border:1px solid #EADBC5; border-radius:16px; background:#FFFCF7; margin-bottom:16px; }
.rs-admin-section-title { margin:0 0 12px; color:#3A2A1E; font-size:.93rem; font-weight:900; }
.rs-admin-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.rs-admin-field { display:flex; flex-direction:column; min-width:0; }
.rs-admin-field.full { grid-column:1/-1; }
.rs-admin-field label { color:#6B5142; font-size:.75rem; font-weight:800; margin:0 0 5px 2px; }
.rs-admin-field input, .rs-admin-field select, .rs-admin-field textarea { box-sizing:border-box; width:100%; border:1.5px solid #E5D3B3; border-radius:11px; background:#fff; color:#3A2A1E; font:700 .82rem 'Nunito',sans-serif; padding:10px 11px; margin:0; }
.rs-admin-field input:focus, .rs-admin-field select:focus, .rs-admin-field textarea:focus { outline:none; border-color:#C97B3D; }
.rs-admin-check { display:flex; align-items:center; gap:9px; color:#4A3628; font-size:.83rem; font-weight:800; }
.rs-admin-check input { width:18px; height:18px; accent-color:#171717; }
.rs-admin-help { margin:8px 0 0; color:#9A826C; font-size:.71rem; line-height:1.4; }
.rs-time-test { grid-column:1/-1; margin-top:4px; padding:13px; border:1px dashed #D8C4A8; border-radius:13px; background:#F7F3EA; }
.rs-time-test strong { display:block; color:#3A2A1E; font-size:.8rem; margin-bottom:4px; }
.rs-time-status { color:#7A624F; font-size:.71rem; line-height:1.4; }
.rs-time-buttons { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
.rs-time-btn { border:1px solid #DCC9AD; border-radius:9px; padding:7px 9px; background:#fff; color:#654B38; font:800 .7rem 'Nunito',sans-serif; cursor:pointer; }
.rs-time-btn:hover { border-color:#8B713F; }
.rs-time-btn.active { border-color:#171717; background:#171717; color:#fff; }
.rs-admin-post-list { display:flex; flex-direction:column; gap:8px; }
.rs-admin-post-item { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:11px 12px; border:1px solid #EADBC5; border-radius:12px; background:#fff; }
.rs-admin-post-copy { min-width:0; }
.rs-admin-post-copy strong { display:block; color:#3A2A1E; font-size:.79rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.rs-admin-post-copy span { display:block; margin-top:3px; color:#9A826C; font-size:.69rem; }
.rs-admin-delete { flex-shrink:0; border:0; border-radius:9px; padding:7px 9px; background:#F6E6E2; color:#9C3F32; font:800 .7rem 'Nunito',sans-serif; cursor:pointer; }
.rs-admin-item-actions { display:flex; gap:6px; flex-shrink:0; }
.rs-admin-edit { border:0; border-radius:9px; padding:7px 9px; background:#F3E7D6; color:#6B5142; font:800 .7rem 'Nunito',sans-serif; cursor:pointer; }
.rs-admin-empty { color:#9A826C; font-size:.78rem; text-align:center; padding:10px; }
.rs-admin-submit { width:100%; margin-top:14px; border:0; border-radius:12px; padding:12px; background:#171717; color:#fff; font:900 .86rem 'Nunito',sans-serif; cursor:pointer; }
.rs-admin-submit:hover { background:#000; }

.rs-message-modal { max-width: 460px; padding: 0; overflow: hidden; }
.rs-message-head { display: flex; align-items: center; gap: 12px; padding: 18px 20px; background: #F7EFE2; border-bottom: 1px solid #EADBC5; }
.rs-message-avatar { width: 44px; height: 44px; border-radius: 50%; overflow: hidden; border: 2px solid #E8B84B; flex-shrink: 0; }
.rs-message-avatar img { width: 100%; height: 100%; object-fit: cover; }
.rs-message-heading { min-width: 0; flex: 1; }
.rs-message-heading .rs-modal-title { margin: 0 0 2px; }
.rs-message-subtitle { color: #8B713F; font-size: .78rem; }
.rs-message-close { width: 34px; height: 34px; display: grid; place-items: center; border: 0; border-radius: 50%; background: rgba(255,255,255,.7); color: #6B5142; cursor: pointer; font-size: 1.35rem; line-height: 1; }
.rs-message-close:hover { background: #fff; color: #3A2A1E; }
.rs-message-body { padding: 18px 20px 20px; }
.rs-message-label { display: block; margin-bottom: 8px; color: #3A2A1E; font-size: .82rem; font-weight: 800; }
.rs-message-modal textarea { min-height: 132px; margin-bottom: 5px; line-height: 1.5; }
.rs-message-meta { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 16px; color: #9A826C; font-size: .72rem; }
.rs-message-counter.limit { color: #C14343; font-weight: 800; }
.rs-message-note { margin: 7px 0 14px; padding: 10px 12px; border-radius: 10px; background: #F7EFE2; color: #6B5142; font-size: .78rem; line-height: 1.45; }
.rs-message-thread { display:flex; flex-direction:column; gap:9px; margin-bottom:14px; }
.rs-message-bubble { max-width:88%; padding:10px 12px; border-radius:14px; color:#3A2A1E; font-size:.8rem; line-height:1.45; }
.rs-message-bubble.mine { align-self:flex-end; background:#EAD8BC; border-bottom-right-radius:5px; }
.rs-message-bubble.theirs { align-self:flex-start; background:#F3EFE8; border-bottom-left-radius:5px; }
.rs-message-waiting { margin:0 0 14px; color:#8D7763; font-size:.74rem; line-height:1.45; text-align:center; }

.rs-back-to-top {
  position: fixed; left: 50%; right: auto; top: 18px; bottom: auto; z-index: 2100; width: 44px; height: 44px;
  display: grid; place-items: center; border: 1px solid #DDD0BE; border-radius: 50%;
  background: #171717; color: #fff; box-shadow: 0 8px 22px rgba(20,14,8,.24); cursor: pointer;
  opacity: 0; visibility: hidden; transform: translate(-50%, -10px); transition: opacity .2s ease, transform .2s ease, visibility .2s;
}
.rs-back-to-top.visible { opacity: 1; visibility: visible; transform: translate(-50%, 0); }
.rs-back-to-top:hover { background: #000; transform: translate(-50%, -2px); }
.rs-back-to-top svg { width: 20px; height: 20px; }

.rs-report-target { margin: -5px 0 14px; padding: 9px 11px; border-radius: 10px; background: #F7F3EA; color: #6B5142; font-size: .78rem; line-height: 1.4; }
.rs-report-target:empty { display: none; }

.rs-notification-modal { max-width: 470px; padding: 0; overflow: hidden; }
.rs-notification-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 20px; border-bottom: 1px solid #EADBC5; background:linear-gradient(135deg,#FFF9EE,#F6EBDD); }
.rs-notification-head .rs-modal-title { margin: 0; }
.rs-mark-read { border: 0; background: none; color: #8B5A2B; font-family: 'Nunito', sans-serif; font-size: .75rem; font-weight: 800; cursor: pointer; }
.rs-notification-list { max-height: min(58vh, 470px); overflow-y: auto; }
.rs-notification-item { width: 100%; display: flex; gap: 11px; align-items: flex-start; padding: 14px 20px; border: 0; border-bottom: 1px solid #F0E4D3; background: #FFFDF9; color: #3A2A1E; text-align: left; cursor: pointer; }
.rs-notification-item.unread { background: #FFF8E9; }
.rs-notification-item:hover { background:#FAF2E6; }
.rs-notification-item.unread .rs-notification-copy::after { content:''; display:inline-block; width:7px; height:7px; margin-left:7px; border-radius:50%; background:#171717; vertical-align:1px; }
.rs-notification-icon { width: 34px; height: 34px; flex-shrink: 0; display: grid; place-items: center; border-radius: 50%; background: #F3E7D6; color: #8B5A2B; }
.rs-notification-icon svg { width: 17px; height: 17px; }
.rs-notification-copy { flex: 1; font-size: .82rem; line-height: 1.4; }
.rs-notification-time { display: block; margin-top: 3px; color: #9A826C; font-size: .7rem; }
.rs-comment-time { color: #A08769; font-size: .69rem; margin-right: 2px; }
.rs-load-more-posts { display:block; width:calc(100% - 32px); margin:18px auto 24px; padding:11px 16px; border:1px solid #E5D3B3; border-radius:999px; background:#FFFDF9; color:#6B5142; font:800 .82rem 'Nunito',sans-serif; cursor:pointer; }
.rs-load-more-posts:hover { border-color:#C97B3D; color:#3A2A1E; }
.rs-notification-empty { padding: 34px 20px; color: #9A826C; text-align: center; font-size: .84rem; }

.rs-mini-profile { text-align: center; }
.rs-mini-profile-avatar { width: 70px; height: 70px; margin: 0 auto 10px; display: grid; place-items: center; border-radius: 50%; color: #fff; font-size: 1.1rem; font-weight: 800; }
.rs-mini-profile-name { font-family: 'Playfair Display', serif; color: #3A2A1E; font-size: 1.15rem; font-weight: 700; }
.rs-mini-profile-handle { margin: 2px 0 15px; color: #9A826C; font-size: .78rem; }
.rs-mini-profile-bio { margin:-7px auto 15px; max-width:310px; color:#6B5142; font-size:.78rem; line-height:1.4; }
.rs-mini-profile-stats { display: flex; justify-content: center; gap: 34px; margin-bottom: 18px; }
.rs-mini-profile-stats strong { display: block; color: #3A2A1E; }
.rs-mini-profile-stats span { color: #9A826C; font-size: .7rem; }

.rs-toast-zone { position: fixed; top: 90px; left: 50%; transform: translateX(-50%); z-index: 2600; display: flex; flex-direction: column; gap: 8px; align-items: center; pointer-events: none; }
.rs-toast { background: #3A2A1E; color: #F3E7D6; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.86rem; padding: 12px 20px; border-radius: 999px; box-shadow: 0 8px 24px rgba(0,0,0,0.3); animation: rsToastIn .3s cubic-bezier(0.2,0.9,0.3,1.2); }
.rs-toast.leaving { animation: rsToastOut .3s ease forwards; }
@keyframes rsToastIn { from { transform: translateY(-16px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
@keyframes rsToastOut { to { transform: translateY(-16px); opacity: 0; } }

@media (max-width: 600px) {
  #reseau .rs-wrap { border-radius: 16px; }
  .rs-profile-stats { gap: 18px; }
  .rs-profile-card { padding-inline: 18px; }
  .rs-message-modal { border-radius: 18px; }
  .rs-back-to-top { left: 50%; right: auto; top: 14px; bottom: auto; }
  .rs-admin-grid { grid-template-columns: 1fr; }
  .rs-admin-field.full { grid-column: auto; }
  .rs-feed-toolbar { flex-wrap: wrap; }
  .rs-comments-overlay { padding:10px; align-items:flex-end; }
  .rs-comments-panel { height:min(90dvh,820px); max-height:90dvh; border-radius:20px 20px 12px 12px; }
  .rs-comments-panel-content { padding:14px 14px 20px; }
}
`;
  document.head.appendChild(rsStyle);

  /* ============================================================
     5 bis. REFONTE DU RÉSEAU (surcouche de style)
     Une vraie interface d'application sociale : navigation à
     gauche, profil + fil au centre, suggestions à droite. Les
     anciennes règles restent en dessous (panneau d'administration,
     etc.) : cette surcouche les remplace là où c'est nécessaire.
     ============================================================ */

  const rsxStyle = document.createElement('style');
  rsxStyle.textContent = `
body:has(#reseau.active) { overflow-x: hidden; }
body:has(#reseau.active) footer.ft-footer { margin-top: 0; }
.rsx { --ig-ink: #0f1419; --ig-mute: #737373; --ig-line: #dbdbdb; --ig-soft: #efefef; --ig-blue: #0095f6; --ig-red: #ff3040; --ig-bg: #fafafa;
  position: relative; width: 100vw; left: 50%; margin-left: -50vw; margin-top: -40px; margin-bottom: -80px; padding: 28px 16px 0;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 100 100'%3E%3Cg fill='%23C9A57E' fill-opacity='.09'%3E%3Cellipse cx='50' cy='63' rx='13' ry='11'/%3E%3Cellipse cx='33' cy='47' rx='5.5' ry='7'/%3E%3Cellipse cx='44' cy='37' rx='5.5' ry='7'/%3E%3Cellipse cx='56' cy='37' rx='5.5' ry='7'/%3E%3Cellipse cx='67' cy='47' rx='5.5' ry='7'/%3E%3C/g%3E%3C/svg%3E") 0 0 / 120px 120px, radial-gradient(900px 400px at 50% 0, #FBF1E3, transparent 70%), #F4EEE6;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: var(--ig-ink); -webkit-font-smoothing: antialiased; }
.rsx *, .rsx *::before, .rsx *::after { box-sizing: border-box; }
.rsx button { font-family: inherit; }
.rsx-shell { position: relative; max-width: 780px; margin: 0 auto; min-height: 100vh; background: #fff; border: 1px solid #E7DDD0; border-bottom: none; border-radius: 26px 26px 0 0; box-shadow: 0 20px 60px rgba(90,60,30,.10), 0 2px 6px rgba(90,60,30,.05); overflow: clip; }
.rsx-shell::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 150px; background: linear-gradient(180deg, #FBF3E8, rgba(255,255,255,0)); pointer-events: none; }
.rsx-main { position: relative; }

/* Pastille de notification */
.rsx-nav-dot { position: absolute; right: 1px; top: 1px; min-width: 18px; height: 18px; border-radius: 999px; background: var(--ig-red); color: #fff; font-size: .68rem; font-weight: 700; display: none; align-items: center; justify-content: center; padding: 0 5px; border: 2px solid #fff; }
.rsx-nav-dot.on { display: flex; }
.rsx-icon-btn { position: relative; width: 40px; height: 40px; border: none; background: none; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; color: var(--ig-ink); transition: background .15s, transform .15s; }
.rsx-icon-btn:hover { background: #f2f2f2; }
.rsx-icon-btn:active { transform: scale(.92); }
.rsx-icon-btn.on { background: var(--ig-ink); color: #fff; }
.rsx-icon-btn svg { width: 22px; height: 22px; }

/* ---------- Colonne centrale ---------- */
.rsx-main { padding: 34px 24px 60px; min-width: 0; }
.rsx-center { max-width: 640px; margin: 0 auto; }

/* Profil */
#reseau .rsx-profile { display: grid; grid-template-columns: 170px 1fr; gap: 30px; align-items: start; padding: 10px 10px 30px; border-bottom: 1px solid var(--ig-line); }
.rsx-avatar-ring { width: 158px; height: 158px; border-radius: 50%; padding: 4px; background: #dbdbdb; cursor: pointer; justify-self: center; transition: transform .2s; border: none; }
.rsx-avatar-ring:hover { transform: scale(1.02); }
.rsx-avatar-ring.story { background: conic-gradient(from 200deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5, #feda75); animation: rsxRing 3s linear infinite; }
@keyframes rsxRing { to { filter: hue-rotate(30deg); } }
.rsx-avatar-ring .inner { width: 100%; height: 100%; border-radius: 50%; padding: 4px; background: #fff; }
.rsx-avatar-ring img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; background: #EAD9BE; display: block; }
.rsx-prof-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
.rsx-handle { font-size: 1.25rem; font-weight: 400; display: inline-flex; align-items: center; gap: 6px; margin-right: 8px; }
.rsx-handle svg { width: 18px; height: 18px; color: var(--ig-blue); }
#reseau .rsx .rs-btn { height: 34px; padding: 0 16px; border-radius: 8px; border: none; background: var(--ig-soft); color: var(--ig-ink); font-weight: 600; font-size: .88rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: none; transition: background .15s; font-family: inherit; }
#reseau .rsx .rs-btn:hover { background: #dbdbdb; }
#reseau .rsx .rs-btn svg { width: 16px; height: 16px; }
#reseau .rsx .rs-btn-follow { background: var(--ig-blue); color: #fff; }
#reseau .rsx .rs-btn-follow:hover { background: #1877f2; }
#reseau .rsx .rs-btn-follow[aria-pressed="true"] { background: var(--ig-soft); color: var(--ig-ink); }
#reseau .rsx .rs-btn-bell { width: 34px; padding: 0; justify-content: center; }
#reseau .rsx .rs-btn-bell[aria-pressed="true"] { color: var(--ig-blue); }
.rsx-stats { display: flex; gap: 8px 28px; margin-bottom: 16px; font-size: 1rem; flex-wrap: wrap; }
#reseau .rsx .rs-profile-stat-btn { padding: 0 !important; margin: 0 !important; }
#reseau .rs-back-to-top { top: auto !important; bottom: 24px !important; left: 24px !important; right: auto !important; transform: none !important; }
.rsx-stats > * { white-space: nowrap; display: inline-flex !important; flex-direction: row !important; align-items: baseline; gap: 5px; width: auto !important; min-width: 0 !important; }
.rsx-stats b { display: inline !important; }
.rsx-stats b { font-weight: 700; }
#reseau .rsx .rs-profile-stat-btn { border: none; background: none; padding: 0; cursor: pointer; font: inherit; color: inherit; display: inline; }
#reseau .rsx .rs-profile-stat-num { font-weight: 700; font-size: 1rem; display: inline; color: var(--ig-ink); font-family: inherit; }
#reseau .rsx .rs-profile-stat-label { display: inline; font-size: 1rem; color: var(--ig-ink); margin-left: 4px; text-transform: none; letter-spacing: 0; font-weight: 400; }
.rsx-bio > b { display: block; font-size: .92rem; font-weight: 700; }
.rsx-cat { font-size: .88rem; color: var(--ig-mute); margin: 2px 0 4px; }
.rsx-bio p { font-size: .92rem; line-height: 1.45; margin: 0; }
.rsx-link { display: inline-flex; align-items: center; gap: 4px; color: #00376b; font-weight: 600; font-size: .9rem; margin-top: 4px; cursor: pointer; background: none; border: none; padding: 0; }
.rsx-link svg { width: 14px; height: 14px; }
.rsx-followed { font-size: .8rem; color: var(--ig-mute); margin-top: 10px; display: flex; align-items: center; gap: 8px; }
.rsx-followed-avs { display: flex; }
.rsx-followed-avs span { width: 22px; height: 22px; border-radius: 50%; border: 2px solid #fff; margin-left: -7px; display: flex; align-items: center; justify-content: center; color: #fff; font-size: .5rem; font-weight: 700; }
.rsx-followed-avs span:first-child { margin-left: 0; }
.rsx-followed b { color: var(--ig-ink); font-weight: 600; }
.rsx-active { font-size: .78rem; color: var(--ig-mute); margin-top: 8px; display: flex; align-items: center; gap: 6px; }
.rsx-active i { width: 8px; height: 8px; border-radius: 50%; background: #1fbf5e; }

/* Onglets */
.rsx-tabbar { display: flex; align-items: center; margin-bottom: 18px; border-bottom: 1px solid var(--ig-line); }
.rsx-tabs { flex: 1; display: flex; justify-content: flex-start; gap: 40px; min-width: 0; }
.rsx-tab-icons { display: flex; gap: 2px; flex-shrink: 0; }
.rsx-tab { display: flex; align-items: center; gap: 6px; height: 50px; border: none; background: none; cursor: pointer; font-size: .76rem; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--ig-mute); border-bottom: 2px solid transparent; margin-bottom: -1px; transition: color .15s, border-color .15s; }
.rsx-tab svg { width: 13px; height: 13px; }
.rsx-tab:hover { color: var(--ig-ink); }
.rsx-tab.on { color: var(--ig-ink); border-bottom-color: var(--ig-ink); }
.rsx-toolbar { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
.rsx-toolbar:not(:has(.rsx-search.on)) { display: none; }
.rsx-search { flex: 1; display: none; align-items: center; gap: 8px; height: 38px; border-radius: 8px; background: var(--ig-soft); padding: 0 12px; }
.rsx-search.on { display: flex; }
.rsx-search svg { width: 16px; height: 16px; color: var(--ig-mute); }
.rsx-search input { flex: 1; border: none; background: none; outline: none; font-size: .9rem; min-width: 0; font-family: inherit; }
.rsx-search button { border: none; background: none; cursor: pointer; color: var(--ig-mute); font-size: .8rem; }
#reseau .rsx .rs-feed-toolbar { display: none; }
#reseau .rsx #rs-feed { background: none; padding: 0; border: none; box-shadow: none; }

/* Grille */
.rsx-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
.rsx-tile { position: relative; aspect-ratio: 1 / 1; overflow: hidden; cursor: pointer; background: #f1ece4; border: none; padding: 0; }
.rsx-tile img { width: 100%; height: 100%; object-fit: cover; display: block; }
.rsx-tile.txt { display: flex; align-items: center; justify-content: center; padding: 14%; text-align: center; color: #fff; font-weight: 700; font-size: clamp(.7rem, 1.6vw, 1rem); line-height: 1.35; }
.rsx-tile.txt span { display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
.rsx-tile-ic { position: absolute; top: 8px; right: 8px; color: #fff; filter: drop-shadow(0 1px 2px rgba(0,0,0,.5)); }
.rsx-tile-ic svg { width: 18px; height: 18px; }
.rsx-tile-hover { position: absolute; inset: 0; background: rgba(0,0,0,.35); color: #fff; display: flex; align-items: center; justify-content: center; gap: 22px; font-weight: 700; opacity: 0; transition: opacity .15s; }
.rsx-tile:hover .rsx-tile-hover { opacity: 1; }
.rsx-tile-hover span { display: inline-flex; align-items: center; gap: 6px; }
.rsx-tile-hover svg { width: 20px; height: 20px; fill: #fff; }
.rsx-tile-fb { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: rgba(0,0,0,.25); }
.rsx-tile-fb svg { width: 34%; }

/* ---------- Publication ---------- */
#reseau .rsx .rs-post { background: #fff; border: none; border-bottom: 1px solid var(--ig-line); border-radius: 0; box-shadow: none; margin: 0 0 18px; padding-bottom: 16px; overflow: visible; }
#reseau .rsx .rs-post:hover { box-shadow: none; }
.rsx-post-head { display: flex; align-items: center; gap: 10px; padding: 0 4px 12px; }
.rsx-post-av { width: 42px; height: 42px; border-radius: 50%; padding: 2px; background: #dbdbdb; flex-shrink: 0; border: none; cursor: pointer; }
.rsx-post-av.story { background: conic-gradient(from 200deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5, #feda75); }
.rsx-post-av .inner { width: 100%; height: 100%; border-radius: 50%; background: #fff; padding: 2px; }
.rsx-post-av img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block; background: #EAD9BE; }
.rsx-post-who { flex: 1; min-width: 0; line-height: 1.25; }
.rsx-post-who b { font-size: .88rem; font-weight: 600; display: inline-flex; align-items: center; gap: 4px; }
.rsx-post-who b svg { width: 13px; height: 13px; color: var(--ig-blue); }
.rsx-post-who small { color: var(--ig-mute); font-size: .88rem; }
#reseau .rsx .rs-post-date { display: inline; font-size: .88rem; color: var(--ig-mute); }
.rsx-post-sub { font-size: .74rem; color: var(--ig-ink); }
.rsx-more { border: none; background: none; cursor: pointer; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; color: var(--ig-ink); border-radius: 50%; }
.rsx-more:hover { background: var(--ig-soft); }
.rsx-more svg { width: 22px; height: 22px; }
#reseau .rsx .rs-post-media { position: relative; border-radius: 6px; overflow: hidden; background: #f1ece4; border: 1px solid var(--ig-soft); }
#reseau .rsx .rs-post-media img { max-height: 760px; width: 100%; object-fit: cover; }
.rsx-textcard { position: relative; border-radius: 6px; overflow: hidden; min-height: 260px; display: flex; align-items: center; justify-content: center; padding: 40px 34px; text-align: center; color: #fff; font-size: clamp(1.1rem, 2.6vw, 1.5rem); font-weight: 700; line-height: 1.35; white-space: pre-line; cursor: default; }
.rsx-heart-burst { position: absolute; left: 50%; top: 50%; width: 110px; height: 110px; transform: translate(-50%, -50%) scale(0); color: #fff; pointer-events: none; filter: drop-shadow(0 6px 20px rgba(0,0,0,.35)); z-index: 3; }
.rsx-heart-burst svg { width: 100%; height: 100%; fill: #fff; stroke: #fff; }
.rsx-heart-burst.go { animation: rsxBurst .9s cubic-bezier(.2,.9,.3,1.3) forwards; }
@keyframes rsxBurst { 0% { transform: translate(-50%, -50%) scale(0); opacity: 1; } 25% { transform: translate(-50%, -50%) scale(1.15); } 40% { transform: translate(-50%, -50%) scale(.95); } 70% { transform: translate(-50%, -50%) scale(1); opacity: 1; } 100% { transform: translate(-50%, -80%) scale(1); opacity: 0; } }
#reseau .rsx .rs-poll { padding: 4px 0 0; }
#reseau .rsx .rs-poll-option { border-radius: 10px; border: 1px solid var(--ig-line); background: #fff; }
#reseau .rsx .rs-poll-fill { background: #e8f3ff; }
#reseau .rsx .rs-post-video { border-radius: 6px; overflow: hidden; }
.rsx-actions { display: flex; align-items: center; gap: 4px; padding: 8px 0 4px; }
.rsx-act { width: 40px; height: 40px; border: none; background: none; cursor: pointer; display: flex; align-items: center; justify-content: center; color: var(--ig-ink); border-radius: 50%; padding: 0; transition: transform .12s, color .15s; }
.rsx-act:hover { color: var(--ig-mute); }
.rsx-act:active { transform: scale(.88); }
.rsx-act svg { width: 25px; height: 25px; }
.rsx-act.liked { color: var(--ig-red); animation: rsxLike .35s ease; }
.rsx-act.liked svg { fill: var(--ig-red); stroke: var(--ig-red); }
@keyframes rsxLike { 40% { transform: scale(1.25); } }
.rsx-act.saved svg { fill: var(--ig-ink); }
.rsx-act-spacer { flex: 1; }
.rsx-likes { font-size: .88rem; font-weight: 600; padding: 2px 4px 0; }
.rsx-likes span { font-weight: 400; }
.rsx-caption { font-size: .9rem; line-height: 1.45; padding: 6px 4px 0; white-space: pre-line; overflow-wrap: anywhere; }
.rsx-caption b { font-weight: 600; margin-right: 6px; }
.rsx-caption.clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rsx-caption-more { border: none; background: none; padding: 0 4px; color: var(--ig-mute); cursor: pointer; font-size: .9rem; }
.rsx-view-comments { display: block; border: none; background: none; padding: 6px 4px 0; color: var(--ig-mute); cursor: pointer; font-size: .9rem; text-align: left; font-family: inherit; }
.rsx-preview { padding: 4px 4px 0; }
.rsx-preview div { font-size: .88rem; line-height: 1.45; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rsx-preview div b { font-weight: 600; margin-right: 6px; }
.rsx-preview .creator b::after { content: " ✓"; color: var(--ig-blue); font-size: .75rem; }
.rsx-add { display: flex; align-items: center; gap: 10px; padding: 10px 4px 0; }
.rsx-add button.rsx-add-field { flex: 1; text-align: left; border: none; background: none; padding: 0; color: var(--ig-mute); font-size: .88rem; cursor: text; font-family: inherit; }
.rsx-add span { font-size: 1rem; opacity: .7; }

.rsx-load-more, #reseau .rsx .rs-load-more-posts { width: 100%; border: 1px solid var(--ig-line); background: #fff; border-radius: 8px; height: 40px; font-weight: 600; font-size: .88rem; color: var(--ig-ink); cursor: pointer; margin-top: 6px; }
.rsx-empty { text-align: center; color: var(--ig-mute); padding: 50px 0; font-size: .95rem; }

/* ---------- Colonne droite ---------- */

/* ---------- Commentaires (surcouche) ---------- */
#reseau .rs-comments-panel, .rsx-scope .rs-comments-panel { border-radius: 14px; }
#reseau .rs-overlay .rs-modal { border-radius: 14px; }
#reseau .rs-comment-bubble { background: none; padding: 0; border-radius: 0; font-size: .88rem; color: #0f1419; line-height: 1.45; }
#reseau .rs-comment-author { color: #0f1419; font-weight: 600; margin-right: 6px; }
#reseau .rs-comment-handle { display: none; }
#reseau .rs-comment-avatar { width: 34px; height: 34px; font-size: .7rem; }
#reseau .rs-comment-meta { font-size: .74rem; color: #737373; }
#reseau .rs-comment-meta button { color: #737373; font-weight: 600; }
#reseau .rs-comment-like.liked { color: #ff3040; }
#reseau .rs-comment-like.liked svg { fill: #ff3040; }
#reseau .rs-comment-creator-badge { background: #0095f6; }
#reseau .rs-comment-input { border-radius: 22px; border: 1px solid #dbdbdb; }
#reseau .rs-comment-send { color: #0095f6; background: none; font-weight: 700; }

/* ---------- Story ---------- */
.rsx-story { position: fixed; inset: 0; z-index: 1600; background: #1a1a1a; display: none; align-items: center; justify-content: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
.rsx-story.on { display: flex; animation: rsxFade .2s ease; }
@keyframes rsxFade { from { opacity: 0; } }
.rsx-story-card { position: relative; width: min(420px, 100vw); height: min(92vh, 760px); border-radius: 12px; overflow: hidden; background: linear-gradient(160deg, #C97B3D, #8B5A2B); display: flex; align-items: center; justify-content: center; }
.rsx-story-card img { width: 100%; height: 100%; object-fit: cover; }
.rsx-story-text { padding: 40px 30px; text-align: center; color: #fff; font-size: 1.5rem; font-weight: 700; line-height: 1.35; white-space: pre-line; }
.rsx-story-top { position: absolute; left: 0; right: 0; top: 0; padding: 12px 14px 30px; background: linear-gradient(180deg, rgba(0,0,0,.45), transparent); color: #fff; z-index: 2; }
.rsx-story-bar { height: 3px; border-radius: 3px; background: rgba(255,255,255,.35); overflow: hidden; margin-bottom: 12px; }
.rsx-story-bar i { display: block; height: 100%; width: 0; background: #fff; }
.rsx-story-bar i.run { animation: rsxStoryBar 6s linear forwards; }
@keyframes rsxStoryBar { to { width: 100%; } }
.rsx-story-who { display: flex; align-items: center; gap: 10px; font-size: .88rem; font-weight: 600; }
.rsx-story-who img { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; background: #EAD9BE; }
.rsx-story-who small { font-weight: 400; opacity: .8; }
.rsx-story-x { position: absolute; top: 18px; right: 18px; width: 40px; height: 40px; border: none; background: none; color: #fff; cursor: pointer; z-index: 3; }
.rsx-story-x svg { width: 26px; height: 26px; }
.rsx-story-bottom { position: absolute; left: 0; right: 0; bottom: 0; padding: 30px 14px 16px; background: linear-gradient(0deg, rgba(0,0,0,.5), transparent); display: flex; gap: 10px; align-items: center; z-index: 2; }
.rsx-story-bottom button.field { flex: 1; height: 44px; border-radius: 22px; border: 1px solid rgba(255,255,255,.7); background: none; color: #fff; text-align: left; padding: 0 16px; cursor: pointer; font-size: .88rem; font-family: inherit; }
.rsx-story-bottom button.act { width: 44px; height: 44px; border: none; background: none; color: #fff; cursor: pointer; }
.rsx-story-bottom button.act svg { width: 26px; height: 26px; }
.rsx-story-bottom button.act.liked svg { fill: #ff3040; stroke: #ff3040; }
.rsx-story-open { position: absolute; left: 50%; bottom: 80px; transform: translateX(-50%); background: rgba(255,255,255,.92); color: #0f1419; border: none; border-radius: 999px; padding: 10px 18px; font-weight: 600; font-size: .86rem; cursor: pointer; z-index: 2; font-family: inherit; }

/* ---------- Tablette / mobile ---------- */
@media (max-width: 760px) {
  .rsx { padding: 0; }
  .rsx-shell { border: none; border-radius: 0; box-shadow: none; }
  .rsx-main { padding: 14px 0 60px; }
  #reseau .rsx-profile { grid-template-columns: 96px 1fr; gap: 18px; padding: 6px 14px 20px; }
  .rsx-avatar-ring { width: 90px; height: 90px; padding: 3px; }
  .rsx-avatar-ring .inner { padding: 2px; }
  .rsx-prof-top { margin-bottom: 10px; }
  .rsx-handle { font-size: 1.05rem; width: 100%; }
  .rsx-stats { gap: 18px; font-size: .9rem; margin-bottom: 12px; }
  #reseau .rsx .rs-profile-stat-num, #reseau .rsx .rs-profile-stat-label { font-size: .9rem; }
  .rsx-bio-m { grid-column: 1 / -1; }
  .rsx-tabs { gap: 0; justify-content: space-around; }
  .rsx-tabbar { padding-right: 6px; }
  .rsx-tab { font-size: 0; gap: 0; padding: 0 14px; }
  .rsx-tab svg { width: 20px; height: 20px; }
  .rsx-toolbar { padding: 0 12px; }
  #reseau .rsx .rs-post { margin-bottom: 10px; }
  .rsx-post-head, .rsx-actions, .rsx-likes, .rsx-caption, .rsx-view-comments, .rsx-preview, .rsx-add { padding-left: 12px; padding-right: 12px; }
  #reseau .rsx .rs-post-media, .rsx-textcard { border-radius: 0; border-left: none; border-right: none; }
  .rsx-grid { gap: 2px; }
  .rsx-load-more, #reseau .rsx .rs-load-more-posts { width: calc(100% - 24px); margin-left: 12px; }
}
`;
  document.head.appendChild(rsxStyle);



  const RS_ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm-1.2 14.6-4.2-4.2 1.4-1.4 2.8 2.8 6-6 1.4 1.4-7.4 7.4z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22V15"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/></svg>',
    arrowUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="m18 15-6-6-6 6"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M12 17v5M5 17h14M8 3h8l-1 7 3 3H6l3-3-1-7z"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/></svg>'
  };

  function rsEscape(str) {
    return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function rsFormatLikeCount(value, publication) {
    const count = Math.max(0, Math.floor(Number(value) || 0));
    const threshold = publication ? 10000 : 1000;
    if (count < threshold) return count.toLocaleString('fr-FR');
    const thousands = Math.floor(count / 1000);
    const decimal = Math.floor((count % 1000) / 100);
    return thousands + 'K' + (decimal ? '.' + decimal : '');
  }
  function rsFormatCommentLikes(value) { return rsFormatLikeCount(value, false); }
  function rsFormatPostLikes(value) { return rsFormatLikeCount(value, true); }

  function rsFormatCommentText(str) {
    return rsEscape(str).replace(/(^|\s)(@[a-z0-9._-]+)/gi, '$1<span class="rs-mention">$2</span>');
  }

  function rsCommentTextHtml(comment, commentId, postKey) {
    const language = comment.language || 'fr';
    if (language === 'fr' || !comment.originalText) {
      return `<span class="rs-comment-copy" lang="fr">${rsFormatCommentText(comment.text)}</span>`;
    }
    const showTranslation = !!rsState.commentTranslations[commentId];
    const visibleText = showTranslation ? (comment.translationText || comment.text) : comment.originalText;
    const visibleLanguage = showTranslation ? 'fr' : language;
    return `<span class="rs-comment-copy" lang="${visibleLanguage}">${rsFormatCommentText(visibleText)}</span>
      <span class="rs-comment-translation">${showTranslation ? 'Traduit en français' : language === 'es' ? 'Espagnol' : 'Anglais'} · <button type="button" data-translation-toggle="${commentId}" data-translation-post="${postKey}">${showTranslation ? "Voir l’original" : 'Traduire'}</button></span>`;
  }

  function rsIsEditedComment(comment, commentId) {
    if (comment.edited) return true;
    if (Object.prototype.hasOwnProperty.call(comment, 'willEdit')) return false;
    if (comment.mine) return false;
    let hash = 0;
    for (let index = 0; index < commentId.length; index++) hash = ((hash * 31) + commentId.charCodeAt(index)) | 0;
    return Math.abs(hash) % 5 === 0;
  }

  function rsTimeAgo(iso) {
    const diffMs = Math.max(0, rsNow() - new Date(iso).getTime());
    const seconds = Math.floor(diffMs / 1000);
    if (seconds < 60) return "à l'instant";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `il y a ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `il y a ${hours} h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `il y a ${days} j`;
    if (days < 35) return `il y a ${Math.floor(days / 7)} sem.`;
    const months = Math.floor(days / 30.4375);
    if (months < 12) return `il y a ${months} mois`;
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
  }

  /* ============================================================
     6. TOASTS
     ============================================================ */

  function rsToast(msg) {
    let zone = document.getElementById('rs-toast-zone');
    if (!zone) {
      document.body.insertAdjacentHTML('beforeend', '<div class="rs-toast-zone" id="rs-toast-zone"></div>');
      zone = document.getElementById('rs-toast-zone');
    }
    const el = document.createElement('div');
    el.className = 'rs-toast';
    el.textContent = msg;
    zone.appendChild(el);
    setTimeout(() => { el.classList.add('leaving'); setTimeout(() => el.remove(), 300); }, 2400);
  }

  async function rsCopyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const input = document.createElement('textarea');
    input.value = text;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    input.remove();
  }

  async function rsSharePost(postKey) {
    const post = rsAllPosts().find(item => item.key === postKey);
    if (!post) return;
    const url = new URL(window.location.href);
    url.hash = 'rs-post-' + postKey;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Publication de Cannelle', text: post.text, url: url.toString() });
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
      }
    }
    try {
      await rsCopyText(url.toString());
      rsToast('Lien de la publication copié.');
    } catch (error) {
      rsToast("Impossible de copier le lien automatiquement.");
    }
  }

  /* ============================================================
     7. CONSTRUCTION DE LA PAGE
     ============================================================ */

  // Icônes de l'interface (trait fin, façon application)
  const RSX_ICONS = {
    paw: '<svg viewBox="0 0 100 100" fill="currentColor"><ellipse cx="50" cy="63" rx="23" ry="19"/><ellipse cx="22" cy="42" rx="9.5" ry="12.5"/><ellipse cx="40" cy="25" rx="9.5" ry="12.5"/><ellipse cx="60" cy="25" rx="9.5" ry="12.5"/><ellipse cx="78" cy="42" rx="9.5" ry="12.5"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1h-5v-6.5h-5V21h-5a1 1 0 0 1-1-1z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="7"/><path d="m20.5 20.5-5-5"/></svg>',
    explore: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="m15.8 8.2-2.4 5.2-5.2 2.4 2.4-5.2z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M22 3 9.2 10.1M22 3l-7.5 18-4.3-8.9L2 8.3z"/></svg>',
    comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M20.7 16.3A9 9 0 1 0 17.4 20l3.6 1-.3-4.7z"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M19.5 21 12 14.8 4.5 21V3.5h15z"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="16" height="7" rx="1"/><rect x="4" y="14" width="16" height="7" rx="1"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>',
    photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5.5-5.5L9 17"/></svg>',
    poll: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="11" width="4" height="9" rx="1"/><rect x="10" y="5" width="4" height="15" rx="1"/><rect x="16" y="14" width="4" height="6" rx="1"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  let rsxTab = 'feed';
  let rsxQuery = '';
  let rsxSaved = [];
  try { rsxSaved = JSON.parse(localStorage.getItem('cannelleSocialSaved') || '[]') || []; } catch (e) { /* silencieux */ }

  const rsSection = document.getElementById('reseau');
  if (!rsSection) return;
  rsProcessAutomaticPosts();

  rsSection.innerHTML = `
    <div class="rsx" id="rsx">
      <div class="rsx-shell">
        <main class="rsx-main">
          <div class="rsx-center">
            <div class="rsx-profile" id="rsx-profile">
              <button class="rsx-avatar-ring" type="button" id="rsx-avatar-ring" aria-label="Voir la story de Cannelle"><div class="inner"><img src="${rsProfileAvatarSrc()}" data-rs-profile-avatar alt="${rsEscape(RS_PROFILE.name)}"></div></button>
              <div>
                <div class="rsx-prof-top">
                  <span class="rsx-handle">${rsEscape(RS_PROFILE.handle.replace(/^@/, ''))} ${RS_ICONS.check}</span>
                  <button class="rs-btn rs-btn-follow" id="rs-follow-btn" type="button" aria-pressed="false"></button>
                  <button class="rs-btn" id="rs-message-btn" type="button">Message</button>
                  <button class="rs-btn rs-btn-bell" id="rs-bell-btn" type="button" aria-label="Notifications de publication" aria-pressed="false">${RS_ICONS.bell}</button>
                </div>
                <div class="rsx-stats">
                  <span><b id="rs-publications-count">${rsAllPosts().length}</b> <span id="rs-publications-label">${rsAllPosts().length > 1 ? 'publications' : 'publication'}</span></span>
                  <button class="rs-profile-stat-btn" id="rs-followers-btn" type="button" aria-label="Informations sur les abonnés"><span class="rs-profile-stat-num" id="rs-followers-count">0</span><span class="rs-profile-stat-label">abonnés</span></button>
                  <span><b>184</b> abonnements</span>
                </div>
                <div class="rsx-bio">
                  <b>${rsEscape(RS_PROFILE.name)}</b>
                  <div class="rsx-cat">Personnalité publique</div>
                  <p>${rsEscape(RS_PROFILE.bio)}</p>
                  <button class="rsx-link" type="button" data-rsx-nav="site">${RSX_ICONS.link} cannelle.world</button>
                  <div class="rsx-followed" id="rsx-followed"></div>
                  <div class="rsx-active" id="rsx-active"></div>
                </div>
              </div>
            </div>

            <div class="rsx-tabbar">
              <div class="rsx-tabs" role="tablist">
                <button class="rsx-tab on" type="button" data-rsx-tab="feed" aria-label="Publications">${RSX_ICONS.list} Publications</button>
                <button class="rsx-tab" type="button" data-rsx-tab="grid" aria-label="Grille">${RSX_ICONS.grid} Grille</button>
                <button class="rsx-tab" type="button" data-rsx-tab="saved" aria-label="Enregistrés">${RSX_ICONS.bookmark} Enregistrés</button>
              </div>
              <div class="rsx-tab-icons">
                <button class="rsx-icon-btn" type="button" data-rsx-nav="search" id="rsx-search-btn" aria-label="Rechercher" title="Rechercher">${RSX_ICONS.search}</button>
                <button class="rsx-icon-btn" type="button" data-rsx-nav="notifs" aria-label="Notifications" title="Notifications">${RSX_ICONS.heart}<span class="rsx-nav-dot" data-rsx-dot></span></button>
              </div>
            </div>

            <div class="rsx-toolbar">
              <div class="rsx-search" id="rsx-search">${RSX_ICONS.search}<input type="search" id="rsx-search-input" placeholder="Rechercher dans les publications de Cannelle" autocomplete="off"><button type="button" id="rsx-search-close">Annuler</button></div>
            </div>

            <div class="rs-feed-toolbar">
              <button class="rs-refresh-btn rs-notification-btn" id="rs-notification-btn" type="button">${RS_ICONS.bell} Notifications <span class="rs-notification-badge" id="rs-notification-badge"></span></button>
              <button class="rs-refresh-btn" id="rs-refresh-btn">${RS_ICONS.refresh} Actualiser</button>
            </div>

            <div class="rs-live-post-alert" id="rs-live-post-alert" role="status" aria-live="polite">
              <span class="rs-live-post-alert-icon">${RS_ICONS.bell}</span>
              <span class="rs-live-post-alert-copy"><strong id="rs-live-post-alert-title">Nouvelle publication</strong><span id="rs-live-post-alert-text"></span></span>
              <button class="rs-live-post-alert-view" id="rs-live-post-alert-view" type="button">Voir</button>
              <button class="rs-live-post-alert-close" id="rs-live-post-alert-close" type="button" aria-label="Fermer la notification">&times;</button>
            </div>

            <div id="rs-feed"></div>
            <div class="rsx-grid" id="rsx-grid" hidden></div>
          </div>
        </main>

      </div>
    </div>

    <div class="rs-overlay rs-comments-overlay" id="rs-comments-overlay">
      <div class="rs-modal rs-comments-panel" role="dialog" aria-modal="true" aria-labelledby="rs-comments-panel-title">
        <div class="rs-comments-panel-head">
          <div class="rs-modal-title" id="rs-comments-panel-title">Commentaires</div>
          <div class="rs-comments-live-status" id="rs-comments-live-status" aria-live="polite"></div>
          <button class="rs-comments-panel-close" id="rs-comments-panel-close" type="button" aria-label="Fermer les commentaires">&times;</button>
        </div>
        <button class="rs-comments-back-to-top" id="rs-comments-back-to-top" type="button" aria-label="Revenir au début des commentaires">${RS_ICONS.arrowUp}</button>
        <div class="rs-comments rs-comments-panel-content open" id="rs-comments-panel-content"></div>
      </div>
    </div>

    <div class="rs-overlay" id="rs-message-overlay">
      <div class="rs-modal rs-message-modal" role="dialog" aria-modal="true" aria-labelledby="rs-message-title">
        <div class="rs-message-head">
          <div class="rs-message-avatar"><img src="${rsProfileAvatarSrc()}" data-rs-profile-avatar alt=""></div>
          <div class="rs-message-heading">
            <div class="rs-modal-title" id="rs-message-title">Message à Cannelle</div>
            <div class="rs-message-subtitle">${rsEscape(RS_PROFILE.handle)}</div>
          </div>
          <button class="rs-message-close" id="rs-message-close" type="button" aria-label="Fermer">&times;</button>
        </div>
        <div class="rs-message-body">
          <div class="rs-message-thread" id="rs-message-thread" hidden></div>
          <p class="rs-message-waiting" id="rs-message-waiting" hidden></p>
          <label class="rs-message-label" for="rs-message-text">Ton message</label>
          <textarea id="rs-message-text" rows="5" maxlength="500" placeholder="Écris quelque chose à Cannelle..."></textarea>
          <div class="rs-message-note">Selon les réglages de ce profil, vous ne pouvez envoyer qu'un seul message à Cannelle. S’il vous répond, vous recevrez son message directement dans la messagerie du site.</div>
          <div class="rs-message-meta">
            <span>Message privé</span>
            <span class="rs-message-counter" id="rs-message-counter">0/500</span>
          </div>
          <div class="rs-modal-actions">
            <button class="rs-modal-cancel" id="rs-message-cancel">Annuler</button>
            <button class="rs-modal-submit" id="rs-message-send" disabled>Envoyer</button>
          </div>
        </div>
      </div>
    </div>

    <div class="rs-overlay" id="rs-unfollow-overlay">
      <div class="rs-modal" role="alertdialog" aria-modal="true" aria-labelledby="rs-unfollow-title" aria-describedby="rs-unfollow-text">
        <div class="rs-modal-title" id="rs-unfollow-title">Se désabonner de Cannelle ?</div>
        <p id="rs-unfollow-text" style="margin:0 0 18px;color:#6B5142;font-size:.88rem;line-height:1.5;">Ses nouvelles publications n'apparaîtront plus parmi tes abonnements.</p>
        <div id="rs-unfollow-step" style="margin:-7px 0 16px;color:#9A826C;font-size:.7rem;font-weight:800;letter-spacing:.04em;text-transform:uppercase;">Confirmation 1 sur 3</div>
        <div class="rs-modal-actions">
          <button class="rs-modal-cancel" id="rs-unfollow-cancel">Rester abonné(e)</button>
          <button class="rs-modal-submit" id="rs-unfollow-confirm">Oui, continuer</button>
        </div>
      </div>
    </div>

    <div class="rs-overlay" id="rs-report-overlay">
      <div class="rs-modal">
        <div class="rs-modal-title">Signaler ce commentaire</div>
        <div class="rs-report-target" id="rs-report-target"></div>
        <form id="rs-report-form">
          <select id="rs-report-reason" required aria-label="Motif du signalement">
            <option value="">Choisis un motif</option>
            <option value="spam">Spam ou publicité</option>
            <option value="harcelement">Harcèlement ou intimidation</option>
            <option value="haine">Discours haineux</option>
            <option value="violence">Contenu violent ou dangereux</option>
            <option value="faux">Fausse information</option>
            <option value="autre">Autre raison</option>
          </select>
          <textarea id="rs-report-details" rows="3" maxlength="500" placeholder="Explique la raison du signalement si tu le souhaites"></textarea>
          <div class="rs-modal-actions">
            <button class="rs-modal-cancel" id="rs-report-cancel" type="button">Annuler</button>
            <button class="rs-modal-submit" id="rs-report-submit" type="submit">Envoyer le signalement</button>
          </div>
        </form>
      </div>
    </div>

    <div class="rs-overlay" id="rs-notification-overlay">
      <div class="rs-modal rs-notification-modal" role="dialog" aria-modal="true" aria-labelledby="rs-notification-title">
        <div class="rs-notification-head">
          <div class="rs-modal-title" id="rs-notification-title">Notifications</div>
          <button class="rs-mark-read" id="rs-mark-read" type="button">Tout marquer comme lu</button>
        </div>
        <div class="rs-notification-list" id="rs-notification-list"></div>
        <div style="padding:14px 20px;"><button class="rs-modal-cancel" id="rs-notification-close" type="button" style="width:100%;border:0;border-radius:12px;padding:11px;font-family:'Nunito',sans-serif;font-weight:800;cursor:pointer;">Fermer</button></div>
      </div>
    </div>

    <div class="rs-overlay" id="rs-profile-overlay">
      <div class="rs-modal rs-mini-profile" role="dialog" aria-modal="true" aria-labelledby="rs-mini-profile-name">
        <div class="rs-mini-profile-avatar" id="rs-mini-profile-avatar"></div>
        <div class="rs-mini-profile-name" id="rs-mini-profile-name"></div>
        <div class="rs-mini-profile-handle" id="rs-mini-profile-handle"></div>
        <div class="rs-mini-profile-bio" id="rs-mini-profile-bio"></div>
        <div class="rs-mini-profile-stats">
          <div><strong id="rs-mini-profile-followers"></strong><span>Abonnés</span></div>
          <div><strong id="rs-mini-profile-posts"></strong><span>Publications</span></div>
        </div>
        <div class="rs-modal-actions">
          <button class="rs-modal-cancel" id="rs-profile-close" type="button">Fermer</button>
          <button class="rs-modal-submit" id="rs-profile-mention" type="button">Mentionner</button>
        </div>
      </div>
    </div>

    <div class="rs-overlay" id="rs-delete-overlay">
      <div class="rs-modal" role="alertdialog" aria-modal="true" aria-labelledby="rs-delete-title">
        <div class="rs-modal-title" id="rs-delete-title">Supprimer ce commentaire ?</div>
        <p style="margin:0 0 18px;color:#6B5142;font-size:.88rem;line-height:1.5;">Le commentaire et les réponses que vous lui avez ajoutées seront supprimés définitivement.</p>
        <div class="rs-modal-actions">
          <button class="rs-modal-cancel" id="rs-delete-cancel" type="button">Annuler</button>
          <button class="rs-modal-submit" id="rs-delete-confirm" type="button">Supprimer</button>
        </div>
      </div>
    </div>

    <div class="rs-overlay" id="rs-admin-overlay">
      <div class="rs-modal rs-admin-modal" role="dialog" aria-modal="true" aria-labelledby="rs-admin-title">
        <div class="rs-admin-head">
          <div class="rs-modal-title" id="rs-admin-title">Programmer Cannelle</div>
          <button class="rs-admin-close" id="rs-admin-close" type="button" aria-label="Fermer">&times;</button>
        </div>
        <div class="rs-admin-body">
          <p class="rs-admin-intro"><strong>À quoi sert cet espace ?</strong><br>Tu prépares ici les publications de Cannelle. Le calendrier commence uniquement lors de la première ouverture du site final.</p>
          <div class="rs-admin-tabs" role="tablist" aria-label="Sections de la régie">
            <button class="rs-admin-tab active" type="button" data-admin-tab="create">Créer un post</button>
            <button class="rs-admin-tab" type="button" data-admin-tab="calendar">Voir le calendrier</button>
            <button class="rs-admin-tab" type="button" data-admin-tab="settings">Réglages</button>
          </div>

          <section class="rs-admin-section rs-admin-panel" data-admin-panel="settings">
            <h3 class="rs-admin-section-title">Réglages facultatifs</h3>
            <div class="rs-admin-grid">
              <label class="rs-admin-check"><input id="rs-admin-auto-enabled" type="checkbox" disabled> Posts improvisés désactivés pendant la scénarisation</label>
              <div class="rs-admin-field">
                <label for="rs-admin-cadence">Fréquence des posts improvisés</label>
                <select id="rs-admin-cadence" disabled>
                  <option value="calm">Calme</option>
                  <option value="natural">Naturel</option>
                  <option value="active">Très actif</option>
                </select>
              </div>
              <div class="rs-time-test">
                <strong>Test du temps — temporaire</strong>
                <div class="rs-time-status" id="rs-time-status"></div>
                <div class="rs-time-buttons" aria-label="Vitesse du temps">
                  <button class="rs-time-btn" type="button" data-time-scale="1">×1</button>
                  <button class="rs-time-btn" type="button" data-time-scale="2">×2</button>
                  <button class="rs-time-btn" type="button" data-time-scale="3">×3</button>
                  <button class="rs-time-btn" type="button" data-time-scale="4">×4</button>
                </div>
                <div class="rs-time-buttons" aria-label="Avancer dans le temps">
                  <button class="rs-time-btn" type="button" data-time-advance="3600000">+ 1 heure</button>
                  <button class="rs-time-btn" type="button" data-time-advance="86400000">+ 1 jour</button>
                  <button class="rs-time-btn" type="button" data-time-advance="604800000">+ 7 jours</button>
                  <button class="rs-time-btn" type="button" data-time-advance="2592000000">+ 30 jours</button>
                </div>
              </div>
            </div>
            <p class="rs-admin-help">Laisse cette option désactivée pour utiliser seulement les 210 publications déjà préparées. Les likes continuent à évoluer ; les commentaires apparaissent uniquement sur les publications dont le fil a été écrit.</p>
          </section>

          <form class="rs-admin-section rs-admin-panel active" data-admin-panel="create" id="rs-admin-post-form">
            <h3 class="rs-admin-section-title">1. Préparer une publication</h3>
            <div class="rs-admin-grid">
              <div class="rs-admin-field full">
                <label for="rs-admin-text">Texte de Cannelle</label>
                <textarea id="rs-admin-text" rows="4" maxlength="1000" required placeholder="Écris la publication..."></textarea>
              </div>
              <div class="rs-admin-field">
                <label for="rs-admin-type">Format</label>
                <select id="rs-admin-type">
                  <option value="texte">Texte</option>
                  <option value="photo">Photo</option>
                  <option value="video">Vidéo YouTube</option>
                  <option value="sondage">Sondage</option>
                </select>
              </div>
              <div class="rs-admin-field">
                <label for="rs-admin-engagement">Popularité souhaitée</label>
                <select id="rs-admin-engagement">
                  <option value="standard">Normale</option>
                  <option value="question">Beaucoup de discussions</option>
                  <option value="announcement">Annonce importante</option>
                  <option value="quiet">Discrète</option>
                  <option value="viral">Virale exceptionnelle</option>
                </select>
              </div>
              <div class="rs-admin-field full" id="rs-admin-media-field" hidden>
                <label for="rs-admin-media" id="rs-admin-media-label">Fichier</label>
                <input id="rs-admin-media" type="text" placeholder="exemple.png">
                <p class="rs-admin-help" id="rs-admin-media-help"></p>
              </div>
              <div class="rs-admin-field full" id="rs-admin-poll-field" hidden>
                <label for="rs-admin-poll">Réponses du sondage, une par ligne</label>
                <textarea id="rs-admin-poll" rows="3" placeholder="Oui&#10;Non&#10;Je réfléchis"></textarea>
              </div>
              <div class="rs-admin-field">
                <label for="rs-admin-schedule">2. Quand doit-elle apparaître ?</label>
                <select id="rs-admin-schedule">
                  <option value="now">Tout de suite sur cet appareil</option>
                  <option value="absolute">Date et heure précises</option>
                  <option value="first_visit">Un délai après le début du scénario</option>
                </select>
              </div>
              <div class="rs-admin-field" id="rs-admin-absolute-field" hidden>
                <label for="rs-admin-absolute">Date et heure</label>
                <input id="rs-admin-absolute" type="datetime-local">
              </div>
              <div class="rs-admin-field" id="rs-admin-delay-field" hidden>
                <label for="rs-admin-delay">Délai</label>
                <input id="rs-admin-delay" type="number" min="0" step="1" value="1">
              </div>
              <div class="rs-admin-field" id="rs-admin-delay-unit-field" hidden>
                <label for="rs-admin-delay-unit">Unité</label>
                <select id="rs-admin-delay-unit"><option value="minutes">Minutes</option><option value="hours">Heures</option><option value="days">Jours</option></select>
              </div>
              <p class="rs-admin-help" style="grid-column:1/-1;margin:0;">Le « début du scénario » correspond à la toute première ouverture du site final. Avant cette ouverture, aucun post n’est publié.</p>
            </div>
            <button class="rs-admin-submit" type="submit">Ajouter au calendrier</button>
          </form>

          <section class="rs-admin-section rs-admin-panel" data-admin-panel="calendar">
            <h3 class="rs-admin-section-title">Calendrier des publications</h3>
            <input class="rs-admin-search" id="rs-admin-search" type="search" placeholder="Rechercher un texte, une photo, une date…">
            <div class="rs-admin-post-list" id="rs-admin-post-list"></div>
            <div class="rs-modal-actions" style="margin-top:12px;">
              <button class="rs-modal-cancel" id="rs-admin-import-btn" type="button">Importer</button>
              <button class="rs-modal-submit" id="rs-admin-export-btn" type="button">Télécharger ma sauvegarde</button>
            </div>
            <input id="rs-admin-import-file" type="file" accept="application/json,.json" hidden>
            <p class="rs-admin-help">Garde cette sauvegarde : elle permettra d’intégrer définitivement ta programmation lorsque tu demanderas de retirer la régie.</p>
          </section>
        </div>
      </div>
    </div>

    <button class="rs-back-to-top" id="rs-back-to-top" type="button" aria-label="Revenir en haut de la page">${RS_ICONS.arrowUp}</button>
  `;

  function rsFollowerCount() {
    return rsAudienceAt(rsNow()) + (rsState.following ? 1 : 0);
  }

  function rsRenderFollowers() {
    const el = document.getElementById('rs-followers-count');
    if (el) el.textContent = rsFollowerCount().toLocaleString('fr-FR');
    const publications = document.getElementById('rs-publications-count');
    if (publications) publications.textContent = rsAllPosts().length.toLocaleString('fr-FR');
    const publicationsLabel = document.getElementById('rs-publications-label');
    if (publicationsLabel) publicationsLabel.textContent = rsAllPosts().length > 1 ? 'publications' : 'publication';
  }

  function rsRenderFollowBtn() {
    const btn = document.getElementById('rs-follow-btn');
    btn.textContent = rsState.following ? 'Abonné(e)' : "S'abonner";
    btn.classList.toggle('following', rsState.following);
    btn.setAttribute('aria-pressed', String(rsState.following));
  }
  const unfollowOverlay = document.getElementById('rs-unfollow-overlay');
  const unfollowTitle = document.getElementById('rs-unfollow-title');
  const unfollowText = document.getElementById('rs-unfollow-text');
  const unfollowStep = document.getElementById('rs-unfollow-step');
  const unfollowConfirm = document.getElementById('rs-unfollow-confirm');
  let rsUnfollowStage = 0;
  const rsUnfollowConfirmations = [
    {
      title: 'Se désabonner de Cannelle ?',
      text: "Vous êtes sûr(e) ? Ses nouvelles publications ne seront plus signalées dans vos abonnements.",
      action: 'Oui, continuer'
    },
    {
      title: 'Même les prochains dossiers Shelby ?',
      text: "Cannelle préfère vérifier : vous risquez de manquer une rencontre historique, une course ou une urgence nuggets.",
      action: 'Je confirme encore'
    },
    {
      title: 'Dernière confirmation',
      text: "Cannelle a posé une patte sur le bouton « Rester abonné(e) ». Voulez-vous vraiment vous désabonner malgré cet ultime avertissement ?",
      action: 'Oui, me désabonner'
    }
  ];
  function rsRenderUnfollowStage() {
    const confirmation = rsUnfollowConfirmations[rsUnfollowStage];
    unfollowTitle.textContent = confirmation.title;
    unfollowText.textContent = confirmation.text;
    unfollowStep.textContent = 'Confirmation ' + (rsUnfollowStage + 1) + ' sur 3';
    unfollowConfirm.textContent = confirmation.action;
  }
  function rsCloseUnfollow() {
    unfollowOverlay.classList.remove('active');
    rsUnfollowStage = 0;
    rsRenderUnfollowStage();
  }
  document.getElementById('rs-follow-btn').addEventListener('click', () => {
    if (rsState.following) {
      rsUnfollowStage = 0;
      rsRenderUnfollowStage();
      unfollowOverlay.classList.add('active');
      document.getElementById('rs-unfollow-cancel').focus();
      return;
    }
    rsState.following = true;
    rsSaveState();
    rsRenderFollowBtn();
    rsToast('Tu es maintenant abonné(e) à Cannelle.');
  });
  document.getElementById('rs-unfollow-cancel').addEventListener('click', rsCloseUnfollow);
  unfollowConfirm.addEventListener('click', () => {
    if (rsUnfollowStage < rsUnfollowConfirmations.length - 1) {
      rsUnfollowStage++;
      rsRenderUnfollowStage();
      unfollowConfirm.focus();
      return;
    }
    rsState.following = false;
    rsState.notifications = false;
    rsSaveState();
    rsRenderFollowBtn();
    bellBtn.classList.remove('active');
    bellBtn.setAttribute('aria-pressed', 'false');
    bellBtn.title = 'Activer les notifications';
    rsHideLivePostAlert();
    rsCloseUnfollow();
    rsToast('Désabonnement confirmé. Cannelle prend note, dignement… à peu près. Les alertes sont coupées.');
  });
  rsRenderUnfollowStage();
  rsRenderFollowBtn();

  document.getElementById('rs-followers-btn').addEventListener('click', () => {
    rsToast("Le détail des abonnés de Cannelle n'est pas accessible.");
  });

  const bellBtn = document.getElementById('rs-bell-btn');
  const livePostAlert = document.getElementById('rs-live-post-alert');
  const livePostAlertTitle = document.getElementById('rs-live-post-alert-title');
  const livePostAlertText = document.getElementById('rs-live-post-alert-text');
  let rsLivePostAlertKey = null;
  let rsLivePostAlertTimer = null;
  function rsPostNotificationTitle(post) {
    if (post.type === 'video') return 'Nouvelle vidéo de Cannelle';
    if (post.type === 'photo') return 'Nouvelle photo de Cannelle';
    if (post.type === 'sondage') return 'Nouveau sondage de Cannelle';
    return 'Nouvelle publication de Cannelle';
  }
  function rsPostNotificationText(post) {
    const typeLabel = post.type === 'video' ? 'une nouvelle vidéo' : post.type === 'photo' ? 'une nouvelle photo' : post.type === 'sondage' ? 'un nouveau sondage' : 'une nouvelle publication';
    const quote = rsShortPostQuote(post.text, 0);
    return 'Cannelle vient de publier ' + typeLabel + (quote ? ' : « ' + quote + ' »' : '.');
  }
  function rsHideLivePostAlert() {
    livePostAlert.classList.remove('visible');
    if (rsLivePostAlertTimer) clearTimeout(rsLivePostAlertTimer);
    rsLivePostAlertTimer = null;
  }
  function rsShowLivePostAlert(post) {
    window.CannelleUI.enqueue({ key: 'post-' + post.key, discretionary: true, duration: 9000, show: () => rsRenderLivePostAlert(post) });
  }
  function rsRenderLivePostAlert(post) {
    rsLivePostAlertKey = post.key;
    livePostAlertTitle.textContent = rsPostNotificationTitle(post);
    livePostAlertText.textContent = rsShortPostQuote(post.text, 0) || 'Une nouvelle publication vient d’arriver dans le fil.';
    livePostAlert.classList.add('visible');
    if (rsLivePostAlertTimer) clearTimeout(rsLivePostAlertTimer);
    rsLivePostAlertTimer = setTimeout(rsHideLivePostAlert, 8500);
  }
  function rsSendBrowserPostNotification(post) {
    if (window.CannelleUI.preferences.quiet || window.CannelleUI.playing()) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const notification = new Notification(rsPostNotificationTitle(post), {
        body: rsPostNotificationText(post),
        icon: rsProfileAvatarSrc(),
        tag: 'cannelle-post-' + post.key
      });
      notification.onclick = () => {
        window.focus();
        const target = document.getElementById('rs-post-' + post.key);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        notification.close();
      };
    } catch (error) { /* Le centre du site reste toujours disponible. */ }
  }
  async function rsRequestBrowserNotificationPermission() {
    if (!('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    try { return await Notification.requestPermission(); }
    catch (error) { return 'unsupported'; }
  }
  document.getElementById('rs-live-post-alert-close').addEventListener('click', rsHideLivePostAlert);
  document.getElementById('rs-live-post-alert-view').addEventListener('click', () => {
    const target = document.getElementById('rs-post-' + rsLivePostAlertKey);
    rsHideLivePostAlert();
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  bellBtn.classList.toggle('active', rsState.notifications);
  bellBtn.setAttribute('aria-pressed', String(rsState.notifications));
  bellBtn.title = rsState.notifications ? 'Désactiver les notifications' : 'Activer les notifications';
  bellBtn.addEventListener('click', async () => {
    rsState.notifications = !rsState.notifications;
    rsSaveState();
    bellBtn.classList.toggle('active', rsState.notifications);
    bellBtn.setAttribute('aria-pressed', String(rsState.notifications));
    bellBtn.title = rsState.notifications ? 'Désactiver les notifications' : 'Activer les notifications';
    if (rsState.notifications) {
      rsAllPosts().forEach(post => { rsState.notifiedPosts[post.key] = true; });
      rsSaveState();
      bellBtn.classList.remove('ringing');
      void bellBtn.offsetWidth;
      bellBtn.classList.add('ringing');
      const permission = await rsRequestBrowserNotificationPermission();
      rsToast(permission === 'granted'
        ? 'Notifications activées sur le site et dans le navigateur.'
        : 'Notifications activées dans le site.');
      return;
    }
    rsHideLivePostAlert();
    rsToast('Notifications désactivées');
  });
  bellBtn.addEventListener('animationend', () => bellBtn.classList.remove('ringing'));

  const msgOverlay = document.getElementById('rs-message-overlay');
  const msgText = document.getElementById('rs-message-text');
  const msgSend = document.getElementById('rs-message-send');
  const msgCounter = document.getElementById('rs-message-counter');
  const msgThread = document.getElementById('rs-message-thread');
  const msgWaiting = document.getElementById('rs-message-waiting');
  function rsCloseMessage() { msgOverlay.classList.remove('active'); }
  function rsUpdateMessage() {
    const length = msgText.value.length;
    msgCounter.textContent = length + '/500';
    msgCounter.classList.toggle('limit', length >= 480);
    msgSend.disabled = !msgText.value.trim();
  }
  function rsOpenMessageModal() {
    const sent = !!rsState.messageSent;
    msgThread.hidden = !sent;
    msgWaiting.hidden = !sent;
    document.querySelector('.rs-message-label').hidden = sent;
    msgText.hidden = sent;
    document.querySelector('.rs-message-note').hidden = sent;
    document.querySelector('.rs-message-meta').hidden = sent;
    msgSend.hidden = sent;
    document.getElementById('rs-message-cancel').textContent = sent ? 'Fermer' : 'Annuler';
    if (sent) {
      const replyVisible = rsState.messageReplyText && rsState.messageReplyAt && new Date(rsState.messageReplyAt).getTime() <= rsNow();
      msgThread.innerHTML = `<div class="rs-message-bubble mine">${rsEscape(rsState.sentMessageText || 'Message envoyé')}</div>${replyVisible ? `<div class="rs-message-bubble theirs"><strong>Cannelle</strong><br>${rsEscape(rsState.messageReplyText)}</div>` : ''}`;
      msgWaiting.textContent = replyVisible
        ? 'Vous ne pouvez envoyer qu’un seul message selon les réglages de ce profil.'
        : 'Message envoyé. Cannelle reçoit beaucoup de messages : une réponse n’est pas garantie. Vous ne pouvez pas envoyer de second message.';
    }
    msgOverlay.classList.add('active');
    if (!sent) setTimeout(() => msgText.focus(), 0);
  }
  document.getElementById('rs-message-btn').addEventListener('click', rsOpenMessageModal);
  document.getElementById('rs-message-cancel').addEventListener('click', rsCloseMessage);
  document.getElementById('rs-message-close').addEventListener('click', rsCloseMessage);
  msgText.addEventListener('input', rsUpdateMessage);
  document.getElementById('rs-message-send').addEventListener('click', () => {
    const text = msgText.value.trim();
    if (!text) return;
    rsState.messageSent = true;
    rsState.sentMessageText = text;
    rsState.messageSentAt = new Date(rsNow()).toISOString();
    const receivesReply = rsSeededUnit(text, String(Math.floor(rsState.firstVisitAt / 86400000))) < 0.32;
    if (receivesReply) {
      const replyDelayHours = 12 + rsSeededUnit(text, 'reply-delay') * 84;
      rsState.messageReplyAt = new Date(rsNow() + replyDelayHours * 3600000).toISOString();
      const replies = [
        'Merci pour ton message. Je l’ai bien lu entre deux siestes.',
        'Merci, ça me fait plaisir. J’étais occupé à surveiller le quartier.',
        'Message reçu. Je transmets ça à mon équipe après les nuggets.',
        'Merci beaucoup. Je réponds vite avant de retourner sous la couette.'
      ];
      rsState.messageReplyText = replies[rsHashInt(text) % replies.length];
      rsState.messageReplyNotified = false;
    }
    rsSaveState();
    msgText.value = '';
    rsUpdateMessage();
    rsCloseMessage();
    rsToast('Message envoyé à Cannelle.');
  });
  rsUpdateMessage();

  const adminOverlay = document.getElementById('rs-admin-overlay');
  const adminType = document.getElementById('rs-admin-type');
  const adminSchedule = document.getElementById('rs-admin-schedule');
  const adminAutoEnabled = document.getElementById('rs-admin-auto-enabled');
  const adminCadence = document.getElementById('rs-admin-cadence');
  const adminSearch = document.getElementById('rs-admin-search');
  let rsAdminEditingKey = null;

  function rsRenderTimeTest() {
    const status = document.getElementById('rs-time-status');
    if (!status) return;
    const simulatedDate = new Date(rsNow());
    status.textContent = 'Date simulée : ' + simulatedDate.toLocaleString('fr-FR') + ' · vitesse ×' + rsState.simulatorSettings.timeScale;
    document.querySelectorAll('[data-time-scale]').forEach(button => {
      button.classList.toggle('active', Number(button.dataset.timeScale) === Number(rsState.simulatorSettings.timeScale));
    });
  }

  function rsRefreshAfterTimeChange(message) {
    rsProcessAutomaticPosts();
    rsProcessCommunityActivity();
    rsProcessPostNotifications();
    rsProcessMessageReply();
    rsRenderFeed();
    rsRenderFollowers();
    rsRenderAdminPosts();
    rsRenderTimeTest();
    rsToast(message);
  }

  function rsShowAdminPanel(name) {
    document.querySelectorAll('[data-admin-tab]').forEach(button => button.classList.toggle('active', button.dataset.adminTab === name));
    document.querySelectorAll('[data-admin-panel]').forEach(panel => panel.classList.toggle('active', panel.dataset.adminPanel === name));
  }
  document.querySelectorAll('[data-admin-tab]').forEach(button => {
    button.addEventListener('click', () => {
      rsShowAdminPanel(button.dataset.adminTab);
      if (button.dataset.adminTab === 'calendar') rsRenderAdminPosts();
    });
  });

  function rsUpdateAdminFields() {
    const type = adminType.value;
    const mediaField = document.getElementById('rs-admin-media-field');
    const pollField = document.getElementById('rs-admin-poll-field');
    mediaField.hidden = type !== 'photo' && type !== 'video';
    pollField.hidden = type !== 'sondage';
    if (type === 'photo') {
      document.getElementById('rs-admin-media-label').textContent = "Nom du fichier de l'image";
      document.getElementById('rs-admin-media-help').textContent = 'Place l’image dans images/reseau/, puis indique seulement son nom ici.';
      document.getElementById('rs-admin-media').placeholder = 'photo-cannelle.png';
    } else if (type === 'video') {
      document.getElementById('rs-admin-media-label').textContent = 'Lien ou identifiant YouTube';
      document.getElementById('rs-admin-media-help').textContent = 'Tu peux coller le lien YouTube complet ou seulement son identifiant.';
      document.getElementById('rs-admin-media').placeholder = 'https://youtu.be/...';
    }
    const schedule = adminSchedule.value;
    document.getElementById('rs-admin-absolute-field').hidden = schedule !== 'absolute';
    document.getElementById('rs-admin-delay-field').hidden = schedule !== 'first_visit';
    document.getElementById('rs-admin-delay-unit-field').hidden = schedule !== 'first_visit';
  }

  function rsAdminDateLabel(iso) {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  function rsAdminScheduleLabel(post) {
    if (!post.schedule) return 'Publiée immédiatement';
    if (post.schedule.mode === 'annual_cycle') return 'Autour du 28 août';
    if (post.schedule.mode === 'absolute') return 'Le ' + rsAdminDateLabel(post.schedule.at);
    const minutes = Number(post.schedule.delayMinutes || 0);
    const hours = Number(post.schedule.delayHours || 0);
    const days = Number(post.schedule.delayDays || 0);
    if (!minutes && !hours && !days) return 'Au lancement du scénario';
    if (days) return days + ' jour' + (days > 1 ? 's' : '') + ' après le lancement';
    if (hours) return Math.round(hours) + ' heure' + (Math.round(hours) > 1 ? 's' : '') + ' après le lancement';
    return minutes + ' minute' + (minutes > 1 ? 's' : '') + ' après le lancement';
  }

  function rsRenderAdminPosts() {
    const list = document.getElementById('rs-admin-post-list');
    const editorial = RS_SCHEDULED_POSTS.map(post => Object.assign({}, post, rsState.editorialOverrides[post.key] || {}));
    let posts = editorial.concat(rsState.customPosts).filter(post => post.enabled !== false)
      .map(post => Object.assign({}, post, { resolvedDate: rsResolvePostDate(post).toISOString() }))
      .sort((a, b) => new Date(a.resolvedDate) - new Date(b.resolvedDate));
    const query = (adminSearch.value || '').trim().toLowerCase();
    if (query) posts = posts.filter(post => (post.text + ' ' + post.type + ' ' + rsAdminScheduleLabel(post)).toLowerCase().includes(query));
    list.innerHTML = posts.length ? posts.map(post => {
      const isPublished = new Date(post.resolvedDate).getTime() <= rsNow();
      const format = post.type === 'texte' ? 'Texte' : post.type === 'photo' ? 'Photo' : post.type === 'video' ? 'Vidéo' : 'Sondage';
      return `<div class="rs-admin-post-item">
        <div class="rs-admin-post-copy"><strong>${rsEscape(post.text)}</strong><span>${format} · ${rsEscape(rsAdminScheduleLabel(post))}${isPublished ? ' · déjà visible' : ''}</span></div>
        <div class="rs-admin-item-actions"><button class="rs-admin-edit" type="button" data-admin-edit="${post.key}">Modifier</button><button class="rs-admin-delete" type="button" data-admin-delete="${post.key}">Supprimer</button></div>
      </div>`;
    }).join('') : '<div class="rs-admin-empty">Aucune publication ne correspond à cette recherche.</div>';
    list.querySelectorAll('[data-admin-delete]').forEach(button => {
      button.addEventListener('click', () => {
        const key = button.dataset.adminDelete;
        if (key.indexOf('cannelle-an-1-') === 0) {
          rsState.editorialOverrides[key] = Object.assign({}, rsState.editorialOverrides[key], { enabled: false });
        } else {
          rsState.customPosts = rsState.customPosts.filter(post => post.key !== key);
        }
        delete rsState.myComments[key];
        delete rsState.nextCommentAt[key];
        Object.keys(rsState.liveEngagement).forEach(id => { if (id.indexOf(key) !== -1) delete rsState.liveEngagement[id]; });
        rsSaveState();
        rsRenderAdminPosts();
        rsRenderFeed();
        rsRenderFollowers();
        rsToast('Publication supprimée de la programmation.');
      });
    });
    list.querySelectorAll('[data-admin-edit]').forEach(button => {
      button.addEventListener('click', () => rsBeginAdminEdit(button.dataset.adminEdit));
    });
  }

  function rsBeginAdminEdit(key) {
    const original = RS_SCHEDULED_POSTS.find(item => item.key === key);
    const post = original
      ? Object.assign({}, original, rsState.editorialOverrides[key] || {})
      : rsState.customPosts.find(item => item.key === key);
    if (!post) return;
    rsAdminEditingKey = key;
    document.getElementById('rs-admin-text').value = post.text || '';
    adminType.value = post.type || 'texte';
    document.getElementById('rs-admin-engagement').value = post.engagementType || 'standard';
    document.getElementById('rs-admin-media').value = post.type === 'photo' ? (post.img || '') : post.type === 'video' ? (post.videoId || '') : '';
    document.getElementById('rs-admin-poll').value = post.poll && post.poll.options ? post.poll.options.map(option => option.label).join('\n') : '';
    if (post.schedule && post.schedule.mode === 'first_visit') {
      adminSchedule.value = 'first_visit';
      const unit = post.schedule.delayDays != null ? 'days' : post.schedule.delayHours != null ? 'hours' : 'minutes';
      document.getElementById('rs-admin-delay-unit').value = unit;
      document.getElementById('rs-admin-delay').value = unit === 'days' ? (post.schedule.delayDays || 0) : unit === 'hours' ? (post.schedule.delayHours || 0) : (post.schedule.delayMinutes || 0);
    } else if (post.schedule && post.schedule.mode === 'absolute') {
      adminSchedule.value = 'absolute';
      const date = new Date(post.schedule.at);
      const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
      document.getElementById('rs-admin-absolute').value = localDate.toISOString().slice(0, 16);
    } else if (post.schedule && post.schedule.mode === 'annual_cycle') {
      adminSchedule.value = 'absolute';
      const date = rsResolvePostDate(post);
      const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
      document.getElementById('rs-admin-absolute').value = localDate.toISOString().slice(0, 16);
    } else {
      adminSchedule.value = 'now';
    }
    document.querySelector('#rs-admin-post-form .rs-admin-submit').textContent = 'Mettre à jour la publication';
    rsUpdateAdminFields();
    rsShowAdminPanel('create');
    document.getElementById('rs-admin-text').focus();
  }

  function rsOpenAdmin() {
    adminAutoEnabled.checked = rsState.simulatorSettings.autoEnabled;
    adminCadence.value = rsState.simulatorSettings.cadence;
    rsUpdateAdminFields();
    rsRenderAdminPosts();
    rsRenderTimeTest();
    adminOverlay.classList.add('active');
  }
  // Point d'entrée unique : ce panneau n'a plus son propre bouton, il
  // s'ouvre désormais depuis le mode créateur (onglet Réseau, voir creator.js).
  window.cannelleOpenReseauAdmin = rsOpenAdmin;

  document.getElementById('rs-admin-close').addEventListener('click', () => adminOverlay.classList.remove('active'));
  adminType.addEventListener('change', rsUpdateAdminFields);
  adminSchedule.addEventListener('change', rsUpdateAdminFields);
  adminSearch.addEventListener('input', rsRenderAdminPosts);
  adminAutoEnabled.addEventListener('change', () => {
    rsState.simulatorSettings.autoEnabled = adminAutoEnabled.checked;
    rsState.autoSchedule = null;
    rsSaveState();
    rsToast(adminAutoEnabled.checked ? 'Publications automatiques activées.' : 'Publications automatiques mises en pause.');
  });
  adminCadence.addEventListener('change', () => {
    rsState.simulatorSettings.cadence = adminCadence.value;
    rsState.autoSchedule = null;
    rsSaveState();
    rsToast('Rythme du simulateur mis à jour.');
  });
  document.querySelectorAll('[data-time-scale]').forEach(button => {
    button.addEventListener('click', () => {
      const scale = Number(button.dataset.timeScale);
      rsSetTimeScale(scale);
      rsRefreshAfterTimeChange('Vitesse du temps réglée sur ×' + scale + '.');
    });
  });
  document.querySelectorAll('[data-time-advance]').forEach(button => {
    button.addEventListener('click', () => {
      const milliseconds = Number(button.dataset.timeAdvance);
      rsAdvanceTestTime(milliseconds);
      const label = milliseconds === 3600000 ? '1 heure' : milliseconds === 86400000 ? '1 jour' : milliseconds === 604800000 ? '7 jours' : '30 jours';
      rsRefreshAfterTimeChange('Le scénario avance de ' + label + '.');
    });
  });

  document.getElementById('rs-admin-post-form').addEventListener('submit', event => {
    event.preventDefault();
    const text = document.getElementById('rs-admin-text').value.trim();
    const type = adminType.value;
    const scheduleMode = adminSchedule.value;
    if (!text) return;
    let publishAt = rsNow();
    let scheduleConfig = null;
    if (scheduleMode === 'absolute') {
      const value = document.getElementById('rs-admin-absolute').value;
      if (!value || Number.isNaN(new Date(value).getTime())) {
        rsToast('Choisis une date et une heure valides.');
        return;
      }
      publishAt = new Date(value).getTime();
      scheduleConfig = { mode: 'absolute', at: new Date(publishAt).toISOString() };
    } else if (scheduleMode === 'first_visit') {
      const delay = Math.max(0, Number(document.getElementById('rs-admin-delay').value) || 0);
      const unit = document.getElementById('rs-admin-delay-unit').value;
      const unitMs = unit === 'days' ? 86400000 : unit === 'hours' ? 3600000 : 60000;
      publishAt = rsState.firstVisitAt + delay * unitMs;
      scheduleConfig = { mode: 'first_visit' };
      scheduleConfig[unit === 'days' ? 'delayDays' : unit === 'hours' ? 'delayHours' : 'delayMinutes'] = delay;
    }
    const media = document.getElementById('rs-admin-media').value.trim();
    const post = {
      key: rsAdminEditingKey || ('custom-' + Date.now() + '-' + Math.round(Math.random() * 9999)),
      type: type,
      date: new Date(publishAt).toISOString(),
      text: text,
      engagementType: document.getElementById('rs-admin-engagement').value,
      baseLikes: 0,
      comments: []
    };
    if (scheduleConfig) post.schedule = scheduleConfig;
    if (type === 'photo') {
      if (!media) { rsToast("Indique le nom du fichier de l’image."); return; }
      post.img = media.replace(/^.*images\/reseau\//, '').replace(/^.*[\\/]/, '').replace(/[^A-Za-z0-9._-]/g, '');
      if (!post.img) { rsToast("Le nom du fichier image n’est pas valide."); return; }
    }
    if (type === 'video') {
      if (!media) { rsToast('Indique le lien ou l’identifiant YouTube.'); return; }
      const match = media.match(/(?:youtu\.be\/|v=|embed\/)([A-Za-z0-9_-]{6,})/);
      post.videoId = match ? match[1] : media;
    }
    if (type === 'sondage') {
      const options = document.getElementById('rs-admin-poll').value.split(/\n+/).map(value => value.trim()).filter(Boolean);
      if (options.length < 2) { rsToast('Ajoute au moins deux réponses au sondage.'); return; }
      post.poll = { options: options.slice(0, 6).map((label, optionIndex) => ({
        label: label,
        targetVotes: 160 + (rsHashInt(post.key + ':poll:' + optionIndex) % 940)
      })) };
    }
    const editorialIndex = RS_SCHEDULED_POSTS.findIndex(item => item.key === post.key);
    const originalEditorial = editorialIndex >= 0 ? RS_SCHEDULED_POSTS[editorialIndex] : null;
    post.topic = rsCommentTopic(Object.assign({}, originalEditorial || {}, post));
    post.plannedComments = rsBuildPostCommentPlan(Object.assign({}, originalEditorial || {}, post), editorialIndex >= 0 ? editorialIndex : (rsHashInt(post.key) % 1000));
    post.commentPlanVersion = 18;
    if (rsAdminEditingKey) {
      // Une légende modifiée reçoit son propre scénario : les anciens messages
      // automatiques hors contexte disparaissent, les commentaires du visiteur restent.
      rsState.myComments[post.key] = (rsState.myComments[post.key] || []).filter(comment => comment.mine !== false);
      delete rsState.nextCommentAt[post.key];
      if (rsAdminEditingKey.indexOf('cannelle-an-1-') === 0) {
        rsState.editorialOverrides[rsAdminEditingKey] = post;
      } else {
        const index = rsState.customPosts.findIndex(item => item.key === rsAdminEditingKey);
        if (index !== -1) rsState.customPosts[index] = post;
      }
    } else {
      rsState.customPosts.push(post);
    }
    rsSaveState();
    const wasEditing = !!rsAdminEditingKey;
    rsAdminEditingKey = null;
    event.currentTarget.reset();
    document.querySelector('#rs-admin-post-form .rs-admin-submit').textContent = 'Ajouter au calendrier';
    adminAutoEnabled.checked = rsState.simulatorSettings.autoEnabled;
    adminCadence.value = rsState.simulatorSettings.cadence;
    rsUpdateAdminFields();
    rsRenderAdminPosts();
    rsRenderFeed();
    rsRenderFollowers();
    rsShowAdminPanel('calendar');
    rsToast(wasEditing ? 'Publication mise à jour.' : publishAt <= rsNow() ? 'Publication mise en ligne.' : 'Publication programmée.');
  });
  document.getElementById('rs-admin-export-btn').addEventListener('click', () => {
    const payload = {
      format: 'cannelle-regie-v1',
      exportedAt: new Date().toISOString(),
      simulatorSettings: rsState.simulatorSettings,
      customPosts: rsState.customPosts,
      editorialOverrides: rsState.editorialOverrides
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'programmation-cannelle.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    rsToast('Sauvegarde de la régie téléchargée.');
  });
  const adminImportFile = document.getElementById('rs-admin-import-file');
  document.getElementById('rs-admin-import-btn').addEventListener('click', () => adminImportFile.click());
  adminImportFile.addEventListener('change', async () => {
    const file = adminImportFile.files && adminImportFile.files[0];
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (payload.format !== 'cannelle-regie-v1' || !Array.isArray(payload.customPosts)) throw new Error('format');
      const validPosts = payload.customPosts.filter(post => post && /^[A-Za-z0-9_-]+$/.test(post.key) && post.text && post.date && ['texte', 'photo', 'video', 'sondage'].includes(post.type) && !Number.isNaN(new Date(post.date).getTime()));
      rsState.customPosts = validPosts.slice(0, 500).map(post => {
        const prepared = Object.assign({}, post);
        prepared.topic = rsCommentTopic(prepared);
        prepared.plannedComments = rsBuildPostCommentPlan(prepared, rsHashInt(prepared.key) % 1000);
        prepared.commentPlanVersion = 18;
        return prepared;
      });
      if (payload.editorialOverrides && typeof payload.editorialOverrides === 'object' && !Array.isArray(payload.editorialOverrides)) {
        rsState.editorialOverrides = {};
        Object.keys(payload.editorialOverrides).forEach(key => {
          const post = payload.editorialOverrides[key];
          if (/^cannelle-an-1-\d{3}$/.test(key) && post && (post.enabled === false || (post.text && ['texte', 'photo', 'video', 'sondage'].includes(post.type)))) {
            const original = RS_SCHEDULED_POSTS.find(item => item.key === key) || {};
            const prepared = Object.assign({}, original, post);
            if (prepared.enabled !== false) {
              prepared.topic = rsCommentTopic(prepared);
              prepared.plannedComments = rsBuildPostCommentPlan(prepared, rsHashInt(key) % 1000);
              prepared.commentPlanVersion = 18;
            }
            rsState.editorialOverrides[key] = prepared;
          }
        });
      }
      if (payload.simulatorSettings) {
        rsState.simulatorSettings.autoEnabled = payload.simulatorSettings.autoEnabled !== false;
        rsState.simulatorSettings.cadence = ['calm', 'natural', 'active'].includes(payload.simulatorSettings.cadence) ? payload.simulatorSettings.cadence : 'natural';
      }
      rsState.autoSchedule = null;
      rsSaveState();
      adminAutoEnabled.checked = rsState.simulatorSettings.autoEnabled;
      adminCadence.value = rsState.simulatorSettings.cadence;
      rsRenderAdminPosts();
      rsRenderFeed();
      rsRenderFollowers();
      rsToast('Programmation importée.');
    } catch (error) {
      rsToast('Ce fichier de programmation n’est pas valide.');
    }
    adminImportFile.value = '';
  });
  rsUpdateAdminFields();

  const notificationOverlay = document.getElementById('rs-notification-overlay');
  const notificationList = document.getElementById('rs-notification-list');
  const notificationBadge = document.getElementById('rs-notification-badge');
  function rsRenderNotifications() {
    const unread = rsState.activityNotifications.filter(item => !item.read).length;
    notificationBadge.textContent = unread ? String(unread) : '';
    notificationList.innerHTML = rsState.activityNotifications.length
      ? rsState.activityNotifications.map(item => `
        <button class="rs-notification-item ${item.read ? '' : 'unread'}" type="button" data-notification-id="${item.id}">
          <span class="rs-notification-icon">${item.type === 'like' ? RS_ICONS.heart : item.type === 'post' ? RS_ICONS.bell : item.type === 'message' ? RS_ICONS.mail : RS_ICONS.comment}</span>
          <span class="rs-notification-copy">${rsEscape(item.text)}<span class="rs-notification-time">${rsTimeAgo(item.createdAt)}</span></span>
        </button>`).join('')
      : '<div class="rs-notification-empty">Aucune notification pour le moment.</div>';
    notificationList.querySelectorAll('[data-notification-id]').forEach(button => {
      button.addEventListener('click', () => {
        const item = rsState.activityNotifications.find(entry => entry.id === button.dataset.notificationId);
        if (!item) return;
        item.read = true;
        rsSaveState();
        rsRenderNotifications();
        notificationOverlay.classList.remove('active');
        if (item.type === 'message') {
          rsOpenMessageModal();
          return;
        }
        const post = document.getElementById('rs-post-' + item.postKey);
        if (item.type !== 'post') {
          rsOpenOnlyComments(item.postKey);
        } else if (post) {
          post.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }
  function rsAddNotification(type, text, postKey) {
    rsState.activityNotifications.unshift({
      id: 'notification-' + Date.now() + '-' + Math.round(Math.random() * 9999),
      type: type,
      text: text,
      postKey: postKey,
      read: false,
      createdAt: new Date(rsNow()).toISOString()
    });
    rsState.activityNotifications = rsState.activityNotifications.slice(0, 50);
    rsSaveState();
    rsRenderNotifications();
  }
  function rsProcessPostNotifications() {
    if (!rsState.notifications) return false;
    let changed = false;
    const newlyPublished = [];
    // Le fil est trié du plus récent au plus ancien. On traite les nouveautés
    // dans l'ordre chronologique afin que la plus récente reste en tête du centre.
    rsAllPosts().slice().reverse().forEach(post => {
      if (rsState.notifiedPosts[post.key]) return;
      rsState.notifiedPosts[post.key] = true;
      changed = true;
      if (new Date(post.date).getTime() > rsState.firstVisitAt + 60000) {
        newlyPublished.push(post);
        rsAddNotification('post', rsPostNotificationText(post), post.key);
        rsSendBrowserPostNotification(post);
      }
    });
    if (newlyPublished.length) rsShowLivePostAlert(newlyPublished[newlyPublished.length - 1]);
    if (changed) rsSaveState();
    return changed;
  }
  function rsProcessMessageReply() {
    if (!rsState.messageSent || !rsState.messageReplyAt || rsState.messageReplyNotified) return false;
    if (new Date(rsState.messageReplyAt).getTime() > rsNow()) return false;
    rsState.messageReplyNotified = true;
    rsAddNotification('message', 'Cannelle vous a répondu dans la messagerie.', '');
    return true;
  }
  function rsScheduleCommentActivity(postKey, commentId, isReply) {
    // Les autres profils peuvent aimer les messages du visiteur, mais ne lui
    // répondent jamais automatiquement. Les cœurs suivent désormais une courbe.
    const comment = (rsState.myComments[postKey] || []).find(item => item.id === commentId);
    const post = rsAllPosts().find(item => item.key === postKey);
    if (!comment || !post) return;
    comment.mine = true;
    if (!comment.engagement || comment.engagement.targetLikes == null) {
      comment.engagement = rsOwnCommentEngagement(post, commentId, comment.text, !!isReply);
    }
    if (!Number.isFinite(Number(comment.receivedLikeCount))) comment.receivedLikeCount = 0;
    rsSaveState();
  }
  document.getElementById('rs-notification-btn').addEventListener('click', () => {
    rsRenderNotifications();
    notificationOverlay.classList.add('active');
  });
  document.getElementById('rs-notification-close').addEventListener('click', () => notificationOverlay.classList.remove('active'));
  document.getElementById('rs-mark-read').addEventListener('click', () => {
    rsState.activityNotifications.forEach(item => { item.read = true; });
    rsSaveState();
    rsRenderNotifications();
  });
  rsRenderNotifications();

  const profileOverlay = document.getElementById('rs-profile-overlay');
  let rsActiveProfile = null;
  let rsActiveProfilePost = null;
  function rsOpenMiniProfile(index, postKey) {
    const profile = rsCommenter(index);
    rsActiveProfile = profile;
    rsActiveProfilePost = postKey;
    const avatar = document.getElementById('rs-mini-profile-avatar');
    avatar.textContent = profile.initials;
    avatar.style.background = profile.color;
    document.getElementById('rs-mini-profile-name').textContent = profile.name;
    document.getElementById('rs-mini-profile-handle').textContent = profile.handle;
    document.getElementById('rs-mini-profile-bio').textContent = profile.bio || '';
    document.getElementById('rs-mini-profile-followers').textContent = profile.followers.toLocaleString('fr-FR');
    document.getElementById('rs-mini-profile-posts').textContent = profile.posts.toLocaleString('fr-FR');
    profileOverlay.classList.add('active');
  }
  document.getElementById('rs-profile-close').addEventListener('click', () => profileOverlay.classList.remove('active'));
  document.getElementById('rs-profile-mention').addEventListener('click', () => {
    if (!rsActiveProfile || !rsActiveProfilePost) return;
    rsOpenOnlyComments(rsActiveProfilePost);
    const input = document.querySelector(`[data-comment-input="${rsActiveProfilePost}"]`);
    if (input) {
      const spacer = input.value && !/\s$/.test(input.value) ? ' ' : '';
      input.value += spacer + rsActiveProfile.handle + ' ';
      input.focus();
    }
    profileOverlay.classList.remove('active');
  });

  const deleteOverlay = document.getElementById('rs-delete-overlay');
  let rsDeleteTarget = null;
  document.getElementById('rs-delete-cancel').addEventListener('click', () => {
    rsDeleteTarget = null;
    deleteOverlay.classList.remove('active');
  });
  document.getElementById('rs-delete-confirm').addEventListener('click', () => {
    if (!rsDeleteTarget) return;
    const postKey = rsDeleteTarget.postKey;
    const rootId = postKey + '-' + rsDeleteTarget.commentId;
    const idsToDelete = new Set([rootId]);
    let foundChild = true;
    while (foundChild) {
      foundChild = false;
      (rsState.myComments[postKey] || []).forEach(comment => {
        const fullId = postKey + '-' + comment.id;
        if (comment.parentId && idsToDelete.has(comment.parentId) && !idsToDelete.has(fullId)) {
          idsToDelete.add(fullId);
          foundChild = true;
        }
      });
    }
    rsState.myComments[postKey] = (rsState.myComments[postKey] || []).filter(comment => !idsToDelete.has(postKey + '-' + comment.id));
    rsSaveState();
    deleteOverlay.classList.remove('active');
    rsDeleteTarget = null;
    rsRefreshCommentsSection(postKey);
    rsRefreshPostCommentCount(postKey);
    rsToast('Commentaire supprimé.');
  });

  const reportOverlay = document.getElementById('rs-report-overlay');
  let rsReportTargetId = null;
  document.getElementById('rs-report-cancel').addEventListener('click', () => reportOverlay.classList.remove('active'));
  document.getElementById('rs-report-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const reason = document.getElementById('rs-report-reason').value;
    if (!reason) { document.getElementById('rs-report-reason').focus(); return; }
    if (rsReportTargetId) rsState.reportedComments[rsReportTargetId] = true;
    rsSaveState();
    document.getElementById('rs-report-reason').value = '';
    document.getElementById('rs-report-details').value = '';
    document.getElementById('rs-report-target').textContent = '';
    reportOverlay.classList.remove('active');
    rsReportTargetId = null;
    rsToast('Votre signalement a bien été pris en compte.');
  });
  function rsOpenReport(event) {
    const commentId = event.currentTarget.dataset.commentReport;
    if (rsState.reportedComments[commentId]) {
      rsToast('Vous avez déjà signalé ce commentaire.');
      return;
    }
    const comment = event.currentTarget.closest('.rs-comment');
    const bubble = comment && comment.querySelector('.rs-comment-bubble');
    rsReportTargetId = commentId;
    document.getElementById('rs-report-target').textContent = bubble ? bubble.textContent.trim() : '';
    reportOverlay.classList.add('active');
    setTimeout(() => document.getElementById('rs-report-reason').focus(), 0);
  }

  [msgOverlay, unfollowOverlay, reportOverlay, notificationOverlay, profileOverlay, deleteOverlay, adminOverlay].forEach((overlay) => {
    overlay.addEventListener('click', (event) => {
      if (event.target !== overlay) return;
      if (overlay === unfollowOverlay) rsCloseUnfollow();
      else overlay.classList.remove('active');
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    [msgOverlay, reportOverlay, notificationOverlay, profileOverlay, deleteOverlay, adminOverlay].forEach((overlay) => overlay.classList.remove('active'));
    rsCloseUnfollow();
  });

  /* ============================================================
     8. RENDU D'UNE PUBLICATION, le moteur unique mentionné plus haut.
     ============================================================ */

  function rsPollOptionVoteCount(post, option, optionIndex) {
    const ageHours = Math.max(0, (rsNow() - new Date(post.date).getTime()) / 3600000);
    const performance = rsPerformanceForPost(post);
    const fallbackTarget = Math.max(40, Math.round(performance.finalLikes * (0.14 + rsSeededUnit(post.key, 'poll-share-' + optionIndex) * 0.22)));
    const target = Number(option.targetVotes != null ? option.targetVotes : (option.votes || fallbackTarget));
    const likeProgress = rsEngagementCurve(ageHours, 'like', performance.archetype);
    const discussionProgress = rsEngagementCurve(ageHours, 'comment', 'question');
    const progress = Math.min(1, likeProgress * 0.68 + discussionProgress * 0.32);
    const visitorVote = rsState.likedComments['poll-' + post.key] === optionIndex ? 1 : 0;
    return Math.max(0, Math.floor(target * progress)) + visitorVote;
  }

  function rsMediaHtml(post) {
    if (post.type === 'photo' && post.img) {
      return `<div class="rs-post-media"><img src="${rsEscape(RS_IMG_DIR + post.img)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('rs-awaiting-media')"><div class="rs-media-placeholder">Photo à ajouter : ${rsEscape(post.imageBrief || post.img)}</div></div>`;
    }
    if (post.type === 'video' && post.videoId) {
      return `<div class="rs-post-video"><iframe src="https://www.youtube.com/embed/${rsEscape(post.videoId)}" title="Vidéo" allowfullscreen loading="lazy"></iframe></div>`;
    }
    if (post.type === 'video') {
      return `<div class="rs-video-placeholder">Vidéo à ajouter : ${rsEscape(post.videoBrief || 'remplacer videoId dans la publication')}</div>`;
    }
    if (post.type === 'sondage' && post.poll) {
      const liveVotes = post.poll.options.map((option, index) => rsPollOptionVoteCount(post, option, index));
      const totalVotes = liveVotes.reduce((sum, votes) => sum + votes, 0) || 1;
      const votedKey = 'poll-' + post.key;
      const votedIndex = rsState.likedComments[votedKey];
      return `<div class="rs-poll" data-poll="${post.key}">${post.poll.options.map((o, i) => {
        const pct = Math.round(liveVotes[i] / totalVotes * 100);
        const voted = votedIndex === i;
        return `<div class="rs-poll-option ${voted ? 'voted' : ''} ${votedIndex !== undefined ? 'disabled' : ''}" data-poll-option="${i}">
          <div class="rs-poll-fill" style="width:${votedIndex !== undefined ? pct : 0}%;"></div>
          <div class="rs-poll-option-label"><span>${rsEscape(o.label)}</span><span class="rs-poll-option-pct">${votedIndex !== undefined ? pct + '%' : ''}</span></div>
        </div>`;
      }).join('')}</div>`;
    }
    return '';
  }

  function rsMyComments(postKey) {
    return (rsState.myComments[postKey] || []).map((comment, index) => {
      if (typeof comment === 'string') {
        return { id: 'legacy-' + index, parentId: null, text: comment, mine: true, baseLikes: 0, growthPerHour: 0 };
      }
      return Object.assign({ parentId: null, mine: true, baseLikes: 0, growthPerHour: 0 }, comment);
    });
  }

  function rsCountStaticComments(comments) {
    return (comments || []).reduce((total, comment) => total + 1 + rsCountStaticComments(comment.replies), 0);
  }

  function rsPinnedCommentId(post, topLevelComments) {
    const eligibleComments = topLevelComments.filter(item => !item.comment.deleted);
    const saved = rsState.pinnedComments[post.key];
    if (saved && eligibleComments.some(item => item.id === saved)) return saved;
    if (saved) {
      delete rsState.pinnedComments[post.key];
      rsSaveState();
    }
    if (eligibleComments.length < 2) return null;
    const archetype = rsInferArchetype(post);
    const probability = archetype === 'quiet' ? 0.24 : archetype === 'standard' ? 0.58 : 0.78;
    if (rsSeededUnit(post.key, 'creator-will-pin') >= probability) return null;
    const pinDelayHours = 1 + rsSeededUnit(post.key, 'creator-pin-delay') * 5;
    const postAgeHours = Math.max(0, (rsNow() - new Date(post.date).getTime()) / 3600000);
    if (postAgeHours < pinDelayHours) return null;
    const ranked = eligibleComments.map(item => ({
      item: item,
      likes: rsCommentLikeCount(post, item.comment, item.id)
    })).sort((a, b) => b.likes - a.likes);
    const strongCandidates = ranked.slice(0, Math.min(3, ranked.length));
    if (!strongCandidates.length || strongCandidates[0].likes < 2) return null;
    const selected = strongCandidates[Math.floor(rsSeededUnit(post.key, 'creator-pin-choice') * strongCandidates.length)].item.id;
    rsState.pinnedComments[post.key] = selected;
    rsSaveState();
    return selected;
  }

  function rsDirectCommentReplies(comment, commentId, myComments, postKey) {
    const staticReplies = (comment.replies || []).map((reply, index) => ({
      comment: reply,
      id: commentId + '-r' + index
    }));
    const storedReplies = myComments
      .filter(reply => reply.parentId === commentId)
      .map(reply => ({ comment: reply, id: postKey + '-' + reply.id }));
    return staticReplies.concat(storedReplies);
  }

  function rsThreadReplyCount(comment, commentId, myComments, postKey, visited) {
    const seen = visited || new Set();
    if (seen.has(commentId)) return 0;
    seen.add(commentId);
    return rsDirectCommentReplies(comment, commentId, myComments, postKey).reduce((total, reply) =>
      total + 1 + rsThreadReplyCount(reply.comment, reply.id, myComments, postKey, seen), 0);
  }

  function rsFlattenThreadReplies(comment, commentId, myComments, postKey, depth, visited) {
    const seen = visited || new Set();
    if (seen.has(commentId)) return [];
    seen.add(commentId);
    const currentDepth = depth == null ? 1 : depth;
    return rsDirectCommentReplies(comment, commentId, myComments, postKey).reduce((items, reply) => {
      items.push({ comment: reply.comment, id: reply.id, depth: currentDepth });
      return items.concat(rsFlattenThreadReplies(reply.comment, reply.id, myComments, postKey, currentDepth + 1, seen));
    }, []);
  }

  function rsCreatorRepliesInThread(comment, commentId, myComments, postKey, visited) {
    const seen = visited || new Set();
    if (seen.has(commentId)) return [];
    seen.add(commentId);
    return rsDirectCommentReplies(comment, commentId, myComments, postKey).reduce((found, reply) => {
      if (reply.comment.creator && !reply.comment.deleted) found.push(reply);
      return found.concat(rsCreatorRepliesInThread(reply.comment, reply.id, myComments, postKey, seen));
    }, []);
  }

  function rsCreatorReplyPreviewHtml(post, comment, commentId) {
    const liked = !!rsState.likedComments['like-' + commentId];
    const likeCount = rsCommentLikeCount(post, comment, commentId);
    return `<div class="rs-comment is-reply rs-creator-preview" data-comment-id="${commentId}">
      ${rsCreatorCommentAvatarHtml()}
      <div class="rs-comment-body">
        <div class="rs-comment-bubble"><span class="rs-comment-author creator">Cannelle</span><span class="rs-comment-handle">${RS_PROFILE.handle}</span><span class="rs-comment-creator-badge">Auteur</span>${comment.replyToHandle ? `<span class="rs-reply-mention">${rsEscape(comment.replyToHandle)}</span>` : ''}${rsCommentTextHtml(comment, commentId, post.key)}${rsIsEditedComment(comment, commentId) ? '<span class="rs-edited-label">modifié</span>' : ''}</div>
        <div class="rs-comment-meta">
          <span class="rs-comment-time" data-rs-time="${rsEscape(comment.createdAt || post.date)}">${rsTimeAgo(comment.createdAt || post.date)}</span>
          <button class="rs-comment-like ${liked ? 'liked' : ''}" data-comment-like="${commentId}" data-comment-post="${post.key}" aria-label="Aimer cette réponse">${RS_ICONS.heart} ${rsFormatCommentLikes(likeCount)}</button>
          <button data-comment-report="${commentId}" aria-label="Signaler cette réponse">${RS_ICONS.flag} Signaler</button>
        </div>
      </div>
    </div>`;
  }

  function rsCommentHtml(post, comment, commentId, depth, myComments, isPinned, flatChild) {
    const c = comment.mine
      ? { name: 'Toi', initials: 'Toi', color: '#8B5A2B' }
      : comment.creator
      ? { name: 'Cannelle', color: '#E8D6B8' }
      : rsCommenter(comment.by);
    const deleted = !!comment.deleted;
    const liked = !!rsState.likedComments['like-' + commentId];
    const likeCount = rsCommentLikeCount(post, comment, commentId);
    const replies = flatChild ? [] : rsDirectCommentReplies(comment, commentId, myComments, post.key);
    const replyCount = flatChild ? 0 : rsThreadReplyCount(comment, commentId, myComments, post.key);
    const repliesOpen = depth > 0 || !!rsState.expandedReplies[commentId];
    const flatReplies = depth === 0 ? rsFlattenThreadReplies(comment, commentId, myComments, post.key) : [];
    const replyIndent = depth > 0 ? Math.min(depth, 3) * 12 : 0;
    const authorHandle = comment.mine ? '@toi' : comment.creator ? RS_PROFILE.handle : c.handle;
    const replyLabel = replyCount === 1 ? '1 réponse' : replyCount + ' réponses';
    return `
    <div class="rs-comment ${depth > 0 ? 'is-reply' : ''} ${isPinned ? 'pinned' : ''}" data-comment-id="${commentId}" data-comment-handle="${rsEscape(authorHandle)}"${depth > 0 ? ` style="--rs-reply-indent:${replyIndent}px"` : ''}>
      ${comment.creator && !comment.mine ? rsCreatorCommentAvatarHtml() : `<div class="rs-comment-avatar" style="background:${c.color}">${c.initials}</div>`}
      <div class="rs-comment-body">
        ${isPinned ? `<div class="rs-pinned-label">${RS_ICONS.pin} Commentaire épinglé</div>` : ''}
        <div class="rs-comment-bubble">${deleted
          ? '<span class="rs-comment-copy rs-comment-deleted">Commentaire supprimé par son auteur</span>'
          : comment.mine
          ? `<span class="rs-comment-author mine">Toi</span>`
          : comment.creator
          ? `<span class="rs-comment-author creator">Cannelle</span><span class="rs-comment-handle">${RS_PROFILE.handle}</span><span class="rs-comment-creator-badge">Auteur</span>`
          : `<button class="rs-comment-author" data-profile-index="${comment.by}" data-profile-post="${post.key}">${rsEscape(c.name)}</button><span class="rs-comment-handle">${rsEscape(c.handle)}</span>`}${depth > 0 && comment.replyToHandle ? `<span class="rs-reply-mention">${rsEscape(comment.replyToHandle)}</span>` : ''}${rsCommentTextHtml(comment, commentId, post.key)}${rsIsEditedComment(comment, commentId) ? '<span class="rs-edited-label">modifié</span>' : ''}</div>
        <div class="rs-comment-meta">
          <span class="rs-comment-time" data-rs-time="${rsEscape(comment.createdAt || post.date)}">${rsTimeAgo(comment.createdAt || post.date)}</span>
          ${deleted ? '' : `<button class="rs-comment-like ${liked ? 'liked' : ''}" data-comment-like="${commentId}" data-comment-post="${post.key}" aria-label="Aimer ce commentaire">${RS_ICONS.heart} ${rsFormatCommentLikes(likeCount)}</button>
          <button data-comment-reply="${commentId}" data-comment-post="${post.key}">Répondre</button>
          ${comment.mine ? `<button data-comment-edit="${comment.id}" data-comment-post="${post.key}">${RS_ICONS.edit} Modifier</button><button data-comment-delete="${comment.id}" data-comment-post="${post.key}">${RS_ICONS.trash} Supprimer</button>` : ''}
          <button data-comment-report="${commentId}" aria-label="Signaler ce commentaire">${RS_ICONS.flag} Signaler</button>`}
          ${comment.cannelleLiked && !deleted ? `<span class="rs-liked-by-cannelle">${RS_ICONS.heart} Cannelle</span>` : ''}
        </div>
        <div class="rs-comment-edit-form" id="rs-edit-form-${commentId}" style="display:none;"></div>
        ${depth === 0 && replyCount ? `<button type="button" class="rs-replies-toggle" data-replies-toggle="${commentId}" data-replies-post="${post.key}" data-replies-label="${replyLabel}" aria-expanded="${repliesOpen ? 'true' : 'false'}">${repliesOpen ? 'Masquer les réponses' : 'Voir les ' + replyLabel}</button>` : ''}
        <div class="rs-comment-replies ${depth === 0 && !repliesOpen ? 'is-collapsed' : ''}" id="rs-replies-${commentId}">${depth === 0
          ? flatReplies.map(reply => rsCommentHtml(post, reply.comment, reply.id, reply.depth, myComments, false, true)).join('')
          : replies.map(reply => rsCommentHtml(post, reply.comment, reply.id, depth + 1, myComments, false, true)).join('')}</div>
        <div class="rs-reply-form" id="rs-reply-form-${commentId}" style="display:none;"></div>
      </div>
    </div>`;
  }

  function rsRankTopLevelComments(post, items, myComments) {
    if (items.length < 2) return items.slice();
    const pinned = items.filter(item => item.pinned);
    const candidates = items.filter(item => !item.pinned);
    const postAgeHours = Math.max(0, (rsNow() - new Date(post.date).getTime()) / 3600000);
    const relevanceBlend = Math.max(0, Math.min(1, (postAgeHours - 2) / 22));
    const chronological = candidates.slice().sort((a, b) =>
      new Date(a.comment.createdAt || post.date).getTime() - new Date(b.comment.createdAt || post.date).getTime());
    if (relevanceBlend === 0) return pinned.concat(chronological);

    const chronologicalRank = new Map(chronological.map((item, index) => [item.id, index]));
    const relevance = candidates.slice().sort((a, b) => {
      const score = item => {
        const likes = rsCommentLikeCount(post, item.comment, item.id);
        const replies = rsThreadReplyCount(item.comment, item.id, myComments, post.key);
        const creatorReply = rsCreatorRepliesInThread(item.comment, item.id, myComments, post.key).length > 0;
        return Math.log1p(likes) * 92 + Math.sqrt(replies) * 54 + (creatorReply ? 145 : 0) + (item.comment.cannelleLiked ? 55 : 0);
      };
      return score(b) - score(a);
    });
    const relevanceRank = new Map(relevance.map((item, index) => [item.id, index]));
    let ranked = candidates.slice().sort((a, b) => {
      const aRank = chronologicalRank.get(a.id) * (1 - relevanceBlend) + relevanceRank.get(a.id) * relevanceBlend;
      const bRank = chronologicalRank.get(b.id) * (1 - relevanceBlend) + relevanceRank.get(b.id) * relevanceBlend;
      return aRank - bRank;
    });

    // Une fois le fil installé, une petite place de découverte empêche le haut
    // de devenir une simple liste décroissante de cœurs. Elle change lentement,
    // reste stable pendant la journée et n'apparaît pas systématiquement.
    if (postAgeHours >= 24 && ranked.length >= 7 && post.commentDiscoveryEnabled === true) {
      const dayBucket = Math.floor(postAgeHours / 24);
      const lowEngagement = ranked.filter((item, index) => index >= 5 && rsCommentLikeCount(post, item.comment, item.id) <= 7);
      const middle = ranked.slice(Math.max(5, Math.floor(ranked.length * 0.38)));
      const pool = dayBucket % 3 === 0 && lowEngagement.length ? lowEngagement : middle;
      if (pool.length) {
        const discovery = pool[rsHashInt(post.key + ':comment-discovery:' + dayBucket) % pool.length];
        ranked = ranked.filter(item => item.id !== discovery.id);
        const insertAt = 2 + (rsHashInt(post.key + ':comment-discovery-position:' + dayBucket) % 3);
        ranked.splice(Math.min(insertAt, ranked.length), 0, discovery);
      }
    }
    return pinned.concat(ranked);
  }

  /* ---------- Refonte Réseau : rendu d'une publication ---------- */
  const RSX_TEXT_GRADIENTS = [
    'linear-gradient(135deg, #C97B3D, #8B5A2B)', 'linear-gradient(135deg, #f58529, #dd2a7b)', 'linear-gradient(135deg, #4f5bd5, #962fbf)',
    'linear-gradient(135deg, #1f8a70, #0b5d4b)', 'linear-gradient(135deg, #e0a53a, #c0392b)', 'linear-gradient(135deg, #2b5876, #4e4376)'
  ];
  function rsxHandleOf(index) { const c = rsCommenter(index); return (c.handle || '').replace(/^@/, '') || c.name; }
  // Tous les commentaires arrivés : ceux de la publication + ceux arrivés au fil du temps
  function rsxAllComments(post) {
    const now = rsNow();
    return (post.comments || []).concat(rsMyComments(post.key)).filter(c => c && !c.deleted
      && !(c.willDelete && c.deleteDueAt && new Date(c.deleteDueAt).getTime() <= now));
  }
  function rsxCommentText(c) {
    if (c.edited && c.editedText) return c.editedText;
    if (c.language && c.language !== 'fr' && c.originalText) return c.originalText;
    return c.text || '';
  }
  function rsxLikedBy(post) {
    const first = rsxAllComments(post).find(c => !c.creator && !c.mine && typeof c.by === 'number');
    return first ? rsxHandleOf(first.by) : rsxHandleOf(rsHashInt(post.key + ':liked-by'));
  }
  function rsxLikesLine(post) {
    const count = rsPostLikeCount(post);
    if (count <= 0) return 'Sois la première personne à aimer ça';
    if (count === 1) return '<b>1 J\'aime</b>';
    return `Aimé par <b>${rsEscape(rsxLikedBy(post))}</b> et <b>${rsFormatPostLikes(count - 1)} autres personnes</b>`;
  }
  function rsxCommentCount(post) { return rsCountStaticComments(post.comments) + rsMyComments(post.key).length; }
  function rsxCommentsLabel(count) {
    if (!count) return 'Aucun commentaire pour l\'instant';
    return count === 1 ? 'Voir le commentaire' : `Voir les ${count.toLocaleString('fr-FR')} commentaires`;
  }
  function rsxPreviewHtml(post) {
    const items = rsxAllComments(post).filter(c => !c.parentId && rsxCommentText(c)).slice()
      .sort((a, b) => new Date(b.createdAt || post.date) - new Date(a.createdAt || post.date)).slice(0, 2).reverse();
    if (!items.length) return '';
    return `<div class="rsx-preview">${items.map(c => {
      const who = c.creator ? RS_PROFILE.handle.replace(/^@/, '') : c.mine ? 'toi' : rsxHandleOf(c.by);
      return `<div class="${c.creator ? 'creator' : ''}"><b>${rsEscape(who)}</b>${rsEscape(rsxCommentText(c))}</div>`;
    }).join('')}</div>`;
  }
  function rsxLatestPost() { return rsAllPosts()[0] || null; }
  function rsxHasStory() {
    const p = rsxLatestPost();
    return !!p && (rsNow() - new Date(p.date).getTime()) < 24 * 3600000;
  }
  function rsxStorySeen() {
    const p = rsxLatestPost();
    try { return !!p && localStorage.getItem('cannelleSocialStorySeen') === p.key; } catch (e) { return false; }
  }
  function rsxIsSaved(key) { return rsxSaved.indexOf(key) !== -1; }

  function rsRenderPost(post) {
    const liked = !!rsState.likedPosts[post.key];
    const count = rsxCommentCount(post);
    const media = rsMediaHtml(post);
    const isText = post.type === 'texte' || (!media && post.type !== 'sondage');
    const shortText = post.editorialBlack || (isText && (post.text || '').length <= 140);
    const story = rsxHasStory() && !rsxStorySeen();
    const caption = post.text || (isText ? post.editorialAlt : '') || '';
    const longCaption = caption.length > 150;
    let body;
    if (shortText) {
      body = `<div class="rsx-textcard" data-rsx-dbl="${post.key}" style="background:${post.editorialBlack ? '#090909' : RSX_TEXT_GRADIENTS[rsHashInt(post.key) % RSX_TEXT_GRADIENTS.length]}">${rsEscape(caption)}<div class="rsx-heart-burst">${RS_ICONS.heart}</div></div>`;
    } else if (isText) {
      body = `<div class="rsx-caption" style="font-size:1rem;padding-top:0">${rsEscape(caption)}</div>`;
    } else if (post.type === 'sondage') {
      body = `<div class="rsx-caption" style="padding-top:0;margin-bottom:8px">${rsEscape(caption)}</div>${media}`;
    } else {
      body = media.replace('<div class="rs-post-media">', `<div class="rs-post-media" data-rsx-dbl="${post.key}"><div class="rsx-heart-burst">${RS_ICONS.heart}</div>`);
    }
    const showCaption = !isText && post.type !== 'sondage' && caption;
    return `
    <article class="rs-post" id="rs-post-${post.key}" data-post="${post.key}">
      <div class="rsx-post-head">
        <button class="rsx-post-av ${story ? 'story' : ''}" type="button" data-rsx-story aria-label="Story de Cannelle"><div class="inner"><img src="${rsProfileAvatarSrc()}" data-rs-profile-avatar alt=""></div></button>
        <div class="rsx-post-who">
          <b>${rsEscape(RS_PROFILE.handle.replace(/^@/, ''))} ${RS_ICONS.check}</b> <small>•</small> <span class="rs-post-date" data-rs-time="${rsEscape(post.date)}">${rsTimeAgo(post.date)}</span>
          <div class="rsx-post-sub">${post.type === 'sondage' ? 'Sondage' : post.type === 'video' ? 'Vidéo' : 'Cannelle World'}</div>
        </div>
        <button class="rsx-more" type="button" data-rsx-more="${post.key}" aria-label="Plus d'options">${RSX_ICONS.dots}</button>
      </div>
      ${body}
      ${post.editorialShop ? '<button type="button" data-editorial-shop style="margin:12px;padding:12px 16px;border-radius:8px;cursor:pointer">Découvrir la collection en boutique →</button>' : ''}
      ${post.articleKey && window.CannelleEditorial?.canLinkArticle(post.articleKey) ? `<button type="button" class="rsx-editorial-link" data-editorial-article="${rsEscape(post.articleKey)}" style="margin:8px 16px;padding:12px 16px;border:1px solid #d8c8b0;border-radius:10px;background:#faf6ee;color:#503b29;text-align:left;cursor:pointer">Lire l’article dans Le Petit Cannelle →</button>` : ''}
      <div class="rsx-actions">
        <button class="rsx-act ${liked ? 'liked' : ''}" data-post-like="${post.key}" aria-label="J'aime">${RS_ICONS.heart}</button>
        <button class="rsx-act" data-post-comment-toggle="${post.key}" aria-label="Commenter">${RSX_ICONS.comment}</button>
        <button class="rsx-act" data-post-share="${post.key}" aria-label="Partager">${RSX_ICONS.send}</button>
        <span class="rsx-act-spacer"></span>
        <button class="rsx-act ${rsxIsSaved(post.key) ? 'saved' : ''}" data-rsx-save="${post.key}" aria-label="Enregistrer">${RSX_ICONS.bookmark}</button>
      </div>
      <div class="rsx-likes" data-post-like-line="${post.key}">${rsxLikesLine(post)}</div>
      ${showCaption ? `<div class="rsx-caption ${longCaption ? 'clamp' : ''}" id="rsx-cap-${post.key}"><b>${rsEscape(RS_PROFILE.handle.replace(/^@/, ''))}</b>${rsEscape(caption)}</div>${longCaption ? `<button class="rsx-caption-more" type="button" data-rsx-capmore="${post.key}">… plus</button>` : ''}` : ''}
      <button class="rsx-view-comments" type="button" data-post-comment-toggle="${post.key}" data-post-comments-link="${post.key}">${rsxCommentsLabel(count)}</button>
      ${rsxPreviewHtml(post)}
      <div class="rsx-add"><button class="rsx-add-field" type="button" data-post-comment-toggle="${post.key}">Ajouter un commentaire…</button><span>🙂</span></div>
    </article>`;
  }

  function rsxUpdateLike(key) {
    const post = rsAllPosts().find(item => item.key === key);
    if (!post) return;
    document.querySelectorAll(`[data-post-like="${key}"]`).forEach(b => b.classList.toggle('liked', !!rsState.likedPosts[key]));
    document.querySelectorAll(`[data-post-like-line="${key}"]`).forEach(l => { l.innerHTML = rsxLikesLine(post); });
  }

  function rsCommentsContentHtml(post) {
    const myComments = rsMyComments(post.key);
    const myTopLevelComments = myComments.filter(comment => !comment.parentId);
    let topLevelComments = post.comments.map((comment, index) => ({
      comment: comment, id: post.key + '-c' + index, pinned: false
    })).concat(myTopLevelComments.map(comment => ({
      comment: comment, id: post.key + '-' + comment.id, pinned: false
    })));
    if (topLevelComments.length) {
      const pinnedId = rsPinnedCommentId(post, topLevelComments);
      const pinnedItem = topLevelComments.find(item => item.id === pinnedId);
      if (pinnedItem) pinnedItem.pinned = true;
    }
    topLevelComments = rsRankTopLevelComments(post, topLevelComments, myComments);
    const storedVisibleLimit = Number(rsState.expandedComments[post.key]);
    const visibleCommentLimit = Number.isFinite(storedVisibleLimit) && storedVisibleLimit >= 10 ? storedVisibleLimit : 10;
    const visibleTopLevel = topLevelComments.slice(0, visibleCommentLimit);
    const hiddenTopLevelCount = topLevelComments.length - visibleTopLevel.length;
    const nextCommentBatch = Math.min(10, hiddenTopLevelCount);
    return `${visibleTopLevel.map(item => rsCommentHtml(post, item.comment, item.id, 0, myComments, item.pinned)).join('')}
      ${hiddenTopLevelCount > 0 ? `<button class="rs-show-comments" data-comments-expand="${post.key}">Charger ${nextCommentBatch} commentaire${nextCommentBatch > 1 ? 's' : ''} de plus</button>` : ''}
      <div class="rs-comment-form">
        <input type="text" class="rs-comment-input" placeholder="Écrire un commentaire ou mentionner @pseudo..." data-comment-input="${post.key}">
        <button class="rs-comment-send" data-comment-send="${post.key}">Publier</button>
      </div>`;
  }

  /* ============================================================
     9. LE FIL
     ============================================================ */

  function rsAllPosts() {
    const rsFilsPrets = (rsAllPosts._fils = rsAllPosts._fils || {});
    const reactive = rsLoadReactivePosts();
    const scheduled = RS_SCHEDULED_POSTS
      .map(post => Object.assign({}, post, rsState.editorialOverrides[post.key] || {}))
      .filter(post => post.enabled !== false)
      .map(post => Object.assign({}, post, { date: rsResolvePostDate(post).toISOString() }));
    const custom = rsState.customPosts.map(post => post.schedule
      ? Object.assign({}, post, { date: rsResolvePostDate(post).toISOString() })
      : post);
    const editorial = window.cannelleEditorialSocialPosts?.() || [];
    // Les publications fixes (Noël, Nouvel An) et celles du journal ont aussi leur conversation écrite à la main :
    // on leur attache leur fil (une seule fois par publication), sinon elles recevraient des commentaires génériques.
    // Le retentissement de chaque publication liée au journal : une annonce de couple ou une polémique
    // ne font pas le même bruit qu'une photo de sieste.
    const RS_RETENTISSEMENT = {
      'journal-cannelle-en-couple': 'viral', 'journal-premier-livre': 'announcement', 'journal-pause-reseaux': 'announcement',
      'journal-autres-influenceurs': 'question', 'journal-photo-chat': 'question', 'journal-vraiment-chihuahua': 'question',
      'journal-collection-couvertures': 'announcement', 'journal-cles-enghien': 'standard', 'journal-sieste-secrete': 'quiet',
      'journal-regime-star': 'quiet'
    };
    const avecFil = post => {
      if (RS_RETENTISSEMENT[post.key]) post.engagementType = RS_RETENTISSEMENT[post.key];
      if (!RS_SCRIPTED_COMMENT_THREADS[post.key]) return post;
      if (!rsFilsPrets[post.key]) { try { rsFilsPrets[post.key] = rsBuildPostCommentPlan(post, rsHashInt(post.key) % 1000); } catch (e) { rsFilsPrets[post.key] = null; } }
      return rsFilsPrets[post.key] ? Object.assign(post, { plannedComments: rsFilsPrets[post.key], commentPlanVersion: 18 }) : post;
    };
    // La pause des réseaux : entre son message sur fond noir et l'article du journal qui raconte la pause,
    // Cannelle ne publie rien du tout. Un post automatique (« On l'a fait », pétition aboutie) qui tomberait
    // dans ce silence attend la fin de la pause.
    let pauseDe = 0, pauseA = 0;
    try {
      const p = editorial.find(x => x.key === 'journal-pause-reseaux');
      pauseDe = p ? new Date(p.date).getTime() : 0; pauseA = Number(window.CannelleEditorial?.articleAt?.('pause-reseaux')) || 0;
    } catch (e) { /* silencieux */ }
    const horsPause = post => {
      if (!pauseDe || !(pauseA > pauseDe)) return post;
      const t = new Date(post.date).getTime();
      if (!(t > pauseDe && t < pauseA + 3 * 3600000)) return post;
      return Object.assign({}, post, { date: new Date(pauseA + 3 * 3600000 + (rsHashInt(String(post.key)) % 240) * 60000).toISOString() });
    };
    const all = RS_POSTS.filter(rsTravaillee).map(avecFil).concat(scheduled, reactive.map(horsPause), rsState.autoPosts, custom, editorial.map(avecFil));
    const now = rsNow();
    return all
      .filter(p => !window.CannelleEditorial || window.CannelleEditorial.allowedSocial(p))
      .filter(p => RS_PREVIEW_ALL || new Date(p.date).getTime() <= now)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  function rsCommentRateForPost(post, atTime) {
    const performance = rsPerformanceForPost(post);
    const publishTime = new Date(post.date).getTime();
    const ageHours = Math.max(0, (atTime - publishTime) / 3600000);
    const nowExpected = performance.finalComments * rsEngagementCurve(ageHours, 'comment', performance.archetype);
    const inOneHour = performance.finalComments * rsEngagementCurve(ageHours + 1, 'comment', performance.archetype);
    return Math.max(0.0008, inOneHour - nowExpected);
  }

  function rsPlanNextCommunityComment(post, anchorAt) {
    const rate = Math.max(0.001, rsCommentRateForPost(post, anchorAt));
    let intervalMs = (-Math.log(Math.max(0.001, 1 - Math.random())) / rate) * 3600000;
    const ageHours = Math.max(0, (anchorAt - new Date(post.date).getTime()) / 3600000);
    // Pas de commentaire garanti dans les premières secondes : même un gros compte
    // peut attendre quelques minutes. La longue traîne peut espacer les réactions.
    if (ageHours < 1) intervalMs *= rsRandomBetween(0.82, 1.35);
    intervalMs = Math.max(25000, Math.min(intervalMs, 14 * 86400000));
    rsState.nextCommentAt[post.key] = anchorAt + intervalMs;
  }

  function rsAddCommunityComment(post, createdAt) {
    if (!rsState.myComments[post.key]) rsState.myComments[post.key] = [];
    const generated = rsState.myComments[post.key].filter(comment => comment.mine === false);
    const performance = rsPerformanceForPost(post);
    const organicLimit = Math.min(RS_SIMULATION.maxGeneratedCommentsPerPost, Math.max(3, performance.finalComments));
    if (generated.length >= organicLimit) return false;
    const seed = rsPickCommunityMember();
    const profile = rsCommenter(seed);
    const stored = rsState.myComments[post.key];
    const parentCandidates = [];
    function collectStaticParents(comments, prefix, depth) {
      (comments || []).forEach((comment, index) => {
        const id = prefix + index;
        if (depth === 0) parentCandidates.push({ id: id, mine: false, text: comment.text || '', createdAt: comment.createdAt || post.date });
      });
    }
    collectStaticParents(post.comments, post.key + '-c', 0);
    stored.forEach(comment => {
      if (!comment.parentId && comment.mine === false) parentCandidates.push({
        id: post.key + '-' + comment.id,
        mine: false,
        text: comment.text || '',
        createdAt: comment.createdAt || post.date
      });
    });
    // Les échanges automatiques restent courts : une réponse directe au commentaire
    // principal, jamais une chaîne artificielle de cinq réponses génériques.
    const replyChance = performance.archetype === 'question' ? 0.36 : performance.archetype === 'viral' ? 0.28 : 0.20;
    const shouldReply = parentCandidates.length && Math.random() < replyChance;
    const parent = shouldReply ? parentCandidates[Math.floor(Math.random() * parentCandidates.length)] : null;
    let commentCreatedAt = new Date(createdAt || rsNow()).getTime();
    if (parent) {
      const parentTime = new Date(parent.createdAt || post.date).getTime();
      const replyDelay = rsRandomBetween(3, 240) * 60000;
      commentCreatedAt = Math.min(rsNow(), Math.max(commentCreatedAt, parentTime + replyDelay));
    }
    const generatedText = rsGenerateCommunityText(post, parent, seed, commentCreatedAt);
    const willEdit = Math.random() < 0.20;
    const editDueAt = willEdit ? commentCreatedAt + rsRandomBetween(2, 90) * 60000 : null;
    const targetLikes = Math.max(0, Math.round(performance.finalLikes * rsRandomBetween(parent ? 0.0004 : 0.0015, parent ? 0.0035 : 0.012)));
    stored.push({
      id: 'live-' + Date.now() + '-' + Math.round(Math.random() * 9999),
      parentId: parent ? parent.id : null,
      text: generatedText.text,
      language: generatedText.language,
      originalText: generatedText.originalText || null,
      translationText: generatedText.translationText || null,
      mine: false,
      by: seed,
      baseLikes: 0,
      engagement: { targetLikes: targetLikes },
      willEdit: willEdit,
      editDueAt: editDueAt ? new Date(editDueAt).toISOString() : null,
      edited: !!(editDueAt && editDueAt <= rsNow()),
      editedAt: editDueAt && editDueAt <= rsNow() ? new Date(editDueAt).toISOString() : null,
      createdAt: new Date(commentCreatedAt).toISOString()
    });
    return true;
  }

  function rsMaterializePlannedComments(post) {
    if (!Array.isArray(post.plannedComments) || !post.plannedComments.length) return false;
    if (!rsState.myComments[post.key]) rsState.myComments[post.key] = [];
    const stored = rsState.myComments[post.key];
    const existingIds = new Set(stored.map(comment => comment.id));
    const publishTime = new Date(post.date).getTime();
    const now = rsNow();
    let changed = false;
    const scheduledTimes = {};
    post.plannedComments.forEach(planned => {
      const id = 'planned-' + planned.id;
      const rawCreatedAt = publishTime + planned.delayMinutes * 60000;
      let createdAt = rsMoveOutOfQuietHours(rawCreatedAt, post.key + ':' + planned.id, 7);
      if (planned.parentPlanId && scheduledTimes[planned.parentPlanId]) {
        createdAt = Math.max(createdAt, scheduledTimes[planned.parentPlanId] + 2 * 60000);
      }
      scheduledTimes[planned.id] = createdAt;
      if (createdAt > now || existingIds.has(id)) return;
      const editDueAt = createdAt + planned.editAfterMinutes * 60000;
      const cannelleLikeDueAt = createdAt + planned.cannelleLikeDelayMinutes * 60000;
      const deleteDueAt = createdAt + planned.deleteAfterMinutes * 60000;
      stored.push({
        id: id,
        parentId: planned.parentPlanId ? post.key + '-planned-' + planned.parentPlanId : null,
        text: planned.text,
        language: planned.language || 'fr',
        originalText: planned.originalText || null,
        translationText: planned.translationText || null,
        replyToHandle: planned.replyToHandle || null,
        mine: false,
        creator: !!planned.creator,
        by: planned.by,
        baseLikes: 0,
        engagement: { targetLikes: planned.targetLikes || 0 },
        cannelleLikeDueAt: planned.likedByCannelle ? new Date(cannelleLikeDueAt).toISOString() : null,
        cannelleLiked: !!(planned.likedByCannelle && cannelleLikeDueAt <= now),
        willEdit: !!planned.willEdit,
        editedText: planned.editedText || null,
        editDueAt: planned.willEdit ? new Date(editDueAt).toISOString() : null,
        edited: !!(planned.willEdit && editDueAt <= now),
        editedAt: planned.willEdit && editDueAt <= now ? new Date(editDueAt).toISOString() : null,
        willDelete: !!planned.willDelete,
        deleteDueAt: planned.willDelete ? new Date(deleteDueAt).toISOString() : null,
        deleted: !!(planned.willDelete && deleteDueAt <= now),
        createdAt: new Date(createdAt).toISOString()
      });
      if (planned.willEdit && editDueAt <= now && planned.editedText) {
        stored[stored.length - 1].text = planned.editedText;
      }
      existingIds.add(id);
      changed = true;
    });
    return changed;
  }

  function rsOwnReceivedLikeCount(post, comment) {
    if (!comment.engagement || comment.engagement.targetLikes == null) return Number(comment.baseLikes || 0);
    const ageHours = Math.max(0, (rsNow() - new Date(comment.createdAt || post.date).getTime()) / 3600000);
    return Number(comment.baseLikes || 0) + Math.floor(comment.engagement.targetLikes * rsEngagementCurve(ageHours, 'like', 'standard')) + (comment.cannelleLiked ? 1 : 0);
  }

  function rsLikeNotificationMilestone(previous, current) {
    const milestones = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500];
    return milestones.filter(value => value > previous && value <= current).pop() || 0;
  }

  function rsProcessCommunityActivity() {
    let stateChanged = false;
    let contentChanged = false;
    rsAllPosts().forEach(post => {
      (rsState.myComments[post.key] || []).forEach(comment => {
        if (comment.mine !== false) {
          if (!comment.engagement || comment.engagement.targetLikes == null) {
            comment.mine = true;
            comment.engagement = rsOwnCommentEngagement(post, comment.id, comment.text, !!comment.parentId);
            comment.receivedLikeCount = 0;
            stateChanged = true;
          }
          const previousLikes = Number(comment.receivedLikeCount || 0);
          const cannelleLikeDelay = Number(comment.engagement && comment.engagement.cannelleLikeDelayMinutes);
          const cannelleLikeAt = new Date(comment.createdAt || post.date).getTime() + cannelleLikeDelay * 60000;
          if (comment.engagement && comment.engagement.likedByCannelle && !comment.cannelleLiked && Number.isFinite(cannelleLikeAt) && cannelleLikeAt <= rsNow()) {
            comment.cannelleLiked = true;
            stateChanged = true;
            rsAddNotification('like', 'Cannelle a aimé votre commentaire.', post.key);
          }
          const receivedLikes = rsOwnReceivedLikeCount(post, comment);
          const milestone = rsLikeNotificationMilestone(previousLikes, receivedLikes);
          if (milestone) {
            rsAddNotification('like', milestone === 1
              ? 'Une personne a aimé votre commentaire.'
              : milestone.toLocaleString('fr-FR') + ' personnes ont aimé votre commentaire.', post.key);
          }
          if (receivedLikes !== previousLikes) {
            comment.receivedLikeCount = receivedLikes;
            contentChanged = true;
          }
        }
        if (comment.mine === false && comment.cannelleLikeDueAt && !comment.cannelleLiked && new Date(comment.cannelleLikeDueAt).getTime() <= rsNow()) {
          comment.cannelleLiked = true;
          contentChanged = true;
        }
        if (comment.mine === false && comment.willDelete && !comment.deleted && comment.deleteDueAt && new Date(comment.deleteDueAt).getTime() <= rsNow()) {
          comment.deleted = true;
          contentChanged = true;
        }
        if (comment.mine === false && comment.willEdit && !comment.edited && comment.editDueAt && new Date(comment.editDueAt).getTime() <= rsNow()) {
          if (comment.editedText) comment.text = comment.editedText;
          comment.edited = true;
          comment.editedAt = comment.editDueAt;
          contentChanged = true;
        }
      });
      if (Array.isArray(post.plannedComments)) {
        if (rsMaterializePlannedComments(post)) contentChanged = true;
        if (rsState.nextCommentAt[post.key]) {
          delete rsState.nextCommentAt[post.key];
          stateChanged = true;
        }
        return;
      }
      if (!rsState.nextCommentAt[post.key]) {
        const isLivingPost = post.performance || post.engagementType || post.schedule || String(post.key).indexOf('auto-') === 0 || String(post.key).indexOf('reactive-') === 0 || String(post.key).indexOf('custom-') === 0;
        if (isLivingPost) {
          const publishTime = new Date(post.date).getTime();
          const expected = rsOrganicTargetCount(post, 'comment');
          const existing = (rsState.myComments[post.key] || []).filter(comment => comment.mine === false).length;
          const missing = Math.max(0, Math.min(RS_SIMULATION.maxGeneratedCommentsPerPost, expected) - existing);
          for (let index = 0; index < missing; index++) {
            // Distribution biaisée vers le début de vie du post, avec quelques réponses tardives.
            const span = Math.max(1, rsNow() - publishTime);
            const historicalTime = publishTime + Math.pow(Math.random(), 1.8) * span;
            if (rsAddCommunityComment(post, historicalTime)) contentChanged = true;
          }
        }
        rsPlanNextCommunityComment(post, rsNow());
        stateChanged = true;
        return;
      }
      let safety = 0;
      while (rsNow() >= rsState.nextCommentAt[post.key] && safety < 4) {
        if (rsAddCommunityComment(post)) contentChanged = true;
        rsPlanNextCommunityComment(post, Math.max(rsNow(), rsState.nextCommentAt[post.key]));
        stateChanged = true;
        safety++;
      }
    });
    if (stateChanged || contentChanged) rsSaveState();
    return contentChanged;
  }

  function rsFindCommentById(post, commentId) {
    let result = null;
    function walk(comments, prefix) {
      (comments || []).some((comment, index) => {
        const id = prefix + index;
        if (id === commentId) { result = comment; return true; }
        walk(comment.replies, id + '-r');
        return !!result;
      });
    }
    walk(post.comments, post.key + '-c');
    if (result) return result;
    const storedPrefix = post.key + '-';
    if (commentId.indexOf(storedPrefix) === 0) {
      return (rsState.myComments[post.key] || []).find(comment => storedPrefix + comment.id === commentId) || null;
    }
    return null;
  }

  function rsRootCommentId(post, commentId) {
    let currentId = commentId;
    const visited = new Set();
    while (currentId && !visited.has(currentId)) {
      visited.add(currentId);
      const current = rsFindCommentById(post, currentId);
      if (!current || !current.parentId) return currentId;
      currentId = current.parentId;
    }
    return commentId;
  }

  function rsRefreshLiveCounts() {
    const posts = rsAllPosts();
    document.querySelectorAll('[data-post-like-line]').forEach(line => {
      const post = posts.find(item => item.key === line.dataset.postLikeLine);
      if (post) line.innerHTML = rsxLikesLine(post);
    });
    document.querySelectorAll('[data-post-comments-link]').forEach(link => {
      const post = posts.find(item => item.key === link.dataset.postCommentsLink);
      if (post) link.textContent = rsxCommentsLabel(rsxCommentCount(post));
    });
    document.querySelectorAll('[data-comment-like]').forEach(button => {
      const post = posts.find(item => item.key === button.dataset.commentPost);
      if (!post) return;
      const comment = rsFindCommentById(post, button.dataset.commentLike);
      if (!comment) return;
      button.innerHTML = RS_ICONS.heart + ' ' + rsFormatCommentLikes(rsCommentLikeCount(post, comment, button.dataset.commentLike));
    });
    document.querySelectorAll('[data-poll]').forEach(poll => {
      const post = posts.find(item => item.key === poll.dataset.poll);
      if (!post || !post.poll || rsState.likedComments['poll-' + post.key] === undefined) return;
      const votes = post.poll.options.map((option, index) => rsPollOptionVoteCount(post, option, index));
      const total = votes.reduce((sum, count) => sum + count, 0) || 1;
      poll.querySelectorAll('.rs-poll-option').forEach((optionElement, index) => {
        const percentage = Math.round(votes[index] / total * 100);
        const fill = optionElement.querySelector('.rs-poll-fill');
        const label = optionElement.querySelector('.rs-poll-option-pct');
        if (fill) fill.style.width = percentage + '%';
        if (label) label.textContent = percentage + '%';
      });
    });
    document.querySelectorAll('[data-rs-time]').forEach(label => {
      label.textContent = rsTimeAgo(label.dataset.rsTime);
    });
  }

  function rsRenderFeed() {
    const feed = document.getElementById('rs-feed');
    rsRenderProfileAvatar();
    const allPosts = rsFeedPosts();
    const visiblePosts = allPosts.slice(0, rsState.visiblePostLimit);
    feed.innerHTML = visiblePosts.map(rsRenderPost).join('') + (visiblePosts.length < allPosts.length
      ? `<button type="button" class="rs-load-more-posts" data-load-more-posts>Voir ${Math.min(RS_SIMULATION.feedPageSize, allPosts.length - visiblePosts.length)} publications plus anciennes</button>`
      : '');
    if (typeof wireImageFallback === 'function') {
      feed.querySelectorAll('.rs-post-media img, .rs-post-avatar img').forEach(wireImageFallback);
    }
    rsWireFeedEvents();
    rsxWireExtra(feed);
    rsxAfterFeed();
  }

  let rsCommentsPanelPostKey = null;
  let rsCommentsPanelReturnFocus = null;
  let rsCommentsLiveStatusTimer = null;

  function rsRefreshCommentsSection(postKey, liveUpdate) {
    const post = rsAllPosts().find(item => item.key === postKey);
    const target = document.getElementById('rs-comments-panel-content');
    if (!post || !target || rsCommentsPanelPostKey !== postKey) return target;
    const previousScrollTop = target.scrollTop;
    const targetTop = target.getBoundingClientRect().top;
    const anchor = Array.from(target.querySelectorAll('.rs-comment[data-comment-id]')).find(item => item.getBoundingClientRect().bottom > targetTop + 8);
    const anchorId = anchor ? anchor.dataset.commentId : null;
    const anchorTop = anchor ? anchor.getBoundingClientRect().top : null;
    const draft = target.querySelector(`[data-comment-input="${postKey}"]`);
    const draftValue = draft ? draft.value : '';
    const draftWasActive = draft === document.activeElement;
    const draftSelection = draftWasActive ? [draft.selectionStart, draft.selectionEnd] : null;
    const activeId = target.contains(document.activeElement) ? document.activeElement.id : '';
    target.innerHTML = rsCommentsContentHtml(post);
    rsWireFeedEvents(target);
    const restoredDraft = target.querySelector(`[data-comment-input="${postKey}"]`);
    if (restoredDraft && draftValue) restoredDraft.value = draftValue;
    const restoredAnchor = anchorId ? Array.from(target.querySelectorAll('.rs-comment[data-comment-id]')).find(item => item.dataset.commentId === anchorId) : null;
    if (restoredAnchor && anchorTop != null) {
      target.scrollTop = previousScrollTop + (restoredAnchor.getBoundingClientRect().top - anchorTop);
    } else {
      target.scrollTop = previousScrollTop;
    }
    if (draftWasActive && restoredDraft) {
      restoredDraft.focus({ preventScroll: true });
      if (draftSelection) restoredDraft.setSelectionRange(draftSelection[0], draftSelection[1]);
    } else if (activeId) {
      const restoredActive = document.getElementById(activeId);
      if (restoredActive) restoredActive.focus({ preventScroll: true });
    }
    if (liveUpdate) {
      const status = document.getElementById('rs-comments-live-status');
      if (status) {
        status.textContent = 'Nouveaux messages';
        status.classList.add('visible');
        if (rsCommentsLiveStatusTimer) clearTimeout(rsCommentsLiveStatusTimer);
        rsCommentsLiveStatusTimer = setTimeout(() => status.classList.remove('visible'), 1800);
      }
    }
    rsUpdateCommentsBackToTop();
    return target;
  }

  function rsRefreshPostCommentCount(postKey) {
    const post = rsAllPosts().find(item => item.key === postKey);
    const button = document.querySelector(`[data-post-comment-toggle="${postKey}"]`);
    if (!post || !button) return;
    const count = rsCountStaticComments(post.comments) + rsMyComments(postKey).length;
    button.innerHTML = RS_ICONS.comment + ' ' + count.toLocaleString('fr-FR');
  }

  function rsOpenOnlyComments(postKey) {
    const post = rsAllPosts().find(item => item.key === postKey);
    const overlay = document.getElementById('rs-comments-overlay');
    const content = document.getElementById('rs-comments-panel-content');
    if (!post || !overlay || !content) return;
    rsState.expandedComments[postKey] = 10;
    rsState.expandedReplies = {};
    rsSaveState();
    rsCommentsPanelPostKey = postKey;
    rsCommentsPanelReturnFocus = document.activeElement;
    content.innerHTML = rsCommentsContentHtml(post);
    content.scrollTop = 0;
    rsUpdateCommentsBackToTop();
    rsWireFeedEvents(content);
    overlay.classList.add('active');
    document.body.classList.add('rs-comments-locked');
    document.getElementById('rs-comments-panel-close').focus();
  }

  function rsCloseCommentsPanel() {
    const overlay = document.getElementById('rs-comments-overlay');
    const content = document.getElementById('rs-comments-panel-content');
    if (!overlay || !overlay.classList.contains('active')) return;
    overlay.classList.remove('active');
    document.body.classList.remove('rs-comments-locked');
    if (content) {
      content.scrollTop = 0;
      content.innerHTML = '';
    }
    rsUpdateCommentsBackToTop();
    rsCommentsPanelPostKey = null;
    if (rsCommentsPanelReturnFocus && typeof rsCommentsPanelReturnFocus.focus === 'function') {
      rsCommentsPanelReturnFocus.focus();
    }
    rsCommentsPanelReturnFocus = null;
  }

  const rsCommentsOverlay = document.getElementById('rs-comments-overlay');
  const rsCommentsPanelContent = document.getElementById('rs-comments-panel-content');
  const rsCommentsBackToTop = document.getElementById('rs-comments-back-to-top');
  function rsUpdateCommentsBackToTop() {
    const visible = rsCommentsOverlay.classList.contains('active') && rsCommentsPanelContent.scrollTop > 220;
    rsCommentsBackToTop.classList.toggle('visible', visible);
    rsCommentsBackToTop.setAttribute('aria-hidden', String(!visible));
    rsCommentsBackToTop.tabIndex = visible ? 0 : -1;
  }
  rsCommentsPanelContent.addEventListener('scroll', rsUpdateCommentsBackToTop, { passive: true });
  rsCommentsBackToTop.addEventListener('click', () => {
    rsCommentsPanelContent.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('rs-comments-panel-close').addEventListener('click', rsCloseCommentsPanel);
  rsCommentsOverlay.addEventListener('click', event => {
    if (event.target === rsCommentsOverlay) rsCloseCommentsPanel();
  });
  rsCommentsOverlay.addEventListener('wheel', event => {
    if (!event.target.closest('.rs-comments-panel-content')) event.preventDefault();
  }, { passive: false });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && rsCommentsOverlay.classList.contains('active')) rsCloseCommentsPanel();
  });

  function rsWireFeedEvents(root) {
    const feed = root || document.getElementById('rs-feed');

    const loadMorePosts = feed.querySelector('[data-load-more-posts]');
    if (loadMorePosts) loadMorePosts.addEventListener('click', () => {
      rsState.visiblePostLimit += RS_SIMULATION.feedPageSize;
      rsSaveState();
      rsRenderFeed();
    });

    feed.querySelectorAll('[data-post-like]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.postLike;
        rsState.likedPosts[key] = !rsState.likedPosts[key];
        rsSaveState();
        const post = rsAllPosts().find(item => item.key === key);
        btn.classList.toggle('liked', !!rsState.likedPosts[key]);
        if (post) rsxUpdateLike(key);
      });
    });

    feed.querySelectorAll('[data-post-share]').forEach(btn => {
      btn.addEventListener('click', () => rsSharePost(btn.dataset.postShare));
    });

    feed.querySelectorAll('[data-post-comment-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.postCommentToggle;
        rsOpenOnlyComments(key);
      });
    });

    feed.querySelectorAll('[data-comments-expand]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.commentsExpand;
        const currentLimit = Number(rsState.expandedComments[key]);
        rsState.expandedComments[key] = (Number.isFinite(currentLimit) && currentLimit >= 10 ? currentLimit : 10) + 10;
        rsSaveState();
        rsRefreshCommentsSection(key);
      });
    });

    feed.querySelectorAll('[data-comment-like]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.commentLike;
        const postKey = btn.dataset.commentPost;
        rsState.likedComments['like-' + id] = !rsState.likedComments['like-' + id];
        rsSaveState();
        const post = rsAllPosts().find(item => item.key === postKey);
        const comment = post ? rsFindCommentById(post, id) : null;
        btn.classList.toggle('liked', !!rsState.likedComments['like-' + id]);
        if (post && comment) btn.innerHTML = RS_ICONS.heart + ' ' + rsFormatCommentLikes(rsCommentLikeCount(post, comment, id));
      });
    });

    feed.querySelectorAll('[data-translation-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const commentId = btn.dataset.translationToggle;
        const postKey = btn.dataset.translationPost;
        rsState.commentTranslations[commentId] = !rsState.commentTranslations[commentId];
        rsSaveState();
        rsRefreshCommentsSection(postKey);
      });
    });

    feed.querySelectorAll('[data-comment-report]').forEach(btn => {
      btn.addEventListener('click', rsOpenReport);
    });

    feed.querySelectorAll('[data-profile-index]').forEach(btn => {
      btn.addEventListener('click', () => rsOpenMiniProfile(parseInt(btn.dataset.profileIndex, 10), btn.dataset.profilePost));
    });

    feed.querySelectorAll('[data-comment-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const postKey = btn.dataset.commentPost;
        const commentId = btn.dataset.commentEdit;
        const comment = (rsState.myComments[postKey] || []).find(item => item.id === commentId);
        const holder = document.getElementById('rs-edit-form-' + postKey + '-' + commentId);
        if (!comment || !holder) return;
        holder.style.display = 'block';
        holder.innerHTML = '<div class="rs-comment-form"><input type="text" class="rs-comment-input" data-edit-input><button class="rs-comment-send" type="button" data-edit-save>Enregistrer</button><button class="rs-modal-cancel" type="button" data-edit-cancel style="border:0;border-radius:999px;padding:0 13px;font-weight:800;cursor:pointer;">Annuler</button></div>';
        const input = holder.querySelector('[data-edit-input]');
        input.value = comment.text;
        input.focus();
        holder.querySelector('[data-edit-cancel]').addEventListener('click', () => {
          holder.style.display = 'none';
          holder.innerHTML = '';
        });
        holder.querySelector('[data-edit-save]').addEventListener('click', () => {
          const text = input.value.trim();
          if (!text) return;
          comment.text = text;
          comment.edited = true;
          comment.editedAt = new Date(rsNow()).toISOString();
          rsSaveState();
          rsRefreshCommentsSection(postKey);
          rsToast('Commentaire modifié.');
        });
      });
    });

    feed.querySelectorAll('[data-comment-delete]').forEach(btn => {
      btn.addEventListener('click', () => {
        rsDeleteTarget = { postKey: btn.dataset.commentPost, commentId: btn.dataset.commentDelete };
        deleteOverlay.classList.add('active');
        document.getElementById('rs-delete-cancel').focus();
      });
    });

    feed.querySelectorAll('[data-replies-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const commentId = btn.dataset.repliesToggle;
        const replies = document.getElementById('rs-replies-' + commentId);
        if (!replies) return;
        const shouldOpen = replies.classList.contains('is-collapsed');
        const creatorPreviews = document.getElementById('rs-creator-previews-' + commentId);
        replies.classList.toggle('is-collapsed', !shouldOpen);
        if (creatorPreviews) creatorPreviews.hidden = shouldOpen;
        btn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
        btn.textContent = shouldOpen ? 'Masquer les réponses' : 'Voir les ' + btn.dataset.repliesLabel;
        rsState.expandedReplies[commentId] = shouldOpen;
        rsSaveState();
      });
    });

    feed.querySelectorAll('[data-comment-reply]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.commentReply;
        const postKey = btn.dataset.commentPost;
        const holder = document.getElementById('rs-reply-form-' + id);
        if (!holder) return;
        if (holder.style.display === 'none') {
          holder.style.display = 'block';
          holder.innerHTML = `<div class="rs-comment-form"><input type="text" class="rs-comment-input" placeholder="Répondre..." id="rs-reply-input-${id}"><button class="rs-comment-send" id="rs-reply-send-${id}">Publier</button></div>`;
          document.getElementById('rs-reply-input-' + id).focus();
          document.getElementById('rs-reply-send-' + id).addEventListener('click', () => {
            const input = document.getElementById('rs-reply-input-' + id);
            const text = input.value.trim();
            if (!text) return;
            if (!rsState.myComments[postKey]) rsState.myComments[postKey] = [];
            const newCommentId = 'mine-' + Date.now() + '-' + Math.round(Math.random() * 9999);
            const parentPost = rsAllPosts().find(post => post.key === postKey);
            const parentElement = holder.closest('.rs-comment');
            rsState.myComments[postKey].push({
              id: newCommentId,
              parentId: id,
              text: text,
              replyToHandle: parentElement ? parentElement.dataset.commentHandle || null : null,
              mine: true,
              engagement: parentPost ? rsOwnCommentEngagement(parentPost, newCommentId, text, true) : { targetLikes: 4, viral: false },
              receivedLikeCount: 0,
              createdAt: new Date(rsNow()).toISOString()
            });
            if (parentPost) rsState.expandedReplies[rsRootCommentId(parentPost, id)] = true;
            rsSaveState();
            rsRefreshCommentsSection(postKey);
            rsRefreshPostCommentCount(postKey);
            rsToast('Réponse publiée.');
            rsScheduleCommentActivity(postKey, newCommentId, true);
          });
        } else {
          holder.style.display = 'none';
          holder.innerHTML = '';
        }
      });
    });

    feed.querySelectorAll('[data-comment-send]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.commentSend;
        const input = feed.querySelector(`[data-comment-input="${key}"]`);
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        if (!rsState.myComments[key]) rsState.myComments[key] = [];
        const newCommentId = 'mine-' + Date.now() + '-' + Math.round(Math.random() * 9999);
        const parentPost = rsAllPosts().find(post => post.key === key);
        rsState.myComments[key].push({
          id: newCommentId,
          parentId: null,
          text: text,
          mine: true,
          engagement: parentPost ? rsOwnCommentEngagement(parentPost, newCommentId, text, false) : { targetLikes: 8, viral: false },
          receivedLikeCount: 0,
          createdAt: new Date(rsNow()).toISOString()
        });
        rsSaveState();
        rsRefreshCommentsSection(key);
        rsRefreshPostCommentCount(key);
        rsToast('Commentaire publié.');
        rsScheduleCommentActivity(key, newCommentId, false);
      });
    });

    feed.querySelectorAll('.rs-poll-option:not(.disabled)').forEach(opt => {
      opt.addEventListener('click', () => {
        const pollKey = opt.closest('[data-poll]').dataset.poll;
        const optionIdx = parseInt(opt.dataset.pollOption, 10);
        const post = rsAllPosts().find(p => p.key === pollKey);
        if (!post) return;
        rsState.likedComments['poll-' + pollKey] = optionIdx;
        rsSaveState();
        rsRenderFeed();
      });
    });
  }

  document.getElementById('rs-refresh-btn').addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.classList.add('spinning');
    setTimeout(() => {
      this.classList.remove('spinning');
      rsRenderFeed();
      rsRenderFollowers();
      rsToast('Fil à jour.');
    }, 500);
  });

  const backToTopBtn = document.getElementById('rs-back-to-top');
  function rsUpdateBackToTop() {
    const sectionVisible = rsSection.classList.contains('active') || rsSection.offsetParent !== null;
    backToTopBtn.classList.toggle('visible', sectionVisible && window.scrollY > 360);
  }
  window.addEventListener('scroll', rsUpdateBackToTop, { passive: true });
  backToTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  rsUpdateBackToTop();

  /* ============================================================
     8 bis. INTERFACE RÉSEAU : onglets, navigation, grille,
     recherche, story, double-tap, enregistrements, suggestions.
     Rien ici ne crée de contenu : tout est dérivé des publications
     et des commentaires existants.
     ============================================================ */

  function rsFeedPosts() {
    let list = rsAllPosts();
    if (rsxTab === 'saved') list = list.filter(p => rsxIsSaved(p.key));
    if (rsxQuery) {
      const q = rsxQuery.toLowerCase();
      list = list.filter(p => (p.text || '').toLowerCase().indexOf(q) !== -1);
    }
    return list;
  }

  function rsxSetTab(tab) {
    rsxTab = tab;
    document.querySelectorAll('.rsx-tab').forEach(b => b.classList.toggle('on', b.dataset.rsxTab === tab));
    const grid = document.getElementById('rsx-grid');
    const feed = document.getElementById('rs-feed');
    grid.hidden = tab !== 'grid';
    feed.hidden = tab === 'grid';
    rsRenderFeed();
  }

  function rsxScrollTo(el, offset) {
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - (offset || 70);
    window.scrollTo({ top, behavior: 'smooth' });
  }

  function rsxRenderGrid() {
    const grid = document.getElementById('rsx-grid');
    if (!grid || grid.hidden) return;
    const posts = rsAllPosts();
    if (!posts.length) { grid.innerHTML = '<div class="rsx-empty" style="grid-column:1/-1">Aucune publication pour l\'instant.</div>'; return; }
    grid.innerHTML = posts.map(p => {
      const likes = rsFormatPostLikes(rsPostLikeCount(p));
      const comments = rsxCommentCount(p).toLocaleString('fr-FR');
      const hover = `<div class="rsx-tile-hover"><span>${RS_ICONS.heart} ${likes}</span><span>${RSX_ICONS.comment} ${comments}</span></div>`;
      if (p.type === 'photo' && p.img) return `<button class="rsx-tile" type="button" data-rsx-open="${p.key}"><img src="${rsEscape(RS_IMG_DIR + p.img)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=&quot;rsx-tile-fb&quot;></span>'">${hover}</button>`;
      const icon = p.type === 'sondage' ? RSX_ICONS.poll : p.type === 'video' ? RSX_ICONS.play : '';
      return `<button class="rsx-tile txt" type="button" data-rsx-open="${p.key}" style="background:${RSX_TEXT_GRADIENTS[rsHashInt(p.key) % RSX_TEXT_GRADIENTS.length]}"><span>${rsEscape((p.text || '').slice(0, 140))}</span>${icon ? `<span class="rsx-tile-ic">${icon}</span>` : ''}${hover}</button>`;
    }).join('');
    grid.querySelectorAll('.rsx-tile-fb').forEach(s => { s.innerHTML = RSX_ICONS.photo; });
    grid.querySelectorAll('[data-rsx-open]').forEach(t => t.addEventListener('click', () => rsxOpenPostInFeed(t.dataset.rsxOpen)));
  }

  // Comme sur l'application : toucher une case de la grille ouvre le fil à cette publication

  window.cannelleOpenEditorialSocial = function (key) {
    if (!rsAllPosts().some(post => post.key === key)) return false;
    window.navigateTo?.('reseau');
    rsxOpenPostInFeed(key);
    return true;
  };
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-editorial-article]');
    if (button) window.cannelleOpenBlogArticle?.(button.dataset.editorialArticle);
  });
  window.addEventListener('cannelle:editorial-updated', () => { rsRenderFeed(); rsxRenderProfileExtras(); });

  function rsxOpenPostInFeed(key) {
    rsxQuery = '';
    const input = document.getElementById('rsx-search-input');
    if (input) input.value = '';
    rsxTab = 'feed';
    const idx = rsAllPosts().findIndex(p => p.key === key);
    if (idx >= rsState.visiblePostLimit) { rsState.visiblePostLimit = idx + 1; rsSaveState(); }
    rsxSetTab('feed');
    setTimeout(() => rsxScrollTo(document.getElementById('rs-post-' + key), 80), 30);
  }

  /* ---------- Profil : story, « suivi par », activité ---------- */
  function rsxRenderProfileExtras() {
    const ring = document.getElementById('rsx-avatar-ring');
    if (ring) ring.classList.toggle('story', rsxHasStory() && !rsxStorySeen());
    const top = rsxTopCommenters(3);
    const followed = document.getElementById('rsx-followed');
    if (followed && top.length >= 2) {
      followed.innerHTML = `<span class="rsx-followed-avs">${top.map(t => { const c = rsCommenter(t.by); return `<span style="background:${c.color}">${rsEscape(c.initials)}</span>`; }).join('')}</span><span>Suivi par <b>${rsEscape(rsxHandleOf(top[0].by))}</b>, <b>${rsEscape(rsxHandleOf(top[1].by))}</b> et d'autres membres de la communauté</span>`;
    }
    const active = document.getElementById('rsx-active');
    const last = rsxLatestPost();
    if (active && last) {
      const mins = (rsNow() - new Date(last.date).getTime()) / 60000;
      active.innerHTML = mins < 60 ? '<i></i>En ligne' : `Actif ${rsTimeAgo(last.date)}`;
    }
  }

  // Les commentateurs les plus présents (dérivé des commentaires déjà publiés)
  function rsxTopCommenters(n) {
    const counts = {};
    const lastPost = {};
    rsAllPosts().forEach(p => rsxAllComments(p).forEach(c => {
      if (c.creator || c.mine || typeof c.by !== 'number') return;
      counts[c.by] = (counts[c.by] || 0) + 1;
      if (!lastPost[c.by]) lastPost[c.by] = p.key;
    }));
    return Object.keys(counts).map(by => ({ by: +by, n: counts[by], post: lastPost[by] }))
      .sort((a, b) => b.n - a.n).slice(0, n);
  }

  function rsxAfterFeed() {
    const feed = document.getElementById('rs-feed');
    if (feed && !feed.querySelector('[data-post]')) {
      feed.innerHTML = `<div class="rsx-empty">${rsxQuery ? 'Aucune publication ne correspond à ta recherche.' : rsxTab === 'saved' ? 'Aucune publication enregistrée.<br>Appuie sur le signet sous une publication pour la retrouver ici.' : 'Aucune publication pour l\'instant.'}</div>`;
    }
    rsxRenderGrid();
    rsxRenderProfileExtras();
  }

  /* ---------- Story ---------- */
  function rsxOpenStory() {
    const p = rsxLatestPost();
    if (!p) return;
    let ov = document.getElementById('rsx-story');
    if (!ov) {
      document.body.insertAdjacentHTML('beforeend', '<div class="rsx-story" id="rsx-story"></div>');
      ov = document.getElementById('rsx-story');
    }
    const inner = p.type === 'photo' && p.img
      ? `<img src="${rsEscape(RS_IMG_DIR + p.img)}" alt="" onerror="this.outerHTML='<div class=&quot;rsx-story-text&quot;></div>'">`
      : `<div class="rsx-story-text">${rsEscape(p.text || '')}</div>`;
    const liked = !!rsState.likedPosts[p.key];
    ov.innerHTML = `
      <button class="rsx-story-x" type="button" id="rsx-story-x" aria-label="Fermer">${RSX_ICONS.close}</button>
      <div class="rsx-story-card" style="${p.type === 'photo' ? '' : 'background:' + RSX_TEXT_GRADIENTS[rsHashInt(p.key) % RSX_TEXT_GRADIENTS.length]}">
        <div class="rsx-story-top"><div class="rsx-story-bar"><i id="rsx-story-bar"></i></div>
          <div class="rsx-story-who"><img src="${rsProfileAvatarSrc()}" alt=""><span>${rsEscape(RS_PROFILE.handle.replace(/^@/, ''))} <small>${rsTimeAgo(p.date).replace('il y a ', '')}</small></span></div></div>
        ${inner}
        <button class="rsx-story-open" type="button" id="rsx-story-open">Voir la publication</button>
        <div class="rsx-story-bottom">
          <button class="field" type="button" id="rsx-story-reply">Envoyer un message…</button>
          <button class="act ${liked ? 'liked' : ''}" type="button" id="rsx-story-like" aria-label="J'aime">${RS_ICONS.heart}</button>
        </div>
      </div>`;
    const fallback = ov.querySelector('.rsx-story-text:empty');
    if (fallback) fallback.textContent = p.text || '';
    ov.classList.add('on');
    try { localStorage.setItem('cannelleSocialStorySeen', p.key); } catch (e) { /* silencieux */ }
    let closed = false;
    const close = () => { if (closed) return; closed = true; ov.classList.remove('on'); clearTimeout(timer); rsxRenderProfileExtras(); document.querySelectorAll('.rsx-post-av').forEach(a => a.classList.remove('story')); };
    const bar = document.getElementById('rsx-story-bar');
    requestAnimationFrame(() => bar.classList.add('run'));
    const timer = setTimeout(close, 6000);
    document.getElementById('rsx-story-x').addEventListener('click', close);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    document.getElementById('rsx-story-open').addEventListener('click', () => { close(); rsxOpenPostInFeed(p.key); });
    document.getElementById('rsx-story-reply').addEventListener('click', () => { close(); document.getElementById('rs-message-btn').click(); });
    document.getElementById('rsx-story-like').addEventListener('click', e => {
      rsState.likedPosts[p.key] = !rsState.likedPosts[p.key];
      rsSaveState();
      e.currentTarget.classList.toggle('liked', !!rsState.likedPosts[p.key]);
      rsxUpdateLike(p.key);
    });
  }

  /* ---------- Interactions en plus sur les publications ---------- */
  function rsxWireExtra(root) {
    root.querySelectorAll('[data-rsx-save]').forEach(btn => btn.addEventListener('click', () => {
      const key = btn.dataset.rsxSave;
      if (rsxIsSaved(key)) rsxSaved = rsxSaved.filter(k => k !== key); else rsxSaved.push(key);
      try { localStorage.setItem('cannelleSocialSaved', JSON.stringify(rsxSaved)); } catch (e) { /* silencieux */ }
      btn.classList.toggle('saved', rsxIsSaved(key));
      rsToast(rsxIsSaved(key) ? 'Publication enregistrée.' : 'Publication retirée de tes enregistrements.');
      if (rsxTab === 'saved' && !rsxIsSaved(key)) setTimeout(rsRenderFeed, 250);
    }));
    root.querySelectorAll('[data-rsx-dbl]').forEach(zone => zone.addEventListener('dblclick', e => {
      e.preventDefault();
      const key = zone.dataset.rsxDbl;
      const burst = zone.querySelector('.rsx-heart-burst');
      if (burst) { burst.classList.remove('go'); void burst.offsetWidth; burst.classList.add('go'); }
      if (!rsState.likedPosts[key]) { rsState.likedPosts[key] = true; rsSaveState(); rsxUpdateLike(key); }
    }));
    root.querySelectorAll('[data-rsx-capmore]').forEach(btn => btn.addEventListener('click', () => {
      const cap = document.getElementById('rsx-cap-' + btn.dataset.rsxCapmore);
      if (cap) cap.classList.remove('clamp');
      btn.remove();
    }));
    root.querySelectorAll('[data-rsx-more]').forEach(btn => btn.addEventListener('click', () => rsSharePost(btn.dataset.rsxMore)));
    root.querySelectorAll('[data-rsx-story]').forEach(btn => btn.addEventListener('click', rsxOpenStory));
  }

  /* ---------- Navigation ---------- */
  function rsxNav(action) {
    const search = document.getElementById('rsx-search');
    if (action === 'home') { rsxQuery = ''; document.getElementById('rsx-search-input').value = ''; search.classList.remove('on'); document.getElementById('rsx-search-btn').classList.remove('on'); rsxSetTab('feed'); rsxScrollTo(document.getElementById('rsx-profile'), 70); return; }
    if (action === 'profile') { rsxScrollTo(document.getElementById('rsx-profile'), 70); return; }
    if (action === 'grid') { rsxSetTab('grid'); rsxScrollTo(document.querySelector('.rsx-tabs'), 70); return; }
    if (action === 'saved') { rsxSetTab('saved'); rsxScrollTo(document.querySelector('.rsx-tabs'), 70); return; }
    if (action === 'search') {
      if (search.classList.contains('on')) { document.getElementById('rsx-search-close').click(); return; }
      if (rsxTab === 'grid') rsxSetTab('feed');
      search.classList.add('on');
      document.getElementById('rsx-search-btn').classList.add('on');
      rsxScrollTo(document.querySelector('.rsx-tabs'), 70);
      setTimeout(() => document.getElementById('rsx-search-input').focus(), 250);
      return;
    }
    if (action === 'notifs') { document.getElementById('rs-notification-btn').click(); return; }
    if (action === 'messages') { document.getElementById('rs-message-btn').click(); return; }
    if (action === 'site' && typeof window.navigateTo === 'function') { window.navigateTo('accueil'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  }
  document.querySelectorAll('[data-rsx-nav]').forEach(b => b.addEventListener('click', () => rsxNav(b.dataset.rsxNav)));
  document.querySelectorAll('[data-rsx-tab]').forEach(b => b.addEventListener('click', () => rsxSetTab(b.dataset.rsxTab)));
  document.getElementById('rsx-avatar-ring').addEventListener('click', () => { if (rsxHasStory()) rsxOpenStory(); });
  let rsxSearchTimer = null;
  document.getElementById('rsx-search-input').addEventListener('input', e => {
    clearTimeout(rsxSearchTimer);
    rsxSearchTimer = setTimeout(() => { rsxQuery = e.target.value.trim(); rsRenderFeed(); }, 220);
  });
  document.getElementById('rsx-search-close').addEventListener('click', () => {
    document.getElementById('rsx-search').classList.remove('on');
    document.getElementById('rsx-search-btn').classList.remove('on');
    document.getElementById('rsx-search-input').value = '';
    if (rsxQuery) { rsxQuery = ''; rsRenderFeed(); }
  });
  // Pastille des notifications recopiée dans la navigation
  const rsxBadge = document.getElementById('rs-notification-badge');
  function rsxSyncDot() {
    const txt = (rsxBadge.textContent || '').trim();
    const visible = txt && txt !== '0' && getComputedStyle(rsxBadge).display !== 'none';
    document.querySelectorAll('[data-rsx-dot]').forEach(d => { d.textContent = txt; d.classList.toggle('on', !!visible); });
  }
  new MutationObserver(rsxSyncDot).observe(rsxBadge, { childList: true, characterData: true, subtree: true, attributes: true });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { const s = document.getElementById('rsx-story'); if (s && s.classList.contains('on')) s.querySelector('#rsx-story-x').click(); }
  });

  /* ============================================================
     10. INITIALISATION
     ============================================================ */

  rsProcessAutomaticPosts();
  rsProcessCommunityActivity();
  rsProcessPostNotifications();
  rsProcessMessageReply();
  rsRenderFollowers();
  rsRenderFeed();
  if (window.location.hash.indexOf('#rs-post-') === 0) {
    setTimeout(() => {
      const linkedPost = document.querySelector(window.location.hash);
      if (linkedPost) linkedPost.scrollIntoView({ block: 'start' });
    }, 0);
  }

  setInterval(() => {
    // Le traitement de fond (nouveaux posts programmés, activité communautaire,
    // notifications) doit continuer même hors de cette page, sinon le temps
    // simulé "s'arrête" dès qu'on va voir un autre onglet du site. En revanche,
    // tout ce qui touche au DOM du fil (requêtes, comparaison, reconstruction)
    // ne sert à rien tant que personne ne regarde — on l'évite complètement.
    const postsChanged = rsProcessAutomaticPosts();
    const commentsChanged = rsProcessCommunityActivity();
    rsProcessPostNotifications();
    rsProcessMessageReply();

    const commentsPanelOpen = document.getElementById('rs-comments-overlay').classList.contains('active');
    if (!rsSection.classList.contains('active') && !commentsPanelOpen) return;

    const openPostKey = commentsPanelOpen ? rsCommentsPanelPostKey : null;
    const openCommentsBefore = openPostKey ? (rsState.myComments[openPostKey] || []).map(comment => [comment.id, comment.text, !!comment.edited, !!comment.deleted, !!comment.cannelleLiked]) : null;
    rsRenderProfileAvatar();
    const renderedKeys = Array.from(document.querySelectorAll('#rs-feed [data-post]')).map(post => post.dataset.post).join('|');
    const currentKeys = rsFeedPosts().slice(0, rsState.visiblePostLimit).map(post => post.key).join('|');
    const scheduledPostsChanged = renderedKeys !== currentKeys;
    if (postsChanged || commentsChanged || scheduledPostsChanged) {
      // Ne jamais reconstruire le feed pendant la lecture d'un fil : cela
      // provoquerait une coupure et déplacerait la caméra. Les nouveautés sont
      // intégrées dans le panneau en conservant exactement le message visible.
      if (openPostKey) {
        const openCommentsAfter = (rsState.myComments[openPostKey] || []).map(comment => [comment.id, comment.text, !!comment.edited, !!comment.deleted, !!comment.cannelleLiked]);
        const openThreadChanged = JSON.stringify(openCommentsBefore) !== JSON.stringify(openCommentsAfter);
        if (openThreadChanged) rsRefreshCommentsSection(openPostKey, openCommentsAfter.length > openCommentsBefore.length);
        rsRefreshLiveCounts();
        rsRenderFollowers();
      } else {
        rsRenderFeed();
        rsRenderFollowers();
      }
    } else {
      rsRefreshLiveCounts();
      rsRenderFollowers();
    }
    if (adminOverlay.classList.contains('active')) rsRenderTimeTest();
  }, 5000);

})();
