/* Cadeaux de Cannelle sur la carte.
   - 1 à 2 fois par semaine, à un moment tiré au hasard, Cannelle s'assoit avec un cadeau
     devant lui. Kira clique dessus pour l'ouvrir : surtout des Nuggets, parfois un booster.
     Un cadeau raté n'est pas perdu : il attend la prochaine visite (un seul à la fois).
   - Au 100 % : le chibi l'annonce, puis Cannelle attend avec un cadeau doré qui contient
     la clé de la cabane (land-decorations.js). Rien n'est forcé ensuite.
   Images : images/vie-carte/cadeau.webp, cadeau-dore.webp, cle-cabane.webp. */
(function () {
  'use strict';
  const KEY = 'cannelleCadeauxCarte';
  const ANNONCE = 'cannelleCentPourCentAnnonce';
  const IMG = 'images/vie-carte/';
  const DAY = 86400000, WEEK = 7 * DAY;

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
  const write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Tirage reproductible : la même partie donne toujours les mêmes cadeaux aux mêmes moments.
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function state() {
    let s = read();
    if (!s || !Number.isFinite(s.start)) {
      s = { start: Date.now(), seed: Math.floor(Math.random() * 1e9), got: [] };
      write(s);
    }
    if (!Array.isArray(s.got)) s.got = [];
    return s;
  }
  // Cadeaux envoyés par Louis depuis son tableau de bord (Firebase) : Cannelle les apporte comme un cadeau normal.
  const DIST = 'cannelleCadeauxDistants';
  const distants = () => { try { const l = JSON.parse(raw(DIST) || '[]'); return Array.isArray(l) ? l : []; } catch (_) { return []; } };
  const setDistants = l => { try { localStorage.setItem(DIST, JSON.stringify(l)); } catch (_) {} };
  function fb() {
    const c = window.CANNELLE_SUIVI_FIREBASE;
    if (!c || !c.url) return null;
    return { base: String(c.url).replace(/\/$/, '') + '/cadeaux/' + encodeURIComponent(c.joueur || 'kira'), auth: c.secret ? '?auth=' + encodeURIComponent(c.secret) : '' };
  }
  function signaler(fid, obj) {
    const f = fb(); if (!f) return;
    try { fetch(f.base + '/' + encodeURIComponent(fid) + '.json' + f.auth, { method: 'PATCH', body: JSON.stringify(obj) }).catch(() => {}); } catch (_) {}
  }
  let pollEnCours = false;
  async function relever() {
    const f = fb(); if (!f || pollEnCours || document.hidden) return;
    pollEnCours = true;
    try {
      const r = await fetch(f.base + '.json' + f.auth, { cache: 'no-store' });
      if (!r.ok) return;
      const d = (await r.json()) || {}, l = distants(), s = state();
      let change = false;
      for (const [fid, v] of Object.entries(d)) {
        if (!v || typeof v !== 'object') continue;
        const id = 'louis-' + fid;
        if (s.got.includes(id)) { if (!v.ouvertA) signaler(fid, { ouvertA: Date.now() }); continue; }
        if (v.ouvertA || v.annule || l.some(x => x.id === id)) continue;
        const n = Math.round(Number(v.montant));
        if (!Number.isFinite(n) || n < 1) continue;
        l.push({ id, fid, n: Math.min(n, 5000), at: Date.now() });
        change = true;
        if (!v.recuA) signaler(fid, { recuA: Date.now() });
      }
      // Annulé par Louis avant que Cannelle ne l'apporte : on le retire.
      const restants = l.filter(x => d[x.fid] && !d[x.fid].annule);
      if (restants.length !== l.length) change = true;
      if (change) { setDistants(restants); lastCheck = 0; }
    } catch (_) { /* hors ligne : on réessaiera */ }
    finally { pollEnCours = false; }
  }

  // Semaines comptées à partir du lundi qui précède la première visite.
  function monday(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); const k = (d.getDay() + 6) % 7; return d.getTime() - k * DAY; }
  function slotsOfWeek(s, w) {
    const r = rng(s.seed + w * 7919), base = monday(s.start) + w * WEEK;
    const n = r() < .55 ? 1 : 2, days = [];
    while (days.length < n) { const d = Math.floor(r() * 7); if (!days.includes(d)) days.push(d); }
    return days.sort((a, b) => a - b).map((d, k) => {
      const at = base + d * DAY + Math.round((10 + r() * 11) * 3600000);
      return { id: 'w' + w + '-' + k, at, gift: reward(s.seed, w, k) };
    });
  }
  // Contenu : surtout des Nuggets.
  function reward(seed, w, k) {
    const r = rng(seed ^ (w * 104729 + k * 1299709))();
    if (r < .62) return { type: 'nuggets', n: 30 + 5 * Math.floor(rng(seed + w * 31 + k)() * 11) }; // 30 à 80
    if (r < .86) return { type: 'nuggets', n: 100 + 25 * Math.floor(rng(seed + w * 37 + k)() * 3) }; // 100 à 150
    if (r < .96) return { type: 'booster', n: 1 };
    return { type: 'nuggets', n: 250 }; // gros lot, rare
  }
  function pending() {
    const s = state(), t = Date.now(), from = s.start + 36 * 3600000; // jamais dans les 36 premières heures
    const weeks = Math.floor((monday(t) - monday(s.start)) / WEEK);
    for (let w = 0; w <= weeks; w++) for (const slot of slotsOfWeek(s, w)) {
      if (slot.at <= t && slot.at >= from && !s.got.includes(slot.id)) return slot;
    }
    return null;
  }
  function cabaneState() { try { return window.CannelleCabane?.state?.() || raw('cannelleCabaneCaveV1') || 'locked'; } catch (_) { return 'locked'; } }
  // Le cadeau doré de la clé passe avant tout, une fois le chibi passé.
  // Le bon offert par Louis : un cadeau doré spécial, une seule fois, BON_JOURS jours après le début.
  const BON_JOURS = 21;
  function bonDue() { const st = state(); return !st.got.includes('bon-beaute') && (raw('cannelleBonTest') === '1' || Date.now() >= st.start + BON_JOURS * DAY + ((Number((()=>{try{return localStorage.getItem('cannelleJoursAbsents')}catch(_){return 0}})())||0)*864e5)); }
  function current() {
    if (cabaneState() === 'ready' && raw(ANNONCE) === '1') return { id: 'cle', gold: true };
    if (bonDue()) return { id: 'bon-beaute', gold: true, bon: true };
    const dist = distants()[0];
    if (dist) return { id: dist.id, fid: dist.fid, distant: true, recu: dist.at, gift: { type: 'nuggets', n: dist.n } };
    if (window.cannelleTestCadeau) return window.cannelleTestCadeau;
    return pending();
  }

  /* ---------- Styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
.cg-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2}
.cg-layer button.cg-gift{position:absolute;left:0;top:0;width:var(--s,48px)!important;height:var(--s,48px)!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;background:none!important;box-shadow:none!important;border-radius:0!important;cursor:pointer;pointer-events:auto;transform-origin:50% 100%;will-change:transform}
.cg-gift img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 6px 6px rgba(30,18,8,.35));animation:cgHop 2.2s ease-in-out infinite;transform-origin:50% 100%}
.cg-gift::before{content:'';position:absolute;left:50%;bottom:-6%;width:70%;height:14%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(rgba(0,0,0,.28),transparent 70%)}
.cg-gift::after{content:'';position:absolute;inset:-35%;border-radius:50%;background:radial-gradient(rgba(255,226,140,.55),rgba(255,226,140,0) 62%);z-index:-1;animation:cgGlow 2.2s ease-in-out infinite}
.cg-gift.gold::after{background:radial-gradient(rgba(255,214,90,.85),rgba(255,214,90,0) 64%)}
.cg-gift:hover img,.cg-gift:focus-visible img{animation:cgWiggle .5s ease-in-out infinite}
.cg-gift:focus-visible{outline:3px solid #ffd27a;outline-offset:6px;border-radius:12px}
.cg-gift.open img{animation:cgOpen .55s ease-in forwards}
.cg-gift .cg-spark{position:absolute;width:7px;height:7px;border-radius:50%;background:#fff6c8;box-shadow:0 0 8px #ffd56a;opacity:0;animation:cgSpark 2.4s ease-in-out infinite}
.cg-burst{position:absolute;left:0;top:0;pointer-events:none;font:900 20px/1 Nunito,system-ui,sans-serif;color:#fff;text-shadow:0 2px 0 #b8741f,0 6px 14px rgba(0,0,0,.35);white-space:nowrap;transform:translate(-50%,-100%);animation:cgUp 1.6s ease-out forwards}
@keyframes cgHop{0%,62%,100%{transform:translateY(0) scale(1)}70%{transform:translateY(-14%) scale(1.04,.96)}78%{transform:translateY(0) scale(1.06,.94)}86%{transform:translateY(-5%)}}
@keyframes cgWiggle{0%,100%{transform:rotate(0)}25%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}}
@keyframes cgOpen{40%{transform:scale(1.25,.85)}100%{transform:scale(1.6);opacity:0}}
@keyframes cgGlow{0%,100%{opacity:.55;transform:scale(.92)}50%{opacity:1;transform:scale(1.05)}}
@keyframes cgSpark{0%,100%{opacity:0;transform:scale(.4)}40%{opacity:1;transform:scale(1)}70%{opacity:0;transform:translateY(-10px) scale(.6)}}
@keyframes cgUp{0%{opacity:0;transform:translate(-50%,-60%) scale(.7)}18%{opacity:1;transform:translate(-50%,-100%) scale(1.08)}100%{opacity:0;transform:translate(-50%,-260%) scale(1)}}
.cg-chibi{position:fixed;left:26px;bottom:22px;z-index:2147470000;display:flex;align-items:flex-end;gap:6px;max-width:min(640px,calc(100vw - 52px));font-family:Nunito,system-ui,sans-serif;animation:cgIn .45s cubic-bezier(.2,.9,.3,1.2)}
@keyframes cgIn{from{transform:translateY(30px);opacity:0}}
.cg-chibi img{width:160px;height:160px;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}
.cg-chibi .cg-b{margin-bottom:54px;background:#fffaf1;color:#3a2a1e;border:2px solid #e8c06a;border-radius:20px;padding:16px 20px 14px;box-shadow:0 18px 44px rgba(0,0,0,.4)}
.cg-chibi .cg-b b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#c97b3d;margin-bottom:4px}
.cg-chibi .cg-b p{margin:0;font-size:16px;line-height:1.5;font-weight:600}
.cg-chibi .cg-acts{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
.cg-chibi button,.cg-key button{border:0;border-radius:999px;padding:10px 20px;background:linear-gradient(135deg,#e39a4f,#c46f2c);color:#fff;font:800 15px Nunito,system-ui,sans-serif;cursor:pointer}
.cg-key{position:fixed;inset:0;margin:auto;height:fit-content;width:min(400px,calc(100vw - 32px));border:0;border-radius:26px;padding:26px 26px 22px;background:radial-gradient(circle at 50% 18%,#fff6db,#fffaf2 60%);color:#3a2a1e;text-align:center;font-family:Nunito,system-ui,sans-serif;box-shadow:0 30px 80px rgba(30,18,8,.5)}
.cg-key.cg-bon{width:min(460px,calc(100vw - 32px))}.cg-key.cg-bon img{width:min(360px,80vw);height:auto;max-height:240px;animation:none;border-radius:14px}
.cg-key::backdrop{background:rgba(22,13,8,.6)}
.cg-key img{width:190px;height:190px;object-fit:contain;filter:drop-shadow(0 12px 20px rgba(160,110,20,.45));animation:cgKey 3s ease-in-out infinite}
@keyframes cgIn{from{opacity:0}to{opacity:1}}
.cg-layer button.cg-gift.cg-in{animation:cgIn .7s ease-out both}
@keyframes cgKey{0%,100%{transform:rotate(-6deg) translateY(0)}50%{transform:rotate(6deg) translateY(-6px)}}
.cg-key h3{font:700 1.45rem/1.25 'Playfair Display',Georgia,serif;margin:12px 0 8px}
.cg-key p{margin:0 0 18px;color:#7a5c44;line-height:1.5}
@media (max-height:720px){.cg-chibi img{width:128px;height:128px}.cg-chibi .cg-b{margin-bottom:40px}.cg-chibi .cg-b p{font-size:15px}}
@media (prefers-reduced-motion: reduce){.cg-gift img,.cg-gift::after,.cg-gift .cg-spark,.cg-key img{animation:none}.cg-burst{animation-duration:.01s}}
`;
  document.head.append(css);

  /* ---------- Sur la carte ---------- */
  let layer = null, shown = null; // shown = { slot, el, x, y, k }
  function ensureLayer(R) {
    const host = R.canvas?.parentElement; if (!host) return null;
    if (!layer || !layer.isConnected) {
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      layer = document.createElement('div'); layer.className = 'cg-layer';
      R.canvas.after(layer);
    }
    return layer;
  }
  const dog = R => R.life?.actors?.get?.('cannelle') || null;
  const Care = () => window.CannelleCare;
  // Résultat gardé 250 ms : chercher les fenêtres ouvertes à chaque image coûtait cher.
  let quietAt = 0, quietValue = false;
  function quiet() {
    const t = performance.now();
    if (t - quietAt < 250) return quietValue;
    quietAt = t; quietValue = quietNow();
    return quietValue;
  }
  function quietNow() {
    if (window.cannelleTutorialRunning || document.hidden || !onMap()) return true;
    try { if (window.CannelleUI?.blockingOverlay?.()) return true; } catch (_) {}
    return false;
  }
  // Cannelle reste assis à côté de son cadeau tant qu'il n'est pas ouvert.
  // Il se tourne vers nous, s'assoit et halète (langue tirée) jusqu'à ce qu'on prenne le cadeau.
  function hold(a) {
    if (!a || !Care()?.attend) return;
    const first = !a.attention;
    if (first && ['sit', 'pantSit', 'scratchSit', 'yawn'].includes(a.routineBrain?.active?.key)) Care().sitDown?.(a); // déjà assis : il le reste
    if (first) Care().attend(a, 1e7);
    if (a.attention && !a.attention.session) {
      a.attention.remaining = 1e7; a.attention.idleState = 'pantSit'; a.activity = 'Garde un cadeau pour toi';
      if (first) { if (window.CannelleCare?.sitDown) window.CannelleCare.sitDown(a, 0); else { a.row = 0; a.state = 'sitDown'; a.elapsed = 0; a.attention.actionRemaining = 0.66; } }
      else if (a.attention.actionRemaining <= 0 && (a.state !== 'pantSit' || a.row !== 0)) { a.row = 0; a.state = 'pantSit'; } // toujours assis face à nous, à côté du cadeau
    }
  }
  function letGo(a) {
    if (a?.attention && !a.attention.session) a.attention.remaining = 0; // la promenade reprend
  }
  function place(R, a, slot) {
    if (!ensureLayer(R)) return;
    const s = R.getScene?.(), k = window.CannelleLandCore?.depthScale?.(s, a.y) || 1;
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'cg-gift cg-in' + (slot.gold ? ' gold' : '');
    el.setAttribute('aria-label', slot.gold ? 'Ouvrir le cadeau doré de Cannelle' : 'Ouvrir le cadeau de Cannelle');
    el.innerHTML = `<img src="${IMG}${slot.gold ? 'cadeau-dore' : 'cadeau'}.webp" alt="">` +
      [[8, 12, 0], [82, 30, .8], [20, 70, 1.5], [76, 82, 2]].map(([l, t, d]) => `<span class="cg-spark" style="left:${l}%;top:${t}%;animation-delay:${d}s"></span>`).join('');
    el.addEventListener('click', e => { e.stopPropagation(); openGift(); });
    el.addEventListener('pointerdown', e => e.stopPropagation());
    layer.append(el);
    // Posé juste devant ses pattes, un peu sur le côté pour ne pas le cacher.
    // …sur une place vraiment libre (pas sur une déco ou un bâtiment que Kira aurait posé là).
    const E = window.CannelleEspace, gw = (slot.gold ? 30 : 26) * k;
    let spot = { x: a.x + 30 * k, y: a.y + 6 * k };
    if (E) for (const [dx, dy] of [[30, 6], [-30, 6], [0, 26], [34, -10], [-34, -10], [44, 20], [-44, 20]]) { if (E.libre(R, a.x + dx * k, a.y + dy * k, gw, gw)) { spot = { x: a.x + dx * k, y: a.y + dy * k }; break; } }
    E?.occuper('cadeau', spot.x, spot.y, gw, gw);
    shown = { slot, el, x: spot.x, y: spot.y, k };
    hold(a); position(R);
  }
  function position(R) {
    if (!shown) return;
    const c = R.camera, z = c.zoom || 1;
    // Un peu plus petit que Cannelle, quel que soit le zoom.
    const size = Math.max(24, Math.min(84, (shown.slot.gold ? 30 : 26) * shown.k * z + 6));
    const x = c.x + shown.x * z, y = c.y + shown.y * z;
    shown.el.style.setProperty('--s', size + 'px');
    shown.el.style.transform = `translate(${x - size / 2}px,${y - size}px)`;
    shown.el.style.visibility = x < -size || x > R.w + size || y < 0 || y > R.h + size ? 'hidden' : '';
  }
  function unplace() { shown?.el.remove(); shown = null; window.CannelleEspace?.liberer('cadeau'); }

  function burst(text) {
    const R = renderer(); if (!R || !shown || !layer) return;
    const c = R.camera, z = c.zoom || 1, b = document.createElement('div');
    b.className = 'cg-burst'; b.textContent = text;
    b.style.left = (c.x + shown.x * z) + 'px'; b.style.top = (c.y + shown.y * z - 40) + 'px';
    layer.append(b); setTimeout(() => b.remove(), 1700);
  }
  let opening = false; const opened = new Set();
  function openGift() {
    if (!shown || opening) return;
    opening = true;
    const { slot, el } = shown, R = renderer(), a = R && dog(R);
    el.classList.add('open'); el.disabled = true;
    setTimeout(() => {
      if (slot.bon) { const st = state(); if (!st.got.includes('bon-beaute')) { st.got.push('bon-beaute'); write(st); } try { localStorage.removeItem('cannelleBonTest'); } catch (_) {} opened.add(slot.id); cached = null; lastCheck = 0; unplace(); letGo(a); opening = false; bonReveal(); return; }
      if (slot.gold) { opened.add(slot.id); cached = null; lastCheck = 0; unplace(); letGo(a); opening = false; keyReveal(); return; }
      const g = slot.gift || { type: 'nuggets', n: 50 };
      if (g.type === 'booster') { window.cannelleGiveBoosters?.(g.n, 'Cadeau de Cannelle'); burst('+1 booster !'); }
      else { window.cannelleEarnNuggets?.(g.n, 'cadeau de Cannelle'); burst('+' + g.n + ' Nuggets'); }
      if (window.cannelleTestCadeau === slot) window.cannelleTestCadeau = null;
      else { const s = state(); if (!s.got.includes(slot.id)) { s.got.push(slot.id); s.got = s.got.slice(-200); write(s); } }
      if (slot.distant) { setDistants(distants().filter(x => x.id !== slot.id)); signaler(slot.fid, { ouvertA: Date.now() }); }
      // Le cadeau ne revient pas : on oublie tout de suite ce créneau.
      opened.add(slot.id); cached = null; lastCheck = 0;
      setTimeout(() => { unplace(); letGo(a); opening = false; }, reduced() ? 50 : 450);
    }, reduced() ? 30 : 480);
  }
  // Le bon : une carte cadeau à garder (date d’ouverture notée dans cannelleBonBeaute).
  function bonReveal() {
    try { localStorage.setItem('cannelleBonBeaute', JSON.stringify({ at: Date.now() })); } catch (_) {}
    try{window.CannelleSouvenirs?.ajouter('bon-beaute');}catch(_){}
    const d = document.createElement('dialog');
    d.className = 'cg-key cg-bon';
    d.innerHTML = `<img src="images/cadeaux/bon-beaute.webp" alt="Le bon beauté" onerror="this.style.display='none'"><h3>Un bon rien que pour toi</h3>
      <p>Cannelle l’a gardé dans sa gueule toute la journée sans le mâchouiller (presque). C’est un <b>bon pour une intervention esthétique de ton choix</b>, offert par Cannelle : une petite retouche du nez, une injection pour l’arcade sourcilière… c’est toi qui décides.</p>
      <p>Pour en profiter, prends ce bon en photo (ou fais une capture d’écran) : c’est ta preuve. Envoie-la par mail à <a href="mailto:cannelleworld@gmail.com?subject=Mon%20bon%20esth%C3%A9tique" style="color:inherit;font-weight:800">cannelleworld@gmail.com</a>, en écrivant ce que tu as choisi.</p>
      <p>Tu ne retrouves plus l’adresse ? C’est très facile : clique sur ton profil en haut à droite, puis sur « Aide et contact ». Le formulaire de contact est dans le centre d’aide.</p>
      <button type="button">Je le garde précieusement</button>`;
    document.body.append(d);
    const done = () => { d.close(); d.remove(); };
    d.querySelector('button').onclick = done;
    d.addEventListener('cancel', e => { e.preventDefault(); done(); });
    d.showModal(); d.querySelector('button').focus();
  }
  function keyReveal() {
    try { window.CannelleSouvenirs?.ajouter?.('cle-cabane'); } catch (_) {}
    const d = document.createElement('dialog');
    d.className = 'cg-key';
    d.innerHTML = `<img src="${IMG}cle-cabane.webp" alt="La clé de la vieille cabane"><h3>La clé de la vieille cabane !</h3>
      <p>Cannelle te l’a gardée bien au chaud. Elle est à toi maintenant : la vieille cabane t’attend, quand tu veux.</p>
      <button type="button">Prendre la clé</button>`;
    document.body.append(d);
    const done = () => { window.CannelleCabane?.giveKey?.(); d.close(); d.remove(); };
    d.querySelector('button').onclick = done;
    d.addEventListener('cancel', e => { e.preventDefault(); done(); });
    d.showModal(); d.querySelector('button').focus();
  }

  /* ---------- Le chibi des 100 % ---------- */
  function pseudo() { try { return JSON.parse(raw('cannelleAccount') || '{}').pseudo || ''; } catch (_) { return ''; } }
  function chibi(text, label, after) {
    document.querySelector('.cg-chibi')?.remove();
    const box = document.createElement('div');
    box.className = 'cg-chibi'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Message de Cannelle');
    box.dataset.cannelleDialog = '';
    box.innerHTML = `<img src="images/quiz/chibi-professeur.webp" alt="Cannelle"><div class="cg-b"><b>Cannelle</b><p>${esc(text)}</p><div class="cg-acts"><button type="button">${esc(label)}</button></div></div>`;
    box.querySelector('button').onclick = () => { box.remove(); after?.(); };
    document.body.append(box);
    box.querySelector('button').focus({ preventScroll: true });
  }
  let announcing = false;
  function announce() {
    if (announcing || cabaneState() !== 'ready' || raw(ANNONCE) === '1') return;
    const enqueue = window.CannelleUI?.enqueue; if (!enqueue) return;
    announcing = true;
    enqueue({ key: 'cent-pour-cent', priority: 95, duration: 4000, valid: () => cabaneState() === 'ready' && raw(ANNONCE) !== '1', show: () => {
      announcing = false;
      try { localStorage.setItem(ANNONCE, '1'); } catch (_) {}
      const p = pseudo();
      // À la fermeture, Cannelle file chez lui chercher le cadeau doré : il ressort avec.
      chibi(`${p ? p + ', tu' : 'Tu'} as terminé Cannelle World à 100 % ! Je n’en reviens pas… Personne n’était allé aussi loin. Pour te remercier, Cannelle t’a préparé une toute petite surprise. Ouvre l’œil sur la carte !`, 'Merci Cannelle !', () => {
        const R = renderer(), home = R?.getScene?.()?.items.find(i => i.type === 'maison');
        if (home) { fetchGold = home.id; window.CannelleEntrees?.goInside?.(home.id); }
      });
    } });
  }

  /* ---------- Boucle ---------- */
  let lastCheck = 0, cached = null, lastPlaceTry = 0, exitAt = -1e9, fetchGold = null, sortieManquee = false;
  // Un cadeau, ça s'offre de bon cœur : s'il n'est pas assez heureux (ou s'il boude), il le garde pour plus tard.
  // Le cadeau n'est pas perdu : il l'offrira dès qu'on se sera occupé de lui. (La clé et le bon doré ne dépendent pas de son humeur.)
  function genereux(slot, a) {
    if (slot.gold || slot.distant || slot === window.cannelleTestCadeau) return true;
    return (a.joy ?? 60) >= 50 && !a.__boude;
  }
  function offScreen(R, a) {
    const c = R.camera, z = c.zoom || 1, x = c.x + a.x * z, y = c.y + a.y * z;
    return x < -40 || x > R.w + 40 || y < -20 || y > R.h + 80;
  }
  function tick() {
    const R = renderer(), t = performance.now();
    if (R) {
      if (t - lastCheck > 2000) { lastCheck = t; cached = current(); announce(); }
      const a = dog(R), slot = cached;
      if (shown && (!slot || slot.id !== shown.slot.id) && !opening) { letGo(a); unplace(); }
      if (shown && !opening) {
        // Cannelle est parti (visite, porté, nuit…) : le cadeau revient plus tard.
        const away = !a || a.visit || Math.hypot(a.x - shown.x, a.y - shown.y) > 90;
        if (away || !onMap()) { unplace(); }
        else { if (!quiet()) hold(a); position(R); }
      } else if (slot && a && genereux(slot, a) && !opened.has(slot.id) && !quiet() && !a.visit && !R.carePetting && !a.attention && !a.carried && t - lastPlaceTry > 1500 && (t - exitAt < 1500 || (slot.gold && sortieManquee) || offScreen(R, a) || slot === window.cannelleTestCadeau || (slot.distant && Date.now() - slot.recu > 60000) || (slot.bon && raw('cannelleBonTest') === '1'))) {
        // Le cadeau n'apparaît jamais sous nos yeux : Cannelle sort d'un bâtiment avec,
        // ou on le retrouve assis avec quand il était hors de l'écran.
        lastPlaceTry = t; sortieManquee = false;
        place(R, a, slot);
      }
      if (a?.visit?.phase === 'exit') { exitAt = t; // Une fenêtre était ouverte pile à sa sortie : le cadeau doré arrive dès qu'elle se ferme.
        if (slot?.gold && !shown && quiet()) sortieManquee = true; }
      // Il est juste allé chercher le cadeau doré : il ressort vite.
      if (fetchGold && a?.visit?.itemId === fetchGold && a.visit.phase === 'inside') { a.visit.duration = Math.min(a.visit.duration || 0, (a.visit.time || 0) + 2.5); fetchGold = null; }
    }
    requestAnimationFrame(tick);
  }
  function start() {
    if (raw('cannelleTutorielV1') !== 'done' && !window.cannelleTutorialRunning) { setTimeout(start, 4000); return; }
    state();
    ['cadeau', 'cadeau-dore', 'cle-cabane'].forEach(n => { const i = new Image(); i.src = IMG + n + '.webp'; });
    requestAnimationFrame(tick);
    relever(); setInterval(relever, 20000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) relever(); });
  }
  addEventListener('cannelle:cle-prete', () => { lastCheck = 0; announce(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 1500), { once: true });
  else setTimeout(start, 1500);

  /* ---------- Mode Créateur ---------- */
  function installCreatorButtons() {
    const panel = document.getElementById('cr-panel');
    if (!panel || panel.querySelector('[data-cg-test]')) return;
    const host = panel.querySelector('.cr-mini-btn')?.parentElement || panel;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cr-mini-btn'; b.dataset.cgTest = '';
    b.textContent = 'Faire apparaître un cadeau';
    b.onclick = () => {
      window.cannelleTestCadeau = { id: 'test-' + Date.now(), gift: reward(Math.floor(Math.random() * 1e9), 0, 0) };
      lastCheck = 0;
      panel.querySelector('#cr-panel-close')?.click();
      if (!onMap()) window.CannelleUI?.navigate?.('accueil');
    };
    host.append(b);
  }
  document.addEventListener('click', e => { if (e.target.closest?.('#cr-fab')) setTimeout(installCreatorButtons, 60); });

  window.CannelleCadeaux = {
    planning(weeks = 4) { const s = state(), out = []; for (let w = 0; w < weeks; w++) for (const x of slotsOfWeek(s, w)) out.push({ id: x.id, quand: new Date(x.at).toLocaleString('fr-FR'), ...x.gift, ouvert: s.got.includes(x.id) }); return out; },
    current,
    testBon() { try { localStorage.setItem('cannelleBonTest', '1'); } catch (_) {} const st = state(); st.got = st.got.filter(x => x !== 'bon-beaute'); write(st); lastCheck = 0; }
  };
})();
