/* Cannelle World — la vie continue quand on n'est pas là.
   Quand la page est cachée (autre onglet du navigateur, fenêtre réduite, autre application en plein écran),
   le navigateur arrête les animations : ici, une petite horloge prend le relais et fait avancer la vie de
   Cannelle (déplacements, besoins, sommeil, météo) sans rien dessiner.
   Si le navigateur a complètement endormi la page (ordinateur en veille, onglet gelé), on rattrape le temps
   perdu au retour, derrière un court écran « pendant ton absence… ».
   Fermer la page, elle, arrête tout (rien ne tourne quand le site n'est pas ouvert). */
(function () {
  'use strict';
  const PAS = .05;                 // même pas de temps que l'animation normale
  const MAX_DIRECT = 90;           // au-delà (en secondes), on rattrape au retour, avec l'écran d'attente
  const MAX_RATTRAPAGE = 3 * 3600; // on ne rejoue jamais plus de 3 heures d'absence
  const ECRAN_DES = 120;           // l'écran « pendant ton absence » ne s'affiche qu'après 2 minutes
  let dette = 0, enCours = false;

  const vivant = () => {
    const r = window.CannelleLand?.getRenderer?.();
    return r && r.options?.vit && !r.disposed && typeof r.simuler === 'function' ? r : null;
  };
  function avancer(r, sec) {
    let n = Math.round(sec / PAS);
    while (n-- > 0) r.simuler(PAS);
  }

  /* --- page cachée : l'horloge de secours --- */
  function pompe() {
    if (!document.hidden || enCours) return;
    const r = vivant(); if (!r || !r.simAt) return;
    let ecart = (performance.now() - r.simAt) / 1000;
    if (ecart < .25) return;
    if (ecart > MAX_DIRECT) { dette = Math.min(MAX_RATTRAPAGE, dette + ecart - MAX_DIRECT); ecart = MAX_DIRECT; }
    try { avancer(r, ecart); } catch (e) { console.warn('[vie en fond]', e); r.simAt = performance.now(); }
  }
  // Un « worker » garde un rythme régulier même page cachée ; sinon, un simple minuteur (ralenti par le navigateur).
  let horloge = null;
  try {
    const code = 'setInterval(function(){postMessage(0)},500)';
    horloge = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    horloge.onmessage = pompe;
    horloge.onerror = () => { horloge = null; setInterval(pompe, 1000); };
  } catch (_) { setInterval(pompe, 1000); }

  /* --- retour sur le site : on rattrape ce qui manque --- */
  function ecran() {
    const d = document.createElement('div');
    d.id = 'cl-retour';
    d.setAttribute('role', 'status');
    d.innerHTML = '<div class="cl-load-card"><div class="cl-load-logo"><img src="images/app/cannelle-land-logo.webp" alt=""></div>' +
      '<div class="cl-load-title">Cannelle <span>World</span></div><p class="cl-load-tip">Pendant ton absence, Cannelle a continué sa journée…</p>' +
      '<div class="cl-load-bar"><div class="cl-load-fill"></div></div><div class="cl-load-pct">0 %</div></div>';
    const st = document.createElement('style');
    st.textContent = '#cl-retour{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;padding:24px;' +
      'background-color:#FBF6EF;background-image:radial-gradient(circle at 50% 45%,rgba(251,246,239,.92),rgba(251,246,239,.55) 55%,rgba(251,246,239,.35)),url("images/fond-motif.webp");' +
      'background-size:100% 100%,460px auto;transition:opacity .5s ease;font-family:Nunito,system-ui,"Segoe UI",sans-serif;color:#3A2A1E}' +
      '#cl-retour.fin{opacity:0;pointer-events:none}#cl-retour .cl-load-fill{transition:width .12s linear}';
    d.appendChild(st);
    document.body.appendChild(d);
    return d;
  }
  function rattraper() {
    const r = vivant(); if (!r || !r.simAt || enCours) return;
    const ecart = (performance.now() - r.simAt) / 1000;
    let total = Math.min(MAX_RATTRAPAGE, dette + (ecart > .25 ? ecart : 0)); dette = 0;
    if (total < .25) return;
    if (total < ECRAN_DES) { try { avancer(r, total); } catch (e) { console.warn('[vie en fond]', e); } return; }
    // Longue absence : écran d'attente le temps de rejouer sa vie, morceau par morceau.
    enCours = true;
    const d = ecran(), fill = d.querySelector('.cl-load-fill'), pct = d.querySelector('.cl-load-pct');
    const debut = performance.now(), dureeMin = 1100;
    let fait = 0;
    const etape = () => {
      try {
        const t0 = performance.now(), cible = Math.min(1, (t0 - debut) / dureeMin);
        while (fait < total && (fait / total < cible || performance.now() - t0 < 4) && performance.now() - t0 < 24) {
          const bout = Math.min(30, total - fait); avancer(r, bout); fait += bout;
        }
      } catch (e) { console.warn('[vie en fond]', e); fait = total; }
      const p = Math.min(fait / total, (performance.now() - debut) / dureeMin);
      fill.style.width = (p * 100).toFixed(1) + '%'; pct.textContent = Math.round(p * 100) + ' %';
      if (fait < total || performance.now() - debut < dureeMin) { requestAnimationFrame(etape); return; }
      r.simAt = performance.now(); enCours = false;
      d.classList.add('fin'); setTimeout(() => d.remove(), 520);
    };
    requestAnimationFrame(etape);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) rattraper(); });
  window.addEventListener('pageshow', () => { if (!document.hidden) rattraper(); });
  window.addEventListener('focus', () => { if (!document.hidden) setTimeout(rattraper, 50); });

  // Outil de test (mode créateur) : simuler une absence de « sec » secondes.
  window.CannelleVieEnFond = { rattraper, occupe: () => enCours, _absence(sec) { const r = vivant(); if (r) { r.simAt = performance.now() - sec * 1000; rattraper(); } }, dette: () => dette };
})();
