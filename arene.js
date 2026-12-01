/* ============================================================
   CANNELLE WORLD — L'ARÈNE : COMBATS DE CARTES
   Fichier 100% autonome : injecte son propre CSS et son propre
   HTML (une fenêtre plein écran). Il est chargé automatiquement
   par album.js (même dossier) : rien à ajouter dans index.html.

   ------------------------------------------------------------
   LES RÈGLES (inspirées de Pokémon TCG Pocket)
   • Deck de 5 cartes. Chacun choisit sa carte de combat en secret,
     les 4 autres attendent sur le banc. Pile ou face pour commencer.
   • Énergie : +1 au début de chacun de tes tours (5 au maximum).
   • À ton tour : tu peux échanger ta carte de combat avec une carte
     du banc (1 énergie, 1 fois par tour), puis tu attaques la carte
     de combat adverse :
       - attaque normale : gratuite, retire l'attaque de ta carte en PV
       - attaque puissante : 2 énergies, double dégâts
       - Ultime (Légendaires) : 3 énergies, une fois par partie
   • Une carte K.O. rapporte 1 point (2 pour une Légendaire).
     Le premier à 3 points gagne.
   • La toute première attaque de la partie ne fait que 60 % des
     dégâts (sinon celui qui commence gagne trop souvent).
   • Pouvoirs : Soin (+15 % de PV après chaque attaque), Bouclier
     (−15 % de dégâts reçus), Double frappe (1 chance sur 3 de frapper
     deux fois), Ultime des Légendaires (frappe la carte de combat,
     plus tout le banc adverse à moitié).
   • Les stats viennent de l'album (AL_CARD_STATS dans album.js).

   NIVEAUX ET RÉCOMPENSES : réglables plus bas, partie 1 (AR_LEVELS).

   OUVRIR L'ARÈNE DEPUIS N'IMPORTE QUEL FICHIER :
     if (window.cannelleOpenArena) window.cannelleOpenArena();
   ============================================================ */

(function () {
  'use strict';

  /* ============================================================
     1. RÉGLAGES
     ============================================================ */
  const AR_DECK_SIZE = 5;
  const AR_MIN_DECK = 3;               // en dessous, pas de combat possible
  const AR_WIN_POINTS = 3;             // points pour gagner
  const AR_POINTS = { commune: 1, rare: 1, epique: 1, legendaire: 2 };  // points par K.O.
  const AR_FIRST_HIT = 0.6;            // 1re attaque de la partie : 60 % des dégâts
  const AR_HEAL = 0.15;                // pouvoir Soin : +15 % des PV max
  const AR_SHIELD = 0.15;              // pouvoir Bouclier : −15 % de dégâts reçus
  const AR_DOUBLE_CHANCE = 1 / 3;      // pouvoir Double frappe
  const AR_ULT_SPLASH = 0.5;           // Ultime : dégâts sur le banc adverse (50 %)
  // Énergie : +1 au début de chacun de tes tours, 5 au maximum
  const AR_ENERGY_MAX = 5;
  const AR_COST_SWAP = 1;              // échanger sa carte de combat
  const AR_COST_POWER = 2;             // attaque puissante
  const AR_POWER_MULT = 2;             // attaque puissante : double dégâts
  const AR_COST_ULT = 3;               // Ultime des Légendaires (une fois par partie)
  const AR_LOSE_CROQ = 3;              // consolation en cas de défaite
  const AR_STATS_KEY = 'cannelleArenaStats';
  const AR_SOUND_KEY = 'cannelleArenaSound';

  // shift : rareté des cartes de Cannelle par rapport aux tiennes (-1 plus faibles, +1 plus fortes)
  // distract : chance que Cannelle joue au hasard au lieu de jouer le meilleur coup
  const AR_LEVELS = {
    chiot:      { name: 'Chiot',      desc: 'Cartes plus faibles. Cannelle se laisse souvent distraire.', shift: -1, distract: 0.45, boosters: 0, croq: 6 },
    cannelle:   { name: 'Cannelle',   desc: 'Même rareté que ton deck. Un vrai duel.',                    shift: 0,  distract: 0.2,  boosters: 0, croq: 8 },
    championne: { name: 'Champion',   desc: 'Cartes plus fortes, aucune pitié.',                          shift: 1,  distract: 0.04, boosters: 0, croq: 15 }
  };
  // Rythme de l'album (2 à 4 mois) : l'Arène ne donne plus de boosters, et seules
  // les premières parties du jour rapportent des fragments. Ensuite on joue pour le plaisir.
  const AR_DAILY_REWARDED_WINS = 2;   // victoires récompensées par jour
  const AR_DAILY_CONSOLATIONS = 2;    // défaites consolées par jour
  const AR_DAILY_KEY = 'cannelleArenaDaily';
  function arLocalDay() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function arDaily() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(AR_DAILY_KEY) || 'null'); } catch (e) { d = null; }
    if (!d || d.day !== arLocalDay()) d = { day: arLocalDay(), wins: 0, losses: 0 };
    return d;
  }
  function arSaveDaily(d) { try { localStorage.setItem(AR_DAILY_KEY, JSON.stringify(d)); } catch (e) { /* silencieux */ } }
  const AR_RARITY_ORDER = ['commune', 'rare', 'epique', 'legendaire'];

  // Répliques de Cannelle
  const AR_LINES = {
    start:  ['Prêt à perdre ?', 'Wouf ! Montre-moi ce que tu as.', 'Mes fragments contre les tiens !', 'Je ne ferai pas de cadeau.'],
    myKO:   ['Wouf ! Et une de moins.', 'Trop facile !', 'Au panier !', 'Hop, au dodo.'],
    lostKO: ['Grrr…', 'Hé ! Ce n\'était pas ma meilleure.', 'Coup de chance.', 'Pas mal… pour une humaine.'],
    ult:    ['Attention… ULTIME !', 'Admire ça !'],
    crit:   ['Ouille !', 'Ça pique !'],
    win:    ['Victoire de Cannelle ! Revanche ?', 'Les fragments sont à moi !'],
    lose:   ['D\'accord… tu as gagné cette fois.', 'Bravo, championne !']
  };

  /* ============================================================
     2. CSS INJECTÉ (préfixe arx-)
     ============================================================ */
  const st = document.createElement('style');
  st.textContent = `
.arx { position: fixed; inset: 0; z-index: 1560; display: none; overflow: hidden; color: #F4ECDD; font-family: 'Nunito', system-ui, sans-serif; -webkit-font-smoothing: antialiased; background: #070A14;
  --gold: #E8C06A; --atk: #E0574A; --pv: #AAB1BF; --red: #FF6B5A; }
.arx.on { display: block; animation: arxFade .35s ease; }
@keyframes arxFade { from { opacity: 0; } }
.arx *, .arx *::before, .arx *::after { box-sizing: border-box; }
.arx button { font-family: inherit; }
.arx h1, .arx h2, .arx h3, .arx p { margin: 0; }
.arx button:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }

/* ---------- Décor : ciel, projecteurs, gradins, sol ---------- */
.arx-scene { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.arx-sky { position: absolute; inset: 0; background: radial-gradient(120% 70% at 50% 110%, #2B1D4A 0%, #141030 40%, #070A14 75%), #070A14; }
.arx-sky::after { content: ""; position: absolute; inset: 0; background: radial-gradient(60% 40% at 50% 58%, rgba(232,192,106,.18), transparent 70%); }
.arx-beam { position: absolute; top: -10%; width: 34vw; height: 120%; transform-origin: 50% 0; background: linear-gradient(180deg, rgba(255,236,190,.20), rgba(255,236,190,.04) 60%, transparent); clip-path: polygon(45% 0, 55% 0, 100% 100%, 0 100%); filter: blur(6px); mix-blend-mode: screen; }
.arx-beam.l { left: 2%; animation: arxSweepL 9s ease-in-out infinite alternate; }
.arx-beam.r { right: 2%; animation: arxSweepR 11s ease-in-out infinite alternate; }
.arx-beam.c { left: 33%; opacity: .55; animation: arxSweepC 13s ease-in-out infinite alternate; }
@keyframes arxSweepL { from { transform: rotate(-28deg); } to { transform: rotate(8deg); } }
@keyframes arxSweepR { from { transform: rotate(26deg); } to { transform: rotate(-10deg); } }
@keyframes arxSweepC { from { transform: rotate(-12deg); } to { transform: rotate(12deg); } }
.arx-crowd { position: absolute; left: -5%; right: -5%; top: 18%; height: 16%; opacity: .55;
  background:
    radial-gradient(circle at 10px 14px, #0B0918 9px, transparent 10px) 0 0 / 26px 30px repeat-x,
    radial-gradient(circle at 23px 20px, #100D22 10px, transparent 11px) 0 10px / 30px 34px repeat-x,
    linear-gradient(180deg, transparent 40%, #0A0818 41%);
  animation: arxCrowd 1.6s ease-in-out infinite alternate; }
@keyframes arxCrowd { to { transform: translateY(-3px); } }
.arx-floor { position: absolute; left: -30%; right: -30%; bottom: -20%; height: 70%; transform: perspective(700px) rotateX(64deg); transform-origin: 50% 100%;
  background:
    radial-gradient(closest-side, rgba(232,192,106,.0) 62%, rgba(232,192,106,.55) 63%, rgba(232,192,106,0) 66%) 50% 42% / 60% 70% no-repeat,
    radial-gradient(closest-side, rgba(232,192,106,.0) 35%, rgba(232,192,106,.3) 36%, rgba(232,192,106,0) 39%) 50% 42% / 60% 70% no-repeat,
    repeating-linear-gradient(90deg, rgba(160,140,255,.16) 0 1px, transparent 1px 70px),
    repeating-linear-gradient(0deg, rgba(160,140,255,.16) 0 1px, transparent 1px 70px),
    radial-gradient(ellipse at 50% 40%, #241A44 0%, #120E26 60%, #0A0818 100%); }
.arx-vignette { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,.65) 100%); }
canvas.arx-fx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 30; }

/* ---------- Barre du haut ---------- */
.arx-ui { position: absolute; inset: 0; display: flex; flex-direction: column; padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px); z-index: 2; }
.arx-top { flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px; }
.arx-brand { display: flex; align-items: baseline; gap: 12px; min-width: 0; }
.arx-brand b { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: 1.3rem; color: #FFF6E3; letter-spacing: .02em; }
.arx-brand span { font-size: .76rem; font-weight: 800; color: rgba(255,255,255,.55); white-space: nowrap; }
.arx-tools { display: flex; gap: 8px; }
.arx-ic { height: 40px; min-width: 40px; padding: 0 12px; border-radius: 999px; border: 1px solid rgba(255,255,255,.2); background: rgba(5,8,15,.45); color: #fff; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-weight: 800; font-size: .8rem; backdrop-filter: blur(6px); }
.arx-ic svg { width: 18px; height: 18px; }
.arx-ic:hover { background: rgba(255,255,255,.12); }
.arx-ic.armed { background: #C9412F; border-color: #C9412F; }
.arx-screen { flex: 1 1 0; min-height: 0; position: relative; }

/* ---------- Boutons ---------- */
.arx-btn { height: 44px; padding: 0 22px; border-radius: 999px; border: none; cursor: pointer; font-weight: 900; font-size: .9rem; letter-spacing: .02em; color: #1A1206; background: linear-gradient(135deg, #FFE6A6, #E8C06A 55%, #C8973A); box-shadow: 0 8px 24px rgba(232,192,106,.25); transition: transform .15s, filter .15s; display: inline-flex; align-items: center; gap: 8px; }
.arx-btn:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.06); }
.arx-btn:disabled { opacity: .4; cursor: default; box-shadow: none; }
.arx-btn.ghost { background: rgba(5,8,15,.4); color: #F4ECDD; border: 1px solid rgba(255,255,255,.25); box-shadow: none; }
.arx-btn.big { height: 54px; padding: 0 34px; font-size: 1.05rem; }
.arx-btn.red { background: linear-gradient(135deg, #FFB199, #FF6B5A 50%, #C9412F); color: #fff; box-shadow: 0 0 30px rgba(255,107,90,.45); animation: arxPulse 1.4s ease-in-out infinite; }
@keyframes arxPulse { 50% { box-shadow: 0 0 46px rgba(255,107,90,.75); } }

/* ---------- Carte (format 5 × 7) ---------- */
.arx-c { position: relative; aspect-ratio: 5 / 7; width: 100%; border: none; padding: 0; background: none; cursor: pointer; color: #fff; text-align: left; font: inherit; border-radius: 12px; transition: transform .22s cubic-bezier(.3,.8,.3,1.2), filter .4s, opacity .4s; }
.arx-c-in { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; background: #0E1424; box-shadow: 0 12px 26px rgba(0,0,0,.55); }
.arx-c-in::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 2px var(--rc); pointer-events: none; z-index: 6; }
/* Brillante : nom et stats en or qui brille (le cadre reste celui de la rareté) */
.arx-c.shiny .arx-foot b, .arx-c.shiny .arx-st em { background: linear-gradient(100deg, #B8862F 0%, #F7DE97 22%, #FFF8DC 32%, #E8C06A 45%, #B8862F 62%, #F7DE97 82%, #FFF8DC 90%, #E8C06A 100%); background-size: 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent !important; -webkit-text-fill-color: transparent; animation: arxGoldText 6.5s linear infinite; filter: drop-shadow(0 1px 1.5px rgba(0,0,0,.95)) drop-shadow(0 0 6px rgba(232,192,106,.5)); }
@keyframes arxGoldText { to { background-position: -250% 0; } }
.arx-c.shiny .arx-st svg { color: #F2C94C !important; }
/* Brillante : cadre doré intérieur (le cadre de rareté reste visible autour) + balayage doré automatique toutes les 3 s */
.arx-c.shiny .arx-c-in::before { content: ""; position: absolute; inset: 5px; z-index: 6; border-radius: 8px; pointer-events: none; box-shadow: inset 0 0 0 1.5px #E8C06A, inset 0 0 10px rgba(232,192,106,.35), 0 0 8px rgba(232,192,106,.45); }
.arx-sweep { position: absolute; inset: 0; z-index: 4; overflow: hidden; border-radius: inherit; pointer-events: none; }
.arx-sweep::before { content: ""; position: absolute; top: -25%; bottom: -25%; width: 38%; left: -70%; transform: skewX(-14deg); mix-blend-mode: screen;
  background: linear-gradient(90deg, transparent, rgba(255,226,150,.12) 25%, rgba(255,240,200,.55) 50%, rgba(255,226,150,.12) 75%, transparent); }
.arx-sweep::before { animation: arxSweepAuto 5s ease-in-out infinite; }
@keyframes arxSweepAuto { 0% { left: -70%; } 24%, 100% { left: 130%; } }

.arx-c.leg .arx-c-in::after { box-shadow: none; padding: 3px; background: conic-gradient(from var(--arx-ang, 0deg), #FFE08A, #FF9F5A, #F06BC4, #8E7CFF, #55D4EA, #8BF0B4, #FFE08A); animation: arxSpin 5s linear infinite;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; }
@property --arx-ang { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes arxSpin { to { --arx-ang: 360deg; } }
.arx-c.leg::before { content: ""; position: absolute; inset: -5px; z-index: -1; border-radius: 16px; pointer-events: none;
  background: conic-gradient(from var(--arx-ang, 0deg), #FFE08A, #FF9F5A, #F06BC4, #8E7CFF, #55D4EA, #8BF0B4, #FFE08A);
  filter: blur(12px) saturate(1.4); opacity: .85; animation: arxSpin 5s linear infinite, arxNeon 2.8s ease-in-out infinite alternate; }
@keyframes arxNeon { from { opacity: .6; } to { opacity: 1; } }
.arx-c.leg.ko::before { display: none; }
@keyframes arxRainbow { to { background-position: 300% 0; } }
.arx-c-in > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
/* Pouvoir : ligne dorée au-dessus du nom (grandes cartes) ou pastille ronde (petites cartes) */
.arx-pwl { display: flex; align-items: center; gap: 5px; margin-bottom: 3px; font-size: .58rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; color: var(--gold); text-shadow: 0 1px 4px rgba(0,0,0,.8); }
.arx-pwl svg { width: 12px; height: 12px; flex-shrink: 0; filter: drop-shadow(0 0 4px rgba(232,192,106,.6)); }
.arx-pwb { position: absolute; top: 7px; right: 7px; z-index: 5; display: none; width: 22px; height: 22px; border-radius: 50%; align-items: center; justify-content: center; background: rgba(5,8,15,.78); box-shadow: inset 0 0 0 1.5px rgba(232,192,106,.85), 0 2px 8px rgba(0,0,0,.5); color: var(--gold); }
.arx-pwb svg { width: 12px; height: 12px; }
.arx-pwl.used, .arx-pwb.used { opacity: .35; filter: grayscale(1); }
.arx-foot { position: absolute; left: 0; right: 0; bottom: 0; z-index: 4; padding: 26px 11px 10px; background: linear-gradient(180deg, rgba(6,9,16,0), rgba(6,9,16,.82) 40%, rgba(6,9,16,.95)); }
.arx-foot b { display: block; font-family: 'Playfair Display', Georgia, serif; font-size: .8rem; font-weight: 800; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.arx-st { display: flex; align-items: center; gap: 10px; margin-top: 5px; padding-top: 5px; border-top: 1px solid rgba(255,255,255,.12); font-size: .74rem; font-weight: 800; color: #E9ECF2; font-variant-numeric: tabular-nums; }
.arx-st span { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.arx-st em { font-style: normal; }
.arx-c { container-type: inline-size; }
.arx-bench .arx-st { font-size: clamp(.58rem, 11cqw, .95rem) !important; gap: 8cqw !important; }
.arx-bench .arx-st svg { width: 9cqw !important; height: 9cqw !important; min-width: 8px; min-height: 8px; }
.arx-bench .arx-foot { padding: 14px 7cqw 7cqw !important; }
.arx-act .arx-st { font-size: clamp(.72rem, 8cqw, 1.15rem) !important; gap: 7cqw !important; }
.arx-act .arx-st svg { width: 6.5cqw !important; height: 6.5cqw !important; min-width: 10px; min-height: 10px; }
.arx-act .arx-foot b { font-size: clamp(.72rem, 7.2cqw, 1.1rem) !important; }
.arx-act .arx-pwl { font-size: clamp(.5rem, 4.6cqw, .72rem) !important; }
.arx-pick .arx-st { font-size: clamp(.6rem, 8.5cqw, .9rem); }
.arx-st svg { width: 11px; height: 11px; }
.arx-st .a svg { color: var(--atk); } .arx-st .h svg { color: var(--pv); }
.arx-hp { height: 4px; border-radius: 99px; background: rgba(255,255,255,.12); overflow: hidden; margin-top: 5px; }
.arx-hp i { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #3FA86A, #8BE0A8); transition: width .45s ease; }
.arx-hp.mid i { background: linear-gradient(90deg, #C9952F, #F2C94C); }
.arx-hp.low i { background: linear-gradient(90deg, #C9412F, #FF8A6B); }

/* ---------- Écran d'accueil (lobby) ---------- */
.arx-lobby { position: absolute; inset: 0; overflow-y: auto; padding: 6px max(16px, 3vw) 120px; }
.arx-hero { text-align: center; padding: 10px 0 22px; }
.arx-hero h1 { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(2.4rem, 7vw, 4.6rem); line-height: 1; color: #FFF6E3; text-shadow: 0 0 40px rgba(232,192,106,.45), 0 6px 0 rgba(0,0,0,.35); letter-spacing: .02em; }
.arx-hero p { color: rgba(255,255,255,.7); font-weight: 700; margin-top: 10px !important; }
.arx-sec-t { max-width: 1100px; margin: 0 auto 10px; font-size: .72rem; font-weight: 900; letter-spacing: .22em; text-transform: uppercase; color: var(--gold); display: flex; justify-content: space-between; gap: 10px; }
.arx-sec-t span { color: rgba(255,255,255,.5); letter-spacing: .06em; text-transform: none; font-weight: 800; }
.arx-levels { max-width: 1100px; margin: 0 auto 26px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.arx-lv { text-align: left; padding: 14px 16px; border-radius: 16px; border: 1px solid rgba(255,255,255,.14); background: rgba(10,12,28,.62); backdrop-filter: blur(8px); color: #F4ECDD; cursor: pointer; display: grid; gap: 6px; transition: border-color .15s, transform .15s, background .15s; }
.arx-lv:hover { transform: translateY(-2px); border-color: rgba(232,192,106,.5); }
.arx-lv.on { border-color: var(--gold); background: linear-gradient(135deg, rgba(232,192,106,.2), rgba(10,12,28,.7)); box-shadow: 0 0 30px rgba(232,192,106,.2); }
.arx-lv b { font-family: 'Playfair Display', Georgia, serif; font-size: 1.25rem; display: flex; align-items: center; gap: 8px; }
.arx-lv b i { font-style: normal; color: var(--gold); font-size: .9rem; letter-spacing: .1em; }
.arx-lv p { font-size: .8rem; color: rgba(255,255,255,.65); font-weight: 700; line-height: 1.4; }
.arx-lv .rw { display: flex; gap: 6px; flex-wrap: wrap; }
.arx-daily { margin: -4px 0 12px; font-size: .82rem; color: #B5BCCB; }
.arx-daily b { color: #FFE6A6; }
.arx-lv .rw span { font-size: .7rem; font-weight: 900; padding: 3px 8px; border-radius: 999px; background: rgba(232,192,106,.14); color: #FFE6A6; }
.arx-lv .wins { font-size: .7rem; color: rgba(255,255,255,.45); font-weight: 800; }
.arx-slots { max-width: 760px; margin: 0 auto 14px; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: clamp(8px, 1.6vw, 16px); }
.arx-slot { position: relative; aspect-ratio: 5 / 7; border-radius: 12px; border: 2px dashed rgba(232,192,106,.35); background: rgba(10,12,28,.45); display: flex; align-items: center; justify-content: center; color: rgba(232,192,106,.55); font-family: 'Playfair Display', Georgia, serif; font-size: 1.6rem; font-weight: 900; }
.arx-slot .arx-c { position: absolute; inset: -2px; width: auto; animation: arxSlotIn .35s cubic-bezier(.2,.9,.3,1.3) both; }
@keyframes arxSlotIn { from { transform: scale(.7) translateY(20px); opacity: 0; } }
.arx-deck-acts { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin: 0 0 28px; }
.arx-pick { max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 12px; }
.arx-pick .arx-c:hover { transform: translateY(-4px); }
.arx-pick .arx-c.chosen { opacity: .35; filter: grayscale(.6); }
.arx-pick .arx-c.chosen::after { content: "✓"; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 2rem; font-weight: 900; color: #fff; z-index: 8; text-shadow: 0 2px 10px rgba(0,0,0,.7); }
.arx-empty { max-width: 460px; margin: 30px auto; text-align: center; display: grid; gap: 14px; color: rgba(255,255,255,.75); font-weight: 700; line-height: 1.6; background: rgba(10,12,28,.6); padding: 24px; border-radius: 18px; border: 1px solid rgba(255,255,255,.12); }

/* ---------- Combat (carte de combat + banc, façon Pokémon TCG Pocket) ---------- */
.arx-battle { position: absolute; inset: 0; display: grid; grid-template-rows: auto minmax(0, 1fr) auto auto auto; gap: 6px; padding: 0 max(12px, 2vw) 10px; max-width: 1120px; margin: 0 auto; }
.arx-battle { position: absolute; }
.arx-foe-h { position: absolute; left: max(12px, 2vw); top: 0; z-index: 3; display: flex; align-items: center; gap: 12px; min-height: 54px; }
.arx-avatar { position: relative; flex-shrink: 0; width: 50px; height: 50px; border-radius: 50%; overflow: hidden; box-shadow: 0 0 0 3px var(--red), 0 0 24px rgba(255,107,90,.45); background: #222; }
.arx-avatar img { width: 100%; height: 100%; object-fit: cover; }
.arx-foe-name { display: grid; gap: 2px; }
.arx-foe-name b { font-family: 'Playfair Display', Georgia, serif; font-size: 1.1rem; }
.arx-foe-name span { font-size: .7rem; font-weight: 800; color: rgba(255,255,255,.55); letter-spacing: .08em; text-transform: uppercase; }
.arx-bubble { position: relative; margin-left: 6px; max-width: 300px; padding: 8px 13px; border-radius: 14px; background: #FFF6E3; color: #1A1206; font-weight: 800; font-size: .82rem; box-shadow: 0 8px 20px rgba(0,0,0,.35); opacity: 0; transform: scale(.8) translateX(-8px); transform-origin: left center; transition: opacity .2s, transform .25s cubic-bezier(.2,.9,.3,1.3); }
.arx-bubble::before { content: ""; position: absolute; left: -7px; top: 50%; margin-top: -7px; border: 7px solid transparent; border-left: 0; border-right-color: #FFF6E3; }
.arx-bubble.on { opacity: 1; transform: none; }
.arx-battle { --bw: min(12.5vw, 13.5vh, 124px); }
.arx-bench { display: flex; justify-content: center; align-items: flex-end; gap: clamp(8px, 1.3vw, 14px); min-height: calc(var(--bw) * 1.4); }
.arx-bench .arx-c { width: var(--bw); }
.arx-bench .arx-foot { padding: 16px 8px 8px; }
.arx-bench .arx-foot b, .arx-bench .arx-pwl { display: none; }
.arx-bench .arx-st { font-size: .7rem; gap: 7px; margin-top: 0; padding-top: 4px; }
.arx-bench .arx-pwb { display: flex; }
.arx-bench .arx-hp { margin-top: 4px; }
.arx-bench.foe .arx-c { cursor: default; }
.arx-bench.me .arx-c { cursor: default; }
.arx-bench.me .arx-c.can-swap, .arx-bench.me .arx-c.pick { cursor: pointer; }
.arx-bench.me .arx-c.can-swap:hover { transform: translateY(-8px); }
.arx-bench.me .arx-c.can-swap .arx-c-in { box-shadow: 0 0 0 2px rgba(232,192,106,.55), 0 10px 22px rgba(0,0,0,.5); }
.arx-bench.me .arx-c.pick .arx-c-in { animation: arxPickGlow 1s ease-in-out infinite; }
@keyframes arxPickGlow { 50% { box-shadow: 0 0 0 3px var(--gold), 0 0 26px rgba(232,192,106,.7); } }
.arx-bench-l { text-align: center; font-size: .68rem; font-weight: 900; letter-spacing: .2em; text-transform: uppercase; color: rgba(255,255,255,.5); }
.arx-field { min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(140px, 260px) minmax(0, 1fr); align-items: center; justify-items: center; gap: 2vw; }
.arx-act { display: flex; flex-direction: column; align-items: center; gap: 8px; min-height: 0; }
.arx-act .who { font-size: .7rem; font-weight: 900; letter-spacing: .22em; text-transform: uppercase; color: var(--gold); }
.arx-act.foe .who { color: var(--red); }
.arx-act .arx-c { width: min(24vw, calc((100dvh - 175px - var(--bw) * 2.8) * .714), 270px); min-width: 140px; }
.arx-act.me .arx-c { transform: perspective(900px) rotateY(7deg); }
.arx-act.foe .arx-c { transform: perspective(900px) rotateY(-7deg); }
.arx-act.foe .arx-c.target { cursor: crosshair; }
.arx-act.foe .arx-c.target .arx-c-in { animation: arxTarget 1.1s ease-in-out infinite; }
@keyframes arxTarget { 50% { box-shadow: 0 0 0 3px var(--red), 0 0 30px rgba(255,107,90,.6), 0 12px 26px rgba(0,0,0,.55); } }
.arx-act .arx-foot { padding: 34px 14px 13px; }
.arx-act .arx-foot b { font-size: .98rem; }
.arx-act .arx-pwl { font-size: .64rem; }
.arx-act .arx-st { font-size: .86rem; }
.arx-act .arx-st svg { width: 13px; height: 13px; }
.arx-empty-slot { width: min(24vw, calc((100dvh - 175px - var(--bw) * 2.8) * .714), 270px); min-width: 110px; aspect-ratio: 5 / 7; border-radius: 12px; border: 2px dashed rgba(255,255,255,.18); }
.arx-mid { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; min-width: 0; }
.arx-score { display: grid; grid-template-columns: auto auto auto; align-items: center; gap: 12px; }
.arx-score .n { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(2rem, 5vw, 3.4rem); line-height: 1; }
.arx-score .n.me { color: #FFE6A6; } .arx-score .n.foe { color: #FF9C8C; }
.arx-score .sep { font-size: .72rem; font-weight: 900; color: rgba(255,255,255,.5); letter-spacing: .14em; text-transform: uppercase; line-height: 1.3; }
.arx-pips { display: flex; gap: 6px; justify-content: center; }
.arx-pips i { width: 12px; height: 12px; border-radius: 50%; border: 2px solid rgba(255,255,255,.25); }
.arx-pips i.me { background: #E8C06A; border-color: #E8C06A; box-shadow: 0 0 10px rgba(232,192,106,.8); }
.arx-pips i.foe { background: #FF6B5A; border-color: #FF6B5A; box-shadow: 0 0 10px rgba(255,107,90,.8); }
.arx-turn { font-size: .74rem; font-weight: 900; letter-spacing: .18em; text-transform: uppercase; color: rgba(255,255,255,.7); }
.arx-log { font-size: .9rem; font-weight: 800; color: #E9ECF2; max-width: 34ch; min-height: 2.6em; text-shadow: 0 2px 8px rgba(0,0,0,.6); line-height: 1.4; }
.arx-log b { color: #FFE58A; }
.arx-log em { font-style: normal; color: var(--red); }
.arx-acts { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; min-height: 48px; align-items: center; }
.arx-hint { font-size: .78rem; font-weight: 800; color: rgba(255,255,255,.6); }
.arx-c.back .arx-c-in { display: flex; align-items: center; justify-content: center; color: rgba(232,192,106,.55); background: repeating-linear-gradient(45deg, rgba(232,192,106,.08) 0 8px, transparent 8px 16px), radial-gradient(circle, #2A2140, #0C1220); }
.arx-c.back .arx-c-in::after { box-shadow: inset 0 0 0 2px #E8C06A; }
.arx-c.back svg { width: 40%; }
.arx-c.reveal { animation: arxReveal .55s cubic-bezier(.2,.9,.3,1.2) both; }
@keyframes arxReveal { from { transform: perspective(900px) rotateY(90deg) scale(.9); } }
.arx-c.enter { animation: arxEnter .45s cubic-bezier(.2,.9,.3,1.2) both; }
@keyframes arxEnter { from { transform: translateY(46px) scale(.8); opacity: 0; } }
.arx-c.leave { animation: arxLeave .45s ease forwards; }
@keyframes arxLeave { to { transform: translateY(30px) rotate(-10deg) scale(.7); opacity: 0; filter: grayscale(1); } }
.arx-c.ko { cursor: default; filter: grayscale(1) brightness(.45); }
.arx-ko { position: absolute; left: 50%; top: 42%; z-index: 9; transform: translate(-50%, -50%) rotate(-14deg); font-weight: 900; font-size: clamp(.9rem, 2.2vw, 1.5rem); letter-spacing: .1em; color: var(--red); border: 3px solid var(--red); padding: 2px 10px; border-radius: 8px; background: rgba(10,6,8,.6); animation: arxStamp .35s cubic-bezier(.2,.9,.3,1.4) both; }
@keyframes arxStamp { from { transform: translate(-50%, -50%) rotate(-14deg) scale(2.4); opacity: 0; } }
.arx-shake { animation: arxShake .38s ease; }
.arx-shake-big { animation: arxShakeBig .55s ease; }
@keyframes arxShake { 20% { transform: translate(-5px, 2px); } 40% { transform: translate(5px, -2px); } 60% { transform: translate(-3px, 1px); } 80% { transform: translate(3px, 0); } }
@keyframes arxShakeBig { 15% { transform: translate(-10px, 4px); } 30% { transform: translate(9px, -5px); } 45% { transform: translate(-7px, 3px); } 60% { transform: translate(6px, -2px); } 80% { transform: translate(-3px, 1px); } }
.arx-hit .arx-c-in { animation: arxHitFlash .35s ease; }
@keyframes arxHitFlash { 0% { filter: brightness(2.4) saturate(0); } 100% { filter: none; } }
.arx-slash { position: absolute; inset: -10%; z-index: 8; pointer-events: none; }
.arx-slash path { fill: none; stroke: #fff; stroke-width: 5; stroke-linecap: round; filter: drop-shadow(0 0 6px var(--sc, #FF6B5A)); stroke-dasharray: 140; stroke-dashoffset: 140; animation: arxSlash .32s ease-out forwards; }
.arx-slash path:nth-child(2) { animation-delay: .05s; } .arx-slash path:nth-child(3) { animation-delay: .1s; }
@keyframes arxSlash { 60% { stroke-dashoffset: 0; opacity: 1; } to { stroke-dashoffset: 0; opacity: 0; } }
.arx-shield-fx { position: absolute; inset: 8%; z-index: 8; border-radius: 50%; border: 3px solid #7FC8FF; box-shadow: 0 0 24px #7FC8FF, inset 0 0 24px rgba(127,200,255,.6); animation: arxShieldFx .5s ease-out forwards; pointer-events: none; }
@keyframes arxShieldFx { from { transform: scale(.6); opacity: 1; } to { transform: scale(1.15); opacity: 0; } }
.arx-num { position: absolute; left: 50%; top: 32%; z-index: 10; transform: translateX(-50%); pointer-events: none; font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(1.4rem, 3.4vw, 2.4rem); white-space: nowrap; -webkit-text-stroke: 1.5px rgba(0,0,0,.55); text-shadow: 0 4px 14px rgba(0,0,0,.8); animation: arxNum 1.1s cubic-bezier(.2,.9,.3,1) forwards; }
.arx-num.dmg { color: #FF8A6B; } .arx-num.heal { color: #8BE0A8; } .arx-num.big { color: #FFE58A; font-size: clamp(1.8rem, 4.4vw, 3rem); }
.arx-num small { display: block; font-family: 'Nunito', sans-serif; font-size: .38em; letter-spacing: .14em; text-transform: uppercase; text-align: center; -webkit-text-stroke: 0; }
@keyframes arxNum { 0% { opacity: 0; transform: translate(-50%, 14px) scale(.4); } 18% { opacity: 1; transform: translate(-50%, -4px) scale(1.25); } 30% { transform: translate(-50%, 0) scale(1); } 75% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -38px) scale(.95); } }
.arx-pts { position: absolute; left: 50%; top: -14px; z-index: 11; transform: translateX(-50%); white-space: nowrap; font-size: .72rem; font-weight: 900; padding: 4px 10px; border-radius: 999px; background: var(--gold); color: #1A1206; animation: arxNum 1.6s ease forwards; }

/* Énergie */
.arx-en { display: flex; gap: 4px; justify-content: center; align-items: center; min-height: 18px; }
.arx-en i { width: 19px; height: 19px; display: block; color: rgba(255,255,255,.22); transition: color .25s, transform .25s; }
.arx-en i svg { width: 100%; height: 100%; display: block; }
.arx-en i.on { color: #7FD8FF; filter: drop-shadow(0 0 5px rgba(127,216,255,.9)); }
.arx-en i.gain { animation: arxGain .5s cubic-bezier(.2,.9,.3,1.6); }
@keyframes arxGain { from { transform: scale(2); } }
.arx-act.foe .arx-en i.on { color: #FFB27F; filter: drop-shadow(0 0 5px rgba(255,178,127,.9)); }
.arx-btn .cost { display: inline-flex; align-items: center; gap: 2px; padding: 2px 7px; border-radius: 999px; background: rgba(0,0,0,.18); font-size: .78em; }
.arx-btn .cost svg { width: 11px; height: 11px; }
.arx-btn.pow { background: linear-gradient(135deg, #B8ECFF, #5BC4F0 55%, #2F8FC0); color: #04222F; box-shadow: 0 8px 24px rgba(91,196,240,.3); }
.arx-charge { position: absolute; inset: -6px; z-index: -1; border-radius: 18px; background: radial-gradient(closest-side, rgba(127,216,255,.75), transparent); filter: blur(10px); animation: arxFade .2s ease; pointer-events: none; }

/* PV : traînée blanche + aperçu des dégâts */
.arx-hp { position: relative; }
.arx-hp .ghost { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; border-radius: 99px; background: rgba(255,255,255,.85); transition: width .55s .35s ease; }
.arx-hp i { position: relative; z-index: 1; }
.arx-hp .prev { position: absolute; top: 0; bottom: 0; z-index: 2; border-radius: 99px; background: repeating-linear-gradient(45deg, rgba(255,107,90,.95) 0 3px, rgba(255,255,255,.75) 3px 6px); opacity: 0; transition: opacity .15s; animation: arxPrevBlink .8s ease-in-out infinite; }
.arx-hp .prev.on { opacity: 1; }
@keyframes arxPrevBlink { 50% { filter: brightness(1.4); } }
.arx-act .arx-hp { height: 6px; }
.arx-prev-ko { position: absolute; left: 50%; bottom: 62px; transform: translateX(-50%); z-index: 9; white-space: nowrap; font-size: .66rem; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; padding: 4px 9px; border-radius: 999px; background: var(--red); color: #fff; box-shadow: 0 4px 14px rgba(255,107,90,.5); pointer-events: none; }

/* Carte de combat : flottement + lueur de celui qui joue */
#arx-act-me, #arx-act-foe { animation: arxIdle 3.4s ease-in-out infinite; }
#arx-act-foe { animation-delay: -1.7s; }
@keyframes arxIdle { 50% { transform: translateY(-6px); } }
.arx-act.turn.me .arx-c-in { box-shadow: 0 0 0 2px rgba(232,192,106,.8), 0 0 34px rgba(232,192,106,.45), 0 12px 26px rgba(0,0,0,.55); }
.arx-act.turn.foe .arx-c-in { box-shadow: 0 0 0 2px rgba(255,107,90,.8), 0 0 34px rgba(255,107,90,.45), 0 12px 26px rgba(0,0,0,.55); }
.arx-act .who { transition: transform .25s, text-shadow .25s; }
.arx-act.turn .who { transform: scale(1.15); text-shadow: 0 0 12px currentColor; }

/* Gros coup : flash + zoom */
.arx-flash { position: absolute; inset: 0; z-index: 24; pointer-events: none; background: radial-gradient(circle at var(--fx, 50%) var(--fy, 50%), rgba(255,255,255,.9), rgba(255,240,210,.35) 30%, transparent 65%); animation: arxFlash .4s ease-out forwards; }
@keyframes arxFlash { to { opacity: 0; } }
.arx-battle.zoom { animation: arxZoom .45s cubic-bezier(.2,.9,.3,1); }
@keyframes arxZoom { 30% { transform: scale(1.035); } }

/* K.O. : la carte se brise */
.arx-shard { position: fixed; z-index: 26; pointer-events: none; background-size: cover; background-position: center; border-radius: 12px; box-shadow: 0 0 0 2px var(--rc, #fff); }

/* Énergie qui vole vers la jauge */
.arx-bolt { position: fixed; z-index: 26; width: 28px; height: 28px; margin: -14px 0 0 -14px; color: #7FD8FF; filter: drop-shadow(0 0 8px rgba(127,216,255,1)); pointer-events: none; }
.arx-bolt.foe { color: #FFB27F; filter: drop-shadow(0 0 8px rgba(255,178,127,1)); }
.arx-bolt svg { width: 100%; height: 100%; display: block; }

/* Cannelle réfléchit */
.arx-bubble.think { min-width: 54px; text-align: center; letter-spacing: .2em; }
.arx-bubble.think::after { content: "•••"; animation: arxDots 1s steps(3) infinite; display: inline-block; overflow: hidden; vertical-align: bottom; width: 0; }
@keyframes arxDots { to { width: 2.2em; } }

/* Score : pastille qui s'allume */
.arx-pips i.pop { animation: arxPop .5s cubic-bezier(.2,.9,.3,1.8); }
@keyframes arxPop { from { transform: scale(2.4); } }
.arx-score .n.bump { animation: arxPop .5s cubic-bezier(.2,.9,.3,1.8); display: inline-block; }

/* Écran de fin : meilleure carte */
.arx-mvp { position: relative; display: grid; justify-items: center; gap: 8px; }
.arx-mvp::before { content: ""; position: absolute; left: 50%; top: 45%; width: 420px; height: 420px; margin: -210px 0 0 -210px; z-index: -1; border-radius: 50%; background: repeating-conic-gradient(from 0deg, rgba(255,230,166,.2) 0 7deg, transparent 7deg 20deg); -webkit-mask: radial-gradient(circle, #000 15%, transparent 68%); mask: radial-gradient(circle, #000 15%, transparent 68%); animation: arxRays 8s linear infinite; }
.arx-mvp .arx-c { width: min(34vw, 22vh, 170px); animation: arxUltCard .8s cubic-bezier(.2,.9,.3,1.2) both; }
.arx-mvp span { font-size: .7rem; font-weight: 900; letter-spacing: .2em; text-transform: uppercase; color: #FFE6A6; }

/* Pile ou face */
.arx-coin { position: absolute; inset: 0; z-index: 27; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; background: rgba(3,4,10,.72); animation: arxFade .2s ease; pointer-events: none; }
.arx-coin .c { position: relative; width: 120px; height: 120px; transform-style: preserve-3d; animation: arxCoin 1.3s cubic-bezier(.2,.7,.3,1) forwards; }
.arx-coin .c span { position: absolute; inset: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; backface-visibility: hidden; font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: 1rem; letter-spacing: .08em; box-shadow: inset 0 0 0 6px rgba(0,0,0,.15), 0 0 40px rgba(232,192,106,.5); }
.arx-coin .c .h { background: radial-gradient(circle at 35% 30%, #FFF1C4, #E8C06A 55%, #9C7425); color: #3A2A08; }
.arx-coin .c .t { background: radial-gradient(circle at 35% 30%, #FFC7BD, #FF6B5A 55%, #8E2A1E); color: #fff; transform: rotateY(180deg); }
.arx-coin .c span svg { width: 54%; }
@keyframes arxCoin { from { transform: rotateY(0) translateY(0); } 50% { transform: rotateY(calc(var(--turns) * .5)) translateY(-60px); } to { transform: rotateY(var(--turns)) translateY(0); } }
.arx-coin b { font-family: 'Playfair Display', Georgia, serif; font-size: clamp(1.6rem, 5vw, 2.6rem); color: #FFF6E3; opacity: 0; animation: arxShow .3s 1.3s ease forwards; }
@keyframes arxShow { to { opacity: 1; } }

.arx-act .arx-c.sel .arx-c-in { box-shadow: 0 0 0 3px var(--red), 0 0 30px rgba(255,107,90,.6); }
.arx-rules-box { max-width: 760px; margin: 0 auto 26px; padding: 14px 18px; border-radius: 16px; background: rgba(10,12,28,.62); border: 1px solid rgba(255,255,255,.12); display: grid; gap: 6px; font-size: .84rem; font-weight: 700; color: rgba(255,255,255,.78); line-height: 1.45; }
.arx-rules-box b { color: #FFE6A6; }

/* Bandeau de tour */
.arx-banner { position: absolute; left: 0; right: 0; top: 46%; z-index: 25; display: flex; justify-content: center; pointer-events: none; }
.arx-banner span { padding: 10px 60px; font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(1.5rem, 4.6vw, 2.8rem); letter-spacing: .06em; color: #1A1206; background: linear-gradient(90deg, transparent, #E8C06A 15%, #FFE6A6 50%, #E8C06A 85%, transparent); animation: arxBanner 1s cubic-bezier(.2,.9,.3,1) forwards; white-space: nowrap; }
.arx-banner.foe span { color: #fff; background: linear-gradient(90deg, transparent, #C9412F 15%, #FF6B5A 50%, #C9412F 85%, transparent); }
@keyframes arxBanner { 0% { transform: translateX(-60vw) skewX(-12deg); opacity: 0; } 22% { transform: translateX(0) skewX(-12deg); opacity: 1; } 75% { transform: translateX(0) skewX(-12deg); opacity: 1; } 100% { transform: translateX(60vw) skewX(-12deg); opacity: 0; } }

/* Ultime */
.arx-ult { position: absolute; inset: 0; z-index: 26; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; background: radial-gradient(circle at 50% 50%, rgba(255,107,90,.25), rgba(4,4,10,.92) 65%); animation: arxFade .2s ease; pointer-events: none; }
.arx-ult::before { content: ""; position: absolute; left: 50%; top: 50%; width: 160vmax; height: 160vmax; margin: -80vmax 0 0 -80vmax; background: repeating-conic-gradient(from 0deg, rgba(255,230,166,.16) 0 6deg, transparent 6deg 18deg); animation: arxRays 3s linear infinite; }
@keyframes arxRays { to { transform: rotate(360deg); } }
.arx-ult .arx-c { width: min(46vw, 34vh, 260px); animation: arxUltCard .9s cubic-bezier(.2,.9,.3,1.2) both; }
@keyframes arxUltCard { from { transform: scale(.3) rotate(-18deg); opacity: 0; } }
.arx-ult h3 { position: relative; font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(2.2rem, 7vw, 4.2rem); color: #FFE6A6; letter-spacing: .12em; text-shadow: 0 0 30px rgba(255,107,90,.9); animation: arxUltT .6s .15s cubic-bezier(.2,.9,.3,1.4) both; }
@keyframes arxUltT { from { transform: scale(2.4); opacity: 0; } }
.arx-wave { position: absolute; z-index: 27; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; border: 4px solid #FFE6A6; box-shadow: 0 0 40px #FF6B5A, inset 0 0 30px rgba(255,107,90,.7); pointer-events: none; animation: arxWave .7s ease-out forwards; }
@keyframes arxWave { to { transform: scale(40); opacity: 0; } }

/* Intro VS */
.arx-intro { position: absolute; inset: 0; z-index: 28; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 2vw; padding: 0 4vw; background: rgba(3,4,10,.86); animation: arxFade .2s ease; }
.arx-intro .side { display: flex; flex-direction: column; align-items: center; gap: 12px; }
.arx-intro .side.l { animation: arxInL .5s cubic-bezier(.2,.9,.3,1.2) both; }
.arx-intro .side.r { animation: arxInR .5s cubic-bezier(.2,.9,.3,1.2) both; }
@keyframes arxInL { from { transform: translateX(-60vw); } }
@keyframes arxInR { from { transform: translateX(60vw); } }
.arx-intro .arx-c { width: min(30vw, 34vh, 240px); }
.arx-intro .who { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(1.2rem, 3vw, 2rem); letter-spacing: .1em; }
.arx-intro .side.r .who { color: var(--red); }
.arx-intro .side.l .who { color: var(--gold); }
.arx-vs { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(3rem, 12vw, 8rem); color: #fff; text-shadow: 0 0 40px rgba(255,107,90,.9), 0 0 80px rgba(232,192,106,.6); animation: arxVs .5s .45s cubic-bezier(.2,.9,.3,1.6) both; }
@keyframes arxVs { from { transform: scale(4) rotate(-10deg); opacity: 0; } }

/* Fin de combat */
.arx-end { position: absolute; inset: 0; z-index: 29; display: flex; align-items: center; justify-content: center; padding: 20px; background: radial-gradient(circle at 50% 40%, rgba(232,192,106,.2), transparent 65%), rgba(3,4,10,.9); animation: arxFade .3s ease; }
.arx-end.lost { background: radial-gradient(circle at 50% 40%, rgba(120,130,160,.16), transparent 65%), rgba(3,4,10,.92); }
.arx-end-in { text-align: center; display: grid; gap: 16px; justify-items: center; max-width: 520px; }
.arx-end h2 { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(3rem, 11vw, 6rem); line-height: 1; letter-spacing: .04em; color: #FFE6A6; text-shadow: 0 0 50px rgba(232,192,106,.7); animation: arxUltT .6s cubic-bezier(.2,.9,.3,1.4) both; }
.arx-end.lost h2 { color: #C8CEDA; text-shadow: 0 0 30px rgba(120,130,160,.5); }
.arx-stars { display: flex; gap: 10px; }
.arx-stars svg { width: clamp(40px, 9vw, 64px); height: clamp(40px, 9vw, 64px); color: rgba(255,255,255,.12); }
.arx-stars svg.on { color: #F7D36B; filter: drop-shadow(0 0 14px rgba(247,211,107,.8)); animation: arxStar .45s cubic-bezier(.2,.9,.3,1.6) both; }
@keyframes arxStar { from { transform: scale(0) rotate(-90deg); } }
.arx-end p { color: rgba(255,255,255,.75); font-weight: 700; line-height: 1.5; }
.arx-rw { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
.arx-rw span { padding: 8px 14px; border-radius: 999px; background: rgba(232,192,106,.16); border: 1px solid rgba(232,192,106,.4); color: #FFE6A6; font-weight: 900; font-size: .9rem; animation: arxSlotIn .4s cubic-bezier(.2,.9,.3,1.3) both; }
.arx-end .acts { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }

@media (max-width: 760px) {
  .arx-brand span { display: none; }
  .arx-levels { grid-template-columns: 1fr; gap: 8px; }
  .arx-lv { padding: 11px 14px; }
  .arx-pick { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .arx-foot { padding: 18px 8px 7px; }
  .arx-foot b { font-size: .64rem; }
  .arx-st { gap: 6px; font-size: .62rem; margin-top: 3px; padding-top: 3px; }
  .arx-st svg { width: 9px; height: 9px; }
  .arx-pwl { font-size: .5rem; gap: 3px; }
  .arx-pwl svg { width: 9px; height: 9px; }
  .arx-battle { padding: 0 8px 8px; gap: 4px; grid-template-rows: auto auto minmax(0, 1fr) auto auto auto; }
  .arx-foe-h { position: relative; left: auto; top: auto; min-height: 44px; }
  .arx-avatar { width: 40px; height: 40px; }
  .arx-bubble { font-size: .72rem; padding: 6px 10px; }
  .arx-battle { --bw: min(21vw, 12vh); }
  .arx-bench { gap: 6px; }
  .arx-bench .arx-foot { padding: 12px 6px 6px; }
  .arx-bench .arx-st { font-size: .56rem; gap: 4px; letter-spacing: -.02em; }
  .arx-bench .arx-st svg { width: 8px; height: 8px; }
  .arx-bench .arx-st span { gap: 2px; }
  .arx-bench .arx-pwb { width: 17px; height: 17px; top: 5px; right: 5px; }
  .arx-bench .arx-pwb svg { width: 9px; height: 9px; }
  .arx-acts { gap: 6px; flex-wrap: nowrap; }
  .arx-acts .arx-btn { height: 40px; padding: 0 11px; font-size: .74rem; gap: 5px; white-space: nowrap; }
  .arx-acts .arx-btn .cost { padding: 1px 5px; }
  .arx-field { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-areas: "mid mid" "me foe"; gap: 4px 10px; align-content: center; }
  .arx-mid { grid-area: mid; flex-direction: row; flex-wrap: wrap; gap: 4px 12px; }
  .arx-act.me { grid-area: me; } .arx-act.foe { grid-area: foe; }
  .arx-log { flex-basis: 100%; max-width: none; }
  .arx-act .who { font-size: .6rem; }
  .arx-act .arx-c, .arx-empty-slot { width: min(42vw, calc((100dvh - 250px - var(--bw) * 2.8) * .714)); min-width: 96px; }
  .arx-act .arx-foot { padding: 22px 10px 9px; }
  .arx-act .arx-foot b { font-size: .74rem; }
  .arx-act .arx-st { font-size: .74rem; }
  .arx-log { font-size: .74rem; min-height: 2.8em; }
  .arx-score .n { font-size: 1.8rem; }
  .arx-score { gap: 6px; }
  .arx-score .sep { font-size: .54rem; }
  .arx-pips i { width: 8px; height: 8px; }
  .arx-btn.big { height: 48px; padding: 0 22px; font-size: .92rem; }
  .arx-bench-l { font-size: .58rem; letter-spacing: .1em; }
  .arx-en i { width: 13px; height: 13px; }
  .arx-prev-ko { bottom: 44px; font-size: .56rem; }
  .arx-intro { grid-template-columns: 1fr; grid-template-rows: 1fr auto 1fr; padding: 4vh 0; }
  .arx-intro .arx-c { width: min(38vw, 24vh); }
}
@media (prefers-reduced-motion: reduce) {
  .arx-sweep::before, #arx-act-me, #arx-act-foe, .arx-mvp::before, .arx-hp .prev,
  .arx-beam, .arx-crowd, .arx-c.shiny .arx-foot b, .arx-c.shiny .arx-st em, .arx-c.leg::before, .arx-c.leg .arx-c-in::after, .arx-ult::before, .arx-btn.red { animation: none !important; }
  .arx-shake, .arx-shake-big { animation: none !important; }
}
`;
  document.head.appendChild(st);

  /* ============================================================
     3. OUTILS
     ============================================================ */
  const ICON = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    sndOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
    sndOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.2l2.95 6.2 6.8.85-5 4.7 1.28 6.75L12 17.4l-6.03 3.3 1.28-6.75-5-4.7 6.8-.85z"/></svg>',
    aim: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/></svg>'
  };
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const A = () => window.CannelleAlbum;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => { const r = arr.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function arStats() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(AR_STATS_KEY) || 'null'); } catch (e) { s = null; }
    s = Object.assign({ wins: 0, losses: 0, byLevel: {} }, s || {});
    return s;
  }
  function arSaveStats(s) { try { localStorage.setItem(AR_STATS_KEY, JSON.stringify(s)); } catch (e) { /* silencieux */ } }

  /* ---------- Sons (synthétisés, aucun fichier) ---------- */
  let soundOn = true;
  try { soundOn = localStorage.getItem(AR_SOUND_KEY) !== 'off'; } catch (e) { /* silencieux */ }
  let ac = null;
  function ctx() {
    if (!soundOn) return null;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    const c = ctx(); if (!c) return;
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .2, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol, from, to, delay) {
    const c = ctx(); if (!c) return;
    const t = c.currentTime + (delay || 0);
    const len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(from || 800, t); f.frequency.exponentialRampToValueAtTime(to || 3000, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol || .25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
  }
  const SFX = {
    whoosh: () => noise(.22, .18, 400, 2600),
    hit: () => { tone(140, .18, 'triangle', .35, 60); noise(.12, .22, 1800, 600); },
    crit: () => { tone(200, .25, 'square', .18, 70); noise(.2, .3, 3000, 500); tone(880, .15, 'sine', .12, 1320, .05); },
    heal: () => { [523, 659, 784].forEach((f, i) => tone(f, .18, 'sine', .12, null, i * .07)); },
    shield: () => tone(1200, .18, 'sine', .12, 700),
    ko: () => { tone(330, .4, 'sawtooth', .12, 80); noise(.3, .2, 900, 200); },
    turn: () => { tone(660, .09, 'sine', .12); tone(990, .12, 'sine', .1, null, .08); },
    foeTurn: () => { tone(300, .12, 'square', .08); tone(220, .16, 'square', .08, null, .1); },
    vs: () => { tone(90, .6, 'sawtooth', .22, 40); noise(.5, .3, 200, 4000); },
    ult: () => { tone(220, .9, 'sawtooth', .12, 880); noise(.8, .2, 300, 5000); },
    select: () => tone(880, .06, 'sine', .08),
    gain: () => { tone(1200, .08, 'sine', .07); tone(1600, .1, 'sine', .06, null, .05); },
    win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, .3, 'triangle', .16, null, i * .12)); },
    lose: () => { [392, 349, 311, 262].forEach((f, i) => tone(f, .35, 'triangle', .14, null, i * .16)); }
  };

  /* ============================================================
     4. FENÊTRE + DÉCOR
     ============================================================ */
  const root = document.createElement('div');
  root.className = 'arx';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', "L'Arène");
  root.innerHTML = `
    <div class="arx-scene" aria-hidden="true">
      <div class="arx-sky"></div>
      <div class="arx-crowd"></div>
      <div class="arx-beam l"></div><div class="arx-beam c"></div><div class="arx-beam r"></div>
      <div class="arx-floor"></div>
      <div class="arx-vignette"></div>
    </div>
    <div class="arx-ui">
      <div class="arx-top">
        <div class="arx-brand"><b>L'Arène</b><span id="arx-rec"></span></div>
        <div class="arx-tools">
          <button class="arx-ic" id="arx-snd" type="button" aria-label="Couper le son"></button>
          <button class="arx-ic" id="arx-x" type="button" aria-label="Fermer l'Arène">${ICON.x}</button>
        </div>
      </div>
      <div class="arx-screen" id="arx-screen"></div>
    </div>
    <canvas class="arx-fx" id="arx-fx" aria-hidden="true"></canvas>`;
  document.body.appendChild(root);
  const screen = root.querySelector('#arx-screen');
  const btnX = root.querySelector('#arx-x');
  const btnSnd = root.querySelector('#arx-snd');

  function paintSnd() {
    btnSnd.innerHTML = soundOn ? ICON.sndOn : ICON.sndOff;
    btnSnd.setAttribute('aria-label', soundOn ? 'Couper le son' : 'Activer le son');
  }
  paintSnd();
  btnSnd.addEventListener('click', () => {
    soundOn = !soundOn;
    try { localStorage.setItem(AR_SOUND_KEY, soundOn ? 'on' : 'off'); } catch (e) { /* silencieux */ }
    paintSnd(); if (soundOn) SFX.select();
  });

  /* ---------- Particules (étincelles + poussière) ---------- */
  const cv = root.querySelector('#arx-fx'), g2 = cv.getContext('2d');
  let parts = [], dust = [], raf = null;
  function sizeCv() { const d = window.devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; }
  window.addEventListener('resize', () => { if (root.classList.contains('on')) sizeCv(); });
  function seedDust() {
    dust = [];
    if (reduceMotion) return;
    const d = window.devicePixelRatio || 1;
    for (let i = 0; i < 40; i++) dust.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: (0.6 + Math.random() * 1.6) * d, vy: -(0.1 + Math.random() * 0.35) * d, vx: (Math.random() - .5) * .2 * d, a: .15 + Math.random() * .35 });
  }
  function loop() {
    if (!root.classList.contains('on')) { raf = null; return; }
    g2.clearRect(0, 0, cv.width, cv.height);
    dust.forEach(p => { p.x += p.vx; p.y += p.vy; if (p.y < -10) { p.y = cv.height + 10; p.x = Math.random() * cv.width; }
      g2.globalAlpha = p.a; g2.fillStyle = '#FFE6A6'; g2.beginPath(); g2.arc(p.x, p.y, p.r, 0, 6.283); g2.fill(); });
    parts.forEach(p => { p.vy += p.g; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      g2.globalAlpha = Math.max(0, p.life); g2.fillStyle = p.c;
      if (p.kind === 'spark') { g2.save(); g2.translate(p.x, p.y); g2.rotate(Math.atan2(p.vy, p.vx)); g2.fillRect(-p.s * 1.8, -p.s / 3, p.s * 3.6, p.s / 1.5); g2.restore(); }
      else { g2.beginPath(); g2.arc(p.x, p.y, p.s, 0, 6.283); g2.fill(); } });
    parts = parts.filter(p => p.life > 0);
    g2.globalAlpha = 1;
    raf = requestAnimationFrame(loop);
  }
  function burst(el, opts) {
    if (!el || reduceMotion) return;
    opts = opts || {};
    const d = window.devicePixelRatio || 1, r = el.getBoundingClientRect();
    const cx = (r.left + r.width / 2) * d, cy = (r.top + r.height / 2) * d;
    const colors = opts.colors || ['#FFFFFF', '#FFE6A6', '#FF8A6B'];
    const n = opts.n || 26;
    for (let i = 0; i < n; i++) {
      const ang = opts.up ? (-Math.PI / 2 + (Math.random() - .5) * 1.2) : Math.random() * Math.PI * 2;
      const sp = (opts.speed || 6) * (0.4 + Math.random()) * d;
      parts.push({ kind: opts.kind || 'spark', x: cx + (Math.random() - .5) * r.width * d * .3, y: cy + (Math.random() - .5) * r.height * d * .3,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: (opts.gravity !== undefined ? opts.gravity : .18) * d,
        s: (opts.size || 2.2) * (0.6 + Math.random()) * d, c: pick(colors), life: 1, decay: .014 + Math.random() * .02 });
    }
  }

  /* ============================================================
     5. CARTES
     ============================================================ */
  // Icônes des pouvoirs
  const PICON = {
    soin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/></svg>',
    bouclier: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l8 3v6c0 5.2-3.4 9.6-8 11-4.6-1.4-8-5.8-8-11V5z"/></svg>',
    double: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6l6 6-6 6M13 6l6 6-6 6"/></svg>',
    ultime: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l2.6 7.2L22 9l-5.8 4.6L18 21l-6-4.2L6 21l1.8-7.4L2 9l7.4-.8z"/></svg>'
  };
  function pctOf(o) { return o.max ? Math.max(0, o.hp / o.max * 100) : 100; }
  function rarColor(r) { return A().rarity[r] ? A().rarity[r].color : '#fff'; }
  function cardHTML(c, o) {
    o = o || {};
    const pw = c.power ? A().powers[c.power].name : '';
    return `
      <button class="arx-c ${c.shiny ? 'shiny' : ''} ${c.rarity === 'legendaire' ? 'leg' : ''} ${o.cls || ''}" type="button" ${o.attr || ''} style="--rc:${rarColor(c.rarity)}" aria-label="${esc(c.name)}, attaque ${c.atk}, points de vie ${o.hp !== undefined ? o.hp : c.pv}">
        <div class="arx-c-in">
          <img src="${A().imgDir}${esc(c.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
          ${c.shiny ? '<span class="arx-sweep"></span>' : ''}
          ${pw ? `<span class="arx-pwb" title="${esc(pw)} : ${esc(A().powers[c.power].desc)}">${PICON[c.power] || ''}</span>` : ''}

          <div class="arx-foot">
            ${pw ? `<span class="arx-pwl" title="${esc(A().powers[c.power].desc)}">${PICON[c.power] || ''}${esc(pw)}</span>` : ''}
            <b>${esc(c.name)}</b>
            <div class="arx-st"><span class="a">${A().icons.sword}<em data-atk>${c.atk}</em></span><span class="h">${A().icons.heart}<em data-hp>${o.hp !== undefined ? o.hp : c.pv}</em></span></div>
            ${o.hp !== undefined ? `<div class="arx-hp"><b class="ghost" style="width:${pctOf(o)}%"></b><i style="width:${pctOf(o)}%"></i><b class="prev"></b></div>` : ''}
          </div>
          ${o.aim ? `<div class="arx-aim">${ICON.aim}<span data-prev></span></div>` : ''}
        </div>
      </button>`;
  }
  function rarScore(c) { return AR_RARITY_ORDER.indexOf(c.rarity) * 100 + c.atk * 3 + c.pv + (c.power ? 5 : 0); }

  /* ============================================================
     6. ÉCRAN D'ACCUEIL : niveau + deck
     ============================================================ */
  let mode = 'lobby';
  let level = 'cannelle';
  let picked = [];
  let B = null;

  function owned() { return A().cards().filter(c => c.owned); }
  function deckSize() { return Math.min(AR_DECK_SIZE, owned().length); }
  function setRec() {
    const s = arStats();
    root.querySelector('#arx-rec').textContent = `${s.wins} victoire${s.wins > 1 ? 's' : ''} · ${s.losses} défaite${s.losses > 1 ? 's' : ''}`;
  }

  function renderLobby() {
    mode = 'lobby';
    btnX.classList.remove('armed'); btnX.innerHTML = ICON.x;
    const mine = owned();
    picked = picked.filter(k => mine.some(c => c.key === k));
    if (mine.length < AR_MIN_DECK) {
      screen.innerHTML = `<div class="arx-lobby"><div class="arx-hero"><h1>L'Arène</h1></div>
        <div class="arx-empty"><p>Il te faut au moins ${AR_MIN_DECK} cartes pour combattre (tu en as ${mine.length}).</p><p>Ouvre des boosters à la Grande Roue pour gagner des cartes, puis reviens ici.</p><div><button class="arx-btn" type="button" data-close>Retour à l'album</button></div></div></div>`;
      return;
    }
    const size = deckSize();
    const s = arStats();
    const byKey = k => mine.find(c => c.key === k);
    const sorted = mine.slice().sort((a, b) => rarScore(b) - rarScore(a));
    screen.innerHTML = `
      <div class="arx-lobby" id="arx-lobby">
        <div class="arx-hero"><h1>L'Arène</h1><p>Mets 3 points avant Cannelle et gagne des fragments pour l'atelier.</p></div>
        <div class="arx-rules-box">
          <span>1. Choisis ta <b>carte de combat</b> en secret. Les 4 autres attendent sur ton <b>banc</b>.</span>
          <span>2. Chaque tour, tu gagnes <b>1 énergie</b> (5 max). Tu peux <b>échanger</b> ta carte avec le banc (1 énergie), puis tu <b>attaques</b> : normale (gratuite), <b>puissante</b> (2 énergies, double dégâts) ou <b>Ultime</b> des Légendaires (3 énergies).</span>
          <span>3. Une carte K.O. rapporte <b>1 point</b> (<b>2</b> pour une Légendaire). Le premier à <b>3 points</b> gagne.</span>
        </div>
        <div class="arx-sec-t">Niveau</div>
        ${(() => { const d = arDaily(), left = Math.max(0, AR_DAILY_REWARDED_WINS - d.wins); return `<p class="arx-daily">${left ? `Encore <b>${left} victoire${left > 1 ? 's' : ''} récompensée${left > 1 ? 's' : ''}</b> aujourd'hui.` : 'Récompenses du jour gagnées : tu peux continuer à jouer pour le plaisir, la suite demain !'}</p>`; })()}
        <div class="arx-levels">${Object.keys(AR_LEVELS).map(k => {
          const L = AR_LEVELS[k], w = s.byLevel[k] || 0;
          const rw = [`+${L.croq} fragments`];
          return `<button class="arx-lv ${level === k ? 'on' : ''}" type="button" data-lv="${k}" aria-pressed="${level === k}">
            <b>${esc(L.name)}<i>${'★'.repeat(Object.keys(AR_LEVELS).indexOf(k) + 1)}</i></b>
            <p>${esc(L.desc)}</p>
            <div class="rw">${rw.map(x => `<span>${x}</span>`).join('')}</div>
            <span class="wins">${w} victoire${w > 1 ? 's' : ''} à ce niveau</span>
          </button>`;
        }).join('')}</div>
        <div class="arx-sec-t">Ton deck<span>${picked.length} / ${size}</span></div>
        <div class="arx-slots" style="grid-template-columns:repeat(${size},minmax(0,1fr));max-width:${size * 152}px">${Array.from({ length: size }, (_, i) => {
          const c = picked[i] && byKey(picked[i]);
          return `<div class="arx-slot">${c ? cardHTML(c, { attr: `data-unpick="${c.key}" title="Retirer ${esc(c.name)}"` }) : i + 1}</div>`;
        }).join('')}</div>
        <div class="arx-deck-acts">
          <button class="arx-btn ghost" type="button" data-auto>Deck auto</button>
          <button class="arx-btn big" type="button" data-fight ${picked.length === size ? '' : 'disabled'}>Combattre</button>
        </div>
        <div class="arx-sec-t">Ta collection<span>Touche une carte pour l'ajouter</span></div>
        <div class="arx-pick">${sorted.map(c => cardHTML(c, { cls: picked.indexOf(c.key) !== -1 ? 'chosen' : '', attr: `data-pick="${c.key}"` })).join('')}</div>
      </div>`;
  }

  /* ============================================================
     7. COMBAT (carte de combat + banc, façon Pokémon TCG Pocket)
     ============================================================ */
  const BOLT = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2 4.5 13.5h6L9.5 22l9-11.5h-6z"/></svg>';
  const PAW = '<svg viewBox="0 0 100 100" fill="currentColor"><ellipse cx="50" cy="63" rx="23" ry="19"/><ellipse cx="22" cy="42" rx="9.5" ry="12.5"/><ellipse cx="40" cy="25" rx="9.5" ry="12.5"/><ellipse cx="60" cy="25" rx="9.5" ry="12.5"/><ellipse cx="78" cy="42" rx="9.5" ry="12.5"/></svg>';
  function enemyDeck(mine) {
    const all = A().cards(), used = {}, L = AR_LEVELS[level];
    return mine.map(m => {
      const ri = Math.max(0, Math.min(AR_RARITY_ORDER.length - 1, AR_RARITY_ORDER.indexOf(m.rarity) + L.shift));
      // jamais les mêmes cartes que toi : si la rareté visée est épuisée, on descend d'un cran
      const mineKeys = mine.map(x => x.key);
      let pool = [];
      for (let r = ri; r >= 0 && !pool.length; r--) pool = all.filter(c => c.rarity === AR_RARITY_ORDER[r] && !used[c.key] && mineKeys.indexOf(c.key) === -1);
      if (!pool.length) pool = all.filter(c => !used[c.key] && mineKeys.indexOf(c.key) === -1);
      if (!pool.length) pool = all.filter(c => !used[c.key]);
      const c = pick(pool);
      used[c.key] = 1;
      // les cartes de Cannelle ne sont jamais brillantes : on retire le bonus éventuel
      return Object.assign({}, c, c.shiny ? { shiny: false, atk: Math.round(c.atk / 1.1), pv: Math.round(c.pv / 1.1) } : {});
    });
  }
  const unit = (c, side, i) => ({ id: side + i, side, c, hp: c.pv, max: c.pv, ult: false });
  const sideOf = s => B[s];
  const other = s => (s === 'me' ? 'foe' : 'me');
  const aliveOf = s => B[s].deck.filter(u => u.hp > 0);
  const benchOf = s => aliveOf(s).filter(u => u !== B[s].act);
  const byId = id => B && B.me.deck.concat(B.foe.deck).find(u => u.id === id);
  const elOf = u => u && screen.querySelector(`[data-u="${u.id}"]`);

  function say(kind) {
    const b = screen.querySelector('#arx-bubble');
    if (!b || !AR_LINES[kind]) return;
    b.textContent = pick(AR_LINES[kind]);
    b.classList.add('on');
    clearTimeout(say.t);
    say.t = setTimeout(() => b.classList.remove('on'), 2400);
  }
  function log(html) { const l = screen.querySelector('#arx-log'); if (l) l.innerHTML = html; }
  async function banner(text, foe) {
    const bn = document.createElement('div');
    bn.className = 'arx-banner' + (foe ? ' foe' : '');
    bn.innerHTML = `<span>${text}</span>`;
    root.querySelector('.arx-ui').appendChild(bn);
    (foe ? SFX.foeTurn : SFX.turn)();
    await wait(reduceMotion ? 400 : 950);
    bn.remove();
  }
  function shake(big) {
    if (reduceMotion) return;
    const b = screen.querySelector('.arx-battle'); if (!b) return;
    b.classList.remove('arx-shake', 'arx-shake-big'); void b.offsetWidth;
    b.classList.add(big ? 'arx-shake-big' : 'arx-shake');
  }
  function floatNum(u, text, kind, sub) {
    const e = elOf(u); if (!e) return;
    const n = document.createElement('span');
    n.className = 'arx-num ' + kind;
    n.innerHTML = text + (sub ? `<small>${sub}</small>` : '');
    e.appendChild(n);
    setTimeout(() => n.remove(), 1150);
  }
  function slash(u, color) {
    const e = elOf(u); if (!e || reduceMotion) return;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('class', 'arx-slash');
    s.style.setProperty('--sc', color);
    s.innerHTML = '<path d="M18 22 L78 70"/><path d="M28 14 L86 58"/><path d="M12 34 L68 80"/>';
    e.appendChild(s);
    setTimeout(() => s.remove(), 450);
  }
  function refreshUnit(u) {
    const e = elOf(u); if (!e) return;
    e.querySelector('[data-hp]').textContent = u.hp;
    const pct = Math.max(0, u.hp / u.max * 100);
    const bar = e.querySelector('.arx-hp');
    if (bar) {
      bar.querySelector('i').style.width = pct + '%';
      const g = bar.querySelector('.ghost'); if (g) g.style.width = pct + '%';
      bar.classList.toggle('mid', pct <= 60 && pct > 30); bar.classList.toggle('low', pct <= 30);
    }
    if (u.c.power === 'ultime') e.querySelectorAll('.arx-pwl, .arx-pwb').forEach(x => x.classList.toggle('used', u.ult));
    if (u.hp <= 0 && !e.classList.contains('ko')) {
      e.classList.add('ko');
      const k = document.createElement('span'); k.className = 'arx-ko'; k.textContent = 'K.O.';
      e.querySelector('.arx-c-in').appendChild(k);
    }
  }

  // Aperçu des dégâts sur la barre de PV adverse (survol des boutons d'attaque)
  function showPreview(mult) {
    hidePreview();
    if (!B || !B.me.act || !B.foe.act) return;
    const t = B.foe.act, d = damage(B.me.act, t, mult), e = elOf(t);
    if (!e) return;
    const pv = e.querySelector('.arx-hp .prev');
    if (pv) {
      const after = Math.max(0, t.hp - d);
      pv.style.left = (after / t.max * 100) + '%';
      pv.style.width = ((t.hp - after) / t.max * 100) + '%';
      pv.classList.add('on');
    }
    if (d >= t.hp) { const k = document.createElement('span'); k.className = 'arx-prev-ko'; k.textContent = 'K.O. !'; e.appendChild(k); }
  }
  function hidePreview() {
    screen.querySelectorAll('.arx-hp .prev.on').forEach(x => x.classList.remove('on'));
    screen.querySelectorAll('.arx-prev-ko').forEach(x => x.remove());
  }

  // Dégâts d'une attaque (1re attaque de la partie réduite, Bouclier)
  function damage(att, def, mult) {
    let d = att.c.atk * (mult || 1);
    if (!B.firstDone) d *= AR_FIRST_HIT;
    if (def.c.power === 'bouclier') d *= (1 - AR_SHIELD);
    return Math.max(1, Math.round(d));
  }
  // Note d'un duel : combien de coups pour mettre K.O. l'autre, comparé à l'inverse
  function duelScore(u, o) {
    if (!o) return u.hp / 50 + u.c.atk / 20;
    const mine = Math.ceil(o.hp / Math.max(1, damage(u, o))), theirs = Math.ceil(u.hp / Math.max(1, damage(o, u)));
    return theirs - mine + u.hp / 1000;
  }
  function aiBest(s, vs) {
    const list = aliveOf(s);
    if (Math.random() < AR_LEVELS[level].distract) return pick(list);
    return list.slice().sort((a, b) => duelScore(b, vs) - duelScore(a, vs) + (Math.random() - .5) * .3)[0];
  }

  /* ---------- Plateau ---------- */
  function backHTML(id) {
    return `<div class="arx-c back" ${id ? `data-u="${id}"` : ''}><div class="arx-c-in">${PAW}</div></div>`;
  }
  function unitHTML(u, cls) { return cardHTML(u.c, { hp: u.hp, max: u.max, attr: `data-u="${u.id}"`, cls: cls || '' }); }
  function renderBattle() {
    const L = AR_LEVELS[level];
    const lead = B.foe.deck.slice().sort((a, b) => rarScore(b.c) - rarScore(a.c))[0];
    screen.innerHTML = `
      <div class="arx-battle">
        <div class="arx-foe-h">
          <div class="arx-avatar"><img src="${A().imgDir}${esc(lead.c.img)}" alt=""></div>
          <div class="arx-foe-name"><b>Cannelle</b><span>Niveau ${esc(L.name)}</span></div>
          <div class="arx-bubble" id="arx-bubble" aria-live="polite"></div>
        </div>
        <div class="arx-bench foe" id="arx-bench-foe"></div>
        <div class="arx-field">
          <div class="arx-act me"><span class="who">Toi</span><div id="arx-act-me"></div><div class="arx-en" id="arx-en-me" aria-label="Ton énergie"></div></div>
          <div class="arx-mid">
            <div class="arx-score" id="arx-score"></div>
            <div class="arx-turn" id="arx-turn"></div>
            <div class="arx-log" id="arx-log" aria-live="polite"></div>
          </div>
          <div class="arx-act foe"><span class="who">Cannelle</span><div id="arx-act-foe"></div><div class="arx-en" id="arx-en-foe" aria-label="Énergie de Cannelle"></div></div>
        </div>
        <div class="arx-acts" id="arx-acts"></div>
        <div class="arx-bench me" id="arx-bench-me"></div>
        <div class="arx-bench-l" id="arx-bench-l">Ton banc</div>
      </div>`;
    renderZones();
  }
  function renderZones(anim) {
    anim = anim || {};
    const setup = B.phase === 'setup';
    ['me', 'foe'].forEach(s => {
      const act = B[s].act, slot = screen.querySelector('#arx-act-' + s);
      if (slot) slot.innerHTML = act ? (setup && s === 'foe' && !B.revealed ? backHTML() : unitHTML(act, anim[act.id] || '')) : '<div class="arx-empty-slot"></div>';
      const bench = screen.querySelector('#arx-bench-' + s);
      if (bench) {
        const list = setup && !B[s].act ? aliveOf(s) : benchOf(s);
        bench.innerHTML = list.map(u => (s === 'foe' && setup && !B.revealed) ? backHTML() : unitHTML(u, anim[u.id] || '')).join('');
      }
    });
    renderHud();
  }
  function renderHud() {
    const sc = screen.querySelector('#arx-score');
    if (sc) {
      const mp = Math.min(B.me.pts, AR_WIN_POINTS), fp = Math.min(B.foe.pts, AR_WIN_POINTS);
      const pm = +(sc.dataset.m || 0), pf = +(sc.dataset.f || 0);
      const pips = (n, prev, cls) => Array.from({ length: AR_WIN_POINTS }, (_, i) => `<i class="${i < n ? cls : ''} ${i < n && i >= prev ? 'pop' : ''}"></i>`).join('');
      sc.innerHTML = `<span class="n me ${mp > pm ? 'bump' : ''}">${mp}</span><span class="sep">points<br>sur ${AR_WIN_POINTS}</span><span class="n foe ${fp > pf ? 'bump' : ''}">${fp}</span>
        <span class="arx-pips">${pips(mp, pm, 'me')}</span><span></span><span class="arx-pips">${pips(fp, pf, 'foe')}</span>`;
      if (mp > pm) burst(sc.querySelector('.n.me'), { n: 30, speed: 6, colors: ['#FFE6A6', '#E8C06A', '#FFFFFF'] });
      if (fp > pf) burst(sc.querySelector('.n.foe'), { n: 30, speed: 6, colors: ['#FF9C8C', '#FF6B5A', '#FFFFFF'] });
      sc.dataset.m = mp; sc.dataset.f = fp;
    }
    ['me', 'foe'].forEach(s2 => {
      const a = screen.querySelector('.arx-act.' + s2);
      if (a) a.classList.toggle('turn', B.phase === 'play' && B.turn === s2);
    });
    ['me', 'foe'].forEach(s => {
      const el = screen.querySelector('#arx-en-' + s);
      if (!el) return;
      const n = B[s].en, prev = +(el.dataset.n || 0);
      el.innerHTML = Array.from({ length: AR_ENERGY_MAX }, (_, i) => `<i class="${i < n ? 'on' : ''} ${i < n && i >= prev ? 'gain' : ''}">${BOLT}</i>`).join('');
      el.dataset.n = n;
      el.setAttribute('aria-label', (s === 'me' ? 'Ton énergie : ' : 'Énergie de Cannelle : ') + n + ' sur ' + AR_ENERGY_MAX);
    });
    const tu = screen.querySelector('#arx-turn');
    if (tu) tu.textContent = B.phase === 'setup' ? 'Préparation' : B.phase === 'over' ? 'Fin de la partie' : B.phase === 'replace' ? 'Remplacement' : (B.turn === 'me' ? `Tour ${B.n} · À toi` : `Tour ${B.n} · Cannelle`);
    // états cliquables
    const myTurn = B.phase === 'play' && B.turn === 'me' && !B.busy;
    screen.querySelectorAll('#arx-bench-me [data-u]').forEach(e => {
      e.classList.toggle('pick', B.phase === 'setup' || B.phase === 'replace');
      e.classList.toggle('can-swap', myTurn && !B.swapped && B.me.en >= AR_COST_SWAP);
    });
    const foeAct = elOf(B.foe.act);
    if (foeAct) foeAct.classList.toggle('target', myTurn);
    const acts = screen.querySelector('#arx-acts'), bl = screen.querySelector('#arx-bench-l');
    if (acts) {
      if (B.phase === 'setup' || B.phase === 'replace') acts.innerHTML = '';
      else if (myTurn) {
        const me = B.me.act, foe = B.foe.act, d = damage(me, foe), dp = damage(me, foe, AR_POWER_MULT);
        const cost = n => `<span class="cost">${n}${BOLT}</span>`;
        const ultOk = me.c.power === 'ultime' && !me.ult;
        acts.innerHTML = `<button class="arx-btn" type="button" data-attack>Attaque · ${d}</button>
          <button class="arx-btn pow" type="button" data-power ${B.me.en >= AR_COST_POWER ? '' : 'disabled'}>Puissante · ${dp} ${cost(AR_COST_POWER)}</button>
          ${ultOk ? `<button class="arx-btn red" type="button" data-ult ${B.me.en >= AR_COST_ULT ? '' : 'disabled'}>Ultime ${cost(AR_COST_ULT)}</button>` : ''}
`;
      } else acts.innerHTML = '';
    }
    if (bl) bl.textContent = B.phase === 'setup' ? 'Choisis ta carte de combat' : B.phase === 'replace' ? 'Choisis ta prochaine carte' : (myTurn && !B.swapped && B.me.en >= AR_COST_SWAP ? `Ton banc · échange : ${AR_COST_SWAP} énergie` : 'Ton banc');
  }

  /* ---------- Déroulé d'une partie ---------- */
  async function startBattle() {
    const mine = picked.map(k => owned().find(c => c.key === k)).filter(Boolean);
    const foe = enemyDeck(mine);
    B = { me: { deck: mine.map((c, i) => unit(c, 'me', i)), act: null, pts: 0, en: 0 },
          foe: { deck: shuffle(foe).map((c, i) => unit(c, 'foe', i)), act: null, pts: 0, en: 0 },
          turn: 'me', phase: 'intro', busy: true, n: 1, swapped: false, firstDone: false, revealed: false };
    mode = 'battle';
    btnX.innerHTML = `${ICON.x}<span>Abandonner</span>`;
    renderBattle();
    // Intro VS
    const myLead = B.me.deck.slice().sort((a, b) => rarScore(b.c) - rarScore(a.c))[0];
    const foeLead = B.foe.deck.slice().sort((a, b) => rarScore(b.c) - rarScore(a.c))[0];
    const intro = document.createElement('div');
    intro.className = 'arx-intro';
    intro.innerHTML = `<div class="side l">${cardHTML(myLead.c)}<span class="who">TOI</span></div><div class="arx-vs">VS</div><div class="side r">${cardHTML(foeLead.c)}<span class="who">CANNELLE</span></div>`;
    root.querySelector('.arx-ui').appendChild(intro);
    SFX.whoosh();
    await wait(reduceMotion ? 300 : 480);
    SFX.vs(); shake(true);
    burst(intro.querySelector('.arx-vs'), { n: 50, speed: 9, colors: ['#FFE6A6', '#FF6B5A', '#FFFFFF'] });
    await wait(reduceMotion ? 600 : 1300);
    intro.remove();
    if (!B) return;
    // Préparation : chacun choisit sa carte de combat en secret
    B.phase = 'setup'; B.busy = false;
    say('start');
    log('');
    renderZones();
  }

  async function chooseStarter(u) {
    if (!B || B.phase !== 'setup' || B.busy) return;
    B.busy = true;
    B.me.act = u;
    B.foe.act = aiBest('foe', null);
    SFX.select();
    renderZones({ [u.id]: 'enter' });
    log('');
    await wait(500);
    if (!B) return;
    B.revealed = true;
    SFX.whoosh();
    renderZones({ [B.foe.act.id]: 'reveal' });
    burst(elOf(B.foe.act), { n: 30, speed: 6, colors: ['#FFE6A6', '#FFFFFF'] });
    await wait(700);
    if (!B) return;
    // Pile ou face pour savoir qui commence
    const meFirst = Math.random() < .5;
    const coin = document.createElement('div');
    coin.className = 'arx-coin';
    coin.innerHTML = `<div class="c" style="--turns:${meFirst ? 1800 : 1980}deg"><span class="h">${PAW}</span><span class="t">${PAW}</span></div><b>${meFirst ? 'Tu commences !' : 'Cannelle commence !'}</b>`;
    root.querySelector('.arx-ui').appendChild(coin);
    SFX.whoosh();
    await wait(reduceMotion ? 700 : 2100);
    coin.remove();
    if (!B) return;
    B.phase = 'play';
    B.turn = meFirst ? 'me' : 'foe';
    await nextTurn(true);
  }

  async function nextTurn(first) {
    if (!B || B.phase === 'over') return;
    B.swapped = false;
    const gained = B[B.turn].en < AR_ENERGY_MAX;
    B[B.turn].en = Math.min(AR_ENERGY_MAX, B[B.turn].en + 1);
    if (gained) flyBolt(B.turn);
    if (B.turn === 'me') {
      await banner('À TOI !');
      if (!B) return;
      B.busy = false;

      renderHud();
    } else {
      B.busy = true; renderHud();
      await banner('TOUR DE CANNELLE', true);
      if (!B) return;
      await enemyTurn();
    }
  }

  // Un éclair part du centre et rejoint la jauge d'énergie
  function flyBolt(s) {
    const gauge = screen.querySelector('#arx-en-' + s), mid = screen.querySelector('#arx-score');
    if (!gauge || !mid || reduceMotion) return;
    const slot = gauge.children[Math.max(0, B[s].en - 1)] || gauge;
    const a = mid.getBoundingClientRect(), b = slot.getBoundingClientRect();
    const bolt = document.createElement('span');
    bolt.className = 'arx-bolt' + (s === 'foe' ? ' foe' : '');
    bolt.innerHTML = BOLT;
    bolt.style.left = (a.left + a.width / 2) + 'px'; bolt.style.top = (a.top + a.height / 2) + 'px';
    root.appendChild(bolt);
    const dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
    bolt.animate([{ transform: 'translate(0,0) scale(1.6)', opacity: 0 }, { transform: `translate(${dx * .5}px, ${dy * .5 - 40}px) scale(1.2)`, opacity: 1, offset: .5 }, { transform: `translate(${dx}px, ${dy}px) scale(.6)`, opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.4,.1,.3,1)' })
      .finished.then(() => { bolt.remove(); SFX.gain(); renderHud(); }).catch(() => bolt.remove());
  }

  // Une carte K.O. se brise en deux morceaux qui tombent
  function shatter(u) {
    const e = elOf(u); if (!e || reduceMotion) return;
    const img = e.querySelector('img'); const r = e.getBoundingClientRect();
    if (!img || !r.width) return;
    const halves = [
      { clip: 'polygon(0 0, 58% 0, 44% 38%, 56% 62%, 40% 100%, 0 100%)', to: `translate(-${r.width * .35}px, ${r.height * .45}px) rotate(-22deg)` },
      { clip: 'polygon(58% 0, 100% 0, 100% 100%, 40% 100%, 56% 62%, 44% 38%)', to: `translate(${r.width * .35}px, ${r.height * .5}px) rotate(18deg)` }
    ];
    halves.forEach(h => {
      const d = document.createElement('div');
      d.className = 'arx-shard';
      Object.assign(d.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', backgroundImage: `url("${img.src}")`, clipPath: h.clip });
      d.style.setProperty('--rc', rarColor(u.c.rarity));
      root.appendChild(d);
      d.animate([{ transform: 'none', opacity: 1, filter: 'brightness(1.6)' }, { transform: h.to, opacity: 0, filter: 'brightness(.6) grayscale(1)' }], { duration: 900, easing: 'cubic-bezier(.4,.1,.7,1)' })
        .finished.then(() => d.remove()).catch(() => d.remove());
    });
    e.style.opacity = '.18';
  }
  function bigHit(t, strong) {
    const e = elOf(t); if (!e || reduceMotion) return;
    const r = e.getBoundingClientRect();
    const f = document.createElement('div'); f.className = 'arx-flash';
    f.style.setProperty('--fx', (r.left + r.width / 2) + 'px'); f.style.setProperty('--fy', (r.top + r.height / 2) + 'px');
    root.querySelector('.arx-ui').appendChild(f); setTimeout(() => f.remove(), 420);
    if (strong) { const b = screen.querySelector('.arx-battle'); if (b) { b.classList.remove('zoom'); void b.offsetWidth; b.classList.add('zoom'); } }
  }

  async function swap(u) {
    if (!B || B.phase !== 'play' || B.turn !== 'me' || B.busy || B.swapped || u === B.me.act || u.hp <= 0) return;
    if (B.me.en < AR_COST_SWAP) return;
    B.swapped = true; B.me.en -= AR_COST_SWAP;
    const old = B.me.act; B.me.act = u;
    SFX.select();
    renderZones({ [u.id]: 'enter' });
    log(`<b>${esc(u.c.name)}</b> entre en combat, <b>${esc(old.c.name)}</b> retourne sur le banc.`);
  }

  // Une attaque animée de « s » sur la carte de combat adverse (avec Ultime éventuel)
  async function attack(s, mode) {
    const ult = mode === 'ult', power = mode === 'power';
    if (ult) B[s].en -= AR_COST_ULT;
    if (power) B[s].en -= AR_COST_POWER;
    renderHud();
    const o = other(s), att = B[s].act, tgt = B[o].act;
    const aEl = elOf(att), tEl = elOf(tgt);
    let splash = [];
    if (ult) {
      att.ult = true; refreshUnit(att);
      SFX.ult();
      const ov = document.createElement('div');
      ov.className = 'arx-ult';
      ov.innerHTML = `${cardHTML(att.c)}<h3>ULTIME</h3>`;
      root.querySelector('.arx-ui').appendChild(ov);
      if (s === 'foe') say('ult');
      await wait(reduceMotion ? 500 : 1300);
      ov.remove();
      if (!B) return;
      splash = benchOf(o);
    }
    if (power && aEl) {
      SFX.ult();
      const g = document.createElement('span'); g.className = 'arx-charge'; aEl.appendChild(g);
      burst(aEl, { n: 26, up: true, speed: 3, gravity: -.03, kind: 'dot', size: 2.2, colors: ['#7FD8FF', '#D5F4FF', '#FFFFFF'] });

      await wait(reduceMotion ? 200 : 600);
      g.remove();
      if (!B) return;
    }
    if (aEl && tEl && !reduceMotion) {
      const ra = aEl.getBoundingClientRect(), rt = tEl.getBoundingClientRect();
      const dx = (rt.left + rt.width / 2) - (ra.left + ra.width / 2), dy = (rt.top + rt.height / 2) - (ra.top + ra.height / 2);
      SFX.whoosh();
      aEl.style.zIndex = 20;
      const base = getComputedStyle(aEl).transform;
      aEl.animate([
        { transform: base },
        { transform: `translate(${dx * .72}px, ${dy * .72}px) scale(1.1) rotate(${dx > 0 ? 6 : -6}deg)`, offset: .45 },
        { transform: `translate(${dx * .64}px, ${dy * .64}px) scale(1.06)`, offset: .6 },
        { transform: base }
      ], { duration: 620, easing: 'cubic-bezier(.3,.7,.3,1)' }).finished.then(() => { aEl.style.zIndex = ''; }).catch(() => {});
      await wait(270);
    }
    if (ult) {
      const r = (tEl || aEl).getBoundingClientRect();
      const w = document.createElement('div');
      w.className = 'arx-wave'; w.style.left = (r.left + r.width / 2) + 'px'; w.style.top = (r.top + r.height / 2) + 'px';
      root.appendChild(w); setTimeout(() => w.remove(), 750);
    }
    const hits = (!ult && att.c.power === 'double' && Math.random() < AR_DOUBLE_CHANCE) ? 2 : 1;
    let total = 0;
    const kos = [];
    const hit = (t, mult, isMain) => {
      if (t.hp <= 0) return;
      const d = damage(att, t, mult);
      t.hp = Math.max(0, t.hp - d);
      if (isMain) total += d;
      const e = elOf(t);
      if (e) { e.classList.remove('arx-hit'); void e.offsetWidth; e.classList.add('arx-hit'); }
      slash(t, rarColor(att.c.rarity));
      burst(e, { n: isMain ? 30 : 16, speed: isMain ? 7 : 5, colors: ['#FFFFFF', rarColor(att.c.rarity), '#FF8A6B'] });
      if (t.c.power === 'bouclier' && e) { const sh = document.createElement('span'); sh.className = 'arx-shield-fx'; e.appendChild(sh); setTimeout(() => sh.remove(), 520); SFX.shield(); }
      floatNum(t, `−${d}`, isMain && (d >= 100 || power) ? 'big' : 'dmg', power && isMain ? 'puissante' : (t.c.power === 'bouclier' ? 'bouclier' : ''));
      refreshUnit(t);
      if (t.hp <= 0) kos.push(t);
    };
    for (let h = 0; h < hits; h++) {
      if (h) await wait(280);
      if (power || ult) { bigHit(tgt, true); await wait(reduceMotion ? 0 : 110); }   // micro-pause avant l'impact
      (power || ult ? SFX.crit : SFX.hit)(); shake(ult || power || hits === 2);
      hit(tgt, power ? AR_POWER_MULT : 1, true);
    }
    for (const t of splash) { await wait(140); SFX.hit(); hit(t, AR_ULT_SPLASH, false); }
    B.firstDone = true;
    if (att.c.power === 'soin' && att.hp > 0 && att.hp < att.max) {
      await wait(250);
      const before = att.hp; att.hp = Math.min(att.max, att.hp + Math.round(att.max * AR_HEAL));
      SFX.heal();
      burst(elOf(att), { n: 22, up: true, speed: 3, gravity: -.02, kind: 'dot', size: 2.4, colors: ['#8BE0A8', '#D5FFE3', '#FFFFFF'] });
      floatNum(att, `+${att.hp - before}`, 'heal', 'soin');
      refreshUnit(att);
    }
    const who = `<b>${esc(att.c.name)}</b>`;
    log(ult ? `${who} lance son Ultime : <em>−${total}</em> à ${esc(tgt.c.name)}, et tout le banc touché !`
             : `${who} ${power ? 'lance une attaque puissante sur' : 'frappe'} ${esc(tgt.c.name)} <em>−${total}</em>${hits === 2 ? ' · Double frappe !' : ''}`);
    // K.O. et points
    for (const t of kos) {
      const p = AR_POINTS[t.c.rarity] || 1;
      B[s].pts += p;
      att.kos = (att.kos || 0) + p;
      setTimeout(() => shatter(t), 420);
      const e = elOf(t);
      setTimeout(() => { SFX.ko(); burst(e, { n: 60, speed: 7, size: 2.6, kind: 'dot', colors: ['#9AA2B5', '#FFFFFF', rarColor(t.c.rarity)] }); }, 150);
      if (e) { const tag = document.createElement('span'); tag.className = 'arx-pts'; tag.textContent = `+${p} point${p > 1 ? 's' : ''}`; e.appendChild(tag); }
    }
    if (kos.length) {
      say(s === 'foe' ? 'myKO' : 'lostKO');
      log(`${who} met ${kos.map(t => esc(t.c.name)).join(' et ')} K.O. ! <b>+${kos.reduce((n, t) => n + (AR_POINTS[t.c.rarity] || 1), 0)}</b>`);
    }
    renderHud();
    await wait(reduceMotion ? 300 : 900);
  }

  function winner() {
    if (B.me.pts >= AR_WIN_POINTS || !aliveOf('foe').length) return 'me';
    if (B.foe.pts >= AR_WIN_POINTS || !aliveOf('me').length) return 'foe';
    return null;
  }

  // Après une attaque : remplacements, victoire, tour suivant
  async function afterAttack(s) {
    const w = winner();
    if (w) { endBattle(w === 'me'); return; }
    const o = other(s);
    // cartes K.O. qui quittent le plateau
    renderZones();
    if (B[o].act.hp <= 0) {
      if (o === 'foe') {
        await wait(300);
        B.foe.act = aiBest('foe', B.me.act);
        renderZones({ [B.foe.act.id]: 'enter' });
        log(`Cannelle envoie <b>${esc(B.foe.act.c.name)}</b> au combat.`);
        SFX.whoosh();
        await wait(700);
      } else {
        B.phase = 'replace'; B.busy = false; B.me.act = null;
        renderZones();
        return; // la suite reprend quand tu choisis ta carte (chooseReplacement)
      }
    }
    B.turn = o; if (o === 'me') B.n++;
    await nextTurn();
  }

  async function chooseReplacement(u) {
    if (!B || B.phase !== 'replace' || u.hp <= 0) return;
    B.me.act = u; B.phase = 'play'; B.busy = true;
    SFX.select();
    renderZones({ [u.id]: 'enter' });
    log(`<b>${esc(u.c.name)}</b> entre en combat !`);
    await wait(600);
    B.turn = 'me'; B.n++;
    await nextTurn();
  }

  async function playerAttack(mode) {
    if (!B || B.phase !== 'play' || B.turn !== 'me' || B.busy) return;
    if (mode === 'power' && B.me.en < AR_COST_POWER) return;
    if (mode === 'ult' && (B.me.en < AR_COST_ULT || B.me.act.c.power !== 'ultime' || B.me.act.ult)) return;
    B.busy = true; hidePreview(); renderHud();
    await attack('me', mode || 'normal');
    if (!B) return;
    await afterAttack('me');
  }

  // Tour de Cannelle : échange éventuel, puis attaque
  async function enemyTurn() {
    const L = AR_LEVELS[level];
    const bub = screen.querySelector('#arx-bubble');
    if (bub && !reduceMotion) { clearTimeout(say.t); bub.textContent = ''; bub.classList.add('on', 'think'); await wait(850); bub.classList.remove('think', 'on'); if (!B) return; }
    const best = aiBest('foe', B.me.act);
    if (best && best !== B.foe.act && B.foe.en >= AR_COST_SWAP && duelScore(best, B.me.act) > duelScore(B.foe.act, B.me.act) + 1 && Math.random() > L.distract) {
      const old = B.foe.act; B.foe.act = best; B.foe.en -= AR_COST_SWAP;
      renderZones({ [best.id]: 'enter' });
      log(`Cannelle échange : <b>${esc(best.c.name)}</b> remplace ${esc(old.c.name)}.`);
      SFX.whoosh();
      await wait(800);
      if (!B) return;
    }
    const me = B.foe.act, tgt = B.me.act;
    const smart = Math.random() > L.distract;
    let mode = 'normal';
    if (me.c.power === 'ultime' && !me.ult && B.foe.en >= AR_COST_ULT && benchOf('me').length >= 2 && smart) mode = 'ult';
    else if (B.foe.en >= AR_COST_POWER && smart) {
      // attaque puissante si elle met K.O. alors que la normale non, ou si l'énergie est pleine
      if ((damage(me, tgt, AR_POWER_MULT) >= tgt.hp && damage(me, tgt) < tgt.hp) || B.foe.en >= AR_ENERGY_MAX) mode = 'power';
    }
    const e = elOf(me);
    if (e) { e.classList.add('sel'); await wait(300); e.classList.remove('sel'); }
    await attack('foe', mode);
    if (!B) return;
    await afterAttack('foe');
  }

  function endBattle(won) {
    B.phase = 'over'; B.busy = true; renderHud();
    const mvp = B.me.deck.filter(u => u.kos).sort((a, b) => b.kos - a.kos || b.c.atk - a.c.atk)[0];
    const L = AR_LEVELS[level], s = arStats();
    const stars = won ? (B.foe.pts === 0 ? 3 : B.foe.pts === 1 ? 2 : 1) : 0;
    const rewards = [];
    const daily = arDaily();
    if (won) {
      s.wins++; s.byLevel[level] = (s.byLevel[level] || 0) + 1;
      if (daily.wins < AR_DAILY_REWARDED_WINS) {
        daily.wins++; arSaveDaily(daily);
        const croq = L.croq + (stars - 1) * 2;
        A().giveCroquettes(croq, "Victoire à l'Arène");
        rewards.push(`+${croq} fragments`);
        if (daily.wins >= AR_DAILY_REWARDED_WINS) rewards.push('Récompenses du jour au complet');
      } else rewards.push('Pour le plaisir : récompenses du jour déjà gagnées');
      say('lose');
    } else {
      s.losses++;
      if (daily.losses < AR_DAILY_CONSOLATIONS) {
        daily.losses++; arSaveDaily(daily);
        A().giveCroquettes(AR_LOSE_CROQ, 'Consolation');
        rewards.push(`+${AR_LOSE_CROQ} fragments`);
      }
      say('win');
    }
    arSaveStats(s); setRec();
    btnX.innerHTML = ICON.x; btnX.classList.remove('armed');
    setTimeout(() => {
      if (!B) return;
      (won ? SFX.win : SFX.lose)();
      const end = document.createElement('div');
      end.className = 'arx-end' + (won ? '' : ' lost');
      end.innerHTML = `<div class="arx-end-in">
        ${won && mvp ? `<div class="arx-mvp">${cardHTML(mvp.c)}<span>Meilleure carte · ${mvp.kos} point${mvp.kos > 1 ? 's' : ''}</span></div>` : ''}
        <h2>${won ? 'Victoire !' : 'Défaite'}</h2>
        ${won ? `<div class="arx-stars">${[1, 2, 3].map(i => ICON.star.replace('<svg', `<svg class="${i <= stars ? 'on' : ''}" style="animation-delay:${.35 + i * .2}s"`)).join('')}</div>` : ''}
        <p>Score final : <b>${Math.min(B.me.pts, AR_WIN_POINTS)}</b> à <b>${Math.min(B.foe.pts, AR_WIN_POINTS)}</b>. ${won ? (stars === 3 ? 'Sans perdre un seul point !' : 'Bien joué.') : 'Change de carte de combat au bon moment, ou essaie un niveau plus facile.'}</p>
        <div class="arx-rw">${rewards.map((r, i) => `<span style="animation-delay:${.6 + i * .15}s">${r}</span>`).join('')}</div>
        <div class="acts"><button class="arx-btn" type="button" data-again>Rejouer</button><button class="arx-btn ghost" type="button" data-deck>Changer de deck</button><button class="arx-btn ghost" type="button" data-close>Retour à l'album</button></div>
      </div>`;
      root.querySelector('.arx-ui').appendChild(end);
      if (won) {
        if (typeof launchConfetti === 'function') launchConfetti(90);
        burst(end.querySelector('h2'), { n: 80, speed: 10, colors: ['#FFE6A6', '#F7D36B', '#FFFFFF', '#FF8A6B'] });
      }
    }, 700);
  }

  /* ============================================================
     8. ÉVÉNEMENTS
     ============================================================ */
  root.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { close(); return; }
    if (e.target.closest('[data-again]')) { clearEnd(); startBattle(); return; }
    if (e.target.closest('[data-deck]')) { clearEnd(); B = null; renderLobby(); return; }
    if (mode === 'lobby') {
      const lv = e.target.closest('[data-lv]');
      if (lv) { level = lv.dataset.lv; SFX.select(); keepScroll(renderLobby); return; }
      const p = e.target.closest('[data-pick]');
      if (p) {
        const k = p.dataset.pick, i = picked.indexOf(k);
        if (i !== -1) picked.splice(i, 1); else if (picked.length < deckSize()) picked.push(k);
        SFX.select(); keepScroll(renderLobby); return;
      }
      const u = e.target.closest('[data-unpick]');
      if (u) { picked = picked.filter(k => k !== u.dataset.unpick); keepScroll(renderLobby); return; }
      if (e.target.closest('[data-auto]')) {
        picked = owned().sort((a, b) => rarScore(b) - rarScore(a)).slice(0, deckSize()).map(c => c.key);
        SFX.select(); keepScroll(renderLobby); return;
      }
      if (e.target.closest('[data-fight]')) { if (picked.length === deckSize()) startBattle(); return; }
      return;
    }
    if (!B) return;
    if (e.target.closest('[data-attack]')) { playerAttack('normal'); return; }
    if (e.target.closest('[data-power]')) { playerAttack('power'); return; }
    if (e.target.closest('[data-ult]')) { playerAttack('ult'); return; }
    const ue = e.target.closest('[data-u]');
    if (!ue) return;
    const u = byId(ue.dataset.u);
    if (!u || u.hp <= 0) return;
    if (u.side === 'me') {
      if (B.phase === 'setup') chooseStarter(u);
      else if (B.phase === 'replace') chooseReplacement(u);
      else if (u !== B.me.act) swap(u);
      return;
    }
    if (u === B.foe.act && B.phase === 'play' && B.turn === 'me' && !B.busy) playerAttack('normal');
  });
  function keepScroll(fn) {
    const l = screen.querySelector('#arx-lobby'); const y = l ? l.scrollTop : 0;
    fn();
    const l2 = screen.querySelector('#arx-lobby'); if (l2) l2.scrollTop = y;
  }
  function clearEnd() { root.querySelectorAll('.arx-end, .arx-banner, .arx-ult, .arx-intro, .arx-coin').forEach(x => x.remove()); }

  root.addEventListener('mouseover', e => {
    if (!B || B.phase !== 'play' || B.turn !== 'me' || B.busy) return;
    const b = e.target.closest('[data-attack], [data-power], [data-ult]');
    if (!b || b.disabled) return;
    showPreview(b.hasAttribute('data-power') ? AR_POWER_MULT : 1);
  });
  root.addEventListener('mouseout', e => { if (e.target.closest('[data-attack], [data-power], [data-ult]')) hidePreview(); });
  root.addEventListener('focusin', e => { const b = e.target.closest && e.target.closest('[data-attack], [data-power]'); if (b && B && B.phase === 'play' && B.turn === 'me' && !B.busy) showPreview(b.hasAttribute('data-power') ? AR_POWER_MULT : 1); });
  root.addEventListener('focusout', () => hidePreview());

  btnX.addEventListener('click', () => {
    if (mode === 'battle' && B && !B.over) {
      if (!btnX.classList.contains('armed')) {
        btnX.classList.add('armed');
        btnX.innerHTML = `${ICON.x}<span>Confirmer l'abandon ?</span>`;
        setTimeout(() => { if (btnX.classList.contains('armed') && mode === 'battle' && B && !B.over) { btnX.classList.remove('armed'); btnX.innerHTML = `${ICON.x}<span>Abandonner</span>`; } }, 3000);
        return;
      }
      const s = arStats(); s.losses++; arSaveStats(s);
    }
    close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && root.classList.contains('on') && mode === 'lobby') close();
  });

  function close() {
    root.classList.remove('on');
    clearEnd();
    B = null; mode = 'lobby';
    const v = document.getElementById('alx-v'), bo = document.getElementById('alx-bo');
    if (!(v && v.classList.contains('on')) && !(bo && bo.classList.contains('on'))) document.documentElement.classList.remove('alx-lock');
    if (A() && A().refresh) A().refresh();
  }

  window.cannelleOpenArena = function () {
    if (!A()) return;
    setRec();
    renderLobby();
    root.classList.add('on');
    document.documentElement.classList.add('alx-lock');
    sizeCv(); seedDust(); parts = [];
    if (!raf) raf = requestAnimationFrame(loop);
  };
})();
