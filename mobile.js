/* Cannelle World — version téléphone (fichier autonome, styles injectés ici).
   Ne fait RIEN sur ordinateur : tout est réservé aux écrans tactiles de petite taille (classe « cw-tel » sur <html>).
   0. Le site se joue couché (paysage) : téléphone tenu debout, un écran demande de le tourner.
   1. Grands jeux (Royaume des Énigmes, Course de Cannelle, Amour Sucré 2) : ils s'ouvrent directement en grand, couchés
      (paysage). Si le téléphone est tenu debout, le jeu est tourné d'un quart de tour : il suffit de pencher le
      téléphone. Un bouton ✕ permet de revenir au site. (Sur iPhone, le vrai « plein écran » n'existe pas pour une page.)
   2. Carte : on peut zoomer avec deux doigts jusqu'à remplir l'écran en hauteur.
   3. Les explications qui parlent de souris, de molette ou de clavier sont réécrites pour le doigt.
   4. Petits réglages de mise en page propres au téléphone.
   Outils : window.CannelleMobile = { actif, jeu: { ouvrir(), fermer() } } */
(function () {
  'use strict';
  const doigt = () => { try { return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 0 && !matchMedia('(pointer: fine)').matches; } catch (_) { return false; } };
  const petit = () => Math.min(window.screen?.width || innerWidth, window.screen?.height || innerHeight, Math.max(innerWidth, innerHeight)) <= 900 && Math.min(innerWidth, innerHeight) <= 600;
  const tel = () => doigt() && petit();
  const racine = document.documentElement;
  function marquer() { racine.classList.toggle('cw-tel', tel()); }
  marquer(); addEventListener('resize', marquer); addEventListener('orientationchange', () => setTimeout(marquer, 200));

  const css = document.createElement('style');
  css.textContent = `
/* ---------- Grands jeux en grand ---------- */
.mb-jeu{position:fixed!important;z-index:2147480000!important;top:0!important;left:0!important;right:auto!important;bottom:auto!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;border-radius:0!important;border:0!important;background:#000!important;aspect-ratio:auto!important;box-shadow:none!important;overflow:hidden!important}
.mb-jeu.mb-debout{width:100dvh!important;height:100vw!important;transform-origin:0 0!important;transform:translateX(100vw) rotate(90deg)!important}
.mb-jeu iframe{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;border:0!important;border-radius:0!important;max-width:none!important;max-height:none!important}
.mb-plat{transform:none!important;filter:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;perspective:none!important;contain:none!important;will-change:auto!important;animation:none!important}
.mb-x{position:absolute;z-index:5;top:max(6px,env(safe-area-inset-top));left:max(6px,env(safe-area-inset-left));width:38px;height:38px;border-radius:50%;border:1.5px solid rgba(255,255,255,.75);background:rgba(20,14,10,.55);color:#fff;font:700 18px/1 system-ui,sans-serif;display:grid;place-items:center;opacity:.6;padding:0;-webkit-tap-highlight-color:transparent}
.mb-x:active{opacity:1;transform:scale(.94)}
/* La croix ne cache pas les infos du jeu (en haut à gauche dans les trois grands jeux) */
.mb-jeu.re-stage>.mb-x,.mb-jeu.co-stage>.mb-x{left:50%;transform:translateX(-50%)}
.mb-jeu.re-stage>.mb-x:active,.mb-jeu.co-stage>.mb-x:active{transform:translateX(-50%) scale(.94)}
.mb-jeu.cc-stage>.mb-x{left:auto;right:max(10px,env(safe-area-inset-right));top:56px}
.mb-mot{position:absolute;z-index:5;left:50%;bottom:14px;transform:translateX(-50%);padding:9px 16px;border-radius:999px;background:rgba(20,14,10,.82);color:#fff;font:700 14px Nunito,system-ui,sans-serif;white-space:nowrap;pointer-events:none;transition:opacity .6s}
.mb-mot.fini{opacity:0}
html.mb-en-jeu,html.mb-en-jeu body{overflow:hidden!important;overscroll-behavior:none}
/* Cadre fixe : pas de rebond en haut/bas de page, pas de glissement de côté, pas de zoom en tapotant deux fois */
html.cw-tel,html.cw-tel body{touch-action:manipulation}
html.cw-tel{overscroll-behavior:none;background:#140f0b}
html.cw-tel body{overflow-x:clip;max-width:100vw}
html.mb-en-jeu #site-nav{visibility:hidden}
/* ---------- Le site se joue couché : debout, on demande de tourner le téléphone ---------- */
.mb-tourne{display:none}
@media (orientation:portrait){html.cw-tel .mb-tourne{display:flex;position:fixed;inset:0;z-index:2147483600;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:32px;text-align:center;background:radial-gradient(circle at 50% 35%,#4a2f1c,#1d120b 75%);color:#fff7ea;font-family:Nunito,system-ui,sans-serif}
html.cw-tel,html.cw-tel body{overflow:hidden!important}
html.cw-tel body>:not(.mb-tourne){visibility:hidden!important}html.cw-tel dialog::backdrop{background:transparent!important;backdrop-filter:none!important}}
.mb-tourne .mb-app{width:74px;height:128px;border:4px solid #f3c58e;border-radius:16px;position:relative;animation:mbTourne 2.6s ease-in-out infinite}
.mb-tourne .mb-app:after{content:'';position:absolute;left:50%;bottom:7px;width:22px;height:4px;margin-left:-11px;border-radius:4px;background:#f3c58e}
@keyframes mbTourne{0%,20%{transform:rotate(0)}55%,85%{transform:rotate(-90deg)}100%{transform:rotate(0)}}
.mb-tourne h2{margin:0;font:800 26px/1.2 'Playfair Display',Georgia,serif;color:#ffe2b8}
.mb-tourne p{margin:0;font-size:16px;line-height:1.5;max-width:300px;font-weight:600;opacity:.92}
.mb-tourne small{font-size:13.5px;line-height:1.5;max-width:300px;opacity:.7}
@media (prefers-reduced-motion:reduce){.mb-tourne .mb-app{animation:none;transform:rotate(-90deg)}}
/* ---------- Réglages téléphone ---------- */
html.cw-tel .co-tip,html.cw-tel .re-tip,html.cw-tel .cc-tip{display:none!important}
html.cw-tel .co-foot,html.cw-tel .re-foot,html.cw-tel .cc-foot{justify-content:center!important}
html.cw-tel *{-webkit-tap-highlight-color:transparent}
html.cw-tel body{-webkit-text-size-adjust:100%;text-size-adjust:100%}
/* Les messages du chibi : une bande en bas de l'écran, sur toute la largeur */
html.cw-tel :is(.cg-chibi,.dn-chibi,.dph-chibi,.nl-chibi,.pe-chibi,.ph-chibi,.pn-chibi,.pp-chibi,.psn-chibi){left:8px!important;right:8px!important;bottom:max(8px,env(safe-area-inset-bottom))!important;max-width:none!important;width:auto!important;gap:2px!important}
html.cw-tel :is(.cg-chibi,.dn-chibi,.dph-chibi,.nl-chibi,.pe-chibi,.ph-chibi,.pn-chibi,.pp-chibi,.psn-chibi)>img{width:74px!important;height:74px!important;flex:none!important}
html.cw-tel :is(.cg-chibi,.dn-chibi,.dph-chibi,.nl-chibi,.pe-chibi,.ph-chibi,.pn-chibi,.pp-chibi,.psn-chibi)>div{flex:1 1 auto!important;min-width:0!important;max-width:none!important;margin-bottom:24px!important;padding:12px 14px 12px!important;max-height:72dvh;overflow-y:auto;overscroll-behavior:contain}
html.cw-tel :is(.cg-chibi,.dn-chibi,.dph-chibi,.nl-chibi,.pe-chibi,.ph-chibi,.pn-chibi,.pp-chibi,.psn-chibi) p{font-size:15px!important;line-height:1.45!important}
html.cw-tel :is(.cg-chibi,.dn-chibi,.dph-chibi,.nl-chibi,.pe-chibi,.ph-chibi,.pn-chibi,.pp-chibi,.psn-chibi) h3{font-size:18px!important}
html.cw-tel :is(.cg-chibi,.dn-chibi,.dph-chibi,.nl-chibi,.pe-chibi,.ph-chibi,.pn-chibi,.pp-chibi,.psn-chibi) [class*=acts]{flex-wrap:wrap!important;gap:8px!important}
html.cw-tel :is(.cg-chibi,.dn-chibi,.dph-chibi,.nl-chibi,.pe-chibi,.ph-chibi,.pn-chibi,.pp-chibi,.psn-chibi) button{min-height:44px!important;white-space:normal!important}
html.cw-tel .ph-chibi .ph-lettre{max-height:38dvh!important;font-size:16px!important}
@media (orientation:landscape){html.cw-tel :is(.cg-chibi,.dn-chibi,.dph-chibi,.nl-chibi,.pe-chibi,.ph-chibi,.pn-chibi,.pp-chibi,.psn-chibi){right:auto!important;max-width:min(560px,calc(100vw - 16px))!important}html.cw-tel :is(.cg-chibi,.dn-chibi,.dph-chibi,.nl-chibi,.pe-chibi,.ph-chibi,.pn-chibi,.pp-chibi,.psn-chibi)>div{max-height:80dvh}}
/* Accueil (prénom, date…) : tout doit tenir sur un écran couché, sans faire défiler */
html.cw-tel .ac-card{max-height:calc(100dvh - 12px)!important;width:min(660px,94vw)!important;max-width:none!important;padding:14px 22px 16px!important;display:grid!important;grid-template-columns:1fr 1fr;column-gap:14px;align-content:start}
html.cw-tel .ac-card>*{grid-column:1/-1;min-width:0}
html.cw-tel .ac-card>.ac-field{grid-column:auto;margin-bottom:10px!important}
html.cw-tel .ac-card .ac-title{margin-bottom:2px!important;font-size:1.25rem!important}
html.cw-tel .ac-card .ac-sub{margin-bottom:10px!important}
html.cw-tel .ac-card img{max-height:68px!important;width:auto!important;margin-top:0!important;margin-bottom:4px!important}
html.cw-tel .ac-card button{margin-top:6px!important}
/* Fenêtres : jamais plus hautes que l'écran couché (on fait défiler dedans) */
html.cw-tel dialog[open]{max-height:calc(100dvh - 12px)!important;overflow-y:auto;overscroll-behavior:contain}
html.cw-tel .uc-intro-overlay>*{max-height:calc(100dvh - 16px)!important;overflow-y:auto}
/* Carte : des repères de bâtiments assez grands pour le doigt */
html.cw-tel #accueil .land .ld-building-label,html.cw-tel #accueil .land .ld-building-icon{width:34px!important;height:34px!important}
html.cw-tel #accueil .ld-building-icon svg{width:20px!important;height:20px!important}
/* Panneau de Cannelle ouvert : on lui laisse toute la hauteur (le quiz du jour et le mot d'accueil s'effacent) */
html.cw-tel body:has(.ld-care-visible) #mgz-daily-btn,html.cw-tel body:has(.ld-care-visible) #cw-welcome,html.cw-tel body:has(.ld-care-visible) .nl-btn{display:none!important}
html.cw-tel #accueil .ld-world-care{max-height:calc(100% - 86px)!important}
/* Calendrier de Noël : toutes les cases tiennent sur l'écran couché (8 par ligne), et le cadre défile si besoin */
html.cw-tel .nl-cal{width:min(900px,96vw)!important;max-height:calc(100dvh - 16px)!important;overflow-y:auto!important;padding:14px 18px!important}
html.cw-tel .nl-cal h2{font-size:24px!important}
html.cw-tel .nl-cal .nl-sub{margin:4px 0 10px!important;font-size:14px!important}
html.cw-tel .nl-grid{grid-template-columns:repeat(8,1fr)!important;gap:8px!important}
html.cw-tel .nl-day .nl-n{font-size:26px!important}
html.cw-tel .nl-cal .nl-x{width:40px!important;height:40px!important;right:10px!important;top:10px!important}
/* Album : la fiche « fabriquer une carte » en deux colonnes (l'image à gauche), pour tenir sur l'écran couché */
html.cw-tel .alx-craft{align-items:safe center!important;overflow-y:auto!important;padding:8px!important}
html.cw-tel .alx-craft-box{display:grid!important;grid-template-columns:130px 1fr;column-gap:22px;align-content:start;width:min(640px,100%)!important;padding:18px 22px 16px!important;text-align:left}
html.cw-tel .alx-craft-box>:not(.alx-craft-art):not(.alx-craft-x){grid-column:2}
html.cw-tel .alx-craft-art{grid-column:1;grid-row:1 / span 12;margin:0!important;align-self:center}
html.cw-tel .alx-craft-bal{justify-content:flex-start!important}
html.cw-tel .alx-craft-rar{justify-self:start}
html.cw-tel .alx-craft-x{width:40px!important;height:40px!important}
/* Boutique : le panier défile en entier (le bas, avec « Paiement », reste collé en bas de l'écran) */
html.cw-tel .shp-drawer{overflow-y:auto!important}
html.cw-tel .shp-drawer-items{flex:none!important;overflow:visible!important;min-height:auto!important}
html.cw-tel .shp-drawer-head{padding:12px 20px!important}
html.cw-tel .shp-drawer-foot{position:sticky;bottom:0;margin-top:auto;padding:12px 20px 14px!important;z-index:2}
/* Petit mot d'accueil sur la carte : une croix assez grande pour le doigt */
html.cw-tel #cw-welcome button{min-width:40px!important;min-height:40px!important}
/* Jeux à plateau : le bouton retour ne garde que sa flèche, pour ne pas cacher le jeu */
html.cw-tel body.jx-cadre #jeux .games-back-btn{left:8px!important;padding:4px!important}
html.cw-tel body.jx-cadre #jeux .games-back-btn>span:last-child{display:none!important}
html.cw-tel input,html.cw-tel textarea,html.cw-tel select{font-size:max(16px,1em)} /* sinon l'iPhone zoome sur le champ */
`;
  document.head.append(css);

  /* ================= 0. Debout : « tourne ton téléphone » ================= */
  function poserTourne() {
    if (document.querySelector('.mb-tourne') || !document.body) return;
    const d = document.createElement('div'); d.className = 'mb-tourne'; d.setAttribute('role', 'alert');
    d.innerHTML = '<div class="mb-app" aria-hidden="true"></div><h2>Tourne ton téléphone</h2><p>Cannelle World se joue à l’horizontale, pour voir toute la carte.</p><small>L’écran ne tourne pas ? Ouvre le centre de contrôle et désactive le verrouillage de la rotation (le petit cadenas).</small>';
    document.body.append(d);
  }
  if (document.body) poserTourne(); else document.addEventListener('DOMContentLoaded', poserTourne, { once: true });

  /* ================= 1. Grands jeux ================= */
  const SCENES = '.co-stage,.re-stage,.cc-stage', BOUTONS = '.co-full,.re-full,.cc-full';
  let jeu = null; // { scene, plats: [], x, mot }
  const debout = () => innerHeight > innerWidth;
  function cadrer() { if (jeu) jeu.scene.classList.toggle('mb-debout', debout()); }
  function ouvrir(scene) {
    if (!scene || jeu?.scene === scene || !scene.querySelector('iframe')) return false;
    fermer();
    const plats = [];
    for (let p = scene.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.transform !== 'none' || s.filter !== 'none' || s.perspective !== 'none' || (s.backdropFilter && s.backdropFilter !== 'none') || (s.contain && s.contain !== 'none') || /transform|filter/.test(s.willChange) || s.animationName !== 'none') { p.classList.add('mb-plat'); plats.push(p); }
    }
    const x = document.createElement('button'); x.type = 'button'; x.className = 'mb-x'; x.setAttribute('aria-label', 'Revenir au site'); x.textContent = '✕';
    x.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); fermer(); });
    const mot = document.createElement('div'); mot.className = 'mb-mot';
    mot.textContent = debout() ? 'Penche ton téléphone pour jouer ↻' : 'La croix ✕ ramène au site';
    scene.classList.add('mb-jeu'); scene.append(x, mot);
    racine.classList.add('mb-en-jeu');
    jeu = { scene, plats, x, mot };
    cadrer();
    setTimeout(() => mot.classList.add('fini'), 3800); setTimeout(() => mot.remove(), 4600);
    try { scene.querySelector('iframe').focus(); } catch (_) {}
    return true;
  }
  function fermer() {
    if (!jeu) return;
    jeu.scene.classList.remove('mb-jeu', 'mb-debout'); jeu.x.remove(); jeu.mot.remove();
    for (const p of jeu.plats) p.classList.remove('mb-plat');
    racine.classList.remove('mb-en-jeu'); jeu = null;
  }
  addEventListener('resize', cadrer); addEventListener('orientationchange', () => setTimeout(cadrer, 250));
  // Le bouton « Plein écran » devient « Jouer en grand » et ouvre ce mode (le vrai plein écran n'existe pas sur iPhone).
  document.addEventListener('click', e => {
    if (!tel()) return;
    const b = e.target.closest?.(BOUTONS); if (!b) return;
    const scene = b.closest('.game-panel')?.querySelector(SCENES); if (!scene) return;
    e.preventDefault(); e.stopImmediatePropagation(); ouvrir(scene);
  }, true);
  // Dès qu'un grand jeu est lancé sur téléphone, il passe en grand ; s'il est retiré (on change de jeu), on referme.
  const dejaOuverts = new WeakSet();
  function surveiller() {
    if (jeu && (!jeu.scene.isConnected || !jeu.scene.querySelector('iframe') || !jeu.scene.closest('.game-panel.active'))) fermer();
    if (!tel()) { if (jeu) fermer(); return; }
    for (const b of document.querySelectorAll(BOUTONS)) if (!b.dataset.mbTexte) { b.dataset.mbTexte = '1'; for (const n of b.childNodes) if (n.nodeType === 3 && n.textContent.trim()) n.textContent = ' Jouer en grand '; }
    const cadre = document.querySelector('#game-card .game-panel.active ' + SCENES.split(',').map(s => s + ' iframe').join(',#game-card .game-panel.active '));
    if (cadre && !dejaOuverts.has(cadre)) { dejaOuverts.add(cadre); ouvrir(cadre.closest(SCENES)); }
  }
  setInterval(surveiller, 400);

  /* ================= 1 bis. Jeux du plateau (Morpion, Nuggets Blast, Triomino) en grand, couchés ================= */
  // Sur un téléphone couché, ces jeux pensés en colonne étaient réduits de moitié (cases minuscules). Ici, chacun
  // reçoit une mise en page « paysage » : le plateau à gauche, sur toute la hauteur, et le reste à droite.
  // Le jeu occupe tout l'écran (barre du site masquée) ; la flèche en haut à gauche ramène à la salle de jeux.
  const PLATEAUX = { morpion: [900, 420], blast: [900, 420], triomino: [1100, 500] };
  const cssPl = document.createElement('style');
  cssPl.textContent = `
html.mb-plateau,html.mb-plateau body{overflow:hidden!important;overscroll-behavior:none}
html.mb-plateau #site-nav,html.mb-plateau #mgz-daily-btn,html.mb-plateau #cw-fs-card,html.mb-plateau #cw-welcome{display:none!important}
html.mb-plateau body::after{content:'';position:fixed;inset:0;z-index:328;background:#140f0b;pointer-events:none}
html.mb-plateau #game-card{position:fixed!important;z-index:330!important;left:var(--mbx,0px)!important;top:var(--mby,0px)!important;right:auto!important;bottom:auto!important;margin:0!important;width:var(--mbw)!important;height:var(--mbh)!important;max-width:none!important;max-height:none!important;min-height:0!important;box-sizing:border-box!important;padding:12px 16px 12px 64px!important;border-radius:0!important;overflow:hidden!important;transform:none!important}
html.mb-plateau #jeux .games-back-btn{position:fixed!important;z-index:336!important;left:max(8px,env(safe-area-inset-left))!important;top:max(8px,env(safe-area-inset-top))!important;margin:0!important;padding:3px!important;background:transparent!important;box-shadow:none!important}
html.mb-plateau #jeux .games-back-btn>span:last-child{display:none!important}
html.mb-plateau #game-card .game-panel.active{height:100%!important;width:100%!important;margin:0!important;max-width:none!important}
/* ---- Morpion : plateau à gauche, Cannelle et les boutons à droite ---- */
html.mb-pl-morpion #morpion-game-area.active{position:relative!important;height:100%!important;display:grid!important;grid-template-columns:376px 1fr;grid-template-rows:auto auto 1fr auto;column-gap:28px;row-gap:10px;align-items:center;width:100%!important;max-width:none!important;margin:0!important}
html.mb-pl-morpion #morpion-stage{display:contents!important}
html.mb-pl-morpion #morpion-board-wrap{grid-column:1;grid-row:1 / -1;align-self:center;justify-self:center;margin:0!important}
html.mb-pl-morpion #morpion-cannelle-wrap{grid-column:2;grid-row:1;flex-direction:row!important;align-items:center!important;gap:14px!important;margin:0!important;min-height:0!important;height:auto!important}
html.mb-pl-morpion #cannelle-avatar{width:104px!important;height:104px!important;min-width:104px!important;flex:none!important;margin:0!important}
html.mb-pl-morpion #cannelle-avatar img{width:98px!important;height:98px!important}
html.mb-pl-morpion #cannelle-says{flex:1 1 auto!important;margin:0!important;max-width:none!important;font-size:17px!important}
html.mb-pl-morpion #morpion-stage .cw-player-label{grid-column:2;grid-row:2;justify-content:flex-start!important;margin:0!important}
html.mb-pl-morpion #morpion-game-msg{grid-column:2;grid-row:3;align-self:end;text-align:left!important;font-size:19px!important;margin:0!important}
html.mb-pl-morpion #reset-btn{grid-column:2;grid-row:4;justify-self:start;margin:0!important;min-height:48px;font-size:17px!important}
html.mb-pl-morpion #morpion-first-overlay{position:absolute!important;inset:0!important;width:auto!important;height:auto!important}
html.mb-pl-morpion #morpion-start-screen{height:100%!important;overflow:auto!important}
/* ---- Nuggets Blast : plateau à gauche, score et pièces à droite ---- */
html.mb-pl-blast #panel-blast.active{display:grid!important;grid-template-columns:384px 1fr;grid-auto-rows:auto;column-gap:26px;row-gap:0;align-content:center;align-items:center;text-align:center}
html.mb-pl-blast #panel-blast>.board-mat{grid-column:1;grid-row:1 / span 20;align-self:center;justify-self:center;margin:0!important}
html.mb-pl-blast #panel-blast>:not(.board-mat){grid-column:2;margin-top:0!important;margin-bottom:10px!important}
html.mb-pl-blast #panel-blast>h1{margin:0!important}
html.mb-pl-blast #panel-blast>.game-sub{font-size:15px!important;margin:0!important}
html.mb-pl-blast #panel-blast>.piece-tray{min-height:118px!important;justify-content:space-around!important}
html.mb-pl-blast #panel-blast>#blast-reset-btn{justify-self:center;min-height:46px}
/* ---- Triomino : tapis à gauche, joueurs, chevalet et pioche à droite ---- */
html.mb-pl-triomino #panel-triomino.active{display:grid!important;grid-template-columns:1fr 410px;grid-template-rows:auto auto minmax(0,1fr) auto;column-gap:22px;row-gap:10px}
html.mb-pl-triomino #panel-triomino>.tmo-board{grid-column:1;grid-row:1 / 4;height:auto!important;min-height:0!important;margin:10px 10px 0!important}
html.mb-pl-triomino #panel-triomino>.tmo-status{grid-column:1;grid-row:4;margin:4px 0 0!important;min-height:0!important}
html.mb-pl-triomino #panel-triomino>.tmo-top{grid-column:2;grid-row:1;grid-template-columns:1fr 1fr!important;gap:8px!important;margin:0!important}
html.mb-pl-triomino #panel-triomino .tmo-title{display:none!important}
html.mb-pl-triomino #panel-triomino .tmo-player{padding:8px 10px!important;gap:8px!important;min-width:0!important}
html.mb-pl-triomino #panel-triomino .tmo-pinfo{min-width:0!important;flex:1 1 auto!important}
html.mb-pl-triomino #panel-triomino .tmo-pname{white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important}
html.mb-pl-triomino #panel-triomino .tmo-psub{white-space:nowrap!important}
html.mb-pl-triomino #panel-triomino .tmo-long{display:none!important}
html.mb-pl-triomino #panel-triomino>.tmo-levels{grid-column:2;grid-row:2;flex-wrap:nowrap!important;gap:6px!important;margin:0!important}
html.mb-pl-triomino #panel-triomino .tmo-lvl{flex:1 1 0!important;min-width:0!important;padding:6px 4px!important}
html.mb-pl-triomino #panel-triomino>.tmo-opp-rack{display:none!important}
html.mb-pl-triomino #panel-triomino>.tmo-bottom{grid-column:2;grid-row:3;min-height:0!important;grid-template-columns:1fr 92px!important;gap:10px!important}
html.mb-pl-triomino #panel-triomino .tmo-rack{min-height:0!important;overflow-y:auto!important;overflow-x:hidden!important;align-content:flex-start!important;padding:22px 8px 26px!important;gap:10px 4px!important}
html.mb-pl-triomino #panel-triomino .tmo-rtile{width:80px!important;height:71px!important}
html.mb-pl-triomino #panel-triomino .tmo-rack-label{top:4px!important}
html.mb-pl-triomino #panel-triomino .tmo-deck{min-width:0!important;width:auto!important}
html.mb-pl-triomino #panel-triomino>.tmo-actions{grid-column:2;grid-row:4;margin:0!important}
`;
  document.head.appendChild(cssPl);
  let plateau = null; // { nom, plats: [] }
  function placerPlateau() {
    if (!plateau) return;
    const [w, h] = PLATEAUX[plateau.nom], W = innerWidth, H = innerHeight;
    const z = Math.min(W / w, H / h);
    const st = racine.style;
    st.setProperty('--mbw', w + 'px'); st.setProperty('--mbh', h + 'px'); st.setProperty('--mbz', z.toFixed(4));
    // centrer (selon les navigateurs, left/top d'un élément zoomé sont comptés avant ou après le zoom : on vérifie)
    const cx = (W - w * z) / 2, cy = (H - h * z) / 2;
    st.setProperty('--mbx', (cx / z) + 'px'); st.setProperty('--mby', (cy / z) + 'px');
    const c = document.getElementById('game-card'); if (!c) return;
    if (c.style.zoom !== z.toFixed(4)) c.style.zoom = z.toFixed(4); // en ligne : les jeux lisent ce zoom pour viser les cases
    const r = c.getBoundingClientRect();
    if (Math.abs(r.left - cx) > 3 || Math.abs(r.top - cy) > 3) { st.setProperty('--mbx', cx + 'px'); st.setProperty('--mby', cy + 'px'); }
  }
  function sortirPlateau() {
    if (!plateau) return;
    racine.classList.remove('mb-plateau', 'mb-pl-' + plateau.nom);
    const c = document.getElementById('game-card'); if (c) c.style.zoom = '';
    for (const p of plateau.plats) p.classList.remove('mb-plat');
    plateau = null;
    try { window.jxCadrerJeu?.(); } catch (_) {}
  }
  function suivrePlateau() {
    const p = document.querySelector('#game-card .game-panel.active');
    const nom = p && /^panel-(morpion|blast|triomino)$/.test(p.id) ? p.id.slice(6) : null;
    const ok = nom && tel() && !debout() && document.getElementById('jeux')?.classList.contains('active') && document.getElementById('game-card')?.style.display !== 'none';
    if (!ok) { sortirPlateau(); return; }
    if (plateau?.nom !== nom) {
      sortirPlateau();
      const plats = [];
      for (let e = document.getElementById('game-card').parentElement; e && e !== document.body; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.transform !== 'none' || s.filter !== 'none' || s.perspective !== 'none' || (s.backdropFilter && s.backdropFilter !== 'none') || (s.contain && s.contain !== 'none') || /transform|filter/.test(s.willChange)) { e.classList.add('mb-plat'); plats.push(e); }
      }
      plateau = { nom, plats };
      racine.classList.add('mb-plateau', 'mb-pl-' + nom);
    }
    placerPlateau();
  }
  setInterval(suivrePlateau, 250);
  // Nuggets Blast ne connaît que la souris : sur téléphone, le doigt est traduit en souris (glisser une pièce sur le plateau).
  let doigtBlast = null;
  const souris = (type, cible, t) => cible.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window, clientX: t.clientX, clientY: t.clientY, screenX: t.screenX, screenY: t.screenY, button: 0, buttons: type === 'mouseup' || type === 'click' ? 0 : 1 }));
  document.addEventListener('touchstart', e => {
    if (!tel() || doigtBlast || e.touches.length !== 1) return;
    if (!e.target.closest?.('#panel-blast') || e.target.closest('button,a,input,select,textarea,label')) return;
    const t = e.touches[0]; e.preventDefault();
    doigtBlast = { id: t.identifier, el: e.target, x: t.clientX, y: t.clientY, bouge: false };
    souris('mousedown', e.target, t);
  }, { capture: true, passive: false });
  document.addEventListener('touchmove', e => {
    if (!doigtBlast) return;
    const t = [...e.changedTouches].find(x => x.identifier === doigtBlast.id); if (!t) return;
    e.preventDefault();
    if (Math.hypot(t.clientX - doigtBlast.x, t.clientY - doigtBlast.y) > 6) doigtBlast.bouge = true;
    souris('mousemove', document.elementFromPoint(t.clientX, t.clientY) || document.body, t);
  }, { capture: true, passive: false });
  const finBlast = e => {
    if (!doigtBlast) return;
    const t = [...e.changedTouches].find(x => x.identifier === doigtBlast.id); if (!t) return;
    e.preventDefault();
    souris('mouseup', document.elementFromPoint(t.clientX, t.clientY) || document.body, t);
    if (!doigtBlast.bouge && e.type === 'touchend' && doigtBlast.el.isConnected) souris('click', doigtBlast.el, t);
    doigtBlast = null;
  };
  document.addEventListener('touchend', finBlast, { capture: true, passive: false });
  document.addEventListener('touchcancel', finBlast, { capture: true, passive: false });
  addEventListener('resize', () => setTimeout(suivrePlateau, 60));

  /* ================= 2. Carte : zoom au doigt, vue de départ plus proche ================= */
  // Vue de départ : la carte remplit la largeur de l'écran (on glisse pour voir le haut et le bas).
  // Deux doigts : zoom jusqu'à 4 fois la vue d'ensemble, centré entre les doigts, et on peut glisser en même temps.
  const ZOOM_MAX = 4, ZOOM_DEPART_MAX = 1.45;
  const cartesLiees = new WeakSet();
  function lierCarte(R) {
    if (cartesLiees.has(R)) return; cartesLiees.add(R);
    const cv = R.canvas;
    cv.style.touchAction = 'none';
    R.zoomLimit = ZOOM_MAX;
    const barre = () => { try { const n = document.getElementById('site-nav'); const b = n ? n.getBoundingClientRect().bottom - cv.getBoundingClientRect().top : 0; return b > 0 && b < R.h * .4 ? b : 0; } catch (_) { return 0; } };
    const base = () => { const s = R.getScene(); return Math.min(R.w / s.width, (R.h - barre()) / s.height); };
    const recadrer = () => { try { R.onFocusChange?.(); } catch (_) {} };
    R.zoomAt = (f, x = R.w / 2, y = R.h / 2) => {
      if (!R.w || !R.h || !Number.isFinite(f) || f <= 0) return;
      const c = R.camera, old = c.zoom, z = base();
      c.zoom = Math.max(z, Math.min(z * ZOOM_MAX, old * f));
      c.x = x - (x - c.x) * c.zoom / old; c.y = y - (y - c.y) * c.zoom / old;
      R.focusGoal = null; recadrer();
    };
    const depart = () => {
      if (!tel() || !R.w || !R.h) return;
      const s = R.getScene(), z = base(), b = barre();
      const f = Math.min(ZOOM_DEPART_MAX, (R.w / s.width) / z);
      if (f > 1.02) R.zoomAt(f, R.w / 2, b + (R.h - b) / 2);
    };
    const tailleOrig = R.resize.bind(R);
    R.resize = () => { tailleOrig(); depart(); };
    depart();
    // Pincer avec deux doigts
    const doigts = new Map(); let pince = null, bloque = false;
    const mesure = () => { const [a, b] = [...doigts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') return;
      doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (doigts.size === 2) { pince = mesure(); bloque = true; e.stopImmediatePropagation(); }
    }, true);
    cv.addEventListener('pointermove', e => {
      if (!doigts.has(e.pointerId)) return;
      doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!bloque) return;
      e.stopImmediatePropagation();
      if (pince && doigts.size === 2) {
        const n = mesure(), box = cv.getBoundingClientRect();
        R.zoomAt(n.d / Math.max(1, pince.d), n.x - box.left, n.y - box.top);
        R.camera.x += n.x - pince.x; R.camera.y += n.y - pince.y; recadrer();
        pince = n;
      }
    }, true);
    const fin = e => {
      if (!doigts.has(e.pointerId)) return;
      doigts.delete(e.pointerId); if (doigts.size < 2) pince = null;
      if (bloque) { e.stopImmediatePropagation(); if (!doigts.size) bloque = false; }
    };
    cv.addEventListener('pointerup', fin, true); cv.addEventListener('pointercancel', fin, true);
  }
  setInterval(() => {
    try {
      if (!tel()) return;
      const R = window.CannelleLand?.getRenderer?.(); if (!R || !R.w || !R.h || !R.canvas?.classList.contains('ld-map')) return;
      if (!R.getScene()?.width) return;
      lierCarte(R);
    } catch (_) {}
  }, 700);

  /* ================= 3. Textes : la souris devient le doigt ================= */
  const MOTS = [
    [/Quand tu passes la souris sur la scène, un contour apparaît autour des éléments à trouver\./g, 'Touche la scène pour chercher : chaque élément à trouver réagit sous ton doigt.'],
    [/Un contour blanc signale un objet simple : clique dessus pour découvrir son histoire\./g, 'Touche un objet pour découvrir son histoire.'],
    [/Pose la souris sur lui, garde le bouton enfoncé et bouge doucement/g, 'Pose ton doigt sur lui, garde-le appuyé et bouge doucement'],
    [/fais un geste vif avec la souris et relâche pendant que tu bouges/g, 'fais un geste vif avec ton doigt et relâche pendant que tu bouges'],
    [/La molette zoome \(jusqu’à deux fois plus près\), tu glisses pour explorer, et la touche Échap te ramène à la vue d’ensemble\./g, 'Écarte deux doigts pour zoomer, glisse pour explorer, et pince pour revenir à la vue d’ensemble.'],
    [/Dans les grands jeux, un bouton « Plein écran » se trouve sous le jeu\./g, 'Les grands jeux s’ouvrent en grand : penche ton téléphone pour jouer, et touche la croix pour revenir au site.'],
    [/Clique là où tu veux lancer la balle · Échap pour annuler/g, 'Touche là où tu veux lancer la balle'],
    [/ · Échap pour annuler\.?/g, ''],
    [/Signe ici avec la souris \(ou le doigt\)/g, 'Signe ici avec ton doigt'],
    [/Déplace la souris \(ou glisse le doigt\) dans la zone\./g, 'Glisse ton doigt dans la zone.'],
    [/Molette : zoom de ×1 à ×2\. Glisse pour explorer, Échap pour voir toute la carte\./g, 'Écarte deux doigts pour zoomer, glisse pour explorer.'],
    [/\(ou la barre Espace\)/g, ''], [/ ou la barre Espace/g, ''], [/ ou appuie sur Espace/g, ''],
    // Clics → toucher (phrases du site, des jeux et de l'aide)
    [/Survole un bâtiment pour le découvrir, clique pour y entrer\./g, 'Touche un bâtiment pour y entrer.'],
    [/quand je clique sur lui/g, 'quand je le touche'],
    [/Double-clique sur /g, 'Touche deux fois '],
    [/\b([Mm]aintiens|[Gg]arde) le clic( enfoncé)?/g, '$1 le doigt appuyé'],
    [/Trop de clics d’affilée/g, 'Trop de tapes d’affilée'],
    [/\bClique dessus\b/g, 'Appuie dessus'], [/\bclique dessus\b/g, 'appuie dessus'],
    [/\bClique sur /g, 'Touche '], [/\bclique sur /g, 'touche '],
    [/\bClique (là|l’endroit|l'endroit|pour|encore|ici)\b/g, 'Touche $1'], [/\bclique (là|l’endroit|l'endroit|pour|encore|ici)\b/g, 'touche $1'],
    [/ et clique\)/g, ' et touche)'],
    [/\ben cliquant\b/g, 'en touchant'],
    [/il suffit de cliquer dessus pour y entrer/g, 'il suffit de le toucher pour y entrer'],
    [/\bcliquer dessus\b/g, 'appuyer dessus'], [/\bcliquer sur /g, 'toucher ']
  ];
  const cle = /souris|molette|Échap|Espace|Plein écran|[Cc]liqu|[Cc]lic|[Ss]urvol/;
  function reecrire(n) {
    if (n.nodeType === 3) { const t = n.nodeValue; if (t && t.length > 8 && cle.test(t)) { let u = t; for (const [a, b] of MOTS) u = u.replace(a, b); if (u !== t) n.nodeValue = u; } return; }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|INPUT|IFRAME|CANVAS|SVG)$/i.test(n.tagName)) return;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let x; const l = []; while ((x = w.nextNode())) l.push(x); l.forEach(reecrire);
  }
  function lancerTextes() {
    if (!tel() || !document.body) return;
    reecrire(document.body);
    new MutationObserver(ms => { if (!tel()) return; for (const m of ms) { if (m.type === 'characterData') reecrire(m.target); else for (const n of m.addedNodes) reecrire(n); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lancerTextes, { once: true }); else lancerTextes();

  /* ---------- Textes « clic / Échap » à l'intérieur des grands jeux (même site : on peut y écrire) ---------- */
  const MOTS_JEUX = [
    [/Clique sur le sol pour marcher et sur un habitant pour parler\. Sur téléphone, utilise le joystick et le bouton d’action\./g, 'Utilise le joystick (ou touche le sol) pour marcher, et le bouton d’action pour parler aux habitants.'],
    [/ \(bouton Flair, touche F ou clic droit\)/g, ' (bouton Flair)'],
    [/\(Espace, touche B, ou un clic sur Cannelle\)/g, '(touche Cannelle)'],
    [/\(clic ou Espace pour passer\)/g, '(touche pour passer)'],
    [/, ou utilise les flèches du clavier\)/g, ')'],
    [/ ou un clic à côté pour revenir/g, 'Touche à côté pour revenir'],
    [/\bclique dessus\b/g, 'appuie dessus'], [/\bClique dessus\b/g, 'Appuie dessus'],
    [/\bclique pour le toucher\b/g, 'appuie pour le toucher'],
    [/\bClique (sur|un|une|le|la|les|là)\b/g, 'Touche $1'], [/\bclique (sur|un|une|le|la|les|là)\b/g, 'touche $1'],
    [/\bTouche sur /g, 'Touche '], [/\btouche sur /g, 'touche ']
  ];
  const CLE_JEUX = /[Cc]li(c|qu)|Échap|Espace|clavier/;
  function reecrireJeu(doc, n) {
    if (n.nodeType === 3) {
      const t = n.nodeValue; if (!t) return;
      if (t.trim() === 'Échap' && /clic à côté|à côté pour revenir/.test(n.parentNode?.parentNode?.textContent || '')) { n.nodeValue = ''; return; }
      if (!CLE_JEUX.test(t)) return;
      let u = t; for (const [a, b] of MOTS_JEUX) u = u.replace(a, b); if (u !== t) n.nodeValue = u; return;
    }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|INPUT|CANVAS)$/i.test(n.tagName)) return;
    const w = doc.createTreeWalker(n, NodeFilter.SHOW_TEXT); let x; const l = []; while ((x = w.nextNode())) l.push(x); l.forEach(y => reecrireJeu(doc, y));
  }
  const cadresVus = new WeakSet();
  function surveillerCadres() {
    if (!tel()) return;
    for (const f of document.querySelectorAll('#game-card iframe')) {
      let doc; try { doc = f.contentDocument; } catch (_) { continue; }
      if (!doc || !doc.body || cadresVus.has(doc)) continue;
      cadresVus.add(doc);
      // Royaume des Énigmes : « Comment jouer » s'ouvrait sous l'écran-titre
      if (/royaume/i.test(f.src)) { const st = doc.createElement('style'); st.textContent = '.roy-panel{z-index:56}'; doc.head.appendChild(st); }
      reecrireJeu(doc, doc.body);
      new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') reecrireJeu(doc, m.target); else for (const n of m.addedNodes) reecrireJeu(doc, n); } })
        .observe(doc.body, { childList: true, subtree: true, characterData: true });
    }
  }
  setInterval(surveillerCadres, 800);

  /* ---------- Le cadre ne glisse jamais sur le côté (le zoom à deux doigts reste permis) ---------- */
  setInterval(() => {
    if (!tel()) return;
    for (const f of document.querySelectorAll('iframe')) {
      let d; try { d = f.contentDocument; } catch (_) { continue; }
      if (d && d.documentElement && !d.documentElement.dataset.mbCadre) { d.documentElement.dataset.mbCadre = '1'; try { d.documentElement.style.overscrollBehavior = 'none'; } catch (_) {} }
    }
  }, 900);

  /* ---------- Ouvert dans Safari (et pas depuis l'icône) : rappeler comment avoir l'écran sans barres ---------- */
  setTimeout(() => {
    try {
      if (!tel() || navigator.standalone !== false || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) return;
      if (sessionStorage.getItem('cwAstuceIcone')) return; sessionStorage.setItem('cwAstuceIcone', '1');
      const d = document.createElement('div');
      d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000;max-width:min(620px,92vw);background:#2a1d17;color:#fff7ec;font:600 15px/1.4 system-ui,sans-serif;padding:12px 44px 12px 16px;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.35)';
      d.innerHTML = 'Pour jouer sans les barres de Safari : touche <b>Partager</b>, puis <b>« Sur l’écran d’accueil »</b>, et ouvre Cannelle World depuis son icône.<button aria-label="Fermer" style="position:absolute;right:6px;top:50%;transform:translateY(-50%);width:36px;height:36px;border:0;background:none;color:#fff7ec;font-size:20px">×</button>';
      d.querySelector('button').onclick = () => d.remove();
      document.body.appendChild(d); setTimeout(() => d.remove(), 12000);
    } catch (_) {}
  }, 4000);

  /* ---------- Diagnostic d'affichage (pour Louis) : toucher l'écran avec trois doigts en même temps ---------- */
  document.addEventListener('touchstart', e => {
    if (!tel() || !e.touches || e.touches.length !== 3) return;
    const vv = window.visualViewport || {}, m = document.getElementById('cw-viewport');
    let d = document.getElementById('mb-diag');
    if (d) { d.remove(); return; }
    d = document.createElement('div'); d.id = 'mb-diag';
    d.style.cssText = 'position:fixed;left:8px;top:8px;z-index:2147483647;background:rgba(0,0,0,.85);color:#fff;font:13px/1.45 ui-monospace,monospace;padding:10px 12px;border-radius:10px;max-width:90vw;white-space:pre-wrap';
    d.textContent = ['écran ' + screen.width + '×' + screen.height + ' orientation ' + (window.orientation ?? '?'),
      'fenêtre ' + innerWidth + '×' + innerHeight, 'visible ' + Math.round(vv.width) + '×' + Math.round(vv.height) + ' échelle ' + (vv.scale || 0).toFixed(3),
      'page ' + document.documentElement.clientWidth + ' (défile ' + document.scrollingElement.scrollWidth + '×' + document.scrollingElement.scrollHeight + ')',
      'appli icône : ' + (navigator.standalone ? 'oui' : 'non'), (m && m.content) || '', '(trois doigts pour fermer)'].join('\n');
    document.body.appendChild(d);
  }, { passive: true });

  window.CannelleMobile = { get actif() { return tel(); }, jeu: { ouvrir: () => ouvrir(document.querySelector('#game-card .game-panel.active')?.querySelector(SCENES)), fermer, get ouvert() { return !!jeu; } } };
})();
