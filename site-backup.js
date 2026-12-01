/* Sauvegardes locales de la joueuse. Les projets IndexedDB de l'atelier sont exclus. */
(() => {
  'use strict';
  const FORMAT = 'cannelle-land-progress', VERSION = 1, MAX_BYTES = 12 * 1024 * 1024;
  const protectedKey = /Creator|Draft|Config|Overrides|Preview|TimeOffset|AvatarSchedule|cannelle-regie|cannelle-land-atelier/i;
  // Clés de progression de la joueuse dont le nom ressemble à une clé protégée :
  // sans elles, une restauration remettait toutes les pétitions à un autre niveau.
  const playerKeys = ['cannellePetitionsPctOverrides', 'morpionGamesPlayedCount'];
  // Les grands jeux de l'Arcade tournent dans leur propre cadre et gardent leur partie sous leurs propres noms :
  // Le Royaume des Énigmes (royaume_enigmes_v1), La Course de Cannelle (course_cannelle_v1) et Amour Sucré 2 (clairval-…). Leurs parties font partie de la
  // progression : elles sont exportées, restaurées, recopiées dans le dossier et effacées avec le reste.
  // La Course de Cannelle garde aussi l'île (cannelle-island-v1/v2) et son réglage « Invincible ».
  const gameKey = key => key === 'royaume_enigmes_v1' || key === 'course_cannelle_v1' || /^cannelle-island-v[12]$/.test(key) || key === 'cannelle-invincible' || /^clairval-[a-z0-9-]{1,80}$/.test(key);
  function allowed(key) {
    if (typeof key !== 'string' || key.length > 180) return false;
    if (playerKeys.indexOf(key) !== -1 || gameKey(key)) return true;
    return !protectedKey.test(key) && /^cannelle[A-Za-z0-9:_-]+$/.test(key);
  }
  function snapshot() {
    const values = Object.create(null);
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (allowed(key)) values[key] = localStorage.getItem(key);
    }
    return { format: FORMAT, version: VERSION, savedAt: new Date().toISOString(), values };
  }
  function validate(text) {
    if (typeof text !== 'string' || new Blob([text]).size > MAX_BYTES) throw Error('Le fichier est trop volumineux (12 Mo maximum).');
    let data;
    try { data = JSON.parse(text); } catch (_) { throw Error('Ce fichier ne contient pas une sauvegarde JSON valide.'); }
    if (!data || data.format !== FORMAT || data.version !== VERSION || !data.values || Array.isArray(data.values) || typeof data.values !== 'object')
      throw Error('Format de sauvegarde inconnu ou version non prise en charge.');
    if (Object.keys(data.values).length > 2500) throw Error('Trop de données dans cette sauvegarde.');
    for (const [key, value] of Object.entries(data.values)) {
      if (!allowed(key) || typeof value !== 'string') throw Error('La sauvegarde contient des données non autorisées : import annulé.');
    }
    // The welcome/profile UI uses these fields as strings. Reject malformed accounts before writing anything.
    if (data.values.cannelleAccount) {
      let account;
      try { account = JSON.parse(data.values.cannelleAccount); } catch (_) {}
      if (!account || typeof account.pseudo !== 'string' || typeof account.naissance !== 'string') throw Error('Le profil de cette sauvegarde est invalide.');
    }
    return data;
  }
  function download() {
    const blob = new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'cannelle-sauvegarde-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function restore(data) {
    // Validate again even when called outside the file chooser. Replacing the snapshot removes stale progress.
    const next = validate(JSON.stringify(data)).values, before = snapshot().values;
    const touched = new Set([...Object.keys(before), ...Object.keys(next)]);
    try {
      touched.forEach(key => localStorage.removeItem(key));
      Object.entries(next).forEach(([key, value]) => localStorage.setItem(key, value));
    } catch (error) {
      try {
        touched.forEach(key => localStorage.removeItem(key));
        Object.entries(before).forEach(([key, value]) => localStorage.setItem(key, value));
      } catch (_) { throw Error('Stockage indisponible. Conserve tes fichiers de sauvegarde avant de recharger.'); }
      throw Error('Pas assez de place ou stockage indisponible. Ta progression précédente a été conservée.');
    }
  }
  function resetProgress() {
    Object.keys(snapshot().values).forEach(key => { if (key !== 'cannelleAccount' && key !== 'cannelleComfortV1') localStorage.removeItem(key); });
  }
  function openRestore() {
    const existing = document.getElementById('cl-restore');
    if (existing) { existing.focus(); return; }
    const dialog = document.createElement('dialog');
    dialog.id = 'cl-restore'; dialog.className = 'cl-backup-dialog'; dialog.setAttribute('aria-labelledby', 'cl-restore-title');
    dialog.innerHTML = `<h2 id="cl-restore-title">Retrouver ma progression</h2>
      <p>Choisis un fichier de sauvegarde Cannelle World. Tu pourras vérifier son contenu avant de remplacer la progression de cet appareil.</p>
      <label for="cl-backup-file">Fichier de sauvegarde (.json)</label><input id="cl-backup-file" type="file" accept=".json,application/json">
      <p id="cl-backup-preview" role="status" aria-live="polite"></p>
      <p>Le profil, les Nuggets, les collections et les résultats enregistrés seront restaurés. Une partie en cours non enregistrée ne peut pas être récupérée. Les projets de création restent intacts.</p>
      <div class="cl-backup-actions"><button type="button" id="cl-before-export">Exporter ma progression actuelle</button><button type="button" id="cl-do-restore" disabled>Remplacer ma progression</button><button type="button" id="cl-cancel-restore">Annuler</button></div>`;
    document.body.append(dialog);
    let candidate = null, generation = 0;
    const preview = dialog.querySelector('#cl-backup-preview'), restoreButton = dialog.querySelector('#cl-do-restore');
    function error(message) { preview.className = 'cl-backup-error'; preview.textContent = message; }
    dialog.querySelector('#cl-backup-file').addEventListener('change', async event => {
      const id = ++generation; candidate = null; restoreButton.disabled = true;
      const file = event.target.files[0]; if (!file) return;
      try {
        if (file.size > MAX_BYTES) throw Error('Le fichier est trop volumineux (12 Mo maximum).');
        const data = validate(await file.text()); if (id !== generation || !dialog.isConnected) return;
        candidate = data;
        let name = 'Profil sans nom';
        if (data.values.cannelleAccount) name = JSON.parse(data.values.cannelleAccount).pseudo || name;
        const date = new Date(data.savedAt);
        preview.className = ''; preview.textContent = `${name} · ${Number.isNaN(date.getTime()) ? 'Date inconnue' : date.toLocaleString('fr-FR')} · ${Object.keys(data.values).length} données enregistrées. Prêt à restaurer.`;
        restoreButton.disabled = false;
      } catch (e) { if (id === generation) error(e.message); }
    });
    dialog.querySelector('#cl-before-export').onclick = () => { try { download(); } catch (_) { error('Impossible de lire le stockage de cet appareil.'); } };
    restoreButton.onclick = () => {
      if (!candidate) return;
      try { restore(candidate); restoreButton.disabled = true; location.reload(); }
      catch (e) { error(e.message); }
    };
    dialog.querySelector('#cl-cancel-restore').onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove());
    dialog.showModal();
  }
  function mountSettings(container) {
    const block = document.createElement('section'); block.className = 'cl-settings';
    block.innerHTML = `<h3>Ma sauvegarde</h3><p>Ton profil est enregistré dans ce navigateur, sur cet appareil.</p>
      <p data-folder-line hidden></p><button type="button" data-folder-go hidden>Choisir le dossier Cannelle World</button>
      <button type="button" data-backup-export>Exporter ma progression</button><button type="button" data-backup-import>Restaurer une sauvegarde</button>
      <h3>Mon confort</h3><label><input type="checkbox" data-pref="reducedMotion">Réduire les animations</label>
      <label><input type="checkbox" data-pref="quiet">Notifications discrètes</label><p>Les messages et publications restent accessibles dans leurs rubriques. Les récompenses et événements importants restent proposés, hors des parties.</p>
      <label><input type="checkbox" data-pref="bubbles" data-pref-default="on">Bulles de pensée de Cannelle sur la carte</label>
      <label><input type="checkbox" data-pref="bigText">Texte plus grand</label>
      <label><input type="checkbox" data-pref="muted">Couper le son</label>
      <button type="button" data-replay-tuto>Revoir le tutoriel</button>
      <p role="status" data-backup-status></p>`;
    container.prepend(block);
    block.querySelector('[data-backup-export]').onclick = () => {
      try { download(); block.querySelector('[data-backup-status]').textContent = 'Téléchargement demandé. Conserve ce fichier pour retrouver ta progression.'; }
      catch (_) { block.querySelector('[data-backup-status]').textContent = 'Le stockage est inaccessible. La sauvegarde n’a pas pu être exportée.'; }
    };
    block.querySelector('[data-backup-import]').onclick = openRestore;
    // Revoir le tutoriel : on ferme les fenêtres, retour à la carte, et Cannelle recommence la visite.
    block.querySelector('[data-replay-tuto]').onclick = () => {
      document.querySelectorAll('dialog[open]').forEach(d => { try { d.close(); } catch (_) {} });
      document.getElementById('ps-overlay')?.classList.remove('active');
      window.CannelleUI?.navigate?.('accueil');
      setTimeout(() => window.CannelleTutoriel?.start?.(), 700);
    };
    const fs = window.CannelleFolderSave, line = block.querySelector('[data-folder-line]'), go = block.querySelector('[data-folder-go]');
    if (fs && fs.status().state !== 'unsupported') {
      const paint = () => {
        if (!block.isConnected) return;
        const s = fs.status(); line.hidden = false;
        line.textContent = s.state === 'on'
          ? (window.cannelleNative ? 'Sauvegarde automatique : activée, dans Documents › Cannelle World' : 'Sauvegarde automatique dans le dossier Cannelle World : activée') + (s.lastAt ? ' (dernière copie à ' + s.lastAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ').' : '.')
          : 'Sauvegarde automatique dans le dossier Cannelle World : pas encore activée.';
        go.hidden = s.state === 'on';
        go.textContent = s.state === 'ask' ? 'Reprendre ma sauvegarde' : 'Choisir le dossier Cannelle World';
      };
      paint(); fs.onChange(paint);
      go.onclick = async () => {
        try { await fs.choose(); } catch (e) { block.querySelector('[data-backup-status]').textContent = e.message; }
        paint();
      };
    } else {
      line.hidden = false; line.textContent = 'Ce navigateur ne permet pas la copie automatique dans le dossier : utilise Chrome ou Edge, ou exporte un fichier ci-dessous.';
    }
    block.querySelectorAll('[data-pref]').forEach(input => {
      const v = window.CannelleUI.preferences[input.dataset.pref];
      input.checked = input.dataset.prefDefault === 'on' ? v !== false : !!v;
      input.onchange = () => {
        try { window.CannelleUI.setPreference(input.dataset.pref, input.checked); }
        catch (_) { input.checked = !input.checked; block.querySelector('[data-backup-status]').textContent = 'Impossible d’enregistrer ce réglage.'; }
      };
    });
  }
  window.CannelleBackup = { snapshot, validate, restore, download, openRestore, mountSettings, resetProgress, allowed, gameKey };
})();

/* Alerte de sauvegarde : si le navigateur refuse d'enregistrer (stockage plein,
   navigation privée, stockage bloqué), la joueuse est prévenue une fois au lieu
   de perdre sa progression sans le savoir. Les autres fichiers ne changent pas :
   leurs écritures passent toutes par localStorage.setItem, surveillé ici. */
(() => {
  'use strict';
  let warned = false;
  function show() {
    if (document.getElementById('cw-storage-alert')) return;
    const box = document.createElement('div');
    box.id = 'cw-storage-alert';
    box.setAttribute('role', 'alert');
    box.style.cssText = 'position:fixed;left:20px;bottom:20px;z-index:2147483000;max-width:min(380px,calc(100vw - 40px));display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:16px;background:#2b1a14;color:#fff3df;border:1px solid #e8c06a;box-shadow:0 14px 40px rgba(0,0,0,.45);font:600 14px/1.45 Nunito,system-ui,sans-serif';
    const text = document.createElement('div');
    const title = document.createElement('b');
    title.textContent = 'Ta progression ne s’enregistre plus';
    title.style.cssText = 'display:block;margin-bottom:4px;color:#f7d57a;font-weight:800';
    const body = document.createElement('span');
    body.textContent = 'Ce navigateur refuse d’enregistrer (stockage plein ou bloqué). Exporte une sauvegarde depuis Paramètres pour ne rien perdre.';
    text.append(title, body);
    const close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', 'Fermer l’alerte');
    close.textContent = '×';
    close.style.cssText = 'flex:none;width:28px;height:28px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:inherit;font:700 18px/1 system-ui;cursor:pointer';
    close.addEventListener('click', () => box.remove());
    box.append(text, close);
    document.body.appendChild(box);
  }
  function warn() {
    if (warned) return;
    warned = true;
    if (document.body) show();
    else document.addEventListener('DOMContentLoaded', show, { once: true });
  }
  try {
    const proto = window.Storage && window.Storage.prototype;
    if (proto && !proto.cannelleWatched) {
      const original = proto.setItem;
      proto.setItem = function () {
        try { return original.apply(this, arguments); }
        catch (error) {
          let isLocal = false;
          try { isLocal = this === window.localStorage; } catch (e) { isLocal = true; }
          if (isLocal) warn();
          throw error; // chaque fichier garde son propre comportement en cas d'échec
        }
      };
      Object.defineProperty(proto, 'cannelleWatched', { value: true });
    }
  } catch (e) { /* navigateur trop ancien : pas d'alerte, le site fonctionne comme avant */ }
  // Contrôle au démarrage : stockage totalement indisponible
  try { window.localStorage.setItem('cannelleStorageProbe', '1'); window.localStorage.removeItem('cannelleStorageProbe'); }
  catch (e) { warn(); }
})();

/* Sauvegarde automatique dans le dossier du site (Chrome / Edge).
   La joueuse choisit une seule fois le dossier Cannelle World : ensuite chaque
   progrès est recopié dans « sauvegarde-cannelle.json ». Si le navigateur oublie
   tout (données effacées, autre navigateur), il suffit de rechoisir le dossier
   pour retrouver sa partie. Une copie de la veille est gardée dans
   « sauvegarde-cannelle-precedente.json ». Sans prise en charge du navigateur,
   rien ne change : l'export manuel des Paramètres reste disponible. */
(() => {
  'use strict';
  const FILE = 'sauvegarde-cannelle.json', PREV = 'sauvegarde-cannelle-precedente.json';
  const DB = 'cannelleFolderSave', STORE = 'h', SKIP_KEY = 'cannelleFolderSaveConfig';
  // Dans l'application Windows, la sauvegarde passe par l'application : aucune question.
  const native = window.cannelleNative && window.cannelleNative.isApp ? window.cannelleNative : null;
  const supported = !!native || (typeof window.showDirectoryPicker === 'function' && !!window.indexedDB);
  let dir = null, state = supported ? 'off' : 'unsupported', lastAt = null, timer = null, writing = false, again = false, paused = false;
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => { try { fn(); } catch (_) {} });

  function idb(mode, fn) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open(DB, 1);
      open.onupgradeneeded = () => open.result.createObjectStore(STORE);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction(STORE, mode), req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => { db.close(); resolve(req && req.result); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      };
    });
  }
  const loadHandle = () => idb('readonly', s => s.get('dir')).catch(() => null);
  const storeHandle = h => idb('readwrite', s => s.put(h, 'dir')).catch(() => {});

  async function readFile(handle, name) {
    try { const f = await (await handle.getFileHandle(name)).getFile(); return await f.text(); }
    catch (_) { return null; }
  }
  async function writeFile(handle, name, text) {
    const w = await (await handle.getFileHandle(name, { create: true })).createWritable();
    await w.write(text); await w.close();
  }
  function summary(data) {
    let name = 'Profil sans nom';
    try { if (data.values.cannelleAccount) name = JSON.parse(data.values.cannelleAccount).pseudo || name; } catch (_) {}
    const d = new Date(data.savedAt);
    return { name, date: Number.isNaN(d.getTime()) ? 'date inconnue' : d.toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }), size: JSON.stringify(data.values).length };
  }

  const MARK_KEY = 'cannelleSaveConfigMark'; // (nom « Config » : jamais copié dans la sauvegarde elle-même)
  async function writeNow() {
    if ((!dir && !native) || state !== 'on' || paused) return;
    if (writing) { again = true; return; }
    writing = true;
    try {
      // Repère de la dernière copie (hors sauvegarde) : au lancement, il dit si la mémoire de l'application
      // est plus ancienne que le fichier de Documents (cas d'une coupure brutale : la mémoire n'a pas eu le
      // temps de s'écrire, le fichier si).
      try { localStorage.setItem(MARK_KEY, String(Date.now())); } catch (_) {}
      const text = JSON.stringify(window.CannelleBackup.snapshot());
      if (native) {
        if (!(await native.write(text))) throw Error('écriture refusée');
        lastAt = new Date(); emit(); return;
      }
      // Copie de sécurité : une fois par jour, l'ancienne sauvegarde devient la « précédente ».
      const today = new Date().toDateString();
      let cfg = {}; try { cfg = JSON.parse(localStorage.getItem(SKIP_KEY) || '{}'); } catch (_) {}
      if (cfg.prevDay !== today) {
        const old = await readFile(dir, FILE);
        if (old) await writeFile(dir, PREV, old);
        cfg.prevDay = today; try { localStorage.setItem(SKIP_KEY, JSON.stringify(cfg)); } catch (_) {}
      }
      await writeFile(dir, FILE, text);
      lastAt = new Date(); emit();
    } catch (e) {
      if (native) { emit(); return; } // l'application réessaiera au prochain progrès
      // Autorisation retirée ou dossier déplacé : on redemandera d'un clic.
      state = 'ask'; emit(); showCard();
    } finally {
      writing = false;
      if (again) { again = false; schedule(); }
    }
  }
  function schedule() { if (state !== 'on') return; clearTimeout(timer); timer = setTimeout(writeNow, 1500); }

  // Chaque écriture de progression déclenche une copie dans le dossier (regroupée).
  try {
    const proto = Storage.prototype, set = proto.setItem, rem = proto.removeItem;
    const touch = (store, key) => { try { if (store === window.localStorage && key !== SKIP_KEY && window.CannelleBackup && window.CannelleBackup.allowed(key)) schedule(); } catch (_) {} };
    proto.setItem = function (k) { const r = set.apply(this, arguments); touch(this, k); return r; };
    proto.removeItem = function (k) { const r = rem.apply(this, arguments); touch(this, k); return r; };
  } catch (_) {}
  // Les grands jeux écrivent depuis leur cadre : leurs écritures ne passent pas par cette page (et le navigateur
  // ne les signale pas quand le site est ouvert depuis un dossier). On regarde donc régulièrement si leur partie
  // a changé, et tout de suite quand un jeu se ferme.
  try {
    let trace = null;
    const empreinte = () => {
      let t = '';
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i); if (!window.CannelleBackup || !window.CannelleBackup.gameKey(k)) continue;
        const v = localStorage.getItem(k) || ''; let h = 0; const pas = Math.max(1, Math.floor(v.length / 400));
        for (let j = 0; j < v.length; j += pas) h = (h * 31 + v.charCodeAt(j)) | 0;
        t += k + ':' + v.length + ':' + h + ';';
      }
      return t;
    };
    let vus = 0;
    const regarder = () => { try { const e = empreinte(); if (trace !== null && e !== trace) { vus++; schedule(); } trace = e; } catch (_) {} };
    setInterval(regarder, 8000);
    new MutationObserver(list => { for (const m of list) for (const n of m.removedNodes) if (n.tagName === 'IFRAME') { setTimeout(regarder, 400); return; } }).observe(document.documentElement, { childList: true, subtree: true });
    window.CannelleJeuxSauvegarde = { regarder, changements: () => vus };
  } catch (_) {}

  // Rattache le dossier : propose la sauvegarde trouvée si la partie de ce navigateur est différente.
  async function attach(handle) {
    if (!(await readFile(handle, 'index.html'))) throw Error('Ce dossier n’est pas celui de Cannelle World. Choisis le dossier qui contient le site (avec index.html).');
    dir = handle; await storeHandle(handle);
    const text = await readFile(handle, FILE);
    if (text) {
      let data = null; try { data = window.CannelleBackup.validate(text); } catch (_) {}
      if (data) {
        const local = window.CannelleBackup.snapshot();
        const same = JSON.stringify(local.values) === JSON.stringify(data.values);
        if (!same) {
          const hasLocal = !!local.values.cannelleAccount;
          if (!hasLocal) { paused = true; window.CannelleBackup.restore(data); location.reload(); return 'reload'; }
          const choice = await askWhich(summary(data), summary(local));
          if (choice === 'file') { paused = true; window.CannelleBackup.restore(data); location.reload(); return 'reload'; }
        }
      }
    }
    state = 'on'; emit(); writeNow(); return 'on';
  }
  async function choose() {
    let handle;
    try { handle = await window.showDirectoryPicker({ id: 'cannelle-world', mode: 'readwrite', startIn: 'desktop' }); }
    catch (e) { if (e && e.name === 'AbortError') return 'cancel'; throw Error('Ce dossier ne peut pas être utilisé. Choisis le dossier Cannelle World.'); }
    const perm = await handle.requestPermission({ mode: 'readwrite' });
    if (perm !== 'granted') throw Error('Il faut autoriser l’enregistrement pour activer la sauvegarde.');
    return attach(handle);
  }
  async function resume() {
    const handle = dir || await loadHandle();
    if (!handle || typeof handle.requestPermission !== 'function') return choose();
    let perm = 'denied';
    try { perm = await handle.requestPermission({ mode: 'readwrite' }); } catch (_) { return choose(); }
    if (perm !== 'granted') return 'cancel';
    try { return await attach(handle); }
    catch (_) { dir = null; return choose(); } // dossier déplacé ou renommé
  }

  function askWhich(file, local) {
    return new Promise(resolve => {
      const d = document.createElement('dialog');
      d.className = 'cl-backup-dialog'; d.setAttribute('aria-labelledby', 'cw-fs-which');
      const fileMore = file.size > local.size, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      d.innerHTML = `<h2 id="cw-fs-which">Une sauvegarde a été trouvée</h2>
        <p>Le dossier contient une partie différente de celle de ce navigateur. Laquelle veux-tu garder ?</p>
        <p><b>Sauvegarde du dossier</b> : ${esc(file.name)}, enregistrée le ${esc(file.date)}${fileMore ? ' · <b>la plus avancée</b>' : ''}</p>
        <p><b>Partie de ce navigateur</b> : ${esc(local.name)}${!fileMore ? ' · <b>la plus avancée</b>' : ''}</p>
        <div class="cl-backup-actions"><button type="button" data-f>Reprendre la sauvegarde du dossier</button><button type="button" data-l>Garder la partie de ce navigateur</button></div>`;
      document.body.append(d);
      const done = v => { d.close(); d.remove(); resolve(v); };
      d.querySelector('[data-f]').onclick = () => done('file');
      d.querySelector('[data-l]').onclick = () => done('local');
      d.addEventListener('cancel', e => e.preventDefault());
      d.showModal();
    });
  }

  // Petite carte en bas à gauche, affichée seulement quand aucune fenêtre n'est ouverte.
  let cardTimer = null;
  function busy() {
    if (window.cannelleTutorialRunning) return true; // jamais pendant le tutoriel
    if (document.querySelector('dialog[open]')) return true;
    return [...document.querySelectorAll('[aria-modal="true"]')].some(el => {
      if (!el.getClientRects().length) return false;
      const cs = getComputedStyle(el);
      return cs.visibility !== 'hidden' && cs.pointerEvents !== 'none' && parseFloat(cs.opacity) > 0.05;
    });
  }
  function hasAccount() { try { return !!localStorage.getItem('cannelleAccount'); } catch (_) { return false; } }
  function hideCard() { const c = document.getElementById('cw-fs-card'); if (c) c.remove(); clearInterval(cardTimer); cardTimer = null; }
  function showCard() {
    if (state === 'on' || state === 'unsupported') return hideCard();
    clearInterval(cardTimer);
    cardTimer = setInterval(() => {
      if (state === 'on') return hideCard();
      const c = document.getElementById('cw-fs-card');
      if (!hasAccount() || busy()) { if (c) c.style.display = 'none'; return; }
      if (c) { c.style.display = 'flex'; return; }
      render();
    }, 1500);
  }
  function render() {
    const ask = state === 'ask';
    const box = document.createElement('div');
    box.id = 'cw-fs-card'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Sauvegarde de ta partie');
    box.style.cssText = 'position:fixed;left:20px;bottom:20px;z-index:2147482000;width:min(360px,calc(100vw - 40px));display:flex;flex-direction:column;gap:8px;padding:16px 18px;border-radius:18px;background:#2b1a14;color:#fff3df;border:1px solid #e8c06a;box-shadow:0 14px 40px rgba(0,0,0,.45);font:600 14px/1.45 Nunito,system-ui,sans-serif';
    box.innerHTML = `<b style="color:#f7d57a;font-weight:800;font-size:15px">${ask ? 'On reprend ta sauvegarde ?' : 'Mets ta partie à l’abri'}</b>
      <span>${ask ? 'Clique ici pour que ta progression continue de s’enregistrer dans le dossier Cannelle World.' : 'Choisis une fois le dossier <b>Cannelle World</b> : ta progression y sera recopiée automatiquement, pour ne jamais la perdre.'}</span>
      <span data-err style="color:#ffb4a2;display:none"></span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:2px">
        <button type="button" data-go style="border:0;border-radius:999px;padding:9px 16px;background:linear-gradient(135deg,#f7d57a,#e8a34a);color:#2b1a14;font:800 14px Nunito,system-ui,sans-serif;cursor:pointer">${ask ? 'Reprendre ma sauvegarde' : 'Choisir le dossier'}</button>
        <button type="button" data-later style="border:0;border-radius:999px;padding:9px 14px;background:rgba(255,255,255,.1);color:inherit;font:700 13px Nunito,system-ui,sans-serif;cursor:pointer">Plus tard</button>
      </div>`;
    document.body.append(box);
    const err = box.querySelector('[data-err]');
    box.querySelector('[data-go]').onclick = async () => {
      err.style.display = 'none';
      try { const r = await (ask ? resume() : choose()); if (r === 'on') { hideCard(); toast('Sauvegarde activée : ta partie est recopiée dans le dossier Cannelle World.'); } }
      catch (e) { err.textContent = e.message; err.style.display = 'block'; }
    };
    box.querySelector('[data-later]').onclick = () => { hideCard(); setTimeout(showCard, 20 * 60 * 1000); };
  }
  function toast(msg) {
    const t = document.createElement('div');
    t.setAttribute('role', 'status'); t.textContent = msg;
    t.style.cssText = 'position:fixed;left:20px;bottom:20px;z-index:2147482000;max-width:min(360px,calc(100vw - 40px));padding:12px 16px;border-radius:14px;background:#2b1a14;color:#fff3df;border:1px solid #e8c06a;font:700 14px/1.4 Nunito,system-ui,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.45)';
    document.body.append(t); setTimeout(() => t.remove(), 5000);
  }

  async function startNative() {
    // Si l'application a perdu la progression (réinstallation, données effacées),
    // la partie est reprise depuis Documents\Cannelle World sans rien demander.
    let text = null; try { text = await native.read(); } catch (_) {}
    if (text) {
      let data = null; try { data = window.CannelleBackup.validate(text); } catch (_) {}
      const local = window.CannelleBackup.snapshot();
      if (data && !local.values.cannelleAccount && data.values.cannelleAccount) {
        paused = true; window.CannelleBackup.restore(data); location.reload(); return;
      }
      // Coupure brutale (plantage, PC éteint d'un coup) : le fichier de Documents est plus récent que la
      // mémoire de l'application. On reprend le fichier, sans rien demander.
      if (data && data.values.cannelleAccount && local.values.cannelleAccount) {
        let mark = 0; try { mark = Number(localStorage.getItem(MARK_KEY)) || 0; } catch (_) {}
        const fileAt = Date.parse(data.savedAt) || 0;
        if (fileAt > mark + 5000 && JSON.stringify(local.values) !== JSON.stringify(data.values)) {
          paused = true; window.CannelleBackup.restore(data);
          try { localStorage.setItem(MARK_KEY, String(fileAt)); } catch (_) {}
          location.reload(); return;
        }
      }
    }
    state = 'on'; emit(); writeNow();
  }
  async function start() {
    if (native) return startNative();
    if (!supported) return;
    const handle = await loadHandle();
    if (handle && typeof handle.queryPermission === 'function') {
      dir = handle;
      let perm = 'prompt'; try { perm = await handle.queryPermission({ mode: 'readwrite' }); } catch (_) {}
      if (perm === 'granted') { try { if (await attach(handle) === 'on') return; } catch (_) {} }
      state = 'ask';
    }
    showCard();
  }
  if (native) start(); // tout de suite : une reprise éventuelle passe avant l'accueil
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 1200), { once: true });
  else setTimeout(start, 1200);

  window.CannelleFolderSave = {
    status: () => ({ state, lastAt }),
    choose: () => (state === 'ask' ? resume() : choose()),
    onChange: fn => { listeners.add(fn); return () => listeners.delete(fn); },
    saveNow: writeNow,
  };
})();
