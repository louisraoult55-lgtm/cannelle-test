/* ============================================================
   CANNELLE WORLD — RÉSEAUX SOCIAUX (FICTIFS)
   Fichier 100% autonome : injecte son propre CSS, son propre
   bouton d'accès sur l'accueil (juste après le hero), et ses
   propres panneaux Instagram / TikTok.
   index.html et style.css n'ont jamais besoin d'être modifiés.

   Aucun vrai réseau social n'est contacté nulle part, tout est
   simulé, hors-ligne, comme le reste du site.

   ------------------------------------------------------------
   AJOUTER UNE PUBLICATION INSTAGRAM : rajoute un objet dans
   IG_POSTS ci-dessous. Rien d'autre à toucher.
   ============================================================ */

(function () {
  'use strict';

  const IG_IMG_DIR = 'images/instagram/';
  const IG_LIKED_KEY = 'cannelleIgLiked';
  const IG_FOLLOW_KEY = 'cannelleIgFollowing';
  const IG_COMMENTS_KEY = 'cannelleIgExtraComments';
  const TK_FOLLOW_KEY = 'cannelleTkFollowing';

  /* ============================================================
     1. LE PROFIL INSTAGRAM
     ============================================================ */

  const IG_PROFILE = {
    handle: 'cannelle_officiel',
    name: 'Cannelle',
    avatar: 'avatar.jpg',
    bio: "🐕 Chihuahua professionnel\n34 km/h chronométrés · Ex-Président (officieux)\n📍 Quelque part sous la couette",
    posts: 9,
    followersBase: 12400,
    following: 214
  };

  const IG_POSTS = [
    { key: 'post-chaussette', img: 'post-01.jpg', caption: "Nouvelle chaussette, qui dit mieux ? 🧦", likesBase: 842,
      comments: [{ name: 'kira.et.cannelle', text: "Encore une de perdue à cause de toi 😭" }, { name: 'shelby.la.voisine', text: "Amateur." }] },
    { key: 'post-sieste', img: 'post-02.jpg', caption: "Sieste présidentielle. Ne pas déranger.", likesBase: 1203,
      comments: [{ name: 'lechien_du_quartier', text: "Le vrai travail du président" }] },
    { key: 'post-record', img: 'post-03.jpg', caption: "34 km/h chrono. Personne ne me croit.", likesBase: 967,
      comments: [{ name: 'kira.et.cannelle', text: "Le tapis du couloir en a encore des frissons" }, { name: 'fan_officiel_1', text: "LÉGENDE" }] },
    { key: 'post-shelby', img: 'post-04.jpg', caption: "Résultat du duel avec Shelby : match nul. Encore.", likesBase: 611,
      comments: [{ name: 'shelby.la.voisine', text: "On se revoit demain 8h, comme d'habitude" }] },
    { key: 'post-nuggets', img: 'post-05.jpg', caption: "Nuggets ou rien.", likesBase: 1540,
      comments: [{ name: 'nuggets_lovers_club', text: "UN VRAI PROGRAMME POLITIQUE" }] },
    { key: 'post-fiche', img: 'post-06.jpg', caption: "Séance photo officielle pour la Fiche. Angle obligatoire.", likesBase: 733,
      comments: [] },
    { key: 'post-chaussette2', img: 'post-07.jpg', caption: "Retrouvé une chaussette. Je ne dirai pas où.", likesBase: 588,
      comments: [{ name: 'kira.et.cannelle', text: "JE LA CHERCHAIS DEPUIS UNE SEMAINE" }] },
    { key: 'post-sirene', img: 'post-08.jpg', caption: "Sirène en approche. Je gère la situation.", likesBase: 455,
      comments: [] },
    { key: 'post-portrait', img: 'post-09.jpg', caption: "Portrait du jour.", likesBase: 2011,
      comments: [{ name: 'fan_officiel_1', text: "à couper le souffle" }, { name: 'lechien_du_quartier', text: "🔥🔥🔥" }] }
  ];

  /* ============================================================
     2. LE PROFIL TIKTOK (léger, pas de fil pour l'instant)
     ============================================================ */

  const TK_PROFILE = {
    handle: 'cannelle.chien',
    name: 'Cannelle',
    avatar: 'avatar.jpg',
    bio: "Chihuahua. 34 km/h. Ex-Président.",
    followersBase: 8700
  };

  /* ============================================================
     3. CSS INJECTÉ
     ============================================================ */

  const soStyle = document.createElement('style');
  soStyle.textContent = `
/* ---------- Bloc "Suis-le sur les réseaux", sur l'accueil ---------- */
.so-follow-block {
  max-width: 720px; margin: 8px auto 0; text-align: center;
  display: flex; flex-direction: column; align-items: center; gap: 12px;
}
.so-follow-label { font-size: 0.86rem; font-weight: 800; color: #6B5142; }
.so-follow-icons { display: flex; gap: 14px; }
.so-follow-btn {
  width: 52px; height: 52px; border-radius: 50%; border: none; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  background: #FFFDF9; box-shadow: 0 6px 18px rgba(139,90,43,0.14);
  transition: transform .15s ease, box-shadow .15s ease;
}
.so-follow-btn:hover { transform: translateY(-3px); box-shadow: 0 12px 24px rgba(58,42,30,0.2); }
.so-follow-btn svg { width: 24px; height: 24px; }
.so-follow-btn.ig { color: #C2185B; }
.so-follow-btn.tk { color: #3A2A1E; }

/* ---------- Overlay commun ---------- */
.so-overlay {
  position: fixed; inset: 0; background: rgba(20,14,8,0.72); z-index: 600;
  display: none; align-items: flex-start; justify-content: center; padding: 26px 14px; overflow-y: auto;
}
.so-overlay.active { display: flex; animation: soFade .2s ease; }
@keyframes soFade { from { opacity: 0; } to { opacity: 1; } }
.so-modal {
  background: #FFFFFF; border-radius: 16px; max-width: 460px; width: 100%;
  margin-top: 20px; position: relative; overflow: hidden;
  box-shadow: 0 24px 60px rgba(0,0,0,0.4);
  animation: soPop .25s cubic-bezier(0.2,0.9,0.3,1.15);
  font-family: 'Nunito', sans-serif; color: #262626;
}
@keyframes soPop { from { transform: scale(0.94); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.so-modal-close {
  position: absolute; top: 12px; right: 12px; z-index: 5;
  width: 32px; height: 32px; border-radius: 50%;
  background: rgba(0,0,0,0.45); color: #fff; border: none; cursor: pointer;
  font-size: 1rem; font-weight: 800; display: flex; align-items: center; justify-content: center;
}

/* ---------- Instagram : en-tête de profil ---------- */
.ig-topbar { padding: 12px 16px; border-bottom: 1px solid #EFEFEF; font-weight: 800; font-size: 0.95rem; display: flex; align-items: center; gap: 6px; }
.ig-topbar svg { width: 15px; height: 15px; color: #262626; }
.ig-head { padding: 20px 16px 10px; display: flex; gap: 22px; align-items: center; }
.ig-avatar { width: 78px; height: 78px; border-radius: 50%; overflow: hidden; flex-shrink: 0; background: #EAD9BE; border: 2px solid #F0E1C8; }
.ig-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ig-stats { display: flex; gap: 22px; flex: 1; }
.ig-stat { text-align: center; }
.ig-stat b { display: block; font-size: 1.02rem; font-weight: 800; }
.ig-stat span { font-size: 0.74rem; color: #8e8e8e; }
.ig-bio-zone { padding: 6px 16px 14px; }
.ig-bio-name { font-weight: 800; font-size: 0.9rem; margin-bottom: 3px; }
.ig-bio-text { font-size: 0.84rem; line-height: 1.4; white-space: pre-line; color: #262626; }
.ig-follow-row { padding: 0 16px 16px; }
.ig-follow-btn {
  width: 100%; font-weight: 800; font-size: 0.86rem; border-radius: 8px; padding: 8px; cursor: pointer;
  background: #0095F6; color: #fff; border: none;
}
.ig-follow-btn.following { background: #EFEFEF; color: #262626; }
.ig-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; border-top: 1px solid #EFEFEF; }
.ig-grid-item { aspect-ratio: 1/1; cursor: pointer; overflow: hidden; background: #EAD9BE; }
.ig-grid-item img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .2s ease; }
.ig-grid-item:hover img { transform: scale(1.04); }

/* ---------- Instagram : vue d'un post ---------- */
.ig-post-back { display: flex; align-items: center; gap: 8px; padding: 12px 16px; border-bottom: 1px solid #EFEFEF; font-weight: 800; font-size: 0.86rem; cursor: pointer; }
.ig-post-back svg { width: 16px; height: 16px; }
.ig-post-user { display: flex; align-items: center; gap: 10px; padding: 10px 14px; }
.ig-post-user img { width: 30px; height: 30px; border-radius: 50%; object-fit: cover; }
.ig-post-user span { font-weight: 800; font-size: 0.82rem; }
.ig-post-img { width: 100%; aspect-ratio: 1/1; background: #EAD9BE; overflow: hidden; }
.ig-post-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ig-post-actions { display: flex; align-items: center; gap: 14px; padding: 10px 14px 4px; }
.ig-like-btn { background: none; border: none; cursor: pointer; padding: 0; display: flex; }
.ig-like-btn svg { width: 24px; height: 24px; color: #262626; transition: transform .15s ease; }
.ig-like-btn.liked svg { color: #ED4956; fill: #ED4956; }
.ig-like-btn:active svg { transform: scale(1.25); }
.ig-post-likes { padding: 2px 14px 6px; font-weight: 800; font-size: 0.82rem; }
.ig-post-caption { padding: 0 14px 8px; font-size: 0.84rem; line-height: 1.4; }
.ig-post-caption b { margin-right: 5px; }
.ig-comments { padding: 0 14px 10px; display: flex; flex-direction: column; gap: 6px; }
.ig-comment { font-size: 0.82rem; line-height: 1.35; }
.ig-comment b { margin-right: 5px; }
.ig-comment-form { display: flex; gap: 8px; padding: 10px 14px; border-top: 1px solid #EFEFEF; }
.ig-comment-form input { flex: 1; border: none; font-size: 0.84rem; outline: none; font-family: 'Nunito', sans-serif; }
.ig-comment-form button { background: none; border: none; color: #0095F6; font-weight: 800; font-size: 0.82rem; cursor: pointer; }
.ig-comment-form button:disabled { color: #b2dffc; cursor: default; }

/* ---------- TikTok : mini carte ---------- */
.tk-modal { max-width: 320px; text-align: center; padding: 30px 24px 26px; background: linear-gradient(180deg, #1a1a1a, #000); color: #fff; }
.tk-avatar { width: 84px; height: 84px; border-radius: 50%; overflow: hidden; margin: 0 auto 12px; border: 3px solid #fff; background: #333; }
.tk-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
.tk-handle { font-weight: 800; font-size: 1rem; margin-bottom: 4px; }
.tk-bio { font-size: 0.8rem; color: #d8d8d8; margin-bottom: 16px; }
.tk-stat { font-size: 0.86rem; font-weight: 800; margin-bottom: 20px; }
.tk-stat span { display: block; font-size: 0.68rem; color: #b8b8b8; font-weight: 700; margin-top: 2px; }
.tk-follow-btn {
  width: 100%; font-weight: 800; font-size: 0.9rem; border-radius: 8px; padding: 11px; cursor: pointer;
  background: #FE2C55; color: #fff; border: none;
}
.tk-follow-btn.following { background: #262626; color: #fff; border: 1.5px solid #444; }
.tk-note { font-size: 0.7rem; color: #9a9a9a; margin-top: 14px; }
`;
  document.head.appendChild(soStyle);

  /* ============================================================
     4. ICÔNES
     ============================================================ */

  const SO_ICONS = {
    ig: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none"/></svg>`,
    tk: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.4 2.1 4 4.5 4.3"/></svg>`,
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M15 5 6 14l9 9"/></svg>`,
    heart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M12 21s-7.5-4.7-10-9.3C.5 8 2 4.5 5.7 4c2-.3 3.7.7 4.8 2.3C11.6 4.7 13.3 3.7 15.3 4c3.7.5 5.2 4 3.7 7.7C16.5 16.3 12 21 12 21z"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`
  };

  function soEscape(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function soFormatCount(n) {
    if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '').replace('.', ',') + ' k';
    return String(n);
  }

  /* ============================================================
     5. ÉTAT + SAUVEGARDE
     ============================================================ */

  function soLoad(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function soSave(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* silencieux */ }
  }

  let igLiked = soLoad(IG_LIKED_KEY, []);
  let igFollowing = soLoad(IG_FOLLOW_KEY, false);
  let igExtraComments = soLoad(IG_COMMENTS_KEY, {}); // { postKey: [ {name, text}, ... ] }
  let tkFollowing = soLoad(TK_FOLLOW_KEY, false);

  function igIsLiked(key) { return igLiked.indexOf(key) !== -1; }

  /* ============================================================
     6. BOUTON D'ACCÈS SUR L'ACCUEIL
     ============================================================ */

  const heroEl = document.querySelector('.hero');
  if (heroEl) {
    heroEl.insertAdjacentHTML('afterend', `
      <div class="so-follow-block">
        <div class="so-follow-label">Suis Cannelle sur les réseaux</div>
        <div class="so-follow-icons">
          <button class="so-follow-btn ig" id="so-open-ig" aria-label="Instagram de Cannelle">${SO_ICONS.ig}</button>
          <button class="so-follow-btn tk" id="so-open-tk" aria-label="TikTok de Cannelle">${SO_ICONS.tk}</button>
        </div>
      </div>
    `);
  }

  document.body.insertAdjacentHTML('beforeend', `
    <div class="so-overlay" id="so-ig-overlay"><div class="so-modal" id="so-ig-modal"></div></div>
    <div class="so-overlay" id="so-tk-overlay"><div class="so-modal tk-modal" id="so-tk-modal"></div></div>
  `);

  const igOverlay = document.getElementById('so-ig-overlay');
  const igModal = document.getElementById('so-ig-modal');
  const tkOverlay = document.getElementById('so-tk-overlay');
  const tkModal = document.getElementById('so-tk-modal');

  /* ============================================================
     7. INSTAGRAM — PROFIL
     ============================================================ */

  function igOpenProfile() {
    const followers = IG_PROFILE.followersBase + (igFollowing ? 1 : 0);
    igModal.innerHTML = `
      <button class="so-modal-close" id="ig-close" aria-label="Fermer">✕</button>
      <div class="ig-topbar">${SO_ICONS.ig} ${soEscape(IG_PROFILE.handle)}</div>
      <div class="ig-head">
        <div class="ig-avatar"><img src="${IG_IMG_DIR}${IG_PROFILE.avatar}" alt="${soEscape(IG_PROFILE.name)}"></div>
        <div class="ig-stats">
          <div class="ig-stat"><b>${IG_PROFILE.posts}</b><span>publications</span></div>
          <div class="ig-stat"><b>${soFormatCount(followers)}</b><span>abonnés</span></div>
          <div class="ig-stat"><b>${IG_PROFILE.following}</b><span>abonnements</span></div>
        </div>
      </div>
      <div class="ig-bio-zone">
        <div class="ig-bio-name">${soEscape(IG_PROFILE.name)}</div>
        <div class="ig-bio-text">${soEscape(IG_PROFILE.bio)}</div>
      </div>
      <div class="ig-follow-row">
        <button class="ig-follow-btn ${igFollowing ? 'following' : ''}" id="ig-follow-btn">${igFollowing ? 'Abonné(e) ✓' : "S'abonner"}</button>
      </div>
      <div class="ig-grid" id="ig-grid"></div>
    `;
    document.getElementById('ig-close').addEventListener('click', igCloseAll);
    document.getElementById('ig-follow-btn').addEventListener('click', () => {
      igFollowing = !igFollowing;
      soSave(IG_FOLLOW_KEY, igFollowing);
      if (igFollowing && window.cannelleUnlockPhoto) window.cannelleUnlockPhoto('secret-9');
      if (igFollowing && typeof window.cannelleEarnNuggets === 'function') window.cannelleEarnNuggets(25, 'Abonné·e sur Instagram');
      igOpenProfile();
    });

    const grid = document.getElementById('ig-grid');
    grid.innerHTML = IG_POSTS.map(p => `
      <div class="ig-grid-item" data-ig-post="${p.key}"><img src="${IG_IMG_DIR}${p.img}" alt="${soEscape(p.caption)}" loading="lazy"></div>
    `).join('');
    grid.querySelectorAll('[data-ig-post]').forEach(el => {
      el.addEventListener('click', () => igOpenPost(el.dataset.igPost));
    });
    if (typeof wireImageFallback === 'function') {
      igModal.querySelectorAll('img').forEach(wireImageFallback);
    }
  }

  /* ---------- Instagram, vue d'un post ---------- */

  function igOpenPost(key) {
    const p = IG_POSTS.find(x => x.key === key);
    if (!p) return;
    const liked = igIsLiked(p.key);
    const likeCount = p.likesBase + (liked ? 1 : 0);
    const extra = igExtraComments[p.key] || [];

    igModal.innerHTML = `
      <button class="so-modal-close" id="ig-close" aria-label="Fermer">✕</button>
      <div class="ig-post-back" id="ig-post-back">${SO_ICONS.back} ${soEscape(IG_PROFILE.handle)}</div>
      <div class="ig-post-user">
        <img src="${IG_IMG_DIR}${IG_PROFILE.avatar}" alt="">
        <span>${soEscape(IG_PROFILE.handle)}</span>
      </div>
      <div class="ig-post-img"><img src="${IG_IMG_DIR}${p.img}" alt="${soEscape(p.caption)}"></div>
      <div class="ig-post-actions">
        <button class="ig-like-btn ${liked ? 'liked' : ''}" id="ig-like-btn">${SO_ICONS.heart}</button>
      </div>
      <div class="ig-post-likes">${likeCount.toLocaleString('fr-FR')} mentions J'aime</div>
      <div class="ig-post-caption"><b>${soEscape(IG_PROFILE.handle)}</b>${soEscape(p.caption)}</div>
      <div class="ig-comments" id="ig-comments">
        ${p.comments.map(c => `<div class="ig-comment"><b>${soEscape(c.name)}</b>${soEscape(c.text)}</div>`).join('')}
        ${extra.map(c => `<div class="ig-comment"><b>${soEscape(c.name)}</b>${soEscape(c.text)}</div>`).join('')}
      </div>
      <div class="ig-comment-form">
        <input type="text" id="ig-comment-input" placeholder="Ajouter un commentaire…" maxlength="140">
        <button id="ig-comment-send" disabled>Publier</button>
      </div>
    `;
    document.getElementById('ig-close').addEventListener('click', igCloseAll);
    document.getElementById('ig-post-back').addEventListener('click', igOpenProfile);
    document.getElementById('ig-like-btn').addEventListener('click', () => {
      if (igIsLiked(p.key)) igLiked = igLiked.filter(k => k !== p.key);
      else { igLiked.push(p.key); if (typeof launchConfetti === 'function') { /* trop pour un like, rien, discret ici */ } }
      soSave(IG_LIKED_KEY, igLiked);
      igOpenPost(key);
    });

    const input = document.getElementById('ig-comment-input');
    const sendBtn = document.getElementById('ig-comment-send');
    input.addEventListener('input', () => { sendBtn.disabled = !input.value.trim(); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && input.value.trim()) sendBtn.click(); });
    sendBtn.addEventListener('click', () => {
      const text = input.value.trim();
      if (!text) return;
      if (!igExtraComments[p.key]) igExtraComments[p.key] = [];
      igExtraComments[p.key].push({ name: 'toi', text });
      soSave(IG_COMMENTS_KEY, igExtraComments);
      igOpenPost(key);
    });

    if (typeof wireImageFallback === 'function') {
      igModal.querySelectorAll('img').forEach(wireImageFallback);
    }
  }

  function igCloseAll() {
    igOverlay.classList.remove('active');
  }

  document.getElementById('so-open-ig')?.addEventListener('click', () => {
    igOpenProfile();
    igOverlay.classList.add('active');
  });
  igOverlay.addEventListener('click', e => { if (e.target === igOverlay) igCloseAll(); });

  /* ============================================================
     8. TIKTOK — MINI CARTE
     ============================================================ */

  function tkRender() {
    const followers = TK_PROFILE.followersBase + (tkFollowing ? 1 : 0);
    tkModal.innerHTML = `
      <button class="so-modal-close" id="tk-close" aria-label="Fermer">✕</button>
      <div class="tk-avatar"><img src="${IG_IMG_DIR}${TK_PROFILE.avatar}" alt="${soEscape(TK_PROFILE.name)}"></div>
      <div class="tk-handle">@${soEscape(TK_PROFILE.handle)}</div>
      <div class="tk-bio">${soEscape(TK_PROFILE.bio)}</div>
      <div class="tk-stat">${soFormatCount(followers)}<span>Abonnés</span></div>
      <button class="tk-follow-btn ${tkFollowing ? 'following' : ''}" id="tk-follow-btn">${tkFollowing ? 'Abonné(e) ✓' : "S'abonner"}</button>
      <div class="tk-note">Les vidéos arrivent bientôt.</div>
    `;
    document.getElementById('tk-close').addEventListener('click', () => tkOverlay.classList.remove('active'));
    document.getElementById('tk-follow-btn').addEventListener('click', () => {
      tkFollowing = !tkFollowing;
      soSave(TK_FOLLOW_KEY, tkFollowing);
      if (tkFollowing && typeof window.cannelleEarnNuggets === 'function') window.cannelleEarnNuggets(25, 'Abonné·e sur TikTok');
      tkRender();
    });
    if (typeof wireImageFallback === 'function') {
      tkModal.querySelectorAll('img').forEach(wireImageFallback);
    }
  }

  document.getElementById('so-open-tk')?.addEventListener('click', () => {
    tkRender();
    tkOverlay.classList.add('active');
  });
  tkOverlay.addEventListener('click', e => { if (e.target === tkOverlay) tkOverlay.classList.remove('active'); });

  /* ============================================================
     9. FERMETURE AU CLAVIER
     ============================================================ */

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (igOverlay.classList.contains('active')) igCloseAll();
    if (tkOverlay.classList.contains('active')) tkOverlay.classList.remove('active');
  });

})();
