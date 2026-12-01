/* Entrées et sorties de Cannelle dans les bâtiments.
   Sans image de porte ouverte : quand il entre, une lumière chaude s'échappe du seuil et il
   s'efface doucement ; quand il sort, la même lumière l'accompagne et il réapparaît.
   (Avant : il disparaissait d'un coup devant le bâtiment.) */
(function () {
  'use strict';
  const R = window.CannelleLandRenderer, C = window.CannelleLandCore;
  if (!R?.prototype?.drawDog || !C) return;
  const DUREE = 0.8; // durée des phases « entre » et « sort » dans land-life.js
  const ease = t => t * t * (3 - 2 * t);
  // Porte ouverte pendant qu'il entre ou sort (bâtiments qui en ont une image).
  // La porte reste ouverte encore un court instant après son passage, puis se referme.
  const LINGER = 650;
  const doorOpen = (renderer, item) => {
    const a = renderer.population?.find(p => p.actor.visit?.itemId === item.id)?.actor, v = a?.visit;
    const now = performance.now(), until = renderer.__doorUntil ??= new Map();
    if (v && (v.phase === 'enter' || v.phase === 'exit')) { until.set(item.id, now + LINGER); return true; }
    return (until.get(item.id) || 0) > now;
  };
  // Point d'entrée un peu plus loin de la façade : Cannelle n'est plus collé à la porte
  // quand il entre ou sort (seulement si ce nouveau point est libre et relié à l'ancien).
  const doorPoint = C.doorPoint;
  C.doorPoint = function (scene, item, ...rest) {
    const p = doorPoint.call(this, scene, item, ...rest);
    try {
      const L = window.CannelleLife, f = C.footprint(item, scene);
      if (!p || !L?.freeClear || !f?.length) return p;
      const cx = f.reduce((n, q) => n + q[0], 0) / f.length, cy = f.reduce((n, q) => n + q[1], 0) / f.length;
      let dx = p[0] - cx, dy = p[1] - cy; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      const k = C.depthScale(scene, p[1]);
      for (const d of [9, 6, 3]) { const q = [p[0] + dx * d * k, p[1] + dy * d * k]; if (L.freeClear(scene, q, q) && C.walkable(scene, p, q)) return q; }
    } catch (_) {}
    return p;
  };
  const sources = C.itemSources;
  C.itemSources = function (scene, item) {
    const out = sources.apply(this, arguments);
    if (!item?.__doorOpen) return out;
    const open = window.CannelleOpenDoors?.of(out.base);
    return open ? { ...out, base: open.base, night: out.night ? open.night : out.night } : out;
  };
  // Image de la porte ouverte : chargée dès que Cannelle se dirige vers le bâtiment, et
  // utilisée seulement une fois prête (sinon le bâtiment disparaîtrait le temps du chargement).
  const doorImages = (renderer, scene, item) => {
    const src = sources.call(C, scene, item), open = window.CannelleOpenDoors?.of(src.base);
    if (!open) return null;
    const day = renderer.asset(open.base), night = src.night ? renderer.asset(open.night) : true;
    return day && night ? open : null;
  };
  const headingTo = (renderer, item) => renderer.population?.some(p => p.actor.visit?.itemId === item.id || p.actor.goal?.node?.itemId === item.id || p.actor.requestedVisit === item.id);
  const drawItem = R.prototype.drawItem;
  R.prototype.drawItem = function (item, scene) {
    const open = doorOpen(this, item), ready = (open || headingTo(this, item)) && doorImages(this, scene, item);
    if (!ready || !open) return drawItem.call(this, item, scene);
    item.__doorOpen = true;
    try { return drawItem.call(this, item, scene); } finally { delete item.__doorOpen; }
  };
  const original = R.prototype.drawDog;
  R.prototype.drawDog = function (scene, actor = this.dog, config = scene.dog) {
    const v = actor?.visit;
    if (!v || (v.phase !== 'enter' && v.phase !== 'exit')) return original.call(this, scene, actor, config);
    const item = scene.items?.find(i => i.id === v.itemId);
    const cat = item && scene.catalog?.find(c => c.id === item.type);
    if (!item || cat?.category !== 'building') return original.call(this, scene, actor, config);
    const t = Math.max(0, Math.min(1, (v.time || 0) / DUREE));
    const g = this.ctx;
    // La lumière du seuil : elle monte, puis retombe quand la porte se referme.
    const glow = Math.sin(Math.PI * Math.min(1, v.phase === 'enter' ? t * 1.15 : t * 1.15));
    if (glow > 0.01) {
      const k = C.depthScale(scene, item.y), night = C.weights?.(this.hour)?.night ?? 0;
      const [x, y] = [item.x + (item.visit?.dx || 0) * k, item.y - 4 * k];
      const rx = 26 * k, ry = 12 * k;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = glow * (0.28 + 0.42 * night);
      g.translate(x, y); g.scale(1, ry / rx);
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      grad.addColorStop(0, 'rgba(255,214,140,1)'); grad.addColorStop(0.45, 'rgba(255,170,80,.55)'); grad.addColorStop(1, 'rgba(255,150,60,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    // Cannelle s'efface en entrant et réapparaît en sortant.
    const alpha = v.phase === 'enter' ? 1 - ease(Math.max(0, (t - 0.25) / 0.75)) : ease(Math.min(1, t / 0.75));
    if (alpha <= 0.01) return;
    g.save(); g.globalAlpha *= alpha;
    try { return original.call(this, scene, actor, config); } finally { g.restore(); }
  };

  /* Mode Créateur : « Cannelle entre dans… » — il se dirige tout de suite vers le
     bâtiment choisi et y entre (porte qui s'ouvre comprise). */
  const goInside = itemId => {
    const R = window.CannelleLand?.getRenderer?.(), a = R?.life?.actors?.get('cannelle');
    if (!R || !a) return 'Cannelle n’est pas sur la carte.';
    if (a.carry) return 'Repose Cannelle d’abord.';
    if (a.visit?.itemId === itemId) return 'Il y est déjà !';
    // Il sort d'abord s'il est dans un autre bâtiment ; on interrompt le reste.
    if (a.visit?.phase === 'inside') { if (window.CannelleSortir) window.CannelleSortir(a); else a.visit.duration = Math.min(a.visit.duration || 0, a.visit.time || 0); delete a.__calledOut; }
    if (a.attention) a.attention.remaining = 0;
    delete a.pavilionRest;
    a.requestedVisit = itemId;
    if (!a.visit && !a.specialMeal) { a.route = []; a.goal = null; a.stage = 'rest'; a.wait = 0; a.speed = 0; }
    return '';
  };
  const buildingsOnMap = () => {
    const R = window.CannelleLand?.getRenderer?.(), s = R?.getScene?.(), L = window.CannelleLife; if (!s || !L) return [];
    const base = s._freeBase || s;
    return L.places(base).filter(p => p.itemId && p.interior !== false).map(p => {
      const it = base.items.find(i => i.id === p.itemId), cat = base.catalog.find(c => c.id === it?.type);
      return { id: p.itemId, name: it?.name || cat?.name || p.name, building: cat?.category === 'building' };
    }).filter((p, k, all) => p.building && all.findIndex(q => q.id === p.id) === k).sort((x, y) => x.name.localeCompare(y.name, 'fr'));
  };
  function installCreatorEntry() {
    const panel = document.getElementById('cr-panel');
    if (!panel || panel.querySelector('[data-ce-entre]')) return;
    const host = panel.querySelector('.cr-mini-btn')?.parentElement || panel;
    const box = document.createElement('div'); box.dataset.ceEntre = '1';
    box.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0';
    const sel = document.createElement('select');
    sel.style.cssText = 'flex:1;min-width:140px;padding:6px 8px;border-radius:8px;border:1px solid rgba(0,0,0,.2);font:inherit';
    const list = buildingsOnMap();
    sel.innerHTML = list.length ? list.map(b => `<option value="${b.id}">${b.name}</option>`).join('') : '<option value="">Ouvre la carte d’abord</option>';
    const home = list.find(b => /maison/i.test(b.name)); if (home) sel.value = home.id;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cr-mini-btn'; b.textContent = 'Cannelle entre dans…';
    b.onclick = () => {
      const id = sel.value; if (!id) return;
      const err = goInside(id);
      if (err) { b.textContent = err; setTimeout(() => { b.textContent = 'Cannelle entre dans…'; }, 2200); return; }
      panel.querySelector('#cr-panel-close')?.click();
      if (!document.getElementById('accueil')?.classList.contains('active')) window.CannelleUI?.navigate?.('accueil');
    };
    box.append(b, sel); host.append(box);
  }
  document.addEventListener('click', e => { if (e.target.closest?.('#cr-fab')) setTimeout(installCreatorEntry, 80); });
  window.CannelleEntrees = { goInside, buildingsOnMap };

  /* Cannelle dans un bâtiment : l'icône du bâtiment devient dorée et brille doucement,
     avec la petite tête de Cannelle dans le coin haut gauche (le coin droit reste aux
     notifications). Remplace le texte « En visite » qui passait sous l'icône. */
  const css = document.createElement('style');
  css.textContent = `
#accueil .ld-building-label.cw-visite .ld-building-icon{position:relative;overflow:visible;background:linear-gradient(160deg,#f7d67e,#d9972a)!important;color:#3a2410!important;box-shadow:0 0 0 3px rgba(247,200,90,.35),0 0 12px rgba(247,200,90,.8)!important;animation:cwVisite 1.8s ease-in-out infinite}
#accueil .ld-building-label.cw-visite .ld-building-icon img:not(.cw-visite-chien),#accueil .ld-building-label.cw-visite .ld-building-icon svg{filter:brightness(.35) sepia(.6)}
#accueil .ld-building-label .cw-visite-chien{position:absolute;top:-30%;left:-30%;width:62%;height:62%;border-radius:50%;object-fit:cover;background:#e9a24b;border:2px solid #fff6d9;box-shadow:0 2px 6px rgba(0,0,0,.45);pointer-events:none;opacity:1!important}
@keyframes cwVisite{50%{box-shadow:0 0 0 6px rgba(247,200,90,.28),0 0 20px rgba(247,200,90,.95)}}
@media (prefers-reduced-motion: reduce){#accueil .ld-building-label.cw-visite .ld-building-icon{animation:none}}`;
  document.head.append(css);
  let visiteId = null;
  function markVisit() {
    const R = window.CannelleLand?.getRenderer?.();
    const a = R?.life?.actors?.get?.('cannelle'), v = a?.visit;
    const id = v && v.phase === 'inside' && !v.tutorial ? v.itemId : null;
    if (id !== visiteId) {
      document.querySelectorAll('.ld-building-label.cw-visite').forEach(b => { b.classList.remove('cw-visite'); b.querySelector('.cw-visite-chien')?.remove(); });
      visiteId = id;
    }
    if (id) {
      const b = document.querySelector('.ld-building-label[data-item-id="' + id + '"]');
      if (b) {
        b.classList.add('cw-visite');
        const ic = b.querySelector('.ld-building-icon');
        if (ic && !ic.querySelector('.cw-visite-chien')) { const im = document.createElement('img'); im.className = 'cw-visite-chien'; im.src = 'images/reseau/avatar-cannelle-01.webp'; im.alt = ''; ic.append(im); }
      }
    }
    setTimeout(markVisit, 300);
  }
  setTimeout(markVisit, 1500);
})();
