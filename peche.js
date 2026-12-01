/* Cannelle World — la pêche au ponton (fichier autonome, styles injectés ici, aucun fichier image).
   De temps en temps, en journée et par beau temps, le chibi annonce que la mer est calme et que les poissons sont
   de sortie, et propose d'aller pêcher (Kira peut dire « Pas maintenant » : il reproposera plus tard).
   Cannelle file au bout du ponton de droite et lance sa ligne : 5 lancers.
   1. Le bouchon flotte ; il frémit parfois pour piéger. Quand il plonge vraiment : « Ferrer ! » (bouton, barre
      d'espace ou clic sur le bouchon). Trop tôt : le poisson a peur ; trop tard : il file.
   2. Ferré, le poisson se débat : un petit jeu de moulinet. On maintient « Mouliner » (ou la barre d'espace) pour
      monter la zone verte, on lâche pour la laisser redescendre, et on la garde sur le poisson jusqu'à remplir la
      jauge. Plus la prise est belle, plus elle est vive (botte < étoile de mer < poisson < gros poisson < poisson doré).
   3. La prise jaillit de l'eau. 10 prises possibles tirées au sort selon leur rareté (botte, sardine, étoile de mer,
      crabe, poisson argenté, coquillage nacré, énorme poisson, pieuvre, poisson doré, coffre au trésor) : plus c'est
      rare, plus ça rapporte et plus ça se débat. Chaque nouvelle espèce entre dans le carnet de pêche.
   C'est de plus en plus dur : à chaque lancer d'une partie, et à chaque nouvelle partie (bouchon plus traître,
   moins de temps pour ferrer, poissons plus vifs, zone verte plus petite).
   Rythme fixe : 4 parties, aux jours 4, 14, 26 et 37 après la première visite (décalés par les absences),
   jamais le même jour qu'un autre petit événement (calendrier commun des événements).
   Mode créateur : window.CannellePeche.inviter(), .lancer(), .reset(), .etat */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore, L = window.CannelleLife;
  if (!R0?.prototype?.drawWorldObjects || !C || !L) return;
  const KEY = 'cannellePecheV1', PE_KEY = 'cannellePetitsEvenementsV1', MG_KEY = 'cannelleMontgolfiereV1', DAY = 864e5, MAX = 4, LANCERS = 5;
  const CHIBI = 'images/quiz/chibi-professeur.webp';
  // Le ponton de droite (coordonnées de la carte) : le départ sur le sable, la place au bout, l'eau où tombe le bouchon.
  const RACINE = { x: 1460, y: 712 }, PLACE = { x: 1622, y: 796 }, EAU = { x: 1674, y: 830 };
  // Les 10 prises possibles, tirées au sort à chaque poisson ferré (p = chance sur 100).
  // diff : vivacité au moulinet ; zone : largeur de la zone verte ; plus c'est rare, plus ça rapporte… et plus ça se débat.
  const PRISES = [
    { id: 'botte',     p: 15, gain: 0,   rarete: 'Commun',     diff: .16, zone: .32, nom: 'une vieille botte', txt: 'Une… vieille botte. Cannelle la renifle, pas du tout convaincu. Ça ne rapporte rien, mais ça fait rire.' },
    { id: 'sardine',   p: 18, gain: 10,  rarete: 'Commun',     diff: .3,  zone: .3,  nom: 'une sardine', txt: 'Une petite sardine toute frétillante ! Cannelle la regarde de très près… puis la relâche.' },
    { id: 'etoile',    p: 13, gain: 15,  rarete: 'Commun',     diff: .24, zone: .3,  nom: 'une étoile de mer', txt: 'Une étoile de mer ! Cannelle la renifle, intrigué, puis la repose délicatement dans l’eau.' },
    { id: 'crabe',     p: 12, gain: 20,  rarete: 'Peu commun', diff: .42, zone: .27, nom: 'un crabe', txt: 'Un crabe ! Il fait claquer ses pinces… Cannelle recule d’un pas, vexé, et le crabe file de travers.' },
    { id: 'poisson',   p: 12, gain: 25,  rarete: 'Peu commun', diff: .48, zone: .26, nom: 'un poisson argenté', txt: 'Un beau poisson argenté ! Cannelle le regarde frétiller… puis le relâche gentiment dans l’eau.' },
    { id: 'coquillage',p: 9,  gain: 30,  rarete: 'Peu commun', diff: .36, zone: .27, nom: 'un coquillage nacré', txt: 'Un coquillage nacré qui brille au soleil ! Cannelle le garde un moment entre ses pattes.' },
    { id: 'gros',      p: 9,  gain: 45,  rarete: 'Rare',       diff: .64, zone: .23, nom: 'un énorme poisson', txt: 'Un ÉNORME poisson ! Il a fallu tirer fort… Cannelle pose fièrement à côté, puis le rend à la mer.' },
    { id: 'pieuvre',   p: 6,  gain: 70,  rarete: 'Rare',       diff: .74, zone: .21, nom: 'une pieuvre', txt: 'Une pieuvre ! Elle s’accroche à la canne avec ses huit bras… puis lâche un nuage d’encre et replonge.' },
    { id: 'dore',      p: 4,  gain: 120, rarete: 'Très rare',  diff: .86, zone: .19, nom: 'le poisson doré', txt: 'LE POISSON DORÉ ! Il paraît qu’il n’y en a qu’un dans toute la mer de Cannelle World. Cannelle n’en revient pas.' },
    { id: 'coffre',    p: 2,  gain: 250, rarete: 'Légendaire', diff: .95, zone: .17, nom: 'un coffre au trésor', txt: 'UN COFFRE AU TRÉSOR ! Lourd, couvert de coquillages… et rempli de Nuggets. Cannelle n’ose même plus bouger.' }
  ];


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
  // Un seul petit événement par jour : on le note aussi là où les autres événements regardent.
  function marquerJour() { try { const k = 'cannellePetitsEvenementsV1', o = JSON.parse(localStorage.getItem(k) || '{}') || {}; o.lastDay = dayKey(now()); localStorage.setItem(k, JSON.stringify(o)); } catch (_) {} }
  // Le programme des 4 pêches (jour après la première visite) — voir le calendrier commun des événements.
  const JOURS = [4, 14, 26, 37];
  const jourIdx = () => Math.floor((now() - premierJour() - absents()) / DAY);
  function premierJour() { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw('cannelleSiteFirstVisitDate') || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : now(); }

  /* ---------- Quand ---------- */
  function due() {
    const s = st(); if ((s.fois || 0) >= MAX) return false;
    const auj = dayKey(now());
    if (lireJSON(PE_KEY).lastDay === auj || lireJSON(MG_KEY).lastDay === auj || s.lastDay === auj) return false; // un seul petit événement par jour
    if (lireJSON(MG_KEY).retourA > now()) return false; // il est encore dans les nuages
    if (s.next && now() < s.next) return false; // « Pas maintenant » : on repropose plus tard
    // Jours fixes (après la première visite, décalés par les absences). Une pêche ratée un jour où rien
    // n'était possible (pluie, nuit…) reste proposée les jours suivants, jusqu'à la date de la suivante.
    const j = jourIdx(), prevu = JOURS[s.fois || 0], suivant = JOURS[(s.fois || 0) + 1];
    if (prevu == null || j < prevu) return false;
    if (suivant != null && j >= suivant) { save({ fois: (s.fois || 0) + 1 }); return false; } // trop tard pour celle-ci : on passe à la suivante
    return true;
  }
  function beauTemps(R) {
    const w = R.weather || {};
    if ((w.rain || 0) > .1 || (w.storm || 0) > .02 || (w.snow || 0) > .3 || (w.wind || 0) > .7) return false;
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
  const libre = a => a && !a.visit && !a.carry && !a.attention && !a.specialMeal && a.stage !== 'up' && !a.__montgolfiere && !a.__pie;

  /* ---------- Le déplacement jusqu'au ponton ---------- */
  const lp = L.Life.prototype, choose = lp.choose;
  lp.choose = function (scene, cfg, a, ...rest) {
    if (a?.id === 'cannelle' && a.__pecheTo) {
      const to = a.__pecheTo; delete a.__pecheTo;
      const base = scene._freeBase || scene, route = L.freePath(base, [a.x, a.y], to, true);
      if (route && route.length) {
        while (route.length > 1 && Math.hypot(route[0][0] - a.x, route[0][1] - a.y) < 14) route.shift();
        const nodes = [{ id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: a.pose || 'idle', pause: 0 }, ...route.map(([x, y], i) => ({ id: a.id + '-peche-' + i, x, y, name: 'Le ponton', tag: 'walk', pose: 'idle', pause: 0 }))];
        a.node = nodes[0].id; a.freeNodes = nodes; scene.dog.nodes = nodes; a.freeGoal = nodes.at(-1);
        return { node: nodes.at(-1), route: nodes.slice(1).map(n => n.id), pose: 'idle', reason: 'Va pêcher au ponton' };
      }
      if (partie) partie.sansRoute = true;
    }
    return choose.call(this, scene, cfg, a, ...rest);
  };
  // Son « nœud » actuel doit exister dans la liste des étapes, sinon sa vie ne choisit plus de trajet.
  function ancrer(a) {
    if (!a || (a.freeNodes || []).some(n => n.id === a.node)) return;
    const n = { id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: 'idle', pause: 0 };
    a.freeNodes = [n]; a.node = n.id;
  }
  function envoyer(a, p) {
    if (a.attention && !a.attention.session) Care()?.release?.(a);
    ancrer(a);
    if (a.routineBrain) a.routineBrain.active = null;
    delete a.restMotion; delete a.bridge; delete a.validatedBlend;
    a.__pecheTo = [p.x, p.y]; a.route = []; a.goal = null; a.stage = 'rest'; a.state = a.pose = 'idle'; a.wait = 0;
  }
  function retenir(a) { // il ne bouge plus tant que dure la pêche (il est assis au bout du ponton)
    if (!a || !Care()?.attend) return;
    if (!a.attention) Care().attend(a, 1e7);
    if (a.attention && !a.attention.session) { a.attention.remaining = 1e7; a.activity = 'Pêche au bout du ponton'; }
  }
  function lacher(a) { if (a?.attention && !a.attention.session) a.attention.remaining = 0; }

  /* ---------- La partie ---------- */
  let partie = null; // { phase, t0, lancer, prises:[], gain, ... }
  // L'invitation : le chibi propose la pêche ; rien ne se passe tant que Kira n'a pas dit oui.
  function inviter() {
    if (partie || document.querySelector('.pc-chibi')) return false;
    chibi('La mer est calme aujourd’hui et les poissons sont de sortie… C’est le moment idéal pour aller pêcher et récupérer quelques Nuggets ! On emmène Cannelle au bout du ponton ?', [
      { label: 'Pas maintenant', action: () => save({ next: now() + 3 * 3600e3 }) },
      { label: 'Allons pêcher !', main: true, action: () => { if (!lancer(false, true)) chibi('Cannelle est occupé pour l’instant… On réessaiera un peu plus tard !', 'D’accord'); } }
    ]);
    save({ invite: dayKey(now()) });
    return true;
  }
  function lancer(force, accepte) {
    const R = renderer(), a = dog(R);
    if (!R || !a || partie) return false;
    if (force && a.visit) { window.CannelleSortir?.(a); return false; } // test : on le fait d'abord sortir du bâtiment
    if (!libre(a)) { if (!(force || accepte) || a.visit || a.carry || a.__montgolfiere) return false; lacher(a); }
    partie = { phase: 'aller', t0: performance.now(), lancer: 0, prises: [], gain: 0, force: !!force, session: st().fois || 0 };
    save({ lastDay: dayKey(now()) }); marquerJour();
    envoyer(a, RACINE);
    if (!force) chibi('Super ! Cannelle file chercher sa canne à pêche… direction le ponton !', 'J’arrive');
    return true;
  }
  function installer(R, a) {
    partie.phase = 'installe'; partie.t0 = performance.now();
    a.__peche = true; retenir(a);
    chibi(`Cannelle est installé tout au bout du ponton, la canne bien en main. ${LANCERS} lancers ! Quand le bouchon plonge, clique vite sur « Ferrer ! ». Ensuite, le poisson va se débattre : maintiens le bouton « Mouliner » pour garder la zone verte sur lui jusqu’à le sortir de l’eau.`, 'C’est parti !');
    setTimeout(() => nouveauLancer(), reduced() ? 300 : 2600);
  }
  function nouveauLancer() {
    if (!partie) return;
    if (partie.lancer === 0) document.querySelector('.pc-chibi')?.remove();
    partie.lancer++;
    partie.phase = 'lance'; partie.t0 = performance.now(); partie.plouf = 0;
    hud(`Lancer ${partie.lancer} sur ${LANCERS} · ${partie.gain} Nuggets`, 'Attends que le bouchon plonge…');
    setTimeout(() => { if (partie?.phase === 'lance') attendre(); }, reduced() ? 200 : 900);
  }
  function attendre() {
    partie.phase = 'attente'; partie.t0 = performance.now();
    partie.touche = partie.t0 + (reduced() ? 1500 : 2200 + Math.random() * 5200);
    // un ou deux frémissements pour la piéger
    const piege = Math.min(.9, .55 + niveau()), n = Math.random() > piege ? 0 : (Math.random() < .5 - niveau() * .5 ? 1 : (Math.random() < .5 ? 2 : 3)), d = partie.touche - partie.t0;
    partie.fausses = Array.from({ length: n }, (_, i) => partie.t0 + d * (.2 + .6 * (i + Math.random() * .8) / Math.max(1, n)));
  }
  const FENETRE = [1000, 900, 820, 740, 680];
  const fenetre = () => Math.max(480, FENETRE[Math.min(FENETRE.length - 1, partie.lancer - 1)] - (partie.session || 0) * 70);
  function ferrer() {
    if (!partie) return;
    if (partie.phase === 'attente') return resultat(false, 'tot');
    if (partie.phase === 'touche') return combat();
  }
  function tirerPrise() { let r = Math.random() * PRISES.reduce((n, p) => n + p.p, 0); for (const p of PRISES) { if ((r -= p.p) < 0) return p; } return PRISES[0]; }
  // De plus en plus dur : à chaque lancer de la partie, et à chaque nouvelle partie (4 au total).
  const niveau = () => Math.min(.5, (partie?.session || 0) * .09 + Math.max(0, (partie?.lancer || 1) - 1) * .045);

  /* --- Le combat au moulinet --- */
  function combat() {
    const prise = tirerPrise();
    partie.phase = 'combat'; partie.t0 = performance.now(); partie.prise = prise;
    const n = niveau(), largeur = Math.max(.11, prise.zone - n * .3), diff = Math.min(1.1, prise.diff + n);
    partie.c = { zone: .5 - largeur / 2, largeur, diff, v: 0, poisson: .5, cible: .5, prochain: 0, prog: .36, tient: false, dernier: performance.now() };
    hud(`Lancer ${partie.lancer} sur ${LANCERS} · ${partie.gain} Nuggets`, prise.rarete === 'Légendaire' ? 'Quelque chose d’énorme… et de très lourd ! Ne lâche rien !' : prise.rarete === 'Très rare' ? 'Ça tire très fort… quelque chose de spécial !' : prise.rarete === 'Rare' ? 'Ça tire fort ! Garde la zone verte sur lui !' : 'Ça mord ! Maintiens « Mouliner » pour le garder dans la zone verte.', true);
  }
  function etapeCombat(t) {
    const P = partie, c = P.c, pr = { diff: P.c.diff, zone: P.c.largeur }, dt = Math.min(.05, (t - c.dernier) / 1000); c.dernier = t;
    // le poisson change d'idée de temps en temps (plus souvent et plus loin s'il est vif)
    if (t > c.prochain) { c.cible = Math.max(.04, Math.min(.96, c.cible + (Math.random() - .5) * (.4 + pr.diff * .9))); c.prochain = t + (1400 - pr.diff * 900) * (.4 + Math.random()); }
    c.poisson += (c.cible - c.poisson) * Math.min(1, dt * (1.2 + pr.diff * 4.5));
    // la zone verte monte quand on tient, retombe quand on lâche
    c.v += (c.tient ? 2.6 : -2.2) * dt; c.v = Math.max(-1.2, Math.min(1.2, c.v));
    c.zone += c.v * dt;
    if (c.zone < 0) { c.zone = 0; c.v = Math.max(0, c.v) * -.25; }
    if (c.zone > 1 - pr.zone) { c.zone = 1 - pr.zone; c.v = Math.min(0, c.v) * -.25; }
    const dedans = c.poisson >= c.zone && c.poisson <= c.zone + pr.zone;
    c.prog += (dedans ? .32 : -(.14 + pr.diff * .12)) * dt;
    c.dedans = dedans;
    majMoulinet();
    if (c.prog >= 1) { fermerMoulinet(); resultat(true); }
    else if (c.prog <= 0) { fermerMoulinet(); resultat(false, 'decroche'); }
  }
  function resultat(ok, pourquoi) {
    const R = renderer(), t = performance.now();
    if (ok) {
      const prise = partie.prise;
      partie.prises.push(prise.id); partie.gain += prise.gain;
      partie.phase = 'prise'; partie.t0 = t;
      if (prise.gain) window.cannelleEarnNuggets?.(prise.gain, 'la pêche');
      // le carnet de pêche : chaque espèce découverte est notée
      const carnet = st().carnet || {}, nouvelle = !carnet[prise.id]; carnet[prise.id] = (carnet[prise.id] || 0) + 1; save({ carnet });
      hud(`Lancer ${partie.lancer} sur ${LANCERS} · ${partie.gain} Nuggets`, `${prise.rarete} · ${prise.txt}${nouvelle ? ' Nouvelle prise dans le carnet de pêche !' : ''}`);
      setTimeout(() => bulle(R, prise.gain ? '+' + prise.gain + ' Nuggets' : 'Une botte…', !prise.gain), reduced() ? 50 : 1100);
    } else {
      partie.phase = 'rate'; partie.t0 = t;
      const txt = { tot: 'Trop tôt ! Le poisson a eu peur et s’est sauvé. Attends que le bouchon plonge vraiment sous l’eau.', tard: 'Trop tard… le poisson a filé avec l’appât ! Il faut ferrer dès que le bouchon plonge.', decroche: 'Oh non, il s’est décroché ! Il faut le garder dans la zone verte jusqu’au bout.' }[pourquoi];
      hud(`Lancer ${partie.lancer} sur ${LANCERS} · ${partie.gain} Nuggets`, txt);
      bulle(R, { tot: 'Trop tôt !', tard: 'Il a filé…', decroche: 'Décroché !' }[pourquoi], true);
    }
    setTimeout(() => { if (!partie) return; if (partie.lancer >= LANCERS) terminer(); else nouveauLancer(); }, reduced() ? 600 : (ok ? 4200 : 2800));
  }
  function terminer() {
    if (!partie) return;
    const p = partie; partie = null; hud(null); fermerMoulinet();
    const R = renderer(), a = dog(R);
    if (a) { delete a.__peche; lacher(a); a.joy = Math.min(100, (a.joy || 0) + 10); try { R.life.careStore?.put(a); } catch (_) {} }
    const s = st();
    save({ fois: (s.fois || 0) + 1, next: 0, lastDay: dayKey(now()), meilleur: Math.max(s.meilleur || 0, p.gain), dore: (s.dore || 0) + p.prises.filter(x => x === 'dore').length });
    const n = p.prises.filter(x => x !== 'botte').length;
    const record = p.gain > (s.meilleur || 0) && (s.fois || 0) > 0 ? ' Nouveau record !' : '', especes = Object.keys(st().carnet || {}).length;
    const bilan = n === 0 ? 'Pas une seule prise aujourd’hui… Cannelle range sa canne, un peu déçu, mais il reviendra. Les poissons n’ont qu’à bien se tenir !'
      : `Fin de la pêche ! ${n} prise${n > 1 ? 's' : ''}${p.prises.includes('botte') ? ' (sans compter la botte)' : ''} et ${p.gain} Nuggets gagnés.${record} Carnet de pêche : ${especes} prise${especes > 1 ? 's' : ''} différente${especes > 1 ? 's' : ''} sur ${PRISES.length}. Cannelle range sa canne, très fier de son équipe de pêche.`;
    chibi(bilan, 'Bravo Cannelle');
  }
  function annuler() { // Kira a quitté la carte : on range tout proprement (ce qui a été gagné reste gagné)
    if (!partie) return;
    const p = partie; partie = null; hud(null); fermerMoulinet();
    const a = dog(renderer()); if (a) { delete a.__peche; lacher(a); }
    if (p.phase !== 'aller') { const s = st(); save({ fois: (s.fois || 0) + 1, next: 0 }); }
    else save({ next: now() + 2 * 3600e3, lastDay: '' });
  }

  /* ---------- Dessin (tout en code) ---------- */
  function poisson(g, x, y, L0, dore, ang) {
    g.save(); g.translate(x, y); g.rotate(ang || 0);
    const gr = g.createLinearGradient(0, -L0 * .3, 0, L0 * .3);
    if (dore) { gr.addColorStop(0, '#fff1a8'); gr.addColorStop(.5, '#f2c043'); gr.addColorStop(1, '#c98a1c'); }
    else { gr.addColorStop(0, '#dfeef7'); gr.addColorStop(.5, '#8fb3c9'); gr.addColorStop(1, '#4f7690'); }
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(L0 * .42, 0); g.quadraticCurveTo(L0 * .2, -L0 * .28, -L0 * .22, -L0 * .12); g.lineTo(-L0 * .5, -L0 * .26); g.lineTo(-L0 * .42, 0); g.lineTo(-L0 * .5, L0 * .26); g.lineTo(-L0 * .22, L0 * .12); g.quadraticCurveTo(L0 * .2, L0 * .28, L0 * .42, 0); g.fill();
    g.strokeStyle = dore ? '#9c6a12' : '#3d5d72'; g.lineWidth = Math.max(.6, L0 * .03); g.stroke();
    g.fillStyle = dore ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(L0 * .08, -L0 * .08, L0 * .16, L0 * .04, -.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1d2a33'; g.beginPath(); g.arc(L0 * .27, -L0 * .04, L0 * .045, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(L0 * .285, -L0 * .055, L0 * .015, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  function etoile(g, x, y, r, ang) {
    g.save(); g.translate(x, y); g.rotate(ang || 0); g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.closePath(); const gr = g.createRadialGradient(0, 0, r * .1, 0, 0, r); gr.addColorStop(0, '#ffb36b'); gr.addColorStop(1, '#e0603a'); g.fillStyle = gr; g.fill();
    g.strokeStyle = '#a83f22'; g.lineWidth = Math.max(.6, r * .06); g.stroke();
    g.fillStyle = 'rgba(255,240,220,.8)'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; g.beginPath(); g.arc(Math.cos(a) * r * .5, Math.sin(a) * r * .5, r * .07, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  function botte(g, x, y, h, ang) {
    g.save(); g.translate(x, y); g.rotate(ang || 0); const k = h / 30;
    g.fillStyle = '#6b4a2c'; g.beginPath(); g.moveTo(-6 * k, -15 * k); g.lineTo(5 * k, -15 * k); g.lineTo(5 * k, 4 * k); g.quadraticCurveTo(14 * k, 5 * k, 15 * k, 11 * k); g.lineTo(15 * k, 15 * k); g.lineTo(-7 * k, 15 * k); g.closePath(); g.fill();
    g.strokeStyle = '#3e2914'; g.lineWidth = Math.max(.6, k); g.stroke();
    g.fillStyle = '#2f2014'; g.fillRect(-7 * k, 12 * k, 22 * k, 3 * k);
    g.fillStyle = 'rgba(120,170,200,.8)'; g.beginPath(); g.arc(10 * k, 16 * k, 1.6 * k, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(-3 * k, 17 * k, 1.2 * k, 0, Math.PI * 2); g.fill(); // gouttes
    g.restore();
  }
  function crabe(g, x, y, r, t) {
    g.save(); g.translate(x, y); const pince = Math.sin(t / 120) * .25;
    g.strokeStyle = '#a8321f'; g.lineWidth = r * .14; g.lineCap = 'round';
    for (const c of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(c * r * .5, r * .1 + i * r * .18); g.lineTo(c * r * 1.05, r * .3 + i * r * .25); g.stroke(); }
    for (const c of [-1, 1]) { g.save(); g.translate(c * r * .8, -r * .45); g.rotate(c * (.3 + pince)); g.fillStyle = '#e0502f'; g.beginPath(); g.ellipse(0, 0, r * .32, r * .24, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#c23a22'; g.beginPath(); g.moveTo(r * .05, -r * .05); g.lineTo(c * r * .4, -r * .32); g.lineTo(r * .2, -r * .02); g.fill(); g.restore(); }
    const gr = g.createRadialGradient(-r * .2, -r * .2, r * .1, 0, 0, r); gr.addColorStop(0, '#ff7a52'); gr.addColorStop(1, '#c23a22');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r * .72, r * .5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; for (const c of [-1, 1]) { g.beginPath(); g.arc(c * r * .2, -r * .5, r * .12, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#1d1d1d'; for (const c of [-1, 1]) { g.beginPath(); g.arc(c * r * .2, -r * .5, r * .06, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  function coquillage(g, x, y, r, ang) {
    g.save(); g.translate(x, y); g.rotate(ang || 0);
    const gr = g.createLinearGradient(0, -r, 0, r * .6); gr.addColorStop(0, '#fff3f6'); gr.addColorStop(.5, '#f6c8d6'); gr.addColorStop(1, '#d98ea6');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, r * .6);
    for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 8; g.quadraticCurveTo(Math.cos(a - .1) * r * 1.05, Math.sin(a - .1) * r * 1.05 - r * .1, Math.cos(a) * r, Math.sin(a) * r - r * .1); }
    g.closePath(); g.fill(); g.strokeStyle = '#b86f88'; g.lineWidth = r * .06; g.stroke();
    g.strokeStyle = 'rgba(184,111,136,.6)'; for (let i = 1; i < 8; i++) { const a = Math.PI + i * Math.PI / 8; g.beginPath(); g.moveTo(0, r * .55); g.lineTo(Math.cos(a) * r * .9, Math.sin(a) * r * .9 - r * .1); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-r * .25, -r * .45, r * .2, r * .08, -.5, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  function pieuvre(g, x, y, r, t) {
    g.save(); g.translate(x, y);
    g.strokeStyle = '#8a3fa8'; g.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const bx = (i - 3.5) * r * .2, ond = Math.sin(t / 160 + i) * r * .25; g.lineWidth = r * .16; g.beginPath(); g.moveTo(bx, r * .2); g.quadraticCurveTo(bx * 1.6 + ond, r * .8, bx * 2 - ond * .5, r * 1.2); g.stroke(); }
    const gr = g.createRadialGradient(-r * .2, -r * .5, r * .1, 0, -r * .2, r); gr.addColorStop(0, '#d18ae8'); gr.addColorStop(1, '#7d3398');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, -r * .25, r * .7, r * .72, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; for (const c of [-1, 1]) { g.beginPath(); g.arc(c * r * .25, -r * .1, r * .15, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#1d1d1d'; for (const c of [-1, 1]) { g.beginPath(); g.arc(c * r * .25, -r * .07, r * .07, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  function coffre(g, x, y, r, t) {
    g.save(); g.translate(x, y);
    // éclats d'or qui sortent du coffre entrouvert
    g.fillStyle = '#ffe08a'; for (let i = 0; i < 5; i++) { const a = t / 300 + i * 1.3; g.globalAlpha = .5 + .5 * Math.sin(a * 2); g.beginPath(); g.arc(Math.cos(a) * r * 1.1, -r * .6 + Math.sin(a) * r * .4, r * .08, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    g.fillStyle = '#7a4a22'; g.fillRect(-r, -r * .3, r * 2, r * 1.1);
    g.fillStyle = '#f2c043'; g.beginPath(); g.ellipse(0, -r * .32, r * .9, r * .22, 0, 0, Math.PI * 2); g.fill(); // l'or
    g.fillStyle = '#8f5a2c'; g.beginPath(); g.moveTo(-r, -r * .35); g.quadraticCurveTo(0, -r * 1.25, r, -r * .35); g.lineTo(r * .95, -r * .55); g.quadraticCurveTo(0, -r * 1.35, -r * .95, -r * .55); g.closePath(); g.fill(); // couvercle entrouvert
    g.strokeStyle = '#c99a3c'; g.lineWidth = r * .14; g.strokeRect(-r, -r * .3, r * 2, r * 1.1);
    g.beginPath(); g.moveTo(-r * .5, -r * .3); g.lineTo(-r * .5, r * .8); g.moveTo(r * .5, -r * .3); g.lineTo(r * .5, r * .8); g.stroke();
    g.fillStyle = '#f2d06b'; g.fillRect(-r * .14, r * .05, r * .28, r * .3);
    g.fillStyle = 'rgba(255,255,255,.75)'; for (const [dx, dy] of [[-.7, .6], [.62, .35]]) { g.beginPath(); g.arc(dx * r, dy * r, r * .09, 0, Math.PI * 2); g.fill(); } // coquillages collés
    g.restore();
  }
  function dessinerPrise(g, id, x, y, k, ang) {
    const t = performance.now();
    if (id === 'sardine') { poisson(g, x, y, 20 * k, false, ang); return; }
    if (id === 'crabe') { crabe(g, x, y, 11 * k, t); return; }
    if (id === 'coquillage') { coquillage(g, x, y, 10 * k, ang * .3); return; }
    if (id === 'pieuvre') { pieuvre(g, x, y, 12 * k, t); return; }
    if (id === 'coffre') { coffre(g, x, y, 12 * k, t); return; }
    if (id === 'poisson') poisson(g, x, y, 30 * k, false, ang);
    else if (id === 'gros') poisson(g, x, y, 44 * k, false, ang);
    else if (id === 'dore') { poisson(g, x, y, 32 * k, true, ang); const t = performance.now() / 300; g.save(); g.fillStyle = '#fff6c8'; for (let i = 0; i < 4; i++) { const a = t + i * 1.6; g.globalAlpha = .5 + .5 * Math.sin(a * 2); g.beginPath(); g.arc(x + Math.cos(a) * 20 * k, y + Math.sin(a) * 12 * k, 1.8 * k, 0, Math.PI * 2); g.fill(); } g.restore(); }
    else if (id === 'etoile') etoile(g, x, y, 12 * k, ang);
    else botte(g, x, y, 26 * k, ang);
  }
  function rond(g, x, y, rx, ry, a, couleur, ep) { g.save(); g.globalAlpha = a; g.strokeStyle = couleur || '#fff'; g.lineWidth = ep || 1.2; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.stroke(); g.restore(); }

  // Cannelle assis au bout du ponton : on dessine sa vraie pose assise, à sa place, à la bonne profondeur.
  const faux = { id: 'cannelle-peche', x: PLACE.x, y: PLACE.y, state: 'sit', pose: 'sit', row: 0, elapsed: 0, stage: 'rest' };
  function extra(scene) {
    const R = this;
    if (!partie || !['installe', 'lance', 'attente', 'touche', 'combat', 'prise', 'rate'].includes(partie.phase)) return [];
    return [{ y: PLACE.y, order: 0, draw: () => {
      const g = R.ctx, t = performance.now(), fondu = partie.phase === 'installe' ? Math.min(1, (t - partie.t0) / 700) : 1;
      g.save(); g.globalAlpha *= fondu;
      try { R.drawDog(scene, faux, scene.dog); } catch (_) {}
      g.restore();
    } }];
  }
  const drawDog = R0.prototype.drawDog;
  R0.prototype.drawDog = function (scene, actor, ...rest) {
    const a = actor || this.dog;
    if (a?.id === 'cannelle' && a.__peche) return; // le vrai Cannelle est « au bout du ponton » (dessiné ci-dessus)
    return drawDog.call(this, scene, actor, ...rest);
  };

  const objets = R0.prototype.drawWorldObjects;
  R0.prototype.drawWorldObjects = function (scene) {
    const out = objets.apply(this, arguments);
    try {
      if (!isMap(this) || !partie || ['aller', 'installe'].includes(partie.phase)) return out;
      const R = this, g = R.ctx, t = performance.now(), P = partie, k = C.depthScale(scene, PLACE.y) || 1, kE = C.depthScale(scene, EAU.y) || 1;
      let l = { night: 0 }; try { l = C.weights(R.hour); } catch (_) {}
      if ((l.night || 0) > .01) g.filter = `brightness(${(1 - .45 * l.night).toFixed(2)})`;
      // la canne : du flanc de Cannelle vers le large
      const base = [PLACE.x + 9 * k, PLACE.y - 14 * k];
      const flex = P.phase === 'prise' ? Math.max(0, 1 - (t - P.t0) / 900) : P.phase === 'touche' ? .5 + .5 * Math.sin(t / 60) : P.phase === 'combat' ? .85 + .15 * Math.sin(t / 40) + (P.c?.tient ? .2 : 0) : 0;
      const bout = [PLACE.x + 44 * k, PLACE.y - 50 * k + flex * 12 * k];
      g.save(); g.lineCap = 'round';
      g.strokeStyle = '#5b3a1e'; g.lineWidth = 2.4 * k; g.beginPath(); g.moveTo(base[0], base[1]); g.quadraticCurveTo(base[0] + 22 * k, base[1] - 30 * k + flex * 8 * k, bout[0], bout[1]); g.stroke();
      g.strokeStyle = '#c9a36b'; g.lineWidth = 1 * k; g.beginPath(); g.moveTo(base[0] + 10 * k, base[1] - 13 * k); g.quadraticCurveTo(base[0] + 24 * k, base[1] - 32 * k + flex * 8 * k, bout[0], bout[1]); g.stroke();
      g.fillStyle = '#8a5a2b'; g.beginPath(); g.arc(base[0] + 4 * k, base[1] - 5 * k, 2.6 * k, 0, Math.PI * 2); g.fill(); // moulinet
      g.restore();
      // le bouchon
      let bx = EAU.x, by = EAU.y, plonge = 0, vis = true;
      if (P.phase === 'lance') { const u = Math.min(1, (t - P.t0) / 900); bx = bout[0] + (EAU.x - bout[0]) * u; by = bout[1] + (EAU.y - bout[1]) * u - Math.sin(u * Math.PI) * 40 * k; if (u >= 1 && !P.plouf) { P.plouf = t; } }
      if (P.phase === 'attente') {
        by += Math.sin(t / 420) * 1.2 * kE;
        for (const f of P.fausses || []) if (t > f && t < f + 380) by += Math.sin((t - f) / 380 * Math.PI) * 3.2 * kE; // un frémissement… pas encore !
        if (t >= P.touche) { P.phase = 'touche'; P.t0 = t; P.fin = t + fenetre(); }
      }
      if (P.phase === 'touche') { plonge = Math.min(1, (t - P.t0) / 140); by += plonge * 7 * kE + Math.sin(t / 45) * 1.2 * kE; if (t > P.fin) resultat(false, 'tard'); }
      if (P.phase === 'combat' && P.c) {
        etapeCombat(t); if (!partie || partie.phase !== 'combat') { g.filter = 'none'; return out; }
        // le poisson tire sous l'eau : le bouchon est sous la surface, il zigzague de gauche à droite
        bx = EAU.x + (P.c.poisson - .5) * 46 * kE; by = EAU.y + 4 * kE; plonge = 1;
        for (let i = 0; i < 3; i++) { const u = ((t - P.t0) / 420 + i / 3) % 1; rond(g, bx, EAU.y + 1, (4 + u * 16) * kE, (1.4 + u * 5) * kE, (1 - u) * .85); }
        if (!reduced() && Math.sin(t / 130) > .6) { g.save(); g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 4; i++) { const a = -Math.PI * (.2 + i * .2); g.beginPath(); g.arc(bx + Math.cos(a) * 8 * kE, EAU.y + Math.sin(a) * 7 * kE, 1.2 * kE, 0, Math.PI * 2); g.fill(); } g.restore(); }
      }
      if (P.phase === 'prise' || P.phase === 'rate') vis = t - P.t0 < 300;
      // la ligne
      if (vis) { g.save(); g.strokeStyle = 'rgba(245,245,245,.85)'; g.lineWidth = .8; g.beginPath(); g.moveTo(bout[0], bout[1]); g.quadraticCurveTo((bout[0] + bx) / 2, Math.max(bout[1], by) - (P.phase === 'touche' || P.phase === 'combat' ? 0 : -10 * kE), bx, by - 5 * kE); g.stroke(); g.restore(); }
      // ronds dans l'eau
      if (P.plouf && t - P.plouf < 1400) { const u = (t - P.plouf) / 1400; rond(g, EAU.x, EAU.y + 1, (4 + u * 22) * kE, (1.4 + u * 7) * kE, (1 - u) * .8); }
      if (P.phase === 'attente') { const u = (t / 1600) % 1; rond(g, bx, EAU.y + 1, (5 + u * 12) * kE, (1.6 + u * 4) * kE, (1 - u) * .35); }
      if (P.phase === 'touche') for (let i = 0; i < 2; i++) { const u = ((t - P.t0) / 500 + i * .5) % 1; rond(g, bx, EAU.y + 1, (5 + u * 18) * kE, (1.6 + u * 6) * kE, (1 - u) * .8); }
      if (vis) {
        // bouchon rouge et blanc, à moitié dans l'eau (il s'enfonce quand ça mord)
        const r = 4.2 * kE;
        g.save(); g.beginPath(); g.rect(bx - r * 2, by - r * 4, r * 4, r * 4 + 1 - plonge * r * 1.2); g.clip();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by - r * .2, r, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#e23b33'; g.beginPath(); g.arc(bx, by - r * .2, r, Math.PI, 0); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .6; g.beginPath(); g.arc(bx, by - r * .2, r, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = '#333'; g.lineWidth = .8; g.beginPath(); g.moveTo(bx, by - r * 1.2); g.lineTo(bx, by - r * 2.2); g.stroke();
        g.restore();
        if (P.phase === 'touche' && !reduced()) { g.save(); g.fillStyle = '#fff'; g.font = `900 ${Math.round(14 * kE)}px Nunito,system-ui`; g.textAlign = 'center'; g.globalAlpha = .6 + .4 * Math.sin(t / 70); g.fillText('!', bx, by - 14 * kE); g.restore(); }
        P.bouchon = { x: bx, y: by };
      }
      // la prise qui jaillit de l'eau et retombe près de Cannelle
      if (P.phase === 'prise' && P.prise) {
        const u = Math.min(1, (t - P.t0) / 1100), e = 1 - Math.pow(1 - u, 2);
        const x = EAU.x + (PLACE.x + 26 * k - EAU.x) * e, y = EAU.y + (PLACE.y - 30 * k - EAU.y) * e - Math.sin(u * Math.PI) * 60 * k;
        if (u < .25) { const v = u / .25; rond(g, EAU.x, EAU.y, (6 + v * 16) * kE, (2 + v * 5) * kE, (1 - v) * .9); g.save(); g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 6; i++) { const a = -Math.PI * (.15 + i * .14); g.beginPath(); g.arc(EAU.x + Math.cos(a) * v * 16 * kE, EAU.y + Math.sin(a) * v * 18 * kE, 1.4 * kE, 0, Math.PI * 2); g.fill(); } g.restore(); }
        const ang = P.prise.id === 'etoile' ? t / 400 : (P.prise.id === 'botte' ? .3 : -.5 + Math.sin(t / 90) * .25 * (1 - u));
        dessinerPrise(g, P.prise.id, x, y, k * (u < 1 ? 1 : 1.05), ang);
      }
      g.filter = 'none';
    } catch (_) {}
    return out;
  };

  /* ---------- Interface ---------- */
  const css = document.createElement('style');
  css.textContent = `
.pc-hud{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147469000;width:min(560px,calc(100vw - 24px));padding:12px 16px 14px;border-radius:22px;background:rgba(255,250,241,.97);color:#3a2a1e;border:2px solid #9cc7dc;box-shadow:0 16px 40px rgba(20,50,70,.35);font-family:Nunito,system-ui,sans-serif;text-align:center;animation:pcIn .3s ease-out both}
.pc-titre{font:900 12px Nunito,system-ui;letter-spacing:.08em;text-transform:uppercase;color:#2f7f9c}
.pc-msg{margin:4px 0 10px;font-size:15px;line-height:1.4;font-weight:600;min-height:1.4em}
.pc-ferrer{min-width:200px;min-height:56px;padding:0 30px;border:0;border-radius:999px;background:linear-gradient(180deg,#3f8fb8,#2b6a8e);color:#fff;font:900 20px/1 Nunito,system-ui,sans-serif;box-shadow:0 10px 24px rgba(20,60,90,.35),inset 0 -3px 0 rgba(0,0,0,.18);cursor:pointer;touch-action:none}
.pc-ferrer small,.pc-mouliner small{display:block;font:700 11px Nunito,system-ui;opacity:.85;margin-top:3px}
.pc-ferrer:focus-visible,.pc-mouliner:focus-visible{outline:3px solid #ffd27a;outline-offset:4px}
.pc-ferrer.alerte{background:linear-gradient(180deg,#e2563e,#b8392a);animation:pcVibre .18s linear infinite}
.pc-moul{display:grid;gap:8px}
.pc-piste{position:relative;height:44px;border-radius:14px;background:linear-gradient(180deg,#5aa9cf,#2c6f98);overflow:hidden;box-shadow:inset 0 3px 8px rgba(0,0,0,.25)}
.pc-vert{position:absolute;top:4px;bottom:4px;border-radius:10px;background:rgba(120,220,120,.45);border:2px solid rgba(190,255,180,.9);transition:background .15s}
.pc-vert.dedans{background:rgba(120,230,120,.75)}
.pc-poisson{position:absolute;top:2px;width:64px;height:40px;transform:translateX(-50%);pointer-events:none}
.pc-prog{height:10px;border-radius:999px;background:#e6d8c3;overflow:hidden}
.pc-prog i{display:block;height:100%;width:30%;border-radius:999px;background:linear-gradient(90deg,#f0b54a,#5bb85b)}
.pc-mouliner{justify-self:center;min-width:220px;min-height:56px;border:0;border-radius:999px;background:linear-gradient(180deg,#5aa964,#3d8a48);color:#fff;font:900 20px/1 Nunito,system-ui,sans-serif;box-shadow:0 10px 24px rgba(30,80,40,.3),inset 0 -3px 0 rgba(0,0,0,.18);cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
.pc-mouliner.on{transform:translateY(2px);background:linear-gradient(180deg,#4b9a55,#2f7539)}
@keyframes pcIn{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translateX(-50%)}}
@keyframes pcVibre{0%,100%{transform:rotate(0)}25%{transform:rotate(-2deg)}75%{transform:rotate(2deg)}}
.pc-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3}
@media (max-width:640px){.pc-hud{bottom:10px;padding:10px 12px}.pc-msg{font-size:14px}}
@media (prefers-reduced-motion: reduce){.pc-hud,.pc-ferrer.alerte{animation:none}}`;
  document.head.append(css);
  // Le panneau de pêche (en bas au centre) : où on en est, un conseil, et le bouton « Ferrer ! » ou le moulinet.
  let panneau = null;
  function hud(titre, message, moulinet) {
    if (titre === null) { panneau?.remove(); panneau = null; return; }
    if (!panneau?.isConnected) {
      panneau = document.createElement('div'); panneau.className = 'pc-hud'; panneau.setAttribute('role', 'status'); panneau.setAttribute('aria-live', 'polite');
      panneau.innerHTML = `<div class="pc-titre"></div><div class="pc-msg"></div><div class="pc-zone"></div>`;
      document.body.append(panneau);
    }
    panneau.querySelector('.pc-titre').textContent = titre;
    panneau.querySelector('.pc-msg').textContent = message || '';
    const zone = panneau.querySelector('.pc-zone');
    if (moulinet) ouvrirMoulinet(zone);
    else if (!zone.querySelector('.pc-ferrer') && ['lance', 'attente', 'touche'].includes(partie?.phase)) {
      zone.innerHTML = '';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pc-ferrer'; b.innerHTML = 'Ferrer !<small>ou barre d’espace</small>';
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ferrer(); });
      zone.append(b);
    } else if (!['lance', 'attente', 'touche'].includes(partie?.phase) && !moulinet && !zone.querySelector('.pc-moul')) zone.innerHTML = '';
  }
  function ouvrirMoulinet(zone) {
    zone.innerHTML = `<div class="pc-moul"><div class="pc-piste"><div class="pc-vert"></div><canvas class="pc-poisson" width="64" height="40"></canvas></div><div class="pc-prog"><i></i></div><button type="button" class="pc-mouliner">Mouliner<small>maintiens le bouton ou la barre d’espace</small></button></div>`;
    const pr = partie?.prise, cv = zone.querySelector('.pc-poisson'), g = cv.getContext('2d');
    // silhouette sombre du poisson sous l'eau (on ne sait pas encore ce que c'est)
    g.save(); g.globalAlpha = .9; g.fillStyle = pr?.id === 'dore' || pr?.id === 'coffre' ? '#d9a12f' : '#1f3a4d';
    g.translate(32, 20); g.beginPath(); g.moveTo(16, 0); g.quadraticCurveTo(6, -10, -8, -4); g.lineTo(-18, -10); g.lineTo(-14, 0); g.lineTo(-18, 10); g.lineTo(-8, 4); g.quadraticCurveTo(6, 10, 16, 0); g.fill(); g.restore();
    const bt = zone.querySelector('.pc-mouliner');
    const tenir = v => { if (partie?.c) partie.c.tient = v; bt.classList.toggle('on', v); };
    bt.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { bt.setPointerCapture(e.pointerId); } catch (_) {} tenir(true); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) bt.addEventListener(ev, () => tenir(false));
    majMoulinet();
  }
  function majMoulinet() {
    const P = partie, c = P?.c; if (!c || !panneau) return;
    const v = panneau.querySelector('.pc-vert'), f = panneau.querySelector('.pc-poisson'), b = panneau.querySelector('.pc-prog i');
    if (!v) return;
    v.style.left = (c.zone * 100) + '%'; v.style.width = (c.largeur * 100) + '%'; v.classList.toggle('dedans', !!c.dedans);
    f.style.left = (c.poisson * 100) + '%';
    b.style.width = Math.max(0, Math.min(100, c.prog * 100)) + '%';
  }
  function fermerMoulinet() { if (partie?.c) partie.c.tient = false; panneau?.querySelector('.pc-moul')?.remove(); }
  addEventListener('keydown', e => {
    if (!partie || !panneau || !(e.code === 'Space' || e.key === ' ') || /input|textarea|select/i.test(e.target?.tagName || '')) return;
    e.preventDefault();
    if (partie.phase === 'combat') { if (partie.c) partie.c.tient = true; panneau.querySelector('.pc-mouliner')?.classList.add('on'); }
    else if (!e.repeat) ferrer();
  });
  addEventListener('keyup', e => { if (partie?.c && (e.code === 'Space' || e.key === ' ')) { partie.c.tient = false; panneau?.querySelector('.pc-mouliner')?.classList.remove('on'); } });
  function bulle(R, texte, gris) {
    if (!R) return;
    let couche = R.canvas.parentElement?.querySelector('.pc-layer');
    if (!couche) { couche = document.createElement('div'); couche.className = 'pc-layer'; R.canvas.after(couche); }
    const c = R.camera, z = c.zoom || 1, n = document.createElement('div');
    n.className = 'cg-burst'; n.textContent = texte; if (gris) n.style.textShadow = '0 2px 0 #6c6c6c,0 6px 14px rgba(0,0,0,.35)';
    n.style.left = (c.x + PLACE.x * z) + 'px'; n.style.top = (c.y + (PLACE.y - 40) * z) + 'px';
    couche.append(n); setTimeout(() => n.remove(), 1700);
  }
  // boutons : un texte (un seul bouton qui ferme) ou une liste { label, main, action }
  function chibi(texte, boutons) {
    document.querySelector('.pc-chibi')?.remove();
    const box = document.createElement('div'); box.className = 'cg-chibi pc-chibi'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); // pas modal : la carte reste cliquable
    box.innerHTML = `<img src="${CHIBI}" alt="Cannelle"><div class="cg-b"><b>Cannelle</b><p></p><div class="cg-acts"></div></div>`;
    box.querySelector('p').textContent = texte;
    const liste = Array.isArray(boutons) ? boutons : [{ label: boutons, main: true }];
    for (const bt of liste) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = bt.label;
      if (!bt.main) b.style.cssText = 'background:#fff;color:#7a5c44;border:1.5px solid #e2cfae';
      b.onclick = () => { box.remove(); bt.action?.(); };
      box.querySelector('.cg-acts').append(b);
    }
    document.body.append(box);
  }

  /* ---------- Clic sur le bouchon (en plus du bouton) ---------- */
  let lie = null, bas = null;
  function lier() {
    const r = renderer(); if (!r || !isMap(r) || lie === r.canvas) return;
    lie = r.canvas; const cv = r.canvas;
    cv.addEventListener('pointerdown', e => { bas = { x: e.clientX, y: e.clientY, id: e.pointerId }; }, true);
    cv.addEventListener('pointerup', e => {
      const R = renderer(); if (!R || !partie || !bas || bas.id !== e.pointerId) return;
      const bouge = Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 6; bas = null; if (bouge || e.button !== 0) return;
      const p = R.point(e), b = partie.bouchon; if (!b || !['attente', 'touche'].includes(partie.phase)) return;
      const z = R.camera?.zoom || 1;
      if (Math.hypot(p[0] - b.x, p[1] - b.y) < Math.max(18, 26 / z)) { e.cannelleCarryHandled = true; ferrer(); }
    }, true);
  }

  /* ---------- Boucle ---------- */
  function tick() {
    try {
      lier();
      const R = renderer(), a = dog(R);
      if (partie) {
        if (!onMap() || !R || !isMap(R) || !a) annuler();
        else {
          // le bouton change de couleur quand ça mord
          panneau?.querySelector('.pc-ferrer')?.classList.toggle('alerte', partie.phase === 'touche');
          if (partie.phase === 'aller') {
            const t = performance.now(), arrive = a.stage !== 'travel' && !a.__pecheTo && Math.hypot(a.x - RACINE.x, a.y - RACINE.y) < 30;
            if (arrive) installer(R, a);
            else if (a.visit || a.carry || a.specialMeal) { partie = null; save({ next: now() + 2 * 3600e3, lastDay: '' }); } // il a été pris ailleurs : ce sera pour plus tard
            else if (partie.sansRoute || t - partie.t0 > 40000) installer(R, a); // chemin introuvable ou trop long : il apparaît directement au bout du ponton
            else if (a.stage !== 'travel' && !a.__pecheTo && !a.route?.length && t - (partie.relance || 0) > 2000) { partie.relance = t; envoyer(a, RACINE); }
          } else retenir(a);
        }
      }
    } catch (_) {}
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  let rendu = null;
  setInterval(() => {
    const R = renderer();
    if (R && isMap(R) && rendu !== R) { rendu = R; const prev = R.extraObjects; R.extraObjects = prev ? function (s) { return [...(prev.call(this, s) || []), ...extra.call(this, s)]; } : extra; }
    if (partie || !R || !isMap(R) || !due() || !beauTemps(R) || !calme() || !libre(dog(R))) return;
    inviter();
  }, 4000);

  window.CannellePeche = {
    lancer: () => lancer(true),
    inviter,
    prises: () => PRISES.map(p => ({ id: p.id, chance: p.p, gain: p.gain, rarete: p.rarete })),
    dessinPrise: (g, id, x, y, k) => dessinerPrise(g, id, x, y, k, 0),
    jour: () => ({ aujourdhui: jourIdx(), prevu: JOURS[st().fois || 0] ?? null, due: due() }),
    ferrer,
    reset() { put(KEY, '{}'); },
    get etat() { return { partie: partie && { phase: partie.phase, lancer: partie.lancer, prises: partie.prises, gain: partie.gain, c: partie.c && { zone: partie.c.zone, poisson: partie.c.poisson, prog: partie.c.prog, largeur: partie.prise?.zone } }, ...st() }; }
  };
})();
