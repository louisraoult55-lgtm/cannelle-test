/* ============================================================
   CANNELLE WORLD — BONUS DE CONNEXION QUOTIDIEN
   Fichier 100% autonome : injecte sa propre popup sur la page
   Accueil, une fois par jour, avec une jauge de 7 jours et une
   grosse récompense au 7ème jour. index.html et style.css n'ont
   jamais besoin d'être modifiés.

   ------------------------------------------------------------
   STATUT : première version fonctionnelle, à affiner ensemble
   (visuel simple pour l'instant, montants, design de la jauge,
   texte, tout est fait pour être facile à retoucher plus tard,
   voir les constantes tout en haut).
   ------------------------------------------------------------

   PRINCIPE :
   - Un seul passage par jour civil (pas par visite/rechargement).
   - Si le jour précédent (hier) a bien été validé : la série
     continue (+1). Sinon (un jour a été manqué) : la série
     repart à 1.
   - Jours 1 à 6 : petite récompense en Nuggets.
   - Jour 7 : grosse récompense.
   - Ce n'est PAS un cycle qui recommence indéfiniment : c'est une
     vraie récompense limitée à une semaine (7 jours calendaires à
     partir du tout premier jour disponible), qui disparaît pour de
     bon ensuite (voir bqWeekExpired) — le quiz du jour, lui, continue
     normalement au-delà.
   - Ne s'affiche que sur la page Accueil (là où la personne
     arrive normalement en ouvrant le site).

   API GLOBALE exposée pour d'autres fichiers (mode créateur,
   tests) :
     window.cannelleResetDailyStreak()   remet la série à zéro
     window.cannelleGetDailyStreak()     renvoie { streak, lastDate }
   ============================================================ */

(function () {
  'use strict';

  const BQ_KEY = 'cannelleDailyStreak';
  const BQ_CYCLE_LENGTH = 7;

  // Récompenses en Nuggets pour chaque jour du cycle (index 0 = jour 1).
  // Le jour 7 (dernier de la liste) est la "grosse récompense".
  const BQ_REWARDS = [25, 50, 75, 100, 150, 200, 400];

  function bqTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function bqYesterdayStr() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function bqLoad() {
    try {
      const raw = localStorage.getItem(BQ_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* stockage indisponible : pas de série mémorisée */ }
    return { streak: 0, lastDate: null };
  }

  function bqSave(state) {
    try { localStorage.setItem(BQ_KEY, JSON.stringify(state)); } catch (e) { /* silencieux */ }
  }

  window.cannelleResetDailyStreak = function () {
    bqSave({ streak: 0, lastDate: null });
  };
  window.cannelleGetDailyStreak = function () {
    return bqLoad();
  };

  /* ============================================================
     CSS — volontairement simple à ce stade (voir note en tête de
     fichier), facile à retravailler visuellement plus tard.
     ============================================================ */

  const bqStyle = document.createElement('style');
  bqStyle.textContent = `
.bq-overlay {
  position: fixed; inset: 0; z-index: 3000; background: rgba(20,14,8,0.62);
  display: none; align-items: center; justify-content: center; padding: 20px;
}
.bq-overlay.active { display: flex; animation: bqFadeIn .25s ease; }
@keyframes bqFadeIn { from { opacity: 0; } to { opacity: 1; } }
.bq-card {
  position: relative; background: #FFFDF9; border-radius: 24px; max-width: 460px; width: 100%;
  box-shadow: 0 24px 60px rgba(0,0,0,0.4); overflow: hidden;
  animation: bqPop .35s cubic-bezier(0.2,0.9,0.3,1.15);
}
@keyframes bqPop { from { transform: scale(0.92); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.bq-banner {
  position: relative; overflow: hidden; text-align: center; padding: 28px 26px 24px;
  background: linear-gradient(135deg, #2C1F16 0%, #3A2A1E 100%); color: #F3E7D6;
}
.bq-banner::before {
  content: ''; position: absolute; inset: 0;
  background-image: radial-gradient(rgba(255,255,255,0.12) 1.5px, transparent 1.5px);
  background-size: 20px 20px; opacity: 0.6; pointer-events: none;
}
.bq-banner > * { position: relative; }
.bq-title { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.4rem; color: #FFFDF9; margin-bottom: 8px; }
.bq-sub { font-size: 0.86rem; color: #D9C4A6; line-height: 1.5; max-width: 340px; margin: 0 auto; }

.bq-body { padding: 30px 26px 26px; }

.bq-track { position: relative; margin-bottom: 24px; padding: 0 4px; }
.bq-track-line { position: absolute; top: 20px; left: 24px; right: 24px; height: 4px; background: #F0E6D5; border-radius: 999px; z-index: 0; }
.bq-track-line-fill { position: absolute; top: 0; left: 0; height: 100%; background: linear-gradient(90deg, #C97B3D, #E8B84B); border-radius: 999px; transition: width .5s ease; }
.bq-days { position: relative; z-index: 1; display: flex; justify-content: space-between; align-items: flex-start; }
.bq-day { display: flex; flex-direction: column; align-items: center; gap: 6px; font-family: 'Nunito', sans-serif; }
.bq-day-node {
  width: 40px; height: 40px; border-radius: 50%; background: #F7F1E4; color: #a08769;
  display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.78rem;
  border: 3px solid #FFFDF9; box-shadow: 0 0 0 2px #F0E6D5; flex-shrink: 0;
}
.bq-day-node svg { width: 16px; height: 16px; }
.bq-day-nugget { display: flex; align-items: center; gap: 2px; font-size: 0.66rem; font-weight: 800; color: #a08769; }
.bq-day-nugget svg { width: 11px; height: 11px; }
.bq-day.bq-done .bq-day-node { background: #6FA85A; color: #fff; box-shadow: 0 0 0 2px #6FA85A; }
.bq-day.bq-done .bq-day-nugget { color: #4C7A3A; }
.bq-day.bq-today .bq-day-node {
  background: #E8B84B; color: #2C1F16; box-shadow: 0 0 0 2px #E8B84B; animation: bqTodayPulse 1.8s ease-in-out infinite;
}
.bq-day.bq-today .bq-day-nugget { color: #8B5A2B; }
@keyframes bqTodayPulse {
  0%, 100% { box-shadow: 0 0 0 2px #E8B84B, 0 0 0 0 rgba(232,184,75,0.5); }
  50% { box-shadow: 0 0 0 2px #E8B84B, 0 0 0 8px rgba(232,184,75,0); }
}
.bq-day.bq-big .bq-day-node {
  width: 46px; height: 46px; background: linear-gradient(160deg, #F7E2A8, #E8B84B); color: #6B4E1E;
  box-shadow: 0 0 0 2px #E8B84B;
}
.bq-day.bq-big .bq-day-nugget { color: #8B5A2B; font-weight: 800; }
.bq-day.bq-big.bq-today .bq-day-node { box-shadow: 0 0 0 2px #C9576B; animation: bqTodayPulse 1.8s ease-in-out infinite; }

.bq-reward-showcase {
  display: flex; align-items: center; justify-content: center; gap: 12px;
  background: linear-gradient(135deg, #FBF1DC 0%, #F7E2A8 100%); border-radius: 18px;
  padding: 18px 20px; margin-bottom: 22px; border: 2px solid #E8B84B;
}
.bq-reward-showcase-icon { width: 36px; height: 36px; flex-shrink: 0; }
.bq-reward-showcase-icon svg { width: 100%; height: 100%; display: block; }
.bq-reward-showcase-text { text-align: left; }
.bq-reward-showcase-amount { font-family: 'Playfair Display', serif; font-weight: 700; font-size: 1.4rem; color: #6B4E1E; line-height: 1.1; }
.bq-reward-showcase-label { font-size: 0.76rem; font-weight: 700; color: #8B5A2B; }

.bq-close-btn {
  position: relative; width: 100%; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 1.05rem;
  text-align: center; line-height: 1.2;
  background: linear-gradient(135deg, #E8B84B, #C97B3D); color: #2C1F16; border: none; border-radius: 16px;
  padding: 16px; cursor: pointer; transition: transform .15s ease, box-shadow .15s ease;
  box-shadow: 0 8px 20px rgba(201,123,61,0.4);
  display: block;
}
.bq-close-btn:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(201,123,61,0.5); }
.bq-close-btn:active { transform: translateY(0); box-shadow: 0 4px 12px rgba(201,123,61,0.4); }

@media (max-width: 420px) {
  .bq-day-node { width: 34px; height: 34px; font-size: 0.7rem; }
  .bq-day.bq-big .bq-day-node { width: 40px; height: 40px; }
  .bq-track-line { left: 20px; right: 20px; }
}
`;
  document.head.appendChild(bqStyle);

  /* ============================================================
     LOGIQUE DU JOUR
     ============================================================ */

  // La récompense de connexion ne démarre que le VRAI LENDEMAIN (jour calendaire
  // suivant) de la toute première visite jamais faite sur ce navigateur — pas
  // juste une deuxième visite le même jour. Le tout premier jour, pas de
  // récompense, mais le quiz du jour est quand même proposé en avant-goût,
  // directement, sans passer par une bannière de récompense.
  const BQ_FIRST_VISIT_DATE_KEY = 'cannelleSiteFirstVisitDate';
  function bqIsBonusUnlockedYet() {
    let firstDate = null;
    try { firstDate = localStorage.getItem(BQ_FIRST_VISIT_DATE_KEY); } catch (e) { /* stockage indisponible */ }
    const today = bqTodayStr();
    if (!firstDate) {
      try { localStorage.setItem(BQ_FIRST_VISIT_DATE_KEY, today); } catch (e) { /* silencieux */ }
      return false; // tout premier jour : jamais de récompense ce jour-là
    }
    return today > firstDate; // vrai seulement à partir du jour calendaire suivant
  }

  // Le bonus de connexion n'est PAS un cycle qui recommence indéfiniment :
  // c'est vraiment une récompense limitée à une semaine (7 jours calendaires
  // à partir du tout premier jour où il devient disponible, voir
  // bqIsBonusUnlockedYet ci-dessus), puis il disparaît pour de bon.
  function bqWeekExpired() {
    let firstDate = null;
    try { firstDate = localStorage.getItem(BQ_FIRST_VISIT_DATE_KEY); } catch (e) { /* stockage indisponible */ }
    if (!firstDate) return false; // rien n'a encore démarré
    const start = new Date(firstDate + 'T00:00:00');
    start.setDate(start.getDate() + 1); // le bonus démarre le lendemain de la 1ère visite
    const deadline = new Date(start);
    deadline.setDate(deadline.getDate() + BQ_CYCLE_LENGTH); // une semaine complète de bonus, puis c'est fini
    return new Date(bqTodayStr() + 'T00:00:00') >= deadline;
  }

  function bqCheckToday() {
    if (!bqIsBonusUnlockedYet()) {
      // Jour 1 : pas de récompense de connexion, mais le quiz du jour reste
      // proposé en avant-goût, directement (il gère lui-même s'il a déjà été
      // fait aujourd'hui, donc aucun risque de double affichage).
      if (typeof window.cannelleOpenDailyQuiz === 'function') window.cannelleOpenDailyQuiz();
      return;
    }

    if (bqWeekExpired()) {
      // La semaine de bonus (7 jours au total) est terminée : c'était
      // vraiment une récompense limitée à une semaine, elle ne revient plus
      // jamais ensuite. Le quiz du jour, lui, continue comme d'habitude —
      // c'est une fonctionnalité séparée.
      if (typeof window.cannelleOpenDailyQuiz === 'function') window.cannelleOpenDailyQuiz();
      return;
    }

    const state = bqLoad();
    const today = bqTodayStr();

    if (state.lastDate === today) return; // déjà validé aujourd'hui, rien à faire

    const wasYesterday = state.lastDate === bqYesterdayStr();
    let streak = wasYesterday ? state.streak + 1 : 1;
    let isBigDay = false;

    if (streak >= BQ_CYCLE_LENGTH) {
      streak = BQ_CYCLE_LENGTH;
      isBigDay = true;
    }

    window.CannelleUI.enqueue({ key: 'daily-bonus', priority: 100,
      valid: () => bqLoad().lastDate !== bqTodayStr(),
      show: () => bqShowPopup(streak, isBigDay)
    });
  }

  /* ============================================================
     ICÔNES
     ============================================================ */

  const BQ_ICONS = {
    nugget: '<svg viewBox="0 0 100 100"><image href="images/currency/nugget-gold.webp" x="-13" y="-13" width="126" height="126" preserveAspectRatio="xMidYMid meet"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 8l4 3 5-6 5 6 4-3-2 11H5L3 8zm2 13h14v2H5v-2z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 5 5 10-11"/></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4"/><path d="M5 12h14v9H5z"/><path d="M12 8v13"/><path d="M12 8c-1.2-3.5-5-4-5-1.3C7 8.2 9 8 12 8zM12 8c1.2-3.5 5-4 5-1.3C17 8.2 15 8 12 8z"/></svg>'
  };

  function bqShowPopup(streak, isBigDay) {
    const reward = BQ_REWARDS[streak - 1] || BQ_REWARDS[0];
    const fillPct = isBigDay ? 100 : Math.round(((streak - 1) / (BQ_CYCLE_LENGTH - 1)) * 100);

    const daysHtml = Array.from({ length: BQ_CYCLE_LENGTH }, (_, i) => {
      const dayNum = i + 1;
      const done = dayNum < streak || (isBigDay && dayNum <= BQ_CYCLE_LENGTH);
      const isToday = dayNum === streak;
      const isLast = dayNum === BQ_CYCLE_LENGTH;
      const cls = ['bq-day'];
      if (done && !isToday) cls.push('bq-done');
      if (isToday) cls.push('bq-today');
      if (isLast) cls.push('bq-big');
      const nodeContent = isLast ? BQ_ICONS.crown : (done && !isToday) ? BQ_ICONS.check : String(dayNum);
      return `
        <div class="${cls.join(' ')}">
          <div class="bq-day-node">${nodeContent}</div>
          <span class="bq-day-nugget">${BQ_ICONS.nugget}${BQ_REWARDS[i]}</span>
        </div>`;
    }).join('');

    document.body.insertAdjacentHTML('beforeend', `
      <div class="bq-overlay" id="bq-overlay">
        <div class="bq-card">
          <div class="bq-banner">
            <div class="bq-title">${isBigDay ? "Semaine complète !" : `Jour ${streak} de connexion`}</div>
            <div class="bq-sub">${isBigDay ? "Tu es revenu(e) 7 jours de suite, voici la récompense qui va avec." : "Reviens chaque jour pour faire grimper la série jusqu'au jour 7."}</div>
          </div>
          <div class="bq-body">
            <div class="bq-track">
              <div class="bq-track-line"><div class="bq-track-line-fill" style="width:${fillPct}%;"></div></div>
              <div class="bq-days">${daysHtml}</div>
            </div>
            <div class="bq-reward-showcase">
              <div class="bq-reward-showcase-icon">${BQ_ICONS.nugget}</div>
              <div class="bq-reward-showcase-text">
                <div class="bq-reward-showcase-amount">+${reward} Nuggets</div>
                <div class="bq-reward-showcase-label">à récupérer aujourd'hui</div>
              </div>
            </div>
            <button class="bq-close-btn" id="bq-close-btn">${isBigDay ? "Récupérer le bonus" : "Récupérer"}</button>
          </div>
        </div>
      </div>
    `);

    const overlay = document.getElementById('bq-overlay');
    requestAnimationFrame(() => overlay.classList.add('active'));

    document.getElementById('bq-close-btn').addEventListener('click', () => {
      if (bqLoad().lastDate === bqTodayStr()) { overlay.remove(); return; }
      bqSave({ streak: isBigDay ? 0 : streak, lastDate: bqTodayStr() });
      if (typeof window.cannelleEarnNuggets === 'function') {
        window.cannelleEarnNuggets(reward, isBigDay ? 'Bonus 7 jours' : 'Connexion quotidienne');
      }
      if (typeof launchConfetti === 'function') launchConfetti(isBigDay ? 60 : 30);
      overlay.classList.remove('active');
      setTimeout(() => overlay.remove(), 250);
      // Le quiz du jour (voir quiz.js) s'ouvre immédiatement, dans la foulée du
      // clic — sans délai. Un délai ici laissait une fenêtre de temps pendant
      // laquelle on pouvait changer d'onglet avant l'ouverture, et comme cette
      // fenêtre s'affiche par-dessus tout (peu importe l'onglet actif), elle
      // semblait alors surgir depuis l'onglet Quiz plutôt que depuis Accueil.
      if (typeof window.cannelleOpenDailyQuiz === 'function') {
        window.cannelleOpenDailyQuiz();
      }
    }, { once: true });
  }

  /* ============================================================
     DÉCLENCHEMENT — seulement si on arrive sur la page Accueil.
     ============================================================ */

  const accueilSection = document.getElementById('accueil');
  if (accueilSection && accueilSection.classList.contains('active')) {
    // Si le parcours "Est-ce que tu aimes Cannelle" (voir account.js) est encore
    // en cours, on attend qu'il se termine avant de vérifier quoi que ce soit —
    // ni la bannière de récompense, ni le quiz du jour ne doivent apparaître
    // par-dessus ou pendant ce parcours.
    function bqWaitForAccountFlow(attempt) {
      const accountOverlayStillOpen = !!document.getElementById('ac-overlay');
      // On attend AUSSI la fin du tutoriel : la question d'accueil du quiz (« Cannelle
      // est-il le plus beau chihuahua du monde ? ») doit apparaître juste APRÈS la
      // visite guidée, au jour 0, jamais pendant. cannelleTutorielV1 passe à 'done'
      // quelle que soit la façon dont le tutoriel se termine (bloc finally).
      let tutoPasFini = false;
      try { tutoPasFini = (localStorage.getItem('cannelleTutorielV1') !== 'done') || window.cannelleTutorialRunning === true; }
      catch (e) { tutoPasFini = window.cannelleTutorialRunning === true; }
      if ((accountOverlayStillOpen || tutoPasFini) && attempt < 2000) { // patience large : le tutoriel peut durer
        setTimeout(() => bqWaitForAccountFlow(attempt + 1), 300);
        return;
      }
      if (accueilSection.classList.contains('active')) bqCheckToday();
    }
    // Léger différé pour laisser le reste de la page (nuggets.js compris,
    // dont l'API cannelleEarnNuggets doit déjà être prête) finir de s'installer.
    // On revérifie qu'on est TOUJOURS sur Accueil au moment précis où le délai
    // s'écoule (pas seulement au chargement) — sinon, en changeant d'onglet
    // pendant ce court instant, la bannière pouvait s'afficher par-dessus une
    // toute autre page.
    setTimeout(() => bqWaitForAccountFlow(0), 600);
  }

})();
