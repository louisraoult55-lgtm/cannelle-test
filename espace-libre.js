/* Espace libre pour les objets des événements (Death Note, bouteille, cadeaux, trois cadeaux…).
   Kira peut poser ses décorations et ses bâtiments n'importe où : avant de poser un objet
   d'événement, on vérifie donc la carte TELLE QU'ELLE EST à ce moment-là.
   - libre() : l'endroit est sur un passage libre (ni eau, ni bâtiment, ni déco au sol)
     ET aucune image de bâtiment ou de déco ne passe par-dessus l'objet.
   - chercher() : essaie les places prévues, puis des cercles de plus en plus grands autour.
   - occuper()/liberer() : tant qu'un objet d'événement est sur la carte, on ne peut pas
     poser une déco ou un bâtiment dessus (message clair au lieu d'un objet caché).
   Fichier autonome. */
(function () {
  'use strict';
  const C = window.CannelleLandCore, L = window.CannelleLife;
  if (!C || !L) return;
  const occupes = new Map(); // id -> {x,y,w,h}

  // Rectangle de l'image d'un bâtiment ou d'une déco (un peu resserré : les bords des images sont transparents).
  function spriteRect(scene, i) {
    const cat = scene.catalog?.find(c => c.id === i.type), deco = cat?.category === 'decoration';
    const k = deco ? (C.depthScale(scene, i.y) || 1) : 1, w = (i.width || 0) * k, h = (i.height || 0) * k;
    return { x0: i.x - w * .44, x1: i.x + w * .44, y0: i.y - h * .94, y1: i.y - h * .02 };
  }
  const box = (x, y, w, h) => ({ x0: x - w / 2, x1: x + w / 2, y0: y - h, y1: y });
  const hits = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

  function libre(R, x, y, w, h, ignore) {
    const s = R?.getScene?.(); if (!s) return false;
    if (x - w / 2 < 4 || x + w / 2 > s.width - 4 || y - h < 4 || y > s.height - 4) return false;
    for (const p of [[x, y], [x - w * .4, y], [x + w * .4, y], [x, y - 4]]) if (!L.freeClear(s, p, p)) return false;
    const b = box(x, y, w, h);
    if ((s.items || []).some(i => i.width && i.height && hits(b, spriteRect(s, i)))) return false;
    for (const [id, o] of occupes) if (id !== ignore && hits(b, box(o.x, o.y, o.w, o.h))) return false;
    return true;
  }
  function chercher(R, x, y, w, h, essais, ignore) {
    for (const [dx, dy] of essais || [[0, 0]]) if (libre(R, x + dx, y + dy, w, h, ignore)) return { x: x + dx, y: y + dy };
    for (let r = 12; r <= 180; r += 12) for (let k = 0; k < 16; k++) {
      const t = k / 16 * Math.PI * 2, px = x + Math.cos(t) * r, py = y + Math.sin(t) * r * .7;
      if (libre(R, px, py, w, h, ignore)) return { x: px, y: py };
    }
    return null;
  }
  const occuper = (id, x, y, w, h) => occupes.set(id, { x, y, w, h });
  const liberer = id => occupes.delete(id);

  // On ne pose rien par-dessus un objet d'événement encore sur la carte.
  const MSG = 'Un objet de Cannelle est posé ici : choisis un autre endroit.';
  function gene(scene, item) {
    if (!occupes.size || !item) return '';
    const fp = C.footprint(item, scene), r = spriteRect(scene, item);
    for (const o of occupes.values()) {
      const b = box(o.x, o.y, o.w, o.h);
      if (hits(b, r) || fp.some(([px, py]) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 + 6)) return MSG;
    }
    return '';
  }
  const canPlace = C.canPlace;
  C.canPlace = function (scene, item, ...rest) {
    const err = canPlace.call(this, scene, item, ...rest);
    return err || gene(scene, item);
  };
  function brancherDecos() {
    const T = window.CannelleTownUI?.town; if (!T?.decorationError || T.__espaceLibre) return !!T?.__espaceLibre;
    const de = T.decorationError; T.__espaceLibre = true;
    T.decorationError = function (scene, item, ...rest) { return de.call(this, scene, item, ...rest) || gene(scene, item); };
    return true;
  }
  if (!brancherDecos()) { const t = setInterval(() => { if (brancherDecos()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 30000); }

  window.CannelleEspace = { libre, chercher, occuper, liberer, occupes: () => [...occupes.entries()] };
})();
