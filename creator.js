/* ============================================================
   CANNELLE WORLD — MODE CRÉATEUR
   Outil de travail temporaire, pour Louis uniquement — jamais
   destiné à Kira. À supprimer une fois que la bibliothèque de
   photos/fonds d'écran sera complète : il suffit de retirer la
   balise <script src="creator.js"> dans index.html et de
   supprimer ce fichier. Rien d'autre n'en dépend.

   ------------------------------------------------------------
   CE QUE ÇA FAIT, EN CLAIR :
   Un site statique comme celui-ci ne peut pas écrire lui-même
   dans album.js depuis le navigateur (aucun site ne peut modifier
   ses propres fichiers sources). Ce mode créateur ne fait donc
   JAMAIS ça. À la place :

   1. Ce que tu ajoutes ici est stocké à part (localStorage),
      SANS jamais toucher au vrai fichier album.js.
   2. album.js va lire ce stockage au chargement et fusionner tes
      ajouts avec les vraies photos — donc tu VOIS tout de suite
      le résultat exact sur la vraie page Album, comme si c'était
      déjà dans le fichier.
   3. Quand tu es satisfaite d'un ajout, le bouton "Copier le
      code" te donne le bloc exact à coller dans ALBUM_PHOTOS ou
      WALLPAPERS, dans album.js — à ce moment-là seulement, ça
      devient permanent et fera partie du vrai site.
   4. Tu peux ensuite vider les brouillons (ils ne servent plus,
      le vrai fichier les contient déjà).
   ============================================================ */

(function () {
  'use strict';

  const CR_DRAFT_PHOTOS_KEY = 'cannelleCreatorDraftPhotos';
  const CR_DRAFT_WP_KEY = 'cannelleCreatorDraftWallpapers';
  const CR_DRAFT_MSG_KEY = 'cannelleCreatorDraftMessages';
  const CR_DRAFT_SLIDES_KEY = 'cannelleCreatorDraftSlides';
  const CR_RETURN_KEY = 'cannelleCreatorReturnToAlbum';
  const CR_UNIVERS_JUMP_KEY = 'cannelleCreatorJumpUnivers';

  /* ============================================================
     1. CSS INJECTÉ
     ============================================================ */

  const crStyle = document.createElement('style');
  crStyle.textContent = `
.cr-fab {
  position: fixed; bottom: 22px; right: 22px; z-index: 900;
  background: #3A2A1E; color: #F3E7D6; border: none; border-radius: 999px;
  padding: 12px 20px; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.86rem;
  cursor: pointer; box-shadow: 0 8px 24px rgba(0,0,0,0.35);
  display: flex; align-items: center; gap: 8px;
}
.cr-fab:hover { background: #241a12; }
.cr-fab svg { width: 16px; height: 16px; }

.cr-daily-fab {
  position: fixed; bottom: 78px; right: 22px; z-index: 900;
  background: #C97B3D; color: #FFFDF9; border: none; border-radius: 999px;
  padding: 12px 20px; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.86rem;
  cursor: pointer; box-shadow: 0 8px 24px rgba(0,0,0,0.35);
  display: flex; align-items: center; gap: 8px;
}
.cr-daily-fab:hover { background: #B8691F; }
.cr-daily-fab svg { width: 16px; height: 16px; }

.cr-overlay {
  position: fixed; inset: 0; background: rgba(20,14,8,0.55); z-index: 950;
  display: none; justify-content: flex-end;
}
.cr-overlay.active { display: flex; animation: crFade .2s ease; }
@keyframes crFade { from { opacity: 0; } to { opacity: 1; } }
.cr-panel {
  width: min(440px, 100vw); height: 100%; background: #FFFDF9; overflow-y: auto;
  box-shadow: -10px 0 30px rgba(0,0,0,0.3);
  animation: crSlideIn .22s cubic-bezier(0.2,0.9,0.3,1.1);
}
@keyframes crSlideIn { from { transform: translateX(30px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
.cr-panel-head {
  position: sticky; top: 0; background: #3A2A1E; color: #F3E7D6; z-index: 2;
  padding: 18px 20px; display: flex; align-items: center; justify-content: space-between;
}
.cr-panel-head h2 { font-size: 1rem; font-weight: 800; }
.cr-panel-close { background: none; border: none; color: #F3E7D6; font-size: 1.3rem; cursor: pointer; line-height: 1; }
.cr-testzone { padding: 10px 20px; border-bottom: 1px solid #F0E1C8; background: #FBF5EA; }
.cr-reset-visitor-btn {
  width: 100%; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.76rem;
  background: #F5E0DA; color: #6B3320; border: none; border-radius: 10px; padding: 8px; cursor: pointer;
}
.cr-reset-visitor-btn:hover { background: #F0D0C7; }
.cr-time-travel { margin-top: 10px; }
.cr-time-travel-label { font-size: 0.72rem; font-weight: 800; color: #8B713F; margin-bottom: 6px; }
.cr-time-travel-row { display: flex; gap: 6px; flex-wrap: wrap; }
.cr-time-travel-row .cr-mini-btn { flex: 1; min-width: 70px; text-align: center; }
.cr-tabs { display: flex; border-bottom: 1px solid #F0E1C8; overflow-x: auto; scrollbar-width: thin; }
.cr-tab { flex: 0 0 auto; background: none; border: none; padding: 12px 13px; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.82rem; color: #a08769; cursor: pointer; border-bottom: 3px solid transparent; white-space: nowrap; }
.cr-tab.active { color: #C97B3D; border-bottom-color: #C97B3D; }
.cr-body { padding: 18px 20px 60px; }
.cr-section-title { font-size: 0.78rem; font-weight: 800; color: #8B5A2B; text-transform: uppercase; letter-spacing: 0.03em; margin: 18px 0 10px; }
.cr-section-title:first-child { margin-top: 0; }

.cr-field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 12px; }
.cr-field label { font-size: 0.76rem; font-weight: 800; color: #6B5142; }
.cr-field input, .cr-field textarea {
  font-family: 'Nunito', sans-serif; font-size: 0.88rem; padding: 9px 12px;
  border: 1.5px solid #EAD9BE; border-radius: 10px; background: #FFFDF9; color: #3A2A1E;
}
.cr-field input:focus, .cr-field textarea:focus { outline: none; border-color: #C97B3D; }
.cr-field textarea { resize: vertical; min-height: 54px; }
.cr-field-hint { font-size: 0.68rem; color: #a08769; }
.cr-add-btn {
  width: 100%; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.9rem;
  background: #C97B3D; color: #FFFDF9; border: none; border-radius: 12px;
  padding: 12px; cursor: pointer; margin-top: 4px;
}
.cr-add-btn:hover { background: #B8691F; }
.cr-cancel-edit-btn {
  display: block; width: 100%; text-align: center; margin-top: 8px; background: none; border: none;
  font-family: 'Nunito', sans-serif; font-weight: 700; font-size: 0.76rem; color: #a08769; cursor: pointer;
}
.cr-cancel-edit-btn:hover { color: #8B5A2B; text-decoration: underline; }

.cr-draft-list { display: flex; flex-direction: column; gap: 10px; margin-top: 14px; }
.cr-draft-item {
  border: 1.5px solid #F0E1C8; border-radius: 12px; padding: 12px 14px;
  display: flex; flex-direction: column; gap: 6px;
}
.cr-draft-item-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.cr-draft-item-title { font-size: 0.86rem; font-weight: 800; color: #3A2A1E; }
.cr-draft-item-sub { font-size: 0.72rem; color: #6B5142; line-height: 1.35; }
.cr-draft-item-actions { display: flex; gap: 6px; flex-wrap: wrap; }
.cr-mini-btn {
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.68rem;
  background: #F7EEDF; border: 1.5px solid transparent; border-radius: 999px;
  padding: 4px 10px; cursor: pointer; color: #6B5142;
}
.cr-mini-btn:hover { background: #F0E1C8; }
.cr-mini-btn.cr-danger { color: #C25B2A; }
.cr-mini-btn.cr-on { background: #E3EFDD; border-color: #5A8B4A; color: #3A5A2E; }
.cr-mini-select {
  font-family: 'Nunito', sans-serif; font-weight: 700; font-size: 0.68rem; color: #6B5142;
  background: #F7EEDF; border: 1.5px solid transparent; border-radius: 999px; padding: 4px 10px; cursor: pointer;
}
.cr-empty-note { font-size: 0.78rem; color: #a08769; padding: 6px 0 0; }

.cr-export-zone { margin-top: 16px; display: flex; gap: 8px; }
.cr-export-btn, .cr-clear-btn {
  flex: 1; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.78rem;
  border-radius: 12px; padding: 10px; cursor: pointer; border: none;
}
.cr-export-btn { background: #3A2A1E; color: #F3E7D6; }
.cr-export-btn:hover { background: #241a12; }
.cr-clear-btn { background: #F5E0DA; color: #6B3320; }
.cr-clear-btn:hover { background: #F0D0C7; }

.cr-code-box {
  margin-top: 12px; background: #241a12; color: #F3E7D6; border-radius: 12px;
  padding: 12px 14px; font-family: 'Courier New', monospace; font-size: 0.72rem;
  white-space: pre-wrap; word-break: break-word; max-height: 220px; overflow-y: auto;
}
.cr-copy-note { font-size: 0.72rem; color: #5A8B4A; font-weight: 800; margin-top: 6px; min-height: 16px; }

/* ---------- Tableau de bord informatif des pétitions ---------- */
.cr-petition-intro { font-size: .78rem; color: #6B5142; line-height: 1.5; margin: 0 0 14px; }
.cr-info-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-bottom: 16px; }
.cr-info-stat { background: #F7EEDF; border: 1px solid #EAD9BE; border-radius: 11px; padding: 10px 11px; }
.cr-info-stat-label { display: block; color: #8B715D; font-size: .64rem; font-weight: 800; text-transform: uppercase; letter-spacing: .03em; margin-bottom: 3px; }
.cr-info-stat-value { display: block; color: #3A2A1E; font-size: .86rem; font-weight: 800; line-height: 1.25; }
.cr-info-card { border: 1px solid #EAD9BE; border-radius: 13px; padding: 13px 14px; margin-bottom: 10px; background: #FFFDF9; }
.cr-info-card-title { color: #3A2A1E; font-size: .84rem; font-weight: 800; margin-bottom: 7px; }
.cr-info-card p { margin: 0; color: #6B5142; font-size: .74rem; line-height: 1.55; }
.cr-info-card ul { margin: 7px 0 0; padding-left: 18px; color: #6B5142; font-size: .73rem; line-height: 1.55; }
.cr-info-card li + li { margin-top: 4px; }
.cr-info-pill { display: inline-flex; align-items: center; border-radius: 999px; padding: 3px 8px; margin-top: 7px; font-size: .66rem; font-weight: 800; background: #E3EFDD; color: #3A5A2E; }
.cr-info-pill.off { background: #F5E0DA; color: #7A3E2C; }
.cr-petition-table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: .68rem; color: #5B4638; }
.cr-petition-table th { text-align: left; color: #8B5A2B; font-weight: 800; padding: 6px 5px; border-bottom: 1px solid #E5D3B8; }
.cr-petition-table td { padding: 7px 5px; border-bottom: 1px solid #F0E1C8; vertical-align: top; }
.cr-petition-table tr:last-child td { border-bottom: none; }
.cr-info-refresh { width: 100%; border: 1px solid #D9C4A5; border-radius: 10px; padding: 9px; background: #F7EEDF; color: #6B5142; font-family: 'Nunito', sans-serif; font-size: .75rem; font-weight: 800; cursor: pointer; }
.cr-special-petition { border: 2px solid #E8B84B; border-radius: 13px; padding: 13px 14px; margin-bottom: 14px; background: #FFFCF2; }
.cr-special-petition-tag { display: inline-flex; align-items: center; gap: 5px; background: #E8B84B; color: #3A2A1E; font-size: .64rem; font-weight: 800; text-transform: uppercase; letter-spacing: .03em; border-radius: 999px; padding: 3px 9px; margin-bottom: 8px; }
.cr-special-petition-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin: 10px 0; }
.cr-special-petition-field label { display: block; color: #8B715D; font-size: .64rem; font-weight: 800; margin-bottom: 4px; }
.cr-special-petition-field input { width: 100%; border: 1px solid #E5D3B8; border-radius: 8px; padding: 7px 8px; font-family: 'Nunito', sans-serif; font-size: .78rem; color: #3A2A1E; background: #fff; box-sizing: border-box; }
.cr-info-refresh:hover { background: #F0E1C8; }
`;
  document.head.appendChild(crStyle);

  /* ============================================================
     2. ÉTAT (brouillons, persistés à part — jamais dans album.js)
     ============================================================ */

  function crLoad(key) {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; }
  }
  function crSave(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) { /* silencieux */ }
  }

  let crPhotos = crLoad(CR_DRAFT_PHOTOS_KEY);
  let crWallpapers = crLoad(CR_DRAFT_WP_KEY);
  let crMessages = crLoad(CR_DRAFT_MSG_KEY);
  let crSlides = crLoad(CR_DRAFT_SLIDES_KEY);

  function crSlug(str) {
    return String(str).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'brouillon-' + Date.now();
  }

  /* ============================================================
     3. HTML DU BOUTON + PANNEAU
     ============================================================ */

  const CR_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/></svg>`;
  const CR_DAY_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>`;

  document.body.insertAdjacentHTML('beforeend', `
    <button class="cr-fab" id="cr-fab">${CR_ICON} Créateur</button>
    <button class="cr-daily-fab" id="cr-daily-fab" title="Avance le site d'un jour et ouvre directement la question du jour">${CR_DAY_ICON} Quiz du jour</button>
    <div class="cr-overlay" id="cr-overlay">
      <div class="cr-panel" id="cr-panel"></div>
    </div>
  `);

  const crFab = document.getElementById('cr-fab');
  const crDailyFab = document.getElementById('cr-daily-fab');
  const crOverlay = document.getElementById('cr-overlay');
  const crPanel = document.getElementById('cr-panel');

  let crActiveTab = 'photos';

  crFab.addEventListener('click', () => { crOverlay.classList.add('active'); crRenderPanel(); });
  crOverlay.addEventListener('click', e => { if (e.target === crOverlay) crOverlay.classList.remove('active'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') crOverlay.classList.remove('active'); });

  // Bouton à part, toujours visible (pas besoin d'ouvrir le panneau créateur) :
  // avance d'une journée puis ouvre tout de suite la question du jour, à la
  // suite les unes des autres, sans jamais recharger la page ni renvoyer à
  // l'accueil. On avance le temps AVANT d'ouvrir la question : comme ça, la
  // date « du jour » est toujours nouvelle, donc la question s'affiche à
  // chaque clic, exactement comme si un vrai jour s'était écoulé.
  crDailyFab.addEventListener('click', () => {
    const dailyOverlay = document.getElementById('mgz-daily-overlay');
    if (dailyOverlay && dailyOverlay.classList.contains('active')) return; // une question est déjà ouverte, on laisse d'abord y répondre
    if (typeof window.cannelleAdvanceTime === 'function') window.cannelleAdvanceTime(86400000);
    if (typeof window.cannelleOpenDailyQuizNow === 'function') window.cannelleOpenDailyQuizNow(); // (le test ouvre la question directement)
    else if (typeof window.cannelleOpenDailyQuiz === 'function') window.cannelleOpenDailyQuiz();
  });

  /* ============================================================
     4. PANNEAU — RENDU
     ============================================================ */

  function crRenderPanel() {
    crPanel.innerHTML = `
      <div class="cr-panel-head">
        <h2>🛠️ Mode créateur</h2>
        <button class="cr-panel-close" id="cr-panel-close" aria-label="Fermer">✕</button>
      </div>
      <div class="cr-testzone">
        <button class="cr-mini-btn" id="cr-map-weather">☀️ Météo et heure de la carte</button>
        <button class="cr-reset-visitor-btn" id="cr-reset-visitor-btn">🔄 Réinitialiser tout (comme une 1ère visite)</button>
        <div class="cr-time-travel">
          <div class="cr-time-travel-label">⏱️ Avancer dans le temps, ${crTimeOffsetLabel()}</div>
          <div class="cr-time-travel-row">
            <button class="cr-mini-btn" data-cr-advance="10800000">+3 h</button>
            <button class="cr-mini-btn" data-cr-advance="21600000">+6 h</button>
            <button class="cr-mini-btn" data-cr-advance="86400000">+1 jour</button>
            <button class="cr-mini-btn" id="cr-time-reset">Revenir à maintenant</button>
          </div>
        </div>
      </div>
      <div class="cr-tabs">
        <button class="cr-tab ${crActiveTab === 'photos' ? 'active' : ''}" data-cr-tab="photos">Photos album</button>
        <button class="cr-tab ${crActiveTab === 'messages' ? 'active' : ''}" data-cr-tab="messages">Messages</button>
        <button class="cr-tab ${crActiveTab === 'alertes' ? 'active' : ''}" data-cr-tab="alertes">Alertes</button>
        <button class="cr-tab ${crActiveTab === 'chat' ? 'active' : ''}" data-cr-tab="chat">Chat live</button>
        <button class="cr-tab ${crActiveTab === 'carousel' ? 'active' : ''}" data-cr-tab="carousel">Carrousel</button>
        <button class="cr-tab ${crActiveTab === 'petitions' ? 'active' : ''}" data-cr-tab="petitions">Pétitions</button>
        <button class="cr-tab ${crActiveTab === 'quiz' ? 'active' : ''}" data-cr-tab="quiz">Quiz</button>
        <button class="cr-tab ${crActiveTab === 'tirage' ? 'active' : ''}" data-cr-tab="tirage">Tirage &amp; Nuggets</button>
        <button class="cr-tab ${crActiveTab === 'reseau' ? 'active' : ''}" data-cr-tab="reseau">Réseau</button>
        <button class="cr-tab ${crActiveTab === 'actualite' ? 'active' : ''}" data-cr-tab="actualite">Actualité</button>
        <button class="cr-tab ${crActiveTab === 'univers' ? 'active' : ''}" data-cr-tab="univers">Univers</button>
        <button class="cr-tab ${crActiveTab === 'triomino' ? 'active' : ''}" data-cr-tab="triomino">Triomino</button>
        <button class="cr-tab ${crActiveTab === 'boutique' ? 'active' : ''}" data-cr-tab="boutique">Boutique</button>
        <button class="cr-tab ${crActiveTab === 'accueil' ? 'active' : ''}" data-cr-tab="accueil">Accueil</button>
        <button class="cr-tab ${crActiveTab === 'noel' ? 'active' : ''}" data-cr-tab="noel">🎄 Noël</button>
      </div>
      <div class="cr-body" id="cr-body"></div>
    `;
    document.getElementById('cr-map-weather').addEventListener('click',()=>{crOverlay.classList.remove('active');window.CannelleUI?.navigate('accueil');window.CannelleMapCreator?.open();});
    document.getElementById('cr-panel-close').addEventListener('click', () => crOverlay.classList.remove('active'));
    document.getElementById('cr-reset-visitor-btn').addEventListener('click', crResetAsFirstVisit);
    crPanel.querySelectorAll('[data-cr-advance]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (typeof window.cannelleAdvanceTime === 'function') {
          window.cannelleAdvanceTime(parseInt(btn.dataset.crAdvance, 10));
          crReturnAfterReload();
        }
      });
    });
    document.getElementById('cr-time-reset').addEventListener('click', () => {
      if (typeof window.cannelleResetTimeOffset === 'function') {
        window.cannelleResetTimeOffset();
        crReturnAfterReload();
      }
    });
    crPanel.querySelectorAll('[data-cr-tab]').forEach(btn => {
      btn.addEventListener('click', () => { crActiveTab = btn.dataset.crTab; crRenderPanel(); });
    });
    if (crActiveTab === 'photos') crRenderPhotosTab();
    else if (crActiveTab === 'wallpapers') crRenderWallpapersTab();
    else if (crActiveTab === 'messages') crRenderMessagesTab();
    else if (crActiveTab === 'alertes') crRenderAlertesTab();
    else if (crActiveTab === 'chat') crRenderChatTab();
    else if (crActiveTab === 'carousel') crRenderCarouselTab();
    else if (crActiveTab === 'petitions') crRenderPetitionsTab();
    else if (crActiveTab === 'quiz') crRenderQuizTab();
    else if (crActiveTab === 'tirage') crRenderTirageTab();
    else if (crActiveTab === 'actualite') crRenderActualiteTab();
    else if (crActiveTab === 'univers') crRenderUniversTab();
    else if (crActiveTab === 'triomino') crRenderTriominoTab();
    else if (crActiveTab === 'boutique') crRenderBoutiqueTab();
    else if (crActiveTab === 'accueil') crRenderAccueilTab();
    else if (crActiveTab === 'noel') {
      const body = document.getElementById('cr-body');
      if (typeof window.cannelleNoelCreatorTab === 'function') window.cannelleNoelCreatorTab(body);
      else body.innerHTML = '<p class="cr-empty-note">noel.js n’est pas chargé.</p>';
    }
    else crRenderReseauTab();
  }

  /* ---------- Onglet Triomino ----------
     Tout le contenu de cet onglet est fourni par triomino.js
     (window.cannelleTriominoCreatorTab) : ce fichier-ci n'a jamais
     besoin d'être modifié quand le Triomino évolue. */
  function crRenderTriominoTab() {
    const body = document.getElementById('cr-body');
    if (typeof window.cannelleTriominoCreatorTab !== 'function') {
      body.innerHTML = `<p class="cr-empty-note">Les outils du Triomino ne sont pas disponibles (triomino.js doit être chargé).</p>`;
      return;
    }
    window.cannelleTriominoCreatorTab(body, { close: () => crOverlay.classList.remove('active') });
  }

  /* ---------- Onglet Boutique ----------
     Contenu fourni par boutique.js (window.cannelleBoutiqueCreatorTab) :
     commandes de test, avancer le suivi de colis, livrer, etc. */
  function crRenderBoutiqueTab() {
    const body = document.getElementById('cr-body');
    if (typeof window.cannelleBoutiqueCreatorTab !== 'function') {
      body.innerHTML = `<p class="cr-empty-note">Les outils de la boutique ne sont pas disponibles (boutique.js doit être chargé).</p>`;
      return;
    }
    window.cannelleBoutiqueCreatorTab(body, { close: () => crOverlay.classList.remove('active') });
  }

  /* ---------- Onglet Accueil ----------
     Contenu fourni par accueil.js (window.cannelleAccueilCreatorTab) :
     mode placement des zones cliquables de la carte, etc. */
  function crRenderAccueilTab() {
    const body = document.getElementById('cr-body');
    if (typeof window.cannelleAccueilCreatorTab !== 'function') {
      body.innerHTML = `<p class="cr-empty-note">Les outils de l'accueil ne sont pas disponibles (accueil.js doit être chargé).</p>`;
      return;
    }
    window.cannelleAccueilCreatorTab(body, { close: () => crOverlay.classList.remove('active') });
  }

  /* ---------- Onglet Photos ---------- */
  let crEditingPhotoKey = null;

  function crRenderPhotosTab() {
    const body = document.getElementById('cr-body');
    const editing = crEditingPhotoKey ? crPhotos.find(p => p.key === crEditingPhotoKey) : null;
    body.innerHTML = `
      <div class="cr-section-title">${editing ? 'Modifier cette photo' : 'Ajouter une photo'}</div>
      <div class="cr-field"><label>Titre / description courte</label><input id="cr-p-title" placeholder="Ex. Cannelle déguisé en citrouille" value="${editing ? (editing._label || '').replace(/"/g, '&quot;') : ''}"></div>
      <div class="cr-field"><label>Nom du fichier image</label><input id="cr-p-img" placeholder="Ex. album-23.jpg" value="${editing ? editing.img : ''}"><span class="cr-field-hint">Le fichier doit être placé dans images/album/, ce champ n'accepte qu'un nom, pas un envoi de fichier.</span></div>
      <div class="cr-field"><label>Condition affichée tant qu'elle est verrouillée</label><textarea id="cr-p-cond" placeholder="Ex. Trouver l'œuf de Pâques caché sur la fiche officielle">${editing ? editing.condition : ''}</textarea></div>
      <button class="cr-add-btn" id="cr-p-add">${editing ? '💾 Enregistrer les modifications' : '+ Ajouter cette photo'}</button>
      ${editing ? `<button class="cr-cancel-edit-btn" id="cr-p-cancel-edit">Annuler la modification</button>` : ''}

      <div class="cr-section-title">Brouillons en cours (${crPhotos.length})</div>
      <div class="cr-draft-list" id="cr-p-list"></div>
      ${crPhotos.length ? `
      <div class="cr-export-zone">
        <button class="cr-export-btn" id="cr-p-export">📋 Copier le code</button>
        <button class="cr-clear-btn" id="cr-p-clear">🗑️ Vider les brouillons</button>
      </div>
      <div class="cr-code-box" id="cr-p-code" style="display:none;"></div>
      <div class="cr-copy-note" id="cr-p-copy-note"></div>` : `<p class="cr-empty-note">Rien pour l'instant, les photos ajoutées ici apparaîtront tout de suite dans la vraie page Album.</p>`}

      <div class="cr-section-title" style="margin-top:22px;">Test</div>
      <div class="cr-draft-list">
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">Débloquer d'un coup</div>
          <div class="cr-draft-item-sub">Débloque toutes les photos de l'album, y compris les secrètes, sans avoir à remplir leurs conditions une par une.</div>
          <div class="cr-draft-item-actions"><button class="cr-mini-btn" id="cr-t-unlock-photos">📸 Tout débloquer</button></div>
        </div>
      </div>
    `;

    document.getElementById('cr-t-unlock-photos').addEventListener('click', () => {
      if (typeof window.cannelleUnlockAllPhotos === 'function') window.cannelleUnlockAllPhotos();
      alert('Toutes les photos de l\u2019album ont été débloquées.');
    });

    document.getElementById('cr-p-add').addEventListener('click', () => {
      const title = document.getElementById('cr-p-title').value.trim();
      const img = document.getElementById('cr-p-img').value.trim();
      const cond = document.getElementById('cr-p-cond').value.trim();
      if (!title || !img || !cond) { alert('Les trois champs sont nécessaires.'); return; }

      if (crEditingPhotoKey) {
        const item = crPhotos.find(p => p.key === crEditingPhotoKey);
        item.img = img; item.condition = cond; item._label = title;
        crEditingPhotoKey = null;
      } else {
        let key = crSlug(title);
        let n = 2;
        while (crPhotos.some(p => p.key === key)) { key = crSlug(title) + '-' + n; n++; }
        crPhotos.push({ key, img, condition: cond, _label: title });
      }
      crSave(CR_DRAFT_PHOTOS_KEY, crPhotos);
      crReturnAfterReload();
    });

    const cancelBtn = document.getElementById('cr-p-cancel-edit');
    if (cancelBtn) cancelBtn.addEventListener('click', () => { crEditingPhotoKey = null; crRenderPhotosTab(); });

    crRenderPhotoDraftList();

    const exportBtn = document.getElementById('cr-p-export');
    if (exportBtn) exportBtn.addEventListener('click', () => crExport('photos'));
    const clearBtn = document.getElementById('cr-p-clear');
    if (clearBtn) clearBtn.addEventListener('click', () => {
      if (!confirm("Vider tous les brouillons de photos ? Ne fais ça qu'une fois le code déjà collé dans album.js.")) return;
      crPhotos = [];
      crEditingPhotoKey = null;
      crSave(CR_DRAFT_PHOTOS_KEY, crPhotos);
      crReturnAfterReload();
    });
  }

  function crRenderPhotoDraftList() {
    const list = document.getElementById('cr-p-list');
    if (!list) return;
    if (!crPhotos.length) { list.innerHTML = ''; return; }
    list.innerHTML = crPhotos.map(p => {
      const unlocked = crIsPhotoPreviewUnlocked(p.key);
      return `
      <div class="cr-draft-item">
        <div class="cr-draft-item-top">
          <div class="cr-draft-item-title">${p._label || p.key}</div>
        </div>
        <div class="cr-draft-item-sub">Fichier : images/album/${p.img}<br>Condition : ${p.condition}</div>
        <div class="cr-draft-item-actions">
          <button class="cr-mini-btn ${unlocked ? 'cr-on' : ''}" data-cr-toggle-photo="${p.key}">${unlocked ? '✓ Aperçu débloqué' : 'Aperçu verrouillé'}</button>
          <button class="cr-mini-btn" data-cr-edit-photo="${p.key}">✏️ Modifier</button>
          <button class="cr-mini-btn cr-danger" data-cr-del-photo="${p.key}">Supprimer</button>
        </div>
      </div>`;
    }).join('');

    list.querySelectorAll('[data-cr-toggle-photo]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.crTogglePhoto;
        if (crIsPhotoPreviewUnlocked(key)) { alert("Pour reverrouiller l'aperçu, utilise \"Réinitialiser\" dans la page Album (en bas de la grille), ça remet tout à zéro, brouillons compris."); return; }
        if (window.cannelleUnlockPhoto) window.cannelleUnlockPhoto(key);
        crRenderPhotoDraftList();
      });
    });
    list.querySelectorAll('[data-cr-edit-photo]').forEach(btn => {
      btn.addEventListener('click', () => { crEditingPhotoKey = btn.dataset.crEditPhoto; crRenderPhotosTab(); });
    });
    list.querySelectorAll('[data-cr-del-photo]').forEach(btn => {
      btn.addEventListener('click', () => {
        crPhotos = crPhotos.filter(p => p.key !== btn.dataset.crDelPhoto);
        if (crEditingPhotoKey === btn.dataset.crDelPhoto) crEditingPhotoKey = null;
        crSave(CR_DRAFT_PHOTOS_KEY, crPhotos);
        crReturnAfterReload();
      });
    });
  }

  function crIsPhotoPreviewUnlocked(key) {
    try {
      const saved = JSON.parse(localStorage.getItem('cannelleAlbumUnlocked') || '[]');
      return saved.indexOf(key) !== -1;
    } catch (e) { return false; }
  }

  /* ---------- Onglet Fonds d'écran ---------- */
  let crEditingWallpaperKey = null;

  function crRenderWallpapersTab() {
    const body = document.getElementById('cr-body');
    const editing = crEditingWallpaperKey ? crWallpapers.find(w => w.key === crEditingWallpaperKey) : null;
    body.innerHTML = `
      <div class="cr-section-title">${editing ? 'Modifier ce fond d\u2019écran' : 'Ajouter un fond d\u2019écran'}</div>
      <div class="cr-field"><label>Nom affiché</label><input id="cr-w-label" placeholder="Ex. Édition pluie d'automne" value="${editing ? editing.label.replace(/"/g, '&quot;') : ''}"></div>
      <div class="cr-field"><label>Nom du fichier image</label><input id="cr-w-img" placeholder="Ex. fond-automne.jpg" value="${editing ? editing.img : ''}"><span class="cr-field-hint">À placer dans images/fonds/.</span></div>
      <div class="cr-field"><label>Condition affichée tant qu'il est verrouillé</label><textarea id="cr-w-cond" placeholder="Ex. Terminer une partie de Nuggets Blast">${editing ? editing.condition : ''}</textarea></div>
      <button class="cr-add-btn" id="cr-w-add">${editing ? '💾 Enregistrer les modifications' : '+ Ajouter ce fond d\u2019écran'}</button>
      ${editing ? `<button class="cr-cancel-edit-btn" id="cr-w-cancel-edit">Annuler la modification</button>` : ''}

      <div class="cr-section-title">Brouillons en cours (${crWallpapers.length})</div>
      <div class="cr-draft-list" id="cr-w-list"></div>
      ${crWallpapers.length ? `
      <div class="cr-export-zone">
        <button class="cr-export-btn" id="cr-w-export">📋 Copier le code</button>
        <button class="cr-clear-btn" id="cr-w-clear">🗑️ Vider les brouillons</button>
      </div>
      <div class="cr-code-box" id="cr-w-code" style="display:none;"></div>
      <div class="cr-copy-note" id="cr-w-copy-note"></div>` : `<p class="cr-empty-note">Rien pour l'instant, les fonds ajoutés ici apparaissent tout de suite dans l'onglet "Fonds d'écran" de la page Album.</p>`}

      <div class="cr-section-title" style="margin-top:22px;">Test</div>
      <div class="cr-draft-list">
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">Débloquer d'un coup</div>
          <div class="cr-draft-item-sub">Débloque tous les fonds d'écran, y compris ceux du Tirage, sans avoir à remplir leurs conditions une par une.</div>
          <div class="cr-draft-item-actions"><button class="cr-mini-btn" id="cr-t-unlock-wallpapers">🖼️ Tout débloquer</button></div>
        </div>
      </div>
    `;

    document.getElementById('cr-t-unlock-wallpapers').addEventListener('click', () => {
      if (typeof window.cannelleUnlockAllWallpapers === 'function') window.cannelleUnlockAllWallpapers();
      alert('Tous les fonds d\u2019écran ont été débloqués.');
    });

    document.getElementById('cr-w-add').addEventListener('click', () => {
      const label = document.getElementById('cr-w-label').value.trim();
      const img = document.getElementById('cr-w-img').value.trim();
      const cond = document.getElementById('cr-w-cond').value.trim();
      if (!label || !img || !cond) { alert('Les trois champs sont nécessaires.'); return; }

      if (crEditingWallpaperKey) {
        const item = crWallpapers.find(w => w.key === crEditingWallpaperKey);
        item.img = img; item.condition = cond; item.label = label;
        crEditingWallpaperKey = null;
      } else {
        let key = crSlug(label);
        let n = 2;
        while (crWallpapers.some(w => w.key === key)) { key = crSlug(label) + '-' + n; n++; }
        crWallpapers.push({ key, img, label, condition: cond });
      }
      crSave(CR_DRAFT_WP_KEY, crWallpapers);
      crReturnAfterReload();
    });

    const cancelBtn = document.getElementById('cr-w-cancel-edit');
    if (cancelBtn) cancelBtn.addEventListener('click', () => { crEditingWallpaperKey = null; crRenderWallpapersTab(); });

    crRenderWallpaperDraftList();

    const exportBtn = document.getElementById('cr-w-export');
    if (exportBtn) exportBtn.addEventListener('click', () => crExport('wallpapers'));
    const clearBtn = document.getElementById('cr-w-clear');
    if (clearBtn) clearBtn.addEventListener('click', () => {
      if (!confirm("Vider tous les brouillons de fonds d'écran ? Ne fais ça qu'une fois le code déjà collé dans album.js.")) return;
      crWallpapers = [];
      crEditingWallpaperKey = null;
      crSave(CR_DRAFT_WP_KEY, crWallpapers);
      crReturnAfterReload();
    });
  }

  function crRenderWallpaperDraftList() {
    const list = document.getElementById('cr-w-list');
    if (!list) return;
    if (!crWallpapers.length) { list.innerHTML = ''; return; }
    list.innerHTML = crWallpapers.map(w => {
      const unlocked = crIsWallpaperPreviewUnlocked(w.key);
      return `
      <div class="cr-draft-item">
        <div class="cr-draft-item-top"><div class="cr-draft-item-title">${w.label}</div></div>
        <div class="cr-draft-item-sub">Fichier : images/fonds/${w.img}<br>Condition : ${w.condition}</div>
        <div class="cr-draft-item-actions">
          <button class="cr-mini-btn ${unlocked ? 'cr-on' : ''}" data-cr-toggle-wp="${w.key}">${unlocked ? '✓ Aperçu débloqué' : 'Aperçu verrouillé'}</button>
          <button class="cr-mini-btn" data-cr-edit-wp="${w.key}">✏️ Modifier</button>
          <button class="cr-mini-btn cr-danger" data-cr-del-wp="${w.key}">Supprimer</button>
        </div>
      </div>`;
    }).join('');

    list.querySelectorAll('[data-cr-toggle-wp]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.crToggleWp;
        if (crIsWallpaperPreviewUnlocked(key)) { alert("Pour reverrouiller l'aperçu, utilise \"Réinitialiser\" dans la page Album."); return; }
        if (window.cannelleUnlockWallpaper) window.cannelleUnlockWallpaper(key);
        crRenderWallpaperDraftList();
      });
    });
    list.querySelectorAll('[data-cr-edit-wp]').forEach(btn => {
      btn.addEventListener('click', () => { crEditingWallpaperKey = btn.dataset.crEditWp; crRenderWallpapersTab(); });
    });
    list.querySelectorAll('[data-cr-del-wp]').forEach(btn => {
      btn.addEventListener('click', () => {
        crWallpapers = crWallpapers.filter(w => w.key !== btn.dataset.crDelWp);
        if (crEditingWallpaperKey === btn.dataset.crDelWp) crEditingWallpaperKey = null;
        crSave(CR_DRAFT_WP_KEY, crWallpapers);
        crReturnAfterReload();
      });
    });
  }

  function crIsWallpaperPreviewUnlocked(key) {
    try {
      const saved = JSON.parse(localStorage.getItem('cannelleWallpapersUnlocked') || '[]');
      return saved.indexOf(key) !== -1;
    } catch (e) { return false; }
  }

  /* ---------- Onglet Messages ---------- */
  const CR_MSG_TARGETS = [
    { key: '', label: '(aucun lien)' },
    { key: 'accueil', label: 'Accueil' },
    { key: 'jeux', label: 'Mini-jeu' },
    { key: 'boutique', label: 'Boutique' },
    { key: 'blog', label: 'Actualité' },
    { key: 'album', label: 'Album' },
    { key: 'quiz', label: 'Quiz' },
    { key: 'fiche', label: 'Fiche officielle' },
    { key: 'petition', label: 'Pétitions' },
    { key: 'commande', label: 'Personnalisation' },
    { key: 'tirage', label: 'Tirage' }
  ];

  let crEditingMessageKey = null;

  function crRenderMessagesTab() {
    const body = document.getElementById('cr-body');
    const editing = crEditingMessageKey ? crMessages.find(m => m.key === crEditingMessageKey) : null;
    const now = new Date();
    const defaultDate = editing && editing.scheduledAt ? editing.scheduledAt.slice(0, 16) : now.toISOString().slice(0, 16);
    const defaultMode = editing && editing.sessionDelayMinutes != null ? 'session' : 'date';
    body.innerHTML = `
      <div class="cr-section-title">${editing ? 'Modifier ce message' : 'Programmer un message'}</div>
      <div class="cr-field"><label>Texte du message</label><textarea id="cr-m-text" placeholder="Ex. Regarde ce que je viens de trouver dans le jardin...">${editing ? editing.text : ''}</textarea></div>
      <div class="cr-field"><label>Comment programmer l'arrivée ?</label>
        <select id="cr-m-mode">
          <option value="date" ${defaultMode === 'date' ? 'selected' : ''}>À une date et heure précises</option>
          <option value="session" ${defaultMode === 'session' ? 'selected' : ''}>X minutes après sa connexion (garantit qu'elle le voit vraiment)</option>
        </select>
        <span class="cr-field-hint">"Date précise" peut passer inaperçu si elle n'est pas connectée à ce moment-là. "Après connexion" attend qu'elle soit là.</span>
      </div>
      <div class="cr-field" id="cr-m-date-field" style="${defaultMode === 'session' ? 'display:none;' : ''}"><label>Date et heure d'arrivée</label><input type="datetime-local" id="cr-m-date" value="${defaultDate}"></div>
      <div class="cr-field" id="cr-m-session-field" style="${defaultMode === 'session' ? '' : 'display:none;'}"><label>Minutes après le début de sa visite</label><input type="number" id="cr-m-sessiondelay" min="0" placeholder="Ex. 10" value="${editing && editing.sessionDelayMinutes != null ? editing.sessionDelayMinutes : ''}"></div>
      <div class="cr-field"><label>Nom du fichier image (optionnel)</label><input id="cr-m-img" placeholder="Ex. jardin.jpg" value="${editing ? (editing.img || '') : ''}"><span class="cr-field-hint">À placer dans images/messages/. Laisse vide pour un message sans image.</span></div>
      <div class="cr-field"><label>Lien vers une page (optionnel)</label>
        <select id="cr-m-target">${CR_MSG_TARGETS.map(t => `<option value="${t.key}" ${editing && editing.link && editing.link.target === t.key ? 'selected' : ''}>${t.label}</option>`).join('')}</select>
      </div>
      <div class="cr-field"><label>Texte du bouton lien (si une page est choisie)</label><input id="cr-m-linklabel" placeholder="Ex. Va voir la boutique" value="${editing && editing.link ? editing.link.label : ''}"></div>
      <div class="cr-field"><label>Nuggets offerts en récompense (optionnel)</label><input type="number" id="cr-m-reward" min="0" placeholder="Ex. 100" value="${editing && editing.reward ? editing.reward : ''}"><span class="cr-field-hint">Laisse vide pour un message sans cadeau.</span></div>
      <div class="cr-field"><label>Boosters offerts (optionnel)</label><input type="number" id="cr-m-boosters" min="0" max="10" placeholder="Ex. 1" value="${editing && editing.boosters ? editing.boosters : ''}"><span class="cr-field-hint">À ouvrir à la Grande Roue. Repère : environ 1 booster offert par semaine.</span></div>
      <button class="cr-add-btn" id="cr-m-add">${editing ? '💾 Enregistrer les modifications' : '+ Programmer ce message'}</button>
      ${editing ? `<button class="cr-cancel-edit-btn" id="cr-m-cancel-edit">Annuler la modification</button>` : ''}

      <div class="cr-section-title">Brouillons en cours (${crMessages.length})</div>
      <div class="cr-draft-list" id="cr-m-list"></div>
      ${crMessages.length ? `
      <div class="cr-export-zone">
        <button class="cr-export-btn" id="cr-m-export">📋 Copier le code</button>
        <button class="cr-clear-btn" id="cr-m-clear">🗑️ Vider les brouillons</button>
      </div>
      <div class="cr-code-box" id="cr-m-code" style="display:none;"></div>
      <div class="cr-copy-note" id="cr-m-copy-note"></div>` : `<p class="cr-empty-note">Rien pour l'instant, les messages programmés ici apparaissent tout de suite dans la boîte aux lettres, à l'heure choisie.</p>`}
    `;

    document.getElementById('cr-m-mode').addEventListener('change', (e) => {
      const isSession = e.target.value === 'session';
      document.getElementById('cr-m-date-field').style.display = isSession ? 'none' : 'flex';
      document.getElementById('cr-m-session-field').style.display = isSession ? 'flex' : 'none';
    });

    document.getElementById('cr-m-add').addEventListener('click', () => {
      const text = document.getElementById('cr-m-text').value.trim();
      const mode = document.getElementById('cr-m-mode').value;
      const dateVal = document.getElementById('cr-m-date').value;
      const sessionDelayVal = document.getElementById('cr-m-sessiondelay').value.trim();
      const img = document.getElementById('cr-m-img').value.trim();
      const target = document.getElementById('cr-m-target').value;
      const linkLabel = document.getElementById('cr-m-linklabel').value.trim();
      const rewardVal = document.getElementById('cr-m-reward').value.trim();
      const boostersVal = (document.getElementById('cr-m-boosters')?.value || '').trim();

      if (!text) { alert('Le texte du message est nécessaire.'); return; }
      if (mode === 'date' && !dateVal) { alert('Choisis une date et une heure.'); return; }
      if (mode === 'session' && !sessionDelayVal) { alert('Indique un nombre de minutes.'); return; }

      const updated = {
        text,
        img: img || '',
        link: target ? { target, label: linkLabel || 'Voir' } : null,
        reward: rewardVal ? parseInt(rewardVal, 10) : 0,
        boosters: boostersVal ? Math.max(0, parseInt(boostersVal, 10) || 0) : 0
      };
      if (mode === 'session') updated.sessionDelayMinutes = parseInt(sessionDelayVal, 10);
      else updated.scheduledAt = dateVal + ':00';

      if (crEditingMessageKey) {
        const item = crMessages.find(m => m.key === crEditingMessageKey);
        delete item.scheduledAt; delete item.sessionDelayMinutes;
        Object.assign(item, updated);
        crEditingMessageKey = null;
      } else {
        let key = 'msg-' + crSlug(text.slice(0, 30));
        let n = 2;
        while (crMessages.some(m => m.key === key)) { key = 'msg-' + crSlug(text.slice(0, 30)) + '-' + n; n++; }
        crMessages.push({ key, ...updated });
      }
      crSave(CR_DRAFT_MSG_KEY, crMessages);
      crReturnAfterReload();
    });

    const cancelBtn = document.getElementById('cr-m-cancel-edit');
    if (cancelBtn) cancelBtn.addEventListener('click', () => { crEditingMessageKey = null; crRenderMessagesTab(); });

    crRenderMessageDraftList();

    const exportBtn = document.getElementById('cr-m-export');
    if (exportBtn) exportBtn.addEventListener('click', () => crExport('messages'));
    const clearBtn = document.getElementById('cr-m-clear');
    if (clearBtn) clearBtn.addEventListener('click', () => {
      if (!confirm("Vider tous les brouillons de messages ? Ne fais ça qu'une fois le code déjà collé dans messages.js.")) return;
      crMessages = [];
      crEditingMessageKey = null;
      crSave(CR_DRAFT_MSG_KEY, crMessages);
      crReturnAfterReload();
    });
  }

  function crRenderMessageDraftList() {
    const list = document.getElementById('cr-m-list');
    if (!list) return;
    if (!crMessages.length) { list.innerHTML = ''; return; }
    list.innerHTML = crMessages.map(m => {
      const dateLabel = m.sessionDelayMinutes != null
        ? `⏱️ ${m.sessionDelayMinutes} min après connexion`
        : new Date(m.scheduledAt).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      return `
      <div class="cr-draft-item">
        <div class="cr-draft-item-top"><div class="cr-draft-item-title">${dateLabel}</div></div>
        <div class="cr-draft-item-sub">${m.text}${m.img ? `<br>Image : images/messages/${m.img}` : ''}${m.link ? `<br>Lien vers : ${m.link.target}` : ''}${m.reward ? `<br>🎁 ${m.reward} Nuggets` : ''}${m.boosters ? `<br>🃏 ${m.boosters} booster${m.boosters > 1 ? 's' : ''}` : ''}</div>
        <div class="cr-draft-item-actions">
          <button class="cr-mini-btn" data-cr-edit-msg="${m.key}">✏️ Modifier</button>
          <button class="cr-mini-btn cr-danger" data-cr-del-msg="${m.key}">Supprimer</button>
        </div>
      </div>`;
    }).join('');

    list.querySelectorAll('[data-cr-edit-msg]').forEach(btn => {
      btn.addEventListener('click', () => { crEditingMessageKey = btn.dataset.crEditMsg; crRenderMessagesTab(); });
    });
    list.querySelectorAll('[data-cr-del-msg]').forEach(btn => {
      btn.addEventListener('click', () => {
        crMessages = crMessages.filter(m => m.key !== btn.dataset.crDelMsg);
        if (crEditingMessageKey === btn.dataset.crDelMsg) crEditingMessageKey = null;
        crSave(CR_DRAFT_MSG_KEY, crMessages);
        crReturnAfterReload();
      });
    });
  }

  /* ---------- Onglet Carrousel ---------- */
  let crEditingSlideKey = null;

  function crRenderCarouselTab() {
    const body = document.getElementById('cr-body');
    const editing = crEditingSlideKey ? crSlides.find(s => s.key === crEditingSlideKey) : null;
    body.innerHTML = `
      <div class="cr-section-title">${editing ? 'Modifier cette diapositive' : 'Ajouter une diapositive'}</div>
      <div class="cr-field"><label>Titre</label><input id="cr-s-title" placeholder="Ex. Le nouveau mini-jeu vient de sortir !" value="${editing ? editing.title.replace(/"/g, '&quot;') : ''}"></div>
      <div class="cr-field"><label>Texte court</label><textarea id="cr-s-sub" placeholder="Ex. Découvre-le dès maintenant dans Mini-jeux.">${editing ? editing.sub : ''}</textarea></div>
      <div class="cr-field"><label>Nom du fichier image</label><input id="cr-s-img" placeholder="Ex. nouveau-jeu.jpg" value="${editing ? editing.img : ''}"><span class="cr-field-hint">À placer dans images/carrousel/. Format large (16:7) recommandé.</span></div>
      <div class="cr-field"><label>Page vers laquelle rediriger au clic</label>
        <select id="cr-s-target">${CR_MSG_TARGETS.filter(t => t.key).map(t => `<option value="${t.key}" ${editing && editing.target === t.key ? 'selected' : ''}>${t.label}</option>`).join('')}</select>
      </div>
      <button class="cr-add-btn" id="cr-s-add">${editing ? '💾 Enregistrer les modifications' : '+ Ajouter cette diapositive'}</button>
      ${editing ? `<button class="cr-cancel-edit-btn" id="cr-s-cancel-edit">Annuler la modification</button>` : ''}

      <div class="cr-section-title">Brouillons en cours (${crSlides.length})</div>
      <div class="cr-draft-list" id="cr-s-list"></div>
      ${crSlides.length ? `
      <div class="cr-export-zone">
        <button class="cr-export-btn" id="cr-s-export">📋 Copier le code</button>
        <button class="cr-clear-btn" id="cr-s-clear">🗑️ Vider les brouillons</button>
      </div>
      <div class="cr-code-box" id="cr-s-code" style="display:none;"></div>
      <div class="cr-copy-note" id="cr-s-copy-note"></div>` : `<p class="cr-empty-note">Rien pour l'instant, les diapositives ajoutées ici apparaissent tout de suite dans le carrousel de l'accueil.</p>`}
    `;

    document.getElementById('cr-s-add').addEventListener('click', () => {
      const title = document.getElementById('cr-s-title').value.trim();
      const sub = document.getElementById('cr-s-sub').value.trim();
      const img = document.getElementById('cr-s-img').value.trim();
      const target = document.getElementById('cr-s-target').value;
      if (!title || !img) { alert('Le titre et le nom du fichier image sont nécessaires.'); return; }

      if (crEditingSlideKey) {
        const item = crSlides.find(s => s.key === crEditingSlideKey);
        item.title = title; item.sub = sub; item.img = img; item.target = target;
        crEditingSlideKey = null;
      } else {
        let key = 'slide-' + crSlug(title);
        let n = 2;
        while (crSlides.some(s => s.key === key)) { key = 'slide-' + crSlug(title) + '-' + n; n++; }
        crSlides.push({ key, img, title, sub, target });
      }
      crSave(CR_DRAFT_SLIDES_KEY, crSlides);
      crReturnAfterReload();
    });

    const cancelBtn = document.getElementById('cr-s-cancel-edit');
    if (cancelBtn) cancelBtn.addEventListener('click', () => { crEditingSlideKey = null; crRenderCarouselTab(); });

    crRenderSlideDraftList();

    const exportBtn = document.getElementById('cr-s-export');
    if (exportBtn) exportBtn.addEventListener('click', () => crExport('slides'));
    const clearBtn = document.getElementById('cr-s-clear');
    if (clearBtn) clearBtn.addEventListener('click', () => {
      if (!confirm("Vider tous les brouillons de diapositives ? Ne fais ça qu'une fois le code déjà collé dans carousel.js.")) return;
      crSlides = [];
      crEditingSlideKey = null;
      crSave(CR_DRAFT_SLIDES_KEY, crSlides);
      crReturnAfterReload();
    });
  }

  function crRenderSlideDraftList() {
    const list = document.getElementById('cr-s-list');
    if (!list) return;
    if (!crSlides.length) { list.innerHTML = ''; return; }
    list.innerHTML = crSlides.map(s => `
      <div class="cr-draft-item">
        <div class="cr-draft-item-top"><div class="cr-draft-item-title">${s.title}</div></div>
        <div class="cr-draft-item-sub">${s.sub}<br>Image : images/carrousel/${s.img}<br>Lien vers : ${s.target}</div>
        <div class="cr-draft-item-actions">
          <button class="cr-mini-btn" data-cr-edit-slide="${s.key}">✏️ Modifier</button>
          <button class="cr-mini-btn cr-danger" data-cr-del-slide="${s.key}">Supprimer</button>
        </div>
      </div>`).join('');

    list.querySelectorAll('[data-cr-edit-slide]').forEach(btn => {
      btn.addEventListener('click', () => { crEditingSlideKey = btn.dataset.crEditSlide; crRenderCarouselTab(); });
    });
    list.querySelectorAll('[data-cr-del-slide]').forEach(btn => {
      btn.addEventListener('click', () => {
        crSlides = crSlides.filter(s => s.key !== btn.dataset.crDelSlide);
        if (crEditingSlideKey === btn.dataset.crDelSlide) crEditingSlideKey = null;
        crSave(CR_DRAFT_SLIDES_KEY, crSlides);
        crReturnAfterReload();
      });
    });
  }

  /* ---------- Onglet Pétitions : documentation + état actuel ---------- */
  function crPetitionReadJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || '') || fallback; } catch (e) { return fallback; }
  }
  function crPetitionFlag(key) {
    try { return localStorage.getItem(key) === '1'; } catch (e) { return false; }
  }
  function crPetitionDuration(ms) {
    if (ms <= 0) return 'maintenant';
    const totalMinutes = Math.ceil(ms / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return hours ? `${hours} h${minutes ? ` ${minutes} min` : ''}` : `${minutes} min`;
  }

  function crRenderPetitionsTab() {
    const body = document.getElementById('cr-body');
    const now = Date.now();
    const rawUsage = crPetitionReadJson('cannellePetitionsHackUsage', { count: 0, cooldownUntil: 0 });
    const hackCooldownLeft = Math.max(0, Number(rawUsage.cooldownUntil || 0) - now);
    const attemptsUsed = hackCooldownLeft > 0 ? 3 : Math.max(0, Math.min(3, Number(rawUsage.count || 0)));
    const attemptsLeft = hackCooldownLeft > 0 ? 0 : 3 - attemptsUsed;
    const popupPauseUntil = Number((() => { try { return localStorage.getItem('cannellePetitionsExploitCooldown') || 0; } catch (e) { return 0; } })());
    const popupPauseLeft = Math.max(0, popupPauseUntil - now);
    const signed = crPetitionReadJson('cannellePetitionsSigned', []);
    const accounts = crPetitionReadJson('cannellePetitionsExtraAccounts', {});
    const liveTicks = crPetitionReadJson('cannellePetitionsLiveTicks', {});
    const generatedAccounts = Object.values(accounts).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);
    const liveSignatures = Object.values(liveTicks).reduce((sum, value) => sum + (Number(value) || 0), 0);
    const introDone = crPetitionFlag('cannellePetitionsExploitIntroDone');
    const intrusion = crPetitionReadJson('cannellePetitionsHackV2', { totals: {}, publishAt: 0 });
    const hackedSignatures = generatedAccounts + Object.values(intrusion.totals || {}).reduce((sum, value) => sum + (Number(value) || 0), 0);
    const intrusionPublication = Number(intrusion.publishAt) > 0 ? new Date(intrusion.publishAt).toLocaleString('fr-FR') : null;
    const retakeDefaults = { goal: 60, daysToComplete: 1, daysUntilAvailable: 2 };
    let retakeCfg = retakeDefaults;
    try {
      const saved = JSON.parse(localStorage.getItem('cannelleExamRetakePetitionConfig') || 'null');
      if (saved && typeof saved === 'object') retakeCfg = Object.assign({}, retakeDefaults, saved);
    } catch (e) { /* silencieux */ }

    const alertPetitions = [
      { key: 'canari-disparu', alertKey: 'alerte-canari', label: 'Enquête sur le canari disparu', defaults: { goal: 16000, daysToComplete: 21, delayDays: 1 } },
      { key: 'enquete-snow-tenerife', alertKey: 'alerte-chien-tenerife', label: 'Enquête sur le chien à Tenerife', defaults: { goal: 25000, daysToComplete: 7, delayDays: 1 } }
    ].map(entry => {
      let cfg = entry.defaults;
      try {
        const saved = JSON.parse(localStorage.getItem(`cannelleAlertPetitionConfig-${entry.key}`) || 'null');
        if (saved && typeof saved === 'object') cfg = Object.assign({}, entry.defaults, saved);
      } catch (e) { /* silencieux */ }
      let closedAt = null;
      try { closedAt = parseInt(localStorage.getItem(`cannelleAlerteClosedAt-${entry.alertKey}`) || '', 10) || null; } catch (e) { /* silencieux */ }
      return Object.assign({}, entry, { cfg, closedAt });
    });

    const petitionRules = [
      ['Nuggets gratuits', '50 000', '3/h', '50', 'ouverte'],
      ['Sirènes interdites', '20 000', '1,5/h', '4 000', 'ouverte'],
      ['Mandat ONU', '15 000', '1/h', '50', 'ouverte'],
      ['Eau interdite', '12 000', '0,8/h', '2 500', '25/11/2026'],
      ['Nobel Shelby', '18 000', '1,2/h', '4 000', '27/11/2026'],
      ['Sieste obligatoire', '25 000', '2/h', '3 500', 'ouverte'],
      ['Poulet officiel', '30 000', '2,5/h', '4 200', 'ouverte']
    ];

    body.innerHTML = `
      <div class="cr-special-petition">
        <div class="cr-special-petition-tag">⭐ Pétition spéciale</div>
        <div class="cr-info-card-title" style="margin-bottom:4px;">Rattrapage de l'examen du Quiz</div>
        <p style="color:#6B5142; font-size:.74rem; line-height:1.55; margin:0 0 6px;">Contrairement aux autres, cette pétition n'a pas de date d'ouverture fixe que tu contrôles ici : elle apparaît d'elle-même, uniquement si un joueur a passé l'examen final du Quiz sans décrocher la meilleure mention. Tu peux seulement régler sa vitesse une fois qu'elle est apparue.</p>
        <div class="cr-special-petition-fields">
          <div class="cr-special-petition-field">
            <label>Signatures nécessaires</label>
            <input type="number" id="cr-retake-goal" min="1" value="${retakeCfg.goal}">
          </div>
          <div class="cr-special-petition-field">
            <label>Jours visés pour se remplir</label>
            <input type="number" id="cr-retake-days-complete" min="0.1" step="0.1" value="${retakeCfg.daysToComplete}">
          </div>
          <div class="cr-special-petition-field">
            <label>Jours avant de devenir disponible</label>
            <input type="number" id="cr-retake-days-available" min="0" value="${retakeCfg.daysUntilAvailable}">
          </div>
        </div>
        <button class="cr-mini-btn" id="cr-retake-save">Enregistrer ces réglages</button>
        <button class="cr-mini-btn" id="cr-retake-force100" style="margin-top:6px;">⚡ Forcer à 100% maintenant (test)</button>
      </div>
      ${alertPetitions.map(ap => `
      <div class="cr-special-petition">
        <div class="cr-special-petition-tag">⭐ Pétition spéciale</div>
        <div class="cr-info-card-title" style="margin-bottom:4px;">${ap.label}</div>
        <p style="color:#6B5142; font-size:.74rem; line-height:1.55; margin:0 0 6px;">Cette pétition n'existe que si l'alerte correspondante a été fermée (témoignage envoyé ou passé). ${ap.closedAt ? `<strong>Alerte déjà fermée</strong> sur ce navigateur, le ${new Date(ap.closedAt).toLocaleString('fr-FR')}.` : "Alerte pas encore fermée sur ce navigateur : la pétition n'apparaît nulle part pour l'instant."}</p>
        <div class="cr-special-petition-fields">
          <div class="cr-special-petition-field">
            <label>Signatures nécessaires</label>
            <input type="number" min="1" id="cr-ap-goal-${ap.key}" value="${ap.cfg.goal}">
          </div>
          <div class="cr-special-petition-field">
            <label>Jours visés pour se remplir</label>
            <input type="number" min="0.1" step="0.1" id="cr-ap-days-complete-${ap.key}" value="${ap.cfg.daysToComplete}">
          </div>
          <div class="cr-special-petition-field">
            <label>Jours avant de devenir disponible</label>
            <input type="number" min="0" id="cr-ap-delay-${ap.key}" value="${ap.cfg.delayDays}">
          </div>
        </div>
        <button class="cr-mini-btn" data-cr-ap-save="${ap.key}">Enregistrer ces réglages</button>
        <button class="cr-mini-btn" data-cr-ap-force100="${ap.key}" style="margin-top:6px;">⚡ Forcer à 100% maintenant (test)</button>
      </div>`).join('')}
      <div class="cr-section-title">État actuel</div>
      <p class="cr-petition-intro">Ce tableau décrit les réglages réellement appliqués par le système de pétitions et la progression enregistrée sur ce navigateur.</p>
      <div class="cr-info-grid">
        <div class="cr-info-stat"><span class="cr-info-stat-label">Pétitions signées</span><span class="cr-info-stat-value">${Array.isArray(signed) ? signed.length : 0}</span></div>
        <div class="cr-info-stat"><span class="cr-info-stat-label">Signatures de l’inconnu</span><span class="cr-info-stat-value">${hackedSignatures.toLocaleString('fr-FR')}</span></div>
        <div class="cr-info-stat"><span class="cr-info-stat-label">Signatures directes</span><span class="cr-info-stat-value">${liveSignatures}</span></div>
        <div class="cr-info-stat"><span class="cr-info-stat-label">Piratages restants</span><span class="cr-info-stat-value">${attemptsLeft} / 3</span></div>
      </div>

      <div class="cr-section-title">Progression des signatures</div>
      <div class="cr-info-card">
        <div class="cr-info-card-title">Progression de fond, même site fermé</div>
        <p>Les compteurs utilisent le temps réel écoulé et continuent donc d'avancer lorsque le site n'est pas ouvert. Cette progression tourne à <strong>50 % de la vitesse d'origine</strong>. Sur la page Pétitions, les signatures « en direct » s'ajoutent en plus.</p>
        <table class="cr-petition-table">
          <thead><tr><th>Pétition</th><th>Objectif</th><th>Fond</th><th>Réserve</th><th>Ouverture</th></tr></thead>
          <tbody>${petitionRules.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
        <ul>
          <li>La « réserve » est l'écart que la progression de fond ne peut pas combler seule.</li>
          <li>Les signatures en direct peuvent monter jusqu'à une signature avant l'objectif ; la dernière doit venir d'une action réelle.</li>
          <li>Le compteur est toujours plafonné exactement à l'objectif et ne peut jamais le dépasser.</li>
        </ul>
      </div>
      <div class="cr-info-card">
        <div class="cr-info-card-title">Signatures en direct sur la page</div>
        <ul>
          <li>Chaque pétition possède son propre minuteur et sa propre popularité.</li>
          <li>Délai de base : <strong>8 secondes à 2 minutes</strong>, ensuite accéléré ou ralenti par une popularité comprise entre ×0,5 et ×2,5.</li>
          <li>Quantité par arrivée : 1 signature dans 78 % des cas, 2 dans 14 %, 3 dans 5 % et 5 dans 3 %.</li>
          <li>Ces arrivées ne fonctionnent que lorsque l'onglet Pétitions est ouvert et se mettent en pause sur la pétition en cours de piratage.</li>
        </ul>
      </div>

      <div class="cr-section-title">Notifications de signatures</div>
      <div class="cr-info-card">
        <div class="cr-info-card-title">Notification « prénom vient de signer »</div>
        <ul>
          <li>55 % des notifications arrivent après <strong>15 à 45 secondes</strong>.</li>
          <li>30 % arrivent après <strong>50 secondes à 1 min 55</strong>.</li>
          <li>15 % arrivent après <strong>2 min 05 à 3 min 40</strong>.</li>
          <li>240 prénoms uniques sont tirés sans répétition avant de recommencer la liste.</li>
          <li>Aucune ville n'est affichée. Les notifications ne paraissent que sur l'onglet Pétitions.</li>
        </ul>
      </div>

      <div class="cr-section-title">Inconnu et piratage</div>
      <div class="cr-info-card">
        <div class="cr-info-card-title">Conditions d'apparition</div>
        <ul>
          <li>Le message est autorisé uniquement dans le détail d'une pétition déjà signée et encore incomplète.</li>
          <li>Il apparaît environ 1 seconde après une nouvelle signature, ou 2 secondes après l'ouverture du détail d'une pétition déjà signée.</li>
          <li>Un contrôle de secours est effectué toutes les 15 secondes.</li>
          <li>Il est masqué immédiatement en quittant le détail et ne peut jamais apparaître sur la grille générale.</li>
        </ul>
      </div>
      <div class="cr-info-card">
        <div class="cr-info-card-title">Séquence des trois messages</div>
        <p>Le message initial et ses deux relances, espacées de 2 secondes, forment une séquence unique. Dès qu'elle a été acceptée ou refusée trois fois, elle est mémorisée et ne recommence plus, même après rechargement. Les propositions ultérieures sont isolées ; les fermer impose une pause de 5 minutes.</p>
        <span class="cr-info-pill ${introDone ? '' : 'off'}">${introDone ? 'Séquence déjà consommée' : 'Séquence encore disponible'}</span>
      </div>
      <div class="cr-info-card">
        <div class="cr-info-card-title">Tentatives et temps d'attente</div>
        <ul>
          <li>Le service peut être utilisé <strong>3 fois de suite maximum</strong>, toutes pétitions confondues.</li>
          <li>Une tentative est comptée au clic sur « Lancer l'intrusion ».</li>
          <li>Après un échec, le prochain message revient après environ <strong>2,1 secondes</strong>, s'il reste une tentative.</li>
          <li>Après la troisième tentative, l'inconnu disparaît pendant <strong>1 heure</strong>, puis le compteur revient automatiquement à 3.</li>
          <li>Le sélecteur va de 1 à 10 % de l’objectif total. Une réussite ajoute directement les signatures, arrondies à l’unité et plafonnées au nombre restant.</li>
        </ul>
        <span class="cr-info-pill ${attemptsLeft ? '' : 'off'}">${hackCooldownLeft > 0 ? `Retour de l'inconnu dans ${crPetitionDuration(hackCooldownLeft)}` : `${attemptsLeft} tentative${attemptsLeft > 1 ? 's' : ''} disponible${attemptsLeft > 1 ? 's' : ''}`}</span>
        ${popupPauseLeft > 0 ? `<span class="cr-info-pill off" style="margin-left:5px;">Proposition masquée encore ${crPetitionDuration(popupPauseLeft)}</span>` : ''}
      </div>
      <div class="cr-info-card">
        <div class="cr-info-card-title">Transfert automatique et article de presse</div>
        <p>Plus de comptes à créer, de signatures à tracer ni de paiement express. Après une réussite, une animation montre les comptes transmettre leurs signatures. Le gain est sauvegardé avant l’animation, même si tu la fermes.</p>
        <p>La première tentative lancée programme une seule actualité sur inconnu_92 pour le lendemain, à une heure aléatoire entre 08h00 et 22h59. L’heure reste la même après rechargement et les tentatives suivantes ne la repoussent pas.</p>
        <span class="cr-info-pill ${intrusionPublication ? '' : 'off'}">${intrusionPublication ? `Article ${intrusion.publishAt <= now ? 'publié' : 'prévu'} le ${intrusionPublication}` : 'Article en attente d’une première intrusion'}</span>
      </div>
      <button class="cr-info-refresh" id="cr-petition-refresh">↻ Actualiser les informations</button>
    `;
    document.getElementById('cr-petition-refresh').addEventListener('click', crRenderPetitionsTab);
    document.getElementById('cr-retake-save').addEventListener('click', () => {
      const goal = Math.max(1, parseInt(document.getElementById('cr-retake-goal').value, 10) || retakeDefaults.goal);
      const daysToComplete = Math.max(0.1, parseFloat(document.getElementById('cr-retake-days-complete').value) || retakeDefaults.daysToComplete);
      const daysUntilAvailable = Math.max(0, parseInt(document.getElementById('cr-retake-days-available').value, 10) || 0);
      try {
        localStorage.setItem('cannelleExamRetakePetitionConfig', JSON.stringify({ goal, daysToComplete, daysUntilAvailable }));
      } catch (e) {
        alert("Impossible d'enregistrer ces réglages sur ce navigateur.");
        return;
      }
      alert("Réglages enregistrés. Ils s'appliqueront au prochain chargement de la page (rafraîchis l'onglet Pétitions si elle est déjà apparue).");
      crRenderPetitionsTab();
    });
    document.getElementById('cr-retake-force100').addEventListener('click', () => {
      if (typeof window.cannelleForcePetitionTo100 !== 'function') {
        alert("Cette fonction n'est pas disponible (petition.js doit être chargé).");
        return;
      }
      window.cannelleForcePetitionTo100('rattrapage-examen-quiz');
      alert("La pétition est à 100%. Le déverrouillage de l'examen et le message associé sont programmés (voir le délai réglé au-dessus) — avance le temps pour les recevoir.");
      crRenderPetitionsTab();
    });
    document.querySelectorAll('[data-cr-ap-save]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.crApSave;
        const entry = alertPetitions.find(a => a.key === key);
        const goal = Math.max(1, parseInt(document.getElementById(`cr-ap-goal-${key}`).value, 10) || entry.defaults.goal);
        const daysToComplete = Math.max(0.1, parseFloat(document.getElementById(`cr-ap-days-complete-${key}`).value) || entry.defaults.daysToComplete);
        const delayDays = Math.max(0, parseInt(document.getElementById(`cr-ap-delay-${key}`).value, 10) || 0);
        try {
          localStorage.setItem(`cannelleAlertPetitionConfig-${key}`, JSON.stringify({ goal, daysToComplete, delayDays }));
        } catch (e) {
          alert("Impossible d'enregistrer ces réglages sur ce navigateur.");
          return;
        }
        alert("Réglages enregistrés. Ils s'appliqueront au prochain chargement de la page.");
        crRenderPetitionsTab();
      });
    });
    document.querySelectorAll('[data-cr-ap-force100]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.crApForce100;
        if (typeof window.cannelleForcePetitionTo100 !== 'function') {
          alert("Cette fonction n'est pas disponible (petition.js doit être chargé).");
          return;
        }
        window.cannelleForcePetitionTo100(key);
        alert("Pétition forcée à 100%.");
        crRenderPetitionsTab();
      });
    });
  }

  /* ---------- Onglet Actualité (point d'entrée unique vers le panneau
     de programmation des articles, qui vit dans blog.js) ---------- */
  function crRenderActualiteTab() {
    const body = document.getElementById('cr-body');
    body.innerHTML = `
      <div class="cr-section-title">Programmation de l'actualité</div>
      <p class="cr-empty-note" style="margin-bottom:12px;">Choisis, pour chaque article déjà écrit, s'il apparaît dès la première connexion, après un délai, ou seulement après une action précise sur le site (un "bloc spécial").</p>
      <button class="cr-add-btn" id="cr-open-blog-admin">📰 Ouvrir le panneau de l'actualité</button>
    `;
    document.getElementById('cr-open-blog-admin').addEventListener('click', () => {
      if (typeof window.cannelleOpenBlogAdmin !== 'function') {
        alert("Ce panneau n'est pas disponible (blog.js doit être chargé).");
        return;
      }
      window.cannelleOpenBlogAdmin();
    });
  }

  /* ---------- Onglet Réseau (point d'entrée unique vers le panneau des
     publications de Cannelle, + programmation de sa photo de profil) ---------- */
  function crRenderReseauTab() {
    const body = document.getElementById('cr-body');
    const schedule = typeof window.cannelleGetAvatarSchedule === 'function' ? window.cannelleGetAvatarSchedule() : [];
    body.innerHTML = `
      <div class="cr-section-title">Publications de Cannelle</div>
      <p class="cr-empty-note" style="margin-bottom:12px;">Création de posts, calendrier de publication, réglages du simulateur : tout ça vit dans un panneau dédié, plus complet que ce qui tiendrait ici.</p>
      <button class="cr-add-btn" id="cr-open-reseau-admin">📣 Ouvrir le panneau des publications</button>

      <div class="cr-section-title" style="margin-top:22px;">Photo de profil</div>
      <p class="cr-empty-note" style="margin-bottom:12px;">Programme les changements de photo "dans X jours à partir d'aujourd'hui" — pratique pour préparer plusieurs changements à l'avance, sans attendre les vraies dates.</p>
      <div class="cr-draft-list">
        ${schedule.length ? schedule.map((s, i) => `
        <div class="cr-draft-item">
          <div class="cr-draft-item-top">
            <div class="cr-draft-item-title">${s.file}</div>
            <button class="cr-mini-btn cr-danger" data-cr-avatar-remove="${i}">🗑 Retirer</button>
          </div>
          <div class="cr-draft-item-sub">Prend effet le ${new Date(s.atTimestamp).toLocaleString('fr-FR')}.</div>
        </div>`).join('') : `<p class="cr-empty-note">Aucun changement programmé pour l'instant : la photo suit encore le calendrier par défaut.</p>`}
      </div>
      <div class="cr-special-petition-fields" style="margin-top:12px;">
        <div class="cr-special-petition-field"><label>Dans combien de jours</label><input type="number" min="0" id="cr-avatar-days" placeholder="Ex. 7"></div>
        <div class="cr-special-petition-field"><label>Nom du fichier photo</label><input type="text" id="cr-avatar-file" placeholder="Ex. avatar-cannelle-02.png"></div>
      </div>
      <button class="cr-add-btn" id="cr-avatar-add">+ Programmer ce changement</button>
      <p class="cr-empty-note" style="margin-top:10px;">Les fichiers se déposent dans <code>images/reseau/</code>, comme les photos de profil déjà en place.</p>
    `;
    document.getElementById('cr-open-reseau-admin').addEventListener('click', () => {
      if (typeof window.cannelleOpenReseauAdmin !== 'function') {
        alert("Ce panneau n'est pas disponible (reseau.js doit être chargé, et l'onglet Réseau du site doit avoir déjà été ouvert une fois pendant cette session).");
        return;
      }
      window.cannelleOpenReseauAdmin();
    });
    document.getElementById('cr-avatar-add').addEventListener('click', () => {
      const days = parseInt(document.getElementById('cr-avatar-days').value, 10);
      const file = document.getElementById('cr-avatar-file').value.trim();
      if (isNaN(days) || days < 0) { alert('Indique un nombre de jours valide.'); return; }
      if (!file) { alert('Indique le nom du fichier photo.'); return; }
      if (typeof window.cannelleAddAvatarChange !== 'function') {
        alert("Cette fonction n'est pas disponible (reseau.js doit être chargé).");
        return;
      }
      window.cannelleAddAvatarChange(days, file);
      crRenderReseauTab();
    });
    body.querySelectorAll('[data-cr-avatar-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (typeof window.cannelleRemoveAvatarChange === 'function') window.cannelleRemoveAvatarChange(parseInt(btn.dataset.crAvatarRemove, 10));
        crRenderReseauTab();
      });
    });
  }

  /* ---------- Onglet Outils (raccourcis de test, jamais côté visiteuse) ---------- */
  /* ---------- Onglet Alertes (avis de recherche / à témoin) ---------- */
  function crRenderAlertesTab() {
    const body = document.getElementById('cr-body');
    const alertConfigs = typeof window.cannelleGetAlertConfigs === 'function' ? window.cannelleGetAlertConfigs() : [];
    body.innerHTML = `
      <div class="cr-section-title">Messages d'alerte</div>
      <p class="cr-empty-note" style="margin-bottom:12px;">Ce sont de vrais réglages, pas des raccourcis de test : ils décident si et quand ces messages apparaissent vraiment pour une visiteuse.</p>
      <div class="cr-draft-list">
        ${alertConfigs.length ? alertConfigs.map(a => `
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">${a.title}</div>
          <div class="cr-draft-item-sub">Apparaît une seule fois par visiteuse, pendant qu'elle est sur le site (pas dans la boîte de messages), au moment défini ci-dessous. ${a.alreadyShown ? '<strong>Déjà vue sur ce navigateur.</strong>' : 'Pas encore vue sur ce navigateur.'}</div>
          <div class="cr-special-petition-fields" style="margin:10px 0;">
            <div class="cr-special-petition-field">
              <label>Apparaît à partir de la session n°</label>
              <input type="number" min="1" id="cr-alert-session-${a.key}" value="${a.config.afterSession}">
            </div>
            <div class="cr-special-petition-field">
              <label>Minutes après le début de la session</label>
              <input type="number" min="0" id="cr-alert-delay-${a.key}" value="${a.config.delayMinutes}">
            </div>
          </div>
          <label style="display:flex; align-items:center; gap:7px; font-size:.78rem; font-weight:800; color:#6B5142; margin-bottom:10px;">
            <input type="checkbox" id="cr-alert-enabled-${a.key}" ${a.config.enabled ? 'checked' : ''}> Activée
          </label>
          <div class="cr-draft-item-actions">
            <button class="cr-mini-btn" data-cr-alert-save="${a.key}">💾 Enregistrer</button>
            <button class="cr-mini-btn" data-cr-alert-preview="${a.key}">👀 Voir maintenant</button>
            <button class="cr-mini-btn" data-cr-alert-reset="${a.key}">↺ Marquer comme jamais vue</button>
          </div>
        </div>`).join('') : `<p class="cr-empty-note">Aucune alerte disponible (alerte.js doit être chargé).</p>`}
      </div>
    `;
    document.querySelectorAll('[data-cr-alert-save]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.crAlertSave;
        if (typeof window.cannelleSetAlertConfig !== 'function') {
          alert("Cette fonction n'est pas disponible (alerte.js doit être chargé).");
          return;
        }
        const enabled = document.getElementById(`cr-alert-enabled-${key}`).checked;
        const afterSession = Math.max(1, parseInt(document.getElementById(`cr-alert-session-${key}`).value, 10) || 1);
        const delayMinutes = Math.max(0, parseInt(document.getElementById(`cr-alert-delay-${key}`).value, 10) || 0);
        window.cannelleSetAlertConfig(key, { enabled, afterSession, delayMinutes });
        alert("Réglages enregistrés. Ils s'appliquent au prochain chargement de la page.");
        crRenderAlertesTab();
      });
    });
    document.querySelectorAll('[data-cr-alert-preview]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.crAlertPreview;
        if (typeof window.cannelleForceShowAlert !== 'function') {
          alert("Cette fonction n'est pas disponible (alerte.js doit être chargé).");
          return;
        }
        window.cannelleForceShowAlert(key);
      });
    });
    document.querySelectorAll('[data-cr-alert-reset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.crAlertReset;
        if (typeof window.cannelleResetAlert !== 'function') {
          alert("Cette fonction n'est pas disponible (alerte.js doit être chargé).");
          return;
        }
        window.cannelleResetAlert(key);
        alert('Cette alerte pourra réapparaître (selon ses réglages) comme si elle n\'avait jamais été vue.');
        crRenderAlertesTab();
      });
    });
  }

  /* ---------- Onglet Chat live ("Parler à Cannelle en direct") ---------- */
  function crRenderChatTab() {
    const body = document.getElementById('cr-body');
    body.innerHTML = `
      <div class="cr-section-title">Aperçu du rendez-vous</div>
      <p class="cr-empty-note" style="margin-bottom:12px;">Cale (ou crée si besoin) un rendez-vous "Parler à Cannelle en direct" pour très bientôt, pour voir tout de suite l'attente, la bulle, puis le réveil de Cannelle, sans avoir à vraiment réserver ni attendre.</p>
      <div class="cr-special-petition-fields" style="margin-bottom:10px;">
        <div class="cr-special-petition-field">
          <label>Dans combien de secondes</label>
          <input type="number" min="3" id="cr-chat-seconds" value="10">
        </div>
      </div>
      <div class="cr-draft-item-actions" style="margin-bottom:22px;">
        <button class="cr-mini-btn" id="cr-chat-force-soon">👀 Lancer l'aperçu</button>
      </div>

      <div class="cr-section-title">Message "30 minutes avant"</div>
      <p class="cr-empty-note" style="margin-bottom:12px;">Envoie tout de suite, dans la boîte de messages, un aperçu du 1er message de rappel.</p>
      <div class="cr-draft-item-actions" style="margin-bottom:22px;">
        <button class="cr-mini-btn" id="cr-chat-preview-30">✉️ Recevoir ce message maintenant</button>
      </div>

      <div class="cr-section-title">Message "5 minutes avant"</div>
      <p class="cr-empty-note" style="margin-bottom:12px;">Envoie tout de suite le 2e message, avec son vrai bouton "Rejoindre le chat" — recale automatiquement le rendez-vous à vraiment 5 minutes à partir de maintenant, pour que cliquer sur ce bouton ouvre bien le panneau d'attente (pas la conversation directement).</p>
      <div class="cr-draft-item-actions" style="margin-bottom:22px;">
        <button class="cr-mini-btn" id="cr-chat-preview-5">✉️ Recevoir ce message maintenant</button>
      </div>

      <div class="cr-section-title">Chrono de la conversation</div>
      <p class="cr-empty-note" style="margin-bottom:12px;">Pendant que tu es en pleine conversation avec Cannelle (panneau de chat ouvert), passe directement le chrono des 10 minutes à "Écoulé", pour voir tout de suite le rendu de fin de session sans attendre.</p>
      <div class="cr-draft-item-actions">
        <button class="cr-mini-btn" id="cr-chat-skip-timer">⏩ Passer le chrono directement</button>
      </div>
    `;
    document.getElementById('cr-chat-force-soon').addEventListener('click', () => {
      if (typeof window.cannelleTalkForceSlotSoon !== 'function') {
        alert("Cette fonction n'est pas disponible (cannelle-talk-chat.js doit être chargé).");
        return;
      }
      const seconds = parseInt(document.getElementById('cr-chat-seconds').value, 10) || 10;
      const res = window.cannelleTalkForceSlotSoon(seconds);
      if (typeof window.cannelleTalkOpenFromMessage === 'function' && res && res.orderId) {
        window.cannelleTalkOpenFromMessage(res.orderId);
      }
    });
    document.getElementById('cr-chat-preview-30').addEventListener('click', () => {
      if (typeof window.cannelleTalkPreviewReminder30 !== 'function') {
        alert("Cette fonction n'est pas disponible (cannelle-talk-chat.js doit être chargé).");
        return;
      }
      window.cannelleTalkPreviewReminder30();
      alert('Le message des 30 minutes arrive dans la boîte de messages dans une seconde.');
    });
    document.getElementById('cr-chat-preview-5').addEventListener('click', () => {
      if (typeof window.cannelleTalkPreviewReminder5 !== 'function') {
        alert("Cette fonction n'est pas disponible (cannelle-talk-chat.js doit être chargé).");
        return;
      }
      const ok = window.cannelleTalkPreviewReminder5();
      if (!ok) {
        alert("Cette fonction n'est pas disponible (cannelle-talk-chat.js doit être chargé).");
        return;
      }
      alert('Rendez-vous recalé à 5 minutes, et le message arrive dans la boîte de messages dans une seconde, avec son vrai bouton.');
    });
    document.getElementById('cr-chat-skip-timer').addEventListener('click', () => {
      if (typeof window.cannelleTalkSkipTimer !== 'function') {
        alert("Cette fonction n'est pas disponible (cannelle-talk-chat.js doit être chargé).");
        return;
      }
      const ok = window.cannelleTalkSkipTimer();
      if (!ok) {
        alert("Aucune conversation n'est ouverte en ce moment. Ouvre d'abord le panneau de chat, puis reviens cliquer ici.");
        return;
      }
    });
  }

  /* ---------- Onglet Quiz ---------- */
  function crRenderQuizTab() {
    const body = document.getElementById('cr-body');
    body.innerHTML = `
      <div class="cr-section-title">Examen final</div>
      <div class="cr-draft-list">
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">Réinitialiser</div>
          <div class="cr-draft-item-sub">Efface le résultat de l'examen final (normalement à tentative unique et définitif) pour pouvoir le repasser en test.</div>
          <div class="cr-draft-item-actions"><button class="cr-mini-btn" id="cr-t-reset-exam">🎓 Réinitialiser l'examen</button></div>
        </div>
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">Terminer instantanément (avec une mention choisie)</div>
          <div class="cr-draft-item-sub">Comme si tu venais de répondre à la toute dernière question, sans passer par les 100 questions chronométrées. Le vrai message de résultat est programmé normalement à 24h (avance le temps d'un jour pour le recevoir).</div>
          <div class="cr-draft-item-actions">
            <button class="cr-mini-btn" data-cr-finish-exam="30">🔴 Score &lt; 50 (pas de mention)</button>
            <button class="cr-mini-btn" data-cr-finish-exam="60">🟠 Mention Assez Bien</button>
            <button class="cr-mini-btn" data-cr-finish-exam="80">🟡 Mention Bien</button>
            <button class="cr-mini-btn" data-cr-finish-exam="95">🟢 Mention Très Bien</button>
          </div>
        </div>
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">Aperçu d'un rattrapage</div>
          <div class="cr-draft-item-sub">Rend l'examen "prêt à repasser" dans l'onglet Quiz tout de suite, avec les bons dialogues de 2ème tentative, sans avoir à vraiment refaire les 4 thèmes, les 15 jours de quiz quotidien, ni la pétition. Ne touche à aucune vraie progression.</div>
          <div class="cr-draft-item-actions"><button class="cr-mini-btn" id="cr-t-preview-retake">👀 Aperçu : rattrapage disponible</button></div>
        </div>
      </div>

      <div class="cr-section-title" style="margin-top:22px;">Progression</div>
      <div class="cr-draft-list">
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">Terminer un grand thème</div>
          <div class="cr-draft-item-sub">Termine instantanément toutes les questions restantes d'un thème (résultats tirés au hasard), pour tester le mode Revoir et l'écran de fin sans y répondre à la main.</div>
          <div class="cr-draft-item-actions">
            <select class="cr-mini-select" id="cr-t-finish-theme-select">
              <option value="animaux">Animaux</option>
              <option value="geographie">Géographie</option>
              <option value="genetique">Génétique &amp; origines</option>
              <option value="histoire">Histoire</option>
            </select>
            <button class="cr-mini-btn" id="cr-t-finish-theme">🏁 Terminer ce thème</button>
          </div>
        </div>
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">Quiz du jour</div>
          <div class="cr-draft-item-sub">Avance directement à l'avant-dernière question du palier en cours. Le prochain clic sur « Quiz du jour » tombe alors pile sur la question spéciale (dorée, bonus) de ce palier ; une fois récupérée, un nouveau clic ici te cale sur le palier suivant.</div>
          <div class="cr-draft-item-actions"><button class="cr-mini-btn" id="cr-t-quiz-penultimate">🏆 Aller à l'avant-dernière question</button></div>
        </div>
      </div>
    `;
    document.getElementById('cr-t-quiz-penultimate').addEventListener('click', () => {
      if (typeof window.cannelleQuizJumpToPalierPenultimate !== 'function') {
        alert("Cette fonction de test n'est pas disponible (quiz.js doit être chargé).");
        return;
      }
      const res = window.cannelleQuizJumpToPalierPenultimate();
      if (!res.ok && res.reason === 'all-done') {
        alert('Les 6 paliers ont déjà tous été récupérés, il n\u2019y a plus rien à avancer.');
      } else if (!res.ok && res.reason === 'already-there') {
        alert(`Déjà à l'avant-dernière question du palier à ${res.cpDay} jours, clique sur « Quiz du jour » pour obtenir la question spéciale.`);
      } else if (!res.ok && res.reason === 'past') {
        alert(`Le palier à ${res.cpDay} jours est déjà complet, ouvre l'onglet Quiz pour aller récupérer sa récompense.`);
      } else {
        alert(`C'est fait : encore une question (via « Quiz du jour ») et tu tombes sur la question spéciale du palier à ${res.cpDay} jours.`);
      }
    });
    document.getElementById('cr-t-reset-exam').addEventListener('click', () => {
      if (typeof window.cannelleQuizResetExam !== 'function') {
        alert("Cette fonction de test n'est pas disponible (quiz.js doit être chargé).");
        return;
      }
      if (!confirm("Effacer le résultat de l'examen final pour pouvoir le repasser ?")) return;
      window.cannelleQuizResetExam();
      alert("L'examen final a été réinitialisé, il peut être repassé.");
    });
    document.querySelectorAll('[data-cr-finish-exam]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (typeof window.cannelleQuizFinishExam !== 'function') {
          alert("Cette fonction de test n'est pas disponible (quiz.js doit être chargé).");
          return;
        }
        const score = parseInt(btn.dataset.crFinishExam, 10);
        const res = window.cannelleQuizFinishExam(score);
        if (!res.ok && res.reason === 'already-done') {
          alert("Un résultat d'examen existe déjà, réinitialise-le d'abord avec le bouton du dessus.");
          return;
        }
        alert(`Examen terminé avec un score de ${res.score}/100. Le message de résultat arrivera dans la boîte de messages dans 24h, avance le temps d'un jour pour le voir tout de suite.`);
      });
    });
    document.getElementById('cr-t-preview-retake').addEventListener('click', () => {
      if (typeof window.cannelleQuizPreviewRetake !== 'function') {
        alert("Cette fonction de test n'est pas disponible (quiz.js doit être chargé).");
        return;
      }
      window.cannelleQuizPreviewRetake();
      alert("C'est prêt : va dans l'onglet Quiz, l'examen final est affiché comme disponible, avec les dialogues d'une 2ème tentative.");
    });
    document.getElementById('cr-t-finish-theme').addEventListener('click', () => {
      if (typeof window.cannelleQuizFinishTheme !== 'function') {
        alert("Cette fonction de test n'est pas disponible (quiz.js doit être chargé).");
        return;
      }
      const key = document.getElementById('cr-t-finish-theme-select').value;
      const res = window.cannelleQuizFinishTheme(key);
      if (!res.ok && res.reason === 'already-done') {
        alert('Ce thème est déjà entièrement terminé, le mode Revoir est déjà débloqué pour lui.');
      } else if (res.ok) {
        alert(`Thème terminé : ${res.bestStreak} / ${res.total} de record de série. Le mode Revoir est débloqué.`);
      } else {
        alert("Thème inconnu.");
      }
    });
  }

  /* ---------- Onglet Tirage & Nuggets ---------- */
  function crRenderTirageTab() {
    const body = document.getElementById('cr-body');
    const balance = typeof window.cannelleGetNuggets === 'function' ? window.cannelleGetNuggets() : 0;
    body.innerHTML = `
      <div class="cr-section-title">Nuggets</div>
      <p class="cr-empty-note" style="margin-bottom:12px;">Solde actuel : ${balance.toLocaleString('fr-FR')} Nuggets.</p>
      <div class="cr-field"><label>Ajouter un montant précis</label><input type="number" id="cr-t-amount" min="0" placeholder="Ex. 5000"></div>
      <button class="cr-add-btn" id="cr-t-add-amount">+ Ajouter ce montant</button>
      <button class="cr-add-btn" id="cr-t-add-huge" style="margin-top:8px; background:#8B5A2B;">🍗 +1 000 000 Nuggets (argent à volonté)</button>

      <div class="cr-section-title" style="margin-top:22px;">Tirage</div>
      <div class="cr-draft-list">
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">Tirage gratuit</div>
          <div class="cr-draft-item-sub">Rend le tirage gratuit immédiatement disponible, sans attendre les 24h.</div>
          <div class="cr-draft-item-actions"><button class="cr-mini-btn" id="cr-t-reset-draw">🎁 Rendre disponible maintenant</button></div>
        </div>
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">Rareté du prochain tirage</div>
          <div class="cr-draft-item-sub">Force le tout prochain tirage (gratuit ou payant) à tomber sur cette rareté précise, pour vérifier l'apparence de chaque niveau sans dépendre du hasard. Se réinitialise après un seul tirage.</div>
          <div class="cr-draft-item-actions">
            <button class="cr-mini-btn" data-cr-force-rarity="commune">🔵 Commune</button>
            <button class="cr-mini-btn" data-cr-force-rarity="rare">🟡 Rare</button>
            <button class="cr-mini-btn" data-cr-force-rarity="epique">🟣 Épique</button>
            <button class="cr-mini-btn" data-cr-force-rarity="legendaire">🌈 Légendaire</button>
          </div>
        </div>
      </div>
      <p class="cr-empty-note" style="margin-top:14px;">Ces boutons servent uniquement à tester le site plus vite, ils n'apparaissent jamais côté visiteuse, et n'ont aucun effet sur les fichiers finaux.</p>
    `;
    document.getElementById('cr-t-add-amount').addEventListener('click', () => {
      const val = parseInt(document.getElementById('cr-t-amount').value, 10);
      if (!val || val <= 0) { alert('Indique un montant valide.'); return; }
      if (typeof window.cannelleEarnNuggets === 'function') window.cannelleEarnNuggets(val, 'Outil de test');
      crRenderTirageTab();
    });
    document.getElementById('cr-t-add-huge').addEventListener('click', () => {
      if (typeof window.cannelleEarnNuggets === 'function') window.cannelleEarnNuggets(1000000, 'Outil de test');
      crRenderTirageTab();
    });
    document.getElementById('cr-t-reset-draw').addEventListener('click', () => {
      try { localStorage.removeItem('cannelleDrawLastFreeAt'); } catch (e) { /* silencieux */ }
      alert('Le tirage gratuit est de nouveau disponible.');
    });
    const CR_RARITY_LABELS = { commune: 'Commune', rare: 'Rare', epique: 'Épique', legendaire: 'Légendaire' };
    body.querySelectorAll('[data-cr-force-rarity]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rarity = btn.dataset.crForceRarity;
        if (typeof window.cannelleDrawForceNextRarity !== 'function') {
          alert("Cette fonction de test n'est pas disponible (draw.js doit être chargé).");
          return;
        }
        window.cannelleDrawForceNextRarity(rarity);
        alert(`Le prochain tirage donnera un lot ${CR_RARITY_LABELS[rarity]}. Retourne sur la page Tirage et lance-le.`);
      });
    });
  }

  /* ============================================================
     5. EXPORT DU CODE (prêt à coller dans album.js)
     ============================================================ */

  function crFormatEntry(obj, kind) {
    if (kind === 'photos') {
      return `    { key: '${obj.key}', img: '${obj.img}', condition: "${obj.condition.replace(/"/g, '\\"')}" },`;
    }
    if (kind === 'wallpapers') {
      return `    { key: '${obj.key}', img: '${obj.img}', label: '${(obj.label || '').replace(/'/g, "\\'")}', condition: "${obj.condition.replace(/"/g, '\\"')}" },`;
    }
    if (kind === 'messages') {
      const linkStr = obj.link ? `{ target: '${obj.link.target}', label: '${(obj.link.label || '').replace(/'/g, "\\'")}' }` : 'null';
      const timingStr = obj.sessionDelayMinutes != null ? `sessionDelayMinutes: ${obj.sessionDelayMinutes}` : `scheduledAt: '${obj.scheduledAt}'`;
      return `    { key: '${obj.key}', ${timingStr}, text: "${obj.text.replace(/"/g, '\\"')}", img: '${obj.img || ''}', link: ${linkStr}, reward: ${obj.reward || 0}${obj.boosters ? `, boosters: ${obj.boosters}` : ''} },`;
    }
    // slides
    return `    { key: '${obj.key}', img: '${obj.img}', title: "${obj.title.replace(/"/g, '\\"')}", sub: "${(obj.sub || '').replace(/"/g, '\\"')}", target: '${obj.target}' },`;
  }

  const CR_EXPORT_TARGETS = { photos: { var: 'ALBUM_PHOTOS', file: 'album.js' }, wallpapers: { var: 'WALLPAPERS', file: 'album.js' }, messages: { var: 'CANNELLE_MESSAGES', file: 'messages.js' }, slides: { var: 'CAROUSEL_SLIDES', file: 'carousel.js' } };

  function crExport(kind) {
    const list = kind === 'photos' ? crPhotos : kind === 'wallpapers' ? crWallpapers : kind === 'messages' ? crMessages : crSlides;
    const code = list.map(o => crFormatEntry(o, kind)).join('\n');
    const prefix = kind === 'photos' ? 'p' : kind === 'wallpapers' ? 'w' : kind === 'messages' ? 'm' : 's';
    const box = document.getElementById(`cr-${prefix}-code`);
    const note = document.getElementById(`cr-${prefix}-copy-note`);
    box.textContent = code;
    box.style.display = 'block';

    const target = CR_EXPORT_TARGETS[kind];
    const finish = (msg) => { if (note) note.textContent = msg; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(
        () => finish(`Copié ! Colle ça dans ${target.var}, dans ${target.file}.`),
        () => finish('Copie automatique indisponible, sélectionne le texte ci-dessus à la main.')
      );
    } else {
      finish('Copie automatique indisponible, sélectionne le texte ci-dessus à la main.');
    }
  }

  /* ============================================================
     6. RETOUR APRÈS RECHARGEMENT
     Chaque changement de brouillon recharge la page (le moyen le
     plus simple et le plus sûr de forcer les autres fichiers à
     relire les brouillons, sans avoir à toucher à leur code de
     rendu interne). Ce petit repère rouvre automatiquement le
     panneau sur le bon onglet, et ramène sur la page Album pour
     Photos/Fonds d'écran (pour voir le résultat tout de suite),
     jamais pour Messages, qui n'est pas rattaché à une page.
     ============================================================ */

  // Outil de test réservé au mode créateur (jamais visible côté visiteuse) : remet le
  // site exactement comme lors d'une toute première connexion — compte compris, donc
  // l'écran de création de compte réapparaît. Ne touche JAMAIS aux brouillons du mode
  // créateur (ton travail en cours), uniquement à ce qu'une visiteuse aurait accumulé.
  // Affiche le décalage actuel de façon lisible (heure réelle par défaut).
  function crTimeOffsetLabel() {
    const offset = typeof window.cannelleGetTimeOffset === 'function' ? window.cannelleGetTimeOffset() : 0;
    if (!offset) return 'heure réelle';
    const totalHours = Math.round(offset / 3600000);
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    const parts = [];
    if (days > 0) parts.push(`${days} j`);
    if (hours > 0) parts.push(`${hours} h`);
    return `+${parts.join(' ') || '0 h'} par rapport à maintenant`;
  }

  function crResetAsFirstVisit() {
    if (!confirm("Tout effacer et repartir comme à la toute première connexion (compte compris) ? Tes brouillons du mode créateur ne seront PAS touchés. Cette action ne peut pas être annulée.")) return;
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.indexOf('cannelle') === 0 && k.indexOf('cannelleCreatorDraft') !== 0) {
        toRemove.push(k);
      }
    }
    toRemove.forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* silencieux */ } });
    try { sessionStorage.clear(); } catch (e) { /* silencieux */ }
    location.reload();
  }

  /* ---------- Onglet Univers ---------- */
  function crRenderUniversTab() {
    const body = document.getElementById('cr-body');
    body.innerHTML = `
      <div class="cr-section-title">🧭 Univers de Cannelle — outils de test</div>
      <p class="cr-empty-note">Ces outils servent uniquement à tester la scène plus vite, sans avoir à tout découvrir à la main. Jamais visibles côté visiteuse.</p>
      <button class="cr-add-btn" id="cr-univers-complete-btn">✅ Tout débloquer instantanément (jauge à 100 %)</button>
      <p class="cr-field-hint">Te redirige directement sur la scène pour voir la jauge pleine et la célébration de fin (récompenses comprises).</p>
      <button class="cr-mini-btn cr-danger" id="cr-univers-reset-btn" style="margin-top:10px; width:100%;">🔄 Réinitialiser la progression Univers</button>
    `;
    document.getElementById('cr-univers-complete-btn').addEventListener('click', crCompleteUniversNow);
    document.getElementById('cr-univers-reset-btn').addEventListener('click', crResetUniversProgress);
  }

  // Marque instantanément tous les objets et toutes leurs parties comme
  // découverts dans l'onglet Univers (jauge à 100 %), pour tester sans
  // attendre. Ne déclenche pas la célébration de fin ni ses récompenses.
  function crCompleteUniversNow() {
    if (typeof window.cannelleUniversUnlockAll !== 'function') {
      alert("Ouvre d'abord l'onglet Univers au moins une fois, puis réessaie.");
      return;
    }
    window.cannelleUniversUnlockAll();
    try { sessionStorage.setItem(CR_UNIVERS_JUMP_KEY, '1'); } catch (e) { /* silencieux */ }
    location.reload();
  }

  // Réinitialise uniquement la progression de l'onglet Univers (objets et
  // parties découverts par fiche.js), sans toucher au reste (album, quiz,
  // tirage...). Pratique pour retester la scène pendant qu'on trace des
  // contours, sans perdre le reste de ce qu'on a déjà débloqué ailleurs.
  function crResetUniversProgress() {
    if (!confirm("Réinitialiser uniquement la progression de l'onglet Univers (objets et parties découverts) ? Cette action ne peut pas être annulée.")) return;
    try { localStorage.removeItem('cannelle-univers-progress-v1'); } catch (e) { /* silencieux */ }
    try { localStorage.removeItem('cannelle-univers-parts-v1'); } catch (e) { /* silencieux */ }
    crReturnAfterReload();
  }

  function crReturnAfterReload() {
    try { sessionStorage.setItem(CR_RETURN_KEY, crActiveTab); } catch (e) { /* silencieux */ }
    location.reload();
  }

  let crReturnTab = null;
  try { crReturnTab = sessionStorage.getItem(CR_RETURN_KEY); } catch (e) { /* silencieux */ }
  if (crReturnTab) {
    try { sessionStorage.removeItem(CR_RETURN_KEY); } catch (e) { /* silencieux */ }
    crActiveTab = crReturnTab;
    document.addEventListener('DOMContentLoaded', () => {
      if (typeof navigateTo === 'function') {
        if (crActiveTab === 'photos' || crActiveTab === 'wallpapers') navigateTo('album');
        else if (crActiveTab === 'carousel') navigateTo('accueil');
      }
      crOverlay.classList.add('active');
      crRenderPanel();
    });
  }

  // Après "Tout débloquer instantanément" : direction l'onglet Univers,
  // panneau créateur fermé, pour voir la scène et la célébration de fin
  // sans rien devant.
  let crJumpToUnivers = false;
  try { crJumpToUnivers = sessionStorage.getItem(CR_UNIVERS_JUMP_KEY) === '1'; } catch (e) { /* silencieux */ }
  if (crJumpToUnivers) {
    try { sessionStorage.removeItem(CR_UNIVERS_JUMP_KEY); } catch (e) { /* silencieux */ }
    document.addEventListener('DOMContentLoaded', () => {
      if (typeof navigateTo === 'function') navigateTo('fiche');
    });
  }

})();
