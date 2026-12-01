/* ============================================================
   CANNELLE WORLD — MINI-JEU « COUP DE CŒUR À CLAIRVAL »
   Fichier 100% autonome : ajoute la tuile du jeu dans la Salle de
   jeux (onglet Mini-jeux) et son panneau de jeu.

   Le jeu lui-même n'est PAS modifié : c'est exactement le dossier
   jeux/coup-de-coeur-clairval/ (index.html + images/), affiché dans
   un cadre. Il marche donc aussi tout seul en ouvrant son
   index.html, et il garde sa propre sauvegarde.

   - Le jeu ne se charge qu'au premier clic sur « Jouer ».
   - La caméra est autorisée pour le jeu (portrait de l'héroïne).
   - Bouton « Plein écran » sous le jeu.
   - Quand on revient à la Salle de jeux, le jeu est fermé ; il
     reprend à sa dernière sauvegarde au prochain « Jouer ».

   METTRE À JOUR LE JEU : remplace le contenu du dossier
   jeux/coup-de-coeur-clairval/ par ta nouvelle version (même
   structure : index.html + images/). Rien d'autre à toucher.

   À charger AVANT jeux.js dans index.html.
   ============================================================ */

(function () {
  'use strict';

  const CC_KEY = 'coup-de-coeur-clairval';
  const CC_SRC = 'jeux/coup-de-coeur-clairval/index.html';
  // Le jeu s'appelle désormais « Amour Sucré 2 » (ex-Coup de Cœur à Clairval).
  // C'est LE jeu promis par la pétition « Une deuxième saga pour Amour Sucré » :
  // sa tuile reste invisible tant que cette pétition n'est pas terminée.
  const CC_PETITION = 'amour-sucre-saison-2';
  const CC_SEEN_KEY = 'cannelleAmourSucre2TileSeen';
  const CC_ICON = 'images/jeux/amour-sucre-2.webp';
  const CC_INFO = {
    name: 'Amour Sucré 2',
    tag: 'La suite · Romance',
    rule: 'Ta nouvelle vie au lycée de Clairval : choisis, rencontre, tombe amoureuse.',
    vs: 'Histoire interactive',
    color: '#D9558A',
    color2: '#7A2450'
  };

  const ccSwitch = document.querySelector('#jeux .game-switch');
  const ccCard = document.getElementById('game-card');
  if (!ccSwitch || !ccCard || document.getElementById('panel-' + CC_KEY)) return;

  /* ---------- CSS ---------- */

  const ccStyle = document.createElement('style');
  ccStyle.textContent = `
/* La carte des jeux s'élargit uniquement quand ce jeu est ouvert */
#game-card:has(#panel-${CC_KEY}.active) { max-width: min(1280px, 96vw); width: min(1280px, 96vw); padding: 22px 24px 18px; }
#panel-${CC_KEY} { padding: 0; }
#panel-${CC_KEY} .cc-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  margin: 0 0 12px; flex-wrap: wrap; text-align: left;
}
#panel-${CC_KEY} .cc-title { font-family: 'Playfair Display', Georgia, serif; font-size: 1.35rem; font-weight: 700; color: #3A2A1E; margin: 0; }
#panel-${CC_KEY} .cc-sub { font-size: .82rem; color: #8B6B4A; margin: 2px 0 0; }
#panel-${CC_KEY} .cc-full {
  display: inline-flex; align-items: center; gap: 8px; border: 0; cursor: pointer;
  padding: 10px 16px; border-radius: 999px; font: 800 .85rem Nunito, system-ui, sans-serif;
  color: #fff; background: linear-gradient(135deg, ${CC_INFO.color}, ${CC_INFO.color2});
  box-shadow: 0 8px 20px rgba(122,36,80,.30); transition: transform .15s ease;
}
#panel-${CC_KEY} .cc-full:hover { transform: translateY(-2px); }
#panel-${CC_KEY} .cc-full svg { width: 16px; height: 16px; }
#panel-${CC_KEY} .cc-stage {
  position: relative; width: 100%; height: max(560px, calc(100vh - 150px));
  margin: 0 auto; border-radius: 18px; overflow: hidden; background: #2a1426;
  box-shadow: 0 20px 44px rgba(40,10,30,.35);
}
#panel-${CC_KEY} .cc-stage iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; display: block; background: #2a1426; }
#panel-${CC_KEY} .cc-load {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
  color: #F3E2C4; font: 700 .95rem Nunito, system-ui, sans-serif; background: #fdeef3 center / min(62%, 640px) auto no-repeat;
  transition: opacity .4s ease;
}
#panel-${CC_KEY} .cc-load::before { content: ''; position: absolute; inset: 0; background: rgba(42,20,38,.5); }
/* Le logo est large et sombre : sur la tuile, il lui faut un fond clair et toute la largeur. */
#jeux [data-game="${CC_KEY}"] .game-switch-icon { background: radial-gradient(circle at 50% 40%, #ffffff 0%, #ffeef3 45%, #f6bfd2 100%); }
#jeux [data-game="${CC_KEY}"] .game-switch-icon img { max-width: 92%; filter: drop-shadow(0 10px 16px rgba(120,20,60,.22)); }
#panel-${CC_KEY} .cc-load > * { position: relative; }
#panel-${CC_KEY} .cc-spin { width: 34px; height: 34px; border-radius: 50%; border: 3px solid rgba(243,226,196,.25); border-top-color: #F3E2C4; animation: ccSpin .9s linear infinite; }
#panel-${CC_KEY} .cc-load.done { opacity: 0; pointer-events: none; }
@keyframes ccSpin { to { transform: rotate(360deg); } }
/* bouton en bas à gauche : les boutons fixes du site occupent les coins droits */
#panel-${CC_KEY} .cc-foot { display: flex; align-items: center; justify-content: flex-start; gap: 14px; margin-top: 12px; flex-wrap: wrap; }
#panel-${CC_KEY} .cc-foot .cc-full { order: -1; }
#panel-${CC_KEY} .cc-tip { font-size: .78rem; color: #8B6B4A; margin: 0 2px; text-align: left; }
@media (prefers-reduced-motion: reduce) { #panel-${CC_KEY} .cc-spin { animation: none; } }
`;
  document.head.appendChild(ccStyle);

  /* ---------- Tuile ---------- */

  const ccTile = document.createElement('button');
  ccTile.type = 'button';
  ccTile.className = 'game-switch-btn';
  ccTile.dataset.game = CC_KEY;
  ccTile.dataset.jxName = CC_INFO.name;
  ccTile.dataset.jxTag = CC_INFO.tag;
  ccTile.dataset.jxColor = CC_INFO.color;
  ccTile.dataset.jxColor2 = CC_INFO.color2;
  ccTile.dataset.jxVs = CC_INFO.vs;
  ccTile.innerHTML = `
    <span class="game-switch-icon"><img src="${CC_ICON}" alt="${CC_INFO.name}"></span>
    <span class="game-switch-rule">${CC_INFO.rule}</span>`;
  ccTile.style.display = 'none';
  // Plus d'ancienne tuile « en développement » : un seul Amour Sucré 2, celui-ci.
  ccSwitch.querySelectorAll('[data-game="amour-sucre-2"]').forEach(el => el.remove());
  ccSwitch.appendChild(ccTile);

  /* ---------- Apparition quand la pétition est terminée ---------- */
  const ccAppearCss = document.createElement('style');
  ccAppearCss.textContent = `.game-switch-btn.cc-appear{animation:ccAppear .9s cubic-bezier(.2,.9,.25,1.2)}
@keyframes ccAppear{0%{opacity:0;transform:translateY(18px) scale(.92)}100%{opacity:1;transform:none}}
.game-switch-btn .cc-new{position:absolute;top:14px;left:14px;z-index:4;font:800 .7rem Nunito,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#FFFDF9;background:#C97B3D;padding:4px 10px;border-radius:999px;box-shadow:0 4px 10px rgba(139,90,43,.25)}`;
  document.head.appendChild(ccAppearCss);
  function ccPetitionDone() {
    try { return typeof window.cannelleIsPetitionComplete === 'function' && window.cannelleIsPetitionComplete(CC_PETITION) === true; } catch (e) { return false; }
  }
  function ccRefresh() {
    const done = ccPetitionDone(), shown = ccTile.style.display !== 'none';
    if (done === shown) return;
    if (!done) { ccTile.style.display = 'none'; if (ccPanel.classList.contains('active') && typeof showGameSelector === 'function') showGameSelector(); return; }
    ccTile.style.display = '';
    let seen = false;
    try { seen = localStorage.getItem(CC_SEEN_KEY) === '1'; } catch (e) { /* silencieux */ }
    if (!seen) {
      ccTile.classList.add('cc-appear');
      if (!ccTile.querySelector('.cc-new')) ccTile.insertAdjacentHTML('afterbegin', '<span class="cc-new">Nouveau</span>');
      try { localStorage.setItem(CC_SEEN_KEY, '1'); } catch (e) { /* silencieux */ }
    }
  }
  // petition.js est chargé après ce fichier : premier contrôle quand toute la page est prête.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ccRefresh); else setTimeout(ccRefresh, 0);
  window.addEventListener('load', ccRefresh);
  setInterval(ccRefresh, 10000);
  document.querySelectorAll('[data-target="jeux"]').forEach(el => el.addEventListener('click', () => setTimeout(ccRefresh, 0)));

  /* ---------- Panneau ---------- */

  const ccPanel = document.createElement('div');
  ccPanel.className = 'game-panel';
  ccPanel.id = 'panel-' + CC_KEY;
  ccPanel.innerHTML = `
    <div class="cc-bar">
      <div><p class="cc-title">${CC_INFO.name}</p><p class="cc-sub">Une histoire dont tu es l’héroïne · ta progression est sauvegardée par le jeu.</p></div>
    </div>
    <div class="cc-stage">
      <div class="cc-load" style="background-image:url('${CC_ICON}')"><span class="cc-spin"></span><span>Arrivée au lycée…</span></div>
    </div>
    <div class="cc-foot"><p class="cc-tip">En plein écran, glisse la souris tout en haut pour en sortir.</p>
      <button class="cc-full" type="button" aria-label="Jouer en plein écran">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>
        Plein écran
      </button>
    </div>`;
  ccCard.appendChild(ccPanel);

  const ccStage = ccPanel.querySelector('.cc-stage');
  const ccLoad = ccPanel.querySelector('.cc-load');
  let ccFrame = null;

  function ccOpenFrame() {
    if (ccFrame) return;
    ccLoad.classList.remove('done');
    ccFrame = document.createElement('iframe');
    ccFrame.title = CC_INFO.name;
    ccFrame.setAttribute('allow', 'fullscreen; autoplay; camera');
    ccFrame.setAttribute('allowfullscreen', '');
    ccFrame.addEventListener('load', () => {
      ccLoad.classList.add('done');
      try { ccFrame.focus(); } catch (e) { /* silencieux */ }
    });
    ccFrame.src = CC_SRC;
    ccStage.insertBefore(ccFrame, ccLoad);
  }

  function ccCloseFrame() {
    if (!ccFrame) return;
    try { ccFrame.src = 'about:blank'; } catch (e) { /* silencieux */ }
    ccFrame.remove();
    ccFrame = null;
    ccLoad.classList.remove('done');
  }

  ccTile.addEventListener('click', () => {
    if (typeof openGame !== 'function' || !ccPetitionDone()) return;
    openGame(CC_KEY);
    ccOpenFrame();
  });

  ccStage.addEventListener('pointerdown', () => { try { ccFrame && ccFrame.focus(); } catch (e) { /* silencieux */ } });

  ccPanel.querySelector('.cc-full').addEventListener('click', () => {
    const el = ccStage;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) { try { req.call(el); } catch (e) { /* silencieux */ } }
    setTimeout(() => { try { ccFrame && ccFrame.focus(); } catch (e) { /* silencieux */ } }, 300);
  });

  // Le panneau perd la classe « active » quand on revient à la Salle de jeux ou qu'on change d'onglet :
  // on ferme alors le jeu pour arrêter sa musique et libérer la mémoire (et on le rouvre si on revient dessus).
  const ccWatch = new MutationObserver(() => {
    const visible = ccPanel.classList.contains('active') && document.getElementById('jeux')?.classList.contains('active');
    if (visible) ccOpenFrame(); else ccCloseFrame();
  });
  ccWatch.observe(ccPanel, { attributes: true, attributeFilter: ['class'] });
  const ccJeux = document.getElementById('jeux');
  if (ccJeux) ccWatch.observe(ccJeux, { attributes: true, attributeFilter: ['class'] });
})();
