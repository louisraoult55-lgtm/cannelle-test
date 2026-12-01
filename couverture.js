/* La couverture de Cannelle : un plaid avec une vraie physique de tissu (fichier autonome).
   - Le plaid est une grille de points reliés (comme un vrai tissu) : gravité, frottement sur le sol,
     il se plie, pend et ondule quand on le tient et qu'on le bouge.
   - On l'attrape à la souris là où on clique : il pend depuis ce point et suit la main.
   - Lâché au-dessus de Cannelle, il lui tombe dessus et se pose sur son dos : on voit la bosse.
     Selon son humeur, Cannelle reste dessous, ou on voit son arrière-train dépasser, ou il ressort :
     la bosse avance jusqu'au bord et il sort de dessous la couverture.
   - Posé sur Cannelle quand il dort ou se repose allongé, le plaid couvre son corps et laisse
     sa tête à l'air libre.
   - Quand le plaid est à plat par terre, Cannelle marche dessus comme sur un tapis.
   Image du motif : images/objets/couverture.webp (vue de dessus, carrée). Sans elle, le plaid n'apparaît pas. */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore, L = window.CannelleLife;
  if (!R0?.prototype || !C || !L) return;
  const IMG = 'images/objets/couverture.webp', KEY = 'cannelleCouvertureV1';
  const NX = 17, NY = 15, F = .5, GRAV = 900, ITER = 10, HOLD_Z = 34;
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');
  const dog = r => r?.life?.actors?.get?.('cannelle') || null;
  const Care = () => window.CannelleCare;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };

  const tex = new Image(); let texOk = false;
  tex.onload = () => { texOk = true; }; tex.src = IMG;

  /* ---------------- Le tissu ---------------- */
  let cloth = null;
  // Coordonnées « vraies » : x = x de la carte, y = profondeur dépliée (y carte / F), z = hauteur.
  function make(cx, cyMap, k) {
    const sp = 7.7 * k, pts = [], cons = [], Y0 = cyMap / F;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const x = cx + (i - (NX - 1) / 2) * sp, y = Y0 + (j - (NY - 1) / 2) * sp;
      pts.push({ x, y, z: 0, px: x, py: y, pz: 0 });
    }
    const add = (a, b, s) => { const A = pts[a], B = pts[b]; cons.push([a, b, Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z), s]); };
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const id = j * NX + i;
      if (i < NX - 1) add(id, id + 1, 1);
      if (j < NY - 1) add(id, id + NX, 1);
      if (i < NX - 1 && j < NY - 1) { add(id, id + NX + 1, .7); add(id + 1, id + NX, .7); }
      if (i < NX - 2) add(id, id + 2, .18);
      if (j < NY - 2) add(id, id + 2 * NX, .18);
    }
    cloth = { pts, cons, k, sp, pin: null, sous: false, reaction: null, calme: 0, cache: null, posed: true };
  }
  function centre() {
    let x = 0, y = 0; for (const p of cloth.pts) { x += p.x; y += p.y; }
    return [x / cloth.pts.length, y / cloth.pts.length * F];
  }
  function save() { if (!cloth) return; const [x, y] = centre(); put(KEY, JSON.stringify({ x: Math.round(x), y: Math.round(y), plie: !!cloth.plie, ici: !!(cloth.plie && cloth.ici) })); }
  function home(r) {
    const s = r.getScene(), base = s._freeBase || s;
    try { const v = JSON.parse(raw(KEY) || 'null'); if (v && v.plie && v.ici && Number.isFinite(v.x) && Number.isFinite(v.y) && v.x > 20 && v.x < s.width - 20 && v.y > 260 && v.y < s.height - 20) return [v.x, v.y, true]; } catch (_) {} // repliée sur place (double-clic)
    try { const v = JSON.parse(raw(KEY) || 'null'); if (v && ((window.CannelleCoin?.pose(r) || window.CannelleAffaires?.coffre?.(r)) ? v.plie === false : true) && Number.isFinite(v.x) && Number.isFinite(v.y) && v.x > 20 && v.x < s.width - 20 && v.y > 260 && v.y < s.height - 20 && !window.CannelleBalle?.eau?.(v.x, v.y)) return [v.x, v.y]; } catch (_) {}
    return rangement(r);
  }
  // sa place habituelle (près de la maison de Cannelle)
  function rangement(r) {
    try { const q = window.CannelleAffaires?.coffre?.(r); if (q) return [q[0], q[1], 'coffre']; } catch (_) {} // rangée dans son coffre
    try { const q = window.CannelleCoin?.plaid(r); if (q) return [q[0], q[1], true]; } catch (_) {} // pliée sur le coin de Cannelle
    const s = r.getScene(), base = s._freeBase || s;
    const m = base.items.find(i => i.type === 'maison');
    if (!m) return [1350, 560];
    const d = C.doorPoint(base, m);
    for (const [dx, dy] of [[-70, 34], [70, 34], [-60, 58], [60, 58], [0, 70]]) { const p = [d[0] + dx, d[1] + dy]; if (L.freeClear(base, p, p)) return p; }
    return [d[0], d[1] + 60];
  }

  /* ---------------- Le corps de Cannelle (pour la bosse) ---------------- */
  // L'orientation réellement dessinée (ligne de la planche) : c'est elle qui dit où est sa tête.
  let vu = { row: null, kind: '', t: 0 }, suivi = false, rend = null;
  const drawDog0 = R0.prototype.drawDog;
  R0.prototype.drawDog = function (scene, actor, ...rest) {
    const on = isMap(this) && (actor || this.dog)?.id === 'cannelle';
    if (on && cloth?.cacheChien && !peeking) { suivi = true; rend = this; try { const g = this.ctx; g.save(); g.beginPath(); g.rect(0, 0, 0, 0); g.clip(); return drawDog0.call(this, scene, actor, ...rest); } finally { this.ctx.restore(); suivi = false; } }
    if (on) { suivi = true; rend = this; poses = []; posesT = performance.now(); posesY = actor?.y ?? this.dog?.y; }
    try { return drawDog0.call(this, scene, actor, ...rest); } finally { if (on) suivi = false; }
  };
  const drawPose0 = C.drawPose;
  // Chaque image de Cannelle dessinée : où (sur la carte), laquelle (planche, direction, image) et comment
  // (la transformation de l'écran) — pour lui poser son corps 3D invisible et le redessiner dans le masque.
  let poses = [], posesT = 0, posesY = 0;
  const planches = {};
  C.drawPose = function (g, im, cfg, sample, ...rest) {
    if (suivi && sample && attire && attire.img) {
      const k = attire.img.kind; let pl = planches[k];
      if (!pl && cfg?.sheets?.[k]) { pl = planches[k] = { im: new Image(), ok: false }; pl.im.onload = () => { pl.ok = true; }; pl.im.src = cfg.sheets[k]; }
      if (pl?.ok) { im = pl.im; sample = { ...sample, kind: k, frame: attire.img.frame }; rest[3] = attire.row; }
    }
    const res = drawPose0.call(this, g, im, cfg, sample, ...rest);
    if (suivi && sample) {
      const row0 = rest[3] ?? sample.row, row = Number.isFinite(row0) ? row0 : sample.row;
      vu = { row, kind: sample.kind || '', t: performance.now() };
      try {
        if (res && rend?.camera) {
          const T = g.getTransform(), B = new DOMMatrix().scale(rend.dpr || 1).translate(rend.camera.x, rend.camera.y).scale(rend.camera.zoom || 1), M = B.inverse().multiply(T);
          const p0 = M.transformPoint({ x: res.x, y: res.y }), p1 = M.transformPoint({ x: res.x + res.w, y: res.y + res.h });
          const planche = ((im?.currentSrc || im?.src || '').split('/').pop() || '').replace(/[?#].*$/, '').replace(/\.\w+$/, '');
          poses.push({ T, im, cfg, sample, rest, alpha: g.globalAlpha, planche, row, frame: sample.frame | 0,
            x0: p0.x, y0: p0.y, w: p1.x - p0.x, h: p1.y - p0.y, grille: window.CannelleCorps3D?.grille(planche, row, sample.frame | 0) || null });
        }
      } catch (_) {}
    }
    return res;
  };
  // Le corps 3D de la pose affichée en ce moment (la dernière image dessinée de lui), s'il est connu.
  function pose3d() {
    if (performance.now() - posesT > 250 || !poses.length) return null;
    const q = poses[poses.length - 1]; if (!q.grille || !Number.isFinite(q.w) || Math.abs(q.w) < 1) return null;
    const ang = ((q.row + 2) % 8) * Math.PI / 4;
    q.m = 1 + 1.0 * Math.abs(Math.sin(ang)); // de face ou de dos, son corps est long dans la profondeur
    q.ech = Math.abs(q.w) / 256; q.sol = posesY;
    return q;
  }
  const FIN = 7; // en dessous de 7 pixels d'épaisseur (dans son image), c'est une partie fine
  // Hauteur du dessus de son corps au-dessus du point (x, y du tissu) : on cherche, de haut en bas dans son image,
  // le premier point du dessin assez épais pour s'étendre jusqu'à cette profondeur.
  function hCorps(q, x, yInt, leger) {
    // Les parties fines (oreilles, queue, pattes) se plient sous un plaid : seul le corps le soulève. Et le tissu
    // n'a des points que tous les quelques pixels : on élargit un peu le corps pour qu'il ne passe jamais entre eux.
    const C3 = window.CannelleCorps3D, r = leger ? 0 : cloth.sp * .5, du = r / q.ech, dy = Math.abs(yInt - q.sol / F) - r;
    const u0 = (x - q.x0) / q.w * 256, us = leger ? [u0] : [u0 - du, u0, u0 + du];
    for (let v = 2; v < 256; v += leger ? 8 : 4) {
      let t = 0;
      for (const u of us) { if (u <= 0 || u >= 256) continue; const e = C3.epaisseur(q.grille, u, v); if (e >= FIN && e > t) t = e; }
      if (t && t * q.ech * q.m > dy) { const Y = q.y0 + v / 256 * q.h; return Math.max(0, q.sol - Y); }
    }
    return 0;
  }
  function corps(r) {
    const a = dog(r); if (!a || a.visit || a.carry || a.__ride) return null;
    const s = r.getScene(), k = C.depthScale(s, a.y), size = (s.dog?.size || 60) * k;
    const allonge = ['lie', 'sleep', 'rollSide', 'offerBelly', 'sleepDown', 'lieDown', 'bellyRub', 'sitLie'].includes(a.state) || a.sleeping || a.routineBrain?.active?.key === 'sleep' || !!a.pavilionRest;
    const assis = ['sit', 'sitDown', 'pantSit', 'scratchSit'].includes(a.state);
    const row = performance.now() - vu.t < 300 && Number.isFinite(vu.row) ? vu.row : (a.row ?? 0), ang = ((row + 2) % 8) * Math.PI / 4, ux = Math.cos(ang), uy = Math.sin(ang) / F, n = Math.hypot(ux, uy) || 1;
    const rz = size * (allonge ? .2 : assis ? .3 : .34);
    return { a, x: a.x, y: a.y / F, ux: ux / n, uy: uy / n, long: size * (allonge ? .38 : .34), short: size * (allonge ? .25 : .2), rz, cz: rz * .85, size, allonge,
      tete: [a.x + Math.cos(ang) * size * .36, (a.y + Math.sin(ang) * size * .36 * F) / F] };
  }
  function collision(b) {
    if (!b) return;
    if (b.q) { // le vrai volume de sa pose
      const P = cloth.pts;
      for (let k = 0; k < P.length; k++) {
        const p = P[k];
        const zs = p.hc || 0; if (zs <= 0 || p.z >= zs - .3) continue;
        // posé sur lui : soulevé sans rebond, retenu par le pelage, et emporté s'il bouge dessous
        p.z = zs; p.pz = zs;
        p.px += (p.x - p.px) * .9; p.py += (p.y - p.py) * .9;
        if (b.dep && cloth.reaction?.type !== 'entre') { p.x += b.dep[0] * .25; p.px += b.dep[0] * .25; p.y += b.dep[1] * .25; p.py += b.dep[1] * .25; }
        // sur une pente de son corps, le tissu glisse vers le bas (il ne reste pas en boule sur son dos)
        const i = k % NX, j = (k / NX) | 0; let gx = 0, gy = 0;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= NX || jj >= NY) continue;
          const n = P[jj * NX + ii], dx = n.x - p.x, dy = n.y - p.y, d2 = dx * dx + dy * dy; if (d2 < .01) continue;
          const dh = (n.hc || 0) - zs; gx += dx * dh / d2; gy += dy * dh / d2;
        }
        const pente = (cloth.immobile || 0) > .6 ? 0 : Math.hypot(gx, gy); if (pente > .15) { const k2 = Math.min(.5, .3 * (pente - .15)) / pente; p.x -= gx * k2; p.y -= gy * k2; }
      }
      return;
    }
    // Le corps est vu comme un dôme : le tissu est seulement soulevé (jamais poussé de côté), donc il ne glisse
    // pas tout seul de son dos ; et le pelage le retient (frottement fort au contact).
    for (const p of cloth.pts) {
      const dx = p.x - b.x, dy = p.y - b.y;
      const al = dx * b.ux + dy * b.uy, si = -dx * b.uy + dy * b.ux;
      const h = 1 - (al / b.long) ** 2 - (si / b.short) ** 2;
      let zt = 0; if (b.teteF) { const d2 = ((p.x - b.teteF.x) ** 2 + (p.y - b.teteF.y) ** 2) / (b.teteF.r * b.teteF.r); if (d2 < 1) zt = b.teteF.h * Math.pow(1 - d2, .5); }
      if (h <= 0 && zt <= 0) continue;
      const zs = Math.max(zt, h > 0 ? (cloth.hs ?? (b.cz + b.rz)) * Math.pow(h, b.teteF ? .55 : .8) : 0); // dos arrondi qui descend en pente douce jusqu'au sol
      if (p.z >= zs) continue;
      p.z = zs; if (p.pz < zs - 6) p.pz = zs - 6;
      p.px += (p.x - p.px) * .9; p.py += (p.y - p.py) * .9;
    }
  }
  // Où centrer le plaid sur lui : sur son corps ; s'il dort ou est allongé, en arrière, pour que sa tête reste dehors.
  function cible(b) {
    const a = b.a, dort = a.sleeping || a.routineBrain?.active?.key === 'sleep' || b.allonge;
    if (!dort) return [b.x, b.y];
    const ext = Math.abs(b.ux) * (NX - 1) * cloth.sp / 2 + Math.abs(b.uy) * (NY - 1) * cloth.sp / 2;
    const d = ext + b.size * .18; // le bord du plaid au niveau du cou : toute la tête reste dehors
    return [b.tete[0] - b.ux * d, b.tete[1] - b.uy * d];
  }
  function sousLeTissu(px, py) { // le point (vraies coordonnées) est-il sous le plaid ? (marche aussi s'il est replié)
    const P = cloth.pts;
    const dans = (A, B, Cc) => {
      const d1 = (px - B.x) * (A.y - B.y) - (A.x - B.x) * (py - B.y), d2 = (px - Cc.x) * (B.y - Cc.y) - (B.x - Cc.x) * (py - Cc.y), d3 = (px - A.x) * (Cc.y - A.y) - (Cc.x - A.x) * (py - A.y);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = P[j * NX + i], b = P[j * NX + i + 1], c = P[(j + 1) * NX + i], d = P[(j + 1) * NX + i + 1];
      if (px < Math.min(a.x, b.x, c.x, d.x) || px > Math.max(a.x, b.x, c.x, d.x) || py < Math.min(a.y, b.y, c.y, d.y) || py > Math.max(a.y, b.y, c.y, d.y)) continue;
      if (dans(a, b, c) || dans(b, d, c)) return true;
    }
    return false;
  }

  /* ---------------- L'eau, et le retour à sa place ---------------- */
  // le sens du courant : la direction où l'eau s'étend le plus loin (vers la mer, en bas, si c'est pareil)
  function courant(x, y) {
    const E = window.CannelleBalle?.eau; let best = null;
    for (let k = 0; k < 16; k++) {
      const g = k * Math.PI / 8, c = Math.cos(g), s = Math.sin(g); let L = 0;
      for (let d = 6; d <= 300; d += 6) { if (!E(x + c * d, y + s * d * F)) break; L = d; }
      const score = L + 45 * s;
      if (!best || score > best.score) best = { score, c, s };
    }
    const v = 16; return best ? [best.c * v, best.s * v] : [0, v];
  }
  // Repliée sur place : en quatre, là où elle se trouve (elle y reste, même après un rechargement).
  let dernier = null;
  function replier(r) {
    if (!cloth || cloth.cachee) return false;
    const a = dog(r); if (cloth.sous && a?.attention && !a.attention.session) a.attention.remaining = .3;
    const [x, y] = centre(); cloth.sous = false; cloth.reaction = null; cloth.cible = null;
    make(x, y, C.depthScale(r.getScene(), y)); cloth.plie = true; cloth.ici = true; cloth.cachee = false; cloth.calme = 9; cloth.apparait = performance.now(); save();
    return true;
  }
  function rappeler(r) {
    const h = rangement(r); make(h[0], h[1], C.depthScale(r.getScene(), h[1])); cloth.plie = !!h[2]; cloth.cachee = h[2] === 'coffre'; if (cloth.plie) cloth.calme = 9;
    cloth.apparait = performance.now(); cloth.calme = 0; save();
  }

  /* ---------------- Simulation ---------------- */
  function deplier(k) {
    const P = cloth.pts, sp = cloth.sp;
    let cx = 0, cy = 0; for (const p of P) { cx += p.x; cy += p.y; } cx /= P.length; cy /= P.length;
    let ax = 0, ay = 0; for (let j = 0; j < NY; j++) { const A = P[j * NX], B = P[j * NX + NX - 1]; ax += B.x - A.x; ay += B.y - A.y; }
    const th = Math.atan2(ay, ax), c = Math.cos(th), si = Math.sin(th);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const p = P[j * NX + i], ox = (i - (NX - 1) / 2) * sp, oy = (j - (NY - 1) / 2) * sp;
      const tx = cx + ox * c - oy * si, ty = cy + ox * si + oy * c, f = p.z < 2 ? k : k * .3;
      p.x += (tx - p.x) * f; p.y += (ty - p.y) * f;
    }
  }
  function pas(r, dt) {
    const P = cloth.pts, d2 = dt * dt;
    // Posé sur lui et il ne bouge plus : le plaid ne bouge plus non plus (on arrête de le calculer)
    // jusqu'à ce qu'il bouge, change de pose, ou qu'on touche au plaid.
    if (cloth.fige) {
      const b = cloth.sous && !cloth.pin ? corps(r) : null, q = b && pose3d(), av = cloth.chienAv;
      const bouge = !b || !av || Math.hypot(b.a.x - av[0], b.a.y / F - av[1]) > .3 || (q ? q.planche + ':' + q.row : '') !== cloth.figePose;
      if (!bouge) { cloth.moy = 0; return 0; }
      cloth.fige = false; cloth.immobile = 0;
    }
    for (const p of P) {
      const vx = (p.x - p.px) * .985, vy = (p.y - p.py) * .985, vz = (p.z - p.pz) * .985;
      p.px = p.x; p.py = p.y; p.pz = p.z;
      p.x += vx; p.y += vy; p.z += vz - GRAV * d2;
    }
    // Dans l'eau : il flotte un moment, emporté par le courant, puis il s'imbibe et coule.
    const E = window.CannelleBalle?.eau;
    if (E && !cloth.pin) {
      let n = 0, sx = 0, sy = 0;
      for (const p of P) { p.eau = p.z < 4 && E(p.x, p.y * F); if (p.eau) { n++; sx += p.x; sy += p.y * F; } }
      if (n) {
        const t = performance.now();
        if (!cloth.flux || t - cloth.fluxT > 2000) { cloth.flux = courant(sx / n, sy / n); cloth.fluxT = t; }
        const f = cloth.flux, part = n / P.length;
        cloth.mouille = (cloth.mouille || 0) + dt * part;
        for (const p of P) if (p.eau) {
          const vague = 1.1 + Math.sin(t / 420 + p.x * .09 + p.y * .07) * 1.1 * (1 - (cloth.coule || 0)); // il ondule avec l'eau
          if (p.z < vague) p.z += (vague - p.z) * .3; p.pz = p.z - (p.z - p.pz) * .5;              // la surface le porte
          p.px = p.x - (p.x - p.px) * .9; p.py = p.y - (p.y - p.py) * .9;   // l'eau freine
          p.x += f[0] * dt; p.px += f[0] * dt; p.y += f[1] * dt / F; p.py += f[1] * dt / F; // le courant
        }
        cloth.calme = 0; cloth.sous = false;
        if (cloth.mouille > 6 && !cloth.coule) cloth.coule = 1e-3;
      }
    }
    if (cloth.coule) {
      cloth.coule = Math.min(1, cloth.coule + dt / 3.5);
      if (cloth.coule >= 1) { rappeler(r); return 0; }
    }
    const b = (cloth.sous || cloth.pin || cloth.calme < .4) ? corps(r) : null; // tenu ou en train de tomber : il bute aussi sur lui
    if (b) {
      const pr = cloth.chienAv; b.dep = pr ? [b.a.x - pr[0], b.a.y / F - pr[1]] : null; cloth.chienAv = [b.a.x, b.a.y / F];
      if (b.dep && Math.hypot(b.dep[0], b.dep[1]) > 8) b.dep = null; // (un saut : pas un pas)
      // il ne bouge pas : un plaid posé sur lui ne bouge pas non plus (on amortit fort)
      if (cloth.sous && !cloth.pin && (!b.dep || Math.hypot(b.dep[0], b.dep[1]) < .05) && performance.now() > (cloth.aimant || 0) + 300)
        for (const p of P) { p.px = p.x - (p.x - p.px) * .25; p.py = p.y - (p.y - p.py) * .25; if (p.z > p.pz) p.pz = p.z - (p.z - p.pz) * .5; } // (il retombe librement)
    } else cloth.chienAv = null;
    // La bosse suit sa pose (son corps 3D) ; en douceur quand il change de pose.
    const cacheF = b && cloth.cacheChien && cloth.faux;
    const q = b && !cacheF ? pose3d() : null; if (b) b.q = q;
    if (cacheF) { // la bosse vivante : elle respire, et parfois il se retourne pour trouver sa place
      const f = cloth.faux, tn = performance.now(), dort = cloth.reaction?.type === 'dortCache';
      if (f.cible == null && tn > f.next) f.cible = f.ang + (Math.random() < .5 ? 1 : -1) * rnd(1.6, 4.2);
      if (f.cible != null) {
        const d = f.cible - f.ang, pas0 = 1.7 * dt;
        f.lev += (1 - f.lev) * .08;
        if (f.lev > .6) { if (Math.abs(d) <= pas0) { f.ang = f.cible; f.cible = null; f.next = tn + (dort ? rnd(14000, 30000) : rnd(6000, 14000)); } else f.ang += Math.sign(d) * pas0; }
      } else f.lev += (0 - f.lev) * .04;
      const souffle = 1 + Math.sin((tn - f.t0) / (dort ? 620 : 420)) * .05;
      b.ux = Math.cos(f.ang); b.uy = Math.sin(f.ang); b.allonge = true;
      b.long = b.size * .38; b.short = b.size * (.25 + .05 * f.lev);
      b.rz = b.size * (.2 + .2 * f.lev) * souffle; b.cz = b.rz * .85;
      b.teteF = { x: b.x + b.ux * b.long * .72, y: b.y + b.uy * b.long * .72, r: b.size * .2, h: b.size * (.27 + .18 * f.lev) };
      cloth.hs = cloth.hs == null ? b.cz + b.rz : cloth.hs + (b.cz + b.rz - cloth.hs) * .12;
    }
    if (q) for (const p of P) { const H = hCorps(q, p.x, p.y); p.hc = p.hc == null || H < p.hc ? H : p.hc + (H - p.hc) * .3; } // s’il descend, c’est la gravité qui fait retomber le tissu
    else for (const p of P) p.hc = 0;
    // Lâché sur lui : pendant sa chute, le plaid vient se centrer sur son dos (sinon il glisserait à côté).
    if (b && cloth.sous && !cloth.pin && cloth.aimant && performance.now() < cloth.aimant) {
      let cx = 0, cy = 0; for (const p of P) { cx += p.x; cy += p.y; } cx /= P.length; cy /= P.length;
      const tx = cloth.cible ? cloth.cible[0] : b.x, ty = cloth.cible ? cloth.cible[1] : b.y, dx = (tx - cx) * .14, dy = (ty - cy) * .14;
      for (const p of P) { p.x += dx; p.px += dx; p.y += dy; p.py += dy; }
    }
    const re = cloth.reaction, sortant = re?.type === 'parti';
    if (b && !cacheF) { const H = b.cz + b.rz; cloth.hs = cloth.hs == null ? H : cloth.hs + (H - cloth.hs) * .05; } else if (!b) cloth.hs = null;
    // Une fois posé, le plaid reste là où il est tombé sur lui (il ne glisse pas peu à peu de son dos).
    if (b && cloth.sous && !cloth.pin && cloth.cible && !sortant && re && performance.now() > (cloth.aimant || 0) && (!b.dep || Math.hypot(b.dep[0], b.dep[1]) < .05)) {
      let cx = 0, cy = 0; for (const p of P) { cx += p.x; cy += p.y; } cx /= P.length; cy /= P.length;
      const dx = (cloth.cible[0] - cx) * .03, dy = (cloth.cible[1] - cy) * .03;
      for (const p of P) { p.x += dx; p.px += dx; p.y += dy; p.py += dy; }
    }
    // Posé sur lui : le plaid s'étale tout seul autour (comme un vrai plaid lâché à plat), au lieu de rester en boule.
    if (!cloth.pin && ((b && cloth.sous && performance.now() < (cloth.aimant || 0) + 500) || performance.now() < (cloth.deplie || 0))) deplier(performance.now() < (cloth.aimant || 0) ? .07 : .035);
    const pn = cloth.pin;
    if (pn) {
      // tiré loin de lui : on finit par le soulever (et il est découvert)
      if (pn.glisse && Math.hypot(pn.mx + pn.ox - pn.x0, (pn.my + pn.oy + pn.z) / F - pn.y0) > 70) {
        pn.glisse = false; const a = dog(r);
        if (cloth.sous) { if (a?.attention && !a.attention.session && cloth.reaction && cloth.reaction.type !== 'dort') a.attention.remaining = .3; cloth.sous = false; cloth.reaction = null; cloth.cible = null; }
      }
      const q0 = P[pn.i];
      if (pn.glisse) pn.z = Math.max(1.5, q0.hc || 0, Math.min(pn.z, (q0.hc || 0) + 2));
      else { pn.z += (HOLD_Z - pn.z) * .045; pn.ox *= .93; pn.oy *= .93; } // il monte doucement dans la main
      // lourd : il suit la main avec du retard, mais il la rattrape toujours (plus elle est loin, plus il va vite)
      const tx = pn.mx + pn.ox, ty = (pn.my + pn.oy + pn.z) / F, d = Math.hypot(tx - pn.x, ty - pn.y);
      if (d > 1e-3) { const v = Math.min(d, Math.max(pn.glisse ? .25 : .5, d * (pn.glisse ? .07 : .13))); pn.x += (tx - pn.x) * v / d; pn.y += (ty - pn.y) * v / d; }
    }
    if (cloth.breche) { const br = cloth.breche; if (br.fin && performance.now() > br.fin) br.cible = 0; br.h += (br.cible - br.h) * (br.cible > br.h ? .3 : .16); if (br.fin && br.h < .3) cloth.breche = null; }
    const vols = volumesProches(r);
    for (let it = 0; it < ITER; it++) {
      for (const [ia, ib, L0, st] of cloth.cons) {
        const A = P[ia], B = P[ib], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, d = Math.hypot(dx, dy, dz) || 1e-6;
        // un tissu s'étire très peu mais se plie facilement
        if (st < .5 && d < L0) continue;
        const pinA = cloth.pin?.i === ia, pinB = cloth.pin?.i === ib;
        if (pinA && pinB) continue;
        const diff = (d - L0) / d * st, wa = pinA ? 0 : pinB ? 1 : .5, wb = pinB ? 0 : pinA ? 1 : .5;
        A.x += dx * diff * wa; A.y += dy * diff * wa; A.z += dz * diff * wa;
        B.x -= dx * diff * wb; B.y -= dy * diff * wb; B.z -= dz * diff * wb;
      }
      if (cloth.pin) { const q = P[cloth.pin.i]; q.x = cloth.pin.x; q.y = cloth.pin.y; q.z = cloth.pin.z; }
      if (b && !(sortant && !sousLeTissu(b.x, b.y))) collision(b);
      if (cloth.breche) { const br = cloth.breche; for (const p of P) { const d = Math.hypot(p.x - br.x, p.y - br.y) / br.r; if (d < 1) { const hm = br.h * (1 - d * d); if (p.z < hm) { p.z = hm; if (p.pz < hm - 3) p.pz = hm - 3; } } } }
      for (const p of P) if (p.z < 0) p.z = 0;
      if (vols) toits(vols);
    }
    // Tenu par un coin : aucun point ne peut s'éloigner de la main plus que sa distance dans le tissu à plat
    // (sinon, secoué vite, le plaid s'étirerait comme un élastique). Ça le fait suivre la main d'un bloc.
    if (cloth.pin) {
      const q = P[cloth.pin.i], pi = cloth.pin.i % NX, pj = Math.floor(cloth.pin.i / NX);
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const p = P[j * NX + i]; if (p === q) continue;
        const max = cloth.sp * Math.hypot(i - pi, j - pj) * 1.06, dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z, d = Math.hypot(dx, dy, dz);
        if (d > max) { const f = max / d; p.x = q.x + dx * f; p.y = q.y + dy * f; p.z = Math.max(0, q.z + dz * f); }
      }
    }
    // Un plaid ne s'étire presque pas : quoi qu'il arrive (tiré vite, coincé sur un toit, soulevé par Cannelle),
    // aucune maille ne dépasse 8 % de sa longueur.
    for (let pass = 0; pass < 4; pass++) for (const [ia, ib, L0, st] of cloth.cons) {
      if (st < 1) continue;
      const A = P[ia], B = P[ib], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, d = Math.hypot(dx, dy, dz) || 1e-6, max = L0 * 1.08;
      if (d <= max) continue;
      const pinA = cloth.pin?.i === ia, pinB = cloth.pin?.i === ib; if (pinA && pinB) continue;
      const diff = (d - max) / d, wa = pinA ? 0 : pinB ? 1 : .5, wb = pinB ? 0 : pinA ? 1 : .5;
      A.x += dx * diff * wa; A.y += dy * diff * wa; A.z = Math.max(0, A.z + dz * diff * wa);
      B.x -= dx * diff * wb; B.y -= dy * diff * wb; B.z = Math.max(0, B.z - dz * diff * wb);
    }
    if (vols) { let haut = null; for (const p of P) if (p.sol > 0 && p.z <= p.sol + 1.5 && (!haut || p.solItem.y > haut.y)) haut = p.solItem; cloth.surBat = haut; } else cloth.surBat = null;
    // frottement sur le sol : posé, le plaid ne glisse presque pas
    let mv = 0, moy = 0;
    for (const p of P) {
      if (p.z < (p.sol || 0) + .4) { p.px += (p.x - p.px) * .8; p.py += (p.y - p.py) * .8; }
      const m = Math.abs(p.x - p.px) + Math.abs(p.y - p.py) + Math.abs(p.z - p.pz); mv = Math.max(mv, m); moy += m;
    }
    cloth.moy = moy / P.length;
    const tn = performance.now();
    if (cloth.sous && !cloth.pin && b && (!b.dep || Math.hypot(b.dep[0], b.dep[1]) < .05)) cloth.immobile = (cloth.immobile || 0) + dt; else cloth.immobile = 0;
    if (!cloth.cacheChien && cloth.immobile > 1.4 && tn > (cloth.aimant || 0) + 1500 && tn - (cloth.bougeAuto || 0) > 800 && cloth.moy < .8) {
      cloth.fige = true; const q = b.q; cloth.figePose = q ? q.planche + ':' + q.row : '';
      for (const p of P) { p.px = p.x; p.py = p.y; p.pz = p.z; }
    }
    return mv;
  }

  /* ---------------- Les bâtiments ont un volume (volumes.js) ---------------- */
  // Le plaid peut tomber sur un toit, y rester, pendre sur les bords ; poussé contre un mur, il bute.
  function volumesProches(r) {
    const V = window.CannelleVolumes; if (!V) return null;
    const s = r.getScene(), base = s._freeBase || s, P = cloth.pts;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y * F); y1 = Math.max(y1, p.y * F); }
    const out = [];
    for (const it of base.items || []) {
      const v = V.volume(base, it); if (!v || v.maxX < x0 - 8 || v.minX > x1 + 8 || v.maxY < y0 - 8 || v.minY > y1 + 8) continue;
      out.push({ it, v });
    }
    if (!out.length) { for (const p of P) { p.sol = 0; p.solItem = null; } return null; }
    out.base = base; return out;
  }
  function solSous(vols, x, yMap) {
    const V = window.CannelleVolumes; let h = 0, item = null;
    for (const o of vols) { const hh = V.hauteur(vols.base, o.it, x, yMap, o.v); if (hh > h) { h = hh; item = o.it; } }
    return [h, item];
  }
  function toits(vols) {
    for (const p of cloth.pts) {
      const [h, item] = solSous(vols, p.x, p.y * F);
      p.sol = h; p.solItem = item;
      if (h <= 0 || p.z >= h) continue;
      const [hp] = solSous(vols, p.px, p.py * F);
      if (hp < h - 4 && p.pz < h - 4) { p.x = p.px; p.y = p.py; p.sol = hp; } // arrivé de côté, sous le toit : c'est un mur
      else p.z = h;                                                         // arrivé d'en haut : il se pose sur le toit
    }
  }

  /* ---------------- Cannelle sous la couverture ---------------- */
  function sendTo(r, a, p, reason) {
    const s = r.getScene(), base = s._freeBase || s;
    const route = L.freePath(base, [a.x, a.y], p, true); if (!route?.length) return false;
    if (a.attention && !a.attention.session) Care()?.release?.(a);
    if (a.routineBrain) { a.routineBrain.active = null; a.routineBrain.next = Math.max(a.routineBrain.next || 0, (a.routineBrain.clock || 0) + 6); }
    const nodes = [{ id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: a.pose || 'idle', pause: 0 },
      ...route.map(([x, y], i) => ({ id: a.id + '-plaid-' + i, x, y, name: 'Hors de la couverture', tag: 'walk', pose: 'idle', pause: 0 }))];
    a.__plaidTo = { nodes, reason }; a.route = []; a.goal = null; a.stage = 'rest'; a.wait = 0;
    return true;
  }
  const lp = L.Life.prototype, choose = lp.choose;
  lp.choose = function (scene, cfg, a, ...rest) {
    if (a?.id === 'cannelle' && a.__plaidTo) {
      const o = a.__plaidTo; delete a.__plaidTo;
      a.node = o.nodes[0].id; a.freeNodes = o.nodes; scene.dog.nodes = o.nodes; a.freeGoal = o.nodes.at(-1);
      return { node: o.nodes.at(-1), route: o.nodes.slice(1).map(n => n.id), pose: 'idle', reason: o.reason };
    }
    return choose.call(this, scene, cfg, a, ...rest);
  };
  function sortie(r, b) { // un point juste hors du plaid, du côté où il regarde (ou au hasard)
    const s = r.getScene(), base = s._freeBase || s, [cx, cyMap] = centre(), cy = cyMap / F;
    const R = Math.max(NX, NY) * cloth.sp * .5 + 26;
    const base0 = Math.random() < .6 ? Math.atan2(b.uy, b.ux) : Math.random() * 6.28;
    for (let t = 0; t < 24; t++) {
      const g = base0 + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .35, q = [cx + Math.cos(g) * R, (cy + Math.sin(g) * R) * F];
      if (L.freeClear(base, q, q)) return q;
    }
    return null;
  }
  // un point devant lui, assez loin pour qu'il sorte de dessous en marchant
  function loin(r, b) {
    const s = r.getScene(), base = s._freeBase || s, a = b.a, base0 = Math.atan2(b.uy * F, b.ux);
    for (let t = 0; t < 16; t++) {
      const g = base0 + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .3, d = b.size * 2.2 + Math.max(NX, NY) * cloth.sp * .5;
      const q = [a.x + Math.cos(g) * d, a.y + Math.sin(g) * d * F * .9];
      if (L.freeClear(base, q, q) && L.freeClear(base, [a.x, a.y], q)) return q;
    }
    return null;
  }
  // quelques tours sur lui-même, sous le plaid (comme avant de se coucher)
  function tourner(r, a, b, tours) {
    const s = r.getScene(), base = s._freeBase || s, R = b.size * .22, c0 = Math.atan2(b.uy * F, b.ux), sens = Math.random() < .5 ? 1 : -1;
    const cx = a.x - Math.cos(c0) * R, cy = a.y - Math.sin(c0) * R * F;
    const nodes = [{ id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: a.pose || 'idle', pause: 0 }];
    for (let k = 1; k <= tours * 8; k++) {
      const g = c0 + sens * k * Math.PI / 4, q = [cx + Math.cos(g) * R, cy + Math.sin(g) * R * F];
      if (!L.freeClear(base, q, q)) return false;
      nodes.push({ id: a.id + '-tour-' + k, x: q[0], y: q[1], name: 'Sous la couverture', tag: 'walk', pose: 'idle', pause: 0 });
    }
    if (a.attention && !a.attention.session) Care()?.release?.(a);
    if (a.routineBrain) { a.routineBrain.active = null; a.routineBrain.next = Math.max(a.routineBrain.next || 0, (a.routineBrain.clock || 0) + 6); }
    a.__plaidTo = { nodes, reason: 'Tourne en rond sous la couverture' }; a.route = []; a.goal = null; a.stage = 'rest'; a.wait = 0;
    return true;
  }
  function reagir(r) {
    const b = corps(r); if (!b) { cloth.sous = false; return; }
    const a = b.a, dort = a.sleeping || a.routineBrain?.active?.key === 'sleep';
    if (dort || b.allonge) {
      cloth.reaction = { type: 'dort', t0: performance.now() };
      try { window.CannelleBulles?.reaction?.('reaction-dodo', 2400); } catch (_) {}
      a.activity = dort ? 'Dort sous sa couverture' : 'Se blottit sous la couverture';
      return;
    }
    // Pas toujours la même chose : il se couche dessous, montre sa queue, ressort, continue sa route
    // (en emportant le plaid un moment), ou tourne en rond dessous avant de s'installer.
    // … et pas au hasard pur : fatigué ou tard le soir, il s'y installe ; en forme, il joue avec ; affamé, il n'a pas la tête à ça.
    const e = a.energy ?? 100, nuitL = estNuit(r), faim = (a.hunger ?? 0) > 75 || (a.thirst ?? 0) > 80, joie = a.joy ?? 50;
    const W = { reste: 24, queue: 14, sort: 14, marche: 20, tourne: 28 };
    if (e < 40 || nuitL) { W.reste *= 3; W.tourne *= 1.6; W.marche *= .3; W.sort *= .5; }
    if (e > 75 && joie > 60) { W.marche *= 1.8; W.sort *= 1.5; W.queue *= 1.5; W.reste *= .6; }
    if (faim) { W.sort *= 4; W.marche *= 2; W.reste *= .2; W.tourne *= .2; }
    if (mouille(r)) { W.sort *= 3; W.marche *= 2; W.reste *= .3; }
    let roll = Math.random() * Object.values(W).reduce((x, y) => x + y, 0), type = force;
    if (!type) for (const k in W) { roll -= W[k]; if (roll <= 0) { type = k; break; } }
    type ||= 'reste';
    cloth.reaction = { type, t0: performance.now(), fin: performance.now() + (type === 'sort' ? 900 : rnd(6000, 16000)) };
    try { window.CannelleBulles?.reaction?.(type === 'tourne' || type === 'marche' ? 'reaction-flaire' : 'reaction-surpris', 2000); } catch (_) {}
    if (type === 'marche') {
      cloth.cible = null;
      const q = loin(r, b); if (q) sendTo(r, a, q, 'Continue sa route avec la couverture'); else cloth.reaction.type = 'reste';
      if (cloth.reaction.type === 'marche') { cloth.reaction.type = 'parti'; cloth.reaction.marche = true; return; }
    }
    if (type === 'tourne') {
      cloth.cible = null;
      if (tourner(r, a, b, Math.random() < .5 ? 1 : 2)) { a.activity = 'Tourne en rond sous la couverture'; return; }
      cloth.reaction.type = 'reste';
    }
    if (cloth.reaction.type !== 'sort') {
      Care()?.attend?.(a, 40);
      if (a.attention && !a.attention.session) { a.attention.idleState = 'lie'; a.activity = 'Reste caché sous la couverture'; }
      try { Care()?.sitDown?.(a, a.row); } catch (_) {}
    }
  }
  // Allongé ou endormi : la tête reste dehors. On fait glisser le plaid vers l'arrière, doucement.
  function libereTete(b) {
    if (!sousLeTissu(b.x + b.ux * b.size * .2, b.y + b.uy * b.size * .2) || (cloth.decal || 0) > b.size * .2 || cloth.pts.some(p => p.z > b.rz * 2.6)) return false;
    cloth.decal = (cloth.decal || 0) + .9; cloth.bougeAuto = performance.now(); cloth.fige = false;
    const dx = -b.ux * .9, dy = -b.uy * .9; for (const p of cloth.pts) { p.x += dx; p.y += dy; p.px += dx; p.py += dy; }
    if (cloth.cible) { cloth.cible[0] += dx; cloth.cible[1] += dy; }
    return true;
  }
  // « On voit sa queue » : le plaid glisse vers l'avant jusqu'à découvrir son arrière-train.
  function montreQueue(b) {
    const arr = [b.x - b.ux * b.long * .3, b.y - b.uy * b.long * .3];
    if (!sousLeTissu(arr[0], arr[1])) { if (cloth.reaction) cloth.reaction.vue = true; return false; }
    cloth.bougeAuto = performance.now(); cloth.fige = false;
    const dx = b.ux * .7, dy = b.uy * .7; for (const p of cloth.pts) { p.x += dx; p.y += dy; p.px += dx; p.py += dy; }
    if (cloth.cible) { cloth.cible[0] += dx; cloth.cible[1] += dy; }
    return true;
  }
  function suivreReaction(r) {
    const re = cloth.reaction, b = corps(r);
    if (!b) { cloth.sous = false; cloth.reaction = null; return; }
    const a = b.a, t = performance.now();
    // tant qu'une partie de lui est encore dessous, le plaid reste dessiné par-dessus
    const dessous = sousLeTissu(b.x, b.y) || sousLeTissu(b.x + b.ux * b.long, b.y + b.uy * b.long) || sousLeTissu(b.x - b.ux * b.long, b.y - b.uy * b.long);
    if (re?.type === 'entre' && (a.stage === 'travel' || a.__plaidTo) && t - re.t0 < 9000) cloth.sousT = t; // il est en train d'y aller
    if (!dessous && t - (cloth.sousT || 0) > 1200) { cloth.sous = false; cloth.reaction = null; cloth.cible = null; cloth.deplie = t + 1500; return; }
    {
      const immobile = a.stage !== 'travel' && !a.__plaidTo, cachable = re && (re.type === 'reste' || re.type === 'dortCache') && immobile;
      const k = cloth.cacheChien ? .95 : .75, tout = sousLeTissu(b.x, b.y) && sousLeTissu(b.x + b.ux * b.long * k, b.y + b.uy * b.long * k) && sousLeTissu(b.x - b.ux * b.long * k, b.y - b.uy * b.long * k);
      const cache = !!(cachable && tout && t - (re.t0 || 0) > 900);
      if (cache && !cloth.cacheChien) cloth.fige = false;
      if (cache && !cloth.cacheChien) cloth.faux = { ang: Math.atan2(b.uy, b.ux), cible: null, lev: 0, next: t + rnd(4000, 9000), t0: t };
      cloth.cacheChien = cache;
    }
    if (!re) return;
    if (re.type === 'dortCache') {
      a.activity = 'Dort sous sa couverture';
      if (mouille(r)) re.nuit = false; // la pluie le chasse : il ira se mettre à l'abri
      else if (re.nuit && estNuit(r)) { // il y passe toute la nuit
        a.stage = 'rest'; a.wait = Math.max(a.wait || 0, 3);
        if (!(a.sleeping || a.routineBrain?.active?.key === 'sleep')) { try { Care()?.startRoutine?.(r.life, r.getScene().dog, a, { key: 'sleep' }); } catch (_) {} }
        return;
      }
      if (mouille(r) || !(a.sleeping || a.routineBrain?.active?.key === 'sleep') && t - re.t0 > 3000) { re.type = 'parti'; const q = sortie(r, b); if (q) sendTo(r, a, q, 'Sort de sous la couverture'); }
      return;
    }
    if (re.type === 'dort') {
      libereTete(b);
      if (!(a.sleeping || ['lie', 'sleep', 'sleepDown', 'rollSide', 'offerBelly'].includes(a.state)) && t - re.t0 > 1500 && a.stage === 'travel') re.type = 'parti';
      return;
    }
    if (re.type === 'tourne' || re.marche) a.travelMode = 'walk'; // sous un plaid, on ne court pas
    if (re.type === 'entre') {
      a.travelMode = 'sniffWalk'; a.activity = 'Se glisse sous la couverture';
      if (t - re.t0 < 800 || a.stage === 'travel' || a.__plaidTo) return;
      // arrivé au milieu : il s'y installe, entièrement caché (et s'il est fatigué, il s'y endort)
      const c = centre(); cloth.cible = [c[0], c[1] / F];
      if (re.nuit || ((a.energy ?? 100) < 55 && Math.random() < .6)) {
        try { Care()?.startRoutine?.(r.life, r.getScene().dog, a, { key: 'sleep' }); } catch (_) {}
        cloth.reaction = { type: 'dortCache', t0: t, nuit: !!re.nuit }; a.activity = 'Dort sous sa couverture';
        try { window.CannelleBulles?.reaction?.('reaction-dodo', 2400); } catch (_) {}
      } else {
        re.type = 'reste'; re.fin = t + rnd(14000, 30000);
        Care()?.attend?.(a, 40);
        if (a.attention && !a.attention.session) a.attention.idleState = 'lie';
        try { Care()?.sitDown?.(a, a.row); } catch (_) {}
      }
      return;
    }
    if (re.type === 'tourne') {
      if (t - re.t0 < 800 || a.stage === 'travel' || a.__plaidTo) return;
      if (Math.random() < .7) { // il s'installe dessous
        re.type = 'reste'; re.fin = t + rnd(6000, 14000); cloth.cible = [centre()[0], centre()[1] / F];
        Care()?.attend?.(a, 40);
        if (a.attention && !a.attention.session) a.attention.idleState = 'lie';
        try { Care()?.sitDown?.(a, a.row); } catch (_) {}
      } else { re.type = 'parti'; const q = sortie(r, b); if (q) sendTo(r, a, q, 'Sort de sous la couverture'); }
      return;
    }
    if (re.type === 'reste' && mouille(r) && re.fin > t + 1500) re.fin = t + 1500; // il pleut : il ne reste pas là
    if (re.type === 'queue') montreQueue(b);
    if ((re.type === 'reste' || re.type === 'queue') && a.attention && !a.attention.session) { a.attention.remaining = Math.max(a.attention.remaining, 2); a.attention.idleState = 'lie'; a.activity = re.type === 'queue' ? 'Caché sous la couverture… sauf la queue' : 'Reste caché sous la couverture'; }
    if (re.fin && t > re.fin && re.type !== 'parti') {
      re.type = 'parti';
      const q = sortie(r, b);
      if (q) sendTo(r, a, q, 'Sort de sous la couverture');
    }
  }

  /* ---------------- Ses habitudes ----------------
     Cannelle a ses habitudes pour la nuit : il dort dans sa maison, ou sous sa couverture. Il s'y tient
     presque tous les soirs, fait parfois une exception, et de temps en temps il change d'habitude pour de bon.
     S'il pleut ou s'il neige, c'est la maison. Tout est gardé dans la sauvegarde. */
  const HKEY = 'cannelleHabitudesV1';
  const habitudes = () => { try { return JSON.parse(raw(HKEY) || '{}') || {}; } catch (_) { return {}; } };
  const mouille = r => { const w = r.weather || {}; return (w.rain || 0) > .12 || (w.snow || 0) > .3; };
  function estNuit(r) { const d = r.getScene().dog || {}, h = dog(r)?.worldHour ?? r.hour ?? 12, a = d.sleepStart ?? 22, b = d.sleepEnd ?? 7; return a > b ? (h >= a || h < b) : (h >= a && h < b); }
  const cleNuit = () => { const d = new Date(Date.now() - 12 * 3600e3 + (+raw('cannelleTimeOffset') || 0)); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function choixNuit(r) {
    const h = habitudes(), k = cleNuit();
    if (h.nuit === k) return h;
    h.dodo ||= 'maison'; h.serie = (h.serie || 0) + 1;
    if (h.serie > 4 && Math.random() < .2) { h.dodo = h.dodo === 'maison' ? 'plaid' : 'maison'; h.serie = 1; h.depuis = k; } // il change d'habitude
    h.choix = Math.random() < .85 ? h.dodo : (h.dodo === 'maison' ? 'plaid' : 'maison');                                  // (ou une exception)
    h.nuit = k; h.essais = 0; h.fait = false;
    put(HKEY, JSON.stringify(h)); return h;
  }
  let nuitT = 0;
  function habitudeNuit(r, t) {
    if (t - nuitT < 5000) return; nuitT = t;
    if (!estNuit(r) || !cloth || attire || cloth.sous || cloth.pin) return;
    const h = choixNuit(r); if (h.choix !== 'plaid' || h.fait || (h.essais || 0) >= 8) return;
    const a = dog(r); if (!a || a.carry || a.attention || a.__ballTo || a.__evtTo || a.__clicTo || window.CannelleBalle?.aLaBalle?.()) return;
    if (mouille(r) || a.visit) { if (a.visit?.phase === 'inside') { h.fait = true; put(HKEY, JSON.stringify(h)); } return; } // sous la pluie (ou déjà couché chez lui) : tant pis
    h.essais = (h.essais || 0) + 1;
    if (attirer(r, true)) { attire.nuit = true; h.fait = true; }
    put(HKEY, JSON.stringify(h));
  }

  /* ---------------- De lui-même, il va se glisser dessous ---------------- */
  let attire = null, attireT = 0;
  function libre(a) {
    return a && !a.attention && !a.visit && !a.carry && !a.__ride && !a.sleeping && a.routineBrain?.active?.key !== 'sleep' && !a.pavilionRest
      && !a.__plaidTo && !a.__ballTo && !a.__evtTo && !a.__clicTo && !a.requestedFood && (a.hunger ?? 0) < 70 && (a.thirst ?? 0) < 70
      && !window.CannelleBalle?.aLaBalle?.();
  }
  // Les points d'approche possibles : juste au bord du plaid TEL QU'IL EST (à plat, froissé, en boule…),
  // du plus proche de Cannelle au plus éloigné. On ne touche jamais au plaid.
  function approches(r, a, size) {
    const s = r.getScene(), base = s._freeBase || s, c = centre(), cy = c[1] / F, out = [];
    for (let k = 0; k < 24; k++) {
      const g = k * Math.PI / 12, ux = Math.cos(g), uy = Math.sin(g); let d = 0;
      for (let t = 2; t < 400; t += 3) { if (sousLeTissu(c[0] + ux * t, cy + uy * t)) d = t; else if (t - d > 12) break; }
      for (const m of [size * .3, size * .5, size * .8]) {
        const q = [c[0] + ux * (d + m), (cy + uy * (d + m)) * F];
        if (q[0] < 10 || q[1] < 10 || q[0] > base.width - 10 || q[1] > base.height - 10) continue;
        if (!L.freeClear(base, q, q) || window.CannelleBalle?.eau?.(q[0], q[1])) continue;
        out.push({ q, d: Math.hypot(a.x - q[0], a.y - q[1]) + m * 2 }); break;
      }
    }
    return out.sort((x, y) => x.d - y.d).map(o => o.q);
  }
  function attirer(r, forcer) {
    if (!cloth || cloth.cachee || cloth.sous || cloth.pin || cloth.surBat || cloth.coule || (cloth.plie && !forcer) || (cloth.calme < 1.2 && !forcer)) return false;
    const a = dog(r); if (!a || a.visit || a.carry || (!forcer && !libre(a))) return false;
    const s = r.getScene(), c = centre(), k = C.depthScale(s, a.y), size = (s.dog?.size || 60) * k;
    if (window.CannelleBalle?.eau?.(c[0], c[1])) return false;
    if (!forcer && Math.hypot(a.x - c[0], a.y - c[1]) > 480) return false;
    for (const q of approches(r, a, size)) {
      if (Math.hypot(a.x - q[0], a.y - q[1]) > 4 && !sendTo(r, a, q, 'Va vers sa couverture')) continue;
      attire = { q, t0: performance.now(), essais: 0, vu: performance.now() }; a.activity = 'Va vers sa couverture';
      try { window.CannelleBulles?.reaction?.('reaction-flaire', 1800); } catch (_) {}
      return true;
    }
    return false;
  }
  function suivreAttire(r) {
    const a = dog(r), t = performance.now();
    if (!a || cloth.pin || cloth.sous || cloth.coule || t - attire.t0 > 120000 || a.visit || a.carry) { attire = null; cloth.breche = null; return; }
    if (!attire.phase) {
      a.travelMode = 'walk';
      if (t - attire.vu < 700 || a.stage === 'travel' || a.__plaidTo) return;
      // Détourné en chemin (ou le plaid a bougé entre-temps) : il y retourne, là où le plaid est maintenant.
      {
        const sz = (r.getScene().dog?.size || 60) * C.depthScale(r.getScene(), a.y), pres = cloth.pts.some(p => Math.hypot(p.x - a.x, p.y * F - a.y) < sz * 1.3);
        if (!pres) {
          if (++attire.essais > 4) { attire = null; return; }
          const q = approches(r, a, sz).find(q => sendTo(r, a, q, 'Va vers sa couverture'));
          if (!q) { attire = null; return; }
          attire.q = q; attire.vu = t; return;
        }
      }
      if (cloth.plie) { cloth.plie = false; cloth.ici = false; cloth.apparait = 0; } // rangée pliée : son premier coup de museau la déplie
      // Arrivé devant un bord : il se tourne vers le plaid et se fait une brèche à coups de tête.
      const c = centre(), g = Math.atan2(c[1] - a.y, c[0] - a.x);
      a.row = ((Math.round(g / (Math.PI / 4)) - 2) % 8 + 8) % 8;
      const s = r.getScene(), size = (s.dog?.size || 60) * C.depthScale(s, a.y);
      Object.assign(attire, { phase: 'bas', n: 0, tp: t, last: t, size, row: a.row, g, img: { kind: 'sniff', frame: 0 } });
    }
    // Comme un vrai chien : il glisse la tête sous le bord, la relève (le plaid se soulève juste sur sa tête),
    // avance d'un petit pas (le plaid se repose sur son dos), et recommence, jusqu'à être dessous.
    const dtp = Math.min(.05, (t - attire.last) / 1000); attire.last = t;
    a.stage = 'rest'; a.wait = Math.max(a.wait || 0, 2); a.speed = 0; a.activity = 'Se glisse sous la couverture'; cloth.calme = 0; cloth.fige = false;
    a.row = attire.row; a.state = 'idle'; if (a.routineBrain) { a.routineBrain.active = null; a.routineBrain.next = Math.max(a.routineBrain.next || 0, (a.routineBrain.clock || 0) + 4); }
    const size = attire.size, cg = Math.cos(attire.g), sg = Math.sin(attire.g), u = t - attire.tp, c = centre();
    const tete = () => ({ x: a.x + cg * size * .4, y: (a.y + sg * size * .4) / F, h: 0, cible: 0, r: size * .6 });
    if (attire.phase === 'bas') {                                   // la tête descend, le museau passe sous le bord
      attire.img = { kind: 'sniff', frame: Math.min(3, Math.floor(u / 110)) };
      if (cloth.breche) cloth.breche.cible = 0;
      if (u > 520) { attire.phase = 'haut'; attire.tp = t; cloth.breche = Object.assign(tete(), { h: cloth.breche?.h || 0, cible: size * .5 }); }
    } else if (attire.phase === 'haut') {                           // il la relève : le plaid monte, porté par sa tête
      attire.img = { kind: 'sniff', frame: u < 90 ? 2 : u < 180 ? 1 : 0 };
      if (u > 380) { attire.phase = 'avance'; attire.tp = t; attire.fait = 0; }
    } else if (attire.phase === 'avance') {                         // un petit pas dessous ; le plaid retombe sur son dos
      const pas0 = size * .3, v = pas0 / .55, d = Math.min(v * dtp, pas0 - attire.fait);
      const nx = a.x + cg * d, ny = a.y + sg * d, base = r.getScene()._freeBase || r.getScene();
      const libre2 = L.freeClear(base, [nx, ny], [nx, ny]);
      if (libre2) { a.x = nx; a.y = ny; }
      attire.fait += d;
      attire.img = { kind: 'sniffWalk', frame: Math.floor(u / 90) % 12 };
      if (cloth.breche) { const tt = tete(); cloth.breche.x = tt.x; cloth.breche.y = tt.y; cloth.breche.cible = 0; }
      if (attire.fait >= pas0 - .01 || !libre2) {
        attire.n++; attire.tp = t;
        const reste = Math.hypot(c[0] - a.x, c[1] - a.y), dessous = sousLeTissu(a.x, a.y / F) && sousLeTissu(a.x - cg * size * .3, (a.y - sg * size * .3) / F);
        if (!libre2 || attire.n >= 12 || reste < pas0 * .8) {
          // il y est : il s'installe
          attire.img = null; const nuit0 = !!attire.nuit; attire = null; if (cloth.breche) { cloth.breche.cible = 0; cloth.breche.fin = t; }
          cloth.sous = true; cloth.sousT = t; cloth.cible = null; cloth.decal = 0; a.wait = 3; a.stage = 'rest'; a.route = []; a.goal = null;
          cloth.reaction = { type: 'entre', t0: t - 900, nuit: nuit0 };
        } else attire.phase = 'bas';
      }
    }
  }

  /* Mode Créateur : le voir aller de lui-même sous sa couverture, tout de suite. */
  function demo() {
    const r = renderer(); if (!r || !cloth || !texOk) return;
    const a = dog(r); if (!a) return;
    // On ne touche jamais au plaid : c'est Cannelle qui va jusqu'à lui, où qu'il soit et comme il est.
    if (cloth.sous) { cloth.sous = false; cloth.reaction = null; cloth.cible = null; cloth.cacheChien = false; }
    attire = null; cloth.breche = null;
    if (a.attention) Care()?.release?.(a);
    if (a.routineBrain) a.routineBrain.active = null;
    a.sleeping = false;
    let essais = 0;
    const go = () => {
      const R = renderer(); if (!R || attire) return;
      if (attirer(R, true)) return;
      if (++essais < 12) setTimeout(go, 700); // (il sort d'un bâtiment, le plaid retombe encore…) : on réessaie
      else { try { window.CannelleBulles?.reaction?.('reaction-perplexe', 2600); } catch (_) {} }
    };
    setTimeout(go, 300);
  }
  function boutonCreateur() {
    const panel = document.getElementById('cr-panel');
    if (!panel || panel.querySelector('[data-cv-demo]')) return;
    const host = panel.querySelector('.cr-mini-btn')?.parentElement || panel;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cr-mini-btn'; b.dataset.cvDemo = '1'; b.textContent = 'Couverture : Cannelle va se glisser dessous';
    b.onclick = () => { panel.querySelector('#cr-panel-close')?.click(); if (!document.getElementById('accueil')?.classList.contains('active')) window.CannelleUI?.navigate?.('accueil'); setTimeout(demo, 600); };
    host.append(b);
  }
  document.addEventListener('click', e => { if (e.target.closest?.('#cr-fab')) setTimeout(boutonCreateur, 80); });

  /* ---------------- Affichage ---------------- */
  const proj = p => [p.x, p.y * F - p.z];
  function triangle(g, img, x0, y0, x1, y1, x2, y2, u0, v0, u1, v1, u2, v2, ombre, nuit) {
    // un poil plus grand que le vrai triangle, pour qu'aucune couture ne se voie
    const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3, e = 1.04;
    g.save(); g.beginPath();
    g.moveTo(cx + (x0 - cx) * e, cy + (y0 - cy) * e); g.lineTo(cx + (x1 - cx) * e, cy + (y1 - cy) * e); g.lineTo(cx + (x2 - cx) * e, cy + (y2 - cy) * e);
    g.closePath(); g.clip();
    const den = u0 * (v1 - v2) + u1 * (v2 - v0) + u2 * (v0 - v1);
    if (Math.abs(den) > 1e-9) {
      const a = (x0 * (v1 - v2) + x1 * (v2 - v0) + x2 * (v0 - v1)) / den, b = (y0 * (v1 - v2) + y1 * (v2 - v0) + y2 * (v0 - v1)) / den;
      const c = (x0 * (u2 - u1) + x1 * (u0 - u2) + x2 * (u1 - u0)) / den, d = (y0 * (u2 - u1) + y1 * (u0 - u2) + y2 * (u1 - u0)) / den;
      const ee = (x0 * (u1 * v2 - u2 * v1) + x1 * (u2 * v0 - u0 * v2) + x2 * (u0 * v1 - u1 * v0)) / den;
      const f = (y0 * (u1 * v2 - u2 * v1) + y1 * (u2 * v0 - u0 * v2) + y2 * (u0 * v1 - u1 * v0)) / den;
      g.save(); g.transform(a, b, c, d, ee, f); g.drawImage(img, 0, 0); g.restore();
    }
    if (ombre > 0) { g.fillStyle = `rgba(30,18,10,${ombre})`; g.fill(); } else if (ombre < 0) { g.fillStyle = `rgba(255,246,225,${-ombre})`; g.fill(); }
    if (nuit > 0) { g.fillStyle = `rgba(8,14,38,${nuit})`; g.fill(); }
    g.restore();
  }
  /* ---------------- Qui est devant qui, pixel par pixel ----------------
     Le plaid est dessiné à part ; on calcule la profondeur du tissu (dans une petite image, sans lire aucune
     image du jeu) et celle de Cannelle (son corps 3D) ; là où Cannelle est devant, on efface le tissu, puis on
     colle le plaid par-dessus lui. Cannelle reste dessiné en entier : seul le tissu le cache. */
  const toiles = {};
  function toile(nom, w, h) {
    let c = toiles[nom];
    if (!c) { c = toiles[nom] = document.createElement('canvas'); c.width = c.height = 1; }
    const W = Math.ceil(w / 64) * 64, H = Math.ceil(h / 64) * 64;
    if (c.width < W || c.height < H) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); }
    const g = c.getContext('2d', { willReadFrequently: nom === 'prof' });
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, w + 2, h + 2);
    return [c, g];
  }
  const EPS = 2.5;
  // Rangée : pliée en quatre (quatre épaisseurs, un quart de la surface).
  function rectPlie() { const c = centre(), w = (NX - 1) * cloth.sp / 2, h = (NY - 1) * cloth.sp / 2 * F; return [c[0] - w / 2, c[1] - h / 2, w, h]; }
  function dessinerPlie(r) {
    const g = r.ctx, [x, y, w, h] = rectPlie(), ep = 1.6;
    let nuit = 0; try { nuit = (C.weights(r.hour).night || 0) * .42; } catch (_) {}
    const app = cloth.apparait ? Math.min(1, (performance.now() - cloth.apparait) / 700) : 1;
    g.save(); g.globalAlpha *= app;
    g.fillStyle = 'rgba(20,28,14,.22)'; g.fillRect(x + 1.5, y + 2, w, h);
    for (let k = 3; k >= 0; k--) {
      const yy = y - k * ep;
      g.drawImage(tex, 0, 0, tex.naturalWidth / 2, tex.naturalHeight / 2, x, yy, w, h);
      if (k) { g.fillStyle = 'rgba(40,20,8,.28)'; g.fillRect(x, yy, w, h); }       // les épaisseurs du dessous, plus sombres
      g.strokeStyle = 'rgba(70,34,14,.55)'; g.lineWidth = .5; g.strokeRect(x, yy, w, h);
    }
    g.fillStyle = 'rgba(255,240,215,.10)'; g.fillRect(x, y - 3 * ep, w, h * .5);        // le pli du dessus accroche la lumière
    if (nuit > 0) { g.fillStyle = `rgba(8,14,38,${nuit})`; g.fillRect(x, y - 3 * ep, w, h + 3 * ep); }
    g.restore();
  }
  function dessiner(r) {
    if (!texOk || !cloth) return;
    if (cloth.cachee) return;
    if (cloth.plie) { dessinerPlie(r); return; }
    const q = cloth.devant ? pose3d() : null;
    if (q) { try { if (masque(r, q)) return; } catch (e) { console.warn('[couverture]', e); } }
    dessinerSur(r.ctx, r);
  }
  function masque(r, q) {
    const g = r.ctx, T = g.getTransform(), P = cloth.pts;
    if (Math.abs(T.b) > 1e-6 || Math.abs(T.c) > 1e-6 || T.a <= 0 || T.d <= 0) return false;
    let X0 = 1e9, X1 = -1e9, Y0 = 1e9, Y1 = -1e9;
    for (const p of P) { const x = p.x, y = p.y * F - p.z; X0 = Math.min(X0, x); X1 = Math.max(X1, x + p.z * .25); Y0 = Math.min(Y0, y); Y1 = Math.max(Y1, p.y * F + 2); }
    const cw = g.canvas.width, ch = g.canvas.height;
    const bx = Math.max(0, Math.floor(T.a * (X0 - 3) + T.e)), by = Math.max(0, Math.floor(T.d * (Y0 - 3) + T.f));
    const bx1 = Math.min(cw, Math.ceil(T.a * (X1 + 3) + T.e)), by1 = Math.min(ch, Math.ceil(T.d * (Y1 + 3) + T.f));
    const bw = bx1 - bx, bh = by1 - by; if (bw <= 0 || bh <= 0) return true;
    // la zone où Cannelle et le plaid se chevauchent
    const qx0 = Math.min(q.x0, q.x0 + q.w), qx1 = Math.max(q.x0, q.x0 + q.w), qy0 = Math.min(q.y0, q.y0 + q.h), qy1 = Math.max(q.y0, q.y0 + q.h);
    const ox = Math.max(bx, Math.floor(T.a * qx0 + T.e)), oy = Math.max(by, Math.floor(T.d * qy0 + T.f));
    const ox1 = Math.min(bx1, Math.ceil(T.a * qx1 + T.e)), oy1 = Math.min(by1, Math.ceil(T.d * qy1 + T.f));
    const ow = ox1 - ox, oh = oy1 - oy; if (ow <= 0 || oh <= 0) return false;
    // 1) le plaid, dans sa propre image
    const [Cc, cg] = toile('plaid', bw, bh);
    cg.setTransform(T.a, 0, 0, T.d, T.e - bx, T.f - by); dessinerSur(cg, r);
    // 2) la profondeur du tissu (le plus proche de nous gagne) : chaque triangle est un dégradé linéaire exact
    const sc = ow * oh > 12000 ? .5 : 1, dw = Math.max(1, Math.ceil(ow * sc)), dh = Math.max(1, Math.ceil(oh * sc));
    const [Dc, dg] = toile('prof', dw, dh);
    dg.setTransform(T.a * sc, 0, 0, T.d * sc, (T.e - ox) * sc, (T.f - oy) * sc); dg.globalCompositeOperation = 'lighten';
    let kmin = 1e9, kmax = -1e9; for (const p of P) { const k = p.y + F * p.z; kmin = Math.min(kmin, k); kmax = Math.max(kmax, k); }
    kmin -= 1; kmax += 1; const rng = kmax - kmin, enc = p => 1 + (p.y + F * p.z - kmin) / rng * 254;
    dg.lineWidth = 1.4 / (T.a * sc); dg.lineJoin = 'round';
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a0 = j * NX + i;
      for (const t of [[a0, a0 + 1, a0 + NX], [a0 + 1, a0 + NX + 1, a0 + NX]]) {
        const A = P[t[0]], B = P[t[1]], D = P[t[2]];
        const xa = A.x, ya = A.y * F - A.z, xb = B.x, yb = B.y * F - B.z, xd = D.x, yd = D.y * F - D.z;
        const va = enc(A), vb = enc(B), vd = enc(D), det = (xb - xa) * (yd - ya) - (xd - xa) * (yb - ya);
        if (Math.abs(det) < 1e-6) continue;
        const ga = ((vb - va) * (yd - ya) - (vd - va) * (yb - ya)) / det, gb = ((xb - xa) * (vd - va) - (xd - xa) * (vb - va)) / det, gg = ga * ga + gb * gb;
        let st;
        if (gg < 1e-9) { const c = Math.round(va); st = `rgb(${c},${c},${c})`; }
        else { const qx = xa - ga * va / gg, qy = ya - gb * va / gg; st = dg.createLinearGradient(qx, qy, qx + ga * 255 / gg, qy + gb * 255 / gg); st.addColorStop(0, '#000'); st.addColorStop(1, '#fff'); }
        dg.beginPath(); dg.moveTo(xa, ya); dg.lineTo(xb, yb); dg.lineTo(xd, yd); dg.closePath();
        dg.fillStyle = st; dg.strokeStyle = st; dg.fill(); dg.stroke();
      }
    }
    // 3) là où Cannelle est devant le tissu
    const img = dg.getImageData(0, 0, dw, dh), px = img.data, C3 = window.CannelleCorps3D;
    const solI = q.sol / F, taille = Math.abs(q.w) * .55;
    for (let jy = 0; jy < dh; jy++) {
      const Y = ((oy + (jy + .5) / sc) - T.f) / T.d, v = (Y - q.y0) / q.h * 256, zp = Math.max(0, q.sol - Y);
      for (let ix = 0; ix < dw; ix++) {
        const o = (jy * dw + ix) * 4, c = px[o];
        let devant = true;
        if (c > 0) {
          // le point 3D du tissu vu dans ce pixel (profondeur yc, hauteur zc)
          const X = ((ox + (ix + .5) / sc) - T.e) / T.a, kc = kmin + (c - 1) / 254 * rng, yc = (kc + F * Y) / (1 + F * F), zc = yc * F - Y;
          // Cannelle n'est devant le tissu que si le tissu est derrière lui : loin derrière, ou au sol derrière lui,
          // ou passé sous son corps. Un tissu posé SUR lui (ou devant lui) le cache toujours.
          devant = false;
          if (yc < solI - 1) {
            if (yc < solI - taille * .9) devant = true;
            else { const H = hCorps(q, X, yc, true); devant = H <= 0 ? zc < 4 : zc < H - 8; }
          }
        }
        px[o] = px[o + 1] = px[o + 2] = 0; px[o + 3] = devant ? 255 : 0;
      }
    }
    const [Sc, sg] = toile('petit', dw, dh); sg.putImageData(img, 0, 0);
    const [Mc, mg] = toile('masque', ow, oh);
    mg.imageSmoothingEnabled = true; mg.drawImage(Sc, 0, 0, dw, dh, 0, 0, ow, oh);
    // … seulement sur les vrais pixels de son image (contour exact)
    const [Uc, ug] = toile('chien', ow, oh);
    for (const z of poses) { ug.setTransform(z.T.a, z.T.b, z.T.c, z.T.d, z.T.e - ox, z.T.f - oy); drawPose0.call(C, ug, z.im, z.cfg, z.sample, ...z.rest); }
    ug.setTransform(1, 0, 0, 1, 0, 0);
    mg.globalCompositeOperation = 'destination-in'; mg.drawImage(Uc, 0, 0, ow, oh, 0, 0, ow, oh);
    // 4) on efface le tissu là où il est derrière lui, et on colle le plaid
    cg.setTransform(1, 0, 0, 1, 0, 0); cg.globalCompositeOperation = 'destination-out'; cg.drawImage(Mc, 0, 0, ow, oh, ox - bx, oy - by, ow, oh); cg.globalCompositeOperation = 'source-over';
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(Cc, 0, 0, bw, bh, bx, by, bw, bh); g.restore();
    return true;
  }
  function dessinerSur(g, r) {
    const P = cloth.pts, W = tex.naturalWidth, H = tex.naturalHeight;
    const app = cloth.apparait ? Math.min(1, (performance.now() - cloth.apparait) / 700) : 1;
    g.save(); g.globalAlpha *= (1 - (cloth.coule || 0)) * app;
    try { dessinerSur0(g, r); } finally { g.restore(); }
  }
  function dessinerSur0(g, r) {
    const P = cloth.pts, W = tex.naturalWidth, H = tex.naturalHeight;
    let nuit = 0; try { nuit = (C.weights(r.hour).night || 0) * .42; } catch (_) {}
    nuit += Math.min(.18, (cloth.mouille || 0) * .03) + (cloth.coule || 0) * .3; // mouillé, il fonce
    // ombre portée douce sous le plaid
    g.save(); g.fillStyle = 'rgba(20,28,14,.22)';
    const border = []; for (let i = 0; i < NX; i++) border.push(P[i]); for (let j = 1; j < NY; j++) border.push(P[j * NX + NX - 1]); for (let i = NX - 2; i >= 0; i--) border.push(P[(NY - 1) * NX + i]); for (let j = NY - 2; j > 0; j--) border.push(P[j * NX]);
    g.beginPath(); border.forEach((p, i) => { const x = p.x + p.z * .25, y = p.y * F + 1.5; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill(); g.restore();
    // les triangles, du fond vers l'avant
    const tris = [];
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1;
      tris.push([a, b, c], [b, d, c]);
    }
    const depth = t => (P[t[0]].y + P[t[1]].y + P[t[2]].y) / 3 + (P[t[0]].z + P[t[1]].z + P[t[2]].z) * .02;
    tris.sort((s, t) => depth(s) - depth(t));
    for (const t of tris) {
      const A = P[t[0]], B = P[t[1]], Cc = P[t[2]];
      // lumière : venant d'en haut à gauche ; les plis se creusent
      const ux = B.x - A.x, uy = B.y - A.y, uz = B.z - A.z, vx = Cc.x - A.x, vy = Cc.y - A.y, vz = Cc.z - A.z;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const lum = nz * .78 - nx * .32 - ny * .28, ombre = Math.max(-.12, Math.min(.42, (.8 - lum) * .55));
      const [x0, y0] = proj(A), [x1, y1] = proj(B), [x2, y2] = proj(Cc);
      const iu = k => (k % NX) / (NX - 1) * W, iv = k => Math.floor(k / NX) / (NY - 1) * H;
      triangle(g, tex, x0, y0, x1, y1, x2, y2, iu(t[0]), iv(t[0]), iu(t[1]), iv(t[1]), iu(t[2]), iv(t[2]), ombre, nuit);
    }
  }
  // Sa tête (s'il dort) ou sa queue (« on voit sa queue ») dépassent : on redessine juste ce morceau de lui par-dessus le plaid.
  let peeking = false, force = null;
  // Sous le plaid on ne le voit pas (seulement la bosse) ; ce qui dépasse du bord (sa tête quand il dort ou qu'il sort,
  // sa queue…) est redessiné par-dessus, coupé net au bord du tissu.
  function bord(b, sens) { // distance du centre de son corps au bord du plaid, devant (sens 1) ou derrière (sens -1)
    for (let t = 0; t < b.size * 1.2; t += 1.5) if (!sousLeTissu(b.x + b.ux * t * sens, b.y + b.uy * t * sens)) return t;
    return b.size * 1.2;
  }
  function depasse(r, s) {
    if (!cloth.cacheChien || peeking) return;
    const b = corps(r); if (!b) return;
    const ang = Math.atan2(b.uy * F, b.ux), cu = Math.cos(ang), su = Math.sin(ang), hz = b.size * (b.allonge ? .32 : .6);
    const g = r.ctx, pop = (r.population || []).find(o => o.actor === b.a), cfg = pop?.config || s.dog;
    for (const sens of [1, -1]) {
      let e = bord(b, sens); if (e > b.size * .62) continue;
      if (cloth.reaction?.type === 'dort' && sens === 1) e = Math.max(0, e - b.size * .06); // la tête entière, posée au bord du plaid
      const fy0 = su * sens, bx = b.x + b.ux * e * sens, by = (b.y + b.uy * e * sens) * F - (fy0 > 0 ? hz * fy0 * .6 : 0);
      const R = b.size * 1.4, px = -su, py = cu, fx = cu * sens, fy = su * sens;
      g.save(); g.beginPath();
      g.moveTo(bx + px * R, by + py * R); g.lineTo(bx + px * R + fx * R, by + py * R + fy * R);
      g.lineTo(bx - px * R + fx * R, by - py * R + fy * R); g.lineTo(bx - px * R, by - py * R); g.closePath(); g.clip();
      peeking = true;
      try { r.drawDog(s, b.a, cfg); } catch (_) {} finally { peeking = false; g.restore(); }
    }
  }
  function extra(s) {
    const r = this;
    if (!texOk || !cloth || !isMap(r)) return [];
    let y;
    // Cannelle est toujours dessiné en entier : c'est seulement le plaid, dessiné par-dessus lui, qui le cache.
    if (cloth.sous) { const a = dog(r); y = a ? r.dogDepth(s, a, s.dog) + .01 : centre()[1]; }
    else if (cloth.pin || cloth.calme < .4) y = 1e7; // tenu (ou en train de tomber) : par-dessus tout, comme la balle dans la main
    else if (cloth.surBat) y = cloth.surBat.y + .01; // posé sur un toit : dessiné par-dessus le bâtiment
    else { let m = 1e9; for (const p of cloth.pts) m = Math.min(m, p.y * F); y = m - 1; } // à plat : comme un tapis, sous tout ce qui est dessus
    cloth.devant = !!(cloth.sous || cloth.pin || cloth.calme < .4);
    return [{ y, order: cloth.sous ? 1 : -1, draw: () => { dessiner(r); } }];
  }

  /* ---------------- La main ---------------- */
  function touche(r, p) {
    if (!cloth || !texOk) return -1;
    if (cloth.cachee) return -1;
    if (cloth.plie) { const [x, y, w, h] = rectPlie(); return p[0] >= x - 3 && p[0] <= x + w + 3 && p[1] >= y - 8 && p[1] <= y + h + 3 ? ((NY >> 1) * NX + (NX >> 1)) : -1; }
    let best = -1, bd = 1e9;
    for (let i = 0; i < cloth.pts.length; i++) { const [x, y] = proj(cloth.pts[i]), d = Math.hypot(x - p[0], y - p[1]); if (d < bd) { bd = d; best = i; } }
    if (bd < cloth.sp * 1.3) return best;
    // dans un carreau du plaid
    const P = cloth.pts;
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const q = [P[j * NX + i], P[j * NX + i + 1], P[(j + 1) * NX + i + 1], P[(j + 1) * NX + i]].map(proj);
      let c = false; for (let a = 0, b = 3; a < 4; b = a++) { if ((q[a][1] > p[1]) !== (q[b][1] > p[1]) && p[0] < (q[b][0] - q[a][0]) * (p[1] - q[a][1]) / (q[b][1] - q[a][1]) + q[a][0]) c = !c; }
      if (c) return best;
    }
    return -1;
  }
  let tient = null, bound = null;
  function bind() {
    const r = renderer(); if (!r || !isMap(r) || bound === r.canvas) return;
    bound = r.canvas; const cv = r.canvas;
    if (!r.extraObjects) r.extraObjects = extra; else { const prev = r.extraObjects; r.extraObjects = function (s) { return [...(prev.call(this, s) || []), ...extra.call(this, s)]; }; }
    if (!cloth) { const h = home(r); make(h[0], h[1], C.depthScale(r.getScene(), h[1])); cloth.plie = !!h[2]; cloth.cachee = h[2] === 'coffre'; if (cloth.plie) cloth.calme = 9; }
    cv.addEventListener('pointerdown', e => {
      const R = renderer(); if (!R || window.cannelleTutorialRunning || e.button !== 0 || !cloth || !texOk) return;
      if (document.querySelector('.ld-is-placing')) return;
      const p = R.point(e), i = touche(R, p); if (i < 0) return;
      e.stopImmediatePropagation(); e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      // double-clic : elle se replie toute seule, là où elle est
      const t = performance.now();
      if (dernier && t - dernier.t < 380 && Math.hypot(e.clientX - dernier.x, e.clientY - dernier.y) < 12 && !cloth.pin) { dernier = null; replier(R); return; }
      dernier = { t, x: e.clientX, y: e.clientY };
      if (cloth.plie) { cloth.plie = false; cloth.ici = false; cloth.apparait = 0; } // on la prend : elle se déplie
      tient = { id: e.pointerId }; cloth.fige = false; cloth.calme = 0; cv.style.cursor = 'grabbing';
      // On attrape le plaid là où il est : il ne saute pas dans la main. Posé sur Cannelle, on le fait glisser
      // sur lui ; ailleurs (ou tiré loin de lui), il se soulève peu à peu — c'est un plaid lourd.
      const q = cloth.pts[i];
      cloth.pin = { i, x: q.x, y: q.y, z: q.z, mx: p[0], my: p[1], ox: q.x - p[0], oy: q.y * F - q.z - p[1], x0: q.x, y0: q.y, glisse: !!cloth.sous };
      if (cloth.sous) { cloth.decal = 1e9; cloth.cible = null; }
    }, true);
    cv.addEventListener('pointermove', e => {
      const R = renderer(); if (!R) return;
      if (tient && tient.id === e.pointerId) {
        e.stopImmediatePropagation();
        const p = R.point(e); cloth.pin.mx = p[0]; cloth.pin.my = p[1]; return;
      }
      if (!e.buttons && cloth && texOk && !document.querySelector('.ld-is-placing')) {
        const sur = touche(R, R.point(e)) >= 0;
        if (sur) { cv.dataset.plaid = '1'; cv.style.cursor = 'grab'; }
        else if (cv.dataset.plaid) { delete cv.dataset.plaid; cv.style.cursor = ''; }
      }
    }, true);
    const lacher = e => {
      if (!tient || tient.id !== e.pointerId) return;
      e.cannelleCarryHandled = true; e.stopImmediatePropagation();
      const R = renderer(); tient = null; cv.style.cursor = '';
      const glisse = cloth.pin.glisse, q = cloth.pts[cloth.pin.i]; cloth.pin = null; cloth.calme = 0;
      if (glisse) { // glissé sur lui : le plaid reste là où on l'a mis
        for (const p of cloth.pts) { p.px = p.x; p.py = p.y; }
        const c = centre(), bb = R && corps(R);
        if (bb && (sousLeTissu(bb.x, bb.y) || sousLeTissu(bb.x + bb.ux * bb.long * .6, bb.y + bb.uy * bb.long * .6) || sousLeTissu(bb.x - bb.ux * bb.long * .6, bb.y - bb.uy * bb.long * .6))) { cloth.cible = [c[0], c[1] / F]; cloth.sousT = performance.now(); }
        else { cloth.sous = false; cloth.reaction = null; cloth.cible = null; }
        return;
      }
      // un geste trop violent ne l'envoie pas à l'autre bout de la carte
      for (const p of cloth.pts) { const vx = p.x - p.px, vy = p.y - p.py; const v = Math.hypot(vx, vy); if (v > 14) { p.px = p.x - vx * 14 / v; p.py = p.y - vy * 14 / v; } }
      // lâché au-dessus de Cannelle : il est dessous
      const b = R && corps(R);
      if (b) {
        const [cx, cy] = centre(), a = b.a;
        if (Math.hypot(q.x - a.x, q.y * F - a.y) < b.size * .6 || Math.hypot(cx - a.x, cy - a.y) < b.size * .6) {
          cloth.sous = true; cloth.sousT = performance.now(); cloth.aimant = performance.now() + 700; cloth.cible = cible(b); cloth.decal = 0;
          // surpris, il s'immobilise le temps que le plaid lui tombe dessus
          if (!a.sleeping && a.routineBrain?.active?.key !== 'sleep' && !a.pavilionRest && !a.attention) { Care()?.attend?.(a, 1.2); if (a.attention && !a.attention.session) a.attention.idleState = ['lie', 'sit'].includes(a.state) ? a.state : 'idle'; }
          setTimeout(() => { if (cloth?.sous && !cloth.pin) reagir(renderer()); }, 700);
        }
      }
    };
    cv.addEventListener('pointerup', lacher, true);
    cv.addEventListener('pointercancel', lacher, true);
    cv.addEventListener('lostpointercapture', e => { if (tient && tient.id === e.pointerId) lacher(e); }, true);
  }
  setInterval(bind, 800);
  // Perdue (emportée, hors de l'écran, au loin) : un bouton la fait revenir à sa place.
  let bouton = null;
  function majBouton() {
    const r = renderer(), acc = document.getElementById('accueil');
    if (!r || !isMap(r) || !cloth || !texOk || !acc?.classList.contains('active')) { if (bouton) bouton.hidden = true; return; }
    if (!bouton) {
      bouton = document.createElement('button'); bouton.type = 'button'; bouton.className = 'cv-rappel'; bouton.textContent = 'Rappeler la couverture'; bouton.hidden = true;
      const st = document.createElement('style');
      st.textContent = '.cv-rappel{position:fixed;left:18px;bottom:22px;z-index:40;border:0;border-radius:999px;padding:10px 16px;background:rgba(36,28,22,.88);color:#fff6e8;font:700 14px/1 Nunito,system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.22);cursor:pointer;transition:transform .15s,opacity .2s}.cv-rappel:hover{transform:translateY(-2px)}.cv-rappel[hidden]{display:none}';
      document.head.appendChild(st); document.body.appendChild(bouton);
      bouton.addEventListener('click', () => { const R = renderer(); if (!R || !cloth || cloth.pin) return; const a = dog(R); if (cloth.sous && a?.attention && !a.attention.session) a.attention.remaining = .3; cloth.sous = false; cloth.reaction = null; rappeler(R); majBouton(); });
    }
    const c = centre(), z = r.camera.zoom || 1, sx = c[0] * z + r.camera.x, sy = c[1] * z + r.camera.y, m = 40;
    const hors = sx < -m || sy < -m || sx > r.w + m || sy > r.h + m;
    const loin = !cloth.plie && !cloth.sous && (window.CannelleCoin?.pose(r) || window.CannelleAffaires?.coffre?.(r)) && cloth.calme > 1 && (() => { try { const h = rangement(r); return Math.hypot(c[0] - h[0], c[1] - h[1]) > 60; } catch (_) { return false; } })();
    bouton.textContent = hors || cloth.coule || (cloth.mouille || 0) > 1.5 ? 'Rappeler la couverture' : 'Ranger la couverture';
    bouton.hidden = !(hors || loin || (cloth.mouille || 0) > 1.5 || cloth.coule) || !!cloth.pin;
  }
  setInterval(majBouton, 500);

  let last = performance.now(), acc = 0, saveT = 0;
  function tick(t) {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    const r = renderer();
    if (r && isMap(r) && cloth && texOk && document.getElementById('accueil')?.classList.contains('active')) {
      try {
        // au repos depuis un moment : on ne recalcule plus (sauf s'il est sur Cannelle)
        if (cloth.pin || cloth.sous || cloth.calme < 1.2) {
          acc += dt; let mv = 0;
          while (acc >= 1 / 60) { mv = Math.max(mv, pas(r, 1 / 60)); acc -= 1 / 60; }
          cloth.calme = !cloth.pin && !cloth.sous && mv < .03 ? cloth.calme + dt : 0;
          if (cloth.sous) suivreReaction(r);
          if (cloth.calme >= 1.2 && t - saveT > 2000) { saveT = t; save(); }
        }
        if (attire) suivreAttire(r);
        else if (t - attireT > 1000) { attireT = t; habitudeNuit(r, t); if (!attire && !estNuit(r) && !mouille(r)) {
          // l'envie d'aller dessous : plus forte s'il fait froid (neige, hiver), s'il est fatigué, ou si c'est son habitude
          const a2 = dog(r), w = r.weather || {}; let p = habitudes().dodo === 'plaid' ? 1 / 90 : 1 / 170;
          if ((w.snow || 0) > .05 || w.winter) p *= 3;
          if (a2 && (a2.energy ?? 100) < 40) p *= 2.5;
          if (a2 && (a2.joy ?? 50) > 80 && (a2.energy ?? 100) > 70) p *= .4; // trop d'énergie pour se cacher
          if (Math.random() < p) attirer(r);
        } }
        // Cannelle porté en l'air : il n'est plus dessous
        const a = dog(r); if (cloth.sous && (!a || a.carry || a.visit)) { cloth.sous = false; cloth.reaction = null; }
        if (!cloth.sous) { cloth.cacheChien = false; cloth.faux = null; }
      } catch (_) {}
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.CannelleCouverture = {
    tient: () => !!tient,
    etat: () => cloth && { centre: centre(), sous: cloth.sous, reaction: cloth.reaction?.type || null, vue: !!cloth.reaction?.vue, cache: !!cloth.cacheChien, tenu: !!cloth.pin, calme: cloth.calme },
    // pour les tests : poser le plaid au-dessus d'un point (carte) et le lâcher
    _lacherSur(x, y, z) { if (!cloth) return; const r = renderer(), k = cloth.k; make(x, y, k); for (const p of cloth.pts) { p.z = p.pz = z || 70; } const b = r && corps(r); if (b && Math.hypot(x - b.a.x, y - b.a.y) < b.size) { cloth.sous = true; cloth.sousT = performance.now(); cloth.aimant = performance.now() + 700; cloth.cible = cible(b); cloth.decal = 0; setTimeout(() => { if (cloth?.sous) reagir(renderer()); }, 650); } },
    _forcer(t) { force = t || null; },
    // la balle l'appelle : s'il était dessous, il en sort
    sortir() { const r = renderer(); if (!r || !cloth?.sous || !cloth.reaction || cloth.reaction.type === 'parti') return; const a = dog(r); if (!a) return; if (a.attention && !a.attention.session) Care()?.release?.(a); if (a.routineBrain) a.routineBrain.active = null; cloth.reaction = { type: 'parti', t0: performance.now() }; cloth.cacheChien = false; cloth.cible = null; },
    // le coffre s'ouvre : la couverture en sort et retombe à côté
    sortirDuCoffre(x, y) { const r = renderer(); if (!r || !cloth || !cloth.cachee) return false; make(x, y, C.depthScale(r.getScene(), y)); for (const p of cloth.pts) { p.z = p.pz = 26; } cloth.plie = false; cloth.cachee = false; cloth.calme = 0; save(); return true; },
    ranger() { const r = renderer(); if (!r || !cloth || cloth.pin) return; const a = dog(r); if (cloth.sous && a?.attention && !a.attention.session) a.attention.remaining = .3; cloth.sous = false; cloth.reaction = null; rappeler(r); },
    rangee: () => !!cloth?.cachee,
    // pour les photos souvenirs : le plaid tel qu'il était, pli pour pli
    _photo: {
      saisir() { if (!cloth || cloth.cachee) return null; return { plie: cloth.plie ? 1 : 0, sous: cloth.sous ? 1 : 0, p: cloth.pts.map(p => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round(p.z * 10) / 10]) }; },
      poser(r, e) {
        if (!cloth) return null;
        const av = { cachee: cloth.cachee, plie: cloth.plie, sous: cloth.sous, apparait: cloth.apparait, pts: cloth.pts.map(p => ({ ...p })) };
        if (!e || !e.p || e.p.length !== cloth.pts.length) cloth.cachee = true;
        else { cloth.cachee = false; cloth.plie = !!e.plie; cloth.sous = !!e.sous; cloth.apparait = 0; e.p.forEach((q, i) => { const p = cloth.pts[i]; p.x = p.px = q[0]; p.y = p.py = q[1]; p.z = p.pz = q[2]; }); }
        return () => { cloth.cachee = av.cachee; cloth.plie = av.plie; cloth.sous = av.sous; cloth.apparait = av.apparait; av.pts.forEach((q, i) => Object.assign(cloth.pts[i], q)); };
      }
    },
    replier() { const r = renderer(); return !!r && replier(r); }, pliee: () => !!cloth?.plie,
    _demo: demo, _habitudes: habitudes, _nuit(v) { const h = choixNuit(renderer()); h.choix = v; h.fait = false; h.essais = 0; put(HKEY, JSON.stringify(h)); nuitT = 0; },
    _attirer() { const r = renderer(); return r ? attirer(r, true) : false; },
    _bouge() { return cloth ? +(cloth.moy || 0).toFixed(4) : 0; },
    _etirement() { if (!cloth) return 0; let m = 0; for (const [ia, ib, L0, st] of cloth.cons) { if (st < 1) continue; const A = cloth.pts[ia], B = cloth.pts[ib]; m = Math.max(m, Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z) / L0); } return +m.toFixed(3); },
    _ici(x, y) { const r = renderer(); make(x, y, C.depthScale(r.getScene(), y)); }
  };
})();
