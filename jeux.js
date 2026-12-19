/* ============================================================
   CANNELLE WORLD — MINI-JEUX : HABILLAGE DE LA SALLE DE JEUX
   Fichier 100% autonome, UNIQUEMENT visuel.

   Il ne touche à aucune logique : les tuiles, les clics,
   openGame() / showGameSelector() (common.js), les panneaux des
   jeux (morpion.js, blast.js, triomino.js) et les tuiles ajoutées
   par amour-sucre-2.js restent exactement les
   mêmes. Ce fichier se contente :
   - d'injecter un CSS qui redessine la page (en-tête, tuiles,
     bouton retour) ;
   - de réécrire le contenu décoratif de l'en-tête (.jeux-header) ;
   - d'ajouter à chaque tuile un nom, une étiquette et un bouton
     « Jouer » décoratifs (de simples <span>, le clic reste celui
     de la tuile elle-même).

   À charger APRÈS amour-sucre-2.js dans
   index.html (leurs tuiles doivent déjà exister).

   AJOUTER UN JEU : ajoute son entrée dans JX_GAMES (clé = la
   valeur de data-game de sa tuile), OU laisse le fichier du jeu se
   décrire tout seul sur sa tuile avec des attributs :
     data-jx-name, data-jx-tag, data-jx-color, data-jx-color2,
     data-jx-vs (texte à côté de « Jouer », ex. « Aventure solo »).
   C'est ce que fait royaume-enigmes.js : aucun fichier partagé à
   modifier pour un nouveau jeu.
   ============================================================ */

(function () {
  'use strict';

  const jxSection = document.getElementById('jeux');
  const jxSwitch = document.querySelector('#jeux .game-switch');
  if (!jxSection || !jxSwitch) return;

  // Nom, étiquette et couleur d'ambiance de chaque jeu
  const JX_GAMES = {
    'morpion':       { name: 'Morpion Nuggets', tag: 'Duel · Stratégie', color: '#E8A33C', color2: '#B8661F' },
    'blast':         { name: 'Nuggets Blast', tag: 'Puzzle · Record', color: '#7C6CF2', color2: '#2C2466' },
    'triomino':      { name: 'Triomino', tag: 'Tuiles · 4 niveaux', color: '#2E9A6A', color2: '#15533A' },
    'amour-sucre-2': { name: 'Amour Sucré 2', tag: 'La suite', color: '#E26D8E', color2: '#8A2E4B' }
  };

  const JX_ICONS = {
    pad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="12" rx="5"/><path d="M7 11v4M5 13h4"/><circle cx="16" cy="11.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="18.5" cy="14" r="1.1" fill="currentColor" stroke="none"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    nugget: '<svg viewBox="0 0 100 100"><image href="images/currency/nugget-gold.webp" x="-13" y="-13" width="126" height="126" preserveAspectRatio="xMidYMid meet"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 4h3a2 2 0 0 1-2 5M7 4H4a2 2 0 0 0 2 5"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5 8 12l7 7"/></svg>'
  };

  /* ============================================================
     CSS (tout est préfixé par #jeux pour ne jamais déborder
     sur le reste du site)
     ============================================================ */
  const jxStyle = document.createElement('style');
  jxStyle.textContent = `
body:has(#jeux.active) { overflow-x: hidden; }

/* ---------- En-tête ---------- */
#jeux .jeux-header {
  position: relative; overflow: hidden; display: block; text-align: center;
  padding: 54px 24px 0; margin-bottom: 0; min-height: 470px;
  background:
    radial-gradient(520px 240px at 50% 78%, rgba(255,150,70,.55), transparent 70%),
    linear-gradient(180deg, #140C1F 0%, #2A1430 42%, #5A2335 68%, #8A3A2C 84%, #2A1510 100%);
}
/* Soleil couchant + sol quadrillé en perspective (ambiance salle d'arcade) */
#jeux .jx-sun { position: absolute; left: 50%; bottom: 118px; width: 360px; height: 360px; margin-left: -180px; border-radius: 50%; pointer-events: none;
  background: linear-gradient(180deg, #FFE08A 0%, #FFA24C 45%, #F0567A 100%);
  -webkit-mask: repeating-linear-gradient(180deg, #000 0 18px, transparent 18px 24px); mask: repeating-linear-gradient(180deg, #000 0 18px, transparent 18px 24px);
  -webkit-mask-size: 100% 100%; opacity: .55; filter: blur(.3px); }
#jeux .jx-grid { position: absolute; left: -50%; right: -50%; bottom: 0; height: 190px; pointer-events: none; transform-origin: 50% 0; transform: perspective(260px) rotateX(62deg);
  background-image: linear-gradient(rgba(255,180,110,.55) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(255,180,110,.55) 1.5px, transparent 1.5px);
  background-size: 60px 40px; animation: jxGrid 2.4s linear infinite;
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 35%); mask-image: linear-gradient(180deg, transparent 0%, #000 35%); }
@keyframes jxGrid { to { background-position: 0 40px; } }
#jeux .jx-stars { position: absolute; inset: 0 0 45% 0; pointer-events: none; }
#jeux .jx-stars i { position: absolute; width: 2px; height: 2px; border-radius: 50%; background: #fff; animation: jxTw var(--d, 3s) ease-in-out infinite; animation-delay: var(--del, 0s); }
@keyframes jxTw { 50% { opacity: .15; } }

/* Pièces de jeu qui flottent autour de l'enseigne */
#jeux .jx-float { position: absolute; pointer-events: none; opacity: .9; filter: drop-shadow(0 10px 18px rgba(0,0,0,.45)); animation: jxFloat var(--t, 6s) ease-in-out infinite; animation-delay: var(--del, 0s); }
#jeux .jx-float svg { width: 100%; height: 100%; display: block; }
@keyframes jxFloat { 0%, 100% { transform: translateY(0) rotate(var(--r, 0deg)); } 50% { transform: translateY(-16px) rotate(calc(var(--r, 0deg) + 10deg)); } }

/* L'enseigne lumineuse */
#jeux .jx-hero { position: relative; z-index: 2; max-width: 760px; margin: 0 auto; }
#jeux .jx-sign { position: relative; display: inline-block; padding: 26px 56px 30px; border-radius: 28px;
  background: linear-gradient(180deg, rgba(40,18,40,.92), rgba(24,12,26,.92));
  box-shadow: 0 0 0 3px #3B1E36, 0 0 0 7px #E9A53F, 0 0 0 10px #3B1E36, 0 0 50px rgba(233,165,63,.45), 0 30px 60px rgba(0,0,0,.5); }
/* Ampoules qui clignotent en chenillard tout autour */
#jeux .jx-bulbs { position: absolute; inset: -7px; border-radius: 34px; pointer-events: none; padding: 10px;
  background: radial-gradient(circle, #FFF3C4 0 2.6px, #FFB547 3px, transparent 4.5px) 0 0 / 22px 22px;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude;
  animation: jxChase 1.2s steps(2) infinite; filter: drop-shadow(0 0 4px #FFB547); }
@keyframes jxChase { to { background-position: 11px 11px; } }
#jeux .jx-kicker { display: inline-flex; align-items: center; gap: 10px; font-family: 'Nunito', sans-serif; font-weight: 900; font-size: .72rem; letter-spacing: .34em; text-transform: uppercase; color: #FFD27D; }
#jeux .jx-kicker::before, #jeux .jx-kicker::after { content: ""; width: 26px; height: 2px; background: currentColor; border-radius: 2px; box-shadow: 0 0 8px currentColor; }
#jeux .jeux-header h1 { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-style: italic; font-size: clamp(2.6rem, 6.4vw, 4.6rem); line-height: 1; letter-spacing: -.01em; margin: 10px 0 8px; color: #FFF6E6;
  text-shadow: 0 0 6px #fff, 0 0 18px #FFB547, 0 0 38px #FF7A3D, 0 0 70px rgba(255,90,90,.6); animation: jxNeon 5s infinite; }
@keyframes jxNeon { 0%, 18%, 22%, 62%, 64%, 100% { opacity: 1; } 20%, 63% { opacity: .55; } }
#jeux .jx-sub { font-family: 'Nunito', sans-serif; color: #F0D9BF; font-size: 1rem; line-height: 1.55; margin: 0 auto; max-width: 460px; }

/* Tableau de scores façon borne d'arcade */
#jeux .jx-board { display: flex; justify-content: center; gap: 14px; flex-wrap: wrap; margin-top: 30px; }
#jeux .jx-lcd { min-width: 150px; padding: 10px 16px 11px; border-radius: 14px; text-align: left; background: #120A12; border: 1px solid rgba(255,181,71,.35); box-shadow: inset 0 0 18px rgba(255,140,40,.15), 0 10px 24px rgba(0,0,0,.35); }
#jeux .jx-lcd small { display: flex; align-items: center; gap: 6px; font-family: 'Nunito', sans-serif; font-size: .62rem; font-weight: 900; letter-spacing: .2em; text-transform: uppercase; color: #C99A6A; }
#jeux .jx-lcd small svg { width: 13px; height: 13px; }
#jeux .jx-lcd b { display: block; margin-top: 3px; font-family: 'Courier New', ui-monospace, monospace; font-weight: 900; font-size: 1.35rem; letter-spacing: .06em; color: #FFC86B; text-shadow: 0 0 8px rgba(255,170,60,.8); font-variant-numeric: tabular-nums; }
#jeux .jx-press { margin-top: 26px; font-family: 'Nunito', sans-serif; font-weight: 900; font-size: .78rem; letter-spacing: .3em; text-transform: uppercase; color: #FFE7B8; animation: jxBlink 1.4s steps(2) infinite; }
@keyframes jxBlink { 50% { opacity: .25; } }

/* ---------- Fond de la salle ---------- */
#jeux.active { position: relative; }
#jeux .jx-floor { position: relative; width: 100vw; left: 50%; margin-left: -50vw; background: linear-gradient(180deg, #F3E6D6 0%, #FBF6EF 320px); padding: 56px 24px 50px; margin-bottom: -80px; }

/* ---------- Tuiles ---------- */
#jeux .game-switch { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 22px; max-width: 1120px; margin: 0 auto; padding-top: 0; position: relative; z-index: 2; }
#jeux .game-switch-btn {
  --gc: #C97B3D; --gc2: #7A4318;
  position: relative; overflow: hidden; display: flex; flex-direction: column; align-items: stretch; justify-content: flex-start; gap: 0;
  padding: 0; border-radius: 22px; text-align: left; cursor: pointer;
  background: #fff; border: 1px solid rgba(58,42,30,.08);
  box-shadow: 0 14px 34px rgba(58,42,30,.10), 0 2px 6px rgba(58,42,30,.05);
  transition: transform .25s cubic-bezier(.2,.9,.3,1.2), box-shadow .25s ease;
  font-family: 'Nunito', sans-serif;
}
#jeux .game-switch-btn:hover { transform: translateY(-6px); box-shadow: 0 26px 50px rgba(58,42,30,.18), 0 0 0 2px color-mix(in srgb, var(--gc) 45%, transparent); }
#jeux .game-switch-btn::after { top: -40%; left: -80%; width: 40%; height: 180%; z-index: 3; background: linear-gradient(115deg, transparent, rgba(255,255,255,.45), transparent); }
#jeux .game-switch-btn:hover::after { left: 140%; }

/* Visuel du jeu (l'image d'origine, sur une scène colorée) */
#jeux .game-switch-icon {
  width: 100%; height: auto; aspect-ratio: 4 / 3; border-radius: 0; overflow: hidden; position: relative;
  background: radial-gradient(circle at 50% 38%, color-mix(in srgb, var(--gc) 70%, #fff) 0%, var(--gc) 45%, var(--gc2) 100%);
}
#jeux .game-switch-icon::before { content: ""; position: absolute; inset: 0; background: radial-gradient(circle at 20% 15%, rgba(255,255,255,.35), transparent 40%), repeating-linear-gradient(45deg, rgba(255,255,255,.05) 0 10px, transparent 10px 20px); pointer-events: none; }
/* Tous les logos sont posés de la même façon : au centre de la tuile, dans le même cadre (mêmes marges autour),
   chacun aussi grand que ce cadre le permet. Les images sont recadrées au ras du dessin. */
#jeux .game-switch-icon img { position: absolute; inset: 0; margin: auto; width: auto; height: auto; max-width: 84%; max-height: 72%; display: block; object-fit: contain; border-radius: 0; filter: drop-shadow(0 14px 22px rgba(0,0,0,.3)); transition: transform .35s cubic-bezier(.2,.9,.3,1.2); }
#jeux .game-switch-btn:hover .game-switch-icon img { transform: scale(1.06) rotate(-2deg); }
#jeux .game-switch-icon-placeholder { position: relative; width: 50%; height: 64%; margin: 13% auto 0; border: none; padding: 0; opacity: .5; color: #fff; }
#jeux .game-switch-icon-placeholder svg { fill: currentColor; }
#jeux .game-switch-icon-placeholder svg * { fill: rgba(255,255,255,.85); }

/* Texte sous le visuel */
#jeux .jx-head { padding: 16px 18px 0; display: flex; flex-direction: column; gap: 4px; }
#jeux .jx-tag { align-self: flex-start; font-size: .66rem; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; color: var(--gc2); background: color-mix(in srgb, var(--gc) 16%, #fff); padding: 4px 9px; border-radius: 999px; }
#jeux .jx-name { font-family: 'Playfair Display', Georgia, serif; font-weight: 800; font-size: 1.28rem; line-height: 1.15; color: #2B1E14; margin-top: 4px; }
#jeux .game-switch-rule { position: static; opacity: 1; margin: 6px 18px 0; padding: 0; font-size: .86rem; line-height: 1.45; color: #7A6452; text-align: left; pointer-events: none; }
#jeux .jx-cta { margin: auto 18px 18px; padding-top: 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
#jeux .jx-play { display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 18px 0 14px; border-radius: 999px; font-weight: 900; font-size: .88rem; color: #fff; background: linear-gradient(135deg, var(--gc), var(--gc2)); box-shadow: 0 8px 18px color-mix(in srgb, var(--gc) 40%, transparent); transition: transform .15s; }
#jeux .jx-play svg { width: 16px; height: 16px; }
#jeux .game-switch-btn:hover .jx-play { transform: translateX(3px); }
#jeux .jx-play.lock { background: #EFE6DA; color: #7A6452; box-shadow: none; }
#jeux .jx-play.soon { background: #F6E6EC; color: #8A2E4B; box-shadow: none; }
#jeux .jx-vs { font-size: .76rem; font-weight: 800; color: #A38B74; display: inline-flex; align-items: center; gap: 6px; }
#jeux .jx-vs svg { width: 15px; height: 15px; }

/* Tuiles spéciales ajoutées par d'autres fichiers : on garde leurs bandeaux */
#jeux .game-switch-btn .pg-tile-banner, #jeux .game-switch-btn .as2-tile-banner { border-radius: 0; z-index: 4; }
#jeux .game-switch-btn.as2-tile:hover, #jeux .game-switch-btn.pg-locked:hover { transform: none; box-shadow: 0 14px 34px rgba(58,42,30,.10); }
#jeux .game-switch-btn.pg-locked { cursor: default; }
#jeux .as2-tile-new { z-index: 5; }

/* ---------- Pendant une partie ---------- */
#jeux .games-back-btn { display: inline-flex; margin: 26px 0 18px; padding: 8px 18px 8px 8px; border-radius: 999px; background: #fff; border: 1px solid rgba(58,42,30,.1); box-shadow: 0 6px 16px rgba(58,42,30,.08); font-family: 'Nunito', sans-serif; font-size: .95rem; transition: box-shadow .15s, transform .15s; }
#jeux .games-back-btn:hover { box-shadow: 0 10px 22px rgba(58,42,30,.14); transform: translateX(-2px); }
#jeux .games-back-btn:hover span:last-child { text-decoration: none; }
#jeux .games-back-btn-icon { width: 36px; height: 36px; background: #2A1B10; box-shadow: none; }
#jeux .games-back-btn:hover .games-back-btn-icon { background: #C97B3D; transform: none; }
#jeux .games-back-btn-icon svg { width: 18px; height: 18px; }
#jeux .jx-floor:has(> .game-switch[style*="none"]) { padding-top: 10px; }

/* ---------- Mobile ---------- */
@media (max-width: 720px) {
  #jeux .jeux-header { padding: 34px 14px 0; min-height: 430px; }
  #jeux .jx-sign { padding: 20px 22px 24px; border-radius: 22px; }
  #jeux .jx-bulbs { border-radius: 26px; }
  #jeux .jx-sub { font-size: .9rem; }
  #jeux .jx-board { gap: 8px; margin-top: 22px; }
  #jeux .jx-lcd { min-width: 0; flex: 1 1 40%; padding: 8px 12px; }
  #jeux .jx-lcd b { font-size: 1.05rem; }
  #jeux .jx-lcd.rival { display: none; }
  #jeux .jx-sun { width: 240px; height: 240px; margin-left: -120px; bottom: 110px; }
  #jeux .jx-float.hide-m { display: none; }
  #jeux .jx-floor { padding: 32px 14px 30px; }
  #jeux .game-switch { grid-template-columns: 1fr; gap: 14px; margin-top: 0; }
  #jeux .game-switch-btn { display: grid; grid-template-columns: 124px minmax(0, 1fr); grid-template-rows: auto auto 1fr; align-items: start; }
  #jeux .game-switch-btn > .game-switch-icon { grid-column: 1; grid-row: 1 / 4; width: 124px; height: 100%; min-height: 150px; aspect-ratio: auto; }
  #jeux .game-switch-btn > .jx-head, #jeux .game-switch-btn > .game-switch-rule, #jeux .game-switch-btn > .jx-cta { grid-column: 2; }
  #jeux .game-switch-icon img { max-width: 86%; max-height: 70%; }
  #jeux .game-switch-btn .pg-tile-banner { gap: 4px; padding: 6px; }
  #jeux .jx-head { padding: 12px 14px 0; }
  #jeux .jx-name { font-size: 1.08rem; }
  #jeux .game-switch-rule { width: auto; margin: 4px 14px 0; font-size: .8rem; }
  #jeux .jx-cta { margin: auto 14px 12px; padding-top: 10px; }
  #jeux .jx-play { height: 34px; font-size: .8rem; padding: 0 14px 0 10px; }
  #jeux .jx-vs { display: none; }
}
`;
  document.head.appendChild(jxStyle);

  /* ============================================================
     EN-TÊTE (purement décoratif, aucune logique dessus)
     ============================================================ */
  const jxHeader = jxSection.querySelector('.jeux-header');
  function jxNuggets() {
    try { return typeof window.cannelleGetNuggets === 'function' ? window.cannelleGetNuggets() : 0; } catch (e) { return 0; }
  }
  function jxVisibleGames() {
    return Array.from(jxSwitch.querySelectorAll('.game-switch-btn')).filter(t => t.style.display !== 'none').length;
  }
  // Petites pièces de jeu décoratives (X, O, nugget, tuile, étoile, manette)
  const JX_PIECES = {
    x: '<svg viewBox="0 0 40 40"><path d="M9 9l22 22M31 9 9 31" stroke="#FF7A8A" stroke-width="7" stroke-linecap="round"/></svg>',
    o: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="12" fill="none" stroke="#6FD3FF" stroke-width="7"/></svg>',
    nugget: JX_ICONS.nugget,
    tile: '<svg viewBox="0 0 40 36"><path d="M20 2 38 34H2z" fill="#FFF3DC" stroke="#C98A3D" stroke-width="3" stroke-linejoin="round"/><text x="20" y="16" font-size="9" font-weight="900" text-anchor="middle" fill="#C0392B" font-family="Arial">3</text><text x="11" y="30" font-size="9" font-weight="900" text-anchor="middle" fill="#1F6FB2" font-family="Arial">1</text><text x="29" y="30" font-size="9" font-weight="900" text-anchor="middle" fill="#2E8B57" font-family="Arial">5</text></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.5 7.1.8-5.5 4.6 1.7 7.1L12 17.1 5.8 21l1.7-7.1L2 9.3l7.1-.8z" fill="#FFD36E"/></svg>',
    pad: '<svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="12" rx="5" fill="#8C7CF5"/><path d="M7 11v4M5 13h4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="11.5" r="1.3" fill="#FFD36E"/><circle cx="18.5" cy="14" r="1.3" fill="#FF7A8A"/></svg>'
  };
  // [pièce, gauche %, haut px, taille px, rotation, durée s, délai s, caché sur mobile ?]
  const JX_LAYOUT = [
    ['x', 9, 70, 46, -12, 6.5, 0, 0], ['nugget', 16, 250, 56, 8, 7, -2, 1], ['tile', 4, 190, 52, -8, 8, -1, 1],
    ['star', 22, 40, 26, 0, 5, -3, 0], ['o', 86, 64, 50, 10, 7, -1.5, 0], ['pad', 80, 230, 62, -10, 6, -2.5, 1],
    ['nugget', 92, 170, 40, 14, 8, -4, 1], ['star', 74, 34, 22, 0, 4.5, -1, 0], ['tile', 88, 300, 38, 18, 9, -3, 1]
  ];
  function jxStarsHTML() {
    let h = '';
    for (let i = 0; i < 40; i++) h += `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;--d:${(2 + Math.random() * 3).toFixed(1)}s;--del:${(-Math.random() * 3).toFixed(1)}s;opacity:${(.3 + Math.random() * .7).toFixed(2)}"></i>`;
    return h;
  }
  function jxRenderHeader() {
    if (!jxHeader) return;
    const pieces = JX_LAYOUT.map(([k, l, t, sz, r, d, del, hm]) =>
      `<span class="jx-float ${hm ? 'hide-m' : ''}" style="left:${l}%;top:${t}px;width:${sz}px;height:${sz}px;--r:${r}deg;--t:${d}s;--del:${del}s">${JX_PIECES[k]}</span>`).join('');
    jxHeader.innerHTML = `
      <div class="jx-stars">${jxStarsHTML()}</div>
      <div class="jx-sun"></div>
      <div class="jx-grid"></div>
      ${pieces}
      <div class="jx-hero">
        <div class="jx-sign">
          <span class="jx-bulbs"></span>
          <span class="jx-kicker">Cannelle World</span>
          <h1>Salle de jeux</h1>
          <p class="jx-sub">Affronte Cannelle, bats tes records et repars les poches pleines de Nuggets.</p>
        </div>
        <div class="jx-board">
          <div class="jx-lcd"><small>${JX_ICONS.pad} Jeux</small><b id="jx-count">${String(jxVisibleGames()).padStart(2, '0')}</b></div>
          <div class="jx-lcd"><small>${JX_ICONS.nugget} Nuggets</small><b id="jx-nuggets">${jxNuggets().toLocaleString('fr-FR')}</b></div>
          <div class="jx-lcd rival"><small>${JX_ICONS.trophy} Adversaire</small><b>CANNELLE</b></div>
        </div>
        <div class="jx-press">▶ Choisis ton jeu</div>
      </div>`;
  }
  jxRenderHeader();

  /* ---------- Fond de salle : on enveloppe tuiles + bouton retour + plateau.
     Les éléments sont DÉPLACÉS (jamais recréés) : leurs écouteurs de clic
     et leurs identifiants restent intacts. ---------- */
  const jxFloor = document.createElement('div');
  jxFloor.className = 'jx-floor';
  jxSwitch.parentNode.insertBefore(jxFloor, jxSwitch);
  ['.game-switch', '#games-back-btn', '#game-card'].forEach(sel => {
    const el = jxSection.querySelector(sel);
    if (el) jxFloor.appendChild(el);
  });

  /* ============================================================
     TUILES : nom, étiquette, bouton « Jouer » (décoratifs)
     ============================================================ */
  function jxDecorate(tile) {
    const key = tile.dataset.game;
    const d = tile.dataset;
    const g = JX_GAMES[key] || (d.jxName ? { name: d.jxName, tag: d.jxTag || 'Mini-jeu', color: d.jxColor || '#C9853A', color2: d.jxColor2 || '#7A4A1E', vs: d.jxVs } : null);
    if (g) { tile.style.setProperty('--gc', g.color); tile.style.setProperty('--gc2', g.color2); }
    const locked = tile.classList.contains('pg-locked');
    const soon = tile.classList.contains('as2-tile');
    const ctaHTML = locked
      ? `<span class="jx-play lock">${JX_ICONS.lock} À débloquer</span>`
      : soon
        ? `<span class="jx-play soon">${JX_ICONS.clock} Bientôt</span>`
        : `<span class="jx-play">${JX_ICONS.play} Jouer</span><span class="jx-vs">${JX_ICONS.trophy} ${g && g.vs ? g.vs : 'contre Cannelle'}</span>`;

    let head = tile.querySelector('.jx-head');
    if (!head) {
      head = document.createElement('span');
      head.className = 'jx-head';
      const icon = tile.querySelector(':scope > .game-switch-icon');
      if (icon) icon.insertAdjacentElement('afterend', head); else tile.prepend(head);
    }
    const headHTML = `<span class="jx-tag">${g ? g.tag : 'Mini-jeu'}</span><span class="jx-name">${g ? g.name : (tile.querySelector('img') ? tile.querySelector('img').alt : 'Mini-jeu')}</span>`;
    if (head.innerHTML !== headHTML) head.innerHTML = headHTML;

    let cta = tile.querySelector('.jx-cta');
    if (!cta) {
      cta = document.createElement('span');
      cta.className = 'jx-cta';
      tile.appendChild(cta);
    } else if (cta !== tile.lastElementChild) {
      tile.appendChild(cta);
    }
    if (cta.innerHTML !== ctaHTML) cta.innerHTML = ctaHTML;

  }
  function jxDecorateAll() {
    jxSwitch.querySelectorAll(':scope > .game-switch-btn').forEach(jxDecorate);
    const c = document.getElementById('jx-count');
    if (c) c.textContent = String(jxVisibleGames()).padStart(2, '0');
  }

  // amour-sucre-2.js affiche sa tuile plus tard (fin de la pétition) :
  // on redécore dès que le sélecteur change.
  let jxBusy = false;
  const jxObserver = new MutationObserver(() => {
    if (jxBusy) return;
    jxBusy = true;
    requestAnimationFrame(() => {
      jxObserver.disconnect();
      jxDecorateAll();
      jxObserver.observe(jxSwitch, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
      jxBusy = false;
    });
  });
  jxDecorateAll();
  jxObserver.observe(jxSwitch, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });

  // Solde de Nuggets à jour à chaque visite de la page
  new MutationObserver(() => {
    if (!jxSection.classList.contains('active')) return;
    const n = document.getElementById('jx-nuggets');
    if (n) n.textContent = jxNuggets().toLocaleString('fr-FR');
    const c = document.getElementById('jx-count');
    if (c) c.textContent = String(jxVisibleGames()).padStart(2, '0');
  }).observe(jxSection, { attributes: true, attributeFilter: ['class'] });

  /* ============================================================
     CADRAGE DES JEUX DU PLATEAU (Nuggets Blast, Morpion, Triomino)
     Le plateau entier doit tenir à l'écran, sans molette : on le met à l'échelle
     de la fenêtre (CSS zoom, net comme du vrai texte), et le bouton « Choisir un
     autre jeu » passe sur le côté, à gauche, au lieu de prendre une ligne au-dessus.
     ============================================================ */
  const JX_FIT_PANELS = ['panel-blast', 'panel-morpion', 'panel-triomino'];
  const jxCard = document.getElementById('game-card');
  const jxBack = document.getElementById('games-back-btn');
  const jxFitStyle = document.createElement('style');
  jxFitStyle.textContent = `
body.jx-cadre #jeux .games-back-btn { position: fixed; left: 18px; margin: 0; z-index: 60; }
body.jx-cadre #game-card { margin-left: auto; margin-right: auto; padding: 20px; }`;
  document.head.appendChild(jxFitStyle);
  function jxHeaderH() {
    let h = 0;
    for (let el = document.elementFromPoint(window.innerWidth / 2, 4); el && el !== document.body; el = el.parentElement) {
      const pos = getComputedStyle(el).position;
      if (pos === 'fixed' || pos === 'sticky') h = Math.max(h, el.getBoundingClientRect().bottom);
    }
    return h > 160 ? 0 : h;
  }
  let jxFitOn = false, jxFitRaf = 0;
  function jxFit() {
    jxFitRaf = 0;
    if (document.documentElement.classList.contains('mb-plateau')) return; // téléphone : mobile.js cadre lui-même le jeu (plein écran couché)
    const panel = JX_FIT_PANELS.map(id => document.getElementById(id)).find(p => p && p.classList.contains('active'));
    const on = !!(panel && jxCard && jxCard.style.display !== 'none' && jxSection.classList.contains('active'));
    if (!on) {
      if (jxFitOn) { jxFitOn = false; document.body.classList.remove('jx-cadre'); if (jxCard) jxCard.style.zoom = ''; if (jxBack) jxBack.style.top = ''; }
      return;
    }
    const head = jxHeaderH(), natural = jxCard.offsetHeight;
    if (!natural) return;
    const z = Math.max(.45, Math.min(1, (window.innerHeight - head - 30) / natural));
    const old = parseFloat(jxCard.style.zoom) || 1, change = Math.abs(old - z) > .004, debut = !jxFitOn;
    if (change) jxCard.style.zoom = z.toFixed(3);
    if (debut) { jxFitOn = true; document.body.classList.add('jx-cadre'); }
    if (jxBack) jxBack.style.top = (head + 14) + 'px';
    // le plateau juste sous la barre du haut
    const top = jxCard.getBoundingClientRect().top + window.scrollY - head - 18;
    if ((debut || change) && Math.abs(window.scrollY - top) > 2) window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
  }
  const jxFitSoon = () => { if (!jxFitRaf) jxFitRaf = requestAnimationFrame(jxFit); };
  window.jxCadrerJeu = jxFitSoon;
  window.addEventListener('resize', jxFitSoon);
  const jxFitMo = new MutationObserver(jxFitSoon);
  jxFitMo.observe(jxSection, { attributes: true, attributeFilter: ['class'] });
  if (jxCard) {
    jxFitMo.observe(jxCard, { attributes: true, attributeFilter: ['style'], childList: true });
    new ResizeObserver(jxFitSoon).observe(jxCard);
    // les panneaux sont injectés par les jeux au premier lancement : on suit leur activation
    new MutationObserver(() => { for (const id of JX_FIT_PANELS) { const p = document.getElementById(id); if (p && !p.__jxFit) { p.__jxFit = true; jxFitMo.observe(p, { attributes: true, attributeFilter: ['class'] }); } } jxFitSoon(); }).observe(jxCard, { childList: true });
  }

})();
