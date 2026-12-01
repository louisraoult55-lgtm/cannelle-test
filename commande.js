/* ============================================================
   CANNELLE WORLD — VIDÉO / PHOTO PERSONNALISÉE
   Fichier 100% autonome : injecte son propre CSS et son propre
   HTML dans la section #commande au chargement.
   index.html et style.css n'ont jamais besoin d'être modifiés
   pour ce fichier (la balise <section id="commande"> et l'onglet
   de navigation existent déjà dans index.html).

   ------------------------------------------------------------
   NOTIFICATION PAR EMAIL : à chaque commande validée (ici ou dans
   la Boutique), Louis reçoit un email récapitulatif via Web3Forms
   (gratuit, 250 envois/mois) : produit, email saisi par la
   visiteuse, description, date. C'est ensuite Louis qui envoie
   la création depuis l'adresse Cannelle. Si le PC n'a pas
   internet au moment de la commande, l'email est mis en file
   d'attente et repart automatiquement à la prochaine ouverture
   du site avec une connexion. Réglages : bloc tout en bas.
   ============================================================ */

(function () {
  'use strict';

  const CM_IMG_DIR = 'images/commande/';

  // Icône étoile pleine, réutilisée pour la note globale et chaque avis.
  const CM_STAR_SVG = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 2 L14.9 8.5 L22 9.3 L16.5 13.9 L18.2 21 L12 17.1 L5.8 21 L7.5 13.9 L2 9.3 L9.1 8.5 Z" fill="currentColor"/></svg>`;

  // Avis fictifs — purement décoratifs, dans le ton parodique du site (comme
  // les fausses pubs ou la fiche officielle). Prénoms inventés, aucun lien
  // avec de vraies personnes.
  const CM_REVIEWS = [
    { name: 'Camille D.', rating: 5, text: "J'ai reçu ma photo en deux jours, Cannelle a exactement la pose que je voulais demandée. Je recommande à 100% !" },
    { name: 'Thomas L.', rating: 5, text: "La vidéo personnalisée a fait pleurer ma copine d'amour. 10 secondes, mais quelles 10 secondes." },
    { name: 'Sarah M.', rating: 5, text: "Parler à Cannelle en direct, c'est particulier mais tellement mignon. Il a même répondu à mes messages plus vite que mon ex." },
    { name: 'Louis R.', rating: 5, text: "J'ai commandé une photo personnalisée pour ma future femme, grande fan de Cannelle, elle a été absolument ravie du résultat." }
  ];

  const CM_PRODUCTS = {
    photo: {
      label: 'Photo personnalisée',
      desc: "Une photo de Cannelle, dans la pose et l'ambiance de ton choix, rien que pour toi.",
      longDesc: "Tu choisis la scène : Cannelle en pleine sieste royale, en mode paparazzi de rue, ou carrément en photo de classe improvisée. On shoote, on retouche, et on t'envoie le fichier final en haute définition, prêt à devenir ton fond d'écran (ou celui de toute ta famille, qu'elle le veuille ou non). Contenu certifié authentique, aucune génération par intelligence artificielle.",
      delivery: "Livrée sous 48h par email, en haute définition, sans filigrane.",
      detailImg: 'detail-photo.webp',
      priceNuggets: 800,
      priceEuros: 29.99,
      img: 'carre-photo.webp',
      popular: true,
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="M5 17c0-2.2 2-3.5 4-3.5s4 1.3 4 3.5"/><path d="M14 8h5M14 11.5h5M14 15h3"/></svg>`
    },
    video: {
      label: 'Vidéo personnalisée (10 secondes)',
      desc: "Une courte vidéo de Cannelle qui te transmet un message, comme s'il te parlait vraiment.",
      longDesc: "Cannelle enregistre un message rien que pour toi (ou pour la personne à qui tu comptes l'offrir) : un prénom, une phrase, un clin d'œil à la caméra, le tout emballé dans 10 secondes qui passent beaucoup trop vite, mais qu'on regarde en boucle quand même. Contenu certifié réalisé sans recours à l'intelligence artificielle.",
      delivery: "Livrée sous 72h par email, format vidéo standard, lisible sur tous les appareils.",
      detailImg: 'detail-video.webp',
      priceNuggets: 2000,
      priceEuros: 89.99,
      img: 'carre-video.webp',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="2.5" y="6.5" width="14" height="11" rx="2"/><path d="M16.5 10.5 21.5 7v10l-5-3.5z"/></svg>`
    },
    talk: {
      label: 'Parler à Cannelle en direct',
      desc: "10 minutes en accès exclusif, jusqu'à 10 messages, réponses garanties par Cannelle en personne.",
      longDesc: "10 minutes de conversation exclusive, en direct, avec Cannelle lui-même (ou quelqu'un qui lui ressemble beaucoup et parle en son nom, on ne juge pas). Jusqu'à 10 messages échangés, réponses garanties, silence gêné non garanti.",
      delivery: "Créneau réservé sous 5 jours ouvrés, lien d'accès envoyé par email 24h avant.",
      detailImg: 'detail-talk.webp',
      priceNuggets: 10000,
      priceEuros: 999.99,
      img: 'carre-talk.webp',
      // Ce produit demande d'abord un vrai créneau dans le calendrier, puis passe
      // au paiement. Il ne demande pas le formulaire de personnalisation photo/vidéo.
      skipDetails: true,
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`
    }
  };

  // Texte légal, replié par défaut sous "En savoir plus sur les conditions de
  // vente" dans le panneau de détail — rédigé comme de vraies conditions,
  // jamais affiché directement pour ne pas alourdir la présentation.
  const CM_LEGAL_TEXT = "Conformément à l'article L221-28 du Code de la consommation, les contenus numériques personnalisés dont l'exécution a débuté avec l'accord exprès du consommateur ne bénéficient pas du droit de rétractation. Les délais de livraison indiqués sont donnés à titre estimatif. Pour toute question relative à ta commande, contacte-nous à cannelleworld@gmail.com.";

  const cmStyle = document.createElement('style');
  cmStyle.textContent = `
.cm-wrap { max-width: 1000px; margin: 0 auto; }

/* Bannière en pleine largeur d'écran, bord à bord, plus de fond du site
   visible sur les côtés. Vraie balise <img> (plutôt qu'une image de fond
   recadrée) : quelle que soit la forme du fichier que tu déposes, elle
   s'affiche TOUJOURS EN ENTIER, sans jamais être zoomée ni coupée. Dépose ton
   fichier à images/commande/banniere-presentation.png. */
/* Le fond blanc ne suffisait pas juste sur #commande : cette section reste
   contenue dans la largeur du <main> (1150px, centré) — au-delà, sur les côtés,
   c'était toujours le motif à pattes du <body> qui se voyait. Un calque blanc
   fixe, qui couvre tout l'écran (pas juste la colonne centrale), corrige ça,
   même technique que le fond de la page Tirage. */
#commande.page { overflow-x: hidden; position: relative; }
/* Sécurité supplémentaire contre l'écart résiduel que "100vw" peut laisser sur un
   des deux bords selon les navigateurs (le calcul de vw inclut parfois la largeur
   de la barre de défilement, ce que "%" ne fait pas) : on masque tout débordement
   au niveau du document entier, pas seulement de cette section. */
html { overflow-x: hidden; }
/* Bandeau de promo, posé EN OVERLAY tout en haut de l'image (donc à l'intérieur
   du panneau, pas au-dessus, pour ne pas pousser l'image vers le bas). Comme le
   panneau est déjà bord à bord (100vw), le bandeau touche directement les bords
   sans avoir besoin de son propre débordement. Compte à rebours qui se relance
   en boucle tout seul dès qu'il arrive à zéro (voir cmStartPromoCountdown plus
   bas) — purement décoratif/comique, dans le ton du site. */
.cm-promo-bar {
  display: none;
  position: absolute; top: 0; left: 0; right: 0; z-index: 2;
  background: linear-gradient(90deg, #C97B3D, #E8B84B);
  color: #fff; align-items: center; justify-content: center; gap: 12px;
  flex-wrap: wrap; text-align: center;
  padding: 10px 16px; font-family: 'Nunito', sans-serif; font-weight: 700; font-size: 0.84rem;
}
.cm-promo-text strong { font-weight: 800; }
.cm-promo-timer {
  background: rgba(0,0,0,0.28); padding: 3px 12px; border-radius: 999px;
  font-weight: 800; font-variant-numeric: tabular-nums;
}
.cm-hero-panel {
  position: relative; overflow: hidden;
  width: 100%; margin-bottom: 24px; background: #FFFDF9;
}
.cm-hero { display: block; width: 100%; height: auto; }
/* Fondu en dégradé en bas de l'image (plutôt qu'une coupure nette), l'image
   se fond doucement vers le blanc juste avant que la bannière d'avis ne
   chevauche par-dessus. */
.cm-hero-panel::after {
  content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 220px;
  background: linear-gradient(180deg, rgba(255,253,249,0) 0%, #FFFDF9 92%);
  pointer-events: none;
}


/* Bannière d'avis, remontée pour chevaucher davantage le bas de l'image et
   venir se coller tout près des 3 offres — note globale façon Trustpilot, et
   les avis qui défilent en boucle à l'horizontale, sans jamais s'arrêter. */
.cm-reviews-banner {
  position: relative; z-index: 1; margin-top: -140px;
  width: 100%; margin-bottom: 24px;
  background: #FFFDF9; border-radius: 0; box-shadow: 0 6px 20px rgba(139,90,43,0.08);
  padding: 24px 0 26px; text-align: center;
  overflow: hidden;
}
.cm-reviews-title { font-weight: 800; font-size: 1.02rem; color: #3A2A1E; margin-bottom: 8px; padding: 0 20px; }
.cm-reviews-score { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 20px; padding: 0 20px; }
.cm-reviews-score .stars { display: inline-flex; gap: 2px; color: #F2C94C; }
.cm-reviews-score .stars svg { width: 16px; height: 16px; }
.cm-reviews-score-text { font-size: 0.8rem; font-weight: 700; color: #6B5142; }
.cm-reviews-track-wrap { overflow: hidden; -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 6%, #000 94%, transparent 100%); mask-image: linear-gradient(90deg, transparent 0%, #000 6%, #000 94%, transparent 100%); }
.cm-reviews-track { display: flex; gap: 16px; width: max-content; animation: cmReviewsScroll 28s linear infinite; }
.cm-reviews-track:hover { animation-play-state: paused; }
@keyframes cmReviewsScroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.cm-review-card {
  flex: 0 0 auto; width: 260px; background: #F7EEDF; border-radius: 16px; padding: 16px 18px;
  text-align: left;
}
.cm-review-card .stars { display: inline-flex; gap: 2px; color: #F2C94C; margin-bottom: 8px; }
.cm-review-card .stars svg { width: 13px; height: 13px; }
.cm-review-name { font-weight: 800; font-size: 0.82rem; color: #3A2A1E; margin-bottom: 4px; }
.cm-review-text { font-size: 0.78rem; color: #6B5142; line-height: 1.5; }


/* Les 3 offres, décalées vers la droite (pour ne plus empiéter sur le chien à
   gauche) et calées au niveau du ventre plutôt que du torse. Ajuste "top" et
   "right" ci-dessous si jamais tu changes d'image. Dépose tes 3 fichiers à
   images/commande/carre-photo.webp, carre-video.webp, carre-talk.webp. */
.cm-product-grid {
  position: absolute; left: auto; right: 7%; top: 54%; z-index: 1;
  width: min(700px, 56%); padding: 0;
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;
}
.cm-product-card {
  position: relative; aspect-ratio: 4 / 3; min-height: 0; overflow: hidden; text-align: left;
  background-color: #3A2A1E; background-size: cover; background-position: center;
  border: 2px solid transparent; border-radius: 12px; cursor: pointer; font-family: 'Nunito', sans-serif;
  display: flex; align-items: flex-end;
  transition: transform .15s ease, border-color .15s ease, box-shadow .15s ease;
}
.cm-product-card::before {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.85) 100%);
  pointer-events: none;
}
.cm-product-card:hover { transform: translateY(-3px); border-color: #C97B3D; box-shadow: 0 10px 24px rgba(0,0,0,0.28); }
/* Carte "populaire" : encadrée d'une couleur dorée + petit ruban AU-DESSUS du
   carré (pas collé/coupé à l'intérieur, la carte a "overflow: hidden" pour ses
   coins arrondis, donc le badge doit vivre sur le conteneur .cm-product-slot,
   qui lui n'a pas cette contrainte). */
.cm-product-slot { position: relative; padding-top: 26px; }
.cm-product-card.cm-popular { border-color: #E8B84B; box-shadow: 0 0 0 2px #E8B84B, 0 8px 20px rgba(0,0,0,0.3); }
.cm-product-card.cm-popular:hover { box-shadow: 0 0 0 2px #E8B84B, 0 12px 26px rgba(0,0,0,0.35); }
.cm-popular-badge {
  position: absolute; top: 0; left: 50%; transform: translateX(-50%); z-index: 2;
  display: inline-flex; align-items: center; gap: 4px;
  background: linear-gradient(135deg, #F0C15E, #DDA82F);
  color: #3A2A1E; font-size: 0.6rem; font-weight: 800;
  text-transform: uppercase; letter-spacing: 0.03em;
  padding: 5px 12px; border-radius: 999px; white-space: nowrap;
  box-shadow: 0 4px 10px rgba(200,150,40,0.45), 0 0 0 2px #FFFDF9;
  transition: transform .15s ease, box-shadow .15s ease;
}
.cm-product-slot:hover .cm-popular-badge { transform: translate(-50%, -3px); box-shadow: 0 7px 14px rgba(200,150,40,0.5), 0 0 0 2px #FFFDF9; }
.cm-popular-badge svg { width: 11px; height: 11px; flex-shrink: 0; }
.cm-product-body { position: relative; z-index: 1; padding: 12px; width: 100%; min-width: 0; }
.cm-product-icon { display: none; }
.cm-product-title { font-weight: 800; font-size: 0.82rem; color: #fff; line-height: 1.25; margin-bottom: 3px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.cm-product-desc { display: none; }
/* Message d'urgence comique, réservé aux offres qui en ont un (voir CM_PRODUCTS). */
.cm-product-urgency { font-size: 0.6rem; font-weight: 800; color: #FF9F7A; margin-bottom: 3px; }
.cm-product-price { font-size: 0.72rem; font-weight: 800; color: #FFD98A; }

.cm-pay-grid { display: flex; flex-direction: column; gap: 12px; margin-top: 6px; }
.cm-pay-separator {
  display: flex; align-items: center; gap: 12px; color: #A08769;
  font-size: 0.72rem; font-weight: 900; letter-spacing: 0.08em;
}
.cm-pay-separator::before, .cm-pay-separator::after {
  content: ''; height: 1px; flex: 1; background: #EAD9BE;
}
.cm-pay-btn {
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.95rem;
  background: #F7EEDF; border: 2px solid transparent; border-radius: 14px;
  padding: 15px 18px; cursor: pointer; color: #3A2A1E; text-align: left;
  transition: background .15s ease, border-color .15s ease;
  display: flex; justify-content: space-between; align-items: center; gap: 10px;
}
.cm-pay-btn:hover:not(:disabled) { background: #F0E1C8; border-color: #C97B3D; }
.cm-pay-btn:disabled { opacity: 0.5; cursor: default; }
.cm-pay-btn span.cm-pay-sub { display: block; font-weight: 700; font-size: 0.72rem; color: #8a7261; margin-top: 3px; }
/* Le paiement en euros est présenté en premier, puis séparé clairement du
   paiement en Nuggets. */
.cm-pay-btn-primary { background: #E8B84B; border-color: #C97B3D; color: #3A2A1E; }
.cm-pay-btn-primary:hover:not(:disabled) { background: #DDA82F; }
.cm-pay-btn-primary span.cm-pay-sub { color: #6B5142; }

.cm-field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 14px; text-align: left; }
.cm-field label { font-size: 0.8rem; font-weight: 800; color: #6B5142; }
.cm-field input, .cm-field textarea {
  font-family: 'Nunito', sans-serif; font-size: 0.9rem; padding: 11px 14px;
  border: 1.5px solid #EAD9BE; border-radius: 10px; background: #FFFDF9; color: #3A2A1E;
}
.cm-field input:focus, .cm-field textarea:focus { outline: none; border-color: #C97B3D; }
.cm-field textarea { resize: vertical; min-height: 70px; }
.cm-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.cm-spinner {
  display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.5);
  border-top-color: #fff; border-radius: 50%; animation: cmSpin .7s linear infinite; margin-right: 8px; vertical-align: -2px;
}
@keyframes cmSpin { to { transform: rotate(360deg); } }

.cm-confirm-icon { width: 60px; height: 60px; margin: 0 auto 16px; color: #5A8B4A; }
.cm-confirm-icon svg { width: 100%; height: 100%; }
.cm-confirm-title { font-family: 'Playfair Display', serif; font-size: 1.2rem; font-weight: 700; color: #3A2A1E; text-align: center; margin-bottom: 10px; }
.cm-confirm-text { font-size: 0.88rem; color: #6B5142; text-align: center; margin-bottom: 22px; line-height: 1.5; }
.cm-confirm-btn {
  display: block; width: 100%; text-align: center; box-sizing: border-box;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.95rem;
  background: #C97B3D; color: #FFFDF9; border: none; border-radius: 14px; padding: 15px 18px; cursor: pointer;
}
.cm-confirm-btn:hover { background: #B8691F; }

.cm-insufficient { background: #F5E0DA; border-radius: 12px; padding: 14px 16px; font-size: 0.82rem; color: #6B3320; margin-top: 6px; }
.cm-insufficient a { color: #C97B3D; font-weight: 800; cursor: pointer; }

/* Panneau de détail d'une offre, ouvert au clic sur un des 3 carrés, vraie
   fenêtre modale avec fond flouté, distincte des écrans de paiement qui
   suivent (choix du mode de paiement, formulaire carte, etc.). */
.cm-detail-overlay {
  position: fixed; inset: 0; z-index: 200; display: none;
  align-items: flex-start; justify-content: center; overflow-y: auto;
  padding: 40px 16px; background: rgba(20,14,8,0.72);
}
.cm-detail-overlay.active { display: flex; }
.cm-detail-modal {
  position: relative; background: #FFFDF9; border-radius: 22px; max-width: 560px; width: 100%;
  overflow: hidden; box-shadow: 0 30px 70px rgba(0,0,0,0.4);
  animation: cmDetailPop .25s cubic-bezier(0.2,0.9,0.3,1.15);
}
@keyframes cmDetailPop { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.cm-detail-close {
  position: absolute; top: 14px; right: 14px; z-index: 2;
  width: 36px; height: 36px; border-radius: 50%;
  background: rgba(20,14,8,0.5); color: #fff; border: none; cursor: pointer;
  font-size: 1.1rem; font-weight: 800; display: flex; align-items: center; justify-content: center;
}
/* Zone image carrée, en haut du panneau — les visuels de détail sont affichés
   intégralement, sans zoom ni recadrage. Dépose tes fichiers à
   images/commande/detail-photo.webp, detail-video.webp, detail-talk.webp. */
.cm-detail-img {
  width: 100%; aspect-ratio: 1 / 1; background: #EAD9BE center/contain no-repeat;
}
.cm-detail-body { padding: 26px 26px 30px; }
.cm-detail-title { font-family: 'Playfair Display', serif; font-size: 1.35rem; font-weight: 700; color: #3A2A1E; margin-bottom: 12px; }
.cm-detail-desc { font-size: 0.9rem; color: #4A3628; line-height: 1.65; margin-bottom: 14px; }
.cm-detail-delivery { font-size: 0.78rem; font-weight: 800; color: #8B5A2B; margin-bottom: 16px; }
/* Le texte légal reste caché par défaut, "En savoir plus" le déplie, plutôt
   que de tout étaler d'entrée sur le panneau. */
.cm-detail-more {
  background: none; border: none; cursor: pointer; padding: 0; margin-bottom: 6px;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.76rem; color: #a08769;
  text-decoration: underline;
}
.cm-detail-more:hover { color: #8B5A2B; }
.cm-detail-legal {
  display: none; font-size: 0.72rem; color: #8a7261; line-height: 1.6;
  background: #F7EEDF; border-radius: 10px; padding: 12px 14px; margin: 8px 0 16px;
}
.cm-detail-legal.visible { display: block; }
.cm-detail-price { font-size: 0.95rem; font-weight: 800; color: #3A2A1E; margin-bottom: 14px; }

/* Fenêtres modales génériques (choix du paiement, confirmation Nuggets, carte,
   email, confirmation finale) — même principe que le panneau de détail
   ci-dessus (fond flouté, apparition centrée), pour ne plus jamais dépendre
   d'un défilement de page : tout s'ouvre pile là où on est, à l'écran. */
.cm-modal-overlay {
  position: fixed; inset: 0; z-index: 210; display: none;
  align-items: flex-start; justify-content: center; overflow-y: auto;
  padding: 40px 16px; background: rgba(20,14,8,0.72);
}
.cm-modal-overlay.active { display: flex; }
.cm-modal-box {
  position: relative; background: #FFFDF9; border-radius: 22px; max-width: 440px; width: 100%;
  padding: 30px 26px 32px; box-shadow: 0 30px 70px rgba(0,0,0,0.4);
  animation: cmDetailPop .25s cubic-bezier(0.2,0.9,0.3,1.15);
  margin-top: 40px;
}
.cm-modal-box.cm-order-panel {
  max-width: 620px; height: min(720px, calc(100vh - 80px));
  box-sizing: border-box; overflow-y: auto;
}
.cm-modal-close {
  position: absolute; top: 14px; right: 14px; z-index: 2;
  width: 36px; height: 36px; border-radius: 50%;
  background: rgba(20,14,8,0.08); color: #6B5142; border: none; cursor: pointer;
  font-size: 1.1rem; font-weight: 800; display: flex; align-items: center; justify-content: center;
}
.cm-modal-close:hover { background: rgba(20,14,8,0.15); }
.cm-back-link {
  display: inline-flex; align-items: center; gap: 5px; margin: -4px 0 14px;
  padding: 0; border: 0; background: transparent; color: #8B5A2B;
  font-family: 'Nunito', sans-serif; font-size: 0.76rem; font-weight: 900;
  cursor: pointer; text-decoration: underline; text-underline-offset: 3px;
}
.cm-back-link:hover { color: #C97B3D; }
.cm-modal-title { font-family: 'Playfair Display', serif; font-size: 1.2rem; font-weight: 700; color: #3A2A1E; text-align: center; margin-bottom: 16px; padding-right: 14px; }
.cm-modal-text { font-size: 0.88rem; color: #6B5142; text-align: center; margin-bottom: 22px; line-height: 1.5; }
.cm-confirm-actions { display: flex; gap: 10px; }
.cm-confirm-actions > * { flex: 1; }

/* Calendrier mensuel du rendez-vous "Parler à Cannelle". Les jours pris sont
   volontairement majoritaires ; seuls les jours disponibles sont cliquables. */
.cm-calendar-box { max-width: 620px; }
.cm-calendar-intro { margin: -4px 0 18px; text-align: center; color: #6B5142; font-size: 0.82rem; line-height: 1.5; }
.cm-calendar-toolbar { display: grid; grid-template-columns: 38px 1fr 38px; align-items: center; gap: 8px; margin-bottom: 14px; }
.cm-calendar-month { text-align: center; font-weight: 900; color: #3A2A1E; text-transform: capitalize; }
.cm-calendar-nav { width: 38px; height: 38px; border: 1.5px solid #EAD9BE; border-radius: 10px; background: #FFFDF9; color: #6B5142; cursor: pointer; font-size: 1.1rem; font-weight: 900; }
.cm-calendar-nav:hover:not(:disabled) { border-color: #C97B3D; color: #C97B3D; }
.cm-calendar-nav:disabled { opacity: .35; cursor: default; }
.cm-calendar-weekdays, .cm-calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
.cm-calendar-weekdays { margin-bottom: 6px; }
.cm-calendar-weekdays span { text-align: center; color: #8A7261; font-size: 0.68rem; font-weight: 900; text-transform: uppercase; }
.cm-calendar-day { min-height: 60px; padding: 7px 3px 5px; border: 1.5px solid #EAD9BE; border-radius: 10px; background: #FFFDF9; color: #3A2A1E; font-family: 'Nunito', sans-serif; text-align: center; }
button.cm-calendar-day { cursor: pointer; }
.cm-calendar-day.empty { visibility: hidden; }
.cm-calendar-day .cm-day-number { display: block; font-size: 0.86rem; font-weight: 900; }
.cm-calendar-day .cm-day-status { display: block; margin-top: 3px; font-size: 0.56rem; font-weight: 900; }
.cm-calendar-day.taken, .cm-calendar-day.past { background: #F3EEE8; border-color: #E8DED3; color: #9B8B7E; }
.cm-calendar-day.taken .cm-day-status { color: #A85B4B; }
.cm-calendar-day.available { background: #EFF7EA; border-color: #B9D6AA; color: #365B2C; }
.cm-calendar-day.available .cm-day-status { color: #4E8A3D; }
.cm-calendar-day.available:hover, .cm-calendar-day.available.selected { border-color: #5A8B4A; box-shadow: 0 0 0 2px rgba(90,139,74,.15); }
.cm-calendar-day.available.selected { background: #DDEFD3; }
.cm-calendar-legend { display: flex; justify-content: center; gap: 18px; margin: 14px 0 4px; color: #6B5142; font-size: 0.72rem; font-weight: 800; }
.cm-calendar-legend span::before { content: ''; display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 6px; }
.cm-calendar-legend .available::before { background: #6FA657; }
.cm-calendar-legend .taken::before { background: #B77363; }
.cm-time-panel { display: none; margin-top: 18px; padding-top: 18px; border-top: 1px solid #EAD9BE; }
.cm-time-panel.visible { display: block; }
.cm-time-title { color: #3A2A1E; font-size: 0.84rem; font-weight: 900; margin-bottom: 10px; }
.cm-time-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.cm-time-btn { border: 1.5px solid #EAD9BE; border-radius: 10px; background: #FFFDF9; color: #6B5142; padding: 10px 6px; cursor: pointer; font-family: 'Nunito', sans-serif; font-weight: 900; }
.cm-time-btn:hover, .cm-time-btn.selected { border-color: #C97B3D; background: #F7EEDF; color: #8B4A22; }
.cm-calendar-continue { margin-top: 18px; }
.cm-calendar-continue:disabled { opacity: .45; cursor: default; }
@media (max-width: 560px) {
  .cm-modal-box.cm-order-panel { height: calc(100vh - 32px); margin-top: 0; }
  .cm-calendar-box { padding-left: 14px; padding-right: 14px; }
  .cm-calendar-weekdays, .cm-calendar-grid { gap: 3px; }
  .cm-calendar-day { min-height: 48px; padding: 5px 1px 3px; border-radius: 7px; }
  .cm-calendar-day .cm-day-number { font-size: 0.75rem; }
  .cm-calendar-day .cm-day-status { font-size: 0.46rem; }
  .cm-time-grid { grid-template-columns: repeat(2, 1fr); }
}

/* Messages d'erreur sous les champs du formulaire de carte, façon vraie
   vérification de saisie plutôt qu'un refus générique. */
.cm-field.error input, .cm-field.error textarea { border-color: #E64545; background: #FDEFEF; }
.cm-field-error { color: #E64545; font-size: 0.72rem; font-weight: 800; margin-top: 2px; min-height: 0; }
/* Offre de bienvenue affichée après 10 secondes réellement passées sur la page. */
.cm-welcome-promo-overlay { z-index: 240; }
.cm-welcome-promo-box {
  max-width: 500px; padding: 0; text-align: center; overflow: hidden;
  border: 1px solid rgba(201,123,61,.28); background: #FFFDF9;
  box-shadow: 0 30px 90px rgba(58,42,30,.42);
}
.cm-welcome-promo-box .cm-modal-close { background: rgba(255,255,255,.18); color: #fff; }
.cm-welcome-promo-box .cm-modal-close:hover { background: rgba(255,255,255,.3); }
.cm-welcome-promo-head {
  position: relative; padding: 26px 58px 24px;
  background: linear-gradient(135deg, #8B4A22 0%, #C97B3D 58%, #E8B84B 100%);
  color: #fff;
}
.cm-welcome-promo-head::before, .cm-welcome-promo-head::after {
  content: ''; position: absolute; width: 105px; height: 105px; border: 1px solid rgba(255,255,255,.18); border-radius: 50%;
}
.cm-welcome-promo-head::before { left: -46px; top: -42px; }
.cm-welcome-promo-head::after { right: -38px; bottom: -58px; }
.cm-welcome-promo-icon {
  display: flex; align-items: center; justify-content: center; width: 50px; height: 50px;
  margin: 0 auto 12px; border-radius: 50%; background: rgba(255,255,255,.18);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.3);
}
.cm-welcome-promo-icon svg { width: 28px; height: 28px; }
.cm-welcome-promo-kicker { color: #FFECC0; font-size: 0.68rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; margin-bottom: 6px; }
.cm-welcome-promo-title { font-family: 'Playfair Display', serif; color: #fff; font-size: 1.7rem; font-weight: 800; line-height: 1.16; margin: 0; }
.cm-welcome-promo-body { padding: 24px 28px 26px; }
.cm-welcome-promo-text { color: #6B5142; font-size: .9rem; line-height: 1.55; margin: 0 0 16px; }
.cm-welcome-code-row { display: flex; align-items: stretch; gap: 8px; margin-bottom: 18px; }
.cm-welcome-code {
  display: flex; flex: 1; align-items: center; justify-content: center; min-width: 0;
  padding: 10px 12px; border: 1.5px dashed #C97B3D; border-radius: 12px;
  background: #FFF8EA; color: #8B4A22; font-size: 1.16rem; font-weight: 900; letter-spacing: .08em;
}
.cm-welcome-copy {
  border: 0; border-radius: 12px; padding: 0 15px; background: #3A2A1E; color: #fff;
  font-family: 'Nunito', sans-serif; font-size: .76rem; font-weight: 900; cursor: pointer;
}
.cm-welcome-copy:hover { background: #594131; }
.cm-welcome-timer-wrap {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  margin-bottom: 18px; padding: 10px 13px; border-radius: 12px; background: #F7EEDF;
}
.cm-welcome-timer-label { color: #6B5142; font-size: .72rem; font-weight: 800; text-align: left; }
.cm-welcome-timer { color: #8B4A22; font-size: .96rem; font-weight: 900; font-variant-numeric: tabular-nums; }
.cm-welcome-promo-actions { display: flex; flex-direction: column; gap: 8px; }
.cm-welcome-dismiss { border: 0; background: transparent; color: #9B8878; font-family: 'Nunito', sans-serif; font-size: .75rem; font-weight: 800; cursor: pointer; padding: 5px; }
.cm-welcome-dismiss:hover { color: #6B5142; }

/* Progression commune à toutes les étapes de commande. */
.cm-progress {
  position: relative; display: grid; grid-template-columns: repeat(3, 1fr);
  margin: 5px 0 24px; isolation: isolate;
}
.cm-progress::before, .cm-progress-fill {
  content: ''; position: absolute; z-index: 0; top: 15px; left: 16.666%;
  height: 5px; border-radius: 999px;
}
.cm-progress::before { right: 16.666%; background: #E8DED3; }
.cm-progress-fill {
  width: 0; max-width: 66.668%; background: linear-gradient(90deg, #C97B3D, #E8B84B);
  transition: width .45s ease;
}
.cm-progress[data-step="2"] .cm-progress-fill { width: 33.334%; }
.cm-progress[data-step="3"] .cm-progress-fill { width: 66.668%; }
.cm-progress-step {
  position: relative; z-index: 1; display: flex; flex-direction: column;
  align-items: center; gap: 7px; color: #AA9889; font-size: .62rem;
  font-weight: 900; text-align: center;
}
.cm-progress-circle {
  width: 30px; height: 30px; display: grid; place-items: center;
  border: 3px solid #E8DED3; border-radius: 50%; box-sizing: border-box;
  background: #fff; color: #AA9889; font-size: .72rem; line-height: 1;
  box-shadow: 0 0 0 4px #fff; transition: .25s ease;
}
.cm-progress-step.done, .cm-progress-step.active { color: #8B4A22; }
.cm-progress-step.done .cm-progress-circle {
  border-color: #C97B3D; background: #C97B3D; color: #fff;
}
.cm-progress-step.active .cm-progress-circle {
  border-color: #E8B84B; background: #FFF8EA; color: #8B4A22;
  box-shadow: 0 0 0 4px #fff, 0 0 0 6px rgba(232,184,75,.22);
}

/* Récapitulatif avant paiement et aperçu de la personnalisation. */
.cm-summary-box { max-width: 540px; }
.cm-summary-card { border: 1px solid #EAD9BE; border-radius: 16px; background: #fff; overflow: hidden; margin-bottom: 16px; }
.cm-summary-row { display: grid; grid-template-columns: 125px 1fr; gap: 12px; padding: 12px 14px; border-bottom: 1px solid #F0E6D8; font-size: .82rem; line-height: 1.45; }
.cm-summary-row:last-child { border-bottom: 0; }
.cm-summary-label { color: #8A7261; font-weight: 800; }
.cm-summary-value { color: #3A2A1E; font-weight: 800; overflow-wrap: anywhere; }
.cm-summary-message { white-space: pre-wrap; font-weight: 600; }
.cm-summary-reference { display: none; align-items: center; gap: 10px; }
.cm-summary-reference.visible { display: flex; }
.cm-summary-reference img { width: 58px; height: 58px; object-fit: cover; border-radius: 10px; border: 1px solid #EAD9BE; }
.cm-summary-actions { display: flex; flex-direction: column; gap: 9px; }

/* Ajout et aperçu local d'une image de référence. */
.cm-reference-input { padding: 9px !important; cursor: pointer; }
.cm-reference-hint { color: #9B8878; font-size: .68rem; line-height: 1.4; }
.cm-reference-preview { display: none; align-items: center; gap: 10px; margin-top: 8px; padding: 9px; border-radius: 11px; background: #F7EEDF; }
.cm-reference-preview.visible { display: flex; }
.cm-reference-preview img { width: 52px; height: 52px; object-fit: cover; border-radius: 9px; }
.cm-reference-meta { min-width: 0; flex: 1; }
.cm-reference-name { color: #3A2A1E; font-size: .74rem; font-weight: 900; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cm-reference-remove { border: 0; background: transparent; color: #B05A45; font: 800 .68rem 'Nunito', sans-serif; cursor: pointer; padding: 3px 0; }

/* Code promotionnel et prix remisés. */
.cm-promo-entry { padding: 13px; border: 1px solid #EAD9BE; border-radius: 14px; background: #FFF8EA; }
.cm-promo-entry-label { color: #6B5142; font-size: .73rem; font-weight: 900; margin-bottom: 7px; }
.cm-promo-entry-row { display: flex; gap: 7px; }
.cm-promo-entry input { min-width: 0; flex: 1; padding: 10px 11px; border: 1.5px solid #EAD9BE; border-radius: 9px; background: #fff; color: #3A2A1E; font: 800 .82rem 'Nunito', sans-serif; text-transform: uppercase; }
.cm-promo-entry button { border: 0; border-radius: 9px; padding: 0 12px; background: #C97B3D; color: #fff; font: 900 .74rem 'Nunito', sans-serif; cursor: pointer; }
.cm-promo-feedback { min-height: 16px; margin-top: 5px; font-size: .68rem; font-weight: 800; }
.cm-promo-feedback.success { color: #4E8A3D; }
.cm-promo-feedback.error { color: #C0392B; }
.cm-price-stack { display: flex; align-items: baseline; justify-content: flex-end; gap: 7px; white-space: nowrap; }
.cm-old-price { color: #9B8878; font-size: .65rem; text-decoration: line-through; }
.cm-new-price { color: #8B4A22; font-weight: 900; }

/* Blocage temporaire du créneau. */
.cm-slot-hold { display: none; margin: 12px 0; padding: 10px 12px; border-radius: 11px; background: #FFF0D5; color: #78451F; font-size: .74rem; font-weight: 800; text-align: center; }
.cm-slot-hold.visible { display: block; }
.cm-slot-hold strong { font-variant-numeric: tabular-nums; }
.cm-slot-expired { display: none; margin: 0 0 12px; padding: 10px 12px; border-radius: 11px; background: #FDEFEF; color: #A53D34; font-size: .74rem; font-weight: 800; text-align: center; }
.cm-slot-expired.visible { display: block; }

@media (max-width: 520px) {
  .cm-welcome-promo-head { padding-left: 44px; padding-right: 44px; }
  .cm-welcome-promo-title { font-size: 1.42rem; }
  .cm-welcome-promo-body { padding: 21px 18px 22px; }
  .cm-welcome-code { font-size: .96rem; }
  .cm-summary-row { grid-template-columns: 1fr; gap: 3px; }
}

.btn-primary.cm-full, .btn-outline.cm-full { width: 100%; box-sizing: border-box; text-align: center; }
`;
  document.head.appendChild(cmStyle);

  function cmEscape(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function cmFmtEuros(n) {
    return n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function cmProgressMarkup(activeStep) {
    return `<div class="cm-progress" data-step="${activeStep}" aria-label="Étape ${activeStep} sur 3">
      <span class="cm-progress-fill" aria-hidden="true"></span>
      <div class="cm-progress-step ${activeStep > 1 ? 'done' : activeStep === 1 ? 'active' : ''}"><span class="cm-progress-circle">1</span><span>Personnalisation</span></div>
      <div class="cm-progress-step ${activeStep > 2 ? 'done' : activeStep === 2 ? 'active' : ''}"><span class="cm-progress-circle">2</span><span>Récapitulatif</span></div>
      <div class="cm-progress-step ${activeStep === 3 ? 'active' : ''}"><span class="cm-progress-circle">3</span><span>Paiement</span></div>
    </div>`;
  }

  const cmSection = document.getElementById('commande');
  if (!cmSection) return;

  cmSection.innerHTML = `
    <div class="cm-wrap">
      <div class="cm-hero-panel">
        <img class="cm-hero" src="images/commande/banniere-presentation.png" alt="">
        <div class="cm-promo-bar" id="cm-promo-bar">
          <span class="cm-promo-text">Profite de <strong>-50%</strong> sur ta première commande avec le code <strong>CANNELLE22</strong>, offre valable</span>
          <span class="cm-promo-timer" id="cm-promo-timer">24:00:00</span>
        </div>
        <div class="cm-product-grid" id="cm-product-grid"></div>
      </div>
      <div class="cm-reviews-banner" id="cm-reviews-banner"></div>
    </div>

    <div class="cm-detail-overlay" id="cm-detail-overlay">
      <div class="cm-detail-modal">
        <button class="cm-detail-close" id="cm-detail-close" aria-label="Fermer">✕</button>
        <div class="cm-detail-img" id="cm-detail-img"></div>
        <div class="cm-detail-body">
          <div class="cm-detail-title" id="cm-detail-title"></div>
          <p class="cm-detail-desc" id="cm-detail-desc"></p>
          <div class="cm-detail-delivery" id="cm-detail-delivery"></div>
          <button class="cm-detail-more" id="cm-detail-more">En savoir plus sur les conditions de vente</button>
          <p class="cm-detail-legal" id="cm-detail-legal"></p>
          <div class="cm-detail-price" id="cm-detail-price"></div>
          <button class="btn-primary cm-full" id="cm-detail-continue">Choisir le mode de paiement</button>
        </div>
      </div>
    </div>

    <div class="cm-modal-overlay" id="cm-payment-overlay">
      <div class="cm-modal-box cm-order-panel">
        <button class="cm-modal-close" id="cm-payment-close" aria-label="Fermer">✕</button>
        <button class="cm-back-link" id="cm-payment-back">← Retour à l’étape précédente</button>
        ${cmProgressMarkup(3)}
        <p class="cm-modal-title" id="cm-payment-title"></p>
        <div class="cm-pay-grid" id="cm-pay-grid"></div>
      </div>
    </div>

    <div class="cm-modal-overlay" id="cm-calendar-overlay">
      <div class="cm-modal-box cm-calendar-box cm-order-panel">
        <button class="cm-modal-close" id="cm-calendar-close" aria-label="Fermer">✕</button>
        <button class="cm-back-link" id="cm-calendar-back">← Retour à l’offre</button>
        ${cmProgressMarkup(1)}
        <p class="cm-modal-title">Choisis ton créneau</p>
        <p class="cm-calendar-intro">Sélectionne d'abord un jour disponible, puis l'heure à laquelle tu souhaites parler avec Cannelle.</p>
        <div class="cm-slot-expired" id="cm-slot-expired">Le créneau précédent a expiré. Sélectionne un nouveau jour et un nouvel horaire.</div>
        <div class="cm-calendar-toolbar">
          <button class="cm-calendar-nav" id="cm-calendar-prev" aria-label="Mois précédent">‹</button>
          <div class="cm-calendar-month" id="cm-calendar-month"></div>
          <button class="cm-calendar-nav" id="cm-calendar-next" aria-label="Mois suivant">›</button>
        </div>
        <div class="cm-calendar-weekdays"><span>Lun</span><span>Mar</span><span>Mer</span><span>Jeu</span><span>Ven</span><span>Sam</span><span>Dim</span></div>
        <div class="cm-calendar-grid" id="cm-calendar-grid"></div>
        <div class="cm-calendar-legend"><span class="available">Disponible</span><span class="taken">Déjà pris</span></div>
        <div class="cm-time-panel" id="cm-time-panel">
          <div class="cm-time-title" id="cm-time-title"></div>
          <div class="cm-time-grid" id="cm-time-grid"></div>
        </div>
        <div class="cm-slot-hold" id="cm-calendar-hold">Créneau réservé pendant <strong data-cm-hold-timer>05:00</strong></div>
        <button class="btn-primary cm-full cm-calendar-continue" id="cm-calendar-continue" disabled>Continuer vers le paiement</button>
      </div>
    </div>

    <div class="cm-modal-overlay" id="cm-summary-overlay">
      <div class="cm-modal-box cm-summary-box cm-order-panel">
        <button class="cm-modal-close" id="cm-summary-close" aria-label="Fermer">✕</button>
        <button class="cm-back-link" id="cm-summary-back">← Modifier ma demande</button>
        ${cmProgressMarkup(2)}
        <p class="cm-modal-title">Vérifie ta commande</p>
        <div class="cm-summary-card" id="cm-summary-card"></div>
        <div class="cm-slot-hold" id="cm-summary-hold">Créneau réservé pendant <strong data-cm-hold-timer>05:00</strong></div>
        <div class="cm-summary-actions">
          <button class="btn-primary cm-full" id="cm-summary-continue">Continuer vers le paiement</button>
        </div>
      </div>
    </div>

    <div class="cm-modal-overlay" id="cm-nuggets-confirm-overlay">
      <div class="cm-modal-box cm-order-panel">
        <button class="cm-modal-close" id="cm-nuggets-confirm-close" aria-label="Fermer">✕</button>
        <button class="cm-back-link" id="cm-nuggets-back">← Changer de mode de paiement</button>
        ${cmProgressMarkup(3)}
        <p class="cm-modal-title">Confirmer le paiement</p>
        <p class="cm-modal-text" id="cm-nuggets-confirm-text"></p>
        <div class="cm-confirm-actions">
          <button class="btn-outline cm-full" id="cm-nuggets-cancel">Annuler</button>
          <button class="btn-primary cm-full" id="cm-nuggets-confirm-btn">Confirmer</button>
        </div>
      </div>
    </div>

    <div class="cm-modal-overlay" id="cm-card-overlay">
      <div class="cm-modal-box cm-order-panel" id="cm-card-box"></div>
    </div>

    <div class="cm-modal-overlay" id="cm-details-overlay">
      <div class="cm-modal-box cm-order-panel">
        <button class="cm-modal-close" id="cm-details-close" aria-label="Fermer">✕</button>
        <button class="cm-back-link" id="cm-details-back">← Retour à l’offre</button>
        ${cmProgressMarkup(1)}
        <p class="cm-modal-title">Personnalise ta commande</p>
        <div class="cm-field"><label>Ton adresse email (pour recevoir la création)</label><input type="email" id="cm-f-email" placeholder="toi@exemple.com"><div class="cm-field-error" id="cm-err-email"></div></div>
        <div class="cm-field"><label id="cm-message-label">Décris précisément ce que tu souhaites</label><textarea id="cm-f-message"></textarea><div class="cm-field-error" id="cm-err-message"></div></div>
        <div class="cm-field">
          <label>Image de référence</label>
          <input class="cm-reference-input" type="file" id="cm-f-reference" accept="image/png,image/jpeg,image/webp">
          <div class="cm-reference-hint">Tu peux ajouter une photo pour montrer la pose, le décor ou le style souhaité (PNG, JPG ou WEBP, 5 Mo maximum).</div>
          <div class="cm-field-error" id="cm-err-reference"></div>
          <div class="cm-reference-preview" id="cm-reference-preview">
            <img id="cm-reference-thumb" alt="Aperçu de la référence">
            <div class="cm-reference-meta"><div class="cm-reference-name" id="cm-reference-name"></div><button class="cm-reference-remove" id="cm-reference-remove" type="button">Retirer l’image</button></div>
          </div>
        </div>
        <button class="btn-primary cm-full" id="cm-details-submit">Voir le récapitulatif</button>
      </div>
    </div>

    <div class="cm-modal-overlay" id="cm-confirm-overlay">
      <div class="cm-modal-box">
        <div class="cm-confirm-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10"/><path d="M8 12.5l2.5 2.5L16 9"/></svg></div>
        <div class="cm-confirm-title">Commande enregistrée !</div>
        <p class="cm-confirm-text" id="cm-confirm-text"></p>
        <button class="cm-confirm-btn" id="cm-confirm-ok">Retour à l'accueil</button>
      </div>
    </div>

    <div class="cm-modal-overlay cm-welcome-promo-overlay" id="cm-welcome-promo-overlay">
      <div class="cm-modal-box cm-welcome-promo-box">
        <button class="cm-modal-close" id="cm-welcome-promo-close" aria-label="Fermer">✕</button>
        <div class="cm-welcome-promo-head">
          <div class="cm-welcome-promo-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 7v14M12 7H7.5a2.5 2.5 0 1 1 0-5C10.5 2 12 7 12 7ZM12 7h4.5a2.5 2.5 0 1 0 0-5C13.5 2 12 7 12 7Z"/></svg>
          </div>
          <div class="cm-welcome-promo-kicker">Avantage première commande</div>
          <div class="cm-welcome-promo-title">Cannelle t’offre −50 %</div>
        </div>
        <div class="cm-welcome-promo-body">
          <p class="cm-welcome-promo-text">Ne passe pas à côté de l’offre : utilise ce code sur ta première commande avant la fin du compte à rebours.</p>
          <div class="cm-welcome-code-row">
            <div class="cm-welcome-code" id="cm-welcome-code">CANNELLE22</div>
            <button class="cm-welcome-copy" id="cm-welcome-copy">Copier</button>
          </div>
          <div class="cm-welcome-timer-wrap">
            <div class="cm-welcome-timer-label">L’offre se termine dans</div>
            <div class="cm-welcome-timer" id="cm-promo-modal-timer">24:00:00</div>
          </div>
          <div class="cm-welcome-promo-actions">
            <button class="btn-primary cm-full" id="cm-welcome-promo-cta">Découvrir les offres</button>
            <button class="cm-welcome-dismiss" id="cm-welcome-promo-dismiss">Non merci, continuer sans réduction</button>
          </div>
        </div>
      </div>
    </div>
  `;

  let cmChosenKey = null;
  let cmChosenPayment = null; // 'nuggets' | 'carte'
  let cmChosenSlot = null;
  let cmPendingDetails = null;
  let cmReferenceFile = null;
  let cmReferenceUrl = '';
  let cmPromoApplied = false;
  let cmPromoFeedback = '';
  let cmSlotHoldInterval = null;

  const CM_ORDERS_KEY = 'cannelleOrders';
  const CM_PROMO_CODE = 'CANNELLE22';

  function cmReadOrders() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CM_ORDERS_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }
  function cmIsFirstOrder() { return cmReadOrders().length === 0; }
  function cmEuroPrice(product) { return cmPromoApplied ? product.priceEuros / 2 : product.priceEuros; }
  function cmNuggetPrice(product) { return cmPromoApplied ? Math.round(product.priceNuggets / 2) : product.priceNuggets; }
  function cmPriceHtml(original, current, suffix) {
    if (!cmPromoApplied) return `<span>${current}</span>`;
    return `<span class="cm-price-stack"><span class="cm-old-price">${original}</span><span class="cm-new-price">${current}</span></span>`;
  }

  // Petit utilitaire générique pour toutes les fenêtres modales (détail, choix du
  // paiement, confirmation Nuggets, carte, email, confirmation finale) : ouvrir,
  // fermer, fermer en cliquant à côté, fermer avec Échap.
  function cmOpenModal(el) { if (el) el.classList.add('active'); }
  function cmCloseModal(el) { if (el) el.classList.remove('active'); }
  function cmWireModalDismiss(overlay, closeBtnId) {
    const btn = document.getElementById(closeBtnId);
    if (btn) btn.addEventListener('click', () => { if (overlay.dataset.paymentPending !== 'true') cmCloseModal(overlay); });
    overlay.addEventListener('click', e => {
      if (e.target === overlay && overlay.dataset.paymentPending !== 'true') cmCloseModal(overlay);
    });
  }

  /* ---------- Écran 1 : choix du produit ---------- */

  const productGrid = document.getElementById('cm-product-grid');
  productGrid.innerHTML = Object.keys(CM_PRODUCTS).map(key => {
    const p = CM_PRODUCTS[key];
    return `
    <div class="cm-product-slot">
      ${p.popular ? `<span class="cm-popular-badge">${CM_STAR_SVG}Le plus populaire</span>` : ''}
      <div class="cm-product-card ${p.popular ? 'cm-popular' : ''}" data-cm-product="${key}" style="background-image:url('${CM_IMG_DIR}${p.img}')">
        <div class="cm-product-body">
          <div class="cm-product-title">${cmEscape(p.label)}</div>
        </div>
      </div>
    </div>`;
  }).join('');
  productGrid.querySelectorAll('[data-cm-product]').forEach(card => {
    card.addEventListener('click', () => cmOpenDetail(card.dataset.cmProduct));
  });

  /* ---------- Panneau de détail (avant même de choisir le mode de paiement) ---------- */

  const cmDetailOverlay = document.getElementById('cm-detail-overlay');

  function cmOpenDetail(key) {
    const p = CM_PRODUCTS[key];
    cmChosenKey = key;
    cmChosenPayment = null;
    cmClearSlotHold();
    cmChosenSlot = null;
    cmPendingDetails = null;
    cmPromoApplied = false;
    cmPromoFeedback = '';
    document.getElementById('cm-detail-img').style.backgroundImage = `url('${CM_IMG_DIR}${p.detailImg}')`;
    document.getElementById('cm-detail-title').textContent = p.label;
    document.getElementById('cm-detail-desc').textContent = p.longDesc;
    document.getElementById('cm-detail-delivery').textContent = p.delivery;
    document.getElementById('cm-detail-price').textContent = `${cmFmtEuros(p.priceEuros)} € | ${p.priceNuggets.toLocaleString('fr-FR')} Nuggets`;

    const legalEl = document.getElementById('cm-detail-legal');
    legalEl.textContent = CM_LEGAL_TEXT;
    legalEl.classList.remove('visible'); // toujours replié à l'ouverture, même si on l'avait déplié la fois d'avant
    document.getElementById('cm-detail-more').textContent = 'En savoir plus sur les conditions de vente';

    const continueBtn = document.getElementById('cm-detail-continue');
    continueBtn.textContent = key === 'talk' ? 'Choisir un créneau' : 'Personnaliser ma commande';
    continueBtn.onclick = () => {
      cmCloseModal(cmDetailOverlay);
      if (key === 'talk') cmOpenCalendar(key);
      else cmOpenDetails(p);
    };

    cmOpenModal(cmDetailOverlay);
    cmDetailOverlay.scrollTop = 0;
    setTimeout(() => {
      const descEl = document.getElementById('cm-detail-title');
      if (descEl && cmDetailOverlay.classList.contains('active')) {
        cmSmoothScrollTo(cmDetailOverlay, descEl, 1600);
      }
    }, 1000);
  }

  // Défilement animé "maison" avec une durée explicite (en ms) — le défilement natif
  // (scrollIntoView) impose sa propre vitesse, impossible à ralentir précisément.
  function cmSmoothScrollTo(container, targetEl, duration) {
    const startY = container.scrollTop;
    const targetY = startY + (targetEl.getBoundingClientRect().top - container.getBoundingClientRect().top);
    const distance = targetY - startY;
    const startTime = performance.now();
    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // ease-in-out
      container.scrollTop = startY + distance * eased;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  document.getElementById('cm-detail-more').addEventListener('click', () => {
    const legalEl = document.getElementById('cm-detail-legal');
    const btn = document.getElementById('cm-detail-more');
    const nowVisible = !legalEl.classList.contains('visible');
    legalEl.classList.toggle('visible', nowVisible);
    btn.textContent = nowVisible ? 'Voir moins' : 'En savoir plus sur les conditions de vente';
  });

  cmWireModalDismiss(cmDetailOverlay, 'cm-detail-close');

  /* ---------- Bandeau de promo (compte à rebours qui se relance en boucle) ---------- */

  const CM_PROMO_START_KEY = 'cannellePromoStartTs';
  const CM_PROMO_DURATION_MS = 24 * 60 * 60 * 1000; // 24h

  function cmStartPromoCountdown() {
    // Le point de départ est mémorisé une bonne fois pour toutes (premier appel
    // seulement) : un rechargement de page, ou un retour sur le site plus tard,
    // reprend le compte à rebours exactement là où il en était, au lieu de
    // repartir de 24h à chaque fois.
    let startTs;
    try {
      startTs = parseInt(localStorage.getItem(CM_PROMO_START_KEY), 10);
      if (!startTs || isNaN(startTs)) {
        startTs = Date.now();
        localStorage.setItem(CM_PROMO_START_KEY, String(startTs));
      }
    } catch (e) {
      startTs = Date.now(); // stockage indisponible : le chrono ne survivra pas à un rechargement
    }

    const endTs = startTs + CM_PROMO_DURATION_MS;
    if (Date.now() >= endTs) return; // déjà expiré (site resté fermé plus de 24h) : rien à afficher

    const banner = document.getElementById('cm-promo-bar');
    if (banner) banner.style.display = 'flex';
    const timerEls = [document.getElementById('cm-promo-timer'), document.getElementById('cm-promo-modal-timer')].filter(Boolean);
    if (!timerEls.length) return;

    let intervalId;
    function tick() {
      const remainingMs = endTs - Date.now();
      if (remainingMs <= 0) {
        // Le délai est écoulé : le chrono s'enlève, il ne reboucle plus jamais.
        clearInterval(intervalId);
        if (banner) banner.style.display = 'none';
        return;
      }
      const remaining = Math.floor(remainingMs / 1000);
      const h = String(Math.floor(remaining / 3600)).padStart(2, '0');
      const m = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
      const s = String(remaining % 60).padStart(2, '0');
      timerEls.forEach(el => { el.textContent = `${h}:${m}:${s}`; });
    }
    tick();
    intervalId = setInterval(() => { if (cmSection.classList.contains('active')) tick(); }, 1000);
  }
  // Le chrono ne se déclenche qu'une seule fois, jamais au rechargement de la page :
  // soit tout de suite (le message d'urgence a déjà été vu lors d'une visite
  // précédente, la bannière peut s'afficher direct), soit synchronisé avec
  // l'apparition du message d'urgence la toute première fois (voir plus bas).

  /* ---------- Offre de bienvenue après 10 secondes sur l'onglet ---------- */

  const cmWelcomePromoOverlay = document.getElementById('cm-welcome-promo-overlay');
  const CM_WELCOME_PROMO_SEEN_KEY = 'cannelleWelcomePromoSeen';
  let cmWelcomePromoShown = false;
  let cmWelcomePromoTimeout = null;

  try { cmWelcomePromoShown = localStorage.getItem(CM_WELCOME_PROMO_SEEN_KEY) === '1'; } catch (e) { /* stockage indisponible */ }
  if (cmWelcomePromoShown) cmStartPromoCountdown();

  function cmRememberWelcomePromo() {
    cmWelcomePromoShown = true;
    try { localStorage.setItem(CM_WELCOME_PROMO_SEEN_KEY, '1'); } catch (e) { /* stockage indisponible */ }
  }

  function cmSectionIsVisible() {
    const style = window.getComputedStyle(cmSection);
    return style.display !== 'none' && style.visibility !== 'hidden' && cmSection.getClientRects().length > 0;
  }

  function cmCheckWelcomePromo() {
    if (cmWelcomePromoShown) return;
    if (cmSectionIsVisible()) {
      if (!cmWelcomePromoTimeout) {
        cmWelcomePromoTimeout = window.setTimeout(() => {
          cmWelcomePromoTimeout = null;
          if (!cmWelcomePromoShown && cmSectionIsVisible()) {
            cmRememberWelcomePromo();
            cmOpenModal(cmWelcomePromoOverlay);
            cmStartPromoCountdown();
          }
        }, 10000);
      }
    } else if (cmWelcomePromoTimeout) {
      window.clearTimeout(cmWelcomePromoTimeout);
      cmWelcomePromoTimeout = null;
    }
  }

  // Les pages changent par classe : on ignore les changements de style (animations de la carte,
  // bulles, cadeaux…) qui déclenchaient un recalcul de style à chaque image. Une vérification par image au plus.
  let cmCheckPending = false;
  const cmVisibilityObserver = new MutationObserver(() => {
    if (cmWelcomePromoShown || cmCheckPending) return;
    cmCheckPending = true;
    requestAnimationFrame(() => { cmCheckPending = false; cmCheckWelcomePromo(); });
  });
  cmVisibilityObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  window.addEventListener('hashchange', cmCheckWelcomePromo);
  document.addEventListener('visibilitychange', cmCheckWelcomePromo);
  document.getElementById('cm-welcome-promo-close').addEventListener('click', () => cmCloseModal(cmWelcomePromoOverlay));
  document.getElementById('cm-welcome-promo-dismiss').addEventListener('click', () => cmCloseModal(cmWelcomePromoOverlay));
  document.getElementById('cm-welcome-promo-cta').addEventListener('click', () => {
    cmCloseModal(cmWelcomePromoOverlay);
    productGrid.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.getElementById('cm-welcome-copy').addEventListener('click', async () => {
    const btn = document.getElementById('cm-welcome-copy');
    const code = 'CANNELLE22';
    try {
      if (!navigator.clipboard || !window.isSecureContext) throw new Error('fallback');
      await navigator.clipboard.writeText(code);
    } catch (e) {
      const helper = document.createElement('textarea');
      helper.value = code;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      document.execCommand('copy');
      helper.remove();
    }
    btn.textContent = 'Copié ✓';
    window.setTimeout(() => { btn.textContent = 'Copier'; }, 1800);
  });
  cmWelcomePromoOverlay.addEventListener('click', e => { if (e.target === cmWelcomePromoOverlay) cmCloseModal(cmWelcomePromoOverlay); });
  cmCheckWelcomePromo();

  /* ---------- Vrai bord à bord, calculé (pas deviné) ---------- */
  /* Plutôt que de deviner une formule "calc(-50vw + 50%)" qui peut laisser un
     écart selon la structure exacte de la page (padding d'un ancêtre, barre de
     défilement, etc.), on mesure l'écart RÉEL entre l'élément et les bords de
     l'écran avec getBoundingClientRect(), et on applique des marges négatives
     qui compensent exactement cet écart — donc toujours pile au bord, quelle
     que soit la cause du décalage. */
  function cmFullBleed(el) {
    if (!el) return;
    function apply() {
      el.style.marginLeft = '0px';
      el.style.marginRight = '0px';
      const rect = el.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      el.style.marginLeft = (-rect.left) + 'px';
      el.style.marginRight = (-(vw - rect.right)) + 'px';
    }
    apply();
    window.addEventListener('resize', apply);
  }
  cmFullBleed(cmSection.querySelector('.cm-hero-panel'));
  cmFullBleed(document.getElementById('cm-reviews-banner'));

  /* ---------- Bannière d'avis (défilement en boucle, purement décoratif) ---------- */

  function cmStars(count) {
    let html = '';
    for (let i = 0; i < 5; i++) {
      html += `<span style="opacity:${i < count ? 1 : 0.28}">${CM_STAR_SVG}</span>`;
    }
    return html;
  }

  const cmAvgRating = (CM_REVIEWS.reduce((sum, r) => sum + r.rating, 0) / CM_REVIEWS.length).toFixed(1);
  const cmReviewCardsHtml = CM_REVIEWS.map(r => `
    <div class="cm-review-card">
      <div class="stars">${cmStars(r.rating)}</div>
      <div class="cm-review-name">${cmEscape(r.name)}</div>
      <div class="cm-review-text">${cmEscape(r.text)}</div>
    </div>`).join('');

  document.getElementById('cm-reviews-banner').innerHTML = `
    <div class="cm-reviews-title">Testé et approuvé</div>
    <div class="cm-reviews-score">
      <span class="stars">${cmStars(Math.round(cmAvgRating))}</span>
      <span class="cm-reviews-score-text">${cmAvgRating.replace('.', ',')}/5, ${CM_REVIEWS.length * 253} avis vérifiés</span>
    </div>
    <div class="cm-reviews-track-wrap">
      <div class="cm-reviews-track">${cmReviewCardsHtml}${cmReviewCardsHtml}</div>
    </div>
  `;

  /* ---------- Calendrier mensuel avant paiement pour parler à Cannelle ---------- */

  const cmCalendarOverlay = document.getElementById('cm-calendar-overlay');
  const cmCalendarToday = new Date();
  cmCalendarToday.setHours(0, 0, 0, 0);
  let cmCalendarCursor = new Date(cmCalendarToday.getFullYear(), cmCalendarToday.getMonth(), 1);
  let cmSelectedDay = null;

  function cmDateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  // Générateur déterministe : l'affichage paraît aléatoire, mais ne change pas
  // lorsque la personne ferme puis rouvre le même mois.
  function cmSlotHash(value) {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function cmMonthOffset(date) {
    return (date.getFullYear() - cmCalendarToday.getFullYear()) * 12 + date.getMonth() - cmCalendarToday.getMonth();
  }

  const cmAvailableDaysCache = new Map();
  function cmAvailableDaysForMonth(year, month) {
    const cacheKey = `${year}-${month}`;
    if (cmAvailableDaysCache.has(cacheKey)) return cmAvailableDaysCache.get(cacheKey);

    const offset = Math.max(0, Math.min(5, cmMonthOffset(new Date(year, month, 1))));
    // Peu de places le mois actuel, puis une progression claire et réaliste
    // à mesure que l'on réserve loin dans le temps.
    const ratios = [0.18, 0.30, 0.42, 0.54, 0.66, 0.78];
    const candidates = [];
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      if (date >= cmCalendarToday) candidates.push(date);
    }
    // Classement pseudo-aléatoire stable, afin que les disponibilités ne
    // changent pas à chaque ouverture du calendrier.
    candidates.sort((a, b) => cmSlotHash(`${cmDateKey(a)}-jour`) - cmSlotHash(`${cmDateKey(b)}-jour`));
    const availableCount = Math.max(1, Math.round(candidates.length * ratios[offset]));
    const available = new Set(candidates.slice(0, availableCount).map(cmDateKey));
    cmAvailableDaysCache.set(cacheKey, available);
    return available;
  }

  function cmDayState(date) {
    if (date < cmCalendarToday) return 'past';
    return cmAvailableDaysForMonth(date.getFullYear(), date.getMonth()).has(cmDateKey(date)) ? 'available' : 'taken';
  }

  function cmTimesForDate(date) {
    const allTimes = ['09:00', '10:00', '11:30', '13:30', '15:00', '16:30', '18:00', '19:30'];
    const seed = cmSlotHash(`${cmDateKey(date)}-heures`);
    const offset = Math.max(0, Math.min(5, cmMonthOffset(date)));
    // Le nombre d'horaires varie selon le jour. Les mois lointains peuvent
    // proposer davantage de choix, tout en gardant parfois un seul créneau.
    const maxCount = Math.min(allTimes.length, 3 + offset);
    const count = 1 + (seed % maxCount);
    return allTimes
      .slice()
      .sort((a, b) => cmSlotHash(`${cmDateKey(date)}-${a}`) - cmSlotHash(`${cmDateKey(date)}-${b}`))
      .slice(0, count)
      .sort((a, b) => a.localeCompare(b));
  }

  function cmClearSlotHold() {
    if (cmSlotHoldInterval) window.clearInterval(cmSlotHoldInterval);
    cmSlotHoldInterval = null;
    document.querySelectorAll('.cm-slot-hold').forEach(el => el.classList.remove('visible'));
  }

  function cmExpireSlot() {
    cmClearSlotHold();
    cmChosenSlot = null;
    cmSelectedDay = null;
    [document.getElementById('cm-summary-overlay'), cmPaymentOverlay, cmNuggetsConfirmOverlay, cmCardOverlay].forEach(cmCloseModal);
    cmCalendarCursor = new Date(cmCalendarToday.getFullYear(), cmCalendarToday.getMonth(), 1);
    document.getElementById('cm-time-panel').classList.remove('visible');
    document.getElementById('cm-calendar-continue').disabled = true;
    cmRenderCalendar();
    document.getElementById('cm-slot-expired').classList.add('visible');
    cmOpenModal(cmCalendarOverlay);
  }

  function cmStartSlotHold() {
    cmClearSlotHold();
    if (!cmChosenSlot || !cmChosenSlot.expiresAt) return;
    document.querySelectorAll('.cm-slot-hold').forEach(el => el.classList.add('visible'));
    function update() {
      const remaining = cmChosenSlot ? cmChosenSlot.expiresAt - Date.now() : 0;
      if (remaining <= 0) { cmExpireSlot(); return; }
      const totalSeconds = Math.ceil(remaining / 1000);
      const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
      const seconds = String(totalSeconds % 60).padStart(2, '0');
      document.querySelectorAll('[data-cm-hold-timer]').forEach(el => { el.textContent = `${minutes}:${seconds}`; });
    }
    update();
    cmSlotHoldInterval = window.setInterval(update, 1000);
  }

  function cmRenderTimeSlots(date) {
    const panel = document.getElementById('cm-time-panel');
    const title = document.getElementById('cm-time-title');
    const grid = document.getElementById('cm-time-grid');
    const formatted = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    title.textContent = `Horaires disponibles le ${formatted}`;
    grid.innerHTML = cmTimesForDate(date).map(time => `<button class="cm-time-btn" data-cm-time="${time}">${time}</button>`).join('');
    grid.querySelectorAll('[data-cm-time]').forEach(btn => {
      if (cmChosenSlot && cmChosenSlot.date === cmDateKey(date) && cmChosenSlot.time === btn.dataset.cmTime) {
        btn.classList.add('selected');
      }
      btn.addEventListener('click', () => {
        grid.querySelectorAll('.cm-time-btn').forEach(other => other.classList.remove('selected'));
        btn.classList.add('selected');
        cmChosenSlot = { date: cmDateKey(date), time: btn.dataset.cmTime, label: `${formatted} à ${btn.dataset.cmTime}`, expiresAt: Date.now() + 5 * 60 * 1000 };
        cmStartSlotHold();
        document.getElementById('cm-calendar-continue').disabled = false;
      });
    });
    panel.classList.add('visible');
  }

  function cmRenderCalendar() {
    const year = cmCalendarCursor.getFullYear();
    const month = cmCalendarCursor.getMonth();
    document.getElementById('cm-calendar-month').textContent = cmCalendarCursor.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push('<span class="cm-calendar-day empty"></span>');
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const state = cmDayState(date);
      const isSelected = cmSelectedDay && cmDateKey(cmSelectedDay) === cmDateKey(date);
      const label = state === 'available' ? 'Disponible' : state === 'taken' ? 'Pris' : 'Passé';
      const tag = state === 'available' ? 'button' : 'span';
      const data = state === 'available' ? ` data-cm-date="${cmDateKey(date)}"` : '';
      cells.push(`<${tag} class="cm-calendar-day ${state}${isSelected ? ' selected' : ''}"${data}><span class="cm-day-number">${day}</span><span class="cm-day-status">${label}</span></${tag}>`);
    }
    const grid = document.getElementById('cm-calendar-grid');
    grid.innerHTML = cells.join('');
    grid.querySelectorAll('[data-cm-date]').forEach(btn => {
      btn.addEventListener('click', () => {
        const parts = btn.dataset.cmDate.split('-').map(Number);
        cmSelectedDay = new Date(parts[0], parts[1] - 1, parts[2]);
        cmClearSlotHold();
        cmChosenSlot = null;
        document.getElementById('cm-slot-expired').classList.remove('visible');
        document.getElementById('cm-calendar-continue').disabled = true;
        cmRenderCalendar();
        cmRenderTimeSlots(cmSelectedDay);
        window.requestAnimationFrame(() => {
          document.getElementById('cm-time-panel').scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      });
    });
    const firstAllowed = new Date(cmCalendarToday.getFullYear(), cmCalendarToday.getMonth(), 1);
    const lastAllowed = new Date(cmCalendarToday.getFullYear(), cmCalendarToday.getMonth() + 5, 1);
    document.getElementById('cm-calendar-prev').disabled = cmCalendarCursor <= firstAllowed;
    document.getElementById('cm-calendar-next').disabled = cmCalendarCursor >= lastAllowed;
  }

  function cmOpenCalendar(key, preserveSelection) {
    cmChosenKey = key;
    if (!preserveSelection) {
      cmClearSlotHold();
      cmChosenSlot = null;
      cmSelectedDay = null;
      cmCalendarCursor = new Date(cmCalendarToday.getFullYear(), cmCalendarToday.getMonth(), 1);
      document.getElementById('cm-time-panel').classList.remove('visible');
      document.getElementById('cm-calendar-continue').disabled = true;
      document.getElementById('cm-slot-expired').classList.remove('visible');
    }
    cmRenderCalendar();
    if (preserveSelection && cmSelectedDay) {
      if (!cmChosenSlot || cmChosenSlot.expiresAt <= Date.now()) { cmExpireSlot(); return; }
      cmRenderTimeSlots(cmSelectedDay);
      document.getElementById('cm-calendar-continue').disabled = !cmChosenSlot;
      cmStartSlotHold();
    }
    cmOpenModal(cmCalendarOverlay);
  }

  document.getElementById('cm-calendar-prev').addEventListener('click', () => {
    cmCalendarCursor = new Date(cmCalendarCursor.getFullYear(), cmCalendarCursor.getMonth() - 1, 1);
    cmSelectedDay = null;
    cmClearSlotHold();
    cmChosenSlot = null;
    document.getElementById('cm-time-panel').classList.remove('visible');
    document.getElementById('cm-calendar-continue').disabled = true;
    cmRenderCalendar();
  });
  document.getElementById('cm-calendar-next').addEventListener('click', () => {
    cmCalendarCursor = new Date(cmCalendarCursor.getFullYear(), cmCalendarCursor.getMonth() + 1, 1);
    cmSelectedDay = null;
    cmClearSlotHold();
    cmChosenSlot = null;
    document.getElementById('cm-time-panel').classList.remove('visible');
    document.getElementById('cm-calendar-continue').disabled = true;
    cmRenderCalendar();
  });
  document.getElementById('cm-calendar-continue').addEventListener('click', () => {
    if (!cmChosenSlot) return;
    cmCloseModal(cmCalendarOverlay);
    cmOpenSummary();
  });
  cmWireModalDismiss(cmCalendarOverlay, 'cm-calendar-close');
  document.getElementById('cm-calendar-back').addEventListener('click', () => {
    cmCloseModal(cmCalendarOverlay);
    cmOpenDetail('talk');
  });

  /* ---------- Récapitulatif et aperçu avant paiement ---------- */

  const cmSummaryOverlay = document.getElementById('cm-summary-overlay');

  function cmOpenSummary() {
    const p = CM_PRODUCTS[cmChosenKey];
    if (!p) return;
    if (cmChosenKey === 'talk' && (!cmChosenSlot || cmChosenSlot.expiresAt <= Date.now())) {
      cmExpireSlot();
      return;
    }
    const rows = [
      `<div class="cm-summary-row"><div class="cm-summary-label">Offre</div><div class="cm-summary-value">${cmEscape(p.label)}</div></div>`
    ];
    if (cmChosenKey === 'talk') {
      rows.push(`<div class="cm-summary-row"><div class="cm-summary-label">Créneau</div><div class="cm-summary-value">${cmEscape(cmChosenSlot.label)}</div></div>`);
    } else if (cmPendingDetails) {
      rows.push(`<div class="cm-summary-row"><div class="cm-summary-label">Email</div><div class="cm-summary-value">${cmEscape(cmPendingDetails.email)}</div></div>`);
      rows.push(`<div class="cm-summary-row"><div class="cm-summary-label">Ta demande</div><div class="cm-summary-value cm-summary-message">${cmEscape(cmPendingDetails.message)}</div></div>`);
      if (cmPendingDetails.referenceName) {
        rows.push(`<div class="cm-summary-row"><div class="cm-summary-label">Référence</div><div class="cm-summary-value cm-summary-reference visible">${cmReferenceUrl ? `<img src="${cmEscape(cmReferenceUrl)}" alt="">` : ''}<span>${cmEscape(cmPendingDetails.referenceName)}</span></div></div>`);
      }
    }
    const summaryEuro = cmEuroPrice(p);
    const summaryNuggets = cmNuggetPrice(p);
    const summaryPrice = cmPromoApplied
      ? `<span class="cm-old-price">${cmFmtEuros(p.priceEuros)} €</span> <span class="cm-new-price">${cmFmtEuros(summaryEuro)} €</span><br><span class="cm-old-price">${p.priceNuggets.toLocaleString('fr-FR')} Nuggets</span> <span class="cm-new-price">${summaryNuggets.toLocaleString('fr-FR')} Nuggets</span>`
      : `${cmFmtEuros(summaryEuro)} €<br>${summaryNuggets.toLocaleString('fr-FR')} Nuggets`;
    rows.push(`<div class="cm-summary-row"><div class="cm-summary-label">Prix au choix</div><div class="cm-summary-value">${summaryPrice}</div></div>`);
    document.getElementById('cm-summary-card').innerHTML = rows.join('');
    document.getElementById('cm-summary-hold').classList.toggle('visible', cmChosenKey === 'talk');
    if (cmChosenKey === 'talk') cmStartSlotHold();
    cmOpenModal(cmSummaryOverlay);
  }

  document.getElementById('cm-summary-back').addEventListener('click', () => {
    cmCloseModal(cmSummaryOverlay);
    if (cmChosenKey === 'talk') cmOpenCalendar('talk', true);
    else cmOpenDetails(CM_PRODUCTS[cmChosenKey], true);
  });
  document.getElementById('cm-summary-continue').addEventListener('click', () => {
    if (cmChosenKey === 'talk' && (!cmChosenSlot || cmChosenSlot.expiresAt <= Date.now())) { cmExpireSlot(); return; }
    cmCloseModal(cmSummaryOverlay);
    cmOpenPaymentChoice(cmChosenKey);
  });
  cmWireModalDismiss(cmSummaryOverlay, 'cm-summary-close');

  /* ---------- Choix du mode de paiement ---------- */

  const cmPaymentOverlay = document.getElementById('cm-payment-overlay');

  function cmOpenPaymentChoice(key) {
    cmChosenKey = key;
    const p = CM_PRODUCTS[key];
    if (key === 'talk' && (!cmChosenSlot || cmChosenSlot.expiresAt <= Date.now())) { cmExpireSlot(); return; }
    document.getElementById('cm-payment-title').textContent = p.label;
    const nuggets = window.cannelleGetNuggets ? window.cannelleGetNuggets() : 0;
    const euroPrice = cmEuroPrice(p);
    const nuggetPrice = cmNuggetPrice(p);
    const canAfford = nuggets >= nuggetPrice;
    const feedbackClass = cmPromoFeedback ? (cmPromoApplied ? 'success' : 'error') : '';

    document.getElementById('cm-pay-grid').innerHTML = `
      ${key === 'talk' ? '<div class="cm-slot-hold visible">Créneau réservé pendant <strong data-cm-hold-timer>05:00</strong></div>' : ''}
      <div class="cm-promo-entry">
        <div class="cm-promo-entry-label">Code de réduction</div>
        <div class="cm-promo-entry-row">
          <input id="cm-checkout-promo" value="${cmPromoApplied ? CM_PROMO_CODE : ''}" placeholder="Saisis ton code" ${cmPromoApplied ? 'disabled' : ''}>
          <button id="cm-apply-promo" ${cmPromoApplied ? 'disabled' : ''}>${cmPromoApplied ? 'Appliqué' : 'Appliquer'}</button>
        </div>
        <div class="cm-promo-feedback ${feedbackClass}" id="cm-promo-feedback">${cmEscape(cmPromoFeedback)}</div>
      </div>
      <button class="cm-pay-btn cm-pay-btn-primary" id="cm-pay-carte">
        <span>Payer en euros<span class="cm-pay-sub">Par carte, paiement fictif, comme en Boutique</span></span>
        ${cmPriceHtml(`${cmFmtEuros(p.priceEuros)} €`, `${cmFmtEuros(euroPrice)} €`)}
      </button>
      <div class="cm-pay-separator"><span>OU</span></div>
      <button class="cm-pay-btn" id="cm-pay-nuggets" ${canAfford ? '' : 'disabled'}>
        <span>Payer en Nuggets<span class="cm-pay-sub">Solde actuel : ${nuggets.toLocaleString('fr-FR')}</span></span>
        ${cmPriceHtml(`${p.priceNuggets.toLocaleString('fr-FR')} Nuggets`, `${nuggetPrice.toLocaleString('fr-FR')} Nuggets`)}
      </button>
      ${canAfford ? '' : `<div class="cm-insufficient">Il te manque ${(nuggetPrice - nuggets).toLocaleString('fr-FR')} Nuggets. Gagne-en en faisant le <a data-cm-goto="quiz">Quiz</a>, en signant une <a data-cm-goto="petition">Pétition</a> ou en lisant l'<a data-cm-goto="blog">Actualité</a>.</div>`}
    `;

    const promoInput = document.getElementById('cm-checkout-promo');
    const applyPromo = () => {
      const entered = promoInput.value.trim().toUpperCase();
      if (entered !== CM_PROMO_CODE) {
        cmPromoApplied = false;
        cmPromoFeedback = 'Ce code n’est pas reconnu.';
      } else if (!cmIsFirstOrder()) {
        cmPromoApplied = false;
        cmPromoFeedback = 'Ce code est réservé à la première commande.';
      } else {
        cmPromoApplied = true;
        cmPromoFeedback = 'Code appliqué : −50 % sur cette commande.';
      }
      cmOpenPaymentChoice(key);
    };
    document.getElementById('cm-apply-promo').addEventListener('click', applyPromo);
    promoInput.addEventListener('keydown', e => { if (e.key === 'Enter') applyPromo(); });

    const nuggetsBtn = document.getElementById('cm-pay-nuggets');
    if (nuggetsBtn && canAfford) {
      nuggetsBtn.addEventListener('click', () => {
        cmCloseModal(cmPaymentOverlay);
        cmOpenNuggetsConfirm(key);
      });
    }
    document.getElementById('cm-pay-carte').addEventListener('click', () => {
      cmChosenPayment = 'carte';
      cmCloseModal(cmPaymentOverlay);
      cmOpenCardForm(key);
    });
    document.querySelectorAll('[data-cm-goto]').forEach(link => {
      link.addEventListener('click', () => {
        cmCloseModal(cmPaymentOverlay);
        if (typeof navigateTo === 'function') navigateTo(link.dataset.cmGoto);
      });
    });

    if (key === 'talk') cmStartSlotHold();

    cmOpenModal(cmPaymentOverlay);
  }
  cmWireModalDismiss(cmPaymentOverlay, 'cm-payment-close');
  document.getElementById('cm-payment-back').addEventListener('click', () => {
    cmCloseModal(cmPaymentOverlay);
    cmOpenSummary();
  });

  /* ---------- Confirmation avant de dépenser des Nuggets ---------- */

  const cmNuggetsConfirmOverlay = document.getElementById('cm-nuggets-confirm-overlay');

  function cmOpenNuggetsConfirm(key) {
    const p = CM_PRODUCTS[key];
    const nuggetPrice = cmNuggetPrice(p);
    document.getElementById('cm-nuggets-confirm-text').textContent =
      `Confirmes-tu vouloir utiliser ${nuggetPrice.toLocaleString('fr-FR')} Nuggets pour « ${p.label} » ? Cette action est définitive.`;
    document.getElementById('cm-nuggets-confirm-btn').onclick = () => {
      const confirmBtn = document.getElementById('cm-nuggets-confirm-btn');
      const cancelBtn = document.getElementById('cm-nuggets-cancel');
      const closeBtn = document.getElementById('cm-nuggets-confirm-close');
      const backBtn = document.getElementById('cm-nuggets-back');
      cmNuggetsConfirmOverlay.dataset.paymentPending = 'true';
      confirmBtn.disabled = true;
      cancelBtn.disabled = true;
      closeBtn.disabled = true;
      backBtn.disabled = true;
      confirmBtn.innerHTML = `<span class="cm-spinner"></span> Paiement en cours…`;
      window.setTimeout(() => {
        delete cmNuggetsConfirmOverlay.dataset.paymentPending;
        confirmBtn.disabled = false;
        cancelBtn.disabled = false;
        closeBtn.disabled = false;
        backBtn.disabled = false;
        confirmBtn.textContent = 'Confirmer';
        cmCloseModal(cmNuggetsConfirmOverlay);
        cmPayWithNuggets(p);
      }, 1800);
    };
    document.getElementById('cm-nuggets-cancel').onclick = () => {
      cmCloseModal(cmNuggetsConfirmOverlay);
      cmOpenPaymentChoice(key); // retour au choix du mode de paiement
    };
    cmOpenModal(cmNuggetsConfirmOverlay);
  }
  cmWireModalDismiss(cmNuggetsConfirmOverlay, 'cm-nuggets-confirm-close');
  document.getElementById('cm-nuggets-back').addEventListener('click', () => {
    cmCloseModal(cmNuggetsConfirmOverlay);
    cmOpenPaymentChoice(cmChosenKey);
  });

  function cmPayWithNuggets(product) {
    const ok = window.cannelleSpendNuggets ? window.cannelleSpendNuggets(cmNuggetPrice(product)) : true;
    if (!ok) { cmOpenPaymentChoice(cmChosenKey); return; } // solde changé entre-temps : on réaffiche à jour
    cmChosenPayment = 'nuggets';
    if (product.skipDetails) cmShowTalkResult(product);
    else if (cmPendingDetails) cmShowConfirm(cmPendingDetails.email, cmPendingDetails.message);
  }

  /* ---------- Formulaire carte (simulation validée après vérification) ---------- */

  const cmCardOverlay = document.getElementById('cm-card-overlay');
  const cmCardBox = document.getElementById('cm-card-box');
  // Le clic "à côté pour fermer" est branché une seule fois ici (l'overlay lui-même
  // ne change jamais) — seul le bouton "✕" doit être rebranché à chaque ouverture,
  // puisque son contenu est régénéré à chaque fois.
  cmCardOverlay.addEventListener('click', e => {
    if (e.target === cmCardOverlay && cmCardOverlay.dataset.paymentPending !== 'true') cmCloseModal(cmCardOverlay);
  });

  function cmOpenCardForm(key) {
    const p = CM_PRODUCTS[key];
    const euroPrice = cmEuroPrice(p);
    cmCardBox.innerHTML = `
      <button class="cm-modal-close" id="cm-card-close" aria-label="Fermer">✕</button>
      <button class="cm-back-link" id="cm-card-back">← Changer de mode de paiement</button>
      ${cmProgressMarkup(3)}
      <p class="cm-modal-title">Payer par carte, ${cmFmtEuros(euroPrice)} €</p>
      ${key === 'talk' ? '<div class="cm-slot-hold visible">Créneau réservé pendant <strong data-cm-hold-timer>05:00</strong></div>' : ''}
      <div class="cm-field"><label>Titulaire de la carte</label><input id="cm-f-titulaire" autocomplete="cc-name" placeholder="Comme indiqué sur la carte"><div class="cm-field-error" id="cm-err-titulaire"></div></div>
      <div class="cm-field"><label>Numéro de carte</label><input id="cm-f-carte" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456" maxlength="19"><div class="cm-field-error" id="cm-err-carte"></div></div>
      <div class="cm-row2">
        <div class="cm-field"><label>Expiration</label><input id="cm-f-exp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/AA" maxlength="5"><div class="cm-field-error" id="cm-err-exp"></div></div>
        <div class="cm-field"><label>CVC</label><input id="cm-f-cvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4"><div class="cm-field-error" id="cm-err-cvc"></div></div>
      </div>
      <button class="btn-primary cm-full" id="cm-pay-submit">Payer ${cmFmtEuros(euroPrice)} €</button>
    `;
    document.getElementById('cm-card-close').addEventListener('click', () => cmCloseModal(cmCardOverlay));
    document.getElementById('cm-card-back').addEventListener('click', () => {
      cmCloseModal(cmCardOverlay);
      cmOpenPaymentChoice(key);
    });
    if (key === 'talk') cmStartSlotHold();

    ['titulaire', 'carte', 'exp', 'cvc'].forEach(field => {
      document.getElementById(`cm-f-${field}`).addEventListener('input', () => {
        document.getElementById(`cm-f-${field}`).closest('.cm-field').classList.remove('error');
        document.getElementById(`cm-err-${field}`).textContent = '';
      });
    });

    function cmValidateCardForm() {
      const titulaire = document.getElementById('cm-f-titulaire').value.trim();
      const carteDigits = document.getElementById('cm-f-carte').value.replace(/\s+/g, '');
      const exp = document.getElementById('cm-f-exp').value.trim();
      const cvc = document.getElementById('cm-f-cvc').value.trim();
      const errors = {};

      if (!titulaire) errors.titulaire = "Merci d'indiquer le nom du titulaire.";
      else if (!/^[a-zA-ZÀ-ÿ' -]+$/.test(titulaire)) errors.titulaire = 'Ce champ ne doit contenir que des lettres.';

      if (!carteDigits) errors.carte = 'Merci d\u2019indiquer le numéro de carte.';
      else if (!/^\d+$/.test(carteDigits)) errors.carte = 'Le numéro de carte ne doit contenir que des chiffres.';
      else if (carteDigits.length < 13 || carteDigits.length > 19) errors.carte = 'Le numéro de carte doit comporter entre 13 et 19 chiffres.';

      if (!exp) errors.exp = "Merci d'indiquer la date d'expiration.";
      else if (!/^\d{2}\/\d{2}$/.test(exp)) errors.exp = 'Format attendu : MM/AA.';
      else if (Number(exp.slice(0, 2)) < 1 || Number(exp.slice(0, 2)) > 12) errors.exp = 'Mois invalide.';

      if (!cvc) errors.cvc = 'Merci d\u2019indiquer le CVC.';
      else if (!/^\d{3,4}$/.test(cvc)) errors.cvc = 'Le CVC doit comporter 3 ou 4 chiffres.';

      return errors;
    }

    document.getElementById('cm-pay-submit').addEventListener('click', () => {
      const errors = cmValidateCardForm();
      ['titulaire', 'carte', 'exp', 'cvc'].forEach(field => {
        const wrap = document.getElementById(`cm-f-${field}`).closest('.cm-field');
        const errEl = document.getElementById(`cm-err-${field}`);
        if (errors[field]) { wrap.classList.add('error'); errEl.textContent = errors[field]; }
        else { wrap.classList.remove('error'); errEl.textContent = ''; }
      });
      if (Object.keys(errors).length > 0) return;

      const btn = document.getElementById('cm-pay-submit');
      cmCardOverlay.dataset.paymentPending = 'true';
      btn.disabled = true;
      document.getElementById('cm-card-close').disabled = true;
      document.getElementById('cm-card-back').disabled = true;
      btn.innerHTML = `<span class="cm-spinner"></span> Paiement en cours…`;
      window.setTimeout(() => {
        delete cmCardOverlay.dataset.paymentPending;
        cmChosenPayment = 'carte';
        cmCloseModal(cmCardOverlay);
        if (p.skipDetails) cmShowTalkResult(p);
        else if (cmPendingDetails) cmShowConfirm(cmPendingDetails.email, cmPendingDetails.message);
      }, 1800);
    });

    cmOpenModal(cmCardOverlay);
  }

  /* ---------- Chute comique pour "Parler à Cannelle en direct" ---------- */

  function cmShowTalkResult(product) {
    const payLabel = cmChosenPayment === 'nuggets'
      ? `${cmNuggetPrice(product).toLocaleString('fr-FR')} Nuggets`
      : `${cmFmtEuros(cmEuroPrice(product))} € par carte`;
    const order = cmSaveOrder(product, payLabel, '(aucun, pas de suivi par email pour ce produit)', '', cmChosenSlot);
    cmClearSlotHold();
    document.getElementById('cm-confirm-text').textContent = `Commande ${order.id} confirmée. Ton rendez-vous avec Cannelle est réservé pour le ${cmChosenSlot ? cmChosenSlot.label : 'créneau sélectionné'}.`;
    cmOpenModal(document.getElementById('cm-confirm-overlay'));
  }

  /* ---------- Écran détails (email + message) ---------- */

  const cmDetailsOverlay = document.getElementById('cm-details-overlay');
  cmWireModalDismiss(cmDetailsOverlay, 'cm-details-close');
  const cmReferenceInput = document.getElementById('cm-f-reference');

  function cmClearReference() {
    if (cmReferenceUrl) URL.revokeObjectURL(cmReferenceUrl);
    cmReferenceFile = null;
    cmReferenceUrl = '';
    cmReferenceInput.value = '';
    document.getElementById('cm-reference-preview').classList.remove('visible');
    document.getElementById('cm-reference-thumb').removeAttribute('src');
    document.getElementById('cm-reference-name').textContent = '';
    document.getElementById('cm-err-reference').textContent = '';
  }

  function cmShowReferencePreview() {
    const preview = document.getElementById('cm-reference-preview');
    if (!cmReferenceFile || !cmReferenceUrl) { preview.classList.remove('visible'); return; }
    document.getElementById('cm-reference-thumb').src = cmReferenceUrl;
    document.getElementById('cm-reference-name').textContent = cmReferenceFile.name;
    preview.classList.add('visible');
  }

  cmReferenceInput.addEventListener('change', () => {
    const file = cmReferenceInput.files && cmReferenceInput.files[0];
    const error = document.getElementById('cm-err-reference');
    if (!file) { cmClearReference(); return; }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      cmClearReference();
      error.textContent = 'Choisis une image PNG, JPG ou WEBP.';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      cmClearReference();
      error.textContent = 'L’image ne doit pas dépasser 5 Mo.';
      return;
    }
    if (cmReferenceUrl) URL.revokeObjectURL(cmReferenceUrl);
    cmReferenceFile = file;
    cmReferenceUrl = URL.createObjectURL(file);
    error.textContent = '';
    cmShowReferencePreview();
  });
  document.getElementById('cm-reference-remove').addEventListener('click', cmClearReference);
  document.getElementById('cm-f-email').addEventListener('input', () => {
    document.getElementById('cm-f-email').closest('.cm-field').classList.remove('error');
    document.getElementById('cm-err-email').textContent = '';
  });
  document.getElementById('cm-f-message').addEventListener('input', () => {
    document.getElementById('cm-f-message').closest('.cm-field').classList.remove('error');
    document.getElementById('cm-err-message').textContent = '';
  });

  function cmOpenDetails(product, preserveValues) {
    const label = document.getElementById('cm-message-label');
    const textarea = document.getElementById('cm-f-message');
    const email = document.getElementById('cm-f-email');
    const emailError = document.getElementById('cm-err-email');
    const error = document.getElementById('cm-err-message');
    if (cmChosenKey === 'photo') {
      label.textContent = 'Quelle photo de Cannelle souhaites-tu ?';
      textarea.placeholder = 'Décris la pose, le décor, l’ambiance et tous les détails que tu souhaites.';
    } else {
      label.textContent = 'Quelle vidéo de Cannelle souhaites-tu ?';
      textarea.placeholder = 'Indique le message, la scène, le prénom à prononcer et tous les détails souhaités.';
    }
    textarea.value = preserveValues && cmPendingDetails ? cmPendingDetails.message : '';
    email.value = preserveValues && cmPendingDetails ? cmPendingDetails.email : '';
    if (!preserveValues) cmClearReference();
    else cmShowReferencePreview();
    emailError.textContent = '';
    email.closest('.cm-field').classList.remove('error');
    error.textContent = '';
    textarea.closest('.cm-field').classList.remove('error');
    cmOpenModal(cmDetailsOverlay);
  }

  document.getElementById('cm-details-back').addEventListener('click', () => {
    cmCloseModal(cmDetailsOverlay);
    cmOpenDetail(cmChosenKey);
  });

  document.getElementById('cm-details-submit').addEventListener('click', () => {
    const email = document.getElementById('cm-f-email').value.trim();
    const message = document.getElementById('cm-f-message').value.trim();
    const emailField = document.getElementById('cm-f-email').closest('.cm-field');
    const messageField = document.getElementById('cm-f-message').closest('.cm-field');
    const emailError = document.getElementById('cm-err-email');
    const messageError = document.getElementById('cm-err-message');
    let hasError = false;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      emailField.classList.add('error');
      emailError.textContent = 'Indique une adresse email valide, par exemple nom@domaine.fr.';
      hasError = true;
    } else {
      emailField.classList.remove('error');
      emailError.textContent = '';
    }

    if (!message) {
      messageField.classList.add('error');
      messageError.textContent = cmChosenKey === 'photo'
        ? 'Décris obligatoirement la photo de Cannelle que tu souhaites.'
        : 'Décris obligatoirement la vidéo de Cannelle que tu souhaites.';
      hasError = true;
    } else {
      messageField.classList.remove('error');
      messageError.textContent = '';
    }
    if (hasError) return;
    cmPendingDetails = {
      email,
      message,
      referenceName: cmReferenceFile ? cmReferenceFile.name : '',
      referenceType: cmReferenceFile ? cmReferenceFile.type : '',
      referenceSize: cmReferenceFile ? cmReferenceFile.size : 0
    };
    cmCloseModal(cmDetailsOverlay);
    cmOpenSummary();
  });

  /* ---------- Confirmation et historique local ---------- */

  function cmCreateOrderId() {
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const random = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0');
    return `CAN-${stamp}-${random}`;
  }

  function cmSaveOrder(product, payLabel, email, message, slot) {
    const orders = cmReadOrders();
    const order = {
      id: cmCreateOrderId(), label: product.label, payLabel, email,
      message: message || '', referenceName: cmPendingDetails ? cmPendingDetails.referenceName : '',
      slot: slot || null, promoCode: cmPromoApplied ? CM_PROMO_CODE : '',
      status: 'Commande enregistrée', date: new Date().toISOString()
    };
    orders.push(order);
    try { localStorage.setItem(CM_ORDERS_KEY, JSON.stringify(orders)); } catch (e) { /* silencieux */ }
    // Point de raccordement facultatif pour un futur serveur de notifications.
    // Le serveur pourra envoyer au créateur un email sans exposer de clé secrète ici.
    if (typeof window.cannelleNotifyOrder === 'function') {
      Promise.resolve(window.cannelleNotifyOrder({ ...order })).catch(() => {});
    }
    cmRenderOrderHistory();
    return order;
  }

  function cmRenderOrderHistory() {
    const container = document.getElementById('cm-order-history');
    if (!container) return; // section retirée de la page
    const orders = cmReadOrders().slice().reverse();
    container.innerHTML = `<div class="cm-order-history-title">Mes commandes</div>`;
    if (!orders.length) {
      container.innerHTML += '<div class="cm-order-history-empty">Aucune commande enregistrée pour le moment.</div>';
      return;
    }
    container.innerHTML += `<div class="cm-order-history-list">${orders.map(order => {
      const date = new Date(order.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
      const details = [date, order.payLabel, order.slot && order.slot.label, order.promoCode && `Code ${order.promoCode}`, order.referenceName && `Référence : ${order.referenceName}`].filter(Boolean).join(' · ');
      return `<article class="cm-order-history-card"><div class="cm-order-history-name">${cmEscape(order.label)}</div><div class="cm-order-history-id">${cmEscape(order.id || 'Commande')}</div><div class="cm-order-history-meta">${cmEscape(details)}<br>${cmEscape(order.status || 'Commande enregistrée')}</div></article>`;
    }).join('')}</div>`;
  }

  function cmShowConfirm(email, message) {
    const p = CM_PRODUCTS[cmChosenKey];
    const payLabel = cmChosenPayment === 'nuggets' ? `${cmNuggetPrice(p).toLocaleString('fr-FR')} Nuggets` : `${cmFmtEuros(cmEuroPrice(p))} € par carte`;

    const order = cmSaveOrder(p, payLabel, email, message, null);

    document.getElementById('cm-confirm-text').textContent =
      `Commande ${order.id} enregistrée. ${p.label}, payée en ${payLabel}. Réponse envoyée à ${email} d'ici quelques jours.`;

    cmOpenModal(document.getElementById('cm-confirm-overlay'));
  }
  document.getElementById('cm-confirm-ok').addEventListener('click', () => {
    cmCloseModal(document.getElementById('cm-confirm-overlay'));
    if (typeof navigateTo === 'function') navigateTo('accueil');
  });
  cmRenderOrderHistory();

  // Échap ferme la fenêtre modale actuellement ouverte, quelle qu'elle soit.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    cmSection.querySelectorAll('.cm-detail-overlay.active, .cm-modal-overlay.active').forEach(cmCloseModal);
  });

})();


/* ============================================================
   NOTIFICATIONS DE COMMANDE PAR EMAIL (Web3Forms)
   Définit window.cannelleNotifyOrder, déjà appelé par commande.js
   (Personnalisation) et boutique.js (Boutique) à chaque commande.
   - Envoi immédiat si internet est disponible.
   - Sinon : file d'attente dans le navigateur, renvoyée au prochain
     chargement du site, au retour de la connexion, et toutes les
     5 minutes tant qu'il reste quelque chose à envoyer.
   - Rien n'est jamais affiché à la visiteuse : c'est invisible.
   ============================================================ */
(function () {
  'use strict';

  // Clé Web3Forms de Louis (formulaire « Commandes Cannelle World »).
  // Les emails arrivent sur l'adresse liée à cette clé.
  const NT_ACCESS_KEY = 'a27325ed-a750-4768-a163-a8ea1a39b7bc';
  const NT_ENDPOINT = 'https://api.web3forms.com/submit';
  const NT_QUEUE_KEY = 'cannelleOrderEmailQueue';
  const NT_MAX_QUEUE = 50;          // garde-fou : jamais plus de 50 emails en attente
  const NT_MAX_ATTEMPTS = 30;       // au-delà, l'email est abandonné (clé invalide, etc.)
  const NT_RETRY_MS = 5 * 60 * 1000;

  let ntBusy = false;

  function ntRead() {
    try {
      const q = JSON.parse(localStorage.getItem(NT_QUEUE_KEY) || '[]');
      return Array.isArray(q) ? q : [];
    } catch (e) { return []; }
  }
  function ntWrite(q) {
    try {
      if (q.length) localStorage.setItem(NT_QUEUE_KEY, JSON.stringify(q.slice(-NT_MAX_QUEUE)));
      else localStorage.removeItem(NT_QUEUE_KEY);
    } catch (e) { /* stockage indisponible : on tentera quand même l'envoi direct */ }
  }
  function ntPseudo() {
    try { return (JSON.parse(localStorage.getItem('cannelleAccount') || '{}').pseudo) || ''; }
    catch (e) { return ''; }
  }
  function ntDate(iso) {
    const d = new Date(iso || Date.now());
    if (isNaN(d.getTime())) return '';
    try { return d.toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' }); }
    catch (e) { return d.toString(); }
  }

  // Transforme une commande (Personnalisation ou Boutique) en email lisible.
  function ntBuild(order) {
    const pseudo = ntPseudo();
    const isShop = order.kind === 'boutique';
    const f = {};
    if (isShop) {
      const c = order.customer || {};
      const items = (order.items || []).map(it =>
        `- ${it.qty} × ${it.nom}${it.marque ? ' (' + it.marque + ')' : ''}${it.taille ? ', taille ' + it.taille : ''}`).join('\n');
      f['Type'] = 'Achat dans la Boutique';
      f['Commande'] = order.label || ('#' + (order.number || order.id));
      f['Articles'] = items || '(aucun article)';
      f['Payé'] = order.payLabel || '';
      f['Email saisi'] = order.email || c.email || '';
      f['Adresse saisie'] = [[c.prenom, c.nom].filter(Boolean).join(' '), c.adresse, c.apt, [c.cp, c.ville].filter(Boolean).join(' '), c.pays].filter(Boolean).join('\n');
      if (order.note) f['Note de commande'] = order.note;
    } else {
      f['Type'] = 'Personnalisation';
      f['Produit'] = order.label || '';
      f['Payé'] = order.payLabel || '';
      f['Email saisi'] = order.email || '';
      f['Ce qu\'elle veut'] = order.message || '(pas de description)';
      if (order.referenceName) f['Image de référence jointe'] = order.referenceName + ' (le fichier lui-même reste sur son PC)';
      if (order.slot) f['Créneau choisi'] = typeof order.slot === 'string' ? order.slot : JSON.stringify(order.slot);
    }
    if (order.promoCode) f['Code promo'] = order.promoCode;
    f['Numéro de commande'] = order.id || '';
    f['Date'] = ntDate(order.date);
    if (pseudo) f['Pseudo sur le site'] = pseudo;

    const what = isShop ? 'achat en Boutique' : (order.label || 'commande');
    return {
      access_key: NT_ACCESS_KEY,
      subject: `Cannelle World : nouvelle commande, ${what}${pseudo ? ' (' + pseudo + ')' : ''}`,
      from_name: 'Cannelle World',
      ...f
    };
  }

  async function ntSend(payload) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
    try {
      const res = await fetch(NT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      });
      let data = null;
      try { data = await res.json(); } catch (e) { /* réponse non JSON */ }
      if (res.ok && (!data || data.success !== false)) return 'ok';
      // 4xx = refus définitif (clé invalide, contenu refusé) ; 5xx = on réessaiera.
      return res.status >= 400 && res.status < 500 && res.status !== 429 ? 'rejected' : 'retry';
    } catch (e) {
      return 'retry'; // pas de connexion, délai dépassé…
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function ntFlush() {
    if (ntBusy) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    ntBusy = true;
    try {
      let queue = ntRead();
      while (queue.length) {
        const entry = queue[0];
        const result = await ntSend(entry.payload);
        queue = ntRead(); // relire : une autre commande a pu s'ajouter pendant l'envoi
        const idx = queue.findIndex(e => e.uid === entry.uid);
        if (result === 'ok' || result === 'rejected') {
          if (idx >= 0) queue.splice(idx, 1);
          ntWrite(queue);
          if (result === 'rejected') console.warn('[Cannelle World] Email de commande refusé par Web3Forms (clé à vérifier).');
          continue;
        }
        if (idx >= 0) {
          queue[idx].attempts = (queue[idx].attempts || 0) + 1;
          if (queue[idx].attempts >= NT_MAX_ATTEMPTS) queue.splice(idx, 1);
          ntWrite(queue);
        }
        break; // pas de connexion : on s'arrête, on réessaiera plus tard
      }
    } finally {
      ntBusy = false;
    }
  }

  window.cannelleNotifyOrder = function (order) {
    if (!order || typeof order !== 'object') return Promise.resolve();
    const queue = ntRead();
    queue.push({ uid: (order.id || 'cmd') + '-' + Date.now().toString(36), payload: ntBuild(order), attempts: 0 });
    ntWrite(queue);
    return ntFlush();
  };

  // Petits mots écrits sur la carte (bouteille à la mer, Death Note) : gardés dans un carnet
  // que Louis retrouve en mode créateur, et envoyés sur son mail par la même file d'attente.
  const NT_NOTES_KEY = 'cannelleCarnetLouis';
  window.cannelleNotesLouis = function () { try { const l = JSON.parse(localStorage.getItem(NT_NOTES_KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  window.cannelleNotifyLouis = function (kind, text) {
    text = String(text || '').slice(0, 2000); if (!text.trim()) return Promise.resolve();
    const at = new Date().toISOString();
    try { const l = window.cannelleNotesLouis(); l.push({ kind, text, at }); localStorage.setItem(NT_NOTES_KEY, JSON.stringify(l.slice(-200))); } catch (e) { /* stockage plein */ }
    const pseudo = ntPseudo(), queue = ntRead();
    queue.push({ uid: 'note-' + Date.now().toString(36), attempts: 0, payload: {
      access_key: NT_ACCESS_KEY, from_name: 'Cannelle World',
      subject: `Cannelle World : ${kind}${pseudo ? ' (' + pseudo + ')' : ''}`,
      'Type': kind, 'Ce qu\'elle a écrit': text, 'Date': ntDate(at), ...(pseudo ? { 'Pseudo sur le site': pseudo } : {})
    } });
    ntWrite(queue);
    return ntFlush();
  };

  // Renvoi de ce qui serait resté en attente.
  window.addEventListener('online', ntFlush);
  setTimeout(ntFlush, 4000);
  setInterval(() => { if (ntRead().length) ntFlush(); }, NT_RETRY_MS);
})();
