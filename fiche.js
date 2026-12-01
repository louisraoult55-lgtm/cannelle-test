/* ============================================================
   CANNELLE WORLD — UNIVERS DE CANNELLE
   Scène interactive construite à partir des contours enregistrés
   dans contours.js par editeur-contours.html.
   ============================================================ */

(function () {
  'use strict';

  const SCENE_WIDTH = 1536;
  const SCENE_HEIGHT = 1024;
  const IMAGE_DIR = 'images/fiche/';
  const SCENE_IMAGE = 'cannelle-scene.webp?v=16';
  const SAVE_KEY = 'cannelle-univers-progress-v1';
  const PARTS_SAVE_KEY = 'cannelle-univers-parts-v1';
  const INTRO_KEY = 'cannelle-univers-intro-seen-v1';
  const LIBRARY_SCROLL_KEY = 'cannelle-univers-library-scrolled-v1';
  // Nombre total "officiel" de découvertes possibles (objets + parties
  // comprises), affiché dans la jauge générale et le message d'accueil.
  // À ajuster ici quand la liste définitive sera arrêtée.
  const TOTAL_DISCOVERIES = 72;
  // Récompense donnée une fois l'Univers entièrement complété (tous les
  // objets de la scène principale découverts). La clé de fond d'écran doit
  // exister dans le catalogue WALLPAPERS d'album.js.
  const VICTORY_NUGGETS = 500;
  const VICTORY_WALLPAPER_KEY = 'fond-univers';
  const VICTORY_WALLPAPER_LABEL = 'Explorateur de l’Univers';
  const VICTORY_ONCE_KEY = 'cannelle-univers-victory-once';

  const OBJECTS = [
    { key:'cannelle', label:'Cannelle', group:'Salon', zoom:[660,430,230,245], fact:"Cannelle, vous le connaissez déjà : six kilos de chihuahua couleur cannelle, une vitesse de pointe de 34 km/h et un ancien mandat officieux à la présidence des États-Unis. Amateur de nuggets, stratège autoproclamé et star incontestée de son quartier, il est surtout le personnage principal de cet univers.",
      parts: [
        { key:'museau', label:'Museau', fact:"Le museau de Cannelle est un véritable GPS. Lâchez-le à l'autre bout de la ville, il retrouvera le chemin de la maison sans carte, sans boussole et sans demander à personne. Il est même capable de sentir des crêpes en train de cuire à plusieurs kilomètres : si Cannelle se met soudain à trottiner d'un air décidé, c'est qu'une poêle chauffe quelque part." },
        { key:'dents', label:'Dents', fact:"Petits crocs, grand palmarès : des dizaines de doudous sont tombés sous ces quelques millimètres d'émail. Lapins, ours, girafes, rien ne leur résiste, et Cannelle n'a jamais exprimé le moindre remords. On murmure qu'il garde quelque part la liste complète de ses victimes." },
        { key:'yeux', label:'Yeux', fact:"Les yeux de Cannelle sont couleur cannelle, exactement comme son pelage : la nature a visiblement voulu un modèle parfaitement assorti. Et ce regard est sa meilleure arme : un seul coup d'œil suffit en général à obtenir un morceau de crêpe ou une rallonge de promenade." },
        { key:'oreilles', label:'Oreilles', fact:"Quand on appelle Cannelle, on a parfois l'impression qu'il n'entend rien. Erreur : ces oreilles captent absolument tout, jusqu'au froissement d'un paquet de nuggets trois pièces plus loin. Il t'a parfaitement entendue. T'accorder son attention, en revanche, c'est un tout autre sujet…" },
        { key:'cou', label:'Cou', fact:"Un cou très large, puissant, digne d'un athlète, et sans la moindre injection : tout est naturel, Cannelle tient à le préciser. C'est aussi là que se porte sa médaille, avec la fierté d'un ancien chef d'État." },
        { key:'dos', label:'Dos', fact:"Voici, selon toute vraisemblance, le dos le plus musclé de toute l'histoire des chihuahuas. Cannelle a déjà enchaîné plusieurs tractions sans forcer, et il n'a jamais voulu dire combien exactement : un champion ne compte pas, il se contente de recommencer." },
        { key:'patte', label:'Patte', fact:"Ne vous fiez pas à leur taille : ces pattes propulsent Cannelle à une vitesse folle, jusqu'à 34 km/h dans le couloir. Et il saute très haut, bien plus haut qu'on ne l'imagine pour un chien de ce gabarit : canapé, lit, fauteuil, aucune hauteur ne lui résiste quand il a décidé d'y monter." },
        { key:'griffes', label:'Griffes', fact:"Les griffes de Cannelle claquent sur le carrelage à chaque sprint dans le couloir, une sorte de signal sonore annonçant son arrivée imminente. Malgré leur petite taille, elles sont redoutablement efficaces pour gratter à la porte quand il veut sortir." },
        { key:'queue', label:'Queue', fact:"Véritable compteur d'humeur officiel de Cannelle, sa queue s'agite dans tous les sens dès qu'une bonne nouvelle approche — le plus souvent sous la forme d'un nugget ou d'une promenade imminente. À l'inverse, son immobilité totale est un signal d'alerte pris très au sérieux dans la maison." },
        { key:'cerveau', label:'Cerveau', fact:"Un cerveau de chihuahua, c'est petit. Mais celui de Cannelle est redoutablement intelligent : il comprend tout, retient tout, et trouve toujours le moyen d'obtenir ce qu'il veut. C'est ici que se prennent toutes les grandes décisions stratégiques, en particulier celles qui mènent au prochain nugget." }
      ]
    },
    { key:'croquettes', label:'Gamelle de croquettes', group:'Cuisine', zoom:[220,330,140,120], fact:"Cette gamelle est presque toujours remplie, et pour cause : Cannelle déteste les croquettes. Il ne comprend absolument pas comment les autres chiens peuvent manger ça volontairement. Pour lui, les croquettes ne sont pas un repas, mais une décoration particulièrement peu appétissante." },
    { key:'nuggets', label:'Assiette de nuggets', group:'Cuisine', zoom:[280,320,135,120], fact:"Les nuggets sont le repas préféré de Cannelle. Il reconnaît leur odeur avant même que l’assiette arrive dans la pièce et peut apparaître en quelques secondes dès qu’il entend un emballage s’ouvrir. S’il pouvait choisir son menu, il en réclamerait matin, midi et soir — même si cela doit évidemment rester un plaisir exceptionnel." },
    { key:'crepes', label:'Crêpes', group:'Cuisine', zoom:[205,390,145,135], fact:"Les crêpes sont le dessert préféré de Cannelle. Il affirme pouvoir reconnaître leur odeur à plusieurs kilomètres et arrive généralement dans la cuisine avant même que la première crêpe ait quitté la poêle. Aucun parfum ne semble capable de rivaliser avec celui d’une pile encore chaude." },
    { key:'jouet', label:'Doudou abîmé', group:'Salon', zoom:[900,655,175,145], fact:"Aucun doudou n’a jamais survécu très longtemps à Cannelle… sauf un. Son instinct de loup miniature le pousse à mâchouiller, secouer et déchiqueter ses peluches jusqu’à ce qu’elles deviennent méconnaissables. Ce vieux doudou abîmé est donc moins un jouet qu’un véritable survivant." },
    { key:'laisse', label:'Laisse', group:'Salon', zoom:[860,565,155,150], fact:"La simple vue d’une laisse suffit à mettre Cannelle en extase : pour lui, elle annonce forcément une nouvelle promenade. Mais entre sa force, sa vitesse et son talent pour l’évasion, aucune laisse n’a encore réussi à le retenir très longtemps. Il a déjà trouvé le moyen de se libérer de chacune d’entre elles, avant de partir courir comme si rien ne s’était passé." },
    { key:'cage', label:'Cage', group:'Salon', zoom:[900,365,155,175], fact:"La légende raconte que cette cage n’aurait servi qu’une seule fois, lorsque Cannelle avait deux mois. Depuis ce jour, il refuse catégoriquement d’y remettre une patte et ne dort plus que dans de grands lits XXL, de préférence ceux initialement réservés aux humains." },
    { key:'panier_chien', label:'Panier', group:'Salon', zoom:[790,365,150,145], fact:"Tous les chiens qui possèdent un panier finissent tôt ou tard par dormir dedans. Tous, sauf Cannelle. Malgré son confort évident, il préfère systématiquement le canapé, une couverture ou le lit des humains. Le panier sert donc surtout aux invités et à la décoration." },
    { key:'couverture', label:'Couverture du canapé', group:'Salon', zoom:[470,540,210,160], fact:"Cette couverture est probablement la meilleure amie de Cannelle. Il adore disparaître dessous pour dormir, se reposer ou simplement s’isoler du reste du monde. Un jour, quelqu’un a regardé sous la couverture et l’a surpris en train de faire quelque chose d’assez étrange… mais nous n’en dirons pas davantage. Cannelle affirme également qu’une personne se serait déjà allongée sur lui sans le voir. Il refuse, là encore, de donner plus de détails." },
    { key:'camion_jouet', label:'Camion-jouet', group:'Salon', zoom:[660,275,135,125], fact:"Voici la toute première voiture de Cannelle, achetée juste après l’obtention de son permis. Il a décidé de la conserver comme pièce de collection, même s’il ne la conduit plus aujourd’hui : Cannelle préfère désormais voyager avec sa chauffeuse privée." },
    { key:'escalier', label:'Escalier', group:'Maison', zoom:[620,95,250,300], fact:"Un jour, Cannelle est brusquement tombé dans cet escalier. L’incident l’a profondément changé et il en est resté traumatisé pendant longtemps, avant de finir par comprendre que ce n’était apparemment qu’un jeu. Quant à la personne qui l’aurait volontairement lâché dans les marches, Cannelle refuse toujours de révéler son identité." },
    { key:'lit', label:'Lit', group:'Chambre', zoom:[960,65,380,310], fact:"Le lit est l’un des endroits préférés de Cannelle. Il peut y dormir dans absolument toutes les positions : en boule, étalé de tout son long, la tête dans l’oreiller et même sur le dos. Cette dernière position, signe d’une confiance totale chez un chien, il ne l’adopte toutefois qu’en présence d’une certaine personne. Et si le lit devient trop rempli, la règle est simple : Cannelle passe avant les humains." },
    { key:'garde_robe', label:'Garde-robe', group:'Chambre', zoom:[1230,35,155,230], fact:"Cette garde-robe renferme toute la collection de vêtements d’occasion de Cannelle. Costumes, manteaux et tenues improbables y attendent leur prochaine apparition. Cannelle tient beaucoup à la seconde patte : pourquoi acheter neuf quand on peut être élégant tout en donnant une nouvelle vie à ses vêtements ?",
      parts: [
        { key:'chapeau_chinois', label:'Chapeau chinois', fact:"Ce chapeau chinois est un souvenir rapporté de là-bas. Cannelle apprécie beaucoup la culture chinoise, et il aime le ressortir de temps en temps pour se remémorer ce voyage." },
        { key:'chapeau_mysterieux', label:'Chapeau mystérieux', fact:"Personne n'a jamais vu Cannelle porter ce chapeau, et pourtant il est bel et bien chez lui. Certaines rumeurs racontent qu'il l'utiliserait lors de rencontres dans des lieux secrets. D'autres, plus folles encore, affirment que c'est grâce à lui qu'il aurait obtenu toute sa fortune." },
        { key:'doudoune_grise', label:'Doudoune grise', fact:"Cette doudoune tient bien chaud à Cannelle, pratique les jours de grand froid même s'il n'aime pas franchement porter quoi que ce soit sur lui. Ceci dit, il est tellement robuste qu'il pourrait très bien sortir sans, même sous la neige, si l'envie lui prenait." },
        { key:'veste_noire', label:'Veste noire', fact:"Une veste noire sobre et élégante, parfaite quand Cannelle veut se donner un genre soigné sans trop en faire." },
        { key:'veste_bleue', label:'Veste bleue', fact:"Plus décontractée que sa version noire, cette veste bleue accompagne Cannelle dans ses balades du dimanche. Il prétend qu'elle se marie parfaitement avec sa couleur de pelage naturelle." },
        { key:'polo_ralph_lauren', label:'Polo Ralph Lauren', fact:"Une tenue chic et décontractée que Cannelle réserve aux grands événements. C'est d'ailleurs celle qu'il portait pour sa fameuse photo d'anniversaire." },
        { key:'chaussures_chien', label:'Chaussures pour chien', fact:"Cannelle ne met jamais de chaussures, même à l'époque où il était président : il trouve ça tout simplement désagréable et déteste marcher avec quoi que ce soit aux pattes." },
        { key:'costume_president', label:'Costume de président', fact:"LE costume, celui qui rappelle son glorieux mandat officieux à la tête des États-Unis. Cannelle ne le sort que pour les grandes déclarations solennelles, généralement suivies d'une demande de nuggets." },
        { key:'chapeau_mexicain', label:'Chapeau de mexicain', fact:"Ce sombrero miniature transforme instantanément Cannelle en mariachi, et vient surtout honorer ses origines mexicaines dont il est très fier. Il ne manque plus que la petite guitare, mais l'ambiance festive, elle, est déjà bien présente." },
        { key:'perruque_gothique', label:'Perruque gothique', fact:"Cannelle a longtemps caché cette perruque : il a traversé une phase gothique dont il n'est pas franchement fier de parler. Mais depuis qu'une photo a fuité sur Internet, tout le monde est déjà au courant, de toute façon." },
        { key:'tenue_prince', label:'Tenue de prince', fact:"Cette tenue de prince, Cannelle la garde précieusement pour les très grandes occasions, celles qui méritent vraiment qu'il sorte le grand jeu." }
      ]
    },
    { key:'chaussettes', label:'Chaussettes', group:'Chambre', zoom:[1250,185,135,110], fact:"Cannelle adore mordiller et renifler les chaussettes ainsi que les sous-vêtements qui traînent, surtout ce soutien-gorge. Attention cependant : il n’est absolument pas pervers. D’après lui, il ne s’agit que d’une enquête olfactive extrêmement sérieuse." },
    { key:'douche', label:'Douche', group:'Maison', zoom:[1230,335,210,255], fact:"Cannelle a vraiment peur de l’eau. La première fois qu’il a découvert la douche, il pensait naïvement qu’il s’agissait d’une immense fontaine conçue pour boire. Il a très vite compris son erreur : depuis, il évite soigneusement la salle de bain et lève une patte avec inquiétude dès qu’un jet d’eau s’approche." },
    { key:'frigo', label:'Réfrigérateur', group:'Cuisine', zoom:[385,210,150,225], fact:"Quand il était tout petit, Cannelle a un jour été retrouvé à l’intérieur de ce frigo, en train de dévorer tranquillement un gâteau qui n’était clairement pas pour lui. La photo de la scène est devenue virale, et c’est encore aujourd’hui l’un des souvenirs les plus embarrassants, et les plus drôles, de son enfance." },
    { key:'four', label:'Four', group:'Cuisine', zoom:[335,225,105,180], fact:"C’est dans ce four que Cannelle fait cuire ses nuggets jusqu’à ce qu’ils soient bien dorés et croustillants. Il reste généralement devant la porte pendant toute la cuisson, comme s’il pouvait accélérer le minuteur uniquement grâce à la puissance de son regard." },
    { key:'voiture', label:'Voiture', group:'Dehors', zoom:[250,625,240,270], fact:"Cannelle dispose aujourd’hui de sa propre chauffeuse privée, chargée de le conduire partout où il le souhaite. Il s’installe confortablement, choisit la destination et supervise le trajet depuis son siège, généralement en direction d’un parc, d’une promenade ou du restaurant de nuggets le plus proche." },
    { key:'garage', label:'Garage', group:'Dehors', zoom:[50,600,190,290], fact:"Le garage de Cannelle, c’est un peu la caverne d’Ali Baba. La rumeur veut qu’il y cache plusieurs dizaines de mini-frigos cadenassés, remplis à ras bord de nuggets et de viande. Personne n’a jamais réussi à vérifier, et Cannelle compte bien que ça reste ainsi." },
    { key:'camion', label:'Sirènes', group:'Rue', zoom:[1130,720,406,285], fact:"Dès qu’une sirène retentit — camion de pompiers, ambulance ou voiture de police — Cannelle lève la tête et pousse un long hurlement comme un loup sous la pleine lune. Personne ne sait vraiment pourquoi, mais cela vient sûrement de ses ancêtres : quelque part dans son arbre généalogique se cache peut-être un loup miniature." },
    { key:'ballon', label:'Ballon', group:'Jardin', zoom:[305,65,115,105], fact:"Cannelle a toujours été très fort au football. Rapide, précis et impossible à arrêter lorsqu’il prend le ballon, il se considère comme un véritable joueur professionnel… même si ses matchs se déroulent surtout dans le jardin." },
    { key:'chien_exterieur', label:'Rox (frère de Cannelle)', group:'Rue', zoom:[825,790,155,145], fact:"Rox est le frère de Cannelle. Pourtant, on le voit très rarement dehors et les deux frères ne se croisent presque jamais, alors qu’ils étaient autrefois inséparables. Rox ne recevrait chez lui que des croquettes et des biscottes — un régime que Cannelle déteste — et ses maîtres sont soupçonnés de ne pas toujours bien s’occuper de lui." },
    { key:'chat_fenetre', label:'Chat', group:'Dehors', zoom:[0,390,110,150], fact:"Autrefois, Cannelle n’aimait pas du tout les chats et cherchait souvent à les effrayer. Avec le temps, il s’est assagi et entretient désormais de bonnes relations avec eux. Il prévoit même d’accorder une place de plus en plus importante aux chats dans son programme présidentiel — une ouverture diplomatique historique." },
    { key:'hautes_herbes', label:'Hautes herbes', group:'Jardin', zoom:[960,730,145,150], fact:"Cannelle vient parfois mâchouiller ces hautes herbes lorsqu’il ressent une gêne à l’estomac. Il semble convaincu qu’elles l’aident à se soulager, même si les chiens peuvent aussi manger de l’herbe simplement par goût ou par habitude. Il choisit toujours ses brins avec le sérieux d’un véritable herboriste." },
    { key:'barbecue', label:'Ancien barbecue', group:'Jardin', zoom:[720,0,150,145], fact:"Un jour, Cannelle a découvert plusieurs chatons nouveau-nés cachés sous cet ancien barbecue. Il leur a sauvé la vie et serait même parti chasser pour leur rapporter de quoi manger. Depuis, ce barbecue reste le souvenir de l’un de ses actes les plus héroïques." },
    { key:'maison_rouge', label:'Voisins', group:'Dehors', zoom:[1430,90,106,480], fact:"C’est là que vit Rox. Chez les voisins, la vie est très différente : on se nourrit principalement de biscottes, on ne prend pas de douche, et les nuggets n’existent pas. Cannelle préfère ne pas trop y penser." },
    { key:'homme', label:'Homme', group:'Rue', zoom:[0,625,145,210], fact:"Cannelle n’aime pas beaucoup les hommes et aboie souvent sur eux lorsqu’ils s’approchent. Dans sa vision politique la plus radicale, il rêverait même d’un monde sans hommes. Il tolère toutefois quelques exceptions soigneusement sélectionnées — principalement ceux qui apportent des nuggets." },
    { key:'porte_entree', label:'Porte d’entrée', group:'Maison', zoom:[790,120,130,215], fact:"Cannelle a pris l’habitude de gratter cette porte lorsqu’il veut rentrer. Il n’a même pas besoin de faire entendre sa voix : quelqu’un vient toujours lui ouvrir. Selon lui, il y aura toujours une personne pour l’attendre derrière la porte." },
    { key:'paillasson', label:'Paillasson', group:'Maison', zoom:[790,325,130,85], fact:"Fun fact sur Cannelle : il adore s’installer sur ce paillasson dans une position pour le moins étrange, les deux pattes avant posées dessus et la tête bien allongée, tandis que l’arrière-train et les pattes arrière restent levés bien haut. La communauté scientifique n’a toujours pas réussi à expliquer ce mystère." },
    { key:'telephone', label:'Téléphone', group:'Cuisine', zoom:[235,225,120,100], fact:"N’essayez pas d’obtenir une photo parfaite de Cannelle : au moment précis où l’appareil se déclenche, il détourne systématiquement le regard. Son téléphone contient donc surtout des oreilles coupées, des museaux flous et des portraits de profil involontaires. Certains pensent qu’il protège simplement son droit à l’image." },
    { key:'television', label:'Télévision', group:'Salon', zoom:[1010,475,175,190], fact:"Cannelle n’a pas le temps de regarder la télévision. Même les dessins animés spécialement conçus pour les chiens ne parviennent pas à retenir son attention : entre ses promenades, ses siestes, ses repas et ses responsabilités présidentielles, son emploi du temps est beaucoup trop chargé." },
    { key:'poubelle_rue', label:'Poubelle de rue', group:'Rue', zoom:[1040,745,145,165], fact:"Bien qu’il soit probablement le chihuahua le plus propre du quartier, Cannelle adore inspecter les poubelles. Ce n’est pas une question de saleté : il affirme qu’elles lui permettent de savoir exactement ce qui s’est passé dans le voisinage. Pour lui, chaque odeur est une information et chaque sac contient les archives secrètes de la rue." },
    { key:'panier_jouets', label:'Panier de jouets', group:'Salon', zoom:[735,380,135,125], fact:"Ce panier rassemble tous les doudous emblématiques de Cannelle. Il les a presque tous anéantis au fil des années, sauf un : un petit chat noir qui lui a été offert pour son anniversaire. C’est le seul doudou qu’il ait toujours conservé intact.",
      parts: [
        { key:'chat_noir_peluche', label:'Chat noir', fact:"Ce chat noir est un cadeau reçu d’une mystérieuse personne pour l’anniversaire de Cannelle. C’est le seul doudou qu’il n’ait jamais abîmé, pas même effleuré, un vrai mystère que personne n’a réussi à percer. Certains pensent qu’il s’agit simplement d’un immense respect pour la personne qui le lui a offert." },
        { key:'doudou_gris', label:'Doudou gris', fact:"Ce doudou gris fait partie des habitués du panier de Cannelle. Ce n’est pas son préféré, mais il a su gagner sa place au fil du temps : encore intact, il continue de servir pour de bonnes sessions de jeu." },
        { key:'tigrou', label:'Tigrou', fact:"Tigrou est le tout premier doudou que Cannelle ait jamais eu. Dès son plus jeune âge, il adorait s’entraîner au catch avec lui, enchaînant les prises avec un aplomb impressionnant pour un si petit chiot. Un vrai combattant né." },
        { key:'canard_abime', label:'Canard abîmé', fact:"Cannelle avait reçu des dizaines de canards en peluche de toutes les couleurs pour son anniversaire. Aucun n’a survécu, sauf celui-ci : tous les autres y sont passés, dévorés sans la moindre pitié par son instinct de loup miniature. Ce canard reste donc l’unique rescapé de cette hécatombe." },
        { key:'canard_jaune', label:'Canard jaune', fact:"Ce canard jaune, Cannelle l’aimait plutôt bien. Mais il raconte qu’il l’embêtait beaucoup, et qu’il n’hésitait jamais à lui sauter dessus pour le calmer un peu." },
        { key:'chaussette', label:'Chaussette', fact:"Malgré tous les doudous qui remplissent ce panier, ce que Cannelle préfère par-dessus tout reste une bonne vieille chaussette, ou à défaut un soutien-gorge égaré. Mordiller, secouer, renifler : rien ne l’amuse davantage qu’un vêtement qui ne lui appartient pas." },
        { key:'sucette', label:'Sucette', fact:"Cannelle voue une affection toute particulière à cette sucette, sans jamais avoir cherché à la manger ni à la mâchouiller. Il se contente de la garder précieusement près de lui, comme un doudou à part entière." }
      ]
    },
    { key:'mini_salle_sport', label:'Mini-salle de musculation', group:'Jardin', zoom:[400,35,190,145], fact:"Vous vous êtes toujours demandé comment Cannelle faisait pour être aussi musclé ? Maintenant, vous le savez : il possède sa propre salle de musculation et s’y entraîne une fois par jour. Son secret avant chaque séance serait un nugget booster." },
    { key:'coffre_fort', label:'Coffre-fort', group:'Chambre', zoom:[1270,105,120,145], fact:"Cannelle conserve un coffre-fort dans un lieu secret de la maison, dont l’emplacement réel n’est jamais dévoilé sur les images. Il y garde l’argent de ses abonnés, précieusement accumulé au fil du temps. Mais son véritable trésor, celui qui compte plus que tout le reste, c’est un authentique nugget en or : son bien le plus précieux, presque sacré à ses yeux." },
    { key:'medaillon_president', label:'Médaillon présidentiel', group:'Salon', secret:true, zoom:[900,255,120,100], fact:"Ce médaillon rappelle l’époque où Cannelle était président des États-Unis. Il le conserve précieusement dans ce tiroir, comme le dernier vestige tangible de son glorieux mandat." },
    { key:'lettre_amour', label:'Lettre d’amour', group:'Chambre', secret:true, zoom:[1100,120,110,90], fact:"Cette lettre n’a jamais quitté ce tiroir. Cannelle l’a écrite pour une chihuahua qu’il a rencontrée chez elle, le temps d’un bisou volé. Un amour impossible : sa maman Kira ne veut pas qu’il se mélange. On peut y lire : « Je sais que nous deux, c’est impossible. Ma maman Kira ne veut pas que je me mélange. Mais depuis ce jour chez toi, je ne pense qu’à toi. Et toutes les fois où j’ai fugué, c’était pour te voir. » Personne ne sait s’il a un jour trouvé le courage de la lui envoyer." },
    { key:'carte_territoire', label:'Carte de son territoire', group:'Salon', secret:true, zoom:[500,450,120,100], fact:"Cette carte représente tout le territoire que Cannelle considère comme le sien. Il l’a annotée lui-même au fil du temps, y indiquant soigneusement les lieux stratégiques de son quartier, un vrai plan de campagne, digne d’un chef d’État." },
    { key:'carnet_notes_president', label:'Carnet de notes présidentiel', group:'Salon', secret:true, zoom:[650,450,110,90], fact:"Ce carnet contient les toutes premières idées de Cannelle pour son mandat : nuggets gratuits pour tous, crêpes obligatoires au dessert, et promenades rallongées certifiées par décret. Un programme ambitieux, jamais officiellement validé par qui que ce soit d’autre que lui-même." },
    { key:'nugget_or', label:'Nugget en or', group:'Chambre', secret:true, zoom:[1270,105,120,145], fact:"Voici LE trésor ultime de Cannelle : un authentique nugget en or, son bien le plus précieux entre tous. Le coffre-fort et la fameuse croix rouge de sa carte du territoire en parlaient depuis le début sans jamais le montrer, jusqu’à maintenant." },
    { key:'portrait_cannelle', label:'Portrait de Cannelle', group:'Salon', zoom:[1010,255,150,140], fact:"Ce portrait officiel trône fièrement dans la maison, comme il se doit pour un ancien chef d’État. Cannelle affirme avoir posé plusieurs heures pour l’artiste sans bouger une seule fois, ce que personne dans la maison ne confirme vraiment." },
    { key:'fenetre', label:'Fenêtre', group:'Maison', zoom:[550,120,130,180], fact:"Chaque matin, Cannelle grimpe sur ses pattes arrière et pose ses deux pattes avant sur le rebord de cette fenêtre pour observer les environs. Il appelle ça avoir « une vision claire des choses » : un vrai petit rituel matinal, presque sacré." },
    { key:'fleur', label:'Fleur', group:'Jardin', zoom:[550,20,110,90], fact:"Malgré les apparences, Cannelle est en réalité très romantique et attentionné. Il n’a pourtant jamais eu de petite amie et reste étonnamment discret sur le sujet. Certains pensent qu’il a simplement beaucoup de mal à choisir la bonne chienne pour préserver sa lignée." },
    { key:'wc', label:'Toilettes', group:'Maison', zoom:[1340,400,90,90], fact:"Cannelle n’utilise jamais les toilettes : il préfère largement faire ses affaires dehors, où il veut et quand il veut. Après tout, c’est son quartier à lui, et il considère que les règles ne s’appliquent tout simplement pas à un chef d’État." }
  ];

  const escapeHtml = value => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

  function buildSmoothPath(points, smooth, closed) {
    if (!smooth) {
      const path = `M ${points.map(point => `${point[0]} ${point[1]}`).join(' L ')}`;
      return closed ? `${path} Z` : path;
    }
    const tension = 0.62;
    let path = `M ${points[0][0]} ${points[0][1]}`;
    for (let index = 0; index < points.length - 1; index += 1) {
      const p0 = points[index - 1] || points[index];
      const p1 = points[index];
      const p2 = points[index + 1];
      const p3 = points[index + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) * tension / 6, p1[1] + (p2[1] - p0[1]) * tension / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) * tension / 6, p2[1] - (p3[1] - p1[1]) * tension / 6];
      path += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0]} ${p2[1]}`;
    }
    return closed ? `${path} Z` : path;
  }

  function contourPath(object) {
    const saved = window.CANNELLE_CONTOURS && window.CANNELLE_CONTOURS[object.key];
    const points = Array.isArray(saved) ? saved : saved && saved.points;
    if (!Array.isArray(points) || points.length < 3) return '';

    const clean = points
      .filter(point => Array.isArray(point) && Number.isFinite(+point[0]) && Number.isFinite(+point[1]))
      .map(point => [
        Math.max(0, Math.min(SCENE_WIDTH, +point[0])),
        Math.max(0, Math.min(SCENE_HEIGHT, +point[1]))
      ]);
    if (clean.length < 3) return '';
    return buildSmoothPath(clean, !!(saved && saved.smooth), !!(saved && saved.closed));
  }

  // Contour d'une partie (museau, dents, ...) : les points sont enregistrés
  // dans le repère de la propre photo de l'objet (voir editeur-contours.html),
  // donc pas de recadrage sur SCENE_WIDTH / SCENE_HEIGHT ici.
  function partContourPath(objectKey, part) {
    const store = window.CANNELLE_PART_CONTOURS && window.CANNELLE_PART_CONTOURS[objectKey];
    const saved = store && store[part.key];
    const points = Array.isArray(saved) ? saved : saved && saved.points;
    if (!Array.isArray(points) || points.length < 3) return '';

    const clean = points.filter(point => Array.isArray(point) && Number.isFinite(+point[0]) && Number.isFinite(+point[1]));
    if (clean.length < 3) return '';
    return buildSmoothPath(clean, !!(saved && saved.smooth), !!(saved && saved.closed));
  }

  // Points bruts d'une partie : sert uniquement à savoir si un contour
  // valide a été tracé pour cette partie (au moins 3 points), dans le
  // même repère que partContourPath.
  function partRawPoints(objectKey, partKey) {
    const store = window.CANNELLE_PART_CONTOURS && window.CANNELLE_PART_CONTOURS[objectKey];
    const saved = store && store[partKey];
    const points = Array.isArray(saved) ? saved : saved && saved.points;
    if (!Array.isArray(points)) return [];
    return points
      .filter(point => Array.isArray(point) && Number.isFinite(+point[0]) && Number.isFinite(+point[1]))
      .map(point => [+point[0], +point[1]]);
  }

  function loadProgress(validKeys) {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      const found = Array.isArray(saved.found) ? saved.found.filter(key => validKeys.has(key)) : [];
      return { found:new Set(found) };
    } catch (error) {
      return { found:new Set() };
    }
  }

  function saveProgress(state) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ found:[...state.found] }));
    } catch (error) {
      // La scène reste utilisable même si le navigateur bloque le stockage local.
    }
  }

  function loadAllPartsProgress() {
    try {
      return JSON.parse(localStorage.getItem(PARTS_SAVE_KEY) || '{}');
    } catch (error) {
      return {};
    }
  }

  function loadPartsProgress(objectKey, validKeys) {
    const all = loadAllPartsProgress();
    const found = Array.isArray(all[objectKey]) ? all[objectKey].filter(key => validKeys.has(key)) : [];
    return { found:new Set(found) };
  }

  function savePartsProgress(objectKey, state) {
    try {
      const all = loadAllPartsProgress();
      all[objectKey] = [...state.found];
      localStorage.setItem(PARTS_SAVE_KEY, JSON.stringify(all));
    } catch (error) {
      // La scène reste utilisable même si le navigateur bloque le stockage local.
    }
  }

  function start() {
    if (window.__CANNELLE_UNIVERSE_STARTED__) return;
    window.__CANNELLE_UNIVERSE_STARTED__ = true;

    const mount = document.getElementById('univers-cannelle-app');
    if (!mount) return;

    const playable = OBJECTS.map(object => ({ ...object, path:contourPath(object) })).filter(object => object.path);
    const playableKeys = new Set(playable.map(object => object.key));
    const secretObjects = playable.filter(object => object.secret);
    const interactiveObjects = playable.filter(object => !object.secret && object.parts && object.parts.length);
    const simpleObjects = playable.filter(object => !object.secret && !(object.parts && object.parts.length));
    const progress = loadProgress(playableKeys);

    const style = document.createElement('style');
    style.textContent = `
      #fiche { max-width:1760px; }
      .uc-shell { color:#3a2a1e; }
      .uc-privacy-note { display:flex; align-items:center; gap:10px; width:100%; margin:12px 0 0; padding:9px 14px; border-radius:12px; background:#fffaf3; border:1px solid #e6ceb0; color:#8a7156; font-size:.74rem; line-height:1.3; overflow-x:auto; }
      .uc-privacy-icon { flex:0 0 18px; width:18px; height:18px; border-radius:50%; background:#e9c9a0; color:#6b4a26; font-size:.66rem; font-weight:900; font-style:normal; font-family:Georgia,serif; display:grid; place-items:center; }
      .uc-privacy-text { font-style:italic; white-space:nowrap; }
      .uc-gauge { margin-bottom:18px; background:linear-gradient(165deg,#fffdf8,#f5e8d4); border:1px solid #e6ceb0; border-radius:18px; padding:14px 18px; box-shadow:0 10px 26px rgba(84,53,28,.1); }
      .uc-gauge-head { display:flex; align-items:baseline; justify-content:space-between; gap:10px; margin-bottom:9px; }
      .uc-gauge-label { font-family:'Playfair Display',serif; font-size:1rem; color:#3a2a1e; }
      .uc-gauge-count { font-size:.76rem; font-weight:900; color:#98775f; }
      .uc-gauge-count strong { color:#8a6238; font-size:.92rem; }
      .uc-gauge-track { height:12px; border-radius:999px; background:#eee1ce; border:1px solid #e0cbaf; overflow:hidden; }
      .uc-gauge-fill { height:100%; border-radius:999px; background:linear-gradient(90deg,#c9a35e,#8a6238); transition:width .5s cubic-bezier(.22,1,.36,1); }
      .uc-scene-card { position:relative; overflow:hidden; border-radius:22px; background:#251a13; box-shadow:0 16px 42px rgba(52,33,20,.24); line-height:0; }
      .uc-scene-card > img { display:block; width:100%; height:auto; }
      .uc-map { position:absolute; inset:0; width:100%; height:100%; }
      .uc-target { cursor:pointer; outline:none; }
      .uc-hit { fill:rgba(255,255,255,.001); stroke:none; pointer-events:all; }
      .uc-line { fill:transparent; stroke:rgba(255,255,255,.08); stroke-width:.75; vector-effect:non-scaling-stroke; pointer-events:none; filter:drop-shadow(0 0 1px rgba(0,0,0,.5)); transition:fill .18s,stroke .18s,filter .18s,opacity .18s; }
      .uc-target:hover .uc-line,.uc-target:focus-visible .uc-line { fill:rgba(255,255,255,.09); stroke:#fff; stroke-width:1.7; filter:drop-shadow(0 0 4px #fff); }
      .uc-target--has-parts:hover .uc-line,.uc-target--has-parts:focus-visible .uc-line { fill:rgba(255,199,84,.16); stroke:#ffcf4d; stroke-width:1.9; filter:drop-shadow(0 0 5px #ffcf4d); }
      .uc-target--secret:hover .uc-line,.uc-target--secret:focus-visible .uc-line { fill:rgba(167,139,250,.18); stroke:#a78bfa; stroke-width:1.9; filter:drop-shadow(0 0 5px #a78bfa); }

      .uc-load-warning { margin-top:14px; padding:12px 15px; border-radius:13px; background:#fff3cd; color:#725818; font-size:.78rem; line-height:1.45; }
      .uc-toast { position:fixed; left:50%; bottom:28px; z-index:700; max-width:calc(100vw - 30px); transform:translate(-50%,120px); opacity:0; padding:12px 18px; border-radius:999px; background:#2f2118; color:#fff; box-shadow:0 14px 30px rgba(0,0,0,.28); font-weight:900; font-size:.82rem; transition:.25s ease; pointer-events:none; }
      .uc-toast.is-visible { transform:translate(-50%,0); opacity:1; }
      .uc-overlay { position:fixed; inset:0; z-index:650; display:none; align-items:center; justify-content:center; padding:20px; background:rgba(28,18,11,.72); backdrop-filter:blur(4px); }
      .uc-overlay.is-open { display:flex; }
      .uc-modal { width:min(590px,100%); max-height:calc(100vh - 40px); overflow:auto; border-radius:22px; background:#fffaf3; box-shadow:0 28px 70px rgba(0,0,0,.42); animation:ucPop .22s ease-out; }
      .uc-modal.uc-modal--hero { width:min(1040px,95vw); }
      @keyframes ucPop { from { transform:scale(.94); opacity:0; } }
      .uc-modal-visual { position:relative; aspect-ratio:16/9; overflow:hidden; background:#dfcfbb; }
      .uc-object-photo { display:none; width:100%; height:100%; object-fit:cover; }
      .uc-object-photo.is-ready { display:block; }
      .uc-close { position:absolute; top:12px; right:12px; z-index:2; width:38px; height:38px; border:0; border-radius:50%; background:rgba(25,17,11,.72); color:#fff; font-size:1rem; cursor:pointer; }
      .uc-modal-body { padding:22px 24px 25px; }
      .uc-discovered { color:#3b9766; font-size:.68rem; font-weight:900; letter-spacing:.08em; text-transform:uppercase; }
      .uc-modal h2 { margin:4px 0 10px; font-family:'Playfair Display',serif; font-size:1.75rem; }
      .uc-modal p { margin:0; color:#654b3a; line-height:1.6; font-size:.9rem; }
      /* Effet de révélation la toute première fois qu'on découvre un objet ou une partie */
      @keyframes ucRevealPop { 0% { transform:scale(.86); opacity:0; filter:brightness(1.5) saturate(1.25); } 55% { opacity:1; } 100% { transform:scale(1); filter:brightness(1) saturate(1); } }
      @keyframes ucRevealGlow { 0% { box-shadow:inset 0 0 0 0 rgba(255,214,158,.9), 0 0 0 0 rgba(201,111,47,.55); } 100% { box-shadow:inset 0 0 0 0 rgba(255,214,158,0), 0 0 0 30px rgba(201,111,47,0); } }
      .uc-reveal-pop { animation:ucRevealPop .55s cubic-bezier(.22,1,.36,1); }
      .uc-reveal-glow { animation:ucRevealGlow .9s ease-out; }
      /* Bandeau "Collection" en bas de la scène : grille de vignettes, pensée pour un grand nombre d'objets */
      .uc-panel-head { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:14px; }
      .uc-panel-head h2, .uc-panel-head h3 { margin:0; font-family:'Playfair Display',serif; color:#3a2a1e; }
      .uc-panel-head h2 { font-size:1.15rem; }
      .uc-panel-head h3 { font-size:.95rem; }
      .uc-list-progress { flex:0 0 auto; font-size:.72rem; font-weight:900; color:#98775f; background:#fff; border:1px solid #e6ceb0; border-radius:999px; padding:4px 10px; white-space:nowrap; }
      .uc-list-progress strong { color:#c96f2f; }
      .uc-collection { margin-top:22px; background:linear-gradient(165deg,#fffdf8,#f5e8d4); border:1px solid #e6ceb0; border-radius:22px; padding:18px 20px 20px; box-shadow:0 12px 30px rgba(84,53,28,.1); }
      .uc-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(84px,1fr)); gap:10px; }
      .uc-collection-group { margin-bottom:20px; }
      .uc-collection-group:last-child { margin-bottom:0; }
      .uc-collection-subhead { margin:0 0 11px; display:flex; align-items:center; gap:9px; font-size:.74rem; font-weight:900; letter-spacing:.04em; color:#8a6238; text-transform:uppercase; }
      .uc-collection-subhead--secret { color:#7c5cd6; }
      .uc-collection-subhead::after { content:''; flex:1; height:1px; background:#ecd9c2; }
      .uc-collection-subcount { color:#a4835f; font-weight:700; text-transform:none; letter-spacing:normal; }
      .uc-tile[hidden] { display:none; }
      .uc-collection-group[hidden] { display:none; }
      .uc-grid--compact { grid-template-columns:repeat(auto-fill,minmax(68px,1fr)); gap:8px; }
      .uc-tile { border-radius:14px; transition:opacity .3s ease; }
      .uc-tile:not(.is-found) { opacity:.55; }
      .uc-tile-btn { width:100%; display:flex; flex-direction:column; align-items:center; gap:6px; padding:8px 4px; border:0; background:transparent; border-radius:14px; cursor:default; text-align:center; font:inherit; color:inherit; }
      .uc-tile.is-found .uc-tile-btn { cursor:pointer; }
      .uc-tile.is-found .uc-tile-btn:hover { background:rgba(201,111,47,.12); }
      .uc-tile-thumb { width:50px; height:50px; border-radius:12px; overflow:hidden; display:grid; place-items:center; background:#eadbc8; color:#a4835f; font-weight:900; }
      .uc-grid--compact .uc-tile-thumb { width:40px; height:40px; }
      .uc-tile-thumb img { width:100%; height:100%; object-fit:cover; display:block; }
      .uc-tile-thumb--locked { border:1.5px dashed #cbab86; background:#f3e7d6; }
      .uc-tile-label { font-size:.66rem; font-weight:700; color:#5a4535; line-height:1.15; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .uc-tile-label--locked { color:#a4835f; font-style:italic; font-weight:600; }
      .ucd-visual { position:relative; background:#dfcfbb; }
      .ucd-photo { display:block; width:100%; height:auto; opacity:0; transition:opacity .25s ease; }
      .ucd-photo.is-ready { opacity:1; }
      .ucd-map { position:absolute; inset:0; width:100%; height:100%; }
      .ucd-body { padding:22px 24px 25px; }
      .ucd-body p { margin:0; color:#654b3a; line-height:1.6; font-size:.9rem; }
      .ucd-parts-block { margin-top:18px; padding-top:16px; border-top:1px solid #ecd9c2; }
      .ucd-back { margin-top:16px; display:inline-flex; align-items:center; gap:6px; border:1px solid #e6ceb0; border-radius:999px; background:#fff; color:#3a2a1e; padding:9px 16px; font-weight:800; font-size:.8rem; cursor:pointer; }
      .ucd-back:hover { background:#fff0e3; border-color:#e2ad7c; }
      /* Pop-up de tutoriel affiché la première fois qu'on arrive sur l'onglet */
      .uc-intro-overlay { position:fixed; inset:0; z-index:660; display:none; align-items:center; justify-content:center; padding:20px; background:rgba(28,18,11,.72); backdrop-filter:blur(4px); }
      .uc-intro-overlay.is-open { display:flex; }
      .uc-intro-card { position:relative; width:min(440px,100%); max-height:calc(100vh - 40px); overflow:hidden; border-radius:24px; background:#fffaf3; box-shadow:0 28px 70px rgba(0,0,0,.42); animation:ucPop .22s ease-out; }
      .uc-intro-banner { padding:26px 28px 22px; text-align:center; background:linear-gradient(165deg,#fffdf8,#ecdcc4); border-bottom:1px solid #e6ceb0; }
      .uc-intro-banner h2 { margin:0; font-family:'Playfair Display',serif; font-size:1.3rem; color:#3a2a1e; }
      .uc-intro-body { padding:22px 24px; }
      .uc-intro-body p { margin:0 0 13px; color:#5a4535; line-height:1.6; font-size:.86rem; }
      .uc-intro-body p:last-child { margin-bottom:0; }
      .uc-intro-close { margin:2px 20px 22px; display:block; width:calc(100% - 40px); border:1px solid #3a2a1e; border-radius:999px; background:#3a2a1e; color:#fff; padding:13px 16px; font-weight:800; font-size:.9rem; cursor:pointer; }
      .uc-intro-close:hover { background:#241a12; }
      .uc-victory-overlay { position:fixed; inset:0; z-index:670; display:none; align-items:center; justify-content:center; padding:20px; background:rgba(28,18,11,.78); backdrop-filter:blur(4px); }
      .uc-victory-overlay.is-open { display:flex; }
      .uc-victory-card { width:min(420px,100%); max-height:calc(100vh - 40px); overflow:auto; border-radius:24px; background:#fffaf3; box-shadow:0 28px 70px rgba(0,0,0,.45); animation:ucPop .3s cubic-bezier(.22,1,.36,1); }
      .uc-victory-banner { padding:30px 26px 22px; text-align:center; background:linear-gradient(165deg,#f7e2a8,#c96f2f); color:#3a2a1e; }
      .uc-victory-banner h2 { margin:0 0 8px; font-family:'Playfair Display',serif; font-size:1.5rem; }
      .uc-victory-banner p { margin:0; font-size:.86rem; color:#4a3320; line-height:1.5; }
      .uc-victory-body { padding:20px 24px 4px; display:flex; flex-direction:column; gap:10px; }
      .uc-victory-reward { display:flex; align-items:center; gap:10px; padding:12px 14px; border-radius:14px; background:#fff3e2; border:1px solid #e9c9a0; font-weight:800; font-size:.92rem; color:#5a4535; }
      .uc-victory-reward-icon { font-size:1.3rem; }
      /* Vignette volante : l'effet qui relie une découverte à sa place dans la Collection */
      .uc-fly-card { position:fixed; z-index:900; width:80px; height:80px; border-radius:14px; background-size:cover; background-position:center; background-color:#eadbc8; box-shadow:0 10px 26px rgba(0,0,0,.35); pointer-events:none; }
      @keyframes ucTileLand { 0% { box-shadow:0 0 0 12px rgba(201,111,47,.4); } 100% { box-shadow:0 0 0 0 rgba(201,111,47,0); } }
      .uc-tile-land { animation:ucTileLand .55s ease-out; border-radius:14px; }
      @media (max-width:700px) { .uc-scene-card { border-radius:15px; } }
      @media (prefers-reduced-motion:reduce) { .uc-line,.uc-toast,.ucd-photo,.uc-tile { transition:none; } .uc-reveal-pop,.uc-reveal-glow,.uc-tile-land { animation:none; } .uc-fly-card { display:none; } }
    `;
    document.head.appendChild(style);

    function tileMarkup(entity, isFound) {
      if (isFound) {
        return `<div class="uc-tile-btn"><span class="uc-tile-thumb"><img src="${IMAGE_DIR}objets/${entity.key}.webp" alt="" loading="lazy"></span><span class="uc-tile-label">${escapeHtml(entity.label)}</span></div>`;
      }
      return `<div class="uc-tile-btn"><span class="uc-tile-thumb uc-tile-thumb--locked">?</span><span class="uc-tile-label uc-tile-label--locked">???</span></div>`;
    }

    mount.innerHTML = `
      <div class="uc-shell">
        <div class="uc-gauge">
          <div class="uc-gauge-head">
            <span class="uc-gauge-label">Découvertes</span>
            <span class="uc-gauge-count" id="uc-gauge-count"><strong id="uc-gauge-current">0</strong> / ${TOTAL_DISCOVERIES}</span>
          </div>
          <div class="uc-gauge-track"><div class="uc-gauge-fill" id="uc-gauge-fill" style="width:0%"></div></div>
        </div>
        <div class="uc-scene-card" id="uc-scene">
          <img src="${IMAGE_DIR}${SCENE_IMAGE}" alt="La maison et le quartier de Cannelle">
          <svg class="uc-map" viewBox="0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}" preserveAspectRatio="none" aria-label="Objets interactifs de la scène">
            ${playable.map(object => `<g class="uc-target${object.parts && object.parts.length ? ' uc-target--has-parts' : ''}${object.secret ? ' uc-target--secret' : ''}" data-object="${object.key}" tabindex="0" role="button" aria-label="${escapeHtml(object.label)}"><title>${escapeHtml(object.label)}</title><path class="uc-hit" d="${object.path.trim().endsWith('Z') ? object.path : `${object.path} Z`}"></path><path class="uc-line" d="${object.path}"></path></g>`).join('')}
          </svg>
        </div>
        <p class="uc-privacy-note"><span class="uc-privacy-icon">i</span><span class="uc-privacy-text">Par souci de confidentialité, les images de cette scène ne sont pas les vraies photos du lieu où vit Cannelle : elles ont été recréées spécialement, pour ne jamais révéler sa position réelle.</span></p>
        ${playable.length !== OBJECTS.length ? `<div class="uc-load-warning"><strong>${playable.length} contour${playable.length > 1 ? 's' : ''} chargé${playable.length > 1 ? 's' : ''} sur ${OBJECTS.length}.</strong> Les objets sans contour réapparaîtront dès que le fichier contours.js sauvegardé par l’éditeur sera placé avec le site.</div>` : ''}
        <div class="uc-collection">
          <div class="uc-panel-head">
            <h2>Collection</h2>
            <span class="uc-list-progress"><strong id="uc-count">0</strong>/${playable.length}</span>
          </div>
          <div id="uc-list">
            ${secretObjects.length ? `
            <div class="uc-collection-group">
              <h3 class="uc-collection-subhead uc-collection-subhead--secret">Objets secrets <span class="uc-collection-subcount">(${secretObjects.length})</span></h3>
              <div class="uc-grid">
                ${secretObjects.map(object => `<div class="uc-tile" data-list-key="${object.key}">${tileMarkup(object, false)}</div>`).join('')}
              </div>
            </div>` : ''}
            ${interactiveObjects.length ? `
            <div class="uc-collection-group">
              <h3 class="uc-collection-subhead">Objets interactifs <span class="uc-collection-subcount">(${interactiveObjects.length})</span></h3>
              <div class="uc-grid">
                ${interactiveObjects.map(object => `<div class="uc-tile" data-list-key="${object.key}">${tileMarkup(object, false)}</div>`).join('')}
              </div>
            </div>` : ''}
            ${simpleObjects.length ? `
            <div class="uc-collection-group">
              <h3 class="uc-collection-subhead">Objets simples <span class="uc-collection-subcount">(${simpleObjects.length})</span></h3>
              <div class="uc-grid">
                ${simpleObjects.map(object => `<div class="uc-tile" data-list-key="${object.key}">${tileMarkup(object, false)}</div>`).join('')}
              </div>
            </div>` : ''}
          </div>
        </div>
      </div>
      <div class="uc-toast" id="uc-toast" aria-live="polite"></div>
      <div class="uc-overlay" id="uc-overlay" role="dialog" aria-modal="true" aria-label="Objet découvert"><div class="uc-modal" id="uc-modal"></div></div>
      <div class="uc-intro-overlay" id="uc-intro-overlay" role="dialog" aria-modal="true" aria-label="Comment jouer">
        <div class="uc-intro-card">
          <div class="uc-intro-banner">
            <h2>Bienvenue dans l’Univers de Cannelle</h2>
          </div>
          <div class="uc-intro-body">
            <p>Tu vas explorer l’univers de Cannelle : cette scène cache environ ${TOTAL_DISCOVERIES} objets à découvrir au total, en comptant ceux qui cachent eux-mêmes d’autres objets à l’intérieur.</p>
            <p>Quand tu passes la souris sur la scène, un contour apparaît autour des éléments à trouver. Un contour blanc signale un objet simple : clique dessus pour découvrir son histoire. Un contour doré signale un objet qui cache en plus d’autres objets à trouver à l’intérieur.</p>
            <p>Chaque découverte remplit la jauge en haut de la page, et vient s’ajouter à ta collection tout en bas.</p>
          </div>
          <button class="uc-intro-close" id="uc-intro-close" type="button">C’est parti !</button>
        </div>
      </div>
      <div class="uc-victory-overlay" id="uc-victory-overlay" role="dialog" aria-modal="true" aria-label="Univers complet">
        <div class="uc-victory-card">
          <div class="uc-victory-banner">
            <h2>Univers complet !</h2>
            <p>Tu as découvert tous les objets de l’Univers de Cannelle. Pour te récompenser :</p>
          </div>
          <div class="uc-victory-body">
            <div class="uc-victory-reward"><span class="uc-victory-reward-icon">🪙</span><span>+${VICTORY_NUGGETS} Nuggets</span></div>
          </div>
          <button class="uc-intro-close" id="uc-victory-close" type="button">Super !</button>
        </div>
      </div>
    `;

    const count = document.getElementById('uc-count');
    const listEl = document.getElementById('uc-list');
    const toast = document.getElementById('uc-toast');
    const overlay = document.getElementById('uc-overlay');
    const modal = document.getElementById('uc-modal');
    const introOverlay = document.getElementById('uc-intro-overlay');
    const victoryOverlay = document.getElementById('uc-victory-overlay');
    const gaugeCountEl = document.getElementById('uc-gauge-count');
    const gaugeFillEl = document.getElementById('uc-gauge-fill');
    let toastTimeout = null;
    let pendingFlyKey = null;
    function showToast(message) {
      toast.textContent = message;
      toast.classList.add('is-visible');
      window.clearTimeout(toastTimeout);
      toastTimeout = window.setTimeout(() => toast.classList.remove('is-visible'), 2400);
    }
    // Jauge générale : additionne les objets trouvés et, pour chaque objet,
    // toutes ses parties déjà trouvées (tous objets confondus), sur le total
    // de référence TOTAL_DISCOVERIES.
    function renderGauge() {
      let total = progress.found.size;
      const allParts = loadAllPartsProgress();
      Object.keys(allParts).forEach(key => {
        if (Array.isArray(allParts[key])) total += allParts[key].length;
      });
      const capped = Math.min(total, TOTAL_DISCOVERIES);
      if (TOTAL_DISCOVERIES && total >= TOTAL_DISCOVERIES) {
        gaugeCountEl.textContent = 'Terminé';
      } else {
        gaugeCountEl.innerHTML = `<strong id="uc-gauge-current">${total}</strong> / ${TOTAL_DISCOVERIES}`;
      }
      gaugeFillEl.style.width = `${TOTAL_DISCOVERIES ? capped / TOTAL_DISCOVERIES * 100 : 0}%`;
    }
    function renderProgress() {
      count.textContent = progress.found.size;
      renderGauge();
      playable.forEach(object => {
        const isFound = progress.found.has(object.key);
        const target = mount.querySelector(`[data-object="${object.key}"]`);
        if (target) target.classList.toggle('is-found', isFound);
        const tile = listEl.querySelector(`[data-list-key="${object.key}"]`);
        if (tile) {
          tile.classList.toggle('is-found', isFound);
          tile.innerHTML = tileMarkup(object, isFound);
        }
      });
    }
    listEl.addEventListener('click', event => {
      const tile = event.target.closest('.uc-tile.is-found');
      if (!tile) return;
      const object = playable.find(item => item.key === tile.dataset.listKey);
      if (object) discover(object);
    });

    // Anime une petite vignette qui s'envole depuis l'endroit où était la
    // fenêtre jusqu'à la case de l'objet dans la Collection, pour montrer
    // clairement où la découverte vient d'atterrir. Le défilement automatique
    // vers la Collection n'a lieu qu'une seule fois (juste pour montrer où
    // elle se trouve) : ensuite, seule la vignette volante subsiste.
    let hasScrolledToLibrary = true;
    try { hasScrolledToLibrary = localStorage.getItem(LIBRARY_SCROLL_KEY) === '1'; } catch (error) { hasScrolledToLibrary = true; }

    function flyToCollectionTile(key, originRect) {
      const tile = listEl.querySelector(`.uc-tile[data-list-key="${key}"]`);
      if (!tile || !originRect) return;
      const launchFlyer = () => {
        const tileRect = tile.getBoundingClientRect();
        const flyer = document.createElement('div');
        flyer.className = 'uc-fly-card';
        flyer.style.backgroundImage = `url('${IMAGE_DIR}objets/${key}.webp')`;
        const startX = originRect.left + originRect.width / 2 - 40;
        const startY = originRect.top + originRect.height / 2 - 40;
        flyer.style.left = `${startX}px`;
        flyer.style.top = `${startY}px`;
        document.body.appendChild(flyer);
        const dx = (tileRect.left + tileRect.width / 2) - (startX + 40);
        const dy = (tileRect.top + tileRect.height / 2) - (startY + 40);
        const anim = flyer.animate([
          { transform:'translate(0,0) scale(1)', opacity:1, offset:0 },
          { transform:`translate(${dx * 0.55}px, ${dy * 0.55}px) scale(.55)`, opacity:1, offset:.6 },
          { transform:`translate(${dx}px, ${dy}px) scale(.16)`, opacity:.25, offset:1 }
        ], { duration:650, easing:'cubic-bezier(.32,.04,.35,1)' });
        anim.onfinish = () => {
          flyer.remove();
          tile.classList.add('uc-tile-land');
          window.setTimeout(() => tile.classList.remove('uc-tile-land'), 550);
        };
      };
      if (!hasScrolledToLibrary) {
        hasScrolledToLibrary = true;
        try { localStorage.setItem(LIBRARY_SCROLL_KEY, '1'); } catch (error) { /* la scène reste utilisable même sans stockage */ }
        tile.scrollIntoView({ behavior:'smooth', block:'center' });
        window.setTimeout(launchFlyer, 380);
      } else {
        launchFlyer();
      }
    }

    function closeModal() {
      const flyKey = pendingFlyKey;
      const originRect = flyKey ? modal.getBoundingClientRect() : null;
      pendingFlyKey = null;
      overlay.classList.remove('is-open');
      modal.innerHTML = '';
      modal.classList.remove('uc-modal--hero');
      if (flyKey) flyToCollectionTile(flyKey, originRect);
    }

    // Pop-up de tutoriel, montré une seule fois (mémorisé dans le
    // navigateur) la première fois que l'onglet Univers devient visible.
    let introHandled = false;
    function maybeShowIntro() {
      if (introHandled) return;
      let alreadySeen = true;
      try { alreadySeen = localStorage.getItem(INTRO_KEY) === '1'; } catch (error) { alreadySeen = true; }
      if (alreadySeen) { introHandled = true; return; }
      introOverlay.classList.add('is-open');
    }
    function dismissIntro() {
      introHandled = true;
      introOverlay.classList.remove('is-open');
      try { localStorage.setItem(INTRO_KEY, '1'); } catch (error) { /* la scène reste utilisable même sans stockage */ }
    }
    document.getElementById('uc-intro-close').addEventListener('click', dismissIntro);
    introOverlay.addEventListener('click', event => { if (event.target === introOverlay) dismissIntro(); });

    // Célébration de fin : tous les objets de la scène principale trouvés.
    function showVictory() {
      victoryOverlay.classList.add('is-open');
      if (typeof window.launchConfetti === 'function') window.launchConfetti(70);
      if (typeof window.cannelleEarnNuggets === 'function') window.cannelleEarnNuggets(VICTORY_NUGGETS, 'Univers de Cannelle complet');
    }
    document.getElementById('uc-victory-close').addEventListener('click', () => victoryOverlay.classList.remove('is-open'));
    victoryOverlay.addEventListener('click', event => { if (event.target === victoryOverlay) victoryOverlay.classList.remove('is-open'); });

    // Si le mode créateur vient de tout débloquer d'un coup, on montre la
    // célébration de fin une seule fois, dès que l'onglet redevient visible.
    function maybeShowPendingVictory() {
      let pending = false;
      try { pending = sessionStorage.getItem(VICTORY_ONCE_KEY) === '1'; } catch (error) { pending = false; }
      if (!pending) return;
      try { sessionStorage.removeItem(VICTORY_ONCE_KEY); } catch (error) { /* ignore */ }
      window.setTimeout(showVictory, 500);
    }

    const ficheSection = document.getElementById('fiche');
    if (ficheSection) {
      if (ficheSection.classList.contains('active')) { maybeShowIntro(); maybeShowPendingVictory(); }
      const introObserver = new MutationObserver(() => {
        if (ficheSection.classList.contains('active')) { maybeShowIntro(); maybeShowPendingVictory(); }
      });
      introObserver.observe(ficheSection, { attributes:true, attributeFilter:['class'] });
    } else {
      maybeShowIntro();
      maybeShowPendingVictory();
    }

    function openObject(object, justFound) {
      modal.innerHTML = `
        <div class="uc-modal-visual${justFound ? ' uc-reveal-glow' : ''}"><button class="uc-close" type="button" aria-label="Fermer">✕</button><img class="uc-object-photo" alt="${escapeHtml(object.label)}"></div>
        <div class="uc-modal-body"><div class="uc-discovered">${justFound ? 'Objet découvert' : 'Déjà découvert'}</div><h2>${escapeHtml(object.label)}</h2><p>${escapeHtml(object.fact)}</p></div>`;
      modal.querySelector('.uc-close').addEventListener('click', closeModal);
      const objectPhoto = modal.querySelector('.uc-object-photo');
      objectPhoto.addEventListener('load', () => {
        objectPhoto.classList.add('is-ready');
        if (justFound) objectPhoto.classList.add('uc-reveal-pop');
      }, { once:true });
      objectPhoto.addEventListener('error', () => objectPhoto.remove(), { once:true });
      objectPhoto.src = `${IMAGE_DIR}objets/${object.key}.webp`;
      overlay.classList.add('is-open');
    }

    // Scène de détail : utilisée pour les objets qui ont des "parties"
    // interactives (ex. Cannelle -> museau, dents, yeux...).
    // Deux affichages bien distincts :
    //  - la vue d'ensemble ("hero") : la photo en grand, non recadrée,
    //    dans un cadre plus large que les objets classiques, avec les
    //    parties en surbrillance par-dessus ;
    //  - la vue d'une partie précise : revient au même format que tous
    //    les autres objets (cadre standard, recadrage 16:9 zoomé sur la
    //    partie, avec son contour dessiné).
    function openDetailObject(object, justFound) {
      const parts = object.parts || [];
      const photoSrc = `${IMAGE_DIR}objets/${object.key}.webp`;
      const playableParts = parts
        .map(part => ({ ...part, path:partContourPath(object.key, part), points:partRawPoints(object.key, part.key) }))
        .filter(part => part.path && part.points.length >= 3);
      const partsKeys = new Set(playableParts.map(part => part.key));
      const partsProgress = loadPartsProgress(object.key, partsKeys);

      function partsListMarkup() {
        return playableParts.map(part => {
          const isFound = partsProgress.found.has(part.key);
          return `<div class="uc-tile${isFound ? ' is-found' : ''}" data-list-key="${part.key}">${tileMarkup(part, isFound)}</div>`;
        }).join('');
      }

      function renderHero() {
        modal.classList.add('uc-modal--hero');
        modal.innerHTML = `
          <div class="ucd-visual${justFound ? ' uc-reveal-glow' : ''}" id="ucd-visual">
            <button class="uc-close" type="button" aria-label="Fermer">✕</button>
            <img class="ucd-photo" id="ucd-photo" alt="${escapeHtml(object.label)}">
            <svg class="ucd-map" id="ucd-map" aria-label="Parties de ${escapeHtml(object.label)}" style="display:none"></svg>
          </div>
          <div class="ucd-body">
            <div class="uc-discovered">${justFound ? 'Objet découvert' : 'Déjà découvert'}</div>
            <h2>${escapeHtml(object.label)}</h2>
            <p>${escapeHtml(object.fact)}</p>
            ${playableParts.length ? `
            <div class="ucd-parts-block">
              <div class="uc-panel-head">
                <h3>Parties</h3>
                <span class="uc-list-progress"><strong>${partsProgress.found.size}</strong>/${playableParts.length}</span>
              </div>
              <div class="uc-grid uc-grid--compact" id="ucd-parts-list">${partsListMarkup()}</div>
            </div>` : ''}
            ${parts.length && !playableParts.length ? `<div class="uc-load-warning">Les parties interactives de cet objet seront bientôt disponibles.</div>` : ''}
          </div>`;

        const photo = modal.querySelector('#ucd-photo');
        const svgMap = modal.querySelector('#ucd-map');
        const partsListEl = modal.querySelector('#ucd-parts-list');
        if (partsListEl) {
          partsListEl.addEventListener('click', event => {
            const li = event.target.closest('.uc-tile.is-found');
            if (!li) return;
            const part = playableParts.find(item => item.key === li.dataset.listKey);
            if (part) renderPart(part);
          });
        }
        photo.addEventListener('load', () => {
          photo.classList.add('is-ready');
          if (justFound) photo.classList.add('uc-reveal-pop');
          if (playableParts.length) {
            const width = photo.naturalWidth || 1;
            const height = photo.naturalHeight || 1;
            svgMap.setAttribute('viewBox', `0 0 ${width} ${height}`);
            svgMap.innerHTML = playableParts.map(part => `<g class="uc-target${partsProgress.found.has(part.key) ? ' is-found' : ''}" data-part="${part.key}" tabindex="0" role="button" aria-label="${escapeHtml(part.label)}"><title>${escapeHtml(part.label)}</title><path class="uc-hit" d="${part.path.trim().endsWith('Z') ? part.path : `${part.path} Z`}"></path><path class="uc-line" d="${part.path}"></path></g>`).join('');
            svgMap.style.display = 'block';
            svgMap.querySelectorAll('[data-part]').forEach(target => {
              const part = playableParts.find(item => item.key === target.dataset.part);
              const activate = () => part && renderPart(part);
              target.addEventListener('click', activate);
              target.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); } });
            });
          }
        }, { once:true });
        photo.addEventListener('error', () => { photo.remove(); }, { once:true });
        photo.src = photoSrc;

        modal.querySelector('.uc-close').addEventListener('click', closeModal);
      }

      function renderPart(part) {
        modal.classList.remove('uc-modal--hero');
        const alreadyFound = partsProgress.found.has(part.key);
        if (!alreadyFound) {
          partsProgress.found.add(part.key);
          savePartsProgress(object.key, partsProgress);
          showToast(`Partie découverte : ${part.label} (${partsProgress.found.size}/${playableParts.length})`);
          renderGauge();
        }
        modal.innerHTML = `
          <div class="uc-modal-visual${!alreadyFound ? ' uc-reveal-glow' : ''}"><button class="uc-close" type="button" aria-label="Fermer">✕</button><img class="uc-object-photo" alt="${escapeHtml(part.label)}"></div>
          <div class="uc-modal-body">
            <div class="uc-discovered">${alreadyFound ? 'Déjà découvert' : 'Partie découverte'}</div>
            <h2>${escapeHtml(part.label)}</h2>
            <p>${escapeHtml(part.fact)}</p>
            <button class="ucd-back" type="button">← Retour à ${escapeHtml(object.label)}</button>
          </div>`;
        const partPhoto = modal.querySelector('.uc-object-photo');
        partPhoto.addEventListener('load', () => {
          partPhoto.classList.add('is-ready');
          if (!alreadyFound) partPhoto.classList.add('uc-reveal-pop');
        }, { once:true });
        partPhoto.addEventListener('error', () => partPhoto.remove(), { once:true });
        partPhoto.src = `${IMAGE_DIR}objets/${part.key}.webp`;
        modal.querySelector('.uc-close').addEventListener('click', closeModal);
        modal.querySelector('.ucd-back').addEventListener('click', renderHero);
      }

      renderHero();
      overlay.classList.add('is-open');
    }

    function discover(object) {
      const alreadyFound = progress.found.has(object.key);
      if (!alreadyFound) {
        progress.found.add(object.key);
        pendingFlyKey = object.key;
        showToast(`Objet découvert : ${object.label} (${progress.found.size}/${playable.length})`);
        saveProgress(progress);
        renderProgress();
      }
      if (object.parts && object.parts.length) {
        openDetailObject(object, !alreadyFound);
      } else {
        openObject(object, !alreadyFound);
      }
      if (!alreadyFound && progress.found.size === playable.length && playable.length) {
        window.setTimeout(showVictory, 900);
      }
    }

    mount.querySelectorAll('[data-object]').forEach(target => {
      const object = playable.find(item => item.key === target.dataset.object);
      const activate = () => object && discover(object);
      target.addEventListener('click', activate);
      target.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); } });
    });
    overlay.addEventListener('click', event => { if (event.target === overlay) closeModal(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && overlay.classList.contains('is-open')) closeModal(); });

    renderProgress();
  }

  function loadContours() {
    if (typeof window.CANNELLE_CONTOURS !== 'undefined') { start(); return; }
    const script = document.createElement('script');
    script.src = "contours.js?v=1";
    script.onload = start;
    script.onerror = () => { window.CANNELLE_CONTOURS = {}; start(); };
    document.head.appendChild(script);
  }

  // Réservé au mode créateur (outils de test) : marque instantanément tous
  // les objets et toutes leurs parties comme découverts, et programme
  // l'affichage de la célébration de fin (avec récompenses) au prochain
  // passage sur l'onglet, pour voir exactement ce que ça donne. Jamais
  // exposé côté visiteuse.
  window.cannelleUniversUnlockAll = function () {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ found:OBJECTS.map(object => object.key) }));
      const allParts = {};
      OBJECTS.forEach(object => {
        if (object.parts && object.parts.length) allParts[object.key] = object.parts.map(part => part.key);
      });
      localStorage.setItem(PARTS_SAVE_KEY, JSON.stringify(allParts));
    } catch (error) { /* silencieux */ }
    try { sessionStorage.setItem(VICTORY_ONCE_KEY, '1'); } catch (error) { /* silencieux */ }
  };

  loadContours();
})();
