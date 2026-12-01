/* Cannelle World — le poisson échoué (fichier autonome, styles injectés ici).
   Une seule fois (jour 11 après la première visite), en journée, un poisson se retrouve échoué sur la plage : il gigote sur le sable. Le chibi le
   signale. On clique sur le poisson : on le relance à l'eau (un bel arc, un plouf), et on le voit vraiment nager —
   il fait un tour, un petit saut de joie, puis repart vers le large. Le chibi remercie, et on gagne quelques Nuggets.
   Tant qu'on ne l'a pas remis à l'eau, il reste là (même si on quitte la carte et qu'on revient).
   Image : images/vie-carte/poisson.webp (poisson de profil, tête à droite, fond transparent). Sans elle, un poisson
   dessiné par le code.
   Mode créateur : window.CannellePoisson.lancer(), .sauver(), .reset(). */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore;
  if (!R0?.prototype?.drawWeatherField || !C) return;
  const KEY = 'cannellePoissonV1', DAY = 864e5, TAU = Math.PI * 2, IMG = 'images/vie-carte/poisson.webp', PRIME = 25;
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
  const lisse = (v, c, k) => v + (c - v) * Math.min(1, k);
  const premierJour = () => { const v = raw('cannelleSiteFirstVisitDate'); const t = v ? Date.parse(v) || Number(v) : 0; return t ? t + ((Number((()=>{try{return localStorage.getItem('cannelleJoursAbsents')}catch(_){return 0}})())||0)*864e5) : maintenant(); }; // + les jours d'absence (absence.js)

  /* ================= Le poisson lui-même ================= */
  let dessin = null;
  function poissonDessine() { // profil, tête à droite
    if (dessin) return dessin;
    const c = document.createElement('canvas'); c.width = 300; c.height = 170; const g = c.getContext('2d'), trait = 'rgba(120,52,10,.7)';
    g.lineJoin = 'round'; g.lineCap = 'round';
    // queue
    const q = new Path2D(); q.moveTo(70, 85); q.quadraticCurveTo(30, 40, 6, 30); q.quadraticCurveTo(26, 85, 6, 140); q.quadraticCurveTo(30, 130, 70, 85); q.closePath();
    let d = g.createLinearGradient(0, 30, 70, 140); d.addColorStop(0, '#ffb14a'); d.addColorStop(1, '#f07a1c'); g.fillStyle = d; g.fill(q); g.strokeStyle = trait; g.lineWidth = 3; g.stroke(q);
    // nageoire dorsale et ventrale
    const no = new Path2D(); no.moveTo(120, 44); no.quadraticCurveTo(150, 6, 196, 20); no.quadraticCurveTo(190, 36, 200, 44); no.closePath();
    const nv = new Path2D(); nv.moveTo(140, 128); nv.quadraticCurveTo(150, 158, 178, 156); nv.quadraticCurveTo(172, 138, 176, 126); nv.closePath();
    for (const p of [no, nv]) { g.fillStyle = '#f58a26'; g.fill(p); g.stroke(p); }
    // corps
    const corps = new Path2D(); corps.moveTo(62, 85); corps.quadraticCurveTo(110, 26, 196, 34); corps.quadraticCurveTo(268, 44, 294, 86); corps.quadraticCurveTo(268, 132, 196, 138); corps.quadraticCurveTo(110, 144, 62, 85); corps.closePath();
    d = g.createLinearGradient(0, 32, 0, 140); d.addColorStop(0, '#f2771a'); d.addColorStop(.45, '#ff9a34'); d.addColorStop(.8, '#ffd9a0'); d.addColorStop(1, '#fff1d8'); g.fillStyle = d; g.fill(corps);
    g.save(); g.clip(corps);
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; for (let x = 96; x < 220; x += 22) for (let y = 56; y < 126; y += 18) { g.beginPath(); g.arc(x + (y % 36 ? 11 : 0), y, 10, -.9, .9); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 7; g.beginPath(); g.moveTo(110, 52); g.quadraticCurveTo(180, 38, 250, 60); g.stroke();
    g.restore(); g.strokeStyle = trait; g.lineWidth = 3; g.stroke(corps);
    // ouïe, nageoire pectorale, bouche, œil
    g.beginPath(); g.arc(214, 86, 34, 2.2, 4.1); g.stroke();
    const np = new Path2D(); np.moveTo(196, 98); np.quadraticCurveTo(168, 96, 152, 116); np.quadraticCurveTo(178, 122, 196, 108); np.closePath(); g.fillStyle = '#f58a26'; g.fill(np); g.stroke(np);
    g.beginPath(); g.moveTo(292, 90); g.quadraticCurveTo(280, 98, 270, 94); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(254, 72, 11, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#1b1410'; g.beginPath(); g.arc(257, 73, 5.6, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(259, 70.6, 2, 0, TAU); g.fill();
    return (dessin = c);
  }
  let photo = null, photoEtat = 0;
  function source() {
    if (photoEtat === 0) { photoEtat = 1; const im = new Image(); im.onload = () => { photo = im; photoEtat = 2; }; im.onerror = () => { photoEtat = 3; }; im.src = IMG; }
    return photoEtat === 2 ? photo : poissonDessine();
  }
  // Le poisson, découpé en tranches le long de son corps : la queue bat (onde qui grandit vers l'arrière).
  // (c : le contexte, déjà placé au centre du poisson et tourné ; L : sa longueur ; batt : ampleur ; phase)
  function tranches(c, L, batt, phase, pli) {
    const im = source(), iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight, Hh = L * ih / iw, N = 18;
    for (let i = 0; i < N; i++) {
      const s = (i + .5) / N, q = 1 - s; // q : 1 à la queue, 0 à la tête
      const dy = L * (batt * .16 * q * q * Math.sin(phase - q * 2.2) + (pli || 0) * .22 * (2 * s - 1) * (2 * s - 1));
      c.drawImage(im, i * iw / N, 0, iw / N, ih, (s - .5) * L - L / N / 2 - .4, dy - Hh / 2, L / N + .8, Hh);
    }
  }
  let tampon = null;
  // sous l'eau : teinté de bleu, un peu effacé (on le voit vraiment, mais « dans » l'eau)
  function peindreDansEau(g, x, y, L, dir, ang, batt, phase, alpha, nuit) {
    const k = Math.min(3, Math.max(1, (g.getTransform?.().a || 1))), T = Math.ceil(L * 1.8 * k);
    const t = tampon || (tampon = document.createElement('canvas')); if (t.width < T || t.height < T) { t.width = t.height = Math.max(t.width, T); }
    const c = t.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, t.width, t.height);
    c.setTransform(k, 0, 0, k, 0, 0); c.save(); c.translate(L * .9, L * .9); c.scale(dir, 1); c.rotate(ang); tranches(c, L, batt, phase, 0); c.restore();
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(40,120,186,.26)'; c.fillRect(0, 0, L * 1.8, L * 1.8); c.globalCompositeOperation = 'source-over';
    g.save(); g.globalAlpha *= alpha * (1 - nuit * .4); g.drawImage(t, 0, 0, T, T, x - L * .9, y - L * .9, T / k, T / k); g.restore();
  }

  /* ================= L'eau et le sable : remous, gouttes, grains ================= */
  let ronds = [], gouttes = [], grains = [];
  function rond(x, y, taille, force) { ronds.push({ x, y, t: 0, vie: rnd(1.2, 1.9), r: taille, f: force == null ? 1 : force }); }
  function gerbe(x, y, n, force) {
    for (let i = 0; i < n; i++) { const a = rnd(-1, 1); gouttes.push({ x: x + rnd(-5, 5), y: y + rnd(-2, 2), z: 0, vx: a * rnd(16, 50) * force, vz: rnd(70, 170) * force * (1 - Math.abs(a) * .35), r: rnd(.9, 2.1) }); }
    rond(x, y, 8 * force, 1.3); setTimeout(() => rond(x, y, 6 * force, 1), 200); setTimeout(() => rond(x, y, 4 * force, .7), 480); plouf(force);
  }
  function sable(x, y, n) { for (let i = 0; i < n; i++) grains.push({ x: x + rnd(-7, 7), y: y + rnd(-1, 2), z: 0, vx: rnd(-26, 26), vz: rnd(24, 70), r: rnd(.7, 1.5), vie: 1 }); }
  function effets(g, dt, nuit) {
    const clair = 1 - nuit * .5;
    for (let i = ronds.length - 1; i >= 0; i--) { const o = ronds[i]; o.t += dt; if (o.t > o.vie) { ronds.splice(i, 1); continue; } const q = o.t / o.vie, rr = o.r * (1 + q * 3); g.strokeStyle = `rgba(255,255,255,${(.6 * (1 - q) * o.f * clair).toFixed(3)})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(o.x, o.y, rr, rr * .38, 0, 0, TAU); g.stroke(); }
    for (let i = gouttes.length - 1; i >= 0; i--) { const p = gouttes[i]; p.vz -= 520 * dt; p.z += p.vz * dt; p.x += p.vx * dt; if (p.z <= 0 && p.vz < 0) { gouttes.splice(i, 1); if (Math.random() < .3) rond(p.x, p.y, 2, .5); continue; } g.fillStyle = `rgba(${Math.round(232 * clair)},${Math.round(246 * clair)},255,.9)`; g.beginPath(); g.ellipse(p.x, p.y - p.z, p.r, p.r * 1.4, 0, 0, TAU); g.fill(); }
    for (let i = grains.length - 1; i >= 0; i--) { const p = grains[i]; p.vz -= 380 * dt; p.z += p.vz * dt; p.x += p.vx * dt; if (p.z <= 0 && p.vz < 0) { grains.splice(i, 1); continue; } g.fillStyle = `rgba(${Math.round(226 * clair)},${Math.round(196 * clair)},${Math.round(140 * clair)},.9)`; g.beginPath(); g.arc(p.x, p.y - p.z, p.r, 0, TAU); g.fill(); }
  }
  let ac = null;
  function plouf(force) { // discret, seulement si le son est déjà permis par un clic
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') return;
      const n = Math.round(ac.sampleRate * .55), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
      const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2600, ac.currentTime); f.frequency.exponentialRampToValueAtTime(500, ac.currentTime + .5);
      const v = ac.createGain(); v.gain.value = .06 * Math.min(1.3, force); s.connect(f); f.connect(v); v.connect(ac.destination); s.start();
    } catch (_) {}
  }

  /* ================= Le chibi ================= */
  function css() {
    if (document.getElementById('psn-css')) return;
    const s = document.createElement('style'); s.id = 'psn-css';
    s.textContent = `.psn-chibi{position:fixed;left:26px;bottom:22px;z-index:2147470000;display:flex;align-items:flex-end;gap:6px;max-width:min(560px,calc(100vw - 52px));font-family:Nunito,system-ui,sans-serif;animation:psnIn .45s cubic-bezier(.2,.9,.3,1.15) both;pointer-events:none}
.psn-chibi>img{width:150px;height:150px;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}
.psn-chibi .b{margin-bottom:50px;background:#fffaf1;color:#3a2a1e;border:2px solid #f2a65a;border-radius:20px;padding:14px 20px;box-shadow:0 18px 44px rgba(0,0,0,.4)}
.psn-chibi .b b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#c96a1b;margin-bottom:4px}
.psn-chibi .b p{margin:0;font-size:15.5px;line-height:1.5;font-weight:600}
.psn-chibi.sort{animation:psnOut .4s ease both}
@keyframes psnIn{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}@keyframes psnOut{to{opacity:0;transform:translateY(18px)}}
@media (max-height:720px){.psn-chibi>img{width:120px;height:120px}.psn-chibi .b{margin-bottom:38px}}`;
    document.head.append(s);
  }
  let bulle = null, silence = 0;
  function dire(texte, duree) {
    css(); if (!bulle) { bulle = document.createElement('div'); bulle.className = 'psn-chibi'; bulle.setAttribute('role', 'status'); bulle.innerHTML = '<img src="images/quiz/chibi-professeur.webp" alt="Cannelle"><div class="b"><b>Cannelle</b><p></p></div>'; document.body.append(bulle); }
    bulle.querySelector('p').textContent = texte; bulle.classList.remove('sort');
    bulle.querySelector('.b').animate?.([{ transform: 'scale(.94)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], { duration: 320 });
    clearTimeout(silence); silence = setTimeout(taire, (duree || 8) * 1000);
  }
  function taire() { clearTimeout(silence); const b = bulle; bulle = null; if (!b) return; b.classList.add('sort'); setTimeout(() => b.remove(), 420); }

  /* ================= L'événement ================= */
  // Le poisson : { phase:'echoue'|'vol'|'nage', x, y (sur le sable), t, … }
  let P = null, dernier = 0, rappel = 0;
  const TAILLE = 46;
  function plage(s) { return { x: s.width * rnd(.635, .7), y: s.height * .886 }; }       // la bande de sable, en bas vers la droite
  function mer(s, x) { return { x: clamp(x + rnd(-14, 14), s.width * .56, s.width * .76), y: s.height * .944 }; }
  function echouer(force) {
    const r = renderer(); if (!r || !isMap(r) || P) return false;
    if (!force && reduced()) return false;
    const s = r.getScene(), e = etat();
    const pos = e.echoue && e.echoue.x > 0 ? { x: e.echoue.x * s.width, y: e.echoue.y * s.height } : plage(s);
    P = { phase: 'echoue', x: pos.x, y: pos.y, t: 0, saut: 0, vz: 0, z: 0, ang: rnd(-.2, .2), cote: 1, phaseQ: 0, prochain: .4, dir: Math.random() < .5 ? 1 : -1 };
    ronds = []; gouttes = []; grains = [];
    garder({ echoue: { x: pos.x / s.width, y: pos.y / s.height } });
    cadrer(r);
    dire('Oh non… un poisson s’est échoué sur la plage ! Regarde, il gigote sur le sable. Clique vite sur lui pour le remettre à l’eau !', 11);
    rappel = 0;
    return true;
  }
  function sauver() {
    if (!P || P.phase !== 'echoue') return false;
    const r = renderer(); if (!r) return false;
    const s = r.getScene(), but = mer(s, P.x);
    P.phase = 'vol'; P.t = 0; P.de = { x: P.x, y: P.y - P.z }; P.vers = but; P.dureeVol = .95;
    taire();
    return true;
  }
  function dansLeau() {
    const r = renderer(), s = r?.getScene?.(); if (!P || !s) return;
    gerbe(P.vers.x, P.vers.y, 14, 1);
    const cx = P.vers.x, cy = P.vers.y;
    P = { phase: 'nage', t: 0, x: cx, y: cy, cx, cy, dir: P.dir, ang: 0, phaseQ: 0, sauta: false, z: 0, alpha: 0, sillage: 0, sx: s.width };
    const e = etat(), n = (e.sauves || 0) + 1;
    garder({ echoue: null, sauves: n, fait: (e.fait || 0) + 1 });
    let prime = false; try { const w = window.CannelleTownUI?.wallet; if (w?.earn) { w.earn(PRIME, 'Poisson remis à l’eau'); prime = true; } } catch (_) {}
    try { const a = r.life?.actors?.get?.('cannelle'); if (a && typeof a.joy === 'number') { a.joy = Math.min(100, a.joy + 4); r.life.careStore?.put?.(a); } } catch (_) {}
    setTimeout(() => dire((n === 1 ? 'Bravo ! Regarde, il nage ! Tu viens de lui sauver la vie.' : 'Et un de plus de sauvé ! Regarde comme il est content de retrouver l’eau.') + (prime ? ' Tiens, ' + PRIME + ' Nuggets pour ta bonne action.' : ''), 9), 900);
  }
  function avancer(g, dt, nuit) {
    const p = P; if (!p) return;
    p.t += dt;
    if (p.phase === 'echoue') {
      // il gigote : de petits sursauts, il retombe sur un flanc puis l'autre, le sable vole ; entre deux, il halète (la queue bat)
      p.prochain -= dt; p.phaseQ += dt * (p.z > 0 ? 26 : 9);
      if (p.z <= 0 && p.prochain <= 0) { p.vz = rnd(52, 96); p.z = .01; p.vr = rnd(2.5, 6) * (Math.random() < .5 ? -1 : 1); p.vx = rnd(-9, 9); p.prochain = Math.random() < .3 ? rnd(1.2, 2.4) : rnd(.32, .7); sable(p.x, p.y, 5); }
      if (p.z > 0) { p.vz -= 420 * dt; p.z += p.vz * dt; p.ang += p.vr * dt; p.x += p.vx * dt; if (p.z <= 0) { p.z = 0; p.cote = -p.cote; p.ang = clamp(p.ang % TAU, -.5, .5) * .5 + rnd(-.18, .18); sable(p.x, p.y, 7); } }
      const L = TAILLE;
      g.save(); g.globalAlpha *= 1 - nuit * .35;
      g.fillStyle = `rgba(60,40,20,${(.26 * (1 - Math.min(1, p.z / 40))).toFixed(3)})`; g.beginPath(); g.ellipse(p.x, p.y + 2, L * .46, L * .13, 0, 0, TAU); g.fill();
      g.translate(p.x, p.y - p.z - L * .12); g.scale(p.dir, p.cote > 0 ? 1 : -1); g.rotate(p.ang);
      tranches(g, L, p.z > 0 ? 1.5 : .55, p.phaseQ, p.z > 0 ? Math.sin(p.phaseQ * .5) * .5 : .12);
      g.restore();
      // un petit repère qui pulse, pour qu'on comprenne qu'on peut cliquer
      const q = (p.t % 1.6) / 1.6; g.strokeStyle = `rgba(255,255,255,${(.75 * (1 - q)).toFixed(3)})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(p.x, p.y, 14 + q * 16, (14 + q * 16) * .42, 0, 0, TAU); g.stroke();
      // si on ne réagit pas, le chibi insiste (une fois par minute, tant qu'on regarde la carte)
      rappel += dt; if (rappel > 60 && !bulle) { rappel = 0; dire('Le pauvre poisson est toujours sur le sable… Clique sur lui pour le remettre à l’eau !', 8); }
    } else if (p.phase === 'vol') {
      // on le relance : un bel arc du sable jusqu'à l'eau, il tournoie
      const u = Math.min(1, p.t / p.dureeVol), x = p.de.x + (p.vers.x - p.de.x) * u, y = p.de.y + (p.vers.y - p.de.y) * u, h = 4 * 58 * u * (1 - u);
      g.save(); g.fillStyle = `rgba(30,40,60,${(.2 * (1 - 4 * u * (1 - u) * .7)).toFixed(3)})`; g.beginPath(); g.ellipse(x, y + 2, TAILLE * .4, TAILLE * .11, 0, 0, TAU); g.fill();
      g.globalAlpha *= 1 - nuit * .35; g.translate(x, y - h); g.scale(p.dir, 1); g.rotate(-u * TAU * 1.5); tranches(g, TAILLE, 1.2, p.t * 30, 0); g.restore();
      if (u >= 1) dansLeau();
    } else {
      // dans l'eau : on le voit nager. Un tour pour se remettre, un petit saut de joie, puis il file vers le large et s'efface.
      const T = p.t; p.phaseQ += dt * (T < 8 ? 13 : 17);
      let x, y, ang = 0, alpha = .92, z = 0;
      if (T < 5.2) { // un tour (ovale) autour de l'endroit où il est tombé
        const a = -Math.PI / 2 + p.dir * (T / 5.2) * TAU, rx = 52, ry = 9; x = p.cx + Math.cos(a) * rx; y = p.cy + ry + Math.sin(a) * ry;
        const vx = -Math.sin(a) * p.dir; p.sens = vx >= 0 ? 1 : -1; ang = Math.cos(a) * .12 * p.dir * p.sens; alpha = Math.min(.92, .3 + T * 1.6);
      } else if (T < 6.5) { // le saut de joie
        const u = (T - 5.2) / 1.3; p.sens = p.dir; x = p.cx + p.dir * 50 * u; y = p.cy; z = 4 * 26 * u * (1 - u) - 4; ang = -Math.atan(4 * 26 * (1 - 2 * u) / 50);
        if (!p.sorti && z > 0) { p.sorti = true; gerbe(x, y, 7, .6); } if (p.sorti && !p.rentre && z < 0 && u > .5) { p.rentre = true; gerbe(x, y, 10, .8); }
      } else { // il repart vers le large : il descend vers le bas de la carte en s'effaçant
        const u = T - 6.5; p.sens = p.dir; x = p.cx + p.dir * (50 + u * 42); y = p.cy + u * 2.2; alpha = Math.max(0, .92 - u / 5.5 * .92);
        if (u > 5.6) { P = null; return; }
      }
      p.x = x; p.y = y; p.sillage -= dt; if (p.sillage <= 0 && z <= 0 && alpha > .3) { p.sillage = rnd(.35, .6); rond(x - (p.sens || 1) * 10, y, 3.2, .45); }
      if (z > 2) { g.save(); g.globalAlpha *= 1 - nuit * .35; g.translate(x, y - z); g.scale(p.sens || 1, 1); g.rotate(ang); tranches(g, TAILLE, .7, p.phaseQ, 0); g.restore(); }
      else peindreDansEau(g, x, y - z, TAILLE, p.sens || 1, ang, 1, p.phaseQ, alpha, nuit);
    }
  }

  // si la plage n'est pas à l'écran (carte zoomée ailleurs), on revient en douceur à la vue d'ensemble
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
  const base = R0.prototype.drawWeatherField;
  R0.prototype.drawWeatherField = function (sc) {
    const out = base.call(this, sc);
    try {
      if (!isMap(this) || this.__photo || (!P && !ronds.length && !gouttes.length)) { dernier = 0; return out; }
      const now = performance.now() / 1000, dt = surCarte() ? Math.min(.05, dernier ? now - dernier : 0) : 0; dernier = now;
      let w = { night: 0 }; try { w = C.weights(this.hour); } catch (_) {}
      const g = this.ctx; g.save(); avancer(g, dt, w.night || 0); effets(g, dt, w.night || 0); g.restore();
    } catch (_) {}
    return out;
  };

  /* ================= Le clic ================= */
  function versScene(r, e) { const b = r.canvas.getBoundingClientRect(), c = r.camera; return [(e.clientX - b.left - c.x) / c.zoom, (e.clientY - b.top - c.y) / c.zoom]; }
  function dessus(e) {
    if (!P || P.phase !== 'echoue') return false;
    const r = renderer(); if (!r || !isMap(r) || e.target !== r.canvas) return false;
    const [x, y] = versScene(r, e), marge = Math.max(30, 18 / (r.camera.zoom || 1));
    return Math.hypot(x - P.x, (y - (P.y - P.z - 4)) * 1.2) < marge;
  }
  let appui = null;
  window.addEventListener('pointerdown', e => { appui = dessus(e) ? [e.clientX, e.clientY] : null; if (appui) e.stopPropagation(); }, true);
  window.addEventListener('pointerup', e => { if (appui && Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) < 12 && dessus(e)) { e.stopPropagation(); sauver(); } appui = null; }, true);
  window.addEventListener('click', e => { if (dessus(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
  window.addEventListener('pointermove', e => { const r = renderer(); if (!r?.canvas || e.target !== r.canvas) return; const d = dessus(e); if (d) { r.canvas.style.cursor = 'pointer'; r.canvas.__psnCurseur = true; } else if (r.canvas.__psnCurseur) { r.canvas.style.cursor = ''; r.canvas.__psnCurseur = false; } }, true);

  /* ================= Quand ? ================= */
  function libre() {
    if (!surCarte() || reduced()) return false;
    // Une fenêtre réellement AFFICHÉE bloque l'événement. (Avant : la simple présence, même cachée, d'une
    // fenêtre du site dans la page suffisait à tout bloquer : l'événement ne se déclenchait jamais tout seul.)
    const ouverte = e => { try { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && e.getClientRects().length > 0; } catch (_) { return false; } };
    if ([...document.querySelectorAll('[data-cannelle-dialog], dialog[open], .pe-chibi, .dph-chibi, #srv, .cwt-root, .modal.active, [role="dialog"]:not([hidden])')].some(ouverte)) return false;
    try { if (window.CannelleTutoriel?.running?.()) return false; } catch (_) {}
    const r = renderer(); if (!r || !isMap(r)) return false;
    try { if ((C.weights(r.hour).night || 0) > .2) return false; } catch (_) {}
    const m = r.weather || {}; if (m.storm || (m.snow || 0) > .4) return false;
    return true;
  }
  let depuis = 0;
  setInterval(() => {
    if (P) return;
    if (!libre()) { depuis = 0; return; }
    depuis += 10; if (depuis < 40) return; // la carte est calme depuis un moment
    const e = etat(), t = maintenant();
    if (e.echoue) { echouer(); return; }                                   // il attendait déjà d'être sauvé
    // jours fixes (après la première visite, décalés par les absences) : voir le calendrier commun des événements
    const JOURS = [11], n = e.fait || 0, prevu = JOURS[n], suivant = JOURS[n + 1], j = Math.floor((t - premierJour()) / DAY);
    if (prevu == null || j < prevu) return;
    if (suivant != null && j >= suivant) { garder({ fait: n + 1 }); return; } // raté : on passe au suivant
    echouer();
  }, 10000);

  window.CannellePoisson = {
    lancer: () => { taire(); P = null; garder({ echoue: null }); return echouer(true); },
    sauver, reset() { P = null; ronds = []; gouttes = []; grains = []; taire(); try { localStorage.removeItem(KEY); } catch (_) {} },
    _etat: () => P ? { phase: P.phase, x: P.x, y: P.y, z: P.z || 0, t: +P.t.toFixed(2) } : null,
    _ecran() { const r = renderer(); if (!P || !r) return null; const b = r.canvas.getBoundingClientRect(), c = r.camera; return [b.left + c.x + P.x * c.zoom, b.top + c.y + (P.y - (P.z || 0) - 4) * c.zoom]; }
  };
})();
