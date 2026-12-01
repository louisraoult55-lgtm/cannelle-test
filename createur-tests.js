/* Mode Créateur : un panneau « Tester la carte » bien rangé, avec tous les tests au même endroit.
   Les anciens boutons de test (éparpillés) sont masqués et déclenchés depuis ici.
   Rien n'est enregistré dans la partie : météo et heure ne sont qu'un aperçu. */
(function () {
  'use strict';
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const dog = () => renderer()?.life?.actors?.get?.('cannelle') || null;
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');

  const css = document.createElement('style');
  css.textContent = `
#cr-panel [data-cb-test],#cr-panel [data-cg-test],#cr-panel [data-pp-test],#cr-panel [data-cwt-replay],#cr-panel [data-cabane-key],#cr-panel [data-ce-entre]{display:none!important}
#cr-panel .ct-box{margin:6px 0 10px;padding:12px;border-radius:16px;background:#fff8ec;border:1px solid #efdcb8}
#cr-panel .ct-box>h4{margin:0 0 8px;font:800 13px Nunito,system-ui;letter-spacing:.04em;color:#8a5a22;text-transform:uppercase;display:flex;align-items:center;gap:6px}
#cr-panel .ct-g{margin:0 0 10px}
#cr-panel .ct-g:last-child{margin-bottom:0}
#cr-panel .ct-g>span{display:block;margin:0 0 5px;font:800 11.5px Nunito,system-ui;color:#7a6a52}
#cr-panel .ct-row{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
#cr-panel .ct-row button{flex:0 0 auto;padding:6px 10px;min-height:30px;border-radius:999px;border:1px solid #e6d3ad;background:#fff;color:#4a3720;font:700 12px Nunito,system-ui;cursor:pointer}
#cr-panel .ct-row button:hover{background:#fbefd6}
#cr-panel .ct-row button.on{background:#d9952c;border-color:#d9952c;color:#fff}
#cr-panel .ct-row select{flex:1;min-width:140px;padding:6px 8px;border-radius:10px;border:1px solid #e6d3ad;background:#fff;font:700 12px Nunito,system-ui;color:#4a3720}
#cr-panel .ct-note{margin:6px 0 0;font:600 11px Nunito,system-ui;color:#8f8068}`;
  document.head.append(css);

  // Déclenche un ancien bouton de test (installé par son propre fichier), sinon une action de secours.
  const fire = (sel, fallback) => () => { const b = document.querySelector('#cr-panel ' + sel); if (b && !b.disabled) b.click(); else fallback?.(); };
  const closeAndMap = fn => () => {
    document.querySelector('#cr-panel #cr-panel-close')?.click();
    if (!onMap()) window.CannelleUI?.navigate?.('accueil');
    setTimeout(fn, 450);
  };
  const preview = { weather: 'auto', hour: null };
  function applyPreview() {
    const r = renderer(); if (!r) return;
    if (preview.hour === null) delete r.previewHour; else r.previewHour = preview.hour;
    if (preview.weather === 'auto') delete r.creatorWeather; else r.creatorWeather = { mode: preview.weather, intensity: .85, storms: true };
    try { r.updateWeather(r.getScene(), 100); } catch (_) {}
  }
  function needs(level) {
    const a = dog(); if (!a) return;
    if (level === 'max') Object.assign(a, { hunger: 0, thirst: 0, energy: 100, joy: 100 });
    else Object.assign(a, { hunger: 85, thirst: 85, energy: 15, joy: 15 });
    try { renderer().life.careStore?.put(a); } catch (_) {}
  }
  function leaveBuilding() { const a = dog(), v = a?.visit; if (v && v.phase === 'inside') { if (window.CannelleSortir) window.CannelleSortir(a); else v.duration = Math.min(v.duration || 0, v.time || 0); } }
  function buildings() {
    try { return window.CannelleEntrees?.buildingsOnMap?.() || []; } catch (_) { return []; }
  }

  function install() {
    const panel = document.getElementById('cr-panel');
    if (!panel || panel.querySelector('.ct-box')) return;
    const anchor = panel.querySelector('[data-ce-entre]') || panel.querySelector('[data-cb-test]') || panel.querySelector('.cr-mini-btn');
    const host = anchor?.parentElement || panel;
    const box = document.createElement('section'); box.className = 'ct-box';
    const list = buildings();
    box.innerHTML = `<h4>🧪 Tester la carte</h4>
      <div class="ct-g"><span>Cannelle</span><div class="ct-row">
        <button data-a="entre">Entre dans…</button><select data-ct-bat>${list.length ? list.map(b => `<option value="${b.id}">${b.name}</option>`).join('') : '<option value="">Ouvre la carte d’abord</option>'}</select></div>
        <div class="ct-row" style="margin-top:5px"><button data-a="sortir">Sortir du bâtiment</button><button data-a="besoins-max">Besoins au max</button><button data-a="besoins-bas">Besoins bas</button><button data-a="nuggets">+500 Nuggets</button></div></div>
      <div class="ct-g"><span>Bulles</span><div class="ct-row"><button data-a="b-pensee">Pensée</button><button data-a="b-sortie">Sortie de bâtiment</button><button data-a="b-reve">Rêve</button></div></div>
      <div class="ct-g"><span>Surprises</span><div class="ct-row"><button data-a="cadeau">🎁 Cadeau</button><button data-a="bon">💝 Cadeau du bon</button><button data-a="note">⭐ Note sur 5</button><button data-a="douche">🚿 Douche</button><button data-a="cent">🔑 Séquence des 100 %</button><button data-a="tuto">🎓 Tutoriel</button></div></div>
      <div class="ct-g"><span>Jeux sur la carte</span><div class="ct-row"><button data-a="balle">🎾 Lancer la balle</button><button data-a="pipi">💧 Pause pipi</button><button data-a="bouteille">🍾 Remettre la bouteille</button><button data-a="bouteille-ouvrir">✉️ Ouvrir la bouteille</button><button data-a="bouteille-annonce">📣 Annonce de la bouteille</button><button data-a="dn">📓 Faire apparaître le Death Note</button><button data-a="dn-ouvrir">📓 Ouvrir le Death Note</button><button data-a="carnet">📜 Ce qu’elle a écrit</button><button data-a="panne">⚡ Panne de courant</button><button data-a="panne-reset">🔌 Annuler la panne</button><button data-a="roue">🎡 Tour de grande roue</button><button data-a="trois">🎁 Les trois cadeaux</button><button data-a="dauphins">🐬 Les dauphins</button><button data-a="dauphin-seul">🐬 Un dauphin passe</button><button data-a="poisson">🐟 Poisson échoué</button><button data-a="photo-souvenir">📸 Photo souvenir maintenant</button><button data-a="photos-effacer">🗑 Effacer les photos souvenirs</button></div></div>
      <div class="ct-g"><span>Ciel</span><div class="ct-row"><button data-a="etoile">🌠 Étoile filante</button><button data-a="arc">🌈 Arc-en-ciel</button><button data-a="oiseaux-loin">🐦 Vol d’oiseaux au loin</button><button data-a="oiseaux-proche">🐦 Oiseaux proches</button><button data-a="mouettes">🕊️ Mouettes</button></div></div>
      <div class="ct-g"><span>Météo (aperçu)</span><div class="ct-row" data-grp="weather">${[['auto', 'Réelle'], ['clear', 'Soleil'], ['cloudy', 'Nuages'], ['rain', 'Pluie'], ['storm', 'Orage'], ['snow', 'Neige'], ['fog', 'Brouillard']].map(([v, l]) => `<button data-w="${v}" class="${preview.weather === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <div class="ct-g"><span>Heure (aperçu)</span><div class="ct-row" data-grp="hour">${[['', 'Réelle'], ['8', 'Matin'], ['13', 'Midi'], ['18.5', 'Coucher'], ['23', 'Nuit']].map(([v, l]) => `<button data-h="${v}" class="${String(preview.hour ?? '') === v ? 'on' : ''}">${l}</button>`).join('')}</div>
        <p class="ct-note">Météo et heure ne changent que l’affichage, jusqu’à ce que tu remettes « Réelle ».</p></div>`;
    host.insertBefore(box, host.firstElementChild?.nextSibling || null);
    const sel = box.querySelector('[data-ct-bat]');
    const home = list.find(b => /maison/i.test(b.name)); if (home) sel.value = home.id;
    const A = {
      entre: closeAndMap(() => { const id = sel.value; if (id) window.CannelleEntrees?.goInside?.(id); }),
      sortir: closeAndMap(leaveBuilding),
      'besoins-max': () => needs('max'),
      'besoins-bas': () => needs('bas'),
      nuggets: () => window.cannelleEarnNuggets?.(500, 'Test créateur'),
      'bouteille-annonce': closeAndMap(() => window.CannelleJeuxCarte?.annonceBouteille?.()),
      panne: closeAndMap(() => window.CannellePanne?.lancer?.()),
      'panne-reset': () => window.CannellePanne?.reset?.(),
      roue: closeAndMap(() => { window.CannelleEvenements?.reset?.(); window.CannelleEvenements?.roue?.(); }),
      trois: closeAndMap(() => { window.CannelleEvenements?.reset?.(); window.CannelleEvenements?.cadeaux?.(); }),
      dauphins: closeAndMap(() => { window.CannelleDauphins?.lancer?.(); }),
      'dauphin-seul': closeAndMap(() => { window.CannelleDauphins?.passage?.(); }),
      poisson: closeAndMap(() => { window.CannellePoisson?.lancer?.(); }),
      // prend tout de suite une photo de Cannelle (souvenir « réveil ») et ouvre Mon espace pour la voir
      'photo-souvenir': closeAndMap(() => { setTimeout(() => { try { window.CannelleSouvenirs?.ajouter?.('reveil'); window.CannelleSouvenirPhotos?._tout_de_suite?.('reveil'); window.cannelleOpenWorldSpace?.(); } catch (_) {} }, 700); }),
      'photos-effacer': () => { try { window.CannelleSouvenirPhotos?.oublier?.(); localStorage.removeItem('cannelleSouvenirsV1'); } catch (_) {} },
      carnet: () => {
        const list = (window.cannelleNotesLouis?.() || []).slice().reverse(), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        const d = document.createElement('dialog'); d.className = 'ct-carnet';
        d.innerHTML = `<h3>Ce qu’elle a écrit</h3><p class="ct-c-sub">Bouteilles à la mer et noms du Death Note (aussi envoyés sur ton mail).</p>
          <div class="ct-c-list">${list.length ? list.map(n => `<div class="ct-c-it"><b>${esc(n.kind)}</b><small>${esc(new Date(n.at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }))}</small><p>${esc(n.text)}</p></div>`).join('') : '<p class="ct-c-empty">Rien pour l’instant.</p>'}</div>
          <button type="button">Fermer</button>`;
        if (!document.getElementById('ct-carnet-style')) { const st = document.createElement('style'); st.id = 'ct-carnet-style'; st.textContent = `.ct-carnet{position:fixed;inset:0;margin:auto;height:fit-content;z-index:100000;border:0;border-radius:18px;padding:22px 24px;width:min(520px,92vw);max-height:80vh;font-family:inherit;color:#3b2a1d;background:#fffaf1;box-shadow:0 20px 60px rgba(0,0,0,.35)}.ct-carnet::backdrop{background:rgba(20,12,6,.55)}.ct-carnet h3{margin:0 0 4px;font-size:1.25rem}.ct-c-sub{margin:0 0 14px;color:#7a6250;font-size:.88rem}.ct-c-list{max-height:52vh;overflow:auto;display:grid;gap:10px;margin-bottom:14px}.ct-c-it{background:#fff;border:1px solid #ecdcc3;border-radius:12px;padding:10px 12px}.ct-c-it b{font-size:.9rem}.ct-c-it small{margin-left:8px;color:#9a8270}.ct-c-it p{margin:6px 0 0;white-space:pre-wrap;word-break:break-word}.ct-c-empty{color:#9a8270}.ct-carnet>button{background:#3b2a1d;color:#fff;border:0;border-radius:999px;padding:9px 18px;font-weight:700;cursor:pointer}`; document.head.append(st); }
        document.body.append(d); d.querySelector('button').onclick = () => d.close(); d.addEventListener('close', () => d.remove()); d.showModal();
      },
      'b-pensee': fire('[data-cb-test="pensee"]'),
      'b-sortie': fire('[data-cb-test="sortie"]'),
      'b-reve': fire('[data-cb-test="reve"]'),
      // S'il est dans un bâtiment, il sort d'abord avec le cadeau.
      cadeau: () => { leaveBuilding(); fire('[data-cg-test]')(); },
      bon: closeAndMap(() => { leaveBuilding(); window.CannelleCadeaux?.testBon?.(); }),
      note: closeAndMap(() => window.CannellePetitsPlaisirs?.note?.()),
      douche: closeAndMap(() => window.CannellePetitsPlaisirs?.douche?.()),
      cent: fire('[data-cabane-key]'),
      tuto: closeAndMap(() => window.CannelleTutoriel?.start?.()),
      'oiseaux-loin': closeAndMap(() => { window.CannelleOiseaux?.lancer?.('loin', true); }),
      'oiseaux-proche': closeAndMap(() => { window.CannelleOiseaux?.lancer?.('proche', true); }),
      mouettes: closeAndMap(() => { window.CannelleOiseaux?.lancer?.('mer', true); }),
      etoile: closeAndMap(() => { preview.hour = preview.hour ?? 23; applyPreview(); setTimeout(() => window.CannellePetitsPlaisirs?.etoile?.(), 900); }),
      arc: closeAndMap(() => window.CannellePetitsPlaisirs?.arcEnCiel?.(30)),
      balle: closeAndMap(() => { leaveBuilding(); setTimeout(() => window.CannelleJeuxCarte?.balle?.(), 1200); }),
      pipi: closeAndMap(() => { leaveBuilding(); setTimeout(() => window.CannelleJeuxCarte?.pipi?.(), 1500); }),
      dn: closeAndMap(() => window.CannelleDeathNote?.apparaitre?.()),
      'dn-ouvrir': closeAndMap(() => window.CannelleDeathNote?.ouvrir?.()),
      bouteille: closeAndMap(() => window.CannelleJeuxCarte?.bouteille?.()),
      'bouteille-ouvrir': closeAndMap(() => { window.CannelleJeuxCarte?.bouteille?.(); window.CannelleJeuxCarte?.ouvrirBouteille?.(); })
    };
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a && A[b.dataset.a]) { A[b.dataset.a](); if (['besoins-max', 'besoins-bas', 'nuggets'].includes(b.dataset.a)) { const t = b.textContent; b.textContent = '✓ Fait'; setTimeout(() => { b.textContent = t; }, 1400); } return; }
      if (b.dataset.w !== undefined) { preview.weather = b.dataset.w; applyPreview(); box.querySelectorAll('[data-w]').forEach(x => x.classList.toggle('on', x === b)); return; }
      if (b.dataset.h !== undefined) { preview.hour = b.dataset.h === '' ? null : Number(b.dataset.h); applyPreview(); box.querySelectorAll('[data-h]').forEach(x => x.classList.toggle('on', x === b)); }
    });
  }
  // Les autres fichiers installent leurs boutons ~50-80 ms après l'ouverture : on passe juste après.
  document.addEventListener('click', e => { if (e.target.closest?.('#cr-fab')) setTimeout(install, 160); });
})();
