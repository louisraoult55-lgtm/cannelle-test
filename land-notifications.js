/* Notifications de la carte : pastilles rouges dans les icônes des bâtiments. */
(function () {
  'use strict';

  const C = window.CannelleLandCore;
  if (!C || window.__cannelleNotifications) return;
  window.__cannelleNotifications = true;

  const NOTIF_SETTINGS = { enabled: true };

  const NOTIF_SEEN_KEY = 'cannelleMapNotifSeen';

  /* ---------- Lecture sans risque ---------- */

  function notifRead(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function notifCall(name) {
    try { return typeof window[name] === 'function' ? window[name]() : undefined; } catch (e) { return undefined; }
  }
  let notifSeen = notifRead(NOTIF_SEEN_KEY, {});
  if (!notifSeen || typeof notifSeen !== 'object') notifSeen = {};
  function notifSaveSeen() { try { localStorage.setItem(NOTIF_SEEN_KEY, JSON.stringify(notifSeen)); } catch (e) { /* silencieux */ } }

  function notifToday() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /* ---------- Ce qui est compté, onglet par onglet ---------- */

  const NOTIF_SOURCES = {
    tirage: () => notifCall('cannelleIsDrawFreeAvailable') ? 1 : 0,
    album: () => {
      const unlocked = notifRead('cannelleAlbumUnlocked', []), seen = notifRead('cannelleAlbumCardsSeen', []);
      if (!Array.isArray(unlocked)) return 0;
      const s = new Set(Array.isArray(seen) ? seen : []);
      return unlocked.filter(k => !s.has(k)).length;
    },
    blog: () => Number(notifCall('cannelleGetUnreadBlogCount')) || 0,
    reseau: () => {
      const st = notifRead('cannelleSocialState', null);
      if (st && Array.isArray(st.activityNotifications)) return st.activityNotifications.filter(n => n && !n.read).length;
      const el = document.getElementById('rs-notification-badge');
      return el ? (parseInt(el.textContent, 10) || 0) : 0;
    },
    quiz: () => {
      const log = notifRead('cannelleQuizDailyLog', {});
      return log && typeof log === 'object' && log[notifToday()] !== undefined ? 0 : 1;
    },
    defis: () => Number(notifCall('cannelleDefisClaimableCount')) || 0,
    commande: () => Number(notifCall('cannelleOrdersAttentionCount')) || 0,
    boutique: () => {
      const n = Number(notifCall('cannelleGetNewBoutiqueCount')) || 0;
      return Math.max(0, n - (Number(notifSeen.boutique) || 0));
    },
    // Une nouvelle pétition ouverte, pas encore vue à la Mairie.
    petition: () => {
      const keys = notifCall('cannelleOpenUnsignedPetitions');
      if (!Array.isArray(keys)) return 0;
      const seen = new Set(Array.isArray(notifSeen.petitions) ? notifSeen.petitions : []);
      return keys.filter(k => !seen.has(k)).length;
    },
    fiche: () => 0,
    jeux: () => {
      const done = notifCall('cannelleIsPetitionComplete') === undefined ? false : (() => { try { return window.cannelleIsPetitionComplete('amour-sucre-saison-2'); } catch (e) { return false; } })();
      let seen = false; try { seen = !!localStorage.getItem('cannelleAmourSucre2TileSeen'); } catch (e) { /* silencieux */ }
      return done && !seen ? 1 : 0;
    }
  };

  const NOTIF_TIPS = {
    tirage: () => 'Ton tirage gratuit t’attend',
    album: n => n > 1 ? n + ' cartes à retourner' : '1 carte à retourner',
    blog: n => n > 1 ? n + ' articles à lire' : '1 nouvel article',
    reseau: n => n > 1 ? n + ' nouvelles notifications' : '1 nouvelle notification',
    quiz: () => 'Le quiz du jour n’est pas encore fait',
    defis: n => n > 1 ? n + ' récompenses à récupérer' : '1 récompense à récupérer',
    commande: n => n > 1 ? n + ' commandes à suivre' : '1 commande à suivre',
    boutique: n => n > 1 ? n + ' nouveautés en boutique' : '1 nouveauté en boutique',
    jeux: () => 'Un nouveau jeu est apparu',
    petition: n => n > 1 ? n + ' nouvelles pétitions' : '1 nouvelle pétition',
    fiche: () => 'Va voir la maison de Cannelle'
  };
  // Premier point rouge d'office : chaque bâtiment en porte un tant que Kira ne l'a jamais ouvert.
  const NOTIF_FIRST_TIP = 'Pas encore visité';

  // Un seul bâtiment porte la pastille d'un onglet (l'Arcade pour les mini-jeux, pas le Casino)
  const NOTIF_PREFERRED = { jeux: 'arcade' };

  /* ---------- Quand Kira ouvre un onglet ---------- */

  function notifVisited(page) {
    if (page && page !== 'accueil') {
      notifSeen.visited = notifSeen.visited || {};
      if (!notifSeen.visited[page]) { notifSeen.visited[page] = 1; notifSaveSeen(); }
    }
    if (page === 'petition') {
      const keys = notifCall('cannelleOpenUnsignedPetitions');
      if (Array.isArray(keys)) { const all = new Set([...(notifSeen.petitions || []), ...keys]); notifSeen.petitions = [...all]; notifSaveSeen(); }
    }
    if (page === 'boutique') {
      const n = Number(notifCall('cannelleGetNewBoutiqueCount')) || 0;
      if (notifSeen.boutique !== n) { notifSeen.boutique = n; notifSaveSeen(); }
    }
  }
  let notifLastPage = '';
  function notifWatchPage() {
    const sec = document.querySelector('.page.active');
    const id = sec ? sec.id : '';
    if (id && id !== notifLastPage) { notifLastPage = id; notifVisited(id); }
  }

  // Vérifié même quand la carte n'est pas affichée (Kira est dans un autre onglet)
  setInterval(notifWatchPage, 700);

  /* ---------- Calcul (une fois par seconde) ---------- */

  let notifCounts = {}, notifStamp = -Infinity;

  function notifRefresh(now) {
    if (now - notifStamp < 1000) return;
    notifStamp = now;
    notifWatchPage();
    const next = {};
    for (const key of Object.keys(NOTIF_SOURCES)) {
      let n = 0;
      try { n = Math.max(0, Math.floor(Number(NOTIF_SOURCES[key]()) || 0)); } catch (e) { n = 0; }
      next[key] = n;
    }
    notifCounts = next;
  }

  function notifTargetsFor(scene) {
    const byTarget = new Map();
    for (const item of scene.items || []) {
      const cat = scene.catalog?.find(c => c.id === item.type);
      const target = cat?.target;
      if (!target || !NOTIF_SOURCES[target]) continue;
      const prev = byTarget.get(target);
      const pref = NOTIF_PREFERRED[target];
      if (!prev || (pref && item.type === pref && prev.type !== pref)) byTarget.set(target, item);
    }
    return byTarget;
  }

  // Le nombre reste disponible pour l'accessibilité ; la carte affiche un point sans chiffre.
  let cachedScene, targets;
  window.CannelleMapNotifications = {
    forItem(scene, item) {
      notifRefresh(performance.now());
      if (cachedScene !== scene) { cachedScene = scene; targets = notifTargetsFor(scene); }
      const target = scene.catalog?.find(c => c.id === item.type)?.target;
      const mine = NOTIF_SETTINGS.enabled && targets.get(target)?.id === item.id;
      if (mine && target === 'reseau' && window.CannellePanne?.active?.()) return { count: 1, tip: 'Panne de courant : la parabole a besoin de toi' };
      const count = mine ? notifCounts[target] || 0 : 0;
      if (!count && mine && !window.cannelleTutorialRunning && !notifSeen.visited?.[target]) return { count: 1, tip: target === 'fiche' ? NOTIF_TIPS.fiche() : NOTIF_FIRST_TIP };
      return { count, tip: count ? NOTIF_TIPS[target]?.(count) || 'Du nouveau ici' : '' };
    }
  };
  window.cannelleNotifCounts = () => { notifRefresh(performance.now()); return { ...notifCounts }; };
})();
