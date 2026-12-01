/* Cannelle World — les affaires de Cannelle, toujours sur la carte.
   Sa gamelle, son bol d'eau et son coffre à jouets. On les déplace à la souris (on les attrape et on les pose).
   - l'assiette : on y pose soi-même les repas achetés ; la gamelle : on y verse les croquettes ;
   - le bol d'eau : on y verse une bouteille d'eau ; quand Cannelle a soif, il vient y boire, et le bol se vide ;
   - le coffre : tout s'y range (couverture, balle, gamelle, bol d'eau, assiette). Un clic l'ouvre : une barre en bas montre
     ce qu'il contient, on choisit quoi sortir ou ranger. On range aussi en glissant un objet sur le coffre.
   Par défaut, ils sont près de sa maison (ou sur son plancher s'il est posé). */
(function () {
  'use strict';
  const C = window.CannelleLandCore, L = window.CannelleLife;
  if (!C || !L) return;
  const KEY = 'cannelleAffairesV1', DIR = 'images/objets/';
  const DEF = { gamelle: { l: 25, img: ['gamelle'] }, bol: { l: 23, img: ['bol-vide', 'bol-plein'] }, coffre: { l: 34, img: ['coffre-ferme', 'coffre-ouvert'] }, assiette: { l: 29, img: ['assiette'] } };
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');
  const dog = r => r?.population?.find(p => p.actor?.id === 'cannelle')?.actor || r?.dog || null;
  const eau = (x, y) => !!window.CannelleBalle?.eau?.(x, y);
  const imgs = {}, nuits = {}; let prets = 0, total = 0;
  for (const k in DEF) for (const n of DEF[k].img) { total++; const i = new Image(); i.onload = () => { prets++; }; i.src = DIR + n + '.webp'; imgs[n] = i; }
  const ok = () => prets === total;
  let E = null; // { gamelle:{x,y}, bol:{x,y,plein}, coffre:{x,y,ouvert} }
  const lire = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(E)); } catch (_) {} };
  const libre = (base, p) => p[0] > 20 && p[1] > 300 && p[0] < base.width - 20 && p[1] < base.height - 20 && L.freeClear(base, p, p) && !eau(p[0], p[1]);
  function defauts(r) {
    const s = r.getScene(), base = s._freeBase || s, c = window.CannelleCoin?.centre?.(r), m = base.items.find(i => i.type === 'maison');
    const o = c || (m ? (() => { const d = C.doorPoint(base, m); return [d[0] + 70, d[1] + 46]; })() : [1350, 620]);
    const out = {}, pris = [];
    // le coffre se pose tout contre la maison de Cannelle, à côté de sa porte ; le reste un peu plus loin
    const porte = m ? C.doorPoint(base, m) : null;
    for (const [k, dx, dy] of [['coffre', -44, -6], ['gamelle', 8, 14], ['bol', 44, 4], ['assiette', 24, 34]]) {
      let p = null;
      if (k === 'coffre' && porte) for (const [ex, ey] of [[46, 14], [-46, 14], [52, 6], [-52, 6], [40, 24], [-40, 24], [60, 16], [-60, 16]]) { const q = [porte[0] + ex, porte[1] + ey]; if (libre(base, q)) { p = q; break; } }
      for (let ring = 0; ring < 260 && !p; ring += 14) for (let t = 0; t < 12 && !p; t++) {
        const g = t * Math.PI / 6, q = [o[0] + dx + Math.cos(g) * ring, o[1] + dy + Math.sin(g) * ring * .6];
        if (libre(base, q) && pris.every(z => Math.hypot(z[0] - q[0], z[1] - q[1]) > 30)) p = q;
      }
      p ||= [o[0] + dx, o[1] + dy]; pris.push(p); out[k] = { x: p[0], y: p[1] };
    }
    return out;
  }
  function etat(r) {
    if (E) return E;
    const v = lire(), d = defauts(r);
    E = { gamelle: { ...d.gamelle, ...(v?.gamelle || {}) }, bol: { plein: false, ...d.bol, ...(v?.bol || {}) }, coffre: { ...d.coffre, ...(v?.v >= 2 ? v.coffre || {} : {}), ouvert: false }, assiette: { ...d.assiette, ...(v?.assiette || {}) }, dedans: v?.dedans || { gamelle: true, bol: true, balle: true, assiette: true },
      // ce qu'on possède : au départ la gamelle, le bol et l'assiette ; le reste s'achète dans le coffre
      possede: v?.possede || (v ? { couverture: true, balle: true } : {}), v: 2 }; // (une partie d'avant garde sa couverture et sa balle ; v 2 : le coffre est replacé près de la maison)
    for (const k of JOUETS) if (E.dedans[k] === undefined) E.dedans[k] = true;
    if (E.dedans.assiette === undefined) E.dedans.assiette = true; // (anciennes sauvegardes : l'assiette arrive rangée dans le coffre) // au départ, tout est dans le coffre
    return E;
  }
  const image = k => k === 'assiette' ? 'assiette' : k === 'gamelle' ? 'gamelle' : k === 'bol' ? (E.bol.plein ? 'bol-plein' : 'bol-vide') : (E.coffre.ouvert || survolCoffre ? 'coffre-ouvert' : 'coffre-ferme');
  let survolCoffre = false;
  const JOUETS = ['balle', 'frisbee', 'ballon'], PRIX = { balle: 80, couverture: 150, frisbee: 200, ballon: 250 };
  const possede = k => !(k in PRIX) || !!E?.possede?.[k];
  const jouet = k => window.CannelleJouets?.[k] || null;
  let PH = null; // une photo souvenir se redessine : les affaires reprennent la place qu'elles avaient ce jour-là
  const dans = k => PH ? !!PH.dans[k] : !possede(k) || (k === 'couverture' ? !!window.CannelleCouverture?.rangee?.() : !!E?.dedans?.[k]);
  function boite(r, k) { const o = E[k], im = imgs[image(k)], kk = C.depthScale(r.getScene(), o.y), w = DEF[k].l * kk, h = w * im.naturalHeight / im.naturalWidth; return [o.x - w / 2, o.y - h, w, h]; }
  // un repas est-il posé sur la gamelle ? (alors c'est son assiette qu'on voit)
  const repasSur = (r, k) => { const g = E[k]; return k === 'gamelle' || k === 'assiette' ? (r.getScene().items || []).find(i => (k === 'gamelle' && i.__gamelle) || (i.id?.startsWith?.('placed-') && Math.hypot(i.x - g.x, i.y - g.y) < 3)) : null; };
  const repas = r => repasSur(r, 'gamelle');
  function nuit(n) { let c = nuits[n]; if (!c) { const im = imgs[n]; c = nuits[n] = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(14,22,58,.6)'; g.fillRect(0, 0, c.width, c.height); } return c; }
  let vu = 0, tenu = null;
  function extra(s) {
    vu++; const r = this; if (!ok() || !isMap(r)) return [];
    etat(r); let n = 0; try { n = C.weights(r.hour).night || 0; } catch (_) {}
    const out = [];
    for (const k in DEF) {
      if (repasSur(r, k)) continue; if (k !== 'coffre' && dans(k)) continue;
      const o = E[k];
      out.push({ y: tenu?.k === k ? 1e7 : o.y - 1, order: 0, draw: () => {
        const g = r.ctx, [x, y, w, h] = boite(r, k), nom = image(k);
        g.save(); if (tenu?.k === k) { g.globalAlpha = .9; g.translate(0, -4); }
        g.fillStyle = 'rgba(20,28,14,.2)'; g.beginPath(); g.ellipse(o.x, o.y - 1, w * .46, w * .14, 0, 0, 6.283); g.fill();
        g.drawImage(imgs[nom], x, y, w, h);
        if (n > .02) { g.globalAlpha *= Math.min(1, n); g.drawImage(nuit(nom), x, y, w, h); }
        g.restore();
      } });
    }
    return out;
  }
  function sous(r, p) { if (!ok()) return null; etat(r); for (const k of ['bol', 'gamelle', 'assiette', 'coffre']) { if (repasSur(r, k)) continue; if (k !== 'coffre' && dans(k)) continue; const [x, y, w, h] = boite(r, k); if (p[0] >= x && p[0] <= x + w && p[1] >= y && p[1] <= y + h) return k; } return null; }

  /* ---- les actions ---- */
  const dire = t => { try { window.CannelleService?.dire?.(t); } catch (_) {} };
  function cliquer(r, k) {
    if (k === 'bol' && E.bol.plein) { dire('Son bol est plein.'); return; }
    if (k === 'gamelle' || k === 'assiette' || k === 'bol') { // on choisit quoi servir : on le verse ou on le pose ensuite soi-même
      try { window.CannelleLand?.openFood?.(); } catch (_) {} return; }
    if (k === 'coffre') { E.coffre.ouvert = !E.coffre.ouvert; barre(); }
  }
  /* ---- le coffre : ce qu'il contient, sortir, ranger ---- */
  const NOMS = { gamelle: 'Gamelle', bol: 'Bol d’eau', assiette: 'Assiette', balle: 'Balle', couverture: 'Couverture', frisbee: 'Frisbee', ballon: 'Ballon de plage' }, ICONES = { couverture: 'couverture', balle: 'balle', gamelle: 'gamelle', bol: 'bol-vide', assiette: 'assiette', frisbee: 'frisbee', ballon: 'ballon-plage' }, FEMININ = ['gamelle', 'assiette', 'balle', 'couverture'];
  function pres(r, n) { // une place libre à côté du coffre
    const s = r.getScene(), base = s._freeBase || s, o = E.coffre, kk = C.depthScale(s, o.y);
    const essais = [[60, 22], [-60, 22], [0, 48], [84, -6], [-84, -6], [40, 52], [-40, 52], [110, 26], [-110, 26]];
    for (let i = 0; i < essais.length; i++) { const [dx, dy] = essais[(i + n) % essais.length], p = [o.x + dx * kk, o.y + dy * kk]; if (libre(base, p) && ['gamelle', 'bol', 'assiette'].every(k => dans(k) || Math.hypot(E[k].x - p[0], E[k].y - p[1]) > 24)) return p; }
    return [o.x + 60 * kk, o.y + 22 * kk];
  }
  function sortir(k) {
    const r = renderer(); if (!r || !dans(k) || !possede(k)) return;
    if (k === 'couverture') { const p = pres(r, 0); window.CannelleCouverture?.sortirDuCoffre?.(p[0], p[1]); }
    else if (JOUETS.includes(k)) { const p = pres(r, 2 + JOUETS.indexOf(k) * 2); E.dedans[k] = false; jouet(k)?._place?.(p[0], p[1]); }
    else { const p = pres(r, k === 'gamelle' ? 1 : k === 'bol' ? 3 : 5); E.dedans[k] = false; E[k].x = p[0]; E[k].y = p[1]; }
    save(); barre();
  }
  function ranger(k) {
    const r = renderer(); if (!r || dans(k)) return false;
    if (k === 'couverture') { const cv = window.CannelleCouverture; if (!cv || cv.tient?.()) return false; cv.ranger?.(); }
    else if (JOUETS.includes(k)) { E.dedans[k] = true; jouet(k)?.arreter?.(); }
    else { if (repasSur(r, k)) { dire(k === 'gamelle' ? 'Il y a encore des croquettes dans la gamelle.' : 'Il y a encore un repas dans l’assiette.'); return false; } E.dedans[k] = true; }
    save(); setTimeout(barre, 60); return true;
  }
  function acheter(k) {
    if (possede(k) || !(k in PRIX)) return;
    const w = window.CannelleTownUI?.wallet; if (!w) return;
    if (w.balance() < PRIX[k]) { dire('Il te manque ' + (PRIX[k] - w.balance()) + ' nuggets pour ' + (FEMININ.includes(k) ? 'la ' : 'le ') + NOMS[k].toLowerCase() + '.'); return; }
    if (!w.spend(PRIX[k])) return;
    E.possede[k] = true; if (k !== 'couverture') E.dedans[k] = true; save(); barre(); try { window.CannelleSouvenirs?.ajouter?.('coffre'); } catch (_) {}
    dire(NOMS[k] + ' acheté' + (FEMININ.includes(k) ? 'e' : '') + ' : ' + (FEMININ.includes(k) ? 'elle' : 'il') + ' t’attend dans le coffre.');
  }
  let barreEl = null;
  function barre() {
    if (!E?.coffre.ouvert) { if (barreEl) { const el = barreEl; barreEl = null; el.classList.remove('on'); setTimeout(() => el.remove(), 220); } return; }
    if (!document.getElementById('aff-style')) { const st = document.createElement('style'); st.id = 'aff-style'; st.textContent = `
#aff-coffre{position:fixed;left:50%;bottom:20px;transform:translate(-50%,18px);z-index:60;width:min(880px,calc(100vw - 32px));box-sizing:border-box;padding:14px 16px 16px;border-radius:24px;background:linear-gradient(180deg,#6b4526,#4a2e18 60%,#3c2412);border:2px solid #d9a85a;box-shadow:0 18px 50px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,225,170,.35),inset 0 0 0 4px rgba(40,22,8,.35);font-family:Nunito,system-ui,sans-serif;color:#fff3dc;opacity:0;transition:opacity .2s,transform .22s cubic-bezier(.2,.9,.3,1.2)}
#aff-coffre.on{opacity:1;transform:translate(-50%,0)}
#aff-coffre .aff-tete{display:flex;align-items:center;gap:12px;margin:0 2px 12px}
#aff-coffre .aff-tete img{width:46px;height:40px;object-fit:contain;filter:drop-shadow(0 3px 4px rgba(0,0,0,.4))}
#aff-coffre h4{margin:0;font:900 19px/1.1 Nunito,sans-serif;color:#ffe9bd;text-shadow:0 2px 0 rgba(40,20,5,.5)}
#aff-coffre .aff-tete p{margin:2px 0 0;font:700 12.5px/1.2 Nunito,sans-serif;color:#e9cfa2}
#aff-coffre .aff-x{margin-left:auto;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,236,196,.16);color:#ffe9bd;font:900 20px/1 Nunito,sans-serif;cursor:pointer}
#aff-coffre .aff-x:hover{background:rgba(255,236,196,.3)}
#aff-coffre .aff-grille{display:grid;grid-template-columns:repeat(7,1fr);gap:9px}
#aff-coffre .aff-c{position:relative;border-radius:16px;background:linear-gradient(180deg,#fffaf0,#f6e7cb);color:#3a2a1e;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 6px 9px;box-shadow:inset 0 -3px 0 rgba(160,110,50,.25),0 3px 8px rgba(0,0,0,.25);min-width:0}
#aff-coffre .aff-c .aff-im{height:54px;display:flex;align-items:center;justify-content:center}
#aff-coffre .aff-c img{max-width:66px;max-height:52px;object-fit:contain;filter:drop-shadow(0 3px 3px rgba(60,30,5,.3))}
#aff-coffre .aff-c b{font:900 13px/1.1 Nunito,sans-serif;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
#aff-coffre .aff-c small{font:800 10.5px/1 Nunito,sans-serif;color:#9a7b58;text-transform:uppercase;letter-spacing:.04em}
#aff-coffre .aff-c button{margin-top:4px;border:0;border-radius:999px;padding:8px 0;width:100%;font:900 12.5px/1 Nunito,sans-serif;cursor:pointer;background:#e8973a;color:#fff;box-shadow:0 2px 0 #b46a1c;transition:transform .1s,filter .15s}
#aff-coffre .aff-c button:hover{filter:brightness(1.08)}#aff-coffre .aff-c button:active{transform:translateY(2px);box-shadow:none}
#aff-coffre .aff-c.dehors{background:linear-gradient(180deg,#efe3cd,#e2d2b4)}
#aff-coffre .aff-c.dehors img{opacity:.4}
#aff-coffre .aff-c.dehors button{background:#7b6a55;box-shadow:0 2px 0 #54463a}
#aff-coffre .aff-c.verrou{background:linear-gradient(180deg,#5b4632,#47341f);color:#f3dfbb;box-shadow:inset 0 0 0 2px rgba(217,168,90,.45),0 3px 8px rgba(0,0,0,.25)}
#aff-coffre .aff-c.verrou img{filter:grayscale(.75) brightness(.8)}
#aff-coffre .aff-c.verrou small{color:#d9b988}
#aff-coffre .aff-c.verrou button{background:linear-gradient(180deg,#ffd45e,#f0a92a);color:#4a2e08;box-shadow:0 2px 0 #b97b12;display:flex;align-items:center;justify-content:center;gap:5px}
#aff-coffre .aff-c.verrou button.cher{filter:grayscale(.6);opacity:.75}
#aff-coffre .aff-c.verrou button i{width:11px;height:11px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#e08a12);box-shadow:inset 0 0 0 1px #9c5b06;display:inline-block}
@media (max-width:820px){#aff-coffre .aff-grille{grid-template-columns:repeat(4,1fr)}}`; document.head.appendChild(st); }
    if (!barreEl) { barreEl = document.createElement('div'); barreEl.id = 'aff-coffre'; document.body.appendChild(barreEl); requestAnimationFrame(() => barreEl?.classList.add('on')); }
    const solde = (() => { try { return window.CannelleTownUI?.wallet?.balance?.() ?? 0; } catch (_) { return 0; } })();
    barreEl.innerHTML = '<div class="aff-tete"><img src="' + DIR + 'coffre-ouvert.webp" alt=""><div><h4>Le coffre de Cannelle</h4><p>Sors ses affaires sur la carte. Pour ranger, glisse l’objet sur le coffre.</p></div><button type="button" class="aff-x" aria-label="Fermer le coffre">×</button></div><div class="aff-grille">' +
      Object.keys(NOMS).map(k => {
        if (!possede(k)) return '<div class="aff-c verrou"><div class="aff-im"><img src="' + DIR + ICONES[k] + '.webp" alt=""></div><b>' + NOMS[k] + '</b><small>à acheter</small><button type="button" data-achat="' + k + '"' + (solde < PRIX[k] ? ' class="cher"' : '') + '><i></i>' + PRIX[k] + '</button></div>';
        const d = dans(k); return '<div class="aff-c' + (d ? '' : ' dehors') + '"><div class="aff-im"><img src="' + DIR + ICONES[k] + '.webp" alt=""></div><b>' + NOMS[k] + '</b><small>' + (d ? 'dans le coffre' : 'sur la carte') + '</small><button type="button" data-k="' + k + '">' + (d ? 'Sortir' : 'Ranger') + '</button></div>'; }).join('') + '</div>';
    barreEl.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; dans(k) ? sortir(k) : ranger(k); });
    barreEl.querySelectorAll('[data-achat]').forEach(b => b.onclick = () => acheter(b.dataset.achat));
    barreEl.querySelector('.aff-x').onclick = () => { E.coffre.ouvert = false; barre(); };
  }
  // au-dessus du coffre ? (pour y glisser un objet)
  function surCoffre(r, x, y) { if (!E) return false; const [bx, by, bw, bh] = boite(r, 'coffre'); return x > bx - bw * .25 && x < bx + bw * 1.25 && y > by - bh * .3 && y < by + bh * 1.35; }
  // un repas acheté : on le pose soi-même dans l'assiette, les croquettes dans la gamelle, l'eau dans le bol (service.js)
  async function servir(type, scene, TownUI, r) {
    if (!ok() || !r || !isMap(r) || !window.CannelleService) return false; etat(r);
    return window.CannelleService.servir(type, scene, TownUI, r);
  }

  /* ---- attraper et déplacer ---- */
  let bound = null;
  function bind() {
    const r = renderer(); if (!r || !isMap(r)) return;
    const cur = r.extraObjects; let dedans = false;
    if (cur) { vu = 0; try { cur.call(r, r.getScene()); } catch (_) {} dedans = vu > 0; }
    if (!dedans) { const prev = cur; r.extraObjects = function (s) { return [...extra.call(this, s), ...((prev && prev.call(this, s)) || [])]; }; }
    const cv = r.canvas; if (bound === cv) return; bound = cv;
    cv.addEventListener('pointerdown', e => {
      const R = renderer(); if (!R || e.button !== 0 || window.cannelleTutorialRunning || document.querySelector('.ld-is-placing') || window.CannelleCouverture?.tient?.()) return;
      const p = R.point(e), k = sous(R, p); if (!k) return;
      e.stopImmediatePropagation(); e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      tenu = { id: e.pointerId, k, p0: p, x0: E[k].x, y0: E[k].y, dx: E[k].x - p[0], dy: E[k].y - p[1], bouge: false };
    }, true);
    cv.addEventListener('pointermove', e => {
      const R = renderer(); if (!R) return;
      if (tenu && tenu.id === e.pointerId) {
        e.stopImmediatePropagation(); const p = R.point(e);
        if (!tenu.bouge && Math.hypot(p[0] - tenu.p0[0], p[1] - tenu.p0[1]) > 5) { tenu.bouge = true; cv.style.cursor = 'grabbing'; }
        if (tenu.bouge) { E[tenu.k].x = p[0] + tenu.dx; E[tenu.k].y = p[1] + tenu.dy; survolCoffre = tenu.k !== 'coffre' && surCoffre(R, p[0], p[1]); }
        return;
      }
      if (!e.buttons && ok() && !document.querySelector('.ld-is-placing')) { const s = sous(R, R.point(e)); if (s) { cv.dataset.aff = '1'; cv.style.cursor = 'pointer'; } else if (cv.dataset.aff) { delete cv.dataset.aff; cv.style.cursor = ''; } }
    }, true);
    const fin = e => {
      if (!tenu || tenu.id !== e.pointerId) return;
      e.cannelleCarryHandled = true; e.stopImmediatePropagation(); const R = renderer(), t = tenu; tenu = null; cv.style.cursor = '';
      if (!t.bouge) return cliquer(R, t.k);
      if (survolCoffre) { survolCoffre = false; E[t.k].x = t.x0; E[t.k].y = t.y0; if (ranger(t.k)) dire(NOMS[t.k] + ' rangé' + (FEMININ.includes(t.k) ? 'e' : '') + ' dans le coffre.'); return; }
      const base = R.getScene()._freeBase || R.getScene(), o = E[t.k];
      if (!libre(base, [o.x, o.y])) { o.x = t.x0; o.y = t.y0; } // pas dans l'eau ni dans un mur : il revient à sa place
      save();
    };
    cv.addEventListener('pointerup', fin, true); cv.addEventListener('pointercancel', fin, true);
    cv.addEventListener('click', e => { if (e.cannelleCarryHandled) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  setInterval(bind, 700); bind();
  // la couverture ou la balle tenue au-dessus du coffre : il s'ouvre ; lâchée là, elle y est rangée
  let glisse = null;
  setInterval(() => {
    const r = renderer(); if (!r || !E || !ok() || !isMap(r) || tenu) return;
    const cv = window.CannelleCouverture, ec = cv?.etat?.();
    let quoi = null, p = null;
    if (cv?.tient?.() && ec?.centre) { quoi = 'couverture'; p = ec.centre; }
    else for (const k of JOUETS) { const eb = jouet(k)?.ouEst?.(); if (eb?.tenue && !dans(k)) { quoi = k; p = [eb.x, eb.y - (eb.z || 0)]; break; } }
    if (quoi) { const x = Array.isArray(p) ? p[0] : p.x, y = Array.isArray(p) ? p[1] : p.y; survolCoffre = surCoffre(r, x, y); glisse = { quoi, sur: survolCoffre }; return; }
    if (glisse) { const g = glisse; glisse = null; survolCoffre = false; if (g.sur && ranger(g.quoi)) dire(NOMS[g.quoi] + ' rangé' + (FEMININ.includes(g.quoi) ? 'e' : '') + ' dans le coffre.'); }
  }, 70);
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && E?.coffre.ouvert) { E.coffre.ouvert = false; barre(); } });
  window.addEventListener('hashchange', () => { if (E?.coffre.ouvert) { E.coffre.ouvert = false; barre(); } });

  window.CannelleAffaires = {
    pos: k => { const r = renderer(); if (!r || !ok()) return null; etat(r); return k !== 'coffre' && dans(k) ? null : [E[k].x, E[k].y]; },
    dans: k => E ? dans(k) : (k in PRIX), sortir, ranger, // (tant que rien n'est chargé, ce qui s'achète reste caché)
    coffre: r => { if (!ok() || !r) return null; etat(r); return [E.coffre.x, E.coffre.y]; },
    balle: r => { if (!ok() || !r) return null; etat(r); const kk = C.depthScale(r.getScene(), E.coffre.y); return [E.coffre.x + 30 * kk, E.coffre.y + 6]; },
    jouet: (r, k) => { if (!ok() || !r) return null; etat(r); const kk = C.depthScale(r.getScene(), E.coffre.y), n = Math.max(0, JOUETS.indexOf(k)); return [E.coffre.x + (30 + n * 22) * kk, E.coffre.y + 6 + n * 5]; },
    possede: k => !!E && possede(k), acheter, prix: PRIX,
    bolPlein: () => !!E?.bol.plein && !dans('bol'), vider: k => { if (k === 'bol' && E) { E.bol.plein = false; save(); } },
    repasSur: k => { const r = renderer(); return !!(r && E && repasSur(r, k)); }, remplirBol: () => { if (!E) return; E.bol.plein = true; save(); try { window.CannelleSouvenirs?.ajouter?.('premiere-eau'); } catch (_) {} },
    servir, _etat: () => E, _cliquer: k => cliquer(renderer(), k),
    _photo: {
      saisir(r) { if (!ok() || !r) return null; etat(r); const o = { dans: {}, plein: !!E.bol.plein }; for (const k of ['gamelle', 'bol', 'assiette', 'coffre']) o[k] = [Math.round(E[k].x), Math.round(E[k].y)]; for (const k of ['gamelle', 'bol', 'assiette', 'balle', 'frisbee', 'ballon', 'couverture']) o.dans[k] = dans(k) ? 1 : 0; return o; },
      poser(r, e) { if (!E || !e) return null; const av = E, avS = survolCoffre; E = { ...E, bol: { ...E.bol, plein: !!e.plein }, coffre: { ...E.coffre, ouvert: false } }; for (const k of ['gamelle', 'bol', 'assiette', 'coffre']) if (e[k]) E[k] = { ...E[k], x: e[k][0], y: e[k][1] }; PH = e; survolCoffre = false; return () => { E = av; PH = null; survolCoffre = avS; }; }
    }
  };
})();
