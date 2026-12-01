/* Navigation, chargement à la demande, confort et annonces de Cannelle World. */
/* Curseur du site : un seul modèle (Métal), dont la couleur se choisit dans le
   musée. SVG intégré, sauvegarde locale et pointeur natif. Les autres modèles
   à collectionner ont été retirés : un ancien modèle équipé revient au Métal. */
(() => {
  'use strict';
  if (window.CannelleCursors) return;
  const KEY = 'cannelleCursorCollectionV1', BASE = 'origin', DEFAULT_COLOR = '#aab8c6';
  const catalogue = [
    { key: BASE, name: 'Métal', color: DEFAULT_COLOR, base: true, desc: 'Le modèle d’origine, dans ta couleur.' }
  ].map(skin => Object.freeze({ ...skin, rarity: 'commune' }));
  const validColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  const skinFor = key => catalogue.find(skin => skin.key === key);
  function normalize(value) {
    value = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const owned = Array.isArray(value.owned) ? [...new Set(value.owned.filter(key => key !== BASE && skinFor(key)))] : [];
    return { owned, equipped: value.equipped === BASE || owned.includes(value.equipped) ? value.equipped : BASE,
      color: validColor(value.color) ? value.color.toLowerCase() : DEFAULT_COLOR };
  }
  let state = normalize(null);
  let storageWritable = true;
  function read() { if (!storageWritable) return state; try { return normalize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (_) { return state; } }
  state = read();
  const snapshot = () => ({ ...state, owned: state.owned.slice() });
  function mix(color, to, ratio) {
    const a = color.slice(1).match(/../g).map(v => parseInt(v, 16));
    const b = to.slice(1).match(/../g).map(v => parseInt(v, 16));
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * ratio).toString(16).padStart(2, '0')).join('');
  }
  function svg(key, customColor) {
    const skin = skinFor(key) || catalogue[0];
    const color = skin.base && validColor(customColor) ? customColor : skin.base ? state.color : skin.color;
    const light = mix(color, '#ffffff', .72), dark = mix(color, '#172331', .58);
    const defs = `<defs><linearGradient id="cl-face" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${light}"/><stop offset=".55" stop-color="${color}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>`;
    const tip = `<path d="M3 3 13 8 8 13Z" fill="${light}" stroke="${dark}" stroke-width="1" stroke-linejoin="round"/>`;
    let art;
    switch (skin.key) {
      default: art = `<path d="M4 4 29 28 17 26 5 35Z" fill="#172331" opacity=".26"/><path d="M3 3 28 27 16 25 4 34Z" fill="url(#cl-face)" stroke="${dark}" stroke-width="1" stroke-linejoin="round"/><path d="M4.5 5.5 15.5 23 5.5 30.5Z" fill="${light}"/><path d="m4.5 5.5 21 19-10-1.5Z" fill="${color}"/><path d="M4.5 5.5 15.5 23 5.5 30.5M15.5 23l10 1.5" fill="none" stroke="#ffffff" stroke-opacity=".85" stroke-width=".85"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">${defs}${art}</svg>`;
  }
  const preview = (key, color) => 'data:image/svg+xml,' + encodeURIComponent(svg(key, color));
  const styles = new Set();
  const themeCSS = () => `@media (any-hover: hover) and (any-pointer: fine) {
    :root { --cl-equipped-cursor: url("${preview(state.equipped)}") 3 3, default; }
    html, body, body * { cursor: var(--cl-equipped-cursor, default) !important; }
  }`;
  function install(doc) {
    if (!doc?.head || doc.getElementById('cl-metal-cursors')) return;
    const style = doc.createElement('style'); style.id = 'cl-metal-cursors'; style.textContent = themeCSS();
    doc.head.append(style); styles.add(style);
    function frame(element) { try { install(element.contentDocument); } catch (_) { /* Jeu hébergé sur un autre domaine. */ } }
    doc.querySelectorAll('iframe').forEach(frame);
    doc.addEventListener('load', e => { if (e.target.tagName === 'IFRAME') frame(e.target); }, true);
  }
  function refresh() {
    const css = themeCSS();
    for (const style of styles) {
      if (!style.isConnected) { styles.delete(style); continue; }
      style.textContent = css;
    }
  }
  function save(reason) {
    let saved = true;
    try { localStorage.setItem(KEY, JSON.stringify(state)); storageWritable = true; } catch (_) { saved = false; storageWritable = false; }
    refresh();
    window.dispatchEvent(new CustomEvent('cannelle:cursors', { detail: { reason, saved } }));
    return saved;
  }
  window.CannelleCursors = Object.freeze({
    catalog: () => catalogue.map(skin => ({ ...skin })),
    state: snapshot, preview,
    owns: key => key === BASE || state.owned.includes(key),
    equip(key) {
      state = read();
      if (!skinFor(key) || (key !== BASE && !state.owned.includes(key))) return false;
      state.equipped = key; save('equip'); return true;
    },
    setColor(color) {
      if (!validColor(color)) return false;
      state = read(); state.color = color.toLowerCase(); save('color'); return true;
    },
    unlock(key) {
      state = read();
      const skin = skinFor(key);
      if (!skin || skin.base) return { ok: false, isNew: false };
      const isNew = !state.owned.includes(key);
      if (isNew) { state.owned.push(key); save('unlock'); }
      return { ok: true, isNew, skin: { ...skin } };
    }
  });
  window.addEventListener('storage', event => {
    if (event.key !== KEY && event.key !== null) return;
    storageWritable = true;
    state = read(); refresh();
    window.dispatchEvent(new CustomEvent('cannelle:cursors', { detail: { reason: 'storage', saved: true } }));
  });
  install(document);
})();

(() => {
  'use strict';
  const groups = {
    accueil: ['accueil'], jouer: ['jeux', 'quiz', 'defis', 'tirage'],
    souvenirs: ['album', 'commande'], univers: ['fiche', 'blog', 'reseau', 'petition'],
    boutique: ['boutique']
  };
  const prefsKey = 'cannelleComfortV1';
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(prefsKey) || '{}') || {}; } catch (_) {}
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function reduced() { return motion.matches || prefs.reducedMotion === true; }
  function applyPrefs() {
    document.documentElement.toggleAttribute('data-reduce-motion', reduced());
    document.documentElement.toggleAttribute('data-big-text', prefs.bigText === true);
    applySound();
    window.dispatchEvent(new CustomEvent('cannelle:comfort'));
  }
  /* Couper le son : tous les sons du site (jeux compris) passent par ici. Les contextes
     audio sont mis en pause, les sons et vidéos sont rendus muets ; tout revient au réglage. */
  const audioContexts = new Set();
  const muted = () => prefs.muted === true;
  (function hookAudio(win) {
    try {
      const AC = win.AudioContext || win.webkitAudioContext;
      if (AC && !AC.__cwHooked) {
        const resume = AC.prototype.resume;
        AC.prototype.resume = function () { audioContexts.add(this); return muted() ? Promise.resolve() : resume.call(this); };
        const connect = AC.prototype.createGain;
        AC.prototype.createGain = function () { audioContexts.add(this); if (muted() && this.state === 'running') this.suspend().catch(() => {}); return connect.call(this); };
        const osc = AC.prototype.createOscillator, buf = AC.prototype.createBufferSource;
        if (osc) AC.prototype.createOscillator = function () { audioContexts.add(this); if (muted() && this.state === 'running') this.suspend().catch(() => {}); return osc.call(this); };
        if (buf) AC.prototype.createBufferSource = function () { audioContexts.add(this); if (muted() && this.state === 'running') this.suspend().catch(() => {}); return buf.call(this); };
        AC.__cwHooked = true;
      }
      const M = win.HTMLMediaElement;
      if (M && !M.__cwHooked) {
        const play = M.prototype.play;
        M.prototype.play = function () { if (muted()) this.muted = true; return play.apply(this, arguments); };
        M.__cwHooked = true;
      }
    } catch (_) {}
    window.__cwHookAudio = hookAudio;
  })(window);
  function applySound() {
    document.documentElement.toggleAttribute('data-muted', muted());
    for (const ctx of audioContexts) { try { if (muted()) ctx.suspend(); else if (ctx.state === 'suspended') ctx.resume(); } catch (_) {} }
    const wins = [window];
    for (const f of document.querySelectorAll('iframe')) { try { if (f.contentWindow?.document) { window.__cwHookAudio?.(f.contentWindow); wins.push(f.contentWindow); } } catch (_) {} }
    for (const w of wins) { try { for (const m of w.document.querySelectorAll('audio,video')) if (muted()) m.muted = true; else if (m.dataset.cwKeepMuted !== '1' && !m.hasAttribute('muted')) m.muted = false; } catch (_) {} }
  }
  // Les jeux ouverts dans un cadre (Clairval, Royaume…) respectent aussi le réglage.
  document.addEventListener('load', e => { if (e.target?.tagName === 'IFRAME') { try { window.__cwHookAudio?.(e.target.contentWindow); if (muted()) applySound(); } catch (_) {} } }, true);
  // Texte plus grand : les rubriques du site sont agrandies (la carte garde sa taille).
  { const st = document.createElement('style'); st.textContent = 'html[data-big-text] #main-content > section.page:not(#accueil){zoom:1.12}html[data-big-text] .cs-shop .cs-info,html[data-big-text] .cc-panel{zoom:1.08}'; document.head.append(st); }
  motion.addEventListener?.('change', applyPrefs);
  applyPrefs();
  function setPreference(key, value) {
    if (!['reducedMotion', 'quiet', 'bubbles', 'bigText', 'muted'].includes(key)) return;
    const next = { ...prefs, [key]: !!value };
    localStorage.setItem(prefsKey, JSON.stringify(next));
    prefs = next; applyPrefs();
  }

  const loads = new Map();
  const scripts = { morpion: 'morpion.js?v=cadrage-1', blast: 'blast.js?v=cadrage-1', triomino: 'triomino.js?v=cadrage-1' };
  function loadGame(name) {
    if (!scripts[name]) return Promise.resolve();
    if (!loads.has(name)) {
      const promise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = scripts[name];
        script.onload = resolve;
        script.onerror = () => { script.remove(); loads.delete(name); reject(new Error('Chargement impossible. Vérifie la connexion puis réessaie.')); };
        document.head.append(script);
      });
      loads.set(name, promise);
    }
    return loads.get(name);
  }

  let current = null;
  function groupFor(id) { return Object.keys(groups).find(key => groups[key].includes(id)); }
  function navigate(id, { historyMode = 'push', focus = true, y = 0 } = {}) {
    const page = document.getElementById(id), group = groupFor(id);
    if (!group || !page?.classList.contains('page')) return false;
    if (current && historyMode === 'push') {
      history.replaceState({ ...history.state, cannellePage: current, scrollY: window.scrollY }, '', location.href);
    }
    const changed = current !== id;
    document.body.classList.toggle('cl-world-home', id === 'accueil' && window.CANNELLE_LAND_ENABLED !== false);
    document.body.dataset.page = id;
    // Fonds propres à la Maison et à la Personnalisation (images de Louis) ; tant qu'elles manquent, le motif habituel reste dessous.
    if (!document.getElementById('cw-page-bg')) {
      const st = document.createElement('style'); st.id = 'cw-page-bg';
      st.textContent = ['fiche:fond-maison', 'commande:fond-personnalisation'].map(x => { const [pg, img] = x.split(':'); return `body[data-page="${pg}"]{background-image:url('images/fonds/${img}.webp'),url('images/fond-motif.webp');background-repeat:no-repeat,repeat;background-size:cover,460px auto;background-position:center,0 0;background-attachment:fixed,scroll}`; }).join('');
      document.head.append(st);
    }
    document.querySelectorAll('.page').forEach(el => {
      el.classList.toggle('active', el === page);
      el.setAttribute('aria-hidden', String(el !== page));
    });
    const back = document.querySelector('.site-home-button');
    if (back) back.hidden = id === 'accueil';
    if (historyMode !== 'none') {
      const url = new URL(location.href); url.hash = 'page=' + id;
      if (changed && historyMode === 'push') history.pushState({ cannellePage: id, scrollY: 0 }, '', url);
      else history.replaceState({ cannellePage: id, scrollY: y }, '', url);
    }
    current = id;
    if (focus && changed && !blockingOverlay()) { page.tabIndex = -1; page.focus({ preventScroll: true }); }
    window.scrollTo({ top: y, behavior: 'instant' });
    if (changed) window.dispatchEvent(new CustomEvent('cannelle:navigate', { detail: { id } }));
    return true;
  }
  function pageFromURL() {
    const match = /^#page=([a-z]+)$/.exec(location.hash);
    return match && groupFor(match[1]) ? match[1] : location.hash.startsWith('#rs-post-') ? 'reseau' : 'accueil';
  }
  addEventListener('popstate', event => navigate(pageFromURL(), { historyMode: 'none', y: event.state?.scrollY || 0 }));
  addEventListener('hashchange', () => {
    if (!/^#page=|^#rs-post-/.test(location.hash)) return;
    const id = pageFromURL();
    if (id !== current) navigate(id, { historyMode: 'none' });
  });

  const overlays = '[class*="overlay"], [id$="Overlay"], .tg-ov, .tg-modal-wrap, .shp-ov, .shp-drawer, .shp-modal-wrap, dialog, [data-cannelle-dialog]';
  function visible(el) {
    if (!el?.isConnected || el.hidden || el.closest('.page:not(.active)')) return false;
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      if (node.hidden) return false;
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  }
  function activeOverlays() {
    return [...document.querySelectorAll(overlays)].filter(el => {
      if (el.tagName === 'DIALOG') return el.open;
      if (!el.matches('.active,.on,.is-open,#ac-overlay,.mgz-exam-countdown-overlay,[data-cannelle-dialog]') && !['flex', 'block', 'grid'].includes(el.style.display)) return false;
      if (el.matches('.shp-drawer') && !el.classList.contains('on')) return false;
      // Decorative overlays are not dialogs. Account/bonus/alerts have no close icon.
      return visible(el) && (el.matches('#ac-overlay, #bq-overlay, .alrt-overlay, [data-cannelle-dialog]') || el.querySelector('button,input,select,textarea'));
    }).sort((a, b) => ((a.tagName === 'DIALOG' ? 1e12 : 0) + (parseInt(getComputedStyle(a).zIndex) || 0)) - ((b.tagName === 'DIALOG' ? 1e12 : 0) + (parseInt(getComputedStyle(b).zIndex) || 0)));
  }
  function blockingOverlay() { return activeOverlays().at(-1) || null; }
  // Une pétition est une page : ses raccourcis et le message d'inconnu_92
  // doivent rester utilisables. Ses sous-fenêtres (signature, etc.) sont modales.
  function modalOverlay() { return activeOverlays().filter(el => el.id !== 'pt-overlay').at(-1) || null; }
  function playing() {
    return !!document.querySelector('#jeux.active .game-panel.active') ||
      (document.getElementById('quiz')?.classList.contains('active') && visible(document.getElementById('mgz-play-wrap')));
  }
  const queue = [], keys = new Set();
  let occupiedUntil = 0;
  function enqueue(item) {
    if (!item || typeof item.show !== 'function' || keys.has(item.key)) return;
    keys.add(item.key); queue.push({ priority: 0, ...item });
    queue.sort((a, b) => b.priority - a.priority);
  }
  function flush() {
    if (window.cannelleTutorialRunning || !queue.length || document.hidden || Date.now() < occupiedUntil || playing() || blockingOverlay()) return;
    const i = queue.findIndex(item => !prefs.quiet || !item.discretionary);
    if (i < 0) return;
    const item = queue.splice(i, 1)[0]; keys.delete(item.key);
    if (item.valid && !item.valid()) return;
    occupiedUntil = Date.now() + (item.duration || 1200);
    try { item.show(); } catch (error) { console.error('Annonce Cannelle :', error); }
  }
  // One scheduler for unsolicited messages; no deadline ever forces a popup over a game.
  setInterval(flush, 750);
  const focusable = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
  let modal = null, returnFocus = null, inerted = [], serial = 0;
  function clearInert() { inerted.forEach(([el, before]) => { el.inert = before; }); inerted = []; }
  function syncModal() {
    const next = modalOverlay();
    if (next === modal) {
      if (next && !next.contains(document.activeElement)) (Array.from(next.querySelectorAll(focusable)).find(el => !el.disabled && visible(el)) || next).focus({ preventScroll: true });
      return;
    }
    clearInert();
    const old = modal; modal = next;
    if (next) {
      if (!old) returnFocus = document.activeElement;
      next.setAttribute('role', 'dialog'); next.setAttribute('aria-modal', 'true'); next.tabIndex = -1;
      if (!next.hasAttribute('aria-label') && !next.hasAttribute('aria-labelledby')) {
        const title = next.querySelector('h1,h2,h3,[class$="-title"]');
        if (title) { if (!title.id) title.id = 'cl-dialog-title-' + ++serial; next.setAttribute('aria-labelledby', title.id); }
        else next.setAttribute('aria-label', 'Fenêtre Cannelle World');
      }
      for (let node = next; node.parentElement && node !== document.body; node = node.parentElement) {
        for (const sibling of node.parentElement.children) {
          if (sibling !== node && !['SCRIPT', 'STYLE', 'LINK'].includes(sibling.tagName)) {
            inerted.push([sibling, sibling.inert]); sibling.inert = true;
          }
        }
      }
      (Array.from(next.querySelectorAll(focusable)).find(el => !el.disabled && visible(el)) || next).focus({ preventScroll: true });
    } else if (returnFocus?.isConnected && visible(returnFocus)) {
      returnFocus.focus({ preventScroll: true }); returnFocus = null;
    }
  }
  document.addEventListener('keydown', event => {
    if (!modal) return;
    if (event.key === 'Escape' && modal.tagName !== 'DIALOG') {
      const close = modal.querySelector('button[aria-label^="Fermer"],button[id$="-close"],button[id$="Close"],button[class$="-close"]');
      if (close && visible(close) && !close.disabled) { event.preventDefault(); close.click(); }
      return;
    }
    if (event.key !== 'Tab') return;
    const elements = [...modal.querySelectorAll(focusable)].filter(el => !el.disabled && el.tabIndex >= 0 && visible(el));
    const first = elements[0] || modal, last = elements.at(-1) || modal;
    if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement) || document.activeElement === modal)) { event.preventDefault(); first.focus(); }
  }, true);
  document.addEventListener('keydown', event => {
    const el = event.target.closest('[data-cl-keyboard]');
    if (el && (event.key === 'Enter' || event.key === ' ') && event.target === el) { event.preventDefault(); el.click(); }
  });
  function enhance(root) {
    if (root.nodeType !== 1) return;
    const candidates = [root, ...root.querySelectorAll('.logo,.acc-stat,.ps-menu-item,.ps-faq-q,[data-msg-open],.msg-toast,.pt-exploit-popup')];
    candidates.forEach(el => {
      if (!el.matches('.logo,.acc-stat,.ps-menu-item,.ps-faq-q,[data-msg-open],.msg-toast,.pt-exploit-popup') || el.matches('button,a,input,[data-cl-keyboard]')) return;
      el.setAttribute('role', 'button'); el.tabIndex = 0; el.dataset.clKeyboard = 'true';
    });
    root.querySelectorAll('button:not([aria-label])').forEach(button => {
      if (button.title) button.setAttribute('aria-label', button.title);
      else if (/^(×|✕|✖|x)$/i.test(button.textContent.trim()) && /close|fermer/i.test(button.id + ' ' + button.className)) button.setAttribute('aria-label', 'Fermer');
    });
    root.querySelectorAll('label:not([for])').forEach(label => {
      const input = label.querySelector('input,select,textarea') || label.parentElement.querySelector('input,select,textarea');
      if (input) { if (!input.id) input.id = 'cl-field-' + ++serial; label.htmlFor = input.id; }
    });
    root.querySelectorAll('input:not([aria-label]),textarea:not([aria-label])').forEach(input => {
      if (!input.labels?.length && input.placeholder) input.setAttribute('aria-label', input.placeholder);
    });
  }
  function setupQuickActions() {
    const buttons = ['ps-fab', 'msg-fab'].map(id => document.getElementById(id)).filter(Boolean);
    if (!buttons.length) return;
    const tabStops = new Map(buttons.map(button => [button, button.getAttribute('tabindex')]));
    let hidden = null, scheduled = false, pending = null;
    let positions = new WeakMap();
    const pageScroller = () => document.scrollingElement || document.documentElement;
    function showOrHide(next) {
      // Ne jamais faire disparaître le bouton utilisé au clavier.
      if (next && buttons.some(button => button.contains(document.activeElement))) return;
      if (next === hidden) return;
      hidden = next;
      document.documentElement.toggleAttribute('data-quick-actions-hidden', hidden);
      for (const button of buttons) {
        if (hidden) { button.setAttribute('aria-hidden', 'true'); button.tabIndex = -1; }
        else {
          button.removeAttribute('aria-hidden');
          const tab = tabStops.get(button);
          if (tab === null) button.removeAttribute('tabindex'); else button.setAttribute('tabindex', tab);
        }
      }
    }
    function position(scroller) {
      const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      return Math.max(0, Math.min(scroller.scrollTop, max));
    }
    function reset() {
      positions = new WeakMap();
      const scroller = pageScroller();
      positions.set(scroller, { y: position(scroller), direction: 0, travel: 0 });
      showOrHide(false);
    }
    function update() {
      scheduled = false;
      const scroller = pending, y = position(scroller);
      const previous = positions.get(scroller) || { y: 0, direction: 0, travel: 0 };
      const delta = y - previous.y, direction = Math.sign(delta);
      if (direction) {
        previous.travel = direction === previous.direction ? previous.travel + Math.abs(delta) : Math.abs(delta);
        previous.direction = direction;
      }
      previous.y = y; positions.set(scroller, previous);
      if (y <= 24) showOrHide(false);
      else if (direction > 0 && previous.travel >= 12) showOrHide(true);
      else if (direction < 0 && previous.travel >= 6) showOrHide(false);
    }
    document.addEventListener('scroll', event => {
      const target = event.target;
      const main = target === document || target === document.documentElement || target === document.body;
      // Les listes et les dialogues ont leur propre défilement : ils ne changent pas les raccourcis.
      if (!main && !target.matches?.('#pt-overlay,#nws-reader,main,.page')) return;
      pending = main ? pageScroller() : target;
      if (!scheduled) { scheduled = true; requestAnimationFrame(update); }
    }, { capture: true, passive: true });
    document.addEventListener('keydown', event => { if (event.key === 'Tab') showOrHide(false); });
    window.addEventListener('cannelle:navigate', reset);
    reset();
  }
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelector('.skip-link')?.addEventListener('click', e => { e.preventDefault(); document.getElementById('main-content').focus(); });
    const nav = document.querySelector('nav');
    nav.id = 'site-nav'; nav.setAttribute('aria-label', 'Retour à la ville');
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const space = document.createElement('button');
    space.type = 'button'; space.className = 'cl-world-space'; space.setAttribute('aria-label', 'Mon espace et ma progression');
    space.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>Mon espace</span>';
    space.onclick = () => window.cannelleOpenWorldSpace?.(); nav.append(space);
    const panel = document.getElementById('acc-world-panel');
    if (panel) {
      const shortcuts = document.createElement('div'); shortcuts.className = 'cl-world-shortcuts';
      for (const id of ['cr-fab', 'cr-daily-fab']) {
        const original = document.getElementById(id); if (!original) continue;
        const button = document.createElement('button'); button.type = 'button'; button.innerHTML = original.innerHTML;
        button.onclick = () => { panel.close(); original.click(); }; shortcuts.append(button);
      }
      if (shortcuts.childElementCount) panel.querySelector('header').after(shortcuts);
    }
    const logo = nav.querySelector('.logo');
    if (logo) logo.innerHTML = '<span aria-hidden="true">🐕</span><span class="cl-brand-name">Cannelle World</span>';
    setupQuickActions();
    navigate(pageFromURL(), { historyMode: 'replace', focus: false });
    enhance(document.body); syncModal();
    let scheduled = false;
    new MutationObserver(records => {
      records.forEach(record => record.addedNodes.forEach(enhance));
      if (scheduled) return; scheduled = true;
      requestAnimationFrame(() => { scheduled = false; syncModal(); });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open'] });
    // Style-only modal changes are uncommon; inspect periodically without observing canvas animation styles.
    setInterval(syncModal, 750);
  });
  window.CannelleUI = { navigate, enqueue, playing, blockingOverlay, reduced, setPreference,
    get preferences() { return { ...prefs }; }, loadGame };
})();
