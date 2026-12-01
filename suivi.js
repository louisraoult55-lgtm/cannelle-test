/* ============================================================
   SUIVI D'ACTIVITÉ — Cannelle World  (journal privé pour Louis)
   ------------------------------------------------------------
   Observateur passif. Il n'ajoute aucun bouton, aucun texte, aucune
   fenêtre : rien n'est visible pour la joueuse. Il enregistre dans le
   navigateur ce qui est fait sur le site (visites, rubriques, jeux,
   progression) et, SI et seulement si une configuration Firebase est
   fournie, il l'envoie vers ton tableau de bord privé.

   Sans configuration Firebase, il se contente d'écrire dans le
   localStorage local (cannelleSuiviV1) : c'est ce qui permet de tout
   tester ici, et c'est la base que la synchro enverra plus tard.

   Fichier autonome : une seule ligne <script> dans index.html, rien
   d'autre à toucher. Aucune dépendance aux autres fichiers du site.
   ============================================================ */
(() => {
  'use strict';
  if (window.CannelleSuivi) return;

  const KEY = 'cannelleSuiviV1';
  const DEVICE_KEY = 'cannelleSuiviDevice';
  const MAX_EVENTS = 400;   // journal glissant
  const MAX_SESSIONS = 120; // visites gardées
  const HEARTBEAT_MS = 10000; // battement : mise à jour « en ce moment » + durées
  const SYNC_MS = 12000;      // envoi vers Firebase (si configuré)

  /* ---- Horloge réelle, insensible au voyage dans le temps du site ----
     time-travel.js remplace Date ; performance, lui, n'est pas touché.
     On stocke donc des millisecondes « vraies » (epoch réel). */
  const now = () => Math.round(performance.timeOrigin + performance.now());

  const lire = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };

  /* ---------- Identité de l'appareil (pour distinguer Louis de Kira) ---------- */
  let device = lire(DEVICE_KEY);
  if (!device) { device = 'd' + Math.random().toString(36).slice(2, 9); ecrire(DEVICE_KEY, device); }

  /* ---------- État persistant ---------- */
  function charger() {
    try {
      const d = JSON.parse(lire(KEY) || '{}');
      return {
        device,
        sessions: Array.isArray(d.sessions) ? d.sessions : [],
        events: Array.isArray(d.events) ? d.events : [],
        snapshot: d.snapshot && typeof d.snapshot === 'object' ? d.snapshot : null,
        views: d.views && typeof d.views === 'object' ? d.views : {},   // temps cumulé par rubrique (ms)
        games: d.games && typeof d.games === 'object' ? d.games : {},   // {ouvertures, temps} par jeu
        createdAt: d.createdAt || now()
      };
    } catch (_) {
      return { device, sessions: [], events: [], snapshot: null, views: {}, games: {}, createdAt: now() };
    }
  }
  let etat = charger();
  let sauveEnAttente = false;
  function sauver() {
    if (sauveEnAttente) return;
    sauveEnAttente = true;
    requestAnimationFrame(() => {
      sauveEnAttente = false;
      etat.device = device;
      if (etat.events.length > MAX_EVENTS) etat.events = etat.events.slice(-MAX_EVENTS);
      if (etat.sessions.length > MAX_SESSIONS) etat.sessions = etat.sessions.slice(-MAX_SESSIONS);
      try { localStorage.setItem(KEY, JSON.stringify(etat)); } catch (_) { /* quota : on abandonne ce tour */ }
    });
  }

  function journal(type, extra) {
    etat.events.push(Object.assign({ t: now(), type }, extra || null));
    sauver();
  }

  /* ---------- Détection de l'activité en cours ---------- */
  const JEUX = {
    morpion: 'Morpion', blast: 'Nuggets Blast', triomino: 'Triomino',
    'course-cannelle': 'La Course de Cannelle', 'royaume-enigmes': 'Le Royaume des Énigmes',
    'coup-de-coeur-clairval': 'Amour Sucré 2', 'amour-sucre-2': 'Amour Sucré 2'
  };
  const RUBRIQUES = {
    accueil: 'Carte du monde', jeux: 'Mini-jeux', quiz: 'Quiz', defis: 'Défis',
    tirage: 'Tirage de cartes', album: 'Album', commande: 'Personnalisation',
    fiche: 'Univers de Cannelle', blog: 'Journal', reseau: 'Réseau', petition: 'Pétitions',
    boutique: 'Boutique'
  };

  function jeuEnCours() {
    const page = (document.body && document.body.dataset && document.body.dataset.page) || '';
    // Un panneau de jeu reste marqué « actif » même quand on a quitté la salle de jeux :
    // on ne compte le jeu que si la page « jeux » est réellement affichée.
    if (page === 'jeux') {
      const panel = document.querySelector('#game-card .game-panel.active');
      if (panel && panel.id && panel.id.indexOf('panel-') === 0) {
        const g = panel.id.slice(6);
        if (JEUX[g]) return g;
      }
    }
    // Quiz en cours de partie
    if (page === 'quiz') {
      const quiz = document.getElementById('quiz');
      const wrap = document.getElementById('mgz-play-wrap');
      if (quiz && quiz.classList.contains('active') && wrap && wrap.offsetParent) return 'quiz-partie';
    }
    return null;
  }
  function rubriqueEnCours() {
    return (document.body && document.body.dataset && document.body.dataset.page) || 'accueil';
  }
  function activite() {
    const jeu = jeuEnCours();
    const vue = rubriqueEnCours();
    if (jeu && jeu !== 'quiz-partie') return { kind: 'jeu', id: jeu, label: JEUX[jeu] };
    if (jeu === 'quiz-partie') return { kind: 'jeu', id: 'quiz', label: 'Quiz (en partie)' };
    return { kind: 'rubrique', id: vue, label: RUBRIQUES[vue] || vue };
  }

  /* ---------- Session en cours + cumuls ---------- */
  let session = null;
  let activiteCourante = null; // { kind, id, label, depuis }
  function ouvrirSession() {
    session = { id: 's' + now().toString(36), start: now(), lastSeen: now(), device };
    etat.sessions.push(session);
    journal('session_start', { session: session.id });
    sauver();
  }
  function battement() {
    if (document.visibilityState !== 'visible') return;
    if (!session) ouvrirSession();
    session.lastSeen = now();
    accumuler();                  // le temps de l'activité en cours grandit en direct
    basculer(activite());         // détecte un éventuel changement d'activité
    session.activite = activiteCourante ? { id: activiteCourante.id, label: activiteCourante.label, kind: activiteCourante.kind } : null;
    instantane();                 // photo de la progression (si elle a bougé)
    sauver();
  }
  // Verse dans le bon compteur le temps écoulé depuis le dernier versement, sans changer d'activité.
  function accumuler() {
    if (!activiteCourante) return;
    const t = now();
    const dt = t - activiteCourante.depuis;
    activiteCourante.depuis = t;
    if (dt <= 0 || dt > 20 * 60000) return; // garde-fou : un onglet laissé ouvert ne gonfle pas les compteurs
    if (activiteCourante.kind === 'jeu') {
      const g = etat.games[activiteCourante.id] || (etat.games[activiteCourante.id] = { label: activiteCourante.label, ouvertures: 0, temps: 0 });
      g.temps += dt; g.label = activiteCourante.label;
    } else {
      etat.views[activiteCourante.id] = (etat.views[activiteCourante.id] || 0) + dt;
    }
  }
  function basculer(act) {
    if (activiteCourante && activiteCourante.id === act.id && activiteCourante.kind === act.kind) return;
    const t = now();
    // clôture de l'activité précédente
    if (activiteCourante) {
      accumuler();
      journal(activiteCourante.kind === 'jeu' ? 'jeu_fin' : 'vue_fin',
        { id: activiteCourante.id, label: activiteCourante.label, duree: Math.max(0, t - activiteCourante.debut) });
    }
    // ouverture de la nouvelle
    activiteCourante = { kind: act.kind, id: act.id, label: act.label, depuis: t, debut: t };
    if (act.kind === 'jeu') {
      const g = etat.games[act.id] || (etat.games[act.id] = { label: act.label, ouvertures: 0, temps: 0 });
      g.ouvertures += 1; g.label = act.label; g.dernier = t;
      journal('jeu_debut', { id: act.id, label: act.label });
    } else {
      journal('vue_debut', { id: act.id, label: act.label });
    }
  }

  /* ---------- Photo de la progression ---------- */
  function appeler(nom, defaut) { try { return typeof window[nom] === 'function' ? window[nom]() : defaut; } catch (_) { return defaut; } }
  const PETITIONS = ['nuggets-gratuits', 'candidature-presidentielle', 'prison-abandon', 'amour-sucre-saison-2',
    'plus-grand-chihuahua', 'plus-rapide-chihuahua', 'investisseur-mysterieux', 'carte-clash-royale',
    'recherche-sopk', 'canari-disparu', 'chien-tenerife', 'remboursement-livre'];
  function litJSON(k) { try { return JSON.parse(lire(k) || 'null'); } catch (_) { return null; } }

  function photo() {
    const album = appeler('cannelleGetAlbumProgress', null);
    let defisFaits = 0, defisTotal = 0;
    try {
      const d = appeler('cannelleProgressionDefis', []);
      if (Array.isArray(d)) { defisTotal = d.length; defisFaits = d.filter(x => x && x.count >= x.total).length; }
    } catch (_) {}
    let petitionsSignees = 0;
    try { PETITIONS.forEach(k => { if (window.cannelleIsPetitionComplete && window.cannelleIsPetitionComplete(k)) petitionsSignees++; }); } catch (_) {}
    let jeuxDebloques = [];
    try { jeuxDebloques = litJSON('cannelleJeuxDebloques') || []; } catch (_) {}
    // Avancement des gros jeux (valeurs brutes, petites)
    const course = litJSON('course_cannelle_v1');
    const royaume = litJSON('royaume_enigmes_v1');
    return {
      t: now(),
      nuggets: appeler('cannelleGetNuggets', null),
      album: album ? { unlocked: album.unlocked, total: album.total } : null,
      defis: { faits: defisFaits, total: defisTotal },
      petitionsSignees,
      jeuxDebloques: Array.isArray(jeuxDebloques) ? jeuxDebloques.length : 0,
      premiereVisite: lire('cannelleSiteFirstVisitDate') || null,
      joursAbsents: Number(lire('cannelleJoursAbsents')) || 0,
      centPourCent: !!lire('cannelleCentPourCentAnnonce'),
      course: course ? { medailles: compterMedailles(course) } : null,
      royaume: royaume ? { resolus: compterResolus(royaume) } : null
    };
  }
  function compterMedailles(c) {
    try {
      const m = c.medals || c.medailles || c.gold || {};
      if (Array.isArray(m)) return m.length;
      if (m && typeof m === 'object') return Object.values(m).filter(Boolean).length;
    } catch (_) {}
    return null;
  }
  function compterResolus(r) {
    try {
      const s = r.solved || r.resolus || r.done;
      if (Array.isArray(s)) return s.length;
      if (s && typeof s === 'object') return Object.values(s).filter(Boolean).length;
    } catch (_) {}
    return null;
  }
  function memeInstantane(a, b) {
    if (!a || !b) return false;
    return a.nuggets === b.nuggets && a.petitionsSignees === b.petitionsSignees &&
      a.jeuxDebloques === b.jeuxDebloques && a.centPourCent === b.centPourCent &&
      JSON.stringify(a.album) === JSON.stringify(b.album) && JSON.stringify(a.defis) === JSON.stringify(b.defis) &&
      JSON.stringify(a.course) === JSON.stringify(b.course) && JSON.stringify(a.royaume) === JSON.stringify(b.royaume);
  }
  function instantane() {
    const p = photo();
    if (!memeInstantane(etat.snapshot, p)) {
      etat.snapshot = p;
      journal('progression', { nuggets: p.nuggets, album: p.album, petitions: p.petitionsSignees });
    } else {
      etat.snapshot = p; // on garde la date la plus récente
    }
  }

  /* ---------- Synchro Firebase (inerte sans configuration) ----------
     Pour l'activer plus tard : définir, AVANT le chargement de ce
     fichier, une variable globale :
       window.CANNELLE_SUIVI_FIREBASE = {
         url: 'https://TON-PROJET-default-rtdb.europe-west1.firebasedatabase.app',
         secret: 'xxxx'   // facultatif ; sinon régler les règles de la base
       };
     L'envoi se fait par l'API REST de la Realtime Database (aucun SDK
     à charger). On n'envoie QUE le journal d'activité, rien du contenu
     privé de la cabane. */
  function cfg() { return window.CANNELLE_SUIVI_FIREBASE || null; }
  async function envoyer() {
    const c = cfg();
    if (!c || !c.url) return false;
    try {
      const base = c.url.replace(/\/$/, '');
      const chemin = '/suivi/' + encodeURIComponent(c.joueur || 'kira');
      const url = base + chemin + '.json' + (c.secret ? ('?auth=' + encodeURIComponent(c.secret)) : '');
      const corps = {
        device,
        majAt: now(),
        enLigneDepuis: session ? session.start : null,
        activite: session ? session.activite || null : null,
        snapshot: etat.snapshot,
        views: etat.views,
        games: etat.games,
        sessions: etat.sessions.slice(-40),
        events: etat.events.slice(-120)
      };
      const r = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
      return r.ok;
    } catch (_) { return false; }
  }

  /* ---------- Mise en route ---------- */
  function demarrer() {
    ouvrirSession();
    basculer(activite());
    instantane();
    sauver();
    // Changements de page en direct
    window.addEventListener('cannelle:navigate', () => { if (document.visibilityState === 'visible') { session && (session.lastSeen = now()); accumuler(); basculer(activite()); sauver(); } });
    // Ouverture / fermeture d'un jeu : la salle de jeux et le quiz changent sans changer de page,
    // on les surveille pour dater les parties à la seconde près.
    try {
      const vite = (() => { let id = 0; return () => { clearTimeout(id); id = setTimeout(() => { if (document.visibilityState === 'visible') { accumuler(); basculer(activite()); sauver(); } }, 250); }; })();
      const obs = new MutationObserver(vite);
      ['jeux', 'quiz'].forEach(sid => { const el = document.getElementById(sid); if (el) obs.observe(el, { attributes: true, attributeFilter: ['class', 'style'], childList: true, subtree: true }); });
    } catch (_) {}
    // Battement régulier
    setInterval(battement, HEARTBEAT_MS);
    // Onglet caché / revenu
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { if (!session || now() - session.lastSeen > 1800000) ouvrirSession(); battement(); }
      else { battement(); envoyer(); }
    });
    // Fermeture
    window.addEventListener('pagehide', () => { try { battement(); } catch (_) {} });
    // Synchro périodique (inerte sans configuration Firebase)
    setInterval(envoyer, SYNC_MS);
    envoyer();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer, { once: true });
  else demarrer();

  /* ---------- Petite API (pratique pour les tests et le tableau de bord) ---------- */
  window.CannelleSuivi = {
    etat: () => etat,
    activite,
    photo,
    sync: envoyer,
    reset: () => { etat = { device, sessions: [], events: [], snapshot: null, views: {}, games: {}, createdAt: now() }; sauver(); }
  };
})();
