/* Cannelle World — la bouteille-réponse (fichier autonome, styles injectés ici).
   Kira a jeté sa bouteille à la mer (jeux-carte.js). Louis lui répond depuis son tableau de bord :
   la réponse arrive par la mer. Quand Kira est sur la carte, une bouteille dérive depuis le large et
   s'échoue sur la plage ; le chibi le signale ; on clique dessus et la lettre se déroule.
   - Son message à elle est aussi copié dans Firebase (bouteilles/<joueur>/elle) pour que Louis le lise.
   - Les réponses : bouteilles/<joueur>/reponses/<id> = { texte, envoyeA, recuA, arriveeA, luA }.
   Sans configuration Firebase (suivi-config.js vide), ce fichier ne fait rien.
   Mode créateur : window.CannelleBouteilleReponse.test('texte'), .etat */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore;
  if (!R0?.prototype?.drawPaths || !C) return;
  const IMG = 'images/objets/bouteille.webp', CHIBI = 'images/quiz/chibi-professeur.webp';
  const KEY = 'cannelleBouteillesReponsesV1', W = 44;
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  const reduced = () => { try { return !!window.CannelleUI?.reduced?.() || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

  /* ---------- État local ---------- */
  const lire = () => { try { const s = JSON.parse(raw(KEY) || '{}') || {}; if (!Array.isArray(s.list)) s.list = []; return s; } catch (_) { return { list: [] }; } };
  const ecrire = s => put(KEY, JSON.stringify(s));
  const enAttente = () => lire().list.find(x => !x.luA) || null;

  /* ---------- Firebase ---------- */
  function fb(chemin) {
    const c = window.CANNELLE_SUIVI_FIREBASE;
    if (!c || !c.url) return null;
    return String(c.url).replace(/\/$/, '') + '/bouteilles/' + encodeURIComponent(c.joueur || 'kira') + chemin + '.json' + (c.secret ? '?auth=' + encodeURIComponent(c.secret) : '');
  }
  function envoyer(chemin, methode, corps) {
    const u = fb(chemin); if (!u) return;
    try { fetch(u, { method: methode, body: JSON.stringify(corps) }).catch(() => {}); } catch (_) {}
  }
  const signaler = (id, obj) => envoyer('/reponses/' + encodeURIComponent(id), 'PATCH', obj);

  // Le message de Kira part aussi dans Firebase, pour que Louis le lise dans son tableau de bord.
  function brancherNotif() {
    const f = window.cannelleNotifyLouis;
    if (typeof f !== 'function' || f.__bouteille) return !!f;
    const g = function (kind, text) {
      try { if (kind === 'Bouteille à la mer' && String(text || '').trim()) envoyer('/elle', 'PUT', { texte: String(text).slice(0, 2000), at: Date.now() }); } catch (_) {}
      return f.apply(this, arguments);
    };
    g.__bouteille = true;
    window.cannelleNotifyLouis = g;
    return true;
  }
  if (!brancherNotif()) addEventListener('DOMContentLoaded', brancherNotif, { once: true });
  setTimeout(brancherNotif, 3000);

  let releve = false;
  async function relever() {
    const u = fb('/reponses'); if (!u || releve || document.hidden) return;
    releve = true;
    try {
      const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) return;
      const d = (await r.json()) || {}, s = lire(); let change = false;
      for (const [id, v] of Object.entries(d)) {
        if (!v || typeof v !== 'object' || !String(v.texte || '').trim()) continue;
        const local = s.list.find(x => x.id === id);
        if (local) { if (local.luA && !v.luA) signaler(id, { luA: local.luA }); continue; }
        if (v.luA) continue;
        s.list.push({ id, texte: String(v.texte).slice(0, 4000), envoyeA: v.envoyeA || Date.now(), recuA: Date.now() });
        change = true;
        if (!v.recuA) signaler(id, { recuA: Date.now() });
      }
      // Retirée par Louis avant qu'elle ne la lise : la bouteille ne s'échoue plus.
      const avant = s.list.length;
      s.list = s.list.filter(x => x.luA || d[x.id]);
      if (s.list.length !== avant) { change = true; if (arrivee && !s.list.some(x => x.id === arrivee.id)) arrivee = null; }
      if (change) ecrire(s);
    } catch (_) { /* hors ligne : on réessaiera */ }
    finally { releve = false; }
  }
  setTimeout(relever, 2500);
  setInterval(relever, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) relever(); });

  /* ---------- Place sur la plage ---------- */
  const SPOT = { x: 1090, y: 784 };
  const pos = { x: SPOT.x, y: SPOT.y };
  let posVerifiee = 0;
  const premiereEncorePresente = () => { try { return !(JSON.parse(raw('cannelleBouteilleV1') || '{}').count > 0); } catch (_) { return true; } };
  function placer(r) {
    const E = window.CannelleEspace; if (!E || performance.now() - posVerifiee < 2000) return;
    posVerifiee = performance.now();
    const s = r.getScene(), k = C.depthScale(s, SPOT.y) || 1, w = W * k, h = w * .6;
    // Si la bouteille de Kira est encore là, la réponse s'échoue un peu plus loin.
    const base = premiereEncorePresente() ? { x: SPOT.x + 150, y: SPOT.y + 4 } : SPOT;
    if (!E.libre(r, pos.x, pos.y, w, h, 'bouteille-reponse') || Math.hypot(pos.x - base.x, pos.y - base.y) > 260) {
      const p = E.chercher(r, base.x, base.y, w, h, [[0, 0], [40, 0], [-40, 0], [80, -4], [-80, 4], [120, -6], [-120, 6], [170, -8], [-170, 8]], 'bouteille-reponse');
      if (p) { pos.x = p.x; pos.y = p.y; } else { pos.x = base.x; pos.y = base.y; }
    }
    E.occuper('bouteille-reponse', pos.x, pos.y, w, h);
  }

  /* ---------- Dessin ---------- */
  let arrivee = null; // { id, t0 } : la bouteille dérive depuis le large
  const DUREE = 6.5;
  function bouteille(r, x, y, k, rot, alpha, scale) {
    const im = r.asset(IMG); if (!im) return;
    const w = W * k * scale, h = w * im.naturalHeight / im.naturalWidth, g = r.ctx;
    g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(rot); g.drawImage(im, -w / 2, -h * .75, w, h); g.restore();
  }
  function ombre(g, x, y, rx, a) { g.save(); g.globalAlpha = a; g.fillStyle = '#1b2a1a'; g.beginPath(); g.ellipse(x, y, rx, rx * .38, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
  const paths = R0.prototype.drawPaths;
  R0.prototype.drawPaths = function (s) {
    const out = paths.apply(this, arguments);
    if (!isMap(this)) return out;
    try {
      const b = enAttente();
      if (!b || !b.arriveeA && !arrivee) { window.CannelleEspace?.liberer('bouteille-reponse'); return out; }
      placer(this);
      const g = this.ctx, n = C.weights(this.hour).night || 0, k = C.depthScale(s, pos.y) || 1;
      if (n > .01) g.filter = `brightness(${(1 - .5 * n).toFixed(2)})`;
      if (arrivee && arrivee.id === b.id) {
        const t = (performance.now() - arrivee.t0) / 1000, u = Math.min(1, t / DUREE), e = 1 - Math.pow(1 - u, 2.2);
        const S = [pos.x + 150, Math.min(s.height - 6, pos.y + 120)], x = S[0] + (pos.x - S[0]) * e, y = S[1] + (pos.y - S[1]) * e;
        const flotte = (1 - e) * Math.sin(t * 2.4) * 2.4, scale = .6 + .4 * e, alpha = Math.min(1, u * 3);
        if (u < .92) { // petit sillage dans l'eau
          g.save(); g.globalAlpha = (1 - u) * .55; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y + 2, 11 * scale, 3.4 * scale, 0, 0, Math.PI * 2); g.stroke(); g.restore();
        }
        if (u > .85) ombre(g, x, y + 1, W * k * .45, .2 * (u - .85) / .15);
        bouteille(this, x, y + flotte, k, -.08 + Math.sin(t * 1.6) * .16 * (1 - e), alpha, scale);
        if (u >= 1) { arrivee = null; const st = lire(), it = st.list.find(z => z.id === b.id); if (it && !it.arriveeA) { it.arriveeA = Date.now(); ecrire(st); signaler(b.id, { arriveeA: it.arriveeA }); } annoncer(); }
      } else if (b.arriveeA) {
        ombre(g, pos.x, pos.y + 1, W * k * .45, .2);
        bouteille(this, pos.x, pos.y, k, -.08 + Math.sin(this.clock * .8) * .015, 1, 1);
        // un reflet doré qui attire l'œil : celle-ci t'est adressée
        const t = (this.clock % 4) / 4;
        if (t < .3) {
          const a = Math.sin(t / .3 * Math.PI), cx = pos.x + 4, cy = pos.y - 6 * k;
          g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .85;
          const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 11 * k); gr.addColorStop(0, 'rgba(255,236,170,1)'); gr.addColorStop(1, 'rgba(255,236,170,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 11 * k, 0, Math.PI * 2); g.fill(); g.restore();
        }
      }
      g.filter = 'none';
    } catch (_) {}
    return out;
  };

  /* ---------- Quand la faire arriver ---------- */
  function calme() {
    if (window.cannelleTutorialRunning || raw('cannelleTutorielV1') !== 'done' || document.hidden || !onMap()) return false;
    try { if (window.CannelleUI?.blockingOverlay?.()) return false; } catch (_) {}
    if (document.querySelector('.pn-ov,.dn-ov,dialog[open]')) return false;
    if (window.CannellePanne?.active?.()) return false;
    return true;
  }
  setInterval(() => {
    const b = enAttente(), r = renderer();
    if (!b || b.arriveeA || arrivee || !r || !isMap(r) || !calme()) return;
    arrivee = { id: b.id, t0: performance.now() + 300 };
    if (reduced()) arrivee.t0 -= DUREE * 1000;
  }, 2500);

  /* ---------- Le chibi ---------- */
  function annoncer() {
    if (document.querySelector('.br-chibi')) return;
    const show = () => {
      const box = document.createElement('div'); box.className = 'cg-chibi br-chibi'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); // pas modal : la carte reste cliquable
      box.innerHTML = `<img src="${CHIBI}" alt="Cannelle"><div class="cg-b"><b>Cannelle</b><p>Regarde la plage… Une bouteille vient de s’échouer sur le sable. On dirait qu’elle a fait un long voyage, et cette fois, elle a l’air de t’être adressée.</p><div class="cg-acts"><button type="button">J’y vais</button></div></div>`;
      box.querySelector('button').onclick = () => box.remove();
      document.body.append(box);
      setTimeout(() => box.remove(), 14000);
    };
    if (window.CannelleUI?.enqueue) window.CannelleUI.enqueue({ key: 'bouteille-reponse-' + Date.now(), priority: 24, duration: 6000, valid: () => onMap(), show });
    else show();
  }

  /* ---------- La lettre ---------- */
  const css = document.createElement('style');
  css.textContent = `
.br-lettre{margin:4px 0 16px;padding:14px 20px;border:1px solid #dfc89c;border-radius:16px;background:repeating-linear-gradient(transparent 0 31px,rgba(166,123,60,.18) 31px 32px),#fffaf0;color:#3e2a16;font:600 21px/32px 'Caveat','Segoe Print','Comic Sans MS',cursive;white-space:pre-wrap;overflow-wrap:anywhere;max-height:min(46vh,420px);overflow:auto}
.br-lettre:focus{outline:none}
.jc-paper .br-date{display:block;margin-top:-4px;margin-bottom:10px;font-size:13px;color:#977a52}
@media (max-width:520px){.br-lettre{font-size:19px;line-height:30px;background-size:auto}.jc-paper>img{width:110px;right:-12px;top:-36px}}`;
  document.head.append(css);
  function ouvrir() {
    const b = enAttente(); if (!b || !b.arriveeA) return;
    document.querySelector('.br-chibi')?.remove();
    const d = document.createElement('dialog'); d.className = 'jc-bottle'; d.setAttribute('aria-label', 'Une bouteille pour toi');
    const quand = new Date(b.arriveeA).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    d.innerHTML = `<div class="jc-paper"><img src="${IMG}" alt=""><small>Arrivée par la mer</small><h2>Une bouteille pour toi</h2>
      <span class="br-date">Échouée sur la plage ${esc(quand)}</span>
      <div class="br-lettre">${esc(b.texte)}</div>
      <div class="jc-foot"><em>Quelqu’un a trouvé ta bouteille…</em><div class="jc-acts"><button type="button" class="jc-go" data-ok>Garder la lettre</button></div></div></div>`;
    document.body.append(d);
    d.querySelector('[data-ok]').onclick = () => d.close();
    d.addEventListener('close', () => {
      const s = lire(), it = s.list.find(x => x.id === b.id);
      if (it && !it.luA) { it.luA = Date.now(); ecrire(s); signaler(b.id, { luA: it.luA }); }
      window.CannelleEspace?.liberer('bouteille-reponse');
      d.remove();
    });
    d.showModal(); d.querySelector('[data-ok]').focus({ preventScroll: true });
  }

  /* ---------- Clics ---------- */
  function touche(r, p) {
    const b = enAttente(); if (!b || !b.arriveeA || arrivee) return false;
    const k = C.depthScale(r.getScene(), pos.y) || 1;
    return Math.abs(p[0] - pos.x) < Math.max(W * k * .6, 16 / (r.camera?.zoom || 1)) && p[1] > pos.y - 20 * k && p[1] < pos.y + 8 * k;
  }
  let lie = null, bas = null;
  setInterval(() => {
    const r = renderer(); if (!r || !isMap(r) || lie === r.canvas) return;
    lie = r.canvas; const cv = r.canvas;
    cv.addEventListener('pointerdown', e => { bas = { x: e.clientX, y: e.clientY, id: e.pointerId }; }, true);
    cv.addEventListener('pointerup', e => {
      const R = renderer(); if (!R || window.cannelleTutorialRunning || !bas || bas.id !== e.pointerId) return;
      const bouge = Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 6; bas = null; if (bouge || e.button !== 0) return;
      if (touche(R, R.point(e))) { e.cannelleCarryHandled = true; ouvrir(); }
    }, true);
    cv.addEventListener('pointermove', e => {
      const R = renderer(); if (!R) return;
      if (touche(R, R.point(e))) { cv.dataset.brHover = '1'; cv.style.cursor = 'pointer'; }
      else if (cv.dataset.brHover) { delete cv.dataset.brHover; cv.style.cursor = ''; }
    });
  }, 1000);

  window.CannelleBouteilleReponse = {
    // Test local, sans Firebase : une réponse arrive tout de suite.
    test(texte) { const s = lire(); s.list.push({ id: 'test-' + Date.now(), texte: String(texte || 'Coucou, j’ai trouvé ta bouteille !'), envoyeA: Date.now(), recuA: Date.now() }); ecrire(s); },
    ouvrir,
    reset() { put(KEY, JSON.stringify({ list: [] })); arrivee = null; },
    get etat() { return { liste: lire().list.map(x => ({ id: x.id, arrivee: !!x.arriveeA, lu: !!x.luA })), enCours: !!arrivee, pos: { ...pos } }; }
  };
})();
