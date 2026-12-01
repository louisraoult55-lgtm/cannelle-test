/* ============================================================
   CANNELLE WORLD, CARROUSEL D'ACCUEIL
   Fichier 100% autonome : masque le grand titre statique de la
   page d'accueil et le remplace par un carrousel qui défile tout
   seul — plusieurs images cliquables, chacune vers une page du
   site (blog, boutique, un nouveau mini-jeu...).
   index.html et style.css n'ont jamais besoin d'être modifiés.

   ------------------------------------------------------------
   AJOUTER UNE DIAPOSITIVE : le plus simple est d'utiliser le mode
   créateur (onglet "Carrousel") une fois chez toi, c'est fait
   pour ça, pensé pour que tu puisses en rajouter/changer toi-même
   à volonté, sans jamais me redemander. Sinon, un objet dans
   CAROUSEL_SLIDES ci-dessous fait aussi l'affaire.
   ============================================================ */

(function () {
  'use strict';

  const CAR_IMG_DIR = 'images/carrousel/';
  const CAR_INTERVAL_MS = 5500;

  const CAROUSEL_SLIDES = [
    {
      key: 'slide-bienvenue',
      img: 'bienvenue.jpg',
      title: "Bienvenue sur Cannelle World",
      sub: "Mini-jeux, boutique, actualité, album à débloquer, pétitions insolites, tout un univers rien que pour toi.",
      target: 'jeux'
    }
  ];

  const carStyle = document.createElement('style');
  carStyle.textContent = `
.hero-text h1 { display: none; }

.car-widget {
  position: relative; width: 100%; aspect-ratio: 16/7; max-height: 320px;
  border-radius: 20px; overflow: hidden; margin-bottom: 20px;
  box-shadow: 0 12px 30px rgba(58,42,30,0.18); cursor: pointer;
  background: #EAD9BE;
}
.car-slide {
  position: absolute; inset: 0; opacity: 0; transition: opacity .5s ease;
  display: flex; align-items: flex-end;
}
.car-slide.active { opacity: 1; }
.car-slide img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.car-slide-overlay {
  position: relative; z-index: 2; width: 100%; padding: 22px 24px;
  background: linear-gradient(0deg, rgba(20,14,8,0.78) 0%, rgba(20,14,8,0.15) 70%, transparent 100%);
  color: #fff;
}
.car-slide-title { font-family: 'Playfair Display', serif; font-size: clamp(1.15rem, 2.6vw, 1.5rem); font-weight: 700; margin-bottom: 4px; }
.car-slide-sub { font-size: 0.84rem; color: #f0e6d8; max-width: 520px; }

.car-dots { position: absolute; bottom: 12px; right: 16px; z-index: 3; display: flex; gap: 6px; }
.car-dot { width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,0.5); border: none; cursor: pointer; padding: 0; }
.car-dot.active { background: #fff; width: 20px; border-radius: 999px; transition: width .2s ease; }

.car-arrow {
  position: absolute; top: 50%; transform: translateY(-50%); z-index: 3;
  width: 34px; height: 34px; border-radius: 50%; border: none; cursor: pointer;
  background: rgba(20,14,8,0.4); color: #fff; display: flex; align-items: center; justify-content: center;
}
.car-arrow:hover { background: rgba(20,14,8,0.6); }
.car-arrow.prev { left: 12px; }
.car-arrow.next { right: 12px; }
.car-arrow svg { width: 16px; height: 16px; }

@media (max-width: 640px) {
  .car-widget { aspect-ratio: 4/3; max-height: none; }
  .car-arrow { display: none; }
}
`;
  document.head.appendChild(carStyle);

  const CAR_ICONS = {
    prev: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M15 5 6 14l9 9"/></svg>`,
    next: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M9 5l9 9-9 9"/></svg>`
  };

  function carEscape(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Brouillons du mode créateur (voir creator.js) — fusionnés une seule fois, comme pour
  // les photos d'album et les messages.
  try {
    const draftSlides = JSON.parse(localStorage.getItem('cannelleCreatorDraftSlides') || '[]');
    draftSlides.forEach(s => { if (s && s.key && !CAROUSEL_SLIDES.some(x => x.key === s.key)) CAROUSEL_SLIDES.push(s); });
  } catch (e) { /* brouillon illisible : ignoré */ }

  const heroText = document.querySelector('.hero-text');
  if (!heroText || !CAROUSEL_SLIDES.length) return;

  const widgetHtml = `
    <div class="car-widget" id="car-widget">
      ${CAROUSEL_SLIDES.map((s, i) => `
        <div class="car-slide ${i === 0 ? 'active' : ''}" data-car-slide="${i}">
          <img src="${CAR_IMG_DIR}${s.img}" alt="${carEscape(s.title)}">
          <div class="car-slide-overlay">
            <div class="car-slide-title">${carEscape(s.title)}</div>
            <div class="car-slide-sub">${carEscape(s.sub)}</div>
          </div>
        </div>
      `).join('')}
      ${CAROUSEL_SLIDES.length > 1 ? `
        <button class="car-arrow prev" id="car-prev" aria-label="Précédent">${CAR_ICONS.prev}</button>
        <button class="car-arrow next" id="car-next" aria-label="Suivant">${CAR_ICONS.next}</button>
        <div class="car-dots" id="car-dots">
          ${CAROUSEL_SLIDES.map((_, i) => `<button class="car-dot ${i === 0 ? 'active' : ''}" data-car-dot="${i}" aria-label="Diapositive ${i + 1}"></button>`).join('')}
        </div>
      ` : ''}
    </div>
  `;
  heroText.insertAdjacentHTML('afterbegin', widgetHtml);

  if (typeof wireImageFallback === 'function') {
    document.querySelectorAll('#car-widget img').forEach(wireImageFallback);
  }

  let carIndex = 0;
  let carTimer = null;

  function carGoTo(i) {
    carIndex = (i + CAROUSEL_SLIDES.length) % CAROUSEL_SLIDES.length;
    document.querySelectorAll('.car-slide').forEach((el, idx) => el.classList.toggle('active', idx === carIndex));
    document.querySelectorAll('.car-dot').forEach((el, idx) => el.classList.toggle('active', idx === carIndex));
  }

  function carRestartTimer() {
    clearInterval(carTimer);
    carTimer = setInterval(() => {
      if (document.getElementById('accueil').classList.contains('active')) carGoTo(carIndex + 1);
    }, CAR_INTERVAL_MS);
  }

  const widget = document.getElementById('car-widget');
  widget.addEventListener('click', (e) => {
    if (e.target.closest('.car-arrow') || e.target.closest('.car-dot')) return;
    const target = CAROUSEL_SLIDES[carIndex].target;
    if (target && typeof navigateTo === 'function') navigateTo(target);
  });

  const prevBtn = document.getElementById('car-prev');
  const nextBtn = document.getElementById('car-next');
  if (prevBtn) prevBtn.addEventListener('click', (e) => { e.stopPropagation(); carGoTo(carIndex - 1); carRestartTimer(); });
  if (nextBtn) nextBtn.addEventListener('click', (e) => { e.stopPropagation(); carGoTo(carIndex + 1); carRestartTimer(); });
  document.querySelectorAll('.car-dot').forEach(dot => {
    dot.addEventListener('click', (e) => { e.stopPropagation(); carGoTo(parseInt(dot.dataset.carDot, 10)); carRestartTimer(); });
  });

  if (CAROUSEL_SLIDES.length > 1) carRestartTimer();

})();
