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
.mb-mot{position:absolute;z-index:5;left:50%;bottom:14px;transform:translateX(-50%);padding:9px 16px;border-radius:999px;background:rgba(20,14,10,.82);color:#fff;font:700 14px Nunito,system-ui,sans-serif;white-space:nowrap;pointer-events:none;transition:opacity .6s}
.mb-mot.fini{opacity:0}
html.mb-en-jeu,html.mb-en-jeu body{overflow:hidden!important;overscroll-behavior:none}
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
html.cw-tel body:has(.ld-care-visible) #mgz-daily-btn,html.cw-tel body:has(.ld-care-visible) #cw-welcome{display:none!important}
html.cw-tel #accueil .ld-world-care{max-height:calc(100% - 86px)!important}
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
    mot.textContent = debout() ? 'Penche ton téléphone pour jouer ↻' : 'La croix en haut à gauche ramène au site';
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
    [/\(ou la barre Espace\)/g, ''], [/ ou la barre Espace/g, ''], [/ ou appuie sur Espace/g, '']
  ];
  const cle = /souris|molette|Échap|Espace|Plein écran/;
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

  window.CannelleMobile = { get actif() { return tel(); }, jeu: { ouvrir: () => ouvrir(document.querySelector('#game-card .game-panel.active')?.querySelector(SCENES)), fermer, get ouvert() { return !!jeu; } } };
})();
