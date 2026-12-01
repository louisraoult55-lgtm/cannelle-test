/* Grands jeux à débloquer avec des Nuggets (une seule fois, ensuite c'est gratuit pour toujours).
   Pour changer un prix : modifier PRIX ci-dessous. La Course de Cannelle est déjà prévue :
   dès que sa tuile existera dans la Salle de jeux (data-game="course-cannelle"), elle sera verrouillée. */
(function () {
  'use strict';
  const PRIX = {
    'coup-de-coeur-clairval': { prix: 1000, nom: 'Amour Sucré 2' },
    'royaume-enigmes': { prix: 500, nom: 'Le Royaume des Énigmes' },
    'course-cannelle': { prix: 500, nom: 'La Course de Cannelle' }
  };
  const KEY = 'cannelleJeuxDebloques';
  const NUGGET = 'images/currency/nugget-gold.webp';

  function owned() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; }
  }
  const isOpen = game => !PRIX[game] || owned().includes(game);
  function unlock(game) {
    const list = owned(); if (!list.includes(game)) list.push(game);
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (_) { return false; }
  }
  const balance = () => { try { return window.cannelleGetNuggets?.() ?? 0; } catch (_) { return 0; } };
  const fmt = n => n.toLocaleString('fr-FR');

  const css = document.createElement('style');
  css.textContent = `
/* Pendant un grand jeu (ouvert dans son cadre), rien du site ne doit passer par-dessus : ni la carte « Mets ta partie
   à l'abri », ni le bouton du quiz du jour, ni les boutons du mode créateur. Ils reviennent dès qu'on quitte le jeu. */
body:has(#game-card .game-panel.active iframe) #cw-fs-card,
body:has(#game-card .game-panel.active iframe) #mgz-daily-btn,
body:has(#game-card .game-panel.active iframe) #cr-fab,
body:has(#game-card .game-panel.active iframe) #cr-daily-fab { display: none !important; }

.jp-fs{position:absolute;inset:0;z-index:5;pointer-events:none;font-family:Nunito,system-ui,sans-serif}
.jp-fs-bord{position:absolute;left:0;right:0;top:0;height:8px;pointer-events:auto}
.jp-fs-btn{position:absolute;top:10px;left:50%;transform:translate(-50%,-70px);pointer-events:auto;border:1px solid rgba(255,231,176,.5);border-radius:999px;padding:9px 18px;background:rgba(26,18,12,.9);color:#ffe7b0;font:800 .9rem Nunito,system-ui,sans-serif;cursor:pointer;transition:transform .22s ease;box-shadow:0 8px 22px rgba(0,0,0,.4)}
.jp-fs.vu .jp-fs-btn{transform:translate(-50%,0)}
.jp-fs-mot{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:8px 16px;border-radius:999px;background:rgba(26,18,12,.82);color:#ffe7b0;font:700 .85rem Nunito,system-ui,sans-serif;white-space:nowrap;opacity:1;transition:opacity .8s}
.jp-fs-mot.fini{opacity:0}
.jp-lock{position:absolute;top:16px;right:16px;z-index:3;display:inline-flex;align-items:center;gap:6px;padding:7px 12px 7px 9px;border-radius:999px;background:#2b1d14;color:#ffe7b8;font:800 .92rem/1 Nunito,system-ui,sans-serif;box-shadow:0 6px 16px rgba(43,29,20,.3)}
.jp-lock img{width:20px;height:20px;object-fit:contain}
.jp-lock svg{width:14px;height:14px}
.game-switch-btn.jp-locked .game-switch-icon img{filter:saturate(.55) brightness(.9)}
.jp-dialog{position:fixed;inset:0;margin:auto;height:fit-content;max-height:calc(100vh - 32px);overflow:auto;border:0;padding:0;border-radius:24px;background:#fffaf2;color:#3a2a1e;width:min(420px,calc(100vw - 32px));box-shadow:0 30px 80px rgba(30,18,8,.45);font-family:Nunito,system-ui,sans-serif}
.jp-dialog::backdrop{background:rgba(22,13,8,.55)}
.jp-box{padding:26px 26px 22px;text-align:center}
.jp-box .jp-ico{width:min(220px,80%);height:118px;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,.2))}
.jp-box h3{font:700 1.35rem/1.25 'Playfair Display',Georgia,serif;margin:16px 0 6px}
.jp-box p{margin:0 0 6px;color:#7a5c44;line-height:1.45}
.jp-price{display:inline-flex;align-items:center;gap:8px;margin:10px 0 4px;padding:9px 16px;border-radius:999px;background:#f6e6c8;font:900 1.2rem/1 Nunito,system-ui,sans-serif;color:#5a3a1e}
.jp-price img{width:26px;height:26px}
.jp-row{display:flex;gap:10px;justify-content:center;margin-top:18px;flex-wrap:wrap}
.jp-row button{border:0;border-radius:999px;padding:12px 22px;font:800 1rem/1 Nunito,system-ui,sans-serif;cursor:pointer}
.jp-yes{background:linear-gradient(180deg,#f2b04a,#d98a2b);color:#fff;box-shadow:0 8px 18px rgba(217,138,43,.35)}
.jp-yes:disabled{background:#d9c8b3;box-shadow:none;cursor:not-allowed}
.jp-no{background:#efe3d2;color:#5a3a1e}
.jp-missing{color:#b0472e!important;font-weight:700}
`;
  document.head.append(css);

  const lockSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  function decorate() {
    for (const [game, info] of Object.entries(PRIX)) {
      const tile = document.querySelector(`.game-switch-btn[data-game="${game}"]`); if (!tile) continue;
      const locked = !isOpen(game) && !tile.dataset.bientot; // un jeu annoncé « Bientôt » ne se vend pas encore
      tile.classList.toggle('jp-locked', locked);
      let badge = tile.querySelector('.jp-lock');
      if (locked && !badge) {
        badge = document.createElement('span'); badge.className = 'jp-lock';
        badge.innerHTML = `${lockSvg}<img src="${NUGGET}" alt="">${fmt(info.prix)}`;
        tile.append(badge);
        tile.setAttribute('aria-label', `${info.nom} : à débloquer pour ${fmt(info.prix)} Nuggets`);
      } else if (!locked && badge) { badge.remove(); tile.removeAttribute('aria-label'); }
    }
  }

  let dialog = null;
  function ask(game, tile) {
    const info = PRIX[game], have = balance(), missing = Math.max(0, info.prix - have);
    const icon = tile?.querySelector('.game-switch-icon img')?.getAttribute('src') || '';
    dialog?.remove();
    dialog = document.createElement('dialog'); dialog.className = 'jp-dialog';
    dialog.innerHTML = `<div class="jp-box">
      ${icon ? `<img class="jp-ico" src="${icon}" alt="">` : ''}
      <h3>${info.nom}</h3>
      <p>Un grand jeu à débloquer une seule fois : ensuite, il est à toi pour toujours.</p>
      <div class="jp-price"><img src="${NUGGET}" alt="">${fmt(info.prix)} Nuggets</div>
      <p>Tu as <b>${fmt(have)}</b> Nuggets.</p>
      ${missing ? `<p class="jp-missing">Il t'en manque ${fmt(missing)}. Joue aux autres jeux, relève les défis et passe voir Cannelle pour en gagner !</p>` : ''}
      <div class="jp-row"><button type="button" class="jp-no">${missing ? 'Compris' : 'Plus tard'}</button>${missing ? '' : '<button type="button" class="jp-yes">Débloquer</button>'}</div>
    </div>`;
    document.body.append(dialog);
    const close = () => { dialog.close(); dialog.remove(); dialog = null; };
    dialog.querySelector('.jp-no').onclick = close;
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dialog.querySelector('.jp-yes')?.addEventListener('click', e => {
      e.currentTarget.disabled = true;
      if (!window.cannelleSpendNuggets?.(info.prix)) { close(); ask(game, tile); return; }
      if (!unlock(game)) { window.cannelleEarnNuggets?.(info.prix); close(); return; } // sauvegarde impossible : on rend les Nuggets
      close(); decorate();
      tile?.click(); // le jeu s'ouvre directement
    });
    dialog.showModal();
    dialog.querySelector(missing ? '.jp-no' : '.jp-yes').focus();
  }

  // Un clic sur une tuile verrouillée ouvre la fenêtre d'achat au lieu du jeu.
  document.addEventListener('click', e => {
    const tile = e.target.closest?.('.game-switch-btn[data-game]'); if (!tile) return;
    const game = tile.dataset.game; if (isOpen(game) || tile.dataset.bientot) return;
    e.preventDefault(); e.stopImmediatePropagation();
    ask(game, tile);
  }, true);

  // Toute autre façon d'ouvrir le jeu passe aussi par la caisse.
  function guardOpenGame() {
    const original = window.openGame; if (typeof original !== 'function' || original.jpGuard) return;
    const guarded = function (name, ...rest) {
      const tuile = document.querySelector(`.game-switch-btn[data-game="${name}"]`);
      if (tuile?.dataset.bientot) { tuile.click(); return; } // pas encore là : son petit mot, ni achat ni ouverture
      if (!isOpen(name)) { ask(name, tuile); return; }
      return original.call(this, name, ...rest);
    };
    guarded.jpGuard = true;
    window.openGame = guarded;
  }

  function start() { guardOpenGame(); decorate(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
  window.addEventListener('load', start);
  window.addEventListener('cannelle:navigate', decorate);
  window.addEventListener('storage', e => { if (e.key === KEY) decorate(); });

  /* ---------- Échap pendant un grand jeu ----------
     Échap appartient au jeu (pause, fermer un panneau…), jamais au site.
     - En plein écran, le navigateur garde normalement Échap pour lui (il quitte le plein écran) : on lui demande de
       laisser la touche au jeu. Pour sortir du plein écran : le bouton qui apparaît en haut de l'écran, ou Échap
       maintenue deux secondes (règle du navigateur).
     - Hors plein écran, si le clavier n'est plus « dans » le jeu (on a cliqué à côté), on l'y remet. */
  const cadreActif = () => document.querySelector('#game-card .game-panel.active iframe');
  const pleinEcran = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  let sortie = null, sortieTimer = 0;
  function quitterPleinEcran() { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (_) {} }
  function poserSortie(el) {
    oterSortie();
    sortie = document.createElement('div'); sortie.className = 'jp-fs';
    sortie.innerHTML = '<div class="jp-fs-bord"></div><button type="button" class="jp-fs-btn">Quitter le plein écran</button><div class="jp-fs-mot">Échap met le jeu en pause · pour quitter le plein écran, glisse la souris tout en haut</div>';
    el.append(sortie);
    const btn = sortie.querySelector('.jp-fs-btn'), montrer = () => { sortie?.classList.add('vu'); clearTimeout(sortieTimer); sortieTimer = setTimeout(() => sortie?.classList.remove('vu'), 2600); };
    sortie.querySelector('.jp-fs-bord').addEventListener('mouseenter', montrer); btn.addEventListener('mouseenter', montrer);
    btn.addEventListener('click', quitterPleinEcran);
    setTimeout(() => sortie?.querySelector('.jp-fs-mot')?.classList.add('fini'), 5200);
  }
  function oterSortie() { clearTimeout(sortieTimer); sortie?.remove(); sortie = null; }
  function surPleinEcran() {
    const el = pleinEcran(), cadre = el && el.querySelector?.('iframe');
    if (cadre && el.closest?.('#game-card')) {
      try { navigator.keyboard?.lock?.(['Escape'])?.catch?.(() => {}); } catch (_) {}
      poserSortie(el);
      setTimeout(() => { try { cadre.focus(); } catch (_) {} }, 120);
    } else {
      try { navigator.keyboard?.unlock?.(); } catch (_) {}
      oterSortie();
      setTimeout(() => { try { cadreActif()?.focus(); } catch (_) {} }, 120);
    }
  }
  document.addEventListener('fullscreenchange', surPleinEcran);
  document.addEventListener('webkitfullscreenchange', surPleinEcran);
  // Une touche tapée « à côté » du jeu : on rend le clavier au jeu (et Échap ne fait rien d'autre sur le site).
  window.addEventListener('keydown', e => {
    const cadre = cadreActif(); if (!cadre || document.activeElement === cadre) return;
    if (document.querySelector('dialog[open], [data-cannelle-dialog]') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); }
    try { cadre.focus(); } catch (_) {}
  }, true);

  window.CannelleJeuxPayants = { prix: PRIX, isOpen, decorate, reset() { localStorage.removeItem(KEY); decorate(); } };
})();
