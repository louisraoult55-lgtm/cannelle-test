/* ============================================================
   CANNELLE WORLD — PAGE D'ACCUEIL
   Fichier 100% autonome : construit entièrement la section
   #accueil (HTML + CSS). index.html ne contient plus qu'une
   coquille vide pour l'accueil.

   ⚠️ Doit être chargé AVANT ticker.js, carousel.js et talk.js dans
   index.html : ces fichiers viennent se greffer sur l'accueil via
   des classes précises, que cette page fournit à des endroits
   pensés pour eux :
   - .hero-text      → le carrousel (géré depuis le mode créateur)
                       et le ticker s'y insèrent (section « À la une »)
   - #acc-nums       → album.js débloque la photo « visite-accueil »

   ------------------------------------------------------------
   CONTENU
   1. Héros : la carte de Cannelle World (image maître
      images/carte/cannelle-land.png) avec 11 zones cliquables
      invisibles, contour lumineux au survol, mode placement
   2. À la une (carrousel + ticker)
   3. Ton espace : tableau de bord en direct (Nuggets, série,
      album, actualité, colis)
   5. Fiche d'identité (compteurs animés)
   ============================================================ */

(function () {
  'use strict';

  const accSection = document.getElementById('accueil');
  if (!accSection) return;

  /* ---------- Carte : image maître et repère ----------
     Toutes les coordonnées de la carte sont en pixels de cette image. */
  const ACC_WORLD = {
    width: 1734,
    height: 907,
    image: 'images/carte/cannelle-land.png'
  };

  const ACC_WHEEL_DEFAULT = {
    structure: 'images/carte/grande-roue-structure.png',
    cabin: 'images/carte/grande-roue-cabine.png',
    cx: 894,
    cy: 419,
    diameter: 170,
    cabinRadius: 81,
    cabinSize: 29,
    cabinPivotX: 50,
    cabinPivotY: 15.5,
    cabinCount: 12,
    duration: 24
  };

  const ACC_EDITOR_FUTURE_DEFAULTS = {
    smoke: { x: 1258, y: 395, drift: 18, rise: 62, size: 18, count: 6, duration: 5.4, spread: 9 },
    lights: { points: [] },
    dayNight: { mode: 'real', previewHour: 19.5, speed24h: 60 },
    weather: { mode: 'real', cloudCover: 35, wind: 12, rain: 0 },
    dog: { points: [], speed: 38 },
    build: { zones: [], items: [] }
  };

  const ACC_EDITOR_FUTURE_MODULES = [
    { key: 'wheel', title: 'Grande roue', state: 'actif', desc: 'Placement précis de la roue et des cabines, avec test du mouvement.' },
    { key: 'smoke', title: 'Cheminée / fumée', state: 'actif', desc: "Point d'émission de la fumée, dérive et hauteur." },
    { key: 'dayNight', title: 'Jour / nuit', state: 'préparé', desc: "Réglage du cycle 24 h, de l'aube, du coucher du soleil et du mode test." },
    { key: 'lights', title: 'Lumières', state: 'préparé', desc: "Fenêtres, lampadaires, arcade, stade, studio et éclairages nocturnes." },
    { key: 'weather', title: 'Nuages / météo', state: 'préparé', desc: "Couverture nuageuse, vent, pluie et météo manuelle ou réelle." },
    { key: 'dog', title: 'Cannelle', state: 'préparé', desc: "Chemins, points de passage, pauses et routines." },
    { key: 'build', title: 'Construction', state: 'préparé', desc: "Zones constructibles, objets plaçables et décor libre." }
  ];

  const ACC_ANIM_DRAFT_KEY = 'cannelleMapAnimationsDraft';

  function accDefaultCabins(count, radius) {
    const n = Math.max(3, Math.min(24, Math.round(Number(count) || ACC_WHEEL_DEFAULT.cabinCount)));
    const r = Number(radius) || ACC_WHEEL_DEFAULT.cabinRadius;
    return Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + (Math.PI * 2 * i / n);
      return { x: Number((Math.cos(a) * r).toFixed(3)), y: Number((Math.sin(a) * r).toFixed(3)) };
    });
  }

  function accAnimDraft() {
    try { return JSON.parse(localStorage.getItem(ACC_ANIM_DRAFT_KEY) || 'null') || {}; } catch (e) { return {}; }
  }

  function accFutureDraft(key) {
    const all = accAnimDraft();
    return Object.assign({}, ACC_EDITOR_FUTURE_DEFAULTS[key] || {}, all[key] || {});
  }

  function accHasAnyAnimDraft() {
    const all = accAnimDraft();
    return Object.keys(all || {}).length > 0;
  }

  function accSanitizeCabins(raw, count, radius) {
    if (!Array.isArray(raw) || raw.length < 3) return accDefaultCabins(count, radius);
    return raw.slice(0, 24).map((c, i) => {
      const fallback = accDefaultCabins(raw.length, radius)[i];
      const x = Number(c && c.x);
      const y = Number(c && c.y);
      return {
        x: Number.isFinite(x) ? Math.max(-500, Math.min(500, x)) : fallback.x,
        y: Number.isFinite(y) ? Math.max(-500, Math.min(500, y)) : fallback.y
      };
    });
  }

  function accWheelConfig() {
    const file = window.CANNELLE_MAP_ANIMATIONS && window.CANNELLE_MAP_ANIMATIONS.wheel ? window.CANNELLE_MAP_ANIMATIONS.wheel : {};
    const draft = accAnimDraft().wheel || {};
    const cfg = Object.assign({}, ACC_WHEEL_DEFAULT, file, draft);
    cfg.cx = Math.max(0, Math.min(ACC_WORLD.width, Number(cfg.cx) || ACC_WHEEL_DEFAULT.cx));
    cfg.cy = Math.max(0, Math.min(ACC_WORLD.height, Number(cfg.cy) || ACC_WHEEL_DEFAULT.cy));
    cfg.diameter = Math.max(60, Math.min(500, Number(cfg.diameter) || ACC_WHEEL_DEFAULT.diameter));
    cfg.cabinRadius = Math.max(10, Math.min(350, Number(cfg.cabinRadius) || ACC_WHEEL_DEFAULT.cabinRadius));
    cfg.cabinSize = Math.max(8, Math.min(120, Number(cfg.cabinSize) || ACC_WHEEL_DEFAULT.cabinSize));
    cfg.cabinPivotX = Math.max(0, Math.min(100, Number(cfg.cabinPivotX)));
    if (!Number.isFinite(cfg.cabinPivotX)) cfg.cabinPivotX = ACC_WHEEL_DEFAULT.cabinPivotX;
    cfg.cabinPivotY = Math.max(0, Math.min(100, Number(cfg.cabinPivotY)));
    if (!Number.isFinite(cfg.cabinPivotY)) cfg.cabinPivotY = ACC_WHEEL_DEFAULT.cabinPivotY;
    cfg.cabinCount = Math.max(3, Math.min(24, Math.round(Number(cfg.cabinCount) || ACC_WHEEL_DEFAULT.cabinCount)));
    cfg.duration = Math.max(4, Math.min(120, Number(cfg.duration) || ACC_WHEEL_DEFAULT.duration));
    cfg.cabins = accSanitizeCabins(cfg.cabins, cfg.cabinCount, cfg.cabinRadius);
    cfg.cabinCount = cfg.cabins.length;
    return cfg;
  }

  function accSaveWheelDraft(patch) {
    const all = accAnimDraft();
    all.wheel = Object.assign({}, all.wheel || {}, patch);
    try { localStorage.setItem(ACC_ANIM_DRAFT_KEY, JSON.stringify(all)); } catch (e) { /* silencieux */ }
    return accWheelConfig();
  }

  function accSmokeConfig() {
    const file = window.CANNELLE_MAP_ANIMATIONS && window.CANNELLE_MAP_ANIMATIONS.smoke ? window.CANNELLE_MAP_ANIMATIONS.smoke : {};
    const draft = accAnimDraft().smoke || {};
    const cfg = Object.assign({}, ACC_EDITOR_FUTURE_DEFAULTS.smoke, file, draft);
    cfg.x = Math.max(0, Math.min(ACC_WORLD.width, Number(cfg.x) || ACC_EDITOR_FUTURE_DEFAULTS.smoke.x));
    cfg.y = Math.max(0, Math.min(ACC_WORLD.height, Number(cfg.y) || ACC_EDITOR_FUTURE_DEFAULTS.smoke.y));
    cfg.drift = Math.max(-200, Math.min(200, Number(cfg.drift) || 0));
    cfg.rise = Math.max(10, Math.min(300, Number(cfg.rise) || ACC_EDITOR_FUTURE_DEFAULTS.smoke.rise));
    cfg.size = Math.max(6, Math.min(120, Number(cfg.size) || ACC_EDITOR_FUTURE_DEFAULTS.smoke.size));
    cfg.count = Math.max(1, Math.min(12, Math.round(Number(cfg.count) || ACC_EDITOR_FUTURE_DEFAULTS.smoke.count)));
    cfg.duration = Math.max(1.2, Math.min(20, Number(cfg.duration) || ACC_EDITOR_FUTURE_DEFAULTS.smoke.duration));
    cfg.spread = Math.max(0, Math.min(40, Number(cfg.spread) || ACC_EDITOR_FUTURE_DEFAULTS.smoke.spread));
    return cfg;
  }

  function accSaveSmokeDraft(patch) {
    const all = accAnimDraft();
    all.smoke = Object.assign({}, all.smoke || {}, patch);
    try { localStorage.setItem(ACC_ANIM_DRAFT_KEY, JSON.stringify(all)); } catch (e) { /* silencieux */ }
    return accSmokeConfig();
  }

  function accSmokeMarkup(id, editorMode) {
    const s = accSmokeConfig();
    const smokeId = id || 'acm-smoke';
    const left = (s.x / ACC_WORLD.width * 100).toFixed(4);
    const top = (s.y / ACC_WORLD.height * 100).toFixed(4);
    const particles = Array.from({ length: s.count }, (_, i) => {
      const sway = ((i % 3) - 1) * s.spread;
      const drift = s.drift + sway;
      const delay = (-(s.duration / s.count) * i).toFixed(3);
      const size = (0.72 + (i % 4) * 0.12).toFixed(3);
      const opacity = (0.30 + (i % 5) * 0.08).toFixed(3);
      return `<span class="acm-smoke-puff" style="--puff-delay:${delay}s;--puff-drift:${drift}px;--puff-scale:${size};--puff-opacity:${opacity}"></span>`;
    }).join('');
    const handle = editorMode ? '<button type="button" class="acm-smoke-handle" id="acm-studio-smoke-handle" aria-label="Déplacer la source de fumée"></button>' : '';
    return `<div class="acm-smoke ${editorMode ? 'editor' : ''}" id="${smokeId}" aria-hidden="true" style="left:${left}%;top:${top}%;--acc-smoke-rise:${s.rise}px;--acc-smoke-size:${s.size}px;--acc-smoke-duration:${s.duration}s;">${handle}<div class="acm-smoke-puffs">${particles}</div></div>`;
  }

  function accWheelMarkup(id) {
    const w = accWheelConfig();
    const wheelId = id || 'acm-wheel';
    const left = (w.cx / ACC_WORLD.width * 100).toFixed(4);
    const top = (w.cy / ACC_WORLD.height * 100).toFixed(4);
    const width = (w.diameter / ACC_WORLD.width * 100).toFixed(4);
    const cabinSize = ((w.cabinSize / w.diameter) * 100).toFixed(4);
    const cabins = w.cabins.map((c, i) => {
      const x = (50 + c.x / w.diameter * 100).toFixed(4);
      const y = (50 + c.y / w.diameter * 100).toFixed(4);
      const px = Number(w.cabinPivotX).toFixed(3);
      const py = Number(w.cabinPivotY).toFixed(3);
      return `<span class="acm-wheel-cabin-anchor" data-cabin-index="${i}" style="left:${x}%;top:${y}%;width:${cabinSize}%;height:${cabinSize}%;--acc-cabin-pivot-x:${px}%;--acc-cabin-pivot-y:${py}%;transform:translate(-${px}%,-${py}%)"><span class="acm-wheel-cabin-wrap"><img class="acm-wheel-cabin" src="${w.cabin}" alt="" aria-hidden="true" draggable="false"></span></span>`;
    }).join('');
    return `<div class="acm-wheel" id="${wheelId}" aria-hidden="true" style="left:${left}%;top:${top}%;width:${width}%;--acc-wheel-duration:${w.duration}s;"><div class="acm-wheel-rotor"><img class="acm-wheel-structure" src="${w.structure}" alt="" aria-hidden="true" draggable="false">${cabins}</div></div>`;
  }

  function accRenderWheelLayer() {
    const old = document.getElementById('acm-wheel');
    if (!old) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = accWheelMarkup('acm-wheel');
    old.replaceWith(tmp.firstElementChild);
  }

  function accRenderSmokeLayer() {
    const old = document.getElementById('acm-smoke');
    if (!old) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = accSmokeMarkup('acm-smoke', false);
    old.replaceWith(tmp.firstElementChild);
  }

  /* ---------- Horloge unique de la grande roue ----------
     IMPORTANT : la roue et les cabines ne possèdent plus deux animations
     indépendantes. Un seul angle est calculé ici, puis la roue reçoit +angle
     et chaque cabine -angle. Comme les points d'ancrage des cabines sont des
     enfants directs du rotor, leur position locale reste strictement figée
     dans la roue : aucune dérive de trajectoire n'est possible. */
  const accWheelRuntime = { start: performance.now(), raf: 0 };

  function accApplyWheelAngle(el, angle) {
    if (!el) return;
    const a = ((Number(angle) || 0) % 360 + 360) % 360;
    el.style.setProperty('--acc-wheel-angle', `${a}deg`);
    el.style.setProperty('--acc-wheel-counter-angle', `${-a}deg`);
  }

  function accWheelAnimationFrame(now) {
    if (window.CANNELLE_LAND_ENABLED) return;
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cfg = accWheelConfig();
    document.querySelectorAll('.acm-wheel').forEach(el => {
      let angle = 0;
      if (!reduced) {
        if (el.id === 'acm-studio-wheel') {
          const studio = el.closest('.acm-studio');
          if (studio && studio.classList.contains('previewing')) {
            let t0 = Number(studio.dataset.wheelPreviewStart);
            if (!Number.isFinite(t0)) {
              t0 = now;
              studio.dataset.wheelPreviewStart = String(t0);
            }
            angle = ((now - t0) / 1000) * (360 / cfg.duration);
          }
        } else {
          angle = ((now - accWheelRuntime.start) / 1000) * (360 / cfg.duration);
        }
      }
      accApplyWheelAngle(el, angle);
    });
    accWheelRuntime.raf = requestAnimationFrame(accWheelAnimationFrame);
  }

  accWheelRuntime.raf = requestAnimationFrame(accWheelAnimationFrame);

  /* ---------- Textes modifiables ---------- */

  /* ============================================================
     1. ICÔNES
     ============================================================ */

  const A = {
    paw: '<svg viewBox="0 0 100 100" fill="currentColor"><ellipse cx="50" cy="63" rx="23" ry="19"/><ellipse cx="22" cy="42" rx="9.5" ry="12.5"/><ellipse cx="40" cy="25" rx="9.5" ry="12.5"/><ellipse cx="60" cy="25" rx="9.5" ry="12.5"/><ellipse cx="78" cy="42" rx="9.5" ry="12.5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>',
    scale: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 12h6M12 9v6"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5s5 4.4 5 9.8a5 5 0 0 1-10 0c0-1.5.7-2.6 1.5-3.5.5 1 1 2.3 1.9 2.4C10.2 8.7 9 5.8 12 2.5z"/></svg>',
    game: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="12" rx="5"/><path d="M7 11v4M5 13h4"/><circle cx="16" cy="11.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="18.5" cy="14" r="1.1" fill="currentColor" stroke="none"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12.5H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    news: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5h12v15H6a2 2 0 0 1-2-2z"/><path d="M16 8.5h4v9a2 2 0 0 1-4 0"/><path d="M7.5 8h5M7.5 11.5h5M7.5 15h3"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="14" rx="2.5"/><circle cx="12" cy="13" r="3.4"/><path d="M8 6l1.2-2h5.6L16 6"/></svg>',
    megaphone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 13 4v16l-10-6.5z"/><path d="M13 8.5h4a3 3 0 0 1 0 6h-1"/></svg>',
    quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.6-2.5 2-2.5 4"/><circle cx="12" cy="17" r=".7" fill="currentColor" stroke="none"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 11 12 4l8.5 7v9h-17z"/><path d="M9.5 20v-5.5h5V20"/><circle cx="17" cy="8" r=".6" fill="currentColor"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6.5" width="14" height="11" rx="2"/><path d="M16.5 10.5 21.5 7v10l-5-3.5z"/></svg>',
    wheel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2.5v7.3M12 14.2v7.3M2.5 12h7.3M14.2 12h7.3"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 4h3a2 2 0 0 1-2 5M7 4H4a2 2 0 0 0 2 5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5s-7.5-4.6-9.2-9.5C1.6 7.3 4 4 7.4 4c2 0 3.5 1.1 4.6 2.7C13.1 5.1 14.6 4 16.6 4 20 4 22.4 7.3 21.2 11c-1.7 4.9-9.2 9.5-9.2 9.5z"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4l3 3.2v2.8h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 12a8.5 8.5 0 0 1-12.4 7.5L3.5 20.5l1.1-4.3A8.5 8.5 0 1 1 20.5 12z"/></svg>',
    nugget: '<svg viewBox="0 0 100 100"><image href="images/currency/nugget-gold.webp" x="-13" y="-13" width="126" height="126" preserveAspectRatio="xMidYMid meet"/></svg>'
  };

  /* ============================================================
     2. CSS
     ============================================================ */

  /* ---------- Carte vivante (Cannelle World) affichée dès l'arrivée ----------
     Quand Cannelle World est actif, l'ancienne carte fixe n'est plus chargée.
     À sa place, l'accueil réserve tout de suite l'emplacement exact de la carte
     vivante et y affiche le décor (le terrain de la scène). land.js prend ensuite
     cet emplacement, dessine la ville dessous et fait disparaître le décor
     en fondu seulement quand toutes les images sont prêtes : plus d'écran vide. */
  const ACC_LAND_ON = !!window.CANNELLE_LAND_ENABLED;
  function accLandTerrain() {
    const s = window.CANNELLE_LAND_SCENE;
    const src = s && s.terrain && s.terrain.day;
    if (!src || typeof src !== 'string') return null;
    return { src: src.replace(/\.(png|jpe?g)$/i, '.webp'), width: s.width || 1735, height: s.height || 907 };
  }
  // Photo de la carte complète (bâtiments compris) prise par land.js à la visite précédente.
  // Clé contenant « Preview » : volontairement exclue de l'export de sauvegarde.
  const ACC_LAND_SNAPSHOT_KEY = 'cannelleLandHomePreview-v6';
  function accLandSnapshot() {
    try {
      const v = localStorage.getItem(ACC_LAND_SNAPSHOT_KEY);
      return v && v.startsWith('data:image/') ? v : null;
    } catch (e) { return null; }
  }
  function accLandShellMarkup() {
    const t = accLandTerrain();
    const w = t ? t.width : 1735, h = t ? t.height : 907;
    const img = accLandSnapshot() || (t && t.src);
    const bg = img ? ` style="background-image:url('${img.replace(/'/g, '%27')}')"` : '';
    // Même taille que la carte finale (land.js lui donne la proportion exacte de la scène).
    return `<div class="land" id="ld-home-early"><div class="ld-world-viewport"><canvas class="ld-map" tabindex="-1" aria-hidden="true" style="height:auto;aspect-ratio:${w} / ${h}"></canvas><div class="ld-map-wait" aria-hidden="true"${bg}></div></div></div>`;
  }
  if (ACC_LAND_ON && !accLandSnapshot()) {
    // Première visite : précharge le décor au plus tôt.
    const t = accLandTerrain();
    if (t) { const l = document.createElement('link'); l.rel = 'preload'; l.as = 'image'; l.href = t.src; document.head.appendChild(l); }
  }

  const accStyle = document.createElement('style');
  accStyle.textContent = `
body:has(#accueil.active) { overflow-x: hidden; }
#accueil .ld-world-viewport > .ld-map-wait { position: absolute; inset: 0; z-index: 6; background-color: #748c63; background-repeat: no-repeat; background-position: center; background-size: cover; pointer-events: none; transition: opacity .35s ease; }
#accueil .ld-world-viewport > .ld-map-wait.done { opacity: 0; }
body:has(#accueil.active) footer.ft-footer { margin-top: 0; }
.acc {
  --ink: #2B1D12; --ink2: #5a4332; --mute: #8a7261; --cream: #FBF6EE; --cream2: #F3E8D8; --line: #eadcc6;
  --brown: #8B5A2B; --caramel: #C97B3D; --gold: #E8B84B;
  --serif: 'Playfair Display', Georgia, serif; --sans: 'Inter', 'Nunito', system-ui, -apple-system, sans-serif;
  position: relative; width: 100vw; left: 50%; margin-left: -50vw; margin-top: -40px; margin-bottom: -80px;
  font-family: var(--sans); color: var(--ink); background: var(--cream); -webkit-font-smoothing: antialiased;
}
.acc *, .acc *::before, .acc *::after { box-sizing: border-box; }
.acc h1, .acc h2, .acc h3 { font-family: var(--serif); color: var(--ink); margin: 0; letter-spacing: -.01em; }
.acc p { margin: 0; }
.acc button { font-family: inherit; }
.acc-wrap { max-width: 1220px; margin: 0 auto; padding: 0 32px; }

/* ---------- Boutons ---------- */
.acc-btn { display: inline-flex; align-items: center; gap: 10px; height: 52px; padding: 0 26px; border-radius: 999px; border: none; cursor: pointer; font-weight: 700; font-size: .98rem; text-decoration: none; transition: transform .15s ease, box-shadow .2s ease, background .2s; white-space: nowrap; }
.acc-btn svg { width: 18px; height: 18px; }
.acc-btn.primary { background: var(--ink); color: #fff; box-shadow: 0 10px 24px rgba(43,29,18,.25); }
.acc-btn.primary:hover { transform: translateY(-2px); box-shadow: 0 14px 30px rgba(43,29,18,.32); }
.acc-btn.soft { background: #fff; color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--line); }
.acc-btn.soft:hover { box-shadow: inset 0 0 0 1.5px var(--ink); }
.acc-btn.gold { background: linear-gradient(135deg, #F7D57A, #E0A53A); color: #3a2410; box-shadow: 0 10px 24px rgba(224,165,58,.35); }
.acc-btn.gold:hover { transform: translateY(-2px); }

/* ---------- 1. Héros : la carte de Cannelle World ---------- */
.acc-hero {
  position: relative; overflow: hidden; padding: 46px 0 40px;
  background:
    radial-gradient(900px 420px at 90% 0%, rgba(232,184,75,.20), transparent 60%),
    linear-gradient(180deg, #FBF3E6 0%, #F6EADA 100%);
}
.acc-hero-top { display: flex; align-items: flex-end; justify-content: space-between; gap: 30px; margin-bottom: 26px; flex-wrap: wrap; }
.acc-greet { font-size: .82rem; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: var(--caramel); margin-bottom: 10px; display: flex; align-items: center; gap: 8px; }
.acc-greet i { font-style: normal; }
.acc-hero h1 { font-weight: 900; font-size: clamp(2.1rem, 4.2vw, 3.5rem); line-height: 1.04; letter-spacing: -.025em; }
.acc-hero h1 em { font-style: italic; color: var(--caramel); }
.acc .acc-hero-sub { margin-top: 12px; color: var(--ink2); font-size: 1.02rem; max-width: 560px; line-height: 1.55; }
.acc-hero-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
#accueil .acc .hero-buttons { display: flex; gap: 10px; flex-wrap: wrap; margin: 0; justify-content: flex-end; }
#accueil .acc .talk-prompt { display: inline-flex; align-items: center; gap: 8px; background: none; border: none; cursor: pointer; padding: 6px 0; font-family: var(--sans); font-weight: 600; font-size: .88rem; color: var(--brown); }
#accueil .acc .talk-prompt:hover { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
#accueil .acc .talk-prompt .talk-qmark { width: 20px; height: 20px; font-size: .72rem; background: var(--caramel); }

.acm { position: relative; border-radius: 26px; overflow: hidden; background: #cfe3ea; box-shadow: 0 30px 70px rgba(70,45,20,.22), 0 0 0 8px rgba(255,255,255,.65); }
.acm-scroll { overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }
.acm-scroll::-webkit-scrollbar { display: none; }
.acm-world { position: relative; width: 100%; aspect-ratio: 1734 / 907; }
.acm-world img.acm-img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; object-fit: fill; user-select: none; -webkit-user-drag: none; pointer-events: none; }
.acm-wheel { position: absolute; left: 0; top: 0; aspect-ratio: 1 / 1; transform: translate(-50%, -50%); pointer-events: none; z-index: 1; }
.acm-wheel-rotor { position: absolute; inset: 0; transform: rotate(var(--acc-wheel-angle, 0deg)); transform-origin: 50% 50%; will-change: transform; }
.acm-wheel-structure { position: absolute; inset: 0; width: 100%; height: 100%; display: block; object-fit: contain; user-select: none; -webkit-user-drag: none; pointer-events: none; }
.acm-wheel-cabin-anchor { position: absolute; pointer-events: none; }
.acm-wheel-cabin-wrap { position: absolute; inset: 0; transform-origin: var(--acc-cabin-pivot-x, 50%) var(--acc-cabin-pivot-y, 15.5%); transform: rotate(var(--acc-wheel-counter-angle, 0deg)); will-change: transform; }
.acm-wheel-cabin { width: 100%; height: 100%; display: block; object-fit: contain; user-select: none; -webkit-user-drag: none; pointer-events: none; filter: drop-shadow(0 2px 4px rgba(0,0,0,.12)); }
.acm-smoke { position: absolute; left: 0; top: 0; width: 1px; height: 1px; transform: translate(-50%, -100%); pointer-events: none; z-index: 2; }
.acm-smoke-puffs { position: absolute; left: 0; bottom: 0; width: 1px; height: 1px; }
.acm-smoke-puff { position: absolute; left: 0; bottom: 0; width: var(--acc-smoke-size, 18px); height: var(--acc-smoke-size, 18px); margin-left: calc(var(--acc-smoke-size, 18px) * -.5); margin-bottom: calc(var(--acc-smoke-size, 18px) * -.5); border-radius: 50%; background: radial-gradient(circle at 35% 35%, rgba(255,255,255,.88), rgba(255,255,255,.72) 42%, rgba(225,225,225,.34) 72%, rgba(255,255,255,0) 100%); filter: blur(1px); opacity: 0; animation: accSmokeRise var(--acc-smoke-duration, 5.4s) ease-in-out infinite; animation-delay: var(--puff-delay, 0s); }
@keyframes accSmokeRise { 0% { opacity: 0; transform: translate(0, 0) scale(.55); } 12% { opacity: var(--puff-opacity, .42); } 65% { opacity: calc(var(--puff-opacity, .42) * .75); } 100% { opacity: 0; transform: translate(var(--puff-drift, 18px), calc(var(--acc-smoke-rise, 62px) * -1)) scale(calc(1 + var(--puff-scale, .9))); } }
@media (prefers-reduced-motion: reduce) { .acm-wheel-rotor, .acm-wheel-cabin-wrap { will-change: auto; } .acm-smoke-puff { animation: none; opacity: .18; transform: translate(0, calc(var(--acc-smoke-rise, 62px) * -.35)) scale(.9); } }

/* ---------- Atelier Cannelle World : interface modulaire ---------- */
.acm-studio { position: fixed; inset: 0; z-index: 99999; display: flex; flex-direction: column; background: #15120f; color: #f8f2e8; font-family: var(--sans); }
.acm-studio * { box-sizing: border-box; }
.acm-studio-head { min-height: 62px; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 9px 14px; border-bottom: 1px solid rgba(255,255,255,.10); background: #211a16; flex: 0 0 auto; }
.acm-studio-title b { display: block; font-size: 1rem; }
.acm-studio-title span { display: block; margin-top: 2px; font-size: .72rem; color: #baa997; }
.acm-studio-tools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.acm-studio button { min-height: 36px; border: 1px solid rgba(255,255,255,.14); background: #302720; color: #fff; border-radius: 10px; padding: 0 11px; font: 700 .76rem var(--sans); cursor: pointer; }
.acm-studio button:hover { background: #43352a; }
.acm-studio button.primary { background: #d18442; border-color: #d18442; color: #21150b; }
.acm-studio button.danger { color: #ffc9c9; }
.acm-studio-zoom-label { min-width: 52px; text-align: center; font: 700 .72rem ui-monospace, Menlo, monospace; color: #f5d8ad; }
.acm-studio-body { flex: 1; min-height: 0; display: grid; grid-template-columns: 150px minmax(0,1fr) 330px; }
.acm-studio-nav { min-height: 0; overflow-y: auto; padding: 10px 8px; border-right: 1px solid rgba(255,255,255,.10); background: #1d1814; }
.acm-studio-nav-title { padding: 5px 8px 9px; font-size: .62rem; font-weight: 800; letter-spacing: .11em; text-transform: uppercase; color: #8f7e70; }
.acm-studio-nav button { width: 100%; min-height: 44px; margin-bottom: 5px; padding: 7px 9px; display: grid; grid-template-columns: 24px 1fr; gap: 7px; align-items: center; text-align: left; border-color: transparent; background: transparent; color: #d9ccbf; }
.acm-studio-nav button:hover { background: rgba(255,255,255,.06); }
.acm-studio-nav button.on { background: #3b2d23; border-color: rgba(255,209,102,.25); color: #fff; }
.acm-studio-nav button .ico { font-size: 1rem; text-align: center; }
.acm-studio-nav button .txt { min-width: 0; }
.acm-studio-nav button .txt b { display: block; font-size: .72rem; line-height: 1.15; }
.acm-studio-nav button .txt small { display: block; margin-top: 2px; color: #8f7e70; font-size: .58rem; font-weight: 700; }
.acm-studio-nav button.on .txt small { color: #d2b99c; }
.acm-studio-viewport { position: relative; overflow: hidden; min-width: 0; min-height: 0; background: #0d0c0b; cursor: grab; touch-action: none; outline: none; }
.acm-studio-viewport.panning { cursor: grabbing; }
.acm-studio-stage { position: absolute; left: 0; top: 0; transform-origin: 0 0; width: 1734px; height: 907px; box-shadow: 0 0 0 1px rgba(255,255,255,.14); }
.acm-studio-map { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; pointer-events: none; user-select: none; -webkit-user-drag: none; }
.acm-studio .acm-wheel { pointer-events: none; }
.acm-studio .acm-wheel-structure { pointer-events: auto; cursor: move; }
.acm-studio .acm-wheel-cabin-anchor { pointer-events: auto; cursor: grab; border-radius: 6px; }
.acm-studio .acm-wheel-cabin-anchor::before, .acm-studio .acm-wheel-cabin-anchor::after { display: none !important; }
.acm-studio.module-wheel .acm-wheel-cabin-anchor.selected { outline: 2px solid rgba(255,209,102,.86); outline-offset: 1px; background: rgba(255,209,102,.06); }
.acm-studio .acm-smoke { pointer-events: none; }
.acm-studio .acm-smoke-handle { position: absolute; left: 0; top: 0; width: 11px; height: 11px; transform: translate(-50%, -50%); border-radius: 50%; border: 2px solid #ffd166; background: #302720; box-shadow: 0 0 0 2px rgba(255,209,102,.16); cursor: grab; pointer-events: auto; opacity: .35; transition: opacity .15s, box-shadow .15s; }
.acm-studio.module-smoke .acm-smoke-handle { opacity: 1; box-shadow: 0 0 0 3px rgba(255,209,102,.18); }
.acm-studio.previewing .acm-wheel-cabin-anchor, .acm-studio.previewing .acm-wheel-structure, .acm-studio.previewing .acm-smoke-handle { pointer-events: none; }
.acm-studio-side { overflow-y: auto; min-height: 0; padding: 11px; background: #211a16; border-left: 1px solid rgba(255,255,255,.10); }
.acm-studio-inspector-title { position: sticky; top: -11px; z-index: 3; margin: -11px -11px 10px; padding: 13px 14px 11px; background: #211a16; border-bottom: 1px solid rgba(255,255,255,.08); }
.acm-studio-inspector-title b { display: block; font-size: .9rem; }
.acm-studio-inspector-title span { display: block; margin-top: 3px; color: #9d8c7d; font-size: .66rem; line-height: 1.35; }
.acm-studio-card { padding: 12px; margin-bottom: 9px; border: 1px solid rgba(255,255,255,.10); border-radius: 12px; background: rgba(255,255,255,.035); }
.acm-studio-card h3 { margin: 0 0 8px; color: #fff; font: 800 .78rem var(--sans); }
.acm-studio-card p { margin: 0 0 9px; color: #b8a795; font-size: .68rem; line-height: 1.45; }
.acm-studio-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
.acm-studio-field { min-width: 0; }
.acm-studio-field label { display: block; margin-bottom: 3px; color: #af9d8d; font-size: .63rem; font-weight: 700; }
.acm-studio-field input, .acm-studio-field select { width: 100%; height: 32px; border-radius: 8px; border: 1px solid rgba(255,255,255,.13); background: #12100e; color: #fff; padding: 0 8px; font: 700 .7rem ui-monospace, Menlo, monospace; }
.acm-studio-cabins { display: grid; grid-template-columns: repeat(6,1fr); gap: 4px; margin-bottom: 8px; }
.acm-studio-cabins button { min-height: 28px; padding: 0; border-radius: 7px; font-size: .68rem; }
.acm-studio-cabins button.on { background: #ffd166; border-color: #ffd166; color: #23170e; }
.acm-studio-row { display: flex; gap: 5px; flex-wrap: wrap; margin-top: 7px; }
.acm-studio-row button { flex: 1 1 auto; min-height: 32px; font-size: .66rem; }
.acm-studio-help { font-size: .66rem; color: #aa9887; line-height: 1.55; }
.acm-studio-status { color: #f1c98f; font: 700 .65rem ui-monospace, Menlo, monospace; margin-top: 7px; line-height: 1.45; }
.acm-studio-empty { padding: 18px 12px; border: 1px dashed rgba(255,255,255,.14); border-radius: 12px; color: #ab9a8b; font-size: .7rem; line-height: 1.55; }
.acm-studio-empty b { color: #fff; }
.acm-studio-footerhint { position: absolute; left: 12px; bottom: 10px; z-index: 4; pointer-events: none; background: rgba(24,20,17,.82); color: #d5c6b8; border: 1px solid rgba(255,255,255,.12); border-radius: 999px; padding: 5px 9px; font-size: .61rem; backdrop-filter: blur(5px); }
@media (max-width: 1050px) { .acm-studio-body { grid-template-columns: 58px minmax(0,1fr) 300px; } .acm-studio-nav { padding: 8px 5px; } .acm-studio-nav-title { display:none; } .acm-studio-nav button { grid-template-columns:1fr; padding:7px 4px; text-align:center; } .acm-studio-nav button .txt { display:none; } }
@media (max-width: 760px) { .acm-studio-head { align-items:flex-start; } .acm-studio-title span { display:none; } .acm-studio-body { grid-template-columns: 52px minmax(0,1fr); grid-template-rows:minmax(0,1fr) 245px; } .acm-studio-side { grid-column: 1 / -1; border-left:0; border-top:1px solid rgba(255,255,255,.1); } }
.acm-world.missing::after { content: "Image de la carte introuvable : images/carte/cannelle-land.png"; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; text-align: center; padding: 20px; font-weight: 700; color: var(--ink2); background: repeating-linear-gradient(45deg, #f3e8d8 0 14px, #efe2cf 14px 28px); }
svg.acm-zones { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.acm-zone { fill: rgba(255,255,255,0); stroke: transparent; stroke-width: 3; stroke-linejoin: round; cursor: pointer; vector-effect: non-scaling-stroke; transition: fill .2s, stroke .2s; outline: none; }
.acm-zone:hover, .acm-zone.on, .acm-zone:focus-visible { fill: rgba(255,255,255,.12); stroke: #fff; filter: url(#acm-glow); }
.acm-tags { position: absolute; inset: 0; pointer-events: none; }
.acm-tag { position: absolute; transform: translate(-50%, calc(-100% - 10px)) scale(.9); opacity: 0; background: #2B1D12; color: #fff; font-size: .8rem; font-weight: 700; padding: 6px 12px; border-radius: 999px; white-space: nowrap; box-shadow: 0 8px 18px rgba(0,0,0,.28); transition: opacity .18s, transform .18s; }
.acm-tag::after { content: ""; position: absolute; left: 50%; bottom: -5px; width: 10px; height: 10px; background: #2B1D12; transform: translateX(-50%) rotate(45deg); border-radius: 2px; }
.acm-tag.on { opacity: 1; transform: translate(-50%, calc(-100% - 10px)) scale(1); }

/* Mode placement */
svg.acm-edit-layer { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.acm.editing svg.acm-edit-layer { pointer-events: auto; cursor: crosshair; }
.acm.editing .acm-zone { pointer-events: none; }
.acm-edit-other { fill: rgba(255,255,255,.08); stroke: rgba(255,255,255,.75); stroke-width: 2; stroke-dasharray: 6 5; vector-effect: non-scaling-stroke; }
.acm-edit-cur { fill: rgba(232,184,75,.25); stroke: #E8B84B; stroke-width: 3; vector-effect: non-scaling-stroke; }
.acm-edit-pt { fill: #fff; stroke: #C2410C; stroke-width: 2; vector-effect: non-scaling-stroke; cursor: grab; }
.acm-edit { position: relative; background: #FFF8EC; border-top: 2px dashed #E8B84B; padding: 14px 18px; font-size: .8rem; display: none; }
.acm-edit.on { display: block; }
.acm-edit-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.acm-edit-head span { font-family: ui-monospace, Menlo, monospace; font-size: .76rem; color: var(--caramel); font-weight: 700; }
.acm-edit label { display: block; font-weight: 700; color: var(--ink2); margin-bottom: 8px; max-width: 360px; }
.acm-edit select { display: block; width: 100%; margin-top: 4px; height: 34px; border-radius: 8px; border: 1px solid var(--line); padding: 0 8px; font-family: inherit; }
.acm-edit p { color: var(--ink2); line-height: 1.4; margin: 0 0 10px; }
.acm-edit-btns { display: flex; flex-wrap: wrap; gap: 6px; }
.acm-edit-btns button { border: 1px solid var(--line); background: #fff; border-radius: 8px; padding: 6px 10px; font-size: .74rem; font-weight: 700; cursor: pointer; font-family: inherit; color: var(--ink); }
.acm-edit-btns button.ok { background: var(--ink); color: #fff; border-color: var(--ink); }

.acm-info { background: #fff; border-top: 1px solid var(--line); padding: 14px 18px; display: flex; align-items: center; gap: 14px; min-height: 74px; }
.acm-info-ic { width: 44px; height: 44px; border-radius: 14px; background: var(--cream2); color: var(--caramel); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.acm-info-ic svg { width: 22px; height: 22px; }
.acm-info-txt { flex: 1; min-width: 0; }
.acm-info-txt b { display: block; font-size: .98rem; }
.acm-info-txt span { display: block; font-size: .84rem; color: var(--ink2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.acm-info-txt span.hot { color: #C2410C; font-weight: 700; }
.acm-info .acc-btn { height: 42px; padding: 0 18px; font-size: .88rem; }
.acm-hint { display: none; }

/* ---------- Titres de section ---------- */
.acc-section { padding: 70px 0; }
.acc-kicker { font-size: .74rem; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; color: var(--caramel); margin-bottom: 10px; display: flex; align-items: center; gap: 8px; }
.acc-kicker::before { content: ""; width: 22px; height: 2px; background: currentColor; border-radius: 2px; }
.acc-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; margin-bottom: 28px; }
.acc-head h2 { font-size: clamp(1.8rem, 3.4vw, 2.6rem); font-weight: 800; line-height: 1.1; }
.acc-head p { color: var(--mute); margin-top: 8px; font-size: .98rem; }

/* ---------- 2. À la une (carrousel + ticker) ---------- */
#accueil .acc .hero-text { background: none; border-radius: 0; padding: 0; min-width: 0; flex: none; }
#accueil .acc .car-widget { aspect-ratio: 21 / 8; max-height: 440px; border-radius: 28px; margin-bottom: 14px; box-shadow: 0 24px 50px rgba(58,42,30,.18); }
#accueil .acc .car-slide-overlay { padding: 34px 38px; background: linear-gradient(0deg, rgba(20,12,6,.82) 0%, rgba(20,12,6,.2) 65%, transparent 100%); }
#accueil .acc .car-slide-title { font-size: clamp(1.4rem, 3vw, 2.2rem); }
#accueil .acc .car-slide-sub { font-size: .95rem; }
#accueil .acc .tk-bar { border-radius: 16px; background: var(--ink); padding: 13px 0; margin-bottom: 0; }
#accueil .acc .tk-item { font-family: var(--sans); font-weight: 600; font-size: .88rem; }

/* ---------- 3. Ton espace ---------- */
.acc-dash { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.acc-stat { background: #fff; border-radius: 24px; padding: 22px; border: 1px solid var(--line); cursor: pointer; transition: transform .2s ease, box-shadow .2s ease; position: relative; overflow: hidden; display: flex; flex-direction: column; min-height: 176px; }
.acc-stat:hover { transform: translateY(-4px); box-shadow: 0 18px 36px rgba(90,55,25,.12); }
.acc-stat-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.acc-stat-top span { font-size: .78rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--mute); }
.acc-stat-top i { width: 38px; height: 38px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-style: normal; }
.acc-stat-top i svg { width: 20px; height: 20px; }
.acc-stat-val { font-family: var(--serif); font-size: 2.3rem; font-weight: 900; line-height: 1; letter-spacing: -.02em; }
.acc-stat-val small { font-family: var(--sans); font-size: .9rem; font-weight: 600; color: var(--mute); letter-spacing: 0; }
.acc-stat-sub { font-size: .84rem; color: var(--ink2); margin-top: auto; padding-top: 12px; line-height: 1.4; }
.acc-stat-sub b { color: var(--ink); }
.acc-days { display: flex; gap: 5px; margin-top: 12px; }
.acc-days i { flex: 1; height: 7px; border-radius: 99px; background: var(--cream2); }
.acc-days i.on { background: linear-gradient(90deg, #F2A541, #E25822); }
.acc-bar { height: 8px; background: var(--cream2); border-radius: 99px; overflow: hidden; margin-top: 12px; }
.acc-bar i { display: block; height: 100%; background: linear-gradient(90deg, var(--caramel), var(--gold)); border-radius: 99px; transition: width .8s ease; }
.acc-stat.dark { background: var(--ink); border-color: var(--ink); color: #fff; }
.acc-stat.dark .acc-stat-top span, .acc-stat.dark .acc-stat-sub { color: #d8c7b2; }
.acc-stat.dark .acc-stat-val { color: #fff; }
.acc-stat.dark .acc-stat-sub b { color: var(--gold); }

/* ---------- 4. Tout l'univers (bento) ---------- */
.acc-bento { display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 200px; gap: 16px; }
#accueil .acc .acc-tile {
  position: relative; overflow: hidden; border-radius: 26px; padding: 24px; cursor: pointer; border: none; box-shadow: none;
  display: flex; flex-direction: column; text-align: left; color: var(--ink); background: var(--tile, #fff);
  transition: transform .25s ease, box-shadow .25s ease;
}
#accueil .acc .acc-tile:hover { transform: translateY(-5px); box-shadow: 0 22px 44px rgba(60,35,15,.16); }
.acc-tile .acc-tile-ic { width: 46px; height: 46px; border-radius: 14px; background: rgba(255,255,255,.7); display: flex; align-items: center; justify-content: center; color: var(--tc, var(--brown)); margin-bottom: 14px; }
.acc-tile .acc-tile-ic svg { width: 24px; height: 24px; }
.acc-tile .acc-tile-deco { position: absolute; right: -18px; bottom: -22px; width: 150px; height: 150px; color: var(--tc, var(--brown)); opacity: .12; transition: transform .5s ease; pointer-events: none; }
.acc-tile:hover .acc-tile-deco { transform: rotate(-10deg) scale(1.08); }
.acc-tile .acc-tile-deco svg { width: 100%; height: 100%; }
.acc-tile h3, #accueil .acc .acc-tile h3 { font-size: 1.35rem; font-weight: 800; margin: 0 0 6px; position: relative; color: var(--ink); }
.acc-tile p, #accueil .acc .acc-tile p { font-size: .88rem; font-weight: 400; line-height: 1.5; color: var(--ink2); max-width: 340px; position: relative; margin: 0; }
.acc-tile .acc-go { margin-top: auto; padding-top: 12px; font-size: .84rem; font-weight: 700; color: var(--tc, var(--brown)); display: inline-flex; align-items: center; gap: 6px; position: relative; }
.acc-tile .acc-go svg { width: 15px; height: 15px; transition: transform .2s; }
.acc-tile:hover .acc-go svg { transform: translateX(4px); }
.acc-badge { position: absolute; top: 18px; right: 18px; z-index: 2; height: 26px; padding: 0 11px; border-radius: 999px; font-size: .72rem; font-weight: 800; display: inline-flex; align-items: center; gap: 5px; background: #fff; color: var(--ink); box-shadow: 0 4px 12px rgba(0,0,0,.08); }
.acc-badge.hot { background: #E25822; color: #fff; }
.acc-badge.hot::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: #fff; animation: accPulse 1.4s infinite; }
@keyframes accPulse { 50% { opacity: .3; } }
.acc-tile.big { grid-column: span 2; grid-row: span 2; padding: 32px; }
#accueil .acc .acc-tile.big h3 { font-size: 2.1rem; }
#accueil .acc .acc-tile.big p { font-size: 1rem; }
.acc-tile.big .acc-tile-ic { width: 58px; height: 58px; border-radius: 18px; }
.acc-tile.big .acc-tile-ic svg { width: 30px; height: 30px; }
.acc-tile.big .acc-tile-deco { width: 300px; height: 300px; right: -40px; bottom: -50px; }
.acc-tile.wide { grid-column: span 2; }
#accueil .acc .acc-tile.dark h3, .acc-tile.dark .acc-go { color: #fff; }
#accueil .acc .acc-tile.dark p { color: rgba(255,255,255,.78); }
.acc-tile.dark .acc-tile-ic { background: rgba(255,255,255,.14); color: #fff; }
.acc-tile.dark .acc-tile-deco { color: #fff; opacity: .1; }
.acc-games-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 18px; position: relative; }
.acc-games-row span { background: rgba(255,255,255,.14); color: #fff; font-size: .78rem; font-weight: 700; padding: 6px 12px; border-radius: 999px; backdrop-filter: blur(4px); }

.acc-tile.tirage .acc-tile-ic { color: #F7D57A; }
#accueil .acc .acc-tile.tirage h3 { color: #FFE9B0; text-shadow: 0 0 18px rgba(232,184,75,.5); }
.acc-tile.tirage .acc-go { color: #F7D57A; }
.acc-sparkle { position: absolute; width: 6px; height: 6px; border-radius: 50%; background: #F7D57A; box-shadow: 0 0 10px #F7D57A; animation: accTw 2.4s infinite; }
@keyframes accTw { 50% { opacity: .15; transform: scale(.5); } }

/* ---------- 5. Fiche d'identité ---------- */
.acc-id { background: var(--ink); color: #fff; position: relative; overflow: hidden; }
.acc-id::after { content: ""; position: absolute; right: -120px; top: -120px; width: 420px; height: 420px; border-radius: 50%; background: radial-gradient(circle, rgba(232,184,75,.18), transparent 70%); }
.acc-id .acc-head h2 { color: #fff; }
.acc-id .acc-head p { color: #c9b69e; }
.acc-id .acc-kicker { color: var(--gold); }
.acc-nums { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; position: relative; z-index: 1; }
.acc-num { padding: 8px 26px; border-left: 1px solid rgba(255,255,255,.14); }
.acc-num:first-child { border-left: none; padding-left: 0; }
.acc-num b { font-family: var(--serif); font-size: clamp(2.6rem, 5vw, 4rem); font-weight: 900; line-height: 1; display: block; color: #fff; letter-spacing: -.02em; }
.acc-num b small { font-size: .4em; color: var(--gold); font-weight: 700; margin-left: 4px; letter-spacing: 0; }
.acc-num span { display: block; margin-top: 10px; font-size: .9rem; color: #d8c7b2; line-height: 1.45; }

.acc-end { height: 90px; }

/* ---------- Apparition au défilement ---------- */
.acc-reveal { opacity: 0; transform: translateY(24px); transition: opacity .7s ease, transform .7s ease; }
.acc-reveal.in { opacity: 1; transform: none; }

/* ---------- Mobile ---------- */
@media (max-width: 1000px) {
  .acc-hero-actions { align-items: flex-start; }
  #accueil .acc .hero-buttons { justify-content: flex-start; }
  .acc-dash { grid-template-columns: 1fr 1fr; }
  .acc-bento { grid-template-columns: 1fr 1fr; grid-auto-rows: 190px; }
  .acc-nums { grid-template-columns: 1fr 1fr; gap: 26px 0; }
  .acc-num:nth-child(3) { border-left: none; padding-left: 0; }
}
@media (max-width: 640px) {
  .acc-wrap { padding: 0 18px; }
  .acc-hero { padding: 30px 0 30px; }
  .acc-hero h1 { font-size: 2.2rem; }
  .acc-btn { height: 48px; padding: 0 20px; font-size: .92rem; }
  .acm { border-radius: 22px; box-shadow: 0 18px 40px rgba(70,45,20,.2), 0 0 0 5px rgba(255,255,255,.65); }
  .acm-world { min-width: 1000px; }
  .acm-info { padding: 12px 14px; }
  .acm-info .acc-btn { height: 38px; padding: 0 14px; }
  .acm-info-txt span { white-space: normal; }
  .acm-hint { display: flex; align-items: center; justify-content: center; gap: 6px; font-size: .8rem; color: var(--mute); margin-top: 10px; }
  .acm-hint svg { width: 14px; height: 14px; }
  .acc-section { padding: 50px 0; }
  .acc-head { flex-direction: column; align-items: flex-start; }
  #accueil .acc .car-widget { aspect-ratio: 4 / 3; border-radius: 20px; }
  #accueil .acc .car-slide-overlay { padding: 20px; }
  .acc-dash { gap: 10px; }
  .acc-stat { padding: 16px; min-height: 150px; border-radius: 20px; }
  .acc-stat-val { font-size: 1.8rem; }
  .acc-bento { grid-template-columns: 1fr; grid-auto-rows: auto; gap: 12px; }
  .acc-tile.big, .acc-tile.wide { grid-column: auto; grid-row: auto; }
  #accueil .acc .acc-tile { min-height: 160px; padding: 20px; }
  #accueil .acc .acc-tile.big h3 { font-size: 1.7rem; }
  .acc-tile.big { min-height: 250px !important; }
  .acc-nums { grid-template-columns: 1fr 1fr; }
  .acc-num { padding: 0 14px; }
  .acc-num:nth-child(odd) { border-left: none; padding-left: 0; }
}
`;
  accStyle.textContent += `
/* Accueil intégré : un seul titre, puis le monde. */
#accueil .acc-hero { padding: 32px 0 28px; background: var(--cream); }
#accueil .acc-hero-top { margin: 0 0 22px; display: block; }
#accueil h1.acc-greet { display: block; margin: 0; color: var(--ink);
  font-family: var(--serif); font-weight: 900;
  font-size: clamp(2.1rem, 4.2vw, 3.5rem); line-height: 1.12;
  letter-spacing: -.025em; text-transform: none; overflow-wrap: anywhere; }
@media (max-width: 600px) {
  #accueil .acc-hero { padding: 24px 0 20px; }
  #accueil .acc-hero-top { margin-bottom: 18px; }
  #accueil h1.acc-greet { font-size: clamp(2rem, 8vw, 2.6rem); }
}
`;
  document.head.appendChild(accStyle);

  /* ============================================================
     3. OUTILS + DONNÉES EN DIRECT (lues via les ponts des autres
     fichiers — si l'un manque, l'accueil fonctionne quand même)
     ============================================================ */

  function accEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function accCall(name, fallback) {
    try { return typeof window[name] === 'function' ? window[name]() : fallback; } catch (e) { return fallback; }
  }
  function accName() { return (window.cannelleAccountName || '').trim(); }
  let greetingVariant=0;
  function accGreeting() {
    const date=new Date(),h=date.getHours(),weekend=[0,6].includes(date.getDay());
    let texts,icon;
    if(h<5||h>=23){texts=['Toujours debout ?','Une petite visite sous les étoiles ?'];icon='moon';}
    else if(h<9){texts=['Bonjour','Déjà debout ? Cannelle aussi !'];icon='sun';}
    else if(h<12){texts=weekend?['Un doux week-end avec Cannelle','Bonjour']:['Bonjour','Prêt pour une belle journée ?'];icon='sun';}
    else if(h<18){texts=['Bon après-midi','Une petite pause avec Cannelle ?'];icon='sun';}
    else if(h<21){texts=['Bonsoir','Heureux de te retrouver ce soir'];icon='moon';}
    else{ texts=['Une soirée au calme ?','Encore un moment avec Cannelle ?'];icon='moon'; }
    return {text:texts[greetingVariant%texts.length],icon};
  }
  function accShopOrders() {
    try { return (JSON.parse(localStorage.getItem('cannelleOrders') || '[]') || []).filter(o => o && o.kind === 'boutique'); } catch (e) { return []; }
  }
  function accData() {
    const nuggets = accCall('cannelleGetNuggets', 0) || 0;
    const streakObj = accCall('cannelleGetDailyStreak', null) || {};
    const album = accCall('cannelleGetAlbumProgress', null) || { unlocked: 0, total: 22 };
    const unreadNews = accCall('cannelleGetUnreadBlogCount', 0) || 0;
    const latestNews = accCall('cannelleGetLatestUnreadBlogArticle', null);
    const freeDraw = !!accCall('cannelleIsDrawFreeAvailable', false);
    const msgs = accCall('cannelleGetUnreadMessageCount', 0) || 0;
    const parcels = accCall('cannelleOrdersAttentionCount', 0) || 0;
    const orders = accShopOrders();
    const newShop = accCall('cannelleGetNewBoutiqueCount', 0) || 0;
    return { nuggets, streak: streakObj.streak || 0, album, unreadNews, latestNews, freeDraw, msgs, parcels, orders, newShop };
  }

  function accNav(target) {
    if (typeof window.navigateTo === 'function') window.navigateTo(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ============================================================
     4. STRUCTURE
     ============================================================ */

  accSection.innerHTML = `
    <div class="acc" id="acc">

      <!-- 1. Héros : la carte de Cannelle World -->
      <section class="acc-hero">
        <div class="acc-wrap">
          <header class="acc-hero-top">
            <button class="acc-greet-icon" id="acc-greet-icon" type="button" title="Un autre petit mot" aria-label="Afficher un autre petit mot"></button><h1 class="acc-greet" id="acc-greet"></h1>
          </header>
          <div class="acm" id="acm"${ACC_LAND_ON ? ' style="display:none"' : ''}>
            <div class="acm-scroll" id="acm-scroll">
              <div class="acm-world" id="acm-world" style="aspect-ratio:${ACC_WORLD.width} / ${ACC_WORLD.height}">
                <img class="acm-img" id="acm-img" ${ACC_LAND_ON ? '' : `src="${ACC_WORLD.image}"`} alt="Carte de Cannelle World" draggable="false">
                ${ACC_LAND_ON ? '' : accWheelMarkup()}
                ${ACC_LAND_ON ? '' : accSmokeMarkup('acm-smoke', false)}
                <svg class="acm-zones" id="acm-zones" viewBox="0 0 ${ACC_WORLD.width} ${ACC_WORLD.height}" preserveAspectRatio="none"></svg>
                <svg class="acm-edit-layer" id="acm-edit-layer" viewBox="0 0 ${ACC_WORLD.width} ${ACC_WORLD.height}" preserveAspectRatio="none"></svg>
                <div class="acm-tags" id="acm-tags"></div>
              </div>
            </div>
            <div class="acm-edit" id="acm-edit"></div>
            <div class="acm-info" id="acm-info"></div>
          </div>
          ${ACC_LAND_ON ? accLandShellMarkup() : `<div class="acm-hint">${A.arrow} Fais glisser la carte pour tout explorer</div>`}
        </div>
      </section>

      <dialog id="acc-world-panel" class="acc acc-world-panel" aria-labelledby="acc-world-title">
        <header class="acc-world-panel-head"><div><small>CANNELLE WORLD</small><h2 id="acc-world-title">Mon espace</h2></div><button type="button" data-world-close aria-label="Fermer mon espace">×</button></header>
      <!-- 2. À la une : le carrousel et le ticker viennent s'insérer dans .hero-text -->
      <section class="acc-section" style="padding-bottom:20px">
        <div class="acc-wrap">
          <div class="acc-head acc-reveal"><div><div class="acc-kicker">À la une</div><h2>Quoi de neuf sur Cannelle World ?</h2></div></div>
          <div class="acc-feature hero-text acc-reveal"></div>
        </div>
      </section>

      <!-- 3. Ton espace -->
      <section class="acc-section" style="padding-top:50px">
        <div class="acc-wrap">
          <div class="acc-head acc-reveal"><div><div class="acc-kicker">Ton espace</div><h2 id="acc-dash-title">Où en es-tu ?</h2><p>Ta progression sur le site, mise à jour en direct.</p></div></div>
          <div class="acc-dash acc-reveal" id="acc-dash"></div>
        </div>
      </section>

      <!-- 5. Fiche d'identité -->
      <section class="acc-section acc-id">
        <div class="acc-wrap">
          <div class="acc-head"><div><div class="acc-kicker">Fiche d'identité</div><h2>Cannelle en quelques chiffres</h2><p>Des données officielles, vérifiées par personne.</p></div></div>
          <div class="acc-nums" id="acc-nums">
            <div class="acc-num"><b data-count="34">0<small>km/h</small></b><span>Vitesse de pointe, chronométrée dans le couloir</span></div>
            <div class="acc-num"><b data-count="6">0<small>kg</small></b><span>De pure élégance, poids de compétition</span></div>
            <div class="acc-num"><b data-count="1">0<small>mandat</small></b><span>Ex-président des États-Unis (officieux)</span></div>
            <div class="acc-num"><b data-count="22" id="acc-num-photos">0<small>photos</small></b><span>Rares, cachées un peu partout sur le site</span></div>
          </div>
        </div>
      </section>

      </dialog>
    </div>
  `;

  const $ = (id) => document.getElementById(id);
  const worldPanel = $('acc-world-panel');
  document.body.append(worldPanel);
  worldPanel.querySelector('[data-world-close]').onclick = () => worldPanel.close();
  worldPanel.addEventListener('click', e => { if (e.target === worldPanel) { const r=worldPanel.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) worldPanel.close(); } });
  window.cannelleOpenWorldSpace = () => { accRenderAll(); if (!worldPanel.open) worldPanel.showModal(); };
  window.addEventListener('cannelle:navigate', () => { if (worldPanel.open) worldPanel.close(); });

  /* ============================================================
     5 bis. LA CARTE DE CANNELLE WORLD (image maître + zones)
     ------------------------------------------------------------
     L'image est l'unique visuel de la carte. Par-dessus, un calque
     SVG invisible utilise EXACTEMENT le repère de l'image
     (ACC_WORLD.width × ACC_WORLD.height) : toutes les coordonnées
     sont en pixels de l'image source, et le navigateur les met à
     l'échelle tout seul. Les zones restent donc collées aux
     bâtiments sur tous les écrans.

     Retracer une zone : mode créateur → onglet Accueil → « Mode
     placement ». Le bouton « Télécharger » produit carte-zones.js,
     à déposer à côté des autres fichiers : il est chargé
     automatiquement et remplace les zones par défaut ci-dessous.
     ============================================================ */


  // Les 11 lieux. zone = polygone [x, y] en pixels de l'image maître.
  const ACC_PLACES = [
    { key: 'album', name: 'Le Musée', page: 'Album', icon: A.camera, desc: 'Les photos rares de Cannelle, à débloquer partout sur le site.',
      zone: [[240, 240], [270, 211], [326, 211], [356, 240], [356, 286], [336, 301], [250, 301], [240, 286]] },
    { key: 'quiz', name: "L'École", page: 'Quiz', icon: A.quiz, desc: 'Connais-tu vraiment Cannelle ? Passe l\'examen.',
      zone: [[681, 262], [691, 245], [764, 230], [767, 208], [782, 201], [798, 212], [799, 270], [781, 286], [700, 291], [683, 281]] },
    { key: 'petition', name: 'La Mairie', page: 'Pétitions', icon: A.megaphone, desc: 'Des causes essentielles, comme les nuggets gratuits à vie.',
      zone: [[340, 395], [372, 368], [386, 351], [460, 368], [476, 385], [477, 440], [420, 453], [342, 441]] },
    { key: 'reseau', name: "L'Antenne", page: 'Réseau', icon: A.phone, desc: 'Le fil social de Cannelle et ses publications.',
      zone: [[1222, 55], [1233, 55], [1248, 160], [1253, 215], [1256, 241], [1189, 241], [1193, 215], [1198, 160]] },
    { key: 'commande', name: 'Le Studio', page: 'Personnalisation', icon: A.video, desc: 'Photo, vidéo ou vrai échange avec Cannelle, sur commande.',
      zone: [[1480, 325], [1500, 300], [1560, 290], [1568, 262], [1595, 253], [1617, 265], [1619, 295], [1651, 335], [1656, 360], [1560, 373], [1480, 353]] },
    { key: 'fiche', name: 'La Maison', page: 'Univers', icon: A.home, desc: 'La maison de Cannelle : explore chaque pièce et retrouve les objets cachés.',
      zone: [[1195, 440], [1210, 420], [1240, 397], [1258, 399], [1271, 410], [1286, 432], [1283, 462], [1240, 471], [1198, 461]] },
    { key: 'tirage', name: 'La Grande Roue', page: 'Tirage', icon: A.wheel, desc: 'Un booster gratuit chaque jour : des cartes à collectionner pour ton album.',
      zone: [[828, 457], [819, 432], [819, 406], [828, 381], [845, 361], [868, 348], [894, 343], [920, 348], [943, 361], [960, 381], [969, 406], [969, 432], [960, 457], [944, 470], [950, 512], [840, 512], [846, 470]] },
    { key: 'defis', name: 'Le Stade', page: 'Défis', icon: A.trophy, desc: 'Des missions à accomplir, des Nuggets à la clé.',
      zone: [[1452, 545], [1462, 482], [1490, 482], [1492, 500], [1600, 495], [1640, 500], [1642, 478], [1668, 478], [1668, 540], [1662, 575], [1620, 600], [1560, 609], [1490, 601], [1452, 578]] },
    { key: 'boutique', name: 'La Boutique', page: 'Boutique', icon: A.bag, desc: 'Cannelle & Co : collabs officielles et suivi de colis.',
      zone: [[1150, 640], [1152, 612], [1175, 597], [1235, 595], [1255, 615], [1262, 640], [1255, 675], [1200, 684], [1152, 670]] },
    { key: 'jeux', name: "L'Arcade", page: 'Mini-jeux', icon: A.game, desc: 'Morpion, Nuggets Blast, Triomino : bats Cannelle !',
      zone: [[278, 560], [295, 527], [420, 522], [448, 545], [452, 590], [440, 610], [390, 623], [282, 606]] },
    { key: 'blog', name: 'Le Kiosque', page: 'Actualité', icon: A.news, desc: 'Le Petit Cannelle, le quotidien officieux du quartier.',
      zone: [[650, 640], [660, 614], [740, 617], [748, 635], [751, 690], [722, 699], [655, 691]] }
  ];

  // Repères pour les prochaines étapes (grande roue animée, fumée…)
  const ACC_MAP_ANCHORS = {
    wheelCenter: { x: 894, y: 419, radius: 72 },
    chimney: { x: 1258, y: 395 }
  };

  const ACC_ZONES_DRAFT_KEY = 'cannelleMapZonesDraft';

  // Zones en vigueur : brouillon du mode placement > carte-zones.js > valeurs par défaut
  function accZone(key) {
    try {
      const draft = JSON.parse(localStorage.getItem(ACC_ZONES_DRAFT_KEY) || 'null');
      if (draft && draft[key] && draft[key].length >= 3) return draft[key];
    } catch (e) { /* silencieux */ }
    const file = window.CANNELLE_MAP_ZONES;
    if (file && file[key] && file[key].length >= 3) return file[key];
    const p = ACC_PLACES.find(x => x.key === key);
    return p ? p.zone : [];
  }
  function accPolyStr(pts) { return pts.map(p => p[0] + ',' + p[1]).join(' '); }
  function accZoneBox(pts) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    pts.forEach(([x, y]) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); });
    return { minX, minY, maxX, maxY, cx: (minX + maxX) / 2 };
  }

  // Pastilles de statut, réutilisées par la barre d'info et « Surprends-moi »
  function accPlaceStatus(key, d) {
    switch (key) {
      case 'blog': return d.unreadNews ? { badge: String(d.unreadNews), text: `${d.unreadNews} article${d.unreadNews > 1 ? 's' : ''} à lire${d.latestNews ? ' · « ' + d.latestNews.title + ' »' : ''}`, hot: true } : null;
      case 'tirage': return d.freeDraw ? { badge: '!', text: 'Ton tirage gratuit du jour t\'attend !', hot: true } : null;
      case 'boutique': return d.parcels ? { badge: '1', text: 'Un colis est arrivé : ouvre-le !', hot: true } : (d.orders.some(o => !o.unboxed) ? { text: 'Un colis est en route vers toi.' } : null);
      case 'album': return { text: `${d.album.unlocked} / ${d.album.total} photos débloquées` };
      default: return null;
    }
  }

  let accMapActive = null;
  let accPointer = 'mouse';
  function accShowInfo(key) {
    const p = ACC_PLACES.find(x => x.key === key);
    const d = accData();
    const info = $('acm-info');
    if (!p) {
      const hot = ACC_PLACES.map(x => ({ p: x, s: accPlaceStatus(x.key, d) })).filter(x => x.s && x.s.hot);
      info.innerHTML = `<span class="acm-info-ic">${A.paw}</span><div class="acm-info-txt"><b>Bienvenue à Cannelle World</b><span class="${hot.length ? 'hot' : ''}">${hot.length ? hot.map(x => x.p.name).join(', ') + (hot.length > 1 ? ' ont' : ' a') + ' du nouveau pour toi !' : 'Survole un bâtiment pour le découvrir, clique pour y entrer.'}</span></div>`;
      return;
    }
    const st = accPlaceStatus(key, d);
    info.innerHTML = `<span class="acm-info-ic">${p.icon}</span><div class="acm-info-txt"><b>${accEsc(p.name)} · ${accEsc(p.page)}</b><span class="${st && st.hot ? 'hot' : ''}">${accEsc(st ? st.text : p.desc)}</span></div><button class="acc-btn primary" type="button" data-acm-go="${p.key}">Entrer ${A.arrow}</button>`;
  }

  function accSetActive(key) {
    accMapActive = key;
    document.querySelectorAll('.acm-zone').forEach(z => z.classList.toggle('on', z.dataset.acm === key));
    document.querySelectorAll('.acm-tag').forEach(t => t.classList.toggle('on', t.dataset.acmTag === key));
    accShowInfo(key);
  }

  function accBuildZones() {
    const svg = $('acm-zones');
    const tags = $('acm-tags');
    svg.innerHTML = `
      <defs><filter id="acm-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      ${ACC_PLACES.map(p => `<polygon class="acm-zone" data-acm="${p.key}" points="${accPolyStr(accZone(p.key))}" role="button" tabindex="0" aria-label="${accEsc(p.name)} (${accEsc(p.page)})"/>`).join('')}`;
    tags.innerHTML = ACC_PLACES.map(p => {
      const b = accZoneBox(accZone(p.key));
      return `<span class="acm-tag" data-acm-tag="${p.key}" style="left:${(b.cx / ACC_WORLD.width * 100).toFixed(3)}%;top:${(b.minY / ACC_WORLD.height * 100).toFixed(3)}%">${accEsc(p.name)}</span>`;
    }).join('');
    // Sur écran tactile, le navigateur simule un survol juste avant le clic :
    // on retient donc le type de pointeur (doigt / souris) au moment de l'appui.
    svg.querySelectorAll('.acm-zone').forEach(z => {
      const key = z.dataset.acm;
      z.addEventListener('pointerdown', e => {
        accPointer = e.pointerType;
        z.dataset.wasActive = accMapActive === key ? '1' : '0';
      });
      z.addEventListener('mouseenter', () => { if (!accEditor.on && accPointer !== 'touch') accSetActive(key); });
      z.addEventListener('focus', () => { if (!accEditor.on && accPointer !== 'touch') accSetActive(key); });
      z.addEventListener('click', () => {
        if (accEditor.on) return;
        // Au doigt : 1er toucher = sélection (contour + nom), 2e toucher = entrer
        if (accPointer === 'touch' && z.dataset.wasActive !== '1') { accSetActive(key); return; }
        accGoPlace(key);
      });
      z.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); accGoPlace(key); } });
    });
  }

  function accRenderMap() {
    if (window.CANNELLE_LAND_ENABLED) return;
    const world = $('acm-world');
    if (!world.dataset.built) {
      world.dataset.built = '1';
      accBuildZones();
      // Sur écran tactile, le navigateur simule une « sortie de souris » juste
      // après chaque toucher : on l'ignore. Toucher le décor désélectionne.
      $('acm').addEventListener('mouseleave', () => { if (!accEditor.on && accPointer !== 'touch') accSetActive(null); });
      world.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') accPointer = e.pointerType; });
      world.addEventListener('click', e => {
        if (!accEditor.on && accPointer === 'touch' && !e.target.closest('.acm-zone')) accSetActive(null);
      });
      const img = $('acm-img');
      img.addEventListener('error', () => { world.classList.add('missing'); });
      // Sur téléphone la carte est plus large que l'écran : on la centre sur la Grande Roue
      requestAnimationFrame(() => {
        const sc = $('acm-scroll');
        sc.scrollLeft = (sc.scrollWidth * (accWheelConfig().cx / ACC_WORLD.width)) - sc.clientWidth / 2;
      });
    }
    if (!accEditor.on) accShowInfo(accMapActive);
  }

  function accGoPlace(key) { accNav(key); }

  /* ------------------------------------------------------------
     MODE PLACEMENT (développement uniquement)
     Affiche toutes les zones, permet de les retracer au clic, de
     déplacer leurs points et d'exporter carte-zones.js. Affiche
     aussi les coordonnées du curseur dans le repère de l'image.
     ------------------------------------------------------------ */

  const accEditor = { on: false, key: ACC_PLACES[0].key, drawing: false, pts: [], drag: -1 };

  function accEditorDraft() {
    try { return JSON.parse(localStorage.getItem(ACC_ZONES_DRAFT_KEY) || 'null') || {}; } catch (e) { return {}; }
  }
  function accEditorSave(key, pts) {
    const d = accEditorDraft();
    d[key] = pts.map(p => [Math.round(p[0]), Math.round(p[1])]);
    try { localStorage.setItem(ACC_ZONES_DRAFT_KEY, JSON.stringify(d)); } catch (e) { /* silencieux */ }
  }
  function accWorldPoint(e) {
    const svg = $('acm-zones');
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [Math.max(0, Math.min(ACC_WORLD.width, p.x)), Math.max(0, Math.min(ACC_WORLD.height, p.y))];
  }

  function accEditorRender() {
    const layer = $('acm-edit-layer');
    const cur = accEditor.drawing ? accEditor.pts : accZone(accEditor.key);
    layer.innerHTML = ACC_PLACES.map(p => p.key === accEditor.key ? '' : `<polygon class="acm-edit-other" points="${accPolyStr(accZone(p.key))}"/>`).join('')
      + (cur.length ? `<${accEditor.drawing ? 'polyline' : 'polygon'} class="acm-edit-cur" points="${accPolyStr(cur)}"/>` : '')
      + cur.map((p, i) => `<circle class="acm-edit-pt" data-i="${i}" cx="${p[0]}" cy="${p[1]}" r="6"/>`).join('');
    const panel = $('acm-edit');
    const count = Object.keys(accEditorDraft()).length;
    panel.querySelector('[data-ed=status]').textContent = accEditor.drawing
      ? `Tracé en cours : ${accEditor.pts.length} point(s). Clique sur la carte pour ajouter, « Terminer » pour fermer.`
      : `${count} zone(s) modifiée(s). Glisse un point pour l'ajuster, ou « Retracer ».`;
    panel.querySelector('[data-ed=finish]').style.display = accEditor.drawing ? '' : 'none';
    panel.querySelector('[data-ed=undo]').style.display = accEditor.drawing ? '' : 'none';
    panel.querySelector('[data-ed=redraw]').style.display = accEditor.drawing ? 'none' : '';
  }

  function accEditorOpen() {
    accEditor.on = true;
    $('acm').classList.add('editing');
    const panel = $('acm-edit');
    panel.innerHTML = `
      <div class="acm-edit-head"><b>Mode placement</b><span data-ed="coords">x — · y —</span></div>
      <label>Lieu à tracer <select data-ed="place">${ACC_PLACES.map(p => `<option value="${p.key}">${accEsc(p.name)} (${accEsc(p.page)})</option>`).join('')}</select></label>
      <p data-ed="status"></p>
      <div class="acm-edit-btns">
        <button type="button" data-ed="redraw">Retracer ce lieu</button>
        <button type="button" data-ed="undo">Annuler le dernier point</button>
        <button type="button" data-ed="finish" class="ok">Terminer la zone</button>
        <button type="button" data-ed="reset">Zone par défaut</button>
        <button type="button" data-ed="export" class="ok">Télécharger carte-zones.js</button>
        <button type="button" data-ed="copy">Copier les coordonnées</button>
        <button type="button" data-ed="close">Quitter</button>
      </div>`;
    panel.classList.add('on');
    panel.querySelector('[data-ed=place]').value = accEditor.key;
    panel.querySelector('[data-ed=place]').addEventListener('change', e => { accEditor.key = e.target.value; accEditor.drawing = false; accEditorRender(); });
    panel.addEventListener('click', accEditorAction);
    accEditorRender();
    $('acm').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function accEditorClose() {
    accEditor.on = false; accEditor.drawing = false;
    $('acm').classList.remove('editing');
    $('acm-edit').classList.remove('on');
    $('acm-edit-layer').innerHTML = '';
    accBuildZones();
    accSetActive(null);
  }
  function accEditorExportText() {
    const out = {};
    ACC_PLACES.forEach(p => { out[p.key] = accZone(p.key); });
    return '/* Zones cliquables de la carte de Cannelle World (repère ' + ACC_WORLD.width + ' × ' + ACC_WORLD.height + ').\n'
      + '   Fichier généré par le mode placement de l\'accueil. */\nwindow.CANNELLE_MAP_ZONES = ' + JSON.stringify(out, null, 2).replace(/\[\n\s+(\d+),\n\s+(\d+)\n\s+\]/g, '[$1, $2]') + ';\n';
  }
  function accEditorAction(e) {
    const b = e.target.closest('[data-ed]');
    if (!b || b.tagName === 'SELECT' || b.tagName === 'LABEL') return;
    const a = b.dataset.ed;
    if (a === 'redraw') { accEditor.drawing = true; accEditor.pts = []; }
    else if (a === 'undo') { accEditor.pts.pop(); }
    else if (a === 'finish') {
      if (accEditor.pts.length >= 3) { accEditorSave(accEditor.key, accEditor.pts); accBuildZones(); }
      accEditor.drawing = false;
    } else if (a === 'reset') {
      const d = accEditorDraft(); delete d[accEditor.key];
      try { localStorage.setItem(ACC_ZONES_DRAFT_KEY, JSON.stringify(d)); } catch (err) { /* silencieux */ }
      accBuildZones();
    } else if (a === 'export') {
      const blob = new Blob([accEditorExportText()], { type: 'text/javascript' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = 'carte-zones.js';
      document.body.appendChild(link); link.click(); link.remove();
    } else if (a === 'copy') {
      if (navigator.clipboard) navigator.clipboard.writeText(accEditorExportText()).catch(() => {});
      b.textContent = 'Copié !'; setTimeout(() => { b.textContent = 'Copier les coordonnées'; }, 1500);
    } else if (a === 'close') { accEditorClose(); return; }
    accEditorRender();
  }

  // Clics, glisser de points et coordonnées du curseur sur la carte
  (function accEditorWire() {
    const onReady = () => {
      const svg = $('acm-zones');
      const world = $('acm-world');
      if (!svg || !world) return;
      world.addEventListener('pointermove', e => {
        if (!accEditor.on) return;
        const [x, y] = accWorldPoint(e);
        const c = $('acm-edit').querySelector('[data-ed=coords]');
        if (c) c.textContent = `x ${Math.round(x)} · y ${Math.round(y)}`;
        if (accEditor.drag >= 0) {
          const pts = accZone(accEditor.key).map(p => p.slice());
          pts[accEditor.drag] = [x, y];
          accEditorSave(accEditor.key, pts);
          accEditorRender();
        }
      });
      world.addEventListener('pointerdown', e => {
        if (!accEditor.on) return;
        const pt = e.target.closest('.acm-edit-pt');
        if (pt && !accEditor.drawing) { accEditor.drag = +pt.dataset.i; e.preventDefault(); return; }
        if (accEditor.drawing) { accEditor.pts.push(accWorldPoint(e).map(Math.round)); accEditorRender(); e.preventDefault(); }
      });
      window.addEventListener('pointerup', () => {
        if (accEditor.drag >= 0) { accEditor.drag = -1; accBuildZones(); accEditorRender(); }
      });
    };
    setTimeout(onReady, 0);
  })();

  /* ------------------------------------------------------------
     ÉDITEUR D'ANIMATIONS — Grande roue
     Permet de placer la roue au pixel près et d'ajuster sa taille,
     la distance des cabines, leur taille et la vitesse. Les réglages
     sont sauvegardés localement et peuvent être exportés dans
     carte-animations.js pour les rendre définitifs.
     ------------------------------------------------------------ */

  const accAnimEditor = {
    on: false,
    previewing: false,
    activeModule: 'wheel',
    zoom: 1,
    panX: 0,
    panY: 0,
    dragType: null,
    pointerId: null,
    dragStart: null,
    dragOffset: null,
    selectedType: 'cabin',
    selectedCabin: 0,
    oldBodyOverflow: ''
  };

  function accAnimEditorExportText() {
    const w = accWheelConfig();
    const drafts = accAnimDraft();
    const out = {
      wheel: {
        cx: Math.round(w.cx),
        cy: Math.round(w.cy),
        diameter: Math.round(w.diameter),
        cabinRadius: Math.round(w.cabinRadius),
        cabinSize: Math.round(w.cabinSize),
        cabinPivotX: Number(w.cabinPivotX),
        cabinPivotY: Number(w.cabinPivotY),
        cabinCount: w.cabins.length,
        duration: Number(w.duration),
        cabins: w.cabins.map(c => ({ x: Number(c.x.toFixed(3)), y: Number(c.y.toFixed(3)) }))
      },
      smoke: Object.assign({}, ACC_EDITOR_FUTURE_DEFAULTS.smoke, drafts.smoke || {}),
      dayNight: Object.assign({}, ACC_EDITOR_FUTURE_DEFAULTS.dayNight, drafts.dayNight || {}),
      lights: Object.assign({}, ACC_EDITOR_FUTURE_DEFAULTS.lights, drafts.lights || {}),
      weather: Object.assign({}, ACC_EDITOR_FUTURE_DEFAULTS.weather, drafts.weather || {}),
      dog: Object.assign({}, ACC_EDITOR_FUTURE_DEFAULTS.dog, drafts.dog || {}),
      build: Object.assign({}, ACC_EDITOR_FUTURE_DEFAULTS.build, drafts.build || {})
    };
    return '/* Réglages des animations de Cannelle World.\n'
      + '   Grande roue et fumée actives ; les autres blocs sont déjà prévus pour les prochaines étapes.\n'
      + '   Les positions des cabines sont relatives au centre de la roue. */\n'
      + 'window.CANNELLE_MAP_ANIMATIONS = ' + JSON.stringify(out, null, 2) + ';\n';
  }

  function accStudioField(name, label, value, min, max, step) {
    return `<div class="acm-studio-field"><label for="acm-studio-${name}">${label}</label><input id="acm-studio-${name}" type="number" data-studio-wheel-field="${name}" value="${value}" min="${min}" max="${max}" step="${step}"></div>`;
  }

  function accStudioSmokeField(name, label, value, min, max, step) {
    return `<div class="acm-studio-field"><label for="acm-studio-smoke-${name}">${label}</label><input id="acm-studio-smoke-${name}" type="number" data-studio-smoke-field="${name}" value="${value}" min="${min}" max="${max}" step="${step}"></div>`;
  }

  const ACC_STUDIO_MODULES = [
    { key:'wheel', icon:'🎡', label:'Roue', sub:'Actif' },
    { key:'smoke', icon:'💨', label:'Fumée', sub:'Actif' },
    { key:'dayNight', icon:'🌗', label:'Jour / nuit', sub:'À venir' },
    { key:'lights', icon:'💡', label:'Lumières', sub:'À venir' },
    { key:'weather', icon:'☁️', label:'Météo', sub:'À venir' },
    { key:'dog', icon:'🐕', label:'Cannelle', sub:'À venir' },
    { key:'build', icon:'🛠️', label:'Construction', sub:'À venir' }
  ];

  function accStudioNavMarkup() {
    return `<div class="acm-studio-nav-title">Modules</div>` + ACC_STUDIO_MODULES.map(m =>
      `<button type="button" data-studio-module="${m.key}" class="${accAnimEditor.activeModule === m.key ? 'on' : ''}"><span class="ico">${m.icon}</span><span class="txt"><b>${m.label}</b><small>${m.sub}</small></span></button>`
    ).join('');
  }

  function accStudioCabinButtons() {
    const host = $('acm-studio-cabin-buttons');
    if (!host) return;
    const w = accWheelConfig();
    if (accAnimEditor.selectedCabin >= w.cabins.length) accAnimEditor.selectedCabin = w.cabins.length - 1;
    host.innerHTML = w.cabins.map((c, i) => `<button type="button" data-studio-cabin-select="${i}" class="${accAnimEditor.selectedCabin === i ? 'on' : ''}">${i + 1}</button>`).join('');
  }

  function accStudioInspectorMarkup() {
    const w = accWheelConfig();
    const s = accSmokeConfig();
    if (accAnimEditor.activeModule === 'wheel') return `
      <div class="acm-studio-inspector-title"><b>🎡 Grande roue</b><span>Structure, cabines et ancrages.</span></div>
      <div class="acm-studio-card"><h3>Structure</h3><div class="acm-studio-fields">
        ${accStudioField('cx','Centre X',Number(w.cx.toFixed(2)),0,ACC_WORLD.width,1)}
        ${accStudioField('cy','Centre Y',Number(w.cy.toFixed(2)),0,ACC_WORLD.height,1)}
        ${accStudioField('diameter','Diamètre',Number(w.diameter.toFixed(2)),60,500,1)}
        ${accStudioField('duration','Tour (sec.)',Number(w.duration.toFixed(2)),4,120,.1)}
      </div></div>
      <div class="acm-studio-card"><h3>Cabines</h3><div class="acm-studio-fields">
        ${accStudioField('cabinSize','Taille cabine',Number(w.cabinSize.toFixed(2)),8,120,1)}
        ${accStudioField('cabinRadius','Rayon auto',Number(w.cabinRadius.toFixed(2)),10,350,1)}
        ${accStudioField('cabinPivotX','Ancrage X (%)',Number(w.cabinPivotX.toFixed(2)),0,100,.5)}
        ${accStudioField('cabinPivotY','Ancrage Y (%)',Number(w.cabinPivotY.toFixed(2)),0,100,.5)}
      </div><div class="acm-studio-cabins" id="acm-studio-cabin-buttons"></div>
      <div class="acm-studio-fields"><div class="acm-studio-field"><label>X global</label><input id="acm-studio-cabin-x" type="number" data-cabin-coordinate="x" step="1"></div><div class="acm-studio-field"><label>Y global</label><input id="acm-studio-cabin-y" type="number" data-cabin-coordinate="y" step="1"></div></div>
      <div class="acm-studio-status" id="acm-studio-cabin-rel"></div>
      <div class="acm-studio-row"><button type="button" data-studio-action="resetcabin">Replacer</button><button type="button" data-studio-action="addcabin">+ Cabine</button><button type="button" class="danger" data-studio-action="removecabin">Supprimer</button></div>
      <div class="acm-studio-row"><button type="button" data-studio-action="distribute">Répartir en cercle</button><button type="button" class="danger" data-studio-action="resetwheel">Réinitialiser roue</button></div></div>
      <div class="acm-studio-card"><h3>Navigation</h3><div class="acm-studio-help">Glisse la structure pour déplacer la roue. Glisse une cabine pour figer son ancrage. Flèches : 1 px · Maj + flèches : 10 px.</div></div>`;
    if (accAnimEditor.activeModule === 'smoke') return `
      <div class="acm-studio-inspector-title"><b>💨 Cheminée / fumée</b><span>Place précisément la source puis ajuste le rendu en direct.</span></div>
      <div class="acm-studio-card"><h3>Point de départ</h3><p>Glisse le petit point jaune directement sur la sortie de la cheminée.</p><div class="acm-studio-fields">
        ${accStudioSmokeField('x','Source X',Number(s.x.toFixed(2)),0,ACC_WORLD.width,1)}
        ${accStudioSmokeField('y','Source Y',Number(s.y.toFixed(2)),0,ACC_WORLD.height,1)}
      </div><div class="acm-studio-status" id="acm-studio-smoke-pos"></div></div>
      <div class="acm-studio-card"><h3>Mouvement</h3><div class="acm-studio-fields">
        ${accStudioSmokeField('drift','Dérive X',Number(s.drift.toFixed(2)),-200,200,1)}
        ${accStudioSmokeField('rise','Hauteur',Number(s.rise.toFixed(2)),10,300,1)}
        ${accStudioSmokeField('duration','Durée (sec.)',Number(s.duration.toFixed(2)),1.2,20,.1)}
        ${accStudioSmokeField('spread','Dispersion',Number(s.spread.toFixed(2)),0,40,1)}
      </div></div>
      <div class="acm-studio-card"><h3>Apparence</h3><div class="acm-studio-fields">
        ${accStudioSmokeField('size','Taille',Number(s.size.toFixed(2)),6,120,1)}
        ${accStudioSmokeField('count','Particules',Number(s.count),1,12,1)}
      </div><div class="acm-studio-row"><button type="button" class="danger" data-studio-action="resetsmoke">Réinitialiser fumée</button></div></div>
      <div class="acm-studio-card"><h3>Navigation</h3><div class="acm-studio-help">Clique/glisse le point jaune. Flèches : 1 px · Maj + flèches : 10 px. La fumée reste animée pendant les réglages.</div></div>`;
    const meta = ACC_STUDIO_MODULES.find(m => m.key === accAnimEditor.activeModule) || ACC_STUDIO_MODULES[0];
    const desc = {
      dayNight:'Ici seront réglés l’heure de test, l’aube, la golden hour, le crépuscule et la nuit.',
      lights:'Ici tu placeras toi-même chaque lumière : fenêtres, arcade, stade, boutique, lampadaires, etc.',
      weather:'Ici seront réglés nuages, vent, pluie, brouillard et météo manuelle/réelle.',
      dog:'Ici tu traceras les chemins et points de passage de Cannelle, avec ses routines.',
      build:'Ici tu dessineras les zones constructibles et placeras arbres, bancs, statues et autres objets.'
    }[meta.key] || '';
    return `<div class="acm-studio-inspector-title"><b>${meta.icon} ${meta.label}</b><span>Module déjà réservé dans l’atelier.</span></div><div class="acm-studio-empty"><b>Prévu pour la prochaine étape.</b><br><br>${desc}<br><br>On l’activera ici même : pas de nouvel éditeur séparé.</div>`;
  }

  function accStudioRenderInspector() {
    const side = $('acm-studio-side');
    const nav = $('acm-studio-nav');
    const studio = $('acm-studio');
    if (!side || !nav || !studio) return;
    nav.innerHTML = accStudioNavMarkup();
    side.innerHTML = accStudioInspectorMarkup();
    studio.className = `acm-studio module-${accAnimEditor.activeModule}${accAnimEditor.previewing ? ' previewing' : ''}`;
    accStudioUpdateFields();
  }

  function accStudioApplyTransform() {
    const stage = $('acm-studio-stage');
    if (!stage) return;
    stage.style.transform = `translate(${accAnimEditor.panX}px, ${accAnimEditor.panY}px) scale(${accAnimEditor.zoom})`;
    const label = $('acm-studio-zoom-label');
    if (label) label.textContent = `${Math.round(accAnimEditor.zoom * 100)}%`;
  }

  function accStudioRenderWheel() {
    if (!accAnimEditor.on) return;
    const old = $('acm-studio-wheel');
    if (!old) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = accWheelMarkup('acm-studio-wheel');
    const fresh = tmp.firstElementChild;
    old.replaceWith(fresh);
    fresh.querySelectorAll('.acm-wheel-cabin-anchor').forEach((a, i) => a.classList.toggle('selected', accAnimEditor.selectedCabin === i));
  }

  function accStudioRenderSmoke() {
    if (!accAnimEditor.on) return;
    const old = $('acm-studio-smoke');
    if (!old) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = accSmokeMarkup('acm-studio-smoke', true);
    old.replaceWith(tmp.firstElementChild);
  }

  function accStudioUpdateFields() {
    if (!accAnimEditor.on) return;
    const w = accWheelConfig();
    const s = accSmokeConfig();
    const c = w.cabins[accAnimEditor.selectedCabin];
    const x = $('acm-studio-cabin-x');
    const y = $('acm-studio-cabin-y');
    const rel = $('acm-studio-cabin-rel');
    if (c) {
      if (x && document.activeElement !== x) x.value = Number((w.cx + c.x).toFixed(3));
      if (y && document.activeElement !== y) y.value = Number((w.cy + c.y).toFixed(3));
      if (rel) rel.textContent = `Cabine ${accAnimEditor.selectedCabin + 1} · ancrage global ${Number((w.cx + c.x).toFixed(1))}, ${Number((w.cy + c.y).toFixed(1))}`;
    }
    const smokePos = $('acm-studio-smoke-pos');
    if (smokePos) smokePos.textContent = `Source : ${Number(s.x.toFixed(1))}, ${Number(s.y.toFixed(1))}`;
    accStudioCabinButtons();
  }

  function accStudioRender() {
    accStudioRenderWheel();
    accStudioRenderSmoke();
    accStudioRenderInspector();
    accStudioApplyTransform();
  }

  function accStudioSaveCabins(cabins, extra) {
    const patch = Object.assign({ cabins: cabins.map(c => ({ x: Number(c.x), y: Number(c.y) })), cabinCount: cabins.length }, extra || {});
    accSaveWheelDraft(patch);
    accRenderWheelLayer();
    accStudioRenderWheel();
    accStudioUpdateFields();
  }

  function accStudioPoint(e) {
    const vp = $('acm-studio-viewport');
    const r = vp.getBoundingClientRect();
    return { x:(e.clientX-r.left-accAnimEditor.panX)/accAnimEditor.zoom, y:(e.clientY-r.top-accAnimEditor.panY)/accAnimEditor.zoom };
  }

  function accStudioFit() {
    const vp = $('acm-studio-viewport');
    if (!vp) return;
    const pad = 24;
    const z = Math.min((vp.clientWidth-pad*2)/ACC_WORLD.width,(vp.clientHeight-pad*2)/ACC_WORLD.height);
    accAnimEditor.zoom = Math.max(.15,Math.min(5,z));
    accAnimEditor.panX = (vp.clientWidth-ACC_WORLD.width*accAnimEditor.zoom)/2;
    accAnimEditor.panY = (vp.clientHeight-ACC_WORLD.height*accAnimEditor.zoom)/2;
    accStudioApplyTransform();
  }

  function accStudioZoomAt(next, clientX, clientY) {
    const vp=$('acm-studio-viewport'); if(!vp) return;
    const rect=vp.getBoundingClientRect(), old=accAnimEditor.zoom, z=Math.max(.15,Math.min(5,next));
    const px=clientX==null?vp.clientWidth/2:clientX-rect.left, py=clientY==null?vp.clientHeight/2:clientY-rect.top;
    const wx=(px-accAnimEditor.panX)/old, wy=(py-accAnimEditor.panY)/old;
    accAnimEditor.zoom=z; accAnimEditor.panX=px-wx*z; accAnimEditor.panY=py-wy*z; accStudioApplyTransform();
  }

  function accStudioSelectCabin(i) {
    const w=accWheelConfig(); accAnimEditor.activeModule='wheel'; accAnimEditor.selectedType='cabin';
    accAnimEditor.selectedCabin=Math.max(0,Math.min(w.cabins.length-1,Number(i)||0)); accStudioRender();
  }

  function accStudioSetModule(key) {
    if (!ACC_STUDIO_MODULES.some(m => m.key===key)) return;
    accAnimEditor.activeModule=key;
    if (key==='smoke') accAnimEditor.selectedType='smoke';
    else if (key==='wheel' && accAnimEditor.selectedType!=='cabin' && accAnimEditor.selectedType!=='wheel') accAnimEditor.selectedType='cabin';
    accStudioRenderInspector();
  }

  function accAnimEditorOpen() {
    if (accEditor.on) accEditorClose();
    if (accAnimEditor.on) return;
    accAnimEditor.on=true; accAnimEditor.previewing=false; accAnimEditor.activeModule='wheel'; accAnimEditor.selectedType='cabin'; accAnimEditor.selectedCabin=0;
    accAnimEditor.oldBodyOverflow=document.body.style.overflow; document.body.style.overflow='hidden';
    const studio=document.createElement('div'); studio.className='acm-studio module-wheel'; studio.id='acm-studio';
    studio.innerHTML=`<div class="acm-studio-head"><div class="acm-studio-title"><b>Atelier Cannelle World</b><span>Un seul espace de travail pour toutes les animations de la carte.</span></div><div class="acm-studio-tools"><button type="button" data-studio-action="fit">Ajuster</button><button type="button" data-studio-action="zoomout">−</button><span class="acm-studio-zoom-label" id="acm-studio-zoom-label">100%</span><button type="button" data-studio-action="zoomin">+</button><button type="button" data-studio-action="preview">▶ Tester</button><button type="button" class="primary" data-studio-action="export">Exporter</button><button type="button" data-studio-action="close">Fermer</button></div></div><div class="acm-studio-body"><nav class="acm-studio-nav" id="acm-studio-nav"></nav><div class="acm-studio-viewport" id="acm-studio-viewport" tabindex="0"><div class="acm-studio-stage" id="acm-studio-stage" style="width:${ACC_WORLD.width}px;height:${ACC_WORLD.height}px"><img class="acm-studio-map" src="${ACC_WORLD.image}" alt="Carte de Cannelle World" draggable="false">${accWheelMarkup('acm-studio-wheel')}${accSmokeMarkup('acm-studio-smoke',true)}</div><div class="acm-studio-footerhint">Molette : zoom · glisser le décor : déplacer la vue</div></div><aside class="acm-studio-side" id="acm-studio-side"></aside></div>`;
    document.body.appendChild(studio); accStudioRender(); accStudioWire(); requestAnimationFrame(()=>accStudioFit());
  }

  function accAnimEditorClose() {
    if(!accAnimEditor.on) return; accAnimEditor.on=false; accAnimEditor.previewing=false; accAnimEditor.dragType=null; accAnimEditor.pointerId=null;
    const studio=$('acm-studio'); if(studio) studio.remove(); window.removeEventListener('keydown',accStudioKeydown); document.body.style.overflow=accAnimEditor.oldBodyOverflow;
    accRenderWheelLayer(); accRenderSmokeLayer();
  }

  function accStudioWire() {
    const studio=$('acm-studio'), vp=$('acm-studio-viewport'); if(!studio||!vp) return;

    studio.addEventListener('click',e=>{
      const mod=e.target.closest('[data-studio-module]'); if(mod){ accStudioSetModule(mod.dataset.studioModule); return; }
      const sel=e.target.closest('[data-studio-cabin-select]'); if(sel){ accStudioSelectCabin(Number(sel.dataset.studioCabinSelect)); return; }
      const b=e.target.closest('[data-studio-action]'); if(!b) return; const a=b.dataset.studioAction;
      if(a==='fit') accStudioFit();
      else if(a==='zoomin') accStudioZoomAt(accAnimEditor.zoom*1.22);
      else if(a==='zoomout') accStudioZoomAt(accAnimEditor.zoom/1.22);
      else if(a==='close') accAnimEditorClose();
      else if(a==='preview'){ accAnimEditor.previewing=!accAnimEditor.previewing; studio.classList.toggle('previewing',accAnimEditor.previewing); if(accAnimEditor.previewing){studio.dataset.wheelPreviewStart=String(performance.now());accApplyWheelAngle($('acm-studio-wheel'),0);}else{delete studio.dataset.wheelPreviewStart;accApplyWheelAngle($('acm-studio-wheel'),0);} b.textContent=accAnimEditor.previewing?'⏸ Pause':'▶ Tester'; }
      else if(a==='export'){ const blob=new Blob([accAnimEditorExportText()],{type:'text/javascript'}),link=document.createElement('a'); link.href=URL.createObjectURL(blob);link.download='carte-animations.js';document.body.appendChild(link);link.click();URL.revokeObjectURL(link.href);link.remove(); }
      else if(a==='distribute'){ const w=accWheelConfig();accStudioSaveCabins(accDefaultCabins(w.cabins.length,w.cabinRadius)); }
      else if(a==='resetcabin'){ const w=accWheelConfig(),defs=accDefaultCabins(w.cabins.length,w.cabinRadius),cabins=w.cabins.map(c=>({x:c.x,y:c.y}));cabins[accAnimEditor.selectedCabin]=defs[accAnimEditor.selectedCabin];accStudioSaveCabins(cabins); }
      else if(a==='addcabin'){ const w=accWheelConfig();if(w.cabins.length>=24)return;const cabins=w.cabins.map(c=>({x:c.x,y:c.y}));cabins.push({x:0,y:-w.cabinRadius});accAnimEditor.selectedCabin=cabins.length-1;accStudioSaveCabins(cabins); }
      else if(a==='removecabin'){ const w=accWheelConfig();if(w.cabins.length<=3)return;const cabins=w.cabins.map(c=>({x:c.x,y:c.y}));cabins.splice(accAnimEditor.selectedCabin,1);accAnimEditor.selectedCabin=Math.max(0,Math.min(accAnimEditor.selectedCabin,cabins.length-1));accStudioSaveCabins(cabins); }
      else if(a==='resetwheel'){ const cabins=accDefaultCabins(ACC_WHEEL_DEFAULT.cabinCount,ACC_WHEEL_DEFAULT.cabinRadius);accSaveWheelDraft(Object.assign({},ACC_WHEEL_DEFAULT,{cabins}));accAnimEditor.selectedCabin=0;accRenderWheelLayer();accStudioRender(); }
      else if(a==='resetsmoke'){ accSaveSmokeDraft(Object.assign({},ACC_EDITOR_FUTURE_DEFAULTS.smoke));accRenderSmokeLayer();accStudioRenderSmoke();accStudioRenderInspector(); }
    });

    studio.addEventListener('input',e=>{
      const input=e.target;
      if(input.matches('[data-studio-wheel-field]')){ const value=Number(input.value);if(!Number.isFinite(value))return;accSaveWheelDraft({[input.dataset.studioWheelField]:value});accRenderWheelLayer();accStudioRenderWheel();accStudioUpdateFields(); }
      else if(input.matches('[data-studio-smoke-field]')){ const value=Number(input.value);if(!Number.isFinite(value))return;accSaveSmokeDraft({[input.dataset.studioSmokeField]:value});accRenderSmokeLayer();accStudioRenderSmoke();accStudioUpdateFields(); }
      else if(input.matches('[data-cabin-coordinate]')){ const value=Number(input.value);if(!Number.isFinite(value))return;const axis=input.dataset.cabinCoordinate,w=accWheelConfig(),cabins=w.cabins.map(c=>({x:c.x,y:c.y}));cabins[accAnimEditor.selectedCabin][axis]=value-(axis==='x'?w.cx:w.cy);accStudioSaveCabins(cabins); }
    });

    vp.addEventListener('wheel',e=>{e.preventDefault();accStudioZoomAt(accAnimEditor.zoom*Math.exp(-e.deltaY*.0014),e.clientX,e.clientY);},{passive:false});
    vp.addEventListener('pointerdown',e=>{
      if(accAnimEditor.previewing)return; const cabin=e.target.closest('.acm-wheel-cabin-anchor'),smoke=e.target.closest('.acm-smoke-handle'),wheel=e.target.closest('.acm-wheel-structure'),pt=accStudioPoint(e);
      if(cabin){const i=Number(cabin.dataset.cabinIndex);accStudioSelectCabin(i);const w=accWheelConfig(),c=w.cabins[i];accAnimEditor.dragType='cabin';accAnimEditor.dragOffset={x:pt.x-(w.cx+c.x),y:pt.y-(w.cy+c.y)};}
      else if(smoke){const s=accSmokeConfig();accAnimEditor.activeModule='smoke';accAnimEditor.selectedType='smoke';accStudioRenderInspector();accAnimEditor.dragType='smoke';accAnimEditor.dragOffset={x:pt.x-s.x,y:pt.y-s.y};}
      else if(wheel){const w=accWheelConfig();accAnimEditor.activeModule='wheel';accAnimEditor.selectedType='wheel';accStudioRenderInspector();accAnimEditor.dragType='wheel';accAnimEditor.dragOffset={x:pt.x-w.cx,y:pt.y-w.cy};}
      else{accAnimEditor.dragType='pan';accAnimEditor.dragStart={x:e.clientX,y:e.clientY,panX:accAnimEditor.panX,panY:accAnimEditor.panY};vp.classList.add('panning');}
      accAnimEditor.pointerId=e.pointerId;try{vp.setPointerCapture(e.pointerId);}catch(err){}e.preventDefault();
    });
    vp.addEventListener('pointermove',e=>{
      if(accAnimEditor.pointerId!==e.pointerId||!accAnimEditor.dragType)return;
      if(accAnimEditor.dragType==='pan'){accAnimEditor.panX=accAnimEditor.dragStart.panX+(e.clientX-accAnimEditor.dragStart.x);accAnimEditor.panY=accAnimEditor.dragStart.panY+(e.clientY-accAnimEditor.dragStart.y);accStudioApplyTransform();}
      else if(accAnimEditor.dragType==='cabin'){const pt=accStudioPoint(e),w=accWheelConfig(),cabins=w.cabins.map(c=>({x:c.x,y:c.y}));cabins[accAnimEditor.selectedCabin]={x:pt.x-accAnimEditor.dragOffset.x-w.cx,y:pt.y-accAnimEditor.dragOffset.y-w.cy};accSaveWheelDraft({cabins,cabinCount:cabins.length});accRenderWheelLayer();accStudioRenderWheel();accStudioUpdateFields();}
      else if(accAnimEditor.dragType==='wheel'){const pt=accStudioPoint(e);accSaveWheelDraft({cx:pt.x-accAnimEditor.dragOffset.x,cy:pt.y-accAnimEditor.dragOffset.y});accRenderWheelLayer();accStudioRenderWheel();accStudioUpdateFields();}
      else if(accAnimEditor.dragType==='smoke'){const pt=accStudioPoint(e);accSaveSmokeDraft({x:pt.x-accAnimEditor.dragOffset.x,y:pt.y-accAnimEditor.dragOffset.y});accRenderSmokeLayer();accStudioRenderSmoke();accStudioUpdateFields();}
      e.preventDefault();
    });
    const endDrag=e=>{if(accAnimEditor.pointerId!==e.pointerId)return;accAnimEditor.dragType=null;accAnimEditor.pointerId=null;vp.classList.remove('panning');try{vp.releasePointerCapture(e.pointerId);}catch(err){}};
    vp.addEventListener('pointerup',endDrag);vp.addEventListener('pointercancel',endDrag);window.addEventListener('keydown',accStudioKeydown);
  }

  function accStudioKeydown(e) {
    if(!accAnimEditor.on)return; if(e.key==='Escape'){accAnimEditorClose();return;} const tag=document.activeElement&&document.activeElement.tagName;if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA')return;
    const step=e.shiftKey?10:1;let dx=0,dy=0;if(e.key==='ArrowLeft')dx=-step;else if(e.key==='ArrowRight')dx=step;else if(e.key==='ArrowUp')dy=-step;else if(e.key==='ArrowDown')dy=step;else return;
    const w=accWheelConfig(); if(accAnimEditor.activeModule==='smoke'){const s=accSmokeConfig();accSaveSmokeDraft({x:s.x+dx,y:s.y+dy});accRenderSmokeLayer();accStudioRenderSmoke();accStudioUpdateFields();}
    else if(accAnimEditor.selectedType==='cabin'){const cabins=w.cabins.map(c=>({x:c.x,y:c.y}));cabins[accAnimEditor.selectedCabin].x+=dx;cabins[accAnimEditor.selectedCabin].y+=dy;accStudioSaveCabins(cabins);}
    else{accSaveWheelDraft({cx:w.cx+dx,cy:w.cy+dy});accRenderWheelLayer();accStudioRenderWheel();accStudioUpdateFields();} e.preventDefault();
  }

  window.cannelleOpenAnimationEditor = function () {
    if (typeof window.navigateTo === 'function') window.navigateTo('accueil');
    setTimeout(accAnimEditorOpen, 120);
  };

  window.cannelleOpenMapEditor = function () {
    if (accAnimEditor.on) accAnimEditorClose();
    if (typeof window.navigateTo === 'function') window.navigateTo('accueil');
    setTimeout(accEditorOpen, 150);
  };

  // Zones exportées par le mode placement (fichier facultatif, chargé s'il existe)
  (function accLoadZonesFile() {
    if (ACC_LAND_ON) return;
    const s = document.createElement('script');
    s.src = 'carte-zones.js';
    s.onload = () => { if ($('acm-world') && $('acm-world').dataset.built) accBuildZones(); };
    s.onerror = () => {};
    document.head.appendChild(s);
  })();

  // Réglages exportés par l'éditeur d'animations (fichier facultatif).
  (function accLoadAnimationsFile() {
    if (ACC_LAND_ON) return;
    const s = document.createElement('script');
    s.src = 'carte-animations.js';
    s.onload = () => { if ($('acm-wheel')) accRenderWheelLayer(); if ($('acm-smoke')) accRenderSmokeLayer(); };
    s.onerror = () => {};
    document.head.appendChild(s);
  })();

  // Onglet « Accueil » du mode créateur
  window.cannelleAccueilCreatorTab = function (body, api) {
    const drafts = Object.keys(accEditorDraft()).length;
    const animDraft = accHasAnyAnimDraft();
    body.innerHTML = `
      <div class="cr-section-title">Carte de Cannelle World</div>
      <div class="cr-draft-list">
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">Mode placement</div>
          <div class="cr-draft-item-sub">Affiche les 11 zones cliquables sur la carte, avec les coordonnées du curseur (repère ${ACC_WORLD.width} × ${ACC_WORLD.height}). Retrace une zone point par point ou glisse ses points, puis télécharge carte-zones.js et dépose-le à côté des autres fichiers du site.</div>
          <div class="cr-draft-item-actions"><button class="cr-mini-btn" data-acc-cr="edit">🗺️ Ouvrir le mode placement</button>${drafts ? '<button class="cr-mini-btn cr-danger" data-acc-cr="clear">Effacer mes retouches (' + drafts + ')</button>' : ''}</div>
        </div>
        <div class="cr-draft-item">
          <div class="cr-draft-item-title">Atelier Cannelle World</div>
          <div class="cr-draft-item-sub">Mode créateur unique pour tout ce qui va suivre : grande roue (déjà active), puis fumée, jour/nuit, lumières, météo, Cannelle et construction. La grande roue est éditable maintenant ; les autres modules sont déjà prévus dans la structure et dans l'export <code>carte-animations.js</code>.</div>
          <div class="cr-draft-item-actions"><button class="cr-mini-btn" data-acc-cr="anim">🎡 Ouvrir l'atelier</button>${animDraft ? '<button class="cr-mini-btn cr-danger" data-acc-cr="animclear">Réinitialiser les réglages</button>' : ''}</div>
        </div>
      </div>
      <p class="cr-empty-note">Image utilisée : ${accEsc(ACC_WORLD.image)}</p>`;
    body.querySelectorAll('[data-acc-cr]').forEach(b => b.addEventListener('click', () => {
      const action = b.dataset.accCr;
      if (action === 'edit') {
        if (api && api.close) api.close();
        window.cannelleOpenMapEditor();
      } else if (action === 'anim') {
        if (api && api.close) api.close();
        window.cannelleOpenAnimationEditor();
      } else if (action === 'clear') {
        try { localStorage.removeItem(ACC_ZONES_DRAFT_KEY); } catch (e) { /* silencieux */ }
        if ($('acm-world').dataset.built) accBuildZones();
        window.cannelleAccueilCreatorTab(body, api);
      } else if (action === 'animclear') {
        try { localStorage.removeItem(ACC_ANIM_DRAFT_KEY); } catch (e) { /* silencieux */ }
        accRenderWheelLayer();
        window.cannelleAccueilCreatorTab(body, api);
      }
    }));
  };

  /* ============================================================
     5. PARTIES DYNAMIQUES
     ============================================================ */

  function accRenderHero() {
    const g = accGreeting();
    const name = accName();
    const greeting = $('acc-greet');
    const text = g.text + (name && !/[?!]$/.test(g.text) ? ', ' + name : '');
    if (greeting.textContent !== text) greeting.textContent = text;
    const icon=$('acc-greet-icon');
    if(icon.dataset.kind!==g.icon){icon.dataset.kind=g.icon;icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">'+(g.icon==='moon'?'<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4a8.5 8.5 0 1 0 11.5 11.5Z"/><path d="M17 3v4m-2-2h4"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>')+'</svg>';}

  }

  function accRenderDash(d) {
    const name = accName();
    $('acc-dash-title').textContent = name ? `Où en es-tu, ${name} ?` : 'Où en es-tu ?';
    const albumPct = d.album.total ? Math.round(d.album.unlocked / d.album.total * 100) : 0;
    const week = Math.min(7, Math.max(1, d.streak));
    const inTransit = d.orders.filter(o => !o.unboxed);
    let parcel;
    if (d.parcels > 0) parcel = { val: `${d.parcels}`, unit: d.parcels > 1 ? 'colis' : 'colis', sub: '<b>Arrivé !</b> Il n\'attend plus que toi pour être ouvert.', hot: true, go: 'orders' };
    else if (inTransit.length) parcel = { val: `${inTransit.length}`, unit: 'en route', sub: 'Suis ton colis en temps réel, de l\'atelier à ta porte.', go: 'orders' };
    else parcel = { val: `${d.newShop}`, unit: 'nouveautés', sub: 'La boutique officielle t\'attend.', go: 'boutique' };
    $('acc-dash').innerHTML = `
      <div class="acc-stat dark" data-acc-go="defis">
        <div class="acc-stat-top"><span>Tes Nuggets</span><i style="background:rgba(255,255,255,.1)">${A.nugget}</i></div>
        <div class="acc-stat-val">${d.nuggets.toLocaleString('fr-FR')}</div>
        <div class="acc-stat-sub">Gagne-en avec les <b>défis</b>, les jeux et le tirage.</div>
      </div>
      <div class="acc-stat" data-acc-go="${d.freeDraw ? 'tirage' : 'defis'}">
        <div class="acc-stat-top"><span>Ta série</span><i style="background:#fdeee4;color:#E25822">${A.flame}</i></div>
        <div class="acc-stat-val">${d.streak || 1} <small>jour${(d.streak || 1) > 1 ? 's' : ''}</small></div>
        <div class="acc-days">${[0, 1, 2, 3, 4, 5, 6].map(i => `<i class="${i < week ? 'on' : ''}"></i>`).join('')}</div>
        <div class="acc-stat-sub">${d.freeDraw ? 'Ton <b>tirage gratuit</b> du jour est disponible.' : 'Reviens demain pour garder ta série.'}</div>
      </div>
      <div class="acc-stat" data-acc-go="album">
        <div class="acc-stat-top"><span>Album photo</span><i style="background:#f6e6ea;color:#c2185b">${A.camera}</i></div>
        <div class="acc-stat-val">${d.album.unlocked} <small>/ ${d.album.total}</small></div>
        <div class="acc-bar"><i style="width:${albumPct}%"></i></div>
        <div class="acc-stat-sub">${d.album.unlocked >= d.album.total ? '<b>Album complet</b>, bravo !' : `Encore <b>${d.album.total - d.album.unlocked}</b> photo${d.album.total - d.album.unlocked > 1 ? 's' : ''} à trouver.`}</div>
      </div>
      <div class="acc-stat" data-acc-go="${d.unreadNews ? 'news' : parcel.go}">
        ${d.unreadNews ? `
          <div class="acc-stat-top"><span>Actualité</span><i style="background:#e8eef6;color:#1F6F8B">${A.news}</i></div>
          <div class="acc-stat-val">${d.unreadNews} <small>à lire</small></div>
          <div class="acc-stat-sub">${d.latestNews ? `« ${accEsc(d.latestNews.title.length > 70 ? d.latestNews.title.slice(0, 68) + '…' : d.latestNews.title)} »` : 'De nouveaux articles t\'attendent.'}</div>`
        : `
          <div class="acc-stat-top"><span>${parcel.go === 'orders' ? 'Ton colis' : 'Boutique'}</span><i style="background:#eef3ea;color:#2E7D4F">${parcel.go === 'orders' ? A.truck : A.bag}</i></div>
          <div class="acc-stat-val">${parcel.val} <small>${parcel.unit}</small></div>
          <div class="acc-stat-sub">${parcel.sub}</div>`}
      </div>`;
  }

  function accRenderAll() {
    const d = accData();
    accRenderHero();
    accRenderMap(d);
    accRenderDash(d);
    const n = $('acc-num-photos');
    if (n && d.album.total) n.dataset.count = d.album.total;
  }

  /* ============================================================
     6. INTERACTIONS
     ============================================================ */

  function accHandleClick(e) {
    if (worldPanel.open && e.target.closest('[data-target-acc],[data-acc-go],[data-acm-go]')) worldPanel.close();
    const tile = e.target.closest('[data-target-acc]');
    if (tile) { accNav(tile.dataset.targetAcc); return; }
    const go = e.target.closest('[data-acc-go]');
    if (go) {
      const t = go.dataset.accGo;
      if (t === 'orders' && typeof window.cannelleOpenOrders === 'function') { window.cannelleOpenOrders(); return; }
      if (t === 'news') {
        const d = accData();
        if (d.latestNews && typeof window.cannelleOpenBlogArticle === 'function') { window.cannelleOpenBlogArticle(d.latestNews.key); return; }
        accNav('blog'); return;
      }
      accNav(t);
      return;
    }
    const acmGo = e.target.closest('[data-acm-go]');
    if (acmGo) { accGoPlace(acmGo.dataset.acmGo); return; }
    if (e.target.closest('[data-acc-surprise]')) {
      // Priorité aux lieux qui ont du nouveau, sinon un lieu au hasard
      const d = accData();
      const hot = ACC_PLACES.filter(p => { const st = accPlaceStatus(p.key, d); return st && st.hot; });
      const pool = hot.length ? hot : ACC_PLACES;
      accGoPlace(pool[Math.floor(Math.random() * pool.length)].key);
      return;
    }
    const sc = e.target.closest('[data-acc-scroll]');
    if (sc) { const el = $(sc.dataset.accScroll); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }
  accSection.addEventListener('click', accHandleClick);
  worldPanel.addEventListener('click', accHandleClick);
  worldPanel.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-target-acc]')) { e.preventDefault(); worldPanel.close(); accNav(e.target.dataset.targetAcc); }
  });
  accSection.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-target-acc]')) { e.preventDefault(); accNav(e.target.dataset.targetAcc); }
  });

  // Apparition douce des blocs + compteurs animés de la fiche d'identité
  function accCountUp(el) {
    const target = parseInt(el.dataset.count, 10) || 0;
    const unit = el.querySelector('small') ? el.querySelector('small').outerHTML : '';
    const t0 = performance.now(), dur = 1400;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      el.innerHTML = Math.round(target * e) + unit;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.12 });
    worldPanel.querySelectorAll('.acc-reveal').forEach(el => io.observe(el));
    const ioNum = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.querySelectorAll('[data-count]').forEach(accCountUp);
        ioNum.disconnect();
      });
    }, { threshold: 0.4 });
    ioNum.observe($('acc-nums'));
  } else {
    worldPanel.querySelectorAll('.acc-reveal').forEach(el => el.classList.add('in'));
    worldPanel.querySelectorAll('[data-count]').forEach(el => { el.innerHTML = el.dataset.count + (el.querySelector('small') ? el.querySelector('small').outerHTML : ''); });
  }

  /* ============================================================
     7. INITIALISATION + RAFRAÎCHISSEMENT
     Les données des autres fichiers (Nuggets, album, messages…)
     n'existent qu'une fois toute la page chargée : on remplit donc
     l'accueil après le chargement, puis à chaque retour sur l'onglet.
     ============================================================ */

  $('acc-greet-icon').onclick=()=>{greetingVariant++;accRenderHero();};
  accRenderAll();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) accRenderHero(); });
  window.addEventListener('load', () => {
    accRenderAll();
    // Mise à jour immédiate de « Ton espace » quand une photo se débloque
    if (typeof window.cannelleUnlockPhoto === 'function') {
      const accPrevUnlock = window.cannelleUnlockPhoto;
      window.cannelleUnlockPhoto = function (key) {
        const r = accPrevUnlock.apply(this, arguments);
        setTimeout(accRenderAll, 50);
        return r;
      };
    }
  });
  setTimeout(accRenderAll, 400);
  new MutationObserver(() => { if (accSection.classList.contains('active')) accRenderAll(); })
    .observe(accSection, { attributes: true, attributeFilter: ['class'] });
  setInterval(() => { if (accSection.classList.contains('active') || worldPanel.open) accRenderAll(); }, 20000);
  window.addEventListener('cannelle-orders-changed', () => { if (accSection.classList.contains('active')) accRenderAll(); });

})();
