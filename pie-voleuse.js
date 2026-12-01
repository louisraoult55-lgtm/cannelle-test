/* Cannelle World — la pie voleuse (fichier autonome, styles injectés ici, aucun fichier image).
   En journée, une pie se pose près de Cannelle, sautille l'air de rien… et lui chipe ce qu'il a de plus brillant
   (la 1re fois sa Nugget dorée, la 2e fois sa médaille). Cannelle aboie, le chibi demande de l'aide.
   La pie se pose de toit en toit (de moins en moins longtemps) : il faut cliquer sur elle quand elle est posée.
   Trois touches : épuisée, elle survole Cannelle et lui rend son trésor en le lâchant devant lui (+ Nuggets).
   Au bout de 8 sauts sans 3 touches, elle file vers les montagnes… et revient le lendemain retenter sa chance.
   Ça n'entre pas dans le 100 % : rater la pie ne bloque jamais rien.
   Une seule fois : au jour 31 après la première visite (décalé par les absences), jamais le même jour qu'un
   autre petit événement (calendrier commun des événements).
   Mode créateur : window.CannellePie.lancer(), .reset(), .etat */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore, L = window.CannelleLife;
  if (!R0?.prototype?.drawWorldObjects || !C || !L) return;
  const KEY = 'cannellePieV1', PE_KEY = 'cannellePetitsEvenementsV1', MG_KEY = 'cannelleMontgolfiereV1', DAY = 864e5;
  const CHIBI = 'images/quiz/chibi-professeur.webp';
  const BUTINS = [
    { id: 'nugget', nom: 'sa Nugget dorée', gain: 100 },
    { id: 'medaille', nom: 'sa médaille', gain: 120 }
  ];
  const SAUTS = 11, TOUCHES = 4, POSE = [2000, 1750, 1550, 1400, 1250, 1150, 1050, 980, 920, 860, 800];
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const now = () => Date.now();
  const st = () => { try { return JSON.parse(raw(KEY) || '{}') || {}; } catch (_) { return {}; } };
  const save = o => put(KEY, JSON.stringify({ ...st(), ...o }));
  const lireJSON = k => { try { return JSON.parse(raw(k) || '{}') || {}; } catch (_) { return {}; } };
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const dog = R => R?.life?.actors?.get?.('cannelle') || null;
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  const reduced = () => { try { return !!window.CannelleUI?.reduced?.() || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const absents = () => (Number(raw('cannelleJoursAbsents')) || 0) * DAY;
  const Care = () => window.CannelleCare;
  function marquerJour() { try { const o = lireJSON(PE_KEY); o.lastDay = dayKey(now()); localStorage.setItem(PE_KEY, JSON.stringify(o)); } catch (_) {} }
  function premierJour() { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw('cannelleSiteFirstVisitDate') || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : now(); }

  /* ---------- Quand ---------- */
  function due() {
    const s = st(), n = s.reussis || 0; if (n >= 1) return false; // une seule fois
    const auj = dayKey(now());
    if (lireJSON(PE_KEY).lastDay === auj || lireJSON(MG_KEY).lastDay === auj || lireJSON('cannellePecheV1').lastDay === auj || s.lastDay === auj) return false;
    if (lireJSON(MG_KEY).retourA > now()) return false;
    // jours fixes : 10 et 29 après la première visite (décalés par les absences) — calendrier commun des événements.
    // Ratée, elle revient le lendemain retenter sa chance : trois essais au plus, pour ne pas bloquer les autres événements.
    const JOURS = [31], prevu = JOURS[n], suivant = JOURS[n + 1], j = Math.floor((now() - premierJour() - absents()) / DAY);
    if (prevu == null || j < prevu) return false;
    if (suivant != null && j >= suivant) { save({ reussis: n + 1, next: 0 }); return false; }
    return now() >= (s.next || 0);
  }
  function beauTemps(R) {
    const w = R.weather || {};
    if ((w.rain || 0) > .25 || (w.storm || 0) > .02 || (w.snow || 0) > .4) return false;
    let l = { night: 0 }; try { l = C.weights(R.hour); } catch (_) {}
    return (l.night || 0) < .1;
  }
  function calme() {
    if (window.cannelleTutorialRunning || raw('cannelleTutorielV1') !== 'done' || document.hidden || !onMap()) return false;
    try { if (window.CannelleUI?.blockingOverlay?.()) return false; } catch (_) {}
    if (document.querySelector('.cg-gift,.pn-chibi,.pn-ov,.dn-ov,.cg-chibi,.jc-ann,.pe-chibi,dialog[open]')) return false;
    if (window.CannellePanne?.active?.()) return false;
    return true;
  }
  const libre = a => a && !a.visit && !a.carry && !a.attention && !a.specialMeal && a.stage !== 'up' && !a.__montgolfiere && !a.__peche;

  /* ---------- Cannelle : on le retient assis pendant la poursuite ---------- */
  function retenir(a, texte) {
    if (!a || !Care()?.attend) return;
    const first = !a.attention;
    if (first) Care().attend(a, 1e7);
    if (a.attention && !a.attention.session) {
      a.attention.remaining = 1e7; a.attention.idleState = 'pantSit'; a.activity = texte;
      if (first) { if (Care().sitDown) Care().sitDown(a, 0); else { a.row = 0; a.state = 'sitDown'; a.elapsed = 0; a.attention.actionRemaining = .66; } }
    }
  }
  function lacher(a) { if (a?.attention && !a.attention.session) a.attention.remaining = 0; }

  /* ---------- Les toits où elle se pose ---------- */
  function perchoirs(R) {
    const s = R.getScene(), base = s._freeBase || s, out = [];
    for (const it of base.items || []) {
      const cat = (base.catalog || []).find(c => c.id === it.type);
      if (cat?.category !== 'building' || !it.width || !it.height) continue;
      // sur un bord du toit (pas au milieu, où se trouve l'icône du bâtiment)
      out.push({ x: it.x + (Math.random() < .5 ? -1 : 1) * it.width * (.24 + Math.random() * .08), y: it.y - it.height * .8, nom: it.name || cat?.name || '' });
    }
    return out;
  }
  function solLibre(R, x, y) {
    const s = R.getScene(), base = s._freeBase || s;
    for (let r = 0; r < 200; r += 12) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, p = [x + Math.cos(a) * r, y + Math.abs(Math.sin(a)) * r]; if (L.freeClear(base, p, p)) return { x: p[0], y: p[1] }; }
    return { x, y };
  }

  /* ---------- Le jeu ---------- */
  let jeu = null; // { phase, butin, pie:{x,y,sens,...}, touches, sauts, ... }
  function lancer(force) {
    const R = renderer(), a = dog(R);
    if (!R || !a || jeu) return false;
    if (force && a.visit) { window.CannelleSortir?.(a); return false; } // test : on le fait d'abord sortir du bâtiment
    if (!libre(a)) { if (!force || a.visit || a.carry || a.__montgolfiere || a.__peche) return false; lacher(a); }
    const s = st(), butin = BUTINS[Math.min(BUTINS.length - 1, s.reussis || 0)], sc = R.getScene(), k = C.depthScale(sc, a.y) || 1;
    // Cannelle, son trésor posé à côté de lui, puis la pie un peu plus loin : du côté du centre de la carte
    const cote = a.x < sc.width / 2 ? 1 : -1, sol = { x: a.x + cote * 22 * k, y: a.y + 6 * k }, sens = Math.random() < .5 ? 1 : -1;
    const depart = { x: sens > 0 ? -80 : sc.width + 80, y: 60 + Math.random() * 60 };
    jeu = { phase: 'arrivee', t0: performance.now(), butin, sol, touches: 0, sauts: 0, perchs: perchoirs(R), plumes: [], force: !!force,
      side: cote, kS: k * 1.15, pie: { x: depart.x, y: depart.y, sens: -cote, vol: { from: depart, to: { x: sol.x + cote * 34 * k * 1.15, y: sol.y }, t0: performance.now(), dur: reduced() ? 600 : 2600, h: 60 } } };
    save({ lastDay: dayKey(now()) }); marquerJour();
    retenir(a, 'Garde son trésor');
    return true;
  }
  function voler(to, dur, h) { const p = jeu.pie; p.vol = { from: { x: p.x, y: p.y }, to, t0: performance.now(), dur: reduced() ? Math.min(dur, 500) : dur, h: h ?? 50 }; p.sens = to.x >= p.x ? 1 : -1; }
  function prochainToit() {
    const R = renderer(); if (!R || !jeu) return;
    if (jeu.sauts >= SAUTS) return echec();
    const p = jeu.pie, choix = jeu.perchs.filter(q => Math.hypot(q.x - p.x, q.y - p.y) > 160);
    const q = (choix.length ? choix : jeu.perchs)[Math.floor(Math.random() * (choix.length || jeu.perchs.length))];
    if (!q) return echec();
    jeu.sauts++; jeu.phase = 'vole'; jeu.perche = null;
    voler({ x: q.x, y: q.y }, 700 + Math.min(380, Math.hypot(q.x - p.x, q.y - p.y) * .6), 70);
  }
  function touche() {
    if (!jeu || jeu.phase !== 'pose') return;
    jeu.touches++;
    const p = jeu.pie, t = performance.now();
    for (let i = 0; i < 9; i++) jeu.plumes.push({ x: p.x, y: p.y - 6, vx: (Math.random() - .5) * 60, vy: -20 - Math.random() * 40, rot: Math.random() * 6, t0: t, blanc: i % 3 === 0 });
    bulle(p.x, p.y - 30, jeu.touches >= TOUCHES ? 'Elle lâche tout !' : 'Touchée !');
    if (jeu.touches >= TOUCHES) return lache();
    const reste = TOUCHES - jeu.touches;
    texteChibi(reste >= 3 ? 'Touchée ! Elle s’envole, vexée… Encore trois fois !' : reste === 2 ? 'Encore touchée ! Plus que deux fois !' : 'Plus qu’une fois ! Elle commence à fatiguer…');
    prochainToit();
  }
  // Trois touches : épuisée, elle survole Cannelle et lâche le trésor juste devant lui, puis s'enfuit.
  function lache() {
    const R = renderer(), a = dog(R); if (!R || !jeu || !a) return;
    const k = C.depthScale(R.getScene(), a.y) || 1, cote = jeu.pie.x < a.x ? -1 : 1;
    jeu.phase = 'lache'; jeu.chute = null;
    jeu.cible = { x: a.x + cote * 18 * k, y: a.y + 7 * k };
    voler({ x: a.x + cote * 10 * k, y: a.y - 80 * k }, 1300, 30);
    texteChibi(`Bien joué ! La pie est épuisée… Regarde : elle rapporte ${jeu.butin.nom} à Cannelle !`);
  }
  function lacheArrivee() {
    const R = renderer(); if (!R || !jeu) return;
    const p = jeu.pie, sc = R.getScene();
    jeu.chute = { from: { x: p.x, y: p.y + 4 }, to: jeu.cible, t0: performance.now(), dur: reduced() ? 300 : 750 };
    voler({ x: p.x < sc.width / 2 ? -120 : sc.width + 120, y: 40 }, 2400, -30);
    jeu.phase = 'fuite-ok';
    setTimeout(() => { if (!jeu) return; jeu.butinAuSol = jeu.cible; jeu.phase = 'ramasse'; jeu.tRamasse = performance.now(); bulle(jeu.cible.x, jeu.cible.y - 60, 'Ouaf !'); }, reduced() ? 350 : 800);
    setTimeout(() => { if (jeu?.phase === 'ramasse') reussite(); }, reduced() ? 800 : 2600);
  }
  function reussite() {
    const R = renderer(), a = dog(R), j = jeu; jeu = null;
    if (!j) return;
    window.cannelleEarnNuggets?.(j.butin.gain, 'la pie voleuse');
    bulle(j.butinAuSol.x, j.butinAuSol.y - 30, '+' + j.butin.gain + ' Nuggets');
    if (a) { a.urgentFree = false; a.joy = Math.min(100, (a.joy || 0) + 12); retenir(a, 'Fier d’avoir récupéré son trésor'); setTimeout(() => lacher(a), 4000); try { R.life.careStore?.put(a); } catch (_) {} }
    const s = st(); save({ reussis: (s.reussis || 0) + 1, next: 0, lastDay: dayKey(now()) });
    chibi(j.butin.id === 'nugget' ? 'Cannelle a récupéré sa Nugget dorée ! Il la garde précieusement entre ses pattes… et pour te remercier, il partage le trésor que la pie cachait dans son nid.' : 'Sa médaille est de retour ! Cannelle bombe le torse. La pie a compris la leçon… et elle a laissé derrière elle tout un petit trésor pour toi.', 'Merci Cannelle');
  }
  function echec() {
    if (!jeu) return;
    const R = renderer(), sc = R?.getScene?.();
    jeu.phase = 'fuite';
    if (sc) voler({ x: sc.width * .5 + (Math.random() - .5) * 400, y: -60 }, 2600, 40);
    const a = dog(R), rates = (st().rates || 0) + 1;
    if (rates >= 3) { // trois essais ratés : la pie abandonne, le trésor était trop lourd pour elle (l'événement ne revient plus)
      texteChibi(`La pie s’envole… mais ${jeu.butin.nom} est trop lourde pour elle ! Elle la laisse tomber dans l’herbe, juste devant la maison de Cannelle. Ouf, le trésor est sauvé !`);
      window.cannelleEarnNuggets?.(jeu.butin.gain, 'la pie voleuse');
      if (a) lacher(a);
      save({ reussis: (st().reussis || 0) + 1, next: 0, rates });
    } else {
      texteChibi(`Oh non… La pie s’est envolée vers les montagnes avec ${jeu.butin.nom}. Mais les pies reviennent toujours sur les lieux de leurs larcins : elle repassera sûrement demain !`);
      if (a) { lacher(a); a.joy = Math.max(0, (a.joy || 0) - 5); }
      save({ next: now() + DAY * .9, rates });
    }
    setTimeout(() => { jeu = null; }, 2700);
  }
  function annuler() { // Kira quitte la carte : la pie s'en va ; elle reviendra demain
    if (!jeu) return;
    const j = jeu; jeu = null;
    const a = dog(renderer()); if (a) { lacher(a); delete a.__pieTo; a.urgentFree = false; }
    if (['ramasse', 'lache', 'fuite-ok'].includes(j.phase)) { // elle avait réussi : le trésor est à elle
      window.cannelleEarnNuggets?.(j.butin.gain, 'la pie voleuse');
      const s = st(); save({ reussis: (s.reussis || 0) + 1, next: 0 });
    } else { const r = (st().rates || 0) + 1; if (r >= 3) window.cannelleEarnNuggets?.(j.butin.gain, 'la pie voleuse'); save(r >= 3 ? { reussis: (st().reussis || 0) + 1, next: 0, rates: r } : { next: now() + DAY * .9, rates: r }); } // quitter la carte compte comme un essai
  }

  /* ---------- Dessin de la pie (tout en code) ---------- */
  // Les images de la pie (si elles sont dans images/vie-carte/) remplacent le dessin en code.
  const IMGS = { pose: 'images/vie-carte/pie-posee.webp', vol1: 'images/vie-carte/pie-vol-1.webp', vol2: 'images/vie-carte/pie-vol-2.webp' };
  const imgs = {};
  for (const [k, src] of Object.entries(IMGS)) { const im = new Image(); im.onload = () => { imgs[k] = im; }; im.src = src; }
  const avecImages = () => !!(imgs.pose && imgs.vol1 && imgs.vol2);
  // Calage des images (en pixels de l'image) : posée → le point entre les pattes ; en vol → le bout du bec,
  // placé au même endroit pour les deux battements d'ailes (la tête ne saute pas d'une image à l'autre).
  const CALAGE = { pose: { ax: 342.5, ay: 250.5 }, vol1: { bx: 384, by: 125.5 }, vol2: { bx: 379, by: 24 } };
  const LARGEUR = 46, BEC_VOL = { x: 21, y: -2 }; // longueur de l'oiseau posé (queue comprise), en unités de la carte
  function pieImage(g, x, y, k, sens, mode, t) {
    const s = LARGEUR * k / 449;
    g.save(); g.translate(x, y); g.scale(sens, 1);
    if (mode === 'pose') {
      const im = imgs.pose, c = CALAGE.pose, hop = reduced() ? 0 : Math.max(0, Math.sin(t / 260)) * 1.2 * k;
      g.drawImage(im, -c.ax * s, -c.ay * s - hop, im.naturalWidth * s, im.naturalHeight * s);
    } else {
      const haut = reduced() || Math.sin(t / 70) > 0, im = haut ? imgs.vol1 : imgs.vol2, c = haut ? CALAGE.vol1 : CALAGE.vol2;
      g.drawImage(im, BEC_VOL.x * k - c.bx * s, BEC_VOL.y * k - c.by * s, im.naturalWidth * s, im.naturalHeight * s);
    }
    g.restore();
  }
  function pie(g, x, y, k, sens, mode, t) {
    if (avecImages()) return pieImage(g, x, y, k, sens, mode, t);
    // Une vraie pie de profil, tournée vers la droite (sens = -1 : vers la gauche). Origine : sous les pattes.
    // Noir bleuté brillant, ventre et épaule blancs, longue queue étagée aux reflets verts et bleus.
    g.save(); g.translate(x, y); g.scale(sens * k, k);
    const NOIR = '#0d0f13';
    const lustre = (x0, y0, x1, y1) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, '#0d0f13'); gr.addColorStop(.55, '#1b2f52'); gr.addColorStop(1, '#0d0f13'); return gr; };
    const queueG = (x0, x1) => { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#0d0f13'); gr.addColorStop(.35, '#1e4b52'); gr.addColorStop(.7, '#24476f'); gr.addColorStop(1, '#0f1a2a'); return gr; };
    if (mode === 'pose') {
      const hop = reduced() ? 0 : Math.max(0, Math.sin(t / 260)) * 1.4, tete = reduced() ? 0 : Math.sin(t / 700) * .16, q = reduced() ? 0 : Math.sin(t / 380) * .05;
      // pattes fines
      g.strokeStyle = '#2b2b2e'; g.lineWidth = .7; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(.4, -4.4 - hop); g.lineTo(0, 0); g.lineTo(2, 0); g.moveTo(2.8, -4.4 - hop); g.lineTo(3, 0); g.lineTo(4.8, 0); g.stroke();
      g.translate(0, 1.2 - hop);
      // la longue queue étagée, qui balance un peu
      g.save(); g.translate(-5.2, -8.2); g.rotate(.36 + q);
      g.fillStyle = queueG(0, -21); g.beginPath(); g.moveTo(.5, -1.5); g.quadraticCurveTo(-10, -1.9, -20, -1); g.quadraticCurveTo(-21.4, 0, -20, 1); g.quadraticCurveTo(-10, 1.9, .5, 1.6); g.closePath(); g.fill();
      g.restore();
      // le corps, allongé et penché (dos et poitrine noirs)
      g.fillStyle = NOIR; g.beginPath(); g.moveTo(-7.2, -8.4); g.bezierCurveTo(-5.6, -13.6, 1.4, -16.2, 5.6, -15); g.bezierCurveTo(8.6, -13.8, 8.8, -10, 6.6, -7.8); g.bezierCurveTo(3.6, -5.4, -2.4, -5.6, -7.2, -8.4); g.closePath(); g.fill();
      // le ventre blanc (flanc)
      g.fillStyle = '#f3f3ef'; g.beginPath(); g.moveTo(-2.4, -6.9); g.bezierCurveTo(-.4, -5.7, 3.4, -5.7, 5.6, -7.6); g.bezierCurveTo(4.6, -9.2, 1.4, -9.6, -1.4, -8.8); g.closePath(); g.fill();
      // l'aile repliée aux reflets bleus, et la tache blanche de l'épaule
      g.fillStyle = lustre(-8, -14, 6, -9); g.beginPath(); g.moveTo(-7.6, -9.2); g.bezierCurveTo(-3.6, -14, 3, -14.6, 5.4, -12.4); g.bezierCurveTo(2.6, -10, -3, -9.2, -7.6, -9.2); g.closePath(); g.fill();
      g.fillStyle = '#f6f6f2'; g.beginPath(); g.ellipse(.6, -12.6, 3.3, 1.1, -.25, 0, Math.PI * 2); g.fill();
      // la tête, le bec court et épais, l'œil brillant
      g.save(); g.translate(6.4, -15.2); g.rotate(tete);
      g.fillStyle = NOIR; g.beginPath(); g.ellipse(.6, -1.4, 3.1, 2.7, -.25, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#16181c'; g.beginPath(); g.moveTo(3.2, -2.2); g.quadraticCurveTo(5.8, -1.7, 6.5, -.9); g.quadraticCurveTo(5.4, -.3, 3.3, -.4); g.closePath(); g.fill();
      g.fillStyle = '#30343b'; g.beginPath(); g.arc(1.7, -2, .62, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(1.9, -2.2, .24, 0, Math.PI * 2); g.fill();
      g.restore();
    } else {
      // en vol : de profil, ailes qui battent (bouts blancs, typiques de la pie), queue étirée derrière
      const f = reduced() ? .35 : Math.sin(t / 60);
      g.fillStyle = queueG(-4, -19); g.beginPath(); g.moveTo(-4, -1.1); g.quadraticCurveTo(-12, -1.5, -19, -.5); g.quadraticCurveTo(-20, .4, -19, 1.3); g.quadraticCurveTo(-12, 1.9, -4, 1.3); g.closePath(); g.fill();
      const aile = loin => {
        const a = f * (loin ? .75 : 1), tx = 4.5 + Math.abs(a) * .5, ty = -a * 9.5; // le bout de l'aile
        g.save(); g.globalAlpha *= loin ? .85 : 1;
        g.fillStyle = loin ? '#08090c' : NOIR;
        g.beginPath(); g.moveTo(-2.6, -.4); g.quadraticCurveTo(-1, ty * .55, tx, ty); g.quadraticCurveTo(tx + 1.6, ty * .6, 4.2, .2); g.closePath(); g.fill();
        // les grandes plumes blanches du bout de l'aile
        g.fillStyle = loin ? '#d9d9d6' : '#f2f2ee';
        g.beginPath(); g.moveTo(.9 + (tx - .9) * .42, ty * .62); g.quadraticCurveTo(tx - .2, ty * .9, tx, ty); g.quadraticCurveTo(tx + .9, ty * .72, 2.8 + (tx - 2.8) * .45, ty * .5); g.closePath(); g.fill();
        g.restore();
      };
      aile(true);
      g.fillStyle = NOIR; g.beginPath(); g.ellipse(1, .3, 6.4, 2.7, -.04, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f3f3ef'; g.beginPath(); g.ellipse(1.4, 1.5, 3.8, 1.25, -.04, 0, Math.PI * 2); g.fill();
      g.fillStyle = NOIR; g.beginPath(); g.ellipse(7.6, -.6, 2.6, 2.2, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#16181c'; g.beginPath(); g.moveTo(9.8, -1.2); g.quadraticCurveTo(12.2, -.8, 12.9, -.2); g.quadraticCurveTo(11.8, .3, 9.8, .3); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(8.5, -1.2, .26, 0, Math.PI * 2); g.fill();
      aile(false);
      g.fillStyle = 'rgba(246,246,242,.95)'; g.beginPath(); g.ellipse(-.4, -.4, 2.4, .85, -.1, 0, Math.PI * 2); g.fill(); // épaule blanche
    }
    g.restore();
  }
  function butin(g, id, x, y, k, t) {
    g.save(); g.translate(x, y); g.scale(k, k);
    if (id === 'nugget') {
      const gr = g.createLinearGradient(0, -5, 0, 5); gr.addColorStop(0, '#fff0a0'); gr.addColorStop(.5, '#f2c043'); gr.addColorStop(1, '#c98a1c');
      g.fillStyle = gr; g.beginPath(); g.moveTo(-6, -1); g.bezierCurveTo(-7, -6, -1, -6, 1, -4); g.bezierCurveTo(4, -6, 8, -3, 6, 1); g.bezierCurveTo(7, 5, 1, 6, -1, 4); g.bezierCurveTo(-5, 6, -8, 3, -6, -1); g.fill();
      g.strokeStyle = '#9c6a12'; g.lineWidth = .8; g.stroke();
    } else {
      g.strokeStyle = '#c23b3b'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -7, 4, Math.PI * .15, Math.PI * .85, true); g.stroke(); // le ruban rouge
      const gr = g.createRadialGradient(-1.5, -1.5, .5, 0, 0, 5.5); gr.addColorStop(0, '#fff6c0'); gr.addColorStop(1, '#d9a12f');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#9c6a12'; g.lineWidth = .8; g.stroke();
      g.fillStyle = 'rgba(156,106,18,.8)'; g.beginPath(); g.ellipse(0, 1, 1.6, 1.3, 0, 0, Math.PI * 2); g.fill();
      for (const [dx, dy] of [[-1.8, -1.2], [-.6, -2], [.6, -2], [1.8, -1.2]]) { g.beginPath(); g.arc(dx, dy, .55, 0, Math.PI * 2); g.fill(); }
    }
    // un éclat qui brille
    const s = (t / 900) % 1; if (s < .3) { g.globalAlpha = Math.sin(s / .3 * Math.PI); g.strokeStyle = '#fff'; g.lineWidth = .8; g.beginPath(); g.moveTo(3, -7); g.lineTo(3, -3); g.moveTo(1, -5); g.lineTo(5, -5); g.stroke(); }
    g.restore();
  }

  // Au sol (la pie qui sautille près de Cannelle, le trésor posé par terre) : dessiné à sa profondeur,
  // pour passer derrière un bâtiment si Cannelle est derrière.
  function extra(scene) {
    const R = this, J = jeu; if (!J) return [];
    const out = [];
    if ((J.phase === 'arrivee' || J.phase === 'sautille' || J.phase === 'prend') && !J.pris) out.push({ y: J.sol.y + .5, order: 1, draw: () => { const kS = C.depthScale(scene, J.sol.y) || 1; butin(R.ctx, J.butin.id, J.sol.x, J.sol.y - 4 * kS, kS * 1.3, performance.now()); } });
    if ((J.phase === 'sautille' || J.phase === 'prend') && !J.pie.vol) out.push({ y: J.pie.y + .6, order: 1, draw: () => dessinerPie(R, scene, J, performance.now()) });
    if (J.butinAuSol && J.phase === 'ramasse') out.push({ y: J.butinAuSol.y, order: 1, draw: () => { const k = C.depthScale(scene, J.butinAuSol.y) || 1; butin(R.ctx, J.butin.id, J.butinAuSol.x, J.butinAuSol.y - 4 * k, k * 1.3, performance.now()); } });
    return out;
  }
  function dessinerPie(R, scene, J, t) {
    const g = R.ctx, P = J.pie, kP = Math.max(.75, Math.min(1.25, C.depthScale(scene, Math.max(200, P.y)) || 1)) * 1.15;
    if (!(P.x > -60 && P.x < scene.width + 60 && P.y > -60)) { J.pos = null; return; }
    const posee = !P.vol && ['sautille', 'prend', 'pose'].includes(J.phase);
    if (posee) { g.save(); g.globalAlpha = .22; g.fillStyle = '#10180c'; g.beginPath(); g.ellipse(P.x - 2 * kP, P.y + .6 * kP, 8 * kP, 2 * kP, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    const tilt = (J.tilt || 0) * P.sens; // elle se penche en avant pour attraper le trésor
    if (tilt) { g.save(); g.translate(P.x, P.y); g.rotate(tilt); g.translate(-P.x, -P.y); }
    pie(g, P.x, P.y, kP, P.sens, posee ? 'pose' : 'vol', t);
    if (tilt) g.restore();
    if (J.phase === 'prend' && J.pris) { // le trésor dans le bec, qui suit la tête quand elle se redresse
      const bx = (avecImages() ? 10.2 : 13.4) * kP * P.sens, by = (avecImages() ? -22.4 : -15.2) * kP, c = Math.cos(tilt), s2 = Math.sin(tilt);
      butin(g, J.butin.id, P.x + bx * c - by * s2, P.y + bx * s2 + by * c, kP * .42, t);
    }
    // le trésor dans son bec
    if (['vole', 'pose', 'fuite', 'lache'].includes(J.phase)) {
      if (avecImages()) { if (posee) butin(g, J.butin.id, P.x + P.sens * 10.2 * kP, P.y - 22.4 * kP, kP * .42, t); else butin(g, J.butin.id, P.x + P.sens * 20.4 * kP, P.y - 1.4 * kP, kP * .42, t); }
      else if (posee) butin(g, J.butin.id, P.x + P.sens * 13.4 * kP, P.y - 15.2 * kP, kP * .42, t);
      else butin(g, J.butin.id, P.x + P.sens * 15 * kP, P.y + .2 * kP, kP * .42, t);
    }
    // posée sur un toit : elle nargue (un petit « Kraa ! » de temps en temps)
    if (J.phase === 'pose' && !reduced()) { const v = ((t - J.tPose) / 900) % 2; if (v < .7) { g.save(); g.globalAlpha = Math.sin(v / .7 * Math.PI); g.fillStyle = '#fff'; g.strokeStyle = 'rgba(30,30,30,.55)'; g.lineWidth = 2.4; g.font = `900 ${Math.round(9 * kP)}px Nunito,system-ui`; g.textAlign = 'center'; g.strokeText('Kraa !', P.x + P.sens * 8 * kP, P.y - 30 * kP); g.fillText('Kraa !', P.x + P.sens * 8 * kP, P.y - 30 * kP); g.restore(); } }
    J.pos = avecImages() ? (posee ? { x: P.x + P.sens * 2 * kP, y: P.y - 13 * kP, r: 15 * kP } : { x: P.x + P.sens * 8 * kP, y: P.y, r: 15 * kP }) : { x: P.x, y: P.y - 9 * kP, r: 16 * kP };
  }
  let rendu = null;
  setInterval(() => { const R = renderer(); if (R && isMap(R) && rendu !== R) { rendu = R; const prev = R.extraObjects; R.extraObjects = prev ? function (s) { return [...(prev.call(this, s) || []), ...extra.call(this, s)]; } : extra; } }, 1000);

  const objets = R0.prototype.drawWorldObjects;
  R0.prototype.drawWorldObjects = function (scene) {
    const out = objets.apply(this, arguments);
    try {
      if (!isMap(this) || !jeu) return out;
      const R = this, g = R.ctx, t = performance.now(), J = jeu, P = J.pie;
      let l = { night: 0 }; try { l = C.weights(R.hour); } catch (_) {}
      if ((l.night || 0) > .01) g.filter = `brightness(${(1 - .45 * l.night).toFixed(2)})`;
      // déplacement en vol (une courbe, comme un vrai saut d'oiseau)
      if (P.vol) {
        const u = Math.min(1, (t - P.vol.t0) / P.vol.dur), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        P.x = P.vol.from.x + (P.vol.to.x - P.vol.from.x) * e; P.y = P.vol.from.y + (P.vol.to.y - P.vol.from.y) * e - Math.sin(u * Math.PI) * P.vol.h;
        if (u >= 1) { P.x = P.vol.to.x; P.y = P.vol.to.y; P.vol = null; arrivee(); }
      }
      // le trésor qui tombe quand elle le lâche
      if (J.chute) {
        const u = Math.min(1, (t - J.chute.t0) / J.chute.dur), e = u * u;
        const x = J.chute.from.x + (J.chute.to.x - J.chute.from.x) * u, y = J.chute.from.y + (J.chute.to.y - J.chute.from.y) * e - (u > .85 ? Math.sin((u - .85) / .15 * Math.PI) * 6 : 0);
        const k = C.depthScale(scene, y) || 1;
        if (J.phase === 'fuite-ok') { g.save(); g.globalAlpha = .2 * u; g.fillStyle = '#10180c'; g.beginPath(); g.ellipse(J.chute.to.x, J.chute.to.y, 6 * k, 2.2 * k, 0, 0, Math.PI * 2); g.fill(); g.restore(); butin(g, J.butin.id, x, y - 4 * k, k * 1.3, t); }
      }
      // la pie en vol ou perchée sur un toit : au-dessus de tout (au sol, elle est dessinée à sa profondeur)
      if (!((J.phase === 'sautille' || J.phase === 'prend') && !P.vol)) dessinerPie(R, scene, J, t);
      // plumes qui volent quand elle est touchée
      J.plumes = J.plumes.filter(f => t - f.t0 < 1400);
      for (const f of J.plumes) {
        const s = (t - f.t0) / 1000, x = f.x + f.vx * s, y = f.y + f.vy * s + 40 * s * s;
        g.save(); g.globalAlpha = 1 - s / 1.4; g.translate(x, y); g.rotate(f.rot + s * 4); g.fillStyle = f.blanc ? '#f4f4f2' : '#16191e'; g.beginPath(); g.ellipse(0, 0, 3.4, 1.3, 0, 0, Math.PI * 2); g.fill(); g.restore();
      }
      g.filter = 'none';
    } catch (_) {}
    return out;
  };
  // Fin d'un vol : que fait-elle ensuite ?
  function arrivee() {
    if (!jeu) return;
    const J = jeu;
    if (J.phase === 'arrivee') { J.phase = 'sautille'; J.t0 = performance.now(); return; }
    if (J.phase === 'lache') { lacheArrivee(); return; }
    if (J.phase === 'vole') { J.phase = 'pose'; J.perchX = J.pie.x; J.tPose = performance.now(); J.finPose = J.tPose + POSE[Math.min(POSE.length - 1, J.sauts - 1)] * (reduced() ? 1.4 : 1); return; }
  }

  /* ---------- Interface ---------- */
  const css = document.createElement('style');
  css.textContent = `body.pv-chasse .ld-building-labels,body.pv-chasse .ld-building-labels *{pointer-events:none!important}
body.pv-chasse .ld-building-labels{opacity:.3;transition:opacity .3s}`;
  document.head.append(css);
  function couche() {
    const R = renderer(); if (!R) return null;
    let c = R.canvas.parentElement?.querySelector('.pv-layer');
    if (!c) { c = document.createElement('div'); c.className = 'pv-layer'; c.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3'; R.canvas.after(c); }
    return c;
  }
  function bulle(x, y, texte) {
    const R = renderer(), c = couche(); if (!R || !c) return;
    const cam = R.camera, z = cam.zoom || 1, n = document.createElement('div');
    n.className = 'cg-burst'; n.textContent = texte;
    n.style.left = (cam.x + x * z) + 'px'; n.style.top = (cam.y + y * z) + 'px';
    c.append(n); setTimeout(() => n.remove(), 1700);
  }
  function chibi(texte, label) {
    document.querySelector('.pv-chibi')?.remove();
    const box = document.createElement('div'); box.className = 'cg-chibi pv-chibi'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); // pas modal : la carte reste cliquable
    box.innerHTML = `<img src="${CHIBI}" alt="Cannelle"><div class="cg-b"><b>Cannelle</b><p></p><div class="cg-acts"><button type="button"></button></div></div>`;
    box.querySelector('p').textContent = texte; box.querySelector('button').textContent = label;
    box.querySelector('button').onclick = () => box.remove();
    document.body.append(box);
  }
  function texteChibi(t) { const p = document.querySelector('.pv-chibi p'); if (p) p.textContent = t; else chibi(t, 'D’accord'); }

  /* ---------- Clics : attraper la pie ---------- */
  let lie = null, bas = null;
  function lier() {
    const r = renderer(); if (!r || !isMap(r) || lie === r.canvas) return;
    lie = r.canvas; const cv = r.canvas;
    cv.addEventListener('pointerdown', e => { bas = { x: e.clientX, y: e.clientY, id: e.pointerId }; }, true);
    cv.addEventListener('pointerup', e => {
      const R = renderer(); if (!R || !jeu || !bas || bas.id !== e.pointerId) return;
      const bouge = Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 6; bas = null; if (bouge || e.button !== 0) return;
      if (!['vole', 'pose'].includes(jeu.phase)) return;
      e.cannelleCarryHandled = true; // pendant la poursuite, un clic sur la carte ne fait rien d'autre
      const p = R.point(e), b = jeu.pos, z = R.camera?.zoom || 1;
      if (b && jeu.phase === 'pose' && Math.hypot(p[0] - b.x, p[1] - b.y) < Math.max(b.r * 1.3, 26 / z)) touche();
    }, true);
    cv.addEventListener('pointermove', e => {
      const R = renderer(); if (!R) return;
      const b = jeu?.pos, p = R.point(e), z = R.camera?.zoom || 1;
      if (b && jeu.phase === 'pose' && Math.hypot(p[0] - b.x, p[1] - b.y) < Math.max(b.r * 1.3, 26 / z)) { cv.dataset.pvHover = '1'; cv.style.cursor = 'crosshair'; }
      else if (cv.dataset.pvHover) { delete cv.dataset.pvHover; cv.style.cursor = ''; }
    });
  }

  /* ---------- Boucle ---------- */
  function tick() {
    try {
      lier();
      const R = renderer(), a = dog(R), t = performance.now();
      // pendant la poursuite, les icônes des bâtiments s'effacent pour ne pas gêner (et ne pas ouvrir un bâtiment par erreur)
      document.body.classList.toggle('pv-chasse', !!jeu && ['sautille', 'prend', 'vole', 'pose'].includes(jeu.phase));
      if (jeu) {
        const J = jeu;
        if (!onMap() || !R || !isMap(R) || !a) annuler();
        else if (J.phase === 'sautille') {
          // elle sautille à côté du trésor, l'air de rien…
          J.pie.sens = -J.side;
          J.pie.x = J.sol.x + J.side * (34 + Math.sin((t - J.t0) / 300) * 4) * J.kS;
          if (t - J.t0 > (reduced() ? 400 : 1600)) { J.phase = 'prend'; J.t0 = t; J.x0 = J.pie.x; }
        } else if (J.phase === 'prend') {
          // … s'approche d'un petit saut, se penche, attrape le trésor dans son bec et se redresse
          const u = (t - J.t0) / (reduced() ? 500 : 1300), xb = J.sol.x + J.side * 24.3 * J.kS;
          J.pie.x = u < .25 ? J.x0 + (xb - J.x0) * (u / .25) : xb;
          J.tilt = u < .25 ? 0 : u < .5 ? (u - .25) / .25 : u < .65 ? 1 : u < .9 ? 1 - (u - .65) / .25 : 0;
          if (u >= .5) J.pris = true;
          if (u >= 1) {
            J.tilt = 0;
            bulle(a.x, a.y - 60, 'Ouaf ! Ouaf !');
            chibi(`Au voleur ! Une pie vient de chiper ${J.butin.nom} à Cannelle ! Aide-le : clique sur la pie quand elle se pose sur un toit. Quatre fois, et elle lâchera tout ! Attention, elle ne tient pas en place…`, 'Je l’attrape !');
            prochainToit();
          }
        } else if (J.phase === 'pose' && t > J.finPose) prochainToit();
        else if (J.phase === 'pose') {
          // elle ne tient pas en place : petits pas sur le toit, et elle se retourne
          const v = (t - J.tPose) / 1000;
          J.pie.x = J.perchX + Math.sin(v * 4.2) * 5;
          J.pie.sens = Math.sin(v * 2.6 + .4) > 0 ? 1 : -1;
          retenir(a, 'Aboie après la pie');
        }
        else if (J.phase === 'ramasse' || J.phase === 'lache' || J.phase === 'fuite-ok') { retenir(a, 'Attend son trésor');
        } else if (['vole', 'pose', 'arrivee'].includes(J.phase)) retenir(a, 'Aboie après la pie');
      }
    } catch (_) {}
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  setInterval(() => {
    const R = renderer();
    if (jeu || !R || !isMap(R) || !due() || !beauTemps(R) || !calme() || !libre(dog(R))) return;
    lancer(false);
  }, 4000);

  window.CannellePie = {
    dessin: (g, x, y, k, sens, mode, t) => pie(g, x, y, k, sens, mode, t ?? performance.now()),
    tresor: (g, id, x, y, k) => butin(g, id, x, y, k, 0),
    lancer: () => lancer(true),
    jour: () => ({ due: due() }),
    reset() { put(KEY, '{}'); },
    position: () => (jeu?.pos ? { ...jeu.pos, phase: jeu.phase } : null),
    get etat() { return { jeu: jeu && { phase: jeu.phase, touches: jeu.touches, sauts: jeu.sauts, butin: jeu.butin.id }, ...st() }; }
  };
})();
