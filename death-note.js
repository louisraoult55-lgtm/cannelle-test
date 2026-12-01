/* Le Death Note de Cannelle World.
   Un carnet noir tombe un jour près de la vieille cabane (annoncé par un message).
   Un shinigami réclame 666 Nuggets pour le laisser. On l'ouvre comme un vrai carnet et on peut
   y écrire un nom. C'est un vrai Death Note : la personne dont on écrit le nom meurt 40 secondes plus tard,
   d'une crise cardiaque, ou de la cause qu'on a eu le temps d'écrire. Une fois qu'il a servi, le carnet se
   referme tout seul et disparaît pour toujours.
   Seuls les noms de la famille Raoult et Cannelle sont protégés (chacun son gag).
   Fichier autonome. */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore, L = window.CannelleLife;
  if (!R0?.prototype?.drawPaths || !C) return;
  const KEY = 'cannelleDeathNoteV1', PRICE = 666, DAY = 864e5;
  const IMG = 'images/objets/death-note.webp', IMG_BIG = 'images/objets/death-note-grand.webp';
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const st = () => { try { return JSON.parse(raw(KEY) || '{}') || {}; } catch (_) { return {}; } };
  const save = p => put(KEY, JSON.stringify({ ...st(), ...p }));
  const now = () => Date.now() + (Number(raw('cannelleTimeOffset')) || 0);
  const firstVisit = () => { const v = raw('cannelleSiteFirstVisitDate'); const t = v ? Date.parse(v) || Number(v) : 0; return t ? t + ((Number((()=>{try{return localStorage.getItem('cannelleJoursAbsents')}catch(_){return 0}})())||0)*864e5) : now(); }; // + les jours d'absence (absence.js)
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Il apparaît 3 jours après le début, puis reste jusqu'à ce qu'il disparaisse.
  const present = () => { const s = st(); return !s.gone && (s.forced || s.announced || now() - firstVisit() >= 9 * DAY); }; // 9e jour (déjà annoncé : il reste)

  /* ---------------- Sur la carte ---------------- */
  // Sa place près de la cabane est choisie sur la carte telle qu'elle est (décos et bâtiments de Kira compris),
  // puis gardée : le carnet ne saute pas d'un endroit à l'autre. Tant qu'il est là, rien ne peut être posé dessus.
  let spot = null, checked = 0;
  function where(r) {
    const s = r.getScene(), E = window.CannelleEspace, k = C.depthScale(s, (spot || st().spot || { y: 420 }).y) || 1, w = W * k, h = W * k * 1.1;
    if (!spot && st().spot) spot = st().spot;
    if (spot && (!E || performance.now() - checked < 2000)) return spot;
    checked = performance.now();
    if (spot && (!E || E.libre(r, spot.x, spot.y, w, h, 'death-note'))) { E?.occuper('death-note', spot.x, spot.y, w, h); return spot; }
    const cab = s.items.find(i => i.type === 'casino'), d = cab ? C.doorPoint(s, cab) : [700, 420];
    const p = E ? E.chercher(r, d[0], d[1], w, h, [[-46, 14], [46, 14], [0, 34], [-60, -4], [60, -4]], 'death-note') : null;
    spot = p || spot || { x: d[0] - 40, y: d[1] + 20 };
    save({ spot }); E?.occuper('death-note', spot.x, spot.y, w, h);
    return spot;
  }
  const W = 40;
  const paths = R0.prototype.drawPaths;
  R0.prototype.drawPaths = function (s) {
    const out = paths.apply(this, arguments);
    if (!isMap(this) || !present()) { window.CannelleEspace?.liberer('death-note'); return out; }
    try {
      const p = where(this), k = C.depthScale(s, p.y), im = this.asset(IMG); if (!im) return out;
      const g = this.ctx, w = W * k, h = w * im.naturalHeight / im.naturalWidth, n = C.weights(this.hour).night || 0;
      // une aura sombre qui respire, pour intriguer
      const pulse = .5 + .5 * Math.sin(this.clock * 1.6);
      g.save(); g.globalAlpha = .28 + .22 * pulse; const gr = g.createRadialGradient(p.x, p.y - h * .3, 0, p.x, p.y - h * .3, w * .9);
      gr.addColorStop(0, 'rgba(120,20,30,.55)'); gr.addColorStop(1, 'rgba(20,0,10,0)'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y - h * .3, w * .9, 0, Math.PI * 2); g.fill(); g.restore();
      g.save(); g.globalAlpha = .25; g.fillStyle = '#10180f'; g.beginPath(); g.ellipse(p.x, p.y, w * .5, w * .14, 0, 0, Math.PI * 2); g.fill(); g.restore();
      if (n > .01) g.filter = `brightness(${(1 - .45 * n).toFixed(2)})`;
      g.drawImage(im, p.x - w / 2, p.y - h, w, h); g.filter = 'none';
    } catch (_) {}
    return out;
  };
  function hit(r, pt) { if (!present()) return false; const p = where(r), k = C.depthScale(r.getScene(), p.y), w = W * k; return Math.abs(pt[0] - p.x) < w * .55 && pt[1] > p.y - w * .75 && pt[1] < p.y + 4 * k; }
  let bound = null, down = null;
  function bind() {
    const r = renderer(); if (!r || !isMap(r) || bound === r.canvas) return; bound = r.canvas; const cv = r.canvas;
    cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, id: e.pointerId }; }, true);
    cv.addEventListener('pointerup', e => {
      const R = renderer(); if (!R || window.cannelleTutorialRunning || !down || down.id !== e.pointerId) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6; down = null; if (moved || e.button !== 0) return;
      if (hit(R, R.point(e))) { e.cannelleCarryHandled = true; open(); }
    }, true);
    cv.addEventListener('pointermove', e => { const R = renderer(); if (!R) return; if (hit(R, R.point(e))) { cv.dataset.dnHover = '1'; cv.style.cursor = 'pointer'; } else if (cv.dataset.dnHover) { delete cv.dataset.dnHover; cv.style.cursor = ''; } });
  }
  setInterval(bind, 1000);

  /* ---------------- Le carnet ---------------- */
  const css = document.createElement('style');
  css.textContent = `
.dn-ov{position:fixed;inset:0;z-index:2147470500;display:grid;place-items:center;background:radial-gradient(ellipse at center,rgba(30,8,12,.72),rgba(4,2,4,.92));animation:dnFade .4s ease-out both;font-family:Nunito,system-ui,sans-serif}
@keyframes dnFade{from{opacity:0}to{opacity:1}}
.dn-ov.out{animation:dnOut .9s ease-in forwards}
@keyframes dnOut{to{opacity:0}}
.dn-x{position:absolute;top:22px;right:26px;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#eee;font-size:22px;cursor:pointer}
.dn-cover{position:relative;width:min(640px,86vw);text-align:center;color:#e9e2d6}
.dn-cover img{width:100%;filter:drop-shadow(0 30px 40px rgba(0,0,0,.7));animation:dnFloat 4s ease-in-out infinite}
@keyframes dnFloat{50%{transform:translateY(-8px) rotate(-.6deg)}}
.dn-cover p{margin:14px auto 0;max-width:460px;font-size:15px;line-height:1.55;color:#cfc4b4}
.dn-cover .dn-acts{display:flex;justify-content:center;gap:10px;margin-top:16px}
.dn-btn{min-height:44px;padding:10px 22px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#f2ece2;font:800 14px Nunito,system-ui;cursor:pointer}
.dn-btn.main{border:0;background:linear-gradient(180deg,#a3222c,#701520);box-shadow:0 10px 24px rgba(120,10,20,.45)}
.dn-btn:disabled{opacity:.5;cursor:default}
.dn-cover.slam img{animation:dnSlam .5s cubic-bezier(.3,1.6,.5,1) both}
@keyframes dnSlam{0%{transform:scale(1.08) rotate(2deg)}40%{transform:scale(.96) rotate(-1deg)}100%{transform:none}}
.dn-cover.vanish img{animation:dnVanish 1.6s ease-in forwards}
.dn-cover .dn-acts{flex-wrap:wrap}.dn-btn.eau{border-color:rgba(120,180,230,.45);color:#cfe6fb}.dn-btn.eau.sur{background:#1d4a6e;border-color:#7fb6e0;color:#fff}
.dn-cover.sink{position:relative}.dn-cover.sink img{animation:dnSink 1.9s cubic-bezier(.5,0,.75,0) forwards}
.dn-cover.sink::after{content:"";position:absolute;left:50%;top:62%;width:60px;height:16px;margin-left:-30px;border-radius:50%;border:3px solid rgba(160,210,250,.8);opacity:0;animation:dnRipple 1.4s .9s ease-out forwards}
@keyframes dnSink{0%{transform:none}25%{transform:translateY(-30px) rotate(-12deg)}100%{transform:translateY(160px) rotate(28deg) scale(.45);opacity:0;filter:blur(2px) hue-rotate(180deg)}}
@keyframes dnRipple{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(4)}}
@keyframes dnVanish{0%{filter:drop-shadow(0 30px 40px rgba(0,0,0,.7));opacity:1}60%{filter:blur(2px) brightness(.4);opacity:.6;transform:scale(.97)}100%{filter:blur(14px) brightness(0);opacity:0;transform:scale(.9) translateY(-20px)}}
.dn-book{position:relative;display:flex;width:min(900px,94vw);height:min(560px,78vh);perspective:2200px;animation:dnOpen .7s cubic-bezier(.2,.8,.3,1) both}
@keyframes dnOpen{from{opacity:0;transform:scale(.92) rotateX(8deg)}to{opacity:1;transform:none}}
.dn-page{position:relative;flex:1;box-sizing:border-box;padding:38px 38px 30px;overflow:hidden}
.dn-left{background:linear-gradient(90deg,#0b0b0c,#18181a 92%,#0a0a0a);border-radius:14px 0 0 14px;color:#e8e3da;box-shadow:inset -18px 0 30px rgba(0,0,0,.6)}
.dn-left h3{margin:0 0 4px;font:700 26px/1.1 'Times New Roman',Georgia,serif;letter-spacing:.2em;color:#f1ece4}
.dn-left h4{margin:0 0 18px;font:italic 400 14px Georgia,serif;letter-spacing:.12em;color:#a99f92}
.dn-left ol{margin:0;padding:0;list-style:none;counter-reset:r}
.dn-left li{counter-increment:r;margin:0 0 14px;padding-left:34px;position:relative;font:400 14.5px/1.55 Georgia,'Times New Roman',serif;color:#ddd6cb}
.dn-left li:before{content:counter(r,upper-roman);position:absolute;left:0;top:0;font:700 14px Georgia,serif;color:#a3222c}
.dn-right{background:repeating-linear-gradient(transparent 0 33px,rgba(70,90,120,.22) 33px 34px),linear-gradient(90deg,#d9d2c3,#f4efe4 7%,#f7f2e8);border-radius:0 14px 14px 0;color:#1d1a16;box-shadow:inset 18px 0 30px rgba(0,0,0,.18),0 30px 60px rgba(0,0,0,.6);transform-origin:left center;animation:dnTurn .9s .15s cubic-bezier(.3,.7,.3,1) both}
@keyframes dnTurn{from{transform:rotateY(-160deg);filter:brightness(.3)}to{transform:none;filter:none}}
.dn-right:before{content:'';position:absolute;left:62px;top:0;bottom:0;width:1px;background:rgba(170,40,50,.35)}
.dn-names{margin:2px 0 0 36px;min-height:136px}
.dn-names div{font:400 25px/34px 'Segoe Print','Bradley Hand','Comic Sans MS',cursive;color:#1e1b18;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dn-names div.struck{text-decoration:line-through;text-decoration-color:#a3222c;text-decoration-thickness:3px;color:#7a736a}
.dn-write{display:flex;gap:8px;margin:0 0 0 36px}
.dn-write input{flex:1;min-width:0;height:34px;border:0;outline:none!important;box-shadow:none!important;border-bottom:2px solid #a3222c;background:transparent;font:400 25px/34px 'Segoe Print','Bradley Hand','Comic Sans MS',cursive;color:#1e1b18;outline:none}
.dn-write input::placeholder{color:#a69e92;font-size:20px}
.dn-msg{margin:18px 0 0 36px;min-height:90px;font:700 16px/1.55 Georgia,serif;color:#8d1b24}
.dn-msg.show{animation:dnInk .9s ease-out both}
@keyframes dnInk{from{opacity:0;filter:blur(3px)}to{opacity:1;filter:none}}
.dn-foot{position:absolute;left:38px;right:38px;bottom:26px;display:flex;justify-content:space-between;align-items:center;gap:10px}
.dn-foot small{font:italic 13px Georgia,serif;color:#857b6e}
.dn-right .dn-btn{background:#1b1a1a;color:#f2ece2;border:0}
.dn-right .dn-btn.main{background:linear-gradient(180deg,#a3222c,#701520)}
.dn-book.shut{animation:dnShut .7s ease-in forwards}
@keyframes dnShut{to{transform:scale(.6) rotateY(-30deg);opacity:0}}
@media (prefers-reduced-motion: reduce){.dn-ov,.dn-book,.dn-right,.dn-cover img,.dn-msg.show{animation:none!important}}
.dn-chibi{position:fixed;left:26px;bottom:22px;z-index:2147470000;display:flex;align-items:flex-end;gap:6px;max-width:min(640px,calc(100vw - 52px));font-family:Nunito,system-ui,sans-serif;animation:dnFade .35s ease-out both}
.dn-chibi>img{width:150px;height:150px;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}
.dn-chibi .b{position:relative;margin-bottom:50px;background:#16120f;color:#efe6d8;border:2px solid #7a1c24;border-radius:20px;padding:16px 20px 14px;box-shadow:0 18px 44px rgba(0,0,0,.5)}
.dn-chibi .b b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#d0505a;margin-bottom:4px}
.dn-chibi .b p{margin:0;font-size:16px;line-height:1.5;font-weight:600}
.dn-chibi .acts{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
.dn-chibi button{min-height:40px;padding:8px 16px;border-radius:999px;border:0;background:linear-gradient(180deg,#a3222c,#701520);color:#fff;font:800 14px Nunito,system-ui;cursor:pointer}`;
  document.head.append(css);

  // Noms protégés : chaque nom a son gag. Le texte est rendu tel quel (pas de HTML).
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  const words = s => norm(s).split(' ').filter(Boolean).sort().join(' ');
  const GAGS = [
    { names: ['louis baptiste raoult'], text: ['L’encre refuse de sécher. Elle glisse sur la page et dessine un cœur à la place du nom.', 'Une petite voix murmure : « Lui ? Impossible. Il t’a fait tout un site pour ton anniversaire. »'] },
    { names: ['louis raoult'], text: ['Le stylo se casse net en deux.', 'Au dos de la page, une note apparaît : « Bien essayé. Mais sans lui, qui t’offrira tout ce que tu désires ? »'] },
    { names: ['charles raoult'], text: ['Les lettres s’enfuient de la page, une par une, en courant.', 'Un shinigami passe la tête : « Charles Raoult ? Il est sur ma liste des gens à ne surtout pas contrarier. »'] },
    { names: ['pierre raoult'], text: ['La page se transforme en papier toilette. Cannelle l’arrache et part en courant avec.', 'Pierre Raoult est sauvé… pour cette fois.'] },
    { names: ['cannelle'], text: ['Cannelle a mangé la page.', 'Il te regarde, la bouche pleine. Aucun regret.'] },
    { names: ['louis', 'raoult', 'louis baptiste'], partial: true, text: ['Le carnet se met à grogner.', 'Toute la famille Raoult est protégée par Cannelle. Et Cannelle mord les shinigamis.'] }
  ];
  // quand on réécrit « Louis Raoult » ou « Louis-Baptiste Raoult » encore et encore (2e fois, 3e fois…)
  const INSISTE = [
    '« Encore lui ? » Le stylo refuse d’écrire ce nom une deuxième fois.',
    '« Tu tiens vraiment à le tuer tant que ça ? »',
    '« Sérieusement ? Il t’a fait un site entier pour ton anniversaire, et toi tu ressors le carnet… »',
    '« Qu’est-ce qu’il t’a fait, au juste ? Il a mangé ta dernière crêpe ? »',
    '« Dernier avertissement : si tu continues avec lui, je rendrai ce carnet inutilisable et je disparaîtrai. »'
  ];
  function gagFor(name) {
    const w = words(name), n = norm(name);
    for (const g of GAGS) if (!g.partial && g.names.some(x => words(x) === w)) return g;
    if (/\braoult\b/.test(n)) return GAGS.at(-1);
    if (/\bcannelle\b/.test(n)) return GAGS[4];
    return null;
  }

  // Les 40 secondes écoulées, le nom en attente devient une mort (même si le carnet était fermé, même après un rechargement).
  function regler() {
    const p = st().pending; if (!p || now() < p.at + 40000) return null;
    const mort = { name: p.name, cause: p.cause || '' };
    // Le carnet a servi : il se referme et disparaît pour toujours (de la carte aussi).
    save({ pending: null, names: [...(st().names || []), p.name].slice(-8), morts: [...(st().morts || []), mort].slice(-30), gone: true, goneAt: now(), owned: false });
    try { window.CannelleSouvenirs?.ajouter('death-note'); } catch (_) {}
    return mort;
  }
  const verdict = m => m.cause ? `C’est fait. ${m.name} — ${m.cause}.` : `C’est fait. ${m.name} — crise cardiaque, 40 secondes après son nom.`;
  setInterval(regler, 5000);
  let ov = null;
  function close(instant) { if (!ov) return; const o = ov; ov = null; if (instant) o.remove(); else { o.classList.add('out'); setTimeout(() => o.remove(), 900); } }
  function open() {
    if (ov || !present()) return;
    ov = document.createElement('div'); ov.className = 'dn-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Death Note'); ov.dataset.cannelleDialog = '';
    document.body.append(ov);
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    if (!st().owned) cover(); else cover(true);
  }
  function cover(owned) {
    const money = Math.floor(window.cannelleGetNuggets?.() || 0);
    ov.innerHTML = `<button class="dn-x" aria-label="Fermer">×</button><div class="dn-cover"><img src="${IMG_BIG}" alt="Un carnet noir">${owned
      ? '<p>Le carnet t’attend. Il est plus lourd qu’il ne devrait l’être.</p><div class="dn-acts"><button class="dn-btn eau" data-throw>Le jeter à l’eau</button><button class="dn-btn main" data-open>Ouvrir le carnet</button></div>'
      : `<p>Un carnet noir est tombé du ciel. Une silhouette maigre, aux yeux rouges, est assise sur la cabane et grignote une pomme. « Il est à toi pour <b>${PRICE} Nuggets</b>. Non négociable. »</p><div class="dn-acts"><button class="dn-btn eau" data-throw>Le jeter à l’eau</button><button class="dn-btn" data-x>Laisser le carnet</button><button class="dn-btn main" data-buy ${money < PRICE ? 'disabled' : ''}>${money < PRICE ? `Il te manque ${PRICE - money} Nuggets` : `Payer ${PRICE} Nuggets`}</button></div>`}</div>`;
    ov.querySelector('.dn-x').onclick = () => close();
    ov.querySelector('[data-x]')?.addEventListener('click', () => close());
    ov.querySelector('[data-buy]')?.addEventListener('click', () => {
      if (window.cannelleSpendNuggets?.(PRICE) !== true) return;
      save({ owned: true, boughtAt: now() });
      book();
    });
    ov.querySelector('[data-open]')?.addEventListener('click', book);
    // Le jeter à l'eau : on demande une confirmation, puis il coule et ne revient jamais.
    const th = ov.querySelector('[data-throw]');
    th?.addEventListener('click', () => {
      if (!th.classList.contains('sur')) { th.classList.add('sur'); th.textContent = 'Oui, pour toujours'; ov.querySelector('.dn-cover p').textContent = 'Tu es sûre ? Une fois au fond de l’eau, tu ne le reverras plus jamais.'; return; }
      save({ gone: true, thrown: true, goneAt: now(), owned: false, names: [] }); try{window.CannelleSouvenirs?.ajouter('death-note');}catch(_){}
      ov.innerHTML = `<div class="dn-cover sink"><img src="${IMG_BIG}" alt=""><p>Plouf.</p></div>`;
      setTimeout(() => { const p = ov?.querySelector('.dn-cover p'); if (p) p.textContent = 'Le carnet a coulé tout au fond. Personne ne le reverra jamais. Cannelle respire enfin.'; }, 1600);
      setTimeout(() => close(), 4600);
    });
    (ov.querySelector('[data-open],[data-buy]:not(:disabled)') || ov.querySelector('.dn-x')).focus();
  }
  function book() {
    ov.innerHTML = `<button class="dn-x" aria-label="Fermer">×</button><div class="dn-book">
      <div class="dn-page dn-left"><h3>DEATH NOTE</h3><h4>Mode d’emploi</h4><ol>
        <li>L’humain dont le nom est écrit dans ce carnet mourra.</li>
        <li>Le carnet reste sans effet si celui qui écrit n’a pas le visage de la personne en tête. Ses homonymes ne risquent donc rien.</li>
        <li>Si la cause de la mort est écrite dans les 40 secondes qui suivent le nom, elle se réalisera.</li>
        <li>Sans cause précisée, la personne mourra simplement d’une crise cardiaque.</li></ol></div>
      <div class="dn-page dn-right"><div class="dn-names"></div>
        <form class="dn-write"><input maxlength="60" autocomplete="off" spellcheck="false" placeholder="Prénom Nom" aria-label="Écris un prénom et un nom"></form>
        <div class="dn-msg" aria-live="polite"></div>
        <div class="dn-foot"><small data-pied>Écris avec soin.</small><span><button type="button" class="dn-btn" data-close>Refermer</button> <button type="button" class="dn-btn main" data-write>Écrire</button></span></div></div></div>`;
    const input = ov.querySelector('input'), names = ov.querySelector('.dn-names'), msg = ov.querySelector('.dn-msg');
    const pied = ov.querySelector('[data-pied]');
    const ligne = n => { const d = document.createElement('div'); d.className = 'struck'; d.textContent = n; names.append(d); while (names.children.length > 4) names.firstChild.remove(); return d; };
    regler(); // (un nom écrit avant de fermer le carnet a fait son effet entre-temps)
    (st().names || []).slice(-4).forEach(ligne);
    // un nom est en attente : on reprend le compte à rebours là où il en est
    let attente = null, minuteur = 0;
    const suivre = () => {
      clearInterval(minuteur); const p = st().pending; if (!p) return;
      attente = names.querySelector('[data-attente]') || (() => { const d = document.createElement('div'); d.dataset.attente = '1'; d.textContent = p.name; names.append(d); while (names.children.length > 4) names.firstChild.remove(); return d; })();
      input.placeholder = 'Cause de la mort (facultatif)'; input.disabled = !!p.cause; if (p.cause) input.placeholder = p.cause;
      const tic = () => {
        if (!ov || !attente.isConnected) { clearInterval(minuteur); return; }
        const q = st().pending;
        const reste = q ? Math.ceil((q.at + 40000 - now()) / 1000) : 0;
        if (reste > 0) { pied.textContent = reste + ' s'; return; }
        clearInterval(minuteur); const mort = regler() || (st().morts || []).at(-1) || null; attente.classList.add('struck'); // (déjà réglé en arrière-plan : on prend la dernière mort) delete attente.dataset.attente; attente = null;
        pied.textContent = 'C’est écrit.'; input.disabled = false; input.placeholder = 'Prénom Nom'; input.value = '';
        msg.classList.remove('show'); void msg.offsetWidth; msg.textContent = mort ? verdict(mort) : ''; msg.classList.add('show');
        input.disabled = true; input.placeholder = '';
        // … puis il se referme tout seul, d'un coup sec, et disparaît
        setTimeout(() => { if (!ov) return; ov.querySelector('.dn-book')?.classList.add('shut');
          setTimeout(() => { if (!ov) return;
            ov.innerHTML = `<div class="dn-cover slam"><img src="${IMG_BIG}" alt=""><p>Le carnet s’est refermé tout seul, d’un coup sec.</p></div>`;
            setTimeout(() => { ov?.querySelector('.dn-cover')?.classList.add('vanish'); }, 1400);
            setTimeout(() => { const q = ov?.querySelector('.dn-cover p'); if (q) q.textContent = 'Puis il a disparu. Comme s’il n’avait jamais existé.'; }, 2700);
            setTimeout(() => close(), 5200);
          }, 700);
        }, 4200);
      };
      tic(); minuteur = setInterval(tic, 250);
    };
    ov.querySelector('.dn-x').onclick = () => close();
    ov.querySelector('[data-close]').onclick = () => close();
    let busy = false;
    const write = e => {
      e?.preventDefault?.();
      const texte = input.value.replace(/\s+/g, ' ').trim(); if (!texte) { input.focus(); return; }
      // pendant les 40 secondes : ce qu'on écrit est la cause de la mort
      if (st().pending) { if (st().pending.cause) return; save({ pending: { ...st().pending, cause: texte.slice(0, 60) } }); input.value = ''; input.disabled = true; input.placeholder = texte;
        msg.classList.remove('show'); void msg.offsetWidth; msg.textContent = 'La cause est écrite. Elle se réalisera.'; msg.classList.add('show'); return; }
      if (busy) return;
      const name = texte;
      try { window.cannelleNotifyLouis?.('Death Note', name); } catch (_) {}
      busy = true; input.value = '';
      const gag = gagFor(name);
      msg.classList.remove('show'); msg.textContent = '';
      if (gag) {
        input.disabled = true; const line = document.createElement('div'); line.textContent = name; names.append(line); while (names.children.length > 4) names.firstChild.remove();
        // Elle insiste sur Louis ? Le carnet change de ton à chaque fois… jusqu'à s'en aller.
        const louis = gag === GAGS[0] || gag === GAGS[1], fois = louis ? (st().louis || 0) + 1 : 0; if (louis) save({ louis: fois });
        const replique = louis && fois >= 2 ? INSISTE[Math.min(fois, INSISTE.length + 1) - 2] : null;
        if (louis && fois >= INSISTE.length + 2) { // une fois de trop : il se rend inutilisable et disparaît
          setTimeout(() => { line.remove(); msg.textContent = '« Je t’avais prévenue. »'; msg.classList.add('show'); }, 900);
          setTimeout(() => { if (!ov) return; ov.querySelector('.dn-book')?.classList.add('shut');
            setTimeout(() => { if (!ov) return; save({ gone: true, goneAt: now(), owned: false, pending: null });
              ov.innerHTML = `<div class="dn-cover slam"><img src="${IMG_BIG}" alt=""><p>Le carnet s’est refermé tout seul, d’un coup sec. Plus aucune page ne s’ouvre.</p></div>`;
              setTimeout(() => { ov?.querySelector('.dn-cover')?.classList.add('vanish'); }, 1600);
              setTimeout(() => { const q = ov?.querySelector('.dn-cover p'); if (q) q.textContent = 'Puis il a disparu, pour toujours. Louis, lui, va très bien.'; }, 2900);
              setTimeout(() => close(), 5600);
            }, 700);
          }, 3200);
          return;
        }
        if (replique) { setTimeout(() => { line.remove(); msg.textContent = replique; msg.classList.add('show'); busy = false; input.disabled = false; input.focus(); }, 900); return; }
        setTimeout(() => {
          line.remove(); // un nom protégé ne reste pas sur la page
          msg.textContent = gag.text[0]; msg.classList.add('show');
          setTimeout(() => { msg.classList.remove('show'); void msg.offsetWidth; msg.textContent = gag.text[0] + ' ' + gag.text[1]; msg.classList.add('show'); busy = false; input.disabled = false; input.focus(); }, 1800);
        }, 900);
        return;
      }
      // N'importe quel autre nom : le carnet fait ce pour quoi il existe.
      save({ pending: { name: name.slice(0, 60), at: now() } });
      msg.textContent = 'Le nom est écrit. Tu as 40 secondes pour préciser la cause de la mort.'; msg.classList.add('show');
      suivre(); input.focus();
    };
    suivre();
    ov.querySelector('form').onsubmit = write; ov.querySelector('[data-write]').onclick = write;
    setTimeout(() => input.focus(), 900);
  }

  /* ---------------- Le message qui le signale ---------------- */
  function announce(force) {
    if (!force && (st().announced || !present())) return;
    save({ announced: true });
    const box = document.createElement('div'); box.className = 'dn-chibi'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.dataset.cannelleDialog = '';
    box.innerHTML = `<img src="images/quiz/chibi-professeur.webp" alt="Cannelle"><div class="b"><b>Cannelle</b><p>Psst… Un étrange carnet noir est tombé du ciel, juste à côté de la vieille cabane. Personne ne sait d’où il vient. Moi, je n’y touche pas. Toi… si tu l’oses.</p><div class="acts"><button type="button">J’irai voir</button></div></div>`;
    box.querySelector('button').onclick = () => box.remove();
    document.body.append(box); box.querySelector('button').focus({ preventScroll: true });
  }
  setInterval(() => {
    if (window.cannelleTutorialRunning || raw('cannelleTutorielV1') !== 'done' || !onMap() || st().announced || !present()) return;
    window.CannelleUI?.enqueue?.({ key: 'death-note', priority: 30, duration: 6000, valid: () => onMap() && !st().announced && present(), show: () => announce(false) });
  }, 15000);

  /* ---------------- Mode Créateur ---------------- */
  window.CannelleDeathNote = {
    apparaitre() { put(KEY, JSON.stringify({ forced: true })); spot = null; announce(true); },
    ouvrir() { if (!present()) put(KEY, JSON.stringify({ forced: true, announced: true })); open(); },
    etat: () => st()
  };
})();
