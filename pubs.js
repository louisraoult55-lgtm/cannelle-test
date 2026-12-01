/* ============================================================
   CANNELLE WORLD — ABONNEMENT SANS PUB
   Fichier autonome : n'ajoute aucune fausse pub (il y en a déjà
   un vrai système dans common.js — les popups CANNELLE_ADS qui
   s'affichent à intervalles aléatoires). Ce fichier se contente
   de :
     1. proposer, dès la 5e connexion, un abonnement à 50 Nuggets
        par jour pour désactiver ces popups ;
     2. désactiver réellement les popups existantes tant que
        l'abonnement est actif (sans dupliquer ni modifier le
        système de common.js) ;
     3. prélever 50 Nuggets à chaque nouveau jour tant que
        l'abonnement tourne, et le couper tout seul si le solde
        est insuffisant.
   index.html et style.css n'ont jamais besoin d'être modifiés
   pour ce fichier.
   ============================================================ */

(function () {
  'use strict';

  const PB_ADS_KEY = 'cannellePubsSubscribed';       // '1' si abonnée
  const PB_LAST_CHARGE_KEY = 'cannellePubsLastCharge'; // date (YYYY-MM-DD) du dernier prélèvement
  const PB_OFFER_SHOWN_KEY = 'cannellePubsOfferShown'; // popup d'offre déjà montrée une fois
  const PB_COST_PER_DAY = 50;
  const PB_MIN_SESSIONS = 5;

  function pbTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function pbIsSubscribed() {
    try { return localStorage.getItem(PB_ADS_KEY) === '1'; } catch (e) { return false; }
  }
  function pbSetSubscribed(val) {
    try { localStorage.setItem(PB_ADS_KEY, val ? '1' : '0'); } catch (e) { /* silencieux */ }
  }
  function pbLastCharge() {
    try { return localStorage.getItem(PB_LAST_CHARGE_KEY) || ''; } catch (e) { return ''; }
  }
  function pbSetLastCharge(day) {
    try { localStorage.setItem(PB_LAST_CHARGE_KEY, day); } catch (e) { /* silencieux */ }
  }
  function pbOfferShown() {
    try { return localStorage.getItem(PB_OFFER_SHOWN_KEY) === '1'; } catch (e) { return false; }
  }
  function pbMarkOfferShown() {
    try { localStorage.setItem(PB_OFFER_SHOWN_KEY, '1'); } catch (e) { /* silencieux */ }
  }

  /* ============================================================
     BRANCHEMENT SUR LE VRAI SYSTÈME DE PUB (common.js)
     On enveloppe showCannelleAd (déclarée en global dans common.js,
     chargé avant ce fichier) pour qu'elle ne fasse plus rien tant
     que l'abonnement est actif — sans toucher à common.js.
     ============================================================ */

  if (typeof window.showCannelleAd === 'function' && !window.showCannelleAd.__pbWrapped) {
    const originalShowCannelleAd = window.showCannelleAd;
    window.showCannelleAd = function () {
      if (pbIsSubscribed()) return; // abonnée : on n'affiche plus aucune pub
      return originalShowCannelleAd.apply(this, arguments);
    };
    window.showCannelleAd.__pbWrapped = true;
  }

  // Si une pub est déjà affichée au moment où l'abonnement démarre, on la
  // ferme immédiatement (cannelleAdOpen est une variable globale déclarée
  // dans common.js, chargé avant ce fichier — partagée entre scripts).
  function pbForceCloseCurrentAd() {
    const overlay = document.getElementById('cannelleAdOverlay');
    if (overlay) overlay.classList.remove('active');
    try { cannelleAdOpen = false; } catch (e) { /* common.js absent ou ordre différent : on ignore */ }
  }

  /* ============================================================
     PRÉLÈVEMENT QUOTIDIEN
     ============================================================ */

  function pbChargeIfNeeded() {
    if (!pbIsSubscribed()) return;
    const today = pbTodayStr();
    if (pbLastCharge() === today) return; // déjà prélevé aujourd'hui
    const ok = window.cannelleSpendNuggets && window.cannelleSpendNuggets(PB_COST_PER_DAY);
    if (ok) {
      pbSetLastCharge(today);
    } else {
      pbSetSubscribed(false);
      pbToast("Solde insuffisant : les publicités sont de retour !");
    }
  }

  /* ============================================================
     CSS — toast + popup d'offre
     ============================================================ */

  const pbStyle = document.createElement('style');
  pbStyle.textContent = `
.pb-toast-zone { position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%); z-index: 6000; display: flex; flex-direction: column; gap: 8px; align-items: center; }
.pb-toast {
  background: #3A2A1E; color: #F3E7D6; padding: 10px 18px; border-radius: 999px;
  font-family: 'Nunito', sans-serif; font-weight: 700; font-size: 0.86rem;
  box-shadow: 0 8px 20px rgba(0,0,0,0.3); animation: pbToastIn .25s ease;
}
@keyframes pbToastIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
.pb-offer-overlay {
  position: fixed; inset: 0; background: rgba(20,14,8,0.55); z-index: 5500;
  display: none; align-items: center; justify-content: center; padding: 16px;
}
.pb-offer-overlay.active { display: flex; animation: pbFadeIn .2s ease; }
@keyframes pbFadeIn { from { opacity: 0; } to { opacity: 1; } }
.pb-offer-card {
  background: #FFFDF9; border-radius: 18px; max-width: 380px; width: 100%; padding: 24px;
  text-align: center; font-family: 'Nunito', sans-serif; box-shadow: 0 24px 60px rgba(0,0,0,0.4);
}
.pb-offer-card h3 { font-family: 'Playfair Display', serif; margin-bottom: 10px; color: #3A2A1E; }
.pb-offer-card p { font-size: 0.9rem; color: #4A3628; margin-bottom: 16px; line-height: 1.5; }
.pb-offer-actions { display: flex; gap: 10px; }
.pb-offer-actions button { flex: 1; }
`;
  document.head.appendChild(pbStyle);

  document.body.insertAdjacentHTML('beforeend', `<div class="pb-toast-zone" id="pb-toast-zone"></div>`);
  function pbToast(msg) {
    const zone = document.getElementById('pb-toast-zone');
    if (!zone) return;
    const el = document.createElement('div');
    el.className = 'pb-toast';
    el.textContent = msg;
    zone.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  /* ============================================================
     POPUP D'OFFRE — un message clair, avec un choix net
     ============================================================ */

  document.body.insertAdjacentHTML('beforeend', `
    <div class="pb-offer-overlay" id="pb-offer-overlay">
      <div class="pb-offer-card">
        <h3>Cannelle World Plus</h3>
        <p>Retire toutes les publicités de Cannelle World pour <strong>${PB_COST_PER_DAY} Nuggets par jour</strong>, prélevés automatiquement tant que l'abonnement est actif. Il s'arrête tout seul si le solde vient à manquer.</p>
        <div class="pb-offer-actions">
          <button class="btn-outline" id="pb-offer-cancel">Non merci</button>
          <button class="btn-primary" id="pb-offer-ok">Activer</button>
        </div>
      </div>
    </div>
  `);
  const pbOfferOverlay = document.getElementById('pb-offer-overlay');
  function pbOpenOffer() { pbOfferOverlay.classList.add('active'); }
  function pbCloseOffer() { pbOfferOverlay.classList.remove('active'); }
  document.getElementById('pb-offer-cancel').addEventListener('click', pbCloseOffer);
  pbOfferOverlay.addEventListener('click', e => { if (e.target === pbOfferOverlay) pbCloseOffer(); });
  // Logique d'abonnement centralisée ici (utilisée par la popup d'offre
  // ci-dessous, ET exposée en pont pour profile.js — voir tout en bas —
  // pour que "Mon compte > Abonnement" puisse s'abonner/se désabonner
  // sans dupliquer cette logique dans un autre fichier).
  function pbSubscribe() {
    if (pbIsSubscribed()) return true;
    const ok = window.cannelleSpendNuggets && window.cannelleSpendNuggets(PB_COST_PER_DAY);
    if (!ok) return false;
    pbSetLastCharge(pbTodayStr());
    pbSetSubscribed(true);
    pbForceCloseCurrentAd();
    return true;
  }
  function pbUnsubscribe() {
    pbSetSubscribed(false);
  }

  document.getElementById('pb-offer-ok').addEventListener('click', () => {
    const ok = pbSubscribe();
    if (!ok) {
      const balance = window.cannelleGetNuggets ? window.cannelleGetNuggets() : 0;
      pbToast(`Il te manque ${(PB_COST_PER_DAY - balance).toLocaleString('fr-FR')} Nuggets pour activer l'abonnement.`);
      return;
    }
    pbCloseOffer();
    pbToast('Cannelle World Plus activé. Publicités retirées, bonne navigation !');
  });

  /* ============================================================
     DÉCLENCHEMENT — dès la 5e connexion, mais JAMAIS pendant qu'un
     autre panneau est ouvert (compte, bonus quotidien, quiz du
     jour, alertes, etc.) : cette offre doit toujours arriver en
     dernier, une fois l'écran vraiment libre.
     ============================================================ */

  // Détection générique de n'importe quel panneau actif ailleurs sur le
  // site (repère toute classe contenant "overlay" avec "active" dessus) :
  // volontairement pas de liste d'IDs en dur, pour que ça reste valable
  // même si d'autres panneaux de ce genre sont ajoutés plus tard.
  function pbAnyOtherOverlayOpen() {
    const candidates = document.querySelectorAll('[class*="overlay"]');
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el.id === 'pb-offer-overlay') continue;
      if (el.classList.contains('active')) return true;
    }
    return false;
  }

  const PB_CLEAR_STREAK_NEEDED = 3; // ~900ms d'écran libre d'affilée avant d'agir, pour laisser le temps à un panneau suivant de s'enchaîner (ex. bonus -> quiz du jour, quasi sans latence)
  const PB_MAX_WAIT_ATTEMPTS = 1000; // ~5 min de patience max (le parcours de bienvenue peut prendre du temps à être rempli)

  function pbWaitForClearScreenThenOffer() {
    window.CannelleUI.enqueue({ key: 'pubs-offer', discretionary: true, priority: -5,
      valid: () => !pbIsSubscribed() && !pbOfferShown(),
      show: () => { pbMarkOfferShown(); pbOpenOffer(); }
    });
  }

  function pbMaybeShowOfferOnce() {
    if (pbIsSubscribed() || pbOfferShown()) return;
    const sessions = window.cannelleGetAlertSessionCount ? window.cannelleGetAlertSessionCount() : 0;
    if (sessions >= PB_MIN_SESSIONS) {
      pbWaitForClearScreenThenOffer(0, 0);
    }
  }

  pbChargeIfNeeded();
  // alerte.js (dont dépend le compteur de sessions) doit avoir eu l'occasion
  // de s'exécuter en premier : un court délai suffit, sans dépendance dure.
  // Le vrai filet de sécurité contre les chevauchements reste la vérification
  // d'écran libre ci-dessus, pas ce délai initial.
  setTimeout(pbMaybeShowOfferOnce, 2500);

  /* ============================================================
     PONT — pour profile.js ("Mon compte > Abonnement"), qui affiche
     l'état de l'abonnement et permet de se réabonner/résilier sans
     dupliquer cette logique.
     ============================================================ */
  window.cannellePubsIsSubscribed = pbIsSubscribed;
  window.cannellePubsCostPerDay = PB_COST_PER_DAY;
  window.cannellePubsSubscribe = pbSubscribe;
  window.cannellePubsUnsubscribe = pbUnsubscribe;

})();
