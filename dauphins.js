/* Cannelle World — les dauphins (fichier autonome, styles injectés ici).
   Une seule fois (jour 2 après la première visite), en journée, le chibi prévient qu'il croit avoir aperçu des dauphins dans la mer — c'est son seul
   message avant la fin. Si on reste à regarder l'eau : des remous, un dos et un aileron qui passent, un dauphin qui
   saute, un deuxième qui le rejoint, des sauts croisés, un coucou, une queue qui claque… un dernier tour, et ils
   repartent. Jamais plus de trois dauphins à la fois. Le chibi conclut d'un mot.
   Sous l'eau, on les voit vraiment : bleutés, ils s'effacent peu à peu avec la profondeur (jamais d'un coup).
   Image : images/vie-carte/dauphin.webp (dauphin de profil, tête à droite). Sans elle, un dauphin dessiné par le code.
   Mode créateur : window.CannelleDauphins.lancer(), .passage(), .reset(). */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore;
  if (!R0?.prototype?.drawWeatherField || !C) return;
  const KEY = 'cannelleDauphinsV1', DAY = 864e5, TAU = Math.PI * 2, IMG = 'images/vie-carte/dauphin.webp';
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const maintenant = () => Date.now() + (Number(raw('cannelleTimeOffset')) || 0);
  const etat = () => { try { return JSON.parse(raw(KEY) || '{}') || {}; } catch (_) { return {}; } };
  const garder = o => put(KEY, JSON.stringify({ ...etat(), ...o }));
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');
  const surCarte = () => !!document.getElementById('accueil')?.classList.contains('active') && document.visibilityState === 'visible';
  const reduced = () => { try { return !!window.CannelleUI?.reduced?.() || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const premierJour = () => { const v = raw('cannelleSiteFirstVisitDate'); const t = v ? Date.parse(v) || Number(v) : 0; return t ? t + ((Number((()=>{try{return localStorage.getItem('cannelleJoursAbsents')}catch(_){return 0}})())||0)*864e5) : maintenant(); }; // + les jours d'absence (absence.js)

  /* ================= Le dauphin lui-même ================= */
  // Dessiné une fois dans une image (profil, tête à droite) : dos bleu-gris, ventre clair, aileron, nageoire, queue, œil.
  let dessin = null;
  function dauphinDessine() {
    if (dessin) return dessin;
    const c = document.createElement('canvas'); c.width = 520; c.height = 260; const g = c.getContext('2d');
    const corps = new Path2D();
    corps.moveTo(494, 138); corps.quadraticCurveTo(458, 127, 440, 117); corps.quadraticCurveTo(420, 90, 372, 82); corps.quadraticCurveTo(300, 64, 232, 70);
    corps.quadraticCurveTo(150, 80, 86, 112); corps.quadraticCurveTo(62, 121, 46, 118); corps.quadraticCurveTo(24, 98, 4, 84); corps.quadraticCurveTo(22, 112, 28, 128);
    corps.quadraticCurveTo(16, 148, 2, 174); corps.quadraticCurveTo(32, 162, 52, 141); corps.quadraticCurveTo(72, 138, 98, 141); corps.quadraticCurveTo(190, 178, 300, 177);
    corps.quadraticCurveTo(392, 175, 442, 155); corps.quadraticCurveTo(472, 151, 494, 138); corps.closePath();
    const aileron = new Path2D(); aileron.moveTo(276, 70); aileron.quadraticCurveTo(264, 28, 216, 14); aileron.quadraticCurveTo(240, 46, 218, 76); aileron.closePath();
    const nageoire = new Path2D(); nageoire.moveTo(356, 160); nageoire.quadraticCurveTo(334, 204, 290, 216); nageoire.quadraticCurveTo(318, 188, 322, 164); nageoire.closePath();
    const trait = 'rgba(24,44,66,.62)';
    // aileron et nageoire (derrière le corps)
    for (const p of [aileron]) { const d = g.createLinearGradient(0, 10, 0, 220); d.addColorStop(0, '#2f4a66'); d.addColorStop(1, '#4b6b88'); g.fillStyle = d; g.fill(p); g.strokeStyle = trait; g.lineWidth = 2.5; g.lineJoin = 'round'; g.stroke(p); }
    // corps : dégradé du dos vers le ventre
    const d = g.createLinearGradient(0, 62, 0, 180); d.addColorStop(0, '#39587a'); d.addColorStop(.3, '#557896'); d.addColorStop(.56, '#7f9fb8'); d.addColorStop(.74, '#dbe7ef'); d.addColorStop(1, '#f4f8fb');
    g.fillStyle = d; g.fill(corps);
    g.save(); g.clip(corps);
    // le masque sombre du dos qui descend vers l'œil, et la bande claire du flanc
    g.fillStyle = 'rgba(40,66,96,.38)'; g.beginPath(); g.moveTo(500, 132); g.quadraticCurveTo(430, 122, 380, 112); g.quadraticCurveTo(300, 96, 200, 104); g.quadraticCurveTo(120, 112, 40, 122); g.lineTo(0, 60); g.lineTo(520, 60); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.ellipse(300, 138, 150, 13, -.03, 0, TAU); g.fill();
    // reflet mouillé sur le dos
    g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(410, 96); g.quadraticCurveTo(320, 76, 240, 80); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 4; g.beginPath(); g.moveTo(215, 84); g.quadraticCurveTo(160, 92, 118, 108); g.stroke();
    // ombre douce sous le ventre
    g.fillStyle = 'rgba(60,90,120,.18)'; g.beginPath(); g.ellipse(270, 182, 190, 14, 0, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = trait; g.lineWidth = 2.6; g.lineJoin = 'round'; g.stroke(corps);
    // bouche, œil
    g.strokeStyle = 'rgba(24,44,66,.6)'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(490, 140); g.quadraticCurveTo(458, 147, 428, 141); g.stroke();
    g.fillStyle = '#16222e'; g.beginPath(); g.arc(424, 127, 5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(425.6, 125.4, 1.7, 0, TAU); g.fill();
    // la nageoire pectorale, à part : elle pagaie, s'écarte en l'air, fait coucou
    const n = document.createElement('canvas'); n.width = 96; n.height = 84; const h = n.getContext('2d');
    const pn = new Path2D(); pn.moveTo(84, 6); pn.quadraticCurveTo(62, 52, 8, 74); pn.quadraticCurveTo(40, 40, 46, 8); pn.closePath();
    const dn = h.createLinearGradient(0, 0, 0, 84); dn.addColorStop(0, '#3d5b7b'); dn.addColorStop(1, '#5d7f9c'); h.fillStyle = dn; h.fill(pn); h.strokeStyle = trait; h.lineWidth = 2.5; h.lineJoin = 'round'; h.stroke(pn);
    h.strokeStyle = 'rgba(255,255,255,.3)'; h.lineWidth = 3; h.lineCap = 'round'; h.beginPath(); h.moveTo(70, 16); h.quadraticCurveTo(56, 44, 30, 60); h.stroke();
    nageoireDessin = n;
    return (dessin = c);
  }
  let nageoireDessin = null;
  let photo = null, photoEtat = 0; // 0 pas demandé, 1 en cours, 2 là, 3 absente
  function source() {
    if (photoEtat === 0) { photoEtat = 1; const im = new Image(); im.onload = () => { photo = im; photoEtat = 2; }; im.onerror = () => { photoEtat = 3; }; im.src = IMG; }
    return photoEtat === 2 ? photo : dauphinDessine();
  }
  // Le dauphin posé dans la carte. Son corps suit une colonne vertébrale qui se courbe vraiment :
  //   - il se cambre (dos rond) au sommet d'un saut ou quand il roule à la surface ;
  //   - la queue bat de haut en bas, l'onde part du milieu du corps et grandit jusqu'à la nageoire caudale ;
  //   - la tête accompagne un peu, à contre-temps ;
  //   - la nageoire pectorale pivote à son attache (elle pagaie, s'écarte en l'air, fait coucou).
  // L'image (dessinée ou fournie) est découpée en tranches posées et tournées le long de cette colonne.
  function peindreDauphin(g, d, x, y, z, ang, lum) {
    const im = source(), iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight, L = 92 * d.echelle, Hh = L * ih / iw, N = 46, p = d.pose;
    if (!(p.cambre === p.cambre)) p.cambre = 0; if (!(p.queue === p.queue)) p.queue = .5; if (!(p.nageoire === p.nageoire)) p.nageoire = 0;
    // Comme un vrai dauphin : l'avant du corps (tête, thorax) reste presque rigide ; c'est l'arrière — le pédoncule
    // et la nageoire caudale — qui bat de haut en bas, de plus en plus ample vers la queue. La caudale s'incline à
    // contre-temps du pédoncule (elle « rame »), et la tête ne fait que compenser, à peine.
    const colonne = s => { // s : 0 = bout de la queue, 1 = bout du bec ; renvoie le décalage vertical (vers le bas = positif)
      const c = 2 * s - 1, q = Math.max(0, (.46 - s) / .46), bout = Math.max(0, (.13 - s) / .13), t = Math.max(0, (s - .8) / .2);
      return L * (
        p.cambre * .5 * c * c                                      // le corps suit la courbe de sa trajectoire (dos rond au sommet d'un saut)
        + p.queue * .105 * Math.pow(q, 2.1) * Math.sin(p.phase - q * .9)   // battement du pédoncule
        + p.queue * .035 * bout * bout * Math.sin(p.phase - 2.3)           // la caudale, en retard d'un quart de battement
        - p.queue * .011 * t * t * Math.sin(p.phase)                        // la tête compense
      );
    };
    const dessiner = (c, ox, oy) => {
      c.save(); c.translate(ox, oy - z); c.scale(d.dir, 1); c.rotate(ang);
      for (let i = 0; i < N; i++) {
        const s0 = (i + .5) / N, py = colonne(s0), pente = (colonne(Math.min(1, s0 + .02)) - colonne(Math.max(0, s0 - .02))) / (L * (Math.min(1, s0 + .02) - Math.max(0, s0 - .02)));
        c.save(); c.translate((s0 - .5) * L, py); c.rotate(Math.atan(pente)); c.drawImage(im, i * iw / N, 0, iw / N, ih, -L / N / 2 - .6, -Hh / 2, L / N + 1.2, Hh); c.restore();
      }
      // la nageoire pectorale, par-dessus le flanc
      if (im === dessin && nageoireDessin) { const sa = .665, w = L * 96 / 520, h2 = L * 84 / 520; c.save(); c.translate((sa - .5) * L + L * .012, colonne(sa) + Hh * .115); c.rotate(p.nageoire); c.drawImage(nageoireDessin, -w * .875, -h2 * .07, w, h2); c.restore(); }
      c.restore();
    };
    // Sous l'eau : on le voit vraiment, bleuté, de moins en moins net à mesure qu'il s'enfonce — il ne disparaît
    // jamais d'un coup : il s'efface avec la profondeur (plus rien à « fond »).
    const fond = L * PROFONDEUR;
    if (z < L * .75) {
      const k = Math.min(3, Math.max(1, (g.getTransform?.().a || 1))), Wt = Math.ceil(L * 3.4 * k), Ht = Math.ceil((fond + 6) * k);
      const t = tampon || (tampon = document.createElement('canvas')); if (t.width < Wt || t.height < Ht) { t.width = Math.max(t.width, Wt); t.height = Math.max(t.height, Ht); }
      const c = t.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, t.width, t.height);
      c.setTransform(k, 0, 0, k, 0, 0); dessiner(c, L * 1.7, 0);
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(46,124,184,.42)'; c.fillRect(0, 0, L * 3.4, fond + 6);          // l'eau le teinte
      c.globalCompositeOperation = 'destination-in'; const gr = c.createLinearGradient(0, 0, 0, fond);
      gr.addColorStop(0, 'rgba(0,0,0,.86)'); gr.addColorStop(.25, 'rgba(0,0,0,.6)'); gr.addColorStop(.6, 'rgba(0,0,0,.24)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, L * 3.4, fond + 6); // et l'efface avec la profondeur
      c.globalCompositeOperation = 'source-over';
      g.save(); if (lum.nuit > .05) g.globalAlpha *= 1 - lum.nuit * .4; g.drawImage(t, 0, 0, Wt, Ht, x - L * 1.7, y + 1, Wt / k, Ht / k); g.restore();
    }
    // au-dessus de l'eau
    g.save(); g.beginPath(); g.rect(x - L * 1.7, y - 420, L * 3.4, 420 + 1.2); g.clip();
    if (lum.nuit > .05) g.globalAlpha *= 1 - lum.nuit * .4;
    dessiner(g, x, y); g.restore();
  }
  const PROFONDEUR = .95; let tampon = null;

  /* ================= L'eau : remous, gerbes, gouttes, écume ================= */
  let ronds = [], gouttes = [], ecumes = [];
  function rond(x, y, taille, force) { ronds.push({ x, y, t: 0, vie: rnd(1.3, 2), r: taille, f: force == null ? 1 : force }); }
  function gerbe(x, y, n, force, vx) {
    for (let i = 0; i < n; i++) { const a = rnd(-1, 1); gouttes.push({ x: x + rnd(-8, 8), y: y + rnd(-2, 3), z: 0, vx: a * rnd(20, 70) * force + (vx || 0) * rnd(.1, .5), vz: rnd(90, 230) * force * (1 - Math.abs(a) * .35), r: rnd(1, 2.6), vie: 1 }); }
    for (let i = 0; i < 6; i++) ecumes.push({ x: x + rnd(-16, 16) * force, y: y + rnd(-3, 4), r: rnd(5, 11) * force, t: 0, vie: rnd(1.2, 2.2) });
    rond(x, y, 12 * force, 1.4); setTimeout(() => rond(x, y, 8 * force, 1), 220); setTimeout(() => rond(x, y, 6 * force, .8), 520);
    plouf(force);
  }
  function eau(g, dt, lum) {
    const clair = 1 - lum.nuit * .5;
    for (let i = ecumes.length - 1; i >= 0; i--) { const e = ecumes[i]; e.t += dt; if (e.t > e.vie) { ecumes.splice(i, 1); continue; } const q = e.t / e.vie; g.fillStyle = `rgba(255,255,255,${(.5 * (1 - q) * clair).toFixed(3)})`; g.beginPath(); g.ellipse(e.x, e.y, e.r * (1 + q * 1.2), e.r * .36 * (1 + q), 0, 0, TAU); g.fill(); }
    for (let i = ronds.length - 1; i >= 0; i--) { const o = ronds[i]; o.t += dt; if (o.t > o.vie) { ronds.splice(i, 1); continue; } const q = o.t / o.vie, rr = o.r * (1 + q * 3.2); g.strokeStyle = `rgba(255,255,255,${(.6 * (1 - q) * o.f * clair).toFixed(3)})`; g.lineWidth = Math.max(.7, 2.2 * (1 - q)); g.beginPath(); g.ellipse(o.x, o.y, rr, rr * .36, 0, 0, TAU); g.stroke(); }
    for (let i = gouttes.length - 1; i >= 0; i--) {
      const p = gouttes[i]; p.vz -= 520 * dt; p.z += p.vz * dt; p.x += p.vx * dt;
      if (p.z <= 0 && p.vz < 0) { gouttes.splice(i, 1); if (Math.random() < .35) rond(p.x, p.y, 2.5, .5); continue; }
      g.fillStyle = `rgba(${Math.round(232 * clair)},${Math.round(246 * clair)},255,.9)`; g.beginPath(); g.ellipse(p.x, p.y - p.z, p.r, p.r * (1 + Math.min(1.2, Math.abs(p.vz) / 260)), 0, 0, TAU); g.fill();
    }
  }
  let ac = null;
  function plouf(force) { // une éclaboussure, discrète (seulement si le son est déjà permis par un clic)
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') return;
      const n = Math.round(ac.sampleRate * .7), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
      const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2600, ac.currentTime); f.frequency.exponentialRampToValueAtTime(500, ac.currentTime + .6);
      const v = ac.createGain(); v.gain.value = .07 * Math.min(1.4, force); s.connect(f); f.connect(v); v.connect(ac.destination); s.start();
    } catch (_) {}
  }

  /* ================= Les mouvements ================= */
  // Un mouvement : « saut » et « dos » sont des arcs (il part sous la surface, monte, retombe) ;
  // « coucou » : il se dresse hors de l'eau, tête en l'air, et agite sa nageoire ; « queue » : il plonge et sa queue bat la surface.
  let dauphins = [], horloge = 0, scene = null;
  function ajouter(d, type, t, o) {
    const saut = type === 'saut', arc = saut || type === 'dos';
    const h = o?.h ?? (saut ? rnd(46, 60) : 15), prof = saut ? 16 : 18, len = arc ? (o?.len ?? (saut ? rnd(108, 140) : rnd(44, 58))) : 0, dur = o?.dur ?? (saut ? rnd(1.25, 1.45) : arc ? rnd(1.5, 1.9) : type === 'coucou' ? 3.4 : 2.8);
    d.plan.push({ type, t, h: h * d.echelle, prof: prof * d.echelle, len: len * d.echelle, dur, x0: o?.x, dir: o?.dir, sorti: false, rentre: false, claques: 0 });
  }
  function dauphin(x, y, dir, echelle) { return { x, y, dir, echelle: echelle || 1, plan: [], visible: false, sillage: 0, pose: { cambre: 0, queue: .5, phase: rnd(0, 6), nageoire: 0, fleche: 0 } }; }
  const lisse = (v, c, k) => v + (c - v) * Math.min(1, k);
  const AVANT = 1.1, APRES = 1.3; // secondes où on le voit sous l'eau, avant de sortir et après avoir replongé
  function avancer(d, dt, g, lum) {
    const t = horloge, p = d.pose, L = 92 * d.echelle;
    // le mouvement en cours ; entre deux mouvements rapprochés, on passe de l'un à l'autre au moment où il est le plus profond
    let m = d.plan.find(q => t >= q.t && t < q.t + q.dur);
    if (!m) { const fini = [...d.plan].reverse().find(q => t >= q.t + q.dur && t < q.t + q.dur + APRES), avenir = d.plan.find(q => t < q.t && t >= q.t - AVANT); m = fini && avenir ? ((avenir.t - t) < (t - (fini.t + fini.dur)) ? avenir : fini) : (fini || avenir); }
    if (!m) {
      // sous l'eau : il glisse vers son prochain point de sortie, on devine une ombre et quelques remous
      p.phase += dt * 15; p.cambre = lisse(p.cambre, 0, dt * 6);
      const suivant = d.plan.find(q => q.t - AVANT > t);
      if (suivant) { const cible = suivant.x0 ?? d.x, reste = Math.max(.05, suivant.t - AVANT - t); d.x += (cible - d.x) * Math.min(1, dt / reste);
        if (suivant.t - AVANT - t < 1.6) { d.sillage -= dt; if (d.sillage <= 0) { d.sillage = rnd(.5, .9); rond(d.x + rnd(-6, 6), d.y + rnd(-2, 2), 4 * d.echelle, .4); } } }
      return;
    }
    if (m.x0 != null && !m.pose) { d.x = m.x0; m.pose = true; }
    if (m.xd == null) { if (m.dir) d.dir = m.dir; const u0 = Math.min(0, (t - m.t) / m.dur); m.xd = d.x - d.dir * m.len * u0; } // (pris en cours de montée : sans à-coup)
    const u = (t - m.t) / m.dur, demi = 9 * d.echelle, fond = L * PROFONDEUR;
    let x = m.xd, z, ang;
    if (m.type === 'saut' || m.type === 'dos') {
      // l'arc se prolonge sous l'eau des deux côtés : il monte du fond, sort, replonge et s'enfonce en s'effaçant
      x = m.xd + d.dir * m.len * u; z = 4 * m.h * u * (1 - u) - m.prof; ang = -Math.atan(4 * m.h * (1 - 2 * u) / m.len);
      if (z < -m.prof) { const bas = (-m.prof - z), lim = fond * 1.05 - m.prof, zz = lim * (1 - Math.exp(-bas / lim)); ang *= Math.exp(-bas / lim * 1.2); z = -m.prof - zz; } // il se remet à plat en profondeur
      const saut = m.type === 'saut', enLair = z > demi;
      // poussée de la queue pour sortir, puis elle se calme en l'air ; le dos s'arrondit au sommet ; les nageoires s'écartent
      // sous l'eau il bat fort pour prendre son élan (≈3 battements/s) ; une fois en l'air il ne nage plus :
      // un dernier coup de queue à la sortie, puis le corps se tient, simplement arqué, jusqu'à la rentrée
      p.phase += dt * (enLair ? 7 : 19);
      p.queue = lisse(p.queue, saut ? (enLair ? .12 : 1) : .6, dt * (enLair ? 4.5 : 8));
      // la cambrure vient de la trajectoire elle-même : presque droit à la sortie et à la rentrée (là où l'arc est raide),
      // arqué au sommet (là où il tourne) — un dauphin est plus raide que sa courbe, d'où le .5
      const pente0 = 4 * m.h * (1 - 2 * clamp(u, 0, 1)) / m.len, courbure = (8 * m.h / (m.len * m.len)) / Math.pow(1 + pente0 * pente0, 1.5);
      p.cambre = lisse(p.cambre, Math.min(saut ? .26 : .2, .5 * courbure * L / 4 * 2) * (z > -m.prof * 1.5 ? 1 : .3), dt * 6);
      p.nageoire = lisse(p.nageoire, enLair ? -.4 : Math.sin(p.phase * .5) * .16, dt * 5); // en l'air : nageoires un peu écartées, immobiles
      // il crève la surface : gerbe à la sortie, grande gerbe et écume à la rentrée
      if (!m.sorti && z > -demi) { m.sorti = true; if (saut) gerbe(x + d.dir * 14 * d.echelle, d.y, 12, .75 * d.echelle, d.dir * 60); else { rond(x + d.dir * 10, d.y, 7 * d.echelle, .9); souffle(x + d.dir * 22 * d.echelle, d.y, d.echelle); } }
      if (!m.rentre && u > .5 && z < demi * (saut ? 1 : -.2)) { m.rentre = true; if (saut) gerbe(x + d.dir * 20 * d.echelle, d.y, 26, 1.15 * d.echelle, d.dir * 90); else { rond(x + d.dir * 12, d.y, 8 * d.echelle, .9); ecumes.push({ x: x + d.dir * 10, y: d.y, r: 7 * d.echelle, t: 0, vie: 1.4 }); } }
      // l'eau qui ruisselle de son corps pendant le saut
      if (saut && z > 6 && Math.random() < dt * 26) gouttes.push({ x: x + rnd(-26, 26) * d.echelle, y: d.y + rnd(-1, 2), z: Math.max(2, z + rnd(-8, 4)), vx: d.dir * rnd(10, 40), vz: rnd(-20, 30), r: rnd(.8, 1.8), vie: 1 });
    } else {
      // il monte (ou plonge) sur place, tient la pose, puis disparaît
      const uu = (t - (m.t - AVANT)) / (m.dur + AVANT + APRES), entre = Math.min(1, uu / .3), sort = Math.min(1, (1 - uu) / .3), e = Math.max(0, Math.min(entre, sort)), ee = e * e * (3 - 2 * e);
      if (m.type === 'coucou') {
        z = -L * 1.25 + ee * L * 1.43 + Math.sin(t * 5) * 1.6 * ee; ang = -Math.PI / 2 + Math.sin(t * 2.3) * .1 * ee;
        p.phase += dt * 12; p.queue = lisse(p.queue, .55, dt * 5); p.cambre = lisse(p.cambre, -.03, dt * 5); // il godille de la queue, sous l'eau, pour tenir debout
        p.nageoire = lisse(p.nageoire, -.85 + Math.sin(t * 8.5) * .6 * ee, dt * 14); // il agite sa nageoire
        if (!m.sorti && ee > .62) { m.sorti = true; gerbe(x, d.y, 9, .55 * d.echelle, 0); souffle(x, d.y - L * .1, d.echelle); }
      } else {
        z = -L * 1.3 + ee * L * 1.16; ang = Math.PI / 2 + Math.sin(t * 1.7) * .08;
        p.phase += dt * 8.5; p.queue = lisse(p.queue, 1.5 * ee, dt * 6); p.cambre = lisse(p.cambre, 0, dt * 6); p.nageoire = 0;
        const n = Math.floor(p.phase / TAU); if (ee > .9 && n !== m.claques) { m.claques = n; gerbe(x + rnd(-10, 10), d.y, 11, .7 * d.echelle, rnd(-40, 40)); } // chaque battement claque la surface
      }
      if (!m.rentre && uu > .5 && ee < .6) { m.rentre = true; rond(x, d.y, 9 * d.echelle, 1); ecumes.push({ x, y: d.y, r: 8 * d.echelle, t: 0, vie: 1.5 }); }
      if (ee > .55 && Math.random() < dt * 5) rond(x + rnd(-8, 8) * d.echelle, d.y + rnd(-1, 2), 6 * d.echelle, .7);
    }
    if (z > 0 && (m.type === 'saut')) { g.fillStyle = `rgba(10,36,66,${(.2 * (1 - Math.min(.7, z / 140))).toFixed(3)})`; g.beginPath(); g.ellipse(x, d.y + 4, 30 * d.echelle * (1 - Math.min(.5, z / 220)), 6 * d.echelle, 0, 0, TAU); g.fill(); }
    if ((m.type === 'saut' || m.type === 'dos') && Math.abs(z) < demi * 1.4 && Math.random() < dt * 9) rond(x + rnd(-14, 14) * d.echelle, d.y + rnd(-1, 2), 5 * d.echelle, .6);
    d._x = x; d._z = z; d._t = m.type;
    peindreDauphin(g, d, x, d.y, z, ang, lum);
    if (u > .96) d.x = m.xd + d.dir * m.len * Math.max(1, u);
  }
  // le souffle : un petit nuage de vapeur quand il vient respirer
  function souffle(x, y, e) { for (let i = 0; i < 7; i++) gouttes.push({ x: x + rnd(-2, 2), y, z: 6 * e, vx: rnd(-14, 14), vz: rnd(60, 120) * e, r: rnd(.8, 1.5), vie: 1 }); }

  /* ================= Le chibi ================= */
  function css() {
    if (document.getElementById('dph-css')) return;
    const s = document.createElement('style'); s.id = 'dph-css';
    s.textContent = `.dph-chibi{position:fixed;left:26px;bottom:22px;z-index:2147470000;display:flex;align-items:flex-end;gap:6px;max-width:min(560px,calc(100vw - 52px));font-family:Nunito,system-ui,sans-serif;animation:dphIn .45s cubic-bezier(.2,.9,.3,1.15) both;pointer-events:none}
.dph-chibi>img{width:150px;height:150px;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}
.dph-chibi .b{margin-bottom:50px;background:#fffaf1;color:#3a2a1e;border:2px solid #7fc4e8;border-radius:20px;padding:14px 20px;box-shadow:0 18px 44px rgba(0,0,0,.4)}
.dph-chibi .b b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#2f86b8;margin-bottom:4px}
.dph-chibi .b p{margin:0;font-size:15.5px;line-height:1.5;font-weight:600}
.dph-chibi.sort{animation:dphOut .4s ease both}
@keyframes dphIn{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}@keyframes dphOut{to{opacity:0;transform:translateY(18px)}}
@media (max-height:720px){.dph-chibi>img{width:120px;height:120px}.dph-chibi .b{margin-bottom:38px}}`;
    document.head.append(s);
  }
  let bulle = null;
  function dire(texte) {
    css(); if (!bulle) { bulle = document.createElement('div'); bulle.className = 'dph-chibi'; bulle.setAttribute('role', 'status'); bulle.innerHTML = '<img src="images/quiz/chibi-professeur.webp" alt="Cannelle"><div class="b"><b>Cannelle</b><p></p></div>'; document.body.append(bulle); }
    const p = bulle.querySelector('p'); p.textContent = texte; bulle.classList.remove('sort');
    const b = bulle.querySelector('.b'); b.animate?.([{ transform: 'scale(.94)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], { duration: 320 });
  }
  function taire() { const b = bulle; bulle = null; if (!b) return; b.classList.add('sort'); setTimeout(() => b.remove(), 420); }

  /* ================= Le spectacle ================= */
  let spectacle = null; // { repliques:[{t,texte,fait}], fin }
  // la mer libre, à droite (le chibi est en bas à gauche), bien visible
  function zoneMer(s) { return { x0: s.width * .57, x1: s.width * .8, y: s.height * .968 }; } // tout en bas : en pleine eau, loin du sable
  function lancer(force) {
    const r = renderer(); if (!r || !isMap(r) || spectacle) return false;
    if (!force && reduced()) return false;
    scene = r.getScene(); const z = zoneMer(scene); horloge = 0; ronds = []; gouttes = []; ecumes = [];
    cadrer(r); try { window.CannelleSouvenirs?.ajouter?.('dauphins'); } catch (_) {}
    const a = dauphin(z.x1, z.y, -1, 1), b = dauphin(z.x1 + 20, z.y + 12, -1, .92), loin = dauphin(z.x0 + 120, z.y - 34, 1, .6);
    // 1. on guette : des remous, un dos au loin
    ajouter(loin, 'dos', 3.4); ajouter(loin, 'dos', 5.6);
    // 2. il remonte à la surface, deux fois, puis le grand saut
    ajouter(a, 'dos', 7.2, { x: z.x1 }); ajouter(a, 'dos', 9.4); ajouter(a, 'saut', 11.9, { h: 56, len: 132 });
    // 3. le deuxième arrive par la droite ; ils sautent ensemble, en se croisant
    ajouter(b, 'dos', 13.2, { x: z.x1 + 20 }); ajouter(b, 'dos', 15.3);
    ajouter(a, 'dos', 14.6, { dir: 1 }); ajouter(a, 'saut', 17.6, { h: 52, len: 120 });
    ajouter(b, 'saut', 17.75, { h: 60, len: 128 });
    // 4. encore un chacun, plus haut ; puis l'un se dresse pour regarder et fait coucou, l'autre bat l'eau de sa queue
    ajouter(a, 'saut', 21, { dir: -1, h: 66, len: 140 }); ajouter(b, 'saut', 23, { dir: 1, h: 54, len: 120 });
    ajouter(a, 'coucou', 24.2); ajouter(b, 'queue', 26.4);
    // 5. un dernier tour à trois (jamais plus de trois dauphins à l'écran), puis ils repartent vers le large
    ajouter(a, 'dos', 30.4, { dir: 1 }); ajouter(a, 'saut', 32.9, { h: 58, len: 130 }); ajouter(a, 'dos', 35.6); ajouter(a, 'dos', 38);
    ajouter(b, 'dos', 31.2, { dir: 1 }); ajouter(b, 'saut', 34, { h: 52, len: 120 }); ajouter(b, 'dos', 36.8); ajouter(b, 'dos', 39.2);
    const bande = [];
    ajouter(loin, 'saut', 33, { x: z.x0 + 40, h: 44, len: 110 }); ajouter(loin, 'dos', 35.6); ajouter(loin, 'dos', 38);
    // les plus lointains (les plus petits) d'abord
    dauphins = [loin, b, a, ...bande].sort((p, q) => p.y - q.y);
    // Le chibi ne parle que deux fois : pour prévenir, puis tout à la fin. Entre les deux, on regarde.
    spectacle = { regard: 0, fin: 47, repliques: [
      { t: 0, texte: 'Attends… je crois avoir aperçu des dauphins dans la mer ! Regarde bien l’eau, là-bas, et ne la quitte pas des yeux…', duree: 7 },
      { t: 43.2, texte: 'Je sais que tu adores les dauphins. Je suis sûr qu’ils reviendront te voir.', duree: 8 }] };
    garder({ vus: (etat().vus || 0) + 1, fait: (etat().fait || 0) + 1, passage: maintenant() + rnd(4, 9) * 3600000 }); // ensuite : rare
    return true;
  }
  // Bien plus tard, rarement, sans prévenir : un dauphin (parfois deux ou trois) repasse dans la baie.
  function passage() {
    const r = renderer(); if (!r || !isMap(r) || spectacle || dauphins.length) return false;
    scene = r.getScene(); const z = zoneMer(scene), dir = Math.random() < .5 ? 1 : -1, n = Math.random() < .55 ? 1 : 2 + (Math.random() < .4 ? 1 : 0);
    horloge = 0; ronds = []; gouttes = []; ecumes = []; dauphins = []; let fin = 0;
    for (let i = 0; i < n; i++) {
      const prof = Math.random(), d = dauphin(dir > 0 ? z.x0 - rnd(0, 60) : z.x1 + rnd(0, 60), z.y - 36 + prof * 46, dir, .6 + prof * .4); let t = 1.4 + i * rnd(.5, 1.1);
      ajouter(d, 'dos', t); t += rnd(2, 2.4); ajouter(d, 'dos', t); t += rnd(2, 2.4);
      const f = Math.random(); if (f < .5) ajouter(d, 'saut', t); else if (f < .7 && n === 1) ajouter(d, 'coucou', t); else if (f < .85 && n === 1) ajouter(d, 'queue', t); else ajouter(d, 'dos', t);
      t += 3.6; ajouter(d, 'dos', t); fin = Math.max(fin, t + 4); dauphins.push(d);
    }
    dauphins.sort((p, q) => p.y - q.y); spectacle = { regard: 0, fin, repliques: [], discret: true };
    return true;
  }
  // si la mer n'est pas à l'écran (carte zoomée ailleurs), on revient en douceur à la vue d'ensemble
  function cadrer(r) {
    try {
      const s = r.getScene(), n = document.getElementById('site-nav'), bar = n && document.body.classList.contains('cl-world-home') ? Math.max(0, n.getBoundingClientRect().bottom - r.canvas.getBoundingClientRect().top) : 0, b = bar < r.h * .4 ? bar : 0;
      const z = Math.min(r.w / s.width, (r.h - b) / s.height), but = { zoom: z, x: (r.w - s.width * z) / 2, y: b + (r.h - b - s.height * z) / 2 }, c = r.camera;
      if (Math.abs(c.zoom - but.zoom) < .01 && Math.abs(c.x - but.x) < 4 && Math.abs(c.y - but.y) < 4) return;
      const de = { ...c }, t0 = performance.now(), pas = () => { const q = Math.min(1, (performance.now() - t0) / 900), e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; c.zoom = de.zoom + (but.zoom - de.zoom) * e; c.x = de.x + (but.x - de.x) * e; c.y = de.y + (but.y - de.y) * e; if (q < 1) requestAnimationFrame(pas); };
      requestAnimationFrame(pas);
    } catch (_) {}
  }

  /* ================= Dessin dans la carte ================= */
  let dernier = 0, silence = 0;
  const base = R0.prototype.drawWeatherField;
  R0.prototype.drawWeatherField = function (sc) {
    const out = base.call(this, sc);
    try {
      if (!isMap(this) || !spectacle) { dernier = 0; return out; }
      const now = performance.now() / 1000, dt = Math.min(.05, dernier ? now - dernier : 0); dernier = now;
      // le temps n'avance que si on regarde la carte
      if (surCarte()) horloge += dt;
      let w = { day: 1, sunset: 0, night: 0 }; try { w = C.weights(this.hour); } catch (_) {}
      const lum = { soir: w.sunset || 0, nuit: w.night || 0 }, g = this.ctx;
      g.save();
      for (const d of dauphins) avancer(d, dt, g, lum);
      eau(g, dt, lum);
      g.restore();
      for (const q of spectacle.repliques) if (!q.fait && horloge >= q.t) { q.fait = true; dire(q.texte); clearTimeout(silence); silence = setTimeout(taire, (q.duree || 7) * 1000); }
      if (horloge > spectacle.fin) { spectacle = null; dauphins = []; }
    } catch (_) {}
    return out;
  };

  /* ================= Quand ? ================= */
  function libre() {
    if (!surCarte() || reduced()) return false;
    // Une fenêtre réellement AFFICHÉE bloque l'événement. (Avant : la simple présence, même cachée, d'une
    // fenêtre du site dans la page suffisait à tout bloquer : l'événement ne se déclenchait jamais tout seul.)
    const ouverte = e => { try { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && e.getClientRects().length > 0; } catch (_) { return false; } };
    if ([...document.querySelectorAll('[data-cannelle-dialog], dialog[open], .pe-chibi, #srv, .cwt-root, .modal.active, [role="dialog"]:not([hidden])')].some(ouverte)) return false;
    try { if (window.CannelleTutoriel?.running?.()) return false; } catch (_) {}
    const r = renderer(); if (!r || !isMap(r)) return false;
    try { if ((C.weights(r.hour).night || 0) > .2) return false; } catch (_) {} // seulement quand il fait jour sur la carte (l'hiver, la nuit tombe tôt)
    const m = r.weather || {}; if ((m.rain || 0) > .25 || m.storm || (m.snow || 0) > .4) return false;
    return true;
  }
  let depuis = 0;
  setInterval(() => {
    if (spectacle) return;
    if (!libre()) { depuis = 0; return; }
    depuis += 10; if (depuis < 30) return; // la carte est calme depuis une demi-minute
    const e = etat(), t = maintenant();
    // jours fixes (après la première visite, décalés par les absences) : voir le calendrier commun des événements
    const JOURS = [2], n = e.fait || 0, prevu = JOURS[n], suivant = JOURS[n + 1], j = Math.floor((t - premierJour()) / DAY);
    if (prevu != null && j >= prevu) { if (suivant != null && j >= suivant) garder({ fait: n + 1 }); else { lancer(); return; } }
  }, 10000);

  window.CannelleDauphins = {
    lancer: () => { taire(); spectacle = null; dauphins = []; return lancer(true); },
    passage: () => { spectacle = null; dauphins = []; return passage(); },
    reset() { spectacle = null; dauphins = []; taire(); try { localStorage.removeItem(KEY); } catch (_) {} },
    // pour la photo souvenir : les dauphins qu'on voit bien hors de l'eau, là, maintenant
    enLair: () => spectacle ? dauphins.filter(d => d._t === 'saut' && d._z > 26 * d.echelle && d.plan.some(q => horloge >= q.t && horloge < q.t + q.dur)).map(d => [d._x, d.y - d._z, 62 * d.echelle]) : [],
    _photo: {
      saisir: () => spectacle && dauphins.length ? JSON.parse(JSON.stringify({ h: +horloge.toFixed(3), d: dauphins, r: ronds.slice(-30), g: gouttes.slice(-90), e: ecumes.slice(-30) })) : null,
      poser(r, e) {
        const av = { spectacle, dauphins, horloge, ronds, gouttes, ecumes, dernier };
        if (e) { const c = JSON.parse(JSON.stringify(e)); spectacle = { repliques: [], fin: Infinity }; dauphins = c.d; horloge = c.h; ronds = c.r || []; gouttes = c.g || []; ecumes = c.e || []; }
        else { spectacle = null; dauphins = []; }
        dernier = 0; // le temps ne passe pas sur une photo
        return () => { ({ spectacle, dauphins, horloge, ronds, gouttes, ecumes, dernier } = av); };
      }
    },
    _etat: () => ({ horloge, spectacle: !!spectacle, n: dauphins.length, gouttes: gouttes.length, ronds: ronds.length }), _avance(s) { horloge += s; }
  };
})();
