/* Cannelle World — la montgolfière (fichier autonome, styles injectés ici).
   Quelques fois pendant l'aventure, en journée et par beau temps, Cannelle s'offre un baptême de montgolfière.
   Il part pendant qu'il est dans un bâtiment (on ne le voit donc jamais disparaître) ; le chibi prévient ;
   le ballon traverse lentement la carte (de droite à gauche, puis un 2e passage de gauche à droite), Cannelle passe la tête par-dessus le bord de la nacelle, son ombre
   glisse sur l'herbe. On peut cliquer sur le ballon : il aboie et des cœurs s'envolent.
   Pendant ses deux passages, il lâche 5 petits parachutes : des sacs de Nuggets (30 chacun) qui descendent en se
   balançant et se posent sur des endroits libres de la carte. On clique sur un sac : les Nuggets sont pour Kira.
   Une fois le ballon sorti du cadre, Cannelle prolonge sa balade dans les nuages : il ne revient que 30 minutes plus
   tard (il reste invisible, à l'abri dans sa maison), et le chibi annonce son atterrissage.
   Aucune image : le ballon, le parachute et le sac sont dessinés par le code.
   Une seule fois : au jour 22 après la première visite (décalé par les absences),
   jamais le même jour qu'un autre petit événement (calendrier commun des événements).
   Mode créateur : window.CannelleMontgolfiere.lancer(), .retourMaintenant(), .reset(), .etat */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore;
  if (!R0?.prototype?.drawWorldObjects || !C) return;
  const CHIBI = 'images/quiz/chibi-professeur.webp';
  const KEY = 'cannelleMontgolfiereV1', PE_KEY = 'cannellePetitsEvenementsV1', DAY = 864e5, GAIN = 30, MAX = 1;
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const now = () => Date.now();
  const st = () => { try { return JSON.parse(raw(KEY) || '{}') || {}; } catch (_) { return {}; } };
  const save = o => put(KEY, JSON.stringify({ ...st(), ...o }));
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const dog = R => R?.life?.actors?.get?.('cannelle') || null;
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  const reduced = () => { try { return !!window.CannelleUI?.reduced?.() || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const absents = () => (Number(raw('cannelleJoursAbsents')) || 0) * DAY;
  // Un seul petit événement par jour : on le note aussi là où les autres événements regardent.
  function marquerJour() { try { const k = 'cannellePetitsEvenementsV1', o = JSON.parse(localStorage.getItem(k) || '{}') || {}; o.lastDay = dayKey(now()); localStorage.setItem(k, JSON.stringify(o)); } catch (_) {} }
  function premierJour() {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw('cannelleSiteFirstVisitDate') || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : now();
  }

  /* ---------- Images : l'événement n'existe que si elles sont là ---------- */
  /* ---------- Dessins faits en code (aucune image) ---------- */
  const CANNELLE = '#b8642e', CREME = '#f6e7c8', OR = '#e2b04a';
  function toile(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  // Le ballon : 300 x 400. Nacelle centrée de 39 % à 61 % de la largeur, bord haut à 80 % de la hauteur.
  let spriteBallon = null;
  function dessinerBallon() {
    if (spriteBallon) return spriteBallon;
    const c = toile(300, 400), g = c.getContext('2d'), cx = 150, top = 14, mid = 136, bas = 284, R = 118;
    const demi = y => y <= mid ? R * Math.sqrt(Math.max(0, 1 - Math.pow((mid - y) / (mid - top), 2))) : 21 + (R - 21) * Math.pow(Math.cos((y - mid) / (bas - mid) * Math.PI / 2), 1.25);
    const enveloppe = () => { g.beginPath(); for (let y = top; y <= bas; y += 2) g.lineTo(cx + demi(y), y); for (let y = bas; y >= top; y -= 2) g.lineTo(cx - demi(y), y); g.closePath(); };
    // les cordes, derrière la nacelle
    const nacG = 117, nacD = 183, rebord = 320;
    g.strokeStyle = 'rgba(90,60,35,.85)'; g.lineWidth = 1.6;
    for (const [x0, y0, x1] of [[cx - demi(262), 262, nacG + 3], [cx + demi(262), 262, nacD - 3], [cx - 14, bas + 8, nacG + 22], [cx + 14, bas + 8, nacD - 22]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, rebord); g.stroke(); }
    // le brûleur et sa petite flamme
    g.fillStyle = '#5b4a3c'; g.fillRect(cx - 9, bas + 6, 18, 7);
    const fl = g.createRadialGradient(cx, bas + 2, 1, cx, bas + 2, 16); fl.addColorStop(0, 'rgba(255,240,170,.95)'); fl.addColorStop(.45, 'rgba(255,170,60,.7)'); fl.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = fl; g.beginPath(); g.arc(cx, bas + 2, 16, 0, Math.PI * 2); g.fill();
    // l'enveloppe : des fuseaux cannelle et crème, comme une vraie sphère
    g.save(); enveloppe(); g.clip();
    const N = 10;
    for (let i = 0; i < N; i++) {
      const p0 = -Math.PI / 2 + i * Math.PI / N, p1 = p0 + Math.PI / N;
      g.beginPath();
      for (let y = top; y <= bas; y += 2) g.lineTo(cx + Math.sin(p0) * demi(y), y);
      for (let y = bas; y >= top; y -= 2) g.lineTo(cx + Math.sin(p1) * demi(y), y);
      g.closePath(); g.fillStyle = i % 2 ? CREME : CANNELLE; g.fill();
      // des pattes de chihuahua sur les fuseaux crème bien visibles
      const pm = (p0 + p1) / 2;
      if (i % 2 && Math.abs(pm) < 1.05) for (const y of [92, 196]) {
        const x = cx + Math.sin(pm) * demi(y), sx = Math.cos(pm) * .95 + .05;
        g.save(); g.translate(x, y); g.scale(sx, 1); g.fillStyle = 'rgba(184,100,46,.55)';
        g.beginPath(); g.ellipse(0, 4, 7, 6, 0, 0, Math.PI * 2); g.fill();
        for (const [dx, dy] of [[-7, -5], [-2.5, -9], [2.5, -9], [7, -5]]) { g.beginPath(); g.ellipse(dx, dy, 2.6, 3.2, 0, 0, Math.PI * 2); g.fill(); }
        g.restore();
      }
    }
    // bandes dorées
    g.fillStyle = OR; g.fillRect(0, mid - 6, 300, 11); g.fillRect(0, 248, 300, 6);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, mid - 6, 300, 2.5);
    // volume : lumière en haut à gauche, ombre à droite
    const vol1 = g.createRadialGradient(cx - 50, 70, 10, cx - 20, 120, 190);
    vol1.addColorStop(0, 'rgba(255,255,255,.42)'); vol1.addColorStop(.42, 'rgba(255,255,255,0)'); vol1.addColorStop(.8, 'rgba(70,30,8,.18)'); vol1.addColorStop(1, 'rgba(50,20,5,.42)');
    g.fillStyle = vol1; g.fillRect(0, 0, 300, 400);
    g.restore();
    g.save(); enveloppe(); g.strokeStyle = 'rgba(80,40,15,.55)'; g.lineWidth = 2; g.stroke(); g.restore();
    // la jupe sous l'enveloppe
    g.fillStyle = '#7d4a22'; g.beginPath(); g.moveTo(cx - 22, bas - 2); g.lineTo(cx + 22, bas - 2); g.lineTo(cx + 16, bas + 8); g.lineTo(cx - 16, bas + 8); g.closePath(); g.fill();
    // la nacelle en osier
    const fond = 388;
    g.save();
    g.beginPath(); g.moveTo(nacG, rebord + 4); g.lineTo(nacD, rebord + 4); g.lineTo(nacD - 5, fond - 4); g.quadraticCurveTo(nacD - 6, fond, nacD - 10, fond); g.lineTo(nacG + 10, fond); g.quadraticCurveTo(nacG + 6, fond, nacG + 5, fond - 4); g.closePath();
    const osier = g.createLinearGradient(nacG, 0, nacD, 0); osier.addColorStop(0, '#c48d52'); osier.addColorStop(.55, '#a8743e'); osier.addColorStop(1, '#7c5128');
    g.fillStyle = osier; g.fill(); g.clip();
    g.strokeStyle = 'rgba(70,40,15,.45)'; g.lineWidth = 1.4;
    for (let y = rebord + 12; y < fond; y += 8) { g.beginPath(); g.moveTo(nacG, y); g.lineTo(nacD, y); g.stroke(); }
    g.strokeStyle = 'rgba(255,230,190,.25)';
    for (let y = rebord + 8, r = 0; y < fond; y += 8, r++) for (let x = nacG + (r % 2) * 6; x < nacD; x += 12) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 6); g.stroke(); }
    g.restore();
    // le rebord, plus foncé et arrondi
    g.fillStyle = '#6e4420'; g.beginPath(); g.roundRect ? g.roundRect(nacG - 4, rebord - 4, nacD - nacG + 8, 11, 5) : g.rect(nacG - 4, rebord - 4, nacD - nacG + 8, 11); g.fill();
    g.fillStyle = 'rgba(255,220,170,.3)'; g.fillRect(nacG - 1, rebord - 3, nacD - nacG + 2, 2);
    spriteBallon = c; return c;
  }
  // Le parachute et son sac : 200 x 250, le bas du sac à 98 % de la hauteur.
  let spritePara = null;
  function dessinerPara() {
    if (spritePara) return spritePara;
    const c = toile(200, 250), g = c.getContext('2d'), cx = 100, cy = 78, rx = 88, ry = 66;
    const bord = x => cy + 6 * Math.abs(Math.sin((x - cx + rx) / (2 * rx) * Math.PI * 6)); // bord festonné
    // cordes
    g.strokeStyle = 'rgba(90,60,35,.8)'; g.lineWidth = 1.3;
    for (const x of [cx - rx + 4, cx - 30, cx + 30, cx + rx - 4]) { g.beginPath(); g.moveTo(x, cy + 4); g.lineTo(cx + (x - cx) * .12, 196); g.stroke(); }
    // dôme à fuseaux
    g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); for (let x = cx + rx; x >= cx - rx; x -= 2) g.lineTo(x, bord(x)); g.closePath(); g.clip();
    const dw = y => y >= cy ? rx : rx * Math.sqrt(Math.max(0, 1 - Math.pow((cy - y) / ry, 2)));
    for (let i = 0; i < 6; i++) {
      const p0 = -Math.PI / 2 + i * Math.PI / 6, p1 = p0 + Math.PI / 6; g.beginPath();
      for (let y = cy - ry; y <= cy + 14; y += 2) g.lineTo(cx + Math.sin(p0) * dw(y), y);
      for (let y = cy + 14; y >= cy - ry; y -= 2) g.lineTo(cx + Math.sin(p1) * dw(y), y);
      g.closePath(); g.fillStyle = i % 2 ? CREME : CANNELLE; g.fill();
    }
    const v = g.createRadialGradient(cx - 30, cy - 40, 5, cx, cy - 10, 110); v.addColorStop(0, 'rgba(255,255,255,.4)'); v.addColorStop(.5, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(60,25,5,.35)');
    g.fillStyle = v; g.fillRect(0, 0, 200, 250); g.restore();
    g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); for (let x = cx + rx; x >= cx - rx; x -= 2) g.lineTo(x, bord(x)); g.closePath(); g.strokeStyle = 'rgba(80,40,15,.55)'; g.lineWidth = 2; g.stroke(); g.restore();
    // le sac
    sacCanvas(g, cx, 245, 1.05);
    spritePara = c; return c;
  }
  // Un petit sac de toile noué, avec des Nuggets dorées qui dépassent (bas du sac en (x, yBas)).
  function sacCanvas(g, x, yBas, k) {
    g.save(); g.translate(x, yBas); g.scale(k, k);
    const nug = (nx, ny, r) => { const gr = g.createLinearGradient(0, ny - r, 0, ny + r); gr.addColorStop(0, '#ffe08a'); gr.addColorStop(1, '#d89a2b'); g.fillStyle = gr; g.beginPath(); g.ellipse(nx, ny, r * 1.25, r, nx * .02, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#b07a1e'; g.lineWidth = 1; g.stroke(); };
    nug(-8, -50, 7.5); nug(8, -51, 8); nug(0, -58, 7);
    const toileG = g.createRadialGradient(-8, -30, 4, 0, -22, 34); toileG.addColorStop(0, '#dcb47e'); toileG.addColorStop(1, '#8f6234');
    g.fillStyle = toileG; g.beginPath(); g.moveTo(-14, -44); g.bezierCurveTo(-30, -34, -30, -6, -20, -1); g.bezierCurveTo(-8, 2, 8, 2, 20, -1); g.bezierCurveTo(30, -6, 30, -34, 14, -44); g.closePath(); g.fill();
    g.strokeStyle = '#6d4622'; g.lineWidth = 1.5; g.stroke();
    g.strokeStyle = 'rgba(90,55,25,.3)'; g.lineWidth = 1; for (let i = -18; i <= 18; i += 6) { g.beginPath(); g.moveTo(i, -38); g.lineTo(i * 1.1, -4); g.stroke(); }
    g.fillStyle = '#c79b66'; g.beginPath(); g.moveTo(-15, -44); g.quadraticCurveTo(-12, -54, -4, -50); g.quadraticCurveTo(0, -56, 4, -50); g.quadraticCurveTo(12, -54, 15, -44); g.closePath(); g.fill(); g.strokeStyle = '#6d4622'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#7a4a22'; g.fillRect(-15, -45, 30, 4);
    g.restore();
  }
  // Le sac posé au sol, en SVG (c'est un bouton de la page, comme les cadeaux).
  const SAC_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="mgSacT" cx=".4" cy=".4" r=".75"><stop offset="0" stop-color="#dcb47e"/><stop offset="1" stop-color="#8f6234"/></radialGradient><linearGradient id="mgSacN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#d89a2b"/></linearGradient></defs>
    <g stroke="#b07a1e" stroke-width="1.2" fill="url(#mgSacN)"><ellipse cx="17" cy="95" rx="7" ry="4.6" transform="rotate(-12 17 95)"/><ellipse cx="84" cy="96" rx="6.5" ry="4.4" transform="rotate(10 84 96)"/><ellipse cx="42" cy="37" rx="8" ry="6"/><ellipse cx="57" cy="35" rx="8.5" ry="6.3"/><ellipse cx="50" cy="29" rx="7" ry="5.2"/></g>
    <path d="M33 44 C14 56 14 88 26 95 C40 101 60 101 74 95 C86 88 86 56 67 44 Z" fill="url(#mgSacT)" stroke="#6d4622" stroke-width="2"/>
    <g stroke="rgba(90,55,25,.3)" stroke-width="1.2"><path d="M34 52 L30 92"/><path d="M42 50 L40 96"/><path d="M50 49 L50 97"/><path d="M58 50 L60 96"/><path d="M66 52 L70 92"/></g>
    <path d="M32 45 C33 35 43 33 47 39 C50 33 55 33 56 39 C60 33 68 36 68 45 Z" fill="#c79b66" stroke="#6d4622" stroke-width="1.6"/>
    <rect x="31" y="43" width="38" height="5" rx="2" fill="#7a4a22"/></svg>`;

  /* ---------- Quand ---------- */
  function due() {
    const s = st();
    if ((s.vols || 0) >= MAX) return false;
    const pe = (() => { try { return JSON.parse(raw(PE_KEY) || '{}') || {}; } catch (_) { return {}; } })();
    if (pe.lastDay === dayKey(now()) || s.lastDay === dayKey(now())) return false; // un seul petit événement par jour
    // jours fixes : 7, 22 et 35 après la première visite (décalés par les absences) — calendrier commun des événements
    const JOURS = [22], n = s.vols || 0, prevu = JOURS[n], suivant = JOURS[n + 1], j = Math.floor((now() - premierJour() - absents()) / DAY);
    if (prevu == null || j < prevu) return false;
    if (suivant != null && j >= suivant) { save({ vols: n + 1 }); return false; }
    return true;
  }
  function beauTemps(R) {
    const w = R.weather || {};
    if ((w.rain || 0) > .1 || (w.storm || 0) > .02 || (w.snow || 0) > .3 || (w.fog || 0) > .5 || (w.wind || 0) > .65) return false;
    let l = { night: 0, sunset: 0 }; try { l = C.weights(R.hour); } catch (_) {}
    return (l.night || 0) < .08 && (l.sunset || 0) < .45;
  }
  function calme() {
    if (window.cannelleTutorialRunning || raw('cannelleTutorielV1') !== 'done' || document.hidden || !onMap()) return false;
    try { if (window.CannelleUI?.blockingOverlay?.()) return false; } catch (_) {}
    if (document.querySelector('.cg-gift,.pn-chibi,.pn-ov,.dn-ov,.cg-chibi,.jc-ann,.pe-chibi,dialog[open]')) return false;
    if (window.CannellePanne?.active?.()) return false;
    return true;
  }

  /* ---------- Le vol : deux passages, puis une demi-heure dans les nuages ---------- */
  const ABSENCE = 30 * 60000;                  // il atterrit 30 minutes après être sorti du cadre
  const LACHERS = [[.3, .68], [.22, .5, .78]];  // sacs lâchés pendant le 1er puis le 2e passage
  const BW = 140;                               // largeur du ballon (unités de la carte)
  let vol = null; // { p: passage en cours, chutes: [], coeurs: [] }
  const absent = () => { const r = st().retourA; return !!r && now() < r; };
  function passage(R, n) {
    const s = R.getScene(), marge = 160, sens = n === 1 ? -1 : 1; // 1er : de droite à gauche · 2e : de gauche à droite
    return { n, sens, t0: performance.now() + (n === 1 ? 0 : (reduced() ? 1000 : 4500)), duree: reduced() ? 24000 : 46000,
      x0: sens > 0 ? -marge : s.width + marge, x1: sens > 0 ? s.width + marge : -marge, y: (n === 1 ? 150 : 172) + Math.random() * 28, lachers: LACHERS[n - 1].slice() };
  }
  function lancer(force) {
    const R = renderer(), a = dog(R);
    if (!R || !a || vol || absent()) return false;
    // Il part pendant qu'il est dans un bâtiment : on ne le voit pas disparaître.
    if (!force && a.visit?.phase !== 'inside') return false;
    vol = { p: passage(R, 1), chutes: [], coeurs: [], annonceLacher: false };
    a.__montgolfiere = true;
    if (a.visit) a.visit.duration = Math.max(a.visit.duration || 0, (a.visit.time || 0) + 9999);
    save({ lastDay: dayKey(now()) }); marquerJour();
    chibi('Lève les yeux ! Cannelle s’est offert un baptême de montgolfière… Il est déjà dans la nacelle, les oreilles au vent. Clique sur le ballon pour lui faire coucou !', 'Je regarde !');
    return true;
  }
  function finir(interrompu) {
    if (!vol) return;
    const v = vol; vol = null;
    const R = renderer();
    // Rien n'est perdu : ce qui était en l'air se pose, ce qui n'était pas encore lâché est déjà au sol.
    for (const c of v.chutes) if (!c.pose) poserSac(c.to);
    if (R) { const reste = v.p.lachers.length + (v.p.n === 1 ? LACHERS[1].length : 0); for (let i = 0; i < reste; i++) poserSac(choisirCible(R, null)); }
    const s = st();
    save({ vols: (s.vols || 0) + 1, lastDay: dayKey(now()), retourA: now() + ABSENCE, annonceRetour: false });
    if (!interrompu) setTimeout(() => chibi('Le ballon s’éloigne derrière les montagnes… Cannelle a décidé de prolonger sa balade dans les nuages. Il devrait atterrir d’ici une petite demi-heure : repasse le voir !', 'D’accord'), 700);
  }
  // Pendant son absence, il reste à l'abri dans sa maison (on ne le voit pas) ; au bout de 30 minutes, il ressort.
  function absence(R, a) {
    const s = st(); if (!s.retourA || !a || vol) return;
    if (now() < s.retourA) {
      a.__montgolfiere = true;
      if (a.visit) a.visit.duration = Math.max(a.visit.duration || 0, (a.visit.time || 0) + 60);
      else {
        // (après un rechargement de la page) il rentre se mettre à l'abri chez lui, sans qu'on le voie
        const home = R?.getScene?.()?.items.find(i => i.type === 'maison');
        if (home && a.requestedVisit !== home.id && (!a.__mgMaison || performance.now() - a.__mgMaison > 20000)) { a.__mgMaison = performance.now(); try { window.CannelleEntrees?.goInside?.(home.id); } catch (_) {} }
      }
      return;
    }
    delete a.__montgolfiere; delete a.__mgMaison;
    if (a.visit) a.visit.duration = Math.min(a.visit.duration || 0, (a.visit.time || 0) + .5);
    a.joy = Math.min(100, (a.joy || 0) + 12);
    try { R.life.careStore?.put(a); } catch (_) {}
    save({ retourA: 0, annonceRetour: true });
  }
  // Où un sac va se poser : un endroit libre sous le ballon, loin des autres sacs.
  function choisirCible(R, xVise) {
    const s = R.getScene(), base = s._freeBase || s, L = window.CannelleLife, E = window.CannelleEspace;
    const pris = [...sacs(), ...(vol?.chutes || []).map(c => c.to)];
    const x0 = Math.max(220, Math.min(s.width - 220, xVise ?? s.width * (.25 + Math.random() * .5)));
    for (let r = 0; r < 600; r += 30) for (const dx of [0, -1, 1]) for (const y of [470, 430, 520, 390, 560, 600, 360]) {
      const x = x0 + dx * r, p = [x, y];
      if (x < 120 || x > s.width - 120) continue;
      if (pris.some(q => Math.hypot(q.x - x, q.y - y) < 70)) continue;
      if (L?.freeClear && !L.freeClear(base, p, p)) continue;
      if (E && !E.libre(R, x, y, 34, 30, 'sac-montgolfiere')) continue;
      return { x, y };
    }
    return { x: x0, y: 470 };
  }
  function sacs() { return st().sacs || []; }
  function poserSac(p) { const l = sacs(); l.push({ id: 'sac-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6), x: p.x, y: p.y }); save({ sacs: l }); }

  /* ---------- Dessin ---------- */
  // Pendant le vol et pendant sa demi-heure dans les nuages, Cannelle n'est pas au sol.
  const drawDog = R0.prototype.drawDog;
  if (drawDog) R0.prototype.drawDog = function (scene, actor, ...rest) {
    const a = actor || this.dog;
    if (a?.id === 'cannelle' && a.__montgolfiere) return;
    return drawDog.call(this, scene, actor, ...rest);
  };
  function tete(R) { const src = R.getScene?.()?.dog?.sheets?.sit; return src ? R.asset?.(src) : null; }
  function dessinerChute(R, scene, c, t) {
    const g = R.ctx, v = Math.min(1, (t - c.t0) / c.dur), e = v * v * (3 - 2 * v);
    const px = c.from.x + (c.to.x - c.from.x) * e + (reduced() ? 0 : Math.sin(v * 10 + c.phase) * 14 * (1 - v)), py = c.from.y + (c.to.y - c.from.y) * e;
    const pim = dessinerPara(), k = C.depthScale(scene, py) || 1, pw = 46 * k, ph = pw * pim.height / pim.width;
    g.save(); g.globalAlpha = .18 * v; g.fillStyle = '#10180c'; g.beginPath(); g.ellipse(c.to.x, c.to.y, 14 * k, 5 * k, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.save(); g.translate(px, py); g.rotate(reduced() ? 0 : Math.sin(v * 10 + c.phase + .6) * .12 * (1 - v)); g.drawImage(pim, -pw / 2, -ph, pw, ph); g.restore();
    if (v >= 1) { c.pose = true; poserSac(c.to); }
  }
  // Dessiné après les bâtiments et la grande roue : le ballon vole au-dessus de tout.
  const field = R0.prototype.drawWorldObjects;
  R0.prototype.drawWorldObjects = function (scene) {
    const out = field.apply(this, arguments);
    try {
      if (!isMap(this) || !vol) return out;
      const R = this, g = R.ctx, t = performance.now(), P = vol.p;
      // les parachutes déjà lâchés continuent de descendre, même pendant le demi-tour
      for (const c of vol.chutes) if (!c.pose) dessinerChute(R, scene, c, t);
      if (t < P.t0) { vol.pos = null; return out; } // demi-tour, hors du cadre
      const u = Math.min(1, (t - P.t0) / P.duree), im = dessinerBallon();
      const x = P.x0 + (P.x1 - P.x0) * u, bob = reduced() ? 0 : Math.sin(t / 1400) * 6, y = P.y + bob;
      const w = BW, h = w * im.height / im.width, rot = reduced() ? 0 : Math.sin(t / 2100) * .025;
      let l = { night: 0, sunset: 0 }; try { l = C.weights(R.hour); } catch (_) {}
      vol.pos = { x, y, w, h };
      // l'ombre du ballon glisse sur l'herbe, loin en dessous
      g.save(); g.globalAlpha = .16; g.fillStyle = '#10180c'; g.beginPath(); g.ellipse(x + 26, Math.min(scene.height - 40, y + 300), w * .34, w * .11, 0, 0, Math.PI * 2); g.fill(); g.restore();
      g.save(); g.translate(x, y); g.rotate(rot); if (P.sens > 0) g.scale(-1, 1); // il se retourne au 2e passage
      if ((l.sunset || 0) > .05) g.filter = `brightness(${(1 - .25 * l.sunset).toFixed(2)}) sepia(${(.3 * l.sunset).toFixed(2)})`;
      // Cannelle d'abord : le bord de la nacelle passe devant lui, seule sa tête dépasse.
      const sp = tete(R);
      if (sp) {
        const hw = w * .2, hh = hw * 90 / 102, sway = reduced() ? 0 : Math.sin(t / 650) * .06;
        g.save(); g.translate(0, h * .5 - h * .2 + hh * .18); g.rotate(sway); g.drawImage(sp, 80, 66, 102, 90, -hw / 2, -hh, hw, hh); g.restore();
      }
      g.drawImage(im, -w / 2, -h / 2, w, h);
      g.restore();
      // des cœurs quand on lui fait coucou
      vol.coeurs = vol.coeurs.filter(c => t - c.t0 < 1600);
      if (vol.coeurs.length) {
        g.save(); g.fillStyle = '#ff6f8e'; g.textAlign = 'center'; g.font = `${Math.round(w * .13)}px system-ui`;
        for (const c of vol.coeurs) { const v = (t - c.t0) / 1600; if (v < 0) continue; g.globalAlpha = 1 - v; g.fillText('♥', x + c.dx + Math.sin(v * 9 + c.dx) * 4, y + h * .32 - v * 60); }
        g.restore();
      }
      // les sacs : lâchés à des moments prévus de chaque passage
      while (P.lachers.length && u >= P.lachers[0]) {
        P.lachers.shift();
        vol.chutes.push({ from: { x, y: y + h * .45 }, to: choisirCible(R, x + P.sens * 60), t0: t, dur: reduced() ? 2500 : 8000, pose: false, phase: Math.random() * 6 });
        if (!vol.annonceLacher) { vol.annonceLacher = true; const p = document.querySelector('.mg-chibi p'); if (p) p.textContent = 'Oh ! Il lâche des petits parachutes par-dessus bord… Des sacs de Nuggets ! Regarde où ils se posent et clique dessus.'; }
      }
      if (u >= 1) {
        if (P.n === 1) {
          vol.p = passage(R, 2);
          const p = document.querySelector('.mg-chibi p'); if (p) p.textContent = 'Il fait demi-tour ! Cannelle repasse de l’autre côté pour un deuxième tour… et il a encore des sacs à lâcher.';
        } else if (vol.chutes.every(c => c.pose)) finir(false);
      }
    } catch (_) {}
    return out;
  };

  /* ---------- Le sac posé (un bouton, comme les cadeaux) ---------- */
  let couche = null;
  const css = document.createElement('style');
  css.textContent = `
.mg-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2}
.mg-layer button.mg-sac{position:absolute;left:0;top:0;width:var(--s,44px)!important;height:var(--s,44px)!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;background:none!important;box-shadow:none!important;border-radius:0!important;cursor:pointer;pointer-events:auto;transform-origin:50% 100%}
.mg-sac svg{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 5px 5px rgba(30,18,8,.35));transform-origin:50% 100%;animation:mgSac 2.6s ease-in-out infinite}
.mg-sac::after{content:'';position:absolute;inset:-30%;border-radius:50%;background:radial-gradient(rgba(255,222,120,.6),rgba(255,222,120,0) 62%);z-index:-1;animation:mgGlow 2.6s ease-in-out infinite}
.mg-sac:hover svg,.mg-sac:focus-visible svg{animation:mgWiggle .5s ease-in-out infinite}
.mg-sac:focus-visible{outline:3px solid #ffd27a;outline-offset:6px;border-radius:12px}
.mg-sac.open svg{animation:mgOpen .5s ease-in forwards}
@keyframes mgSac{0%,70%,100%{transform:scale(1)}80%{transform:scale(1.06,.94)}90%{transform:scale(.97,1.03)}}
@keyframes mgGlow{0%,100%{opacity:.5;transform:scale(.92)}50%{opacity:1;transform:scale(1.05)}}
@keyframes mgWiggle{0%,100%{transform:rotate(0)}25%{transform:rotate(-6deg)}75%{transform:rotate(6deg)}}
@keyframes mgOpen{40%{transform:scale(1.25,.85)}100%{transform:scale(1.5);opacity:0}}
.mg-chibi p{transition:opacity .2s}
@media (prefers-reduced-motion: reduce){.mg-sac svg,.mg-sac::after{animation:none}}`;
  document.head.append(css);
  function placerSacs() {
    const R = renderer(); const l = sacs();
    if (!R || !isMap(R) || !onMap()) { if (couche) couche.replaceChildren(); return; }
    if (!couche || !couche.isConnected) { couche = document.createElement('div'); couche.className = 'mg-layer'; R.canvas.after(couche); }
    const c = R.camera, z = c.zoom || 1, s = R.getScene();
    for (const b of l) {
      let el = couche.querySelector(`[data-id="${b.id}"]`);
      if (!el) {
        el = document.createElement('button'); el.type = 'button'; el.className = 'mg-sac'; el.dataset.id = b.id; el.setAttribute('aria-label', 'Sac de Nuggets');
        el.innerHTML = SAC_SVG;
        el.addEventListener('pointerdown', e => e.stopPropagation());
        el.addEventListener('click', e => { e.stopPropagation(); ouvrirSac(b.id, el); });
        couche.append(el);
        window.CannelleEspace?.occuper('sac-montgolfiere-' + b.id, b.x, b.y, 34, 30);
      }
      const k = C.depthScale(s, b.y) || 1, size = Math.max(30, Math.min(70, 32 * k * z));
      el.style.setProperty('--s', size + 'px');
      el.style.transform = `translate(${c.x + b.x * z - size / 2}px,${c.y + b.y * z - size}px)`;
    }
    for (const el of [...couche.children]) if (el.classList.contains('mg-sac') && !el.classList.contains('open') && !l.some(b => b.id === el.dataset.id)) el.remove();
  }
  function ouvrirSac(id, el) {
    const l = sacs(); if (!l.some(b => b.id === id) || el.classList.contains('open')) return;
    el.classList.add('open'); el.disabled = true;
    save({ sacs: l.filter(b => b.id !== id) });
    window.CannelleEspace?.liberer('sac-montgolfiere-' + id);
    window.cannelleEarnNuggets?.(GAIN, 'le parachute de la montgolfière');
    const R = renderer(), b = l.find(x => x.id === id);
    if (R && b && couche) {
      const c = R.camera, z = c.zoom || 1, n = document.createElement('div');
      n.className = 'cg-burst'; n.textContent = '+' + GAIN + ' Nuggets';
      n.style.left = (c.x + b.x * z) + 'px'; n.style.top = (c.y + b.y * z - 34) + 'px';
      couche.append(n); setTimeout(() => n.remove(), 1700);
    }
    setTimeout(() => el.remove(), 520);
  }

  /* ---------- Le chibi ---------- */
  function chibi(texte, bouton) {
    document.querySelector('.mg-chibi')?.remove();
    const box = document.createElement('div'); box.className = 'cg-chibi mg-chibi'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); // pas modal : la carte reste cliquable
    box.innerHTML = `<img src="${CHIBI}" alt="Cannelle"><div class="cg-b"><b>Cannelle</b><p></p><div class="cg-acts"><button type="button"></button></div></div>`;
    box.querySelector('p').textContent = texte; box.querySelector('button').textContent = bouton;
    box.querySelector('button').onclick = () => box.remove();
    document.body.append(box);
    setTimeout(() => box.remove(), 16000);
  }

  /* ---------- Clic sur le ballon : il aboie, des cœurs s'envolent ---------- */
  let lie = null, bas = null;
  function toucheBallon(p) { const b = vol?.pos; return b && Math.abs(p[0] - b.x) < b.w * .5 && Math.abs(p[1] - b.y) < b.h * .5; }
  function lier() {
    const r = renderer(); if (!r || !isMap(r) || lie === r.canvas) return;
    lie = r.canvas; const cv = r.canvas;
    cv.addEventListener('pointerdown', e => { bas = { x: e.clientX, y: e.clientY, id: e.pointerId }; }, true);
    cv.addEventListener('pointerup', e => {
      const R = renderer(); if (!R || !vol || !bas || bas.id !== e.pointerId) return;
      const bouge = Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 6; bas = null; if (bouge || e.button !== 0) return;
      if (!toucheBallon(R.point(e))) return;
      e.cannelleCarryHandled = true;
      const t = performance.now(); for (let i = 0; i < 3; i++) vol.coeurs.push({ t0: t + i * 160, dx: (i - 1) * 10 });
      if (couche && vol.pos) {
        const c = R.camera, z = c.zoom || 1, n = document.createElement('div');
        n.className = 'cg-burst'; n.textContent = 'Ouaf !';
        n.style.left = (c.x + vol.pos.x * z) + 'px'; n.style.top = (c.y + (vol.pos.y + vol.pos.h * .2) * z) + 'px';
        couche.append(n); setTimeout(() => n.remove(), 1700);
      }
    }, true);
    cv.addEventListener('pointermove', e => {
      const R = renderer(); if (!R) return;
      if (vol && toucheBallon(R.point(e))) { cv.dataset.mgHover = '1'; cv.style.cursor = 'pointer'; }
      else if (cv.dataset.mgHover) { delete cv.dataset.mgHover; cv.style.cursor = ''; }
    });
  }

  /* ---------- Boucle ---------- */
  function tick() {
    try {
      lier(); placerSacs();
      const R = renderer(), a = dog(R);
      if (vol) {
        // Kira quitte la carte : le vol s'arrête proprement, les sacs restent pour plus tard.
        if (!onMap() || !R || !isMap(R)) finir(true);
        else if (a?.visit) a.visit.duration = Math.max(a.visit.duration || 0, (a.visit.time || 0) + 60);
      } else if (R && isMap(R)) {
        absence(R, a);
        // Il vient d'atterrir : on le dit dès que Kira est sur la carte.
        if (st().annonceRetour && calme()) { save({ annonceRetour: false }); chibi('Atterrissage réussi ! Cannelle est revenu tout ébouriffé, la tête encore dans les nuages. Il a vu toute la ville d’en haut… et il t’a laissé des petits cadeaux en passant.', 'Bon retour Cannelle'); }
      }
    } catch (_) {}
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  setInterval(() => {
    const R = renderer();
    if (vol || !R || !isMap(R) || !due() || !beauTemps(R) || !calme()) return;
    lancer(false);
  }, 4000);

  window.CannelleMontgolfiere = {
    lancer: () => lancer(true),
    jour: () => ({ due: due() }),
    reset() { put(KEY, '{}'); const a = dog(renderer()); if (a) { delete a.__montgolfiere; delete a.__mgMaison; } },
    // pour tester le retour sans attendre 30 minutes
    retourMaintenant() { if (st().retourA) save({ retourA: now() - 1 }); },
    get etat() { return { vol: !!vol, ...st() }; },
    position: () => (vol?.pos ? { x: vol.pos.x, y: vol.pos.y } : null),
    // aperçu des dessins (mode créateur)
    dessins: () => ({ ballon: dessinerBallon(), parachute: dessinerPara() })
  };
})();
