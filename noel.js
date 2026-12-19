/* ============================================================
   ÉVÉNEMENT DE NOËL ET DU NOUVEL AN — Cannelle World
   ------------------------------------------------------------
   Fichier autonome. Tout s'active seul, aux bonnes dates :
   • 8 déc.  : message de teasing (messages.js)
   • 10 déc. : « mise à jour » de Noël : neige sur la carte, sapin,
               bonhomme de neige, traîneau, calendrier de Noël
               (une case par jour du 10 au 24, 8 cartes inédites),
               article du journal (blog.js)
   • 25 déc. : message + post de Cannelle
   • 31 déc. : le chibi annonce le feu d'artifice de minuit
   • 1er janv. à minuit : feu d'artifice sur la carte ; toute la
               journée, on peut le revoir. Fin de l'événement le 2.
   Les cases passées du calendrier restent ouvrables après les fêtes.
   Mode Créateur : onglet « Noël » (dates, feu d'artifice, aperçu).
   ============================================================ */
(() => {
  'use strict';
  const Y = 2026;
  const D = (m, d, h = 0, min = 0) => new Date(m === 0 ? Y + 1 : Y, m, d, h, min, 0, 0).getTime();
  const START = D(11, 10), END = D(0, 2), EVE = D(11, 31), MIDNIGHT = D(0, 1), NEWYEAR_END = D(0, 2);
  const now = () => Date.now();
  const active = () => now() >= START && now() < END;
  const raw = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const setRaw = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const getJSON = (k, f) => { try { return JSON.parse(raw(k)) ?? f; } catch (_) { return f; } };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pseudo = () => getJSON('cannelleAccount', {}).pseudo || '';
  const IMG = 'images/vie-carte/';

  /* ---------- Calendrier de Noël : du 10 au 24 décembre ---------- */
  const CAL_KEY = 'cannelleNoelCalendrier';
  const CAL = {
    10: { card: 'noel-01-pere-noel' },
    11: { nuggets: 150 },
    12: { card: 'noel-02-shelby-lutin' },
    13: { fragments: 40 },
    14: { card: 'noel-03-neige' },
    15: { nuggets: 200 },
    16: { card: 'noel-04-renne' },
    17: { boosters: 1 },
    18: { card: 'noel-05-deballage' },
    19: { nuggets: 250 },
    20: { card: 'noel-06-chaussette' },
    21: { fragments: 60 },
    22: { card: 'noel-07-duo-sapin' },
    23: { nuggets: 300 },
    24: { card: 'noel-08-traineau-legendaire', boosters: 1 }
  };
  const DAYS = Object.keys(CAL).map(Number);
  const opened = () => getJSON(CAL_KEY, {});
  const dayAt = d => D(11, d);
  const canOpen = d => now() >= dayAt(d) && !opened()[d];
  const pending = () => DAYS.filter(canOpen).length;
  const calendarVisible = () => active() || (now() >= END && pending() > 0);
  function rewardText(r) {
    const parts = [];
    if (r.card) { const info = window.cannelleAlbumCardInfo?.(r.card); parts.push('la carte « ' + (info?.name || 'de Noël') + ' »'); }
    if (r.nuggets) parts.push(r.nuggets + ' Nuggets');
    if (r.fragments) parts.push(r.fragments + ' fragments');
    if (r.boosters) parts.push(r.boosters + ' booster' + (r.boosters > 1 ? 's' : ''));
    return parts.join(' + ');
  }
  function openDay(d) {
    if (!canOpen(d)) return false;
    const r = CAL[d], o = opened();
    o[d] = now(); setRaw(CAL_KEY, JSON.stringify(o));
    if (r.card) window.cannelleAlbumGiveCard?.(r.card);
    if (r.nuggets) window.cannelleEarnNuggets?.(r.nuggets, 'Calendrier de Noël');
    if (r.fragments) window.cannelleAlbumAddFragments?.(r.fragments);
    if (r.boosters) window.cannelleGiveBoosters?.(r.boosters, 'Calendrier de Noël');
    return true;
  }

  /* ---------- Styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
.nl-btn{position:fixed;left:22px;bottom:22px;z-index:860;display:flex;align-items:center;gap:9px;border:1px solid #f1d38c;border-radius:999px;padding:10px 18px 10px 12px;background:linear-gradient(135deg,#b3262e,#7c1720);color:#fff7e6;font:800 15px Nunito,system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 26px rgba(80,10,15,.45)}
.nl-btn:hover{filter:brightness(1.08)}
body:has(#mgz-daily-btn.on) .nl-btn{bottom:94px} /* le bouton « Quiz du jour » occupe déjà le coin : le calendrier passe au-dessus */
.nl-btn{transition:bottom .35s ease}
.nl-btn .nl-ic{font-size:22px;line-height:1}
.nl-btn .nl-badge{min-width:22px;height:22px;border-radius:99px;background:#f7d57a;color:#5a1a14;font-size:13px;display:grid;place-items:center;padding:0 6px}
.nl-btn.nl-glow{animation:nlGlow 1.8s ease-in-out infinite}
@keyframes nlGlow{50%{box-shadow:0 0 0 6px rgba(247,213,122,.25),0 10px 30px rgba(180,40,40,.6)}}
.nl-chip{position:fixed;left:22px;bottom:78px;z-index:860;border-radius:999px;padding:8px 14px;background:rgba(18,16,40,.82);color:#fff3d6;font:700 13.5px Nunito,system-ui,sans-serif;border:1px solid rgba(247,213,122,.5)}
.nl-chip button{margin-left:8px;border:0;border-radius:99px;padding:5px 11px;background:#f7d57a;color:#3a2010;font:800 12.5px Nunito,system-ui,sans-serif;cursor:pointer}
dialog.nl-cal{position:fixed;inset:0;margin:auto;height:fit-content;width:min(760px,94vw);max-height:92dvh;border:1px solid #e8c06a;border-radius:22px;padding:26px clamp(16px,3vw,32px);background:radial-gradient(circle at 50% 0,#3c1b1f,#1b1012 70%);color:#fff3e0;font-family:Nunito,system-ui,sans-serif;box-shadow:0 30px 90px rgba(0,0,0,.6)}
dialog.nl-cal::backdrop{background:rgba(12,8,10,.6)}
.nl-cal h2{margin:0;font:600 clamp(24px,3.4vw,34px)/1.15 Georgia,serif;color:#f7d57a;text-align:center}
.nl-cal .nl-sub{margin:6px 0 18px;text-align:center;color:#e9cfc2;font-weight:600}
.nl-cal .nl-x{position:absolute;right:14px;top:14px;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:22px;cursor:pointer}
.nl-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}
.nl-day{position:relative;aspect-ratio:1/1.08;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:linear-gradient(160deg,#2f6b4f,#1d4634);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:800 15px Nunito,system-ui,sans-serif;cursor:default;overflow:hidden;padding:6px;text-align:center}
.nl-day:nth-child(3n+2){background:linear-gradient(160deg,#9b2730,#6d151d)}
.nl-day:nth-child(3n){background:linear-gradient(160deg,#a8792e,#6f4d18)}
.nl-day .nl-n{font:600 30px/1 Georgia,serif;color:#fff6dc;text-shadow:0 2px 6px rgba(0,0,0,.35)}
.nl-day small{font-size:11.5px;font-weight:700;opacity:.85}
.nl-day.locked{filter:saturate(.45) brightness(.7)}
.nl-day.ready{cursor:pointer;border-color:#f7d57a;box-shadow:0 0 0 2px rgba(247,213,122,.5),0 0 22px rgba(247,213,122,.35);animation:nlGlow 1.8s ease-in-out infinite}
.nl-day.ready:hover{transform:translateY(-2px)}
.nl-day.done{background:#fffaf0!important;color:#4a2a1c}
.nl-day.done .nl-n{font-size:15px;color:#b3262e;text-shadow:none}
.nl-day.done{justify-content:space-between;padding:8px 6px}
.nl-day.done img{height:58%;width:auto;aspect-ratio:2/3;object-fit:cover;border-radius:6px;box-shadow:0 3px 8px rgba(0,0,0,.25);flex:none}
.nl-day.done img.nl-ico{height:42%;aspect-ratio:auto;object-fit:contain;box-shadow:none;border-radius:0}
.nl-frag{font-size:40px;line-height:1;color:#c49a3a;text-shadow:0 2px 6px rgba(196,154,58,.35)}
.nl-day.done small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.2;color:#6b4a36;opacity:1}
.nl-day.flip{animation:nlFlip .6s ease}
@keyframes nlFlip{0%{transform:rotateY(0)}50%{transform:rotateY(90deg)}100%{transform:rotateY(0)}}
.nl-msg{min-height:1.5em;margin:16px 0 0;text-align:center;font-weight:800;color:#f7d57a}
.nl-fx{position:absolute;inset:0;pointer-events:none}
canvas.nl-fx{width:100%;height:100%}
.nl-chibi{position:fixed;left:26px;bottom:22px;z-index:2147470000;display:flex;align-items:flex-end;gap:6px;max-width:min(620px,calc(100vw - 52px));font-family:Nunito,system-ui,sans-serif;animation:nlIn .45s cubic-bezier(.2,.9,.3,1.2)}
@keyframes nlIn{from{transform:translateY(30px);opacity:0}}
.nl-chibi img{width:160px;height:160px;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}
.nl-chibi .nl-b{margin-bottom:54px;background:#fffaf1;color:#3a2a1e;border:2px solid #e8c06a;border-radius:20px;padding:16px 20px 14px;box-shadow:0 18px 44px rgba(0,0,0,.4)}
.nl-chibi .nl-b b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#c97b3d;margin-bottom:4px}
.nl-chibi .nl-b p{margin:0;font-size:16px;line-height:1.5;font-weight:600}
.nl-chibi .nl-acts{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
.nl-chibi button{border:0;border-radius:999px;padding:9px 18px;background:linear-gradient(135deg,#e39a4f,#c46f2c);color:#fff;font:800 14.5px Nunito,system-ui,sans-serif;cursor:pointer}
.nl-chibi button.ghost{background:#efe3d2;color:#6b4a36}
@media (prefers-reduced-motion: reduce){.nl-btn.nl-glow,.nl-day.ready{animation:none}}
`;
  document.head.append(css);

  /* ---------- Fenêtre du calendrier ---------- */
  function openCalendar() {
    if (document.querySelector('dialog.nl-cal[open]')) return;
    const dlg = document.createElement('dialog');
    dlg.className = 'nl-cal';
    dlg.setAttribute('aria-labelledby', 'nl-cal-title');
    const render = msg => {
      const o = opened();
      dlg.innerHTML = `<button class="nl-x" type="button" aria-label="Fermer">×</button>
        <h2 id="nl-cal-title">Le calendrier de Noël</h2>
        <p class="nl-sub">Une surprise par jour jusqu’au 24 décembre. Une case oubliée reste disponible.</p>
        <div class="nl-grid">${DAYS.map(d => {
          const r = CAL[d], info = r.card ? window.cannelleAlbumCardInfo?.(r.card) : null;
          if (o[d]) {
            const pic = info ? info.img : r.boosters ? 'images/tirage/booster-noel.webp' : r.nuggets ? 'images/nugget.webp' : '';
            return `<div class="nl-day done" data-d="${d}"><span class="nl-n">${d} déc.</span>${pic ? `<img class="${info ? '' : 'nl-ico'}" src="${esc(pic)}" alt="" onerror="this.remove()">` : r.fragments ? '<span class="nl-frag" aria-hidden="true">✦</span>' : ''}<small>${esc(info ? info.name + (r.boosters ? ' + booster' : '') : rewardText(r))}</small></div>`;
          }
          if (canOpen(d)) return `<button type="button" class="nl-day ready" data-d="${d}" aria-label="Ouvrir la case du ${d} décembre"><span class="nl-n">${d}</span><small>À ouvrir !</small></button>`;
          return `<div class="nl-day locked" data-d="${d}" aria-label="Case du ${d} décembre, pas encore disponible"><span class="nl-n">${d}</span><small>🔒 Bientôt</small></div>`;
        }).join('')}</div>
        <p class="nl-msg" role="status">${msg ? esc(msg) : ''}</p>`;
      dlg.querySelector('.nl-x').onclick = () => dlg.close();
      dlg.querySelectorAll('button.nl-day').forEach(b => {
        b.onclick = () => {
          const d = +b.dataset.d;
          if (!openDay(d)) return;
          render('Case du ' + d + ' décembre : ' + rewardText(CAL[d]) + ' !');
          dlg.querySelector(`.nl-day[data-d="${d}"]`)?.classList.add('flip');
          refreshMapUI();
        };
      });
    };
    render('');
    dlg.addEventListener('close', () => { dlg.remove(); refreshMapUI(); });
    document.body.append(dlg);
    dlg.showModal();
  }

  /* ---------- Carte : neige, décorations, feu d'artifice ---------- */
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const onMap = () => document.getElementById('accueil')?.classList.contains('active');
  // Le sapin, le bonhomme et le traîneau sont de vraies décorations de la carte,
  // placées dans l'atelier (land-decorations.js) : la carte les montre pendant Noël.
  window.cannelleSeasonActive = season => season === 'noel' && active();
  let seasonWas = null;
  function syncSeason() {
    const on = active();
    if (on === seasonWas) return;
    seasonWas = on;
    const town = window.CannelleTownUI?.town;
    if (town) town.revision++; // la carte se recompose avec ou sans les décorations
  }
  let fxCanvas = null, patched = null;
  function probe(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = src; }); }
  // Images de neige vérifiées une seule fois, puis réappliquées à chaque fois que la
  // carte se recompose (achat d'une décoration, changement de jour…), sinon la neige disparaît.
  let snowPaths = null;
  async function setupSnowTerrain() {
    if (snowPaths) return;
    snowPaths = {};
    const day = 'images/carte/terrain-v3-neige-jour.webp', night = 'images/carte/terrain-v3-neige-nuit.webp';
    const pano = k => 'images/carte/panorama-v2-neige-' + k + '.webp';
    const [d, n, pj, pc, pn] = await Promise.all([probe(day), probe(night), probe(pano('jour')), probe(pano('coucher')), probe(pano('nuit'))]);
    snowPaths = { snowDay: d ? day : '', snowNight: n ? night : '', day: pj ? pano('jour') : '', sunset: pc ? pano('coucher') : pj ? pano('jour') : '', night: pn ? pano('nuit') : '' };
  }
  function applySnow(R) {
    const s = R.getScene?.(); if (!s?.terrain || !snowPaths) return;
    if (snowPaths.snowDay) s.terrain.snowDay = snowPaths.snowDay;
    if (snowPaths.snowNight) s.terrain.snowNight = snowPaths.snowNight;
    // Bords de la carte sur les écrans larges : panoramas enneigés.
    if (s.surroundings) for (const k of ['day', 'sunset', 'night']) if (snowPaths[k]) s.surroundings[k] = snowPaths[k];
  }
  function patchWeather(R) {
    if (patched === R) return;
    patched = R;
    const original = R.updateWeather;
    R.updateWeather = function (scene, dt) {
      original.call(this, scene, dt);
      if (!active()) return;
      // La météo réelle (rarement de la neige à Bruxelles) ne doit pas effacer la neige de Noël.
      this._nlWinter = Math.min(1, (this._nlWinter || 0) + (dt || .016) * .8);
      this.weather.winter = Math.max(this.weather.winter, this._nlWinter);      // sol enneigé
      if (this.weather.rain < .2) this.weather.snow = Math.max(this.weather.snow, .32 * this._nlWinter); // flocons
    };
    setupSnowTerrain();
  }
  function ensureLayers(R) {
    const host = R.canvas?.parentElement; if (!host) return;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    if (!fxCanvas || !fxCanvas.isConnected) {
      fxCanvas = document.createElement('canvas'); fxCanvas.className = 'nl-fx'; fxCanvas.style.zIndex = 2;
      R.canvas.after(fxCanvas);
    }
  }
  // Feu d'artifice (canvas au-dessus de la carte, sans clic).
  let fw = null;
  function fireworks(seconds = 32) {
    const R = renderer(); if (!R) return;
    ensureLayers(R);
    setRaw('cannelleNoelFeuVu', '1');
    const cv = fxCanvas, g = cv.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio || 1);
    const resize = () => { cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize();
    const W = () => cv.clientWidth, H = () => cv.clientHeight;
    const colors = ['#ffd76a', '#ff6b6b', '#ff9ad5', '#ffffff', '#7fe3ff', '#b28bff', '#7dffb0', '#ffb347'];
    const rockets = [], sparks = [];
    const end = performance.now() + seconds * 1000;
    let lastLaunch = 0, last = performance.now();
    const daylight = (() => { try { return R.camera && window.CannelleLandCore?.weights ? window.CannelleLandCore.weights(R.hour).night < .5 : false; } catch (_) { return false; } })();
    if (fw) cancelAnimationFrame(fw.raf);
    const launch = () => {
      rockets.push({ x: W() * (.15 + Math.random() * .7), y: H(), vx: (Math.random() - .5) * 60, vy: -(H() * (.85 + Math.random() * .35)), col: colors[Math.random() * colors.length | 0], fuse: .9 + Math.random() * .5, trail: [] });
    };
    const burst = r => {
      const n = 70 + (Math.random() * 50 | 0), sp = 120 + Math.random() * 140, col2 = colors[Math.random() * colors.length | 0];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, v = sp * (.55 + Math.random() * .45);
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.4 + Math.random() * .8, age: 0, col: Math.random() < .5 ? r.col : col2, trail: [] });
      }
    };
    fw = { raf: 0 };
    const frame = t => {
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      if (cv.width !== cv.clientWidth * dpr) resize();
      g.clearRect(0, 0, W(), H());
      if (daylight) { g.fillStyle = 'rgba(8,10,28,.42)'; g.fillRect(0, 0, W(), H()); }
      if (t < end && t - lastLaunch > (reduced() ? 1400 : 520) + Math.random() * 380) { lastLaunch = t; launch(); if (Math.random() < .35) launch(); }
      g.globalCompositeOperation = 'lighter';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]; r.fuse -= dt; r.vy += 260 * dt; r.x += r.vx * dt; r.y += r.vy * dt;
        r.trail.push([r.x, r.y]); if (r.trail.length > 4) r.trail.shift();
        g.strokeStyle = r.col; g.lineWidth = 1.6; g.beginPath(); r.trail.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
        if (r.fuse <= 0 || r.vy > -40) { burst(r); rockets.splice(i, 1); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]; s.age += dt; s.vx *= .985; s.vy = s.vy * .985 + 70 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        s.trail.push([s.x, s.y]); if (s.trail.length > 5) s.trail.shift();
        const alpha = Math.max(0, 1 - s.age / s.life);
        g.globalAlpha = alpha; g.strokeStyle = s.col; g.lineWidth = 2.2;
        g.beginPath(); s.trail.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
        if (s.age >= s.life) sparks.splice(i, 1);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (t < end || rockets.length || sparks.length) fw.raf = requestAnimationFrame(frame);
      else { g.clearRect(0, 0, W(), H()); fw = null; }
    };
    fw.raf = requestAnimationFrame(frame);
  }

  /* ---------- Bouton du calendrier, compte à rebours du 31, revoir le feu ---------- */
  let btn = null, chip = null;
  function refreshMapUI() {
    const show = onMap() && !window.cannelleTutorialRunning;
    if (!btn) {
      btn = document.createElement('button'); btn.type = 'button'; btn.className = 'nl-btn';
      btn.onclick = openCalendar; document.body.append(btn);
    }
    btn.hidden = !(show && calendarVisible());
    const p = pending();
    btn.classList.toggle('nl-glow', p > 0);
    btn.innerHTML = `<span class="nl-ic">🎄</span>Calendrier de Noël${p ? `<span class="nl-badge">${p}</span>` : ''}`;
    btn.setAttribute('aria-label', 'Calendrier de Noël' + (p ? ', ' + p + ' case' + (p > 1 ? 's' : '') + ' à ouvrir' : ''));
    if (!chip) { chip = document.createElement('div'); chip.className = 'nl-chip'; chip.setAttribute('role', 'status'); document.body.append(chip); }
    const t = now();
    if (show && t >= EVE && t < MIDNIGHT) {
      const m = Math.max(0, Math.ceil((MIDNIGHT - t) / 60000)), h = Math.floor(m / 60);
      chip.innerHTML = `🎆 Feu d’artifice du Nouvel An à minuit · dans ${h ? h + ' h ' : ''}${m % 60} min`;
      chip.hidden = false;
    } else if (show && t >= MIDNIGHT && t < NEWYEAR_END) {
      chip.innerHTML = `🎆 Bonne année ! <button type="button">Revoir le feu d’artifice</button>`;
      chip.querySelector('button').onclick = () => fireworks();
      chip.hidden = false;
    } else chip.hidden = true;
    chip.style.bottom = btn.hidden ? '22px' : '78px';
  }

  /* ---------- Le chibi du tutoriel revient pour les fêtes ---------- */
  function chibi(text, actions) {
    document.querySelector('.nl-chibi')?.remove();
    const box = document.createElement('div');
    box.className = 'nl-chibi'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Message de Cannelle');
    box.innerHTML = `<img src="images/quiz/chibi-professeur.webp" alt="Cannelle"><div class="nl-b"><b>Cannelle</b><p>${esc(text)}</p><div class="nl-acts"></div></div>`;
    const acts = box.querySelector('.nl-acts');
    actions.forEach(([label, fn, ghost]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (ghost) b.className = 'ghost';
      b.onclick = () => { box.remove(); fn?.(); }; acts.append(b);
    });
    document.body.append(box);
    acts.lastElementChild?.focus({ preventScroll: true });
  }
  function scheduleChibi() {
    const t = now(), enqueue = window.CannelleUI?.enqueue;
    if (!enqueue) return;
    if (t >= EVE && t < MIDNIGHT && !raw('cannelleNoelChibi31')) {
      enqueue({ key: 'noel-chibi-31', priority: 80, duration: 4000, valid: () => !raw('cannelleNoelChibi31') && now() < MIDNIGHT - 60000, show: () => {
        setRaw('cannelleNoelChibi31', '1');
        chibi(`Ce soir, rendez-vous sur la carte à minuit pile pour le grand feu d’artifice du Nouvel An ! Et si tu le rates, pas de panique : demain, tu pourras le revoir.`, [['J’y serai !']]);
      } });
    }
    if (t >= MIDNIGHT && t < NEWYEAR_END && !raw('cannelleNoelChibiAn') && !raw('cannelleNoelFeuVu')) {
      enqueue({ key: 'noel-chibi-an', priority: 80, duration: 4000, valid: () => !raw('cannelleNoelFeuVu') && now() < NEWYEAR_END, show: () => {
        setRaw('cannelleNoelChibiAn', '1');
        chibi(`Bonne année${pseudo() ? ' ' + pseudo() : ''} ! 🎆 Tu as raté le feu d’artifice de minuit ? Je te le rejoue quand tu veux.`, [['Plus tard', null, true], ['Voir le feu d’artifice', () => { window.CannelleUI?.navigate?.('accueil'); setTimeout(() => fireworks(), 600); }]]);
      } });
    }
  }

  /* ---------- Boucle principale ---------- */
  let midnightDone = false;
  function tick() {
    syncSeason();
    const R = renderer();
    if (R) {
      if (active()) { patchWeather(R); applySnow(R); }
      if (active() || now() >= MIDNIGHT && now() < NEWYEAR_END) ensureLayers(R);
    }
    // À minuit pile (ou dans le quart d'heure qui suit), le feu part tout seul.
    const t = now();
    if (!midnightDone && t >= MIDNIGHT && t < MIDNIGHT + 15 * 60000 && onMap() && !document.hidden) {
      midnightDone = true; window.CannelleUI?.navigate?.('accueil'); fireworks(45);
    }
    requestAnimationFrame(tick);
  }
  function start() {
    requestAnimationFrame(tick);
    setInterval(refreshMapUI, 1000); refreshMapUI();
    scheduleChibi();
    addEventListener('cannelle:navigate', refreshMapUI);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 800), { once: true });
  else setTimeout(start, 800);

  /* ---------- Onglet « Noël » du mode Créateur ---------- */
  function jumpTo(ts) {
    if (typeof window.cannelleAdvanceTime !== 'function') { alert('Le voyage dans le temps n’est pas disponible.'); return; }
    window.cannelleAdvanceTime(ts - Date.now());
    location.reload();
  }
  window.cannelleNoelCreatorTab = function (body) {
    const fmt = ts => new Date(ts).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    const preview = raw('cannelleCreatorPreviewAll') === '1';
    const o = opened();
    body.innerHTML = `
      <div class="cr-section-title">🎄 Événement de Noël</div>
      <p class="cr-empty-note">Date simulée : <b>${fmt(now())}</b>. Événement ${active() ? '<b>en cours</b>' : now() < START ? 'pas encore commencé' : 'terminé'}. Calendrier : ${Object.keys(o).length} / ${DAYS.length} cases ouvertes.</p>
      <div class="cr-section-title" style="margin-top:14px">Aller à une date</div>
      <div class="cr-time-travel-row" style="flex-wrap:wrap;gap:6px">
        <button class="cr-mini-btn" data-nl-go="${D(11, 8, 10, 30)}">8 déc. · teasing</button>
        <button class="cr-mini-btn" data-nl-go="${D(11, 10, 9, 0)}">10 déc. · lancement</button>
        <button class="cr-mini-btn" data-nl-go="${D(11, 17, 12, 0)}">17 déc. · milieu</button>
        <button class="cr-mini-btn" data-nl-go="${D(11, 24, 12, 0)}">24 déc. · dernière case</button>
        <button class="cr-mini-btn" data-nl-go="${D(11, 25, 10, 30)}">25 déc. · Noël</button>
        <button class="cr-mini-btn" data-nl-go="${D(11, 31, 23, 58)}">31 déc. · 23 h 58</button>
        <button class="cr-mini-btn" data-nl-go="${D(0, 1, 12, 0)}">1er janv. · midi</button>
        <button class="cr-mini-btn" data-nl-go="${D(0, 2, 10, 0)}">2 janv. · fin</button>
        <button class="cr-mini-btn" id="nl-now">Revenir à maintenant</button>
      </div>
      <p class="cr-field-hint">La page se recharge à la date choisie. À « 31 déc. · 23 h 58 », reste sur la carte : le feu d’artifice part tout seul à minuit.</p>
      <div class="cr-section-title" style="margin-top:14px">Tester tout de suite</div>
      <button class="cr-add-btn" id="nl-fw">🎆 Lancer le feu d’artifice maintenant</button>
      <button class="cr-add-btn" id="nl-cal" style="margin-top:8px">🎄 Ouvrir le calendrier de Noël</button>
      <button class="cr-add-btn" id="nl-chibi" style="margin-top:8px">💬 Voir les messages du chibi (31 déc. puis 1er janv.)</button>
      <button class="cr-mini-btn cr-danger" id="nl-reset" style="margin-top:10px;width:100%">🔄 Réinitialiser Noël (calendrier, feu vu, messages du chibi)</button>
      <div class="cr-section-title" style="margin-top:22px">👀 Tout voir</div>
      <p class="cr-empty-note">Affiche tous les articles du journal, tous les posts du réseau et tous les messages, même ceux programmés pour plus tard. C’est seulement un aperçu : pense à le désactiver après.</p>
      <button class="cr-add-btn" id="nl-preview">${preview ? '✅ Aperçu activé · cliquer pour désactiver' : 'Activer l’aperçu de toutes les publications'}</button>
    `;
    body.querySelectorAll('[data-nl-go]').forEach(b => b.onclick = () => jumpTo(+b.dataset.nlGo));
    body.querySelector('#nl-now').onclick = () => { window.cannelleResetTimeOffset?.(); location.reload(); };
    const closePanel = () => document.getElementById('cr-panel-close')?.click();
    body.querySelector('#nl-fw').onclick = () => { closePanel(); window.CannelleUI?.navigate?.('accueil'); setTimeout(() => fireworks(), 500); };
    body.querySelector('#nl-cal').onclick = () => { closePanel(); setTimeout(openCalendar, 200); };
    body.querySelector('#nl-chibi').onclick = () => {
      closePanel();
      chibi(`Ce soir, rendez-vous sur la carte à minuit pile pour le grand feu d’artifice du Nouvel An ! Et si tu le rates, pas de panique : demain, tu pourras le revoir.`, [['Voir le message du 1er janvier', () =>
        chibi(`Bonne année${pseudo() ? ' ' + pseudo() : ''} ! 🎆 Tu as raté le feu d’artifice de minuit ? Je te le rejoue quand tu veux.`, [['Plus tard', null, true], ['Voir le feu d’artifice', () => { window.CannelleUI?.navigate?.('accueil'); setTimeout(() => fireworks(), 600); }]])]]);
    };
    body.querySelector('#nl-reset').onclick = () => {
      ['cannelleNoelCalendrier', 'cannelleNoelFeuVu', 'cannelleNoelChibi31', 'cannelleNoelChibiAn'].forEach(k => { try { localStorage.removeItem(k); } catch (_) {} });
      location.reload();
    };
    body.querySelector('#nl-preview').onclick = () => {
      try { preview ? localStorage.removeItem('cannelleCreatorPreviewAll') : localStorage.setItem('cannelleCreatorPreviewAll', '1'); } catch (_) {}
      location.reload();
    };
  };

  window.CannelleNoel = { active, openCalendar, fireworks, pending };
})();
