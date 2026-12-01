/* ============================================================
   CANNELLE WORLD, TICKER (bandeau qui défile sur l'accueil)
   Fichier 100% autonome : s'insère juste sous le carrousel de
   l'accueil (ou tout seul si carousel.js n'est pas présent).
   index.html et style.css n'ont jamais besoin d'être modifiés.

   Récapitule en direct ce qu'il y a à faire, tirage gratuit
   disponible, messages non lus, photos presque toutes débloquées,
   pétition presque complète, article de blog non lu, nouveauté en
   boutique, en lisant les "ponts" exposés par chaque fichier
   concerné (aucune dépendance directe : si l'un d'eux manque, le
   ticker fonctionne quand même, juste avec moins d'informations).

   Si une connexion internet est disponible ET que la personne
   autorise sa position, une info météo en direct s'ajoute aussi
   (service gratuit, sans clé, sans compte : Open-Meteo). Aucune
   requête n'est jamais faite sans cette autorisation explicite.
   ============================================================ */

(function () {
  'use strict';

  const TICKER_REFRESH_MS = 30000;

  const tkStyle = document.createElement('style');
  tkStyle.textContent = `
.tk-bar {
  position: relative; width: 100%; overflow: hidden;
  background: #3A2A1E; border-radius: 12px; margin-bottom: 20px;
  padding: 10px 0;
}
.tk-track {
  display: flex; gap: 36px; white-space: nowrap; width: max-content;
  animation-name: tkScroll; animation-timing-function: linear; animation-iteration-count: infinite;
}
.tk-bar:hover .tk-track { animation-play-state: paused; }
@keyframes tkScroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.tk-item {
  color: #f0e6d8; font-family: 'Nunito', sans-serif; font-weight: 700; font-size: 0.86rem;
  display: inline-flex; align-items: center; gap: 8px; cursor: pointer;
}
.tk-item:hover { color: #E8B84B; }
.tk-item.tk-static { cursor: default; }
.tk-item.tk-static:hover { color: #f0e6d8; }
`;
  document.head.appendChild(tkStyle);

  function tkEscape(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // S'insère juste après le carrousel si présent, sinon juste après le grand texte
  // d'accueil — jamais besoin de savoir lequel des deux existe pour fonctionner.
  const heroText = document.querySelector('.hero-text');
  if (!heroText) return;

  heroText.insertAdjacentHTML('afterbegin', `<div class="tk-bar" id="tk-bar" style="display:none;"><div class="tk-track" id="tk-track"></div></div>`);
  const bar = document.getElementById('tk-bar');
  const track = document.getElementById('tk-track');

  function tkBuildItems() {
    const items = [];

    if (typeof window.cannelleIsDrawFreeAvailable === 'function' && window.cannelleIsDrawFreeAvailable()) {
      items.push({ icon: '🎁', text: 'Ton tirage gratuit du jour t\'attend', target: 'tirage' });
    }
    if (typeof window.cannelleGetUnreadMessageCount === 'function') {
      const n = window.cannelleGetUnreadMessageCount();
      if (n > 0) items.push({ icon: '✉️', text: `${n} nouveau${n > 1 ? 'x' : ''} message${n > 1 ? 's' : ''} de Cannelle`, target: null });
    }
    if (typeof window.cannelleGetAlbumProgress === 'function') {
      const p = window.cannelleGetAlbumProgress();
      const missing = p.total - p.unlocked;
      if (missing > 0 && missing <= 3) items.push({ icon: '📸', text: `Plus que ${missing} photo${missing > 1 ? 's' : ''} pour compléter l'album`, target: 'album' });
    }
    if (typeof window.cannelleGetPetitionsNearComplete === 'function') {
      window.cannelleGetPetitionsNearComplete(5).forEach(p => {
        items.push({ icon: '📝', text: `Plus que ${p.remaining} signature${p.remaining > 1 ? 's' : ''} pour « ${p.title} »`, target: 'petition' });
      });
    }
    if (typeof window.cannelleGetLatestUnreadBlogArticle === 'function') {
      const article = window.cannelleGetLatestUnreadBlogArticle();
      if (article) {
        items.push({
          icon: '📰',
          text: `À lire dans l'actualité : « ${article.title} »`,
          onClick: () => { if (typeof window.cannelleOpenBlogArticle === 'function') window.cannelleOpenBlogArticle(article.key); }
        });
      }
    } else if (typeof window.cannelleGetUnreadBlogCount === 'function') {
      const n = window.cannelleGetUnreadBlogCount();
      if (n > 0) items.push({ icon: '📰', text: n > 1 ? `${n} nouveaux articles d'actualité à lire` : 'Un nouvel article d\'actualité à lire', target: 'blog' });
    }
    if (typeof window.cannelleGetNewBoutiqueCount === 'function') {
      const n = window.cannelleGetNewBoutiqueCount();
      if (n > 0) items.push({ icon: '🛍️', text: `${n} nouveauté${n > 1 ? 's' : ''} en boutique`, target: 'boutique' });
    }

    // Jamais de bandeau vide — s'il n'y a rien de particulier à signaler (ou tant que la
    // météo n'a pas fini de charger, ce qui peut prendre du temps), un message par défaut
    // s'affiche à la place. Comme ça, le bandeau est toujours visible immédiatement, sans
    // attendre le prochain rafraîchissement (30 secondes) ni une donnée externe lente.
    if (!items.length) {
      items.push({ icon: '🐕', text: "Bienvenue sur Cannelle World ! Explore le site pour découvrir tout ce qu'il y a à faire.", target: null, static: true });
    }

    return items;
  }

  function tkRender() {
    const items = tkBuildItems();
    if (!items.length) { bar.style.display = 'none'; return; }
    bar.style.display = 'block';

    // Le morceau est dupliqué une fois pour que le défilement en boucle (-50%) ne laisse
    // jamais de trou visible à la jonction, quel que soit le nombre d'éléments.
    const html = items.map((it, i) =>
      `<span class="tk-item ${it.static ? 'tk-static' : ''}" data-tk-index="${i}">${it.icon} ${tkEscape(it.text)}</span>`
    ).join('<span class="tk-item tk-static">•</span>');
    track.innerHTML = html + '<span class="tk-item tk-static">•</span>' + html;

    track.querySelectorAll('[data-tk-index]').forEach(el => {
      const item = items[parseInt(el.dataset.tkIndex, 10)];
      if (typeof item.onClick === 'function') {
        el.addEventListener('click', item.onClick);
      } else if (item.target) {
        el.addEventListener('click', () => { if (typeof navigateTo === 'function') navigateTo(item.target); });
      } else {
        el.classList.add('tk-static');
      }
    });

    // Vitesse constante (px/seconde) plutôt qu'une durée fixe : avec peu d'éléments, ça
    // défile enfin à une vitesse normale au lieu de prendre 32 secondes pour presque rien
    // à afficher. scrollWidth / 2 = la largeur d'UN seul jeu d'éléments (souviens-toi, le
    // contenu est dupliqué une fois juste au-dessus pour la boucle sans coupure).
    const TK_SPEED_PX_PER_SEC = 70;
    const singleSetWidth = track.scrollWidth / 2;
    const durationSec = Math.max(6, singleSetWidth / TK_SPEED_PX_PER_SEC);
    track.style.animationDuration = durationSec + 's';
  }

  // Le premier remplissage est volontairement différé d'un instant (pas immédiat) : ce
  // fichier doit se charger tôt pour bien s'empiler sous le carrousel visuellement, mais
  // les autres fichiers (messages, blog, pétitions...) qui alimentent son contenu se
  // chargent juste après lui dans la page — sans ce court délai, le tout premier
  // affichage du ticker les raterait tous et resterait vide jusqu'au prochain
  // rafraîchissement (30 secondes plus tard).
  setTimeout(tkRender, 0);
  setInterval(() => { if (document.getElementById('accueil').classList.contains('active')) tkRender(); }, TICKER_REFRESH_MS);

})();
