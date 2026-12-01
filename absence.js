/* ============================================================
   JOURS D'ABSENCE — Cannelle World
   ------------------------------------------------------------
   Le monde de Cannelle (journal, réseau, pétitions, Noël) continue
   en temps réel. Ce qui s'adresse à Kira (messages programmés de
   Cannelle, premiers événements de la carte, carnet noir, bon doré)
   compte en « jours joués » : chaque jour entier sans aucune visite
   repousse ce programme-là d'un jour.
   Clés : cannelleDernierJourVu (AAAA-MM-JJ), cannelleJoursAbsents (nombre).
   ============================================================ */
(() => {
  'use strict';
  const VU = 'cannelleDernierJourVu', ABS = 'cannelleJoursAbsents';
  const lire = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const ecrire = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (_) {} };
  const cle = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const minuit = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : NaN; };
  function pointer() {
    const jour = cle(new Date()), vu = lire(VU);
    if (vu === jour) return;
    const avant = minuit(vu), maintenant = minuit(jour);
    if (vu && maintenant > avant) {
      const manques = Math.round((maintenant - avant) / 864e5) - 1; // jours entiers sans aucune visite
      if (manques > 0) ecrire(ABS, (Number(lire(ABS)) || 0) + manques);
    }
    if (!vu || maintenant > avant) ecrire(VU, jour); // jamais en arrière si l'horloge du PC recule
  }
  pointer();
  setInterval(pointer, 60000); // le site reste ouvert après minuit : ce jour-là compte comme vu
  window.CannelleAbsence = { jours: () => Number(lire(ABS)) || 0, ms: () => (Number(lire(ABS)) || 0) * 864e5 };
})();
