/* Panier de basket de la carte : une vraie physique pour la balle de Cannelle (balle.js).
   Le panier est une déco achetable (land-decorations.js). Ici, on modélise en 3D :
   - le poteau (cylindre), le panneau (plan vertical), le cercle (un anneau : la balle
     rebondit dessus selon l'endroit exact où elle le touche) et le filet (il freine la balle
     et la garde au centre) ;
   - un panier marqué quand le centre de la balle traverse le cercle de haut en bas.
   Les mesures viennent de l'image (images/decorations/panier-basket.webp, 610 x 1160).
   balle.js appelle physique() à chaque petit pas de la balle en vol et devant() juste
   après avoir dessiné la balle (l'avant du cercle et le filet repassent devant elle). */
(function () {
  'use strict';
  const C = window.CannelleLandCore;
  if (!C) return;
  const KEY = 'cannellePanierBasketV1';
  const IMG_AVANT = 'images/decorations/panier-basket-avant.webp';
  // Repères relevés sur l'image (fractions de la largeur W et de la hauteur H du dessin, depuis le pied).
  const G = {
    rimU: .4975, rimV: .6362,      // centre du cercle
    rimR: .3516, flat: .343,        // rayon du cercle (en largeur) et écrasement de la vue
    tube: .013,                     // épaisseur du fer
    boardHalf: .488, boardLow: .65, boardTop: .995,
    netLow: .3845,                  // bas du filet
    pole: .057                      // rayon du poteau
  };
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const st = () => { try { return JSON.parse(raw(KEY) || '{}') || {}; } catch (_) { return {}; } };
  const save = o => { try { localStorage.setItem(KEY, JSON.stringify({ ...st(), ...o })); } catch (_) {} };
  const now = () => Date.now() + (Number(raw('cannelleTimeOffset')) || 0);
  const today = () => { const d = new Date(now()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  // Tous les paniers posés sur la carte, avec leur géométrie en unités de la carte.
  let cache = { scene: null, n: -1, list: [] };
  function hoops(r) {
    const s = r.getScene?.(); if (!s) return [];
    const items = s.items || [];
    if (cache.scene === s && cache.n === items.length && cache.rev === (window.CannelleTownUI?.town?.revision || 0)) return cache.list;
    const list = items.filter(i => i.type === 'panier-basket').map(i => {
      const k = C.depthScale(s, i.y) || 1, W = i.width * k, H = i.height * k, R = G.rimR * W;
      const dy = G.flat * R; // le cercle avance devant le panneau de son rayon (vu en perspective)
      return {
        id: i.id, x: i.x, y: i.y, W, H, k,
        cx: i.x + (G.rimU - .5) * W, cy: i.y + dy, f: G.flat, R, tube: Math.max(.35, G.tube * W),
        zr: dy + G.rimV * H, netZ: dy + G.netLow * H,
        bx0: i.x - G.boardHalf * W, bx1: i.x + G.boardHalf * W, bz0: G.boardLow * H, bz1: G.boardTop * H,
        pole: Math.max(1, G.pole * W),
        left: i.x - W / 2, top: i.y - H
      };
    });
    cache = { scene: s, n: items.length, rev: window.CannelleTownUI?.town?.revision || 0, list };
    return list;
  }

  /* ---------- Physique (appelée à chaque petit pas de la balle en vol) ---------- */
  const E_RIM = .52, E_BOARD = .58, E_POLE = .5;
  function physique(r, b, h, D) {
    const list = hoops(r); if (!list.length) return;
    for (const p of list) {
      const rb = D * p.k / 2;
      // Repère « vrai 3D » : la profondeur est dépliée (÷ f) pour que le cercle soit vraiment rond.
      const X = b.x - p.cx, Y = (b.y - p.cy) / p.f, Zc = b.z + rb - p.zr;
      if (Math.abs(X) > p.W + rb * 3 || Math.abs(Y) > p.W * 2.5 + rb * 3 || b.z > p.H * 1.6) continue;
      const vy3 = b.vy / p.f;
      // 1) le cercle : un anneau de fer. On rebondit dessus perpendiculairement au point touché.
      const q = Math.hypot(X, Y) || 1e-6, dq = q - p.R, d = Math.hypot(dq, Zc), lim = rb + p.tube;
      if (d < lim) {
        const nx = X / q * dq / (d || 1e-6), ny = Y / q * dq / (d || 1e-6), nz = Zc / (d || 1e-6);
        const vn = b.vx * nx + vy3 * ny + b.vz * nz;
        if (vn < 0) {
          let vx = b.vx - (1 + E_RIM) * vn * nx, vy = vy3 - (1 + E_RIM) * vn * ny, vz = b.vz - (1 + E_RIM) * vn * nz;
          vx *= .92; vy *= .92; // un peu de frottement sur le fer
          b.vx = vx; b.vy = vy * p.f; b.vz = vz; b.spin = (b.spin || 0) * -.7 + (Math.random() - .5);
          b.rimHit = (b.rimHit || 0) + 1;
        }
        const push = lim - d + .05;
        b.x += nx * push; b.y += ny * push * p.f; b.z += nz * push;
      }
      // 2) le panneau : un plan vertical à la profondeur du poteau.
      {
        const Yb = (b.y - p.y) / p.f, zc = b.z + rb;
        if (Yb < rb && Yb > -rb * 2.2 && b.vy < 0 && b.x > p.bx0 - rb && b.x < p.bx1 + rb && zc > p.bz0 - rb && zc < p.bz1 + rb) {
          b.y = p.y + rb * p.f; b.vy = -b.vy * E_BOARD; b.vx *= .9; b.vz *= .92; b.boardHit = (b.boardHit || 0) + 1;
        }
      }
      // 3) le poteau : un cylindre jusqu'au panneau.
      {
        const Xp = b.x - p.x, Yp = (b.y - p.y) / p.f, dp = Math.hypot(Xp, Yp), limp = p.pole + rb;
        if (dp < limp && b.z < p.bz0) {
          const nx = Xp / (dp || 1e-6), ny = Yp / (dp || 1e-6), vn = b.vx * nx + vy3 * ny;
          if (vn < 0) { b.vx -= (1 + E_POLE) * vn * nx; b.vy = (vy3 - (1 + E_POLE) * vn * ny) * p.f; }
          b.x = p.x + nx * limp; b.y = p.y + ny * limp * p.f;
        }
      }
      // 4) panier ! le centre de la balle traverse le plan du cercle vers le bas, à l'intérieur.
      const Zc2 = b.z + rb - p.zr, q2 = Math.hypot(b.x - p.cx, (b.y - p.cy) / p.f);
      if (b.__hoopZ?.[p.id] > 0 && Zc2 <= 0 && b.vz < 0 && q2 < p.R - rb * .35) marque(r, b, p);
      (b.__hoopZ ??= {})[p.id] = Zc2;
      // Il a touché le cercle mais ressort : « Presque ! » (une fois par lancer)
      if (b.rimHit && b.__tir && !b.__presque && !(b.__scoredAt > b.__tir) && b.z < 2 && performance.now() - b.__tir > 300) {
        b.__presque = true; effets.push({ x: p.cx, y: p.cy - p.zr, t0: performance.now(), texte: Math.random() < .5 ? 'Presque !' : 'Oh non, ça ressort !', gris: true });
      }
      // 5) le filet : sous le cercle, il freine la balle et la ramène vers le centre.
      if (Zc2 < 0 && b.z + rb > p.netZ && q2 < p.R + rb * .2) {
        const damp = Math.pow(.015, h);
        b.vx *= damp; b.vy *= damp; b.vz = Math.max(b.vz, -260);
        const pull = Math.min(1, h * 9);
        b.x += (p.cx - b.x) * pull; b.y += (p.cy - b.y) * pull;
        b.inNet = performance.now();
      }
    }
  }

  /* ---------- Panier marqué ---------- */
  let effets = []; // { x, y, t0, texte }
  function marque(r, b, p) {
    if (b.__scoredAt && performance.now() - b.__scoredAt < 800) return;
    b.__scoredAt = performance.now();
    const s = st(), jour = today(), propre = !(b.rimHit) && !(b.boardHit);
    const serie = (s.dernier && now() - s.dernier < 90000) ? (s.serie || 0) + 1 : 1;
    const parJour = s.jour === jour ? (s.parJour || 0) + 1 : 1;
    const total = (s.total || 0) + 1;
    // Un peu de Nuggets, plafonné à 10 paniers par jour pour ne pas casser l'économie.
    const gain = parJour <= 10 ? (propre ? 3 : 2) : 0;
    if (gain) window.cannelleEarnNuggets?.(gain, 'un panier de basket');
    save({ total, jour, parJour, serie, record: Math.max(s.record || 0, serie), dernier: now(), propres: (s.propres || 0) + (propre ? 1 : 0) });
    const texte = total === 1 ? 'Premier panier !' : propre ? 'Panier parfait !' : serie >= 3 ? serie + ' paniers d’affilée !' : 'Panier !';
    effets.push({ x: p.cx, y: p.cy - p.zr, t0: performance.now(), texte: texte + (gain ? '  +' + gain : '') });
    try{window.CannelleSouvenirs?.ajouter('premier-panier');}catch(_){}
    { const a = r.life?.actors?.get?.('cannelle'); if (a && !a.visit && Math.hypot(a.x - p.cx, a.y - p.cy) < 320 && Math.random() < .4) setTimeout(() => { try { window.CannelleBulles?.reaction?.('pensee-trophee', 3000); } catch (_) {} }, 700); }
    b.rimHit = 0; b.boardHit = 0;
    const a = r.life?.actors?.get?.('cannelle'); if (a) a.joy = Math.min(100, (a.joy || 0) + 2);
  }

  /* ---------- Dessin : l'avant du cercle et le filet repassent devant la balle ---------- */
  function devant(r, b, D) {
    const list = hoops(r); if (!list.length) return;
    const g = r.ctx, im = r.asset?.(IMG_AVANT);
    for (const p of list) {
      const rb = D * p.k / 2, Zc = b.z + rb - p.zr, q = Math.hypot(b.x - p.cx, (b.y - p.cy) / p.f);
      // la balle est dans le cercle ou dans le filet, et derrière l'avant du cercle
      if (im && q < p.R + rb && Zc < rb * 2.2 && b.z + rb > p.netZ - rb && b.y <= p.cy + rb * p.f * 1.2) {
        g.save(); g.filter = r.itemLighting ? r.itemLighting(r.getScene(), false) : 'none';
        g.drawImage(im, p.left, p.top, p.W, p.H); g.restore();
      }
    }
  }
  // Petits textes « Panier ! » qui montent au-dessus du cercle.
  const R0 = window.CannelleLandRenderer?.prototype;
  if (R0) {
    const eff = R0.drawEffects;
    R0.drawEffects = function (...args) {
      const out = eff.apply(this, args);
      if (!effets.length || !this.canvas?.classList?.contains('ld-map')) return out;
      const g = this.ctx, t = performance.now();
      effets = effets.filter(e => t - e.t0 < 1600);
      for (const e of effets) {
        const u = (t - e.t0) / 1600, k = 1 + .25 * Math.sin(Math.min(1, u * 4) * Math.PI / 2);
        g.save(); g.globalAlpha = Math.min(1, (1 - u) * 1.6); g.textAlign = 'center';
        g.font = `900 ${Math.round(11 * k)}px Nunito, system-ui, sans-serif`; g.lineWidth = 3; g.strokeStyle = 'rgba(70,30,8,.9)'; g.fillStyle = e.gris ? '#fff4e2' : '#ffd24a';
        g.strokeText(e.texte, e.x, e.y - 8 - u * 26); g.fillText(e.texte, e.x, e.y - 8 - u * 26); g.restore();
      }
      return out;
    };
  }

  /* ---------- Viser le panier ----------
     Un geste humain à la souris ne peut pas doser sa force au pour cent près. Quand le lancer part
     vers un panier, on garde l'intention (la direction et la force du geste) mais on la transforme
     en un vrai tir en cloche : plus le geste est juste, plus la balle arrive au centre du cercle ;
     un peu trop fort ou trop faible, elle tape le cercle ou le panneau (et la physique décide) ;
     trop loin du bon geste, on laisse le lancer tel quel. */
  const GRAV = 980;
  function puissanceIdeale(L, z0, rb, zr) {
    // force « naturelle » d'un lancer normal qui ferait retomber la balle à cette distance, à la hauteur du cercle
    for (let sp = 60; sp <= 1150; sp += 2) {
      const u = sp * .9, vz = Math.min(520, 90 + sp * .4), c = z0 + rb - zr, disc = vz * vz + 2 * GRAV * c;
      if (disc < 0) continue;
      const t = (vz + Math.sqrt(disc)) / GRAV;
      if (u * t >= L) return sp;
    }
    return null;
  }
  const uyOf = b => b.dy / b.L;
  let dernier = null;
  function viser(r, b, vx, vy, sp, D) {
    const list = hoops(r); if (!list.length || sp < 60) return null;
    const dir = Math.atan2(vy, vx);
    let best = null;
    for (const p of list) {
      const dx = p.cx - b.x, dy = p.cy - b.y, L = Math.hypot(dx, dy); if (L < 6 || L > 650) continue;
      // On vise ce qu'on voit : le cercle (en hauteur) ou le pied du panier, tout ce qui est entre les deux compte.
      const wrap = v => { while (v > Math.PI) v -= 2 * Math.PI; while (v < -Math.PI) v += 2 * Math.PI; return v; };
      const a1 = wrap(Math.atan2(dy, dx) - dir), a2 = wrap(Math.atan2(dy - p.zr, dx) - dir);
      let da = (a1 <= 0 && a2 >= 0) || (a1 >= 0 && a2 <= 0) ? 0 : Math.abs(a1) < Math.abs(a2) ? a1 : a2;
      if (Math.abs(a1 - a2) > Math.PI) da = Math.abs(a1) < Math.abs(a2) ? a1 : a2;
      if (Math.abs(da) > (L < 110 ? .4 : .3)) continue; // il faut vraiment lancer vers le panier (~17°, un peu plus tout près)
      if (!best || Math.abs(da) < Math.abs(best.da)) best = { p, L, da, dx, dy };
    }
    if (!best) return null;
    const { p, L, da } = best, rb = D * p.k / 2, z0 = b.z || 0, R = p.R;
    const u = sp * .9, vz0 = Math.min(520, 90 + sp * .4), reach = u * (vz0 + Math.sqrt(vz0 * vz0 + 2 * GRAV * Math.max(0, z0))) / GRAV;
    const ratio = reach / Math.max(L, 30);
    if (ratio < .3) return null; // vraiment trop mou : la balle retombe juste devant, comme un lancer normal
    // ---- Chances de marquer : la distance d'abord, puis la visée et la force du geste ----
    const lerp = (x, pts) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * Math.max(0, (x - x0) / (x1 - x0)); } return pts.at(-1)[1]; };
    const base = lerp(L, [[0, .72], [70, .68], [160, .45], [280, .26], [420, .1], [650, .03]]);
    const aim = lerp(Math.abs(da), [[0, 1], [.06, 1], [.18, .7], [.3, .35], [.4, .25]]);
    const force = ratio < .5 ? .15 : ratio < .8 ? .5 : ratio <= 4.5 ? 1 : ratio <= 8 ? .65 : .45;
    const serie = st().serie && st().dernier && now() - st().dernier < 90000 ? st().serie : 0;
    const chance = Math.min(.8, base * aim * force * (serie >= 3 ? .8 : 1));
    const reussi = Math.random() < chance;
    dernier = { L: Math.round(L), chance: +chance.toFixed(2), reussi };
    // Raté de loin : la balle part simplement comme on l'a lancée (pas de tir guidé).
    if (!reussi && L > 400) return null;
    const ux = best.dx / L, uy = best.dy / L, centre = 4.6 * (Math.abs(uyOf(best)) > .5 ? 1 : .55);
    let along, side;
    if (reussi) { along = centre + (Math.random() - .5) * 1.6; side = (Math.random() - .5) * 1.2; }
    else {
      // Un raté qui a l'air d'un vrai tir : la balle va où le geste l'envoyait, et frôle souvent le cercle.
      const r = Math.random(), sens = Math.sign(da) || (Math.random() < .5 ? -1 : 1);
      if (ratio < .8 || (r < .3 && ratio < 1.5)) along = centre - R * (ratio < .55 ? 1.7 + Math.random() * 1.2 : 1.05 + Math.random() * .35), side = (Math.random() - .5) * R * .6; // court : avant du cercle… ou rien
      else if (ratio > 4.5 || r < .55) along = centre + R * (1.05 + Math.random() * .4), side = (Math.random() - .5) * R * .6;            // long : arrière du cercle, planche
      else along = centre + (Math.random() - .5) * R * .5, side = sens * R * (1.05 + Math.random() * .4);                                 // à côté : il tape le bord
      if (Math.abs(da) > .1) side += sens * R * .4;
    }
    const tx = p.cx + ux * along - uy * side, ty = p.cy + uy * along + ux * side;
    // tir en cloche : sommet bien au-dessus du cercle, redescente presque verticale
    const c0 = z0 + rb, top = p.zr + 26 + L * .16;
    const vz = Math.sqrt(2 * GRAV * Math.max(4, top - c0)), T = vz / GRAV + Math.sqrt(2 * (top - p.zr) / GRAV);
    return { vx: (tx - b.x) / T, vy: (ty - b.y) / T, vz, __tir: performance.now(), __presque: false };
  }

  window.CannellePanier = { get dernier() { return dernier; }, physique, devant, viser, hoops: () => { const r = window.CannelleLand?.getRenderer?.(); return r ? hoops(r) : []; }, stats: st };
})();
