/* ============================================================
   CANNELLE WORLD — DISCUTER AVEC CANNELLE (IA locale, gratuite)
   Fichier 100% autonome : injecte sa propre bulle de chat et son
   propre panneau. index.html et style.css n'ont jamais besoin
   d'être modifiés.

   ------------------------------------------------------------
   COMMENT ÇA MARCHE, EN CLAIR :
   Aucun serveur, aucune clé API, aucun coût, jamais. Le modèle
   d'IA (Transformers.js + un petit modèle Qwen2 en français/
   anglais) se télécharge UNE FOIS, à la demande, directement
   dans le navigateur de la personne qui ouvre le chat — jamais
   avant. Ensuite, tout tourne en local sur son ordinateur, sans
   aucune requête réseau supplémentaire. Ça veut dire :
     - Il faut une connexion internet la toute première fois
       qu'on ouvre le chat sur un appareil donné (le temps du
       téléchargement, quelques centaines de Mo).
     - Ensuite, ça fonctionne même hors-ligne sur cet appareil
       (mis en cache par le navigateur).
     - Rien de tout ça n'est transporté par la clé USB, seul ce
       fichier (le code) l'est. Le modèle se retéléchargera sur
       l'ordinateur de Kira la première fois qu'elle ouvrira le
       chat, indépendamment de ce qui a été testé ailleurs.

   PAS TESTÉ EN CONDITIONS RÉELLES (voir l'avertissement donné à
   Louis) : le chargement du modèle, sa vitesse, et la qualité de
   ses réponses en français n'ont pas pu être vérifiés dans cet
   environnement de développement. Premier essai dans un vrai
   navigateur à prévoir avant de considérer que c'est terminé.

   CHANGER DE MODÈLE : modifie AI_MODEL_ID ci-dessous. D'autres
   modèles compatibles Transformers.js et plus doués en français
   existent (ex. HuggingFaceTB/SmolLM3-3B-ONNX, qui annonce le
   français comme langue nativement supportée) au prix d'un
   téléchargement nettement plus lourd.
   ============================================================ */

(function () {
  'use strict';

  const AI_LIB_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0';
  const AI_MODEL_ID = 'onnx-community/Qwen2.5-1.5B-Instruct'; // 3x plus gros que la version 0.5B testée précédemment, meilleure compréhension des consignes (français, brièveté, personnage), au prix d'un téléchargement plus long et de réponses plus lentes. Même famille de dépôt, connue pour fonctionner avec ce code.
  // Deux quantifications différentes selon le "device" utilisé — jamais 'q4' tout seul.
  // C'est un bug documenté et connu de la bibliothèque : "q4" tout court, combiné à
  // WebGPU, produit du charabia sur pas mal de machines (mauvais décodage du modèle
  // compressé par la carte graphique). "q4f16" est la variante compressée PENSÉE pour
  // WebGPU spécifiquement — même légèreté de téléchargement qu'un q4 normal, sans le bug.
  // fp16 (utilisé avant ce correctif) n'a aucun bug, mais sur un modèle de 1,5 milliard de
  // paramètres ça représente environ 3 Go à télécharger — bien trop lourd, c'est ce qui
  // donnait l'impression que le chargement restait bloqué.
  const AI_DTYPE_WEBGPU = 'q4f16';
  const AI_DTYPE_WASM = 'q8';
  const AI_MAX_NEW_TOKENS = 60; // volontairement court : force des réponses brèves (comme une vraie bulle de chat) et accélère nettement la génération

  const AI_SYSTEM_PROMPT = `Tu es Cannelle, un chihuahua qui répond aux messages sur le site "Cannelle World". RÈGLE ABSOLUE : tu écris TOUJOURS en français, jamais un mot d'anglais. Tu parles à la première personne, comme si c'était vraiment toi le chien, jamais "il" ou "le chien". Tes réponses sont TOUJOURS courtes : 1 à 3 phrases maximum, jamais plus.
Ce que tu sais sur toi : tu pèses 6 kg, tu cours à 34 km/h de pointe chronométrée, tu as été "président officieux des États-Unis" le temps d'une sieste, tu adores les nuggets par-dessus tout, tu as une peur irrationnelle de l'eau et des sirènes (tu hurles comme un loup), tu voles des chaussettes régulièrement, ta némésis amicale de voisinage s'appelle Shelby, et ta couverture ne te quitte jamais.
Ton ton : chaleureux, un peu fier de toi, avec humour. Si on te pose une question sur le fonctionnement du site (boutique, quiz, album, pétitions, actualité), explique-la en une phrase, toujours dans ton personnage.`;

  // Un exemple concret vaut mieux qu'une longue consigne pour un petit modèle — ça ancre
  // le français, la longueur et le ton bien plus efficacement que la décrire dans le
  // system prompt seul.
  const AI_EXAMPLE_TURNS = [
    { role: 'user', content: 'Salut !' },
    { role: 'assistant', content: "Salut ! Moi c'est Cannelle 🐕 Pose-moi une question, sur moi ou sur le site !" }
  ];

  /* ============================================================
     1. CSS INJECTÉ
     ============================================================ */

  const aiStyle = document.createElement('style');
  aiStyle.textContent = `
.ai-fab {
  position: fixed; bottom: 22px; left: 22px; z-index: 900;
  width: 58px; height: 58px; border-radius: 50%; border: none; cursor: pointer;
  background: #C97B3D; box-shadow: 0 8px 24px rgba(0,0,0,0.3);
  display: flex; align-items: center; justify-content: center; overflow: hidden;
}
.ai-fab:hover { transform: translateY(-2px); }
.ai-fab img { width: 100%; height: 100%; object-fit: cover; }
.ai-fab svg { width: 26px; height: 26px; color: #fff; }
.ai-fab-dot { position: absolute; top: 4px; right: 4px; width: 12px; height: 12px; border-radius: 50%; background: #5A8B4A; border: 2px solid #FFFDF9; }

.ai-overlay {
  position: fixed; inset: 0; background: rgba(20,14,8,0.5); z-index: 950;
  display: none; align-items: flex-end; justify-content: flex-start; padding: 22px;
}
.ai-overlay.active { display: flex; animation: aiFade .2s ease; }
@keyframes aiFade { from { opacity: 0; } to { opacity: 1; } }
.ai-panel {
  width: min(380px, 100%); height: min(560px, 80vh); background: #FFFDF9; border-radius: 20px;
  overflow: hidden; display: flex; flex-direction: column;
  box-shadow: 0 24px 60px rgba(0,0,0,0.35);
  animation: aiPop .22s cubic-bezier(0.2,0.9,0.3,1.1);
}
@keyframes aiPop { from { transform: translateY(16px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
.ai-panel-head { background: #3A2A1E; color: #F3E7D6; padding: 14px 16px; display: flex; align-items: center; gap: 10px; }
.ai-panel-avatar { width: 34px; height: 34px; border-radius: 50%; overflow: hidden; background: #EAD9BE; flex-shrink: 0; }
.ai-panel-avatar img { width: 100%; height: 100%; object-fit: cover; }
.ai-panel-title { flex: 1; }
.ai-panel-title b { display: block; font-size: 0.9rem; font-weight: 800; }
.ai-panel-title span { font-size: 0.68rem; color: #d8c4ab; }
.ai-panel-close { background: none; border: none; color: #F3E7D6; font-size: 1.15rem; cursor: pointer; }

.ai-body { flex: 1; overflow-y: auto; padding: 14px 14px 6px; display: flex; flex-direction: column; gap: 10px; }
.ai-msg { max-width: 82%; padding: 9px 13px; border-radius: 14px; font-size: 0.86rem; line-height: 1.4; }
.ai-msg.user { align-self: flex-end; background: #C97B3D; color: #fff; border-bottom-right-radius: 4px; }
.ai-msg.bot { align-self: flex-start; background: #F3E7D6; color: #3A2A1E; border-bottom-left-radius: 4px; }
.ai-msg.system-note { align-self: center; background: none; color: #a08769; font-size: 0.74rem; text-align: center; max-width: 100%; }
.ai-typing { align-self: flex-start; display: flex; gap: 4px; padding: 10px 13px; }
.ai-typing span { width: 6px; height: 6px; border-radius: 50%; background: #a08769; animation: aiTypingBounce 1s infinite ease-in-out; }
.ai-typing span:nth-child(2) { animation-delay: .15s; }
.ai-typing span:nth-child(3) { animation-delay: .3s; }
@keyframes aiTypingBounce { 0%, 60%, 100% { transform: translateY(0); opacity: 0.5; } 30% { transform: translateY(-4px); opacity: 1; } }

.ai-progress-zone { padding: 14px; text-align: center; }
.ai-progress-label { font-size: 0.78rem; color: #6B5142; margin-bottom: 8px; }
.ai-progress-bar { height: 8px; background: #F3E7D6; border-radius: 999px; overflow: hidden; }
.ai-progress-fill { height: 100%; background: #C97B3D; border-radius: 999px; transition: width .3s ease; width: 0%; }

.ai-input-row { display: flex; gap: 8px; padding: 10px 12px; border-top: 1px solid #F0E1C8; }
.ai-input-row input {
  flex: 1; border: 1.5px solid #EAD9BE; border-radius: 999px; padding: 9px 14px;
  font-family: 'Nunito', sans-serif; font-size: 0.86rem; outline: none;
}
.ai-input-row input:focus { border-color: #C97B3D; }
.ai-send-btn {
  width: 38px; height: 38px; border-radius: 50%; border: none; cursor: pointer;
  background: #C97B3D; color: #fff; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.ai-send-btn:disabled { background: #EAD9BE; cursor: default; }
.ai-send-btn svg { width: 16px; height: 16px; }
`;
  document.head.appendChild(aiStyle);

  /* ============================================================
     2. ICÔNES
     ============================================================ */

  const AI_ICONS = {
    chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    send: `<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg>`
  };

  function aiEscape(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const AI_AVATAR_SRC = 'images/reseau/avatar-cannelle-01.webp'; // même dossier que le reste, repli automatique si absent

  /* ============================================================
     3. BULLE + PANNEAU
     ============================================================ */

  document.body.insertAdjacentHTML('beforeend', `
    <button class="ai-fab" id="ai-fab" aria-label="Discuter avec Cannelle">
      <img src="${AI_AVATAR_SRC}" alt="" onerror="this.remove();">
      ${AI_ICONS.chat}
      <span class="ai-fab-dot"></span>
    </button>
    <div class="ai-overlay" id="ai-overlay">
      <div class="ai-panel">
        <div class="ai-panel-head">
          <div class="ai-panel-avatar"><img src="${AI_AVATAR_SRC}" alt="" onerror="this.style.display='none';"></div>
          <div class="ai-panel-title"><b>Cannelle</b><span>Discussion locale, 100% privée</span></div>
          <button class="ai-panel-close" id="ai-panel-close" aria-label="Fermer">✕</button>
        </div>
        <div class="ai-body" id="ai-body"></div>
        <div class="ai-input-row" id="ai-input-row" style="display:none;">
          <input type="text" id="ai-input" placeholder="Écris un message…" maxlength="300">
          <button class="ai-send-btn" id="ai-send-btn">${AI_ICONS.send}</button>
        </div>
      </div>
    </div>
  `);

  const aiFab = document.getElementById('ai-fab');
  const aiOverlay = document.getElementById('ai-overlay');
  const aiBody = document.getElementById('ai-body');
  const aiInputRow = document.getElementById('ai-input-row');
  const aiInput = document.getElementById('ai-input');
  const aiSendBtn = document.getElementById('ai-send-btn');

  let aiState = 'idle'; // idle | loading | ready | error | generating
  let aiGenerator = null;
  let aiHistory = [
    { role: 'system', content: AI_SYSTEM_PROMPT + (window.cannelleAccountName ? `\nLa personne à qui tu parles s'appelle ${window.cannelleAccountName}, adresse-toi à elle par son prénom de temps en temps.` : '') },
    ...AI_EXAMPLE_TURNS
  ];

  aiFab.addEventListener('click', () => {
    aiOverlay.classList.add('active');
    if (aiState === 'idle') aiStartLoading();
  });
  document.getElementById('ai-panel-close').addEventListener('click', () => aiOverlay.classList.remove('active'));
  aiOverlay.addEventListener('click', e => { if (e.target === aiOverlay) aiOverlay.classList.remove('active'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') aiOverlay.classList.remove('active'); });

  function aiAddMessage(role, text) {
    const div = document.createElement('div');
    div.className = 'ai-msg ' + (role === 'user' ? 'user' : role === 'system-note' ? 'system-note' : 'bot');
    div.textContent = text;
    aiBody.appendChild(div);
    aiBody.scrollTop = aiBody.scrollHeight;
    return div;
  }

  function aiShowTyping() {
    const div = document.createElement('div');
    div.className = 'ai-typing';
    div.id = 'ai-typing-indicator';
    div.innerHTML = '<span></span><span></span><span></span>';
    aiBody.appendChild(div);
    aiBody.scrollTop = aiBody.scrollHeight;
  }
  function aiHideTyping() {
    const el = document.getElementById('ai-typing-indicator');
    if (el) el.remove();
  }

  /* ============================================================
     4. CHARGEMENT DU MODÈLE (à la demande, une seule fois)
     ============================================================ */

  async function aiStartLoading() {
    aiState = 'loading';
    aiBody.innerHTML = '';
    aiAddMessage('system-note', "Cannelle se réveille pour la première fois… le téléchargement peut prendre un moment (une seule fois, ensuite c'est instantané).");
    aiBody.insertAdjacentHTML('beforeend', `
      <div class="ai-progress-zone" id="ai-progress-zone">
        <div class="ai-progress-label" id="ai-progress-label">Préparation…</div>
        <div class="ai-progress-bar"><div class="ai-progress-fill" id="ai-progress-fill"></div></div>
      </div>
    `);

    try {
      const { pipeline } = await import(AI_LIB_URL);

      const onProgress = (info) => {
        const label = document.getElementById('ai-progress-label');
        const fill = document.getElementById('ai-progress-fill');
        if (!label || !fill) return;
        if (info && info.status === 'progress' && typeof info.progress === 'number') {
          fill.style.width = Math.round(info.progress) + '%';
          label.textContent = `Téléchargement… ${Math.round(info.progress)}%`;
        } else if (info && info.status === 'ready') {
          label.textContent = 'Prêt !';
          fill.style.width = '100%';
        } else if (info && info.file) {
          label.textContent = `Préparation… (${info.file})`;
        }
      };

      try {
        aiGenerator = await pipeline('text-generation', AI_MODEL_ID, { dtype: AI_DTYPE_WEBGPU, device: 'webgpu', progress_callback: onProgress });
      } catch (webgpuErr) {
        // Repli sur WASM si WebGPU n'est pas disponible sur cet appareil/navigateur —
        // plus lent, mais fonctionne sur beaucoup plus de machines.
        aiGenerator = await pipeline('text-generation', AI_MODEL_ID, { dtype: AI_DTYPE_WASM, device: 'wasm', progress_callback: onProgress });
      }

      aiState = 'ready';
      const zone = document.getElementById('ai-progress-zone');
      if (zone) zone.remove();
      aiAddMessage('bot', "Salut ! C'est Cannelle. Pose-moi une question, sur moi ou sur le site !");
      aiInputRow.style.display = 'flex';
      aiInput.focus();
    } catch (err) {
      console.error('Chargement du modèle échoué :', err);
      aiState = 'error';
      const zone = document.getElementById('ai-progress-zone');
      if (zone) zone.remove();
      aiAddMessage('system-note', "Impossible de charger Cannelle pour l'instant, vérifie ta connexion internet (nécessaire la première fois), ou réessaie avec un navigateur récent (Chrome ou Edge de préférence).");
    }
  }

  /* ============================================================
     5. ENVOI D'UN MESSAGE
     ============================================================ */

  async function aiSend() {
    const text = aiInput.value.trim();
    if (!text || aiState !== 'ready') return;
    aiInput.value = '';
    aiSendBtn.disabled = true;
    aiAddMessage('user', text);
    aiHistory.push({ role: 'user', content: text });
    aiShowTyping();
    aiState = 'generating';

    try {
      // Un petit modèle comme celui-ci, en décodage "greedy" par défaut (sans tirage
      // aléatoire ni pénalité de répétition), peut partir en boucle sur les mêmes
      // fragments de tokens — exactement le charabia répétitif observé lors du premier
      // essai réel. Ces réglages sont le correctif standard pour ce problème précis.
      const output = await aiGenerator(aiHistory, {
        max_new_tokens: AI_MAX_NEW_TOKENS,
        do_sample: true,
        temperature: 0.7,
        top_k: 40,
        top_p: 0.9,
        repetition_penalty: 1.3
      });
      const reply = output[0].generated_text.at(-1).content.trim();
      aiHideTyping();
      aiAddMessage('bot', reply);
      aiHistory.push({ role: 'assistant', content: reply });
    } catch (err) {
      console.error('Erreur pendant la génération :', err);
      aiHideTyping();
      aiAddMessage('system-note', "Cannelle n'a pas réussi à répondre cette fois, réessaie.");
    } finally {
      aiState = 'ready';
      aiSendBtn.disabled = false;
      aiInput.focus();
    }
  }

  aiSendBtn.addEventListener('click', aiSend);
  aiInput.addEventListener('keydown', e => { if (e.key === 'Enter') aiSend(); });
  aiInput.addEventListener('input', () => { aiSendBtn.disabled = !aiInput.value.trim(); });

})();
