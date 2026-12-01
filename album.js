/* ============================================================
   CANNELLE WORLD — ALBUM : LA COLLECTION DE CARTES
   Fichier 100% autonome : injecte son propre CSS et son propre
   HTML dans la section #album au chargement.
   index.html et style.css n'ont jamais besoin d'être modifiés.

   ------------------------------------------------------------
   LE PRINCIPE
   Chaque carte a une rareté (Commune, Rare, Épique, Légendaire)
   et l'album est rangé par rareté. Une carte verrouillée montre
   sa condition ; une fois débloquée, un clic l'ouvre en grand au
   centre de l'écran avec son nom, sa phrase et ses stats.

   FORMAT DES IMAGES : format carte à jouer, 5 × 7 (portrait,
   par exemple 1000 × 1400 px). L'image remplit toute la carte :
   ce qui dépasse de ce format est rogné sur les bords.

   AJOUTER / CHANGER UNE CARTE : modifie ALBUM_PHOTOS plus bas.
     key        identifiant (ne pas changer ceux qui existent :
                d'autres fichiers les débloquent par leur clé)
     img        fichier dans images/album/
     name       nom de la carte
     desc       petite phrase affichée dans la vue en grand
     condition  comment la débloquer (affiché tant qu'elle est verrouillée)
     rarity     commune | rare | epique | legendaire
     univers    ancien champ, plus affiché (gardé pour le mode créateur)
     unlockWith ancien champ (carte liée à une autre) : ces cartes se
                trouvent désormais uniquement dans les boosters

   ------------------------------------------------------------
   SYSTÈMES DE JEU (tout est réglable dans la partie 1bis)
     • Stats de combat : tu choisis l'attaque de chaque carte dans
       AL_CARD_STATS ; les points de vie se calculent tout seuls.
     • Brillantes : 1 chance sur 10 qu'une carte obtenue soit
       brillante (nom et stats en or qui brille).
       Brillante = +10 % d'attaque et de PV. Les Légendaires ne sont jamais
       brillantes : elles ont leur propre contour animé.
     • Boosters : ils s'ouvrent UNIQUEMENT à la Grande Roue (draw.js).
       L'album fournit les cartes au tirage (cannelleAlbumDrawCard) et
       garde le stock de boosters offerts (bienvenue, défis, messages, rareté
       complétée), que la Grande Roue affiche et ouvre.
     • Cartes : TOUTES s'obtiennent uniquement dans les boosters de la
       Grande Roue. Les anciennes actions spéciales (secrets, boutique)
       et les visites de pages ne donnent plus rien : ni carte, ni
       booster. Elles restent seulement notées (le journal s'en sert).
     • Fragments : chaque doublon tiré donne des fragments (5 / 10 /
       20 / 50 selon la rareté). Ils servent à rendre brillante une
       carte qu'on possède déjà, ou à FABRIQUER une carte manquante à
       l'atelier (clic sur une carte verrouillée) : AL_CRAFT_COST.
     • Rythme visé : album complet en 2 à 4 mois selon l'assiduité
       (booster gratuit du jour garanti nouveau, achats en Nuggets,
       boosters offerts par les défis et les messages, atelier).
     • Rareté complétée : 2 boosters + un titre + cadre doré.
     • L'Arène (arene.js, dans le même dossier que ce fichier) est
       chargée automatiquement par album.js : rien à ajouter dans
       index.html.

   POUR DÉBLOQUER UNE CARTE DEPUIS N'IMPORTE QUEL AUTRE FICHIER :
     if (window.cannelleUnlockPhoto) window.cannelleUnlockPhoto('cle');
   POUR DONNER DES BOOSTERS / FRAGMENTS :
     window.cannelleGiveBoosters(1, 'Victoire au Morpion');
     window.cannelleGiveFragments(10, 'Bonus');   (ancien nom cannelleGiveCroquettes toujours accepté)
   POUR LA GRANDE ROUE (draw.js) :
     window.cannelleAlbumDrawCard('rare')   → tire une vraie carte de l'album
     window.cannelleAlbumCardInfo('cle')    → nom, image, rareté d'une carte
     window.cannelleAlbumBoosterStock()     → boosters offerts en attente
     window.cannelleAlbumTakeBooster()      → en consomme un (true si ok)
   ============================================================ */

(function () {
  'use strict';

  // Dossier de ce fichier : sert à charger arene.js juste à côté
  const AL_SCRIPT_DIR = (document.currentScript && document.currentScript.src)
    ? document.currentScript.src.replace(/[^/]*$/, '') : 'js/';

  const AL_IMG_DIR = 'images/album/';
  const AL_STORAGE_KEY = 'cannelleAlbumUnlocked';

  /* ============================================================
     1. RARETÉS ET CARTES
     ============================================================ */

  const AL_RARITY = {
    commune:    { label: 'Commune',    plural: 'Communes',    bg: 'linear-gradient(135deg, #8DBBE8, #3D78BF)', color: '#7FB0E3', order: 0 },
    rare:       { label: 'Rare',       plural: 'Rares',       bg: 'linear-gradient(135deg, #F7DA7A, #D9A02A)', color: '#F2C94C', order: 1 },
    epique:     { label: 'Épique',     plural: 'Épiques',     bg: 'linear-gradient(135deg, #D2A6EA, #7B3F9E)', color: '#C18BE0', order: 2 },
    legendaire: { label: 'Légendaire', plural: 'Légendaires', bg: 'linear-gradient(135deg, #FF7A7A, #F2C94C, #6BCB77, #4D96FF, #B37FD1)', color: '#FF9B7A', order: 3 }
  };
  const AL_CARD_BACK_IMG = 'carte-dos.png'; // dos des cartes (révélation d'une nouvelle carte)

  /* ============================================================
     1bis. RÉGLAGES DU JEU (stats, boosters, fragments)
     ============================================================ */

  // ---------- STATS DES CARTES ----------
  // Tu choisis l'ATTAQUE de chaque carte (et le pouvoir des Épiques).
  // Les POINTS DE VIE se calculent tout seuls pour garder l'équilibre :
  // plus une carte attaque fort, moins elle a de PV (voir alPvFor plus bas).
  // Plage d'attaque conseillée : Commune 15–60, Rare 20–80, Épique 30–100, Légendaire 45–140.
  const AL_BALANCE = {
    commune:    { K: 2600, min: 15, max: 60 },
    rare:       { K: 4000, min: 20, max: 80 },
    epique:     { K: 6000, min: 30, max: 100 },
    legendaire: { K: 9000, min: 45, max: 140 }
  };
  const AL_PV_CURVE = 0.85;          // < 1 : adoucit les extrêmes (tanks un peu moins increvables)
  // clé de la carte : [attaque, pouvoir]  (pouvoir seulement pour les Épiques : 'soin' | 'bouclier' | 'double')
  const AL_CARD_STATS = {
    'visite-accueil': [50],
    'temps-site': [40],
    'visite-jeux': [60, 'soin'],
    'visite-boutique': [35],
    'boutique-fiche': [45],
    'secret-8': [20],
    'boutique-panier': [30],
    'visite-blog': [70, 'double'],
    'secret-4': [45],
    'secret-7': [40],
    'boutique-commande': [45],
    'secret-5': [40],
    'secret-11': [20],
    'toutes-pages': [30],
    'secret-3': [50],
    'secret-6': [50],
    'visite-petition': [35],
    'secret-9': [55],
    'secret-10': [30],
    'secret-2': [75, 'bouclier'],
    'secret-12': [70],
    'secret-logo': [40],
    'collection-26-mecha-boston': [50],
    'collection-27-le-nugget-au-musee': [30],
    'collection-28-tung-tung-cannelle': [50, 'bouclier'],
    'collection-29-au-balcon': [45],
    'collection-30-cannelle-poisson': [60],
    'collection-31-cannelle-en-or': [95],
    'collection-32-anatomie-de-cannelle': [35],
    'collection-33-graffiti': [25],
    'collection-34-devant-les-formule-1': [55],
    'collection-35-la-sieste-au-ventre-rond': [20],
    'collection-36-le-dragon-peureux': [55],
    'collection-37-la-joconde': [60, 'soin'],
    'collection-38-la-nuit-etoilee': [55],
    'collection-39-le-billet-de-50-euros': [40],
    'collection-40-cannelle-lego': [40],
    'collection-41-cannelle-pharaon': [40],
    'collection-42-gilet-jaune': [55, 'soin'],
    'collection-43-cannelle-loup-garou': [60],
    'collection-44-illusion-de-paysage': [20],
    'collection-45-sculpture-en-ballons': [50],
    'collection-46-flashee-par-le-radar': [60],
    'collection-47-la-pepite-doree': [40],
    'collection-48-la-grande-vague': [40],
    'collection-49-art-prehistorique': [40],
    'collection-50-chronophotographie': [30],
    'collection-51-porcelaine-kintsugi': [50],
    'collection-52-sculpture-de-sable': [25],
    'collection-53-sur-la-lune': [40],
    'collection-54-art-nouveau': [40],
    'collection-55-vision-thermique': [50],
    'collection-56-gargouille-en-pierre': [30],
    'collection-57-sculpture-en-chocolat': [30],
    'collection-58-sous-la-lumiere-de-lovni': [50, 'double'],
    'collection-59-sur-le-fil-du-cirque': [45],
    'collection-60-tapisserie-medievale': [35],
    'collection-61-herbier-de-feuilles': [30],
    'collection-62-cannelle-en-negatif': [50],
    'collection-63-les-roles-inverses': [45],
    'collection-64-cannelle-noire': [40],
    'collection-65-cannelle-blanche': [40],
    'collection-66-cannelle-brune': [40],
    'collection-67-cannelle-a-poils-longs': [60],
    'collection-68-la-prairie-des-hot-dogs': [90, 'double'],
    'collection-69-cannelle-saucisse': [30],
    'collection-70-cannelle-sur-roulettes': [45],
    'collection-71-cannelle-einstein': [45, 'double'],
    'collection-72-cannelle-en-pixel-art': [45],
    'collection-73-cannelle-retro-8-bits': [50],
    'collection-74-cannelle-fraise': [75, 'bouclier'],
    'collection-75-cannelle-sans-poils': [45],
    'collection-76-cannelle-titan-colossal': [30, 'soin'],
    'collection-77-cannelle-au-jardin-chinois': [30],
    'collection-78-cannelle-retro-a-paris': [70],
    'collection-79-cannelle-et-xiaomimi': [110],
    'collection-80-cannelle-clin-dil': [55],
    'collection-81-cannelle-noire-au-visage-humain': [65],
    'collection-82-cannelle-vampire': [60],
    'collection-83-cannelle-sous-le-voile-blanc': [50],
    'collection-84-cannelle-jouet-a-ressort': [20],
    'collection-85-cannelle-mini-p-e-k-k-a': [100, 'double'],
    'collection-86-cannelle-phoque': [60, 'double'],
    'collection-87-cannelle-au-fedora': [80],
    'collection-88-cannelle-sous-la-couverture-rose': [55],
    'collection-89-cannelle-bebe-dans-un-chou': [35, 'bouclier'],
    'collection-90-cannelle-en-meditation': [25],
    'collection-91-cannelle-au-chapeau-et-a-la-barbe-noire': [90, 'bouclier'],
    'collection-92-cannelle-bebe-au-gateau-dans-le-frigo': [60, 'bouclier'],
    'collection-93-cannelle-et-les-mandarines-en-equilibre': [55],
    'collection-94-cannelle-aux-levres-humaines': [40],
    'collection-95-cannelle-bebe-au-casque-dans-un-reve': [40],
    'collection-96-cannelle-en-appel-video': [35],
    'collection-97-cannelle-et-la-voiture-de-police': [20],
    'collection-98-cannelle-au-commissariat': [50],
    'collection-99-cannelle-et-son-ami-de-dos': [80],
    'collection-100-cannelle-dans-les-nuages': [20],
    'collection-101-cannelle-disco': [60],
    'collection-102-cannelle-a-la-plage': [30],
    // Nouvelle collection : les amis de Cannelle et les mèmes.
    'collection-103-shelby': [45],
    'collection-104-shelbette': [50],
    'collection-105-shelby-bebe': [40, "soin"],
    'collection-106-shelby-pirate': [65],
    'collection-107-rox': [40],
    'collection-108-rox-cosplay-biscotte': [55],
    'collection-109-rox-bebe': [45, "bouclier"],
    'collection-110-tommy': [55],
    'collection-111-tommy-cosplay-lion': [85, "double"],
    'collection-112-tommy-bebe': [40, "soin"],
    'collection-113-piou-piou': [30],
    'collection-114-piou-piou-bebe': [25],
    'collection-115-garry': [35, "bouclier"],
    'collection-116-snowy': [60, "soin"],
    'collection-117-avengers': [110],
    'collection-118-cannelle-permis-b': [45],
    'collection-119-cannelle-montre-lheure': [60],
    'collection-120-cannelle-cleopatre': [75, "bouclier"],
  };
  // Pouvoirs : les Épiques en ont un, les Légendaires ont l'Ultime
  const AL_POWERS = {
    soin:     { name: 'Soin',          desc: 'Après chaque attaque, récupère 15 % de ses PV.' },
    bouclier: { name: 'Bouclier',      desc: 'Subit 15 % de dégâts en moins à chaque coup reçu.' },
    double:   { name: 'Double frappe', desc: '1 chance sur 3 de frapper deux fois.' },
    ultime:   { name: 'Ultime',        desc: 'Une fois par partie, pour 3 énergies : frappe la carte de combat adverse, et tout son banc à moitié.' }
  };
  const AL_EPIC_POWERS = ['soin', 'bouclier', 'double'];
  const AL_SHINY_BONUS = 0.10;       // brillante : +10 % d'attaque et de PV
  const AL_SHINY_CHANCE = 0.10;      // 1 chance sur 10
  const AL_NO_SHINY = ['legendaire']; // raretés qui ne peuvent jamais être brillantes

  // Boosters : chances par emplacement (en %)
  const AL_BOOSTER_SIZE = 3;
  const AL_COMMON_CURSOR_CHANCE = 0.25; // parmi les emplacements de rareté commune
  const AL_DROP_NORMAL = { commune: 62, rare: 28, epique: 8, legendaire: 2 };
  const AL_DROP_LAST   = { commune: 0,  rare: 70, epique: 24, legendaire: 6 };  // 3e carte : au moins Rare
  const AL_PITY_LEGENDARY = 15;      // Légendaire garantie après 15 boosters sans en avoir eu
  const AL_WELCOME_BOOSTERS = 1;     // offert à la toute première visite
  const AL_DAILY_BOOSTERS = 0;       // le booster du jour est celui de la Grande Roue (un seul par jour)

  // Fragments : gain par doublon / prix pour rendre une carte brillante
  const AL_DUST_GAIN = { commune: 15, rare: 30, epique: 60, legendaire: 150 }; // (22 nov. : recalé pour un album complet en 1 à 2 mois)
  // Atelier : prix pour fabriquer une carte manquante, en fragments
  const AL_CRAFT_COST = { commune: 60, rare: 120, epique: 240, legendaire: 300 };
  const AL_SHINY_COST = { commune: 100, rare: 200, epique: 400, legendaire: 1000 };

  // Rareté complétée : récompense
  const AL_SET_REWARD_BOOSTERS = 2;
  const AL_SET_TITLES = {
    commune: 'Collectionneuse',
    rare: 'Chasseuse de raretés',
    epique: 'Héroïne épique',
    legendaire: 'Légende de Cannelle World'
  };

  // Ancien rangement par univers : plus affiché, gardé pour la compatibilité
  const AL_UNIVERSES = {
  "quotidien": {
    "name": "Instants de Cannelle",
    "tag": "Des caméras, des grimaces et quelques nuggets.",
    "color": "#D9964F"
  },
  "arts": {
    "name": "Cannelle dans les arts",
    "tag": "Papier, verre, peinture et coups de crayon.",
    "color": "#C18BE0"
  },
  "merveilles": {
    "name": "Petites et grandes merveilles",
    "tag": "De la paume d’une main à la Voie lactée.",
    "color": "#79BFCB"
  },
  "jeux": {
    "name": "Jeux et animés",
    "tag": "Des univers familiers, une héroïne reconnaissable.",
    "color": "#E8C06A"
  }
};

  const ALBUM_PHOTOS = [
  {
    "key": "visite-accueil",
    "img": "cannelle-02-ombres.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle ombre chinoise",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Un profil, deux oreilles : même son ombre se reconnaît."
  },
  {
    "key": "temps-site",
    "img": "cannelle-03-minuscule.webp",
    "univers": "merveilles",
    "rarity": "commune",
    "name": "Cannelle XXS",
    "condition": "Rester un petit moment sur le site…",
    "desc": "Un tout petit Cannelle endormi dans une main."
  },
  {
    "key": "visite-jeux",
    "img": "cannelle-04-nintendogs.webp",
    "univers": "jeux",
    "rarity": "epique",
    "name": "Cannelle Nintendogs",
    "condition": "Ouvrir la page Mini-jeux",
    "desc": "Cannelle, Shelby et Tommy réunis sur Nintendo DS."
  },
  {
    "key": "visite-boutique",
    "img": "cannelle-05-origami.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle origami",
    "condition": "Ouvrir la page Boutique",
    "desc": "Quelques plis de papier blanc et ses grandes oreilles apparaissent."
  },
  {
    "key": "boutique-fiche",
    "img": "cannelle-06-carte-dechiree.webp",
    "univers": "merveilles",
    "rarity": "commune",
    "name": "Cannelle hors du cadre",
    "condition": "Ouvrir la fiche d'un produit dans la boutique",
    "desc": "La collection ne suffit plus : Cannelle passe de l’autre côté."
  },
  {
    "key": "secret-8",
    "img": "cannelle-07-nuage.webp",
    "univers": "merveilles",
    "rarity": "commune",
    "name": "Cannelle nuage",
    "condition": "Secret à découvrir…",
    "desc": "Un petit air familier traverse le ciel."
  },
  {
    "key": "boutique-panier",
    "img": "cannelle-08-peluche.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle gros lot",
    "condition": "Ajouter un produit au panier",
    "desc": "Une peluche Cannelle attend parmi les autres lots."
  },
  {
    "key": "visite-blog",
    "img": "cannelle-09-amour-sucre.webp",
    "univers": "jeux",
    "rarity": "epique",
    "name": "Cannelle Amour Sucré",
    "condition": "Ouvrir la page Actualité",
    "desc": "Une rencontre inattendue dans les couloirs du lycée."
  },
  {
    "key": "secret-4",
    "img": "cannelle-10-musee.webp",
    "univers": "arts",
    "rarity": "rare",
    "name": "Cannelle squelette",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Une silhouette familière dans les vitrines du musée."
  },
  {
    "key": "secret-7",
    "img": "cannelle-11-reflet.webp",
    "univers": "merveilles",
    "rarity": "commune",
    "name": "Cannelle reflet malicieux",
    "condition": "Secret à découvrir…",
    "desc": "Son reflet semble avoir sa propre idée de la séance photo."
  },
  {
    "key": "boutique-commande",
    "img": "cannelle-12-surveillance.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle pris en flagrant délit",
    "condition": "Aller jusqu'au bout d'une commande",
    "desc": "La caméra a tout enregistré."
  },
  {
    "key": "secret-5",
    "img": "cannelle-13-vitrail.webp",
    "univers": "arts",
    "rarity": "rare",
    "name": "Cannelle vitrail",
    "condition": "Une pétition signée pourrait débloquer ceci",
    "desc": "Le soleil traverse le verre et colore le sol."
  },
  {
    "key": "secret-11",
    "img": "cannelle-15-parade.webp",
    "univers": "merveilles",
    "rarity": "commune",
    "name": "Cannelle parade",
    "condition": "Secret à découvrir…",
    "desc": "Cannelle prend de la hauteur parmi les ballons de la parade."
  },
  {
    "key": "toutes-pages",
    "img": "cannelle-16-constellation.webp",
    "univers": "merveilles",
    "rarity": "rare",
    "name": "Cannelle constellation",
    "condition": "Avoir visité toutes les pages du site",
    "desc": "Ses oreilles, ses yeux et son museau se devinent parmi les étoiles."
  },
  {
    "key": "secret-3",
    "img": "cannelle-17-dashcam.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle voleur de nuggets",
    "condition": "Quelque chose à débloquer du côté de Nuggets Blast",
    "desc": "Un passage devant la dashcam, le butin encore en bouche."
  },
  {
    "key": "secret-6",
    "img": "cannelle-19-halloween.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle Halloween",
    "condition": "Un article de l'actualité en dit peut-être plus",
    "desc": "La caméra de la porte accueille un drôle de visiteur pour Halloween."
  },
  {
    "key": "visite-petition",
    "img": "cannelle-20-photomaton.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle photomaton",
    "condition": "Ouvrir la page Pétitions",
    "desc": "Quatre poses et une patience très limitée."
  },
  {
    "key": "secret-9",
    "img": "cannelle-21-caricature.webp",
    "univers": "arts",
    "rarity": "rare",
    "name": "Cannelle caricature",
    "condition": "Secret à découvrir…",
    "desc": "L’artiste a surtout retenu les oreilles et le regard inquiet."
  },
  {
    "key": "secret-10",
    "img": "cannelle-22-papier-peint.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle papier peint",
    "condition": "Secret à découvrir…",
    "desc": "Cannelle se répète parmi les fleurs des années soixante-dix."
  },
  {
    "key": "secret-2",
    "img": "cannelle-23-identite-belge.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Cannelle Remili",
    "condition": "Une victoire au Morpion pourrait bien aider…",
    "desc": "Né le 28 août 2023. Signature : une empreinte de patte."
  },
  {
    "key": "secret-12",
    "img": "cannelle-24-kyubi.webp",
    "univers": "jeux",
    "rarity": "rare",
    "name": "Cannelle à neuf queues",
    "condition": "Bats Cannelle au Triomino en niveau Champion",
    "desc": "Le pelage de Cannelle, la puissance de Kyûbi et le rendu des premiers épisodes."
  },
  {
    "key": "secret-logo",
    "img": "cannelle-25-portrait-royal.webp",
    "univers": "arts",
    "rarity": "rare",
    "name": "Cannelle portrait royal",
    "condition": "Secret à découvrir…",
    "desc": "Une couronne, un manteau royal et son éternel air sérieux."
  },
  {
    "key": "collection-26-mecha-boston",
    "img": "cannelle-26-mecha-boston.webp",
    "univers": "jeux",
    "rarity": "commune",
    "name": "Cannelle mecha",
    "condition": "Ouvrir la page Mini-jeux",
    "desc": "Version 2.0 : châssis en métal, oreilles en titane, aucune envie d’obéir.",
    "unlockWith": "visite-jeux"
  },
  {
    "key": "collection-27-le-nugget-au-musee",
    "img": "cannelle-27-le-nugget-au-musee.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle artiste",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Un nugget scotché au mur : l’œuvre la plus chère de l’expo, selon lui.",
    "unlockWith": "secret-4"
  },
  {
    "key": "collection-28-tung-tung-cannelle",
    "img": "cannelle-28-tung-tung-cannelle.webp",
    "univers": "jeux",
    "rarity": "epique",
    "name": "Tung Tung Cannelle",
    "condition": "Ouvrir la page Mini-jeux",
    "desc": "Une batte, des yeux ronds et une balade nocturne qui fait un peu peur.",
    "unlockWith": "visite-jeux"
  },
  {
    "key": "collection-29-au-balcon",
    "img": "cannelle-29-au-balcon.webp",
    "univers": "arts",
    "rarity": "rare",
    "name": "Cannelle dictator",
    "condition": "Secret à découvrir…",
    "desc": "Un balcon, un micro et un discours que personne n’a demandé.",
    "unlockWith": "secret-logo"
  },
  {
    "key": "collection-30-cannelle-poisson",
    "img": "cannelle-30-cannelle-poisson.webp",
    "univers": "merveilles",
    "rarity": "commune",
    "name": "Poinnelle",
    "condition": "Secret à découvrir…",
    "desc": "Moitié Cannelle, moitié poisson, entièrement à l’aise sous l’eau.",
    "unlockWith": "secret-8"
  },
  {
    "key": "collection-31-cannelle-en-or",
    "img": "cannelle-31-cannelle-en-or.webp",
    "univers": "arts",
    "rarity": "legendaire",
    "name": "Cannelle gold",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Coulé dans l’or massif : le plus précieux de toute la collection.",
    "unlockWith": "secret-4"
  },
  {
    "key": "collection-32-anatomie-de-cannelle",
    "img": "cannelle-32-anatomie-de-cannelle.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle anatomie",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Oreilles, cœur, estomac : tout est étiqueté, sauf sa malice.",
    "unlockWith": "secret-4"
  },
  {
    "key": "collection-33-graffiti",
    "img": "cannelle-33-graffiti.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle graffiti",
    "condition": "Ouvrir la page Actualité",
    "desc": "Peint en grand sur un mur de la ville, il surveille le quartier.",
    "unlockWith": "visite-blog"
  },
  {
    "key": "collection-34-devant-les-formule-1",
    "img": "cannelle-34-devant-les-formule-1.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle champion de course",
    "condition": "Quelque chose à débloquer du côté de Nuggets Blast",
    "desc": "En tête du Grand Prix, les Formule 1 n’arrivent pas à suivre.",
    "unlockWith": "secret-3"
  },
  {
    "key": "collection-35-la-sieste-au-ventre-rond",
    "img": "cannelle-35-la-sieste-au-ventre-rond.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle full of milk",
    "condition": "Rester un petit moment sur le site…",
    "desc": "Le bol est renversé, le ventre est plein, la sieste peut commencer.",
    "unlockWith": "temps-site"
  },
  {
    "key": "collection-36-le-dragon-peureux",
    "img": "cannelle-36-le-dragon-peureux.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Le dragon peureux",
    "condition": "Bats Cannelle au Triomino en niveau Champion",
    "desc": "Un dragon immense… caché derrière son rocher face à un petit chien.",
    "unlockWith": "secret-12"
  },
  {
    "key": "collection-37-la-joconde",
    "img": "cannelle-37-la-joconde.webp",
    "univers": "arts",
    "rarity": "epique",
    "name": "La Cannelle",
    "condition": "Secret à découvrir…",
    "desc": "Le sourire le plus mystérieux du Louvre a maintenant de grandes oreilles.",
    "unlockWith": "secret-logo"
  },
  {
    "key": "collection-38-la-nuit-etoilee",
    "img": "cannelle-38-la-nuit-etoilee.webp",
    "univers": "arts",
    "rarity": "rare",
    "name": "Cannelle Nuit étoilée",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Assis sous le ciel tourbillonnant de Van Gogh, il compte les étoiles.",
    "unlockWith": "secret-4"
  },
  {
    "key": "collection-39-le-billet-de-50-euros",
    "img": "cannelle-39-le-billet-de-50-euros.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle billet",
    "condition": "Ouvrir la page Boutique",
    "desc": "Le seul billet de 50 € qu’on refuse de dépenser.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-40-cannelle-lego",
    "img": "cannelle-40-cannelle-lego.webp",
    "univers": "jeux",
    "rarity": "commune",
    "name": "Cannelle LEGO",
    "condition": "Ouvrir la page Mini-jeux",
    "desc": "Boîte officielle, 12 ans et plus, montage brique par brique.",
    "unlockWith": "visite-jeux"
  },
  {
    "key": "collection-41-cannelle-pharaon",
    "img": "cannelle-41-cannelle-pharaon.webp",
    "univers": "arts",
    "rarity": "rare",
    "name": "Cannelle pharaon",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Gravé sur les murs d’un temple, entouré de hiéroglyphes.",
    "unlockWith": "secret-4"
  },
  {
    "key": "collection-42-gilet-jaune",
    "img": "cannelle-42-gilet-jaune.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Cannelle gilet jaune",
    "condition": "Ouvrir la page Pétitions",
    "desc": "Au rond-point, une seule revendication : plus de nuggets !",
    "unlockWith": "visite-petition"
  },
  {
    "key": "collection-43-cannelle-loup-garou",
    "img": "cannelle-43-cannelle-loup-garou.webp",
    "univers": "merveilles",
    "rarity": "rare",
    "name": "Cannelle-garou",
    "condition": "Un article de l'actualité en dit peut-être plus",
    "desc": "La pleine lune se lève, et le petit chien n’est plus si petit.",
    "unlockWith": "secret-6"
  },
  {
    "key": "collection-44-illusion-de-paysage",
    "img": "cannelle-44-illusion-de-paysage.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle illusion",
    "condition": "Secret à découvrir…",
    "desc": "Regarde bien la montagne : c’est lui qui te regarde.",
    "unlockWith": "secret-8"
  },
  {
    "key": "collection-45-sculpture-en-ballons",
    "img": "cannelle-45-sculpture-en-ballons.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle ballons",
    "condition": "Secret à découvrir…",
    "desc": "Quelques ballons tordus avec soin, et voilà le roi de la fête.",
    "unlockWith": "secret-11"
  },
  {
    "key": "collection-46-flashee-par-le-radar",
    "img": "cannelle-46-flashee-par-le-radar.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle amende",
    "condition": "Quelque chose à débloquer du côté de Nuggets Blast",
    "desc": "Flashé à 187 km/h sur l’autoroute. Le permis à points tremble.",
    "unlockWith": "secret-3"
  },
  {
    "key": "collection-47-la-pepite-doree",
    "img": "cannelle-47-la-pepite-doree.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle médiéval",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Enluminé par les moines, il garde une pépite dorée comme un trésor.",
    "unlockWith": "secret-4"
  },
  {
    "key": "collection-48-la-grande-vague",
    "img": "cannelle-48-la-grande-vague.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle fresque japonaise",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Face à la grande vague de Kanagawa, il ne recule pas d’un pas.",
    "unlockWith": "secret-4"
  },
  {
    "key": "collection-49-art-prehistorique",
    "img": "cannelle-49-art-prehistorique.webp",
    "univers": "arts",
    "rarity": "rare",
    "name": "Cannelle art préhistorique",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Peint sur la paroi d’une grotte, il y a très, très longtemps.",
    "unlockWith": "secret-4"
  },
  {
    "key": "collection-50-chronophotographie",
    "img": "cannelle-50-chronophotographie.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle chronophotographie",
    "condition": "Ouvrir la page Actualité",
    "desc": "Six images pour décomposer un saut parfait.",
    "unlockWith": "visite-blog"
  },
  {
    "key": "collection-51-porcelaine-kintsugi",
    "img": "cannelle-51-porcelaine-kintsugi.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle porcelaine kintsugi",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Brisé puis réparé à l’or : encore plus beau qu’avant.",
    "unlockWith": "secret-4"
  },
  {
    "key": "collection-52-sculpture-de-sable",
    "img": "cannelle-52-sculpture-de-sable.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle sculpture de sable",
    "condition": "Secret à découvrir…",
    "desc": "Sculpté sur la plage, à admirer avant la marée haute.",
    "unlockWith": "secret-8"
  },
  {
    "key": "collection-53-sur-la-lune",
    "img": "cannelle-53-sur-la-lune.webp",
    "univers": "merveilles",
    "rarity": "commune",
    "name": "Cannelle sur la Lune",
    "condition": "Avoir visité toutes les pages du site",
    "desc": "Un petit bond pour un chien, un grand bond pour Cannelle World.",
    "unlockWith": "toutes-pages"
  },
  {
    "key": "collection-54-art-nouveau",
    "img": "cannelle-54-art-nouveau.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle Art nouveau",
    "condition": "Ouvrir la page Actualité",
    "desc": "Des iris, des courbes et une pose digne d’une affiche de Mucha.",
    "unlockWith": "visite-blog"
  },
  {
    "key": "collection-55-vision-thermique",
    "img": "cannelle-55-vision-thermique.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle vision thermique",
    "condition": "Quelque chose à débloquer du côté de Nuggets Blast",
    "desc": "Même dans le noir complet, impossible de passer inaperçu.",
    "unlockWith": "secret-3"
  },
  {
    "key": "collection-56-gargouille-en-pierre",
    "img": "cannelle-56-gargouille-en-pierre.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle gargouille",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Perché sur la cathédrale, il veille sur Paris depuis des siècles.",
    "unlockWith": "secret-4"
  },
  {
    "key": "collection-57-sculpture-en-chocolat",
    "img": "cannelle-57-sculpture-en-chocolat.webp",
    "univers": "arts",
    "rarity": "rare",
    "name": "Cannelle sculpture en chocolat",
    "condition": "Ouvrir la page Boutique",
    "desc": "En vitrine chez le chocolatier. Interdit de croquer les oreilles.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-58-sous-la-lumiere-de-lovni",
    "img": "cannelle-58-sous-la-lumiere-de-lovni.webp",
    "univers": "merveilles",
    "rarity": "epique",
    "name": "Cannelle sous la lumière de l’OVNI",
    "condition": "Avoir visité toutes les pages du site",
    "desc": "Une lumière dans le ciel, et Cannelle commence à flotter.",
    "unlockWith": "toutes-pages"
  },
  {
    "key": "collection-59-sur-le-fil-du-cirque",
    "img": "cannelle-59-sur-le-fil-du-cirque.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle bête de cirque",
    "condition": "Secret à découvrir…",
    "desc": "Sur le fil, sous le chapiteau, toute la foule retient son souffle.",
    "unlockWith": "secret-11"
  },
  {
    "key": "collection-60-tapisserie-medievale",
    "img": "cannelle-60-tapisserie-medievale.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle tapisserie médiévale",
    "condition": "Le Triomino cache peut-être un secret",
    "desc": "Brodé au fil de laine, il court au pied du château.",
    "unlockWith": "secret-4"
  },
  {
    "key": "collection-61-herbier-de-feuilles",
    "img": "cannelle-61-herbier-de-feuilles.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle herbier de feuilles",
    "condition": "Secret à découvrir…",
    "desc": "Un Cannelle d’automne, assemblé feuille après feuille.",
    "unlockWith": "secret-8"
  },
  {
    "key": "collection-62-cannelle-en-negatif",
    "img": "cannelle-62-cannelle-en-negatif.webp",
    "univers": "arts",
    "rarity": "commune",
    "name": "Cannelle en négatif",
    "condition": "Ouvrir la page Actualité",
    "desc": "Les couleurs à l’envers, le regard toujours aussi sérieux.",
    "unlockWith": "visite-blog"
  },
  {
    "key": "collection-63-les-roles-inverses",
    "img": "cannelle-63-les-roles-inverses.webp",
    "univers": "merveilles",
    "rarity": "commune",
    "name": "Cannelle inversé",
    "condition": "Aller jusqu'au bout d'une commande",
    "desc": "Pour une fois, c’est le nugget qui a faim.",
    "unlockWith": "boutique-commande"
  },
  {
    "key": "collection-64-cannelle-noire",
    "img": "cannelle-64-cannelle-noire.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle noir",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Le même Cannelle, version pelage de nuit.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-65-cannelle-blanche",
    "img": "cannelle-65-cannelle-blanche.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle blanc",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Le même Cannelle, version neige.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-66-cannelle-brune",
    "img": "cannelle-66-cannelle-brune.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle brun",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Le même Cannelle, version chocolat.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-67-cannelle-a-poils-longs",
    "img": "cannelle-67-cannelle-a-poils-longs.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle à poils longs",
    "condition": "Rester un petit moment sur le site…",
    "desc": "S’il avait des poils longs, il ressemblerait à ça.",
    "unlockWith": "temps-site"
  },
  {
    "key": "collection-68-la-prairie-des-hot-dogs",
    "img": "cannelle-68-la-prairie-des-hot-dogs.webp",
    "univers": "merveilles",
    "rarity": "epique",
    "name": "Cannelle prairie des hot-dogs",
    "condition": "Aller jusqu'au bout d'une commande",
    "desc": "Au coucher du soleil, des dizaines de Cannelle-hot-dogs en liberté.",
    "unlockWith": "boutique-commande"
  },
  {
    "key": "collection-69-cannelle-saucisse",
    "img": "cannelle-69-cannelle-saucisse.webp",
    "univers": "merveilles",
    "rarity": "rare",
    "name": "Cannelle chien saucisse",
    "condition": "Ouvrir la page Boutique",
    "desc": "Moitié chien, moitié saucisse, prêt pour le barbecue.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-70-cannelle-sur-roulettes",
    "img": "cannelle-70-cannelle-sur-roulettes.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle handic",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Deux roues, un grand sourire, et rien ne l’arrête.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-71-cannelle-einstein",
    "img": "cannelle-71-cannelle-einstein.webp",
    "univers": "arts",
    "rarity": "epique",
    "name": "Cannelle Einstein",
    "condition": "Ouvrir la page Actualité",
    "desc": "La langue tirée et les poils en bataille : E = mc² + croquettes.",
    "unlockWith": "visite-blog"
  },
  {
    "key": "collection-72-cannelle-en-pixel-art",
    "img": "cannelle-72-cannelle-en-pixel-art.webp",
    "univers": "jeux",
    "rarity": "commune",
    "name": "Cannelle pixel art",
    "condition": "Ouvrir la page Mini-jeux",
    "desc": "Une balade en pixels, au milieu des fleurs.",
    "unlockWith": "visite-jeux"
  },
  {
    "key": "collection-73-cannelle-retro-8-bits",
    "img": "cannelle-73-cannelle-retro-8-bits.webp",
    "univers": "jeux",
    "rarity": "commune",
    "name": "Cannelle rétro",
    "condition": "Ouvrir la page Mini-jeux",
    "desc": "Héros d’un jeu 8 bits. Appuie sur A pour lui donner un nugget.",
    "unlockWith": "visite-jeux"
  },
  {
    "key": "collection-74-cannelle-fraise",
    "img": "cannelle-74-cannelle-fraise.webp",
    "univers": "merveilles",
    "rarity": "epique",
    "name": "Strawberry Cannelle",
    "condition": "Ouvrir la page Boutique",
    "desc": "Rouge, piqué de petits grains et couronné de feuilles.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-75-cannelle-sans-poils",
    "img": "cannelle-75-cannelle-sans-poils.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle sans poils",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "S’il n’avait plus de poils, il ressemblerait à ça.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-76-cannelle-titan-colossal",
    "img": "cannelle-76-cannelle-titan-colossal.webp",
    "univers": "jeux",
    "rarity": "epique",
    "name": "Cannelle colossal",
    "condition": "Ouvrir la page Mini-jeux",
    "desc": "Il dépasse les remparts d’une tête. Personne n’est en sécurité.",
    "unlockWith": "visite-jeux"
  },
  {
    "key": "collection-77-cannelle-au-jardin-chinois",
    "img": "cannelle-77-cannelle-au-jardin-chinois.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle au jardin chinois",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Chapeau de paille, pont de pierre et lotus : la sérénité totale.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-78-cannelle-retro-a-paris",
    "img": "cannelle-78-cannelle-retro-a-paris.webp",
    "univers": "arts",
    "rarity": "rare",
    "name": "Cannelle parisien",
    "condition": "Ouvrir la page Actualité",
    "desc": "Béret, moustache et tour Eiffel, dans un vieux dessin animé.",
    "unlockWith": "visite-blog"
  },
  {
    "key": "collection-79-cannelle-et-xiaomimi",
    "img": "cannelle-79-cannelle-et-xiaomimi.webp",
    "univers": "quotidien",
    "rarity": "legendaire",
    "name": "Cannelle x Xiaomimi",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Un chat, un chien, et une amitié à toute épreuve.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-80-cannelle-clin-dil",
    "img": "cannelle-80-cannelle-clin-dil.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle clin d’œil",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Un clin d’œil et un bout de langue : il sait qu’il est mignon.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-81-cannelle-noire-au-visage-humain",
    "img": "cannelle-81-cannelle-noire-au-visage-humain.webp",
    "univers": "merveilles",
    "rarity": "rare",
    "name": "Cannelle mog",
    "condition": "Ouvrir la page Boutique",
    "desc": "Un visage humain, un regard noir, et aucune envie de plaisanter.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-82-cannelle-vampire",
    "img": "cannelle-82-cannelle-vampire.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle vampire",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Une cape, un nœud papillon et deux petits crocs pour Halloween.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-83-cannelle-sous-le-voile-blanc",
    "img": "cannelle-83-cannelle-sous-le-voile-blanc.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle émirat",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Un voile blanc bien ajusté et de grands yeux très sérieux.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-84-cannelle-jouet-a-ressort",
    "img": "cannelle-84-cannelle-jouet-a-ressort.webp",
    "univers": "jeux",
    "rarity": "commune",
    "name": "Cannelle jouet à ressort",
    "condition": "Ouvrir la page Mini-jeux",
    "desc": "Un corps en ressort lumineux qui s’étire à l’infini.",
    "unlockWith": "visite-jeux"
  },
  {
    "key": "collection-85-cannelle-mini-p-e-k-k-a",
    "img": "cannelle-85-cannelle-mini-p-e-k-k-a.webp",
    "univers": "jeux",
    "rarity": "epique",
    "name": "Mini C.A.N.N.E.L.L.E",
    "condition": "Ouvrir la page Mini-jeux",
    "desc": "Une armure, une épée et des oreilles qui dépassent du casque.",
    "unlockWith": "visite-jeux"
  },
  {
    "key": "collection-86-cannelle-phoque",
    "img": "cannelle-86-cannelle-phoque.webp",
    "univers": "merveilles",
    "rarity": "epique",
    "name": "Cannelle phoque",
    "condition": "Ouvrir la page Boutique",
    "desc": "Allongé comme sur la banquise, des nageoires à la place des pattes.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-87-cannelle-au-fedora",
    "img": "cannelle-87-cannelle-au-fedora.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle malice",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Un fedora, un petit sourire en coin : il prépare quelque chose.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-88-cannelle-sous-la-couverture-rose",
    "img": "cannelle-88-cannelle-sous-la-couverture-rose.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle pipi au lit",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Le lit est défait et il ne dira rien.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-89-cannelle-bebe-dans-un-chou",
    "img": "cannelle-89-cannelle-bebe-dans-un-chou.webp",
    "univers": "merveilles",
    "rarity": "epique",
    "name": "Chou-Cannelle",
    "condition": "Ouvrir la page Boutique",
    "desc": "Les chiots ne naissent pas dans les choux… sauf lui.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-90-cannelle-en-meditation",
    "img": "cannelle-90-cannelle-en-meditation.webp",
    "univers": "merveilles",
    "rarity": "rare",
    "name": "Cannelle méditation",
    "condition": "Ouvrir la page Boutique",
    "desc": "En lévitation, les yeux fermés, plus rien ne peut l’atteindre.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-91-cannelle-au-chapeau-et-a-la-barbe-noire",
    "img": "cannelle-91-cannelle-au-chapeau-et-a-la-barbe-noire.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Cannelle juif",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Un grand chapeau noir et de longues mèches noires.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-92-cannelle-bebe-au-gateau-dans-le-frigo",
    "img": "cannelle-92-cannelle-bebe-au-gateau-dans-le-frigo.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Cannelle frigo",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Pris la tête dans le gâteau, au fond du frigo.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-93-cannelle-et-les-mandarines-en-equilibre",
    "img": "cannelle-93-cannelle-et-les-mandarines-en-equilibre.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle clown",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Trois mandarines sur la tête, sans bouger une oreille.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-94-cannelle-aux-levres-humaines",
    "img": "cannelle-94-cannelle-aux-levres-humaines.webp",
    "univers": "merveilles",
    "rarity": "rare",
    "name": "Cannelle selfie raté",
    "condition": "Ouvrir la page Boutique",
    "desc": "Le selfie le plus gênant de toute la galerie.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-95-cannelle-bebe-au-casque-dans-un-reve",
    "img": "cannelle-95-cannelle-bebe-au-casque-dans-un-reve.webp",
    "univers": "merveilles",
    "rarity": "rare",
    "name": "Cannelle paradis",
    "condition": "Ouvrir la page Boutique",
    "desc": "Casque sur les oreilles, il flotte dans un rêve arc-en-ciel.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-96-cannelle-en-appel-video",
    "img": "cannelle-96-cannelle-en-appel-video.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle réunion WhatsApp",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Quatre participants, et personne n’a allumé son micro.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-97-cannelle-et-la-voiture-de-police",
    "img": "cannelle-97-cannelle-et-la-voiture-de-police.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle voyou part 1",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Arrêté en pleine rue, direction la voiture de police.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-98-cannelle-au-commissariat",
    "img": "cannelle-98-cannelle-au-commissariat.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle voyou part 2",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Interrogatoire au commissariat. Il ne dira rien sans son avocat.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-99-cannelle-et-son-ami-de-dos",
    "img": "cannelle-99-cannelle-et-son-ami-de-dos.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle voyou part 3",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Libéré, il retrouve son complice dans la rue.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-100-cannelle-dans-les-nuages",
    "img": "cannelle-100-cannelle-dans-les-nuages.webp",
    "univers": "merveilles",
    "rarity": "rare",
    "name": "Cannelle dans les nuages",
    "condition": "Ouvrir la page Boutique",
    "desc": "Suspendu en plein ciel d’orage, sans aucune explication.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-101-cannelle-disco",
    "img": "cannelle-101-cannelle-disco.webp",
    "univers": "merveilles",
    "rarity": "rare",
    "name": "Cannelle disco",
    "condition": "Ouvrir la page Boutique",
    "desc": "Une boule à facettes vivante, en Crocs pailletées.",
    "unlockWith": "visite-boutique"
  },
  {
    "key": "collection-102-cannelle-a-la-plage",
    "img": "cannelle-102-cannelle-a-la-plage.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle XXL",
    "condition": "Faire défiler l'accueil jusqu'à la carte Pétitions",
    "desc": "Allongé sur le sable, toute la plage est à lui.",
    "unlockWith": "visite-accueil"
  },
  {
    "key": "collection-103-shelby",
    "img": "cannelle-103-shelby.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Shelby",
    "condition": "À trouver dans un booster",
    "desc": "Il n’a rien demandé. Il mérite quand même une friandise."
  },
  {
    "key": "collection-104-shelbette",
    "img": "cannelle-104-shelbette.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Shelbette",
    "condition": "À trouver dans un booster",
    "desc": "Un petit nœud rose, et soudain tout le salon lui appartient."
  },
  {
    "key": "collection-105-shelby-bebe",
    "img": "cannelle-105-shelby-bebe.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Shelby bébé",
    "condition": "À trouver dans un booster",
    "desc": "Trois centimètres de pattes, deux mètres de lit réservés."
  },
  {
    "key": "collection-106-shelby-pirate",
    "img": "cannelle-106-shelby-pirate.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Shelby pirate",
    "condition": "À trouver dans un booster",
    "desc": "Cap sur le trésor. S’il contient des croquettes, on ne partage pas."
  },
  {
    "key": "collection-107-rox",
    "img": "cannelle-107-rox.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Rox",
    "condition": "À trouver dans un booster",
    "desc": "Ses oreilles captent les conversations. Surtout celles qui parlent de lui."
  },
  {
    "key": "collection-108-rox-cosplay-biscotte",
    "img": "cannelle-108-rox-cosplay-biscotte.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Rox cosplay biscotte",
    "condition": "À trouver dans un booster",
    "desc": "Chevalier du petit-déjeuner, il ne craint que le beurre salé."
  },
  {
    "key": "collection-109-rox-bebe",
    "img": "cannelle-109-rox-bebe.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Rox bébé",
    "condition": "À trouver dans un booster",
    "desc": "Les oreilles sont encore en travaux. Le regard attendrissant fonctionne déjà."
  },
  {
    "key": "collection-110-tommy",
    "img": "cannelle-110-tommy.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Tommy",
    "condition": "À trouver dans un booster",
    "desc": "Une petite boule de poils, une très haute opinion de lui-même."
  },
  {
    "key": "collection-111-tommy-cosplay-lion",
    "img": "cannelle-111-tommy-cosplay-lion.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Tommy cosplay lion",
    "condition": "À trouver dans un booster",
    "desc": "Roi de la savane jusqu’au premier bruit d’aspirateur."
  },
  {
    "key": "collection-112-tommy-bebe",
    "img": "cannelle-112-tommy-bebe.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Tommy bébé",
    "condition": "À trouver dans un booster",
    "desc": "Il lève déjà la patte pour réclamer une deuxième histoire."
  },
  {
    "key": "collection-113-piou-piou",
    "img": "cannelle-113-piou-piou.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Piou piou",
    "condition": "À trouver dans un booster",
    "desc": "Installé au Mexique. Toujours le même refrain, avec un peu plus de soleil."
  },
  {
    "key": "collection-114-piou-piou-bebe",
    "img": "cannelle-114-piou-piou-bebe.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Piou piou bébé",
    "condition": "À trouver dans un booster",
    "desc": "À peine sorti de l’œuf, il réclame déjà le petit-déjeuner."
  },
  {
    "key": "collection-115-garry",
    "img": "cannelle-115-garry.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Garry",
    "condition": "À trouver dans un booster",
    "desc": "Villa, piscine, jardin : tout était compris. Sauf la ventilation."
  },
  {
    "key": "collection-116-snowy",
    "img": "cannelle-116-snowy.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Snowy",
    "condition": "À trouver dans un booster",
    "desc": "Sur le port de Tenerife, elle attend son yacht. Ou quelqu’un avec un sandwich."
  },
  {
    "key": "collection-117-avengers",
    "img": "cannelle-117-avengers.webp",
    "univers": "quotidien",
    "rarity": "legendaire",
    "name": "Avengers",
    "condition": "À trouver dans un booster",
    "desc": "Cinq héros, une mission : sauver le monde avant l’heure des croquettes."
  },
  {
    "key": "collection-118-cannelle-permis-b",
    "img": "cannelle-118-cannelle-permis-b.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle permis B",
    "condition": "À trouver dans un booster",
    "desc": "Zéro cheval sous le capot. Un chihuahua au volant. Tout le périphérique derrière."
  },
  {
    "key": "collection-119-cannelle-montre-lheure",
    "img": "cannelle-119-cannelle-montre-lheure.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle montre l’heure",
    "condition": "À trouver dans un booster",
    "desc": "Il ne dit rien. La gamelle aurait dû être remplie il y a sept minutes."
  },
  {
    "key": "collection-120-cannelle-cleopatre",
    "img": "cannelle-120-cannelle-cleopatre.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Cannelle Cléopâtre",
    "condition": "À trouver dans un booster",
    "desc": "Le Nil peut attendre. On lui apporte d’abord son coussin."
  },
  {
    "key": "collection-121-cannelle-et-ses-clones",
    "img": "cannelle-121-cannelle-et-ses-clones.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle et ses clones",
    "condition": "À trouver dans un booster",
    "desc": "Dix Cannelle, dix siestes. Toujours personne pour répondre quand on appelle."
  },
  {
    "key": "collection-122-cannelle-multivers",
    "img": "cannelle-122-cannelle-multivers.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle multivers",
    "condition": "À trouver dans un booster",
    "desc": "Dans tous les univers, il réclame la dernière crêpe."
  },
  {
    "key": "collection-123-cannelle-chef-dorchestre",
    "img": "cannelle-123-cannelle-chef-dorchestre.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle chef d’orchestre",
    "condition": "À trouver dans un booster",
    "desc": "Un silence, une baguette levée… et le solo du chien qui aboie trop tôt."
  },
  {
    "key": "collection-124-cannelle-pompier",
    "img": "cannelle-124-cannelle-pompier.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle pompier",
    "condition": "À trouver dans un booster",
    "desc": "Il éteint les incendies. Pour les crêpes brûlées, il arrive toujours trop tard."
  },
  {
    "key": "collection-125-cannelle-dans-la-foule",
    "img": "cannelle-125-cannelle-dans-la-foule.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle dans la foule",
    "condition": "À trouver dans un booster",
    "desc": "Cent chiens, un seul Cannelle. Secoue le paquet de friandises pour vérifier."
  },
  {
    "key": "collection-126-cannelle-originel",
    "img": "cannelle-126-cannelle-originel.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Cannelle Originel",
    "condition": "À trouver dans un booster",
    "desc": "Le premier de la lignée. Il avait déjà réservé la meilleure place près du feu."
  },
  {
    "key": "collection-127-cannelle-mascotte-de-cereales",
    "img": "cannelle-127-cannelle-mascotte-de-cereales.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle mascotte de céréales",
    "condition": "À trouver dans un booster",
    "desc": "Sur la boîte, il partage. Dans la vraie vie, beaucoup moins."
  },
  {
    "key": "collection-128-cannelle-ange-et-diable",
    "img": "cannelle-128-cannelle-ange-et-diable.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle ange et diable",
    "condition": "À trouver dans un booster",
    "desc": "L’ange dit non. Le diable dit oui. La crêpe attend le verdict."
  },
  {
    "key": "collection-129-cannelle-kangourou",
    "img": "cannelle-129-cannelle-kangourou.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle-kangourou",
    "condition": "À trouver dans un booster",
    "desc": "Une poche intégrée pour transporter son plus grand admirateur."
  },
  {
    "key": "collection-130-cannelle-pingouin",
    "img": "cannelle-130-cannelle-pingouin.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle-pingouin",
    "condition": "À trouver dans un booster",
    "desc": "Costume impeccable. Démarche nettement moins assurée."
  },
  {
    "key": "collection-131-cannelle-chevalier-medieval",
    "img": "cannelle-131-cannelle-chevalier-medieval.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle chevalier médiéval",
    "condition": "À trouver dans un booster",
    "desc": "Son épée défend le royaume. Son regard défend son assiette."
  },
  {
    "key": "collection-132-cannelle-cleopatre",
    "img": "cannelle-132-cannelle-cleopatre.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Cannelle Cléopâtre",
    "condition": "À trouver dans un booster",
    "desc": "Un éventail, trois serviteurs et toujours une crêpe qui tarde à arriver."
  },
  {
    "key": "collection-133-cannelle-napoleon",
    "img": "cannelle-133-cannelle-napoleon.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Cannelle Napoléon",
    "condition": "À trouver dans un booster",
    "desc": "Il franchit les Alpes. Son vrai objectif reste la cuisine de l’autre côté."
  },
  {
    "key": "collection-134-cannelle-en-pop-art",
    "img": "cannelle-134-cannelle-en-pop-art.webp",
    "univers": "quotidien",
    "rarity": "commune",
    "name": "Cannelle en pop art",
    "condition": "À trouver dans un booster",
    "desc": "Quatre couleurs, quatre regards, une seule obsession : le goûter."
  },
  {
    "key": "collection-135-cannelle-emo",
    "img": "cannelle-135-cannelle-emo.webp",
    "univers": "quotidien",
    "rarity": "rare",
    "name": "Cannelle emo",
    "condition": "À trouver dans un booster",
    "desc": "Personne ne le comprend. Surtout depuis que sa mèche cache la moitié de ses intentions."
  },
  {
    "key": "collection-136-cannelle-mogger",
    "img": "cannelle-136-cannelle-mogger.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Cannelle mogger",
    "condition": "À trouver dans un booster",
    "desc": "Il n’a pas changé de croquettes. Il a changé les standards."
  },
  {
    "key": "collection-137-cannelle-sigma",
    "img": "cannelle-137-cannelle-sigma.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Cannelle sigma",
    "condition": "À trouver dans un booster",
    "desc": "Il ne suit personne. Sauf la personne qui tient les crêpes."
  },
  {
    "key": "collection-138-cannelle-aura-1000",
    "img": "cannelle-138-cannelle-aura-1000.webp",
    "univers": "quotidien",
    "rarity": "legendaire",
    "name": "Cannelle aura +1000",
    "condition": "À trouver dans un booster",
    "desc": "Il a créé les univers. Puis il a demandé qui avait créé les crêpes."
  },
  {
    "key": "collection-139-cannelle-villain-arc",
    "img": "cannelle-139-cannelle-villain-arc.webp",
    "univers": "quotidien",
    "rarity": "epique",
    "name": "Cannelle villain arc",
    "condition": "À trouver dans un booster",
    "desc": "On lui a dit : « C’était la dernière crêpe. » Depuis, il a changé."
  }
];

  const AL_PAGE_VISIT_KEYS = ['visite-accueil', 'visite-jeux', 'visite-boutique', 'visite-blog', 'visite-petition'];
  // Actions « passives » (ouvrir une page ou une fiche, rester sur le site) : elles
  // restent suivies (le journal et « toutes les pages » s'en servent) mais ne
  // donnent rien, ni carte ni booster.
  const AL_NO_CARD_TRIGGERS = AL_PAGE_VISIT_KEYS.concat(['toutes-pages', 'temps-site', 'boutique-fiche']);
  const AL_BOOSTER_CONDITION = 'À trouver dans un booster';
  // Toutes les cartes se trouvent uniquement dans les boosters de la Grande Roue.
  // Seule exception : les cartes d'essai du mode créateur (brouillons), que
  // l'outil créateur débloque directement pour les tester.
  function alIsActionCard(p) { return !!p._draft || !!p.event; } // jamais dans un booster
  // Action spéciale (secret, boutique…) : elle ne donne plus rien, ni carte ni
  // booster. Pour offrir de nouveau un booster par action, mets 1 ici.
  const AL_ACTION_BOOSTERS = 0;
  function alIsSpecialAction(p) {
    return !p._draft && !p.unlockWith && AL_NO_CARD_TRIGGERS.indexOf(p.key) === -1 && p.key.indexOf('collection-') !== 0;
  }

  /* ============================================================
     1ter. BROUILLONS DU MODE CRÉATEUR (voir creator.js)
     ============================================================ */
  try {
    const draftPhotos = JSON.parse(localStorage.getItem('cannelleCreatorDraftPhotos') || '[]');
    draftPhotos.forEach(p => { if (p && p.key && !ALBUM_PHOTOS.some(x => x.key === p.key)) { p._draft = true; ALBUM_PHOTOS.push(p); } });
  } catch (e) { /* brouillon illisible : ignoré */ }

  /* Cartes de Noël : elles ne s'obtiennent qu'au calendrier de Noël (noel.js),
     jamais dans un booster ni à l'atelier. Elles n'apparaissent dans l'album
     qu'à partir du lancement de l'événement (10 décembre), ou si déjà obtenues. */
  const AL_NOEL_START = new Date(2026, 11, 10, 0, 0, 0).getTime();
  const AL_NOEL_CARDS = [
    { key: 'noel-01-pere-noel', rarity: 'rare', name: 'Cannelle, lutin en chef', desc: 'Il supervise l’atelier. Surtout la pause goûter.' },
    { key: 'noel-02-shelby-lutin', rarity: 'rare', name: 'Shelby Père Noël', desc: 'Elle a pris le costume au sérieux. Personne n’a osé lui dire non.' },
    { key: 'noel-03-neige', rarity: 'rare', name: 'Premiers flocons', desc: 'Il a goûté la neige. Verdict : ça manque de nuggets.' },
    { key: 'noel-04-renne', rarity: 'epique', name: 'Le renne vexé', desc: 'Il n’a rien demandé. Et pourtant, il a des bois.' },
    { key: 'noel-05-deballage', rarity: 'epique', name: 'Déballage express', desc: 'Record du monde : quatre secondes par paquet.' },
    { key: 'noel-06-chaussette', rarity: 'epique', name: 'Dans la chaussette', desc: 'Le plus beau cadeau était déjà dans la chaussette.' },
    { key: 'noel-07-duo-sapin', rarity: 'epique', name: 'Duo de Noël', desc: 'Pulls assortis, trêve signée. Jusqu’au dessert.' },
    { key: 'noel-08-traineau-legendaire', rarity: 'legendaire', name: 'Le traîneau de Cannelle', desc: 'Cette nuit, c’est lui qui fait la tournée.' }
  ];
  try {
    const owned = JSON.parse(localStorage.getItem(AL_STORAGE_KEY) || '[]');
    const noelOpen = Date.now() >= AL_NOEL_START;
    AL_NOEL_CARDS.forEach(c => {
      if ((noelOpen || owned.indexOf(c.key) !== -1) && !ALBUM_PHOTOS.some(x => x.key === c.key)) {
        ALBUM_PHOTOS.push(Object.assign({ img: c.key + '.webp', univers: 'quotidien', event: 'noel', condition: 'Calendrier de Noël' }, c));
      }
    });
  } catch (e) { /* stockage illisible : les cartes de Noël attendront */ }

  // Valeurs par défaut pour les cartes incomplètes (brouillons du créateur, oublis)
  ALBUM_PHOTOS.forEach(p => {
    if (!AL_UNIVERSES[p.univers]) p.univers = 'quotidien';
    if (!AL_RARITY[p.rarity]) p.rarity = 'commune';
    if (!p.name) p.name = p._label || 'Carte mystère';
    if (!p.desc) p.desc = '';
    // Les cartes qui ne se gagnent plus par une action affichent la bonne consigne
    if (!alIsActionCard(p)) p.condition = AL_BOOSTER_CONDITION;
  });

  // Numéro de la carte (ordre du tableau) + stats de combat calculées
  function alHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // PV = K / attaque, avec une courbe adoucie, arrondis à 5
  function alPvFor(rarity, atk) {
    const K = AL_BALANCE[rarity].K, mid = Math.sqrt(K);
    return Math.max(5, Math.round((K / mid) * Math.pow(mid / atk, AL_PV_CURVE) / 5) * 5);
  }
  ALBUM_PHOTOS.forEach((p, i) => {
    p.num = i + 1;
    const B = AL_BALANCE[p.rarity], h = alHash(p.key), set = AL_CARD_STATS[p.key];
    const mid = Math.round(Math.sqrt(B.K) / 5) * 5;           // carte sans stats : équilibrée
    p.atk = Math.min(B.max, Math.max(B.min, set ? +set[0] : mid));
    p.pv = alPvFor(p.rarity, p.atk);
    p.power = p.rarity === 'legendaire' ? 'ultime'
      : p.rarity === 'epique' ? (set && AL_POWERS[set[1]] && set[1] !== 'ultime' ? set[1] : AL_EPIC_POWERS[(h >>> 16) % AL_EPIC_POWERS.length])
      : null;
  });

  /* ============================================================
     2. CSS INJECTÉ (préfixe alx-)
     ============================================================ */

  const alStyle = document.createElement('style');
  alStyle.textContent = `
body:has(#album.active) { overflow-x: hidden; }
body:has(#album.active) footer.ft-footer { margin-top: 0; }
html.alx-lock, html.alx-lock body { overflow: hidden !important; }
.alx, .alx-v, .alx-bo, .alx-fs { --ink: #F4ECDD; --mute: #9FA6B8; --line: rgba(255,255,255,.1); --gold: #E8C06A; --gold2: #B8862F; --panel: rgba(255,255,255,.04);
  --atk: #E0574A; --pv: #AAB1BF; }
.alx { position: relative; isolation: isolate; width: 100vw; left: 50%; margin-left: -50vw; margin-top: -40px; margin-bottom: -80px; padding-bottom: 90px; min-height: 100vh;
  background: radial-gradient(70% 700px at 85% 55%, rgba(110,50,140,.10), transparent 70%), radial-gradient(70% 800px at 10% 100%, rgba(190,100,50,.10), transparent 70%), linear-gradient(180deg, #160E15 0%, #100E1A 38%, #0C0E19 100%);
  color: var(--ink); font-family: 'Nunito', system-ui, sans-serif; -webkit-font-smoothing: antialiased; overflow-x: clip; }
/* Fond : aurores cannelle / prune qui dérivent lentement, trame de losanges et grain très léger */
.alx-sky { position: absolute; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
.alx-sky::before { content: ""; position: absolute; left: -20%; right: -20%; top: -160px; height: 1500px;
  background: radial-gradient(34% 26% at 18% 10%, rgba(214,120,60,.40), transparent 70%), radial-gradient(30% 24% at 84% 8%, rgba(140,72,180,.40), transparent 70%), radial-gradient(40% 26% at 50% 50%, rgba(48,108,150,.18), transparent 70%), radial-gradient(30% 20% at 15% 85%, rgba(180,60,90,.16), transparent 70%);
  filter: blur(10px); animation: alxAurora 26s ease-in-out infinite alternate; }
@keyframes alxAurora { 0% { transform: translate3d(-3%, 0, 0) scale(1); } 50% { transform: translate3d(3%, 2%, 0) scale(1.06); } 100% { transform: translate3d(-1%, -2%, 0) scale(1.02); } }
.alx-sky::after { content: ""; position: absolute; inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='44'%3E%3Cpath d='M22 15l7 7-7 7-7-7z' fill='none' stroke='%23E8C06A' stroke-opacity='.045'/%3E%3C/svg%3E"), url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.07'/%3E%3C/svg%3E");
  -webkit-mask: linear-gradient(180deg, #000 0, rgba(0,0,0,.55) 700px, rgba(0,0,0,.25) 100%); mask: linear-gradient(180deg, #000 0, rgba(0,0,0,.55) 700px, rgba(0,0,0,.25) 100%); }
.alx-motes { position: absolute; inset: 0 0 auto; height: 900px; pointer-events: none; }
.alx-motes i { position: absolute; width: 3px; height: 3px; border-radius: 50%; background: #FFE3A8; box-shadow: 0 0 8px 2px rgba(255,210,130,.55); opacity: 0; animation: alxMote 9s ease-in-out infinite; }
@keyframes alxMote { 0% { opacity: 0; transform: translateY(20px); } 30%, 70% { opacity: .7; } 100% { opacity: 0; transform: translateY(-60px); } }
.alx-fs *, .alx-fs *::before, .alx-fs *::after, .alx *, .alx *::before, .alx *::after, .alx-v *, .alx-v *::before, .alx-v *::after, .alx-bo *, .alx-bo *::before, .alx-bo *::after { box-sizing: border-box; }
.alx button, .alx-v button, .alx-bo button, .alx select { font-family: inherit; }
.alx h1, .alx h2, .alx h3, .alx p, .alx-v h2, .alx-v p, .alx-bo h2, .alx-bo p { margin: 0; }
.alx-wrap { position: relative; max-width: 1240px; margin: 0 auto; padding: 40px 28px 0; }
/* Deux collections du musée : cartes de jeu et habillages du pointeur. */
.alx-museum-nav { display:flex; gap:8px; margin-bottom:26px; padding:5px; border:1px solid #e8c06a33; border-radius:18px; background:#101a2b; width:fit-content; }
.alx-museum-nav button { min-height:44px; border:0; border-radius:13px; padding:10px 24px; color:#aab5c9; background:transparent; font:800 .95rem 'Nunito',sans-serif; }
.alx-museum-nav button[aria-selected=true] { background:#e8c06a; color:#211908; }
.alx [role=tabpanel][hidden] { display:none!important; }
.alx-cursor-heading { display:flex; align-items:center; justify-content:space-between; gap:20px; flex-wrap:wrap; margin:6px 0 24px; }
.alx-cursor-heading h2 { margin:0 0 8px; font:700 clamp(1.7rem,3vw,2.4rem) Georgia,serif; color:#fff0ce; }
.alx-cursor-heading p { margin:0; max-width:620px; color:#aab5c9; line-height:1.6; font-size:.92rem; }
.alx-cursor-count { padding:10px 16px; border:1px solid #7fb0e355; border-radius:999px; color:#a9d4ff; font-weight:800; white-space:nowrap; }
.alx-cursor-origin { display:grid; grid-template-columns:180px 1fr; gap:28px; align-items:center; border:1px solid #e8c06a44; border-radius:22px; padding:26px; background:linear-gradient(135deg,#1f2d43,#101a2c); }
.alx-cursor-origin-art { min-height:160px; display:grid; place-items:center; border-radius:16px; background:radial-gradient(ellipse at center,#41546a55,transparent 70%); }
.alx-cursor-origin-art img { width:126px; height:126px; object-fit:contain; }
.alx-cursor-origin h3 { margin:5px 0 8px; font-size:1.4rem; color:#fff0ce; }
.alx-cursor-origin p { color:#acb9cc; line-height:1.5; margin:6px 0 16px; font-size:.9rem; }
.alx-cursor-colors { display:flex; align-items:center; flex-wrap:wrap; gap:10px; margin:15px 0; }
.alx-cursor-swatch { width:36px; height:36px; border-radius:50%; border:3px solid transparent; background:var(--swatch); background-clip:padding-box; box-shadow:inset 0 0 0 1px #ffffff44; }
.alx-cursor-swatch[aria-pressed=true] { border-color:#fff0ce; box-shadow:0 0 0 1px #e8c06a; }
.alx-cursor-picker { display:inline-flex; align-items:center; gap:9px; color:#e8dfcf; font-size:.86rem; }
.alx-cursor-picker input { width:42px; height:36px; padding:2px; border:1px solid #7d8ba2; background:#18253b; border-radius:8px; }
.alx-cursor-picker output { font:12px monospace; color:#abbad2; }
.alx-cursor-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:18px; margin:28px 0; }
.alx-cursor-skin { position:relative; min-width:0; padding:18px; display:flex; flex-direction:column; border:1px solid #546d8e66; border-radius:20px; background:linear-gradient(160deg,#1d2a40,#101929); }
.alx-cursor-skin.equipped { border-color:#e8c06a; box-shadow:0 0 0 1px #e8c06a55; }
.alx-cursor-rarity { align-self:flex-start; border-radius:999px; padding:4px 9px; color:#b4dbff; background:#4073a63d; font-size:.68rem; font-weight:900; letter-spacing:.08em; text-transform:uppercase; }
.alx-cursor-art { display:grid; place-items:center; height:145px; margin:8px 0; border-radius:14px; background:radial-gradient(ellipse at center,var(--cursor-tint),transparent 70%); }
.alx-cursor-art img { width:102px; height:102px; object-fit:contain; filter:drop-shadow(0 8px 10px #0005); }
.alx-cursor-skin h3 { font:700 1.2rem Georgia,serif; margin:0 0 8px; color:#f7edda; }
.alx-cursor-skin p { color:#a6b4cb; font-size:.82rem; line-height:1.5; margin:0 0 18px; flex:1; }
.alx-cursor-skin .alx-btn { width:100%; min-height:42px; justify-content:center; }
.alx-cursor-locked { display:flex; align-items:center; justify-content:center; gap:6px; min-height:42px; color:#a6b4cb; border:1px dashed #617593; border-radius:12px; font-size:.77rem; }
.alx-cursor-locked svg { width:14px; height:14px; }
.alx-cursor-actions { display:flex; flex-wrap:wrap; align-items:center; gap:12px; }
.alx-cursor-actions .alx-btn { min-height:44px; height:auto; padding:12px 18px; }
.alx-cursor-note { color:#95a7c1; font-size:.81rem; line-height:1.6; margin:16px 0; }
.alx-cursor-status { min-height:1.5em; color:#f2d493; font-size:.85rem; margin-top:12px; }
.alx-bo-cursor .alx-front { background:radial-gradient(ellipse at 50% 40%,#354a6c,#0d192b 75%); }
.alx-bo-cursor .alx-front img { position:absolute; inset:15% 15% auto; width:70%; height:60%; object-fit:contain; }
@media (max-width:1000px) { .alx-cursor-grid { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media (max-width:720px) { .alx-cursor-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }.alx-cursor-origin { grid-template-columns:100px 1fr; gap:14px; padding:18px; }.alx-cursor-origin-art img { width:94px; height:94px; } }
@media (max-width:440px) { .alx-cursor-origin { grid-template-columns:1fr; }.alx-cursor-origin-art { min-height:100px; }.alx-cursor-skin { padding:13px; }.alx-cursor-art { height:110px; }.alx-cursor-art img { width:84px; height:84px; }.alx-cursor-locked { font-size:.7rem; }.alx-museum-nav { width:100%; }.alx-museum-nav button { flex:1; } }

/* ---------- En-tête : tableau de bord (progression + ressources) ---------- */
.alx-hud { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 14px; padding: 0; }
.alx-panel { position: relative; border-radius: 22px; background: linear-gradient(160deg, rgba(255,255,255,.075), rgba(255,255,255,.02)); border: 1px solid rgba(255,255,255,.09); box-shadow: inset 0 1px 0 rgba(255,255,255,.06), 0 20px 50px rgba(0,0,0,.35); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }
.alx-lbl { font-size: .66rem; font-weight: 900; letter-spacing: .24em; text-transform: uppercase; color: var(--mute); }

/* Progression */
.alx-prog { display: flex; align-items: center; gap: 26px; padding: 22px 26px; }
.alx-ring { position: relative; width: 148px; height: 148px; flex-shrink: 0; }
.alx-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
.alx-ring circle { fill: none; stroke-width: 9; }
.alx-ring .bg { stroke: rgba(255,255,255,.08); }
.alx-ring .fg { stroke: url(#alx-ring-g); stroke-linecap: round; stroke-dasharray: 339.3; stroke-dashoffset: 339.3; transition: stroke-dashoffset 1s cubic-bezier(.3,.8,.3,1); filter: drop-shadow(0 0 6px rgba(232,192,106,.55)); }
.alx-ring-c { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1; }
.alx-ring-c b { font-family: 'Playfair Display', Georgia, serif; font-size: 2.7rem; font-weight: 900; color: #FFF6E3; font-variant-numeric: tabular-nums; }
.alx-ring-c span { margin-top: 6px; font-size: .78rem; font-weight: 800; color: var(--mute); }
.alx-prog-r { flex: 1 1 auto; min-width: 0; display: grid; gap: 11px; }
.alx-prog-r .alx-lbl { margin-bottom: 2px; }
.alx-rr { display: grid; grid-template-columns: 14px 92px minmax(0, 1fr) 54px; align-items: center; gap: 10px; font-size: .82rem; font-weight: 800; color: #E3E6EE; }
.alx-rr > i { width: 10px; height: 10px; border-radius: 2px; transform: rotate(45deg); background: var(--rb); box-shadow: 0 0 8px color-mix(in srgb, var(--rc) 70%, transparent); }
.alx-rr em { height: 6px; border-radius: 99px; background: rgba(255,255,255,.07); overflow: hidden; }
.alx-rr em u { display: block; height: 100%; border-radius: 99px; background: var(--rb); transition: width .8s cubic-bezier(.3,.8,.3,1); }
.alx-rr b { text-align: right; color: #fff; font-variant-numeric: tabular-nums; }
.alx-rr b small { color: var(--mute); font-size: .74rem; }
.alx-rr.done b { color: var(--gold); }
.alx-titles { display: flex; gap: 6px; flex-wrap: wrap; }
.alx-titles:empty { display: none; }
.alx-titles span { display: inline-flex; align-items: center; gap: 5px; font-size: .68rem; font-weight: 900; color: #1A1206; padding: 4px 10px; border-radius: 999px; background: linear-gradient(135deg, #FFE6A6, #E8C06A); }
.alx-titles span svg { width: 12px; height: 12px; }

/* Fragments, brillantes, Arène */
.alx-side { display: grid; grid-template-rows: repeat(3, 1fr) auto; gap: 14px; }
.alx-roue { width: 100%; cursor: pointer; font: inherit; color: inherit; text-align: left; transition: transform .2s ease, border-color .2s ease; }
.alx-roue:hover { transform: translateY(-2px); border-color: rgba(232,192,106,.55); }
.alx-roue:focus-visible { outline: 2px solid #E8C06A; outline-offset: 2px; }
.alx-roue .go { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: .74rem; font-weight: 800; color: #E8C06A; white-space: nowrap; }
.alx-roue .go svg { width: 14px; height: 14px; }
.alx-res { display: flex; align-items: center; gap: 14px; padding: 12px 16px; }
.alx-res-ic { width: 42px; height: 42px; flex-shrink: 0; border-radius: 13px; display: flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--ic) 16%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ic) 35%, transparent); color: var(--ic); }
.alx-res-ic svg { width: 22px; height: 22px; filter: drop-shadow(0 0 6px color-mix(in srgb, var(--ic) 60%, transparent)); }
.alx-res > div { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.alx-res b { font-size: 1.35rem; font-weight: 900; color: #fff; line-height: 1; font-variant-numeric: tabular-nums; }
.alx-res b small { font-size: .78rem; color: var(--mute); font-weight: 800; }
.alx-arena { position: relative; overflow: hidden; display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; padding: 14px 18px; border-radius: 18px; border: 1px solid rgba(255,140,110,.35); cursor: pointer; color: #FFF3E6; font: inherit; text-align: left;
  background: radial-gradient(120% 140% at 0% 0%, rgba(255,120,80,.35), transparent 60%), linear-gradient(135deg, #5A1A22, #2A0F1C 70%); box-shadow: 0 14px 34px rgba(90,20,30,.45), inset 0 1px 0 rgba(255,255,255,.12); transition: transform .2s, box-shadow .2s; }
.alx-arena::after { content: ""; position: absolute; inset: 0; background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,.16) 50%, transparent 65%) 150% 0 / 250% 100%; transition: background-position .8s ease; }
.alx-arena:hover { transform: translateY(-2px); box-shadow: 0 18px 40px rgba(140,30,40,.5), inset 0 1px 0 rgba(255,255,255,.12); }
.alx-arena:hover::after { background-position: -60% 0; }
.alx-arena strong { display: flex; align-items: center; gap: 10px; font-family: 'Playfair Display', Georgia, serif; font-size: 1.25rem; font-weight: 900; }
.alx-arena strong svg { width: 22px; height: 22px; color: #FFB199; }
.alx-arena > svg { width: 20px; height: 20px; opacity: .7; transition: transform .2s; }
.alx-arena:hover > svg { transform: translateX(3px); }

.alx-btn { height: 36px; padding: 0 16px; border-radius: 999px; border: none; cursor: pointer; font-weight: 900; font-size: .8rem; letter-spacing: .03em; color: #1A1206; background: linear-gradient(135deg, #FFE6A6, #E8C06A); transition: transform .15s, filter .15s; display: inline-flex; align-items: center; gap: 7px; }
.alx-btn svg { width: 15px; height: 15px; color: currentColor !important; }
.alx-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.06); }
.alx-btn:disabled { cursor: default; opacity: .4; }
.alx-btn.ghost { background: transparent; color: #F4ECDD; border: 1px solid rgba(255,255,255,.22); }
.alx-btn.armed { background: #E8C06A; color: #1A1206; border-color: #E8C06A; }
.alx button:focus-visible, .alx select:focus-visible { outline: 2px solid #E8C06A; outline-offset: 2px; }

/* Filtres + tri : pilule de verre flottante */
.alx-bar { position: sticky; top: 10px; z-index: 5; display: flex; align-items: center; gap: 8px; padding: 6px; margin: 26px 0 4px; border-radius: 999px; background: rgba(20,16,28,.72); border: 1px solid rgba(255,255,255,.09); box-shadow: 0 14px 34px rgba(0,0,0,.35); backdrop-filter: blur(16px) saturate(1.3); -webkit-backdrop-filter: blur(16px) saturate(1.3); }
.alx-filters { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; flex: 1 1 auto; min-width: 0; }
.alx-filters::-webkit-scrollbar { display: none; }
.alx-sep { flex-shrink: 0; width: 1px; background: var(--line); margin: 6px 6px; }
.alx-chip { flex-shrink: 0; height: 34px; padding: 0 14px; border-radius: 999px; border: none; background: transparent; color: var(--mute); font-weight: 800; font-size: .78rem; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; transition: color .15s, background .15s; }
.alx-chip i { width: 8px; height: 8px; border-radius: 2px; transform: rotate(45deg); background: var(--rb); }
.alx-chip small { font-size: .72rem; opacity: .65; font-weight: 800; }
.alx-chip:hover { color: #fff; background: rgba(255,255,255,.06); }
.alx-chip.on { color: #1A1206; background: linear-gradient(135deg, #FFE6A6, #E8C06A); }
.alx-sort { flex-shrink: 0; height: 34px; border-radius: 999px; border: 1px solid rgba(255,255,255,.1); background: #1C1726; color: #F4ECDD; font-weight: 800; font-size: .78rem; padding: 0 12px; cursor: pointer; }

/* Sections par rareté */
.alx-sec { margin-top: 34px; }
.alx-sec-h { width: 100%; display: flex; align-items: center; gap: 14px; margin-bottom: 18px; padding: 4px 0; border: none; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.alx-sec-gem { width: 14px; height: 14px; flex-shrink: 0; border-radius: 3px; transform: rotate(45deg); background: var(--rb); box-shadow: 0 0 14px color-mix(in srgb, var(--rc) 80%, transparent); }
.alx-sec-h h2 { font-family: 'Playfair Display', Georgia, serif; font-size: clamp(1.4rem, 2.6vw, 1.85rem); font-weight: 800; color: #fff; display: flex; align-items: center; gap: 10px; white-space: nowrap; }
.alx-sec-line { flex: 1 1 auto; min-width: 30px; height: 2px; border-radius: 2px; background: rgba(255,255,255,.08); position: relative; overflow: hidden; }
.alx-sec-line u { position: absolute; inset: 0 auto 0 0; background: var(--rb); box-shadow: 0 0 10px var(--rc); }
.alx-sec-count { display: inline-flex; align-items: center; gap: 12px; font-weight: 900; font-size: .9rem; color: var(--mute); white-space: nowrap; font-variant-numeric: tabular-nums; }
.alx-sec-count b { color: #fff; }
.alx-chev { display: inline-flex; width: 30px; height: 30px; border-radius: 50%; align-items: center; justify-content: center; background: rgba(255,255,255,.05); border: 1px solid var(--line); color: #fff; transition: transform .3s ease, background .15s; }
.alx-chev svg { width: 16px; height: 16px; }
.alx-sec-h:hover .alx-chev { background: rgba(255,255,255,.12); }
.alx-sec.folded .alx-chev { transform: rotate(-90deg); }
.alx-sec-body { display: grid; grid-template-rows: 1fr; transition: grid-template-rows .4s ease, opacity .3s ease; }
.alx-sec.folded .alx-sec-body { grid-template-rows: 0fr; opacity: 0; }
.alx-sec-in { min-height: 0; overflow: hidden; padding: 14px; margin: -14px; }
.alx-sec.folded .alx-sec-h { margin-bottom: 0; }
.alx-done-tag { display: inline-flex; align-items: center; gap: 6px; font-family: 'Nunito', sans-serif; font-size: .64rem; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; color: #1A1206; background: #E8C06A; padding: 4px 9px; border-radius: 999px; }
.alx-done-tag svg { width: 12px; height: 12px; }
.alx-sec.done .alx-grid { padding: 14px; border-radius: 18px; box-shadow: inset 0 0 0 1px rgba(232,192,106,.5), 0 0 40px rgba(232,192,106,.1); background: rgba(232,192,106,.035); }

/* ---------- Carte (format carte à jouer 5 × 7) ---------- */
.alx-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 16px; perspective: 1400px; }
.alx-card { position: relative; aspect-ratio: 5 / 7; max-width: 100%; cursor: pointer; border: none; padding: 0; background: none; border-radius: 14px; color: #fff; text-align: left; font: inherit; }
@keyframes alxIn { from { opacity: 0; transform: translateY(10px); } }
.alx-card-in { position: absolute; inset: 0; border-radius: 14px; transform-style: preserve-3d; transition: transform .6s cubic-bezier(.3,.8,.3,1.1); }
.alx-face { position: absolute; inset: 0; border-radius: 14px; overflow: hidden; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.alx-front { background: #121A2B; box-shadow: 0 14px 30px rgba(0,0,0,.45); transition: box-shadow .25s, transform .25s; }
.alx-front::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 2px var(--rc); pointer-events: none; z-index: 6; }
.alx-front > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center; display: block; }
.alx-card:not(.locked):hover .alx-front { box-shadow: 0 0 24px color-mix(in srgb, var(--rc) 40%, transparent), 0 18px 36px rgba(0,0,0,.5); transform: translateY(-3px); }
.alx-front .shine { position: absolute; inset: 0; z-index: 3; background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,.22) 50%, transparent 65%); background-size: 250% 100%; background-position: 150% 0; transition: background-position .8s ease; pointer-events: none; }
.alx-card:hover .alx-front .shine { background-position: -60% 0; }
.alx-num { position: absolute; top: 9px; left: 9px; z-index: 4; font-size: .62rem; font-weight: 900; letter-spacing: .04em; color: #fff; background: rgba(5,8,15,.66); padding: 3px 7px; border-radius: 6px; font-variant-numeric: tabular-nums; display: inline-flex; align-items: center; gap: 4px; }
.alx-num .sh { color: #F7DE97; }
.alx-foot { text-align: left; position: absolute; left: 0; right: 0; bottom: 0; z-index: 4; padding: 34px 11px 10px; background: linear-gradient(180deg, rgba(6,9,16,0) 0%, rgba(6,9,16,.78) 38%, rgba(6,9,16,.94) 100%); }
.alx-foot b { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-family: 'Playfair Display', Georgia, serif; font-size: .98rem; font-weight: 800; line-height: 1.15; color: #fff; }
/* Stats sobres : épées rouges + cœur gris */
.alx-st { display: flex; align-items: center; gap: 14px; margin-top: 7px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,.12); font-size: .8rem; font-weight: 800; color: #E9ECF2; font-variant-numeric: tabular-nums; }
.alx-st span { display: inline-flex; align-items: center; gap: 5px; }
.alx-st svg { width: 13px; height: 13px; flex-shrink: 0; }
.alx-st .a svg { color: var(--atk); }
.alx-st .h svg { color: var(--pv); }
.alx-st .up { color: #F7DE97; }

/* Légendaire : contour arc-en-ciel discret */
.alx-card.leg .alx-front::after { box-shadow: none; padding: 3px; background: conic-gradient(from var(--alx-ang, 0deg), #FFE08A, #FF9F5A, #F06BC4, #8E7CFF, #55D4EA, #8BF0B4, #FFE08A); animation: alxSpin 5s linear infinite;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; }
@property --alx-ang { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes alxSpin { to { --alx-ang: 360deg; } }
@keyframes alxRainbow { to { background-position: 300% 0; } }
/* Néon : le même dégradé, flouté derrière la carte, comme si le contour éclairait autour de lui */
.alx-card.leg::before, .alx-v-card.leg::before { content: ""; position: absolute; inset: -5px; z-index: -1; border-radius: 18px; pointer-events: none;
  background: conic-gradient(from var(--alx-ang, 0deg), #FFE08A, #FF9F5A, #F06BC4, #8E7CFF, #55D4EA, #8BF0B4, #FFE08A);
  filter: blur(14px) saturate(1.4); opacity: .85; animation: alxSpin 5s linear infinite, alxNeon 2.8s ease-in-out infinite alternate; transition: opacity .4s; }
.alx-v-card.leg::before { inset: -12px; border-radius: 32px; filter: blur(34px) saturate(1.5); }
@keyframes alxNeon { from { opacity: .6; } to { opacity: 1; } }
.alx-card.leg.unseen::before, .alx-bo-card.leg:not(.open)::before { opacity: 0; animation: none; }
.alx-card.leg .alx-front { box-shadow: 0 14px 30px rgba(0,0,0,.45); }
.alx-card.leg .alx-front::after { filter: brightness(1.15) saturate(1.2); }
/* coins dorés ciselés des légendaires */

/* Brillante : contour doré + reflet doux */
/* Brillante : nom et stats en or qui brille (le cadre reste celui de la rareté) */
.alx-card.shiny .alx-foot b, .alx-card.shiny .alx-st span, .alx-v-name.shiny, .alx-v-st.shiny span { background: linear-gradient(100deg, #B8862F 0%, #F7DE97 22%, #FFF8DC 32%, #E8C06A 45%, #B8862F 62%, #F7DE97 82%, #FFF8DC 90%, #E8C06A 100%); background-size: 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent !important; -webkit-text-fill-color: transparent; animation: alxGoldText 6.5s linear infinite; filter: drop-shadow(0 1px 1.5px rgba(0,0,0,.95)) drop-shadow(0 0 6px rgba(232,192,106,.5)); }
@keyframes alxGoldText { to { background-position: -250% 0; } }
.alx-card.shiny .alx-st svg, .alx-v-st.shiny svg { color: #F2C94C !important; }
/* Brillante : cadre doré intérieur (le cadre de rareté reste visible autour) + balayage doré automatique toutes les 3 s */
.alx-card.shiny .alx-front::before { content: ""; position: absolute; inset: 5px; z-index: 6; border-radius: 9px; pointer-events: none; box-shadow: inset 0 0 0 1.5px #E8C06A, inset 0 0 10px rgba(232,192,106,.35), 0 0 8px rgba(232,192,106,.45); }
.alx-sweep { position: absolute; inset: 0; z-index: 4; overflow: hidden; border-radius: inherit; pointer-events: none; }
.alx-sweep::before { content: ""; position: absolute; top: -25%; bottom: -25%; width: 38%; left: -70%; transform: skewX(-14deg); mix-blend-mode: screen;
  background: linear-gradient(90deg, transparent, rgba(255,226,150,.12) 25%, rgba(255,240,200,.55) 50%, rgba(255,226,150,.12) 75%, transparent); }
.alx-sweep::before { animation: alxSweepAuto 5s ease-in-out infinite; }
@keyframes alxSweepAuto { 0% { left: -70%; } 24%, 100% { left: 130%; } }
.alx-v-card.shiny .alx-v-card-in::before { content: ""; position: absolute; inset: clamp(10px, 1.9cqw, 22px); z-index: 6; border-radius: clamp(14px, 2.6cqw, 30px); pointer-events: none; border: clamp(2px, .5cqw, 5px) solid #E8C06A; box-shadow: 0 0 0 1px rgba(60,40,5,.45), inset 0 0 0 1px rgba(60,40,5,.45), inset 0 0 clamp(14px, 2.6cqw, 30px) rgba(232,192,106,.4), 0 0 clamp(12px, 2.2cqw, 26px) rgba(232,192,106,.6); }
.alx-card.shiny .alx-front .shine { display: none; }
.alx-card.shiny .alx-st { border-top-color: rgba(232,192,106,.35); }
.alx-shiny-tag { display: inline-flex; align-items: center; gap: 6px; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; padding: 6px 12px; border-radius: 999px; color: #1A1206; background: linear-gradient(135deg, #FFF3C9, #E8C06A 50%, #C8973A); }

/* Verrouillée */
.alx-card.locked { cursor: pointer; padding: 0; border: 0; background: none; font: inherit; color: inherit; text-align: inherit; }
.alx-card.locked:focus-visible { outline: 2px solid #E8C06A; outline-offset: 3px; }
.alx-lock .alx-lock-craft { margin-top: 2px; font-size: .64rem; color: #6F7891; }
.alx-craftable { position: absolute; top: 9px; right: 9px; z-index: 3; display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 999px; background: rgba(159,212,255,.16); box-shadow: inset 0 0 0 1px rgba(159,212,255,.5); color: #CFE9FF; font-size: .62rem; font-weight: 900; letter-spacing: .04em; text-transform: uppercase; }
.alx-craftable svg { width: 11px; height: 11px; }
.alx-card.locked.craftable .alx-front::after { box-shadow: inset 0 0 0 1.5px rgba(159,212,255,.7), 0 0 18px rgba(159,212,255,.18); }
.alx-craft { position: fixed; inset: 0; z-index: 1550; display: none; align-items: center; justify-content: center; padding: 20px; background: rgba(4,7,14,.78); backdrop-filter: blur(6px); font-family: 'Nunito', system-ui, sans-serif; }
.alx-craft.on { display: flex; animation: alxCraftIn .2s ease; }
@keyframes alxCraftIn { from { opacity: 0; } }
.alx-craft-box { position: relative; width: min(420px, 100%); padding: 26px 24px 22px; border-radius: 22px; background: radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--rc) 22%, #141B2C), #0B111D 75%); box-shadow: 0 24px 60px rgba(0,0,0,.55), inset 0 0 0 1px color-mix(in srgb, var(--rc) 35%, transparent); color: #F4ECDD; text-align: center; }
.alx-craft-x { position: absolute; top: 12px; right: 12px; width: 34px; height: 34px; border-radius: 50%; border: 0; background: rgba(255,255,255,.08); color: #F4ECDD; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.alx-craft-x svg { width: 16px; height: 16px; }
.alx-craft-kick { font-size: .7rem; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; color: #9FD4FF; }
.alx-craft-art { position: relative; width: 130px; aspect-ratio: 5 / 7; margin: 14px auto 12px; border-radius: 14px; overflow: hidden; background: #0A0F1A; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--rc) 45%, transparent); }
.alx-craft-art img { position: absolute; inset: -12%; width: 124%; height: 124%; object-fit: cover; filter: blur(12px) brightness(.32) saturate(.35); }
.alx-craft-art .q { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: 'Playfair Display', Georgia, serif; font-size: 3rem; font-weight: 900; color: color-mix(in srgb, var(--rc) 55%, transparent); }
.alx-craft h3 { margin: 0 0 4px; font-family: 'Playfair Display', Georgia, serif; font-size: 1.35rem; font-weight: 900; color: #FFF6E3; }
.alx-craft-rar { display: inline-block; margin-bottom: 12px; padding: 3px 10px; border-radius: 999px; background: color-mix(in srgb, var(--rc) 20%, transparent); color: var(--rc); font-size: .72rem; font-weight: 900; letter-spacing: .06em; text-transform: uppercase; }
.alx-craft p { margin: 0 0 14px; font-size: .88rem; line-height: 1.5; color: #B5BCCB; }
.alx-craft-bal { display: flex; justify-content: center; gap: 18px; margin-bottom: 16px; font-size: .8rem; color: #9FA6B8; }
.alx-craft-bal b { display: block; font-size: 1.15rem; color: #fff; font-variant-numeric: tabular-nums; }
.alx-craft-bal .short b { color: #FF9C8A; }
.alx-craft-bar { height: 8px; margin: -6px 0 16px; border-radius: 999px; background: rgba(255,255,255,.08); overflow: hidden; }
.alx-craft-bar i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #6FB8F0, #CFE9FF); }
.alx-craft .alx-btn { width: 100%; height: 44px; justify-content: center; font-size: .86rem; }
.alx-craft-hint { margin: 12px 0 0 !important; font-size: .76rem !important; color: #7E869A !important; }
.alx-card.locked .alx-front { background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--rc) 16%, #0F1626), #0A0F1A 80%); box-shadow: 0 10px 24px rgba(0,0,0,.35); }
.alx-card.locked .alx-front::after { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--rc) 40%, transparent); }
.alx-lock { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 16px; text-align: center; }
.alx-lock .q { font-family: 'Playfair Display', Georgia, serif; font-size: 3.4rem; font-weight: 900; color: color-mix(in srgb, var(--rc) 50%, transparent); line-height: 1; }
.alx-lock svg { width: 18px; height: 18px; color: rgba(255,255,255,.35); }
.alx-lock p { font-size: .72rem; color: #8E96A8; line-height: 1.4; font-weight: 700; }

/* Nouvelle carte (face cachée à retourner) */
.alx-back { transform: rotateY(180deg); background: repeating-linear-gradient(45deg, rgba(232,192,106,.07) 0 8px, transparent 8px 16px), radial-gradient(circle, #2A2140, #0C1220); box-shadow: inset 0 0 0 2px #E8C06A, 0 0 30px rgba(232,192,106,.35); display: flex; align-items: center; justify-content: center; color: rgba(232,192,106,.55); }
.alx-back > svg { width: 38%; }
.alx-back img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.alx-card.unseen .alx-card-in { transform: rotateY(180deg); }
.alx-card.unseen { animation: alxFloat 2.4s ease-in-out infinite; }
@keyframes alxFloat { 50% { transform: translateY(-5px); } }
.alx-new { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 3; background: linear-gradient(135deg, #FFE6A6, #E8C06A); color: #1A1206; font-size: .66rem; font-weight: 900; letter-spacing: .16em; padding: 6px 12px; border-radius: 999px; white-space: nowrap; }
.alx-card.flipping .alx-card-in { transform: rotateY(0deg); }
.alx-fallback { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--rc, #E8C06A) 30%, #121A2B), #0C1220 75%); color: rgba(255,255,255,.25); }
.alx-fallback svg { width: 42%; }

.alx-empty { text-align: center; color: var(--mute); padding: 50px 0; }
.alx .al-reset-link { display: block; margin: 40px auto 0; background: none; border: none; color: #5F6778; font-size: .76rem; cursor: pointer; text-decoration: underline; }

/* ---------- Vue en grand : carte centrée ---------- */
.alx-v { position: fixed; inset: 0; z-index: 1500; display: none; grid-template-rows: auto minmax(0, 1fr); background: #05080F; color: #fff; font-family: 'Nunito', system-ui, sans-serif; overflow: hidden;
  padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px); }
.alx-v.on { display: grid; animation: alxFade .3s ease; }
@keyframes alxFade { from { opacity: 0; } }
.alx-v-bg { position: absolute; inset: -60px; background-size: cover; background-position: center; filter: blur(50px) brightness(.35) saturate(1.2); transform: scale(1.1); pointer-events: none; }
.alx-v-top { position: relative; z-index: 3; display: flex; align-items: center; justify-content: space-between; padding: 16px 24px; }
.alx-v-count { font-size: .76rem; font-weight: 900; letter-spacing: .2em; text-transform: uppercase; color: rgba(255,255,255,.7); }
.alx-v-x { width: 44px; height: 44px; border-radius: 50%; border: 1px solid rgba(255,255,255,.25); background: rgba(5,8,15,.4); color: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(6px); }
.alx-v-x svg { width: 20px; height: 20px; }
.alx-v-x:hover { background: rgba(255,255,255,.15); }
.alx-v-main { position: relative; z-index: 2; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) clamp(320px, 30vw, 430px); gap: clamp(24px, 4vw, 56px); align-items: center; padding: 0 clamp(70px, 8vw, 110px) 24px; }
.alx-v-stage { min-height: 0; height: 100%; display: flex; align-items: center; justify-content: center; perspective: 1400px; }
.alx-v-card { position: relative; width: min(100%, calc((100dvh - 130px) * 5 / 7)); aspect-ratio: 5 / 7; border-radius: 22px; transform-style: preserve-3d; transition: transform .25s ease-out; animation: alxPop .45s cubic-bezier(.2,.9,.3,1.15) both; }
@keyframes alxPop { from { opacity: 0; } }
.alx-v-card-in { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; background: #0C1220; box-shadow: 0 30px 80px rgba(0,0,0,.6), 0 0 60px color-mix(in srgb, var(--rc) 22%, transparent); }
.alx-v-card-in > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.alx-v-card-in::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 3px var(--rc); pointer-events: none; z-index: 6; }
.alx-v-card.leg .alx-v-card-in::after { box-shadow: none; padding: 5px; background: conic-gradient(from var(--alx-ang, 0deg), #FFE08A, #FF9F5A, #F06BC4, #8E7CFF, #55D4EA, #8BF0B4, #FFE08A); animation: alxSpin 5s linear infinite;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; }
.alx-v-card.leg .alx-v-card-in { box-shadow: 0 30px 80px rgba(0,0,0,.6), 0 0 50px rgba(255,200,120,.35), 0 0 110px rgba(160,120,255,.25); }
.alx-v-card-in { container-type: inline-size; }
/* Taille du n° et du cadre doré proportionnelle à la carte : ils restent bien visibles en plein écran */
.alx-v-card .alx-num .sh { font-size: 1.15em; }
.alx-v-card .alx-num { top: clamp(14px, 3.4cqw, 36px); left: clamp(14px, 3.4cqw, 36px); font-size: clamp(.78rem, 2.5cqw, 1.6rem); padding: .32em .75em; border-radius: .55em; gap: .35em; }
.alx-glare { position: absolute; inset: 0; z-index: 5; pointer-events: none; background: radial-gradient(circle at var(--gx, 50%) var(--gy, 30%), rgba(255,255,255,.28), transparent 50%); mix-blend-mode: soft-light; opacity: 0; transition: opacity .25s; }
.alx-v-card.on .alx-glare { opacity: 1; }
.alx-v-info { text-align: left; min-height: 0; max-height: 100%; overflow-y: auto; padding: 8px 4px 8px 0; scrollbar-width: thin; animation: alxUp .5s cubic-bezier(.2,.9,.3,1) both; }
@keyframes alxUp { from { opacity: 0; } }
.alx-v-tags { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.alx-v-rar { display: inline-flex; align-items: center; gap: 8px; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; padding: 6px 13px 6px 10px; border-radius: 999px; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.15); color: #fff; }
.alx-v-rar i { width: 11px; height: 11px; transform: rotate(45deg); border-radius: 3px; background: var(--rb); }
.alx-v-num { font-size: .78rem; font-weight: 800; color: rgba(255,255,255,.55); }
.alx-v-name { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(1.8rem, 3.4vw, 3rem); line-height: 1.02; margin: 14px 0 10px !important; color: #fff; text-wrap: balance; }
.alx-v .alx-v-desc { font-size: 1.12rem !important; font-weight: 600 !important; line-height: 1.55 !important; color: #E3E6EE !important; text-align: left !important; margin: 0 0 18px !important; max-width: 40ch; }
.alx-v-st { display: flex; gap: 22px; align-items: center; padding: 12px 0; border-top: 1px solid rgba(255,255,255,.12); border-bottom: 1px solid rgba(255,255,255,.12); font-size: 1.05rem; font-weight: 800; font-variant-numeric: tabular-nums; }
.alx-v-st span { display: inline-flex; align-items: center; gap: 8px; color: #F1F3F7; }
.alx-v-st small { font-size: .74rem; font-weight: 700; color: rgba(255,255,255,.5); }
.alx-v-st svg { width: 17px; height: 17px; }
.alx-v-st .a svg { color: var(--atk); } .alx-v-st .h svg { color: var(--pv); }
.alx-v-power { font-size: .88rem; color: #D9DDE6; line-height: 1.5; margin: 12px 0 0 !important; }
.alx-v-power b { color: #E8C06A; }
.alx-v-actions { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-top: 16px; }
.alx-v-strip-h { font-size: .68rem; font-weight: 900; letter-spacing: .18em; text-transform: uppercase; color: rgba(255,255,255,.5); margin: 22px 0 8px !important; }
.alx-v-strip { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 4px 2px 6px; }
.alx-v-strip::-webkit-scrollbar { display: none; }
.alx-v-th { position: relative; flex-shrink: 0; width: 50px; aspect-ratio: 5 / 7; border-radius: 8px; overflow: hidden; border: none; padding: 0; cursor: pointer; background: #121A2B; box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.15); opacity: .55; transition: opacity .15s, transform .15s, box-shadow .15s; }
.alx-v-th img { width: 100%; height: 100%; object-fit: cover; display: block; }
.alx-v-th:hover { opacity: 1; transform: translateY(-2px); }
.alx-v-th.on { opacity: 1; box-shadow: 0 0 0 2px #E8C06A, 0 0 14px rgba(232,192,106,.5); }
.alx-v-th.locked { cursor: default; opacity: .3; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,.6); }
.alx-v-th.locked svg { width: 14px; height: 14px; }
.alx-v-nav { position: absolute; top: 50%; z-index: 4; width: 52px; height: 52px; margin-top: -26px; border-radius: 50%; border: 1px solid rgba(232,192,106,.5); background: rgba(5,8,15,.45); color: #E8C06A; cursor: pointer; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(6px); transition: background .15s, transform .15s; }
.alx-v-nav:hover { background: rgba(232,192,106,.2); transform: scale(1.06); }
.alx-v-nav svg { width: 24px; height: 24px; }
.alx-v-nav.prev { left: calc(16px + env(safe-area-inset-left, 0px)); }
.alx-v-nav.next { right: calc(16px + env(safe-area-inset-right, 0px)); }

/* ---------- Plein écran : la carte seule, le plus grand possible ---------- */
.alx-v-tools { display: flex; gap: 8px; }
.alx-v-fsbtn { height: 44px; padding: 0 16px; border-radius: 999px; border: 1px solid rgba(255,255,255,.25); background: rgba(5,8,15,.4); color: #fff; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; font-weight: 800; font-size: .8rem; backdrop-filter: blur(6px); }
.alx-v-fsbtn svg { width: 18px; height: 18px; }
.alx-v-fsbtn:hover { background: rgba(255,255,255,.15); }
.alx-v-card { cursor: zoom-in; }
.alx-fs { position: fixed; inset: 0; z-index: 1580; display: flex; visibility: hidden; pointer-events: none; align-items: center; justify-content: center; background: transparent; cursor: zoom-out;
  padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px); }
.alx-fs.on { visibility: visible; pointer-events: auto; }
.alx-fs-bg { position: absolute; inset: 0; background: #000; opacity: 0; transition: opacity .42s ease; }
.alx-fs.on.shown .alx-fs-bg { opacity: 1; }
.alx-fs .alx-v-card { position: relative; z-index: 1; width: min(96vw, calc(96dvh * 5 / 7)); cursor: zoom-out; animation: none; transform-origin: center center; will-change: transform; }
.alx-fs .alx-v-card.leg::before { display: none; }
/* En plein écran : seulement la photo, sans le n° ni le cadre doré intérieur des brillantes */
.alx-fs .alx-num, .alx-fs .alx-v-card.shiny .alx-v-card-in::before { display: none; }
.alx-fs .alx-v-card .alx-v-card-in { box-shadow: 0 30px 90px rgba(0,0,0,.7); }
.alx-fs-x, .alx-fs .alx-v-nav { opacity: 0; transition: opacity .3s ease; }
.alx-fs.on.shown .alx-fs-x, .alx-fs.on.shown .alx-v-nav { opacity: 1; }
.alx-fs-swap { animation: alxFsSwap .3s ease both; }
@keyframes alxFsSwap { from { opacity: 0; transform: scale(.97); } }
.alx-fs-x { position: absolute; top: calc(14px + env(safe-area-inset-top, 0px)); right: calc(14px + env(safe-area-inset-right, 0px)); z-index: 3; width: 44px; height: 44px; border-radius: 50%; border: 1px solid rgba(255,255,255,.3); background: rgba(0,0,0,.5); color: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.alx-fs-x svg { width: 20px; height: 20px; }
.alx-fs .alx-v-nav { z-index: 3; }
.alx-fs button:focus-visible, .alx-v-fsbtn:focus-visible { outline: 2px solid #E8C06A; outline-offset: 2px; }
@media (max-width: 860px) { .alx-v-fsbtn span { display: none; } .alx-v-fsbtn { width: 44px; padding: 0; justify-content: center; } .alx-fs .alx-v-nav { position: absolute; top: 50%; margin-top: -20px; } }

/* ---------- Ouverture de booster ---------- */
.alx-bo { position: fixed; inset: 0; z-index: 1550; display: none; align-items: center; justify-content: center; flex-direction: column; gap: 22px; overflow-y: auto;
  padding: max(20px, env(safe-area-inset-top, 0px)) max(16px, env(safe-area-inset-right, 0px)) max(20px, env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px));
  background: radial-gradient(800px 500px at 50% 40%, rgba(232,192,106,.16), transparent 70%), rgba(5,8,15,.94); backdrop-filter: blur(6px); color: #F4ECDD; font-family: 'Nunito', system-ui, sans-serif; text-align: center; }
.alx-bo.on { display: flex; animation: alxFade .25s ease; }
.alx-bo h2 { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(1.6rem, 4vw, 2.4rem); color: #FFF6E3; }
.alx-bo p.sub { color: #9FA6B8; font-weight: 700; font-size: .9rem; }
.alx-bo-row { display: flex; gap: clamp(10px, 2.5vw, 24px); justify-content: center; perspective: 1400px; width: 100%; margin-top: 14px; }
.alx-bo-card { position: relative; width: clamp(100px, 28vw, 230px); aspect-ratio: 5 / 7; border: none; padding: 0; background: none; cursor: pointer; animation: alxDeal .5s cubic-bezier(.2,.9,.3,1.1) both; color: #fff; text-align: left; font: inherit; }
@keyframes alxDeal { from { opacity: 0; transform: translateY(40px) rotate(-6deg) scale(.9); } }
.alx-bo-in { position: absolute; inset: 0; transform-style: preserve-3d; transition: transform .7s cubic-bezier(.3,.8,.3,1.1); transform: rotateY(180deg); border-radius: 14px; }
.alx-bo-card.open .alx-bo-in { transform: rotateY(0); }
.alx-bo-card:not(.open):hover .alx-bo-in { transform: rotateY(180deg) translateY(-6px); }
.alx-bo-card .alx-face.alx-front { box-shadow: 0 0 34px color-mix(in srgb, var(--rc) 45%, transparent), 0 12px 30px rgba(0,0,0,.5); }
.alx-bo-res { position: absolute; left: 50%; top: -16px; transform: translateX(-50%); z-index: 8; white-space: nowrap; font-size: .64rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; padding: 5px 10px; border-radius: 999px; opacity: 0; transition: opacity .3s .55s; }
.alx-bo-card.open .alx-bo-res { opacity: 1; }
.alx-bo-res.new { background: linear-gradient(135deg, #FFE6A6, #E8C06A); color: #1A1206; }
.alx-bo-res.dup { background: #1C2538; color: #E8C06A; border: 1px solid rgba(232,192,106,.4); }
.alx-bo-res.shiny { background: linear-gradient(135deg, #FFF3C9, #E8C06A 50%, #C8973A); color: #1A1206; }
.alx-bo-acts { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; min-height: 36px; }
.alx-bo-hint { font-size: .8rem; color: #9FA6B8; font-weight: 700; }

/* ---------- Sachet de booster à déchirer ---------- */
.alx-pack-wrap { position: relative; display: flex; flex-direction: column; align-items: center; gap: 18px; }
.alx-pack { position: relative; width: clamp(170px, 42vw, 250px); aspect-ratio: 5 / 7.6; border: none; padding: 0; cursor: pointer; background: none; animation: alxPackIn .6s cubic-bezier(.2,.9,.3,1.2) both, alxPackFloat 3s 0.6s ease-in-out infinite; }
@keyframes alxPackIn { from { transform: translateY(60px) scale(.7) rotate(-8deg); opacity: 0; } }
@keyframes alxPackFloat { 50% { transform: translateY(-8px) rotate(1deg); } }
.alx-pack::before { content: ""; position: absolute; inset: -18px; z-index: -1; border-radius: 30px; background: var(--pg, #E8C06A); filter: blur(28px); opacity: .55; animation: alxPackGlow 1.6s ease-in-out infinite alternate; }
@keyframes alxPackGlow { to { opacity: .95; transform: scale(1.05); } }
.alx-pack-body, .alx-pack-top { position: absolute; left: 0; right: 0; overflow: hidden; background:
  linear-gradient(115deg, transparent 30%, rgba(255,255,255,.55) 45%, transparent 60%) 0 0 / 250% 100%,
  repeating-linear-gradient(135deg, rgba(255,255,255,.07) 0 6px, transparent 6px 12px),
  linear-gradient(160deg, #F7DE97, #C8973A 35%, #7A5A1E 60%, #E8C06A 85%, #FFF1C4);
  animation: alxPackSheen 3.5s linear infinite; }
@keyframes alxPackSheen { to { background-position: -250% 0, 0 0, 0 0; } }
.alx-pack-top { top: 0; height: 14%; border-radius: 14px 14px 0 0; clip-path: polygon(0 0, 100% 0, 100% 70%, 95% 100%, 90% 70%, 85% 100%, 80% 70%, 75% 100%, 70% 70%, 65% 100%, 60% 70%, 55% 100%, 50% 70%, 45% 100%, 40% 70%, 35% 100%, 30% 70%, 25% 100%, 20% 70%, 15% 100%, 10% 70%, 5% 100%, 0 70%); }
.alx-pack-body { top: 12%; bottom: 0; border-radius: 0 0 14px 14px; clip-path: polygon(0 3%, 5% 0, 10% 3%, 15% 0, 20% 3%, 25% 0, 30% 3%, 35% 0, 40% 3%, 45% 0, 50% 3%, 55% 0, 60% 3%, 65% 0, 70% 3%, 75% 0, 80% 3%, 85% 0, 90% 3%, 95% 0, 100% 3%, 100% 100%, 0 100%); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: #3A2A08; box-shadow: inset 0 0 0 2px rgba(255,255,255,.35); }
.alx-pack-body svg { width: clamp(46px, 30%, 76px); height: auto; aspect-ratio: 1; color: rgba(58,42,8,.75); filter: drop-shadow(0 1px 0 rgba(255,255,255,.5)); }
.alx-pack-body b { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(1.1rem, 3vw, 1.5rem); letter-spacing: .04em; text-shadow: 0 1px 0 rgba(255,255,255,.5); }
.alx-pack-body small { font-size: .66rem; font-weight: 900; letter-spacing: .22em; text-transform: uppercase; color: rgba(58,42,8,.75); }
.alx-pack.shake { animation: alxPackShake .45s ease; }
@keyframes alxPackShake { 20% { transform: rotate(-4deg) scale(1.03); } 40% { transform: rotate(4deg) scale(1.05); } 60% { transform: rotate(-3deg) scale(1.06); } 80% { transform: rotate(2deg) scale(1.07); } }
.alx-pack.torn .alx-pack-top { animation: alxTear .6s cubic-bezier(.3,.6,.3,1) forwards; }
@keyframes alxTear { to { transform: translate(60%, -140%) rotate(28deg); opacity: 0; } }
.alx-pack.torn .alx-pack-body { animation: alxPackDrop .55s .35s ease-in forwards; }
@keyframes alxPackDrop { to { transform: translateY(120%); opacity: 0; } }
.alx-pack.torn::before { animation: alxPackBurst .6s ease-out forwards; }
@keyframes alxPackBurst { to { transform: scale(2.6); opacity: 0; } }
.alx-pack-hint { font-size: .86rem; font-weight: 800; color: #F4ECDD; opacity: .8; animation: alxBlink 1.6s ease-in-out infinite; }
@keyframes alxBlink { 50% { opacity: .35; } }
/* indice de rareté au dos des cartes du booster */
.alx-bo-card:not(.open) .alx-back { box-shadow: inset 0 0 0 2px #E8C06A, 0 0 26px color-mix(in srgb, var(--rc) 70%, transparent); }
.alx-bo-card.leg:not(.open) .alx-back { animation: alxTellLeg 1.2s ease-in-out infinite alternate; }
@keyframes alxTellLeg { from { box-shadow: inset 0 0 0 2px #E8C06A, 0 0 22px rgba(255,160,90,.7); } to { box-shadow: inset 0 0 0 2px #E8C06A, 0 0 40px rgba(160,120,255,.9); } }
.alx-bo-flash { position: absolute; left: 50%; top: 50%; z-index: -1; width: 30px; height: 30px; margin: -15px 0 0 -15px; border-radius: 50%; background: radial-gradient(circle, rgba(255,255,255,.95), color-mix(in srgb, var(--rc) 70%, transparent) 40%, transparent 70%); animation: alxBoFlash .8s ease-out forwards; pointer-events: none; }
@keyframes alxBoFlash { to { transform: scale(18); opacity: 0; } }
.alx-bo-rays { position: absolute; left: 50%; top: 50%; z-index: -2; width: 520px; height: 520px; margin: -260px 0 0 -260px; pointer-events: none; background: repeating-conic-gradient(from 0deg, rgba(255,230,166,.22) 0 7deg, transparent 7deg 20deg); border-radius: 50%; -webkit-mask: radial-gradient(circle, #000 20%, transparent 70%); mask: radial-gradient(circle, #000 20%, transparent 70%); animation: alxRays 6s linear infinite, alxFade .5s ease; }
@keyframes alxRays { to { transform: rotate(360deg); } }

/* ---------- Grille : inclinaison 3D au survol + silhouette des cartes verrouillées ---------- */
.alx-card .alx-glare { z-index: 5; }
.alx-card.tilt .alx-glare { opacity: 1; }
.alx-card.tilt .alx-card-in { transition: transform .08s linear; }
.alx-sil { position: absolute; inset: -12%; width: 124%; height: 124%; object-fit: cover; filter: blur(12px) brightness(.32) saturate(.35); opacity: .9; pointer-events: none; }
.alx-card.locked .alx-lock { z-index: 2; }

/* Toast */
.al-toast-zone { position: fixed; bottom: 28px; left: 50%; transform: translateX(-50%); z-index: 1600; display: flex; flex-direction: column-reverse; gap: 8px; align-items: center; pointer-events: none; width: max-content; max-width: calc(100vw - 32px); }
.al-toast { background: #0C1220; color: #FFF1D6; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.86rem; padding: 12px 20px; border-radius: 999px; border: 1px solid rgba(232,192,106,.5); box-shadow: 0 8px 24px rgba(0,0,0,0.35); display: inline-flex; align-items: center; gap: 10px; animation: alToastIn .3s cubic-bezier(0.2,0.9,0.3,1.2); }
.al-toast svg { width: 16px; height: 16px; flex-shrink: 0; color: #E8C06A; }
.al-toast.leaving { animation: alToastOut .3s ease forwards; }
@keyframes alToastIn { from { transform: translateY(16px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
@keyframes alToastOut { to { transform: translateY(16px); opacity: 0; } }

.alx button:focus-visible, .alx select:focus-visible, .alx-v button:focus-visible, .alx-bo button:focus-visible { outline: 2px solid #E8C06A; outline-offset: 2px; }

/* ---------- Responsive ---------- */
@media (max-width: 860px) {
  .alx-hud { grid-template-columns: minmax(0, 1fr); }
  .alx-side { grid-template-columns: 1fr 1fr; grid-template-rows: auto auto; }
  .alx-side .alx-arena { grid-column: 1 / -1; }
}
@media (max-width: 560px) {
  .alx-hud { gap: 10px; }
  .alx-prog { flex-direction: column; align-items: stretch; gap: 16px; padding: 18px; }
  .alx-ring { width: 120px; height: 120px; margin: 0 auto; }
  .alx-ring-c b { font-size: 2.2rem; }
  .alx-rr { grid-template-columns: 12px 84px minmax(0, 1fr) 50px; font-size: .78rem; }
  .alx-side { gap: 10px; }
  .alx-res { padding: 10px 12px; gap: 10px; }
  .alx-res-ic { width: 34px; height: 34px; border-radius: 10px; }
  .alx-res-ic svg { width: 18px; height: 18px; }
  .alx-res b { font-size: 1.15rem; }
  .alx-arena { padding: 12px 14px; }
  .alx-arena strong { font-size: 1.05rem; gap: 8px; }
}
@media (max-width: 860px) {
  .alx-v { overflow-y: auto; display: none; }
  .alx-v.on { display: block; }
  .alx-v-top { position: sticky; top: 0; background: linear-gradient(180deg, rgba(5,8,15,.85), rgba(5,8,15,0)); }
  .alx-v-main { display: flex; flex-direction: column; align-items: center; gap: 22px; padding: 0 16px 40px; }
  .alx-v-stage { height: auto; width: 100%; }
  .alx-v-card { width: min(84vw, calc(64dvh * 5 / 7)); border-radius: 18px; }
  .alx-v-info { max-height: none; overflow: visible; width: 100%; max-width: 520px; padding: 0; }
  .alx-v-name { font-size: 1.9rem; margin-top: 12px !important; }
  .alx-v-nav { position: fixed; top: calc(env(safe-area-inset-top, 0px) + 36vh); width: 40px; height: 40px; margin-top: 0; }
  .alx-v-nav.prev { left: 6px; } .alx-v-nav.next { right: 6px; }
}
@media (max-width: 760px) {
  .alx-wrap { padding: 28px 14px 0; }
  .alx-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .alx-bar { flex-wrap: wrap; border-radius: 20px; top: 6px; }
  .alx-sort { width: 100%; }
  .alx-sec-h { gap: 10px; }
  .alx-sec-count { gap: 8px; font-size: .82rem; }
  .alx-foot { padding: 28px 9px 8px; }
  .alx-foot b { font-size: .86rem; }
  .alx-st { gap: 10px; font-size: .74rem; }
  .alx-sec.done .alx-grid { padding: 8px; }
  .alx-bo-res { left: 0; right: 0; top: -22px; transform: none; white-space: normal; font-size: .5rem; letter-spacing: .04em; padding: 4px; line-height: 1.15; text-align: center; }
  .alx-bo-card .alx-foot b { font-size: .72rem; }
  .alx-bo-card .alx-st { font-size: .66rem; gap: 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .alx-pack, .alx-pack::before, .alx-pack-body, .alx-pack-top, .alx-bo-rays { animation: none !important; }
  .alx-sky::before, .alx-motes i, .alx-sweep::before, .alx-card.shiny .alx-foot b, .alx-card.shiny .alx-st span, .alx-v-name.shiny, .alx-v-st.shiny span, .alx-card.leg::before, .alx-v-card.leg::before, .alx-card.leg .alx-front::after, .alx-v-card.leg .alx-v-card-in::after, .alx-card.unseen { animation: none; }
  .alx-v-card { transition: none; animation: none; }
}
`;
  document.head.appendChild(alStyle);

  /* ============================================================
     3. ÉTAT (progression sauvegardée)
     ============================================================ */

  /* Interrupteur de test : laisse false pour que la progression soit
     conservée d'une visite à l'autre (comportement normal). Sur true,
     l'album se vide à chaque chargement de la page. */
  const AL_RESET_ON_LOAD = false;
  const AL_GAME_KEY = 'cannelleAlbumGame';   // brillantes, fragments, boosters, titres…
  if (AL_RESET_ON_LOAD) {
    try { localStorage.removeItem(AL_STORAGE_KEY); localStorage.removeItem(AL_GAME_KEY); } catch (e) { /* silencieux */ }
  }

  let alUnlocked = [];
  try {
    const saved = localStorage.getItem(AL_STORAGE_KEY);
    if (saved) { const v = JSON.parse(saved); alUnlocked = Array.isArray(v) ? v : []; }
  } catch (e) { /* stockage indisponible */ }

  // État du jeu. "triggers" = actions du site déjà accomplies (séparées des
  // cartes possédées : tirer "Théâtre d'ombres" dans un booster ne doit pas
  // débloquer les 20 cartes liées au défilement de l'accueil).
  let alGame = null;
  try { alGame = JSON.parse(localStorage.getItem(AL_GAME_KEY) || 'null'); } catch (e) { alGame = null; }
  if (!alGame || typeof alGame !== 'object') alGame = {};
  alGame = Object.assign({ got: {}, gotN: 0, shiny: [], croq: 0, boosters: 0, pity: 0, titles: [], daily: '', triggers: null, welcomed: false }, alGame);
  alGame.titles = alGame.titles.filter(k => AL_RARITY[k]); // anciens titres d'univers : ignorés
  if (!Array.isArray(alGame.triggers)) {
    alGame.triggers = alUnlocked.filter(k => ALBUM_PHOTOS.some(p => p.key === k && !p.unlockWith));
  }

  function alSave() {
    try {
      localStorage.setItem(AL_STORAGE_KEY, JSON.stringify(alUnlocked));
      localStorage.setItem(AL_GAME_KEY, JSON.stringify(alGame));
    } catch (e) { /* silencieux */ }
  }
  function alIsUnlocked(key) { return alUnlocked.indexOf(key) !== -1; }
  // Les Légendaires ne peuvent jamais être brillantes
  function alCanShiny(key) { const p = ALBUM_PHOTOS.find(x => x.key === key); return !!p && AL_NO_SHINY.indexOf(p.rarity) === -1; }
  function alIsShiny(key) { return alGame.shiny.indexOf(key) !== -1 && alCanShiny(key); }
  function alHasTrigger(key) { return alGame.triggers.indexOf(key) !== -1; }
  // Débloque une carte (sans toast). Renvoie true si elle était nouvelle.
  function alAddCard(key, opts) {
    opts = opts || {};
    if (alIsUnlocked(key)) return false;
    alUnlocked.push(key);
    alGame.got[key] = ++alGame.gotN;   // ordre d'obtention (pour le tri « plus récentes »)
    const shiny = alCanShiny(key) && (opts.shiny !== undefined ? opts.shiny : Math.random() < AL_SHINY_CHANCE);
    if (shiny && !alIsShiny(key)) alGame.shiny.push(key);
    return true;
  }
  function alSyncCompanionCards() {
    // Les cartes liées ne se débloquent plus en groupe : elles sont dans les boosters.
    return [];
  }

  // Jour local (et non UTC) : la journée change à minuit, heure de l'appareil
  function alLocalDay() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // Cadeau d'arrivée : booster de bienvenue (à ouvrir à la Grande Roue)
  (function alGifts() {
    const today = alLocalDay();
    if (!alGame.welcomed) { alGame.welcomed = true; alGame.boosters += AL_WELCOME_BOOSTERS; }
    if (AL_DAILY_BOOSTERS > 0 && alGame.daily !== today) { alGame.daily = today; alGame.boosters += AL_DAILY_BOOSTERS; }
    alSave();
  })();

  // Les fonds d'écran ont été retirés : on nettoie un éventuel fond encore
  // appliqué depuis une ancienne version du site.
  try { localStorage.removeItem('cannelleWallpaperChoice'); } catch (e) { /* silencieux */ }

  const AL_SEEN_KEY = 'cannelleAlbumCardsSeen';
  let alSeen = [];
  try { const s = localStorage.getItem(AL_SEEN_KEY); if (s) alSeen = JSON.parse(s) || []; } catch (e) { /* silencieux */ }
  function alSaveSeen() { try { localStorage.setItem(AL_SEEN_KEY, JSON.stringify(alSeen)); } catch (e) { /* silencieux */ } }
  function alMarkSeen(key) { if (alSeen.indexOf(key) === -1) { alSeen.push(key); alSaveSeen(); } }

  /* ============================================================
     4. HTML
     ============================================================ */

  const alSection = document.getElementById('album');
  if (!alSection) return;

  const AL_ICONS = {
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    paw: '<svg viewBox="0 0 100 100" fill="currentColor"><ellipse cx="50" cy="63" rx="23" ry="19"/><ellipse cx="22" cy="42" rx="9.5" ry="12.5"/><ellipse cx="40" cy="25" rx="9.5" ry="12.5"/><ellipse cx="60" cy="25" rx="9.5" ry="12.5"/><ellipse cx="78" cy="42" rx="9.5" ry="12.5"/></svg>',
    // Stats sobres : deux épées croisées (attaque) et un cœur (points de vie)
    sword: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l9.5 9.5M4 4h3.5L15 11.5M4 4v3.5L11.5 15"/><path d="M20 4l-9.5 9.5M20 4h-3.5L9 11.5M20 4v3.5L12.5 15"/><path d="M6.5 15.5l2 2M15.5 17.5l2-2M7.5 16.5L5 19M16.5 16.5L19 19"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5s-7.6-4.6-9.4-9.3C1.3 7.9 3.3 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.6 0 5.6 3.4 4.3 6.7-1.8 4.7-9.4 9.3-9.4 9.3z"/></svg>',
    frag: '<svg viewBox="0 0 24 24"><path d="M8.5 2.5h7l4.5 6L12 21.5 4 8.5z" fill="currentColor"/><path d="M4 8.5h16M8.5 2.5 12 8.5l3.5-6M12 8.5v13" fill="none" stroke="rgba(10,14,30,.35)" stroke-width="1.2" stroke-linejoin="round"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    croq: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.2 4.2a2.6 2.6 0 0 1 4.4 1.9l.1.3 4.5 4.5.3.1a2.6 2.6 0 1 1 1.9 4.4 2.6 2.6 0 1 1-4.4 1.9l-.1-.3-4.5-4.5-.3-.1a2.6 2.6 0 1 1-1.9-4.4 2.6 2.6 0 0 1 0-3.8z"/></svg>',
    booster: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M5 7h14M5 17h14"/><path d="M12 9.6l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z" fill="currentColor"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.2 6.6L21 11l-6.8 2.3L12 20l-2.2-6.7L3 11l6.8-2.4z"/></svg>'
  };
  function alEscape(str) { return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function alCardStats(p) {
    const sh = alIsShiny(p.key);
    const atk = sh ? Math.round(p.atk * (1 + AL_SHINY_BONUS)) : p.atk;
    const pv = sh ? Math.round(p.pv * (1 + AL_SHINY_BONUS)) : p.pv;
    return { atk, pv, bonus: sh ? 1 : 0 };
  }
  function alStatsHTML(p) {
    const st = alCardStats(p);
    return `<div class="alx-st"><span class="a ${st.bonus ? 'up' : ''}" title="Attaque">${AL_ICONS.sword}${st.atk}</span><span class="h ${st.bonus ? 'up' : ''}" title="Points de vie">${AL_ICONS.heart}${st.pv}</span></div>`;
  }

  // Image absente : joli fond teinté à la couleur de la rareté
  window.cannelleAlbumSwapFallback = function (imgEl) {
    if (!imgEl || imgEl.dataset.alFallbackDone) return;
    imgEl.dataset.alFallbackDone = '1';
    const span = document.createElement('span');
    span.className = 'alx-fallback';
    span.innerHTML = AL_ICONS.paw;
    imgEl.replaceWith(span);
  };
  const AL_ONERR = 'onerror="window.cannelleAlbumSwapFallback(this)"';

  /* Préchargement : les images des cartes sont téléchargées et décodées en arrière-plan
     à la première ouverture de l'album (et non plus dès l'arrivée sur le site, où elles
     pesaient 44 Mo sur la page d'accueil). */
  const alPreloaded = [];
  let alPreloadStarted = false;
  function alPreloadImages() {
    if (alPreloadStarted) return;
    alPreloadStarted = true;
    const srcs = ALBUM_PHOTOS.map(p => AL_IMG_DIR + p.img).concat([AL_IMG_DIR + AL_CARD_BACK_IMG]);
    let i = 0;
    const next = () => {
      // 6 téléchargements en parallèle, les suivants s'enchaînent
      while (i < srcs.length && alPreloaded.filter(im => !im._done).length < 6) {
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => { im._done = true; (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(next); };
        im.onerror = () => { im._done = true; next(); };
        im.src = srcs[i++];
        alPreloaded.push(im); // garde l'image en mémoire (cache décodé)
      }
    };
    next();
  }
  window.addEventListener('cannelle:navigate', ({ detail }) => { if (detail && detail.id === 'album') alPreloadImages(); });
  if (alSection.classList.contains('active')) alPreloadImages();

  alSection.innerHTML = `
    <div class="alx" id="alx">
      <div class="alx-sky" aria-hidden="true"><div class="alx-motes">${Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 53 + 7) % 100}%;top:${(i * 37 + 11) % 85}%;animation-delay:${(i * 0.7).toFixed(1)}s;animation-duration:${8 + (i % 5)}s"></i>`).join('')}</div></div>
      <div class="alx-wrap">
        <div class="alx-museum-nav" role="tablist" aria-label="Collections du musée">
          <button type="button" role="tab" id="alx-tab-cards" data-museum-tab="cards" aria-selected="true" aria-controls="alx-cards-panel">Cartes</button>
          <button type="button" role="tab" id="alx-tab-cursors" data-museum-tab="cursors" aria-selected="false" aria-controls="alx-cursors-panel" tabindex="-1">Curseur</button>
        </div>
        <div id="alx-cards-panel" role="tabpanel" aria-labelledby="alx-tab-cards">
        <header class="alx-hud">
          <section class="alx-panel alx-prog" aria-label="Progression de la collection">
            <div class="alx-ring">
              <svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="alx-ring-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1C4"/><stop offset=".5" stop-color="#E8C06A"/><stop offset="1" stop-color="#B8862F"/></linearGradient></defs>
                <circle class="bg" cx="60" cy="60" r="54"/><circle class="fg" id="alx-ring-fg" cx="60" cy="60" r="54"/></svg>
              <div class="alx-ring-c"><b id="alx-prog-n">0</b><span>/ ${ALBUM_PHOTOS.length} cartes</span></div>
            </div>
            <div class="alx-prog-r">
              <span class="alx-lbl">Collection</span>
              <div id="alx-rar" style="display:grid;gap:10px"></div>
              <div class="alx-titles" id="alx-titles"></div>
            </div>
          </section>
          <div class="alx-eco" id="alx-eco" style="display:contents"></div>
        </header>

        <div class="alx-bar">
          <div class="alx-filters" id="alx-filters"></div>
          <label for="alx-sort" style="position:absolute;left:-9999px">Trier les cartes</label>
          <select class="alx-sort" id="alx-sort">
            <option value="desc">Rareté : Légendaires d'abord</option>
            <option value="asc">Rareté : Communes d'abord</option>
            <option value="recent">Obtenues récemment</option>
            <option value="old">Obtenues en premier</option>
            <option value="atk">Attaque la plus forte</option>
            <option value="pv">Points de vie les plus hauts</option>
            <option value="num">Par numéro</option>
          </select>
        </div>

        <div id="al-grid"></div>
        <button class="al-reset-link" id="al-reset-btn" type="button">Réinitialiser mes cartes</button>
        </div>
        <div id="alx-cursors-panel" role="tabpanel" aria-labelledby="alx-tab-cursors" hidden></div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', `
    <div class="al-toast-zone" id="al-toast-zone"></div>
    <div class="alx-craft" id="alx-craft" role="dialog" aria-modal="true" aria-label="Atelier : fabriquer une carte"><div class="alx-craft-box" id="alx-craft-box"></div></div>
    <div class="alx-v" id="alx-v" role="dialog" aria-modal="true" aria-label="Carte en grand">
      <div class="alx-v-bg" id="alx-v-bg"></div>
      <div class="alx-v-top"><span class="alx-v-count" id="alx-v-count"></span><div class="alx-v-tools"><button class="alx-v-fsbtn" id="alx-v-fs" type="button" aria-label="Agrandir la carte en plein écran">${AL_ICONS.expand}<span>Plein écran</span></button><button class="alx-v-x" id="alx-v-x" type="button" aria-label="Fermer">${AL_ICONS.x}</button></div></div>
      <div class="alx-v-main">
        <div class="alx-v-stage" id="alx-v-stage"></div>
        <div class="alx-v-info" id="alx-v-info"></div>
      </div>
      <button class="alx-v-nav prev" id="alx-v-prev" type="button" aria-label="Carte précédente">${AL_ICONS.left}</button>
      <button class="alx-v-nav next" id="alx-v-next" type="button" aria-label="Carte suivante">${AL_ICONS.right}</button>
    </div>
    <div class="alx-bo" id="alx-bo" role="dialog" aria-modal="true" aria-label="Ouverture d'un booster"></div>
    <div class="alx-fs" id="alx-fs" role="dialog" aria-modal="true" aria-label="Carte en plein écran">
      <div class="alx-fs-bg"></div>
      <div id="alx-fs-stage" style="position:relative;z-index:1"></div>
      <button class="alx-fs-x" id="alx-fs-x" type="button" aria-label="Quitter le plein écran">${AL_ICONS.x}</button>
      <button class="alx-v-nav prev" id="alx-fs-prev" type="button" aria-label="Carte précédente">${AL_ICONS.left}</button>
      <button class="alx-v-nav next" id="alx-fs-next" type="button" aria-label="Carte suivante">${AL_ICONS.right}</button>
    </div>
  `);

  /* ============================================================
     5. RENDU DE LA COLLECTION (rangée par rareté)
     ============================================================ */

  let alFilter = 'all'; // 'all' | 'owned' | 'locked' | 'shiny' | clé de rareté
  let alMuseumView = 'cards';
  const AL_CURSOR_COLORS = [
    ['Argent', '#aab8c6'], ['Or', '#e7ba62'], ['Rose', '#e88cad'], ['Lilas', '#a991e8'],
    ['Bleu', '#6caee8'], ['Menthe', '#79cbb3'], ['Rouge', '#e56d6d'], ['Blanc', '#ffffff'], ['Anthracite', '#4c5666']
  ];
  function alRenderCursors() {
    const api = window.CannelleCursors, panel = document.getElementById('alx-cursors-panel');
    if (!api || !panel) return;
    const state = api.state();
    panel.innerHTML = `
      <div class="alx-cursor-heading"><div><h2>Ton curseur</h2><p>Un petit détail qui te suit partout sur le site. Choisis sa couleur.</p></div></div>
      <section class="alx-cursor-origin" aria-label="Personnaliser le curseur">
        <div class="alx-cursor-origin-art"><img data-cursor-origin-preview src="${api.preview('origin')}" alt="Ton curseur dans la couleur choisie"></div>
        <div><span class="alx-lbl">Personnalisable</span><h3>Métal, le curseur de Cannelle World</h3><p>Choisis une teinte ou crée ta propre couleur.</p>
          <div class="alx-cursor-colors" role="group" aria-label="Couleurs du curseur">${AL_CURSOR_COLORS.map(([label, color]) => `<button type="button" class="alx-cursor-swatch" data-cursor-color="${color}" style="--swatch:${color}" aria-label="${label}" title="${label}" aria-pressed="${state.color === color}"></button>`).join('')}</div>
          <label class="alx-cursor-picker">Couleur libre <input type="color" id="alx-cursor-color" value="${state.color}" aria-label="Choisir une couleur personnalisée"><output id="alx-cursor-hex">${state.color.toUpperCase()}</output></label>
        </div>
      </section>
      <p class="alx-cursor-note">Sur téléphone, tu peux préparer ta couleur ; le pointeur apparaît avec une souris.</p>
      <p class="alx-cursor-status" id="alx-cursor-status" role="status" aria-live="polite"></p>`;
  }
  function alSetMuseumView(view) {
    alMuseumView = view === 'cursors' ? 'cursors' : 'cards';
    document.querySelectorAll('[data-museum-tab]').forEach(button => {
      const selected = button.dataset.museumTab === alMuseumView;
      button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1;
    });
    document.getElementById('alx-cards-panel').hidden = alMuseumView !== 'cards';
    document.getElementById('alx-cursors-panel').hidden = alMuseumView !== 'cursors';
    if (alMuseumView === 'cursors') alRenderCursors();
  }
  window.cannelleOpenCursorCollection = function () { window.CannelleUI?.navigate('album'); alSetMuseumView('cursors'); };
  window.addEventListener('cannelle:cursors', event => {
    const api = window.CannelleCursors;
    if (alMuseumView !== 'cursors' || !api) return;
    if (event.detail?.reason === 'color') {
      const state = api.state(), panel = document.getElementById('alx-cursors-panel');
      panel.querySelector('[data-cursor-origin-preview]').src = api.preview('origin');
      panel.querySelector('#alx-cursor-color').value = state.color;
      panel.querySelector('#alx-cursor-hex').textContent = state.color.toUpperCase();
      panel.querySelectorAll('[data-cursor-color]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.cursorColor === state.color)));
    } else {
      const focusKey = document.activeElement?.dataset.cursorEquip;
      alRenderCursors();
      if (focusKey) document.querySelector(`[data-cursor-equip="${focusKey}"]`)?.focus({ preventScroll: true });
    }
    const status = document.getElementById('alx-cursor-status');
    if (status && event.detail?.saved === false) status.textContent = 'Le stockage est indisponible : ce choix ne sera conservé que pour cette session.';
  });
  document.getElementById('alx-cursors-panel').addEventListener('input', event => {
    if (event.target.id === 'alx-cursor-color') window.CannelleCursors?.setColor(event.target.value);
  });
  document.querySelector('.alx-museum-nav').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'cards' : event.key === 'End' ? 'cursors' : alMuseumView === 'cards' ? 'cursors' : 'cards';
    alSetMuseumView(next); document.getElementById('alx-tab-' + next).focus();
  });
  let alSort = 'desc';  // 'desc' | 'asc' (par rareté, en sections) | 'recent' | 'old' | 'atk' | 'pv' | 'num' (liste unique)
  const AL_SORT_KEY = 'cannelleAlbumSort', AL_FOLD_KEY = 'cannelleAlbumFolded';
  try { const v = localStorage.getItem(AL_SORT_KEY); if (v) alSort = v; } catch (e) { /* silencieux */ }
  let alFolded = [];
  try { alFolded = JSON.parse(localStorage.getItem(AL_FOLD_KEY) || '[]') || []; } catch (e) { alFolded = []; }
  const alBySections = () => alSort === 'desc' || alSort === 'asc';

  function alRarOrder() {
    const keys = Object.keys(AL_RARITY).sort((a, b) => AL_RARITY[a].order - AL_RARITY[b].order);
    return alSort === 'asc' ? keys : keys.reverse();
  }
  function alOrdered() {
    const ro = alRarOrder();
    const own = p => (alIsUnlocked(p.key) ? 0 : 1);          // cartes verrouillées à la fin
    const got = p => alGame.got[p.key] || 0;
    const cmp = {
      recent: (a, b) => own(a) - own(b) || got(b) - got(a) || a.num - b.num,
      old: (a, b) => own(a) - own(b) || got(a) - got(b) || a.num - b.num,
      atk: (a, b) => own(a) - own(b) || alCardStats(b).atk - alCardStats(a).atk || a.num - b.num,
      pv: (a, b) => own(a) - own(b) || alCardStats(b).pv - alCardStats(a).pv || a.num - b.num,
      num: (a, b) => a.num - b.num
    }[alSort] || ((a, b) => (ro.indexOf(a.rarity) - ro.indexOf(b.rarity)) || (a.num - b.num));
    return ALBUM_PHOTOS.slice().sort(cmp);
  }
  function alPasses(p) {
    return alFilter === 'all' || (alFilter === 'owned' && alIsUnlocked(p.key)) || (alFilter === 'locked' && !alIsUnlocked(p.key))
      || (alFilter === 'shiny' && alIsShiny(p.key)) || p.rarity === alFilter;
  }
  function alCardVars(p) {
    const r = AL_RARITY[p.rarity];
    return `--rc:${r.color};--rb:${r.bg}`;
  }

  /* ---------- Atelier : fabriquer une carte manquante avec des fragments ---------- */
  function alCanCraft(p) { return !p.event && !alIsUnlocked(p.key) && alGame.croq >= AL_CRAFT_COST[p.rarity]; }
  let alCraftKey = null, alCraftScrollY = null;
  function alRenderCraft() {
    const p = ALBUM_PHOTOS.find(x => x.key === alCraftKey);
    const box = document.getElementById('alx-craft-box');
    if (!p || !box) return;
    const r = AL_RARITY[p.rarity], cost = AL_CRAFT_COST[p.rarity], have = Math.max(0, alGame.croq), missing = Math.max(0, cost - have);
    document.getElementById('alx-craft').style.cssText = `--rc:${r.color};--rb:${r.bg}`;
    box.innerHTML = `
      <button class="alx-craft-x" type="button" data-alx-craft-close aria-label="Fermer l'atelier">${AL_ICONS.x}</button>
      <div class="alx-craft-kick">L'atelier de Cannelle</div>
      <div class="alx-craft-art"><img src="${AL_IMG_DIR}${alEscape(p.img)}" alt="" onerror="this.remove()"><span class="q">?</span></div>
      <h3>Carte n° ${p.num}</h3>
      <span class="alx-craft-rar">${r.label}</span>
      <p>Pas encore trouvée dans un booster ? Fabrique-la avec tes fragments, ceux que te rapportent tes doublons.</p>
      <div class="alx-craft-bal"><span>Prix<b>${cost}</b></span><span class="${missing ? 'short' : ''}">Tes fragments<b>${have}</b></span></div>
      <div class="alx-craft-bar" aria-hidden="true"><i style="width:${Math.min(100, have / cost * 100).toFixed(1)}%"></i></div>
      <button class="alx-btn" type="button" data-alx-craft-go ${missing ? 'disabled' : ''}>${missing ? `Encore ${missing} fragments` : `${AL_ICONS.frag} Fabriquer · ${cost} fragments`}</button>
      <p class="alx-craft-hint">${missing ? 'Chaque doublon tiré à la Grande Roue te rapporte des fragments.' : 'La carte arrive aussitôt dans ton album.'}</p>`;
  }
  function alOpenCraft(key) {
    if (alIsUnlocked(key)) return;
    alCraftKey = key;
    alCraftScrollY = window.scrollY;
    alRenderCraft();
    document.getElementById('alx-craft').classList.add('on');
    document.documentElement.classList.add('alx-lock');
    document.querySelector('[data-alx-craft-go]:not(:disabled)')?.focus({ preventScroll: true });
  }
  function alCloseCraft(keepLock) {
    const ov = document.getElementById('alx-craft');
    if (!ov || !ov.classList.contains('on')) return;
    ov.classList.remove('on');
    alCraftKey = null;
    if (!keepLock && !document.getElementById('alx-v').classList.contains('on') && !document.getElementById('alx-bo').classList.contains('on')) document.documentElement.classList.remove('alx-lock');
    if (alCraftScrollY !== null) { const y = alCraftScrollY; alCraftScrollY = null; const back = () => window.scrollTo({ top: y, left: 0, behavior: 'instant' }); back(); requestAnimationFrame(back); }
  }
  function alDoCraft(btn) {
    const p = ALBUM_PHOTOS.find(x => x.key === alCraftKey);
    if (!p || alIsUnlocked(p.key)) { alCloseCraft(); return; }
    const cost = AL_CRAFT_COST[p.rarity];
    if (alGame.croq < cost) return;
    if (!btn.classList.contains('armed')) {
      btn.classList.add('armed'); btn.dataset.label = btn.innerHTML; btn.textContent = 'Confirmer ? Clique encore';
      setTimeout(() => { if (btn.isConnected && btn.classList.contains('armed')) { btn.classList.remove('armed'); btn.innerHTML = btn.dataset.label; } }, 3000);
      return;
    }
    alGame.croq -= cost;
    alAddCard(p.key);
    alSave();
    alCheckSets();
    alCloseCraft();
    alToast(`Fabriquée à l'atelier : ${p.name} (${AL_RARITY[p.rarity].label}) !`);
    alRenderGrid();
    // Comme une nouvelle carte de booster : elle se retourne puis s'ouvre en grand
    const card = document.querySelector(`[data-al-card="${p.key}"]`);
    if (card) { card.scrollIntoView({ block: 'center', behavior: 'instant' }); setTimeout(() => card.click(), 120); }
  }
  document.addEventListener('click', e => {
    const ov = document.getElementById('alx-craft');
    if (!ov || !ov.classList.contains('on')) return;
    if (e.target.closest('[data-alx-craft-close]') || e.target === ov) { alCloseCraft(); return; }
    const go = e.target.closest('[data-alx-craft-go]');
    if (go && !go.disabled) alDoCraft(go);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('alx-craft')?.classList.contains('on')) { e.stopImmediatePropagation(); alCloseCraft(); }
  }, true);

  function alCardHTML(p, i) {
    if (!alIsUnlocked(p.key) && p.event) {
      // Carte d'événement : s'obtient uniquement au calendrier, pas d'atelier.
      return `
      <div class="alx-card locked" style="${alCardVars(p)}" aria-label="Carte n° ${p.num} à trouver : ${alEscape(p.condition)}">
        <div class="alx-card-in"><div class="alx-face alx-front">
          <span class="alx-num">n° ${p.num}</span>
          <img class="alx-sil" src="${AL_IMG_DIR}${alEscape(p.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">
          <div class="alx-lock"><span class="q">?</span>${AL_ICONS.lock}<p>${alEscape(p.condition)}</p></div>
        </div></div>
      </div>`;
    }
    if (!alIsUnlocked(p.key)) {
      return `
      <button class="alx-card locked ${alCanCraft(p) ? 'craftable' : ''}" type="button" data-al-craft="${p.key}" style="${alCardVars(p)}" aria-label="Carte n° ${p.num} à trouver. Ouvrir l'atelier">
        <div class="alx-card-in"><div class="alx-face alx-front">
          <span class="alx-num">n° ${p.num}</span>
          ${alCanCraft(p) ? `<span class="alx-craftable">${AL_ICONS.frag}Fabricable</span>` : ''}
          <img class="alx-sil" src="${AL_IMG_DIR}${alEscape(p.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">
          <div class="alx-lock"><span class="q">?</span>${AL_ICONS.lock}<p>${alEscape(p.condition)}</p><p class="alx-lock-craft">ou atelier : ${AL_CRAFT_COST[p.rarity]} fragments</p></div>
        </div></div>
      </button>`;
    }
    const unseen = alSeen.indexOf(p.key) === -1;
    const shiny = alIsShiny(p.key);
    return `
      <button class="alx-card ${unseen ? 'unseen' : ''} ${p.rarity === 'legendaire' ? 'leg' : ''} ${shiny ? 'shiny' : ''}" type="button" data-al-card="${p.key}" style="${alCardVars(p)}" aria-label="${alEscape(p.name)}${shiny ? ' (brillante)' : ''}">
        <div class="alx-card-in">
          <div class="alx-face alx-front">
            <img src="${AL_IMG_DIR}${alEscape(p.img)}" alt="" loading="lazy" decoding="async" ${AL_ONERR}>
            <span class="shine"></span>
            ${shiny ? '<span class="alx-sweep"></span>' : ''}
            <span class="alx-glare"></span>
            <span class="alx-num">n° ${p.num}${shiny ? ' <span class="sh">✦</span>' : ''}</span>
            <div class="alx-foot"><b>${alEscape(p.name)}</b>${alStatsHTML(p)}</div>
          </div>
          <div class="alx-face alx-back">${AL_ICONS.paw}<img src="${AL_IMG_DIR}${AL_CARD_BACK_IMG}" alt="" onerror="this.remove()"><span class="alx-new">NOUVELLE CARTE</span></div>
        </div>
      </button>`;
  }

  function alRenderFilters() {
    const owned = ALBUM_PHOTOS.filter(p => alIsUnlocked(p.key)).length;
    const chips = [
      { id: 'all', label: 'Toutes', n: ALBUM_PHOTOS.length },
      { id: 'owned', label: 'Obtenues', n: owned },
      { id: 'locked', label: 'À découvrir', n: ALBUM_PHOTOS.length - owned },
      { id: 'shiny', label: '✦ Brillantes', n: ALBUM_PHOTOS.filter(p => alIsShiny(p.key)).length }
    ].map(c => `<button type="button" class="alx-chip ${alFilter === c.id ? 'on' : ''}" data-alx-f="${c.id}">${c.label}<small>${c.n}</small></button>`);
    chips.push('<span class="alx-sep"></span>');
    alRarOrder().forEach(k => {
      if (!ALBUM_PHOTOS.some(p => p.rarity === k)) return;
      chips.push(`<button type="button" class="alx-chip ${alFilter === k ? 'on' : ''}" style="--rb:${AL_RARITY[k].bg}" data-alx-f="${k}"><i></i>${AL_RARITY[k].plural}</button>`);
    });
    document.getElementById('alx-filters').innerHTML = chips.join('');
  }

  function alRenderGrid() {
    const zone = document.getElementById('al-grid');
    const list = alOrdered().filter(alPasses);
    let idx = 0;
    if (!list.length) {
      zone.innerHTML = `<div class="alx-empty">Aucune carte ici pour l'instant.</div>`;
    } else if (!alBySections()) {
      zone.innerHTML = `<section class="alx-sec"><div class="alx-grid">${list.map(p => alCardHTML(p, idx++)).join('')}</div></section>`;
    } else {
      zone.innerHTML = alRarOrder().map(r => {
        const items = list.filter(p => p.rarity === r);
        if (!items.length) return '';
        const all = ALBUM_PHOTOS.filter(p => p.rarity === r);
        const got = all.filter(p => alIsUnlocked(p.key)).length;
        const done = got === all.length;
        const R = AL_RARITY[r];
        return `
          <section class="alx-sec ${done ? 'done' : ''} ${alFolded.indexOf(r) !== -1 ? 'folded' : ''}" style="--rc:${R.color};--rb:${R.bg}">
            <button class="alx-sec-h" type="button" data-alx-fold="${r}" aria-expanded="${alFolded.indexOf(r) === -1}">
              <i class="alx-sec-gem"></i>
              <h2>${R.plural}${done ? `<span class="alx-done-tag">${AL_ICONS.crown}Complété</span>` : ''}</h2>
              <span class="alx-sec-line"><u style="width:${(got / all.length * 100).toFixed(1)}%"></u></span>
              <span class="alx-sec-count"><span><b>${got}</b> / ${all.length}</span><i class="alx-chev">${AL_ICONS.chev}</i></span>
            </button>
            <div class="alx-sec-body"><div class="alx-sec-in"><div class="alx-grid">${items.map(p => alCardHTML(p, idx++)).join('')}</div></div></div>
          </section>`;
      }).join('');
    }

    const owned = ALBUM_PHOTOS.filter(p => alIsUnlocked(p.key)).length;
    document.getElementById('alx-prog-n').textContent = owned;
    document.getElementById('alx-ring-fg').style.strokeDashoffset = (339.3 * (1 - owned / ALBUM_PHOTOS.length)).toFixed(1);
    document.getElementById('alx-rar').innerHTML = Object.keys(AL_RARITY).sort((a, b) => AL_RARITY[b].order - AL_RARITY[a].order).map(r => {
      const all = ALBUM_PHOTOS.filter(p => p.rarity === r);
      if (!all.length) return '';
      const got = all.filter(p => alIsUnlocked(p.key)).length;
      return `<div class="alx-rr ${got === all.length ? 'done' : ''}" style="--rb:${AL_RARITY[r].bg};--rc:${AL_RARITY[r].color}"><i></i><span>${AL_RARITY[r].plural}</span><em><u style="width:${(got / all.length * 100).toFixed(1)}%"></u></em><b>${got}<small> / ${all.length}</small></b></div>`;
    }).join('');
    alRenderEco();
    alRenderFilters();
    if (alMuseumView === 'cursors') alRenderCursors();
  }

  function alRenderEco() {
    const shinyN = ALBUM_PHOTOS.filter(p => alIsShiny(p.key)).length;
    document.getElementById('alx-eco').innerHTML = `
      <div class="alx-side">
        <div class="alx-panel alx-res" style="--ic:#9FD4FF" title="Clique sur une carte verrouillée pour la fabriquer à l'atelier"><span class="alx-res-ic">${AL_ICONS.frag}</span><div><span class="alx-lbl">Fragments · atelier</span><b>${alGame.croq}</b></div></div>
        <div class="alx-panel alx-res" style="--ic:#F2C94C"><span class="alx-res-ic">${AL_ICONS.sparkle}</span><div><span class="alx-lbl">Brillantes</span><b>${shinyN}<small> / ${ALBUM_PHOTOS.filter(p => alCanShiny(p.key)).length}</small></b></div></div>
        <button class="alx-panel alx-res alx-roue" type="button" data-alx-roue style="--ic:#E8C06A" aria-label="Boosters à ouvrir : ${Math.max(0, alGame.boosters)}. Aller à la Grande Roue"><span class="alx-res-ic">${AL_ICONS.booster}</span><div><span class="alx-lbl">Boosters à ouvrir</span><b>${Math.max(0, alGame.boosters)}</b></div><span class="go">Grande Roue${AL_ICONS.arrow}</span></button>
        ${window.cannelleOpenArena ? `<button class="alx-arena" type="button" data-alx-arena><strong>${AL_ICONS.sword}L'Arène</strong>${AL_ICONS.arrow}</button>` : ''}
      </div>`;
    document.getElementById('alx-titles').innerHTML = alGame.titles
      .filter(k => AL_SET_TITLES[k])
      .map(k => `<span>${AL_ICONS.crown}${alEscape(AL_SET_TITLES[k])}</span>`).join('');
  }

  // Inclinaison 3D des cartes de la grille au survol (souris uniquement)
  (function alGridTilt() {
    const zone = document.getElementById('al-grid');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !(window.matchMedia && window.matchMedia('(hover: hover)').matches)) return;
    let cur = null;
    const reset = c => { if (!c) return; c.classList.remove('tilt'); const inn = c.querySelector('.alx-card-in'); if (inn) inn.style.transform = ''; };
    zone.addEventListener('mousemove', e => {
      const c = e.target.closest('.alx-card:not(.locked):not(.unseen):not(.flipping)');
      if (c !== cur) { reset(cur); cur = c; }
      if (!c) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.classList.add('tilt');
      c.querySelector('.alx-card-in').style.transform = `rotateY(${(x - .5) * 16}deg) rotateX(${(.5 - y) * 12}deg)`;
      c.style.setProperty('--gx', (x * 100) + '%'); c.style.setProperty('--gy', (y * 100) + '%');
    });
    zone.addEventListener('mouseleave', () => { reset(cur); cur = null; });
  })();

  document.getElementById('alx-sort').value = alSort;
  document.getElementById('alx-sort').addEventListener('change', e => {
    alSort = e.target.value;
    try { localStorage.setItem(AL_SORT_KEY, alSort); } catch (err) { /* silencieux */ }
    alRenderGrid();
  });
  document.getElementById('alx').addEventListener('click', e => {
    const museumTab = e.target.closest('[data-museum-tab]');
    if (museumTab) { alSetMuseumView(museumTab.dataset.museumTab); return; }
    const cursorEquip = e.target.closest('[data-cursor-equip]');
    if (cursorEquip) { window.CannelleCursors?.equip(cursorEquip.dataset.cursorEquip); return; }
    const cursorColor = e.target.closest('[data-cursor-color]');
    if (cursorColor) { window.CannelleCursors?.setColor(cursorColor.dataset.cursorColor); return; }
    if (e.target.closest('[data-cursor-tirage]')) { window.CannelleUI?.navigate('tirage'); return; }
    const fold = e.target.closest('[data-alx-fold]');
    if (fold) {
      const r = fold.dataset.alxFold, sec = fold.closest('.alx-sec'), i = alFolded.indexOf(r);
      if (i === -1) alFolded.push(r); else alFolded.splice(i, 1);
      sec.classList.toggle('folded', i === -1);
      fold.setAttribute('aria-expanded', String(i !== -1));
      try { localStorage.setItem(AL_FOLD_KEY, JSON.stringify(alFolded)); } catch (err) { /* silencieux */ }
      return;
    }
    const f = e.target.closest('[data-alx-f]');
    if (f) { alFilter = alFilter === f.dataset.alxF && AL_RARITY[f.dataset.alxF] ? 'all' : f.dataset.alxF; alRenderGrid(); return; }
    if (e.target.closest('[data-alx-arena]')) { if (window.cannelleOpenArena) window.cannelleOpenArena(); return; }
    if (e.target.closest('[data-alx-roue]')) { if (window.CannelleUI && window.CannelleUI.navigate) window.CannelleUI.navigate('tirage'); return; }
    const craft = e.target.closest('[data-al-craft]');
    if (craft) { alOpenCraft(craft.dataset.alCraft); return; }
    const card = e.target.closest('[data-al-card]');
    if (!card) return;
    const key = card.dataset.alCard;
    if (alSeen.indexOf(key) === -1) {
      // Nouvelle carte : on la retourne, puis elle s'ouvre en grand
      alMarkSeen(key);
      card.classList.add('flipping');
      card.classList.remove('unseen');
      const p = ALBUM_PHOTOS.find(x => x.key === key);
      if (p && (p.rarity === 'epique' || p.rarity === 'legendaire') && typeof launchConfetti === 'function') setTimeout(() => launchConfetti(p.rarity === 'legendaire' ? 60 : 30), 450);
      setTimeout(() => { card.classList.remove('flipping'); alOpenViewer(key); }, 750);
      return;
    }
    alOpenViewer(key);
  });

  /* ============================================================
     6. VUE EN GRAND (carte centrée)
     ============================================================ */

  let alViewKey = null;
  function alViewable() { return alOrdered().filter(p => alIsUnlocked(p.key) && alPasses(p)); }

  // Grande carte (vue en grand et plein écran)
  function alBigCardHTML(p, id) {
    const shiny = alIsShiny(p.key);
    return `
      <div class="alx-v-card ${shiny ? 'shiny' : ''} ${p.rarity === 'legendaire' ? 'leg' : ''}" id="${id}" style="--rc:${AL_RARITY[p.rarity].color};--rb:${AL_RARITY[p.rarity].bg}">
        <div class="alx-v-card-in">
          <img src="${AL_IMG_DIR}${alEscape(p.img)}" alt="${alEscape(p.name)}" ${AL_ONERR}>
          <span class="alx-num">n° ${p.num}${shiny ? ' <span class="sh">✦</span>' : ''}</span>
          ${shiny ? '<span class="alx-sweep"></span>' : ''}
          <span class="alx-glare"></span>
        </div>
      </div>`;
  }

  // ---------- Plein écran ----------
  const alFs = document.getElementById('alx-fs');
  // La carte s'agrandit en douceur depuis sa place dans la vue en grand, et y retourne en sortant
  const AL_FS_MS = 460, AL_FS_EASE = 'cubic-bezier(.22,.8,.24,1)';
  const alReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let alFsBusy = false;
  function alFsRender(swap) {
    const p = ALBUM_PHOTOS.find(x => x.key === alViewKey);
    if (!p) return;
    document.getElementById('alx-fs-stage').innerHTML = alBigCardHTML(p, 'alx-fs-card');
    if (swap) document.getElementById('alx-fs-card').classList.add('alx-fs-swap');
    const multi = document.getElementById('alx-v-prev').hidden === false;
    document.getElementById('alx-fs-prev').hidden = !multi;
    document.getElementById('alx-fs-next').hidden = !multi;
  }
  // transformation qui place la grande carte exactement sur la petite
  function alFsDelta(from, to) {
    const sx = from.width / to.width, sy = from.height / to.height;
    const dx = (from.left + from.width / 2) - (to.left + to.width / 2), dy = (from.top + from.height / 2) - (to.top + to.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
  }
  function alFsOpen() {
    if (!alViewKey || alFsBusy || alFs.classList.contains('on')) return;
    const src = document.getElementById('alx-tilt');
    alFsRender(false);
    const card = document.getElementById('alx-fs-card');
    alFs.classList.add('on');
    if (alReduce || !src || !card.animate) { alFs.classList.add('shown'); return; }
    alFsBusy = true;
    src.style.transform = ''; src.classList.remove('on');
    const from = src.getBoundingClientRect(), to = card.getBoundingClientRect();
    src.style.visibility = 'hidden';
    void alFs.offsetWidth;
    alFs.classList.add('shown');
    card.animate([{ transform: alFsDelta(from, to) }, { transform: 'none' }], { duration: AL_FS_MS, easing: AL_FS_EASE })
      .finished.catch(() => {}).then(() => { alFsBusy = false; src.style.visibility = ''; });
  }
  function alFsClose(instant) {
    if (!alFs.classList.contains('on')) return;
    const src = document.getElementById('alx-tilt'), card = document.getElementById('alx-fs-card');
    const done = () => { alFs.classList.remove('on', 'shown'); alFsBusy = false; if (src) src.style.visibility = ''; };
    if (instant === true || alReduce || !src || !card || !card.animate) { done(); return; }
    if (alFsBusy) return;
    alFsBusy = true;
    const to = card.getBoundingClientRect(), from = src.getBoundingClientRect();
    src.style.visibility = 'hidden';
    alFs.classList.remove('shown');
    card.animate([{ transform: 'none' }, { transform: alFsDelta(from, to) }], { duration: AL_FS_MS - 40, easing: AL_FS_EASE, fill: 'forwards' })
      .finished.catch(() => {}).then(done);
  }
  alFs.addEventListener('click', e => {
    if (e.target.closest('#alx-fs-prev')) { alStep(-1); return; }
    if (e.target.closest('#alx-fs-next')) { alStep(1); return; }
    alFsClose();
  });

  function alOpenViewer(key) {
    let list = alViewable();
    if (!list.some(x => x.key === key)) list = alOrdered().filter(p => alIsUnlocked(p.key));
    const p = list.find(x => x.key === key);
    if (!p) return;
    alViewKey = key;
    const r = AL_RARITY[p.rarity];
    const shiny = alIsShiny(p.key);
    const st = alCardStats(p);
    const v = document.getElementById('alx-v');
    v.style.cssText = `--rc:${r.color};--rb:${r.bg}`;
    document.getElementById('alx-v-bg').style.backgroundImage = `url('${AL_IMG_DIR}${p.img}')`;
    document.getElementById('alx-v-stage').innerHTML = alBigCardHTML(p, 'alx-tilt');
    if (document.getElementById('alx-fs').classList.contains('on')) alFsRender(true);
    const pos = list.indexOf(p);
    document.getElementById('alx-v-count').textContent = `Carte ${pos + 1} / ${list.length}`;
    const same = ALBUM_PHOTOS.filter(x => x.rarity === p.rarity).sort((a, b) => a.num - b.num);
    const sameGot = same.filter(x => alIsUnlocked(x.key)).length;
    const shinyCost = AL_SHINY_COST[p.rarity];
    const desc = p.desc && p.desc.replace(/[.!…\s]+$/, '').trim().toLowerCase() !== p.name.toLowerCase() ? p.desc : '';
    document.getElementById('alx-v-info').innerHTML = `
      <div class="alx-v-tags"><span class="alx-v-rar"><i></i>${r.label}</span>${shiny ? '<span class="alx-shiny-tag">✦ Brillante</span>' : ''}<span class="alx-v-num">n° ${p.num}</span></div>
      <h2 class="alx-v-name ${shiny ? 'shiny' : ''}">${alEscape(p.name)}</h2>
      ${desc ? `<p class="alx-v-desc">${alEscape(desc)}</p>` : ''}
      <div class="alx-v-st ${shiny ? 'shiny' : ''}">
        <span class="a">${AL_ICONS.sword}${st.atk}<small>attaque</small></span>
        <span class="h">${AL_ICONS.heart}${st.pv}<small>points de vie</small></span>
        ${st.bonus ? '<small>+10 % brillante</small>' : ''}
      </div>
      ${p.power ? `<p class="alx-v-power"><b>${alEscape(AL_POWERS[p.power].name)} :</b> ${alEscape(AL_POWERS[p.power].desc)}</p>` : ''}
      ${shiny || !alCanShiny(p.key) ? '' : `<div class="alx-v-actions"><button class="alx-btn ghost" type="button" data-alx-shinify="${p.key}" ${alGame.croq < shinyCost ? 'disabled' : ''}>✦ Rendre brillante · ${shinyCost} fragments</button></div>`}
      <p class="alx-v-strip-h">${r.plural} · ${sameGot} / ${same.length}</p>
      <div class="alx-v-strip">${same.map(x => alIsUnlocked(x.key)
        ? `<button class="alx-v-th ${x.key === key ? 'on' : ''}" type="button" data-alx-th="${x.key}" title="${alEscape(x.name)}"><img src="${AL_IMG_DIR}${alEscape(x.img)}" alt="" ${AL_ONERR}></button>`
        : `<span class="alx-v-th locked" title="${alEscape(x.condition)}">${AL_ICONS.lock}</span>`).join('')}</div>`;
    // fait défiler la bande de miniatures sans bouger le reste de la vue
    const on = document.querySelector('.alx-v-th.on'), strip = on && on.parentNode;
    if (on && strip) strip.scrollLeft = on.offsetLeft - strip.clientWidth / 2 + on.clientWidth / 2;
    const multi = list.length > 1;
    document.getElementById('alx-v-prev').hidden = !multi;
    document.getElementById('alx-v-next').hidden = !multi;
    if (!v.classList.contains('on')) {
      // On note où en était la page : le blocage du défilement la ramène tout en haut
      alViewScrollY = window.scrollY;
      v.classList.add('on');
      v.scrollTop = 0;
      document.documentElement.classList.add('alx-lock');
    }
  }
  let alViewScrollY = null;
  function alCloseViewer() {
    alFsClose(true);
    document.getElementById('alx-v').classList.remove('on');
    if (!document.getElementById('alx-bo').classList.contains('on')) document.documentElement.classList.remove('alx-lock');
    alViewKey = null;
    alRenderGrid();
    // Retour exactement là où on était au moment du clic sur la carte
    if (alViewScrollY !== null) {
      const y = alViewScrollY;
      alViewScrollY = null;
      const back = () => window.scrollTo({ top: y, left: 0, behavior: 'instant' });
      back();
      requestAnimationFrame(back);
    }
  }
  function alStep(d) {
    const list = alViewable().length ? alViewable() : alOrdered().filter(p => alIsUnlocked(p.key));
    if (!list.length || !alViewKey) return;
    const i = list.findIndex(p => p.key === alViewKey);
    const next = list[(i + d + list.length) % list.length];
    alMarkSeen(next.key);
    alOpenViewer(next.key);
  }
  document.getElementById('alx-v-x').addEventListener('click', alCloseViewer);
  document.getElementById('alx-v-fs').addEventListener('click', alFsOpen);
  document.getElementById('alx-v-stage').addEventListener('click', e => { if (e.target.closest('#alx-tilt')) alFsOpen(); });
  document.getElementById('alx-v-prev').addEventListener('click', () => alStep(-1));
  document.getElementById('alx-v-next').addEventListener('click', () => alStep(1));
  document.getElementById('alx-v-info').addEventListener('click', e => {
    const sh = e.target.closest('[data-alx-shinify]');
    if (sh && !sh.disabled) {
      if (!sh.classList.contains('armed')) {
        sh.classList.add('armed'); sh.dataset.label = sh.textContent; sh.textContent = 'Confirmer ? Clique encore';
        setTimeout(() => { if (sh.isConnected) { sh.classList.remove('armed'); sh.textContent = sh.dataset.label; } }, 3000);
        return;
      }
      const p = ALBUM_PHOTOS.find(x => x.key === sh.dataset.alxShinify);
      if (!p) return;
      const cost = AL_SHINY_COST[p.rarity];
      if (alGame.croq < cost || alIsShiny(p.key)) return;
      alGame.croq -= cost; alGame.shiny.push(p.key); alSave();
      alToast(`${p.name} est maintenant brillante !`);
      if (typeof launchConfetti === 'function') launchConfetti(40);
      alOpenViewer(p.key);
      return;
    }
    const th = e.target.closest('[data-alx-th]');
    if (th) { alMarkSeen(th.dataset.alxTh); alOpenViewer(th.dataset.alxTh); }
  });
  document.addEventListener('keydown', e => {
    if (!document.getElementById('alx-v').classList.contains('on')) return;
    if (alFs.classList.contains('on')) {
      if (e.key === 'Escape') alFsClose();
      else if (e.key === 'ArrowLeft') alStep(-1);
      else if (e.key === 'ArrowRight') alStep(1);
      return;
    }
    if (e.key === 'Escape') alCloseViewer();
    else if (e.key === 'ArrowLeft') alStep(-1);
    else if (e.key === 'ArrowRight') alStep(1);
  });

  // Inclinaison 3D de la carte en grand (souris)
  (function alTilt() {
    const stage = document.getElementById('alx-v-stage');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    stage.addEventListener('mousemove', e => {
      const t = document.getElementById('alx-tilt');
      if (!t) return;
      const r = t.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      t.classList.add('on');
      t.style.transform = `rotateY(${(x - .5) * 14}deg) rotateX(${(.5 - y) * 10}deg)`;
      t.style.setProperty('--gx', (x * 100) + '%');
      t.style.setProperty('--gy', (y * 100) + '%');
      t.style.setProperty('--hx', ((x - .5) * 120) + '%');
    });
    stage.addEventListener('mouseleave', () => {
      const t = document.getElementById('alx-tilt');
      if (t) { t.classList.remove('on'); t.style.transform = ''; }
    });
  })();

  // Balayage au doigt sur mobile
  (function alSwipe() {
    const v = document.getElementById('alx-v-stage');
    let x0 = null, y0 = null;
    v.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    v.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) alStep(dx < 0 ? 1 : -1);
      x0 = null;
    }, { passive: true });
  })();

  /* ============================================================
     7. FONDS D'ÉCRAN : retirés
     Les autres fichiers peuvent encore appeler ces fonctions :
     elles ne font simplement plus rien.
     ============================================================ */
  window.cannelleUnlockWallpaper = function () {};
  window.cannelleUnlockAllWallpapers = function () {};
  // Pont pour ticker.js / accueil.js
  window.cannelleGetAlbumProgress = function () {
    return { unlocked: ALBUM_PHOTOS.filter(p => alIsUnlocked(p.key)).length, total: ALBUM_PHOTOS.length };
  };

  document.getElementById('al-reset-btn').addEventListener('click', () => {
    if (!confirm('Réinitialiser la progression de tes cartes ?')) return;
    alUnlocked = [];
    alGame.shiny = []; alGame.croq = 0; alGame.pity = 0; alGame.titles = []; alGame.triggers = [];
    alSave();
    alRenderGrid();
  });

  /* ============================================================
     8. TOAST
     ============================================================ */

  function alToast(msg) {
    if (window.CannelleUI && window.CannelleUI.enqueue) {
      window.CannelleUI.enqueue({ key: 'album-' + msg, duration: 3600, show: () => alRenderToast(msg) });
    } else {
      alRenderToast(msg);
    }
  }
  function alRenderToast(msg) {
    const zone = document.getElementById('al-toast-zone');
    const el = document.createElement('div');
    el.className = 'al-toast';
    el.innerHTML = `${AL_ICONS.star}<span>${alEscape(msg)}</span>`;
    zone.appendChild(el);
    setTimeout(() => { el.classList.add('leaving'); setTimeout(() => el.remove(), 320); }, 3200);
  }

  /* ============================================================
     9. API GLOBALE DE DÉBLOCAGE
     ============================================================ */

  // Action accomplie sur le site : elle est seulement notée. Plus aucune carte
  // ni récompense n'est donnée ici, les cartes viennent uniquement des boosters.
  window.cannelleUnlockPhoto = function (key) {
    const photo = ALBUM_PHOTOS.find(p => p.key === key);
    if (!photo || alHasTrigger(key)) return;
    alGame.triggers.push(key);
    const isNew = alIsActionCard(photo) && alAddCard(key); // cartes d'essai du mode créateur uniquement
    const gift = alIsSpecialAction(photo) ? AL_ACTION_BOOSTERS : 0;
    if (gift > 0) alGame.boosters += gift;
    alSave();
    if (isNew) {
      alToast(`Nouvelle carte : ${photo.name} (${AL_RARITY[photo.rarity].label})${alIsShiny(key) ? ' ✦ brillante' : ''} !`);
    } else if (gift > 0) {
      alToast(`Bien joué : +${gift} booster${gift > 1 ? 's' : ''} à ouvrir à la Grande Roue !`);
    }
    alCheckSets();
    if (document.getElementById('al-grid')) alRenderGrid();
    if (AL_PAGE_VISIT_KEYS.indexOf(key) !== -1 && AL_PAGE_VISIT_KEYS.every(k => alHasTrigger(k))) {
      window.cannelleUnlockPhoto('toutes-pages');
    }
  };
  // Réservé au mode créateur (outils de test)
  window.cannelleUnlockAllPhotos = function () {
    ALBUM_PHOTOS.forEach(p => {
      alAddCard(p.key);
      if (!p.unlockWith && !alHasTrigger(p.key)) alGame.triggers.push(p.key);
    });
    alSave();
    alCheckSets();
    alRenderGrid();
  };

  /* ============================================================
     9bis. RARETÉS COMPLÉTÉES, BOOSTERS, FRAGMENTS
     ============================================================ */

  function alCheckSets() {
    Object.keys(AL_RARITY).forEach(k => {
      const all = ALBUM_PHOTOS.filter(p => p.rarity === k);
      if (!all.length || alGame.titles.indexOf(k) !== -1) return;
      if (all.every(p => alIsUnlocked(p.key))) {
        alGame.titles.push(k);
        alGame.boosters += AL_SET_REWARD_BOOSTERS;
        alSave();
        const title = AL_SET_TITLES[k] ? ` Titre « ${AL_SET_TITLES[k]} »` : '';
        alToast(`Toutes les ${AL_RARITY[k].plural.toLowerCase()} obtenues ! +${AL_SET_REWARD_BOOSTERS} boosters à ouvrir à la Grande Roue.${title}`);
        if (typeof launchConfetti === 'function') launchConfetti(80);
      }
    });
  }

  window.cannelleGiveBoosters = function (n, reason) {
    n = Math.max(0, Math.floor(n || 0));
    if (!n) return;
    alGame.boosters += n; alSave();
    alToast(`${reason ? reason + ' : ' : ''}+${n} booster${n > 1 ? 's' : ''} à ouvrir à la Grande Roue !`);
    if (document.getElementById('al-grid')) alRenderGrid();
  };
  window.cannelleGiveCroquettes = function (n, reason) {
    n = Math.max(0, Math.floor(n || 0));
    if (!n) return;
    alGame.croq += n; alSave();
    alToast(`${reason ? reason + ' : ' : ''}+${n} fragments`);
    if (document.getElementById('al-grid')) alRenderGrid();
  };
  window.cannelleGiveFragments = window.cannelleGiveCroquettes;

  /* ---------- Ponts pour la Grande Roue (draw.js) ----------
     La Grande Roue est le seul endroit où l'on ouvre des boosters. Elle demande
     ici une vraie carte de l'album, et lit / consomme le stock de boosters offerts. */
  function alCardInfo(p) {
    return { key: p.key, name: p.name, rarity: p.rarity, num: p.num, img: AL_IMG_DIR + p.img, owned: alIsUnlocked(p.key), shiny: alIsShiny(p.key) };
  }
  window.cannelleAlbumCardInfo = function (key) {
    const p = ALBUM_PHOTOS.find(x => x.key === key);
    return p ? alCardInfo(p) : null;
  };
  // Tire une carte de la rareté demandée parmi les cartes « booster ».
  // kind : 'new' (nouvelle), 'shiny-up' (devient brillante) ou 'dup' (doublon → fragments).
  // opts.newOnly : carte encore manquante garantie (booster gratuit du jour). Si la
  // rareté demandée est complète, une autre rareté manquante est choisie (mêmes chances).
  // Calendrier de Noël (noel.js) : offre une carte précise, ou des fragments.
  window.cannelleAlbumGiveCard = function (key) {
    const p = ALBUM_PHOTOS.find(x => x.key === key);
    if (!p) return false;
    const isNew = alAddCard(key);
    alSave();
    if (isNew) alToast(`Nouvelle carte : ${p.name} (${AL_RARITY[p.rarity].label})${alIsShiny(key) ? ' ✦ brillante' : ''} !`);
    alCheckSets();
    if (document.getElementById('al-grid')) alRenderGrid();
    return isNew;
  };
  window.cannelleAlbumAddFragments = function (n) {
    n = Math.max(0, Math.floor(Number(n) || 0));
    if (!n) return 0;
    alGame.croq += n; alSave();
    if (document.getElementById('al-grid')) alRenderGrid();
    return alGame.croq;
  };

  // Vrai s'il manque encore une carte Commune, Rare ou Épique (booster gratuit : nouvelle carte garantie).
  window.cannelleAlbumNewGuaranteed = function () {
    return ALBUM_PHOTOS.some(p => !alIsActionCard(p) && p.rarity !== 'legendaire' && !alIsUnlocked(p.key));
  };
  window.cannelleAlbumDrawCard = function (rarity, opts) {
    let pool = ALBUM_PHOTOS.filter(p => !alIsActionCard(p) && p.rarity === rarity);
    if (opts && opts.newOnly) {
      const missing = ALBUM_PHOTOS.filter(p => !alIsActionCard(p) && !alIsUnlocked(p.key));
      const sameRarity = missing.filter(p => p.rarity === rarity);
      if (sameRarity.length) pool = sameRarity;
      else if (missing.length) {
        // Rareté tirée déjà complète : nouvelle carte d'une autre rareté, mais jamais une
        // Légendaire offerte d'office. Les Légendaires restent rares jusqu'au bout : tirage
        // à 4 % ou atelier. S'il ne manque plus que des Légendaires, la carte est un doublon.
        const weights = { commune: 54, rare: 29, epique: 13 };
        const rarities = [...new Set(missing.filter(p => p.rarity !== 'legendaire').map(p => p.rarity))];
        if (rarities.length) {
          let roll = Math.random() * rarities.reduce((s, r) => s + (weights[r] || 1), 0), pick = rarities[0];
          for (const r of rarities) { roll -= weights[r] || 1; if (roll <= 0) { pick = r; break; } }
          pool = missing.filter(p => p.rarity === pick);
        }
      }
    }
    if (!pool.length) pool = ALBUM_PHOTOS.filter(p => !alIsActionCard(p));
    if (!pool.length) return null;
    const p = pool[Math.floor(Math.random() * pool.length)];
    const shinyRoll = alCanShiny(p.key) && Math.random() < AL_SHINY_CHANCE;
    let kind, gain = 0;
    if (!alIsUnlocked(p.key)) {
      alAddCard(p.key, { shiny: shinyRoll });
      kind = 'new';
      if (alSeen.indexOf(p.key) === -1) alSeen.push(p.key); // déjà révélée à la Grande Roue
    } else if (shinyRoll && !alIsShiny(p.key)) {
      alGame.shiny.push(p.key);
      kind = 'shiny-up';
    } else {
      gain = AL_DUST_GAIN[p.rarity] * (shinyRoll ? 2 : 1);
      alGame.croq += gain;
      kind = 'dup';
    }
    alSave(); alSaveSeen();
    alCheckSets();
    if (document.getElementById('al-grid')) alRenderGrid();
    return Object.assign(alCardInfo(p), { kind, gain });
  };
  // Vrai si l'action (secret, boutique, visite…) a déjà été accomplie une fois
  window.cannelleAlbumActionDone = function (key) { return alHasTrigger(key); };
  window.cannelleAlbumBoosterStock = function () { return Math.max(0, Math.floor(alGame.boosters || 0)); };
  window.cannelleAlbumTakeBooster = function () {
    if (!(alGame.boosters > 0)) return false;
    alGame.boosters--;
    alSave();
    if (document.getElementById('al-grid')) alRenderGrid();
    return true;
  };

  function alRollRarity(table) {
    const total = Object.keys(table).reduce((s, r) => s + table[r], 0);
    let x = Math.random() * total;
    for (const r of Object.keys(table)) { x -= table[r]; if (x < 0) return r; }
    return 'commune';
  }
  // Tire un booster : renvoie la liste des résultats (l'état est déjà sauvegardé)
  function alDrawBooster() {
    if (alGame.boosters <= 0) return null;
    alGame.boosters--;
    alGame.pity++;
    const results = [];
    const cursorPool = window.CannelleCursors?.catalog().filter(skin => !skin.base) || [];
    for (let i = 0; i < AL_BOOSTER_SIZE; i++) {
      const last = i === AL_BOOSTER_SIZE - 1;
      let rarity = alRollRarity(last ? AL_DROP_LAST : AL_DROP_NORMAL);
      if (last && alGame.pity >= AL_PITY_LEGENDARY) rarity = 'legendaire';
      if (rarity === 'commune' && cursorPool.length && Math.random() < AL_COMMON_CURSOR_CHANCE) {
        const skin = cursorPool[Math.floor(Math.random() * cursorPool.length)];
        const result = window.CannelleCursors.unlock(skin.key);
        if (result.ok) {
          const gain = result.isNew ? 0 : AL_DUST_GAIN.commune;
          alGame.croq += gain;
          results.push({ p: { ...skin, type: 'cursor' }, kind: result.isNew ? 'new' : 'dup', gain, shiny: false });
          continue;
        }
      }
      let pool = ALBUM_PHOTOS.filter(p => p.rarity === rarity);
      if (!pool.length) pool = ALBUM_PHOTOS;
      const p = pool[Math.floor(Math.random() * pool.length)];
      if (p.rarity === 'legendaire') alGame.pity = 0;
      const shinyRoll = alCanShiny(p.key) && Math.random() < AL_SHINY_CHANCE;
      let kind, gain = 0;
      if (!alIsUnlocked(p.key)) {
        alAddCard(p.key, { shiny: shinyRoll });
        kind = 'new';
        if (alSeen.indexOf(p.key) === -1) alSeen.push(p.key);
      } else if (shinyRoll && !alIsShiny(p.key)) {
        alGame.shiny.push(p.key);
        kind = 'shiny-up';
      } else {
        gain = AL_DUST_GAIN[p.rarity] * (shinyRoll ? 2 : 1);
        alGame.croq += gain;
        kind = 'dup';
      }
      results.push({ p, kind, gain, shiny: alIsShiny(p.key) });
    }
    alSave(); alSaveSeen();
    alCheckSets();
    return results;
  }

  // ---------- Fenêtre d'ouverture de booster ----------
  const alBo = document.getElementById('alx-bo');
  function alBoCardHTML(res, i) {
    const p = res.p;
    if (p.type === 'cursor') {
      return `<button class="alx-bo-card alx-card alx-bo-cursor" type="button" data-alx-bo="${i}" style="${alCardVars(p)};animation-delay:${i * 120}ms" aria-label="Retourner la récompense ${i + 1}">
        <span class="alx-bo-res ${res.kind === 'new' ? 'new' : 'dup'}">${res.kind === 'new' ? 'Nouveau curseur' : `Doublon · +${res.gain} fragment`}</span>
        <div class="alx-bo-in"><div class="alx-face alx-front"><img src="${window.CannelleCursors.preview(p.key)}" alt="Curseur ${alEscape(p.name)}"><span class="alx-num">Curseur · Commune</span><div class="alx-foot"><b>${alEscape(p.name)}</b><span>À équiper dans le musée</span></div></div>
        <div class="alx-face alx-back">${AL_ICONS.paw}<img src="${AL_IMG_DIR}${AL_CARD_BACK_IMG}" alt="" onerror="this.remove()"></div></div></button>`;
    }
    const tag = res.kind === 'new' ? (res.shiny ? '<span class="alx-bo-res shiny">✦ Nouvelle brillante</span>' : '<span class="alx-bo-res new">Nouvelle carte</span>')
      : res.kind === 'shiny-up' ? '<span class="alx-bo-res shiny">✦ Devient brillante</span>'
      : `<span class="alx-bo-res dup">Doublon · +${res.gain} fragments</span>`;
    return `
      <button class="alx-bo-card alx-card ${p.rarity === 'legendaire' ? 'leg' : ''} ${res.shiny ? 'shiny' : ''}" type="button" data-alx-bo="${i}" style="${alCardVars(p)};animation-delay:${i * 120}ms" aria-label="Retourner la carte ${i + 1}">
        ${tag}
        <div class="alx-bo-in">
          <div class="alx-face alx-front">
            <img src="${AL_IMG_DIR}${alEscape(p.img)}" alt="${alEscape(p.name)}" ${AL_ONERR}>
            ${res.shiny ? '<span class="alx-sweep"></span>' : ''}
            <span class="alx-num">n° ${p.num}${res.shiny ? ' <span class="sh">✦</span>' : ''}</span>
            <div class="alx-foot"><b>${alEscape(p.name)}</b>${alStatsHTML(p)}</div>
          </div>
          <div class="alx-face alx-back">${AL_ICONS.paw}<img src="${AL_IMG_DIR}${AL_CARD_BACK_IMG}" alt="" onerror="this.remove()"></div>
        </div>
      </button>`;
  }
  let alBoResults = null;
  function alBoActions() {
    const allOpen = alBoResults && !alBo.querySelector('.alx-bo-card:not(.open)');
    const acts = alBo.querySelector('.alx-bo-acts');
    if (!acts) return;
    acts.innerHTML = allOpen
      ? `${alGame.boosters ? `<button class="alx-btn" type="button" data-alx-bo-again>Ouvrir un autre booster (${alGame.boosters})</button>` : ''}${alBoResults.some(result => result.p.type === 'cursor') ? '<button class="alx-btn" type="button" data-alx-bo-cursors>Mes curseurs</button>' : ''}<button class="alx-btn ghost" type="button" data-alx-bo-close>Retour au musée</button>`
      : `<button class="alx-btn ghost" type="button" data-alx-bo-all>Tout retourner</button>`;
  }
  function alBoReveal(btn) {
    if (!btn || btn.classList.contains('open')) return;
    btn.classList.add('open');
    const res = alBoResults[+btn.dataset.alxBo];
    if (res && (res.p.rarity === 'epique' || res.p.rarity === 'legendaire' || res.shiny)) {
      setTimeout(() => {
        if (!btn.isConnected) return;
        const f = document.createElement('span'); f.className = 'alx-bo-flash'; btn.appendChild(f);
        setTimeout(() => f.remove(), 850);
        if (res.p.rarity === 'legendaire') { const r = document.createElement('span'); r.className = 'alx-bo-rays'; btn.appendChild(r); }
        if (typeof launchConfetti === 'function') launchConfetti(res.p.rarity === 'legendaire' ? 70 : 30);
      }, 380);
    }
    alBoActions();
  }
  window.cannelleOpenBooster = function () {
    const results = alDrawBooster();
    if (!results) { alToast("Plus de booster pour l'instant : reviens demain, complète une rareté ou gagne à l'Arène !"); return; }
    alBoResults = results;
    // Le sachet brille de la couleur de la meilleure carte qu'il contient
    const best = results.map(r => r.p).sort((a, b) => AL_RARITY[b.rarity].order - AL_RARITY[a.rarity].order)[0];
    const glow = best.rarity === 'legendaire' ? 'conic-gradient(#FFE08A, #FF9F5A, #F06BC4, #8E7CFF, #55D4EA, #8BF0B4, #FFE08A)' : AL_RARITY[best.rarity].color;
    alBo.innerHTML = `
      <h2>Booster</h2>
      <div class="alx-pack-wrap">
        <button class="alx-pack" type="button" data-alx-pack style="--pg:${glow}" aria-label="Déchirer le booster">
          <span class="alx-pack-top"></span>
          <span class="alx-pack-body">${AL_ICONS.paw}<b>Cannelle World</b><small>Booster · ${AL_BOOSTER_SIZE} récompenses</small></span>
        </button>
        <span class="alx-pack-hint">Touche le sachet pour le déchirer</span>
      </div>
      <span class="alx-bo-hint">Fragments : ${alGame.croq} · Boosters restants : ${alGame.boosters}</span>`;
    alBo.classList.add('on');
    document.documentElement.classList.add('alx-lock');
  };
  function alBoTear(pack) {
    if (pack.classList.contains('torn') || pack.classList.contains('shake')) return;
    pack.classList.add('shake');
    setTimeout(() => {
      pack.classList.remove('shake'); pack.classList.add('torn');
      const hint = alBo.querySelector('.alx-pack-hint'); if (hint) hint.remove();
      setTimeout(() => {
        if (!alBoResults) return;
        alBo.innerHTML = `
          <h2>Booster</h2>
          <p class="sub">Retourne tes récompenses. La 3e est une carte au moins Rare.</p>
          <div class="alx-bo-row">${alBoResults.map(alBoCardHTML).join('')}</div>
          <div class="alx-bo-acts"></div>
          <span class="alx-bo-hint">Fragments : ${alGame.croq} · Boosters restants : ${alGame.boosters}</span>`;
        alBoActions();
      }, 700);
    }, 450);
  }
  function alBoClose() {
    alBo.classList.remove('on');
    alBoResults = null;
    if (!document.getElementById('alx-v').classList.contains('on')) document.documentElement.classList.remove('alx-lock');
    alRenderGrid();
  }
  alBo.addEventListener('click', e => {
    const pk = e.target.closest('[data-alx-pack]');
    if (pk) { alBoTear(pk); return; }
    const c = e.target.closest('[data-alx-bo]');
    if (c) { alBoReveal(c); return; }
    if (e.target.closest('[data-alx-bo-all]')) { alBo.querySelectorAll('.alx-bo-card:not(.open)').forEach((b, i) => setTimeout(() => alBoReveal(b), i * 220)); return; }
    if (e.target.closest('[data-alx-bo-again]')) { window.cannelleOpenBooster(); return; }
    if (e.target.closest('[data-alx-bo-cursors]')) { alBoClose(); window.cannelleOpenCursorCollection(); return; }
    if (e.target.closest('[data-alx-bo-close]')) alBoClose();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && alBo.classList.contains('on') && !alBo.querySelector('.alx-bo-card:not(.open)')) alBoClose();
  });

  // ---------- Pont pour l'Arène (arene.js) ----------
  window.CannelleAlbum = {
    imgDir: AL_IMG_DIR,
    backImg: AL_CARD_BACK_IMG,
    rarity: AL_RARITY,
    powers: AL_POWERS,
    icons: AL_ICONS,
    cards: function () {
      return ALBUM_PHOTOS.map(p => {
        const st = alCardStats(p);
        return { key: p.key, num: p.num, name: p.name, desc: p.desc, img: p.img, rarity: p.rarity,
          atk: st.atk, pv: st.pv, power: p.power, owned: alIsUnlocked(p.key), shiny: alIsShiny(p.key) };
      });
    },
    giveBoosters: (n, reason) => window.cannelleGiveBoosters(n, reason),
    giveCroquettes: (n, reason) => window.cannelleGiveCroquettes(n, reason),
    refresh: () => alRenderGrid()
  };

  /* ============================================================
     10. DÉCLENCHEURS DÉJÀ CÂBLÉS
     ============================================================ */

  const AL_PAGE_TO_KEY = { jeux: 'visite-jeux', boutique: 'visite-boutique', blog: 'visite-blog', petition: 'visite-petition' };
  window.addEventListener('cannelle:navigate', ({ detail: { id } }) => {
    if (AL_PAGE_TO_KEY[id]) window.cannelleUnlockPhoto(AL_PAGE_TO_KEY[id]);
  });

  // Accueil : débloqué en atteignant la section des chiffres, après la carte.
  (function wireAccueilScroll() {
    const lastCardEl = document.querySelector('#acc-nums') || document.querySelector('.attraction-card.petition');
    if (!lastCardEl || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { window.cannelleUnlockPhoto('visite-accueil'); observer.disconnect(); } });
    }, { threshold: 0.3 });
    observer.observe(lastCardEl);
  })();

  // Easter egg : 5 clics rapides sur le logo
  (function wireLogoEasterEgg() {
    const logo = document.querySelector('.logo');
    if (!logo) return;
    let clicks = 0, timer = null;
    logo.addEventListener('click', () => {
      clicks++;
      clearTimeout(timer);
      timer = setTimeout(() => { clicks = 0; }, 2500);
      if (clicks === 5) window.cannelleUnlockPhoto('secret-logo');
    });
  })();

  // Boutique : détecté depuis l'extérieur, sans toucher boutique.js
  document.addEventListener('click', e => {
    if (e.target.closest('[data-bq-open]')) window.cannelleUnlockPhoto('boutique-fiche');
    if (e.target.closest('[data-bq-add]') || e.target.closest('#bq-pm-add')) {
      window.cannelleUnlockPhoto('boutique-panier');
    }
  });
  const alCheckoutModal = document.getElementById('bq-checkout-modal');
  if (alCheckoutModal && typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => {
      if (alCheckoutModal.querySelector('.bq-confirm')) window.cannelleUnlockPhoto('boutique-commande');
    }).observe(alCheckoutModal, { childList: true });
  }

  // Temps passé sur le site
  setTimeout(() => window.cannelleUnlockPhoto('temps-site'), 5 * 60 * 1000);

  /* ============================================================
     11. INITIALISATION
     ============================================================ */

  alRenderGrid();

  // Charge l'Arène (arene.js, même dossier que album.js) si elle n'est pas déjà là
  if (!window.cannelleOpenArena && !document.querySelector('script[data-cannelle-arena]')) {
    const s = document.createElement('script');
    s.src = AL_SCRIPT_DIR + 'arene.js?v=atelier-20261114';
    s.dataset.cannelleArena = '1';
    s.onload = () => alRenderEco();
    s.onerror = () => { /* pas d'arène : l'album fonctionne sans */ };
    document.head.appendChild(s);
  }

})();
