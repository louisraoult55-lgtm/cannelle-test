/* R55 — file:// compatible image queue and first-paint loading gate. */
(() => {
  'use strict';
  // One request per resolved URL, a bounded queue, and explicit failed/retry states.
  function createImageQueue(entries, options = {}) {
    const jobs = entries.map(entry => ({ ...entry, state: 'pending', image: null }));
    const tel = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    const limit = tel ? Math.min(6, options.concurrency || 6) : (options.concurrency || 12);
    const ImageClass = options.ImageClass || Image;
    const timer = options.setTimeout || setTimeout, cancel = options.clearTimeout || clearTimeout;
    const criticalTotal = jobs.filter(j => j.critical).length;
    const failed = new Set();
    let pending = jobs.filter(j => j.critical).concat(jobs.filter(j => !j.critical)), cursor = 0;
    let active = 0, loaded = 0, criticalLoaded = 0, started = false, pumping = false;
    const snapshot = () => ({
      total: jobs.length,
      loaded,
      failed: [...failed],
      criticalTotal,
      criticalLoaded,
      criticalFailed: [...failed].filter(j => j.critical),
      active,
      settled: loaded + failed.size === jobs.length
    });
    const notify = () => options.onProgress?.(snapshot());
    function load(job) {
      active++; job.state = 'loading';
      const im = new ImageClass(); job.image = im; im.decoding = 'async';
      if ('fetchPriority' in im) im.fetchPriority = job.critical ? 'high' : 'low';
      let settled = false, timeout;
      const finish = success => {
        if (settled) return;
        settled = true; cancel(timeout); im.onload = im.onerror = null;
        // Réseau capricieux (téléphone) : chaque image ratée est retentée 4 fois en silence avant d'être signalée.
        job.tries = (job.tries || 0) + 1;
        if (!success && job.tries <= 4) {
          active--; job.state = 'waiting'; im.removeAttribute?.('src');
          timer(() => { job.state = 'pending'; pending.push(job); pump(); }, 1000 * job.tries);
          pump(); return;
        }
        job.state = success ? 'loaded' : 'failed'; active--;
        if (success) { loaded++; if (job.critical) criticalLoaded++; }
        else { failed.add(job); background(job); }
        if (!success) im.removeAttribute?.('src');
        if (success) options.onImage?.(job, im);
        notify(); pump();
      };
      im.onload = () => {
        if (!im.naturalWidth) return finish(false);
        // Decode the visible interface before revealing it; other scenes decode on demand.
        // iPhone : decode() peut ne jamais répondre ; l'image est déjà chargée, on n'attend pas plus de 2,5 s.
        if (job.critical && im.decode) Promise.race([im.decode(), new Promise(r => timer(r, 2500))]).then(() => finish(true), () => finish(true));
        else finish(true);
      };
      im.onerror = () => finish(false);
      timeout = timer(() => finish(false), options.timeout || 45000);
      im.src = job.url;
    }
    function background(job) {
      timer(() => {
        if (!failed.has(job)) return;
        const im = new ImageClass(); im.decoding = 'async';
        im.onload = () => {
          if (!im.naturalWidth || !failed.has(job)) return background(job);
          failed.delete(job); job.state = 'loaded'; job.image = im;
          loaded++; if (job.critical) criticalLoaded++;
          options.onImage?.(job, im); notify();
        };
        im.onerror = () => background(job);
        im.src = job.url + (job.url.includes('?') ? '&' : '?') + 'r=' + Date.now();
      }, 15000);
    }
    function pump() {
      if (!started || pumping) return;
      pumping = true;
      while (active < limit && cursor < pending.length) {
        const job = pending[cursor++];
        if (job.state === 'pending') load(job);
      }
      pumping = false;
    }
    return {
      snapshot,
      start() { if (started) return; started = true; notify(); pump(); },
      retry() {
        for (const job of failed) { job.state = 'pending'; job.tries = 0; }
        failed.clear();
        pending = jobs.filter(j => j.state === 'pending' && j.critical).concat(jobs.filter(j => j.state === 'pending' && !j.critical));
        cursor = 0;
        notify(); pump();
      }
    };
  }
  window.CannelleImageQueue = createImageQueue;

  const root = document.documentElement;
  const el = id => document.getElementById(id);
  let queue, state, waiting = null, initialized = false, visible = true, fatal = false;
  let frame = 0, lastPercent = -1, lastLabel = '';
  function show() {
    visible = true; root.classList.add('r55-loading'); el('r55-loading').hidden = false;
    el('wrap').inert = true; el('wrap').setAttribute('aria-hidden', 'true');
    schedule();
  }
  function reveal() {
    if (!visible) return;
    visible = false; el('wrap').inert = false; el('wrap').removeAttribute('aria-hidden');
    root.classList.remove('r55-loading'); el('r55-loading').hidden = true;
  }
  function render() {
    frame = 0;
    if (!visible || fatal || !state) return;
    const total = waiting ? state.total : state.criticalTotal;
    const loaded = waiting ? state.loaded : state.criticalLoaded;
    const failed = waiting ? state.failed : state.criticalFailed;
    const percent = Math.floor(100 * (loaded + failed.length) / Math.max(1, total));
    const label = waiting ? 'Préparation des décors et des personnages…' : 'Préparation du menu…';
    if (percent !== lastPercent) {
      lastPercent = percent;
      el('r55-loading').style.setProperty('--load-progress', percent + '%');
      el('r55-progress').value = percent; el('r55-percent').textContent = percent + ' %';
    }
    if (label !== lastLabel) { lastLabel = label; el('r55-status').textContent = label; }
    el('r55-detail').textContent = (loaded + failed.length).toLocaleString('fr-FR') + ' / ' + total.toLocaleString('fr-FR') + ' images prêtes';
    el('r55-loading').classList.remove('r68-error');
    el('r55-retry').hidden = true;
  }
  function schedule() { if (visible && !frame) frame = requestAnimationFrame(render); }
  function update(next) {
    state = next;
    if (fatal || !initialized) return;
    const complete = state.settled || almost(); // une image manquante ou bloquée ne bloque plus le jeu
    root.classList.toggle('r55-preparing', !complete);
    if (waiting && complete) {
      const action = waiting; waiting = null; reveal(); action();
    } else if (!waiting && state.criticalLoaded + state.criticalFailed.length === state.criticalTotal) reveal();
    else schedule();
  }
  el('r55-retry').onclick = event => {
    event.stopPropagation();
    if (fatal) return location.reload();
    el('r55-retry').hidden = true; queue?.retry();
  };
  // Installed before the game listeners: no invisible start or movement during loading.
  for (const type of ['keydown', 'keyup', 'pointerdown', 'click']) {
    window.addEventListener(type, event => {
      if (!visible || event.target?.closest?.('#r55-retry') || event.key === 'Tab') return;
      event.preventDefault(); event.stopImmediatePropagation();
    }, true);
  }
  window.addEventListener('error', event => {
    if (!event.error || !visible) return;
    fatal = true; el('r55-loading').classList.add('r68-error');
    el('r55-status').textContent = 'Le jeu n’a pas pu démarrer.';
    el('r55-detail').textContent = 'Vérifie que tous les fichiers du correctif ont été copiés, puis réessaie.';
    el('r55-retry').hidden = false;
  });
  // Filet de sécurité : s'il ne reste que 1 à 3 images qui ne répondent plus depuis 8 s, le jeu continue sans elles
  // (sur PC tout se charge ; sur iPhone une image peut rester bloquée et figer l'écran de chargement).
  let stuck = 0, lastSig = '', lastChange = Date.now();
  setInterval(() => {
    if (!initialized || fatal || !state || state.settled) return;
    const remaining = state.total - state.loaded - state.failed.length;
    const sig = (waiting || !visible ? state.loaded + '/' + state.failed.length : state.criticalLoaded + '/' + state.criticalFailed.length) + '/' + !!waiting + '/' + visible;
    if (sig !== lastSig) { lastSig = sig; lastChange = Date.now(); return; }
    if (Date.now() - lastChange < 8000) return;
    const critLeft = state.criticalTotal - state.criticalLoaded - state.criticalFailed.length;
    if (remaining <= 3 && remaining > stuck) { stuck = remaining; lastChange = Date.now(); update(state); }
    else if (visible && !waiting && critLeft > 0 && critLeft <= 3) { lastChange = Date.now(); reveal(); }
  }, 1000);
  const almost = () => !!state && state.total - state.loaded - state.failed.length <= stuck;
  window.CannelleBoot = {
    update,
    attach(value) { queue = value; initialized = true; queue.start(); },
    gate(action) {
      if (state && (state.settled || almost())) return true;
      waiting = action; lastPercent = -1; show(); return false;
    },
    get ready() { return !!state && (state.settled || almost()); }
  };
})();
