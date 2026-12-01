/* ============================================================
   CANNELLE WORLD — LE CENTRE D'AIDE
   Fichier autonome. Remplace « FAQ » et « Aide / Contact » par un grand
   centre d'aide comme sur les vrais sites : des rubriques, des dizaines de
   questions, des sous-questions dans les sous-questions… et jamais le
   moyen de parler à quelqu'un. Les vraies réponses utiles y sont quand même.

   Quand on est allé au bout de la boucle « Parler à un conseiller » (jusqu'à
   « Je veux un humain »), inconnu_92, le pirate des pétitions, envoie un
   message trois secondes plus tard : un bouton vers le formulaire de contact.
   Le formulaire envoie vraiment le message à Louis (même file d'attente que
   la bouteille à la mer), et affiche le téléphone et l'adresse du site.

   Ouvrir depuis ailleurs : window.CannelleAide.ouvrir()
   ============================================================ */
(function () {
  'use strict';
  if (window.CannelleAide) return;
  const AVATAR = 'images/petitions/exploit-avatar.webp';
  const DELAI_INCONNU = 3000;   // après la fin de la boucle « Parler à un conseiller », le temps de lire la chute
  const VU = 'cannelleAideInconnuVu';

  /* ---------- Le contenu ----------
     q : la question · a : les paragraphes de la réponse · s : les sous-questions (même forme, à l'infini)
     v : va vers un autre article (son identifiant) */
  const RUBRIQUES = [
    { id: 'compte', icone: '👤', nom: 'Mon compte', articles: [
      { id: 'cest-quoi', q: 'C’est quoi, Cannelle World ?', a: [
        'Cannelle World est le monde de Cannelle : une ville à faire grandir, des jeux, un album de cartes à collectionner, un quiz, une boutique, des pétitions, son réseau et son journal. Tout est fait maison, rien que pour toi.',
        'Cette définition a été validée par le Comité de Définition de Cannelle World (un chihuahua, réuni en séance plénière sur un coussin) à l’unanimité moins une sieste.' ],
        s: [
          { q: 'Qui est Cannelle ?', a: [ 'Cannelle est un chihuahua. C’est aussi le directeur de la publication, le président, le service technique, la mascotte et le principal client du rayon nuggets.' ],
            s: [ { q: 'Peut-on lui parler directement ?', a: [ 'Cannelle ne prend pas d’appels. Il reçoit sur rendez-vous, et il ne donne pas de rendez-vous.', 'Pour toute demande, consulte l’article « Parler à un conseiller ».' ], v: 'conseiller' } ] },
          { q: 'Qui est Shelby ?', a: [ 'Shelby est l’ancienne du quartier. Elle est respectée partout, y compris par ce centre d’aide, qui ne dira donc rien de plus.' ] }
        ] },
      { id: 'pseudo', q: 'Comment modifier mon pseudo ou mon avatar ?', a: [
        'Clique sur ton avatar en haut à droite, puis sur « Mon profil ». Tu peux y changer ton pseudo, choisir un portrait ou importer ta propre photo.',
        'Si tu ne trouves pas ton avatar en haut à droite, vérifie que tu regardes bien en haut, puis à droite. Dans 94 % des cas, le problème venait de la gauche.' ],
        s: [
          { q: 'Mon pseudo ne me plaît plus', a: [ 'C’est fréquent. Change-le. S’il ne te plaît toujours pas, change-le encore. Il n’existe aucune limite, sauf celle de ta patience.' ] },
          { q: 'J’ai oublié mon mot de passe', a: [ 'Il n’y a pas de mot de passe sur Cannelle World. Tu ne peux donc pas l’avoir oublié. Si tu l’as quand même oublié, bravo, c’est une première.' ],
            s: [ { q: 'Et le mot de passe du carnet secret de Cannelle ?', a: [ 'Nous ne voyons pas de quel carnet tu parles.', 'Il n’y a pas de carnet. Circule.' ] } ] }
        ] },
      { id: 'sauvegarde', q: 'Est-ce que je risque de perdre ma progression ?', a: [
        'Ta progression s’enregistre automatiquement à chaque action. Pour être vraiment tranquille : clique sur ton avatar, puis « Paramètres », rubrique « Ma sauvegarde », et choisis une fois le dossier Cannelle World. Ta partie y sera ensuite recopiée toute seule.',
        'Au même endroit, « Exporter ma progression » crée une copie de secours, et « Restaurer une sauvegarde » la remet en place.',
        'Par précaution, nos équipes recommandent aussi de ne pas jeter l’ordinateur dans une rivière et de ne pas le prêter à un chihuahua.' ],
        s: [
          { q: 'J’ai cliqué sur « Réinitialiser ma progression » pour voir ce que ça fait', a: [ 'Ça fait exactement ce qui est écrit dessus.', 'Si tu avais une copie de secours, restaure-la depuis Paramètres. Sinon, nous te présentons nos condoléances les plus sincères, et un booster gratuit t’attend demain.' ] }
        ] },
      { id: 'reglages', q: 'Quels réglages puis-je changer ?', a: [
        'Clique sur ton avatar, puis « Paramètres ». Tu peux y régler : l’opacité de la barre du haut, les bulles de pensée de Cannelle sur la carte, un texte plus grand, le son, les animations réduites, des notifications plus discrètes. Tu peux aussi y revoir le tutoriel du début.',
        'Il n’existe pas de réglage pour faire obéir Cannelle. La demande a été étudiée, puis mangée.' ] },
      { id: 'espace', q: 'À quoi sert « Mon espace » ?', a: [
        'C’est ton carnet personnel, dans la barre du haut. Tu y vois ce que fait Cannelle en ce moment et comment il va, tes chiffres, et surtout tes souvenirs : des photos prises toutes seules au bon moment (ta première partie de balle, son premier repas, la première nuit…).',
        'Clique sur une photo pour l’agrandir. Les souvenirs pas encore vécus affichent un « ? » avec un indice.' ] }
    ] },
    { id: 'cannelle', icone: '🐶', nom: 'S’occuper de Cannelle', articles: [
      { id: 'caresser', q: 'Comment caresser Cannelle ?', a: [
        'Pose la souris sur lui, garde le bouton enfoncé et bouge doucement : c’est une vraie caresse, et il réagit selon l’endroit.',
        'Les caresses font remonter son humeur. Elles sont gratuites, illimitées et, d’après Cannelle, largement insuffisantes.' ],
        s: [
          { q: 'Il s’enfuit quand je clique sur lui', a: [ 'Trop de clics d’affilée l’agacent : il s’éloigne et boude une trentaine de secondes. Laisse-le respirer, puis reviens avec une vraie caresse (bouton enfoncé, en bougeant).' ] },
          { q: 'Peut-on le porter ?', a: [ 'Oui : fais un appui long sur lui, puis déplace-le où tu veux. Il n’a pas donné son accord, mais il se laisse faire.' ] },
          { q: 'Il dort, je peux le réveiller ?', a: [ 'Techniquement, oui. Moralement, le centre d’aide se désolidarise de ce qui va suivre.' ] }
        ] },
      { id: 'nourrir', q: 'Comment lui donner à manger et à boire ?', a: [
        'Dans la barre du haut, ouvre « Boutique », puis l’onglet « Nourriture ». Choisis un aliment : tu arrives alors en gros plan pour le servir toi-même.',
        'Les repas se posent dans l’assiette (amène l’aliment au-dessus et clique), les croquettes se versent dans la gamelle, et l’eau se verse dans le bol : tiens la bouteille au-dessus du bol et garde le clic enfoncé. Tu ne paies qu’une fois le geste terminé.',
        'L’assiette, la gamelle et le bol doivent être sortis sur la carte : ils sont dans le coffre de Cannelle, à côté de sa maison, et ils sont à toi dès le début.' ],
        s: [
          { q: 'Il ne vient pas manger', a: [ 'Il faut qu’il soit disponible sur la carte (pas en visite dans un bâtiment, pas en train de dormir) et que le récipient soit posé à un endroit où il peut marcher. Déplace l’assiette sur un passage dégagé.' ] },
          { q: 'Cannelle est à l’intérieur d’un bâtiment', a: [ 'Ouvre « Cannelle » dans la barre du haut, puis clique sur « Appeler Cannelle » : il sort te rejoindre.' ] },
          { q: 'Peut-il boire tout seul ?', a: [ 'Oui. S’il a très soif, il va boire de lui-même à son bol, à la fontaine ou à la rivière. Il ne paie jamais l’eau. Personne ne sait comment il fait.' ] }
        ] },
      { id: 'jauges', q: 'Comment savoir s’il a faim, soif ou sommeil ?', a: [
        'Clique sur « Cannelle » dans la barre du haut : tu y vois sa satiété, son eau, son énergie et son humeur. Sur la carte, ses bulles de pensée te donnent aussi des indices (une gamelle, une goutte, un coussin…).',
        'Rien de grave ne lui arrive jamais : un repas, une caresse ou un jeu, et ça repart.' ] },
      { id: 'boude', q: 'Cannelle me boude', a: [
        'Son humeur baisse quand on ne s’occupe pas de lui : pas de visite, pas de caresse, pas de jeu. Elle baisse aussi pendant ton absence. En dessous d’un certain niveau, il boude : il se couche dans son coin, se cache sous sa couverture, refuse parfois la balle.',
        'Procédure officielle de réconciliation : 1) une caresse, 2) une deuxième caresse, parce que la première « ne suffira pas », 3) une balle ou un repas. Il finit toujours par pardonner. Il te le dira.' ],
        s: [
          { q: 'J’ai tout fait et il boude encore', a: [ 'Alors il ne boude pas : il dort. La différence est subtile, même pour nos experts.' ] },
          { q: 'Il a volé mon nugget', a: [ 'Ce n’est pas un vol. D’après nos conditions générales, tout nugget posé à moins de deux mètres de Cannelle lui appartient rétroactivement.' ] }
        ] },
      { id: 'cadeau', q: 'Cannelle ne m’offre plus de cadeau', a: [
        'De temps en temps, Cannelle t’attend assis sur la carte avec un cadeau posé à côté de lui : clique sur le cadeau pour l’ouvrir.',
        'Un cadeau, ça s’offre de bon cœur. S’il n’est pas assez heureux, ou s’il boude, il le garde pour plus tard. Il n’est pas perdu : occupe-toi de lui, et il te l’offrira.',
        'Solution recommandée par 9 vétérinaires sur 10 : caresses, balle, repas. Le dixième vétérinaire était un chat.' ] }
    ] },
    { id: 'jouets', icone: '🎾', nom: 'Jouets, coffre et couverture', articles: [
      { id: 'coffre', q: 'Où sont ses affaires ?', a: [
        'Dans le coffre de Cannelle, posé à côté de sa maison. Clique dessus pour l’ouvrir : tu choisis ce que tu sors sur la carte.',
        'La gamelle, le bol et l’assiette sont à toi dès le début. La balle (80 Nuggets), la couverture (150), le frisbee (200) et le ballon de plage (250) s’achètent dans le coffre, une seule fois.' ],
        s: [
          { q: 'Comment ranger un objet ?', a: [ 'Glisse-le sur le coffre et relâche : le coffre s’ouvre et l’avale.' ] },
          { q: 'J’ai fermé le coffre : mes affaires ont disparu ?', a: [ 'Non. Fermer le coffre ne range rien : ce qui est sorti reste sur la carte.' ] }
        ] },
      { id: 'couverture', q: 'Comment ranger la couverture ?', a: [
        'Double-clique sur la couverture : elle se replie en quatre, là où elle est. Pour la remettre dans le coffre, glisse-la dessus.',
        'Pour t’en servir : attrape-la et pose-la sur Cannelle. Il se glisse dessous, et être bordé lui fait plaisir.' ],
        s: [
          { q: 'Il est parti avec la couverture sur le dos', a: [ 'C’est normal. Il a décidé que c’était une cape.' ] }
        ] },
      { id: 'lancer', q: 'Comment lancer la balle ou le frisbee ?', a: [
        'Attrape le jouet, fais un geste vif avec la souris et relâche pendant que tu bouges : il part dans cette direction. Cannelle court le chercher et te le rapporte dans la gueule.',
        'Le ballon de plage est différent : il est trop gros pour sa gueule, alors il le pousse du museau, et le ballon rebondit sur lui.' ],
        s: [
          { q: 'Il ne veut pas jouer', a: [ 'Il a ses raisons : il pleut, il dort, il est trop bien sous sa couverture, il mange, ou il boude. Réessaie un peu plus tard.' ] },
          { q: 'À quoi sert le panier de basket ?', a: [ 'C’est une décoration de la boutique de la ville, et il marche vraiment : lance la balle d’un geste vif vers le cercle. Elle rebondit sur le panneau… et parfois elle rentre.' ] },
          { q: 'Il ne me rend pas la balle', a: [ 'Notre service juridique confirme que la balle est à lui. Le fait que tu l’aies payée n’entre pas en ligne de compte.' ] }
        ] }
    ] },
    { id: 'ville', icone: '🏡', nom: 'La ville et la carte', articles: [
      { id: 'carte', q: 'Comment me déplacer sur la carte ?', a: [
        'La molette zoome (jusqu’à deux fois plus près), tu glisses pour explorer, et la touche Échap te ramène à la vue d’ensemble.',
        'Chaque bâtiment est une partie du site : clique dessus pour y entrer. Une pastille rouge au-dessus d’un bâtiment signale quelque chose qui t’attend (un booster gratuit, un article à lire, une récompense à récupérer…).' ] },
      { id: 'ameliorer', q: 'Comment faire grandir la ville ?', a: [
        'Ouvre « Boutique » dans la barre du haut. L’onglet « Améliorations » fait passer chaque bâtiment jusqu’au niveau 3 (250 Nuggets, puis 500). L’onglet « Décorations » propose de quoi embellir la carte : tu choisis toi-même où poser chaque décoration.',
        'Une décoration mal placée n’est pas perdue : le bouton « Déplacer » permet de la changer de place.' ],
        s: [
          { q: 'À quoi sert le plancher clôturé ?', a: [ 'C’est le coin de Cannelle : un endroit pour ranger ses affaires. Il y entre par l’ouverture de devant ; les barrières sont de vraies barrières.' ] },
          { q: 'Je ne peux pas poser ma décoration ici', a: [ 'Elle ne peut pas chevaucher un chemin, un bâtiment ou une autre décoration. Essaie un coin d’herbe dégagé : le contour devient vert quand la place est bonne.' ] }
        ] },
      { id: 'meteo', q: 'Pourquoi il pleut sur ma ville ?', a: [
        'Parce qu’il pleut en Belgique. Le ciel de Cannelle World suit le vrai ciel, et le jour et la nuit aussi.',
        'Pour toute réclamation concernant la météo, merci de t’adresser directement à la Belgique.' ] },
      { id: 'quizjour', q: 'Où est le quiz du jour ?', a: [
        'Un bouton « Quiz du jour » apparaît en bas à gauche de la carte. Une seule question par jour, et elle ne se rattrape pas : un quiz manqué est perdu.',
        'L’École propose aussi quatre grands thèmes et un examen final, disponibles quand tu veux.' ] },
      { id: 'cabane', q: 'Qu’y a-t-il dans la vieille cabane ?', a: [
        'Mystère. La trappe est fermée à clé, et Cannelle garde la clé bien cachée. Il ne la donnera qu’à quelqu’un qui aura terminé tout Cannelle World.',
        'À ce jour, aucun joueur au monde n’a réussi à l’ouvrir. Le centre d’aide ne sait pas ce qu’il y a dedans. Le centre d’aide aimerait bien savoir.' ],
        s: [
          { q: 'Donnez-moi juste un indice', a: [ 'Non.' ] },
          { q: 'Et si je secoue la trappe ?', a: [ 'La trappe a été testée contre les secousses, les coups de pied, les supplications et un chihuahua de 6 kg. Elle tient.' ] }
        ] },
      { id: 'defis', q: 'Comment marchent les défis ?', a: [
        'Ils sont à la Salle de sport. Il y en a trois sortes : les défis du jour et le défi de la semaine, qui se renouvellent, et les défis permanents, avec des paliers à atteindre une seule fois. Une fois un palier atteint, pense à réclamer ta récompense.',
        'Un défi non réclamé n’est pas perdu. Il attend. Il te juge un peu, mais il attend.' ] }
    ] },
    { id: 'nuggets', icone: '🍗', nom: 'Nuggets et paiements', articles: [
      { id: 'gagner', q: 'Comment je gagne des Nuggets ?', a: [
        'En jouant : quiz, Triomino, objets cachés de la maison de Cannelle, défis, pétitions signées, articles du journal, publications du réseau, bonus du jour… Cannelle en glisse aussi parfois en cadeau sur la carte, et ses messages (l’enveloppe en haut à droite) en contiennent de temps en temps.',
        'Il n’existe aucune autre méthode. Nous le précisons parce qu’on nous pose la question environ 400 fois par jour, toujours par la même personne.' ],
        s: [
          { q: 'Existe-t-il un code pour avoir des Nuggets infinis ?', a: [ 'Non.' ],
            s: [ { q: 'Vraiment pas ?', a: [ 'Vraiment pas.' ],
              s: [ { q: 'Même pas un tout petit ?', a: [ 'Le service client te remercie pour ta persévérance. La réponse reste non. Cet échange a été enregistré à des fins de formation de Cannelle.' ] } ] } ] }
        ] },
      { id: 'servir', q: 'À quoi servent les Nuggets ?', a: [
        'À améliorer les bâtiments de la ville, à acheter des décorations, des boosters à la Grande Roue, des jouets dans le coffre, de quoi nourrir Cannelle, à faire des achats dans la boutique, à commander une personnalisation et à débloquer les grands jeux de l’Arcade.',
        'Les Nuggets ne sont ni échangeables, ni remboursables, ni comestibles. Ce dernier point fait l’objet d’un désaccord persistant avec la direction.' ] },
      { id: 'reel', q: 'Mes achats sont-ils réels ?', a: [
        'Les paiements sont fictifs : rien n’est jamais réellement facturé nulle part, y compris quand tu « paies par carte ».',
        'Certains produits de la boutique sont en revanche bien réels et peuvent vraiment arriver chez toi. Lesquels ? Le centre d’aide n’est pas autorisé à gâcher la surprise.' ],
        s: [
          { q: 'Je veux être remboursée', a: [ 'Bonne nouvelle : comme tu n’as rien payé, tu es déjà intégralement remboursée. Le délai de traitement a été de 0 jour ouvré.' ],
            s: [ { q: 'Je veux quand même parler à quelqu’un', a: [ 'Nous comprenons. Consulte l’article « Parler à un conseiller ».' ], v: 'conseiller' } ] }
        ] },
      { id: 'abonnement', q: 'Comment résilier Cannelle World Plus ?', a: [
        'Clique sur ton avatar, puis « Abonnement », puis « Résilier l’abonnement ». C’est immédiat.',
        'Oui, c’est tout. Non, il n’y a pas de lettre recommandée, pas de préavis de trois mois, pas de conseiller qui te propose deux mois offerts en pleurant. Nous savons que ça surprend. Nous sommes un site étrange.' ] }
    ] },
    { id: 'cartes', icone: '🃏', nom: 'Cartes, boosters et jeux', articles: [
      { id: 'obtenir', q: 'Comment j’obtiens des cartes pour l’album ?', a: [
        'Les cartes sortent uniquement des boosters, qui s’ouvrent à la Grande Roue. Tu as un booster gratuit chaque jour, et il te donne une carte que tu n’as pas encore (sauf les Légendaires, qui se méritent). L’album, lui, est au Musée.',
        'Aucune carte ne tombe du ciel, ne se cache sous un bâtiment ou ne s’obtient en cliquant très vite. Nous avons vérifié. Plusieurs fois. Quelqu’un a beaucoup cliqué.' ],
        s: [
          { q: 'Je n’ai jamais de Légendaire', a: [ 'C’est le principe d’une Légendaire.' ],
            s: [ { q: 'C’est truqué', a: [ 'Ta réclamation a été transmise au service des Réclamations Concernant le Hasard, qui l’a tirée au sort parmi d’autres et ne l’a pas retenue.' ] } ] }
        ] },
      { id: 'doublon', q: 'Je suis tombée sur une carte que j’avais déjà, c’est perdu ?', a: [
        'Non : un doublon se transforme en fragments. À l’atelier de l’album, les fragments permettent de fabriquer la carte de ton choix qui te manque.',
        'Un doublon n’est donc pas une déception. C’est une déception recyclable.' ] },
      { id: 'arene', q: 'C’est quoi, l’Arène ?', a: [
        'Un jeu de combat avec les cartes de ton album. Chaque victoire rapporte des fragments pour l’atelier, dans la limite des récompenses du jour. Après, tu peux continuer à jouer pour le plaisir.',
        'Aucune carte n’est blessée pendant les combats. Certaines sont vexées.' ] },
      { id: 'grandsjeux', q: 'Pourquoi certains jeux ont un cadenas ?', a: [
        'À l’Arcade, les petits jeux (Morpion, Nuggets Blast, Triomino) sont gratuits. Les grands jeux se débloquent une seule fois avec des Nuggets : ensuite, ils sont à toi pour toujours.',
        'Dans les grands jeux, un bouton « Plein écran » se trouve sous le jeu. Ta partie y est enregistrée par le jeu lui-même.' ] }
    ] },
    { id: 'technique', icone: '🛠️', nom: 'Problèmes techniques', articles: [
      { id: 'bug', q: 'Quelque chose ne marche pas', a: [
        'Avant toute chose, merci de suivre les étapes de diagnostic ci-dessous, dans l’ordre.' ],
        s: [
          { q: 'Étape 1 : as-tu essayé de fermer et de rouvrir le site ?', a: [ 'Si non : fais-le. Si oui : passe à l’étape 2.' ],
            s: [ { q: 'Étape 2 : as-tu essayé de le refaire, mais avec conviction ?', a: [ 'La conviction résout 31 % des pannes. Passe à l’étape 3.' ],
              s: [ { q: 'Étape 3 : Cannelle était-il assis sur le clavier ?', a: [ 'C’est la cause de 58 % des incidents signalés. Déplace délicatement Cannelle. Passe à l’étape 4.' ],
                s: [ { q: 'Étape 4 : le problème est-il toujours là ?', a: [ 'Alors il s’agit d’un problème. Nos équipes te remercient de l’avoir identifié. Pour le signaler, consulte l’article « Parler à un conseiller ».' ], v: 'conseiller' } ] } ] } ] }
        ] },
      { id: 'lent', q: 'Le site est lent', a: [
        'Cannelle World tourne entièrement sur ton ordinateur. Ferme les autres onglets et les autres programmes, puis active « Réduire les animations » dans Paramètres.',
        'S’il reste lent, c’est, techniquement, un peu de ta faute. Nous le disons avec affection.' ] },
      { id: 'son', q: 'Je n’entends rien', a: [
        'Vérifie que « Couper le son » n’est pas coché dans Paramètres, puis le son de ton ordinateur, puis ta vie en général.' ] },
      { id: 'texte', q: 'Le texte est trop petit', a: [
        'Active « Texte plus grand » dans Paramètres. Si c’est encore trop petit, rapproche-toi de l’écran. Si c’est encore trop petit, nous ne pouvons plus rien pour toi, mais Cannelle te trouve courageuse.' ] }
    ] },
    { id: 'contact', icone: '☎️', nom: 'Nous contacter', articles: [
      { id: 'conseiller', q: 'Parler à un conseiller', a: [
        'Nos conseillers sont à ton écoute. Avant de les déranger, sache que 97 % des questions trouvent leur réponse dans ce centre d’aide.',
        'Merci de vérifier que ta question ne figure pas déjà dans l’une de nos rubriques.' ],
        s: [
          { q: 'Ma question n’y figure pas', a: [ 'En es-tu certaine ? Nos articles sont nombreux et certains sont bien cachés.' ],
            s: [ { q: 'Oui, j’en suis certaine', a: [ 'Très bien. As-tu pensé à consulter l’article « Quelque chose ne marche pas » ?' ],
              s: [ { q: 'Oui, je l’ai consulté', a: [ 'Parfait. Pour joindre un conseiller, il te suffit de te rendre dans la rubrique « Nous contacter », puis de choisir « Parler à un conseiller ».' ],
                s: [ { q: 'Mais… j’y suis déjà', a: [ 'En effet. Tu peux donc constater que la rubrique fonctionne. Nous te remercions pour ce retour positif.' ],
                  s: [ { q: 'Je veux un humain', fin: true, a: [ 'Ta demande a bien été prise en compte. Numéro de dossier : NUGGET-000001. Délai de réponse estimé : entre la sieste du matin et la sieste du soir, hors jours de pluie, jours fériés et jours contenant un « i ».' ] } ] } ] } ] } ] },
          { q: 'Quels sont vos horaires ?', a: [ 'Du lundi au dimanche, de la sieste du matin à la sieste du soir. La pause déjeuner dure de 11 h 30 à 16 h. Le goûter est sacré.' ] },
          { q: 'Avez-vous un numéro de téléphone ?', a: [ 'Oui.' ],
            s: [ { q: 'Lequel ?', a: [ 'Cette information est disponible dans l’article « Où trouver notre numéro de téléphone ».' ], v: 'numero' } ] }
        ] },
      { id: 'numero', q: 'Où trouver notre numéro de téléphone', a: [
        'Notre numéro de téléphone figure dans le formulaire de contact.' ],
        s: [ { q: 'Où est le formulaire de contact ?', a: [ 'Le formulaire de contact est accessible depuis l’article « Où trouver le formulaire de contact ».' ], v: 'formulaire' } ] },
      { id: 'formulaire', q: 'Où trouver le formulaire de contact', a: [
        'Le formulaire de contact est réservé aux demandes n’ayant pas trouvé de réponse auprès d’un conseiller.',
        'Pour joindre un conseiller, consulte l’article « Parler à un conseiller ».' ], v: 'conseiller' },
      { id: 'reclamation', q: 'Déposer une réclamation', a: [
        'Toute réclamation doit être rédigée à la patte, en trois exemplaires, et déposée dans la gamelle prévue à cet effet.',
        'Les réclamations sont lues par Cannelle chaque premier lundi du mois, s’il ne pleut pas, s’il a bien mangé et s’il s’en souvient.' ],
        s: [ { q: 'Ma réclamation concerne ce centre d’aide', a: [ 'Nous sommes désolés d’apprendre que notre centre d’aide ne t’a pas aidée. Pour nous aider à mieux t’aider, consulte notre article d’aide « Parler à un conseiller ».' ], v: 'conseiller' } ] }
    ] }
  ];
  const TOTAL = '14 892';
  const SUJETS = ['Une question', 'Un bug sur le site', 'Une idée', 'Une réclamation (rédigée à la patte)', 'Juste dire bonjour'];

  /* ---------- Styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
#af{position:fixed;inset:0;z-index:960;display:none;background:#f4f1ea;color:#2c2118;font-family:Nunito,system-ui,sans-serif;overflow:auto}
#af.on{display:block;animation:afIn .22s ease}
@keyframes afIn{from{opacity:0}to{opacity:1}}
#af *{box-sizing:border-box}
.af-top{background:linear-gradient(135deg,#6b4226,#3a2414);color:#fff7ea;padding:26px 24px 74px;text-align:center;position:relative}
.af-top h1{font:700 2rem/1.2 'Playfair Display',Georgia,serif;margin:0 0 6px;color:#fff7ea!important}
#af button{min-width:0;min-height:0;text-transform:none;letter-spacing:0;width:auto}
#af h2{color:#2c2118!important}
.af-top p{margin:0;opacity:.85;font-size:.95rem}
.af-x{position:absolute;right:20px;top:18px;border:0;background:rgba(255,255,255,.14);color:#fff;border-radius:999px;padding:9px 16px;font:800 .85rem Nunito,sans-serif;cursor:pointer}
.af-x:hover{background:rgba(255,255,255,.26)}
.af-search{max-width:640px;margin:-28px auto 0;position:relative;padding:0 20px}
.af-search input{width:100%;border:0;border-radius:999px;padding:17px 24px;font:600 1rem Nunito,sans-serif;box-shadow:0 12px 30px rgba(50,30,10,.2);outline:none;color:#2c2118}
.af-res{max-width:640px;margin:10px auto 0;padding:0 26px;font-size:.86rem;color:#7a6350;min-height:20px}
.af-wrap{max-width:980px;margin:18px auto 80px;padding:0 20px;display:grid;grid-template-columns:250px 1fr;gap:26px;align-items:start}
.af-nav{position:sticky;top:16px;display:flex;flex-direction:column;gap:6px;background:none;padding:0;box-shadow:none;border:0}
.af-nav button{display:flex;align-items:center;justify-content:flex-start;width:100%!important;gap:10px;text-align:left;box-shadow:none;border:0;background:transparent;border-radius:12px;padding:11px 12px;font:700 .92rem Nunito,sans-serif;color:#4a3628;cursor:pointer}
.af-nav button:hover{background:#ebe4d6}
.af-nav button.on{background:#fff;box-shadow:0 4px 14px rgba(60,40,20,.1);color:#2c2118}
.af-nav small{margin-left:auto;font-weight:700;color:#a08769}
.af-main h2{font:700 1.45rem/1.2 'Playfair Display',Georgia,serif;margin:4px 0 4px}
.af-fil{font-size:.8rem;color:#9a836c;margin-bottom:14px}
.af-item{background:#fff;border-radius:14px;margin-bottom:10px;box-shadow:0 2px 8px rgba(60,40,20,.06);overflow:hidden}
.af-item .af-item{box-shadow:none;border:1px solid #efe6d6;margin:10px 0 0;background:#fdfaf4}
.af-item .af-item .af-item{background:#fff}
.af-q{width:100%!important;box-shadow:none;border-radius:0;display:flex;justify-content:space-between;align-items:center;gap:12px;border:0;background:none;text-align:left;padding:15px 18px;font:800 .95rem Nunito,sans-serif;color:#2c2118;cursor:pointer}
.af-item .af-item .af-q{font-size:.88rem;padding:12px 14px}
.af-q i{font-style:normal;color:#b39a7c;transition:transform .2s ease;flex-shrink:0}
.af-item.open>.af-q i{transform:rotate(180deg)}
.af-a{display:none;padding:0 18px 16px;font-size:.9rem;line-height:1.6;color:#5a4636}
.af-item .af-item .af-a{padding:0 14px 13px;font-size:.86rem}
.af-item.open>.af-a{display:block}
.af-a p{margin:0 0 10px}
.af-lien{border:0;background:none;padding:0;color:#b5642a;font:800 .88rem Nunito,sans-serif;cursor:pointer;text-decoration:underline}
.af-utile{display:flex;align-items:center;gap:10px;margin-top:12px;padding-top:11px;border-top:1px dashed #eadfcb;font-size:.8rem;color:#9a836c;flex-wrap:wrap}
.af-utile button{border:1px solid #e2d5bd;background:#fff;border-radius:999px;padding:5px 12px;cursor:pointer;font:700 .8rem Nunito,sans-serif;color:#5a4636}
.af-pied{margin-top:26px;padding:18px;border-radius:14px;background:#ebe4d6;font-size:.86rem;color:#6b5546;text-align:center}
/* le formulaire */
.af-form{max-width:560px;margin:26px auto 80px;padding:0 20px}
.af-card{background:#fff;border-radius:18px;padding:26px;box-shadow:0 10px 30px rgba(60,40,20,.12)}
.af-card h2{font:700 1.5rem/1.2 'Playfair Display',Georgia,serif;margin:0 0 6px}
.af-card p{margin:0 0 14px;color:#6b5546;font-size:.92rem;line-height:1.5}
.af-card label{display:block;font:800 .82rem Nunito,sans-serif;color:#4a3628;margin:12px 0 5px}
.af-card select,.af-card textarea{width:100%;border:1.5px solid #e2d5bd;border-radius:12px;padding:11px 13px;font:600 .95rem Nunito,sans-serif;color:#2c2118;background:#fffdf9;outline:none;resize:vertical}
.af-card select:focus,.af-card textarea:focus{border-color:#c98a4b}
.af-envoyer{margin-top:16px;border:0;border-radius:999px;padding:13px 24px;font:800 1rem Nunito,sans-serif;color:#fff;background:linear-gradient(180deg,#d98a2b,#b5642a);cursor:pointer;box-shadow:0 8px 18px rgba(181,100,42,.3)}
.af-envoyer:disabled{background:#d9c8b3;box-shadow:none;cursor:not-allowed}
.af-coord{margin-top:18px;padding-top:16px;border-top:1px solid #f0e6d4;display:grid;gap:8px;font-size:.92rem}
.af-coord a{color:#2c2118;text-decoration:none;font-weight:800}
.af-retour{border:0;background:none;color:#8a6f55;font:800 .86rem Nunito,sans-serif;cursor:pointer;margin-bottom:12px;padding:0}
.af-note{font-family:'Courier New',monospace;font-size:.76rem;color:#a08769;margin-top:14px}
/* le message de l'inconnu (même allure que dans les pétitions) */
.af-inc{position:fixed;bottom:24px;right:24px;z-index:970;width:min(320px,calc(100vw - 32px));background:#14100c;border:1px solid #3a2f22;border-radius:12px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,.5);animation:afPop .3s cubic-bezier(.2,.9,.3,1.2),afGlitch 2.8s infinite}
@keyframes afPop{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}
@keyframes afGlitch{0%,90%,100%{opacity:1;transform:translate(0,0);filter:none}91%{opacity:.75;transform:translate(-2px,0);filter:hue-rotate(40deg)}93%{opacity:1;transform:translate(2px,0);filter:none}95%{opacity:.85;transform:translate(0,1px);filter:hue-rotate(-30deg)}97%{opacity:1;transform:translate(-1px,0);filter:none}}
.af-inc-head{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#1e1810;border-bottom:1px solid #3a2f22}
.af-inc-av{position:relative;width:26px;height:26px;border-radius:50%;background:#3a2f22;color:#E8B84B;font:800 .9rem 'Courier New',monospace;display:flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden}
.af-inc-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.af-inc-from{flex:1;font:700 .74rem 'Courier New',monospace;color:#a8916f}
.af-inc-x{background:none;border:0;color:#6a5a42;cursor:pointer;font-size:.9rem;padding:2px 4px;line-height:1}
.af-inc-x:hover{color:#E8B84B}
.af-inc-body{padding:12px;font:.78rem/1.5 'Courier New',monospace;color:#d8cdb8}
.af-inc-go{display:block;width:calc(100% - 24px)!important;margin:0 12px 12px;border:1px solid #E8B84B;background:transparent;color:#E8B84B;border-radius:8px;padding:9px 10px;font:700 .78rem 'Courier New',monospace;cursor:pointer}
.af-inc-go:hover{background:#E8B84B;color:#14100c}
@media (max-width:760px){.af-wrap{grid-template-columns:1fr}.af-nav{position:static;flex-direction:row;flex-wrap:wrap}}
@media (prefers-reduced-motion:reduce){.af-inc{animation:none}}
`;
  document.head.append(css);

  /* ---------- Construction ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tous = []; // tous les articles de premier niveau, pour les liens « consulte l'article… »
  for (const r of RUBRIQUES) for (const a of r.articles) tous.push({ ...a, rubrique: r.id });
  const trouver = id => tous.find(a => a.id === id);

  let racine = null, rubrique = RUBRIQUES[0].id, minuteur = null, popup = null, vue = 'aide';

  function bloc(it, premier) {
    const cible = it.v && trouver(it.v);
    return `<div class="af-item"${it.id ? ` data-art="${it.id}"` : ''}${it.fin ? ' data-fin="1"' : ''}>
      <button type="button" class="af-q">${esc(it.q)}<i>▾</i></button>
      <div class="af-a">${it.a.map(p => `<p>${esc(p)}</p>`).join('')}
        ${cible ? `<p><button type="button" class="af-lien" data-va="${cible.id}">→ ${esc(cible.q)}</button></p>` : ''}
        ${(it.s || []).map(s => bloc(s, false)).join('')}
        ${premier ? `<div class="af-utile">Cet article t’a-t-il été utile ? <button type="button" data-avis="oui">👍 Oui</button><button type="button" data-avis="non">👎 Non</button><span></span></div>` : ''}
      </div></div>`;
  }
  function dessinerAide(ouvrir) {
    const r = RUBRIQUES.find(x => x.id === rubrique) || RUBRIQUES[0];
    racine.innerHTML = `
      <div class="af-top"><button type="button" class="af-x">✕ Fermer</button>
        <h1>Centre d’aide Cannelle World</h1><p>Comment pouvons-nous t’aider à trouver comment nous pouvons t’aider ?</p></div>
      <div class="af-search"><input type="search" placeholder="Rechercher parmi ${TOTAL} articles…" aria-label="Rechercher dans le centre d’aide"></div>
      <div class="af-res" role="status"></div>
      <div class="af-wrap">
        <div class="af-nav">${RUBRIQUES.map(x => `<button type="button" data-rub="${x.id}" class="${x.id === r.id ? 'on' : ''}"><span>${x.icone}</span>${esc(x.nom)}<small>${x.articles.length}</small></button>`).join('')}</div>
        <div class="af-main">
          <div class="af-fil">Centre d’aide › ${esc(r.nom)}</div>
          <h2>${esc(r.nom)}</h2>
          ${r.articles.map(a => bloc(a, true)).join('')}
          <div class="af-pied">Tu n’as pas trouvé ta réponse ? <button type="button" class="af-lien" data-va="conseiller">Consulte l’article « Parler à un conseiller »</button>.</div>
        </div>
      </div>`;
    if (ouvrir) { const el = racine.querySelector(`[data-art="${ouvrir}"]`); if (el) { el.classList.add('open'); el.scrollIntoView({ block: 'center' }); } }
    else racine.scrollTop = 0;
  }
  function dessinerFormulaire() {
    vue = 'formulaire'; fermerInconnu();
    racine.innerHTML = `
      <div class="af-top" style="padding-bottom:30px"><button type="button" class="af-x">✕ Fermer</button><h1>Nous écrire</h1><p>Le vrai formulaire. Celui qui arrive vraiment chez un humain.</p></div>
      <div class="af-form">
        <button type="button" class="af-retour">← Retourner me perdre dans le centre d’aide</button>
        <div class="af-card">
          <h2>Formulaire de contact</h2>
          <p>Écris ton message : il part directement chez l’humain qui s’occupe de Cannelle World.</p>
          <label for="af-sujet">C’est à propos de quoi ?</label>
          <select id="af-sujet">${SUJETS.map(s => `<option>${esc(s)}</option>`).join('')}</select>
          <label for="af-msg">Ton message</label>
          <textarea id="af-msg" rows="6" maxlength="1800" placeholder="Raconte-moi tout…"></textarea>
          <button type="button" class="af-envoyer" disabled>Envoyer</button>
          <div class="af-coord">
            <div>📞 <a href="tel:+33666435500">06 66 43 55 00</a></div>
            <div>✉️ <a href="mailto:cannelleworld@gmail.com">cannelleworld@gmail.com</a></div>
            <div>🕐 Du lundi au dimanche, de la sieste du matin à la sieste du soir.</div>
          </div>
          <div class="af-note">accès ouvert par inconnu_92 · de rien.</div>
        </div>
      </div>`;
    racine.scrollTop = 0;
    const msg = racine.querySelector('#af-msg'), btn = racine.querySelector('.af-envoyer');
    msg.addEventListener('input', () => { btn.disabled = msg.value.trim().length < 2; });
    btn.addEventListener('click', () => {
      const sujet = racine.querySelector('#af-sujet').value, texte = msg.value.trim(); if (texte.length < 2) return;
      btn.disabled = true;
      try { window.cannelleNotifyLouis?.('Formulaire de contact', sujet + ' — ' + texte); } catch (_) {}
      racine.querySelector('.af-card').innerHTML = `<h2>Message envoyé 💌</h2>
        <p>Ton message est parti. Un humain (un vrai, avec des pouces) va le lire et te répondre.</p>
        <p>S’il n’y a pas internet pour l’instant, il partira tout seul dès que la connexion reviendra.</p>
        <button type="button" class="af-envoyer af-fin">Retour au site</button>
        <div class="af-note">inconnu_92 : tu vois, c’était pas compliqué.</div>`;
      racine.querySelector('.af-fin').addEventListener('click', fermer);
    });
    setTimeout(() => msg.focus(), 60);
  }

  /* ---------- Le message de l'inconnu ---------- */
  function fermerInconnu() { clearTimeout(minuteur); minuteur = null; popup?.remove(); popup = null; }
  const dejaVu = () => { try { return localStorage.getItem(VU) === '1'; } catch (_) { return false; } };
  function inconnu() {
    if (popup || vue !== 'aide' || !racine?.classList.contains('on')) return;
    try { localStorage.setItem(VU, '1'); } catch (_) {}
    popup = document.createElement('div'); popup.className = 'af-inc'; popup.setAttribute('role', 'dialog'); popup.setAttribute('aria-label', 'Message de inconnu_92');
    popup.innerHTML = `<div class="af-inc-head"><span class="af-inc-av"><img src="${AVATAR}" alt="" onerror="this.style.display='none'"><span>?</span></span><span class="af-inc-from">inconnu_92</span><button type="button" class="af-inc-x" aria-label="Fermer">✕</button></div>
      <div class="af-inc-body">Je sais que ça te saoule de devoir chercher partout alors que tu veux juste parler à un humain. Tiens : clique sur ce bouton, tu arrives direct sur le formulaire de contact.</div>
      <button type="button" class="af-inc-go">&gt; Ouvrir le formulaire de contact</button>`;
    document.body.append(popup);
    popup.querySelector('.af-inc-x').addEventListener('click', () => { popup?.remove(); popup = null; });
    popup.querySelector('.af-inc-go').addEventListener('click', dessinerFormulaire);
  }

  /* ---------- Ouvrir / fermer ---------- */
  function monter() {
    if (racine) return;
    racine = document.createElement('div'); racine.id = 'af'; racine.setAttribute('role', 'dialog'); racine.setAttribute('aria-label', 'Centre d’aide');
    document.body.append(racine);
    racine.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.classList.contains('af-x')) return fermer();
      if (t.classList.contains('af-retour')) { vue = 'aide'; dessinerAide(); return; }
      if (t.classList.contains('af-q')) {
        const it = t.parentElement, ouvert = it.classList.toggle('open');
        // L'inconnu n'arrive qu'au bout de la boucle « Parler à un conseiller » : la dernière réponse lue, il laisse trois secondes.
        // Une fois qu'il est venu une première fois, il revient dès qu'on rouvre « Parler à un conseiller ».
        if (ouvert && (it.dataset.fin || (it.dataset.art === 'conseiller' && dejaVu()))) { clearTimeout(minuteur); minuteur = setTimeout(inconnu, DELAI_INCONNU); }
        return;
      }
      if (t.dataset.rub) { rubrique = t.dataset.rub; return dessinerAide(); }
      if (t.dataset.va) { const a = trouver(t.dataset.va); if (a) { rubrique = a.rubrique; dessinerAide(a.id); } return; }
      if (t.dataset.avis) { t.parentElement.querySelector('span').textContent = t.dataset.avis === 'oui' ? 'Merci ! Ton avis a été transmis à Cannelle, qui dort.' : 'Désolés. Pour nous dire pourquoi, consulte l’article « Parler à un conseiller ».'; return; }
    });
    racine.addEventListener('input', e => {
      if (e.target.type !== 'search') return;
      const v = e.target.value.trim(), out = racine.querySelector('.af-res');
      if (!v) { out.textContent = ''; return; }
      const n = v.toLowerCase(), t = tous.filter(a => (a.q + ' ' + a.a.join(' ')).toLowerCase().includes(n)).slice(0, 3);
      out.innerHTML = t.length
        ? `${t.length} résultat${t.length > 1 ? 's' : ''} sur ${TOTAL} articles : ` + t.map(a => `<button type="button" class="af-lien" data-va="${a.id}">${esc(a.q)}</button>`).join(' · ')
        : `0 résultat pour « ${esc(v)} ». As-tu essayé « nugget » ? Sinon, <button type="button" class="af-lien" data-va="conseiller">parle à un conseiller</button>.`;
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && racine.classList.contains('on')) fermer(); });
  }
  function ouvrir(article) {
    monter();
    try { document.getElementById('ps-overlay')?.classList.remove('active'); } catch (_) {}
    vue = 'aide'; const a = article && trouver(article); if (a) rubrique = a.rubrique; else rubrique = RUBRIQUES[0].id;
    dessinerAide(a ? a.id : null);
    racine.classList.add('on');
    fermerInconnu();
  }
  function fermer() { fermerInconnu(); racine?.classList.remove('on'); }

  window.CannelleAide = { ouvrir, fermer, formulaire() { ouvrir(); dessinerFormulaire(); }, ouvert: () => !!racine?.classList.contains('on') };
})();
