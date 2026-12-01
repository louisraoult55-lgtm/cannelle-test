/* ============================================================
   CANNELLE WORLD — VOYAGE DANS LE TEMPS (mode créateur)
   DOIT être le tout premier <script> chargé dans index.html,
   avant tous les autres fichiers, c'est ce qui garantit que le
   décalage s'applique PARTOUT sur le site (pétitions, bonus
   quotidien, quiz du jour, tout ce qui lit l'heure actuelle),
   et pas seulement dans certains fichiers.

   PRINCIPE : remplace window.Date par une version qui, quand on
   l'appelle sans argument (new Date(), Date.now()), renvoie
   l'heure réelle + un décalage stocké. Tout le reste du
   comportement de Date (dates précises, calculs, formats...)
   reste strictement identique, rien d'autre n'est modifié.

   Le mode créateur (voir creator.js) pilote ce décalage via :
     window.cannelleAdvanceTime(millisecondes)   — avancer
     window.cannelleGetTimeOffset()              — lire le décalage actuel
     window.cannelleResetTimeOffset()           , revenir à l'heure réelle
   Après un appel à cannelleAdvanceTime ou cannelleResetTimeOffset,
   il faut recharger la page pour que tout le site recalcule avec
   la nouvelle heure, ce n'est pas un minuteur qui tourne tout
   seul, juste un décalage figé jusqu'au prochain changement.
   ============================================================ */

(function () {
  'use strict';

  const TT_KEY = 'cannelleTimeOffset';
  const OriginalDate = Date;

  function ttGetOffset() {
    try {
      const raw = localStorage.getItem(TT_KEY);
      return raw ? (parseInt(raw, 10) || 0) : 0;
    } catch (e) { return 0; }
  }

  function FakeDate(...args) {
    if (!(this instanceof FakeDate)) {
      // Appelée comme une fonction (Date(), sans "new") : comportement natif,
      // renvoie une chaîne — cas rarissime dans ce site, mais autant rester correct.
      return new OriginalDate(OriginalDate.now() + ttGetOffset()).toString();
    }
    if (args.length === 0) {
      return new OriginalDate(OriginalDate.now() + ttGetOffset());
    }
    return new OriginalDate(...args);
  }
  FakeDate.prototype = OriginalDate.prototype;
  FakeDate.now = function () { return OriginalDate.now() + ttGetOffset(); };
  FakeDate.parse = OriginalDate.parse;
  FakeDate.UTC = OriginalDate.UTC;

  window.Date = FakeDate;

  window.cannelleAdvanceTime = function (ms) {
    const current = ttGetOffset();
    try { localStorage.setItem(TT_KEY, String(current + ms)); } catch (e) { /* silencieux */ }
  };
  window.cannelleGetTimeOffset = function () { return ttGetOffset(); };
  window.cannelleResetTimeOffset = function () {
    try { localStorage.removeItem(TT_KEY); } catch (e) { /* silencieux */ }
  };
})();
