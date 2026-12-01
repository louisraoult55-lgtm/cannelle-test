/* ============================================================
   CANNELLE WORLD — BOUTIQUE OFFICIELLE « CANNELLE & CO »
   Fichier 100% autonome : injecte son propre CSS et son propre
   HTML (section #boutique + panier, checkout, suivi de colis).
   index.html et style.css n'ont jamais besoin d'être modifiés.

   ------------------------------------------------------------
   CE QUE CONTIENT CE FICHIER
   - Une boutique au look Shopify moderne : bandeau d'annonce,
     en-tête collant, héros, collections, filtres/tri, fiches
     produit avec galerie + zoom, avis clients, recommandations.
   - Panier en tiroir (barre « livraison offerte », suggestions).
   - Checkout sur une seule page (paiement express, livraison,
     mode d'expédition, paiement carte ou Nuggets, code promo).
     La carte est toujours refusée : seuls les Nuggets finalisent.
   - Suivi de colis en temps réel, calculé à partir de l'heure de
     la commande (standard ≈ 2 jours, express ≈ 20 h) : carte du
     trajet, étapes, historique, notifications sur tout le site.
   - La « retombée » : une fois livré, on ouvre le colis (animation),
     un cadeau surprise est offert (goodie + Nuggets) et les articles
     reçus débloquent le droit de laisser un avis « Achat vérifié ».

   STOCKAGE (localStorage)
   - cannelleLandCart / cannelleBoutiqueFavoris : panier, favoris
   - cannelleOrders : commandes (partagé avec commande.js,
     profile.js et defis.js). Les commandes boutique ont kind:'boutique'.
   - cannelleBoutiqueMyReviews : avis laissés par la visiteuse
   - cannelleBoutiqueCustomer : dernière adresse saisie

   PONTS EXPOSÉS
   - window.cannelleOpenOrders(), window.cannelleOpenOrderTracking(id)
   - window.cannelleRenderOrdersInto(el, { onOpen }) (menu Profil)
   - window.cannelleOrdersAttentionCount() (colis livrés à ouvrir)
   - window.cannelleBoutiqueCreatorTab(body, api) (mode créateur)
   - window.cannelleGetNewBoutiqueCount() (ticker)

   COMPATIBILITÉ : album.js repère toujours data-bq-open,
   data-bq-add, #bq-pm-add et .bq-confirm dans #bq-checkout-modal.
   ============================================================ */

(function () {
  'use strict';

  /* ============================================================
     1. CATALOGUE PRODUITS (inchangé)
     ============================================================ */

  const BQ_IMG_DIR = 'images/boutique/';

  const BQ_PRODUCTS = [
    {
      id: 'pack-decouverte', nom: 'Pack découverte Cannelle World', marque: 'Cannelle & Co', cat: 'Alimentaire',
      prix: 14.90, img: 'pack-decouverte.png', badge: 'Pack découverte', tailles: null,
      note: 4.9, avis: 214,
      courte: "Le Pet, les Nuggets et la canette collector, réunis pour découvrir tout l'univers d'un coup.",
      longue: "Pourquoi choisir quand on peut tout avoir ? Ce pack réunit le Pet de Cannelle, les Nuggets low calories halal et la canette Red Bull édition Cannelle, trois incontournables, un seul colis, un prix plus doux que pris séparément. Le point d'entrée parfait dans l'univers Cannelle & Co.",
      avisPerso: [
        { n: 'Inès D.', s: 5, t: "Parfait pour tester sans se ruiner sur les trois à la fois. Le rapport qualité-prix est réel, même pour une blague." },
        { n: 'Yanis R.', s: 5, t: "Offert à un ami fan de Cannelle, il a adoré déballer les trois d'un coup. Emballage soigné." }
      ]
    },
    {
      id: 'canco-pet', nom: 'Pet de Cannelle', marque: 'Cannelle & Co', cat: 'Non alimentaire',
      prix: 9.99, img: 'canco-pet.webp', badge: 'Best-seller', tailles: null,
      note: 4.9, avis: 3412,
      courte: "L'authentique pet de Cannelle, capturé à la source et scellé sous vide.",
      longue: "Chaque exemplaire est numéroté et livré avec son certificat d'authenticité signé d'une empreinte de patte. Récolté après un repas nuggets-crêpes pour une puissance aromatique maximale. Cannelle & Co décline toute responsabilité en cas d'ouverture.",
      avisPerso: [
        { n: 'Marion L.', s: 5, t: "Le bocal en verre est magnifique, on dirait une vraie conserve de grand-mère. Par contre l'odeur au moment de l'ouverture, personne ne nous avait prévenus à ce point." },
        { n: 'Le voisin (frère de Cannelle)', s: 4, t: "Authentique à 100%, mon chien a reniflé le bocal fermé pendant dix minutes sans comprendre. Certificat très classe." },
        { n: 'Hugo P.', s: 5, t: "Acheté pour rire, gardé fermé sur l'étagère du salon comme objet de collection. Personne n'a encore osé l'ouvrir." }
      ]
    },
    {
      id: 'redbull-canette', nom: 'Canette Red Bull édition Cannelle', marque: 'Red Bull', cat: 'Alimentaire',
      prix: 2.50, img: 'redbull-canette.webp', badge: 'Best-seller', tailles: null,
      note: 4.8, avis: 1247,
      courte: "La boisson énergisante officielle des zoomies de Cannelle.",
      longue: "Édition collector développée après que Red Bull a chronométré Cannelle à 34 km/h dans le couloir de l'appartement. Goût classique, canette collector à son effigie. Ailes non incluses : il court déjà bien assez vite comme ça.",
      avisPerso: [
        { n: 'Théo B.', s: 5, t: "Même goût que la canette classique, mais impossible de la recycler, je la garde en souvenir sur mon bureau." },
        { n: 'Sofiane K.', s: 4, t: "Le visuel de Cannelle sur la canette est très net, jolie qualité d'impression. Le goût n'a pas changé, comme attendu." },
        { n: 'Camille R.', s: 5, t: "Craquée devant tant de mignonnerie sur une canette d'énergisant, ça fait un cadeau original pour pas cher." }
      ]
    },
    {
      id: 'carrefour-nuggets', nom: 'Nuggets low calories halal', marque: 'Carrefour', cat: 'Alimentaire',
      prix: 4.99, img: 'carrefour-nuggets.webp', badge: 'Best-seller', tailles: null,
      note: 4.9, avis: 2130,
      courte: "Les nuggets préférés de Cannelle, enfin en version légère et halal.",
      longue: "Recette co-développée avec Cannelle après 47 sessions de dégustation (toutes validées). Panure croustillante, 30 % de calories en moins, il fallait bien ça pour garder la ligne à 6 kg. Le produit qui a lancé toute la collab Carrefour.",
      avisPerso: [
        { n: 'Nadia F.', s: 5, t: "Le paquet est identique à la photo, panure bien dorée. Mon chien n'a fait qu'une bouchée de chaque nugget, littéralement." },
        { n: 'Karim Z.', s: 5, t: "Bon rapport qualité-prix pour du halal allégé, on sent que Carrefour n'a pas fait ça à moitié." },
        { n: 'Anissa T.', s: 4, t: "Très bon, juste un peu petit comme portions individuelles pour un gros appétit humain qui a essayé aussi." }
      ]
    },
    {
      id: 'remili-tshirt', nom: 'T-shirt Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 34.90, img: 'remili-tshirt.webp', badge: 'Collab exclusive', tailles: ['S', 'M', 'L', 'XL'],
      note: 4.7, avis: 892,
      courte: "Le t-shirt signature de la collab Remili × Cannelle, coupe oversize.",
      longue: "Coton premium, sérigraphie patte dorée au dos. Porté par Cannelle lors de la fashion week du quartier, Shelby, la vieille du quartier, n'en revient toujours pas. Sur un chihuahua de 6 kg, tout est oversize de toute façon.",
      avisPerso: [
        { n: 'Éléonore D.', s: 5, t: "Le noir est profond, ne ternit pas au lavage, et la broderie dorée résiste très bien. Coupe parfaite sur mon chihuahua." },
        { n: 'Julien M.', s: 4, t: "Beau tissu, mais j'aurais aimé une taille intermédiaire entre le S et le M pour un ajustement parfait." },
        { n: 'Claire V.', s: 5, t: "Le monogramme brodé fait vraiment premium, pas du tout print bas de gamme. Très satisfaite." }
      ]
    },
    {
      id: 'remili-doudoune', nom: 'Doudoune Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 119.00, img: 'remili-doudoune.webp', badge: 'Édition limitée', tailles: ['S', 'M', 'L', 'XL'],
      note: 4.9, avis: 754, stockRestant: 4,
      courte: "Chaleur maximale, esprit sieste sous la couette même dehors.",
      longue: "Garnissage haute densité, col montant, finitions dorées. Conçue pour reproduire fidèlement la sensation « sous la couette » en extérieur. Série numérotée, chaque pièce est signée d'une empreinte de patte.",
      avisPerso: [
        { n: 'Bastien G.', s: 5, t: "La fermeture éclair dorée est du solide, pas de la pacotille qui bloque au bout de deux sorties. Chaleur au rendez-vous." },
        { n: 'Lucie A.', s: 5, t: "L'étiquette numérotée sur le côté est un joli détail, on sent vraiment l'édition limitée. Mon chien a l'air d'un mannequin dedans." },
        { n: 'Sofiane K.', s: 4, t: "Très chaude, parfaite pour l'hiver. Le seul bémol : difficile à enfiler seul la première fois, il faut s'entraîner." }
      ]
    },
    {
      id: 'ferrero-rose', nom: 'Ferrero Rose édition Cannelle', marque: 'Ferrero', cat: 'Alimentaire',
      prix: 8.90, img: 'ferrero-rose.webp', badge: 'Édition limitée', tailles: null,
      note: 4.9, avis: 442, stockRestant: 9,
      courte: "Le coffret doré et rose imaginé par Ferrero pour la star du quartier.",
      longue: "Coffret édition limitée aux couleurs de Cannelle. Chaque bouchée est enrobée d'un emballage rose gold, avec un mot doux imprimé à l'intérieur. Le cadeau officiel des grandes occasions à Cannelle World.",
      avisPerso: [
        { n: 'Marion L.', s: 5, t: "Le coffret rose est superbe à offrir tel quel, pas besoin d'emballage cadeau supplémentaire. Chocolats fondants comme il faut." },
        { n: 'Camille R.', s: 5, t: "Offert à ma belle-mère qui adore les chihuahuas, énorme succès. Le mot doux à l'intérieur du couvercle a fait toute la différence." },
        { n: 'Théo B.', s: 4, t: "Très bon et joliment présenté, juste un peu cher pour la quantité de chocolats dans la boîte." }
      ]
    },
    {
      id: 'inshape-whey', nom: 'Whey Cannelle', marque: "Cannelle in'shape", cat: 'Alimentaire',
      prix: 29.90, img: 'inshape-whey.webp', badge: 'Nouveauté', tailles: null,
      note: 4.7, avis: 164,
      courte: "La protéine officielle du programme prise de masse de Cannelle : objectif 6,5 kg.",
      longue: "Saveur exclusive nugget-crêpe, mise au point dans les laboratoires Cannelle in'shape. 25 g de protéines par dose, digestion facile, précision importante quand on connaît la réputation de Cannelle en la matière.",
      avisPerso: [
        { n: 'Julien M.', s: 5, t: "Le goût nugget-crêpe est étonnamment bon, pas du tout écœurant comme certaines whey classiques. Le pot noir fait très pro sur l'étagère." },
        { n: 'Karim Z.', s: 4, t: "Bonne dissolution au shaker, pas de grumeaux. Le dosage 25g par dose est clairement indiqué sur l'étiquette, pratique." },
        { n: 'Nadia F.', s: 5, t: "Acheté pour la blague au départ, devenu un vrai indispensable de ma routine post-sport depuis." }
      ]
    },
    {
      id: 'canco-mug-cannelle', nom: 'Mug Cannelle', marque: 'Cannelle & Co', cat: 'Non alimentaire',
      prix: 14.50, img: 'canco-mug-cannelle.webp', badge: null, tailles: null,
      note: 4.8, avis: 677,
      courte: "Le mug officiel avec le portrait présidentiel de Cannelle.",
      longue: "Céramique épaisse, 350 ml, passe au lave-vaisselle. Le portrait de Cannelle en pose officielle d'ancien président des États-Unis, regard tourné vers l'horizon (et vers les nuggets). Le classique de la collection Cannelle & Co.",
      avisPerso: [
        { n: 'Anissa T.', s: 5, t: "L'impression du portrait est nette et ne part pas au lave-vaisselle après plusieurs mois d'utilisation quotidienne." },
        { n: 'Bastien G.', s: 5, t: "Mon collègue me l'a piqué au bureau tellement il le trouvait mignon, j'ai dû en recommander un deuxième." },
        { n: 'Éléonore D.', s: 4, t: "Très joli mug, céramique bien épaisse qui garde le café chaud longtemps. Juste un peu petit à mon goût." }
      ]
    },
    {
      id: 'canco-mug-shelby', nom: 'Mug Shelby', marque: 'Cannelle & Co', cat: 'Non alimentaire',
      prix: 14.50, img: 'canco-mug-shelby.webp', badge: 'Collab exclusive', tailles: null,
      note: 4.7, avis: 254,
      courte: "En hommage à Shelby, la vieille du quartier et amie officielle de Cannelle.",
      longue: "Céramique épaisse, 350 ml. Shelby y figure dans sa pose légendaire : assise devant chez elle, l'air de tout savoir sur tout le monde. Cannelle ne rate jamais une occasion de la mentionner, ce mug non plus.",
      avisPerso: [
        { n: 'Propriétaire de Shelby', s: 4, t: "Shelby trouve que la photo n'est pas sous son meilleur profil, mais moi je le trouve adorable, je l'utilise tous les matins." },
        { n: 'Lucie A.', s: 5, t: "Le duo avec le mug Cannelle fait un très joli set assorti sur la table du petit-déjeuner." },
        { n: 'Marion L.', s: 5, t: "Achat coup de cœur en voyant Shelby dessus, elle est le personnage secondaire préféré de tout le quartier." }
      ]
    },
    {
      id: 'lipton-icetea', nom: 'Ice Tea Green édition Cannelle', marque: 'Lipton', cat: 'Alimentaire',
      prix: 1.90, img: 'lipton-icetea.webp', badge: null, tailles: null,
      note: 4.5, avis: 386,
      courte: "Le thé glacé vert officiel de la récupération post-zoomies.",
      longue: "Thé vert infusé à froid, touche de menthe. Testé par Cannelle après ses sprints du couloir : désaltère un athlète de 6 kg en moins de 8 secondes. Bouteille collector à son effigie.",
      avisPerso: [
        { n: 'Sofiane K.', s: 4, t: "Le goût est celui du Lipton classique qu'on connaît, seul le sticker collector change, mais il est très réussi." },
        { n: 'Hugo P.', s: 5, t: "Petit prix, petit plaisir, le sticker Cannelle sur la bouteille fait toujours sourire au moment de la boire." },
        { n: 'Nadia F.', s: 4, t: "Rafraîchissant comme d'habitude. J'ai gardé la bouteille vide pour le sticker, ce qui n'est pas très écolo mais bon." }
      ]
    },
    {
      id: 'lays-chips', nom: "Chips au sel Lay's × Cannelle", marque: "Lay's", cat: 'Alimentaire',
      prix: 2.20, img: 'lays-chips.webp', badge: null, tailles: null,
      note: 4.6, avis: 918,
      courte: "La collab croustillante la plus attendue de l'année.",
      longue: "Pommes de terre sélectionnées, salage précis au grain près. Cannelle a exigé une seule chose pendant les négociations : que le paquet s'ouvre assez discrètement pour ne pas réveiller Shelby pendant sa sieste.",
      avisPerso: [
        { n: 'Karim Z.', s: 5, t: "Croustillantes comme toujours chez Lay's, le packaging collector fait très propre en rayon." },
        { n: 'Julien M.', s: 4, t: "Bon goût classique, rien de nouveau côté recette, mais le visuel avec Cannelle vaut le détour pour les fans." },
        { n: 'Camille R.', s: 5, t: "Acheté en plusieurs exemplaires pour un apéro entre amis fans du site, gros succès autour de la table." }
      ]
    },
    {
      id: 'remili-montre', nom: 'Montre connectée Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 149.99, img: 'remili-montre.webp', badge: 'Nouveauté', tailles: null,
      note: 4.7, avis: 213,
      courte: "Compte les pas (beaucoup), les siestes (énormément) et les nuggets (record battu).",
      longue: "Cadran adapté à la patte, autonomie 7 jours. Modes exclusifs : Zoomies, Sieste sous la couette, et Chasse au nugget. Envoie une notification quand le frère de Cannelle sort dans le jardin du voisin.",
      avisPerso: [
        { n: 'Bastien G.', s: 5, t: "L'écran digital est très lisible même en plein soleil, et le bracelet ne glisse pas pendant les zoomies." },
        { n: 'Anissa T.', s: 4, t: "Fonctionne bien, autonomie tenue comme annoncée. Le mode Sieste sous la couette est franchement le plus utilisé chez nous." },
        { n: 'Éléonore D.', s: 5, t: "Cadeau original et très fonctionnel, le boîtier noir est élégant sans être trop imposant sur une petite patte." }
      ]
    },
    {
      id: 'remili-lunettes-soleil', nom: 'Lunettes de soleil Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 79.00, img: 'remili-lunettes-soleil.webp', badge: 'Collab exclusive', tailles: null,
      note: 4.8, avis: 469,
      courte: "Protection UV maximale contre le soleil et les paparazzis.",
      longue: "Verres fumés catégorie 3, monture profilée museau. L'accessoire indispensable d'une star de quartier : Cannelle ne sort plus sans elles depuis que sa cote de popularité a dépassé celle de Shelby.",
      avisPerso: [
        { n: 'Marion L.', s: 5, t: "La monture ronde est superbe, les charnières dorées apportent une vraie touche luxe. Photos garanties sur les réseaux." },
        { n: 'Théo B.', s: 5, t: "Verres bien teintés, protection efficace même en plein été. Tient bien sur le museau sans glisser." },
        { n: 'Lucie A.', s: 4, t: "Magnifiques, juste un peu fragiles à l'usage quotidien intensif, à manier avec précaution." }
      ]
    },
    {
      id: 'remili-collier', nom: 'Collier Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 44.90, img: 'remili-collier.webp', badge: null, tailles: null,
      note: 4.8, avis: 531,
      courte: "Le collier signature, médaille dorée gravée « C » comme légende.",
      longue: "Cuir souple, médaille gravée à la main. Le même modèle que celui aperçu dans le clip de la boulangerie. Existe en un seul coloris, parce que la perfection ne se décline pas.",
      avisPerso: [
        { n: 'Nadia F.', s: 5, t: "Le cuir est souple dès le premier port, pas besoin de l'assouplir. La quincaillerie dorée ne s'est pas ternie après plusieurs mois." },
        { n: 'Karim Z.', s: 5, t: "Assorti parfaitement avec la laisse Remili, le combo fait vraiment classe pour les balades du dimanche." },
        { n: 'Sofiane K.', s: 4, t: "Très beau collier, réglage un peu difficile à trouver au début mais parfait une fois ajusté." }
      ]
    },
    {
      id: 'remili-laisse', nom: 'Laisse Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 39.90, img: 'remili-laisse.webp', badge: null, tailles: null,
      note: 4.6, avis: 287,
      courte: "Cuir tressé main. Purement décorative : personne ne rattrape Cannelle.",
      longue: "Mousqueton doré, coutures sellier. Officiellement une laisse, officieusement un accessoire de mode, à 34 km/h, la question du contrôle ne se pose plus vraiment. Shelby en a commandé une par pure jalousie.",
      avisPerso: [
        { n: 'Julien M.', s: 4, t: "Le tressage est du beau travail, mousqueton solide. Un peu rigide au début, s'assouplit après quelques sorties." },
        { n: 'Claire V.', s: 5, t: "Très élégante, on me demande souvent où je l'ai trouvée en promenade. Belle qualité de cuir." },
        { n: 'Hugo P.', s: 5, t: "Parfaite pour les balades du dimanche, le mousqueton doré ne s'ouvre jamais accidentellement." }
      ]
    },
    {
      id: 'remili-echarpe', nom: 'Écharpe Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 27.90, img: 'remili-echarpe.webp', badge: null, tailles: null,
      note: 4.5, avis: 152,
      courte: "Maille torsadée, longueur étudiée pour ne pas traîner sous les pattes.",
      longue: "Tricotée en laine douce, motif jacquard patte dorée. Parfaite pour les balades d'hiver et les apparitions publiques. Shelby, la vieille du quartier, a demandé la même, la réponse de Cannelle est restée confidentielle.",
      avisPerso: [
        { n: 'Bastien G.', s: 4, t: "Jolie maille bien dense, garde bien chaud l'hiver. L'étiquette dorée cousue sur le pli est un détail très soigné." },
        { n: 'Anissa T.', s: 5, t: "Douce et ne gratte pas du tout, mon chien la garde volontiers toute la balade sans essayer de l'enlever." },
        { n: 'Marion L.', s: 4, t: "Très belle écharpe, longueur bien pensée, ne traîne effectivement jamais par terre." }
      ]
    },
    {
      id: 'remili-bonnet', nom: 'Bonnet Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 19.90, img: 'remili-bonnet.webp', badge: null, tailles: null,
      note: 4.6, avis: 505,
      courte: "Maille douce, découpes spéciales pour les oreilles de chihuahua.",
      longue: "Parce que les grandes oreilles méritent un grand bonnet. Tricot serré, ne gratte pas, ne tombe pas pendant les zoomies. L'accessoire préféré de Cannelle pour ses siestes sous la couette.",
      avisPerso: [
        { n: 'Camille R.', s: 5, t: "Les découpes pour les oreilles sont bien pensées, il ne l'enlève jamais en secouant la tête comme avec d'autres bonnets." },
        { n: 'Théo B.', s: 4, t: "Très doux, tient bien en place. Le lot permet d'en garder un de rechange, pratique." },
        { n: 'Lucie A.', s: 5, t: "Adorable et fonctionnel, parfait pour les balades d'hiver sans qu'il ait froid aux oreilles." }
      ]
    },
    {
      id: 'remili-cravate', nom: 'Cravate Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 29.90, img: 'remili-cravate.webp', badge: null, tailles: null,
      note: 4.4, avis: 178,
      courte: "L'élégance présidentielle, pour un chien qui a dirigé les États-Unis.",
      longue: "Soie satinée, nœud pré-fait (les pattes, c'est pas pratique). Cannelle la porte pour ses « réunions au sommet », comprendre : quand il attend des crêpes dans la cuisine. Un ancien président se doit d'être présentable.",
      avisPerso: [
        { n: 'Karim Z.', s: 4, t: "Le noeud pré-formé est une excellente idée, impossible de faire un vrai noeud sur un chien de toute façon." },
        { n: 'Nadia F.', s: 5, t: "Très classe pour les photos de famille, le tissu satiné donne un joli rendu sur les clichés." },
        { n: 'Julien M.', s: 4, t: "Simple et efficace, le système d'attache élastique est discret et ne se voit pas sur les photos." }
      ]
    },
    {
      id: 'remili-pantalon', nom: 'Pantalon Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 49.90, img: 'remili-pantalon.webp', badge: null, tailles: ['S', 'M', 'L', 'XL'],
      note: 4.5, avis: 341,
      courte: "Coupe cargo pensée pour les grandes foulées (et les petites pattes).",
      longue: "Poches latérales renforcées, parfaites pour stocker deux nuggets d'urgence. Testé et approuvé pendant les sprints du dimanche. Son frère, chez le voisin, a exigé le même.",
      avisPerso: [
        { n: 'Sofiane K.', s: 4, t: "Le tissu extensible suit bien les mouvements pendant la course, aucune gêne observée chez mon chien." },
        { n: 'Éléonore D.', s: 5, t: "Les poches sont vraiment fonctionnelles, j'y glisse des friandises en balade. Très bonne idée de conception." },
        { n: 'Hugo P.', s: 4, t: "Coupe confortable, taille bien comme indiqué sur le guide des tailles. Rien à redire." }
      ]
    },
    {
      id: 'remili-lunettes-vue', nom: 'Lunettes de vue Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 89.00, img: 'remili-lunettes-vue.webp', badge: null, tailles: null,
      note: 4.3, avis: 96,
      courte: "Monture fine, pour lire les cartes des crêperies sans plisser les yeux.",
      longue: "Verres anti-reflets, branches ajustées au museau. Cannelle les sort pour lire les menus, les étiquettes de nuggets et, dit-il, « d'anciens dossiers classés secret défense ».",
      avisPerso: [
        { n: 'Claire V.', s: 4, t: "Monture très fine et élégante, les détails dorés sur les branches sont discrets et bien finis." },
        { n: 'Bastien G.', s: 4, t: "Look très intello sur mon chien, beaucoup de compliments en promenade. Un peu chères pour de la déco cela dit." },
        { n: 'Marion L.', s: 5, t: "Adorable sur les photos, la monture ronde donne un côté sérieux très drôle sur un chihuahua." }
      ]
    },
    {
      id: 'remili-gants', nom: 'Gants Remili', marque: 'Remili', cat: 'Non alimentaire',
      prix: 24.90, img: 'remili-gants.webp', badge: 'Rupture de stock', tailles: null,
      note: 4.7, avis: 623,
      courte: "Quatre gants vendus ensemble, évidemment.",
      longue: "Doublure polaire, antidérapants sur parquet, indispensable pour négocier les virages du salon à pleine vitesse. Victimes de leur succès depuis le dernier passage de Cannelle à la télé du quartier.",
      avisPerso: [
        { n: 'Karim Z.', s: 5, t: "Les semelles antidérapantes fonctionnent vraiment bien sur notre parquet, plus aucun dérapage pendant les zoomies." },
        { n: 'Anissa T.', s: 4, t: "Un peu compliqués à enfiler la première fois, mais une fois qu'on a le coup de main c'est très rapide." },
        { n: 'Camille R.', s: 5, t: "Rupture de stock méritée, l'empreinte de patte imprimée dessus est un détail adorable et bien pensé." }
      ]
    },
    {
      id: 'inshape-shaker', nom: 'Shaker Cannelle', marque: "Cannelle in'shape", cat: 'Non alimentaire',
      prix: 12.90, img: 'inshape-shaker.webp', badge: null, tailles: null,
      note: 4.5, avis: 89,
      courte: "Le shaker anti-fuite officiel de Cannelle in'shape, 500 ml.",
      longue: "Bouchon vissé étanche, grille anti-grumeaux, mesures graduées. Décoré de la silhouette de Cannelle en plein sprint. Compatible avec la Whey Cannelle, les milkshakes et, en dépannage, la pâte à crêpes.",
      avisPerso: [
        { n: 'Julien M.', s: 4, t: "Bouchon vraiment étanche, aucune fuite dans le sac de sport même transporté à l'horizontale." },
        { n: 'Nadia F.', s: 5, t: "La grille anti-grumeaux fait vraiment la différence avec la Whey Cannelle, plus aucun grumeau au fond." },
        { n: 'Théo B.', s: 4, t: "Simple et efficace, le design assorti au pot de whey fait un joli combo sur l'étagère de la cuisine." }
      ]
    },
    {
      id: 'carrefour-chips', nom: 'Chips au sel Carrefour', marque: 'Carrefour', cat: 'Alimentaire',
      prix: 1.15, img: 'carrefour-chips.webp', badge: null, tailles: null,
      note: 4.2, avis: 267,
      courte: "La version du quotidien, approuvée par Cannelle pour les soirs de semaine.",
      longue: "Simple, salée, efficace. Cannelle est un chien de goût, mais aussi un chien du peuple : entre deux collabs prestigieuses, il croque local. Format familial à partager (en théorie).",
      avisPerso: [
        { n: 'Karim Z.', s: 4, t: "Chips classiques et efficaces, rien d'exceptionnel côté goût mais le prix reste imbattable." },
        { n: 'Sofiane K.', s: 4, t: "Le paquet bleu avec Cannelle dessus est sympa pour l'apéro entre amis, bon petit produit du quotidien." },
        { n: 'Hugo P.', s: 4, t: "Simple, bon, pas cher. Exactement ce qu'on attend d'un paquet de chips de tous les jours." }
      ]
    },
    {
      id: 'canco-chips-banane', nom: 'Chips de banane édition Cannelle', marque: 'Cannelle & Co', cat: 'Alimentaire',
      prix: 2.40, img: 'canco-chips-banane.webp', badge: 'Nouveau', tailles: null,
      note: 4.6, avis: 342,
      courte: "Les chips croustillantes que Cannelle réclame en faisant les gros yeux.",
      longue: "Rondelles de banane dorées et croquantes, légèrement sucrées. Cannelle a validé chaque fournée personnellement, en goûtant beaucoup trop. Sachet refermable, en théorie : il est rarement refermé.",
      avisPerso: [
        { n: 'Lucie A.', s: 5, t: "Croquantes et pas trop sucrées, parfaites pour le goûter. Le sachet avec Cannelle dessus est adorable." },
        { n: 'Karim Z.', s: 4, t: "Très bonnes, mais le sachet se vide beaucoup trop vite. Je soupçonne mes enfants, ou Cannelle." },
        { n: 'Nadia F.', s: 5, t: "Une vraie alternative aux chips classiques, j'en garde toujours un sachet dans mon sac." }
      ]
    },
    {
      id: 'kitkat-fraise', nom: 'KitKat fraise × Cannelle', marque: 'KitKat', cat: 'Alimentaire',
      prix: 3.20, img: 'kitkat-fraise.webp', badge: 'Nouveau', tailles: null,
      note: 4.8, avis: 1083,
      courte: "Le KitKat à la fraise, version rose et croquante, approuvé par le plus gourmand des chiens.",
      longue: "Gaufrettes croustillantes enrobées d'un chocolat rose à la fraise, en petites barres emballées une par une. Édition Cannelle : il pose sur le sachet avec une fraise, l'air innocent de celui qui n'a jamais volé un goûter.",
      avisPerso: [
        { n: 'Marion L.', s: 5, t: "Le goût fraise est vraiment réussi, doux et pas chimique. Mon nouveau goûter préféré." },
        { n: 'Hugo P.', s: 5, t: "Introuvable près de chez moi, alors le voir ici en édition Cannelle, c'est le combo parfait." },
        { n: 'Sofiane K.', s: 4, t: "Délicieux, juste dommage que les barres soient si petites. J'en ai mangé trois d'un coup." }
      ]
    },
    {
      id: 'mikado-cannelle', nom: 'Mikado × Cannelle', marque: 'Mikado', cat: 'Alimentaire',
      prix: 2.10, img: 'mikado.webp', badge: 'Nouveau', tailles: ['Chocolat au lait', 'Chocolat noir'], choix: 'Saveur',
      imgVariantes: { 'Chocolat au lait': 'mikado.webp', 'Chocolat noir': 'mikado-noir.webp' },
      note: 4.7, avis: 756,
      courte: "Les fameux bâtonnets, au lait ou au chocolat noir, choisis par Cannelle.",
      longue: "Biscuits croquants nappés de chocolat, avec un bout sans chocolat pour les tenir proprement. Deux saveurs : chocolat au lait pour les douceurs, chocolat noir pour les grandes occasions. Cannelle les préfère comme un bâton à rapporter.",
      avisPerso: [
        { n: 'Éléonore D.', s: 5, t: "J'ai pris le chocolat noir, il est intense sans être amer. La boîte avec Cannelle fait sourire tout le bureau." },
        { n: 'Bastien G.', s: 4, t: "Classique et toujours aussi bon. La version au lait part toujours en premier à la maison." },
        { n: 'Julien M.', s: 5, t: "Parfait pour l'apéro ou devant un film. Je recommande de prendre les deux saveurs." }
      ]
    },
    {
      id: 'carrefour-beurre', nom: 'Beurre doux édition Cannelle', marque: 'Carrefour', cat: 'Alimentaire',
      prix: 2.60, img: 'carrefour-beurre.webp', badge: null, tailles: null,
      note: 4.6, avis: 198,
      courte: "Le beurre officiel des crêpes de Cannelle, baratté avec amour.",
      longue: "Beurre doux de baratte, sélectionné personnellement par Cannelle, expert crêpes depuis toujours. La plaquette collector précise la juste dose par crêpe, validée après des années de recherches intensives.",
      avisPerso: [
        { n: 'Éléonore D.', s: 5, t: "Beurre doux vraiment savoureux, parfait pour les crêpes du dimanche. L'emballage avec Cannelle fait sourire toute la famille." },
        { n: 'Marion L.', s: 4, t: "Bon produit classique, la mention de la dose par crêpe est un clin d'oeil amusant sur la plaquette." },
        { n: 'Bastien G.', s: 5, t: "Texture bien crémeuse, se tartine facilement. Devenu notre beurre habituel à la maison depuis." }
      ]
    }
  ];

  /* Produits officiels encore en stock (ceux que Louis livre pour de vrai) : tout le reste est en rupture. */
  const BQ_EN_STOCK = ['carrefour-chips', 'lipton-icetea', 'canco-mug-cannelle', 'canco-mug-shelby', 'redbull-canette', 'canco-pet', 'canco-chips-banane', 'kitkat-fraise', 'mikado-cannelle'];
  for (const p of BQ_PRODUCTS) if (!BQ_EN_STOCK.includes(p.id)) { p.badge = 'Rupture de stock'; delete p.stockRestant; }

  /* Avis clients (pool partagé, attribués de façon déterministe par produit) */
  const BQ_REVIEWS = [
    { n: 'Marion L.', s: 5, t: "Commandé un lundi, reçu le mercredi. La qualité est vraiment au rendez-vous, on sent la patte de Cannelle dans les finitions." },
    { n: 'Théo B.', s: 5, t: "Deuxième commande sur la boutique, jamais déçu. L'emballage à lui seul vaut le détour." },
    { n: 'Le voisin (frère de Cannelle)', s: 4, t: "Très bon produit. Mon chien l'a immédiatement adopté, il paraît que c'est de famille." },
    { n: 'Camille R.', s: 5, t: "Offert en cadeau, énorme succès. On m'a demandé trois fois où je l'avais trouvé." },
    { n: 'Sofiane K.', s: 4, t: "Conforme à la description, livraison Cannelle Express impeccable. J'enlève une étoile parce que j'aurais aimé une version XXL." },
    { n: 'Éléonore D.', s: 5, t: "La collab de l'année, tout simplement. On sent que rien n'a été laissé au hasard." },
    { n: 'Julien M.', s: 5, t: "Acheté après avoir vu Cannelle avec sur les réseaux. Aucun regret, c'est encore mieux en vrai." },
    { n: 'Anissa T.', s: 4, t: "Très satisfaite. Le service client m'a répondu en moins d'une heure pour une question de taille." },
    { n: 'Propriétaire de Shelby', s: 3, t: "C'est bien. Shelby dit qu'elle aurait fait mieux, mais elle dit ça de tout." },
    { n: 'Hugo P.', s: 5, t: "Rapport qualité-prix excellent pour un produit de collab officielle. Je recommande les yeux fermés." },
    { n: 'Claire V.', s: 5, t: "Reçu dans un emballage soigné avec un petit mot signé d'une empreinte de patte. Adorable et très pro." },
    { n: 'Nadia F.', s: 4, t: "Fidèle à la photo. On voit que la marque a pris la collaboration au sérieux." },
    { n: 'Bastien G.', s: 5, t: "Troisième article de la collection que j'achète. À ce rythme, il me faudra une étagère dédiée." },
    { n: 'Lucie A.', s: 5, t: "Parfait de A à Z. Même le suivi de livraison était drôle à lire, on voit la marque de fabrique Cannelle Express." },
    { n: 'Karim Z.', s: 4, t: "Solide, bien fini, arrivé en avance. Rien à redire, j'y retournerai." }
  ];

  const BQ_BADGE_CLASS = {
    'Best-seller': 'bq-badge-best',
    'Nouveauté': 'bq-badge-new',
    'Édition limitée': 'bq-badge-limited',
    'Rupture de stock': 'bq-badge-out',
    'Collab exclusive': 'bq-badge-collab',
    'Pack découverte': 'bq-badge-pack'
  };

  const BQ_FREE_SHIPPING = 30;   // livraison offerte à partir de (€)
  const BQ_SHIPPING = 4.90;      // sinon, frais Cannelle Express (€)
  const BQ_PROMOS = { 'CANNELLE': 0.10 }; // codes promo valides -> remise

  /* ============================================================
     2. CSS INJECTÉ (préfixe shp- : aucun risque de conflit)
     Inspiration : thèmes Shopify récents (Dawn / Refresh) —
     grandes images, lignes nettes, typographie sobre, en-tête
     collant, panier en tiroir, checkout sur une seule page.
     ============================================================ */

  const shpStyle = document.createElement('style');
  shpStyle.textContent = `
@import url('polices/polices.css');

body:has(#boutique.active) { overflow-x: hidden; }
body:has(#boutique.active) footer.ft-footer { margin-top: 0; }
.shp-store, .shp-ov, .shp-drawer, .shp-toasts {
  --ink: #121212; --ink2: #3d3d3d; --mute: #6f6f6f; --line: #e6e3de; --soft: #f5f2ed; --soft2: #faf8f5;
  --brand: #8B5A2B; --brand2: #C9A15B; --ok: #2e7d4f; --bad: #c0392b; --shop: #5a31f4;
  font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: var(--ink);
  -webkit-font-smoothing: antialiased;
}
.shp-store *, .shp-ov *, .shp-drawer * { box-sizing: border-box; }
.shp-store button, .shp-ov button, .shp-drawer button, .shp-store input, .shp-ov input, .shp-ov select, .shp-store select, .shp-ov textarea, .shp-drawer textarea { font-family: inherit; }
.shp-store h1, .shp-store h2, .shp-store h3, .shp-ov h1, .shp-ov h2, .shp-ov h3, .shp-drawer h2 { font-family: inherit; color: var(--ink); letter-spacing: -0.02em; }

/* ---------- Conteneur pleine largeur ---------- */
.shp-store {
  position: relative; width: 100vw; left: 50%; margin-left: -50vw; margin-top: -40px; margin-bottom: -80px;
  background: #fff;
}
.shp-wrap { max-width: 1240px; margin: 0 auto; padding: 0 32px; }

/* ---------- Bandeau d'annonce ---------- */
.shp-announce { background: var(--ink); color: #fff; font-size: .78rem; font-weight: 500; letter-spacing: .02em; }
.shp-announce .shp-wrap { display: flex; align-items: center; justify-content: center; gap: 14px; height: 38px; }
.shp-announce button { background: none; border: none; color: #bdbdbd; cursor: pointer; padding: 4px 6px; display: flex; }
.shp-announce button:hover { color: #fff; }
.shp-announce svg { width: 14px; height: 14px; }
.shp-announce-text { min-width: 0; text-align: center; transition: opacity .25s; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.shp-announce-text b { font-weight: 700; }

/* ---------- En-tête ---------- */
.shp-header { position: sticky; top: 0; z-index: 60; background: rgba(255,255,255,.96); backdrop-filter: saturate(1.4) blur(8px); border-bottom: 1px solid var(--line); }
.shp-header-row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; height: 72px; gap: 16px; }
.shp-nav { display: flex; gap: 22px; font-size: .9rem; }
.shp-nav a { color: var(--ink2); text-decoration: none; cursor: pointer; padding: 6px 0; border-bottom: 1.5px solid transparent; white-space: nowrap; }
.shp-nav a:hover, .shp-nav a.on { color: var(--ink); border-bottom-color: var(--ink); }
.shp-logo { display: flex; align-items: center; gap: 9px; cursor: pointer; text-decoration: none; color: var(--ink); }
.shp-logo svg { width: 26px; height: 26px; color: var(--brand); }
.shp-logo-name { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.45rem; letter-spacing: -.01em; line-height: 1; white-space: nowrap; }
.shp-logo-name i { font-style: normal; color: var(--brand2); }
.shp-icons { display: flex; justify-content: flex-end; gap: 4px; margin-right: max(0px, calc(88px - max(0px, (100vw - 1240px) / 2))); }
.shp-icon-btn { position: relative; width: 42px; height: 42px; border: none; background: none; border-radius: 50%; cursor: pointer; color: var(--ink); display: flex; align-items: center; justify-content: center; transition: background .15s, transform .15s; }
.shp-icon-btn:hover { background: var(--soft); }
.shp-icon-btn svg { width: 22px; height: 22px; }
.shp-icon-btn .shp-count { position: absolute; top: 3px; right: 1px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: var(--ink); color: #fff; font-size: .66rem; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.shp-icon-btn .shp-dot { position: absolute; top: 7px; right: 7px; width: 9px; height: 9px; border-radius: 50%; background: var(--bad); box-shadow: 0 0 0 2px #fff; }
.shp-icon-btn.bump { animation: shpBump .45s ease; }
@keyframes shpBump { 40% { transform: scale(1.18); } }
.shp-search-bar { border-top: 1px solid var(--line); padding: 14px 0; display: none; }
.shp-search-bar.on { display: block; animation: shpDown .2s ease; }
@keyframes shpDown { from { opacity: 0; transform: translateY(-6px); } }
.shp-search-field { display: flex; align-items: center; gap: 10px; border: 1px solid var(--ink); border-radius: 8px; padding: 0 14px; height: 48px; max-width: 720px; margin: 0 auto; }
.shp-search-field svg { width: 18px; height: 18px; color: var(--mute); flex-shrink: 0; }
.shp-search-field input { flex: 1; border: none; outline: none; font-size: 1rem; background: none; min-width: 0; }
.shp-search-field button { border: none; background: none; cursor: pointer; color: var(--mute); font-size: .85rem; }
.shp-mnav { display: none; }

/* ---------- Boutons ---------- */
.shp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 48px; padding: 0 26px;
  border-radius: 8px; border: 1px solid var(--ink); background: var(--ink); color: #fff; font-weight: 600; font-size: .95rem;
  cursor: pointer; transition: transform .12s ease, box-shadow .2s ease, background .2s; text-decoration: none; white-space: nowrap;
}
.shp-btn:hover { box-shadow: 0 0 0 1.5px var(--ink); }
.shp-btn:active { transform: scale(.985); }
.shp-btn.ghost { background: #fff; color: var(--ink); }
.shp-btn.light { background: #fff; color: var(--ink); border-color: #fff; }
.shp-btn.block { width: 100%; }
.shp-btn:disabled { opacity: .45; cursor: not-allowed; box-shadow: none; }
.shp-btn svg { width: 18px; height: 18px; }
.shp-link { background: none; border: none; padding: 0; color: var(--ink); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; font-size: .9rem; }
.shp-spin { width: 16px; height: 16px; border-radius: 50%; border: 2px solid rgba(255,255,255,.35); border-top-color: #fff; animation: shpSpin .7s linear infinite; display: inline-block; }
@keyframes shpSpin { to { transform: rotate(360deg); } }

/* ---------- Héros ---------- */
.shp-hero { background: linear-gradient(120deg, #efe6d8 0%, #f6efe4 55%, #ead9c0 100%); overflow: hidden; }
.shp-hero .shp-wrap { display: grid; grid-template-columns: 1.05fr 1fr; align-items: center; gap: 40px; min-height: 480px; padding-top: 40px; padding-bottom: 40px; }
.shp-hero-kicker { font-size: .78rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: var(--brand); margin-bottom: 16px; }
.shp-hero h1 { font-family: 'Playfair Display', serif !important; font-weight: 700; font-size: clamp(2.2rem, 4.6vw, 3.8rem); line-height: 1.04; margin-bottom: 18px; letter-spacing: -.02em; }
.shp-hero p { font-size: 1.05rem; color: var(--ink2); line-height: 1.6; max-width: 460px; margin-bottom: 28px; }
.shp-hero-ctas { display: flex; gap: 12px; flex-wrap: wrap; }
.shp-hero-art { position: relative; height: 400px; }
.shp-hero-card { position: absolute; background: #fff; border-radius: 18px; box-shadow: 0 24px 50px rgba(80,50,20,.18); overflow: hidden; cursor: pointer; transition: transform .35s ease; }
.shp-hero-card:hover { transform: translateY(-6px) rotate(0deg) !important; }
.shp-hero-card .shp-media { border-radius: 0; }
.shp-hero-card-cap { padding: 10px 14px 12px; font-size: .8rem; font-weight: 600; display: flex; justify-content: space-between; gap: 8px; }
.shp-hero-card-cap span:last-child { color: var(--mute); font-weight: 500; }
.shp-hero-card-cap span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.shp-hero-card-cap span:last-child { white-space: nowrap; }
.shp-hero-card.c1 { width: 44%; left: 4%; top: 8%; transform: rotate(-5deg); z-index: 2; }
.shp-hero-card.c2 { width: 46%; left: 32%; top: 0; transform: rotate(3deg); z-index: 3; }
.shp-hero-card.c3 { width: 40%; right: 0; top: 30%; transform: rotate(7deg); z-index: 1; }
.shp-hero-stamp { position: absolute; left: 0; bottom: 6%; z-index: 4; background: var(--ink); color: #fff; border-radius: 999px; padding: 10px 18px; font-size: .8rem; font-weight: 600; display: flex; align-items: center; gap: 8px; box-shadow: 0 12px 24px rgba(0,0,0,.25); }
.shp-hero-stamp svg { width: 16px; height: 16px; color: var(--brand2); }

/* ---------- Réassurance ---------- */
.shp-trust { border-bottom: 1px solid var(--line); }
.shp-trust .shp-wrap { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; padding-top: 26px; padding-bottom: 26px; }
.shp-trust-item { display: flex; gap: 12px; align-items: center; }
.shp-trust-item svg { width: 26px; height: 26px; flex-shrink: 0; color: var(--brand); }
.shp-trust-item b { display: block; font-size: .88rem; font-weight: 600; }
.shp-trust-item span { font-size: .8rem; color: var(--mute); }

/* ---------- Sections ---------- */
.shp-section { padding: 64px 0; }
.shp-section.tight { padding: 40px 0; }
.shp-section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 26px; }
.shp-section-head h2 { font-size: clamp(1.45rem, 2.4vw, 2rem); font-weight: 700; }
.shp-section-head p { color: var(--mute); font-size: .92rem; margin-top: 6px; }
.shp-collections { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.shp-coll { position: relative; border-radius: 14px; overflow: hidden; cursor: pointer; aspect-ratio: 4 / 5; background: var(--soft); border: none; text-align: left; padding: 0; }
.shp-coll .shp-media { position: absolute; inset: 0; aspect-ratio: auto; height: 100%; border-radius: 0; transition: transform .5s ease; }
.shp-coll:hover .shp-media { transform: scale(1.05); }
.shp-coll::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,.55)); }
.shp-coll-cap { position: absolute; left: 18px; right: 18px; bottom: 16px; z-index: 2; color: #fff; }
.shp-coll-cap b { display: block; font-size: 1.1rem; font-weight: 700; letter-spacing: -.01em; }
.shp-coll-cap span { font-size: .82rem; opacity: .9; display: inline-flex; align-items: center; gap: 5px; }
.shp-coll-cap svg { width: 14px; height: 14px; }

/* ---------- Médias produit ---------- */
.shp-media { position: relative; aspect-ratio: 1 / 1; background: var(--soft); border-radius: 12px; overflow: hidden; display: flex; align-items: center; justify-content: center; }
.shp-media img { width: 100%; height: 100%; object-fit: contain; padding: 8%; transition: transform .45s ease; }
.shp-media .shp-fallback { width: 38%; height: 38%; opacity: .35; }
.shp-media .shp-fallback svg { width: 100%; height: 100%; }

/* ---------- Barre de filtres ---------- */
.shp-toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 14px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); margin-bottom: 26px; }
.shp-toolbar-label { font-size: .85rem; color: var(--mute); margin-right: 2px; }
.shp-pill { height: 38px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--line); background: #fff; font-size: .85rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; color: var(--ink2); transition: border-color .15s, background .15s; }
.shp-pill:hover { border-color: var(--ink); }
.shp-pill.on { background: var(--ink); border-color: var(--ink); color: #fff; }
.shp-pill svg { width: 15px; height: 15px; }
.shp-select { height: 38px; padding: 0 34px 0 14px; border-radius: 999px; border: 1px solid var(--line); background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23121212' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 12px center / 14px; font-size: .85rem; cursor: pointer; appearance: none; -webkit-appearance: none; color: var(--ink2); }
.shp-select:hover { border-color: var(--ink); }
.shp-toolbar-spacer { flex: 1; }
.shp-count-line { font-size: .85rem; color: var(--mute); }
.shp-active-filters { display: flex; gap: 8px; flex-wrap: wrap; margin: -12px 0 22px; }
.shp-active-filters button { border: none; background: var(--soft); border-radius: 999px; padding: 6px 12px; font-size: .8rem; cursor: pointer; display: inline-flex; gap: 6px; align-items: center; }
.shp-active-filters svg { width: 12px; height: 12px; }

/* ---------- Grille / cartes produit ---------- */
.shp-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 34px 20px; }
.shp-card { position: relative; cursor: pointer; }
.shp-card:hover .shp-media img { transform: scale(1.06); }
.shp-card-badge { position: absolute; top: 12px; left: 12px; z-index: 2; }
.shp-badge { display: inline-flex; align-items: center; height: 24px; padding: 0 10px; border-radius: 999px; font-size: .7rem; font-weight: 700; letter-spacing: .02em; background: var(--ink); color: #fff; }
.shp-badge.new { background: #1f5f8b; }
.shp-badge.limited { background: var(--bad); }
.shp-badge.collab { background: var(--brand2); color: #2b1d08; }
.shp-badge.pack { background: var(--ok); }
.shp-badge.out { background: #9e9e9e; }
.shp-fav { position: absolute; top: 10px; right: 10px; z-index: 2; width: 36px; height: 36px; border-radius: 50%; border: none; background: rgba(255,255,255,.92); display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--ink); box-shadow: 0 2px 8px rgba(0,0,0,.08); transition: transform .15s; }
.shp-fav:hover { transform: scale(1.1); }
.shp-fav svg { width: 17px; height: 17px; }
.shp-fav.on { color: #d6336c; }
.shp-fav.on svg path { fill: currentColor; }
.shp-quick { position: absolute; left: 12px; right: 12px; bottom: 12px; z-index: 2; height: 40px; border-radius: 8px; border: none; background: #fff; color: var(--ink); font-weight: 600; font-size: .85rem; cursor: pointer; box-shadow: 0 6px 16px rgba(0,0,0,.12); opacity: 0; transform: translateY(8px); transition: opacity .2s, transform .2s, background .15s; display: flex; align-items: center; justify-content: center; gap: 6px; }
.shp-quick svg { width: 15px; height: 15px; }
.shp-card:hover .shp-quick { opacity: 1; transform: none; }
.shp-quick:hover { background: var(--ink); color: #fff; }
.shp-card-body { padding-top: 12px; }
.shp-card-vendor { font-size: .72rem; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--mute); margin-bottom: 4px; }
.shp-card-title { font-size: .95rem; font-weight: 500; line-height: 1.35; margin-bottom: 6px; }
.shp-card:hover .shp-card-title { text-decoration: underline; text-underline-offset: 3px; }
.shp-stars { display: inline-flex; align-items: center; gap: 1px; color: #1a1a1a; }
.shp-stars svg { width: 13px; height: 13px; }
.shp-rating { display: flex; align-items: center; gap: 6px; font-size: .78rem; color: var(--mute); margin-bottom: 6px; }
.shp-price { font-size: 1rem; font-weight: 600; }
.shp-low { font-size: .76rem; color: var(--bad); font-weight: 600; margin-top: 4px; display: flex; align-items: center; gap: 5px; }
.shp-low::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.shp-empty { text-align: center; padding: 60px 20px; color: var(--mute); }
.shp-empty svg { width: 42px; height: 42px; margin-bottom: 10px; opacity: .6; }
.shp-empty b { display: block; color: var(--ink); font-size: 1.05rem; margin-bottom: 6px; }

/* ---------- Bandeau suivi ---------- */
.shp-band { background: var(--ink); color: #fff; border-radius: 18px; padding: 38px 40px; display: grid; grid-template-columns: 1fr auto; gap: 24px; align-items: center; overflow: hidden; position: relative; }
.shp-band h3 { color: #fff !important; font-size: 1.5rem; font-weight: 700; margin-bottom: 8px; }
.shp-band p { color: #c9c9c9; font-size: .95rem; line-height: 1.55; max-width: 560px; }
.shp-band-road { position: absolute; right: -40px; top: -40px; width: 260px; height: 260px; border-radius: 50%; border: 2px dashed rgba(201,161,91,.35); }

/* ---------- Avis carrousel ---------- */
.shp-reviews-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
.shp-review-card { border: 1px solid var(--line); border-radius: 14px; padding: 22px; background: #fff; }
.shp-review-card p { font-size: .92rem; line-height: 1.6; color: var(--ink2); margin: 10px 0 14px; }
.shp-review-card b { font-size: .85rem; }
.shp-verified { display: inline-flex; align-items: center; gap: 4px; font-size: .74rem; color: var(--ok); font-weight: 600; margin-left: 6px; }
.shp-verified svg { width: 13px; height: 13px; }

/* ---------- Pied de boutique ---------- */
.shp-news { background: var(--soft2); border-top: 1px solid var(--line); }
.shp-news .shp-wrap { padding-top: 54px; padding-bottom: 54px; text-align: center; }
.shp-news h3 { font-size: 1.6rem; font-weight: 700; margin-bottom: 8px; }
.shp-news p { color: var(--mute); margin-bottom: 20px; }
.shp-news-form { display: flex; max-width: 460px; margin: 0 auto; border: 1px solid var(--ink); border-radius: 8px; overflow: hidden; background: #fff; }
.shp-news-form input { flex: 1; border: none; outline: none; padding: 0 16px; height: 50px; font-size: .95rem; min-width: 0; }
.shp-news-form button { border: none; background: var(--ink); color: #fff; padding: 0 20px; cursor: pointer; font-weight: 600; }
.shp-news-msg { margin-top: 12px; font-size: .88rem; min-height: 1.3em; }
.shp-news-msg.ok { color: var(--ok); font-weight: 600; }
.shp-news-msg.ko { color: var(--bad); }
.shp-foot { background: #fff; border-top: 1px solid var(--line); }
.shp-foot .shp-wrap { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1fr; gap: 28px; padding-top: 44px; padding-bottom: 30px; }
.shp-foot h4 { font-size: .85rem; font-weight: 700; margin-bottom: 12px; }
.shp-foot p, .shp-foot a { font-size: .85rem; color: var(--mute); line-height: 1.9; display: block; text-decoration: none; cursor: pointer; }
.shp-foot a:hover { color: var(--ink); text-decoration: underline; }
.shp-foot-bottom { border-top: 1px solid var(--line); }
.shp-foot-bottom .shp-wrap { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding-top: 18px; padding-bottom: 60px; flex-wrap: wrap; font-size: .78rem; color: var(--mute); }
.shp-pay-icons { display: flex; gap: 6px; flex-wrap: wrap; }
.shp-pay-icons span { height: 24px; padding: 0 8px; border: 1px solid var(--line); border-radius: 4px; font-size: .62rem; font-weight: 800; letter-spacing: .04em; display: inline-flex; align-items: center; color: var(--ink2); background: #fff; }

/* ---------- Page produit ---------- */
.shp-crumbs { font-size: .82rem; color: var(--mute); padding: 22px 0 10px; display: flex; gap: 8px; flex-wrap: wrap; }
.shp-crumbs a { color: var(--mute); cursor: pointer; text-decoration: none; }
.shp-crumbs a:hover { color: var(--ink); text-decoration: underline; }
.shp-pdp { display: grid; grid-template-columns: 1.15fr 1fr; gap: 56px; padding-bottom: 40px; align-items: start; }
.shp-gallery { position: sticky; top: 90px; display: grid; grid-template-columns: 76px 1fr; gap: 14px; }
.shp-thumbs { display: flex; flex-direction: column; gap: 10px; }
.shp-thumb { border: 1.5px solid transparent; border-radius: 10px; padding: 0; background: none; cursor: pointer; overflow: hidden; }
.shp-thumb.on { border-color: var(--ink); }
.shp-thumb .shp-media { border-radius: 8px; }
.shp-main-media { cursor: zoom-in; }
.shp-main-media .shp-media { border-radius: 16px; }
.shp-main-media .shp-media img { transition: transform .35s ease, transform-origin .1s; }
.shp-zoom-hint { position: absolute; bottom: 14px; right: 14px; background: #fff; border-radius: 999px; height: 34px; padding: 0 12px; display: flex; align-items: center; gap: 6px; font-size: .78rem; font-weight: 600; box-shadow: 0 4px 12px rgba(0,0,0,.1); }
.shp-zoom-hint svg { width: 14px; height: 14px; }
.shp-info-vendor { font-size: .78rem; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--mute); margin-bottom: 10px; }
.shp-info h1 { font-size: clamp(1.7rem, 3vw, 2.35rem); font-weight: 700; line-height: 1.12; margin-bottom: 14px; }
.shp-info .shp-rating { font-size: .85rem; margin-bottom: 18px; cursor: pointer; }
.shp-info .shp-stars svg { width: 16px; height: 16px; }
.shp-info-price { font-size: 1.55rem; font-weight: 600; margin-bottom: 4px; }
.shp-info-tax { font-size: .8rem; color: var(--mute); margin-bottom: 6px; }
.shp-info-tax a { color: var(--mute); text-decoration: underline; }
.shp-split { font-size: .82rem; color: var(--ink2); margin-bottom: 22px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.shp-split b { color: var(--shop); }
.shp-opt-label { font-size: .85rem; margin-bottom: 10px; color: var(--ink2); }
.shp-opt-label b { color: var(--ink); }
.shp-sizes { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 22px; }
.shp-size { min-width: 52px; height: 44px; padding: 0 16px; border-radius: 999px; border: 1px solid var(--line); background: #fff; cursor: pointer; font-size: .9rem; font-weight: 500; transition: border-color .15s; }
.shp-size:hover { border-color: var(--ink); }
.shp-size.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.shp-size-err { color: var(--bad); font-size: .8rem; margin: -12px 0 16px; min-height: 0; }
.shp-qty { display: inline-flex; align-items: center; border: 1px solid var(--line); border-radius: 8px; height: 48px; }
.shp-qty button { width: 44px; height: 100%; border: none; background: none; cursor: pointer; font-size: 1.1rem; color: var(--ink2); }
.shp-qty button:hover { color: var(--ink); }
.shp-qty span { min-width: 30px; text-align: center; font-weight: 600; }
.shp-qty.sm { height: 34px; }
.shp-qty.sm button { width: 32px; font-size: .95rem; }
.shp-buy { display: grid; grid-template-columns: auto 1fr; gap: 10px; margin: 8px 0 10px; }
.shp-buy-now { margin-bottom: 18px; }
.shp-stock { font-size: .85rem; display: flex; align-items: center; gap: 8px; margin-bottom: 8px; color: var(--ink2); }
.shp-stock i { width: 9px; height: 9px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 0 4px rgba(46,125,79,.15); }
.shp-stock.low i { background: #e67e22; box-shadow: 0 0 0 4px rgba(230,126,34,.18); }
.shp-eta { font-size: .85rem; color: var(--ink2); display: flex; align-items: center; gap: 8px; margin-bottom: 20px; }
.shp-eta svg { width: 17px; height: 17px; color: var(--brand); flex-shrink: 0; }
.shp-owned { display: flex; gap: 10px; align-items: center; background: #eef7f1; color: #1f5c3a; border-radius: 10px; padding: 10px 14px; font-size: .85rem; margin-bottom: 18px; }
.shp-owned svg { width: 18px; height: 18px; flex-shrink: 0; }
.shp-owned.pending { background: #fff6e6; color: #7a4f10; }
.shp-acc { border-top: 1px solid var(--line); }
.shp-acc:last-of-type { border-bottom: 1px solid var(--line); }
.shp-acc summary { list-style: none; cursor: pointer; display: flex; align-items: center; justify-content: space-between; padding: 18px 0; font-weight: 600; font-size: .95rem; }
.shp-acc summary::-webkit-details-marker { display: none; }
.shp-acc summary span { display: flex; align-items: center; gap: 10px; }
.shp-acc summary svg { width: 18px; height: 18px; }
.shp-acc summary .chev { transition: transform .2s; }
.shp-acc[open] summary .chev { transform: rotate(180deg); }
.shp-acc-body { padding: 0 0 18px; font-size: .92rem; line-height: 1.7; color: var(--ink2); }
.shp-share { display: flex; gap: 16px; margin-top: 18px; font-size: .85rem; }
.shp-share button { background: none; border: none; cursor: pointer; display: flex; align-items: center; gap: 6px; color: var(--ink2); padding: 0; font-size: .85rem; }
.shp-share svg { width: 16px; height: 16px; }
.shp-share button.on { color: #d6336c; }
.shp-share button.on svg path { fill: currentColor; }

/* Avis détaillés */
.shp-rv { display: grid; grid-template-columns: 300px 1fr; gap: 50px; border-top: 1px solid var(--line); padding-top: 50px; }
.shp-rv-score { font-size: 3rem; font-weight: 700; line-height: 1; letter-spacing: -.03em; }
.shp-rv-score + .shp-stars svg { width: 18px; height: 18px; }
.shp-rv-total { color: var(--mute); font-size: .85rem; margin: 8px 0 18px; }
.shp-rv-bar { display: grid; grid-template-columns: 34px 1fr 42px; gap: 10px; align-items: center; font-size: .8rem; color: var(--mute); margin-bottom: 7px; }
.shp-rv-bar div { height: 7px; border-radius: 99px; background: var(--soft); overflow: hidden; }
.shp-rv-bar div i { display: block; height: 100%; background: var(--ink); border-radius: 99px; }
.shp-rv-list { display: flex; flex-direction: column; }
.shp-rv-item { padding: 20px 0; border-bottom: 1px solid var(--line); }
.shp-rv-item:first-child { padding-top: 0; }
.shp-rv-item-head { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
.shp-rv-avatar { width: 34px; height: 34px; border-radius: 50%; background: var(--soft); display: flex; align-items: center; justify-content: center; font-size: .8rem; font-weight: 700; color: var(--brand); }
.shp-rv-item.mine .shp-rv-avatar { background: var(--ink); color: #fff; }
.shp-rv-item p { font-size: .92rem; line-height: 1.65; color: var(--ink2); }
.shp-rv-date { font-size: .78rem; color: var(--mute); margin-left: auto; }
.shp-rv-note { font-size: .82rem; color: var(--mute); margin-top: 14px; line-height: 1.5; }

/* ---------- Tiroir panier ---------- */
.shp-shade { position: fixed; inset: 0; background: rgba(18,18,18,.4); z-index: 1200; opacity: 0; pointer-events: none; transition: opacity .25s; }
.shp-shade.on { opacity: 1; pointer-events: auto; }
.shp-drawer { position: fixed; top: 0; right: 0; bottom: 0; width: min(440px, 100vw); background: #fff; z-index: 1201; transform: translateX(100%); transition: transform .32s cubic-bezier(.2,.8,.2,1); display: flex; flex-direction: column; box-shadow: -20px 0 40px rgba(0,0,0,.12); }
.shp-drawer.on { transform: none; }
.shp-drawer-head { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; border-bottom: 1px solid var(--line); }
.shp-drawer-head h2 { font-size: 1.15rem; font-weight: 700; }
.shp-x { width: 36px; height: 36px; border: none; background: none; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; color: var(--ink); }
.shp-x:hover { background: var(--soft); }
.shp-x svg { width: 20px; height: 20px; }
.shp-ship-meter { padding: 16px 24px; border-bottom: 1px solid var(--line); font-size: .85rem; }
.shp-ship-meter b { font-weight: 700; }
.shp-meter { height: 6px; background: var(--soft); border-radius: 99px; overflow: hidden; margin-top: 10px; }
.shp-meter i { display: block; height: 100%; background: linear-gradient(90deg, var(--brand), var(--brand2)); border-radius: 99px; transition: width .4s ease; }
.shp-drawer-items { flex: 1; overflow-y: auto; padding: 8px 24px; }
.shp-line { display: grid; grid-template-columns: 84px 1fr auto; gap: 14px; padding: 16px 0; border-bottom: 1px solid var(--line); align-items: start; }
.shp-line .shp-media { border-radius: 10px; }
.shp-line-title { font-size: .9rem; font-weight: 500; line-height: 1.35; cursor: pointer; }
.shp-line-title:hover { text-decoration: underline; }
.shp-line-meta { font-size: .78rem; color: var(--mute); margin: 3px 0 10px; }
.shp-line-price { font-size: .9rem; font-weight: 600; text-align: right; }
.shp-line-rm { display: block; margin-top: 8px; margin-left: auto; background: none; border: none; color: var(--mute); cursor: pointer; padding: 4px; }
.shp-line-rm:hover { color: var(--ink); }
.shp-line-rm svg { width: 16px; height: 16px; }
.shp-upsell { padding: 18px 0 8px; }
.shp-upsell-title { font-size: .8rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; margin-bottom: 12px; color: var(--mute); }
.shp-upsell-item { display: grid; grid-template-columns: 56px 1fr auto; gap: 12px; align-items: center; padding: 8px; border: 1px solid var(--line); border-radius: 12px; margin-bottom: 8px; }
.shp-upsell-item .shp-media { border-radius: 8px; }
.shp-upsell-item div b { display: block; font-size: .82rem; font-weight: 500; line-height: 1.3; }
.shp-upsell-item div span { font-size: .8rem; color: var(--mute); }
.shp-upsell-item button { height: 32px; padding: 0 12px; border-radius: 6px; border: 1px solid var(--ink); background: #fff; cursor: pointer; font-size: .78rem; font-weight: 600; }
.shp-upsell-item button:hover { background: var(--ink); color: #fff; }
.shp-drawer-foot { padding: 18px 24px 22px; border-top: 1px solid var(--line); background: #fff; }
.shp-note-toggle { font-size: .85rem; margin-bottom: 12px; }
.shp-note-toggle summary { cursor: pointer; color: var(--ink2); }
.shp-note-toggle textarea { width: 100%; margin-top: 10px; border: 1px solid var(--line); border-radius: 8px; padding: 10px; font-size: .85rem; resize: vertical; min-height: 64px; }
.shp-subtotal { display: flex; justify-content: space-between; font-size: 1.05rem; font-weight: 600; margin-bottom: 4px; }
.shp-foot-note { font-size: .78rem; color: var(--mute); margin-bottom: 16px; }
.shp-drawer-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 30px; gap: 14px; }
.shp-drawer-empty svg { width: 56px; height: 56px; color: var(--line); }
.shp-drawer-empty b { font-size: 1.15rem; }

/* ---------- Toasts ---------- */
.shp-toasts { position: fixed; top: 18px; left: 50%; transform: translateX(-50%); z-index: 3000; display: flex; flex-direction: column; gap: 8px; align-items: center; pointer-events: none; width: min(420px, calc(100vw - 24px)); }
.shp-toast { pointer-events: auto; background: var(--ink); color: #fff; border-radius: 12px; padding: 12px 14px; font-size: .88rem; display: flex; align-items: center; gap: 12px; box-shadow: 0 14px 34px rgba(0,0,0,.25); animation: shpToastIn .3s cubic-bezier(.2,.9,.3,1.2); width: 100%; }
.shp-toast.out { animation: shpToastOut .3s ease forwards; }
.shp-toast .shp-media { width: 44px; height: 44px; border-radius: 8px; flex-shrink: 0; }
.shp-toast-ico { width: 36px; height: 36px; border-radius: 50%; background: rgba(255,255,255,.12); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.shp-toast-ico svg { width: 18px; height: 18px; color: var(--brand2); }
.shp-toast-text { flex: 1; line-height: 1.35; min-width: 0; }
.shp-toast-text small { display: block; color: #bdbdbd; font-size: .78rem; }
.shp-toast button { background: #fff; color: var(--ink); border: none; border-radius: 6px; height: 32px; padding: 0 12px; font-weight: 600; font-size: .8rem; cursor: pointer; flex-shrink: 0; }
@keyframes shpToastIn { from { opacity: 0; transform: translateY(-12px) scale(.96); } }
@keyframes shpToastOut { to { opacity: 0; transform: translateY(-10px); } }

/* ---------- Plein écran (checkout, commandes, suivi) ---------- */
.shp-ov { position: fixed; inset: 0; z-index: 1300; background: #fff; overflow-y: auto; display: none; }
.shp-ov.on { display: block; animation: shpFade .25s ease; }
@keyframes shpFade { from { opacity: 0; } }
.shp-lightbox { background: rgba(255,255,255,.98); z-index: 1400; }
.shp-lightbox.on { display: flex; align-items: center; justify-content: center; }
.shp-lightbox img { max-width: 90vw; max-height: 86vh; object-fit: contain; }
.shp-lightbox .shp-x { position: fixed; top: 18px; right: 18px; background: var(--soft); }
.shp-ov-top { border-bottom: 1px solid var(--line); background: #fff; position: sticky; top: 0; z-index: 5; }
.shp-ov-top .shp-wrap { display: flex; align-items: center; justify-content: space-between; height: 70px; gap: 12px; }
.shp-ov-top .shp-back { display: inline-flex; align-items: center; gap: 6px; background: none; border: none; cursor: pointer; font-size: .88rem; color: var(--ink2); }
.shp-ov-top .shp-back svg { width: 18px; height: 18px; }

/* Checkout */
.shp-co { display: grid; grid-template-columns: 1fr 1fr; min-height: calc(100vh - 70px); }
.shp-co-main { padding: 36px 48px 60px max(32px, calc((100vw - 1100px) / 2)); }
.shp-co-side { background: var(--soft2); border-left: 1px solid var(--line); padding: 36px max(32px, calc((100vw - 1100px) / 2)) 60px 44px; }
.shp-co-inner { max-width: 540px; margin-left: auto; }
.shp-co-side-inner { max-width: 440px; position: sticky; top: 106px; }
.shp-co h2 { font-size: 1.2rem; font-weight: 700; margin: 30px 0 14px; display: flex; justify-content: space-between; align-items: baseline; }
.shp-co h2 small { font-size: .82rem; font-weight: 400; color: var(--mute); }
.shp-express-label { text-align: center; font-size: .82rem; color: var(--mute); margin-bottom: 10px; }
.shp-express { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.shp-express button { height: 48px; border-radius: 6px; border: none; cursor: pointer; font-weight: 800; font-size: 1rem; display: flex; align-items: center; justify-content: center; gap: 4px; }
.shp-xp-shop { background: var(--shop); color: #fff; font-style: italic; letter-spacing: -.02em; }
.shp-xp-pp { background: #ffc439; color: #003087; font-style: italic; }
.shp-xp-pp i { color: #009cde; font-style: italic; }
.shp-xp-gp { background: #000; color: #fff; }
.shp-express-err { font-size: .82rem; color: var(--bad); text-align: center; margin-top: 8px; min-height: 1.2em; }
.shp-or { display: flex; align-items: center; gap: 14px; color: var(--mute); font-size: .82rem; margin: 22px 0 0; }
.shp-or::before, .shp-or::after { content: ""; flex: 1; height: 1px; background: var(--line); }
.shp-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.shp-f { position: relative; }
.shp-f.full { grid-column: 1 / -1; }
.shp-f input, .shp-f select { width: 100%; height: 52px; border: 1px solid #d9d6d0; border-radius: 6px; padding: 20px 13px 6px; font-size: .95rem; background: #fff; outline: none; transition: border-color .15s, box-shadow .15s; appearance: none; -webkit-appearance: none; }
.shp-f select { padding-top: 18px; }
.shp-f input:focus, .shp-f select:focus { border-color: var(--ink); box-shadow: 0 0 0 1px var(--ink); }
.shp-f label { position: absolute; left: 14px; top: 7px; font-size: .72rem; color: var(--mute); pointer-events: none; }
.shp-f.bad input { border-color: var(--bad); box-shadow: 0 0 0 1px var(--bad); }
.shp-f-err { color: var(--bad); font-size: .78rem; margin-top: 5px; display: none; }
.shp-f.bad .shp-f-err { display: block; }
.shp-check { display: flex; align-items: center; gap: 10px; font-size: .88rem; margin-top: 14px; cursor: pointer; }
.shp-check input { width: 18px; height: 18px; accent-color: var(--ink); }
.shp-radios { border: 1px solid #d9d6d0; border-radius: 8px; overflow: hidden; }
.shp-radio { display: flex; align-items: center; gap: 12px; padding: 16px; cursor: pointer; border-bottom: 1px solid #d9d6d0; font-size: .92rem; transition: background .15s; }
.shp-radio:last-child { border-bottom: none; }
.shp-radio.on { background: #f4f2ff; box-shadow: inset 0 0 0 1px var(--ink); }
.shp-radio input { width: 18px; height: 18px; accent-color: var(--ink); flex-shrink: 0; margin: 0; }
.shp-radio-main { flex: 1; }
.shp-radio-main small { display: block; color: var(--mute); font-size: .8rem; margin-top: 2px; }
.shp-radio-price { font-weight: 600; }
.shp-radio-logos { display: flex; gap: 4px; }
.shp-radio-logos span { height: 22px; padding: 0 6px; border: 1px solid var(--line); border-radius: 4px; font-size: .56rem; font-weight: 800; display: inline-flex; align-items: center; background: #fff; }
.shp-radio-logos svg { width: 22px; height: 22px; }
.shp-pay-panel { background: var(--soft2); border-top: 1px solid #d9d6d0; padding: 16px; }
.shp-pay-panel p { font-size: .85rem; color: var(--ink2); line-height: 1.5; }
.shp-nug-row { display: flex; justify-content: space-between; font-size: .88rem; padding: 6px 0; }
.shp-nug-row b { font-weight: 700; }
.shp-nug-row.short b { color: var(--bad); }
.shp-secure { font-size: .82rem; color: var(--mute); margin: -6px 0 12px; display: flex; gap: 6px; align-items: center; }
.shp-secure svg { width: 14px; height: 14px; }
.shp-pay-now { margin-top: 26px; height: 56px; font-size: 1.05rem; }
.shp-co-legal { font-size: .76rem; color: var(--mute); margin-top: 20px; line-height: 1.6; border-top: 1px solid var(--line); padding-top: 16px; display: flex; gap: 14px; flex-wrap: wrap; }
.shp-declined { border: 1px solid #f1c3bd; background: #fdf1ef; border-radius: 8px; padding: 14px 16px; font-size: .88rem; color: #8a2a1e; margin-top: 16px; display: flex; gap: 12px; align-items: flex-start; }
.shp-declined svg { width: 20px; height: 20px; flex-shrink: 0; }
.shp-sum-line { display: grid; grid-template-columns: 64px 1fr auto; gap: 14px; align-items: center; margin-bottom: 14px; }
.shp-sum-thumb { position: relative; }
.shp-sum-thumb .shp-media { border-radius: 10px; border: 1px solid var(--line); background: #fff; }
.shp-sum-thumb em { position: absolute; top: -8px; right: -8px; min-width: 22px; height: 22px; border-radius: 999px; background: #6f6f6f; color: #fff; font-style: normal; font-size: .72rem; font-weight: 700; display: flex; align-items: center; justify-content: center; padding: 0 6px; }
.shp-sum-line b { font-size: .88rem; font-weight: 500; display: block; line-height: 1.3; }
.shp-sum-line small { font-size: .78rem; color: var(--mute); }
.shp-sum-line > span { font-size: .9rem; font-weight: 500; }
.shp-disc { display: grid; grid-template-columns: 1fr auto; gap: 10px; margin: 20px 0 6px; }
.shp-disc .shp-f input { height: 48px; padding-top: 16px; }
.shp-disc button { height: 48px; padding: 0 18px; border-radius: 6px; border: 1px solid #d9d6d0; background: #eceae6; font-weight: 600; cursor: pointer; }
.shp-disc button:hover { background: #e2dfd9; }
.shp-disc-msg { font-size: .8rem; min-height: 1.1em; margin-bottom: 10px; }
.shp-disc-msg.ok { color: var(--ok); }
.shp-disc-msg.ko { color: var(--bad); }
.shp-tag { display: inline-flex; align-items: center; gap: 6px; background: #e8e4dd; border-radius: 6px; padding: 5px 10px; font-size: .78rem; font-weight: 600; margin-bottom: 10px; }
.shp-tag svg { width: 13px; height: 13px; }
.shp-tag button { background: none; border: none; cursor: pointer; padding: 0; display: flex; color: var(--mute); }
.shp-tot { display: flex; justify-content: space-between; font-size: .9rem; padding: 5px 0; color: var(--ink2); }
.shp-tot.disc { color: var(--ok); }
.shp-tot.grand { font-size: 1.2rem; font-weight: 700; color: var(--ink); padding-top: 14px; align-items: baseline; }
.shp-tot.grand small { font-size: .78rem; color: var(--mute); font-weight: 500; margin-right: 6px; }
.shp-tot-tax { font-size: .78rem; color: var(--mute); }
.shp-mob-sum { display: none; }

/* Merci / confirmation */
.shp-ty-head { display: flex; gap: 16px; align-items: center; margin-bottom: 24px; }
.shp-ty-check { width: 54px; height: 54px; border-radius: 50%; border: 2px solid var(--ink); display: flex; align-items: center; justify-content: center; flex-shrink: 0; animation: shpPop .5s cubic-bezier(.2,.9,.3,1.4); }
.shp-ty-check svg { width: 26px; height: 26px; }
@keyframes shpPop { from { transform: scale(.4); opacity: 0; } }
.shp-ty-head small { font-size: .85rem; color: var(--mute); display: block; }
.shp-ty-head h1 { font-size: 1.6rem; font-weight: 700; }
.shp-box { border: 1px solid var(--line); border-radius: 12px; padding: 20px; margin-bottom: 16px; background: #fff; }
.shp-box h3 { font-size: 1.05rem; font-weight: 700; margin-bottom: 8px; }
.shp-box p { font-size: .9rem; color: var(--ink2); line-height: 1.6; }
.shp-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px 24px; margin-top: 8px; }
.shp-info-grid h4 { font-size: .85rem; font-weight: 700; margin-bottom: 4px; }
.shp-info-grid p { font-size: .85rem; color: var(--ink2); line-height: 1.55; }
.shp-ty-actions { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 8px; }

/* ---------- Commandes / suivi ---------- */
.shp-page { max-width: 1040px; margin: 0 auto; padding: 36px 32px 80px; }
.shp-page-title { font-size: 1.9rem; font-weight: 700; margin-bottom: 6px; }
.shp-page-sub { color: var(--mute); font-size: .92rem; margin-bottom: 28px; }
.shp-orders { display: flex; flex-direction: column; gap: 14px; }
.shp-order { border: 1px solid var(--line); border-radius: 14px; padding: 18px 20px; display: grid; grid-template-columns: 1fr auto; gap: 14px; align-items: center; cursor: pointer; transition: border-color .15s, box-shadow .2s; background: #fff; }
.shp-order:hover { border-color: var(--ink); box-shadow: 0 8px 24px rgba(0,0,0,.06); }
.shp-order.static { cursor: default; }
.shp-order.static:hover { border-color: var(--line); box-shadow: none; }
.shp-order-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 4px; }
.shp-order-num { font-weight: 700; font-size: 1rem; }
.shp-order-meta { font-size: .82rem; color: var(--mute); margin-bottom: 12px; }
.shp-order-thumbs { display: flex; gap: 8px; }
.shp-order-thumbs .shp-media { width: 58px; height: 58px; border-radius: 8px; }
.shp-order-thumbs .more { width: 58px; height: 58px; border-radius: 8px; background: var(--soft); display: flex; align-items: center; justify-content: center; font-size: .8rem; font-weight: 700; color: var(--mute); }
.shp-order-side { text-align: right; display: flex; flex-direction: column; gap: 10px; align-items: flex-end; }
.shp-order-side b { font-size: .95rem; }
.shp-order-side svg { width: 18px; height: 18px; }
.shp-status { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: 999px; font-size: .74rem; font-weight: 700; background: #eef1f6; color: #34495e; }
.shp-status::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.shp-status.prep { background: #fff4e0; color: #9a5b00; }
.shp-status.ship { background: #e8f0fe; color: #1a56c4; }
.shp-status.out { background: #f1eafe; color: #6a3fd0; }
.shp-status.done { background: #e8f5ee; color: #1f7a48; }
.shp-status.gift { background: #fdecef; color: #c2185b; }

.shp-trk { display: grid; grid-template-columns: 1.4fr 1fr; gap: 26px; align-items: start; }
.shp-trk-hero { border: 1px solid var(--line); border-radius: 18px; overflow: hidden; margin-bottom: 18px; }
.shp-trk-map { position: relative; height: 210px; background: linear-gradient(160deg, #eef1ea 0%, #f6f3ec 60%, #efe8dc 100%); overflow: hidden; }
.shp-trk-map svg.route { position: absolute; inset: 0; width: 100%; height: 100%; }
.shp-trk-pin { position: absolute; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; transition: left 1s ease, top 1s ease; }
.shp-trk-pin span { width: 44px; height: 44px; border-radius: 50%; background: var(--ink); color: #fff; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 18px rgba(0,0,0,.3); border: 3px solid #fff; }
.shp-trk-pin span svg { width: 22px; height: 22px; }
.shp-trk-pin::after { content: ""; width: 3px; height: 10px; background: var(--ink); }
.shp-trk-pin.moving span { animation: shpBob 1.2s ease-in-out infinite; }
@keyframes shpBob { 50% { transform: translateY(-4px); } }
.shp-trk-label { position: absolute; font-size: .7rem; font-weight: 700; color: var(--ink2); background: rgba(255,255,255,.9); padding: 3px 8px; border-radius: 999px; transform: translate(-50%, 10px); white-space: nowrap; }
.shp-trk-body { padding: 22px 24px 24px; }
.shp-trk-state { font-size: .8rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--brand); margin-bottom: 6px; }
.shp-trk-body h2 { font-size: 1.6rem; font-weight: 700; margin-bottom: 4px; }
.shp-trk-body > p { color: var(--ink2); font-size: .92rem; }
.shp-progress { display: grid; grid-template-columns: repeat(4, 1fr); margin: 24px 0 6px; position: relative; }
.shp-progress::before { content: ""; position: absolute; left: 12.5%; right: 12.5%; top: 13px; height: 3px; background: var(--line); border-radius: 99px; }
.shp-progress-fill { position: absolute; left: 12.5%; top: 13px; height: 3px; background: var(--ink); border-radius: 99px; transition: width 1s ease; }
.shp-step { position: relative; display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: .78rem; color: var(--mute); text-align: center; z-index: 1; }
.shp-step i { width: 29px; height: 29px; border-radius: 50%; background: #fff; border: 2px solid var(--line); display: flex; align-items: center; justify-content: center; }
.shp-step i svg { width: 14px; height: 14px; }
.shp-step.done { color: var(--ink); font-weight: 600; }
.shp-step.done i { background: var(--ink); border-color: var(--ink); color: #fff; }
.shp-step.now i { box-shadow: 0 0 0 5px rgba(18,18,18,.12); }
.shp-carrier { display: flex; align-items: center; gap: 14px; padding: 16px 18px; border: 1px solid var(--line); border-radius: 12px; margin-bottom: 18px; }
.shp-carrier-logo { width: 44px; height: 44px; border-radius: 10px; background: var(--ink); color: var(--brand2); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.shp-carrier-logo svg { width: 24px; height: 24px; }
.shp-carrier div { flex: 1; min-width: 0; }
.shp-carrier b { display: block; font-size: .92rem; }
.shp-carrier span { font-size: .82rem; color: var(--mute); font-family: ui-monospace, 'SF Mono', Menlo, monospace; }
.shp-carrier button { height: 34px; padding: 0 12px; border-radius: 6px; border: 1px solid var(--line); background: #fff; cursor: pointer; font-size: .8rem; font-weight: 600; display: flex; gap: 6px; align-items: center; }
.shp-carrier button svg { width: 14px; height: 14px; }
.shp-events { list-style: none; margin: 0; padding: 0; }
.shp-event { position: relative; padding: 0 0 22px 30px; }
.shp-event::before { content: ""; position: absolute; left: 6px; top: 16px; bottom: -2px; width: 2px; background: var(--line); }
.shp-event:last-child::before { display: none; }
.shp-event::after { content: ""; position: absolute; left: 0; top: 4px; width: 14px; height: 14px; border-radius: 50%; background: #fff; border: 2px solid #bdbdbd; }
.shp-event.first::after { background: var(--ink); border-color: var(--ink); box-shadow: 0 0 0 4px rgba(18,18,18,.1); }
.shp-event b { font-size: .92rem; display: block; }
.shp-event p { font-size: .86rem; color: var(--ink2); margin: 2px 0; line-height: 1.5; }
.shp-event small { font-size: .78rem; color: var(--mute); }
.shp-event.future { opacity: .45; }
.shp-event.future::after { border-style: dashed; }
.shp-unbox-cta { border-radius: 16px; padding: 22px; background: linear-gradient(135deg, #1b1b1b, #3a2a1e); color: #fff; display: flex; gap: 18px; align-items: center; margin-bottom: 18px; }
.shp-unbox-cta svg { width: 54px; height: 54px; color: var(--brand2); flex-shrink: 0; }
.shp-unbox-cta b { display: block; font-size: 1.05rem; margin-bottom: 4px; }
.shp-unbox-cta p { font-size: .86rem; color: #d7cbb8; margin-bottom: 12px; }
.shp-unbox-cta .shp-btn { height: 42px; }
.shp-item-row { display: grid; grid-template-columns: 56px 1fr auto; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--line); }
.shp-item-row:last-child { border-bottom: none; }
.shp-item-row .shp-media { border-radius: 8px; }
.shp-item-row b { font-size: .86rem; font-weight: 500; display: block; line-height: 1.3; }
.shp-item-row small { font-size: .76rem; color: var(--mute); }
.shp-item-row .shp-link { font-size: .78rem; }

/* ---------- Déballage ---------- */
.shp-unbox { background: radial-gradient(ellipse at 50% 30%, #3a2a1e 0%, #15100b 70%); color: #fff; z-index: 1350; }
.shp-unbox.on { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 30px 20px; }
.shp-unbox .shp-x { position: fixed; top: 16px; right: 16px; color: #fff; }
.shp-unbox .shp-x:hover { background: rgba(255,255,255,.1); }
.shp-unbox-title { font-size: 1.6rem; font-weight: 700; text-align: center; margin-bottom: 6px; color: #fff !important; }
.shp-unbox-sub { color: #cdbfa9; text-align: center; font-size: .92rem; margin-bottom: 26px; }
.shp-box3d { position: relative; width: 220px; height: 190px; cursor: pointer; margin: 10px 0 30px; }
.shp-box3d svg { width: 100%; height: 100%; overflow: visible; }
.shp-box3d.shake { animation: shpShake .8s ease-in-out infinite; }
@keyframes shpShake { 0%, 60%, 100% { transform: rotate(0); } 65% { transform: rotate(-4deg); } 72% { transform: rotate(4deg); } 79% { transform: rotate(-3deg); } 86% { transform: rotate(2deg); } }
.shp-box3d .lid { transition: transform .7s cubic-bezier(.2,.9,.3,1.2), opacity .7s; transform-origin: 50% 100%; transform-box: fill-box; }
.shp-box3d.open .lid { transform: translate(0, -90px) rotate(-18deg); opacity: 0; }
.shp-box3d.open { animation: none; }
.shp-unbox-items { display: flex; gap: 14px; flex-wrap: wrap; justify-content: center; max-width: 760px; }
.shp-unbox-item { width: 150px; background: #fff; color: var(--ink); border-radius: 14px; overflow: hidden; opacity: 0; transform: translateY(30px) scale(.8); animation: shpRise .55s cubic-bezier(.2,.9,.3,1.3) forwards; }
.shp-unbox-item .shp-media { border-radius: 0; }
.shp-unbox-item div { padding: 8px 10px 10px; font-size: .78rem; font-weight: 600; line-height: 1.3; }
.shp-unbox-item.gift { background: linear-gradient(160deg, #F7D57A, #C9A15B); }
.shp-unbox-item.gift .shp-media { background: rgba(255,255,255,.35); }
@keyframes shpRise { to { opacity: 1; transform: none; } }
.shp-unbox-foot { margin-top: 26px; display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; opacity: 0; animation: shpRise .4s ease forwards; }

/* ---------- Écrire un avis ---------- */
.shp-modal-wrap { position: fixed; inset: 0; z-index: 1500; background: rgba(18,18,18,.45); display: none; align-items: center; justify-content: center; padding: 18px; }
.shp-modal-wrap.on { display: flex; animation: shpFade .2s ease; }
.shp-modal { background: #fff; border-radius: 16px; width: 100%; max-width: 480px; padding: 26px; position: relative; font-family: 'Inter', system-ui, sans-serif; color: #121212; }
.shp-modal h3 { font-size: 1.25rem; font-weight: 700; margin-bottom: 4px; font-family: inherit; }
.shp-modal p { font-size: .88rem; color: #6f6f6f; margin-bottom: 16px; }
.shp-modal .shp-x { position: absolute; top: 12px; right: 12px; }
.shp-star-pick { display: flex; gap: 6px; margin-bottom: 14px; }
.shp-star-pick button { background: none; border: none; cursor: pointer; padding: 2px; color: #d0ccc4; }
.shp-star-pick button.on { color: #121212; }
.shp-star-pick svg { width: 30px; height: 30px; }
.shp-modal textarea { width: 100%; min-height: 110px; border: 1px solid #d9d6d0; border-radius: 8px; padding: 12px; font-size: .92rem; resize: vertical; font-family: inherit; margin-bottom: 14px; }
.shp-modal textarea:focus { outline: none; border-color: #121212; box-shadow: 0 0 0 1px #121212; }

/* ---------- Mobile ---------- */
@media (max-width: 1000px) {
  .shp-grid { grid-template-columns: repeat(3, 1fr); }
  .shp-collections { grid-template-columns: repeat(2, 1fr); }
  .shp-trust .shp-wrap { grid-template-columns: repeat(2, 1fr); }
  .shp-pdp { grid-template-columns: 1fr; gap: 28px; }
  .shp-gallery { position: static; }
  .shp-rv { grid-template-columns: 1fr; gap: 26px; }
  .shp-nav { display: none; }
  .shp-mnav { display: flex; gap: 8px; overflow-x: auto; padding: 0 0 12px; scrollbar-width: none; }
  .shp-mnav::-webkit-scrollbar { display: none; }
  .shp-mnav a { flex-shrink: 0; font-size: .85rem; padding: 7px 14px; border-radius: 999px; border: 1px solid var(--line); color: var(--ink2); cursor: pointer; }
  .shp-mnav a.on { background: var(--ink); color: #fff; border-color: var(--ink); }
  .shp-header-row { grid-template-columns: auto 1fr auto; }
  .shp-logo { justify-content: flex-start; }
  .shp-hdr-left { display: none; }
  .shp-trk { grid-template-columns: 1fr; }
  .shp-co { grid-template-columns: 1fr; }
  .shp-co-side { display: none; }
  .shp-co-main { padding: 20px 20px 50px; }
  .shp-co-inner { margin: 0 auto; }
  .shp-mob-sum { display: block; background: var(--soft2); border-bottom: 1px solid var(--line); }
  .shp-mob-sum > button { width: 100%; display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; background: none; border: none; cursor: pointer; font-size: .9rem; color: var(--ink); }
  .shp-mob-sum > button span { display: flex; align-items: center; gap: 6px; }
  .shp-mob-sum > button svg { width: 16px; height: 16px; }
  .shp-mob-sum > div { display: none; padding: 4px 20px 20px; }
  .shp-mob-sum.open > div { display: block; }
}
@media (max-width: 720px) {
  .shp-wrap { padding: 0 16px; }
  .shp-store { margin-top: -40px; }
  .shp-header-row { height: 60px; }
  .shp-logo-name { font-size: 1.12rem; white-space: nowrap; }
  .shp-logo svg { width: 22px; height: 22px; }
  .shp-icon-btn { width: 38px; height: 38px; }
  .shp-icons { margin-right: 100px; }
  #shp-btn-favs, #shp-btn-orders { display: none; }
  .shp-hero .shp-wrap { grid-template-columns: 1fr; min-height: 0; padding-top: 30px; gap: 10px; }
  .shp-hero-art { height: 250px; }
  .shp-grid { grid-template-columns: repeat(2, 1fr); gap: 26px 12px; }
  .shp-quick { opacity: 1; transform: none; height: 34px; left: 8px; right: 8px; bottom: 8px; font-size: .78rem; }
  .shp-quick span { display: none; }
  .shp-section { padding: 42px 0; }
  .shp-reviews-row { grid-template-columns: 1fr; }
  .shp-band { grid-template-columns: 1fr; padding: 28px 24px; }
  .shp-foot .shp-wrap { grid-template-columns: 1fr 1fr; }
  .shp-gallery { grid-template-columns: 1fr; }
  .shp-thumbs { flex-direction: row; order: 2; }
  .shp-thumb { width: 64px; }
  .shp-fields { grid-template-columns: 1fr; }
  .shp-info-grid { grid-template-columns: 1fr; }
  .shp-page { padding: 24px 16px 60px; }
  .shp-order { grid-template-columns: 1fr; }
  .shp-order-side { flex-direction: row; justify-content: space-between; align-items: center; text-align: left; }
  .shp-express button { font-size: .85rem; }
  .shp-announce-text { font-size: .72rem; }
  .shp-toolbar-label { display: none; }
}
`;
  document.head.appendChild(shpStyle);

  /* ============================================================
     3. ICÔNES
     ============================================================ */

  const I = {
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12.5H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1.2-3.6 4.1-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.2-9.5C1.6 7.3 4 4 7.4 4c2 0 3.5 1.1 4.6 2.7C13.1 5.1 14.6 4 16.6 4 20 4 22.4 7.3 21.2 11c-1.7 4.9-9.2 9.5-9.2 9.5z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4l3 3.2v2.8h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 0 1-14.3 4.9M4 12a8 8 0 0 1 14.3-4.9"/><path d="M18.5 3v4.2h-4.2M5.5 21v-4.2h4.2"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 12a8.5 8.5 0 0 1-12.4 7.5L3.5 20.5l1.1-4.3A8.5 8.5 0 1 1 20.5 12z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7"/></svg>',
    checkCircle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.7 2.7L16.2 9.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12h14v8.5H5zM12 8v12.5"/><path d="M12 8c-1.2-3.5-5-4-5-1.3C7 8.2 9 8 12 8zM12 8c1.2-3.5 5-4 5-1.3C17 8.2 15 8 12 8z"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M11 8.5v5M8.5 11h5"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11 12 4l8 7v9H4z"/><path d="M10 20v-5h4v5"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg>',
    paw: '<svg viewBox="0 0 100 100" fill="currentColor"><ellipse cx="50" cy="63" rx="23" ry="19"/><ellipse cx="22" cy="42" rx="9.5" ry="12.5"/><ellipse cx="40" cy="25" rx="9.5" ry="12.5"/><ellipse cx="60" cy="25" rx="9.5" ry="12.5"/><ellipse cx="78" cy="42" rx="9.5" ry="12.5"/></svg>',
    nugget: '<svg viewBox="0 0 100 100"><image href="images/currency/nugget-gold.webp" x="-13" y="-13" width="126" height="126" preserveAspectRatio="xMidYMid meet"/></svg>'
  };

  let shpStarUid = 0;
  function shpStar(fill) {
    const path = 'M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.3 1.3-6.5L2.5 9.4l6.6-.8z';
    if (fill >= 0.75) return `<svg viewBox="0 0 24 24"><path d="${path}" fill="currentColor"/></svg>`;
    if (fill <= 0.25) return `<svg viewBox="0 0 24 24"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
    const id = 'shpst' + (shpStarUid++);
    return `<svg viewBox="0 0 24 24"><defs><clipPath id="${id}"><rect x="0" y="0" width="12" height="24"/></clipPath></defs><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="${path}" fill="currentColor" clip-path="url(#${id})"/></svg>`;
  }
  function shpStars(note) {
    let h = '<span class="shp-stars">';
    for (let i = 0; i < 5; i++) h += shpStar(Math.max(0, Math.min(1, note - i)));
    return h + '</span>';
  }

  /* ============================================================
     4. OUTILS
     ============================================================ */

  function shpFmt(n) { return (Math.round(n * 100) / 100).toFixed(2).replace('.', ',') + ' €'; }
  function shpNum(n) { return Math.round(n).toLocaleString('fr-FR'); }
  function shpEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function shpP(id) { return BQ_PRODUCTS.find(p => p.id === id); }
  function shpIsOut(p) { return p.badge === 'Rupture de stock'; }
  function shpVendor(p) { return p.marque === 'Cannelle & Co' ? 'Cannelle & Co' : p.marque + ' × Cannelle'; }
  function shpBadgeClass(b) {
    return { 'Nouveauté': 'new', 'Édition limitée': 'limited', 'Collab exclusive': 'collab', 'Pack découverte': 'pack', 'Rupture de stock': 'out' }[b] || '';
  }
  function shpPaw() { return (typeof PAW_SVG !== 'undefined') ? PAW_SVG : I.paw; }
  // Image produit, avec repli élégant (patte) si le fichier n'existe pas
  // Produit avec plusieurs saveurs (ex. Mikado au lait / noir) : la bonne photo pour la saveur choisie.
  function shpPV(p, t) { const v = t && p && p.imgVariantes && p.imgVariantes[t]; return v ? { ...p, img: v } : p; }
  function shpMedia(p, cls, extraImgStyle) {
    if (!p) return `<div class="shp-media ${cls || ''}"><span class="shp-fallback">${shpPaw()}</span></div>`;
    return `<div class="shp-media ${cls || ''}"><img src="${BQ_IMG_DIR}${shpEsc(p.img)}" alt="${shpEsc(p.nom)}" loading="lazy" ${extraImgStyle ? `style="${extraImgStyle}"` : ''} onerror="window.shpImgFail(this)"></div>`;
  }
  window.shpImgFail = function (img) {
    if (!img || img.dataset.failed) return;
    img.dataset.failed = '1';
    const s = document.createElement('span');
    s.className = 'shp-fallback';
    s.innerHTML = shpPaw();
    img.replaceWith(s);
  };
  window.bqSwapImgFallback = window.shpImgFail; // ancien nom, gardé par sécurité
  function shpDateFR(d, opts) {
    const s = new Date(d).toLocaleDateString('fr-FR', opts || { weekday: 'long', day: 'numeric', month: 'long' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function shpTimeFR(d) { return new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
  function shpLoad(key, def) { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? def : v; } catch (e) { return def; } }
  function shpSave(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* silencieux */ } }
  function shpMyName() {
    const n = (window.cannelleAccountName || '').trim();
    return n || 'Toi';
  }
  function shpNuggets() { return typeof window.cannelleGetNuggets === 'function' ? window.cannelleGetNuggets() : 0; }

  /* ============================================================
     5. PANIER, FAVORIS, COMMANDES, AVIS (localStorage)
     Mêmes clés qu'avant : le panier et les favoris existants sont conservés.
     ============================================================ */

  const SHP_CART_KEY = 'cannelleLandCart';
  const SHP_FAV_KEY = 'cannelleBoutiqueFavoris';
  const SHP_ORDERS_KEY = 'cannelleOrders';            // partagé avec commande.js, profile.js, defis.js
  const SHP_REVIEWS_KEY = 'cannelleBoutiqueMyReviews';
  const SHP_CUSTOMER_KEY = 'cannelleBoutiqueCustomer';
  const SHP_NEWS_KEY = 'cannelleBoutiqueNewsletter';
  const SHP_NUGGETS_RATE = 10;  // 1 € = 10 Nuggets
  const SHP_EXPRESS_PRICE = 7.90;

  let shpCart = shpLoad(SHP_CART_KEY, []);
  if (!Array.isArray(shpCart)) shpCart = [];
  shpCart = shpCart.filter(it => it && shpP(it.id));
  let shpFavs = shpLoad(SHP_FAV_KEY, []);
  if (!Array.isArray(shpFavs)) shpFavs = [];
  let shpCartNote = '';

  function shpSaveCart() { shpSave(SHP_CART_KEY, shpCart); }
  function shpCartCount() { return shpCart.reduce((s, it) => s + it.qty, 0); }
  function shpCartSubtotal() { return shpCart.reduce((s, it) => { const p = shpP(it.id); return p ? s + p.prix * it.qty : s; }, 0); }
  function shpIsFav(id) { return shpFavs.includes(id); }
  function shpToggleFav(id) {
    if (shpIsFav(id)) shpFavs = shpFavs.filter(x => x !== id); else shpFavs.push(id);
    shpSave(SHP_FAV_KEY, shpFavs);
    shpRefreshHeader();
    return shpIsFav(id);
  }

  function shpOrders() { const o = shpLoad(SHP_ORDERS_KEY, []); return Array.isArray(o) ? o : []; }
  function shpSaveOrders(list) { shpSave(SHP_ORDERS_KEY, list); }
  function shpShopOrders() { return shpOrders().filter(o => o && o.kind === 'boutique'); }
  function shpGetOrder(id) { return shpOrders().find(o => o && o.id === id); }
  function shpUpdateOrder(id, fn) {
    const list = shpOrders();
    const o = list.find(x => x && x.id === id);
    if (!o) return null;
    fn(o);
    shpSaveOrders(list);
    return o;
  }
  function shpMyReviews() { return shpLoad(SHP_REVIEWS_KEY, {}) || {}; }

  /* ============================================================
     6. MOTEUR DE SUIVI DE COLIS
     Tout est calculé à partir de l'heure de la commande : pas de
     serveur, le colis "avance" tout seul avec le temps (et avec le
     voyage dans le temps du mode créateur).
     ============================================================ */

  const SHP_H = 3600 * 1000;
  // Heures après la commande pour chaque étape (standard ≈ 2 jours, express ≈ 20 h)
  const SHP_STEPS_STD = [0, 0.75, 6, 14, 24, 33, 44, 50];
  const SHP_STEPS_EXP = [0, 0.25, 2, 5, 9, 13, 17, 20];
  const SHP_MILESTONES = [
    { label: 'Confirmée', at: 0 },
    { label: 'Expédiée', at: 2 },
    { label: 'En livraison', at: 6 },
    { label: 'Livrée', at: 7 }
  ];

  /* Vraie livraison (Louis expédie de France vers la Belgique) : en jours ouvrés.
     ~1-2 j pour préparer et déposer + ~3 j ouvrés Colissimo/bpost + 2-3 j de marge
     → arrivée annoncée entre J+6 et J+9 ouvrés. « Livrée » seulement quand Kira
     confirme la réception (le site ne peut pas connaître le vrai suivi). */
  const SHP_REEL_MIN = 6, SHP_REEL_MAX = 9;
  function shpAddBD(t, n, hour) {
    const d = new Date(t); let left = n;
    while (left > 0) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w !== 0 && w !== 6) left--; }
    if (hour != null) d.setHours(hour, 0, 0, 0);
    return d.getTime();
  }
  function shpTimelineReel(o) {
    const t0 = Date.parse(o.date), ville = (o.customer && o.customer.ville) ? o.customer.ville : 'ta ville';
    const min = shpAddBD(t0, SHP_REEL_MIN, 9), max = shpAddBD(t0, SHP_REEL_MAX, 18);
    const f = t => shpDateFR(t, { weekday: 'long', day: 'numeric', month: 'long' }).toLowerCase();
    const rec = o.receivedAt ? Date.parse(o.receivedAt) : Infinity;
    const ev = [
      [t0, 'Commande confirmée', 'Paiement reçu. Cannelle a bien noté ta commande !'],
      [t0 + 2 * SHP_H, 'En préparation', 'Cannelle & Co rassemble tes articles et les emballe avec soin (et quelques poils de Cannelle, offerts).'],
      [shpAddBD(t0, 2, 17), 'Expédiée', 'Ton colis part de France, direction la Belgique.'],
      [shpAddBD(t0, 4, 8), 'En route', 'Ton colis voyage vers ' + ville + '. Le transporteur s’occupe de tout jusqu’à ta porte.'],
      [shpAddBD(t0, 5, 8), 'En route', 'Il traverse la frontière : la Belgique n’est plus très loin.'],
      [shpAddBD(t0, 5, 20), 'En route', 'Plus que quelques jours de patience.'],
      [min, 'Arrive bientôt', 'Livraison attendue entre le ' + f(min) + ' et le ' + f(max) + '. Quand tu l’as entre les pattes, clique sur « J’ai reçu mon colis ».'],
      [rec, 'Livrée', 'Colis reçu à ' + ville + '. Cannelle est très fier de lui.']
    ];
    return ev.map(([at, title, text], i) => ({ i, at, title, text }));
  }
  function shpTimeline(o) {
    if (o.reel) return shpTimelineReel(o);
    const t0 = Date.parse(o.date);
    const steps = o.shipping === 'express' ? SHP_STEPS_EXP : SHP_STEPS_STD;
    const ville = (o.customer && o.customer.ville) ? o.customer.ville : 'ta ville';
    const cp = (o.customer && o.customer.cp) ? o.customer.cp : '';
    const nbItems = (o.items || []).reduce((s, it) => s + it.qty, 0);
    const hasPet = (o.items || []).some(it => it.id === 'canco-pet');
    const outAt = t0 + steps[6] * SHP_H;
    const texts = [
      ['Commande confirmée', `Paiement reçu. Merci pour ta commande !`],
      ['En préparation', hasPet ? `Préparation dans l'atelier Cannelle & Co. Le bocal du Pet a été scellé deux fois, par précaution.` : `Cannelle inspecte chacun des ${nbItems} article${nbItems > 1 ? 's' : ''} (et renifle le colis, pour la forme).`],
      ['Expédiée', `Colis remis à Cannelle Express, entrepôt de Canapé-sur-Seine.`],
      ['En transit', `Arrivé au centre de tri de Nuggetville.`],
      ['En transit', `Contrôle qualité réussi : aucun nugget manquant. Le colis repart.`],
      ['En transit', `Arrivé à l'agence Cannelle Express ${cp ? cp + ' ' : ''}${ville}.`],
      ['En cours de livraison', `Le livreur est en route (vitesse de pointe : 34 km/h). Passage prévu entre ${shpTimeFR(outAt + SHP_H)} et ${shpTimeFR(outAt + 4 * SHP_H)}.`],
      ['Livrée', `Colis livré à ${ville}. Signature : une empreinte de patte.`]
    ];
    return steps.map((h, i) => ({ i, at: t0 + h * SHP_H, title: texts[i][0], text: texts[i][1] }));
  }
  function shpStepIndex(o) {
    const now = Date.now();
    const tl = shpTimeline(o);
    let idx = 0;
    tl.forEach(e => { if (e.at <= now) idx = e.i; });
    return idx;
  }
  function shpStatusInfo(o) {
    if (o.kind !== 'boutique') return { label: o.status || 'Commande enregistrée', cls: '' };
    const i = shpStepIndex(o);
    if (i >= 7) return o.unboxed ? { label: 'Livrée', cls: 'done' } : { label: 'Livrée · à ouvrir', cls: 'gift' };
    if (i >= 6) return { label: o.reel ? 'Arrive bientôt' : 'En cours de livraison', cls: 'out' };
    if (o.reel && i >= 3) return { label: 'En route', cls: 'ship' };
    if (i >= 2) return { label: i === 2 ? 'Expédiée' : 'En transit', cls: 'ship' };
    if (i >= 1) return { label: 'En préparation', cls: 'prep' };
    return { label: 'Confirmée', cls: '' };
  }
  function shpEtaText(o) {
    if (o.reel) {
      const f = t => shpDateFR(t, { weekday: 'long', day: 'numeric', month: 'long' }).toLowerCase(), t0 = Date.parse(o.date);
      if (o.receivedAt) return 'Reçue le ' + f(Date.parse(o.receivedAt));
      return 'Arrivée prévue entre le ' + f(shpAddBD(t0, SHP_REEL_MIN)) + ' et le ' + f(shpAddBD(t0, SHP_REEL_MAX));
    }
    const tl = shpTimeline(o);
    const last = tl[7];
    if (Date.now() >= last.at) return 'Livrée le ' + shpDateFR(last.at, { weekday: 'long', day: 'numeric', month: 'long' }).toLowerCase();
    return 'Arrivée prévue ' + shpDateFR(last.at, { weekday: 'long', day: 'numeric', month: 'long' }).toLowerCase();
  }
  // Produits reçus (commande livrée ET colis ouvert) : ouvre le droit à l'avis
  function shpReceivedInfo(productId) {
    let received = null, pending = null;
    shpShopOrders().forEach(o => {
      if (!(o.items || []).some(it => it.id === productId)) return;
      const idx = shpStepIndex(o);
      if (idx >= 7 && o.unboxed) { if (!received || o.date > received.date) received = o; }
      else if (!pending || o.date > pending.date) pending = o;
    });
    return { received, pending };
  }
  function shpAttentionCount() { return shpShopOrders().filter(o => shpStepIndex(o) >= 7 && !o.unboxed).length; }

  /* ============================================================
     7. STRUCTURE (section #boutique + éléments flottants)
     Les identifiants bq-checkout-modal / bq-pm-add et les attributs
     data-bq-open / data-bq-add sont conservés : album.js s'en sert
     pour débloquer ses photos.
     ============================================================ */

  const shpSection = document.getElementById('boutique');
  if (!shpSection) return;

  const SHP_ANNOUNCES = [
    `Livraison <b>offerte</b> dès ${BQ_FREE_SHIPPING} € · livrée chez toi en Belgique en 6 à 9 jours ouvrés`,
    `Code <b>CANNELLE</b> : −10 % sur ta commande`,
    `Suivi de colis en temps réel depuis ton profil`,
    `Retours gratuits sous 30 jours`
  ];
  const SHP_COLLECTIONS = {
    all: { title: 'Tous les produits', desc: 'Toutes les collaborations officielles de Cannelle, réunies au même endroit.', test: () => true },
    new: { title: 'Nouveautés', desc: 'Les dernières sorties de la maison Cannelle & Co et de ses partenaires.', test: p => p.badge === 'Nouveauté' },
    best: { title: 'Best-sellers', desc: 'Les produits que tout le quartier s\'arrache, Shelby comprise.', test: p => p.badge === 'Best-seller' || p.avis > 1000 },
    collab: { title: 'Collabs & éditions limitées', desc: 'Les grandes marques qui ont craqué pour Cannelle. Quantités limitées.', test: p => p.marque !== 'Cannelle & Co' && p.marque !== "Cannelle in'shape" },
    alim: { title: 'Alimentaire', desc: 'Nuggets, boissons, chocolats : le garde-manger officiel.', test: p => p.cat === 'Alimentaire' },
    acc: { title: 'Mode & accessoires', desc: 'Vêtements, mugs et accessoires signés Cannelle.', test: p => p.cat !== 'Alimentaire' }
  };
  const SHP_NAV = [['all', 'Boutique'], ['new', 'Nouveautés'], ['best', 'Best-sellers'], ['collab', 'Collabs'], ['alim', 'Alimentaire'], ['acc', 'Accessoires']];

  shpSection.innerHTML = `
    <div class="shp-store" id="shp-store">
      <div class="shp-announce"><div class="shp-wrap">
        <button type="button" id="shp-ann-prev" aria-label="Précédent">${I.left}</button>
        <div class="shp-announce-text" id="shp-ann-text">${SHP_ANNOUNCES[0]}</div>
        <button type="button" id="shp-ann-next" aria-label="Suivant">${I.right}</button>
      </div></div>
      <div class="shp-header" id="shp-header">
        <div class="shp-wrap">
          <div class="shp-header-row">
            <div class="shp-nav shp-hdr-left" id="shp-nav">${SHP_NAV.slice(0, 4).map(([k, l]) => `<a data-shp-coll="${k}">${l}</a>`).join('')}</div>
            <a class="shp-logo" id="shp-logo">${I.paw}<span class="shp-logo-name">Cannelle <i>&amp;</i> Co</span></a>
            <div class="shp-icons">
              <button class="shp-icon-btn" type="button" id="shp-btn-search" aria-label="Rechercher">${I.search}</button>
              <button class="shp-icon-btn" type="button" id="shp-btn-orders" aria-label="Mes commandes">${I.user}<span class="shp-dot" id="shp-orders-dot" style="display:none"></span></button>
              <button class="shp-icon-btn" type="button" id="shp-btn-favs" aria-label="Favoris">${I.heart}<span class="shp-count" id="shp-fav-count" style="display:none">0</span></button>
              <button class="shp-icon-btn" type="button" id="shp-btn-cart" aria-label="Panier">${I.bag}<span class="shp-count" id="shp-cart-count" style="display:none">0</span></button>
            </div>
          </div>
          <div class="shp-mnav" id="shp-mnav">${SHP_NAV.map(([k, l]) => `<a data-shp-coll="${k}">${l}</a>`).join('')}</div>
        </div>
        <div class="shp-search-bar" id="shp-search-bar"><div class="shp-wrap">
          <div class="shp-search-field">${I.search}<input type="text" id="shp-search-input" placeholder="Rechercher un produit, une marque…" autocomplete="off"><button type="button" id="shp-search-close">Fermer</button></div>
        </div></div>
      </div>
      <div id="shp-view"></div>
      <div class="shp-news"><div class="shp-wrap">
        <h3>Rejoins le club Cannelle & Co</h3>
        <p>Les sorties en avant-première, les éditions limitées et un code de bienvenue.</p>
        <form class="shp-news-form" id="shp-news-form"><input type="email" id="shp-news-email" placeholder="Ton adresse e-mail" autocomplete="email"><button type="submit">S'inscrire</button></form>
        <div class="shp-news-msg" id="shp-news-msg"></div>
      </div></div>
      <div class="shp-foot">
        <div class="shp-wrap">
          <div><a class="shp-logo" style="margin-bottom:12px">${I.paw}<span class="shp-logo-name">Cannelle <i>&amp;</i> Co</span></a><p>La boutique officielle de Cannelle, chihuahua, ancien président et icône du quartier. Expédié avec amour depuis Canapé-sur-Seine.</p></div>
          <div><h4>Boutique</h4>${SHP_NAV.map(([k, l]) => `<a data-shp-coll="${k}">${l}</a>`).join('')}</div>
          <div><h4>Aide</h4><a data-shp-go="orders">Suivre ma commande</a><a data-shp-go="orders">Mes commandes</a><a data-shp-go="shipping">Livraison & retours</a></div>
          <div><h4>Cannelle Express</h4><p>Livraison en Belgique : 6 à 9 jours ouvrés<br>Suivi depuis ton profil<br>Retours gratuits 30 jours</p></div>
        </div>
        <div class="shp-foot-bottom"><div class="shp-wrap">
          <span>© ${new Date().getFullYear()} Cannelle &amp; Co · Boutique fictive, achats 100 % imaginaires</span>
          <div class="shp-pay-icons"><span>VISA</span><span>MASTERCARD</span><span>CB</span><span>PAYPAL</span><span>SHOP PAY</span><span>NUGGETS</span></div>
        </div></div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', `
    <div class="shp-shade" id="shp-shade"></div>
    <aside class="shp-drawer" id="shp-drawer" aria-label="Panier"></aside>
    <div class="shp-ov" id="bq-checkout-overlay"><div id="bq-checkout-modal"></div></div>
    <div class="shp-ov" id="shp-orders-ov"></div>
    <div class="shp-ov" id="shp-track-ov"></div>
    <div class="shp-ov shp-unbox" id="shp-unbox-ov"></div>
    <div class="shp-ov shp-lightbox" id="shp-lightbox"><button class="shp-x" type="button" id="shp-lightbox-close" aria-label="Fermer">${I.x}</button><img id="shp-lightbox-img" alt=""></div>
    <div class="shp-modal-wrap" id="shp-review-wrap"><div class="shp-modal" id="shp-review-modal"></div></div>
    <div class="shp-toasts" id="shp-toasts"></div>
  `);

  const $ = (id) => document.getElementById(id);
  const shpView = $('shp-view');

  /* ---------- Bandeau d'annonce qui défile ---------- */
  let shpAnnIdx = 0, shpAnnTimer = null;
  function shpAnnShow(d) {
    shpAnnIdx = (shpAnnIdx + d + SHP_ANNOUNCES.length) % SHP_ANNOUNCES.length;
    const el = $('shp-ann-text');
    el.style.opacity = 0;
    setTimeout(() => { el.innerHTML = SHP_ANNOUNCES[shpAnnIdx]; el.style.opacity = 1; }, 180);
  }
  function shpAnnAuto() { clearInterval(shpAnnTimer); shpAnnTimer = setInterval(() => { if (shpSection.classList.contains('active')) shpAnnShow(1); }, 4500); }
  $('shp-ann-prev').addEventListener('click', () => { shpAnnShow(-1); shpAnnAuto(); });
  $('shp-ann-next').addEventListener('click', () => { shpAnnShow(1); shpAnnAuto(); });
  shpAnnAuto();

  /* ---------- Toasts ---------- */
  function shpToast(html, opts) {
    opts = opts || {};
    if (opts.key && !opts.fromQueue) {
      window.CannelleUI.enqueue({ key: 'shipping-' + opts.key, discretionary: true, duration: (opts.duration || 3600) + 500, show: () => shpToast(html, { ...opts, fromQueue: true }) });
      return;
    }
    if (opts.key) document.querySelectorAll(`.shp-toast[data-key="${opts.key}"]`).forEach(x => x.remove());
    const t = document.createElement('div');
    t.className = 'shp-toast';
    if (opts.key) t.dataset.key = opts.key;
    t.innerHTML = (opts.media || `<span class="shp-toast-ico">${opts.icon || I.check}</span>`)
      + `<span class="shp-toast-text">${html}</span>`
      + (opts.action ? `<button type="button">${opts.action}</button>` : '');
    if (opts.action && opts.onAction) t.querySelector('button').addEventListener('click', () => { opts.onAction(); close(); });
    $('shp-toasts').appendChild(t);
    const close = () => { t.classList.add('out'); setTimeout(() => t.remove(), 300); };
    setTimeout(close, opts.duration || 3600);
  }

  /* ============================================================
     8. NAVIGATION INTERNE (accueil / collection / fiche produit)
     ============================================================ */

  const shp = { view: 'home', coll: 'all', productId: null, q: '', brand: 'all', price: 'all', favOnly: false, sort: 'featured', mediaIdx: 0, size: null, qty: 1 };

  function shpScrollTop() {
    const top = shpSection.getBoundingClientRect().top + window.scrollY - 2;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  }
  function shpGo(view, extra, noScroll) {
    Object.assign(shp, extra || {});
    shp.view = view;
    shpRender();
    if (!noScroll) shpScrollTop();
  }
  function shpRender() {
    if (shp.view === 'product') shpRenderProduct();
    else if (shp.view === 'collection') shpRenderCollection();
    else shpRenderHome();
    document.querySelectorAll('[data-shp-coll]').forEach(a => {
      a.classList.toggle('on', (shp.view === 'collection' && a.dataset.shpColl === shp.coll) || (shp.view === 'home' && a.dataset.shpColl === 'all' && a.closest('#shp-mnav')));
    });
  }

  /* ---------- Carte produit ---------- */
  function shpCardHTML(p) {
    const fav = shpIsFav(p.id);
    return `
      <div class="shp-card" data-bq-open="${p.id}" data-shp-open="${p.id}">
        <div style="position:relative">
          ${p.badge ? `<span class="shp-card-badge"><span class="shp-badge ${shpBadgeClass(p.badge)}">${shpEsc(p.badge)}</span></span>` : ''}
          <button class="shp-fav ${fav ? 'on' : ''}" type="button" data-shp-fav="${p.id}" aria-label="Favori">${I.heart}</button>
          ${shpMedia(p)}
          ${shpIsOut(p) ? '' : `<button class="shp-quick" type="button" data-bq-add="${p.id}" data-shp-quick="${p.id}">${I.plus}<span>${p.tailles ? 'Choisir la ' + (p.choix || 'taille').toLowerCase() : 'Ajouter au panier'}</span></button>`}
        </div>
        <div class="shp-card-body">
          <div class="shp-card-vendor">${shpEsc(p.marque)}</div>
          <div class="shp-card-title">${shpEsc(p.nom)}</div>
          <div class="shp-rating">${shpStars(p.note)}<span>${p.avis.toLocaleString('fr-FR')}</span></div>
          <div class="shp-price">${shpFmt(p.prix)}</div>
          ${p.stockRestant ? `<div class="shp-low">Plus que ${p.stockRestant} en stock</div>` : ''}
        </div>
      </div>`;
  }

  /* ---------- Filtrage ---------- */
  function shpFiltered() {
    let list = BQ_PRODUCTS.filter(SHP_COLLECTIONS[shp.coll] ? SHP_COLLECTIONS[shp.coll].test : () => true);
    if (shp.q) {
      const q = shp.q.toLowerCase();
      list = list.filter(p => (p.nom + ' ' + p.marque + ' ' + p.courte + ' ' + p.cat).toLowerCase().includes(q));
    }
    if (shp.brand !== 'all') list = list.filter(p => p.marque === shp.brand);
    if (shp.price === 'lt10') list = list.filter(p => p.prix < 10);
    else if (shp.price === '10-30') list = list.filter(p => p.prix >= 10 && p.prix <= 30);
    else if (shp.price === 'gt30') list = list.filter(p => p.prix > 30);
    if (shp.favOnly) list = list.filter(p => shpIsFav(p.id));
    const s = shp.sort;
    if (s === 'asc') list.sort((a, b) => a.prix - b.prix);
    else if (s === 'desc') list.sort((a, b) => b.prix - a.prix);
    else if (s === 'rating') list.sort((a, b) => b.note - a.note || b.avis - a.avis);
    else if (s === 'az') list.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
    else if (s === 'best') list.sort((a, b) => b.avis - a.avis);
    return list;
  }
  function shpToolbarHTML(count) {
    const brands = [...new Set(BQ_PRODUCTS.map(p => p.marque))];
    const priceLabels = { lt10: 'Moins de 10 €', '10-30': '10 € – 30 €', gt30: 'Plus de 30 €' };
    const chips = [];
    if (shp.q) chips.push(['q', `« ${shpEsc(shp.q)} »`]);
    if (shp.brand !== 'all') chips.push(['brand', shpEsc(shp.brand)]);
    if (shp.price !== 'all') chips.push(['price', priceLabels[shp.price]]);
    if (shp.favOnly) chips.push(['fav', 'Mes favoris']);
    return `
      <div class="shp-toolbar">
        <span class="shp-toolbar-label">Filtrer :</span>
        <select class="shp-select" id="shp-f-brand"><option value="all">Marque</option>${brands.map(b => `<option value="${shpEsc(b)}" ${shp.brand === b ? 'selected' : ''}>${shpEsc(b)}</option>`).join('')}</select>
        <select class="shp-select" id="shp-f-price"><option value="all">Prix</option>${Object.entries(priceLabels).map(([k, l]) => `<option value="${k}" ${shp.price === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <button class="shp-pill ${shp.favOnly ? 'on' : ''}" type="button" id="shp-f-fav">${I.heart} Favoris</button>
        <span class="shp-toolbar-spacer"></span>
        <span class="shp-toolbar-label">Trier par :</span>
        <select class="shp-select" id="shp-f-sort">
          ${[['featured', 'En vedette'], ['best', 'Meilleures ventes'], ['rating', 'Mieux notés'], ['asc', 'Prix croissant'], ['desc', 'Prix décroissant'], ['az', 'Alphabétique']].map(([k, l]) => `<option value="${k}" ${shp.sort === k ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
        <span class="shp-count-line">${count} produit${count > 1 ? 's' : ''}</span>
      </div>
      ${chips.length ? `<div class="shp-active-filters">${chips.map(([k, l]) => `<button type="button" data-shp-unfilter="${k}">${l} ${I.x}</button>`).join('')}<button type="button" data-shp-unfilter="all" style="background:none;text-decoration:underline">Tout effacer</button></div>` : ''}`;
  }
  function shpGridHTML(list) {
    if (!list.length) return `<div class="shp-empty">${I.search}<b>Aucun produit trouvé</b>Essaie un autre filtre ou une autre recherche.</div>`;
    return `<div class="shp-grid">${list.map(shpCardHTML).join('')}</div>`;
  }
  function shpWireToolbar() {
    const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
    on('shp-f-brand', 'change', e => { shp.brand = e.target.value; shpRefreshGrid(); });
    on('shp-f-price', 'change', e => { shp.price = e.target.value; shpRefreshGrid(); });
    on('shp-f-sort', 'change', e => { shp.sort = e.target.value; shpRefreshGrid(); });
    on('shp-f-fav', 'click', () => { shp.favOnly = !shp.favOnly; shpRefreshGrid(); });
    shpView.querySelectorAll('[data-shp-unfilter]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.shpUnfilter;
      if (k === 'q' || k === 'all') { shp.q = ''; $('shp-search-input').value = ''; }
      if (k === 'brand' || k === 'all') shp.brand = 'all';
      if (k === 'price' || k === 'all') shp.price = 'all';
      if (k === 'fav' || k === 'all') shp.favOnly = false;
      shpRefreshGrid();
    }));
  }
  function shpRefreshGrid() {
    const zone = $('shp-grid-zone');
    if (!zone) { shpRender(); return; }
    const list = shpFiltered();
    zone.innerHTML = shpToolbarHTML(list.length) + shpGridHTML(list);
    shpWireToolbar();
  }

  /* ---------- Accueil ---------- */
  function shpRenderHome() {
    const heroIds = ['remili-doudoune', 'canco-pet', 'ferrero-rose'];
    const hero = heroIds.map(shpP).filter(Boolean);
    const collCards = [['new', 'inshape-whey'], ['best', 'canco-pet'], ['collab', 'remili-tshirt'], ['alim', 'carrefour-nuggets']];
    const reviews = [BQ_REVIEWS[0], BQ_REVIEWS[5], BQ_REVIEWS[13]];
    const list = shpFiltered();
    shpView.innerHTML = `
      <div class="shp-hero"><div class="shp-wrap">
        <div>
          <div class="shp-hero-kicker">Collection officielle · Automne</div>
          <h1>L'univers de Cannelle, livré chez toi.</h1>
          <p>Éditions limitées, collabs avec les plus grandes marques et grands classiques de la maison. Chaque colis est inspecté (et reniflé) par Cannelle en personne.</p>
          <div class="shp-hero-ctas">
            <button class="shp-btn" type="button" data-shp-coll="all" data-shp-scroll="1">Découvrir la collection ${I.arrow}</button>
            <button class="shp-btn ghost" type="button" data-shp-coll="collab">Voir les collabs</button>
          </div>
        </div>
        <div class="shp-hero-art">
          ${hero.map((p, i) => `<div class="shp-hero-card c${i + 1}" data-bq-open="${p.id}" data-shp-open="${p.id}">${shpMedia(p)}<div class="shp-hero-card-cap"><span>${shpEsc(p.nom)}</span><span>${shpFmt(p.prix)}</span></div></div>`).join('')}
          <div class="shp-hero-stamp">${I.truck} Suivi de colis en temps réel</div>
        </div>
      </div></div>

      <div class="shp-trust"><div class="shp-wrap">
        <div class="shp-trust-item">${I.truck}<div><b>Livraison offerte</b><span>dès ${BQ_FREE_SHIPPING} € d'achat</span></div></div>
        <div class="shp-trust-item">${I.box}<div><b>Suivi en temps réel</b><span>de l'atelier à ta porte</span></div></div>
        <div class="shp-trust-item">${I.lock}<div><b>Paiement sécurisé</b><span>carte ou Nuggets</span></div></div>
        <div class="shp-trust-item">${I.refresh}<div><b>Retours gratuits</b><span>sous 30 jours</span></div></div>
      </div></div>

      <div class="shp-section"><div class="shp-wrap">
        <div class="shp-section-head"><div><h2>Les collections</h2><p>Trouve vite ce que tu cherches.</p></div></div>
        <div class="shp-collections">
          ${collCards.map(([k, pid]) => { const c = SHP_COLLECTIONS[k]; const n = BQ_PRODUCTS.filter(c.test).length; return `<button class="shp-coll" type="button" data-shp-coll="${k}">${shpMedia(shpP(pid))}<span class="shp-coll-cap"><b>${c.title}</b><span>${n} produits ${I.arrow}</span></span></button>`; }).join('')}
        </div>
      </div></div>

      <div class="shp-section tight" id="shp-grid-anchor"><div class="shp-wrap">
        <div class="shp-section-head"><div><h2>Nos produits</h2><p>${BQ_PRODUCTS.length} produits, et pas un seul de trop.</p></div></div>
        <div id="shp-grid-zone">${shpToolbarHTML(list.length)}${shpGridHTML(list)}</div>
      </div></div>

      <div class="shp-section"><div class="shp-wrap">
        <div class="shp-band">
          <div class="shp-band-road"></div>
          <div><h3>Où en est ton colis ?</h3><p>Chaque commande est suivie en temps réel, de l'atelier de Canapé-sur-Seine jusqu'à ta porte. Retrouve le suivi dans ton profil, rubrique « Mes commandes ».</p></div>
          <button class="shp-btn light" type="button" data-shp-go="orders">${I.box} Suivre ma commande</button>
        </div>
      </div></div>

      <div class="shp-section" style="padding-top:0"><div class="shp-wrap">
        <div class="shp-section-head"><div><h2>Ils ont adoré</h2><p>4,8 / 5 sur plus de 12 000 avis vérifiés.</p></div></div>
        <div class="shp-reviews-row">${reviews.map(r => `<div class="shp-review-card">${shpStars(r.s)}<p>« ${shpEsc(r.t)} »</p><b>${shpEsc(r.n)}</b><span class="shp-verified">${I.checkCircle} Achat vérifié</span></div>`).join('')}</div>
      </div></div>
    `;
    shpWireToolbar();
  }

  /* ---------- Collection ---------- */
  function shpRenderCollection() {
    const c = SHP_COLLECTIONS[shp.coll] || SHP_COLLECTIONS.all;
    const list = shpFiltered();
    const title = shp.q ? `Résultats pour « ${shpEsc(shp.q)} »` : c.title;
    shpView.innerHTML = `
      <div class="shp-wrap">
        <div class="shp-crumbs"><a data-shp-home="1">Boutique</a><span>/</span><span>${shp.q ? 'Recherche' : c.title}</span></div>
        <div class="shp-section-head" style="margin:18px 0 26px"><div><h2 style="font-size:clamp(1.8rem,3.4vw,2.6rem)">${title}</h2><p>${shp.q ? '' : c.desc}</p></div></div>
        <div id="shp-grid-zone" style="padding-bottom:70px">${shpToolbarHTML(list.length)}${shpGridHTML(list)}</div>
      </div>`;
    shpWireToolbar();
  }

  /* ---------- Fiche produit ---------- */
  function shpReviewsFor(p) {
    if (p.avisPerso && p.avisPerso.length) return p.avisPerso.slice();
    const idx = BQ_PRODUCTS.indexOf(p);
    const out = [];
    for (let k = 0; k < 3; k++) out.push(BQ_REVIEWS[(idx * 3 + k * 5) % BQ_REVIEWS.length]);
    return out;
  }
  function shpDist(note) {
    // Répartition des étoiles cohérente avec la note moyenne
    const five = Math.min(96, Math.max(55, Math.round((note - 3.9) * 80 + 10)));
    const four = Math.max(3, Math.round((100 - five) * 0.72));
    const three = Math.max(1, Math.round((100 - five - four) * 0.6));
    const two = Math.max(0, Math.round((100 - five - four - three) * 0.6));
    return [five, four, three, two, Math.max(0, 100 - five - four - three - two)];
  }
  function shpEtaRange(express) {
    const now = new Date();
    const add = (h) => new Date(now.getTime() + h * SHP_H);
    const f = (d) => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '');
    return `${f(new Date(shpAddBD(now.getTime(), SHP_REEL_MIN)))} et le ${f(new Date(shpAddBD(now.getTime(), SHP_REEL_MAX)))}`;
  }
  function shpRenderProduct() {
    const p = shpP(shp.productId);
    if (!p) { shpGo('home'); return; }
    const reviews = shpReviewsFor(p);
    const mine = shpMyReviews()[p.id];
    const rec = shpReceivedInfo(p.id);
    const dist = shpDist(p.note);
    const collKey = p.cat === 'Alimentaire' ? 'alim' : 'acc';
    const related = BQ_PRODUCTS.filter(x => x.id !== p.id && (x.marque === p.marque || x.cat === p.cat))
      .sort((a, b) => (b.marque === p.marque) - (a.marque === p.marque) || b.avis - a.avis).slice(0, 4);
    const out = shpIsOut(p);
    const views = [
      { label: 'Vue principale', style: '' },
      { label: 'Détail', style: 'transform:scale(1.75);transform-origin:50% 38%' },
      { label: 'Détail 2', style: 'transform:scale(1.9);transform-origin:40% 72%' }
    ];
    const mv = views[shp.mediaIdx] || views[0];
    const totalReviews = p.avis + (mine ? 1 : 0);
    shpView.innerHTML = `
      <div class="shp-wrap">
        <div class="shp-crumbs"><a data-shp-home="1">Boutique</a><span>/</span><a data-shp-coll="${collKey}">${SHP_COLLECTIONS[collKey].title}</a><span>/</span><span>${shpEsc(p.nom)}</span></div>
        <div class="shp-pdp">
          <div class="shp-gallery">
            <div class="shp-thumbs">${views.map((v, i) => `<button class="shp-thumb ${i === shp.mediaIdx ? 'on' : ''}" type="button" data-shp-media="${i}" aria-label="${v.label}">${shpMedia(p, '', v.style)}</button>`).join('')}</div>
            <div class="shp-main-media" id="shp-main-media" style="position:relative">
              ${p.badge ? `<span class="shp-card-badge"><span class="shp-badge ${shpBadgeClass(p.badge)}">${shpEsc(p.badge)}</span></span>` : ''}
              ${shpMedia(shpPV(p, shp.size), '', mv.style)}
              <span class="shp-zoom-hint">${I.zoom} Agrandir</span>
            </div>
          </div>
          <div class="shp-info">
            <div class="shp-info-vendor">${shpEsc(shpVendor(p))}</div>
            <h1>${shpEsc(p.nom)}</h1>
            <div class="shp-rating" id="shp-goto-reviews">${shpStars(p.note)}<span>${String(p.note).replace('.', ',')} · ${totalReviews.toLocaleString('fr-FR')} avis</span></div>
            <div class="shp-info-price">${shpFmt(p.prix)}</div>
            <div class="shp-info-tax">Taxes incluses. <a data-shp-go="shipping">Frais d'expédition</a> calculés lors du paiement.</div>
            <div class="shp-split">ou <b>${shpNum(p.prix * SHP_NUGGETS_RATE)} Nuggets</b> avec ton solde Cannelle ${I.nugget.replace('<svg', '<svg style="width:15px;height:15px"')}</div>
            ${rec.received ? `<div class="shp-owned">${I.checkCircle}<span>Tu as reçu cet article (commande #${rec.received.number}). ${mine ? 'Merci pour ton avis !' : 'Qu\'en as-tu pensé ?'}</span></div>`
              : rec.pending ? `<div class="shp-owned pending">${I.truck}<span>Déjà commandé : ${shpStatusInfo(rec.pending).label.toLowerCase()} · ${shpEtaText(rec.pending).toLowerCase()}.</span></div>` : ''}
            ${p.tailles ? `
              <div class="shp-opt-label">${shpEsc(p.choix || 'Taille')} : <b id="shp-size-label">${shp.size ? shpEsc(shp.size) : 'choisis ta ' + shpEsc((p.choix || 'taille').toLowerCase())}</b></div>
              <div class="shp-sizes">${p.tailles.map(t => `<button class="shp-size ${shp.size === t ? 'on' : ''}" type="button" data-shp-size="${shpEsc(t)}">${shpEsc(t)}</button>`).join('')}</div>
              <div class="shp-size-err" id="shp-size-err"></div>` : ''}
            ${out ? `<button class="shp-btn block" type="button" disabled>Épuisé</button>` : `
              <div class="shp-opt-label">Quantité</div>
              <div class="shp-buy">
                <div class="shp-qty"><button type="button" id="shp-pq-minus" aria-label="Moins">−</button><span id="shp-pq">${shp.qty}</span><button type="button" id="shp-pq-plus" aria-label="Plus">+</button></div>
                <button class="shp-btn ghost block" type="button" id="bq-pm-add">Ajouter au panier</button>
              </div>
              <button class="shp-btn block shp-buy-now" type="button" id="shp-buy-now">Acheter maintenant</button>`}
            <div class="shp-stock ${p.stockRestant ? 'low' : ''}"><i></i>${p.stockRestant ? `Stock faible : plus que ${p.stockRestant} exemplaires` : 'En stock, prêt à être expédié'}</div>
            <div class="shp-eta">${I.truck}<span>Commande aujourd'hui, reçue entre le <b>${shpEtaRange(false)}</b> (livraison à domicile en Belgique).</span></div>
            <details class="shp-acc" open><summary><span>Description</span><span class="chev">${I.down}</span></summary><div class="shp-acc-body"><p style="margin-bottom:10px"><b>${shpEsc(p.courte)}</b></p>${shpEsc(p.longue || p.courte)}</div></details>
            <details class="shp-acc"><summary><span>${I.box} Détails du produit</span><span class="chev">${I.down}</span></summary><div class="shp-acc-body">Marque : ${shpEsc(p.marque)}<br>Catégorie : ${shpEsc(p.cat)}<br>Référence : CAN-${p.id.toUpperCase().replace(/-/g, '').slice(0, 10)}<br>${p.tailles ? 'Tailles : ' + p.tailles.join(', ') + '<br>' : ''}Certifié authentique par Cannelle (empreinte de patte à l'appui).</div></details>
            <details class="shp-acc"><summary><span>${I.truck} Livraison & retours</span><span class="chev">${I.down}</span></summary><div class="shp-acc-body">Standard Cannelle Express (2-3 jours) : offerte dès ${BQ_FREE_SHIPPING} €, sinon ${shpFmt(BQ_SHIPPING)}.<br>Express Zoomies (24 h) : ${shpFmt(SHP_EXPRESS_PRICE)}.<br>Chaque colis est suivi en temps réel dans ton profil, rubrique « Mes commandes ». Retours gratuits sous 30 jours (sauf Pet de Cannelle ouvert, pour des raisons évidentes).</div></details>
            <details class="shp-acc"><summary><span>${I.lock} Garantie Cannelle</span><span class="chev">${I.down}</span></summary><div class="shp-acc-body">Si Cannelle n'aurait pas approuvé ce produit, il ne serait pas en boutique. Satisfaite ou réconfortée par un câlin.</div></details>
            <div class="shp-share">
              <button type="button" id="shp-pdp-fav" class="${shpIsFav(p.id) ? 'on' : ''}">${I.heart}<span>${shpIsFav(p.id) ? 'Dans tes favoris' : 'Ajouter aux favoris'}</span></button>
              <button type="button" id="shp-pdp-share">${I.link}<span>Copier le lien</span></button>
            </div>
          </div>
        </div>

        <div class="shp-rv" id="shp-reviews">
          <div>
            <h2 style="font-size:1.5rem;margin-bottom:18px">Avis clients</h2>
            <div class="shp-rv-score">${String(p.note).replace('.', ',')}</div>
            ${shpStars(p.note)}
            <div class="shp-rv-total">Basé sur ${totalReviews.toLocaleString('fr-FR')} avis</div>
            ${dist.map((pct, i) => `<div class="shp-rv-bar"><span>${5 - i} ★</span><div><i style="width:${pct}%"></i></div><span>${pct} %</span></div>`).join('')}
            <div style="margin-top:18px">
              ${rec.received ? `<button class="shp-btn ${mine ? 'ghost' : ''} block" type="button" id="shp-write-review">${mine ? 'Modifier mon avis' : 'Écrire un avis'}</button>`
                : `<p class="shp-rv-note">Seuls les clients qui ont reçu cet article peuvent laisser un avis. Commande-le, et une fois ton colis livré et ouvert, tu pourras donner ton avis ici.</p>`}
            </div>
          </div>
          <div class="shp-rv-list">
            ${mine ? `<div class="shp-rv-item mine"><div class="shp-rv-item-head"><span class="shp-rv-avatar">${shpEsc(shpMyName().charAt(0).toUpperCase())}</span><b>${shpEsc(mine.name || shpMyName())}</b><span class="shp-verified">${I.checkCircle} Achat vérifié</span><span class="shp-rv-date">${shpDateFR(mine.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>${shpStars(mine.s)}<p style="margin-top:6px">${shpEsc(mine.t)}</p></div>` : ''}
            ${reviews.map((r, i) => `<div class="shp-rv-item"><div class="shp-rv-item-head"><span class="shp-rv-avatar">${shpEsc(r.n.charAt(0))}</span><b>${shpEsc(r.n)}</b><span class="shp-verified">${I.checkCircle} Achat vérifié</span><span class="shp-rv-date">il y a ${[3, 9, 17, 26, 41][i % 5]} jours</span></div>${shpStars(r.s)}<p style="margin-top:6px">${shpEsc(r.t)}</p></div>`).join('')}
          </div>
        </div>

        <div class="shp-section"><div class="shp-section-head"><div><h2>Tu aimeras aussi</h2></div></div><div class="shp-grid">${related.map(shpCardHTML).join('')}</div></div>
      </div>`;

    // Galerie : miniatures, zoom au survol, plein écran
    shpView.querySelectorAll('[data-shp-media]').forEach(b => b.addEventListener('click', () => { shp.mediaIdx = +b.dataset.shpMedia; shpRenderProduct(); }));
    const mm = $('shp-main-media');
    const img = mm.querySelector('img');
    if (img && !shp.mediaIdx) {
      mm.addEventListener('mousemove', e => {
        const r = mm.getBoundingClientRect();
        img.style.transformOrigin = `${((e.clientX - r.left) / r.width * 100).toFixed(1)}% ${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`;
        img.style.transform = 'scale(1.8)';
      });
      mm.addEventListener('mouseleave', () => { img.style.transform = ''; });
    }
    mm.addEventListener('click', () => {
      $('shp-lightbox-img').src = BQ_IMG_DIR + shpPV(p, shp.size).img;
      $('shp-lightbox-img').alt = p.nom;
      $('shp-lightbox').classList.add('on');
    });
    $('shp-goto-reviews').addEventListener('click', () => $('shp-reviews').scrollIntoView({ behavior: 'smooth' }));
    shpView.querySelectorAll('[data-shp-size]').forEach(b => b.addEventListener('click', () => {
      shp.size = b.dataset.shpSize;
      shpView.querySelectorAll('[data-shp-size]').forEach(x => x.classList.toggle('on', x === b));
      $('shp-size-label').textContent = shp.size;
      const err = $('shp-size-err'); if (err) err.textContent = '';
      // Change la photo du produit selon la saveur choisie
      const vi = p.imgVariantes && p.imgVariantes[shp.size];
      if (vi) shpView.querySelectorAll('.shp-media img').forEach(im => { im.src = BQ_IMG_DIR + vi; });
    }));
    const needSize = () => {
      if (p.tailles && !shp.size) { $('shp-size-err').textContent = 'Choisis une ' + (p.choix || 'taille').toLowerCase() + ' pour continuer.'; return true; }
      return false;
    };
    if (!out) {
      $('shp-pq-minus').addEventListener('click', () => { shp.qty = Math.max(1, shp.qty - 1); $('shp-pq').textContent = shp.qty; });
      $('shp-pq-plus').addEventListener('click', () => { shp.qty = Math.min(9, shp.qty + 1); $('shp-pq').textContent = shp.qty; });
      $('bq-pm-add').addEventListener('click', () => { if (needSize()) return; shpAddToCart(p.id, shp.size, shp.qty, true); });
      $('shp-buy-now').addEventListener('click', () => { if (needSize()) return; shpAddToCart(p.id, shp.size, shp.qty, false); shpOpenCheckout(); });
    }
    $('shp-pdp-fav').addEventListener('click', () => { shpToggleFav(p.id); shpRenderProduct(); });
    $('shp-pdp-share').addEventListener('click', () => {
      const url = location.href.split('#')[0] + '#boutique/' + p.id;
      if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
      shpToast('Lien du produit copié', { icon: I.link });
    });
    const wr = $('shp-write-review');
    if (wr) wr.addEventListener('click', () => shpOpenReview(p.id));
  }

  function shpOpenProduct(id) {
    const p = shpP(id);
    if (!p) return;
    if (typeof navigateTo === 'function' && !shpSection.classList.contains('active')) navigateTo('boutique');
    shpGo('product', { productId: id, mediaIdx: 0, size: null, qty: 1 });
  }

  /* ============================================================
     9. PANIER (tiroir)
     ============================================================ */

  function shpAddToCart(id, taille, qty, openDrawer) {
    const p = shpP(id);
    if (!p || shpIsOut(p)) return;
    const key = id + '|' + (taille || '');
    const ex = shpCart.find(it => it.key === key);
    if (ex) ex.qty = Math.min(9, ex.qty + qty);
    else shpCart.push({ key, id, taille: taille || null, qty: Math.min(9, qty) });
    shpSaveCart();
    shpRefreshHeader();
    const b = $('shp-btn-cart');
    b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    if (openDrawer) shpOpenDrawer();
    else if (openDrawer === undefined) {
      shpToast(`<b>${shpEsc(p.nom)}</b><small>${id === 'canco-pet' ? 'Ajouté au panier. Aucun remboursement après ouverture.' : 'Ajouté au panier'}</small>`, { media: shpMedia(p), action: 'Voir', onAction: shpOpenDrawer });
    }
  }
  function shpSetQty(key, d) {
    const it = shpCart.find(x => x.key === key);
    if (!it) return;
    it.qty += d;
    if (it.qty <= 0) shpCart = shpCart.filter(x => x.key !== key); else it.qty = Math.min(9, it.qty);
    shpSaveCart(); shpRefreshHeader(); shpRenderDrawer();
  }
  function shpOpenDrawer() { shpRenderDrawer(); $('shp-drawer').classList.add('on'); $('shp-shade').classList.add('on'); }
  function shpCloseDrawer() { $('shp-drawer').classList.remove('on'); $('shp-shade').classList.remove('on'); }
  function shpRenderDrawer() {
    const d = $('shp-drawer');
    const count = shpCartCount();
    const sub = shpCartSubtotal();
    const head = `<div class="shp-drawer-head"><h2>Panier${count ? ` <span style="font-weight:500;color:var(--mute)">(${count})</span>` : ''}</h2><button class="shp-x" type="button" id="shp-drawer-close" aria-label="Fermer">${I.x}</button></div>`;
    if (!count) {
      d.innerHTML = head + `<div class="shp-drawer-empty">${I.bag}<b>Ton panier est vide</b><span style="color:var(--mute);font-size:.9rem">Cannelle a pourtant plein d'idées pour toi.</span><button class="shp-btn" type="button" id="shp-drawer-shop">Continuer mes achats</button></div>`;
      $('shp-drawer-close').addEventListener('click', shpCloseDrawer);
      $('shp-drawer-shop').addEventListener('click', () => { shpCloseDrawer(); if (typeof navigateTo === 'function') navigateTo('boutique'); shpGo('collection', { coll: 'all' }); });
      return;
    }
    const left = BQ_FREE_SHIPPING - sub;
    const pct = Math.min(100, sub / BQ_FREE_SHIPPING * 100);
    const inCart = new Set(shpCart.map(it => it.id));
    const upsell = BQ_PRODUCTS.filter(p => !inCart.has(p.id) && !p.tailles && !shpIsOut(p) && p.prix < 16).sort((a, b) => b.avis - a.avis).slice(0, 2);
    d.innerHTML = head + `
      <div class="shp-ship-meter">${left > 0 ? `Plus que <b>${shpFmt(left)}</b> pour profiter de la livraison offerte.` : `<b>Bravo !</b> La livraison standard est offerte.`}<div class="shp-meter"><i style="width:${pct}%"></i></div></div>
      <div class="shp-drawer-items">
        ${shpCart.map(it => { const p = shpP(it.id); return `
          <div class="shp-line">
            <div data-shp-open="${p.id}" data-bq-open="${p.id}" style="cursor:pointer">${shpMedia(shpPV(p, it.taille))}</div>
            <div>
              <div class="shp-line-title" data-shp-open="${p.id}" data-bq-open="${p.id}">${shpEsc(p.nom)}</div>
              <div class="shp-line-meta">${shpEsc(p.marque)}${it.taille ? ' · ' + shpEsc(p.choix || 'Taille') + ' ' + shpEsc(it.taille) : ''} · ${shpFmt(p.prix)}</div>
              <div class="shp-qty sm"><button type="button" data-shp-q="${shpEsc(it.key)}" data-d="-1">−</button><span>${it.qty}</span><button type="button" data-shp-q="${shpEsc(it.key)}" data-d="1">+</button></div>
            </div>
            <div><div class="shp-line-price">${shpFmt(p.prix * it.qty)}</div><button class="shp-line-rm" type="button" data-shp-rm="${shpEsc(it.key)}" aria-label="Retirer">${I.trash}</button></div>
          </div>`; }).join('')}
        ${upsell.length ? `<div class="shp-upsell"><div class="shp-upsell-title">Complète ta commande</div>${upsell.map(p => `
          <div class="shp-upsell-item">${shpMedia(p)}<div><b>${shpEsc(p.nom)}</b><span>${shpFmt(p.prix)}</span></div><button type="button" data-bq-add="${p.id}" data-shp-upsell="${p.id}">Ajouter</button></div>`).join('')}</div>` : ''}
      </div>
      <div class="shp-drawer-foot">
        <details class="shp-note-toggle"><summary>Ajouter une note à la commande</summary><textarea id="shp-cart-note" placeholder="Un mot pour Cannelle ? (instructions de livraison, message cadeau…)">${shpEsc(shpCartNote)}</textarea></details>
        <div class="shp-subtotal"><span>Sous-total</span><span>${shpFmt(sub)}</span></div>
        <div class="shp-foot-note">Taxes incluses. Frais d'expédition et codes promo calculés au paiement.</div>
        <button class="shp-btn block" type="button" id="shp-to-checkout">${I.lock} Paiement · ${shpFmt(sub)}</button>
      </div>`;
    $('shp-drawer-close').addEventListener('click', shpCloseDrawer);
    d.querySelectorAll('[data-shp-q]').forEach(b => b.addEventListener('click', () => shpSetQty(b.dataset.shpQ, +b.dataset.d)));
    d.querySelectorAll('[data-shp-rm]').forEach(b => b.addEventListener('click', () => shpSetQty(b.dataset.shpRm, -99)));
    d.querySelectorAll('[data-shp-upsell]').forEach(b => b.addEventListener('click', () => { shpAddToCart(b.dataset.shpUpsell, null, 1, false); shpRenderDrawer(); }));
    d.querySelectorAll('[data-shp-open]').forEach(b => b.addEventListener('click', () => { shpCloseDrawer(); shpOpenProduct(b.dataset.shpOpen); }));
    const note = $('shp-cart-note');
    note.addEventListener('input', () => { shpCartNote = note.value; });
    $('shp-to-checkout').addEventListener('click', shpOpenCheckout);
  }
  $('shp-shade').addEventListener('click', shpCloseDrawer);

  function shpRefreshHeader() {
    const c = shpCartCount();
    const cc = $('shp-cart-count');
    cc.textContent = c; cc.style.display = c ? '' : 'none';
    const f = shpFavs.length;
    const fc = $('shp-fav-count');
    fc.textContent = f; fc.style.display = f ? '' : 'none';
    $('shp-orders-dot').style.display = shpAttentionCount() ? '' : 'none';
    try { window.dispatchEvent(new Event('cannelle-orders-changed')); } catch (e) { /* silencieux */ }
  }

  /* ============================================================
     10. CHECKOUT (une seule page, comme Shopify)
     La carte bancaire est toujours refusée (achats fictifs), seul
     le paiement en Nuggets finalise la commande — comme avant.
     ============================================================ */

  const co = { ship: 'standard', pay: 'nuggets', promo: 0, promoCode: null, news: true, msg: '', mobOpen: false };

  function shpTotals() {
    const subtotal = shpCartSubtotal();
    const remise = Math.round(subtotal * co.promo * 100) / 100;
    const after = subtotal - remise;
    const shipping = co.ship === 'express' ? SHP_EXPRESS_PRICE : (after >= BQ_FREE_SHIPPING ? 0 : BQ_SHIPPING);
    const total = Math.round((after + shipping) * 100) / 100;
    return { subtotal, remise, shipping, total, nuggets: Math.round(total * SHP_NUGGETS_RATE), tva: total / 6 };
  }

  function shpSummaryHTML() {
    const t = shpTotals();
    return `
      ${shpCart.map(it => { const p = shpP(it.id); return `
        <div class="shp-sum-line"><div class="shp-sum-thumb">${shpMedia(shpPV(p, it.taille))}<em>${it.qty}</em></div><div><b>${shpEsc(p.nom)}</b><small>${shpEsc(p.marque)}${it.taille ? ' · ' + shpEsc(it.taille) : ''}</small></div><span>${shpFmt(p.prix * it.qty)}</span></div>`; }).join('')}
      <div class="shp-disc">
        <div class="shp-f"><input id="shp-co-promo" placeholder=" " value="${shpEsc(co.promoCode || '')}" autocomplete="off"><label>Code de réduction</label></div>
        <button type="button" id="shp-co-promo-btn">Appliquer</button>
      </div>
      <div class="shp-disc-msg ${co.msg.startsWith('!') ? 'ko' : 'ok'}" id="shp-co-promo-msg">${shpEsc(co.msg.replace(/^!/, ''))}</div>
      ${co.promoCode ? `<div class="shp-tag">${I.gift} ${shpEsc(co.promoCode)} <button type="button" id="shp-co-promo-rm" aria-label="Retirer">${I.x}</button></div>` : ''}
      <div class="shp-tot"><span>Sous-total · ${shpCartCount()} article${shpCartCount() > 1 ? 's' : ''}</span><span>${shpFmt(t.subtotal)}</span></div>
      ${t.remise ? `<div class="shp-tot disc"><span>Réduction (${shpEsc(co.promoCode)})</span><span>−${shpFmt(t.remise)}</span></div>` : ''}
      <div class="shp-tot"><span>Expédition · ${co.ship === 'express' ? 'Express Zoomies' : 'Standard'}</span><span>${t.shipping ? shpFmt(t.shipping) : 'Offerte'}</span></div>
      <div class="shp-tot grand"><span>Total</span><span><small>EUR</small>${shpFmt(t.total)}</span></div>
      <div class="shp-tot-tax">Dont ${shpFmt(t.tva)} de TVA · soit <b>${shpNum(t.nuggets)} Nuggets</b></div>`;
  }

  function shpOpenCheckout() {
    if (!shpCart.length) return;
    shpCloseDrawer();
    co.msg = '';
    $('bq-checkout-overlay').classList.add('on');
    $('bq-checkout-overlay').scrollTop = 0;
    document.body.style.overflow = 'hidden';
    shpRenderCheckout();
  }
  function shpCloseCheckout() {
    $('bq-checkout-overlay').classList.remove('on');
    document.body.style.overflow = '';
  }

  function shpRenderCheckout(keep) {
    const cust = keep || shpLoad(SHP_CUSTOMER_KEY, {}) || {};
    const t = shpTotals();
    const bal = shpNuggets();
    const std = shpCartSubtotal() * (1 - co.promo) >= BQ_FREE_SHIPPING ? 'Offerte' : shpFmt(BQ_SHIPPING);
    const f = (id, label, val, cls, attrs) => `<div class="shp-f ${cls || ''}" id="shp-fw-${id}"><input id="shp-co-${id}" placeholder=" " value="${shpEsc(val || '')}" ${attrs || ''}><label>${label}</label><div class="shp-f-err" id="shp-fe-${id}"></div></div>`;
    $('bq-checkout-modal').innerHTML = `
      <div class="shp-ov-top"><div class="shp-wrap">
        <a class="shp-logo" id="shp-co-logo">${I.paw}<span class="shp-logo-name">Cannelle <i>&amp;</i> Co</span></a>
        <button class="shp-icon-btn" type="button" id="shp-co-cart" aria-label="Retour au panier">${I.bag}</button>
      </div></div>
      <div class="shp-mob-sum ${co.mobOpen ? 'open' : ''}" id="shp-mob-sum">
        <button type="button" id="shp-mob-sum-btn"><span>${I.bag} ${co.mobOpen ? 'Masquer' : 'Afficher'} le récapitulatif ${I.down}</span><b>${shpFmt(t.total)}</b></button>
        <div>${shpSummaryHTML()}</div>
      </div>
      <div class="shp-co">
        <div class="shp-co-main"><div class="shp-co-inner">
          <div class="shp-express-label">Paiement express</div>
          <div class="shp-express">
            <button type="button" class="shp-xp-shop" data-shp-xp="Shop Pay">shop</button>
            <button type="button" class="shp-xp-pp" data-shp-xp="PayPal">Pay<i>Pal</i></button>
            <button type="button" class="shp-xp-gp" data-shp-xp="Google Pay">G Pay</button>
          </div>
          <div class="shp-express-err" id="shp-xp-err"></div>
          <div class="shp-or">OU</div>

          <h2>Contact</h2>
          <div class="shp-fields">${f('email', 'E-mail', cust.email, 'full', 'type="email" autocomplete="email"')}</div>
          <label class="shp-check"><input type="checkbox" id="shp-co-news" ${co.news ? 'checked' : ''}> M'envoyer les nouveautés et offres par e-mail</label>

          <h2>Livraison</h2>
          <div class="shp-fields">
            <div class="shp-f full"><select id="shp-co-pays"><option ${cust.pays === 'Belgique' || !cust.pays ? 'selected' : ''}>Belgique</option><option ${cust.pays === 'France' ? 'selected' : ''}>France</option><option ${cust.pays === 'Suisse' ? 'selected' : ''}>Suisse</option><option ${cust.pays === 'Luxembourg' ? 'selected' : ''}>Luxembourg</option></select><label>Pays / région</label></div>
            ${f('prenom', 'Prénom', cust.prenom, '', 'autocomplete="given-name"')}
            ${f('nom', 'Nom', cust.nom, '', 'autocomplete="family-name"')}
            ${f('adresse', 'Adresse', cust.adresse, 'full', 'autocomplete="street-address"')}
            ${f('apt', 'Appartement, suite, etc. (facultatif)', cust.apt, 'full')}
            ${f('cp', 'Code postal', cust.cp, '', 'inputmode="numeric" autocomplete="postal-code"')}
            ${f('ville', 'Ville', cust.ville, '', 'autocomplete="address-level2"')}
            ${f('tel', 'Téléphone (facultatif)', cust.tel, 'full', 'type="tel" autocomplete="tel"')}
          </div>

          <h2>Mode d'expédition</h2>
          <div class="shp-radios">
            <label class="shp-radio ${co.ship === 'standard' ? 'on' : ''}"><input type="radio" name="shp-ship" value="standard" ${co.ship === 'standard' ? 'checked' : ''}><span class="shp-radio-main">Standard · livraison à domicile<small>6 à 9 jours ouvrés vers la Belgique, suivi dans ton profil</small></span><span class="shp-radio-price">${std}</span></label>
            <label class="shp-radio" style="opacity:.5;cursor:not-allowed"><input type="radio" name="shp-ship" value="express" disabled><span class="shp-radio-main">Express Zoomies<small>Indisponible vers la Belgique pour le moment (Cannelle n’a pas son passeport)</small></span><span class="shp-radio-price">${shpFmt(SHP_EXPRESS_PRICE)}</span></label>
          </div>

          <h2>Paiement</h2>
          <div class="shp-secure">${I.lock} Toutes les transactions sont sécurisées et chiffrées.</div>
          <div class="shp-radios">
            <label class="shp-radio ${co.pay === 'card' ? 'on' : ''}"><input type="radio" name="shp-pay" value="card" ${co.pay === 'card' ? 'checked' : ''}><span class="shp-radio-main">Carte bancaire</span><span class="shp-radio-logos"><span>VISA</span><span>MC</span><span>CB</span></span></label>
            ${co.pay === 'card' ? `<div class="shp-pay-panel"><div class="shp-fields">
              ${f('cc', 'Numéro de carte', '', 'full', 'inputmode="numeric" autocomplete="cc-number" maxlength="19"')}
              ${f('exp', "Date d'expiration (MM / AA)", '', '', 'inputmode="numeric" autocomplete="cc-exp" maxlength="5"')}
              ${f('cvc', 'Code de sécurité', '', '', 'inputmode="numeric" autocomplete="cc-csc" maxlength="4"')}
              ${f('holder', 'Nom du titulaire', '', 'full', 'autocomplete="cc-name"')}
            </div></div>` : ''}
            <label class="shp-radio ${co.pay === 'nuggets' ? 'on' : ''}"><input type="radio" name="shp-pay" value="nuggets" ${co.pay === 'nuggets' ? 'checked' : ''}><span class="shp-radio-main">Nuggets Cannelle<small>Ton solde : ${shpNum(bal)} Nuggets</small></span><span class="shp-radio-logos">${I.nugget}</span></label>
            ${co.pay === 'nuggets' ? `<div class="shp-pay-panel">
              <div class="shp-nug-row"><span>Total à payer</span><b>${shpNum(t.nuggets)} Nuggets</b></div>
              <div class="shp-nug-row ${bal < t.nuggets ? 'short' : ''}"><span>Solde après paiement</span><b>${bal >= t.nuggets ? shpNum(bal - t.nuggets) + ' Nuggets' : 'Il manque ' + shpNum(t.nuggets - bal) + ' Nuggets'}</b></div>
              ${bal < t.nuggets ? `<p style="margin-top:8px">Gagne des Nuggets avec le quiz, les défis, les mini-jeux ou le tirage, puis reviens finaliser ta commande : ton panier t'attend.</p>` : ''}
            </div>` : ''}
          </div>
          <div id="shp-co-declined"></div>
          <button class="shp-btn block shp-pay-now" type="button" id="shp-co-pay">${co.pay === 'nuggets' ? `Payer ${shpNum(t.nuggets)} Nuggets` : 'Payer maintenant'}</button>
          <div class="shp-co-legal"><span>Politique de remboursement</span><span>Expédition</span><span>Confidentialité</span><span>Conditions d'utilisation</span></div>
        </div></div>
        <div class="shp-co-side"><div class="shp-co-side-inner" id="shp-co-summary">${shpSummaryHTML()}</div></div>
      </div>`;
    shpWireCheckout();
  }

  function shpReadCustomer() {
    const v = (id) => { const el = $('shp-co-' + id); return el ? el.value.trim() : ''; };
    return { email: v('email'), pays: $('shp-co-pays') ? $('shp-co-pays').value : 'Belgique', prenom: v('prenom'), nom: v('nom'), adresse: v('adresse'), apt: v('apt'), cp: v('cp'), ville: v('ville'), tel: v('tel') };
  }
  function shpFieldError(id, msg) {
    const w = $('shp-fw-' + id), e = $('shp-fe-' + id);
    if (!w) return;
    w.classList.toggle('bad', !!msg);
    if (e) e.textContent = msg || '';
  }

  function shpWireCheckout() {
    const rerender = () => shpRenderCheckout(shpReadCustomer());
    $('shp-co-logo').addEventListener('click', shpCloseCheckout);
    $('shp-co-cart').addEventListener('click', () => { shpCloseCheckout(); shpOpenDrawer(); });
    $('shp-mob-sum-btn').addEventListener('click', () => { co.mobOpen = !co.mobOpen; rerender(); });
    document.querySelectorAll('[data-shp-xp]').forEach(b => b.addEventListener('click', () => {
      $('shp-xp-err').textContent = `${b.dataset.shpXp} n'est pas disponible sur cette boutique. Tu peux payer avec tes Nuggets plus bas.`;
    }));
    $('shp-co-news').addEventListener('change', e => { co.news = e.target.checked; });
    document.querySelectorAll('input[name="shp-ship"]').forEach(r => r.addEventListener('change', () => { co.ship = r.value; rerender(); }));
    document.querySelectorAll('input[name="shp-pay"]').forEach(r => r.addEventListener('change', () => { co.pay = r.value; rerender(); }));

    // Code promo (les deux récapitulatifs : bureau et mobile)
    document.querySelectorAll('#shp-co-promo-btn').forEach(btn => btn.addEventListener('click', () => {
      const input = btn.parentElement.querySelector('input');
      const code = (input.value || '').trim().toUpperCase();
      if (!code) return;
      // CANNELLE-100 : le code gagné au morpion contre Cannelle, valable une seule commande.
      const won100 = code === 'CANNELLE-100' && (() => { try { return localStorage.getItem('cannelleCode100') === 'gagne'; } catch (_) { return false; } })();
      if (code === 'CANNELLE-100' && !won100) { co.msg = (() => { try { return localStorage.getItem('cannelleCode100') === 'utilise'; } catch (_) { return false; } })() ? '!Ce code a déjà été utilisé.' : '!Ce code de réduction n\'est pas valide.'; }
      else if (won100) { co.promo = 1; co.promoCode = code; co.msg = 'Code CANNELLE-100 appliqué : −100 % sur tes articles !'; }
      else if (BQ_PROMOS[code]) { co.promo = BQ_PROMOS[code]; co.promoCode = code; co.msg = `Code ${code} appliqué : −${Math.round(BQ_PROMOS[code] * 100)} %`; }
      else if (code !== 'CANNELLE-100') { co.msg = '!Ce code de réduction n\'est pas valide.'; }
      rerender();
    }));
    document.querySelectorAll('#shp-co-promo-rm').forEach(btn => btn.addEventListener('click', () => { co.promo = 0; co.promoCode = null; co.msg = ''; rerender(); }));

    // Mise en forme de la carte
    const cc = $('shp-co-cc');
    if (cc) {
      cc.addEventListener('input', () => { cc.value = cc.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim(); });
      const exp = $('shp-co-exp');
      exp.addEventListener('input', () => { const d = exp.value.replace(/\D/g, '').slice(0, 4); exp.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; });
      const cvc = $('shp-co-cvc');
      cvc.addEventListener('input', () => { cvc.value = cvc.value.replace(/\D/g, '').slice(0, 4); });
    }

    $('shp-co-pay').addEventListener('click', () => {
      const c = shpReadCustomer();
      let ok = true;
      const req = [['email', 'Saisis une adresse e-mail'], ['prenom', 'Saisis un prénom'], ['nom', 'Saisis un nom'], ['adresse', 'Saisis une adresse'], ['cp', 'Saisis un code postal'], ['ville', 'Saisis une ville']];
      req.forEach(([k, msg]) => {
        let m = c[k] ? '' : msg;
        if (k === 'email' && c.email && !/.+@.+\..+/.test(c.email)) m = 'Saisis une adresse e-mail valide';
        if (k === 'cp' && c.cp && !/^\d{4,5}$/.test(c.cp)) m = 'Saisis un code postal valide';
        shpFieldError(k, m);
        if (m) ok = false;
      });
      if (co.pay === 'card') {
        const v = (id) => ($('shp-co-' + id).value || '').trim();
        const cardChecks = [['cc', v('cc').replace(/\s/g, '').length >= 13, 'Saisis un numéro de carte valide'], ['exp', /^\d{2}\/\d{2}$/.test(v('exp')), "Saisis une date d'expiration valide"], ['cvc', v('cvc').length >= 3, 'Saisis le code de sécurité'], ['holder', v('holder').length > 1, 'Saisis le nom du titulaire']];
        cardChecks.forEach(([k, good, msg]) => { shpFieldError(k, good ? '' : msg); if (!good) ok = false; });
      }
      if (!ok) { const bad = document.querySelector('#bq-checkout-overlay .shp-f.bad'); if (bad) bad.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      shpSave(SHP_CUSTOMER_KEY, c);
      const t = shpTotals();
      if (co.pay === 'nuggets' && shpNuggets() < t.nuggets) {
        $('shp-co-declined').innerHTML = `<div class="shp-declined">${I.alert}<span>Solde de Nuggets insuffisant : il t'en manque ${shpNum(t.nuggets - shpNuggets())}. Ton panier reste sauvegardé.</span></div>`;
        return;
      }
      const btn = $('shp-co-pay');
      btn.disabled = true;
      btn.innerHTML = `<span class="shp-spin"></span> Traitement du paiement…`;
      if (co.pay === 'card') {
        setTimeout(() => {
          btn.innerHTML = `<span class="shp-spin"></span> Vérification 3-D Secure…`;
          setTimeout(() => {
            btn.disabled = false;
            btn.innerHTML = 'Payer maintenant';
            $('shp-co-declined').innerHTML = `<div class="shp-declined">${I.alert}<span><b>Paiement refusé par ta banque</b> (code 05, « ne pas honorer »). Aucune somme n'a été débitée. Essaie une autre carte, ou <button class="shp-link" type="button" id="shp-co-switch-nug">paie avec tes Nuggets</button>.</span></div>`;
            $('shp-co-switch-nug').addEventListener('click', () => { co.pay = 'nuggets'; rerender(); });
          }, 1300);
        }, 1300);
        return;
      }
      setTimeout(() => {
        if (typeof window.cannelleSpendNuggets === 'function') window.cannelleSpendNuggets(t.nuggets);
        const order = shpCreateOrder(c, t);
        shpRenderThankYou(order);
      }, 1400);
    });
  }

  function shpCreateOrder(c, t) {
    const list = shpOrders();
    const num = Math.max(1000, ...list.filter(o => o && o.kind === 'boutique').map(o => o.number || 1000)) + 1;
    const items = shpCart.map(it => { const p = shpP(it.id); return { id: p.id, nom: p.nom, marque: p.marque, img: p.img, taille: it.taille, qty: it.qty, prix: p.prix }; });
    const nb = items.reduce((s, it) => s + it.qty, 0);
    const order = {
      id: 'CL' + num, number: num, kind: 'boutique',
      label: `Boutique · commande #${num} (${nb} article${nb > 1 ? 's' : ''})`,
      payLabel: `${shpNum(t.nuggets)} Nuggets`,
      date: new Date().toISOString(),
      email: c.email, customer: c, items,
      totals: { subtotal: t.subtotal, remise: t.remise, shipping: t.shipping, total: t.total, nuggets: t.nuggets },
      promoCode: co.promoCode || '', note: shpCartNote || '',
      shipping: 'standard', carrier: 'Cannelle & Co · livraison à domicile',
      tracking: 'CE' + String(Math.floor(100000000 + Math.random() * 899999999)) + 'FR',
      status: 'Commande confirmée', seenIdx: 0, unboxed: false, gift: null, reel: true
    };
    if (order.promoCode === 'CANNELLE-100') { try { localStorage.setItem('cannelleCode100', 'utilise'); } catch (_) {} }
    list.push(order);
    shpSaveOrders(list);
    shpCart = []; shpSaveCart(); shpCartNote = '';
    co.promo = 0; co.promoCode = null; co.msg = '';
    shpRefreshHeader();
    if (typeof window.cannelleNotifyOrder === 'function') { try { Promise.resolve(window.cannelleNotifyOrder({ ...order })).catch(() => {}); } catch (e) { /* silencieux */ } }
    return order;
  }

  /* ---------- Page de remerciement ---------- */
  function shpRenderThankYou(o) {
    const c = o.customer;
    $('bq-checkout-modal').innerHTML = `
      <div class="bq-confirm">
        <div class="shp-ov-top"><div class="shp-wrap"><a class="shp-logo" id="shp-ty-logo">${I.paw}<span class="shp-logo-name">Cannelle <i>&amp;</i> Co</span></a></div></div>
        <div class="shp-co">
          <div class="shp-co-main"><div class="shp-co-inner">
            <div class="shp-ty-head"><div class="shp-ty-check">${I.check}</div><div><small>Commande #${o.number}</small><h1>Merci ${shpEsc(c.prenom)} !</h1></div></div>
            <div class="shp-box">
              <h3>Ta commande est confirmée</h3>
              <p>Un e-mail de confirmation vient d'être envoyé à <b>${shpEsc(c.email)}</b>. Ton colis est déjà entre les pattes de Cannelle : suis chaque étape en temps réel, jusqu'à ta porte.</p>
              <div class="shp-progress" style="margin:22px 0 4px">${SHP_MILESTONES.map((m, i) => `<div class="shp-step ${i === 0 ? 'done now' : ''}"><i>${i === 0 ? I.check : ''}</i>${m.label}</div>`).join('')}<div class="shp-progress-fill" style="width:0"></div></div>
            </div>
            <div class="shp-box">
              <h3>Informations de commande</h3>
              <div class="shp-info-grid">
                <div><h4>Contact</h4><p>${shpEsc(c.email)}</p></div>
                <div><h4>Paiement</h4><p>${shpNum(o.totals.nuggets)} Nuggets · ${shpFmt(o.totals.total)}</p></div>
                <div><h4>Adresse de livraison</h4><p>${shpEsc(c.prenom)} ${shpEsc(c.nom)}<br>${shpEsc(c.adresse)}${c.apt ? '<br>' + shpEsc(c.apt) : ''}<br>${shpEsc(c.cp)} ${shpEsc(c.ville)}<br>${shpEsc(c.pays)}</p></div>
                <div><h4>Mode d'expédition</h4><p>${o.shipping === 'express' ? 'Express Zoomies (24 h)' : 'Standard · Cannelle Express'}<br>${shpEtaText(o)}</p></div>
              </div>
            </div>
            <div class="shp-ty-actions">
              <button class="shp-btn" type="button" id="shp-ty-track">${I.truck} Suivre ma commande</button>
              <button class="shp-btn ghost" type="button" id="shp-ty-continue">Continuer mes achats</button>
            </div>
          </div></div>
          <div class="shp-co-side"><div class="shp-co-side-inner">
            ${o.items.map(it => { const p = shpP(it.id); return `<div class="shp-sum-line"><div class="shp-sum-thumb">${shpMedia(shpPV(p, it.taille))}<em>${it.qty}</em></div><div><b>${shpEsc(it.nom)}</b><small>${shpEsc(it.marque)}${it.taille ? ' · ' + shpEsc(it.taille) : ''}</small></div><span>${shpFmt(it.prix * it.qty)}</span></div>`; }).join('')}
            <div class="shp-tot" style="margin-top:14px"><span>Sous-total</span><span>${shpFmt(o.totals.subtotal)}</span></div>
            ${o.totals.remise ? `<div class="shp-tot disc"><span>Réduction (${shpEsc(o.promoCode)})</span><span>−${shpFmt(o.totals.remise)}</span></div>` : ''}
            <div class="shp-tot"><span>Expédition</span><span>${o.totals.shipping ? shpFmt(o.totals.shipping) : 'Offerte'}</span></div>
            <div class="shp-tot grand"><span>Total</span><span><small>EUR</small>${shpFmt(o.totals.total)}</span></div>
            <div class="shp-tot-tax">Payé en Nuggets : ${shpNum(o.totals.nuggets)}</div>
          </div></div>
        </div>
      </div>`;
    $('bq-checkout-overlay').scrollTop = 0;
    if (typeof launchConfetti === 'function') { try { launchConfetti(60); } catch (e) { /* silencieux */ } }
    $('shp-ty-logo').addEventListener('click', shpCloseCheckout);
    $('shp-ty-continue').addEventListener('click', () => { shpCloseCheckout(); shpGo('home'); });
    $('shp-ty-track').addEventListener('click', () => { shpCloseCheckout(); shpOpenTracking(o.id); });
  }

  /* ============================================================
     11. MES COMMANDES
     ============================================================ */

  function shpOrderCardHTML(o) {
    if (o.kind !== 'boutique') {
      return `<div class="shp-order static"><div><div class="shp-order-top"><span class="shp-order-num">${shpEsc(o.label || 'Commande')}</span><span class="shp-status">${shpEsc(o.status || 'Commande enregistrée')}</span></div>
        <div class="shp-order-meta">${o.id ? shpEsc(o.id) + ' · ' : ''}${shpDateFR(o.date, { day: 'numeric', month: 'long', year: 'numeric' })} · Personnalisation livrée par e-mail</div></div>
        <div class="shp-order-side"><b>${shpEsc(o.payLabel || '')}</b></div></div>`;
    }
    const st = shpStatusInfo(o);
    const thumbs = o.items.slice(0, 4).map(it => shpMedia(shpP(it.id))).join('') + (o.items.length > 4 ? `<span class="more">+${o.items.length - 4}</span>` : '');
    return `<div class="shp-order" data-shp-track="${o.id}">
      <div>
        <div class="shp-order-top"><span class="shp-order-num">Commande #${o.number}</span><span class="shp-status ${st.cls}">${st.label}</span></div>
        <div class="shp-order-meta">Passée le ${shpDateFR(o.date, { day: 'numeric', month: 'long', year: 'numeric' })} · ${shpEtaText(o)}</div>
        <div class="shp-order-thumbs">${thumbs}</div>
      </div>
      <div class="shp-order-side"><b>${shpFmt(o.totals.total)}</b><span class="shp-link" style="text-decoration:none;display:flex;align-items:center;gap:4px">${st.cls === 'gift' ? 'Ouvrir mon colis' : 'Suivre'} ${I.right}</span></div>
    </div>`;
  }

  function shpOpenOrders() {
    const ov = $('shp-orders-ov');
    const list = shpOrders().filter(Boolean).slice().sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    ov.innerHTML = `
      <div class="shp-ov-top"><div class="shp-wrap">
        <a class="shp-logo" data-shp-close="orders">${I.paw}<span class="shp-logo-name">Cannelle <i>&amp;</i> Co</span></a>
        <button class="shp-x" type="button" data-shp-close="orders" aria-label="Fermer">${I.x}</button>
      </div></div>
      <div class="shp-page">
        <h1 class="shp-page-title">Mes commandes</h1>
        <p class="shp-page-sub">${list.length ? 'Clique sur une commande pour suivre ton colis en temps réel.' : ''}</p>
        ${list.length ? `<div class="shp-orders">${list.map(shpOrderCardHTML).join('')}</div>`
          : `<div class="shp-empty">${I.box}<b>Aucune commande pour l'instant</b>Tes commandes de la boutique apparaîtront ici, avec leur suivi de colis.<br><br><button class="shp-btn" type="button" data-shp-close="orders" data-shp-shop="1">Découvrir la boutique</button></div>`}
      </div>`;
    ov.classList.add('on');
    ov.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    ov.querySelectorAll('[data-shp-track]').forEach(el => el.addEventListener('click', () => shpOpenTracking(el.dataset.shpTrack)));
    ov.querySelectorAll('[data-shp-close]').forEach(el => el.addEventListener('click', () => {
      shpCloseOv('shp-orders-ov');
      if (el.dataset.shpShop) { if (typeof navigateTo === 'function') navigateTo('boutique'); shpGo('home'); }
    }));
  }
  function shpCloseOv(id) {
    $(id).classList.remove('on');
    if (!document.querySelector('.shp-ov.on')) document.body.style.overflow = '';
  }

  /* ============================================================
     12. SUIVI DE COLIS
     ============================================================ */

  let shpTrackId = null, shpTrackTimer = null, shpTrackLastIdx = -1;
  const SHP_ROUTE_FRAC = [0, 0, 0.04, 0.34, 0.46, 0.68, 0.86, 1];

  function shpOpenTracking(id) {
    const o = shpGetOrder(id);
    if (!o) return;
    shpTrackId = id;
    shpTrackLastIdx = -1;
    $('shp-track-ov').classList.add('on');
    $('shp-track-ov').scrollTop = 0;
    document.body.style.overflow = 'hidden';
    shpRenderTracking();
    shpMarkSeen(o);
    clearInterval(shpTrackTimer);
    shpTrackTimer = setInterval(() => {
      if (!$('shp-track-ov').classList.contains('on')) { clearInterval(shpTrackTimer); return; }
      const cur = shpGetOrder(shpTrackId);
      if (cur && shpStepIndex(cur) !== shpTrackLastIdx) { shpRenderTracking(); shpMarkSeen(cur); }
    }, 20000);
  }

  function shpRenderTracking() {
    const o = shpGetOrder(shpTrackId);
    if (!o) return;
    const idx = shpStepIndex(o);
    shpTrackLastIdx = idx;
    const tl = shpTimeline(o);
    const st = shpStatusInfo(o);
    const now = Date.now();
    const past = tl.filter(e => e.at <= now).reverse();
    const future = tl.filter(e => e.at > now);
    const msIdx = SHP_MILESTONES.reduce((a, m, i) => (idx >= m.at ? i : a), 0);
    const fillPct = msIdx / (SHP_MILESTONES.length - 1) * 75;
    const c = o.customer || {};
    const reviews = shpMyReviews();
    const delivered = idx >= 7;
    const HEADLINES = ['Commande bien reçue', 'Ta commande se prépare', 'Ton colis a quitté l\'entrepôt', 'Ton colis est en route', 'Ton colis est en route', 'Ton colis est presque là', 'Livraison aujourd\'hui !'];
    const headline = delivered ? (o.unboxed ? 'Colis livré et ouvert' : 'Ton colis est arrivé !') : o.reel && idx >= 6 ? 'Ton colis arrive bientôt' : HEADLINES[idx];
    $('shp-track-ov').innerHTML = `
      <div class="shp-ov-top"><div class="shp-wrap">
        <button class="shp-back" type="button" id="shp-trk-back">${I.left} Mes commandes</button>
        <a class="shp-logo" id="shp-trk-logo">${I.paw}<span class="shp-logo-name">Cannelle <i>&amp;</i> Co</span></a>
        <button class="shp-x" type="button" id="shp-trk-close" aria-label="Fermer">${I.x}</button>
      </div></div>
      <div class="shp-page">
        <h1 class="shp-page-title">Commande #${o.number}</h1>
        <p class="shp-page-sub">Passée le ${shpDateFR(o.date, { weekday: 'long', day: 'numeric', month: 'long' }).toLowerCase()} à ${shpTimeFR(o.date)} · ${o.items.reduce((s, it) => s + it.qty, 0)} article(s)</p>
        <div class="shp-trk">
          <div>
            <div class="shp-trk-hero">
              <div class="shp-trk-map" id="shp-trk-map">
                <svg class="route" viewBox="0 0 600 210" preserveAspectRatio="none">
                  <path d="M0 40 C 120 60, 180 10, 300 30 S 480 70, 600 20" fill="none" stroke="rgba(0,0,0,.05)" stroke-width="18"/>
                  <path d="M0 170 C 150 150, 260 200, 380 170 S 520 130, 600 160" fill="none" stroke="rgba(0,0,0,.05)" stroke-width="14"/>
                  <path id="shp-route-bg" d="M60 150 C 140 150, 150 80, 220 80 S 320 140, 380 130 S 470 60, 545 70" fill="none" stroke="#c9c2b6" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>
                  <path id="shp-route-fg" d="M60 150 C 140 150, 150 80, 220 80 S 320 140, 380 130 S 470 60, 545 70" fill="none" stroke="#121212" stroke-width="4" stroke-linecap="round"/>
                </svg>
                <div id="shp-trk-stops"></div>
                <div class="shp-trk-pin ${delivered ? '' : 'moving'}" id="shp-trk-pin"><span>${delivered ? I.home : (idx >= 2 ? I.truck : I.box)}</span></div>
              </div>
              <div class="shp-trk-body">
                <div class="shp-trk-state">${st.label}</div>
                <h2>${headline}</h2>
                <p>${delivered || o.reel ? shpEtaText(o) + '.' : shpEtaText(o) + ' · ' + (o.shipping === 'express' ? 'Express Zoomies' : 'Standard Cannelle Express') + '.'}</p>
                <div class="shp-progress">${SHP_MILESTONES.map((m, i) => `<div class="shp-step ${i <= msIdx ? 'done' : ''} ${i === msIdx ? 'now' : ''}"><i>${i <= msIdx ? I.check : ''}</i>${m.label}</div>`).join('')}<div class="shp-progress-fill" style="width:${fillPct}%"></div></div>
              </div>
            </div>
            ${o.reel && !delivered && idx >= 2 ? `<div class="shp-unbox-cta">${I.box}<div><b>Ton colis est arrivé ?</b><p>Le suivi ne voit pas ta boîte aux lettres : dès que tu l’as reçu, dis-le à Cannelle.</p><button class="shp-btn light" type="button" id="shp-trk-recu">J’ai reçu mon colis</button></div></div>` : ''}
            ${delivered && !o.unboxed ? `<div class="shp-unbox-cta">${I.gift}<div><b>Ton colis t'attend !</b><p>Ouvre-le pour découvrir tes articles… et le petit cadeau surprise que Cannelle glisse dans chaque colis.</p><button class="shp-btn light" type="button" id="shp-trk-unbox">Ouvrir mon colis</button></div></div>` : ''}
            <div class="shp-carrier">
              <span class="shp-carrier-logo">${I.truck}</span>
              <div><b>${shpEsc(o.carrier || 'Cannelle Express')}</b><span>${shpEsc(o.tracking)}</span></div>
              <button type="button" id="shp-trk-copy">${I.copy} Copier</button>
            </div>
            <div class="shp-box">
              <h3 style="margin-bottom:16px">Historique du colis</h3>
              <ul class="shp-events">
                ${past.map((e, i) => `<li class="shp-event ${i === 0 ? 'first' : ''}"><b>${e.title}</b><p>${e.text}</p><small>${shpDateFR(e.at, { weekday: 'short', day: 'numeric', month: 'short' })} · ${shpTimeFR(e.at)}</small></li>`).join('')}
                ${future.length ? `<li class="shp-event future"><b>À venir</b><p>${future.map(e => e.title).filter((x, i, a) => a.indexOf(x) === i).join(' → ')}</p></li>` : ''}
              </ul>
            </div>
          </div>
          <div>
            <div class="shp-box">
              <h3>Articles</h3>
              ${o.items.map(it => { const p = shpP(it.id); const mine = reviews[it.id]; return `
                <div class="shp-item-row">${shpMedia(shpPV(p, it.taille))}<div><b>${shpEsc(it.nom)}</b><small>${it.qty} × ${shpFmt(it.prix)}${it.taille ? ' · ' + shpEsc(it.taille) : ''}</small>
                  ${o.unboxed ? `<br><button class="shp-link" type="button" data-shp-review="${it.id}">${mine ? 'Modifier mon avis' : 'Écrire un avis'}</button>` : ''}</div>
                  <button class="shp-link" type="button" data-shp-view="${it.id}" style="font-size:.78rem">Voir</button></div>`; }).join('')}
              <div style="margin-top:14px">
                <div class="shp-tot"><span>Sous-total</span><span>${shpFmt(o.totals.subtotal)}</span></div>
                ${o.totals.remise ? `<div class="shp-tot disc"><span>Réduction${o.promoCode ? ' (' + shpEsc(o.promoCode) + ')' : ''}</span><span>−${shpFmt(o.totals.remise)}</span></div>` : ''}
                <div class="shp-tot"><span>Expédition</span><span>${o.totals.shipping ? shpFmt(o.totals.shipping) : 'Offerte'}</span></div>
                <div class="shp-tot grand"><span>Total</span><span>${shpFmt(o.totals.total)}</span></div>
                <div class="shp-tot-tax">Payé : ${shpNum(o.totals.nuggets)} Nuggets</div>
              </div>
            </div>
            <div class="shp-box">
              <h3>Livraison</h3>
              <p>${shpEsc(c.prenom)} ${shpEsc(c.nom)}<br>${shpEsc(c.adresse)}${c.apt ? '<br>' + shpEsc(c.apt) : ''}<br>${shpEsc(c.cp)} ${shpEsc(c.ville)}<br>${shpEsc(c.pays || 'France')}</p>
              ${o.note ? `<p style="margin-top:10px"><b>Note :</b> ${shpEsc(o.note)}</p>` : ''}
            </div>
            ${o.gift ? `<div class="shp-box"><h3>${I.gift.replace('<svg', '<svg style="width:18px;height:18px;vertical-align:-3px;margin-right:6px"')}Cadeau surprise</h3><p>${shpEsc(o.gift.goodie)} et <b>+${o.gift.nuggets} Nuggets</b>, déjà ajoutés à ton solde.</p></div>` : ''}
            <button class="shp-btn ghost block" type="button" id="shp-trk-again">${I.refresh} Commander à nouveau</button>
            <p style="font-size:.8rem;color:var(--mute);margin-top:14px;line-height:1.5">Une question sur ta commande ? Le service client de Cannelle répond vite (sauf pendant la sieste) : <a href="mailto:cannelleworld@gmail.com" style="color:inherit">cannelleworld@gmail.com</a> · <a href="tel:+33666435500" style="color:inherit">06 66 43 55 00</a>.</p>
          </div>
        </div>
      </div>`;

    // Carte : arrêts + position du colis le long de la route
    const bg = $('shp-route-bg'), fg = $('shp-route-fg');
    const len = bg.getTotalLength();
    const frac = SHP_ROUTE_FRAC[idx];
    fg.setAttribute('stroke-dasharray', `${len * frac} ${len}`);
    const stops = [[0, 'Entrepôt'], [0.34, 'Nuggetville'], [0.68, 'Agence ' + (c.ville || '')], [1, 'Chez toi']];
    $('shp-trk-stops').innerHTML = stops.map(([f, label]) => {
      const pt = bg.getPointAtLength(len * f);
      return `<div class="shp-trk-label" style="left:${pt.x / 6}%;top:${pt.y / 2.1}%">${shpEsc(label)}</div>`
        + `<div style="position:absolute;left:${pt.x / 6}%;top:${pt.y / 2.1}%;width:12px;height:12px;border-radius:50%;background:${frac >= f ? '#121212' : '#fff'};border:2px solid #121212;transform:translate(-50%,-50%)"></div>`;
    }).join('');
    const ppt = bg.getPointAtLength(len * frac);
    const pin = $('shp-trk-pin');
    pin.style.left = (ppt.x / 6) + '%';
    pin.style.top = (ppt.y / 2.1) + '%';

    $('shp-trk-back').addEventListener('click', () => { shpCloseOv('shp-track-ov'); shpOpenOrders(); });
    $('shp-trk-close').addEventListener('click', () => shpCloseOv('shp-track-ov'));
    $('shp-trk-logo').addEventListener('click', () => { shpCloseOv('shp-track-ov'); if (typeof navigateTo === 'function') navigateTo('boutique'); shpGo('home'); });
    $('shp-trk-copy').addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(o.tracking).catch(() => {});
      shpToast('Numéro de suivi copié', { icon: I.copy });
    });
    const rc = $('shp-trk-recu');
    if (rc) rc.addEventListener('click', () => { shpUpdateOrder(o.id, x => { x.receivedAt = new Date().toISOString(); }); shpRenderTracking(); });
    const ub = $('shp-trk-unbox');
    if (ub) ub.addEventListener('click', () => shpOpenUnbox(o.id));
    $('shp-track-ov').querySelectorAll('[data-shp-review]').forEach(b => b.addEventListener('click', () => shpOpenReview(b.dataset.shpReview)));
    $('shp-track-ov').querySelectorAll('[data-shp-view]').forEach(b => b.addEventListener('click', () => { shpCloseOv('shp-track-ov'); shpOpenProduct(b.dataset.shpView); }));
    $('shp-trk-again').addEventListener('click', () => {
      o.items.forEach(it => { if (shpP(it.id)) shpAddToCart(it.id, it.taille, it.qty, false); });
      shpCloseOv('shp-track-ov');
      shpOpenDrawer();
    });
  }

  /* ============================================================
     13. DÉBALLAGE DU COLIS (la "retombée" de l'achat fictif)
     Quand le colis est livré, on l'ouvre : les articles sortent un
     par un, puis un cadeau surprise (Nuggets + goodie) promis dans
     chaque colis. Les articles reçus ouvrent le droit à un avis.
     ============================================================ */

  const SHP_GOODIES = [
    'Un autocollant patte dorée',
    'Une carte postale signée d\'une empreinte de patte',
    'Un nugget en peluche (non comestible, malheureusement)',
    'Un porte-clés « Ancien président des États-Unis »',
    'Un sachet de friandises offert par Shelby',
    'Une photo dédicacée de Cannelle, format poche'
  ];

  function shpOpenUnbox(id) {
    const o = shpGetOrder(id);
    if (!o || shpStepIndex(o) < 7) return;
    const ov = $('shp-unbox-ov');
    const first = !o.unboxed;
    ov.innerHTML = `
      <button class="shp-x" type="button" id="shp-ub-close" aria-label="Fermer">${I.x}</button>
      <h2 class="shp-unbox-title">${first ? 'Ton colis est arrivé !' : 'Commande #' + o.number}</h2>
      <p class="shp-unbox-sub" id="shp-ub-sub">${first ? 'Clique sur le colis pour l\'ouvrir.' : 'Voici ce qu\'il contenait.'}</p>
      <div class="shp-box3d ${first ? 'shake' : 'open'}" id="shp-ub-box">
        <svg viewBox="0 0 220 190">
          <ellipse cx="110" cy="178" rx="92" ry="9" fill="rgba(0,0,0,.35)"/>
          <path d="M28 70 L110 100 L110 180 L28 150 Z" fill="#b98a4f"/>
          <path d="M192 70 L110 100 L110 180 L192 150 Z" fill="#9c6f3b"/>
          <path d="M100 96 L120 96 L120 180 L100 180 Z" fill="#d9c28e" opacity=".55"/>
          <path d="M28 70 L110 40 L192 70 L110 100 Z" fill="#4a3018"/>
          <path d="M40 70 L110 46 L180 70 L110 94 Z" fill="#2e1d0d"/>
          <g transform="translate(40 118) skewY(20)"><rect width="52" height="22" rx="3" fill="#f3e7d6"/><text x="26" y="15" text-anchor="middle" font-size="9" font-weight="800" fill="#3a2a1e" font-family="Inter, sans-serif">FRAGILE</text></g>
          <g class="lid">
            <path d="M28 70 L110 40 L192 70 L110 100 Z" fill="#d6a868"/>
            <path d="M58 59 L140 89 M80 51 L162 81" stroke="#e8c690" stroke-width="10" opacity=".8"/>
            <circle cx="110" cy="70" r="13" fill="#3a2a1e"/>
            <g transform="translate(101 61) scale(.18)" fill="#E8B84B"><ellipse cx="50" cy="63" rx="23" ry="19"/><ellipse cx="22" cy="42" rx="9.5" ry="12.5"/><ellipse cx="40" cy="25" rx="9.5" ry="12.5"/><ellipse cx="60" cy="25" rx="9.5" ry="12.5"/><ellipse cx="78" cy="42" rx="9.5" ry="12.5"/></g>
          </g>
        </svg>
      </div>
      <div class="shp-unbox-items" id="shp-ub-items"></div>
      <div id="shp-ub-foot"></div>`;
    ov.classList.add('on');
    document.body.style.overflow = 'hidden';
    $('shp-ub-close').addEventListener('click', () => { shpCloseOv('shp-unbox-ov'); if ($('shp-track-ov').classList.contains('on')) shpRenderTracking(); });
    if (first) $('shp-ub-box').addEventListener('click', () => shpDoUnbox(o.id), { once: true });
    else shpShowUnboxItems(o, false);
  }

  function shpDoUnbox(id) {
    const box = $('shp-ub-box');
    box.classList.remove('shake');
    box.classList.add('open');
    $('shp-ub-sub').textContent = 'Voici ce que Cannelle t\'a préparé…';
    const o = shpUpdateOrder(id, ord => {
      if (ord.unboxed) return;
      ord.unboxed = true;
      ord.unboxedAt = new Date().toISOString();
      const hasPet = ord.items.some(it => it.id === 'canco-pet');
      const goodie = hasPet ? 'Un badge « J\'ai survécu au Pet de Cannelle »' : SHP_GOODIES[Math.floor(Math.random() * SHP_GOODIES.length)];
      const nuggets = Math.max(20, Math.min(300, Math.round((ord.totals.nuggets || 0) * 0.1)));
      ord.gift = { goodie, nuggets };
      ord.status = 'Livrée';
    });
    if (!o) return;
    if (o.gift && typeof window.cannelleEarnNuggets === 'function') {
      setTimeout(() => { try { window.cannelleEarnNuggets(o.gift.nuggets, 'Cadeau surprise dans ton colis'); } catch (e) { /* silencieux */ } }, 400 + o.items.length * 250 + 600);
    }
    shpRefreshHeader();
    setTimeout(() => shpShowUnboxItems(o, true), 500);
  }

  function shpShowUnboxItems(o, celebrate) {
    const zone = $('shp-ub-items');
    let d = 0;
    zone.innerHTML = o.items.map(it => { const html = `<div class="shp-unbox-item" style="animation-delay:${d}ms">${shpMedia(shpP(it.id))}<div>${it.qty > 1 ? it.qty + ' × ' : ''}${shpEsc(it.nom)}</div></div>`; d += 250; return html; }).join('')
      + (o.gift ? `<div class="shp-unbox-item gift" style="animation-delay:${d + 300}ms"><div class="shp-media">${I.gift.replace('<svg', '<svg style="width:46%;height:46%;color:#3a2a1e"')}</div><div>Cadeau surprise :<br>${shpEsc(o.gift.goodie)} + ${o.gift.nuggets} Nuggets</div></div>` : '');
    const foot = $('shp-ub-foot');
    foot.innerHTML = `<div class="shp-unbox-foot" style="animation-delay:${d + 700}ms">
      <button class="shp-btn light" type="button" id="shp-ub-review">Donner mon avis</button>
      <button class="shp-btn" type="button" id="shp-ub-done" style="background:transparent;border-color:rgba(255,255,255,.4)">Fermer</button></div>`;
    $('shp-ub-review').addEventListener('click', () => shpOpenReview(o.items[0].id));
    $('shp-ub-done').addEventListener('click', () => { shpCloseOv('shp-unbox-ov'); if ($('shp-track-ov').classList.contains('on')) shpRenderTracking(); });
    if (celebrate && typeof launchConfetti === 'function') setTimeout(() => { try { launchConfetti(70); } catch (e) { /* silencieux */ } }, d + 300);
  }

  /* ============================================================
     14. AVIS (réservés aux articles reçus)
     ============================================================ */

  function shpOpenReview(productId) {
    const p = shpP(productId);
    if (!p) return;
    const mine = shpMyReviews()[productId];
    let stars = mine ? mine.s : 5;
    const wrap = $('shp-review-wrap');
    $('shp-review-modal').innerHTML = `
      <button class="shp-x" type="button" id="shp-rv-close" aria-label="Fermer">${I.x}</button>
      <h3>${mine ? 'Modifier mon avis' : 'Écrire un avis'}</h3>
      <p>${shpEsc(p.nom)} · ton avis apparaîtra avec le badge « Achat vérifié ».</p>
      <div class="shp-star-pick" id="shp-rv-stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-label="${n} étoile${n > 1 ? 's' : ''}">${shpStar(1)}</button>`).join('')}</div>
      <textarea id="shp-rv-text" placeholder="Qu'as-tu pensé de ce produit ?">${shpEsc(mine ? mine.t : '')}</textarea>
      <button class="shp-btn block" type="button" id="shp-rv-send" style="height:48px;border-radius:8px;border:1px solid #121212;background:#121212;color:#fff;font-weight:600;cursor:pointer;width:100%;font-family:inherit">Publier mon avis</button>`;
    const paint = () => $('shp-rv-stars').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.n <= stars));
    paint();
    $('shp-rv-stars').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { stars = +b.dataset.n; paint(); }));
    wrap.classList.add('on');
    $('shp-rv-close').addEventListener('click', () => wrap.classList.remove('on'));
    $('shp-rv-send').addEventListener('click', () => {
      const txt = $('shp-rv-text').value.trim();
      if (txt.length < 3) { $('shp-rv-text').focus(); $('shp-rv-text').style.borderColor = '#c0392b'; return; }
      const all = shpMyReviews();
      all[productId] = { s: stars, t: txt, date: new Date().toISOString(), name: shpMyName() };
      shpSave(SHP_REVIEWS_KEY, all);
      wrap.classList.remove('on');
      shpToast('Merci pour ton avis ! Il est en ligne sur la fiche produit.', { icon: I.checkCircle });
      if ($('shp-track-ov').classList.contains('on')) shpRenderTracking();
      if (shp.view === 'product' && shp.productId === productId) shpRenderProduct();
    });
  }
  $('shp-review-wrap').addEventListener('click', e => { if (e.target.id === 'shp-review-wrap') $('shp-review-wrap').classList.remove('on'); });

  /* ============================================================
     15. NOTIFICATIONS DE SUIVI
     À chaque nouvelle étape importante (expédiée, en livraison,
     livrée), une notification apparaît, où que l'on soit sur le site.
     ============================================================ */

  function shpMarkSeen(o) {
    const idx = shpStepIndex(o);
    if ((o.seenIdx || 0) < idx) shpUpdateOrder(o.id, x => { x.seenIdx = idx; });
    shpRefreshHeader();
  }
  function shpCheckNotifications() {
    shpShopOrders().forEach(o => {
      const idx = shpStepIndex(o);
      const seen = o.seenIdx || 0;
      if (idx <= seen) return;
      shpUpdateOrder(o.id, x => { x.seenIdx = idx; x.status = shpStatusInfo(x).label; });
      if ($('shp-track-ov').classList.contains('on') && shpTrackId === o.id) return;
      const msgs = { 2: 'a été expédiée', 3: 'est en transit', 4: 'est en transit', 5: 'est arrivée à ton agence', 6: 'est en cours de livraison', 7: 'est livrée ! Ouvre ton colis' };
      const firstItem = shpP(o.items[0].id);
      shpToast(`<b>Commande #${o.number}</b><small>${msgs[idx] || 'est en préparation'}</small>`, {
        key: o.id, media: shpMedia(firstItem), action: idx >= 7 ? 'Ouvrir' : 'Suivre', duration: 7000,
        onAction: () => { if (idx >= 7 && !o.unboxed) { shpOpenTracking(o.id); shpOpenUnbox(o.id); } else shpOpenTracking(o.id); }
      });
    });
    shpRefreshHeader();
  }
  setTimeout(shpCheckNotifications, 2500);
  setInterval(shpCheckNotifications, 45000);

  /* ============================================================
     16. PONTS POUR LES AUTRES FICHIERS (profil, mode créateur…)
     ============================================================ */

  window.cannelleOpenOrders = shpOpenOrders;
  window.cannelleOpenOrderTracking = shpOpenTracking;
  window.cannelleOrdersAttentionCount = shpAttentionCount;
  window.cannelleGetNewBoutiqueCount = function () { return BQ_PRODUCTS.filter(p => p.badge === 'Nouveauté').length; };

  // Liste compacte pour le menu Profil ("Mes commandes")
  window.cannelleRenderOrdersInto = function (el, opts) {
    opts = opts || {};
    const list = shpOrders().filter(Boolean).slice().sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    if (!list.length) { el.innerHTML = `<div class="shp-embed"><p style="font-size:.86rem;color:#6f6f6f;margin-bottom:12px">Aucune commande pour l'instant.</p><button class="shp-btn block" type="button" data-shp-embed-shop style="height:42px">Découvrir la boutique</button></div>`; }
    else {
      el.innerHTML = `<div class="shp-embed">${list.map(o => {
        if (o.kind !== 'boutique') return `<div class="shp-embed-row static"><div class="shp-embed-thumb">${I.card}</div><div><b>${shpEsc(o.label || 'Commande')}</b><small>${shpEsc(o.status || 'Commande enregistrée')} · ${shpDateFR(o.date, { day: 'numeric', month: 'short' })}</small></div></div>`;
        const st = shpStatusInfo(o);
        return `<div class="shp-embed-row" data-shp-embed="${o.id}"><div class="shp-embed-thumb">${shpMedia(shpP(o.items[0].id))}</div><div><b>Commande #${o.number}</b><small>${shpFmt(o.totals.total)} · ${shpDateFR(o.date, { day: 'numeric', month: 'short' })}</small><span class="shp-status ${st.cls}" style="margin-top:6px">${st.label}</span></div><span class="shp-embed-go">${I.right}</span></div>`;
      }).join('')}<button class="shp-btn ghost block" type="button" data-shp-embed-all style="height:42px;margin-top:6px">Voir le suivi détaillé</button></div>`;
    }
    const after = () => { if (typeof opts.onOpen === 'function') opts.onOpen(); };
    el.querySelectorAll('[data-shp-embed]').forEach(r => r.addEventListener('click', () => { after(); shpOpenTracking(r.dataset.shpEmbed); }));
    const all = el.querySelector('[data-shp-embed-all]');
    if (all) all.addEventListener('click', () => { after(); shpOpenOrders(); });
    const shop = el.querySelector('[data-shp-embed-shop]');
    if (shop) shop.addEventListener('click', () => { after(); if (typeof navigateTo === 'function') navigateTo('boutique'); shpGo('home'); });
  };
  const shpEmbedStyle = document.createElement('style');
  shpEmbedStyle.textContent = `
.shp-embed { --ink: #121212; --mute: #6f6f6f; --line: #e6e3de; --soft: #f5f2ed; font-family: 'Inter', system-ui, sans-serif; color: #121212; }
.shp-embed .shp-btn { font-family: inherit; }
.shp-embed-row { display: grid; grid-template-columns: 52px 1fr auto; gap: 12px; align-items: center; padding: 10px; border: 1px solid var(--line); border-radius: 12px; margin-bottom: 8px; cursor: pointer; background: #fff; transition: border-color .15s; }
.shp-embed-row:hover { border-color: var(--ink); }
.shp-embed-row.static { cursor: default; grid-template-columns: 52px 1fr; }
.shp-embed-row.static:hover { border-color: var(--line); }
.shp-embed-thumb { width: 52px; height: 52px; border-radius: 8px; background: var(--soft); overflow: hidden; display: flex; align-items: center; justify-content: center; color: #8B5A2B; }
.shp-embed-thumb > svg { width: 24px; height: 24px; }
.shp-embed-thumb .shp-media { width: 100%; height: 100%; border-radius: 8px; }
.shp-embed-row b { display: block; font-size: .86rem; }
.shp-embed-row small { display: block; font-size: .76rem; color: var(--mute); }
.shp-embed-row .shp-status { height: 22px; font-size: .68rem; }
.shp-embed-go svg { width: 16px; height: 16px; color: var(--mute); }
`;
  document.head.appendChild(shpEmbedStyle);

  /* ---------- Onglet "Boutique" du mode créateur ---------- */
  window.cannelleBoutiqueCreatorTab = function (body, api) {
    api = api || {};
    const rerender = () => window.cannelleBoutiqueCreatorTab(body, api);
    const close = () => { if (typeof api.close === 'function') api.close(); };
    const orders = shpShopOrders().slice().sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    body.innerHTML = `
      <div class="cr-section-title">Commandes de test</div>
      <p class="cr-empty-note" style="margin-bottom:10px">Crée une commande sans dépenser de Nuggets, puis fais-la avancer étape par étape pour voir le suivi, les notifications et l'ouverture du colis.</p>
      <div class="cr-draft-item-actions" style="margin-bottom:6px">
        <button class="cr-mini-btn" data-shpc="new">📦 Créer une commande test</button>
        <button class="cr-mini-btn" data-shpc="new-express">⚡ Commande test express</button>
        <button class="cr-mini-btn" data-shpc="open">🧾 Ouvrir « Mes commandes »</button>
      </div>
      <div class="cr-section-title">Commandes boutique (${orders.length})</div>
      <div class="cr-draft-list">
        ${orders.length ? orders.map(o => {
          const idx = shpStepIndex(o);
          return `<div class="cr-draft-item">
            <div class="cr-draft-item-title">#${o.number} · ${shpStatusInfo(o).label}</div>
            <div class="cr-draft-item-sub">Étape ${idx + 1}/8 · ${o.items.length} article(s) · ${shpFmt(o.totals.total)} · ${o.shipping === 'express' ? 'Express' : 'Standard'}${o.unboxed ? ' · colis ouvert' : ''}</div>
            <div class="cr-draft-item-actions">
              <button class="cr-mini-btn" data-shpc="next" data-id="${o.id}" ${idx >= 7 ? 'disabled' : ''}>⏭️ Étape suivante</button>
              <button class="cr-mini-btn" data-shpc="deliver" data-id="${o.id}" ${idx >= 7 ? 'disabled' : ''}>🏠 Livrer maintenant</button>
              <button class="cr-mini-btn" data-shpc="restart" data-id="${o.id}">↩️ Revenir au début</button>
              <button class="cr-mini-btn" data-shpc="track" data-id="${o.id}">👀 Voir le suivi</button>
              <button class="cr-mini-btn cr-danger" data-shpc="del" data-id="${o.id}">Supprimer</button>
            </div></div>`;
        }).join('') : '<p class="cr-empty-note">Aucune commande boutique pour l\'instant.</p>'}
      </div>
      <div class="cr-section-title">Remise à zéro</div>
      <div class="cr-draft-item-actions">
        <button class="cr-mini-btn cr-danger" data-shpc="reset-unbox">Refermer les colis + effacer mes avis</button>
        <button class="cr-mini-btn cr-danger" data-shpc="del-all">Supprimer toutes les commandes boutique</button>
      </div>
      <p class="cr-empty-note" style="margin-top:14px">« Revenir au début » repasse la commande à « Confirmée », pour revoir toutes les notifications. Les Nuggets du cadeau surprise ne sont donnés qu'une fois par commande.</p>`;
    const shift = (id, targetIdx) => shpUpdateOrder(id, o => {
      const tl = shpTimeline(o);
      const delta = tl[targetIdx].at - Date.now() + 1000;
      o.date = new Date(Date.parse(o.date) - delta).toISOString();
      if (targetIdx === 0) { o.seenIdx = 0; }
    });
    body.querySelectorAll('[data-shpc]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.shpc, id = b.dataset.id;
      if (a === 'new' || a === 'new-express') {
        const pool = BQ_PRODUCTS.filter(p => !shpIsOut(p)).sort(() => Math.random() - 0.5).slice(0, 2 + Math.floor(Math.random() * 2));
        const saved = shpCart, savedCo = Object.assign({}, co);
        shpCart = pool.map(p => ({ key: p.id + '|', id: p.id, taille: p.tailles ? p.tailles[1] : null, qty: 1 }));
        co.ship = a === 'new-express' ? 'express' : 'standard'; co.promo = 0; co.promoCode = null;
        const cust = Object.assign({ email: 'kira@exemple.fr', prenom: shpMyName() === 'Toi' ? 'Kira' : shpMyName(), nom: 'Test', adresse: '12 rue des Nuggets', apt: '', cp: '75011', ville: 'Paris', tel: '', pays: 'France' }, shpLoad(SHP_CUSTOMER_KEY, {}) || {});
        const o = shpCreateOrder(cust, shpTotals());
        shpCart = saved; shpSaveCart(); Object.assign(co, savedCo); shpRefreshHeader();
        close(); shpOpenTracking(o.id);
        return;
      }
      if (a === 'open') { close(); shpOpenOrders(); return; }
      if (a === 'track') { close(); shpOpenTracking(id); return; }
      if (a === 'next') { const o = shpGetOrder(id); shift(id, Math.min(7, shpStepIndex(o) + 1)); shpCheckNotifications(); rerender(); return; }
      if (a === 'deliver') { shift(id, 7); shpCheckNotifications(); rerender(); return; }
      if (a === 'restart') { shift(id, 0); shpRefreshHeader(); rerender(); return; }
      if (a === 'del') { shpSaveOrders(shpOrders().filter(o => o && o.id !== id)); shpRefreshHeader(); rerender(); return; }
      if (a === 'del-all') { shpSaveOrders(shpOrders().filter(o => o && o.kind !== 'boutique')); shpRefreshHeader(); rerender(); return; }
      if (a === 'reset-unbox') {
        const list = shpOrders(); list.forEach(o => { if (o && o.kind === 'boutique') { o.unboxed = false; } }); shpSaveOrders(list);
        shpSave(SHP_REVIEWS_KEY, {}); shpRefreshHeader(); rerender(); return;
      }
    }));
  };

  /* ============================================================
     17. ÉVÉNEMENTS GLOBAUX + INITIALISATION
     ============================================================ */

  // Délégation : ouvrir une fiche, favori, ajout rapide, collections, liens
  shpSection.addEventListener('click', e => {
    const fav = e.target.closest('[data-shp-fav]');
    if (fav) {
      e.stopPropagation();
      const on = shpToggleFav(fav.dataset.shpFav);
      fav.classList.toggle('on', on);
      shpToast(on ? 'Ajouté à tes favoris' : 'Retiré de tes favoris', { icon: I.heart, duration: 2000 });
      if (shp.favOnly) shpRefreshGrid();
      return;
    }
    const quick = e.target.closest('[data-shp-quick]');
    if (quick) {
      e.stopPropagation();
      const p = shpP(quick.dataset.shpQuick);
      if (p.tailles) shpOpenProduct(p.id); else shpAddToCart(p.id, null, 1);
      return;
    }
    const coll = e.target.closest('[data-shp-coll]');
    if (coll) {
      shp.q = ''; $('shp-search-input').value = ''; shp.brand = 'all'; shp.price = 'all'; shp.favOnly = false;
      if (coll.dataset.shpScroll) { shp.coll = 'all'; if (shp.view !== 'home') shpGo('home', {}, true); const a = $('shp-grid-anchor'); if (a) a.scrollIntoView({ behavior: 'smooth' }); return; }
      shpGo('collection', { coll: coll.dataset.shpColl });
      return;
    }
    const open = e.target.closest('[data-shp-open]');
    if (open) { shpOpenProduct(open.dataset.shpOpen); return; }
    if (e.target.closest('[data-shp-home]')) { shpGo('home'); return; }
    const go = e.target.closest('[data-shp-go]');
    if (go) {
      if (go.dataset.shpGo === 'orders') shpOpenOrders();
      else if (go.dataset.shpGo === 'shipping') shpToast(`Standard : offerte dès ${BQ_FREE_SHIPPING} €, sinon ${shpFmt(BQ_SHIPPING)} · Express 24 h : ${shpFmt(SHP_EXPRESS_PRICE)}`, { icon: I.truck, duration: 5000 });
    }
  });
  $('shp-logo').addEventListener('click', () => shpGo('home'));
  $('shp-btn-cart').addEventListener('click', shpOpenDrawer);
  $('shp-btn-orders').addEventListener('click', shpOpenOrders);
  $('shp-btn-favs').addEventListener('click', () => { shp.q = ''; shp.brand = 'all'; shp.price = 'all'; shpGo('collection', { coll: 'all', favOnly: true }); });
  $('shp-btn-search').addEventListener('click', () => {
    const bar = $('shp-search-bar');
    bar.classList.toggle('on');
    if (bar.classList.contains('on')) setTimeout(() => $('shp-search-input').focus(), 50);
  });
  $('shp-search-close').addEventListener('click', () => { $('shp-search-bar').classList.remove('on'); });
  let shpSearchTimer = null;
  $('shp-search-input').addEventListener('input', e => {
    clearTimeout(shpSearchTimer);
    shpSearchTimer = setTimeout(() => {
      shp.q = e.target.value.trim();
      if (shp.view !== 'collection') { shp.view = 'collection'; shp.coll = 'all'; shpRender(); } else shpRefreshGrid();
      if (shp.view === 'collection') { const h = shpView.querySelector('.shp-section-head h2'); if (h) h.innerHTML = shp.q ? `Résultats pour « ${shpEsc(shp.q)} »` : SHP_COLLECTIONS[shp.coll].title; }
    }, 220);
  });
  $('shp-news-form').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('shp-news-email').value.trim();
    const msg = $('shp-news-msg');
    if (!/.+@.+\..+/.test(v)) { msg.className = 'shp-news-msg ko'; msg.textContent = 'Saisis une adresse e-mail valide.'; return; }
    shpSave(SHP_NEWS_KEY, { email: v, date: new Date().toISOString() });
    msg.className = 'shp-news-msg ok';
    msg.textContent = 'Bienvenue au club ! Ton code de bienvenue : CANNELLE (−10 %).';
    $('shp-news-email').value = '';
  });
  $('shp-lightbox').addEventListener('click', () => $('shp-lightbox').classList.remove('on'));

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if ($('shp-review-wrap').classList.contains('on')) { $('shp-review-wrap').classList.remove('on'); return; }
    if ($('shp-lightbox').classList.contains('on')) { $('shp-lightbox').classList.remove('on'); return; }
    if ($('shp-unbox-ov').classList.contains('on')) { shpCloseOv('shp-unbox-ov'); return; }
    if ($('shp-track-ov').classList.contains('on')) { shpCloseOv('shp-track-ov'); return; }
    if ($('shp-orders-ov').classList.contains('on')) { shpCloseOv('shp-orders-ov'); return; }
    if ($('bq-checkout-overlay').classList.contains('on')) { shpCloseCheckout(); return; }
    if ($('shp-drawer').classList.contains('on')) shpCloseDrawer();
  });

  // Cartes produits de l'accueil du site (si présentes)
  document.querySelectorAll('#accueil [data-bq-open-home]').forEach(el => {
    el.addEventListener('click', () => { if (typeof navigateTo === 'function') navigateTo('boutique'); shpOpenProduct(el.dataset.bqOpenHome); });
  });

  shpRender();
  shpRefreshHeader();
  shpRenderDrawer();

})();
