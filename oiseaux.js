/* Cannelle World — des oiseaux qui passent au loin, de temps en temps (fichier autonome).
   - Un vol en « V » ou en groupe lâche traverse le ciel au-dessus des montagnes : chaque oiseau bat des ailes
     à son rythme, plane par moments, monte et descend un peu, garde sa place dans la formation.
   - Parfois un ou deux oiseaux passent plus près, au-dessus de la carte : on voit leur ombre glisser sur l'herbe.
   - Près de la mer, des mouettes viennent tourner en planant, puis repartent.
   Rien la nuit, ni sous la pluie ou l'orage ; plus de passages à l'aube et au coucher du soleil.
   Tout est dessiné dans la carte (ça suit le zoom et le déplacement). Aucune image nécessaire. */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore;
  if (!R0?.prototype?.drawWeatherField || !C) return;
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
  const reduced = () => { try { return !!window.CannelleUI?.reduced?.() || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');

  let vols = [];              // les groupes en train de passer
  let prochain = 0, prochainProche = 0, prochainMer = 0, dernier = 0;

  /* ---- un oiseau : son battement d'ailes ---- */
  function oiseau(dx, dy, o) {
    return { dx, dy, phase: rnd(0, TAU), cadence: rnd(.9, 1.15) * (o.cadence || 1), plane: 0, planeFin: 0, prochainPlane: rnd(2, 7) * (o.planeur ? .35 : 1),
      ondule: rnd(0, TAU), taille: rnd(.88, 1.1), bat: 0, retard: rnd(0, .5) };
  }
  // l'angle des ailes : descente rapide, remontée plus lente ; en planant, les ailes restent un peu relevées
  function battre(b, dt, t, o) {
    if (t > b.prochainPlane && !b.plane) { b.plane = 1; b.planeFin = t + rnd(.6, 1.8) * (o.planeur ? 3.2 : 1); }
    if (b.plane && t > b.planeFin) { b.plane = 0; b.prochainPlane = t + rnd(2.5, 8) * (o.planeur ? .3 : 1); }
    if (!b.plane) b.phase += dt * TAU * o.battements * b.cadence;
    const s = Math.sin(b.phase), cible = b.plane ? .22 + Math.sin(t * 1.3 + b.ondule) * .05 : (s > 0 ? s * .95 : s * .7) + .12 * Math.sin(b.phase * 2);
    b.bat += (cible - b.bat) * Math.min(1, dt * (b.plane ? 5 : 22));
  }
  // dessin d'un oiseau vu de loin : deux ailes pleines, effilées, qui se plient au coude, un petit corps
  function dessiner(g, x, y, env, a, sens, couleur, alpha, bout) {
    const up = a * env * .62, coude = env * .26, large = env * .5 * (1 - Math.abs(a) * .28);
    g.save(); g.translate(x, y); g.scale(sens, 1); g.globalAlpha *= alpha; g.fillStyle = couleur;
    for (const c of [-1, 1]) {
      const ex = c * coude, ey = -up * .62 - Math.max(0, a) * env * .05, tx = c * large, ty = -up + (a < 0 ? env * .04 : 0) + env * .03 * c * .0;
      g.beginPath();
      g.moveTo(0, -env * .05);
      g.quadraticCurveTo(ex * .6, ey - env * .1, ex, ey - env * .05);
      g.quadraticCurveTo((ex + tx) / 2, (ey + ty) / 2 - env * .075, tx, ty);
      g.quadraticCurveTo((ex + tx) / 2, (ey + ty) / 2 + env * .06, ex, ey + env * .07);
      g.quadraticCurveTo(ex * .5, ey * .5 + env * .1, 0, env * .055);
      g.closePath(); g.fill();
      if (bout) { g.save(); g.fillStyle = bout; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo((ex + tx) / 2 + c * env * .08, (ey + ty) / 2 - env * .05, ex + (tx - ex) * .55, ey + (ty - ey) * .55 - env * .02); g.quadraticCurveTo((ex + tx) / 2 + c * env * .08, (ey + ty) / 2 + env * .03, tx, ty); g.fill(); g.restore(); }
    }
    // le corps : effilé, la tête vers l'avant, une petite queue
    g.beginPath(); g.ellipse(env * .02, 0, env * .15, env * .06, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(-env * .1, -env * .035); g.lineTo(-env * .24, 0); g.lineTo(-env * .1, env * .04); g.fill();
    g.restore();
  }

  /* ---- les vols ---- */
  function formation(n, genre, pas) {
    const out = [];
    if (genre === 'v') { out.push([0, 0]); for (let i = 1; i < n; i++) { const rang = Math.ceil(i / 2), cote = i % 2 ? -1 : 1; out.push([-rang * pas * rnd(.9, 1.1), cote * rang * pas * rnd(.5, .68)]); } }
    else if (genre === 'ligne') { for (let i = 0; i < n; i++) out.push([-i * pas * rnd(.85, 1.15), i * pas * rnd(.3, .45) + rnd(-2, 2)]); }
    else { for (let i = 0; i < n; i++) out.push([rnd(-n * pas * .45, 0), rnd(-pas * 1.6, pas * 1.6)]); }
    return out;
  }
  function creerVol(s, type) {
    const sens = Math.random() < .5 ? 1 : -1, w = s.width, marge = 420;
    if (type === 'loin') {
      const d = rnd(.35, 1), env = 7 + 9 * d, n = Math.random() < .2 ? (2 + (Math.random() * 2 | 0)) : 5 + (Math.random() * 8 | 0), genre = n < 4 ? 'ligne' : pick(['v', 'v', 'v', 'ligne', 'nuee']);
      const o = { type, sens, env, d, battements: rnd(2.2, 2.9) - d * .5, vitesse: (26 + 30 * d) * sens, x: sens > 0 ? -marge : w + marge, y: rnd(26, 150) + (1 - d) * 30, pente: rnd(-.05, .05), t: 0, ombre: 0 };
      o.oiseaux = formation(n, genre, env * rnd(1.25, 1.6)).map(p => oiseau(p[0], p[1], o)); return o;
    }
    if (type === 'proche') {
      const n = Math.random() < .55 ? 1 : 2 + (Math.random() * 2 | 0), env = rnd(17, 23);
      const o = { type, sens, env, d: 1.6, battements: rnd(3, 3.8), vitesse: rnd(70, 105) * sens, x: sens > 0 ? -marge : w + marge, y: rnd(250, 520), pente: rnd(-.12, .12), t: 0, ombre: rnd(70, 120), sinue: rnd(14, 30), sinueV: rnd(.25, .45) };
      o.oiseaux = formation(n, 'ligne', env * 1.8).map(p => oiseau(p[0], p[1], o)); return o;
    }
    // mouettes : elles arrivent de la mer, tournent en planant près du rivage, puis repartent
    const n = 1 + (Math.random() * 3 | 0), env = rnd(15, 20);
    const o = { type: 'mer', sens, env, d: 1.5, battements: 2.4, planeur: true, x: sens > 0 ? -marge : w + marge, y: rnd(720, 790), t: 0, ombre: rnd(40, 60),
      cx: rnd(w * .25, w * .8), cy: rnd(745, 800), rx: rnd(80, 150), ry: rnd(18, 32), duree: rnd(28, 60), etat: 'arrive', vitesse: rnd(60, 80) * sens, blanc: true };
    o.oiseaux = Array.from({ length: n }, (_, i) => Object.assign(oiseau(0, 0, o), { ang: rnd(0, TAU), tour: rnd(.32, .46) * (Math.random() < .5 ? 1 : -1), rayon: rnd(.7, 1.15), x: o.x - i * 40 * sens, y: o.y + rnd(-14, 14), vx: o.vitesse, vy: 0 }));
    return o;
  }

  function avancer(s, o, dt) {
    o.t += dt;
    if (o.type === 'mer') {
      const fini = o.t > o.duree;
      for (const b of o.oiseaux) {
        battre(b, dt, o.t, o);
        let tx, ty;
        if (fini) { tx = b.x + o.sens * 300; ty = b.y - 20; }
        else { b.ang += b.tour * dt; tx = o.cx + Math.cos(b.ang) * o.rx * b.rayon; ty = o.cy + Math.sin(b.ang) * o.ry * b.rayon; }
        // elles virent en douceur vers leur point du cercle (pas de trajectoire sur des rails)
        const dx = tx - b.x, dy = ty - b.y, n = Math.hypot(dx, dy) || 1, v = fini ? 85 : 62;
        b.vx += (dx / n * v - b.vx) * Math.min(1, dt * 1.4); b.vy += (dy / n * v - b.vy) * Math.min(1, dt * 1.4);
        b.x += b.vx * dt; b.y += b.vy * dt;
      }
      return !(fini && o.oiseaux.every(b => b.x < -460 || b.x > s.width + 460));
    }
    o.x += o.vitesse * dt; o.y += o.vitesse * o.sens * o.pente * dt;
    for (const b of o.oiseaux) battre(b, dt, o.t, o);
    return o.sens > 0 ? o.x - o.env * 14 < s.width + 440 : o.x + o.env * 14 > -440;
  }

  function peindre(r, s, o, lum) {
    const g = r.ctx;
    // au loin : plus petit, plus pâle, bleuté par l'air ; le soir : des silhouettes sombres
    const loin = o.type === 'loin', pale = loin ? (1 - o.d) : 0;
    const sombre = `rgb(${Math.round(38 + pale * 70 - lum.soir * 14)},${Math.round(44 + pale * 78 - lum.soir * 22)},${Math.round(56 + pale * 92 - lum.soir * 26)})`;
    const corps = o.blanc ? `rgb(${Math.round(246 - lum.soir * 40 - lum.nuit * 120)},${Math.round(246 - lum.soir * 60 - lum.nuit * 120)},${Math.round(248 - lum.soir * 70 - lum.nuit * 90)})` : sombre;
    const alpha = (loin ? .62 + o.d * .3 : .95) * (1 - lum.nuit * .55);
    for (const b of o.oiseaux) {
      let x, y, sens = o.sens;
      if (o.type === 'mer') { x = b.x; y = b.y; sens = b.vx >= 0 ? 1 : -1; }
      else {
        const flot = Math.sin(o.t * .9 + b.ondule) * o.env * .16;             // chacun flotte un peu autour de sa place
        x = o.x + b.dx * o.sens + Math.cos(o.t * .5 + b.ondule) * o.env * .12;
        y = o.y + b.dy + flot - b.bat * o.env * .05 + (o.sinue ? Math.sin(o.t * o.sinueV + b.ondule * .2) * o.sinue : 0);
      }
      const env = o.env * b.taille;
      if (o.ombre && y + o.ombre > 236) { g.save(); g.globalAlpha *= .2 * (1 - lum.nuit); g.fillStyle = '#10180c'; g.beginPath(); g.ellipse(x + 10, y + o.ombre, env * .44 * (1 - Math.abs(b.bat) * .3), env * .12, 0, 0, TAU); g.fill(); g.restore(); }
      dessiner(g, x, y - (o.type === 'mer' ? Math.sin(o.t * 1.1 + b.ondule) * 3 : 0), env, b.bat, sens, corps, alpha, o.blanc ? `rgba(60,66,78,${.85 - lum.nuit * .3})` : null);
    }
  }

  /* ---- quand en faire passer ---- */
  function meteo(r) { const w = r.weather || {}; return { pluie: (w.rain || 0) > .25 || !!w.storm || (w.snow || 0) > .4, vent: w.wind || 0 }; }
  function lumiere(r) { let w = { day: 1, sunset: 0, night: 0 }; try { w = C.weights(r.hour); } catch (_) {} return { jour: w.day || 0, soir: w.sunset || 0, nuit: w.night || 0 }; }

  const base = R0.prototype.drawWeatherField;
  R0.prototype.drawWeatherField = function (scene) {
    const out = base.call(this, scene);
    try {
      if (!isMap(this) || reduced()) { vols = []; return out; }
      const now = performance.now() / 1000, dt = Math.min(.05, dernier ? now - dernier : 0); dernier = now;
      const lum = lumiere(this), m = meteo(this), calme = !m.pluie && lum.nuit < .55;
      if (!prochain) { prochain = now + rnd(12, 40); prochainProche = now + rnd(50, 140); prochainMer = now + rnd(25, 90); }
      if (calme) {
        // plus de passages quand le soleil est bas
        const rythme = lum.soir > .3 ? .55 : 1;
        if (now > prochain) { prochain = now + rnd(55, 150) * rythme; if (vols.filter(v => v.type === 'loin').length < 2) vols.push(creerVol(scene, 'loin')); }
        if (now > prochainProche) { prochainProche = now + rnd(120, 300) * rythme; if (!vols.some(v => v.type === 'proche')) vols.push(creerVol(scene, 'proche')); }
        if (now > prochainMer) { prochainMer = now + rnd(100, 260); if (!vols.some(v => v.type === 'mer') && lum.nuit < .2) vols.push(creerVol(scene, 'mer')); }
      }
      if (!vols.length) return out;
      const g = this.ctx; g.save();
      vols = vols.filter(o => avancer(scene, o, dt));
      // les plus lointains d'abord
      for (const o of [...vols].sort((a, b) => a.d - b.d)) peindre(this, scene, o, lum);
      g.restore();
    } catch (_) {}
    return out;
  };

  window.CannelleOiseaux = {
    // pour tester tout de suite : 'loin' (vol au-dessus des montagnes), 'proche' (au-dessus de la carte), 'mer' (mouettes)
    lancer(type) { const r = window.CannelleLand?.getRenderer?.(); if (!r) return false; vols.push(creerVol(r.getScene(), ['loin', 'proche', 'mer'].includes(type) ? type : 'loin')); return true; },
    _vols: () => vols, _avance(sec) { const r = window.CannelleLand?.getRenderer?.(); if (!r) return; const s = r.getScene(); for (let t = 0; t < sec; t += .05) vols = vols.filter(o => avancer(s, o, .05)); }
  };
})();
