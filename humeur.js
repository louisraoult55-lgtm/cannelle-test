/* Cannelle World — son humeur change sa façon d'être.
   Selon sa faim, sa soif et son bonheur (et jamais de façon fixe : ce sont des envies qui passent),
   Cannelle se comporte autrement :
   - faim : il vient voir son coin (ou sa maison) et attend, de plus en plus insistant ;
   - soif : il halète, puis va boire tout seul à la rivière ou à la fontaine ;
   - très heureux : il fait des tours à toute vitesse ; triste : il boude, se couche, se cache sous sa couverture.
   Rien de grave n'arrive jamais : une caresse, un repas, un jeu, et ça repart. */
(function () {
  'use strict';
  const C = window.CannelleLandCore, L = window.CannelleLife;
  if (!C || !L) return;
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');
  const dog = r => r?.population?.find(p => p.actor?.id === 'cannelle')?.actor || r?.dog || null;
  const Care = () => window.CannelleCare;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const bulle = (n, ms = 3200) => { try { window.CannelleBulles?.reaction?.(n, ms); } catch (_) {} };
  const eau = (x, y) => !!window.CannelleBalle?.eau?.(x, y);

  // l'envoyer quelque part (même principe que la balle et la couverture)
  const lp = L.Life.prototype, choose = lp.choose;
  lp.choose = function (scene, cfg, a, ...rest) {
    if (a?.id === 'cannelle' && a.__humeurTo && !a.__plaidTo && !a.__ballTo && !a.__evtTo && !a.__clicTo) {
      const o = a.__humeurTo; delete a.__humeurTo;
      a.node = o.nodes[0].id; a.freeNodes = o.nodes; scene.dog.nodes = o.nodes; a.freeGoal = o.nodes.at(-1);
      return { node: o.nodes.at(-1), route: o.nodes.slice(1).map(n => n.id), pose: 'idle', reason: o.reason };
    }
    return choose.call(this, scene, cfg, a, ...rest);
  };
  function partir(a, pts, reason) {
    if (a.attention && !a.attention.session) Care()?.release?.(a);
    if (a.routineBrain) { a.routineBrain.active = null; a.routineBrain.next = Math.max(a.routineBrain.next || 0, (a.routineBrain.clock || 0) + 6); }
    a.__humeurTo = { reason, nodes: [{ id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: 'idle', pause: 0 }, ...pts.map(([x, y], i) => ({ id: a.id + '-hum-' + i, x, y, name: reason, tag: 'walk', pose: 'idle', pause: 0 }))] };
    a.route = []; a.goal = null; a.stage = 'rest'; a.wait = 0;
  }
  function aller(r, a, p, reason) {
    const base = r.getScene()._freeBase || r.getScene(), route = L.freePath(base, [a.x, a.y], p, true);
    if (!route?.length) return false; partir(a, route, reason); return true;
  }
  const libre = a => a && !a.attention && !a.visit && !a.carry && !a.__ride && !a.sleeping && a.routineBrain?.active?.key !== 'sleep' && !a.pavilionRest && !a.specialMeal
    && !a.__plaidTo && !a.__ballTo && !a.__evtTo && !a.__clicTo && !a.__humeurTo && !a.requestedFood && a.stage !== 'travel'
    && !window.CannelleBalle?.aLaBalle?.() && !window.CannelleCouverture?.etat?.()?.sous && !window.CannelleCouverture?.tient?.() && !document.querySelector('.cg-gift');

  let action = null, prochain = performance.now() + 20000;
  const fini = (ms) => { action = null; prochain = performance.now() + ms; };

  /* ---- faim : il vient attendre près de son coin (ou de sa maison) ---- */
  function chezLui(r) {
    const s = r.getScene(), base = s._freeBase || s;
    const g = window.CannelleAffaires?.pos?.('gamelle'); if (g) { for (const [dx, dy] of [[0, 16], [22, 10], [-22, 10], [0, 30]]) { const p = [g[0] + dx, g[1] + dy]; if (L.freeClear(base, p, p)) return p; } }
    const c = window.CannelleCoin?.centre?.(r); if (c && L.freeClear(base, c, c)) return c;
    const m = base.items.find(i => i.type === 'maison'); if (!m) return null;
    const d = C.doorPoint(base, m);
    for (const [dx, dy] of [[0, 30], [30, 26], [-30, 26], [0, 46]]) { const p = [d[0] + dx, d[1] + dy]; if (L.freeClear(base, p, p)) return p; }
    return null;
  }
  function faim(r, a, forte) {
    const p = chezLui(r); if (!p) return false;
    if (Math.hypot(a.x - p[0], a.y - p[1]) > 40 && !aller(r, a, p, forte ? 'Attend son repas' : 'Passe voir s’il y a à manger')) return false;
    action = { type: 'faim', forte, t0: performance.now(), arrive: false }; bulle('pensee-gamelle'); return true;
  }
  /* ---- soif : il va boire tout seul ---- */
  function pointDEau(r, a) {
    const s = r.getScene(), base = s._freeBase || s; let best = null;
    const bw = window.CannelleAffaires?.bolPlein?.() ? window.CannelleAffaires.pos('bol') : null;
    if (bw) { for (const [dx, dy, row] of [[-20, 4, 6], [20, 4, 2], [0, 16, 4]]) { const p = [bw[0] + dx, bw[1] + dy]; if (L.freeClear(base, p, p)) return { p, d: Math.hypot(a.x - p[0], a.y - p[1]), row, bol: true }; } }
    const f = s.items.find(i => i.type === 'fontaine-cannelle');
    if (f) { const p = [f.x, f.y + 14]; if (L.freeClear(base, p, p)) best = { p, d: Math.hypot(a.x - p[0], a.y - p[1]), row: 4 }; }
    for (let k = 0; k < 400; k++) {
      const x = k < 150 ? a.x + rnd(-350, 350) : rnd(30, base.width - 30), y = k < 150 ? a.y + rnd(-220, 220) : rnd(320, base.height - 30);
      if (x < 20 || y < 300 || x > base.width - 20 || y > base.height - 20 || eau(x, y) || !L.freeClear(base, [x, y], [x, y])) continue;
      const dd = Math.hypot(a.x - x, a.y - y); if (best && dd >= best.d) continue;
      for (const [ux, uy, row] of [[-1, 0, 2], [1, 0, 6], [0, 1, 0], [0, -1, 4]]) {
        if ([14, 24, 36].some(d => eau(x + ux * d, y + uy * d * .6))) { best = { p: [x, y], d: dd, row }; break; }
      }
    }
    return best;
  }
  function soif(r, a) {
    const w = pointDEau(r, a); if (!w) return false;
    if (w.d > 6 && !aller(r, a, w.p, 'Va boire')) return false;
    action = { type: 'soif', t0: performance.now(), row: w.row, bol: !!w.bol }; bulle('pensee-eau'); return true;
  }
  /* ---- très heureux : des tours à toute vitesse ---- */
  function zoomies(r, a) {
    const s = r.getScene(), base = s._freeBase || s, R = rnd(46, 70), g0 = Math.random() * 6.283, sens = Math.random() < .5 ? 1 : -1, pts = [];
    const cx = a.x - Math.cos(g0) * R, cy = a.y - Math.sin(g0) * R * .5, tours = Math.random() < .5 ? 2 : 3;
    for (let k = 1; k <= tours * 10; k++) { const g = g0 + sens * k * Math.PI / 5, q = [cx + Math.cos(g) * R, cy + Math.sin(g) * R * .5]; if (!L.freeClear(base, q, q) || eau(q[0], q[1])) return false; pts.push(q); }
    partir(a, pts, 'Fait le fou'); action = { type: 'zoomies', t0: performance.now() }; bulle('pensee-vitesse', 2600); return true;
  }
  /* ---- triste : il boude ---- */
  function triste(r, a) {
    const cv = window.CannelleCouverture;
    if (cv && Math.random() < .45 && cv._attirer?.()) { action = { type: 'cache', t0: performance.now() }; bulle('pensee-coeur-brise'); return true; }
    try { Care()?.startRoutine?.(r.life, r.getScene().dog, a, { key: 'lie' }); } catch (_) { return false; }
    a.activity = 'Boude dans son coin'; action = { type: 'boude', t0: performance.now() }; bulle(Math.random() < .5 ? 'reaction-boude' : 'pensee-coeur-brise'); return true;
  }

  function suivre(r, a, t) {
    const A = action, dt = t - A.t0;
    if (dt > 90000 || a.visit || a.carry || a.attention?.session) return fini(20000);
    if (A.type === 'faim') {
      if (!A.arrive) { if (dt < 700 || a.stage === 'travel' || a.__humeurTo) return; A.arrive = true; A.ta = t; Care()?.attend?.(a, A.forte ? 26 : 9); if (a.attention && !a.attention.session) a.attention.idleState = 'sit'; try { Care()?.sitDown?.(a, 0); } catch (_) {} a.activity = A.forte ? 'Attend son repas' : 'Regarde s’il y a à manger'; }
      if ((a.hunger ?? 0) < 45) { if (a.attention && !a.attention.session) a.attention.remaining = .3; return fini(60000); } // on l'a nourri
      if (A.forte && t - A.ta > 9000 && !A.rappel) { A.rappel = true; bulle(Math.random() < .5 ? 'pensee-nugget' : 'pensee-gamelle'); }
      if (!a.attention) return fini(A.forte ? rnd(25000, 50000) : rnd(90000, 200000));
      if (a.attention && !a.attention.session) a.activity = A.forte ? 'Attend son repas' : 'Regarde s’il y a à manger';
      return;
    }
    if (A.type === 'soif') {
      if (!A.boit) {
        a.travelMode = 'walk';
        if (dt < 700 || a.stage === 'travel' || a.__humeurTo) return;
        A.boit = t; a.row = A.row; a.stage = 'rest'; a.state = 'drink'; a.elapsed = 0; a.wait = 7; a.activity = 'Boit à grandes lampées';
      }
      if (t - A.boit < 6500) { a.stage = 'rest'; a.state = 'drink'; a.row = A.row; a.wait = Math.max(a.wait || 0, 1); a.activity = 'Boit à grandes lampées'; if (a.routineBrain) a.routineBrain.active = null; return; }
      a.thirst = Math.min(a.thirst ?? 0, 12); a.state = 'idle'; a.wait = 1; if (A.bol) window.CannelleAffaires?.vider?.('bol'); return fini(120000);
    }
    if (A.type === 'zoomies') {
      a.travelMode = 'run'; a.activity = 'Fait le fou';
      if (dt < 700 || a.stage === 'travel' || a.__humeurTo) return;
      a.joy = Math.max(60, (a.joy ?? 80) - 6); a.energy = Math.max(0, (a.energy ?? 60) - 10);
      return fini(rnd(150000, 400000));
    }
    if (A.type === 'boude') { if (dt > 14000 || (a.joy ?? 0) > 45) return fini(rnd(60000, 150000)); return; }
    if (A.type === 'cache') return fini(rnd(120000, 240000));
  }

  function choisir(r, a) {
    const h = a.hunger ?? 0, s = a.thirst ?? 0, j = a.joy ?? 60, e = a.energy ?? 70, hr = a.worldHour ?? r.hour ?? 12, nuit = hr >= 22 || hr < 7;
    const w = r.weather || {}, pluie = (w.rain || 0) > .12 || (w.snow || 0) > .3;
    if (nuit) return false;
    // la soif passe d'abord (il se débrouille seul), puis la faim, puis l'humeur
    if (s >= 78 && Math.random() < .8) return soif(r, a);
    if (s >= 55 && Math.random() < .25) { if (Math.random() < .5) return soif(r, a); try { Care()?.startRoutine?.(r.life, r.getScene().dog, a, { key: 'pantSit' }); bulle('pensee-eau', 2600); } catch (_) {} prochain = performance.now() + 40000; return true; }
    if (h >= 80 && Math.random() < .7) return faim(r, a, true);
    if (h >= 55 && Math.random() < .2) return faim(r, a, false);
    if (pluie) return false;
    if (j <= 30 && Math.random() < .5) return triste(r, a);
    if (j >= 80 && e >= 55 && h < 60 && s < 60 && Math.random() < .3) return zoomies(r, a);
    return false;
  }
  function tick() {
    const t = performance.now(), r = renderer();
    if (!r || !isMap(r) || !r.life) return;
    const a = dog(r); if (!a) return;
    try {
      if (action) return suivre(r, a, t);
      if (t < prochain) return;
      prochain = t + rnd(9000, 16000);
      if (libre(a)) choisir(r, a);
    } catch (e) { action = null; }
  }
  setInterval(tick, 250);
  window.CannelleHumeur = { etat: () => action && action.type, _forcer(type) { const r = renderer(), a = dog(r); action = null; if (a.attention) Care()?.release?.(a); return ({ faim: () => faim(r, a, true), soif: () => soif(r, a), zoomies: () => zoomies(r, a), triste: () => triste(r, a) })[type]?.(); } };
})();
