/* ============================================================
   CANNELLE WORLD — TIRAGE « LA GRANDE ROUE »
   Fichier 100% autonome : injecte tout son contenu (HTML + CSS)
   dans la section #tirage (vide) d'index.html.
   index.html et style.css n'ont jamais besoin d'être modifiés.

   ------------------------------------------------------------
   CONCEPT : ouverture de boosters, façon jeux de cartes à
   collectionner, dans une ambiance fête foraine de nuit (en écho
   à la Grande Roue qui représente le Tirage sur la carte de
   l'accueil).
   - Page : ciel étoilé, grande roue illuminée, booster 3D brillant
     qui s'incline au survol, offre gratuite (compte à rebours),
     offres payantes, chances par rareté,
     historique des tirages (statistiques, 8 derniers en vignettes,
     historique complet filtrable, groupé par jour).
   - BOOSTER PERSONNALISABLE : dépose tes propres images ici
       images/tirage/booster.png   → le paquet (portrait, fond transparent)
       images/tirage/dos-cannelle-complet.webp → le dos des cartes (optionnel)
     Si une image est absente, le booster dessiné en CSS s'affiche.
   - Ouverture : on touche le booster → il tremble, se déchire,
     un éclat de lumière de la couleur de la MEILLEURE rareté
     annonce la couleur, les cartes sortent face cachée (dos qui
     luit selon la rareté) et se retournent une par une.

   RÈGLES
   - La Grande Roue est le SEUL endroit où l'on ouvre des boosters.
   - Un booster ne contient que des cartes : une vraie carte de
     l'album (album.js), sur 4 raretés : Commune (bleu), Rare
     (jaune), Épique (violet), Légendaire (multicolore). Plus de
     Nuggets ni de curseurs à gagner dans les boosters.
   - Les cartes sont tirées dans l'album (cannelleAlbumDrawCard) :
     nouvelle carte, carte qui devient brillante, ou doublon changé
     en fragments. Il n'y a plus de curseurs à gagner (un seul curseur,
     dont la couleur se choisit dans le musée).
   - 1 booster gratuit par jour : il revient à minuit (heure locale).
     Il donne toujours une carte que la joueuse n'a pas encore (tant
     que l'album n'est pas complet). Les boosters achetés ou offerts
     restent au hasard (doublons possibles → fragments pour l'atelier).
   - Boosters offerts (bienvenue, Arène, rareté complétée) : le stock
     est tenu par album.js et s'ouvre ici, gratuitement.
   - Payant : 1 booster 150 Nuggets (9,99 €), lot de 3 à 400 Nuggets (-20 % pendant Noël)
     (29,99 €) avec Épique garanti. La carte est toujours refusée.
   - Paliers cachés : le 3e booster ouvert donne forcément une carte
     Épique, le 5e une Légendaire. Rien n'est affiché à la joueuse :
     c'est seulement pour l'effet de surprise (voir drPickPrize).
   - Les chances se règlent dans DRAW_PRIZES (colonne « weight »).

   PONTS CONSERVÉS : cannelleIsDrawFreeAvailable,
   cannelleGetOwnedTitles / Cards / CardDates,
   cannelleDrawForceNextRarity (mode créateur).
   ============================================================ */

(function () {
  'use strict';

  const DRAW_FREE_KEY = 'cannelleDrawLastFreeAt';
  const DRAW_TITLES_KEY = 'cannelleDrawTitles';
  const DRAW_CARDS_KEY = 'cannelleDrawCards';
  const DRAW_CARD_DATES_KEY = 'cannelleDrawCardDates';
  const DRAW_COUNT_KEY = 'cannelleDrawCount';
  const DRAW_HISTORY_KEY = 'cannelleDrawHistory';
  const DRAW_PAID_COST_1 = 90; // (24 nov. : baissé pour que le 100 % tombe vers le jour 45)
  const DRAW_PAID_COST_3 = 250;
  // Promo de Noël (10 décembre → 2 janvier) : -20 %, ancien prix barré.
  const drPromo = () => { const t = Date.now(); return t >= new Date(2026, 11, 10).getTime() && t < new Date(2027, 0, 2).getTime(); };
  const drPrice = base => drPromo() ? Math.round(base * 0.8 / 5) * 5 : base;
  const drPriceHtml = base => drPromo() ? `<s class="tg-old">${base}</s>${drPrice(base)}` : `${base}`;
  const DRAW_CONSOLATION_NUGGETS = 20;
  const DRAW_FREE_COOLDOWN_MS = 24 * 60 * 60 * 1000;
  const DRAW_TOTAL_KEY = 'cannelleDrawTotal';
  const DRAW_HISTORY_MAX = 300;
  // Images personnalisées du booster (facultatives)
  const DRAW_PACK_IMG = 'images/tirage/booster.png';
  const DRAW_CARD_BACK_IMG = 'images/tirage/dos-cannelle-complet.webp';

  const DR_RARITY = {
    commune: { label: 'Commune', color: '#4D8FE0', bg: 'linear-gradient(135deg, #6FA8E0, #3D78BF)', glow: 'rgba(77,143,224,.85)' },
    rare: { label: 'Rare', color: '#F2C94C', bg: 'linear-gradient(135deg, #F2C94C, #D9A02A)', glow: 'rgba(242,201,76,.9)' },
    epique: { label: 'Épique', color: '#B37FD1', bg: 'linear-gradient(135deg, #B37FD1, #7B3F9E)', glow: 'rgba(179,127,209,.95)' },
    legendaire: { label: 'Légendaire', color: '#FF7A7A', bg: 'linear-gradient(135deg, #FF7A7A, #F2C94C, #6BCB77, #4D96FF, #B37FD1)', glow: 'rgba(255,255,255,.95)' }
  };
  const DR_RARITY_ORDER = ['commune', 'rare', 'epique', 'legendaire'];

  // Aucune entrée "rien" — chaque tirage donne toujours quelque chose.
  // Les curseurs partagent le poids des lots communs : les chances des autres raretés restent identiques.
  const DR_CURSOR_SKINS = window.CannelleCursors?.catalog().filter(skin => !skin.base) || [];
  const DRAW_PRIZES = [
    // Un booster ne contient que des cartes de l'album. La carte précise est choisie
    // par album.js dans la rareté tirée, au moment de l'ouverture.
    // « weight » = chances de chaque rareté (ici sur 100).
    { key: 'album-commune', type: 'card', album: true, weight: 54, rarity: 'commune', img: 'images/tirage/carte-commune.webp', label: 'Carte Commune de l\'album' },
    { key: 'album-rare', type: 'card', album: true, weight: 29, rarity: 'rare', img: 'images/tirage/carte-rare.webp', label: 'Carte Rare de l\'album' },
    { key: 'album-epique', type: 'card', album: true, weight: 13, rarity: 'epique', img: 'images/tirage/carte-epique.webp', label: 'Carte Épique de l\'album' },
    { key: 'album-legendaire', type: 'card', album: true, weight: 4, rarity: 'legendaire', img: 'images/tirage/carte-legendaire.webp', label: 'Carte Légendaire de l\'album' },
    ...DR_CURSOR_SKINS.map(skin => ({ key: skin.key, type: 'cursor', weight: 8 / DR_CURSOR_SKINS.length, rarity: 'commune', img: window.CannelleCursors.preview(skin.key), label: `Curseur « ${skin.name} »` }))
  ];

  // Anciens lots du Tirage (Nuggets, premières cartes) : ils ne sortent plus,
  // mais restent lisibles dans l'historique de ceux qui en ont eu. Les Nuggets
  // servent aussi de secours si l'album est indisponible (un booster n'est jamais perdu).
  const DRAW_LEGACY_PRIZES = [
    { key: 'nuggets-50', type: 'nuggets', legacy: true, amount: 50, rarity: 'commune', img: 'images/tirage/nuggets-50.webp' },
    { key: 'nuggets-100', type: 'nuggets', legacy: true, amount: 100, rarity: 'rare', img: 'images/tirage/nuggets-100.png' },
    { key: 'nuggets-250', type: 'nuggets', legacy: true, amount: 250, rarity: 'epique', img: 'images/tirage/nuggets-250.webp' },
    { key: 'nuggets-500', type: 'nuggets', legacy: true, amount: 500, rarity: 'legendaire', img: 'images/tirage/nuggets-500.webp' },
    { key: 'nuggets-1000', type: 'nuggets', legacy: true, amount: 1000, rarity: 'legendaire', img: 'images/tirage/nuggets-1000.webp' },
    { key: 'carte-boude', type: 'card', legacy: true, rarity: 'commune', img: 'images/tirage/carte-commune.webp', label: 'Carte « Cannelle qui boude »' },
    { key: 'carte-president', type: 'card', legacy: true, rarity: 'rare', img: 'images/tirage/carte-rare.webp', label: 'Carte « Cannelle en mode président »' },
    { key: 'carte-record', type: 'card', legacy: true, rarity: 'epique', img: 'images/tirage/carte-epique.webp', label: 'Carte « Cannelle à 34 km/h »' },
    { key: 'carte-legendaire', type: 'card', legacy: true, rarity: 'legendaire', img: 'images/tirage/carte-legendaire.webp', label: 'Carte « Cannelle légendaire »' }
  ];
  const DR_ALBUM_PREFIX = 'album:';
  // Fiche d'un lot à partir de sa clé d'historique (lot fixe, ancienne carte, ou carte de l'album)
  function drAlbumPrize(info) {
    return { key: DR_ALBUM_PREFIX + info.key, type: 'card', album: true, albumKey: info.key, rarity: DR_RARITY[info.rarity] ? info.rarity : 'commune', img: info.img, label: `Carte « ${info.name} »` };
  }
  function drPrizeByKey(key) {
    if (typeof key === 'string' && key.indexOf(DR_ALBUM_PREFIX) === 0) {
      const info = typeof window.cannelleAlbumCardInfo === 'function' ? window.cannelleAlbumCardInfo(key.slice(DR_ALBUM_PREFIX.length)) : null;
      return info ? drAlbumPrize(info) : null;
    }
    return DRAW_PRIZES.find(x => x.key === key) || DRAW_LEGACY_PRIZES.find(x => x.key === key) || null;
  }

  const DR_PAID_OPTIONS = {
    1: { count: 1, get cost() { return drPrice(DRAW_PAID_COST_1); }, priceEuro: 9.99, label: '1 booster', sub: '1 carte' },
    3: { count: 3, get cost() { return drPrice(DRAW_PAID_COST_3); }, priceEuro: 29.99, label: 'Pack de 3 boosters', sub: '3 cartes, Épique garanti' }
  };

  const drSection = document.getElementById('tirage');
  if (!drSection) return;

  /* ============================================================
     ICÔNES
     ============================================================ */

  const G = {
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12h14v8.5H5zM12 8v12.5"/><path d="M12 8c-1.2-3.5-5-4-5-1.3C7 8.2 9 8 12 8zM12 8c1.2-3.5 5-4 5-1.3C17 8.2 15 8 12 8z"/></svg>',
    nugget: '<svg viewBox="0 0 100 100"><image href="images/currency/nugget-gold.webp" x="-13" y="-13" width="126" height="126" preserveAspectRatio="xMidYMid meet"/></svg>',
    photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5.5-5.5L9 17"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 8l1.5 3.2 3.5.4-2.6 2.4.7 3.5L12 15.8 8.9 17.5l.7-3.5-2.6-2.4 3.5-.4z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>',
    credit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2.2"/><path d="M2.5 9.5h19M6 14.5h4"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.5 7.1.8-5.5 4.6 1.7 7.1L12 17.1 5.8 21l1.7-7.1L2 9.3l7.1-.8z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>',
    paw: '<svg viewBox="0 0 100 100" fill="currentColor"><ellipse cx="50" cy="63" rx="23" ry="19"/><ellipse cx="22" cy="42" rx="9.5" ry="12.5"/><ellipse cx="40" cy="25" rx="9.5" ry="12.5"/><ellipse cx="60" cy="25" rx="9.5" ry="12.5"/><ellipse cx="78" cy="42" rx="9.5" ry="12.5"/></svg>'
  };

  /* ============================================================
     CSS (préfixe tg-)
     ============================================================ */

  const drStyle = document.createElement('style');
  drStyle.textContent = `
body:has(#tirage.active) { overflow-x: hidden; }
body:has(#tirage.active) footer.ft-footer { margin-top: 0; }
html.tg-lock, body.tg-lock { overflow: hidden !important; }
.tg, .tg-ov, .tg-modal-wrap {
  --gold: #F7D57A; --gold2: #E0A53A; --ink: #fff; --mute: #b9a8d4; --line: rgba(255,255,255,.12);
  --serif: 'Playfair Display', Georgia, serif; --sans: 'Inter', 'Nunito', system-ui, sans-serif;
  font-family: var(--sans); color: var(--ink); -webkit-font-smoothing: antialiased;
}
.tg *, .tg-ov *, .tg-modal-wrap * { box-sizing: border-box; }
.tg h1, .tg h2, .tg h3, .tg-ov h2 { margin: 0; font-family: var(--serif); color: #fff; letter-spacing: -.01em; }
.tg p { margin: 0; }
.tg button, .tg-ov button, .tg-modal-wrap button, .tg-modal-wrap input { font-family: inherit; }

.tg {
  position: relative; width: 100vw; left: 50%; margin-left: -50vw; margin-top: -40px; margin-bottom: -80px; overflow: hidden;
  background:
    radial-gradient(900px 500px at 78% 12%, rgba(179,127,209,.35), transparent 60%),
    radial-gradient(800px 500px at 10% 90%, rgba(224,165,58,.18), transparent 60%),
    linear-gradient(180deg, #120a22 0%, #1f1036 45%, #2a1540 100%);
}
.tg-stars { position: absolute; inset: 0; pointer-events: none; }
.tg-stars i { position: absolute; border-radius: 50%; background: #fff; animation: tgTw var(--d, 3s) ease-in-out infinite; animation-delay: var(--del, 0s); }
@keyframes tgTw { 50% { opacity: .15; transform: scale(.6); } }
.tg-wheel-bg { position: absolute; right: -140px; top: 40px; width: 720px; height: 720px; opacity: .22; pointer-events: none; }
.tg-wheel-bg .rot { transform-origin: 360px 360px; animation: tgSpin 90s linear infinite; }
@keyframes tgSpin { to { transform: rotate(360deg); } }
.tg-wheel-bg .bulb { animation: tgTw 1.8s ease-in-out infinite; }
.tg-wrap { position: relative; max-width: 1220px; margin: 0 auto; padding: 0 32px; }

/* ---------- Héros ---------- */
.tg-hero { display: grid; grid-template-columns: 1.1fr 1fr; gap: 50px; align-items: center; padding: 64px 0 50px; }
.tg-kicker { font-size: .76rem; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; color: var(--gold); display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
.tg-kicker::before { content: ""; width: 22px; height: 2px; background: currentColor; border-radius: 2px; }
.tg-hero h1 { font-weight: 900; font-size: clamp(3rem, 7vw, 5.6rem); line-height: .95; letter-spacing: -.03em; background: linear-gradient(180deg, #FFF3C8 0%, #F7D57A 45%, #E0A53A 100%); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 6px 24px rgba(224,165,58,.35)); }
.tg .tg-hero-sub { font-size: 1.08rem; line-height: 1.6; color: #dcd0ee; max-width: 520px; margin: 18px 0 28px; }
.tg-balance { display: inline-flex; align-items: center; gap: 8px; font-size: .88rem; color: var(--mute); margin-top: 14px; }
.tg-balance svg { width: 18px; height: 18px; }
.tg-balance b { color: #fff; }

.tg-free { position: relative; border-radius: 22px; padding: 20px 22px; display: flex; align-items: center; gap: 18px; background: linear-gradient(135deg, rgba(247,213,122,.18), rgba(224,165,58,.08)); border: 1px solid rgba(247,213,122,.45); margin-bottom: 14px; overflow: hidden; }
.tg-free[hidden] { display: none; }
.tg-free.ready { cursor: pointer; box-shadow: 0 0 0 1px rgba(247,213,122,.4), 0 18px 40px rgba(224,165,58,.25); }
.tg-free.ready::after { content: ""; position: absolute; top: 0; bottom: 0; width: 40%; left: -60%; background: linear-gradient(90deg, transparent, rgba(255,255,255,.25), transparent); transform: skewX(-20deg); animation: tgShine 3.2s ease-in-out infinite; }
@keyframes tgShine { 60%, 100% { left: 130%; } }
.tg-free-ic { width: 54px; height: 54px; border-radius: 16px; background: linear-gradient(135deg, #F7D57A, #E0A53A); color: #3a2410; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.tg-free-ic svg { width: 28px; height: 28px; }
.tg-free-txt { flex: 1; }
.tg-free-txt b { display: block; font-size: 1.08rem; }
.tg-free-txt span { font-size: .86rem; color: #e6d8b8; }
.tg-free .tg-btn { position: relative; z-index: 1; }
.tg-free.wait { background: rgba(255,255,255,.05); border-color: var(--line); }
.tg-free.wait .tg-free-ic { background: rgba(255,255,255,.08); color: var(--gold); }
.tg-ring { position: relative; width: 70px; height: 70px; flex-shrink: 0; }
.tg-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.tg-ring span { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: .72rem; font-weight: 800; color: var(--gold); font-variant-numeric: tabular-nums; }
.tg-countdown { font-variant-numeric: tabular-nums; font-weight: 800; color: #fff; font-size: 1.25rem; letter-spacing: .02em; }

.tg-offers { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.tg-offer { position: relative; text-align: left; border: 1px solid var(--line); background: rgba(255,255,255,.05); color: #fff; border-radius: 18px; padding: 16px 18px; cursor: pointer; transition: transform .2s, border-color .2s, background .2s; }
.tg-offer:hover { transform: translateY(-3px); border-color: rgba(247,213,122,.6); background: rgba(255,255,255,.08); }
.tg-offer b { display: block; font-size: 1rem; margin-bottom: 2px; }
.tg-offer small { display: block; font-size: .78rem; color: var(--mute); margin-bottom: 12px; }
.tg-offer-price { display: flex; align-items: center; gap: 8px; font-size: .84rem; color: #e8dcf5; }
.tg-offer-price strong { color: var(--gold); font-size: 1.05rem; display: inline-flex; align-items: center; gap: 5px; }
.tg-offer-price strong svg { width: 16px; height: 16px; }
.tg-offer-price .tg-old { color: #b9a8cf; font-weight: 700; font-size: .82rem; margin-right: 4px; opacity: .85; }
.tg-offer-badge { position: absolute; top: -10px; right: 14px; background: linear-gradient(135deg, #B37FD1, #7B3F9E); color: #fff; font-size: .66rem; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; padding: 4px 10px; border-radius: 999px; box-shadow: 0 6px 16px rgba(123,63,158,.5); }

.tg-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 46px; padding: 0 22px; border-radius: 999px; border: none; cursor: pointer; font-weight: 800; font-size: .92rem; white-space: nowrap; transition: transform .15s, box-shadow .2s; }
.tg-btn svg { width: 18px; height: 18px; }
.tg-btn.gold { background: linear-gradient(135deg, #FFE7A0, #E0A53A); color: #3a2410; box-shadow: 0 10px 24px rgba(224,165,58,.35); }
.tg-btn.gold:hover { transform: translateY(-2px); box-shadow: 0 14px 30px rgba(224,165,58,.5); }
.tg-btn.ghost { background: rgba(255,255,255,.08); color: #fff; box-shadow: inset 0 0 0 1px var(--line); }
.tg-btn.ghost:hover { background: rgba(255,255,255,.14); }
.tg-btn:disabled { opacity: .5; cursor: not-allowed; transform: none; }

/* ---------- Booster 3D ---------- */
.tg-stage { position: relative; display: flex; justify-content: center; align-items: center; min-height: 460px; perspective: 1100px; }
.tg-stage::before { content: ""; position: absolute; width: 380px; height: 380px; border-radius: 50%; background: radial-gradient(circle, rgba(247,213,122,.35), transparent 65%); filter: blur(10px); animation: tgPulse 3.5s ease-in-out infinite; }
@keyframes tgPulse { 50% { transform: scale(1.12); opacity: .7; } }
.tg-pack-wrap { position: relative; animation: tgFloat 4.5s ease-in-out infinite; }
@keyframes tgFloat { 50% { transform: translateY(-14px); } }
.tg-pack { position: relative; width: 250px; height: 360px; border-radius: 18px; transform-style: preserve-3d; transition: transform .15s ease-out; cursor: pointer; }
.tg-pack-face { position: absolute; inset: 0; border-radius: 18px; overflow: hidden;
  background:
    radial-gradient(circle at 30% 20%, rgba(255,255,255,.35), transparent 40%),
    linear-gradient(160deg, #5b2a8c 0%, #3b1a63 40%, #24103f 100%);
  box-shadow: 0 30px 60px rgba(0,0,0,.55), inset 0 0 0 2px rgba(247,213,122,.55), inset 0 0 0 8px rgba(0,0,0,.25);
}
.tg-pack-face::before { content: ""; position: absolute; inset: 0; background: linear-gradient(115deg, transparent 30%, rgba(255,255,255,.45) 45%, rgba(255,230,160,.25) 50%, transparent 62%); background-size: 250% 100%; animation: tgFoil 3.8s ease-in-out infinite; mix-blend-mode: screen; }
@keyframes tgFoil { 0% { background-position: 150% 0; } 60%, 100% { background-position: -60% 0; } }
.tg-pack-face::after { content: ""; position: absolute; inset: 0; background: repeating-linear-gradient(45deg, rgba(255,255,255,.035) 0 8px, transparent 8px 16px); }
.tg-pack-crimp { position: absolute; left: 0; right: 0; height: 22px; z-index: 2; background: repeating-linear-gradient(90deg, #d8b25a 0 6px, #b88a2e 6px 12px); }
.tg-pack-crimp.top { top: 0; border-radius: 18px 18px 0 0; }
.tg-pack-crimp.bot { bottom: 0; border-radius: 0 0 18px 18px; }
.tg-pack-inner { position: absolute; inset: 22px 0; z-index: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 20px; }
.tg-pack-logo { width: 96px; height: 96px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #FFF3C8, #E0A53A 70%); color: #3a2410; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 5px rgba(255,255,255,.12), 0 0 40px rgba(247,213,122,.6); margin-bottom: 18px; }
.tg-pack-logo svg { width: 56%; height: 56%; }
.tg-pack-name { font-family: var(--serif); font-weight: 900; font-size: 1.7rem; line-height: 1; color: #FFF3C8; text-shadow: 0 2px 12px rgba(0,0,0,.4); }
.tg-pack-sub { font-size: .7rem; font-weight: 800; letter-spacing: .24em; text-transform: uppercase; color: var(--gold); margin-top: 8px; }
.tg-pack-series { position: absolute; bottom: 30px; left: 0; right: 0; text-align: center; font-size: .66rem; letter-spacing: .2em; color: rgba(255,255,255,.55); font-weight: 700; }
.tg-pack-stars { position: absolute; top: 34px; left: 0; right: 0; display: flex; justify-content: center; gap: 6px; color: var(--gold); }
.tg-pack-stars svg { width: 12px; height: 12px; }
/* Booster à partir de ton image */
.tg-pack.img { border-radius: 0; }
.tg-pack-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; display: block; filter: drop-shadow(0 30px 40px rgba(0,0,0,.55)); pointer-events: none; user-select: none; -webkit-user-drag: none; }
.tg-pack.img .tg-pack-foil { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(115deg, transparent 30%, rgba(255,255,255,.35) 45%, rgba(255,230,160,.18) 50%, transparent 62%); background-size: 250% 100%; animation: tgFoil 3.8s ease-in-out infinite; mix-blend-mode: screen; -webkit-mask: var(--pack-mask) center / contain no-repeat; mask: var(--pack-mask) center / contain no-repeat; }
.tg-pack-hint { position: absolute; bottom: -40px; left: 50%; transform: translateX(-50%); white-space: nowrap; font-size: .82rem; color: var(--mute); display: flex; align-items: center; gap: 6px; }
.tg-pack-hint i { width: 8px; height: 8px; border-radius: 50%; background: var(--gold); animation: tgTw 1.2s infinite; }

/* ---------- Sections ---------- */
.tg-section { padding: 46px 0; }
.tg-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 22px; }
.tg-head h2 { font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 800; }
.tg-head p { color: var(--mute); font-size: .92rem; margin-top: 6px; }
.tg-panel { background: rgba(255,255,255,.04); border: 1px solid var(--line); border-radius: 22px; padding: 22px; }

.tg-pity { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
.tg-pity-txt { flex: 1; min-width: 240px; }
.tg-pity-txt b { display: block; font-size: 1rem; margin-bottom: 4px; }
.tg-pity-txt span { font-size: .86rem; color: var(--mute); }
.tg-pity-steps { display: flex; gap: 8px; }
.tg-step { width: 52px; height: 64px; border-radius: 12px; border: 1px solid var(--line); background: rgba(255,255,255,.04); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: .7rem; color: var(--mute); font-weight: 700; }
.tg-step b { font-size: 1rem; color: #fff; }
.tg-step.done { background: rgba(247,213,122,.12); border-color: rgba(247,213,122,.5); color: var(--gold); }
.tg-step.epic { box-shadow: inset 0 -3px 0 #B37FD1; }
.tg-step.leg { box-shadow: inset 0 -3px 0 #F2C94C; }
.tg-step.next { outline: 2px solid var(--gold); outline-offset: 2px; }

.tg-odds { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.tg-odd { border-radius: 18px; padding: 18px; background: rgba(255,255,255,.04); border: 1px solid var(--line); position: relative; overflow: hidden; }
.tg-odd::before { content: ""; position: absolute; left: 0; top: 0; right: 0; height: 4px; background: var(--rb); }
.tg-odd-top { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px; }
.tg-odd-top b { font-size: .95rem; }
.tg-odd-top span { font-family: var(--serif); font-size: 1.8rem; font-weight: 900; }
.tg-odd-bar { height: 6px; border-radius: 99px; background: rgba(255,255,255,.08); overflow: hidden; margin-bottom: 12px; }
.tg-odd-bar i { display: block; height: 100%; background: var(--rb); border-radius: 99px; }
.tg-odd ul { list-style: none; margin: 0; padding: 0; font-size: .8rem; color: #d8cce9; line-height: 1.8; }
.tg-odd li { display: flex; align-items: center; gap: 6px; }
.tg-odd li svg { width: 13px; height: 13px; flex-shrink: 0; color: var(--gold); }

.tg-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 14px; }
.tg-stat { border-radius: 18px; padding: 16px 18px; background: rgba(255,255,255,.04); border: 1px solid var(--line); }
.tg-stat small { display: block; font-size: .72rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--mute); margin-bottom: 6px; }
.tg-stat b { font-family: var(--serif); font-size: 1.7rem; font-weight: 900; line-height: 1.1; display: flex; align-items: center; gap: 8px; }
.tg-stat b svg { width: 22px; height: 22px; }
.tg-stat .pill { font-family: var(--sans); font-size: .8rem; font-weight: 800; letter-spacing: .04em; padding: 5px 12px; border-radius: 999px; background: var(--rb); color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.3); }
.tg-split { display: flex; height: 10px; border-radius: 99px; overflow: hidden; background: rgba(255,255,255,.08); margin-bottom: 8px; }
.tg-split i { display: block; height: 100%; background: var(--rb); transition: width .5s; }
.tg-split-legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: .78rem; color: var(--mute); margin-bottom: 22px; }
.tg-split-legend span { display: inline-flex; align-items: center; gap: 6px; }
.tg-split-legend span::before { content: ""; width: 10px; height: 10px; border-radius: 3px; background: var(--rb); }
.tg-split-legend b { color: #fff; }

.tg-recent { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.tg-tile { position: relative; display: flex; align-items: center; gap: 12px; padding: 10px; border-radius: 16px; background: rgba(255,255,255,.05); border: 1px solid var(--line); cursor: pointer; text-align: left; color: #fff; transition: transform .15s, border-color .15s, background .15s; width: 100%; }
.tg-tile:hover { transform: translateY(-2px); border-color: rgba(247,213,122,.5); background: rgba(255,255,255,.08); }
.tg-tile.fresh { animation: tgFreshIn .6s cubic-bezier(.2,.9,.3,1.25) both; }
@keyframes tgFreshIn { from { opacity: 0; transform: scale(.85); } }
.tg-thumb { position: relative; width: 52px; height: 68px; flex-shrink: 0; border-radius: 10px; padding: 2px; background: var(--rb); }
.tg-thumb-in { width: 100%; height: 100%; border-radius: 8px; overflow: hidden; background: #1a0f2c; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,.8); }
.tg-thumb-in img { width: 100%; height: 100%; object-fit: cover; display: block; }
.tg-thumb-in svg { width: 26px; height: 26px; }
.tg-thumb-in .n { display: flex; flex-direction: column; align-items: center; gap: 1px; font-size: .64rem; font-weight: 800; color: #FFE7A0; }
.tg-thumb-in .n svg { width: 22px; height: 22px; }
.tg-tile-txt { min-width: 0; flex: 1; }
.tg-tile-txt b { display: block; font-size: .84rem; line-height: 1.25; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.tg-tile-txt small { display: block; font-size: .72rem; color: var(--mute); margin-top: 3px; }
.tg-dup { display: inline-block; font-size: .6rem; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; padding: 2px 6px; border-radius: 6px; background: rgba(255,255,255,.1); color: #e6d8b8; margin-left: 4px; vertical-align: 1px; }
.tg-new-dot { position: absolute; top: -5px; right: -5px; background: linear-gradient(135deg, #FFE7A0, #E0A53A); color: #3a2410; font-size: .58rem; font-weight: 900; letter-spacing: .06em; padding: 3px 7px; border-radius: 999px; box-shadow: 0 4px 10px rgba(0,0,0,.35); }
.tg-hist-foot { display: flex; justify-content: center; margin-top: 18px; }

/* Historique complet (panneau) */
.tg-modal.tg-sheet { max-width: 640px; padding: 0; display: flex; flex-direction: column; max-height: min(86vh, 820px); overflow: hidden; }
.tg-sheet-head { padding: 24px 24px 14px; border-bottom: 1px solid var(--line); }
.tg-sheet-head h3 { margin-bottom: 4px; }
.tg-sheet-head p { color: var(--mute); font-size: .84rem; margin: 0 0 14px; }
.tg-chips { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin: 0 -24px; padding: 0 24px; }
.tg-chips::-webkit-scrollbar { display: none; }
.tg-chip { flex-shrink: 0; }
.tg-chip { height: 32px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--line); background: rgba(255,255,255,.05); color: #e8dcf5; font-size: .78rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: background .15s, border-color .15s; }
.tg-chip i { width: 9px; height: 9px; border-radius: 50%; background: var(--rb); }
.tg-chip em { font-style: normal; opacity: .6; font-weight: 600; }
.tg-chip:hover { background: rgba(255,255,255,.1); }
.tg-chip.on { background: #fff; color: #1a0d2e; border-color: #fff; }
.tg-chips + .tg-chips { margin-top: 8px; }
.tg-sheet-body { overflow-y: auto; padding: 6px 24px 24px; overscroll-behavior: contain; scrollbar-width: thin; }
.tg-day { position: sticky; top: 0; z-index: 1; background: #22123a; padding: 12px 0 8px; font-size: .74rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--gold); display: flex; justify-content: space-between; }
.tg-day span { color: var(--mute); letter-spacing: .02em; text-transform: none; font-weight: 600; }
.tg-row { display: flex; align-items: center; gap: 12px; padding: 8px 6px; border-radius: 12px; cursor: pointer; transition: background .15s; }
.tg-row:hover { background: rgba(255,255,255,.06); }
.tg-row .tg-thumb { width: 40px; height: 52px; border-radius: 8px; }
.tg-row .tg-thumb-in { border-radius: 6px; }
.tg-row .tg-thumb-in svg { width: 20px; height: 20px; }
.tg-row .tg-thumb-in .n svg { width: 18px; height: 18px; }
.tg-row .tg-thumb-in .n { font-size: .56rem; }
.tg-row-txt { flex: 1; min-width: 0; }
.tg-row-txt b { display: block; font-size: .88rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tg-row-txt small { font-size: .74rem; color: var(--mute); }
.tg-row time { font-size: .76rem; color: var(--mute); font-variant-numeric: tabular-nums; flex-shrink: 0; }
.tg-more { display: block; margin: 16px auto 0; }
.tg-sheet-empty { text-align: center; color: var(--mute); padding: 40px 10px; font-size: .9rem; }
.tg-zoom-fb { padding: 50px 0; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,.4); }
.tg-zoom-fb svg { width: 90px; height: 90px; }
.tg-zoom-card .nug { padding: 40px 0 20px; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.tg-zoom-card .nug svg { width: 90px; height: 90px; }
.tg-zoom-card .nug b { font-family: var(--serif); font-size: 3rem; color: #FFE7A0; line-height: 1; }
.tg-empty { color: var(--mute); font-size: .9rem; }
.tg-end { height: 80px; }

/* ---------- Ouverture (plein écran) ---------- */
.tg-ov { position: fixed; inset: 0; z-index: 1400; display: none; flex-direction: column; align-items: center; justify-content: center; padding: 30px 16px; overflow-y: auto;
  background: radial-gradient(ellipse at 50% 45%, #3a1c5c 0%, #140a24 60%, #07030d 100%); }
.tg-ov.on { display: flex; animation: tgFade .3s ease; }
@keyframes tgFade { from { opacity: 0; } }
.tg-ov-x { position: fixed; top: 16px; right: 16px; width: 42px; height: 42px; border-radius: 50%; border: none; background: rgba(255,255,255,.1); color: #fff; cursor: pointer; display: none; align-items: center; justify-content: center; z-index: 5; }
.tg-ov-x.on { display: flex; }
.tg-ov-x svg { width: 20px; height: 20px; }
.tg-ov-title { text-align: center; margin-bottom: 26px; min-height: 60px; }
.tg-ov-title h2 { font-size: clamp(1.5rem, 3.4vw, 2.2rem); font-weight: 800; }
.tg-ov-title p { color: var(--mute); margin-top: 6px; font-size: .95rem; }
.tg-burst { position: fixed; left: 50%; top: 50%; width: 10px; height: 10px; border-radius: 50%; transform: translate(-50%, -50%); pointer-events: none; z-index: 1; }
.tg-burst.go { animation: tgBurst 1.1s ease-out forwards; }
@keyframes tgBurst { 0% { box-shadow: 0 0 0 0 var(--bc); opacity: 1; } 100% { box-shadow: 0 0 200px 160px var(--bc); opacity: 0; } }
.tg-rays { position: fixed; left: 50%; top: 50%; width: 900px; height: 900px; transform: translate(-50%, -50%); pointer-events: none; opacity: 0; transition: opacity .6s;
  background: repeating-conic-gradient(from 0deg, var(--bc) 0 6deg, transparent 6deg 24deg); -webkit-mask-image: radial-gradient(circle, #000 0%, transparent 60%); mask-image: radial-gradient(circle, #000 0%, transparent 60%); animation: tgSpin 30s linear infinite; }
.tg-rays.on { opacity: .28; }

.tg-open-pack { position: relative; width: 230px; height: 330px; cursor: pointer; z-index: 2; }
.tg-open-pack .tg-pack { width: 230px; height: 330px; cursor: pointer; }
.tg-open-pack .tg-aura { position: absolute; inset: -30px; border-radius: 40px; background: radial-gradient(circle, var(--bc), transparent 65%); opacity: .55; filter: blur(12px); animation: tgPulse 1.6s ease-in-out infinite; }
.tg-open-pack.shake { animation: tgShake .7s ease-in-out; }
@keyframes tgShake { 10%, 90% { transform: translateX(-2px) rotate(-1deg); } 20%, 80% { transform: translateX(4px) rotate(1.5deg); } 30%, 50%, 70% { transform: translateX(-7px) rotate(-2deg); } 40%, 60% { transform: translateX(7px) rotate(2deg); } }
.tg-tear { position: absolute; inset: 0; z-index: 4; pointer-events: none; clip-path: var(--tear-top); transition: transform .7s cubic-bezier(.3,.9,.3,1.2), opacity .7s; }
.tg-tear .tg-pack { width: 100%; height: 100%; }
.tg-open-pack.torn .tg-tear { transform: translate(50px, -150px) rotate(22deg); opacity: 0; }
.tg-open-pack.torn > .tg-pack { clip-path: var(--tear-bot); }
.tg-open-pack.torn > .tg-pack .tg-pack-img, .tg-tear .tg-pack-img { filter: none; }
.tg-open-pack.torn > .tg-pack .tg-pack-face { box-shadow: inset 0 0 0 2px rgba(247,213,122,.55), inset 0 0 0 8px rgba(0,0,0,.25); }
.tg-open-pack.gone { animation: tgPackGone .6s ease forwards; }
@keyframes tgPackGone { to { transform: translateY(160px) scale(.85); opacity: 0; } }

.tg-cards { display: flex; gap: 22px; justify-content: center; flex-wrap: wrap; perspective: 1400px; z-index: 2; }
.tg-card { width: 210px; height: 300px; position: relative; cursor: pointer; transform-style: preserve-3d; opacity: 0; transform: translateY(80px) scale(.8); }
.tg-card.in { animation: tgCardIn .6s cubic-bezier(.2,.9,.3,1.25) forwards; }
@keyframes tgCardIn { to { opacity: 1; transform: none; } }
.tg-card-flip { position: absolute; inset: 0; transform-style: preserve-3d; transition: transform .8s cubic-bezier(.3,.9,.3,1.1); }
.tg-card.flipped .tg-card-flip { transform: rotateY(180deg); }
.tg-card-back, .tg-card-front { position: absolute; inset: 0; border-radius: 16px; backface-visibility: hidden; -webkit-backface-visibility: hidden; overflow: hidden; }
.tg-card-back { background: linear-gradient(160deg, #3b1a63, #1e0d36); box-shadow: 0 0 0 2px var(--bc), 0 0 34px var(--bc), 0 20px 40px rgba(0,0,0,.5); display: flex; align-items: center; justify-content: center; animation: tgBackGlow 1.5s ease-in-out infinite; }
@keyframes tgBackGlow { 50% { box-shadow: 0 0 0 2px var(--bc), 0 0 60px var(--bc), 0 20px 40px rgba(0,0,0,.5); } }
.tg-card-back::before { content: ""; position: absolute; inset: 10px; border-radius: 10px; border: 1.5px solid rgba(247,213,122,.4); background: repeating-linear-gradient(45deg, rgba(255,255,255,.04) 0 6px, transparent 6px 12px); }
.tg-card-back.img { background: #1e0d36; }
.tg-card-back.img::before { display: none; }
.tg-card-back.img img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; background:#502706; }
.tg-card-back .tg-pack-logo { width: 84px; height: 84px; margin: 0; position: relative; }
.tg-card-back small { position: absolute; bottom: 22px; left: 0; right: 0; text-align: center; font-size: .66rem; letter-spacing: .18em; color: rgba(255,255,255,.55); font-weight: 800; text-transform: uppercase; }
.tg-card.leg .tg-card-back { box-shadow: 0 0 0 2px #fff, 0 0 40px #FF7A7A, 0 0 70px #4D96FF, 0 20px 40px rgba(0,0,0,.5); animation: tgRainbow 2s linear infinite; }
@keyframes tgRainbow { 0% { filter: hue-rotate(0deg); } 100% { filter: hue-rotate(360deg); } }
.tg-card-front { transform: rotateY(180deg); padding: 4px; background: var(--rb); box-shadow: 0 20px 44px rgba(0,0,0,.55); }
.tg-card-front-in { position: relative; width: 100%; height: 100%; border-radius: 12px; overflow: hidden; background: #1a0f2c; display: flex; flex-direction: column; }
.tg-card-art { position: relative; flex: 1; overflow: hidden; background: radial-gradient(circle at 50% 40%, rgba(255,255,255,.15), transparent 70%), #2a1845; display: flex; align-items: center; justify-content: center; }
.tg-card-art img { width: 100%; height: 100%; object-fit: cover; }
.tg-card-art img[data-type="cursor"], .tg-thumb-in img[data-type="cursor"] { object-fit:contain; padding:12%; background:radial-gradient(ellipse at center,#41688a77,transparent 75%); }
.tg-zoom-card img[data-type="cursor"] { padding:16%; background:radial-gradient(ellipse at center,#41688a77,transparent 75%); }
.tg-card-art .tg-art-fb { color: rgba(255,255,255,.75); display: flex; flex-direction: column; align-items: center; gap: 6px; }
.tg-card-art .tg-art-fb svg { width: 64px; height: 64px; }
.tg-card-art .tg-art-fb b { font-family: var(--serif); font-size: 2.6rem; color: #FFE7A0; line-height: 1; }
.tg-card-shine { position: absolute; inset: 0; background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,.4) 50%, transparent 65%); background-size: 250% 100%; animation: tgFoil 2.8s ease-in-out infinite; mix-blend-mode: screen; pointer-events: none; }
.tg-card-info { padding: 10px 12px 12px; text-align: center; background: linear-gradient(180deg, #221338, #150b25); }
.tg-card-info b { display: block; font-size: .84rem; line-height: 1.3; min-height: 2.2em; }
.tg-card-rar { display: inline-block; margin-top: 6px; font-size: .62rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; padding: 3px 10px; border-radius: 999px; background: var(--rb); color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.35); }
.tg-card-note { margin-top: 12px; text-align: center; font-size: .8rem; color: #d8cce9; min-height: 2.4em; opacity: 0; transition: opacity .4s; width: 210px; }
.tg-card-note.on { opacity: 1; }
.tg-card-col { display: flex; flex-direction: column; align-items: center; }
.tg-flash { position: fixed; inset: 0; pointer-events: none; z-index: 6; background: linear-gradient(135deg, #FF7A7A, #F2C94C, #6BCB77, #4D96FF, #B37FD1); opacity: 0; }
.tg-flash.go { animation: tgFlash .9s ease-out; }
@keyframes tgFlash { 0% { opacity: .8; } 100% { opacity: 0; } }
.tg-ov-actions { display: flex; gap: 10px; justify-content: center; margin-top: 30px; min-height: 46px; z-index: 2; }

/* ---------- Modales (paiement, collection) ---------- */
.tg-modal-wrap { position: fixed; inset: 0; z-index: 1500; background: rgba(8,4,16,.7); backdrop-filter: blur(6px); display: none; align-items: center; justify-content: center; padding: 18px; }
.tg-modal-wrap.on { display: flex; animation: tgFade .2s ease; }
.tg-modal { position: relative; width: 100%; max-width: 420px; border-radius: 22px; padding: 26px; background: linear-gradient(180deg, #2a1645, #1a0d2e); border: 1px solid rgba(247,213,122,.25); box-shadow: 0 30px 70px rgba(0,0,0,.6); color: #fff; }
.tg-modal h3 { font-family: var(--serif); font-size: 1.4rem; margin: 0 0 6px; color: #fff; }
.tg-modal > p { color: var(--mute); font-size: .88rem; margin: 0 0 18px; line-height: 1.5; }
.tg-modal-x { position: absolute; top: 12px; right: 12px; width: 34px; height: 34px; border-radius: 50%; border: none; background: rgba(255,255,255,.08); color: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.tg-modal-x svg { width: 16px; height: 16px; }
.tg-pay-opt { width: 100%; display: flex; align-items: center; gap: 14px; text-align: left; padding: 14px 16px; border-radius: 14px; border: 1px solid var(--line); background: rgba(255,255,255,.05); color: #fff; cursor: pointer; margin-bottom: 10px; transition: border-color .15s, background .15s; }
.tg-pay-opt:hover:not(:disabled) { border-color: rgba(247,213,122,.6); background: rgba(255,255,255,.09); }
.tg-pay-opt:disabled { opacity: .45; cursor: not-allowed; }
.tg-pay-opt > svg { width: 26px; height: 26px; flex-shrink: 0; color: var(--gold); }
.tg-pay-opt div { flex: 1; }
.tg-pay-opt b { display: block; font-size: .95rem; }
.tg-pay-opt small { font-size: .78rem; color: var(--mute); }
.tg-pay-opt strong { font-size: .95rem; color: var(--gold); white-space: nowrap; }
.tg-field { margin-bottom: 12px; }
.tg-field label { display: block; font-size: .76rem; color: var(--mute); margin-bottom: 5px; font-weight: 600; }
.tg-field input { width: 100%; height: 46px; border-radius: 10px; border: 1px solid rgba(255,255,255,.18); background: rgba(255,255,255,.06); color: #fff; padding: 0 14px; font-size: .95rem; outline: none; }
.tg-field input:focus { border-color: var(--gold); }
.tg-field.bad input { border-color: #ff7a7a; }
.tg-field-err { color: #ff9c9c; font-size: .74rem; margin-top: 4px; min-height: 0; }
.tg-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.tg-secure { display: flex; align-items: center; gap: 6px; font-size: .78rem; color: var(--mute); margin-bottom: 8px; }
.tg-secure svg { width: 14px; height: 14px; }
.tg-spin { width: 16px; height: 16px; border-radius: 50%; border: 2px solid rgba(58,36,16,.3); border-top-color: #3a2410; animation: tgSpin .7s linear infinite; display: inline-block; }
.tg-declined { text-align: center; }
.tg-declined svg { width: 54px; height: 54px; color: #ff7a7a; margin-bottom: 10px; }
.tg-zoom { max-width: 380px; padding: 0; background: none; border: none; box-shadow: none; }
.tg-zoom-card { border-radius: 20px; padding: 5px; background: var(--rb); box-shadow: 0 30px 70px rgba(0,0,0,.6); }
.tg-zoom-card .in { border-radius: 16px; overflow: hidden; background: #1a0f2c; }
.tg-zoom-card img { width: 100%; display: block; }
.tg-zoom-card .cap { padding: 14px 16px; text-align: center; }
.tg-zoom-card .cap b { display: block; font-size: 1rem; margin-bottom: 4px; }
.tg-zoom-card .cap small { font-size: .78rem; color: var(--mute); }

/* ---------- Mobile ---------- */
@media (max-width: 980px) {
  .tg-hero { grid-template-columns: 1fr; gap: 20px; padding-top: 40px; }
  .tg-stage { min-height: 400px; order: -1; }
  .tg-odds { grid-template-columns: 1fr 1fr; }
  .tg-stats { grid-template-columns: 1fr 1fr; }
  .tg-recent { grid-template-columns: 1fr 1fr; }
  .tg-wheel-bg { right: -300px; top: -60px; }
}
@media (max-width: 640px) {
  .tg-wrap { padding: 0 16px; }
  .tg-stage { min-height: 340px; }
  .tg-pack { width: 200px; height: 290px; }
  .tg-pack-logo { width: 78px; height: 78px; }
  .tg-pack-name { font-size: 1.4rem; }
  .tg-offers { grid-template-columns: 1fr; }
  .tg-free { flex-wrap: wrap; }
  .tg-free .tg-btn { width: 100%; }
  .tg-odds { grid-template-columns: 1fr; }
  .tg-stats { gap: 8px; }
  .tg-stat { padding: 12px 14px; }
  .tg-stat b { font-size: 1.35rem; }
  .tg-recent { grid-template-columns: 1fr; gap: 8px; }
  .tg-recent .tg-tile:nth-child(n+6) { display: none; }
  .tg-sheet-head { padding: 20px 16px 12px; }
  .tg-chips { margin: 0 -16px; padding: 0 16px; }
  .tg-sheet-body { padding: 4px 12px 18px; }
  .tg-modal-wrap:has(.tg-sheet) { padding: 0; align-items: flex-end; }
  .tg-modal.tg-sheet { max-height: 92vh; border-radius: 22px 22px 0 0; }
  .tg-pity-steps { width: 100%; justify-content: space-between; }
  .tg-step { width: 17%; }
  .tg-cards { gap: 10px; }
  .tg-card { width: 150px; height: 215px; }
  .tg-card-note { width: 150px; font-size: .74rem; }
  .tg-card-info b { font-size: .74rem; }
  .tg-card-art .tg-art-fb svg { width: 44px; height: 44px; }
  .tg-card-art .tg-art-fb b { font-size: 1.9rem; }
  .tg-open-pack, .tg-open-pack .tg-pack { width: 190px; height: 272px; }
}
`;
  document.head.appendChild(drStyle);

  /* ============================================================
     ÉTAT (mêmes clés qu'avant)
     ============================================================ */

  function drLoad(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function drSave(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* silencieux */ }
  }
  let drOwnedTitles = drLoad(DRAW_TITLES_KEY, []);
  let drOwnedCards = drLoad(DRAW_CARDS_KEY, []);
  let drCardDates = drLoad(DRAW_CARD_DATES_KEY, {});
  let drDrawCount = drLoad(DRAW_COUNT_KEY, 0);
  let drHistory = drLoad(DRAW_HISTORY_KEY, []);
  let drTotal = Math.max(drLoad(DRAW_TOTAL_KEY, 0), drHistory.length);
  let drFreshCount = 0; // nombre de tirages tout juste ouverts (mis en avant)

  /* ---------- Images personnalisées du booster ---------- */
  let drPackImgOk = false, drBackImgOk = false;
  function drProbe(src, done) { const i = new Image(); i.onload = () => { if (i.naturalWidth) done(); }; i.src = src; }
  drProbe(DRAW_PACK_IMG, () => { drPackImgOk = true; drRefreshHeroPack(); });
  drProbe(DRAW_CARD_BACK_IMG, () => { drBackImgOk = true; });

  // Déchirure en dents de scie : haut (morceau arraché) / bas (reste du paquet)
  const DR_TEAR = (function () {
    const teeth = 14, yA = 15, yB = 19.5;
    const pts = [];
    for (let i = 0; i <= teeth; i++) pts.push(`${(i / teeth * 100).toFixed(2)}% ${i % 2 ? yB : yA}%`);
    return {
      top: `polygon(0 0, 100% 0, ${pts.slice().reverse().join(', ')})`,
      bot: `polygon(${pts.join(', ')}, 100% 100%, 0 100%)`
    };
  })();

  function drLastFreeAt() {
    try { const v = localStorage.getItem(DRAW_FREE_KEY); return v ? parseInt(v, 10) : 0; } catch (e) { return 0; }
  }
  // Un booster gratuit par jour civil : il redevient disponible à minuit (heure locale).
  function drLocalDay(ts) { const d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function drFreeAvailable() { const last = drLastFreeAt(); return !last || drLocalDay(last) !== drLocalDay(Date.now()); }
  function drFreeRemainingMs() {
    if (drFreeAvailable()) return 0;
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    return Math.max(0, midnight.getTime() - now.getTime());
  }
  // Boosters offerts (bienvenue, Arène, rareté complétée) : stock tenu par album.js
  function drStock() { return typeof window.cannelleAlbumBoosterStock === 'function' ? window.cannelleAlbumBoosterStock() : 0; }
  function drFmt(ms) {
    const t = Math.ceil(ms / 1000);
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  function drNuggets() { return typeof window.cannelleGetNuggets === 'function' ? window.cannelleGetNuggets() : 0; }
  function drEuro(n) { return n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; }
  function drOwnedWallpapers() {
    try { return JSON.parse(localStorage.getItem('cannelleWallpapersUnlocked') || '[]') || []; } catch (e) { return []; }
  }

  /* ============================================================
     TIRAGE : sélection pondérée, paliers garantis (inchangés)
     ============================================================ */

  function drRarityPercentages() {
    const totals = { commune: 0, rare: 0, epique: 0, legendaire: 0 };
    let all = 0;
    DRAW_PRIZES.forEach(p => { totals[p.rarity] += p.weight; all += p.weight; });
    const pct = {};
    Object.keys(totals).forEach(r => { pct[r] = Math.round((totals[r] / all) * 100); });
    return pct;
  }
  function drPickFromPool(pool) {
    const total = pool.reduce((s, p) => s + p.weight, 0);
    let roll = Math.random() * total;
    for (const p of pool) { if (roll < p.weight) return p; roll -= p.weight; }
    return pool[pool.length - 1];
  }
  let drForcedRarity = null;
  window.cannelleDrawForceNextRarity = function (rarity) {
    drForcedRarity = DR_RARITY_ORDER.indexOf(rarity) !== -1 ? rarity : null;
  };
  function drPickPrize() {
    if (drForcedRarity) {
      const forced = drForcedRarity;
      drForcedRarity = null;
      const pool = DRAW_PRIZES.filter(p => p.rarity === forced);
      if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
    }
    drDrawCount++;
    drSave(DRAW_COUNT_KEY, drDrawCount);
    // Paliers cachés (jamais affichés) : 3e booster = Épique, 5e = Légendaire
    if (drDrawCount === 3) { const g = DRAW_PRIZES.find(p => p.key === 'album-epique'); if (g) return g; }
    if (drDrawCount === 5) { const g = DRAW_PRIZES.find(p => p.key === 'album-legendaire'); if (g) return g; }
    return drPickFromPool(DRAW_PRIZES);
  }

  // Applique le lot tout de suite (rien ne peut être perdu en fermant la fenêtre)
  function drApplyPrize(prize, opts) {
    const earn = (n, why) => { if (typeof window.cannelleEarnNuggets === 'function') window.cannelleEarnNuggets(n, why); };
    let dup = false, note = '';
    if (prize.album) {
      // Vraie carte de l'album : c'est album.js qui choisit la carte et l'enregistre
      const card = typeof window.cannelleAlbumDrawCard === 'function' ? window.cannelleAlbumDrawCard(prize.rarity, opts) : null;
      if (!card) {
        // Album indisponible : on ne perd jamais un booster, il devient des Nuggets
        const fallback = DRAW_LEGACY_PRIZES.find(p => p.type === 'nuggets' && p.rarity === prize.rarity) || DRAW_LEGACY_PRIZES.find(p => p.type === 'nuggets');
        return drApplyPrize(fallback);
      }
      const real = drAlbumPrize(card);
      dup = card.kind === 'dup';
      note = card.kind === 'new' ? (card.shiny ? 'Nouvelle carte, et brillante ! Elle est dans ton album.' : 'Nouvelle carte ! Elle est dans ton album.')
        : card.kind === 'shiny-up' ? 'Tu l\'avais déjà : elle devient brillante !'
        : `Déjà dans ton album : +${card.gain} fragment${card.gain > 1 ? 's' : ''}.`;
      drHistory.unshift({ key: real.key, date: new Date().toISOString(), dup, kind: card.kind, gain: card.gain || 0, rarity: real.rarity });
      drHistory = drHistory.slice(0, DRAW_HISTORY_MAX);
      drSave(DRAW_HISTORY_KEY, drHistory);
      drTotal++; drSave(DRAW_TOTAL_KEY, drTotal);
      return { prize: real, dup, note, album: true };
    }
    if (prize.type === 'nuggets') {
      earn(prize.amount, 'Tirage');
      note = 'Ajoutés à ton solde.';
    } else if (prize.type === 'wallpaper') {
      if (drOwnedWallpapers().indexOf(prize.key) !== -1) { dup = true; earn(DRAW_CONSOLATION_NUGGETS, 'Déjà possédé, compensation'); }
      else if (typeof window.cannelleUnlockWallpaper === 'function') window.cannelleUnlockWallpaper(prize.key);
      note = dup ? `Déjà obtenu : +${DRAW_CONSOLATION_NUGGETS} Nuggets à la place.` : 'Nouveau fond débloqué dans l\'Album.';
    } else if (prize.type === 'card') {
      if (drOwnedCards.indexOf(prize.key) !== -1) { dup = true; earn(DRAW_CONSOLATION_NUGGETS, 'Déjà possédé, compensation'); }
      else {
        drOwnedCards.push(prize.key); drSave(DRAW_CARDS_KEY, drOwnedCards);
        drCardDates[prize.key] = new Date().toISOString(); drSave(DRAW_CARD_DATES_KEY, drCardDates);
      }
      note = dup ? `Déjà obtenue : +${DRAW_CONSOLATION_NUGGETS} Nuggets à la place.` : 'Nouvelle carte obtenue !';
    } else if (prize.type === 'cursor') {
      const result = window.CannelleCursors.unlock(prize.key);
      dup = !result.isNew;
      if (dup) earn(DRAW_CONSOLATION_NUGGETS, 'Curseur déjà possédé, compensation');
      note = dup ? `Déjà obtenu : +${DRAW_CONSOLATION_NUGGETS} Nuggets à la place.` : 'Nouveau curseur ! Équipe-le dans Musée → Curseurs.';
    } else if (prize.type === 'title') {
      if (drOwnedTitles.indexOf(prize.key) !== -1) { dup = true; earn(DRAW_CONSOLATION_NUGGETS, 'Déjà possédé, compensation'); }
      else { drOwnedTitles.push(prize.key); drSave(DRAW_TITLES_KEY, drOwnedTitles); }
      note = dup ? `Déjà obtenu : +${DRAW_CONSOLATION_NUGGETS} Nuggets à la place.` : 'Choisis-le dans Mon profil.';
    }
    drHistory.unshift({ key: prize.key, date: new Date().toISOString(), dup });
    drHistory = drHistory.slice(0, DRAW_HISTORY_MAX);
    drSave(DRAW_HISTORY_KEY, drHistory);
    drTotal++; drSave(DRAW_TOTAL_KEY, drTotal);
    return { prize, dup, note };
  }
  function drPrizeName(p) { return p.type === 'nuggets' ? `${p.amount.toLocaleString('fr-FR')} Nuggets` : p.label; }
  function drPrizeIcon(p) { return p.type === 'nuggets' ? G.nugget : p.type === 'cursor' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m3 3 17 15-9-1-7 5Z"/></svg>' : p.type === 'wallpaper' ? G.photo : G.card; }

  /* ============================================================
     PAGE
     ============================================================ */

  function drStars(n) {
    let h = '';
    for (let i = 0; i < n; i++) {
      const s = (1 + Math.random() * 2.2).toFixed(1);
      h += `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;width:${s}px;height:${s}px;--d:${(2 + Math.random() * 3).toFixed(1)}s;--del:${(-Math.random() * 4).toFixed(1)}s;opacity:${(.3 + Math.random() * .7).toFixed(2)}"></i>`;
    }
    return h;
  }
  // Grande roue illuminée en fond (écho à la carte de l'accueil)
  function drWheelSVG() {
    const c = 360, R = 300, n = 16;
    let spokes = '', cabins = '', bulbs = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = c + Math.cos(a) * R, y = c + Math.sin(a) * R;
      spokes += `<line x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#F7D57A" stroke-width="2"/>`;
      cabins += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="none" stroke="#F7D57A" stroke-width="3"/>`;
      for (let k = 1; k <= 3; k++) {
        const bx = c + Math.cos(a + Math.PI / n) * (R * k / 3.4), by = c + Math.sin(a + Math.PI / n) * (R * k / 3.4);
        bulbs += `<circle class="bulb" cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="3.5" fill="${['#FFE7A0', '#FF9FD6', '#9ad0ff'][k - 1]}" style="animation-delay:${(-Math.random() * 2).toFixed(2)}s"/>`;
      }
    }
    return `<svg class="tg-wheel-bg" viewBox="0 0 720 720"><g class="rot"><circle cx="${c}" cy="${c}" r="${R}" fill="none" stroke="#F7D57A" stroke-width="5"/><circle cx="${c}" cy="${c}" r="${R - 26}" fill="none" stroke="#F7D57A" stroke-width="1.5" stroke-dasharray="3 9"/>${spokes}${bulbs}${cabins}</g><circle cx="${c}" cy="${c}" r="26" fill="#F7D57A"/></svg>`;
  }
  function drPackHTML() {
    if (drPackImgOk) return `<img class="tg-pack-img" src="${DRAW_PACK_IMG}" alt="" draggable="false">${location.protocol === 'file:' ? '' : `<div class="tg-pack-foil" style="--pack-mask:url('${DRAW_PACK_IMG}')"></div>`}`;
    return `
      <div class="tg-pack-face"></div>
      <div class="tg-pack-crimp top"></div><div class="tg-pack-crimp bot"></div>
      <div class="tg-pack-stars">${G.star}${G.star}${G.star}${G.star}${G.star}</div>
      <div class="tg-pack-inner">
        <div class="tg-pack-logo">${G.paw}</div>
        <div class="tg-pack-name">Cannelle<br>World</div>
        <div class="tg-pack-sub">Booster officiel</div>
      </div>
      <div class="tg-pack-series">SÉRIE 1 · GRANDE ROUE</div>`;
  }

  const pct = drRarityPercentages();
  drSection.innerHTML = `
    <div class="tg" id="tg">
      <div class="tg-stars">${drStars(90)}</div>
      ${drWheelSVG()}
      <div class="tg-wrap">
        <div class="tg-hero">
          <div>
            <div class="tg-kicker">La Grande Roue · Cannelle World</div>
            <h1>Le Tirage</h1>
            <p class="tg-hero-sub">Ouvre un booster et découvre ce que Cannelle t'a réservé : une carte à collectionner pour ton album. Jamais perdant : un doublon se change en fragments.</p>
            <div class="tg-free" id="tg-free"></div>
            <div class="tg-free ready tg-stock" id="tg-stock" hidden></div>
            <div class="tg-offers">
              <button class="tg-offer" type="button" data-tg-paid="1">
                <b>1 booster</b><small>1 carte au hasard</small>
                <div class="tg-offer-price"><strong>${G.nugget}${drPriceHtml(DRAW_PAID_COST_1)}</strong><span>ou ${drEuro(DR_PAID_OPTIONS[1].priceEuro)}</span></div>
              </button>
              <button class="tg-offer" type="button" data-tg-paid="3">
                <span class="tg-offer-badge">Épique garanti</span>
                <b>Pack de 3 boosters</b><small>3 cartes d'un coup</small>
                <div class="tg-offer-price"><strong>${G.nugget}${drPriceHtml(DRAW_PAID_COST_3)}</strong><span>ou ${drEuro(DR_PAID_OPTIONS[3].priceEuro)}</span></div>
              </button>
            </div>
            <div class="tg-balance">${G.nugget} Ton solde : <b id="tg-balance">0</b> Nuggets</div>
          </div>
          <div class="tg-stage" id="tg-stage">
            <div class="tg-pack-wrap">
              <div class="tg-pack${drPackImgOk ? ' img' : ''}" id="tg-pack" role="button" tabindex="0" aria-label="Ouvrir un booster">${drPackHTML()}</div>
              <div class="tg-pack-hint"><i></i><span id="tg-pack-hint">Touche le booster</span></div>
            </div>
          </div>
        </div>

        <div class="tg-section" id="tg-pity-zone" style="display:none"></div>

        <div class="tg-section">
          <div class="tg-head"><div><h2>Ce qu'il y a à gagner</h2><p>Uniquement des cartes à collectionner pour ton album.</p></div></div>
          <div class="tg-odds">
            ${DR_RARITY_ORDER.map(r => `
              <div class="tg-odd" style="--rb:${DR_RARITY[r].bg}">
                <div class="tg-odd-top"><b>${DR_RARITY[r].label}</b><span>${pct[r]} %</span></div>
                <div class="tg-odd-bar"><i style="width:${Math.max(4, pct[r])}%"></i></div>
                <ul>${DRAW_PRIZES.filter(p => p.rarity === r).map(p => `<li>${drPrizeIcon(p)}${drPrizeName(p)}</li>`).join('')}</ul>
              </div>`).join('')}
          </div>
        </div>

        <div class="tg-section" id="tg-hist-zone">
          <div class="tg-head"><div><h2>Tes derniers tirages</h2><p>Touche un tirage pour le revoir en grand.</p></div></div>
          <div id="tg-hist"></div>
        </div>
        <div class="tg-end"></div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', `
    <div class="tg-ov" id="tg-ov">
      <div class="tg-rays" id="tg-rays"></div>
      <div class="tg-burst" id="tg-burst"></div>
      <div class="tg-flash" id="tg-flash"></div>
      <button class="tg-ov-x" type="button" id="tg-ov-x" aria-label="Fermer">${G.x}</button>
      <div class="tg-ov-title" id="tg-ov-title"></div>
      <div id="tg-ov-body"></div>
      <div class="tg-ov-actions" id="tg-ov-actions"></div>
    </div>
    <div class="tg-modal-wrap" id="tg-modal-wrap"><div class="tg-modal" id="tg-modal"></div></div>
  `);
  const $ = (id) => document.getElementById(id);

  /* ---------- Offre gratuite + compte à rebours ---------- */
  function drRenderFree() {
    const box = $('tg-free');
    const ready = drFreeAvailable();
    box.className = 'tg-free ' + (ready ? 'ready' : 'wait');
    if (ready) {
      box.innerHTML = `<span class="tg-free-ic">${G.gift}</span><div class="tg-free-txt"><b>Ton booster gratuit du jour</b><span>${window.cannelleAlbumNewGuaranteed?.() === false ? 'Les Légendaires se méritent : bonne chance !' : 'Une carte que tu n\'as pas encore, garantie !'}</span></div><button class="tg-btn gold" type="button" id="tg-free-btn">Ouvrir gratuitement</button>`;
      $('tg-free-btn').addEventListener('click', e => { e.stopPropagation(); drStartFree(); });
    } else {
      const rem = drFreeRemainingMs();
      const frac = 1 - rem / DRAW_FREE_COOLDOWN_MS;
      const C = 2 * Math.PI * 30;
      box.innerHTML = `<div class="tg-ring"><svg viewBox="0 0 70 70"><circle cx="35" cy="35" r="30" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="5"/><circle cx="35" cy="35" r="30" fill="none" stroke="#F7D57A" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}"/></svg><span>${Math.round(frac * 100)}%</span></div><div class="tg-free-txt"><b>Prochain booster gratuit dans</b><span class="tg-countdown" id="tg-countdown">${drFmt(rem)}</span></div>`;
    }
    drRenderStock();
    $('tg-pack-hint').textContent = (ready || drStock() > 0) ? 'Touche le booster pour l\'ouvrir gratuitement' : 'Touche le booster pour en ouvrir un';
    $('tg-balance').textContent = drNuggets().toLocaleString('fr-FR');
  }
  /* ---------- Boosters offerts en attente (stock de l'album) ---------- */
  let drStockShown = -1;
  function drRenderStock() {
    const box = $('tg-stock');
    const n = drStock();
    if (n === drStockShown) return;
    drStockShown = n;
    if (!n) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = `<span class="tg-free-ic">${G.card}</span><div class="tg-free-txt"><b>${n} booster${n > 1 ? 's' : ''} offert${n > 1 ? 's' : ''} à ouvrir</b><span>${n > 1 ? 'Offerts par Cannelle : ils t\'attendent' : 'Offert par Cannelle : il t\'attend'} ici.</span></div><button class="tg-btn gold" type="button" id="tg-stock-btn">Ouvrir</button>`;
    $('tg-stock-btn').addEventListener('click', e => { e.stopPropagation(); drStartStock(); });
  }
  function drStartStock() {
    if (drIsRunning || drStock() <= 0) return;
    if (typeof window.cannelleAlbumTakeBooster !== 'function' || !window.cannelleAlbumTakeBooster()) return;
    drRunDraws(1, { newOnly: true }); // booster offert (défi, message, semaine…) : carte nouvelle garantie, comme celui du jour
  }
  let drFreeWasReady = null;
  function drTick() {
    if (!drSection.classList.contains('active')) return;
    const ready = drFreeAvailable();
    if (ready !== drFreeWasReady) { drFreeWasReady = ready; drRenderFree(); return; }
    const cd = $('tg-countdown');
    if (cd) cd.textContent = drFmt(drFreeRemainingMs());
    drRenderStock();
    $('tg-balance').textContent = drNuggets().toLocaleString('fr-FR');
  }

  /* ---------- Paliers cachés ----------
     Les paliers (3e booster Épique, 5e Légendaire) restent actifs dans
     drPickPrize mais ne sont jamais affichés : la joueuse a juste la
     bonne surprise. Ce bloc garde simplement sa zone vide. */
  function drRenderPity() {
    const zone = $('tg-pity-zone');
    if (!zone) return;
    zone.innerHTML = '';
    zone.style.display = 'none';
  }

  function drRefreshHeroPack() {
    const pk = document.getElementById('tg-pack');
    if (!pk) return;
    pk.classList.toggle('img', drPackImgOk);
    pk.innerHTML = drPackHTML();
  }

  // Image de lot manquante sur une carte révélée : icône du type de lot
  window.tgArtFail = function (img) {
    if (!img || img.dataset.failed) return;
    img.dataset.failed = '1';
    const d = document.createElement('div');
    d.className = 'tg-art-fb';
    d.innerHTML = img.dataset.type === 'wallpaper' ? G.photo : G.card;
    img.replaceWith(d);
  };
  window.tgImgFail = function (img) {
    if (!img || img.dataset.failed) return;
    img.dataset.failed = '1';
    const d = document.createElement('div');
    d.className = 'tg-zoom-fb';
    d.innerHTML = G.paw;
    img.replaceWith(d);
  };

  /* ---------- Historique ---------- */
  function drEntries() {
    return drHistory.map((h, i) => ({ h, i, p: drPrizeByKey(h.key) })).filter(e => e.p);
  }
  function drThumb(p) {
    let inner;
    if (p.type === 'nuggets') inner = `<span class="n">${G.nugget}${p.amount.toLocaleString('fr-FR')}</span>`;
    else inner = `<img src="${p.img}" alt="" loading="lazy" data-type="${p.type}" onerror="window.tgThumbFail(this)">`;
    return `<span class="tg-thumb" style="--rb:${DR_RARITY[p.rarity].bg}"><span class="tg-thumb-in">${inner}</span></span>`;
  }
  window.tgThumbFail = function (img) {
    if (!img || img.dataset.failed) return;
    img.dataset.failed = '1';
    const t = img.dataset.type;
    img.insertAdjacentHTML('afterend', t === 'wallpaper' ? G.photo : G.card);
    img.remove();
  };
  function drDayKey(d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
  function drDayLabel(d) {
    const now = new Date();
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (drDayKey(d) === drDayKey(now)) return "Aujourd'hui";
    if (drDayKey(d) === drDayKey(y)) return 'Hier';
    const opts = { weekday: 'long', day: 'numeric', month: 'long' };
    if (d.getFullYear() !== now.getFullYear()) opts.year = 'numeric';
    const s = d.toLocaleDateString('fr-FR', opts);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function drAgo(d) {
    const diff = Date.now() - d.getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "à l'instant";
    if (m < 60) return `il y a ${m} min`;
    const h = Math.floor(m / 60);
    if (h < 24 && drDayKey(d) === drDayKey(new Date())) return `il y a ${h} h`;
    const label = drDayLabel(d);
    if (label === 'Hier') return 'hier';
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }
  function drTime(d) { return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }

  function drRenderHistory() {
    const zone = $('tg-hist');
    const entries = drEntries();
    if (!entries.length) { zone.innerHTML = `<p class="tg-empty">Aucun tirage pour l'instant. Ton premier booster t'attend !</p>`; return; }
    // Statistiques
    const counts = { commune: 0, rare: 0, epique: 0, legendaire: 0 };
    let found = 0, dups = 0, best = 0;
    entries.forEach(({ h, p }) => {
      counts[p.rarity]++;
      if (p.album && h.kind === 'new') found++;
      if (h.dup) dups++;
      best = Math.max(best, DR_RARITY_ORDER.indexOf(p.rarity));
    });
    const bestR = DR_RARITY[DR_RARITY_ORDER[best]];
    const n = entries.length;
    const stats = `
      <div class="tg-stats">
        <div class="tg-stat"><small>Boosters ouverts</small><b>${drTotal.toLocaleString('fr-FR')}</b></div>
        <div class="tg-stat"><small>Meilleure rareté</small><b><span class="pill" style="--rb:${bestR.bg}">${bestR.label}</span></b></div>
        <div class="tg-stat"><small>Nouvelles cartes</small><b>${found.toLocaleString('fr-FR')}</b></div>
        <div class="tg-stat"><small>Doublons</small><b>${dups.toLocaleString('fr-FR')}</b></div>
      </div>
      <div class="tg-split">${DR_RARITY_ORDER.map(r => counts[r] ? `<i style="--rb:${DR_RARITY[r].bg};width:${(counts[r] / n * 100).toFixed(2)}%" title="${DR_RARITY[r].label} : ${counts[r]}"></i>` : '').join('')}</div>
      <div class="tg-split-legend">${DR_RARITY_ORDER.map(r => `<span style="--rb:${DR_RARITY[r].bg}">${DR_RARITY[r].label} <b>${counts[r]}</b></span>`).join('')}</div>`;
    // 8 derniers
    const recent = entries.slice(0, 8).map(({ h, i, p }) => {
      const d = new Date(h.date);
      const fresh = i < drFreshCount;
      return `<button class="tg-tile ${fresh ? 'fresh' : ''}" type="button" data-tg-hist="${i}" style="${fresh ? `animation-delay:${i * 90}ms` : ''}">
        ${drThumb(p)}
        <span class="tg-tile-txt"><b>${drPrizeName(p)}</b><small>${DR_RARITY[p.rarity].label}${h.dup ? '<span class="tg-dup">doublon</span>' : ''} · ${drAgo(d)}</small></span>
        ${fresh ? '<span class="tg-new-dot">NOUVEAU</span>' : ''}
      </button>`;
    }).join('');
    const more = entries.length > 1
      ? `<div class="tg-hist-foot"><button class="tg-btn ghost" type="button" id="tg-hist-all">Voir tout l'historique (${entries.length.toLocaleString('fr-FR')})</button></div>` : '';
    zone.innerHTML = stats + `<div class="tg-recent">${recent}</div>` + more;
    const all = $('tg-hist-all');
    if (all) all.addEventListener('click', drOpenHistory);
  }

  /* Panneau « historique complet » : filtres + groupes par jour + pagination */
  const DR_PAGE = 40;
  let drHistFilter = { rarity: 'all', type: 'all', limit: DR_PAGE };
  function drOpenHistory() {
    drHistFilter = { rarity: 'all', type: 'all', limit: DR_PAGE };
    drModalOpen(`
      <div class="tg-sheet-head">
        <h3>Historique des tirages</h3>
        <p id="tg-sheet-sub"></p>
        <div class="tg-chips" id="tg-chips-r"></div>
        <div class="tg-chips" id="tg-chips-t"></div>
      </div>
      <div class="tg-sheet-body" id="tg-sheet-body"></div>`, 'tg-sheet');
    drRenderHistorySheet();
  }
  function drRenderHistorySheet() {
    const entries = drEntries();
    const byR = r => entries.filter(e => r === 'all' || e.p.rarity === r).length;
    const byT = t => entries.filter(e => (drHistFilter.rarity === 'all' || e.p.rarity === drHistFilter.rarity) && (t === 'all' || e.p.type === t)).length;
    $('tg-chips-r').innerHTML = [['all', 'Toutes']].concat(DR_RARITY_ORDER.map(r => [r, DR_RARITY[r].label])).map(([k, l]) =>
      `<button class="tg-chip ${drHistFilter.rarity === k ? 'on' : ''}" type="button" data-f-r="${k}">${k !== 'all' ? `<i style="--rb:${DR_RARITY[k].bg}"></i>` : ''}${l} <em>${byR(k)}</em></button>`).join('');
    const hasOldNuggets = entries.some(e => e.p.type === 'nuggets');
    if (!hasOldNuggets) drHistFilter.type = 'all';
    $('tg-chips-t').hidden = !hasOldNuggets; // plus de filtre par type : il n'y a que des cartes
    $('tg-chips-t').innerHTML = (hasOldNuggets ? [['all', 'Tout'], ['nuggets', 'Nuggets'], ['card', 'Cartes']] : []).map(([k, l]) =>
      `<button class="tg-chip ${drHistFilter.type === k ? 'on' : ''}" type="button" data-f-t="${k}">${l} <em>${byT(k)}</em></button>`).join('');
    const list = entries.filter(e => (drHistFilter.rarity === 'all' || e.p.rarity === drHistFilter.rarity) && (drHistFilter.type === 'all' || e.p.type === drHistFilter.type));
    $('tg-sheet-sub').textContent = `${list.length.toLocaleString('fr-FR')} tirage${list.length > 1 ? 's' : ''}${drTotal > entries.length ? ` · les ${DRAW_HISTORY_MAX} plus récents sont conservés` : ''}`;
    const body = $('tg-sheet-body');
    if (!list.length) { body.innerHTML = '<div class="tg-sheet-empty">Aucun tirage ne correspond à ce filtre.</div>'; }
    else {
      let html = '', lastDay = '';
      const shown = list.slice(0, drHistFilter.limit);
      const dayCount = {};
      list.forEach(e => { const k = drDayKey(new Date(e.h.date)); dayCount[k] = (dayCount[k] || 0) + 1; });
      shown.forEach(({ h, i, p }) => {
        const d = new Date(h.date);
        const k = drDayKey(d);
        if (k !== lastDay) { lastDay = k; html += `<div class="tg-day">${drDayLabel(d)}<span>${dayCount[k]} tirage${dayCount[k] > 1 ? 's' : ''}</span></div>`; }
        html += `<div class="tg-row" data-tg-hist="${i}" role="button" tabindex="0">${drThumb(p)}<div class="tg-row-txt"><b>${drPrizeName(p)}</b><small>${DR_RARITY[p.rarity].label}${h.dup ? `<span class="tg-dup">doublon · ${p.album ? `+${h.gain || 0} fragment${(h.gain || 0) > 1 ? 's' : ''}` : `+${DRAW_CONSOLATION_NUGGETS}`}</span>` : ''}</small></div><time>${drTime(d)}</time></div>`;
      });
      if (list.length > shown.length) html += `<button class="tg-btn ghost tg-more" type="button" id="tg-more">Afficher plus (${(list.length - shown.length).toLocaleString('fr-FR')} restants)</button>`;
      body.innerHTML = html;
      const m = $('tg-more');
      if (m) m.addEventListener('click', () => { const top = body.scrollTop; drHistFilter.limit += DR_PAGE; drRenderHistorySheet(); body.scrollTop = top; });
    }
    drModal.querySelectorAll('[data-f-r]').forEach(b => b.addEventListener('click', () => { drHistFilter.rarity = b.dataset.fR; drHistFilter.limit = DR_PAGE; drRenderHistorySheet(); $('tg-sheet-body').scrollTop = 0; }));
    drModal.querySelectorAll('[data-f-t]').forEach(b => b.addEventListener('click', () => { drHistFilter.type = b.dataset.fT; drHistFilter.limit = DR_PAGE; drRenderHistorySheet(); $('tg-sheet-body').scrollTop = 0; }));
  }

  function drRenderAll() { drRenderFree(); drRenderPity(); drRenderHistory(); }

  /* ---------- Booster 3D : inclinaison au survol ---------- */
  const drPack = $('tg-pack');
  $('tg-stage').addEventListener('mousemove', e => {
    const r = drPack.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
    const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
    drPack.style.transform = `rotateY(${(dx * 22).toFixed(1)}deg) rotateX(${(-dy * 16).toFixed(1)}deg)`;
  });
  $('tg-stage').addEventListener('mouseleave', () => { drPack.style.transform = ''; });
  const drPackAction = () => { if (drFreeAvailable()) drStartFree(); else if (drStock() > 0) drStartStock(); else drOpenPayment(DR_PAID_OPTIONS[1]); };
  drPack.addEventListener('click', drPackAction);
  drPack.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drPackAction(); } });
  drSection.querySelectorAll('[data-tg-paid]').forEach(b => b.addEventListener('click', () => drOpenPayment(DR_PAID_OPTIONS[b.dataset.tgPaid])));
  drSection.addEventListener('click', e => {
    const z = e.target.closest('[data-tg-hist]');
    if (z) drZoomHistory(+z.dataset.tgHist, false);
  });

  /* ============================================================
     MODALES : paiement (Nuggets ou carte, toujours refusée), zoom
     ============================================================ */

  const drModalWrap = $('tg-modal-wrap'), drModal = $('tg-modal');
  function drModalOpen(html, cls) {
    drModal.className = 'tg-modal ' + (cls || '');
    drModal.innerHTML = `<button class="tg-modal-x" type="button" id="tg-modal-x" aria-label="Fermer">${G.x}</button>` + html;
    drModalWrap.classList.add('on');
    $('tg-modal-x').addEventListener('click', drModalClose);
  }
  let drReturnToSheet = false;
  function drModalClose() {
    if (drReturnToSheet) { drReturnToSheet = false; const keep = drHistFilter; drOpenHistory(); drHistFilter = keep; drRenderHistorySheet(); return; }
    drModalWrap.classList.remove('on');
  }
  drModalWrap.addEventListener('click', e => {
    if (e.target === drModalWrap) { drModalClose(); return; }
    const r = e.target.closest('.tg-sheet [data-tg-hist]');
    if (r) drZoomHistory(+r.dataset.tgHist, true);
  });
  drModalWrap.addEventListener('keydown', e => {
    const r = e.target.closest && e.target.closest('.tg-sheet [data-tg-hist]');
    if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); drZoomHistory(+r.dataset.tgHist, true); }
  });

  // Un seul geste : le bouton « Ouvrir gratuitement » (ou le booster lui-même) suffit,
  // sans fenêtre de confirmation supplémentaire.
  function drStartFree() {
    if (drIsRunning || !drFreeAvailable()) return;
    try { localStorage.setItem(DRAW_FREE_KEY, String(Date.now())); } catch (e) { /* silencieux */ }
    drFreeWasReady = null;
    drRenderFree();
    drRunDraws(1, { newOnly: true }); // booster du jour : carte nouvelle garantie
  }

  function drOpenPayment(opt) {
    const bal = drNuggets();
    const can = bal >= opt.cost;
    drModalOpen(`
      <h3>${opt.label}</h3>
      <p>${opt.sub}. Choisis ton moyen de paiement.</p>
      <button class="tg-pay-opt" type="button" id="tg-pay-nug" ${can ? '' : 'disabled'}>${G.nugget}<div><b>Payer en Nuggets</b><small>${can ? `Solde après : ${(bal - opt.cost).toLocaleString('fr-FR')} Nuggets` : `Il te manque ${(opt.cost - bal).toLocaleString('fr-FR')} Nuggets`}</small></div><strong>${opt.cost.toLocaleString('fr-FR')}</strong></button>
      <button class="tg-pay-opt" type="button" id="tg-pay-card">${G.credit}<div><b>Payer par carte</b><small>Visa, Mastercard, CB</small></div><strong>${drEuro(opt.priceEuro)}</strong></button>`);
    if (can) $('tg-pay-nug').addEventListener('click', () => {
      if (!window.cannelleSpendNuggets || !window.cannelleSpendNuggets(opt.cost)) return;
      if (opt.count === 3 && typeof window.cannelleUnlockChallenge === 'function') window.cannelleUnlockChallenge('decouverte-triple-tirage');
      drModalClose();
      drRunDraws(opt.count);
    });
    $('tg-pay-card').addEventListener('click', () => drCardForm(opt));
  }

  function drCardForm(opt) {
    drModalOpen(`
      <div class="tg-secure">${G.lock} Paiement sécurisé</div>
      <h3>${drEuro(opt.priceEuro)}</h3>
      <p>${opt.label} · Cannelle World</p>
      <div class="tg-field" id="tg-fw-name"><label>Titulaire de la carte</label><input id="tg-f-name" autocomplete="cc-name" placeholder="Comme indiqué sur la carte"><div class="tg-field-err" id="tg-fe-name"></div></div>
      <div class="tg-field" id="tg-fw-num"><label>Numéro de carte</label><input id="tg-f-num" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456" maxlength="19"><div class="tg-field-err" id="tg-fe-num"></div></div>
      <div class="tg-row2">
        <div class="tg-field" id="tg-fw-exp"><label>Expiration</label><input id="tg-f-exp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/AA" maxlength="5"><div class="tg-field-err" id="tg-fe-exp"></div></div>
        <div class="tg-field" id="tg-fw-cvc"><label>CVC</label><input id="tg-f-cvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4"><div class="tg-field-err" id="tg-fe-cvc"></div></div>
      </div>
      <button class="tg-btn gold" type="button" id="tg-card-pay" style="width:100%;margin-top:6px">Payer ${drEuro(opt.priceEuro)}</button>`);
    const num = $('tg-f-num'), exp = $('tg-f-exp'), cvc = $('tg-f-cvc');
    num.addEventListener('input', () => { num.value = num.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim(); });
    exp.addEventListener('input', () => { const d = exp.value.replace(/\D/g, '').slice(0, 4); exp.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; });
    cvc.addEventListener('input', () => { cvc.value = cvc.value.replace(/\D/g, '').slice(0, 4); });
    $('tg-card-pay').addEventListener('click', () => {
      const v = (id) => $(id).value.trim();
      const errs = {};
      if (!v('tg-f-name')) errs.name = "Merci d'indiquer le nom du titulaire.";
      const digits = v('tg-f-num').replace(/\s/g, '');
      if (digits.length < 13) errs.num = 'Numéro de carte incomplet.';
      if (!/^\d{2}\/\d{2}$/.test(v('tg-f-exp')) || +v('tg-f-exp').slice(0, 2) < 1 || +v('tg-f-exp').slice(0, 2) > 12) errs.exp = 'Format attendu : MM/AA.';
      if (v('tg-f-cvc').length < 3) errs.cvc = '3 ou 4 chiffres.';
      ['name', 'num', 'exp', 'cvc'].forEach(k => { $('tg-fw-' + k).classList.toggle('bad', !!errs[k]); $('tg-fe-' + k).textContent = errs[k] || ''; });
      if (Object.keys(errs).length) return;
      const btn = $('tg-card-pay');
      btn.disabled = true;
      btn.innerHTML = '<span class="tg-spin"></span> Vérification en cours…';
      setTimeout(() => {
        drModalOpen(`
          <div class="tg-declined">${G.alert}
            <h3>Paiement refusé</h3>
            <p>Ta banque a refusé la transaction. Aucune somme n'a été prélevée. Tu peux tenter ta chance avec tes Nuggets.</p>
            <button class="tg-btn gold" type="button" id="tg-back-nug" style="width:100%">Payer en Nuggets</button>
          </div>`);
        $('tg-back-nug').addEventListener('click', () => drOpenPayment(opt));
      }, 1900);
    });
  }

  function drZoomHistory(index, fromSheet) {
    const h = drHistory[index];
    const p = h && drPrizeByKey(h.key);
    if (!p) return;
    const d = new Date(h.date);
    const when = 'Obtenu le ' + d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + ' à ' + drTime(d);
    const extra = p.album
      ? (h.dup ? ` · doublon, +${h.gain || 0} fragment${(h.gain || 0) > 1 ? 's' : ''}` : h.kind === 'shiny-up' ? ' · devenue brillante' : ' · dans ton album')
      : h.dup ? ` · doublon, +${DRAW_CONSOLATION_NUGGETS} Nuggets` : p.type === 'cursor' ? ' · Musée → Curseurs' : (p.type === 'wallpaper' ? " · à retrouver dans l'Album" : '');
    const art = p.type === 'nuggets'
      ? `<div class="nug">${G.nugget}<b>${p.amount.toLocaleString('fr-FR')}</b></div>`
      : `<div style="position:relative;min-height:200px;display:flex;align-items:center;justify-content:center"><img src="${p.img}" alt="" data-type="${p.type}" onerror="window.tgImgFail(this)"></div>`;
    drModalOpen(`
      <div class="tg-zoom-card" style="--rb:${DR_RARITY[p.rarity].bg}"><div class="in">
        ${art}
        <div class="cap"><b>${drPrizeName(p)}</b><small>${DR_RARITY[p.rarity].label} · ${when}${extra}</small></div>
      </div></div>`, 'tg-zoom');
    drReturnToSheet = !!fromSheet;
  }

  /* ============================================================
     OUVERTURE DU BOOSTER
     ============================================================ */

  let drIsRunning = false;
  let drOpeningHasCursors = false;
  let drOpeningHasAlbum = false;
  const drOv = $('tg-ov');

  function drRunDraws(count, opts) {
    if (drIsRunning) return;
    drIsRunning = true;
    const picks = [];
    for (let i = 0; i < count; i++) picks.push(drPickPrize());
    // Lot de 3 : un Épique ou mieux est garanti
    if (count === 3 && !picks.some(p => p.rarity === 'epique' || p.rarity === 'legendaire')) {
      picks[Math.floor(Math.random() * picks.length)] = drPickFromPool(DRAW_PRIZES.filter(p => p.rarity === 'epique'));
    }
    const results = picks.map(p => drApplyPrize(p, opts));
    drOpeningHasCursors = results.some(result => result.prize.type === 'cursor');
    drOpeningHasAlbum = results.some(result => result.album);
    drFreshCount = results.length;
    const best = results.reduce((b, r) => Math.max(b, DR_RARITY_ORDER.indexOf(r.prize.rarity)), 0);
    drShowOpening(results, DR_RARITY_ORDER[best]);
    drRenderAll();
  }

  function drShowOpening(results, bestRarity) {
    const bc = DR_RARITY[bestRarity].glow;
    drOv.style.setProperty('--bc', bc);
    $('tg-ov-x').classList.remove('on');
    $('tg-rays').classList.remove('on');
    $('tg-ov-actions').innerHTML = '';
    $('tg-ov-title').innerHTML = `<h2>${results.length > 1 ? 'Ton pack de 3 boosters' : 'Ton booster'}</h2><p>Touche le booster pour le déchirer</p>`;
    const pk = `<div class="tg-pack${drPackImgOk ? ' img' : ''}">${drPackHTML()}</div>`;
    $('tg-ov-body').innerHTML = `
      <div class="tg-open-pack" id="tg-open-pack" style="--bc:${bc};--tear-top:${DR_TEAR.top};--tear-bot:${DR_TEAR.bot}">
        <div class="tg-aura"></div>
        ${pk}
        <div class="tg-tear">${pk}</div>
      </div>`;
    drOv.classList.add('on');
    document.documentElement.classList.add('tg-lock');
    document.body.classList.add('tg-lock');
    const pack = $('tg-open-pack');
    pack.addEventListener('click', () => drTearPack(results, bc), { once: true });
  }

  function drTearPack(results, bc) {
    const pack = $('tg-open-pack');
    $('tg-ov-title').innerHTML = `<h2>…</h2><p>&nbsp;</p>`;
    pack.classList.add('shake');
    setTimeout(() => {
      pack.classList.remove('shake');
      pack.classList.add('torn');
      const burst = $('tg-burst');
      burst.classList.remove('go'); void burst.offsetWidth; burst.classList.add('go');
      $('tg-rays').classList.add('on');
      setTimeout(() => { pack.classList.add('gone'); }, 380);
      setTimeout(() => drDealCards(results), 900);
    }, 700);
  }

  function drCardFront(r) {
    const p = r.prize;
    const art = p.type === 'nuggets'
      ? `<div class="tg-art-fb">${G.nugget}<b>${p.amount.toLocaleString('fr-FR')}</b></div>`
      : `<img src="${p.img}" alt="" data-type="${p.type}" onerror="window.tgArtFail(this)">`;
    return `<div class="tg-card-front" style="--rb:${DR_RARITY[p.rarity].bg}"><div class="tg-card-front-in">
      <div class="tg-card-art">${art}<div class="tg-card-shine"></div></div>
      <div class="tg-card-info"><b>${drPrizeName(p)}</b><span class="tg-card-rar" style="--rb:${DR_RARITY[p.rarity].bg}">${DR_RARITY[p.rarity].label}</span></div>
    </div></div>`;
  }

  function drDealCards(results) {
    $('tg-ov-title').innerHTML = `<h2>${results.length > 1 ? 'Retourne tes cartes' : 'Retourne ta carte'}</h2><p>La couleur du dos annonce la rareté…</p>`;
    $('tg-ov-body').innerHTML = `<div class="tg-cards">${results.map((r, i) => `
      <div class="tg-card-col">
        <div class="tg-card ${r.prize.rarity === 'legendaire' ? 'leg' : ''}" data-i="${i}" style="--bc:${DR_RARITY[r.prize.rarity].glow};animation-delay:${i * 180}ms">
          <div class="tg-card-flip">
            ${drBackImgOk ? `<div class="tg-card-back img"><img src="${DRAW_CARD_BACK_IMG}" alt=""></div>` : `<div class="tg-card-back"><div class="tg-pack-logo">${G.paw}</div><small>Cannelle World</small></div>`}
            ${drCardFront(r)}
          </div>
        </div>
        <div class="tg-card-note" id="tg-note-${i}">${r.note}</div>
      </div>`).join('')}</div>`;
    const cards = [...$('tg-ov-body').querySelectorAll('.tg-card')];
    cards.forEach((c, i) => setTimeout(() => c.classList.add('in'), 60 + i * 180));
    let flipped = 0;
    const flip = (c) => {
      if (c.classList.contains('flipped')) return;
      c.classList.add('flipped');
      const r = results[+c.dataset.i];
      setTimeout(() => {
        $('tg-note-' + c.dataset.i).classList.add('on');
        if (r.prize.rarity === 'legendaire') {
          const f = $('tg-flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
          if (typeof launchConfetti === 'function') launchConfetti(60);
        } else if (r.prize.rarity === 'epique' && typeof launchConfetti === 'function') launchConfetti(26);
      }, 420);
      flipped++;
      if (flipped === cards.length) setTimeout(drFinish, 900);
    };
    cards.forEach(c => c.addEventListener('click', () => flip(c)));
    if (cards.length > 1) {
      $('tg-ov-actions').innerHTML = `<button class="tg-btn ghost" type="button" id="tg-reveal-all">Tout révéler</button>`;
      $('tg-reveal-all').addEventListener('click', () => cards.forEach((c, i) => setTimeout(() => flip(c), i * 350)));
    }
  }

  function drFinish() {
    $('tg-ov-title').innerHTML = `<h2>Et voilà !</h2><p>${drOpeningHasAlbum ? 'Tes cartes sont déjà rangées dans ton album.' : 'Tout est déjà ajouté à ton compte.'}</p>`;
    $('tg-ov-x').classList.add('on');
    const againFree = drFreeAvailable();
    const againStock = !againFree && drStock() > 0;
    $('tg-ov-actions').innerHTML = `
      <button class="tg-btn gold" type="button" id="tg-collect">${G.check} Récupérer</button>
      ${drOpeningHasAlbum ? '<button class="tg-btn ghost" type="button" id="tg-my-album">Voir mon album</button>' : ''}
      ${drOpeningHasCursors ? '<button class="tg-btn ghost" type="button" id="tg-my-cursors">Mes curseurs</button>' : ''}
      <button class="tg-btn ghost" type="button" id="tg-again">${againFree ? 'Booster gratuit' : againStock ? `Booster offert (${drStock()})` : 'Rouvrir un booster'}</button>`;
    $('tg-collect').addEventListener('click', drCloseOpening);
    $('tg-my-album')?.addEventListener('click', () => {
      drFreshCount = 0;
      drCloseOpening();
      window.CannelleUI?.navigate('album');
    });
    $('tg-my-cursors')?.addEventListener('click', () => {
      drFreshCount = 0;
      drCloseOpening();
      window.cannelleOpenCursorCollection?.();
    });
    $('tg-again').addEventListener('click', () => {
      drCloseOpening();
      setTimeout(() => { if (drFreeAvailable()) drStartFree(); else if (drStock() > 0) drStartStock(); else drOpenPayment(DR_PAID_OPTIONS[1]); }, 250);
    });
    drIsRunning = false;
  }

  function drCloseOpening() {
    drOv.classList.remove('on');
    setTimeout(() => { const z = $('tg-hist-zone'); if (z && drFreshCount) { const top = z.getBoundingClientRect().top + window.scrollY - 90; window.scrollTo({ top, behavior: 'smooth' }); } }, 120);
    setTimeout(() => { drFreshCount = 0; }, 12000);
    $('tg-ov-body').innerHTML = '';
    $('tg-rays').classList.remove('on');
    document.documentElement.classList.remove('tg-lock');
    document.body.classList.remove('tg-lock');
    drIsRunning = false;
    drRenderAll();
  }
  $('tg-ov-x').addEventListener('click', drCloseOpening);

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (drModalWrap.classList.contains('on')) { drModalClose(); return; }
    // Pendant l'ouverture, Échap ne ferme qu'une fois les cartes révélées
    if (drOv.classList.contains('on') && $('tg-ov-x').classList.contains('on')) drCloseOpening();
  });

  /* ============================================================
     INITIALISATION + PONTS
     ============================================================ */

  drRenderAll();
  setInterval(() => { if (!document.hidden && drSection.classList.contains('active')) drTick(); }, 1000);
  new MutationObserver(() => { if (drSection.classList.contains('active')) { drFreshCount = 0; drRenderAll(); } })
    .observe(drSection, { attributes: true, attributeFilter: ['class'] });
  // Les images des lots sont demandées lors de leur affichage, pas toutes à l’arrivée.

  window.cannelleGetOwnedTitles = function () { return drOwnedTitles.slice(); };
  window.cannelleGetOwnedCards = function () { return drOwnedCards.slice(); };
  window.cannelleGetOwnedCardDates = function () { return Object.assign({}, drCardDates); };
  window.cannelleIsDrawFreeAvailable = drFreeAvailable;

})();
