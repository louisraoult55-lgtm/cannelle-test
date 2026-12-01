/* Petits plaisirs de Cannelle World.
   - Étoiles filantes : rares et discrètes, la nuit, quand le ciel est dégagé (dessinées par le code).
   - Arc-en-ciel : juste après une vraie pluie en Belgique, quand le soleil revient (dessiné par le code).
   - La note sur 5 étoiles : une fois, au jour 6, comme sur les applis.
   - La douche de Cannelle : une seule fois (jour 12), une petite histoire à choix, uniquement en messages.
   Fichier autonome : il n'ajoute que des choses, sans rien changer aux autres fichiers. */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore;
  const DAY = 864e5;
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const json = (k, d) => { try { return JSON.parse(raw(k) || '') || d; } catch (_) { return d; } };
  const now = () => Date.now() + (Number(raw('cannelleTimeOffset')) || 0);
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  const reduced = () => { try { return !!window.CannelleUI?.reduced?.(); } catch (_) { return false; } };
  const firstVisit = () => { const v = raw('cannelleSiteFirstVisitDate'); const t = v ? Date.parse(v) || Number(v) : 0; return t ? t + ((Number((()=>{try{return localStorage.getItem('cannelleJoursAbsents')}catch(_){return 0}})())||0)*864e5) : now(); }; // + les jours d'absence (absence.js)
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ================= Ciel : étoiles filantes et arc-en-ciel ================= */
  if (R0?.prototype?.drawMapMargins && C) {
    const stars = []; let nextStar = 0;
    let bow = null, bowKey = '';
    const RAIN_KEY = 'cannelleDernierePluie';
    let lastRainSave = 0, testBowUntil = 0, testStar = false;

    function makeBow(w) {
      // Arc-en-ciel préparé une seule fois : bandes douces, pieds qui s'effacent dans les collines.
      const c = document.createElement('canvas'), H = 420; c.width = Math.round(w / 2); c.height = H / 2;
      const g = c.getContext('2d'); g.scale(.5, .5);
      const cx = w * .58, cy = 520, r0 = 470;
      const cols = ['#ff5a4f', '#ff9a3c', '#ffd84a', '#6fd36a', '#4fb3ff', '#5b6dff', '#a46bff'];
      g.lineWidth = 11; g.globalAlpha = .9;
      cols.forEach((col, i) => { g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, r0 - i * 10, Math.PI * 1.04, Math.PI * 1.96); g.stroke(); });
      g.filter = 'blur(3px)'; g.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0, w, H); g.filter = 'none';
      // fondu vers le bas (les pieds disparaissent derrière les collines)
      g.globalCompositeOperation = 'destination-out';
      const fade = g.createLinearGradient(0, 120, 0, H); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = fade; g.fillRect(0, 0, w, H);
      return c;
    }
    function rainbowAlpha(r) {
      const t = now(), w = r.weather || {}, n = C.weights(r.hour).night || 0;
      if (t < testBowUntil) return Math.min(1, (testBowUntil - t) / 4000, 1) * .5;
      if ((w.rain || 0) > .05 || (w.storm || 0) > .01) {
        if (t - lastRainSave > 30000) { lastRainSave = t; put(RAIN_KEY, String(t)); }
        return 0;
      }
      const last = Number(raw(RAIN_KEY)) || 0, since = t - last;
      if (!last || since < 60e3 || since > 45 * 60e3 || n > .25 || (w.cloud || 0) > .75 || (w.snow || 0) > .05) return 0;
      const fadeIn = Math.min(1, (since - 60e3) / 120e3), fadeOut = Math.min(1, (45 * 60e3 - since) / (10 * 60e3));
      return .42 * Math.min(fadeIn, fadeOut) * (1 - n * 3);
    }
    function drawStars(r, s, dt) {
      const n = C.weights(r.hour).night || 0, w = r.weather || {}, t = r.clock;
      const clear = (w.cloud || 0) < .6 && (w.rain || 0) < .05 && (w.snow || 0) < .05;
      if (testStar || (n > .7 && clear && !reduced())) {
        if (!nextStar) nextStar = t + 20 + Math.random() * 60;
        if (testStar || t > nextStar) {
          testStar = false; nextStar = t + 45 + Math.random() * 110;
          // Dans le ciel, au-dessus des montagnes : trajectoire presque horizontale, légèrement descendante.
          const right = Math.random() < .5, ang = (right ? 9 : 171) * Math.PI / 180 + (right ? 1 : -1) * Math.random() * .08;
          stars.push({ x: s.width * (.15 + Math.random() * .7), y: 4 + Math.random() * 22, ang, life: 0, dur: 1.2 + Math.random() * .6, len: 120 + Math.random() * 70, speed: 190 + Math.random() * 80 });
        }
      }
      const g = r.ctx;
      for (let i = stars.length - 1; i >= 0; i--) {
        const p = stars[i]; p.life += dt;
        if (p.life > p.dur) { stars.splice(i, 1); continue; }
        const k = p.life / p.dur, a = Math.sin(Math.PI * k) * (.55 + .45 * Math.max(n, .6));
        const hx = p.x + Math.cos(p.ang) * p.speed * p.life, hy = p.y + Math.sin(p.ang) * p.speed * p.life;
        const tail = p.len * (.4 + .6 * Math.min(1, k * 2));
        const tx = hx - Math.cos(p.ang) * tail, ty = hy - Math.sin(p.ang) * tail;
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a;
        const gr = g.createLinearGradient(tx, ty, hx, hy); gr.addColorStop(0, 'rgba(180,210,255,0)'); gr.addColorStop(.8, 'rgba(220,235,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
        g.strokeStyle = gr; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx, hy); g.stroke();
        const halo = g.createRadialGradient(hx, hy, 0, hx, hy, 5); halo.addColorStop(0, 'rgba(255,255,255,.95)'); halo.addColorStop(1, 'rgba(200,220,255,0)');
        g.fillStyle = halo; g.beginPath(); g.arc(hx, hy, 5, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    }
    let lastClock = null;
    const margins = R0.prototype.drawMapMargins;
    R0.prototype.drawMapMargins = function (s) {
      const out = margins.apply(this, arguments);
      if (!this.canvas?.classList?.contains('ld-map')) return out; // seulement sur la carte de l'accueil
      try {
        const dt = lastClock == null ? 0 : Math.max(0, Math.min(.1, this.clock - lastClock)); lastClock = this.clock;
        const a = rainbowAlpha(this);
        if (a > .005) {
          const key = String(s.width); if (key !== bowKey) { bow = makeBow(s.width); bowKey = key; }
          const g = this.ctx; g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'screen'; g.drawImage(bow, 0, -150, s.width, 420); g.restore();
        }
        drawStars(this, s, dt);
      } catch (_) {}
      return out;
    };
    window.CannellePetitsPlaisirs = Object.assign(window.CannellePetitsPlaisirs || {}, {
      etoile() { testStar = true; },
      arcEnCiel(sec = 30) { testBowUntil = now() + sec * 1000; }
    });
  }

  /* ================= Petites fenêtres de Cannelle (chibi + choix) ================= */
  const css = document.createElement('style');
  css.textContent = `
.pp-chibi{position:fixed;left:26px;bottom:22px;z-index:2147470000;display:flex;align-items:flex-end;gap:6px;max-width:min(660px,calc(100vw - 52px));font-family:Nunito,system-ui,sans-serif;animation:ppIn .35s ease-out both}
@keyframes ppIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.pp-chibi>img{width:160px;height:160px;flex:none;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}
.pp-chibi .pp-b{position:relative;margin-bottom:54px;background:#fffaf1;color:#3a2a1e;border:2px solid #e8c06a;border-radius:20px;padding:16px 20px 14px;box-shadow:0 18px 44px rgba(0,0,0,.4);min-width:300px}
.pp-chibi .pp-b:before{content:'';position:absolute;left:-11px;bottom:22px;width:18px;height:18px;background:#fffaf1;border-left:2px solid #e8c06a;border-bottom:2px solid #e8c06a;transform:rotate(45deg)}
.pp-chibi .pp-name{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#c97b3d;margin-bottom:4px;font-weight:800}
.pp-chibi .pp-title{margin:0 0 4px;font:700 20px/1.25 'Playfair Display',Georgia,serif;color:#3a2a1e}
.pp-chibi p{margin:0;font-size:16px;line-height:1.5;font-weight:600}
.pp-chibi .pp-acts{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:12px}
.pp-chibi .pp-acts button{min-height:40px;padding:8px 16px;border-radius:999px;border:1px solid #e3cf9f;background:#fff;color:#5a3e22;font:800 14px Nunito,system-ui;cursor:pointer}
.pp-chibi .pp-acts button:hover{background:#fbf0d6}
.pp-chibi .pp-acts button.pp-main{border:0;background:linear-gradient(180deg,#e8b04f,#d4912d);color:#fff;box-shadow:0 6px 14px rgba(200,130,30,.35)}
.pp-chibi .pp-acts button.pp-main:hover{filter:brightness(1.05)}
.pp-chibi .pp-stars{display:flex;gap:6px;margin:10px 0 2px}
.pp-chibi .pp-stars button{width:44px;height:44px;padding:0;border:0;background:none;font-size:36px;line-height:1;color:#e4d7b9;cursor:pointer;transition:transform .12s,color .12s}
.pp-chibi .pp-stars button.on{color:#f2b62f;text-shadow:0 2px 8px rgba(242,182,47,.45)}
.pp-chibi .pp-stars button:hover{transform:scale(1.12)}
.pp-chibi .pp-gain{display:inline-flex;align-items:center;gap:6px;margin-top:8px;padding:6px 12px;border-radius:999px;background:#fff1cf;color:#7a5216;font-weight:800;font-size:14px}
.pp-chibi .pp-gain img{width:20px;height:20px;object-fit:contain}
@media (max-height:720px){.pp-chibi>img{width:128px;height:128px}.pp-chibi .pp-b{margin-bottom:40px}.pp-chibi p{font-size:15px}}
@media (prefers-reduced-motion: reduce){.pp-chibi{animation:none}.pp-chibi .pp-stars button{transition:none}}`;
  document.head.append(css);

  let box = null;
  function closeBox() { box?.remove(); box = null; }
  // step = { title?, text, stars?, gain?, actions: [[label, fn, main?]] }
  function say(step) {
    closeBox();
    box = document.createElement('div');
    box.className = 'pp-chibi'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Message de Cannelle');
    box.dataset.cannelleDialog = '';
    box.innerHTML = `<img src="images/quiz/chibi-professeur.webp" alt="Cannelle"><div class="pp-b"><span class="pp-name">Cannelle</span>${step.title ? `<h3 class="pp-title">${esc(step.title)}</h3>` : ''}<p>${esc(step.text)}</p>${step.stars ? '<div class="pp-stars" role="radiogroup" aria-label="Ta note">' + [1, 2, 3, 4, 5].map(n => `<button type="button" data-star="${n}" aria-label="${n} étoile${n > 1 ? 's' : ''}">★</button>`).join('') + '</div>' : ''}${step.gain ? `<span class="pp-gain"><img src="images/currency/nugget-gold.webp" alt="">+${step.gain} Nuggets</span>` : ''}<div class="pp-acts"></div></div>`;
    const acts = box.querySelector('.pp-acts');
    (step.actions || []).forEach(([label, fn, main]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (main) b.className = 'pp-main';
      b.onclick = () => fn(); acts.append(b);
    });
    if (step.stars) {
      const btns = [...box.querySelectorAll('[data-star]')];
      const paint = n => btns.forEach(b => b.classList.toggle('on', +b.dataset.star <= n));
      btns.forEach(b => { b.onmouseenter = () => paint(+b.dataset.star); b.onfocus = () => paint(+b.dataset.star); b.onclick = () => step.stars(+b.dataset.star); });
      box.querySelector('.pp-stars').onmouseleave = () => paint(0);
    }
    document.body.append(box);
    (box.querySelector('.pp-main') || box.querySelector('button'))?.focus({ preventScroll: true });
  }

  /* ================= La note sur 5 étoiles ================= */
  const NOTE = 'cannelleNoteV1';
  function askRating(test) {
    const st = json(NOTE, {});
    const plural = n => n + ' étoile' + (n > 1 ? 's' : '');
    const save = patch => put(NOTE, JSON.stringify({ ...json(NOTE, {}), ...patch }));
    const five = () => {
      const already = json(NOTE, {}).rewarded;
      if (!already && !test) { window.cannelleEarnNuggets?.(50, 'Merci pour ta note !'); }
      save({ note: 5, done: true, rewarded: true, at: now() });
      say({ title: '5 étoiles !!!', text: 'Cannelle vient de faire trois tours sur lui-même et s’est cogné dans le canapé. Il est très fier. Merci !', gain: already || test ? 0 : 50, actions: [['Avec plaisir', closeBox, true]] });
    };
    const stars = (text, title) => say({ title, text, stars: n => n === 5 ? five() : low(n), actions: [['Plus tard', () => { save({ later: now(), asks: (json(NOTE, {}).asks || 0) + 1 }); closeBox(); }]] });
    const low = n => {
      const tries = (json(NOTE, {}).lowTries || 0) + 1; save({ lowTries: tries, note: n });
      if (tries === 1) say({ title: plural(n) + '…', text: 'Cannelle a entendu. Il te regarde avec ses grands yeux tout humides. Tu es sûre de ta note ?', actions: [['Changer ma note', () => stars('Deuxième chance. Cannelle fait semblant de ne pas regarder… mais il regarde.'), true], ['Oui, je suis sûre', sulk]] });
      else sulk();
    };
    const sulk = () => {
      save({ done: true, at: now() });
      say({ title: 'Cannelle boude.', text: 'Il est parti dans son panier, dos tourné. Il a noté ta note dans son carnet secret. Il ne dira rien. Mais il s’en souviendra.', actions: [['Pardon Cannelle…', () => stars('Il revient, lentement, une oreille levée. Allez, on recommence ?', 'Bon… d’accord.'), true], ['Fermer', closeBox]] });
    };
    if (!test && st.done) return;
    stars('Ta note aide Cannelle à devenir le chien le plus célèbre du monde. Il y travaille très dur (surtout en dormant).', 'Tu aimes Cannelle World ?');
  }
  function ratingDue() {
    const st = json(NOTE, {});
    if (st.done || (st.asks || 0) >= 3) return false;
    if (now() - firstVisit() < 6 * DAY) return false; // jour 6 (calendrier commun des événements)
    if (st.later && now() - st.later < 4 * DAY) return false;
    return true;
  }

  /* ================= La douche de Cannelle (texte et boutons) ================= */
  const DOUCHE = 'cannelleDoucheV1';
  const actor = () => renderer()?.life?.actors?.get?.('cannelle') || null;
  const homeId = () => renderer()?.getScene?.()?.items.find(i => i.type === 'maison')?.id;
  function keepInside() { const a = actor(), v = a?.visit; if (v && v.itemId === homeId() && v.phase === 'inside') v.duration = Math.max(v.duration || 0, (v.time || 0) + 600); }
  function letOut() { const a = actor(), v = a?.visit; if (v && v.itemId === homeId() && v.phase === 'inside') v.duration = Math.min(v.duration || 0, (v.time || 0) + 1.5); }
  let holdTimer = null;
  function shower(test) {
    const st = json(DOUCHE, {});
    const done = bonus => {
      clearInterval(holdTimer); holdTimer = null;
      if (!test) put(DOUCHE, JSON.stringify({ last: now(), count: (st.count || 0) + 1, fini: true })); // une seule fois
      const a = actor(); if (a) { a.joy = Math.min(100, (a.joy || 0) + bonus); try { renderer().life.careStore?.put(a); } catch (_) {} }
      letOut();
    };
    const end = (text, bonus) => say({ title: 'Cannelle est tout propre !', text, actions: [['Bravo Cannelle', () => { closeBox(); done(bonus); }, true]] });
    const dry = () => say({ title: 'Le séchage', text: 'Il reste à le sécher. Il tremble un peu, surtout pour l’effet dramatique.', actions: [
      ['La serviette', () => end('Il s’est ébroué juste à côté de toi. Tu es trempée. Lui est presque sec. Il sent bon, il le sait, il en profite.', 15)],
      ['Le sèche-cheveux', () => end('Il a fait trois fois le tour de la maison en aboyant sur le sèche-cheveux. Résultat : il est gonflé comme une peluche et refuse qu’on le regarde.', 12)]] });
    const shampoo = () => say({ title: 'Le shampoing', text: 'Cannelle est mouillé et ressemble maintenant à un petit rat très vexé. Quel shampoing ?', actions: [
      ['Vanille', () => say({ text: 'Il sent la crêpe. Il est très fier de lui. Il se renifle toutes les deux secondes.', actions: [['Continuer', dry, true]] })],
      ['Anti-puces (il le déteste)', () => say({ text: 'Il te fixe. Longtemps. Sans cligner des yeux. Tu le sentiras passer, plus tard, quand tu t’y attendras le moins.', actions: [['Continuer', dry, true]] })]] });
    const water = (hint) => say({ title: 'Le jet de douche', text: hint || 'Cannelle est dans la baignoire, les oreilles en arrière. Tu règles l’eau…', actions: [
      ['Eau tiède', () => say({ text: 'Il ferme les yeux. Il ne l’avouera jamais, mais il adore ça.', actions: [['Continuer', shampoo, true]] })],
      ...(hint ? [] : [['Eau froide', () => say({ title: 'Grave erreur.', text: 'Cannelle a bondi hors de la baignoire et s’est caché sous le lit. Il te regarde comme si tu avais trahi le royaume.', actions: [['Le faire sortir avec un nugget', () => water('Le nugget a fonctionné (évidemment). Cannelle est de retour dans la baignoire, méfiant.'), true]] })]])] });
    const bath = () => say({ title: 'La salle de bain', text: 'Cannelle s’est assis devant la porte de la salle de bain et refuse d’avancer d’un millimètre. Comment tu t’y prends ?', actions: [
      ['Le porter jusqu’à la baignoire', () => say({ text: 'Il s’est fait tout mou, comme une flaque. Il pèse soudain trente kilos. Mission réussie… de justesse.', actions: [['Continuer', () => water(), true]] })],
      ['Le motiver avec une croquette', () => say({ text: 'Il a sauté dans la baignoire en une seconde. Aucune dignité. Aucun regret.', actions: [['Continuer', () => water(), true]] })]] });
    const goHome = () => {
      const id = homeId(), a = actor();
      if (id && a) { try { window.CannelleEntrees?.goInside?.(id); } catch (_) {} }
      say({ text: 'Cannelle a compris ce qui l’attend. Il marche… très… lentement… vers la maison.', actions: [] });
      const t0 = Date.now(); let started = false;
      clearInterval(holdTimer);
      // On attend qu'il soit dans la maison (ou 45 s au plus), puis l'histoire commence ; il reste dedans jusqu'à la fin.
      holdTimer = setInterval(() => {
        const v = actor()?.visit, inside = v && v.itemId === id && v.phase === 'inside';
        if (!started && (inside || Date.now() - t0 > 45000 || !actor())) { started = true; bath(); }
        if (started) keepInside();
      }, 400);
    };
    say({ title: 'C’est l’heure de la douche !', text: 'Petit problème : Cannelle sent… le chien mouillé. Très fort. Même les pigeons évitent la place. Il est temps de lui faire prendre une douche.', actions: [
      ['Appeler Cannelle à la maison', goHome, true],
      ['Plus tard', () => { if (!test) put(DOUCHE, JSON.stringify({ ...st, next: now() + DAY })); closeBox(); }]] });
  }
  function showerDue() {
    const st = json(DOUCHE, {}), r = renderer(), a = actor();
    if (!r || !a || a.visit || a.carry || a.specialMeal || a.attention) return false;
    const h = r.hour ?? 12; if (h < 9 || h > 21) return false;
    if (st.fini || (st.count || 0) >= 1) return false; // une seule douche dans toute l'aventure
    if (now() - firstVisit() < 12 * DAY) return false; // jour 12 (calendrier commun des événements)
    return now() >= (st.next || 0);
  }

  /* ================= Planification (jamais pendant un jeu ou une fenêtre) ================= */
  setInterval(() => {
    if (window.cannelleTutorialRunning || raw('cannelleTutorielV1') !== 'done' || !onMap() || box) return;
    const enqueue = window.CannelleUI?.enqueue; if (!enqueue) return;
    if (ratingDue()) enqueue({ key: 'note-cannelle', priority: 20, duration: 5000, discretionary: true, valid: () => onMap() && ratingDue() && !box, show: () => askRating(false) });
    else if (showerDue()) enqueue({ key: 'douche-cannelle', priority: 15, duration: 5000, discretionary: true, valid: () => onMap() && showerDue() && !box, show: () => shower(false) });
  }, 20000);

  window.CannellePetitsPlaisirs = Object.assign(window.CannellePetitsPlaisirs || {}, { note: () => askRating(true), douche: () => shower(true) });

  /* ================= Mode Créateur : tout tester tout de suite ================= */
  function installCreatorButtons() {
    const panel = document.getElementById('cr-panel');
    if (!panel || panel.querySelector('[data-pp-test]')) return;
    const host = panel.querySelector('.cr-mini-btn')?.parentElement || panel;
    const P = window.CannellePetitsPlaisirs;
    [['Étoile filante', () => P.etoile?.()], ['Arc-en-ciel (30 s)', () => P.arcEnCiel?.(30)], ['Demander la note', () => P.note()], ['La douche de Cannelle', () => P.douche()]].forEach(([label, fn]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cr-mini-btn'; b.dataset.ppTest = ''; b.textContent = label;
      b.onclick = () => { panel.querySelector('#cr-panel-close')?.click(); if (!onMap()) window.CannelleUI?.navigate?.('accueil'); setTimeout(fn, 500); };
      host.append(b);
    });
  }
  document.addEventListener('click', e => { if (e.target.closest?.('#cr-fab')) setTimeout(installCreatorButtons, 70); });
})();
