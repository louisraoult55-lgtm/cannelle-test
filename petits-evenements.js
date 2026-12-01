/* Petits événements de la carte (fichier autonome, styles injectés ici).
   1. Le tour de grande roue : un soir, Cannelle file s'asseoir devant la grande roue et la
      regarde tourner. Le chibi propose de lui offrir un ticket (25 Nuggets). Pendant le tour,
      on voit sa tête dans une nacelle, qui fait le tour complet de la roue.
   2. Les trois cadeaux : en journée, Cannelle s'assoit avec trois cadeaux identiques devant
      lui, les mélange, et Kira en choisit un. Un seul contient des Nuggets.
   Jours fixes : la grande roue une seule fois (jour 8), les trois cadeaux aux jours 5, 16, 27 et 38
   (après la première visite, décalés par les absences) ; jamais deux événements le même jour.
   Mode créateur : window.CannelleEvenements.roue(), .cadeaux(), .reset(). */
(function () {
  'use strict';
  const C = window.CannelleLandCore, R0 = window.CannelleLandRenderer, L = window.CannelleLife;
  if (!C || !R0 || !L) return;
  const KEY = 'cannellePetitsEvenementsV1', DAY = 86400000, TICKET = 25, GAIN = 120;
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const now = () => Date.now() + (Number(raw('cannelleTimeOffset')) || 0);
  const st = () => { try { return JSON.parse(raw(KEY) || '{}') || {}; } catch (_) { return {}; } };
  const save = o => put(KEY, JSON.stringify({ ...st(), ...o }));
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const dog = R => R?.life?.actors?.get?.('cannelle') || null;
  const Care = () => window.CannelleCare;
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const firstDay = () => { const v = raw('cannelleSiteFirstVisitDate') || ''; const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() + ((Number((()=>{try{return localStorage.getItem('cannelleJoursAbsents')}catch(_){return 0}})())||0)*864e5) : now(); }; // + les jours d'absence (absence.js)
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }; // même format que les autres événements de la carte
  // Calendrier fixe (jours après la première visite, décalés par les absences) : voir le calendrier commun des événements.
  const JOURS = { roue: [8], cadeaux: [5, 16, 27, 38] }; // la grande roue : une seule fois ; les trois cadeaux : 4 fois
  const jourIdx = () => Math.floor((now() - firstDay()) / DAY);
  const later = (min, max) => now() + (min + Math.random() * (max - min)) * DAY;
  const hourOf = R => { const h = Number(R?.hour); return Number.isFinite(h) ? h : new Date(now()).getHours(); };

  let active = null; // { type:'roue'|'cadeaux', ... }

  /* ---------- Styles ---------- */
  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement('style');
    s.textContent = `.pe-chibi{position:fixed;left:26px;bottom:22px;z-index:2147470000;display:flex;align-items:flex-end;gap:6px;max-width:min(660px,calc(100vw - 52px));font-family:Nunito,system-ui,sans-serif;animation:peIn .45s cubic-bezier(.2,.9,.3,1.15) both}
.pe-chibi>img{width:150px;height:150px;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}
.pe-chibi .b{margin-bottom:50px;background:#fffaf1;color:#3a2a1e;border:2px solid #e8c06a;border-radius:20px;padding:16px 20px 14px;box-shadow:0 18px 44px rgba(0,0,0,.4)}
.pe-chibi .b b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#c97b3d;margin-bottom:4px}
.pe-chibi .b p{margin:0;font-size:15.5px;line-height:1.5;font-weight:600}
.pe-chibi .acts{display:flex;justify-content:flex-end;gap:8px;margin-top:12px;flex-wrap:wrap}
.pe-chibi button{border:0;border-radius:999px;padding:10px 18px;font:800 14px Nunito,system-ui,sans-serif;cursor:pointer;background:#efe3d2;color:#5a4130}
.pe-chibi button.main{background:linear-gradient(135deg,#e39a4f,#c46f2c);color:#fff}
.pe-chibi button:disabled{opacity:.55;cursor:default}
@keyframes peIn{from{transform:translateY(30px);opacity:0}}
.pe-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2}
.pe-layer button.cg-gift.pe-off{cursor:default}
.pe-layer button.cg-gift.pe-off img{animation:none}
.pe-layer .cg-gift.pe-vide img{animation:peVide .5s ease-out forwards}
@keyframes peVide{40%{transform:scale(1.15,.85)}100%{transform:scale(.9);opacity:.35;filter:grayscale(1)}}
@media (max-height:720px){.pe-chibi>img{width:120px;height:120px}.pe-chibi .b{margin-bottom:38px}}`;
    document.head.append(s);
  }
  function chibi(text, buttons) {
    css(); closeChibi();
    const box = document.createElement('div'); box.className = 'pe-chibi';
    // Une simple bulle d'info (sans bouton) ne bloque pas la carte : il faut pouvoir cliquer les cadeaux.
    if (buttons?.length) { box.setAttribute('role', 'dialog'); box.dataset.cannelleDialog = ''; } else box.setAttribute('role', 'status');
    box.innerHTML = `<img src="images/quiz/chibi-professeur.webp" alt="Cannelle"><div class="b"><b>Cannelle</b><p></p><div class="acts"></div></div>`;
    box.querySelector('p').textContent = text;
    for (const btn of buttons || []) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = btn.label; if (btn.main) b.className = 'main'; if (btn.disabled) b.disabled = true;
      b.onclick = () => { box.remove(); btn.onClick?.(); };
      box.querySelector('.acts').append(b);
    }
    document.body.append(box);
    (box.querySelector('button.main:not(:disabled)') || box.querySelector('button'))?.focus({ preventScroll: true });
    return box;
  }
  function closeChibi() { document.querySelector('.pe-chibi')?.remove(); }

  /* ---------- Déplacer et retenir Cannelle ---------- */
  function free(a, keepSeat) {
    if (!a) return;
    if (a.attention && !a.attention.session) Care()?.release?.(a);
    // déjà assis par une routine : on le laisse assis (sinon il se relève puis se rassoit aussitôt)
    const rk = a.routineBrain?.active?.key;
    if (keepSeat && ['sit', 'pantSit', 'scratchSit', 'yawn'].includes(rk)) { Care()?.sitDown?.(a); return; }
    if (a.routineBrain) a.routineBrain.active = null;
    delete a.bridge; delete a.validatedBlend; delete a.__ballTo;
  }
  // Comme pour la balle : la vie de Cannelle demande son prochain trajet à choose(), on lui donne le nôtre.
  const lp = L.Life.prototype, choose = lp.choose;
  lp.choose = function (scene, cfg, a, ...rest) {
    if (a?.id === 'cannelle' && a.__evtTo) {
      const to = a.__evtTo; delete a.__evtTo;
      const base = scene._freeBase || scene, route = L.freePath(base, [a.x, a.y], to, true);
      if (route && route.length) {
        while (route.length > 1 && Math.hypot(route[0][0] - a.x, route[0][1] - a.y) < 14) route.shift();
        const nodes = [{ id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: a.pose || 'idle', pause: 0 }, ...route.map(([x, y], i) => ({ id: a.id + '-evt-' + i, x, y, name: 'La grande roue', tag: 'walk', pose: 'idle', pause: 0 }))];
        a.node = nodes[0].id; a.freeNodes = nodes; scene.dog.nodes = nodes; a.freeGoal = nodes.at(-1);
        return { node: nodes.at(-1), route: nodes.slice(1).map(n => n.id), pose: 'idle', reason: 'Va voir la grande roue' };
      }
    }
    return choose.call(this, scene, cfg, a, ...rest);
  };
  // Point libre le plus proche de l'entrée (l'entrée elle-même touche la roue).
  function freeNear(R, p) {
    const s = R.getScene(), base = s._freeBase || s;
    for (let r = 0; r <= 60; r += 5) for (let k = 0; k < 16; k++) { const t = k / 16 * Math.PI * 2, q = [p[0] + Math.cos(t) * r, p[1] + Math.abs(Math.sin(t)) * r]; if (L.freeClear(base, q, q)) return q; }
    return p;
  }
  function goTo(R, a, p) {
    if (!a) return false;
    free(a); delete a.restMotion;
    a.__evtTo = p; a.route = []; a.goal = null; a.stage = 'rest'; a.state = a.pose = 'idle'; a.wait = 0;
    return true;
  }
  // Assis face à nous, langue tirée, tant que l'événement dure.
  function hold(a, text) {
    if (!a || !Care()?.attend) return;
    const first = !a.attention;
    if (first) Care().attend(a, 1e7);
    if (a.attention && !a.attention.session) {
      a.attention.remaining = 1e7; a.attention.idleState = 'pantSit'; a.activity = text;
      if (first) Care().sitDown ? Care().sitDown(a, 0) : (a.row = 0, a.state = 'sitDown', a.elapsed = 0, a.attention.actionRemaining = .66);
      else if (a.attention.actionRemaining <= 0 && a.state === 'sit') a.state = 'pantSit';
    }
  }
  function letGo(a) { if (a?.attention && !a.attention.session) a.attention.remaining = 0; }

  /* ---------- Quand peut-on lancer un événement ? ---------- */
  function quiet() {
    if (window.cannelleTutorialRunning || raw('cannelleTutorielV1') !== 'done' || document.hidden || !onMap()) return true;
    try { if (window.CannelleUI?.blockingOverlay?.()) return true; } catch (_) {}
    if (document.querySelector('.cg-gift,.pn-chibi,.pn-ov,.dn-ov,.cg-chibi,.jc-ann,.pe-chibi,dialog[open]')) return true;
    if (window.CannellePanne?.active?.()) return true;
    return false;
  }
  function dogFree(a) { return a && !a.visit && !a.carry && !a.attention && !a.specialMeal && a.stage !== 'up'; }
  function due(type) {
    const s = st(), e = s[type] || {}, n = e.n || 0, prevu = JOURS[type][n], suivant = JOURS[type][n + 1], j = jourIdx();
    if (s.lastDay === dayKey(now())) return false; // un seul petit événement par jour
    if (prevu == null || j < prevu) return false;
    // pas pu avoir lieu avant la date du suivant (jamais là le soir, toujours occupé…) : on passe au suivant
    if (suivant != null && j >= suivant) { save({ [type]: { ...e, n: n + 1 } }); return false; }
    return now() >= (e.next || 0);
  }
  function done(type, extra) { const s = st(), e = s[type] || {}; save({ [type]: { ...e, n: (e.n || 0) + 1, next: 0, last: now(), ...extra }, lastDay: dayKey(now()) }); }
  function postpone(type, days) { const s = st(); save({ [type]: { ...(s[type] || {}), next: now() + days * DAY } }); }

  /* ================= 1. Le tour de grande roue ================= */
  const wheelItem = R => (R.getScene?.()?.items || []).find(i => i.type === 'roue');
  function headSprite(R) {
    const s = R.getScene?.(), src = s?.dog?.sheets?.sit; if (!src) return null;
    const im = R.asset?.(src); if (!im) return null;
    return im;
  }
  let photoRoue = null; // une photo souvenir du tour de roue se redessine
  function rideDraw(Rr, px, py, w, scale, night, angle) {
    const ride = photoRoue || (active?.type === 'roue' ? active : null); if (!ride) return;
    const g = Rr.ctx, x0 = px - w.cabinW * w.pivotX * scale, y0 = py - w.cabinH * w.pivotY * scale, cw = w.cabinW * scale, ch = w.cabinH * scale;
    const im = headSprite(Rr), f = Rr.getScene?.()?.dog?.frame || 256;
    g.save();
    // fenêtre centrale de la nacelle
    g.beginPath(); g.rect(x0 + cw * .3, y0 + ch * .44, cw * .4, ch * .275); g.clip();
    if (im) {
      // la tête (oreilles comprises) de la pose assise de face, qui se balance doucement
      const sway = reduced() ? 0 : Math.sin(performance.now() / 650) * .05, hw = cw * .44, hh = hw * 90 / 102;
      g.translate(x0 + cw * .5, y0 + ch * .72); g.rotate(sway);
      if (night > .01) g.filter = 'sepia(.25) saturate(1.1)'; // la nacelle est éclairée de l'intérieur
      g.drawImage(im, 80, 66, 102, 90, -hw / 2, -hh * .98, hw, hh);
    }
    g.restore();
    // un léger reflet de vitre par-dessus
    g.save(); g.globalAlpha = .18; g.fillStyle = '#dff1ff'; g.fillRect(x0 + cw * .3, y0 + ch * .44, cw * .4, ch * .275); g.restore();
    // petits cœurs qui s'envolent de sa nacelle
    if (!reduced()) {
      const t = performance.now() / 1000;
      g.save(); g.fillStyle = '#ff6f8e'; g.font = `${Math.max(5, cw * .32)}px system-ui`; g.textAlign = 'center';
      for (let k = 0; k < 2; k++) { const u = ((t * .5 + k * .5) % 1); g.globalAlpha = (1 - u) * .9; g.fillText('♥', x0 + cw * (.3 + .4 * k) + Math.sin((t + k) * 3) * cw * .08, y0 - u * ch * .9); }
      g.restore();
    }
  }
  // Cannelle est dans la nacelle : il disparaît du sol pendant le tour.
  const drawDog = R0.prototype.drawDog;
  R0.prototype.drawDog = function (scene, actor, ...rest) {
    const a = actor || this.dog;
    if (a?.id === 'cannelle' && a.__ride) return;
    return drawDog.call(this, scene, actor, ...rest);
  };
  function roue(force) {
    const R = renderer(), a = dog(R), item = R && wheelItem(R); if (!R || !a || !item) return false;
    if (active) return false;
    const s = R.getScene(), door = freeNear(R, C.doorPoint(s, item));
    if (!goTo(R, a, door)) return false;
    active = { type: 'roue', phase: 'goto', since: performance.now(), force: !!force, door };
    return true;
  }
  function roueAsk() {
    const R = renderer(), a = dog(R); if (!a) return cancel();
    active.phase = 'ask'; hold(a, 'Regarde la grande roue tourner');
    const money = Math.floor(window.cannelleGetNuggets?.() || 0), ok = money >= TICKET;
    chibi(`Regarde ! Cannelle s’est assis devant la grande roue et la regarde tourner avec de grands yeux… Il rêve d’y faire un tour. Le ticket coûte ${TICKET} Nuggets. On lui offre ?`, [
      { label: 'Pas ce soir', onClick: () => { done('roue', { refuse: true }); end(); } },
      ok ? { label: `Lui offrir un tour (${TICKET} Nuggets)`, main: true, onClick: roueGo } : { label: `Il te manque ${TICKET - money} Nuggets`, disabled: true }
    ].concat(ok ? [] : [{ label: 'Une autre fois', main: true, onClick: () => { postpone('roue', 1); end(); } }]));
  }
  function roueGo() {
    const R = renderer(), a = dog(R), item = R && wheelItem(R); if (!a || !item) return cancel();
    if (window.cannelleSpendNuggets?.(TICKET) !== true) { postpone('roue', 1); return end(); }
    const s = R.getScene(), w = s.wheel, scale = item.width / 150, ang = C.wheelAngle(w, R.clock || 0);
    // il monte dans la nacelle qui est en bas à ce moment-là
    let best = 0, by = -1e9;
    w.anchors.forEach((p, i) => { const q = C.wheelPoint(p, ang, false, w.projection ?? 1, w.yaw || 0); if (q.y > by) { by = q.y; best = i; } });
    active.phase = 'ride'; active.until = performance.now() + w.duration * 1000; a.__ride = true;
    R.wheelRider = { index: best, draw: rideDraw }; try { window.CannelleSouvenirPhotos?.demander?.('grande-roue'); } catch (_) {}
    a.activity = 'Fait un tour de grande roue';
    chibi('Et c’est parti ! Cannelle est installé dans sa nacelle… Regarde bien la grande roue, tu vas le voir passer tout en haut !', [{ label: 'Trop mignon', main: true }]);
    setTimeout(() => { if (document.querySelector('.pe-chibi') && active?.phase === 'ride') closeChibi(); }, 9000);
  }
  function roueEnd() {
    if (!active || active.phase === 'off') return;
    active.phase = 'off';
    const R = renderer(), a = dog(R);
    if (R) R.wheelRider = null; if (a) { delete a.__ride; a.joy = Math.min(100, (a.joy || 0) + 15); }
    done('roue', { tours: (st().roue?.tours || 0) + 1 }); try{window.CannelleSouvenirs?.ajouter('grande-roue');}catch(_){}
    chibi('Quel tour ! Cannelle redescend tout content, les oreilles encore pleines de vent. Il a vu toute la ville d’en haut… et il t’a fait coucou de la nacelle !', [{ label: 'Avec plaisir', main: true }]);
    setTimeout(() => end(), 400);
  }

  /* ================= 2. Les trois cadeaux ================= */
  let layer = null;
  function ensureLayer(R) {
    const host = R.canvas?.parentElement; if (!host) return null;
    if (!layer || !layer.isConnected) { layer = document.createElement('div'); layer.className = 'cg-layer pe-layer'; R.canvas.after(layer); }
    return layer;
  }
  function cadeaux(force) {
    const R = renderer(), a = dog(R); if (!R || !a || active || !ensureLayer(R)) return false;
    const s = R.getScene(), k = C.depthScale(s, a.y) || 1, E = window.CannelleEspace, gw = 28 * k;
    // Trois places vraiment libres autour de lui (Kira a peut-être posé des décos juste là).
    // Jamais sur Cannelle : les cadeaux (affichés par-dessus la carte) restent à côté de lui ou devant ses pattes,
    // assez loin pour ne cacher aucune partie de son corps, même pendant le mélange.
    const rangs = [[[-44, 40], [0, 42], [44, 40]], [[48, 8], [84, 12], [120, 16]], [[-48, 8], [-84, 12], [-120, 16]], [[46, 8], [66, 36], [28, 48]], [[-46, 8], [-66, 36], [-28, 48]], [[-84, 30], [-44, 42], [44, 42]], [[-44, 42], [44, 42], [84, 30]]];
    const rang = E ? rangs.find(r => r.every(([dx, dy]) => E.libre(R, a.x + dx * k, a.y + dy * k, gw, gw))) : rangs[0];
    if (!rang && !force) { postpone('cadeaux', .01); return false; } // il réessaiera un peu plus tard, ailleurs
    const slots = (rang || rangs[0]).map(([dx, dy]) => ({ x: a.x + dx * k, y: a.y + dy * k }));
    slots.forEach((p, i) => E?.occuper('trois-' + i, p.x, p.y, gw, gw));
    free(a, true); hold(a, 'Te propose trois cadeaux');
    const win = Math.floor(Math.random() * 3);
    const gifts = slots.map((p, i) => {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'cg-gift cg-in pe-off';
      el.setAttribute('aria-label', 'Cadeau ' + (i + 1)); el.innerHTML = '<img src="images/vie-carte/cadeau.webp" alt="">';
      el.addEventListener('pointerdown', e => e.stopPropagation());
      el.addEventListener('click', e => { e.stopPropagation(); pick(i); });
      layer.append(el);
      return { el, x: p.x, y: p.y, from: null, to: null, win: i === win };
    });
    active = { type: 'cadeaux', phase: 'shuffle', gifts, slots, k, picked: false, force: !!force };
    chibi('Cannelle a posé trois cadeaux devant lui… mais un seul contient quelque chose ! Il les mélange. Regarde bien, puis choisis-en un.', []);
    shuffle(reduced() ? 0 : 5);
    return true;
  }
  // Les cadeaux échangent leur place deux par deux, plusieurs fois.
  function shuffle(n) {
    if (!active || active.type !== 'cadeaux') return;
    if (n <= 0) {
      active.phase = 'pick';
      for (const g of active.gifts) { g.el.classList.remove('pe-off'); }
      const p = document.querySelector('.pe-chibi p'); if (p) p.textContent = 'À toi de jouer ! Clique sur le cadeau que tu choisis. Un seul est plein…';
      return;
    }
    const [i, j] = [[0, 1], [1, 2], [0, 2]][Math.floor(Math.random() * 3)], A = active.gifts[i], B = active.gifts[j];
    const t0 = performance.now(), d = 420;
    A.from = [A.x, A.y]; B.from = [B.x, B.y]; const ta = [B.x, B.y], tb = [A.x, A.y];
    A.anim = { t0, d, to: ta, lift: -1 }; B.anim = { t0, d, to: tb, lift: 1 };
    setTimeout(() => { A.x = ta[0]; A.y = ta[1]; B.x = tb[0]; B.y = tb[1]; delete A.anim; delete B.anim; setTimeout(() => shuffle(n - 1), 90); }, d + 10);
  }
  function burst(R, x, y, text, grey) {
    if (!layer) return;
    const c = R.camera, z = c.zoom || 1, b = document.createElement('div');
    b.className = 'cg-burst'; b.textContent = text; if (grey) b.style.textShadow = '0 2px 0 #6c6c6c,0 6px 14px rgba(0,0,0,.35)';
    b.style.left = (c.x + x * z) + 'px'; b.style.top = (c.y + y * z - 30) + 'px';
    layer.append(b); setTimeout(() => b.remove(), 1700);
  }
  function pick(i) {
    if (!active || active.type !== 'cadeaux' || active.phase !== 'pick' || active.picked) return;
    active.picked = true; active.phase = 'reveal'; closeChibi();
    const R = renderer(), g = active.gifts[i];
    active.gifts.forEach(x => x.el.classList.add('pe-off'));
    g.el.classList.add(g.win ? 'open' : 'pe-vide');
    setTimeout(() => {
      if (g.win) {
        window.cannelleEarnNuggets?.(GAIN, 'les trois cadeaux de Cannelle'); try{window.CannelleSouvenirs?.ajouter('cadeau-gagne');}catch(_){} burst(R, g.x, g.y, '+' + GAIN + ' Nuggets');
        setTimeout(() => chibi('Bien joué ! C’était le bon cadeau. Cannelle remue la queue : il savait que tu le trouverais.', [{ label: 'Merci Cannelle', main: true }]), 700);
      } else {
        burst(R, g.x, g.y, 'Vide !', true);
        const w = active.gifts.find(x => x.win);
        setTimeout(() => { if (!w) return; w.el.classList.add('gold', 'open'); burst(R, w.x, w.y, 'C’était celui-là…'); }, 900);
        setTimeout(() => chibi('Raté… c’était celui d’à côté ! Cannelle penche la tête, l’air de dire « la prochaine fois, peut-être ».', [{ label: 'La prochaine fois !', main: true }]), 1700);
      }
      done('cadeaux', { gagne: g.win });
      setTimeout(() => end(), g.win ? 1800 : 3200);
    }, 500);
  }
  function placeGifts(R) {
    if (!active || active.type !== 'cadeaux') return;
    const c = R.camera, z = c.zoom || 1, size = Math.max(32, Math.min(76, 28 * active.k * z + 8)), t = performance.now();
    for (const g of active.gifts) {
      let x = g.x, y = g.y;
      if (g.anim) { const u = Math.min(1, (t - g.anim.t0) / g.anim.d), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; x = g.from[0] + (g.anim.to[0] - g.from[0]) * e; y = g.from[1] + (g.anim.to[1] - g.from[1]) * e + Math.sin(u * Math.PI) * 9 * active.k * g.anim.lift; }
      const sx = c.x + x * z, sy = c.y + y * z;
      g.el.style.setProperty('--s', size + 'px'); g.el.style.transform = `translate(${sx - size / 2}px,${sy - size}px)`;
    }
  }

  /* ---------- Fin, annulation, boucle ---------- */
  function end() {
    const R = renderer(), a = dog(R);
    if (active?.type === 'cadeaux') [0, 1, 2].forEach(i => window.CannelleEspace?.liberer('trois-' + i));
    if (active?.type === 'cadeaux') for (const g of active.gifts) { const el = g.el; el.style.transition = 'opacity .5s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 520); }
    if (R) R.wheelRider = null; if (a) { delete a.__ride; letGo(a); }
    active = null;
  }
  function cancel() { closeChibi(); end(); return false; }

  function tick() {
    const R = renderer(); if (!R) return;
    if (active) {
      const a = dog(R);
      if (!a) return cancel();
      if (active.type === 'roue') {
        if (active.phase === 'ask' || active.phase === 'ride') hold(a, active.phase === 'ride' ? 'Fait un tour de grande roue' : 'Regarde la grande roue tourner');
        if (active.phase === 'goto') {
          const door = active.door;
          const arrived = a.stage !== 'travel' && !a.__evtTo && (!a.route || !a.route.length) && Math.hypot(a.x - door[0], a.y - door[1]) < 30;
          if (arrived) roueAsk();
          else if (performance.now() - active.since > 60000 || a.visit) { // n'a pas pu y aller : on réessaie un autre soir
            postpone('roue', 1); cancel();
          } else if (a.stage !== 'travel' && !a.__evtTo && !a.route?.length && performance.now() - (active.retry || 0) > 1500) { active.retry = performance.now(); goTo(R, a, door); }
        } else if (active.phase === 'ride' && performance.now() >= active.until) roueEnd();
      } else if (active.type === 'cadeaux') { if (active.phase !== 'reveal') hold(a, 'Te propose trois cadeaux'); placeGifts(R); }
      return;
    }
  }
  (function loop() { try { tick(); } catch (e) { console.warn('[Événements]', e); } requestAnimationFrame(loop); })();
  // Déclenchement automatique : de temps en temps, quand rien d'autre ne se passe.
  setInterval(() => {
    const R = renderer(), a = dog(R);
    if (active || !R || !a || quiet() || !dogFree(a)) return;
    const h = hourOf(R), w = C.weights(h);
    if (h >= 18 && h < 22.5 && due('roue') && Math.random() < .35) { roue(); return; }
    if (w.day > .6 && h >= 10 && h < 18 && due('cadeaux') && (a?.joy ?? 60) >= 50 && !a?.__boude && Math.random() < .25) cadeaux(); // il ne propose son jeu que de bonne humeur
  }, 20000);
  // Si Kira quitte la carte au milieu, on range tout proprement.
  addEventListener('hashchange', () => { if (active && !onMap()) { if (active.type === 'roue' && active.phase === 'ride') roueEnd(); else { if (active.type === 'roue') postpone('roue', 1); cancel(); } } });

  window.CannelleEvenements = {
    jour: type => ({ aujourdhui: jourIdx(), due: due(type) }),
    _photo: {
      saisir: r => r.wheelRider ? { index: r.wheelRider.index } : null,
      poser(r, e) { const av = r.wheelRider, avP = photoRoue; r.wheelRider = e ? { index: e.index, draw: rideDraw } : null; photoRoue = e ? { type: 'roue', phase: 'ride' } : null; return () => { r.wheelRider = av; photoRoue = avP; }; }
    },
    roue: () => roue(true), cadeaux: () => cadeaux(true),
    reset: () => { put(KEY, '{}'); cancel(); },
    etat: () => ({ ...st(), actif: active && { type: active.type, phase: active.phase } })
  };
})();
