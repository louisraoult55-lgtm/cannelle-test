/* ---------- NAVIGATION ---------- */
function navigateTo(id, options) { return window.CannelleUI.navigate(id, options); }

document.querySelectorAll('[data-target]').forEach(el => {
  el.addEventListener('click', () => navigateTo(el.dataset.target));
});

/* ---------- SÉLECTION DES JEUX ---------- */
/* Au chargement, seul le sélecteur (3 icônes) est visible : aucun jeu
   n'est affiché tant qu'on n'a pas cliqué dessus. */
let activeGame = null;
const gameSwitchEl = document.querySelector('.game-switch');
const gameBackBtn = document.getElementById('games-back-btn');

function showGameSelector() {
  gameLoadRequest++;
  document.getElementById("cl-game-status")?.remove();
  document.querySelectorAll('.game-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.game-switch-btn').forEach(b => b.classList.remove('active'));
  if (gameSwitchEl) gameSwitchEl.style.display = '';
  if (gameBackBtn) gameBackBtn.style.display = 'none';
  const gameCardEl = document.getElementById('game-card');
  if (gameCardEl) {
    gameCardEl.style.display = 'none';
    gameCardEl.classList.remove('theme-blast');
  }
  activeGame = null;
}

/* Écrans d'intro internes à certains jeux (Morpion, Triomino) : on les
   saute automatiquement à l'ouverture, sans jamais toucher à leurs
   fichiers — on simule juste un clic sur leur propre bouton de départ.
   On ne le fait que si la partie n'a pas déjà commencé (pour ne pas
   réinitialiser une partie en cours si on revient dessus). */
const AUTO_START_GAMES = {
  morpion: { screen: 'morpion-start-screen', btn: 'morpion-start-btn' },
  triomino: { screen: 'tri-start-screen', btn: 'tri-start-btn' }
};

let gameLoadRequest = 0;
async function openGame(name) {
  const request = ++gameLoadRequest;
  if (['morpion', 'blast', 'triomino'].includes(name) && !document.getElementById('panel-' + name)) {
    let status = document.getElementById('cl-game-status');
    if (!status) {
      status = document.createElement('p'); status.id = 'cl-game-status'; status.className = 'cl-game-status'; status.setAttribute('role', 'status');
      gameSwitchEl.after(status);
    }
    status.textContent = 'Préparation du jeu…';
    try { await window.CannelleUI.loadGame(name); }
    catch (error) { if (request === gameLoadRequest) status.textContent = error.message; return; }
    if (request !== gameLoadRequest || !document.getElementById('jeux').classList.contains('active')) { status.remove(); return; }
    status.remove();
  }
  if (request !== gameLoadRequest) return;
  document.querySelectorAll('.game-switch-btn').forEach(b => b.classList.remove('active'));
  const chosenBtn = document.querySelector(`.game-switch-btn[data-game="${name}"]`);
  if (chosenBtn) chosenBtn.classList.add('active');
  document.querySelectorAll('.game-panel').forEach(p => p.classList.remove('active'));
  const panel = document.getElementById('panel-' + name);
  if (panel) panel.classList.add('active');
  activeGame = name;
  const gameCardEl = document.getElementById('game-card');
  if (gameCardEl) {
    gameCardEl.style.display = '';
    gameCardEl.classList.toggle('theme-blast', name === 'blast');
  }
  if (gameSwitchEl) gameSwitchEl.style.display = 'none';
  if (gameBackBtn) gameBackBtn.style.display = 'inline-flex';

  const auto = AUTO_START_GAMES[name];
  if (auto) {
    const screen = document.getElementById(auto.screen);
    const startBtn = document.getElementById(auto.btn);
    if (screen && startBtn && screen.style.display !== 'none') {
      startBtn.click();
    }
  }

  /* Amène l'écran sur le jeu en gardant le bouton « Choisir un autre jeu »
     visible juste au-dessus du plateau (il passait hors écran quand on
     centrait le plateau). */
  if (gameCardEl) {
    setTimeout(() => {
      const anchor = (gameBackBtn && gameBackBtn.offsetParent) ? gameBackBtn : gameCardEl;
      // Hauteur de la barre fixe du haut : on regarde ce qui est réellement collé en haut de l'écran
      let headerH = 0;
      for (let el = document.elementFromPoint(window.innerWidth / 2, 4); el && el !== document.body; el = el.parentElement) {
        const pos = getComputedStyle(el).position;
        if (pos === 'fixed' || pos === 'sticky') headerH = Math.max(headerH, el.getBoundingClientRect().bottom);
      }
      if (headerH > 160) headerH = 0; // une fenêtre plein écran est ouverte : pas de barre à compenser
      const top = anchor.getBoundingClientRect().top + window.scrollY - headerH - 18;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }, 60);
  }
}

document.querySelectorAll('.game-switch-btn').forEach(btn => {
  btn.addEventListener('click', () => openGame(btn.dataset.game));
});
if (gameBackBtn) gameBackBtn.addEventListener('click', showGameSelector);

/* Remis à zéro une fois que tous les panneaux de jeu (injectés par
   morpion.js / blast.js / triomino.js) existent bien dans la page. */
document.addEventListener('DOMContentLoaded', showGameSelector);

/* Repli visuel si une icône de jeu (images/jeux/*.png) n'existe pas
   encore : une silhouette de patte discrète plutôt qu'un vide muet. */
function gameIconFallback(imgEl) {
  const wrap = imgEl.parentElement;
  if (wrap) wrap.innerHTML = `<span class="game-switch-icon-placeholder">${PAW_SVG}</span>`;
}
window.gameIconFallback = gameIconFallback;
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.game-switch-icon img').forEach(img => { if (img.complete && !img.naturalWidth) gameIconFallback(img); });
});

/* ---------- ICÔNES (aucun emoji, tout en SVG) ---------- */
const NUGGET_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><image href="images/currency/nugget-gold.webp" x="-13" y="-13" width="126" height="126" preserveAspectRatio="xMidYMid meet"/></svg>`;

const PAW_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="50" cy="62" rx="24" ry="20" fill="#8B5A2B"/>
  <ellipse cx="22" cy="42" rx="10" ry="13" fill="#8B5A2B"/>
  <ellipse cx="40" cy="26" rx="10" ry="13" fill="#8B5A2B"/>
  <ellipse cx="60" cy="26" rx="10" ry="13" fill="#8B5A2B"/>
  <ellipse cx="78" cy="42" rx="10" ry="13" fill="#8B5A2B"/>
</svg>`;

const DOG_SILHOUETTE_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <path d="M22,35 Q10,10 28,15 Q35,30 30,42 Z" fill="#C9A272"/>
  <path d="M78,35 Q90,10 72,15 Q65,30 70,42 Z" fill="#C9A272"/>
  <ellipse cx="50" cy="58" rx="32" ry="30" fill="#C9A272"/>
  <ellipse cx="38" cy="55" rx="4" ry="5" fill="#3A2A1E"/>
  <ellipse cx="62" cy="55" rx="4" ry="5" fill="#3A2A1E"/>
  <ellipse cx="50" cy="68" rx="6" ry="4" fill="#3A2A1E"/>
</svg>`;

function wireImageFallback(img) {
  if (!img) return;
  img.addEventListener('error', () => {
    const span = document.createElement('span');
    span.className = 'avatar-fallback';
    span.innerHTML = DOG_SILHOUETTE_SVG;
    img.replaceWith(span);
  }, { once: true });
}

wireImageFallback(document.getElementById('result-photo-img'));

/* ---------- EFFETS DE FIN DE PARTIE (partagés) ---------- */
function launchConfetti(count = 40) {
  if (window.CannelleUI.reduced()) return;
  const colors = ['#E8B84B', '#8B5A2B', '#C97B3D', '#F3E7D6', '#3A2A1E'];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animation = `confettiFall ${1.4 + Math.random() * 1.6}s linear forwards`;
    piece.style.animationDelay = (Math.random() * 0.3) + 's';
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 3400);
  }
}

function launchStinkEffect() {
  if (window.CannelleUI.reduced()) return;
  const modalBox = document.getElementById('result-modal-box');
  if (modalBox) {
    modalBox.classList.remove('shake');
    void modalBox.offsetWidth;
    modalBox.classList.add('shake');
  }
  for (let i = 0; i < 14; i++) {
    const puff = document.createElement('div');
    puff.className = 'stink-puff';
    const size = 16 + Math.random() * 20;
    puff.style.width = size + 'px';
    puff.style.height = size + 'px';
    puff.style.left = (window.innerWidth / 2 - 60 + Math.random() * 120) + 'px';
    puff.style.top = (window.innerHeight / 2 + 60) + 'px';
    puff.style.animation = `puffRise ${1 + Math.random()}s ease-out forwards`;
    puff.style.animationDelay = (Math.random() * 0.3) + 's';
    document.body.appendChild(puff);
    setTimeout(() => puff.remove(), 2000);
  }
}

/* ---------- MODALE DE FIN DE PARTIE (partagée par les 3 jeux) ---------- */
function showResultModal(title, sub) {
  document.getElementById('result-title').textContent = title;
  document.getElementById('result-sub').textContent = sub;
  document.getElementById('resultOverlay').classList.add('active');
}

function closeResultModal() {
  document.getElementById('resultOverlay').classList.remove('active');
}

document.getElementById('replay-btn').addEventListener('click', () => {
  closeResultModal();
  if (activeGame === 'blast') resetBlast();
  else if (activeGame === 'triomino') resetTriomino();
  else resetGame(true);
});

/* ============================================================
   ================ PUBS DE CANNELLE (fun, aléatoires) =========
   Popups publicitaires purement décoratives qui apparaissent à
   des moments aléatoires pendant que la personne navigue sur le
   site, pour le rendre plus "vivant". Aucune vraie pub, juste
   pour le fun.
   ============================================================ */

/* Liste des images de pub : dossier imagespubs/ à la racine du projet */
const CANNELLE_ADS = [
  'imagespubs/pub1.jpg',
  'imagespubs/pub2.webp',
  'imagespubs/pub3.jpg',
  'imagespubs/pub4.jpg',
  'imagespubs/pub5.jpg',
  'imagespubs/pub6.jpg',
  'imagespubs/pub7.jpg'
];

/* Où atterrir en cliquant sur chaque pub (en dehors de la croix).
   Le champ "article" (optionnel) pointe vers un article précis du blog
   (voir blog.js, window.cannelleOpenBlogArticle) — sinon on atterrit
   juste sur la page en général. */
const CANNELLE_AD_TARGETS = {
  'imagespubs/pub1.jpg': { page: 'blog', article: 'musk-partenariat' },
  'imagespubs/pub2.webp': { page: 'boutique' },
  'imagespubs/pub3.jpg': { page: 'boutique' },
  'imagespubs/pub4.jpg': { page: 'jeux', game: 'morpion' },
  'imagespubs/pub5.jpg': { page: 'boutique' },
  'imagespubs/pub6.jpg': { page: 'blog', article: 'record-34kmh' },
  'imagespubs/pub7.jpg': { page: 'blog', article: 'treve-facteur' }
};

/* ---------- injection CSS + HTML de la popup de pub ---------- */
const cannelleAdStyle = document.createElement('style');
cannelleAdStyle.textContent = `
.cannelle-ad-overlay {
  position: fixed;
  inset: 0;
  background: rgba(20,14,8,0.65);
  display: none;
  align-items: center;
  justify-content: center;
  z-index: 5000;
  padding: 20px;
}
.cannelle-ad-overlay.active {
  display: flex;
  animation: cannelleAdFadeIn .3s ease;
}
@keyframes cannelleAdFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
.cannelle-ad-box {
  position: relative;
  width: min(420px, 92vw);
  max-width: min(420px, 92vw);
  aspect-ratio: 3 / 4;
  max-height: 88vh;
  background: #FFFDF9;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0,0,0,0.45);
  animation: cannelleAdPop .35s cubic-bezier(0.2,0.9,0.3,1.2);
  cursor: pointer;
}
@keyframes cannelleAdPop {
  0% { transform: scale(0.85); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
.cannelle-ad-label {
  position: absolute;
  top: 10px; left: 10px;
  background: rgba(58,42,30,0.75);
  color: #F3E7D6;
  font-family: 'Nunito', sans-serif;
  font-weight: 800;
  font-size: 0.65rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 4px 10px;
  border-radius: 999px;
  z-index: 2;
  pointer-events: none;
}
.cannelle-ad-box img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: #FFFDF9;
}
.cannelle-ad-close {
  position: absolute;
  top: 10px; right: 10px;
  width: 32px; height: 32px;
  border-radius: 50%;
  background: #E64545;
  color: white;
  border: 2px solid rgba(255,255,255,0.85);
  font-size: 1.1rem;
  font-weight: 800;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3;
  opacity: 0;
  transform: scale(0.6);
  pointer-events: none;
  transition: opacity .25s ease, transform .25s ease;
  box-shadow: 0 3px 10px rgba(0,0,0,0.35);
}
.cannelle-ad-close.visible {
  opacity: 1;
  transform: scale(1);
  pointer-events: auto;
}
.cannelle-ad-close:hover { background: #C93030; }
`;
document.head.appendChild(cannelleAdStyle);

document.body.insertAdjacentHTML('beforeend', `
  <div class="cannelle-ad-overlay" id="cannelleAdOverlay">
    <div class="cannelle-ad-box" id="cannelleAdBox">
      <span class="cannelle-ad-label">Publicité</span>
      <img id="cannelleAdImg" src="" alt="Publicité Cannelle">
      <button class="cannelle-ad-close" id="cannelleAdClose" aria-label="Fermer la publicité">✕</button>
    </div>
  </div>
`);

const cannelleAdOverlay = document.getElementById('cannelleAdOverlay');
const cannelleAdBox = document.getElementById('cannelleAdBox');
const cannelleAdImg = document.getElementById('cannelleAdImg');
const cannelleAdClose = document.getElementById('cannelleAdClose');

let cannelleAdOpen = false;
let cannelleAdUsedImages = [];
let cannelleAdCloseTimer = null;
let cannelleAdCurrentSrc = null;

function pickCannelleAdImage() {
  let pool = CANNELLE_ADS.filter(src => !cannelleAdUsedImages.includes(src));
  if (pool.length === 0) {
    // toutes les images sont passées, on recommence un nouveau tour
    cannelleAdUsedImages = [];
    pool = CANNELLE_ADS.slice();
  }
  const pick = pool[Math.floor(Math.random() * pool.length)];
  cannelleAdUsedImages.push(pick);
  return pick;
}

let cannelleAdShownThisSession = false;
function showCannelleAd() {
  if (cannelleAdShownThisSession) return;
  window.CannelleUI.enqueue({ key: 'parody-ad', discretionary: true, priority: -10,
    valid: () => !cannelleAdShownThisSession && !window.cannellePubsIsSubscribed?.(),
    show: () => { cannelleAdShownThisSession = true; renderCannelleAd(); }
  });
}
function renderCannelleAd() {
  if (cannelleAdOpen) return; // une pub est déjà affichée, on ignore ce déclenchement
  if (!CANNELLE_ADS.length) return;

  const chosen = pickCannelleAdImage();
  cannelleAdCurrentSrc = chosen;
  cannelleAdClose.classList.add('visible');
  clearTimeout(cannelleAdCloseTimer);

  cannelleAdImg.onerror = () => {
    // image manquante : on annule discrètement cette pub, sans casser l'expérience
    cannelleAdOverlay.classList.remove('active');
    cannelleAdOpen = false;
  };
  cannelleAdImg.src = chosen;

  cannelleAdOverlay.classList.add('active');
  cannelleAdOpen = true;

  cannelleAdCloseTimer = setTimeout(() => {
    cannelleAdClose.classList.add('visible');
  }, 3000);
}

function closeCannelleAd() {
  cannelleAdOverlay.classList.remove('active');
  cannelleAdOpen = false;
}

document.addEventListener('keydown', e => { if (e.key === 'Escape' && cannelleAdOpen) closeCannelleAd(); });

cannelleAdClose.addEventListener('click', (e) => {
  e.stopPropagation();
  closeCannelleAd();
});

/* Clic sur la pub elle-même (hors croix) : direction la page correspondante */
cannelleAdBox.addEventListener('click', (e) => {
  if (e.target.closest('.cannelle-ad-close')) return; // géré séparément
  if (!cannelleAdCurrentSrc) return;

  const target = CANNELLE_AD_TARGETS[cannelleAdCurrentSrc];
  cannelleAdOverlay.classList.remove('active');
  cannelleAdOpen = false;
  clearTimeout(cannelleAdCloseTimer);

  if (!target) return;
  if (target.article && typeof window.cannelleOpenBlogArticle === 'function' && window.cannelleOpenBlogArticle(target.article)) {
    return; // l'ouverture de l'article gère elle-même la navigation vers "blog"
  }
  navigateTo(target.page);
  if (target.game) {
    const gameBtn = document.querySelector(`.game-switch-btn[data-game="${target.game}"]`);
    if (gameBtn) gameBtn.click();
  }
});

/* ---------- planification des pubs, à des délais aléatoires ---------- */
function minutesToMs(min) {
  return min * 60 * 1000;
}
function randomDelayMinutes(minMinutes, maxMinutes) {
  return minutesToMs(minMinutes + Math.random() * (maxMinutes - minMinutes));
}

/* Si une pub est déjà ouverte au moment où le minuteur se déclenche,
   on retente régulièrement jusqu'à ce qu'elle se libère. */
function scheduleCannelleAd(delayMs) {
  setTimeout(function attempt() {
    if (cannelleAdOpen) {
      setTimeout(attempt, 5000);
    } else {
      showCannelleAd();
    }
  }, delayMs);
}

scheduleCannelleAd(randomDelayMinutes(15, 20));
/* ================ FIN DES PUBS DE CANNELLE ================ */