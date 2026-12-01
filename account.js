/* ============================================================
   CANNELLE WORLD — COMPTE OBLIGATOIRE (première visite)
   Fichier 100% autonome : injecte son propre écran de bienvenue,
   bloquant, au tout premier chargement du site sur un appareil.
   index.html et style.css n'ont jamais besoin d'être modifiés.

   Le site tourne normalement DERRIÈRE cet écran (toutes les
   autres pages se construisent comme d'habitude), juste flouté
   et assombri.

   Deux écrans (jamais numérotés à l'écran) : identité (pseudo +
   date de naissance), puis une jauge "à quel point tu aimes
   Cannelle" avec un visage qui change d'expression. Le bonus de
   Nuggets n'est accordé qu'au moment de VALIDER la jauge (jamais
   pendant qu'on la déplace), et c'est à ce moment précis, pas
   avant, qu'apparaît le court message qui l'annonce, avec au
   passage une phrase unique expliquant ce que sont les Nuggets.

   Si cannelle-ai.js est chargé, le prénom donné ici est
   automatiquement transmis à la bulle de chat IA.
   ============================================================ */

(function () {
  'use strict';

  const AC_KEY = 'cannelleAccount';
  const AC_LOVE_MIN = 1;
  const AC_LOVE_MAX = 5;
  const AC_LOVE_BONUS_NUGGETS = 100;
  const AC_LOVE_IMAGE_DIR = 'images/compte/';
  const AC_LOVE_IMAGES = {
    1: 'cannelle-amour-1.webp',
    2: 'cannelle-amour-2.webp',
    3: 'cannelle-amour-3.webp',
    4: 'cannelle-amour-4.webp',
    5: 'cannelle-amour-5.webp'
  };

  let acAccount = null;
  try {
    const saved = localStorage.getItem(AC_KEY);
    if (saved) acAccount = JSON.parse(saved);
  } catch (e) { /* stockage indisponible : le compte sera redemandé à chaque visite */ }

  window.cannelleAccountName = acAccount ? acAccount.pseudo : null;

  if (acAccount) return; // déjà créé sur cet appareil : rien à faire

  const acStyle = document.createElement('style');
  acStyle.textContent = `
.ac-overlay {
  position: fixed; inset: 0; z-index: 99999;
  background: rgba(36,26,18,0.72);
  display: flex; align-items: center; justify-content: center; padding: 20px;
}
.ac-card {
  background: #FFFDF9; border-radius: 26px; max-width: 440px; width: 100%;
  padding: 36px 34px; box-shadow: 0 30px 70px rgba(58,42,30,0.4);
  text-align: center; max-height: calc(100vh - 48px); overflow-y: auto;
  animation: acPop .3s cubic-bezier(0.2,0.9,0.3,1.1);
  scrollbar-width: none;
}
.ac-card::-webkit-scrollbar { display: none; }
@keyframes acPop { from { transform: scale(0.94) translateY(8px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }
.ac-icon { width: 54px; height: 54px; margin: 0 auto 16px; color: #C97B3D; }
.ac-icon svg { width: 100%; height: 100%; }
.ac-title { font-family: 'Playfair Display', serif; font-size: 1.4rem; font-weight: 700; color: #3A2A1E; margin-bottom: 8px; }
.ac-sub { font-size: 0.88rem; color: #6B5142; margin-bottom: 26px; line-height: 1.5; }
.ac-field { display: flex; flex-direction: column; gap: 5px; margin-bottom: 18px; text-align: left; }
.ac-field label { font-size: 0.8rem; font-weight: 800; color: #6B5142; }
.ac-field input {
  font-family: 'Nunito', sans-serif; font-size: 0.95rem; padding: 13px 15px;
  border: 1.5px solid #EAD9BE; border-radius: 12px; background: #FFFDF9; color: #3A2A1E;
  transition: border-color .15s ease;
}
.ac-field input:focus { outline: none; border-color: #C97B3D; }
.ac-error { font-size: 0.78rem; color: #C25B2A; font-weight: 700; margin: -10px 0 16px; text-align: left; display: none; }
.ac-error.active { display: block; }
.ac-submit {
  width: 100%; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 1rem;
  background: #C97B3D; color: #FFFDF9; border: none; border-radius: 15px;
  padding: 16px 18px; cursor: pointer; margin-top: 8px;
  box-shadow: 0 8px 20px rgba(201,123,61,0.35);
  transition: background .15s ease, transform .1s ease;
}
.ac-submit:hover { background: #B8691F; }
.ac-submit:active { transform: scale(0.98); }

.ac-love-face {
  width: 180px; height: 180px; margin: 12px auto 20px;
  background: transparent;
  display: flex; align-items: center; justify-content: center;
  position: relative; overflow: visible;
  transition: transform .15s ease;
}
.ac-love-face-img { width: 100%; height: 100%; display: none; object-fit: contain; }
.ac-love-title { font-size: 1.8rem; margin-bottom: 10px; }
.ac-love-face.bump { animation: acFaceBump .3s ease; }
@keyframes acFaceBump { 0% { transform: scale(1); } 40% { transform: scale(1.12); } 100% { transform: scale(1); } }

.ac-love-slider {
  -webkit-appearance: none; appearance: none; width: 100%; height: 8px; border-radius: 999px;
  background: linear-gradient(90deg, #E3C9A8, #E8B84B); outline: none; margin-bottom: 10px; cursor: pointer;
}
.ac-love-slider::-webkit-slider-thumb {
  -webkit-appearance: none; width: 26px; height: 26px; border-radius: 50%;
  background: #FFFDF9; border: 4px solid #C97B3D; box-shadow: 0 3px 8px rgba(58,42,30,0.3); cursor: pointer;
}
.ac-love-slider::-moz-range-thumb {
  width: 26px; height: 26px; border-radius: 50%; border: 4px solid #C97B3D;
  background: #FFFDF9; box-shadow: 0 3px 8px rgba(58,42,30,0.3); cursor: pointer;
}
.ac-love-labels { display: flex; justify-content: space-between; font-size: 0.72rem; color: #a08769; font-weight: 700; margin-bottom: 26px; }

.ac-msg-icon { width: 56px; height: 56px; margin: 0 auto 16px; }
.ac-msg-icon svg { width: 100%; height: 100%; color: #C97B3D; }
.ac-msg-text { font-size: 0.9rem; color: #4A3628; line-height: 1.6; margin-bottom: 24px; }
.ac-msg-bonus { font-weight: 800; color: #8B5A2B; }
`;
  document.head.appendChild(acStyle);

  document.body.insertAdjacentHTML('afterbegin', `<div class="ac-overlay" id="ac-overlay"><div class="ac-card" id="ac-card"></div></div>`);
  const acCard = document.getElementById('ac-card');

  let acData = { pseudo: '', naissance: '', aime: 3 };

  /* ============================================================
     ÉCRAN 1 : IDENTITÉ
     ============================================================ */

  function acRenderStep1() {
    acCard.innerHTML = `
      <div class="ac-title">Bienvenue sur Cannelle World</div>
      <p class="ac-sub">Avant d'entrer, Cannelle a besoin de faire connaissance.</p>
      <div class="ac-field">
        <label for="ac-f-pseudo">Comment Cannelle doit-il t'appeler ?</label>
        <input type="text" id="ac-f-pseudo" maxlength="40" placeholder="Ton prénom ou ton surnom" value="${acData.pseudo}">
      </div>
      <div class="ac-field">
        <label for="ac-f-naissance">Ta date de naissance</label>
        <input type="date" id="ac-f-naissance" value="${acData.naissance}">
      </div>
      <div class="ac-error" id="ac-error">Merci de remplir les deux champs pour continuer.</div>
      <button class="ac-submit" id="ac-next-1">Continuer</button>
      <button class="cl-restore-welcome" id="ac-restore">J’ai déjà une sauvegarde</button>
    `;
    document.getElementById('ac-restore').onclick = () => window.CannelleBackup.openRestore();
    document.getElementById('ac-next-1').addEventListener('click', () => {
      const pseudo = document.getElementById('ac-f-pseudo').value.trim();
      const naissance = document.getElementById('ac-f-naissance').value.trim();
      const errorEl = document.getElementById('ac-error');
      if (!pseudo || !naissance) { errorEl.classList.add('active'); return; }
      errorEl.classList.remove('active');
      acData.pseudo = pseudo;
      acData.naissance = naissance;
      acRenderStep2();
    });
  }

  /* ============================================================
     ÉCRAN 2 : LA JAUGE "TU AIMES CANNELLE ?"
     Un visage qui change d'expression selon la position, jamais
     de récompense annoncée pendant qu'on déplace le curseur, tout
     se joue uniquement au moment de valider.
     ============================================================ */

  function acRenderStep2() {
    acCard.innerHTML = `
      <div class="ac-title ac-love-title">Tu aimes Cannelle ?</div>
      <div class="ac-love-face" id="ac-love-face">
        <img class="ac-love-face-img" id="ac-love-face-img" alt="Réaction de Cannelle">
      </div>
      <input type="range" class="ac-love-slider" id="ac-love-slider" min="${AC_LOVE_MIN}" max="${AC_LOVE_MAX}" step="1" value="${acData.aime}" aria-label="À quel point tu aimes Cannelle, de 1 à 5">
      <div class="ac-love-labels"><span>Un peu</span><span>Énormément</span></div>
      <button class="ac-submit" id="ac-next-2">Valider</button>
    `;
    const slider = document.getElementById('ac-love-slider');
    const faceEl = document.getElementById('ac-love-face');
    const faceImg = document.getElementById('ac-love-face-img');

    function refresh() {
      const v = parseInt(slider.value, 10);
      acData.aime = v;
      faceImg.style.display = 'none';
      faceImg.onload = () => {
        faceImg.style.display = 'block';
      };
      faceImg.onerror = () => {
        faceImg.style.display = 'none';
      };
      faceImg.src = AC_LOVE_IMAGE_DIR + AC_LOVE_IMAGES[v];
      faceEl.classList.remove('bump');
      void faceEl.offsetWidth;
      faceEl.classList.add('bump');
    }
    refresh();
    slider.addEventListener('input', refresh);

    document.getElementById('ac-next-2').addEventListener('click', () => {
      // Seul le maximum d'amour mérite un petit mot et un bonus : sinon, on
      // entre directement sur le site, sans écran intermédiaire.
      if (acData.aime === AC_LOVE_MAX) acRenderStep3();
      else acFinish();
    });
  }

  /* ============================================================
     ÉCRAN 3 : MESSAGE FINAL, uniquement quand le maximum d'amour a
     été choisi (voir le clic sur "Valider" plus haut) : récompense
     + explication très courte des Nuggets. C'est ICI, et seulement
     ici, que le bonus est réellement accordé.
     ============================================================ */

  function acRenderStep3() {
    if (typeof window.cannelleEarnNuggets === 'function') {
      window.cannelleEarnNuggets(AC_LOVE_BONUS_NUGGETS, 'Amour inconditionnel');
    }

    acCard.innerHTML = `
      <div class="ac-title">Cannelle est ému !</div>
      <p class="ac-msg-text">
        <span class="ac-msg-bonus">Tu as reçu ${AC_LOVE_BONUS_NUGGETS} Nuggets !</span>
      </p>
      <button class="ac-submit" id="ac-finish">Entrer sur le site</button>
    `;
    document.getElementById('ac-finish').addEventListener('click', acFinish);
  }

  /* ============================================================
     FIN — CRÉATION DU COMPTE
     ============================================================ */

  function acFinish() {
    const account = { pseudo: acData.pseudo, naissance: acData.naissance, aime: acData.aime };
    try { localStorage.setItem(AC_KEY, JSON.stringify(account)); } catch (e) { /* silencieux */ }
    window.cannelleAccountName = acData.pseudo;
    document.getElementById('ac-overlay').remove();
  }

  acRenderStep1();

})();
