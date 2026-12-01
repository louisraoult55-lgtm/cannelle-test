/* ============================================================
   NUGGETS BLAST — fichier 100% autonome.
   Ce script injecte lui-même tout son HTML et tout son CSS.
   index.html et style.css n'ont plus rien à voir avec ce jeu.
   ============================================================ */

/* ---------- INJECTION DU CSS ---------- */
const blastStyle = document.createElement('style');
blastStyle.textContent = `
.brand-nuggets {
  color: #FF9F1C;
  text-shadow: 0 0 6px rgba(255,159,28,0.9), 0 0 18px rgba(255,159,28,0.55);
}
.brand-blast {
  background: linear-gradient(90deg,#ff5c5c,#ffd24c,#4cd97b,#4fd8e0,#4c8dff,#b15cff,#ff5c5c);
  background-size: 300% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: neonShift 4s linear infinite;
  filter: drop-shadow(0 0 6px rgba(255,255,255,0.4));
}
@keyframes neonShift { to { background-position: 300% 0; } }

.game-card.theme-blast {
  background: radial-gradient(circle at 25% 15%, #22223a 0%, #0b0b12 65%);
  color: #EDEDF5;
}
.game-card.theme-blast .game-sub { color: #B8B8CC; }
.game-card.theme-blast .game-switch-btn { background: rgba(255,255,255,0.08); color: #cfcfe0; }
.game-card.theme-blast .game-switch-btn:hover { background: rgba(255,255,255,0.16); }
.game-card.theme-blast .game-switch-btn.active { background: #FF9F1C; color: #1a1108; }
.theme-blast .board-mat {
  background: linear-gradient(180deg,#1c1c2c,#100f18);
  box-shadow: inset 0 3px 10px rgba(0,0,0,0.7), 0 0 26px rgba(76,141,255,0.18);
}
.theme-blast .blast-hud { color: #EDEDF5; }
.theme-blast .blast-cell { background: rgba(255,255,255,0.05); }
.theme-blast .blast-score-box {
  background: linear-gradient(160deg, #2a2410, #171208);
  border-color: #FFD700;
  box-shadow: 0 0 0 1px rgba(255,215,0,0.25), 0 6px 18px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08);
}
.theme-blast .blast-best-box { color: #cfcfe0; }
.theme-blast .blast-challenge-badge { background: rgba(255,255,255,0.08); border-color: #FF9F1C; }
.theme-blast .blast-challenge-badge-text { color: #EDEDF5; }
.theme-blast .blast-challenge-badge-count { background: #FF9F1C; color: #1a1108; }
.theme-blast .blast-challenge-badge-count.done { background: #4CAF6D; color: white; }
.theme-blast .blast-challenge-gauge { background: rgba(255,255,255,0.12); }
.theme-blast .golden-slot-label { color: #FFD700; }
.theme-blast .pet-slot-label { color: #8fe3a0; }
.theme-blast .bone-slot-label { color: #FFD700; }
.theme-blast .blast-blocked-msg { color: #FFD24C; }
.theme-blast .blast-bone-hint-msg { color: #FFE39B; }

/* ---------- HUD DE SCORE (score total mis en valeur) ---------- */
.blast-hud {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  flex-wrap: wrap;
  margin-bottom: 22px;
}
.blast-score-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  background: linear-gradient(160deg, #FFF6DE, #FCE7B8);
  border: 2px solid #E8B84B;
  border-radius: 16px;
  padding: 10px 26px;
  box-shadow: 0 6px 16px rgba(139,90,43,0.22), inset 0 1px 0 rgba(255,255,255,0.6);
}
.blast-score-label {
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #B8791F;
}
.score-value {
  font-family: 'Playfair Display', serif;
  font-size: 2.1rem;
  font-weight: 700;
  line-height: 1.1;
  color: #8B5A2B;
  text-shadow: 0 2px 0 rgba(255,255,255,0.5);
  transition: color .2s;
}
.score-value.pulse { animation: scorePulse .55s ease; }
@keyframes scorePulse {
  0% { text-shadow: 0 2px 0 rgba(255,255,255,0.5); transform: scale(1); }
  35% { text-shadow: 0 0 10px #ff5c5c, 0 0 22px #ffd24c; color: #C97B3D; transform: scale(1.18); }
  100% { text-shadow: 0 2px 0 rgba(255,255,255,0.5); transform: scale(1); }
}
.blast-best-box {
  font-weight: 800;
  color: #6B5142;
  font-size: 0.9rem;
}

/* ---------- DÉFIS (empilables, avec jauge pour le 2e) ---------- */
.blast-challenges-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}
.blast-challenge-badge {
  display: none;
  align-items: center;
  gap: 12px;
  background: #F3E7D6;
  border: 2px solid #C97B3D;
  border-radius: 999px;
  padding: 8px 8px 8px 20px;
  margin: 0 auto;
  width: fit-content;
  max-width: 100%;
}
.blast-challenge-badge.visible { display: inline-flex; }
.blast-challenge-badge-text { font-weight: 700; font-size: 0.9rem; color: #6B4423; white-space: nowrap; }
.blast-challenge-badge-count {
  background: #C97B3D; color: white; font-weight: 800; font-size: 0.85rem;
  border-radius: 999px; padding: 4px 14px; flex-shrink: 0;
}
.blast-challenge-badge-count.done { background: #4CAF6D; }

.blast-challenge-gauge {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 96px;
  height: 26px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(139,90,43,0.18);
  flex-shrink: 0;
}
.blast-challenge-gauge-fill {
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 0%;
  background: linear-gradient(90deg, #E8B84B, #FFD700);
  transition: width .5s ease;
}
.blast-challenge-gauge.done .blast-challenge-gauge-fill {
  background: linear-gradient(90deg, #4CAF6D, #7BE39B);
}
.blast-challenge-gauge-text {
  position: relative;
  z-index: 2;
  font-weight: 800;
  font-size: 0.72rem;
  color: white;
  padding: 0 10px;
  white-space: nowrap;
  text-shadow: 0 1px 2px rgba(0,0,0,0.35);
}

.blast-blocked-msg, .blast-bone-hint-msg {
  display: none;
  font-weight: 800;
  font-size: 0.88rem;
  text-align: center;
  max-width: 420px;
  margin: 0 auto 16px;
}
.blast-blocked-msg { color: #C97B3D; }
.blast-bone-hint-msg { color: #B8860B; }
.blast-blocked-msg.visible, .blast-bone-hint-msg.visible { display: block; }

.blast-challenge-modal { padding: 36px; text-align: center; }

/* Popup où Cannelle "parle" : plus de rond ni de fond, juste la tête détourée */
.blast-challenge-photo {
  width: auto;
  height: 190px;
  margin: 0 auto 18px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.blast-challenge-photo.talking { animation: blastPhotoTalk .4s ease; }
@keyframes blastPhotoTalk {
  0%, 100% { transform: scale(1) rotate(0deg); }
  30% { transform: scale(1.06) rotate(-3deg); }
  60% { transform: scale(1.03) rotate(2deg); }
}
.blast-challenge-photo img {
  height: 100%;
  width: auto;
  object-fit: contain;
  filter: drop-shadow(0 6px 10px rgba(58,42,30,0.3));
}
.blast-challenge-photo .avatar-fallback svg { width: 65%; height: 65%; }

/* La photo exclusive finale reste dans un cadre rond, distinct, avec le vrai portrait */
.blast-challenge-photo.exclusive {
  width: 190px; height: 190px;
  border-radius: 50%;
  overflow: hidden;
  background: #EAD9BE;
  border: 4px solid #FFD700;
  box-shadow: 0 10px 26px rgba(0,0,0,0.35), 0 0 0 4px rgba(255,215,0,0.25);
}
.blast-challenge-photo.exclusive img { width: 100%; height: 100%; object-fit: cover; filter: none; }

.blast-challenge-message { font-weight: 700; color: #6B4423; font-size: 1rem; margin-bottom: 22px; min-height: 2.6em; }
.blast-challenge-buttons { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }

.kiss-heart {
  position: fixed; font-size: 1.8rem; z-index: 350; pointer-events: none;
  animation: kissFloat 1.2s ease-out forwards;
}
@keyframes kissFloat {
  0% { transform: translateY(0) scale(0.6); opacity: 0; }
  15% { opacity: 1; transform: translateY(-10px) scale(1.1); }
  100% { transform: translateY(-90px) scale(1); opacity: 0; }
}

/* ---------- NOTIFICATION D'OBJET LÉGENDAIRE ---------- */
.legendary-notif-modal {
  padding: 34px;
  text-align: center;
  background: linear-gradient(160deg, #FFFBF0, #FDF0CE);
  border: 3px solid #E8B84B;
  box-shadow: 0 16px 40px rgba(0,0,0,0.3), 0 0 0 6px rgba(255,215,0,0.15);
  animation: legendaryModalPop .4s cubic-bezier(0.2,0.9,0.3,1.2);
}
@keyframes legendaryModalPop {
  0% { transform: scale(0.7); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
.legendary-notif-icon {
  width: 104px; height: 104px;
  margin: 0 auto 14px;
  display: flex; align-items: center; justify-content: center;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255,215,0,0.22), transparent 72%);
}
.legendary-notif-eyebrow {
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #B8791F;
  margin-bottom: 6px;
}
.legendary-notif-title {
  font-size: 1.35rem;
  margin-bottom: 12px;
  color: #6B4423;
}
.legendary-notif-desc {
  font-weight: 600;
  color: #6B5142;
  font-size: 0.92rem;
  margin-bottom: 24px;
  line-height: 1.5;
}

/* ---------- CAPACITÉS SPÉCIALES (nugget dorée + pet destructeur + os doré) ---------- */
.specials-row {
  display: flex;
  gap: 26px;
  justify-content: center;
  align-items: flex-start;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.golden-slot-wrap, .pet-slot-wrap, .bone-slot-wrap {
  display: none;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.golden-slot-wrap.visible, .pet-slot-wrap.visible, .bone-slot-wrap.visible { display: flex; }
.golden-slot-label, .pet-slot-label, .bone-slot-label {
  font-size: 0.72rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;
  max-width: 110px; text-align: center; line-height: 1.2;
}
.golden-slot-label { color: #B8860B; }
.pet-slot-label { color: #4C8B5A; }
.bone-slot-label { color: #B8860B; }
.golden-slot, .pet-slot, .bone-slot {
  width: 74px; height: 74px; border-radius: 14px;
  display: flex; align-items: center; justify-content: center; cursor: pointer;
}
.golden-slot {
  background: radial-gradient(circle, rgba(255,215,0,0.18), transparent 72%);
  cursor: grab;
}
.bone-slot {
  background: radial-gradient(circle, rgba(232,184,75,0.18), transparent 72%);
  cursor: grab;
}
.pet-slot {
  background: radial-gradient(circle, rgba(120,200,120,0.22), transparent 72%);
  transition: box-shadow .2s ease;
}
.pet-slot:hover, .bone-slot:hover, .golden-slot:hover { filter: brightness(1.12); }
.pet-slot:active, .bone-slot:active, .golden-slot:active { transform: scale(0.93); }
.pet-slot.pet-urgent {
  animation: petUrgentPulse 0.9s ease-in-out infinite;
}
@keyframes petUrgentPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(120,200,120,0.55); }
  50% { box-shadow: 0 0 0 14px rgba(120,200,120,0); }
}
.golden-nugget-img { animation: goldenGlow 1.6s ease-in-out infinite; }
@keyframes goldenGlow {
  0%, 100% { filter: saturate(1.6) brightness(1.15) drop-shadow(0 0 6px rgba(255,215,0,0.85)); }
  50% { filter: saturate(1.9) brightness(1.35) drop-shadow(0 0 16px rgba(255,215,0,1)); }
}
.pet-icon { width: 68%; height: 68%; display: block; animation: petFloat 1.8s ease-in-out infinite; object-fit: contain; }
.pet-slot.pet-urgent .pet-icon { animation: petFloat 0.7s ease-in-out infinite; }
@keyframes petFloat {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-4px) scale(1.06); }
}
.bone-icon { width: 70%; height: 70%; display: block; animation: boneGlow 1.6s ease-in-out infinite; object-fit: contain; }
@keyframes boneGlow {
  0%, 100% { filter: saturate(1.3) brightness(1.05) drop-shadow(0 0 5px rgba(232,184,75,0.7)); }
  50% { filter: saturate(1.6) brightness(1.25) drop-shadow(0 0 14px rgba(232,184,75,0.95)); }
}
.blast-cell.golden-cell { box-shadow: 0 0 12px 3px rgba(255,215,0,0.55); }
.blast-cell.bone-cell { box-shadow: 0 0 12px 3px rgba(232,184,75,0.5); cursor: grab; }
.blast-cell.bone-cell.bone-urgent {
  animation: boneUrgentPulse 0.9s ease-in-out infinite;
}
@keyframes boneUrgentPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(232,184,75,0.6); }
  50% { box-shadow: 0 0 0 12px rgba(232,184,75,0); }
}
.golden-survive { animation: goldenSurvivePulse 0.5s ease; }
@keyframes goldenSurvivePulse {
  0% { transform: scale(1); }
  40% { transform: scale(1.25); }
  100% { transform: scale(1); }
}

#blast-board { display: grid; gap: 4px; justify-content: center; margin: 0; }
.blast-cell {
  width: 46px; height: 46px; border-radius: 8px;
  background: rgba(139,90,43,0.08);
  display: flex; align-items: center; justify-content: center; position: relative;
}
.blast-cell svg, .blast-cell img { width: 78%; height: 78%; display: block; filter: drop-shadow(0 2px 3px rgba(0,0,0,0.35)); }
.blast-cell.filled { box-shadow: inset 0 3px 5px rgba(255,255,255,0.55), inset 0 -4px 8px rgba(0,0,0,0.35); }
.blast-cell.preview-valid { outline: 3px solid rgba(139,197,120,0.85); outline-offset: -3px; }
.blast-cell.preview-invalid { outline: 3px solid rgba(230,90,90,0.85); outline-offset: -3px; }
.blast-cell.breaking { animation: cellShatter .42s ease forwards; z-index: 3; }
@keyframes cellShatter {
  0%   { transform: scale(1) rotate(0deg); filter: brightness(1); }
  25%  { transform: scale(1.3) rotate(-4deg); filter: brightness(2.2); box-shadow: 0 0 16px 4px currentColor; }
  55%  { transform: scale(1.16) rotate(7deg); filter: brightness(2.7); box-shadow: 0 0 24px 7px currentColor; }
  100% { transform: scale(0.05) rotate(-16deg); filter: brightness(3.3); opacity: 0; }
}

/* ---------- désintégration comique (pet destructeur) ---------- */
.blast-cell.poofing { animation: cellPoof .5s ease forwards; z-index: 4; }
@keyframes cellPoof {
  0%   { transform: scale(1) rotate(0deg); filter: brightness(1) saturate(1); opacity: 1; }
  30%  { transform: scale(1.25) rotate(-10deg); filter: brightness(1.5) saturate(0.5) hue-rotate(60deg); opacity: 1; }
  65%  { transform: scale(0.85) translateY(-10px) rotate(14deg); filter: brightness(1.3) saturate(0.4) hue-rotate(70deg); opacity: 0.55; }
  100% { transform: scale(0.15) translateY(-32px) rotate(-22deg); opacity: 0; }
}
.fart-cloud {
  position: fixed;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(140,196,120,0.55), rgba(120,150,90,0));
  z-index: 340;
  pointer-events: none;
  animation: fartCloudRise 1.15s ease-out forwards;
}
@keyframes fartCloudRise {
  0% { transform: translateY(0) scale(0.5); opacity: 0.85; }
  100% { transform: translateY(-95px) scale(2.1); opacity: 0; }
}
.board-mat.fart-shake { animation: fartBoardShake .55s ease; }
@keyframes fartBoardShake {
  0%, 100% { transform: translate(0,0) rotate(0deg); }
  15% { transform: translate(-6px,2px) rotate(-1deg); }
  30% { transform: translate(6px,-2px) rotate(1deg); }
  45% { transform: translate(-5px,3px) rotate(-0.6deg); }
  60% { transform: translate(5px,-3px) rotate(0.6deg); }
  75% { transform: translate(-3px,1px) rotate(-0.3deg); }
  90% { transform: translate(3px,-1px) rotate(0.3deg); }
}
.pet-blast-popup {
  position: fixed;
  transform: translate(-50%, -50%);
  font-family: 'Playfair Display', serif;
  font-weight: 800;
  font-size: 1.5rem;
  color: #4C8B5A;
  text-shadow: 0 0 10px rgba(120,200,120,0.7), 0 2px 0 rgba(58,42,30,0.3);
  z-index: 356;
  pointer-events: none;
  text-align: center;
  animation: petPopupFloat 1.6s ease forwards;
}
@keyframes petPopupFloat {
  0% { opacity: 0; transform: translate(-50%,-40%) scale(0.7); }
  20% { opacity: 1; transform: translate(-50%,-50%) scale(1.1); }
  80% { opacity: 1; }
  100% { opacity: 0; transform: translate(-50%,-70%) scale(1); }
}

/* onde de choc à l'éclatement de chaque case */
.shockwave-ring {
  position: fixed;
  width: 6px; height: 6px;
  border-radius: 50%;
  border: 3px solid var(--ring-color, #fff);
  transform: translate(-50%, -50%);
  z-index: 340;
  pointer-events: none;
  animation: shockwaveExpand .5s ease-out forwards;
}
@keyframes shockwaveExpand {
  0% { width: 6px; height: 6px; opacity: 0.9; }
  100% { width: 72px; height: 72px; opacity: 0; }
}

/* tremblement léger du plateau sur combo ou bonus doré */
.board-mat.combo-shake { animation: boardShake .4s ease; }
@keyframes boardShake {
  0%, 100% { transform: translateX(0) rotate(0deg); }
  20% { transform: translateX(-4px) rotate(-0.3deg); }
  40% { transform: translateX(4px) rotate(0.3deg); }
  60% { transform: translateX(-3px) rotate(0deg); }
  80% { transform: translateX(3px) rotate(0deg); }
}

/* étincelles dorées quand une capacité spéciale contribue à la casse */
.gold-sparkle {
  position: fixed; width: 6px; height: 6px; border-radius: 50%;
  background: #FFD700;
  box-shadow: 0 0 8px 2px rgba(255,215,0,0.9);
  z-index: 345; pointer-events: none;
  animation: goldSparkleFloat .85s ease-out forwards;
}
@keyframes goldSparkleFloat {
  0% { transform: translateY(0) scale(0.4); opacity: 0; }
  20% { opacity: 1; transform: translateY(-6px) scale(1); }
  100% { transform: translateY(-48px) scale(0.6); opacity: 0; }
}

/* popup "+points" quand une ligne casse : bien visible, reste plus longtemps */
.score-popup {
  position: fixed;
  font-family: 'Playfair Display', serif;
  font-weight: 800;
  font-size: 2.8rem;
  z-index: 350; pointer-events: none;
  color: #fff;
  -webkit-text-stroke: 2px #8B5A2B;
  text-shadow:
    0 0 14px rgba(255,210,76,0.95),
    0 0 30px rgba(255,92,92,0.65),
    0 4px 0 rgba(58,42,30,0.45);
  animation: scorePopupRise 1.7s ease forwards;
}
@keyframes scorePopupRise {
  0% { transform: translate(-50%,0) scale(0.6); opacity: 0; }
  12% { opacity: 1; transform: translate(-50%,-10px) scale(1.3); }
  25% { transform: translate(-50%,-16px) scale(1.15); }
  65% { opacity: 1; transform: translate(-50%,-30px) scale(1.1); }
  100% { transform: translate(-50%,-95px) scale(1); opacity: 0; }
}

/* le "+points" qui s'envole vers le score total */
.score-fly {
  position: fixed;
  font-family: 'Playfair Display', serif;
  font-weight: 800;
  font-size: 1.5rem;
  color: #FFD24C;
  text-shadow: 0 0 8px rgba(255,210,76,0.8), 0 2px 0 rgba(58,42,30,0.4);
  z-index: 355;
  pointer-events: none;
  transform: translate(-50%, -50%) scale(1);
  opacity: 1;
  transition: left .6s cubic-bezier(0.3,0.6,0.35,1), top .6s cubic-bezier(0.3,0.6,0.35,1), transform .6s ease, opacity .6s ease;
}

/* bandeau multiplicateur ×N : gros, ailleurs que le score popup */
.multiplier-popup {
  position: fixed;
  transform: translate(-50%, -50%);
  font-family: 'Playfair Display', serif;
  font-weight: 800;
  font-size: 3rem;
  white-space: nowrap;
  background: linear-gradient(90deg, #FFE39B, #FFD700, #FF9F1C, #FFD700, #FFE39B);
  background-size: 250% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 14px rgba(255,215,0,0.85));
  z-index: 356;
  pointer-events: none;
  animation: multiplierPop 1.3s ease forwards;
}
@keyframes multiplierPop {
  0% { transform: translate(-50%,-50%) scale(0.3) rotate(-8deg); opacity: 0; background-position: 0% 0; }
  25% { opacity: 1; transform: translate(-50%,-50%) scale(1.35) rotate(4deg); }
  45% { transform: translate(-50%,-50%) scale(1.1) rotate(-2deg); }
  80% { opacity: 1; transform: translate(-50%,-50%) scale(1.15) rotate(0deg); background-position: 100% 0; }
  100% { transform: translate(-50%,-70%) scale(0.95) rotate(0deg); opacity: 0; }
}

.shard {
  position: fixed;
  border-radius: 2px;
  z-index: 350; pointer-events: none;
  animation: shardFly .6s cubic-bezier(0.25,0.7,0.4,1) forwards;
}
@keyframes shardFly {
  0% { transform: translate(0,0) rotate(0deg) scale(1); opacity: 1; }
  100% { transform: translate(var(--dx), var(--dy)) rotate(var(--rot)) scale(0.3); opacity: 0; }
}

.piece-tray { display: flex; justify-content: center; gap: 18px; margin: 20px 0; min-height: 100px; }
.piece-slot { width: 100px; height: 100px; position: relative; cursor: grab; }
.piece-slot.empty-slot { visibility: hidden; }
.piece-slot.dragging-source { opacity: 0.15; }
.mini-cell { position: absolute; }
.mini-cell svg { width: 100%; height: 100%; display: block; }
.piece-drag-ghost { position: fixed; top: 0; left: 0; pointer-events: none; z-index: 400; }
`;
document.head.appendChild(blastStyle);

/* ---------- INJECTION DU HTML (panneau du jeu) ---------- */
const blastPanel = document.createElement('div');
blastPanel.className = 'game-panel';
blastPanel.id = 'panel-blast';
blastPanel.innerHTML = `
  <h1><span class="icon-inline" id="blast-title-icon"></span> <span class="brand-nuggets">Nuggets</span> <span class="brand-blast">Blast</span></h1>
  <p class="game-sub">Place les nuggets pour compléter des lignes ou colonnes entières avant que le plateau déborde.</p>

  <div class="blast-hud">
    <div class="blast-score-box">
      <span class="blast-score-label">Score</span>
      <span id="blast-score" class="score-value">0</span>
    </div>
    <div class="blast-best-box">Meilleur : <span id="blast-best">0</span></div>
  </div>

  <div class="blast-challenges-wrap" id="blast-challenges-wrap">
    <div class="blast-challenge-badge" id="blast-challenge-badge">
      <span class="blast-challenge-badge-text">Vide complètement le plateau</span>
      <span class="blast-challenge-badge-count" id="blast-challenge-count">0/1</span>
    </div>

    <div class="blast-challenge-badge" id="blast-challenge2-badge">
      <span class="blast-challenge-badge-text">Atteins 1000 points</span>
      <span class="blast-challenge-gauge" id="blast-challenge2-gauge">
        <span class="blast-challenge-gauge-fill" id="blast-challenge2-fill"></span>
        <span class="blast-challenge-gauge-text" id="blast-challenge2-text">0/1000</span>
      </span>
    </div>
  </div>

  <p class="blast-blocked-msg" id="blast-blocked-msg">Plus aucun coup possible ! Utilise ton Pet destructeur de Cannelle pour t'en sortir.</p>
  <p class="blast-bone-hint-msg" id="blast-bone-hint-msg">Aucun coup direct possible, mais tu peux déplacer ton Os doré pour libérer de la place !</p>

  <div class="board-mat">
    <div id="blast-board"></div>
  </div>

  <div class="specials-row" id="specials-row">
    <div class="golden-slot-wrap" id="golden-slot-wrap">
      <div class="golden-slot-label">Nugget en or</div>
      <div class="golden-slot" id="golden-slot"></div>
    </div>
    <div class="pet-slot-wrap" id="pet-slot-wrap">
      <div class="pet-slot-label">Pet destructeur de Cannelle</div>
      <div class="pet-slot" id="pet-slot"></div>
    </div>
    <div class="bone-slot-wrap" id="bone-slot-wrap">
      <div class="bone-slot-label">Os doré</div>
      <div class="bone-slot" id="bone-slot"></div>
    </div>
  </div>

  <div class="piece-tray" id="piece-tray"></div>

  <button class="btn-primary" id="blast-reset-btn">Nouvelle partie</button>
`;
document.querySelector('.game-card').appendChild(blastPanel);

/* ---------- INJECTION DU HTML (popups) ---------- */
document.body.insertAdjacentHTML('beforeend', `
  <div class="overlay" id="blastChallengeOverlay">
    <div class="modal blast-challenge-modal">
      <div class="blast-challenge-photo">
        <img id="blast-challenge-photo-img" src="images/cannelle-blast.webp" alt="Cannelle">
      </div>
      <p class="blast-challenge-message" id="blast-challenge-message"></p>
      <div class="blast-challenge-buttons" id="blast-challenge-buttons">
        <button class="btn-primary" id="blast-challenge-accept">Oui, je relève le défi !</button>
        <button class="btn-outline" id="blast-challenge-kiss">Faire un bisou à Cannelle</button>
      </div>
      <button class="btn-primary blast-challenge-continue" id="blast-challenge-continue" style="display:none;">Continuer</button>
    </div>
  </div>

  <div class="overlay" id="blastRewardOverlay">
    <div class="modal blast-challenge-modal">
      <div class="blast-challenge-photo">
        <img id="blast-reward-photo-img" src="images/cannelle-blast.webp" alt="Cannelle">
      </div>
      <p class="blast-challenge-message" id="blast-reward-message"></p>
      <button class="btn-primary" id="blast-reward-continue">Voir ma récompense</button>
    </div>
  </div>

  <div class="overlay" id="blastChallenge2Overlay">
    <div class="modal blast-challenge-modal">
      <div class="blast-challenge-photo">
        <img id="blast-challenge2-photo-img" src="images/cannelle-blast.webp" alt="Cannelle">
      </div>
      <p class="blast-challenge-message" id="blast-challenge2-message"></p>
      <div class="blast-challenge-buttons" id="blast-challenge2-buttons">
        <button class="btn-primary" id="blast-challenge2-accept">Je relève le défi !</button>
        <button class="btn-outline" id="blast-challenge2-kiss">Faire un bisou à Cannelle</button>
      </div>
      <button class="btn-primary blast-challenge-continue" id="blast-challenge2-continue" style="display:none;">Continuer</button>
    </div>
  </div>

  <div class="overlay" id="blastReward2Overlay">
    <div class="modal blast-challenge-modal">
      <div class="blast-challenge-photo">
        <img id="blast-reward2-photo-img" src="images/cannelle-blast.webp" alt="Cannelle">
      </div>
      <p class="blast-challenge-message" id="blast-reward2-message"></p>
      <button class="btn-primary" id="blast-reward2-continue">Voir ma récompense</button>
    </div>
  </div>

  <div class="overlay" id="blastChallenge3Overlay">
    <div class="modal blast-challenge-modal">
      <div class="blast-challenge-photo">
        <img id="blast-challenge3-photo-img" src="images/cannelle-blast.webp" alt="Cannelle">
      </div>
      <p class="blast-challenge-message" id="blast-challenge3-message"></p>
      <div class="blast-challenge-buttons" id="blast-challenge3-buttons">
        <button class="btn-primary" id="blast-challenge3-accept">Je relève le défi !</button>
        <button class="btn-outline" id="blast-challenge3-kiss">Faire un bisou à Cannelle</button>
      </div>
      <button class="btn-primary blast-challenge-continue" id="blast-challenge3-continue" style="display:none;">Continuer</button>
    </div>
  </div>

  <div class="overlay" id="blastChallenge3EatenOverlay">
    <div class="modal blast-challenge-modal">
      <div class="blast-challenge-photo">
        <img id="blast-challenge3-eaten-photo-img" src="images/cannelle-blast.webp" alt="Cannelle">
      </div>
      <p class="blast-challenge-message" id="blast-challenge3-eaten-message"></p>
      <button class="btn-primary" id="blast-challenge3-eaten-continue">D'accord...</button>
    </div>
  </div>

  <div class="overlay" id="blastBoneOverlay">
    <div class="modal blast-challenge-modal">
      <div class="blast-challenge-photo">
        <img id="blast-bone-photo-img" src="images/cannelle-blast.webp" alt="Cannelle">
      </div>
      <p class="blast-challenge-message" id="blast-bone-message"></p>
      <button class="btn-primary" id="blast-bone-continue">Voir ma récompense</button>
    </div>
  </div>

  <div class="overlay" id="blastReward3Overlay">
    <div class="modal blast-challenge-modal">
      <div class="blast-challenge-photo exclusive">
        <img id="blast-reward3-photo-img" src="images/cannelle-exclusive.jpg" alt="Cannelle">
      </div>
      <p class="blast-challenge-message">Bravo, 10 000 points, tu as officiellement gagné le droit à une photo exclusive de moi. La voici, prends-en bien soin !</p>
      <button class="btn-primary" id="blast-reward3-continue">Merci Cannelle !</button>
    </div>
  </div>

  <div class="overlay" id="legendaryNotifOverlay">
    <div class="modal legendary-notif-modal">
      <div class="legendary-notif-icon" id="legendary-notif-icon"></div>
      <p class="legendary-notif-eyebrow">Objet légendaire débloqué</p>
      <h2 class="legendary-notif-title" id="legendary-notif-title"></h2>
      <p class="legendary-notif-desc" id="legendary-notif-desc"></p>
      <button class="btn-primary" id="legendary-notif-obtain">Obtenir</button>
    </div>
  </div>
`);

/* ---------- ICÔNE DE TITRE ---------- */
document.getElementById('blast-title-icon').innerHTML = NUGGET_SVG;

/* ---------- ICÔNE DU PET (secours si l'image n'est pas trouvée) ---------- */
const PET_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="32" cy="62" rx="22" ry="16" fill="#9FD9A0"/>
  <ellipse cx="55" cy="50" rx="27" ry="21" fill="#8ACB8C"/>
  <ellipse cx="72" cy="62" rx="18" ry="14" fill="#9FD9A0"/>
  <ellipse cx="48" cy="70" rx="32" ry="16" fill="#8ACB8C"/>
  <circle cx="28" cy="42" r="3" fill="#6FA872" opacity="0.65"/>
  <circle cx="64" cy="34" r="2.5" fill="#6FA872" opacity="0.65"/>
  <circle cx="80" cy="46" r="2" fill="#6FA872" opacity="0.55"/>
</svg>`;

/* ---------- ICÔNE DE L'OS DORÉ (secours si l'image n'est pas trouvée) ---------- */
const BONE_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;">
  <path d="M25,40 Q10,40 10,55 Q10,70 25,70 Q30,80 42,75 L58,75 Q70,80 75,70 Q90,70 90,55 Q90,40 75,40 Q70,30 58,35 L42,35 Q30,30 25,40 Z" fill="#E8B84B" stroke="#8B5A2B" stroke-width="4"/>
  <circle cx="22" cy="48" r="4" fill="#FFE9B0" opacity="0.7"/>
  <circle cx="78" cy="48" r="4" fill="#FFE9B0" opacity="0.7"/>
</svg>`;

/* ---------- COMMENTAIRES DE CANNELLE (nugget blast, selon le score) ---------- */
const blastLowComments = [
  "Pas mal pour un début, mais mon frère du voisin ferait mieux en dormant.",
  "Score honnête, mais je garde mon titre de champion des nuggets empilés.",
  "Tu progresses, encore quelques parties et tu seras presque à mon niveau.",
  "Pas terrible, mais avec des crêpes en récompense, tout s'arrange.",
  "Score modeste, digne d'un début de mandat présidentiel difficile.",
  "Pas grave, on ira courir pour se changer les idées après ça.",
  "Tu peux mieux faire, mais je t'aime quand même très fort, Kira.",
  "Score correct, mais loin de mes standards de chihuahua stratège.",
  "Bon début, mais range encore les nuggets un peu mieux la prochaine fois.",
  "Pas mal, mais mon ego de 6kg attendait un peu plus."
];

const blastMidComments = [
  "Joli score ! Presque digne d'un ancien président des États-Unis.",
  "Bien joué, tu ranges les nuggets presque aussi bien que moi.",
  "Score solide, ça mérite une pause crêpes.",
  "Pas mal du tout, mon frère du voisin va être impressionné.",
  "Bon score, je commence à respecter ta stratégie.",
  "Bien joué, on va fêter ça avec une bonne balade en courant.",
  "Score honorable, digne d'une partenaire de jeu de ma trempe.",
  "Pas mal, Kira, tu deviens presque une vraie rivale.",
  "Bon score, mais garde en tête que je reste le roi du canapé.",
  "Solide performance, je t'accorde un câlin de félicitations."
];

const blastHighComments = [
  "Score énorme ! Digne d'un ancien président des États-Unis en pleine gloire.",
  "Incroyable ! Je vais devoir m'entraîner plus dur pour te suivre.",
  "Score légendaire, presque aussi impressionnant que ma vitesse de course.",
  "Bravo Kira, ce score mérite des crêpes ET des nuggets en récompense.",
  "Score monumental, mon frère du voisin n'y croira jamais.",
  "Tu es officiellement plus stratège que moi, et ça, c'est rare à admettre.",
  "Score exceptionnel, digne d'une légende du rangement de nuggets.",
  "Bravo, ce score mérite une sieste de célébration sous la couette.",
  "Impressionnant ! Je vais devoir revoir mes stratégies présidentielles.",
  "Score magistral, je t'accorde le titre honorifique de co-reine du canapé."
];

const petComments = [
  "Un pet libérateur, et tout le plateau a disparu !",
  "Désolé Kira, mais ça valait le coup pour continuer.",
  "Un vrai pet présidentiel, digne d'un ancien président des États-Unis.",
  "Voilà ce qui arrive quand je mange trop de nuggets.",
  "Un pet stratégique, la meilleure arme d'un chihuahua de 6kg.",
  "Attention à l'odeur, mais bravo, le plateau est nettoyé.",
  "Même mon frère du voisin n'aurait pas fait mieux.",
  "Un peu de gaz, beaucoup de stratégie."
];

const petSaveComments = [
  "Ouf, sauvée par le gaz ! Littéralement.",
  "Une seconde chance qui sent... la victoire.",
  "Rien de tel qu'un bon pet pour repartir de zéro.",
  "Sauvetage olfactif réussi, la partie continue !",
  "Tu l'as échappé belle, et moi aussi côté odeur.",
  "Une seconde vie, grâce à mes talents de chihuahua gazeux."
];

/* ---------- SONS (synthétisés, aucun fichier à charger) ---------- */
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function playTone(freq, duration, type, gainVal, delay) {
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    const start = ctx.currentTime + (delay || 0);
    gain.gain.setValueAtTime(gainVal || 0.15, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (duration || 0.15));
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + (duration || 0.15) + 0.02);
  } catch (e) { /* audio non disponible, on ignore silencieusement */ }
}
function playPlaceSound() {
  playTone(300, 0.07, 'square', 0.06, 0);
}
function playClearSound(comboCount) {
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  const n = Math.min(comboCount, notes.length);
  for (let i = 0; i < n; i++) {
    playTone(notes[i], 0.22, 'triangle', 0.12, i * 0.07);
  }
}
function playGoldenBonusSound(multiplier) {
  const pitchBoost = Math.min(multiplier, 10) * 0.06;
  playTone(1046.5 * (1 + pitchBoost), 0.14, 'sine', 0.1, 0);
  playTone(1568 * (1 + pitchBoost), 0.24, 'sine', 0.1, 0.09);
}
function playFartSound() {
  playTone(160, 0.18, 'sawtooth', 0.12, 0);
  playTone(110, 0.22, 'sawtooth', 0.11, 0.12);
  playTone(80, 0.28, 'square', 0.10, 0.26);
}
function playGameOverSound() {
  playTone(220, 0.3, 'sawtooth', 0.09, 0);
  playTone(160, 0.4, 'sawtooth', 0.08, 0.15);
}
function playBlipSound() {
  const pitch = 620 + Math.random() * 260;
  playTone(pitch, 0.045, 'triangle', 0.05, 0);
}

/* ---------- BULLE DE COMMENTAIRES (propre à Nuggets Blast) ---------- */
let blastLastComment = '';
function pickBlastComment(pool) {
  let pick;
  do {
    pick = pool[Math.floor(Math.random() * pool.length)];
  } while (pick === blastLastComment && pool.length > 1);
  blastLastComment = pick;
  return pick;
}

function pickFromPool(pool, lastRef) {
  let pick;
  do {
    pick = pool[Math.floor(Math.random() * pool.length)];
  } while (pick === lastRef.value && pool.length > 1);
  lastRef.value = pick;
  return pick;
}
const petLastRef = { value: '' };
const petSaveLastRef = { value: '' };

/* ---------- ANIMATION DE CANNELLE DANS LES POPUPS DE DÉFIS (façon Animal Crossing) ----------
   Le texte se tape lettre par lettre, un petit bruitage joue, et la photo de la
   popup bascule entre la bouche fermée (cannelle-blast.webp) et la bouche ouverte
   (cannelle-face-open.webp) pendant que ça parle. Les deux images sont détourées
   sur fond transparent, sans cercle ni fond derrière. */
let blastOpenMouthOk = true;
let blastModalTypeTimeout = null;
let blastModalMouthTimer = null;

function wireMouthImageFallback(img) {
  img.addEventListener('error', () => {
    if (img.src.includes('cannelle-face-open')) {
      blastOpenMouthOk = false;
      img.src = 'images/cannelle-blast.webp';
    } else {
      const span = document.createElement('span');
      span.className = 'avatar-fallback';
      span.innerHTML = DOG_SILHOUETTE_SVG;
      img.replaceWith(span);
    }
  });
}

function setModalMouth(imgId, open) {
  const img = document.getElementById(imgId);
  if (!img) return;
  img.src = (open && blastOpenMouthOk) ? 'images/cannelle-face-open.webp' : 'images/cannelle-blast.webp';
}

function typeModalMessage(imgId, msgElId, text) {
  const el = document.getElementById(msgElId);
  if (!el) return;
  clearTimeout(blastModalTypeTimeout);
  clearInterval(blastModalMouthTimer);
  el.textContent = '';
  setModalMouth(imgId, false);

  const photoEl = document.getElementById(imgId)?.closest('.blast-challenge-photo');
  if (photoEl) {
    photoEl.classList.remove('talking');
    void photoEl.offsetWidth;
    photoEl.classList.add('talking');
  }

  let i = 0;
  let mouthOpen = false;
  blastModalMouthTimer = setInterval(() => {
    mouthOpen = !mouthOpen;
    setModalMouth(imgId, mouthOpen);
  }, 140);

  function step() {
    if (i <= text.length) {
      el.textContent = text.slice(0, i);
      if (i > 0 && i % 2 === 0) playBlipSound();
      i++;
      blastModalTypeTimeout = setTimeout(step, 16);
    } else {
      clearInterval(blastModalMouthTimer);
      setModalMouth(imgId, false);
    }
  }
  step();
}

/* ---------- VISUEL DU NUGGET (vraie image, teintée selon la couleur du bloc) ---------- */
function coloredNuggetSVG(color) {
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <path d="M20,55 Q10,30 35,20 Q55,5 75,20 Q95,30 85,55 Q95,75 70,85 Q45,98 25,80 Q5,75 20,55 Z" fill="${color}" stroke="rgba(0,0,0,0.35)" stroke-width="4"/>
    <circle cx="35" cy="40" r="3" fill="rgba(0,0,0,0.22)"/>
    <circle cx="55" cy="30" r="2.5" fill="rgba(0,0,0,0.22)"/>
    <circle cx="65" cy="55" r="3" fill="rgba(0,0,0,0.22)"/>
    <circle cx="40" cy="65" r="2" fill="rgba(0,0,0,0.22)"/>
    <circle cx="60" cy="70" r="2.5" fill="rgba(0,0,0,0.22)"/>
  </svg>`;
}

function appendNuggetVisual(container, hue, color, sizePercent) {
  const size = sizePercent || 100;
  const img = document.createElement('img');
  img.src = 'images/nugget.webp';
  img.alt = '';
  img.style.width = size + '%';
  img.style.height = size + '%';
  img.style.objectFit = 'contain';
  img.style.filter = `hue-rotate(${hue}deg) saturate(1.4) brightness(1.05) drop-shadow(0 2px 3px rgba(0,0,0,0.3))`;
  img.style.pointerEvents = 'none';
  img.style.display = 'block';
  img.addEventListener('error', () => {
    const span = document.createElement('span');
    span.style.width = size + '%';
    span.style.height = size + '%';
    span.style.display = 'block';
    span.innerHTML = coloredNuggetSVG(color);
    img.replaceWith(span);
  }, { once: true });
  container.appendChild(img);
}

function appendGoldenNuggetVisual(container, sizePercent) {
  const size = sizePercent || 100;
  const img = document.createElement('img');
  img.src = 'images/nugget.webp';
  img.alt = '';
  img.className = 'golden-nugget-img';
  img.style.width = size + '%';
  img.style.height = size + '%';
  img.style.objectFit = 'contain';
  img.style.pointerEvents = 'none';
  img.style.display = 'block';
  img.addEventListener('error', () => {
    const span = document.createElement('span');
    span.className = 'golden-nugget-img';
    span.style.width = size + '%';
    span.style.height = size + '%';
    span.style.display = 'block';
    span.innerHTML = coloredNuggetSVG('#FFD700');
    img.replaceWith(span);
  }, { once: true });
  container.appendChild(img);
}

/* ---------- VISUEL DU PET (vraie image, secours en SVG) ---------- */
function appendPetVisual(container, sizePercent, extraClass) {
  const size = sizePercent || 100;
  const img = document.createElement('img');
  img.src = 'images/pet-cloud.webp';
  img.alt = '';
  if (extraClass) img.className = extraClass;
  img.style.width = size + '%';
  img.style.height = size + '%';
  img.style.objectFit = 'contain';
  img.style.pointerEvents = 'none';
  img.style.display = 'block';
  img.addEventListener('error', () => {
    const span = document.createElement('span');
    if (extraClass) span.className = extraClass;
    span.style.width = size + '%';
    span.style.height = size + '%';
    span.style.display = 'block';
    span.innerHTML = PET_SVG;
    img.replaceWith(span);
  }, { once: true });
  container.appendChild(img);
}

/* ---------- VISUEL DE L'OS DORÉ (vraie image, secours en SVG) ---------- */
function appendBoneVisual(container, sizePercent, extraClass) {
  const size = sizePercent || 100;
  const img = document.createElement('img');
  img.src = 'images/bone-gold.webp';
  img.alt = '';
  if (extraClass) img.className = extraClass;
  img.style.width = size + '%';
  img.style.height = size + '%';
  img.style.objectFit = 'contain';
  img.style.pointerEvents = 'none';
  img.style.display = 'block';
  img.addEventListener('error', () => {
    const span = document.createElement('span');
    if (extraClass) span.className = extraClass;
    span.style.width = size + '%';
    span.style.height = size + '%';
    span.style.display = 'block';
    span.innerHTML = BONE_SVG;
    img.replaceWith(span);
  }, { once: true });
  container.appendChild(img);
}

/* ---------- NOTIFICATION D'OBJET LÉGENDAIRE (générique, réutilisée par les 3 objets) ---------- */
let pendingLegendaryGrant = null;

function showLegendaryNotification(fillIconFn, title, desc, grantFn) {
  const iconEl = document.getElementById('legendary-notif-icon');
  iconEl.innerHTML = '';
  fillIconFn(iconEl);
  document.getElementById('legendary-notif-title').textContent = title;
  document.getElementById('legendary-notif-desc').textContent = desc;
  pendingLegendaryGrant = grantFn;
  document.getElementById('legendaryNotifOverlay').classList.add('active');
  playTone(1046.5, 0.12, 'sine', 0.09, 0);
  playTone(1568, 0.2, 'sine', 0.09, 0.08);
}

document.getElementById('legendary-notif-obtain').addEventListener('click', () => {
  document.getElementById('legendaryNotifOverlay').classList.remove('active');
  if (pendingLegendaryGrant) {
    pendingLegendaryGrant();
    pendingLegendaryGrant = null;
  }
});

/* ---------- NUGGETS BLAST ---------- */
const BLAST_SIZE = 7;
const BLAST_CELL_PX = 46;
const BLAST_GAP_PX = 4;
const BLOCK_COLORS = ['#FF5C5C', '#4CD97B', '#4FD8E0', '#4C8DFF', '#B15CFF', '#FFD24C', '#FF9F4C'];
const BLOCK_HUE_ROTATIONS = [-35, 111, 151, 180, 232, 10, -5];
const CHALLENGE_TRIGGER_TURN = 8;
const SECOND_CHALLENGE_TRIGGER_DELAY_TURNS = 8;
const SECOND_CHALLENGE_TARGET_SCORE = 1000;
const THIRD_CHALLENGE_TRIGGER_SCORE = 1500;
const THIRD_CHALLENGE_TARGET_SCORE = 10000;
const BONE_REVEAL_DELAY_TURNS = 2;
const BREAK_STAGGER_STEP = 12; // ms entre chaque case qui éclate, pour un effet de vague
const GOLDEN_MULTIPLIER_CAP = 10; // la nugget en or reste plafonnée, comme à l'origine

const PIECE_SHAPES = [
  [[0,0]],
  [[0,0],[0,1]],
  [[0,0],[1,0]],
  [[0,0],[0,1],[0,2]],
  [[0,0],[1,0],[2,0]],
  [[0,0],[1,0],[1,1]],
  [[0,0],[0,1],[1,0]],
  [[0,0],[0,1],[1,1]],
  [[1,0],[1,1],[0,1]],
  [[0,0],[0,1],[1,0],[1,1]],
  [[0,0],[0,1],[0,2],[0,3]],
  [[0,0],[1,0],[2,0],[3,0]],
  [[0,0],[1,0],[2,0],[2,1]],
  [[0,1],[1,1],[2,1],[2,0]],
  [[0,0],[0,1],[0,2],[1,1]],
  [[0,1],[0,2],[1,0],[1,1]],
  [[0,0],[0,1],[1,1],[1,2]],
  [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]],
  [[0,1],[1,0],[1,1],[1,2],[2,1]]
];
const EASY_SHAPES = PIECE_SHAPES.filter(s => s.length <= 3);
const STARTER_SHAPES = [
  [[0,0],[0,1],[0,2]],
  [[0,0],[1,0],[2,0]],
  [[0,0],[0,1],[0,2],[0,3]],
  [[0,0],[1,0],[2,0],[3,0]],
  [[0,0],[0,1]],
  [[0,0],[1,0]],
  [[0,0]],
  [[0,0],[0,1],[1,0],[1,1]]
];

let blastGrid = Array(BLAST_SIZE * BLAST_SIZE).fill(null);
let currentPieces = [null, null, null];
let blastScoreVal = 0;
let blastBestVal = 0;
let blastGameOver = false;
let dragState = null;
let turnsPlayed = 0;

/* Défis de Cannelle réussis : gardés d'une partie à l'autre (comptent pour le 100 %). */
function blastRecordChallenge(name) {
  try {
    const key = 'cannelleBlastChallenges';
    const done = JSON.parse(localStorage.getItem(key) || '{}');
    if (!done[name]) { done[name] = Date.now(); localStorage.setItem(key, JSON.stringify(done)); }
  } catch (e) { /* stockage indisponible : on continue sans bloquer le jeu */ }
}

let blastChallengeShown = false;
let blastChallengeActive = false;
let blastChallengeCompleted = false;
let goldenNuggetAvailable = false;
let goldenContributionCount = 0; // nb de fois où la nugget en or a déjà déclenché un bonus (plafonné à 10)

let secondChallengeEligibleTurn = null; // valeur de turnsPlayed au moment où la nugget en or est débloquée
let secondChallengeShown = false;
let secondChallengeActive = false;
let secondChallengeCompleted = false;
let petAvailable = false;
let blastBlocked = false; // vrai quand plus aucun coup n'est possible mais le pet permet encore de continuer

let thirdChallengeTriggered = false;   // le popup >1500 pts a déjà été affiché
let thirdChallengeAccepted = false;    // le joueur a accepté / suivi le fil de l'histoire
let thirdChallengeCompleted = false;   // les 10 000 points sont atteints, photo remise
let boneRevealPending = false;         // en attente des 2 coups avant le message de l'os
let boneRevealTurnBase = null;
let boneGranted = false;
let boneAvailable = false;
let boneContributionCount = 0; // nb de fois où l'os doré a déjà déclenché un bonus (illimité)

const GENEROSITY_WINDOW = 16;

const blastBoardEl = document.getElementById('blast-board');
const pieceTrayEl = document.getElementById('piece-tray');

wireMouthImageFallback(document.getElementById('blast-challenge-photo-img'));
wireMouthImageFallback(document.getElementById('blast-reward-photo-img'));
wireMouthImageFallback(document.getElementById('blast-challenge2-photo-img'));
wireMouthImageFallback(document.getElementById('blast-reward2-photo-img'));
wireMouthImageFallback(document.getElementById('blast-challenge3-photo-img'));
wireMouthImageFallback(document.getElementById('blast-challenge3-eaten-photo-img'));
wireMouthImageFallback(document.getElementById('blast-bone-photo-img'));
wireImageFallback(document.getElementById('blast-reward3-photo-img'));

/* ---------- POPUP DE DÉFI 1 DE CANNELLE ---------- */
function triggerBlastChallenge() {
  blastChallengeShown = true;
  document.getElementById('blast-challenge-buttons').style.display = 'flex';
  document.getElementById('blast-challenge-continue').style.display = 'none';
  document.getElementById('blastChallengeOverlay').classList.add('active');
  typeModalMessage('blast-challenge-photo-img', 'blast-challenge-message',
    "J'ai un défi à te proposer : il faut que tu arrives à casser tous les nuggets du plateau, et tu auras une récompense !");
}

function closeBlastChallengeOverlay() {
  document.getElementById('blastChallengeOverlay').classList.remove('active');
}

function activateBlastChallengeTracking() {
  blastChallengeActive = true;
  const badge = document.getElementById('blast-challenge-badge');
  badge.classList.add('visible');
  const countEl = document.getElementById('blast-challenge-count');
  countEl.textContent = '0/1';
  countEl.classList.remove('done');
}

function launchKissEffect(photoElId) {
  const photoEl = document.getElementById(photoElId || 'blast-challenge-photo-img');
  const rect = photoEl.getBoundingClientRect();
  const symbols = ['💋', '💕', '💖'];
  for (let i = 0; i < 10; i++) {
    const heart = document.createElement('div');
    heart.className = 'kiss-heart';
    heart.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    heart.style.left = (rect.left + rect.width / 2 - 12 + (Math.random() * 60 - 30)) + 'px';
    heart.style.top = (rect.top + rect.height / 2) + 'px';
    heart.style.animationDelay = (Math.random() * 0.2) + 's';
    document.body.appendChild(heart);
    setTimeout(() => heart.remove(), 1500);
  }
  playTone(700, 0.12, 'sine', 0.08, 0);
}

document.getElementById('blast-challenge-accept').addEventListener('click', () => {
  closeBlastChallengeOverlay();
  activateBlastChallengeTracking();
});

document.getElementById('blast-challenge-kiss').addEventListener('click', () => {
  launchKissEffect('blast-challenge-photo-img');
  document.getElementById('blast-challenge-buttons').style.display = 'none';
  document.getElementById('blast-challenge-continue').style.display = 'inline-block';
  typeModalMessage('blast-challenge-photo-img', 'blast-challenge-message',
    "Merci... mais tu vas quand même devoir finir mon défi !");
});

document.getElementById('blast-challenge-continue').addEventListener('click', () => {
  closeBlastChallengeOverlay();
  activateBlastChallengeTracking();
});

function checkBlastChallengeCompletion() {
  if (!blastChallengeActive || blastChallengeCompleted) return;
  const isEmpty = blastGrid.every(v => v === null);
  if (isEmpty) {
    blastChallengeCompleted = true;
    blastRecordChallenge('vide');
    const countEl = document.getElementById('blast-challenge-count');
    countEl.textContent = '1/1';
    countEl.classList.add('done');
    launchConfetti(70);
    setTimeout(() => {
      document.getElementById('blastRewardOverlay').classList.add('active');
      typeModalMessage('blast-reward-photo-img', 'blast-reward-message', "Bravo, tu as réussi ! J'ai quelque chose de spécial pour toi.");
    }, 700);
  }
}

document.getElementById('blast-reward-continue').addEventListener('click', () => {
  document.getElementById('blastRewardOverlay').classList.remove('active');
  showLegendaryNotification(
    el => appendGoldenNuggetVisual(el, 100),
    "Nugget en or",
    "Pose-la où tu veux sur le plateau : elle ne disparaît jamais. Chaque ligne ou colonne cassée qui la contient fait progresser ton multiplicateur de points d'un cran, jusqu'à ×10 maximum.",
    grantGoldenNugget
  );
});

/* ---------- POPUP DE DÉFI 2 DE CANNELLE (1000 points) ---------- */
function triggerBlastChallenge2() {
  secondChallengeShown = true;
  document.getElementById('blast-challenge2-buttons').style.display = 'flex';
  document.getElementById('blast-challenge2-continue').style.display = 'none';
  document.getElementById('blastChallenge2Overlay').classList.add('active');
  typeModalMessage('blast-challenge2-photo-img', 'blast-challenge2-message',
    "Un deuxième défi pour toi : atteins 1000 points au total, et je te donnerai une récompense... disons, explosive.");
}

function closeBlastChallenge2Overlay() {
  document.getElementById('blastChallenge2Overlay').classList.remove('active');
}

function activateSecondChallengeTracking() {
  secondChallengeActive = true;
  document.getElementById('blast-challenge2-badge').classList.add('visible');
  updateSecondChallengeGauge();
}

document.getElementById('blast-challenge2-accept').addEventListener('click', () => {
  closeBlastChallenge2Overlay();
  activateSecondChallengeTracking();
});

document.getElementById('blast-challenge2-kiss').addEventListener('click', () => {
  launchKissEffect('blast-challenge2-photo-img');
  document.getElementById('blast-challenge2-buttons').style.display = 'none';
  document.getElementById('blast-challenge2-continue').style.display = 'inline-block';
  typeModalMessage('blast-challenge2-photo-img', 'blast-challenge2-message',
    "Merci... mais tu vas quand même devoir finir ce défi !");
});

document.getElementById('blast-challenge2-continue').addEventListener('click', () => {
  closeBlastChallenge2Overlay();
  activateSecondChallengeTracking();
});

function updateSecondChallengeGauge() {
  if (!secondChallengeActive) return;
  const capped = Math.min(Math.max(blastScoreVal, 0), SECOND_CHALLENGE_TARGET_SCORE);
  const pct = (capped / SECOND_CHALLENGE_TARGET_SCORE) * 100;
  const fillEl = document.getElementById('blast-challenge2-fill');
  const textEl = document.getElementById('blast-challenge2-text');
  const gaugeEl = document.getElementById('blast-challenge2-gauge');
  if (fillEl) fillEl.style.width = pct + '%';
  if (textEl) textEl.textContent = capped + '/' + SECOND_CHALLENGE_TARGET_SCORE;

  if (!secondChallengeCompleted && blastScoreVal >= SECOND_CHALLENGE_TARGET_SCORE) {
    secondChallengeCompleted = true;
    blastRecordChallenge('mille');
    if (gaugeEl) gaugeEl.classList.add('done');
    launchConfetti(70);
    setTimeout(() => {
      document.getElementById('blastReward2Overlay').classList.add('active');
      typeModalMessage('blast-reward2-photo-img', 'blast-reward2-message', "Bravo, tu as atteint 1000 points ! Voici ta récompense.");
    }, 700);
  }
}

document.getElementById('blast-reward2-continue').addEventListener('click', () => {
  document.getElementById('blastReward2Overlay').classList.remove('active');
  showLegendaryNotification(
    el => appendPetVisual(el, 100, 'pet-icon'),
    "Pet destructeur de Cannelle",
    "Clique dessus quand tu veux pour désintégrer instantanément tous les nuggets du plateau (tes objets légendaires sont toujours épargnés). Idéal pour repartir de zéro, ou comme roue de secours si plus aucun coup n'est possible.",
    grantPetAbility
  );
});

/* ---------- POPUP DE DÉFI 3 DE CANNELLE (1500 → 10 000 points, ultime défi) ---------- */
function checkThirdChallengeTrigger() {
  if (thirdChallengeTriggered) return;
  if (blastScoreVal > THIRD_CHALLENGE_TRIGGER_SCORE) {
    thirdChallengeTriggered = true;
    triggerBlastChallenge3();
  }
}

function triggerBlastChallenge3() {
  document.getElementById('blast-challenge3-buttons').style.display = 'flex';
  document.getElementById('blast-challenge3-continue').style.display = 'none';
  document.getElementById('blastChallenge3Overlay').classList.add('active');
  typeModalMessage('blast-challenge3-photo-img', 'blast-challenge3-message',
    "J'ai un dernier défi pour toi, le plus corsé de tous : atteins 10 000 points au total. En récompense... une photo exclusive de moi, rien que pour toi.");
}

function closeBlastChallenge3Overlay() {
  document.getElementById('blastChallenge3Overlay').classList.remove('active');
}

function showGoldenEatenOverlay() {
  removeGoldenNugget();
  document.getElementById('blastChallenge3EatenOverlay').classList.add('active');
  typeModalMessage('blast-challenge3-eaten-photo-img', 'blast-challenge3-eaten-message',
    "Oups... j'ai mangé le nugget en or, je ne pouvais pas me retenir. Désolé, mais tu vas devoir faire sans, à partir de maintenant.");
}

document.getElementById('blast-challenge3-accept').addEventListener('click', () => {
  closeBlastChallenge3Overlay();
  thirdChallengeAccepted = true;
  showGoldenEatenOverlay();
});

document.getElementById('blast-challenge3-kiss').addEventListener('click', () => {
  launchKissEffect('blast-challenge3-photo-img');
  document.getElementById('blast-challenge3-buttons').style.display = 'none';
  document.getElementById('blast-challenge3-continue').style.display = 'inline-block';
  typeModalMessage('blast-challenge3-photo-img', 'blast-challenge3-message',
    "Merci... mais le défi tient toujours !");
});

document.getElementById('blast-challenge3-continue').addEventListener('click', () => {
  closeBlastChallenge3Overlay();
  thirdChallengeAccepted = true;
  showGoldenEatenOverlay();
});

/* ---------- LA NUGGET EN OR EST "MANGÉE" (retirée définitivement) ---------- */
function removeGoldenNugget() {
  goldenNuggetAvailable = false;
  document.getElementById('golden-slot-wrap').classList.remove('visible');
  document.getElementById('golden-slot').innerHTML = '';
  let changed = false;
  blastGrid = blastGrid.map(cell => {
    if (cell && cell.golden) { changed = true; return null; }
    return cell;
  });
  if (changed) renderBlastBoard();
}

document.getElementById('blast-challenge3-eaten-continue').addEventListener('click', () => {
  document.getElementById('blastChallenge3EatenOverlay').classList.remove('active');
  boneRevealPending = true;
  boneRevealTurnBase = turnsPlayed;
});

/* ---------- RÉVÉLATION DE L'OS DORÉ (2 coups plus tard) ---------- */
function triggerBoneRevealOverlay() {
  document.getElementById('blastBoneOverlay').classList.add('active');
  typeModalMessage('blast-bone-photo-img', 'blast-bone-message',
    "Bon d'accord, j'ai quand même gardé l'os que j'avais mis de côté. Prends-le, il te sera sûrement utile !");
}

document.getElementById('blast-bone-continue').addEventListener('click', () => {
  document.getElementById('blastBoneOverlay').classList.remove('active');
  showLegendaryNotification(
    el => appendBoneVisual(el, 100),
    "Os doré",
    "Pose-le où tu veux sur le plateau, et déplace-le à tout moment, où tu veux : il ne disparaît jamais. Chaque ligne ou colonne cassée qui le contient fait progresser ton multiplicateur de points d'un cran, sans aucune limite.",
    grantBoneAbility
  );
});

/* ---------- RÉCOMPENSE FINALE : PHOTO EXCLUSIVE ---------- */
function checkThirdChallengeCompletion() {
  if (!thirdChallengeAccepted || thirdChallengeCompleted) return;
  if (blastScoreVal >= THIRD_CHALLENGE_TARGET_SCORE) {
    thirdChallengeCompleted = true;
    blastRecordChallenge('dixMille');
    launchConfetti(90);
    setTimeout(() => {
      document.getElementById('blastReward3Overlay').classList.add('active');
    }, 700);
  }
}

document.getElementById('blast-reward3-continue').addEventListener('click', () => {
  document.getElementById('blastReward3Overlay').classList.remove('active');
});

/* ---------- NUGGET DORÉ (capacité d'origine : ne disparaît jamais, posée une fois pour toutes, multiplicateur plafonné) ---------- */
function grantGoldenNugget() {
  goldenNuggetAvailable = true;
  goldenContributionCount = 0;
  secondChallengeEligibleTurn = turnsPlayed;
  renderGoldenSlot();
  document.getElementById('golden-slot-wrap').classList.add('visible');
}

function renderGoldenSlot() {
  const slot = document.getElementById('golden-slot');
  slot.innerHTML = '';
  if (!goldenNuggetAvailable) return;
  appendGoldenNuggetVisual(slot, 100);
  slot.onmousedown = (e) => startGoldenDrag(e);
}

function startGoldenDrag(e) {
  if (blastGameOver || !goldenNuggetAvailable) return;
  e.preventDefault();

  const ghost = document.createElement('div');
  ghost.className = 'piece-drag-ghost';
  ghost.style.width = BLAST_CELL_PX + 'px';
  ghost.style.height = BLAST_CELL_PX + 'px';
  appendGoldenNuggetVisual(ghost, 100);
  document.body.appendChild(ghost);

  dragState = { golden: true, shape: [[0,0]], bounds: { rows: 1, cols: 1 }, ghost };
  positionGhost(e.clientX, e.clientY);
  updateHoverPreview(e.clientX, e.clientY);

  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);
}

/* ---------- PET DESTRUCTEUR DE CANNELLE (récompense du 2e défi + roue de secours) ---------- */
function grantPetAbility() {
  petAvailable = true;
  renderPetSlot();
  document.getElementById('pet-slot-wrap').classList.add('visible');
}

function renderPetSlot() {
  const slot = document.getElementById('pet-slot');
  slot.innerHTML = '';
  if (!petAvailable) return;
  appendPetVisual(slot, 100, 'pet-icon');
  slot.classList.toggle('pet-urgent', blastBlocked);
  slot.onclick = () => triggerPetBlast();
}

function spawnFartClouds() {
  const rect = blastBoardEl.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    const cloud = document.createElement('div');
    cloud.className = 'fart-cloud';
    const size = 30 + Math.random() * 46;
    cloud.style.width = size + 'px';
    cloud.style.height = size + 'px';
    cloud.style.left = (rect.left + Math.random() * rect.width - size / 2) + 'px';
    cloud.style.top = (rect.top + Math.random() * rect.height - size / 2) + 'px';
    cloud.style.animationDelay = (Math.random() * 0.3) + 's';
    document.body.appendChild(cloud);
    setTimeout(() => cloud.remove(), 1500);
  }
}

function triggerFartBoardShake() {
  const mat = document.querySelector('#panel-blast .board-mat');
  if (!mat) return;
  mat.classList.remove('fart-shake');
  void mat.offsetWidth;
  mat.classList.add('fart-shake');
}

function triggerPetBlast() {
  if (blastGameOver || !petAvailable) return;
  const wasBlocked = blastBlocked;

  petAvailable = false;
  document.getElementById('pet-slot-wrap').classList.remove('visible');
  document.getElementById('pet-slot').innerHTML = '';
  hideBlockedMessage();
  hideBoneHintMessage();

  playFartSound();
  triggerFartBoardShake();
  spawnFartClouds();

  const rect = blastBoardEl.getBoundingClientRect();
  const popup = document.createElement('div');
  popup.className = 'pet-blast-popup';
  popup.textContent = wasBlocked
    ? pickFromPool(petSaveComments, petSaveLastRef)
    : pickFromPool(petComments, petLastRef);
  popup.style.left = (rect.left + rect.width / 2) + 'px';
  popup.style.top = (rect.top + rect.height / 2) + 'px';
  popup.style.maxWidth = (rect.width * 0.9) + 'px';
  document.body.appendChild(popup);
  setTimeout(() => popup.remove(), 1650);

  // le pet épargne toujours la nugget en or et l'os doré, où qu'ils soient sur le plateau
  const filledIdxs = [];
  blastGrid.forEach((data, idx) => { if (data && !data.golden && !data.bone) filledIdxs.push(idx); });

  filledIdxs.forEach((idx, i) => {
    const el = blastBoardEl.children[idx];
    if (!el) return;
    const delay = i * 8;
    setTimeout(() => { el.classList.add('poofing'); }, delay);
  });

  setTimeout(() => {
    blastGrid = blastGrid.map(cell => (cell && (cell.golden || cell.bone)) ? cell : null);
    renderBlastBoard();
    afterPlacementContinue();
  }, 560);
}

/* ---------- OS DORÉ (capacité illimitée : ne disparaît jamais, déplaçable à tout moment) ---------- */
function grantBoneAbility() {
  boneAvailable = true;
  boneContributionCount = 0;
  renderBoneSlot();
  document.getElementById('bone-slot-wrap').classList.add('visible');
}

function renderBoneSlot() {
  const slot = document.getElementById('bone-slot');
  slot.innerHTML = '';
  if (!boneAvailable) return;
  appendBoneVisual(slot, 100, 'bone-icon');
  slot.onmousedown = (e) => startBoneDrag(e);
}

function startBoneDrag(e) {
  if (blastGameOver || !boneAvailable) return;
  e.preventDefault();

  const ghost = document.createElement('div');
  ghost.className = 'piece-drag-ghost';
  ghost.style.width = BLAST_CELL_PX + 'px';
  ghost.style.height = BLAST_CELL_PX + 'px';
  appendBoneVisual(ghost, 100);
  document.body.appendChild(ghost);

  dragState = { bone: true, shape: [[0,0]], bounds: { rows: 1, cols: 1 }, ghost };
  positionGhost(e.clientX, e.clientY);
  updateHoverPreview(e.clientX, e.clientY);

  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);
}

/* L'os doré peut être repris directement depuis le plateau, à tout moment, et redéposé ailleurs */
function startBoneDragFromBoard(r, c) {
  return function(e) {
    if (blastGameOver) return;
    e.preventDefault();

    blastGrid[r * BLAST_SIZE + c] = null;
    renderBlastBoard();

    const ghost = document.createElement('div');
    ghost.className = 'piece-drag-ghost';
    ghost.style.width = BLAST_CELL_PX + 'px';
    ghost.style.height = BLAST_CELL_PX + 'px';
    appendBoneVisual(ghost, 100);
    document.body.appendChild(ghost);

    dragState = { bone: true, pickedFromBoard: true, originR: r, originC: c, shape: [[0,0]], bounds: { rows: 1, cols: 1 }, ghost };
    positionGhost(e.clientX, e.clientY);
    updateHoverPreview(e.clientX, e.clientY);

    document.addEventListener('mousemove', onDragMove);
    document.addEventListener('mouseup', onDragEnd);
  };
}

/* ---------- MESSAGE "PLUS AUCUN COUP POSSIBLE" ---------- */
function showBlockedMessage() {
  const msg = document.getElementById('blast-blocked-msg');
  if (msg) msg.classList.add('visible');
  const petSlot = document.getElementById('pet-slot');
  if (petSlot) petSlot.classList.add('pet-urgent');
}

function hideBlockedMessage() {
  blastBlocked = false;
  const msg = document.getElementById('blast-blocked-msg');
  if (msg) msg.classList.remove('visible');
  const petSlot = document.getElementById('pet-slot');
  if (petSlot) petSlot.classList.remove('pet-urgent');
}

/* ---------- INDICE "DÉPLACE TON OS DORÉ" ---------- */
function showBoneHintMessage() {
  const msg = document.getElementById('blast-bone-hint-msg');
  if (msg) msg.classList.add('visible');
  const boneCellEl = blastBoardEl.querySelector('.bone-cell');
  if (boneCellEl) boneCellEl.classList.add('bone-urgent');
}

function hideBoneHintMessage() {
  const msg = document.getElementById('blast-bone-hint-msg');
  if (msg) msg.classList.remove('visible');
  const boneCellEl = blastBoardEl.querySelector('.bone-cell');
  if (boneCellEl) boneCellEl.classList.remove('bone-urgent');
}

/* ---------- SÉLECTION DYNAMIQUE DES PIÈCES ---------- */
function wouldCompleteLine(grid, shape, anchorR, anchorC) {
  const temp = grid.slice();
  shape.forEach(([dr, dc]) => { temp[(anchorR + dr) * BLAST_SIZE + (anchorC + dc)] = 'x'; });
  for (let r = 0; r < BLAST_SIZE; r++) {
    let full = true;
    for (let c = 0; c < BLAST_SIZE; c++) { if (temp[r * BLAST_SIZE + c] === null) { full = false; break; } }
    if (full) return true;
  }
  for (let c = 0; c < BLAST_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BLAST_SIZE; r++) { if (temp[r * BLAST_SIZE + c] === null) { full = false; break; } }
    if (full) return true;
  }
  return false;
}

function findHelpfulShape(pool) {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  for (const shape of shuffled) {
    for (let r = 0; r < BLAST_SIZE; r++) {
      for (let c = 0; c < BLAST_SIZE; c++) {
        if (shapeFitsAt(shape, r, c) && wouldCompleteLine(blastGrid, shape, r, c)) {
          return shape;
        }
      }
    }
  }
  return null;
}

function pickNextPiece() {
  const progress = Math.min(Math.max(turnsPlayed / GENEROSITY_WINDOW, blastScoreVal / 300), 1);
  const assistChance = 1 - progress;
  const starterChance = Math.max(0, 1 - turnsPlayed / 8);
  const hardChance = 0.15 + progress * 0.55;

  let shape = null;

  if (Math.random() < assistChance) {
    shape = findHelpfulShape(Math.random() < 0.5 ? PIECE_SHAPES : EASY_SHAPES);
  }
  if (!shape && Math.random() < starterChance) {
    shape = STARTER_SHAPES[Math.floor(Math.random() * STARTER_SHAPES.length)];
  }
  if (!shape) {
    const pool = Math.random() < hardChance ? PIECE_SHAPES : EASY_SHAPES;
    shape = pool[Math.floor(Math.random() * pool.length)];
  }

  const colorIdx = Math.floor(Math.random() * BLOCK_COLORS.length);
  return { shape, color: BLOCK_COLORS[colorIdx], hue: BLOCK_HUE_ROTATIONS[colorIdx] };
}

function shapeBounds(shape) {
  const maxR = Math.max(...shape.map(p => p[0]));
  const maxC = Math.max(...shape.map(p => p[1]));
  return { rows: maxR + 1, cols: maxC + 1 };
}

function shapeFitsAt(shape, anchorR, anchorC) {
  return shape.every(([dr, dc]) => {
    const r = anchorR + dr, c = anchorC + dc;
    if (r < 0 || r >= BLAST_SIZE || c < 0 || c >= BLAST_SIZE) return false;
    return blastGrid[r * BLAST_SIZE + c] === null;
  });
}

function placeShapeAt(shape, anchorR, anchorC, cellData) {
  shape.forEach(([dr, dc]) => {
    blastGrid[(anchorR + dr) * BLAST_SIZE + (anchorC + dc)] = cellData;
  });
}

function renderBlastBoard() {
  blastBoardEl.innerHTML = '';
  blastBoardEl.style.gridTemplateColumns = `repeat(${BLAST_SIZE}, ${BLAST_CELL_PX}px)`;
  blastBoardEl.style.gridTemplateRows = `repeat(${BLAST_SIZE}, ${BLAST_CELL_PX}px)`;
  for (let r = 0; r < BLAST_SIZE; r++) {
    for (let c = 0; c < BLAST_SIZE; c++) {
      const idx = r * BLAST_SIZE + c;
      const cell = document.createElement('div');
      const data = blastGrid[idx];
      cell.className = 'blast-cell' + (data ? ' filled' : '');
      cell.dataset.row = r;
      cell.dataset.col = c;
      if (data) {
        if (data.golden) {
          appendGoldenNuggetVisual(cell, 80);
          cell.classList.add('golden-cell');
        } else if (data.bone) {
          appendBoneVisual(cell, 80, 'bone-icon');
          cell.classList.add('bone-cell');
          cell.addEventListener('mousedown', startBoneDragFromBoard(r, c));
        } else {
          appendNuggetVisual(cell, data.hue, data.color, 80);
          cell.style.color = data.color;
        }
      }
      blastBoardEl.appendChild(cell);
    }
  }
}

function clearPreview() {
  blastBoardEl.querySelectorAll('.preview-valid, .preview-invalid').forEach(c => {
    c.classList.remove('preview-valid', 'preview-invalid');
  });
}

function showPreview(cellsAbs, valid) {
  cellsAbs.forEach(([r, c]) => {
    if (r < 0 || r >= BLAST_SIZE || c < 0 || c >= BLAST_SIZE) return;
    const idx = r * BLAST_SIZE + c;
    const el = blastBoardEl.children[idx];
    if (el) el.classList.add(valid ? 'preview-valid' : 'preview-invalid');
  });
}

function getFullLines() {
  const rows = [];
  const cols = [];
  for (let r = 0; r < BLAST_SIZE; r++) {
    let full = true;
    for (let c = 0; c < BLAST_SIZE; c++) { if (blastGrid[r * BLAST_SIZE + c] === null) { full = false; break; } }
    if (full) rows.push(r);
  }
  for (let c = 0; c < BLAST_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BLAST_SIZE; r++) { if (blastGrid[r * BLAST_SIZE + c] === null) { full = false; break; } }
    if (full) cols.push(c);
  }
  return { rows, cols };
}

/* ---------- localise une case spéciale (nugget en or ou os doré) sur le plateau ---------- */
function findSpecialPosition(predicate) {
  for (let i = 0; i < blastGrid.length; i++) {
    if (blastGrid[i] && predicate(blastGrid[i])) {
      return { r: Math.floor(i / BLAST_SIZE), c: i % BLAST_SIZE };
    }
  }
  return null;
}

function lineContainsPosition(pos, rows, cols) {
  if (!pos) return false;
  return rows.includes(pos.r) || cols.includes(pos.c);
}

/* ---------- multiplicateur de la nugget en or : plafonné à ×10 (capacité d'origine) ---------- */
function computeGoldenMultiplier(rows, cols) {
  const goldenPos = findSpecialPosition(cell => cell.golden);
  if (!lineContainsPosition(goldenPos, rows, cols)) return 1;
  goldenContributionCount++;
  return Math.min(goldenContributionCount + 1, GOLDEN_MULTIPLIER_CAP);
}

/* ---------- multiplicateur de l'os doré : illimité (nouvelle capacité) ---------- */
function computeBoneMultiplier(rows, cols) {
  const bonePos = findSpecialPosition(cell => cell.bone);
  if (!lineContainsPosition(bonePos, rows, cols)) return 1;
  boneContributionCount++;
  return boneContributionCount + 1;
}

/* ---------- multiplicateur final combiné (nugget en or et/ou os doré) ---------- */
function computeClearMultiplier(rows, cols) {
  const goldenMult = computeGoldenMultiplier(rows, cols);
  const boneMult = computeBoneMultiplier(rows, cols);
  return Math.max(goldenMult, boneMult);
}

function spawnShards(cellEl, color, isSpecialClear) {
  const rect = cellEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const count = isSpecialClear ? 10 : 7;
  for (let i = 0; i < count; i++) {
    const shard = document.createElement('div');
    shard.className = 'shard';
    const isGoldShard = isSpecialClear && i % 3 === 0;
    shard.style.background = isGoldShard ? '#FFD700' : color;
    if (isGoldShard) shard.style.boxShadow = '0 0 6px 1px rgba(255,215,0,0.85)';
    const size = 5 + Math.random() * 6;
    shard.style.width = size + 'px';
    shard.style.height = size + 'px';
    shard.style.left = cx + 'px';
    shard.style.top = cy + 'px';
    const angle = Math.random() * Math.PI * 2;
    const dist = 34 + Math.random() * 56;
    shard.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    shard.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
    shard.style.setProperty('--rot', (Math.random() * 500 - 250) + 'deg');
    document.body.appendChild(shard);
    setTimeout(() => shard.remove(), 650);
  }
}

function spawnShockwave(cellEl, color) {
  const rect = cellEl.getBoundingClientRect();
  const ring = document.createElement('div');
  ring.className = 'shockwave-ring';
  ring.style.left = (rect.left + rect.width / 2) + 'px';
  ring.style.top = (rect.top + rect.height / 2) + 'px';
  ring.style.setProperty('--ring-color', color);
  document.body.appendChild(ring);
  setTimeout(() => ring.remove(), 550);
}

function spawnGoldenSparkleBurst() {
  const rect = blastBoardEl.getBoundingClientRect();
  for (let i = 0; i < 18; i++) {
    const spark = document.createElement('div');
    spark.className = 'gold-sparkle';
    spark.style.left = (rect.left + Math.random() * rect.width) + 'px';
    spark.style.top = (rect.top + Math.random() * rect.height) + 'px';
    spark.style.animationDelay = (Math.random() * 0.25) + 's';
    document.body.appendChild(spark);
    setTimeout(() => spark.remove(), 900);
  }
}

function triggerBoardShake() {
  const mat = document.querySelector('#panel-blast .board-mat');
  if (!mat) return;
  mat.classList.remove('combo-shake');
  void mat.offsetWidth;
  mat.classList.add('combo-shake');
}

/* ---------- casse des cases en cascade (effet de vague) ---------- */
function markBreakingAndBurst({ rows, cols }, multiplier) {
  const isSpecialClear = multiplier > 1;
  const delayFor = (r, c) => {
    const delays = [];
    if (rows.includes(r)) delays.push(c * BREAK_STAGGER_STEP);
    if (cols.includes(c)) delays.push(r * BREAK_STAGGER_STEP);
    return delays.length ? Math.min(...delays) : 0;
  };

  const idxs = new Set();
  rows.forEach(r => { for (let c = 0; c < BLAST_SIZE; c++) idxs.add(r * BLAST_SIZE + c); });
  cols.forEach(c => { for (let r = 0; r < BLAST_SIZE; r++) idxs.add(r * BLAST_SIZE + c); });

  idxs.forEach(idx => {
    const r = Math.floor(idx / BLAST_SIZE);
    const c = idx % BLAST_SIZE;
    const el = blastBoardEl.children[idx];
    if (!el) return;
    const data = blastGrid[idx];
    const delay = delayFor(r, c);

    if (data && (data.golden || data.bone)) {
      setTimeout(() => {
        el.classList.remove('golden-survive');
        void el.offsetWidth;
        el.classList.add('golden-survive');
      }, delay);
      return;
    }

    setTimeout(() => {
      el.style.color = data.color;
      el.classList.add('breaking');
      spawnShards(el, data.color, isSpecialClear);
      spawnShockwave(el, data.color);
    }, delay);
  });

  if (isSpecialClear) {
    spawnGoldenSparkleBurst();
    playGoldenBonusSound(multiplier);
  }
}

function applyClear({ rows, cols }, multiplier) {
  rows.forEach(r => {
    for (let c = 0; c < BLAST_SIZE; c++) {
      const idx = r * BLAST_SIZE + c;
      if (!(blastGrid[idx] && (blastGrid[idx].golden || blastGrid[idx].bone))) blastGrid[idx] = null;
    }
  });
  cols.forEach(c => {
    for (let r = 0; r < BLAST_SIZE; r++) {
      const idx = r * BLAST_SIZE + c;
      if (!(blastGrid[idx] && (blastGrid[idx].golden || blastGrid[idx].bone))) blastGrid[idx] = null;
    }
  });
  const linesCleared = rows.length + cols.length;
  const points = linesCleared * 10 * linesCleared * multiplier;

  const oldVal = blastScoreVal;
  blastScoreVal += points;
  if (blastScoreVal > blastBestVal) blastBestVal = blastScoreVal;
  document.getElementById('blast-best').textContent = blastBestVal;
  animateScoreCountUp(oldVal, blastScoreVal);

  checkThirdChallengeTrigger();
  checkThirdChallengeCompletion();
}

function updateBlastScoreDisplay() {
  const scoreEl = document.getElementById('blast-score');
  scoreEl.textContent = blastScoreVal;
  if (blastScoreVal > blastBestVal) blastBestVal = blastScoreVal;
  document.getElementById('blast-best').textContent = blastBestVal;
  updateSecondChallengeGauge();
  checkThirdChallengeTrigger();
  checkThirdChallengeCompletion();
}

/* ---------- compteur animé du score total, avec petit "bump" à l'arrivée ---------- */
function animateScoreCountUp(fromVal, toVal, duration) {
  const scoreEl = document.getElementById('blast-score');
  if (fromVal === toVal) return;
  const start = performance.now();
  const dur = duration || 550;
  function frame(now) {
    const t = Math.min((now - start) / dur, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    const current = Math.round(fromVal + (toVal - fromVal) * eased);
    scoreEl.textContent = current;
    updateSecondChallengeGaugeForValue(current);
    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      scoreEl.textContent = toVal;
      updateSecondChallengeGauge();
      scoreEl.classList.remove('pulse');
      void scoreEl.offsetWidth;
      scoreEl.classList.add('pulse');
    }
  }
  requestAnimationFrame(frame);
}

/* petit utilitaire pour faire progresser la jauge en même temps que le compteur animé */
function updateSecondChallengeGaugeForValue(displayedVal) {
  if (!secondChallengeActive || secondChallengeCompleted) return;
  const capped = Math.min(Math.max(displayedVal, 0), SECOND_CHALLENGE_TARGET_SCORE);
  const pct = (capped / SECOND_CHALLENGE_TARGET_SCORE) * 100;
  const fillEl = document.getElementById('blast-challenge2-fill');
  const textEl = document.getElementById('blast-challenge2-text');
  if (fillEl) fillEl.style.width = pct + '%';
  if (textEl) textEl.textContent = capped + '/' + SECOND_CHALLENGE_TARGET_SCORE;
}

/* ---------- le "+points" qui s'envole du plateau vers le score total ---------- */
function flyScoreGain(points, originRect) {
  const scoreEl = document.getElementById('blast-score');
  const targetRect = scoreEl.getBoundingClientRect();

  const fly = document.createElement('div');
  fly.className = 'score-fly';
  fly.textContent = '+' + points;
  fly.style.left = (originRect.left + originRect.width / 2) + 'px';
  fly.style.top = (originRect.top + originRect.height / 2) + 'px';
  document.body.appendChild(fly);

  requestAnimationFrame(() => {
    fly.style.left = (targetRect.left + targetRect.width / 2) + 'px';
    fly.style.top = (targetRect.top + targetRect.height / 2) + 'px';
    fly.style.transform = 'translate(-50%,-50%) scale(0.3)';
    fly.style.opacity = '0.1';
  });

  setTimeout(() => fly.remove(), 650);
}

function showScorePopup(linesCount, multiplier) {
  const basePoints = linesCount * 10 * linesCount;
  const points = basePoints * multiplier;
  const rect = blastBoardEl.getBoundingClientRect();

  const popup = document.createElement('div');
  popup.className = 'score-popup';
  popup.textContent = '+' + points;
  popup.style.left = (rect.left + rect.width / 2) + 'px';
  popup.style.top = (rect.top + rect.height / 2 - 10) + 'px';
  document.body.appendChild(popup);
  setTimeout(() => popup.remove(), 1700);

  flyScoreGain(points, rect);

  if (multiplier > 1) {
    const mult = document.createElement('div');
    mult.className = 'multiplier-popup';
    mult.textContent = '×' + multiplier;
    mult.style.left = (rect.left + rect.width / 2) + 'px';
    mult.style.top = (rect.top - 26) + 'px';
    document.body.appendChild(mult);
    setTimeout(() => mult.remove(), 1350);
  }
}

function pieceFitsAnywhere(shape) {
  for (let r = 0; r < BLAST_SIZE; r++) {
    for (let c = 0; c < BLAST_SIZE; c++) {
      if (shapeFitsAt(shape, r, c)) return true;
    }
  }
  return false;
}

function anyPieceFitsAnywhere() {
  return currentPieces.some(p => p && pieceFitsAnywhere(p.shape));
}

/* ---------- VÉRIFIE SI DÉPLACER L'OS DORÉ PERMETTRAIT DE JOUER (avant de bloquer/terminer la partie) ---------- */
function anyPieceFitsConsideringBoneMove() {
  if (anyPieceFitsAnywhere()) return true;

  const bonePos = findSpecialPosition(cell => cell.bone);
  if (!bonePos) return false; // pas d'os doré sur le plateau, rien à déplacer

  const boneIdx = bonePos.r * BLAST_SIZE + bonePos.c;
  const savedCell = blastGrid[boneIdx];
  blastGrid[boneIdx] = null; // on simule le retrait temporaire de l'os doré

  let helped = false;
  outer:
  for (const piece of currentPieces) {
    if (!piece) continue;
    for (let r = 0; r < BLAST_SIZE; r++) {
      for (let c = 0; c < BLAST_SIZE; c++) {
        if (!shapeFitsAt(piece.shape, r, c)) continue;
        // vérifie qu'il reste au moins une case vide ailleurs pour reposer l'os doré ensuite
        const occupied = new Set(piece.shape.map(([dr, dc]) => (r + dr) * BLAST_SIZE + (c + dc)));
        let emptyRemains = false;
        for (let i = 0; i < blastGrid.length; i++) {
          if (blastGrid[i] === null && !occupied.has(i)) { emptyRemains = true; break; }
        }
        if (emptyRemains) { helped = true; break outer; }
      }
    }
  }

  blastGrid[boneIdx] = savedCell; // on restaure l'état réel du plateau
  return helped;
}

/* ---------- AFFICHAGE DES 3 FORMES ---------- */
function drawShapeInto(container, shape, cellPx, gap, hue, color) {
  container.innerHTML = '';
  shape.forEach(([dr, dc]) => {
    const cell = document.createElement('div');
    cell.className = 'mini-cell';
    cell.style.left = (dc * (cellPx + gap)) + 'px';
    cell.style.top = (dr * (cellPx + gap)) + 'px';
    cell.style.width = cellPx + 'px';
    cell.style.height = cellPx + 'px';
    appendNuggetVisual(cell, hue, color);
    container.appendChild(cell);
  });
}

function renderPieceTray() {
  pieceTrayEl.innerHTML = '';
  currentPieces.forEach((piece, i) => {
    const slot = document.createElement('div');
    slot.className = 'piece-slot' + (piece ? '' : ' empty-slot');
    slot.dataset.index = i;
    if (piece) {
      drawShapeInto(slot, piece.shape, 22, 3, piece.hue, piece.color);
      slot.addEventListener('mousedown', (e) => startDrag(e, i));
    }
    pieceTrayEl.appendChild(slot);
  });
}

function refillPiecesIfNeeded() {
  if (currentPieces.every(p => p === null)) {
    currentPieces = [pickNextPiece(), pickNextPiece(), pickNextPiece()];
  }
}

/* ---------- GLISSER-DÉPOSER (avec tolérance de placement) ---------- */
function startDrag(e, pieceIndex) {
  if (blastGameOver) return;
  const piece = currentPieces[pieceIndex];
  if (!piece) return;
  e.preventDefault();

  const slot = e.currentTarget;
  slot.classList.add('dragging-source');

  const ghost = document.createElement('div');
  ghost.className = 'piece-drag-ghost';
  const bounds = shapeBounds(piece.shape);
  drawShapeInto(ghost, piece.shape, BLAST_CELL_PX - 3, 3, piece.hue, piece.color);
  document.body.appendChild(ghost);

  dragState = { pieceIndex, shape: piece.shape, color: piece.color, bounds, ghost };
  positionGhost(e.clientX, e.clientY);
  updateHoverPreview(e.clientX, e.clientY);

  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);
}

/* Le plateau peut être mis à l'échelle de la fenêtre (cadrage de la page Jeux) : on en tient compte
   pour la pièce qu'on traîne (même taille que le plateau) et pour trouver la case visée. */
function blastZoom() {
  const c = document.getElementById('game-card');
  return c ? (parseFloat(c.style.zoom) || 1) : 1;
}
function positionGhost(clientX, clientY) {
  if (!dragState) return;
  const { bounds } = dragState, z = blastZoom();
  const totalW = bounds.cols * BLAST_CELL_PX;
  const totalH = bounds.rows * BLAST_CELL_PX;
  dragState.ghost.style.zoom = z;
  dragState.ghost.style.left = (clientX / z - totalW / 2) + 'px';
  dragState.ghost.style.top = (clientY / z - totalH / 2) + 'px';
}

function hoveredAnchor(clientX, clientY) {
  const rect = blastBoardEl.getBoundingClientRect();
  const cellSpan = BLAST_CELL_PX + BLAST_GAP_PX;
  const margin = BLAST_CELL_PX * 0.6;

  const z = blastZoom();
  const localX = (clientX - rect.left) / z;
  const localY = (clientY - rect.top) / z;

  if (localX < -margin || localY < -margin || localX > rect.width / z + margin || localY > rect.height / z + margin) {
    return null;
  }

  let hoverCol = Math.floor(localX / cellSpan);
  let hoverRow = Math.floor(localY / cellSpan);
  hoverCol = Math.max(0, Math.min(BLAST_SIZE - 1, hoverCol));
  hoverRow = Math.max(0, Math.min(BLAST_SIZE - 1, hoverRow));

  const { bounds } = dragState;
  return [hoverRow - Math.floor(bounds.rows / 2), hoverCol - Math.floor(bounds.cols / 2)];
}

function updateHoverPreview(clientX, clientY) {
  clearPreview();
  const anchor = hoveredAnchor(clientX, clientY);
  if (!anchor) { dragState.validDrop = false; dragState.anchor = null; return; }
  const [anchorR, anchorC] = anchor;
  const valid = shapeFitsAt(dragState.shape, anchorR, anchorC);
  const absCells = dragState.shape.map(([dr, dc]) => [anchorR + dr, anchorC + dc]);
  showPreview(absCells, valid);
  dragState.validDrop = valid;
  dragState.anchor = [anchorR, anchorC];
}

function onDragMove(e) {
  if (!dragState) return;
  positionGhost(e.clientX, e.clientY);
  updateHoverPreview(e.clientX, e.clientY);
}

function onDragEnd() {
  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup', onDragEnd);
  if (!dragState) return;

  clearPreview();
  dragState.ghost.remove();
  if (!dragState.golden && !dragState.bone) {
    const slot = document.querySelector(`.piece-slot[data-index="${dragState.pieceIndex}"]`);
    if (slot) slot.classList.remove('dragging-source');
  }

  if (dragState.validDrop && dragState.anchor) {
    if (dragState.golden) {
      resolveGoldenPlacement(dragState.anchor[0], dragState.anchor[1]);
    } else if (dragState.bone) {
      resolveBonePlacement(dragState.anchor[0], dragState.anchor[1]);
    } else {
      resolvePlacement(dragState.anchor[0], dragState.anchor[1], dragState.pieceIndex);
    }
  } else if (dragState.bone && dragState.pickedFromBoard) {
    // dépose invalide : l'os doré retourne à sa place d'origine
    blastGrid[dragState.originR * BLAST_SIZE + dragState.originC] = { bone: true };
    renderBlastBoard();
  }
  dragState = null;
}

/* ---------- RÉSOLUTION D'UN COUP (nugget normal) ---------- */
function resolvePlacement(anchorR, anchorC, pieceIndex) {
  const piece = currentPieces[pieceIndex];
  placeShapeAt(piece.shape, anchorR, anchorC, { color: piece.color, hue: piece.hue });
  blastScoreVal += piece.shape.length;
  turnsPlayed++;
  updateBlastScoreDisplay();
  currentPieces[pieceIndex] = null;
  renderBlastBoard();
  playPlaceSound();

  if (!blastChallengeShown && turnsPlayed >= CHALLENGE_TRIGGER_TURN) {
    triggerBlastChallenge();
  }
  if (secondChallengeEligibleTurn !== null && !secondChallengeShown &&
      (turnsPlayed - secondChallengeEligibleTurn) >= SECOND_CHALLENGE_TRIGGER_DELAY_TURNS) {
    triggerBlastChallenge2();
  }
  if (boneRevealPending && !boneGranted && boneRevealTurnBase !== null &&
      (turnsPlayed - boneRevealTurnBase) >= BONE_REVEAL_DELAY_TURNS) {
    boneRevealPending = false;
    triggerBoneRevealOverlay();
  }

  const lines = getFullLines();
  if (lines.rows.length || lines.cols.length) {
    const comboCount = lines.rows.length + lines.cols.length;
    const multiplier = computeClearMultiplier(lines.rows, lines.cols);
    markBreakingAndBurst(lines, multiplier);
    playClearSound(comboCount);
    showScorePopup(comboCount, multiplier);
    if (comboCount >= 2 || multiplier > 1) triggerBoardShake();
    setTimeout(() => {
      applyClear(lines, multiplier);
      renderBlastBoard();
      checkBlastChallengeCompletion();
      afterPlacementContinue();
    }, 500);
  } else {
    afterPlacementContinue();
  }
}

/* ---------- RÉSOLUTION D'UN COUP (nugget doré) ---------- */
function resolveGoldenPlacement(anchorR, anchorC) {
  blastGrid[anchorR * BLAST_SIZE + anchorC] = { golden: true };
  goldenNuggetAvailable = false;
  document.getElementById('golden-slot-wrap').classList.remove('visible');
  document.getElementById('golden-slot').innerHTML = '';
  renderBlastBoard();
  playPlaceSound();

  const lines = getFullLines();
  if (lines.rows.length || lines.cols.length) {
    const comboCount = lines.rows.length + lines.cols.length;
    const multiplier = computeClearMultiplier(lines.rows, lines.cols);
    markBreakingAndBurst(lines, multiplier);
    playClearSound(comboCount);
    showScorePopup(comboCount, multiplier);
    if (comboCount >= 2 || multiplier > 1) triggerBoardShake();
    setTimeout(() => {
      applyClear(lines, multiplier);
      renderBlastBoard();
      afterPlacementContinue();
    }, 500);
  } else {
    afterPlacementContinue();
  }
}

/* ---------- RÉSOLUTION D'UN COUP (os doré) ---------- */
function resolveBonePlacement(anchorR, anchorC) {
  blastGrid[anchorR * BLAST_SIZE + anchorC] = { bone: true };
  boneAvailable = false;
  document.getElementById('bone-slot-wrap').classList.remove('visible');
  document.getElementById('bone-slot').innerHTML = '';
  renderBlastBoard();
  playPlaceSound();

  const lines = getFullLines();
  if (lines.rows.length || lines.cols.length) {
    const comboCount = lines.rows.length + lines.cols.length;
    const multiplier = computeClearMultiplier(lines.rows, lines.cols);
    markBreakingAndBurst(lines, multiplier);
    playClearSound(comboCount);
    showScorePopup(comboCount, multiplier);
    if (comboCount >= 2 || multiplier > 1) triggerBoardShake();
    setTimeout(() => {
      applyClear(lines, multiplier);
      renderBlastBoard();
      checkBlastChallengeCompletion();
      afterPlacementContinue();
    }, 500);
  } else {
    afterPlacementContinue();
  }
}

/* ---------- vérifie s'il faut bloquer, indiquer de bouger l'os, proposer le pet, ou terminer la partie ---------- */
function afterPlacementContinue() {
  refillPiecesIfNeeded();
  renderPieceTray();

  if (anyPieceFitsAnywhere()) {
    if (blastBlocked) hideBlockedMessage();
    hideBoneHintMessage();
    return;
  }

  if (anyPieceFitsConsideringBoneMove()) {
    // Un coup reste possible si on déplace l'os doré : ce n'est pas un vrai blocage.
    if (blastBlocked) hideBlockedMessage();
    showBoneHintMessage();
    return;
  }

  hideBoneHintMessage();

  if (petAvailable) {
    blastBlocked = true;
    showBlockedMessage();
    const petSlot = document.getElementById('pet-slot');
    if (petSlot) petSlot.classList.add('pet-urgent');
    return;
  }

  endBlastGame();
}

function endBlastGame() {
  blastGameOver = true;
  playGameOverSound();
  let pool;
  if (blastScoreVal >= 150) pool = blastHighComments;
  else if (blastScoreVal >= 60) pool = blastMidComments;
  else pool = blastLowComments;
  const comment = pickBlastComment(pool);
  setTimeout(() => {
    showResultModal('Partie terminée, Score : ' + blastScoreVal, comment);
  }, 300);
}

function resetBlast() {
  blastGrid = Array(BLAST_SIZE * BLAST_SIZE).fill(null);
  blastScoreVal = 0;
  blastGameOver = false;
  turnsPlayed = 0;

  blastChallengeShown = false;
  blastChallengeActive = false;
  blastChallengeCompleted = false;
  goldenNuggetAvailable = false;
  goldenContributionCount = 0;

  secondChallengeEligibleTurn = null;
  secondChallengeShown = false;
  secondChallengeActive = false;
  secondChallengeCompleted = false;
  petAvailable = false;
  blastBlocked = false;

  thirdChallengeTriggered = false;
  thirdChallengeAccepted = false;
  thirdChallengeCompleted = false;
  boneRevealPending = false;
  boneRevealTurnBase = null;
  boneGranted = false;
  boneAvailable = false;
  boneContributionCount = 0;

  document.getElementById('blastChallengeOverlay').classList.remove('active');
  document.getElementById('blastRewardOverlay').classList.remove('active');
  document.getElementById('blastChallenge2Overlay').classList.remove('active');
  document.getElementById('blastReward2Overlay').classList.remove('active');
  document.getElementById('blastChallenge3Overlay').classList.remove('active');
  document.getElementById('blastChallenge3EatenOverlay').classList.remove('active');
  document.getElementById('blastBoneOverlay').classList.remove('active');
  document.getElementById('blastReward3Overlay').classList.remove('active');
  document.getElementById('legendaryNotifOverlay').classList.remove('active');
  pendingLegendaryGrant = null;

  document.getElementById('blast-challenge-badge').classList.remove('visible');
  document.getElementById('blast-challenge-count').textContent = '0/1';
  document.getElementById('blast-challenge-count').classList.remove('done');

  document.getElementById('blast-challenge2-badge').classList.remove('visible');
  document.getElementById('blast-challenge2-fill').style.width = '0%';
  document.getElementById('blast-challenge2-text').textContent = '0/' + SECOND_CHALLENGE_TARGET_SCORE;
  document.getElementById('blast-challenge2-gauge').classList.remove('done');

  hideBlockedMessage();
  hideBoneHintMessage();

  document.getElementById('golden-slot-wrap').classList.remove('visible');
  document.getElementById('golden-slot').innerHTML = '';
  document.getElementById('pet-slot-wrap').classList.remove('visible');
  document.getElementById('pet-slot').innerHTML = '';
  document.getElementById('bone-slot-wrap').classList.remove('visible');
  document.getElementById('bone-slot').innerHTML = '';

  currentPieces = [null, null, null];
  updateBlastScoreDisplay();
  renderBlastBoard();
  refillPiecesIfNeeded();
  renderPieceTray();
}

document.getElementById('blast-reset-btn').addEventListener('click', resetBlast);

resetBlast();