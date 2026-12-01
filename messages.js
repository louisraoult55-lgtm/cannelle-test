/* ============================================================
   CANNELLE WORLD — MESSAGERIE
   Fichier 100% autonome : injecte sa propre icône de boîte aux
   lettres (en haut à droite, séparée des autres onglets) et son
   propre panneau de messages.
   index.html et style.css n'ont jamais besoin d'être modifiés.

   Les messages sont programmés à l'avance par Louis (une date/
   heure de "réception"). Dès que ce moment arrive, même pendant
   que la visiteuse est sur une autre page, y compris en plein
   jeu, un petit pop-up discret l'informe qu'un nouveau message
   de Cannelle est arrivé.

   ------------------------------------------------------------
   AJOUTER UN MESSAGE : le plus simple est d'utiliser le mode
   créateur (bouton 🛠️ en bas à droite, onglet "Messages") plutôt
   que d'éditer ce fichier à la main, c'est fait pour ça.
   Sinon, rajoute un objet dans CANNELLE_MESSAGES ci-dessous.
   Cadeaux possibles : reward (Nuggets) et/ou boosters (nombre de
   boosters offerts, à ouvrir à la Grande Roue). Ex. : boosters: 1
   ============================================================ */

(function () {
  'use strict';

  const MSG_IMG_DIR = 'images/messages/';
  const MSG_READ_KEY = 'cannelleMessagesRead';
  const MSG_COLLECTED_KEY = 'cannelleMessagesRewardsCollected';
  const MSG_SEEN_TOAST_KEY = 'cannelleMessagesToastSeen'; // messages déjà annoncés par un pop-up (pour ne jamais réafficher le pop-up deux fois, même après un rechargement)
  const MSG_SESSION_KEY = 'cannelleMessagesSessionStart';

  // Début de LA session en cours (onglet/navigateur) — sert de point de départ pour les
  // messages programmés "X minutes après connexion". Utilise sessionStorage (pas
  // localStorage) : ça continue si elle recharge la page, mais repart de zéro si elle
  // ferme l'onglet et revient plus tard — exactement le sens d'une "session".
  let MSG_SESSION_START;
  try {
    const saved = sessionStorage.getItem(MSG_SESSION_KEY);
    if (saved) { MSG_SESSION_START = parseInt(saved, 10); }
    else { MSG_SESSION_START = Date.now(); sessionStorage.setItem(MSG_SESSION_KEY, String(MSG_SESSION_START)); }
  } catch (e) { MSG_SESSION_START = Date.now(); /* pas de sessionStorage : se comporte comme si la session venait de commencer, à chaque fois */ }

  /* ============================================================
     1. LES MESSAGES
     "target" (optionnel) doit correspondre à un id de section du
     site : accueil, jeux, boutique, blog, album, quiz, fiche,
     petition, commande.
     ============================================================ */

  // Première visite : sert à dater le message de bienvenue (au lieu d'une date fixe).
  const MSG_FIRST_VISIT_KEY = 'cannelleMessagesFirstVisitAt';
  let MSG_FIRST_VISIT_AT = Date.now();
  try {
    const savedFirst = parseInt(localStorage.getItem(MSG_FIRST_VISIT_KEY), 10);
    if (savedFirst > 0) MSG_FIRST_VISIT_AT = savedFirst;
    else localStorage.setItem(MSG_FIRST_VISIT_KEY, String(MSG_FIRST_VISIT_AT));
  } catch (e) { /* stockage indisponible : daté de l'ouverture en cours */ }

  const CANNELLE_MESSAGES = [
    {
      key: 'msg-bienvenue',
      firstVisit: true, // daté du moment de la toute première visite
      text: "Salut ! C'est moi, Cannelle. Bienvenue sur mon site, j'espère que tu vas bien t'amuser ici. Tiens, cadeau de bienvenue !",
      img: '',
      link: null,
      reward: 50
    },
    /* ----- Le programme (un mois et demi) : « afterDays » jours après la toute première visite, à l'heure « hour » ----- */
    { key: 'prog-j01', afterDays: 1, hour: 9, minute: 47,
      text: "Bien dormi ? Moi oui, quatorze heures. Petit conseil de pro : mon coffre est posé près de ma maison. Dedans, il y a de quoi m'occuper… à condition de me l'offrir. Tiens, de quoi commencer.",
      img: '', link: null, reward: 40 },
    { key: 'prog-j02', afterDays: 2, hour: 18, minute: 23,
      text: "Tu as vu le bouton « Quiz du jour » en bas de la carte ? Une question par jour, pas plus. Si tu la rates aujourd'hui, elle est perdue. Je dis ça, je dis rien.",
      img: '', link: null, reward: 30 },
    { key: 'prog-j03', afterDays: 3, hour: 11, minute: 8,
      text: "On m'a raconté qu'un poisson s'échoue parfois sur ma plage. Si tu en vois un gigoter sur le sable, clique dessus pour le remettre à l'eau. Moi, je ne touche pas à ça, ça sent le poisson.",
      img: '', link: { label: "Voir la carte", target: "accueil" }, reward: 30 },
    { key: 'prog-j04', afterDays: 5, hour: 17, minute: 41,
      text: "J'ai retrouvé un booster sous mon coussin. Il est un peu aplati, mais la carte dedans est neuve. Cadeau.",
      img: '', link: null, reward: 0, boosters: 1 },
    { key: 'prog-j06', afterDays: 6, hour: 12, minute: 16,
      text: "Presque une semaine que tu es là. Shelby dit que tu ne tiendras pas dix jours. Prouve-lui qu'elle a tort. Voilà de quoi tenir.",
      img: '', link: null, reward: 100 },
    { key: 'prog-j08', afterDays: 7, hour: 20, minute: 4,
      text: "Je me suis pesé ce matin. La balance ment. Pour me consoler, j'ai fait les comptes de ma tirelire, et il y en a un peu pour toi.",
      img: '', link: null, reward: 50 },
    { key: 'prog-j10', afterDays: 10, hour: 10, minute: 32,
      text: "Ma salle de sport a affiché de nouveaux défis : la course, les énigmes, la vie sur la carte… Va jeter un œil, certains rapportent gros.",
      img: '', link: null, reward: 60 },
    { key: 'prog-j12', afterDays: 11, hour: 16, minute: 55,
      text: "Rox m'a écrit. Chez les voisins, ils en sont toujours aux biscottes. J'ai une pensée pour lui à chaque nugget. Tiens, un booster, pour fêter le fait qu'on n'habite pas là-bas.",
      img: '', link: null, reward: 0, boosters: 1 },
    { key: 'prog-j14', afterDays: 14, hour: 11, minute: 21,
      text: "Deux semaines ! Tu fais officiellement partie des habituées de Cannelle World. Ça se fête : des Nuggets et un booster.",
      img: '', link: null, reward: 150, boosters: 1 },
    { key: 'prog-j16', afterDays: 17, hour: 15, minute: 22,
      text: "Il paraît que les pétitions, ça marche vraiment : quand l'une d'elles aboutit, il se passe des choses sur le site. Regarde bien du côté des jeux.",
      img: '', link: { label: "Voir les jeux", target: "jeux" }, reward: 60 },
    { key: 'prog-j18', afterDays: 18, hour: 21, minute: 13,
      text: "Je précise que je n'ai PAS peur de la douche. Je la trouve simplement inutile. Merci de ne plus aborder le sujet. (Voici de quoi acheter ton silence.)",
      img: '', link: null, reward: 50 },
    { key: 'prog-j20', afterDays: 19, hour: 17, minute: 9,
      text: "Livraison spéciale : deux boosters. Ne me demande pas d'où ils viennent.",
      img: '', link: null, reward: 0, boosters: 2 },
    { key: 'prog-j23', afterDays: 23, hour: 9, minute: 14,
      text: "Mes bâtiments ont besoin de travaux et les artisans ne travaillent pas gratuitement. Je participe aux frais.",
      img: '', link: { label: "Voir la carte", target: "accueil" }, reward: 120 },
    { key: 'prog-j26', afterDays: 24, hour: 19, minute: 27,
      text: "Tu as pensé à me lancer la balle aujourd'hui ? Quand on ne s'occupe pas de moi, je boude. Et quand je boude, je n'offre pas de cadeaux. C'est mathématique.",
      img: '', link: null, reward: 40 },
    { key: 'prog-j29', afterDays: 30, hour: 11, minute: 3,
      text: "Un mois. Un mois que tu viens me voir. Je ne suis pas du genre sentimental, mais… bon. Prends ça et ne le répète à personne.",
      img: '', link: null, reward: 250, boosters: 1 },
    { key: 'prog-j32', afterDays: 25, hour: 16, minute: 2,
      text: "J'ai fait du tri dans mes cartes en double. Celle-ci, je ne l'avais pas en double, mais je te la donne quand même.",
      img: '', link: null, reward: 0, boosters: 1 },
    { key: 'prog-j35', afterDays: 28, hour: 18, minute: 11,
      text: "À propos de mon livre : tout ce qu'on raconte est exagéré. Il est presque fini. Il manque juste la fin. Et le milieu. Lis le journal, tu comprendras.",
      img: '', link: { label: "Lire le journal", target: "blog" }, reward: 60 },
    { key: 'prog-j38', afterDays: 29, hour: 13, minute: 44,
      text: "Petit rappel : à l'atelier de l'album, tes fragments servent à fabriquer la carte de ton choix. Même une Légendaire. Garde-les pour celles qui te résistent.",
      img: '', link: null, reward: 80 },
    { key: 'prog-j41', afterDays: 31, hour: 20, minute: 29,
      text: "Deux boosters tombés du camion. Le camion, c'était moi.",
      img: '', link: null, reward: 0, boosters: 2 },
    { key: 'prog-j44', afterDays: 34, hour: 10, minute: 17,
      text: "Shelby reconnaît que tu es toujours là. Elle a dit « pas mal ». De sa part, c'est une déclaration. Pour l'occasion :",
      img: '', link: null, reward: 100 },
    { key: 'prog-j47', afterDays: 37, hour: 19, minute: 6,
      text: "Je t'ai vue galérer sur certains défis. Courage. Voilà un booster et de quoi te remonter le moral.",
      img: '', link: null, reward: 60, boosters: 1 },
    { key: 'prog-j50', afterDays: 40, hour: 11, minute: 9,
      text: "Quarante jours. À ce stade, tu connais mon site mieux que moi. Enfin presque : il reste peut-être un endroit que tu n'as pas encore ouvert…",
      img: '', link: null, reward: 150 },
    { key: 'prog-j53', afterDays: 38, hour: 16, minute: 33,
      text: "Encore deux boosters. Oui, je suis généreux. Non, ce n'est pas une habitude.",
      img: '', link: null, reward: 0, boosters: 2 },
    { key: 'prog-j56', afterDays: 43, hour: 18, minute: 51,
      text: "Dernière ligne droite. Si tu cherches ce qu'il te manque, demande à Louis : il paraît qu'il connaît un carnet secret.",
      img: '', link: null, reward: 200 },
    { key: 'prog-j59', afterDays: 45, hour: 12, minute: 27,
      text: "Un mois et demi ensemble. Merci d'être venue me voir aussi souvent. Quoi qu'il arrive maintenant, tu resteras ma joueuse préférée. Et de loin.",
      img: '', link: null, reward: 300, boosters: 2 },
    { key: 'prog-j27b', afterDays: 27, hour: 17, minute: 36,
      text: "Shelby a lu les premières pages de mon livre. Elle a rendu son exemplaire sans un mot. Je prends ça pour un compliment. Tiens, pour fêter ma carrière d'écrivain.",
      img: '', link: null, reward: 60 },
    { key: 'prog-j35b', afterDays: 35, hour: 11, minute: 52,
      text: "Cinq semaines. Je t'ai gardé un booster de côté, je l'avais caché dans ma gamelle pour être sûr que personne n'y touche. Il sent un peu la croquette.",
      img: '', link: null, reward: 0, boosters: 1 },
    { key: 'prog-j39b', afterDays: 41, hour: 18, minute: 24,
      text: "J'ai refusé trois collaborations cette semaine. Pour toi, en revanche, j'ai toujours le temps. Voilà de quoi finir tes bâtiments.",
      img: '', link: null, reward: 90 },
    { key: 'prog-j21b', afterDays: 21, hour: 12, minute: 38,
      text: "Trois semaines. J'ai fait le calcul : tu m'as déjà vu plus souvent que mon vétérinaire. Et toi, au moins, tu ne me pèses pas. Cadeau.",
      img: '', link: null, reward: 70 },
    { key: 'prog-j44b', afterDays: 44, hour: 18, minute: 8,
      text: "Demain, ça fera un mois et demi. Je prépare un petit mot. Ne t'attends pas à de la poésie, je suis un chien. Mais passe quand même.",
      img: '', link: null, reward: 0, boosters: 1 },
    /* ----- Événement de Noël (dates fixes) ----- */
    {
      key: 'noel-teaser',
      scheduledAt: '2026-12-08T10:00:00',
      text: "Information importante : une grosse mise à jour arrive sur Cannelle World dans deux jours. Impossible d'en dire plus pour l'instant. Un conseil quand même : sors ton écharpe. 🧣",
      img: '', link: null, reward: 0
    },
    {
      key: 'noel-mise-a-jour',
      scheduledAt: '2026-12-10T08:00:00',
      text: "Nouvelle mise à jour : l'événement de Noël est arrivé sur Cannelle World ! 🎄\n\nAu programme :\n• la ville sous la neige, avec un grand sapin ;\n• un calendrier de Noël, une surprise par jour jusqu'au 24 ;\n• 8 cartes de Noël inédites à collectionner ;\n• et une surprise le soir du 31 décembre…\n\nLe calendrier t'attend sur la carte. Joyeuses fêtes !",
      img: '', link: { label: 'Voir la carte', target: 'accueil' }, reward: 100
    },
    {
      key: 'noel-joyeux-noel',
      scheduledAt: '2026-12-25T08:00:00',
      text: "Joyeux Noël ! 🎁 J'espère que le Père Noël a été généreux avec toi. Moi, j'ai reçu un pull. Je l'ai accepté, par politesse. Tiens, voilà mon cadeau pour toi.",
      img: '', link: null, reward: 300
    },
    {
      key: 'nouvel-an',
      scheduledAt: '2027-01-01T00:00:00',
      text: "Bonne année ! 🎆 Merci d'être là, sur Cannelle World et dans ma vie. Cette année, je te promets moins de bêtises. Enfin… j'essaierai. Un petit cadeau pour bien commencer.",
      img: '', link: null, reward: 200
    }
  ];

  // Brouillons du mode créateur (voir creator.js) — ajoutés une seule fois, juste après
  // la vraie liste, exactement comme pour les photos d'album. Jamais transmis nulle
  // part, jamais dans le vrai fichier tant que le code n'a pas été copié dedans à la main.
  try {
    const draftMessages = JSON.parse(localStorage.getItem('cannelleCreatorDraftMessages') || '[]');
    draftMessages.forEach(m => { if (m && m.key && !CANNELLE_MESSAGES.some(x => x.key === m.key)) CANNELLE_MESSAGES.push(m); });
  } catch (e) { /* brouillon illisible : ignoré, la vraie liste reste intacte */ }

  // Messages programmés dynamiquement en cours de visite (voir
  // window.cannelleScheduleDelayedMessage plus bas, ex. le résultat de
  // l'examen du quiz, envoyé 24h après la fin du test) — contrairement aux
  // deux listes ci-dessus, ceux-là doivent survivre à un rechargement de
  // page ou à la fermeture du site, donc ils sont sauvegardés ici.
  const MSG_DYNAMIC_KEY = 'cannelleMessagesDynamic';
  try {
    const dynamicMessages = JSON.parse(localStorage.getItem(MSG_DYNAMIC_KEY) || '[]');
    dynamicMessages.forEach(m => { if (m && m.key && !CANNELLE_MESSAGES.some(x => x.key === m.key)) CANNELLE_MESSAGES.push(m); });
  } catch (e) { /* stockage illisible : ignoré */ }

  /* ============================================================
     2. CSS INJECTÉ
     ============================================================ */

  const msgStyle = document.createElement('style');
  msgStyle.textContent = `
.msg-fab {
  position: fixed; top: 18px; right: 18px; z-index: 850;
  width: 44px; height: 44px; border-radius: 50%; border: none; cursor: pointer;
  background: #FFFDF9; box-shadow: 0 6px 18px rgba(0,0,0,0.18);
  display: flex; align-items: center; justify-content: center; color: #3A2A1E;
}
.msg-fab:hover { transform: translateY(-2px); }
.msg-fab svg { width: 20px; height: 20px; }
.msg-badge {
  position: absolute; top: -4px; right: -4px; min-width: 18px; height: 18px; padding: 0 4px;
  border-radius: 999px; background: #E64545; color: #fff; font-family: 'Nunito', sans-serif;
  font-weight: 800; font-size: 0.68rem; display: none; align-items: center; justify-content: center;
  border: 2px solid #F3E7D6;
}
.msg-badge.active { display: flex; }

.msg-overlay {
  position: fixed; inset: 0; background: rgba(20,14,8,0.5); z-index: 940;
  display: none; align-items: flex-start; justify-content: flex-end; padding: 18px;
}
.msg-overlay.active { display: flex; animation: msgFade .2s ease; }
@keyframes msgFade { from { opacity: 0; } to { opacity: 1; } }
.msg-panel {
  width: min(380px, 100%); max-height: min(560px, 82vh); background: #FFFDF9; border-radius: 18px;
  overflow: hidden; display: flex; flex-direction: column; margin-top: 54px;
  box-shadow: 0 24px 60px rgba(0,0,0,0.3);
  animation: msgPop .2s cubic-bezier(0.2,0.9,0.3,1.1);
}
@keyframes msgPop { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
.msg-panel-head { padding: 16px 18px; border-bottom: 1px solid #F0E1C8; display: flex; justify-content: space-between; align-items: center; }
.msg-panel-head h2 { font-size: 0.98rem; font-weight: 800; color: #3A2A1E; }
.msg-panel-close { background: none; border: none; font-size: 1.1rem; cursor: pointer; color: #a08769; }
.msg-list { overflow-y: auto; }
.msg-item { padding: 14px 18px; border-bottom: 1px solid #F7EEDF; cursor: pointer; display: flex; gap: 10px; align-items: flex-start; }
.msg-item:hover { background: #FBF5EA; }
.msg-item-dot { width: 8px; height: 8px; border-radius: 50%; background: #C97B3D; margin-top: 6px; flex-shrink: 0; }
.msg-item-dot.read { background: transparent; }
.msg-item-body { flex: 1; min-width: 0; }
.msg-item-date { font-size: 0.68rem; font-weight: 800; color: #a08769; margin-bottom: 2px; }
.msg-item-preview { font-size: 0.84rem; color: #3A2A1E; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.msg-item.read .msg-item-preview { color: #8a7261; }
.msg-empty { padding: 30px 18px; text-align: center; font-size: 0.84rem; color: #a08769; }

.msg-detail { padding: 20px; }
.msg-back-link { display: inline-block; margin-bottom: 14px; background: none; border: none; cursor: pointer; font-family: 'Nunito', sans-serif; font-weight: 700; font-size: 0.78rem; color: #a08769; }
.msg-back-link:hover { color: #8B5A2B; text-decoration: underline; }
.msg-detail-date { font-size: 0.72rem; font-weight: 800; color: #a08769; margin-bottom: 10px; }
.msg-detail-img { width: 100%; border-radius: 12px; margin-bottom: 14px; overflow: hidden; background: #EAD9BE; aspect-ratio: 4/3; }
.msg-detail-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
.msg-detail-text { font-size: 0.92rem; color: #3A2A1E; line-height: 1.55; margin-bottom: 16px; white-space: pre-line; }
.msg-detail-link {
  display: inline-flex; align-items: center; gap: 6px;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.86rem;
  background: #C97B3D; color: #FFFDF9; border: none; border-radius: 999px; padding: 10px 18px; cursor: pointer;
}
.msg-detail-link:hover { background: #B8691F; }

.msg-reward-box {
  background: #F3E7D6; border-radius: 14px; padding: 16px; margin-bottom: 16px;
  width: 100%; box-sizing: border-box;
  text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px;
}
.msg-reward-icon { width: 34px; height: 34px; }
.msg-reward-label { font-size: 0.84rem; font-weight: 800; color: #6B4423; }
.msg-reward-btn {
  display: block; margin: 0 auto; align-self: center;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.9rem; text-align: center;
  background: #C97B3D; color: #FFFDF9; border: none; border-radius: 999px; padding: 10px 20px; cursor: pointer;
}
.msg-reward-btn:hover { background: #B8691F; }
.msg-reward-done { font-size: 0.82rem; font-weight: 800; color: #3A5A2E; display: flex; align-items: center; gap: 6px; }

/* ---------- Pop-up d'arrivée (peut apparaître au-dessus de n'importe quelle page) ---------- */
.msg-toast-zone { position: fixed; top: 70px; right: 18px; z-index: 960; display: flex; flex-direction: column; gap: 10px; }
.msg-toast {
  width: 300px; background: #3A2A1E; color: #F3E7D6; border-radius: 14px; padding: 14px 16px;
  box-shadow: 0 12px 30px rgba(0,0,0,0.35); cursor: pointer; display: flex; gap: 10px; align-items: flex-start;
  animation: msgToastIn .3s cubic-bezier(0.2,0.9,0.3,1.2);
}
.msg-toast.leaving { animation: msgToastOut .25s ease forwards; }
@keyframes msgToastIn { from { transform: translateX(20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
@keyframes msgToastOut { to { transform: translateX(20px); opacity: 0; } }
.msg-toast-icon { width: 20px; height: 20px; flex-shrink: 0; color: #E8B84B; }
.msg-toast-title { font-weight: 800; font-size: 0.82rem; margin-bottom: 2px; }
.msg-toast-preview { font-size: 0.76rem; color: #d8c4ab; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }

@media (max-width: 480px) {
  .msg-overlay { padding: 10px; }
  .msg-toast-zone { right: 10px; left: 10px; }
  .msg-toast { width: auto; }
}
`;
  document.head.appendChild(msgStyle);

  const MSG_ICONS = {
    mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M3 6.5 12 13l9-6.5"/></svg>`,
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M15 5 6 14l9 9"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M20 6 9 17l-5-5"/></svg>`,
    nugget: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><image href="images/currency/nugget-gold.webp" x="-13" y="-13" width="126" height="126" preserveAspectRatio="xMidYMid meet"/></svg>`
  };

  function msgEscape(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function msgFormatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  /* ============================================================
     3. ÉTAT + SAUVEGARDE
     ============================================================ */

  function msgLoad(key, fallback) {
    try {
      const v = localStorage.getItem(key); if (!v) return fallback;
      const d = JSON.parse(v);
      // Sauvegarde abîmée (mauvais type) : on repart de la valeur par défaut plutôt que de planter.
      if (Array.isArray(fallback) && !Array.isArray(d)) return fallback;
      if (fallback && typeof fallback === 'object' && !Array.isArray(fallback) && (typeof d !== 'object' || d === null || Array.isArray(d))) return fallback;
      return d;
    } catch (e) { return fallback; }
  }
  function msgSave(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* silencieux */ }
  }

  let msgRead = msgLoad(MSG_READ_KEY, []);
  let msgToastSeen = msgLoad(MSG_SEEN_TOAST_KEY, []); if (!Array.isArray(msgToastSeen)) msgToastSeen = [];
  let msgCollected = msgLoad(MSG_COLLECTED_KEY, []);

  function msgIsRead(key) { return msgRead.indexOf(key) !== -1; }
  function msgIsCollected(key) { return msgCollected.indexOf(key) !== -1; }
  // Un message a soit une date fixe ("scheduledAt"), soit un délai relatif au début de
  // CETTE session ("sessionDelayMinutes") — jamais les deux à la fois. Le mode relatif
  // garantit qu'un message arrive vraiment PENDANT qu'elle utilise le site (contrairement
  // à une date fixe, qui ne sert à rien si elle n'est pas connectée à ce moment précis).
  let msgArriveesCache = null;
  function msgArrivees() { if (!msgArriveesCache) { try { msgArriveesCache = JSON.parse(localStorage.getItem('cannelleMessagesArrivees') || '{}') || {}; } catch (e) { msgArriveesCache = {}; } } return msgArriveesCache; }
  function msgEffectiveArrivalTime(m) {
    if (m.firstVisit) return MSG_FIRST_VISIT_AT;
    if (m.afterDays != null) {
      // Messages personnels : ils comptent en jours joués. Chaque jour entier d'absence (absence.js) les repousse d'un jour ;
      // une fois arrivé, un message garde sa date pour de bon.
      const fixe = msgArrivees()[m.key]; if (fixe) return fixe;
      const d = new Date(MSG_FIRST_VISIT_AT); d.setHours(0, 0, 0, 0);
      let abs = 0; try { abs = Number(localStorage.getItem('cannelleJoursAbsents')) || 0; } catch (e) { /* silencieux */ }
      const t = d.getTime() + (m.afterDays + abs) * 86400000 + (m.hour == null ? 10 : m.hour) * 3600000 + (m.minute || 0) * 60000;
      if (t <= Date.now() && m.key) { const a = msgArrivees(); a[m.key] = t; try { localStorage.setItem('cannelleMessagesArrivees', JSON.stringify(a)); } catch (e) { /* silencieux */ } }
      return t;
    }
    if (m.sessionDelayMinutes != null) return MSG_SESSION_START + m.sessionDelayMinutes * 60000;
    return new Date(m.scheduledAt).getTime();
  }
  // Mode créateur « tout voir » : tous les messages s'affichent, même ceux à venir.
  const MSG_PREVIEW_ALL = (() => { try { return localStorage.getItem('cannelleCreatorPreviewAll') === '1'; } catch (e) { return false; } })();
  function msgIsArrived(m) { return MSG_PREVIEW_ALL || msgEffectiveArrivalTime(m) <= Date.now(); }
  function msgArrivedList() {
    return CANNELLE_MESSAGES.filter(msgIsArrived).sort((a, b) => msgEffectiveArrivalTime(b) - msgEffectiveArrivalTime(a));
  }
  function msgUnreadCount() {
    return msgArrivedList().filter(m => !msgIsRead(m.key)).length;
  }

  /* ============================================================
     4. BOUTON + PANNEAU
     ============================================================ */

  document.body.insertAdjacentHTML('beforeend', `
    <button class="msg-fab" id="msg-fab" aria-label="Messages de Cannelle">
      ${MSG_ICONS.mail}
      <span class="msg-badge" id="msg-badge">0</span>
    </button>
    <div class="msg-overlay" id="msg-overlay"><div class="msg-panel" id="msg-panel"></div></div>
    <div class="msg-toast-zone" id="msg-toast-zone"></div>
  `);

  const msgFab = document.getElementById('msg-fab');
  const msgOverlay = document.getElementById('msg-overlay');
  const msgPanel = document.getElementById('msg-panel');

  function msgRenderBadge() {
    const count = msgUnreadCount();
    const badge = document.getElementById('msg-badge');
    if (!badge) return;
    badge.textContent = count > 9 ? '9+' : String(count);
    badge.classList.toggle('active', count > 0);
  }
  msgRenderBadge();

  msgFab.addEventListener('click', () => { msgRenderList(); msgOverlay.classList.add('active'); });
  msgOverlay.addEventListener('click', e => { if (e.target === msgOverlay) msgOverlay.classList.remove('active'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') msgOverlay.classList.remove('active'); });

  function msgRenderList() {
    const list = msgArrivedList();
    if (!list.length) {
      msgPanel.innerHTML = `
        <div class="msg-panel-head"><h2>Messages</h2><button class="msg-panel-close" id="msg-panel-close">✕</button></div>
        <div class="msg-empty">Rien pour l'instant, reviens plus tard !</div>
      `;
      document.getElementById('msg-panel-close').addEventListener('click', () => msgOverlay.classList.remove('active'));
      return;
    }
    msgPanel.innerHTML = `
      <div class="msg-panel-head"><h2>Messages</h2><button class="msg-panel-close" id="msg-panel-close">✕</button></div>
      <div class="msg-list" id="msg-list"></div>
    `;
    document.getElementById('msg-panel-close').addEventListener('click', () => msgOverlay.classList.remove('active'));
    const listEl = document.getElementById('msg-list');
    listEl.innerHTML = list.map(m => {
      const read = msgIsRead(m.key);
      return `
      <div class="msg-item ${read ? 'read' : ''}" data-msg-open="${m.key}">
        <span class="msg-item-dot ${read ? 'read' : ''}"></span>
        <div class="msg-item-body">
          <div class="msg-item-date">${msgEscape(m.from || 'Cannelle World')} · ${msgFormatDate(msgEffectiveArrivalTime(m))}</div>
          <div class="msg-item-preview">${msgEscape(m.text)}</div>
        </div>
      </div>`;
    }).join('');
    listEl.querySelectorAll('[data-msg-open]').forEach(el => {
      el.addEventListener('click', () => msgOpenDetail(el.dataset.msgOpen));
    });
  }

  function msgOpenDetail(key) {
    const m = CANNELLE_MESSAGES.find(x => x.key === key);
    if (!m) return;

    if (!msgIsRead(key)) {
      msgRead.push(key);
      msgSave(MSG_READ_KEY, msgRead);
      msgRenderBadge();
    }

    msgPanel.innerHTML = `
      <div class="msg-detail">
        <button class="msg-back-link" id="msg-back-to-list">${MSG_ICONS.back} Retour</button>
        <div class="msg-detail-date">${msgEscape(m.from || 'Cannelle World')} · ${msgFormatDate(msgEffectiveArrivalTime(m))}</div>
        ${m.img ? `<div class="msg-detail-img"><img src="${MSG_IMG_DIR}${m.img}" alt=""></div>` : ''}
        <div class="msg-detail-text">${msgEscape(m.text)}</div>
        ${m.reward || m.boosters ? `<div id="msg-reward-zone"></div>` : ''}
        ${m.link ? `<button class="msg-detail-link" id="msg-detail-link-btn">${msgEscape(m.link.label || 'Voir')} →</button>` : ''}
      </div>
    `;
    document.getElementById('msg-back-to-list').addEventListener('click', msgRenderList);
    if (m.img && typeof wireImageFallback === 'function') wireImageFallback(msgPanel.querySelector('.msg-detail-img img'));
    const linkBtn = document.getElementById('msg-detail-link-btn');
    if (linkBtn) linkBtn.addEventListener('click', () => {
      msgOverlay.classList.remove('active');
      // Deux façons pour un message d'agir au clic : soit une vraie navigation
      // de page (m.link.target, existant), soit un pont vers une fonction
      // précise exposée par un autre fichier (m.link.action, avec un argument
      // optionnel m.link.arg) — utilisé par ex. par cannelle-talk-chat.js pour
      // rediriger directement vers le panneau de discussion d'un rendez-vous.
      if (m.link.action && typeof window[m.link.action] === 'function') {
        window[m.link.action](m.link.arg);
        return;
      }
      if (typeof navigateTo === 'function' && m.link.target) navigateTo(m.link.target);
    });

    if (m.reward || m.boosters) msgRenderRewardZone(m);
  }

  function msgRenderRewardZone(m) {
    const zone = document.getElementById('msg-reward-zone');
    if (!zone) return;
    if (msgIsCollected(m.key)) {
      zone.innerHTML = `<div class="msg-reward-box"><div class="msg-reward-done">${MSG_ICONS.check} Récompense déjà collectée</div></div>`;
      return;
    }
    const boosters = Math.max(0, Math.floor(m.boosters || 0));
    const parts = [m.reward ? `${m.reward} Nuggets` : '', boosters ? `${boosters} booster${boosters > 1 ? 's' : ''} à ouvrir à la Grande Roue` : ''].filter(Boolean);
    zone.innerHTML = `
      <div class="msg-reward-box">
        <div class="msg-reward-label">Cannelle t'offre ${parts.join(' et ')} !</div>
        <button class="msg-reward-btn" id="msg-reward-collect">🎁 Collecter la récompense</button>
      </div>
    `;
    document.getElementById('msg-reward-collect').addEventListener('click', () => {
      if (msgIsCollected(m.key)) return;
      msgCollected.push(m.key);
      msgSave(MSG_COLLECTED_KEY, msgCollected);
      if (m.reward && typeof window.cannelleEarnNuggets === 'function') window.cannelleEarnNuggets(m.reward, 'Cadeau de Cannelle');
      if (boosters && typeof window.cannelleGiveBoosters === 'function') window.cannelleGiveBoosters(boosters, 'Cadeau de Cannelle');
      if (typeof launchConfetti === 'function') launchConfetti(24);
      msgRenderRewardZone(m);
      // Confirmation dans la fenêtre (plus de boîte d'alerte du navigateur)
      const done = zone.querySelector('.msg-reward-done');
      if (done) done.innerHTML = `${MSG_ICONS.check} Reçu : ${parts.join(' et ')} 🎉`;
    });
  }

  /* ============================================================
     5. POP-UP D'ARRIVÉE EN TEMPS RÉEL
     Vérifie régulièrement si un message vient de "passer" son
     heure programmée pendant que la visiteuse est déjà sur le
     site — peu importe la page affichée (même en plein jeu, le
     pop-up est en position fixe par-dessus tout). N'annonce
     jamais deux fois le même message, même après un rechargement.
     ============================================================ */

  function msgShowToast(m) {
    window.CannelleUI.enqueue({ key: 'message-' + m.key, discretionary: true, duration: 6500, valid: () => !msgIsRead(m.key), show: () => msgRenderToast(m) });
  }
  function msgRenderToast(m) {
    const zone = document.getElementById('msg-toast-zone');
    if (!zone) return;
    const el = document.createElement('div');
    el.className = 'msg-toast';
    el.innerHTML = `
      ${MSG_ICONS.mail}
      <div>
        <div class="msg-toast-title">Nouveau message de ${msgEscape(m.from || 'Cannelle World')}</div>
        <div class="msg-toast-preview">${msgEscape(m.text)}</div>
      </div>
    `;
    el.querySelector('svg').classList.add('msg-toast-icon');
    el.addEventListener('click', () => {
      el.remove();
      msgRenderList();
      msgOverlay.classList.add('active');
      msgOpenDetail(m.key);
    });
    zone.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 260);
    }, 6000);
  }

  function msgCheckForNewArrivals() {
    let touched = false;
    msgArrivedList().forEach(m => {
      if (msgToastSeen.indexOf(m.key) === -1) {
        msgToastSeen.push(m.key);
        touched = true;
        msgShowToast(m);
      }
    });
    if (touched) msgSave(MSG_SEEN_TOAST_KEY, msgToastSeen);
    msgRenderBadge();
  }

  // Au tout premier chargement, les messages déjà arrivés avant même la première visite
  // ne doivent pas déclencher de pop-up (juste le badge) — seuls ceux qui arrivent
  // PENDANT qu'elle est sur le site méritent une notification en direct.
  msgArrivedList().forEach(m => { if (msgToastSeen.indexOf(m.key) === -1) msgToastSeen.push(m.key); });
  msgSave(MSG_SEEN_TOAST_KEY, msgToastSeen);

  setInterval(msgCheckForNewArrivals, 30000);

  // Pont pour ticker.js, sans dépendance directe.
  window.cannelleGetUnreadMessageCount = msgUnreadCount;

  // Pont pour d'autres fichiers (ex. quiz.js) qui doivent savoir si un
  // message précis (identifié par sa clé) est déjà arrivé dans la boîte —
  // et pas seulement programmé. Sert par exemple à n'afficher la correction
  // de l'examen qu'une fois le message de résultat réellement reçu, jamais
  // avant (même si le résultat est déjà calculé en coulisses).
  window.cannelleIsMessageArrived = function (key) {
    const m = CANNELLE_MESSAGES.find(x => x.key === key);
    return !!m && msgIsArrived(m);
  };

  // Pont pour d'autres fichiers (ex. petition.js, quiz.js) qui veulent programmer un
  // message déclenché par un événement en cours de visite, à un délai donné à partir
  // de maintenant — plutôt qu'une date fixe ou un délai depuis le début de session.
  // Sauvegardé durablement : survit à un rechargement de page ou à la fermeture du
  // site, contrairement à un simple ajout en mémoire.
  // msg: { text, img, link, reward, key(optionnel) } — délaiMs en millisecondes.
  window.cannelleScheduleDelayedMessage = function (msg, delaiMs) {
    if (!msg || !msg.text) return;
    const key = msg.key || ('msg-dyn-' + Date.now() + '-' + Math.floor(Math.random() * 10000));
    if (CANNELLE_MESSAGES.some(m => m.key === key)) return; // jamais deux fois le même
    const entry = {
      key,
      scheduledAt: new Date(Date.now() + delaiMs).toISOString(),
      from: msg.from || 'Cannelle World',
      text: msg.text,
      img: msg.img || '',
      link: msg.link || null,
      reward: msg.reward || 0,
      boosters: msg.boosters || 0
    };
    CANNELLE_MESSAGES.push(entry);
    try {
      const dynamicMessages = JSON.parse(localStorage.getItem(MSG_DYNAMIC_KEY) || '[]');
      dynamicMessages.push(entry);
      localStorage.setItem(MSG_DYNAMIC_KEY, JSON.stringify(dynamicMessages));
    } catch (e) { /* silencieux : le message reste au moins disponible pour cette session */ }
  };

})();
