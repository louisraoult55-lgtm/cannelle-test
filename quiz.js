/* ============================================================
   CANNELLE WORLD — QUIZ (GRANDS THÈMES)
   Fichier 100% autonome : injecte son propre CSS et son propre
   HTML dans la section #quiz au chargement. index.html et
   style.css n'ont jamais besoin d'être modifiés.

   ------------------------------------------------------------
   PRINCIPE : 4 grands thèmes de 100 questions chacun (voir
   MGZ_THEMES plus bas). Difficulté qui monte
   progressivement sur le parcours (facile puis moyen puis
   difficile, voir le champ "level" de chaque question), l'ordre
   n'étant mélangé qu'À L'INTÉRIEUR de chaque palier, à chaque
   tentative. 3 erreurs autorisées sur l'ensemble du parcours, la
   4ème renvoie au tout début, sauf si on paie en Nuggets pour
   reprendre pile où on en était. Une explication de plusieurs
   lignes suit chaque réponse.

   Le quiz du jour NE VIT PAS sur cette page : il apparaît en
   popup ailleurs sur le site, juste après la récompense de
   connexion quotidienne (voir window.cannelleOpenDailyQuiz, et
   le petit branchement dans bonus-quotidien.js). Sur cette page,
   on ne voit que son HISTORIQUE (calendrier, taux en direct,
   paliers de récompense) — jamais de bouton pour le déclencher
   ici, ce n'est pas le but.

   Une note finale sur 100 (80% examen final + 20% quiz du jour)
   donne une mention unique — pas une progression, une vraie note
   d'examen qui peut monter ou descendre selon les scores. Un
   message d'accueil explique tout ça à la toute première visite
   de cet onglet, rouvrable à tout moment via le bouton "?".

   AJOUTER UN THÈME : rajoute une entrée dans MGZ_THEMES ci-dessous.
   AJOUTER DES QUESTIONS AU QUIZ DU JOUR : rajoute dans MGZ_DAILY_POOL
   (83 questions, une par jour hors premier jour et paliers).
   ============================================================ */

(function () {
  'use strict';

  function mgzEscape(str) {
    return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  // Comme mgzEscape, mais reconnaît en plus une syntaxe **gras** toute simple
  // dans le texte source et la transforme en vraie mise en gras HTML — utilisé
  // uniquement pour les textes d'explication, jamais pour les questions/options.
  function mgzFormatExplain(str) {
    return mgzEscape(str).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }
  function mgzShuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // Assombrit une couleur hexadécimale d'un certain montant — sert à construire un
  // dégradé à deux teintes à partir de la seule couleur du thème (pas besoin d'en
  // stocker une deuxième à la main).
  function mgzDarken(hex, amount) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - amount);
    const g = Math.max(0, ((num >> 8) & 0xff) - amount);
    const b = Math.max(0, (num & 0xff) - amount);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // Image d'illustration optionnelle au-dessus de l'explication d'une question —
  // format paysage. Convention : images/quiz/lecons/geographie/q<N>.webp,
  // et images/quiz/lecons/<autre-thème>/q<N>.webp,
  // où N est le numéro de la question DANS SA BANQUE de 90-100 (1 pour la
  // première question du tableau MGZ_THEMES[clé].questions, pas dans l'ordre de
  // jeu mélangé). Purement optionnelle : si le fichier n'existe pas, l'espace
  // image se referme tout seul sans rien casser, pas de silhouette de repli.
  function mgzLessonImagePath(themeKey, qIndex) {
    const extension = 'webp';
    const number = themeKey === 'animaux' && qIndex === 99 ? 7 : qIndex + 1;
    // Dossiers réels des images : la banque Génétique refaite est dans genetique-v2,
    // la banque Histoire refaite est dans histoire (images du 5 novembre 2026,
    // alignées sur les 100 questions actuelles).
    const folder = { genetique: 'genetique-v2' }[themeKey] || themeKey;
    return `images/quiz/lecons/${folder}/q${number}.${extension}`;
  }
  function mgzLessonImageHtml(themeKey, qIndex) {
    const path = mgzLessonImagePath(themeKey, qIndex);
    const fallback = themeKey === 'geographie'
      ? ` data-mgz-lesson-fallback="${path.replace(/\.webp$/, '.png')}"` : '';
    return `<img src="${path}" class="mgz-lesson-image" alt="" loading="lazy" decoding="async" data-mgz-lesson-img${fallback}>`;
  }
  function mgzWireLessonImages(container) {
    container.querySelectorAll('[data-mgz-lesson-img]').forEach(img => {
      const onError = () => {
        const fallback = img.dataset.mgzLessonFallback;
        if (fallback) {
          delete img.dataset.mgzLessonFallback;
          img.src = fallback;
        } else {
          img.removeEventListener('error', onError);
          img.remove();
        }
      };
      img.addEventListener('error', onError);
    });
  }

  /* ============================================================
     1. LES 4 GRANDS THÈMES
     100 questions chacun, 20 par niveau. Chaque question a une
     explication de plusieurs lignes, pensée pour être intéressante
     à lire, pas juste une justification expédiée.
     ============================================================ */

  const MGZ_THEMES = {
    animaux: {
      label: 'Animaux',
      img: 'theme-animaux.jpg',
      color: '#E0A527',
      sub: 'Le règne animal, sous toutes ses coutures.',
      bankVersion: 'animaux-2026-11-02',
      questions: [
        {
          q: "Combien de pattes possède une araignée ?",
          options: ["6", "8", "10", "4"],
          correct: 1,
          level: 'facile',
          cat: 'classiques',
          explain: "Une araignée possède toujours **8 pattes**, ce qui la distingue immédiatement des insectes, **qui n'en ont que 6**. C'est d'ailleurs ce critère très simple qui permet de savoir en un coup d'œil qu'une araignée n'est pas un insecte, mais fait partie d'un groupe à part, celui des arachnides."
        },
        {
          q: "Quel animal est surnommé le « roi de la savane » ?",
          options: ["L'éléphant", "Le lion", "Le rhinocéros", "La girafe"],
          correct: 1,
          level: 'facile',
          cat: 'classiques',
          explain: "**Le lion** est surnommé le « roi de la savane », même s'il n'est pas l'animal le plus puissant de la savane : l'éléphant, par exemple, est bien plus fort que lui. Ce surnom vient surtout de son allure imposante et de sa crinière, mais aussi du fait qu'il vit en groupe organisé, **le seul félin à chasser aussi souvent en équipe**."
        },
        {
          q: "Quel insecte produit le miel que l'on mange ?",
          options: ["La guêpe", "L'abeille", "Le bourdon", "La fourmi"],
          correct: 1,
          level: 'facile',
          cat: 'classiques',
          explain: "**L'abeille fabrique le miel** à partir du nectar des fleurs, qu'elle transforme et stocke dans sa ruche pour nourrir toute la colonie pendant l'hiver. Il suffirait d'**environ 30 g de miel** pour fournir à une abeille l'énergie d'un tour de la Terre, un travail collectif immense pour un aussi petit insecte."
        },
        {
          q: "Combien de bosses possède un dromadaire ?",
          options: ["1", "2", "3", "0"],
          correct: 0,
          level: 'facile',
          cat: 'classiques',
          explain: "Le dromadaire ne possède qu'**une seule bosse**, **contrairement au chameau qui en a deux** : un bon moyen mnémotechnique : posé sur le dos, le D de « dromadaire » dessine une bosse, et le B de « chameau de Bactriane » en dessine deux."
        },
        {
          q: "Quel est le plus gros animal terrestre vivant aujourd'hui ?",
          options: ["Le rhinocéros", "L'éléphant d'Afrique", "L'hippopotame", "La girafe"],
          correct: 1,
          level: 'facile',
          cat: 'classiques',
          explain: "L'éléphant d'Afrique est le plus grand animal terrestre encore vivant aujourd'hui, un adulte pesant le plus souvent **4,5 à 6 tonnes**, et certains mâles bien davantage. Malgré cette taille immense, il ne mange que des plantes, passant jusqu'à **16 heures par jour** à se nourrir pour subvenir à ses besoins énergétiques colossaux."
        },
        {
          q: "Quel oiseau, incapable de voler, vit surtout dans l'hémisphère sud et se déplace en se dandinant ?",
          options: ["Le pélican", "Le manchot", "L'albatros", "Le cormoran"],
          correct: 1,
          level: 'facile',
          cat: 'classiques',
          explain: "**Le manchot** ne peut pas voler dans les airs, mais c'est un **excellent nageur** qui utilise ses ailes transformées en nageoires pour se propulser sous l'eau. Sa démarche en se dandinant sur la terre ferme contraste complètement avec son agilité une fois dans l'océan."
        },
        {
          q: "Quel animal est souvent surnommé « le meilleur ami de l'homme » ?",
          options: ["Le chat", "Le chien", "Le cheval", "Le lapin"],
          correct: 1,
          level: 'facile',
          cat: 'chihuahua',
          explain: "Le chien est domestiqué depuis au moins **15 000 ans**, ce qui en fait **le tout premier animal domestiqué par l'être humain**, bien avant même l'agriculture. Cette longue histoire commune explique en partie pourquoi le chien reste aujourd'hui si doué pour comprendre les émotions humaines, mieux que presque n'importe quel autre animal."
        },
        {
          q: "Quel est l'animal terrestre le plus rapide au monde ?",
          options: ["Le lion", "Le guépard", "L'antilope", "Le cheval"],
          correct: 1,
          level: 'facile',
          cat: 'classiques',
          explain: "Le guépard peut atteindre **environ 100 km/h** en quelques secondes seulement, ce qui en fait l'animal terrestre le plus rapide du monde, bien plus rapide qu'une voiture qui démarre. Cet effort est toutefois si intense qu'il ne peut le maintenir que sur **une trentaine de secondes** avant de devoir s'arrêter pour reprendre son souffle."
        },
        {
          q: "De quel pays vient à l'origine la race du chihuahua, comme Cannelle ?",
          options: ["L'Espagne", "Le Mexique", "Le Pérou", "Le Portugal"],
          correct: 1,
          level: 'facile',
          cat: 'chihuahua',
          explain: "Le chihuahua tient son nom de **l'État mexicain de Chihuahua**, où la race a été redécouverte au 19e siècle avant de se répandre dans le monde entier. On pense que ses ancêtres remontent à un petit chien déjà présent chez les **civilisations précolombiennes**, plusieurs siècles avant l'arrivée des Européens."
        },
        {
          q: "Le chihuahua fait partie de quelle grande catégorie de chiens, regroupant les races de très petite taille ?",
          options: ["Les chiens de berger", "Les chiens de compagnie miniatures (toy)", "Les chiens de chasse", "Les chiens de garde"],
          correct: 1,
          level: 'facile',
          cat: 'chihuahua',
          explain: "Le chihuahua fait partie des **chiens de compagnie miniatures**, souvent appelés « toy », qui regroupe les races les plus petites, généralement adoptées comme chiens de compagnie plutôt que pour le travail ou la garde. C'est aujourd'hui l'une des plus petites races de chien au monde, avec certains adultes **ne dépassant pas 2 kg**."
        },
        {
          q: "Quel animal de la ferme donne le lait que l'on boit le plus couramment ?",
          options: ["La chèvre", "La vache", "La brebis", "La jument"],
          correct: 1,
          level: 'facile',
          cat: 'ferme',
          explain: "**La vache est de très loin l'animal le plus utilisé dans le monde** pour la production de lait destiné à la consommation humaine, une seule vache laitière pouvant produire plus de **25 litres de lait par jour**. Le lait de chèvre ou de brebis reste consommé, mais en quantités bien plus modestes à l'échelle mondiale."
        },
        {
          q: "Quel animal de la ferme pond les œufs que l'on mange le plus souvent ?",
          options: ["Le canard", "La poule", "L'oie", "La caille"],
          correct: 1,
          level: 'facile',
          cat: 'ferme',
          explain: "En élevage, **la poule** pond presque un œuf par jour (280 à 320 par an), ce qui en fait de loin la principale source d'œufs consommés dans le monde. Une poule peut d'ailleurs pondre un œuf même sans la présence d'un coq : cet œuf ne sera simplement **jamais fécondé** et ne pourra donc jamais donner de poussin."
        },
        {
          q: "Quel animal de la ferme est le plus connu pour sa laine ?",
          options: ["Le mouton", "La chèvre", "Le lama", "Le lapin angora"],
          correct: 0,
          level: 'facile',
          cat: 'ferme',
          explain: "**Le mouton** est élevé depuis des millénaires, longtemps pour sa laine, même si en France il l'est aujourd'hui surtout pour sa viande ou son lait, une toison qui continue de pousser toute sa vie et doit être tondue **au moins une fois par an**. Sans cette tonte régulière, un mouton pourrait accumuler une quantité de laine si importante qu'elle finirait par gêner ses mouvements."
        },
        {
          q: "Comment appelle-t-on le petit du cochon ?",
          options: ["Le porcelet", "Le goret", "Les deux sont corrects", "Le marcassin"],
          correct: 2,
          level: 'facile',
          cat: 'ferme',
          explain: "Le petit du cochon peut être appelé aussi bien **« porcelet » que « goret »**, les deux termes étant corrects et couramment utilisés selon les régions. Une truie (la femelle du cochon) peut donner naissance à **une quinzaine de porcelets** en une seule portée, parfois davantage."
        },
        {
          q: "Si un chien inconnu s'approche de toi en grognant, que vaut-il mieux éviter de faire ?",
          options: ["Rester immobile", "Le fixer dans les yeux et courir", "Détourner le regard", "Reculer lentement"],
          correct: 1,
          level: 'facile',
          cat: 'chihuahua',
          explain: "Fixer un chien inquiet droit dans les yeux peut être perçu comme **un défi ou une menace**, et courir déclenche presque automatiquement son instinct de poursuite, même chez un chien qui n'avait pas forcément l'intention d'attaquer. Rester calme et immobile, éviter le contact visuel direct, puis **reculer lentement** une fois le chien calmé, reste la meilleure attitude."
        },
        {
          q: "Que vaut-il mieux faire si une abeille vole près de toi ?",
          options: ["L'agiter pour la chasser", "Rester calme et immobile", "Courir en criant", "La frapper"],
          correct: 1,
          level: 'facile',
          cat: 'securite',
          explain: "Une abeille ne pique généralement que si elle se sent menacée, donc **rester calme et immobile**, ou s'éloigner lentement, réduit fortement le risque de piqûre. Agiter les bras ou paniquer, à l'inverse, peut être **interprété par l'abeille comme une attaque** et la pousser à se défendre."
        },
        {
          q: "Pourquoi vaut-il mieux ne jamais nourrir les animaux sauvages que l'on croise en promenade ?",
          options: ["Ça n'a aucune importance", "Ça peut les rendre dépendants et parfois agressifs", "Ils n'aiment pas notre nourriture", "C'est interdit par la loi partout"],
          correct: 1,
          level: 'facile',
          cat: 'securite',
          explain: "Nourrir un animal sauvage peut le rendre **dépendant de l'être humain** pour se nourrir et l'habituer à s'approcher dangereusement près des habitations ou des visiteurs, ce qui finit parfois par **le rendre agressif** ou par mettre sa propre survie en danger. C'est pour cette raison que la plupart des parcs naturels déconseillent fortement cette pratique, même quand l'intention de départ est bienveillante."
        },
        {
          q: "Si tu trouves un jeune animal sauvage apparemment seul dans la nature, que vaut-il mieux faire ?",
          options: ["Le ramener chez soi immédiatement", "Ne pas le toucher, la mère n'est souvent pas loin", "Le nourrir tout de suite", "L'emmener au premier vétérinaire venu"],
          correct: 1,
          level: 'facile',
          cat: 'securite',
          explain: "De nombreux jeunes animaux sauvages, comme les faons, sont volontairement **laissés seuls par leur mère pendant plusieurs heures** pour éviter d'attirer des prédateurs, et celle-ci revient généralement discrètement dès que le danger (souvent l'humain lui-même) s'éloigne. Toucher un faon peut aussi laisser **une odeur humaine** et pousser la mère à le rejeter. S'il est blessé, on appelle un centre de sauvegarde sans le déplacer."
        },
        {
          q: "Combien de temps peut vivre un chihuahua en bonne santé ?",
          options: ["Environ 5 à 8 ans", "Environ 14 à 18 ans", "Environ 25 ans", "Environ 3 ans"],
          correct: 1,
          level: 'facile',
          cat: 'chihuahua',
          explain: "Bien soigné, un chihuahua peut vivre **14 à 18 ans**, plus que beaucoup de grandes races, même si une étude britannique a mesuré une espérance de vie bien plus basse, bien au-delà de la moyenne de nombreuses races plus grandes. Cette longévité s'expliquerait en partie par sa petite taille : chez les chiens, **plus une race est petite, plus son espérance de vie a tendance à être longue**."
        },
        {
          q: "Que faut-il faire si l'on aperçoit un ours immobile en pleine nature ?",
          options: ["Courir aussi vite que possible", "S'éloigner lentement de côté, sans courir, en parlant calmement", "Grimper immédiatement à un arbre", "Faire le mort tout de suite"],
          correct: 1,
          level: 'facile',
          cat: 'securite',
          explain: "Courir devant un ours peut déclencher son instinct de poursuite, un animal **bien plus rapide que n'importe quel être humain** sur de courtes distances. La règle est de **s'éloigner lentement et de côté** en gardant l'ours à l'œil et en parlant calmement. S'il vous suit, on s'arrête et on ne bouge plus."
        },
        {
          q: "Quel animal peut dormir debout grâce à un système qui verrouille ses pattes ?",
          options: ["La vache", "Le cheval", "Le mouton", "La chèvre"],
          correct: 1,
          level: 'moyen',
          cat: 'classiques',
          explain: "Le cheval peut dormir debout grâce à un système d'articulations et de ligaments qui **verrouille ses pattes sans effort musculaire**, un peu comme un mécanisme de blocage naturel. Il a toutefois besoin de s'allonger de temps en temps pour atteindre un **sommeil paradoxal**, généralement pendant de courtes périodes où il se sent en toute sécurité."
        },
        {
          q: "Parmi les grands félins, lesquels sont réellement capables de rugir (contrairement au guépard ou au puma) ?",
          options: ["Le lion, le tigre, le léopard et le jaguar", "Tous les félins sans exception", "Seul le lion", "Le lion et le tigre uniquement"],
          correct: 0,
          level: 'moyen',
          cat: 'classiques',
          explain: "Seuls quatre grands félins (**le lion, le tigre, le léopard et le jaguar**) possèdent une structure particulière du larynx qui leur permet de rugir. Le guépard et le puma, souvent imaginés comme de grands félins classiques, ne peuvent pas rugir : leur larynx ressemble à celui des petits félins."
        },
        {
          q: "Combien de temps une tortue marine peut-elle rester sous l'eau sans remonter respirer ?",
          options: ["Quelques minutes", "Plusieurs heures", "Une journée entière", "Elle respire sous l'eau en permanence"],
          correct: 1,
          level: 'moyen',
          cat: 'classiques',
          explain: "Certaines tortues marines peuvent retenir leur respiration **plusieurs heures** lorsqu'elles se reposent tranquillement au fond de l'eau, en ralentissant considérablement leur rythme cardiaque. Lorsqu'elles nagent activement, en revanche, elles doivent remonter respirer bien plus fréquemment, en général **toutes les 20 à 40 minutes**."
        },
        {
          q: "Pourquoi le caméléon change-t-il principalement de couleur, contrairement à une idée reçue très répandue ?",
          options: ["Uniquement pour se camoufler", "Pour communiquer et réguler sa température", "Par hasard, sans raison précise", "Uniquement quand il a peur"],
          correct: 1,
          level: 'moyen',
          cat: 'classiques',
          explain: "Contrairement à l'idée reçue selon laquelle le caméléon changerait de couleur uniquement pour se fondre dans son environnement, il le fait surtout pour communiquer avec d'autres caméléons (**séduction, avertissement**) et pour **réguler sa température corporelle** en absorbant plus ou moins de chaleur. Chez plusieurs espèces au moins, le camouflage n'est pas la raison principale du changement."
        },
        {
          q: "Quel est le seul oiseau connu capable de voler vers l'arrière de façon soutenue ?",
          options: ["Le moineau", "Le colibri", "L'hirondelle", "Le martinet"],
          correct: 1,
          level: 'moyen',
          cat: 'classiques',
          explain: "Grâce à une articulation d'épaule unique qui fait pivoter ses ailes presque à **180 degrés**, le colibri est le seul oiseau capable de **voler vers l'arrière** de façon soutenue, un peu comme un petit hélicoptère. Cette agilité extrême lui permet de faire du surplace devant une fleur le temps d'y prélever son nectar avec sa longue langue."
        },
        {
          q: "Quel animal marin possède un sang bleu, à cause du cuivre plutôt que du fer présent chez la plupart des animaux ?",
          options: ["Le requin", "Le poulpe", "Le dauphin", "Le thon"],
          correct: 1,
          level: 'moyen',
          cat: 'classiques',
          explain: "Le poulpe (aussi appelé pieuvre) utilise une molécule à base de cuivre, l'**hémocyanine**, pour transporter l'oxygène dans son sang, ce qui lui donne une teinte bleue plutôt que le rouge habituel dû au fer de l'hémoglobine chez l'être humain. Cette particularité serait mieux adaptée aux **eaux froides et pauvres en oxygène** où vivent de nombreuses espèces de poulpes."
        },
        {
          q: "Quel mammifère australien à bec de canard pond des œufs plutôt que de mettre bas ?",
          options: ["Le tatou", "L'ornithorynque", "Le pangolin", "Le fourmilier"],
          correct: 1,
          level: 'moyen',
          cat: 'classiques',
          explain: "**L'ornithorynque**, originaire d'Australie, est l'un des rares mammifères à pondre des œufs plutôt qu'à donner naissance à des petits déjà formés. Il cumule d'ailleurs plusieurs particularités étonnantes pour un mammifère : **un bec de canard, des pattes palmées, et même un venin** chez les mâles, ce qui en a longtemps fait un véritable casse-tête pour les naturalistes."
        },
        {
          q: "Quel type d'animal, comme le lézard ou le gecko, est capable de faire repousser sa queue s'il la perd ?",
          options: ["Certains reptiles", "Tous les mammifères", "Uniquement les serpents", "Aucun animal ne peut faire ça"],
          correct: 0,
          level: 'moyen',
          cat: 'classiques',
          explain: "Plusieurs espèces de lézards et de geckos peuvent volontairement détacher leur queue lorsqu'un prédateur les attrape par cette partie du corps, une technique de défense appelée **autotomie**. **La queue continue même de remuer seule** pendant quelques instants pour détourner l'attention du prédateur, le temps que le lézard s'échappe, avant de repousser progressivement, bien que généralement plus courte qu'à l'origine."
        },
        {
          q: "De nombreux chihuahuas naissent avec une petite ouverture souple au sommet du crâne, comme les bébés humains. Comment s'appelle-t-elle ?",
          options: ["La fontanelle (ou molera)", "Le sinus frontal", "La suture crânienne", "L'occiput"],
          correct: 0,
          level: 'moyen',
          cat: 'chihuahua',
          explain: "De nombreux chihuahuas naissent avec une petite zone molle au sommet du crâne, appelée **fontanelle** ou « molera », qui se referme généralement en grandissant, un peu comme **chez les nourrissons humains**. Chez certains individus, cette ouverture ne se referme toutefois jamais complètement, ce qui nécessite une attention particulière pour éviter tout choc au niveau de la tête."
        },
        {
          q: "Pourquoi les chihuahuas tremblent-ils souvent, même quand ils n'ont pas froid ?",
          options: ["C'est toujours un signe de maladie", "Leur métabolisme rapide et leurs émotions intenses", "Ils tremblent uniquement la nuit", "Ils font semblant pour attirer l'attention"],
          correct: 1,
          level: 'moyen',
          cat: 'chihuahua',
          explain: "Les chihuahuas ont un **métabolisme particulièrement rapide** et perdent leur chaleur corporelle plus vite que les grandes races, ce qui les pousse à **trembler pour se réchauffer**, même dans une pièce tempérée. Ce tremblement peut aussi simplement traduire une émotion forte, excitation ou anxiété, sans que cela signifie systématiquement un problème de santé, mais s'il s'aggrave ou semble inexpliqué, mieux vaut consulter : cela peut être une baisse de sucre dans le sang."
        },
        {
          q: "Combien de chiots compte en moyenne une portée de chihuahua, un chiffre plus faible que la plupart des races ?",
          options: ["Environ 3 à 4 chiots", "Environ 6 à 8 chiots", "Environ 10 chiots", "Environ 15 chiots"],
          correct: 0,
          level: 'moyen',
          cat: 'chihuahua',
          explain: "En raison de sa très petite taille, la chihuahua donne généralement naissance à des portées réduites, souvent **3 à 4 chiots** seulement, contre **6 à 10** chez de nombreuses races plus grandes. Cette petite taille de portée s'accompagne aussi parfois d'accouchements plus délicats, nécessitant une surveillance vétérinaire attentive."
        },
        {
          q: "Le chihuahua a-t-il tendance à être un chien plutôt silencieux ou plutôt vigilant et porté sur les aboiements ?",
          options: ["Plutôt silencieux en général", "Très vigilant, souvent porté sur les aboiements", "Il n'aboie quasiment jamais", "Cela dépend uniquement de la couleur du pelage"],
          correct: 1,
          level: 'moyen',
          cat: 'chihuahua',
          explain: "Malgré sa petite taille, le chihuahua est réputé pour être **particulièrement vigilant** et n'hésite pas à aboyer, parfois avec beaucoup d'assurance face à des chiens bien plus grands que lui. Il se montre souvent **protecteur de son espace**, et ces aboiements peuvent s'accentuer sans éducation précoce."
        },
        {
          q: "D'après une étude britannique, quel animal de ferme produit plus quand l'éleveur l'appelle par un prénom ?",
          options: ["Le mouton", "La vache", "Le cochon", "L'âne"],
          correct: 1,
          level: 'moyen',
          cat: 'ferme',
          explain: "Une étude de l'université de Newcastle a montré que **les fermes où chaque vache porte un prénom** produisent plus de lait : plus d'attention, c'est une vache plus détendue. Cette capacité de reconnaissance individuelle bouscule l'image souvent simpliste que l'on se fait de cet animal, en réalité **bien plus sociable et intelligent** qu'on ne le pense généralement."
        },
        {
          q: "Lequel de ces animaux de ferme a des pupilles en forme de rectangle horizontal ?",
          options: ["La poule", "La chèvre", "Le lapin", "Le canard"],
          correct: 1,
          level: 'moyen',
          cat: 'ferme',
          explain: "La chèvre possède des **pupilles horizontales rectangulaires**, une forme qui lui offre un champ de vision panoramique très large et une forme qui laisse entrer plus de lumière de côté et aide à surveiller le sol, d'où viennent les prédateurs. Cette forme de pupille se retrouve chez de nombreux animaux herbivores proies, comme le mouton ou le cheval."
        },
        {
          q: "Combien de temps dure environ la gestation d'une vache, une durée étonnamment proche de celle de l'être humain ?",
          options: ["Environ 3 mois", "Environ 9 mois", "Environ 12 mois", "Environ 18 mois"],
          correct: 1,
          level: 'moyen',
          cat: 'ferme',
          explain: "La gestation d'une vache dure **environ 9 mois**, une durée remarquablement proche de celle d'une grossesse humaine, malgré la différence de taille entre les deux espèces. Le veau qui naît pèse généralement entre **25 et 45 kg**, et parvient à se lever et marcher seul en à peine quelques heures, contrairement à un nouveau-né humain."
        },
        {
          q: "À quelle vitesse maximale un cochon domestique peut-il courir ?",
          options: ["Environ 5 km/h", "Environ 17 km/h", "Environ 40 km/h", "Environ 70 km/h"],
          correct: 1,
          level: 'moyen',
          cat: 'ferme',
          explain: "Le cochon peut atteindre des pointes de vitesse surprenantes, jusqu'à environ **17 km/h** sur de courtes distances, ce qui contraste fortement avec l'image un peu lente et paresseuse qu'on lui prête souvent. Il est également reconnu pour son intelligence, avec des capacités proches de celles du chien sur plusieurs points, selon des travaux scientifiques."
        },
        {
          q: "Que faut-il faire si l'on est poursuivi par un essaim d'abeilles ou de guêpes agressives ?",
          options: ["Sauter immédiatement dans l'eau", "Courir droit vers un abri fermé en protégeant son visage", "S'arrêter et faire le mort", "Agiter les bras violemment"],
          correct: 1,
          level: 'moyen',
          cat: 'securite',
          explain: "Face à un essaim agressif, il vaut mieux **courir droit vers un abri fermé** (voiture, maison) plutôt que de sauter dans l'eau, une technique qui ne fonctionne pas vraiment puisque les insectes **attendront simplement la remontée pour respirer**. Courir en ligne relativement droite reste plus efficace qu'agiter les bras, qui ne fait qu'accentuer leur agressivité."
        },
        {
          q: "Comment un chien exprime-t-il généralement du stress ou de l'inconfort plutôt que de l'agressivité pure ?",
          options: ["En remuant la queue très vite", "En bâillant ou en se léchant les babines", "En s'asseyant calmement", "En dormant plus que d'habitude"],
          correct: 1,
          level: 'moyen',
          cat: 'chihuahua',
          explain: "Un chien qui bâille de façon répétée ou qui se lèche fréquemment les babines en dehors des repas **envoie souvent des signaux d'apaisement**, une façon pour lui de gérer une situation qu'il trouve stressante ou inconfortable, sans que cela traduise forcément de l'agressivité. Savoir repérer ces signes permet souvent d'**anticiper une situation avant qu'elle ne s'aggrave**."
        },
        {
          q: "Que faut-il faire immédiatement si son chien a mangé du chocolat, un aliment toxique pour lui ?",
          options: ["Attendre de voir s'il va mal", "Contacter immédiatement un vétérinaire", "Lui donner du lait pour faire passer", "Le faire vomir soi-même avec du sel"],
          correct: 1,
          level: 'moyen',
          cat: 'chihuahua',
          explain: "Le chocolat contient de la **théobromine**, une substance que le chien élimine **beaucoup plus lentement que l'être humain**, ce qui peut provoquer une intoxication sérieuse selon la quantité ingérée et la taille de l'animal. Il faut contacter immédiatement un vétérinaire ou un centre antipoison animal plutôt que d'attendre des symptômes ou de tenter un remède maison risqué."
        },
        {
          q: "Pourquoi ne faut-il absolument jamais laisser un chien seul dans une voiture par temps chaud, même vitres légèrement ouvertes ?",
          options: ["Ce n'est pas vraiment dangereux", "La température intérieure grimpe extrêmement vite et peut être mortelle", "Le chien pourrait s'ennuyer", "C'est uniquement une question de confort"],
          correct: 1,
          level: 'moyen',
          cat: 'chihuahua',
          explain: "La température à l'intérieur d'une voiture peut grimper de **plus de 10 °C en 10 minutes**, même par temps modérément chaud et vitres entrouvertes, exposant le chien à un coup de chaleur potentiellement mortel en très peu de temps. Contrairement à l'être humain, le chien **ne transpire quasiment pas** et régule bien plus difficilement sa température corporelle."
        }
,
        {
          q: "Grâce à l'absence totale d'os dans son corps, quel animal marin peut se faufiler dans un trou de la taille d'une pièce de monnaie ?",
          options: ["La méduse", "Le poulpe", "L'anguille", "Le calmar"],
          correct: 1,
          level: 'difficile',
          cat: 'classiques',
          explain: "Le poulpe ne possède **aucun os dans son corps** : sa principale partie dure est un petit bec corné, ce qui lui permet théoriquement de se faufiler dans n'importe quelle ouverture suffisamment large pour laisser passer ce seul bec. Cette capacité extraordinaire lui permet de **s'échapper de nombreux aquariums**, au grand désarroi de certains chercheurs qui ont vu leurs poulpes littéralement disparaître du jour au lendemain."
        },
        {
          q: "Comment le dauphin fait-il pour dormir tout en continuant à nager et à respirer volontairement ?",
          options: ["Il ne dort jamais vraiment", "Il ferme un seul œil et repose une moitié du cerveau à la fois", "Il dort seulement au fond de l'eau", "Il flotte immobile plusieurs heures"],
          correct: 1,
          level: 'difficile',
          cat: 'classiques',
          explain: "Le dauphin pratique ce qu'on appelle le **sommeil unihémisphérique** : une moitié de son cerveau se repose pendant que l'autre reste éveillée, avec l'œil du côté opposé ouvert, pour continuer à nager, surveiller son environnement et remonter respirer volontairement. Après un certain temps, les rôles s'inversent entre les deux hémisphères, un mécanisme indispensable puisque contrairement à l'être humain, le dauphin doit consciemment **décider de chaque respiration**."
        },
        {
          q: "Combien de vertèbres cervicales (dans le cou) possède une girafe, malgré son cou extrêmement long ?",
          options: ["7, comme l'être humain", "14", "21", "3"],
          correct: 0,
          level: 'difficile',
          cat: 'classiques',
          explain: "Malgré son cou spectaculairement long, la girafe possède exactement **7 vertèbres cervicales**, le même nombre que l'être humain ou la plupart des mammifères. La différence ne vient donc pas du nombre de vertèbres, mais de leur taille : chacune mesure environ **25 à 30 cm** chez une girafe adulte."
        },
        {
          q: "Quel petit rongeur africain est étudié par les scientifiques pour sa quasi-insensibilité à la douleur et sa résistance exceptionnelle au cancer ?",
          options: ["Le rat-taupe nu", "Le rat brun", "La gerbille", "Le cochon d'Inde"],
          correct: 0,
          level: 'difficile',
          cat: 'surprenants',
          explain: "**Le rat-taupe nu**, un petit rongeur africain vivant en colonies souterraines, est quasiment insensible à certains types de douleur et ne développe presque jamais de cancer, une résistance qui intrigue énormément les chercheurs en médecine. Il vit aussi anormalement longtemps pour sa taille, **plus de 30 ans**, contre seulement 2 à 3 ans pour une souris de taille comparable."
        },
        {
          q: "Quel poisson commence sa vie comme mâle, avant que le plus grand du groupe devienne la femelle dominante ?",
          options: ["Le poisson-clown", "Le thon", "Le saumon", "La truite"],
          correct: 0,
          level: 'difficile',
          cat: 'surprenants',
          explain: "Chez le **poisson-clown**, tous les individus commencent leur vie mâles ou sans sexe défini, et le plus grand du groupe est la **femelle dominante**. Si celle-ci vient à disparaître, le mâle reproducteur, en général le deuxième plus grand du groupe, change alors physiquement de sexe pour prendre sa place, un phénomène bien documenté chez plusieurs espèces de poissons de récif."
        },
        {
          q: "Quel oiseau est capable de se souvenir d'un visage humain précis pendant plusieurs années, y compris pour lui garder rancune ?",
          options: ["Le pigeon", "La corneille", "Le moineau", "Le merle"],
          correct: 1,
          level: 'difficile',
          cat: 'surprenants',
          explain: "Des études ont montré que les corneilles d'Amérique, cousines des corbeaux, peuvent **mémoriser un visage humain précis** pendant plusieurs années, notamment celui d'une personne qui les aurait dérangés ou menacés une seule fois. Ils sont même capables de **transmettre cette information à d'autres corneilles** de leur groupe, qui se mettront alors eux aussi à éviter ou à harceler la personne concernée, sans jamais l'avoir vue auparavant."
        },
        {
          q: "Quel marsupial australien a beaucoup de mal à reculer ?",
          options: ["Le koala", "Le kangourou", "Le wombat", "L'opossum"],
          correct: 1,
          level: 'difficile',
          cat: 'surprenants',
          explain: "La structure particulière des pattes arrière et de la queue du kangourou **l'empêche de reculer facilement**, ce qui en fait un symbole souvent cité de la progression continue vers l'avant sur certains emblèmes nationaux australiens. Il préfère donc **se retourner** : il ne fait que quelques pas maladroits en arrière."
        },
        {
          q: "Quelle petite salamandre mexicaine est capable de régénérer un membre entier, voire une partie de son cœur ou de son cerveau ?",
          options: ["Le triton", "L'axolotl", "La salamandre tachetée", "Le protée"],
          correct: 1,
          level: 'difficile',
          cat: 'surprenants',
          explain: "**L'axolotl** possède une capacité de régénération hors du commun : il peut faire repousser un membre entier, une partie de sa colonne vertébrale, et même certains tissus de son cœur ou de son cerveau, **sans presque aucune cicatrice**. Cette faculté exceptionnelle en fait un sujet d'étude particulièrement précieux pour la recherche médicale sur la régénération des tissus humains."
        },
        {
          q: "Comment appelle-t-on le comportement parfois observé chez les petits chiens comme le chihuahua, où leur assurance semble démesurée par rapport à leur petite taille ?",
          options: ["Le syndrome du petit chien", "Le complexe de Napoléon canin", "L'effet de dominance inversée", "Le syndrome miniature"],
          correct: 0,
          level: 'difficile',
          cat: 'chihuahua',
          explain: "Le « **syndrome du petit chien** » désigne un ensemble de comportements (aboiements excessifs, agressivité envers de plus grands chiens, désobéissance) que certains éducateurs canins attribuent à un **manque de règles claires posées par le propriétaire**, souvent plus indulgent avec un petit chien qu'il ne le serait avec un grand. La taille n'explique pas tout : la façon dont le maître éduque son chien au quotidien joue un rôle important."
        },
        {
          q: "Selon une théorie contestée, avec quelle race à grandes oreilles le chihuahua à poil long aurait-il été croisé ?",
          options: ["Le papillon", "Le carlin", "Le caniche", "Le teckel"],
          correct: 0,
          level: 'difficile',
          cat: 'chihuahua',
          explain: "Certains pensent que le chihuahua à poil long viendrait d'un croisement avec **le papillon**, un petit chien reconnaissable à ses grandes oreilles ressemblant à des ailes. Cette théorie est contestée : l'American Kennel Club estime que le poil long est simplement **une vraie variété de la race**."
        },
        {
          q: "Quel était le nom de la chihuahua de Porto Rico qui a détenu le record Guinness du plus petit chien du monde avec 9,65 cm au garrot ?",
          options: ["Miracle Milly", "Boo", "Pearl", "Brandy"],
          correct: 0,
          level: 'difficile',
          cat: 'chihuahua',
          explain: "**Miracle Milly**, une chihuahua originaire de Porto Rico, a détenu le record du plus petit chien vivant du monde selon le livre Guinness, ne mesurant qu'environ **9,65 cm de hauteur au garrot**, moins haute qu'une boîte de soupe. À sa naissance, elle tenait dans une cuillère à café et était nourrie au compte-gouttes toutes les deux heures. Pearl, née en 2020, lui a succédé en 2023 avec 9,14 cm."
        },
        {
          q: "Les chihuahuas se répartissent en deux principaux types physiques selon la forme de leur crâne. Comment les appelle-t-on ?",
          options: ["Tête de pomme et tête de cerf", "Tête de dôme et tête busquée", "Tête courte et tête longue", "Tête royale et tête classique"],
          correct: 0,
          level: 'difficile',
          cat: 'chihuahua',
          explain: "Les chihuahuas se distinguent généralement par deux types de crâne : la « **tête de pomme** », arrondie et bombée, le style le plus recherché dans les standards de race, et la « **tête de cerf** », plus allongée et fine, rappelant vaguement celle d'un jeune faon. On croise les deux chez les chiens de compagnie, mais le standard officiel exige la tête en pomme et exclut le type « cervidé » des expositions."
        },
        {
          q: "Combien de visages d'autres moutons un mouton peut-il mémoriser pendant au moins deux ans ?",
          options: ["Environ 5", "Environ 50", "Environ 500", "Aucun, les moutons ne reconnaissent pas les visages"],
          correct: 1,
          level: 'difficile',
          cat: 'ferme',
          explain: "Des chercheurs ont démontré que les moutons sont capables de mémoriser **environ 50 visages** d'autres moutons, ainsi qu'une dizaine de visages humains, pendant **au moins deux ans**. Cette capacité de mémoire sociale bouscule largement l'image d'animal peu intelligent que l'on prête souvent, à tort, au mouton."
        },
        {
          q: "D'où vient l'expression anglaise « pecking order » (ordre hiérarchique), directement inspirée du comportement d'un animal de ferme ?",
          options: ["Du comportement des poules", "Du comportement des cochons", "Du comportement des chevaux", "Du comportement des chèvres"],
          correct: 0,
          level: 'difficile',
          cat: 'ferme',
          explain: "L'expression « **pecking order** » vient directement de l'observation du comportement des poules, qui établissent une **hiérarchie sociale stricte** au sein d'un poulailler en se picorant mutuellement pour déterminer qui a la priorité pour manger ou se percher. Cette expression est aujourd'hui largement utilisée pour désigner n'importe quelle hiérarchie sociale, bien au-delà du monde animal."
        },
        {
          q: "Pourquoi les cochons se roulent-ils dans la boue, contrairement à l'image d'animal simplement sale qu'on leur attribue souvent ?",
          options: ["Pour jouer uniquement", "Parce qu'ils n'ont presque pas de glandes sudoripares et se rafraîchissent ainsi", "Pour marquer leur territoire", "Par pure habitude sans raison particulière"],
          correct: 1,
          level: 'difficile',
          cat: 'ferme',
          explain: "Le cochon possède très peu de **glandes sudoripares fonctionnelles**, ce qui l'empêche de transpirer efficacement pour réguler sa température comme le fait l'être humain. Se rouler dans la boue lui permet donc de se rafraîchir efficacement tout en le **protégeant des insectes et des coups de soleil**, un comportement fonctionnel plutôt qu'un simple manque d'hygiène."
        },
        {
          q: "Quelle est la principale limite visuelle de la vache, malgré un champ de vision panoramique proche de 330 degrés ?",
          options: ["Elle ne voit que la nuit", "Elle perçoit mal les distances et les reliefs", "Elle est totalement daltonienne", "Elle ne voit que ce qui bouge"],
          correct: 1,
          level: 'difficile',
          cat: 'ferme',
          explain: "Malgré un champ de vision panoramique impressionnant de près de **330 degrés**, qui lui permet de surveiller son environnement presque en continu, la vache **perçoit assez mal les distances et les reliefs**, faute d'une bonne vision binoculaire. C'est pour cette raison qu'une simple ombre au sol ou un changement de texture peut suffire à l'effrayer, la faisant hésiter à avancer alors qu'aucun obstacle réel ne s'y trouve."
        },
        {
          q: "Face à un chien qui recule tout en montrant les dents, que traduit le plus souvent ce comportement ?",
          options: ["Une agressivité pure et calculée", "De la peur, avec un risque de morsure si on insiste", "Un simple jeu", "Il a faim"],
          correct: 1,
          level: 'difficile',
          cat: 'chihuahua',
          explain: "Un chien qui montre les dents tout en reculant exprime le plus souvent **de la peur** plutôt qu'une réelle volonté d'attaquer : il cherche avant tout à **mettre de la distance** tout en avertissant qu'il pourrait se défendre si on continue de l'approcher. Dans tous les cas, un chien qui montre les dents peut mordre : on ne s'approche pas, on ne le coince pas, on ne le fixe pas et on s'éloigne calmement."
        },
        {
          q: "En cas de morsure de serpent venimeux, quel geste, longtemps recommandé à tort, est aujourd'hui formellement déconseillé ?",
          options: ["Rester immobile", "Sucer la plaie ou poser un garrot", "Appeler les secours", "Retirer les bijoux et vêtements serrés"],
          correct: 1,
          level: 'difficile',
          cat: 'securite',
          explain: "Sucer la plaie ou poser un garrot après une morsure de serpent, longtemps recommandé par tradition populaire, est aujourd'hui **formellement déconseillé** par les médecins : ces gestes ne retirent pas efficacement le venin et peuvent même **aggraver les dégâts** localement. La bonne conduite consiste à rester calme et immobile pour ralentir la propagation du venin, puis à appeler les secours le plus rapidement possible."
        },
        {
          q: "Pourquoi faut-il éviter de s'approcher d'un cheval directement par l'arrière, dans son angle mort ?",
          options: ["Ça ne pose en réalité aucun problème", "Il pourrait être surpris et réagir en ruant", "Les chevaux détestent qu'on les touche à cet endroit", "C'est une simple question de politesse"],
          correct: 1,
          level: 'difficile',
          cat: 'securite',
          explain: "Le cheval possède un **angle mort** juste derrière lui, une zone où il ne peut absolument rien voir malgré son champ de vision par ailleurs très large. S'en approcher sans prévenir dans cette zone peut le surprendre brutalement et déclencher un réflexe de défense immédiat, souvent **un coup de sabot** vers l'arrière, sans que l'animal ait eu le temps de reconnaître qui s'approchait."
        },
        {
          q: "Pourquoi les flamants roses, qui naissent gris ou blancs, deviennent-ils progressivement roses en grandissant ?",
          options: ["À cause de l'exposition au soleil", "À cause de pigments présents dans leur nourriture", "C'est une mutation génétique aléatoire", "Ils naissent déjà roses en réalité"],
          correct: 1,
          level: 'difficile',
          cat: 'surprenants',
          explain: "Les flamants roses naissent avec un plumage gris ou blanc, et développent progressivement leur couleur rose caractéristique grâce à des pigments appelés **caroténoïdes**, présents dans les crevettes et les algues dont ils se nourrissent. Un flamant privé de ces pigments en captivité **pâlit d'ailleurs peu à peu**, à mesure que ses plumes se renouvellent."
        }
,
        {
          q: "Quelle crevette frappe si vite avec ses massues que l'eau autour se met brièvement à « bouillir », créant un flash de lumière et de chaleur ?",
          options: ["La crevette-mante", "La crevette rose", "La crevette tigrée", "La crevette grise"],
          correct: 0,
          level: 'très difficile',
          cat: 'surprenants',
          explain: "**La crevette-mante** peut frapper si vite (en **moins de 3 millisecondes**) que la chute de pression fait brièvement bouillir l'eau devant ses massues pendant un bref instant, un phénomène appelé cavitation, accompagné d'un flash de lumière et de chaleur. Ce coup est si puissant qu'il peut briser la coquille d'un escargot, voire fissurer la vitre d'un aquarium mal choisi."
        },
        {
          q: "Quel crustacé est étudié pour une forme de vieillissement cellulaire extrêmement ralenti, certains individus vivant plusieurs décennies ?",
          options: ["Le crabe", "Le homard", "La crevette", "L'écrevisse"],
          correct: 1,
          level: 'très difficile',
          cat: 'surprenants',
          explain: "Le homard produit en continu une enzyme appelée **télomérase**, qui répare les extrémités de ses chromosomes et ralentirait considérablement son vieillissement cellulaire, certains individus ayant été estimés à **plus de 70 ans**. Il ne serait toutefois pas biologiquement immortel, comme on l'affirme parfois à tort : il finit par mourir, de prédation, de maladie ou d'épuisement lors d'une mue."
        },
        {
          q: "Quel poisson d'aquarium est étudié pour sa capacité rare à régénérer complètement une partie endommagée de son propre cœur ?",
          options: ["Le poisson rouge", "Le poisson-zèbre", "Le guppy", "Le combattant"],
          correct: 1,
          level: 'très difficile',
          cat: 'surprenants',
          explain: "**Le poisson-zèbre** est capable de régénérer complètement une portion endommagée de son propre cœur en **environ deux mois**, une capacité extrêmement rare chez les vertébrés et totalement absente chez l'être humain adulte. Cette faculté exceptionnelle en fait un sujet d'étude particulièrement précieux pour la recherche sur la régénération cardiaque humaine, notamment après un infarctus."
        },
        {
          q: "Quel ver plat aquatique est capable de régénérer un individu entier, y compris sa tête et son cerveau, à partir d'un minuscule fragment de son corps ?",
          options: ["Le ver de terre", "La planaire", "La sangsue", "Le ver de vase"],
          correct: 1,
          level: 'très difficile',
          cat: 'surprenants',
          explain: "**La planaire**, un petit ver plat d'eau douce, peut être découpée en de nombreux fragments, chacun étant capable de régénérer un individu complet et fonctionnel, y compris **une toute nouvelle tête et un nouveau cerveau**. Des expériences ont même suggéré que certains souvenirs comportementaux pourraient partiellement subsister après cette régénération, un résultat qui continue d'intriguer la communauté scientifique."
        },
        {
          q: "Comment des milliers d'étourneaux parviennent-ils à voler ensemble en formations changeantes et parfaitement coordonnées, sans jamais se percuter ?",
          options: ["Ils suivent tous un seul chef", "Chaque oiseau réagit uniquement à ses plus proches voisins", "Ils communiquent par des cris précis", "Un signal magnétique collectif les guide"],
          correct: 1,
          level: 'très difficile',
          cat: 'surprenants',
          explain: "Ces impressionnantes formations, appelées **murmurations**, ne sont dirigées par **aucun chef** : chaque étourneau ajuste simplement sa position en réagissant aux quelques oiseaux les plus proches de lui, un peu comme une règle simple répétée des milliers de fois. Cette coordination purement locale, sans aucune supervision centrale, suffit à produire ces vagues fluides et changeantes qui semblent pourtant parfaitement chorégraphiées vues de loin."
        },
        {
          q: "Chaque bras d'un poulpe contient un grand nombre de neurones qui lui donnent une grande autonomie par rapport au cerveau central. Combien de neurones possède-t-il au total, une majorité répartie dans ses bras ?",
          options: ["Environ 5 000", "Environ 500 000 millions", "Environ 500 millions", "Environ 5 millions"],
          correct: 2,
          level: 'très difficile',
          cat: 'surprenants',
          explain: "Le poulpe possède environ **500 millions de neurones** au total, mais près des deux tiers d'entre eux sont répartis directement dans ses **huit bras** plutôt que dans son cerveau central. Chaque bras peut ainsi goûter, sentir et réagir avec une grande autonomie, tout en restant en lien avec le cerveau central."
        },
        {
          q: "Quelle méduse possède un venin si puissant qu'il peut provoquer un arrêt cardiaque chez un être humain en quelques minutes ?",
          options: ["La méduse-lune", "La méduse-boîte", "La méduse à crinière de lion", "L'aurélie"],
          correct: 1,
          level: 'très difficile',
          cat: 'surprenants',
          explain: "**La méduse-boîte**, présente notamment au large de l'Australie, possède un venin d'une puissance redoutable, capable de provoquer un arrêt cardiaque en quelques minutes dans les cas les plus graves. Ses tentacules, pouvant atteindre **3 mètres de long**, sont recouverts de milliers de cellules urticantes microscopiques déclenchées au moindre contact."
        },
        {
          q: "Selon des analyses de protéines fossiles, à quel groupe d'animaux disparus les poules sont-elles directement apparentées sur le plan évolutif ?",
          options: ["Les mammouths", "Les dinosaures, dont le tyrannosaure", "Les ptérosaures uniquement", "Aucun lien scientifique n'existe"],
          correct: 1,
          level: 'très difficile',
          cat: 'surprenants',
          explain: "Des analyses de protéines fossiles ont révélé des similitudes frappantes entre le **collagène du tyrannosaure** et celui du poulet actuel, confirmant ce que les scientifiques savaient déjà sur le plan évolutif : les oiseaux, dont la poule, **descendent directement d'un groupe de dinosaures théropodes**. Autrement dit, il existe littéralement des dinosaures vivants aujourd'hui dans nos poulaillers."
        },
        {
          q: "Comment appelle-t-on l'ancêtre précolombien présumé du chihuahua, que certaines civilisations mexicaines anciennes auraient élevé bien avant l'arrivée des Européens ?",
          options: ["Le Techichi", "Le Xoloitzcuintli", "L'Itzcuintli", "Le Coyotl"],
          correct: 0,
          level: 'très difficile',
          cat: 'chihuahua',
          explain: "**Le Techichi** serait, selon plusieurs historiens de la race, l'ancêtre précolombien du chihuahua, un petit chien déjà élevé par certaines civilisations mexicaines anciennes plusieurs siècles avant l'arrivée des Européens. Certaines représentations retrouvées sur des **poteries et sculptures antiques** semblent d'ailleurs montrer un chien à la silhouette proche de celle du chihuahua actuel."
        },
        {
          q: "Quel poids maximum le standard international (FCI) fixe-t-il pour un chihuahua présenté en exposition ?",
          options: ["Environ 1,5 kg", "Environ 3 kg", "Environ 4 kg", "Environ 6 kg"],
          correct: 1,
          level: 'très difficile',
          cat: 'chihuahua',
          explain: "Le standard FCI demande un poids de **1 à 3 kg**, avec un idéal entre 1,5 et 2,5 kg, sous peine de disqualification des expositions. Aux États-Unis, la limite est d'environ **2,7 kg** (6 livres), au-delà duquel l'animal, même parfaitement conforme par ailleurs, ne peut plus être présenté dans les concours de beauté canine. Beaucoup de chihuahuas de compagnie dépassent ce poids, ce seuil ne concernant que les expositions, ce seuil concernant uniquement les compétitions officielles."
        },
        {
          q: "Dans les refuges de Californie, un phénomène a été surnommé « la crise chihuahua ». De quoi s'agit-il ?",
          options: ["Une mode soudaine ayant fait chuter leur prix", "Une surreprésentation massive de chihuahuas abandonnés", "Une interdiction légale d'en posséder", "Une pénurie soudaine de la race"],
          correct: 1,
          level: 'très difficile',
          cat: 'chihuahua',
          explain: "Vers 2009, les chihuahuas représentaient **30 % ou plus** des chiens dans de nombreux refuges californiens, un phénomène surnommé la « **crise chihuahua** » par la presse. Cette situation s'expliquerait en partie par des adoptions impulsives, motivées par leur petite taille attendrissante, suivies d'abandons lorsque les propriétaires réalisent leur fort caractère et leurs besoins réels."
        },
        {
          q: "Que montre une étude quand une vache est isolée du troupeau avec sa partenaire préférée plutôt qu'avec une autre vache connue ?",
          options: ["Rien de particulier ne se produit", "Son rythme cardiaque est plus bas et elle est moins agitée", "Elle arrête immédiatement de produire du lait", "Elle devient plus agressive"],
          correct: 1,
          level: 'très difficile',
          cat: 'ferme',
          explain: "Isolées du troupeau, des vaches avaient un **rythme cardiaque plus bas** et étaient moins agitées avec leur « **meilleure amie** » qu'avec une autre vache connue. L'auteure de cette étude conseille donc de garder des groupes stables, pour laisser ces liens se former. Les vaches ont, elles aussi, leurs préférences sociales."
        },
        {
          q: "Une étude scientifique publiée en 2021 a démontré qu'un animal de ferme était capable d'apprendre à jouer à un jeu vidéo simple à l'aide d'un joystick. Quel était cet animal ?",
          options: ["La poule", "Le cochon", "La chèvre", "Le mouton"],
          correct: 1,
          level: 'très difficile',
          cat: 'ferme',
          explain: "Une étude a montré que des cochons pouvaient apprendre à **manipuler un joystick** **avec leur groin** pour déplacer un curseur à l'écran et toucher des cibles précises, dans le but d'obtenir une récompense alimentaire. Bien qu'ils n'atteignent pas le niveau de précision de certains primates dans des tâches similaires, cette expérience confirme les capacités cognitives étonnamment élevées de cet animal, souvent largement sous-estimées."
        },
        {
          q: "Sur toute sa vie productive, environ combien de verres de lait une vache laitière moyenne peut-elle produire ?",
          options: ["Environ 2 000 verres", "Environ 20 000 verres", "Environ 200 000 verres", "Environ 2 millions de verres"],
          correct: 2,
          level: 'très difficile',
          cat: 'ferme',
          explain: "Selon une estimation américaine, une vache laitière produit environ **200 000 verres de lait** au cours de sa **vie productive**, une quantité impressionnante qui illustre bien l'intensité de la production laitière moderne. Cette production varie toutefois énormément selon la race, l'alimentation et les conditions d'élevage propres à chaque exploitation."
        },
        {
          q: "Si un requin vous mord, quelles zones sensibles les experts conseillent-ils de viser pour lui faire lâcher prise ?",
          options: ["La queue", "Les yeux ou les branchies", "Le ventre", "Les dents elles-mêmes"],
          correct: 1,
          level: 'très difficile',
          cat: 'securite',
          explain: "Si un requin charge, on conseille plutôt de frapper le museau. S'il mord, il faut viser **les yeux ou les branchies**, des zones sensibles, pour lui faire lâcher prise. Ces situations restent **très rares** : 69 morsures non provoquées ont été recensées dans le monde en 2023."
        },
        {
          q: "En cas de piqûre de méduse, quel geste, pourtant très répandu dans la culture populaire, est en réalité totalement inefficace voire contre-productif ?",
          options: ["Rincer à l'eau de mer", "Uriner sur la piqûre", "Retirer les tentacules restants", "Sortir de l'eau"],
          correct: 1,
          level: 'très difficile',
          cat: 'securite',
          explain: "Contrairement à une croyance très répandue popularisée notamment par la culture populaire, uriner sur une piqûre de méduse **ne soulage absolument rien** et pourrait même, selon la concentration de l'urine, aggraver légèrement la libération de venin restant sur la peau. En France, le bon réflexe est de sortir de l'eau, de **rincer uniquement à l'eau de mer** sans frotter, de retirer les filaments avec une pince, puis d'appliquer du sable sec à enlever avec un carton rigide."
        },
        {
          q: "Face à un crocodile ou un alligator qui charge, quelle stratégie souvent citée à tort n'a en réalité aucune efficacité prouvée ?",
          options: ["Courir en zigzag", "Courir en ligne droite", "S'éloigner de l'eau", "Rester immobile"],
          correct: 0,
          level: 'très difficile',
          cat: 'securite',
          explain: "Contrairement à une idée reçue tenace, courir en zigzag face à un crocodile ou un alligator **n'offre aucun avantage réel prouvé** : ces reptiles poursuivent rarement une personne très loin. Le bon réflexe est de **s'éloigner vite et tout droit**."
        },
        {
          q: "Quel comportement humain un chien peut-il parfois reproduire simplement en le voyant ?",
          options: ["Les éternuements", "Le bâillement", "Le hoquet", "La toux"],
          correct: 1,
          level: 'très difficile',
          cat: 'chihuahua',
          explain: "Des études ont montré que certains chiens peuvent **bâiller de façon contagieuse** en voyant un humain bâiller, un phénomène longtemps considéré comme **réservé aux primates**, même si les résultats varient selon les expériences. Les chercheurs débattent encore de la cause : empathie, ou simple tension dans une situation stressante."
        },
        {
          q: "Quelle grenouille nord-américaine peut survivre après avoir été presque entièrement gelée durant l'hiver, son cœur s'arrêtant complètement avant de redémarrer au dégel ?",
          options: ["La grenouille taureau", "La grenouille des bois", "La rainette verte", "Le crapaud commun"],
          correct: 1,
          level: 'très difficile',
          cat: 'surprenants',
          explain: "**La grenouille des bois** peut survivre à un gel presque total de son corps durant l'hiver, jusqu'à **65% de son eau corporelle** se transformant littéralement en glace, son cœur s'arrêtant complètement pendant cette période. Grâce à une forte concentration de glucose dans ses cellules, qui agit comme un antigel naturel, elle parvient à redémarrer son cœur et reprendre une activité normale dès le dégel du printemps."
        },
        {
          q: "Comment appelle-t-on le concept selon lequel une colonie entière de fourmis fonctionnerait comme un seul être vivant, capable de prises de décisions collectives complexes ?",
          options: ["Le superorganisme", "L'essaim conscient", "La méta-colonie", "L'intelligence de ruche"],
          correct: 0,
          level: 'très difficile',
          cat: 'surprenants',
          explain: "Le concept de **superorganisme** décrit une colonie de fourmis (ou d'abeilles) comme un ensemble si coordonné qu'il pourrait être comparé à un seul être vivant, chaque individu agissant un peu comme une cellule au service d'un organisme plus vaste. Cette coordination permet à la colonie de prendre des décisions collectives complexes, comme **choisir un nouveau site de nidification**, sans qu'aucun individu n'ait de vision d'ensemble de la situation."
        }
,
        {
          q: "Quelle méduse, capable de revenir à un stade juvénile après l'âge adulte, est surnommée la « méduse immortelle » ?",
          options: ["La méduse à crinière de lion", "La méduse Turritopsis dohrnii", "La méduse-boîte (Chironex fleckeri)", "La méduse rhizostome"],
          correct: 1,
          level: 'impossible',
          cat: 'surprenants',
          explain: "La minuscule méduse **Turritopsis dohrnii** est capable, en cas de stress ou de blessure, de revenir à un stade juvénile de son développement, un peu comme si **un papillon redevenait chenille**. Ce processus rare, observé aussi chez la méduse-lune, pourrait théoriquement se répéter sans fin, même si cette méduse peut mourir de prédation ou de maladie. Elle reste un sujet d'étude fascinant pour la recherche sur le vieillissement."
        },
        {
          q: "Quel animal disparu, dont le dernier spécimen connu est mort en captivité en 1936, fait aujourd'hui l'objet de projets scientifiques visant à le ramener à la vie grâce à son ADN ?",
          options: ["Le dodo", "Le tigre de Tasmanie", "Le grand pingouin", "Le mammouth laineux"],
          correct: 1,
          level: 'impossible',
          cat: 'surprenants',
          explain: "**Le tigre de Tasmanie**, aussi appelé thylacine, est un marsupial carnivore dont le dernier spécimen connu est mort seul dans un zoo australien en **1936**. Son génome a déjà été presque entièrement reconstitué à partir de restes conservés, et des chercheurs espèrent, sans aucune certitude, faire un jour renaître l'espèce."
        },
        {
          q: "Quelle baleine, retrouvée avec d'anciennes pointes de harpon incrustées dans sa graisse, serait capable de vivre plus de 200 ans ?",
          options: ["La baleine bleue", "La baleine boréale", "La baleine à bosse", "Le cachalot"],
          correct: 1,
          level: 'impossible',
          cat: 'surprenants',
          explain: "**La baleine boréale**, qui vit dans les eaux arctiques, serait l'un des mammifères les plus longévifs connus, certains individus ayant dépassé les **200 ans** selon l'analyse du cristallin de leurs yeux, une estimation appuyée par d'anciennes pointes de harpon retrouvées dans leur chair, qui prouvent déjà un âge de plus de 110 ans. Ces pointes témoignaient d'une chasse ratée survenue bien avant la naissance de la plupart des chercheurs qui les ont découvertes."
        },
        {
          q: "Quel minuscule ver, retrouvé congelé dans le permafrost sibérien, a été ramené à la vie après y être resté piégé pendant environ 46 000 ans ?",
          options: ["Un nématode", "Un ver de terre", "Une sangsue", "Un ver plat"],
          correct: 0,
          level: 'impossible',
          cat: 'surprenants',
          explain: "Des chercheurs ont réussi à ranimer un minuscule ver nématode retrouvé congelé dans le **permafrost sibérien**, resté dans un état de vie totalement suspendue pendant environ **46 000 ans** avant de reprendre une activité normale une fois décongelé. Cette découverte repousse considérablement les limites connues de ce que la vie peut endurer avant de reprendre son cours, des dizaines de milliers d'années après avoir été figée dans la glace."
        },
        {
          q: "Quel comportement surprenant a été filmé chez des dauphins manipulant délicatement un poisson-globe toxique, sans le blesser ni le manger ?",
          options: ["Ils s'en servent pour nourrir leurs petits", "Ils chercheraient peut-être un effet euphorisant léger", "Ils le mangent toujours immédiatement", "Ils l'utilisent uniquement comme outil de chasse"],
          correct: 1,
          level: 'impossible',
          cat: 'surprenants',
          explain: "Des images tournées pour un documentaire ont montré des dauphins manipulant délicatement un **poisson-globe (fugu)** et se le passant entre eux, ce qui libérerait de petites quantités de neurotoxine. Certains chercheurs émettent l'hypothèse qu'ils rechercheraient volontairement un léger **effet euphorisant**, une observation qui reste toutefois débattue et difficile à confirmer scientifiquement de façon certaine."
        },
        {
          q: "De quelle couleur est réellement la peau de l'ours polaire sous son épaisse fourrure qui paraît blanche ?",
          options: ["Blanche également", "Noire", "Grise", "Rose"],
          correct: 1,
          level: 'impossible',
          cat: 'surprenants',
          explain: "La peau de l'ours polaire est **en réalité noire**. On a longtemps dit qu'elle captait la chaleur du soleil à travers la fourrure, mais les mesures montrent que presque aucune lumière ne l'atteint là où le poil est épais. Ses longs poils sont par ailleurs **creux et sans pigment**, donc translucides et non blancs : c'est la façon dont ils diffusent la lumière qui donne cette impression de blancheur."
        },
        {
          q: "Quel animal marin des grands fonds possède les plus gros yeux connus de tout le règne animal, chacun pouvant atteindre la taille d'un ballon de basket ?",
          options: ["La baleine bleue", "Le calamar colossal", "Le requin-baleine", "Le poisson-lanterne géant"],
          correct: 1,
          level: 'impossible',
          cat: 'surprenants',
          explain: "**Le calamar colossal**, qui vit dans les profondeurs glaciales de l'océan Austral, possède les plus gros yeux connus de tout le règne animal, pouvant atteindre environ **27 cm de diamètre**, soit à peu près la taille d'un ballon de basket. Ces yeux lui permettraient de repérer de loin les cachalots, grâce à la lueur du plancton qu'ils dérangent dans l'obscurité des grands fonds."
        },
        {
          q: "Quel oiseau australien est capable d'imiter avec une précision presque parfaite des sons aussi variés qu'une tronçonneuse, un appareil photo ou un cri d'autre espèce ?",
          options: ["Le perroquet gris", "L'oiseau-lyre", "Le mainate", "Le corbeau"],
          correct: 1,
          level: 'impossible',
          cat: 'surprenants',
          explain: "**L'oiseau-lyre**, originaire d'Australie, imite avec une précision stupéfiante les chants de nombreux autres oiseaux. Certains oiseaux élevés en captivité ont même reproduit des bruits mécaniques comme **une tronçonneuse** ou le déclic d'un appareil photo, un talent qu'aucun enregistrement n'a confirmé à ce jour chez un oiseau sauvage. Cette capacité d'imitation exceptionnelle, filmée à plusieurs reprises par des documentaristes, en fait l'un des plus grands imitateurs sonores de tout le règne animal."
        },
        {
          q: "Chez certaines baudroies des abysses, que devient le minuscule mâle une fois qu'il a rencontré une femelle, bien plus grande que lui ?",
          options: ["Il repart chasser seul", "Il fusionne physiquement avec elle et devient un simple appendice", "Il meurt immédiatement après l'accouplement", "Il change de sexe à son tour"],
          correct: 1,
          level: 'impossible',
          cat: 'surprenants',
          explain: "Chez certaines espèces de baudroies abyssales, le mâle, minuscule comparé à la femelle, la mord et **fusionne littéralement avec son corps**, leurs systèmes sanguins finissant par se connecter jusqu'à ce qu'il ne reste plus de lui qu'**un simple appendice reproducteur**, dépendant entièrement d'elle pour survivre. Ce mode de reproduction extrême serait une adaptation à l'immensité et à l'obscurité des grands fonds, où trouver un partenaire ne serait sinon presque jamais possible."
        },
        {
          q: "Quel minuscule animal a survécu exposé directement au vide spatial et aux radiations cosmiques lors d'une mission spatiale réelle en 2007 ?",
          options: ["Le tardigrade", "La fourmi", "L'escargot", "Le cafard"],
          correct: 0,
          level: 'impossible',
          cat: 'surprenants',
          explain: "Lors de la mission spatiale FOTON-M3 en 2007, **des tardigrades** ont été placés à l'extérieur d'un vaisseau, exposés, déshydratés, au **vide spatial et aux radiations cosmiques**. La majorité a survécu, mais seuls quelques-uns ont résisté aux ultraviolets solaires sans filtre, confirmant leur réputation d'être parmi les organismes les plus résistants jamais étudiés par la science."
        },
        {
          q: "Que peut faire un coq dominé qui trouve de la nourriture près d'un coq dominant ?",
          options: ["Taire son cri d'appel", "Cacher ses plumes", "Cesser de chanter le matin", "Aucune observation de ce type n'existe"],
          correct: 0,
          level: 'impossible',
          cat: 'ferme',
          explain: "Un **coq dominé** peut taire son cri d'appel à la nourriture près d'un coq dominant, tout en gardant sa parade visuelle, semblant ainsi **dissimuler une découverte** pour éviter de la partager. Ce comportement, s'il se confirme, impliquerait une forme rudimentaire de ce que les chercheurs appellent la « **théorie de l'esprit** », soit la capacité à deviner ce qu'un autre individu sait ou ignore."
        },
        {
          q: "Combien de compartiments distincts possède l'estomac d'une vache, lui permettant de digérer efficacement l'herbe la plus coriace ?",
          options: ["1", "2", "4", "6"],
          correct: 2,
          level: 'impossible',
          cat: 'ferme',
          explain: "L'estomac de la vache est divisé en **4 compartiments distincts** (la panse, le bonnet, le feuillet et la caillette), chacun jouant un rôle précis dans la digestion très progressive de l'herbe, l'une des matières végétales les plus difficiles à assimiler. C'est ce système complexe qui l'oblige aussi à **ruminer**, en remâchant plusieurs fois sa nourriture déjà partiellement digérée."
        },
        {
          q: "Dans l'Espagne d'avant le 18e siècle, l'exportation de quel animal, extrêmement précieux pour sa laine, était passible de la peine de mort ?",
          options: ["Le mouton mérinos", "La chèvre angora", "L'alpaga", "Le lama"],
          correct: 0,
          level: 'impossible',
          cat: 'ferme',
          explain: "**Le mouton mérinos**, réputé pour la qualité exceptionnelle de sa laine, était si précieux pour l'économie espagnole du 18e siècle que son exportation vers l'étranger était strictement interdite, **sous peine de mort** dans certains cas. Ce monopole s'est fissuré au 18e siècle, avec des exportations vers la Suède, la Saxe puis la France, permettant à la race de se répandre dans le reste du monde, notamment en Australie où elle deviendra la base d'une immense industrie lainière."
        },
        {
          q: "Grâce à un quatrième type de cône, ces cellules de l'œil qui captent les couleurs, absent chez l'être humain, les poules peuvent voir certaines couleurs invisibles pour nous. Lesquelles ?",
          options: ["Le rouge profond", "Les ultraviolets", "Le noir absolu", "Aucune couleur supplémentaire"],
          correct: 1,
          level: 'impossible',
          cat: 'ferme',
          explain: "Les poules possèdent un **quatrième type de cône**, en plus des trois que possède l'être humain, ce qui leur permet de percevoir le **proche ultraviolet**, invisible pour nous. Chez les oiseaux, cette capacité aide notamment à repérer la nourriture et à distinguer sur les plumes des motifs invisibles à l'œil humain."
        },
        {
          q: "En cas de piqûre de vive, un poisson venimeux qui se cache sous le sable des plages, quel geste simple soulage efficacement la douleur, à l'inverse de ce que l'on ferait instinctivement ?",
          options: ["Appliquer immédiatement du froid", "Tremper la zone dans de l'eau chaude, 45 °C maximum", "Frotter énergiquement la peau", "Appliquer du vinaigre"],
          correct: 1,
          level: 'impossible',
          cat: 'securite',
          explain: "Le venin de la vive est ce que l'on appelle **thermolabile**, c'est-à-dire qu'il se détruit sous l'effet de la chaleur : tremper la zone piquée dans de l'**eau chaude, à 45 °C maximum** pour éviter la brûlure, pendant 15 à 30 minutes, plutôt que d'appliquer du froid comme le réflexe le suggérerait, permet de neutraliser efficacement la douleur intense provoquée par cette piqûre pourtant très fréquente sur certaines plages en été."
        },
        {
          q: "Quel geste précis faut-il éviter absolument lorsqu'on retire une tique accrochée à la peau ?",
          options: ["La retirer avec un tire-tique", "L'écraser avant de la retirer", "Utiliser une pince fine", "Nettoyer la zone après coup"],
          correct: 1,
          level: 'impossible',
          cat: 'securite',
          explain: "**Écraser une tique** avant de l'avoir retirée peut provoquer une régurgitation de ses fluides internes potentiellement infectieux directement dans la plaie, augmentant le risque de transmission de maladies comme la **maladie de Lyme**. La bonne technique consiste à saisir la tique au plus près de la peau avec une pince fine et à la retirer doucement, ou utiliser un tire-tique selon sa notice, sans jamais l'écraser ni utiliser d'alcool ou d'éther avant de la retirer."
        },
        {
          q: "Quelle distance de sécurité minimale est officiellement recommandée face à un bison sauvage, un animal capable de charger à plus de 55 km/h malgré son poids ?",
          options: ["Environ 5 mètres", "Environ 25 mètres", "Environ 100 mètres", "Aucune distance particulière n'est nécessaire"],
          correct: 1,
          level: 'impossible',
          cat: 'securite',
          explain: "Malgré leur allure massive et placide, les bisons sauvages peuvent charger à plus de **55 km/h** sur de courtes distances, bien plus vite qu'un être humain ne pourra jamais courir. C'est pourquoi des parcs américains comme Yellowstone demandent de rester à au moins **25 yards**, soit environ 23 mètres, un bison pouvant charger très vite : queue relevée, tête qui hoche ou sabot qui gratte le sol sont des signaux d'alerte."
        },
        {
          q: "Pourquoi faut-il retirer les tentacules d'une méduse-boîte restés sur la peau, même si la méduse est morte ?",
          options: ["Par simple précaution d'hygiène", "Le venin continue d'agir même après la mort de l'animal", "Cela n'a en réalité aucune importance", "Pour éviter uniquement les taches sur la peau"],
          correct: 1,
          level: 'impossible',
          cat: 'securite',
          explain: "Les cellules urticantes d'une méduse-boîte **peuvent continuer à libérer leur venin même une fois détachées** du corps de l'animal, y compris après sa mort. Il faut appeler les secours, **verser du vinaigre** pendant 30 secondes, puis décrocher les tentacules. Si la vie est menacée, on les retire tout de suite, même à main nue."
        },
        {
          q: "Selon une théorie avancée par certains historiens de la race, le chihuahua actuel descendrait en partie d'un croisement entre le Techichi précolombien et quel autre type de chien ?",
          options: ["Des chiens sans poils venus de Chine", "Des chiens de berger européens", "Des chiens esquimaux", "Aucun autre croisement n'est évoqué"],
          correct: 0,
          level: 'impossible',
          cat: 'chihuahua',
          explain: "Certains historiens de la race avancent l'hypothèse que le chihuahua moderne descendrait, en plus du Techichi précolombien, d'un croisement avec de **petits chiens sans poils** venus de Chine par le commerce. Cette théorie reste non prouvée : aucune preuve ADN ne la confirme à ce jour, reste débattue parmi les spécialistes de l'histoire canine."
        },
        {
          q: "Que dit le standard officiel FCI du chihuahua à propos de sa taille ?",
          options: ["Il fixe une hauteur minimale stricte", "Il fixe une hauteur maximale stricte", "Il n'en tient pas compte, seul le poids compte", "Il impose une hauteur exacte"],
          correct: 2,
          level: 'impossible',
          cat: 'chihuahua',
          explain: "Le standard FCI **ne tient pas compte de la taille**, seulement du **poids** : entre 1 et 3 kg, avec un idéal de 1,5 à 2,5 kg, ce qui explique en partie l'existence d'individus extrêmement petits comme certains records du monde. Cette absence de plancher officiel reste assez rare parmi les standards de race reconnus internationalement."
        }

      ]
    },

    geographie: {
      label: 'Géographie',
      img: 'theme-geographie.jpg',
      color: '#5A8B4A',
      sub: 'Cartes, capitales, reliefs : le monde tel qu\'il est.',
      bankVersion: 'geographie-2026-10-04',
      // 100 questions : 20 par niveau ; l’image qN.png correspond à l’index N (WebP accepté en repli).
      questions: [
        {
          "q": "Quelle est la capitale de la France ?",
          "options": [
            "Lyon",
            "Paris",
            "Marseille",
            "Bordeaux"
          ],
          "correct": 1,
          "level": "facile",
          "explain": "Paris s’est développée autour de la Seine et de l’île de la Cité, bien avant de devenir la grande capitale actuelle. Le fleuve facilitait les échanges et a durablement structuré ses quartiers. La tour Eiffel, construite pour l’Exposition universelle de 1889, est beaucoup plus récente que la ville. **À retenir :** une capitale se comprend aussi par son histoire et sa position sur les voies de communication."
        },
        {
          "q": "Quelle est la capitale de la Belgique ?",
          "options": [
            "Bruxelles",
            "Anvers",
            "Liège",
            "Bruges"
          ],
          "correct": 0,
          "level": "facile",
          "explain": "Bruxelles est la capitale de la Belgique et accueille plusieurs institutions majeures de l’Union européenne. Sa Grand-Place rappelle cependant un passé de ville commerçante, avec ses maisons de corporations. La région bruxelloise est officiellement bilingue, français et néerlandais. **À retenir :** une ville peut cumuler des fonctions locales, nationales et internationales, tout en conservant les traces de son activité ancienne."
        },
        {
          "q": "Quel est le plus grand océan du monde ?",
          "options": [
            "L’océan Atlantique",
            "L’océan Indien",
            "L’océan Pacifique",
            "L’océan Austral"
          ],
          "correct": 2,
          "level": "facile",
          "explain": "Le Pacifique occupe une immense partie de la surface terrestre et contient la fosse des Mariannes, où se trouvent les profondeurs océaniques les plus importantes connues. Son nom évoque le calme, mais il est bordé de zones très actives, avec séismes et volcans. **À retenir :** le nom d’un lieu ne décrit pas nécessairement les phénomènes naturels qui s’y produisent."
        },
        {
          "q": "Sur quel continent se situe la majeure partie du territoire égyptien ?",
          "options": [
            "L’Asie",
            "L’Afrique",
            "L’Europe",
            "L’Amérique du Sud"
          ],
          "correct": 1,
          "level": "facile",
          "explain": "L’essentiel de l’Égypte se trouve en Afrique, notamment la vallée du Nil, Le Caire et les pyramides de Gizeh. La péninsule du Sinaï appartient toutefois à l’Asie, de l’autre côté du canal de Suez. Le pays est donc transcontinental. **À retenir :** associer un pays à un continent est pratique, mais certaines frontières continentales traversent un même État."
        },
        {
          "q": "Quel est le pays le plus peuplé du monde ?",
          "options": [
            "La Chine",
            "L’Indonésie",
            "Les États-Unis",
            "L’Inde"
          ],
          "correct": 3,
          "level": "facile",
          "explain": "L’Inde a dépassé la Chine en population selon les estimations des Nations unies de 2023. Cette population immense ne vit pas uniquement dans les grandes villes : les campagnes restent essentielles à la vie du pays. **À retenir :** le pays le plus peuplé n’est pas forcément le plus vaste, ni celui où la densité moyenne est la plus élevée."
        },
        {
          "q": "Quelle montagne possède le sommet le plus élevé au-dessus du niveau de la mer ?",
          "options": [
            "Le K2",
            "L’Everest",
            "Le Kangchenjunga",
            "Le Makalu"
          ],
          "correct": 1,
          "level": "facile",
          "explain": "L’Everest se situe dans l’Himalaya, à la frontière du Népal et de la Chine. Il détient le record d’altitude au-dessus du niveau de la mer. Ce critère compte : mesuré depuis sa base sous-marine, le Mauna Kea est plus haut. **À retenir :** avant de comparer deux montagnes, il faut préciser si l’on mesure leur altitude ou leur hauteur depuis la base."
        },
        {
          "q": "Quel est le plus petit État souverain du monde par sa superficie ?",
          "options": [
            "Le Vatican",
            "Monaco",
            "Saint-Marin",
            "Le Liechtenstein"
          ],
          "correct": 0,
          "level": "facile",
          "explain": "La Cité du Vatican est un État indépendant entièrement entouré par Rome. Malgré son territoire minuscule, elle possède ses propres institutions et entretient, par l’intermédiaire du Saint-Siège, des relations diplomatiques avec de nombreux pays. **À retenir :** la superficie ne détermine ni la souveraineté d’un État ni son influence culturelle et religieuse dans le monde."
        },
        {
          "q": "Quelle mer borde la Belgique ?",
          "options": [
            "La Manche",
            "La mer du Nord",
            "La mer Baltique",
            "La mer d’Irlande"
          ],
          "correct": 1,
          "level": "facile",
          "explain": "Toute la côte belge donne sur la mer du Nord, notamment à Ostende, Blankenberge et Knokke-Heist. Cette mer peu profonde est parcourue par des routes commerciales très fréquentées et connaît des marées. Elle communique avec la Manche par le pas de Calais. **À retenir :** deux mers peuvent être reliées et voisines tout en portant des noms différents."
        },
        {
          "q": "Quel est le plus grand désert chaud du monde ?",
          "options": [
            "Le désert d’Arabie",
            "Le Sahara",
            "Le Kalahari",
            "Le désert du Thar"
          ],
          "correct": 1,
          "level": "facile",
          "explain": "Le Sahara est le plus vaste désert chaud, mais il ne se compose pas uniquement de dunes : on y trouve aussi des plateaux rocheux et des montagnes. L’Antarctique est plus grand et constitue également un désert, car il reçoit très peu de précipitations. **À retenir :** un désert se définit d’abord par son aridité, pas par sa chaleur ni par son sable."
        },
        {
          "q": "Quel est le plus vaste pays du monde ?",
          "options": [
            "La Russie",
            "Le Canada",
            "La Chine",
            "Les États-Unis"
          ],
          "correct": 0,
          "level": "facile",
          "explain": "La Russie s’étend de l’Europe orientale jusqu’aux rivages du Pacifique, en traversant une grande partie de l’Asie. Son immensité rassemble des forêts, des plaines, des montagnes et des régions arctiques. Pourtant, la population y est très inégalement répartie. **À retenir :** la superficie d’un pays ne renseigne pas directement sur le nombre d’habitants ni sur leur répartition."
        },
        {
          "q": "Quelle ligne imaginaire sépare les hémisphères Nord et Sud ?",
          "options": [
            "Le tropique du Cancer",
            "Le méridien de Greenwich",
            "Le cercle polaire arctique",
            "L’équateur"
          ],
          "correct": 3,
          "level": "facile",
          "explain": "L’équateur correspond à la latitude zéro et partage la Terre en deux hémisphères, Nord et Sud. Il ne faut pas le confondre avec Greenwich, qui sert de référence aux longitudes. Ces lignes n’existent pas physiquement dans le paysage. **À retenir :** les coordonnées géographiques sont un système de repérage construit pour localiser précisément un point sur la planète."
        },
        {
          "q": "Quelle ville est surnommée « la ville qui ne dort jamais » ?",
          "options": [
            "Chicago",
            "Los Angeles",
            "New York",
            "Las Vegas"
          ],
          "correct": 2,
          "level": "facile",
          "explain": "New York doit notamment son surnom à son activité permanente, à ses spectacles et à son réseau de métro qui fonctionne jour et nuit. Ce surnom célèbre ne signifie évidemment pas que personne n’y dort. **À retenir :** les surnoms de villes racontent une image culturelle ou une réputation ; ils ne constituent pas toujours une description littérale ni exclusive."
        },
        {
          "q": "Quelle est la plus grande île du monde, en excluant les continents ?",
          "options": [
            "La Nouvelle-Guinée",
            "Bornéo",
            "Le Groenland",
            "Madagascar"
          ],
          "correct": 2,
          "level": "facile",
          "explain": "Le Groenland est considéré comme la plus grande île lorsque l’on exclut les masses continentales comme l’Australie. Une immense calotte glaciaire recouvre la majeure partie de son territoire. Sur certaines cartes, il semble presque aussi grand que l’Afrique, ce qui est trompeur. **À retenir :** les projections cartographiques peuvent fortement agrandir les terres situées près des pôles."
        },
        {
          "q": "Quel pays est partagé entre la Thrace orientale, en Europe, et l’Anatolie, en Asie ?",
          "options": [
            "La Grèce",
            "La Bulgarie",
            "La Turquie",
            "L’Iran"
          ],
          "correct": 2,
          "level": "facile",
          "explain": "La Turquie possède une petite partie européenne, la Thrace orientale, et une grande partie asiatique, l’Anatolie. Istanbul s’étend de part et d’autre du Bosphore, qui sépare ces deux ensembles. D’autres pays, dont la Russie, sont aussi transcontinentaux. **À retenir :** une frontière entre continents est une convention géographique et ne correspond pas nécessairement à une frontière politique."
        },
        {
          "q": "Quel est le plus grand récif corallien du monde ?",
          "options": [
            "La barrière de corail du Belize",
            "Le récif de Nouvelle-Calédonie",
            "La Grande Barrière de corail",
            "Le récif de la mer Rouge"
          ],
          "correct": 2,
          "level": "facile",
          "explain": "La Grande Barrière de corail longe le nord-est de l’Australie. Elle est formée de nombreux récifs construits par de minuscules animaux, les coraux, et abrite une grande diversité d’espèces. Une eau trop chaude peut provoquer leur blanchissement. **À retenir :** un paysage gigantesque peut résulter de l’activité d’organismes minuscules et rester très sensible aux changements du milieu."
        },
        {
          "q": "Dans quel plan d’eau très salé la densité de l’eau permet-elle de flotter particulièrement facilement ?",
          "options": [
            "La mer Rouge",
            "La mer Morte",
            "La mer Caspienne",
            "La mer d’Aral"
          ],
          "correct": 1,
          "level": "facile",
          "explain": "La mer Morte est en réalité un lac salé. Sa forte salinité augmente la densité de l’eau, ce qui facilite la flottaison du corps humain. Cela ne rend pas la baignade sans danger : on peut s’y noyer, et l’eau irrite les yeux. **À retenir :** flotter plus facilement est un effet physique de la densité, pas une garantie de sécurité."
        },
        {
          "q": "Dans quel pays se trouve le Kilimandjaro ?",
          "options": [
            "Le Kenya",
            "L’Ouganda",
            "L’Éthiopie",
            "La Tanzanie"
          ],
          "correct": 3,
          "level": "facile",
          "explain": "Le Kilimandjaro se trouve en Tanzanie, près de la frontière kényane, ce qui explique certaines confusions. Ce massif volcanique domine la savane et son sommet est le plus haut d’Afrique. En montant, on traverse plusieurs étages de végétation. **À retenir :** le climat varie aussi avec l’altitude, ce qui permet de rencontrer de la glace près de l’équateur."
        },
        {
          "q": "Quel est le plus grand continent du monde ?",
          "options": [
            "L’Afrique",
            "L’Amérique du Nord",
            "L’Antarctique",
            "L’Asie"
          ],
          "correct": 3,
          "level": "facile",
          "explain": "L’Asie est le plus vaste continent et rassemble des milieux très différents, des déserts d’Arabie aux forêts tropicales d’Asie du Sud-Est. Elle forme avec l’Europe une même grande masse terrestre, l’Eurasie. **À retenir :** les continents ne sont pas tous séparés par des océans ; leur découpage associe des critères géographiques, historiques et culturels."
        },
        {
          "q": "Quel océan se trouve entre l’Afrique, l’Asie et l’Australie ?",
          "options": [
            "L’océan Atlantique",
            "L’océan Pacifique",
            "L’océan Indien",
            "L’océan Austral"
          ],
          "correct": 2,
          "level": "facile",
          "explain": "L’océan Indien s’étend entre l’Afrique, l’Asie et l’Australie. Pendant des siècles, les navigateurs y ont utilisé les vents de mousson pour organiser leurs voyages commerciaux selon les saisons. Ces échanges ont relié des populations très éloignées. **À retenir :** un océan n’est pas seulement une séparation entre les terres ; il peut aussi être un espace de circulation."
        },
        {
          "q": "Quelle capitale est reconnaissable à la place Rouge et au Kremlin ?",
          "options": [
            "Moscou",
            "Saint-Pétersbourg",
            "Kyiv",
            "Minsk"
          ],
          "correct": 0,
          "level": "facile",
          "explain": "La place Rouge et le Kremlin se trouvent à Moscou, capitale de la Russie. Le Kremlin est un ensemble fortifié qui abrite notamment des palais, des cathédrales et des institutions politiques. Saint-Pétersbourg a aussi été capitale à une autre époque. **À retenir :** le statut de capitale peut changer, tandis que les monuments conservent la mémoire des anciens centres de pouvoir."
        },
        {
          "q": "Quel pays s’étend sur onze fuseaux horaires, de la mer Baltique jusqu’au Pacifique ?",
          "options": [
            "Le Canada",
            "Les États-Unis",
            "La Russie",
            "L’Australie"
          ],
          "correct": 2,
          "level": "moyen",
          "explain": "La Russie utilise onze fuseaux horaires : dix sur son territoire d’un seul tenant, et un onzième pour l’exclave de Kaliningrad, sur la Baltique. Quand la journée commence à son extrémité orientale, la partie occidentale peut encore être à la date précédente. La France couvre davantage de fuseaux si l’on inclut ses territoires ultramarins. **À retenir :** un record de fuseaux horaires dépend du périmètre retenu, et l’heure légale reste une décision politique."
        },
        {
          "q": "Quel pays possède plus d’un millier d’îles, îlots et récifs le long de sa côte adriatique ?",
          "options": [
            "L’Italie",
            "La Croatie",
            "L’Albanie",
            "Le Monténégro"
          ],
          "correct": 1,
          "level": "moyen",
          "explain": "Le littoral croate est accompagné de nombreuses îles, îlots et récifs de l’Adriatique. Dire que le pays est uniquement constitué d’îles serait pourtant faux : il possède un vaste territoire continental. Seule une partie des îles est habitée. **À retenir :** pour comprendre un décompte d’îles, il faut regarder si les petits îlots et les récifs y sont inclus."
        },
        {
          "q": "Quelle mer est souvent considérée comme le plus grand lac du monde ?",
          "options": [
            "La mer Caspienne",
            "La mer Noire",
            "La mer Rouge",
            "La mer Baltique"
          ],
          "correct": 0,
          "level": "moyen",
          "explain": "La mer Caspienne est un immense plan d’eau fermé, bordé notamment par la Russie, l’Iran et le Kazakhstan. Son eau est saumâtre, environ trois fois moins salée que l’eau de mer, et elle n’a pas de débouché naturel vers l’océan mondial. On la décrit donc géographiquement comme un lac. **À retenir :** le mot « mer » dans un nom ne suffit pas à déterminer la nature d’un plan d’eau."
        },
        {
          "q": "Quelle capitale d’un État souverain est la plus australe du monde ?",
          "options": [
            "Canberra",
            "Buenos Aires",
            "Santiago",
            "Wellington"
          ],
          "correct": 3,
          "level": "moyen",
          "explain": "Wellington, en Nouvelle-Zélande, se trouve plus au sud que Canberra, Buenos Aires ou Santiago. Elle occupe l’extrémité sud de l’île du Nord, près du détroit de Cook. Ce record concerne les capitales d’États souverains, pas toutes les villes. **À retenir :** pour comparer une position nord-sud, on utilise la latitude et l’on précise la catégorie de lieux comparés."
        },
        {
          "q": "Quelle chaîne de montagnes marque traditionnellement la frontière entre l’Europe et l’Asie ?",
          "options": [
            "Les Balkans",
            "Les Carpates",
            "L’Altaï",
            "Les monts Oural"
          ],
          "correct": 3,
          "level": "moyen",
          "explain": "Les monts Oural sont une chaîne ancienne qui traverse la Russie du nord au sud. Ils constituent une partie de la limite conventionnelle entre l’Europe et l’Asie, prolongée ailleurs par d’autres repères. L’Europe et l’Asie ne sont d’ailleurs pas deux blocs terrestres séparés. **À retenir :** les frontières des continents peuvent être des conventions, contrairement à certaines frontières naturelles évidentes comme un océan."
        },
        {
          "q": "Quel est le plus vaste pays enclavé du monde, sans accès direct à l’océan mondial ?",
          "options": [
            "La Mongolie",
            "Le Tchad",
            "Le Niger",
            "Le Kazakhstan"
          ],
          "correct": 3,
          "level": "moyen",
          "explain": "Le Kazakhstan est le plus vaste pays sans accès direct à l’océan mondial. Il borde pourtant la mer Caspienne : comme celle-ci est fermée, ce littoral ne lui donne pas d’ouverture maritime océanique. Le commerce doit donc passer par des territoires voisins ou des réseaux de transport. **À retenir :** être enclavé signifie manquer d’accès direct à l’océan, pas forcément manquer de rivages."
        },
        {
          "q": "Dans quelle ville se trouve l’observatoire par lequel passe le méridien de Greenwich ?",
          "options": [
            "Paris",
            "Lisbonne",
            "Amsterdam",
            "Londres"
          ],
          "correct": 3,
          "level": "moyen",
          "explain": "Greenwich est un quartier de Londres où se trouve un ancien observatoire royal. Son méridien historique a été adopté comme référence internationale des longitudes en 1884. Les systèmes géodésiques modernes utilisent un repère légèrement différent. **À retenir :** les coordonnées et les heures s’appuient sur des conventions partagées, indispensables pour que les cartes et les voyages restent cohérents."
        },
        {
          "q": "Quel pays est traditionnellement présenté comme ayant trois capitales pour ses fonctions exécutive, législative et judiciaire ?",
          "options": [
            "L’Afrique du Sud",
            "La Bolivie",
            "Les Pays-Bas",
            "La Tanzanie"
          ],
          "correct": 0,
          "level": "moyen",
          "explain": "L’Afrique du Sud est traditionnellement présentée avec Pretoria pour l’exécutif, Le Cap pour le Parlement et Bloemfontein pour la fonction judiciaire. Cette répartition reflète des compromis historiques. Elle mérite une nuance : la Cour constitutionnelle siège à Johannesburg. **À retenir :** les institutions d’un pays peuvent être réparties entre plusieurs villes, et un résumé scolaire simplifie parfois une organisation plus complexe."
        },
        {
          "q": "Quel pays scandinave est célèbre pour le soleil de minuit au cap Nord ?",
          "options": [
            "La Norvège",
            "La Suède",
            "Le Danemark",
            "L’Islande"
          ],
          "correct": 0,
          "level": "moyen",
          "explain": "Dans le nord de la Norvège, le soleil peut rester au-dessus de l’horizon toute la journée pendant une partie de l’été. Ce phénomène vient de l’inclinaison de l’axe terrestre et se produit aussi ailleurs au-delà des cercles polaires. En hiver, la situation s’inverse. **À retenir :** la durée du jour dépend de la saison et de la latitude, pas seulement de l’heure affichée."
        },
        {
          "q": "Dans quel pays se trouve le Salar de Uyuni, le plus grand désert de sel du monde ?",
          "options": [
            "Le Chili",
            "La Bolivie",
            "L’Argentine",
            "Le Pérou"
          ],
          "correct": 1,
          "level": "moyen",
          "explain": "Le Salar de Uyuni, en Bolivie, correspond aux vestiges d’anciens lacs qui se sont progressivement asséchés. Une mince couche d’eau peut transformer sa surface en miroir spectaculaire pendant la saison humide. Sous la croûte de sel se trouvent des saumures. **À retenir :** un désert de sel raconte l’histoire de l’eau et du climat, même lorsque son aspect actuel semble parfaitement sec."
        },
        {
          "q": "Parmi ces pays, lequel possède le plus long réseau routier total ?",
          "options": [
            "La Chine",
            "La Russie",
            "Le Brésil",
            "Les États-Unis"
          ],
          "correct": 3,
          "level": "moyen",
          "explain": "Les États-Unis disposent d’un immense réseau de routes, reliant grandes métropoles, campagnes et territoires très éloignés. Les autoroutes inter-États n’en représentent qu’une partie : rues locales et routes rurales comptent aussi. Les comparaisons varient selon la date et la méthode de décompte. L’Inde est très proche, et certains classements la placent déjà devant. **À retenir :** la longueur totale d’un réseau routier ne doit pas être confondue avec celle des seules autoroutes."
        },
        {
          "q": "Quelle cité-État d’Asie du Sud-Est est l’un des territoires les plus densément peuplés du monde ?",
          "options": [
            "Brunei",
            "Le Timor oriental",
            "Singapour",
            "Les Maldives"
          ],
          "correct": 2,
          "level": "moyen",
          "explain": "Singapour est un État indépendant dont le territoire s’organise autour d’une grande ville et de plusieurs îles. Sa forte densité impose une gestion précise du logement, des transports et des espaces verts. Une partie des terres a été gagnée sur la mer. **À retenir :** la densité est un rapport entre population et superficie, pas simplement le nombre total d’habitants."
        },
        {
          "q": "Quelle ville allemande a été séparée par un mur pendant près de trente ans ?",
          "options": [
            "Berlin",
            "Bonn",
            "Munich",
            "Hambourg"
          ],
          "correct": 0,
          "level": "moyen",
          "explain": "Le mur de Berlin a séparé la ville de 1961 à 1989, pendant la guerre froide. Il empêchait surtout les habitants de l’Est de partir vers l’Ouest. Son ouverture est devenue un symbole majeur de la fin de cette division. **À retenir :** les frontières peuvent bouleverser des quartiers et des familles, même à l’intérieur d’une seule ville."
        },
        {
          "q": "Quelle ville belge est surnommée « la Venise du Nord » ?",
          "options": [
            "Gand",
            "Anvers",
            "Bruges",
            "Namur"
          ],
          "correct": 2,
          "level": "moyen",
          "explain": "Bruges doit son surnom de « Venise du Nord » à ses canaux et à son centre ancien. Son développement médiéval était lié au commerce et à ses connexions maritimes. D’autres villes européennes portent aussi ce surnom, ce qui rend la précision « belge » utile. **À retenir :** les surnoms touristiques peuvent être partagés et ne constituent pas des identifiants uniques."
        },
        {
          "q": "Quel est le plus haut sommet du Maroc et de toute l’Afrique du Nord ?",
          "options": [
            "Le M’Goun",
            "Le djebel Siroua",
            "Le djebel Toubkal",
            "Le djebel Tidighine"
          ],
          "correct": 2,
          "level": "moyen",
          "explain": "Le djebel Toubkal culmine à 4 167 mètres dans le Haut Atlas, au Maroc. C’est le sommet le plus élevé d’Afrique du Nord, mais pas de toute l’Afrique. La montagne peut connaître la neige et des conditions difficiles malgré la proximité de régions chaudes. **À retenir :** le relief crée des climats locaux que l’image générale d’un pays ne permet pas de deviner."
        },
        {
          "q": "Quelle capitale asiatique portait autrefois le nom d’Edo ?",
          "options": [
            "Kyoto",
            "Tokyo",
            "Osaka",
            "Nagoya"
          ],
          "correct": 1,
          "level": "moyen",
          "explain": "Tokyo s’appelait Edo avant 1868. Son nouveau nom signifie « capitale de l’Est », au moment où le centre du pouvoir impérial se déplaçait depuis Kyoto. La ville moderne conserve encore des traces de cette ancienne organisation. **À retenir :** un changement de nom peut révéler une transformation politique, et les noms des villes constituent parfois de petites archives historiques."
        },
        {
          "q": "Quelle ville marocaine est célèbre pour ses ruelles peintes en bleu ?",
          "options": [
            "Fès",
            "Tétouan",
            "Meknès",
            "Chefchaouen"
          ],
          "correct": 3,
          "level": "moyen",
          "explain": "Chefchaouen se trouve dans le Rif, au nord du Maroc, et sa médina est célèbre pour ses murs peints en bleu. Plusieurs récits circulent sur l’origine de cette tradition, sans qu’une explication unique fasse l’unanimité. **À retenir :** un paysage culturel peut être bien réel et reconnaissable alors que l’histoire précise de ses couleurs reste discutée."
        },
        {
          "q": "Quelle chaîne de montagnes forme une frontière naturelle entre la France et l’Espagne ?",
          "options": [
            "Les Alpes",
            "Les Pyrénées",
            "Le Jura",
            "Les Vosges"
          ],
          "correct": 1,
          "level": "moyen",
          "explain": "Les Pyrénées séparent une grande partie de la France et de l’Espagne, entre l’Atlantique et la Méditerranée. La principauté d’Andorre se trouve dans ce massif. Les cols ont longtemps joué un rôle important dans les déplacements et les échanges. **À retenir :** une montagne peut servir de frontière tout en laissant des passages qui relient les populations de ses deux versants."
        },
        {
          "q": "Quel fleuve traverse Paris avant de se jeter dans la Manche ?",
          "options": [
            "La Loire",
            "La Somme",
            "La Seine",
            "La Garonne"
          ],
          "correct": 2,
          "level": "moyen",
          "explain": "La Seine traverse Paris puis Rouen avant de rejoindre la Manche près du Havre et de Honfleur. Son bassin versant rassemble les eaux de nombreux affluents. Une pluie tombée loin de Paris peut donc influencer le niveau du fleuve dans la capitale. **À retenir :** pour comprendre un fleuve et ses crues, il faut regarder tout le territoire qui l’alimente."
        },
        {
          "q": "Quel fleuve traverse Londres ?",
          "options": [
            "La Severn",
            "La Trent",
            "La Tamise",
            "La Mersey"
          ],
          "correct": 2,
          "level": "moyen",
          "explain": "La Tamise traverse Londres et rejoint la mer du Nord par un large estuaire. Les marées remontent jusqu’à la capitale, qui possède une barrière mobile pour réduire le risque d’inondation. Un fleuve urbain dépend donc aussi de la mer. **À retenir :** à l’approche d’un estuaire, le niveau de l’eau résulte à la fois du débit du fleuve et des marées."
        },
        {
          "q": "En 2025, quel pays comptait le plus grand nombre de biens inscrits au patrimoine mondial de l’UNESCO ?",
          "options": [
            "La Chine",
            "L’Italie",
            "L’Espagne",
            "La France"
          ],
          "correct": 1,
          "level": "difficile",
          "explain": "L’Italie figure en tête du nombre de biens inscrits au patrimoine mondial de l’UNESCO en 2025. La liste comprend des centres historiques, mais aussi des paysages et des sites naturels. Un bien peut regrouper plusieurs lieux. **À retenir :** ce classement évolue avec les nouvelles inscriptions et ne mesure pas toute la richesse patrimoniale d’un pays."
        },
        {
          "q": "Quelle est la capitale européenne située à la plus haute altitude ?",
          "options": [
            "Madrid",
            "Berne",
            "Vaduz",
            "Andorre-la-Vieille"
          ],
          "correct": 3,
          "level": "difficile",
          "explain": "Andorre-la-Vieille est située à plus de 1 000 mètres d’altitude, au cœur des Pyrénées. Elle dépasse ainsi Madrid, souvent citée à tort lorsque l’on oublie les petits États. Le relief contraint l’organisation de la ville dans sa vallée. **À retenir :** les micro-États doivent aussi être inclus lorsque l’on compare les capitales européennes."
        },
        {
          "q": "Pourquoi Canberra a-t-elle été choisie comme capitale de l’Australie ?",
          "options": [
            "Pour installer le gouvernement dans le principal port commercial",
            "Pour trouver un compromis entre Sydney et Melbourne",
            "Pour conserver le siège historique du pouvoir colonial",
            "Pour rapprocher la capitale des premières mines d’or"
          ],
          "correct": 1,
          "level": "difficile",
          "explain": "Sydney et Melbourne rivalisaient pour devenir la capitale fédérale australienne. Le choix d’une nouvelle ville, Canberra, a permis un compromis, tandis que Melbourne accueillait provisoirement le gouvernement. Canberra a ensuite été aménagée selon un plan d’ensemble. **À retenir :** une capitale n’est pas nécessairement la plus grande ville ; son emplacement peut répondre à un équilibre politique."
        },
        {
          "q": "Quel pays abrite la plus grande partie du bassin amazonien ?",
          "options": [
            "Le Brésil",
            "Le Pérou",
            "La Colombie",
            "La Bolivie"
          ],
          "correct": 0,
          "level": "difficile",
          "explain": "La plus grande partie du bassin amazonien se situe au Brésil, mais cet ensemble dépasse largement ses frontières. Un bassin versant réunit les terres dont les eaux convergent vers un même réseau fluvial. Il ne correspond pas exactement aux limites de la forêt. **À retenir :** bassin d’un fleuve, région naturelle et territoire d’un pays sont trois découpages différents."
        },
        {
          "q": "Quel village du Meghalaya, souvent présenté comme le lieu le plus arrosé du monde, affiche une moyenne annuelle citée autour de 11 900 mm ?",
          "options": [
            "Cherrapunji",
            "Mawsynram",
            "Agumbe",
            "Mahabaleshwar"
          ],
          "correct": 1,
          "level": "difficile",
          "explain": "Mawsynram se trouve dans le Meghalaya, au nord-est de l’Inde. L’air humide de la mousson y est forcé de monter contre le relief, ce qui favorise des précipitations considérables. D’autres lieux voisins détiennent des records pour des périodes particulières. **À retenir :** le record d’une année exceptionnelle n’est pas la même chose qu’une moyenne calculée sur plusieurs décennies."
        },
        {
          "q": "Quel est le pays africain le plus peuplé parmi ceux où le français est langue officielle ?",
          "options": [
            "Le Cameroun",
            "La République démocratique du Congo",
            "Madagascar",
            "La Côte d’Ivoire"
          ],
          "correct": 1,
          "level": "difficile",
          "explain": "La République démocratique du Congo est le pays le plus peuplé parmi ceux où le français est langue officielle. Cela ne signifie pas que toute sa population parle français : de nombreuses langues y sont utilisées, notamment le lingala et le swahili. **À retenir :** la population d’un pays francophone et le nombre de ses locuteurs francophones sont deux chiffres distincts."
        },
        {
          "q": "Dans quel pays le pont du Grand Canyon de Huajiang, ouvert en 2025, franchit-il une vallée à plus de 600 mètres de hauteur ?",
          "options": [
            "La Turquie",
            "Le Mexique",
            "La France",
            "La Chine"
          ],
          "correct": 3,
          "level": "difficile",
          "explain": "Le pont du Grand Canyon de Huajiang, en Chine, a ouvert en septembre 2025. Son tablier passe à plus de 600 mètres au-dessus du fond de la vallée. Ce record mesure le vide sous la chaussée, pas la hauteur des pylônes. **À retenir :** « pont le plus haut » et « structure de pont la plus haute » désignent deux mesures différentes."
        },
        {
          "q": "Quelle montagne turque est traditionnellement associée à l’arche de Noé ?",
          "options": [
            "Le mont Nemrut",
            "Le mont Ararat",
            "Le mont Erciyes",
            "Le mont Süphan"
          ],
          "correct": 1,
          "level": "difficile",
          "explain": "Le mont Ararat est un volcan situé dans l’est de la Turquie. Il est traditionnellement associé au récit de l’arche de Noé, ce qui lui donne une importance religieuse et culturelle particulière. Cette association n’est pas une preuve archéologique de la présence d’une arche. **À retenir :** il faut distinguer une tradition attachée à un lieu d’un fait démontré scientifiquement."
        },
        {
          "q": "Quel désert côtier d’Afrique australe profite des brouillards liés au courant froid de Benguela ?",
          "options": [
            "Le désert du Kalahari",
            "Le désert du Karoo",
            "Le désert du Namib",
            "Le désert de Danakil"
          ],
          "correct": 2,
          "level": "difficile",
          "explain": "Le Namib longe l’océan Atlantique en Afrique australe. Le courant froid de Benguela favorise des brouillards, alors que la pluie reste rare. Certaines plantes et certains animaux profitent de cette humidité pour survivre. **À retenir :** les précipitations ne sont pas la seule source d’eau d’un écosystème ; le brouillard peut aussi jouer un rôle essentiel."
        },
        {
          "q": "Avec quel pays la France partage-t-elle sa plus longue frontière terrestre ?",
          "options": [
            "L’Espagne, par les Pyrénées",
            "La Belgique, au nord de la métropole",
            "Le Brésil, le long de la Guyane française",
            "Le Suriname, à l’ouest de la Guyane"
          ],
          "correct": 2,
          "level": "difficile",
          "explain": "La frontière entre la Guyane française et le Brésil est plus longue que chacune des frontières terrestres de la France métropolitaine. La Guyane fait partie du territoire français : elle compte donc dans cette comparaison. **À retenir :** pour décrire les frontières d’un État, il faut considérer tout son territoire et ne pas limiter spontanément la carte à sa partie européenne."
        },
        {
          "q": "Quel immense pays utilise une seule heure officielle malgré sa très grande largeur ?",
          "options": [
            "La Russie",
            "La Chine",
            "Le Canada",
            "L’Australie"
          ],
          "correct": 1,
          "level": "difficile",
          "explain": "La Chine utilise officiellement l’heure de Pékin sur l’ensemble de son territoire, malgré son importante extension d’est en ouest. L’heure solaire et l’heure légale sont donc très décalées dans certaines régions occidentales. Des usages locaux peuvent aussi exister. **À retenir :** l’heure officielle est un choix administratif et ne suit pas obligatoirement la position du soleil."
        },
        {
          "q": "Dans quel pays une église de plus de 600 tonnes a-t-elle été déplacée à cause d’une mine ?",
          "options": [
            "La Norvège, à Narvik",
            "La Finlande, à Rovaniemi",
            "L’Islande, à Akureyri",
            "La Suède, à Kiruna"
          ],
          "correct": 3,
          "level": "difficile",
          "explain": "En août 2025, l’église de Kiruna, en Suède, a été déplacée entière sur environ cinq kilomètres. Cette opération accompagnait le déplacement d’une partie de la ville, nécessaire à cause des déformations du sol liées à la mine. **À retenir :** l’exploitation du sous-sol peut transformer l’organisation d’une ville et obliger à inventer des moyens exceptionnels de protéger son patrimoine."
        },
        {
          "q": "Dans quel pays se trouve le cratère de l’astéroïde associé à la disparition des dinosaures non aviens ?",
          "options": [
            "Le Mexique, dans le Yucatán",
            "Le Canada, dans l’Ontario",
            "L’Afrique du Sud, à Vredefort",
            "L’Australie, dans le bassin de Yarrabubba"
          ],
          "correct": 0,
          "level": "difficile",
          "explain": "Le cratère de Chicxulub se trouve dans la région du Yucatán, au Mexique, en partie sous la mer. L’impact date d’environ 66 millions d’années et est associé à une extinction massive. Les oiseaux descendent toutefois de dinosaures qui ont survécu. **À retenir :** parler des dinosaures « non aviens » évite d’oublier que les oiseaux appartiennent aussi à cette lignée."
        },
        {
          "q": "Dans quel pays se trouve Wadi Al-Hitan, une vallée désertique célèbre pour ses fossiles de baleines ?",
          "options": [
            "La Jordanie",
            "La Namibie",
            "La Mongolie",
            "L’Égypte"
          ],
          "correct": 3,
          "level": "difficile",
          "explain": "À Wadi Al-Hitan, en Égypte, des fossiles de baleines témoignent d’un ancien milieu marin aujourd’hui devenu désertique. Certains restes permettent aussi d’étudier l’évolution des cétacés à partir d’ancêtres terrestres. Le paysage actuel ne ressemble donc pas au milieu où vivaient ces animaux. **À retenir :** les fossiles permettent de reconstituer des environnements disparus et les transformations du vivant."
        },
        {
          "q": "Quelle ville est la capitale officielle des Pays-Bas, bien que le gouvernement siège à La Haye ?",
          "options": [
            "Rotterdam",
            "Utrecht",
            "Amsterdam",
            "Maastricht"
          ],
          "correct": 2,
          "level": "difficile",
          "explain": "Amsterdam est la capitale des Pays-Bas, mais le gouvernement et le Parlement siègent à La Haye. Cette distinction surprend quand on imagine que toutes les institutions doivent être réunies au même endroit. Elle est pourtant inscrite dans l’organisation du pays. **À retenir :** le titre de capitale et la localisation effective des institutions ne coïncident pas toujours."
        },
        {
          "q": "Quelle capitale porte un nom signifiant littéralement « capitale du Nord » en chinois ?",
          "options": [
            "Pékin",
            "Nankin",
            "Tokyo",
            "Xi’an"
          ],
          "correct": 0,
          "level": "difficile",
          "explain": "Le nom chinois de Pékin, Beijing, signifie « capitale du Nord ». Nanjing, connue en français sous le nom de Nankin, signifie « capitale du Sud ». Ces noms gardent la trace de positions et de fonctions historiques. **À retenir :** décomposer un nom de lieu peut aider à comprendre la géographie, mais aussi l’histoire politique d’un pays."
        },
        {
          "q": "Quelle ville marocaine est surnommée la « porte du désert » et accueille de nombreux studios de cinéma ?",
          "options": [
            "Zagora",
            "Ouarzazate",
            "Errachidia",
            "Taroudant"
          ],
          "correct": 1,
          "level": "difficile",
          "explain": "Ouarzazate, au sud du Haut Atlas, est associée aux paysages présahariens et à l’industrie du cinéma. Ses environs permettent de représenter des lieux et des époques très variés à l’écran. Les studios ont ainsi ajouté une activité économique à sa position de carrefour. **À retenir :** le paysage d’un territoire peut devenir une ressource culturelle autant qu’une ressource touristique."
        },
        {
          "q": "Quel fleuve a creusé le Grand Canyon pendant des millions d’années ?",
          "options": [
            "Le Rio Grande",
            "Le Colorado",
            "Le Columbia",
            "Le Missouri"
          ],
          "correct": 1,
          "level": "difficile",
          "explain": "Le Colorado et ses affluents ont profondément entaillé les roches du Grand Canyon. Le soulèvement du plateau, l’érosion et une longue histoire géologique ont participé à la formation du paysage. Les couches visibles n’ont pas toutes le même âge. **À retenir :** un canyon résulte d’une évolution dans le temps, et ses parois permettent de lire une partie de l’histoire des roches."
        },
        {
          "q": "Quel pays africain possède davantage de pyramides que l’Égypte ?",
          "options": [
            "L’Éthiopie",
            "La Libye",
            "Le Soudan",
            "L’Algérie"
          ],
          "correct": 2,
          "level": "difficile",
          "explain": "Le Soudan abrite de nombreuses pyramides liées aux royaumes de Koush, notamment autour de Méroé. Elles sont généralement plus petites et plus élancées que les grandes pyramides de Gizeh. Leur nombre rappelle l’importance de civilisations parfois moins connues du grand public. **À retenir :** la célébrité d’un site ne reflète pas forcément le nombre de monuments ni toute la diversité historique d’une région."
        },
        {
          "q": "Quel est le seul pays africain où l’espagnol est une langue officielle ?",
          "options": [
            "Le Cap-Vert",
            "La Guinée-Bissau",
            "La Guinée équatoriale",
            "São Tomé-et-Príncipe"
          ],
          "correct": 2,
          "level": "difficile",
          "explain": "L’espagnol est langue officielle en Guinée équatoriale, héritage de la colonisation espagnole. Le pays utilise aussi d’autres langues, notamment africaines, et possède une partie continentale ainsi que des îles. Son nom ne doit pas le faire confondre avec la Guinée ou la Guinée-Bissau. **À retenir :** les langues officielles racontent souvent une histoire politique plutôt qu’une simple proximité géographique."
        },
        {
          "q": "Quelle île est considérée comme l’endroit habité en permanence le plus isolé du monde ?",
          "options": [
            "Sainte-Hélène",
            "Tristan da Cunha",
            "L’île de Pâques",
            "L’île de l’Ascension"
          ],
          "correct": 1,
          "level": "très difficile",
          "explain": "Tristan da Cunha se trouve dans l’Atlantique Sud, loin de tout continent. Son isolement concerne une île habitée en permanence : les approvisionnements et les déplacements y dépendent fortement de la mer. D’autres lieux inhabités sont encore plus éloignés des terres. **À retenir :** un record d’isolement change selon que l’on parle d’une population, d’une île ou d’un point au milieu de l’océan."
        },
        {
          "q": "Comment s’appelle le point de l’océan le plus éloigné de toute terre émergée ?",
          "options": [
            "Le point Nemo",
            "Le point Challenger",
            "Le point de convergence antarctique",
            "Le point de Null Island"
          ],
          "correct": 0,
          "level": "très difficile",
          "explain": "Le point Nemo est le pôle océanique d’inaccessibilité, dans le Pacifique Sud. Les terres les plus proches se trouvent à environ 2 688 kilomètres. Il ne s’agit ni d’une île ni du point le plus profond de l’océan. **À retenir :** éloignement, profondeur et position sur une carte sont des caractéristiques différentes, même lorsqu’elles concernent toutes un lieu maritime."
        },
        {
          "q": "Dans quel désert des pierres se déplacent-elles en laissant de longues traces au sol ?",
          "options": [
            "La vallée de la Mort, aux États-Unis",
            "Le désert d’Atacama, au Chili",
            "Le désert du Namib, en Namibie",
            "Le désert de Gobi, en Mongolie"
          ],
          "correct": 0,
          "level": "très difficile",
          "explain": "À Racetrack Playa, dans la vallée de la Mort, certaines pierres laissent de longues traces sur le sol. Des observations ont montré que de fines plaques de glace, poussées par le vent sur une faible épaisseur d’eau, peuvent les déplacer. **À retenir :** un phénomène apparemment mystérieux peut résulter d’une combinaison rare de conditions naturelles tout à fait mesurables."
        },
        {
          "q": "Sur quel continent un glacier laisse-t-il s’écouler une eau rouge surnommée « Blood Falls » ?",
          "options": [
            "L’Europe",
            "L’Amérique du Nord",
            "L’Antarctique",
            "L’Asie"
          ],
          "correct": 2,
          "level": "très difficile",
          "explain": "Les Blood Falls se trouvent en Antarctique, au glacier Taylor. Une eau très salée, riche en fer, s’écoule depuis le glacier et prend une teinte rougeâtre au contact de l’air. Ce n’est pas du sang. **À retenir :** une couleur spectaculaire peut s’expliquer par la chimie, et un nom évocateur ne doit pas remplacer l’observation du phénomène."
        },
        {
          "q": "Sur quelle île poussent les dragonniers Dracaena cinnabari, connus pour leur résine rouge appelée « sang de dragon » ?",
          "options": [
            "Zanzibar, en Tanzanie",
            "Maurice, dans l’océan Indien",
            "La Réunion, en France",
            "Socotra, au Yémen"
          ],
          "correct": 3,
          "level": "très difficile",
          "explain": "Les dragonniers de Socotra sont reconnaissables à leur couronne en forme de parasol et à leur résine rouge. L’île, qui appartient au Yémen, abrite de nombreuses espèces endémiques, présentes naturellement nulle part ailleurs. Son isolement a favorisé cette originalité. **À retenir :** les îles peuvent être de précieux réservoirs de biodiversité, mais leurs espèces très localisées sont particulièrement vulnérables."
        },
        {
          "q": "Dans quel pays construit-on des ponts vivants en guidant les racines des arbres ?",
          "options": [
            "Le Népal, dans l’Annapurna",
            "L’Inde, dans le Meghalaya",
            "Le Bhoutan, dans la vallée de Paro",
            "Le Sri Lanka, dans les hauts plateaux"
          ],
          "correct": 1,
          "level": "très difficile",
          "explain": "Dans le Meghalaya, des communautés guident les racines aériennes de figuiers pour former des ponts vivants. Leur construction demande des années de croissance, d’entretien et de transmission des savoirs. L’ouvrage continue ensuite à se développer avec l’arbre. **À retenir :** certaines infrastructures peuvent s’appuyer sur les propriétés du vivant, à condition de respecter un rythme bien différent de celui du béton."
        },
        {
          "q": "Dans quel pays se trouve Coober Pedy, où de nombreux habitants vivent sous terre ?",
          "options": [
            "L’Afrique du Sud",
            "L’Australie",
            "La Namibie",
            "Le Mexique"
          ],
          "correct": 1,
          "level": "très difficile",
          "explain": "Coober Pedy est une ville australienne liée à l’extraction de l’opale. De nombreux logements y sont creusés dans le sol afin de profiter de températures intérieures plus stables que celles de l’air extérieur. On y trouve aussi des bâtiments collectifs souterrains. **À retenir :** l’architecture peut utiliser les propriétés thermiques du terrain pour s’adapter à un climat très chaud."
        },
        {
          "q": "Quel continent aujourd’hui glacé abritait autrefois de vastes forêts ?",
          "options": [
            "L’Antarctique",
            "L’Europe",
            "L’Asie",
            "L’Amérique du Nord"
          ],
          "correct": 0,
          "level": "très difficile",
          "explain": "Des pollens, des racines et d’autres traces végétales montrent que certaines régions de l’Antarctique abritaient des forêts il y a des dizaines de millions d’années. Ces milieux existaient sous un climat global bien plus chaud. **À retenir :** l’aspect actuel d’un continent n’est pas permanent ; la géologie et les fossiles permettent de reconstituer des climats très différents du présent."
        },
        {
          "q": "Quelle explication correspond le mieux aux connaissances disponibles sur le triangle des Bermudes ?",
          "options": [
            "Une anomalie magnétique régionale perturbe régulièrement les instruments",
            "Des émissions de méthane constituent la cause principale des naufrages",
            "Des accidents sans anomalie statistique démontrée, amplifiés par les récits",
            "Un croisement de courants rend cette zone nettement plus meurtrière"
          ],
          "correct": 2,
          "level": "très difficile",
          "explain": "Aucune preuve ne montre que les disparitions soient anormalement fréquentes dans le triangle des Bermudes par rapport à d’autres zones maritimes très fréquentées. Tempêtes, courants et erreurs de navigation peuvent contribuer à des accidents. Certains récits ont aussi été exagérés. **À retenir :** pour évaluer un mystère, il faut comparer les faits, le trafic et les sources, pas seulement accumuler des histoires spectaculaires."
        },
        {
          "q": "Quelle ligne imaginaire fait avancer ou reculer la date d’un jour lorsqu’on la franchit ?",
          "options": [
            "Le méridien de Greenwich",
            "Le tropique du Capricorne",
            "L’équateur",
            "La ligne internationale de changement de date"
          ],
          "correct": 3,
          "level": "très difficile",
          "explain": "La ligne internationale de changement de date traverse principalement le Pacifique, près du méridien de 180 degrés. Elle fait des détours pour tenir compte des frontières et des choix des États. La franchir fait avancer ou reculer la date selon le sens du voyage. **À retenir :** l’organisation mondiale du calendrier est une convention qui doit aussi s’adapter à la vie des populations."
        },
        {
          "q": "Quel phénomène climatique apporte chaque année d’abondantes pluies en Inde ?",
          "options": [
            "El Niño",
            "Le sirocco",
            "Les alizés d’hiver",
            "La mousson"
          ],
          "correct": 3,
          "level": "très difficile",
          "explain": "La mousson correspond à un changement saisonnier de la circulation des vents. En Inde, la mousson d’été apporte une grande partie des pluies annuelles, essentielles à l’agriculture mais parfois responsables d’inondations. Son intensité varie d’une année à l’autre. **À retenir :** la mousson ne désigne pas seulement une grosse pluie ; c’est un système climatique saisonnier."
        },
        {
          "q": "Pourquoi Mexico s’enfonce-t-elle progressivement dans le sol ?",
          "options": [
            "Les pluies décapent progressivement les sols sous les fondations",
            "Une faille provoque le glissement de toute la ville vers le sud",
            "Une ancienne coulée volcanique se contracte en refroidissant",
            "Le pompage des nappes compacte les sédiments d’un ancien lac"
          ],
          "correct": 3,
          "level": "très difficile",
          "explain": "Mexico repose en partie sur les sédiments d’anciens lacs. Le pompage des eaux souterraines favorise la compaction de ces couches, ce qui entraîne un affaissement inégal du sol. Des bâtiments et des canalisations peuvent alors se déformer. **À retenir :** les effets de l’extraction d’eau ne sont pas uniquement invisibles sous terre ; ils peuvent modifier durablement la surface d’une ville."
        },
        {
          "q": "Pourquoi les trajets les plus courts sur le globe paraissent-ils souvent courbés sur les cartes planes ?",
          "options": [
            "Les compagnies privilégient les parallèles pour réduire la distance",
            "La projection sur une carte déforme les arcs les plus courts sur le globe",
            "Les vents dominants imposent la même courbe à toutes les liaisons",
            "La rotation terrestre dévie les avions sans correction possible"
          ],
          "correct": 1,
          "level": "très difficile",
          "explain": "Sur une sphère, le trajet le plus court entre deux points suit un arc de grand cercle. Certaines cartes planes transforment cet arc en courbe, même si la route reste directe à l’échelle du globe. Les vols réels tiennent aussi compte des vents et des restrictions. **À retenir :** une ligne droite sur une carte n’est pas toujours le trajet le plus court sur Terre."
        },
        {
          "q": "Quel grand pays désertique ne possède aucun fleuve permanent ?",
          "options": [
            "L’Irak",
            "L’Iran",
            "L’Égypte",
            "L’Arabie saoudite"
          ],
          "correct": 3,
          "level": "très difficile",
          "explain": "L’Arabie saoudite possède des oueds, dont l’écoulement peut être temporaire, mais pas de fleuve naturel permanent. L’approvisionnement en eau dépend notamment du dessalement et des ressources souterraines. Après de fortes pluies, des crues peuvent pourtant survenir. **À retenir :** l’absence de cours d’eau permanent ne signifie ni absence totale d’eau ni absence de risque d’inondation."
        },
        {
          "q": "Dans l’étude internationale publiée en 2016, dans quel pays les hommes nés en 1996 avaient-ils la plus faible taille moyenne estimée à 18 ans ?",
          "options": [
            "Le Timor oriental",
            "Les Philippines",
            "Le Népal",
            "Le Vietnam"
          ],
          "correct": 0,
          "level": "très difficile",
          "explain": "Une grande étude publiée en 2016 plaçait les hommes du Timor oriental au bas du classement de taille moyenne pour les hommes nés en 1996, à 18 ans. Ce résultat ne décrit pas chaque habitant et ne s’applique pas indistinctement aux femmes. **À retenir :** une moyenne dépend du sexe, de l’âge et de la période observés ; elle ne permet pas de deviner la taille d’une personne."
        },
        {
          "q": "Dans l’étude internationale publiée en 2016, dans quel pays les hommes nés en 1996 avaient-ils la taille moyenne estimée à 18 ans la plus élevée ?",
          "options": [
            "Les Pays-Bas",
            "L’Allemagne",
            "La Norvège",
            "La Suède"
          ],
          "correct": 0,
          "level": "très difficile",
          "explain": "Dans l’étude internationale publiée en 2016, les hommes néerlandais figuraient en tête pour les hommes nés en 1996, à 18 ans. La taille moyenne résulte de facteurs multiples, dont l’hérédité, l’alimentation et les conditions de vie pendant la croissance. Elle peut évoluer avec le temps. **À retenir :** comparer des populations exige de préciser l’échantillon, et une moyenne nationale n’est jamais une règle individuelle."
        },
        {
          "q": "Dans quel pays d’Amérique du Sud le néerlandais est-il la langue officielle ?",
          "options": [
            "Le Guyana",
            "Le Suriname",
            "Le Brésil",
            "Le Venezuela"
          ],
          "correct": 1,
          "level": "très difficile",
          "explain": "Le néerlandais est la langue officielle du Suriname, qui a été une colonie des Pays-Bas avant son indépendance en 1975. Le pays possède aussi une grande diversité de langues et de cultures. Son voisin, le Guyana, a l’anglais pour langue officielle. **À retenir :** l’Amérique du Sud ne se résume pas à l’espagnol et au portugais ; son histoire linguistique est plus variée."
        },
        {
          "q": "Quel pays possède quatorze voisins terrestres, à égalité avec la Russie ?",
          "options": [
            "L’Inde",
            "Le Brésil",
            "La Chine",
            "L’Allemagne"
          ],
          "correct": 2,
          "level": "très difficile",
          "explain": "La Chine partage des frontières terrestres avec quatorze États selon le décompte habituel, autant que la Russie. La longueur d’une frontière et le nombre de voisins sont toutefois deux choses différentes. Un très petit segment suffit à faire compter un pays voisin. **À retenir :** pour comprendre un record frontalier, il faut savoir si l’on mesure une distance ou si l’on compte des États."
        },
        {
          "q": "Les océans Atlantique et Pacifique refusent-ils réellement de se mélanger ?",
          "options": [
            "Oui : leur salinité différente constitue une barrière permanente",
            "Oui : les courants opposés empêchent le mélange entre les deux",
            "Non : le mélange se produit seulement pendant les grandes tempêtes",
            "Non : leurs eaux se mélangent en continu, malgré des différences locales"
          ],
          "correct": 3,
          "level": "très difficile",
          "explain": "Les océans Atlantique et Pacifique font partie d’un même océan mondial et leurs eaux se mélangent en permanence, plus ou moins vite selon les endroits. Des différences de salinité, de température ou de sédiments peuvent créer des limites visuelles temporaires. Elles ne constituent pas des murs imperméables. **À retenir :** une séparation de couleurs sur une image ne prouve pas que deux masses d’eau refusent de se mélanger."
        },
        {
          "q": "Quel pays a pour deux îles principales l’île du Nord et l’île du Sud ?",
          "options": [
            "Le Japon",
            "Les Philippines",
            "Les Fidji",
            "La Nouvelle-Zélande"
          ],
          "correct": 3,
          "level": "très difficile",
          "explain": "La Nouvelle-Zélande comprend deux îles principales, appelées île du Nord et île du Sud, ainsi que de nombreuses îles plus petites. Le détroit de Cook sépare les deux grandes îles. La plus grande n’est pas celle qui compte le plus d’habitants. **À retenir :** la superficie, la population et le rôle politique d’un territoire ne vont pas forcément ensemble."
        },
        {
          "q": "Peut-on voir la Grande Muraille de Chine depuis la Lune à l’œil nu ?",
          "options": [
            "Oui : sa longueur permet de distinguer une ligne continue",
            "Oui : son ombre suffit à la repérer quand le Soleil est bas",
            "Non : elle est trop étroite pour être distinguée à cette distance",
            "Oui : son contraste apparaît quand la Chine est sans nuages"
          ],
          "correct": 2,
          "level": "impossible",
          "explain": "La Grande Muraille n’est pas visible à l’œil nu depuis la Lune. Sa grande longueur ne compense pas sa faible largeur et son contraste limité avec le terrain. Depuis des orbites beaucoup plus proches, les conditions et les instruments changent la situation. **À retenir :** pour être visible de loin, un objet doit avoir une taille apparente suffisante, pas seulement être très long."
        },
        {
          "q": "Dans quel pays se trouve Oïmiakon, l’un des lieux habités les plus froids du monde ?",
          "options": [
            "La Russie",
            "Le Canada",
            "La Mongolie",
            "Le Kazakhstan"
          ],
          "correct": 0,
          "level": "impossible",
          "explain": "Oïmiakon se trouve en Sibérie orientale, en Russie. Son climat continental, son éloignement de la mer et les accumulations d’air froid favorisent des hivers extrêmes. Il reste pourtant un lieu habité, avec une vie quotidienne adaptée au froid. **À retenir :** la latitude ne suffit pas à expliquer une température ; le relief et la distance à l’océan comptent aussi."
        },
        {
          "q": "Dans quel pays européen actuel la production et l’exportation de pâtes sèches sont-elles attestées dès le XIIe siècle, avant Marco Polo ?",
          "options": [
            "L’Espagne",
            "La Grèce",
            "L’Italie",
            "La France"
          ],
          "correct": 2,
          "level": "impossible",
          "explain": "Les pâtes sèches étaient déjà produites en Sicile au Moyen Âge, bien avant le retour de Marco Polo d’Asie. Les échanges méditerranéens ont joué un rôle dans leur diffusion, puis l’Italie a développé une immense diversité de formes. **À retenir :** l’histoire d’un aliment résulte souvent de circulations et d’adaptations ; elle se résume rarement à une invention isolée par une seule personne."
        },
        {
          "q": "Quel village du Somerset a donné son nom à un célèbre fromage anglais à pâte pressée ?",
          "options": [
            "Cheddar, en Angleterre",
            "Stilton",
            "Wensleydale",
            "Caerphilly"
          ],
          "correct": 0,
          "level": "impossible",
          "explain": "Le cheddar doit son nom au village de Cheddar, dans le Somerset, en Angleterre. Les grottes de la région ont notamment servi à l’affinage grâce à leurs conditions fraîches. Le fromage est aujourd’hui fabriqué dans de nombreux pays. **À retenir :** le nom d’un aliment peut conserver son origine géographique, même lorsque sa production s’est ensuite diffusée très loin."
        },
        {
          "q": "De quelle région montagneuse la pomme de terre est-elle originaire ?",
          "options": [
            "Les Rocheuses, entre le Canada et les États-Unis",
            "Les Andes, principalement autour du Pérou et de la Bolivie",
            "L’Himalaya, entre le Népal et le Tibet",
            "Le Caucase, entre la Géorgie et l’Arménie"
          ],
          "correct": 1,
          "level": "impossible",
          "explain": "La pomme de terre a été domestiquée dans les Andes, dans une région correspondant notamment au Pérou et à la Bolivie actuels. Les populations andines en ont développé de nombreuses variétés avant sa diffusion vers l’Europe. Elle n’a donc pas toujours fait partie de la cuisine européenne. **À retenir :** beaucoup d’aliments quotidiens témoignent d’échanges anciens entre continents."
        },
        {
          "q": "Dans quelle région du Maroc produit-on traditionnellement l’huile d’argan ?",
          "options": [
            "Le sud-ouest, notamment autour d’Agadir et d’Essaouira",
            "Le nord du Rif, autour de Tétouan et de Chefchaouen",
            "Le Moyen Atlas, autour d’Ifrane et d’Azrou",
            "Le Gharb, autour de Kénitra et de Sidi Kacem"
          ],
          "correct": 0,
          "level": "impossible",
          "explain": "L’arganier est particulièrement associé au sud-ouest marocain. L’huile est extraite des amandons contenus dans ses fruits, grâce à un savoir-faire transmis localement. Les usages alimentaires et cosmétiques ne reposent pas toujours sur les mêmes préparations. **À retenir :** un produit régional associe un milieu naturel, une technique et des personnes ; sa valeur ne se limite pas à la plante dont il provient."
        },
        {
          "q": "Dans quel pays la vanille a-t-elle été cultivée pour la première fois ?",
          "options": [
            "Le Mexique",
            "Madagascar",
            "L’Indonésie",
            "Les Comores"
          ],
          "correct": 0,
          "level": "impossible",
          "explain": "La vanille est issue d’une orchidée originaire d’Amérique tropicale, dont la culture ancienne est associée au Mexique. Madagascar est devenue un grand pays producteur bien plus tard. Hors de sa région d’origine, la pollinisation manuelle a joué un rôle décisif. **À retenir :** le principal producteur actuel d’une plante n’est pas forcément son lieu d’origine ni celui de sa première culture."
        },
        {
          "q": "Quel petit pays insulaire du Pacifique ne possède aucune capitale officielle ?",
          "options": [
            "Tuvalu",
            "Les Kiribati",
            "Les Îles Marshall",
            "Nauru"
          ],
          "correct": 3,
          "level": "impossible",
          "explain": "Nauru est un petit État insulaire du Pacifique sans capitale officielle. Plusieurs bâtiments gouvernementaux se trouvent dans le district de Yaren, qui est donc parfois indiqué comme capitale par simplification. Cette particularité montre les limites de certaines fiches de pays. **À retenir :** un centre administratif de fait et une capitale officiellement désignée ne sont pas toujours la même chose."
        },
        {
          "q": "Dans quel pays le premier vol libre habité en montgolfière a-t-il eu lieu en 1783 ?",
          "options": [
            "Le Royaume-Uni",
            "L’Italie",
            "L’Allemagne",
            "La France"
          ],
          "correct": 3,
          "level": "impossible",
          "explain": "En 1783, Pilâtre de Rozier et le marquis d’Arlandes ont effectué à Paris un vol libre habité dans une montgolfière. L’air chauffé à l’intérieur du ballon est moins dense que l’air extérieur, ce qui permet la montée. **À retenir :** une invention spectaculaire peut reposer sur un principe physique simple, ici la différence de densité entre deux volumes d’air."
        },
        {
          "q": "Dans quel pays Karl Benz a-t-il conçu l’automobile à moteur à essence brevetée en 1886 ?",
          "options": [
            "L’Allemagne",
            "La France",
            "Le Royaume-Uni",
            "Les États-Unis"
          ],
          "correct": 0,
          "level": "impossible",
          "explain": "Karl Benz a conçu en Allemagne un véhicule à trois roues muni d’un moteur à essence, breveté en 1886. Il existait auparavant d’autres véhicules automoteurs, notamment à vapeur. Le mot « première » dépend donc de la définition retenue. **À retenir :** l’histoire des techniques exige de préciser les critères d’un record, plutôt que de regrouper des inventions différentes sous un même nom."
        },
        {
          "q": "Dans quel pays le papier a-t-il été inventé il y a plus de deux mille ans ?",
          "options": [
            "La Chine",
            "L’Égypte",
            "L’Inde",
            "La Mésopotamie"
          ],
          "correct": 0,
          "level": "impossible",
          "explain": "Le papier a été développé en Chine ; Cai Lun est traditionnellement associé à une étape importante de son perfectionnement au début du IIe siècle. Des formes plus anciennes existaient déjà. Le papyrus égyptien, constitué autrement, est un autre support. **À retenir :** deux matériaux qui remplissent la même fonction ne sont pas forcément fabriqués selon le même procédé."
        },
        {
          "q": "Dans quel pays le premier métro souterrain du monde a-t-il été inauguré ?",
          "options": [
            "La France",
            "L’Allemagne",
            "Le Royaume-Uni",
            "La Hongrie"
          ],
          "correct": 2,
          "level": "impossible",
          "explain": "Le premier métro souterrain a ouvert à Londres en 1863. Les premiers trains étaient tirés par des locomotives à vapeur, bien avant la généralisation de la traction électrique. Le transport souterrain moderne s’est donc construit par étapes. **À retenir :** une invention que l’on associe aujourd’hui à l’électricité peut avoir commencé avec une technologie très différente."
        },
        {
          "q": "Dans quel pays le Rubik’s Cube a-t-il été inventé ?",
          "options": [
            "La Hongrie",
            "La Tchéquie",
            "La Pologne",
            "L’Autriche"
          ],
          "correct": 0,
          "level": "impossible",
          "explain": "Le cube de Rubik a été inventé en Hongrie par Ernő Rubik en 1974. Cet objet articulé permet d’observer des rotations dans l’espace avant de devenir un célèbre casse-tête. Sa simplicité apparente cache un très grand nombre de configurations. **À retenir :** un objet pédagogique peut dépasser sa fonction initiale et devenir à la fois un jeu, un symbole et un outil mathématique."
        },
        {
          "q": "Dans quel pays les nuggets de poulet ont-ils été créés ?",
          "options": [
            "Le Royaume-Uni",
            "Le Canada",
            "Les États-Unis",
            "L’Australie"
          ],
          "correct": 2,
          "level": "impossible",
          "explain": "Le chercheur américain Robert C. Baker, à l’université Cornell, a contribué au développement du nugget de poulet. Il fallait notamment obtenir une préparation qui tienne et une panure qui reste attachée pendant les transformations. Les grandes chaînes ont ensuite popularisé le produit. **À retenir :** l’invention d’un aliment industriel et sa commercialisation à grande échelle sont deux étapes différentes."
        },
        {
          "q": "Quelle région française est particulièrement associée aux crêpes et aux galettes ?",
          "options": [
            "La Normandie",
            "La Bretagne",
            "Les Hauts-de-France",
            "Les Pays de la Loire"
          ],
          "correct": 1,
          "level": "impossible",
          "explain": "La Bretagne est particulièrement associée aux crêpes de froment et aux galettes de sarrasin. Le sarrasin, malgré son surnom de « blé noir », n’est pas du blé. Les recettes et les mots employés varient aussi selon les endroits. **À retenir :** une spécialité culinaire révèle des cultures agricoles et des traditions locales, tout en gardant une diversité à l’intérieur d’une même région."
        },
        {
          "q": "Selon les données de l’AIE pour 2025, quel pays émet le plus de CO₂ lié à l’énergie en volume annuel total ?",
          "options": [
            "La Chine",
            "Les États-Unis",
            "L’Inde",
            "La Russie"
          ],
          "correct": 0,
          "level": "impossible",
          "explain": "La Chine est le premier émetteur annuel de CO₂ lié à l’énergie en volume total selon les données de l’AIE pour 2025. Ce classement ne correspond ni aux émissions par habitant ni au cumul historique depuis l’industrialisation. Une partie de la production alimente aussi les exportations. **À retenir :** le résultat d’une comparaison environnementale dépend toujours de l’indicateur choisi."
        },
        {
          "q": "Quel petit pays situé entre la France, la Belgique et l’Allemagne affiche l’un des PIB par habitant les plus élevés du monde ?",
          "options": [
            "Le Liechtenstein",
            "Monaco",
            "Andorre",
            "Le Luxembourg"
          ],
          "correct": 3,
          "level": "impossible",
          "explain": "Le Luxembourg figure parmi les pays au PIB par habitant le plus élevé. De nombreux travailleurs frontaliers y produisent de la richesse sans être comptés dans sa population résidente, ce qui influence cet indicateur. Le PIB ne représente pas le salaire de chacun. **À retenir :** une moyenne économique ne décrit ni la répartition des revenus ni la situation de tous les habitants."
        },
        {
          "q": "Quelle petite île est administrée alternativement par la France et l’Espagne, tous les six mois ?",
          "options": [
            "L’île de Saint-Martin",
            "L’île Hans",
            "L’île des Faisans",
            "L’île de la Barthelasse"
          ],
          "correct": 2,
          "level": "impossible",
          "explain": "L’île des Faisans, sur la Bidassoa, est un condominium franco-espagnol. Son administration alterne tous les six mois entre les deux pays. Elle ne change donc pas simplement de « nationalité » comme on le lit parfois. **À retenir :** un territoire peut relever d’un accord de souveraineté partagée, et l’administration quotidienne doit être distinguée du statut juridique."
        },
        {
          "q": "Entre quels pays une frontière traverse-t-elle certaines maisons, la porte d’entrée pouvant déterminer le pays de résidence ?",
          "options": [
            "La Belgique et les Pays-Bas",
            "La France et la Belgique",
            "L’Allemagne et les Pays-Bas",
            "La Suisse et l’Allemagne"
          ],
          "correct": 0,
          "level": "impossible",
          "explain": "À Baarle, des enclaves belges et néerlandaises s’emboîtent et certaines frontières traversent des bâtiments. La position de la porte d’entrée sert notamment à déterminer l’adresse nationale d’une habitation. Le tracé provient d’une histoire foncière ancienne. **À retenir :** une frontière n’est pas toujours une ligne simple ; elle peut conserver des arrangements historiques jusque dans l’organisation d’une maison."
        },
        {
          "q": "Quel pays est passé directement du 29 au 31 décembre 2011, supprimant une journée de son calendrier ?",
          "options": [
            "Les Tonga",
            "Les Fidji",
            "Les Kiribati",
            "Les Samoa"
          ],
          "correct": 3,
          "level": "impossible",
          "explain": "Les Samoa sont passées du 29 au 31 décembre 2011 en changeant de côté de la ligne internationale de changement de date. Ce choix facilitait les échanges avec l’Australie et la Nouvelle-Zélande. Aucune journée physique n’a disparu : c’est la date officielle qui a changé. **À retenir :** le calendrier et les fuseaux horaires sont des conventions humaines adaptées à des besoins sociaux et économiques."
        }
      ]
    },

    genetique: {
      label: 'Génétique',
      img: 'theme-genetique.jpg',
      color: '#B0AFA8',
      sub: 'Migrations, mélanges, isolats : l\'histoire écrite dans nos gènes.',
      bankVersion: 'genetique-2026-11-02',
      questions: [
        {"q": "Quelle forme a la molécule d'ADN ?", "options": ["Une sphère", "Une double hélice", "Un cube", "Une étoile"], "correct": 1, "level": "facile", "explain": "L'ADN a la forme d'**une double hélice**, comme une échelle tordue en spirale. Ses barreaux sont faits de quatre « lettres » chimiques, A, T, C et G, dont l'ordre écrit les instructions de la vie. Cette forme explique comment il se copie : les deux brins s'ouvrent comme une fermeture éclair. **À retenir :** toute la vie sur Terre s'écrit avec le même alphabet de quatre lettres."},
        {"q": "Quelle plante Gregor Mendel a-t-il étudiée pour découvrir les lois de l'hérédité ?", "options": ["Le blé", "La rose", "Le petit pois", "La tomate"], "correct": 2, "level": "facile", "explain": "Moine à Brno, ville alors autrichienne et aujourd'hui tchèque, Gregor Mendel a cultivé environ **28 000 plants de petits pois**, en notant couleur et forme des graines. Il a découvert que des caractères pouvaient sauter une génération. Son travail, publié en 1866, est resté presque ignoré jusqu'en 1900, 16 ans après sa mort. **À retenir :** les lois de l'hérédité sont nées dans un potager."},
        {"q": "Sur quel continent est apparu Homo sapiens ?", "options": ["L'Asie", "L'Europe", "L'Amérique", "L'Afrique"], "correct": 3, "level": "facile", "explain": "Les plus anciens fossiles généralement attribués à Homo sapiens ont environ **300 000 ans** et viennent **d'Afrique**, plus précisément du site de Jebel Irhoud, au Maroc. L'ADN confirme cette origine : tous les humains actuels ont des racines africaines. Ce site a d'abord été daté de 40 000 ans, puis de 160 000 ans, avant que de nouvelles mesures ne vieillissent ces fossiles. **À retenir :** peu importe nos origines récentes, nous avons tous un passé africain."},
        {"q": "Que deux vrais jumeaux n'ont-ils pas d'identique ?", "options": ["Leur groupe sanguin", "Leurs empreintes digitales", "Leurs gènes", "Leur sexe biologique"], "correct": 1, "level": "facile", "explain": "Les vrais jumeaux viennent du même œuf et partagent presque le même ADN, mais **leurs empreintes digitales** diffèrent. Elles se forment dans l'utérus, sous l'influence de la position du fœtus, de la pression et du liquide qui l'entoure. Leur ADN diffère aussi très légèrement, dès la vie dans l'utérus puis au fil de la vie. **À retenir :** la police peut distinguer des vrais jumeaux, car l'ADN ne fait pas tout."},
        {"q": "Quel cousin disparu de l'homme a laissé un peu de son ADN en nous ?", "options": ["Néandertal", "Lucy", "Le singe géant", "Le yéti"], "correct": 0, "level": "facile", "explain": "**Néandertal** a vécu en Europe et en Asie pendant des centaines de milliers d'années, avant de disparaître il y a environ 40 000 ans. Il n'était pas la brute qu'on imagine : il lui arrivait d'enterrer ses morts et il soignait ses blessés. Ses rencontres avec Homo sapiens ont laissé des traces dans notre ADN. **À retenir :** Néandertal n'a pas totalement disparu, une part de lui vit encore en nous."},
        {"q": "Quel animal était Dolly, premier mammifère cloné à partir d'une cellule adulte ?", "options": ["Une vache", "Une chèvre", "Une brebis", "Une souris"], "correct": 2, "level": "facile", "explain": "**Dolly la brebis**, née en Écosse en 1996, a été clonée à partir d'une cellule de glande mammaire d'une brebis adulte. C'est pour cette raison qu'elle a été nommée d'après la chanteuse Dolly Parton, célèbre pour sa poitrine ! Il a fallu 277 essais pour la réussir. **À retenir :** Dolly a prouvé qu'une cellule adulte pouvait redonner un être entier."},
        {"q": "De quel animal descendent tous les chiens, chihuahuas compris ?", "options": ["Le renard", "Le loup", "Le chacal", "La hyène"], "correct": 1, "level": "facile", "explain": "Tous les chiens, du chihuahua au saint-bernard, descendent **du loup**, plus précisément de populations anciennes encore mal identifiées. Le chien a été le premier animal domestiqué, avant même l'agriculture. Toutes les races ont été créées par sélection humaine, surtout ces deux derniers siècles. **À retenir :** Cannelle partage bien son histoire avec le loup !"},
        {"q": "Un bébé peut-il reconnaître la voix de sa mère avant de naître ?", "options": ["Non, il n'entend rien", "Seulement après 1 an", "Seulement la voix du père", "Oui, dès la fin de la grossesse"], "correct": 3, "level": "facile", "explain": "À la fin de la grossesse, le bébé entend assez bien pour **reconnaître la voix de sa mère**. Des études montrent que son rythme cardiaque change quand il l'entend, et qu'il la préfère à d'autres voix juste après la naissance. Il peut même reconnaître certains sons entendus souvent. **À retenir :** un bébé arrive au monde en connaissant déjà sa mère à l'oreille."},
        {"q": "Quelle est la couleur d'yeux la plus répandue dans le monde ?", "options": ["Le marron", "Le bleu", "Le vert", "Le gris"], "correct": 0, "level": "facile", "explain": "**Le marron** est de loin la couleur d'yeux la plus répandue, avec environ **70 à 80 %** de la population mondiale selon les estimations. Tout dépend de la quantité de mélanine, le pigment de l'iris. Les yeux bleus n'ont en réalité pas de pigment bleu : ils renvoient la lumière, comme le ciel. Les yeux verts, eux, sont parmi les plus rares au monde, autour de 2 % de la population. **À retenir :** des yeux bleus sont un effet d'optique, et non une couleur."},
        {"q": "De quel parent un garçon hérite-t-il son chromosome Y ?", "options": ["De sa mère", "De ses deux parents", "De son père", "De sa grand-mère"], "correct": 2, "level": "facile", "explain": "Un garçon reçoit son chromosome Y **de son père**, qui l'a reçu du sien, et ainsi de suite. Il se transmet presque sans changement, un peu comme un nom de famille. Les chercheurs l'utilisent donc pour remonter des lignées masculines sur des milliers d'années. **À retenir :** le chromosome Y raconte l'histoire des pères, génération après génération."},
        {"q": "Par quel passage les premiers humains seraient-ils entrés en Amérique ?", "options": ["Le canal de Panama", "La région du détroit de Béring", "Le détroit de Gibraltar", "Le cap Horn"], "correct": 1, "level": "facile", "explain": "Pendant la dernière période glaciaire, tant d'eau était gelée que le niveau des mers avait baissé. Une vaste étendue de terre, la Béringie, reliait alors la Sibérie à l'Alaska, dans la région de **l'actuel détroit de Béring**. Les premiers humains arrivés en Amérique seraient passés par là. **À retenir :** le climat a ouvert un pont de terre entre deux continents."},
        {"q": "Dans quel pays trouve-t-on l'une des plus fortes proportions de roux au monde ?", "options": ["L'Italie", "L'Écosse", "L'Espagne", "La Grèce"], "correct": 1, "level": "facile", "explain": "Le roux vient de variantes du gène MC1R, souvent héritées des deux parents. **L'Écosse** compte l'une des plus fortes proportions de roux au monde : on cite souvent 13 %, un chiffre à prendre avec prudence, alors qu'ils sont très minoritaires dans le monde. Un ciel peu ensoleillé aurait favorisé cette peau claire, utile pour produire de la vitamine D. **À retenir :** ces cheveux peuvent réapparaître après des générations, car le gène peut rester caché."},
        {"q": "Quel animal fait partie de nos plus proches parents ?", "options": ["Le lémurien", "Le dauphin", "Le chimpanzé", "Le cochon"], "correct": 2, "level": "facile", "explain": "**Le chimpanzé** partage environ **98 à 99 % de notre ADN**, ce qui en fait, avec le bonobo, notre plus proche cousin. Nos lignées se sont séparées il y a 6 à 7 millions d'années. Contrairement à une idée reçue, nous ne descendons pas de lui. Le bonobo, souvent oublié, est aussi proche de nous que le chimpanzé. **À retenir :** nous avons un ancêtre commun, comme deux cousins ont les mêmes grands-parents."},
        {"q": "À quel moment le sexe génétique d'un bébé est-il fixé ?", "options": ["Au 3e mois", "Au 6e mois", "À la naissance", "Dès la fécondation"], "correct": 3, "level": "facile", "explain": "Le sexe génétique est fixé **dès la fécondation**. Tout dépend du spermatozoïde : s'il apporte un chromosome X, le bébé sera XX, et s'il apporte un Y, il sera XY. L'ovule, lui, apporte toujours un X. Le développement visible du sexe du bébé ne commence, lui, que plusieurs semaines plus tard. **À retenir :** le sexe génétique d'un bébé est décidé en une fraction de seconde."},
        {"q": "Quel aliment beaucoup d'adultes dans le monde digèrent-ils mal ?", "options": ["Le pain", "Le riz", "Les œufs", "Le lait"], "correct": 3, "level": "facile", "explain": "Comme presque tous les mammifères, l'être humain cessait autrefois de digérer **le lait** après le sevrage. Mais plusieurs mutations, apparues séparément, se sont répandues chez des peuples d'éleveurs il y a quelques milliers d'années. Environ **deux tiers des adultes** dans le monde le digèrent encore mal. **À retenir :** ce n'est pas l'intolérance qui est bizarre, mais le fait de pouvoir en boire adulte."},
        {"q": "Quel peuple a colonisé les îles du Pacifique à bord de grandes pirogues ?", "options": ["Les Vikings", "Les Phéniciens", "Les Mayas", "Les Polynésiens"], "correct": 3, "level": "facile", "explain": "**Les Polynésiens** ont réussi l'une des plus grandes migrations de l'histoire. Sans boussole, ils se repéraient aux étoiles, aux vagues et aux oiseaux, pour coloniser des îles de Hawaï à la Nouvelle-Zélande, sur des milliers de kilomètres d'océan. **À retenir :** ces navigateurs ont traversé le plus grand océan du monde bien avant les Européens."},
        {"q": "Quel peuple vivait en Afrique du Nord bien avant l'arrivée des Arabes ?", "options": ["Les Berbères", "Les Massaï", "Les Zoulous", "Les Aztèques"], "correct": 0, "level": "facile", "explain": "**Les Berbères**, qui se nomment eux-mêmes Amazighs, vivaient en Afrique du Nord bien avant les arrivées arabes du 7e siècle. Leurs langues existent toujours, notamment au Maroc et en Algérie. Une grande partie de la population actuelle mêle ces deux héritages. Une version modernisée de leur écriture ancienne, le tifinagh, est aujourd'hui visible sur des panneaux au Maroc. **À retenir :** Afrique du Nord ne veut pas dire seulement culture arabe."},
        {"q": "Des jumeaux peuvent-ils naître avec des couleurs de peau différentes ?", "options": ["Non, jamais", "Oui, c'est rare mais possible", "Seulement avec un traitement", "Seulement à l'âge adulte"], "correct": 1, "level": "facile", "explain": "Quand des parents ont eux-mêmes des origines mélangées, chaque enfant reçoit un mélange unique de gènes. Des faux jumeaux, qui viennent de deux ovules, peuvent donc naître avec des peaux très différentes. **Oui, c'est rare mais possible**, et plusieurs cas de jumelles ont fait le tour du monde. **À retenir :** la couleur de peau dépend de nombreux gènes, et non d'un seul."},
        {"q": "Quel peuple scandinave a laissé des traces génétiques en Normandie ?", "options": ["Les Celtes", "Les Vikings", "Les Romains", "Les Huns"], "correct": 1, "level": "facile", "explain": "**Les Vikings** se sont installés en Normandie au 10e siècle. Leur passage se retrouve dans des noms de lieux, comme ceux finissant en -bec ou -tot. Des traces dans l'ADN semblent exister, mais les études restent limitées, et ils se sont vite mêlés aux habitants. **À retenir :** une langue peut laisser plus de traces visibles qu'une conquête."},
        {"q": "Avec quel fruit partage-t-on, selon le chiffre souvent cité, environ la moitié de nos gènes ?", "options": ["La banane", "La fraise", "L'ananas", "Aucun, c'est impossible"], "correct": 0, "level": "facile", "explain": "On dit souvent que nous partageons environ **la moitié de nos gènes avec la banane**. Cela ne veut pas dire qu'on est à moitié fruit : il s'agit de gènes de base, utiles à toutes les cellules, hérités d'un ancêtre commun très lointain. Ce chiffre populaire est discuté : une analyse plus stricte parle plutôt d'un quart de nos gènes. **À retenir :** tous les êtres vivants sont apparentés, jusqu'à la banane."},
        {"q": "Quelle part de son ADN un Européen a-t-il hérité de Néandertal, en moyenne ?", "options": ["0,01 %", "Environ 2 %", "Environ 20 %", "Environ 50 %"], "correct": 1, "level": "moyen", "explain": "Les personnes d'origine européenne ou asiatique portent environ **2 % d'ADN néandertalien**. Cela semble peu, mais les fragments varient d'une personne à l'autre. Mis bout à bout, ils reconstituent au moins un cinquième du génome de Néandertal, dispersé dans l'humanité. **À retenir :** Néandertal survit en pièces détachées chez des milliards de gens."},
        {"q": "Quel pourcentage d'ADN deux humains pris au hasard ont-ils en commun ?", "options": ["50 %", "75 %", "90 %", "Environ 99,9 %"], "correct": 3, "level": "moyen", "explain": "Deux humains pris au hasard partagent environ **99,9 % de leurs lettres d'ADN**, un peu moins si l'on compte les grands remaniements. Ce 0,1 % restant suffit à expliquer beaucoup de nos différences. Et il varie davantage à l'intérieur d'un même groupe qu'entre groupes. Sur 3 milliards de lettres, cela représente tout de même plusieurs millions de différences. **À retenir :** génétiquement, l'idée de « races » humaines bien séparées ne tient pas."},
        {"q": "De quels continents viennent les ancêtres des Malgaches ?", "options": ["D'Europe et d'Amérique", "D'Asie et d'Afrique", "D'Amérique et d'Asie", "D'Australie et d'Afrique"], "correct": 1, "level": "moyen", "explain": "Les Malgaches sont un mélange unique : leurs ancêtres sont venus **d'Asie du Sud-Est et d'Afrique**. Une étude de 2012 suggère que Madagascar aurait été fondée en partie par une trentaine de femmes indonésiennes. Leur langue reste proche de celles de Bornéo. **À retenir :** sur la carte, Madagascar est africaine, mais son histoire est aussi asiatique."},
        {"q": "D'où viennent à l'origine les Roms, comme l'a confirmé la génétique ?", "options": ["D'Égypte", "De Roumanie", "D'Inde", "De Turquie"], "correct": 2, "level": "moyen", "explain": "La langue romani et l'ADN indiquent que les Roms viennent **du nord-ouest de l'Inde**, qu'ils ont quitté il y a 1 000 à 1 500 ans selon les estimations. Le mot « Gitan » vient d'ailleurs d'« Égyptien », une origine qu'on leur attribuait à tort. **À retenir :** une langue peut garder la mémoire d'un voyage que les récits ont oublié."},
        {"q": "Selon une étude de 2008, d'où viendraient tous les yeux bleus ?", "options": ["D'un seul ancêtre commun", "Du climat froid", "Du manque de soleil", "De plusieurs peuples sans lien"], "correct": 0, "level": "moyen", "explain": "Une étude danoise de 2008 suggère que tous les yeux bleus remontent à **un seul ancêtre commun**. Elle le situait il y a 6 000 à 10 000 ans, mais l'ADN ancien montre depuis que ce variant existait déjà il y a environ 17 000 ans. Une petite mutation près du gène OCA2 aurait réduit le pigment de l'iris. Avant cela, les humains auraient tous eu les yeux foncés. Cette mutation ne supprime pas le gène : elle agit comme un interrupteur qui réduit son activité. **À retenir :** une simple mutation a pu se répandre sur des millions de personnes."},
        {"q": "Pourquoi le daltonisme touche-t-il bien plus les hommes que les femmes ?", "options": ["Ils lisent moins", "Le gène est porté par le chromosome X", "Leur œil est plus petit", "C'est dû à la testostérone"], "correct": 1, "level": "moyen", "explain": "Les principaux gènes du daltonisme se trouvent sur **le chromosome X**. Une femme a deux X, donc une copie saine peut compenser l'autre. Un homme n'en a qu'un : une seule copie défectueuse suffit. Dans les populations d'origine nord-européenne, environ 8 % des hommes sont touchés, contre 0,5 % des femmes. **À retenir :** le fait d'avoir deux X agit comme une copie de secours."},
        {"q": "Quelle part des hommes dans le monde porterait la lignée attribuée à Gengis Khan ?", "options": ["Environ 1 sur 200", "Environ 1 sur 20 000", "Environ 1 sur 2 000 000", "Environ 1 sur 2"], "correct": 0, "level": "moyen", "explain": "Une étude de 2003 a trouvé une lignée du chromosome Y portée par environ **1 homme sur 200** dans le monde, soit environ 16 millions d'hommes. Elle l'a attribuée à Gengis Khan, mais une étude de 2018 juge cette lignée bien plus ancienne et liée aux Mongols en général. **À retenir :** ce lien reste une hypothèse débattue, d'autant qu'on n'a jamais retrouvé sa tombe."},
        {"q": "Quelle reine a transmis l'hémophilie à plusieurs cours d'Europe ?", "options": ["Marie-Antoinette", "Élisabeth Ire", "Victoria", "Catherine II"], "correct": 2, "level": "moyen", "explain": "**La reine Victoria** portait une mutation de l'hémophilie, une maladie qui empêche le sang de bien coaguler. Par les mariages royaux, elle s'est transmise en Espagne et en Russie, où le tsarévitch Alexis en souffrait. Raspoutine a acquis son influence en prétendant le soigner. C'est en analysant les restes des Romanov qu'on a identifié la forme exacte de la maladie. **À retenir :** un gène a indirectement pesé sur la chute des Romanov."},
        {"q": "Quel peuple d'Europe parle une langue sans parenté connue ?", "options": ["Les Bretons", "Les Corses", "Les Flamands", "Les Basques"], "correct": 3, "level": "moyen", "explain": "**Les Basques** parlent une langue isolée, sans parenté connue avec aucune autre langue vivante, héritée d'avant l'arrivée des langues indo-européennes en Europe. Leur ADN suggère une population restée à l'écart de certains grands brassages. Les Romains eux-mêmes n'ont jamais réussi à effacer cette langue, qui a traversé les siècles. **À retenir :** le basque est sans doute l'héritier d'une Europe très ancienne."},
        {"q": "De combien le volume de sang d'une femme enceinte augmente-t-il environ ?", "options": ["5 %", "10 %", "50 %", "200 %"], "correct": 2, "level": "moyen", "explain": "Pendant la grossesse, le volume de sang augmente fortement, avec environ **50 % de plasma en plus**, pour nourrir le fœtus et le placenta. Son cœur travaille donc davantage, ce qui explique une partie de la fatigue et des gonflements. Ce volume revient à la normale après l'accouchement. Le cœur peut aussi battre 15 à 20 fois de plus par minute. **À retenir :** pendant une grossesse, c'est tout le corps de la mère qui s'adapte."},
        {"q": "Pourquoi les populations du Nord ont-elles souvent la peau plus claire ?", "options": ["Pour se camoufler", "Pour mieux dormir", "Pour produire assez de vitamine D", "Pour avoir moins chaud"], "correct": 2, "level": "moyen", "explain": "Une peau foncée protège du soleil, mais freine la production de **vitamine D**. Selon l'hypothèse la plus répandue, une peau plus claire est devenue un avantage quand les humains ont migré vers le Nord, peu ensoleillé. Cette évolution est récente : la peau claire n'était pas générale il y a 10 000 ans. **À retenir :** la couleur de peau est une adaptation au soleil."},
        {"q": "Que fait le fœtus avec son urine ?", "options": ["Elle reste dans sa vessie jusqu'à la naissance", "Il la rejette dans le liquide amniotique, puis la ravale", "Elle passe entièrement par le cordon", "Il n'en produit pas"], "correct": 1, "level": "moyen", "explain": "Le fœtus urine dans **le liquide amniotique**, le liquide qui l'entoure, et le ravale ensuite, en boucle. Ce n'est pas sale : ce cycle l'aide à développer ses reins, ses poumons et son système digestif, et le placenta élimine les déchets. Vers la fin de la grossesse, il en avalerait de plusieurs centaines de millilitres à près d'un litre par jour. **À retenir :** ce qui nous paraît étrange est en réalité un entraînement vital."},
        {"q": "Les Français descendent-ils uniquement des Gaulois ?", "options": ["Oui, presque à 100 %", "Oui, avec un peu de sang romain", "Non, ils sont issus de nombreuses vagues mélangées", "Non, ils viennent surtout d'Asie"], "correct": 2, "level": "moyen", "explain": "**Non :** l'ADN des Français reflète de nombreuses vagues : premiers chasseurs, agriculteurs venus d'Anatolie, Celtes, Romains, Francs, Vikings et bien d'autres. « Nos ancêtres les Gaulois » est surtout une formule associée à l'école de la IIIe République, qui voulait construire une identité commune. **À retenir :** aucun peuple n'est pur, et tous sont des mélanges."},
        {"q": "De quel mélange descendent une grande partie des habitants de l'île Pitcairn ?", "options": ["Des mutins du Bounty et des Tahitiennes", "Des pirates et des Japonaises", "Des Vikings et des Aztèques", "Des Romains et des Mayas"], "correct": 0, "level": "moyen", "explain": "Après leur mutinerie de 1789, les mutins du Bounty ont gagné **l'île Pitcairn** en janvier 1790, avec des Tahitiennes, dont certaines enlevées, et quelques Tahitiens. Un navire américain ne les a retrouvés qu'en 1808. Leurs descendants y vivent toujours, et leur langue mêle anglais et tahitien. **À retenir :** une mutinerie célèbre a créé une petite population métissée, au milieu de nulle part."},
        {"q": "Quel peuple doit sa résistance à l'altitude en partie à un gène favorable ?", "options": ["Les Tibétains", "Les Mongols", "Les Vikings", "Les Touaregs"], "correct": 0, "level": "moyen", "explain": "**Les Tibétains** vivent à plus de 4 000 mètres, où l'air contient bien moins d'oxygène. Une variante du gène EPAS1 les aide à éviter l'excès de globules rouges, qui épaissit le sang. Elle viendrait de lointains cousins disparus, les Dénisoviens ! **À retenir :** une adaptation vieille de milliers d'années peut venir d'une rencontre avec un autre groupe humain."},
        {"q": "Quel organisme possède plus de gènes que l'être humain ?", "options": ["La mouche", "Le chat", "La tomate", "Le chimpanzé"], "correct": 2, "level": "moyen", "explain": "Nous avons environ 20 000 gènes, **la tomate** environ 35 000. Avoir plus de gènes ne veut donc pas dire être plus complexe. Son génome s'est multiplié au cours de l'évolution, ce qui a produit de nouveaux gènes, qui pourraient aussi l'aider à se défendre, elle qui ne peut pas fuir. Le génome de la tomate a été publié en 2012, après des années de travail international. **À retenir :** en génétique, ce n'est pas le nombre de gènes qui fait l'intelligence."},
        {"q": "Quel aliment a un goût de savon pour certaines personnes, en partie à cause de leurs gènes ?", "options": ["Le basilic", "La coriandre", "La menthe", "Le persil"], "correct": 1, "level": "moyen", "explain": "Pour certaines personnes, **la coriandre** a un goût de savon. Une variante proche du gène OR6A2 est liée à cette perception, mais son effet reste modeste, et la culture joue aussi un rôle. La coriandre est pourtant l'une des herbes les plus consommées au monde, de l'Inde au Mexique. **À retenir :** nos gènes peuvent influencer, un peu, ce que nous aimons manger."},
        {"q": "Quelle réaction héréditaire pousse certaines personnes à éternuer en plein soleil ?", "options": ["Le réflexe photique", "L'allergie aux UV", "L'effet de chaleur", "Le syndrome solaire"], "correct": 0, "level": "moyen", "explain": "**Le réflexe photique** pousse une personne sur quatre environ à éternuer en passant de l'ombre au soleil. Il s'agit d'un trait héréditaire, dont le mécanisme reste mal connu. En anglais, il porte un nom malin : syndrome ACHOO, un acronyme qui imite aussi le bruit de l'éternuement. Le phénomène est déjà évoqué dans les Problèmes attribués à Aristote. **À retenir :** même un éternuement peut être écrit dans nos gènes."},
        {"q": "Quelle part de notre génome vient d'anciens virus ?", "options": ["Aucune", "Moins de 0,1 %", "Environ 8 %", "Environ 80 %"], "correct": 2, "level": "moyen", "explain": "Environ **8 % de notre ADN** vient d'anciens virus, qui se sont insérés dans le génome de nos ancêtres il y a des millions d'années. La plupart sont inactifs, mais certains ont été recyclés et jouent aujourd'hui un rôle utile, notamment pour le placenta. C'est bien plus que les gènes qui fabriquent nos protéines, qui ne représentent qu'environ 1,5 %. **À retenir :** notre génome est aussi un cimetière d'anciennes infections."},
        {"q": "Quelle race belge doit sa musculature extraordinaire à une mutation génétique ?", "options": ["La vache highland", "La limousine", "La holstein", "La bleue blanche belge"], "correct": 3, "level": "moyen", "explain": "**La bleue blanche belge** porte une mutation du gène de la myostatine, la protéine qui limite la croissance des muscles. Résultat : des vaches à la musculature spectaculaire, dites « culardes ». Le même gène peut donner des whippets très musclés, et de rares cas chez l'humain. **À retenir :** un seul gène peut faire exploser la masse musculaire."},
        {"q": "Que montre souvent l'ADN en Amérique latine ?", "options": ["Lignées paternelles surtout européennes, lignées maternelles souvent amérindiennes ou africaines", "L'inverse partout", "Aucun mélange", "Uniquement des lignées africaines"], "correct": 0, "level": "difficile", "explain": "En Amérique latine, l'ADN paternel est souvent européen, alors que **l'ADN maternel est souvent amérindien ou africain**. Cet écart révèle une histoire brutale : des colons surtout masculins et des unions souvent forcées avec les femmes locales ou réduites en esclavage. **À retenir :** l'ADN peut conserver la trace de violences que les archives ont tues."},
        {"q": "Qu'est-ce qui a le plus décimé les Amérindiens après 1492 ?", "options": ["Les batailles contre les Espagnols", "Les maladies apportées par les Européens", "Les famines", "Les tremblements de terre"], "correct": 1, "level": "difficile", "explain": "Après 1492, la variole, la rougeole et la grippe ont dévasté les Amérindiens, sans immunité contre ces maladies. **Elles ont fait des ravages immenses**, aggravés par la guerre, le travail forcé et l'esclavage : en un siècle, certaines populations auraient chuté de plus de 90 %. Un seul malade pouvait contaminer tout un village, sans que personne ne comprenne pourquoi. **À retenir :** la conquête de l'Amérique a été aussi une catastrophe sanitaire."},
        {"q": "D'où venaient une grande part des femmes fondatrices de l'Islande, selon l'ADN ?", "options": ["Des îles Britanniques", "De Norvège uniquement", "De Russie", "D'Espagne"], "correct": 0, "level": "difficile", "explain": "Les récits parlent surtout de Vikings venus de Norvège, et l'ADN complète cette histoire. Une grande part des **femmes fondatrices de l'Islande** venaient **des îles Britanniques**, sans doute parfois enlevées lors de raids, alors que les hommes étaient surtout scandinaves. **À retenir :** l'ADN mitochondrial révèle l'ampleur d'une histoire que les sagas n'évoquent qu'à la marge."},
        {"q": "Quels trois grands groupes se sont mélangés pour former les Européens actuels ?", "options": ["Vikings, Romains et Grecs", "Celtes, Huns et Arabes", "Néandertaliens, Romains et Gaulois", "Chasseurs-cueilleurs, agriculteurs d'Anatolie et éleveurs des steppes"], "correct": 3, "level": "difficile", "explain": "Les Européens mêlent **trois grands héritages** : les chasseurs-cueilleurs, les agriculteurs venus d'Anatolie il y a environ 8 000 ans, et les éleveurs des steppes arrivés il y a 5 000 ans, qui ont sans doute apporté les langues indo-européennes. Les Yamnaya, ces éleveurs nomades, venaient des steppes de l'actuelle Ukraine et de Russie. **À retenir :** l'Européen « de souche » n'existe pas, tous sont issus de migrations."},
        {"q": "Quelle marque physique était associée à la consanguinité des Habsbourg ?", "options": ["Une mâchoire très avancée", "Des doigts palmés", "Un œil bleu et un œil vert", "Une très petite taille"], "correct": 0, "level": "difficile", "explain": "Les Habsbourg, dynastie la plus puissante d'Europe, se mariaient entre proches pour garder le pouvoir. Leur **mâchoire très avancée** se voit sur de nombreux portraits. Le dernier Habsbourg d'Espagne, Charles II, a été si malade qu'il n'a pas eu d'enfant, ce qui a causé une guerre de succession. **À retenir :** à force de vouloir garder le trône dans la famille, la branche espagnole s'est éteinte."},
        {"q": "Que l'ADN a-t-il révélé sur Anna Anderson, qui se disait Anastasia Romanov ?", "options": ["Elle était bien la princesse", "Elle était sa cousine", "Elle était sa fille", "Elle n'avait aucun lien avec les Romanov"], "correct": 3, "level": "difficile", "explain": "Pendant des décennies, Anna Anderson a prétendu être la grande-duchesse Anastasia, survivante du massacre des Romanov en 1918. Après sa mort, l'ADN a tranché en 1994 : **elle n'avait aucun lien avec eux**. Elle était une ouvrière polonaise, Franziska Schanzkowska. **À retenir :** l'ADN a mis fin à l'une des plus célèbres impostures du 20e siècle."},
        {"q": "Quel couple est souvent présenté comme le symbole du métissage mexicain ?", "options": ["Cortés et la Malinche", "Colomb et Isabelle", "Moctezuma et Isabelle", "Pizarro et Frida"], "correct": 0, "level": "difficile", "explain": "**Hernán Cortés et la Malinche**, une femme indigène devenue son interprète, ont eu un fils, Martín, en 1522. Il est souvent présenté comme l'un des premiers métis du Mexique. La Malinche reste controversée : traîtresse pour certains, mère du Mexique pour d'autres. **À retenir :** une nation peut raconter son origine à travers un couple."},
        {"q": "Que suggère l'ADN de momies égyptiennes étudiées en 2017 ?", "options": ["Elles venaient d'Amérique", "Elles étaient toutes de même famille", "Elles étaient proches du Proche-Orient", "Elles n'avaient plus d'ADN"], "correct": 2, "level": "difficile", "explain": "En 2017, des chercheurs ont réussi à extraire de l'ADN de momies égyptiennes d'un même site, dont seules trois ont livré un génome large. Elles étaient **proches des populations du Proche-Orient**, alors que les Égyptiens actuels ont une part d'ascendance subsaharienne plus élevée, venue plus tard. Ces momies provenaient d'Abusir el-Meleq, un site utilisé pendant plus de mille ans. **À retenir :** les habitants d'un pays évoluent avec le temps, et un site ne résume pas toute l'Égypte antique."},
        {"q": "Qu'a suggéré l'ADN sur les parents de Toutânkhamon ?", "options": ["Ils étaient étrangers", "Ils étaient jumeaux de son grand-père", "Ils étaient frère et sœur", "Ils n'étaient pas royaux"], "correct": 2, "level": "difficile", "explain": "Une étude de 2010 suggère que le père de **Toutânkhamon**, sans doute Akhenaton, et sa mère étaient **frère et sœur**, mais cette conclusion reste débattue. Ces mariages étaient courants dans la royauté égyptienne, pour garder le pouvoir. Le jeune pharaon souffrait de plusieurs problèmes de santé. **À retenir :** l'ADN éclaire les familles royales, sans toujours trancher."},
        {"q": "Pourquoi certaines maladies rares sont-elles plus fréquentes au Québec ?", "options": ["À cause du froid", "Peu de colons français ont fondé la population", "À cause de l'alimentation", "À cause des rivières"], "correct": 1, "level": "difficile", "explain": "Quelques milliers de colons français, dont les « filles du roi », ont fondé une grande partie de la population québécoise. Ce **petit nombre de fondateurs** explique pourquoi certaines maladies rares y sont plus fréquentes : c'est ce qu'on appelle l'effet fondateur. **À retenir :** une petite population de départ laisse une signature pendant des siècles."},
        {"q": "Sur quel atoll un typhon a-t-il laissé une forte proportion d'habitants sans vision des couleurs ?", "options": ["Pingelap", "Tahiti", "Bora-Bora", "Guam"], "correct": 0, "level": "difficile", "explain": "Pingelap est un minuscule atoll du Pacifique. Vers 1775, un typhon y a laissé peu de survivants, dont un porteur d'une mutation rare. Aujourd'hui, environ 1 habitant sur 10 ne voit pas les couleurs, contre 1 sur 30 000 ailleurs. Le neurologue Oliver Sacks l'a raconté dans L'Île en noir et blanc. **À retenir :** une catastrophe peut changer le destin génétique d'un peuple."},
        {"q": "Qu'est-il arrivé peu après la construction de Stonehenge aux populations de Grande-Bretagne ?", "options": ["Elles ont tout quitté pour la France", "Elles sont restées inchangées", "Elles ont été exterminées par la peste", "Leur ADN a été largement remplacé par celui de nouveaux venus"], "correct": 3, "level": "difficile", "explain": "Une étude de 2018 a montré qu'après l'arrivée de la culture campaniforme, vers 2400 av. J.-C., **environ 90 % du patrimoine génétique britannique a été remplacé** en quelques siècles. Les descendants des bâtisseurs de Stonehenge sont donc devenus très minoritaires. Personne ne sait exactement comment ce remplacement s'est fait : maladies, migrations ou conflits. **À retenir :** on ne sait pas toujours qui se cache derrière un monument célèbre."},
        {"q": "Que change la grossesse dans le cerveau de la mère ?", "options": ["Certaines zones de matière grise se réduisent durablement", "Rien du tout", "Il double de volume", "Il perd sa mémoire pour toujours"], "correct": 0, "level": "difficile", "explain": "Une étude de 2016 a montré que **certaines zones de matière grise se réduisent** pendant la grossesse, et ce, pendant au moins deux ans. Ce n'est pas forcément une perte : ces changements pourraient aider la mère à mieux comprendre son bébé. **À retenir :** la grossesse modifie aussi le cerveau."},
        {"q": "Que sont devenus les renards sélectionnés uniquement pour leur docilité en Russie ?", "options": ["Plus agressifs", "Semblables à des chiens, avec oreilles tombantes et taches", "Plus gros que des loups", "Totalement aveugles"], "correct": 1, "level": "difficile", "explain": "Dès 1959, le généticien russe Dmitri Beliaïev a élevé des renards en choisissant les plus dociles. En quelques dizaines de générations, ils sont devenus **semblables à des chiens**, avec oreilles tombantes, queue recourbée et taches. L'expérience a duré des décennies et reste une référence. **À retenir :** sélectionner le caractère s'est accompagné de changements physiques, mais les chercheurs débattent encore de leur lien exact."},
        {"q": "Pourquoi les guépards sont-ils si proches génétiquement les uns des autres ?", "options": ["Ils sont clonés dans la nature", "Ils vivent seuls", "Leur population s'est effondrée dans le passé", "Ils n'ont pas de chromosomes sexuels"], "correct": 2, "level": "difficile", "explain": "**Les guépards** sont si proches génétiquement que l'espèce a dû connaître au moins deux effondrements, il y a environ 100 000 ans puis 10 000 à 12 000 ans. Des greffes de peau entre individus non apparentés ont même réussi, comme entre jumeaux ! Cette faible diversité les rend vulnérables aux maladies. **À retenir :** une espèce peut porter dans ses gènes le souvenir d'une catastrophe."},
        {"q": "Des jumeaux peuvent-ils avoir deux pères différents ?", "options": ["Non, c'est impossible", "Oui, c'est rare mais documenté", "Seulement chez les chats", "Seulement avec une greffe"], "correct": 1, "level": "difficile", "explain": "Si deux ovules sont libérés au cours du même cycle et que la femme a deux partenaires, **des jumeaux peuvent avoir deux pères différents**. Ce phénomène, nommé superfécondation hétéropaternelle, est rare mais prouvé par des tests ADN, et certains cas sont même passés devant la justice. **À retenir :** des faux jumeaux peuvent n'être que demi-frères."},
        {"q": "Quelle particularité physique est plus fréquente chez certains Amish de Pennsylvanie ?", "options": ["Une peau bleutée", "Des yeux dorés", "Des cheveux blancs dès l'enfance", "Six doigts à la main"], "correct": 3, "level": "difficile", "explain": "Chez certains Amish de Pennsylvanie, communauté issue d'un petit groupe de fondateurs, le syndrome d'Ellis-van Creveld est plus fréquent. Il provoque notamment **six doigts** à la main. Comme ils se marient entre eux, un gène rare reste présent. **À retenir :** c'est un exemple classique d'effet fondateur."},
        {"q": "Quelles populations portent les plus fortes traces d'ADN dénisovien ?", "options": ["Les Européens du Nord", "Celles de Papouasie et des Philippines", "Les Scandinaves", "Les peuples du Sahara"], "correct": 1, "level": "difficile", "explain": "Les Dénisoviens étaient des cousins disparus de Néandertal, découverts en Sibérie. Pourtant, ce sont les habitants de **Papouasie et certains groupes des Philippines** qui portent leurs plus fortes traces, soit quelques pour cent de leur génome. **À retenir :** nos ancêtres ont dû rencontrer des Dénisoviens sur leur route vers le Pacifique."},
        {"q": "Que révèle une étude ADN de 2020 sur l'apparence des Vikings ?", "options": ["Tous étaient blonds", "Tous étaient roux", "Beaucoup avaient les cheveux bruns", "Tous avaient des yeux noirs"], "correct": 2, "level": "difficile", "explain": "Une grande étude de 2020 sur plus de 400 squelettes montre que **beaucoup de Vikings avaient les cheveux bruns**. Certains n'avaient même pas d'ancêtres scandinaves. Être Viking pouvait être un mode de vie plus qu'une origine. Des Scandinaves sont allés jusqu'en Estonie et en Irlande, parfois en se mélangeant aux populations locales, parfois non. **À retenir :** le Viking blond est surtout un cliché."},
        {"q": "Qui a aidé les chats à se répandre en Europe du Nord, selon une étude ADN de 2017 ?", "options": ["Les Égyptiens uniquement", "Les Mongols", "Les Vikings", "Les croisés"], "correct": 2, "level": "difficile", "explain": "Une étude de 2017 sur l'ADN de chats anciens suggère que **les Vikings** ont aidé à répandre le chat en Europe du Nord : une lignée égyptienne a été retrouvée sur l'un de leurs sites. Embarqués sur les navires, ils chassaient les rats, et les marins les emmenaient de port en port. **À retenir :** le chat est passé du grenier au bateau pour conquérir le monde."},
        {"q": "Pourquoi les roux pourraient-ils nécessiter plus d'anesthésie, selon certaines études ?", "options": ["Le gène de leurs cheveux agit aussi sur la douleur", "Leur sang est plus épais", "Leur peau est plus dure", "Leur cœur bat moins vite"], "correct": 0, "level": "très difficile", "explain": "**Le gène MC1R**, responsable des cheveux roux, pourrait aussi agir sur la douleur. Une petite étude sur 20 femmes a trouvé qu'il fallait environ 20 % d'anesthésiant en plus, mais d'autres travaux ne confirment pas clairement cet effet. **À retenir :** un même gène peut avoir plusieurs effets, même si celui-ci reste débattu."},
        {"q": "Qui était « Denny », jeune fille d'il y a 90 000 ans étudiée en Sibérie ?", "options": ["Une sapiens pure", "La fille d'une Néandertalienne et d'un Dénisovien", "Une ancêtre des Inuits", "Une momie égyptienne"], "correct": 1, "level": "très difficile", "explain": "En 2018, l'analyse d'un petit os de Sibérie a révélé que Denny, ainsi surnommée, était **la fille d'une Néandertalienne et d'un père dénisovien**. C'est la première personne connue née directement de deux groupes humains différents. Elle vivait il y a environ 90 000 ans. **À retenir :** ces rencontres entre humains n'étaient sans doute pas si rares."},
        {"q": "Quelle grande terre a été l'une des dernières peuplées, par les Maoris vers 1300 ?", "options": ["L'Australie", "Madagascar", "La Nouvelle-Zélande", "L'Islande"], "correct": 2, "level": "très difficile", "explain": "**La Nouvelle-Zélande** a été peuplée vers 1250-1300 par les ancêtres des Maoris, venus de Polynésie orientale, ce qui en fait l'une des dernières grandes terres habitables à l'être. En deux à trois siècles, leur arrivée a conduit à la disparition des moas, des oiseaux géants. Les Maoris ont gardé la mémoire de cette traversée dans des récits sur leurs grandes pirogues. **À retenir :** l'histoire humaine de ce pays est bien plus récente que celle de Rome."},
        {"q": "À quoi peut servir l'application islandaise basée sur la généalogie nationale ?", "options": ["Commander du poisson", "Prédire la météo", "Vérifier qu'on n'est pas trop proche parent de son rendez-vous", "Choisir un prénom"], "correct": 2, "level": "très difficile", "explain": "En Islande, on est presque tous un peu cousins, et une base de données généalogique existe. Une application lancée en 2013 permet de **vérifier d'un simple geste son lien de parenté** avec une personne rencontrée. Son slogan : « Bump the app before you bump in bed ». **À retenir :** dans un petit pays isolé, la génétique peut entrer dans la vie sentimentale."},
        {"q": "Quelle adaptation aide les Bajau, plongeurs d'Asie du Sud-Est, à rester longtemps sous l'eau ?", "options": ["Des poumons doubles", "Des branchies", "Une rate plus grosse", "Une peau plus épaisse"], "correct": 2, "level": "très difficile", "explain": "**Les Bajau**, surnommés « nomades de la mer », vivent en Asie du Sud-Est et plongent jusqu'à 70 mètres. Une étude de 2018 montre qu'ils ont **une rate environ 50 % plus grosse** que leurs voisins, ce qui agit comme une réserve d'oxygène. **À retenir :** un mode de vie peut laisser sa marque dans les gènes en un temps très court à l'échelle de l'évolution."},
        {"q": "Quelle particularité avait la famille Fugate, dans le Kentucky ?", "options": ["Six doigts", "Une peau bleutée", "Des yeux rouges", "Aucun cheveu"], "correct": 1, "level": "très difficile", "explain": "Dans le Kentucky, plusieurs membres de la famille Fugate avaient **la peau bleutée**. Ils portaient une maladie rare, la méthémoglobinémie héréditaire, qui change la couleur du sang. Les mariages entre proches dans une vallée isolée l'avaient concentrée. **À retenir :** l'isolement peut rendre visible un gène normalement caché."},
        {"q": "Que montre l'ADN de la Rome impériale ?", "options": ["Une population uniquement italienne", "Une population surtout germanique", "Une population surtout celte", "Une population très mélangée, surtout venue de Méditerranée orientale"], "correct": 3, "level": "très difficile", "explain": "Une étude de 2019 sur des squelettes a montré que **la population de Rome était très mélangée**. Sous l'empire, une grande partie venait de Méditerranée orientale et du Proche-Orient, arrivée par le commerce ou l'armée, ou amenée de force comme esclaves. Rome comptait environ un million d'habitants à son apogée, un chiffre énorme pour l'époque. **À retenir :** Rome ressemblait déjà à une métropole mondiale d'aujourd'hui."},
        {"q": "Qu'a provoqué le braconnage intensif chez les éléphantes de Gorongosa, au Mozambique ?", "options": ["Une taille géante", "Une perte de mémoire", "Un pelage plus sombre", "Davantage de femelles naissent sans défenses"], "correct": 3, "level": "très difficile", "explain": "Pendant la guerre civile du Mozambique, le trafic d'ivoire, qui finançait les deux camps, a décimé les éléphants porteurs de défenses. Une étude de 2021 a montré que **davantage d'éléphantes naissent sans défenses**, car celles-ci survivaient mieux. **À retenir :** l'homme peut changer l'évolution d'une espèce en quelques décennies."},
        {"q": "Que révèle l'ADN des Aborigènes d'Australie ?", "options": ["L'une des plus anciennes lignées hors d'Afrique", "Une arrivée au Moyen Âge", "Une origine européenne", "Une origine américaine"], "correct": 0, "level": "très difficile", "explain": "L'ADN montre que les ancêtres **des Aborigènes d'Australie** se sont séparés très tôt des autres populations sorties d'Afrique, il y a 51 000 à 72 000 ans. Pour atteindre l'Australie, ils ont dû traverser la mer, un exploit pour l'époque. **À retenir :** c'est l'une des plus longues histoires humaines continues au monde."},
        {"q": "Qu'a annoncé le Chinois He Jiankui en 2018 ?", "options": ["Le clonage d'un humain", "La naissance de bébés au génome modifié", "La résurrection d'un mammouth", "La fin du vieillissement"], "correct": 1, "level": "très difficile", "explain": "En 2018, **He Jiankui** a annoncé la naissance de jumelles au génome modifié par CRISPR, pour les rendre résistantes au VIH. Le monde scientifique a été scandalisé, car on ne connaissait pas les risques. Il a été condamné à trois ans de prison en Chine. **À retenir :** ce n'est pas parce qu'une technique existe qu'il faut l'utiliser."},
        {"q": "Quelle conséquence inattendue a une mutation du gène LRP5, chez certaines familles ?", "options": ["Des cheveux verts", "Une vision nocturne", "Des os exceptionnellement solides", "L'absence totale de sommeil"], "correct": 2, "level": "très difficile", "explain": "Une mutation du gène LRP5 rend **les os exceptionnellement solides**. Cette découverte aide la recherche contre l'ostéoporose. Ces os très denses ont intrigué les médecins chez plusieurs familles. **À retenir :** une rareté génétique peut ouvrir la voie à de vrais traitements."},
        {"q": "Quelle rare mutation a été surnommée « la maladie du retard à l'immigration » ?", "options": ["La perte de la voix", "L'absence de transpiration", "L'absence d'odorat", "L'absence d'empreintes digitales"], "correct": 3, "level": "très difficile", "explain": "L'adermatoglyphie est une maladie génétique très rare qui entraîne **l'absence d'empreintes digitales**. Elle a été surnommée la « maladie du retard à l'immigration », car les personnes concernées peinent à passer les contrôles aux frontières. Elle est liée à une petite modification d'un gène, SMARCAD1, identifiée en 2011 dans une famille suisse. **À retenir :** à l'ère de la biométrie, n'avoir pas d'empreintes peut être un vrai problème."},
        {"q": "Que sont les « jumeaux miroirs » ?", "options": ["Des jumeaux qui se fuient", "Des jumeaux de sexes opposés", "Des jumeaux nés à un an d'écart", "De vrais jumeaux aux traits inversés, comme un gaucher et un droitier"], "correct": 3, "level": "très difficile", "explain": "De **vrais jumeaux** peuvent être comme des reflets dans un miroir : l'un droitier et l'autre gaucher, ou des grains de beauté de côtés opposés. Une séparation tardive de l'embryon est une explication possible, et le chiffre souvent avancé d'une paire sur 4 est contesté. Dans de rares cas, les organes de l'un seraient même inversés. **À retenir :** même de vrais jumeaux ne sont pas des copies parfaites."},
        {"q": "Pourquoi la mule est-elle presque toujours stérile ?", "options": ["Elle a trop de muscles", "Ses chromosomes de cheval et d'âne s'apparient mal", "Elle naît sans organes", "Elle vit trop peu de temps"], "correct": 1, "level": "très difficile", "explain": "Le cheval a 64 chromosomes et l'âne 62 : **la mule en hérite 63**, un nombre impair. Ses chromosomes, différents par leur nombre et leur structure, s'apparient mal, ce qui empêche presque toujours la production de cellules reproductrices. Ce n'est pas seulement une question de nombre impair. **À retenir :** deux espèces peuvent se croiser, mais leur descendance s'arrête souvent là."},
        {"q": "Dans quelle région situe-t-on le plus souvent le mélange entre sapiens et Néandertal ?", "options": ["En Australie", "Au Proche-Orient", "En Amérique", "En Sibérie orientale"], "correct": 1, "level": "très difficile", "explain": "Le principal mélange entre sapiens et Néandertal aurait eu lieu il y a environ 50 000 à 43 000 ans, sur plusieurs millénaires. **Le Proche-Orient** est le lieu le plus souvent cité, car il se trouve sur la route de sortie d'Afrique, mais il n'est pas prouvé. Cela expliquerait que les humains hors d'Afrique portent bien plus de gènes néandertaliens. **À retenir :** ce mélange s'est sans doute produit tôt dans le voyage."},
        {"q": "Qu'ont obtenu des chercheurs en activant un gène de l'œil au mauvais endroit chez la mouche ?", "options": ["Une mouche aveugle", "Une mouche géante", "Une mouche sans ailes", "Des yeux sur les pattes et les antennes"], "correct": 3, "level": "très difficile", "explain": "En 1995, le chercheur Walter Gehring a activé un gène, Pax6, ou eyeless, au mauvais endroit chez la mouche. **Des yeux ont poussé sur les pattes et les antennes !** Un seul gène suffisait à déclencher la formation d'un œil. Gehring a ensuite montré que le gène de souris fonctionne aussi chez la mouche, et y produit un œil de mouche. **À retenir :** ce gène existe aussi chez la souris et l'homme, signe d'une origine commune très ancienne."},
        {"q": "Selon une étude de 2021, de combien de grandes populations anciennes descendent les Japonais ?", "options": ["1", "3", "10", "30"], "correct": 1, "level": "très difficile", "explain": "Une étude de 2021 montre que les Japonais descendent de **3 grandes populations** : les chasseurs Jomon, des riziculteurs venus du continent, et un groupe arrivé plus tard, à l'époque Kofun. La culture Jomon a duré plus de 13 000 ans dans l'archipel, et on lui doit certaines des plus vieilles poteries du monde. **À retenir :** un pays perçu comme très homogène est lui aussi le fruit de mélanges."},
        {"q": "Que montre l'ADN des Turcs actuels ?", "options": ["Il est surtout local, malgré une langue venue d'Asie centrale", "Ils viennent presque tous de Mongolie", "Ils sont surtout grecs de sang pur", "Ils descendent des Vikings"], "correct": 0, "level": "très difficile", "explain": "Les Turcs parlent une langue venue d'Asie centrale, arrivée surtout à partir du 11e siècle. Pourtant, **leur ADN reste en grande partie local**, proche d'anciennes populations d'Anatolie. **À retenir :** une langue peut se répandre sans remplacer les gens qui l'adoptent."},
        {"q": "Quel félin hybride dépasse souvent ses deux parents en taille ?", "options": ["Le ligre", "Le léopon", "Le jaglion", "Le serval"], "correct": 0, "level": "très difficile", "explain": "**Le ligre**, issu d'un lion et d'une tigresse, peut dépasser **400 kg**, plus que ses deux parents. Selon l'explication la plus admise, certains gènes de croissance ne seraient plus freinés dans ce croisement. Tous les ligres connus sont nés en captivité, car lions et tigres ne se rencontrent presque jamais dans la nature. **À retenir :** mélanger deux espèces peut dérégler la croissance."},
        {"q": "Quel musicien a vu son génome analysé en 2023 grâce à des mèches de cheveux ?", "options": ["Mozart", "Bach", "Chopin", "Beethoven"], "correct": 3, "level": "très difficile", "explain": "En 2023, des chercheurs ont analysé des mèches de cheveux de **Beethoven**. Ils y ont trouvé un risque de maladie du foie et l'hépatite B, mais pas la cause de sa surdité. Ils ont aussi découvert un secret de famille : un enfant de sa lignée paternelle n'était pas le fils de son père officiel. Certaines mèches analysées étaient fausses : l'une, longtemps célèbre, venait en réalité d'une femme. **À retenir :** quelques cheveux peuvent révéler des secrets vieux de 200 ans."},
        {"q": "Que font les embryons du requin-taureau dans le ventre de leur mère ?", "options": ["Ils dorment 3 ans", "Ils changent de sexe", "Ils communiquent par sons", "Ils dévorent leurs frères et sœurs"], "correct": 3, "level": "impossible", "explain": "Chez le requin-taureau, **l'embryon le plus avancé dévore ses frères et sœurs** dans l'utérus, ce qu'on appelle le cannibalisme intra-utérin. Il ne reste généralement qu'un petit par utérus, qui naît déjà gros et prêt à chasser. **À retenir :** la compétition commence parfois avant même la naissance."},
        {"q": "Quel être vivant possède l'un des plus grands génomes connus, environ 50 fois celui de l'homme ?", "options": ["Une petite fleur japonaise", "La baleine bleue", "L'éléphant", "Le séquoia géant"], "correct": 0, "level": "impossible", "explain": "**Paris japonica**, une discrète fleur japonaise, possède un génome d'environ **150 milliards de paires de bases**, soit 50 fois le nôtre. Déroulé, l'ADN d'une seule cellule dépasserait 90 mètres. Personne ne sait vraiment pourquoi. Elle bat largement notre génome, qui fait environ 3 milliards de paires de bases. **À retenir :** la taille du génome ne dit rien de la complexité d'un être vivant."},
        {"q": "Quelle capacité aide la femelle kangourou à avoir plusieurs petits d'âges différents ?", "options": ["Elle pond des œufs", "Elle peut mettre un embryon en pause", "Elle a trois utérus visibles", "Elle change de sexe"], "correct": 1, "level": "impossible", "explain": "Chez la plupart des kangourous, la femelle peut **mettre un embryon en pause**, c'est ce qu'on appelle la diapause. Elle peut ainsi avoir un embryon endormi, un petit dans la poche et un jeune à côté d'elle, et produire deux laits différents. **À retenir :** certains animaux savent gérer leurs grossesses comme un calendrier."},
        {"q": "Comment appelle-t-on une population disparue connue uniquement par les traces laissées dans notre ADN ?", "options": ["Une population miroir", "Une population fantôme", "Une population satellite", "Une population vide"], "correct": 1, "level": "impossible", "explain": "On appelle **population fantôme** un groupe dont on n'a retrouvé aucun fossile, mais dont on devine l'existence grâce à notre ADN. Une étude de 2020 en signale une chez des populations d'Afrique de l'Ouest. **À retenir :** nos gènes peuvent révéler des cousins que l'archéologie n'a pas encore retrouvés."},
        {"q": "Quel super-pouvoir ont certaines personnes avec une mutation du gène DEC2 ?", "options": ["Elles ne vieillissent pas", "Elles voient dans le noir", "Elles ne ressentent pas le froid", "Elles dorment beaucoup moins sans fatigue"], "correct": 3, "level": "impossible", "explain": "Une mutation du gène DEC2, découverte en 2009 chez une mère et sa fille, permet de **dormir environ 6 heures sans fatigue**. Cela reste très rare : presque tout le monde a besoin de plus de sommeil. Attention : la plupart des personnes qui dorment peu ne sont pas concernées et manquent en réalité de sommeil. **À retenir :** ceux qui dorment peu sans en souffrir ont peut-être simplement les bons gènes."},
        {"q": "Il y a combien de temps aurait vécu un ancêtre commun à tous les humains actuels, selon une simulation célèbre ?", "options": ["Quelques milliers d'années", "2 millions d'années", "100 000 ans", "500 000 ans"], "correct": 0, "level": "impossible", "explain": "Une simulation de 2004 estime qu'un ancêtre commun à tous les humains actuels a pu vivre il y a **seulement quelques milliers d'années**. Les arbres généalogiques se croisent très vite : le nombre d'ancêtres double à chaque génération. Attention : c'est un ancêtre de nos arbres généalogiques, pas forcément de notre ADN, et le résultat dépend des hypothèses du modèle. **À retenir :** nous sommes tous cousins, bien plus proches qu'on ne le pense."},
        {"q": "Quelle taille faisait à peu près Homo floresiensis, surnommé le « hobbit » ?", "options": ["Environ 1,10 m", "Environ 60 cm", "Environ 1,60 m", "Environ 2 m"], "correct": 0, "level": "impossible", "explain": "Homo floresiensis, découvert en 2003 sur l'île de Flores, en Indonésie, mesurait **environ 1,10 m**, d'où son surnom de « hobbit ». Ses restes les plus récents datent d'environ 60 000 ans. L'isolement sur l'île a sans doute favorisé sa petite taille, comme pour des éléphants nains. **À retenir :** les îles peuvent rétrécir même des humains."},
        {"q": "Quelle était l'origine de Cléopâtre, reine d'Égypte ?", "options": ["Égyptienne", "Nubienne", "Grecque macédonienne", "Romaine"], "correct": 2, "level": "impossible", "explain": "**Cléopâtre** était issue de la dynastie des Ptolémées, descendants d'un général d'Alexandre le Grand. Sa famille était donc **grecque macédonienne**. Elle est pourtant la première de sa dynastie à avoir appris l'égyptien ! Selon Plutarque, elle parlait aussi de nombreuses autres langues, sans avoir besoin d'interprète. **À retenir :** la dynastie de la plus célèbre reine d'Égypte était grecque, même si l'identité de sa mère reste incertaine."},
        {"q": "Quel peuple de Panama compte une forte proportion d'albinos, appelés « enfants de la lune » ?", "options": ["Les Kuna", "Les Mayas", "Les Hopi", "Les Yanomami"], "correct": 0, "level": "impossible", "explain": "**Les Kuna** sont un peuple autochtone de Panama, connu pour ses tissus colorés. Ils comptent l'une des plus fortes proportions d'albinos au monde, appelés « enfants de la lune ». Selon la tradition, ils protègent la lune lors des éclipses, à l'aide de flèches. **À retenir :** une particularité génétique peut donner un rôle à part, entre respect et discrimination."},
        {"q": "Comment les rotifères bdelloïdes se passent-ils de reproduction sexuée depuis des millions d'années ?", "options": ["Ils se clonent en mangeant", "Ils volent de l'ADN à d'autres organismes", "Ils fusionnent à la naissance", "Ils naissent déjà âgés"], "correct": 1, "level": "impossible", "explain": "Les rotifères bdelloïdes, de minuscules animaux aquatiques, sont considérés comme asexués depuis des millions d'années, même si des indices récents suggèrent des échanges entre individus. Ils **volent de l'ADN** à d'autres organismes, notamment des bactéries, ce qui les aide à évoluer. Une part notable de leurs gènes vient de bactéries. **À retenir :** il existe d'autres moyens que le sexe de mélanger des gènes."},
        {"q": "Quelle particularité héréditaire est connue chez certains Vadoma du Zimbabwe ?", "options": ["Des yeux violets", "Douze doigts", "Une peau bleue", "Des pieds à deux orteils"], "correct": 3, "level": "impossible", "explain": "Les Vadoma forment un petit groupe du nord du Zimbabwe. Chez certains d'entre eux, une anomalie héréditaire appelée ectrodactylie donne **des pieds à deux orteils**, en forme de pince. Des étrangers les ont surnommés la « tribu aux pieds d'autruche », alors que seule une partie d'entre eux est concernée. **À retenir :** l'isolement d'un groupe peut concentrer un trait rare."},
        {"q": "Quel gène doit son nom à un célèbre personnage de jeu vidéo ?", "options": ["Super Mario", "Lara Croft", "Sonic hedgehog", "Donkey Kong"], "correct": 2, "level": "impossible", "explain": "Le gène **Sonic hedgehog** a été baptisé d'après le hérisson de Sega, en clin d'œil au gène « hedgehog », ou hérisson, de la mouche, dont il est une version chez les mammifères. Il est essentiel au développement du cerveau et des membres. Son nom amuse moins les médecins qui doivent l'annoncer aux patients. **À retenir :** les chercheurs ont de l'humour, parfois au mauvais moment."},
        {"q": "Quel groupe sanguin domine très largement chez les Amérindiens d'Amérique du Sud ?", "options": ["O", "A", "B", "AB"], "correct": 0, "level": "impossible", "explain": "Les Amérindiens d'Amérique du Sud présentent une proportion exceptionnelle de **groupe O**, proche de 100 % dans certaines populations. Elle s'expliquerait par un effet fondateur : peu de migrants, puis peut-être des épidémies. **À retenir :** le groupe sanguin peut raconter l'histoire d'un continent."},
        {"q": "Qu'a eu de particulier un bébé né en 2016 d'une technique dite de remplacement mitochondrial ?", "options": ["Il avait deux pères", "Il avait l'ADN de trois personnes", "Il a été cloné", "Il n'avait pas de chromosomes X"], "correct": 1, "level": "impossible", "explain": "Conçu au Mexique par une équipe américaine, un bébé né en 2016 a reçu **l'ADN de trois personnes** : ses parents et une donneuse de mitochondries saines, les « centrales énergétiques » de la cellule. Sa mère, sans symptômes, portait dans les siennes une mutation qui avait tué ses deux premiers enfants. L'apport de la donneuse reste infime. **À retenir :** cette technique peut éviter une maladie, mais elle soulève des débats."},
        {"q": "Quel petit animal a suivi les Vikings à travers l'Atlantique, d'après son ADN ?", "options": ["Le lapin", "Le hérisson", "La souris", "La grenouille"], "correct": 2, "level": "impossible", "explain": "L'ADN des souris montre qu'elles ont suivi **les Vikings** jusqu'en Islande et au Groenland. **La souris** se cachait dans les cargaisons des navires. Aucune trace n'a été trouvée à Terre-Neuve, et seule la lignée d'Islande survit aujourd'hui. Les souris sont si fidèles à l'homme que leur ADN sert à retracer les anciennes routes commerciales. **À retenir :** la petite souris est un excellent témoin des voyages humains."},
        {"q": "Qu'est-ce que le microchimérisme fœtal ?", "options": ["Un bébé devenu géant", "Un test sanguin de grossesse", "Une maladie du nourrisson", "Des cellules du bébé qui restent dans le corps de la mère"], "correct": 3, "level": "impossible", "explain": "Pendant la grossesse, **des cellules du fœtus passent dans le corps de la mère** et peuvent y rester des décennies. On en a trouvé dans son cœur, sa peau et même son cerveau. Ce phénomène, le microchimérisme, tire son nom de la chimère, créature mythique formée de plusieurs animaux. **À retenir :** une mère peut porter en elle des cellules de son enfant pendant des décennies."},
        {"q": "Comment une Américaine a-t-elle pu « naître deux fois » en 2016 ?", "options": ["Elle a été réanimée 20 ans après", "Elle a été sortie de l'utérus pour être opérée, puis remise en place", "Elle a été clonée", "Elle est née de sa jumelle"], "correct": 1, "level": "impossible", "explain": "En 2016, LynLee Boemer a été sortie de l'utérus à 23 semaines pour retirer une tumeur menaçante, **puis remise en place**. Elle est née une seconde fois par césarienne, 12 semaines plus tard. Après une nouvelle opération à 8 jours, elle s'est bien portée. **À retenir :** peu de personnes peuvent dire qu'elles ont deux dates de naissance !"},
        {"q": "Quelle personnalité britannique a fourni son ADN pour identifier les Romanov ?", "options": ["La reine Élisabeth II", "Winston Churchill", "Le prince Charles", "Le prince Philip"], "correct": 3, "level": "impossible", "explain": "Pour identifier les restes des Romanov, découverts en 1979 et exhumés en 1991, les chercheurs ont utilisé l'ADN du **prince Philip**. Sa grand-mère était la sœur de la tsarine Alexandra. Son ADN mitochondrial, transmis par les femmes, a confirmé leur identité. **À retenir :** le mari d'Élisabeth II a aidé à résoudre une énigme vieille de 70 ans."},
        {"q": "Où les chercheurs ont-ils retrouvé l'ADN de la bactérie de la peste noire ?", "options": ["Dans les dents de squelettes", "Dans de vieux livres", "Dans des puces conservées dans l'ambre", "Dans le vin du Moyen Âge"], "correct": 0, "level": "impossible", "explain": "L'ADN de la bactérie de la peste, Yersinia pestis, a été retrouvé **dans les dents** de victimes du 14e siècle, notamment à Londres. La dent protège très bien sa pulpe, où circulait le sang. Cette bactérie est transmise notamment par les puces et a tué environ un tiers des Européens au 14e siècle. **À retenir :** une dent peut conserver la trace d'une épidémie pendant près de 700 ans."},
        {"q": "Quelle part de notre ADN code directement des protéines ?", "options": ["Environ 1,5 %", "Environ 50 %", "Environ 90 %", "La totalité"], "correct": 0, "level": "impossible", "explain": "Seulement **environ 1,5 % de notre ADN** code directement des protéines. Le reste a longtemps été surnommé « ADN poubelle ». On sait aujourd'hui qu'une partie contient des instructions pour activer ou non les gènes, mais une grande part n'a pas de rôle démontré. C'est un peu comme un livre où quelques phrases racontent l'histoire et d'autres servent de mode d'emploi. **À retenir :** l'essentiel de notre génome ne code pas de protéines."}
      ]
    },

    histoire: {
      label: 'Histoire',
      img: 'theme-histoire.jpg',
      color: '#C0392B',
      sub: "France, Belgique, Maroc, Afrique, Chine, Japon : les histoires qui surprennent.",
      bankVersion: 'histoire-2026-11-02',
      questions: [
        {"q": "Quel monument parisien devait à l'origine être démonté au bout de 20 ans ?", "options": ["L'Arc de Triomphe", "Le Sacré-Cœur", "La tour Eiffel", "Le Panthéon"], "correct": 2, "level": "facile", "explain": "Construite pour l'Exposition universelle de 1889, **la tour Eiffel** n'avait un permis que pour **20 ans**. Beaucoup d'artistes de l'époque la détestaient et réclamaient sa disparition. Pour la sauver, Gustave Eiffel lui a trouvé une utilité : météo, expériences scientifiques, puis antenne radio, devenue précieuse pour l'armée. **À retenir :** un monument peut survivre grâce à son utilité, et non grâce à sa beauté."},
        {"q": "Quel pays a offert la statue de la Liberté aux États-Unis ?", "options": ["Le Royaume-Uni", "La France", "L'Italie", "L'Espagne"], "correct": 1, "level": "facile", "explain": "**La France** a offert la statue de la Liberté aux États-Unis pour célébrer leur amitié et le centenaire de leur indépendance. Le sculpteur Bartholdi l'a imaginée et Gustave Eiffel a conçu son squelette métallique. Elle a traversé l'Atlantique en pièces détachées, rangées dans **214 caisses**. **À retenir :** ce symbole américain est en réalité un cadeau français, financé en partie par des dons de simples citoyens."},
        {"q": "Quel roi a fait venir en France Léonard de Vinci, qui a apporté La Joconde avec lui ?", "options": ["Louis XIV", "Henri IV", "Saint Louis", "François Ier"], "correct": 3, "level": "facile", "explain": "En 1516, **François Ier** a invité Léonard de Vinci, alors âgé, au Clos Lucé, près d'Amboise. Léonard a traversé les Alpes à dos de mule avec plusieurs tableaux, dont La Joconde. Il est mort en France en 1519, et le tableau est entré dans la collection du roi, sans doute par un achat, même si aucun document ne le prouve. **À retenir :** La Joconde est arrivée en France avec Léonard, elle n'a pas été volée à l'Italie."},
        {"q": "Quelle région le roi de France a-t-il cédée à des envahisseurs scandinaves en 911 ?", "options": ["La Bretagne", "La Normandie", "L'Alsace", "La Provence"], "correct": 1, "level": "facile", "explain": "En 911, le roi Charles le Simple n'arrivait plus à arrêter les raids vikings. Il a donc cédé au chef Rollon un territoire autour de Rouen, en échange de sa protection. Ce pays des « hommes du Nord » est devenu **la Normandie**. Un siècle et demi plus tard, son descendant Guillaume le Conquérant a pris l'Angleterre. **À retenir :** pour stopper un ennemi, un roi peut parfois lui donner une terre à défendre."},
        {"q": "Qu'était le Louvre à l'origine, avant de devenir un musée ?", "options": ["Une forteresse", "Une gare", "Un marché couvert", "Une cathédrale"], "correct": 0, "level": "facile", "explain": "Vers 1190, avant de partir en croisade, le roi Philippe Auguste a fait bâtir **une forteresse** pour protéger Paris : c'était le premier **Louvre**. Les rois l'ont ensuite transformé en palais, avant que la Révolution n'en fasse un musée public en 1793. On peut encore marcher au pied des murs médiévaux dans ses sous-sols. **À retenir :** le plus grand musée du monde a commencé comme un simple château de défense."},
        {"q": "Quel instrument a été inventé par un Belge dans les années 1840 ?", "options": ["La trompette", "La clarinette", "Le trombone", "Le saxophone"], "correct": 3, "level": "facile", "explain": "Adolphe Sax, né à Dinant en 1814, a breveté **le saxophone** en 1846. Il voulait un instrument aussi agile qu'un bois et aussi puissant qu'un cuivre. Selon son premier biographe, il aurait échappé enfant à tant d'accidents qu'on le surnommait « le petit Sax, le revenant ». Il est pourtant mort ruiné, épuisé par les procès de ses concurrents. **À retenir :** l'instrument roi du jazz a été inventé par un Belge, bien avant la naissance du jazz."},
        {"q": "Quel roi des Belges a possédé le Congo comme une propriété personnelle ?", "options": ["Baudouin", "Léopold II", "Albert Ier", "Philippe"], "correct": 1, "level": "facile", "explain": "En 1885, **Léopold II** a fait reconnaître l'État indépendant du Congo, un territoire **environ 76 fois plus grand que la Belgique**, qui était sa propriété personnelle et non celle du pays. Le roi n'y a jamais mis les pieds. L'exploitation du caoutchouc y a fait d'innombrables victimes, et le scandale international a forcé la Belgique à reprendre le territoire en 1908. **À retenir :** un seul homme a pu posséder un pays entier, et cette histoire pèse encore sur la Belgique."},
        {"q": "Quel monument bruxellois a été construit pour l'Exposition universelle de 1958 ?", "options": ["L'Atomium", "Le Manneken-Pis", "Le palais de Justice", "La Bourse"], "correct": 0, "level": "facile", "explain": "**L'Atomium** représente un cristal de fer agrandi **165 milliards de fois**. Construit pour l'Exposition universelle de 1958, il symbolisait la foi dans la science et l'énergie atomique, et ne devait rester que six mois. Il est finalement resté, et ses sphères se visitent toujours. **À retenir :** comme la tour Eiffel, un bâtiment provisoire peut devenir le symbole d'une ville."},
        {"q": "De quel pays le Maroc retrouve-t-il principalement son indépendance en 1956 ?", "options": ["Le Royaume-Uni", "L'Italie", "La France", "Le Portugal"], "correct": 2, "level": "facile", "explain": "En 1912, le Maroc est devenu un protectorat, c'est-à-dire un pays gardant son sultan mais dirigé en réalité par une puissance étrangère, ici surtout **la France**. L'exil du sultan Mohammed V, en Corse en 1953 puis à Madagascar, a enflammé le pays, et son retour triomphal en 1955 a ouvert la voie à l'indépendance de 1956. **À retenir :** en voulant écarter le sultan, la France en a fait le héros de l'indépendance."},
        {"q": "Quelle ville marocaine a accueilli Churchill et Roosevelt en pleine guerre, en 1943 ?", "options": ["Fès", "Casablanca", "Agadir", "Oujda"], "correct": 1, "level": "facile", "explain": "En janvier 1943, en pleine guerre, Churchill et Roosevelt se sont retrouvés dans un hôtel de **Casablanca** pour préparer la suite du conflit. Le Maroc venait de passer aux mains des Alliés après leur débarquement. Ils y ont fixé une exigence restée célèbre : la **capitulation sans condition** de l'Allemagne, de l'Italie et du Japon. **À retenir :** une ville marocaine a été, pendant dix jours, l'un des centres de décision de la guerre."},
        {"q": "Quel peuple du Kenya et de Tanzanie est célèbre pour ses vêtements rouges et ses danses sautées ?", "options": ["Les Zoulous", "Les Touaregs", "Les Himba", "Les Massaï"], "correct": 3, "level": "facile", "explain": "**Les Massaï** sont des éleveurs semi-nomades du Kenya et de la Tanzanie. Leurs étoffes rouges, les shukas, sont devenues leur signe distinctif. Leur danse la plus célèbre, l'adumu, voit les jeunes guerriers sauter le plus haut possible, en cercle. Pour eux, le bétail est la vraie richesse : on compte sa fortune en vaches plus qu'en argent. **À retenir :** chez un peuple d'éleveurs, un troupeau est à la fois une banque, une nourriture et un statut."},
        {"q": "Quel dirigeant sud-africain a passé 27 ans en prison avant de devenir président ?", "options": ["Nelson Mandela", "Desmond Tutu", "Thabo Mbeki", "Steve Biko"], "correct": 0, "level": "facile", "explain": "**Nelson Mandela** a passé **27 ans** en prison pour sa lutte contre l'apartheid, le système qui séparait légalement Noirs et Blancs en Afrique du Sud. Libéré en 1990, il est élu président en 1994. Au lieu de se venger, il choisit la réconciliation, au point de soutenir l'équipe de rugby, symbole des Blancs. **À retenir :** sa plus grande victoire n'est pas d'avoir survécu à la prison, mais d'avoir évité une guerre civile."},
        {"q": "Quels animaux Hannibal, général de Carthage, a-t-il fait traverser les Alpes ?", "options": ["Des dromadaires", "Des lions", "Des éléphants", "Des rhinocéros"], "correct": 2, "level": "facile", "explain": "En 218 av. J.-C., Carthage, puissante cité de l'actuelle Tunisie, était en guerre contre Rome. Son général Hannibal, parti d'Espagne, a eu une idée folle : attaquer par le nord en franchissant les Alpes avec **37 éléphants** de guerre. Presque tous sont morts peu après, mais il a infligé à Rome de lourdes défaites pendant des années. **À retenir :** la surprise peut être une arme bien plus forte que la puissance."},
        {"q": "Quelle armée a été enterrée près du premier empereur de Chine ?", "options": ["Une armée de bronze", "Une armée de jade", "Une armée de bois", "Une armée de terre cuite"], "correct": 3, "level": "facile", "explain": "Le premier empereur de Chine, Qin Shi Huang, a voulu une armée pour le protéger dans l'au-delà : environ **8 000 soldats de terre cuite**, avec des visages différents. Ils étaient à l'origine peints de couleurs vives. Ce trésor a été découvert par hasard en 1974 par des paysans qui creusaient un puits. **À retenir :** ces statues ne sont pas de l'art pour l'art, mais la garde personnelle d'un empereur mort."},
        {"q": "Contre qui la Grande Muraille devait-elle surtout protéger la Chine ?", "options": ["Les peuples nomades du Nord", "Les Japonais", "Les Romains", "Les Perses"], "correct": 0, "level": "facile", "explain": "La Grande Muraille devait protéger la Chine **des peuples nomades du Nord**, cavaliers redoutables comme les Xiongnu puis les Mongols. Ce n'est pas un mur unique, mais un réseau de fortifications bâties sur plus de 2 000 ans. Les parties les plus connues datent de la dynastie Ming. Elle n'a d'ailleurs pas empêché les Mongols de conquérir la Chine. **À retenir :** un mur ne vaut que par ceux qui le gardent."},
        {"q": "Quelle boisson serait née, selon la légende, d'une feuille tombée dans l'eau d'un empereur chinois ?", "options": ["Le café", "Le thé", "Le lait de soja", "Le saké"], "correct": 1, "level": "facile", "explain": "Selon la légende, des feuilles seraient tombées dans l'eau chaude de l'empereur chinois Shennong, vers 2700 av. J.-C., donnant naissance **au thé**. L'histoire est sans doute inventée, mais la Chine reste bien son berceau. Boisson médicinale au départ, il a ensuite conquis le monde, jusqu'à provoquer des guerres. **À retenir :** une boisson du quotidien peut changer l'économie de continents entiers."},
        {"q": "Quels guerriers sont associés à l'idéal d'honneur du bushido ?", "options": ["Les ninjas", "Les moines bouddhistes", "Les samouraïs", "Les sumos"], "correct": 2, "level": "facile", "explain": "**Les samouraïs** étaient des guerriers au service de seigneurs japonais. Leur idéal, le bushido, ou « voie du guerrier », valorisait l'honneur et la loyauté, mais ce « code » n'a jamais été un texte unique : il a surtout été popularisé à l'époque moderne. Contrairement à l'image de simples combattants, beaucoup pratiquaient aussi la **poésie**, la calligraphie et la cérémonie du thé. **À retenir :** pour un samouraï idéal, bien manier le sabre ne suffisait pas : il fallait aussi cultiver son esprit."},
        {"q": "Quelles villes japonaises ont subi une bombe atomique en 1945 ?", "options": ["Tokyo et Osaka", "Hiroshima et Nagasaki", "Kyoto et Nara", "Kobe et Yokohama"], "correct": 1, "level": "facile", "explain": "Les bombes atomiques ont frappé **Hiroshima** le 6 août 1945, puis **Nagasaki** le 9 août. Nagasaki n'était que la cible de secours : Kokura, la cible principale, était masquée par les nuages et la brume, et l'avion a changé de destination. Ce sont les deux seules utilisations d'armes nucléaires en temps de guerre. **À retenir :** le destin de dizaines de milliers de personnes a dépendu de la météo d'un seul matin."},
        {"q": "Quel peuple a atteint l'Amérique environ 500 ans avant Christophe Colomb ?", "options": ["Les Romains", "Les Vikings", "Les Grecs", "Les Gaulois"], "correct": 1, "level": "facile", "explain": "**Les Vikings** de Leif Erikson ont atteint l'Amérique vers l'an 1000, environ 500 ans avant Colomb. Ils ont appelé cette terre le Vinland. On a longtemps pris ce récit pour une légende, jusqu'à la découverte dans les années 1960 du site de **L'Anse aux Meadows**, à Terre-Neuve, avec les restes de leurs maisons. **À retenir :** Colomb n'a pas été le premier Européen en Amérique, mais celui dont le voyage a changé le monde."},
        {"q": "Où Christophe Colomb pensait-il être arrivé en 1492 ?", "options": ["En Afrique", "En Australie", "Au Groenland", "Aux Indes, c'est-à-dire en Asie"], "correct": 3, "level": "facile", "explain": "Colomb cherchait une route vers l'Asie en naviguant vers l'ouest, et il était persuadé d'avoir atteint **les Indes**. Il l'a soutenu jusqu'à sa mort, malgré quatre voyages et des preuves du contraire. Voilà pourquoi les habitants de l'Amérique ont été appelés **« Indiens »**, et pourquoi on parle encore des Antilles comme des « Indes occidentales ». **À retenir :** un nom peut conserver pendant des siècles la trace d'une erreur géographique."},
        {"q": "Combien de temps a réellement duré la guerre de Cent Ans ?", "options": ["99 ans", "100 ans", "116 ans", "130 ans"], "correct": 2, "level": "moyen", "explain": "Malgré son nom, la guerre de Cent Ans a duré **116 ans**, de 1337 à 1453, entrecoupée de longues trêves. Elle opposait la France à l'Angleterre pour le trône français. Le nom lui-même n'a été inventé que bien plus tard, par des historiens du 19e siècle. **À retenir :** ceux qui ont vécu cette guerre ne savaient pas qu'ils étaient dans « la guerre de Cent Ans »."},
        {"q": "Quels véhicules civils ont transporté des soldats vers le front de la Marne en 1914 ?", "options": ["Les taxis parisiens", "Les tramways", "Les fiacres", "Les autobus londoniens"], "correct": 0, "level": "moyen", "explain": "En septembre 1914, les Allemands approchaient de Paris. Environ **600 taxis parisiens** ont été réquisitionnés pour conduire des soldats vers la Marne. Ils n'ont amené qu'une petite partie des renforts, mais les « taxis de la Marne » sont entrés dans la légende. Détail savoureux : les compteurs tournaient, et l'État a payé la course. **À retenir :** un fait modeste peut devenir un symbole immense de mobilisation."},
        {"q": "Contrairement à l'idée reçue, quelle était la taille approximative de Napoléon ?", "options": ["1m45", "1m55", "1m68", "1m85"], "correct": 2, "level": "moyen", "explain": "Napoléon mesurait environ **1m68**, une taille normale pour son époque. Sa réputation de petit homme vient d'une confusion entre pouces français et anglais, et surtout des caricatures britanniques, qui le dessinaient en nain colérique. Son surnom de « petit caporal », affectueux, a renforcé l'idée. **À retenir :** la propagande ennemie peut être plus durable que la vérité historique."},
        {"q": "Qu'a fait Napoléon au moment de recevoir sa couronne en 1804 ?", "options": ["Il l'a refusée", "Il se l'est posée lui-même", "Il l'a offerte à Joséphine", "Il l'a fait porter par son fils"], "correct": 1, "level": "moyen", "explain": "Le 2 décembre 1804, à Notre-Dame, le pape Pie VII avait fait le voyage pour le sacre. Mais au moment clé, Napoléon a pris la couronne et **se l'est posée lui-même** sur la tête, avant de couronner Joséphine. Le geste était préparé. Le peintre David l'a d'abord dessiné, puis il a préféré montrer Napoléon couronnant Joséphine, pour éviter de le faire paraître arrogant. **À retenir :** Napoléon voulait montrer qu'il ne devait son pouvoir à personne."},
        {"q": "Quelle phrase attribuée à Marie-Antoinette n'a sans doute jamais été prononcée par elle ?", "options": ["« Qu'ils mangent de la brioche »", "« L'État, c'est moi »", "« Paris vaut bien une messe »", "« Après nous, le déluge »"], "correct": 0, "level": "moyen", "explain": "**« Qu'ils mangent de la brioche »** n'a sans doute jamais été dit par Marie-Antoinette. Rousseau rapporte une phrase semblable d'une « grande princesse » alors que la future reine n'était qu'une enfant en Autriche. Contrairement à ce qu'on croit, les révolutionnaires ne l'ont pas utilisée contre elle : on ne la lui attribue qu'à partir de 1843, bien après sa mort. **À retenir :** une citation célèbre peut être attribuée à quelqu'un longtemps après sa mort."},
        {"q": "En quelle année les Françaises ont-elles obtenu le droit de vote ?", "options": ["1848", "1920", "1944", "1968"], "correct": 2, "level": "moyen", "explain": "Les Françaises ont obtenu le droit de vote en **1944** et voté pour la première fois en 1945. C'est bien plus tard que dans de nombreux pays : la Nouvelle-Zélande l'avait accordé dès 1893, la Finlande en 1906, la Turquie en 1934. Le Sénat français avait bloqué plusieurs fois le projet entre les deux guerres. **À retenir :** le pays des droits de l'homme a fait partie des retardataires sur le vote des femmes."},
        {"q": "Selon Jules César, quel peuple était le plus brave de toute la Gaule ?", "options": ["Les Arvernes", "Les Éduens", "Les Séquanes", "Les Belges"], "correct": 3, "level": "moyen", "explain": "Dans sa Guerre des Gaules, Jules César écrit que **« de tous les peuples de la Gaule, les Belges sont les plus braves »**. Il l'explique par leur éloignement de la civilisation romaine et leurs combats constants contre les Germains. Ces Belges antiques vivaient bien au-delà de la Belgique actuelle. **À retenir :** le pays moderne a repris le nom d'un peuple ancien, et la phrase est encore citée avec fierté."},
        {"q": "Quel empereur régnant sur un empire « où le soleil ne se couche jamais » est né à Gand en 1500 ?", "options": ["Charlemagne", "Charles Quint", "Napoléon", "Philippe le Bel"], "correct": 1, "level": "moyen", "explain": "**Charles Quint** est né à Gand en 1500. Par ses héritages, il a régné sur l'Espagne, l'Autriche, les Pays-Bas et l'Amérique espagnole : on disait que le soleil ne se couchait jamais sur ses terres. Épuisé, il a fait un geste rare pour un souverain : il a **abdiqué** en 1555-1556 et s'est retiré près d'un monastère espagnol. **À retenir :** l'homme le plus puissant d'Europe est né dans l'actuelle Belgique, et il a choisi de quitter le pouvoir."},
        {"q": "Quelle fleur des champs de Flandre est devenue un symbole des morts de la Grande Guerre ?", "options": ["Le coquelicot", "Le bleuet", "La marguerite", "Le lys"], "correct": 0, "level": "moyen", "explain": "Les coquelicots poussent dans la terre retournée, et les obus labouraient sans cesse les champs de Flandre. En 1915, le médecin canadien John McCrae a écrit le poème In Flanders Fields, qui a inspiré **le coquelicot** comme symbole des soldats tombés, popularisé par les collectes des années 1920. Il se porte encore à la boutonnière au Royaume-Uni chaque novembre. **À retenir :** une fleur fragile est devenue l'image de la mémoire d'une guerre."},
        {"q": "Quelle ville marocaine a donné son nom au pays dans la plupart des langues ?", "options": ["Rabat", "Fès", "Meknès", "Marrakech"], "correct": 3, "level": "moyen", "explain": "Le mot **Maroc** vient de **Marrakech**, tout comme le « Morocco » anglais ou le « Marruecos » espagnol. Fondée au 11e siècle par les Almoravides, une dynastie berbère, la ville était si puissante que les étrangers ont fini par désigner tout le pays par son nom. En arabe, le pays s'appelle pourtant Al-Maghrib, « le couchant ». **À retenir :** le nom d'une capitale ancienne peut survivre à son statut."},
        {"q": "Qu'a fait Churchill à Marrakech juste après la conférence de 1943 ?", "options": ["Il a peint un tableau offert à Roosevelt", "Il a acheté un riad", "Il a épousé une princesse", "Il a écrit son testament"], "correct": 0, "level": "moyen", "explain": "Churchill adorait **Marrakech**. Après la conférence de 1943, il y a emmené Roosevelt pour lui montrer le coucher de soleil sur l'Atlas. Il a peint la mosquée de la Koutoubia, sa seule toile de la guerre, et lui a offert le tableau. L'œuvre a ensuite appartenu à Angelina Jolie, qui l'a revendue pour plus de 8 millions de livres en 2021. **À retenir :** derrière le chef de guerre se cachait un peintre passionné."},
        {"q": "Quel souverain du Mali a tant dépensé d'or au Caire en 1324 que son cours aurait chuté ?", "options": ["Mansa Moussa", "Soundiata Keïta", "Askia Mohammed", "Chaka"], "correct": 0, "level": "moyen", "explain": "En 1324, **Mansa Moussa**, souverain de l'Empire du Mali, a fait le pèlerinage à La Mecque avec une caravane immense. Il a distribué tant d'or au Caire que son cours y aurait **chuté pendant des années**. Il a ramené savants et architectes à Tombouctou. Son image, tenant un objet en or, figure même sur l'Atlas catalan de 1375. **À retenir :** au Moyen Âge, l'Afrique de l'Ouest était l'une des grandes sources d'or du monde."},
        {"q": "Quelle marchandise du Sahara s'échangeait contre l'or à Tombouctou au Moyen Âge ?", "options": ["L'ivoire", "Le sel", "Le poivre", "La soie"], "correct": 1, "level": "moyen", "explain": "Au Sahel, cette région au sud du Sahara, le sel était vital pour conserver les aliments et compenser la transpiration, mais presque introuvable. Des caravanes le descendaient en plaques depuis le désert jusqu'à Tombouctou, où **le sel** s'échangeait contre l'or d'Afrique de l'Ouest. Certains récits parlent d'un échange à poids égal dans les régions les plus reculées, mais c'était l'exception. **À retenir :** la valeur d'une marchandise dépend d'abord de sa rareté là où on en a besoin."},
        {"q": "Dans quelle ville les grandes puissances ont-elles fixé, en 1884-1885, les règles du partage de l'Afrique ?", "options": ["Paris", "Londres", "Berlin", "Bruxelles"], "correct": 2, "level": "moyen", "explain": "La conférence de **Berlin**, en 1884-1885, a réuni 14 puissances pour fixer les règles du partage de l'Afrique. **Aucun représentant africain** n'y était invité. Les colonisateurs ont ensuite tracé des frontières sur des cartes, parfois à la règle, coupant des peuples en deux. **À retenir :** certains conflits africains sont liés à des frontières dessinées loin d'Afrique."},
        {"q": "Que cherchaient les alchimistes chinois lorsqu'ils ont découvert la poudre noire ?", "options": ["Un feu d'artifice", "Une arme", "Un nouveau parfum", "Un élixir d'immortalité"], "correct": 3, "level": "moyen", "explain": "Les alchimistes chinois cherchaient **un élixir d'immortalité** quand ils ont mélangé salpêtre, soufre et charbon, vers le 9e siècle. Leurs propres textes mettent en garde : certains mélanges ont brûlé leurs visages et leurs maisons. La poudre a d'abord servi à la guerre, dès le début du 10e siècle, puis aux feux d'artifice. **À retenir :** la recherche de la vie éternelle a accouché de l'une des inventions les plus meurtrières."},
        {"q": "Quel secret de fabrication la Chine a-t-elle gardé pendant des siècles ?", "options": ["Celui du verre", "Celui de la soie", "Celui de l'acier", "Celui du chocolat"], "correct": 1, "level": "moyen", "explain": "La Chine a gardé **le secret de la soie** pendant des siècles. Vers l'an 550, selon des récits byzantins, des moines ou un Persan auraient apporté à Byzance des œufs de vers à soie, **cachés dans une canne** selon l'une des versions. Ce serait l'un des premiers cas d'espionnage industriel de l'histoire. **À retenir :** un secret de fabrication peut valoir autant qu'un empire."},
        {"q": "Pendant environ combien de temps le Japon s'est-il presque fermé au monde ?", "options": ["20 ans", "50 ans", "100 ans", "Plus de 200 ans"], "correct": 3, "level": "moyen", "explain": "De 1639 à 1853, soit **plus de 200 ans**, le Japon a appliqué le sakoku, ou « pays verrouillé ». Les Japonais ne pouvaient pas quitter le pays, sous peine de mort, et très peu d'étrangers étaient admis, le Japon gardant quelques portes ouvertes comme Nagasaki. Cette paix isolée a permis l'essor d'une culture unique, avec les estampes et le théâtre kabuki. **À retenir :** se fermer au monde a aussi permis au Japon de construire son identité."},
        {"q": "Que désignait à l'origine le mot « kamikaze » ?", "options": ["Le vent divin qui aurait repoussé les flottes mongoles", "Un sabre sacré", "Un temple de pilotes", "Le cri des samouraïs"], "correct": 0, "level": "moyen", "explain": "**Kamikaze** signifie « vent divin ». Le mot désignait les typhons qui auraient détruit les flottes mongoles en 1274 et 1281, sauvant le Japon de l'invasion. On y a vu une protection des dieux. En 1944, la marine japonaise a repris ce nom pour ses pilotes suicide, espérant un nouveau miracle. **À retenir :** le mot n'évoquait pas au départ un pilote, mais une tempête salvatrice."},
        {"q": "Quelle pratique de beauté a longtemps été à la mode chez les femmes mariées japonaises ?", "options": ["Se raser la tête", "Se noircir les dents", "Se teindre les ongles en bleu", "Se percer le nez"], "correct": 1, "level": "moyen", "explain": "Pendant des siècles, **se noircir les dents**, une pratique appelée ohaguro, a été un signe de beauté et de maturité au Japon, surtout pour les femmes mariées. La teinture, à base de fer, aurait même protégé des caries. Le gouvernement Meiji l'a interdite aux nobles en 1870, pour paraître moderne face à l'Occident, et elle a surtout reculé quand l'impératrice y a renoncé en 1873. **À retenir :** les critères de beauté changent complètement selon les époques."},
        {"q": "Quel conquérant a fondé le plus grand empire d'un seul tenant de l'histoire ?", "options": ["Alexandre le Grand", "Jules César", "Gengis Khan", "Napoléon"], "correct": 2, "level": "moyen", "explain": "**Gengis Khan** a unifié les tribus mongoles en 1206 et lancé l'expansion d'un empire qui couvrira environ **24 millions de km²**, de la Corée à l'Europe de l'Est. C'est le plus grand empire d'un seul tenant de l'histoire. Selon la légende, ceux qui avaient vu ses funérailles ont été tués pour garder le secret, et sa tombe reste introuvable. **À retenir :** un peuple de cavaliers a bâti le plus grand empire d'un seul tenant de l'histoire."},
        {"q": "Combien de prisonniers se trouvaient à la Bastille le 14 juillet 1789 ?", "options": ["7", "70", "700", "7 000"], "correct": 0, "level": "difficile", "explain": "Le 14 juillet 1789, la Bastille ne comptait que **7 prisonniers** : quatre faussaires, deux fous et un comte enfermé à la demande de sa famille. La foule y cherchait surtout de la poudre pour ses fusils. Mais la forteresse symbolisait l'arbitraire royal, et sa prise est devenue un événement mondial. **À retenir :** l'importance d'un événement vient parfois de son symbole plus que de ses faits."},
        {"q": "Combien de jours comptait la « semaine » du calendrier républicain ?", "options": ["5", "7", "8", "10"], "correct": 3, "level": "difficile", "explain": "Le calendrier républicain, adopté en 1793, divisait le mois en trois « décades » de **10 jours**, pour effacer le dimanche et l'influence de l'Église. Les mois avaient des noms poétiques comme Germinal ou Thermidor. Mais les ouvriers ne se reposaient plus qu'un jour sur dix, et il a été abandonné en 1806. **À retenir :** même une révolution a du mal à changer le rythme de la vie quotidienne."},
        {"q": "Quel accessoire rouge Louis XIV réservait-il aux privilégiés de sa cour ?", "options": ["Les gants", "Les perruques", "Les chaussures à talons", "Les chapeaux"], "correct": 2, "level": "difficile", "explain": "À la cour de Louis XIV, **les talons rouges** étaient réservés aux privilégiés. Le roi portait de hauts talons, et ces chaussures rouges sont devenues une marque de rang. Aujourd'hui, les semelles rouges sont celles d'un célèbre créateur de chaussures. **À retenir :** les talons ont d'abord été une mode d'hommes puissants."},
        {"q": "Quels animaux de zoo les Parisiens assiégés ont-ils mangés fin 1870 ?", "options": ["Des éléphants", "Des girafes", "Des lions", "Des flamants roses"], "correct": 0, "level": "difficile", "explain": "Pendant le siège de Paris par les Prussiens, à l'hiver 1870, la ville manquait de tout. Les Parisiens affamés ont mangé leurs chevaux, puis des chats et des rats. Fin décembre, **Castor et Pollux**, deux éléphants d'un zoo parisien, ont été abattus et vendus à un boucher. Un menu de Noël resté célèbre propose même un « consommé d'éléphant ». **À retenir :** la faim d'une capitale assiégée a transformé un zoo en garde-manger."},
        {"q": "Quel immense territoire Napoléon a-t-il vendu aux États-Unis en 1803 ?", "options": ["L'Alaska", "Le Texas", "La Louisiane", "La Californie"], "correct": 2, "level": "difficile", "explain": "En 1803, Napoléon avait besoin d'argent et ne pouvait plus défendre ses terres d'Amérique. Il a vendu **la Louisiane** aux États-Unis pour environ 15 millions de dollars. Ce territoire, bien plus vaste que l'État actuel, a presque **doublé la taille** du pays, pour quelques cents l'hectare. **À retenir :** l'une des plus grandes affaires immobilières de l'histoire a fait des États-Unis une grande puissance."},
        {"q": "Après les élections de 2010, combien de jours la Belgique a-t-elle attendu son nouveau gouvernement ?", "options": ["100", "249", "541", "1 000"], "correct": 2, "level": "difficile", "explain": "Après les élections de juin 2010, flamands et francophones n'arrivaient pas à s'entendre. La Belgique a attendu **541 jours** son nouveau gouvernement, un record à l'époque. Le pays a pourtant continué à fonctionner, et il a même présidé le Conseil de l'Union européenne pendant cette période. **À retenir :** une administration solide peut faire tourner un pays même sans vrai gouvernement."},
        {"q": "Qu'a inventé le Belge Leo Baekeland en 1907 ?", "options": ["L'aspirine", "Le moteur à explosion", "Le néon", "Le premier plastique synthétique"], "correct": 3, "level": "difficile", "explain": "En 1907, le chimiste belge Leo Baekeland, installé à New York, a inventé la bakélite, **le premier plastique entièrement synthétique**. Il cherchait un remplaçant à une résine rare produite par des insectes. Sa matière a servi pour les téléphones, les radios et les interrupteurs. **À retenir :** l'invention d'un Belge a ouvert la voie aux plastiques synthétiques."},
        {"q": "Pourquoi Bruges, immensément riche au Moyen Âge, a-t-elle perdu sa puissance ?", "options": ["Un incendie a détruit la ville", "Son accès à la mer s'est ensablé", "La peste a tué tous ses marchands", "Le roi lui a interdit de commercer"], "correct": 1, "level": "difficile", "explain": "Au Moyen Âge, Bruges était l'une des villes les plus riches d'Europe, reliée à la mer par le Zwin, un bras de mer. Mais **ce chenal s'est ensablé** à partir du 15e siècle et, avec les troubles politiques, les marchands sont partis vers Anvers. Trop pauvre pour tout reconstruire, la ville a conservé une grande partie de son visage médiéval, complété au 19e siècle par des façades néogothiques. **À retenir :** ce qui a ruiné Bruges a aussi sauvé la beauté qui attire aujourd'hui les touristes."},
        {"q": "Quel pays a ouvert en 1835 la première ligne de train à vapeur pour voyageurs du continent européen ?", "options": ["La France", "L'Allemagne", "L'Italie", "La Belgique"], "correct": 3, "level": "difficile", "explain": "Le 5 mai 1835, **la Belgique** a inauguré la ligne Bruxelles-Malines, le premier train à vapeur pour voyageurs du continent européen. La France transportait déjà des voyageurs sur Saint-Étienne-Lyon, mais surtout avec des chevaux et la gravité. Le pays, indépendant depuis seulement cinq ans, voulait relier ses ports à l'Allemagne sans passer par les Pays-Bas. **À retenir :** le chemin de fer a été une arme d'indépendance économique autant qu'un progrès technique."},
        {"q": "Quel pays est souvent présenté comme le premier à avoir reconnu les États-Unis, en 1777 ?", "options": ["La France", "L'Espagne", "Le Maroc", "Les Pays-Bas"], "correct": 2, "level": "difficile", "explain": "En 1777, le sultan Mohammed III a ouvert ses ports aux navires américains : **le Maroc** est donc souvent cité comme le premier pays à reconnaître les États-Unis, alors en pleine guerre contre l'Angleterre. Le traité signé en 1786, renouvelé en 1836, fonde **la plus longue relation par traité ininterrompue** des États-Unis. **À retenir :** l'amitié entre le Maroc et les États-Unis est plus ancienne que la Constitution américaine."},
        {"q": "Quel chef a proclamé une république dans le Rif et tenu tête à l'Espagne et à la France ?", "options": ["Abd el-Krim", "Mohammed V", "Ibn Toumert", "Moulay Hassan"], "correct": 0, "level": "difficile", "explain": "Le Rif est une région montagneuse du nord du Maroc. **Abd el-Krim** y a écrasé une armée espagnole à Anoual en 1921 et proclamé une république. Il a fallu une alliance franco-espagnole et le maréchal Pétain pour le vaincre en 1926. Sa guérilla a inspiré d'autres luttes anticoloniales. **À retenir :** un chef des montagnes a tenu tête à deux puissances européennes."},
        {"q": "Quelle ville marocaine a eu un statut de zone internationale jusqu'en 1956 ?", "options": ["Rabat", "Tanger", "Essaouira", "Tétouan"], "correct": 1, "level": "difficile", "explain": "De 1925 à 1956, hors occupation espagnole de 1940 à 1945, **Tanger** a été une zone internationale administrée par plusieurs puissances. Sa position sur le détroit de Gibraltar et ses règles souples ont attiré **espions, banquiers et écrivains**, comme ceux de la Beat Generation. **À retenir :** un statut unique a transformé une ville marocaine en carrefour de tous les secrets."},
        {"q": "Quelle armée africaine a écrasé une colonne britannique à Isandlwana en 1879 ?", "options": ["Les Ashanti", "Les Éthiopiens", "Les Zoulous", "Les Xhosas"], "correct": 2, "level": "difficile", "explain": "Les Zoulous forment un grand peuple d'Afrique du Sud. Le 22 janvier 1879, à Isandlwana, environ 20 000 guerriers **zoulous** ont anéanti le camp d'une colonne britannique équipée de fusils modernes, dont une partie était partie ailleurs. C'est l'une des pires défaites de l'armée britannique face à une armée africaine. Le Royaume-Uni a pourtant gagné la guerre quelques mois plus tard. **À retenir :** la tactique et le courage ont pu vaincre, un temps, la technologie."},
        {"q": "Que signifie à peu près le nom « Burkina Faso », choisi en 1984 ?", "options": ["Le pays du soleil", "Le pays de l'or", "Le pays des hommes intègres", "Le pays des deux fleuves"], "correct": 2, "level": "difficile", "explain": "Le nom **Burkina Faso** signifie **« le pays des hommes intègres »**. Il a été choisi en 1984 par le président Thomas Sankara pour remplacer Haute-Volta, un nom colonial. Il mêle deux langues locales, le mooré et le dioula, et les habitants s'appellent les Burkinabè, avec un suffixe tiré d'une troisième langue, le peul. **À retenir :** changer de nom peut être une façon de rompre avec un passé colonial."},
        {"q": "Quel objet, trouvé par des soldats de Napoléon en Égypte, a permis de déchiffrer les hiéroglyphes ?", "options": ["Le masque de Toutankhamon", "Le papyrus de Turin", "La pierre de Rosette", "Le zodiaque de Dendérah"], "correct": 2, "level": "difficile", "explain": "**La pierre de Rosette** a été découverte en 1799 par des soldats français en Égypte. Elle porte le même texte en trois écritures, dont le grec, que les savants lisaient, et les hiéroglyphes. Champollion a percé le secret en 1822. Prise par les Britanniques, elle se trouve **à Londres**, et des personnalités égyptiennes en réclament le retour. **À retenir :** une seule pierre a rouvert 3 000 ans d'histoire."},
        {"q": "Qui est la seule femme à avoir régné sur la Chine avec le titre d'empereur ?", "options": ["Cixi", "Wu Zetian", "Yang Guifei", "Soong Mei-ling"], "correct": 1, "level": "difficile", "explain": "**Wu Zetian**, ancienne concubine, a pris le titre d'empereur en 690. Elle est la **seule femme** largement reconnue comme empereur légitime en Chine. Elle a réformé les concours de recrutement pour favoriser le mérite, mais des historiens confucéens l'ont décrite comme une tyranne cruelle. **À retenir :** ce que l'on sait d'un souverain dépend aussi de ceux qui écrivent son histoire."},
        {"q": "Quel animal Mao a-t-il fait massacrer en 1958, avec des conséquences désastreuses pour les récoltes ?", "options": ["Le corbeau", "Le pigeon", "Le moineau", "Le chat"], "correct": 2, "level": "difficile", "explain": "En 1958, Mao a lancé la campagne des quatre fléaux, dont **le moineau**, accusé de manger le grain. Des millions de personnes ont tapé sur des casseroles pour empêcher les oiseaux de se poser, jusqu'à ce qu'ils meurent d'épuisement. Mais sans moineaux, les insectes ont pullulé et aggravé une famine terrible. **À retenir :** retirer une espèce peut dérégler tout un équilibre naturel."},
        {"q": "Quelle ville a été retirée des cibles atomiques, notamment parce qu'un ministre américain la connaissait ?", "options": ["Kyoto", "Tokyo", "Osaka", "Sapporo"], "correct": 0, "level": "difficile", "explain": "**Kyoto**, ancienne capitale impériale, figurait parmi les cibles préférées pour la bombe atomique. Le secrétaire à la Guerre américain, Henry Stimson, qui y avait séjourné dans les années 1920, a obtenu de Truman son retrait, surtout pour éviter le ressentiment japonais après la guerre. **À retenir :** Kyoto a été épargnée grâce à l'acharnement d'un ministre."},
        {"q": "Quels Européens étaient seuls autorisés à commercer avec le Japon fermé ?", "options": ["Les Portugais", "Les Anglais", "Les Français", "Les Néerlandais"], "correct": 3, "level": "difficile", "explain": "Pendant la fermeture du Japon, **les Néerlandais** étaient les seuls Européens autorisés à commercer, car ils ne cherchaient pas à convertir les habitants. Ils étaient confinés sur **Dejima**, une petite île artificielle de Nagasaki. Par leurs livres, des savants japonais ont découvert la médecine occidentale. **À retenir :** une minuscule île a été la seule fenêtre du Japon sur l'Europe pendant deux siècles."},
        {"q": "Quelle affirmation sur Cléopâtre est vraie ?", "options": ["Elle a vécu plus près des premiers pas sur la Lune que de la Grande Pyramide", "Elle a connu les bâtisseurs de la Grande Pyramide", "Elle a vu sculpter le Sphinx", "Elle a régné avant Toutânkhamon"], "correct": 0, "level": "difficile", "explain": "La Grande Pyramide date d'environ 2560 av. J.-C. et Cléopâtre est morte en 30 av. J.-C. : **2 500 ans** les séparent. Entre Cléopâtre et **les premiers pas sur la Lune**, en 1969, il n'y en a que 2 000. Pour elle, les pyramides étaient déjà des monuments antiques, vieux de vingt-cinq siècles. **À retenir :** l'Égypte ancienne a duré si longtemps que Cléopâtre est plus proche de nous que des pyramides."},
        {"q": "Quel roi n'aurait régné qu'une vingtaine de minutes en 1830 ?", "options": ["Louis XVII", "Charles XI", "Louis XIX", "Henri V"], "correct": 2, "level": "très difficile", "explain": "Le 2 août 1830, Charles X a abdiqué pendant la révolution. Son fils Louis-Antoine a renoncé à son tour, au profit de son neveu. Selon la tradition, il aurait été **Louis XIX** une vingtaine de minutes, mais rien ne le prouve vraiment. **À retenir :** en période de crise, un trône peut changer de mains en quelques minutes."},
        {"q": "Quel animal a été jugé puis exécuté à Falaise en 1386 ?", "options": ["Une truie", "Un âne", "Un loup", "Un coq"], "correct": 0, "level": "très difficile", "explain": "Au Moyen Âge, les animaux pouvaient passer en justice. En 1386 à Falaise, **une truie** qui avait tué un enfant a été jugée puis exécutée publiquement, habillée de vêtements humains selon la description d'une fresque aujourd'hui disparue. **À retenir :** ces procès montrent une époque où l'ordre de la justice s'appliquait à toutes les créatures."},
        {"q": "Quel nom a-t-on donné au conflit franco-mexicain de 1838, lié à la plainte d'un commerçant français ?", "options": ["La guerre des Tortillas", "La guerre des Pâtisseries", "La guerre du Sucre", "La guerre des Boulangers"], "correct": 1, "level": "très difficile", "explain": "En 1838, la France a attaqué le Mexique pour des dettes impayées, notamment après la plainte d'un pâtissier français qui affirmait que sa boutique avait été pillée. Le conflit a pris le nom de **guerre des Pâtisseries**. Le général mexicain Santa Anna y a perdu une jambe, à laquelle il a ensuite offert des funérailles ! **À retenir :** une dispute commerciale peut dégénérer en guerre."},
        {"q": "Qui a volé La Joconde au Louvre en 1911 ?", "options": ["Pablo Picasso", "Guillaume Apollinaire", "Un ouvrier italien qui avait posé les vitrines du musée", "Un collectionneur américain"], "correct": 2, "level": "très difficile", "explain": "Le 21 août 1911, **Vincenzo Peruggia**, un ouvrier italien qui avait posé les vitrines du Louvre, est sorti avec La Joconde sous sa blouse. Le tableau a disparu pendant **deux ans**. Le poète Apollinaire a été arrêté, et Picasso interrogé. Avant ce vol, elle était célèbre surtout chez les amateurs d'art. **À retenir :** c'est ce vol qui a fait de La Joconde le tableau le plus connu du monde."},
        {"q": "Quel événement a directement lancé la révolution belge de 1830 ?", "options": ["Une représentation d'opéra", "Un match de jeu de paume", "Une hausse du prix de la bière", "L'arrestation d'un évêque"], "correct": 0, "level": "très difficile", "explain": "Le 25 août 1830, à Bruxelles, l'opéra La Muette de Portici racontait une révolte à Naples. Pendant le duo sur l'amour de la patrie, le public s'est enflammé, puis a rejoint la foule qui attendait dehors. Une agitation déjà préparée a alors éclaté, et elle a mené à l'indépendance belge. **À retenir :** **un opéra a servi d'étincelle** à la naissance d'un pays."},
        {"q": "Quel chef-d'œuvre conservé à Gand est souvent présenté comme le tableau le plus volé de l'histoire ?", "options": ["La Ronde de nuit", "Le Jardin des délices", "L'Agneau mystique", "Les Ménines"], "correct": 2, "level": "très difficile", "explain": "**L'Agneau mystique** des frères Van Eyck, achevé en 1432 à Gand, a été démonté, vendu, volé et convoité par Napoléon, puis par les nazis. L'un de ses panneaux, **Les Juges intègres**, volé en 1934, n'a jamais été retrouvé : son voleur présumé a emporté le secret dans la tombe. **À retenir :** ce retable a survécu à presque tout, sauf à un vol."},
        {"q": "Quel lieu belge a été détruit par le feu lors des deux guerres mondiales ?", "options": ["La cathédrale d'Anvers", "La bibliothèque de l'université de Louvain", "L'hôtel de ville de Bruxelles", "Le beffroi de Bruges"], "correct": 1, "level": "très difficile", "explain": "**La bibliothèque de Louvain** a été brûlée par l'armée allemande en août 1914, avec environ 300 000 volumes. Reconstruite grâce à des dons, surtout américains, elle a de nouveau brûlé en **mai 1940**, pendant des combats entre Allemands et Britanniques. Elle a encore été reconstruite. **À retenir :** détruire une bibliothèque, c'est s'attaquer à la mémoire d'un peuple."},
        {"q": "Quel objet la Belgique a-t-elle rendu à la famille de Patrice Lumumba en 2022 ?", "options": ["Son discours", "Sa montre", "Une dent", "Son passeport"], "correct": 2, "level": "très difficile", "explain": "Patrice Lumumba, premier chef de gouvernement du Congo indépendant, a été assassiné en 1961, avec une implication belge. Son corps a été détruit à l'acide, mais un policier belge avait gardé **une dent**, et s'en était vanté. La Belgique l'a rendue à sa famille en 2022. **À retenir :** ce minuscule objet est le seul reste connu de lui, et un symbole des blessures de la colonisation."},
        {"q": "Qu'ont fait les Portugais en abandonnant Mazagan, l'actuelle El Jadida, en 1769 ?", "options": ["Ils l'ont vendue à l'Espagne", "Ils l'ont offerte à la France", "Ils y ont laissé leur trésor", "Ils ont transféré ses habitants vers l'Amazonie"], "correct": 3, "level": "très difficile", "explain": "En 1769, les Portugais ont quitté Mazagan, leur forteresse marocaine, l'actuelle El Jadida. Ils ont fait sauter une partie de la forteresse, puis transféré ses habitants, via Lisbonne, **vers l'Amazonie**, où ils ont fondé Nova Mazagão, au Brésil. Le voyage a été terrible. **À retenir :** toute une ville a déménagé d'un continent à l'autre."},
        {"q": "Quel voyageur né à Tanger a parcouru le monde musulman et l'Asie au 14e siècle ?", "options": ["Ibn Battuta", "Ibn Khaldoun", "Averroès", "Léon l'Africain"], "correct": 0, "level": "très difficile", "explain": "Né à Tanger en 1304, **Ibn Battuta** est parti en pèlerinage à La Mecque à 21 ans, et il n'est revenu à Tanger que 24 ans plus tard, ses voyages s'achevant en 1354. Il a parcouru environ **117 000 km**, de l'Afrique de l'Ouest à la Chine, soit bien plus que Marco Polo. **À retenir :** le plus grand voyageur du Moyen Âge était marocain."},
        {"q": "Quel royaume possédait une redoutable unité d'élite féminine, les Agojié ?", "options": ["L'Empire du Mali", "Le royaume kongo", "L'Éthiopie", "Le Dahomey"], "correct": 3, "level": "très difficile", "explain": "**Le Dahomey**, royaume de l'actuel Bénin, disposait d'une unité d'élite de guerrières, les Agojié, surnommées « amazones » par les Européens. Entraînées dès le plus jeune âge, elles ont combattu la France à la fin du 19e siècle. Elles ont inspiré le film The Woman King. **À retenir :** bien avant notre époque, des femmes formaient l'élite d'une armée africaine."},
        {"q": "De quelle région du monde sont venus les premiers grands peuplements de Madagascar ?", "options": ["D'Asie du Sud-Est", "D'Arabie", "D'Inde du Sud", "D'Europe"], "correct": 0, "level": "très difficile", "explain": "Bien que voisine de l'Afrique, Madagascar a d'abord été peuplée par des navigateurs venus **d'Asie du Sud-Est**, à des milliers de kilomètres à travers l'océan Indien. C'est pourquoi le malgache est proche de langues de Bornéo. Des Africains les ont ensuite rejoints, et leur héritage est aujourd'hui majoritaire. **À retenir :** la langue peut trahir une origine que la carte ne laisse pas imaginer."},
        {"q": "De qui Bokassa s'est-il inspiré pour se faire sacrer empereur en Centrafrique en 1977 ?", "options": ["De Jules César", "De Napoléon", "De Charlemagne", "De Hailé Sélassié"], "correct": 1, "level": "très difficile", "explain": "En 1977, le dirigeant centrafricain Bokassa s'est fait couronner empereur lors d'une cérémonie fastueuse, directement inspirée **du sacre de Napoléon**, qu'il admirait. Elle a englouti une part énorme du budget de ce pays très pauvre. Il a été renversé deux ans plus tard. **À retenir :** imiter un empereur ne suffit pas pour en devenir un."},
        {"q": "Quel animal offert à l'empereur en 1414 a été pris pour une créature mythique ?", "options": ["Un rhinocéros", "Un zèbre", "Un éléphant blanc", "Une girafe"], "correct": 3, "level": "très difficile", "explain": "En 1414, une girafe d'Afrique de l'Est, arrivée via le Bengale, a été présentée à la cour de l'empereur Yongle. On y a vu un **qilin**, une créature mythique annonçant un règne heureux, même si l'empereur a pris ses distances avec cette idée. **La girafe** a été accueillie comme un signe du ciel et peinte par des artistes. **À retenir :** on interprète l'inconnu avec les légendes que l'on connaît déjà."},
        {"q": "Avec quel argent l'impératrice Cixi aurait-elle reconstruit le Palais d'Été et restauré son bateau de marbre ?", "options": ["Celui du Vatican", "Celui de la vente de Hong Kong", "Le budget de la marine", "La dot de ses filles"], "correct": 2, "level": "très difficile", "explain": "Selon le récit le plus répandu, l'impératrice Cixi, qui dirigeait la Chine depuis l'ombre, aurait détourné **le budget de la marine** pour reconstruire le Palais d'Été et restaurer son célèbre bateau de marbre. Les historiens discutent les montants, mais la flotte a été écrasée par le Japon en 1895. **À retenir :** ironie du récit, le seul navire qui ne risquait pas de couler était celui de pierre."},
        {"q": "Dans quel pays le jeune Deng Xiaoping a-t-il travaillé en usine dans les années 1920 ?", "options": ["La France", "Le Japon", "Les États-Unis", "L'Allemagne"], "correct": 0, "level": "très difficile", "explain": "Le jeune Deng Xiaoping a passé plusieurs années **en France** à partir de 1920, travaillant notamment au Creusot et à l'usine Hutchinson, près de Montargis. C'est là qu'il s'est rapproché des communistes, comme Zhou Enlai. Devenu dirigeant de la Chine, il a ouvert le pays au commerce mondial. **À retenir :** l'homme qui a transformé la Chine a appris une part de la politique dans une usine française."},
        {"q": "Qui était Yasuke, arrivé au Japon au 16e siècle ?", "options": ["Un homme d'origine africaine devenu samouraï de Nobunaga", "Un moine portugais devenu shogun", "Un marchand chinois anobli", "Un pirate coréen gracié"], "correct": 0, "level": "très difficile", "explain": "**Yasuke**, sans doute originaire d'Afrique, est probablement arrivé au Japon en 1579 avec des jésuites. Le seigneur Oda Nobunaga, fasciné, l'a pris à son service en 1581. Il est souvent présenté comme le premier **samouraï d'origine étrangère**, même si les historiens débattent du titre exact. **À retenir :** le Japon des samouraïs était plus ouvert au monde qu'on ne l'imagine."},
        {"q": "Pourquoi des habitants de Coria del Río, en Espagne, portent-ils le nom « Japón » ?", "options": ["Une mode du 19e siècle", "Ils descendraient d'une ambassade de samouraïs", "Ils importaient de la soie", "Un ancien maire aimait le pays"], "correct": 1, "level": "très difficile", "explain": "En 1614, le samouraï Hasekura Tsunenaga est arrivé en Espagne pour une mission diplomatique. Certains membres seraient restés à **Coria del Río**, près de Séville. Environ 700 habitants y portent encore le nom **Japón**. L'origine reste une tradition, sans preuve génétique nette, mais la ville en a fait son histoire. **À retenir :** un voyage du 17e siècle a pu laisser une trace jusque dans les noms de famille."},
        {"q": "Quel aliment a été largement proscrit au Japon pendant plus de mille ans ?", "options": ["Le riz blanc", "Le poisson cru", "Le sucre", "La viande"], "correct": 3, "level": "très difficile", "explain": "Sous l'influence du bouddhisme, un décret de 675 a interdit de manger certains animaux au Japon. **La viande** de bétail est restée largement mal vue pendant plus de mille ans, même si le gibier n'était pas interdit. En 1872, le gouvernement Meiji a levé l'interdiction pour moderniser le pays. **À retenir :** la cuisine japonaise au poisson est aussi le résultat d'une très ancienne loi religieuse."},
        {"q": "Qu'a subi le pape Formose neuf mois après sa mort, en 897 ?", "options": ["Il a été canonisé", "Son cadavre a été déterré et jugé", "Son tombeau a été vendu", "Son corps a été envoyé à Byzance"], "correct": 1, "level": "très difficile", "explain": "En 897, le pape Étienne VI a fait déterrer **le cadavre du pape Formose**, l'a fait habiller et asseoir sur un trône pour le juger. Un diacre répondait à sa place. Ce « concile cadavérique » l'a déclaré coupable, et on lui a coupé des doigts avant de jeter son corps dans le Tibre. **À retenir :** même la mort ne protégeait pas des règlements de comptes politiques."},
        {"q": "En quelle année la guillotine a-t-elle servi pour la dernière fois en France ?", "options": ["1939", "1957", "1968", "1977"], "correct": 3, "level": "impossible", "explain": "La guillotine a servi pour la dernière fois en France le 10 septembre **1977** à Marseille. La même année, Star Wars sortait au cinéma. Inventée pendant la Révolution, elle a donc coexisté avec la télévision. La peine de mort a été abolie en 1981, sous l'impulsion de Robert Badinter. **À retenir :** ce qui semble appartenir à un passé lointain est en réalité très récent."},
        {"q": "Par quels animaux Napoléon aurait-il été mis en déroute lors d'une partie de chasse ?", "options": ["Des sangliers", "Des lapins", "Des oies", "Des chiens"], "correct": 1, "level": "impossible", "explain": "Selon les mémoires du général Thiébault, Berthier aurait organisé en 1807 une chasse aux lapins pour Napoléon. Des centaines de **lapins** d'élevage, habitués à être nourris par l'homme, se seraient rués vers lui au lieu de fuir, le forçant à se réfugier dans sa voiture. L'anecdote est célèbre, mais difficile à vérifier. **À retenir :** même le vainqueur de l'Europe aurait connu une déroute... face à des lapins."},
        {"q": "Quelle étrange épidémie a frappé Strasbourg en 1518 ?", "options": ["Une épidémie de rire", "Une épidémie de sommeil", "Une épidémie de danse", "Une épidémie d'amnésie"], "correct": 2, "level": "impossible", "explain": "En juillet 1518 à Strasbourg, une femme s'est mise à **danser** seule dans la rue, sans pouvoir s'arrêter. Des dizaines, peut-être des centaines d'autres l'ont suivie. Les autorités ont même fait venir des musiciens, pensant que danser guérirait le mal. Des récits plus tardifs parlent de morts, mais les archives de la ville n'en disent rien, et la cause reste mystérieuse. **À retenir :** la peur et la détresse collective peuvent avoir des effets très étranges."},
        {"q": "Quel espion de Louis XV a vécu une partie de sa vie habillé en femme ?", "options": ["Cagliostro", "Le comte de Saint-Germain", "Beaumarchais", "Le chevalier d'Éon"], "correct": 3, "level": "impossible", "explain": "Le **chevalier d'Éon**, diplomate et espion de Louis XV, a vécu une partie de sa vie comme un homme, puis une autre comme une femme. À Londres, son sexe a fait l'objet de spéculations, et en 1777, sous Louis XVI, un ordre royal lui a imposé de porter des robes. **À retenir :** l'un des espions les plus célèbres de France a été un mystère vivant pour toute l'Europe."},
        {"q": "Qu'a accompli l'expédition du Belge Adrien de Gerlache en 1898-1899 ?", "options": ["Atteindre le pôle Nord", "Le premier hivernage en Antarctique", "Le premier tour du monde en ballon", "Remonter tout le Nil"], "correct": 1, "level": "impossible", "explain": "Le navire Belgica d'Adrien de Gerlache a été pris dans les glaces en 1898, et l'équipage a réalisé **le premier hivernage en Antarctique**. Pendant des mois de nuit polaire, certains ont sombré dans la folie. À bord se trouvait le jeune Roald Amundsen, futur conquérant du pôle Sud. **À retenir :** une expédition belge a ouvert la voie aux grands explorateurs du Sud."},
        {"q": "Quels animaux tiraient certaines mitrailleuses de l'armée belge en 1914 ?", "options": ["Des ânes", "Des mulets", "Des poneys", "Des chiens"], "correct": 3, "level": "impossible", "explain": "Dès avant 1914, l'armée belge a choisi **des chiens** de trait pour tirer ses mitrailleuses, après des essais : ils coûtaient moins cher que les chevaux et se voyaient moins. **À retenir :** des chiens ont servi de soldats dans l'une des plus grandes guerres de l'histoire."},
        {"q": "D'où viendrait le mot « Bourse », au sens financier ?", "options": ["Du sac des marchands de Venise", "Du latin « bursa », impôt romain", "D'une famille de Bruges, les Van der Beurse", "D'un quartier de Londres"], "correct": 2, "level": "impossible", "explain": "Le mot **Bourse** viendrait de la famille **Van der Beurse**, de Bruges, dont la maison servait d'auberge. Sur la place devant celle-ci, des marchands se réunissaient pour faire des affaires, et le nom serait passé à ces lieux d'échange du monde entier. **À retenir :** le mot de toute la finance moderne viendrait d'une auberge flamande."},
        {"q": "Quel sultan aurait eu plus de 800 enfants ?", "options": ["Mohammed V", "Moulay Ismaïl", "Hassan Ier", "Ahmed al-Mansour"], "correct": 1, "level": "impossible", "explain": "**Moulay Ismaïl**, sultan du Maroc de 1672 à 1727, aurait eu plus de **800 enfants**, un chiffre souvent cité comme un record. Il a fait de Meknès une capitale spectaculaire, avec d'immenses murailles et de vastes écuries. **À retenir :** son règne de 55 ans est l'un des plus longs et des plus marquants de l'histoire du Maroc."},
        {"q": "Quelle ville marocaine a abrité une véritable république de corsaires au 17e siècle ?", "options": ["Salé", "Safi", "Larache", "Nador"], "correct": 0, "level": "impossible", "explain": "Au 17e siècle, **Salé** et sa voisine Rabat, de part et d'autre du fleuve Bou Regreg, abritaient une véritable république de corsaires, ces marins autorisés à attaquer les navires ennemis. Son chef le plus connu était un Néerlandais converti, Jan Janszoon. Ses navires sont allés jusqu'en Islande pour capturer des prisonniers. **À retenir :** une petite ville a pu terroriser des côtes situées à des milliers de kilomètres."},
        {"q": "Quelle femme a gouverné Tétouan et dirigé des corsaires au 16e siècle ?", "options": ["Fatima al-Fihri", "Sayyida al-Hurra", "Kahina", "Zaynab Nafzawiyya"], "correct": 1, "level": "impossible", "explain": "**Sayyida al-Hurra**, gouverneure de Tétouan au 16e siècle, a commandé des corsaires en Méditerranée, en alliance avec le célèbre Barberousse. Son titre signifie à peu près « la dame libre ». Issue de familles chassées d'Espagne, elle aurait voulu se venger. **À retenir :** l'une des grandes figures de la course en Méditerranée était une femme du Maroc."},
        {"q": "Quelle exigence britannique a déclenché la révolte ashanti de 1900 ?", "options": ["Interdire la langue twi", "S'asseoir sur le Tabouret d'or sacré", "Taxer le cacao", "Déporter toute la famille royale"], "correct": 1, "level": "impossible", "explain": "Le Tabouret d'or est le symbole sacré du peuple ashanti, au Ghana : il renferme l'âme de la nation, et même le roi ne s'assied pas dessus. En 1900, le gouverneur britannique Hodgson a pourtant **exigé de s'y asseoir**. Yaa Asantewaa, reine mère d'Ejisu, a alors mené une guerre. **À retenir :** ignorer ce qui est sacré pour un peuple peut déclencher une guerre."},
        {"q": "Combien de temps a duré la guerre anglo-zanzibarienne de 1896 ?", "options": ["Environ 38 minutes", "Environ 3 jours", "Environ 3 mois", "Environ 3 ans"], "correct": 0, "level": "impossible", "explain": "Le 27 août 1896, le Royaume-Uni s'est opposé à un nouveau sultan de Zanzibar. Après un ultimatum, ses navires ont bombardé le palais : la guerre a duré **environ 38 minutes**, la plus courte de l'histoire. Les Britanniques ont même réclamé le remboursement des obus utilisés. **À retenir :** on peut perdre une guerre avant d'avoir fini son café."},
        {"q": "Selon un récit rapporté au Caire, qu'aurait tenté le prédécesseur de Mansa Moussa ?", "options": ["Traverser le Sahara à pied", "Conquérir l'Égypte", "Traverser l'Atlantique en pirogues", "Bâtir un mur autour du Mali"], "correct": 2, "level": "impossible", "explain": "Selon le récit de Mansa Moussa au Caire, son prédécesseur aurait lancé des centaines de **pirogues sur l'Atlantique**. Une seule serait revenue, il serait parti lui-même avec une flotte bien plus grande et n'aurait jamais reparu. Il n'existe aucune preuve archéologique, et ce récit unique est absent des traditions orales. **À retenir :** ce récit montre l'immense ambition que l'on prêtait aux rois du Mali."},
        {"q": "Quel métier Puyi, dernier empereur de Chine, a-t-il exercé après sa libération ?", "options": ["Professeur", "Moine", "Traducteur", "Jardinier"], "correct": 3, "level": "impossible", "explain": "Puyi est devenu empereur à 2 ans et a été renversé à 6 ans. Fait prisonnier, il a été rééduqué par la Chine communiste. Libéré en 1959, il a travaillé au jardin botanique de Pékin, le plus souvent décrit comme **jardinier**, puis comme chercheur dans un institut d'histoire. Son histoire a inspiré le film Le Dernier Empereur. **À retenir :** le Fils du Ciel a fini sa vie comme un simple citoyen."},
        {"q": "Pour qui se prenait le chef de la révolte des Taiping, qui a fait des millions de morts ?", "options": ["Le frère cadet de Jésus", "Le fils de Confucius", "Le dernier Bouddha", "L'héritier de Gengis Khan"], "correct": 0, "level": "impossible", "explain": "Hong Xiuquan, recalé aux concours impériaux, a eu des visions et s'est persuadé d'être **le frère cadet de Jésus**. Sa révolte des Taiping, lancée vers 1850-1851, a fait **au moins 20 millions de morts**. C'est l'une des guerres les plus meurtrières de l'histoire, pourtant peu connue en Occident. **À retenir :** l'échec à un examen a indirectement lancé l'une des pires guerres civiles."},
        {"q": "Quel cadeau pillé au palais d'Été en 1860 a été offert à la reine Victoria ?", "options": ["Un trône de jade", "Un dragon en or", "Un petit chien pékinois", "Un vase de mille ans"], "correct": 2, "level": "impossible", "explain": "Le pékinois, petit chien au visage plat, était longtemps réservé à la cour impériale chinoise. Après le pillage du palais d'Été en 1860, des soldats britanniques en ont ramené plusieurs. L'un d'eux a été offert à la reine Victoria et a reçu un nom peu discret : **Looty**, « le butin ». **À retenir :** même un chien de palais a pu devenir un trophée de guerre."},
        {"q": "Quel officier français a combattu aux côtés des derniers partisans du shogun ?", "options": ["Philippe Pétain", "Hubert Lyautey", "Joseph Gallieni", "Jules Brunet"], "correct": 3, "level": "impossible", "explain": "**Jules Brunet**, officier français envoyé former l'armée du shogun, a refusé de rentrer en 1868 quand le régime est tombé. Il a démissionné et combattu à ses côtés contre l'empereur. Son histoire a inspiré en partie le film Le Dernier Samouraï, avec Tom Cruise dans le rôle d'un Américain. **À retenir :** le héros du film ressemble bien plus à un Français qu'à un Américain."},
        {"q": "Qu'a d'unique Tsutomu Yamaguchi dans l'histoire du Japon ?", "options": ["Il a été officiellement reconnu survivant des deux bombes atomiques", "Il a été le dernier samouraï", "Il a fini la guerre en 1974", "Il a vécu sur une île déserte"], "correct": 0, "level": "impossible", "explain": "**Tsutomu Yamaguchi** était en voyage d'affaires à Hiroshima le 6 août 1945. Blessé et brûlé, il est rentré chez lui à Nagasaki, où il a repris le travail le jour de la seconde bombe. Il a survécu et a vécu jusqu'à 93 ans. **À retenir :** il est le seul reconnu officiellement par le Japon comme survivant des deux explosions."},
        {"q": "Quel surnom a reçu le shogun Tsunayoshi, qui protégeait certains animaux par la loi ?", "options": ["Le shogun des chats", "Le shogun des chiens", "Le shogun des carpes", "Le shogun des grues"], "correct": 1, "level": "impossible", "explain": "Le shogun Tokugawa Tsunayoshi, né l'année du Chien, a imposé à la fin du 17e siècle des lois protégeant les animaux, surtout les chiens. On l'a surnommé **le shogun des chiens**. Des chenils géants, accueillant jusqu'à des dizaines de milliers de chiens selon les récits, ont été construits près d'Edo, l'ancienne Tokyo. **À retenir :** Cannelle aurait été très bien traité sous ce shogun !"},
        {"q": "Quels oiseaux ont tenu tête à l'armée australienne en 1932 ?", "options": ["Des kookaburras", "Des cacatoès", "Des pélicans", "Des émeus"], "correct": 3, "level": "impossible", "explain": "En 1932, l'Australie a envoyé trois soldats et deux mitrailleuses contre **des émeus**, de grands oiseaux qui ravageaient les récoltes. Les oiseaux se dispersaient si vite que l'opération a tourné au ridicule. L'épisode est resté sous le nom de **guerre des Émeus**. **À retenir :** même des soldats équipés de mitrailleuses peuvent perdre la face devant des oiseaux."}
      ]
    }
  };

  // Animaux : l'ordre des réponses est mélangé une fois pour toutes, à partir du
  // texte de chaque question. Le mélange reste identique à chaque visite, ce qui
  // garde valides les réponses enregistrées et la correction de l'examen.
  MGZ_THEMES.animaux.questions.forEach(question => {
    let seed = 7;
    for (const ch of question.q) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const goodAnswer = question.options[question.correct];
    const options = question.options.slice();
    for (let i = options.length - 1; i > 0; i--) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const j = Math.floor(seed / 4294967296 * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    question.options = options;
    question.correct = options.indexOf(goodAnswer);
  });

  /* ============================================================
     1bis. CATÉGORIES DE QUESTIONS PAR THÈME (pour le récapitulatif
     de fin de thème). Pour l'instant, seul le thème "animaux" est
     catégorisé (voir le champ cat: sur chacune de ses questions) —
     les autres thèmes n'ont pas encore ce champ, le récapitulatif
     se contente alors de la liste des questions ratées, sans le
     détail par catégorie.
     ============================================================ */

  const MGZ_CATEGORY_LABELS = {
    animaux: {
      chihuahua: 'les chihuahuas et les chiens',
      ferme: 'les animaux de la ferme',
      securite: 'la sécurité face aux animaux',
      classiques: 'les grands classiques',
      surprenants: 'les faits les plus étonnants'
    }
  };

  // Une seule phrase composée, pas une fiche par catégorie : on mélange le
  // point le plus fort et le point le plus faible dans un même message,
  // comme le ferait vraiment Cannelle. Quatre cas de figure distincts :
  //   - quasi sans-faute : ton dédié, pas de contraste à chercher
  //   - un vrai point de rupture (une catégorie très en dessous des autres) :
  //     Cannelle rebondit dessus plus franchement
  //   - un écart normal entre le meilleur et le pire point : contraste léger
  //   - performance homogène, sans catégorie qui ressort : phrase "régulière"
  // Plusieurs formulations pour chaque rôle, tirées au hasard et recombinées
  // à chaque consultation, pour ne jamais dire deux fois la même chose.
  const MGZ_RECAP_OPENERS = {
    parfait: ["Alors là... sans-faute, ou presque ! Tu connais ce thème mieux que moi.", "Waouh. Littéralement aucune excuse à te trouver sur ce coup-là.", "C'est le genre de score qui me rendrait presque jalouse.", "Un parcours quasi parfait, rien à redire."],
    fort: ["Waouh, quel parcours !", "Un très bon parcours sur ce thème.", "Alors là, belle performance.", "Un joli score, tu peux être fière de toi."],
    moyen: ["Un parcours plutôt correct sur ce thème.", "Dans l'ensemble, un bon petit parcours.", "Un score honnête, ni raté ni exceptionnel.", "Un parcours dans la moyenne, sans plus."],
    faible: ["Ce thème t'a donné du fil à retordre.", "Ce n'était pas le thème le plus facile pour toi.", "Un parcours compliqué, on ne va pas se mentir.", "Ce thème t'a clairement mise en difficulté."]
  };
  const MGZ_RECAP_STRONG = {
    chihuahua: ["tu es clairement à l'aise sur les chihuahuas et les chiens", "rien à redire sur les chihuahuas et les chiens, ça c'est du solide", "les chihuahuas et les chiens, c'est visiblement ton terrain de jeu", "impossible de te piéger sur les chihuahuas et les chiens"],
    ferme: ["tu es clairement à l'aise sur les animaux de la ferme", "rien à redire sur les animaux de la ferme", "les animaux de la ferme, c'est visiblement ton terrain de jeu", "la basse-cour n'a plus aucun secret pour toi"],
    securite: ["tu es clairement à l'aise sur la sécurité face aux animaux", "rien à redire sur les bons réflexes à avoir face aux animaux", "la sécurité face aux animaux, c'est visiblement ton terrain de jeu", "tu saurais clairement quoi faire face à un animal dangereux"],
    classiques: ["tu es clairement à l'aise sur les grands classiques", "rien à redire sur les grands classiques, ça c'est du solide", "les grands classiques, c'est visiblement ton terrain de jeu", "les bases du règne animal, tu les as bien en tête"],
    surprenants: ["tu es clairement à l'aise sur les faits les plus étonnants", "rien à redire sur les faits les plus étonnants, ça c'est du solide", "les faits les plus étonnants, c'est visiblement ton terrain de jeu", "même les questions les plus corsées ne t'ont pas résisté"]
  };
  // Écart normal entre meilleur et pire point : contraste léger, sur le ton
  // de la remarque en passant.
  const MGZ_RECAP_WEAK = {
    chihuahua: ["même si les chihuahuas et les chiens t'ont donné plus de mal", "mais les chihuahuas et les chiens restent à travailler", "en revanche, les chihuahuas et les chiens t'ont un peu piégée"],
    ferme: ["même si les animaux de la ferme t'ont donné plus de mal", "mais les animaux de la ferme restent à travailler", "en revanche, les animaux de la ferme t'ont un peu piégée"],
    securite: ["même si la sécurité face aux animaux t'a donné plus de mal", "mais la sécurité face aux animaux reste à travailler", "en revanche, la sécurité face aux animaux t'a un peu piégée"],
    classiques: ["même si les grands classiques t'ont donné plus de mal", "mais les grands classiques restent à travailler", "en revanche, les grands classiques t'ont un peu piégée"],
    surprenants: ["même si les faits les plus étonnants t'ont donné plus de mal", "mais les faits les plus étonnants restent à travailler", "en revanche, les faits les plus étonnants t'ont un peu piégée"]
  };
  // Vrai point de rupture (une catégorie très en dessous des autres, ex.
  // moins de 30% de bonnes réponses) : Cannelle rebondit dessus plus
  // franchement, au lieu d'une simple remarque en passant.
  const MGZ_RECAP_WEAK_SEVERE = {
    chihuahua: ["mais les chihuahuas et les chiens t'ont clairement posé problème cette fois", "les chihuahuas et les chiens ont été ton vrai point faible sur ce thème", "il va falloir sérieusement revoir les chihuahuas et les chiens"],
    ferme: ["mais les animaux de la ferme t'ont clairement posé problème cette fois", "les animaux de la ferme ont été ton vrai point faible sur ce thème", "il va falloir sérieusement revoir les animaux de la ferme"],
    securite: ["mais la sécurité face aux animaux t'a clairement posé problème cette fois", "la sécurité face aux animaux a été ton vrai point faible sur ce thème", "il va falloir sérieusement revoir les bons réflexes face aux animaux"],
    classiques: ["mais les grands classiques t'ont clairement posé problème cette fois", "les grands classiques ont été ton vrai point faible sur ce thème", "il va falloir sérieusement revoir les bases du règne animal"],
    surprenants: ["mais les faits les plus étonnants t'ont clairement posé problème cette fois", "les faits les plus étonnants ont été ton vrai point faible sur ce thème", "il va falloir sérieusement revoir les questions les plus originales"]
  };
  // Performance homogène : aucune catégorie ne se détache vraiment, ni en
  // bien ni en mal.
  const MGZ_RECAP_STEADY = [
    "Un niveau assez régulier partout, sans vrai point faible qui ressort.",
    "Ni un domaine où tu excelles, ni un autre où tu coules, un ensemble équilibré.",
    "Tu es restée constante sur toutes les catégories, dans le bon sens du terme.",
    "Pas de vraie surprise catégorie par catégorie, un parcours homogène."
  ];
  const MGZ_RECAP_CLOSERS = ["Continue comme ça !", "Encore un petit effort et ce sera parfait.", "Pas mal du tout, dans l'ensemble.", "À toi de voir si tu veux retenter ta chance un jour !", "Ce n'est qu'un début, tu peux encore progresser."];

  function mgzPickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function mgzTierFor(rate) {
    if (rate >= 0.97) return 'parfait';
    if (rate >= 0.8) return 'fort';
    if (rate >= 0.5) return 'moyen';
    return 'faible';
  }


  const MGZ_DAILY_POOL = [
    { q: "Quelle est la monnaie utilisée au Japon ?", options: ["Le yuan", "Le won", "Le yen", "Le ringgit"], correct: 2,
      explain: "Le yen est la monnaie officielle du Japon depuis 1871, année où le pays a unifié son système monétaire sur le modèle occidental. Son symbole (¥) sert aussi pour le yuan chinois, et les deux noms ont la même origine : ils veulent dire « rond ». C'est pourquoi on confond souvent ces deux monnaies, pourtant bien distinctes." },
    { q: "Combien de temps la lumière du Soleil met-elle environ pour atteindre la Terre ?", options: ["8 secondes", "8 minutes", "8 heures", "8 jours"], correct: 1,
      explain: "La lumière du Soleil met environ 8 minutes et 20 secondes pour parcourir les 150 millions de kilomètres qui nous séparent de notre étoile, même si elle voyage à la vitesse impressionnante de 300 000 km par seconde. Concrètement, cela veut dire que si le Soleil s'éteignait subitement, on continuerait de le voir briller pendant plus de 8 minutes avant de s'en rendre compte." },
    { q: "Qui a peint La Joconde ?", options: ["Michel-Ange", "Léonard de Vinci", "Raphaël", "Botticelli"], correct: 1,
      explain: "Léonard de Vinci a peint La Joconde au début du 16e siècle, et l'aurait gardée avec lui presque jusqu'à sa mort, la retouchant sans doute pendant plus d'une décennie. Aujourd'hui exposée au musée du Louvre à Paris, derrière une vitre blindée, elle reste l'une des œuvres d'art les plus visitées et les plus reproduites au monde." },
    { q: "En quelle année le mur de Berlin est-il tombé ?", options: ["1979", "1989", "1991", "1999"], correct: 1,
      explain: "Le mur de Berlin, qui séparait la ville en deux depuis 1961, est tombé le 9 novembre 1989, à la suite d'une série d'événements précipités par une annonce gouvernementale mal formulée qui a poussé des milliers de Berlinois à se masser aux points de passage. Sa chute est devenue le symbole de la fin de la Guerre froide et a ouvert la voie à la réunification allemande, officialisée moins d'un an plus tard." },
    { q: "Quel est l'élément chimique le plus abondant dans l'univers ?", options: ["L'oxygène", "L'hélium", "L'hydrogène", "Le carbone"], correct: 2,
      explain: "L'hydrogène représente environ 75% de la masse de la matière ordinaire de l'univers, et environ 9 atomes sur 10, ce qui en fait de très loin l'élément le plus abondant. C'est aussi le combustible principal des étoiles, dont le Soleil, qui fusionnent en permanence des atomes d'hydrogène pour produire de l'hélium, une réaction qui libère l'énergie qui nous éclaire et nous réchauffe." },
    { q: "Quelle est la langue la plus parlée au monde en nombre de locuteurs natifs ?", options: ["L'anglais", "L'espagnol", "Le mandarin", "L'hindi"], correct: 2,
      explain: "Le mandarin, avec plus de 900 millions de locuteurs natifs, devance largement l'espagnol et l'anglais sur ce critère précis, en grande partie grâce à la population immense de la Chine. Si l'on compte en revanche tous les locuteurs (natifs et non natifs confondus), l'anglais reprend largement la première place grâce à son statut de langue internationale des affaires, des sciences et d'Internet." },
    { q: "Quel organe humain produit l'insuline ?", options: ["Le foie", "Le pancréas", "Les reins", "La rate"], correct: 1,
      explain: "L'insuline est produite par de petits groupes de cellules du pancréas, appelées îlots de Langerhans, qui la libèrent directement dans le sang pour réguler le taux de sucre (glucose) dans l'organisme. Sa découverte en 1921 à Toronto, au Canada, par Frederick Banting et Charles Best, aidés de John Macleod et James Collip, a transformé la vie de millions de personnes à travers le monde, en rendant enfin possible le traitement du diabète."},
    { q: "Quelle planète du système solaire est surnommée la « planète rouge » ?", options: ["Vénus", "Jupiter", "Mars", "Mercure"], correct: 2,
      explain: "Mars doit sa couleur rougeâtre caractéristique à la présence d'oxyde de fer, autrement dit de la rouille, en grande quantité à sa surface. C'est aussi l'une des planètes les plus étudiées du système solaire, avec deux rovers encore actifs à sa surface, Curiosity et Perseverance, qui cherchent à savoir si la vie y a été possible." },
    { q: "Quel pays a inventé le jeu d'échecs, selon l'hypothèse la plus largement admise ?", options: ["La Chine", "L'Inde", "La Perse", "L'Égypte"], correct: 1,
      explain: "Les échecs seraient nés en Inde autour du 6e siècle, sous une forme ancienne appelée « chaturanga », avant de se répandre en Perse puis dans le monde arabo-musulman, qui l'a ensuite fait connaître à l'Europe médiévale. L'expression « échec et mat » vient d'ailleurs du perse « shah mat », que l'on traduit souvent par « le roi est impuissant »." },
    { q: "Combien de temps met la Terre à faire un tour complet sur elle-même ?", options: ["12 heures", "24 heures", "365 jours", "1 heure"], correct: 1,
      explain: "La Terre met environ 24 heures pour effectuer une rotation complète sur son axe, ce qui définit la durée d'une journée. Plus précisément, cette rotation dure 23 heures, 56 minutes et 4 secondes par rapport aux étoiles lointaines, un tout petit écart qui s'explique par le fait que la Terre tourne aussi autour du Soleil en même temps." },
    { q: "Quel est le plus grand désert chaud du monde ?", options: ["Le désert de Gobi", "Le Sahara", "Le désert du Kalahari", "Le désert d'Arabie"], correct: 1,
      explain: "Le Sahara, en Afrique du Nord, s'étend sur environ 9 millions de km², une surface presque aussi vaste que les États-Unis, ce qui en fait le plus grand désert chaud du monde. Si l'on compte aussi les déserts froids, l'Antarctique le dépasse largement en superficie, puisqu'un désert se définit avant tout par son manque de précipitations, pas par sa température." },
    { q: "Quel est le plus grand organe du corps humain ?", options: ["Le foie", "Le cerveau", "La peau", "Le cœur"], correct: 2,
      explain: "La peau est le plus grand organe du corps humain, recouvrant en moyenne près de 2 m² chez un adulte et représentant environ 15% de son poids total. Elle joue un rôle essentiel de barrière protectrice contre les infections, régule la température corporelle, et permet aussi de ressentir le toucher grâce à des millions de récepteurs nerveux." },
    { q: "Quel compositeur allemand a continué à composer après être devenu presque totalement sourd ?", options: ["Mozart", "Bach", "Beethoven", "Brahms"], correct: 2,
      explain: "Ludwig van Beethoven a commencé à perdre l'audition dès la vingtaine, et composait déjà certaines de ses œuvres les plus célèbres, dont sa 9e symphonie, alors qu'il était presque complètement sourd. Selon une anecdote célèbre, il aurait serré entre ses dents une tige posée sur le piano pour en ressentir les vibrations." },
    { q: "Quel est le pays d'origine du café, selon la légende la plus connue sur sa découverte ?", options: ["Le Brésil", "La Colombie", "L'Éthiopie", "Le Yémen"], correct: 2,
      explain: "Selon la légende la plus répandue, le café aurait été découvert en Éthiopie par un berger nommé Kaldi, qui aurait remarqué que ses chèvres devenaient particulièrement énergiques après avoir mangé les baies d'un certain arbuste. De l'Éthiopie, la culture du café se serait ensuite répandue vers la péninsule arabique, notamment le Yémen, avant de conquérir le reste du monde." },
    { q: "Quel est le plus long fleuve du monde ?", options: ["L'Amazone", "Le Nil", "Le Mississippi", "Le Yangtsé"], correct: 1,
      explain: "Le Nil, en Afrique, est traditionnellement considéré comme le plus long fleuve du monde avec environ 6 650 km, bien qu'une étude brésilienne de 2007, jamais publiée, affirme que l'Amazone serait en réalité plus long, selon le point de départ et d'arrivée choisis. Le débat scientifique reste ouvert, mais le Nil garde encore aujourd'hui le titre dans la plupart des références." },
    { q: "Combien d'os compte le squelette d'un adulte humain, environ ?", options: ["106", "156", "206", "256"], correct: 2,
      explain: "Un adulte humain possède environ 206 os, un nombre inférieur à celui d'un nouveau-né (environ 270 à 300), car plusieurs os se soudent entre eux au cours de la croissance, notamment au niveau du crâne et de la colonne vertébrale. Les mains, à elles seules, contiennent plus d'un quart de tous les os du corps, avec 27 os chacune." },
    { q: "Quel est le nom du premier homme à avoir marché sur la Lune ?", options: ["Buzz Aldrin", "Youri Gagarine", "Neil Armstrong", "John Glenn"], correct: 2,
      explain: "Neil Armstrong a été le premier être humain à poser le pied sur la Lune, dans la nuit du 20 au 21 juillet 1969, lors de la mission Apollo 11, prononçant sa célèbre phrase sur « un petit pas pour l'homme, un grand pas pour l'humanité ». Buzz Aldrin, son coéquipier, l'a suivi une vingtaine de minutes plus tard, devenant le deuxième homme à marcher sur notre satellite naturel." },
    { q: "Quel pays possède le plus grand nombre de fuseaux horaires officiels sur son territoire, y compris ses territoires d'outre-mer ?", options: ["La Russie", "Les États-Unis", "La France", "Le Royaume-Uni"], correct: 2,
      explain: "Grâce à ses nombreux territoires d'outre-mer répartis sur toute la planète (de la Polynésie française à La Réunion en passant par la Guadeloupe), la France couvre à elle seule 12 fuseaux horaires différents (13 pendant une partie de l'année), un record mondial toutes catégories confondues. La Russie, souvent citée en premier réflexe, n'en compte en réalité que 11." },
    { q: "Quel écrivain français est l'auteur des Misérables et de Notre-Dame de Paris ?", options: ["Émile Zola", "Victor Hugo", "Gustave Flaubert", "Alexandre Dumas"], correct: 1,
      explain: "Victor Hugo, l'une des plus grandes figures de la littérature française du 19e siècle, est l'auteur de ces deux romans devenus des classiques mondiaux, régulièrement adaptés au cinéma, en comédie musicale ou en dessin animé. Engagé en politique, il a aussi passé près de 20 ans en exil, de 1851 à 1870, à cause de son opposition à Napoléon III." },
    { q: "Quel est le plus petit pays du monde par sa superficie ?", options: ["Monaco", "Le Vatican", "Saint-Marin", "Nauru"], correct: 1,
      explain: "L'État de la Cité du Vatican, enclavé au cœur de Rome, ne couvre qu'environ 0,44 km², ce qui en fait le plus petit État souverain du monde, largement devant Monaco qui arrive en deuxième position. Malgré sa taille minuscule, il dispose de son propre gouvernement, de ses propres pièces en euros, de son drapeau et même de sa petite gare ferroviaire."},
    { q: "Quelle est la plus grande planète du système solaire ?", options: ["Neptune", "Jupiter", "Uranus", "Saturne"], correct: 1,
      explain: "Jupiter est si grande que toutes les autres planètes du système solaire pourraient tenir à l'intérieur, et il faudrait environ 1 300 Terres pour remplir son volume. Sa célèbre Grande Tache rouge est une tempête géante, observée depuis plus de 150 ans et plus large que notre planète. Elle tourne aussi très vite : une journée sur Jupiter dure moins de 10 heures." },
    { q: "Quelle planète est célèbre pour ses grands anneaux visibles au télescope ?", options: ["Saturne", "Mercure", "Vénus", "Mars"], correct: 0,
      explain: "Les anneaux de Saturne sont faits de milliards de morceaux de glace et de roche, allant du grain de poussière au bloc de la taille d'une maison, et même, pour quelques-uns, d'une montagne. Malgré leur immense largeur, ils sont étonnamment fins : leur épaisseur ne dépasse souvent pas quelques dizaines de mètres. Ils ont été observés pour la première fois par Galilée en 1610, qui n'a pas compris ce qu'il voyait." },
    { q: "Comment s'appelle notre galaxie ?", options: ["Orion", "La Grande Ourse", "La Voie lactée", "Andromède"], correct: 2,
      explain: "La Voie lactée contient plus de 100 milliards d'étoiles, et notre Soleil n'est que l'une d'entre elles, située loin de son centre. Son nom vient de la mythologie grecque, qui voyait dans cette bande blanche du ciel une traînée de lait de la déesse Héra. Elle est si vaste que la lumière met environ 100 000 ans à la traverser." },
    { q: "Qui a été le premier être humain à aller dans l'espace, en 1961 ?", options: ["Neil Armstrong", "Buzz Aldrin", "Thomas Pesquet", "Youri Gagarine"], correct: 3,
      explain: "Le 12 avril 1961, le Soviétique Youri Gagarine a fait le tour de la Terre en 108 minutes à bord de Vostok 1. Cet exploit a fait de lui un héros mondial, et il a inspiré aux États-Unis la volonté d'envoyer un homme sur la Lune avant les Soviétiques. Revenu sur Terre, il est devenu l'un des hommes les plus célèbres de son époque, avant de mourir dans un accident d'avion en 1968." },
    { q: "Quel animal a été le premier à tourner autour de la Terre, en 1957 ?", options: ["Une chienne", "Une souris", "Une chatte", "Un singe"], correct: 0,
      explain: "En novembre 1957, la chienne soviétique Laïka a été envoyée en orbite à bord de Spoutnik 2. C'était une chienne errante de Moscou, choisie pour sa résistance. Le voyage était sans retour, et elle n'a survécu que quelques heures, ce qui a longtemps suscité une grande émotion. Une statue lui a été dédiée à Moscou en 2008, près d'un centre de recherche." },
    { q: "Combien de planètes compte notre système solaire ?", options: ["7", "8", "9", "12"], correct: 1,
      explain: "Notre système solaire compte 8 planètes depuis 2006, année où Pluton a été reclassée comme « planète naine » par l'Union astronomique internationale. Cette décision a surpris le grand public, mais la découverte d'autres corps comparables imposait de mieux définir ce qu'est une planète. Pluton, découverte en 1930, est plus petite que notre Lune." },
    { q: "Quel métal est liquide à température ambiante ?", options: ["Le plomb", "L'étain", "L'aluminium", "Le mercure"], correct: 3,
      explain: "Le mercure fond à environ -39 °C, ce qui lui permet de rester liquide à température ambiante. Il a longtemps été utilisé dans les thermomètres, avant d'être interdit à cause de sa toxicité. Les anciens l'appelaient « vif-argent », c'est-à-dire « argent vivant ». Il doit son nom à la planète Mercure, l'astre le plus rapide, car les alchimistes associaient ce métal très mobile à cette planète." },
    { q: "Qui a découvert la pénicilline, le premier grand antibiotique ?", options: ["Robert Koch", "Louis Pasteur", "Alexander Fleming", "Edward Jenner"], correct: 2,
      explain: "En 1928, de retour de vacances, l'Écossais Alexander Fleming a remarqué qu'une moisissure avait tué les bactéries d'une boîte oubliée dans son laboratoire. Cette découverte accidentelle a mené à la pénicilline, qui a ensuite sauvé des millions de vies, et lui a valu un prix Nobel en 1945. Il a partagé son prix avec Howard Florey et Ernst Chain, qui ont réussi à la produire en grande quantité." },
    { q: "Quelle scientifique a reçu deux prix Nobel pour ses travaux sur la radioactivité et la chimie ?", options: ["Rosalind Franklin", "Lise Meitner", "Ada Lovelace", "Marie Curie"], correct: 3,
      explain: "Marie Curie, née en Pologne, a reçu le prix Nobel de physique en 1903 et celui de chimie en 1911, après avoir découvert le polonium et le radium. Elle reste la seule personne récompensée dans deux sciences différentes. Ses carnets sont encore si radioactifs qu'ils sont conservés dans des boîtes en plomb." },
    { q: "Quelle formule chimique désigne l'eau ?", options: ["CO2", "H2O", "O2", "NaCl"], correct: 1,
      explain: "La formule H2O signifie qu'une molécule d'eau contient deux atomes d'hydrogène et un atome d'oxygène. Cette molécule toute simple recouvre environ 70 % de la surface de la Terre, et elle a une particularité rare : sous forme solide, la glace flotte sur sa forme liquide. Le corps humain lui-même est composé d'environ 60 % d'eau." },
    { q: "À quelle température l'eau bout-elle au niveau de la mer ?", options: ["50 °C", "80 °C", "100 °C", "150 °C"], correct: 2,
      explain: "Au niveau de la mer, l'eau bout à 100 °C, une valeur qui a servi de référence à l'échelle Celsius. Mais ce chiffre dépend de la pression de l'air : en montagne, l'eau bout plus tôt, ce qui explique que les pâtes y cuisent moins bien. Au sommet de l'Everest, elle bout à environ 70 °C seulement." },
    { q: "Pourquoi voit-on l'éclair avant d'entendre le tonnerre ?", options: ["La lumière va bien plus vite que le son", "L'oreille réagit lentement", "Le vent retient le son", "Le tonnerre part plus tard"], correct: 0,
      explain: "La lumière voyage à environ 300 000 km par seconde, alors que le son ne parcourt que 340 mètres par seconde dans l'air. Il existe même une astuce : en comptant les secondes entre l'éclair et le tonnerre, puis en divisant par trois, on obtient à peu près la distance de l'orage en kilomètres. Le tonnerre lui-même est le bruit de l'air brutalement chauffé par la foudre." },
    { q: "Quel gaz les plantes absorbent-elles pour vivre ?", options: ["Le dioxyde de carbone", "L'azote", "L'hélium", "L'hydrogène"], correct: 0,
      explain: "Grâce à la photosynthèse, les plantes utilisent la lumière du soleil pour transformer le dioxyde de carbone et l'eau en sucres, et elles rejettent de l'oxygène. Sans ce processus, l'air que nous respirons n'aurait jamais contenu autant d'oxygène, et la vie animale n'aurait pas pu se développer ainsi." },
    { q: "Quel physicien est célèbre pour sa formule E = mc² ?", options: ["Galilée", "Isaac Newton", "Albert Einstein", "Stephen Hawking"], correct: 2,
      explain: "Albert Einstein a publié cette idée en 1905, à seulement 26 ans, alors qu'il travaillait dans un bureau de brevets à Berne. Elle montre que la masse et l'énergie sont deux formes d'une même réalité. Contrairement à une légende, il était très bon en mathématiques à l'école. Il a reçu le prix Nobel de physique en 1921, mais pour une autre découverte, sur la lumière." },
    { q: "Quelle force Newton aurait-il comprise en voyant tomber une pomme ?", options: ["La friction", "L'électricité", "Le magnétisme", "La gravitation"], correct: 3,
      explain: "Selon le récit qu'il a lui-même raconté, Isaac Newton aurait eu l'idée de la gravitation en voyant une pomme tomber. Il aurait compris que la force qui attire le fruit vers le sol est la même qui maintient la Lune autour de la Terre. La pomme ne lui serait toutefois pas tombée sur la tête. Il a aussi étudié la lumière et montré que le blanc contient toutes les couleurs de l'arc-en-ciel." },
    { q: "Quel est l'os le plus long du corps humain ?", options: ["Le radius", "Le fémur", "Le tibia", "L'humérus"], correct: 1,
      explain: "Le fémur, l'os de la cuisse, est le plus long du corps humain, et l'un des plus solides. Il représente environ un quart de la taille d'un adulte, et il peut supporter des charges énormes. C'est d'ailleurs à partir de sa longueur que les archéologues estiment la taille d'un squelette." },
    { q: "Combien de dents compte normalement un adulte, dents de sagesse comprises ?", options: ["20", "28", "32", "40"], correct: 2,
      explain: "Un adulte possède normalement 32 dents, dont 4 dents de sagesse, qui apparaissent souvent entre 17 et 25 ans. Elles sont parfois absentes ou retirées, car la mâchoire humaine a rétréci au fil de l'évolution. Un enfant n'en a que 20, appelées dents de lait. Les dents sont recouvertes d'émail, la substance la plus dure du corps humain." },
    { q: "Quels organes filtrent le sang pour produire l'urine ?", options: ["Les reins", "Les intestins", "Les poumons", "La rate"], correct: 0,
      explain: "Les reins filtrent plus de 140 litres de liquide chaque jour, et n'en éliminent qu'un à deux litres sous forme d'urine. Tout le reste est réabsorbé. On peut vivre normalement avec un seul rein, ce qui rend possible le don d'organe de son vivant." },
    { q: "Quel organe envoie le sang dans tout le corps ?", options: ["Le pancréas", "Le foie", "L'estomac", "Le cœur"], correct: 3,
      explain: "Le cœur est un muscle à peine plus gros qu'un poing qui bat environ 100 000 fois par jour, sans jamais s'arrêter. Au cours d'une vie, il peut battre plus de 2 milliards de fois. Il possède son propre système électrique, ce qui lui permet de battre même séparé du cerveau, pendant un court moment. Chez l'adulte, il pompe environ 5 litres de sang par minute au repos." },
    { q: "Où se trouve le plus petit os du corps humain ?", options: ["Dans le nez", "Dans l'oreille", "Dans le poignet", "Dans l'orteil"], correct: 1,
      explain: "L'étrier, situé dans l'oreille moyenne, ne mesure que 3 mm environ, ce qui en fait le plus petit os du corps humain. Avec le marteau et l'enclume, il transmet les vibrations du son vers l'oreille interne. Son nom vient de sa forme, semblable à un étrier de cheval. Ces trois osselets sont déjà à leur taille adulte à la naissance." },
    { q: "Quel inventeur est associé à la naissance du téléphone, en 1876 ?", options: ["Nikola Tesla", "Guglielmo Marconi", "Graham Bell", "Thomas Edison"], correct: 2,
      explain: "Graham Bell a déposé son brevet du téléphone en 1876, le même jour qu'un concurrent, Elisha Gray, sans qu'on sache avec certitude qui est arrivé le premier, ce qui a nourri de longues disputes. Sa première phrase au téléphone a été une demande adressée à son assistant : « Monsieur Watson, venez ici, je veux vous voir. » Bell, professeur auprès d'élèves sourds, a toujours porté un grand intérêt à la voix et à l'audition." },
    { q: "Qui a mis au point l'imprimerie à caractères mobiles en Europe, au 15e siècle ?", options: ["Gutenberg", "Galilée", "Léonard de Vinci", "Martin Luther"], correct: 0,
      explain: "Vers 1450 à Mayence, Johannes Gutenberg a mis au point l'imprimerie à caractères mobiles, qui a permis de produire des livres bien plus vite. Sa célèbre Bible a été l'un de ses premiers grands ouvrages. Des systèmes comparables existaient déjà en Asie, mais cette invention a transformé l'Europe. Son invention a fait chuter le prix des livres et a favorisé la diffusion des idées, jusqu'à la Réforme." },
    { q: "Quel inventeur américain est célèbre pour l'ampoule électrique ?", options: ["Henry Ford", "Benjamin Franklin", "Alexander Bell", "Thomas Edison"], correct: 3,
      explain: "Thomas Edison n'a pas inventé la première lampe électrique, mais il a mis au point en 1879 une ampoule assez durable et fiable pour être vendue. Il a déposé plus de 1 000 brevets dans sa vie. On lui attribue souvent l'idée que le génie est surtout une affaire de travail. Son laboratoire de Menlo Park, dans le New Jersey, lui a valu le surnom de « sorcier de Menlo Park »." },
    { q: "Quelle entreprise a lancé le premier iPhone, en 2007 ?", options: ["Microsoft", "Apple", "Nokia", "Samsung"], correct: 1,
      explain: "Le 9 janvier 2007, Steve Jobs a présenté le premier iPhone comme un appareil réunissant trois produits : un téléphone, un baladeur et un outil Internet. Son grand écran tactile sans clavier a surpris les concurrents, et il a transformé la façon dont le monde utilise le téléphone." },
    { q: "Qui a peint La Nuit étoilée ?", options: ["Paul Gauguin", "Vincent van Gogh", "Claude Monet", "Paul Cézanne"], correct: 1,
      explain: "Vincent van Gogh a peint La Nuit étoilée en 1889, alors qu'il séjournait dans un asile à Saint-Rémy-de-Provence. Il s'est inspiré de la vue depuis sa chambre. Il est mort un an plus tard, sans avoir connu le succès, et ce tableau est aujourd'hui l'un des plus célèbres du monde." },
    { q: "Quel peintre espagnol a peint Guernica ?", options: ["Francisco de Goya", "Joan Miró", "Salvador Dalí", "Pablo Picasso"], correct: 3,
      explain: "Pablo Picasso a peint Guernica en 1937, après le bombardement de cette ville basque pendant la guerre civile espagnole. Il a refusé que l'immense toile rejoigne l'Espagne tant que le pays ne serait pas libre. Elle n'y est donc arrivée qu'en 1981, après la fin de la dictature de Franco. Selon une anecdote célèbre, un officier allemand lui aurait demandé s'il avait fait cela, et il aurait répondu : « Non, c'est vous. »" },
    { q: "Qui a peint le plafond de la chapelle Sixtine ?", options: ["Le Caravage", "Léonard de Vinci", "Michel-Ange", "Raphaël"], correct: 2,
      explain: "Michel-Ange a peint le plafond de la chapelle Sixtine entre 1508 et 1512, à la demande du pape Jules II. Il préférait pourtant la sculpture à la peinture. Contrairement à la légende, il ne travaillait pas allongé, mais debout sur un échafaudage, la tête renversée en arrière. Plus de 300 personnages y sont représentés, dont la célèbre scène où Dieu tend le doigt vers Adam." },
    { q: "Quel peintre impressionniste est célèbre pour ses Nymphéas ?", options: ["Claude Monet", "Auguste Renoir", "Edgar Degas", "Édouard Manet"], correct: 0,
      explain: "Claude Monet a peint entre 250 et 300 toiles de Nymphéas, inspirées du bassin qu'il avait fait créer dans son jardin de Giverny. Il a continué à peindre malgré une cataracte qui troublait sa vision des couleurs. Ses plus grandes compositions sont exposées au musée de l'Orangerie, à Paris. Le lendemain de l'armistice de 1918, il a proposé d'offrir des panneaux à l'État, un don devenu ensuite bien plus important." },
    { q: "Quel sculpteur français a créé Le Penseur ?", options: ["Aristide Maillol", "Auguste Rodin", "Bartholdi", "Camille Claudel"], correct: 1,
      explain: "Auguste Rodin a créé Le Penseur vers 1880 pour une œuvre plus vaste, La Porte de l'Enfer, inspirée de Dante. Appelée d'abord « Le Poète », la statue pourrait représenter Dante lui-même, mais les spécialistes en discutent. Elle est devenue l'une des sculptures les plus connues au monde, et il en existe plusieurs exemplaires en bronze. Rodin a eu pour élève et compagne la sculptrice Camille Claudel." },
    { q: "Quelle artiste mexicaine est célèbre pour ses autoportraits ?", options: ["Frida Kahlo", "Camille Claudel", "Tamara de Lempicka", "Georgia O'Keeffe"], correct: 0,
      explain: "Frida Kahlo a été gravement blessée à 18 ans dans un accident de bus, et elle a commencé à peindre pendant sa longue convalescence, grâce à un miroir fixé au-dessus de son lit. Une grande partie de ses œuvres sont des autoportraits, où elle exprime sa douleur et son identité mexicaine. Elle a été mariée au célèbre peintre Diego Rivera, et sa maison familiale de Mexico, la Casa Azul, est devenue un musée." },
    { q: "Qui a écrit Le Petit Prince ?", options: ["Marcel Pagnol", "Jules Verne", "Antoine de Saint-Exupéry", "Albert Camus"], correct: 2,
      explain: "Antoine de Saint-Exupéry, écrivain et pilote, a publié Le Petit Prince en 1943, depuis New York, où il s'était exilé pendant la guerre. Il a lui-même dessiné ses illustrations. L'année suivante, il a disparu en mer lors d'une mission aérienne. Le livre est l'un des plus traduits au monde. Il a été traduit dans plus de 380 langues et dialectes, et sa citation sur l'essentiel invisible pour les yeux est célèbre." },
    { q: "Qui a écrit Germinal et L'Assommoir ?", options: ["Guy de Maupassant", "Gustave Flaubert", "Honoré de Balzac", "Émile Zola"], correct: 3,
      explain: "Émile Zola a écrit Germinal et L'Assommoir dans sa grande série des Rougon-Macquart, qui suit une famille sur 20 romans. Pour Germinal, il est allé observer les mines du Nord. Il est aussi célèbre pour « J'accuse… ! », son article de 1898 en faveur du capitaine Dreyfus. Zola est aujourd'hui enterré au Panthéon, à Paris." },
    { q: "Comment s'appelle le fidèle ami de Sherlock Holmes ?", options: ["Le docteur Jekyll", "Le docteur Watson", "Le capitaine Hastings", "Arsène Lupin"], correct: 1,
      explain: "Le docteur John Watson, ancien médecin militaire, est le narrateur de presque toutes les aventures de Sherlock Holmes écrites par Arthur Conan Doyle. Curieusement, la célèbre réplique « Élémentaire, mon cher Watson » n'apparaît pas telle quelle dans les romans. Elle a été popularisée par la suite. Un musée Sherlock Holmes s'est installé dans Baker Street, à Londres, et a reçu le numéro 221B, même s'il se trouve en réalité vers le n° 239." },
    { q: "Qui a écrit Les Trois Mousquetaires ?", options: ["Stendhal", "Jules Verne", "Victor Hugo", "Alexandre Dumas"], correct: 3,
      explain: "Alexandre Dumas a publié Les Trois Mousquetaires en 1844, sous forme de feuilleton dans un journal. Le titre est trompeur, car le héros d'Artagnan rejoint Athos, Porthos et Aramis, ce qui fait quatre personnages principaux. Avec son collaborateur Auguste Maquet, Dumas s'est inspiré de faux mémoires d'un vrai d'Artagnan, mousquetaire de Louis XIV. Dumas était le petit-fils d'une esclave de Saint-Domingue, et il repose au Panthéon depuis 2002." },
    { q: "Dans quelle maison de Poudlard Harry Potter est-il envoyé ?", options: ["Serpentard", "Serdaigle", "Gryffondor", "Poufsouffle"], correct: 2,
      explain: "Harry Potter rejoint Gryffondor, la maison des courageux, après avoir demandé au Choixpeau de ne pas l'envoyer à Serpentard. J.K. Rowling a raconté qu'elle avait eu l'idée de l'histoire dans un train, en 1990. Le premier livre avait pourtant été refusé par plusieurs éditeurs. La saga a depuis été vendue à plus de 500 millions d'exemplaires." },
    { q: "En combien de jours Phileas Fogg parie-t-il de faire le tour du monde ?", options: ["40", "80", "100", "365"], correct: 1,
      explain: "Dans Le Tour du monde en quatre-vingts jours, publié par Jules Verne en 1872, Phileas Fogg gagne son pari grâce à un détail : en voyageant vers l'est, il a gagné un jour sans le savoir. En 1889-1890, la journaliste américaine Nellie Bly a réalisé ce tour en seulement 72 jours. Verne a aussi écrit Vingt Mille Lieues sous les mers et De la Terre à la Lune, en imaginant bien des inventions à venir." },
    { q: "Qui a écrit Roméo et Juliette ?", options: ["William Shakespeare", "Molière", "Dante", "Goethe"], correct: 0,
      explain: "William Shakespeare a écrit Roméo et Juliette vers 1595, une histoire d'amour impossible entre deux familles ennemies de Vérone. La ville italienne accueille encore aujourd'hui des milliers de lettres adressées à Juliette, et des bénévoles y répondent. Il a aussi écrit Hamlet et Macbeth. Il aurait popularisé de nombreux mots et expressions de l'anglais moderne." },
    { q: "Quel auteur français a écrit L'Avare et Le Malade imaginaire ?", options: ["La Fontaine", "Corneille", "Molière", "Racine"], correct: 2,
      explain: "Molière, de son vrai nom Jean-Baptiste Poquelin, était à la fois auteur, acteur et chef de troupe. Il a pris un malaise en jouant Le Malade imaginaire en 1673 et il est mort quelques heures plus tard. Le français est d'ailleurs surnommé « la langue de Molière »." },
    { q: "Quel groupe a chanté Bohemian Rhapsody ?", options: ["Pink Floyd", "The Rolling Stones", "The Beatles", "Queen"], correct: 3,
      explain: "Bohemian Rhapsody, sortie en 1975 et écrite par Freddie Mercury, dure près de 6 minutes et mêle ballade, opéra et rock. Sa maison de disques la trouvait trop longue pour la radio. C'est pourtant devenu l'un des titres les plus célèbres du groupe, et la bande-son d'un film à succès en 2018. Freddie Mercury est mort en 1991, et la chanson est redevenue numéro un au Royaume-Uni." },
    { q: "De quelle ville anglaise viennent les Beatles ?", options: ["Liverpool", "Londres", "Birmingham", "Manchester"], correct: 0,
      explain: "Les Beatles se sont formés à Liverpool à la fin des années 1950, autour de John Lennon, Paul McCartney, George Harrison et, plus tard, Ringo Starr. Avant la gloire, ils ont joué des centaines de concerts dans des clubs de Hambourg, en Allemagne, ce qui a forgé leur son. Après avoir arrêté les concerts en 1966, ils ont joué une dernière fois en public en 1969, sur le toit de leur société Apple, à Londres." },
    { q: "Quel artiste est surnommé le « roi de la pop » ?", options: ["Michael Jackson", "Freddie Mercury", "Elvis Presley", "Prince"], correct: 0,
      explain: "Michael Jackson a commencé enfant, avec ses frères dans les Jackson Five. Son album Thriller, sorti en 1982, est souvent cité comme l'album le plus vendu de l'histoire. Il a rendu célèbre le moonwalk, ce pas de danse où l'on semble marcher en avant tout en reculant." },
    { q: "Combien de cordes compte une guitare classique ?", options: ["4", "5", "6", "8"], correct: 2,
      explain: "La guitare classique possède 6 cordes, accordées de la plus grave à la plus aiguë : mi, la, ré, sol, si, mi. Ses cordes aiguës sont souvent en nylon, alors que la guitare folk utilise des cordes métalliques. La basse électrique, elle, n'en compte généralement que 4." },
    { q: "Quelle chanteuse française a interprété La Vie en rose ?", options: ["Dalida", "Mireille Mathieu", "Barbara", "Édith Piaf"], correct: 3,
      explain: "Édith Piaf a écrit les paroles de La Vie en rose en 1945, et elle en a fait l'une des chansons françaises les plus connues au monde. Surnommée « la Môme Piaf » à ses débuts, en raison de sa petite taille, elle a commencé par chanter dans les rues de Paris. Sa chanson Non, je ne regrette rien, sortie en 1960, est aussi restée mythique." },
    { q: "Dans quel film Disney suit-on le lionceau Simba ?", options: ["Tarzan", "Le Roi Lion", "Le Livre de la jungle", "Bambi"], correct: 1,
      explain: "Le Roi Lion, sorti en 1994, raconte l'histoire de Simba, un lionceau qui doit reprendre sa place de roi après la mort de son père, Mufasa. Le film s'inspire en partie de Hamlet de Shakespeare, et ses personnages portent souvent des noms swahilis : « simba » signifie d'ailleurs « lion ». Elton John en a composé les chansons avec le parolier Tim Rice, dont L'Histoire de la vie." },
    { q: "Quel acteur joue Jack Sparrow dans Pirates des Caraïbes ?", options: ["Leonardo DiCaprio", "Orlando Bloom", "Johnny Depp", "Brad Pitt"], correct: 2,
      explain: "Johnny Depp a créé un personnage inattendu pour Pirates des Caraïbes, en s'inspirant notamment de Keith Richards, le guitariste des Rolling Stones. Les dirigeants de Disney s'inquiétaient de son jeu étrange. Son rôle lui a pourtant valu une nomination aux Oscars, et Richards est ensuite apparu dans la saga." },
    { q: "Qui a créé la saga Star Wars ?", options: ["James Cameron", "George Lucas", "Steven Spielberg", "Ridley Scott"], correct: 1,
      explain: "George Lucas a sorti le premier Star Wars en 1977, un pari qui inquiétait son studio, la Fox. Il a eu la bonne idée de garder les droits sur les produits dérivés, ce qui l'a rendu immensément riche. En 2012, il a vendu sa société à Disney pour environ 4 milliards de dollars." },
    { q: "Quel réalisateur a signé E.T. l'extra-terrestre et Les Dents de la mer ?", options: ["Tim Burton", "Martin Scorsese", "Quentin Tarantino", "Steven Spielberg"], correct: 3,
      explain: "Steven Spielberg a réalisé Les Dents de la mer en 1975, un film qui a inventé le « blockbuster » d'été, puis E.T. en 1982. Son requin mécanique tombait si souvent en panne qu'il a dû le montrer le moins possible, ce qui a rendu le film encore plus effrayant. Il a aussi réalisé Jurassic Park, La Liste de Schindler et Indiana Jones." },
    { q: "Quels frères français sont considérés comme les inventeurs du cinéma ?", options: ["Les frères Lumière", "Les frères Montgolfier", "Les frères Grimm", "Les frères Wright"], correct: 0,
      explain: "Auguste et Louis Lumière ont mis au point le Cinématographe, un appareil pour filmer et projeter des images. Leur première séance publique payante a eu lieu à Paris le 28 décembre 1895. Selon une légende tenace, le public aurait pris peur devant l'arrivée d'un train à l'écran. Ils ont aussi mis au point un procédé de photographie en couleurs, l'autochrome." },
    { q: "Quelle est la distance d'un marathon, arrondie ?", options: ["21 km", "30 km", "42 km", "60 km"], correct: 2,
      explain: "La distance officielle du marathon est de 42,195 km, fixée d'après le parcours des Jeux de Londres de 1908. L'épreuve rappelle la légende d'un messager grec, Philippidès, qui aurait couru de Marathon à Athènes pour annoncer une victoire, avant de mourir d'épuisement." },
    { q: "Combien d'anneaux compte le drapeau olympique ?", options: ["4", "5", "6", "7"], correct: 1,
      explain: "Les 5 anneaux olympiques ont été dessinés en 1913 par le baron Pierre de Coubertin, fondateur des Jeux modernes. Ils représentent les continents unis par l'olympisme. Contrairement à une idée répandue, aucune couleur n'est associée à un continent précis : les cinq couleurs et le fond blanc ont été choisis pour que chaque drapeau national de l'époque y retrouve au moins une des siennes." },
    { q: "Sur quelle surface joue-t-on à Roland-Garros ?", options: ["Le gazon", "Le béton", "La moquette", "La terre battue"], correct: 3,
      explain: "Roland-Garros se joue sur terre battue, faite d'une fine couche de brique pilée sur du calcaire. Cette surface ralentit la balle et rend les échanges plus longs. Le stade porte le nom d'un aviateur français, Roland Garros, premier à traverser la Méditerranée en avion, en 1913. C'est le seul des quatre tournois du Grand Chelem à se jouer sur cette surface." },
    { q: "De quelle couleur est le maillot du leader du Tour de France ?", options: ["Jaune", "Vert", "Blanc", "Rouge"], correct: 0,
      explain: "Le maillot jaune a été créé en 1919 pour distinguer le leader du Tour de France. Sa couleur rappellerait les pages du journal L'Auto, organisateur de la course. Il est encore aujourd'hui le plus prestigieux symbole du cyclisme, devant le maillot vert du meilleur sprinteur et le maillot à pois. Le coureur français Eugène Christophe a été officiellement le premier à le porter, sur le Tour de 1919." },
    { q: "Combien de joueurs chaque équipe de football aligne-t-elle sur le terrain ?", options: ["9", "10", "11", "12"], correct: 2,
      explain: "Une équipe de football aligne 11 joueurs sur le terrain, dont un gardien de but. Ce nombre est fixé depuis longtemps par les règles, et un match ne peut pas se jouer avec moins de 7 joueurs d'un côté. Le remplacement n'a été autorisé dans les grandes compétitions qu'au 20e siècle. En cas de carton rouge, l'équipe joue à 10 sans pouvoir remplacer le joueur exclu." },
    { q: "Quel astre a donné son nom au lundi ?", options: ["Vénus", "La Lune", "Le Soleil", "Mars"], correct: 1,
      explain: "Lundi vient du latin « Lunae dies », le jour de la Lune. Les autres jours suivent la même logique : mardi pour Mars, mercredi pour Mercure, jeudi pour Jupiter et vendredi pour Vénus. Le mot anglais « Monday » a le même sens, puisqu'il signifie « jour de la Lune ». Le samedi et le dimanche ont une autre origine, liée à la tradition religieuse." },
    { q: "Quel fruit est l'ingrédient principal du guacamole ?", options: ["L'avocat", "La mangue", "La goyave", "La papaye"], correct: 0,
      explain: "Le guacamole vient du Mexique, où les Aztèques préparaient déjà une sauce à base d'avocat. Son nom vient d'ailleurs de leur langue, le nahuatl. Beaucoup ignorent que l'avocat est bien un fruit : il contient un gros noyau et pousse sur un arbre, l'avocatier." },
    { q: "De quel pays vient la paella ?", options: ["Le Mexique", "Le Portugal", "L'Italie", "L'Espagne"], correct: 3,
      explain: "La paella vient de la région de Valence, en Espagne, où elle était préparée par les paysans avec du riz, du poulet, du lapin et des légumes. Son nom vient de la grande poêle dans laquelle elle cuit. La version aux fruits de mer est apparue plus tard, sur la côte. Les Valenciens tiennent à la recette d'origine, sans chorizo." },
    { q: "Qui transformait en pierre ceux qui croisaient son regard ?", options: ["Pandore", "Athéna", "Méduse", "Circé"], correct: 2,
      explain: "Méduse était une des trois Gorgones, dont les cheveux étaient des serpents. Celui qui croisait son regard était transformé en pierre. Le héros Persée a réussi à la vaincre en utilisant le reflet de son bouclier, pour ne pas la regarder directement, puis il lui a tranché la tête. Les méduses de la mer lui doivent leur nom, car leurs tentacules rappellent sa chevelure de serpents." },
    { q: "Qui est le roi des dieux dans la mythologie grecque ?", options: ["Hadès", "Zeus", "Poséidon", "Apollon"], correct: 1,
      explain: "Zeus, dieu du ciel et de la foudre, régnait sur les dieux de l'Olympe. Il avait renversé son père Cronos, qui dévorait ses enfants pour éviter d'être détrôné. Les Romains l'appelaient Jupiter, et c'est ce nom qui a été donné à la plus grande planète du système solaire. Il se transformait souvent pour séduire des mortelles, par exemple en cygne ou en taureau." },
    { q: "Où se trouvait le point faible d'Achille ?", options: ["Au genou", "Au cœur", "À l'épaule", "Au talon"], correct: 3,
      explain: "Selon la légende, Thétis a plongé son fils Achille dans le fleuve Styx pour le rendre invincible, en le tenant par le talon. Cette partie est donc restée vulnérable, et il en est mort, touché par une flèche pendant la guerre de Troie. L'expression « talon d'Achille » désigne aujourd'hui un point faible." },
    { q: "Combien de travaux Hercule a-t-il dû accomplir ?", options: ["3", "7", "12", "40"], correct: 2,
      explain: "Hercule, appelé Héraclès par les Grecs, a dû accomplir 12 travaux pour expier un crime commis dans un accès de folie. Il a notamment tué le lion de Némée, l'hydre de Lerne et nettoyé en un jour les écuries d'Augias. Ces exploits sont restés le symbole des tâches impossibles. Le mot « herculéen » désigne encore aujourd'hui un effort ou une force exceptionnelle." },
    { q: "Dans quoi les Grecs se sont-ils cachés pour entrer dans Troie ?", options: ["Un cheval de bois", "Une charrette", "Un navire", "Un tonneau"], correct: 0,
      explain: "Selon la légende, les Grecs ont fait semblant de partir après dix ans de siège, en laissant un immense cheval de bois devant Troie. Les Troyens l'ont fait entrer dans la ville, sans savoir que des soldats y étaient cachés. L'expression « cheval de Troie » désigne aussi aujourd'hui un logiciel malveillant caché dans un programme d'apparence inoffensive." },
    { q: "Comment les Romains appelaient-ils Poséidon, le dieu de la mer ?", options: ["Neptune", "Vulcain", "Jupiter", "Mars"], correct: 0,
      explain: "Les Romains ont rapproché leurs dieux de ceux des Grecs : Neptune, d'abord dieu de l'eau douce, a ainsi été assimilé à Poséidon et est devenu le dieu de la mer. Il est souvent représenté avec un trident. Son nom a été donné à la planète la plus éloignée du Soleil, dont la couleur bleue rappelle la mer. Il est aussi lié aux tremblements de terre et aux chevaux dans la mythologie grecque." },
    { q: "Pourquoi Icare est-il tombé ?", options: ["Une flèche l'a touché", "Zeus l'a foudroyé", "Une tempête l'a surpris", "Le soleil a fait fondre la cire de ses ailes"], correct: 3,
      explain: "Selon le mythe, Dédale et son fils Icare se sont échappés de Crète avec des ailes de plumes et de cire. Malgré les conseils de son père, Icare s'est trop approché du Soleil. La cire a fondu et il est tombé dans la mer, qui porte encore son nom en Grèce. Cette histoire sert encore à évoquer les dangers de l'orgueil et de l'ambition." },
  ];

  // Question spéciale, réservée exclusivement à la toute dernière question de
  // chaque palier de 15 jours (voir MGZ_CHECKPOINTS plus bas) — volontairement
  // plus difficile, avec une grosse récompense bonus à la clé si on la réussit.
  const MGZ_PALIER_BONUS_POOL = [
    { q: "Quel est le seul mammifère capable de voler activement (et non simplement planer) ?", options: ["L'écureuil volant", "La chauve-souris", "Le phalanger volant", "Le colugo"], correct: 1,
      explain: "Contrairement aux écureuils volants ou aux colugos, qui ne font que planer grâce à une membrane tendue entre leurs membres, la chauve-souris est le seul mammifère à posséder de véritables ailes membraneuses lui permettant un vol battu, tout comme les oiseaux ou les insectes." },
    { q: "Quel traité, signé en 1648, met fin à la guerre de Trente Ans en Europe ?", options: ["Le traité de Versailles", "Le traité de Westphalie", "Le traité d'Utrecht", "Le traité de Tordesillas"], correct: 1,
      explain: "Les traités de Westphalie, signés en 1648 dans les villes de Münster et d'Osnabrück, mettent fin à la guerre de Trente Ans. On les présente souvent comme la naissance du système moderne d'États souverains, mais beaucoup d'historiens y voient aujourd'hui un mythe." },
    { q: "Quel pays compte le plus grand nombre d'îles au monde, selon les décomptes les plus cités ?", options: ["L'Indonésie", "Les Philippines", "La Suède", "Le Canada"], correct: 2,
      explain: "La Suède compterait environ 267 000 îles, souvent minuscules, en mer mais surtout dans ses lacs et ses rivières. La grande majorité sont inhabitées. Ce chiffre dépend de ce que l'on compte comme une île, mais il surprend presque toujours : on pense spontanément à l'Indonésie ou aux Philippines." },
    { q: "Quel est le seul pays dont le drapeau national n'est ni rectangulaire ni carré ?", options: ["Le Bhoutan", "La Suisse", "Le Népal", "Le Vatican"], correct: 2,
      explain: "Le drapeau du Népal est formé de deux triangles superposés, une forme unique au monde. Ces deux pointes sont souvent associées à l'Himalaya, mais aussi aux deux religions principales du pays, l'hindouisme et le bouddhisme." },
    { q: "Sur quelle planète voisine de la Terre le Soleil se lève-t-il à l'ouest ?", options: ["Mercure", "Jupiter", "Vénus", "Mars"], correct: 2,
      explain: "Vénus tourne sur elle-même d'est en ouest, à l'inverse de la majorité des planètes du système solaire, peut-être à cause d'une collision géante lors de sa formation, mais la cause reste mal comprise. Elle met même plus de temps à tourner sur elle-même (243 jours terrestres) qu'à faire le tour du Soleil (225 jours)." },
    { q: "Quel physicien a formulé le principe d'incertitude en mécanique quantique ?", options: ["Niels Bohr", "Albert Einstein", "Werner Heisenberg", "Erwin Schrödinger"], correct: 2,
      explain: "Werner Heisenberg énonce en 1927 son célèbre principe d'incertitude, selon lequel il est impossible de connaître en même temps, avec une précision parfaite, la position et la quantité de mouvement (masse × vitesse) d'une particule. On le comprend aujourd'hui comme une limite de la nature, pas seulement comme un problème de mesure." }
  ];

  /* ============================================================
     3. ICÔNES
     ============================================================ */

  const MGZ_ICONS = {
    heart: `<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>`,
    heartOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>`,
    trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H4a4 4 0 0 0 4 6M17 5h3a4 4 0 0 1-4 6"/><path d="M12 14v3M9 20h6M9 20l.5-3h5l.5 3"/></svg>`,
    nugget: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><image href="images/currency/nugget-gold.webp" x="-13" y="-13" width="126" height="126" preserveAspectRatio="xMidYMid meet"/></svg>`,
    scroll: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M8 4a2 2 0 0 0-2 2v13a1 1 0 0 1-2 0V8"/><path d="M8 4h10a2 2 0 0 1 2 2v13a1 1 0 0 1-2 0H6"/><path d="M12 9h5M12 13h5"/></svg>`,
    info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10"/><path d="M12 16v-5M12 8h.01"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>`,
    crown: `<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M3 8l4 3 5-6 5 6 4-3-1.5 10.5h-15L3 8z"/><path d="M5.5 20.5h13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg>`,
    gift: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="8" width="18" height="4"/><path d="M5 12h14v9H5z"/><path d="M12 8v13"/><path d="M12 8c-1.2-3.5-5-4-5-1.3C7 8.2 9 8 12 8zM12 8c1.2-3.5 5-4 5-1.3C17 8.2 15 8 12 8z"/></svg>`,
    flame: `<svg viewBox="0 0 20 20" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" clip-rule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>`
  };

  /* ============================================================
     4. CSS
     ============================================================ */

  const mgzStyle = document.createElement('style');
  mgzStyle.textContent = `
body.mgz-quiz-bg {
  background-image: none !important;
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.35'/%3E%3C/svg%3E"),
    linear-gradient(160deg, #241A11 0%, #3A2A1E 50%, #241A11 100%) !important;
  background-blend-mode: overlay, normal !important;
  background-attachment: fixed !important;
}
.mgz-wrap { max-width: 680px; margin: 0 auto; padding: 24px 0 30px; }
.mgz-layout { display: flex; flex-direction: column; gap: 20px; }
.mgz-info-btn {
  position: fixed; top: 96px; right: 28px; width: 32px; height: 32px; border-radius: 50%;
  background: #F3E7D6; border: none; color: #8B5A2B; cursor: pointer; z-index: 60;
  display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.15);
}
.mgz-info-btn svg { width: 17px; height: 17px; }
.mgz-info-btn:hover { background: #EAD9BE; }

.mgz-theme-area { position: relative; }
.mgz-theme-glows { position: absolute; inset: -30px; z-index: 0; pointer-events: none; }
.mgz-theme-glow {
  position: absolute; width: 42%; aspect-ratio: 1/1; border-radius: 50%;
  background: var(--mgz-theme-color, #C97B3D); filter: blur(70px); opacity: 0.55;
}
.mgz-theme-grid { position: relative; z-index: 1; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 22px; }
.mgz-theme-card {
  position: relative; aspect-ratio: 1/1; border-radius: 18px; overflow: hidden; cursor: pointer;
  box-shadow: 0 8px 20px rgba(58,42,30,0.18);
  transition: transform .15s ease;
}
.mgz-theme-card:hover { transform: translateY(-3px); }
.mgz-theme-card-done { filter: grayscale(0.9) brightness(0.85); cursor: default; }
.mgz-theme-card-done:hover { transform: none; }
.mgz-theme-done-msg { display: flex; align-items: center; gap: 7px; font-size: 0.78rem; font-weight: 700; color: #F3E7D6; line-height: 1.4; }
.mgz-theme-done-msg svg { width: 15px; height: 15px; flex-shrink: 0; }
.mgz-theme-card img { width: 100%; height: 100%; object-fit: cover; display: block; background: #EAD9BE; }
.mgz-theme-scrim { position: absolute; inset: 0; background: linear-gradient(0deg, rgba(20,14,8,0.86) 0%, rgba(20,14,8,0.15) 62%, transparent 100%); }
.mgz-theme-body { position: absolute; left: 0; right: 0; bottom: 0; padding: 16px 18px; color: #FFFDF9; }
.mgz-theme-name { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.1rem; text-shadow: 0 2px 6px rgba(0,0,0,0.5); margin-bottom: 6px; }
.mgz-theme-best { display: flex; align-items: center; gap: 8px; }
.mgz-theme-best-flame { display: inline-flex; color: #E8794B; }
.mgz-theme-best-flame svg { width: 15px; height: 15px; }
.mgz-theme-best-bar { flex: 1; height: 7px; background: rgba(255,253,249,0.28); border-radius: 999px; overflow: hidden; }
.mgz-theme-best-fill { height: 100%; background: var(--mgz-theme-color, #C97B3D); border-radius: 999px; }
.mgz-theme-best-num { font-size: 0.76rem; font-weight: 800; color: #FFFDF9; white-space: nowrap; }
.mgz-theme-record { display: flex; align-items: center; gap: 5px; margin-top: 5px; font-size: 0.7rem; font-weight: 700; color: #F0C15E; }
.mgz-theme-record-icon { display: inline-flex; width: 13px; height: 13px; color: #F0C15E; filter: drop-shadow(0 1px 2px rgba(0,0,0,0.35)); }
.mgz-theme-record-icon svg { width: 100%; height: 100%; }

@media (max-width: 620px) { .mgz-theme-grid { grid-template-columns: 1fr; } }

.mgz-daily-history {
  margin: 0; background: #FFFDF9; border-radius: 16px; padding: 20px 22px;
  box-shadow: 0 6px 16px rgba(58,42,30,0.08);
}

.mgz-daily-history-title { font-weight: 800; font-size: 0.92rem; color: #3A2A1E; margin-bottom: 4px; display: flex; align-items: center; gap: 8px; }
.mgz-daily-history-title svg { width: 17px; height: 17px; color: #C97B3D; }
.mgz-daily-history-sub { font-size: 0.78rem; color: #6B5142; margin-bottom: 14px; }
.mgz-rate-block { display: flex; align-items: center; gap: 22px; margin-bottom: 18px; padding: 6px 0; }
.mgz-rate-ring-wrap { position: relative; width: 96px; height: 96px; flex-shrink: 0; }
.mgz-rate-ring { width: 100%; height: 100%; transform: rotate(-90deg); }
.mgz-rate-ring-bg { fill: none; stroke: #F0E6D5; stroke-width: 9; }
.mgz-rate-ring-fill { fill: none; stroke: #5A8B4A; stroke-width: 9; stroke-linecap: round; transition: stroke-dashoffset .5s ease; }
.mgz-rate-ring-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.mgz-rate-ring-num { font-size: 1.35rem; font-weight: 800; color: #3A2A1E; line-height: 1; }
.mgz-rate-ring-label { font-size: 0.62rem; font-weight: 800; color: #a08769; text-transform: uppercase; letter-spacing: 0.03em; margin-top: 2px; }
.mgz-rate-side { border-left: 1px solid #F0E6D5; padding-left: 22px; }
.mgz-rate-side-num { font-size: 1.5rem; font-weight: 800; color: #3A2A1E; }
.mgz-rate-side-label { font-size: 0.78rem; color: #a08769; font-weight: 700; }
.mgz-overview-rate-row { display: flex; gap: 18px; align-items: center; flex-wrap: wrap; }
.mgz-overview-grid-block { flex: 1; min-width: 220px; }
.mgz-rate-block-sm { flex-shrink: 0; gap: 14px; margin-bottom: 0; }
.mgz-rate-ring-wrap-sm { width: 80px; height: 80px; }
.mgz-rate-block-sm .mgz-rate-ring-num { font-size: 0.95rem; }
.mgz-rate-block-sm .mgz-rate-ring-label { font-size: 0.52rem; letter-spacing: 0.01em; margin-top: 1px; }
.mgz-rate-block-sm .mgz-rate-side-num { font-size: 1.1rem; }
.mgz-board-cell-grid { display: grid; grid-template-columns: repeat(20, 1fr); gap: 4px; margin-bottom: 28px; }
.mgz-board-chunk { margin-bottom: 20px; }
.mgz-overview-toggle {
  display: block; width: 100%; text-align: center; background: #F7F3EA; border: none; cursor: pointer;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.8rem; color: #8B5A2B; padding: 12px 0;
  border-radius: 12px; margin-top: 12px;
}
.mgz-overview-toggle:hover { background: #F0E6D5; }
.mgz-overview-section { margin-top: 20px; padding-top: 20px; border-top: 2px dashed #E5D3B3; }

.mgz-board-overview-grid { grid-template-columns: repeat(20, 1fr) !important; gap: 3px !important; }
@media (max-width: 420px) { .mgz-board-overview-grid { grid-template-columns: repeat(10, 1fr) !important; } }
.mgz-board-chunk-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.mgz-board-chunk-label { font-size: 0.78rem; font-weight: 800; color: #a08769; }
.mgz-board-chunk-icon { display: inline-flex; }
.mgz-board-chunk-icon svg { width: 15px; height: 15px; }
.mgz-board-cell-grid { display: grid; grid-template-columns: repeat(15, 1fr); gap: 4px; }
.mgz-board-cell { position: relative; aspect-ratio: 1; border-radius: 3px; background: #F0E6D5; }
.mgz-board-cell.win { background: #6FA85A; }
.mgz-board-cell.loss { background: #D9564A; }
.mgz-board-cell-goal { outline: 2px solid #241A11; outline-offset: -2px; }
.mgz-board-cell-gift {
  position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
  display: flex; align-items: center; justify-content: center; pointer-events: none;
}
.mgz-board-cell-gift svg { width: 13px; height: 13px; }
@media (max-width: 420px) { .mgz-board-cell-grid { grid-template-columns: repeat(13, 1fr); } }

.mgz-milestone-strip { position: relative; height: 56px; margin: 0 10px 34px; }
.mgz-milestone-line { position: absolute; top: 10px; left: 0; right: 0; height: 5px; background: #F0E6D5; border-radius: 999px; }
.mgz-milestone-line-fill { height: 100%; background: linear-gradient(90deg, #C97B3D, #E8B84B); border-radius: 999px; transition: width .4s ease; }
.mgz-milestone-dot { position: absolute; top: 0; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; }
.mgz-milestone-icon {
  width: 26px; height: 26px; border-radius: 50%; background: #FFFDF9; border: 2.5px solid #E5D3B3;
  display: flex; align-items: center; justify-content: center; margin-top: -3px;
  transition: border-color .3s ease, box-shadow .3s ease;
}
.mgz-milestone-icon svg { width: 14px; height: 14px; }
.mgz-milestone-dot.reached .mgz-milestone-icon { border-color: #E8B84B; box-shadow: 0 0 0 4px rgba(232,184,75,0.25); }
.mgz-milestone-dot.done .mgz-milestone-icon { background: #E8B84B; border-color: #E8B84B; color: #FFFDF9; }
.mgz-milestone-day { font-size: 0.66rem; font-weight: 800; color: #a08769; margin-top: 6px; white-space: nowrap; }
.mgz-milestone-dot.reached .mgz-milestone-day { color: #C97B3D; }

.mgz-icon-black { color: #241A11; }
.mgz-icon-gold { color: #E8B84B; }

.mgz-reward-block { margin-top: 18px; }
.mgz-reward-block-title { display: flex; align-items: center; gap: 6px; font-weight: 800; font-size: 0.86rem; color: #3A2A1E; margin-bottom: 10px; }
.mgz-reward-block-icon { display: inline-flex; }
.mgz-reward-block-icon svg { width: 15px; height: 15px; }
.mgz-reward-block-sub { font-weight: 700; font-size: 0.74rem; color: #a08769; }
.mgz-reward-block .mgz-reward-row { margin-bottom: 8px; }
.mgz-reward-row { display: flex; align-items: center; gap: 10px; font-size: 0.8rem; padding: 8px 10px; border-radius: 10px; background: #F7F3EA; border: 1.5px solid transparent; }
.mgz-reward-row.reached { background: #EEF6E8; }
.mgz-reward-row.current { background: #FBEEDB; border-color: #E8B84B; }
.mgz-reward-pct { font-weight: 800; color: #8B5A2B; width: 46px; flex-shrink: 0; }
.mgz-reward-row.reached .mgz-reward-pct { color: #4C7A3A; }
.mgz-reward-row.current .mgz-reward-pct { color: #B8791F; }
.mgz-reward-desc { flex: 1; color: #4A3628; }
.mgz-reward-check { color: #4C7A3A; font-weight: 800; font-size: 0.74rem; }
.mgz-reward-current { color: #E8B84B; font-size: 0.6rem; }
.mgz-board-chunk-ready { border: 2px solid #E8B84B; border-radius: 14px; padding: 12px; box-shadow: 0 0 0 4px rgba(232,184,75,0.15); }
.mgz-reward-block-ready { background: linear-gradient(135deg, #FBEEDB, #FFFDF9); border: 2px solid #E8B84B; border-radius: 14px; padding: 14px; }
.mgz-reward-block-sub-ready { color: #B8791F; }
.mgz-reward-collect-btn {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  width: 100%; margin-top: 12px; padding: 12px; border: none; border-radius: 999px;
  background: linear-gradient(135deg, #E8B84B, #C97B3D); color: #FFFDF9; font-weight: 800; font-size: 0.86rem;
  font-family: 'Nunito', sans-serif; cursor: pointer; box-shadow: 0 6px 16px rgba(201,123,61,0.35);
}
.mgz-reward-collect-btn:hover { filter: brightness(1.05); }
.mgz-reward-collect-btn svg { width: 15px; height: 15px; }

.mgz-play-wrap {
  max-width: 620px; margin: 0 auto 30px; background: #FFFDF9; border-radius: 22px; overflow: hidden;
  box-shadow: 0 14px 34px rgba(58,42,30,0.18);
}
.mgz-play-header {
  position: relative; padding: 20px 24px 22px;
  background: linear-gradient(135deg, var(--mgz-theme-color, #C97B3D) 0%, var(--mgz-theme-color-dark, #8B5A2B) 100%);
}
.mgz-play-header-bg {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0;
}
.mgz-play-header-has-img { background: linear-gradient(135deg, #2C1F16 0%, #3A2A1E 100%); min-height: 230px; display: flex; flex-direction: column; justify-content: flex-end; }
.mgz-play-header-has-img::after {
  content: ''; position: absolute; inset: 0; z-index: 0;
  background: linear-gradient(180deg, rgba(20,14,8,0.35) 0%, rgba(20,14,8,0.78) 100%);
}
.mgz-play-header-has-img .mgz-play-back,
.mgz-play-header-has-img .mgz-play-header-main { position: relative; z-index: 1; }
.mgz-play-header-has-img::before { display: none; }

.mgz-play-header::before {
  content: ''; position: absolute; inset: 0;
  background-image: radial-gradient(rgba(255,255,255,0.14) 1.5px, transparent 1.5px);
  background-size: 20px 20px; opacity: 0.6; pointer-events: none;
}
.mgz-play-back { position: relative; background: none; border: none; cursor: pointer; font-family: 'Nunito', sans-serif; font-weight: 700; font-size: 0.76rem; color: rgba(255,255,255,0.82); margin-bottom: 14px; }
.mgz-play-back:hover { color: #fff; text-decoration: underline; }
.mgz-play-header-main { position: relative; display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.mgz-play-theme-label { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.35rem; color: #FFFDF9; text-shadow: 0 2px 6px rgba(0,0,0,0.2); display: flex; align-items: center; gap: 9px; }
.mgz-play-theme-label svg { width: 24px; height: 24px; flex-shrink: 0; }

.mgz-play-qcount { position: relative; font-size: 0.8rem; font-weight: 700; color: rgba(255,255,255,0.9); margin-bottom: 10px; }
.mgz-play-bar { position: relative; height: 8px; background: rgba(0,0,0,0.18); border-radius: 999px; overflow: hidden; }
.mgz-play-bar-fill { height: 100%; background: #FFFDF9; border-radius: 999px; transition: width .3s ease; box-shadow: 0 0 8px rgba(255,255,255,0.6); }

.mgz-play-content { padding: 26px 26px 28px; }
.mgz-play-stats-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; }
@keyframes mgzRecordPulse {
  0% { transform: scale(1); }
  35% { transform: scale(1.12); box-shadow: 0 0 0 6px rgba(232,184,75,0.35); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(232,184,75,0); }
}
.mgz-record-pulse { animation: mgzRecordPulse .6s ease; }

.mgz-lesson-levels { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
.mgz-lesson-level-btn {
  padding: 8px 15px; border-radius: 999px; border: 2px solid #F0E6D5; background: #FFFDF9;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.78rem; color: #8B5A2B; cursor: pointer;
}
.mgz-lesson-level-btn.active { background: var(--mgz-theme-color, #C97B3D); border-color: var(--mgz-theme-color, #C97B3D); color: #FFFDF9; }
.mgz-lesson-numbers { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 22px; padding-bottom: 20px; border-bottom: 2px dashed #F0E6D5; }
.mgz-lesson-num {
  width: 38px; height: 38px; border-radius: 10px; border: 2px solid #F0E6D5; background: #FFFDF9;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.84rem; color: #8B5A2B; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
}
.mgz-lesson-num.ok { background: #E3EFDD; border-color: #5A8B4A; color: #3A5A2E; }
.mgz-lesson-num.ko { background: #FBE1DF; border-color: #D9362E; color: #7A231D; }
.mgz-lesson-num.active { box-shadow: 0 0 0 3px var(--mgz-theme-color, #C97B3D); border-color: var(--mgz-theme-color, #C97B3D); }
.mgz-review-pastille {
  display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px;
  font-size: 0.72rem; font-weight: 800; margin-bottom: 14px; background: #F0E6D5; color: #8B5A2B;
}
.mgz-review-pastille.ok { background: #E3EFDD; color: #3A5A2E; }
.mgz-review-pastille.ko { background: #FBE1DF; color: #7A231D; }
.mgz-review-explain { font-size: 0.86rem; color: #4A3628; line-height: 1.6; margin: 0; }
.mgz-exam-card, .mgz-library-card {
  position: relative; overflow: hidden; border-radius: 20px; margin-bottom: 4px;
  box-shadow: 0 8px 20px rgba(58,42,30,0.14);
  min-height: 160px; display: flex; flex-direction: column; justify-content: flex-end;
}
.mgz-exam-card-bg, .mgz-library-card-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; }
.mgz-exam-card-content, .mgz-library-card-content {
  position: relative; z-index: 1;
  background: linear-gradient(180deg, rgba(44,31,22,0) 0%, rgba(44,31,22,0.82) 45%, rgba(44,31,22,0.94) 100%);
  padding: 34px 16px 12px; color: #F3E7D6;
}
.mgz-exam-card-title, .mgz-library-card-title { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1rem; color: #F3E7D6; margin-bottom: 3px; }
.mgz-exam-card-text, .mgz-library-card-text { font-size: 0.8rem; color: #E7DAC6; line-height: 1.4; margin-bottom: 8px; }
.mgz-exam-card .btn-primary, .mgz-library-card .btn-primary { background: #E8B84B; color: #2C1F16; }
.mgz-exam-card .btn-primary:hover, .mgz-library-card .btn-primary:hover { background: #d9a83a; }
.mgz-exam-card-result { font-weight: 800; font-size: 1.05rem; color: #E8B84B; }
.mgz-exam-retake-countdown {
  display: flex; align-items: center; gap: 9px; background: linear-gradient(135deg, rgba(176,40,31,0.9), rgba(140,31,24,0.9));
  border: 1.5px solid #E8B84B; color: #FFFDF9; font-size: 0.8rem; font-weight: 800; border-radius: 12px;
  padding: 9px 14px; margin-bottom: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.25);
  animation: mgzRetakePulse 1.6s ease-in-out infinite;
}
.mgz-exam-retake-countdown-icon { font-size: 1.05rem; flex-shrink: 0; animation: mgzRetakeTick 1s steps(2, start) infinite; }
@keyframes mgzRetakePulse {
  0%, 100% { box-shadow: 0 4px 12px rgba(0,0,0,0.25), 0 0 0 0 rgba(232,184,75,0.5); }
  50% { box-shadow: 0 4px 12px rgba(0,0,0,0.25), 0 0 0 5px rgba(232,184,75,0); }
}
@keyframes mgzRetakeTick { from { transform: rotate(0deg); } to { transform: rotate(15deg); } }
.mgz-exam-hist-card {
  background: #FFFDF9; border: 1px solid #EBDCC4; border-radius: 16px; padding: 16px 18px; margin-bottom: 14px;
}
.mgz-exam-hist-title { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.05rem; color: #3A2A1E; margin-bottom: 4px; }
.mgz-exam-hist-meta { font-size: 0.84rem; color: #6a5a46; margin-bottom: 10px; }
.mgz-exam-hist-mention { font-weight: 800; color: #8B5A2B; }
.mgz-exam-card-locked, .mgz-library-card-locked { opacity: 0.6; filter: grayscale(0.85); }
.mgz-exam-card-ready { animation: mgzExamGlow 2.6s ease-in-out infinite; }
@keyframes mgzExamGlow {
  0%, 100% { box-shadow: 0 0 0 0 rgba(232,184,75,0); }
  50% { box-shadow: 0 0 24px 5px rgba(232,184,75,0.5); }
}

.mgz-library-list { display: flex; flex-direction: column; gap: 22px; }
.mgz-library-entry {
  position: relative; overflow: hidden; border-radius: 18px;
  box-shadow: 0 8px 20px rgba(58,42,30,0.22);
  min-height: 300px; display: flex; flex-direction: column; justify-content: flex-end;
}
.mgz-library-entry-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; background: #EAD9BE; }
.mgz-library-entry-scrim {
  position: absolute; inset: 0; z-index: 1;
  background: linear-gradient(180deg, rgba(20,14,8,0.05) 0%, rgba(20,14,8,0.55) 45%, rgba(20,14,8,0.94) 100%);
}
.mgz-library-entry > .mgz-library-entry-name {
  position: relative; z-index: 2;
  font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.3rem; color: #FFFDF9;
  text-shadow: 0 2px 6px rgba(0,0,0,0.45); padding: 0 20px; margin-bottom: 10px;
}
.mgz-library-entry-main { position: relative; z-index: 2; padding: 0 20px 20px; border-left: 5px solid var(--mgz-theme-color, #C97B3D); margin-left: 20px; padding-left: 16px; }
.mgz-library-entry-record { display: inline-flex; align-items: center; gap: 6px; font-size: 0.78rem; font-weight: 800; color: #F3E7D6; margin-bottom: 14px; }
.mgz-library-entry-record svg { width: 13px; height: 13px; }
.mgz-library-entry-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.mgz-library-entry-actions button { flex: 1; min-width: 170px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
.mgz-library-entry-actions .btn-outline { background: rgba(255,253,249,0.72); border-color: transparent; color: #3A2A1E; backdrop-filter: blur(2px); }
.mgz-library-entry-actions .btn-outline:hover { background: rgba(255,253,249,0.88); }
.mgz-library-entry-actions button svg { width: 14px; height: 14px; flex-shrink: 0; }
.mgz-library-entry-locked {
  display: flex; flex-direction: column; gap: 6px; background: #F7F3EA; border-radius: 18px; padding: 20px 22px;
  opacity: 0.8; border-left: 5px solid #E5D3B3; box-shadow: 0 6px 16px rgba(58,42,30,0.06);
}
.mgz-library-entry-locked .mgz-library-entry-name { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.05rem; color: #3A2A1E; }
.mgz-library-entry-locked-text { display: flex; align-items: center; gap: 6px; font-size: 0.8rem; color: #a08769; }
.mgz-library-entry-locked-text svg { width: 13px; height: 13px; }
.mgz-play-best-chip {
  display: inline-flex; align-items: center; gap: 6px; background: #F7EEDF; color: #8B5A2B;
  font-size: 0.74rem; font-weight: 800; padding: 6px 13px; border-radius: 999px; margin-bottom: 18px;
}
.mgz-play-best-chip svg { width: 13px; height: 13px; }
.mgz-play-streak-chip { color: #C9522E; }
.mgz-play-streak-chip svg { color: #E8794B; }
.mgz-play-question { font-size: 1.18rem; font-weight: 700; margin-bottom: 22px; text-align: left; line-height: 1.42; color: #3A2A1E; }
.mgz-play-options { display: flex; flex-direction: column; gap: 11px; }
.mgz-play-option {
  display: flex; align-items: center; gap: 14px; text-align: left; font-family: 'Nunito', sans-serif;
  font-weight: 700; font-size: 0.95rem; background: #FAF6EE; border: 2px solid #F0E6D5; border-radius: 14px;
  padding: 14px 18px; cursor: pointer; color: #3A2A1E; box-shadow: 0 2px 5px rgba(58,42,30,0.05);
  transition: transform .12s ease, box-shadow .12s ease, border-color .12s ease, background .12s ease;
}
.mgz-play-opt-letter {
  flex-shrink: 0; width: 28px; height: 28px; border-radius: 50%; background: #EFE1C8; color: #8B5A2B;
  font-size: 0.8rem; font-weight: 800; display: flex; align-items: center; justify-content: center;
  transition: background .12s ease, color .12s ease;
}
.mgz-play-option:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 16px rgba(58,42,30,0.12); border-color: var(--mgz-theme-color, #C97B3D); }
.mgz-play-option:disabled { cursor: default; }
.mgz-play-option.correct { background: #E3EFDD; border-color: #5A8B4A; color: #3A5A2E; }
.mgz-play-option.correct .mgz-play-opt-letter { background: #5A8B4A; color: #fff; }
.mgz-play-option.chosen-wrong { background: #FBEAE7; border-color: #C0453A; color: #7A231D; }
.mgz-play-option.chosen-wrong .mgz-play-opt-letter { background: #C0453A; color: #fff; }
.mgz-play-option.no-answer { background: #F2EAD9; border-color: #a08769; color: #6a5a46; font-style: italic; }
.mgz-play-option.incorrect { background: #FBE1DF; border-color: #D9362E; color: #7A231D; }
.mgz-play-option.incorrect .mgz-play-opt-letter { background: #D9362E; color: #fff; }
.mgz-play-option.mgz-exam-selected { background: #F0E6D5; border-color: #a08769; color: #4A3628; }
.mgz-play-option.mgz-exam-selected .mgz-play-opt-letter { background: #a08769; color: #fff; }
.mgz-explain-modal {
  max-width: 520px; padding: 0; overflow: visible !important; border-radius: 18px; position: relative;
  border: 5px solid var(--mgz-theme-color, #C97B3D);
}
.mgz-explain-banner { padding: 22px 24px; text-align: center; background: linear-gradient(135deg, #5A8B4A 0%, #3F6634 100%); border-radius: 18px 18px 0 0; }
.mgz-explain-banner.is-incorrect { background: linear-gradient(135deg, #D9362E 0%, #8C1F1A 100%); }
.mgz-explain-verdict { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.25rem; color: #FFFDF9; }
.mgz-explain-body { padding: 24px 26px 26px; text-align: left; background: #FFFDF9; border-radius: 0 0 18px 18px; position: relative; overflow: visible !important; }
.mgz-explain-chibi-wrap {
  position: absolute !important;
  left: var(--chibi-left, -102px); top: var(--chibi-top, 377px);
  width: var(--chibi-width, 150px); height: var(--chibi-height, 190px);
  z-index: 5; pointer-events: none; background: none !important; border: none !important;
}
.mgz-explain-chibi { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; background: none !important; }
/* Le point de croisement = où tombe le bord gauche du panneau, en pixels depuis le
   bord gauche de l'image elle-même (le panneau est à x=0 dans ce repère). */
.mgz-explain-chibi-outside {
  clip-path: inset(0 calc(var(--chibi-width, 150px) - (-1 * var(--chibi-left, -102px))) 0 0);
  filter:
    drop-shadow(2.5px 0 0 var(--mgz-theme-color, #C97B3D))
    drop-shadow(-2.5px 0 0 var(--mgz-theme-color, #C97B3D))
    drop-shadow(0 2.5px 0 var(--mgz-theme-color, #C97B3D))
    drop-shadow(0 -2.5px 0 var(--mgz-theme-color, #C97B3D))
    drop-shadow(0 6px 10px rgba(0,0,0,0.3));
}
.mgz-explain-chibi-inside {
  clip-path: inset(0 0 0 calc(-1 * var(--chibi-left, -102px)));
  filter: drop-shadow(0 6px 10px rgba(0,0,0,0.3));
}
.mgz-explain-callout { background: #F7F1E4; border-radius: 12px; padding: 16px 18px; margin: 34px 0 20px; }
.mgz-explain-callout-label { display: flex; align-items: center; gap: 6px; font-weight: 800; font-size: 0.72rem; color: var(--mgz-theme-color, #8B5A2B); margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.04em; }
.mgz-explain-text { font-size: 0.92rem; color: #4A3628; line-height: 1.65; margin: 0; }
.mgz-explain-text strong, .mgz-review-explain strong { color: var(--mgz-theme-color, #8B5A2B); font-weight: 800; }
.mgz-review-callout { background: #F7F1E4; border-radius: 12px; padding: 16px 18px; margin-top: 18px; }
.mgz-lesson-image { display: block; width: 100%; aspect-ratio: 7 / 4; object-fit: cover; border-radius: 14px; margin: var(--lesson-image-margin-top, 16px) 0 var(--lesson-image-margin-bottom, 16px); background: #EAD9BE; }
.mgz-explain-wait { text-align: center; font-size: 0.8rem; font-weight: 700; color: #a08769; }
.mgz-explain-next { width: 100%; background: var(--mgz-theme-color, #8B5A2B) !important; }

.mgz-play-wrap .btn-primary { background: var(--mgz-theme-color, #8B5A2B); }

.mgz-end-icon { width: 60px; height: 60px; margin: 0 auto 16px; color: #C97B3D; }
.mgz-end-icon svg { width: 100%; height: 100%; }
.mgz-end-title { font-size: 1.3rem; font-weight: 800; color: #3A2A1E; margin-bottom: 8px; text-align: center; }
.mgz-end-text { color: #6B5142; font-size: 0.92rem; margin-bottom: 22px; text-align: center; }
.mgz-end-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }

/* ---------- Récapitulatif de fin de thème ---------- */
.mgz-recap-intro {
  background: linear-gradient(135deg, #2C1F16 0%, #3A2A1E 100%); border-radius: 16px;
  padding: 18px 20px; color: #F3E7D6; margin-bottom: 22px; font-size: 0.92rem; line-height: 1.55;
}
.mgz-recap-missed-title { font-weight: 800; font-size: 0.92rem; color: #3A2A1E; margin: 22px 0 12px; }
.mgz-recap-missed-item { background: #FBF1DC; border-left: 4px solid #C25B2A; border-radius: 10px; padding: 12px 14px; margin-bottom: 10px; }
.mgz-recap-missed-q { font-weight: 700; font-size: 0.86rem; color: #3A2A1E; margin-bottom: 4px; }
.mgz-recap-missed-a { font-size: 0.82rem; color: #4A3628; }
.mgz-recap-missed-a strong { color: #3A5A2E; }
.mgz-recap-none { text-align: center; color: #4C7A3A; font-weight: 700; padding: 20px 0; }

.mgz-daily-modal { max-width: 420px; padding: 0; overflow: hidden; border-radius: 18px; }
.mgz-daily-banner {
  position: relative;
  background: linear-gradient(135deg, #2C1F16 0%, #3A2A1E 100%);
  padding: 30px 24px 22px; text-align: center;
}
.mgz-daily-banner::after {
  content: ''; position: absolute; left: 50%; bottom: 0; transform: translateX(-50%);
  width: 44px; height: 2px; background: #E8B84B;
}
.mgz-daily-banner-label {
  font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.2rem;
  letter-spacing: 0.01em; color: #FFFDF9;
}
.mgz-daily-body { padding: 26px 24px 24px; animation: mgzDailyBodyReveal .45s ease both; }
@keyframes mgzDailyBodyReveal {
  0% { opacity: 0; transform: translateY(10px); }
  100% { opacity: 1; transform: translateY(0); }
}
.mgz-daily-body .mgz-play-question { font-size: 1.15rem; margin-bottom: 22px; }
.mgz-daily-body .mgz-play-options { gap: 12px; }
.mgz-daily-body .mgz-play-option {
  display: flex; align-items: center; gap: 12px; padding: 14px 16px 14px 12px;
  border-radius: 14px; transition: transform .12s ease, box-shadow .12s ease, background .12s ease;
}
.mgz-daily-body .mgz-play-option:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 14px rgba(139,90,43,0.18); }
.mgz-daily-opt-letter {
  flex-shrink: 0; width: 26px; height: 26px; border-radius: 50%; background: #E5D3B3; color: #8B5A2B;
  font-size: 0.76rem; font-weight: 800; display: flex; align-items: center; justify-content: center;
}
.mgz-daily-body .mgz-play-option.correct .mgz-daily-opt-letter { background: #5A8B4A; color: #fff; }
.mgz-daily-body .mgz-play-option.incorrect .mgz-daily-opt-letter { background: #D9362E; color: #fff; }
.mgz-daily-result { padding: 0 24px 24px; }
.mgz-daily-result:first-child { padding-top: 24px; }

/* Question spéciale de fin de palier : panneau doré, pour la distinguer
   immédiatement d'une question du jour ordinaire. */
.mgz-daily-modal.mgz-daily-modal-palier { border: 3px solid #E8B84B; box-shadow: 0 0 0 6px rgba(232,184,75,0.22); }
.mgz-daily-banner.mgz-daily-banner-palier { background: linear-gradient(135deg, #6B4A1E 0%, #C97B3D 55%, #E8B84B 100%); }
.mgz-daily-banner-palier::after { background: #FFFDF9; }
.mgz-daily-banner-palier-tag {
  display: inline-flex; align-items: center; gap: 6px; margin-bottom: 6px;
  font-size: 0.68rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #FFFDF9;
}
.mgz-daily-banner-palier-tag svg { width: 13px; height: 13px; }

.mgz-onboard-modal { max-width: 460px; text-align: left; padding: 0; overflow: hidden; position: relative; }
.mgz-onboard-x {
  position: absolute; top: 12px; right: 12px; z-index: 2; width: 32px; height: 32px; border-radius: 50%;
  background: rgba(20,14,8,0.4); color: #F3E7D6; border: none; font-size: 1rem; line-height: 1;
  cursor: pointer; display: flex; align-items: center; justify-content: center;
}
.mgz-onboard-x:hover { background: rgba(20,14,8,0.6); }
#mgz-onboard-overlay.active { backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.mgz-onboard-banner {
  background: linear-gradient(135deg, #2C1F16 0%, #3A2A1E 100%); padding: 26px 24px 20px; text-align: center;
}
.mgz-onboard-banner-icon { width: 38px; height: 38px; margin: 0 auto 10px; color: #E8B84B; }
.mgz-onboard-banner-icon svg { width: 100%; height: 100%; }
.mgz-onboard-title { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.25rem; color: #FFFDF9; }
.mgz-onboard-body { padding: 22px 24px 24px; }
.mgz-onboard-body p { font-size: 0.88rem; color: #4A3628; line-height: 1.6; margin-bottom: 14px; }
.mgz-onboard-body strong { color: #8B5A2B; }
.mgz-theme-intro-banner {
  position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center; padding: 30px 24px;
  background: radial-gradient(circle at 50% 45%, #4A3628 0%, #2C1F16 70%);
}
.mgz-theme-intro-banner::before {
  content: ''; position: absolute; inset: 0;
  background-image: radial-gradient(rgba(255,255,255,0.1) 1.5px, transparent 1.5px);
  background-size: 20px 20px; opacity: 0.6; pointer-events: none;
}
.mgz-theme-intro-chibi {
  position: relative; z-index: 1;
  width: 104px; height: 104px; border-radius: 50%; flex-shrink: 0; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  border: 3px solid #E8B84B; box-shadow: 0 0 0 6px rgba(232,184,75,0.15), 0 4px 16px rgba(0,0,0,0.3); background: #F3E7D6;
}
.mgz-theme-intro-chibi img { width: 100%; height: 100%; object-fit: cover; display: block; }
.mgz-mention-row { display: flex; gap: 10px; margin-bottom: 16px; }
.mgz-mention-chip {
  flex: 1; text-align: center; background: #F7F3EA; border-radius: 12px; padding: 10px 6px;
  display: flex; flex-direction: column; gap: 2px;
}
.mgz-mention-chip-score { font-weight: 800; font-size: 1.05rem; color: #8B5A2B; }
.mgz-mention-chip-label { font-size: 0.68rem; font-weight: 700; color: #a08769; }
.mgz-mention-chip-top { background: linear-gradient(135deg, #F3E0A8, #E8B84B); }
.mgz-mention-chip-top .mgz-mention-chip-score, .mgz-mention-chip-top .mgz-mention-chip-label { color: #4A2F0E; }
.mgz-onboard-close { width: calc(100% - 48px); margin: 0 24px 24px; }
.mgz-exam-intro-actions { display: flex; gap: 10px; margin: 0 24px 24px; }
.mgz-exam-intro-actions button { flex: 1; }

.mgz-exam-countdown-blur { filter: blur(7px); transition: filter .25s ease; pointer-events: none; user-select: none; }
.mgz-exam-countdown-overlay {
  position: fixed; inset: 0; z-index: 3500; display: flex; align-items: center; justify-content: center;
  background: rgba(20,14,8,0.4); animation: mgzFadeIn .2s ease;
}
@keyframes mgzFadeIn { from { opacity: 0; } to { opacity: 1; } }
.mgz-exam-countdown-num {
  font-family: 'Playfair Display', serif; font-weight: 700; font-size: 7rem; line-height: 1;
  color: #FFFDF9; text-shadow: 0 3px 4px rgba(0,0,0,0.5), 0 10px 30px rgba(0,0,0,0.5);
}
.mgz-countdown-pop { animation: mgzCountdownPop .6s cubic-bezier(.34,1.56,.64,1); display: inline-block; }
@keyframes mgzCountdownPop {
  0% { transform: scale(0.3); opacity: 0; }
  60% { transform: scale(1.15); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}

.mgz-exam-timer-wrap { height: 6px; background: rgba(0,0,0,0.15); border-radius: 999px; overflow: hidden; margin-top: 10px; }
.mgz-exam-timer-fill { height: 100%; background: #FFFDF9; border-radius: 999px; transition: width 1s linear; }
.mgz-exam-timer-fill.mgz-exam-timer-low { background: #E85C4A; }
`;
  document.head.appendChild(mgzStyle);

  /* ============================================================
     5. HTML
     ============================================================ */

  const qzSection = document.getElementById('quiz');
  if (!qzSection) return;

  // Le fond spécial de cette page est posé sur <body> (voir la CSS ci-dessus) pour
  // pouvoir couvrir tout l'écran — le conteneur central du site ne permettrait pas
  // à un fond de déborder jusqu'aux bords. On l'active/désactive en fonction de
  // l'onglet réellement affiché.
  function mgzSyncBodyBg() {
    document.body.classList.toggle('mgz-quiz-bg', qzSection.classList.contains('active'));
  }
  document.querySelectorAll('[data-target]').forEach(btn => {
    btn.addEventListener('click', mgzSyncBodyBg);
  });
  mgzSyncBodyBg();
  // La carte et CannelleUI.navigate changent d'onglet sans passer par ces boutons : on suit la classe « active ».
  try { new MutationObserver(mgzSyncBodyBg).observe(qzSection, { attributes: true, attributeFilter: ['class'] }); } catch (e) { /* navigateur ancien */ }

  qzSection.innerHTML = `
    <button class="mgz-info-btn" id="mgz-info-btn" aria-label="Comment ça marche">${MGZ_ICONS.info}</button>
    <div class="mgz-wrap">
      <div class="mgz-layout" id="mgz-layout">
        <div class="mgz-theme-area">
          <div class="mgz-theme-glows" id="mgz-theme-glows"></div>
          <div class="mgz-theme-grid" id="mgz-theme-grid"></div>
        </div>
        <div class="mgz-exam-card" id="mgz-exam-card"></div>
        <div class="mgz-library-card" id="mgz-library-card"></div>
        <div class="mgz-daily-history" id="mgz-daily-history"></div>
      </div>

      <div class="mgz-play-wrap" id="mgz-play-wrap" style="display:none;"></div>
    </div>
  `;

  // IMPORTANT : ces deux fenêtres sont attachées directement au corps de la page,
  // PAS à l'intérieur de la section #quiz. Le CSS du site masque entièrement une
  // page tant qu'elle n'est pas l'onglet actif (display: none) — si ces fenêtres
  // restaient dans #quiz, elles resteraient invisibles tant qu'on n'est pas déjà
  // sur l'onglet Quiz, peu importe quand le code essaie de les afficher. C'est
  // justement pour ça qu'elles doivent pouvoir s'afficher depuis n'importe quelle
  // page (le quiz du jour depuis Accueil, notamment).
  document.body.insertAdjacentHTML('beforeend', `
    <div class="pt-overlay" id="mgz-onboard-overlay">
      <div class="pt-modal mgz-onboard-modal" id="mgz-onboard-modal"></div>
    </div>

    <div class="pt-overlay" id="mgz-daily-overlay">
      <div class="pt-modal mgz-daily-modal" id="mgz-daily-modal"></div>
    </div>

    <div class="pt-overlay" id="mgz-explain-overlay">
      <div class="pt-modal mgz-explain-modal" id="mgz-explain-modal"></div>
    </div>
  `);

  /* ============================================================
     6. ÉTAT PERSISTANT
     ============================================================ */

  const MGZ_PROGRESS_KEY = 'cannelleQuizThemeProgress';
  const MGZ_DAILY_LOG_KEY = 'cannelleQuizDailyLog';
  const MGZ_ONBOARD_SEEN_KEY = 'cannelleQuizOnboardSeen';
  const MGZ_REWARD_CLAIMED_KEY = 'cannelleQuizDailyRewardTierClaimed';
  function mgzLoadClaimed() {
    try { return JSON.parse(localStorage.getItem(MGZ_REWARD_CLAIMED_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function mgzSaveClaimed(claimed) {
    try { localStorage.setItem(MGZ_REWARD_CLAIMED_KEY, JSON.stringify(claimed)); } catch (e) { /* silencieux */ }
  }

  function mgzLoadProgress() {
    try { return JSON.parse(localStorage.getItem(MGZ_PROGRESS_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  let mgzProgress = mgzLoadProgress();
  function mgzSaveProgress() {
    try { localStorage.setItem(MGZ_PROGRESS_KEY, JSON.stringify(mgzProgress)); } catch (e) { /* silencieux */ }
  }
  function mgzThemeState(key) {
    // Une banque remplacée ne doit pas réutiliser les réponses liées à ses anciens indices.
    // On conserve la progression précédente dans une archive locale, sans toucher aux autres thèmes.
    const bankVersion = MGZ_THEMES[key] && MGZ_THEMES[key].bankVersion;
    if (bankVersion && mgzProgress[key] && mgzProgress[key].bankVersion !== bankVersion) {
      const { archivedBanks = {}, ...previous } = mgzProgress[key];
      mgzProgress[key] = {
        bankVersion, bestStreak: 0, currentStreak: 0, order: null, index: 0,
        completed: false, answers: {}, firstCompletionAnswers: null,
        archivedBanks: { ...archivedBanks, [previous.bankVersion || 'ancienne-banque']: previous }
      };
      mgzSaveProgress();
    }
    if (!mgzProgress[key]) mgzProgress[key] = { bestStreak: 0, currentStreak: 0, order: null, index: 0, completed: false, answers: {}, firstCompletionAnswers: null };
    const st = mgzProgress[key];
    if (bankVersion) st.bankVersion = bankVersion;
    if (st.currentStreak === undefined) st.currentStreak = 0;
    if (st.completed === undefined) st.completed = false;
    if (!st.answers) st.answers = {};
    if (st.firstCompletionAnswers === undefined) st.firstCompletionAnswers = null;
    return st;
  }

  const MGZ_EXAM_KEY = 'cannelleQuizExamResult';
  const MGZ_EXAM_INPROGRESS_KEY = 'cannelleQuizExamInProgress';
  function mgzLoadExamResult() {
    try { return JSON.parse(localStorage.getItem(MGZ_EXAM_KEY) || 'null'); }
    catch (e) { return null; }
  }
  function mgzSaveExamResult(result) {
    try { localStorage.setItem(MGZ_EXAM_KEY, JSON.stringify(result)); } catch (e) { /* silencieux */ }
  }

  // Historique complet, JAMAIS écrasé (contrairement à MGZ_EXAM_KEY, qui ne
  // garde que la tentative "officielle" en cours) : chaque tentative menée à
  // son terme (examen initial, puis rattrapage éventuel) y est ajoutée, avec
  // le détail réponse par réponse, pour permettre de revoir sa correction
  // plus tard dans l'onglet Quiz — y compris après un rattrapage qui
  // remplace la note officielle.
  const MGZ_EXAM_HISTORY_KEY = 'cannelleQuizExamHistory';
  function mgzLoadExamHistory() {
    try { return JSON.parse(localStorage.getItem(MGZ_EXAM_HISTORY_KEY) || '[]') || []; }
    catch (e) { return []; }
  }
  function mgzAppendExamHistory(entry) {
    const hist = mgzLoadExamHistory();
    hist.push(entry);
    try { localStorage.setItem(MGZ_EXAM_HISTORY_KEY, JSON.stringify(hist)); } catch (e) { /* silencieux */ }
  }

  function mgzLoadDailyLog() {
    try { return JSON.parse(localStorage.getItem(MGZ_DAILY_LOG_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  let mgzDailyLog = mgzLoadDailyLog();
  function mgzSaveDailyLog() {
    try { localStorage.setItem(MGZ_DAILY_LOG_KEY, JSON.stringify(mgzDailyLog)); } catch (e) { /* silencieux */ }
  }
  function mgzTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function mgzDailyDoneToday() {
    return mgzDailyLog[mgzTodayStr()] !== undefined;
  }
  function mgzDailyWinRate() {
    const entries = Object.values(mgzDailyLog);
    if (!entries.length) return 0;
    return Math.round(entries.filter(Boolean).length / entries.length * 100);
  }

  // Note finale : 80% examen final (une seule tentative, voir plus bas),
  // 20% quiz du jour (taux de réussite global). Les grands thèmes eux-mêmes ne
  // comptent plus dans la note — ils servent à réviser, l'examen sert à noter.
  function mgzOverallScore() {
    const exam = mgzLoadExamResult();
    const examScore = exam ? exam.score : 0;
    // Cas particulier du rattrapage (voir mgzFinishExam) : seul le score de
    // l'examen compte, le quiz du jour n'entre plus dans le calcul.
    if (exam && exam.isRetake) return examScore;
    return Math.round(examScore * 0.8 + mgzDailyWinRate() * 0.2);
  }
  function mgzMention(score) {
    if (score >= 90) return { label: 'Mention Très Bien', detail: "Un diplôme signé par Cannelle en personne, que presque personne n'obtient." };
    if (score >= 70) return { label: 'Mention Bien', detail: "Un très bon niveau, Cannelle est impressionné." };
    if (score >= 50) return { label: 'Mention Assez Bien', detail: "Un bon début, continue comme ça." };
    return { label: 'Pas encore de mention', detail: "La première mention (Assez Bien) s'obtient à partir de 50 sur 100." };
  }

  /* ============================================================
     7. MESSAGE D'ACCUEIL (première visite, rouvrable via le "?")
     ============================================================ */

  const MGZ_ONBOARD_BODY_HTML = `
    <p>Bonjour, je m'appelle Cannelle. Je suis ton professeur pour ce quiz : un peu zoologue, un peu géologue, un peu historien, et même scientifique quand il s'agit de génétique. Je vais t'accompagner sur les 4 grands thèmes, alors accroche-toi, on a du travail devant nous !</p>
    <p><strong>4 grands thèmes</strong> t'attendent : Animaux, Géographie, Génétique, Histoire.</p>
    <p>Je te poserai aussi une <strong>question du jour</strong>, automatiquement, juste après ta récompense de connexion quotidienne. Réponds-y avec sérieux : elle compte pour <strong>20% de ta note finale</strong>, pas juste pour réviser.</p>
    <p>Et à la fin, il y a un <strong>examen final</strong>, qui compte pour les <strong>80% restants de ta note</strong> — ensemble, ça fait ta vraie note sur 100, pas les thèmes (qui ne servent qu'à réviser, sans enjeu). Une seule tentative pour l'examen, alors autant bien te préparer avant de le lancer !</p>
    <div class="mgz-mention-row">
      <div class="mgz-mention-chip">
        <span class="mgz-mention-chip-score">50</span>
        <span class="mgz-mention-chip-label">Assez Bien</span>
      </div>
      <div class="mgz-mention-chip">
        <span class="mgz-mention-chip-score">70</span>
        <span class="mgz-mention-chip-label">Bien</span>
      </div>
      <div class="mgz-mention-chip mgz-mention-chip-top">
        <span class="mgz-mention-chip-score">90</span>
        <span class="mgz-mention-chip-label">Très Bien</span>
      </div>
    </div>
    <p>Et une dernière chose : pas de téléphone, pas d'IA, pas d'internet pendant que tu réponds, à aucun moment. Tricher, c'est se mentir à soi-même, et ça, je ne le permets pas.</p>
  `;

  function mgzRenderOnboard() {
    document.getElementById('mgz-onboard-modal').innerHTML = `
      <div class="mgz-onboard-banner mgz-theme-intro-banner">
        <div class="mgz-theme-intro-chibi"><img src="images/quiz/chibi-professeur.webp" alt="" onerror="this.remove()"></div>
      </div>
      <div class="mgz-onboard-body">${MGZ_ONBOARD_BODY_HTML}</div>
      <button class="btn-primary mgz-onboard-close" id="mgz-onboard-close">Compris !</button>
    `;
    document.getElementById('mgz-onboard-close').addEventListener('click', () => {
      document.getElementById('mgz-onboard-overlay').classList.remove('active');
    });
  }
  mgzRenderOnboard();

  // Réouverture via le bouton "i" : un simple rappel des informations, pas
  // "le tout premier message" — donc pas de bouton "Compris !" pleine
  // largeur (déjà validé une fois), juste une croix en haut à droite. Un
  // vrai rendu à chaque clic (pas juste ré-ouvrir l'overlay tel quel),
  // pour ne jamais dépendre de ce qui a pu écraser #mgz-onboard-modal
  // entre-temps (message de thème, d'examen...) et toujours pouvoir se
  // refermer correctement.
  function mgzRenderOnboardReview() {
    document.getElementById('mgz-onboard-modal').innerHTML = `
      <button class="mgz-onboard-x" id="mgz-onboard-x" aria-label="Fermer">✕</button>
      <div class="mgz-onboard-banner mgz-theme-intro-banner">
        <div class="mgz-theme-intro-chibi"><img src="images/quiz/chibi-professeur.webp" alt="" onerror="this.remove()"></div>
      </div>
      <div class="mgz-onboard-body">${MGZ_ONBOARD_BODY_HTML}</div>
    `;
    document.getElementById('mgz-onboard-x').addEventListener('click', () => {
      document.getElementById('mgz-onboard-overlay').classList.remove('active');
    });
  }
  document.getElementById('mgz-info-btn').addEventListener('click', () => {
    mgzRenderOnboardReview();
    document.getElementById('mgz-onboard-overlay').classList.add('active');
  });
  // Volontairement PAS de fermeture en cliquant à côté du panneau — seul le
  // bouton "Compris !" doit pouvoir le refermer.
  function mgzMaybeShowOnboardFirstTime() {
    let seen = false;
    try { seen = localStorage.getItem(MGZ_ONBOARD_SEEN_KEY) === '1'; } catch (e) { /* stockage indisponible */ }
    if (seen) return;
    // Si le quiz du jour est encore ouvert (par exemple si on a changé d'onglet
    // juste après avoir récupéré la récompense, sans avoir répondu), on ne
    // superpose jamais les deux fenêtres — on patiente qu'il se ferme.
    if (document.getElementById('mgz-daily-overlay').classList.contains('active')) return;
    document.getElementById('mgz-onboard-overlay').classList.add('active');
    try { localStorage.setItem(MGZ_ONBOARD_SEEN_KEY, '1'); } catch (e) { /* silencieux */ }
  }
  // L'arrivée depuis l'école déclenche aussi la présentation du quiz.
  window.addEventListener('cannelle:navigate', event => {
    if (event.detail?.id === 'quiz') { mgzMaybeShowOnboardFirstTime(); return; }
    // Elle quitte le quiz sans avoir cliqué « Compris ! » : la présentation ne doit pas rester
    // affichée par-dessus les autres pages. On la range et on la remontrera à sa prochaine visite du quiz.
    const ov = document.getElementById('mgz-onboard-overlay');
    if (ov?.classList.contains('active')) { ov.classList.remove('active'); try { localStorage.removeItem(MGZ_ONBOARD_SEEN_KEY); } catch (e) { /* silencieux */ } }
  });
  if (qzSection.classList.contains('active')) mgzMaybeShowOnboardFirstTime();

  /* ============================================================
     8. (section retirée : classement et diplôme supprimés)
     ============================================================ */

  /* ============================================================
     9. HISTORIQUE DU QUIZ DU JOUR (calendrier + taux + paliers)
     Pas de bouton pour jouer ici — seulement la trace de ce qui a
     déjà été fait, voir window.cannelleOpenDailyQuiz plus bas pour
     le vrai déclenchement.
     ============================================================ */

  // 6 vrais paliers de récompense, répartis sur les 90 jours (pas juste un
  // premier palier et une récompense finale) — distincts de la note finale des
  // grands thèmes. Chaque palier se déclenche une fois le jour atteint, selon le
  // taux de réussite calculé sur les jours écoulés jusque-là ; il n'accorde que
  // le niveau le plus haut atteint, une seule fois.
  const MGZ_PALIER_SIZE = 15;
  const MGZ_CHECKPOINTS = [
    { day: 15, tiers: [{ pct: 50, reward: 150 }, { pct: 60, reward: 350 }, { pct: 70, reward: 700 }] },
    { day: 30, tiers: [{ pct: 50, reward: 200 }, { pct: 60, reward: 450 }, { pct: 70, reward: 900 }] },
    { day: 45, tiers: [{ pct: 50, reward: 250 }, { pct: 60, reward: 550 }, { pct: 70, reward: 1100 }] },
    { day: 60, tiers: [{ pct: 50, reward: 300 }, { pct: 60, reward: 650 }, { pct: 70, reward: 1300 }] },
    { day: 75, tiers: [{ pct: 50, reward: 350 }, { pct: 60, reward: 750 }, { pct: 70, reward: 1500 }] },
    { day: 90, tiers: [{ pct: 50, reward: 500 }, { pct: 60, reward: 1000 }, { pct: 70, reward: 2000 }] }
  ];
  const MGZ_TOTAL_DAYS = MGZ_CHECKPOINTS[MGZ_CHECKPOINTS.length - 1].day; // 90

  function mgzWinRateOverFirst(n) {
    const days = Object.keys(mgzDailyLog).sort().slice(0, n);
    if (!days.length) return 0;
    return Math.round(days.filter(d => mgzDailyLog[d]).length / days.length * 100);
  }

  // Taux de réussite calculé UNIQUEMENT sur les 15 jours propres à un palier
  // donné (pas depuis le tout début) — c'est ce taux, définitif une fois le
  // palier terminé, qui décide de la récompense à récupérer.
  function mgzWinRateForPalier(cpIndex) {
    const days = Object.keys(mgzDailyLog).sort();
    const slice = days.slice(cpIndex * MGZ_PALIER_SIZE, cpIndex * MGZ_PALIER_SIZE + MGZ_PALIER_SIZE);
    if (!slice.length) return 0;
    return Math.round(slice.filter(d => mgzDailyLog[d]).length / slice.length * 100);
  }

  // Le palier « en cours » est le premier qui n'a pas encore été récupéré —
  // tant qu'on n'a pas cliqué sur « Récupérer », on reste dessus, même si des
  // jours au-delà ont déjà été joués (ce qui arrive si on avance vite en mode
  // créateur sans repasser par l'onglet Quiz entre-temps).
  function mgzCurrentCheckpoint(claimed) {
    const index = MGZ_CHECKPOINTS.findIndex(cp => claimed[cp.day] == null);
    return index === -1 ? null : { cp: MGZ_CHECKPOINTS[index], index };

  }

  // Un plateau de petites cases pour UN palier donné (déterminé par son index
  // dans MGZ_CHECKPOINTS). Les cases pas encore atteintes restent vides. Seul
  // le palier en cours (pas encore récupéré) est affiché, en tête ; la vue
  // d'ensemble ne montre que la grille combinée des 90 jours (voir plus bas).
  function mgzBuildChunkHtml(cpIndex, isReady) {
    const cp = MGZ_CHECKPOINTS[cpIndex];
    const startDay = cpIndex * MGZ_PALIER_SIZE + 1;
    const days = Object.keys(mgzDailyLog).sort();
    let cells = '';
    for (let d = startDay; d <= cp.day; d++) {
      const idx = d - 1;
      const isGoal = d === cp.day;
      const goalCls = isGoal ? ' mgz-board-cell-goal' : '';
      const giftHtml = isGoal ? `<span class="mgz-board-cell-gift ${cp.day === MGZ_TOTAL_DAYS ? 'mgz-icon-gold' : 'mgz-icon-black'}">${MGZ_ICONS.gift}</span>` : '';
      if (idx < days.length) {
        const status = mgzDailyLog[days[idx]];
        cells += `<div class="mgz-board-cell ${status ? 'win' : 'loss'}${goalCls}" title="${days[idx]}">${giftHtml}</div>`;
      } else {
        cells += `<div class="mgz-board-cell${goalCls}">${giftHtml}</div>`;
      }
    }
    return `
      <div class="mgz-board-chunk${isReady ? ' mgz-board-chunk-ready' : ''}">
        <div class="mgz-board-chunk-header">
          <span class="mgz-board-chunk-label">Jours ${startDay}–${cp.day}</span>
        </div>
        <div class="mgz-board-cell-grid">${cells}</div>
      </div>
    `;
  }

  // La grille dense des 90 jours réunis, réservée elle aussi à la vue d'ensemble.
  function mgzBuildFullGridHtml() {
    const days = Object.keys(mgzDailyLog).sort();
    let cells = '';
    for (let i = 0; i < MGZ_TOTAL_DAYS; i++) {
      if (i < days.length) {
        const status = mgzDailyLog[days[i]];
        cells += `<div class="mgz-board-cell ${status ? 'win' : 'loss'}" title="${days[i]}"></div>`;
      } else {
        cells += `<div class="mgz-board-cell"></div>`;
      }
    }
    return `<div class="mgz-board-cell-grid mgz-board-overview-grid">${cells}</div>`;
  }

  // Un vrai composant de jalons : une ligne de progression avec les 6 paliers
  // positionnés dessus (15/30/45/60/75/90), chacun avec son icône, son numéro
  // de jour, et son état (déjà atteint, ou combien de jours restants).
  function mgzBuildMilestoneStripHtml(totalDays, claimed) {
    const progressPct = Math.min(100, totalDays / MGZ_TOTAL_DAYS * 100);
    return `
      <div class="mgz-milestone-strip">
        <div class="mgz-milestone-line"><div class="mgz-milestone-line-fill" style="width:${progressPct}%;"></div></div>
        ${MGZ_CHECKPOINTS.map(cp => {
          const reached = totalDays >= cp.day;
          const done = claimed[cp.day] != null;
          const posPct = cp.day / MGZ_TOTAL_DAYS * 100;
          return `
          <div class="mgz-milestone-dot ${reached ? 'reached' : ''} ${done ? 'done' : ''}" style="left:${posPct}%;">
            <div class="mgz-milestone-icon ${cp.day === MGZ_TOTAL_DAYS ? 'mgz-icon-gold' : 'mgz-icon-black'}">${MGZ_ICONS.gift}</div>
            <div class="mgz-milestone-day">Jour ${cp.day}</div>
          </div>`;
        }).join('')}
      </div>
    `;
  }

  function mgzRewardRow(tier, claimedAmount, isHighlighted) {
    const reached = claimedAmount != null && tier.reward <= claimedAmount;
    const cls = reached ? 'reached' : (isHighlighted ? 'current' : '');
    return `
      <div class="mgz-reward-row ${cls}">
        <span class="mgz-reward-pct">${tier.pct}%</span>
        <span class="mgz-reward-desc">Récompense : ${tier.reward} Nuggets</span>
        ${reached ? `<span class="mgz-reward-check">✓ Obtenu</span>` : (isHighlighted ? `<span class="mgz-reward-current" title="Ce seuil est atteint">●</span>` : '')}
      </div>`;
  }

  function mgzRenderDailyHistory() {
    const days = Object.keys(mgzDailyLog).sort();
    const claimed = mgzLoadClaimed();

    // Le palier en cours : le premier pas encore récupéré. S'il n'existe plus
    // (les 4 ont été récupérés), il n'y a plus de palier « en tête ».
    const current = mgzCurrentCheckpoint(claimed);
    const currentReady = !!current && days.length >= current.cp.day;

    const overallRate = mgzDailyWinRate();
    const rate = current ? mgzWinRateForPalier(current.index) : overallRate;

    const circumference = 2 * Math.PI * 42;
    const offset = circumference * (1 - rate / 100);
    const overallOffset = circumference * (1 - overallRate / 100);

    document.getElementById('mgz-daily-history').innerHTML = `
      <div class="mgz-daily-history-title">${MGZ_ICONS.calendar} Quiz du jour : historique</div>
      <div class="mgz-daily-history-sub">Chaque jour, une nouvelle question s'ouvre juste après ta récompense de connexion, vise le meilleur taux de réussite possible sur 90 jours.</div>

      <div class="mgz-rate-block">
        <div class="mgz-rate-ring-wrap">
          <svg viewBox="0 0 100 100" class="mgz-rate-ring">
            <circle cx="50" cy="50" r="42" class="mgz-rate-ring-bg"></circle>
            <circle cx="50" cy="50" r="42" class="mgz-rate-ring-fill" style="stroke-dasharray:${circumference}; stroke-dashoffset:${offset};"></circle>
          </svg>
          <div class="mgz-rate-ring-center">
            <span class="mgz-rate-ring-num">${rate}%</span>
            <span class="mgz-rate-ring-label">Win rate</span>
          </div>
        </div>
        <div class="mgz-rate-side">
          <div class="mgz-rate-side-num">${days.length} / ${MGZ_TOTAL_DAYS}</div>
          <div class="mgz-rate-side-label">jours joués</div>
        </div>
      </div>

      ${current ? mgzBuildChunkHtml(current.index, currentReady) : `
        <div class="mgz-board-chunk mgz-board-chunk-ready">
          <div class="mgz-board-chunk-header"><span class="mgz-board-chunk-label">Les 4 paliers sont tous récupérés 🎉</span></div>
        </div>
      `}
      ${mgzBuildMilestoneStripHtml(days.length, claimed)}

      <div id="mgz-reward-panel-main"></div>

      <button class="mgz-overview-toggle" id="mgz-overview-toggle">Voir la vue d'ensemble ▾</button>
      <div class="mgz-overview-section" id="mgz-overview-section" style="display:none;">
        <div class="mgz-overview-rate-row">
          <div class="mgz-board-chunk mgz-overview-grid-block">
            <div class="mgz-board-chunk-header"><span class="mgz-board-chunk-label">Les 90 jours réunis</span></div>
            ${mgzBuildFullGridHtml()}
          </div>
          <div class="mgz-rate-block mgz-rate-block-sm">
            <div class="mgz-rate-ring-wrap mgz-rate-ring-wrap-sm">
              <svg viewBox="0 0 100 100" class="mgz-rate-ring">
                <circle cx="50" cy="50" r="42" class="mgz-rate-ring-bg"></circle>
                <circle cx="50" cy="50" r="42" class="mgz-rate-ring-fill" style="stroke-dasharray:${circumference}; stroke-dashoffset:${overallOffset};"></circle>
              </svg>
              <div class="mgz-rate-ring-center">
                <span class="mgz-rate-ring-num">${overallRate}%</span>
                <span class="mgz-rate-ring-label">Win rate</span>
              </div>
            </div>
            <div class="mgz-rate-side">
              <div class="mgz-rate-side-num">${days.length} / ${MGZ_TOTAL_DAYS}</div>
              <div class="mgz-rate-side-label">total joués</div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Rendu du bloc de récompense d'un palier donné (par son index). Le taux
    // utilisé ici est TOUJOURS celui propre à ce palier (ses jours à lui, via
    // mgzWinRateForPalier) — jamais le taux global. Tant que le palier est
    // encore en cours, on montre les 3 seuils à titre indicatif (pour savoir
    // quoi viser). Une fois bouclé (prêt à récupérer, ou déjà récupéré), on
    // n'affiche plus QUE le seuil réellement atteint — plus la liste entière.
    function renderRewardBlock(container, cpIndex) {
      const cp = MGZ_CHECKPOINTS[cpIndex];
      const daysLeft = Math.max(0, cp.day - days.length);
      const claimedAmount = claimed[cp.day];
      const ready = claimedAmount == null && days.length >= cp.day;
      const palierRateForThis = mgzWinRateForPalier(cpIndex);
      const highlightTier = claimedAmount == null ? (cp.tiers.filter(t => palierRateForThis >= t.pct).pop() || null) : null;
      const finalReward = highlightTier ? highlightTier.reward : 0;

      let rowsHtml;
      if (claimedAmount != null) {
        const claimedTier = cp.tiers.find(t => t.reward === claimedAmount) || null;
        rowsHtml = claimedTier
          ? mgzRewardRow(claimedTier, claimedAmount, false)
          : `<div class="mgz-reward-row reached"><span class="mgz-reward-desc">Palier terminé, taux insuffisant pour une récompense</span><span class="mgz-reward-check">✓ Fait</span></div>`;
      } else if (ready) {
        rowsHtml = highlightTier
          ? mgzRewardRow(highlightTier, null, true)
          : `<div class="mgz-reward-row"><span class="mgz-reward-desc">Taux insuffisant sur ce palier, pas de récompense cette fois</span></div>`;
      } else {
        rowsHtml = cp.tiers.map(t => mgzRewardRow(t, claimedAmount, t === highlightTier)).join('');
      }

      container.innerHTML = `
        <div class="mgz-reward-block ${ready ? 'mgz-reward-block-ready' : ''}">
          <div class="mgz-reward-block-title">
            <span class="mgz-reward-block-icon ${cp.day === MGZ_TOTAL_DAYS ? 'mgz-icon-gold' : 'mgz-icon-black'}">${MGZ_ICONS.gift}</span>
            Récompenses de palier ${ready ? `<span class="mgz-reward-block-sub mgz-reward-block-sub-ready">Prêt à récupérer</span>` : (daysLeft > 0 ? `<span class="mgz-reward-block-sub">(dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''})</span>` : '')}
          </div>
          ${rowsHtml}
          ${ready ? `<button class="mgz-reward-collect-btn" data-mgz-collect="${cp.day}">${finalReward > 0 ? `${MGZ_ICONS.gift} Récupérer ${finalReward} Nuggets` : 'OK'}</button>` : ''}
        </div>
      `;
      if (ready) {
        const collectBtn = container.querySelector('[data-mgz-collect]');
        if (collectBtn) collectBtn.addEventListener('click', () => {
          const freshClaimed = mgzLoadClaimed();
          freshClaimed[cp.day] = finalReward;
          mgzSaveClaimed(freshClaimed);
          if (finalReward > 0 && typeof window.cannelleEarnNuggets === 'function') {
            window.cannelleEarnNuggets(finalReward, `Palier ${cp.day} jours au quiz du jour`);
          }
          mgzRenderDailyHistory();
        });
      }
    }
    if (current) renderRewardBlock(document.getElementById('mgz-reward-panel-main'), current.index);
    else document.getElementById('mgz-reward-panel-main').innerHTML = '';

    const overviewToggle = document.getElementById('mgz-overview-toggle');
    const overviewSection = document.getElementById('mgz-overview-section');
    if (overviewToggle && overviewSection) {
      overviewToggle.addEventListener('click', () => {
        const isHidden = overviewSection.style.display === 'none';
        overviewSection.style.display = isHidden ? 'block' : 'none';
        overviewToggle.textContent = isHidden ? 'Masquer la vue d\'ensemble ▴' : "Voir la vue d'ensemble ▾";
      });
    }
  }

  /* ============================================================
     10. ÉCRAN D'ACCUEIL DES THÈMES
     ============================================================ */

  // Positions des 4 lumières, dans l'ordre où les thèmes remplissent la grille
  // (2 colonnes : haut-gauche, haut-droite, bas-gauche, bas-droite) — la couleur
  // de chacune vient directement des données du thème, jamais devinée.
  const MGZ_GLOW_POS = [
    { top: '0%', left: '0%' },
    { top: '0%', right: '0%' },
    { bottom: '0%', left: '0%' },
    { bottom: '0%', right: '0%' }
  ];

  function mgzRenderThemeGrid() {
    const grid = document.getElementById('mgz-theme-grid');
    const glowsWrap = document.getElementById('mgz-theme-glows');
    const themeKeys = Object.keys(MGZ_THEMES);
    if (glowsWrap) {
      glowsWrap.innerHTML = themeKeys.map((key, i) => {
        if (mgzThemeState(key).completed) return ''; // thème terminé : plus de lueur colorée derrière sa case grisée
        const pos = MGZ_GLOW_POS[i] || MGZ_GLOW_POS[MGZ_GLOW_POS.length - 1];
        const posCss = Object.entries(pos).map(([k, v]) => `${k}:${v};`).join('');
        return `<div class="mgz-theme-glow" style="--mgz-theme-color:${MGZ_THEMES[key].color || '#C97B3D'}; ${posCss}"></div>`;
      }).join('');
    }
    grid.innerHTML = themeKeys.map(key => {
      const t = MGZ_THEMES[key];
      const st = mgzThemeState(key);
      const total = t.questions.length;
      if (st.completed) {
        return `
        <div class="mgz-theme-card mgz-theme-card-done" data-mgz-theme="${key}" style="--mgz-theme-color:${t.color || '#C97B3D'};">
          <img src="images/quiz/${t.img}" alt="${mgzEscape(t.label)}" loading="lazy" decoding="async">
          <div class="mgz-theme-scrim"></div>
          <div class="mgz-theme-body">
            <div class="mgz-theme-name">${mgzEscape(t.label)}</div>
            <div class="mgz-theme-done-msg">${MGZ_ICONS.book} Terminé, rendez-vous dans la Bibliothèque pour le revoir</div>
          </div>
        </div>`;
      }
      return `
      <div class="mgz-theme-card" data-mgz-theme="${key}" style="--mgz-theme-color:${t.color || '#C97B3D'};">
        <img src="images/quiz/${t.img}" alt="${mgzEscape(t.label)}" loading="lazy" decoding="async">
        <div class="mgz-theme-scrim"></div>
        <div class="mgz-theme-body">
          <div class="mgz-theme-name">${mgzEscape(t.label)}</div>
          <div class="mgz-theme-best">
            <span class="mgz-theme-best-flame">${MGZ_ICONS.flame}</span>
            <div class="mgz-theme-best-bar"><div class="mgz-theme-best-fill" style="width:${(st.index / total * 100)}%;"></div></div>
            <span class="mgz-theme-best-num">${st.index}/${total}</span>
          </div>
          <div class="mgz-theme-record">
            <span class="mgz-theme-record-icon">${MGZ_ICONS.crown}</span>
            <span>Record série : ${st.bestStreak}/${total}</span>
          </div>
        </div>
      </div>`;
    }).join('');
    if (typeof wireImageFallback === 'function') {
      grid.querySelectorAll('img').forEach(wireImageFallback);
    }
    grid.querySelectorAll('[data-mgz-theme]').forEach(card => {
      const key = card.dataset.mgzTheme;
      if (mgzThemeState(key).completed) return; // carte inerte une fois le thème terminé
      card.addEventListener('click', () => mgzStartTheme(key));
    });
  }

  /* ============================================================
     11. JOUER UN GRAND THÈME
     ============================================================ */

  let mgzActiveTheme = null;
  // Fonction appelée par le bouton "retour" des vues secondaires (récap,
  // historique, leçons) : par défaut la Bibliothèque le redéfinit à chaque
  // fois qu'on y entre dans une de ces vues, pour qu'un vrai "retour en
  // arrière" ramène à la Bibliothèque plutôt que de sauter à l'accueil du
  // thème (comportement par défaut, utilisé quand on vient de la fin d'un
  // thème plutôt que de la Bibliothèque).
  let mgzReturnTo = null;

  // Construit un ordre de progression : facile d'abord, puis moyen, difficile, très
  // difficile, et enfin impossible — mais mélangé À L'INTÉRIEUR de chaque palier à
  // la toute première fois qu'on lance ce thème (l'ordre reste ensuite fixe tant
  // que le thème n'est pas entièrement terminé, puisqu'on n'y revient jamais deux
  // fois : pas de recommencement, juste une progression qui avance).
  const MGZ_LEVEL_ORDER = ['facile', 'moyen', 'difficile', 'très difficile', 'impossible'];
  // Ordre de jeu = exactement l'ordre d'écriture des questions dans le tableau
  // (voir MGZ_THEMES), niveau par niveau. Pas de mélange : ça garde le numéro
  // de chaque question stable d'une tentative à l'autre, ce qui correspond
  // directement au nom de fichier attendu pour son image (qN.png pour Géographie, qN.webp pour les autres thèmes).
  function mgzBuildProgressiveOrder(questions) {
    const order = [];
    MGZ_LEVEL_ORDER.forEach(level => {
      const indices = questions.map((q, i) => i).filter(i => (questions[i].level || 'moyen') === level);
      order.push(...indices);
    });
    return order;
  }

  // Message d'accueil de Cannelle : une seule fois, tous thèmes confondus —
  // pas un message différent à chaque nouveau thème. Détaille le fonctionnement
  // du quiz par thème (contrairement au tout premier message, qui se contente
  // d'une présentation générale sans entrer dans les mécaniques de jeu).
  const MGZ_THEME_INTRO_SEEN_KEY = 'cannelleQuizThemeIntroSeen';

  // Le message unique de bienvenue utilise le Chibi professeur (le même que
  // pour l'examen final), pas un chibi différent par thème.

  function mgzShowThemeIntro(key) {
    document.getElementById('mgz-onboard-modal').innerHTML = `
      <div class="mgz-onboard-banner mgz-theme-intro-banner">
        <div class="mgz-theme-intro-chibi"><img src="images/quiz/chibi-professeur.webp" alt="" onerror="this.remove()"></div>
      </div>
      <div class="mgz-onboard-body">
        <p>Dans chaque thème, les questions deviennent progressivement plus difficiles. Si jamais tu te trompes, ce n'est pas grave : ça remet juste ta <strong>série en cours</strong> à zéro, sans jamais te faire reculer ni recommencer depuis le début.</p>
        <p>Une fois un thème <strong>entièrement terminé</strong>, tu débloques le mode <strong>Revoir</strong> : tu pourras alors repasser librement sur les questions que tu veux, par niveau.</p>
        <p>Et à la fin de chaque thème, je te ferai un petit <strong>récapitulatif</strong> de ton parcours : ce que tu maîtrises déjà bien, et ce qui mérite encore un peu de révision.</p>
        <p>Une dernière chose avant de te lancer : ta vraie note ne vient pas de ces thèmes, mais d'un <strong>examen final</strong> que je te ferai passer une fois que tu les auras tous terminés. Ce sera ta seule chance, alors autant bien réviser ici avant.</p>
        <p>Et pendant que tu réponds, tu as le droit de chercher la <strong>définition d'un mot</strong> que tu ne connais pas, c'est la seule chose que je t'autorise, mais pas d'aller chercher directement la réponse : ça, c'est tricher !</p>
      </div>
      <button class="btn-primary mgz-onboard-close" id="mgz-onboard-close">C'est parti !</button>
    `;
    document.getElementById('mgz-onboard-close').addEventListener('click', () => {
      document.getElementById('mgz-onboard-overlay').classList.remove('active');
    }, { once: true });
    document.getElementById('mgz-onboard-overlay').classList.add('active');
    try { localStorage.setItem(MGZ_THEME_INTRO_SEEN_KEY, '1'); } catch (e) { /* silencieux */ }
  }

  function mgzStartTheme(key) {
    mgzActiveTheme = key;
    const st = mgzThemeState(key);
    const theme = MGZ_THEMES[key];
    const isBrandNew = !st.order;

    if (isBrandNew) {
      st.order = mgzBuildProgressiveOrder(theme.questions);
      st.index = 0;
      st.currentStreak = 0;
      st.answers = {};
      mgzSaveProgress();
    }
    document.getElementById('mgz-play-wrap').style.display = 'block';
    document.getElementById('mgz-play-wrap').style.setProperty('--mgz-theme-color', theme.color || '#C97B3D');
    document.getElementById('mgz-play-wrap').style.setProperty('--mgz-theme-color-dark', mgzDarken(theme.color || '#C97B3D', 55));
    document.getElementById('mgz-layout').style.display = 'none';
    if (st.completed) mgzRenderLibrary();
    else mgzRenderPlay();
    document.getElementById('mgz-play-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Le message d'accueil ne s'affiche que la toute première fois qu'on
    // entre dans un thème, tous thèmes confondus — jamais une deuxième fois.
    let introSeen = false;
    try { introSeen = localStorage.getItem(MGZ_THEME_INTRO_SEEN_KEY) === '1'; } catch (e) { /* silencieux */ }
    if (isBrandNew && !introSeen) mgzShowThemeIntro(key);
  }

  function mgzBackToThemeHome() {
    document.getElementById('mgz-play-wrap').style.display = 'none';
    document.getElementById('mgz-layout').style.display = '';
    mgzRenderThemeGrid();
    mgzRenderDailyHistory();
    mgzRenderExamCard();
    mgzRenderLibraryCard();
  }

  // Petit effet discret (pas de récompense, juste un pouls visuel) joué sur le
  // chip de record dès qu'on vient de le battre en direct.
  function mgzPulseRecord() {
    const chip = document.querySelector('.mgz-play-best-chip');
    if (!chip) return;
    chip.classList.remove('mgz-record-pulse');
    void chip.offsetWidth;
    chip.classList.add('mgz-record-pulse');
  }

  function mgzRenderPlay() {
    const theme = MGZ_THEMES[mgzActiveTheme];
    const st = mgzThemeState(mgzActiveTheme);
    const total = theme.questions.length;
    const qIndex = st.order[st.index];
    const question = theme.questions[qIndex];

    const wrap = document.getElementById('mgz-play-wrap');
    wrap.innerHTML = `
      <div class="mgz-play-header">
        <button class="mgz-play-back" id="mgz-play-back">← Retour aux thèmes</button>
        <div class="mgz-play-header-main">
          <div class="mgz-play-theme-label">${mgzEscape(theme.label)}</div>
        </div>
        <div class="mgz-play-qcount">Question ${st.index + 1} / ${total}</div>
        <div class="mgz-play-bar"><div class="mgz-play-bar-fill" style="width:${(st.index / total * 100)}%;"></div></div>
      </div>
      <div class="mgz-play-content">
        <div class="mgz-play-stats-row">
          <div class="mgz-play-best-chip">${MGZ_ICONS.crown} Record : ${st.bestStreak} / ${total}</div>
          <div class="mgz-play-best-chip mgz-play-streak-chip">${MGZ_ICONS.flame} Série : ${st.currentStreak}</div>
        </div>
        <div class="mgz-play-question">${mgzEscape(question.q)}</div>
        <div class="mgz-play-options" id="mgz-play-options">
          ${question.options.map((opt, i) => `<button class="mgz-play-option" data-mgz-answer="${i}"><span class="mgz-play-opt-letter">${String.fromCharCode(65 + i)}</span><span class="mgz-play-opt-text">${mgzEscape(opt)}</span></button>`).join('')}
        </div>
      </div>
    `;
    document.getElementById('mgz-play-back').addEventListener('click', mgzBackToThemeHome);
    document.getElementById('mgz-play-options').querySelectorAll('[data-mgz-answer]').forEach(btn => {
      btn.addEventListener('click', () => mgzAnswer(parseInt(btn.dataset.mgzAnswer, 10), question, qIndex));
    });
  }

  function mgzAnswer(chosenIndex, question, qIndex) {
    const buttons = document.querySelectorAll('#mgz-play-options [data-mgz-answer]');
    buttons.forEach(btn => {
      btn.disabled = true;
      const i = parseInt(btn.dataset.mgzAnswer, 10);
      if (i === question.correct) btn.classList.add('correct');
      else if (i === chosenIndex) btn.classList.add('incorrect');
    });

    const st = mgzThemeState(mgzActiveTheme);
    const total = MGZ_THEMES[mgzActiveTheme].questions.length;
    const isCorrect = chosenIndex === question.correct;
    st.answers[qIndex] = isCorrect;

    let brokeRecord = false;
    if (isCorrect) {
      st.currentStreak++;
      if (st.currentStreak > st.bestStreak) { st.bestStreak = st.currentStreak; brokeRecord = true; }
    } else {
      st.currentStreak = 0;
    }
    st.index++;
    if (st.index >= total) {
      st.completed = true;
      if (!st.firstCompletionAnswers) st.firstCompletionAnswers = Object.assign({}, st.answers);
    }
    mgzSaveProgress();
    if (brokeRecord) mgzPulseRecord();

    const onNext = st.index >= total ? () => mgzShowThemeEnd() : () => mgzRenderPlay();

    // Petit temps de battement pour laisser voir la couleur de la réponse avant que
    // le panneau d'explication ne s'ouvre par-dessus.
    setTimeout(() => mgzOpenExplain(question, qIndex, isCorrect, st, total, onNext), 500);
  }

  // Panneau d'explication à part entière (pas juste une ligne sous les réponses) :
  // le bouton "Question suivante" n'apparaît qu'après 10 secondes, pour qu'on ait
  // vraiment le temps de lire — c'est tout l'intérêt du quiz, apprendre quelque
  // chose, qu'on se soit trompé ou non.
  function mgzOpenExplain(question, qIndex, isCorrect, st, total, onNext) {
    const modal = document.getElementById('mgz-explain-modal');
    const theme = MGZ_THEMES[mgzActiveTheme];
    const isEnd = st.index >= total;
    modal.style.setProperty('--mgz-theme-color', theme.color || '#C97B3D');
    modal.style.setProperty('--mgz-theme-color-dark', mgzDarken(theme.color || '#C97B3D', 55));
    modal.innerHTML = `
      <div class="mgz-explain-banner ${isCorrect ? 'is-correct' : 'is-incorrect'}">
        <div class="mgz-explain-verdict">${isCorrect ? 'Vrai' : 'Faux'}</div>
      </div>
      <div class="mgz-explain-body">
        <div class="mgz-explain-chibi-wrap">
          <img src="images/quiz/chibi-${mgzActiveTheme}.webp" class="mgz-explain-chibi mgz-explain-chibi-inside" alt="Cannelle" decoding="async">
          <img src="images/quiz/chibi-${mgzActiveTheme}.webp" class="mgz-explain-chibi mgz-explain-chibi-outside" alt="" decoding="async">
        </div>
        ${mgzLessonImageHtml(mgzActiveTheme, qIndex)}
        <div class="mgz-explain-callout">
          <div class="mgz-explain-callout-label">Leçon n°${st.index}</div>
          <p class="mgz-explain-text">${mgzFormatExplain(question.explain)}</p>
        </div>
        <div class="mgz-explain-wait" id="mgz-explain-wait">Question suivante dans <span id="mgz-explain-count">10</span>...</div>
        <button class="btn-primary mgz-explain-next" id="mgz-explain-next" style="display:none;">
          ${isEnd ? 'Voir le résultat →' : 'Question suivante →'}
        </button>
      </div>
    `;
    if (typeof wireImageFallback === 'function') {
      modal.querySelectorAll('.mgz-explain-chibi').forEach(wireImageFallback);
    }
    mgzWireLessonImages(modal);
    document.getElementById('mgz-explain-overlay').classList.add('active');

    let remaining = 10;
    const countEl = document.getElementById('mgz-explain-count');
    const timer = setInterval(() => {
      remaining--;
      if (remaining <= 0) {
        clearInterval(timer);
        document.getElementById('mgz-explain-wait').style.display = 'none';
        const nextBtn = document.getElementById('mgz-explain-next');
        nextBtn.style.display = 'inline-block';
        nextBtn.addEventListener('click', () => {
          document.getElementById('mgz-explain-overlay').classList.remove('active');
          onNext();
        });
      } else if (countEl) {
        countEl.textContent = remaining;
      }
    }, 1000);
  }

  function mgzShowThemeEnd() {
    const theme = MGZ_THEMES[mgzActiveTheme];
    const st = mgzThemeState(mgzActiveTheme);
    const total = theme.questions.length;
    const wrap = document.getElementById('mgz-play-wrap');
    wrap.innerHTML = `
      <div class="mgz-end-icon">${MGZ_ICONS.trophy}</div>
      <div class="mgz-end-title">Thème terminé !</div>
      <p class="mgz-end-text">Record de série : ${st.bestStreak} / ${total}. La Bibliothèque est débloquée pour ce thème !</p>
      <div class="mgz-end-actions">
        <button class="btn-outline" id="mgz-end-recap">Voir mon récapitulatif</button>
        <button class="btn-outline" id="mgz-end-history">Historique de ma 1ère tentative</button>
        <button class="btn-outline" id="mgz-end-lessons">Voir toutes les leçons</button>
        <button class="btn-primary" id="mgz-end-back">Retour aux thèmes</button>
      </div>
    `;
    document.getElementById('mgz-end-recap').addEventListener('click', () => { mgzReturnTo = mgzShowThemeEnd; mgzRenderRecap(mgzActiveTheme); });
    document.getElementById('mgz-end-history').addEventListener('click', () => { mgzReturnTo = mgzShowThemeEnd; mgzRenderHistoryReview(mgzActiveTheme); });
    document.getElementById('mgz-end-lessons').addEventListener('click', () => { mgzReturnTo = mgzShowThemeEnd; mgzRenderLessonBrowse(mgzActiveTheme); });
    document.getElementById('mgz-end-back').addEventListener('click', mgzBackToThemeHome);
  }

  // Outil réservé au mode créateur (voir creator.js) : termine instantanément un
  // thème (questions restantes tirées au hasard réussi/raté), pour tester le
  // mode Revoir et l'écran de fin sans répondre à 90-100 questions à la main.
  window.cannelleQuizFinishTheme = function (key) {
    const theme = MGZ_THEMES[key];
    if (!theme) return { ok: false, reason: 'unknown-theme' };
    const st = mgzThemeState(key);
    const total = theme.questions.length;
    if (st.completed) return { ok: false, reason: 'already-done', total };
    if (!st.order) {
      st.order = mgzBuildProgressiveOrder(theme.questions);
      st.index = 0;
      st.currentStreak = 0;
      st.answers = {};
    }
    while (st.index < total) {
      const qIndex = st.order[st.index];
      const isCorrect = Math.random() < 0.7; // taux plausible pour du contenu de test
      st.answers[qIndex] = isCorrect;
      if (isCorrect) {
        st.currentStreak++;
        if (st.currentStreak > st.bestStreak) st.bestStreak = st.currentStreak;
      } else {
        st.currentStreak = 0;
      }
      st.index++;
    }
    st.completed = true;
    if (!st.firstCompletionAnswers) st.firstCompletionAnswers = Object.assign({}, st.answers);
    mgzSaveProgress();
    mgzRenderThemeGrid();
    mgzRenderLibraryCard();
    return { ok: true, bestStreak: st.bestStreak, total };
  };

  /* ============================================================
     11 bis. BIBLIOTHÈQUE, débloquée dès qu'AU MOINS UN thème est
     terminé (pas besoin des 4). Depuis là, pour chaque thème déjà
     terminé : revoir l'historique figé de la toute première tentative
     (bonnes/mauvaises réponses telles qu'elles étaient à l'époque),
     parcourir toutes les leçons librement (sans avoir à répondre), ou
     relancer une toute nouvelle série sur ce thème pour tenter de
     battre son record.
     ============================================================ */

  function mgzLevelLabel(level) {
    return level.charAt(0).toUpperCase() + level.slice(1);
  }

  function mgzAllThemesCompleted() {
    return Object.keys(MGZ_THEMES).every(k => mgzThemeState(k).completed);
  }

  function mgzAnyThemeCompleted() {
    return Object.keys(MGZ_THEMES).some(k => mgzThemeState(k).completed);
  }

  function mgzRenderLibraryCard() {
    const card = document.getElementById('mgz-library-card');
    if (!card) return;
    card.classList.remove('mgz-library-card-locked');
    if (!mgzAnyThemeCompleted()) {
      card.classList.add('mgz-library-card-locked');
      card.innerHTML = `
        <img class="mgz-library-card-bg" src="images/quiz/banniere-bibliotheque.webp" alt="" onerror="this.remove()">
        <div class="mgz-library-card-content">
          <div class="mgz-library-card-title">Bibliothèque</div>
          <p class="mgz-library-card-text">Termine au moins un grand thème pour la débloquer : tu pourras y revoir tes leçons et ton historique de la première fois, thème par thème.</p>
        </div>
      `;
      return;
    }
    card.innerHTML = `
      <img class="mgz-library-card-bg" src="images/quiz/banniere-bibliotheque.webp" alt="" onerror="this.remove()">
      <div class="mgz-library-card-content">
        <div class="mgz-library-card-title">Bibliothèque</div>
        <p class="mgz-library-card-text">Retrouve ici les thèmes déjà terminés : relis tes leçons, ou ton historique de ta toute première tentative.</p>
        <button class="btn-primary" id="mgz-library-open-btn">Ouvrir la bibliothèque</button>
      </div>
    `;
    document.getElementById('mgz-library-open-btn').addEventListener('click', mgzRenderLibrary);
  }


  function mgzRenderLibrary() {
    document.getElementById('mgz-play-wrap').style.display = 'block';
    document.getElementById('mgz-layout').style.display = 'none';
    const wrap = document.getElementById('mgz-play-wrap');
    wrap.style.setProperty('--mgz-theme-color', '#8B5A2B');
    wrap.style.setProperty('--mgz-theme-color-dark', '#4A3618');
    wrap.innerHTML = `
      <div class="mgz-play-header mgz-play-header-has-img">
        <img class="mgz-play-header-bg" src="images/quiz/banniere-bibliotheque.webp" alt="" onerror="this.remove()">
        <button class="mgz-play-back" id="mgz-play-back">← Retour aux thèmes</button>
        <div class="mgz-play-header-main">
          <div class="mgz-play-theme-label">${MGZ_ICONS.book} Bibliothèque</div>
        </div>
      </div>
      <div class="mgz-play-content mgz-library-list">
        ${Object.keys(MGZ_THEMES).map(key => {
          const theme = MGZ_THEMES[key];
          const st = mgzThemeState(key);
          const total = theme.questions.length;
          if (!st.completed) {
            return `
              <div class="mgz-library-entry-locked">
                <div class="mgz-library-entry-name">${mgzEscape(theme.label)}</div>
                <div class="mgz-library-entry-locked-text">${MGZ_ICONS.lock} Termine ce thème pour le débloquer ici (${st.index}/${total} pour l'instant).</div>
              </div>`;
          }
          return `
            <div class="mgz-library-entry" style="--mgz-theme-color:${theme.color || '#C97B3D'};">
              <img class="mgz-library-entry-bg" src="images/quiz/${theme.img}" alt="" loading="lazy" decoding="async">
              <div class="mgz-library-entry-scrim"></div>
              <div class="mgz-library-entry-name">${mgzEscape(theme.label)}</div>
              <div class="mgz-library-entry-main">
                <div class="mgz-library-entry-record">${MGZ_ICONS.crown} Record : ${st.bestStreak} / ${total}</div>
                <div class="mgz-library-entry-actions">
                  <button class="btn-outline" data-mgz-lib-action="recap" data-mgz-lib-theme="${key}">${MGZ_ICONS.crown} Voir mon récapitulatif</button>
                  <button class="btn-outline" data-mgz-lib-action="history" data-mgz-lib-theme="${key}">${MGZ_ICONS.calendar} Historique de ma 1ère tentative</button>
                  <button class="btn-outline" data-mgz-lib-action="lessons" data-mgz-lib-theme="${key}">${MGZ_ICONS.book} Voir toutes les leçons</button>
                </div>
              </div>
            </div>`;
        }).join('')}
      </div>
    `;
    if (typeof wireImageFallback === 'function') {
      wrap.querySelectorAll('.mgz-library-entry-bg').forEach(wireImageFallback);
    }
    document.getElementById('mgz-play-back').addEventListener('click', mgzBackToThemeHome);
    wrap.querySelectorAll('[data-mgz-lib-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.mgzLibTheme;
        const action = btn.dataset.mgzLibAction;
        mgzActiveTheme = key;
        const theme = MGZ_THEMES[key];
        wrap.style.setProperty('--mgz-theme-color', theme.color || '#C97B3D');
        wrap.style.setProperty('--mgz-theme-color-dark', mgzDarken(theme.color || '#C97B3D', 55));
        // Vu qu'on vient de la Bibliothèque, un vrai "retour" doit y ramener,
        // pas repartir à l'accueil du thème.
        mgzReturnTo = mgzRenderLibrary;
        if (action === 'recap') mgzRenderRecap(key);
        else if (action === 'history') mgzRenderHistoryReview(key);
        else if (action === 'lessons') mgzRenderLessonBrowse(key);
      });
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
    wrap.scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  // Historique figé de la toute première tentative sur ce thème : les bonnes et
  // mauvaises réponses telles qu'elles étaient à l'époque, jamais modifiées par
  // une série rejouée depuis (voir firstCompletionAnswers, capturé une seule
  // fois dans mgzAnswer).
  function mgzRenderHistoryReview(key) {
    const theme = MGZ_THEMES[key];
    const st = mgzThemeState(key);
    const answers = st.firstCompletionAnswers || {};
    const wrap = document.getElementById('mgz-play-wrap');

    const byLevel = {};
    MGZ_LEVEL_ORDER.forEach(l => { byLevel[l] = []; });
    theme.questions.forEach((q, i) => {
      const lvl = byLevel[q.level] ? q.level : 'moyen';
      byLevel[lvl].push(i);
    });
    let activeLevel = MGZ_LEVEL_ORDER.find(l => byLevel[l].length);

    wrap.innerHTML = `
      <div class="mgz-play-header">
        <button class="mgz-play-back" id="mgz-play-back">← Retour</button>
        <div class="mgz-play-header-main">
          <div class="mgz-play-theme-label">${mgzEscape(theme.label)}, Historique de ta 1ère tentative</div>
        </div>
      </div>
      <div class="mgz-play-content">
        <div class="mgz-lesson-levels" id="mgz-lesson-levels"></div>
        <div class="mgz-lesson-numbers" id="mgz-lesson-numbers"></div>
        <div id="mgz-lesson-view"></div>
      </div>
    `;
    document.getElementById('mgz-play-back').addEventListener('click', mgzReturnTo || mgzBackToThemeHome);

    function renderLevels() {
      const bar = document.getElementById('mgz-lesson-levels');
      bar.innerHTML = MGZ_LEVEL_ORDER.filter(l => byLevel[l].length).map(l =>
        `<button class="mgz-lesson-level-btn ${l === activeLevel ? 'active' : ''}" data-mgz-level="${l}">${mgzLevelLabel(l)}</button>`
      ).join('');
      bar.querySelectorAll('[data-mgz-level]').forEach(btn => {
        btn.addEventListener('click', () => { activeLevel = btn.dataset.mgzLevel; renderLevels(); renderNumbers(); });
      });
    }
    function renderNumbers() {
      const indices = byLevel[activeLevel];
      const grid = document.getElementById('mgz-lesson-numbers');
      grid.innerHTML = indices.map((qi, n) => {
        const status = answers[qi];
        const cls = status === true ? 'ok' : status === false ? 'ko' : '';
        return `<button class="mgz-lesson-num ${cls}" data-mgz-qi="${qi}">${n + 1}</button>`;
      }).join('');
      grid.querySelectorAll('[data-mgz-qi]').forEach(btn => {
        btn.addEventListener('click', () => showQuestion(parseInt(btn.dataset.mgzQi, 10)));
      });
      showQuestion(indices[0]);
    }
    function showQuestion(qi) {
      document.querySelectorAll('#mgz-lesson-numbers .mgz-lesson-num').forEach(b => {
        b.classList.toggle('active', parseInt(b.dataset.mgzQi, 10) === qi);
      });
      const question = theme.questions[qi];
      const status = answers[qi];
      document.getElementById('mgz-lesson-view').innerHTML = `
        ${status === true ? `<div class="mgz-review-pastille ok">✓ Réussie</div>` : status === false ? `<div class="mgz-review-pastille ko">✗ Ratée</div>` : ''}
        <div class="mgz-play-question">${mgzEscape(question.q)}</div>
        <div class="mgz-play-options">
          ${question.options.map((opt, i) => `<div class="mgz-play-option${i === question.correct ? ' correct' : ''}" style="pointer-events:none;"><span class="mgz-play-opt-letter">${String.fromCharCode(65 + i)}</span><span class="mgz-play-opt-text">${mgzEscape(opt)}</span></div>`).join('')}
        </div>
        ${mgzLessonImageHtml(key, qi)}
        <div class="mgz-review-callout">
          <div class="mgz-explain-callout-label">Leçon n°${qi + 1}</div>
          <p class="mgz-review-explain">${mgzFormatExplain(question.explain)}</p>
        </div>
      `;
      mgzWireLessonImages(document.getElementById('mgz-lesson-view'));
    }
    renderLevels();
    renderNumbers();
  }

  // Récapitulatif de fin de thème : appréciation de Cannelle par catégorie
  // (uniquement pour les thèmes catégorisés, voir MGZ_CATEGORY_LABELS) et
  // liste des questions ratées lors de la première tentative, avec la bonne
  // réponse. Toujours basé sur firstCompletionAnswers, jamais modifié par la
  // suite : c'est un instantané de la toute première fois.
  function mgzRenderRecap(key) {
    const theme = MGZ_THEMES[key];
    const st = mgzThemeState(key);
    const answers = st.firstCompletionAnswers || st.answers || {};
    const wrap = document.getElementById('mgz-play-wrap');
    const catLabels = MGZ_CATEGORY_LABELS[key];

    const totalAnswered = Object.keys(answers).length;
    const totalCorrect = Object.values(answers).filter(Boolean).length;
    const overallRate = totalAnswered ? totalCorrect / totalAnswered : 0;

    // Une seule phrase composée : ouverture selon le score global, puis le
    // point fort et le point faible mêlés dans la même phrase — jamais une
    // fiche par catégorie. Le cas "sans-faute" et le cas "vrai point de
    // rupture" ont chacun leur propre ton, distinct d'un simple contraste.
    const tierOverall = mgzTierFor(overallRate);
    let recapSentence = mgzPickRandom(MGZ_RECAP_OPENERS[tierOverall]);
    if (catLabels && tierOverall !== 'parfait') {
      const byCat = {};
      theme.questions.forEach((q, i) => {
        if (!q.cat || answers[i] === undefined) return;
        if (!byCat[q.cat]) byCat[q.cat] = { correct: 0, total: 0 };
        byCat[q.cat].total++;
        if (answers[i]) byCat[q.cat].correct++;
      });
      const rated = Object.keys(byCat)
        .map(k => ({ key: k, rate: byCat[k].correct / byCat[k].total }))
        .sort((a, b) => b.rate - a.rate);
      if (rated.length >= 2) {
        const best = rated[0];
        const worst = rated[rated.length - 1];
        const gap = best.rate - worst.rate;
        if (best.key === worst.key || gap < 0.15) {
          recapSentence += ' ' + mgzPickRandom(MGZ_RECAP_STEADY);
        } else if (worst.rate < 0.3) {
          // Un vrai point de rupture : Cannelle rebondit dessus plus franchement.
          recapSentence += ' ' + mgzPickRandom(MGZ_RECAP_STRONG[best.key]) + ', ' + mgzPickRandom(MGZ_RECAP_WEAK_SEVERE[worst.key]) + '.';
        } else {
          recapSentence += ' ' + mgzPickRandom(MGZ_RECAP_STRONG[best.key]) + ', ' + mgzPickRandom(MGZ_RECAP_WEAK[worst.key]) + '.';
        }
      } else if (rated.length === 1) {
        recapSentence += ' ' + mgzPickRandom(MGZ_RECAP_STRONG[rated[0].key]) + '.';
      }
    }
    recapSentence += ' ' + mgzPickRandom(MGZ_RECAP_CLOSERS);

    const missedIndices = Object.keys(answers).filter(i => !answers[i]).map(Number).sort((a, b) => a - b);
    const missedHtml = missedIndices.length
      ? missedIndices.map(i => {
          const q = theme.questions[i];
          if (!q) return '';
          return `
            <div class="mgz-recap-missed-item">
              <div class="mgz-recap-missed-q">${mgzEscape(q.q)}</div>
              <div class="mgz-recap-missed-a">Bonne réponse : <strong>${mgzEscape(q.options[q.correct])}</strong></div>
            </div>`;
        }).join('')
      : `<div class="mgz-recap-none">Aucune question ratée, sans-faute !</div>`;

    wrap.innerHTML = `
      <div class="mgz-play-header">
        <button class="mgz-play-back" id="mgz-play-back">← Retour</button>
        <div class="mgz-play-header-main">
          <div class="mgz-play-theme-label">${mgzEscape(theme.label)}, Récapitulatif</div>
        </div>
      </div>
      <div class="mgz-play-content">
        <div class="mgz-recap-intro">${mgzEscape(recapSentence)} Tu as répondu correctement à ${totalCorrect} question${totalCorrect > 1 ? 's' : ''} sur ${totalAnswered} lors de ta première tentative.</div>
        <div class="mgz-recap-missed-title">Les questions ratées, avec la bonne réponse</div>
        ${missedHtml}
      </div>
    `;
    document.getElementById('mgz-play-back').addEventListener('click', mgzReturnTo || mgzBackToThemeHome);
  }

  // Mode leçons : les mêmes questions, mais SANS répondre — la bonne réponse est
  // déjà visible, avec son explication. Pur mode lecture, disponible sur
  // TOUTES les questions du thème (pas seulement celles déjà répondues).
  function mgzRenderLessonBrowse(key) {
    const theme = MGZ_THEMES[key];
    const wrap = document.getElementById('mgz-play-wrap');

    const byLevel = {};
    MGZ_LEVEL_ORDER.forEach(l => { byLevel[l] = []; });
    theme.questions.forEach((q, i) => {
      const lvl = byLevel[q.level] ? q.level : 'moyen';
      byLevel[lvl].push(i);
    });
    let activeLevel = MGZ_LEVEL_ORDER.find(l => byLevel[l].length);

    wrap.innerHTML = `
      <div class="mgz-play-header">
        <button class="mgz-play-back" id="mgz-play-back">← Retour</button>
        <div class="mgz-play-header-main">
          <div class="mgz-play-theme-label">${mgzEscape(theme.label)}, Toutes les leçons</div>
        </div>
      </div>
      <div class="mgz-play-content">
        <div class="mgz-lesson-levels" id="mgz-lesson-levels"></div>
        <div class="mgz-lesson-numbers" id="mgz-lesson-numbers"></div>
        <div id="mgz-lesson-view"></div>
      </div>
    `;
    document.getElementById('mgz-play-back').addEventListener('click', mgzReturnTo || mgzBackToThemeHome);

    function renderLevels() {
      const bar = document.getElementById('mgz-lesson-levels');
      bar.innerHTML = MGZ_LEVEL_ORDER.filter(l => byLevel[l].length).map(l =>
        `<button class="mgz-lesson-level-btn ${l === activeLevel ? 'active' : ''}" data-mgz-level="${l}">${mgzLevelLabel(l)}</button>`
      ).join('');
      bar.querySelectorAll('[data-mgz-level]').forEach(btn => {
        btn.addEventListener('click', () => { activeLevel = btn.dataset.mgzLevel; renderLevels(); renderNumbers(); });
      });
    }
    function renderNumbers() {
      const indices = byLevel[activeLevel];
      const grid = document.getElementById('mgz-lesson-numbers');
      grid.innerHTML = indices.map((qi, n) => `<button class="mgz-lesson-num" data-mgz-qi="${qi}">${n + 1}</button>`).join('');
      grid.querySelectorAll('[data-mgz-qi]').forEach(btn => {
        btn.addEventListener('click', () => showQuestion(parseInt(btn.dataset.mgzQi, 10)));
      });
      showQuestion(indices[0]);
    }
    function showQuestion(qi) {
      document.querySelectorAll('#mgz-lesson-numbers .mgz-lesson-num').forEach(b => {
        b.classList.toggle('active', parseInt(b.dataset.mgzQi, 10) === qi);
      });
      const question = theme.questions[qi];
      document.getElementById('mgz-lesson-view').innerHTML = `
        <div class="mgz-play-question">${mgzEscape(question.q)}</div>
        ${mgzLessonImageHtml(key, qi)}
        <div class="mgz-review-callout">
          <div class="mgz-explain-callout-label">Leçon n°${qi + 1}</div>
          <p class="mgz-review-explain">${mgzFormatExplain(question.explain)}</p>
        </div>
      `;
      mgzWireLessonImages(document.getElementById('mgz-lesson-view'));
    }
    renderLevels();
    renderNumbers();
  }


  /* ============================================================
     11 ter. EXAMEN FINAL — une seule tentative, jamais rejouable.
     25 questions par thème (100 au total), tirées uniquement parmi
     les niveaux moyen à impossible, réparties le plus également
     possible entre ces 4 niveaux. C'est ce score qui alimente la
     vraie note finale (voir mgzOverallScore) — les grands thèmes ne
     servent, eux, qu'à réviser sans enjeu.
     ============================================================ */

  const MGZ_EXAM_LEVELS = ['moyen', 'difficile', 'très difficile', 'impossible'];
  const MGZ_EXAM_PER_THEME = 25;
  let mgzExamQuestions = null;
  let mgzExamIndex = 0;
  let mgzExamCorrect = 0;
  let mgzExamAnswers = []; // { themeKey, qIndex, chosen } pour chaque question, dans l'ordre posé — sert à la correction
  let mgzExamTimerInterval = null;
  let mgzExamCountdownInterval = null;
  const MGZ_EXAM_SECONDS = 30;

  function mgzPickExamQuestionsForTheme(theme) {
    const byLevel = {};
    MGZ_EXAM_LEVELS.forEach(l => { byLevel[l] = []; });
    theme.questions.forEach((q, i) => { if (byLevel[q.level]) byLevel[q.level].push(i); });
    const base = Math.floor(MGZ_EXAM_PER_THEME / MGZ_EXAM_LEVELS.length);
    const remainder = MGZ_EXAM_PER_THEME - base * MGZ_EXAM_LEVELS.length;
    // Le(s) niveau(x) qui reçoit(vent) la question en plus change(nt) à chaque
    // génération, pour ne jamais avantager toujours le même.
    const bonusLevels = mgzShuffle(MGZ_EXAM_LEVELS.slice()).slice(0, remainder);
    let picked = [];
    MGZ_EXAM_LEVELS.forEach(l => {
      const count = base + (bonusLevels.includes(l) ? 1 : 0);
      picked.push(...mgzShuffle(byLevel[l]).slice(0, count));
    });
    return mgzShuffle(picked);
  }

  function mgzBuildExamQuestions() {
    let all = [];
    Object.keys(MGZ_THEMES).forEach(key => {
      const theme = MGZ_THEMES[key];
      mgzPickExamQuestionsForTheme(theme).forEach(qi => {
        all.push({ themeKey: key, qIndex: qi, question: theme.questions[qi] });
      });
    });
    // Les 100 questions sont mélangées entre les 4 thèmes, pas données dans
    // l'ordre (25 animaux, puis 25 géographie...) : impossible de deviner
    // à l'avance sur quel thème portera la question suivante.
    return mgzShuffle(all);
  }

  const MGZ_EXAM_PREVIEW_KEY = 'cannelleQuizExamPreviewMode';
  function mgzExamPreviewActive() {
    try { return localStorage.getItem(MGZ_EXAM_PREVIEW_KEY) === '1'; } catch (e) { return false; }
  }

  function mgzRenderExamCard() {
    const exam = mgzLoadExamResult();
    const card = document.getElementById('mgz-exam-card');
    card.classList.remove('mgz-exam-card-locked', 'mgz-exam-card-ready');
    clearInterval(mgzExamCountdownInterval);

    const history = mgzLoadExamHistory();

    // Petit utilitaire, appelé dans les deux cas où il n'y a plus rien à
    // faire passer (ni tentative en cours, ni fenêtre de rattrapage active) :
    // montre l'historique s'il y a au moins une tentative terminée à se
    // mettre sous la dent, sinon cache l'icône comme avant ce changement.
    function showHistoryOrHide() {
      if (!history.length) { card.style.display = 'none'; return; }
      card.style.display = '';
      card.innerHTML = `
        <img class="mgz-exam-card-bg" src="images/quiz/banniere-examen.webp" alt="" onerror="this.remove()">
        <div class="mgz-exam-card-content">
          <div class="mgz-exam-card-title">Examen final</div>
          <p class="mgz-exam-card-text">${history.length > 1 ? 'Retrouve tes deux tentatives : examen initial et rattrapage.' : 'Retrouve ton résultat et la correction détaillée.'}</p>
          <button class="btn-primary" id="mgz-exam-history-btn">Voir mes résultats</button>
        </div>
      `;
      document.getElementById('mgz-exam-history-btn').addEventListener('click', mgzRenderExamHistory);
    }

    if (exam) {
      // Un résultat "officiel" est actuellement enregistré (tentative en
      // cours de comptage pour la note, rattrapage pas encore débloqué) :
      // jamais l'écran "passer l'examen" ici, seulement l'historique s'il y
      // a quelque chose à montrer (sinon, cas d'un abandon, rien à corriger).
      showHistoryOrHide();
      return;
    }

    let retakeMissed = false;
    try { retakeMissed = localStorage.getItem('cannelleExamRetakeMissed') === '1'; } catch (e) { /* silencieux */ }
    if (retakeMissed) {
      // La fenêtre de 24h du rattrapage s'est refermée sans qu'il n'ait été
      // retenté : plus aucune nouvelle occasion de le repasser, mais
      // l'historique de la tentative déjà faite reste consultable.
      showHistoryOrHide();
      return;
    }
    card.style.display = '';

    const themeKeys = Object.keys(MGZ_THEMES);
    const doneCount = themeKeys.filter(k => mgzThemeState(k).completed).length;
    const daysPlayed = Object.keys(mgzDailyLog).length;

    // Mode aperçu créateur (voir cannelleQuizPreviewRetake) : on saute les
    // deux vérifications ci-dessous sans toucher aux vraies données de
    // progression (thèmes, quiz du jour) — juste pour voir à quoi ressemble
    // l'écran "prêt" et les dialogues, sans avoir à tout refaire pour de vrai.
    if (!mgzExamPreviewActive() && doneCount < themeKeys.length) {
      // Verrouillé tant que les 4 grands thèmes ne sont pas terminés à 100%.
      card.classList.add('mgz-exam-card-locked');
      card.innerHTML = `
        <img class="mgz-exam-card-bg" src="images/quiz/banniere-examen.webp" alt="" onerror="this.remove()">
        <div class="mgz-exam-card-content">
          <div class="mgz-exam-card-title">Examen final</div>
          <p class="mgz-exam-card-text">Termine les 4 grands thèmes pour débloquer l'examen final (${doneCount}/${themeKeys.length} pour l'instant).</p>
        </div>
      `;
      return;
    }

    if (!mgzExamPreviewActive() && daysPlayed < MGZ_PALIER_SIZE) {
      // Les 4 thèmes sont finis, mais la note finale intègre aussi le quiz du
      // jour (20%) : on attend au moins un premier palier de jours joués pour
      // que ce taux de réussite ait un minimum de sens, plutôt qu'un seul jour
      // (bon ou mauvais) qui déciderait à lui seul de 20% de la note.
      card.classList.add('mgz-exam-card-locked');
      card.innerHTML = `
        <img class="mgz-exam-card-bg" src="images/quiz/banniere-examen.webp" alt="" onerror="this.remove()">
        <div class="mgz-exam-card-content">
          <div class="mgz-exam-card-title">Examen final</div>
          <p class="mgz-exam-card-text">Encore un peu de patience : réponds au quiz du jour pendant ${MGZ_PALIER_SIZE} jours au moins (${daysPlayed}/${MGZ_PALIER_SIZE} pour l'instant) avant de pouvoir passer l'examen, la note finale en tient compte, il faut un minimum de jours joués pour que ce soit juste.</p>
        </div>
      `;
      return;
    }

    // Les 4 thèmes sont terminés et le premier palier de jours joués est
    // atteint : l'examen redevient disponible et brille.
    let retakeWindowEnd = null;
    try { retakeWindowEnd = parseInt(localStorage.getItem('cannelleExamRetakeWindowEnd') || '', 10) || null; } catch (e) { /* silencieux */ }
    const inRetakeWindow = retakeWindowEnd && Date.now() < retakeWindowEnd;

    card.classList.add('mgz-exam-card-ready');
    card.innerHTML = `
      <img class="mgz-exam-card-bg" src="images/quiz/banniere-examen.webp" alt="" onerror="this.remove()">
      <div class="mgz-exam-card-content">
        <div class="mgz-exam-card-title">Examen final</div>
        <p class="mgz-exam-card-text">25 questions tirées au hasard dans chaque thème (niveaux moyen à impossible), 100 au total. Une seule tentative possible : mieux vaut bien réviser les thèmes avant de le lancer !</p>
        ${inRetakeWindow ? `<div class="mgz-exam-retake-countdown" id="mgz-exam-retake-countdown"></div>` : ''}
        <button class="btn-primary" id="mgz-exam-start-btn">Passer l'examen final</button>
      </div>
    `;
    document.getElementById('mgz-exam-start-btn').addEventListener('click', mgzShowExamIntro);

    if (inRetakeWindow) {
      const countdownEl = document.getElementById('mgz-exam-retake-countdown');
      const tick = () => {
        const remaining = retakeWindowEnd - Date.now();
        if (remaining <= 0) { clearInterval(mgzExamCountdownInterval); mgzRenderExamCard(); return; }
        const h = Math.floor(remaining / 3600000);
        const m = Math.floor((remaining % 3600000) / 60000);
        countdownEl.innerHTML = `<span class="mgz-exam-retake-countdown-icon">⏳</span> Rattrapage disponible encore <strong>${h}h ${String(m).padStart(2, '0')}min</strong>`;
      };
      tick();
      mgzExamCountdownInterval = setInterval(tick, 30000);
    }
  }

  // Panneau propre avant l'examen (remplace l'ancien confirm() du
  // navigateur) : rappel des règles, consigne anti-triche, mot
  // d'encouragement de Cannelle en tenue de prof, puis Annuler / Commencer.
  // Écrit comme si c'était vraiment elle qui parlait, pas une notice.
  const MGZ_EXAM_ATTEMPTED_KEY = 'cannelleQuizExamEverAttempted';
  function mgzIsExamRetake() {
    try { return localStorage.getItem(MGZ_EXAM_ATTEMPTED_KEY) === '1'; } catch (e) { return false; }
  }
  const MGZ_EXAM_GOODLUCK_LINES = [
    "L'examen final... ça y est, on y est enfin !",
    "100 questions au total, 25 dans chacun des 4 thèmes. Une seule tentative, alors concentre-toi vraiment.",
    "Tu auras 30 secondes top chrono par question, donc garde le rythme et ne réfléchis pas trop longtemps sur une seule.",
    "Et cette fois, c'est un vrai examen, donc les règles sont strictes : le téléphone, l'intelligence artificielle et internet sont strictement interdits pendant que tu réponds.",
    "Un conseil avant de commencer : prends une bouteille d'eau avec toi, et pourquoi pas un paquet de chips à côté, ça aide à tenir sur la durée.",
    "On a fait tellement de quiz ensemble ces derniers temps, et je suis fier de tout le chemin parcouru. Bonne chance, reste concentrée jusqu'au bout, et surtout : je crois en toi !",
    "Attention, dernière chose : si tu quittes l'examen en cours de route, ou si tu fermes la page avant la fin, la tentative sera considérée comme terminée. Il n'y en aura pas de seconde."
  ];
  const MGZ_EXAM_GOODLUCK_LINES_RETAKE = [
    "Te revoilà ! Grâce à la pétition, l'examen final est de nouveau disponible, deuxième tentative, c'est parti.",
    "Ce rattrapage n'est valable que pour aujourd'hui : une fois les 24 heures écoulées, ce sera trop tard, alors ne traîne pas trop.",
    "Toujours les mêmes règles : 100 questions au total, 25 dans chacun des 4 thèmes. Cette fois encore, une seule tentative, alors concentre-toi vraiment.",
    "Petit rappel important : cette fois, la note ne vient QUE de l'examen, sur 100 points, les résultats du quiz du jour ne comptent plus du tout. Ce nouveau score remplacera l'ancien.",
    "Tu auras 30 secondes top chrono par question, donc garde le rythme et ne réfléchis pas trop longtemps sur une seule.",
    "Et comme la première fois, les règles restent strictes : le téléphone, l'intelligence artificielle et internet sont strictement interdits pendant que tu réponds.",
    "Un conseil avant de commencer : prends une bouteille d'eau avec toi, et pourquoi pas un paquet de chips à côté, ça aide à tenir sur la durée.",
    "Tu sais déjà à quoi t'attendre cette fois, et c'est un vrai avantage. Bonne chance, reste concentrée jusqu'au bout, et surtout : je crois en toi, encore plus que la première fois !",
    "Attention, dernière chose : si tu quittes l'examen en cours de route, ou si tu fermes la page avant la fin, la tentative sera considérée comme terminée. Il n'y en aura pas de troisième."
  ];

  /* ============================================================
     11 quater. HISTORIQUE ET CORRECTION DE L'EXAMEN
     Liste des tentatives menées à leur terme (examen initial, puis
     rattrapage éventuel), chacune menant à sa correction détaillée,
     question par question — voir mgzAppendExamHistory dans mgzFinishExam.
     ============================================================ */

  function mgzRenderExamHistory() {
    document.getElementById('mgz-play-wrap').style.display = 'block';
    document.getElementById('mgz-layout').style.display = 'none';
    const wrap = document.getElementById('mgz-play-wrap');
    wrap.style.setProperty('--mgz-theme-color', '#8B5A2B');
    wrap.style.setProperty('--mgz-theme-color-dark', '#4A3618');
    const history = mgzLoadExamHistory();
    wrap.innerHTML = `
      <div class="mgz-play-header">
        <button class="mgz-play-back" id="mgz-play-back">← Retour aux thèmes</button>
        <div class="mgz-play-header-main">
          <div class="mgz-play-theme-label">Examen final, mes résultats</div>
        </div>
      </div>
      <div class="mgz-play-content">
        ${history.map((entry, i) => {
          const label = entry.isRetake ? 'Rattrapage' : 'Examen 1';
          const dateLabel = entry.date ? new Date(entry.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
          if (!mgzExamResultArrived(entry)) {
            // Le score existe déjà en coulisses, mais tant que le message de
            // résultat n'est pas arrivé dans la boîte, on ne montre rien qui
            // pourrait le dévoiler à l'avance (ni note, ni mention, ni bouton).
            return `
            <div class="mgz-exam-hist-card">
              <div class="mgz-exam-hist-title">${mgzEscape(label)}</div>
              <div class="mgz-exam-hist-meta">${dateLabel ? dateLabel + ' · ' : ''}Correction en cours, tu recevras un message dès qu'elle sera prête.</div>
            </div>`;
          }
          return `
            <div class="mgz-exam-hist-card">
              <div class="mgz-exam-hist-title">${mgzEscape(label)}</div>
              <div class="mgz-exam-hist-meta">${dateLabel ? dateLabel + ' · ' : ''}${entry.score}/100 aux questions${entry.mentionLabel ? ' · ' : ''}<span class="mgz-exam-hist-mention">${mgzEscape(entry.mentionLabel || '')}</span></div>
              <button class="btn-outline" data-mgz-hist-idx="${i}">Voir la correction</button>
            </div>`;
        }).join('') || '<p>Aucune tentative terminée pour l’instant.</p>'}
      </div>
    `;
    document.getElementById('mgz-play-back').addEventListener('click', mgzBackToThemeHome);
    wrap.querySelectorAll('[data-mgz-hist-idx]').forEach(btn => {
      btn.addEventListener('click', () => mgzRenderExamCorrection(parseInt(btn.dataset.mgzHistIdx, 10)));
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
    wrap.scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  // Vrai seulement une fois que le message de résultat correspondant est
  // réellement arrivé dans la boîte (voir cannelleIsMessageArrived, pont
  // exposé par messages.js) — jamais avant, même si le score est déjà
  // calculé et stocké dans l'historique. Repli permissif si messages.js
  // n'est pas chargé, pour ne jamais bloquer l'affichage à tort.
  function mgzExamResultArrived(entry) {
    if (typeof window.cannelleIsMessageArrived !== 'function') return true;
    return window.cannelleIsMessageArrived('exam-result-' + entry.date);
  }

  // Correction détaillée d'une tentative : mêmes composants visuels que
  // l'historique de thème (mgzRenderHistoryReview) — onglets par thème,
  // grille numérotée colorée juste/faux, détail de la question sélectionnée
  // avec la bonne réponse en vert et, si elle est différente, la réponse
  // choisie en rouge.
  function mgzRenderExamCorrection(histIndex) {
    const entry = mgzLoadExamHistory()[histIndex];
    const wrap = document.getElementById('mgz-play-wrap');
    if (!entry) { mgzRenderExamHistory(); return; }
    if (!mgzExamResultArrived(entry)) { mgzRenderExamHistory(); return; } // accès direct impossible tant que le message n'est pas arrivé

    const byTheme = {};
    const themeOrder = [];
    entry.answers.forEach((a, i) => {
      if (!byTheme[a.themeKey]) { byTheme[a.themeKey] = []; themeOrder.push(a.themeKey); }
      byTheme[a.themeKey].push(i);
    });
    let activeTheme = themeOrder[0];

    wrap.innerHTML = `
      <div class="mgz-play-header">
        <button class="mgz-play-back" id="mgz-play-back">← Retour</button>
        <div class="mgz-play-header-main">
          <div class="mgz-play-theme-label">${entry.isRetake ? 'Rattrapage' : 'Examen 1'}, correction (${entry.score}/100)</div>
        </div>
      </div>
      <div class="mgz-play-content">
        <div class="mgz-lesson-levels" id="mgz-exam-corr-themes"></div>
        <div class="mgz-lesson-numbers" id="mgz-exam-corr-numbers"></div>
        <div id="mgz-exam-corr-view"></div>
      </div>
    `;
    document.getElementById('mgz-play-back').addEventListener('click', mgzRenderExamHistory);

    function renderThemes() {
      const bar = document.getElementById('mgz-exam-corr-themes');
      bar.innerHTML = themeOrder.map(tk => {
        const label = (MGZ_THEMES[tk] && MGZ_THEMES[tk].label) || tk;
        return `<button class="mgz-lesson-level-btn ${tk === activeTheme ? 'active' : ''}" data-mgz-corr-theme="${tk}">${mgzEscape(label)}</button>`;
      }).join('');
      bar.querySelectorAll('[data-mgz-corr-theme]').forEach(btn => {
        btn.addEventListener('click', () => { activeTheme = btn.dataset.mgzCorrTheme; renderThemes(); renderNumbers(); });
      });
    }
    function renderNumbers() {
      const indices = byTheme[activeTheme];
      const grid = document.getElementById('mgz-exam-corr-numbers');
      grid.innerHTML = indices.map((ai, n) => {
        const a = entry.answers[ai];
        const cls = a.chosen === a.correct ? 'ok' : 'ko';
        return `<button class="mgz-lesson-num ${cls}" data-mgz-ai="${ai}">${n + 1}</button>`;
      }).join('');
      grid.querySelectorAll('[data-mgz-ai]').forEach(btn => {
        btn.addEventListener('click', () => showAnswer(parseInt(btn.dataset.mgzAi, 10)));
      });
      showAnswer(indices[0]);
    }
    function showAnswer(ai) {
      document.querySelectorAll('#mgz-exam-corr-numbers .mgz-lesson-num').forEach(b => {
        b.classList.toggle('active', parseInt(b.dataset.mgzAi, 10) === ai);
      });
      const a = entry.answers[ai];
      const isCorrect = a.chosen === a.correct;
      document.getElementById('mgz-exam-corr-view').innerHTML = `
        <div class="mgz-review-pastille ${isCorrect ? 'ok' : 'ko'}">${isCorrect ? '✓ Réussie' : '✗ Ratée'}</div>
        <div class="mgz-play-question">${mgzEscape(a.q)}</div>
        <div class="mgz-play-options">
          ${a.options.map((opt, i) => {
            let cls = '';
            if (i === a.correct) cls = 'correct';
            else if (i === a.chosen) cls = 'chosen-wrong';
            return `<div class="mgz-play-option${cls ? ' ' + cls : ''}" style="pointer-events:none;"><span class="mgz-play-opt-letter">${String.fromCharCode(65 + i)}</span><span class="mgz-play-opt-text">${mgzEscape(opt)}</span></div>`;
          }).join('')}
          ${a.chosen === -1 ? '<div class="mgz-play-option no-answer" style="pointer-events:none;">Temps écoulé, aucune réponse donnée.</div>' : ''}
        </div>
        <div class="mgz-review-callout">
          <div class="mgz-explain-callout-label">Explication</div>
          <p class="mgz-review-explain">${mgzFormatExplain(a.explain)}</p>
        </div>
      `;
    }
    renderThemes();
    renderNumbers();
    window.scrollTo({ top: 0, behavior: 'auto' });
    wrap.scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  function mgzShowExamIntro() {
    const lines = mgzIsExamRetake() ? MGZ_EXAM_GOODLUCK_LINES_RETAKE : MGZ_EXAM_GOODLUCK_LINES;
    document.getElementById('mgz-onboard-modal').innerHTML = `
      <div class="mgz-onboard-banner mgz-theme-intro-banner">
        <div class="mgz-theme-intro-chibi"><img src="images/quiz/chibi-professeur.webp" alt="" onerror="this.remove()"></div>
      </div>
      <div class="mgz-onboard-body">
        ${lines.map(line => `<p>${mgzEscape(line)}</p>`).join('')}
      </div>
      <div class="mgz-exam-intro-actions">
        <button class="btn-outline" id="mgz-exam-cancel">Annuler</button>
        <button class="btn-primary" id="mgz-exam-confirm">Commencer l'examen final</button>
      </div>
    `;
    document.getElementById('mgz-exam-cancel').addEventListener('click', () => {
      document.getElementById('mgz-onboard-overlay').classList.remove('active');
    });
    document.getElementById('mgz-exam-confirm').addEventListener('click', () => {
      document.getElementById('mgz-onboard-overlay').classList.remove('active');
      mgzStartExam();
    });
    document.getElementById('mgz-onboard-overlay').classList.add('active');
  }

  // Compte à rebours "1, 2, 3, Go !" : la première question est déjà là,
  // floutée derrière, et le compteur (dans les couleurs des 4 thèmes)
  // s'affiche par-dessus — pas un grand panneau à part.
  function mgzShowExamCountdown(entry) {
    const wrap = document.getElementById('mgz-play-wrap');
    wrap.classList.add('mgz-exam-countdown-blur');
    document.body.insertAdjacentHTML('beforeend', `
      <div class="mgz-exam-countdown-overlay" id="mgz-exam-countdown-overlay">
        <div class="mgz-exam-countdown-num" id="mgz-exam-countdown-num"></div>
      </div>
    `);
    const seq = ['1', '2', '3', 'Go !'];
    let i = 0;
    const numEl = document.getElementById('mgz-exam-countdown-num');
    const tick = () => {
      numEl.textContent = seq[i];
      numEl.classList.remove('mgz-countdown-pop');
      void numEl.offsetWidth;
      numEl.classList.add('mgz-countdown-pop');
      i++;
      if (i < seq.length) {
        setTimeout(tick, 1000);
      } else {
        setTimeout(() => {
          document.getElementById('mgz-exam-countdown-overlay').remove();
          wrap.classList.remove('mgz-exam-countdown-blur');
          mgzRunExamTimer(entry);
        }, 1000);
      }
    };
    tick();
  }

  function mgzStartExam() {
    if (mgzLoadExamResult()) return; // sécurité : ne devrait jamais arriver si le bouton est bien caché
    if (!mgzExamPreviewActive()) {
      if (Object.keys(mgzDailyLog).length < MGZ_PALIER_SIZE) return; // sécurité : idem si le 1er palier n'est pas atteint
      if (!mgzAllThemesCompleted()) return; // sécurité : idem si les 4 thèmes ne sont pas finis
    }
    mgzExamQuestions = mgzBuildExamQuestions();
    mgzExamIndex = 0;
    mgzExamCorrect = 0;
    mgzExamAnswers = [];
    try { localStorage.setItem(MGZ_EXAM_INPROGRESS_KEY, '1'); } catch (e) { /* silencieux */ }
    document.getElementById('mgz-play-wrap').style.display = 'block';
    document.getElementById('mgz-layout').style.display = 'none';
    mgzRenderExamQuestion(false); // la première question s'affiche déjà, sans lancer le chrono
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.getElementById('mgz-play-wrap').scrollIntoView({ behavior: 'auto', block: 'start' });
    mgzShowExamCountdown(mgzExamQuestions[0]);
  }

  function mgzRenderExamQuestion(startTimer) {
    if (startTimer === undefined) startTimer = true;
    const entry = mgzExamQuestions[mgzExamIndex];
    const theme = MGZ_THEMES[entry.themeKey];
    const question = entry.question;
    const wrap = document.getElementById('mgz-play-wrap');
    wrap.style.setProperty('--mgz-theme-color', theme.color || '#C97B3D');
    wrap.style.setProperty('--mgz-theme-color-dark', mgzDarken(theme.color || '#C97B3D', 55));
    wrap.innerHTML = `
      <div class="mgz-play-header">
        <button class="mgz-play-back" id="mgz-play-back">← Quitter l'examen</button>
        <div class="mgz-play-header-main">
          <div class="mgz-play-theme-label">Examen final, ${mgzEscape(theme.label)}</div>
        </div>
        <div class="mgz-play-qcount">Question ${mgzExamIndex + 1} / ${mgzExamQuestions.length}</div>
        <div class="mgz-play-bar"><div class="mgz-play-bar-fill" style="width:${(mgzExamIndex / mgzExamQuestions.length * 100)}%;"></div></div>
        <div class="mgz-exam-timer-wrap"><div class="mgz-exam-timer-fill" id="mgz-exam-timer-fill" style="width:100%;"></div></div>
      </div>
      <div class="mgz-play-content">
        <div class="mgz-play-question">${mgzEscape(question.q)}</div>
        <div class="mgz-play-options" id="mgz-play-options">
          ${question.options.map((opt, i) => `<button class="mgz-play-option" data-mgz-answer="${i}"><span class="mgz-play-opt-letter">${String.fromCharCode(65 + i)}</span><span class="mgz-play-opt-text">${mgzEscape(opt)}</span></button>`).join('')}
        </div>
      </div>
    `;
    document.getElementById('mgz-play-back').addEventListener('click', () => {
      if (confirm("Si tu quittes maintenant, cette tentative d'examen sera définitivement terminée : impossible de la recommencer. Continuer ?")) {
        clearInterval(mgzExamTimerInterval);
        mgzSaveExamResult({ score: mgzExamCorrect, date: mgzTodayStr(), abandoned: true });
        try { localStorage.removeItem(MGZ_EXAM_INPROGRESS_KEY); } catch (e) { /* silencieux */ }
        mgzExamQuestions = null;
        mgzBackToThemeHome();
      }
    });
    document.getElementById('mgz-play-options').querySelectorAll('[data-mgz-answer]').forEach(btn => {
      btn.addEventListener('click', () => mgzAnswerExam(parseInt(btn.dataset.mgzAnswer, 10), entry));
    });

    if (startTimer) mgzRunExamTimer(entry);
  }

  // Chronomètre de 30 secondes : au-delà, la question compte comme fausse.
  function mgzRunExamTimer(entry) {
    let remaining = MGZ_EXAM_SECONDS;
    const fillEl = document.getElementById('mgz-exam-timer-fill');
    clearInterval(mgzExamTimerInterval);
    mgzExamTimerInterval = setInterval(() => {
      if (document.hidden || !document.getElementById('quiz').classList.contains('active') || window.CannelleUI.blockingOverlay()) return;
      remaining--;
      const pct = Math.max(0, remaining / MGZ_EXAM_SECONDS * 100);
      fillEl.style.width = pct + '%';
      fillEl.classList.toggle('mgz-exam-timer-low', remaining <= 5);
      if (remaining <= 0) {
        clearInterval(mgzExamTimerInterval);
        mgzAnswerExam(-1, entry); // -1 : aucune réponse choisie, comptée fausse
      }
    }, 1000);
  }

  function mgzAnswerExam(chosenIndex, entry) {
    clearInterval(mgzExamTimerInterval);
    document.querySelectorAll('#mgz-play-options [data-mgz-answer]').forEach(btn => {
      btn.disabled = true;
      const i = parseInt(btn.dataset.mgzAnswer, 10);
      if (i === chosenIndex) btn.classList.add('mgz-exam-selected');
    });
    const isCorrect = chosenIndex === entry.question.correct;
    if (isCorrect) mgzExamCorrect++;
    mgzExamAnswers.push({ themeKey: entry.themeKey, qIndex: entry.qIndex, chosen: chosenIndex });
    mgzExamIndex++;
    const isEnd = mgzExamIndex >= mgzExamQuestions.length;
    // Aucune correction affichée pendant l'examen (contrairement aux thèmes
    // d'entraînement) : ni vert ni rouge, on ne sait jamais si c'était juste
    // avant la note finale. Juste un petit temps pour confirmer le choix,
    // puis on enchaîne. À la toute dernière question, un petit message de
    // remerciement s'affiche avant d'enchaîner sur l'écran de fin.
    if (isEnd) {
      setTimeout(() => {
        const optionsWrap = document.getElementById('mgz-play-options');
        if (optionsWrap) {
          optionsWrap.insertAdjacentHTML('afterend', `<div class="mgz-review-pastille ok" style="margin-top:14px;">Merci d'avoir répondu aux ${mgzExamQuestions.length} questions, quelle performance ! 🎉</div>`);
        }
        setTimeout(mgzFinishExam, 1400);
      }, 500);
    } else {
      setTimeout(mgzRenderExamQuestion, 500);
    }
  }

  // Les 3 mentions possibles (voir mgzMention) donnent chacune un message et
  // une récompense différents ; en dessous de la première mention, un simple
  // message sans image ni récompense. Images à déposer dans images/messages/.
  const MGZ_CORRECTION_HINT = " Tu peux retrouver ta correction juste ici, dans l'onglet Quiz.";
  const MGZ_MENTION_MESSAGES = {
    'Mention Très Bien': { img: 'mention-tres-bien.webp', reward: 5000, text: (n) => `Ton examen final est corrigé ! Tu obtiens la Mention Très Bien, avec ${n}/100 à la note finale, la meilleure mention possible, signée par mes soins. Je suis extrêmement fier de toi !${MGZ_CORRECTION_HINT}` },
    'Mention Bien': { img: 'mention-bien.webp', reward: 1000, text: (n) => `Ton examen final est corrigé ! Tu obtiens la Mention Bien, avec ${n}/100 à la note finale. Un très bon niveau, bravo !${MGZ_CORRECTION_HINT}` },
    'Mention Assez Bien': { img: 'mention-assez-bien.webp', reward: 500, text: (n) => `Ton examen final est corrigé ! Tu obtiens la Mention Assez Bien, avec ${n}/100 à la note finale. Un bon début, je suis fier de toi !${MGZ_CORRECTION_HINT}` },
    'Pas encore de mention': { img: '', reward: 0, text: (n) => `Ton examen final est corrigé. Tu obtiens ${n}/100 à la note finale, pas encore de mention cette fois, mais rien ne t'empêche d'être fière de tout le chemin parcouru.${MGZ_CORRECTION_HINT}` }
  };

  function mgzFinishExam(testDelayMs) {
    const isRetake = mgzIsExamRetake(); // à vérifier AVANT de marquer la tentative actuelle
    const result = { score: mgzExamCorrect, date: mgzTodayStr(), abandoned: false, isRetake };
    mgzSaveExamResult(result);
    mgzExamQuestions = null;
    try { localStorage.removeItem(MGZ_EXAM_INPROGRESS_KEY); } catch (e) { /* silencieux */ }
    try { localStorage.setItem(MGZ_EXAM_ATTEMPTED_KEY, '1'); } catch (e) { /* silencieux */ }

    // Le vrai résultat arrive dans la boîte de messages 24h plus tard, avec
    // le ton et la récompense qui correspondent à la mention obtenue.
    // (testDelayMs permet au mode créateur de raccourcir ce délai pour tester.
    // isRetake est déjà sauvegardé ci-dessus : mgzOverallScore() en tient
    // compte pour ne plus mélanger le quiz du jour lors d'un rattrapage.)
    const overall = mgzOverallScore();
    const mention = mgzMention(overall);
    // La mention est aussi sauvegardée avec le résultat : petition.js s'en sert
    // pour savoir si la pétition de rattrapage doit exister (jamais si la
    // meilleure mention est déjà obtenue), sans avoir à recalculer la formule.
    result.overall = overall;
    result.mentionLabel = mention.label;
    mgzSaveExamResult(result);

    // Copie complète, question par question, dans l'historique permanent
    // (voir mgzRenderExamHistory / mgzRenderExamCorrection) : chaque réponse
    // avec son énoncé, ses options, la bonne réponse et celle choisie,
    // figée telle quelle, même si les thèmes sont rejoués ensuite.
    const answersDetail = mgzExamAnswers.map(a => {
      const theme = MGZ_THEMES[a.themeKey];
      const q = theme ? theme.questions[a.qIndex] : null;
      return {
        themeKey: a.themeKey,
        themeLabel: theme ? theme.label : a.themeKey,
        q: q ? q.q : '',
        options: q ? q.options : [],
        correct: q ? q.correct : -1,
        chosen: a.chosen,
        explain: q ? q.explain : ''
      };
    });
    mgzAppendExamHistory({
      score: result.score, overall, mentionLabel: mention.label, date: result.date,
      isRetake, abandoned: false, answers: answersDetail
    });

    const setup = MGZ_MENTION_MESSAGES[mention.label] || MGZ_MENTION_MESSAGES['Pas encore de mention'];
    if (typeof window.cannelleScheduleDelayedMessage === 'function') {
      window.cannelleScheduleDelayedMessage({
        key: 'exam-result-' + mgzTodayStr(), // unique par jour : un rattrapage (autre jour) aura droit à son propre message
        from: 'Cannelle',
        text: setup.text(overall),
        img: setup.img,
        reward: setup.reward
      }, typeof testDelayMs === 'number' ? testDelayMs : 24 * 60 * 60 * 1000);
    }

    const wrap = document.getElementById('mgz-play-wrap');
    wrap.innerHTML = `
      <div class="mgz-theme-intro-chibi" style="margin: 0 auto 18px;"><img src="images/quiz/chibi-professeur.webp" alt="" onerror="this.remove()"></div>
      <div class="mgz-end-title">Examen terminé !</div>
      <p class="mgz-end-text">${isRetake
        ? "Et voilà, cette deuxième tentative est bouclée ! Je vais prendre le temps de tout corriger comme il faut. Ton nouveau résultat sera disponible demain : dès que tu te reconnecteras sur le site, tu recevras un message avec ta note."
        : "Bravo, tu es arrivée au bout ! Je vais prendre le temps de tout corriger comme il faut. Ton résultat sera disponible demain : dès que tu te reconnecteras sur le site, tu recevras un message avec ta note."}</p>
      <div class="mgz-end-actions"><button class="btn-primary" id="mgz-end-back">Retour aux thèmes</button></div>
    `;
    document.getElementById('mgz-end-back').addEventListener('click', mgzBackToThemeHome);
  }

  // Outil réservé au mode créateur (voir creator.js) : permet de repasser
  // l'examen pour tester, en effaçant le résultat verrouillé ET tout ce qui
  // a pu être programmé autour (message de résultat, rattrapage par
  // pétition) — sinon un nouveau test resterait bloqué par les drapeaux du
  // précédent (les messages programmés ne se répètent jamais pour la même
  // clé, et le rattrapage ne se déclenche qu'une seule fois).
  window.cannelleQuizResetExam = function () {
    try { localStorage.removeItem(MGZ_EXAM_KEY); } catch (e) { /* silencieux */ }
    try { localStorage.removeItem(MGZ_EXAM_HISTORY_KEY); } catch (e) { /* silencieux */ }
    try { localStorage.removeItem('cannelleExamRetakeAt'); } catch (e) { /* silencieux */ }
    try { localStorage.removeItem('cannelleExamRetakeScheduled'); } catch (e) { /* silencieux */ }
    try { localStorage.removeItem(MGZ_EXAM_PREVIEW_KEY); } catch (e) { /* silencieux */ }
    try { localStorage.removeItem('cannelleAlertPetitionExamCache'); } catch (e) { /* silencieux */ }
    try { localStorage.removeItem('cannelleExamRetakeWindowEnd'); } catch (e) { /* silencieux */ }
    try { localStorage.removeItem('cannelleExamRetakeWindowClosed'); } catch (e) { /* silencieux */ }
    try { localStorage.removeItem('cannelleExamRetakeMissed'); } catch (e) { /* silencieux */ }
    try {
      const dynamicMessages = JSON.parse(localStorage.getItem('cannelleMessagesDynamic') || '[]');
      localStorage.setItem('cannelleMessagesDynamic', JSON.stringify(
        dynamicMessages.filter(m => !m.key.startsWith('exam-result-') && m.key !== 'exam-retake-unlocked')
      ));
    } catch (e) { /* silencieux */ }
    mgzRenderExamCard();
  };

  // Outil réservé au mode créateur : simule "comme si un rattrapage venait
  // d'être débloqué", pour voir tout de suite les dialogues d'une deuxième
  // tentative dans l'onglet Quiz — sans avoir à vraiment refaire les 4
  // thèmes, les 15 jours de quiz quotidien, ni la pétition en entier. Ne
  // touche à AUCUNE vraie donnée de progression, juste à un drapeau
  // d'aperçu. cannelleQuizResetExam annule aussi ce mode.
  window.cannelleQuizPreviewRetake = function () {
    try { localStorage.setItem(MGZ_EXAM_ATTEMPTED_KEY, '1'); } catch (e) { /* silencieux */ }
    try { localStorage.setItem(MGZ_EXAM_PREVIEW_KEY, '1'); } catch (e) { /* silencieux */ }
    try { localStorage.removeItem(MGZ_EXAM_KEY); } catch (e) { /* silencieux */ }
    mgzRenderExamCard();
    return { ok: true };
  };

  // Outil réservé au mode créateur, branché aux 4 boutons de mention du
  // panneau (voir creator.js) : termine l'examen instantanément avec un
  // score choisi (75 par défaut), comme si la toute dernière question venait
  // d'être répondue — sans passer par les 100 questions chronométrées. Le
  // vrai message de résultat reste programmé à 24h, comme en conditions
  // réelles (utilise le mode créateur pour avancer le temps et le recevoir).
  // Un délai de test (en secondes) peut être passé en second argument pour
  // le raccourcir depuis la console, si besoin.
  window.cannelleQuizFinishExam = function (score, testDelaySeconds) {
    if (mgzLoadExamResult()) return { ok: false, reason: 'already-done' };
    mgzExamCorrect = typeof score === 'number' ? Math.max(0, Math.min(100, Math.round(score))) : 75;
    mgzExamQuestions = null;
    mgzExamAnswers = []; // raccourci créateur : pas de détail question par question pour cette tentative simulée
    document.getElementById('mgz-play-wrap').style.display = 'block';
    document.getElementById('mgz-layout').style.display = 'none';
    const delayMs = typeof testDelaySeconds === 'number' ? testDelaySeconds * 1000 : 24 * 60 * 60 * 1000;
    mgzFinishExam(delayMs);
    return { ok: true, score: mgzExamCorrect, messageInSeconds: delayMs / 1000 };
  };

  /* ============================================================
     12. QUIZ DU JOUR, l'écran de jeu lui-même (jamais déclenché
     depuis cette page, voir window.cannelleOpenDailyQuiz).
     ============================================================ */

  // La toute première question du jour jamais posée (avant que le compteur normal
  // ne démarre) est une question spéciale Cannelle, hors du pool habituel — juste
  // pour donner un exemple concret et amener vers l'onglet Quiz.
  const MGZ_FIRST_EVER_QUESTION = {
    q: "Cannelle est-il le plus beau chihuahua du monde ?",
    options: ["Oui", "Non"],
    correct: 0
  };

  // Tire une question pas encore posée. Une fois toutes les questions posées,
  // on repart pour un tour complet.
  function mgzPickUnseen(pool, storageKey) {
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(storageKey) || '[]') || []; } catch (e) { seen = []; }
    let available = pool.filter(item => !seen.includes(item.q));
    if (!available.length) { available = pool; seen = []; }
    const picked = available[Math.floor(Math.random() * available.length)];
    seen.push(picked.q);
    try { localStorage.setItem(storageKey, JSON.stringify(seen)); } catch (e) { /* silencieux */ }
    return picked;
  }

  function mgzOpenDaily() {
    const isFirstEver = Object.keys(mgzDailyLog).length === 0;
    const claimed = mgzLoadClaimed();
    const current = mgzCurrentCheckpoint(claimed);
    // La question qu'on s'apprête à poser sera celle du jour N+1 (N = jours déjà
    // répondus) : si ce jour N+1 est justement le jour-palier du palier en cours,
    // c'est la dernière question de ce palier — plus dure, panneau doré, bonus.
    const isPalierFinal = !isFirstEver && !!current && (Object.keys(mgzDailyLog).length + 1) === current.cp.day;
    const q = isFirstEver ? MGZ_FIRST_EVER_QUESTION
      : isPalierFinal ? mgzPickUnseen(MGZ_PALIER_BONUS_POOL, 'cannelleQuizPalierSeen')
      : mgzPickUnseen(MGZ_DAILY_POOL, 'cannelleQuizDailySeen');
    const modal = document.getElementById('mgz-daily-modal');
    modal.classList.toggle('mgz-daily-modal-palier', isPalierFinal);
    modal.innerHTML = `
      <div class="mgz-daily-banner ${isPalierFinal ? 'mgz-daily-banner-palier' : ''}">
        ${isPalierFinal ? `<div class="mgz-daily-banner-palier-tag">${MGZ_ICONS.crown} Question spéciale de palier</div>` : ''}
        <div class="mgz-daily-banner-label">Quiz du jour</div>
      </div>
      <div class="mgz-daily-body">
        <div class="mgz-play-question" style="text-align:center;">${mgzEscape(q.q)}</div>
        <div class="mgz-play-options" id="mgz-daily-options">
          ${q.options.map((opt, i) => `<button class="mgz-play-option" data-mgz-daily-answer="${i}"><span class="mgz-daily-opt-letter">${String.fromCharCode(65 + i)}</span>${mgzEscape(opt)}</button>`).join('')}
        </div>
      </div>
    `;
    modal.querySelectorAll('[data-mgz-daily-answer]').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = parseInt(btn.dataset.mgzDailyAnswer, 10);
        const won = chosen === q.correct;
        modal.querySelectorAll('[data-mgz-daily-answer]').forEach(b => {
          b.disabled = true;
          const i = parseInt(b.dataset.mgzDailyAnswer, 10);
          if (i === q.correct) b.classList.add('correct');
          else if (i === chosen) b.classList.add('incorrect');
        });
        mgzDailyLog[mgzTodayStr()] = won;
        mgzSaveDailyLog();
        // Le palier lui-même n'est PLUS jamais accordé automatiquement ici : une
        // fois ses 15 jours écoulés, il attend d'être récupéré à la main sur
        // l'onglet Quiz (voir mgzRenderDailyHistory / renderRewardBlock).
        const reward = isPalierFinal ? 250 : 50; // 50 de base, +200 de bonus sur la question de palier
        if (won && typeof window.cannelleEarnNuggets === 'function') {
          window.cannelleEarnNuggets(reward, isPalierFinal ? 'Question spéciale de palier (quiz du jour)' : 'Quiz du jour');
        }
        if (isFirstEver) {
          modal.innerHTML = `
            <div class="mgz-daily-banner">
              <div class="mgz-daily-banner-label">Quiz du jour</div>
            </div>
            <div class="mgz-daily-body" style="text-align:center;">
              <p style="font-weight:800; color:${won ? '#3A5A2E' : '#6B3320'}; font-size:1.05rem; margin-bottom:14px;">${won ? `C'est la bonne réponse ! +${reward} Nuggets.` : "Pas cette fois, retente demain."}</p>
              <p style="font-size:0.88rem; color:#4A3628; line-height:1.6; margin-bottom:20px;">
                Cette question était facile, tellement évidente. Mais les prochaines seront plus dures : il y en aura une nouvelle chaque jour, <strong>90 au total</strong>.
                Va faire un tour sur l'onglet <strong>Quiz</strong> pour découvrir les grands thèmes et le reste !
              </p>
              <button class="btn-primary" id="mgz-daily-close" style="width:100%;">Compris !</button>
            </div>
          `;
        } else if (isPalierFinal) {
          modal.innerHTML = `
            <div class="mgz-daily-banner mgz-daily-banner-palier">
              <div class="mgz-daily-banner-palier-tag">${MGZ_ICONS.crown} Question spéciale de palier</div>
              <div class="mgz-daily-banner-label">Quiz du jour</div>
            </div>
            <div class="mgz-daily-body" style="text-align:center;">
              <p style="font-weight:800; color:${won ? '#3A5A2E' : '#6B3320'}; font-size:1.05rem; margin-bottom:14px;">
                ${won ? `Bonne réponse ! +${reward} Nuggets, dont 200 de bonus.` : "Pas cette fois, tant pis pour le bonus de cette question."}
              </p>
              <p style="font-size:0.9rem; color:#4A3628; line-height:1.6; margin-bottom:20px;">
                C'était la dernière question de ce palier de 15 jours ! Retourne dans l'onglet <strong>Quiz</strong> : ta récompense de palier t'y attend, selon ton taux de réussite sur ces 15 jours.
              </p>
              <button class="btn-primary" id="mgz-daily-close" style="width:100%;">Compris !</button>
            </div>
          `;
        } else {
          const resultMsg = `<p style="text-align:center; font-weight:800; color:${won ? '#3A5A2E' : '#6B3320'}; margin-top:16px;">${won ? `Bonne réponse ! +${reward} Nuggets.` : "Pas cette fois, retente demain."}</p>`;
          modal.insertAdjacentHTML('beforeend', `
            <div class="mgz-daily-result">
              ${resultMsg}
              ${won ? `<div style="text-align:center; margin-top:14px;"><button class="btn-primary" id="mgz-daily-close">Fermer</button></div>` : ''}
            </div>
          `);
          if (!won) {
            // En cas d'échec sur la question normale, on ferme tout seul après une
            // seconde : pas besoin de bouton, rien à lire de plus.
            setTimeout(() => {
              document.getElementById('mgz-daily-overlay').classList.remove('active');
              mgzRenderDailyHistory();
            }, 1000);
            return;
          }
        }
        document.getElementById('mgz-daily-close').addEventListener('click', () => {
          document.getElementById('mgz-daily-overlay').classList.remove('active');
          mgzRenderDailyHistory();
        });
      });
    });
    document.getElementById('mgz-daily-overlay').classList.add('active');
  }
  document.getElementById('mgz-daily-overlay').addEventListener('click', e => {
    if (e.target.id === 'mgz-daily-overlay') e.currentTarget.classList.remove('active');
  });

  // Point d'entrée EXCLUSIF du quiz du jour — appelé depuis bonus-quotidien.js juste
  // après la récompense de connexion. Rien sur cette page ne permet de le déclencher
  // autrement, volontairement.
  // La question ne s'ouvre plus toute seule à la connexion : un bouton « Quiz du jour » apparaît en bas de
  // l'accueil, et c'est en cliquant dessus qu'on voit la question. Le bouton ne vaut que pour aujourd'hui :
  // si on ne répond pas, il disparaît à minuit et celui du lendemain le remplace (rien ne se cumule).
  window.cannelleOpenDailyQuizNow = function () { // ouverture directe (clic sur le bouton, mode créateur)
    if (mgzDailyDoneToday()) return;
    window.CannelleUI.enqueue({ key: 'daily-quiz', priority: 90,
      valid: () => !mgzDailyDoneToday(), show: mgzOpenDaily });
  };
  let mgzDailyBtn = null, mgzDailyBtnDay = '';
  function mgzDailyBtnStyle() {
    if (document.getElementById('mgz-daily-btn-css')) return;
    const st = document.createElement('style'); st.id = 'mgz-daily-btn-css';
    st.textContent = `#mgz-daily-btn{position:fixed;left:24px;bottom:22px;transform:translateY(90px);z-index:55;display:flex;align-items:center;gap:10px;border:0;border-radius:999px;padding:13px 24px 13px 18px;cursor:pointer;font:900 16px/1 Nunito,system-ui,sans-serif;color:#4a2e08;background:linear-gradient(180deg,#ffe07a,#f5b63a);box-shadow:0 4px 0 #b97b12,0 14px 30px rgba(0,0,0,.35);opacity:0;transition:transform .45s cubic-bezier(.2,.9,.3,1.25),opacity .3s,filter .15s}
#mgz-daily-btn.on{transform:none;opacity:1;animation:mgzDailyPulse 2.6s ease-in-out 1.2s infinite}
#mgz-daily-btn.cache{transform:translateY(90px);opacity:0;pointer-events:none;animation:none}
#mgz-daily-btn:hover{filter:brightness(1.07)}#mgz-daily-btn:active{transform:translateY(3px);box-shadow:0 1px 0 #b97b12,0 8px 18px rgba(0,0,0,.3)}
#mgz-daily-btn i{width:30px;height:30px;border-radius:50%;background:#fffaf1;color:#c8791a;display:grid;place-items:center;font:900 19px/1 Nunito,sans-serif;font-style:normal;box-shadow:inset 0 -2px 0 rgba(180,110,20,.25)}
#mgz-daily-btn small{display:block;font:800 11px/1 Nunito,sans-serif;opacity:.75;margin-top:3px;letter-spacing:.02em}
@keyframes mgzDailyPulse{0%,100%{box-shadow:0 4px 0 #b97b12,0 14px 30px rgba(0,0,0,.35),0 0 0 0 rgba(255,214,102,.75)}55%{box-shadow:0 4px 0 #b97b12,0 14px 30px rgba(0,0,0,.35),0 0 0 14px rgba(255,214,102,0)}}
@media (prefers-reduced-motion:reduce){#mgz-daily-btn.on{animation:none}}`;
    document.head.appendChild(st);
  }
  function mgzDailyBtnRemove() { const b = mgzDailyBtn; mgzDailyBtn = null; if (!b) return; b.classList.remove('on'); setTimeout(() => b.remove(), 400); }
  // visible seulement sur l'accueil, quand rien d'autre n'occupe le bas de l'écran
  function mgzDailyBtnSync() {
    if (!mgzDailyBtn) return;
    if (mgzDailyDoneToday()) { mgzDailyBtnRemove(); return; }                                   // répondu : il s'en va
    if (mgzTodayStr() !== mgzDailyBtnDay) { mgzDailyBtnRemove(); setTimeout(() => window.cannelleOpenDailyQuiz(), 600); return; } // minuit passé : celui d'hier est perdu, voici celui du jour
    const libre = !!document.getElementById('accueil')?.classList.contains('active')
      && !document.querySelector('#aff-coffre, #srv, #cw-fs-card, .cwt-root, .pe-chibi, .dph-chibi, .dn-chibi, .dn-ov, [data-cannelle-dialog], .modal.active, dialog[open], #mgz-daily-overlay.active, .bq-overlay.active')
      && !(window.CannelleTutoriel && window.CannelleTutoriel.running && window.CannelleTutoriel.running())
      && !(window.CannelleDauphins && window.CannelleDauphins._etat && window.CannelleDauphins._etat().spectacle); // on ne cache pas la mer pendant le spectacle des dauphins
    mgzDailyBtn.classList.toggle('cache', !libre);
  }
  setInterval(mgzDailyBtnSync, 700);
  window.cannelleOpenDailyQuiz = function () {
    if (mgzDailyDoneToday() || mgzDailyBtn) return;
    mgzDailyBtnStyle(); mgzDailyBtnDay = mgzTodayStr();
    const b = mgzDailyBtn = document.createElement('button'); b.id = 'mgz-daily-btn'; b.type = 'button'; b.className = 'cache';
    b.innerHTML = '<i>?</i><span>Quiz du jour<small>Une question, aujourd’hui seulement</small></span>';
    b.addEventListener('click', () => { if (!mgzDailyDoneToday()) window.cannelleOpenDailyQuizNow(); });
    document.body.appendChild(b); requestAnimationFrame(() => { b.classList.add('on'); mgzDailyBtnSync(); });
  };

  // Outil réservé au mode créateur (voir creator.js) : avance directement à
  // l'avant-dernière question (24e/25) du palier EN COURS, en remplissant les
  // jours manquants avec des résultats aléatoires. Le clic suivant sur
  // « Quiz du jour » tombe alors pile sur la question spéciale de ce palier ;
  // une fois ce palier récupéré, un nouvel appel se cale sur le palier
  // suivant, et ainsi de suite.
  window.cannelleQuizJumpToPalierPenultimate = function () {
    const claimed = mgzLoadClaimed();
    const current = mgzCurrentCheckpoint(claimed);
    if (!current) return { ok: false, reason: 'all-done' };
    const target = current.cp.day - 1; // un jour avant le jour-palier, en compte absolu
    const before = Object.keys(mgzDailyLog).length;
    if (before > target) return { ok: false, reason: 'past', cpDay: current.cp.day };
    if (before === target) return { ok: false, reason: 'already-there', cpDay: current.cp.day };
    for (let i = before; i < target; i++) {
      window.cannelleAdvanceTime(86400000);
      mgzDailyLog[mgzTodayStr()] = Math.random() < 0.5;
    }
    mgzSaveDailyLog();
    mgzRenderDailyHistory();
    return { ok: true, cpDay: current.cp.day, added: target - before };
  };

  /* ============================================================
     13. INITIALISATION
     ============================================================ */

  // Si la page a été fermée ou rechargée en plein examen (le drapeau "en
  // cours" existe mais aucun résultat n'a jamais été enregistré), la
  // tentative est définitivement terminée, comme annoncé dans les règles.
  (function mgzCheckAbandonedExamOnLoad() {
    let inProgress = false;
    try { inProgress = localStorage.getItem(MGZ_EXAM_INPROGRESS_KEY) === '1'; } catch (e) { /* silencieux */ }
    if (inProgress && !mgzLoadExamResult()) {
      mgzSaveExamResult({ score: 0, date: mgzTodayStr(), abandoned: true });
    }
    try { localStorage.removeItem(MGZ_EXAM_INPROGRESS_KEY); } catch (e) { /* silencieux */ }
  })();

  const MGZ_EXAM_RETAKE_WINDOW_MS = 24 * 60 * 60 * 1000;

  // Rattrapage débloqué par pétition (voir petition.js) : 1h après que la
  // pétition a atteint son objectif, l'examen redevient disponible tout
  // seul, en même temps que le message qui l'annonce arrive dans la boîte
  // de messages (programmé séparément, voir petition.js). À partir de là,
  // une vraie fenêtre de 24h démarre : tout le monde a la même journée pour
  // le retenter, comme un vrai jour de rattrapage.
  (function mgzCheckExamRetakeUnlock() {
    let unlockAt = null;
    try { unlockAt = parseInt(localStorage.getItem('cannelleExamRetakeAt') || '', 10); } catch (e) { /* silencieux */ }
    if (unlockAt && Date.now() >= unlockAt) {
      try { localStorage.removeItem(MGZ_EXAM_KEY); } catch (e) { /* silencieux */ }
      try { localStorage.removeItem('cannelleExamRetakeAt'); } catch (e) { /* silencieux */ }
      try {
        if (!localStorage.getItem('cannelleExamRetakeWindowEnd')) {
          localStorage.setItem('cannelleExamRetakeWindowEnd', String(Date.now() + MGZ_EXAM_RETAKE_WINDOW_MS));
        }
      } catch (e) { /* silencieux */ }
    }
  })();

  // Une fois les 24h de la fenêtre de rattrapage écoulées, elle se referme
  // pour de bon, que la deuxième tentative ait eu lieu ou non — et Cannelle
  // publie sur le réseau, avec un contenu différent selon le résultat.
  // Ne se déclenche qu'une seule fois (drapeau cannelleExamRetakeWindowClosed).
  (function mgzCheckExamRetakeWindowClose() {
    let windowEnd = null;
    try { windowEnd = parseInt(localStorage.getItem('cannelleExamRetakeWindowEnd') || '', 10); } catch (e) { /* silencieux */ }
    if (!windowEnd || Date.now() < windowEnd) return;
    let alreadyClosed = false;
    try { alreadyClosed = localStorage.getItem('cannelleExamRetakeWindowClosed') === '1'; } catch (e) { /* silencieux */ }
    if (alreadyClosed) return;
    try { localStorage.setItem('cannelleExamRetakeWindowClosed', '1'); } catch (e) { /* silencieux */ }
    const exam = mgzLoadExamResult();
    if (!exam) {
      // Personne n'a retenté sa chance dans les 24h : plus de nouvelle
      // occasion, comme si la fenêtre s'était refermée pour tout le monde.
      try { localStorage.setItem('cannelleExamRetakeMissed', '1'); } catch (e) { /* silencieux */ }
    }
    if (typeof window.cannelleQueueSocialPost === 'function') {
      if (exam && exam.mentionLabel === 'Mention Très Bien') {
        window.cannelleQueueSocialPost("Le rattrapage de l'examen final vient de se terminer, et il y a une élève à féliciter tout particulièrement : Kira, seule à avoir décroché la Mention Très Bien. Chapeau !");
      } else {
        window.cannelleQueueSocialPost("Comme promis, le rattrapage de l'examen final a bien eu lieu aujourd'hui. Merci à tous ceux qui ont tenté leur chance !");
      }
    }
  })();

  mgzRenderThemeGrid();
  mgzRenderDailyHistory();
  mgzRenderExamCard();
  mgzRenderLibraryCard();

  // Préchargement discret des 4 chibis en arrière-plan : ce sont des images
  // relativement lourdes, réutilisées à chaque question de chaque thème — les
  // précharger ici évite un temps de décodage perceptible pile au moment
  // d'afficher la toute première réponse.
  Object.keys(MGZ_THEMES).forEach(key => {
    const preload = new Image();
    preload.decoding = 'async';
    preload.src = `images/quiz/chibi-${key}.webp`;
  });

})();
