/* ============================================================
   CANNELLE WORLD — MINI-JEU « LE ROYAUME DES ÉNIGMES »
   Fichier 100% autonome : ajoute la tuile du jeu dans la Salle de
   jeux (onglet Mini-jeux) et son panneau de jeu.

   Le jeu lui-même n'est PAS modifié : c'est exactement le fichier
   jeux/royaume-des-enigmes/Le-Royaume-des-Enigmes.html, affiché
   dans un cadre. Il marche donc aussi tout seul en double-cliquant
   dessus, et il garde sa propre sauvegarde (royaume_enigmes_v1).

   - Le jeu ne se charge qu'au premier clic sur « Jouer » (il est
     lourd : inutile de ralentir l'ouverture du site).
   - Bouton « Plein écran » sous le jeu.
   - Quand on revient à la Salle de jeux, le jeu est fermé (la
     musique s'arrête) ; il reprend à sa dernière sauvegarde au
     prochain « Jouer ».

   METTRE À JOUR LE JEU : remplace simplement le fichier .html dans
   jeux/royaume-des-enigmes/ (même nom). Rien d'autre à toucher.

   À charger AVANT jeux.js dans index.html.
   ============================================================ */

(function () {
  'use strict';

  const RE_KEY = 'royaume-enigmes';
  const RE_SRC = 'jeux/royaume-des-enigmes/Le-Royaume-des-Enigmes.html';
  const RE_ICON = 'images/jeux/royaume-enigmes.webp';
  const RE_INFO = {
    name: 'Le Royaume des Énigmes',
    tag: 'Énigmes · Aventure',
    rule: 'Explore le royaume avec Cannelle et résous ses énigmes.',
    vs: 'Aventure solo',
    color: '#C0392B',
    color2: '#6E1414'
  };

  const reSwitch = document.querySelector('#jeux .game-switch');
  const reCard = document.getElementById('game-card');
  if (!reSwitch || !reCard || document.getElementById('panel-' + RE_KEY)) return;

  /* ---------- CSS ---------- */

  const reStyle = document.createElement('style');
  reStyle.textContent = `
/* La carte des jeux s'élargit uniquement quand ce jeu est ouvert */
#game-card:has(#panel-${RE_KEY}.active) { max-width: min(1280px, 96vw); width: min(1280px, 96vw); padding: 22px 24px 18px; }
#panel-${RE_KEY} { padding: 0; }
#panel-${RE_KEY} .re-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  margin: 0 0 12px; flex-wrap: wrap; text-align: left;
}
#panel-${RE_KEY} .re-title { font-family: 'Playfair Display', Georgia, serif; font-size: 1.35rem; font-weight: 700; color: #3A2A1E; margin: 0; }
#panel-${RE_KEY} .re-sub { font-size: .82rem; color: #8B6B4A; margin: 2px 0 0; }
#panel-${RE_KEY} .re-full {
  display: inline-flex; align-items: center; gap: 8px; border: 0; cursor: pointer;
  padding: 10px 16px; border-radius: 999px; font: 800 .85rem Nunito, system-ui, sans-serif;
  color: #fff; background: linear-gradient(135deg, ${RE_INFO.color}, ${RE_INFO.color2});
  box-shadow: 0 8px 20px rgba(110,20,20,.3); transition: transform .15s ease;
}
#panel-${RE_KEY} .re-full:hover { transform: translateY(-2px); }
#panel-${RE_KEY} .re-full svg { width: 16px; height: 16px; }
#panel-${RE_KEY} .re-stage {
  position: relative; width: 100%; aspect-ratio: 16 / 9; max-height: calc(100vh - 150px);
  margin: 0 auto; border-radius: 18px; overflow: hidden; background: #120c08;
  box-shadow: 0 20px 44px rgba(20,12,6,.35);
}
#panel-${RE_KEY} .re-stage iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; display: block; background: #120c08; }
#panel-${RE_KEY} .re-load {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
  color: #F3E2C4; font: 700 .95rem Nunito, system-ui, sans-serif; background: #120c08 center / auto 62% no-repeat;
  transition: opacity .4s ease;
}
#panel-${RE_KEY} .re-load::before { content: ''; position: absolute; inset: 0; background: rgba(18,12,8,.55); }
#panel-${RE_KEY} .re-load > * { position: relative; }
#panel-${RE_KEY} .re-spin { width: 34px; height: 34px; border-radius: 50%; border: 3px solid rgba(243,226,196,.25); border-top-color: #F3E2C4; animation: reSpin .9s linear infinite; }
#panel-${RE_KEY} .re-load.done { opacity: 0; pointer-events: none; }
@keyframes reSpin { to { transform: rotate(360deg); } }
/* bouton en bas à gauche : les boutons fixes du site occupent les coins droits */
#panel-${RE_KEY} .re-foot { display: flex; align-items: center; justify-content: flex-start; gap: 14px; margin-top: 12px; flex-wrap: wrap; }
#panel-${RE_KEY} .re-foot .re-full { order: -1; }
#panel-${RE_KEY} .re-tip { font-size: .78rem; color: #8B6B4A; margin: 0 2px; text-align: left; }
@media (prefers-reduced-motion: reduce) { #panel-${RE_KEY} .re-spin { animation: none; } }
`;
  document.head.appendChild(reStyle);

  /* ---------- Tuile ---------- */

  const reTile = document.createElement('button');
  reTile.type = 'button';
  reTile.className = 'game-switch-btn';
  reTile.dataset.game = RE_KEY;
  reTile.dataset.jxName = RE_INFO.name;
  reTile.dataset.jxTag = RE_INFO.tag;
  reTile.dataset.jxColor = RE_INFO.color;
  reTile.dataset.jxColor2 = RE_INFO.color2;
  reTile.dataset.jxVs = RE_INFO.vs;
  reTile.innerHTML = `
    <span class="game-switch-icon"><img src="${RE_ICON}" alt="${RE_INFO.name}"></span>
    <span class="game-switch-rule">${RE_INFO.rule}</span>`;
  // Place la tuile avant celle d'Amour Sucré 2 (qui reste en dernier, cachée tant que la pétition n'est pas finie)
  const reAs2 = reSwitch.querySelector('[data-game="amour-sucre-2"]');
  if (reAs2) reSwitch.insertBefore(reTile, reAs2); else reSwitch.appendChild(reTile);

  /* ---------- Panneau ---------- */

  const rePanel = document.createElement('div');
  rePanel.className = 'game-panel';
  rePanel.id = 'panel-' + RE_KEY;
  rePanel.innerHTML = `
    <div class="re-bar">
      <div><p class="re-title">${RE_INFO.name}</p><p class="re-sub">Une aventure de Cannelle · ta progression est sauvegardée automatiquement.</p></div>
    </div>
    <div class="re-stage">
      <div class="re-load" style="background-image:url('${RE_ICON}')"><span class="re-spin"></span><span>Ouverture du royaume…</span></div>
    </div>
    <div class="re-foot"><p class="re-tip">Échap met le jeu en pause. En plein écran, glisse la souris tout en haut pour en sortir.</p>
      <button class="re-full" type="button" aria-label="Jouer en plein écran">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>
        Plein écran
      </button>
    </div>`;
  reCard.appendChild(rePanel);

  const reStage = rePanel.querySelector('.re-stage');
  const reLoad = rePanel.querySelector('.re-load');
  let reFrame = null;

  function reOpenFrame() {
    if (reFrame) return;
    reLoad.classList.remove('done');
    reFrame = document.createElement('iframe');
    reFrame.title = RE_INFO.name;
    reFrame.setAttribute('allow', 'fullscreen; autoplay');
    reFrame.setAttribute('allowfullscreen', '');
    reFrame.addEventListener('load', () => {
      reLoad.classList.add('done');
      try { reFrame.focus(); } catch (e) { /* silencieux */ }
    });
    reFrame.src = RE_SRC;
    reStage.insertBefore(reFrame, reLoad);
  }

  function reCloseFrame() {
    if (!reFrame) return;
    try { reFrame.src = 'about:blank'; } catch (e) { /* silencieux */ }
    reFrame.remove();
    reFrame = null;
    reLoad.classList.remove('done');
  }

  reTile.addEventListener('click', () => {
    if (typeof openGame !== 'function') return;
    openGame(RE_KEY);
    reOpenFrame();
  });

  reStage.addEventListener('pointerdown', () => { try { reFrame && reFrame.focus(); } catch (e) { /* silencieux */ } });

  rePanel.querySelector('.re-full').addEventListener('click', () => {
    const el = reStage;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) { try { req.call(el); } catch (e) { /* silencieux */ } }
    setTimeout(() => { try { reFrame && reFrame.focus(); } catch (e) { /* silencieux */ } }, 300);
  });

  // Le panneau perd la classe « active » quand on revient à la Salle de jeux ou qu'on change d'onglet :
  // on ferme alors le jeu pour arrêter sa musique et libérer la mémoire (et on le rouvre si on revient dessus).
  const reWatch = new MutationObserver(() => {
    const visible = rePanel.classList.contains('active') && document.getElementById('jeux')?.classList.contains('active');
    if (visible) reOpenFrame(); else reCloseFrame();
  });
  reWatch.observe(rePanel, { attributes: true, attributeFilter: ['class'] });
  const reJeux = document.getElementById('jeux');
  if (reJeux) reWatch.observe(reJeux, { attributes: true, attributeFilter: ['class'] });
})();
