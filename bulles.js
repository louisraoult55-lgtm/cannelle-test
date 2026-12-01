/* Bulles de Cannelle sur la carte.
   - Le jour, de temps en temps, une pensée au-dessus de sa tête.
   - Quand il sort d'un bâtiment, une bulle qui rappelle ce qu'il y a fait.
   - Quand il dort dans sa maison, des rêves au-dessus du toit.
   Images : images/vie-carte/. Fichier autonome (styles injectés ici). */
(function () {
  'use strict';
  const IMG = 'images/vie-carte/';
  const PENSEES = ['pensee-balle', 'pensee-coeur', 'pensee-crepe', 'pensee-nugget', 'pensee-os-dore', 'pensee-question', 'pensee-shelby'];
  const PENSEES_NOEL = ['pensee-bonnet-noel', 'pensee-cadeau-noel'];
  const REVES = ['reve-cabane', 'reve-couronne', 'reve-pluie-nuggets'];
  // Pensées liées à ce qu'il est en train de faire (clé de sa petite routine du moment).
  const ROUTINE_IMG = {
    pee: ['pensee-borne'], run: ['pensee-vitesse'], sniffWalk: ['pensee-odeur', 'pensee-nugget'], sniff: ['pensee-odeur', 'pensee-nugget', 'pensee-os'],
    sit: ['pensee-papillon', 'pensee-oiseau'], lie: ['pensee-nuage', 'pensee-soleil'], yawn: ['pensee-baillement'], lick: ['pensee-nugget', 'pensee-os'],
    play: ['pensee-jouet', 'pensee-balle'], scratchSit: ['pensee-puce'], pantSit: ['pensee-chaleur'], rollSide: ['pensee-gratouille'], offerBelly: ['pensee-gratouille'],
    shake: ['pensee-gouttes'], bark: ['pensee-chat', 'pensee-facteur', 'pensee-oiseau'], headTilt: ['pensee-question'], greet: ['pensee-ami']
  };
  // Réactions (clics sur la carte, balle…) : montrées tout de suite, même fenêtre ouverte.
  const REACTIONS = ['reaction-dodo', 'reaction-un-oeil', 'reaction-reveil-grognon', 'reaction-agace', 'reaction-colere', 'reaction-boude', 'reaction-flaire',
    'reaction-tresor', 'reaction-perplexe', 'reaction-surpris', 'pensee-pas-envie', 'pensee-balle-lasse', 'pensee-trophee'];
  const ROUTINE_CHANCE = .35, ROUTINE_ECART = 25000;
  // Bâtiment (type sur la carte) → bulle affichée quand Cannelle en sort.
  const SORTIES = {
    arcade: 'bulle-arcade', boutique: 'bulle-boutique', studio: 'bulle-cinema', ecole: 'bulle-ecole',
    kiosque: 'bulle-kiosque', mairie: 'bulle-mairie', maison: 'bulle-maison', musee: 'bulle-musee',
    radio: 'bulle-parabole', roue: 'bulle-roue', stade: 'bulle-sport'
  };
  // Ce que Cannelle fait dans chaque bâtiment : [image de la bulle, son statut pendant qu'il y est].
  // À chaque entrée il en choisit une (jamais deux fois la même de suite dans le même bâtiment).
  const ACTIVITES = {
    maison: [['bulle-maison-fenetre', 'Regarde par la fenêtre'], ['bulle-maison-jouets', 'Joue avec ses jouets'], ['bulle-maison-canape', 'Se prélasse sur le canapé'], ['bulle-maison-tele', 'Regarde la télé'], ['bulle-maison-bain', 'Prend un bain moussant'], ['bulle-maison-frigo', 'Fouille dans le frigo'], ['bulle-maison-os', 'Ronge son os'], ['bulle-maison-miroir', 'S’admire dans le miroir'], ['bulle-maison-pantoufle', 'Mâchouille une pantoufle'], ['bulle-maison-cheminee', 'Se réchauffe devant la cheminée'], ['bulle-maison-cachette', 'Cache un trésor sous le coussin'], ['bulle-maison-peluche', 'Fait la sieste avec sa peluche']],
    mairie: [['bulle-mairie-signature', 'Signe des papiers avec sa patte'], ['bulle-mairie-echarpe', 'Essaie l’écharpe de maire'], ['bulle-mairie-discours', 'Fait un discours'], ['bulle-mairie-vote', 'Vote'], ['bulle-mairie-petition', 'Lit une pétition'], ['bulle-mairie-reunion', 'S’endort pendant la réunion'], ['bulle-mairie-ruban', 'Coupe un ruban d’inauguration']],
    arcade: [['bulle-arcade-borne', 'Joue à la borne d’arcade'], ['bulle-arcade-flipper', 'Joue au flipper'], ['bulle-arcade-tickets', 'Gagne plein de tickets'], ['bulle-arcade-pince', 'Attrape une peluche à la pince'], ['bulle-arcade-danse', 'Danse sur le tapis de danse'], ['bulle-arcade-hockey', 'Joue au air hockey'], ['bulle-arcade-perdu', 'Boude devant un « game over »'], ['bulle-arcade-vr', 'Essaie le casque de réalité virtuelle']],
    kiosque: [['bulle-kiosque-journal', 'Lit le journal'], ['bulle-kiosque-mots-croises', 'Fait les mots croisés'], ['bulle-kiosque-magazine', 'Feuillette un magazine de chiens'], ['bulle-kiosque-rapporte', 'Rapporte le journal'], ['bulle-kiosque-bd', 'Lit une BD'], ['bulle-kiosque-carte-postale', 'Choisit une carte postale']],
    musee: [['bulle-musee-tableau', 'Admire un tableau'], ['bulle-musee-statue', 'Pose à côté de sa statue'], ['bulle-musee-dinosaure', 'Regarde le squelette de dinosaure'], ['bulle-musee-audioguide', 'Écoute l’audioguide'], ['bulle-musee-peintre', 'Peint une toile avec ses pattes'], ['bulle-musee-vase', 'Renifle un vase antique'], ['bulle-musee-os-dore', 'Contemple l’os doré'], ['bulle-musee-portrait', 'Regarde son portrait en roi']],
    ecole: [['bulle-ecole-tableau', 'Écrit au tableau'], ['bulle-ecole-patte', 'Lève la patte pour répondre'], ['bulle-ecole-cartable', 'Porte son cartable'], ['bulle-ecole-livre', 'Lit un livre'], ['bulle-ecole-calcul', 'Compte des os'], ['bulle-ecole-recre', 'Joue à la récré'], ['bulle-ecole-pupitre', 'S’endort sur son pupitre'], ['bulle-ecole-bon-point', 'Reçoit un bon point']],
    studio: [['bulle-cinema-popcorn', 'Mange du pop-corn'], ['bulle-cinema-3d', 'Regarde un film en 3D'], ['bulle-cinema-triste', 'Pleure devant un film triste'], ['bulle-cinema-peur', 'Se cache devant un film qui fait peur'], ['bulle-cinema-clap', 'Fait le clap'], ['bulle-cinema-realisateur', 'S’installe dans le fauteuil du réalisateur'], ['bulle-cinema-tapis-rouge', 'Pose sur le tapis rouge']],
    radio: [['bulle-parabole-selfie', 'Prend un selfie'], ['bulle-parabole-casque', 'Écoute de la musique'], ['bulle-parabole-micro', 'Parle au micro'], ['bulle-parabole-coeurs', 'Reçoit plein de cœurs'], ['bulle-parabole-telescope', 'Regarde les étoiles'], ['bulle-parabole-message', 'Envoie un message'], ['bulle-parabole-soucoupe', 'Capte une soucoupe volante']],
    stade: [['bulle-sport-tapis', 'Court sur le tapis'], ['bulle-sport-haltere', 'Soulève un haltère'], ['bulle-sport-yoga', 'Fait du yoga'], ['bulle-sport-corde', 'Saute à la corde'], ['bulle-sport-boxe', 'Tape dans le sac de frappe'], ['bulle-sport-medaille', 'Gagne une médaille'], ['bulle-sport-gourde', 'Boit à sa gourde'], ['bulle-sport-etirement', 'S’étire']],
    boutique: [['bulle-boutique-caddie', 'Pousse un caddie'], ['bulle-boutique-saucisses', 'Renifle le rayon saucisses'], ['bulle-boutique-noeud', 'Essaie un nœud papillon'], ['bulle-boutique-jouet', 'Choisit un jouet'], ['bulle-boutique-caisse', 'Paie à la caisse'], ['bulle-boutique-sac', 'Porte son sac de courses'], ['bulle-boutique-echantillon', 'Goûte un échantillon']],
    roue: [['bulle-roue-vue', 'Admire la vue'], ['bulle-roue-vertige', 'A un peu le vertige'], ['bulle-roue-barbe-a-papa', 'Mange une barbe à papa'], ['bulle-roue-coucou', 'Fait coucou depuis la cabine'], ['bulle-roue-photo', 'Prend une photo d’en haut']],
    casino: [['bulle-cabane-tresors', 'Range ses trésors'], ['bulle-cabane-cle', 'Cache sa clé'], ['bulle-cabane-compte', 'Compte ses os'], ['bulle-cabane-carte', 'Étudie une carte au trésor']]
  };
  const ACT_DUREE = 6000, ACT_DELAI = [22000, 40000], ACT_SORTIE_CHANCE = .6;
  const dernieres = {};
  function choisirActivite(type) {
    const l = ACTIVITES[type]; if (!l || !l.length) return null;
    let a = l[(Math.random() * l.length) | 0]; for (let n = 0; n < 6 && l.length > 1 && a[0] === dernieres[type]; n++) a = l[(Math.random() * l.length) | 0];
    dernieres[type] = a[0]; return { img: a[0], statut: a[1] };
  }
  let nextAct = 0;
  // ces bulles montrent Cannelle en train de faire quelque chose : elles sont plus grandes, pour qu'on voie bien la scène
  const grand = anchor => R => { const p = anchor(R); return p ? { ...p, min: 108 } : p; };
  // Rythme : une pensée de temps en temps seulement (toutes les 1 min 30 à 3 min),
  // un rêve toutes les 40 à 75 s quand il dort, une bulle de sortie une fois sur trois.
  const PENSEE_DELAI = [90000, 180000], PENSEE_DUREE = 4800;
  const REVE_DELAI = [40000, 75000], REVE_DUREE = 6500, SORTIE_CHANCE = .35;
  const SORTIE_DUREE = 4200;

  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = ([a, b]) => a + Math.random() * (b - a);
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  const noelOn = () => { try { return !!window.cannelleSeasonActive?.('noel'); } catch (_) { return false; } };

  const css = document.createElement('style');
  css.textContent = `
.cb-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1}
.cb-bulle{position:absolute;left:0;top:0;width:var(--s,64px);height:var(--s,64px);transform:translate(-50%,-100%);will-change:transform,opacity}
.cb-bulle .cb-nuage{position:absolute;inset:0;border-radius:50%;background:#fffdf8;border:2px solid rgba(120,84,48,.18);box-shadow:0 8px 20px rgba(30,18,8,.28),inset 0 -4px 0 rgba(120,84,48,.06);display:grid;place-items:center;animation:cbPop .32s ease-out both}
.cb-bulle img{width:76%;height:76%;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(0,0,0,.18))}
.cb-bulle .cb-rond{position:absolute;border-radius:50%;background:#fffdf8;border:2px solid rgba(120,84,48,.18);box-shadow:0 3px 8px rgba(30,18,8,.22);animation:cbPop .3s ease-out both}
.cb-bulle .cb-r1{width:22%;height:22%;left:18%;bottom:-17%;animation-delay:.05s}
.cb-bulle .cb-r2{width:12%;height:12%;left:8%;bottom:-34%;animation-delay:0s}
.cb-bulle.gauche .cb-r1{left:auto;right:18%}.cb-bulle.gauche .cb-r2{left:auto;right:8%}.cb-bulle.gauche .cb-z{right:auto;left:-14%}
.cb-bulle .cb-forme{position:absolute;inset:0;width:100%;height:100%;overflow:visible;animation:cbPop .32s ease-out both;filter:drop-shadow(0 6px 8px rgba(30,18,8,.26))}
.cb-bulle .cb-forme path{fill:#fffdf8;stroke:rgba(120,84,48,.32);stroke-width:2.2;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.cb-bulle.gauche .cb-forme{transform:scaleX(-1)}
.cb-bulle.sortie .cb-forme path{stroke:rgba(214,160,72,.7)}
.cb-bulle .cb-nuage.bd{background:none;border:0;box-shadow:none}
.cb-bulle.reve .cb-nuage,.cb-bulle.reve .cb-rond{background:#efe9ff;border-color:rgba(98,78,170,.25)}
.cb-zzz{position:absolute;left:0;top:0;width:var(--s,60px);height:var(--s,60px);transform:translate(-50%,-100%);pointer-events:none}
.cb-zzz i{position:absolute;left:30%;bottom:0;font:900 calc(var(--s,60px)*.34)/1 Nunito,system-ui,sans-serif;font-style:normal;color:#fff;text-shadow:0 0 8px rgba(130,110,235,.95),0 0 2px rgba(60,40,120,.9),0 2px 0 rgba(60,40,120,.55);opacity:0;animation:cbZ 3.6s ease-in-out infinite}
.cb-zzz i:nth-child(2){animation-delay:1.2s;font-size:calc(var(--s,60px)*.27)}.cb-zzz i:nth-child(3){animation-delay:2.4s;font-size:calc(var(--s,60px)*.21)}
@keyframes cbZ{0%{opacity:0;transform:translate(0,0) rotate(-8deg)}15%{opacity:1}70%{opacity:.85}100%{opacity:0;transform:translate(calc(var(--s,60px)*.45),calc(var(--s,60px)*-.95)) rotate(12deg)}}
.cb-bulle.reve .cb-z{position:absolute;right:-14%;top:-10%;font:900 calc(var(--s,64px)*.26)/1 Nunito,system-ui,sans-serif;color:#8f7ad8;text-shadow:0 1px 0 #fff;}
.cb-bulle.sortie .cb-nuage{border-color:rgba(214,160,72,.55)}
.cb-bulle.out{animation:cbOut .35s ease-in forwards}
.cb-bulle .cb-flotte{position:absolute;inset:0}
@keyframes cbPop{0%{transform:scale(.2);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes cbOut{to{opacity:0}}
@media (prefers-reduced-motion: reduce){.cb-bulle .cb-nuage,.cb-bulle .cb-rond,.cb-bulle .cb-flotte,.cb-bulle .cb-z{animation:none}.cb-bulle.out{animation:none;opacity:0}}
`;
  document.head.append(css);

  // Images préchargées une fois, pour qu'une bulle n'apparaisse jamais vide.
  const loaded = new Map();
  function preload(name) {
    if (loaded.has(name)) return loaded.get(name);
    const p = new Promise(res => { const im = new Image(); im.onload = () => res(true); im.onerror = () => res(false); im.src = IMG + name + '.webp'; });
    loaded.set(name, p); return p;
  }

  let layer = null;
  function ensureLayer(R) {
    const host = R.canvas?.parentElement; if (!host) return null;
    if (!layer || !layer.isConnected) {
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      layer = document.createElement('div'); layer.className = 'cb-layer'; layer.setAttribute('aria-hidden', 'true');
      R.canvas.after(layer);
    }
    return layer;
  }

  /* Une bulle suit un point de la carte (Cannelle ou un toit) jusqu'à sa disparition. */
  const bulles = { chien: null, maison: null }, fading = new Set();
  function show(slot, name, kind, duration, anchor, force) {
    const R = renderer(); if (!R || !ensureLayer(R)) return;
    hide(slot, true);
    const el = document.createElement('div');
    el.className = 'cb-bulle ' + kind;
    // Éveillé : bulle de BD avec un pic vers sa tête. En rêve : bulle de pensée avec les petits ronds.
    const queue = kind === 'reve' ? '<span class="cb-rond cb-r2"></span><span class="cb-rond cb-r1"></span>' : '';
    // Un seul contour pour le rond et la pointe : la bulle est dessinée d'un trait, sans pièce rapportée.
    const pic = kind === 'reve' ? '' : '<svg class="cb-forme" viewBox="0 0 100 100" aria-hidden="true"><path d="M43.5 96.5 Q34 108 13 123 Q24 104 21.1 87.0 A47 47 0 1 1 43.5 96.5 Z"/></svg>';
    el.innerHTML = `<span class="cb-flotte">${queue}${pic}<span class="cb-nuage${kind === 'reve' ? '' : ' bd'}"><img alt="" src="${IMG + name}.webp"></span>${kind === 'reve' ? '<span class="cb-z">z</span>' : ''}</span>`;
    layer.append(el);
    const b = { el, anchor, until: performance.now() + duration, name, forced: !!force };
    bulles[slot] = b;
    place(R, b);
  }
  function hide(slot, now) {
    const b = bulles[slot]; if (!b) return;
    bulles[slot] = null;
    if (now || reduced()) { b.el.remove(); return; }
    // Elle s'efface sur place : elle reste accrochée à Cannelle pendant le fondu.
    b.el.classList.add('out'); fading.add(b); setTimeout(() => { b.el.remove(); fading.delete(b); }, 380);
  }
  function place(R, b) {
    const p = b.anchor(R); if (!p) { b.el.style.visibility = 'hidden'; return; }
    const c = R.camera, z = c.zoom || 1;
    const size = .8 * Math.max(p.min || 46, Math.min(96, 58 * z * p.k + 14)); // bulles 20 % plus petites
    b.el.style.setProperty('--s', size + 'px');
    // Décalée sur le côté de la tête, comme une vraie bulle de pensée ; près d'un
    // bord de l'écran, elle passe de l'autre côté pour rester entière.
    const hx = c.x + p.x * z, hy = c.y + p.y * z;
    if (b.left == null || (b.left ? hx - size * .84 < 6 : hx + size * .84 > R.w - 6)) b.left = hx + size * .84 > R.w - 6;
    b.el.classList.toggle('gauche', b.left);
    const x = hx + (b.left ? -1 : 1) * size * .34, y = Math.max(size + 6, hy - 6);
    b.el.style.visibility = hx < -10 || hx > R.w + 10 || hy < -size || hy > R.h + size ? 'hidden' : '';
    b.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
  }

  // Points d'accroche, en coordonnées de la carte.
  const C = () => window.CannelleLandCore;
  function dogActor(R) { return R.life?.actors?.get?.('cannelle') || R.dog || null; }
  const dogHead = R => {
    const a = dogActor(R), s = R.getScene?.(); if (!a || !s) return null;
    if (a.visit?.phase === 'inside' || a.__ride) return null;
    const k = C()?.depthScale?.(s, a.y) || 1, size = s.dog?.size || 60;
    return { x: a.x, y: a.y - size * k * .92, k };
  };
  const roofOf = itemId => R => {
    const s = R.getScene?.(), it = s?.items.find(i => i.id === itemId); if (!it) return null;
    const box = C()?.itemBounds ? C().itemBounds(s, it) : { x: it.x - it.width / 2, y: it.y - it.height, width: it.width };
    // À droite du toit, pour ne pas cacher le bouton de la maison.
    return { x: box.x + box.width * .9, y: box.y + box.height * .28, k: C()?.depthScale?.(s, it.y) || 1, min: 58 };
  };

  // On évite de répéter les mêmes pensées à la suite.
  // Ce qui lui trotte dans la tête selon son état, la météo et l'heure.
  function contexte(R, a) {
    const out = [], w = R.weather || {};
    if (a.hunger > 70) out.push('pensee-gamelle');
    if (a.thirst > 70) out.push('pensee-eau');
    if (a.energy < 30) out.push('pensee-coussin');
    if (a.joy < 35) out.push('pensee-coeur-brise');
    if (w.rain > .12) out.push('pensee-parapluie');
    const hiver = (w.snow || 0) > .3 || (w.winter || 0) > .5;
    if (hiver) out.push('pensee-flocon', 'pensee-echarpe');
    let nuit = false; try { nuit = window.CannelleLandCore.weights(R.hour).night > .55; } catch (_) {}
    if (nuit) out.push('pensee-lune'); else if (!hiver && Math.random() < .3) out.push('pensee-glace');
    const k = a.routineBrain?.active?.key;
    if (k && ROUTINE_IMG[k] && !(k === 'pantSit' && hiver)) out.push(...ROUTINE_IMG[k]);
    return out;
  }
  // Une pensée : une fois sur deux liée à ce qu'il vit (si l'image existe), sinon une pensée habituelle.
  function penser(R, a, list, force) {
    const generic = noelOn() && Math.random() < .45 ? PENSEES_NOEL : PENSEES;
    const ctx = list || (Math.random() < .55 ? contexte(R, a) : []);
    const first = ctx.length ? pick(ctx) : pick(generic);
    preload(first).then(ok => {
      if (ok) { if (force || !quiet()) show('chien', first, 'pensee', PENSEE_DUREE, dogHead, force); return; }
      if (list) return; // pensée liée à une routine : rien si l'image n'existe pas encore
      const g = pick(generic); preload(g).then(ok2 => { if (ok2 && (force || !quiet())) show('chien', g, 'pensee', PENSEE_DUREE, dogHead, force); });
    });
  }
  // Réaction immédiate (Cannelle réveillé, agacé, qui boude…). Rien si l'image n'existe pas encore.
  function reaction(name, duree, fallback) {
    const R = renderer(); if (!R || !onMap()) return;
    preload(name).then(ok => {
      const n = ok ? name : fallback; if (!n) return;
      (ok ? Promise.resolve(true) : preload(n)).then(ok2 => { if (ok2 && dogActor(renderer())) { show('chien', n, 'pensee', duree || 3200, dogHead, true); nextPensee = Math.max(nextPensee, performance.now() + 30000); } });
    });
  }
  const recent = [];
  function pick(list) {
    const fresh = list.filter(n => !recent.includes(n)), pool = fresh.length ? fresh : list;
    const n = pool[Math.floor(Math.random() * pool.length)];
    recent.push(n); if (recent.length > 3) recent.shift();
    return n;
  }

  let nextPensee = performance.now() + rand([45000, 80000]), nextReve = 0, lastPhase = '', lastItem = null, lastRoutine = '', lastRoutineBulle = 0;
  // Résultat gardé 250 ms : chercher les fenêtres ouvertes à chaque image coûtait cher.
  let quietAt = 0, quietValue = false;
  function quiet() {
    const t = performance.now();
    if (t - quietAt < 250) return quietValue;
    quietAt = t; quietValue = quietNow();
    return quietValue;
  }
  function quietNow() {
    // Pas de bulle pendant le tutoriel, une fenêtre, ou quand Kira s'occupe de Cannelle.
    if (window.cannelleTutorialRunning || document.hidden || !onMap()) return true;
    // Réglage « Bulles de pensée de Cannelle » coupé dans Mon confort.
    if (window.CannelleUI?.preferences?.bubbles === false) return true;
    try { if (window.CannelleUI?.blockingOverlay?.()) return true; } catch (_) {}
    const R = renderer();
    return !R || !!R.carePetting || !!document.querySelector('#accueil .ld-care-visible');
  }

  function tick() {
    const R = renderer(), t = performance.now();
    if (R) {
      for (const slot of Object.keys(bulles)) {
        const b = bulles[slot]; if (!b) continue;
        if (t > b.until || (quiet() && !b.forced)) hide(slot); else place(R, b);
      }
      for (const b of fading) { const p = b.anchor(R); if (p) place(R, b); }
      const a = dogActor(R), v = a?.visit, phase = v?.phase || '';
      if (!quiet() && a) {
        const s = R.getScene?.();
        const item = v ? s?.items.find(i => i.id === v.itemId) : null;
        // Chez lui, il ne dort que la nuit ou quand il est rentré dormir ; sinon, comme ailleurs, il s'occupe.
        const nuit = (() => { try { return (C().weights(R.hour).night || 0) > .5; } catch (_) { return false; } })();
        const dort = phase === 'inside' && item?.type === 'maison' && (v.purpose === 'sleep' || nuit);
        // Il sort d'un bâtiment : souvent la bulle de ce qu'il vient d'y faire, sinon celle du bâtiment.
        if (phase === 'exit' && lastPhase !== 'exit' && item) {
          const fait = v.__act && Math.random() < ACT_SORTIE_CHANCE ? v.__act.img : null, name = fait || (SORTIES[item.type] && Math.random() < SORTIE_CHANCE ? SORTIES[item.type] : null);
          if (name) { preload(name).then(ok => { if (ok && !quiet()) show('chien', name, 'sortie', SORTIE_DUREE + (fait ? 1200 : 0), dogHead); else if (!ok && fait && SORTIES[item.type]) preload(SORTIES[item.type]).then(ok2 => { if (ok2 && !quiet()) show('chien', SORTIES[item.type], 'sortie', SORTIE_DUREE, dogHead); }); });
            nextPensee = Math.max(nextPensee, t + rand([60000, 100000])); }
        }
        // Il est dans un bâtiment : il y fait quelque chose. Son statut le dit, et la bulle revient de temps en temps au-dessus du toit.
        if (phase === 'inside' && item && !dort) {
          if (v.__act === undefined) { v.__act = choisirActivite(item.type); if (bulles.maison && !bulles.maison.forced) hide('maison'); if (v.__act) { v.statut = v.__act.statut; nextAct = t + rand([1500, 3200]); } }
          if (v.__act && t > nextAct && !bulles.maison) {
            const name = v.__act.img, id = item.id;
            preload(name).then(ok => { if (ok && !quiet() && dogActor(R)?.visit?.itemId === id) show('maison', name, 'pensee', ACT_DUREE, roofOf(id)); });
            nextAct = t + ACT_DUREE + rand(ACT_DELAI);
          }
        } else if (dort && v.statut) delete v.statut;
        // Il dort chez lui : des rêves au-dessus du toit.
        if (dort) {
          if (lastItem !== item.id || lastPhase !== 'inside') nextReve = t + rand([3000, 6000]);
          if (t > nextReve && !bulles.maison) {
            const name = pick(REVES);
            preload(name).then(ok => { if (ok && !quiet()) show('maison', name, 'reve', REVE_DUREE, roofOf(item.id)); });
            nextReve = t + REVE_DUREE + rand(REVE_DELAI);
          }
        } else if (phase !== 'inside' && bulles.maison && !bulles.maison.forced) hide('maison');
        zzz(R, dort ? item.id : null);
        // Le reste du temps, une pensée de temps en temps.
        if (!v && !R.carried && t > nextPensee && !bulles.chien && !document.querySelector('.cg-gift')) {
          penser(R, a);
          nextPensee = t + PENSEE_DUREE + rand(PENSEE_DELAI);
        }
        // Il commence quelque chose (renifler, se gratter, aboyer…) : parfois une bulle qui va avec.
        const rk = a.routineBrain?.active?.key || '';
        if (rk && rk !== lastRoutine && ROUTINE_IMG[rk] && !v && !bulles.chien && t - lastRoutineBulle > ROUTINE_ECART && Math.random() < ROUTINE_CHANCE && !(rk === 'pantSit' && ((R.weather?.winter || 0) > .5))) {
          lastRoutineBulle = t; penser(R, a, ROUTINE_IMG[rk]);
          nextPensee = Math.max(nextPensee, t + 40000);
        }
        lastRoutine = rk;
      }
      if (quiet() || !a) zzz(R, null);
      lastPhase = phase; lastItem = v?.itemId || null;
    }
    requestAnimationFrame(tick);
  }

  /* Des « Z » qui montent au-dessus du toit tant qu'il dort dans sa maison. */
  let zEl = null, zItem = null;
  function zzz(R, itemId) {
    if (!itemId || reduced()) { if (zEl) { zEl.remove(); zEl = null; zItem = null; } return; }
    if (!ensureLayer(R)) return;
    if (!zEl || !zEl.isConnected || zItem !== itemId) { zEl?.remove(); zEl = document.createElement('div'); zEl.className = 'cb-zzz'; zEl.innerHTML = '<i>Z</i><i>Z</i><i>Z</i>'; layer.append(zEl); zItem = itemId; }
    const s = R.getScene?.(), it = s?.items.find(i => i.id === itemId); if (!it) return;
    const box = C()?.itemBounds ? C().itemBounds(s, it) : { x: it.x - it.width / 2, y: it.y - it.height, width: it.width, height: it.height };
    const c = R.camera, z = c.zoom || 1, k = C()?.depthScale?.(s, it.y) || 1;
    // Côté gauche du toit (la bulle de rêve est à droite).
    const x = c.x + (box.x + box.width * .4) * z, y = c.y + (box.y + box.height * .42) * z, size = Math.max(40, Math.min(90, 50 * z * k + 10));
    zEl.style.setProperty('--s', size + 'px'); zEl.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
  }
  window.CannelleBulles = { test: k => test(k), reaction: (n, d, f) => reaction(n, d, f) };
  function start() {
    [...PENSEES, ...REVES, ...Object.values(SORTIES)].forEach(preload);
    requestAnimationFrame(tick);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 1200), { once: true });
  else setTimeout(start, 1200);

  /* Mode Créateur : voir une bulle tout de suite. */
  function test(kind) {
    const R = renderer(); if (!R) return;
    if (kind === 'reve') {
      const m = R.getScene?.()?.items.find(i => i.type === 'maison');
      if (m) preload(REVES[0]).then(() => show('maison', pick(REVES), 'reve', REVE_DUREE, roofOf(m.id), true));
    } else if (kind === 'sortie') {
      const names = Object.values(SORTIES), name = names[Math.floor(Math.random() * names.length)];
      preload(name).then(() => show('chien', name, 'sortie', SORTIE_DUREE, dogHead, true));
    } else if (kind === 'reaction') {
      reaction(pick(REACTIONS), 3200, 'pensee-question');
    } else if (kind === 'contexte') {
      const a = dogActor(R); if (a) penser(R, a, null, true);
    } else {
      const name = pick(noelOn() ? [...PENSEES, ...PENSEES_NOEL] : PENSEES);
      preload(name).then(() => show('chien', name, 'pensee', PENSEE_DUREE, dogHead, true));
    }
  }
  function installCreatorButtons() {
    const panel = document.getElementById('cr-panel');
    if (!panel || panel.querySelector('[data-cb-test]')) return;
    const host = panel.querySelector('.cr-mini-btn')?.parentElement || panel;
    [['pensee', 'Bulle : pensée'], ['contexte', 'Bulle : selon ce qu’il fait'], ['reaction', 'Bulle : réaction'], ['sortie', 'Bulle : sortie de bâtiment'], ['reve', 'Bulle : rêve']].forEach(([k, label]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cr-mini-btn'; b.dataset.cbTest = k; b.textContent = label;
      b.onclick = () => { panel.querySelector('#cr-panel-close')?.click(); if (!onMap()) window.CannelleUI?.navigate?.('accueil'); setTimeout(() => test(k), 500); };
      host.append(b);
    });
  }
  document.addEventListener('click', e => { if (e.target.closest?.('#cr-fab')) setTimeout(installCreatorButtons, 60); });

  window.CannelleBulles = { test, reaction };
})();
