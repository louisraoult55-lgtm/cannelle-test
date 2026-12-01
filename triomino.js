/* ============================================================
   CANNELLE WORLD — TRIOMINO
   Fichier 100% autonome : injecte lui-même tout son HTML, tout son
   CSS et ses popups (qui commence, règles, fin de partie).
   index.html et style.css n'ont plus rien à voir avec ce jeu.

   ------------------------------------------------------------
   RÈGLES (inspirées du vrai Tri-Ominos) :
   - 56 tuiles, chiffres de 0 à 5, lus dans le sens des aiguilles
     d'une montre (on peut tourner une tuile, jamais la retourner).
   - 9 tuiles chacun. Le plus haut triple commence (sinon la tuile
     la plus forte) : +10 pour un départ en triple (+40 pour 0-0-0).
   - On pose contre au moins un côté : tous les chiffres qui se
     touchent (côtés ET pointes) doivent être identiques.
   - Points = somme des 3 chiffres. PONT +40.
   - PIZZA +100 : celui qui pose la 6e tuile autour d'un même point
     ferme l'hexagone, qui se transforme en pizza sur le tapis.
   - AUCUNE AIDE : aucune tuile grisée, aucune case suggérée. C'est à
     la joueuse de trouver la bonne tuile et le bon endroit ; une pose
     qui ne colle pas est simplement refusée. La pioche est libre
     (−5, 3 max par tour).
   - Pas de coup : pioche (−5 par tuile, 3 max), puis on passe (−10).
   - Le premier qui vide son chevalet : +25 + somme des tuiles
     restantes de l'adversaire. Plateau bloqué : celui qui a le moins
     en main marque la différence. Le plus haut score gagne.

   NIVEAUX : Chiot, Normal, Rusé, Champion. Il faut battre un niveau
   pour débloquer le suivant. La 1re victoire à chaque niveau rapporte
   des Nuggets (une seule fois par niveau). Battre le Champion débloque
   la photo "secret-12" de l'album. La progression est enregistrée dans
   localStorage 'cannelleTriominoProgress'.

   DÉFIS : defis.js lit 'cannelleTriominoStats' (pizzas faites, meilleure
   série de victoires, pont + pizza dans une même partie).

   MODE CRÉATEUR : ce fichier fournit aussi le contenu de l'onglet
   "Triomino" du mode créateur (window.cannelleTriominoCreatorTab).
   creator.js se contente d'afficher l'onglet et d'appeler cette
   fonction : tout ce qui concerne le jeu reste ici.

   SECRET : la toute première pizza faite par la joueuse débloque
   la photo "secret-4" de l'album (l'indice existe déjà dans album.js).
   ============================================================ */

(function () {
  'use strict';

  const tmGameCard = document.getElementById('game-card');
  if (!tmGameCard) return;

  /* ============================================================
     1. CONSTANTES
     ============================================================ */

  const TM_W = 100;                          // largeur d'un triangle (unités plateau)
  const TM_H = TM_W * Math.sqrt(3) / 2;      // hauteur
  const TM_INR = TM_W / (2 * Math.sqrt(3));  // rayon inscrit
  const TM_HAND = 9;
  const TM_MAX_DRAWS = 3;
  const TM_DRAW_PENALTY = 5;
  const TM_PASS_PENALTY = 10;
  const TM_BRIDGE = 40;
  const TM_PIZZA = 100;
  const TM_OUT_BONUS = 25;
  const TM_STATS_KEY = 'cannelleTriominoStats';
  const TM_SECRET_PHOTO = 'secret-4';
  const TM_CHAMPION_PHOTO = 'secret-12';
  const TM_PROGRESS_KEY = 'cannelleTriominoProgress';
  const TM_LEVELS = [
    { key: 'chiot', name: 'Chiot', reward: 50, desc: 'Cannelle débute : il joue un peu au hasard et rate des coups.' },
    { key: 'normal', name: 'Normal', reward: 150, desc: 'Il pose une tuile qui va, sans chercher les bonus.' },
    { key: 'ruse', name: 'Rusé', reward: 300, desc: 'Il joue toujours le coup qui rapporte le plus.' },
    { key: 'champion', name: 'Champion', reward: 750, desc: 'Il réfléchit un coup plus loin et ne te laisse aucune pizza.' }
  ];
  const TM_DIGIT_COLORS = ['#C0392B', '#1F6FB2', '#2E8B57', '#D9822B', '#7D3C98', '#3A2A1E'];

  /* ============================================================
     2. CSS INJECTÉ
     ============================================================ */

  const tmStyle = document.createElement('style');
  tmStyle.textContent = `
.game-card.theme-triomino {
  max-width: 1040px;
  padding: 24px 26px 28px;
  color: #F3E7D6;
  background-color: #4a2e1a;
  background-image:
    repeating-linear-gradient(94deg, rgba(255,255,255,0.025) 0 2px, transparent 2px 11px),
    repeating-linear-gradient(87deg, rgba(0,0,0,0.07) 0 1px, transparent 1px 27px),
    radial-gradient(ellipse at 30% 0%, #7a4f2e 0%, #533320 55%, #3a2414 100%);
  background-size: auto, auto, 100% 100%;
  box-shadow: 0 18px 40px rgba(58,36,20,0.45), inset 0 1px 0 rgba(255,255,255,0.12);
}

#panel-triomino { user-select: none; -webkit-user-select: none; }

/* ---------- EN-TÊTE (joueurs + titre) ---------- */
.tmo-top {
  display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 14px;
}
.tmo-title {
  display: flex; flex-direction: column; align-items: center; gap: 2px;
}
.tmo-title-name {
  font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.7rem; line-height: 1;
  color: #FFF4DE; letter-spacing: .01em; text-shadow: 0 2px 8px rgba(0,0,0,0.45);
}
.tmo-title-logo { width: 34px; height: 30px; }
.tmo-title-sub { font-size: .72rem; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: #D9BF94; }

.tmo-player {
  display: flex; align-items: center; gap: 12px; text-align: left;
  background: rgba(0,0,0,0.26); border: 1px solid rgba(255,255,255,0.08);
  border-radius: 18px; padding: 10px 14px; min-width: 0;
  transition: box-shadow .25s ease, background .25s ease;
}
.tmo-player.tmo-me { flex-direction: row-reverse; text-align: right; }
.tmo-player.is-turn {
  background: rgba(0,0,0,0.36);
  box-shadow: 0 0 0 2px #F0C15E, 0 0 22px rgba(240,193,94,0.35);
}
.tmo-avatar {
  width: 48px; height: 48px; border-radius: 50%; overflow: hidden; flex-shrink: 0;
  background: #F3E7D6; border: 2px solid #E8B84B; display: flex; align-items: center; justify-content: center;
}
.tmo-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
.tmo-avatar svg { width: 70%; height: 70%; }
.tmo-avatar-me { background: linear-gradient(145deg, #F0C15E, #C97B3D); border-color: #FFE39B; color: #3A2A1E; font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.25rem; }
.tmo-pinfo { flex: 1; min-width: 0; }
.tmo-pname { font-weight: 800; font-size: .95rem; color: #FFF4DE; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tmo-psub { font-size: .75rem; color: #D9BF94; font-weight: 700; }
.tmo-pscore {
  font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.9rem; line-height: 1;
  color: #FFE39B; min-width: 58px; text-align: center; text-shadow: 0 2px 8px rgba(0,0,0,0.4);
}
.tmo-pscore.bump { animation: tmoBump .5s ease; }
@keyframes tmoBump { 0%{transform:scale(1)} 35%{transform:scale(1.28)} 100%{transform:scale(1)} }
.tmo-turn-dot {
  width: 9px; height: 9px; border-radius: 50%; background: #F0C15E; display: inline-block; margin: 0 6px 1px 0;
  box-shadow: 0 0 8px #F0C15E; vertical-align: middle; opacity: 0; transition: opacity .2s;
}
.tmo-player.is-turn .tmo-turn-dot { opacity: 1; animation: tmoBlink 1.2s ease-in-out infinite; }
.tmo-player.tmo-me .tmo-turn-dot { margin: 0 0 1px 6px; }
@keyframes tmoBlink { 50% { opacity: .35; } }

/* ---------- NIVEAUX ---------- */
.tmo-levels { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
.tmo-lvl {
  border: 1px solid rgba(255,227,155,0.28); background: rgba(0,0,0,0.22); color: #F3E7D6; cursor: pointer;
  font-family: 'Nunito', sans-serif; border-radius: 12px; padding: 6px 14px 5px; min-width: 96px;
  display: flex; flex-direction: column; align-items: center; gap: 1px; transition: background .15s, transform .15s, box-shadow .2s;
}
.tmo-lvl:hover { background: rgba(0,0,0,0.36); transform: translateY(-1px); }
.tmo-lvl-name { font-weight: 900; font-size: .84rem; display: inline-flex; align-items: center; gap: 5px; }
.tmo-lvl-name svg { width: 12px; height: 12px; }
.tmo-lvl-sub { font-size: .66rem; font-weight: 800; color: #D9BF94; letter-spacing: .02em; }
.tmo-lvl.active { background: linear-gradient(180deg, #F0C15E, #D99A2B); color: #3A2A1E; border-color: #FFE39B; box-shadow: 0 4px 14px rgba(240,193,94,0.35); }
.tmo-lvl.active .tmo-lvl-sub { color: #5a3a12; }
.tmo-lvl.locked { opacity: .55; cursor: not-allowed; }
.tmo-lvl.locked:hover { transform: none; }
.tmo-lvl.confirm { background: #C0392B; border-color: #C0392B; color: #fff; }
.tmo-lvl.confirm .tmo-lvl-sub { color: #fff; }
.tmo-lvl.nope { animation: tmoNope .35s ease; }

/* ---------- CHEVALET DE CANNELLE (tuiles cachées) ---------- */
.tmo-opp-rack {
  display: flex; justify-content: center; flex-wrap: wrap; gap: 3px; min-height: 30px; margin: 14px 0 0;
}
.tmo-opp-rack svg { width: 36px; height: 32px; display: block; filter: drop-shadow(0 2px 1px rgba(0,0,0,0.4)); }
.tmo-opp-rack svg.tmo-in { animation: tmoOppIn .45s ease; }
@keyframes tmoOppIn { from { transform: translateY(-14px); opacity: 0; } to { transform: none; opacity: 1; } }

/* ---------- PLATEAU (tapis de jeu) ---------- */
.tmo-board {
  position: relative; height: clamp(320px, 54vh, 520px); margin: 14px 8px 12px;
  border-radius: 20px; overflow: hidden;
  background:
    radial-gradient(rgba(255,255,255,0.028) 1px, transparent 1.6px) 0 0 / 5px 5px,
    radial-gradient(ellipse at 50% 42%, #2d7d59 0%, #1f5d42 52%, #123c2b 100%);
  box-shadow:
    0 0 0 7px #3b2415, 0 0 0 9px #9a6a3d, 0 0 0 11px #3b2415,
    0 16px 34px rgba(0,0,0,0.5), inset 0 0 70px rgba(0,0,0,0.5);
}
.tmo-board svg.tmo-board-svg { width: 100%; height: 100%; display: block; touch-action: manipulation; }
.tmo-board-hint {
  position: absolute; left: 50%; bottom: 12px; transform: translateX(-50%);
  font-size: .72rem; font-weight: 700; color: rgba(243,231,214,0.55); white-space: nowrap; pointer-events: none;
  transition: opacity .4s ease;
}

.tmo-cell-hit { cursor: pointer; }
.tmo-cell-hl {
  fill: rgba(255,255,255,0.04); stroke: rgba(255,255,255,0.32); stroke-width: 2.5; stroke-dasharray: 8 8;
  pointer-events: none; transition: fill .15s, stroke .15s;
}
.tmo-cell-hit:hover + .tmo-cell-hl, .tmo-cell-hl.hot { fill: rgba(255,255,255,0.16); stroke: rgba(255,255,255,0.8); }
.tmo-cell-bad { fill: rgba(220,60,50,0.35); stroke: #FF6B5E; stroke-width: 4; stroke-linejoin: round; pointer-events: none; animation: tmoBad .7s ease forwards; }
@keyframes tmoBad { 0% { opacity: 0; } 20% { opacity: 1; } 100% { opacity: 0; } }
@keyframes tmoDash { to { stroke-dashoffset: -32; } }

.tmo-tile-drop { transform-box: fill-box; transform-origin: center; animation: tmoDrop .45s cubic-bezier(.2,.9,.25,1.25); }
@keyframes tmoDrop { 0% { transform: scale(1.45); opacity: 0; } 60% { transform: scale(.96); opacity: 1; } 100% { transform: scale(1); } }
.tmo-last-p { fill: none; stroke: #F0C15E; stroke-width: 4; stroke-linejoin: round; filter: drop-shadow(0 0 6px rgba(240,193,94,0.9)); pointer-events: none; }
.tmo-last-c { fill: none; stroke: #F28B82; stroke-width: 4; stroke-linejoin: round; filter: drop-shadow(0 0 6px rgba(242,139,130,0.9)); pointer-events: none; }
.tmo-preview { opacity: .9; pointer-events: none; }
.tmo-preview-ring { fill: none; stroke: #FFE39B; stroke-width: 4; stroke-linejoin: round; animation: tmoRing 1s ease-in-out infinite; pointer-events: none; }
@keyframes tmoRing { 50% { stroke-opacity: .35; } }
.tmo-hex-flash { fill: rgba(255,226,140,0.18); stroke: #FFE39B; stroke-width: 6; stroke-linejoin: round; animation: tmoHex 1.8s ease forwards; pointer-events: none; }
@keyframes tmoHex { 0% { opacity: 0; } 15% { opacity: 1; } 70% { opacity: 1; } 100% { opacity: 0; } }

.tmo-pop {
  position: absolute; transform: translate(-50%, -50%); pointer-events: none; white-space: nowrap; z-index: 6;
  font-weight: 900; font-size: 1.35rem; color: #FFE39B; text-shadow: 0 2px 8px rgba(0,0,0,0.7);
  animation: tmoPop 1.5s ease forwards;
}
.tmo-pop.neg { color: #FF9C8F; font-size: 1.1rem; }
.tmo-pop.bonus {
  font-size: 1rem; letter-spacing: .06em; color: #3A2A1E; background: linear-gradient(180deg, #FFE39B, #F0C15E);
  padding: 6px 14px; border-radius: 999px; text-shadow: none; box-shadow: 0 6px 18px rgba(0,0,0,0.45);
  animation-duration: 2s;
}
.tmo-pop.pizza {
  font-size: 1.15rem; letter-spacing: .05em; color: #fff; background: linear-gradient(180deg, #E4572E, #B8321A);
  padding: 8px 18px 8px 12px; border-radius: 999px; text-shadow: 0 1px 2px rgba(0,0,0,0.35);
  box-shadow: 0 0 0 3px #F7C948, 0 8px 22px rgba(0,0,0,0.5); animation-duration: 2.4s;
  display: inline-flex; align-items: center; gap: 8px;
}
.tmo-pop.pizza svg { width: 26px; height: 26px; }
.tmo-pizza-flash { fill: rgba(247,201,72,0.25); stroke: #F7C948; stroke-width: 7; stroke-linejoin: round; animation: tmoHex 2s ease forwards; pointer-events: none; }
@keyframes tmoPop {
  0% { opacity: 0; transform: translate(-50%, -30%) scale(.7); }
  18% { opacity: 1; transform: translate(-50%, -60%) scale(1.08); }
  70% { opacity: 1; transform: translate(-50%, -110%) scale(1); }
  100% { opacity: 0; transform: translate(-50%, -150%) scale(1); }
}

/* Barre de choix du sens (quand plusieurs sens sont possibles) */
.tmo-pending {
  position: absolute; transform: translate(-50%, 0); z-index: 7; display: flex; gap: 6px;
  background: rgba(20,14,8,0.9); padding: 6px; border-radius: 999px; box-shadow: 0 10px 24px rgba(0,0,0,0.5);
  border: 1px solid rgba(255,227,155,0.3); animation: tmoFadeUp .2s ease;
}
.tmo-pending button {
  border: none; cursor: pointer; border-radius: 999px; padding: 8px 14px; font-family: 'Nunito', sans-serif;
  font-weight: 800; font-size: .82rem; display: inline-flex; align-items: center; gap: 6px;
  background: rgba(255,255,255,0.1); color: #F3E7D6;
}
.tmo-pending button:hover { background: rgba(255,255,255,0.2); }
.tmo-pending button.ok { background: #F0C15E; color: #3A2A1E; }
.tmo-pending button.ok:hover { background: #FFD470; }
.tmo-pending svg { width: 15px; height: 15px; }
@keyframes tmoFadeUp { from { opacity: 0; transform: translate(-50%, 6px); } to { opacity: 1; transform: translate(-50%, 0); } }

/* Écran "qui commence" posé sur le tapis */
.tmo-intro {
  position: absolute; inset: 0; z-index: 8; display: flex; align-items: center; justify-content: center; padding: 16px;
  background: rgba(8,24,17,0.55); backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px);
  animation: tmoFade .3s ease;
}
.tmo-intro.out { animation: tmoFadeOut .35s ease forwards; }
@keyframes tmoFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes tmoFadeOut { to { opacity: 0; } }
.tmo-intro-card {
  background: #FFFDF9; color: #3A2A1E; border-radius: 22px; padding: 22px 26px; text-align: center;
  max-width: 440px; width: 100%; box-shadow: 0 20px 50px rgba(0,0,0,0.5); animation: tmoCardIn .45s cubic-bezier(.2,.9,.25,1.2);
}
@keyframes tmoCardIn { from { transform: translateY(16px) scale(.94); opacity: 0; } to { transform: none; opacity: 1; } }
.tmo-intro-card h3 { font-family: 'Playfair Display', serif; font-size: 1.35rem; margin-bottom: 4px; }
.tmo-intro-card p { font-size: .88rem; color: #6B5142; line-height: 1.45; }
.tmo-intro-duel { display: flex; justify-content: center; gap: 26px; margin: 16px 0 14px; }
.tmo-intro-side { display: flex; flex-direction: column; align-items: center; gap: 6px; opacity: .5; transition: opacity .3s, transform .3s; }
.tmo-intro-side.win { opacity: 1; transform: scale(1.06); }
.tmo-intro-side svg { width: 86px; height: 78px; filter: drop-shadow(0 4px 4px rgba(0,0,0,0.25)); }
.tmo-intro-side span { font-weight: 800; font-size: .8rem; color: #8B5A2B; }
.tmo-intro-side.win span { color: #3A2A1E; }
.tmo-intro-crown { font-size: .68rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; color: #fff; background: #C97B3D; padding: 2px 10px; border-radius: 999px; visibility: hidden; }
.tmo-intro-side.win .tmo-intro-crown { visibility: visible; }

/* ---------- LIGNE D'ÉTAT ---------- */
.tmo-status {
  display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 30px; margin-bottom: 12px;
  font-weight: 800; font-size: .95rem; color: #FFF4DE; text-shadow: 0 1px 4px rgba(0,0,0,0.4); text-align: center;
}
.tmo-status-dot { width: 10px; height: 10px; border-radius: 50%; background: #F0C15E; flex-shrink: 0; box-shadow: 0 0 8px currentColor; }
.tmo-status.c .tmo-status-dot { background: #F28B82; }
.tmo-status.flash { animation: tmoStatus .5s ease; }
@keyframes tmoStatus { 0% { transform: scale(.96); opacity: .4; } 100% { transform: none; opacity: 1; } }
.tmo-thinking { display: inline-flex; gap: 3px; }
.tmo-thinking i { width: 5px; height: 5px; border-radius: 50%; background: #F3E7D6; animation: tmoDots 1s infinite; }
.tmo-thinking i:nth-child(2) { animation-delay: .15s; }
.tmo-thinking i:nth-child(3) { animation-delay: .3s; }
@keyframes tmoDots { 0%, 60%, 100% { opacity: .25; transform: none; } 30% { opacity: 1; transform: translateY(-3px); } }

/* ---------- BAS : CHEVALET + PIOCHE ---------- */
.tmo-bottom { display: grid; grid-template-columns: 1fr auto; gap: 16px; align-items: stretch; }
.tmo-rack {
  position: relative; display: flex; flex-wrap: wrap; justify-content: center; align-content: center; gap: 8px 4px;
  min-height: 132px; padding: 16px 14px 26px; border-radius: 14px 14px 18px 18px;
  background:
    repeating-linear-gradient(92deg, rgba(255,255,255,0.04) 0 2px, transparent 2px 13px),
    linear-gradient(180deg, #b27a47 0%, #8a5930 60%, #744826 100%);
  box-shadow: inset 0 2px 0 rgba(255,255,255,0.28), inset 0 -2px 0 rgba(0,0,0,0.2), 0 12px 24px rgba(0,0,0,0.45);
}
.tmo-rack::after {
  content: ""; position: absolute; left: 10px; right: 10px; bottom: 8px; height: 10px; border-radius: 6px;
  background: linear-gradient(180deg, #5d3a1f, #7b4f2b); box-shadow: inset 0 2px 3px rgba(0,0,0,0.45), 0 1px 0 rgba(255,255,255,0.15);
}
.tmo-rack-label {
  position: absolute; top: -10px; left: 16px; font-size: .66rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase;
  background: #3b2415; color: #E8C98F; padding: 2px 10px; border-radius: 999px; border: 1px solid rgba(255,227,155,0.25);
}
.tmo-rtile {
  width: 104px; height: 92px; cursor: grab; touch-action: none; position: relative; z-index: 1;
  transition: transform .16s ease, opacity .2s ease, filter .2s ease;
  filter: drop-shadow(0 4px 2px rgba(0,0,0,0.35));
}
.tmo-rtile svg { width: 100%; height: 100%; display: block; pointer-events: none; }
.tmo-rtile:hover { transform: translateY(-5px); }
.tmo-rtile.selected { transform: translateY(-12px); filter: drop-shadow(0 0 8px rgba(255,227,155,0.95)) drop-shadow(0 8px 4px rgba(0,0,0,0.35)); }
.tmo-rtile.dragging { opacity: .2; }
.tmo-rtile.dim { opacity: .5; filter: grayscale(.35) drop-shadow(0 3px 2px rgba(0,0,0,0.3)); }
.tmo-cell-hl.gold { fill: rgba(255,226,140,0.18); stroke: rgba(255,226,140,0.95); stroke-width: 3; stroke-dasharray: 9 7; }
.tmo-opp-rack.reveal svg { width: 50px; height: 45px; }
.tmo-test-badge {
  position: absolute; top: 12px; left: 12px; z-index: 5; pointer-events: none;
  background: #C0392B; color: #fff; font-weight: 900; font-size: .66rem; letter-spacing: .1em;
  text-transform: uppercase; padding: 4px 10px; border-radius: 999px; box-shadow: 0 4px 10px rgba(0,0,0,0.35);
}
.tmo-rtile.new { animation: tmoNewTile .6s cubic-bezier(.2,.9,.25,1.2); }
@keyframes tmoNewTile { 0% { transform: translateX(60px) rotateY(90deg); opacity: 0; } 100% { transform: none; opacity: 1; } }
.tmo-rtile.nope { animation: tmoNope .35s ease; }
@keyframes tmoNope { 25% { transform: translateX(-6px); } 50% { transform: translateX(6px); } 75% { transform: translateX(-3px); } }
.tmo-rack-empty { font-size: .85rem; font-weight: 800; color: rgba(255,244,222,0.7); z-index: 1; }

.tmo-deck {
  width: 128px; border: none; cursor: pointer; font-family: 'Nunito', sans-serif; color: #F3E7D6;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 12px 10px 10px;
  border-radius: 18px; position: relative;
  background: linear-gradient(180deg, #5b3a22, #3c2515);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.15), inset 0 -3px 0 rgba(0,0,0,0.3), 0 10px 22px rgba(0,0,0,0.45);
  transition: transform .15s ease, box-shadow .25s ease, opacity .2s ease;
}
.tmo-deck:disabled { cursor: default; }
.tmo-deck.idle { opacity: .72; }
.tmo-deck.ready { box-shadow: 0 0 0 1px rgba(255,227,155,0.35), inset 0 1px 0 rgba(255,255,255,0.15), 0 10px 22px rgba(0,0,0,0.45); }
.tmo-deck.ready:hover { transform: translateY(-3px); box-shadow: 0 0 0 2px #F0C15E, 0 10px 22px rgba(0,0,0,0.45); }
.tmo-deck-stack { position: relative; width: 74px; height: 70px; }
.tmo-deck-stack svg { position: absolute; left: 0; width: 70px; height: 63px; filter: drop-shadow(0 2px 1px rgba(0,0,0,0.45)); }
.tmo-deck-stack.pop { animation: tmoDeckPop .3s ease; }
@keyframes tmoDeckPop { 40% { transform: scale(.88); } 100% { transform: scale(1); } }
.tmo-deck-count {
  position: absolute; top: -8px; right: -8px; min-width: 30px; height: 30px; padding: 0 7px; border-radius: 999px;
  background: #F0C15E; color: #3A2A1E; font-weight: 900; font-size: .85rem; display: flex; align-items: center; justify-content: center;
  box-shadow: 0 3px 8px rgba(0,0,0,0.45); border: 2px solid #3b2415;
}
.tmo-deck-label { font-weight: 900; font-size: .8rem; letter-spacing: .1em; text-transform: uppercase; color: #E8C98F; }
.tmo-deck-cost { font-size: .72rem; font-weight: 800; color: #F3E7D6; opacity: .85; min-height: 1.1em; }

/* ---------- BOUTONS ---------- */
.tmo-actions { display: flex; justify-content: center; gap: 10px; margin-top: 18px; flex-wrap: wrap; }
.tmo-btn {
  border: 1px solid rgba(255,227,155,0.35); background: rgba(0,0,0,0.22); color: #F3E7D6; cursor: pointer;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: .85rem; padding: 9px 18px; border-radius: 999px;
  display: inline-flex; align-items: center; gap: 8px; transition: background .15s, transform .15s;
}
.tmo-btn:hover { background: rgba(0,0,0,0.38); transform: translateY(-1px); }
.tmo-btn svg { width: 16px; height: 16px; }
.tmo-btn.warn { background: #C0392B; border-color: #C0392B; color: #fff; }

/* ---------- FANTÔME DE GLISSER-DÉPOSER ---------- */
.tmo-ghost { position: fixed; z-index: 9999; pointer-events: none; transform: translate(-50%, -55%); transition: opacity .12s; filter: drop-shadow(0 10px 8px rgba(0,0,0,0.45)); }
.tmo-ghost svg { width: 100%; height: 100%; display: block; }

/* ---------- POPUPS (règles, fin de partie) ---------- */
.tmo-overlay {
  position: fixed; inset: 0; z-index: 400; display: none; align-items: center; justify-content: center; padding: 18px;
  background: rgba(20,14,8,0.62);
}
.tmo-overlay.active { display: flex; animation: tmoFade .25s ease; }
.tmo-modal {
  background: #FFFDF9; color: #3A2A1E; border-radius: 24px; width: 100%; max-width: 460px; max-height: 90vh; overflow: auto;
  padding: 28px 28px 24px; box-shadow: 0 24px 60px rgba(0,0,0,0.45); text-align: center; position: relative;
  animation: tmoCardIn .4s cubic-bezier(.2,.9,.25,1.2);
}
.tmo-modal h2 { font-family: 'Playfair Display', serif; font-size: 1.6rem; margin-bottom: 6px; }
.tmo-modal-sub { color: #6B5142; font-size: .9rem; margin-bottom: 18px; line-height: 1.45; }
.tmo-modal-close {
  position: absolute; top: 12px; right: 12px; width: 34px; height: 34px; border-radius: 50%; border: none; cursor: pointer;
  background: #F3E7D6; color: #6B5142; font-size: 1.1rem; font-weight: 900; line-height: 1;
}
.tmo-result-badge {
  width: 74px; height: 74px; border-radius: 50%; margin: 0 auto 12px; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(145deg, #FFE39B, #E8B84B); box-shadow: 0 8px 20px rgba(232,184,75,0.45);
}
.tmo-result-badge.lose { background: linear-gradient(145deg, #E7DAC6, #BFA88A); box-shadow: 0 8px 20px rgba(0,0,0,0.15); }
.tmo-result-badge svg { width: 42px; height: 42px; }
.tmo-table { width: 100%; border-collapse: collapse; margin: 4px 0 14px; font-size: .88rem; }
.tmo-table th { font-size: .7rem; letter-spacing: .1em; text-transform: uppercase; color: #8B5A2B; padding: 6px 4px; font-weight: 900; }
.tmo-table td { padding: 8px 4px; border-top: 1px solid #F0E4D2; font-weight: 700; }
.tmo-table td:first-child { text-align: left; color: #6B5142; }
.tmo-table td:not(:first-child), .tmo-table th:not(:first-child) { text-align: center; width: 26%; }
.tmo-table tr.total td { font-weight: 900; font-size: 1.05rem; color: #3A2A1E; border-top: 2px solid #E8D6BC; }
.tmo-table .neg { color: #C0392B; }
.tmo-table .pos { color: #2E8B57; }
.tmo-reward {
  display: flex; align-items: center; gap: 12px; text-align: left; margin: 0 0 14px; padding: 10px 14px;
  border-radius: 14px; background: #FFF4D6; border: 1.5px solid #E8B84B; color: #6b4a12; font-size: .85rem; font-weight: 700; line-height: 1.4;
}
.tmo-reward.muted { background: #F7EEDF; border-color: #EAD9BE; color: #8B715D; }
.tmo-reward-ico { width: 34px; height: 34px; flex-shrink: 0; }
.tmo-reward-ico svg { width: 100%; height: 100%; display: block; }
.tmo-reward b { color: #3A2A1E; }
.tmo-stats { font-size: .78rem; color: #8B5A2B; font-weight: 700; margin-bottom: 18px; }
.tmo-modal-btns { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.tmo-mbtn {
  border: none; cursor: pointer; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: .92rem;
  padding: 11px 22px; border-radius: 999px; background: #8B5A2B; color: #fff;
}
.tmo-mbtn:hover { background: #74481f; }
.tmo-mbtn.ghost { background: none; color: #8B5A2B; box-shadow: inset 0 0 0 2px #8B5A2B; }
.tmo-rules { text-align: left; }
.tmo-rules-item { display: flex; gap: 12px; padding: 10px 0; border-top: 1px solid #F0E4D2; font-size: .87rem; line-height: 1.45; color: #4d3a2c; }
.tmo-rules-item:first-of-type { border-top: none; }
.tmo-rules-item b { color: #3A2A1E; }
.tmo-rules-num {
  flex-shrink: 0; width: 26px; height: 26px; border-radius: 50%; background: #F3E7D6; color: #8B5A2B;
  font-weight: 900; font-size: .8rem; display: flex; align-items: center; justify-content: center;
}
.tmo-rules-bonus { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 6px; }
.tmo-rules-bonus span { background: #FFF1CF; color: #7a5518; border-radius: 999px; padding: 2px 10px; font-weight: 800; font-size: .76rem; }

@media (max-width: 720px) {
  .game-card.theme-triomino { padding: 16px 12px 20px; border-radius: 20px; }
  .tmo-top { grid-template-columns: 1fr 1fr; gap: 8px; }
  .tmo-title { display: none; }
  .tmo-player { padding: 8px 7px; gap: 5px; border-radius: 14px; }
  .tmo-avatar { width: 32px; height: 32px; border-width: 1.5px; }
  .tmo-avatar-me { font-size: 1rem; }
  .tmo-pscore { font-size: 1.25rem; min-width: 28px; }
  .tmo-long { display: none; }
  .tmo-turn-dot { width: 7px; height: 7px; margin-right: 4px; }
  .tmo-player.tmo-me .tmo-turn-dot { margin-left: 4px; }
  .tmo-pname { font-size: .8rem; }
  .tmo-psub { font-size: .7rem; }
  .tmo-board { height: max(300px, 70vw); margin: 12px 4px 10px; }
  .tmo-board-hint { display: none; }
  .tmo-bottom { gap: 10px; }
  .tmo-rack { min-height: 92px; padding: 12px 8px 24px; gap: 6px 2px; }
  .tmo-rtile { width: 64px; height: 57px; }
  .tmo-deck { width: 92px; padding: 10px 6px 8px; }
  .tmo-deck-stack { width: 58px; height: 54px; }
  .tmo-deck-stack svg { width: 54px; height: 49px; }
  .tmo-status { font-size: .86rem; }
  .tmo-levels { gap: 5px; margin-top: 10px; }
  .tmo-lvl { min-width: 0; flex: 1; padding: 6px 4px 5px; border-radius: 10px; }
  .tmo-lvl-name { font-size: .74rem; }
  .tmo-lvl-sub { font-size: .6rem; }
}
`;
  document.head.appendChild(tmStyle);

  /* ============================================================
     3. DÉFINITIONS SVG PARTAGÉES (dégradés, patte, flou)
     ============================================================ */

  const tmDefs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  tmDefs.setAttribute('width', '0');
  tmDefs.setAttribute('height', '0');
  tmDefs.setAttribute('aria-hidden', 'true');
  tmDefs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  tmDefs.innerHTML = `
    <defs>
      <linearGradient id="tmo-ivory" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0%" stop-color="#FFFFFB"/>
        <stop offset="55%" stop-color="#F8F0E0"/>
        <stop offset="100%" stop-color="#EBDDC2"/>
      </linearGradient>
      <linearGradient id="tmo-edge" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#C9B084"/>
        <stop offset="100%" stop-color="#9C7F52"/>
      </linearGradient>
      <linearGradient id="tmo-back" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0%" stop-color="#9B6535"/>
        <stop offset="55%" stop-color="#7A4A24"/>
        <stop offset="100%" stop-color="#5A3417"/>
      </linearGradient>
      <linearGradient id="tmo-back-edge" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#4a2a12"/>
        <stop offset="100%" stop-color="#2e190a"/>
      </linearGradient>
      <filter id="tmo-soft" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="2.4"/>
      </filter>
      <linearGradient id="tmo-crust" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#E9A95A"/>
        <stop offset="100%" stop-color="#B8742F"/>
      </linearGradient>
      <radialGradient id="tmo-cheese" cx="0.5" cy="0.5" r="0.7">
        <stop offset="0%" stop-color="#FFE08A"/>
        <stop offset="100%" stop-color="#F4B940"/>
      </radialGradient>
      <symbol id="tmo-pizza-icon" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="46" fill="#D9913F"/>
        <circle cx="50" cy="50" r="38" fill="#C8392B"/>
        <circle cx="50" cy="50" r="34" fill="#F7C948"/>
        <circle cx="38" cy="38" r="8" fill="#B3261E"/><circle cx="63" cy="42" r="7" fill="#B3261E"/>
        <circle cx="45" cy="64" r="7.5" fill="#B3261E"/><circle cx="66" cy="63" r="5" fill="#B3261E"/>
        <path d="M50 4v92M10 27l80 46M10 73l80-46" stroke="#9C5A1E" stroke-width="2" opacity=".35"/>
      </symbol>
      <symbol id="tmo-paw" viewBox="0 0 100 100">
        <ellipse cx="50" cy="64" rx="23" ry="19"/>
        <ellipse cx="22" cy="42" rx="9.5" ry="12.5"/>
        <ellipse cx="40" cy="25" rx="9.5" ry="12.5"/>
        <ellipse cx="60" cy="25" rx="9.5" ry="12.5"/>
        <ellipse cx="78" cy="42" rx="9.5" ry="12.5"/>
      </symbol>
    </defs>`;
  document.body.appendChild(tmDefs);

  /* ============================================================
     4. HTML DU PANNEAU
     ============================================================ */

  const TM_ICON_ROTATE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg>`;
  const TM_ICON_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7"/></svg>`;
  const TM_ICON_CROSS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
  const TM_ICON_BOOK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16"/></svg>`;
  const TM_ICON_REPLAY = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.34-5.66"/><path d="M4 4v5h5"/></svg>`;
  const TM_ICON_TROPHY = `<svg viewBox="0 0 24 24" fill="none" stroke="#7a5518" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8.5 20h7M10 17h4"/></svg>`;
  const TM_ICON_HANDSHAKE = `<svg viewBox="0 0 24 24" fill="none" stroke="#6B5142" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l4-4 4 2 3-2 4 1 3 3"/><path d="M7 13l3 3a1.5 1.5 0 0 0 2-2M11 15l1.5 1.5a1.5 1.5 0 0 0 2-2L13 13M14 12l1.5 1.5a1.5 1.5 0 0 0 2-2L16 10"/></svg>`;

  tmGameCard.insertAdjacentHTML('beforeend', `
    <div class="game-panel" id="panel-triomino">
      <div class="tmo-top">
        <div class="tmo-player tmo-opp" id="tmo-opp">
          <div class="tmo-avatar" id="tmo-opp-avatar"><img src="images/reseau/avatar-cannelle-01.webp" alt="Cannelle"></div>
          <div class="tmo-pinfo">
            <div class="tmo-pname"><span class="tmo-turn-dot"></span>Cannelle</div>
            <div class="tmo-psub" id="tmo-opp-sub">9 tuiles</div>
          </div>
          <div class="tmo-pscore" id="tmo-opp-score">0</div>
        </div>
        <div class="tmo-title">
          <svg class="tmo-title-logo" viewBox="0 0 34 30"><polygon points="17,1 33,29 1,29" fill="url(#tmo-ivory)" stroke="#C9B084" stroke-width="1.5" stroke-linejoin="round"/><text x="17" y="11" font-size="7" font-weight="900" text-anchor="middle" fill="#C0392B" font-family="Nunito,sans-serif">5</text><text x="9" y="26" font-size="7" font-weight="900" text-anchor="middle" fill="#1F6FB2" font-family="Nunito,sans-serif">3</text><text x="25" y="26" font-size="7" font-weight="900" text-anchor="middle" fill="#2E8B57" font-family="Nunito,sans-serif">4</text></svg>
          <div class="tmo-title-name">Triomino</div>
          <div class="tmo-title-sub">Édition Cannelle</div>
        </div>
        <div class="tmo-player tmo-me" id="tmo-me">
          <div class="tmo-avatar tmo-avatar-me" id="tmo-me-avatar" data-player-avatar aria-label="Ton avatar"></div>
          <div class="tmo-pinfo">
            <div class="tmo-pname" id="tmo-me-name">Toi<span class="tmo-turn-dot"></span></div>
            <div class="tmo-psub" id="tmo-me-sub">9 tuiles</div>
          </div>
          <div class="tmo-pscore" id="tmo-me-score">0</div>
        </div>
      </div>

      <div class="tmo-levels" id="tmo-levels"></div>

      <div class="tmo-opp-rack" id="tmo-opp-rack"></div>

      <div class="tmo-board" id="tmo-board">
        <svg class="tmo-board-svg" id="tmo-board-svg" viewBox="-300 -250 700 500" xmlns="http://www.w3.org/2000/svg">
          <g id="tmo-l-hex"></g>
          <g id="tmo-l-tiles"></g>
          <g id="tmo-l-last"></g>
          <g id="tmo-l-hl"></g>
          <g id="tmo-l-preview"></g>
        </svg>
        <div class="tmo-test-badge" id="tmo-test-badge" style="display:none">Mode test</div>
        <div class="tmo-board-hint" id="tmo-board-hint">Choisis une tuile, puis clique l'endroit où la poser (ou fais-la glisser)</div>
      </div>

      <div class="tmo-status" id="tmo-status"><span class="tmo-status-dot"></span><span id="tmo-status-text">Distribution des tuiles…</span></div>

      <div class="tmo-bottom">
        <div class="tmo-rack" id="tmo-rack"><span class="tmo-rack-label">Ton chevalet</span></div>
        <button class="tmo-deck idle" id="tmo-deck" type="button" aria-label="Piocher une tuile">
          <div class="tmo-deck-stack" id="tmo-deck-stack"></div>
          <div class="tmo-deck-count" id="tmo-deck-count">0</div>
          <div class="tmo-deck-label">Pioche</div>
          <div class="tmo-deck-cost" id="tmo-deck-cost"></div>
        </button>
      </div>

      <div class="tmo-actions">
        <button class="tmo-btn" id="tmo-rules-btn" type="button">${TM_ICON_BOOK}Règles</button>
        <button class="tmo-btn" id="tmo-new-btn" type="button">${TM_ICON_REPLAY}<span>Nouvelle partie</span></button>
      </div>
    </div>
  `);

  document.body.insertAdjacentHTML('beforeend', `
    <div class="tmo-overlay" id="tmo-rules-overlay">
      <div class="tmo-modal tmo-rules">
        <button class="tmo-modal-close" id="tmo-rules-close" type="button" aria-label="Fermer">×</button>
        <h2 style="text-align:center">Règles du Triomino</h2>
        <p class="tmo-modal-sub" style="text-align:center">Inspirées du vrai Tri-Ominos, en une seule manche contre Cannelle.</p>
        <div class="tmo-rules-item"><div class="tmo-rules-num">1</div><div><b>56 tuiles, chiffres de 0 à 5.</b> Chacun reçoit 9 tuiles. Le plus haut triple commence (sinon la tuile la plus forte).</div></div>
        <div class="tmo-rules-item"><div class="tmo-rules-num">2</div><div><b>Pose une tuile contre un côté déjà en jeu.</b> Tous les chiffres qui se touchent, sur les côtés comme aux pointes, doivent être identiques. On peut tourner une tuile, pas la retourner.</div></div>
        <div class="tmo-rules-item"><div class="tmo-rules-num">3</div><div><b>Tu marques la somme des 3 chiffres</b>, plus les bonus :
          <div class="tmo-rules-bonus"><span>Pont +40</span><span>Pizza +100</span><span>Départ en triple +10</span><span>Triple 0 au départ +40</span></div>
          <div style="margin-top:6px">Un <b>pont</b> : la tuile touche par un côté, et sa pointe opposée touche une autre tuile. Une <b>pizza</b> : quand 6 tuiles se referment autour d'un même point, celui qui pose la dernière fait une pizza. L'hexagone se transforme en pizza sur le tapis.</div></div></div>
        <div class="tmo-rules-item"><div class="tmo-rules-num">★</div><div><b>4 niveaux :</b> Chiot, Normal, Rusé et Champion. Bats Cannelle à un niveau pour débloquer le suivant. Ta première victoire à chaque niveau rapporte des Nuggets (50, 150, 300, puis 750), une seule fois par niveau.</div></div>
        <div class="tmo-rules-item"><div class="tmo-rules-num">!</div><div><b>Aucune aide :</b> c'est à toi de repérer la bonne tuile et le bon endroit. Si une pose ne colle pas, elle est refusée, sans pénalité. Tu n'as pas à choisir le sens : la tuile se tourne toute seule dans le bon sens (sauf s'il y en a plusieurs).</div></div>
        <div class="tmo-rules-item"><div class="tmo-rules-num">4</div><div><b>Pas de tuile qui va ?</b> Pioche (−5 par tuile, 3 fois maximum par tour). Si après 3 pioches rien ne va, tu passes ton tour (−10).</div></div>
        <div class="tmo-rules-item"><div class="tmo-rules-num">5</div><div><b>Fin de manche.</b> Le premier qui vide son chevalet gagne +25 et la somme des tuiles restantes de l'adversaire. Si plus personne ne peut jouer, celui qui a le moins de points en main marque la différence. <b>Le plus gros score l'emporte.</b></div></div>
        <div class="tmo-modal-btns" style="margin-top:14px"><button class="tmo-mbtn" id="tmo-rules-ok" type="button">C'est compris</button></div>
      </div>
    </div>

    <div class="tmo-overlay" id="tmo-end-overlay">
      <div class="tmo-modal">
        <div class="tmo-result-badge" id="tmo-end-badge"></div>
        <h2 id="tmo-end-title">Victoire !</h2>
        <p class="tmo-modal-sub" id="tmo-end-sub"></p>
        <table class="tmo-table">
          <thead><tr><th></th><th id="tmo-end-me-head">Toi</th><th>Cannelle</th></tr></thead>
          <tbody id="tmo-end-body"></tbody>
        </table>
        <div id="tmo-end-reward"></div>
        <div class="tmo-stats" id="tmo-end-stats"></div>
        <div class="tmo-modal-btns">
          <button class="tmo-mbtn" id="tmo-end-replay" type="button">Rejouer</button>
          <button class="tmo-mbtn ghost" id="tmo-end-view" type="button">Voir le plateau</button>
        </div>
      </div>
    </div>
  `);

  const $ = (id) => document.getElementById(id);
  const tmPanel = $('panel-triomino');
  const tmBoardEl = $('tmo-board');
  const tmSvg = $('tmo-board-svg');
  const tmLayerHex = $('tmo-l-hex');
  const tmLayerTiles = $('tmo-l-tiles');
  const tmLayerLast = $('tmo-l-last');
  const tmLayerHl = $('tmo-l-hl');
  const tmLayerPreview = $('tmo-l-preview');
  const tmRackEl = $('tmo-rack');
  const tmDeckBtn = $('tmo-deck');

  // Avatar de Cannelle : repli sur la silhouette si la photo manque
  (function () {
    const img = document.querySelector('#tmo-opp-avatar img');
    if (!img) return;
    img.addEventListener('error', () => {
      const wrap = $('tmo-opp-avatar');
      try { wrap.innerHTML = (typeof DOG_SILHOUETTE_SVG !== 'undefined') ? DOG_SILHOUETTE_SVG : ''; } catch (e) { wrap.innerHTML = ''; }
    }, { once: true });
  })();

  /* ============================================================
     5. GÉOMÉTRIE DE LA GRILLE TRIANGULAIRE
     Cellule (r, c) : pointe en haut si r + c est pair.
     Sommets toujours listés dans le sens des aiguilles d'une montre.
     Sommet (i, j) du réseau : x = j * W/2, y = i * H.
     ============================================================ */

  function tmIsUp(r, c) { return (((r + c) % 2) + 2) % 2 === 0; }

  function tmCell(r, c) {
    const x = c * TM_W / 2, y = r * TM_H;
    if (tmIsUp(r, c)) {
      return {
        up: true,
        pts: [{ x: x + TM_W / 2, y: y }, { x: x + TM_W, y: y + TM_H }, { x: x, y: y + TM_H }],
        vk: [[r, c + 1], [r + 1, c + 2], [r + 1, c]],
        nb: [[r, c + 1], [r + 1, c], [r, c - 1]]   // côté k = sommet k → sommet k+1
      };
    }
    return {
      up: false,
      pts: [{ x: x, y: y }, { x: x + TM_W, y: y }, { x: x + TM_W / 2, y: y + TM_H }],
      vk: [[r, c], [r, c + 2], [r + 1, c + 1]],
      nb: [[r - 1, c], [r, c + 1], [r, c - 1]]
    };
  }
  function tmCenter(pts) { return { x: (pts[0].x + pts[1].x + pts[2].x) / 3, y: (pts[0].y + pts[1].y + pts[2].y) / 3 }; }
  function tmScalePts(pts, s) {
    const c = tmCenter(pts);
    return pts.map(p => ({ x: c.x + (p.x - c.x) * s, y: c.y + (p.y - c.y) * s }));
  }
  function tmPtsStr(pts, dx, dy) { dx = dx || 0; dy = dy || 0; return pts.map(p => `${(p.x + dx).toFixed(2)},${(p.y + dy).toFixed(2)}`).join(' '); }
  function tmKey(r, c) { return r + ',' + c; }
  function tmCellsAroundVertex(i, j) {
    return [[i - 1, j - 2], [i - 1, j - 1], [i - 1, j], [i, j - 2], [i, j - 1], [i, j]];
  }

  /* ============================================================
     6. DESSIN DES TUILES (SVG)
     ============================================================ */

  const TM_ROUND = 7;

  function tmTileMarkup(pts, vals, extraClass, pizzaK) {
    if (pizzaK !== undefined && pizzaK !== null) return tmPizzaSliceMarkup(pts, vals, extraClass, pizzaK);
    const faceScale = 0.95;
    const inner = tmScalePts(pts, faceScale - TM_ROUND / TM_INR);
    const inStr = tmPtsStr(inner);
    const c = tmCenter(pts);
    const bevel = tmPtsStr(tmScalePts(pts, 0.80));
    const bevel2 = tmPtsStr(tmScalePts(pts, 0.80), 0, 1.2);
    let digits = '';
    for (let k = 0; k < 3; k++) {
      const p = pts[k];
      const lx = p.x + (c.x - p.x) * 0.41;
      const ly = p.y + (c.y - p.y) * 0.41;
      const ang = Math.atan2(p.y - c.y, p.x - c.x) * 180 / Math.PI + 90;
      const v = vals[k];
      digits += `<g transform="translate(${lx.toFixed(2)},${ly.toFixed(2)}) rotate(${ang.toFixed(1)})">`
        + `<text y="1.4" text-anchor="middle" dominant-baseline="central" font-family="Nunito, sans-serif" font-weight="900" font-size="28" fill="#FFFFFF" opacity=".75">${v}</text>`
        + `<text text-anchor="middle" dominant-baseline="central" font-family="Nunito, sans-serif" font-weight="900" font-size="28" fill="${TM_DIGIT_COLORS[v]}">${v}</text>`
        + `</g>`;
    }
    const paw = 22;
    return `<g class="${extraClass || ''}">`
      + `<polygon points="${tmPtsStr(inner, 2, 5)}" fill="rgba(0,0,0,0.42)" stroke="rgba(0,0,0,0.42)" stroke-width="${TM_ROUND * 2}" stroke-linejoin="round" filter="url(#tmo-soft)"/>`
      + `<polygon points="${tmPtsStr(inner, 0, 3.2)}" fill="url(#tmo-edge)" stroke="url(#tmo-edge)" stroke-width="${TM_ROUND * 2}" stroke-linejoin="round"/>`
      + `<polygon points="${inStr}" fill="url(#tmo-ivory)" stroke="url(#tmo-ivory)" stroke-width="${TM_ROUND * 2}" stroke-linejoin="round"/>`
      + `<polygon points="${bevel2}" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="1.3" stroke-linejoin="round"/>`
      + `<polygon points="${bevel}" fill="none" stroke="rgba(150,115,65,0.28)" stroke-width="1.3" stroke-linejoin="round"/>`
      + `<use href="#tmo-paw" x="${(c.x - paw / 2).toFixed(2)}" y="${(c.y - paw / 2).toFixed(2)}" width="${paw}" height="${paw}" fill="rgba(139,90,43,0.14)"/>`
      + digits
      + `</g>`;
  }

  function tmLerp(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }

  // Part de pizza : pointe k = centre de la pizza, côté opposé = croûte
  function tmPizzaSliceMarkup(pts, vals, extraClass, k) {
    const inner = tmScalePts(pts, 0.95 - TM_ROUND / TM_INR);
    const tip = pts[k], a = pts[(k + 1) % 3], b = pts[(k + 2) % 3];
    const c = tmCenter(pts);
    const sc = (p) => tmLerp(c, p, 0.93);
    const T = sc(tip), A = sc(a), B = sc(b);
    // Sauce puis fromage : de la pointe jusqu'à 80 % / 74 % vers la croûte
    const sauce = [T, tmLerp(T, A, 0.8), tmLerp(T, B, 0.8)];
    const cheese = [tmLerp(T, sauce[1], 0.04), tmLerp(T, A, 0.74), tmLerp(T, B, 0.74)];
    const mid = tmLerp(A, B, 0.5);
    const pep1 = tmLerp(c, mid, 0.05), pep2 = tmLerp(T, mid, 0.34);
    const olive = tmLerp(tmLerp(T, A, 0.6), tmLerp(T, B, 0.6), 0.5);
    const leafAt = tmLerp(c, tmLerp(T, A, 0.62), 0.55);
    let digits = '';
    for (let q = 0; q < 3; q++) {
      const p = pts[q];
      const lx = p.x + (c.x - p.x) * 0.41, ly = p.y + (c.y - p.y) * 0.41;
      const ang = Math.atan2(p.y - c.y, p.x - c.x) * 180 / Math.PI + 90;
      digits += `<g transform="translate(${lx.toFixed(2)},${ly.toFixed(2)}) rotate(${ang.toFixed(1)})">`
        + `<text text-anchor="middle" dominant-baseline="central" font-family="Nunito, sans-serif" font-weight="900" font-size="28" fill="#FFFDF6" stroke="#5A2A0E" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${vals[q]}</text>`
        + `</g>`;
    }
    return `<g class="${extraClass || ''}">`
      + `<polygon points="${tmPtsStr(inner, 2, 5)}" fill="rgba(0,0,0,0.42)" stroke="rgba(0,0,0,0.42)" stroke-width="${TM_ROUND * 2}" stroke-linejoin="round" filter="url(#tmo-soft)"/>`
      + `<polygon points="${tmPtsStr(inner, 0, 3.2)}" fill="#8A4F1C" stroke="#8A4F1C" stroke-width="${TM_ROUND * 2}" stroke-linejoin="round"/>`
      + `<polygon points="${tmPtsStr(inner)}" fill="url(#tmo-crust)" stroke="url(#tmo-crust)" stroke-width="${TM_ROUND * 2}" stroke-linejoin="round"/>`
      + `<polygon points="${tmPtsStr(sauce)}" fill="#C8392B" stroke="#C8392B" stroke-width="5" stroke-linejoin="round"/>`
      + `<polygon points="${tmPtsStr(cheese)}" fill="url(#tmo-cheese)" stroke="#F4B940" stroke-width="4" stroke-linejoin="round"/>`
      + `<circle cx="${pep1.x.toFixed(2)}" cy="${pep1.y.toFixed(2)}" r="8.5" fill="#B3261E"/>`
      + `<circle cx="${(pep1.x - 2.5).toFixed(2)}" cy="${(pep1.y - 2).toFixed(2)}" r="1.6" fill="#7E1712"/><circle cx="${(pep1.x + 2.8).toFixed(2)}" cy="${(pep1.y + 1.5).toFixed(2)}" r="1.3" fill="#7E1712"/>`
      + `<circle cx="${pep2.x.toFixed(2)}" cy="${pep2.y.toFixed(2)}" r="5.5" fill="#B3261E"/>`
      + `<circle cx="${olive.x.toFixed(2)}" cy="${olive.y.toFixed(2)}" r="3.4" fill="none" stroke="#2B2B2B" stroke-width="2.2"/>`
      + `<ellipse cx="${leafAt.x.toFixed(2)}" cy="${leafAt.y.toFixed(2)}" rx="5" ry="2.6" fill="#3E8E41" transform="rotate(${(Math.atan2(a.y - tip.y, a.x - tip.x) * 180 / Math.PI).toFixed(1)} ${leafAt.x.toFixed(2)} ${leafAt.y.toFixed(2)})"/>`
      + `<polyline points="${tmPtsStr([tmLerp(A, B, 0.08), tmLerp(A, B, 0.92)], 0, 0)}" fill="none" stroke="rgba(255,236,190,0.55)" stroke-width="1.6" stroke-linecap="round" transform="translate(${((c.x - mid.x) * 0.06).toFixed(2)},${((c.y - mid.y) * 0.06).toFixed(2)})"/>`
      + digits
      + `</g>`;
  }

  function tmBackMarkup(pts) {
    const inner = tmScalePts(pts, 0.95 - TM_ROUND / TM_INR);
    const c = tmCenter(pts);
    const paw = 30;
    return `<polygon points="${tmPtsStr(inner, 0, 3.2)}" fill="url(#tmo-back-edge)" stroke="url(#tmo-back-edge)" stroke-width="${TM_ROUND * 2}" stroke-linejoin="round"/>`
      + `<polygon points="${tmPtsStr(inner)}" fill="url(#tmo-back)" stroke="url(#tmo-back)" stroke-width="${TM_ROUND * 2}" stroke-linejoin="round"/>`
      + `<polygon points="${tmPtsStr(tmScalePts(pts, 0.78))}" fill="none" stroke="rgba(240,193,94,0.55)" stroke-width="2.2" stroke-linejoin="round"/>`
      + `<use href="#tmo-paw" x="${(c.x - paw / 2).toFixed(2)}" y="${(c.y - paw / 2 + 2).toFixed(2)}" width="${paw}" height="${paw}" fill="rgba(240,193,94,0.6)"/>`;
  }

  // Tuile "isolée" pointe en haut (chevalet, fantôme, écran d'intro)
  const TM_UP_PTS = [{ x: 50, y: 0 }, { x: 100, y: TM_H }, { x: 0, y: TM_H }];
  const TM_STANDALONE_VB = `-6 -6 112 ${(TM_H + 14).toFixed(1)}`;
  function tmStandaloneTile(vals) {
    return `<svg viewBox="${TM_STANDALONE_VB}" xmlns="http://www.w3.org/2000/svg">${tmTileMarkup(TM_UP_PTS, vals)}</svg>`;
  }
  function tmStandaloneBack(cls) {
    return `<svg ${cls ? `class="${cls}"` : ''} viewBox="${TM_STANDALONE_VB}" xmlns="http://www.w3.org/2000/svg">${tmBackMarkup(TM_UP_PTS)}</svg>`;
  }

  /* ============================================================
     7. SONS (générés, aucun fichier)
     ============================================================ */

  let tmAudio = null;
  function tmCtx() {
    if (!tmAudio) {
      try { tmAudio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { tmAudio = null; }
    }
    if (tmAudio && tmAudio.state === 'suspended') { try { tmAudio.resume(); } catch (e) { /* silencieux */ } }
    return tmAudio;
  }
  function tmTone(freq, dur, type, vol, delay) {
    const ctx = tmCtx(); if (!ctx) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function tmClack(vol, delay) {
    const ctx = tmCtx(); if (!ctx) return;
    const t = ctx.currentTime + (delay || 0);
    const len = Math.floor(ctx.sampleRate * 0.06);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 1.4;
    const g = ctx.createGain(); g.gain.value = vol || 0.5;
    src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(t);
  }
  function tmSound(kind) {
    switch (kind) {
      case 'select': tmTone(880, 0.05, 'triangle', 0.035); break;
      case 'place': tmClack(0.55); tmTone(190, 0.09, 'sine', 0.09); break;
      case 'draw': tmClack(0.25); tmTone(520, 0.08, 'triangle', 0.05, 0.03); break;
      case 'bonus': [660, 880, 1320].forEach((f, i) => tmTone(f, 0.18, 'triangle', 0.07, i * 0.08)); break;
      case 'pass': tmTone(260, 0.16, 'sine', 0.07); tmTone(196, 0.22, 'sine', 0.07, 0.12); break;
      case 'nope': tmTone(150, 0.12, 'square', 0.03); break;
      case 'pizza': [523, 659, 784, 1046, 1318].forEach((f, i) => tmTone(f, 0.22, 'triangle', 0.08, i * 0.07)); tmTone(1568, 0.5, 'sine', 0.05, 0.4); break;
      case 'win': [523, 659, 784, 1046].forEach((f, i) => tmTone(f, 0.26, 'triangle', 0.08, i * 0.11)); break;
      case 'lose': [440, 392, 330].forEach((f, i) => tmTone(f, 0.3, 'sine', 0.07, i * 0.16)); break;
    }
  }

  /* ============================================================
     8. ÉTAT DE LA PARTIE
     ============================================================ */

  const S = {
    started: false,
    gen: 0,
    board: new Map(),          // "r,c" → { r, c, vals, who, order }
    hands: { p: [], c: [] },   // tuiles { id, v:[a,b,c] } (ordre des aiguilles d'une montre)
    deck: [],
    score: { p: 0, c: 0 },
    posed: { p: 0, c: 0 },     // points gagnés en posant (bonus compris)
    penalty: { p: 0, c: 0 },
    endBonus: { p: 0, c: 0 },
    turn: 'p',
    phase: 'intro',            // intro | play | over
    draws: 0,
    passes: 0,
    forcedId: null,
    selectedId: null,
    pending: null,             // { id, r, c, opts, idx }
    hover: null,               // { r, c, vals } pendant un glisser
    lastMove: null,
    newKey: null,
    order: 0,
    cam: { x: -300, y: -250, w: 700, h: 500 },
    camTarget: null,
    camAnim: null,
    newRackIds: new Set(),
    level: 'chiot',            // niveau de Cannelle pour la partie en cours
    bridgeCount: { p: 0, c: 0 },
    pizzas: [],                // [{ i, j, who }] sommets au centre d'une pizza
    pizzaCount: { p: 0, c: 0 }
  };

  // Options de test du mode créateur : jamais enregistrées, disparaissent au rechargement
  const tmDebug = { reveal: false, hints: false };

  function tmLater(fn, ms) {
    const g = S.gen;
    return setTimeout(() => { if (g === S.gen) fn(); }, ms);
  }

  function tmMyName() {
    const n = (window.cannelleAccountName || '').trim();
    return n || 'Toi';
  }

  /* ---------- Progression des niveaux ---------- */
  function tmLoadProgress() {
    const base = { selected: 'chiot', beaten: [], rewarded: [] };
    try { return Object.assign(base, JSON.parse(localStorage.getItem(TM_PROGRESS_KEY) || '{}') || {}); }
    catch (e) { return base; }
  }
  function tmSaveProgress(pr) { try { localStorage.setItem(TM_PROGRESS_KEY, JSON.stringify(pr)); } catch (e) { /* silencieux */ } }
  function tmLevelIndex(key) { return Math.max(0, TM_LEVELS.findIndex(l => l.key === key)); }
  function tmLevel(key) { return TM_LEVELS[tmLevelIndex(key)]; }
  function tmLevelUnlocked(i, pr) { return i === 0 || pr.beaten.includes(TM_LEVELS[i - 1].key); }
  // Niveau choisi, ramené au plus haut niveau débloqué si besoin
  function tmSelectedLevel() {
    const pr = tmLoadProgress();
    let i = tmLevelIndex(pr.selected);
    while (i > 0 && !tmLevelUnlocked(i, pr)) i--;
    return TM_LEVELS[i].key;
  }

  /* ============================================================
     9. MOTEUR DE RÈGLES
     ============================================================ */

  function tmRotations(v) {
    const out = [], seen = new Set();
    [[v[0], v[1], v[2]], [v[1], v[2], v[0]], [v[2], v[0], v[1]]].forEach(a => {
      const k = a.join('');
      if (!seen.has(k)) { seen.add(k); out.push(a); }
    });
    return out;
  }

  function tmVertexMap() {
    const vm = new Map();
    S.board.forEach(t => {
      const info = tmCell(t.r, t.c);
      info.vk.forEach((vk, k) => vm.set(vk[0] + ',' + vk[1], t.vals[k]));
    });
    return vm;
  }

  function tmCandidates() {
    if (S.board.size === 0) return [{ r: 0, c: 0 }];
    const set = new Map();
    S.board.forEach(t => {
      tmCell(t.r, t.c).nb.forEach(([r, c]) => {
        const k = tmKey(r, c);
        if (!S.board.has(k)) set.set(k, { r, c });
      });
    });
    return Array.from(set.values());
  }

  function tmFits(vals, r, c, vm) {
    const info = tmCell(r, c);
    for (let k = 0; k < 3; k++) {
      const v = vm.get(info.vk[k][0] + ',' + info.vk[k][1]);
      if (v !== undefined && v !== vals[k]) return false;
    }
    return true;
  }

  // Toutes les poses possibles d'une tuile : Map "r,c" → { r, c, opts:[vals…] }
  function tmPlacementsFor(tile) {
    const vm = tmVertexMap();
    const res = new Map();
    const rots = tmRotations(tile.v);
    tmCandidates().forEach(({ r, c }) => {
      const opts = rots.filter(vals => tmFits(vals, r, c, vm));
      if (opts.length) res.set(tmKey(r, c), { r, c, opts });
    });
    return res;
  }

  function tmPlayableIds(who) {
    const ids = new Set();
    if (S.forcedId) {
      if (S.hands[who].some(t => t.id === S.forcedId)) ids.add(S.forcedId);
      return ids;
    }
    S.hands[who].forEach(t => { if (tmPlacementsFor(t).size) ids.add(t.id); });
    return ids;
  }

  function tmSum(v) { return v[0] + v[1] + v[2]; }
  function tmHandSum(who) { return S.hands[who].reduce((s, t) => s + tmSum(t.v), 0); }
  function tmIsTriple(v) { return v[0] === v[1] && v[1] === v[2]; }

  // Évalue une pose (sans la jouer) : points, pont, hexagones
  function tmEvaluate(vals, r, c, isStart) {
    const info = tmCell(r, c);
    const filled = (rr, cc) => (rr === r && cc === c) || S.board.has(tmKey(rr, cc));
    const base = tmSum(vals);
    let bridge = false;
    const edgeIdx = [];
    info.nb.forEach(([nr, nc], k) => { if (S.board.has(tmKey(nr, nc))) edgeIdx.push(k); });
    if (edgeIdx.length === 1) {
      const opp = info.vk[(edgeIdx[0] + 2) % 3];
      bridge = tmCellsAroundVertex(opp[0], opp[1]).some(([rr, cc]) => !(rr === r && cc === c) && S.board.has(tmKey(rr, cc)));
    }
    const hexes = [];
    info.vk.forEach(([i, j]) => {
      if (tmCellsAroundVertex(i, j).every(([rr, cc]) => filled(rr, cc))) hexes.push({ i, j });
    });
    let startBonus = 0;
    if (isStart && tmIsTriple(vals)) startBonus = vals[0] === 0 ? 40 : 10;
    const total = base + (bridge ? TM_BRIDGE : 0) + hexes.length * TM_PIZZA + startBonus;
    return { base, bridge, hexes, startBonus, total };
  }

  // Tuile de départ d'une main : plus haut triple, sinon plus forte somme
  function tmBestStart(hand) {
    const triples = hand.filter(t => tmIsTriple(t.v)).sort((a, b) => b.v[0] - a.v[0]);
    if (triples.length) return { tile: triples[0], triple: true, rank: 1000 + triples[0].v[0] };
    const sorted = hand.slice().sort((a, b) => (tmSum(b.v) - tmSum(a.v)) || (Math.max(...b.v) - Math.max(...a.v)));
    return { tile: sorted[0], triple: false, rank: tmSum(sorted[0].v) * 10 + Math.max(...sorted[0].v) };
  }

  /* ============================================================
     10. CAMÉRA (le plateau se recadre tout seul, en douceur)
     ============================================================ */

  function tmComputeCam() {
    const rect = tmBoardEl.getBoundingClientRect();
    const aspect = (rect.width > 10 && rect.height > 10) ? rect.width / rect.height : 1.6;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const cells = S.board.size ? Array.from(S.board.values()) : [{ r: 0, c: 0 }];
    cells.forEach(t => tmCell(t.r, t.c).pts.forEach(p => {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }));
    const pad = TM_W * 1.15;
    minX -= pad; maxX += pad; minY -= pad; maxY += pad;
    let w = Math.max(maxX - minX, TM_W * 6.5), h = Math.max(maxY - minY, TM_H * 4.6);
    if (w / h < aspect) w = h * aspect; else h = w / aspect;
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }

  function tmApplyCam(v) { tmSvg.setAttribute('viewBox', `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.w.toFixed(2)} ${v.h.toFixed(2)}`); }

  function tmFitCamera(instant) {
    const target = tmComputeCam();
    S.camTarget = target;
    if (S.camAnim) cancelAnimationFrame(S.camAnim);
    if (instant) { S.cam = target; tmApplyCam(target); return; }
    const from = Object.assign({}, S.cam);
    const t0 = performance.now(), dur = 480;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      S.cam = { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, w: from.w + (target.w - from.w) * e, h: from.h + (target.h - from.h) * e };
      tmApplyCam(S.cam);
      if (k < 1) S.camAnim = requestAnimationFrame(step); else S.camAnim = null;
    };
    S.camAnim = requestAnimationFrame(step);
  }

  // Coordonnées plateau → pixels dans #tmo-board (d'après la cible de caméra)
  // Le plateau peut être mis à l'échelle de la fenêtre (cadrage de la page Jeux).
  function tmZoom() {
    const c = document.getElementById('game-card');
    return c ? (parseFloat(c.style.zoom) || 1) : 1;
  }
  // Taille du plateau à son échelle à lui (celle des éléments qu'on place dedans).
  function tmBoardSize() {
    const rect = tmBoardEl.getBoundingClientRect(), z = tmZoom();
    return { width: rect.width / z, height: rect.height / z };
  }
  function tmBoardToPx(pt) {
    const v = S.camTarget || S.cam;
    const rect = tmBoardSize();
    const scale = Math.min(rect.width / v.w, rect.height / v.h);
    const offX = (rect.width - v.w * scale) / 2, offY = (rect.height - v.h * scale) / 2;
    return { x: offX + (pt.x - v.x) * scale, y: offY + (pt.y - v.y) * scale, scale };
  }
  function tmClientToBoard(clientX, clientY) {
    const ctm = tmSvg.getScreenCTM();
    if (!ctm) return null;
    const p = tmSvg.createSVGPoint(); p.x = clientX; p.y = clientY;
    return p.matrixTransform(ctm.inverse());
  }

  /* ============================================================
     11. RENDU
     ============================================================ */

  function tmRenderHeader() {
    $('tmo-opp-score').textContent = S.score.c;
    $('tmo-me-score').textContent = S.score.p;
    const n = (x) => x + (x > 1 ? ' tuiles' : ' tuile');
    $('tmo-opp-sub').innerHTML = n(S.hands.c.length) + '<span class="tmo-long"> en main</span>';
    $('tmo-me-sub').innerHTML = n(S.hands.p.length) + '<span class="tmo-long"> en main</span>';
    const myName = tmMyName();
    $('tmo-me-name').innerHTML = `${myName.replace(/[<>&]/g, '')}<span class="tmo-turn-dot"></span>`;
    if(window.CannelleIdentity) window.CannelleIdentity.paint($('tmo-me-avatar')); else $('tmo-me-avatar').textContent = myName === 'Toi' ? 'T' : myName.charAt(0).toUpperCase();
    $('tmo-end-me-head').textContent = myName;
    const playing = S.phase === 'play';
    $('tmo-me').classList.toggle('is-turn', playing && S.turn === 'p');
    $('tmo-opp').classList.toggle('is-turn', playing && S.turn === 'c');
  }

  const TM_ICON_LOCK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
  const TM_ICON_TICK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7"/></svg>`;
  let tmLvlConfirm = null, tmLvlConfirmTimer = null;

  function tmRenderLevels() {
    const pr = tmLoadProgress();
    $('tmo-levels').innerHTML = TM_LEVELS.map((l, i) => {
      const unlocked = tmLevelUnlocked(i, pr);
      const beaten = pr.beaten.includes(l.key);
      const cls = ['tmo-lvl'];
      if (l.key === S.level) cls.push('active');
      if (!unlocked) cls.push('locked');
      if (tmLvlConfirm === l.key) cls.push('confirm');
      const icon = !unlocked ? TM_ICON_LOCK : (beaten ? TM_ICON_TICK : '');
      const sub = tmLvlConfirm === l.key ? 'Recommencer ?'
        : (!unlocked ? 'Verrouillé' : (pr.rewarded.includes(l.key) ? 'Battu' : `${l.reward} Nuggets`));
      return `<button type="button" class="${cls.join(' ')}" data-lvl="${l.key}" title="${l.desc}">`
        + `<span class="tmo-lvl-name">${icon}${l.name}</span><span class="tmo-lvl-sub">${sub}</span></button>`;
    }).join('');
  }

  $('tmo-levels').addEventListener('click', (e) => {
    const btn = e.target.closest('.tmo-lvl');
    if (!btn) return;
    const key = btn.dataset.lvl;
    const i = tmLevelIndex(key);
    const pr = tmLoadProgress();
    if (!tmLevelUnlocked(i, pr)) {
      tmSound('nope');
      btn.classList.remove('nope'); void btn.offsetWidth; btn.classList.add('nope');
      tmStatus(`Bats Cannelle en niveau ${TM_LEVELS[i - 1].name} pour débloquer le niveau ${TM_LEVELS[i].name}.`, 'p');
      return;
    }
    const inProgress = S.phase !== 'over' && S.board.size > 0;
    if (key === S.level && S.phase !== 'over') return;
    if (inProgress && tmLvlConfirm !== key) {
      tmLvlConfirm = key;
      clearTimeout(tmLvlConfirmTimer);
      tmLvlConfirmTimer = setTimeout(() => { tmLvlConfirm = null; tmRenderLevels(); }, 3000);
      tmRenderLevels();
      return;
    }
    tmLvlConfirm = null;
    clearTimeout(tmLvlConfirmTimer);
    pr.selected = key;
    tmSaveProgress(pr);
    tmNewGame();
  });

  function tmBumpScore(who) {
    const el = $(who === 'p' ? 'tmo-me-score' : 'tmo-opp-score');
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }

  let tmOppCountShown = 0;
  function tmRenderOppRack() {
    const el = $('tmo-opp-rack');
    const count = S.hands.c.length;
    let html = '';
    for (let i = 0; i < count; i++) {
      const cls = i >= tmOppCountShown && S.phase === 'play' ? 'tmo-in' : '';
      html += tmDebug.reveal ? tmStandaloneTile(S.hands.c[i].v).replace('<svg ', `<svg class="${cls}" `) : tmStandaloneBack(cls);
    }
    el.classList.toggle('reveal', tmDebug.reveal);
    el.innerHTML = html;
    $('tmo-test-badge').style.display = (tmDebug.reveal || tmDebug.hints) ? '' : 'none';
    tmOppCountShown = count;
  }

  function tmRenderRack() {
    const playable = (tmDebug.hints && S.phase === 'play' && S.turn === 'p') ? tmPlayableIds('p') : null;
    let html = '<span class="tmo-rack-label">Ton chevalet</span>';
    if (!S.hands.p.length) html += '<span class="tmo-rack-empty">Chevalet vide !</span>';
    S.hands.p.forEach(t => {
      const cls = ['tmo-rtile'];
      if (t.id === S.selectedId) cls.push('selected');
      if (S.newRackIds.has(t.id)) cls.push('new');
      if (playable && !playable.has(t.id)) cls.push('dim');
      html += `<div class="${cls.join(' ')}" data-id="${t.id}" title="${t.v.join(' - ')}">${tmStandaloneTile(t.v)}</div>`;
    });
    tmRackEl.innerHTML = html;
    S.newRackIds.clear();
  }

  function tmRenderDeck() {
    const n = S.deck.length;
    $('tmo-deck-count').textContent = n;
    const layers = n === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil(n / 9)));
    let html = '';
    for (let i = 0; i < layers; i++) {
      html += `<div style="position:absolute;left:${2 + i * 1.5}px;top:${12 - i * 4}px;transform:rotate(${(i % 2 ? -1 : 1) * (3 + i)}deg)">${tmStandaloneBack()}</div>`;
    }
    if (!layers) html = `<div style="position:absolute;inset:8px;border:2px dashed rgba(232,201,143,0.35);border-radius:10px"></div>`;
    $('tmo-deck-stack').innerHTML = html;

    const ready = S.phase === 'play' && S.turn === 'p' && n > 0 && S.draws < TM_MAX_DRAWS && !S.forcedId && !S.pending;
    tmDeckBtn.classList.toggle('ready', ready);
    tmDeckBtn.classList.toggle('idle', !ready);
    tmDeckBtn.disabled = !ready;
    $('tmo-deck-cost').textContent = n === 0 ? 'Vide' : (ready ? `−${TM_DRAW_PENALTY} pts · ${S.draws}/${TM_MAX_DRAWS}` : (S.phase === 'play' && S.turn === 'p' && S.draws >= TM_MAX_DRAWS ? `${TM_MAX_DRAWS}/${TM_MAX_DRAWS}` : ''));
  }

  function tmRenderBoard() {
    const tiles = Array.from(S.board.values()).sort((a, b) => a.order - b.order);
    const pizzaSet = new Set(S.pizzas.map(pz => pz.i + ',' + pz.j));
    tmLayerTiles.innerHTML = tiles.map(t => {
      const cls = tmKey(t.r, t.c) === S.newKey ? 'tmo-tile-drop' : '';
      const info = tmCell(t.r, t.c);
      let pk = null;
      info.vk.forEach(([i, j], k) => { if (pk === null && pizzaSet.has(i + ',' + j)) pk = k; });
      return tmTileMarkup(info.pts, t.vals, cls, pk);
    }).join('');
    S.newKey = null;
    $('tmo-board-hint').style.opacity = S.board.size > 2 ? '0' : '1';

    if (S.lastMove && S.board.has(tmKey(S.lastMove.r, S.lastMove.c))) {
      const pts = tmScalePts(tmCell(S.lastMove.r, S.lastMove.c).pts, 0.99);
      tmLayerLast.innerHTML = `<polygon class="${S.lastMove.who === 'p' ? 'tmo-last-p' : 'tmo-last-c'}" points="${tmPtsStr(pts)}"/>`;
    } else tmLayerLast.innerHTML = '';

    tmFitCamera(false);
    tmRenderHighlights();
    tmRenderPreview();
  }

  function tmRenderHighlights() {
    tmLayerHl.innerHTML = '';
    if (S.phase !== 'play' || S.turn !== 'p' || !S.selectedId || S.pending) return;
    const tile = S.hands.p.find(t => t.id === S.selectedId);
    if (!tile) return;
    // Aucune aide : on montre toutes les cases libres, pas seulement celles qui collent
    // (sauf si l'option de test "coups possibles" du mode créateur est activée)
    const places = tmDebug.hints ? Array.from(tmPlacementsFor(tile).values()) : tmCandidates();
    let html = '';
    places.forEach(pl => {
      const pts = tmCell(pl.r, pl.c).pts;
      const s = tmPtsStr(tmScalePts(pts, 0.9));
      const hot = (S.hover && S.hover.r === pl.r && S.hover.c === pl.c ? ' hot' : '') + (tmDebug.hints ? ' gold' : '');
      html += `<polygon class="tmo-cell-hit" data-r="${pl.r}" data-c="${pl.c}" points="${tmPtsStr(pts)}" fill="transparent"/>`
        + `<polygon class="tmo-cell-hl${hot}" points="${s}"/>`;
    });
    tmLayerHl.innerHTML = html;
  }

  function tmRenderPreview() {
    tmLayerPreview.innerHTML = '';
    tmRemovePendingBar();
    let pv = null;
    if (S.pending) pv = { r: S.pending.r, c: S.pending.c, vals: S.pending.opts[S.pending.idx] };
    if (!pv) return;
    const pts = tmCell(pv.r, pv.c).pts;
    tmLayerPreview.innerHTML = tmTileMarkup(pts, pv.vals, 'tmo-preview')
      + `<polygon class="tmo-preview-ring" points="${tmPtsStr(tmScalePts(pts, 0.99))}"/>`;
    if (S.pending) tmShowPendingBar(pts);
  }

  function tmRenderAll() {
    tmRenderHeader();
    tmRenderLevels();
    tmRenderOppRack();
    tmRenderRack();
    tmRenderDeck();
    tmRenderBoard();
  }

  function tmStatus(text, who, thinking) {
    const el = $('tmo-status');
    el.classList.toggle('c', who === 'c');
    $('tmo-status-text').innerHTML = text + (thinking ? ' <span class="tmo-thinking"><i></i><i></i><i></i></span>' : '');
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }

  function tmPopAt(pt, text, cls, delay) {
    setTimeout(() => {
      const px = tmBoardToPx(pt);
      const d = document.createElement('div');
      d.className = 'tmo-pop' + (cls ? ' ' + cls : '');
      if (cls === 'pizza') {
        d.innerHTML = `<svg viewBox="0 0 100 100"><use href="#tmo-pizza-icon"/></svg><span></span>`;
        d.querySelector('span').textContent = text;
      } else d.textContent = text;
      d.style.left = px.x + 'px';
      d.style.top = px.y + 'px';
      tmBoardEl.appendChild(d);
      setTimeout(() => d.remove(), 2100);
    }, delay || 0);
  }
  function tmPopPenalty(who, text) {
    // Pénalité affichée du côté du bon joueur (en bas à droite pour toi, en haut à gauche pour Cannelle)
    const rect = tmBoardSize();
    const d = document.createElement('div');
    d.className = 'tmo-pop neg';
    d.textContent = text;
    d.style.left = (who === 'p' ? rect.width - 80 : 80) + 'px';
    d.style.top = (who === 'p' ? rect.height - 40 : 50) + 'px';
    tmBoardEl.appendChild(d);
    setTimeout(() => d.remove(), 1700);
  }

  function tmFlashBad(r, c) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    g.setAttribute('class', 'tmo-cell-bad');
    g.setAttribute('points', tmPtsStr(tmScalePts(tmCell(r, c).pts, 0.92)));
    tmLayerHex.appendChild(g);
    setTimeout(() => g.remove(), 800);
  }

  function tmFlashHex(i, j) {
    const P = { x: j * TM_W / 2, y: i * TM_H };
    const pts = [];
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 3 * k;
      pts.push({ x: P.x + TM_W * Math.cos(a), y: P.y + TM_W * Math.sin(a) });
    }
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    g.setAttribute('class', 'tmo-pizza-flash');
    g.setAttribute('points', tmPtsStr(pts));
    tmLayerHex.appendChild(g);
    setTimeout(() => g.remove(), 1900);
  }

  /* ---------- Barre "Tourner / Poser / Annuler" ---------- */
  let tmPendingBar = null;
  function tmRemovePendingBar() { if (tmPendingBar) { tmPendingBar.remove(); tmPendingBar = null; } }
  function tmShowPendingBar(pts) {
    const bottom = Math.max(pts[0].y, pts[1].y, pts[2].y);
    const cx = tmCenter(pts).x;
    const px = tmBoardToPx({ x: cx, y: bottom });
    const rect = tmBoardSize();
    const bar = document.createElement('div');
    bar.className = 'tmo-pending';
    bar.innerHTML = `<button type="button" data-a="rot">${TM_ICON_ROTATE}Tourner</button>`
      + `<button type="button" class="ok" data-a="ok">${TM_ICON_CHECK}Poser</button>`
      + `<button type="button" data-a="cancel" aria-label="Annuler">${TM_ICON_CROSS}</button>`;
    let top = px.y + 10;
    if (top > rect.height - 54) top = px.y - px.scale * TM_H - 56;
    bar.style.left = Math.min(Math.max(px.x, 130), rect.width - 130) + 'px';
    bar.style.top = Math.max(6, top) + 'px';
    bar.addEventListener('pointerdown', e => e.stopPropagation());
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'rot') tmPendingRotate();
      else if (a === 'ok') tmPendingConfirm();
      else tmPendingCancel();
    });
    tmBoardEl.appendChild(bar);
    tmPendingBar = bar;
  }

  /* ============================================================
     12. DÉROULEMENT D'UNE PARTIE
     ============================================================ */

  function tmNewGame(starter) {
    S.gen++;
    S.started = true;
    S.level = tmSelectedLevel();
    tmLvlConfirm = null;
    tmCloseOverlays();
    document.querySelectorAll('.tmo-intro, .tmo-pop').forEach(el => el.remove());
    tmRemovePendingBar();

    const deck = [];
    let id = 0;
    for (let a = 0; a <= 5; a++) for (let b = a; b <= 5; b++) for (let c = b; c <= 5; c++) deck.push({ id: 't' + (id++), v: [a, b, c] });
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }

    S.hands = { p: deck.splice(0, TM_HAND), c: deck.splice(0, TM_HAND) };
    S.deck = deck;
    S.board = new Map();
    S.score = { p: 0, c: 0 };
    S.posed = { p: 0, c: 0 };
    S.penalty = { p: 0, c: 0 };
    S.endBonus = { p: 0, c: 0 };
    S.phase = 'intro';
    S.draws = 0; S.passes = 0;
    S.selectedId = null; S.pending = null; S.hover = null;
    S.lastMove = null; S.newKey = null; S.order = 0;
    S.newRackIds = new Set(S.hands.p.map(t => t.id));
    S.pizzas = [];
    S.pizzaCount = { p: 0, c: 0 };
    S.bridgeCount = { p: 0, c: 0 };
    tmOppCountShown = 0;
    tmLayerHex.innerHTML = '';

    let bp = tmBestStart(S.hands.p), bc = tmBestStart(S.hands.c);
    // Mode créateur : on peut imposer qui commence en échangeant les mains
    if ((starter === 'p' && bc.rank > bp.rank) || (starter === 'c' && bp.rank >= bc.rank)) {
      S.hands = { p: S.hands.c, c: S.hands.p };
      S.newRackIds = new Set(S.hands.p.map(t => t.id));
      [bp, bc] = [bc, bp];
    }
    const playerStarts = bp.rank >= bc.rank;
    S.turn = playerStarts ? 'p' : 'c';
    S.forcedId = (playerStarts ? bp : bc).tile.id;

    tmRenderAll();
    tmFitCamera(true);
    tmStatus('Qui a la tuile la plus forte ?', 'p');
    tmShowIntro(bp, bc, playerStarts);
  }

  function tmShowIntro(bp, bc, playerStarts) {
    const anyTriple = bp.triple || bc.triple;
    const tileTxt = (t) => t.v.join('-');
    const starter = playerStarts ? bp : bc;
    let why;
    if (anyTriple) why = playerStarts ? `Tu as le triple le plus fort (${tileTxt(starter.tile)}) : tu commences.` : `Cannelle a le triple le plus fort (${tileTxt(starter.tile)}) : il commence.`;
    else why = playerStarts ? `Personne n'a de triple : ta tuile ${tileTxt(starter.tile)} est la plus forte, tu commences.` : `Personne n'a de triple : Cannelle a la tuile la plus forte (${tileTxt(starter.tile)}), il commence.`;
    const bonus = starter.triple ? (starter.tile.v[0] === 0 ? ' Bonus de départ : +40.' : ' Bonus de départ : +10.') : '';

    const wrap = document.createElement('div');
    wrap.className = 'tmo-intro';
    wrap.innerHTML = `
      <div class="tmo-intro-card">
        <h3>Qui commence ?</h3>
        <p>Niveau <b>${tmLevel(S.level).name}</b> · le plus haut triple ouvre la partie.</p>
        <div class="tmo-intro-duel">
          <div class="tmo-intro-side ${playerStarts ? 'win' : ''}">
            <div class="tmo-intro-crown">Commence</div>
            ${tmStandaloneTile(bp.tile.v)}
            <span>${tmMyName().replace(/[<>&]/g, '')}</span>
          </div>
          <div class="tmo-intro-side ${playerStarts ? '' : 'win'}">
            <div class="tmo-intro-crown">Commence</div>
            ${tmStandaloneTile(bc.tile.v)}
            <span>Cannelle</span>
          </div>
        </div>
        <p>${why}${bonus}</p>
        <div class="tmo-modal-btns" style="margin-top:14px"><button class="tmo-mbtn" type="button">C'est parti</button></div>
      </div>`;
    tmBoardEl.appendChild(wrap);
    let done = false;
    const go = () => {
      if (done) return; done = true;
      wrap.classList.add('out');
      setTimeout(() => wrap.remove(), 350);
      S.phase = 'play';
      tmStartTurn();
    };
    wrap.querySelector('button').addEventListener('click', () => { tmCtx(); go(); });
    tmLater(go, 4200);
  }

  function tmStartTurn() {
    if (S.phase !== 'play') return;
    S.draws = 0;
    S.selectedId = null; S.pending = null; S.hover = null;
    if (S.turn === 'c') {
      tmRenderAll();
      tmStatus('Cannelle réfléchit', 'c', true);
      tmLater(tmAiStep, 900 + Math.random() * 700);
      return;
    }
    if (S.forcedId) {
      const t = S.hands.p.find(x => x.id === S.forcedId);
      S.selectedId = S.forcedId;
      tmRenderAll();
      tmStatus(`À toi ! Pose ton ${t ? t.v.join('-') : ''} au centre du tapis pour ouvrir la partie.`, 'p');
      return;
    }
    tmPlayerCheck(true);
  }

  // Aucune aide : on ne dit jamais si une tuile va quelque part.
  // Le jeu n'intervient que quand il n'y a vraiment plus rien à faire
  // (pioche vide ou 3 pioches faites, et aucune pose possible).
  function tmPlayerCheck(fresh) {
    tmRenderAll();
    const canPlay = tmPlayableIds('p').size > 0;
    const canDraw = S.deck.length > 0 && S.draws < TM_MAX_DRAWS;
    if (!canPlay && !canDraw) {
      const why = S.draws >= TM_MAX_DRAWS ? `Aucune tuile ne va après ${TM_MAX_DRAWS} pioches` : 'La pioche est vide et aucune de tes tuiles ne va';
      tmStatus(`${why} : tu passes ton tour (−${TM_PASS_PENALTY}).`, 'p');
      tmLater(() => tmPass('p'), 1700);
      return;
    }
    if (fresh) tmStatus('À toi de jouer ! Pose une tuile ou pioche.', 'p');
    else if (canDraw) tmStatus(`Tu as pioché (${S.draws}/${TM_MAX_DRAWS}). Pose une tuile ou pioche encore.`, 'p');
    else tmStatus(`Plus de pioche possible ce tour : à toi de trouver où poser.`, 'p');
  }

  function tmDraw(who) {
    const tile = S.deck.pop();
    if (!tile) return null;
    S.hands[who].push(tile);
    S.score[who] -= TM_DRAW_PENALTY;
    S.penalty[who] -= TM_DRAW_PENALTY;
    S.draws++;
    if (who === 'p') S.newRackIds.add(tile.id);
    const st = $('tmo-deck-stack');
    st.classList.remove('pop'); void st.offsetWidth; st.classList.add('pop');
    tmSound('draw');
    tmPopPenalty(who, `−${TM_DRAW_PENALTY}`);
    tmBumpScore(who);
    return tile;
  }

  function tmPass(who) {
    if (S.phase !== 'play') return;
    S.score[who] -= TM_PASS_PENALTY;
    S.penalty[who] -= TM_PASS_PENALTY;
    S.passes++;
    tmSound('pass');
    tmPopPenalty(who, `Passe −${TM_PASS_PENALTY}`);
    tmBumpScore(who);
    tmRenderHeader();
    if (who === 'c') tmStatus(`Cannelle ne peut pas jouer : il passe son tour (−${TM_PASS_PENALTY}).`, 'c');
    if (S.deck.length === 0 && S.passes >= 2) { tmLater(() => tmEndRound('blocked'), 1200); return; }
    tmLater(() => { S.turn = who === 'p' ? 'c' : 'p'; tmStartTurn(); }, 1300);
  }

  // Applique une pose sur l'état (points, pizzas…) sans aucun effet visuel
  function tmApplyCore(who, tileId, r, c, vals) {
    const hand = S.hands[who];
    const idx = hand.findIndex(t => t.id === tileId);
    if (idx === -1) return null;
    const ev = tmEvaluate(vals, r, c, S.board.size === 0);
    hand.splice(idx, 1);
    S.board.set(tmKey(r, c), { r, c, vals, who, order: S.order++ });
    ev.hexes.forEach(h => S.pizzas.push({ i: h.i, j: h.j, who }));
    S.pizzaCount[who] += ev.hexes.length;
    if (ev.bridge) S.bridgeCount[who]++;
    S.score[who] += ev.total;
    S.posed[who] += ev.total;
    S.passes = 0;
    S.forcedId = null;
    return ev;
  }

  function tmPlace(who, tileId, r, c, vals) {
    if (S.phase !== 'play') return;
    const ev = tmApplyCore(who, tileId, r, c, vals);
    if (!ev) return;
    const hand = S.hands[who];
    S.selectedId = null; S.pending = null; S.hover = null;
    S.lastMove = { who, r, c };
    S.newKey = tmKey(r, c);
    tmRenderAll();
    tmSound('place');
    tmBumpScore(who);

    const center = tmCenter(tmCell(r, c).pts);
    tmPopAt(center, '+' + ev.base, '', 80);
    let delay = 450;
    if (ev.startBonus) { tmPopAt({ x: center.x, y: center.y - TM_H * 0.5 }, `Départ en triple +${ev.startBonus}`, 'bonus', delay); delay += 500; }
    if (ev.bridge) { tmPopAt({ x: center.x, y: center.y - TM_H * 0.5 }, `Pont +${TM_BRIDGE}`, 'bonus', delay); delay += 500; }
    ev.hexes.forEach(h => {
      tmFlashHex(h.i, h.j);
      tmPopAt({ x: h.j * TM_W / 2, y: h.i * TM_H }, `Pizza ! +${TM_PIZZA}`, 'pizza', delay);
      delay += 600;
    });
    if (ev.hexes.length) setTimeout(() => tmSound('pizza'), 300);
    else if (ev.bridge || ev.startBonus) setTimeout(() => tmSound('bonus'), 350);
    // Stats lues par la page Défis : pizzas de la joueuse, pont + pizza dans une même partie
    if (who === 'p' && (ev.hexes.length || ev.bridge)) {
      const st = tmLoadStats();
      st.pizzas += ev.hexes.length;
      if (S.pizzaCount.p > 0 && S.bridgeCount.p > 0) st.combo = true;
      tmSaveStats(st);
    }
    if (who === 'p' && ev.hexes.length && typeof window.cannelleUnlockPhoto === 'function') {
      setTimeout(() => { try { window.cannelleUnlockPhoto(TM_SECRET_PHOTO); } catch (e) { /* silencieux */ } }, 1400);
    }

    const bonusTxt = [ev.startBonus ? 'départ en triple' : '', ev.bridge ? 'pont' : '', ev.hexes.length ? (ev.hexes.length > 1 ? ev.hexes.length + ' pizzas' : 'pizza') : ''].filter(Boolean).join(' + ');
    const who1 = who === 'p' ? 'Tu poses' : 'Cannelle pose';
    tmStatus(`${who1} ${vals.join('-')} : +${ev.total}${bonusTxt ? ' (' + bonusTxt + ' !)' : ''}`, who);

    if (hand.length === 0) { tmLater(() => tmEndRound(who), 1300); return; }
    tmLater(() => { S.turn = who === 'p' ? 'c' : 'p'; tmStartTurn(); }, who === 'p' ? 950 : 1250);
  }

  /* ---------- IA de Cannelle ---------- */
  // Nombre de cases libres qui fermeraient une pizza (menace laissée à l'adversaire)
  function tmPizzaThreats() {
    let n = 0;
    tmCandidates().forEach(({ r, c }) => {
      const info = tmCell(r, c);
      if (info.vk.some(([i, j]) => tmCellsAroundVertex(i, j).filter(([rr, cc]) => S.board.has(tmKey(rr, cc))).length === 5)) n++;
    });
    return n;
  }

  // Choix du coup selon le niveau :
  //  - chiot    : un coup au hasard parmi ceux qui vont
  //  - normal   : la tuile qui rapporte le plus, sans penser aux bonus
  //  - ruse     : le coup qui rapporte le plus (bonus compris)
  //  - champion : pareil, mais il évite de laisser des pizzas toutes prêtes
  function tmBestMove(who, level) {
    level = level || 'ruse';
    const hand = S.hands[who];
    const tiles = S.forcedId ? hand.filter(t => t.id === S.forcedId) : hand;
    const moves = [];
    tiles.forEach(t => {
      tmPlacementsFor(t).forEach(pl => {
        pl.opts.forEach(vals => moves.push({ t, r: pl.r, c: pl.c, vals }));
      });
    });
    if (!moves.length) return null;
    const pick = (m) => ({ id: m.t.id, r: m.r, c: m.c, vals: m.vals });
    if (level === 'chiot') return pick(moves[Math.floor(Math.random() * moves.length)]);
    moves.forEach(m => {
      const ev = tmEvaluate(m.vals, m.r, m.c, S.board.size === 0);
      m.ev = ev;
      m.score = level === 'normal' ? ev.base + Math.random() * 9 : ev.total + tmSum(m.t.v) * 0.35 + Math.random() * 3;
    });
    moves.sort((a, b) => b.score - a.score);
    if (level !== 'champion') return pick(moves[0]);

    // Champion : il réfléchit un coup plus loin. Pour ses meilleurs coups, il
    // regarde la meilleure réponse possible de l'adversaire (pizzas comprises),
    // garde des tuiles jouables pour la suite et n'offre aucune pizza.
    const opp = who === 'p' ? 'c' : 'p';
    const before = tmPizzaThreats();
    let best = null, bestScore = -Infinity;
    moves.slice(0, 12).forEach(m => {
      const k = tmKey(m.r, m.c);
      const hand = S.hands[who];
      const idx = hand.indexOf(m.t);
      hand.splice(idx, 1);
      S.board.set(k, { r: m.r, c: m.c, vals: m.vals, who, order: -1 });
      let reply = 0;
      S.hands[opp].forEach(t => tmPlacementsFor(t).forEach(pl => pl.opts.forEach(vals => {
        const e = tmEvaluate(vals, pl.r, pl.c, false);
        if (e.total > reply) reply = e.total;
      })));
      const oppStuck = S.hands[opp].length > 0 && reply === 0;
      const myNext = hand.filter(t => tmPlacementsFor(t).size > 0).length;
      const threats = Math.max(0, tmPizzaThreats() - before);
      S.board.delete(k);
      hand.splice(idx, 0, m.t);
      const goingOut = hand.length === 1 ? 60 : 0;
      const score = m.ev.total + tmSum(m.t.v) * 0.5 - reply * 0.9 + (oppStuck ? 25 : 0) + myNext * 3 - threats * 20 + goingOut + Math.random();
      if (score > bestScore) { bestScore = score; best = m; }
    });
    return pick(best);
  }

  function tmAiStep() {
    if (S.phase !== 'play' || S.turn !== 'c') return;
    // Le Chiot "ne voit pas" parfois ses coups et pioche pour rien
    const distractChance = S.level === 'chiot' ? 0.5 : (S.level === 'normal' ? 0.3 : 0);
    const distracted = !S.forcedId && S.deck.length > 0 && S.draws < TM_MAX_DRAWS && Math.random() < distractChance;
    const best = distracted ? null : tmBestMove('c', S.level);
    if (best) { tmPlace('c', best.id, best.r, best.c, best.vals); return; }

    if (S.deck.length > 0 && S.draws < TM_MAX_DRAWS) {
      tmDraw('c');
      tmRenderOppRack(); tmRenderDeck(); tmRenderHeader();
      tmStatus(`Cannelle pioche (−${TM_DRAW_PENALTY}) · ${S.draws}/${TM_MAX_DRAWS}`, 'c', true);
      tmLater(tmAiStep, 850);
      return;
    }
    tmPass('c');
  }

  /* ---------- Actions de la joueuse ---------- */
  function tmSelect(id) {
    if (S.phase !== 'play' || S.turn !== 'p') return;
    if (S.forcedId && id !== S.forcedId) {
      tmNope(id);
      tmStatus('La partie s\'ouvre obligatoirement avec ta tuile de départ (celle qui est soulevée).', 'p');
      return;
    }
    S.pending = null; S.hover = null;
    S.selectedId = (S.selectedId === id && !S.forcedId) ? null : id;
    tmSound('select');
    tmRenderRack();
    tmRenderHighlights();
    tmRenderPreview();
    if (S.selectedId && !S.forcedId) tmStatus('Clique l\'endroit où la poser (ou fais-la glisser).', 'p');
  }

  function tmNope(id) {
    tmSound('nope');
    const el = tmRackEl.querySelector(`.tmo-rtile[data-id="${id}"]`);
    if (el) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); }
  }

  function tmTryPlaceAt(tileId, r, c) {
    const tile = S.hands.p.find(t => t.id === tileId);
    if (!tile) return false;
    const pl = tmPlacementsFor(tile).get(tmKey(r, c));
    if (!pl) {
      tmFlashBad(r, c);
      tmNope(tileId);
      tmStatus('Ça ne colle pas ici : les chiffres qui se touchent doivent être identiques.', 'p');
      return false;
    }
    if (pl.opts.length === 1) { tmPlace('p', tileId, r, c, pl.opts[0]); return true; }
    S.pending = { id: tileId, r, c, opts: pl.opts, idx: 0 };
    S.hover = null;
    tmRenderHighlights();
    tmRenderPreview();
    tmStatus(`Plusieurs sens possibles : « Tourner » puis « Poser ».`, 'p');
    return true;
  }
  function tmPendingRotate() {
    if (!S.pending) return;
    S.pending.idx = (S.pending.idx + 1) % S.pending.opts.length;
    tmSound('select');
    tmRenderPreview();
  }
  function tmPendingConfirm() {
    if (!S.pending) return;
    const p = S.pending;
    tmPlace('p', p.id, p.r, p.c, p.opts[p.idx]);
  }
  function tmPendingCancel() {
    S.pending = null;
    tmRenderHighlights();
    tmRenderPreview();
    tmStatus('Choisis un autre endroit pour cette tuile.', 'p');
  }

  // Clic sur un emplacement libre du plateau
  tmLayerHl.addEventListener('click', (e) => {
    const hit = e.target.closest('.tmo-cell-hit');
    if (!hit || !S.selectedId) return;
    tmTryPlaceAt(S.selectedId, +hit.dataset.r, +hit.dataset.c);
  });
  // Clic sur la tuile en attente : la tourner
  tmSvg.addEventListener('click', (e) => {
    if (!S.pending || e.target.closest('.tmo-cell-hit')) return;
    const pt = tmClientToBoard(e.clientX, e.clientY);
    if (!pt) return;
    const c = tmCenter(tmCell(S.pending.r, S.pending.c).pts);
    if (Math.hypot(pt.x - c.x, pt.y - c.y) < TM_INR * 1.2) tmPendingRotate();
  });

  /* ---------- Glisser-déposer (souris + tactile) ---------- */
  let tmDrag = null;

  tmRackEl.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.tmo-rtile');
    if (!el || e.button > 0) return;
    tmCtx();
    tmDrag = { id: el.dataset.id, x0: e.clientX, y0: e.clientY, active: false, ghost: null };
    document.addEventListener('pointermove', tmOnDragMove);
    document.addEventListener('pointerup', tmOnDragEnd);
    document.addEventListener('pointercancel', tmOnDragEnd);
  });

  function tmBeginDrag() {
    const d = tmDrag;
    if (S.phase !== 'play' || S.turn !== 'p') return false;
    if (S.forcedId && d.id !== S.forcedId) { tmSelect(d.id); return false; }
    if (S.selectedId !== d.id) { S.selectedId = d.id; S.pending = null; tmRenderRack(); tmRenderHighlights(); tmRenderPreview(); }
    const tile = S.hands.p.find(t => t.id === d.id);
    if (!tile) return false;
    const rackEl = tmRackEl.querySelector(`.tmo-rtile[data-id="${d.id}"]`);
    if (rackEl) rackEl.classList.add('dragging');
    const scale = (tmBoardToPx({ x: 0, y: 0 }).scale || 1) * tmZoom(); // la tuile qu'on traîne a la taille vue à l'écran
    const w = Math.max(56 * tmZoom(), Math.min(130, TM_W * scale * 1.12));
    const g = document.createElement('div');
    g.className = 'tmo-ghost';
    g.style.width = w + 'px';
    g.style.height = (w * (TM_H + 14) / 112) + 'px';
    g.innerHTML = tmStandaloneTile(tile.v);
    document.body.appendChild(g);
    d.ghost = g; d.active = true; d.places = tmCandidates();
    tmSound('select');
    return true;
  }

  function tmOnDragMove(e) {
    const d = tmDrag;
    if (!d) return;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 7) return;
      if (!tmBeginDrag()) { tmCleanupDrag(); return; }
    }
    e.preventDefault();
    d.ghost.style.left = e.clientX + 'px';
    d.ghost.style.top = e.clientY + 'px';
    const pt = tmClientToBoard(e.clientX, e.clientY);
    const r = tmBoardEl.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    let target = null;
    if (pt && inside) {
      let best = Infinity;
      d.places.forEach(pl => {
        const c = tmCenter(tmCell(pl.r, pl.c).pts);
        const dist = Math.hypot(c.x - pt.x, c.y - pt.y);
        if (dist < best) { best = dist; target = pl; }
      });
      if (best > TM_W * 0.85) target = null;
    }
    const prev = S.hover;
    S.hover = target ? { r: target.r, c: target.c } : null;
    if ((prev && !S.hover) || (!prev && S.hover) || (prev && S.hover && (prev.r !== S.hover.r || prev.c !== S.hover.c))) {
      tmRenderHighlights();
      tmRenderPreview();
    }
  }

  function tmOnDragEnd() {
    const d = tmDrag;
    if (!d) return;
    if (d.active) {
      const hv = S.hover;
      S.hover = null;
      tmCleanupDrag();
      if (hv && tmTryPlaceAt(d.id, hv.r, hv.c)) return;
      tmRenderRack(); tmRenderHighlights(); tmRenderPreview();
      if (!hv) tmStatus('Lâche la tuile sur un emplacement libre, contre une tuile du tapis.', 'p');
      return;
    }
    tmCleanupDrag();
    tmSelect(d.id);
  }

  function tmCleanupDrag() {
    document.removeEventListener('pointermove', tmOnDragMove);
    document.removeEventListener('pointerup', tmOnDragEnd);
    document.removeEventListener('pointercancel', tmOnDragEnd);
    if (tmDrag && tmDrag.ghost) tmDrag.ghost.remove();
    const el = tmRackEl.querySelector('.tmo-rtile.dragging');
    if (el) el.classList.remove('dragging');
    tmDrag = null;
  }

  /* ---------- Pioche ---------- */
  tmDeckBtn.addEventListener('click', () => {
    if (S.phase !== 'play' || S.turn !== 'p' || S.forcedId) return;
    if (S.pending || !S.deck.length || S.draws >= TM_MAX_DRAWS) return;
    S.selectedId = null;
    tmDraw('p');
    tmPlayerCheck(false);
  });

  /* ---------- Clavier : R tourner, Entrée poser, Échap annuler ---------- */
  document.addEventListener('keydown', (e) => {
    if (!tmPanel.classList.contains('active') || !S.pending) return;
    if (e.key === 'r' || e.key === 'R') { e.preventDefault(); tmPendingRotate(); }
    else if (e.key === 'Enter') { e.preventDefault(); tmPendingConfirm(); }
    else if (e.key === 'Escape') { e.preventDefault(); tmPendingCancel(); }
  });

  /* ============================================================
     13. FIN DE MANCHE
     ============================================================ */

  function tmLoadStats() {
    const base = { played: 0, wins: 0, losses: 0, draws: 0, best: 0, pizzas: 0, streak: 0, bestStreak: 0, combo: false };
    try { return Object.assign(base, JSON.parse(localStorage.getItem(TM_STATS_KEY) || '{}') || {}); }
    catch (e) { return base; }
  }
  function tmSaveStats(st) { try { localStorage.setItem(TM_STATS_KEY, JSON.stringify(st)); } catch (e) { /* silencieux */ } }

  function tmEndRound(result) {
    if (S.phase === 'over') return;
    S.phase = 'over';
    S.selectedId = null; S.pending = null; S.hover = null;
    const handP = tmHandSum('p'), handC = tmHandSum('c');
    let sub;
    if (result === 'p') {
      S.endBonus.p = TM_OUT_BONUS + handC;
      sub = `Chevalet vidé en premier : +${TM_OUT_BONUS} et les ${handC} points restants de Cannelle.`;
    } else if (result === 'c') {
      S.endBonus.c = TM_OUT_BONUS + handP;
      sub = `Cannelle a vidé son chevalet en premier : +${TM_OUT_BONUS} et tes ${handP} points restants.`;
    } else {
      if (handP < handC) { S.endBonus.p = handC - handP; sub = `Plus personne ne peut jouer. Tu as le moins de points en main : +${handC - handP}.`; }
      else if (handC < handP) { S.endBonus.c = handP - handC; sub = `Plus personne ne peut jouer. Cannelle a le moins de points en main : +${handP - handC}.`; }
      else sub = 'Plus personne ne peut jouer, et vos mains valent autant.';
    }
    S.score.p += S.endBonus.p;
    S.score.c += S.endBonus.c;
    tmRenderAll();
    if (S.endBonus.p) tmBumpScore('p');
    if (S.endBonus.c) tmBumpScore('c');

    const outcome = S.score.p > S.score.c ? 'win' : (S.score.p < S.score.c ? 'lose' : 'draw');
    tmStatus(outcome === 'win' ? 'Manche terminée : tu gagnes !' : outcome === 'lose' ? 'Manche terminée : Cannelle gagne.' : 'Manche terminée : égalité parfaite.', outcome === 'lose' ? 'c' : 'p');

    const st = tmLoadStats();
    st.played++;
    if (outcome === 'win') st.wins++; else if (outcome === 'lose') st.losses++; else st.draws++;
    st.streak = outcome === 'win' ? st.streak + 1 : 0;
    st.bestStreak = Math.max(st.bestStreak, st.streak);
    const newBest = outcome === 'win' && S.score.p > st.best;
    if (S.score.p > st.best) st.best = S.score.p;
    tmSaveStats(st);

    const reward = tmLevelReward(outcome);
    tmLater(() => tmShowEnd(outcome, sub, st, newBest, reward), 1100);
  }

  // Récompense du niveau : une seule fois par niveau, à la 1re victoire
  function tmLevelReward(outcome) {
    const pr = tmLoadProgress();
    const i = tmLevelIndex(S.level);
    const lvl = TM_LEVELS[i];
    const next = TM_LEVELS[i + 1];
    const res = { level: lvl, next: null, nuggets: 0, already: pr.rewarded.includes(lvl.key), photo: false, outcome };
    if (outcome !== 'win') return res;
    if (!pr.beaten.includes(lvl.key)) {
      pr.beaten.push(lvl.key);
      if (next) res.next = next;
    }
    if (!pr.rewarded.includes(lvl.key)) {
      pr.rewarded.push(lvl.key);
      res.nuggets = lvl.reward;
      if (typeof window.cannelleEarnNuggets === 'function') {
        try { window.cannelleEarnNuggets(lvl.reward, `Triomino : niveau ${lvl.name} battu`); } catch (e) { /* silencieux */ }
      }
    }
    if (lvl.key === 'champion' && typeof window.cannelleUnlockPhoto === 'function') {
      // La victoire Champion ne débloque plus de photo secrète (les cartes viennent des boosters)
      res.photo = false;
      setTimeout(() => { try { window.cannelleUnlockPhoto(TM_CHAMPION_PHOTO); } catch (e) { /* silencieux */ } }, 1600);
    }
    // On propose directement le niveau suivant pour la prochaine partie
    if (res.next) pr.selected = res.next.key;
    tmSaveProgress(pr);
    tmRenderLevels();
    return res;
  }

  function tmAlbumHas(key) {
    try { return (JSON.parse(localStorage.getItem('cannelleAlbumUnlocked') || '[]') || []).includes(key); }
    catch (e) { return false; }
  }

  function tmRewardHtml(rw) {
    if (!rw) return '';
    const nug = (typeof NUGGET_SVG !== 'undefined') ? NUGGET_SVG : '';
    const lines = [];
    if (rw.outcome === 'win') {
      if (rw.nuggets) lines.push(`<b>+${rw.nuggets} Nuggets</b> : niveau ${rw.level.name} battu pour la première fois !`);
      else lines.push(`Niveau ${rw.level.name} déjà battu : sa récompense a déjà été gagnée.`);
      if (rw.next) lines.push(`Nouveau niveau débloqué : <b>${rw.next.name}</b> (${rw.next.reward} Nuggets à la clé).`);
      return `<div class="tmo-reward${rw.nuggets || rw.next || rw.photo ? '' : ' muted'}"><span class="tmo-reward-ico">${nug}</span><span>${lines.join('<br>')}</span></div>`;
    }
    if (!rw.already) return `<div class="tmo-reward muted"><span class="tmo-reward-ico">${nug}</span><span>Gagne en niveau ${rw.level.name} pour remporter <b>${rw.level.reward} Nuggets</b>.</span></div>`;
    return '';
  }

  function tmShowEnd(outcome, sub, st, newBest, reward) {
    $('tmo-end-reward').innerHTML = tmRewardHtml(reward);
    const badge = $('tmo-end-badge');
    badge.className = 'tmo-result-badge' + (outcome === 'lose' ? ' lose' : '');
    badge.innerHTML = outcome === 'win' ? TM_ICON_TROPHY : (outcome === 'draw' ? TM_ICON_HANDSHAKE : `<svg viewBox="0 0 100 100" width="46" height="46"><use href="#tmo-paw" fill="#8B5A2B"/></svg>`);
    $('tmo-end-title').textContent = outcome === 'win' ? 'Victoire !' : outcome === 'lose' ? 'Cannelle l\'emporte' : 'Égalité !';
    $('tmo-end-sub').textContent = sub;
    const f = (n) => n > 0 ? `<span class="pos">+${n}</span>` : n < 0 ? `<span class="neg">${n}</span>` : '0';
    $('tmo-end-body').innerHTML = `
      <tr><td>Tuiles posées et bonus</td><td>${f(S.posed.p)}</td><td>${f(S.posed.c)}</td></tr>
      <tr><td>Pioches et passes</td><td>${f(S.penalty.p)}</td><td>${f(S.penalty.c)}</td></tr>
      <tr><td>Pizzas</td><td>${S.pizzaCount.p}</td><td>${S.pizzaCount.c}</td></tr>
      <tr><td>Fin de manche</td><td>${f(S.endBonus.p)}</td><td>${f(S.endBonus.c)}</td></tr>
      <tr class="total"><td>Total</td><td>${S.score.p}</td><td>${S.score.c}</td></tr>`;
    $('tmo-end-stats').textContent = `${newBest ? 'Nouveau record ! · ' : ''}${st.streak >= 2 ? st.streak + ' victoires d\'affilée · ' : ''}Victoires ${st.wins} · Défaites ${st.losses}${st.draws ? ' · Égalités ' + st.draws : ''} · Record ${st.best} pts`;
    $('tmo-end-overlay').classList.add('active');
    if (outcome === 'win') {
      tmSound('win');
      if (typeof launchConfetti === 'function') { try { launchConfetti(70); } catch (e) { /* silencieux */ } }
    } else if (outcome === 'lose') tmSound('lose');
  }

  function tmCloseOverlays() {
    $('tmo-end-overlay').classList.remove('active');
    $('tmo-rules-overlay').classList.remove('active');
  }

  $('tmo-end-replay').addEventListener('click', () => { tmCloseOverlays(); tmNewGame(); });  // (sans argument)
  $('tmo-end-view').addEventListener('click', () => $('tmo-end-overlay').classList.remove('active'));
  $('tmo-end-overlay').addEventListener('click', (e) => { if (e.target.id === 'tmo-end-overlay') $('tmo-end-overlay').classList.remove('active'); });

  /* ============================================================
     14. BOUTONS, RÈGLES, ACTIVATION DU PANNEAU
     ============================================================ */

  const tmRulesOpen = () => $('tmo-rules-overlay').classList.add('active');
  const tmRulesClose = () => $('tmo-rules-overlay').classList.remove('active');
  $('tmo-rules-btn').addEventListener('click', tmRulesOpen);
  $('tmo-rules-close').addEventListener('click', tmRulesClose);
  $('tmo-rules-ok').addEventListener('click', tmRulesClose);
  $('tmo-rules-overlay').addEventListener('click', (e) => { if (e.target.id === 'tmo-rules-overlay') tmRulesClose(); });

  // "Nouvelle partie" en cours de manche : un second clic pour confirmer
  let tmConfirmTimer = null;
  $('tmo-new-btn').addEventListener('click', () => {
    const btn = $('tmo-new-btn');
    const inProgress = S.phase === 'play' && S.board.size > 0;
    if (inProgress && !btn.classList.contains('warn')) {
      btn.classList.add('warn');
      btn.querySelector('span').textContent = 'Abandonner la manche ?';
      clearTimeout(tmConfirmTimer);
      tmConfirmTimer = setTimeout(() => { btn.classList.remove('warn'); btn.querySelector('span').textContent = 'Nouvelle partie'; }, 3000);
      return;
    }
    clearTimeout(tmConfirmTimer);
    btn.classList.remove('warn');
    btn.querySelector('span').textContent = 'Nouvelle partie';
    tmNewGame();
  });

  // Compatibilité : common.js peut appeler resetTriomino() via le bouton "Rejouer" partagé
  window.resetTriomino = () => tmNewGame();

  // Le panneau devient actif via openGame('triomino') dans common.js :
  // on élargit la carte, on lance la 1re partie, on recadre le plateau.
  function tmOnPanelToggle() {
    const active = tmPanel.classList.contains('active');
    tmGameCard.classList.toggle('theme-triomino', active);
    if (!active) { tmCleanupDrag(); return; }
    if (!S.started) { requestAnimationFrame(() => tmNewGame()); return; }
    requestAnimationFrame(() => { tmFitCamera(true); tmRenderPreview(); });
  }
  new MutationObserver(tmOnPanelToggle).observe(tmPanel, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('resize', () => {
    if (!tmPanel.classList.contains('active')) return;
    tmFitCamera(true);
    tmRenderPreview();
  });


  /* ============================================================
     15. OUTILS DU MODE CRÉATEUR (onglet "Triomino")
     Rien de tout ça n'est visible côté visiteuse : ces fonctions ne
     sont appelées que depuis le panneau du mode créateur.
     ============================================================ */

  function tmFullDeck() {
    const deck = [];
    let id = 0;
    for (let a = 0; a <= 5; a++) for (let b = a; b <= 5; b++) for (let c = b; c <= 5; c++) deck.push({ id: 'x' + (id++), v: [a, b, c] });
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    return deck;
  }
  // Valeur d'un sommet dans les scénarios (garantit des tuiles qui se raccordent)
  function tmTestVertex(i, j) { return ((i * 5 + j * 3) % 6 + 6) % 6; }
  function tmTestVals(r, c) { return tmCell(r, c).vk.map(([i, j]) => tmTestVertex(i, j)); }
  let tmTestId = 0;
  function tmT(v) { return { id: 'z' + (tmTestId++), v: v.slice() }; }
  function tmPickNo(pool, n, forbidden) {
    const out = [];
    for (let i = 0; i < pool.length && out.length < n; i++) {
      if (!pool[i].v.some(d => forbidden.includes(d))) { out.push(pool[i]); pool.splice(i, 1); i--; }
    }
    return out;
  }
  function tmShuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function tmTestReset() {
    S.gen++;
    S.started = true;
    tmCloseOverlays();
    document.querySelectorAll('.tmo-intro, .tmo-pop').forEach(el => el.remove());
    tmRemovePendingBar();
    tmCleanupDrag();
  }

  // Installe un plateau de test et donne la main au bon joueur
  function tmTestLoad(cfg) {
    tmTestReset();
    S.board = new Map(); S.order = 0;
    (cfg.board || []).forEach(t => S.board.set(tmKey(t.r, t.c), { r: t.r, c: t.c, vals: t.vals, who: t.who || 'c', order: S.order++ }));
    S.hands = { p: cfg.handP, c: cfg.handC };
    S.deck = cfg.deck;
    S.score = { p: cfg.score ? cfg.score.p : 0, c: cfg.score ? cfg.score.c : 0 };
    S.posed = { p: S.score.p, c: S.score.c };
    S.penalty = { p: 0, c: 0 };
    S.endBonus = { p: 0, c: 0 };
    S.pizzas = []; S.pizzaCount = { p: 0, c: 0 }; S.bridgeCount = { p: 0, c: 0 };
    S.level = tmSelectedLevel();
    S.phase = 'play'; S.turn = cfg.turn || 'p';
    S.draws = 0; S.passes = 0; S.forcedId = null;
    S.selectedId = null; S.pending = null; S.hover = null;
    S.lastMove = null; S.newKey = null;
    S.newRackIds = new Set(S.hands.p.map(t => t.id));
    tmOppCountShown = S.hands.c.length;
    tmLayerHex.innerHTML = '';
    tmRenderAll();
    tmFitCamera(true);
    tmStartTurn();
    if (cfg.note && S.turn === 'p' && S.phase === 'play') tmStatus(cfg.note, 'p');
  }

  const TM_TEST_HEX = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [0, 3], [1, 3]];   // pizza autour du sommet (1,2), il manque (1,1)

  function tmScenarioPizza(who) {
    const pool = tmFullDeck();
    const board = TM_TEST_HEX.map(([r, c]) => ({ r, c, vals: tmTestVals(r, c) }));
    const key = tmT(tmTestVals(1, 1));
    const others = pool.splice(0, 5);
    const handP = who === 'p' ? tmShuffle([key].concat(others.slice(0, 4))) : others.slice(0, 5);
    const handC = who === 'c' ? [key].concat(pool.splice(0, 4)) : pool.splice(0, 5);
    tmTestLoad({
      board, handP, handC, deck: pool.slice(0, 24), turn: who, score: { p: 40, c: 40 },
      note: 'Test pizza : une tuile de ton chevalet ferme l\'hexagone du milieu. À toi de la trouver !'
    });
  }

  function tmScenarioBridge() {
    const pool = tmFullDeck();
    const cells = [[1, 2], [1, 3], [2, 3], [2, 2], [3, 2], [3, 1], [3, 0], [2, 0]];
    const board = cells.map(([r, c]) => ({ r, c, vals: tmTestVals(r, c) }));
    const key = tmT(tmTestVals(1, 1));
    tmTestLoad({
      board, handP: tmShuffle([key].concat(pool.splice(0, 4))), handC: pool.splice(0, 5), deck: pool.slice(0, 24),
      turn: 'p', score: { p: 30, c: 30 },
      note: 'Test pont : pose une tuile dans l\'encoche en haut à gauche de l\'anneau, pointe contre la tuile du bas.'
    });
  }

  function tmScenarioNoMove(blocked) {
    const pool = tmFullDeck().filter(t => !(t.v[0] === 5 && t.v[1] === 5 && t.v[2] === 5));
    const board = [{ r: 0, c: 0, vals: [5, 5, 5] }];
    const handP = tmPickNo(pool, blocked ? 3 : 5, [5]);
    const withFive = pool.filter(t => t.v.includes(5));
    const handC = blocked ? tmPickNo(pool, 4, [5]) : withFive.slice(0, 4);
    handC.forEach(t => { const i = pool.indexOf(t); if (i !== -1) pool.splice(i, 1); });
    let deck = [];
    if (!blocked) {
      const noFive = tmPickNo(pool, 3, [5]);       // les 3 prochaines pioches ne vont pas
      deck = pool.slice(0, 20).concat(noFive);      // (on pioche par la fin)
    }
    tmTestLoad({
      board, handP, handC, deck, turn: 'p', score: { p: 20, c: 20 },
      note: blocked ? '' : 'Test pioche : aucune de tes tuiles ne va. Pioche 3 fois (les 3 ne vont pas), puis tu passes automatiquement.'
    });
  }

  // Fait jouer les deux camps instantanément (sans animation)
  function tmTestSimulate(n) {
    if (!S.started || S.phase === 'over') tmNewGame();
    tmTestReset();
    if (S.phase === 'intro') S.phase = 'play';
    for (let k = 0; k < n; k++) {
      const who = S.turn;
      if (S.hands.p.length <= 2 || S.hands.c.length <= 2) break;
      let mv = tmBestMove(who, 'ruse'), draws = 0;
      while (!mv && S.deck.length && draws < TM_MAX_DRAWS) {
        S.hands[who].push(S.deck.pop()); S.score[who] -= TM_DRAW_PENALTY; S.penalty[who] -= TM_DRAW_PENALTY; draws++;
        mv = tmBestMove(who, 'ruse');
      }
      if (mv) tmApplyCore(who, mv.id, mv.r, mv.c, mv.vals);
      else { S.score[who] -= TM_PASS_PENALTY; S.penalty[who] -= TM_PASS_PENALTY; }
      S.turn = who === 'p' ? 'c' : 'p';
    }
    S.lastMove = null;
    S.draws = 0; S.passes = 0;
    tmOppCountShown = S.hands.c.length;
    tmRenderAll();
    tmFitCamera(true);
    tmStartTurn();
  }

  // Termine immédiatement la manche sur une victoire, une défaite ou une égalité
  function tmTestEnd(outcome) {
    if (!S.started || S.board.size < 6 || S.phase === 'over') tmTestSimulate(14);
    tmTestReset();
    S.phase = 'play';
    const pool = tmFullDeck();
    if (outcome === 'win' || outcome === 'lose') {
      const w = outcome === 'win' ? 'p' : 'c', l = outcome === 'win' ? 'c' : 'p';
      S.hands[w] = [];
      if (S.hands[l].length < 2) S.hands[l] = S.hands[l].concat(pool.splice(0, 2 - S.hands[l].length));
      const finalW = S.score[w] + TM_OUT_BONUS + tmHandSum(l);
      if (finalW <= S.score[l]) { const add = S.score[l] - finalW + 12; S.score[w] += add; S.posed[w] += add; }
      tmEndRound(w);
    } else {
      S.hands.p = [tmT([1, 2, 3])];
      S.hands.c = [tmT([0, 2, 4])];
      S.deck = [];
      const top = Math.max(S.score.p, S.score.c);
      ['p', 'c'].forEach(x => { S.posed[x] += top - S.score[x]; S.score[x] = top; });
      tmEndRound('blocked');
    }
  }

  function tmOpenGame(then) {
    if (typeof navigateTo === 'function') navigateTo('jeux');
    if (!tmPanel.classList.contains('active')) {
      const btn = document.querySelector('.game-switch-btn[data-game="triomino"]');
      if (btn) btn.click();
      else if (typeof openGame === 'function') openGame('triomino');
    }
    setTimeout(() => { if (then) then(); setTimeout(() => tmFitCamera(true), 60); }, 80);
  }

  function tmAlbumHasSecret() {
    try { return (JSON.parse(localStorage.getItem('cannelleAlbumUnlocked') || '[]') || []).includes(TM_SECRET_PHOTO); }
    catch (e) { return false; }
  }

  // Contenu de l'onglet "Triomino" du mode créateur
  window.cannelleTriominoCreatorTab = function (body, api) {
    api = api || {};
    const close = () => { if (typeof api.close === 'function') api.close(); };
    const rerender = () => window.cannelleTriominoCreatorTab(body, api);
    const st = tmLoadStats();
    const secret = tmAlbumHasSecret();
    const champPhoto = tmAlbumHas(TM_CHAMPION_PHOTO);
    const item = (title, sub, actions) => `
      <div class="cr-draft-item">
        <div class="cr-draft-item-title">${title}</div>
        <div class="cr-draft-item-sub">${sub}</div>
        <div class="cr-draft-item-actions">${actions}</div>
      </div>`;
    body.innerHTML = `
      <div class="cr-section-title">Partie</div>
      <div class="cr-draft-list">
        ${item('Lancer une partie', 'Ouvre le Triomino sur une nouvelle manche normale, ou en imposant qui commence.',
          `<button class="cr-mini-btn" data-tm="open">🎲 Ouvrir le jeu</button>
           <button class="cr-mini-btn" data-tm="new-p">🙋 Je commence</button>
           <button class="cr-mini-btn" data-tm="new-c">🐶 Cannelle commence</button>`)}
        ${item('Avancer la partie', 'Les deux camps jouent instantanément quelques coups, pour voir un plateau bien rempli sans attendre.',
          `<button class="cr-mini-btn" data-tm="sim6">⏩ +6 coups</button>
           <button class="cr-mini-btn" data-tm="sim14">⏩ +14 coups</button>`)}
      </div>

      <div class="cr-section-title">Niveaux de Cannelle</div>
      <div class="cr-info-grid">
        ${TM_LEVELS.map((l, i) => {
          const pr = tmLoadProgress();
          const state = pr.rewarded.includes(l.key) ? 'Battu · récompense touchée' : (tmLevelUnlocked(i, pr) ? 'Débloqué' : 'Verrouillé');
          return `<div class="cr-info-stat"><span class="cr-info-stat-label">${l.name} · ${l.reward} Nuggets</span><span class="cr-info-stat-value">${state}</span></div>`;
        }).join('')}
      </div>
      <div class="cr-draft-item-actions">
        <button class="cr-mini-btn" data-tm="unlock-levels">🔓 Débloquer tous les niveaux</button>
        <button class="cr-mini-btn cr-danger" data-tm="reset-levels">Remettre les niveaux à zéro</button>
      </div>
      <p class="cr-empty-note" style="margin:8px 0 0;">« Débloquer » ne donne aucun Nugget. « Remettre à zéro » reverrouille tout et permet de regagner chaque récompense. Le bouton 🏆 Gagner plus bas compte comme une vraie victoire au niveau choisi (récompense comprise).</p>

      <div class="cr-section-title">Scénarios à tester</div>
      <div class="cr-draft-list">
        ${item('🍕 Faire une pizza', 'Un hexagone presque fermé : la tuile qui le termine est dans ton chevalet (sans aide, à toi de la trouver). Pizza +100.',
          `<button class="cr-mini-btn" data-tm="pizza-p">Je fais la pizza</button>
           <button class="cr-mini-btn" data-tm="pizza-c">Cannelle fait la pizza</button>`)}
        ${item('🌉 Faire un pont', 'Une encoche où une seule tuile de ton chevalet peut faire un pont (+40).',
          `<button class="cr-mini-btn" data-tm="bridge">Tester le pont</button>`)}
        ${item('🎒 Pioche puis passe', 'Aucune de tes tuiles ne va : tu pioches 3 fois (−5 chacune), rien ne va, tu passes (−10).',
          `<button class="cr-mini-btn" data-tm="nomove">Tester la pioche</button>`)}
        ${item('🧱 Plateau bloqué', 'Pioche vide et personne ne peut jouer : fin de manche par blocage, celui qui a le moins en main marque la différence.',
          `<button class="cr-mini-btn" data-tm="blocked">Tester le blocage</button>`)}
      </div>

      <div class="cr-section-title">Fin de partie immédiate</div>
      <div class="cr-draft-list">
        ${item('Terminer la manche maintenant', 'Affiche directement l\'écran de fin, avec le vrai tableau des points (compte dans les stats).',
          `<button class="cr-mini-btn" data-tm="win">🏆 Gagner</button>
           <button class="cr-mini-btn" data-tm="lose">😿 Perdre</button>
           <button class="cr-mini-btn" data-tm="draw">🤝 Égalité</button>`)}
      </div>

      <div class="cr-section-title">Aides de test (jusqu'au rechargement)</div>
      <div class="cr-draft-list">
        ${item('Voir la main de Cannelle', 'Retourne les tuiles de Cannelle face visible. Un badge « Mode test » s\'affiche sur le tapis.',
          `<button class="cr-mini-btn ${tmDebug.reveal ? 'cr-on' : ''}" data-tm="reveal">${tmDebug.reveal ? '✅ Activé' : 'Activer'}</button>`)}
        ${item('Voir les coups possibles', 'Rallume les anciennes aides : tuiles injouables grisées et cases qui collent en doré.',
          `<button class="cr-mini-btn ${tmDebug.hints ? 'cr-on' : ''}" data-tm="hints">${tmDebug.hints ? '✅ Activé' : 'Activer'}</button>`)}
      </div>

      <div class="cr-section-title">Stats &amp; secret</div>
      <div class="cr-info-grid">
        <div class="cr-info-stat"><span class="cr-info-stat-label">Parties</span><span class="cr-info-stat-value">${st.played}</span></div>
        <div class="cr-info-stat"><span class="cr-info-stat-label">Record</span><span class="cr-info-stat-value">${st.best} pts</span></div>
        <div class="cr-info-stat"><span class="cr-info-stat-label">Victoires / défaites</span><span class="cr-info-stat-value">${st.wins} / ${st.losses}${st.draws ? ' (' + st.draws + ' nul)' : ''}</span></div>
        <div class="cr-info-stat"><span class="cr-info-stat-label">Photo secrète (1re pizza)</span><span class="cr-info-stat-value">${secret ? 'Débloquée' : 'Verrouillée'}</span></div>
        <div class="cr-info-stat"><span class="cr-info-stat-label">Photo Champion</span><span class="cr-info-stat-value">${champPhoto ? 'Débloquée' : 'Verrouillée'}</span></div>
        <div class="cr-info-stat"><span class="cr-info-stat-label">Défis : pizzas / série / pont+pizza</span><span class="cr-info-stat-value">${st.pizzas} / ${st.bestStreak} / ${st.combo ? 'oui' : 'non'}</span></div>
      </div>
      <div class="cr-draft-item-actions">
        <button class="cr-mini-btn cr-danger" data-tm="reset-stats">Remettre les stats à zéro</button>
        ${secret || champPhoto ? '<button class="cr-mini-btn cr-danger" data-tm="relock">Re-verrouiller les 2 photos (recharge la page)</button>' : ''}
      </div>
      <p class="cr-empty-note" style="margin-top:14px;">Ces outils servent uniquement à tester le Triomino plus vite. Ils n'apparaissent jamais côté visiteuse.</p>
    `;
    body.querySelectorAll('[data-tm]').forEach(btn => btn.addEventListener('click', () => {
      const a = btn.dataset.tm;
      const go = (fn) => { close(); tmOpenGame(fn); };
      switch (a) {
        case 'open': go(() => { if (!S.started) tmNewGame(); }); break;
        case 'new-p': go(() => tmNewGame('p')); break;
        case 'new-c': go(() => tmNewGame('c')); break;
        case 'sim6': go(() => tmTestSimulate(6)); break;
        case 'sim14': go(() => tmTestSimulate(14)); break;
        case 'pizza-p': go(() => tmScenarioPizza('p')); break;
        case 'pizza-c': go(() => tmScenarioPizza('c')); break;
        case 'bridge': go(tmScenarioBridge); break;
        case 'nomove': go(() => tmScenarioNoMove(false)); break;
        case 'blocked': go(() => tmScenarioNoMove(true)); break;
        case 'win': go(() => tmTestEnd('win')); break;
        case 'lose': go(() => tmTestEnd('lose')); break;
        case 'draw': go(() => tmTestEnd('draw')); break;
        case 'reveal': tmDebug.reveal = !tmDebug.reveal; tmRenderOppRack(); rerender(); break;
        case 'hints': tmDebug.hints = !tmDebug.hints; tmRenderRack(); tmRenderHighlights(); tmRenderOppRack(); rerender(); break;
        case 'unlock-levels': {
          const pr = tmLoadProgress();
          TM_LEVELS.slice(0, -1).forEach(l => { if (!pr.beaten.includes(l.key)) pr.beaten.push(l.key); });
          tmSaveProgress(pr); tmRenderLevels(); rerender(); break;
        }
        case 'reset-levels':
          tmSaveProgress({ selected: 'chiot', beaten: [], rewarded: [] });
          if (S.phase === 'over' || S.board.size === 0) S.level = 'chiot';
          tmRenderLevels(); rerender(); break;
        case 'reset-stats': try { localStorage.removeItem(TM_STATS_KEY); } catch (e) { /* silencieux */ } rerender(); break;
        case 'relock':
          try {
            const arr = (JSON.parse(localStorage.getItem('cannelleAlbumUnlocked') || '[]') || []).filter(k => k !== TM_SECRET_PHOTO && k !== TM_CHAMPION_PHOTO);
            localStorage.setItem('cannelleAlbumUnlocked', JSON.stringify(arr));
          } catch (e) { /* silencieux */ }
          location.reload();
          break;
      }
    }));
  };

})();
