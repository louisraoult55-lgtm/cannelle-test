/* ============================================================
   MORPION NUGGETS — fichier 100% autonome.
   Ce script injecte lui-même tout son HTML et tout son CSS.
   index.html et style.css n'ont plus rien à voir avec ce jeu.
   ============================================================ */

/* ---------- INJECTION DU CSS ---------- */
const morpionStyle = document.createElement('style');
morpionStyle.textContent = `
.morpion-start-screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  padding: 30px 10px;
}
.morpion-start-text { color: #6B5142; font-size: 1rem; }

.morpion-game-area { display: none; }
.morpion-game-area.active { display: block; }

.morpion-cannelle-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0;
  margin-bottom: 26px;
  text-align: center;
  transition: opacity .2s ease;
}
.morpion-cannelle-wrap.hidden-for-quest {
  visibility: hidden;
  opacity: 0;
}
.morpion-cannelle-avatar {
  width: 190px;
  height: 190px;
  border-radius: 50%;
  overflow: visible;
  border: 5px solid #E8B84B;
  box-shadow: 0 12px 30px rgba(58,42,30,0.28), inset 0 0 0 3px #FFFDF9;
  margin-bottom: 16px;
  background: #EAD9BE;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
.morpion-cannelle-avatar img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
.morpion-cannelle-avatar.talking { animation: morpionTalkBounce .45s ease; }
@keyframes morpionTalkBounce {
  0%, 100% { transform: scale(1) rotate(0deg); }
  30% { transform: scale(1.07) rotate(-4deg); }
  60% { transform: scale(1.03) rotate(3deg); }
}
.morpion-cannelle-avatar .avatar-fallback svg { width: 55%; height: 55%; }

.morpion-cannelle-avatar.asleep { cursor: pointer; }
.morpion-cannelle-avatar.asleep img { filter: brightness(0.94) saturate(0.9); }
.morpion-zzz {
  display: none;
  position: absolute;
  top: -6px; right: 6px;
  font-family: 'Playfair Display', serif;
  font-weight: 700;
  color: #8B6A3F;
  pointer-events: none;
}
.morpion-cannelle-avatar.asleep .morpion-zzz { display: block; }
.morpion-zzz span {
  display: inline-block;
  opacity: 0;
  animation: morpionZzzFloat 2.4s ease-in-out infinite;
}
.morpion-zzz span:nth-child(1) { font-size: 0.75rem; animation-delay: 0s; }
.morpion-zzz span:nth-child(2) { font-size: 1rem; animation-delay: .5s; }
.morpion-zzz span:nth-child(3) { font-size: 1.3rem; animation-delay: 1s; }
@keyframes morpionZzzFloat {
  0%   { opacity: 0; transform: translate(0, 6px) rotate(-6deg); }
  15%  { opacity: 1; }
  70%  { opacity: 1; transform: translate(10px, -22px) rotate(-6deg); }
  100% { opacity: 0; transform: translate(14px, -30px) rotate(-6deg); }
}
.morpion-wake-hint {
  display: none;
  text-align: center;
  font-size: 0.72rem;
  font-weight: 800;
  color: #C25B2A;
  margin-top: 6px;
  animation: morpionWakePulse 1.4s ease-in-out infinite;
}
.morpion-wake-hint.visible { display: block; }
@keyframes morpionWakePulse {
  0%, 100% { opacity: 0.65; }
  50% { opacity: 1; }
}

.morpion-cannelle-bubble {
  position: relative;
  display: inline-block;
  background: #F3E7D6;
  border: 2px solid #E8B84B;
  border-radius: 20px;
  padding: 16px 24px;
  font-size: 1.15rem;
  font-weight: 800;
  color: #6B4423;
  max-width: 420px;
  min-height: 1.4em;
  box-shadow: 0 6px 18px rgba(139,90,43,0.15);
}
.morpion-cannelle-bubble::before,
.morpion-cannelle-bubble::after {
  content: '';
  position: absolute;
  top: -14px;
  left: 50%;
  transform: translateX(-50%);
  border-left: 12px solid transparent;
  border-right: 12px solid transparent;
}
.morpion-cannelle-bubble::before { border-bottom: 14px solid #E8B84B; }
.morpion-cannelle-bubble::after { top: -11px; border-bottom: 12px solid #F3E7D6; }

/* ---------- scène : englobe avatar+bulle ET plateau ---------- */
.morpion-stage {
  position: relative;
}

.morpion-board-wrap {
  position: relative;
  background: linear-gradient(180deg, #E8D6BC, #F0E1CB);
  border-radius: 20px;
  padding: 14px;
  display: inline-block;
  box-shadow: inset 0 2px 6px rgba(139,90,43,0.25);
  margin-bottom: 20px;
  overflow: visible;
}
#morpion-board {
  display: grid;
  gap: 8px;
  justify-content: center;
  margin: 0;
  position: relative;
}
.morpion-cell {
  background: #F3E7D6;
  border: none;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background .15s;
}
.morpion-cell:hover { background: #EAD9BE; }
.morpion-cell:disabled { cursor: default; }
.morpion-cell svg { width: 58%; height: 58%; filter: drop-shadow(0 3px 4px rgba(58,42,30,0.3)); }

/* ---------- polyligne SVG qui trace un vrai tracé progressif à travers les 4 cases ---------- */
.morpion-winline-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 4;
  overflow: visible;
}
.morpion-winline-svg polyline {
  fill: none;
  stroke: #E8B84B;
  stroke-width: 10;
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: drop-shadow(0 0 10px rgba(255,215,0,0.9)) drop-shadow(0 0 20px rgba(255,215,0,0.6));
}

#morpion-game-msg {
  font-weight: 800;
  color: #8B5A2B;
  margin-bottom: 20px;
  min-height: 1.4em;
}

/* ---------- badge de résultat ---------- */
.morpion-result-badge {
  position: absolute;
  inset: 0;
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  pointer-events: none;
  opacity: 0;
  transition: opacity .35s ease;
  z-index: 5;
}
.morpion-result-badge.visible { opacity: 1; }
.morpion-result-badge.win { background: linear-gradient(160deg, rgba(76,175,109,0.95), rgba(41,120,74,0.95)); }
.morpion-result-badge.lose { background: linear-gradient(160deg, rgba(224,100,90,0.95), rgba(168,58,50,0.95)); }
.morpion-result-badge.draw { background: linear-gradient(160deg, rgba(232,184,75,0.95), rgba(184,121,31,0.95)); }

.morpion-result-icon-wrap {
  width: 130px;
  height: 130px;
  border-radius: 50%;
  background: #FFFDF9;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 14px 34px rgba(0,0,0,0.35), 0 0 0 6px rgba(255,255,255,0.25);
  animation: morpionBadgePop .45s cubic-bezier(0.2,0.9,0.3,1.2), morpionBadgeGlow 1.8s ease-in-out infinite;
}
.morpion-result-icon-wrap svg { width: 62%; height: 62%; }
@keyframes morpionBadgePop { 0% { transform: scale(0.4); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
@keyframes morpionBadgeGlow {
  0%, 100% { box-shadow: 0 14px 34px rgba(0,0,0,0.35), 0 0 0 6px rgba(255,255,255,0.25); }
  50% { box-shadow: 0 14px 34px rgba(0,0,0,0.35), 0 0 0 13px rgba(255,255,255,0.42); }
}
.morpion-result-title {
  font-family: 'Playfair Display', serif;
  font-weight: 800;
  font-size: 1.9rem;
  color: #FFFDF9;
  text-align: center;
  text-shadow: 0 4px 14px rgba(0,0,0,0.35);
  animation: morpionTitleSlide .4s ease .12s both;
  padding: 0 20px;
}
@keyframes morpionTitleSlide { from { transform: translateY(12px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

.morpion-board-wrap.result-shake { animation: morpionResultShake .45s ease; }
@keyframes morpionResultShake {
  0%, 100% { transform: translate(0,0) rotate(0deg); }
  20% { transform: translate(-5px,2px) rotate(-1deg); }
  40% { transform: translate(5px,-2px) rotate(1deg); }
  60% { transform: translate(-4px,2px) rotate(-0.6deg); }
  80% { transform: translate(4px,-2px) rotate(0.6deg); }
}

/* ---------- easter egg : la triche de Cannelle — juste une patte, sans carte ni bordure ---------- */
.morpion-cheat-cell {
  position: absolute;
  z-index: 6;
}
.morpion-cheat-cell-inner {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(var(--cheat-rot, 8deg));
  animation: morpionCheatPop .4s cubic-bezier(0.2,0.9,0.3,1.2);
}
.morpion-cheat-cell-inner svg {
  width: 78%;
  height: 78%;
  filter: drop-shadow(0 3px 4px rgba(58,42,30,0.35));
}
@keyframes morpionCheatPop {
  0% { transform: rotate(var(--cheat-rot, 8deg)) scale(0.3); opacity: 0; }
  100% { transform: rotate(var(--cheat-rot, 8deg)) scale(1); opacity: 1; }
}

/* ---------- easter egg : bandeau de boutons (au-dessus du plateau uniquement) ---------- */
.morpion-quest-overlay {
  position: absolute;
  inset: 0;
  border-radius: 20px;
  background: rgba(58,42,30,0.28);
  display: none;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 20px;
  z-index: 8;
  opacity: 0;
  pointer-events: none;
  transition: opacity .3s ease;
}
.morpion-quest-overlay.visible { display: flex; opacity: 1; pointer-events: auto; }
.morpion-quest-buttons { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; max-width: 92%; }
.morpion-quest-btn { font-size: 0.85rem; padding: 10px 18px; }
.morpion-quest-btn.outline { background: #FFFDF9; color: #8B5A2B; border: 2px solid #8B5A2B; }

/* ---------- easter egg : carte spéciale UNIQUEMENT pour le tout premier message ---------- */
.morpion-first-overlay {
  position: absolute;
  inset: 0;
  border-radius: 20px;
  background: rgba(30,20,12,0.62);
  display: none;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 50;
  opacity: 0;
  transition: opacity .3s ease;
}
.morpion-first-overlay.visible { display: flex; opacity: 1; }

.morpion-first-card {
  background: linear-gradient(160deg, #FFFBF0, #FDF0CE);
  border: 3px solid #E8B84B;
  border-radius: 24px;
  padding: 30px 28px;
  max-width: 440px;
  width: 100%;
  text-align: center;
  box-shadow: 0 20px 50px rgba(0,0,0,0.4), 0 0 0 6px rgba(255,215,0,0.15);
  animation: morpionFirstCardPop .4s cubic-bezier(0.2,0.9,0.3,1.2);
}
@keyframes morpionFirstCardPop { 0% { transform: scale(0.85); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }

.morpion-first-eyebrow {
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #B8791F;
  margin-bottom: 14px;
}

.morpion-first-avatar {
  width: 140px;
  height: 140px;
  border-radius: 50%;
  overflow: hidden;
  border: 4px solid #E8B84B;
  background: #EAD9BE;
  box-shadow: 0 10px 24px rgba(0,0,0,0.3);
  margin: 0 auto 18px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.morpion-first-avatar img { width: 100%; height: 100%; object-fit: cover; }

.morpion-first-bubble {
  font-weight: 800;
  color: #6B4423;
  font-size: 1.15rem;
  min-height: 1.4em;
  margin-bottom: 22px;
}
.morpion-first-buttons { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }

.morpion-heart {
  position: fixed;
  z-index: 350;
  pointer-events: none;
  width: 22px; height: 22px;
  animation: morpionHeartFloat 1.2s ease-out forwards;
}
.morpion-heart svg { width: 100%; height: 100%; }
@keyframes morpionHeartFloat {
  0% { transform: translateY(0) scale(0.5); opacity: 0; }
  15% { opacity: 1; transform: translateY(-10px) scale(1.1); }
  100% { transform: translateY(-90px) scale(1); opacity: 0; }
}

/* ---------- récompenses : trois icônes SVG animées, cliquables ---------- */
.morpion-reward-icons-row {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 6px;
}
.morpion-reward-icon-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  background: none;
  border: none;
  padding: 4px;
}
.morpion-reward-icon-circle {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255,215,0,0.25), transparent 70%), linear-gradient(160deg,#FFF6DE,#FCE7B8);
  border: 3px solid #E8B84B;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 20px rgba(139,90,43,0.25);
  animation: morpionRewardIconGlow 1.8s ease-in-out infinite;
  transition: transform .2s ease;
}
.morpion-reward-icon-btn:hover .morpion-reward-icon-circle { transform: scale(1.08); }
.morpion-reward-icon-circle svg { width: 50%; height: 50%; }
.morpion-reward-icon-circle .morpion-reward-img { width: 78%; height: 78%; object-fit: contain; filter: drop-shadow(0 3px 4px rgba(120,70,20,.3)); }
@keyframes morpionRewardIconGlow {
  0%, 100% { box-shadow: 0 8px 20px rgba(139,90,43,0.25), 0 0 0 0 rgba(255,215,0,0.4); }
  50% { box-shadow: 0 8px 20px rgba(139,90,43,0.25), 0 0 0 10px rgba(255,215,0,0); }
}
.morpion-reward-icon-label {
  font-weight: 800;
  font-size: 0.82rem;
  color: #6B4423;
  text-align: center;
  max-width: 100px;
}
`;
document.head.appendChild(morpionStyle);

/* ---------- INJECTION DU HTML (panneau du jeu) ---------- */
const morpionPanel = document.createElement('div');
morpionPanel.className = 'game-panel active';
morpionPanel.id = 'panel-morpion';
morpionPanel.innerHTML = `
  <div class="morpion-start-screen" id="morpion-start-screen">
    <p class="morpion-start-text">Prêt à défier Cannelle au morpion, plateau 5×5 ?</p>
    <button class="btn-primary" id="morpion-start-btn">Jouer au Morpion</button>
  </div>

  <div class="morpion-game-area" id="morpion-game-area">
    <div class="morpion-stage" id="morpion-stage">
      <div class="morpion-cannelle-wrap" id="morpion-cannelle-wrap">
        <div class="morpion-cannelle-avatar" id="cannelle-avatar">
          <img src="imagesmorpion-expressions/joyeux.webp" alt="Cannelle">
          <span class="morpion-zzz" id="morpion-zzz"><span>Z</span><span>Z</span><span>Z</span></span>
        </div>
        <p class="morpion-cannelle-bubble" id="cannelle-says">Salut ! Prêt à perdre contre une chihuahua de 6kg ?</p>
        <p class="morpion-wake-hint" id="morpion-wake-hint">Tapote sur Cannelle pour le réveiller</p>
      </div>

      <div class="cw-player-label"><span data-player-avatar aria-label="Ton avatar" role="img"></span><span>Toi · contre Cannelle</span></div>
      <div class="morpion-board-wrap" id="morpion-board-wrap">
        <div id="morpion-board"></div>
        <svg id="morpion-winline-svg" class="morpion-winline-svg"></svg>
        <div class="morpion-result-badge" id="morpion-result-badge">
          <div class="morpion-result-icon-wrap" id="morpion-result-icon"></div>
          <div class="morpion-result-title" id="morpion-result-label"></div>
        </div>
        <div class="morpion-quest-overlay" id="morpion-quest-overlay">
          <div class="morpion-quest-buttons" id="morpion-quest-buttons"></div>
        </div>
      </div>

      <div class="morpion-first-overlay" id="morpion-first-overlay">
        <div class="morpion-first-card">
          <p class="morpion-first-eyebrow">Message spécial de Cannelle</p>
          <div class="morpion-first-avatar" id="morpion-first-avatar">
            <img id="morpion-first-avatar-img" src="imagesmorpion-expressions/joyeux.webp" alt="Cannelle">
          </div>
          <p class="morpion-first-bubble" id="morpion-first-bubble"></p>
          <div class="morpion-first-buttons" id="morpion-first-buttons"></div>
        </div>
      </div>
    </div>

    <div id="morpion-game-msg">À toi de jouer !</div>
    <button class="btn-primary" id="reset-btn">Nouvelle partie</button>
  </div>
`;
document.querySelector('.game-card').appendChild(morpionPanel);

/* ---------- POPUP DE RÉCOMPENSE ---------- */
document.body.insertAdjacentHTML('beforeend', `
  <div class="overlay" id="morpionRewardOverlay">
    <div class="modal" id="morpionRewardModalBox" style="padding:36px; text-align:center;">
      <h2 id="morpionRewardTitle">Choisis ta récompense !</h2>
      <p id="morpionRewardText" style="color:#6B5142; margin: 14px 0 22px; white-space: pre-line;"></p>
      <div id="morpionRewardButtons" style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;"></div>
    </div>
  </div>
`);

/* ---------- ICÔNES + AVATAR DE DÉPART ---------- */
wireImageFallback(document.querySelector('#cannelle-avatar img'));
wireImageFallback(document.getElementById('morpion-first-avatar-img'));

/* ---------- ICÔNES DU BADGE DE RÉSULTAT (aucun emoji) ---------- */
const TROPHY_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <path d="M30,15 H70 V35 Q70,55 50,58 Q30,55 30,35 Z" fill="#E8B84B" stroke="#B8791F" stroke-width="4"/>
  <path d="M30,20 Q12,20 14,38 Q16,50 30,48" fill="none" stroke="#B8791F" stroke-width="5"/>
  <path d="M70,20 Q88,20 86,38 Q84,50 70,48" fill="none" stroke="#B8791F" stroke-width="5"/>
  <rect x="44" y="56" width="12" height="16" fill="#B8791F"/>
  <rect x="32" y="72" width="36" height="10" rx="3" fill="#8B5A2B"/>
</svg>`;

const DRAW_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle cx="35" cy="50" r="17" fill="#E8B84B" stroke="#B8791F" stroke-width="4"/>
  <circle cx="65" cy="50" r="17" fill="#8B5A2B" stroke="#6B4423" stroke-width="4"/>
</svg>`;

const HEART_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M50,88 C18,62 4,40 4,22 C4,8 15,0 27,0 C37,0 45,6 50,17 C55,6 63,0 73,0 C85,0 96,8 96,22 C96,40 82,62 50,88 Z" fill="#E06B7A"/></svg>`;

const TICKET_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <rect x="8" y="32" width="84" height="36" rx="8" fill="#E8B84B" stroke="#B8791F" stroke-width="4"/>
  <circle cx="8" cy="50" r="8" fill="#FFFDF9"/>
  <circle cx="92" cy="50" r="8" fill="#FFFDF9"/>
  <text x="50" y="58" font-size="20" font-weight="800" fill="#6B4423" text-anchor="middle" font-family="Nunito, sans-serif">-100%</text>
</svg>`;

const SCROLL_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <rect x="20" y="15" width="60" height="70" rx="4" fill="#FFFDF9" stroke="#B8791F" stroke-width="4"/>
  <line x1="30" y1="32" x2="70" y2="32" stroke="#B8791F" stroke-width="3"/>
  <line x1="30" y1="45" x2="70" y2="45" stroke="#B8791F" stroke-width="3"/>
  <line x1="30" y1="58" x2="60" y2="58" stroke="#B8791F" stroke-width="3"/>
  <rect x="12" y="10" width="14" height="80" rx="7" fill="#E8B84B" stroke="#B8791F" stroke-width="3"/>
  <rect x="74" y="10" width="14" height="80" rx="7" fill="#E8B84B" stroke="#B8791F" stroke-width="3"/>
</svg>`;

function badgeIconFor(type) {
  if (type === 'win') return TROPHY_SVG;
  if (type === 'lose') return PAW_SVG;
  return DRAW_SVG;
}

function showMorpionResultBadge(type, label) {
  const badge = document.getElementById('morpion-result-badge');
  const iconEl = document.getElementById('morpion-result-icon');
  const labelEl = document.getElementById('morpion-result-label');
  if (!badge || !iconEl || !labelEl) return;
  badge.classList.remove('win', 'lose', 'draw', 'visible');
  void badge.offsetWidth;
  badge.classList.add(type);
  iconEl.innerHTML = badgeIconFor(type);
  labelEl.textContent = label;
  badge.classList.add('visible');
  // Le bandeau annonce déjà le résultat : on ne le répète pas dans la ligne d'état juste en dessous
  const statusEl = document.getElementById('morpion-game-msg');
  if (statusEl && statusEl.textContent.trim() === label) statusEl.textContent = '\u00a0';
}

function hideMorpionResultBadge() {
  const badge = document.getElementById('morpion-result-badge');
  if (badge) badge.classList.remove('visible', 'win', 'lose', 'draw');
}

/* ---------- BULLE DE COMMENTAIRES (propre au morpion) ---------- */
let lastComment = '';
let typeTimeout = null;

function say(pool) {
  let pick;
  do {
    pick = pool[Math.floor(Math.random() * pool.length)];
  } while (pick === lastComment && pool.length > 1);
  lastComment = pick;
  typeText(pick);
  bounceAvatar();
}

function typeText(text, onDone) {
  const el = document.getElementById('cannelle-says');
  if (!el) return;
  clearTimeout(typeTimeout);
  el.textContent = '';
  let i = 0;
  function step() {
    if (i <= text.length) {
      el.textContent = text.slice(0, i);
      i++;
      typeTimeout = setTimeout(step, 12);
    } else if (onDone) {
      onDone();
    }
  }
  step();
}

function bounceAvatar() {
  const avatar = document.getElementById('cannelle-avatar');
  if (!avatar) return;
  avatar.classList.remove('talking');
  void avatar.offsetWidth;
  avatar.classList.add('talking');
}

/* ---------- EXPRESSIONS DE CANNELLE (morpion) ---------- */
const MORPION_EXPRESSIONS = {
  neutre: {
    file: 'neutre.jpg',
    lines: [
      "Bon, égalité. On partage les nuggets et on n'en parle plus.",
      "Match nul, aussi calme qu'une sieste sur le dos dans le lit de Kira.",
      "Personne ne gagne, personne ne perd, tout le monde est content.",
      "Une partie tranquille, comme moi en général, sauf quand une sirène passe dehors.",
      "Égalité honnête, digne d'un ancien président impartial.",
      "On efface tout et on recommence, ça me va.",
      "Ni victoire ni défaite, juste une bonne partie entre nous.",
      "Match nul, je vais quand même aller voir mon frère du voisin.",
      "Une partie sans vainqueur, parfaite pour aller planquer une chaussette tranquillement.",
      "Égalité parfaite, presque aussi rare qu'un jour sans nuggets.",
      "On termine à égalité, mais mon ego reste intact.",
      "Une partie équilibrée, digne d'un débat présidentiel serré.",
      "Match nul, mais je garde toujours mon titre de plus mignon du salon.",
      "Personne ne gagne, mais moi je gagne toujours en câlins après.",
      "Une fin de partie tranquille, parfaite pour une sieste bien méritée sous ma couverture.",
      "Égalité, je vais aller fixer Kira du coin de l'œil pendant qu'elle range le plateau.",
      "Ni perdant ni gagnant, comme un vrai stratège présidentiel.",
      "Match nul, je retourne me rouler en boule, la journée a été longue.",
      "Une partie sans surprise, sauf si un aspirateur se réveille quelque part.",
      "Égalité tranquille, digne d'un chien qui a déjà tout vu, sauf une baignoire pleine."
    ]
  },
  reflechit: {
    file: 'reflechit.jpg',
    lines: [
      "Hmm, laisse-moi réfléchir tranquillement.",
      "Je pèse le pour et le contre, comme un vrai stratège.",
      "Une petite réflexion, entre deux pensées de pain perdu à la cannelle.",
      "Je prends mon temps, la partie ne fait que commencer.",
      "Je considère mes options avec la sagesse de mes nombreuses siestes.",
      "Un instant de calme avant de jouer mon prochain coup.",
      "Je réfléchis... ou je pense à une chaussette à planquer, difficile à dire.",
      "Petite pause stratégique, digne d'un ancien président.",
      "Je regarde le plateau avec mon regard le plus sérieux, celui que je garde pour fixer Kira.",
      "Laisse-moi consulter mon instinct de chihuahua stratège.",
      "Laisse-moi analyser ça calmement, sans stresser.",
      "Je prends un instant pour bien évaluer le plateau.",
      "Réflexion tranquille, digne d'un chihuahua posé.",
      "Un peu de silence, ça aide à mieux réfléchir, comme dans le lit de Kira.",
      "Je soupèse chaque option avec autant de soin que le choix d'une friandise.",
      "Petit moment de calme avant mon prochain coup.",
      "Je réfléchis sereinement, comme avant une bonne sieste sur le dos.",
      "Un instant de réflexion, entre deux pensées de nuggets dorés.",
      "Je prends mon temps, la partie n'est pas terminée.",
      "Concentration légère, rien d'urgent pour l'instant, à moins qu'une sirène retentisse."
    ]
  },
  concentre: {
    file: 'concentre.webp',
    lines: [
      "Le plateau se remplit, je dois vraiment me concentrer maintenant.",
      "Plus de place pour l'erreur, je me concentre à fond.",
      "Je fronce les sourcils, la fin de partie approche.",
      "Chaque case compte maintenant, je réfléchis sérieusement.",
      "Je mets de côté les nuggets, place à la concentration pure.",
      "La partie devient serrée, mon cerveau de chihuahua tourne à plein régime.",
      "Un vrai casse-tête, mais je reste concentré, promis.",
      "Je dois jouer intelligemment, plus le temps de fixer Kira du regard.",
      "Regard fixe sur le plateau, je ne rate rien.",
      "C'est le moment de sortir mon meilleur niveau de concentration présidentielle.",
      "Je dois vraiment analyser chaque case maintenant.",
      "Plus une seconde à perdre, la partie se resserre.",
      "Mon regard se durcit, place à la stratégie pure.",
      "Chaque coup compte double à ce stade de la partie.",
      "Je laisse tomber les blagues, l'heure est grave.",
      "Concentration maximale, digne d'un sommet international.",
      "Le plateau se complique, je dois redoubler d'attention.",
      "Pas de place pour l'erreur à ce stade avancé.",
      "Je me focalise à fond, aucune distraction permise, pas même une chaussette qui traîne.",
      "La fin de partie exige toute ma concentration de chihuahua."
    ]
  },
  joyeux: {
    file: 'joyeux.webp',
    lines: [
      "Youpi, une nouvelle partie ! J'ai hâte de commencer.",
      "Salut Kira, prêt à t'amuser avec moi ?",
      "Je suis de bonne humeur, parfait pour jouer !",
      "Nouvelle partie, nouveau bonheur, allons-y !",
      "J'ai la queue qui frétille, c'est bon signe pour la partie.",
      "Content de commencer, surtout si ça finit avec du pain perdu.",
      "Je me sens léger et joyeux, comme après une bonne sieste sur le dos.",
      "Allez, c'est parti, je suis tout excité !",
      "Une partie avec toi, ça me rend toujours de bonne humeur.",
      "Youpi, on joue ! Mon frère du voisin va être jaloux.",
      "Trop content de recommencer une partie avec toi !",
      "Je frétille de joie, allez, on y va !",
      "Nouvelle partie, nouveau bonheur garanti.",
      "Je suis d'humeur festive, parfait pour jouer.",
      "Youpi, encore une chance de m'amuser avec toi.",
      "Ma queue remue toute seule, signe de bonne humeur.",
      "Je suis ravi de commencer, surtout si ça finit en crêpes.",
      "Joyeuse partie en perspective, j'ai hâte.",
      "Content comme un chihuahua qui vient de dénicher une chaussette bien planquée.",
      "Allez Kira, on commence, je suis plein d'entrain !"
    ]
  },
  malicieux: {
    file: 'malicieux.webp',
    lines: [
      "Héhé, je crois que je tiens quelque chose d'intéressant...",
      "Un petit sourire en coin, j'ai une idée derrière la tête.",
      "Attends de voir ce que je m'apprête à faire...",
      "Je sens que ce coup va te surprendre, Kira.",
      "Un sourire malicieux, ça ne présage rien de bon pour toi.",
      "J'ai repéré une faille, et je compte bien en profiter.",
      "Héhé, un vrai stratège sait quand frapper.",
      "Ce sourire en coin, c'est mon arme secrète.",
      "Je jubile intérieurement, mais je garde mon calme... presque.",
      "Un ancien président sait toujours saisir sa chance.",
      "Un petit sourire en coin, j'ai un plan aussi malin que celui pour voler tes chaussettes.",
      "Attends de voir ce que je te réserve...",
      "J'ai repéré quelque chose d'intéressant sur ce plateau.",
      "Héhé, la ruse est mon arme favorite.",
      "Je jubile discrètement, ce coup va être bon.",
      "Un sourire malicieux, signe que je prépare un coup.",
      "Je sens que je vais bien m'amuser avec ce coup-là.",
      "Petit sourire en coin, la stratégie paie toujours.",
      "J'ai une idée derrière la tête, aussi bonne que mes meilleures cachettes secrètes.",
      "Ce sourire ne trompe pas, je sais où je vais."
    ]
  },
  sur_de_lui: {
    file: 'sur-de-lui.jpg',
    lines: [
      "Gagné, évidemment. Je n'attendais rien de moins de moi-même.",
      "Victoire sans surprise, je suis toujours au top.",
      "Je remets mes lunettes de soleil, la victoire me va bien.",
      "Facile. Je suis un chihuahua stratège de haut niveau.",
      "Gagné avec classe, comme un ancien président en fin de mandat triomphant.",
      "Je savoure ma victoire, lunettes sur le nez, sourire aux lèvres.",
      "Aucun doute possible, j'étais destiné à gagner.",
      "Victoire assurée, je n'ai même pas eu à transpirer.",
      "Je gagne toujours avec style, tu devrais le savoir maintenant.",
      "Gagné, comme prévu. Mon frère du voisin va être fier.",
      "Gagné sans effort, comme toujours.",
      "Victoire assurée, je n'en attendais pas moins.",
      "Je garde mes lunettes de soleil, la classe avant tout.",
      "Facile, un vrai jeu d'enfant pour un stratège comme moi.",
      "Je savoure cette victoire avec calme et élégance, bien calé sur le dos.",
      "Gagné, sans surprise, digne de mon standing.",
      "Aucun doute, la victoire m'était destinée.",
      "Je gagne toujours avec style, tu le sais bien.",
      "Victoire nette, je n'ai même pas transpiré.",
      "Gagné, comme prévu depuis le début de la partie."
    ]
  },
  rigole: {
    file: 'joyeux.webp',
    lines: [
      "Ha ha, gagné ! Je n'arrive même pas à garder mon sérieux.",
      "Hihi, tu n'avais aucune chance face à moi.",
      "Je rigole tout seul, cette victoire était trop facile.",
      "Ha ha, désolé Kira, mais c'était trop drôle à jouer.",
      "Je pouffe de rire, gagner me met toujours de bonne humeur.",
      "Hihi, même mon frère du voisin va rigoler en apprenant ça.",
      "Ha ha, victoire ! Je vais fêter ça avec un bon fou rire.",
      "Je rigole, mais je t'aime quand même très fort, Kira.",
      "Ha ha, gagné ! Digne d'un ancien président hilare.",
      "Hihi, cette partie restera dans les annales du rire.",
      "Ha ha, gagné ! Impossible de garder mon sérieux.",
      "Je rigole encore, cette partie était trop amusante.",
      "Hihi, victoire garantie et fou rire inclus.",
      "Ha ha, désolé mais c'était presque aussi drôle que de planquer une chaussette.",
      "Je pouffe, gagner me met toujours de bonne humeur.",
      "Hihi, même moi je ne m'attendais pas à rigoler autant.",
      "Ha ha, victoire ! Direction le fou rire général.",
      "Je rigole franchement, cette partie restera mémorable.",
      "Ha ha, gagné avec le sourire, comme toujours.",
      "Hihi, cette victoire mérite un bon éclat de rire."
    ]
  },
  peur: {
    file: 'peur.jpg',
    lines: [
      "Attends, tu es sérieuse là ? Je sens le danger arriver.",
      "Alerte rouge, tu es sur le point de gagner !",
      "Mon instinct de survie se réveille d'un coup.",
      "Je tremble un peu, cette menace est bien réelle.",
      "Aïe, je dois réagir vite avant que ce soit trop tard.",
      "Une case de plus et je suis fait, ça m'inquiète.",
      "Je sens mon cœur de chihuahua battre plus vite.",
      "Danger imminent, plus stressant qu'un bain forcé.",
      "Même un ancien président aurait peur dans cette situation.",
      "Je dois absolument bloquer ça, sinon c'est la catastrophe.",
      "Attends, c'est du sérieux là, je sens le danger, presque comme une sirène au loin.",
      "Alerte, tu es vraiment sur le point de gagner !",
      "Mon instinct de survie s'active d'un coup.",
      "Je tremble légèrement, la menace est bien réelle, presque comme face à une baignoire pleine.",
      "Aïe, il faut que je réagisse vite.",
      "Une case de trop et c'est terminé pour moi.",
      "Mon cœur de chihuahua bat la chamade.",
      "Danger sérieux, plus stressant qu'un orage.",
      "Même un stratège aguerri aurait peur ici.",
      "Je dois absolument contrer ça, sinon c'est fini."
    ]
  },
  impressionne: {
    file: 'impressionne.jpg',
    lines: [
      "Waouh, je ne m'attendais vraiment pas à ça !",
      "Bouche bée, tu m'as vraiment surpris sur ce coup-là.",
      "Impressionnant, tu as trouvé la faille à la toute dernière seconde.",
      "Je suis bouche bée, c'était un coup magistral.",
      "Waouh, même un ancien président n'aurait pas vu venir ça.",
      "Chapeau, Kira, ce coup final était vraiment brillant.",
      "Je reste sans voix, c'était du grand art.",
      "Impressionnant, tu mérites vraiment ta victoire sur ce coup-là.",
      "Waouh, mes yeux de chihuahua n'en reviennent pas.",
      "Un final aussi serré, c'était vraiment impressionnant de ta part.",
      "Waouh, je ne voyais vraiment pas venir ce coup.",
      "Bouche bée, c'était du grand art de ta part.",
      "Impressionnant, tu as trouvé la faille parfaite.",
      "Je reste sans voix devant un coup pareil.",
      "Waouh, ça c'est de la stratégie de haut niveau.",
      "Chapeau bas, ce coup final était brillant.",
      "Je suis épaté, tu m'as vraiment surpris.",
      "Impressionnant, digne d'une grande finale.",
      "Waouh, mes yeux de chihuahua n'en reviennent pas.",
      "Un coup pareil mérite toute mon admiration."
    ]
  },
  triste: {
    file: 'triste.jpg',
    lines: [
      "Bon... tu as gagné. Je vais bouder sous ma couverture.",
      "Je suis un peu triste, mais je reconnais ta victoire.",
      "Défaite acceptée, mais avec le cœur un peu lourd.",
      "Je baisse les oreilles, la défaite ça pique un peu.",
      "Une petite larme de chihuahua, mais je m'en remettrai.",
      "Triste défaite, direction la sieste de consolation dans le lit de Kira.",
      "Je perds avec tristesse, mais je t'aime quand même très fort, Kira.",
      "Un ancien président sait aussi perdre avec dignité, même triste.",
      "Je vais bouder un peu, puis venir fixer Kira jusqu'à obtenir un câlin.",
      "Défaite douloureuse, mais je garde espoir pour la prochaine fois.",
      "Bon... tu as gagné, je vais bouder un peu.",
      "Je suis triste, mais je reconnais ta victoire.",
      "Défaite acceptée, le cœur un peu lourd quand même.",
      "Mes oreilles tombent, la défaite ça pique.",
      "Une petite tristesse de chihuahua, ça arrive.",
      "Triste défaite, direction ma couverture pour me consoler.",
      "Je perds avec tristesse, mais je t'aime toujours autant.",
      "Même un grand stratège sait perdre avec émotion.",
      "Je vais bouder doucement, puis demander un câlin.",
      "Défaite un peu triste, mais la revanche approche."
    ]
  },
  enerve: {
    file: 'enerve.jpg',
    lines: [
      "Grr, je n'accepte pas cette défaite facilement !",
      "Ça m'énerve, j'étais sûr de pouvoir gagner celle-là.",
      "Je grogne un peu, cette défaite me reste en travers de la gorge.",
      "Franchement, ça m'agace, je vais bouder fort cette fois.",
      "Je sens la moutarde me monter au nez, ou plutôt à la truffe.",
      "Cette défaite m'énerve tellement que je pourrais péter de rage.",
      "Grr, même un ancien président a le droit d'être frustré parfois.",
      "Je suis énervé, mais je jure que la revanche arrive très vite.",
      "Ça m'agace au plus haut point, je vais courir pour me défouler.",
      "Je grogne, je boude, mais je t'aime quand même, sale tricheuse... enfin, sale gagnante.",
      "Grr, cette défaite ne passe vraiment pas.",
      "Ça m'énerve, j'étais sûr de gagner ce coup-là.",
      "Je grogne, cette défaite me reste en travers.",
      "Franchement ça m'agace, je vais bouder fort.",
      "Je sens la moutarde me monter au nez.",
      "Cette défaite m'énerve au plus haut point.",
      "Grr, même les meilleurs ont le droit d'être frustrés.",
      "Je suis énervé, mais la revanche arrive vite, promis.",
      "Ça m'agace sérieusement, direction un bon défouloir dans le jardin.",
      "Je grogne un peu, mais je t'aime quand même, sale gagnante."
    ]
  }
};

/* ---------- réaction spécifique quand le joueur vient de BLOQUER un coup gagnant de Cannelle
   (pool séparé des phrases de fin de partie, pour rester cohérent en plein milieu de partie) ---------- */
const BLOCKED_REACTION_LINES = [
  "Grr, tu as bloqué mon coup, ça m'agace franchement !",
  "Ah non, pas cette case ! Tu m'as vu venir, ça m'énerve.",
  "Rah, j'avais presque gagné, et toi tu bloques tout.",
  "Ça m'agace, j'étais si proche de gagner cette ligne.",
  "Grr, encore contré, je commence à m'énerver un peu, presque comme face à une sirène.",
  "Tu m'as bloqué pile au bon moment, ça m'agace beaucoup.",
  "Franchement, ce blocage me met de mauvaise humeur, direction ma couverture pour bouder.",
  "Rah, j'y étais presque, et toi tu casses tout, comme d'habitude.",
  "Ça m'énerve un peu, je pensais vraiment tenir ce coup-là.",
  "Grr, bloqué encore une fois, la patience a ses limites, même pour un ancien président."
];

/* ---------- gestion de l'image d'expression (avec repli propre si l'image manque) ---------- */
const morpionExprAvailable = {};

function preloadMorpionExpressionImages() {
  Object.keys(MORPION_EXPRESSIONS).forEach(key => {
    const testImg = new Image();
    const path = 'imagesmorpion-expressions/' + MORPION_EXPRESSIONS[key].file;
    testImg.onload = () => { morpionExprAvailable[key] = true; };
    testImg.onerror = () => { morpionExprAvailable[key] = false; };
    testImg.src = path;
  });
}
preloadMorpionExpressionImages();

function setMorpionExpression(key) {
  const img = document.querySelector('#cannelle-avatar img');
  const cfg = MORPION_EXPRESSIONS[key];
  if (!img || !cfg) return;
  img.src = (morpionExprAvailable[key] === true) ? 'imagesmorpion-expressions/' + cfg.file : 'imagesmorpion-expressions/joyeux.webp';
}

/* ---------- image de Cannelle mangeant une crêpe (easter egg) ---------- */
let crepeAvailable = true;
const crepeTestImg = new Image();
crepeTestImg.onload = () => { crepeAvailable = true; };
crepeTestImg.onerror = () => { crepeAvailable = false; };
crepeTestImg.src = 'imagesmorpion-expressions/crepe.jpg';

function setCrepeAvatar() {
  const img = document.querySelector('#cannelle-avatar img');
  if (!img) return;
  img.src = crepeAvailable ? 'imagesmorpion-expressions/crepe.jpg' : 'imagesmorpion-expressions/joyeux.webp';
}

/* ---------- image de Cannelle endormi (easter egg de la sieste) ---------- */
let dodoAvailable = true;
const dodoTestImg = new Image();
dodoTestImg.onload = () => { dodoAvailable = true; };
dodoTestImg.onerror = () => { dodoAvailable = false; };
dodoTestImg.src = 'imagesmorpion-expressions/dodo.jpg';

function setDodoAvatar() {
  const img = document.querySelector('#cannelle-avatar img');
  if (!img) return;
  img.src = dodoAvailable ? 'imagesmorpion-expressions/dodo.jpg' : 'imagesmorpion-expressions/joyeux.webp';
}

function resolveAvatarSrc(exprKey) {
  if (exprKey === 'crepe') {
    return crepeAvailable ? 'imagesmorpion-expressions/crepe.jpg' : 'imagesmorpion-expressions/joyeux.webp';
  }
  const cfg = MORPION_EXPRESSIONS[exprKey];
  if (cfg && morpionExprAvailable[exprKey] === true) return 'imagesmorpion-expressions/' + cfg.file;
  return 'imagesmorpion-expressions/joyeux.webp';
}

/* ---------- pioche sans répétition (générique) ---------- */
const noRepeatRemaining = {};

function shuffleIndices(length) {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickFromPoolNoRepeat(key, pool) {
  if (!noRepeatRemaining[key] || noRepeatRemaining[key].length === 0) {
    noRepeatRemaining[key] = shuffleIndices(pool.length);
  }
  const idx = noRepeatRemaining[key].pop();
  return pool[idx];
}

function pickExprLine(key) {
  return pickFromPoolNoRepeat('expr_' + key, MORPION_EXPRESSIONS[key].lines);
}

/* ---------- choix pondéré de l'expression selon le contexte ---------- */
let lastExprKey = '';

function weightedPick(weightedPairs) {
  const pool = [];
  weightedPairs.forEach(([key, weight]) => {
    for (let i = 0; i < weight; i++) pool.push(key);
  });
  let pick;
  let tries = 0;
  do {
    pick = pool[Math.floor(Math.random() * pool.length)];
    tries++;
  } while (pick === lastExprKey && pool.length > 1 && tries < 6);
  lastExprKey = pick;
  return pick;
}

function sayExpr(key, onDone) {
  const line = pickExprLine(key);
  setMorpionExpression(key);
  lastComment = line;
  typeText(line, onDone);
  bounceAvatar();
}

const MORPION_TIMING = {
  reflechit: { afterTypingDelay: [900, 1600] },
  concentre: { afterTypingDelay: [650, 1100] },
  malicieux: { afterTypingDelay: [350, 650] },
  peur: { interruptible: true, moveDelay: [200, 480] }
};
const DEFAULT_TIMING = { afterTypingDelay: [300, 420] };

/* forcedLine (optionnel) : utilise ce texte précis au lieu de piocher dans le pool habituel de l'expression */
function reactThenMove(exprKey, forcedLine) {
  const line = forcedLine || pickExprLine(exprKey);
  setMorpionExpression(exprKey);
  lastComment = line;
  bounceAvatar();

  const timing = MORPION_TIMING[exprKey] || DEFAULT_TIMING;
  let moveTriggered = false;
  function triggerMove() {
    if (moveTriggered || gameOver) return;
    moveTriggered = true;
    cannelleMove();
  }

  typeText(line, () => {
    if (timing.afterTypingDelay) {
      const [minD, maxD] = timing.afterTypingDelay;
      setTimeout(triggerMove, minD + Math.random() * (maxD - minD));
    }
  });

  if (timing.interruptible && timing.moveDelay) {
    const [minM, maxM] = timing.moveDelay;
    setTimeout(triggerMove, minM + Math.random() * (maxM - minM));
  }
}

/* ============================================================
   ================ EASTER EGG : LA TRICHE DE CANNELLE =========
   ============================================================ */
const QUEST_KEY = 'cannelleMorpionQuest';
const WEAK_CHEAT_THRESHOLD = 3; // nb de "secondes chances" accordées avant que la triche s'assouplisse

function loadQuest() {
  try {
    const raw = localStorage.getItem(QUEST_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* stockage indisponible, on repart sur un état neuf */ }
  return { firstGamePlayed: false, challengeAccepted: false, eggDisabled: false, questResolved: false, revengeMode: false, hasDenounced: false, secondChanceCount: 0 };
}
function saveQuest() {
  try { localStorage.setItem(QUEST_KEY, JSON.stringify(quest)); } catch (e) { /* ignoré */ }
}

/* La quête est sauvegardée : elle ne se joue qu'une seule fois. Une fois
   terminée (ou refusée), les parties suivantes sont des parties normales,
   même après un rechargement de la page. Les valeurs par défaut complètent
   une ancienne sauvegarde à laquelle il manquerait un champ. */
let quest = Object.assign(
  { firstGamePlayed: false, challengeAccepted: false, eggDisabled: false, questResolved: false, revengeMode: false, hasDenounced: false, secondChanceCount: 0 },
  loadQuest()
);

let cheatTriggeredThisGame = false;
let crepeCount = 0;

/* ---------- easter egg : Cannelle s'endort, systématiquement à la 2e partie ---------- */
let morpionGamesPlayed = 0;
try { morpionGamesPlayed = parseInt(localStorage.getItem('morpionGamesPlayedCount') || '0', 10) || 0; } catch (e) { /* ignoré */ }

let sleepGameArmed = false;   // vrai uniquement pendant la partie n°2
let sleepAtTurn = 0;          // numéro du tour de Cannelle où il baille un avertissement
let cannelleTurnCount = 0;    // tours de Cannelle joués dans la partie en cours
let sleepWarningDone = false; // l'avertissement ("un peu fatigué...") a déjà été donné
let cannelleAsleep = false;   // Cannelle dort actuellement, en attente d'un clic pour le réveiller
let cheatThinkingInterval = null;

const MORPION_QUEST_LINES = {
  firstGame: [
    "Comme c'est notre première partie ensemble, si tu arrives à me battre, je te dois une vraie récompense, promis !"
  ],
  challengeRefused: [
    "Oh... d'accord, tant pis alors. Pas de défi, pas de récompense.",
    "Ah bon ? Tant pis, on jouera juste pour le plaisir alors.",
    "D'accord, je respecte ça. Pas de promesse cette fois.",
    "Ça me rend un peu triste, mais d'accord, on oublie ça.",
    "Bon... très bien. On jouera sans enjeu alors."
  ],
  retry: [
    "On retente ? J'ai hâte de voir si tu peux enfin gagner cette récompense.",
    "Nouvelle tentative ! Cette récompense ne va pas se gagner toute seule.",
    "On y retourne ? Ta récompense t'attend toujours.",
    "Encore une chance de décrocher ta récompense, Kira.",
    "On retente notre chance ? Je garde ma promesse en tête.",
    "Nouvelle partie, et toujours cette récompense à gagner.",
    "On remet ça ? J'espère que cette fois sera la bonne.",
    "Encore un essai pour cette fameuse récompense.",
    "On retente ? Je n'ai pas oublié ce que je te dois.",
    "Nouvelle manche, et toujours l'espoir de cette récompense."
  ],
  cheatWin: [
    "Oui ! J'ai gagné ! Un vrai génie du morpion, que veux-tu.",
    "Gagné ! Comme quoi, la stratégie, ça paie toujours.",
    "Victoire ! Digne d'un ancien président en pleine gloire.",
    "Ha, gagné ! Je savais que j'allais y arriver.",
    "Et voilà, gagné ! Mon frère du voisin va halluciner.",
    "Gagné ! Range tes nuggets, la partie est finie."
  ],
  surprise: [
    "Attends... tu refuses ? Personne ne refuse jamais mes victoires !",
    "Quoi ? Tu contestes ? C'est du jamais-vu.",
    "Tu... tu oses remettre en question ma victoire ?",
    "Alors là, je ne m'attendais vraiment pas à ce refus.",
    "Un refus ? Voilà qui est osé, Kira.",
    "Hein ? Tu ne veux pas accepter ma victoire, sérieusement ?"
  ],
  acceptButCrepe: [
    "Ah, tu acceptes sagement... Remarque, une petite crêpe pour la route, ça ne se refuse jamais, non ?"
  ],
  crepeThanks: [
    "Oh, une crêpe ! Merci Kira, c'est très gentil.",
    "Miam, encore une crêpe, tu me gâtes vraiment.",
    "Une crêpe de plus ? Tu es la meilleure, Kira.",
    "Je fonds complètement, merci pour cette crêpe.",
    "Encore une crêpe, décidément je t'adore.",
    "Cette crêpe est délicieuse, merci infiniment."
  ],
  confession: [
    "Bon d'accord... j'ai peut-être un peu triché avec cette case en dehors du plateau. Pardon, Kira. Tu m'en donnes une dernière, pour me faire pardonner ?"
  ],
  finalKiss: [
    "Merci pour tout, Kira. Tiens, un bisou, et on est quittes !"
  ],
  revengeProposal: [
    "D'accord, d'accord, tu as raison, j'ai triché. Une vraie revanche alors, sans aucune triche cette fois, ça te dit ?"
  ],
  secondChancePrompt: [
    "Bon... tu as gagné, pour de vrai cette fois ! Tu veux ta récompense tout de suite, ou tu me laisses une dernière chance de me rattraper ?",
    "Ha, gagné honnêtement. Tu la veux maintenant, ta récompense, ou je peux retenter ma chance ?",
    "Tu m'as battu en beauté. Récompense immédiate, ou tu es sympa et tu me laisses rejouer ?",
    "Bon d'accord, tu as gagné sans triche. Tu réclames ta récompense, ou une toute dernière chance pour moi ?"
  ],
  secondChanceThanksExtra: [
    "Encore une chance, s'il te plaît ! Je sens que je vais y arriver cette fois.",
    "Tu es vraiment généreuse, Kira. Je ne l'oublierai pas.",
    "Merci... je commence à me demander si je vais un jour gagner honnêtement."
  ]
};

/* Trois dialogues distincts, utilisés dans l'ordre selon le nombre de "secondes chances" déjà accordées */
const SECOND_CHANCE_THANKS_SEQUENCE = [
  "Merci Kira, tu es la meilleure ! Je vais tout donner pour cette nouvelle partie.",
  "Oh là là, encore perdu... S'il te plaît, redonne-moi encore une chance !",
  "Bon d'accord, je l'admets, tu es clairement plus forte que moi. Une toute dernière chance, promis ?"
];

function pickQuestLine(key) {
  return pickFromPoolNoRepeat('quest_' + key, MORPION_QUEST_LINES[key]);
}

function launchMorpionKissEffect() {
  const avatar = document.getElementById('cannelle-avatar');
  if (!avatar) return;
  const rect = avatar.getBoundingClientRect();
  for (let i = 0; i < 8; i++) {
    const heart = document.createElement('div');
    heart.className = 'morpion-heart';
    heart.innerHTML = HEART_SVG;
    heart.style.left = (rect.left + rect.width / 2 - 11 + (Math.random() * 50 - 25)) + 'px';
    heart.style.top = (rect.top + rect.height / 2) + 'px';
    heart.style.animationDelay = (Math.random() * 0.2) + 's';
    document.body.appendChild(heart);
    setTimeout(() => heart.remove(), 1400);
  }
}

/* ---------- messages spéciaux "normaux" : bulle et avatar HABITUELS (aucune carte dorée) ---------- */
function sayQuestLine(exprKey, text, onDone) {
  if (exprKey === 'crepe') setCrepeAvatar();
  else setMorpionExpression(exprKey);
  lastComment = text;
  typeText(text, onDone);
  bounceAvatar();
}

function showQuestButtons(buttonsConfig) {
  const overlay = document.getElementById('morpion-quest-overlay');
  const buttonsEl = document.getElementById('morpion-quest-buttons');
  buttonsEl.innerHTML = '';
  (buttonsConfig || []).forEach(([label, cls, handler]) => {
    const b = document.createElement('button');
    b.className = 'btn-primary morpion-quest-btn' + (cls ? ' ' + cls : '');
    b.textContent = label;
    b.addEventListener('click', handler);
    buttonsEl.appendChild(b);
  });
  overlay.classList.add('visible');
}

function hideQuestButtons() {
  const overlay = document.getElementById('morpion-quest-overlay');
  if (overlay) overlay.classList.remove('visible');
}

function showQuestMessage(exprKey, text, buttonsConfig) {
  hideQuestButtons();
  sayQuestLine(exprKey, text, () => {
    if (buttonsConfig && buttonsConfig.length) showQuestButtons(buttonsConfig);
  });
}

/* ---------- carte spéciale : UNIQUEMENT pour le tout premier message ---------- */
let firstTypeTimeout = null;

function typeFirstText(text, onDone) {
  const el = document.getElementById('morpion-first-bubble');
  if (!el) return;
  clearTimeout(firstTypeTimeout);
  el.textContent = '';
  let i = 0;
  function step() {
    if (i <= text.length) {
      el.textContent = text.slice(0, i);
      i++;
      firstTypeTimeout = setTimeout(step, 12);
    } else if (onDone) onDone();
  }
  step();
}

function showFirstChallengeCard(text, buttonsConfig) {
  const overlay = document.getElementById('morpion-first-overlay');
  const buttonsEl = document.getElementById('morpion-first-buttons');
  const questImg = document.getElementById('morpion-first-avatar-img');
  const wrap = document.getElementById('morpion-cannelle-wrap');

  questImg.src = resolveAvatarSrc('joyeux');
  buttonsEl.innerHTML = '';
  wrap.classList.add('hidden-for-quest');
  overlay.classList.add('visible');

  typeFirstText(text, () => {
    buttonsConfig.forEach(([label, cls, handler]) => {
      const b = document.createElement('button');
      b.className = 'btn-primary' + (cls ? ' ' + cls : '');
      b.textContent = label;
      b.addEventListener('click', handler);
      buttonsEl.appendChild(b);
    });
  });
}

function hideFirstChallengeCard() {
  document.getElementById('morpion-first-overlay').classList.remove('visible');
  document.getElementById('morpion-cannelle-wrap').classList.remove('hidden-for-quest');
}

/* ---------- réflexion suspecte avant la triche : "Hmm..." avec points animés pendant 2 secondes ---------- */
function playCheatThinking(onDone) {
  setMorpionExpression('reflechit');
  bounceAvatar();
  const el = document.getElementById('cannelle-says');
  clearInterval(cheatThinkingInterval);
  let dots = 0;
  el.textContent = 'Hmm';
  cheatThinkingInterval = setInterval(() => {
    dots = (dots % 3) + 1;
    el.textContent = 'Hmm' + '.'.repeat(dots);
  }, 350);
  setTimeout(() => {
    clearInterval(cheatThinkingInterval);
    onDone();
  }, 2000);
}

/* ---------- calcule le nb de pas, à partir d'une cellule donnée et dans une direction,
   pour atteindre la première case réellement en dehors du plateau ---------- */
function stepsFromCellToExit(r, c, dr, dc) {
  let steps = 1;
  let rr = r + dr, cc = c + dc;
  while (rr >= 0 && rr < currentSize && cc >= 0 && cc < currentSize) {
    steps++;
    rr += dr; cc += dc;
  }
  return steps;
}

/* ---------- placement "sensé" de la triche : prolonge une vraie ligne de (winLength-1) pattes ----------
   Renvoie aussi la liste ordonnée des vraies cases (du bout le plus loin vers l'ancre), pour que
   la ligne dorée puisse ensuite passer par CHAQUE case réelle avant de rejoindre la case truquée. */
function findRealCheatLine() {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  function inGrid(r, c) { return r >= 0 && r < currentSize && c >= 0 && c < currentSize; }
  const runLen = winLength - 1;
  let best = null;

  for (const [dr, dc] of dirs) {
    for (let r = 0; r < currentSize; r++) {
      for (let c = 0; c < currentSize; c++) {
        const prevR = r - dr, prevC = c - dc;
        if (inGrid(prevR, prevC) && board[prevR * currentSize + prevC] === CANNELLE) continue;

        let ok = true;
        const runCells = [];
        for (let k = 0; k < runLen; k++) {
          const rr = r + dr * k, cc = c + dc * k;
          if (!inGrid(rr, cc) || board[rr * currentSize + cc] !== CANNELLE) { ok = false; break; }
          runCells.push({ r: rr, c: cc });
        }
        if (!ok) continue;

        const endR = runCells[runLen - 1].r, endC = runCells[runLen - 1].c;
        const stepsFwd = stepsFromCellToExit(endR, endC, dr, dc);
        const stepsBack = stepsFromCellToExit(r, c, -dr, -dc);

        let candidate;
        if (stepsFwd <= stepsBack) {
          candidate = { cellsOrdered: runCells, dir: [dr, dc], anchorR: endR, anchorC: endC, count: 1, startStep: stepsFwd };
        } else {
          candidate = { cellsOrdered: runCells.slice().reverse(), dir: [-dr, -dc], anchorR: r, anchorC: c, count: 1, startStep: stepsBack };
        }

        if (!best || candidate.startStep < best.startStep) best = candidate;
      }
    }
  }
  return best;
}

/* ---------- triche assouplie : prolonge une ligne de (winLength-2) pattes avec 2 fausses cases ---------- */
function findWeakCheatLine() {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  function inGrid(r, c) { return r >= 0 && r < currentSize && c >= 0 && c < currentSize; }
  const runLen = winLength - 2;
  let best = null;

  for (const [dr, dc] of dirs) {
    for (let r = 0; r < currentSize; r++) {
      for (let c = 0; c < currentSize; c++) {
        const prevR = r - dr, prevC = c - dc;
        if (inGrid(prevR, prevC) && board[prevR * currentSize + prevC] === CANNELLE) continue;

        let ok = true;
        const runCells = [];
        for (let k = 0; k < runLen; k++) {
          const rr = r + dr * k, cc = c + dc * k;
          if (!inGrid(rr, cc) || board[rr * currentSize + cc] !== CANNELLE) { ok = false; break; }
          runCells.push({ r: rr, c: cc });
        }
        if (!ok) continue;

        const endR = runCells[runLen - 1].r, endC = runCells[runLen - 1].c;
        const stepsFwd = stepsFromCellToExit(endR, endC, dr, dc);
        const stepsBack = stepsFromCellToExit(r, c, -dr, -dc);

        let candidate;
        if (stepsFwd <= stepsBack) {
          candidate = { cellsOrdered: runCells, dir: [dr, dc], anchorR: endR, anchorC: endC, count: 2, startStep: stepsFwd };
        } else {
          candidate = { cellsOrdered: runCells.slice().reverse(), dir: [-dr, -dc], anchorR: r, anchorC: c, count: 2, startStep: stepsBack };
        }

        if (!best || candidate.startStep < best.startStep) best = candidate;
      }
    }
  }
  return best;
}

/* place une ou plusieurs cases truquées (juste une patte, sans carte ni bordure) et renvoie
   la liste ordonnée de leurs centres, pour construire la ligne complète ensuite */
/* Le plateau peut être mis à l'échelle de la fenêtre (cadrage de la page Jeux) : les positions mesurées
   à l'écran sont ramenées à l'échelle du plateau avant de placer quoi que ce soit dedans. */
function morpionZoom() {
  const c = document.getElementById('game-card');
  return c ? (parseFloat(c.style.zoom) || 1) : 1;
}
function placeCheatCells(anchorR, anchorC, dir, startStep, count) {
  const wrap = document.getElementById('morpion-board-wrap');
  const anchorIdx = anchorR * currentSize + anchorC;
  const anchorEl = boardEl.children[anchorIdx];
  if (!anchorEl || !wrap) return [];

  const anchorRect = anchorEl.getBoundingClientRect();
  const wrapRect = wrap.getBoundingClientRect();
  const z = morpionZoom();
  const gapPx = 8;
  const size = anchorRect.width / z;
  const [dr, dc] = dir;

  const centers = [];
  for (let i = 0; i < count; i++) {
    const step = startStep + i;
    const left = (anchorRect.left - wrapRect.left) / z + dc * step * (size + gapPx);
    const top = (anchorRect.top - wrapRect.top) / z + dr * step * (size + gapPx);

    const cell = document.createElement('div');
    cell.className = 'morpion-cheat-cell';
    cell.style.left = left + 'px';
    cell.style.top = top + 'px';
    cell.style.width = size + 'px';
    cell.style.height = size + 'px';

    let rot = 8;
    if (dc > 0) rot = 12;
    else if (dc < 0) rot = -12;
    if (dr !== 0 && dc === 0) rot = 6;
    cell.style.setProperty('--cheat-rot', rot + 'deg');

    const inner = document.createElement('div');
    inner.className = 'morpion-cheat-cell-inner';
    inner.innerHTML = PAW_SVG;
    cell.appendChild(inner);

    wrap.appendChild(cell);
    centers.push({ x: left + size / 2, y: top + size / 2 });
  }
  return centers;
}

function removeCheatCells() {
  document.querySelectorAll('.morpion-cheat-cell').forEach(el => el.remove());
}

/* ---------- polyligne SVG : trace progressivement à travers TOUS les points fournis en 1 seconde ---------- */
function getCellCenterInWrap(r, c) {
  const wrap = document.getElementById('morpion-board-wrap');
  const idx = r * currentSize + c;
  const el = boardEl.children[idx];
  if (!el || !wrap) return null;
  const rect = el.getBoundingClientRect();
  const wrapRect = wrap.getBoundingClientRect();
  const z = morpionZoom();
  return {
    x: ((rect.left - wrapRect.left) + rect.width / 2) / z,
    y: ((rect.top - wrapRect.top) + rect.height / 2) / z
  };
}

function animateWinPolyline(points, durationMs, onDone) {
  const svg = document.getElementById('morpion-winline-svg');
  if (!svg) { if (onDone) onDone(); return; }
  svg.innerHTML = '';
  const validPoints = (points || []).filter(p => p);
  if (validPoints.length < 2) { if (onDone) onDone(); return; }

  const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  poly.setAttribute('points', validPoints.map(p => `${p.x},${p.y}`).join(' '));
  svg.appendChild(poly);

  const totalLength = poly.getTotalLength();
  poly.style.strokeDasharray = totalLength;
  poly.style.strokeDashoffset = totalLength;
  poly.style.transition = 'none';
  void poly.getBoundingClientRect();

  requestAnimationFrame(() => {
    poly.style.transition = `stroke-dashoffset ${durationMs}ms linear`;
    poly.style.strokeDashoffset = '0';
  });

  setTimeout(() => { if (onDone) onDone(); }, durationMs + 80);
}

function removeWinLineOverlay() {
  const svg = document.getElementById('morpion-winline-svg');
  if (svg) svg.innerHTML = '';
}

function triggerWinLineEffect(line, onDone) {
  const points = line.map(idx => getCellCenterInWrap(Math.floor(idx / currentSize), idx % currentSize));
  animateWinPolyline(points, 1000, onDone);
}

/* exécute la triche visuelle (ligne à travers les vraies cases + case(s) truquée(s)) + le popup */
function executeCheat(cheatInfo) {
  cheatTriggeredThisGame = true;
  gameOver = true;
  renderBoard();

  const fakeCenters = placeCheatCells(cheatInfo.anchorR, cheatInfo.anchorC, cheatInfo.dir, cheatInfo.startStep, cheatInfo.count || 1);
  const realCenters = cheatInfo.cellsOrdered.map(cell => getCellCenterInWrap(cell.r, cell.c));
  const points = realCenters.concat(fakeCenters);

  animateWinPolyline(points, 1000, () => {
    showQuestMessage('sur_de_lui', pickQuestLine('cheatWin'), [
      ['Accepter la défaite', '', onAcceptDefeat],
      ['Refuser !', 'outline', onRefuseDefeat]
    ]);
  });
}

function finalizeCheatedLoss() {
  hideQuestButtons();
  removeCheatCells();
  msgEl.textContent = 'Cannelle gagne !';
  launchStinkEffect();
  const wrap = document.getElementById('morpion-board-wrap');
  if (wrap) {
    wrap.classList.remove('result-shake');
    void wrap.offsetWidth;
    wrap.classList.add('result-shake');
  }
  showMorpionResultBadge('lose', 'Cannelle gagne !');
}

function crepeButtonLabel(n) {
  if (n === 1) return 'Donner une crêpe à Cannelle';
  if (n === 2) return 'Donner une deuxième crêpe à Cannelle';
  if (n === 3) return 'Donner une troisième crêpe à Cannelle';
  return 'Donner une crêpe';
}

function crepeReactionLine(n) {
  if (n === 1) return "Oh, une crêpe ! Merci Kira, c'est très gentil.";
  if (n === 2) return "Oh, encore une crêpe, merci !";
  if (n === 3) return "Tu m'as vraiment gâté là, merci beaucoup !";
  return pickQuestLine('crepeThanks');
}

function onAcceptDefeat() {
  crepeCount = 0;
  showQuestMessage('sur_de_lui', pickQuestLine('acceptButCrepe'), [
    [crepeButtonLabel(1), '', onGiveCrepe],
    ['Dénoncer la triche', 'outline', onDenounce]
  ]);
}

function onRefuseDefeat() {
  crepeCount = 0;
  showQuestMessage('impressionne', pickQuestLine('surprise'), [
    [crepeButtonLabel(1), '', onGiveCrepe],
    ['Dénoncer la triche', 'outline', onDenounce]
  ]);
}

function onGiveCrepe() {
  crepeCount++;

  if (crepeCount < 3) {
    showQuestMessage('crepe', crepeReactionLine(crepeCount), [
      [crepeButtonLabel(crepeCount + 1), '', onGiveCrepe],
      ['Dénoncer la triche', 'outline', onDenounce]
    ]);
  } else if (crepeCount === 3) {
    showQuestMessage('crepe', crepeReactionLine(crepeCount), []);
    setTimeout(() => {
      showQuestMessage('triste', pickQuestLine('confession'), [
        ['Donner une crêpe', '', onGiveCrepe],
        ['Dénoncer quand même', 'outline', onDenounce]
      ]);
    }, 1300);
  } else {
    showQuestMessage('joyeux', pickQuestLine('finalKiss'), []);
    setTimeout(() => {
      launchMorpionKissEffect();
      quest.questResolved = true;
      saveQuest();
      setTimeout(() => finalizeCheatedLoss(), 700);
    }, 1000);
  }
}

/* ---------- dénonciation : propose une revanche, avec accepter/refuser (aucun résultat auto) ---------- */
function onDenounce() {
  quest.hasDenounced = true;
  saveQuest();
  showQuestMessage('triste', pickQuestLine('revengeProposal'), [
    ['Accepter la revanche', '', onRevengeAccept],
    ['Refuser', 'outline', onRevengeRefuse]
  ]);
}

function onRevengeAccept() {
  quest.revengeMode = true;
  saveQuest();
  hideQuestButtons();
  removeCheatCells();
  removeWinLineOverlay();
  resetGame(true);
}

function onRevengeRefuse() {
  quest.revengeMode = false;
  quest.eggDisabled = true;
  saveQuest();
  showQuestMessage('triste', "D'accord, tant pis, pas de revanche alors. Clique sur \"Nouvelle partie\" quand tu veux rejouer.", []);
  setTimeout(() => {
    hideQuestButtons();
    removeCheatCells();
    removeWinLineOverlay();
    hideMorpionResultBadge();
  }, 1700);
}

function onAcceptChallenge() {
  quest.challengeAccepted = true;
  saveQuest();
  hideFirstChallengeCard();
  sayExpr('joyeux');
}

function onRefuseChallenge() {
  quest.eggDisabled = true;
  saveQuest();
  hideFirstChallengeCard();
  sayQuestLine('triste', pickQuestLine('challengeRefused'));
}

/* ---------- victoire légitime (sans triche) : proposer récompense immédiate ou seconde chance ---------- */
function showSecondChancePrompt() {
  showQuestMessage('triste', pickQuestLine('secondChancePrompt'), [
    ['Lui laisser une seconde chance', '', onGrantSecondChance],
    ['Exiger ma récompense', 'outline', onDemandRewardNow]
  ]);
}

function onGrantSecondChance() {
  const idx = quest.secondChanceCount;
  quest.secondChanceCount++;
  saveQuest();

  const line = idx < SECOND_CHANCE_THANKS_SEQUENCE.length
    ? SECOND_CHANCE_THANKS_SEQUENCE[idx]
    : pickFromPoolNoRepeat('quest_secondChanceThanksExtra', MORPION_QUEST_LINES.secondChanceThanksExtra);
  const exprKey = idx === 0 ? 'joyeux' : 'triste';

  showQuestMessage(exprKey, line, []);
  setTimeout(() => {
    hideQuestButtons();
    resetGame(true);
  }, 1800);
}

function onDemandRewardNow() {
  hideQuestButtons();
  showRewardChoiceModal('Voici ta récompense !');
}

/* ---------- popup de récompense : 3 icônes SVG animées, cliquables ---------- */
function showRewardChoiceModal(customTitle) {
  const overlay = document.getElementById('morpionRewardOverlay');
  const titleEl = document.getElementById('morpionRewardTitle');
  const textEl = document.getElementById('morpionRewardText');
  const buttonsEl = document.getElementById('morpionRewardButtons');
  titleEl.textContent = customTitle || 'Tu as gagné ta revanche !';
  textEl.textContent = 'Cannelle te doit une vraie récompense. Choisis une icône :';
  buttonsEl.innerHTML = '';

  const row = document.createElement('div');
  row.className = 'morpion-reward-icons-row';

  function addIconBtn(svg, label, onClick, img) {
    const btn = document.createElement('button');
    btn.className = 'morpion-reward-icon-btn';
    btn.innerHTML = `<div class="morpion-reward-icon-circle">${img ? `<img src="images/morpion/${img}.webp" alt="" class="morpion-reward-img">` : svg}</div><span class="morpion-reward-icon-label">${label}</span>`;
    const im = btn.querySelector('img'); if (im) im.onerror = () => { im.replaceWith(document.createRange().createContextualFragment(svg)); };
    btn.addEventListener('click', onClick);
    row.appendChild(btn);
  }

  addIconBtn(TICKET_SVG, 'Code -100%', () => grantReward('code'), 'recompense-code');
  addIconBtn(HEART_SVG, 'Un bisou', () => grantReward('kiss'), 'recompense-bisou');
  addIconBtn(SCROLL_SVG, 'Un poème', () => grantReward('poem'), 'recompense-poeme');

  buttonsEl.appendChild(row);
  overlay.classList.add('active');
}

function showRewardResultModal(title, code, text) {
  const overlay = document.getElementById('morpionRewardOverlay');
  const titleEl = document.getElementById('morpionRewardTitle');
  const textEl = document.getElementById('morpionRewardText');
  const buttonsEl = document.getElementById('morpionRewardButtons');
  titleEl.textContent = title;
  textEl.textContent = (code ? code + '\n\n' : '') + text;
  buttonsEl.innerHTML = '';
  const b = document.createElement('button');
  b.className = 'btn-primary';
  b.textContent = 'Merci Cannelle !';
  b.addEventListener('click', () => overlay.classList.remove('active'));
  buttonsEl.appendChild(b);
  overlay.classList.add('active');
}

function grantReward(type) {
  document.getElementById('morpionRewardOverlay').classList.remove('active');
  quest.questResolved = true;
  quest.revengeMode = false;
  saveQuest();

  if (type === 'kiss') {
    launchMorpionKissEffect();
    setTimeout(() => {
      lastComment = "Tiens, un vrai bisou, tu l'as bien mérité !";
      typeText(lastComment);
    }, 300);
  } else if (type === 'code') {
    let used = false;
    try { used = localStorage.getItem('cannelleCode100') === 'utilise'; if (!used) localStorage.setItem('cannelleCode100', 'gagne'); } catch (_) {}
    if (used) { showRewardResultModal('Code déjà utilisé', null, "Tu as déjà profité du code CANNELLE-100 dans la boutique. Cannelle n'en a qu'un… mais il te doit quand même un gros câlin."); return; }
    showRewardResultModal(
      'Ton code de réduction',
      'CANNELLE-100',
      "À entrer dans la boutique, au moment de payer : −100 % sur tous tes articles, pour une commande. Cannelle a signé, il ne peut plus reculer."
    );
  } else if (type === 'poem') {
    showRewardResultModal(
      'Un poème pour toi',
      null,
      "Kira aux yeux doux, à qui rien n'échappe,\nMême un chihuahua rusé finit par se faire attraper.\nMerci d'être là, jour après jour,\nAvec toi, chaque partie est pleine d'amour."
    );
  }
}
/* ================ FIN DE L'EASTER EGG ================ */

/* ---------- MORPION CONTRE CANNELLE (plateau 5×5 uniquement) ---------- */
const BOARD_SIZE = 5;
const BOARD_WIN_LENGTH = 4;
const BOARD_CELL_PX = 60;

function generateLines(size, winLength) {
  const lines = [];
  const dirs = [[0,1],[1,0],[1,1],[1,-1]];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      for (const [dr, dc] of dirs) {
        const cells = [];
        for (let k = 0; k < winLength; k++) {
          const rr = r + dr * k, cc = c + dc * k;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) { cells.length = 0; break; }
          cells.push(rr * size + cc);
        }
        if (cells.length === winLength) lines.push(cells);
      }
    }
  }
  return lines;
}

const JOUEUR = 'N';
const CANNELLE = 'P';

const currentSize = BOARD_SIZE;
const winLength = BOARD_WIN_LENGTH;
const LINES = generateLines(currentSize, winLength);
let board = Array(currentSize * currentSize).fill(null);
let isPlayerTurn = true;
let gameOver = false;

const boardEl = document.getElementById('morpion-board');
const msgEl = document.getElementById('morpion-game-msg');

boardEl.style.gridTemplateColumns = `repeat(${currentSize}, ${BOARD_CELL_PX}px)`;
boardEl.style.gridTemplateRows = `repeat(${currentSize}, ${BOARD_CELL_PX}px)`;

function renderBoard() {
  boardEl.innerHTML = '';
  board.forEach((val, i) => {
    const btn = document.createElement('button');
    btn.className = 'morpion-cell';
    if (val === JOUEUR) btn.innerHTML = NUGGET_SVG;
    else if (val === CANNELLE) btn.innerHTML = PAW_SVG;
    btn.disabled = !!val || !isPlayerTurn || gameOver;
    btn.onclick = () => playerMove(i);
    boardEl.appendChild(btn);
  });
}

function checkWinnerLine(bd) {
  for (const line of LINES) {
    const first = bd[line[0]];
    if (first && line.every(idx => bd[idx] === first)) return { symbol: first, line };
  }
  return null;
}

function checkWinner(bd) {
  const info = checkWinnerLine(bd);
  return info ? info.symbol : null;
}

function findWinningMove(bd, symbol) {
  for (const line of LINES) {
    const vals = line.map(i => bd[i]);
    const countSymbol = vals.filter(v => v === symbol).length;
    const countEmpty = vals.filter(v => v === null).length;
    if (countSymbol === winLength - 1 && countEmpty === 1) {
      return line[vals.indexOf(null)];
    }
  }
  return null;
}

/* IA légèrement affaiblie */
function bestFallbackMove() {
  const center = (currentSize - 1) / 2;
  const empty = board.map((v, i) => v ? null : i).filter(i => i !== null);
  empty.sort((a, b) => {
    const distA = Math.hypot(Math.floor(a / currentSize) - center, (a % currentSize) - center);
    const distB = Math.hypot(Math.floor(b / currentSize) - center, (b % currentSize) - center);
    return distA - distB;
  });
  const topChoices = empty.slice(0, Math.max(1, Math.ceil(empty.length * 0.5)));
  return topChoices[Math.floor(Math.random() * topChoices.length)];
}

/* ---------- Cannelle a-t-il un coup légitime qui le met à l'abri d'une défaite immédiate ? ---------- */
function cannelleHasSafeMove() {
  for (let idx = 0; idx < board.length; idx++) {
    if (board[idx]) continue;
    board[idx] = CANNELLE;
    const cannelleWinsHere = checkWinner(board) === CANNELLE;
    const stillThreatened = findWinningMove(board, JOUEUR) !== null;
    board[idx] = null;
    if (cannelleWinsHere || !stillThreatened) return true;
  }
  return false;
}

function playerMove(i) {
  if (board[i] || gameOver || !isPlayerTurn) return;

  /* détecte si la case jouée était justement le coup gagnant de Cannelle (donc un vrai blocage) */
  const wasBlockingCannelleWin = findWinningMove(board, CANNELLE) === i;

  board[i] = JOUEUR;
  isPlayerTurn = false;
  renderBoard();

  const winner = checkWinner(board);
  if (winner) return endGame(winner);
  if (board.every(v => v)) return endGame(null);

  const cannelleCanWin = findWinningMove(board, CANNELLE) !== null;
  const threatDetected = findWinningMove(board, JOUEUR) !== null;
  const emptyLeft = board.filter(v => !v).length;

  /* Le plateau fait 25 cases (impair) : le joueur joue toujours en 1er, donc juste après
     SON coup, le nombre de cases vides restantes est TOUJOURS pair. Le dernier coup de
     Cannelle a lieu quand il en reste exactement 2 (il en remplit une, il en reste 1
     pour le dernier coup du joueur) : c'est sa toute dernière chance de tricher. */
  const cannelleLastMoveImminent = !cannelleCanWin && emptyLeft === 2;

  msgEl.textContent = 'Cannelle réfléchit...';

  /* --- Sieste de Cannelle : uniquement armée pendant la 2e partie --- */
  if (sleepGameArmed && !cannelleAsleep) {
    cannelleTurnCount++;
    if (sleepWarningDone && cannelleTurnCount === sleepAtTurn + 1) {
      startCannelleSleep();
      return;
    }
    if (!sleepWarningDone && cannelleTurnCount === sleepAtTurn) {
      sleepWarningDone = true;
      reactThenMove('neutre', "Je me sens un peu fatigué...");
      return;
    }
  }

  const cheatEligible = quest.challengeAccepted && !quest.eggDisabled && !quest.questResolved && !quest.revengeMode && !cheatTriggeredThisGame;
  const noSafeMove = threatDetected && !cannelleCanWin && !cannelleHasSafeMove();

  if (!cannelleCanWin && (noSafeMove || cannelleLastMoveImminent) && cheatEligible) {
    let cheatInfo = findRealCheatLine();
    if (!cheatInfo && quest.secondChanceCount >= WEAK_CHEAT_THRESHOLD) {
      cheatInfo = findWeakCheatLine();
    }
    if (cheatInfo) {
      playCheatThinking(() => executeCheat(cheatInfo));
      return;
    }
  }

  let exprKey;
  let forcedLine = null;
  if (cannelleCanWin) {
    exprKey = weightedPick([['malicieux', 6], ['sur_de_lui', 1]]);
  } else if (wasBlockingCannelleWin) {
    /* le joueur vient de contrer un vrai coup gagnant de Cannelle : il s'énerve */
    exprKey = 'enerve';
    forcedLine = pickFromPoolNoRepeat('blocked_enerve', BLOCKED_REACTION_LINES);
  } else if (threatDetected) {
    exprKey = weightedPick([['peur', 5], ['concentre', 2]]);
  } else {
    const filled = board.filter(v => v).length;
    const total = currentSize * currentSize;
    const lateGame = (filled / total) >= 0.55;
    exprKey = lateGame
      ? weightedPick([['concentre', 5], ['reflechit', 2]])
      : weightedPick([['reflechit', 5], ['joyeux', 1]]);
  }

  reactThenMove(exprKey, forcedLine);
}

function setCannelleAsleepUI(asleep) {
  const avatar = document.getElementById('cannelle-avatar');
  const hint = document.getElementById('morpion-wake-hint');
  if (avatar) avatar.classList.toggle('asleep', asleep);
  if (hint) hint.classList.toggle('visible', asleep);
}

function startCannelleSleep() {
  cannelleAsleep = true;
  setDodoAvatar();
  setCannelleAsleepUI(true);
  msgEl.textContent = "Cannelle s'est endormi...";
  const bubble = document.getElementById('cannelle-says');
  if (bubble) bubble.textContent = 'Zzz... zzz...';
}

/* silent = true : remise à zéro discrète (ex. au lancement d'une nouvelle partie),
   sans dialogue de réveil ni coup joué. */
function wakeCannelle(silent) {
  if (!cannelleAsleep) {
    setCannelleAsleepUI(false);
    return;
  }
  cannelleAsleep = false;
  setCannelleAsleepUI(false);
  if (silent) return;

  msgEl.textContent = 'Cannelle réfléchit...';
  reactThenMove('neutre', "Oh pardon, je me suis assoupi une seconde !");
}

document.getElementById('cannelle-avatar').addEventListener('click', () => {
  if (cannelleAsleep) wakeCannelle(false);
});

function cannelleMove() {
  if (gameOver) return;

  let move = findWinningMove(board, CANNELLE);
  if (move === null) {
    const blockMove = findWinningMove(board, JOUEUR);
    if (blockMove !== null && Math.random() < 0.8) {
      move = blockMove;
    }
  }
  if (move === null) move = bestFallbackMove();

  board[move] = CANNELLE;
  isPlayerTurn = true;
  renderBoard();

  const winner = checkWinner(board);
  if (winner) return endGame(winner);
  if (board.every(v => v)) return endGame(null);

  msgEl.textContent = 'À toi de jouer !';
}

function endGame(winner) {
  gameOver = true;

  if (winner === null) {
    msgEl.textContent = 'Égalité !';
    sayExpr('neutre');
    renderBoard();
    setTimeout(() => showMorpionResultBadge('draw', 'Égalité !'), 500);
    return;
  }

  const winInfo = checkWinnerLine(board);
  const line = winInfo ? winInfo.line : [];

  if (winner === JOUEUR) {
    msgEl.textContent = 'Tu as gagné !';
    const filled = board.filter(v => v).length;
    const total = currentSize * currentSize;
    const closeGame = (total - filled) <= 1;
    const exprKey = closeGame ? 'impressionne' : weightedPick([['triste', 3], ['enerve', 3]]);

    sayExpr(exprKey);
    renderBoard();
    launchConfetti();

    triggerWinLineEffect(line, () => {
      showMorpionResultBadge('win', 'Tu as gagné !');
      if (quest.revengeMode && !quest.questResolved) {
        setTimeout(() => showRewardChoiceModal(), 900);
      } else if (quest.challengeAccepted && !quest.eggDisabled && !quest.questResolved && !cheatTriggeredThisGame) {
        setTimeout(() => showSecondChancePrompt(), 900);
      }
    });
    return;
  }

  msgEl.textContent = 'Cannelle gagne !';
  const exprKey = weightedPick([['sur_de_lui', 3], ['rigole', 3]]);
  sayExpr(exprKey);
  renderBoard();
  launchStinkEffect();
  const wrap = document.getElementById('morpion-board-wrap');
  if (wrap) {
    wrap.classList.remove('result-shake');
    void wrap.offsetWidth;
    wrap.classList.add('result-shake');
  }

  triggerWinLineEffect(line, () => {
    showMorpionResultBadge('lose', 'Cannelle gagne !');
  });
}

function resetGame(announce = true) {
  board = Array(currentSize * currentSize).fill(null);
  isPlayerTurn = true;
  gameOver = false;
  cheatTriggeredThisGame = false;
  crepeCount = 0;
  clearInterval(cheatThinkingInterval);
  msgEl.textContent = 'À toi de jouer !';
  hideMorpionResultBadge();
  hideQuestButtons();
  hideFirstChallengeCard();
  removeCheatCells();
  removeWinLineOverlay();

  cannelleTurnCount = 0;
  sleepWarningDone = false;
  wakeCannelle(true); // sécurité : on ne démarre jamais une partie avec Cannelle endormi

  morpionGamesPlayed++;
  try { localStorage.setItem('morpionGamesPlayedCount', String(morpionGamesPlayed)); } catch (e) { /* ignoré */ }
  sleepGameArmed = (morpionGamesPlayed === 2);
  if (sleepGameArmed) {
    /* Le plateau fait 25 cases : Cannelle joue au maximum ~12 fois.
       On choisit un tour d'avertissement assez tôt pour ne jamais
       tomber trop près de la fin de partie. */
    const maxCannelleTurns = Math.floor((currentSize * currentSize) / 2);
    const earliest = 2;
    const latest = Math.max(earliest, maxCannelleTurns - 4);
    sleepAtTurn = earliest + Math.floor(Math.random() * (latest - earliest + 1));
  }

  renderBoard();

  if (!announce) return;

  if (!quest.firstGamePlayed) {
    quest.firstGamePlayed = true;
    saveQuest();
    showFirstChallengeCard(pickQuestLine('firstGame'), [
      ['Accepter le défi', '', onAcceptChallenge],
      ['Refuser', 'btn-outline', onRefuseChallenge]
    ]);
  } else if (quest.eggDisabled || quest.questResolved) {
    sayExpr('joyeux');
  } else if (quest.revengeMode) {
    sayQuestLine('joyeux', "Alors, cette revanche, on la fait ?");
  } else if (quest.challengeAccepted) {
    sayQuestLine('joyeux', pickQuestLine('retry'));
  } else {
    sayExpr('joyeux');
  }
}

document.getElementById('reset-btn').addEventListener('click', () => resetGame(true));

/* ---------- écran de démarrage ---------- */
document.getElementById('morpion-start-btn').addEventListener('click', () => {
  document.getElementById('morpion-start-screen').style.display = 'none';
  document.getElementById('morpion-game-area').classList.add('active');
  resetGame(true);
});

renderBoard(); // affichage initial silencieux du plateau, avant même le démarrage