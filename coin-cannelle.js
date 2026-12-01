/* Cannelle World — le coin de Cannelle.
   Une décoration (le plancher en plein air) : là où elle est posée, ses affaires y sont rangées
   (la couverture pliée en quatre dans un coin, la balle à côté). On marche dessus librement.
   Tant que la décoration n'est pas posée sur la carte, rien ne change. */
(function () {
  'use strict';
  const C = window.CannelleLandCore;
  if (!C) return;
  function item(r) {
    try { const s = r.getScene(); return s.items.find(i => i.type === 'coin-cannelle') || null; } catch (_) { return null; }
  }
  // le losange du plancher : centre et demi-dimensions sur la carte
  function geo(r) {
    const i = item(r); if (!i) return null;
    const k = C.depthScale(r.getScene(), i.y), w = i.width * k, h = i.height * k;
    return { cx: i.x, cy: i.y - h * .46, w, h };
  }
  window.CannelleCoin = {
    pose: r => !!item(r),
    centre: r => { const g = geo(r); return g ? [g.cx, g.cy] : null; },
    plaid: r => { const g = geo(r); return g ? [g.cx - g.w * .2, g.cy - g.h * .02] : null; },   // le coin gauche
    balle: r => { const g = geo(r); return g ? [g.cx + g.w * .03, g.cy + g.h * .16] : null; }    // juste à côté
  };
})();
