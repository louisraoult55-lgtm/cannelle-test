/* La grande panne de Cannelle World.
   Une seule fois, une nuit (à partir du 18e jour après la première visite), toutes les
   lumières de la ville s'éteignent. Le chibi prévient Kira : il faut aller à la parabole.
   En cliquant dessus, un petit jeu : reconnecter les câbles de la bonne couleur.
   Quand tout est rebranché, les lumières clignotent puis se rallument, et Cannelle
   offre une récompense. Fichier autonome (styles injectés ici).
   Mode créateur : window.CannellePanne.lancer(), .reparer(), .reset(). */
(function () {
  'use strict';
  const C = window.CannelleLandCore, R0 = window.CannelleLandRenderer;
  if (!C || !R0) return;
  const KEY = 'cannellePanneV1', DAY = 86400000, RECOMPENSE = 60;
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const now = () => Date.now() + (Number(raw('cannelleTimeOffset')) || 0);
  const st = () => { try { return JSON.parse(raw(KEY) || '{}') || {}; } catch (_) { return {}; } };
  const save = o => put(KEY, JSON.stringify({ ...st(), ...o }));
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  const firstDay = () => { const v = raw('cannelleSiteFirstVisitDate') || ''; const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() + ((Number((()=>{try{return localStorage.getItem('cannelleJoursAbsents')}catch(_){return 0}})())||0)*864e5) : now(); }; // + les jours d'absence (absence.js)
  const isNight = () => { const r = renderer(); return !!r && (C.weights(r.hour).night || 0) > .55; };
  // Pendant la remise en route, les lumières hésitent un moment avant de tenir.
  let flicker = 0, flickOut = 0;
  const dark = () => {
    // Au moment où la panne arrive (avec l'annonce), les lumières grésillent avant de s'éteindre.
    if (flickOut && performance.now() < flickOut) return Math.sin(performance.now() / 38) + Math.sin(performance.now() / 121) > -.2;
    const s = st().etat;
    if (s === 'active') return true;
    if (flicker && performance.now() < flicker) return Math.sin(performance.now() / 45) + Math.sin(performance.now() / 137) > .6;
    return false;
  };
  window.CannellePanne = { active: () => st().etat === 'active', dark };

  /* ---------- Les lumières s'éteignent ---------- */
  // Bâtiments : plus de fenêtres allumées (on garde l'image de jour, assombrie par la nuit).
  const itemSources = C.itemSources;
  C.itemSources = function (scene, item) {
    const s = itemSources.call(this, scene, item);
    return dark() && s && s.night ? { ...s, night: '' } : s;
  };
  // Réverbères et halos.
  const nightLight = R0.prototype.drawNightLight;
  if (nightLight) R0.prototype.drawNightLight = function (...a) { if (dark()) return; return nightLight.apply(this, a); };
  // Ampoules de la grande roue.
  const wheelLight = R0.prototype.wheelShowLight;
  if (wheelLight) R0.prototype.wheelShowLight = function (...a) { return dark() ? [] : wheelLight.apply(this, a); };
  // Un voile plus sombre sur toute la ville.
  const drawWorld = R0.prototype.drawWorldObjects;
  R0.prototype.drawWorldObjects = function (scene, ...rest) {
    const out = drawWorld.call(this, scene, ...rest);
    if (dark()) { const n = C.weights(this.hour).night || 0; if (n > .05) { const g = this.ctx; g.save(); g.globalAlpha = .28 * n; g.fillStyle = '#05070f'; g.fillRect(-scene.width, -scene.height, scene.width * 3, scene.height * 3); g.restore(); } } // tout l'écran, bords compris
    return out;
  };

  /* ---------- Déclenchement et annonce ---------- */
  function chibi(text, btn, onClick) {
    css();
    document.querySelector('.pn-chibi')?.remove();
    const box = document.createElement('div'); box.className = 'pn-chibi'; box.setAttribute('role', 'dialog'); box.dataset.cannelleDialog = '';
    box.innerHTML = `<img src="images/quiz/chibi-professeur.webp" alt="Cannelle"><div class="b"><b>Cannelle</b><p>${text}</p><div class="acts"><button type="button">${btn}</button></div></div>`;
    box.querySelector('button').onclick = () => { box.remove(); onClick?.(); };
    document.body.append(box); box.querySelector('button').focus({ preventScroll: true });
  }
  function lancer(force) {
    save({ etat: 'active', debut: now() });
    if (force || onMap()) annonce();
  }
  function annonce() {
    save({ annonce: true });
    chibi('Oh non… Une panne de courant ! Toute la ville est plongée dans le noir, même la grande roue. Je crois que les câbles de la parabole se sont débranchés pendant le coup de vent. Tu peux aller voir là-bas et tout rebrancher ? Moi, j’ai un peu peur du noir.', 'J’y vais');
  }
  setInterval(() => {
    if (window.cannelleTutorialRunning || raw('cannelleTutorielV1') !== 'done' || !onMap()) return;
    const s = st();
    if (s.etat === 'active' && !s.annonce && isNight()) { window.CannelleUI?.enqueue?.({ key: 'panne', priority: 35, duration: 8000, valid: () => onMap() && st().etat === 'active', show: annonce }); return; }
    if (s.etat || now() < firstDay() + 18 * DAY || !isNight()) return; // jour 18 (calendrier commun des événements)
    // Jamais pendant les fêtes (réveillon de Noël, feu d'artifice du Nouvel An) : la ville doit briller ces soirs-là.
    const d = new Date(now()), m = d.getMonth(), j = d.getDate();
    if ((m === 11 && j >= 20) || (m === 0 && j <= 2) || (m === 11 && j === 10)) return;
    // Jamais juste au retour sur la carte (on verrait la ville s'éteindre sans explication) :
    // la panne arrive après un moment sur la carte, et en même temps que l'annonce de Cannelle.
    if (!mapSince || performance.now() - mapSince < 30000) return;
    try { if (window.CannelleUI?.blockingOverlay?.()) return; } catch (_) {}
    const go = () => { if (st().etat) return; save({ etat: 'active', debut: now() }); flickOut = performance.now() + 1400; annonce(); };
    if (window.CannelleUI?.enqueue) window.CannelleUI.enqueue({ key: 'panne', priority: 35, duration: 8000, valid: () => onMap() && !st().etat && isNight(), show: go });
    else go();
  }, 6000);
  let mapSince = 0;
  setInterval(() => { if (onMap() && !document.hidden) { if (!mapSince) mapSince = performance.now(); } else mapSince = 0; }, 500);

  /* ---------- La parabole ouvre le boîtier au lieu du réseau ---------- */
  const nav = window.navigateTo;
  if (typeof nav === 'function') {
    window.navigateTo = function (target, ...rest) {
      if (target === 'reseau' && st().etat === 'active' && onMap()) { ouvrir(); return; }
      return nav.call(this, target, ...rest);
    };
  }

  /* ---------- Le petit jeu des câbles (vraie physique de câbles) ----------
     Six câbles partent du boîtier à gauche. Leurs prises sont tombées en vrac et les câbles se sont
     emmêlés au fond. On attrape une prise (ou un câble pour le démêler) et on la branche dans la
     prise de la même couleur, à droite. Les câbles sont simulés (points reliés, gravité, frottement,
     ils se poussent entre eux). */
  const COULEURS = [['#e2453c', 'rouge'], ['#2f7fe0', 'bleu'], ['#f2c230', 'jaune'], ['#8a49d6', 'violet'], ['#3fb56a', 'vert'], ['#f08a2c', 'orange']];
  let ov = null;
  function melange(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  function ouvrir() {
    if (ov) return; css();
    const N = COULEURS.length;
    ov = document.createElement('div'); ov.className = 'pn-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Boîtier de la parabole'); ov.dataset.cannelleDialog = '';
    ov.innerHTML = `<div class="pn-box"><button class="pn-x" type="button" aria-label="Fermer">×</button>
      <small>Parabole · boîtier électrique</small><h2>Rebranche les câbles</h2>
      <p class="pn-aide">Le coup de vent a tout arraché : les câbles sont emmêlés au fond du boîtier. Attrape chaque prise et branche-la dans la prise de la même couleur. Tu peux aussi tirer sur un câble pour le démêler.</p>
      <div class="pn-panel"><canvas class="pn-cv"></canvas></div><p class="pn-etat" aria-live="polite">0 / ${N} câbles rebranchés</p></div>`;
    document.body.append(ov);
    const panel = ov.querySelector('.pn-panel'), cv = ov.querySelector('.pn-cv'), g = cv.getContext('2d'), etat = ov.querySelector('.pn-etat');
    const W = 600, H = 380, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const SEG = 26, LEN = 25, GRAV = 0, PAD = 12;
    let drag = null;
    const gaucheY = k => 46 + k * (H - 92) / (N - 1);
    const departs = COULEURS.map((c, k) => ({ x: 30, y: gaucheY(k), col: c[0], nom: c[1] }));
    const ordreDroite = (() => { let o; do { o = melange(COULEURS.map((_, k) => k)); } while (o.filter((v, k) => v === k).length > 1); return o; })();
    const prises = ordreDroite.map((ci, k) => ({ x: W - 30, y: gaucheY(k), col: COULEURS[ci][0], nom: COULEURS[ci][1], pris: null }));
    // Les câbles : on les fait tomber en vrac, en les croisant, puis on laisse la physique les poser au fond.
    // Vu de dessus : les câbles traînent au fond du boîtier, en boucles qui se croisent.
    const cables = departs.map((d, k) => {
      const pts = [{ x: d.x, y: d.y, px: d.x, py: d.y }];
      let x = d.x + 22, y = d.y, ang = (Math.random() - .5) * .8, tour = (Math.random() < .5 ? -1 : 1) * (.18 + Math.random() * .22);
      for (let i = 1; i <= SEG; i++) {
        ang += tour + (Math.random() - .5) * .5; if (Math.random() < .12) tour = -tour;
        // il reste dans la zone du milieu en rebondissant sur les bords
        if (x < 90) ang = (Math.random() - .5) * .9; if (x > W - 110) ang = Math.PI + (Math.random() - .5) * .9;
        if (y < 40) ang = Math.PI / 2 + (Math.random() - .5) * .9; if (y > H - 40) ang = -Math.PI / 2 + (Math.random() - .5) * .9;
        x += Math.cos(ang) * LEN * .92; y += Math.sin(ang) * LEN * .92;
        pts.push({ x, y, px: x, py: y });
      }
      return { ...d, pts, branche: null };
    });
    function contraintes() {
      for (const c of cables) {
        const p = c.pts;
        p[0].x = c.x; p[0].y = c.y;
        if (c.branche) { const e = p[SEG]; e.x = c.branche.x - 14; e.y = c.branche.y; }
        if (drag && drag.c === c) { const q = p[drag.i]; q.x = drag.x; q.y = drag.y; }
        for (let i = 0; i < SEG; i++) {
          const a = p[i], b = p[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, diff = (d - LEN) / d;
          const fa = i === 0 ? 0 : (drag && drag.c === c && drag.i === i) ? 0 : .5, fb = (i + 1 === SEG && c.branche) || (drag && drag.c === c && drag.i === i + 1) ? 0 : .5;
          const tot = fa + fb || 1;
          if (fa + fb === 0) continue;
          a.x += dx * diff * fa / tot; a.y += dy * diff * fa / tot; b.x -= dx * diff * fb / tot; b.y -= dy * diff * fb / tot;
        }
      }
    }
    // Les câbles se poussent entre eux (c'est ce qui fait qu'ils s'emmêlent et qu'il faut tirer).
    function collisions() {
      const R2 = 8 * 8, all = [];
      cables.forEach((c, ci) => c.pts.forEach((p, i) => { if (i > 0) all.push([p, ci, i]); }));
      for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) {
        const [p, ca] = all[a], [q, cb] = all[b]; if (ca === cb) continue;
        const dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy; if (d2 >= R2 || d2 < 1e-6) continue;
        const d = Math.sqrt(d2), push = (8 - d) / d * .25; p.x -= dx * push; p.y -= dy * push; q.x += dx * push; q.y += dy * push;
      }
    }
    function bords() {
      for (const c of cables) for (const p of c.pts) {
        if (c.branche && p === c.pts[SEG]) continue;
        if (p.y > H - PAD) { p.y = H - PAD; p.px = p.x + (p.px - p.x) * .5; }
        if (p.y < PAD) p.y = PAD; if (p.x < 52) p.x = 52; if (p.x > W - 52) p.x = W - 52;
      }
      for (const c of cables) { c.pts[0].x = c.x; c.pts[0].y = c.y; }
    }
    function pas(dt) {
      for (const c of cables) for (let i = 1; i <= SEG; i++) {
        const p = c.pts[i], vx = (p.x - p.px) * .9, vy = (p.y - p.py) * .9; // frottement sur le fond
        p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + GRAV * dt * dt;
      }
      for (let k = 0; k < 14; k++) { contraintes(); if (k % 4 === 0) collisions(); bords(); }
      contraintes();
    }
    for (let k = 0; k < 40; k++) pas(1 / 60); // ils se posent avant l'ouverture

    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    cv.addEventListener('pointerdown', e => {
      const [x, y] = pos(e); let best = null, bd = 1e9;
      // d'abord les prises (le bout du câble), puis n'importe quel point d'un câble
      for (let ci = cables.length - 1; ci >= 0; ci--) { const c = cables[ci]; if (c.branche) continue; const p = c.pts[SEG], d = Math.hypot(p.x - x, p.y - y); if (d < 24 && d < bd) { bd = d; best = { c, i: SEG }; } }
      if (!best) for (const c of cables) { if (c.branche) continue; for (let i = 3; i < SEG; i++) { const p = c.pts[i], d = Math.hypot(p.x - x, p.y - y); if (d < 12 && d < bd) { bd = d; best = { c, i }; } } }
      if (!best) return;
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      drag = { ...best, x, y }; cables.splice(cables.indexOf(best.c), 1); cables.push(best.c); // dessiné par-dessus
      cv.style.cursor = 'grabbing';
    });
    cv.addEventListener('pointermove', e => {
      const [x, y] = pos(e);
      if (drag) { drag.x = Math.max(8, Math.min(W - 8, x)); drag.y = Math.max(8, Math.min(H - 8, y)); return; }
      let sur = false; for (const c of cables) { if (c.branche) continue; const p = c.pts[SEG]; if (Math.hypot(p.x - x, p.y - y) < 24) sur = true; }
      cv.style.cursor = sur ? 'grab' : '';
    });
    const lacher = e => {
      if (!drag) return; const d = drag; drag = null; cv.style.cursor = '';
      if (d.i !== SEG) return;
      const p = d.c.pts[SEG], cible = prises.find(s => !s.pris && Math.hypot(s.x - 14 - p.x, s.y - p.y) < 30);
      if (!cible) return;
      if (cible.nom === d.c.nom) {
        cible.pris = d.c; d.c.branche = cible; etincelle(cible.x - 14, cible.y, '#fff3a0');
        const n = cables.filter(c => c.branche).length;
        etat.textContent = `${n} / ${N} câbles rebranchés`;
        if (n === N) gagne();
      } else {
        etat.textContent = 'Bzzz ! Pas la bonne prise.'; etincelle(cible.x - 14, cible.y, '#9fd6ff');
        p.px = p.x + 9; p.py = p.y - 4; // la prise est repoussée
      }
    };
    cv.addEventListener('pointerup', lacher); cv.addEventListener('pointercancel', lacher);
    let sparks = [];
    function etincelle(x, y, col) { for (let k = 0; k < 14; k++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 140; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, col }); } }

    function boite(x, y, col, prise) {
      g.fillStyle = '#3a4256'; g.strokeStyle = '#0d111a'; g.lineWidth = 2;
      g.beginPath(); g.roundRect ? g.roundRect(x - 24, y - 17, 48, 34, 8) : g.rect(x - 24, y - 17, 48, 34); g.fill(); g.stroke();
      g.fillStyle = col; g.shadowColor = col; g.shadowBlur = prise ? 8 : 0;
      g.beginPath(); g.roundRect ? g.roundRect(x - 13, y - 7, 26, 14, 5) : g.rect(x - 13, y - 7, 26, 14); g.fill(); g.shadowBlur = 0;
      if (prise) { g.fillStyle = '#10141e'; g.fillRect(x - 8, y - 3, 4, 6); g.fillRect(x + 4, y - 3, 4, 6); }
    }
    function cable(c) {
      const p = c.pts;
      const trace = () => { g.beginPath(); g.moveTo(p[0].x, p[0].y); for (let i = 1; i < SEG; i++) { const mx = (p[i].x + p[i + 1].x) / 2, my = (p[i].y + p[i + 1].y) / 2; g.quadraticCurveTo(p[i].x, p[i].y, mx, my); } g.lineTo(p[SEG].x, p[SEG].y); };
      g.lineCap = 'round'; g.lineJoin = 'round';
      trace(); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 11; g.stroke();
      trace(); g.strokeStyle = c.col; g.lineWidth = 8; g.stroke();
      trace(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2.2; g.save(); g.translate(-1.2, -1.6); g.stroke(); g.restore();
      // la prise mâle au bout
      const e = p[SEG], b = p[SEG - 1], ang = c.branche ? 0 : Math.atan2(e.y - b.y, e.x - b.x);
      g.save(); g.translate(e.x, e.y); g.rotate(ang);
      g.fillStyle = '#d7dbe4'; g.fillRect(8, -5, 8, 3); g.fillRect(8, 2, 8, 3);
      g.fillStyle = c.col; g.strokeStyle = '#0d111a'; g.lineWidth = 2;
      g.beginPath(); g.roundRect ? g.roundRect(-12, -9, 21, 18, 5) : g.rect(-12, -9, 21, 18); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-9, -6, 14, 3);
      g.restore();
    }
    let last = performance.now(), raf = 0, acc = 0;
    function frame(t) {
      if (!ov) return;
      acc += Math.min(.05, (t - last) / 1000); last = t;
      while (acc >= 1 / 60) { pas(1 / 60); acc -= 1 / 60; }
      g.clearRect(0, 0, W, H);
      departs.forEach(d => boite(d.x, d.y, d.col, false));
      prises.forEach(s => boite(s.x, s.y, s.col, true));
      cables.forEach(cable);
      sparks = sparks.filter(s => (s.t += 1 / 60) < .45);
      for (const s of sparks) { s.x += s.vx / 60; s.y += s.vy / 60; s.vy += 400 / 60; g.globalAlpha = 1 - s.t / .45; g.fillStyle = s.col; g.fillRect(s.x - 1.5, s.y - 1.5, 3, 3); }
      g.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    const fermer = () => { cancelAnimationFrame(raf); ov?.remove(); ov = null; };
    ov.querySelector('.pn-x').onclick = fermer;
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') fermer(); });
    function gagne() {
      etat.textContent = 'Courant rétabli !'; panel.classList.add('gagne');
      setTimeout(() => { fermer(); reparer(); }, 1300);
    }
    window.__pnTest = { cables, prises, SEG };
  }
  function reparer() {
    save({ etat: 'repare', fin: now() }); try{window.CannelleSouvenirs?.ajouter('panne');}catch(_){}
    flicker = performance.now() + 1800;
    try { window.cannelleEarnNuggets?.(RECOMPENSE, 'Panne réparée'); } catch (_) {}
    setTimeout(() => chibi(`Tu as réussi ! La lumière est revenue partout, même sur la grande roue. Tiens, ${RECOMPENSE} Nuggets pour l’électricienne la plus douée de Cannelle World.`, 'Avec plaisir'), 2100);
  }

  let styled = false;
  function css() {
    if (styled) return; styled = true;
    const s = document.createElement('style');
    s.textContent = `.pn-chibi{position:fixed;left:26px;bottom:22px;z-index:2147470000;display:flex;align-items:flex-end;gap:6px;max-width:min(640px,calc(100vw - 52px));font-family:Nunito,system-ui,sans-serif;animation:pnIn .45s cubic-bezier(.2,.9,.3,1.15) both}
.pn-chibi>img{width:150px;height:150px;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}
.pn-chibi .b{margin-bottom:50px;background:#141a26;color:#eef2fb;border:2px solid #f2c230;border-radius:20px;padding:16px 20px 14px;box-shadow:0 18px 44px rgba(0,0,0,.5)}
.pn-chibi .b b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#f2c230;margin-bottom:4px}
.pn-chibi .b p{margin:0 0 12px;font-size:15.5px;line-height:1.5}.pn-chibi .acts{display:flex;justify-content:flex-end}
.pn-chibi button{border:0;border-radius:999px;padding:9px 18px;font:800 14px Nunito,system-ui,sans-serif;background:#f2c230;color:#141a26;cursor:pointer}
@keyframes pnIn{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
.pn-ov{position:fixed;inset:0;z-index:2147470500;display:grid;place-items:center;background:rgba(4,6,14,.72);font-family:Nunito,system-ui,sans-serif;animation:pnFade .3s both}
@keyframes pnFade{from{opacity:0}to{opacity:1}}
.pn-box{position:relative;width:min(680px,calc(100vw - 32px));background:linear-gradient(180deg,#2a3142,#1b2130);color:#eef2fb;border:2px solid #4a5468;border-radius:22px;padding:22px 24px 18px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
.pn-box small{color:#f2c230;font-weight:800;letter-spacing:.08em;text-transform:uppercase;font-size:12px}.pn-box h2{margin:4px 0 4px;font:700 1.6rem 'Playfair Display',Georgia,serif;color:#fff}
.pn-aide{margin:0 0 14px;color:#b9c2d6;font-size:.95rem}.pn-x{position:absolute;top:10px;right:12px;border:0;background:none;color:#b9c2d6;font-size:28px;cursor:pointer}
.pn-cv{display:block;width:100%;height:auto;aspect-ratio:600/380;touch-action:none}
.pn-panel{position:relative;display:block;padding:8px;border-radius:16px;background:repeating-linear-gradient(45deg,#121722 0 12px,#151b27 12px 24px);border:2px solid #0d111a;box-shadow:inset 0 4px 14px rgba(0,0,0,.6);touch-action:none;user-select:none}
.pn-fils{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}.pn-fils path{fill:none;stroke-width:10;stroke-linecap:round;filter:drop-shadow(0 3px 2px rgba(0,0,0,.5))}.pn-fils path.tire{opacity:.85}
.pn-col{display:flex;flex-direction:column;gap:22px;z-index:1}
.pn-bout,.pn-prise{position:relative;width:54px;height:40px;border-radius:10px;background:#3a4256;border:2px solid #0d111a;display:grid;place-items:center}
.pn-bout{cursor:grab;padding:0}.pn-bout:active{cursor:grabbing}.pn-bout i,.pn-prise i{width:28px;height:16px;border-radius:6px;background:var(--c);box-shadow:0 0 0 3px rgba(0,0,0,.35),0 0 10px var(--c)}
.pn-bout.ok,.pn-prise.ok{border-color:#56d07a}.pn-prise.zap{animation:pnZap .35s}
@keyframes pnZap{0%,100%{transform:none}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.pn-panel.gagne{box-shadow:inset 0 4px 14px rgba(0,0,0,.6),0 0 30px rgba(242,194,48,.6)}
.pn-etat{margin:12px 0 0;text-align:center;font-weight:800;color:#f2c230}`;
    document.head.append(s);
  }

  Object.assign(window.CannellePanne, {
    lancer: () => lancer(true), ouvrir, reparer: () => { if (st().etat === 'active') reparer(); },
    reset: () => { try { localStorage.removeItem(KEY); } catch (_) {} flicker = 0; }, etat: st
  });
})();
