/* Cannelle World — trois petites histoires (fichier autonome, styles injectés ici, aucun fichier image).
   - Jour 13, le soir : le cauchemar. Cannelle couine en dormant ; Kira choisit comment le rassurer, puis découvre
     de quoi il rêvait. Il se rendort, apaisé.
   - Jour 20, la nuit : le papillon de lumière. Un papillon bleu lumineux (dessiné par le code) passe devant Cannelle,
     qui le poursuit longtemps sur la carte. Quand il ralentit, Kira clique dessus et il se pose sur son museau.
   - Jour 41, en journée : la lettre de fan. Une fan écrit à Cannelle ; il dicte sa réponse et Kira l'aide à choisir
     ses mots. La lettre complète s'affiche, puis part.
   Chaque histoire n'arrive qu'une fois. Les jours comptent depuis la première visite et sont décalés par les absences ;
   une histoire qui n'a pas pu avoir lieu (pas le bon moment) est reproposée les jours suivants.
   Jamais pendant un autre petit événement de la carte, ni le même jour qu'un grand événement.
   Mode créateur : window.CannelleHistoires.cauchemar(), .papillon(), .lettre(), .reset() */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore;
  if (!R0?.prototype?.drawWorldObjects || !C) return;
  const KEY = 'cannelleHistoiresV1', PE_KEY = 'cannellePetitsEvenementsV1', DAY = 864e5;
  const CHIBI = 'images/quiz/chibi-professeur.webp';
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const now = () => Date.now();
  const st = () => { try { return JSON.parse(raw(KEY) || '{}') || {}; } catch (_) { return {}; } };
  const save = o => put(KEY, JSON.stringify({ ...st(), ...o }));
  const lireJSON = k => { try { return JSON.parse(raw(k) || '{}') || {}; } catch (_) { return {}; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const dog = R => R?.life?.actors?.get?.('cannelle') || null;
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  const reduced = () => { try { return !!window.CannelleUI?.reduced?.() || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const absents = () => (Number(raw('cannelleJoursAbsents')) || 0) * DAY;
  const Care = () => window.CannelleCare;
  function premierJour() { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw('cannelleSiteFirstVisitDate') || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : now(); }
  const jourIdx = () => Math.floor((now() - premierJour() - absents()) / DAY);
  const JOURS = { cauchemar: 13, papillon: 20, lettre: 41 };
  const auj = () => dayKey(now());
  function grandEvenementAujourdhui() {
    const a = auj();
    return [PE_KEY, 'cannelleMontgolfiereV1', 'cannellePecheV1', 'cannellePieV1'].some(k => lireJSON(k).lastDay === a);
  }
  function due(type) {
    const s = st()[type] || {};
    if (s.fait || jourIdx() < JOURS[type]) return false;
    if (s.plusTard && now() < s.plusTard) return false;
    return !grandEvenementAujourdhui();
  }
  function fait(type, extra) { save({ [type]: { ...(st()[type] || {}), fait: now(), ...extra } }); }
  function plusTard(type, h) { save({ [type]: { ...(st()[type] || {}), plusTard: now() + h * 3600e3 } }); }
  function libre() {
    if (window.cannelleTutorialRunning || raw('cannelleTutorielV1') !== 'done' || document.hidden || !onMap()) return false;
    try { if (window.CannelleUI?.blockingOverlay?.()) return false; } catch (_) {}
    if (document.querySelector('.cg-gift,.pn-chibi,.pn-ov,.dn-ov,.cg-chibi,.jc-ann,.pe-chibi,.pp-chibi,.ph-chibi,.pc-hud,dialog[open]')) return false;
    if (window.CannellePanne?.active?.()) return false;
    return true;
  }
  const heure = () => { const r = renderer(), h = Number(r?.hour); return Number.isFinite(h) ? h : new Date().getHours(); };
  const nuit = () => { try { return (C.weights(heure()).night || 0) > .5; } catch (_) { const h = new Date().getHours(); return h >= 21 || h < 6; } };

  /* ---------- La fenêtre du chibi (texte + choix) ---------- */
  const css = document.createElement('style');
  css.textContent = `
.ph-chibi{position:fixed;left:26px;bottom:22px;z-index:2147470000;display:flex;align-items:flex-end;gap:6px;max-width:min(680px,calc(100vw - 52px));font-family:Nunito,system-ui,sans-serif;animation:phIn .35s ease-out both}
@keyframes phIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.ph-chibi>img{width:160px;height:160px;flex:none;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}
.ph-chibi .ph-b{position:relative;margin-bottom:54px;background:#fffaf1;color:#3a2a1e;border:2px solid #e8c06a;border-radius:20px;padding:16px 20px 14px;box-shadow:0 18px 44px rgba(0,0,0,.4);min-width:300px}
.ph-chibi .ph-b:before{content:'';position:absolute;left:-11px;bottom:22px;width:18px;height:18px;background:#fffaf1;border-left:2px solid #e8c06a;border-bottom:2px solid #e8c06a;transform:rotate(45deg)}
.ph-chibi .ph-nom{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#c97b3d;margin-bottom:4px;font-weight:800}
.ph-chibi h3{margin:0 0 4px;font:700 20px/1.25 'Playfair Display',Georgia,serif;color:#3a2a1e}
.ph-chibi p{margin:0;font-size:16px;line-height:1.5;font-weight:600}
.ph-chibi .ph-lettre{margin:8px 0 2px;padding:12px 16px;border-radius:14px;border:1px solid #e6d3a8;background:repeating-linear-gradient(transparent 0 27px,rgba(166,123,60,.16) 27px 28px),#fffdf6;font:600 17px/28px 'Caveat','Segoe Print','Comic Sans MS',cursive;color:#3e2a16;white-space:pre-wrap;max-height:min(42vh,340px);overflow:auto}
.ph-chibi .ph-acts{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:12px}
.ph-chibi .ph-acts button{min-height:40px;padding:8px 16px;border-radius:999px;border:1px solid #e3cf9f;background:#fff;color:#5a3e22;font:800 14px Nunito,system-ui;cursor:pointer}
.ph-chibi .ph-acts button:hover{background:#fbf0d6}
.ph-chibi .ph-acts button.ph-main{border:0;background:linear-gradient(180deg,#e8b04f,#d4912d);color:#fff;box-shadow:0 6px 14px rgba(200,130,30,.35)}
.ph-chibi .ph-gain{display:inline-flex;align-items:center;gap:6px;margin-top:8px;padding:6px 12px;border-radius:999px;background:#fff1cf;color:#7a5216;font-weight:800;font-size:14px}
.ph-chibi .ph-gain img{width:20px;height:20px;object-fit:contain}
@media (max-height:720px){.ph-chibi>img{width:128px;height:128px}.ph-chibi .ph-b{margin-bottom:40px}.ph-chibi p{font-size:15px}}
@media (max-width:560px){.ph-chibi>img{width:96px;height:96px}.ph-chibi .ph-b{min-width:0}}
@media (prefers-reduced-motion: reduce){.ph-chibi{animation:none}}
body.ph-papillon .ld-building-labels,body.ph-papillon .ld-building-labels *{pointer-events:none!important}
body.ph-papillon .ld-building-labels{opacity:.3;transition:opacity .3s}`;
  document.head.append(css);
  let boite = null;
  function fermer() { boite?.remove(); boite = null; }
  // etape = { titre?, texte, lettre?, gain?, choix: [[label, fn, principal?]] } — pas modal : la carte reste cliquable
  function dire(etape) {
    fermer();
    boite = document.createElement('div'); boite.className = 'ph-chibi'; boite.setAttribute('role', 'status'); boite.setAttribute('aria-live', 'polite');
    boite.innerHTML = `<img src="${CHIBI}" alt="Cannelle"><div class="ph-b"><span class="ph-nom">Cannelle</span>${etape.titre ? `<h3>${esc(etape.titre)}</h3>` : ''}<p>${esc(etape.texte)}</p>${etape.lettre ? `<div class="ph-lettre">${esc(etape.lettre)}</div>` : ''}${etape.gain ? `<span class="ph-gain"><img src="images/currency/nugget-gold.webp" alt="">+${etape.gain} Nuggets</span>` : ''}<div class="ph-acts"></div></div>`;
    const acts = boite.querySelector('.ph-acts');
    for (const [label, fn, principal] of etape.choix || []) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (principal) b.className = 'ph-main';
      b.onclick = () => fn(); acts.append(b);
    }
    document.body.append(boite);
  }
  function joie(n) { const R = renderer(), a = dog(R); if (a) { a.joy = Math.min(100, (a.joy || 0) + n); try { R.life.careStore?.put(a); } catch (_) {} } }
  function gagner(n, raison) { if (n) window.cannelleEarnNuggets?.(n, raison); }

  /* ================= 1. Le cauchemar (jour 13, le soir) ================= */
  function cauchemar(test) {
    const fin = (texte, gain) => dire({ titre: 'Il s’est rendormi', texte, gain, choix: [['Bonne nuit Cannelle', () => { fermer(); if (!test) fait('cauchemar'); gagner(gain, 'le cauchemar de Cannelle'); joie(12); }, true]] });
    const reve = (comment) => dire({ titre: 'De quoi rêvait-il ?', texte: `${comment} Il ouvre un œil, encore tout tremblant… Tu veux savoir de quoi il rêvait ?`, choix: [
      ['Oui, raconte !', () => {
        const reves = [
          'Il rêvait que Shelby avait gagné la Course de Cannelle… et qu’on lui avait donné SA médaille. L’horreur absolue.',
          'Il rêvait qu’il n’y avait plus une seule Nugget dans tout Cannelle World. Plus une. Même pas une miette.',
          'Il rêvait qu’on lui faisait un shampoing anti-puces. Trois fois de suite. À l’eau froide.'
        ];
        dire({ texte: reves[Math.floor(Math.random() * reves.length)] + ' Il pousse un gros soupir, soulagé que ce ne soit qu’un rêve.', choix: [['Le rassurer', () => fin('Tu lui as dit que tout allait bien. Il a calé son museau dans ta main, puis s’est rendormi en ronflant tout doucement. Pour te remercier, il a laissé quelques Nuggets au pied du panier.', 15), true]] });
      }, true],
      ['Le laisser se rendormir', () => fin('Il garde son secret… Il tourne trois fois sur lui-même et se rendort, le museau sous la patte.', 10)]] });
    dire({ titre: 'Un petit bruit dans la nuit…', texte: 'Tu entends de tout petits couinements qui viennent de la maison de Cannelle. Il dort… mais ses pattes bougent dans tous les sens : il fait un cauchemar ! Qu’est-ce que tu fais ?', choix: [
      ['Le réveiller doucement', () => reve('Tu lui caresses le dos tout doucement. Ses pattes s’arrêtent de courir.'), true],
      ['Le couvrir avec sa couverture', () => reve('Tu remontes sa petite couverture jusqu’à ses oreilles. Il soupire, déjà un peu plus calme.')],
      ['Lui chanter une berceuse', () => reve('Tu lui chantes une berceuse à voix basse. Il remue la queue en dormant, à moitié réveillé.')],
      ...(test ? [] : [['Plus tard', () => { plusTard('cauchemar', 1); fermer(); }]])] });
  }
  const cauchemarPret = () => { const h = heure(); return due('cauchemar') && nuit() && (h >= 20 || h < 5); };

  /* ================= 2. Le papillon de lumière (jour 20, la nuit) =================
     Un papillon bleu lumineux passe devant Cannelle, qui le poursuit longtemps à travers la carte (plusieurs
     étapes). Quand le papillon ralentit enfin, Kira clique dessus et il se pose sur son museau. */
  const L = window.CannelleLife, ETAPES = 7;
  let pap = null; // { phase, x, y, etape, cible, ... }
  function nez(R, a) { const s = R.getScene(), k = C.depthScale(s, a.y) || 1, t = (s.dog?.size || 60) * k; return { x: a.x, y: a.y - t * .47, k, nezY: a.y - t * .37 }; }
  // Cannelle court vers un point : on lui donne le trajet quand sa vie choisit sa prochaine balade.
  if (L?.Life?.prototype?.choose) {
    const lp = L.Life.prototype, choose = lp.choose;
    lp.choose = function (scene, cfg, a, ...rest) {
      if (a?.id === 'cannelle' && a.__papTo) {
        const to = a.__papTo; delete a.__papTo;
        const base = scene._freeBase || scene, route = L.freePath(base, [a.x, a.y], to, true);
        if (route && route.length) {
          while (route.length > 1 && Math.hypot(route[0][0] - a.x, route[0][1] - a.y) < 14) route.shift();
          const nodes = [{ id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: a.pose || 'idle', pause: 0 }, ...route.map(([x, y], i) => ({ id: a.id + '-papillon-' + i, x, y, name: 'Le papillon', tag: 'walk', pose: 'idle', pause: 0 }))];
          a.node = nodes[0].id; a.freeNodes = nodes; scene.dog.nodes = nodes; a.freeGoal = nodes.at(-1); a.urgentFree = true;
          return { node: nodes.at(-1), route: nodes.slice(1).map(n => n.id), pose: 'idle', reason: 'Court après un papillon' };
        }
        if (pap) pap.sansRoute = true;
      }
      if (a?.id === 'cannelle' && pap && pap.phase === 'chasse') { a.wait = .3; return null; } // il ne pense qu'au papillon
      return choose.call(this, scene, cfg, a, ...rest);
    };
  }
  function ancrer(a) {
    if (!a || (a.freeNodes || []).some(n => n.id === a.node)) return;
    const n = { id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: 'idle', pause: 0 };
    a.freeNodes = [n]; a.node = n.id;
  }
  function courir(a, p) {
    if (a.attention && !a.attention.session) Care()?.release?.(a);
    ancrer(a); delete a.__calledOut;
    if (a.routineBrain) a.routineBrain.active = null;
    delete a.restMotion; delete a.bridge; delete a.validatedBlend;
    a.__papTo = [p.x, p.y]; a.route = []; a.goal = null; a.stage = 'rest'; a.state = a.pose = 'idle'; a.wait = 0;
  }
  function retenir(a, activite, assoir) {
    if (!a || !Care()?.attend) return;
    const nouveau = !a.attention;
    if (nouveau) Care().attend(a, 1e7);
    if (a.attention && !a.attention.session) {
      a.attention.remaining = 1e7; a.attention.idleState = 'sit'; a.activity = activite;
      if (assoir || nouveau) { a.row = 0; Care().sitDown?.(a, 0); } // assis face à nous, pour qu'on voie son museau
    }
  }
  // La prochaine étape : un endroit où l'on peut marcher, assez loin, en gardant à peu près la même direction.
  // Caché derrière un bâtiment ? (le papillon doit rester bien visible avec lui)
  function cache(s, x, y) {
    return (s.items || []).some(it => {
      if (!(it.y > y) || !it.width || !it.height) return false;
      const k = C.depthScale(s, it.y) || 1, w = it.width * k, h = it.height * k;
      return Math.abs(x - it.x) < w / 2 + 12 && y > it.y - h - 10;
    });
  }
  function prochaineCible(R, a) {
    const s = R.getScene(), base = s._freeBase || s;
    for (let i = 0; i < 60; i++) {
      const ang = (pap.dir ?? Math.random() * Math.PI * 2) + (Math.random() - .5) * (i < 20 ? 1.6 : 6.3), d = 150 + Math.random() * 130;
      const p = [a.x + Math.cos(ang) * d, a.y + Math.sin(ang) * d * .7];
      let route = null; try { route = L.freePath(base, [a.x, a.y], p, true); } catch (_) {}
      if (!route || !route.length) continue;
      let lg = 0, q = [a.x, a.y]; for (const r of route) { lg += Math.hypot(r[0] - q[0], r[1] - q[1]); q = r; }
      const fin = route.at(-1); if (lg > 520 || Math.hypot(fin[0] - a.x, fin[1] - a.y) < 90 || (i < 50 && cache(s, fin[0], fin[1]))) continue;
      pap.dir = Math.atan2(fin[1] - a.y, (fin[0] - a.x) * .7 || 1e-6);
      return { x: fin[0], y: fin[1] };
    }
    return null;
  }
  function papillon(test) {
    const R = renderer(), a = dog(R);
    if (!R || !a || pap || a.carry) return false;
    const n = nez(R, a);
    pap = { t0: performance.now(), x: n.x - 160 * n.k, y: n.y - 90 * n.k, phase: a.visit ? 'sortie' : 'chasse', etape: 0, cible: null, test: !!test, prochain: 0, trace: [] };
    if (a.visit) { try { window.CannelleSortir?.(a); } catch (_) {} pap.x = n.x + 40; pap.y = n.y - 60; }
    else nouvelleEtape(R, a);
    if (!test) { save({ papillon: { ...(st().papillon || {}), jour: auj() } }); put(PE_KEY, JSON.stringify({ ...lireJSON(PE_KEY), lastDay: auj() })); }
    dire({ titre: 'Un papillon de lumière !', texte: 'Cette nuit, un papillon bleu tout lumineux est venu taper à la fenêtre de Cannelle… Il ne le lâche plus des yeux et le suit partout sur la carte ! Regarde-le courir.', choix: [['Le suivre des yeux', fermer, true]] });
    return true;
  }
  function nouvelleEtape(R, a) {
    const c = prochaineCible(R, a);
    const fini = pap.etape >= ETAPES && (!cache(R.getScene(), a.x, a.y) || pap.etape >= ETAPES + 3); // il ne s'arrête pas derrière un bâtiment
    if (!c || fini) return finChasse(a);
    pap.etape++; pap.cible = c; pap.tEtape = performance.now(); pap.sansRoute = false; pap.relance = 0;
    courir(a, c);
  }
  function finChasse(a) {
    pap.phase = 'vole'; pap.tVole = performance.now(); pap.prochain = 0;
    retenir(a, 'Regarde un papillon', true);
    dire({ titre: 'Il ralentit enfin…', texte: 'Après cette grande course, le papillon tourne doucement autour de la tête de Cannelle, qui reprend son souffle. Clique sur le papillon pour qu’il se pose sur son museau !', choix: [['D’accord', fermer, true]] });
  }
  function finPapillon(pose) {
    const a = dog(renderer());
    if (!pap?.test) fait('papillon', { pose });
    setTimeout(() => { if (a?.attention && !a.attention.session) a.attention.remaining = 0; }, pose ? 6500 : 1500);
    if (pose) { joie(12); gagner(15, 'le papillon de lumière'); }
  }
  function annulerPapillon(plusTardH) {
    const a = dog(renderer()); if (a) { delete a.__papTo; if (a.attention && !a.attention.session) a.attention.remaining = 0; }
    if (pap && !pap.test && plusTardH) plusTard('papillon', plusTardH);
    pap = null; fermer();
  }
  function touchePapillon() {
    if (!pap || pap.phase !== 'vole') return;
    pap.phase = 'approche'; pap.tAp = performance.now(); pap.de = { x: pap.x, y: pap.y };
    fermer();
  }
  // Déroulé de la poursuite (indépendant du dessin)
  function suivrePapillon() {
    try {
      if (!pap) return;
      const R = renderer(), a = dog(R), t = performance.now();
      if (!R || !isMap(R) || !a || !onMap()) return annulerPapillon(1);
      if (pap.phase === 'sortie') {
        if (!a.visit) { pap.phase = 'chasse'; nouvelleEtape(R, a); }
        else if (t - pap.t0 > 30000) annulerPapillon(1);
      } else if (pap.phase === 'chasse') {
        if (a.visit || a.carry || a.specialMeal) return annulerPapillon(2);
        const arrive = a.stage !== 'travel' && !a.__papTo && Math.hypot(a.x - pap.cible.x, a.y - pap.cible.y) < 34;
        if (arrive || pap.sansRoute || t - pap.tEtape > 22000) {
          if (!pap.pause) pap.pause = t + 900 + Math.random() * 900; // le papillon le taquine un instant, puis repart
          else if (t > pap.pause) { pap.pause = 0; nouvelleEtape(R, a); }
        } else if (a.stage !== 'travel' && !a.route?.length && t - (pap.relance || pap.tEtape) > 3500) { pap.relance = t; a.wait = 0; courir(a, pap.cible); } // il n'est pas reparti : on relance
      } else if (pap.phase === 'vole') {
        retenir(a, 'Regarde un papillon');
        if (t - pap.tVole > 60000) { pap.phase = 'part'; pap.tPart = t; dire({ texte: 'Le papillon de lumière s’est envolé vers les étoiles… Cannelle le regarde partir, un peu déçu. C’était quand même une belle course !', choix: [['Au revoir papillon', fermer, true]] }); finPapillon(false); }
      }
    } catch (_) {}
  }
  setInterval(suivrePapillon, 200);
  function dessinerPapillon(g, x, y, k, t, battement) {
    const b = battement ?? (reduced() ? .6 : (Math.sin(t / 70) + 1) / 2); // 0 : ailes fermées, 1 : ouvertes
    g.save(); g.translate(x, y);
    // halo lumineux
    const pulse = reduced() ? 1 : .85 + .15 * Math.sin(t / 260);
    g.globalCompositeOperation = 'lighter';
    const h = g.createRadialGradient(0, 0, 0, 0, 0, 30 * k * pulse);
    h.addColorStop(0, 'rgba(140,210,255,.55)'); h.addColorStop(.35, 'rgba(70,140,255,.22)'); h.addColorStop(1, 'rgba(40,80,255,0)');
    g.fillStyle = h; g.beginPath(); g.arc(0, 0, 30 * k * pulse, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.scale(k, k);
    g.shadowColor = 'rgba(120,200,255,.95)'; g.shadowBlur = 10 * k;
    const aile = (cote) => {
      g.save(); g.scale(cote * (.25 + .75 * b), 1);
      const gh = g.createLinearGradient(0, -8, 10, 0); gh.addColorStop(0, '#5aa8ff'); gh.addColorStop(1, '#d6f4ff');
      g.fillStyle = gh; g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(4, -11, 13, -10, 11, -2); g.bezierCurveTo(10, 1, 4, 1, 0, 0); g.fill();
      const gb = g.createLinearGradient(0, 0, 8, 8); gb.addColorStop(0, '#4f7dff'); gb.addColorStop(1, '#b9a8ff');
      g.fillStyle = gb; g.beginPath(); g.moveTo(0, .5); g.bezierCurveTo(6, 1, 9, 6, 6, 8.5); g.bezierCurveTo(3, 9.5, 1, 5, 0, 1.5); g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = 'rgba(230,250,255,.9)'; g.lineWidth = .7; g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(4, -11, 13, -10, 11, -2); g.bezierCurveTo(10, 1, 4, 1, 0, 0); g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(9.4, -5.6, 1.1, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(5.2, 5.4, .9, 0, Math.PI * 2); g.fill();
      g.restore();
    };
    aile(-1); aile(1);
    g.shadowBlur = 0;
    g.fillStyle = '#1b2a5c'; g.beginPath(); g.ellipse(0, 1, 1.1, 4.4, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#cfe9ff'; g.lineWidth = .6; g.beginPath(); g.moveTo(-.4, -3); g.quadraticCurveTo(-2, -7, -3, -7.6); g.moveTo(.4, -3); g.quadraticCurveTo(2, -7, 3, -7.6); g.stroke();
    g.restore();
  }
  function dessinerTrace(g, k, t) { // poussière de lumière derrière lui
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const p of pap.trace) {
      const v = 1 - (t - p.t) / 1400; if (v <= 0) continue;
      g.fillStyle = `rgba(150,215,255,${(.7 * v).toFixed(3)})`; g.beginPath(); g.arc(p.x, p.y + (1 - v) * 10 * k, (1.2 + 1.4 * v) * k, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }
  const objets = R0.prototype.drawWorldObjects;
  R0.prototype.drawWorldObjects = function (scene) {
    const out = objets.apply(this, arguments);
    try {
      if (!isMap(this) || !pap) return out;
      const R = this, a = dog(R), g = R.ctx, t = performance.now(); if (!a) return out;
      const n = nez(R, a), k = n.k * 1.15; // même taille en vol et posé
      const dt = Math.min(.05, (t - (pap.tDessin || t)) / 1000); pap.tDessin = t;
      const vers = (cx, cy, vitesse) => { const dx = cx - pap.x, dy = cy - pap.y, d = Math.hypot(dx, dy); if (d > 1) { const s = Math.min(d, vitesse * dt); pap.x += dx / d * s; pap.y += dy / d * s; } return d; };
      if (pap.phase === 'sortie') {
        vers(n.x + Math.cos(t / 600) * 50 * n.k, n.y - 40 * n.k + Math.sin(t / 450) * 20 * n.k, 120);
      } else if (pap.phase === 'chasse') {
        // il vole un peu en avant de Cannelle, vers l'étape suivante, en zigzaguant
        const c = pap.cible || n, k2 = C.depthScale(R.getScene(), c.y) || 1;
        const devant = { x: c.x, y: c.y - 40 * k2 }, dDog = Math.hypot(a.x - c.x, a.y - c.y);
        const lead = Math.min(1, 70 / Math.max(1, Math.hypot(devant.x - pap.x, devant.y - pap.y)));
        if (pap.pause) vers(n.x + Math.cos(t / 260) * 34 * n.k, n.y - 16 * n.k + Math.sin(t / 200) * 18 * n.k, 160);
        else vers(devant.x + Math.sin(t / 180) * 16 * k2, devant.y + Math.cos(t / 140) * 12 * k2, dDog > 60 ? 95 : 140);
        pap.y += Math.sin(t / 95) * .6 * lead;
      } else if (pap.phase === 'vole') {
        if (t > pap.prochain) { const ang = Math.random() * Math.PI * 2, r = (40 + Math.random() * 45) * n.k; pap.cible2 = { x: n.x + Math.cos(ang) * r, y: n.y - 18 * n.k + Math.sin(ang) * r * .6 }; pap.prochain = t + 500 + Math.random() * 700; }
        pap.x += (pap.cible2.x - pap.x) * .05; pap.y += (pap.cible2.y - pap.y) * .05 + Math.sin(t / 110) * .5;
      } else if (pap.phase === 'approche') {
        const u = Math.min(1, (t - pap.tAp) / 1600), e = u * u * (3 - 2 * u);
        pap.x = pap.de.x + (n.x - pap.de.x) * e + Math.sin(u * 9) * 8 * (1 - u); pap.y = pap.de.y + (n.nezY - pap.de.y) * e - Math.sin(u * Math.PI) * 20;
        if (u >= 1) { pap.phase = 'pose'; pap.tPose = t; dire({ titre: 'Il s’est posé !', texte: 'Le papillon de lumière s’est posé sur le museau de Cannelle. Il louche, il n’ose plus respirer, et son nez brille tout bleu dans la nuit… C’est le plus beau moment de sa journée.', gain: 15, choix: [['Trop mignon', fermer, true]] }); finPapillon(true); }
      } else if (pap.phase === 'pose') {
        pap.x = n.x; pap.y = n.nezY;
        if (t - pap.tPose > 6000) { pap.phase = 'part'; pap.tPart = t; }
      } else if (pap.phase === 'part') {
        const u = (t - pap.tPart) / 3500; pap.x += 2.2; pap.y -= 1.8 + Math.sin(t / 120); if (u >= 1) { pap = null; return out; }
      }
      if (!reduced() && pap.phase !== 'pose' && (!pap.trace.length || t - pap.trace.at(-1).t > 45)) pap.trace.push({ x: pap.x + (Math.random() - .5) * 6 * k, y: pap.y + 3 * k, t });
      while (pap.trace.length && t - pap.trace[0].t > 1400) pap.trace.shift();
      dessinerTrace(g, k, t);
      const posé = pap.phase === 'pose';
      dessinerPapillon(g, pap.x, pap.y, k, t, posé ? (reduced() ? .45 : .4 + .25 * Math.sin(t / 700)) : undefined);
      pap.pos = { x: pap.x, y: pap.y, r: 14 * k };
    } catch (_) {}
    return out;
  };
  let lie = null, bas = null;
  function lier() {
    const r = renderer(); if (!r || !isMap(r) || lie === r.canvas) return;
    lie = r.canvas; const cv = r.canvas;
    cv.addEventListener('pointerdown', e => { bas = { x: e.clientX, y: e.clientY, id: e.pointerId }; }, true);
    cv.addEventListener('pointerup', e => {
      const R = renderer(); if (!R || !pap || pap.phase !== 'vole' || !bas || bas.id !== e.pointerId) return;
      const bouge = Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 6; bas = null; if (bouge || e.button !== 0) return;
      const p = R.point(e), z = R.camera?.zoom || 1, q = pap.pos;
      if (q && Math.hypot(p[0] - q.x, p[1] - q.y) < Math.max(q.r * 1.4, 26 / z)) { e.cannelleCarryHandled = true; touchePapillon(); }
    }, true);
  }
  const papillonPret = () => {
    if (!due('papillon') || !nuit()) return false;
    const R = renderer(), a = dog(R); if (!R || !a || a.carry || a.attention || a.specialMeal || a.__montgolfiere || a.__peche) return false;
    const w = R.weather || {}; return !((w.rain || 0) > .15 || (w.storm || 0) > .02 || (w.snow || 0) > .3);
  };

  /* ================= 3. La lettre de fan (jour 41, en journée) ================= */
  function lettre(test) {
    const rep = {};
    const lettreTxt = () => `Chère Lila,\n\nMerci pour ta jolie lettre, elle m’a fait remuer la queue pendant au moins dix minutes.\n\n${rep.beau}\n\n${rep.celebre}\n\n${rep.chats}\n\nGros câlins et plein de Nuggets,\nCannelle 🐾`;
    const envoyer = () => dire({ titre: 'Ta lettre est partie !', texte: 'Cannelle a signé avec sa patte (et un peu de sauce de nuggets). Lila va être folle de joie en la recevant. Il est très fier de son équipe d’écriture.', gain: 20, choix: [['Bravo Cannelle', () => { fermer(); if (!test) fait('lettre'); gagner(20, 'la lettre de fan'); joie(10); }, true]] });
    const relire = () => dire({ titre: 'Voilà la lettre', texte: 'Cannelle te tend la feuille, la tête penchée. Ça te va ?', lettre: lettreTxt(), choix: [['Envoyer la lettre', envoyer, true], ['Tout recommencer', () => q1()]] });
    const q3 = () => dire({ titre: 'Question 3 sur 3', texte: '« Est-ce que tu as peur des chats ? » Cannelle se gratte l’oreille, un peu gêné… Qu’est-ce qu’on lui répond ?', choix: [
      ['La vérité', () => { rep.chats = 'Pour les chats… disons qu’on se respecte. De loin. De très loin. Derrière une porte, si possible.'; relire(); }, true],
      ['Le héros', () => { rep.chats = 'Peur des chats ? Moi ? JAMAIS. (Sauf du gros chat roux du kiosque. Mais lui, il triche, il est énorme.)'; relire(); }],
      ['Changer de sujet', () => { rep.chats = 'Tu savais que les nuggets dorées existent ? Moi j’en ai une. Bref, parlons d’autre chose.'; relire(); }]] });
    const q2 = () => dire({ titre: 'Question 2 sur 3', texte: '« Comment tu fais pour être aussi célèbre ? » Cannelle bombe le torse. Il dicte…', choix: [
      ['Le travail', () => { rep.celebre = 'Pour être célèbre, il faut beaucoup travailler : dormir 18 heures par jour, manger des nuggets et être adorable. C’est épuisant.'; q3(); }, true],
      ['Le secret', () => { rep.celebre = 'C’est un secret… Mais je peux te le dire : c’est grâce à ma maîtresse. Elle s’occupe de tout, moi je fais juste le beau.'; q3(); }],
      ['La modestie', () => { rep.celebre = 'Célèbre, moi ? Je suis un chien comme les autres. (Les autres n’ont pas de pétitions à leur nom, mais bon.)'; q3(); }]] });
    const q1 = () => dire({ titre: 'Question 1 sur 3', texte: '« Est-ce que c’est vrai que tu es le plus beau chihuahua du monde ? » Cannelle te regarde : comment on répond à ça ?', choix: [
      ['« Oui, évidemment »', () => { rep.beau = 'Oui, c’est vrai, je suis le plus beau chihuahua du monde. C’est même officiel, il y a eu un quiz.'; q2(); }, true],
      ['« Je ne sais pas, peut-être… »', () => { rep.beau = 'Le plus beau du monde ? Je n’ose pas le dire… mais tout le monde le pense très fort.'; q2(); }],
      ['« Tous les chiens sont beaux »', () => { rep.beau = 'Tous les chiens sont beaux à leur façon. Mais entre nous… moi un peu plus.'; q2(); }]] });
    dire({ titre: 'Du courrier pour Cannelle !', texte: 'Cannelle a reçu une lettre d’une fan, Lila, de Bruxelles : « Cher Cannelle, je te suis depuis le début ! Est-ce que c’est vrai que tu es le plus beau chihuahua du monde ? Comment tu fais pour être aussi célèbre ? Et est-ce que tu as peur des chats ? » Il veut absolument lui répondre… mais il a besoin de ton aide pour écrire.', choix: [
      ['L’aider à répondre', q1, true],
      ...(test ? [] : [['Plus tard', () => { plusTard('lettre', 3); fermer(); }]])] });
  }
  const lettrePret = () => due('lettre') && heure() >= 9 && heure() < 21;

  /* ---------- Planification ---------- */
  setInterval(() => { try { lier(); } catch (_) {} }, 1000);
  setInterval(() => document.body.classList.toggle('ph-papillon', !!pap && ['vole', 'approche', 'pose'].includes(pap.phase)), 250);
  setInterval(() => {
    if (!libre() || boite || pap) return;
    const enqueue = window.CannelleUI?.enqueue;
    const lancer = (cle, fn) => { if (enqueue) enqueue({ key: cle, priority: 15, duration: 5000, discretionary: true, valid: () => onMap() && !boite && !pap, show: fn }); else fn(); };
    if (cauchemarPret()) lancer('histoire-cauchemar', () => cauchemar(false));
    else if (papillonPret()) lancer('histoire-papillon', () => papillon(false));
    else if (lettrePret()) lancer('histoire-lettre', () => lettre(false));
  }, 20000);

  window.CannelleHistoires = {
    cauchemar: () => cauchemar(true), papillon: () => papillon(true), lettre: () => lettre(true),
    reset() { put(KEY, '{}'); },
    get etat() { return { jour: jourIdx(), papillon: pap && pap.phase, ...st() }; },
    diag: () => ({ libre: libre(), boite: !!boite, pap: !!pap, grand: grandEvenementAujourdhui(), heure: heure(), nuit: nuit(), due: { cauchemar: due('cauchemar'), papillon: due('papillon'), lettre: due('lettre') }, prets: { cauchemar: cauchemarPret(), papillon: papillonPret(), lettre: lettrePret() } }),
    position: () => (pap?.pos ? { ...pap.pos } : null)
  };
})();
