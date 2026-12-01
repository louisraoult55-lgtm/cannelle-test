/* Cannelle World — servir Cannelle soi-même.
   On achète un repas déjà prêt, de l'eau ou des croquettes ; puis, en gros plan, on fait le geste :
   - un repas : on tient l'aliment et on le pose dans l'assiette (il tombe, rebondit, se cale) ;
   - l'eau : on tient la bouteille au-dessus du bol, on garde le clic enfoncé, elle se penche et l'eau coule ;
   - les croquettes : pareil avec le doseur au-dessus de la gamelle.
   Rien n'est payé tant que le geste n'est pas terminé (Annuler = rien de perdu).
   Images : images/service/ (assiette-vide, piece-*, croq0..4, bouteille, doseur, gamelle-pleine). */
(function () {
  'use strict';
  const DIR = 'images/service/', OBJ = 'images/objets/', TAU = Math.PI * 2, W = 960, H = 600;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, alea = (a, b) => a + Math.random() * (b - a);
  const A = () => window.CannelleAffaires;

  /* ---- petit message en bas de l'écran ---- */
  let toastEl = null, toastT = 0;
  function dire(t) {
    if (!document.getElementById('srv-style')) style();
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.id = 'srv-toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3600);
  }
  function style() {
    const st = document.createElement('style'); st.id = 'srv-style';
    st.textContent = '#srv-toast{position:fixed;left:50%;bottom:200px;transform:translate(-50%,14px);z-index:9100;padding:12px 20px;border-radius:999px;background:rgba(36,28,22,.94);color:#fff6e8;font:800 15px/1.2 Nunito,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;max-width:80vw;text-align:center}#srv-toast.on{opacity:1;transform:translate(-50%,0)}' +
      '#srv{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(18,12,8,.62);backdrop-filter:blur(5px);opacity:0;transition:opacity .28s;font-family:Nunito,system-ui,sans-serif}#srv.on{opacity:1}' +
      '#srv .srv-haut{display:flex;align-items:center;gap:14px;width:min(92vw,calc(80vh*1.6));justify-content:space-between}#srv h3{margin:0;color:#fff6e8;font:900 22px/1.15 Nunito,sans-serif;text-shadow:0 2px 8px rgba(0,0,0,.4)}' +
      '#srv button{border:0;border-radius:999px;padding:10px 18px;background:#fffaf1;color:#3a2a1e;font:800 14px/1 Nunito,sans-serif;cursor:pointer}#srv button:hover{background:#fff}' +
      '#srv canvas{width:min(92vw,calc(80vh*1.6));aspect-ratio:1.6;border-radius:26px;box-shadow:0 24px 70px rgba(0,0,0,.5);cursor:none;touch-action:none;background:#5d7c4a}' +
      '#srv p{margin:0;color:#fff6e8;font:800 16px/1.3 Nunito,sans-serif;text-shadow:0 2px 8px rgba(0,0,0,.45);min-height:21px;text-align:center}';
    document.head.appendChild(st);
  }

  /* ---- ce qu'on sert, et dans quoi ---- */
  // récipients : image vide, ouverture (dans l'image), largeur affichée
  const REC = {
    assiette: { nom: 'l’assiette', vide: DIR + 'assiette-vide.webp', l: 600, o: [191.5, 172, 112, 46], sortir: 'Sors d’abord l’assiette du coffre.' },
    gamelle: { nom: 'la gamelle', vide: OBJ + 'gamelle.webp', plein: DIR + 'gamelle-pleine.webp', l: 470, o: [126, 66, 80, 33], sortir: 'Sors d’abord la gamelle du coffre.' },
    bol: { nom: 'le bol', vide: OBJ + 'bol-vide.webp', plein: OBJ + 'bol-plein.webp', l: 470, o: [128, 68, 90, 42], sortir: 'Sors d’abord le bol d’eau du coffre.' }
  };
  // repas : la pièce qu'on tient, combien, sa largeur à l'écran
  const REPAS = {
    poulet: { img: 'piece-poulet', n: 1, l: 390, titre: 'Pose le poulet dans l’assiette' },
    crepes: { img: 'piece-crepes', n: 1, l: 390, titre: 'Pose les crêpes dans l’assiette' },
    nuggets: { img: 'piece-nugget', n: 5, l: 150, titre: 'Pose les nuggets dans l’assiette' },
    'nugget-doree': { src: 'images/vie-ville/nugget-doree.webp', n: 1, l: 230, titre: 'Pose la nugget dorée dans l’assiette' }
  };
  const recipientDe = t => t === 'eau' ? 'bol' : t === 'croquettes' ? 'gamelle' : 'assiette';
  const cache = {};
  const charger = src => cache[src] || (cache[src] = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));

  /* ---- sons (synthétisés) ---- */
  let ac = null, bruit = null, eauG = null;
  function audio() {
    if (ac) { ac.resume?.(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const n = ac.sampleRate, b = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; bruit = b;
      const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .7;
      eauG = ac.createGain(); eauG.gain.value = 0; s.connect(f); f.connect(eauG); eauG.connect(ac.destination); s.start();
    } catch (_) { ac = null; }
  }
  function tic(freq, dur, vol, type) {
    if (!ac) return; try {
      const s = ac.createBufferSource(); s.buffer = bruit; const f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = 2.5;
      const g = ac.createGain(), t = ac.currentTime; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t, Math.random() * .5, dur + .02);
    } catch (_) {}
  }
  function tinte(freq, vol) { if (!ac) return; try { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .55); } catch (_) {} }

  /* ---- le gros plan ---- */
  let V = null; // la séance en cours
  function fermer() {
    if (!V) return; const v = V; V = null; cancelAnimationFrame(v.raf); if (eauG) eauG.gain.value = 0;
    window.removeEventListener('keydown', v.touche, true); v.el.classList.remove('on'); setTimeout(() => v.el.remove(), 300);
  }
  async function ouvrir(type, fin) {
    if (V) return; style();
    const k = recipientDe(type), R = REC[k], rp = REPAS[type];
    const [vide, plein, outil, piece, ...croqs] = await Promise.all([charger(R.vide), R.plein ? charger(R.plein) : null,
      k === 'bol' ? charger(DIR + 'bouteille.webp') : k === 'gamelle' ? charger(DIR + 'doseur.webp') : null,
      rp ? charger(rp.src || DIR + rp.img + '.webp') : null, ...(k === 'gamelle' ? [0, 1, 2, 3, 4].map(i => charger(DIR + 'croq' + i + '.webp')) : [])]);
    if (!vide || (k !== 'assiette' && (!outil || !plein)) || (k === 'assiette' && !piece)) return fin(true); // image absente : on sert sans le geste
    const el = document.createElement('div'); el.id = 'srv';
    el.innerHTML = '<div class="srv-haut"><h3></h3><button type="button">Annuler</button></div><canvas width="' + W + '" height="' + H + '"></canvas><p></p>';
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), titre = el.querySelector('h3'), aide = el.querySelector('p');
    // le récipient, en grand
    const e = R.l / vide.naturalWidth, rw = R.l, rh = vide.naturalHeight * e, rx = W / 2 - rw / 2, ry = k === 'assiette' ? 150 : 205;
    const O = { x: rx + R.o[0] * e, y: ry + R.o[1] * e, rx: R.o[2] * e, ry: R.o[3] * e }; // l'ouverture, à l'écran
    // le décor : la carte, floue, derrière
    const fond = document.createElement('canvas'); fond.width = W; fond.height = H;
    try { const m = window.CannelleLand?.getRenderer?.()?.canvas, f = fond.getContext('2d'); f.filter = 'blur(16px) brightness(.8) saturate(1.1)'; if (m && m.width) { const s = Math.max(W / m.width, H / m.height) * 1.15; f.drawImage(m, (W - m.width * s) / 2, (H - m.height * s) / 2, m.width * s, m.height * s); } else { f.fillStyle = '#5d7c4a'; f.fillRect(0, 0, W, H); } } catch (_) {}
    const v = V = { el, type, k, t: 0, m: { x: W * .72, y: 170, bas: false, vu: false }, fait: false, raf: 0,
      posees: [], chute: null, reste: rp ? rp.n : 0, // repas
      niveau: 0, angle: 0, gouttes: [], ronds: [], tas: [], eclats: [], verse: 0, fondu: 0 }; // eau / croquettes
    titre.textContent = k === 'bol' ? 'Verse l’eau dans le bol' : k === 'gamelle' ? 'Verse les croquettes dans la gamelle' : rp.titre;
    const consigne = () => { aide.textContent = v.fait ? 'C’est servi !' : k === 'assiette' ? (rp.n > 1 ? 'Clique au-dessus de l’assiette pour poser (' + (rp.n - v.reste) + ' / ' + rp.n + ')' : 'Amène-le au-dessus de l’assiette et clique pour le poser') : 'Tiens ' + (k === 'bol' ? 'la bouteille' : 'le doseur') + ' au-dessus ' + (k === 'bol' ? 'du bol' : 'de la gamelle') + ' et garde le clic enfoncé'; };
    consigne();
    const pt = ev => { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H }; };
    const dessus = (x, y, marge) => ((x - O.x) / (O.rx * marge)) ** 2 + ((y - O.y) / (O.ry * marge)) ** 2 < 1;
    cv.addEventListener('pointermove', ev => { const p = pt(ev); v.m.x = p.x; v.m.y = p.y; v.m.vu = true; });
    cv.addEventListener('pointerdown', ev => {
      if (ev.button !== 0 || v.fait) return; ev.preventDefault(); audio(); try { cv.setPointerCapture(ev.pointerId); } catch (_) {}
      const p = pt(ev); v.m.x = p.x; v.m.y = p.y; v.m.vu = true; v.m.bas = true;
      if (k === 'assiette' && !v.chute && v.reste > 0) {
        const sx = p.x, sy = p.y + HAUT; // là où il tombera (l'aliment est tenu au-dessus)
        if (!dessus(sx, sy, 1.25)) { aide.textContent = 'Un peu plus au-dessus de l’assiette…'; return; }
        // il se cale dans le creux de l'assiette
        let dx = (sx - O.x) / (O.rx * .62), dy = (sy - O.y) / (O.ry * .5); const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; }
        if (rp.n === 1) { dx *= .25; dy *= .25; }
        v.chute = { x: O.x + dx * O.rx * .62, y: O.y + dy * O.ry * .5, h: HAUT, vh: 0, rot: v.rotMain, cible: alea(-.25, .25) + (rp.n > 1 ? alea(-.5, .5) : 0), ecrase: 0, miroir: v.miroir, rebonds: 0 };
        if (rp.n === 1) v.chute.cible = 0;
        v.reste--; v.rotMain = alea(-.3, .3); v.miroir = Math.random() < .5;
      }
    });
    const leve = () => { v.m.bas = false; };
    cv.addEventListener('pointerup', leve); cv.addEventListener('pointercancel', leve);
    el.querySelector('button').onclick = () => { fermer(); fin(false); };
    v.touche = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); fermer(); fin(false); } }; window.addEventListener('keydown', v.touche, true);
    const HAUT = 96; v.rotMain = rp && rp.n > 1 ? alea(-.3, .3) : 0; v.miroir = false;
    const pl = piece ? rp.l : 0, ph = piece ? pl * piece.naturalHeight / piece.naturalWidth : 0;
    const terminer = () => { if (v.fait) return; v.fait = true; consigne(); tinte(880, .05); setTimeout(() => tinte(1320, .05), 110); setTimeout(() => { if (V === v) { fermer(); fin(true); } }, 1150); };

    function ombre(x, y, w, h, a) { g.fillStyle = 'rgba(30,20,8,' + a + ')'; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fill(); }
    function dessinPiece(x, y, rot, miroir, ecrase, alpha) {
      g.save(); g.translate(x, y); g.rotate(rot); g.scale((miroir ? -1 : 1) * (1 + ecrase * .5), 1 - ecrase); g.globalAlpha = alpha == null ? 1 : alpha; g.drawImage(piece, -pl / 2, -ph / 2, pl, ph); g.restore();
    }
    // l'outil qui verse : bouteille (goulot en haut) ou doseur (bord à gauche)
    const ol = outil ? (k === 'bol' ? 96 : 250) : 0, oh = outil ? ol * outil.naturalHeight / outil.naturalWidth : 0;
    function bec(x, y, ang) { // d'où ça coule
      if (k === 'bol') return { x: x + Math.sin(ang) * oh * .5, y: y - Math.cos(ang) * oh * .5 };
      const lx = -ol * .34, ly = -oh * .32; return { x: x + lx * Math.cos(ang) - ly * Math.sin(ang), y: y + lx * Math.sin(ang) + ly * Math.cos(ang) };
    }
    let avant = performance.now();
    function pas(now) {
      if (V !== v) return; const dt = Math.min(.033, (now - avant) / 1000); avant = now; v.t += dt;
      const m = v.m;
      /* --- simulation --- */
      if (k === 'assiette') {
        const c = v.chute;
        if (c) {
          c.vh -= 2600 * dt; c.h += c.vh * dt; c.rot += (c.cible - c.rot) * Math.min(1, dt * 9); c.ecrase += (0 - c.ecrase) * Math.min(1, dt * 14);
          if (c.h <= 0) { c.h = 0; if (c.vh < -220 && c.rebonds < 2) { if (!c.rebonds) { tic(260, .12, .5, 'lowpass'); tinte(1900 + Math.random() * 300, .025); } c.ecrase = Math.min(.16, -c.vh / 5200); c.vh = -c.vh * .24; c.rebonds++; } else { c.vh = 0; v.posees.push(c); v.posees.sort((a, b) => a.y - b.y); v.chute = null; consigne(); if (!v.reste) terminer(); } }
        }
      } else {
        // l'outil se penche quand on garde le clic au-dessus du récipient
        const cote = m.x >= O.x ? -1 : 1, auDessus = Math.abs(m.x - O.x) < O.rx * 2.3 && m.y < O.y - 20;
        const verse = m.bas && auDessus && !v.fait, incl = k === 'bol' ? 2.05 : 1.45;
        let cible = verse ? incl : 0; if (k === 'bol') cible *= cote; else cible = -cible; // le doseur verse toujours du côté de son bord
        v.angle += (cible - v.angle) * Math.min(1, dt * 6.5);
        const coule = verse && Math.abs(v.angle) > incl * .72, b = bec(m.x, m.y, v.angle);
        if (eauG && k === 'bol') eauG.gain.value += ((coule ? .11 : 0) - eauG.gain.value) * .2;
        if (coule) {
          v.verse += dt;
          if (k === 'bol') { for (let i = 0; i < 5; i++) v.gouttes.push({ x: b.x + alea(-3, 3), y: b.y + alea(-2, 2), vx: Math.sin(v.angle) * alea(30, 70), vy: alea(40, 110), r: alea(3.5, 6), eau: true }); }
          else if (Math.random() < dt * 34) { v.gouttes.push({ x: b.x + alea(-12, 12), y: b.y + alea(-4, 4), vx: -alea(20, 90), vy: alea(-20, 60), rot: alea(0, TAU), vr: alea(-9, 9), im: croqs[(Math.random() * 5) | 0], l: alea(30, 38) }); }
        }
        for (let i = v.gouttes.length - 1; i >= 0; i--) {
          const p = v.gouttes[i]; p.vy += 1700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.rot != null) p.rot += p.vr * dt;
          const surf = O.y - (k === 'bol' ? O.ry * .1 : Math.min(26, v.tas.length * .5) * (1 - Math.min(1, Math.abs(p.x - O.x) / O.rx)));
          if (p.y >= surf && dessus(p.x, O.y, .92)) {
            v.gouttes.splice(i, 1);
            if (p.eau) { v.niveau = Math.min(1, v.niveau + .0028); if (Math.random() < .16) v.ronds.push({ x: p.x, y: O.y + alea(-6, 8), t: 0 }); if (Math.random() < .3) v.eclats.push({ x: p.x, y: surf, vx: alea(-70, 70), vy: -alea(90, 210), r: alea(1.5, 3), vie: .4 }); }
            else { const px = clamp(p.x + alea(-14, 14), O.x - O.rx * .78, O.x + O.rx * .78), fx = 1 - Math.abs(px - O.x) / O.rx; v.tas.push({ x: px, y: O.y + alea(-.55, .6) * O.ry * Math.sqrt(Math.max(.05, fx)) - Math.min(22, v.tas.length * .45) * fx, rot: alea(0, TAU), im: p.im, l: p.l }); v.niveau = Math.min(1, v.tas.length / 46); tic(alea(1800, 3200), .05, .22); }
          } else if (p.y > H - 40 + alea(-20, 10)) { v.gouttes.splice(i, 1); if (p.eau) v.eclats.push({ x: p.x, y: p.y, vx: alea(-50, 50), vy: -alea(40, 120), r: 2, vie: .3 }); else tic(900, .05, .15); }
        }
        for (let i = v.ronds.length - 1; i >= 0; i--) { v.ronds[i].t += dt; if (v.ronds[i].t > .9) v.ronds.splice(i, 1); }
        for (let i = v.eclats.length - 1; i >= 0; i--) { const p = v.eclats[i]; p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vie -= dt; if (p.vie <= 0) v.eclats.splice(i, 1); }
        if (v.niveau >= 1 && !v.fait) terminer();
        if (v.fait) v.fondu = Math.min(1, v.fondu + dt * 2.2);
      }
      /* --- dessin --- */
      g.clearRect(0, 0, W, H); g.drawImage(fond, 0, 0);
      const lum = g.createRadialGradient(W / 2, H * .62, 60, W / 2, H * .62, 620); lum.addColorStop(0, 'rgba(255,244,214,.2)'); lum.addColorStop(1, 'rgba(20,12,4,.34)'); g.fillStyle = lum; g.fillRect(0, 0, W, H);
      ombre(W / 2 + 10, ry + rh * (k === 'assiette' ? .86 : .93), rw * .5, rh * .16, .3);
      g.drawImage(vide, rx, ry, rw, rh);
      if (k === 'assiette') {
        for (const c of v.posees) { ombre(c.x + 5, c.y + ph * .2, pl * .4, ph * .2, .2); dessinPiece(c.x, c.y - ph * .08, c.rot, c.miroir, 0); }
        const c = v.chute; if (c) { ombre(c.x + 5, c.y + ph * .2, pl * .4 * (1 - c.h / 400), ph * .2 * (1 - c.h / 400), .22 * (1 - c.h / 200)); dessinPiece(c.x, c.y - ph * .08 - c.h, c.rot, c.miroir, c.ecrase); }
        if (v.reste > 0 && !c && m.vu) { // l'aliment en main, au-dessus : son ombre montre où il va tomber
          const sx = m.x, sy = m.y + HAUT, ok = dessus(sx, sy, 1.25), bal = Math.sin(v.t * 3) * 3;
          ombre(sx + 4, sy + ph * .12, pl * .32, ph * .14, ok ? .2 : .1); dessinPiece(m.x, m.y + bal, v.rotMain, v.miroir, 0);
        }
      } else {
        // l'eau qui monte, ou le tas de croquettes
        if (k === 'bol' && v.niveau > 0) {
          const n = v.niveau, f = .5 + .5 * Math.sqrt(n);
          g.save(); g.beginPath(); g.ellipse(O.x, O.y + (1 - n) * O.ry * .32, O.rx * 1.12 * f, O.ry * 1.12 * f, 0, 0, TAU); g.clip(); g.globalAlpha = Math.min(1, n * 2.4); g.drawImage(plein, rx, ry, rw, rh);
          g.globalAlpha = 1; g.lineWidth = 2.5; for (const r of v.ronds) { const q = r.t / .9; g.strokeStyle = 'rgba(255,255,255,' + (.55 * (1 - q)) + ')'; g.beginPath(); g.ellipse(r.x, r.y, 8 + q * 60, (8 + q * 60) * .45, 0, 0, TAU); g.stroke(); }
          g.restore();
          if (v.fondu > 0) { g.globalAlpha = v.fondu; g.drawImage(plein, rx, ry, rw, rh); g.globalAlpha = 1; }
        }
        if (k === 'gamelle') {
          for (const c of v.tas) { g.save(); g.translate(c.x, c.y); g.rotate(c.rot); g.shadowColor = 'rgba(40,20,5,.45)'; g.shadowBlur = 4; g.shadowOffsetY = 3; g.drawImage(c.im, -c.l / 2, -c.l * .42, c.l, c.l * c.im.naturalHeight / c.im.naturalWidth); g.restore(); }
          if (v.fondu > 0) { g.globalAlpha = v.fondu; g.drawImage(plein, rx, ry, rw, rh); g.globalAlpha = 1; }
        }
        // ce qui tombe
        for (const p of v.gouttes) {
          if (p.eau) { const a = Math.atan2(p.vy, p.vx), l = clamp(Math.hypot(p.vx, p.vy) * .03, 6, 26); g.save(); g.translate(p.x, p.y); g.rotate(a); const gr = g.createLinearGradient(0, -p.r, 0, p.r); gr.addColorStop(0, 'rgba(235,248,255,.9)'); gr.addColorStop(.5, 'rgba(150,205,240,.75)'); gr.addColorStop(1, 'rgba(96,160,214,.8)'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, l, p.r, 0, 0, TAU); g.fill(); g.restore(); }
          else { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.drawImage(p.im, -p.l / 2, -p.l / 2, p.l, p.l * p.im.naturalHeight / p.im.naturalWidth); g.restore(); }
        }
        g.fillStyle = 'rgba(225,244,255,.9)'; for (const p of v.eclats) { g.globalAlpha = clamp(p.vie * 3, 0, 1); g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); } g.globalAlpha = 1;
        // l'outil en main
        if (m.vu || v.t > .3) { g.save(); g.translate(m.x, m.y); g.rotate(v.angle); g.shadowColor = 'rgba(20,12,4,.35)'; g.shadowBlur = 18; g.shadowOffsetY = 14; g.drawImage(outil, -ol / 2, -oh / 2, ol, oh); g.restore(); }
        // jauge
        const jx = W / 2 - 110, jy = H - 30; g.fillStyle = 'rgba(20,12,6,.5)'; g.beginPath(); g.roundRect(jx, jy, 220, 12, 6); g.fill(); if (v.niveau > .01) { g.fillStyle = k === 'bol' ? '#8fd0f5' : '#c98b4a'; g.beginPath(); g.roundRect(jx, jy, 220 * v.niveau, 12, 6); g.fill(); }
      }
      v.raf = requestAnimationFrame(pas);
    }
    v.raf = requestAnimationFrame(pas);
  }

  /* ---- l'achat : vérifier, faire le geste, puis seulement payer et poser ---- */
  async function servir(type, scene, TownUI, r) {
    const a = A(); if (!a) return false;
    const cat = scene.catalog.find(c => c.id === type); if (!cat || cat.category !== 'food') return false;
    const offer = TownUI.town.offer(scene, type); if (!offer?.image) return false;
    const k = recipientDe(type), R = REC[k], aller = () => { try { window.navigateTo?.('accueil'); } catch (_) {} };
    if (a.dans(k)) { aller(); dire(R.sortir + ' Clique sur le coffre de Cannelle.'); return true; }
    const pos = a.pos(k); if (!pos) return false;
    if (k === 'bol' ? a.bolPlein() : a.repasSur(k)) { aller(); dire(k === 'bol' ? 'Son bol est déjà plein.' : k === 'gamelle' ? 'Sa gamelle est déjà pleine.' : 'Son assiette est déjà servie.'); return true; }
    if (offer.cost > 0 && (!TownUI.wallet || TownUI.wallet.balance() < offer.cost)) { dire('Il te manque des nuggets pour ça.'); return true; }
    const town = TownUI.town;
    if (k !== 'bol') { // mêmes conditions que la pose, vérifiées avant de commencer
      const act = town.liveActor; if (!act || act.visit || act.carry) { aller(); dire('Attends que Cannelle soit disponible sur la carte.'); return true; }
      try { // Cannelle peut-il venir jusqu'au récipient ?
        const P = window.CannelleProgression, L = window.CannelleLife, base = town.scene(scene), im0 = await charger(offer.image);
        const door = P.mealPoint(base, { x: pos[0], y: pos[1], height: cat.width * im0.naturalHeight / im0.naturalWidth });
        if (!L.freeClear(base, door, door) || !L.freePath(base, [act.x, act.y], door, true)) { aller(); dire('Cannelle ne peut pas venir jusque-là : déplace ' + R.nom + ' sur un endroit dégagé.'); return true; }
      } catch (_) {}
    }
    aller();
    setTimeout(() => ouvrir(type, async fait => {
      if (!fait) return;
      if (k === 'bol') { if (offer.cost > 0 && !TownUI.wallet.spend(offer.cost)) return; a.remplirBol(); return; }
      const im = await charger(offer.image); if (!im) return;
      // le repas va là où est le récipient, même sur un chemin (un bâtiment, lui, ne s'y pose pas)
      const C = window.CannelleLandCore, ancien = C.canPlace; C.canPlace = function (sc, item, opt) { return item && item.type === type ? '' : ancien.apply(this, arguments); };
      let res; const p = a.pos(k) || pos;
      try { res = town.place(scene, type, [p[0], p[1]], TownUI.wallet, { height: cat.width * im.naturalHeight / im.naturalWidth }); } finally { C.canPlace = ancien; }
      if (!res?.ok) dire(res?.message || 'Impossible de servir ici : déplace ' + R.nom + ' sur un passage accessible.');
      else { try { r.focusGoal = null; } catch (_) {} }
    }), 380);
    return true;
  }
  window.CannelleService = { servir, dire, enCours: () => !!V, _ouvrir: ouvrir, _etat: () => V, _fermer: fermer };
})();
