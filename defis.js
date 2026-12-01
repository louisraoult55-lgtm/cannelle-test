/* ============================================================
   CANNELLE WORLD — DÉFIS (refonte complète)
   Fichier 100% autonome : construit entièrement la section
   #defis (HTML + CSS injectés). index.html et style.css n'ont
   jamais besoin d'être modifiés.

   ------------------------------------------------------------
   CE QUE CONTIENT LA PAGE
   - En-tête : anneau de progression globale, Nuggets gagnés
     grâce aux défis, nombre de récompenses à réclamer et bouton
     « Tout réclamer ».
   - MISSIONS DU JOUR : 3 petites missions tirées au sort chaque
     jour (+ bonus si les 3 sont faites), renouvelées à minuit.
   - DÉFI DE LA SEMAINE : une grosse mission renouvelée le lundi.
   - TOUS LES DÉFIS : filtres par statut (à réclamer, en cours,
     terminés) et par catégorie, cartes avec paliers.

   PRINCIPE : chaque défi lit ce que les autres fichiers ont déjà
   enregistré (pétitions signées, réseau, tirage, boutique,
   triomino…). Rien à modifier ailleurs.
   Les missions du jour/semaine comparent ces compteurs à leur
   valeur au début de la journée/semaine.

   API conservée : window.cannelleUnlockChallenge('cle-du-defi')

   AJOUTER UN DÉFI : ajoute un objet dans DEFIS (clé unique,
   groupe, titre, et soit desc/target/reward/checkProgress, soit
   tiers[] + checkValue). Rien d'autre à toucher.
   ============================================================ */

(function () {
  'use strict';

  /* ============================================================
     1. LECTURE DE CE QUI EXISTE DÉJÀ AILLEURS SUR LE SITE
     ============================================================ */

  function dfJSON(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) || fallback) : fallback; }
    catch (e) { return fallback; }
  }
  function dfSetJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* silencieux */ }
  }
  function dfLen(v) { return Array.isArray(v) ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : 0); }

  function dfSignedPetitionsCount() { return dfLen(dfJSON('cannellePetitionsSigned', [])); }
  function dfSharedPetitionsCount() { return dfLen(dfJSON('cannellePetitionsShared', [])); }
  function dfSocialState() { return dfJSON('cannelleSocialState', {}); }
  function dfLikedPostsCount() { return Object.values(dfSocialState().likedPosts || {}).filter(Boolean).length; }
  // Commentaires écrits par la joueuse (pas ceux de la communauté)
  function dfMyCommentsCount() {
    const mc = dfSocialState().myComments || {};
    let n = 0;
    Object.values(mc).forEach(arr => {
      if (!Array.isArray(arr)) return;
      arr.forEach(c => {
        if (typeof c === 'string') { n++; return; }
        if (c && c.mine !== false && typeof c.by !== 'number' && !c.creator && !c.deleted) n++;
      });
    });
    return n;
  }
  function dfSavedPostsCount() { return dfLen(dfJSON('cannelleSocialSaved', [])); }
  function dfNuggetsBalance() { return parseInt(localStorage.getItem('cannelleNuggets') || '0', 10) || 0; }
  function dfDailyStreak() { return dfJSON('cannelleDailyStreak', {}).streak || 0; }
  function dfQuizThemesCompletedCount() { return Object.values(dfJSON('cannelleQuizThemeProgress', {})).filter(t => t && t.completed).length; }
  function dfQuizDailyLog() { return dfJSON('cannelleQuizDailyLog', {}); }
  function dfQuizDailyCount() { return Object.values(dfQuizDailyLog()).filter(v => v !== undefined && v !== null).length; }
  function dfOrders() { const o = dfJSON('cannelleOrders', []); return Array.isArray(o) ? o : []; }
  function dfOrdersCount() { return dfOrders().length; }
  function dfUnboxedCount() { return dfOrders().filter(o => o && o.unboxed).length; }
  function dfAlbumUnlockedCount() { return dfLen(dfJSON('cannelleAlbumUnlocked', [])); }
  function dfWallpapersUnlockedCount() { return dfLen(dfJSON('cannelleWallpapersUnlocked', [])); }
  function dfBlogReadCount() { return dfLen(dfJSON('cannelleBlogRead', [])); }
  function dfTriominoStats() { return dfJSON('cannelleTriominoStats', {}); }
  function dfTriominoBeaten() { const p = dfJSON('cannelleTriominoProgress', {}); return Array.isArray(p.beaten) ? p.beaten.length : 0; }
  // --- Les grands jeux et la vie de la carte (chacun garde sa propre sauvegarde ; ici on ne fait que lire)
  function dfCourse() { return dfJSON('course_cannelle_v1', {}) || {}; }
  function dfCourseMedals(min) { return Object.values(dfCourse().medals || {}).filter(v => (v || 0) >= min).length; }
  function dfCourseTroph() { return Object.values(dfCourse().troph || {}).filter(Boolean).length; }
  function dfRoyaumeSolved() { return Object.values((dfJSON('royaume_enigmes_v1', {}) || {}).res || {}).filter(r => r && r.solved).length; }
  function dfAS2Chapters() {
    const live = dfJSON('clairval-ch1-v8', {}) || {}; let n = 0;
    for (let c = 1; c <= 15; c++) { const flag = c === 1 ? 'chapterDone' : 'c' + c + 'Done', fin = dfJSON('clairval-s1-fin-ch' + c, null); if ((fin && fin.F && fin.F[flag]) || (live.F && live.F[flag]) || live.ch > c) n++; }
    return n;
  }
  function dfSouvenirs() { const v = dfJSON('cannelleSouvenirsV1', {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function dfSouvenir(id) { return dfSouvenirs()[id] ? 1 : 0; }
  function dfToysOwned() { const p = (dfJSON('cannelleAffairesV1', {}) || {}).possede || {}; return ['balle', 'couverture', 'frisbee', 'ballon'].filter(k => p[k]).length; }
  function dfFishSaved() { return (dfJSON('cannellePoissonV1', {}) || {}).sauves || 0; }
  function dfGiftsOpened() { return dfLen((dfJSON('cannelleCadeauxCarte', {}) || {}).got); }
  function dfMorpionPlayed() { return parseInt(localStorage.getItem('morpionGamesPlayedCount') || '0', 10) || 0; }
  function dfDrawHistory() { const h = dfJSON('cannelleDrawHistory', []); return Array.isArray(h) ? h : []; }
  function dfDrawTotal() { return Math.max(parseInt(localStorage.getItem('cannelleDrawTotal') || '0', 10) || 0, dfDrawHistory().length); }
  function dfDrawMade() { return (localStorage.getItem('cannelleDrawLastFreeAt') || dfDrawTotal() > 0) ? 1 : 0; }
  function dfHasLegendary() {
    const legend = ['nuggets-500', 'nuggets-1000', 'fond-tirage-legendaire', 'carte-legendaire'];
    if (dfDrawHistory().some(h => h && legend.indexOf(h.key) !== -1)) return 1;
    // Cartes de l'album tirées à la Grande Roue (clé « album:… »)
    const albumRarity = h => {
      if (h.rarity) return h.rarity;
      const info = typeof window.cannelleAlbumCardInfo === 'function' ? window.cannelleAlbumCardInfo(String(h.key).slice(6)) : null;
      return info ? info.rarity : '';
    };
    if (dfDrawHistory().some(h => h && String(h.key).indexOf('album:') === 0 && albumRarity(h) === 'legendaire')) return 1;
    return dfJSON('cannelleDrawCards', []).indexOf('carte-legendaire') !== -1 ? 1 : 0;
  }

  /* ---------- Dates ---------- */
  function dfDayStr(d) {
    d = d || new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function dfWeekStart(d) {
    d = new Date(d || new Date());
    const wd = (d.getDay() + 6) % 7; // lundi = 0
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - wd);
    return d;
  }
  function dfWeekStr() { return dfDayStr(dfWeekStart()); }
  function dfMsToMidnight() { const n = new Date(); const m = new Date(n); m.setHours(24, 0, 0, 0); return m - n; }
  function dfMsToMonday() { const m = dfWeekStart(); m.setDate(m.getDate() + 7); return m - new Date(); }
  function dfFmtCountdown(ms) {
    const t = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(t / 86400), h = Math.floor((t % 86400) / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    if (d > 0) return `${d} j ${String(h).padStart(2, '0')} h ${String(m).padStart(2, '0')}`;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  /* ---------- Jours de visite ---------- */
  const DF_VISIT_DAYS_KEY = 'cannelleDefisVisitDays';
  function dfVisitDays() { const v = dfJSON(DF_VISIT_DAYS_KEY, []); return Array.isArray(v) ? v : []; }
  function dfMarkVisitDay() {
    const days = dfVisitDays();
    const t = dfDayStr();
    if (days.indexOf(t) === -1) { days.push(t); dfSetJSON(DF_VISIT_DAYS_KEY, days.slice(-400)); }
  }
  dfMarkVisitDay();

  /* ---------- Nuggets gagnés (hors récompenses de défis) ---------- */
  const DF_EARN_LOG_KEY = 'cannelleDefisEarnLog';
  function dfEarnLog() { return dfJSON(DF_EARN_LOG_KEY, {}); }
  function dfLogEarn(amount) {
    const log = dfEarnLog();
    const t = dfDayStr();
    log[t] = (log[t] || 0) + amount;
    // on ne garde que les 40 derniers jours
    const keys = Object.keys(log).sort();
    while (keys.length > 40) delete log[keys.shift()];
    dfSetJSON(DF_EARN_LOG_KEY, log);
  }
  function dfEarnedToday() { return dfEarnLog()[dfDayStr()] || 0; }
  function dfEarnedThisWeek() {
    const start = dfWeekStr();
    const log = dfEarnLog();
    return Object.keys(log).filter(k => k >= start).reduce((s, k) => s + log[k], 0);
  }
  (function dfWrapEarn() {
    const orig = window.cannelleEarnNuggets;
    if (typeof orig !== 'function' || orig.__dfWrapped) return;
    const wrapped = function (montant, raison) {
      const res = orig.apply(this, arguments);
      const amount = Math.max(0, Math.round(montant) || 0);
      if (amount && !/^(Défi|Mission)/.test(String(raison || ''))) dfLogEarn(amount);
      return res;
    };
    wrapped.__dfWrapped = true;
    window.cannelleEarnNuggets = wrapped;
  })();

  /* ---------- Rubriques visitées (toujours, aujourd'hui) ---------- */
  const DF_VISITED_KEY = 'cannelleDefisVisitedTabs';
  const DF_TABS_TODAY_KEY = 'cannelleDefisTabsToday';
  let dfVisited = dfJSON(DF_VISITED_KEY, []);
  const DF_ALL_TABS = Array.from(document.querySelectorAll('.tab-btn[data-target]')).map(b => b.dataset.target);
  function dfNoteTab(target) {
    if (!target || DF_ALL_TABS.indexOf(target) === -1) return;
    if (dfVisited.indexOf(target) === -1) { dfVisited.push(target); dfSetJSON(DF_VISITED_KEY, dfVisited); }
    const today = dfJSON(DF_TABS_TODAY_KEY, {});
    if (today.day !== dfDayStr()) { today.day = dfDayStr(); today.tabs = []; }
    if (today.tabs.indexOf(target) === -1) { today.tabs.push(target); dfSetJSON(DF_TABS_TODAY_KEY, today); }
  }
  function dfTabsTodayCount() { const t = dfJSON(DF_TABS_TODAY_KEY, {}); return t.day === dfDayStr() ? (t.tabs || []).length : 0; }
  // On observe les sections elles-mêmes : ça compte aussi les visites faites
  // depuis la carte de l'accueil, pas seulement depuis le menu.
  DF_ALL_TABS.forEach(id => {
    const sec = document.getElementById(id);
    if (!sec) return;
    if (sec.classList.contains('active')) dfNoteTab(id);
    new MutationObserver(() => { if (sec.classList.contains('active')) dfNoteTab(id); })
      .observe(sec, { attributes: true, attributeFilter: ['class'] });
  });

  /* ============================================================
     2. API POUR LES DÉFIS DÉBLOQUÉS PAR D'AUTRES FICHIERS
     ============================================================ */

  const DF_MANUAL_KEY = 'cannelleDefisManualUnlocks';
  function dfManualUnlocks() { return dfJSON(DF_MANUAL_KEY, {}); }
  window.cannelleUnlockChallenge = function (key) {
    const unlocks = dfManualUnlocks();
    if (unlocks[key]) return;
    unlocks[key] = true;
    dfSetJSON(DF_MANUAL_KEY, unlocks);
  };

  /* ============================================================
     3. ICÔNES ET CATÉGORIES
     ============================================================ */

  const I = {
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 4h3a2 2 0 0 1-2 5M7 4H4a2 2 0 0 0 2 5"/></svg>',
    nugget: '<svg viewBox="0 0 100 100" aria-hidden="true"><image href="images/currency/nugget-gold.webp" x="-13" y="-13" width="126" height="126"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    scroll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8a2 2 0 0 0 2-2V9l-6-6H6a2 2 0 0 0-2 2v10"/><path d="M14 3v6h6"/><path d="M8 13h8M8 17h5"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-8.9 8.4 9.6 9.6 0 0 1-4-.9L3 20l1-5a8.3 8.3 0 0 1-1-4A8.4 8.4 0 0 1 11.9 3a8.5 8.5 0 0 1 9.1 8.5z"/></svg>',
    poll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M19 21 12 16 5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1z"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2s5 4.5 5 10a5 5 0 0 1-10 0c0-1.5.7-2.6 1.5-3.5C9 9.5 9 11 9.5 11.5 10 9 8.5 6 12 2z"/></svg>',
    coins: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.7-2.7-3-6-3"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m16 8-2 6-6 2 2-6z"/></svg>',
    graduation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/></svg>',
    question: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4"/><path d="M5 12h14v9H5z"/><path d="M12 8v13"/><path d="M12 8c-1.2-3.5-5-4-5-1.3C7 8.2 9 8 12 8zM12 8c1.2-3.5 5-4 5-1.3C17 8.2 15 8 12 8z"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14l-1 13H6z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>',
    photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5.5-5.5L9 17"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 8l1.5 3.2 3.5.4-2.6 2.4.7 3.5L12 15.8 8.9 17.5l.7-3.5-2.6-2.4 3.5-.4z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.5 7.1.8-5.5 4.6 1.7 7.1L12 17.1 5.8 21l1.7-7.1L2 9.3l7.1-.8z"/></svg>',
    pizza: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22 3.5 5.5a15 15 0 0 1 17 0z"/><path d="M5.2 8.7a12 12 0 0 1 13.6 0"/><circle cx="12" cy="11.5" r="1.3"/><circle cx="9.5" cy="14" r="1"/><circle cx="14" cy="15.5" r="1"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7zM19 14c.3 2.2 1.1 3 3.3 3.3-2.2.3-3 1.1-3.3 3.3-.3-2.2-1.1-3-3.3-3.3 2.2-.3 3-1.1 3.3-3.3z"/></svg>'
  };

  const DF_GROUPS = {
    petitions:  { label: 'Pétitions',     color: '#3E7CB1', icon: I.scroll },
    reseau:     { label: 'Réseau',        color: '#C9576B', icon: I.heart },
    fidelite:   { label: 'Fidélité',      color: '#C97B3D', icon: I.flame },
    explo:      { label: 'Exploration',   color: '#4C8B6E', icon: I.compass },
    quiz:       { label: 'Quiz',          color: '#7B5EA7', icon: I.graduation },
    decouverte: { label: 'Boutique & Album', color: '#2F9A94', icon: I.gift },
    tirage:     { label: 'Tirage',        color: '#9B4FB8', icon: I.card },
    jeux:       { label: 'Jeux',          color: '#2E8B57', icon: I.pizza },
    carte:      { label: 'La vie sur la carte', color: '#D08A2E', icon: I.heart }
  };
  const DF_GROUP_ORDER = ['jeux', 'carte', 'petitions', 'reseau', 'tirage', 'quiz', 'decouverte', 'fidelite', 'explo'];

  /* ============================================================
     4. LA LISTE DES DÉFIS PERMANENTS
     ============================================================ */

  const DEFIS = [
    // ----- Pétitions
    { key: 'militant', group: 'petitions', title: 'Militante', icon: I.scroll, go: 'petition',
      tiers: [
        { target: 1, reward: 40, desc: 'Signe ta toute première pétition.' },
        { target: 3, reward: 100, desc: 'Signe 3 pétitions différentes.' },
        { target: 5, reward: 200, boosters: 1, desc: 'Signe 5 pétitions différentes.' }
      ], checkValue: dfSignedPetitionsCount },
    { key: 'petition-partage', group: 'petitions', title: 'Porte-parole', icon: I.share, go: 'petition',
      desc: 'Partage une pétition pour rallier du monde à la cause.', reward: 30, target: 1,
      checkProgress: () => Math.min(1, dfSharedPetitionsCount()) },

    // ----- Réseau
    { key: 'follow-reseau', group: 'reseau', title: 'Fan officielle', icon: I.heart, go: 'reseau',
      desc: 'Abonne-toi au réseau de Cannelle.', reward: 30, target: 1,
      checkProgress: () => (dfSocialState().following ? 1 : 0) },
    { key: 'commenter-reseau', group: 'reseau', title: 'Prends la parole', icon: I.chat, go: 'reseau',
      desc: 'Laisse un commentaire sous une publication de Cannelle.', reward: 40, target: 1,
      checkProgress: () => {
        const mc = dfSocialState().myComments || {};
        return Object.values(mc).some(arr => Array.isArray(arr) && arr.length > 0) ? 1 : 0;
      } },
    { key: 'reseau-bavarde', group: 'reseau', title: 'Pipelette', icon: I.chat, go: 'reseau',
      tiers: [
        { target: 5, reward: 60, desc: 'Écris 5 commentaires sur le réseau.' },
        { target: 15, reward: 140, desc: 'Écris 15 commentaires sur le réseau.' }
      ], checkValue: dfMyCommentsCount },
    { key: 'voter-sondage-reseau', group: 'reseau', title: 'Ton avis compte', icon: I.poll, go: 'reseau',
      desc: 'Vote à un sondage publié par Cannelle.', reward: 25, target: 1,
      checkProgress: () => Object.keys(dfSocialState().likedComments || {}).some(k => k.startsWith('poll-')) ? 1 : 0 },
    { key: 'fan-inconditionnelle', group: 'reseau', title: 'Fan inconditionnelle', icon: I.heart, go: 'reseau',
      tiers: [
        { target: 1, reward: 20, desc: 'Mets un like à une publication de Cannelle.' },
        { target: 5, reward: 50, desc: 'Mets un like à 5 publications de Cannelle.' },
        { target: 10, reward: 100, desc: 'Mets un like à 10 publications de Cannelle.' }
      ], checkValue: dfLikedPostsCount },
    { key: 'reseau-signets', group: 'reseau', title: 'Souvenirs précieux', icon: I.bookmark, go: 'reseau',
      desc: 'Enregistre 3 publications de Cannelle avec le signet.', reward: 40, target: 3,
      checkProgress: () => Math.min(3, dfSavedPostsCount()) },

    // ----- Tirage
    { key: 'decouverte-premier-tirage', group: 'tirage', title: 'Tentons notre chance', icon: I.card, go: 'tirage',
      desc: 'Ouvre ton tout premier booster.', reward: 30, target: 1, checkProgress: dfDrawMade },
    { key: 'decouverte-triple-tirage', group: 'tirage', title: 'Voir les choses en grand', icon: I.card, go: 'tirage',
      desc: 'Ouvre un pack de 3 boosters en une seule fois.', reward: 80, target: 1,
      checkProgress: () => (dfManualUnlocks()['decouverte-triple-tirage'] ? 1 : 0) },
    { key: 'tirage-habitue', group: 'tirage', title: 'Accro aux boosters', icon: I.card, go: 'tirage',
      tiers: [
        { target: 10, reward: 60, desc: 'Ouvre 10 boosters.' },
        { target: 25, reward: 120, boosters: 1, desc: 'Ouvre 25 boosters.' },
        { target: 50, reward: 250, boosters: 1, desc: 'Ouvre 50 boosters.' }
      ], checkValue: dfDrawTotal },
    { key: 'tirage-legendaire', group: 'tirage', title: 'Main en or', icon: I.sparkle, go: 'tirage',
      desc: 'Obtiens une carte Légendaire à la Grande Roue.', reward: 150, target: 1, checkProgress: dfHasLegendary },

    // ----- Mini-jeux
    { key: 'triomino-niveaux', group: 'jeux', title: 'Maître du Triomino', icon: I.trophy, go: 'jeux',
      tiers: [
        { target: 1, reward: 40, desc: 'Bats Cannelle au niveau Chiot.' },
        { target: 2, reward: 80, desc: 'Bats Cannelle au niveau Normal.' },
        { target: 3, reward: 150, desc: 'Bats Cannelle au niveau Rusé.' },
        { target: 4, reward: 300, boosters: 1, desc: 'Bats Cannelle au niveau Champion.' }
      ], checkValue: dfTriominoBeaten },
    { key: 'triomino-pizzaiolo', group: 'jeux', title: 'Pizzaiolo', icon: I.pizza, go: 'jeux',
      tiers: [
        { target: 1, reward: 40, desc: 'Fais ta première pizza au Triomino.' },
        { target: 5, reward: 120, desc: 'Fais 5 pizzas au Triomino.' },
        { target: 15, reward: 300, desc: 'Fais 15 pizzas au Triomino.' }
      ], checkValue: () => dfTriominoStats().pizzas || 0 },
    { key: 'triomino-serie', group: 'jeux', title: 'Série gagnante', icon: I.flame, go: 'jeux',
      desc: 'Gagne 3 parties de Triomino d’affilée contre Cannelle.', reward: 120, target: 3,
      checkProgress: () => Math.min(3, dfTriominoStats().bestStreak || 0) },
    { key: 'triomino-coup-de-maitre', group: 'jeux', title: 'Coup de maître', icon: I.star, go: 'jeux',
      desc: 'Fais un pont et une pizza dans la même partie de Triomino.', reward: 100, target: 1,
      checkProgress: () => (dfTriominoStats().combo ? 1 : 0) },
    { key: 'triomino-parties', group: 'jeux', title: 'Habituée du plateau', icon: I.grid, go: 'jeux',
      tiers: [
        { target: 10, reward: 60, desc: 'Joue 10 parties de Triomino.' },
        { target: 30, reward: 150, desc: 'Joue 30 parties de Triomino.' }
      ], checkValue: () => dfTriominoStats().played || 0 },
    { key: 'morpion-parties', group: 'jeux', title: 'Croix ou rond ?', icon: I.grid, go: 'jeux',
      tiers: [
        { target: 5, reward: 40, desc: 'Joue 5 parties de Morpion.' },
        { target: 20, reward: 120, desc: 'Joue 20 parties de Morpion.' }
      ], checkValue: dfMorpionPlayed },

    // ----- Les grands jeux
    { key: 'course-premiere-medaille', group: 'jeux', title: 'Sur le podium', icon: I.trophy, go: 'jeux',
      desc: 'Décroche ta première médaille dans La Course de Cannelle.', reward: 40, target: 1,
      checkProgress: () => Math.min(1, dfCourseMedals(1)) },
    { key: 'course-or', group: 'jeux', title: 'La ruée vers l’or', icon: I.trophy, go: 'jeux',
      tiers: [
        { target: 5, reward: 80, desc: 'Gagne 5 médailles d’or dans La Course de Cannelle.' },
        { target: 15, reward: 180, boosters: 1, desc: 'Gagne 15 médailles d’or dans La Course de Cannelle.' },
        { target: 30, reward: 350, boosters: 1, desc: 'Gagne 30 médailles d’or dans La Course de Cannelle.' }
      ], checkValue: () => dfCourseMedals(3) },
    { key: 'course-globe-trotteuse', group: 'jeux', title: 'Globe-trotteuse', icon: I.compass, go: 'jeux',
      tiers: [
        { target: 10, reward: 70, desc: 'Termine 10 étapes différentes du tour du monde de Cannelle.' },
        { target: 25, reward: 160, desc: 'Termine 25 étapes différentes du tour du monde de Cannelle.' }
      ], checkValue: () => dfCourseMedals(1) },
    { key: 'course-combats', group: 'jeux', title: 'Même pas peur', icon: I.flame, go: 'jeux',
      tiers: [
        { target: 1, reward: 60, desc: 'Remporte un combat ou une épreuve spéciale de La Course de Cannelle.' },
        { target: 3, reward: 150, desc: 'Remporte 3 combats ou épreuves spéciales de La Course de Cannelle.' }
      ], checkValue: dfCourseTroph },
    { key: 'royaume-enigmes', group: 'jeux', title: 'Tête bien faite', icon: I.question, go: 'jeux',
      tiers: [
        { target: 5, reward: 70, desc: 'Résous 5 énigmes du Royaume des Énigmes.' },
        { target: 15, reward: 160, boosters: 1, desc: 'Résous 15 énigmes du Royaume des Énigmes.' },
        { target: 25, reward: 300, boosters: 1, desc: 'Résous 25 énigmes du Royaume des Énigmes.' }
      ], checkValue: dfRoyaumeSolved },
    { key: 'as2-chapitres', group: 'jeux', title: 'Cœur d’artichaut', icon: I.heart, go: 'jeux',
      tiers: [
        { target: 1, reward: 50, desc: 'Termine le premier chapitre d’Amour Sucré 2.' },
        { target: 5, reward: 150, desc: 'Termine 5 chapitres d’Amour Sucré 2.' },
        { target: 10, reward: 300, boosters: 1, desc: 'Termine 10 chapitres d’Amour Sucré 2.' }
      ], checkValue: dfAS2Chapters },

    // ----- La vie sur la carte
    { key: 'carte-coffre', group: 'carte', title: 'Le coffre est plein', icon: I.box, go: 'accueil',
      tiers: [
        { target: 1, reward: 30, desc: 'Achète un premier jouet pour Cannelle dans son coffre.' },
        { target: 4, reward: 150, desc: 'Offre-lui tout le coffre : la balle, la couverture, le frisbee et le ballon de plage.' }
      ], checkValue: dfToysOwned },
    { key: 'carte-balle', group: 'carte', title: 'Va chercher !', icon: I.target, go: 'accueil',
      desc: 'Lance la balle à Cannelle et attends qu’il te la rapporte.', reward: 40, target: 1,
      checkProgress: () => dfSouvenir('premiere-balle') },
    { key: 'carte-repas', group: 'carte', title: 'À table !', icon: I.pizza, go: 'accueil',
      desc: 'Sers un repas à Cannelle et remplis son bol d’eau.', reward: 50, target: 2,
      checkProgress: () => dfSouvenir('premier-repas') + dfSouvenir('premiere-eau') },
    { key: 'carte-poisson', group: 'carte', title: 'Sauveteuse en mer', icon: I.heart, go: 'accueil',
      tiers: [
        { target: 1, reward: 50, desc: 'Remets à l’eau un poisson échoué sur la plage.' },
        { target: 3, reward: 150, boosters: 1, desc: 'Remets à l’eau 3 poissons échoués.' }
      ], checkValue: dfFishSaved },
    { key: 'carte-dauphins', group: 'carte', title: 'Le grand bleu', icon: I.sparkle, go: 'accueil',
      desc: 'Assiste au passage des dauphins dans la baie.', reward: 60, target: 1,
      checkProgress: () => dfSouvenir('dauphins') },
    { key: 'carte-cadeaux', group: 'carte', title: 'Gâtée pourrie', icon: I.gift, go: 'accueil',
      tiers: [
        { target: 1, reward: 30, desc: 'Ouvre un cadeau que Cannelle a posé pour toi sur la carte.' },
        { target: 4, reward: 120, desc: 'Ouvre 4 cadeaux de Cannelle.' }
      ], checkValue: dfGiftsOpened },
    { key: 'carte-souvenirs', group: 'carte', title: 'Boîte à souvenirs', icon: I.photo, go: 'accueil',
      tiers: [
        { target: 5, reward: 50, desc: 'Garde 5 souvenirs dans « Mon espace ».' },
        { target: 12, reward: 120, desc: 'Garde 12 souvenirs dans « Mon espace ».' },
        { target: 20, reward: 250, boosters: 1, desc: 'Garde 20 souvenirs dans « Mon espace ».' }
      ], checkValue: () => Object.keys(dfSouvenirs()).length },
    { key: 'carte-humain', group: 'carte', title: 'Allô, un humain ?', icon: I.chat,
      desc: 'Va au bout du centre d’aide jusqu’à réussir à joindre quelqu’un.', reward: 40, target: 1,
      checkProgress: () => (localStorage.getItem('cannelleAideInconnuVu') ? 1 : 0) },

    // ----- Quiz
    { key: 'grand-erudit', group: 'quiz', title: 'Les 4 grands thèmes', icon: I.graduation, go: 'quiz',
      tiers: [
        { target: 1, reward: 60, desc: 'Termine ton premier grand thème du Quiz.' },
        { target: 4, reward: 150, boosters: 1, desc: 'Termine les 4 grands thèmes du Quiz.' }
      ], checkValue: dfQuizThemesCompletedCount },
    { key: 'quiz-quotidien', group: 'quiz', title: 'Question du jour', icon: I.question, go: 'quiz',
      tiers: [
        { target: 5, reward: 60, desc: 'Réponds 5 fois au quiz du jour.' },
        { target: 15, reward: 150, boosters: 1, desc: 'Réponds 15 fois au quiz du jour.' },
        { target: 30, reward: 300, boosters: 1, desc: 'Réponds 30 fois au quiz du jour.' }
      ], checkValue: dfQuizDailyCount },

    // ----- Boutique & Album
    { key: 'decouverte-premiere-commande', group: 'decouverte', title: 'Premier achat', icon: I.bag, go: 'boutique',
      desc: 'Passe ta première commande à la Boutique.', reward: 50, target: 1,
      checkProgress: () => Math.min(1, dfOrdersCount()) },
    { key: 'boutique-deballage', group: 'decouverte', title: 'Unboxing', icon: I.box, go: 'boutique',
      tiers: [
        { target: 1, reward: 40, desc: 'Ouvre ton premier colis livré.' },
        { target: 3, reward: 90, desc: 'Ouvre 3 colis livrés.' },
        { target: 5, reward: 160, boosters: 1, desc: 'Ouvre 5 colis livrés.' }
      ], checkValue: dfUnboxedCount },
    { key: 'collectionneuse', group: 'decouverte', title: 'Collectionneuse', icon: I.photo, go: 'album',
      tiers: [
        { target: 1, reward: 20, desc: "Obtiens ta première carte de la Collection." },
        { target: 5, reward: 50, desc: "Obtiens 5 cartes de la Collection." },
        { target: 10, reward: 90, desc: "Obtiens 10 cartes de la Collection." }
      ], checkValue: dfAlbumUnlockedCount },
    { key: 'decouverte-3-articles-blog', group: 'decouverte', title: 'Lectrice assidue', icon: I.book, go: 'blog',
      desc: "Lis 3 articles de l'Actualité de Cannelle.", reward: 50, target: 3,
      checkProgress: () => Math.min(3, dfBlogReadCount()) },
    { key: 'blog-encyclopedie', group: 'decouverte', title: 'Encyclopédie vivante', icon: I.book, go: 'blog',
      desc: "Lis 10 articles de l'Actualité de Cannelle.", reward: 120, boosters: 1, target: 10,
      checkProgress: () => Math.min(10, dfBlogReadCount()) },

    // ----- Fidélité
    // « Habitude prise » et « Toujours là » retirés : ils comptaient les jours de connexion.
    { key: 'missions-assidue', group: 'fidelite', title: 'Missionnaire', icon: I.target,
      tiers: [
        { target: 3, reward: 100, boosters: 1, desc: 'Termine toutes les missions du jour, 3 jours différents.' },
        { target: 10, reward: 300, boosters: 1, desc: 'Termine toutes les missions du jour, 10 jours différents.' }
      ], checkValue: () => dfMissionDaysCount() },
    { key: 'petite-fortune', group: 'fidelite', title: 'Petite fortune', icon: I.coins,
      desc: 'Amasse 3 000 Nuggets sur ton compte en même temps.', reward: 100, target: 3000,
      checkProgress: () => Math.min(3000, dfNuggetsBalance()) },

    // ----- Exploration
    { key: 'visiter-tous-onglets', group: 'explo', title: 'Exploration complète', icon: I.compass,
      desc: 'Visite chaque rubrique du site au moins une fois.', reward: 100, target: DF_ALL_TABS.length,
      checkProgress: () => dfVisited.filter(t => DF_ALL_TABS.includes(t)).length }
  ];

  /* ============================================================
     5. MISSIONS DU JOUR ET DE LA SEMAINE
     ============================================================ */

  // Compteurs cumulés : une mission = progression depuis le début
  // de la journée (ou de la semaine).
  const DF_COUNTERS = {
    draws: dfDrawTotal,
    comments: dfMyCommentsCount,
    tmPlayed: () => dfTriominoStats().played || 0,
    tmWins: () => dfTriominoStats().wins || 0,
    morpion: dfMorpionPlayed,
    petitions: dfSignedPetitionsCount
  };
  const DF_SPECIALS = {
    earnedDay: () => dfEarnedToday(),
    earnedWeek: () => dfEarnedThisWeek(),
    quizToday: () => (dfQuizDailyLog()[dfDayStr()] !== undefined ? 1 : 0),
    quizWeek: () => { const s = dfWeekStr(); return Object.keys(dfQuizDailyLog()).filter(k => k >= s).length; },
    tabsToday: dfTabsTodayCount,
    visitWeek: () => { const s = dfWeekStr(); return dfVisitDays().filter(d => d >= s).length; }
  };

  const DF_DAILY_POOL = [
    { id: 'd-booster', title: 'Ouvre un booster', sub: 'Au Tirage, gratuit ou non.', icon: I.card, color: '#9B4FB8', counter: 'draws', target: 1, reward: 40, go: 'tirage' },
    { id: 'd-earn', title: 'Gagne 150 Nuggets', sub: 'Jeux, quiz, bonus… (hors défis).', icon: I.coins, color: '#C97B3D', special: 'earnedDay', target: 150, reward: 40, go: 'jeux' },
    { id: 'd-comment', title: 'Commente une publication', sub: 'Sur le réseau de Cannelle.', icon: I.chat, color: '#C9576B', counter: 'comments', target: 1, reward: 30, go: 'reseau' },
    { id: 'd-tm-play', title: 'Joue une partie de Triomino', sub: 'Peu importe le résultat.', icon: I.pizza, color: '#2E8B57', counter: 'tmPlayed', target: 1, reward: 35, go: 'jeux', family: 'tm' },
    { id: 'd-tm-win', title: 'Gagne une partie de Triomino', sub: 'Contre Cannelle, niveau au choix.', icon: I.trophy, color: '#2E8B57', counter: 'tmWins', target: 1, reward: 50, go: 'jeux', family: 'tm' },
    { id: 'd-morpion', title: 'Joue 2 parties de Morpion', sub: 'Dans les mini-jeux.', icon: I.grid, color: '#2E8B57', counter: 'morpion', target: 2, reward: 35, go: 'jeux' },
    { id: 'd-quiz', title: 'Réponds au quiz du jour', sub: 'Une question, chaque jour.', icon: I.question, color: '#7B5EA7', special: 'quizToday', target: 1, reward: 40, go: 'quiz' },
    { id: 'd-tabs', title: 'Visite 5 rubriques', sub: 'Balade-toi sur le site.', icon: I.compass, color: '#4C8B6E', special: 'tabsToday', target: 5, reward: 30 }
  ];
  const DF_DAILY_BONUS = 60;
  const DF_WEEKLY_POOL = [
    { id: 'w-boosters', title: 'Ouvre 5 boosters cette semaine', icon: I.card, counter: 'draws', target: 5, reward: 200, go: 'tirage' },
    { id: 'w-earn', title: 'Gagne 1 000 Nuggets cette semaine', icon: I.coins, special: 'earnedWeek', target: 1000, reward: 200, go: 'jeux' },
    { id: 'w-tm', title: 'Gagne 3 parties de Triomino', icon: I.trophy, counter: 'tmWins', target: 3, reward: 220, go: 'jeux' },
    { id: 'w-quiz', title: 'Réponds 4 fois au quiz du jour', icon: I.question, special: 'quizWeek', target: 4, reward: 220, go: 'quiz' },
    { id: 'w-visits', title: 'Passe 5 jours différents sur Cannelle World', icon: I.calendar, special: 'visitWeek', target: 5, reward: 200 }
  ];

  function dfHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function dfRng(seed) { let s = seed || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function dfSnapshot() { const o = {}; Object.keys(DF_COUNTERS).forEach(k => { o[k] = DF_COUNTERS[k](); }); return o; }

  const DF_DAILY_KEY = 'cannelleDefisDaily';
  const DF_WEEKLY_KEY = 'cannelleDefisWeekly';
  const DF_MISSION_DAYS_KEY = 'cannelleDefisMissionDays';
  function dfMissionDaysCount() { return dfLen(dfJSON(DF_MISSION_DAYS_KEY, [])); }

  function dfPickDaily(day) {
    const rnd = dfRng(dfHash('cannelle-' + day));
    const pool = DF_DAILY_POOL.slice();
    const out = [];
    while (out.length < 3 && pool.length) {
      const m = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
      if (m.family && out.some(o => o.family === m.family)) continue;
      out.push(m.id);
    }
    return out;
  }
  function dfDailyRec() {
    let rec = dfJSON(DF_DAILY_KEY, {});
    const day = dfDayStr();
    if (rec.day !== day || !Array.isArray(rec.ids)) {
      rec = { day, ids: dfPickDaily(day), base: dfSnapshot(), claimed: [], bonus: false };
      dfSetJSON(DF_DAILY_KEY, rec);
    }
    return rec;
  }
  function dfWeeklyRec() {
    let rec = dfJSON(DF_WEEKLY_KEY, {});
    const week = dfWeekStr();
    if (rec.week !== week || !rec.id) {
      const rnd = dfRng(dfHash('semaine-' + week));
      rec = { week, id: DF_WEEKLY_POOL[Math.floor(rnd() * DF_WEEKLY_POOL.length)].id, base: dfSnapshot(), claimed: false };
      dfSetJSON(DF_WEEKLY_KEY, rec);
    }
    return rec;
  }
  function dfMissionValue(m, rec) {
    if (m.special) return DF_SPECIALS[m.special]();
    const base = rec.base && typeof rec.base[m.counter] === 'number' ? rec.base[m.counter] : DF_COUNTERS[m.counter]();
    return Math.max(0, DF_COUNTERS[m.counter]() - base);
  }

  /* ============================================================
     6. ÉTAT (défis réclamés) ET LOGIQUE
     ============================================================ */

  const DF_CLAIMED_KEY = 'cannelleDefisClaimed';
  const DF_TIER_CLAIMED_KEY = 'cannelleDefisTierClaimed';
  const DF_EARNED_TOTAL_KEY = 'cannelleDefisEarnedTotal';
  let dfClaimed = dfJSON(DF_CLAIMED_KEY, []);
  let dfTierClaimed = dfJSON(DF_TIER_CLAIMED_KEY, {});
  function dfSaveClaimed() { dfSetJSON(DF_CLAIMED_KEY, dfClaimed); }
  function dfSaveTierClaimed() { dfSetJSON(DF_TIER_CLAIMED_KEY, dfTierClaimed); }

  function dfIsTiered(d) { return Array.isArray(d.tiers); }
  function dfTiersDone(d) { return dfTierClaimed[d.key] || 0; }
  function dfTierFullyClaimed(d) { return dfTiersDone(d) >= d.tiers.length; }
  function dfCurrentTier(d) { return d.tiers[Math.min(dfTiersDone(d), d.tiers.length - 1)]; }

  // Vue unifiée d'un défi : où on en est, s'il est réclamable, s'il est fini.
  function dfState(d) {
    if (dfIsTiered(d)) {
      const done = dfTierFullyClaimed(d);
      const tier = dfCurrentTier(d);
      const raw = d.checkValue();
      const current = done ? tier.target : Math.min(tier.target, raw);
      return { done, ready: !done && raw >= tier.target, current, target: tier.target, reward: tier.reward, boosters: tier.boosters || 0, desc: tier.desc, tierIndex: dfTiersDone(d), raw };
    }
    const claimed = dfClaimed.includes(d.key);
    const manual = !!dfManualUnlocks()[d.key];
    const current = claimed || manual ? d.target : Math.min(d.target, d.checkProgress());
    return { done: claimed, ready: !claimed && current >= d.target, current, target: d.target, reward: d.reward, boosters: d.boosters || 0, desc: d.desc };
  }
  const pinKey = 'cannelleDefiEpingle';
  function pinnedKey() {
    try { return localStorage.getItem(pinKey); } catch { return null; }
  }
  window.cannelleDefiEpingle = () => {
    const challenge = DEFIS.find(d => d.key === pinnedKey());
    return challenge ? {title:challenge.title, ...dfState(challenge)} : null;
  };
  window.cannelleProgressionDefis = () => DEFIS.map(d => {
    const tiered = dfIsTiered(d);
    return {name:d.title, total:tiered ? d.tiers.length : 1,
      count:tiered ? dfTiersDone(d) : Number(dfClaimed.includes(d.key)), ready:dfState(d).ready};
  });
  function dfIsDone(d) { return dfState(d).done; }

  // Nuggets déjà gagnés grâce aux défis (initialisé depuis les réclamations passées)
  function dfEarnedTotal() {
    let v = parseInt(localStorage.getItem(DF_EARNED_TOTAL_KEY) || '', 10);
    if (isNaN(v)) {
      v = 0;
      DEFIS.forEach(d => {
        if (dfIsTiered(d)) { for (let i = 0; i < dfTiersDone(d) && i < d.tiers.length; i++) v += d.tiers[i].reward; }
        else if (dfClaimed.includes(d.key)) v += d.reward;
      });
      try { localStorage.setItem(DF_EARNED_TOTAL_KEY, String(v)); } catch (e) { /* silencieux */ }
    }
    return v;
  }
  function dfAddEarned(n) { try { localStorage.setItem(DF_EARNED_TOTAL_KEY, String(dfEarnedTotal() + n)); } catch (e) { /* silencieux */ } }
  // Boosters offerts par un défi : ils vont dans le stock de l'album et s'ouvrent à la Grande Roue
  const DF_WEEKLY_BOOSTERS = 2; // chaque défi de la semaine accompli offre aussi 2 boosters
  function dfGiveBoosters(n, why) {
    if (n > 0 && typeof window.cannelleGiveBoosters === 'function') window.cannelleGiveBoosters(n, why);
  }
  function dfBoostTag(n) { return n > 0 ? `<span class="dfx-rew dfx-boost">${I.card} +${n} booster${n > 1 ? 's' : ''}</span>` : ''; }
  function dfEarn(n, why) {
    if (n <= 0) return;
    dfAddEarned(n);
    if (typeof window.cannelleEarnNuggets === 'function') window.cannelleEarnNuggets(n, why);
  }

  // Réclame une récompense sans rien afficher ; renvoie le montant
  function dfClaimDefi(d, silent) {
    const st = dfState(d);
    if (!st.ready) return 0;
    if (dfIsTiered(d)) { dfTierClaimed[d.key] = dfTiersDone(d) + 1; dfSaveTierClaimed(); }
    else { dfClaimed.push(d.key); dfSaveClaimed(); }
    if (!silent) dfEarn(st.reward, 'Défi : ' + d.title);
    dfGiveBoosters(st.boosters, 'Défi « ' + d.title + ' »');
    return st.reward;
  }
  function dfDailyMissions() {
    const rec = dfDailyRec();
    return rec.ids.map(id => DF_DAILY_POOL.find(m => m.id === id)).filter(Boolean).map(m => {
      const val = Math.min(m.target, dfMissionValue(m, rec));
      const claimed = rec.claimed.indexOf(m.id) !== -1;
      return { m, val, claimed, ready: !claimed && val >= m.target };
    });
  }
  function dfClaimMission(id, silent) {
    const rec = dfDailyRec();
    const it = dfDailyMissions().find(x => x.m.id === id);
    if (!it || !it.ready) return 0;
    rec.claimed.push(id); dfSetJSON(DF_DAILY_KEY, rec);
    if (!silent) dfEarn(it.m.reward, 'Mission du jour');
    return it.m.reward;
  }
  function dfDailyBonusReady() {
    const rec = dfDailyRec();
    return !rec.bonus && dfDailyMissions().every(x => x.claimed);
  }
  function dfClaimDailyBonus(silent) {
    if (!dfDailyBonusReady()) return 0;
    const rec = dfDailyRec();
    rec.bonus = true; dfSetJSON(DF_DAILY_KEY, rec);
    const days = dfJSON(DF_MISSION_DAYS_KEY, []);
    if (days.indexOf(rec.day) === -1) { days.push(rec.day); dfSetJSON(DF_MISSION_DAYS_KEY, days); }
    if (!silent) dfEarn(DF_DAILY_BONUS, 'Missions du jour : bonus');
    return DF_DAILY_BONUS;
  }
  function dfWeekly() {
    const rec = dfWeeklyRec();
    const m = DF_WEEKLY_POOL.find(x => x.id === rec.id) || DF_WEEKLY_POOL[0];
    const val = Math.min(m.target, dfMissionValue(m, rec));
    return { m, val, claimed: !!rec.claimed, ready: !rec.claimed && val >= m.target };
  }
  function dfClaimWeekly(silent) {
    const w = dfWeekly();
    if (!w.ready) return 0;
    const rec = dfWeeklyRec(); rec.claimed = true; dfSetJSON(DF_WEEKLY_KEY, rec);
    if (!silent) dfEarn(w.m.reward, 'Mission de la semaine');
    dfGiveBoosters(DF_WEEKLY_BOOSTERS, 'Défi de la semaine');
    return w.m.reward;
  }

  function dfClaimables() {
    const list = [];
    DEFIS.forEach(d => { const s = dfState(d); if (s.ready) list.push({ kind: 'defi', d, reward: s.reward }); });
    dfDailyMissions().forEach(x => { if (x.ready) list.push({ kind: 'mission', id: x.m.id, reward: x.m.reward }); });
    const w = dfWeekly(); if (w.ready) list.push({ kind: 'weekly', reward: w.m.reward });
    if (dfDailyBonusReady()) list.push({ kind: 'bonus', reward: DF_DAILY_BONUS });
    return list;
  }

  /* ============================================================
     7. CSS (préfixe dfx-)
     ============================================================ */

  const dfStyle = document.createElement('style');
  dfStyle.textContent = `
body:has(#defis.active) { overflow-x: hidden; }
body:has(#defis.active) footer.ft-footer { margin-top: 0; }
.dfx { --ink: #2B1F16; --mute: #8A725C; --line: #EADBC4; --card: #FFFDF9; --bg: #FBF5EC; --gold: #E8B84B; --caramel: #C97B3D;
  position: relative; width: 100vw; left: 50%; margin-left: -50vw; margin-top: -40px; margin-bottom: -80px;
  background: var(--bg); color: var(--ink); font-family: 'Nunito', system-ui, sans-serif; -webkit-font-smoothing: antialiased; padding-bottom: 90px; }
.dfx *, .dfx *::before, .dfx *::after { box-sizing: border-box; }
.dfx button { font-family: inherit; }
.dfx h1, .dfx h2, .dfx h3 { margin: 0; }
.dfx p { margin: 0; }
.dfx-wrap { max-width: 1120px; margin: 0 auto; padding: 0 28px; }

/* ---------- En-tête ---------- */
.dfx-hero { position: relative; overflow: hidden; color: #FFF6E8;
  background: radial-gradient(700px 380px at 85% 0%, rgba(232,184,75,.28), transparent 60%), radial-gradient(600px 400px at 0% 100%, rgba(201,123,61,.25), transparent 60%), linear-gradient(160deg, #2A1C12 0%, #3C2918 55%, #2A1C12 100%); }
.dfx-hero::before { content: ""; position: absolute; inset: 0; opacity: .08; pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 100 100'%3E%3Cg fill='%23fff'%3E%3Cellipse cx='50' cy='63' rx='13' ry='11'/%3E%3Cellipse cx='33' cy='47' rx='5.5' ry='7'/%3E%3Cellipse cx='44' cy='37' rx='5.5' ry='7'/%3E%3Cellipse cx='56' cy='37' rx='5.5' ry='7'/%3E%3Cellipse cx='67' cy='47' rx='5.5' ry='7'/%3E%3C/g%3E%3C/svg%3E"); background-size: 80px 80px; transform: rotate(-8deg) scale(1.3); }
.dfx-hero-grid { position: relative; display: grid; grid-template-columns: 1fr auto; gap: 40px; align-items: center; padding: 58px 28px 54px; }
.dfx-kicker { font-size: .74rem; font-weight: 900; letter-spacing: .2em; text-transform: uppercase; color: var(--gold); display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.dfx-kicker::before { content: ""; width: 24px; height: 2px; background: currentColor; border-radius: 2px; }
.dfx-hero h1 { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-size: clamp(2.8rem, 6vw, 4.6rem); line-height: .95; letter-spacing: -.02em; color: #FFF6E8; }
.dfx-hero-sub { color: #E6D3B8; font-size: 1.02rem; line-height: 1.6; max-width: 520px; margin-top: 14px !important; }
.dfx-kpis { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 26px; }
.dfx-kpi { min-width: 150px; padding: 14px 18px; border-radius: 16px; background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.12); backdrop-filter: blur(4px); }
.dfx-kpi small { display: block; font-size: .68rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; color: #CDB595; margin-bottom: 4px; }
.dfx-kpi b { display: flex; align-items: center; gap: 7px; font-size: 1.45rem; font-weight: 900; color: #fff; font-variant-numeric: tabular-nums; }
.dfx-kpi b svg { width: 20px; height: 20px; }
.dfx-claimall { display: flex; align-items: center; gap: 14px; margin-top: 16px; padding: 12px 12px 12px 18px; border-radius: 18px; background: linear-gradient(135deg, rgba(232,184,75,.22), rgba(201,123,61,.14)); border: 1px solid rgba(232,184,75,.55); max-width: 560px; animation: dfxIn .4s ease both; }
.dfx-claimall[hidden] { display: none; }
.dfx-claimall span { flex: 1; font-size: .92rem; color: #FFF1D6; line-height: 1.35; }
.dfx-claimall span b { color: #fff; }
.dfx-ring { position: relative; width: 210px; height: 210px; flex-shrink: 0; }
.dfx-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
.dfx-ring circle { fill: none; stroke-width: 14; }
.dfx-ring .trk { stroke: rgba(255,255,255,.1); }
.dfx-ring .val { stroke: url(#dfxGrad); stroke-linecap: round; transition: stroke-dasharray .8s cubic-bezier(.3,.9,.3,1); filter: drop-shadow(0 0 10px rgba(232,184,75,.55)); }
.dfx-ring-c { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
.dfx-ring-c b { font-family: 'Playfair Display', Georgia, serif; font-size: 3rem; font-weight: 900; line-height: 1; color: #fff; }
.dfx-ring-c b small { font-size: 1.3rem; }
.dfx-ring-c span { font-size: .8rem; color: #D9C4A6; margin-top: 6px; font-weight: 700; }

/* ---------- Boutons ---------- */
.dfx-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; height: 42px; padding: 0 20px; border-radius: 999px; border: none; cursor: pointer; font-weight: 900; font-size: .88rem; white-space: nowrap; transition: transform .15s, box-shadow .2s, background .15s; }
.dfx-btn svg { width: 17px; height: 17px; }
.dfx-btn.gold { background: linear-gradient(135deg, #FFE39A, #E0A53A); color: #3A2410; box-shadow: 0 8px 20px rgba(224,165,58,.35); }
.dfx-btn.gold:hover { transform: translateY(-2px); box-shadow: 0 12px 26px rgba(224,165,58,.5); }
.dfx-btn.soft { background: #F3E6D2; color: #6B4A2B; height: 36px; padding: 0 14px; font-size: .8rem; }
.dfx-btn.soft:hover { background: #EBD9BE; }
.dfx-btn.ghost-d { background: rgba(255,255,255,.1); color: #fff; box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); height: 36px; font-size: .8rem; padding: 0 14px; }
.dfx-btn.ghost-d:hover { background: rgba(255,255,255,.18); }

/* ---------- Titres de section ---------- */
.dfx-sec { padding-top: 44px; }
.dfx-sec-h { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 18px; flex-wrap: wrap; }
.dfx-sec-h h2 { font-family: 'Playfair Display', Georgia, serif; font-weight: 800; font-size: clamp(1.5rem, 3vw, 2rem); color: var(--ink); }
.dfx-sec-h p { color: var(--mute); font-size: .9rem; margin-top: 4px; }
.dfx-timer { display: inline-flex; align-items: center; gap: 8px; font-size: .82rem; font-weight: 800; color: #6B4A2B; background: #F3E6D2; padding: 8px 14px; border-radius: 999px; font-variant-numeric: tabular-nums; }
.dfx-timer svg { width: 16px; height: 16px; }

/* ---------- Missions du jour ---------- */
.dfx-daily { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.dfx-mis { position: relative; background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 18px; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 8px 22px rgba(58,42,30,.06); transition: transform .2s, box-shadow .2s; overflow: hidden; }
.dfx-mis:hover { transform: translateY(-2px); box-shadow: 0 14px 30px rgba(58,42,30,.1); }
.dfx-mis-top { display: flex; align-items: center; gap: 12px; }
.dfx-mis-ic { width: 44px; height: 44px; border-radius: 14px; display: flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--c) 14%, white); color: var(--c); flex-shrink: 0; }
.dfx-mis-ic svg { width: 22px; height: 22px; }
.dfx-mis-t { flex: 1; min-width: 0; }
.dfx-mis-t b { display: block; font-size: .96rem; font-weight: 900; line-height: 1.25; }
.dfx-mis-t small { display: block; color: var(--mute); font-size: .78rem; margin-top: 2px; }
.dfx-mis-foot { display: flex; align-items: center; gap: 10px; margin-top: auto; }
.dfx-mis.claimed { background: #F6F1E8; box-shadow: none; }
.dfx-mis.claimed .dfx-mis-ic { background: #4C7A3A; color: #fff; }
.dfx-mis.claimed .dfx-mis-t b { color: #7d6a58; text-decoration: line-through; text-decoration-color: rgba(125,106,88,.4); }
.dfx-mis.ready, .dfx-card.ready { border-color: #E8B84B; box-shadow: 0 0 0 2px rgba(232,184,75,.35), 0 12px 28px rgba(224,165,58,.2); }
.dfx-mis.ready::after, .dfx-card.ready::after { content: ""; position: absolute; top: 0; bottom: 0; width: 40%; left: -60%; background: linear-gradient(90deg, transparent, rgba(255,236,180,.45), transparent); transform: skewX(-20deg); animation: dfxShine 3.4s ease-in-out infinite; pointer-events: none; }
@keyframes dfxShine { 60%, 100% { left: 130%; } }
.dfx-bonus { margin-top: 14px; display: flex; align-items: center; gap: 16px; padding: 14px 18px; border-radius: 18px; background: #FFF7E6; border: 1px dashed #E3C58A; }
.dfx-bonus-ic { width: 40px; height: 40px; border-radius: 12px; background: linear-gradient(135deg, #FFE39A, #E0A53A); color: #3A2410; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.dfx-bonus-ic svg { width: 20px; height: 20px; }
.dfx-bonus-t { flex: 1; font-size: .88rem; color: #6B4A2B; line-height: 1.4; }
.dfx-bonus-t b { color: var(--ink); }
.dfx-dots { display: flex; gap: 6px; }
.dfx-dots i { width: 12px; height: 12px; border-radius: 50%; background: #EADBC4; }
.dfx-dots i.on { background: #4C7A3A; }
.dfx-bonus.done { border-style: solid; border-color: #CFE0C4; background: #F2F8EE; }

/* ---------- Défi de la semaine ---------- */
.dfx-week { margin-top: 18px; position: relative; overflow: hidden; border-radius: 24px; padding: 24px 26px; display: grid; grid-template-columns: auto 1fr auto; gap: 22px; align-items: center; color: #FFF6E8;
  background: radial-gradient(420px 200px at 100% 0%, rgba(232,184,75,.35), transparent 60%), linear-gradient(135deg, #3C2918, #2A1C12); box-shadow: 0 18px 40px rgba(42,28,18,.25); }
.dfx-week-ic { width: 64px; height: 64px; border-radius: 20px; background: linear-gradient(135deg, #FFE39A, #E0A53A); color: #3A2410; display: flex; align-items: center; justify-content: center; }
.dfx-week-ic svg { width: 32px; height: 32px; }
.dfx-week small.k { display: block; font-size: .7rem; font-weight: 900; letter-spacing: .16em; text-transform: uppercase; color: var(--gold); margin-bottom: 4px; }
.dfx-week h3 { font-family: 'Nunito', system-ui, sans-serif; font-size: 1.2rem; font-weight: 900; color: #fff; margin-bottom: 12px !important; }
.dfx-week .dfx-bar { background: rgba(255,255,255,.12); }
.dfx-week .dfx-prog span { color: #E6D3B8; }
.dfx-week-side { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
.dfx-week-side .dfx-timer { background: rgba(255,255,255,.1); color: #F3E6D2; }
.dfx-week.claimed { opacity: .75; }

/* ---------- Barre de progression + récompense ---------- */
.dfx-prog { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }
.dfx-bar { flex: 1; height: 8px; border-radius: 999px; background: #F0E4D1; overflow: hidden; }
.dfx-bar i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--c, #C97B3D), color-mix(in srgb, var(--c, #C97B3D) 55%, #E8B84B)); transition: width .6s cubic-bezier(.3,.9,.3,1); }
.dfx-bar i.full { background: linear-gradient(90deg, #6FA85A, #8BC474); }
.dfx-prog span { font-size: .76rem; font-weight: 900; color: var(--mute); white-space: nowrap; font-variant-numeric: tabular-nums; }
.dfx-rew { display: inline-flex; align-items: center; gap: 5px; font-weight: 900; font-size: .82rem; color: #8B5A2B; background: #F7EEDC; border-radius: 999px; padding: 5px 11px; white-space: nowrap; flex-shrink: 0; }
.dfx-rew svg { width: 15px; height: 15px; }
.dfx-rew.dfx-boost { color: #5B3E8C; background: #EFE7FB; margin-left: 6px; }
.dfx-week .dfx-rew { background: rgba(255,255,255,.12); color: #FFE39A; font-size: 1rem; padding: 7px 14px; }
.dfx-claim { position: relative; z-index: 1; height: 36px; padding: 0 16px; border-radius: 999px; border: none; cursor: pointer; font-weight: 900; font-size: .8rem; background: linear-gradient(135deg, #FFE39A, #E0A53A); color: #3A2410; box-shadow: 0 6px 16px rgba(224,165,58,.35); white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; transition: transform .15s; }
.dfx-claim svg { width: 15px; height: 15px; }
.dfx-claim:hover { transform: translateY(-1px) scale(1.03); }
.dfx-go { height: 32px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--line); background: #fff; color: #6B4A2B; font-weight: 800; font-size: .76rem; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; transition: background .15s; }
.dfx-go svg { width: 13px; height: 13px; }
.dfx-go:hover { background: #F7EEDC; }
.dfx-ok { display: inline-flex; align-items: center; gap: 5px; color: #4C7A3A; font-weight: 900; font-size: .8rem; white-space: nowrap; }
.dfx-ok svg { width: 16px; height: 16px; }

/* ---------- Filtres ---------- */
.dfx-filters { position: sticky; top: 0; z-index: 5; background: linear-gradient(180deg, var(--bg) 80%, rgba(251,245,236,0)); padding: 12px 0 14px; margin-bottom: 4px; }
.dfx-seg { display: inline-flex; background: #EFE3D0; border-radius: 999px; padding: 4px; gap: 2px; margin-bottom: 10px; max-width: 100%; overflow-x: auto; scrollbar-width: none; }
.dfx-seg::-webkit-scrollbar { display: none; }
.dfx-seg button { height: 34px; padding: 0 16px; border-radius: 999px; border: none; background: none; cursor: pointer; font-weight: 800; font-size: .82rem; color: #7d6a58; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; transition: background .15s, color .15s; }
.dfx-seg button em { font-style: normal; font-size: .7rem; font-weight: 900; min-width: 20px; height: 20px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; padding: 0 6px; background: rgba(0,0,0,.07); }
.dfx-seg button.hot em { background: #E0A53A; color: #fff; }
.dfx-seg button.on { background: #fff; color: var(--ink); box-shadow: 0 2px 8px rgba(58,42,30,.12); }
.dfx-cats { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
.dfx-cats::-webkit-scrollbar { display: none; }
.dfx-cat { flex-shrink: 0; height: 36px; padding: 0 14px 0 8px; border-radius: 999px; border: 1px solid var(--line); background: #fff; cursor: pointer; font-weight: 800; font-size: .8rem; color: #5C4633; display: inline-flex; align-items: center; gap: 8px; transition: border-color .15s, background .15s, color .15s; }
.dfx-cat i { width: 24px; height: 24px; border-radius: 50%; background: color-mix(in srgb, var(--c) 14%, white); color: var(--c); display: flex; align-items: center; justify-content: center; }
.dfx-cat i svg { width: 13px; height: 13px; }
.dfx-cat em { font-style: normal; color: #a08769; font-weight: 700; font-size: .74rem; }
.dfx-cat:hover { border-color: #D9C4A6; }
.dfx-cat.on { background: var(--c); border-color: var(--c); color: #fff; }
.dfx-cat.on i { background: rgba(255,255,255,.22); color: #fff; }
.dfx-cat.on em { color: rgba(255,255,255,.8); }
.dfx-cat.all { padding-left: 14px; }

/* ---------- Cartes de défis ---------- */
.dfx-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
.dfx-card { position: relative; overflow: hidden; background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 18px 18px 16px; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 8px 22px rgba(58,42,30,.06); animation: dfxIn .35s ease both; transition: transform .2s, box-shadow .2s; }
.dfx-card:hover { transform: translateY(-2px); box-shadow: 0 14px 30px rgba(58,42,30,.1); }
@keyframes dfxIn { from { opacity: 0; transform: translateY(8px); } }
.dfx-card-top { display: flex; align-items: flex-start; gap: 14px; }
.dfx-ic { width: 50px; height: 50px; border-radius: 16px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: var(--c); color: #fff; box-shadow: 0 6px 14px color-mix(in srgb, var(--c) 35%, transparent); }
.dfx-ic svg { width: 24px; height: 24px; }
.dfx-card-h { flex: 1; min-width: 0; }
.dfx-card-h small { display: block; font-size: .66rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; color: var(--c); margin-bottom: 2px; }
.dfx-card-h h3 { font-family: 'Nunito', system-ui, sans-serif; font-size: 1.04rem; font-weight: 900; color: var(--ink); line-height: 1.25; }
.dfx-card-h p { font-size: .84rem; color: #6B5142; margin-top: 4px !important; line-height: 1.45; }
.dfx-tiers { display: flex; align-items: center; gap: 0; }
.dfx-tier { position: relative; display: flex; flex-direction: column; align-items: center; gap: 3px; flex: 1; font-size: .64rem; font-weight: 800; color: #b09a80; }
.dfx-tier::before { content: ""; position: absolute; top: 11px; left: -50%; right: 50%; height: 3px; background: #EADBC4; z-index: 0; }
.dfx-tier:first-child::before { display: none; }
.dfx-tier.done::before, .dfx-tier.cur::before { background: var(--c); }
.dfx-tier b { position: relative; z-index: 1; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: #F3E6D2; color: #a08769; font-size: .66rem; border: 2px solid var(--card); }
.dfx-tier b svg { width: 12px; height: 12px; }
.dfx-tier.done b { background: var(--c); color: #fff; }
.dfx-tier.cur b { background: #fff; color: var(--c); box-shadow: 0 0 0 2px var(--c); }
.dfx-tier.cur { color: var(--c); }
.dfx-card-foot { display: flex; align-items: center; gap: 10px; }
.dfx-card.done { background: #F6F1E8; box-shadow: none; }
.dfx-card.done .dfx-ic { background: #4C7A3A; box-shadow: none; }
.dfx-card.done .dfx-card-h small { color: #8a9a7e; }
.dfx-card.just { animation: dfxPop .6s ease; }
@keyframes dfxPop { 35% { transform: scale(1.03); box-shadow: 0 16px 34px rgba(232,184,75,.45); } }
.dfx-empty { grid-column: 1 / -1; text-align: center; padding: 50px 20px; color: var(--mute); background: var(--card); border: 1px dashed var(--line); border-radius: 20px; }
.dfx-empty svg { width: 40px; height: 40px; color: #D9C4A6; margin-bottom: 8px; }
.dfx-allbanner { display: flex; align-items: center; gap: 14px; margin-top: 18px; padding: 16px 20px; border-radius: 18px; background: linear-gradient(135deg, #2A1C12, #3C2918); color: #FFF1D6; border: 2px solid #E8B84B; }
.dfx-allbanner svg { width: 28px; height: 28px; color: #E8B84B; flex-shrink: 0; }

/* ---------- Pluie de Nuggets ---------- */
.dfx-fly { position: fixed; z-index: 2000; width: 22px; height: 22px; pointer-events: none; animation: dfxFly .9s cubic-bezier(.4,0,.6,1) forwards; }
.dfx-fly svg { width: 100%; height: 100%; }
@keyframes dfxFly { 0% { opacity: 0; transform: translate(0,0) scale(.4); } 20% { opacity: 1; transform: translate(var(--mx), var(--my)) scale(1.1); } 100% { opacity: 0; transform: translate(var(--tx), var(--ty)) scale(.6); } }

/* ---------- Responsive ---------- */
@media (max-width: 900px) {
  .dfx-hero-grid { grid-template-columns: 1fr; gap: 26px; padding-top: 40px; }
  .dfx-ring { order: -1; width: 150px; height: 150px; }
  .dfx-ring-c b { font-size: 2.2rem; }
  .dfx-daily { grid-template-columns: 1fr; }
  .dfx-grid { grid-template-columns: 1fr; }
  .dfx-week { grid-template-columns: auto 1fr; }
  .dfx-week-side { grid-column: 1 / -1; flex-direction: row; align-items: center; justify-content: space-between; }
}
@media (max-width: 560px) {
  .dfx-wrap { padding: 0 14px; }
  .dfx-hero-grid { padding: 30px 16px 34px; }
  .dfx-kpis { gap: 8px; }
  .dfx-kpi { min-width: 0; flex: 1 1 calc(50% - 8px); padding: 12px 14px; }
  .dfx-kpi b { font-size: 1.2rem; }
  .dfx-claimall { flex-wrap: wrap; }
  .dfx-claimall .dfx-btn { width: 100%; }
  .dfx-week { padding: 20px; gap: 14px; }
  .dfx-week-ic { width: 48px; height: 48px; border-radius: 14px; }
  .dfx-week-ic svg { width: 24px; height: 24px; }
  .dfx-bonus { flex-wrap: wrap; }
  .dfx-card { padding: 16px 14px 14px; }
  .dfx-ic { width: 44px; height: 44px; border-radius: 14px; }
  .dfx-card-foot { flex-wrap: wrap; }
  .dfx-card-foot .dfx-prog { flex-basis: 100%; }
}
`;
  dfStyle.textContent += `
/* Icône de monnaie commune, y compris dans les rubriques chargées à la demande. */
svg:has(> path[d^="M20,55 Q10,30 35,20"]){background:transparent url("images/currency/nugget-gold.webp") center/126% no-repeat}
svg:has(> path[d^="M20,55 Q10,30 35,20"]) > *{visibility:hidden}
#dfx{--ink:#20283f;--bg:#f4f5fa;--line:#d8dce8;--card:#fff}
#dfx .dfx-hero{background:radial-gradient(ellipse at 90% 0,#67578980,transparent 58%),linear-gradient(110deg,#15263c,#283853 62%,#3a3453)}
#dfx .dfx-hero:before{display:none}
#dfx .dfx-hero-grid{padding-block:36px}
#dfx .dfx-kpi small,#dfx .dfx-hero-sub{color:#dae5ff}
#dfx .dfx-filters{position:static;background:none}
#dfx .dfx-cats,#dfx .dfx-seg{display:flex;flex-wrap:wrap;overflow:visible;height:auto;width:100%;max-height:none}
#dfx .dfx-seg{width:fit-content;max-width:100%;background:#e3e8f3;border-radius:16px}
#dfx .dfx-cat{height:auto;min-height:36px;color:#394660;white-space:normal}
#dfx .dfx-cat.on,#dfx .dfx-seg button.on{color:white;background:linear-gradient(120deg,#344968,#4e4570);border-color:transparent}
#dfx .dfx-cat.on em,#dfx .dfx-seg button.on em{color:white}
#dfx .dfx-card,#dfx .dfx-mis{border-radius:16px;box-shadow:0 4px 15px #2738540c}
#dfx .dfx-card.ready,#dfx .dfx-mis.ready{border-color:#92723a;box-shadow:inset 3px 0 #c79b4e}
#dfx .dfx-card.ready:after,#dfx .dfx-mis.ready:after{display:none}
#dfx .dfx-card[data-pin-target]{outline:3px solid #727db3;outline-offset:2px}
#dfx .dfx-card{scroll-margin-block:110px 20px}
#dfx .dfx-claim{color:#182846;background:linear-gradient(125deg,#c4e4fa,#d2c9f4)}
#df-pin-notice{position:fixed;z-index:30;bottom:max(16px,env(safe-area-inset-bottom));left:16px;max-width:calc(100vw - 32px);text-align:left;padding:12px 18px;border-radius:14px;background:linear-gradient(115deg,#1e3952,#393555);border:1px solid #a9bce3;color:white;font:700 14px/1.4 system-ui;box-shadow:0 5px 18px #09152838;cursor:pointer}
#df-pin-notice small{display:block;font-size:11px;color:#d6dfff}
#df-pin-notice[hidden],body:not(.cl-world-home) #df-pin-notice{display:none}
@media(max-width:620px){#dfx .dfx-cats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#dfx .dfx-cat{min-width:0;padding:6px 9px;justify-content:flex-start}#dfx .dfx-cat em{margin-left:auto}#dfx .dfx-cat.all{grid-column:1/-1}#dfx .dfx-seg button{padding-inline:9px}}
`;
  document.head.appendChild(dfStyle);

  /* ============================================================
     8. UTILITAIRES D'AFFICHAGE
     ============================================================ */

  function dfEscape(str) { return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function dfN(n) { return Number(n || 0).toLocaleString('fr-FR'); }
  function dfBar(cur, target, color) {
    const pct = target ? Math.min(100, Math.round(cur / target * 100)) : 0;
    return `<div class="dfx-prog" style="${color ? `--c:${color}` : ''}"><div class="dfx-bar"><i class="${pct >= 100 ? 'full' : ''}" style="width:${pct}%"></i></div><span>${dfN(cur)} / ${dfN(target)}</span></div>`;
  }
  function dfToast(msg) {
    let zone = document.getElementById('df-toast-zone');
    if (!zone) {
      document.body.insertAdjacentHTML('beforeend', '<div class="rs-toast-zone" id="df-toast-zone"></div>');
      zone = document.getElementById('df-toast-zone');
    }
    const el = document.createElement('div');
    el.className = 'rs-toast';
    el.textContent = msg;
    zone.appendChild(el);
    setTimeout(() => { el.classList.add('leaving'); setTimeout(() => el.remove(), 300); }, 2600);
  }
  // Petite gerbe de Nuggets qui part du bouton vers le compteur du site
  function dfBurst(fromEl, count) {
    if (!fromEl || !fromEl.getBoundingClientRect) return;
    const r = fromEl.getBoundingClientRect();
    const target = document.getElementById('ng-counter');
    const t = target ? target.getBoundingClientRect() : { left: window.innerWidth - 60, top: 20, width: 0, height: 0 };
    const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
    const tx = (t.left + t.width / 2) - x0, ty = (t.top + t.height / 2) - y0;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      el.className = 'dfx-fly';
      el.innerHTML = I.nugget;
      el.style.left = (x0 - 11) + 'px';
      el.style.top = (y0 - 11) + 'px';
      el.style.setProperty('--mx', ((Math.random() - .5) * 120).toFixed(0) + 'px');
      el.style.setProperty('--my', (-30 - Math.random() * 70).toFixed(0) + 'px');
      el.style.setProperty('--tx', tx.toFixed(0) + 'px');
      el.style.setProperty('--ty', ty.toFixed(0) + 'px');
      el.style.animationDelay = (i * 55) + 'ms';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1100 + i * 55);
    }
  }
  function dfGoto(id) {
    if (!id || typeof window.navigateTo !== 'function') return;
    window.navigateTo(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ============================================================
     9. CONSTRUCTION DE LA PAGE
     ============================================================ */

  const dfSection = document.getElementById('defis');
  if (!dfSection) return;

  dfSection.innerHTML = `
    <div class="dfx" id="dfx">
      <header class="dfx-hero">
        <div class="dfx-wrap dfx-hero-grid" style="padding-left:28px;padding-right:28px">
          <div>

            <h1>Défis</h1>
            <p class="dfx-hero-sub">Suis tes défis, épingle celui qui t’intéresse et récupère tes Nuggets.</p>
            <div class="dfx-kpis">
              <div class="dfx-kpi"><small>Défis accomplis</small><b id="dfx-k-done">0</b></div>
              <div class="dfx-kpi"><small>Nuggets gagnés</small><b>${I.nugget}<span id="dfx-k-earned">0</span></b></div>
              <div class="dfx-kpi"><small>Jours de missions</small><b id="dfx-k-days">0</b></div>
            </div>
            <div class="dfx-claimall" id="dfx-claimall" hidden>
              <span id="dfx-claimall-txt"></span>
              <button class="dfx-btn gold" type="button" id="dfx-claimall-btn">${I.gift} Tout réclamer</button>
            </div>
          </div>
          <div class="dfx-ring" aria-hidden="true">
            <svg viewBox="0 0 200 200"><defs><linearGradient id="dfxGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE39A"/><stop offset="1" stop-color="#C97B3D"/></linearGradient></defs>
              <circle class="trk" cx="100" cy="100" r="86"/><circle class="val" id="dfx-ring-val" cx="100" cy="100" r="86" stroke-dasharray="0 999"/></svg>
            <div class="dfx-ring-c"><b id="dfx-ring-pct">0<small>%</small></b><span>de tous les défis</span></div>
          </div>
        </div>
      </header>

      <div class="dfx-wrap">
        <section class="dfx-sec">
          <div class="dfx-sec-h">
            <div><h2>Missions du jour</h2><p>Trois missions rapides, renouvelées chaque nuit à minuit.</p></div>
            <span class="dfx-timer">${I.clock}<span>Nouvelles missions dans <b id="dfx-t-day">--</b></span></span>
          </div>
          <div class="dfx-daily" id="dfx-daily"></div>
          <div id="dfx-bonus"></div>
          <div id="dfx-week"></div>
        </section>

        <section class="dfx-sec" id="dfx-all">
          <div class="dfx-sec-h"><div><h2>Tous les défis</h2><p>Choisis une catégorie ou retrouve les récompenses prêtes à réclamer.</p></div></div>
          <div class="dfx-filters">
            <div class="dfx-seg" id="dfx-seg"></div>
            <div class="dfx-cats" id="dfx-cats"></div>
          </div>
          <div class="dfx-grid" id="dfx-grid"></div>
          <div id="dfx-allbanner"></div>
        </section>
      </div>
    </div>
  `;
  const $ = (id) => document.getElementById(id);

  let dfFilterStatus = 'all';
  let dfFilterGroup = 'all';

  /* ---------- En-tête ---------- */
  function dfRenderHeader() {
    const done = DEFIS.filter(dfIsDone).length;
    const pct = DEFIS.length ? Math.round(done / DEFIS.length * 100) : 0;
    $('dfx-k-done').textContent = `${done} / ${DEFIS.length}`;
    $('dfx-k-earned').textContent = dfN(dfEarnedTotal());
    $('dfx-k-days').textContent = dfN(dfMissionDaysCount());
    $('dfx-ring-pct').innerHTML = `${pct}<small>%</small>`;
    const C = 2 * Math.PI * 86;
    $('dfx-ring-val').setAttribute('stroke-dasharray', `${(C * pct / 100).toFixed(1)} ${C.toFixed(1)}`);
    const cl = dfClaimables();
    const box = $('dfx-claimall');
    box.hidden = cl.length === 0;
    if (cl.length) {
      const total = cl.reduce((s, c) => s + c.reward, 0);
      $('dfx-claimall-txt').innerHTML = `<b>${cl.length} récompense${cl.length > 1 ? 's' : ''}</b> t'attend${cl.length > 1 ? 'ent' : ''}, soit <b>${dfN(total)} Nuggets</b>.`;
    }
  }

  /* ---------- Missions du jour + bonus + semaine ---------- */
  function dfMissionFoot(item, kind) {
    const m = item.m;
    if (item.claimed) return `<span class="dfx-ok">${I.check} Récupéré</span><span class="dfx-rew" style="margin-left:auto">${I.nugget} +${m.reward}</span>`;
    if (item.ready) return `<span class="dfx-rew">${I.nugget} +${m.reward}</span><button class="dfx-claim" type="button" data-dfx-${kind}="${m.id}" style="margin-left:auto">${I.gift} Réclamer</button>`;
    return `${dfBar(item.val, m.target, m.color)}<span class="dfx-rew">${I.nugget} +${m.reward}</span>`;
  }
  function dfRenderDaily() {
    const items = dfDailyMissions();
    $('dfx-daily').innerHTML = items.map(it => `
      <div class="dfx-mis ${it.claimed ? 'claimed' : ''} ${it.ready ? 'ready' : ''}" style="--c:${it.m.color}">
        <div class="dfx-mis-top">
          <span class="dfx-mis-ic">${it.claimed ? I.check : it.m.icon}</span>
          <div class="dfx-mis-t"><b>${dfEscape(it.m.title)}</b><small>${dfEscape(it.m.sub)}</small></div>
          ${!it.claimed && !it.ready && it.m.go ? `<button class="dfx-go" type="button" data-dfx-go="${it.m.go}">Y aller ${I.arrow}</button>` : ''}
        </div>
        <div class="dfx-mis-foot">${dfMissionFoot(it, 'mis')}</div>
      </div>`).join('');
    const doneN = items.filter(i => i.claimed).length;
    const rec = dfDailyRec();
    const ready = dfDailyBonusReady();
    $('dfx-bonus').innerHTML = `
      <div class="dfx-bonus ${rec.bonus ? 'done' : ''}">
        <span class="dfx-bonus-ic">${rec.bonus ? I.check : I.star}</span>
        <div class="dfx-bonus-t">${rec.bonus
          ? `<b>Journée parfaite !</b> Les 3 missions sont faites, bonus de ${DF_DAILY_BONUS} Nuggets récupéré. À demain !`
          : `<b>Bonus de la journée : +${DF_DAILY_BONUS} Nuggets</b> si tu récupères les 3 missions.`}</div>
        <span class="dfx-dots">${items.map(i => `<i class="${i.claimed ? 'on' : ''}"></i>`).join('')}</span>
        ${ready ? `<button class="dfx-claim" type="button" data-dfx-bonus="1">${I.gift} +${DF_DAILY_BONUS}</button>` : `<span class="dfx-prog" style="flex:0 0 auto"><span>${doneN} / 3</span></span>`}
      </div>`;
    const w = dfWeekly();
    $('dfx-week').innerHTML = `
      <div class="dfx-week ${w.claimed ? 'claimed' : ''}">
        <span class="dfx-week-ic">${w.claimed ? I.check : w.m.icon}</span>
        <div>
          <small class="k">Défi de la semaine</small>
          <h3>${dfEscape(w.m.title)}</h3>
          ${w.claimed ? `<span class="dfx-ok" style="color:#A8D48F">${I.check} Récupéré, un nouveau défi arrive lundi</span>` : dfBar(w.val, w.m.target, '#E8B84B')}
        </div>
        <div class="dfx-week-side">
          <span class="dfx-timer">${I.clock}<span>Fin dans <b id="dfx-t-week">--</b></span></span>
          ${w.ready ? `<button class="dfx-claim" type="button" data-dfx-week="1">${I.gift} Réclamer +${w.m.reward} et ${DF_WEEKLY_BOOSTERS} boosters</button>` : `<span class="dfx-rew">${I.nugget} +${w.m.reward}</span>${dfBoostTag(DF_WEEKLY_BOOSTERS)}`}
        </div>
      </div>`;
  }

  /* ---------- Filtres ---------- */
  function dfMatchesStatus(d, st) {
    if (dfFilterStatus === 'ready') return st.ready;
    if (dfFilterStatus === 'progress') return !st.ready && !st.done;
    if (dfFilterStatus === 'done') return st.done;
    return true;
  }
  function dfRenderFilters(states) {
    const cnt = { all: DEFIS.length, ready: 0, progress: 0, done: 0 };
    DEFIS.forEach(d => { const s = states[d.key]; if (s.ready) cnt.ready++; else if (s.done) cnt.done++; else cnt.progress++; });
    $('dfx-seg').innerHTML = [['all', 'Tous'], ['ready', 'À réclamer'], ['progress', 'En cours'], ['done', 'Terminés']].map(([k, l]) =>
      `<button type="button" class="${dfFilterStatus === k ? 'on' : ''} ${k === 'ready' && cnt.ready ? 'hot' : ''}" aria-pressed="${dfFilterStatus === k}" data-dfx-status="${k}">${l}<em>${cnt[k]}</em></button>`).join('');
    const groups = DF_GROUP_ORDER.filter(g => DEFIS.some(d => d.group === g));
    $('dfx-cats').innerHTML = `<button type="button" class="dfx-cat all ${dfFilterGroup === 'all' ? 'on' : ''}" style="--c:#6B4A2B" aria-pressed="${dfFilterGroup === 'all'}" data-dfx-group="all">Toutes les catégories</button>` +
      groups.map(g => {
        const info = DF_GROUPS[g];
        const list = DEFIS.filter(d => d.group === g);
        const done = list.filter(d => states[d.key].done).length;
        const ready = list.some(d => states[d.key].ready);
        return `<button type="button" class="dfx-cat ${dfFilterGroup === g ? 'on' : ''}" style="--c:${info.color}" aria-pressed="${dfFilterGroup === g}" data-dfx-group="${g}"><i>${info.icon}</i>${info.label}${ready ? ' •' : ''} <em>${done}/${list.length}</em></button>`;
      }).join('');
  }

  /* ---------- Cartes ---------- */
  function dfCardHTML(d, st, idx) {
    const g = DF_GROUPS[d.group] || { label: d.group, color: '#C97B3D' };
    const tiers = dfIsTiered(d) && d.tiers.length > 1
      ? `<div class="dfx-tiers">${d.tiers.map((t, i) => {
          const cls = i < st.tierIndex || st.done ? 'done' : (i === st.tierIndex ? 'cur' : '');
          return `<div class="dfx-tier ${cls}"><b>${cls === 'done' ? I.check : i + 1}</b>${dfN(t.target)} · +${t.reward}${t.boosters ? ` · ${t.boosters} booster${t.boosters > 1 ? 's' : ''}` : ''}</div>`;
        }).join('')}</div>` : '';
    let foot;
    if (st.done) foot = `<span class="dfx-ok">${I.check} Terminé</span><span class="dfx-rew" style="margin-left:auto;opacity:.7">${I.nugget} ${dfIsTiered(d) ? dfN(d.tiers.reduce((s, t) => s + t.reward, 0)) : '+' + st.reward}</span>`;
    else if (st.ready) foot = `${dfBar(st.current, st.target, g.color)}<button class="dfx-claim" type="button" data-dfx-claim="${d.key}">${I.gift} Réclamer +${st.reward}${st.boosters ? ` et ${st.boosters} booster${st.boosters > 1 ? 's' : ''}` : ''}</button>`;
    else foot = `${dfBar(st.current, st.target, g.color)}<span class="dfx-rew">${I.nugget} +${st.reward}</span>${dfBoostTag(st.boosters)}${d.go ? `<button class="dfx-go" type="button" data-dfx-go="${d.go}" aria-label="Ouvrir l’activité">${I.arrow}</button>` : ''}`;
    return `
      <article class="dfx-card ${st.done ? 'done' : ''} ${st.ready ? 'ready' : ''}" data-dfx-card="${d.key}" style="--c:${g.color};animation-delay:${Math.min(idx || 0, 12) * 30}ms">
        <div class="dfx-card-top">
          <span class="dfx-ic">${st.done ? I.check : (d.icon || g.icon)}</span>
          <div class="dfx-card-h"><small>${g.label}${dfIsTiered(d) && d.tiers.length > 1 && !st.done ? ` · palier ${st.tierIndex + 1}/${d.tiers.length}` : ''}</small><h3>${dfEscape(d.title)}</h3><p>${dfEscape(st.desc)}</p></div>
        </div>
        ${tiers}
        ${!st.done || pinnedKey() === d.key ? `<button type="button" class="cn-pin" data-dfx-pin="${d.key}" aria-pressed="${pinnedKey() === d.key}">${pinnedKey() === d.key ? 'Désépingler' : 'Épingler dans Mon espace'}</button>` : ''}
        <div class="dfx-card-foot">${foot}</div>
      </article>`;
  }
  function dfRenderGrid(states) {
    let list = DEFIS.filter(d => (dfFilterGroup === 'all' || d.group === dfFilterGroup) && dfMatchesStatus(d, states[d.key]));
    const rank = (d) => { const s = states[d.key]; return s.ready ? 0 : s.done ? 2 : 1; };
    const pct = (d) => { const s = states[d.key]; return s.target ? s.current / s.target : 0; };
    list = list.map((d, i) => ({ d, i })).sort((a, b) => rank(a.d) - rank(b.d) || (rank(a.d) === 1 ? pct(b.d) - pct(a.d) : 0) || a.i - b.i).map(x => x.d);
    $('dfx-grid').innerHTML = list.length
      ? list.map((d, i) => dfCardHTML(d, states[d.key], i)).join('')
      : `<div class="dfx-empty">${I.trophy}<div>${dfFilterStatus === 'ready' ? 'Rien à réclamer pour le moment. Continue de jouer !' : dfFilterStatus === 'done' ? 'Aucun défi terminé dans cette catégorie… pour l\'instant.' : 'Aucun défi ici.'}</div></div>`;
  }

  /* ---------- Bonus « tous les défis » (conservé) ---------- */
  const DF_COMPLETE_KEY = 'cannelleDefisAllCompleteBonusClaimed';
  const DF_COMPLETE_BONUS = 120;
  function dfCheckAllComplete() {
    const all = DEFIS.every(dfIsDone);
    const zone = $('dfx-allbanner');
    if (!all) { zone.innerHTML = ''; return; }
    let claimed = false;
    try { claimed = localStorage.getItem(DF_COMPLETE_KEY) === '1'; } catch (e) { /* silencieux */ }
    if (!claimed) {
      try { localStorage.setItem(DF_COMPLETE_KEY, '1'); } catch (e) { /* silencieux */ }
      dfEarn(DF_COMPLETE_BONUS, 'Défis : tous accomplis');
      if (typeof launchConfetti === 'function') launchConfetti(60);
    }
    zone.innerHTML = `<div class="dfx-allbanner">${I.trophy}<div><b>Tous les défis sont accomplis !</b> Bonus de ${DF_COMPLETE_BONUS} Nuggets débloqué. Les missions du jour continuent, elles.</div></div>`;
  }

  /* ---------- Rendu complet (uniquement si quelque chose a changé) ---------- */
  let dfLastSig = '';
  function dfSignature(states) {
    const d = dfDailyMissions().map(x => [x.m.id, x.val, x.claimed]);
    const w = dfWeekly();
    return JSON.stringify([states, d, [w.m.id, w.val, w.claimed], dfDailyRec().bonus, dfFilterStatus, dfFilterGroup]);
  }
  function dfRender(force) {
    const states = {};
    DEFIS.forEach(d => { states[d.key] = dfState(d); });
    const sig = dfSignature(states);
    if (!force && sig === dfLastSig) return;
    dfLastSig = sig;
    dfRenderHeader();
    dfRenderDaily();
    dfRenderFilters(states);
    dfRenderGrid(states);
    dfCheckAllComplete();
    dfTickTimers();
  }
  // Attendre que le navigateur ait activé la page et reconstruit la grille.
  window.cannelleOuvrirDefiEpingle = function(){
    const d=DEFIS.find(item=>item.key===pinnedKey());
    if(!d)return false;
    if(window.CannelleUI?.navigate)window.CannelleUI.navigate('defis');
    else dfGoto('defis');
    dfFilterStatus='all';
    dfFilterGroup=d.group;
    dfRender(true);
    requestAnimationFrame(()=>{
      const card=dfSection.querySelector('[data-dfx-card="'+CSS.escape(d.key)+'"]');
      if(!card||!dfSection.classList.contains('active'))return;
      card.dataset.pinTarget='';
      card.tabIndex=-1;
      const focusTarget=card.querySelector('[data-dfx-claim]')||card;
      focusTarget.focus({preventScroll:true});
      card.scrollIntoView({block:'center',behavior:'instant'});
    });
    return true;
  };
  const notice=document.createElement('button');
  notice.type='button';notice.id='df-pin-notice';notice.hidden=true;
  const noticeLabel=document.createElement('small');
  noticeLabel.textContent='Défi épinglé · Récompense disponible';
  const noticeTitle=document.createElement('span');
  notice.append(noticeLabel,noticeTitle);
  notice.onclick=()=>window.cannelleOuvrirDefiEpingle();
  document.body.append(notice);
  function syncNotice(){
    if(document.hidden||!document.body.classList.contains('cl-world-home')){notice.hidden=true;return;}
    const pinned=window.cannelleDefiEpingle();
    notice.hidden=!pinned?.ready;
    if(pinned?.ready && noticeTitle.textContent!==pinned.title)noticeTitle.textContent=pinned.title;
  }
  window.addEventListener('cannelle:navigate',syncNotice);
  window.addEventListener('storage',syncNotice);
  window.addEventListener('pageshow',syncNotice);
  document.addEventListener('visibilitychange',syncNotice);
  syncNotice();
  function dfTickTimers() {
    const a = $('dfx-t-day'), b = $('dfx-t-week');
    if (a) a.textContent = dfFmtCountdown(dfMsToMidnight());
    if (b) b.textContent = dfFmtCountdown(dfMsToMonday());
  }

  /* ---------- Interactions ---------- */
  function dfCelebrate(btn, reward) {
    dfBurst(btn, Math.min(10, Math.max(4, Math.round(reward / 25))));
    if (reward >= 150 && typeof launchConfetti === 'function') launchConfetti(30);
  }
  dfSection.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || !dfSection.contains(t)) return;
    if (t.dataset.dfxPin) {
      const key = t.dataset.dfxPin;
      try {
        if (pinnedKey() === key) localStorage.removeItem(pinKey);
        else localStorage.setItem(pinKey, key);
      } catch { return; }
      dfRender(true);
      dfSection.querySelector('[data-dfx-pin="' + CSS.escape(key) + '"]')?.focus({preventScroll:true});
      return;
    }
    if (t.dataset.dfxGo) { dfGoto(t.dataset.dfxGo); return; }
    if (t.dataset.dfxStatus) { dfFilterStatus = t.dataset.dfxStatus; dfRender(true); return; }
    if (t.dataset.dfxGroup) { dfFilterGroup = t.dataset.dfxGroup; dfRender(true); return; }
    if (t.dataset.dfxClaim) {
      const d = DEFIS.find(x => x.key === t.dataset.dfxClaim);
      if (!d) return;
      const st = dfState(d);
      const got = dfClaimDefi(d);
      if (!got) return;
      dfCelebrate(t, got);
      dfToast(st.tierIndex !== undefined && d.tiers && dfTiersDone(d) < d.tiers.length ? `Palier franchi : ${d.title} !` : `Défi accompli : ${d.title} !`);
      dfRender(true);
      const card = dfSection.querySelector(`[data-dfx-card="${d.key}"]`);
      if (card) card.classList.add('just');
      return;
    }
    if (t.dataset.dfxMis) { const got = dfClaimMission(t.dataset.dfxMis); if (got) { dfCelebrate(t, got); dfRender(true); } return; }
    if (t.dataset.dfxBonus) { const got = dfClaimDailyBonus(); if (got) { dfCelebrate(t, got); if (typeof launchConfetti === 'function') launchConfetti(40); dfToast('Journée parfaite ! Toutes les missions sont faites.'); dfRender(true); } return; }
    if (t.dataset.dfxWeek) { const got = dfClaimWeekly(); if (got) { dfCelebrate(t, got); if (typeof launchConfetti === 'function') launchConfetti(50); dfToast('Défi de la semaine accompli !'); dfRender(true); } return; }
  });
  $('dfx-claimall-btn').addEventListener('click', e => {
    let total = 0, n = 0, guard = 0;
    // On boucle : réclamer un palier peut en rendre un autre réclamable
    let list = dfClaimables();
    while (list.length && guard++ < 50) {
      list.forEach(c => {
        let got = 0;
        if (c.kind === 'defi') got = dfClaimDefi(c.d, true);
        else if (c.kind === 'mission') got = dfClaimMission(c.id, true);
        else if (c.kind === 'weekly') got = dfClaimWeekly(true);
        else if (c.kind === 'bonus') got = dfClaimDailyBonus(true);
        if (got) { total += got; n++; }
      });
      list = dfClaimables();
    }
    if (!total) return;
    dfEarn(total, `Défis : ${n} récompense${n > 1 ? 's' : ''}`);
    dfCelebrate(e.currentTarget, total);
    if (typeof launchConfetti === 'function') launchConfetti(Math.min(80, 20 + n * 6));
    dfToast(`${n} récompense${n > 1 ? 's' : ''} récupérée${n > 1 ? 's' : ''} : +${dfN(total)} Nuggets !`);
    dfRender(true);
  });

  /* ============================================================
     10. INITIALISATION
     ============================================================ */

  dfRender(true);
  // Compte à rebours chaque seconde, progression toutes les 4 s,
  // uniquement quand la page est affichée.
  setInterval(() => { if (dfSection.classList.contains('active')) dfTickTimers(); }, 1000);
  setInterval(() => { if (dfSection.classList.contains('active')) { dfMarkVisitDay(); dfRender(false); } else syncNotice(); }, 4000);
  new MutationObserver(() => { if (dfSection.classList.contains('active')) { dfMarkVisitDay(); dfRender(true); } })
    .observe(dfSection, { attributes: true, attributeFilter: ['class'] });

  // Pour d'autres fichiers (ex. pastille dans le menu) : nombre de récompenses à réclamer
  window.cannelleDefisClaimableCount = function () { return dfClaimables().length; };

})();
