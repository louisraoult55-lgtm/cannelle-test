/* Pas d'emoji dans le site : chaque emoji affiché est remplacé par une petite image sobre
   (images/emojis/emo-*.webp), à la taille du texte. Si l'image n'existe pas (encore), l'emoji
   est simplement retiré. Les symboles typographiques (✕ ✓ ✦ ★ ♥ …) restent du texte.
   Fichier autonome : il surveille la page et traite aussi tout ce qui s'affiche plus tard.
   Les jeux (dans leurs cadres) et le mode Créateur ne sont pas touchés. */
(function () {
  'use strict';
  const DIR = 'images/emojis/';
  const MAP = {
    '😭': 'emo-pleure', '😢': 'emo-pleure', '🥺': 'emo-pleure', '😿': 'emo-pleure',
    '😂': 'emo-rire', '🥹': 'emo-emu', '😮': 'emo-surpris', '🤔': 'emo-reflechit', '🤫': 'emo-chut',
    '😴': 'emo-dodo', '💤': 'emo-dodo', '😍': 'emo-amoureux', '🤩': 'emo-etoiles-yeux', '😡': 'emo-colere', '🙂': 'emo-sourire',
    '🥳': 'emo-fete', '🎉': 'emo-fete', '💀': 'emo-crane',
    '👍': 'emo-pouce', '👎': 'emo-pouce-bas', '🙏': 'emo-merci',
    '❤': 'emo-coeur', '💖': 'emo-coeur', '💕': 'emo-coeur', '💛': 'emo-coeur', '💋': 'emo-bisou',
    '🐕': 'emo-chien', '🐶': 'emo-chien', '🐾': 'emo-patte', '🐱': 'emo-chat',
    '✅': 'emo-valide', '✨': 'emo-etincelles', '⭐': 'emo-etoile', '🎆': 'emo-feu-artifice', '🎄': 'emo-sapin',
    '🔒': 'emo-cadenas', '🎁': 'emo-cadeau', '⚠': 'emo-attention', '🚨': 'emo-attention',
    '👀': 'emo-yeux', '🏠': 'emo-maison', '🏡': 'emo-maison', '🔥': 'emo-feu', '🎡': 'emo-grande-roue', '🛍': 'emo-sac',
    '⚡': 'emo-eclair', '💥': 'emo-boum', '🌳': 'emo-arbre', '✉': 'emo-lettre', '📰': 'emo-journal', '📝': 'emo-journal', '📖': 'emo-livre',
    '🛠': 'emo-outils', '💨': 'emo-vent', '🥞': 'emo-crepe', '🍞': 'emo-pain', '👨‍🍳': 'emo-cuisinier', '🧬': 'emo-adn',
    '📦': 'emo-colis', '🧾': 'emo-ticket', '🪙': 'emo-piece', '📸': 'emo-photo', '🖼': 'emo-photo', '📍': 'emo-epingle', '🧦': 'emo-chaussettes',
    '🗑': 'emo-poubelle', '📞': 'emo-telephone', '🕐': 'emo-horloge', '⏰': 'emo-horloge', '⏳': 'emo-sablier', '🧣': 'emo-echarpe',
    '🌗': 'emo-lune', '💡': 'emo-ampoule', '☁': 'emo-nuage', '⏸': 'emo-pause', '🗺': 'emo-carte', '🎾': 'emo-balle', '🍖': 'emo-viande',
    '💧': 'emo-goutte', '🍗': 'emo-nugget', '💬': 'emo-bulle', '🔄': 'emo-recharger'
  };
  // Symboles typographiques gardés tels quels (ce ne sont pas des emoji).
  const TEXTE = new Set([...'✕✓✦★♥✗✖✥☷↗♡✴☐☑©®™↩→←↑↓·•']);
  let RE;
  try { RE = /\p{Extended_Pictographic}️?(?:‍\p{Extended_Pictographic}️?)*|[\u{1F1E6}-\u{1F1FF}]{2}/gu; }
  catch (_) { RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23F0}-\u{23FA}]️?(?:‍[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]️?)*/gu; }
  const cle = e => e.replace(/️/g, '');
  const estEmoji = e => !TEXTE.has(cle(e)) && /\S/.test(e);
  const contient = s => { if (!s) return false; RE.lastIndex = 0; let m; while ((m = RE.exec(s))) if (estEmoji(m[0])) return true; return false; };
  const sansEmoji = s => s.replace(RE, m => estEmoji(m) ? '' : cle(m) === '↩' ? '↩' : m).replace(/️/g, '').replace(/ {2,}/g, ' ');

  const absents = new Set();
  const css = document.createElement('style');
  css.textContent = '.ce-emo{display:inline-block;height:1.15em;width:auto;vertical-align:-.22em;margin:0 .06em;object-fit:contain;pointer-events:none;user-select:none}';
  document.head.append(css);

  const HORS = 'script,style,textarea,noscript,code,pre,[contenteditable=""],[contenteditable="true"],#cr-panel,#cr-fab,.cr-panel,.cr-mini-btn,.cr-empty-note';
  const TEXTE_SEUL = 'option,title,svg,select'; // pas d'image possible : on retire l'emoji
  function image(nom) {
    const im = document.createElement('img');
    im.className = 'ce-emo'; im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.decoding = 'async'; im.draggable = false;
    im.src = DIR + nom + '.webp';
    im.onerror = () => { absents.add(nom); im.remove(); };
    return im;
  }
  function texte(node) {
    const v = node.nodeValue; if (!contient(v)) return;
    const p = node.parentElement; if (!p || p.closest(HORS)) return;
    if (p.closest(TEXTE_SEUL)) { node.nodeValue = sansEmoji(v); return; }
    const frag = document.createDocumentFragment(); let last = 0, m; RE.lastIndex = 0;
    while ((m = RE.exec(v))) {
      if (!estEmoji(m[0])) continue;
      if (m.index > last) frag.append(v.slice(last, m.index));
      const nom = MAP[cle(m[0])];
      if (nom && !absents.has(nom)) frag.append(image(nom));
      last = m.index + m[0].length;
    }
    if (last < v.length) frag.append(v.slice(last).replace(/^️+/, ''));
    node.replaceWith(frag);
  }
  const ATTRS = ['title', 'aria-label', 'placeholder', 'alt', 'data-tip'];
  function attributs(el) {
    if (el.closest?.(HORS)) return;
    for (const a of ATTRS) { const v = el.getAttribute?.(a); if (v && contient(v)) el.setAttribute(a, sansEmoji(v).trim()); }
  }
  function traiter(root) {
    if (!root) return;
    if (root.nodeType === 3) { texte(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (root.closest(HORS)) return; attributs(root); }
    if (!contient(root.textContent) && !(root.querySelector && root.querySelector('[title],[aria-label],[placeholder],[alt]'))) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(texte);
    root.querySelectorAll?.('[title],[aria-label],[placeholder],[alt],[data-tip]').forEach(attributs);
  }
  function titre() { if (contient(document.title)) document.title = sansEmoji(document.title).trim(); }

  let file = new Set(), prevu = false;
  function plus_tard(n) { file.add(n); if (!prevu) { prevu = true; queueMicrotask(vider); } }
  function vider() { prevu = false; const l = [...file]; file = new Set(); for (const n of l) if (n.isConnected) traiter(n); titre(); }
  const obs = new MutationObserver(muts => {
    for (const m of muts) {
      if (m.type === 'childList') m.addedNodes.forEach(plus_tard);
      else if (m.type === 'characterData') plus_tard(m.target);
      else if (m.type === 'attributes') plus_tard(m.target);
    }
  });
  function demarrer() {
    traiter(document.body); titre();
    obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.body) demarrer(); else document.addEventListener('DOMContentLoaded', demarrer, { once: true });
  window.CannelleEmojis = { sansEmoji, traiter, absents: () => [...absents], liste: () => [...new Set(Object.values(MAP))] };
})();
