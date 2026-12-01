/* ============================================================
   CANNELLE WORLD — NUGGETS (monnaie fictive du site)
   Fichier 100% autonome : injecte son propre compteur dans la
   barre de navigation, et expose une petite API globale pour que
   les autres fichiers (quiz.js, petition.js, blog.js, social.js,
   les jeux...) puissent en attribuer.
   index.html et style.css n'ont jamais besoin d'être modifiés.

   Doit être chargé AVANT les fichiers qui attribuent des Nuggets
   (voir l'ordre des <script> dans index.html) pour que l'API soit
   déjà prête quand ils en ont besoin.

   ------------------------------------------------------------
   API GLOBALE (utilisable depuis n'importe quel autre fichier) :
     window.cannelleEarnNuggets(montant, raison)
       Ajoute des Nuggets, affiche un petit toast, met à jour le
       compteur visible. "raison" est juste le texte affiché,
       ex. "Quiz complété".
     window.cannelleSpendNuggets(montant)
       Retire des Nuggets si le solde est suffisant. Renvoie true
       si la dépense a bien eu lieu, false sinon (solde insuffisant
       — ne débite JAMAIS dans ce cas).
     window.cannelleGetNuggets()
       Renvoie le solde actuel (nombre).
   ============================================================ */

(function () {
  'use strict';

  const NG_KEY = 'cannelleNuggets';

  let ngBalance = 0;
  try {
    const saved = localStorage.getItem(NG_KEY);
    if (saved !== null) ngBalance = parseInt(saved, 10) || 0;
  } catch (e) { /* stockage indisponible : solde en mémoire seulement */ }

  const NG_ATOMIC_KEY='cannelleWalletAtomicV1';
  function ngWallet() {
    const raw=localStorage.getItem(NG_ATOMIC_KEY);
    if(raw!==null){const s=JSON.parse(raw);if(!s||!Number.isSafeInteger(s.balance)||s.balance<0||!s.receipts||typeof s.receipts!=='object')throw new Error('wallet invalid');return s;}
    const value=Number(localStorage.getItem(NG_KEY)||0);
    if(!Number.isFinite(value)||value<0)throw new Error('legacy wallet invalid');
    return {balance:Math.floor(value),receipts:{}};
  }
  function ngRefresh(){try{ngBalance=ngWallet().balance;return true;}catch(_){return false;}}
  function ngStore(s){
    try{localStorage.setItem(NG_ATOMIC_KEY,JSON.stringify(s));}catch(_){return false;}
    ngBalance=s.balance;
    try{localStorage.setItem(NG_KEY,String(ngBalance));}catch(_){}
    return true;
  }
  window.addEventListener('storage',e=>{if(e.key===NG_KEY||e.key===NG_ATOMIC_KEY){ngRefresh();ngRenderCounter(false);}});
  function ngSave(){try{const s=ngWallet();s.balance=ngBalance;return ngStore(s);}catch(_){return false;}}
  ngRefresh();
  // Balance and receipt are committed together. Replaying an ID never debits/credits twice.
  window.cannelleTransactNuggets=function(id,delta,metadata){
    if(typeof id!=='string'||!id.startsWith('editorial-v2:')||!Number.isSafeInteger(delta)||delta===0)return {ok:false,error:'invalid'};
    let s;try{s=ngWallet();}catch(_){return {ok:false,error:'storage'};}
    if(s.receipts[id])return {ok:true,duplicate:true,receipt:s.receipts[id]};
    if(s.balance+delta<0)return {ok:false,error:'funds'};
    if(!Number.isSafeInteger(s.balance+delta))return {ok:false,error:'invalid'};
    const receipt={delta,metadata:metadata||{},at:Date.now()};s.balance+=delta;s.receipts[id]=receipt;
    if(!ngStore(s))return {ok:false,error:'storage'};
    try{ngRenderCounter(delta<0);ngToast(delta>0?'+'+delta+' Nuggets · remboursement':delta+' Nuggets · achat');}catch(_){}
    window.dispatchEvent(new CustomEvent('cannelle:wallet-changed'));
    return {ok:true,receipt};
  };
  window.cannelleGetNuggetReceipt=function(id){try{return ngWallet().receipts[id]||null;}catch(_){return null;}};

  const NG_ICON = '<img class="ng-gold" src="images/currency/nugget-gold.webp" width="26" height="26" alt="" draggable="false">';

  const ngStyle = document.createElement('style');
  ngStyle.textContent = `
.ng-counter {
  display: inline-flex; align-items: center; gap: 6px;
  background: #F7EEDF; border-radius: 999px; padding: 6px 14px;
  font-family: 'Nunito', sans-serif; font-weight: 800; font-size: 0.86rem; color: #6B4423;
  margin-left: 12px;
}
.ng-counter svg { width: 16px; height: 16px; flex-shrink: 0; }
.ng-counter.ng-bump { animation: ngBump .35s ease; }
@keyframes ngBump { 0% { transform: scale(1); } 40% { transform: scale(1.15); } 100% { transform: scale(1); } }

.ng-toast-zone {
  position: fixed; top: 90px; left: 50%; transform: translateX(-50%);
  z-index: 100020; display: flex; flex-direction: column; gap: 8px; align-items: center;
  pointer-events: none;
}
.ng-toast {
  background: #3A2A1E; color: #F3E7D6; font-family: 'Nunito', sans-serif;
  font-weight: 800; font-size: 0.86rem; padding: 12px 20px; border-radius: 999px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.3); display: inline-flex; align-items: center; gap: 10px;
  animation: ngToastIn .3s cubic-bezier(0.2,0.9,0.3,1.2);
}
.ng-toast svg { width: 16px; height: 16px; flex-shrink: 0; }
.ng-toast.leaving { animation: ngToastOut .3s ease forwards; }
@keyframes ngToastIn { from { transform: translateY(-16px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
@keyframes ngToastOut { to { transform: translateY(-16px); opacity: 0; } }

@media (max-width: 720px) {
  .ng-counter { margin-left: 0; margin-top: 8px; }
}

.ng-fly {
  position: fixed; z-index: 980; width: 22px; height: 22px; pointer-events: none;
  transition: transform .65s cubic-bezier(0.2,0.7,0.3,1), opacity .65s ease;
  will-change: transform, opacity;
}
.ng-fly svg { width: 100%; height: 100%; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3)); }

.ng-gold{object-fit:contain;flex:none;display:block}.ng-fly .ng-gold{width:100%;height:100%}
#site-nav #ng-counter,nav:has(> .logo) #ng-counter{display:inline-flex!important;align-items:center;position:static;inset:auto;width:auto;height:auto;margin:0;padding:3px clamp(4px,1vw,14px);flex:0 0 auto;gap:6px;background:none;color:inherit;border:0;box-shadow:none;white-space:nowrap}
#site-nav .ng-counter-copy{display:flex;flex-direction:column;line-height:1.1}
#site-nav #ng-counter-value{font-variant-numeric:tabular-nums;font-weight:800}
#site-nav .ng-counter-label{font-size:9px;letter-spacing:.09em;text-transform:uppercase}
@media(max-width:640px){#site-nav #ng-counter .ng-gold{width:18px;height:18px}#site-nav #ng-counter-value{font-size:13px}#site-nav #ng-counter{gap:3px;padding-inline:3px}}
`;
  document.head.appendChild(ngStyle);

  function mountCounter(){
    const nav = document.getElementById('site-nav') || document.querySelector('nav .logo')?.closest('nav');
    if (!nav) return;
    const host = nav.querySelector('.cw-personal') || nav;
    let counter = document.getElementById('ng-counter');
    if (!counter) {
      counter = document.createElement('span');
      counter.id = 'ng-counter';
      counter.className = 'ng-counter';
      counter.setAttribute('role','status');
      counter.setAttribute('aria-live','polite');
      counter.setAttribute('aria-atomic','true');
      counter.innerHTML = NG_ICON + '<span class="ng-counter-copy"><b id="ng-counter-value"></b><small class="ng-counter-label">Nuggets</small></span>';
    }
    if(counter.parentNode !== host)host.insertBefore(counter,host.querySelector(':scope > #msg-fab, :scope > #ps-fab'));
    ngRenderCounter(false);
  }
  mountCounter();
  if(document.readyState !== 'complete')window.addEventListener('load',mountCounter,{once:true});
  window.addEventListener('cannelle:navigate',mountCounter);
  document.body.insertAdjacentHTML('beforeend', `<div class="ng-toast-zone" id="ng-toast-zone"></div>`);

  // Repère le dernier point cliqué sur la page — sert de point de départ à l'animation
  // "Nuggets qui s'envolent vers le compteur", sans avoir besoin de modifier chaque
  // endroit du site qui attribue des Nuggets (bouton de tirage, pétition signée,
  // récompense de message...). Un seul écouteur, ici, suffit pour tout le site.
  let ngLastClickX = window.innerWidth / 2;
  let ngLastClickY = window.innerHeight / 2;
  document.addEventListener('click', (e) => { ngLastClickX = e.clientX; ngLastClickY = e.clientY; }, true);

  function ngFlyToCounter(count) {
    const counter = document.getElementById('ng-counter');
    if (!counter) return;
    const rect = counter.getBoundingClientRect();
    if (!rect.width) return; // compteur pas encore visible (ex. caché en mobile) : pas d'animation, sans erreur
    const targetX = rect.left + rect.width / 2;
    const targetY = rect.top + rect.height / 2;
    const n = Math.min(6, Math.max(2, count || 3));

    for (let i = 0; i < n; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'ng-fly';
        el.innerHTML = NG_ICON;
        el.style.left = (ngLastClickX - 11) + 'px';
        el.style.top = (ngLastClickY - 11) + 'px';
        el.style.opacity = '1';
        document.body.appendChild(el);
        requestAnimationFrame(() => {
          el.style.transform = `translate(${targetX - ngLastClickX}px, ${targetY - ngLastClickY}px) scale(0.35)`;
          el.style.opacity = '0.15';
        });
        setTimeout(() => {
          el.remove();
          ngRenderCounter(true); // petit "bump" du compteur pile à l'arrivée de chaque pépite
        }, 650);
      }, i * 70);
    }
  }

  function ngRenderCounter(bump) {
    const valueEl = document.getElementById('ng-counter-value');
    if (valueEl) valueEl.textContent = ngBalance.toLocaleString('fr-FR');
    const counterEl = document.getElementById('ng-counter');
    if (counterEl && bump) {
      counterEl.classList.remove('ng-bump');
      void counterEl.offsetWidth;
      counterEl.classList.add('ng-bump');
    }
  }
  ngRenderCounter(false);

  function ngToast(msg) {
    const zone = document.getElementById('ng-toast-zone');
    if (!zone) return;
    const el = document.createElement('div');
    el.className = 'ng-toast';
    el.innerHTML = `${NG_ICON}<span>${msg}</span>`;
    zone.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 320);
    }, 2600);
  }

  window.cannelleEarnNuggets = function (montant, raison) {
    if(!Number.isFinite(montant)||montant<0)return false;
    if(!ngRefresh())return false;
    montant = Math.max(0, Math.round(montant) || 0);
    if (!montant) return;
    ngBalance += montant;
    if (!ngSave()) { ngBalance -= montant; return false; }
    // L'animation ne doit jamais faire échouer un versement déjà sauvegardé.
    try {
      ngRenderCounter(false);
      ngFlyToCounter(Math.min(6, Math.max(2, Math.round(montant / 20))));
      ngToast(`+${montant} Nuggets${raison ? ', ' + raison : ''}`);
    } catch (e) { /* versement effectué, animation indisponible */ }
    return true;
  };

  window.cannelleSpendNuggets = function (montant) {
    if(!Number.isFinite(montant)||montant<0)return false;
    if(!ngRefresh())return false;
    montant = Math.max(0, Math.round(montant) || 0);
    if (montant > ngBalance) return false;
    ngBalance -= montant;
    if(!ngSave()){ngBalance+=montant;return false;}
    ngRenderCounter(true);
    return true;
  };

  window.cannelleGetNuggets = function () {
    ngRefresh();return ngBalance;
  };

})();
