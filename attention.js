/* Cannelle World — l'humeur de Cannelle dépend de l'attention qu'on lui porte.
   Ce qui existait déjà : sa bonne humeur baisse doucement pendant que la carte tourne, remonte quand on le
   caresse, qu'on joue avec lui, qu'on le nourrit ou qu'on lui offre un tour de roue ; et quand elle est
   basse, il boude (humeur.js : il se couche, se cache sous sa couverture, refuse parfois la balle).
   Ce fichier ajoute :
   - l'absence compte : quand on ne vient pas le voir, son humeur baisse aussi (site fermé) ;
   - il le fait sentir quand on revient, et il dit quand il pardonne ;
   - tant qu'il boude, il n'offre rien (cadeaux.js et petits-evenements.js lisent a.__boude) ;
   - le border avec la couverture lui fait plaisir. */
(function () {
  'use strict';
  const KEY = 'cannelleAttentionV1';
  const PAR_HEURE = 2.5, MAX_ABSENCE = 45, PLANCHER = 20; // une nuit sans venir : il a juste envie de jouer ; un jour entier : il boude
  const SEUIL = 30, REMIS = 42;
  const R = () => window.CannelleLand?.getRenderer?.() || null;
  const lire = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) { return {}; } };
  const ecrire = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) {} };
  const bulle = (n, ms) => { try { window.CannelleBulles?.reaction?.(n, ms || 2600, 'pensee-coeur-brise'); } catch (_) {} };
  const dire = (t, ms) => { try { window.CannelleClicSol?._dire?.(t, ms || 2200); } catch (_) {} };
  const garder = (r, a) => { try { r.life.careStore?.put(a); } catch (_) {} };
  const pick = l => l[Math.floor(Math.random() * l.length)];

  let absenceFaite = false, boude = false, joieAvant = null, bordeLe = 0, retour = 0;

  function absence(r, a) {
    absenceFaite = true;
    const st = lire(), now = Date.now();
    if (st.vu && Number.isFinite(a.joy)) {
      const h = (now - st.vu) / 3600000;
      if (h >= 1) {
        const perte = Math.min(MAX_ABSENCE, h * PAR_HEURE);
        const avant = a.joy; a.joy = Math.max(Math.min(avant, PLANCHER), avant - perte);
        garder(r, a);
        if (h >= 8) retour = now + 5000; // il le fait sentir quand on revient
      }
    }
    st.vu = now; ecrire(st);
  }

  const libre = a => a && !a.visit && !a.sleeping && !a.attention && !a.specialMeal && !a.carry && !a.__ride && a.routineBrain?.active?.key !== 'sleep';

  setInterval(() => {
    const r = R(), a = r?.life?.actors?.get?.('cannelle'); if (!r || !a || r.__photo || !Number.isFinite(a.joy)) return;
    const now = Date.now();
    if (!absenceFaite) absence(r, a);
    const st = lire(); if (now - (st.vu || 0) > 30000) { st.vu = now; ecrire(st); }
    const surCarte = r.lastRenderAt && performance.now() - r.lastRenderAt < 700 && !document.hidden;

    // Bordé sous la couverture : un petit bonheur (pas plus d'une fois toutes les dix minutes).
    try { const e = window.CannelleCouverture?.etat?.(); if (e?.sous && e.calme > 1 && now - bordeLe > 600000) { bordeLe = now; a.joy = Math.min(100, a.joy + 6); garder(r, a); } } catch (_) {}

    // Le retour après une longue absence.
    if (retour && now > retour && surCarte && libre(a)) {
      retour = 0;
      if (a.joy < SEUIL) { bulle('reaction-boude', 3200); dire('Ah. Te voilà.', 2600); }
      else if (a.joy < 50) { bulle('pensee-coeur-brise', 3000); dire('Tu m’as manqué…', 2600); }
    }

    // Il boude tant que son humeur est sous le seuil ; il faut la remonter franchement pour qu'il passe l'éponge.
    if (!boude && a.joy < SEUIL) boude = true;
    if (boude && a.joy >= REMIS) {
      boude = false; delete a.__boude;
      if (surCarte) { bulle('pensee-coeur', 3000); dire(pick(['Bon… d’accord. Je te pardonne.', 'C’est bon, je ne boude plus.', 'Tu m’avais manqué, en vrai.']), 2800); }
    }
    if (boude) {
      a.__boude = true;
      // une caresse ou un jeu pendant qu'il boude : il râle encore un peu, mais ça marche
      if (joieAvant !== null && a.joy > joieAvant + 4 && a.joy < REMIS && surCarte) { bulle('reaction-boude', 2000); dire(pick(['Hmpf.', 'Encore un peu…', 'Ça ne suffira pas.', 'Je boude toujours.']), 1900) }
    }
    joieAvant = a.joy;
  }, 1000);

  window.CannelleAttention = { boude: () => boude, _etat: () => ({ boude, joie: R()?.life?.actors?.get?.('cannelle')?.joy, vu: lire().vu }), _absence(h) { const st = lire(); st.vu = Date.now() - h * 3600000; ecrire(st); absenceFaite = false; } };
})();
