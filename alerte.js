/* ============================================================
   ALERTE.JS — Messages d'alerte "avis de recherche / avis à témoin"
   qui surgissent pendant que la personne est en train de naviguer
   sur le site (pas dans la boîte de messages, pas différé à une
   autre visite). Deux exemples pour l'instant : un canari disparu,
   un chien aperçu dans des circonstances étranges à Tenerife (le
   même que la pétition "enquete-snow-tenerife").

   Chaque alerte ne s'affiche QU'UNE SEULE FOIS PAR PERSONNE, au
   moment choisi dans le mode créateur : à partir de quelle session
   de visite, et combien de minutes après le début de cette session.
   Pas de déclenchement avant que le mode créateur ne l'active.
   ============================================================ */

(function () {

  /* ============================================================
     1. CONTENU DES ALERTES
     ============================================================ */

  const ALERTES = [
    {
      key: 'alerte-canari',
      badge: 'AVIS DE RECHERCHE',
      title: "Disparition d'un canari",
      img: 'images/alertes/canari.webp',
      body: [
        "Un canari a disparu. Sa dernière position connue, relevée par un traceur, se trouve au Mexique (à confirmer). Personne ne comprend comment il a pu s'y retrouver.",
        "Si vous reconnaissez cet oiseau sur la photo, ou si vous avez la moindre information, même un détail qui vous semble insignifiant, merci de répondre ci-dessous. Plus vous donnez de détails, plus ça aide."
      ],
      photoCaption: 'Dernière photo connue',
      fields: [
        { id: 'nom', label: "Son nom, si vous pensez le connaître", type: 'text' },
        { id: 'couleur', label: 'Sa couleur, telle que vous vous en souvenez', type: 'text' },
        { id: 'taille', label: 'Sa taille approximative', type: 'text' },
        { id: 'date_depart', label: "Si vous l'avez vu partir : la date approximative", type: 'text' },
        { id: 'info', label: 'Toute autre information utile', type: 'textarea' }
      ],
      thanks: "Merci, votre témoignage a bien été transmis. Chaque information compte pour retrouver ce canari."
    },
    {
      key: 'alerte-chien-tenerife',
      badge: 'AVIS À TÉMOIN',
      title: 'Événement étrange à Tenerife',
      img: 'images/alertes/chien-tenerife.webp',
      body: [
        "Un chien a été aperçu dans des circonstances qui restent inexpliquées, près du port de Los Cristianos, au sud de Tenerife. Il semblait ne pas se sentir bien.",
        "Si vous étiez présent, ou si vous avez la moindre information, même un détail qui vous semble insignifiant, merci de répondre ci-dessous. Plus vous donnez de détails, plus ça aide."
      ],
      photoCaption: 'Dernière image connue',
      fields: [
        { id: 'nom', label: 'Son nom, si vous pensez le connaître', type: 'text' },
        { id: 'couleur', label: 'Sa couleur, telle que vous vous en souvenez', type: 'text' },
        { id: 'lieu', label: 'Où exactement avez-vous vu cette scène ?', type: 'text' },
        { id: 'etat', label: 'Dans quel état semblait-il ?', type: 'text' },
        { id: 'info', label: 'Toute autre information utile', type: 'textarea' }
      ],
      thanks: "Merci, votre témoignage a bien été transmis. Chaque détail peut aider à comprendre ce qui s'est passé."
    }
  ];

  /* ============================================================
     2. CSS INJECTÉ
     ============================================================ */

  const alStyle = document.createElement('style');
  alStyle.textContent = `
.alrt-overlay {
  position: fixed; inset: 0; z-index: 4000; background: rgba(20,14,8,0.6);
  backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
  display: none; align-items: center; justify-content: center; padding: 20px;
}
.alrt-overlay.active { display: flex; animation: alFadeIn .25s ease; }
@keyframes alFadeIn { from { opacity: 0; } to { opacity: 1; } }
.alrt-card {
  background: #FFFDF9; border-radius: 20px; max-width: 480px; width: 100%;
  box-shadow: 0 24px 60px rgba(0,0,0,0.4);
  animation: alPop .3s cubic-bezier(0.2,0.9,0.3,1.1);
}
.alrt-card-scroll { max-height: 88vh; overflow-y: auto; }
@keyframes alPop { from { transform: scale(0.94); opacity: 0; } to { transform: scale(1); opacity: 1; } }

/* ---------- Écran d'urgence, avant le vrai contenu ---------- */
.alrt-urgency {
  position: relative; overflow: hidden; border-radius: 20px;
  background: repeating-linear-gradient(135deg, #7A0F0A, #7A0F0A 22px, #1A0605 22px, #1A0605 44px);
  min-height: 210px; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; padding: 24px 20px;
  animation: alUrgencyFlash 1s steps(2, start) infinite, alUrgencyGrow .4s cubic-bezier(0.25,1.4,0.4,1);
}
@keyframes alUrgencyGrow { from { transform: scale(0.72); } to { transform: scale(1); } }
@keyframes alUrgencyFlash {
  0%, 100% { box-shadow: inset 0 0 0 6px rgba(255,60,50,0.55); }
  50% { box-shadow: inset 0 0 0 6px rgba(255,60,50,0.1); }
}
.alrt-urgency-siren { font-size: 2.8rem; animation: alSirenBounce .55s ease-in-out infinite alternate; filter: drop-shadow(0 0 14px rgba(255,80,60,0.7)); }
@keyframes alSirenBounce { from { transform: scale(1) rotate(-6deg); } to { transform: scale(1.15) rotate(6deg); } }
.alrt-urgency-text {
  font-family: 'Nunito', sans-serif; font-weight: 900; font-size: 1.6rem; letter-spacing: .1em;
  color: #FFFDF9; text-shadow: 0 0 16px rgba(255,60,50,0.9), 0 3px 3px rgba(0,0,0,0.5);
  animation: alUrgencyPulse .5s ease-in-out infinite alternate;
}
@keyframes alUrgencyPulse { from { transform: scale(1); } to { transform: scale(1.08); } }
.alrt-urgency-sub {
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: .8rem; letter-spacing: .04em;
  color: #FFD9D5; text-transform: uppercase; opacity: .9;
}
.alrt-card.alrt-transitioning .alrt-content-wrap { animation: alWipeIn .5s cubic-bezier(0.2,0.9,0.3,1.1); }
@keyframes alWipeIn {
  from { clip-path: inset(0 0 100% 0); opacity: 0; }
  to { clip-path: inset(0 0 0 0); opacity: 1; }
}

.alrt-badge {
  position: sticky; top: 0; z-index: 3; overflow: hidden;
  background: repeating-linear-gradient(135deg, #B0281F, #B0281F 12px, #8C1F18 12px, #8C1F18 24px);
  color: #fff; text-align: center; padding: 11px 16px; font-weight: 900;
  font-size: .84rem; letter-spacing: .08em; text-transform: uppercase;
  border-radius: 20px 20px 0 0;
}
.alrt-badge::after {
  content: ''; position: absolute; inset: 0; background: rgba(255,255,255,0.18);
  transform: skewX(-20deg); width: 30%; animation: alBadgeSweep 2.6s ease-in-out infinite;
}
@keyframes alBadgeSweep { 0% { left: -40%; } 100% { left: 110%; } }
.alrt-title {
  font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.22rem;
  color: #3A2A1E; text-align: center; padding: 16px 20px 4px;
}
.alrt-img-frame {
  width: calc(100% - 40px); margin: 12px 20px 0; height: 190px; border-radius: 12px; overflow: hidden;
  background: #EFE4CF; position: relative;
}
.alrt-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.alrt-img-frame-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; border: 2px dashed #CBB48E; }
.alrt-img-frame-empty-icon { font-size: 1.8rem; opacity: .5; }
.alrt-img-frame-empty-text { font-size: .72rem; font-weight: 800; color: #9C8564; text-transform: uppercase; letter-spacing: .04em; }
.alrt-img-caption { text-align: center; font-size: .72rem; font-weight: 700; font-style: italic; color: #8B715D; margin: 6px 20px 0; }
.alrt-body { padding: 16px 22px 4px; }
.alrt-body p { font-size: .87rem; color: #4A3628; line-height: 1.6; margin: 0 0 12px; }
.alrt-form { padding: 4px 22px 22px; }
.alrt-field { margin-bottom: 14px; }
.alrt-field label { display: block; font-size: .78rem; font-weight: 800; color: #6B5142; margin-bottom: 6px; }
.alrt-field input, .alrt-field textarea {
  width: 100%; border: 1px solid #E5D3B8; border-radius: 10px; padding: 10px 12px;
  font-family: 'Nunito', sans-serif; font-size: .85rem; color: #3A2A1E; background: #fff;
  box-sizing: border-box; resize: vertical;
}
.alrt-field textarea { min-height: 64px; }
.alrt-submit {
  width: 100%; background: linear-gradient(135deg, #C9576B, #A63B4D); color: #fff; border: none;
  border-radius: 14px; padding: 14px; font-family: 'Nunito', sans-serif; font-weight: 800;
  font-size: .95rem; cursor: pointer; transition: transform .15s ease;
}
.alrt-submit:hover { transform: translateY(-1px); }
.alrt-submit:disabled { opacity: .6; cursor: default; transform: none; }
.alrt-form-error { color: #B0281F; font-size: .78rem; font-weight: 700; margin: -4px 0 10px; min-height: 1em; }
.alrt-skip {
  width: 100%; background: none; border: none; color: #8B715D; font-family: 'Nunito', sans-serif;
  font-size: .78rem; font-weight: 700; text-decoration: underline; cursor: pointer; padding: 10px; margin-top: 4px;
}
.alrt-sending { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 40px 22px; }
.alrt-spinner {
  width: 38px; height: 38px; border: 4px solid #EAD9BE; border-top-color: #C9576B;
  border-radius: 50%; animation: alSpin .8s linear infinite;
}
@keyframes alSpin { to { transform: rotate(360deg); } }
.alrt-sending p { font-size: .84rem; color: #6B5142; font-weight: 700; margin: 0; }
.alrt-thanks { text-align: center; padding: 36px 26px; }
.alrt-thanks-icon { font-size: 2.4rem; margin-bottom: 10px; }
.alrt-thanks p { font-size: .92rem; color: #4A3628; line-height: 1.6; margin: 0 0 20px; }
.alrt-thanks button {
  background: #E8B84B; color: #2C1F16; border: none; border-radius: 12px; padding: 12px 24px;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: .88rem; cursor: pointer;
}
`;
  document.head.appendChild(alStyle);

  /* ============================================================
     3. SUIVI DE SESSION (indépendant du reste du site)
     ============================================================ */

  const AL_SESSION_COUNT_KEY = 'cannelleAlerteSessionCount';
  const AL_SESSION_FLAG = 'cannelleAlerteSessionCounted'; // sessionStorage : une seule fois par onglet ouvert

  function alCurrentSession() {
    let count = 0;
    try { count = parseInt(localStorage.getItem(AL_SESSION_COUNT_KEY) || '0', 10) || 0; } catch (e) { /* silencieux */ }
    let alreadyCounted = false;
    try { alreadyCounted = sessionStorage.getItem(AL_SESSION_FLAG) === '1'; } catch (e) { /* silencieux */ }
    if (!alreadyCounted) {
      count += 1;
      try { localStorage.setItem(AL_SESSION_COUNT_KEY, String(count)); } catch (e) { /* silencieux */ }
      try { sessionStorage.setItem(AL_SESSION_FLAG, '1'); } catch (e) { /* silencieux */ }
    }
    return count;
  }

  /* ============================================================
     4. RÉGLAGES (mode créateur) ET DÉCLENCHEMENT
     ============================================================ */

  function alConfigKey(key) { return `cannelleAlerteConfig-${key}`; }
  function alShownKey(key) { return `cannelleAlerteShown-${key}`; }

  function alGetConfig(key) {
    // Réglages d'origine (sans passer par le mode créateur) : les deux alertes font partie du programme des
    // deux mois. Le canari arrive vers la 6e visite, le chien de Tenerife vers la 16e.
    const PROGRAMME = { 'alerte-canari': { enabled: true, afterSession: 6, delayMinutes: 4 }, 'alerte-chien-tenerife': { enabled: true, afterSession: 12, delayMinutes: 4 } };
    const defaults = Object.assign({ enabled: false, afterSession: 1, delayMinutes: 5 }, PROGRAMME[key] || {});
    try {
      const saved = JSON.parse(localStorage.getItem(alConfigKey(key)) || 'null');
      if (saved && typeof saved === 'object') return Object.assign({}, defaults, saved);
    } catch (e) { /* silencieux */ }
    return defaults;
  }

  function alWasShown(key) {
    try { return localStorage.getItem(alShownKey(key)) === '1'; } catch (e) { return false; }
  }

  function alMarkShown(key) {
    try { localStorage.setItem(alShownKey(key), '1'); } catch (e) { /* silencieux */ }
  }

  // Réponses données par la visiteuse (si témoignage envoyé) et heure exacte
  // à laquelle l'alerte a été fermée (témoignage envoyé OU passé) : lues
  // ensuite par petition.js pour la pétition spéciale correspondante.
  function alSaveAnswers(key, answers) {
    try { localStorage.setItem(`cannelleAlerteAnswers-${key}`, JSON.stringify(answers)); } catch (e) { /* silencieux */ }
  }
  function alMarkClosed(key) {
    try { localStorage.setItem(`cannelleAlerteClosedAt-${key}`, String(Date.now())); } catch (e) { /* silencieux */ }
  }

  let alQueue = [];
  let alShowing = false;

  function alTryShowNext() {
    if (alShowing || !alQueue.length) return;
    alShowing = true;
    const alerte = alQueue.shift();
    window.CannelleUI.enqueue({ key: 'alert-' + alerte.key, priority: 20, show: () => alRenderAlert(alerte) });
  }

  const currentSession = alCurrentSession();

  ALERTES.forEach(alerte => {
    const cfg = alGetConfig(alerte.key);
    if (!cfg.enabled || alWasShown(alerte.key)) return;
    if (currentSession < cfg.afterSession) return;
    setTimeout(() => {
      // jamais d'alerte avec une image absente : on vérifie d'abord qu'elle se charge
      const lancer = () => { alQueue.push(alerte); alTryShowNext(); };
      if (!alerte.img) { lancer(); return; }
      const im = new Image(); im.onload = lancer; im.src = alerte.img;
    }, Math.max(0, cfg.delayMinutes) * 60 * 1000);
  });

  /* ============================================================
     5. RENDU : ALERTE → FORMULAIRE → ENVOI → REMERCIEMENT
     ============================================================ */

  function alRenderAlert(alerte) {
    const overlayId = 'alrt-overlay-' + alerte.key;
    document.body.insertAdjacentHTML('beforeend', `
      <div class="alrt-overlay" id="${overlayId}">
        <div class="alrt-card" id="alrt-card-${alerte.key}"></div>
      </div>
    `);
    const card = document.getElementById(`alrt-card-${alerte.key}`);
    const overlay = document.getElementById(overlayId);

    function resetCardBox() {
      // Sécurité supplémentaire : quel que soit l'état précédent, on repart
      // d'un panneau qui n'a aucune contrainte de taille résiduelle, plutôt
      // que de compter uniquement sur le CSS pour la retirer au bon moment.
      card.classList.remove('alrt-card-scroll', 'alrt-transitioning');
      card.style.maxHeight = 'none';
      card.style.height = 'auto';
    }

    function renderUrgency() {
      resetCardBox();
      card.innerHTML = `
        <div class="alrt-urgency">
          <div class="alrt-urgency-siren">🚨</div>
          <div class="alrt-urgency-text">URGENCE</div>
          <div class="alrt-urgency-sub">${alerte.badge}</div>
        </div>
      `;
      setTimeout(renderForm, 1800);
    }

    function renderForm() {
      resetCardBox();
      card.classList.add('alrt-transitioning', 'alrt-card-scroll');
      card.style.maxHeight = '';
      card.style.height = '';
      card.innerHTML = `
        <div class="alrt-content-wrap">
          <div class="alrt-badge">${alerte.badge}</div>
          <div class="alrt-title">${alerte.title}</div>
          <div class="alrt-img-frame" id="alrt-img-frame-${alerte.key}">
            <img class="alrt-img" src="${alerte.img}" alt="">
          </div>
          ${alerte.photoCaption ? `<div class="alrt-img-caption">${alerte.photoCaption}</div>` : ''}
          <div class="alrt-body">${alerte.body.map(p => `<p>${p}</p>`).join('')}</div>
          <div class="alrt-form">
            ${alerte.fields.map(f => `
              <div class="alrt-field">
                <label for="alrt-${alerte.key}-${f.id}">${f.label}</label>
                ${f.type === 'textarea'
                  ? `<textarea id="alrt-${alerte.key}-${f.id}"></textarea>`
                  : `<input type="text" id="alrt-${alerte.key}-${f.id}">`}
              </div>
            `).join('')}
            <p class="alrt-form-error" id="alrt-error-${alerte.key}"></p>
            <button class="alrt-submit" id="alrt-submit-${alerte.key}">Envoyer mon témoignage</button>
            <button class="alrt-skip" id="alrt-skip-${alerte.key}">Je ne l'ai pas vu, passer</button>
          </div>
        </div>
      `;
      // Tant que la vraie photo n'est pas déposée au bon endroit, le cadre
      // reste visible (mêmes dimensions), avec un repère "Photo à venir" à
      // la place, pour voir exactement la place qu'elle prendra une fois là.
      const frame = document.getElementById(`alrt-img-frame-${alerte.key}`);
      const img = frame.querySelector('img');
      img.addEventListener('error', () => {
        frame.classList.add('alrt-img-frame-empty');
        frame.innerHTML = `<div class="alrt-img-frame-empty-icon">🖼️</div><div class="alrt-img-frame-empty-text">Photo à venir</div>`;
      }, { once: true });

      // Détecteur de mots : le témoignage doit contenir un minimum de mots au
      // total (tous champs confondus), sinon impossible d'envoyer — un
      // témoignage de 3 mots n'aide personne.
      const AL_MIN_WORDS = 6;
      document.getElementById(`alrt-submit-${alerte.key}`).addEventListener('click', () => {
        const totalWords = alerte.fields.reduce((sum, f) => {
          const val = document.getElementById(`alrt-${alerte.key}-${f.id}`).value.trim();
          return sum + (val ? val.split(/\s+/).length : 0);
        }, 0);
        const errorEl = document.getElementById(`alrt-error-${alerte.key}`);
        if (totalWords < AL_MIN_WORDS) {
          errorEl.textContent = `Donnez un peu plus de détails avant d'envoyer (${totalWords}/${AL_MIN_WORDS} mots minimum) : chaque information compte.`;
          return;
        }
        errorEl.textContent = '';
        const answers = {};
        alerte.fields.forEach(f => { answers[f.id] = document.getElementById(`alrt-${alerte.key}-${f.id}`).value.trim(); });
        alSaveAnswers(alerte.key, answers);
        renderSending();
      });
      document.getElementById(`alrt-skip-${alerte.key}`).addEventListener('click', renderSkipped);
    }

    function renderSkipped() {
      resetCardBox();
      card.innerHTML = `
        <div class="alrt-thanks">
          <div class="alrt-thanks-icon">🙏</div>
          <p>Pas de souci, merci quand même d'avoir jeté un œil. Si jamais vous voyez ou vous souvenez de quelque chose, n'hésitez pas à repasser.</p>
          <button id="alrt-close-${alerte.key}">Fermer</button>
        </div>
      `;
      document.getElementById(`alrt-close-${alerte.key}`).addEventListener('click', () => {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 250);
        alMarkShown(alerte.key);
        alMarkClosed(alerte.key);
        alShowing = false;
        alTryShowNext();
      });
    }

    function renderSending() {
      resetCardBox();
      card.innerHTML = `
        <div class="alrt-sending">
          <div class="alrt-spinner"></div>
          <p>Envoi de votre témoignage...</p>
        </div>
      `;
      setTimeout(renderThanks, 1600);
    }

    function renderThanks() {
      card.innerHTML = `
        <div class="alrt-thanks">
          <div class="alrt-thanks-icon">✅</div>
          <p>${alerte.thanks}</p>
          <button id="alrt-close-${alerte.key}">Fermer</button>
        </div>
      `;
      if (typeof launchConfetti === 'function') launchConfetti(24);
      document.getElementById(`alrt-close-${alerte.key}`).addEventListener('click', () => {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 250);
        alMarkShown(alerte.key);
        alMarkClosed(alerte.key);
        alShowing = false;
        alTryShowNext();
      });
    }

    renderUrgency();
    requestAnimationFrame(() => overlay.classList.add('active'));
  }

  /* ============================================================
     6. OUTILS RÉSERVÉS AU MODE CRÉATEUR (voir creator.js)
     ============================================================ */

  window.cannelleGetAlertConfigs = function () {
    return ALERTES.map(a => ({
      key: a.key,
      title: a.title,
      config: alGetConfig(a.key),
      alreadyShown: alWasShown(a.key)
    }));
  };

  window.cannelleSetAlertConfig = function (key, config) {
    try { localStorage.setItem(alConfigKey(key), JSON.stringify(config)); } catch (e) { return false; }
    return true;
  };

  window.cannelleResetAlert = function (key) {
    try { localStorage.removeItem(alShownKey(key)); } catch (e) { /* silencieux */ }
  };

  window.cannelleForceShowAlert = function (key) {
    const alerte = ALERTES.find(a => a.key === key);
    if (!alerte) return { ok: false, reason: 'unknown-key' };
    alQueue.push(alerte);
    alTryShowNext();
    return { ok: true };
  };

  window.cannelleGetAlertSessionCount = function () {
    try { return parseInt(localStorage.getItem(AL_SESSION_COUNT_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  };

})();
