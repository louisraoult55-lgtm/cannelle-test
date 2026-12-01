/* Petits jeux sur la carte.
   - La bouteille à la mer : une bouteille échouée sur la plage. On y écrit un message (ou son
     plus grand secret), puis on la jette : elle part au large et disparaît. Le message part dans
     le carnet de Louis (mode créateur) et sur son mail. Il n'y a qu'une seule bouteille, une seule fois.
   - La balle : une balle rouge devant la maison. On clique dessus, puis là où la lancer :
     Cannelle court la chercher, la rapporte, s'assoit et halète. Son humeur remonte.
   Fichier autonome : il ajoute ses dessins et ses clics sans rien changer aux autres fichiers. */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore, L = window.CannelleLife;
  if (!R0?.prototype?.drawPaths || !C || !L) return;
  const IMG_BOTTLE = 'images/objets/bouteille.webp', IMG_BALL = 'images/objets/balle.webp';
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const now = () => Date.now() + (Number(raw('cannelleTimeOffset')) || 0);
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const dog = r => r?.life?.actors?.get?.('cannelle') || null;
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');
  const reduced = () => { try { return !!window.CannelleUI?.reduced?.(); } catch (_) { return false; } };
  const busy = () => !!window.cannelleTutorialRunning;

  /* ---------------- Bouteille ---------------- */
  const BKEY = 'cannelleBouteilleV1';
  const BOTTLE = { x: 1090, y: 784, w: 44 };
  const bstate = () => { try { return JSON.parse(raw(BKEY) || '{}') || {}; } catch (_) { return {}; } };
  // Une seule bouteille, pour toujours : une fois jetée à la mer, elle ne revient plus.
  const bottleHere = () => !(bstate().count > 0);
  let flight = null; // animation de la bouteille jetée
  // Si Kira a posé une déco ou un bâtiment sur la place prévue, la bouteille s'échoue un peu plus loin sur la plage.
  const BOTTLE0 = { x: BOTTLE.x, y: BOTTLE.y }; let bottleChecked = 0;
  function placeBottle(r) {
    const E = window.CannelleEspace; if (!E || performance.now() - bottleChecked < 2000) return;
    bottleChecked = performance.now();
    const s = r.getScene(), k = C.depthScale(s, BOTTLE.y) || 1, w = BOTTLE.w * k, h = w * .6;
    if (!E.libre(r, BOTTLE.x, BOTTLE.y, w, h, 'bouteille')) {
      const p = E.chercher(r, BOTTLE0.x, BOTTLE0.y, w, h, [[0, 0], [-40, 0], [40, 0], [-80, 4], [80, -4], [-120, 6], [120, -6], [-170, 8], [170, -8]], 'bouteille');
      if (p) { BOTTLE.x = p.x; BOTTLE.y = p.y; }
    }
    E.occuper('bouteille', BOTTLE.x, BOTTLE.y, w, h);
  }

  /* ---------------- Balle ---------------- */
  let ball = null;       // { x, y } posée au sol
  let fetch = null;      // partie en cours
  const BALL = 12;       // diamètre au sol (unités de la carte, avant profondeur)
  function ballHome(r) {
    const s = r.getScene(), base = s._freeBase || s, m = base.items.find(i => i.type === 'maison');
    if (!m) return null;
    const d = C.doorPoint(base, m);
    for (const [dx, dy] of [[34, 16], [-34, 16], [0, 30], [44, 0], [-44, 0]]) { const p = [d[0] + dx, d[1] + dy]; if (L.freeClear(base, p, p)) return { x: p[0], y: p[1] }; }
    return { x: d[0], y: d[1] + 20 };
  }

  /* ---------------- Dessin ---------------- */
  const shadow = (g, x, y, rx, a = .28) => { g.save(); g.globalAlpha = a; g.fillStyle = '#1b2a1a'; g.beginPath(); g.ellipse(x, y, rx, rx * .38, 0, 0, Math.PI * 2); g.fill(); g.restore(); };
  function drawBall(r, s, x, y, h, k) {
    const im = r.asset(IMG_BALL), d = BALL * k;
    shadow(r.ctx, x, y, d * .55, Math.max(.08, .3 - h / 300));
    if (im) r.ctx.drawImage(im, x - d / 2, y - d - h, d, d);
  }
  function drawBottle(r, s, x, y, k, rot, alpha, scale = 1) {
    const im = r.asset(IMG_BOTTLE); if (!im) return;
    const w = BOTTLE.w * k * scale, h = w * im.naturalHeight / im.naturalWidth, g = r.ctx;
    g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(rot); g.drawImage(im, -w / 2, -h * .75, w, h); g.restore();
  }
  const paths = R0.prototype.drawPaths;
  R0.prototype.drawPaths = function (s) {
    const out = paths.apply(this, arguments);
    if (!isMap(this)) return out;
    try {
      const n = C.weights(this.hour).night || 0;
      if (n > .01) this.ctx.filter = `brightness(${(1 - .5 * n).toFixed(2)})`;
      if (bottleHere() && !flight) placeBottle(this);
      else window.CannelleEspace?.liberer('bouteille');
      if (bottleHere() && !flight) {
        const k = C.depthScale(s, BOTTLE.y), w = BOTTLE.w * k;
        shadow(this.ctx, BOTTLE.x, BOTTLE.y + 1, w * .45, .2);
        drawBottle(this, s, BOTTLE.x, BOTTLE.y, k, -.08 + Math.sin(this.clock * .8) * .015, 1);
        // petit reflet qui attire l'œil, de temps en temps
        const t = (this.clock % 5) / 5;
        if (t < .25) { const a = Math.sin(t / .25 * Math.PI); const g = this.ctx; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .8; const gr = g.createRadialGradient(BOTTLE.x + 4, BOTTLE.y - 6 * k, 0, BOTTLE.x + 4, BOTTLE.y - 6 * k, 9 * k); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = gr; g.beginPath(); g.arc(BOTTLE.x + 4, BOTTLE.y - 6 * k, 9 * k, 0, Math.PI * 2); g.fill(); g.restore(); }
      }
      if (ball && (!fetch || fetch.phase === 'run' || fetch.phase === 'aim')) drawBall(this, s, ball.x, ball.y, 0, C.depthScale(s, ball.y));
      this.ctx.filter = 'none';
    } catch (_) {}
    return out;
  };
  const objects = R0.prototype.drawWorldObjects;
  R0.prototype.drawWorldObjects = function (s) {
    const out = objects.apply(this, arguments);
    if (!isMap(this)) return out;
    try {
      const g = this.ctx, n = C.weights(this.hour).night || 0;
      if (n > .01) g.filter = `brightness(${(1 - .5 * n).toFixed(2)})`;
      // balle en vol
      if (fetch?.flight) {
        const f = fetch.flight, t = Math.min(1, (performance.now() - f.t0) / f.dur);
        const x = f.a[0] + (f.b[0] - f.a[0]) * t, y = f.a[1] + (f.b[1] - f.a[1]) * t;
        const bounce = t < .72 ? Math.sin(t / .72 * Math.PI) * f.h : t < .9 ? Math.sin((t - .72) / .18 * Math.PI) * f.h * .18 : Math.sin((t - .9) / .1 * Math.PI) * f.h * .05;
        drawBall(this, s, x, y, bounce, C.depthScale(s, y));
      }
      // balle dans la gueule de Cannelle
      const a = dog(this);
      if (fetch && (fetch.phase === 'carry') && a && !a.visit) {
        const k = C.depthScale(s, a.y), size = (s.dog?.size || 60) * k, face = fetch.face || 1;
        const im = this.asset(IMG_BALL), d = BALL * k * .9;
        if (im) g.drawImage(im, a.x + face * size * .27 - d / 2, a.y - size * .33 - d / 2, d, d);
      }
      // bouteille jetée
      if (flight) {
        const t = (performance.now() - flight.t0) / 1000, k0 = C.depthScale(s, BOTTLE.y);
        const S = [BOTTLE.x + 18, BOTTLE.y + 50], E = [BOTTLE.x + 120, Math.min(s.height - 6, BOTTLE.y + 125)];
        if (t < .9) {
          const u = t / .9, x = BOTTLE.x + (S[0] - BOTTLE.x) * u, y = BOTTLE.y + (S[1] - BOTTLE.y) * u - Math.sin(u * Math.PI) * 55;
          shadow(g, BOTTLE.x + (S[0] - BOTTLE.x) * u, BOTTLE.y + (S[1] - BOTTLE.y) * u, BOTTLE.w * k0 * .4, .15);
          drawBottle(this, s, x, y, k0, -.08 + u * Math.PI * 2.2, 1);
        } else {
          const u = Math.min(1, (t - .9) / 7), x = S[0] + (E[0] - S[0]) * u, y = S[1] + (E[1] - S[1]) * u + Math.sin(t * 2.6) * 2;
          const alpha = u < .7 ? 1 : 1 - (u - .7) / .3, scale = 1 - u * .45;
          // éclaboussure à l'arrivée dans l'eau
          const sp = (t - .9) / .9;
          if (sp < 1) { g.save(); g.strokeStyle = 'rgba(255,255,255,' + (1 - sp) * .8 + ')'; g.lineWidth = 1.4; for (const m of [1, .6]) { g.beginPath(); g.ellipse(S[0], S[1], (8 + sp * 26) * m, (3 + sp * 9) * m, 0, 0, Math.PI * 2); g.stroke(); } g.restore(); }
          // petit sillage
          g.save(); g.globalAlpha = alpha * .5; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y + 2, 10 * scale, 3 * scale, 0, 0, Math.PI * 2); g.stroke(); g.restore();
          drawBottle(this, s, x, y, k0, -.08 + Math.sin(t * 1.7) * .14, alpha, scale);
          if (u >= 1) flight = null;
        }
      }
      g.filter = 'none';
    } catch (_) {}
    return out;
  };


  /* Faire sortir Cannelle d'un bâtiment, même la nuit ou sous la pluie (avant, il refusait de
     quitter la maison dans ces cas-là). Il reste ensuite un moment dehors avant de repartir. */
  window.CannelleSortir = function (a) {
    a = a || dog(renderer()); const v = a?.visit; if (!v) return false;
    a.location = { ...(a.location || {}), tag: 'appel' };
    if (v.phase === 'inside') v.duration = Math.min(v.duration || 0, v.time || 0);
    a.__calledOut = performance.now() + 30000;
    return true;
  };
  /* ---------------- Cannelle va chercher la balle ---------------- */
  const lp = L.Life.prototype, choose = lp.choose;
  lp.choose = function (scene, cfg, a, ...rest) {
    if (a?.id === 'cannelle' && a.__fetchTo) {
      const to = a.__fetchTo; delete a.__fetchTo;
      const base = scene._freeBase || scene, route = L.freePath(base, [a.x, a.y], to, true);
      if (route && route.length) {
        const nodes = [{ id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: a.pose || 'idle', pause: 0 }, ...route.map(([x, y], i) => ({ id: a.id + '-balle-' + i, x, y, name: 'La balle', tag: 'walk', pose: 'idle', pause: 0 }))];
        a.node = nodes[0].id; a.freeNodes = nodes; scene.dog.nodes = nodes; a.freeGoal = nodes.at(-1); a.urgentFree = true;
        return { node: nodes.at(-1), route: nodes.slice(1).map(n => n.id), pose: 'idle', reason: 'Court chercher la balle' };
      }
      if (fetch) fetch.noRoute = true;
    }
    if (a?.id === 'cannelle' && fetch && (fetch.phase === 'run' || fetch.phase === 'carry')) return null; // il ne pense qu'à la balle
    if (a?.id === 'cannelle' && a.__calledOut && !a.visit) { if (performance.now() < a.__calledOut) { a.wait = 2; return null; } delete a.__calledOut; }
    // Pause pipi au moment où il choisit sa prochaine balade (toutes les 30 à 50 s, parfois plus calme).
    if (a?.id === 'cannelle' && !window.CannelleBalle?.busy?.() && !a.visit && !a.attention && !a.specialMeal && !a.carry && !a.routineBrain?.active && cfg?.freedom?.enabled) {
      try {
        const bt = a.behaviorTime || 0; a.__nextPee ??= bt + 30 + Math.random() * 20;
        const wet = (rest[1]?.rain || 0) > .12 || (rest[1]?.storm || 0) > .05;
        if (bt >= a.__nextPee && !wet && !L.isNight?.(rest[0] ?? 12, cfg) && ['idle', 'walk', 'sniff'].includes(a.state) && !document.querySelector('.cg-gift')) {
          a.__nextPee = bt + (Math.random() < .25 ? 120 + Math.random() * 120 : 30 + Math.random() * 20);
          const Care = window.CannelleCare, choice = { key: 'pee', probability: 1 };
          if ([0, 1, 2, 3, 4, 5, 6, 7].some(r => Care?.has?.(cfg, 'pee', r))) { Care.recordRoutine?.(cfg, a, choice, a.row); Care.startRoutine(this, cfg, a, choice); a.wait = 5; return null; }
        }
      } catch (_) {}
    }
    return choose.call(this, scene, cfg, a, ...rest);
  };
  function sendTo(a, p) {
    if (a.attention && !a.attention.session) a.attention.remaining = 0;
    a.__fetchTo = p; a.route = []; a.goal = null; a.stage = 'rest'; a.wait = 0;
  }
  function canPlay(a) { return a && !a.visit && !a.carry && !a.specialMeal && !a.attention?.session && !a.pavilionRest && !document.querySelector('.cg-gift'); }


  /* ---------------- La pause pipi ----------------
     La planche « pee » existait, mais Cannelle ne la faisait presque jamais (il fallait qu'il
     tombe sur un « coin tranquille »). Maintenant, toutes les 30 à 50 s de promenade (avec parfois
     un moment plus calme de 2 à 4 min), en arrivant quelque part dehors, il lève la patte — jamais sous la pluie, ni la nuit, ni dans un bâtiment. */
  const arrive = lp.arrive;
  lp.arrive = function (a, cfg, node, weather, ...rest) {
    const out = arrive.call(this, a, cfg, node, weather, ...rest);
    try {
      if (a?.id !== 'cannelle' || !cfg?.freedom?.enabled || fetch || window.CannelleBalle?.busy?.()) return out;
      const Care = window.CannelleCare, bt = a.behaviorTime || 0;
      a.__nextPee ??= bt + 30 + Math.random() * 20;
      const wet = (weather?.rain || 0) > .12 || (weather?.storm || 0) > .05, night = L.isNight?.(a.worldHour ?? 12, cfg);
      if (bt < a.__nextPee || wet || night || a.visit || a.attention || a.specialMeal || a.routineBrain?.active || node?.interior || node?.tag === 'food' || ![0, 1, 2, 3, 4, 5, 6, 7].some(r => Care?.has?.(cfg, 'pee', r))) return out;
      // Souvent (toutes les 30 à 50 s), avec de temps en temps un moment plus calme (2 à 4 min).
      a.__nextPee = bt + (Math.random() < .25 ? 120 + Math.random() * 120 : 30 + Math.random() * 20);
      const choice = { key: 'pee', probability: 1 };
      Care.recordRoutine?.(cfg, a, choice, a.row); Care.startRoutine(this, cfg, a, choice);
    } catch (_) {}
    return out;
  };
  function peeNow() {
    const r = renderer(), a = dog(r); if (!r || !a) return false;
    if (a.visit || a.attention || a.carry || a.specialMeal) return false;
    const cfg = r.life.profiles(r.getScene()).find(c => c.id === 'cannelle'), Care = window.CannelleCare;
    if (!cfg || !Care?.startRoutine) return false;
    a.route = []; a.goal = null; a.stage = 'rest'; a.state = a.pose = 'idle'; a.speed = 0; a.wait = 6;
    const choice = { key: 'pee', probability: 1 }; Care.recordRoutine?.(cfg, a, choice, a.row); Care.startRoutine(r.life, cfg, a, choice);
    return true;
  }
  /* ---------------- Interface : bulle d'aide ---------------- */
  const css = document.createElement('style');
  css.textContent = `
.jc-hint{position:absolute;left:50%;top:18px;transform:translateX(-50%);z-index:30;display:flex;align-items:center;gap:10px;padding:10px 16px;border-radius:999px;background:rgba(30,22,14,.86);color:#fff7e6;font:700 14px Nunito,system-ui;box-shadow:0 10px 26px rgba(0,0,0,.3);pointer-events:none;animation:jcIn .25s ease-out both}
.jc-hint img{width:22px;height:22px;object-fit:contain}
.jc-hint.warn{background:rgba(150,52,32,.9)}
@keyframes jcIn{from{opacity:0;transform:translate(-50%,-6px)}to{opacity:1;transform:translateX(-50%)}}
dialog.jc-bottle{position:fixed;inset:0;margin:auto;height:fit-content;width:min(560px,calc(100vw - 40px));padding:0;border:0;border-radius:26px;background:transparent;overflow:visible}
dialog.jc-bottle::backdrop{background:rgba(14,30,40,.55);backdrop-filter:blur(3px)}
dialog.jc-bottle[open]{animation:jcPop .3s cubic-bezier(.2,.8,.3,1) both}
@keyframes jcPop{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
.jc-paper{position:relative;padding:30px 32px 24px;border-radius:24px;background:linear-gradient(180deg,#fbf3df,#f3e5c3);color:#4a3520;box-shadow:0 30px 80px rgba(0,0,0,.45),inset 0 0 60px rgba(160,120,60,.18);font-family:Nunito,system-ui,sans-serif}
.jc-paper>img{position:absolute;right:-24px;top:-46px;width:150px;transform:rotate(-14deg);filter:drop-shadow(0 10px 14px rgba(0,0,0,.35))}
.jc-paper small{display:block;font:800 11px Nunito;letter-spacing:.18em;text-transform:uppercase;color:#a67b3c}
.jc-paper h2{margin:6px 0 8px!important;font:700 28px/1.15 'Playfair Display',Georgia,serif!important;color:#3e2a16!important;max-width:78%}
.jc-paper p{margin:0 0 14px;font-size:14.5px;line-height:1.55;color:#6a5236}
.jc-paper textarea{width:100%;min-height:150px;box-sizing:border-box;padding:16px 18px;border:1px solid #dfc89c;border-radius:16px;background:repeating-linear-gradient(transparent 0 29px,rgba(166,123,60,.18) 29px 30px),#fffaf0;color:#3e2a16;font:600 17px/30px 'Caveat','Segoe Print','Comic Sans MS',cursive;resize:vertical;outline:none}
.jc-paper textarea:focus{border-color:#c99a4d;box-shadow:0 0 0 3px rgba(201,154,77,.2)}
.jc-paper .jc-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px}
.jc-paper .jc-foot em{font-style:normal;font-size:12px;color:#977a52}
.jc-paper .jc-acts{display:flex;gap:8px}
.jc-paper button{min-height:42px;padding:9px 18px;border-radius:999px;border:1px solid #dcc69a;background:#fffaf0;color:#5a3e22;font:800 14px Nunito,system-ui;cursor:pointer}
.jc-paper button.jc-go{border:0;background:linear-gradient(180deg,#3f7fa6,#2f6587);color:#fff;box-shadow:0 8px 18px rgba(40,90,130,.35)}
.jc-paper button.jc-go:disabled{opacity:.5;cursor:default}
.jc-paper .jc-done{text-align:center;padding:10px 0 4px}
@media (prefers-reduced-motion: reduce){dialog.jc-bottle[open],.jc-hint{animation:none}}`;
  document.head.append(css);
  let hintEl = null, hintTimer = null;
  function hint(r, text, warn, ms) {
    const host = r.canvas.parentElement; if (!host) return;
    if (!hintEl || !hintEl.isConnected) { hintEl = document.createElement('div'); host.append(hintEl); }
    hintEl.className = 'jc-hint' + (warn ? ' warn' : ''); hintEl.innerHTML = `<img src="${IMG_BALL}" alt="">${text}`;
    clearTimeout(hintTimer); if (ms) hintTimer = setTimeout(clearHint, ms);
  }
  function clearHint() { clearTimeout(hintTimer); hintEl?.remove(); hintEl = null; }

  /* ---------------- La bouteille : fenêtre ---------------- */
  function openBottle() {
    const d = document.createElement('dialog'); d.className = 'jc-bottle'; d.setAttribute('aria-label', 'Bouteille à la mer');
    d.innerHTML = `<div class="jc-paper"><img src="${IMG_BOTTLE}" alt=""><small>Sur la plage</small><h2>Une bouteille échouée…</h2>
      <p>Écris ce que tu veux : un message, un rêve, ou ton plus grand secret. Quand tu la jetteras, elle partira au large… et qui sait sur quelle plage elle finira par s’échouer. Il n’y a qu’une seule bouteille sur cette plage.</p>
      <textarea maxlength="1200" placeholder="Cher océan…" aria-label="Ton message"></textarea>
      <div class="jc-foot"><em>Qui sait qui la trouvera ?</em><div class="jc-acts"><button type="button" data-x>Laisser sur la plage</button><button type="button" class="jc-go" data-go disabled>Jeter à la mer</button></div></div></div>`;
    document.body.append(d);
    const ta = d.querySelector('textarea'), go = d.querySelector('[data-go]');
    ta.oninput = () => { go.disabled = !ta.value.trim(); };
    d.querySelector('[data-x]').onclick = () => d.close();
    go.onclick = () => {
      try { window.cannelleNotifyLouis?.('Bouteille à la mer', ta.value.trim()); } catch (_) {}
      ta.value = '';
      const st = bstate(); put(BKEY, JSON.stringify({ day: dayKey(now()), count: (st.count || 0) + 1 }));
      d.close();
      flight = { t0: performance.now() + 250 };
      if (reduced()) flight = null;
    };
    d.addEventListener('close', () => d.remove());
    d.showModal(); ta.focus();
  }

  /* ---------------- La bouteille : annonce (une seule fois, le lendemain de la 1re visite) ---------------- */
  const ANN = 'cannelleBouteilleAnnonce';
  // Début (minuit, heure locale) du jour de la première visite : la date est enregistrée « AAAA-MM-JJ ».
  const firstVisit = () => { const v = raw('cannelleSiteFirstVisitDate') || ''; const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]).getTime(); const t = Date.parse(v) || Number(v); if (!t) return now(); const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const onMapPage = () => document.getElementById('accueil')?.classList.contains('active');
  function announceBottle(force) {
    if (!force && raw(ANN) === '1') return;
    put(ANN, '1');
    if (!document.getElementById('jc-ann-css')) {
      const css = document.createElement('style'); css.id = 'jc-ann-css';
      css.textContent = `.jc-ann{position:fixed;left:26px;bottom:22px;z-index:2147470000;display:flex;align-items:flex-end;gap:6px;max-width:min(620px,calc(100vw - 52px));font-family:Nunito,system-ui,sans-serif;animation:jcAnnIn .45s cubic-bezier(.2,.9,.3,1.15) both}
.jc-ann>img{width:150px;height:150px;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.35))}
.jc-ann .b{position:relative;margin-bottom:50px;background:#fffaf1;color:#3b2a1d;border:2px solid #7fb6c9;border-radius:20px;padding:16px 20px 14px;box-shadow:0 18px 44px rgba(20,40,60,.35)}
.jc-ann .b b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#2f7f9c;margin-bottom:4px}
.jc-ann .b p{margin:0 0 12px;font-size:15.5px;line-height:1.5}
.jc-ann .acts{display:flex;justify-content:flex-end}.jc-ann button{border:0;border-radius:999px;padding:9px 18px;font:800 14px Nunito,system-ui,sans-serif;background:#2f7f9c;color:#fff;cursor:pointer}
@keyframes jcAnnIn{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}`;
      document.head.append(css);
    }
    const box = document.createElement('div'); box.className = 'jc-ann'; box.setAttribute('role', 'dialog'); box.dataset.cannelleDialog = '';
    box.innerHTML = `<img src="images/quiz/chibi-professeur.webp" alt="Cannelle"><div class="b"><b>Cannelle</b><p>Psst… Une bouteille s’est échouée sur la plage, en bas de la carte. Il paraît qu’on peut y glisser un message, un rêve ou même un secret, avant de la rendre à la mer. Mais attention : il n’y en a qu’une, alors choisis bien ce que tu y mets.</p><div class="acts"><button type="button">J’irai voir</button></div></div>`;
    box.querySelector('button').onclick = () => box.remove();
    document.body.append(box); box.querySelector('button').focus({ preventScroll: true });
  }
  setInterval(() => {
    if (window.cannelleTutorialRunning || raw('cannelleTutorielV1') !== 'done' || !onMapPage() || raw(ANN) === '1' || !bottleHere() || now() < firstVisit() + 86400000) return;
    window.CannelleUI?.enqueue?.({ key: 'bouteille-annonce', priority: 25, duration: 6000, valid: () => onMapPage() && raw(ANN) !== '1' && bottleHere(), show: () => announceBottle(false) });
  }, 17000);

  /* ---------------- La balle : déroulé ---------------- */
  function startAim(r) {
    const a = dog(r);
    if (!canPlay(a)) { hint(r, a?.visit ? 'Cannelle est à l’intérieur. Appelle-le d’abord !' : 'Cannelle est occupé pour le moment.', true, 2600); return; }
    fetch = { phase: 'aim' };
    hint(r, 'Clique là où tu veux lancer la balle · Échap pour annuler');
  }
  function throwTo(r, p) {
    const s = r.getScene(), base = s._freeBase || s, a = dog(r);
    if (!canPlay(a)) { fetch = null; clearHint(); hint(r, 'Cannelle est occupé pour le moment.', true, 2400); return; }
    const far = Math.hypot(p[0] - ball.x, p[1] - ball.y);
    if (far < 30) return;
    if (far > 460 || !L.freeClear(base, p, p) || !L.freePath(base, [a.x, a.y], p, true)) { hint(r, 'Cannelle ne peut pas aller là. Vise un endroit dégagé.', true); return; }
    clearHint();
    const from = { x: ball.x, y: ball.y };
    fetch = { phase: 'run', from, to: { x: p[0], y: p[1] }, t0: performance.now(), face: 1, lx: a.x };
    fetch.flight = { a: [from.x, from.y], b: p, h: Math.min(120, 40 + far * .25), t0: performance.now(), dur: 700 + far * 1.3 };
    ball = { x: p[0], y: p[1] };
    // Il démarre au moment où la balle quitte ta main.
    sendTo(a, p);
  }
  function cancelFetch(dropAt) { if (dropAt) ball = { x: dropAt[0], y: dropAt[1] }; fetch = null; clearHint(); }

  function tick() {
    const r = renderer();
    if (r && isMap(r)) {
      const a = dog(r), t = performance.now();
      if (fetch && fetch.phase !== 'aim' && a) {
        if (Math.abs(a.x - fetch.lx) > .2) fetch.face = a.x > fetch.lx ? 1 : -1; fetch.lx = a.x;
        if (fetch.flight && t - fetch.flight.t0 > fetch.flight.dur) fetch.flight = null;
        if (a.visit || a.carry || a.specialMeal || t - fetch.t0 > 60000 || fetch.noRoute) cancelFetch(fetch.phase === 'carry' ? [a.x, a.y + 6] : null);
        else if (fetch.phase === 'run' && !fetch.flight && Math.hypot(a.x - ball.x, a.y - ball.y) < 14) {
          fetch.phase = 'carry'; fetch.t0 = t;
          sendTo(a, [fetch.from.x, fetch.from.y]);
        } else if (fetch.phase === 'run' && !fetch.flight && a.stage === 'rest' && !a.__fetchTo && !a.route?.length && Math.hypot(a.x - ball.x, a.y - ball.y) >= 14) {
          sendTo(a, [ball.x, ball.y]); // il s'était arrêté en route : il repart
        } else if (fetch.phase === 'carry' && Math.hypot(a.x - fetch.from.x, a.y - fetch.from.y) < 14 && a.stage !== 'travel') {
          // Il rapporte la balle, la pose devant lui, s'assoit face à toi et halète.
          const k = C.depthScale(r.getScene(), a.y);
          ball = { x: a.x + (fetch.face || 1) * 6 * k, y: a.y + 7 * k };
          a.urgentFree = false;
          const Care = window.CannelleCare;
          if (Care?.attend) { Care.attend(a, 4.5); if (a.attention) { a.attention.idleState = 'pantSit'; if (!window.CannelleCare?.sitDown?.(a, 0) && !['sit', 'sitDown', 'pantSit'].includes(a.state)) { a.attention.actionRemaining = .66; a.row = 0; a.state = 'sitDown'; a.elapsed = 0; } a.activity = 'Te rapporte la balle'; } }
          a.joy = Math.min(100, (a.joy || 0) + 6); a.energy = Math.max(0, (a.energy || 0) - 3);
          try { r.life.careStore?.put(a); } catch (_) {}
          fetch = null;
        } else if (fetch.phase === 'carry' && a.stage === 'rest' && !a.__fetchTo && !a.route?.length && Math.hypot(a.x - fetch.from.x, a.y - fetch.from.y) >= 14) {
          sendTo(a, [fetch.from.x, fetch.from.y]);
        }
      }
      // Pause pipi : aussi pendant qu'il se repose dehors, pas seulement en arrivant quelque part.
      if (a && !fetch && !window.CannelleBalle?.busy?.() && t - (tick.peeCheck || 0) > 1000) {
        tick.peeCheck = t;
        try {
          const s = r.getScene(), cfg = r.life.profiles(s).find(c => c.id === 'cannelle'), bt = a.behaviorTime || 0, w = r.weather || {};
          a.__nextPee ??= bt + 30 + Math.random() * 20;
          const calm = a.stage === 'rest' && ['idle', 'sniff'].includes(a.state) && !a.routineBrain?.active && (a.wait || 0) > .8;
          // En pleine balade (pas en courant, pas vers un repas ni un bâtiment demandé) : il s'arrête pour lever la patte.
          const strolling = a.stage === 'travel' && ['walk', 'sniffWalk'].includes(a.state) && !a.urgentFree && !a.routineBrain?.active && a.freeGoal?.tag !== 'food' && !a.freeGoal?.interior && !a.goal?.node?.interior && (a.route?.length || 0) > 0;
          if (strolling && cfg && bt >= a.__nextPee && !a.visit && !a.attention && (w.rain || 0) < .12 && !L.isNight?.(r.hour ?? 12, cfg) && !document.querySelector('.cg-gift')) {
            a.route = []; a.goal = null; a.stage = 'rest'; a.state = a.pose = 'idle'; a.speed = 0; a.wait = 6;
          }
          if (cfg && (calm || (a.stage === 'rest' && a.state === 'idle' && a.wait === 6)) && bt >= a.__nextPee && !a.visit && !a.attention && !a.specialMeal && !a.carry && !a.pavilionRest && (w.rain || 0) < .12 && !L.isNight?.(r.hour ?? 12, cfg) && !document.querySelector('.cg-gift')) {
            a.__nextPee = bt + (Math.random() < .25 ? 120 + Math.random() * 120 : 30 + Math.random() * 20);
            const Care = window.CannelleCare, choice = { key: 'pee', probability: 1 };
            Care.recordRoutine?.(cfg, a, choice, a.row); Care.startRoutine(r.life, cfg, a, choice); a.wait = Math.max(a.wait || 0, 6);
          }
        } catch (_) {}
      }
      if (fetch?.phase === 'aim' && (!canPlay(a) || !document.getElementById('accueil')?.classList.contains('active'))) cancelFetch();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /* ---------------- Clics sur la carte ---------------- */
  let bound = null, down = null;
  function hitBall(r, p) { if (true || !ball || (fetch && fetch.phase !== 'aim')) return false; const k = C.depthScale(r.getScene(), ball.y); return Math.hypot(p[0] - ball.x, p[1] - (ball.y - BALL * k / 2)) < Math.max(BALL * k, 14 / r.camera.zoom); }
  function hitBottle(r, p) { if (!bottleHere() || flight) return false; const k = C.depthScale(r.getScene(), BOTTLE.y); return Math.abs(p[0] - BOTTLE.x) < BOTTLE.w * k * .6 && p[1] > BOTTLE.y - 18 * k && p[1] < BOTTLE.y + 6 * k; }
  function bind() {
    const r = renderer(); if (!r || !isMap(r) || bound === r.canvas) return;
    bound = r.canvas;
    const cv = r.canvas;
    cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, id: e.pointerId }; }, true);
    cv.addEventListener('pointerup', e => {
      const R = renderer(); if (!R || busy() || !down || down.id !== e.pointerId) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6; down = null; if (moved || e.button !== 0) return;
      const p = R.point(e);
      if (fetch?.phase === 'aim') { e.cannelleCarryHandled = true; if (hitBall(R, p)) { cancelFetch(); return; } throwTo(R, p); return; }
      if (hitBall(R, p)) { e.cannelleCarryHandled = true; startAim(R); return; }
      if (hitBottle(R, p)) { e.cannelleCarryHandled = true; openBottle(); }
    }, true);
    cv.addEventListener('pointermove', e => {
      const R = renderer(); if (!R || busy()) return;
      const p = R.point(e), over = fetch?.phase === 'aim' || hitBall(R, p) || hitBottle(R, p);
      if (over) { cv.dataset.jcHover = '1'; cv.style.cursor = fetch?.phase === 'aim' ? 'crosshair' : 'pointer'; }
      else if (cv.dataset.jcHover) { delete cv.dataset.jcHover; cv.style.cursor = ''; }
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && fetch?.phase === 'aim') cancelFetch(); });
  }
  setInterval(bind, 1000);

  /* ---------------- Pour le mode Créateur ---------------- */
  window.CannelleJeuxCarte = {
    pipi: () => peeNow(),
    bouteille() { put(BKEY, JSON.stringify({ count: 0 })); flight = null; },
    ouvrirBouteille() { openBottle(); },
    annonceBouteille() { announceBottle(true); },
    balle() { window.CannelleBalle?.ramener?.(); },
    lancer(x, y) { const r = renderer(); if (r) { if (!fetch) startAim(r); if (fetch) throwTo(r, [x, y]); } },
    get etat() { return { ball, fetch: fetch && { phase: fetch.phase }, bouteille: bottleHere(), vol: !!flight }; }
  };
})();
