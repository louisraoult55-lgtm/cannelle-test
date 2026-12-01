/* ============================================================
   CANNELLE WORLD — MINI-JEU « LA COURSE DE CANNELLE »
   Fichier 100% autonome, construit comme royaume-enigmes.js : il ajoute
   la tuile du jeu dans la Salle de jeux et son panneau de jeu.

   Le jeu lui-même ne sera PAS modifié : ce sera le fichier
   jeux/course-de-cannelle/La-Course-de-Cannelle.html, affiché dans un
   cadre, avec sa propre sauvegarde (course_cannelle_v1).

   POUR L'INSTANT LE JEU N'EST PAS LÀ : CO_PRET vaut false. La tuile est
   visible avec l'étiquette « Bientôt », elle ne s'ouvre pas et ne se paie
   pas. Le jour où le fichier du jeu est posé dans son dossier, passer
   CO_PRET à true : la tuile devient un grand jeu à 500 Nuggets
   (prix dans jeux-payants.js), avec plein écran et fermeture propre.

   À charger AVANT jeux.js dans index.html.
   ============================================================ */

(function () {
  'use strict';

  const CO_KEY = 'course-cannelle';
  const CO_SRC = 'jeux/course-de-cannelle/index.html';
  // Le jeu est un dossier complet (index.html + chargement.js + images/ + cinematiques/ + polices/).
  const CO_TEMOIN = 'jeux/course-de-cannelle/images/titre-course_png.webp'; // une image du jeu : si elle est là, le jeu est installé
  // Le jeu n'est pas encore dans le dossier : tant que CO_PRET vaut false, la tuile affiche « Bientôt »
  // et ne s'ouvre pas (rien à payer). Passer à true le jour où le fichier du jeu est en place.
  let CO_PRET = false; // passe à true tout seul dès que le dossier du jeu est trouvé (voir coDetecter)
  const CO_ICON = 'images/jeux/course-cannelle.webp';
  const CO_INFO = {
    name: 'La Course de Cannelle',
    tag: 'Course · Tour du monde',
    rule: 'Cours, saute et fais le tour du monde avec Cannelle.',
    vs: 'Aventure solo',
    color: '#3B8FD9',
    color2: '#173F7A'
  };

  const coSwitch = document.querySelector('#jeux .game-switch');
  const coCard = document.getElementById('game-card');
  if (!coSwitch || !coCard || document.getElementById('panel-' + CO_KEY)) return;

  /* ---------- CSS ---------- */

  const coStyle = document.createElement('style');
  coStyle.textContent = `
/* La carte des jeux s'élargit uniquement quand ce jeu est ouvert */
#game-card:has(#panel-${CO_KEY}.active) { max-width: min(1280px, 96vw); width: min(1280px, 96vw); padding: 22px 24px 18px; }
#panel-${CO_KEY} { padding: 0; }
#panel-${CO_KEY} .co-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  margin: 0 0 12px; flex-wrap: wrap; text-align: left;
}
#panel-${CO_KEY} .co-title { font-family: 'Playfair Display', Georgia, serif; font-size: 1.35rem; font-weight: 700; color: #3A2A1E; margin: 0; }
#panel-${CO_KEY} .co-sub { font-size: .82rem; color: #8B6B4A; margin: 2px 0 0; }
#panel-${CO_KEY} .co-full {
  display: inline-flex; align-items: center; gap: 8px; border: 0; cursor: pointer;
  padding: 10px 16px; border-radius: 999px; font: 800 .85rem Nunito, system-ui, sans-serif;
  color: #fff; background: linear-gradient(135deg, ${CO_INFO.color}, ${CO_INFO.color2});
  box-shadow: 0 8px 20px rgba(23,63,122,.3); transition: transform .15s ease;
}
#panel-${CO_KEY} .co-full:hover { transform: translateY(-2px); }
#panel-${CO_KEY} .co-full svg { width: 16px; height: 16px; }
#panel-${CO_KEY} .co-stage {
  position: relative; width: 100%; aspect-ratio: 2.4 / 1; max-height: calc(100vh - 150px);
  margin: 0 auto; border-radius: 18px; overflow: hidden; background: #120c08;
  box-shadow: 0 20px 44px rgba(20,12,6,.35);
}
#panel-${CO_KEY} .co-stage iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; display: block; background: #120c08; }
#panel-${CO_KEY} .co-load {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
  color: #F3E2C4; font: 700 .95rem Nunito, system-ui, sans-serif; background: #120c08 center / auto 62% no-repeat;
  transition: opacity .4s ease;
}
#panel-${CO_KEY} .co-load::before { content: ''; position: absolute; inset: 0; background: rgba(18,12,8,.55); }
#panel-${CO_KEY} .co-load > * { position: relative; }
#panel-${CO_KEY} .co-spin { width: 34px; height: 34px; border-radius: 50%; border: 3px solid rgba(243,226,196,.25); border-top-color: #F3E2C4; animation: coSpin .9s linear infinite; }
#panel-${CO_KEY} .co-load.done { opacity: 0; pointer-events: none; }
@keyframes coSpin { to { transform: rotate(360deg); } }
/* bouton en bas à gauche : les boutons fixes du site occupent les coins droits */
#panel-${CO_KEY} .co-foot { display: flex; align-items: center; justify-content: flex-start; gap: 14px; margin-top: 12px; flex-wrap: wrap; }
#panel-${CO_KEY} .co-foot .co-full { order: -1; }
#panel-${CO_KEY} .co-tip { font-size: .78rem; color: #8B6B4A; margin: 0 2px; text-align: left; }
@media (prefers-reduced-motion: reduce) { #panel-${CO_KEY} .co-spin { animation: none; } }
#jeux [data-game="${CO_KEY}"] .game-switch-icon img { max-width: 90%; } /* logo large */
/* Tant que le jeu n'est pas là : étiquette « Bientôt » sur la tuile, et un petit mot au clic */
#jeux [data-game="${CO_KEY}"] .co-bientot { position: absolute; top: 12px; right: 12px; z-index: 3; padding: 6px 12px; border-radius: 999px; background: rgba(26,18,12,.86); color: #ffe7b0; font: 800 .74rem Nunito, system-ui, sans-serif; letter-spacing: .08em; text-transform: uppercase; }
.co-note { position: fixed; inset: 0; margin: auto; height: fit-content; border: 0; padding: 26px 28px 22px; border-radius: 22px; max-width: min(400px, 90vw); text-align: center; background: #fff8ee; color: #3a2a1e; box-shadow: 0 24px 60px rgba(0,0,0,.35); font-family: Nunito, system-ui, sans-serif; }
.co-note::backdrop { background: rgba(26,18,12,.55); }
.co-note img { width: min(260px, 80%); height: auto; filter: drop-shadow(0 8px 14px rgba(0,0,0,.2)); }
.co-note h3 { margin: 14px 0 6px; font: 700 1.3rem 'Playfair Display', Georgia, serif; }
.co-note p { margin: 0 0 16px; line-height: 1.5; color: #6b5546; }
.co-note button { border: 0; border-radius: 999px; padding: 11px 24px; font: 800 .95rem Nunito, system-ui, sans-serif; color: #fff; background: linear-gradient(135deg, ${CO_INFO.color}, ${CO_INFO.color2}); cursor: pointer; }
`;
  document.head.appendChild(coStyle);

  /* ---------- Tuile ---------- */

  const coTile = document.createElement('button');
  coTile.type = 'button';
  coTile.className = 'game-switch-btn';
  coTile.dataset.game = CO_KEY;
  coTile.dataset.jxName = CO_INFO.name;
  coTile.dataset.jxTag = CO_INFO.tag;
  coTile.dataset.jxColor = CO_INFO.color;
  coTile.dataset.jxColor2 = CO_INFO.color2;
  coTile.dataset.jxVs = CO_INFO.vs;
  coTile.innerHTML = `
    <span class="game-switch-icon"><img src="${CO_ICON}" alt="${CO_INFO.name}"></span>
    <span class="game-switch-rule">${CO_INFO.rule}</span>`;
  // Place la tuile avant celle d'Amour Sucré 2 (qui reste en dernier, cachée tant que la pétition n'est pas finie)
  // Place la tuile juste après Le Royaume des Énigmes (Amour Sucré 2 reste en dernier).
  const coAvant = coSwitch.querySelector('[data-game="royaume-enigmes"]');
  if (coAvant && coAvant.nextSibling) coSwitch.insertBefore(coTile, coAvant.nextSibling); else coSwitch.appendChild(coTile);
  // Tant que le dossier du jeu n'est pas trouvé : « Bientôt » (jeux-payants.js ne propose alors pas d'achat).
  coTile.dataset.bientot = '1';
  { const b = document.createElement('span'); b.className = 'co-bientot'; b.textContent = 'Bientôt'; coTile.append(b); }
  // On ne peut pas lire un dossier depuis une page ouverte en local : on essaie de charger une image du jeu.
  (function coDetecter() {
    const im = new Image();
    im.onload = () => { CO_PRET = true; delete coTile.dataset.bientot; coTile.querySelector('.co-bientot')?.remove(); try { window.CannelleJeuxPayants?.decorate?.(); } catch (_) {} };
    im.src = CO_TEMOIN;
  })();

  /* ---------- Panneau ---------- */

  const coPanel = document.createElement('div');
  coPanel.className = 'game-panel';
  coPanel.id = 'panel-' + CO_KEY;
  coPanel.innerHTML = `
    <div class="co-bar">
      <div><p class="co-title">${CO_INFO.name}</p><p class="co-sub">Une aventure solo de Cannelle · ta progression est sauvegardée automatiquement.</p></div>
    </div>
    <div class="co-stage">
      <div class="co-load" style="background-image:url('${CO_ICON}')"><span class="co-spin"></span><span>Sur la ligne de départ…</span></div>
    </div>
    <div class="co-foot"><p class="co-tip">Échap met le jeu en pause. En plein écran, glisse la souris tout en haut pour en sortir.</p>
      <button class="co-full" type="button" aria-label="Jouer en plein écran">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>
        Plein écran
      </button>
    </div>`;
  coCard.appendChild(coPanel);

  const coStage = coPanel.querySelector('.co-stage');
  const coLoad = coPanel.querySelector('.co-load');
  let coFrame = null;

  function coOpenFrame() {
    if (coFrame) return;
    coLoad.classList.remove('done');
    coFrame = document.createElement('iframe');
    coFrame.title = CO_INFO.name;
    coFrame.setAttribute('allow', 'fullscreen; autoplay');
    coFrame.setAttribute('allowfullscreen', '');
    coFrame.addEventListener('load', () => {
      coLoad.classList.add('done');
      try { coFrame.focus(); } catch (e) { /* silencieux */ }
    });
    coFrame.src = CO_SRC;
    coStage.insertBefore(coFrame, coLoad);
  }

  function coCloseFrame() {
    if (!coFrame) return;
    try { coFrame.src = 'about:blank'; } catch (e) { /* silencieux */ }
    coFrame.remove();
    coFrame = null;
    coLoad.classList.remove('done');
  }

  let coNote = null;
  function coBientot() {
    coNote?.remove();
    coNote = document.createElement('dialog'); coNote.className = 'co-note';
    coNote.innerHTML = `<img src="${CO_ICON}" alt=""><h3>${CO_INFO.name}</h3><p>Cannelle s’échauffe encore : sa grande course autour du monde arrive bientôt.</p><button type="button">D’accord</button>`;
    document.body.append(coNote);
    const fin = () => { coNote?.close(); coNote?.remove(); coNote = null; };
    coNote.querySelector('button').addEventListener('click', fin);
    coNote.addEventListener('cancel', e => { e.preventDefault(); fin(); });
    coNote.addEventListener('click', e => { if (e.target === coNote) fin(); });
    coNote.showModal();
  }
  coTile.addEventListener('click', () => {
    if (!CO_PRET) { coBientot(); return; }
    if (typeof openGame !== 'function') return;
    openGame(CO_KEY);
    coOpenFrame();
  });

  coStage.addEventListener('pointerdown', () => { try { coFrame && coFrame.focus(); } catch (e) { /* silencieux */ } });

  coPanel.querySelector('.co-full').addEventListener('click', () => {
    const el = coStage;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) { try { req.call(el); } catch (e) { /* silencieux */ } }
    setTimeout(() => { try { coFrame && coFrame.focus(); } catch (e) { /* silencieux */ } }, 300);
  });

  // Le panneau perd la classe « active » quand on revient à la Salle de jeux ou qu'on change d'onglet :
  // on ferme alors le jeu pour arrêter sa musique et libérer la mémoire (et on le rouvre si on revient dessus).
  const coWatch = new MutationObserver(() => {
    const visible = coPanel.classList.contains('active') && document.getElementById('jeux')?.classList.contains('active');
    if (visible) coOpenFrame(); else coCloseFrame();
  });
  coWatch.observe(coPanel, { attributes: true, attributeFilter: ['class'] });
  const coJeux = document.getElementById('jeux');
  if (coJeux) coWatch.observe(coJeux, { attributes: true, attributeFilter: ['class'] });
})();
