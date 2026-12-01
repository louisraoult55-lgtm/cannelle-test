/* Clics au sol sur la carte (fichier autonome).
   Un clic sur le sol laisse un petit effet (herbe, eau, neige, lucioles la nuit) et Cannelle réagit :
   - il dort : un clic près de lui… « Zzz », deux… « Mmh ? », trois : il se réveille, vexé, et va plus loin ;
   - on clique sur lui encore et encore : « Hé ! », « Arrête… », puis il s'enfuit et boude un moment ;
   - il a la balle dans la gueule : il suit tes clics, puis revient te la donner ;
   - réveillé et pas loin : il te regarde, et parfois vient renifler l'endroit où tu as cliqué ;
   - six clics au même endroit (une fois par jour) : il vient flairer… et déterre des Nuggets ;
   - une avalanche de clics : « Tu fais quoi ? ».
   Rien ne change pour le glisser de la carte, les bâtiments, la balle ou l'appui long sur Cannelle. */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore, L = window.CannelleLife;
  if (!R0?.prototype || !C || !L) return;
  const KEY = 'cannelleClicSolV1';
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const now = () => performance.now();
  const today = () => { const d = new Date(Date.now() + (Number(raw('cannelleTimeOffset')) || 0)); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const dog = R => R?.life?.actors?.get?.('cannelle') || null;
  const Care = () => window.CannelleCare;
  const Balle = () => window.CannelleBalle;
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  const isMap = el => !!el?.classList?.contains('ld-map') && renderer()?.canvas === el;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- Trajets de Cannelle (comme pour la balle : la vie lui demande son prochain trajet) ---------- */
  const lp = L.Life.prototype, choose = lp.choose;
  const trim = (route, a) => { while (route && route.length > 1 && Math.hypot(route[0][0] - a.x, route[0][1] - a.y) < 14) route.shift(); return route; };
  function nodesFor(a, route, o) {
    const nodes = [{ id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: a.pose || 'idle', pause: 0 },
      ...route.map(([x, y], i) => ({ id: a.id + '-clic-' + i, x, y, name: o.name, tag: 'walk', pose: 'idle', pause: 0 }))];
    nodes.at(-1).pose = o.pose;
    return nodes;
  }
  lp.choose = function (scene, cfg, a, ...rest) {
    if (a?.id === 'cannelle' && a.__clicTo && (a.__ballTo || a.__evtTo)) delete a.__clicTo; // la balle et les événements passent avant
    if (a?.id === 'cannelle' && a.__clicTo) {
      const o = a.__clicTo; delete a.__clicTo;
      const base = scene._freeBase || scene, route = trim(L.freePath(base, [a.x, a.y], o.p, true), a);
      if (route && route.length) {
        const nodes = nodesFor(a, route, o);
        a.node = nodes[0].id; a.freeNodes = nodes; scene.dog.nodes = nodes; a.freeGoal = nodes.at(-1); a.urgentFree = !!o.run;
        return { node: nodes.at(-1), route: nodes.slice(1).map(n => n.id), pose: o.pose, reason: o.reason };
      }
    }
    return choose.call(this, scene, cfg, a, ...rest);
  };
  function endRoutine(a) {
    const m = a.routineBrain?.active; if (!m) return;
    a.routineBrain.active = null; a.state = ['sit', 'lie', 'sleep', 'rollSide', 'offerBelly'].includes(m.key) ? (m.key === 'sit' ? 'sit' : 'lie') : 'idle'; a.pose = a.state; a.stage = 'rest'; a.elapsed = 0;
  }
  function anchor(a) {
    const list = a.freeNodes || [], cur = list.find(n => n.id === a.node);
    if (cur && Math.hypot(cur.x - a.x, cur.y - a.y) < 4) return;
    const h = { id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: 'idle', pause: 0 };
    a.freeNodes = [h, ...list.filter(n => n.id !== h.id)]; a.node = h.id;
  }
  // Envoie Cannelle vers p. En pleine marche, il change de cap sans s'arrêter.
  function sendTo(R, a, p, o) {
    const s = R.getScene(), base = s._freeBase || s;
    // Pour fuir ou filer vers un trésor, il n'attend pas de finir son regard vers toi.
    if (o.run) { delete a.lookPending; if (a.bridge) { delete a.bridge; if (a.restoreActivity) delete a.restoreActivity; } }
    if (a.stage === 'travel' && !a.attention) {
      const route = trim(L.freePath(base, [a.x, a.y], p, true), a);
      if (route && route.length) {
        const nodes = nodesFor(a, route, o); endRoutine(a);
        a.node = nodes[0].id; a.freeNodes = nodes; a.freeGoal = nodes.at(-1); a.urgentFree = !!o.run;
        a.route = nodes.slice(1).map(n => n.id); a.goal = { node: nodes.at(-1), route: a.route, pose: o.pose, reason: o.reason }; a.activity = o.reason;
        return true;
      }
    }
    if (a.attention && !a.attention.session) Care()?.release?.(a);
    endRoutine(a); delete a.restMotion; delete a.__ballTo; delete a.__evtTo;
    a.__clicTo = { p, ...o }; anchor(a); a.route = []; a.goal = null; a.stage = 'rest'; a.wait = 0;
    if (['walk', 'run', 'sniffWalk'].includes(a.state)) a.state = 'idle';
    return true;
  }
  // Point libre (atteignable) le plus proche de la cible.
  function freeNear(R, t, rmax) {
    const s = R.getScene(), base = s._freeBase || s;
    for (let r = 0; r <= rmax; r += 6) for (let k = 0; k < 20; k++) {
      const g = k / 20 * Math.PI * 2, q = [t[0] + Math.cos(g) * r, t[1] + Math.sin(g) * r * .8];
      if (L.freeClear(base, q, q)) return q;
    }
    return null;
  }
  // Un point loin de p (pour fuir), dans la direction opposée au clic, que Cannelle peut atteindre.
  function awayFrom(R, a, p, dmin, dmax) {
    const s = R.getScene(), base = s._freeBase || s, g0 = Math.atan2(a.y - p[1], a.x - p[0]) || Math.random() * 6.28;
    for (let tries = 0; tries < 40; tries++) {
      const g = g0 + (Math.random() - .5) * (tries < 20 ? 1.2 : 3), d = rnd(dmin, dmax), q = [a.x + Math.cos(g) * d, a.y + Math.sin(g) * d * .7];
      if (q[1] < 250 || q[0] < 20 || q[0] > s.width - 20) continue;
      if (L.freeClear(base, q, q) && L.freePath(base, [a.x, a.y], q, true)?.length) return q;
    }
    return null;
  }
  function busy(a) {
    return !a || a.visit || a.carry || a.specialMeal || a.__ride || a.attention?.session || a.pavilionRest || a.__evtTo || a.__ballTo ||
      !!document.querySelector('.cg-gift,.pe-chibi[role=dialog]') || !!Balle()?.busy?.();
  }
  // Endormi dehors, ou en pleine sieste dans le pavillon.
  const siestePavillon = a => { const r = a?.pavilionRest, st = r?.steps?.[r.index]; return !!st && ['S’endort', 'Dort au pavillon'].includes(st.activity); };
  const asleep = a => !!a && (a.sleeping || a.routineBrain?.active?.key === 'sleep' || siestePavillon(a));

  /* ---------- Effets et petits mots (dessinés sur la carte) ---------- */
  let effets = [], mot = null;
  function terrain(R, p) {
    if (Balle()?.eau?.(p[0], p[1])) return 'eau';
    if ((R.weather?.winter || 0) > .5 || (R.weather?.snow || 0) > .3) return 'neige';
    try { if (C.weights(R.hour).night > .55) return 'nuit'; } catch (_) {}
    return 'herbe';
  }
  const COULEURS = { herbe: ['#8fcf55', '#c3e67e', '#6fae3c'], eau: ['#e3f6ff', '#b9e4ff', '#ffffff'], neige: ['#ffffff', '#eef6ff', '#ffffff'], nuit: ['#ffe48a', '#fff3c2', '#ffd35c'] };
  function effet(R, p, kind) {
    const s = R.getScene(), k = C.depthScale?.(s, p[1]) || 1, n = kind === 'nuit' ? 4 : 6, bits = [];
    for (let i = 0; i < n; i++) {
      const g = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = rnd(18, 42) * k;
      bits.push({ vx: Math.cos(g) * v, vy: Math.sin(g) * v * (kind === 'nuit' ? .5 : 1), c: COULEURS[kind][i % 3], r: rnd(1.1, 1.9) * k });
    }
    effets.push({ x: p[0], y: p[1], k, kind, t0: now(), bits });
    if (effets.length > 14) effets.shift();
  }
  // Seul texte gardé : le gain de Nuggets (Cannelle, lui, s'exprime par ses bulles d'images).
  function say(texte, ms) { mot = { texte, t0: now(), ms: ms || 1900 }; }
  const bulle = (nom, ms, secours) => { try { window.CannelleBulles?.reaction?.(nom, ms, secours); } catch (_) {} };
  const eff = R0.prototype.drawEffects;
  R0.prototype.drawEffects = function (...args) {
    const out = eff.apply(this, args);
    if (!this.canvas?.classList?.contains('ld-map')) return out;
    const g = this.ctx, t = now();
    effets = effets.filter(e => t - e.t0 < (e.kind === 'nuit' ? 1500 : 1050));
    for (const e of effets) {
      const dur = e.kind === 'nuit' ? 1500 : 1050, u = (t - e.t0) / dur, sec = (t - e.t0) / 1000;
      g.save();
      const ring = (delay, rmax, w) => {
        const v = Math.max(0, Math.min(1, (t - e.t0 - delay) / (dur * .7))); if (v <= 0 || v >= 1) return;
        g.globalAlpha = (1 - v) * .85; g.lineWidth = w * e.k;
        g.beginPath(); g.ellipse(e.x, e.y, (2 + rmax * v) * e.k, (1 + rmax * .42 * v) * e.k, 0, 0, Math.PI * 2); g.stroke();
      };
      if (e.kind === 'eau') { g.strokeStyle = '#eaf8ff'; ring(0, 18, 1.5); ring(170, 12, 1.1); }
      else if (e.kind === 'nuit') {
        g.strokeStyle = '#ffe9a8'; ring(0, 15, 1.3);
        const gl = Math.max(0, 1 - u * 1.6);
        if (gl > 0) { const rg = g.createRadialGradient(e.x, e.y, 0, e.x, e.y, 14 * e.k); rg.addColorStop(0, 'rgba(255,226,140,.55)'); rg.addColorStop(1, 'rgba(255,226,140,0)'); g.globalAlpha = gl; g.fillStyle = rg; g.beginPath(); g.ellipse(e.x, e.y, 14 * e.k, 7 * e.k, 0, 0, Math.PI * 2); g.fill(); }
      } else { g.strokeStyle = e.kind === 'neige' ? '#ffffff' : 'rgba(255,255,255,.95)'; ring(0, 16, 1.5); }
      for (const b of e.bits) {
        let x, y, a;
        if (e.kind === 'nuit') { x = e.x + b.vx * sec * .6 + Math.sin(sec * 6 + b.r * 9) * 2 * e.k; y = e.y - 2 * e.k + b.vy * sec * 1.4 - 10 * sec * e.k; a = Math.max(0, 1 - u) * (.6 + .4 * Math.sin(sec * 14 + b.r * 7)); }
        else { x = e.x + b.vx * sec; y = e.y - 1 + b.vy * sec + 120 * e.k * sec * sec; a = Math.max(0, 1 - u * 1.15); if (y > e.y + 2) continue; }
        g.globalAlpha = a; g.fillStyle = b.c; g.beginPath(); g.arc(x, y, b.r, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    // Petit mot au-dessus de Cannelle
    if (mot) {
      const a = dog(this), s = this.getScene?.(), age = t - mot.t0;
      if (!a || age > mot.ms || a.visit?.phase === 'inside' || a.__ride) { if (age > mot.ms) mot = null; }
      else {
        const k = C.depthScale?.(s, a.y) || 1, size = s.dog?.size || 60, hx = a.x, hy = a.y - size * k * .3 - Math.min(1, age / 600) * 14;
        const pop = age < 160 ? .75 + .25 * age / 160 : 1, fade = Math.min(1, (mot.ms - age) / 300);
        const fs = Math.max(6, 7.6 * k) * pop;
        g.save(); g.globalAlpha = fade; g.font = `900 ${fs}px Nunito, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const w = g.measureText(mot.texte).width + fs * 1.2, h = fs * 1.75;
        g.lineWidth = Math.max(2, fs * .28); g.strokeStyle = 'rgba(70,30,8,.9)'; g.strokeText(mot.texte, hx, hy - h / 2);
        g.fillStyle = '#ffd24a'; g.fillText(mot.texte, hx, hy - h / 2); g.restore();
      }
    }
    return out;
  };

  /* ---------- Réactions ---------- */
  let dogClicks = [], groundClicks = [], sleepClicks = [], boudeUntil = 0, lastLook = 0, lastCurious = 0, lastFrenzy = 0, treasure = null;
  const st = () => { try { return JSON.parse(raw(KEY) || '{}') || {}; } catch (_) { return {}; } };

  function wake(R, a) {
    sleepClicks = []; try{window.CannelleSouvenirs?.ajouter('reveil');}catch(_){}
    bulle('reaction-reveil-grognon', 2600);
    // Dans le pavillon : il se réveille, se relève et s'en va (la suite de sa visite).
    if (a.pavilionRest) {
      const r = a.pavilionRest, k = r.steps.findIndex((st, i) => i > r.index && st.activity === 'Se réveille');
      if (k > 0) { r.index = k; r.time = 0; }
      return;
    }
    Care()?.attend?.(a, 2.4);
    if (a.attention && !a.attention.session) { a.attention.idleState = 'lie'; a.activity = 'Réveillé en sursaut'; }
    setTimeout(() => {
      const R2 = renderer(), b = dog(R2); if (!R2 || !b || b !== a) return;
      if (b.attention && !b.attention.session) Care()?.release?.(b);
      if (busy(b) || b.attention) return;
      const q = awayFrom(R2, b, [b.x + rnd(-20, 20), b.y + 20], 110, 200);
      if (q) sendTo(R2, b, q, { pose: 'idle', reason: 'Va se recoucher plus loin, vexé', name: 'Un coin tranquille' });
    }, 2700);
  }
  function flee(R, a, p) {
    dogClicks = []; boudeUntil = now() + 30000;
    try { window.CannelleCareUI?.close?.(); } catch (_) {}
    bulle('reaction-colere', 2800);
    const q = awayFrom(R, a, p, 220, 330);
    if (q) sendTo(R, a, q, { pose: 'idle', reason: 'S’enfuit, agacé (il boude)', name: 'Loin de toi', run: true });
  }
  function startTreasure(R, a, p) {
    const q = freeNear(R, p, 40); if (!q) return false;
    put(KEY, JSON.stringify({ ...st(), tresor: today() }));
    groundClicks = [];
    bulle('reaction-flaire', 2200, 'pensee-question');
    sendTo(R, a, q, { pose: 'sniff', reason: 'Flaire quelque chose sous la terre…', name: 'L’endroit mystérieux', run: true });
    treasure = { q, t0: now(), arrived: 0 };
    return true;
  }
  function tickTreasure() {
    if (!treasure) return;
    const R = renderer(), a = dog(R), t = now();
    if (!R || !a || t - treasure.t0 > 25000) { treasure = null; return; }
    const d = Math.hypot(a.x - treasure.q[0], a.y - treasure.q[1]);
    if (!treasure.arrived && d < 22 && a.stage !== 'travel') treasure.arrived = t;
    if (treasure.arrived && t - treasure.arrived > 1600) {
      const gain = 3; treasure = null;
      try { window.cannelleEarnNuggets?.(gain, 'Trésor déterré par Cannelle'); } catch (_) {}
      say('+' + gain + ' Nuggets', 2600); try{window.CannelleSouvenirs?.ajouter('tresor');}catch(_){} bulle('reaction-tresor', 2800, 'pensee-nugget');
      for (let i = 0; i < 3; i++) setTimeout(() => { const R2 = renderer(), b = dog(R2); if (R2 && b) effet(R2, [b.x + rnd(-6, 6), b.y + 3], 'nuit'); }, i * 180);
    }
  }
  setInterval(tickTreasure, 250);

  function onDog(R, a, p, e) {
    const t = now();
    if (asleep(a)) { e.cannelleCarryHandled = true; nearSleep(R, a); return; }
    if (t < boudeUntil) { e.cannelleCarryHandled = true; bulle('reaction-boude', 2200); return; }
    dogClicks = dogClicks.filter(x => t - x < 4000); dogClicks.push(t);
    const n = dogClicks.length;
    if (n === 3) bulle('reaction-agace', 1800);
    else if (n === 4) bulle('reaction-agace', 1800);
    else if (n >= 5 && !busy(a)) { e.cannelleCarryHandled = true; flee(R, a, p); }
  }
  function nearSleep(R, a) {
    const t = now();
    // Il faut insister : il dort profondément.
    sleepClicks = sleepClicks.filter(x => t - x < 8000); sleepClicks.push(t);
    const n = sleepClicks.length;
    if (n <= 2) bulle('reaction-dodo', 1800); else if (n <= 4) bulle('reaction-un-oeil', 1800); else wake(R, a);
  }
  function onGround(R, p) {
    const t = now(), kind = terrain(R, p), a = dog(R);
    effet(R, p, kind);
    groundClicks = groundClicks.filter(c => t - c.t < 6000); groundClicks.push({ x: p[0], y: p[1], t });
    if (!a || a.visit || a.__ride) return;
    // La balle dans la gueule : il suit tes clics
    if (kind !== 'eau' && Balle()?.aLaBalle?.()) { Balle().suivre(p); return; }
    const d = Math.hypot(a.x - p[0], a.y - p[1]);
    if (asleep(a)) { if (d < 130) nearSleep(R, a); return; }
    // Six clics au même endroit : un trésor (une fois par jour)
    const same = groundClicks.filter(c => Math.hypot(c.x - p[0], c.y - p[1]) < 40).length;
    if (same >= 6 && st().tresor !== today() && !busy(a) && kind !== 'eau' && startTreasure(R, a, p)) return;
    // Une avalanche de clics
    if (groundClicks.filter(c => t - c.t < 3000).length >= 10 && t - lastFrenzy > 60000) { lastFrenzy = t; bulle('reaction-perplexe', 2200, 'pensee-question'); Care()?.requestLook?.(a); return; }
    if (busy(a) || t < boudeUntil || a.attention) return;
    // Curieux : il vient parfois renifler l'endroit (pas dans l'eau)
    if (kind !== 'eau' && d < 320 && d > 40 && t - lastCurious > 25000 && Math.random() < .3) {
      const q = freeNear(R, p, 30);
      if (q) { lastCurious = t; lastLook = t; bulle('pensee-question', 1800); sendTo(R, a, q, { pose: 'sniff', reason: 'Vient renifler où tu as cliqué', name: 'Là où tu as cliqué' }); return; }
    }
    // Sinon il tourne la tête vers toi
    if (d < 280 && t - lastLook > 3500) { lastLook = t; if (d < 60) bulle('reaction-surpris', 1600); Care()?.requestLook?.(a); }
  }

  /* ---------- Les clics ---------- */
  let press = null;
  addEventListener('pointerdown', e => {
    press = null;
    if (!isMap(e.target) || e.button !== 0 || e.isPrimary === false) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now() };
  }, true);
  addEventListener('pointermove', e => {
    if (press && press.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) press = null;
  }, true);
  addEventListener('pointercancel', () => { press = null; }, true);
  addEventListener('pointerup', e => {
    const pr = press; press = null;
    if (!pr || pr.id !== e.pointerId || !isMap(e.target) || now() - pr.t > 450) return;
    if (!onMap() || document.querySelector('.ld-is-placing') || window.cannelleTutorialRunning) return;
    if (Balle()?.etat?.ball?.mode === 'held') return; // c'était la balle
    if (window.CannelleCouverture?.tient?.()) return; // c'était la couverture
    const R = renderer(); if (!R) return;
    const p = R.point(e), a = dog(R);
    if (a?.carry) return;
    let hitDog = false; try { hitDog = window.CannelleCareUI?.hit?.(R, p) === 'cannelle'; } catch (_) {}
    if (hitDog && a) { onDog(R, a, p, e); return; }
    const s = R.getScene();
    // Clic sur une assiette ou une gamelle posée : on encourage Cannelle à y aller.
    try {
      const P = window.CannelleProgression, food = P?.isFoodType && [...s.items].sort((x, y) => y.y - x.y).find(i => P.isFoodType(i.type) && C.itemContains(s, i, p));
      if (food) {
        effet(R, p, terrain(R, p));
        const ok = P.inciter(R.life, food), eau = food.type === 'eau';
        if (a && !a.visit) bulle(ok ? (eau ? 'pensee-eau' : 'pensee-gamelle') : 'pensee-pas-envie', 2000);
        return;
      }
    } catch (_) {}
    try {
      const it = window.CannelleBuildingUI?.hit?.(s, p);
      if (it && it.type !== 'pavillon-repos') return;
    } catch (_) {}
    onGround(R, p);
  }, true);

  window.CannelleClicSol = { _dire: (t, ms) => say(t, ms), etat: () => ({ boude: Math.max(0, Math.round((boudeUntil - now()) / 1000)), dogClicks: dogClicks.length, sleepClicks: sleepClicks.length, tresor: st().tresor || null, enCours: !!treasure }), _reset() { put(KEY, '{}'); boudeUntil = 0; dogClicks = []; sleepClicks = []; groundClicks = []; lastCurious = 0; lastLook = 0; } };
})();
