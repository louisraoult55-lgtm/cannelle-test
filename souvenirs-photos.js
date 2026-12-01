/* Cannelle World — le photographe des souvenirs.
   Il prend la photo au bon moment : il attend que ce qui compte soit réuni dans le cadre
   (Cannelle avec la balle dans la gueule, le dauphin en l'air, le repas devant lui…),
   et il cadre autour, jamais sur ce que l'écran montrait par hasard.
   Les photos sont rangées à part (cannelleSouvenirPhotosV1) ; photos.js sait les redessiner. */
(function () {
  'use strict';
  const KEY = 'cannelleSouvenirPhotosV1';
  const P = () => window.CannellePhotos, C = () => window.CannelleLandCore;
  const R = () => window.CannelleLand?.getRenderer?.() || null;
  const lire = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { return {}; } };
  let photos = lire();
  function garder(id, snap) {
    if (!snap || photos[id]) return false;
    photos = lire(); if (photos[id]) return false;
    photos[id] = snap;
    try { localStorage.setItem(KEY, JSON.stringify(photos)); } catch (_) { delete photos[id]; return false; }
    return true;
  }
  const souvenir = (id, extra) => { try { window.CannelleSouvenirs?.ajouter?.(id, extra, true); } catch (_) {} };

  /* ---------- Ce qu'on met dans le cadre ---------- */
  const chien = a => a && a.visit?.phase !== 'inside' && !a.__ride && !a.carry ? [a.x, a.y - 16, 36] : null;
  const coins = (s, it) => { if (!it) return []; const b = C()?.itemBounds ? C().itemBounds(s, it) : { x: it.x - it.width / 2, y: it.y - it.height, width: it.width, height: it.height }; return [[b.x, b.y], [b.x + b.width, b.y + b.height]]; };
  // rien devant lui ? (un bâtiment plus bas sur la carte le cacherait)
  const degage = (s, a) => { if (!chien(a)) return false; for (const it of s.items) { if (it.y <= a.y + 2 || !it.width) continue; const [p, q] = coins(s, it); if (a.x > p[0] + 4 && a.x < q[0] - 4 && a.y - 14 > p[1] && a.y - 14 < q[1]) return false; } return true; };
  const batiment = (s, type) => s.items.find(i => i.type === type);
  const jouet = k => { try { return window.CannelleJouets?.[k]?.ouEst?.() || null; } catch (_) { return null; } };
  const pres = (a, p, d) => a && p && Math.hypot(a.x - p[0], a.y - p[1]) < d;
  const tous = pts => pts.every(Boolean) ? pts : null;
  const avecChien = (a, pts, d) => { const c = chien(a); return c && pts.length && pres(a, [(pts[0][0] + pts.at(-1)[0]) / 2, (pts[0][1] + pts.at(-1)[1]) / 2], d) ? [...pts, c] : pts; };
  // une vue de la ville : la maison, et Cannelle s'il est dehors
  const ville = (r, s, a) => { const m = batiment(s, 'maison'), c = chien(a); return [...coins(s, m), ...coins(s, batiment(s, 'mairie')), ...(c ? [c] : [])]; };

  const rapporte = k => ({
    attente: 120, min: 185,
    // de préférence quand il revient vers nous (pas de dos) ; au bout d'un moment, on prend ce qu'il y a
    quand: (r, s, a, t) => jouet(k)?.mode === 'carried' && degage(s, a) && (t > 30 || ![3, 4, 5].includes(a.row)),
    sujets: (r, s, a) => tous([chien(a)]),
    // il ne l'a pas rapporté : on les prend tous les deux, s'ils tiennent dans le cadre
    secours: (r, s, a) => { const b = jouet(k); return b && b.mode !== 'gone' ? tous([chien(a), [b.x, b.y - (b.z || 0), 18]]) : null; }
  });
  const portrait = { attente: 10, min: 185, quand: (r, s, a) => degage(s, a), sujets: (r, s, a) => tous([chien(a)]), secours: (r, s, a) => tous([chien(a)]) };

  const REGLES = {
    'premiere-balle': rapporte('balle'),
    'premier-frisbee': rapporte('frisbee'),
    'ballon-plage': { attente: 30, min: 200,
      quand: (r, s, a) => { const b = jouet('ballon'); return !!b && degage(s, a) && Math.hypot(a.x - b.x, a.y - b.y) < 75; },
      sujets: (r, s, a) => { const b = jouet('ballon'); return b ? tous([chien(a), [b.x, b.y - (b.z || 0), 24]]) : null; } },
    'premier-panier': { attente: 2, min: 300, sujets: (r, s, a) => {
      const b = jouet('balle'); const paniers = s.items.filter(i => i.type === 'panier-basket'); if (!paniers.length) return null;
      const p = b ? paniers.sort((x, y) => Math.hypot(x.x - b.x, x.y - b.y) - Math.hypot(y.x - b.x, y.y - b.y))[0] : paniers[0];
      const pts = [...coins(s, p)]; if (b && Math.hypot(b.x - p.x, b.y - p.y) < 260) pts.push([b.x, b.y - (b.z || 0), 14]);
      return avecChien(a, pts, 330); } },
    'grande-roue': { delai: 6, attente: 14, air: 1.2, sujets: (r, s) => { const w = batiment(s, 'roue'); return w && r.wheelRider ? coins(s, w) : null; }, secours: (r, s) => coins(s, batiment(s, 'roue')) },
    'cadeau-gagne': portrait, 'tresor': portrait, 'reveil': portrait,
    'panne': { delai: 1.5, attente: 5, air: 1.5, sujets: (r, s, a) => avecChien(a, coins(s, batiment(s, 'radio')), 330) },
    'toilettage': { attente: 8, air: 1.5, quand: (r, s, a) => !!chien(a), sujets: (r, s, a) => avecChien(a, coins(s, batiment(s, 'salon-toilettage')), 400), secours: (r, s) => coins(s, batiment(s, 'salon-toilettage')) },
    'dauphins': { delai: 6, attente: 75, min: 300, air: 1.35,
      quand: (r, s, a, t) => { const n = window.CannelleDauphins?.enLair?.().length || 0; return n >= 2 || (t > 30 && n >= 1); },
      sujets: () => { const l = window.CannelleDauphins?.enLair?.() || []; return l.length ? l : null; } },
    'couverture': { attente: 3, min: 200, sujets: (r, s, a) => { const e = window.CannelleCouverture?.etat?.(); return e ? tous([chien(a), [e.centre[0], e.centre[1] - 8, 40]]) : null; } },
    'coffre': { attente: 3, min: 300, sujets: (r, s, a) => { const p = window.CannelleAffaires?.coffre?.(r); return p ? avecChien(a, [[p[0], p[1] - 14, 46]], 260) : null; } },
    'amelioration': { delai: 1.2, attente: 6, air: 1.5, sujets: (r, s, a, t, o) => { const it = s.items.find(i => i.id === o?.itemId); return it ? coins(s, it) : null; } },
    'premiere-nuit': { attente: 4, min: 780, sujets: ville }, 'coucher-soleil': { attente: 4, min: 780, sujets: ville },
    'premiere-neige': { attente: 4, min: 780, sujets: ville }, 'premiere-pluie': { attente: 4, min: 620, sujets: ville }, 'noel': { attente: 4, min: 780, sujets: ville },
    'arrivee': { attente: 4, min: 900, sujets: ville }
  };

  /* ---------- Les demandes en cours ---------- */
  const enCours = new Map();
  function demander(id, o) {
    if (photos[id] || enCours.has(id) || !REGLES[id]) return;
    enCours.set(id, { t0: performance.now(), o: o || null });
  }
  function prendre(id, regle, sujets, objets) {
    const snap = P()?.saisir({ sujets, min: regle.min, air: regle.air, max: regle.max, objets });
    return !!snap && garder(id, snap);
  }
  function traiter(r, s, a) {
    for (const [id, d] of enCours) {
      const g = REGLES[id], t = (performance.now() - d.t0) / 1000;
      if (photos[id]) { enCours.delete(id); continue; }
      if (t < (g.delai || 0)) continue;
      let pts = null;
      try { if (!g.quand || g.quand(r, s, a, t, d.o)) pts = g.sujets(r, s, a, t, d.o); } catch (_) {}
      const fini = t > (g.delai || 0) + (g.attente || 5);
      if ((!pts || !pts.length) && fini) { try { pts = (g.secours || (g.quand ? null : g.sujets))?.(r, s, a, t, d.o) || null; } catch (_) {} }
      if (pts && pts.length) {
        const c = P().cadrer(s, pts, g);
        if (c && c.complet) { prendre(id, g, pts); enCours.delete(id); continue; }
      }
      if (fini) enCours.delete(id); // rien de montrable : ce souvenir gardera son image habituelle
    }
  }

  /* ---------- Ce que le photographe remarque tout seul ---------- */
  let vueDepuis = 0, niveaux = null, repasVu = null;
  const calme = () => !document.querySelector('.cwt-root, #cl-loader') && !(() => { try { return window.CannelleTutoriel?.running?.(); } catch (_) { return false; } })();
  function guetter(r, s, a, now) {
    const visible = r.lastRenderAt && now - r.lastRenderAt < 600 && !document.hidden;
    if (!visible) { vueDepuis = 0; return; }
    if (!vueDepuis) vueDepuis = now;
    const depuis = (now - vueDepuis) / 1000;

    // Un repas : au moment où il mange, l'assiette devant lui (elle disparaît ensuite, la photo la garde).
    const meal = a.specialMeal;
    if (meal && meal.time >= (meal.turnTime || 0) + .9 && repasVu !== meal.itemId) {
      repasVu = meal.itemId;
      const it = s.items.find(i => i.id === meal.itemId), F = window.CannelleProgression?.FOODS || {}, eau = !!F[meal.type]?.water;
      const ids = eau ? ['premiere-eau'] : ['premier-repas'];
      const c = chien(a);
      if (it && c) for (const id of ids) if (!photos[id]) { prendre(id, { min: 195 }, [c, [it.x, it.y - 6, 20]], [it]); }
    }
    // Le bol d'eau : quand il vient boire.
    if (!photos['premiere-eau']) { try { const A = window.CannelleAffaires, b = A?.bolPlein?.() && A.pos('bol'), c = chien(a); if (b && c && Math.hypot(a.x - b[0], a.y - b[1]) < 30 && a.stage === 'rest') prendre('premiere-eau', { min: 195 }, [c, [b[0], b[1] - 5, 18]]); } catch (_) {} }
    // Sous la couverture.
    if (!photos['couverture']) { try { const e = window.CannelleCouverture?.etat?.(), c = chien(a); if (e?.sous && e.calme > .7 && c && !window.CannelleCouverture.tient()) { if (prendre('couverture', { min: 200 }, [c, [e.centre[0], e.centre[1] - 8, 40]])) souvenir('couverture'); } } catch (_) {} }
    // Un bâtiment vient de grandir.
    { const n = {}; for (const i of s.items) if (i.level) n[i.id] = i.level;
      if (niveaux) for (const i of s.items) if (i.level && niveaux[i.id] && i.level > niveaux[i.id]) { souvenir('amelioration', { nom: i.name }); demander('amelioration', { itemId: i.id }); }
      niveaux = n; }
    // Les ambiances : la première nuit, le premier coucher de soleil, la neige, la pluie, Noël.
    if (depuis > 6 && calme() && !document.querySelector('dialog[open]')) {
      let w = {}; try { w = C().weights(r.hour) || {}; } catch (_) {}
      const m = r.weather || {};
      const amb = [['arrivee', true], ['premiere-nuit', (w.night || 0) > .92], ['coucher-soleil', (w.sunset || 0) > .78], ['premiere-neige', (m.snow || 0) > .35], ['premiere-pluie', (m.rain || 0) > .35],
        ['noel', (() => { try { return !!window.cannelleSeasonActive?.('noel'); } catch (_) { return false; } })()]];
      for (const [id, ok] of amb) if (ok && !photos[id] && !enCours.has(id)) { if (id !== 'arrivee') souvenir(id); demander(id); break; }
    }
  }

  let inscrits = false;
  function inscrire() {
    if (inscrits || !P()) return; inscrits = true;
    const J = window.CannelleJouets || {};
    for (const k of Object.keys(J)) if (J[k]?._photo) P().inscrire('jouet-' + k, { saisir: () => J[k]._photo.saisir(), poser: (r, e) => J[k]._photo.poser(e) });
    const autres = { affaires: () => window.CannelleAffaires, couverture: () => window.CannelleCouverture, dauphins: () => window.CannelleDauphins, roue: () => window.CannelleEvenements };
    // (les affaires d'abord : ce sont elles qui disent si un jouet était sorti du coffre)
    for (const [nom, mod] of Object.entries(autres)) P().inscrire(nom, { saisir: (r, s) => mod()?._photo?.saisir(r, s) ?? null, poser: (r, e, s) => mod()?._photo?.poser(r, e, s) || null });
  }

  setInterval(() => {
    const r = R(), s = r?.getScene?.(), a = r?.life?.actors?.get?.('cannelle');
    if (!r || !s || !a || r.__photo || !P()) return;
    inscrire();
    try { guetter(r, s, a, performance.now()); } catch (_) {}
    try { traiter(r, s, a); } catch (_) {}
  }, 250);

  window.CannelleSouvenirPhotos = {
    demander, photo: id => photos[id] || null, toutes: () => ({ ...photos }),
    oublier(id) { photos = lire(); if (id) delete photos[id]; else photos = {}; try { localStorage.setItem(KEY, JSON.stringify(photos)); } catch (_) {} },
    // mode créateur : prendre tout de suite la photo d'un souvenir, tel que la carte est là
    _tout_de_suite(id) { const r = R(), s = r?.getScene?.(), a = r?.life?.actors?.get?.('cannelle'), g = REGLES[id] || portrait; if (!r) return false; inscrire(); let pts = null; try { pts = g.sujets(r, s, a, 99, null) || g.secours?.(r, s, a, 99, null); } catch (_) {} if (!pts) pts = [chien(a) || [a.x, a.y, 30]]; delete photos[id]; return prendre(id, g, pts); },
    _regles: () => Object.keys(REGLES), _enCours: () => [...enCours.keys()]
  };
})();
