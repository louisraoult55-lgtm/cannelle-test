/* ============================================================
   TUTORIEL DU PREMIER LANCEMENT — Cannelle World
   ------------------------------------------------------------
   Fichier autonome. Au tout premier lancement :
   1. la création du compte et « Tu aimes Cannelle ? » se font sur
      un fond uni (la carte reste cachée) ;
   2. Cannelle, en professeur, fait visiter la carte : la caméra se
      déplace toute seule, tout est flouté sauf l'endroit à cliquer ;
   3. Cannelle n'apparaît sur la carte qu'à la fin du tutoriel ;
   4. les fenêtres automatiques (quiz du jour, messages…) attendent
      la fin du tutoriel (window.cannelleTutorialRunning).
   Une joueuse qui avait déjà un compte ne voit pas le tutoriel.
   En mode Créateur, un bouton « Rejouer le tutoriel » le relance.
   ============================================================ */
(() => {
  'use strict';
  const KEY = 'cannelleTutorielV1';
  const CHIBI = 'images/quiz/chibi-professeur.webp';
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const setRaw = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const $ = s => document.querySelector(s);
  const visibleEl = el => !!el && el.isConnected && el.getClientRects().length > 0;

  const firstRun = !raw('cannelleAccount');
  let state = raw(KEY);
  if (firstRun) document.documentElement.classList.add('cwt-first-run');

  /* ---------- Styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
html.cwt-first-run #ac-overlay{background:radial-gradient(circle at 50% 38%,#3b2719 0%,#1d140f 62%,#140d09 100%)!important}
.cwt-root{position:fixed;inset:0;z-index:2147480000;pointer-events:none;font-family:Nunito,system-ui,sans-serif}
.cwt-root[hidden]{display:none}
.cwt-pane{position:fixed;pointer-events:auto;background:rgba(22,13,8,.14);transition:all .35s cubic-bezier(.3,.8,.3,1),background .3s}
.cwt-root.cwt-act .cwt-pane{background:rgba(22,13,8,.42)}
.cwt-root.cwt-moving .cwt-pane,.cwt-root.cwt-moving .cwt-ring{transition:none}
.cwt-root.cwt-clear .cwt-pane{background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none}
.cwt-ring{position:fixed;pointer-events:none;border-radius:16px;border:3px solid #f7d57a;box-shadow:0 0 0 4px rgba(247,213,122,.25),0 0 28px rgba(247,213,122,.55);transition:all .35s cubic-bezier(.3,.8,.3,1);animation:cwtPulse 1.6s ease-in-out infinite}
.cwt-ring[hidden],.cwt-shield[hidden]{display:none}
@keyframes cwtPulse{50%{box-shadow:0 0 0 9px rgba(247,213,122,.12),0 0 40px rgba(247,213,122,.75)}}
.cwt-shield{position:fixed;pointer-events:auto;background:transparent}
.cwt-guide{position:fixed;bottom:22px;left:26px;display:flex;align-items:flex-end;gap:6px;pointer-events:auto;max-width:min(640px,calc(100vw - 52px));transition:left .4s ease,right .4s ease,opacity .3s}
.cwt-guide.right{left:auto;right:26px;flex-direction:row-reverse}
.cwt-guide.top{bottom:auto;top:var(--cwt-top,92px);align-items:flex-start}
.cwt-guide.top .cwt-bubble{margin-bottom:0;margin-top:14px}
.cwt-guide.top .cwt-bubble:before{bottom:auto;top:26px}
.cwt-chibi{width:170px;height:170px;flex:none;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45));transform-origin:50% 100%}
.cwt-guide.right .cwt-chibi{transform:scaleX(-1)}
.cwt-bubble{position:relative;margin-bottom:58px;background:#fffaf1;color:#3a2a1e;border:2px solid #e8c06a;border-radius:20px;padding:16px 20px 14px;box-shadow:0 18px 44px rgba(0,0,0,.4);width:min(450px,calc(100vw - 250px));box-sizing:border-box}
.cwt-bubble:before{content:"";position:absolute;bottom:22px;left:-11px;width:18px;height:18px;background:#fffaf1;border-left:2px solid #e8c06a;border-bottom:2px solid #e8c06a;transform:rotate(45deg)}
.cwt-guide.right .cwt-bubble:before{left:auto;right:-11px;transform:rotate(-135deg)}
.cwt-name{display:block;font-weight:900;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#c97b3d;margin-bottom:4px}
.cwt-text{font-size:16.5px;line-height:1.5;font-weight:600;margin:0;min-height:3em}
.cwt-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px}
.cwt-step{font-size:12px;font-weight:800;color:#b49a7c}
.cwt-next{border:0;border-radius:999px;padding:10px 20px;background:linear-gradient(135deg,#e39a4f,#c46f2c);color:#fff;font:800 15px Nunito,system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 16px rgba(196,111,44,.4)}
.cwt-next:hover{filter:brightness(1.06)}
.cwt-hint{font-size:14px;font-weight:800;color:#c46f2c;display:flex;align-items:center;gap:6px}
.cwt-hint:before{content:"";width:9px;height:9px;border-radius:50%;background:#e39a4f;animation:cwtDot 1s ease-in-out infinite}
@keyframes cwtDot{50%{transform:scale(1.6);opacity:.5}}
.cwt-spark{position:fixed;z-index:2147480001;pointer-events:none;font-size:22px;animation:cwtSpark 1.3s ease-out forwards}
@keyframes cwtSpark{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}25%{opacity:1}100%{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1.1);opacity:0}}
.cwt-root.cwt-blur .cwt-pane{background:rgba(22,13,8,.32);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
html.cwt-busy nav a,html.cwt-busy nav button,html.cwt-busy .msg-fab,html.cwt-busy .ps-fab,html.cwt-busy .cr-fab,html.cwt-busy .cr-daily-fab,html.cwt-busy .ld-building-label,html.cwt-busy #ng-counter,html.cwt-busy .nl-btn{filter:grayscale(1) brightness(.95);opacity:.42;transition:filter .3s,opacity .3s}
html.cwt-busy #accueil .ld-building-label:not(.cwt-target){filter:grayscale(1) brightness(.95)!important;opacity:.42!important}
html.cwt-busy .cwt-target{filter:none!important;opacity:1!important}
@media (max-height:720px){.cwt-chibi{width:128px;height:128px}.cwt-text{font-size:15px;line-height:1.45}.cwt-bubble{margin-bottom:40px;padding:12px 16px 11px;width:min(420px,calc(100vw - 200px))}.cwt-foot{margin-top:8px}.cwt-next{padding:8px 18px}}
@media (prefers-reduced-motion: reduce){.cwt-pane,.cwt-ring{transition:none}.cwt-chibi,.cwt-ring{animation:none}}
`;
  document.head.append(css);

  /* ---------- Carte : caméra, bâtiments, Cannelle ---------- */
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const scene = () => { try { return window.CannelleLand.getScene(); } catch (_) { return null; } };
  function building(type) {
    const s = scene(); if (!s) return null;
    const item = s.items.find(i => i.type === type), cat = s.catalog.find(c => c.id === type);
    return item ? { item, name: cat?.name || '' } : null;
  }
  function label(type) {
    const b = building(type); if (!b) return null;
    return [...document.querySelectorAll('.ld-building-label')].find(el => el.textContent.trim().startsWith(b.name)) || null;
  }
  // Si la carte a gardé une ancienne taille (fenêtre redimensionnée, page cachée
  // au démarrage…), elle se remesure avant tout mouvement de caméra.
  function syncSize() {
    const R = renderer(); if (!R?.canvas) return;
    const b = R.canvas.getBoundingClientRect();
    if (b.width > 0 && (Math.abs(b.width - R.w) > 2 || Math.abs(b.height - R.h) > 2)) R.resize?.();
  }
  const SPEED = .085; // caractères par milliseconde
  let tween = 0, currentCamera = null;
  function cameraTo(goal, ms = 1300) {
    const R = renderer(); if (!R) return Promise.resolve();
    const from = { ...R.camera }, id = ++tween, start = performance.now(), dur = reduced() ? 1 : ms;
    R.followId = null;
    root?.classList.add('cwt-moving'); // l'anneau reste collé au bâtiment pendant le déplacement
    // La carte d'accueil gère sa caméra elle-même : on la déplace directement, image par image.
    return new Promise(done => {
      const step = now => {
        if (id !== tween) return done();
        const t = Math.min(1, (now - start) / dur), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        R.camera.zoom = from.zoom + (goal.zoom - from.zoom) * e;
        R.camera.x = from.x + (goal.x - from.x) * e;
        R.camera.y = from.y + (goal.y - from.y) * e;
        if (t < 1) requestAnimationFrame(step); else { root?.classList.remove('cwt-moving'); done(); }
      };
      requestAnimationFrame(step);
    });
  }
  // Toutes les vues sont calculées par rapport à la taille réelle de l'écran et
  // respectent les limites de la carte (zoom ×1 à ×2, jamais hors du terrain) :
  // le bâtiment montré est donc cadré pareil sur tous les écrans.
  // La carte passe sous la barre du haut : la partie visible commence sous la barre (même calcul que la carte).
  const barre = () => { try { const R = renderer(), n = document.getElementById('site-nav'); if (!R || !n || !document.body.classList.contains('cl-world-home')) return 0; const b = n.getBoundingClientRect().bottom - R.canvas.getBoundingClientRect().top; return b > 0 && b < R.h * .4 ? b : 0; } catch (_) { return 0; } };
  const baseZoom = () => { const R = renderer(), s = scene(); return R && s ? Math.min(R.w / s.width, (R.h - barre()) / s.height) : 1; };
  function bounded(g) {
    const R = renderer(), s = scene(); if (!R || !s || !g) return g;
    const z = baseZoom(), zoom = Math.max(z, Math.min(z * 2, g.zoom)), w = s.width * zoom, h = s.height * zoom;
    // g.cx / g.cy : point de la carte à placer en g.sx / g.sy (fractions de l'écran).
    let x = R.w * g.sx - g.cx * zoom, y = R.h * g.sy - g.cy * zoom;
    x = w <= R.w ? (R.w - w) / 2 : Math.max(R.w - w, Math.min(0, x));
    const b = barre(); y = h <= R.h - b ? b + (R.h - b - h) / 2 : Math.max(R.h - h, Math.min(b, y));
    return { zoom, x, y };
  }
  function fitGoal() {
    const R = renderer(), s = scene(); if (!R || !s) return null;
    const z = baseZoom();
    const b = barre(); return { zoom: z, x: (R.w - s.width * z) / 2, y: b + (R.h - b - s.height * z) / 2 };
  }
  // k : zoom par rapport à la vue d'ensemble (1 = toute la carte, 2 = maximum).
  function lookAt(wx, wy, k, sy = 0.5) {
    if (!renderer()) return null;
    return bounded({ zoom: baseZoom() * k, cx: wx, cy: wy, sx: 0.5, sy });
  }
  // Contour réel du bâtiment (celui du survol), en coordonnées de la carte.
  // Pour la Grande Roue : la roue entière avec ses cabines, pas seulement le socle.
  function outline(type) {
    const s = scene(), b = building(type); if (!s || !b) return null;
    const item = b.item, C = window.CannelleLandCore, depth = C?.depthScale ? C.depthScale(s, item.y) : 1;
    let left = -item.width / 2, top = -item.height, right = item.width / 2, bottom = 0;
    const w = s.wheel;
    if (type === 'roue' && w) {
      const k = item.width / 150, reach = Math.max(w.diameter / 2, ...w.anchors.map(p => Math.hypot(p.x, p.y))) + Math.max(w.cabinW, w.cabinH);
      left = Math.min(left, (w.cx - reach) * k); right = Math.max(right, (w.cx + reach) * k);
      top = Math.min(top, (w.cy - reach) * k); bottom = Math.max(bottom, (w.cy + reach) * k);
    }
    return { x: item.x + left * depth, y: item.y + top * depth, width: (right - left) * depth, height: (bottom - top) * depth };
  }
  // Le bâtiment, contour compris, au centre de l'écran et assez grand pour bien le voir.
  const ZOOM_TUTO = 2.6; // zoom maximal pendant la visite (la carte reste à ×2 ensuite)
  // Pendant la visite, la caméra peut aller sur tout le vrai paysage peint autour de la carte (montagnes, mer) :
  // un bâtiment proche d'un bord arrive ainsi pile au milieu de l'écran.
  function margeCotes(z0) {
    const R = renderer(), s = scene(); let m = Math.max(0, Math.min(s.height * .5, (R.w / z0 - s.width) / 2));
    try { const im = R.asset(s.surroundings?.day); if (im?.naturalWidth) m = Math.max(m, (s.height * im.naturalWidth / im.naturalHeight - s.width) / 2 - 2); } catch (_) {}
    R.tutoMarge = m; return m;
  }
  function frameBox(box, fill = .5, sy = .5, limit = ZOOM_TUTO) {
    const R = renderer(), s = scene(); if (!R || !box || !s) return fitGoal();
    R.zoomLimit = Math.max(R.zoomLimit || 2, limit);
    const b = barre(), vh = R.h - b, z0 = baseZoom(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    let zoom = Math.min(z0 * limit, (vh * fill) / box.height, (R.w * .46) / box.width);
    // Près d'un bord de la carte, on zoome juste assez pour que le bâtiment arrive quand même pile au milieu de l'écran.
    const m = margeCotes(z0);
    zoom = Math.max(zoom, (vh / 2) / Math.max(1, cy), (vh / 2) / Math.max(1, s.height - cy), (R.w / 2) / Math.max(1, cx + m), (R.w / 2) / Math.max(1, s.width + m - cx));
    const z = Math.max(z0, Math.min(z0 * limit, zoom));
    const g = bounded2({ zoom: z, cx, cy, sx: .5, sy: (b + vh / 2) / R.h }, limit);
    const rc = R.canvas.getBoundingClientRect();
    g.avoid = { l: rc.left + g.x + box.x * g.zoom - 16, r: rc.left + g.x + (box.x + box.width) * g.zoom + 16, t: rc.top + g.y + box.y * g.zoom - 70, b: rc.top + g.y + (box.y + box.height) * g.zoom + 16 };
    return g;
  }
  function bounded2(g, limit = ZOOM_TUTO) {
    const R = renderer(), s = scene(); if (!R || !s) return g;
    const z = baseZoom(), zoom = Math.max(z, Math.min(z * limit, g.zoom)), w = s.width * zoom, h = s.height * zoom, b = barre();
    let x = R.w * g.sx - g.cx * zoom, y = R.h * g.sy - g.cy * zoom;
    // Même liberté que la carte : on peut aller jusqu'au paysage des bords, pour centrer un bâtiment proche du bord.
    const m = margeCotes(z);
    x = w <= R.w ? (R.w - w) / 2 : Math.max(R.w - (s.width + m) * zoom, Math.min(m * zoom, x));
    y = h <= R.h - b ? b + (R.h - b - h) / 2 : Math.max(R.h - h, Math.min(b, y));
    return { zoom, x, y };
  }
  const lookAtBuilding = type => frameBox(outline(type), type === 'roue' ? .5 : .44);
  // Zone à entourer : le bâtiment entier et son bouton (on peut cliquer sur l'un ou l'autre).
  function buildingTarget(type) {
    return () => {
      const R = renderer(), box = outline(type), lb = label(type);
      if (!R || !box) return lb;
      const rc = R.canvas.getBoundingClientRect(), z = R.camera.zoom;
      let l = rc.left + R.camera.x + box.x * z, t = rc.top + R.camera.y + box.y * z, r = l + box.width * z, b = t + box.height * z;
      const q = lb && visibleEl(lb) ? lb.getBoundingClientRect() : null;
      if (q) { l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); }
      return { virtual: true, el: lb, isConnected: true, getClientRects: () => [1], getBoundingClientRect: () => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }) };
    };
  }
  function hideDog(hide) {
    const R = renderer(); if (!R) return;
    if (hide) { if (!Object.prototype.hasOwnProperty.call(R, 'drawDog')) R.drawDog = function () {}; }
    else if (Object.prototype.hasOwnProperty.call(R, 'drawDog')) delete R.drawDog;
  }
  // Pendant la visite, Cannelle reste chez lui (invisible). Il en sort à la fin pour se présenter.
  const dogActor = () => renderer()?.life?.actors?.get?.('cannelle') || null;
  function keepInside() {
    const a = dogActor(), s = scene(), m = building('maison')?.item, C = window.CannelleLandCore;
    if (!a || !m || !C?.doorPoint) return false;
    if (a.visit?.itemId === m.id && a.visit.phase === 'inside' && a.visit.tutorial) { a.visit.time = 0; return true; }
    if (a.attention) delete a.attention;
    const [x, y] = C.doorPoint(s, m);
    a.x = x; a.y = y; a.route = []; a.goal = null; a.speed = 0; a.stage = 'rest'; a.state = a.pose = 'idle'; a.wait = 1;
    a.visit = { itemId: m.id, name: 'Maison de Cannelle', phase: 'inside', time: 0, duration: 1e9, tutorial: true };
    return true;
  }
  let dogOut = false;
  async function dogComesOut() {
    dogOut = true;
    const a = dogActor(), Care = window.CannelleCare; if (!a) return;
    hideDog(false);
    a.row = 0; // il sort face à nous
    if (a.visit) { a.visit.tutorial = false; a.visit.phase = 'exit'; a.visit.time = 0; }
    await wait(reduced() ? 50 : 1100);
    // Il s'assoit face à nous… puis halète, la langue dehors.
    const b = dogActor(); if (!b || !Care?.attend) return;
    delete b.visit; b.row = 0; Care.attend(b, 1e7);
    if (b.attention) { b.attention.idleState = 'sit'; if (!['sit', 'sitDown', 'pantSit'].includes(b.state)) { b.state = 'sitDown'; b.elapsed = 0; } b.stage = 'interaction'; }
    await wait(900);
    if (b.attention) { b.attention.idleState = 'pantSit'; b.state = 'pantSit'; b.row = 0; b.elapsed = 0; }
  }
  function dogFree() { const a = dogActor(); if (a?.attention && !a.attention.session) a.attention.remaining = 0; }
  function dogScreen() {
    const R = renderer(); if (!R?.dog) return null;
    const rect = R.canvas.getBoundingClientRect();
    return { x: rect.left + R.camera.x + R.dog.x * R.camera.zoom, y: rect.top + R.camera.y + (R.dog.y - 30) * R.camera.zoom };
  }
  function sparkle(x, y) {
    const glyphs = ['✨', '⭐', '✦', '💛', '✨', '✦', '⭐', '✨'];
    glyphs.forEach((g, i) => {
      const s = document.createElement('span'); s.className = 'cwt-spark'; s.textContent = g;
      const a = (i / glyphs.length) * Math.PI * 2;
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--dx', Math.cos(a) * 70 + 'px'); s.style.setProperty('--dy', Math.sin(a) * 55 - 20 + 'px');
      s.style.animationDelay = i * 40 + 'ms';
      document.body.append(s); setTimeout(() => s.remove(), 1600);
    });
  }

  /* ---------- Interface : voiles flous, anneau, Cannelle qui parle ---------- */
  let root, panes, ring, shield, guide, textEl, nextBtn, hintEl, stepEl, trackId = 0, targetFn = null, clickable = false, marked = null;
  function build() {
    root = document.createElement('div'); root.className = 'cwt-root';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Visite guidée de Cannelle World');
    panes = [0, 1, 2, 3].map(() => { const p = document.createElement('div'); p.className = 'cwt-pane'; return p; });
    ring = document.createElement('div'); ring.className = 'cwt-ring';
    shield = document.createElement('div'); shield.className = 'cwt-shield';
    guide = document.createElement('div'); guide.className = 'cwt-guide';
    guide.innerHTML = `<img class="cwt-chibi" src="${CHIBI}" alt="Cannelle"><div class="cwt-bubble"><span class="cwt-name">Cannelle</span><p class="cwt-text" aria-live="polite"></p><div class="cwt-foot"><span class="cwt-step"></span><span class="cwt-hint" hidden></span><button type="button" class="cwt-next">Suivant</button></div></div>`;
    root.append(...panes, ring, shield, guide);
    document.body.append(root);
    textEl = guide.querySelector('.cwt-text'); nextBtn = guide.querySelector('.cwt-next');
    hintEl = guide.querySelector('.cwt-hint'); stepEl = guide.querySelector('.cwt-step');
    // Rien ne passe à travers les voiles : ni clic, ni défilement de la carte.
    root.addEventListener('wheel', e => { if (!e.target.closest('.cwt-bubble')) e.preventDefault(); }, { passive: false });
    addEventListener('keydown', e => { if (root && !root.hidden && e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  function layout() {
    if (!root || root.hidden) return;
    const W = innerWidth, H = innerHeight, el = targetFn ? targetFn() : null;
    const real = el?.virtual ? el.el : el;
    if (real !== marked) { marked?.classList?.remove('cwt-target'); real?.classList?.add('cwt-target'); marked = real; }
    let r = null;
    if (visibleEl(el)) {
      const b = el.getBoundingClientRect(), pad = 10;
      r = { l: Math.max(0, b.left - pad), t: Math.max(0, b.top - pad), r: Math.min(W, b.right + pad), b: Math.min(H, b.bottom + pad) };
    }
    if (!r) {
      panes[0].style.cssText = `left:0;top:0;width:${W}px;height:${H}px`;
      panes[1].style.cssText = panes[2].style.cssText = panes[3].style.cssText = 'left:0;top:0;width:0;height:0';
      ring.hidden = true; shield.hidden = true;
    } else {
      panes[0].style.cssText = `left:0;top:0;width:${W}px;height:${r.t}px`;
      panes[1].style.cssText = `left:0;top:${r.b}px;width:${W}px;height:${H - r.b}px`;
      panes[2].style.cssText = `left:0;top:${r.t}px;width:${r.l}px;height:${r.b - r.t}px`;
      panes[3].style.cssText = `left:${r.r}px;top:${r.t}px;width:${W - r.r}px;height:${r.b - r.t}px`;
      ring.hidden = false; ring.style.cssText = `left:${r.l}px;top:${r.t}px;width:${r.r - r.l}px;height:${r.b - r.t}px`;
      shield.hidden = clickable; shield.style.cssText = ring.style.cssText;
      // Si l'endroit entouré a bougé sous la bulle (page qui défile encore), Cannelle change de coin.
      if (replaces < 3 && !root.classList.contains('cwt-moving')) {
        const g = guide.getBoundingClientRect();
        if (!(g.right < r.l || g.left > r.r || g.bottom < r.t || g.top > r.b)) { replaces++; placeGuide({ l: r.l - 6, t: r.t - 6, r: r.r + 6, b: r.b + 6 }, stepText); }
      }
    }
    trackId = requestAnimationFrame(layout);
  }
  // Cannelle choisit son coin une fois par étape, avant de parler : celui qui ne
  // cache ni l'endroit entouré ni le bâtiment montré. Il n'en bouge plus ensuite.
  let replaces = 0, stepText = '';
  function placeGuide(avoid, text) {
    stepText = text;
    textEl.style.minHeight = '';
    const keep = textEl.textContent; textEl.textContent = text;
    textEl.style.minHeight = textEl.offsetHeight + 'px'; // la bulle a déjà sa taille finale
    textEl.textContent = keep;
    const W = innerWidth, H = innerHeight, gw = guide.offsetWidth, gh = guide.offsetHeight;
    const nav = document.getElementById('site-nav')?.getBoundingClientRect();
    const top = Math.max(12, (nav && nav.bottom > 0 && nav.bottom < H / 3 ? nav.bottom : 0) + 12);
    guide.style.setProperty('--cwt-top', top + 'px');
    const spots = [
      { right: false, top: false, l: 26, t: H - 22 - gh }, { right: true, top: false, l: W - 26 - gw, t: H - 22 - gh },
      { right: false, top: true, l: 26, t: top }, { right: true, top: true, l: W - 26 - gw, t: top }
    ];
    let best = spots[0];
    if (avoid) {
      const cover = sp => Math.max(0, Math.min(sp.l + gw, avoid.r) - Math.max(sp.l, avoid.l)) * Math.max(0, Math.min(sp.t + gh, avoid.b) - Math.max(sp.t, avoid.t));
      let score = Infinity;
      for (const sp of spots) { const c = cover(sp); if (c < score) { score = c; best = sp; } if (!c) break; }
    }
    guide.classList.toggle('right', best.right); guide.classList.toggle('top', best.top);
  }
  function show() { root.hidden = false; cancelAnimationFrame(trackId); trackId = requestAnimationFrame(layout); }
  function hide() { root.hidden = true; cancelAnimationFrame(trackId); }

  function say(text) {
    if (textEl._finish) textEl._finish();
    if (reduced()) { textEl.textContent = text; return Promise.resolve(); }
    textEl.textContent = '';
    const start = performance.now();
    return new Promise(done => {
      const end = () => { clearInterval(timer); textEl.textContent = text; textEl._finish = null; done(); };
      // Basé sur le temps écoulé (~85 caractères/s) : même un PC lent finit à l'heure.
      const timer = setInterval(() => { const i = Math.floor((performance.now() - start) * SPEED); textEl.textContent = text.slice(0, i); if (i >= text.length) end(); }, 30);
      textEl._finish = end; // un clic sur la bulle affiche tout le texte d'un coup
    });
  }

  /* Une étape : Cannelle parle, la caméra bouge, puis on attend « Suivant »
     ou un clic sur l'élément entouré (seul endroit cliquable). */
  async function step(n, total, o) {
    targetFn = o.target || null; clickable = !!o.until;
    stepEl.textContent = '';
    nextBtn.hidden = true; hintEl.hidden = true;
    show();
    root.classList.toggle('cwt-act', !!o.until);
    root.classList.toggle('cwt-blur', !!o.blur);
    if (o.prepare) await o.prepare();
    guide.querySelector('.cwt-bubble').onclick = e => { if (!e.target.closest('.cwt-next') && textEl._finish) textEl._finish(); };
    // La caméra et le texte démarrent ensemble.
    if (o.camera) syncSize();
    const text = typeof o.text === 'function' ? o.text() : o.text;
    // Le déplacement dure le temps que Cannelle parle (entre 1,1 s et 2,2 s) : les deux finissent ensemble.
    const moveMs = Math.max(1100, Math.min(2200, text.length / SPEED));
    currentCamera = o.camera || null;
    const goal = o.camera ? o.camera() : null;
    let avoid = goal?.avoid || null;
    if (!avoid) {
      // Si la page défile encore vers l'élément, on attend qu'il soit en place.
      for (let i = 0, prev = null; i < 12; i++) { const el = targetFn?.(); const b = visibleEl(el) ? el.getBoundingClientRect() : null; const k = b ? Math.round(b.left) + ':' + Math.round(b.top) : ''; if (k && k === prev) break; prev = k; await wait(110); }
    }
    if (!avoid) { const el = targetFn?.(); if (visibleEl(el)) { const b = el.getBoundingClientRect(); avoid = { l: b.left - 16, t: b.top - 16, r: b.right + 16, b: b.bottom + 16 }; } }
    replaces = 0;
    placeGuide(avoid, text);
    const move = goal ? cameraTo(goal, moveMs) : null;
    await Promise.all([say(text), move]);
    if (o.until) {
      hintEl.textContent = o.hint || 'Clique sur l’endroit entouré';
      hintEl.hidden = false;
      const started = Date.now();
      let seen = visibleEl(targetFn?.());
      // Si l'élément n'apparaît jamais (cas imprévu), on ne bloque pas : bouton Suivant.
      while (!(await o.until())) {
        seen = seen || visibleEl(targetFn?.());
        if (o.fallbackAfter && !seen && Date.now() - started > o.fallbackAfter) break;
        if (o.hideWhile?.()) hide(); else if (root.hidden) show();
        await wait(250);
      }
      hintEl.hidden = true;
      if (root.hidden) show();
      if (!(await o.until())) {
        targetFn = null; nextBtn.textContent = 'Suivant'; nextBtn.hidden = false;
        await new Promise(r => { nextBtn.onclick = r; });
        if (o.rescue) { o.rescue(); await wait(700); }
      }
    } else if (o.auto) {
      await wait(reduced() ? 50 : 500);
    } else {
      nextBtn.textContent = o.button || 'Suivant'; nextBtn.hidden = false; nextBtn.focus({ preventScroll: true });
      await new Promise(r => { nextBtn.onclick = r; });
    }
  }

  let resizeTimer = 0;
  addEventListener('resize', () => {
    if (!running || !currentCamera) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (!running || !currentCamera || !pageActive('accueil')) return; syncSize(); const g = currentCamera(); if (g) cameraTo(g, 400); }, 220);
  });
  const pageActive = id => document.getElementById(id)?.classList.contains('active');
  const ownedCount = () => { try { return window.CannelleAlbum.cards().filter(c => c.owned).length; } catch (_) { return 0; } };
  const blocking = () => { try { return !!window.CannelleUI.blockingOverlay(); } catch (_) { return false; } };
  const pseudo = () => { try { return JSON.parse(raw('cannelleAccount') || '{}').pseudo || ''; } catch (_) { return ''; } };
  const goMap = () => { if (!pageActive('accueil')) window.CannelleUI?.navigate?.('accueil'); };
  // Sur la carte, l'onglet « La carte » ; sur les autres pages, le logo (seul visible).
  const mapTab = () => { const t = $('[data-cw-tab="carte"]'); return visibleEl(t) ? t : $('#site-nav .logo'); };
  const backText = () => visibleEl($('[data-cw-tab="carte"]')) ? '' : ' Clique sur le logo en haut à gauche : il te ramène toujours à la carte.';
  // En haut de page, la barre des onglets est dépliée : l'onglet « La carte » est visible.
  async function topOfPage() { scrollTo({ top: 0, behavior: 'auto' }); await wait(350); }

  let running = false;
  async function run() {
    if (running) return; running = true;
    window.cannelleTutorialRunning = true;
    setRaw(KEY, 'running');
    document.documentElement.classList.remove('cwt-first-run');
    goMap(); await wait(300);
    syncSize();
    if (!root) build();
    hideDog(true); keepInside(); dogOut = false;
    const keeper = setInterval(() => { if (!dogOut) keepInside(); }, 400);
    document.documentElement.classList.add('cwt-busy');
    let cardsBefore = ownedCount(), viaAlbumButton = false;
    const steps = [
      { camera: fitGoal, text: () => `Coucou${pseudo() ? ' ' + pseudo() : ''} ! Moi, c’est Cannelle. Bienvenue dans mon monde ! Suis-moi, je vais te faire visiter.`, button: 'C’est parti !' },
      { camera: fitGoal, text: 'Voici la carte de Cannelle World. Chaque bâtiment est une partie du site : il suffit de cliquer dessus pour y entrer.' },
      { camera: () => lookAtBuilding('roue'), target: buildingTarget('roue'), text: 'On commence par le plus important : la Grande Roue ! Clique dessus.', until: async () => pageActive('tirage'), fallbackAfter: 6000, rescue: () => window.CannelleUI?.navigate?.('tirage') },
      { target: () => $('#tg-free-btn'), prepare: async () => { if (!pageActive('tirage')) { window.CannelleUI?.navigate?.('tirage'); await wait(600); } cardsBefore = ownedCount(); for (let i = 0; i < 20 && !visibleEl($('#tg-free-btn')); i++) await wait(150); $('#tg-free-btn')?.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); await wait(400); },
        text: 'Chaque jour, un booster gratuit t’attend ici, avec une carte que tu n’as pas encore. Ouvre ton tout premier !',
        hint: 'Ouvre ton booster', until: async () => ownedCount() > cardsBefore && !blocking(), hideWhile: () => blocking() || (ownedCount() > cardsBefore), fallbackAfter: 5000 },
      // Après la révélation, « Voir mon album » mène directement à l'album : on saute alors le détour par la carte.
      { skipIf: () => pageActive('album'), target: mapTab, prepare: topOfPage, text: () => 'Bravo, ta toute première carte ! Elle est rangée dans ton album, au Musée. Retournons sur la carte pour y aller.' + backText(), until: async () => pageActive('accueil'), fallbackAfter: 6000, rescue: goMap },
      { skipIf: () => pageActive('album'), camera: () => lookAtBuilding('musee'), target: buildingTarget('musee'), text: 'Le Musée, c’est là que se trouve ton album. Clique dessus !', until: async () => pageActive('album'), fallbackAfter: 6000, rescue: () => window.CannelleUI?.navigate?.('album') },
      { target: () => [...document.querySelectorAll('.alx-grid > *')].find(e => !e.hasAttribute('data-al-craft') && visibleEl(e)) || $('.alx-grid'),
        prepare: async () => { await wait(700); const t = [...document.querySelectorAll('.alx-grid > *')].find(e => !e.hasAttribute('data-al-craft') && visibleEl(e)); t?.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); await wait(500); },
        text: () => (viaAlbumButton ? 'Bravo, ta toute première carte ! ' : '') + 'Voici ton album : 136 cartes à collectionner, des communes aux légendaires. Si tu tombes sur un doublon, il se transforme en fragments : à l’atelier, ils servent à fabriquer les cartes qui te manquent. Et avec tes cartes, tu pourras m’affronter dans l’Arène !' },
      { target: mapTab, prepare: topOfPage, text: () => 'On retourne sur la carte ? J’ai encore plein de choses à te montrer.' + backText(), until: async () => pageActive('accueil'), fallbackAfter: 6000, rescue: goMap },
      { camera: () => lookAtBuilding('stade'), target: buildingTarget('stade'), text: 'La Salle de sport, c’est là que t’attendent tes défis : ceux du jour, celui de la semaine, et les défis permanents. Ils rapportent des Nuggets… et parfois des boosters !' },
      { camera: () => lookAtBuilding('arcade'), target: buildingTarget('arcade'), text: 'L’Arcade et ses mini-jeux : le Morpion, Nuggets Blast et le Triomino. Essaie donc de me battre… si tu y arrives !' },
      { camera: () => lookAtBuilding('ecole'), target: buildingTarget('ecole'), text: 'L’École et son quiz : quatre grands thèmes, un examen final… et une question du jour, tous les jours.' },
      { camera: () => lookAtBuilding('maison'), target: buildingTarget('maison'), text: 'Et ici, c’est ma maison ! Elle est pleine d’objets cachés à retrouver.' },
      { camera: fitGoal, cameraMs: 1600, text: 'Il te reste encore la Mairie et ses pétitions, le Kiosque à journaux, la Boutique, le Cinéma, et la Parabole avec mon réseau… Je te laisse les découvrir !' },
      { camera: () => lookAtBuilding('casino'), target: buildingTarget('casino'), text: 'Et ça… c’est ma vieille cabane. Elle est fermée à clé, et la clé, je la garde bien cachée. Elle sera à toi le jour où tu auras terminé tout Cannelle World.' },
      { camera: fitGoal, blur: true, target: () => $('#ng-counter'), text: 'Ici, ce sont tes Nuggets, la monnaie de Cannelle World. Tu en gagnes en jouant, et tu les dépenses pour faire grandir ta ville, à la boutique ou pour des boosters.' },
      { blur: true, target: () => $('.msg-fab'), text: 'Ici arrivent mes messages. Lis-les bien : il y a parfois des cadeaux dedans !' },
      { blur: true, target: () => $('.ps-fab'), text: 'Et là, c’est ton espace : ton profil, tes paramètres, et le centre d’aide si tu te poses une question. Ta progression s’enregistre toute seule, pas d’inquiétude.' },
    ];
    try {
      let shown = 0;
      for (const s of steps) {
        if (s.skipIf?.()) { viaAlbumButton = true; continue; }
        await step(++shown, 0, s);
      }
      // Final : Cannelle sort de sa maison, s'assoit et nous regarde.
      goMap(); await wait(250);
      const home = () => { const box = outline('maison'), a = dogActor(), C = window.CannelleLandCore, m = building('maison')?.item;
        if (!box) return fitGoal();
        // La maison et le seuil où Cannelle va s'asseoir.
        const door = m && C?.doorPoint ? C.doorPoint(scene(), m) : null;
        const bottom = Math.max(box.y + box.height, door ? door[1] + 12 : 0);
        return frameBox({ ...box, height: bottom - box.y }, .62, .5, 3.2); };
      await step(++shown, 0, { camera: home, text: 'Oh, tiens ! On dirait que quelqu’un arrive…', auto: true });
      await dogComesOut();
      await wait(reduced() ? 50 : 1400);
      await step(++shown, 0, { camera: home, text: 'C’est moi, en vrai ! Enfin… sans mon costume de prof. À partir de maintenant, je me promènerai sur la carte, et parfois, je t’attendrai avec un petit cadeau.' });
      await step(++shown, 0, { camera: home, text: 'Occupe-toi bien de moi : clique sur moi pour me donner à manger et à boire. Je serai là tout au long de ton aventure… et je te réserve quelques surprises. Reste attentive !' });
      await step(++shown, 0, { camera: fitGoal, text: 'Voilà, tu sais tout ! Maintenant, à toi de jouer.', button: 'Terminer la visite' });
    } finally {
      root?.classList.remove('cwt-clear', 'cwt-blur'); guide?.classList.remove('right', 'top');
      clearInterval(keeper); dogOut = true;
      hide(); hideDog(false); dogFree();
      document.documentElement.classList.remove('cwt-busy');
      marked?.classList?.remove('cwt-target'); marked = null;
      { const R = renderer(); if (R) { delete R.zoomLimit; delete R.tutoMarge; } }
      { const a = dogActor(); if (a?.visit?.tutorial) delete a.visit; }
      setRaw(KEY, 'done');
      running = false;
      window.cannelleTutorialRunning = false;
    }
  }

  /* ---------- Démarrage ---------- */
  function ready() {
    if (!raw('cannelleAccount')) return false;
    const ac = document.getElementById('ac-overlay');
    if (ac && getComputedStyle(ac).display !== 'none' && ac.getClientRects().length) return false;
    if (document.getElementById('cl-loader')) return false;
    if (!renderer() || !scene()) return false;
    return !document.hidden;
  }
  function arm() {
    window.cannelleTutorialRunning = true; // le quiz du jour et les messages attendront
    // Dès que la carte existe, Cannelle reste chez lui : on ne le voit jamais avant la fin de la visite.
    const hold = setInterval(() => { if (renderer()) { hideDog(true); keepInside(); } if (running || state === 'done') clearInterval(hold); }, 100);
    const timer = setInterval(() => { if (ready()) { clearInterval(timer); setTimeout(run, 500); } }, 400);
  }
  if (state !== 'done') {
    if (firstRun || state === 'running') arm();
    else setRaw(KEY, 'done'); // joueuse qui avait déjà un compte : pas de tutoriel
  }

  // Mode Créateur : relancer le tutoriel pour le tester.
  function installCreatorButton() {
    const panel = document.getElementById('cr-panel');
    if (!panel || panel.querySelector('[data-cwt-replay]')) return;
    const host = panel.querySelector('.cr-mini-btn')?.parentElement || panel;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cr-mini-btn'; b.dataset.cwtReplay = ''; b.textContent = 'Rejouer le tutoriel';
    b.onclick = () => { panel.querySelector('#cr-panel-close')?.click(); setTimeout(() => { if (!running) run(); }, 300); };
    host.append(b);
  }
  document.addEventListener('click', e => { if (e.target.closest?.('#cr-fab')) setTimeout(installCreatorButton, 50); });

  window.CannelleTutoriel = { start: () => { if (!running) run(); }, running: () => running,
    // pour les tests : cadrer un bâtiment comme pendant la visite
    _voir: (type, sortie) => { const box = outline(type); if (!box) return null; const g = sortie ? frameBox({ ...box, height: box.height + 14 }, .62, .5, 3.2) : lookAtBuilding(type); cameraTo(g, 300); return g; } };
})();
