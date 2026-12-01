/* Cannelle World — les photos souvenirs.
   Le site s'ouvre depuis un dossier : le navigateur interdit alors d'enregistrer les pixels de la carte.
   Une photo, c'est donc l'instant lui-même, noté tel quel (où, quand, quelle météo, Cannelle, les objets) ;
   la carte le redessine à l'identique dans le cadre chaque fois qu'on regarde la photo. */
(function () {
  'use strict';
  const R = () => window.CannelleLand?.getRenderer?.() || null;
  const C = () => window.CannelleLandCore;
  const RATIO = 4 / 3, VW_MIN = 230, VW_MAX = 1250;
  const poseurs = new Map(); // modules de la carte : { saisir(r) -> état, poser(r, état) -> annuler() }
  const inscrire = (nom, p) => poseurs.set(nom, p);

  const simple = v => v === null || ['number', 'string', 'boolean'].includes(typeof v);
  const PROFONDS = ['specialMeal', 'care', 'attention', 'carry', 'freeGoal', 'bridge'];
  function copie(v, n = 0) {
    if (simple(v)) return typeof v === 'number' && !Number.isFinite(v) ? null : v;
    if (n > 4 || typeof v === 'function' || v === undefined) return undefined;
    if (Array.isArray(v)) return v.length > 24 ? undefined : v.map(x => copie(x, n + 1)).map(x => x === undefined ? null : x);
    if (typeof v === 'object') { if (v instanceof Node || v instanceof Map || v instanceof Set) return undefined; const o = {}; let k = 0; for (const key of Object.keys(v)) { if (++k > 40) break; const c = copie(v[key], n + 1); if (c !== undefined) o[key] = c; } return o; }
    return undefined;
  }
  function saisirActeur(a) {
    const o = {};
    for (const k of Object.keys(a)) { const v = a[k]; if (simple(v)) { if (typeof v !== 'number' || Number.isFinite(v)) o[k] = v; } else if (PROFONDS.includes(k)) { const c = copie(v); if (c !== undefined) o[k] = c; } }
    o.visit = a.visit ? { itemId: a.visit.itemId, phase: a.visit.phase, time: a.visit.time || 0, duration: a.visit.duration || 0 } : null;
    return o;
  }
  function poserActeur(a, o) {
    const avant = {}, absents = [];
    for (const k of Object.keys(o)) { if (k in a) avant[k] = a[k]; else absents.push(k); a[k] = o[k]; }
    // ce que la photo n'avait pas (un repas en cours, un portage…) ne doit pas s'inviter dessus
    for (const k of PROFONDS) if (!(k in o) && a[k] != null) { avant[k] = a[k]; a[k] = null; }
    return () => { for (const k of absents) delete a[k]; Object.assign(a, avant); };
  }

  /* Le cadre : tout ce qui doit être sur la photo y tient, avec de l'air autour. */
  function cadrer(scene, sujets, opt = {}) {
    const pts = sujets.filter(p => p && Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (!pts.length) return null;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y, m = 0] of pts) { x0 = Math.min(x0, x - m); x1 = Math.max(x1, x + m); y0 = Math.min(y0, y - m); y1 = Math.max(y1, y + m); }
    const air = opt.air ?? 1.75;
    let vw = Math.max(opt.min || VW_MIN, (x1 - x0) * air, (y1 - y0) * air * RATIO);
    vw = Math.min(vw, opt.max || VW_MAX, scene.height * RATIO * 1.02);
    let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - (opt.haut || 0);
    const vh = vw / RATIO;
    // on reste sur la carte : pas de bord noir
    cy = vh >= scene.height ? scene.height / 2 : Math.max(vh / 2, Math.min(scene.height - vh / 2, cy));
    const large = (x1 - x0) * 1.08 <= vw && (y1 - y0) * 1.08 <= vh;
    return { cx, cy, vw, complet: large };
  }

  function saisir(opt = {}) {
    const r = R(), s = r?.getScene?.(); if (!r || !s) return null;
    const a = r.life?.actors?.get?.('cannelle');
    const sujets = (typeof opt.sujets === 'function' ? opt.sujets(r, s, a) : opt.sujets) || [];
    const cadre = cadrer(s, sujets, opt); if (!cadre) return null;
    const snap = { v: 1, ...cadre, h: +(+r.hour).toFixed(2), m: copie(r.weather), k: +(+r.clock).toFixed(2), a: a ? saisirActeur(a) : null, o: {} };
    delete snap.complet;
    if (opt.objets) snap.i = opt.objets.map(it => copie(it)).filter(Boolean);
    for (const [nom, p] of poseurs) { try { const e = p.saisir(r, s); if (e !== undefined && e !== null) snap.o[nom] = e; } catch (_) {} }
    return snap;
  }

  /* Redessine l'instant dans un cadre. Renvoie false si la carte n'est pas prête. */
  function tirer(canvas, snap) {
    const r = R(), s = r?.getScene?.(); if (!r || !s || !snap || !canvas.width) return false;
    const W = canvas.width, H = canvas.height, g = canvas.getContext('2d');
    const garde = { ctx: r.ctx, w: r.w, h: r.h, dpr: r.dpr, camera: r.camera, hour: r.hour, previewHour: r.previewHour, weather: r.weather, clock: r.clock, selectedId: r.selectedId, photo: r.__photo };
    const annuler = [];
    let ok = true;
    try {
      const zoom = W / snap.vw;
      r.ctx = g; r.w = W; r.h = H; r.dpr = 1; r.__photo = true; r.selectedId = null;
      r.camera = { x: W / 2 - snap.cx * zoom, y: H / 2 - snap.cy * zoom, zoom };
      r.hour = snap.h; r.previewHour = snap.h; r.weather = { ...garde.weather, ...(snap.m || {}) }; r.clock = snap.k || 0;
      const a = r.life?.actors?.get?.('cannelle');
      if (a && snap.a) annuler.push(poserActeur(a, snap.a));
      if (snap.i) for (const it of snap.i) { if (!s.items.some(x => x.id === it.id)) { s.items.push(it); annuler.push(() => { const n = s.items.indexOf(it); if (n >= 0) s.items.splice(n, 1); }); } }
      for (const [nom, p] of poseurs) { try { const u = p.poser(r, snap.o?.[nom] ?? null, s); if (u) annuler.push(u); } catch (_) {} }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#172b28'; g.fillRect(0, 0, W, H);
      g.save();
      g.translate(r.camera.x, r.camera.y); g.scale(zoom, zoom); g.imageSmoothingEnabled = !s.pixelated; g.imageSmoothingQuality = 'high';
      r.drawTerrainBackdrop(s);
      g.save(); g.beginPath(); g.rect(0, 0, s.width, s.height); g.clip(); r.drawTerrain(s, 0); g.restore();
      r.drawMapMargins(s);
      g.save(); g.beginPath(); g.rect(-300, 0, s.width + 600, s.height); g.clip();
      r.drawPaths(s); r.drawWorldObjects(s); r.drawEffects(s); g.restore();
      r.drawWeatherField(s);
      g.restore();
    } catch (e) { ok = false; try { console.warn('photo', e); } catch (_) {} }
    finally {
      for (const u of annuler.reverse()) { try { u(); } catch (_) {} }
      r.ctx = garde.ctx; r.w = garde.w; r.h = garde.h; r.dpr = garde.dpr; r.camera = garde.camera; r.hour = garde.hour; r.weather = garde.weather; r.clock = garde.clock; r.selectedId = garde.selectedId;
      if (garde.previewHour === undefined) delete r.previewHour; else r.previewHour = garde.previewHour;
      if (garde.photo === undefined) delete r.__photo; else r.__photo = garde.photo;
    }
    return ok;
  }

  /* Un cadre photo prêt à poser dans la page : il se redessine tant que des images arrivent encore. */
  function cadre(snap, largeur = 560) {
    const c = document.createElement('canvas'); c.className = 'ph-photo'; c.width = largeur; c.height = Math.round(largeur / RATIO);
    let essais = 0;
    const essayer = () => { if (!c.isConnected && essais > 0) return; const ok = tirer(c, snap); c.dataset.ok = ok ? '1' : '0'; if (++essais < 6) setTimeout(essayer, [120, 400, 900, 1800, 3200][essais - 1]); };
    requestAnimationFrame(essayer);
    return c;
  }
  const pret = () => !!(R() && R().getScene?.());

  window.CannellePhotos = { saisir, tirer, cadre, cadrer, inscrire, pret };
})();
