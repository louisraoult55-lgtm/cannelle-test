/* ============================================================
   CANNELLE WORLD — MENU PROFIL
   Fichier 100% autonome : injecte sa propre icône (en haut à
   droite, à côté de la messagerie) et son propre panneau —
   Profil, Commandes, Abonnement, Paramètres, FAQ, Aide/Contact,
   Mentions légales.
   index.html et style.css n'ont jamais besoin d'être modifiés.

   Dépend de account.js (pour le pseudo/date de naissance),
   commande.js (historique des commandes), boutique.js (suivi de
   colis des commandes boutique, via ses ponts cannelleRenderOrdersInto
   / cannelleOrdersAttentionCount) et pubs.js (statut de
   l'abonnement Cannelle World Plus, via son pont cannellePubsIsSubscribed/
   Subscribe/Unsubscribe), mais reste fonctionnel même si l'un
   d'eux manque, juste avec moins d'informations à afficher.
   ============================================================ */

(function () {
  'use strict';

  const AC_KEY = 'cannelleAccount'; // même clé que account.js
  const CM_ORDERS_KEY = 'cannelleOrders'; // même clé que commande.js

  const FAQ_ITEMS = [
    { q: "C'est quoi Cannelle World ?", a: "Le monde de Cannelle : une ville à faire grandir, des jeux, un album de cartes à collectionner, un quiz, une boutique, des pétitions, son réseau et son journal. Tout est fait maison, rien que pour toi." },
    { q: "Comment je gagne des Nuggets ?", a: "En jouant : quiz, Triomino, objets cachés de la maison de Cannelle, défis, pétitions signées, articles du journal, publications du réseau, bonus du jour… Cannelle en glisse aussi parfois en cadeau dans ses messages." },
    { q: "À quoi servent les Nuggets ?", a: "À améliorer les bâtiments de la ville, à acheter des packs de boosters à la Grande Roue, à faire des achats dans la boutique, à commander une personnalisation, à débloquer les grands jeux de la Salle de jeux, et à t'occuper de Cannelle." },
    { q: "Comment j'obtiens des cartes pour l'album ?", a: "Les cartes sortent uniquement des boosters, qui s'ouvrent à la Grande Roue. Tu as un booster gratuit chaque jour, et il te donne une carte que tu n'as pas encore (sauf les Légendaires : elles se méritent, au hasard des boosters ou à l'atelier). Tu peux aussi acheter des packs avec tes Nuggets, et Cannelle offre des boosters avec certains défis et certains messages." },
    { q: "Je suis tombée sur une carte que j'avais déjà, c'est perdu ?", a: "Non : un doublon se transforme en fragments. À l'atelier de l'album, les fragments permettent de fabriquer la carte de ton choix qui te manque (80 pour une commune, 160 pour une rare, 320 pour une épique, 800 pour une légendaire), ou de rendre brillante une carte que tu as déjà." },
    { q: "C'est quoi l'Arène ?", a: "Un jeu de combat avec les cartes de ton album. Chaque victoire rapporte des fragments pour l'atelier, dans la limite de 2 victoires et 2 défaites récompensées par jour. Après, tu peux continuer à jouer pour le plaisir." },
    { q: "Comment marchent les défis ?", a: "Il y en a trois sortes : les défis du jour et le défi de la semaine, qui se renouvellent, et les défis permanents, avec des paliers à atteindre une seule fois. Une fois un palier atteint, pense à réclamer ta récompense : Nuggets, et parfois des boosters." },
    { q: "Qu'y a-t-il dans la vieille cabane ?", a: "Mystère… La trappe est fermée à clé, et Cannelle garde la clé bien cachée. Il ne la donnera qu'à quelqu'un qui aura terminé tout Cannelle World." },
    { q: "Est-ce que je risque de perdre ma progression ?", a: "Ta progression s'enregistre automatiquement à chaque action. Tu peux aussi en exporter une copie de secours depuis Paramètres, rubrique Ma sauvegarde." },
    { q: "Mes achats en boutique ou mes commandes sont-ils réels ?", a: "Non, tout est fictif et gratuit, y compris les paiements par carte. Rien n'est jamais réellement facturé nulle part." }
  ];

  const psStyle = document.createElement('style');
  psStyle.textContent = `
.ps-fab {
  position: fixed; top: 18px; right: 70px; z-index: 850;
  width: 44px; height: 44px; border-radius: 50%; border: none; cursor: pointer;
  background: #FFFDF9; box-shadow: 0 6px 18px rgba(0,0,0,0.18);
  display: flex; align-items: center; justify-content: center; color: #3A2A1E;
}
.ps-fab:hover { transform: translateY(-2px); }
.ps-fab svg { width: 20px; height: 20px; }
.ps-fab-dot { position: absolute; top: 3px; right: 3px; width: 11px; height: 11px; border-radius: 50%; background: #C0392B; box-shadow: 0 0 0 2px #FFFDF9; display: none; }
.ps-fab-dot.on { display: block; animation: psDotPulse 1.6s ease-in-out infinite; }
@keyframes psDotPulse { 50% { transform: scale(1.25); } }
.ps-menu-badge { background: #C0392B; color: #fff; font-size: .66rem; font-weight: 800; border-radius: 999px; padding: 2px 8px; margin-left: 8px; }

.ps-overlay {
  position: fixed; inset: 0; background: rgba(20,14,8,0.5); z-index: 940;
  display: none; align-items: flex-start; justify-content: flex-end; padding: 18px;
}
.ps-overlay.active { display: flex; animation: psFade .2s ease; }
@keyframes psFade { from { opacity: 0; } to { opacity: 1; } }
.ps-panel {
  width: min(340px, 100%); max-height: min(560px, 82vh); background: #FFFDF9; border-radius: 18px;
  overflow-y: auto; margin-top: 54px;
  box-shadow: 0 24px 60px rgba(0,0,0,0.3);
  animation: psPop .2s cubic-bezier(0.2,0.9,0.3,1.1);
}
@keyframes psPop { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
.ps-panel-head { padding: 16px 18px; border-bottom: 1px solid #F0E1C8; display: flex; justify-content: space-between; align-items: center; }
.ps-panel-head h2 { font-size: 0.98rem; font-weight: 800; color: #3A2A1E; }
.ps-panel-close { background: none; border: none; font-size: 1.1rem; cursor: pointer; color: #a08769; }

.ps-menu-item {
  display: flex; align-items: center; gap: 12px; padding: 14px 18px; cursor: pointer;
  border-bottom: 1px solid #F7EEDF; font-family: 'Nunito', sans-serif; font-weight: 700; font-size: 0.9rem; color: #3A2A1E;
}
.ps-menu-item:hover { background: #FBF5EA; }
.ps-menu-item svg { width: 18px; height: 18px; color: #C97B3D; flex-shrink: 0; }
.ps-menu-item span.ps-chevron { margin-left: auto; color: #cbb491; }

.ps-back-link { display: inline-flex; align-items: center; gap: 6px; margin: 16px 18px 4px; background: none; border: none; cursor: pointer; font-family: 'Nunito', sans-serif; font-weight: 700; font-size: 0.78rem; color: #a08769; }
.ps-back-link:hover { color: #8B5A2B; text-decoration: underline; }
.ps-back-link svg { width: 14px; height: 14px; }

.ps-body { padding: 6px 18px 20px; }
.ps-field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 14px; }
.ps-field label { font-size: 0.76rem; font-weight: 800; color: #6B5142; }
.ps-field input, .ps-field select {
  font-family: 'Nunito', sans-serif; font-size: 0.88rem; padding: 10px 12px;
  border: 1.5px solid #EAD9BE; border-radius: 10px; background: #FFFDF9; color: #3A2A1E;
}
.ps-field input:disabled { background: #F7EEDF; color: #8a7261; }
.ps-field input:focus { outline: none; border-color: #C97B3D; }
.ps-save-btn {
  width: 100%; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.88rem;
  background: #C97B3D; color: #FFFDF9; border: none; border-radius: 12px; padding: 11px; cursor: pointer; margin-top: 4px;
}
.ps-save-btn:hover { background: #B8691F; }
.ps-save-note { font-size: 0.74rem; color: #3A5A2E; font-weight: 800; margin-top: 8px; min-height: 16px; }
.ps-logout-btn {
  width: 100%; font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.86rem;
  background: #F5E0DA; color: #6B3320; border: none; border-radius: 12px; padding: 11px; cursor: pointer; margin-top: 18px;
}
.ps-logout-btn:hover { background: #F0D0C7; }

.ps-order-item { border: 1.5px solid #F0E1C8; border-radius: 12px; padding: 12px 14px; margin-bottom: 10px; }
.ps-order-title { font-weight: 800; font-size: 0.86rem; color: #3A2A1E; margin-bottom: 3px; }
.ps-order-meta { font-size: 0.74rem; color: #a08769; }
.ps-empty-note { font-size: 0.84rem; color: #a08769; text-align: center; padding: 20px 0; }

.ps-faq-item { border-bottom: 1px solid #F7EEDF; }
.ps-faq-q { padding: 13px 0; cursor: pointer; font-weight: 800; font-size: 0.86rem; color: #3A2A1E; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.ps-faq-a { font-size: 0.84rem; color: #6B5142; line-height: 1.5; padding: 0 0 13px; display: none; }
.ps-faq-item.open .ps-faq-a { display: block; }
.ps-faq-chevron { transition: transform .2s ease; flex-shrink: 0; color: #a08769; }
.ps-faq-item.open .ps-faq-chevron { transform: rotate(180deg); }
`;
  document.head.appendChild(psStyle);

  const PS_ICONS = {
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/></svg>`,
    box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M3 8l9-5 9 5-9 5-9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></svg>`,
    help: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.6-2.5 2-2.5 4"/><circle cx="12" cy="17" r="0.6" fill="currentColor" stroke="none"/></svg>`,
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M15 5 6 14l9 9"/></svg>`,
    chevron: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M9 6l6 6-6 6"/></svg>`,
    chevronDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M6 9l6 6 6-6"/></svg>`,
    settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.04 1.56V21a2 2 0 0 1-4 0v-.09A1.7 1.7 0 0 0 9 19.35a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.65 15a1.7 1.7 0 0 0-1.56-1.04H3a2 2 0 0 1 0-4h.09A1.7 1.7 0 0 0 4.65 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06A2 2 0 1 1 7.08 4.24l.06.06A1.7 1.7 0 0 0 9 4.65a1.7 1.7 0 0 0 1.04-1.56V3a2 2 0 0 1 4 0v.09A1.7 1.7 0 0 0 15 4.65a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.35 9c.13.63.6 1.16 1.56 1.56H21a2 2 0 0 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.04z"/></svg>`,
    contact: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 9.7a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2z"/></svg>`,
    legal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M12 3v18M5 8l-3 6a3.5 3.5 0 0 0 6.5 0l-3-6zM19 8l-3 6a3.5 3.5 0 0 0 6.5 0l-3-6zM5 8h14M9 3h6"/></svg>`,
    subscription: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/></svg>`
  };

  function psEscape(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function psLoadAccount() {
    try { const v = localStorage.getItem(AC_KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function psLoadOrders() {
    try { return JSON.parse(localStorage.getItem(CM_ORDERS_KEY) || '[]'); } catch (e) { return []; }
  }

  document.body.insertAdjacentHTML('beforeend', `
    <button class="ps-fab" id="ps-fab" aria-label="Mon compte">${PS_ICONS.user}<span class="ps-fab-dot" id="ps-fab-dot"></span></button>
    <div class="ps-overlay" id="ps-overlay"><div class="ps-panel" id="ps-panel"></div></div>
  `);

  const psFab = document.getElementById('ps-fab');
  const psOverlay = document.getElementById('ps-overlay');
  const psPanel = document.getElementById('ps-panel');

  psFab.addEventListener('click', () => { psRenderMenu(); psOverlay.classList.add('active'); });

  // Pastille rouge quand un colis de la boutique est livré et attend d'être ouvert
  function psAttention() {
    return typeof window.cannelleOrdersAttentionCount === 'function' ? window.cannelleOrdersAttentionCount() : 0;
  }
  function psRefreshDot() {
    const dot = document.getElementById('ps-fab-dot');
    if (dot) dot.classList.toggle('on', psAttention() > 0);
  }
  setTimeout(psRefreshDot, 1500);
  setInterval(psRefreshDot, 10000);
  window.addEventListener('cannelle-orders-changed', psRefreshDot);
  psOverlay.addEventListener('click', e => { if (e.target === psOverlay) psOverlay.classList.remove('active'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') psOverlay.classList.remove('active'); });

  /* ============================================================
     MENU PRINCIPAL
     ============================================================ */

  function psRenderMenu() {
    psPanel.innerHTML = `
      <div class="ps-panel-head"><h2>Mon compte</h2><button class="ps-panel-close" id="ps-panel-close">✕</button></div>
      <div class="ps-menu-item" data-ps-go="profil">${PS_ICONS.user}<span>Mon profil</span><span class="ps-chevron">${PS_ICONS.chevron}</span></div>
      <div class="ps-menu-item" data-ps-go="progression">${PS_ICONS.box}<span>Mon espace et ma progression</span><span class="ps-chevron">${PS_ICONS.chevron}</span></div>
      <div class="ps-menu-item" data-ps-go="commandes">${PS_ICONS.box}<span>Mes commandes${psAttention() ? `<span class="ps-menu-badge">${psAttention()} colis à ouvrir</span>` : ''}</span><span class="ps-chevron">${PS_ICONS.chevron}</span></div>
      <div class="ps-menu-item" data-ps-go="abonnement">${PS_ICONS.subscription}<span>Abonnement</span><span class="ps-chevron">${PS_ICONS.chevron}</span></div>
      <div class="ps-menu-item" data-ps-go="parametres">${PS_ICONS.settings}<span>Paramètres</span><span class="ps-chevron">${PS_ICONS.chevron}</span></div>
      <div class="ps-menu-item" data-ps-go="contact">${PS_ICONS.help}<span>Aide et contact</span><span class="ps-chevron">${PS_ICONS.chevron}</span></div>
      <div class="ps-menu-item" data-ps-go="about">${PS_ICONS.legal}<span>À propos et mentions</span><span class="ps-chevron">${PS_ICONS.chevron}</span></div>
    `;
    document.getElementById('ps-panel-close').addEventListener('click', () => psOverlay.classList.remove('active'));
    psPanel.querySelectorAll('[data-ps-go]').forEach(el => {
      el.addEventListener('click', () => psGoTo(el.dataset.psGo));
    });
  }

  function psGoTo(dest) {
    // « FAQ » et « Aide et contact » : le grand centre d'aide (aide-faq.js). Sans lui, les anciennes pages restent.
    if ((dest === 'faq' || dest === 'contact') && window.CannelleAide?.ouvrir) { psOverlay.classList.remove('active'); window.CannelleAide.ouvrir(); return; }
    if (dest === 'progression') { psOverlay.classList.remove('active'); window.cannelleOpenWorldSpace?.(); }
    else if (dest === 'profil') psRenderProfil();
    else if (dest === 'commandes') psRenderCommandes();
    else if (dest === 'abonnement') psRenderAbonnement();
    else if (dest === 'parametres') psRenderParametres();
    else if (dest === 'contact') psRenderContact();
    else if (dest === 'legal') psRenderLegal();
    else if (dest === 'about') { psPanel.innerHTML=psBackButton()+'<div class="ps-body"></div>'; psWireBack(); window.CannelleIdentity?.mountAbout(psPanel.querySelector('.ps-body')); }
    else psRenderFaq();
  }

  // Pont utilisé par footer.js, pour ouvrir directement une section précise depuis un
  // lien du pied de page (FAQ, Contact, Mentions légales) sans dupliquer ce contenu.
  window.cannelleOpenProfileSection = function (section) {
    psOverlay.classList.add('active');
    psGoTo(section);
  };

  function psBackButton() {
    return `<button class="ps-back-link" id="ps-back-to-menu">${PS_ICONS.back} Retour</button>`;
  }
  function psWireBack() {
    document.getElementById('ps-back-to-menu').addEventListener('click', psRenderMenu);
  }

  /* ============================================================
     MON PROFIL
     ============================================================ */

  function psRenderProfil() {
    const account = psLoadAccount();
    if (!account) {
      psPanel.innerHTML = `${psBackButton()}<div class="ps-body"><p class="ps-empty-note">Aucun compte trouvé sur cet appareil.</p></div>`;
      psWireBack();
      return;
    }
    const ownedTitles = typeof window.cannelleGetOwnedTitles === 'function' ? window.cannelleGetOwnedTitles() : [];
    const PS_TITLE_LABELS = { 'titre-chanceuse': 'Chanceuse ✨' }; // à compléter si de nouveaux titres sont ajoutés au Tirage
    let activeTitle = null;
    try { activeTitle = localStorage.getItem('cannelleDrawActiveTitle'); } catch (e) { /* silencieux */ }

    psPanel.innerHTML = `
      ${psBackButton()}
      <div class="ps-body">
        <div class="cw-avatar-preview" data-player-avatar role="img" aria-label="Ton avatar actuel"></div>
        <button type="button" class="ps-save-btn" id="ps-personalize">Personnaliser mon profil</button>
        <div class="ps-field"><label>Pseudo (comment Cannelle t'appelle)</label><input id="ps-f-pseudo" value="${psEscape(account.pseudo || '')}"></div>
        <div class="ps-field"><label>Email</label><input type="email" id="ps-f-email" value="${psEscape(account.email || '')}" placeholder="Pas encore renseigné"></div>
        <div class="ps-field"><label>Date de naissance</label><input value="${psEscape(account.naissance || '')}" disabled></div>
        ${ownedTitles.length ? `
        <div class="ps-field"><label>Titre (gagné au Tirage)</label>
          <select id="ps-f-title">
            <option value="">Aucun</option>
            ${ownedTitles.map(k => `<option value="${k}" ${activeTitle === k ? 'selected' : ''}>${psEscape(PS_TITLE_LABELS[k] || k)}</option>`).join('')}
          </select>
        </div>` : ''}
        <button class="ps-save-btn" id="ps-save-btn">Enregistrer</button>
        <div class="ps-save-note" id="ps-save-note"></div>
        <button class="ps-logout-btn" id="ps-logout-btn">Se déconnecter</button>
      </div>
    `;
    psWireBack();

    window.CannelleIdentity?.sync();
    document.getElementById('ps-personalize').addEventListener('click', () => {
      // Keep the profile nodes and their listeners: unsaved edits survive the round trip.
      const profileNodes = [...psPanel.childNodes];
      psPanel.innerHTML = '<button type="button" class="ps-back-link" id="ps-back-profile">'+PS_ICONS.back+' Retour au profil</button><div class="ps-body"></div>';
      window.CannelleIdentity?.mountAvatar(psPanel.querySelector('.ps-body'));
      document.getElementById('ps-back-profile').addEventListener('click', () => {
        psPanel.replaceChildren(...profileNodes);
        window.CannelleIdentity?.sync();
        document.getElementById('ps-personalize').focus();
      });
      document.getElementById('ps-back-profile').focus();
    });

    document.getElementById('ps-save-btn').addEventListener('click', () => {
      const pseudo = document.getElementById('ps-f-pseudo').value.trim();
      const email = document.getElementById('ps-f-email').value.trim();
      const note = document.getElementById('ps-save-note');
      if (!pseudo) { note.textContent = 'Le pseudo ne peut pas être vide.'; note.style.color = '#C25B2A'; return; }
      account.pseudo = pseudo;
      account.email = email;
      try { localStorage.setItem(AC_KEY, JSON.stringify(account)); } catch (e) { /* silencieux */ }
      window.cannelleAccountName = pseudo;
      const titleSelect = document.getElementById('ps-f-title');
      if (titleSelect) {
        try {
          if (titleSelect.value) localStorage.setItem('cannelleDrawActiveTitle', titleSelect.value);
          else localStorage.removeItem('cannelleDrawActiveTitle');
        } catch (e) { /* silencieux */ }
      }
      note.textContent = 'Enregistré !';
      note.style.color = '#3A5A2E';
    });

    document.getElementById('ps-logout-btn').addEventListener('click', () => {
      if (!confirm("Se déconnecter va effacer ton pseudo et ta date de naissance de cet appareil, il faudra recréer un compte à la prochaine visite. Ta progression (Nuggets, photos débloquées, etc.) n'est PAS affectée. Continuer ?")) return;
      try { localStorage.removeItem(AC_KEY); } catch (e) { /* silencieux */ }
      location.reload();
    });
  }

  /* ============================================================
     MES COMMANDES
     ============================================================ */

  function psRenderCommandes() {
    const orders = psLoadOrders();
    psPanel.innerHTML = `
      ${psBackButton()}
      <div class="ps-body" id="ps-orders-body"></div>
    `;
    psWireBack();
    const body = document.getElementById('ps-orders-body');
    // Suivi de colis complet fourni par boutique.js (statuts en temps réel)
    if (typeof window.cannelleRenderOrdersInto === 'function') {
      window.cannelleRenderOrdersInto(body, { onOpen: () => psOverlay.classList.remove('active') });
      psRefreshDot();
      return;
    }
    if (!orders.length) {
      body.innerHTML = `<p class="ps-empty-note">Aucune commande pour l'instant.</p>`;
      return;
    }
    body.innerHTML = orders.slice().reverse().map(o => `
      <div class="ps-order-item">
        <div class="ps-order-title">${psEscape(o.label)}</div>
        <div class="ps-order-meta">${psEscape(o.payLabel)} · ${new Date(o.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
      </div>
    `).join('');
  }

  /* ============================================================
     ABONNEMENT
     Liste le ou les abonnements disponibles (pour l'instant : l'offre
     "Cannelle World Plus" de pubs.js) avec leur statut, et permet de résilier ou
     de se réabonner directement depuis ici. S'appuie sur le pont
     exposé par pubs.js (cannellePubsIsSubscribed / Subscribe /
     Unsubscribe / CostPerDay) — reste fonctionnel avec un message
     d'attente si ce fichier n'est pas chargé.
     ============================================================ */

  function psRenderAbonnement() {
    psPanel.innerHTML = `
      ${psBackButton()}
      <div class="ps-body" id="ps-abo-body"></div>
    `;
    psWireBack();
    psRefreshAbonnement();
  }

  function psRefreshAbonnement(noteText, noteColor) {
    const body = document.getElementById('ps-abo-body');
    if (!body) return;

    if (typeof window.cannellePubsIsSubscribed !== 'function') {
      body.innerHTML = `<p class="ps-empty-note">Aucun abonnement disponible pour l'instant.</p>`;
      return;
    }

    const subscribed = window.cannellePubsIsSubscribed();
    const cost = window.cannellePubsCostPerDay || 50;

    body.innerHTML = `
      <div class="ps-order-item">
        <div class="ps-order-title">Cannelle World Plus</div>
        <div class="ps-order-meta">${cost} Nuggets / jour · ${subscribed ? 'Actif ✅' : 'Inactif'}</div>
      </div>
      <button class="${subscribed ? 'ps-logout-btn' : 'ps-save-btn'}" id="ps-abo-toggle-btn" style="margin-top:6px;">
        ${subscribed ? 'Résilier l\u2019abonnement' : `Se réabonner (${cost} Nuggets/jour)`}
      </button>
      <div class="ps-save-note" id="ps-abo-note" style="color:${noteColor || ''}">${noteText || ''}</div>
    `;

    document.getElementById('ps-abo-toggle-btn').addEventListener('click', () => {
      if (window.cannellePubsIsSubscribed()) {
        window.cannellePubsUnsubscribe();
        psRefreshAbonnement('Abonnement résilié, les publicités sont de retour.', '#C25B2A');
      } else {
        const ok = window.cannellePubsSubscribe();
        if (!ok) {
          const balance = window.cannelleGetNuggets ? window.cannelleGetNuggets() : 0;
          psRefreshAbonnement(`Il te manque ${(cost - balance).toLocaleString('fr-FR')} Nuggets pour t'abonner.`, '#C25B2A');
          return;
        }
        psRefreshAbonnement('Abonnement activé, publicités retirées !', '#3A5A2E');
      }
    });
  }

  /* ============================================================
     FAQ
     ============================================================ */

  function psRenderFaq() {
    psPanel.innerHTML = `
      ${psBackButton()}
      <div class="ps-body" id="ps-faq-body"></div>
    `;
    psWireBack();
    const body = document.getElementById('ps-faq-body');
    body.innerHTML = FAQ_ITEMS.map((item, i) => `
      <div class="ps-faq-item" data-ps-faq="${i}">
        <div class="ps-faq-q">${psEscape(item.q)}<span class="ps-faq-chevron">${PS_ICONS.chevronDown}</span></div>
        <div class="ps-faq-a">${psEscape(item.a)}</div>
      </div>
    `).join('');
    body.querySelectorAll('.ps-faq-q').forEach(q => {
      q.addEventListener('click', () => q.parentElement.classList.toggle('open'));
    });
  }

  /* ============================================================
     PARAMÈTRES
     ============================================================ */

  function psRenderParametres() {
    psPanel.innerHTML = `
      ${psBackButton()}
      <div class="ps-body">
        <p style="font-size:0.86rem; color:#6B5142; line-height:1.5; margin-bottom:16px;">
          Ça efface tes Nuggets, tes photos débloquées, tes signatures de pétition, tes scores de quiz et tout le reste de ta progression sur cet appareil. Ton compte (pseudo, âge) n'est pas touché, utilise "Se déconnecter" dans Mon profil pour ça.
        </p>
        <button class="ps-logout-btn" id="ps-reset-btn">🗑️ Réinitialiser ma progression</button>
      </div>
    `;
    psWireBack();
    window.CannelleIdentity?.mountSettings(psPanel.querySelector('.ps-body'));
    window.CannelleBarre?.mountSettings(psPanel.querySelector('.ps-body'));
    window.CannelleBackup.mountSettings(psPanel.querySelector('.ps-body'));
    document.getElementById('ps-reset-btn').addEventListener('click', () => {
      if (!confirm("Vraiment tout effacer ? Nuggets, photos débloquées, pétitions signées, scores de quiz, messages lus... tout repart de zéro. Cette action ne peut pas être annulée.")) return;
      window.CannelleBackup.resetProgress();
      location.reload();
    });
  }

  /* ============================================================
     AIDE / CONTACT
     ============================================================ */

  function psRenderContact() {
    psPanel.innerHTML = `
      ${psBackButton()}
      <div class="ps-body">
        <p style="font-size:0.88rem; color:#3A2A1E; line-height:1.6; margin-bottom:16px;">
          Une question, un souci sur le site ? Cannelle (ou plutôt son service technique, qui n'aboie pas trop) est joignable ici :
        </p>
        <div class="ps-order-item">📞 <a href="tel:+33666435500" style="color:#3A2A1E; text-decoration:none;">06 66 43 55 00</a></div>
        <div class="ps-order-item">✉️ <a href="mailto:cannelleworld@gmail.com" style="color:#3A2A1E; text-decoration:none;">cannelleworld@gmail.com</a></div>
        <div class="ps-order-item">🕐 Du lundi au dimanche, de la sieste du matin à la sieste du soir.</div>
      </div>
    `;
    psWireBack();
  }

  /* ============================================================
     MENTIONS LÉGALES
     ============================================================ */

  function psRenderLegal() {
    psPanel.innerHTML = `
      ${psBackButton()}
      <div class="ps-body">
        <div style="font-size:0.82rem; color:#4A3628; line-height:1.65;">
          <p style="margin-bottom:12px;"><b>Éditeur du site</b><br>Cannelle World est un site personnel, non commercial, créé pour une seule personne au monde. Toute ressemblance avec un vrai site officiel est purement assumée.</p>
          <p style="margin-bottom:12px;"><b>Directeur de la publication</b><br>Cannelle (chihuahua, 6 kg), assisté d'un humain qui tape beaucoup plus vite que lui.</p>
          <p style="margin-bottom:12px;"><b>Hébergement</b><br>Ce site ne vit sur aucun serveur, il tourne entièrement en local, sur l'ordinateur qui l'ouvre. Le seul "hébergeur", c'est ce disque dur.</p>
          <p style="margin-bottom:12px;"><b>Propriété intellectuelle</b><br>Toutes les bêtises, chaussettes volées et hurlements reproduits sur ce site restent la propriété exclusive de Cannelle.</p>
          <p><b>Données personnelles</b><br>Rien de ce que tu fais ici ne quitte jamais ton navigateur, aucune donnée n'est transmise, vendue, ni même envoyée où que ce soit.</p>
        </div>
      </div>
    `;
    psWireBack();
  }

})();
