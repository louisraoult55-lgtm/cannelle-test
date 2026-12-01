/* La balle de Cannelle, avec une vraie physique.
   - On attrape la balle (elle se soulève dans la main), on fait un geste et on relâche :
     la vitesse et l'amplitude du geste donnent la force du lancer.
   - Elle rebondit sur les bâtiments, les décorations et les zones interdites de l'atelier,
     roule, ralentit. Dans l'eau (rivière, mer), elle flotte et dérive doucement.
   - Cannelle ne part qu'une fois la balle arrêtée (il ne « devine » pas où elle tombe).
     Il la rapporte dans la gueule (on voit juste un bout rouge), s'assoit face à toi et halète.
     Si elle est dans l'eau, il va jusqu'au bord, s'assoit face à elle, attend… puis abandonne.
   - S'il marche dessus en se promenant, il la pousse du museau : elle roule un peu plus loin.
   Fichier autonome (seul ajout ailleurs : land-renderer accepte des objets en plus à trier). */
(function () {
  'use strict';
  const R0 = window.CannelleLandRenderer, C = window.CannelleLandCore, L = window.CannelleLife;
  if (!R0?.prototype || !C || !L) return;
  // Masque de l'eau de la carte (calculé depuis le terrain, cases de 4px), en dessous des montagnes.
  const MASK = { w: 444, h: 222, s: 4, bits: atob('////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////5////////////////////////////////////////////////////////////////////////yX+/////////////////////////////////////////////////////////////////////58T//////////////////////////////////////////////////////////////////////8/bCDg/////////////////////////////////////////////////////////////////////4EEhvb////////////////////////3/P9///////////////////////////////////////8fAAAY/v//////////////////////T/nj3///////////////////////////////////////94kAAAf4/////////////////////z/sdf+P9////////////////////////////////////8//COBAMP//////////////////////wf9//gH+//////////////////////////////////9//t//OODB8///+P//////9///////Pw/g/c//APj/////X/7//+v/////////f/H//////////+fz3QsAGBxwfEz+A/r//3/8/////xvn4+0fyAAA9/f//z//v/8f/P///////+dn/P///////392zh8AfOiEAITuTT8P////gP////+PyXt/j4AFgAH//5//+f+o/OP6/////v97fgz/////////93d+ARAPfxgAgJjtu4P/Pw7g////f5wQ+HkIAAC2+/lnzI//D8Hxvv//f+/P//+n8f//f////7/34zsAQ8CPDQAAeP4/7r/nA/r//vf9C4E/AQhEAP6Bf8R4+A8QHg7n/+///Of///3/3/f7//9/PP//g3AQ8NkAAQCC++E4MXz+/v4///8H/AHAAQQAP/D/4+9//TNHYn5//oH////////w////f/+//5/BCINHPwAAYPB/P4ADP8//////f+EDEABAAPAH+D////+3Y2z/5/8f+P///38An/7///////17PIwZAPwHAAIA3fsDP+AB3P////9xFgBAAAAEMAD/+f8zf34H9////wP+////A8Dl/////z//n0cTgSGAbmAAAAb9P/ADsMjx////AwAAAABABwAA4Iz/f+f///r//38BAP9P/2MAAPj////99f9vMBgMJwAaAEAAgH8HbwS/1////wYAAAAABHAAAAAc8P93//////9/AAAAzgAfAwAA/v////v/nwLAwfgA+wEAAADw+/6U9TP89/8DAAAAAAUIBwAAgAD4/////////wEAAEAcABAAAID//////785AD7gR4AbIAAAAMD/xvO9OHz+hwAAAAAAgBDgAAAcAP7///////8TAAHgAAEAAAAA4P9z+f/fwSHwAz4M+A8EAAgCwDA+Hvj/9wwAAAAAADACAQ+IyAHgv///////HwMKOEAAAAAAAAAgQBz8ixAcD5/J54D/gQMIAAAA+9MB//+HAAMAAAYAGQDwgMgOAOH//////x83AMBRYAAAAAAAAACgEA5c4fvgkABl4E8gAAIAAPB9XPi/HwA4AB6AQJAAAA+I/QAY+P//////vyMATgcOAAAAAAAAAPAAoAj8D87BMA5+BABgAAAA//eDf1uAAACAARgAAABxwMBPAAD8//////8ZAQD0IAAAAAAAAAAQeICC4D8ADoyLYAoAAB4AAHR/vnAABHgAABgAAMAAAB4MfAcEgP/////nHQAAgAcAAAAAAAAAEAEGIgBeAHBg/CACAQDAAAAA/8MbA0QABwAAAYAADBDg4YA/AADgv///P1YAAAAAAAAAAAAAAAASAIAEAAAAB3CHJ3gAABwAAPD/PhMgATAAYAAAIAAAAw4G3AEAAOAD3v8DAAAAAAAAAAAAAAAAACEgwAAABgwAP1CAAwAABwAB/w8AgBgAAAAAAAAAAAjgEICMAAAAIADAAwAAAAAAAAAAAAAAAAAAIAAMACBgAPiAYAABAOAAgPA+AADGAAQAhAAAAADAAAYEEAAAAAAAADwAAAAAAAAAAAAAAAAAAABHkAAPAArAgcADGAAAHAAIDwAAMABABAAIAAAAAAAgAICRAAAAAAAAAgCAAAgAAAAAAAAAAAAAAKAAwAAAAAceDgDAAAAHABYAAAIBAGAAAAAAAAAAAAIA7BEAAAAQAAAAAAiAAAAAAAAAAAAAAAAAAADAAAAY4GwAAB4A6AAAAwAAAwAAhoAAAAAAAAAAAGA7OAAAAAAAAACGAAAAAAAAAAAAAAAAADDgQAACwMDhBwCAAwAcADAAeDgAAAAYAAAAAAAAAqgAgMUHDAAAAAAAABgAAAAAAAAAAAAAAAAACh4AOAAEDE8AAAAAABEAAIABATAAgAEAMAAAAADgcwB4NHAAAAAAAAAAAAAAAAAAAAAAAAAAAAA0BwMIIGx4AAAAAAAwAAAAcAAAAQCIAwAGAICAAZ+DnAMAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAMAfgAFihgeEAQQAggcAAMAAAAAAgAAAYAAAAAjwAHg4AAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAA0AMAADjIIAgAwOAwQCAEBgAAAAAAAAAAAACA4ADggAMQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABIAACAhwEBAAAAGAcAVwAAAAAAAAAAAAAAAOADAAMIwQEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPQAAOADCAAHCADCAGUAAAAEAAAAAAAAAAAAAAAAqIABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAnAgABEBBQAMAAABwAwAAAAAAAAAAAAAAAAAAAAAIAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAyQkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgABAAAAAAggAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAgAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAfAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/h8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+HwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP4PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/w8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAID/AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgP8BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/AMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAID/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8B8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgH8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwHwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP4HAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADA/wcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD/DwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/P8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8//8fAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//z8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD/PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgP8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA/x8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAID/HwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4P8fAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4/z8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPj/fwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+P//AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADg//8BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4/38AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7/PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//8fAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMD//w8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8P//AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7/PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA//8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMD//wMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8P//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8/x8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7/DwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOD/PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+P8HAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+/wEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw/wcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPx/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADA/w8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPj/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/wcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/g8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOD/AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/B8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMD/AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+H8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAID/DwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8P8BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw/wMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7/AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA/+MBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMA/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8AMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMD/BwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA//8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD//wEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+P//AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+/z8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP//HwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw//8HAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPj//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOD//wcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/P//AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAID//x8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8P//AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP//HwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD///MAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4//8BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+//////8BAAAAAAAAAAAAAAAAAAAAAAAAAAAAgP//HwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA////////PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4//8DAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP///////78AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//fwAAAAAAAAAAAAAAAAAAAAAAAAAAAPj/////////A4ABAAAAAAAAAAAAAAAAAAAAAAAAAADw//8HAAAAAAAAAAAAAAAAAAAAAAAAAAD+/////////w4AjvcHAAAAAAAAAAAAAAAAAAAAAAAAAP//fwAAAAAAAAAAAAAAAAAAAAAAAADA//////////8vAOD//wcAAAAAAAAAAAAAAAAAAAAAAADw//8HAAAAAAAAAAAAAAAAAAAAAAAA4P//////////fwAw/////wcAAAAAAAAAAAAAAAAAAAAAAP//fwAAAAAAAAAAAAAAAAAAAAAAAPD///////////8BwPn//////wAAAAAAAAAAAAAAAAAAAADw//8HAAAAAAAAAAAAAAAAAAAAAAD4////////////BQD8////////BwAAAAAAAAAAAAAAAAAAAP//PwAAAAAAAAAAAAAAAAAAAAAA/P///////////wsAwP////////8PAAAAAAAAAAAAAAAAAADw//8DAAAAAAAAAAAAAAAAAAAAAPz///////////89AMj//////////z8AAAAAAAAAAAAAAAAAgP//DwAAAAAAAAAAAAAAAAAAAAD4////////////3wDg/P//////////PwAAAAAAAAAAAAAAAAD8/38AAAAAAAAAAAAAAAAAAAAAoP////////////8BAP////////////9/AAAAAAAAAAAAAAAA4P//BwAAAAAAAAAAAAAAAAAAAAD4////////////HwDy/////////////z8AAAAAAAAAAAAAAAD+/x8AAAAAAAAAAAAAAAAAAAAAAP7///////////8NmP//////////////DwAAAAAAAAAAAAAA8P9/AAAAAAAAAAAAAAAAAAAAeAfA////////////38f///////////////8DAAAAAAAAAAAAAID//wEAAAAAAAAAAAAAAAAAAPB/AbD///////////99/v///////////////wAAAAAAAAAAAAAA/P8PAAAAAAAAAAAAAAAAAAD4/3cA+v////////////H///////////////8/AAAAAAAAAAAAAPD/PwAAAAAAAAAAAAAAAAAA8P//JwD//////////////////////////////wMAAAAAAAAAAACA//8AAAAAAAAAAAAAAAAAAMD//38OoP////////////////////////////9/AAAAAAAAAAAAAPj/DwAAAAAAAAAAAAAAAAAA////9wDw/////////////////////////////x8AAAAAAAAAAADA/38AAAAAAAAAAAAAAAAAAPz////vAOz/////////////////////////////AwAAAAAAAAAAAPz/AwAAAAAAAAAAAAAAAADw/////x4A/v////////////////////////////8AAAAAAAAAAADA/z8AAAAAAAAAAAAAAAAAwP//////DYD/////////////////////////////PwAAAAAAAAAAAPz/AwAAAAAAAAAAAAAAAAD//////98B4P////////////////////////////8HAAAAAAAAAADA/38AAAAAAAAAAAAAAAAA/v//////HQHY/////////////////////////////wMAAAAAAAAAAPj/HwAAAAAAAAAAAAAAAPD///////85APz/////////////////////////////AQAAAAAAAACA//8DAAAAAAAAAAAAAADw////////nw+A//////////////////////////////8BAAAAAAAAAPD//wAAAAAAAAAAAAAAwP//////////AKD//////////////////////////////wEAAAAAAAAA//8/AAAAAAAAAAAAAMD//////////wcA+P//////////////////////////////DwAAAAAAAPj//z8AAAAAAAAAAACA//////////9/BAD2//////////////////////////////8PAAAAAACA////DwAAAAAAAAAA4P///////////28AAP///////////////////////////////38AAAAAAP7///8fAAAAAAAAAOD/////////////BADw/////////////////////////////////wcAAAD//////38AAAAAAADg//////////////8BcP//////////////////////////////////H/D//////////wcAAAAA8P//////////////HwD3////////////////////////////////////////////////DwAA4PP///////////////8N+P//////////////////////////////////////////////////w/////////////////////n/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////') };
  const waterAt = (x, y) => {
    if (y < 240) return false;
    const cx = Math.floor(x / MASK.s), cy = Math.floor(y / MASK.s);
    if (cx < 0 || cy < 0 || cx >= MASK.w || cy >= MASK.h) return y > 700; // hors carte en bas : la mer
    const i = cy * MASK.w + cx; return (MASK.bits.charCodeAt(i >> 3) >> (i & 7) & 1) === 1;
  };
  const renderer = () => window.CannelleLand?.getRenderer?.() || null;
  const isMap = r => !!r?.canvas?.classList?.contains('ld-map');
  const dog = r => r?.life?.actors?.get?.('cannelle') || null;
  const reduced = () => { try { return !!window.CannelleUI?.reduced?.(); } catch (_) { return false; } };
  // Bout de la gueule de Cannelle pour chaque image de ses planches (fichier → ligne → image),
  // relevé sur les dessins : 0 quand la gueule est cachée (vu de dos).
  const MOUTHS = {"walk.webp":[[[0.484,0.617],[0.484,0.617],[0.486,0.621],[0.486,0.621],[0.486,0.613],[0.486,0.613],[0.484,0.617],[0.484,0.617],[0.484,0.616],[0.484,0.616],[0.486,0.617],[0.486,0.617]],[[0.359,0.586],[0.359,0.586],[0.359,0.586],[0.368,0.565],[0.368,0.565],[0.368,0.565],[0.359,0.6],[0.359,0.6],[0.359,0.6],[0.356,0.57],[0.356,0.57],[0.356,0.57]],[[0.18,0.57],[0.18,0.57],[0.18,0.57],[0.178,0.574],[0.178,0.574],[0.178,0.574],[0.18,0.57],[0.18,0.57],[0.18,0.57],[0.178,0.572],[0.178,0.572],[0.178,0.572]],[0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0],[[0.82,0.57],[0.82,0.57],[0.82,0.57],[0.822,0.574],[0.822,0.574],[0.822,0.574],[0.82,0.57],[0.82,0.57],[0.82,0.57],[0.822,0.572],[0.822,0.572],[0.822,0.572]],[[0.641,0.586],[0.641,0.586],[0.641,0.586],[0.632,0.565],[0.632,0.565],[0.632,0.565],[0.641,0.6],[0.641,0.6],[0.641,0.6],[0.644,0.57],[0.644,0.57],[0.644,0.57]]],"idle.webp":[[[0.482,0.601]],[[0.373,0.564]],[[0.212,0.576]],[0],[0],[0],[[0.788,0.576]],[[0.627,0.564]]],"sit.webp":[[0],[0],[0],[0],[0],[0],[0],[0]],"sitDown.webp":[[[0.482,0.601],[0.5,0.645],0,0],[[0.373,0.564],[0.35,0.593],[0.788,0.618],0],[[0.212,0.576],0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[[0.788,0.576],0,0,0],[[0.627,0.564],[0.65,0.593],[0.212,0.618],0]],"sniff.webp":[[[0.482,0.601],[0.482,0.611],[0.485,0.62],[0.486,0.619]],[[0.373,0.564],[0.352,0.577],[0.366,0.58],[0.338,0.58]],[[0.212,0.576],[0.485,0.736],0,0],[0,[0.729,0.669],[0.464,0.709],[0.443,0.709]],[0,0,0,0],[0,[0.271,0.669],[0.484,0.709],[0.502,0.709]],[[0.788,0.576],[0.454,0.736],0,0],[[0.627,0.564],[0.648,0.577],[0.634,0.58],[0.662,0.58]]],"pantSit.webp":[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],"run.webp":[[[0.482,0.596],[0.482,0.606],[0.488,0.607],[0.482,0.568],[0.48,0.52],[0.482,0.52],[0.485,0.573],[0.486,0.581]],[[0.339,0.511],[0.324,0.548],[0.326,0.528],[0.325,0.501],[0.318,0.449],[0.326,0.498],[0.327,0.538],[0.334,0.497]],[[0.145,0.478],[0.15,0.57],[0.711,0.673],[0.15,0.517],[0.631,0.482],0,[0.143,0.402],[0.145,0.419]],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0],[[0.855,0.478],[0.85,0.57],[0.289,0.673],[0.85,0.517],[0.369,0.482],0,[0.857,0.402],[0.855,0.419]],[[0.661,0.511],[0.676,0.548],[0.674,0.528],[0.675,0.501],[0.682,0.449],[0.674,0.498],[0.673,0.538],[0.666,0.497]]],"sniffWalk.webp":[[[0.476,0.673],[0.476,0.673],[0.476,0.669],[0.476,0.669],[0.478,0.675],[0.478,0.675],[0.479,0.681],[0.479,0.681],[0.475,0.675],[0.475,0.675],[0.481,0.678],[0.481,0.678]],[[0.364,0.614],[0.364,0.614],[0.364,0.614],[0.385,0.548],[0.385,0.548],[0.385,0.548],0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0],[[0.477,0.718],[0.477,0.718],[0.457,0.692],[0.457,0.692],[0.468,0.71],[0.468,0.71],[0.469,0.725],[0.469,0.725],[0.476,0.705],[0.476,0.705],[0.455,0.713],[0.455,0.713]],[0,0,0,0,0,0,0,0,0,0,0,0],[[0.469,0.718],[0.469,0.718],[0.489,0.692],[0.489,0.692],[0.479,0.71],[0.479,0.71],[0.476,0.725],[0.476,0.725],[0.468,0.705],[0.468,0.705],[0.49,0.713],[0.49,0.713]],[0,0,0,0,0,0,0,0,0,0,0,0],[[0.636,0.614],[0.636,0.614],[0.636,0.614],[0.615,0.548],[0.615,0.548],[0.615,0.548],0,0,0,0,0,0]],"sniffWalkDown.webp":[[[0.479,0.677],[0.472,0.643]],[[0.368,0.59],0],[[0.215,0.703],[0.205,0.711]],[0,0],[0,0],[0,0],[[0.785,0.703],[0.795,0.711]],[[0.632,0.59],0]],"runStart.webp":[[[0.482,0.601],[0.482,0.611],[0.482,0.605]],[[0.373,0.564],[0.373,0.598],[0.361,0.549]],[[0.212,0.576],[0.802,0.677],[0.215,0.577]],[0,0,0],[0,0,0],[0,0,0],[[0.788,0.576],[0.198,0.677],[0.785,0.577]],[[0.627,0.564],[0.627,0.598],[0.639,0.549]]],"walkTurn.webp":[[[0.341,0.571],[0.341,0.571],[0.341,0.571],[0.328,0.588],[0.328,0.588],[0.328,0.588],[0.331,0.573],[0.331,0.573],[0.331,0.573],[0.329,0.584],[0.329,0.584],[0.329,0.584]],[[0.259,0.631],[0.259,0.631],[0.259,0.631],[0.263,0.632],[0.263,0.632],[0.263,0.632],[0.253,0.632],[0.253,0.632],[0.253,0.632],[0.263,0.643],[0.263,0.643],[0.263,0.643]],[0,0,0,0,0,0,0,0,0,0,0,0],[[0.666,0.588],[0.666,0.588],[0.666,0.588],0,0,0,0,0,0,0,0,0],[[0.334,0.588],[0.334,0.588],[0.334,0.588],0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0],[[0.741,0.631],[0.741,0.631],[0.741,0.631],[0.737,0.632],[0.737,0.632],[0.737,0.632],[0.747,0.632],[0.747,0.632],[0.747,0.632],[0.737,0.643],[0.737,0.643],[0.737,0.643]],[[0.659,0.571],[0.659,0.571],[0.659,0.571],[0.482,0.616],[0.482,0.616],[0.482,0.616],[0.482,0.602],[0.482,0.602],[0.482,0.602],[0.48,0.612],[0.48,0.612],[0.48,0.612]]],"runTurn.webp":[[[0.482,0.628],[0.482,0.631],[0.482,0.627],[0.48,0.611],[0.482,0.607],[0.484,0.616],[0.48,0.622],[0.482,0.627]],[[0.155,0.476],[0.169,0.474],[0.745,0.571],[0.716,0.559],[0.721,0.546],[0.18,0.472],[0.194,0.472],[0.173,0.475]],[0,[0.17,0.467],0,0,0,0,0,0],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0],[0,[0.83,0.467],0,0,0,0,0,0],[[0.845,0.476],[0.831,0.474],[0.255,0.571],[0.284,0.559],[0.279,0.546],[0.82,0.472],[0.806,0.472],[0.827,0.475]],[[0.486,0.628],[0.486,0.631],[0.486,0.627],[0.488,0.611],[0.485,0.607],[0.484,0.616],[0.488,0.622],[0.486,0.627]]],"walkStart.webp":[[[0.482,0.601],[0.486,0.601],[0.482,0.615]],[[0.373,0.564],[0.366,0.562],[0.369,0.582]],[[0.212,0.576],[0.201,0.576],[0.18,0.572]],[0,0,0],[0,0,0],[0,0,0],[[0.788,0.576],[0.799,0.576],[0.82,0.572]],[[0.627,0.564],[0.634,0.562],[0.631,0.582]]],"walkStop.webp":[[[0.484,0.599],[0.486,0.612],[0.482,0.601]],[[0.366,0.551],[0.366,0.544],[0.373,0.564]],[[0.204,0.571],[0.208,0.576],[0.212,0.576]],[0,0,0],[0,0,0],[0,0,0],[[0.796,0.571],[0.792,0.576],[0.788,0.576]],[[0.634,0.551],[0.634,0.544],[0.627,0.564]]],"runStop.webp":[[[0.482,0.624],[0.482,0.621],[0.482,0.601]],[[0.368,0.598],[0.37,0.582],[0.373,0.564]],[[0.211,0.595],[0.212,0.576],[0.212,0.576]],[0,0,0],[0,0,0],[0,0,0],[[0.789,0.595],[0.788,0.576],[0.788,0.576]],[[0.632,0.598],[0.63,0.582],[0.627,0.564]]],"sniffWalkUp.webp":[[[0.479,0.663]],[[0.376,0.602]],[[0.223,0.702]],[0],[0],[0],[[0.777,0.702]],[[0.624,0.602]]],"turnRest.webp":[[[0.482,0.601],[0.484,0.609],[0.373,0.564],[0.373,0.564],[0.265,0.559],[0.212,0.576]],[0,0,0,0,0,0],[[0.212,0.576],0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,[0.788,0.576]],[0,0,0,0,0,0],[[0.788,0.576],[0.735,0.559],[0.627,0.564],[0.627,0.564],[0.638,0.582],[0.482,0.601]],[0,0,0,0,0,0]]};

  /* Chaque jouet (balle, frisbee, ballon de plage) est une copie de la même mécanique, avec ses réglages :
     taille, poids dans l'air, rebonds, et ce que Cannelle en fait (le rapporter dans la gueule, ou le pousser). */
  const JOUETS = {};
  function creer(CFG) {
  const IMG = CFG.img, ID = CFG.id, NOMJ = CFG.nom, LE = CFG.le, SA = CFG.sa;
  const D = CFG.D, NEAR = 300;          // NEAR : Cannelle ne joue que s'il est assez près de toi ; D : diamètre (unités carte, avant profondeur)
  const G = CFG.G || 980, REST_SPEED = 7, FRICTION = CFG.frott || 210, BOUNCE_FLOOR = CFG.rebondSol ?? .42, BOUNCE_WALL = CFG.rebondMur ?? .58;
  const PAN = () => CFG.panier ? window.CannellePanier : null;
  const PRISE = (13 + Math.max(0, D - 12) / 2); // à quelle distance il l'attrape / le touche
  const VZ = sp => CFG.vz ? CFG.vz(sp) : Math.min(520, 90 + sp * .4);
  const autreJeu = () => Object.values(JOUETS).some(j => j.id !== ID && j.joue());
  /* ---------------- Géométrie : murs et eau ---------------- */
  let geo = null;
  function inside(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function geometry(r) {
    const s = r.getScene(), base = s._freeBase || s, key = base.items.length + ':' + base.zones.length + ':' + base.zones.reduce((a, z) => a + z.points.length, 0) + ':' + (window.CannelleTownUI?.town?.revision || 0) + ':' + Math.round(r.w || 0) + 'x' + Math.round(r.h || 0);
    if (geo && geo.base === base && geo.key === key) return geo;
    const walls = [], wallItems = [];
    // Zones dessinées dans l'atelier : « Passage de la balle » enlève les rebonds automatiques
    // (bâtiments, zones interdites) dont le centre est dedans ; « Rebond de la balle » ajoute un mur.
    const pass = base.zones.filter(z => z.kind === 'pass' && z.points.length >= 3).map(z => z.points);
    const freed = poly => { if (!pass.length) return false; const c = [poly.reduce((a, p) => a + p[0], 0) / poly.length, poly.reduce((a, p) => a + p[1], 0) / poly.length]; return pass.some(z => inside(c, z)); };
    for (const z of base.zones) if (z.kind === 'bounce' && z.points.length >= 3) { walls.push(z.points); wallItems.push(null); }
    for (const it of base.items) {
      const cat = base.catalog.find(c => c.id === it.type);
      // le panier de basket a sa propre physique (poteau, panneau, cercle, filet) : pas un mur infini
      if (!cat || cat.category === 'food' || it.type === 'panier-basket') continue;
      const f = C.footprint(it, base); if (f?.length >= 3 && !freed(f)) { walls.push(f); wallItems.push(it); }
    }
    for (const z of base.zones) {
      if (!['blocked', 'walkblocked'].includes(z.kind) || z.points.length < 3) continue;
      // Une zone surtout faite d'eau (rivière) n'est pas un mur : la balle y tombe et flotte.
      const xs = z.points.map(p => p[0]), ys = z.points.map(p => p[1]); let n = 0, w = 0;
      for (let x = Math.min(...xs); x <= Math.max(...xs); x += 6) for (let y = Math.min(...ys); y <= Math.max(...ys); y += 6) if (inside([x, y], z.points)) { n++; if (waterAt(x, y)) w++; }
      if ((!n || w / n < .5) && !freed(z.points)) {
        // Une zone interdite tracée autour d'un bâtiment prend le volume de ce bâtiment (sinon : mur sans fin, comme avant).
        const c = [z.points.reduce((a, p) => a + p[0], 0) / z.points.length, z.points.reduce((a, p) => a + p[1], 0) / z.points.length];
        const it = base.items.find(i => { const f = C.footprint(i, base); return f?.length >= 3 && inside(c, f) && window.CannelleVolumes?.volume(base, i); }) || null;
        walls.push(z.points); wallItems.push(it);
      }
    }
    const roam = base.zones.filter(z => z.kind === 'roam' && z.points.length >= 3).map(z => z.points);
    // Sur un écran large, on voit le paysage au-delà des deux bords de la carte : un jouet peut y aller
    // (plus de mur invisible au bord) ; il ne s'arrête qu'au bord de ce qu'on voit.
    let marge = 0;
    try {
      const n = document.getElementById('site-nav'), bar = n && document.body.classList.contains('cl-world-home') ? Math.max(0, n.getBoundingClientRect().bottom - r.canvas.getBoundingClientRect().top) : 0;
      const z0 = Math.min(r.w / base.width, (r.h - (bar < r.h * .4 ? bar : 0)) / base.height);
      marge = Math.max(0, (r.w / z0 - base.width) / 2);
      const im = r.asset(base.surroundings?.day); if (im?.naturalWidth) marge = Math.min(marge, Math.max(0, (base.height * im.naturalWidth / im.naturalHeight - base.width) / 2)); else marge = 0;
    } catch (_) { marge = 0; }
    return (geo = { base, key, walls, wallItems, roam, w: base.width, h: base.height, marge });
  }
  // Les bâtiments ont un volume (volumes.js) : au-dessus de son toit, la balle passe ; dessous, c'est un mur.
  const VOL = () => window.CannelleVolumes || null;
  function auDessus(g, i, p, z) {
    const it = g.wallItems?.[i], V = VOL(); if (z == null || !it || !V || !V.volume(g.base, it)) return false;
    return z >= V.hauteur(g.base, it, p[0], p[1]) - 2;
  }
  const blocked = (g, p, z) => g.walls.some((w, i) => inside(p, w) && !auDessus(g, i, p, z));
  // le toit sous la balle (si elle est dessus ou au-dessus) : { h, item }
  function toit(g, x, y, z) {
    const V = VOL(); if (!V || !g.wallItems) return null;
    let best = null;
    for (let i = 0; i < g.walls.length; i++) {
      const it = g.wallItems[i]; if (!it || !V.volume(g.base, it)) continue;
      const h = V.hauteur(g.base, it, x, y);
      if (h > 0 && z >= h - 2 && (!best || h > best.h)) best = { h, item: it };
    }
    return best;
  }
  const outside = (g, p) => p[0] < 6 - (g.marge || 0) || p[0] > g.w - 6 + (g.marge || 0) || p[1] < 240 || p[1] > g.h + 40 || (p[0] > 12 && p[0] < g.w - 12 && g.roam.length && !g.roam.some(z => inside(p, z)) && !waterAt(p[0], p[1]));
  function segHit(a, b, poly) {
    let best = null;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const c = poly[j], d = poly[i], r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
      if (Math.abs(den) < 1e-9) continue;
      const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && (!best || t < best.t)) best = { t, n: [-s[1], s[0]] };
    }
    return best;
  }
  function bounce(g, b, ox, oy, z) {
    const a = [ox, oy], p = [b.x, b.y];
    let hit = null;
    g.walls.forEach((w, i) => { if (auDessus(g, i, p, z)) return; const h = segHit(a, p, w); if (h && (!hit || h.t < hit.t)) hit = h; });
    for (const z of g.roam) { const h = segHit(a, p, z); if (h && (!hit || h.t < hit.t)) hit = h; }
    let n = hit ? hit.n : [-(b.vx || 1), -(b.vy || 0)];
    const L2 = Math.hypot(n[0], n[1]) || 1; n = [n[0] / L2, n[1] / L2];
    const dot = b.vx * n[0] + b.vy * n[1];
    b.vx = (b.vx - 2 * dot * n[0]) * BOUNCE_WALL; b.vy = (b.vy - 2 * dot * n[1]) * BOUNCE_WALL;
    b.x = ox; b.y = oy; b.spin = (b.spin || 0) * -.6;
  }

  /* ---------------- État ---------------- */
  let ball = null;   // { x, y, z, vx, vy, vz, mode: 'rest' | 'held' | 'fly' | 'water' | 'carried' | 'gone', ... }
  let play = null;   // la partie de Cannelle : { phase: 'wait' | 'run' | 'carry' | 'watch', from, t0 }
  let hoopHint = false;
  let held = null;   // { id, samples: [[x, y, t]] }
  function home(r) {
    try { const q = window.CannelleAffaires?.jouet?.(r, ID) || (ID === 'balle' ? window.CannelleCoin?.balle(r) : null); if (q) return { x: q[0], y: q[1] }; } catch (_) {} // rangée près de son coffre, ou sur son coin
    const s = r.getScene(), base = s._freeBase || s, m = base.items.find(i => i.type === 'maison');
    if (!m) return { x: 1400, y: 540 };
    const d = C.doorPoint(base, m);
    for (const [dx, dy] of [[36, 18], [-36, 18], [0, 32], [46, 2], [-46, 2]]) { const p = [d[0] + dx, d[1] + dy]; if (L.freeClear(base, p, p)) return { x: p[0], y: p[1] }; }
    return { x: d[0], y: d[1] + 22 };
  }
  function freshBall(r) { const h = home(r); ball = { x: h.x, y: h.y, z: 0, vx: 0, vy: 0, vz: 0, mode: 'rest', alpha: 1, spin: 0 }; }
  const busy = () => !!(play || held);
  // Il ne court pas toujours après la balle : de temps en temps il n'a pas envie, et après avoir
  // beaucoup joué (ou s'il est fatigué) il se lasse pour un bon moment.
  let fetches = [], lasseJusqua = 0;
  try { fetches = JSON.parse(sessionStorage.getItem('cannelleBalleLasse' + (ID === 'balle' ? '' : '-' + ID)) || '[]').filter(Number.isFinite); } catch (_) {}
  const saveFetches = () => { try { sessionStorage.setItem('cannelleBalleLasse' + (ID === 'balle' ? '' : '-' + ID), JSON.stringify(fetches)); } catch (_) {} };
  // Son envie de jouer dépend de ce qu'il vit : l'heure, le sommeil, la faim, la pluie, sa couverture…
  function contexte(a) {
    const r = renderer(), h = a.worldHour ?? r?.hour ?? 12, w = r?.weather || {}, cv = window.CannelleCouverture?.etat?.() || {};
    const nuit = h >= 22 || h < 7, tard = h >= 23.5 || h < 5.5, dort = !!a.sleeping || a.routineBrain?.active?.key === 'sleep' || cv.reaction === 'dortCache';
    const say = (n, act) => { try { window.CannelleBulles?.reaction?.(n, 3400); } catch (_) {} if (act) a.activity = act; };
    const non = (ms, n, act) => { lasseJusqua = Date.now() + ms; say(n, act); return true; };
    if (dort) {
      // en pleine nuit, il dort : au mieux une oreille qui bouge. Dans la journée, une sieste se laisse parfois interrompre.
      const p = tard ? .03 : nuit ? .12 : (a.energy ?? 100) < 30 ? .25 : .5;
      if (Math.random() >= p) return non(tard ? rnd(60000, 150000) : rnd(15000, 40000), Math.random() < .5 ? 'reaction-un-oeil' : 'reaction-dodo', 'Continue de dormir');
      say('reaction-reveil-grognon');
    }
    if ((a.hunger ?? 0) > 82) return non(rnd(20000, 40000), 'pensee-gamelle', 'A trop faim pour jouer');
    if ((a.thirst ?? 0) > 85) return non(rnd(20000, 40000), 'pensee-eau', 'A trop soif pour jouer');
    if (((w.rain || 0) > .5 || w.storm) && Math.random() < .6) return non(rnd(15000, 30000), 'pensee-pas-envie', 'N’aime pas jouer sous la pluie');
    if (cv.sous && cv.cache && Math.random() < .45) return non(rnd(12000, 30000), 'reaction-un-oeil', 'Est trop bien sous sa couverture');
    if ((a.joy ?? 60) < 30 && Math.random() < .4) return non(rnd(12000, 25000), 'reaction-boude', 'Boude : il n’a pas le cœur à jouer');
    if (nuit && !dort && Math.random() < .35) return non(rnd(15000, 30000), 'pensee-pas-envie', 'Il est tard pour jouer');
    if (a.state === 'eat' || a.state === 'drink' || a.specialMeal) return non(4000, null, null);
    return false;
  }
  function lasse(a) {
    const t = Date.now();
    if (t < lasseJusqua) return true;
    if (a) { try { if (contexte(a)) return true; } catch (_) {} try { window.CannelleCouverture?.sortir?.(); } catch (_) {} }
    fetches = fetches.filter(x => t - x < 12 * 60000);
    const n = fetches.length, fatigue = (a?.energy ?? 100) < 35;
    const p = Math.min(.85, .07 + Math.max(0, n - 3) * .1 + (fatigue ? .25 : 0));
    if (Math.random() >= p) return false;
    const fort = n > 5 || fatigue;
    lasseJusqua = t + (fort ? rnd(70000, 160000) : rnd(20000, 40000));
    try { window.CannelleBulles?.reaction?.(fort ? 'pensee-balle-lasse' : 'pensee-pas-envie', 3800); } catch (_) {}
    if (a && !a.attention && !a.stage?.startsWith?.('travel')) a.activity = fort ? 'En a assez de ' + LE : 'N’a pas envie de jouer';
    return true;
  }
  function compteLancer() { fetches.push(Date.now()); saveFetches(); try{window.CannelleSouvenirs?.ajouter(ID === 'balle' ? 'premiere-balle' : ID === 'frisbee' ? 'premier-frisbee' : 'ballon-plage');}catch(_){} }
  function canPlay(a) { return a && !autreJeu() && !window.CannelleAffaires?.dans?.(ID) && !a.visit && !a.carry && !a.specialMeal && !a.attention?.session && !a.pavilionRest && !document.querySelector('.cg-gift'); }

  /* ---------------- Cannelle : trajets ---------------- */
  const lp = L.Life.prototype, choose = lp.choose;
  lp.choose = function (scene, cfg, a, ...rest) {
    if (a?.id === 'cannelle' && a.__ballTo && a.__ballOwner === ID) {
      const to = a.__ballTo; delete a.__ballTo;
      const base = scene._freeBase || scene, route = trim(L.freePath(base, [a.x, a.y], to, true), a);
      if (route && route.length) {
        const nodes = [{ id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: a.pose || 'idle', pause: 0 }, ...route.map(([x, y], i) => ({ id: a.id + '-balle-' + i, x, y, name: NOMJ, tag: 'walk', pose: 'idle', pause: 0 }))];
        a.node = nodes[0].id; a.freeNodes = nodes; scene.dog.nodes = nodes; a.freeGoal = nodes.at(-1); a.urgentFree = true;
        return { node: nodes.at(-1), route: nodes.slice(1).map(n => n.id), pose: 'idle', reason: play?.phase === 'carry' ? (play.follow ? 'Suit tes clics, ' + LE + ' dans la gueule' : (CFG.pousse ? 'S’amuse avec ' + LE : 'Te rapporte ' + LE)) : 'Court ' + (CFG.pousse ? 'après ' : 'chercher ') + LE };
      }
      if (play) play.noRoute = true;
    }
    if (a?.id === 'cannelle' && play && ['run', 'carry'].includes(play.phase)) { a.wait = .5; return null; }
    if (a?.id === 'cannelle' && held?.mood?.stopping && !held.mood.engaged) { a.wait = .3; return null; }
    return choose.call(this, scene, cfg, a, ...rest);
  };
  // Il lâche tout ce qu'il faisait (balade, petite routine) pour la balle.
  // Si son nœud actuel n'existe plus (téléporté, sortie de bâtiment…), la vie ne le ferait plus bouger : on lui en redonne un sous ses pattes.
  function anchor(a) {
    // En liberté, la vie cherche son nœud dans a.freeNodes.
    const list = a.freeNodes || [], cur = list.find(n => n.id === a.node);
    if (cur && Math.hypot(cur.x - a.x, cur.y - a.y) < 4) return;
    const h = { id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: 'idle', pause: 0 };
    a.freeNodes = [h, ...list.filter(n => n.id !== h.id)]; a.node = h.id;
  }
  // En pleine course, on change sa destination sans le freiner : nouveau trajet depuis là où il est,
  // il garde sa vitesse et son allure (plus d'arrêt net d'une image avant de repartir).
  // Un tout premier point collé à ses pattes le ferait pivoter d'un cran puis revenir : on le saute.
  function trim(route, a) { while (route && route.length > 1 && Math.hypot(route[0][0] - a.x, route[0][1] - a.y) < 14) route.shift(); return route; }
  function steer(a, p) {
    const r = renderer(), s = r?.getScene?.(); if (!s || a.stage !== 'travel' || a.attention) return false;
    const route = trim(L.freePath(s._freeBase || s, [a.x, a.y], p, true), a); if (!route || !route.length) return false;
    const nodes = [{ id: a.id + '-here', x: a.x, y: a.y, tag: 'walk', pose: 'idle', pause: 0 }, ...route.map(([x, y], i) => ({ id: a.id + '-balle-' + i, x, y, name: NOMJ, tag: 'walk', pose: 'idle', pause: 0 }))];
    delete a.__ballTo; endRoutine(a);
    a.node = nodes[0].id; a.freeNodes = nodes; a.freeGoal = nodes.at(-1); a.urgentFree = true;
    a.route = nodes.slice(1).map(n => n.id); a.goal = { node: nodes.at(-1), route: a.route, pose: 'idle', reason: play?.phase === 'carry' ? (play.follow ? 'Suit tes clics, ' + LE + ' dans la gueule' : (CFG.pousse ? 'S’amuse avec ' + LE : 'Te rapporte ' + LE)) : 'Court ' + (CFG.pousse ? 'après ' : 'chercher ') + LE };
    a.activity = a.goal.reason; return true;
  }
  // Il s'arrête en douceur quelques pas plus loin (il ralentit tout seul sur le dernier tronçon).
  function stopSoon(a) {
    const t = (a.freeNodes || []).find(n => n.id === a.route?.[0]); if (!t) return false;
    const dx = t.x - a.x, dy = t.y - a.y, len = Math.hypot(dx, dy) || 1, d = Math.min(len, 5 + (a.speed || 0) * .3);
    const n = { id: a.id + '-stop', x: a.x + dx / len * d, y: a.y + dy / len * d, tag: 'walk', pose: 'idle', pause: 0 };
    a.freeNodes = [...(a.freeNodes || []).filter(m => m.id !== n.id), n]; a.route = [n.id]; a.goal = { node: n, route: a.route, pose: 'idle', reason: 'Remarque ' + LE }; a.urgentFree = false;
    return true;
  }
  // Une petite routine (assis, couché, pipi…) se termine proprement : il garde sa posture
  // et la vie joue la transition pour se relever, au lieu de passer d'un coup à debout.
  function endRoutine(a) {
    const m = a.routineBrain?.active; if (!m) return;
    a.routineBrain.active = null; a.state = ['sit', 'lie', 'sleep', 'rollSide', 'offerBelly'].includes(m.key) ? (m.key === 'sit' ? 'sit' : 'lie') : 'idle'; a.pose = a.state; a.stage = 'rest'; a.elapsed = 0;
  }
  function goTo(a, p) { if (steer(a, p)) return; if (a.attention && !a.attention.session) a.attention.remaining = 0; endRoutine(a); delete a.restMotion; a.__ballTo = p; a.__ballOwner = ID; anchor(a); a.route = []; a.goal = null; a.stage = 'rest'; a.wait = 0; if (a.state === 'walk' || a.state === 'run' || a.state === 'sniffWalk') a.state = 'idle'; }
  const rowToward = (dx, dy) => { const sector = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8; return (sector + 6) % 8; };
  // Point libre le plus proche de la cible, que Cannelle peut atteindre.
  function reachable(r, a, target, rmin, rmax) {
    const s = r.getScene(), base = s._freeBase || s; let best = null;
    for (let rad = rmin; rad <= rmax; rad += 6) {
      for (let k = 0; k < 24; k++) {
        const ang = k / 24 * Math.PI * 2, p = [target.x + Math.cos(ang) * rad, target.y + Math.sin(ang) * rad * .8];
        if (!L.freeClear(base, p, p)) continue;
        const dd = Math.hypot(p[0] - a.x, p[1] - a.y) * .15 + rad;
        if (!best || dd < best.d) best = { p, d: dd };
      }
      if (best) break;
    }
    return best && L.freePath(base, [a.x, a.y], best.p, true) ? best.p : null;
  }
  function sitFacing(a, row, seconds, label) {
    const Care = window.CannelleCare; if (!Care?.attend) return;
    Care.attend(a, seconds);
    if (a.attention) { a.attention.idleState = label === 'pant' ? 'pantSit' : 'sit'; if (!window.CannelleCare?.sitDown?.(a, row) && !['sit', 'sitDown', 'pantSit', 'scratchSit', 'yawn', 'clickLookSit'].includes(a.state)) { a.attention.actionRemaining = .66; a.row = row; a.state = 'sitDown'; a.elapsed = 0; } a.speed = 0; a.activity = label === 'pant' ? (CFG.pousse ? 'S’amuse avec ' + LE : 'Te rapporte ' + LE) : 'Attend ' + SA + ' au bord de l’eau'; }
  }

  /* ---------------- Physique ---------------- */
  // Lancé sur Cannelle, il rebondit sur lui (et ça l'amuse).
  function chocChien(r, b) {
    const a = dog(r); if (!a || a.visit || performance.now() < (b.chocT || 0)) return;
    const sc = r.getScene(), k = C.depthScale(sc, a.y), size = (sc.dog?.size || 60) * k, dx = b.x - a.x, dy = (b.y - a.y) * 1.7, n = Math.hypot(dx, dy) || 1;
    if (n > size * .3 + D * k * .5 || b.z > size * .62) return;
    const nx = dx / n, ny = dy / n / 1.7, dot = b.vx * nx + b.vy * ny, vite = Math.hypot(b.vx, b.vy);
    if (dot >= 0 && b.vz >= 0) return; // il s'éloigne déjà
    if (dot < 0) { b.vx = (b.vx - 2 * dot * nx) * .7; b.vy = (b.vy - 2 * dot * ny) * .7; } else { b.vx += nx * 60; b.vy += ny * 60; }
    b.vz = Math.max(Math.abs(b.vz) * .6, 150 + vite * .15); b.chocT = performance.now() + 350; b.spin = -(b.spin || 0) * .5;
    a.joy = Math.min(100, (a.joy || 0) + 1);
    try { if (vite > 120 && !a.attention && a.stage !== 'travel') window.CannelleCare?.attend?.(a, 1.2); } catch (_) {}
  }
  function step(r, dt) {
    const b = ball; if (!b) return;
    const g = geometry(r);
    if (b.mode === 'fly') {
      const sub = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 4));
      for (let i = 0; i < sub; i++) {
        const h = dt / sub, ox = b.x, oy = b.y, oz = b.z;
        b.vz -= G * h;
        if (CFG.air) { const f = Math.exp(-CFG.air * h); b.vx *= f; b.vy *= f; if (b.vz < 0) b.vz *= Math.exp(-CFG.air * .8 * h); } // léger : l'air le freine
        if (CFG.portance && b.z > 0) b.vz += G * Math.min(.93, Math.hypot(b.vx, b.vy) / CFG.portance) * h;                     // il plane tant qu'il va vite
        if (CFG.rebondChien) chocChien(r, b);
        b.z += b.vz * h; b.x += b.vx * h; b.y += b.vy * h; b.spin += Math.hypot(b.vx, b.vy) * h * .08 * Math.sign(b.vx || 1);
        const zt = Math.max(b.z, oz); // venue d'au-dessus d'un toit, elle s'y pose (au lieu de taper le mur)
        if (blocked(g, [b.x, b.y], zt) || outside(g, [b.x, b.y])) bounce(g, b, ox, oy, zt);
        PAN()?.physique?.(r, b, h, D);
        const sur = toit(g, b.x, b.y, zt), fl = sur ? sur.h : 0;
        b.roof = sur ? sur.item : null;
        if (b.z <= fl) {
          b.z = fl;
          if (!fl && waterAt(b.x, b.y)) { b.mode = 'water'; b.vx *= .25; b.vy *= .25; b.vz = 0; b.splash = performance.now(); b.wt = 0; return; }
          if (b.vz < -70) { b.vz = -b.vz * BOUNCE_FLOOR; b.vx *= .8; b.vy *= .8; }
          else {
            b.vz = 0; const sp = Math.hypot(b.vx, b.vy), ns = Math.max(0, sp - FRICTION * h * (fl ? .5 : 1));
            if (sp > 0) { b.vx *= ns / sp; b.vy *= ns / sp; }
            // sur un toit en pente, elle roule vers le bas jusqu'à tomber du bord
            let pente = 0;
            if (fl) {
              const V = VOL(), it = sur.item, e = 3;
              const gx = (V.hauteur(g.base, it, b.x + e, b.y) - V.hauteur(g.base, it, b.x - e, b.y)) / (2 * e);
              const gy = (V.hauteur(g.base, it, b.x, b.y + e) - V.hauteur(g.base, it, b.x, b.y - e)) / (2 * e);
              pente = Math.hypot(gx, gy);
              if (pente < 2.5) { b.vx -= G * gx * .55 * h; b.vy -= G * gy * .55 * h; } // (une marche trop raide = un bord : on la laisse tomber)
            }
            if (ns < REST_SPEED && pente < .06) { b.mode = 'rest'; b.vx = b.vy = 0; b.restAt = performance.now(); return; }
          }
        }
      }
    } else if (b.mode === 'water') {
      // Elle flotte : la vitesse s'éteint, une petite dérive reste, sans jamais remonter sur la berge.
      b.wt += dt; const ox = b.x, oy = b.y;
      b.vx = b.vx * Math.pow(.25, dt) + (.5 - Math.random()) * 2 * dt + 4 * dt; b.vy = b.vy * Math.pow(.25, dt) + 3 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (!waterAt(b.x, b.y)) { b.x = ox; b.y = oy; b.vx *= -.3; b.vy *= -.3; }
      if (b.y > g.h - 26) { b.y = g.h - 26; b.vy = Math.min(0, b.vy); }
      if (b.fade) { b.alpha = Math.max(0, b.alpha - dt / 2.5); if (b.alpha <= 0) { freshBall(r); b.mode = 'gone'; } }
    }
  }

  /* ---------------- Cannelle joue ---------------- */
  const rnd = (a, b) => a + Math.random() * (b - a);
  // Taquinerie : reprendre la balle sans la lancer le lasse un peu (ça retombe en ~20 s par fois).
  let tease = 0, teaseAt = 0;
  function teaseLevel(now) { tease = Math.max(0, tease - (now - teaseAt) / 20000); teaseAt = now; return tease; }
  function think(r, now) {
    const a = dog(r), b = ball; if (!a || !b) return;
    const k = C.depthScale(r.getScene(), a.y);
    // Il marche dessus sans la chercher : il la pousse du museau.
    if (!play && !held && b.mode === 'rest' && a.stage === 'travel' && Math.hypot(a.x - b.x, a.y - b.y) < (9 + Math.max(0, D - 12) / 2) * k) {
      const dx = b.x - a.x, dy = b.y - a.y, n = Math.hypot(dx, dy) || 1, v = 40 + (a.speed || 30) * 1.3;
      b.vx = dx / n * v; b.vy = dy / n * v; b.vz = 30; b.mode = 'fly';
    }
    // Balle en main : il ne réagit pas comme un robot. Selon son envie du moment (et si on le taquine
    // en la reprenant sans la lancer), il la remarque après quelques secondes, ou pas du tout ; la pose
    // « on joue ? » ne vient que parfois, après un temps, et ne dure pas indéfiniment.
    if (held && b.mode === 'held') {
      const dist = Math.hypot(a.x - b.x, a.y - b.y), Care = window.CannelleCare, m = held.mood;
      if (dist >= NEAR || !canPlay(a) || !Care?.attend || a.attention?.session || Date.now() < lasseJusqua) { if (m && !m.engaged) m.reactAt = 0; return; }
      if (!m.engaged) {
        if (!m.reactAt) {
          const t = teaseLevel(now);
          m.interested = Math.random() < Math.max(.15, .85 - t * .22);
          m.reactAt = now + (m.interested ? rnd(350, 2200) + t * rnd(400, 1400) + (Math.random() < .25 ? rnd(1500, 3500) : 0) : rnd(5000, 11000));
        }
        if (now < m.reactAt) return;
        if (!m.interested) { m.interested = Math.random() < .45; m.reactAt = now + (m.interested ? rnd(300, 1200) : rnd(6000, 12000)); return; }
        // En marche, il ne se fige pas : il ralentit, s'arrête quelques pas plus loin, puis se tourne vers la balle.
        if (a.stage === 'travel') { if (!m.stopping) { m.stopping = true; if (!stopSoon(a)) m.stopping = false; } return; }
        // Il ne coupe pas un pipi, un bâillement ou une transition : il regardera juste après.
        if (a.stage !== 'rest' || a.routineBrain?.active || a.gesture || a.bridge) { m.reactAt = now + rnd(200, 600); return; }
        m.engaged = true;
        Care.attend(a, 1.5); a.route = []; a.goal = null; a.speed = 0;
      }
      if (!a.attention) { held.mood = { engaged: false, reactAt: now + rnd(2500, 6000), interested: Math.random() < .5 }; return; }
      a.attention.remaining = Math.max(a.attention.remaining, 1.2);
      const look = () => { a.attention.idleState = 'idle'; if (a.state === 'play') { a.state = 'idle'; a.elapsed = 0; } const row = rowToward(b.x - a.x, b.y - a.y); if (row !== a.row && now - (m.turnAt || 0) > 450) { a.row = row; m.turnAt = now; } a.activity = 'Regarde ' + LE; };
      if (dist < 75) {
        // Juste devant lui : la pose arrive (ou pas) après un petit temps, tient quelques secondes, puis il se contente de regarder.
        if (!m.poseAt) { m.wantsPose = Math.random() < (.75 - teaseLevel(now) * .15); m.poseAt = now + rnd(500, 2600); m.poseEnd = 0; }
        if (m.wantsPose && now >= m.poseAt && (!m.poseEnd || now < m.poseEnd)) {
          if (!m.poseEnd) m.poseEnd = now + rnd(2500, 7000);
          if (a.attention.idleState !== 'play') { a.attention.idleState = 'play'; a.state = 'play'; a.elapsed = 0; a.row = 0; a.attention.actionRemaining = 0; a.activity = 'Veut jouer avec toi'; }
        } else {
          if (m.poseEnd && now >= m.poseEnd) { m.poseAt = now + rnd(3000, 8000); m.poseEnd = 0; m.wantsPose = Math.random() < .5; }
          look();
        }
      } else { if (m.poseAt && !m.poseEnd) m.poseAt = 0; look(); }
      return;
    }
    if (!play) {
      if (b.mode === 'rest' && b.thrown && now - b.restAt > 350 && canPlay(a) && Math.hypot(a.x - b.x, a.y - b.y) < NEAR * 1.6) { b.thrown = false; if (!lasse(a)) { compteLancer(); play = { phase: 'run', t0: now, from: b.from, need: true }; } }
      else if (b.mode === 'water' && b.thrown && now - b.splash > 600 && canPlay(a) && Math.hypot(a.x - b.x, a.y - b.y) < NEAR * 1.6) { b.thrown = false; if (!lasse(a)) { compteLancer(); play = { phase: 'shore', t0: now }; } }
      else return;
    }
    if (a.visit || a.carry || a.specialMeal || now - play.t0 > 70000 || play.noRoute) { if (play.phase === 'carry') { ball = { ...b, x: a.x, y: a.y + 6 * k, z: 0, mode: 'rest' }; } a.urgentFree = false; play = null; return; }
    // Tant qu'un trajet vers la balle attend, aucune petite routine (s'asseoir, se lécher…) ne le retient.
    if (a.__ballTo) { if (a.routineBrain?.active) { endRoutine(a); } if (a.stage === 'rest') a.wait = 0; }
    if (play.phase === 'wait') { if (now < play.until) return; play.phase = 'run'; play.need = true; }
    if (play.phase === 'run') {
      if (b.mode === 'water') { play.phase = 'shore'; play.target = null; return; }
      if (b.mode === 'fly') {
        // Il court déjà vers la balle pendant qu'elle vole et rebondit (il ne sait pas où elle va s'arrêter).
        if (!play.lastAim || now - play.lastAim > 450) {
          play.lastAim = now;
          // Il vise un peu devant la balle ; s'il court déjà, on ne casse pas sa course : la nouvelle cible sert à l'arrivée.
          const ax = b.x + b.vx * .35, ay = b.y + b.vy * .35, p = reachable(r, a, { x: ax, y: ay }, 0, 40) || reachable(r, a, { x: b.x, y: b.y }, 0, 40);
          if (p) { const g = a.freeGoal; if (play.need || a.stage !== 'travel' || !g || Math.hypot(g.x - p[0], g.y - p[1]) > 45) goTo(a, p); play.need = false; }
        }
        return;
      }
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      // Arrivé au plus près sans pouvoir l'atteindre (balle contre un pont, une berge…) : il tend le cou et l'attrape quand même,
      // ou il abandonne. Avant, il restait planté là jusqu'à 70 s en relançant le même trajet.
      const arrived = !a.__ballTo && a.stage !== 'travel' && (!a.route || !a.route.length);
      if (arrived && d >= PRISE * k && !play.need) { play.tries = (play.tries || 0) + 1; if (play.tries >= 3) { if (d < 48 * k) { b.x = a.x; b.y = a.y + 4 * k; } else { play.noRoute = true; return; } } }
      if (CFG.pousse && d < PRISE * k) {
        // Trop gros pour sa gueule : il le pousse du museau, court après, recommence… puis s'assoit, content.
        // Il le renvoie plutôt vers toi (là d'où tu l'as lancé), et jamais vers l'eau ni dans un mur.
        const vers = play.from && Math.hypot(play.from.x - b.x, play.from.y - b.y) > 70 ? [play.from.x - b.x, play.from.y - b.y] : [b.x - a.x, b.y - a.y];
        const base = Math.atan2(vers[1], vers[0]) + rnd(-.35, .35), geoP = geometry(r), v = rnd(170, 250);
        let ang = base;
        for (const d of [0, .7, -.7, 1.4, -1.4, 2.3, -2.3, Math.PI]) { const t = base + d, okP = [45, 100].every(L0 => { const q = [b.x + Math.cos(t) * L0, b.y + Math.sin(t) * L0 * .8]; return !waterAt(q[0], q[1]) && !blocked(geoP, q) && !outside(geoP, q); }); if (okP) { ang = t; break; } }
        const dx = Math.cos(ang), dy = Math.sin(ang) * .8, n = 1;
        Object.assign(b, { vx: dx / n * v, vy: dy / n * v, vz: rnd(120, 190), z: Math.max(b.z || 0, 1), mode: 'fly', chocT: now + 500 });
        play.pushes = (play.pushes || 0) + 1; play.max = play.max || 2 + Math.floor(Math.random() * 3); play.t0 = now; play.need = true; play.lastAim = 0; play.tries = 0;
        if (play.pushes >= play.max) { a.urgentFree = false; delete a.__ballTo; a.joy = Math.min(100, (a.joy || 0) + 6); a.energy = Math.max(0, (a.energy || 0) - 3); try { r.life.careStore?.put(a); } catch (_) {} play = null; if (a.stage === 'travel') stopSoon(a); setTimeout(() => { const R = renderer(), A = R && dog(R); if (A && !play && A.stage !== 'travel' && !A.attention) sitFacing(A, rowToward(ball.x - A.x, ball.y - A.y), 3.5, 'pant'); }, 900); }
        return;
      }
      if (d < PRISE * k || (play.tries >= 3 && Math.hypot(a.x - b.x, a.y - b.y) < PRISE * k)) { b.mode = 'carried'; play.phase = 'carry'; play.t0 = now; const to = play.from || home(r); goTo(a, reachable(r, a, to, 0, 60) || [to.x, to.y]); return; }
      if (play.need || (!a.__ballTo && a.stage !== 'travel' && (!a.route || !a.route.length))) {
        play.need = false;
        const horsCarte = b.x < 12 || b.x > r.getScene().width - 12, p = reachable(r, a, { x: b.x - Math.sign(b.x - a.x || 1) * 7 * k, y: b.y }, 0, horsCarte ? 130 : 30); // (tombé dans le paysage du bord : il court jusqu'au bord de la carte)
        if (p) goTo(a, p); else play.noRoute = true;
      }
    } else if (play.phase === 'carry') {
      // Il suit tes clics, la balle dans la gueule (clic-sol.js) ; sans nouveau clic, il revient te la donner.
      if (play.follow && now > play.followUntil) { play.follow = null; play.t0 = now; }
      if (play.follow) {
        if (play.followNew) { play.followNew = false; const p = reachable(r, a, play.follow, 0, 60); if (p) goTo(a, p); else play.follow = null; }
        return;
      }
      const to = play.from || home(r);
      if (a.stage === 'travel' && a.freeGoal?.name !== NOMJ && !a.__ballTo) { const p = reachable(r, a, to, 0, 60); if (p) goTo(a, p); }
      if (!a.__ballTo && a.stage !== 'travel' && (!a.route || !a.route.length)) {
        if (Math.hypot(a.x - to.x, a.y - to.y) < 30) {
          if (a.bridge) return; // il finit de freiner avant de s'asseoir
          // Il pose la balle devant lui, s'assoit face à toi et halète.
          ball = { x: a.x, y: a.y + 9 * k, z: 0, vx: 0, vy: 0, vz: 0, mode: 'rest', alpha: 1, spin: 0 };
          a.urgentFree = false; sitFacing(a, 0, 4.5, 'pant');
          a.joy = Math.min(100, (a.joy || 0) + 6); a.energy = Math.max(0, (a.energy || 0) - 3);
          try { r.life.careStore?.put(a); } catch (_) {}
          play = null;
        } else { const p = reachable(r, a, to, 0, 60); if (p) goTo(a, p); else play.noRoute = true; }
      }
    } else if (play.phase === 'shore') {
      if (!play.target) { play.target = reachable(r, a, b, 10, 170); if (!play.target) { play.noRoute = true; return; } goTo(a, play.target); return; }
      if (a.stage === 'travel' && a.freeGoal?.name !== NOMJ && !a.__ballTo) goTo(a, play.target);
      if (!a.__ballTo && a.stage !== 'travel' && (!a.route || !a.route.length)) {
        if (Math.hypot(a.x - play.target[0], a.y - play.target[1]) < 16) { a.urgentFree = false; sitFacing(a, rowToward(b.x - a.x, b.y - a.y), 22, 'wait'); play.phase = 'watch'; play.t0 = now; }
        else goTo(a, play.target);
      }
    } else if (play.phase === 'watch') {
      if (now - play.t0 > 22000 || !a.attention) { play = null; b.fadeAt = now + 8000; }
    }
    if (b.mode === 'water' && b.fadeAt && now > b.fadeAt) b.fade = true;
  }

  /* ---------------- Dessin (trié avec Cannelle et les bâtiments) ---------------- */
  function drawBallAt(r, x, y, z, k, alpha, spin, water) {
    const g = r.ctx, im = r.asset(IMG), d = D * k, hh = im?.naturalWidth ? d * im.naturalHeight / im.naturalWidth : d, n = C.weights(r.hour).night || 0;
    const rot = CFG.plat ? (z > 1 ? Math.sin(performance.now() / 70) * .09 : 0) : spin; // un disque ne roule pas : il tangue un peu en vol
    g.save(); g.globalAlpha *= alpha;
    // ombre au sol, plus petite et plus claire quand il est haut
    if (!water) { g.save(); g.globalAlpha *= Math.max(.06, .3 - z / 260); g.fillStyle = '#16210f'; g.beginPath(); g.ellipse(x, y, d * (.55 - Math.min(.25, z / 400)), d * .18, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    if (n > .01) g.filter = `brightness(${(1 - .5 * n).toFixed(2)})`;
    const cy = y - hh / 2 - z;
    if (water) {
      const bob = Math.sin(performance.now() / 420) * d * .07;
      g.save(); g.beginPath(); g.rect(x - d, cy - d + bob, d * 2, d + hh * (CFG.plat ? .8 : .15)); g.clip();
      if (im) { g.translate(x, cy + hh * .18 + bob); g.rotate(rot); g.drawImage(im, -d / 2, -hh / 2, d, hh); }
      g.restore();
      g.filter = 'none';
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(.6, d * .06);
      const t = (performance.now() / 1400) % 1; g.globalAlpha *= (1 - t) * .8;
      g.beginPath(); g.ellipse(x, cy + hh * .65 + bob, d * (.55 + t * .5), d * (.16 + t * .14), 0, 0, Math.PI * 2); g.stroke();
    } else if (im) { g.translate(x, cy); g.rotate(rot); g.drawImage(im, -d / 2, -hh / 2, d, hh); }
    g.restore();
  }
  function splash(r, b, k) {
    const t = (performance.now() - b.splash) / 700; if (t > 1) return;
    const g = r.ctx, d = D * k; g.save(); g.strokeStyle = `rgba(255,255,255,${(1 - t) * .85})`; g.lineWidth = 1.2;
    for (const m of [1, .55]) { g.beginPath(); g.ellipse(b.x, b.y, (d * .6 + t * d * 2.4) * m, (d * .2 + t * d * .8) * m, 0, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = `rgba(230,245,255,${(1 - t) * .9})`;
    for (let i = 0; i < 7; i++) { const ang = i / 7 * Math.PI * 2, rr = d * (.4 + t * 1.6); g.beginPath(); g.arc(b.x + Math.cos(ang) * rr, b.y - Math.sin(t * Math.PI) * d * 1.6 + Math.sin(ang) * rr * .3, d * .07, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  // Où est réellement dessinée la gueule de Cannelle (pose, direction, miroir compris) : on le relève
  // au moment où son image est peinte, pour y poser le bout de balle.
  let tracking = false, mouth = null;
  const drawDog = R0.prototype.drawDog;
  R0.prototype.drawDog = function (scene, actor, ...rest) {
    const on = isMap(this) && (actor || this.dog)?.id === 'cannelle' && ball?.mode === 'carried';
    if (on) { tracking = true; mouth = null; }
    try { return drawDog.call(this, scene, actor, ...rest); } finally { if (on) tracking = false; }
  };
  const drawPose = C.drawPose;
  C.drawPose = function (g, im, cfg, sample, x, y, size, ...rest) {
    const out = drawPose.call(this, g, im, cfg, sample, x, y, size, ...rest);
    if (tracking && out) {
      const file = decodeURIComponent((im?.src || '').split('/').pop().split('?')[0]).replace(/\.png$/, '.webp'), m = MOUTHS[file]?.[rest[0] ?? sample?.row ?? 0]?.[sample?.frame || 0];
      if (m) { const lx = out.x + m[0] * out.w, ly = out.y + m[1] * out.h + out.h * .02, T = g.getTransform(); mouth = { x: T.a * lx + T.c * ly + T.e, y: T.b * lx + T.d * ly + T.f, s: Math.hypot(T.a, T.b) * out.w, alpha: g.globalAlpha, filter: g.filter }; }
      else mouth = null;
    }
    return out;
  };
  function mouthBit(r) {
    if (!mouth) return;
    if (CFG.bouche === 'image') { // on voit le jouet lui-même dans sa gueule
      const g = r.ctx, im = r.asset(IMG); if (!im) return; const w = mouth.s * .3, h = w * im.naturalHeight / im.naturalWidth;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = mouth.alpha; if (mouth.filter && mouth.filter !== 'none') g.filter = mouth.filter; g.drawImage(im, mouth.x - w / 2, mouth.y - h * .45, w, h); g.restore(); return;
    }
    const g = r.ctx, rx = mouth.s * .05, ry = mouth.s * .038;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = mouth.alpha; if (mouth.filter && mouth.filter !== 'none') g.filter = mouth.filter;
    const gr = g.createRadialGradient(mouth.x - rx * .3, mouth.y - ry * .4, 0, mouth.x, mouth.y, rx * 1.2); gr.addColorStop(0, '#ff5a4a'); gr.addColorStop(.6, '#d91e1e'); gr.addColorStop(1, '#8c0d10');
    g.fillStyle = gr; g.strokeStyle = 'rgba(60,8,8,.85)'; g.lineWidth = Math.max(.6, mouth.s * .008);
    g.beginPath(); g.ellipse(mouth.x, mouth.y, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
  }
  function extra(scene) {
    const r = this, out = []; if (!isMap(r) || !ball || window.CannelleAffaires?.dans?.(ID)) return out;
    const b = ball, a = dog(r);
    if (b.mode === 'carried') { if (a && !a.visit) out.push({ y: a.y + .02, order: 2, draw: () => mouthBit(r) }); return out; }
    if (b.mode === 'gone') return out;
    const k = C.depthScale(scene, b.y);
    const surToit = b.mode === 'fly' && b.roof ? b.roof : null; // sur (ou au-dessus d') un toit : dessinée par-dessus le bâtiment
    out.push({ y: surToit ? Math.max(b.y, surToit.y + .02) : b.y + (b.mode === 'held' ? 4 : 0), order: 2, draw: () => { if (b.mode === 'water') splash(r, b, k); drawBallAt(r, b.x, b.y, b.z, k, b.alpha ?? 1, b.spin || 0, b.mode === 'water'); PAN()?.devant?.(r, b, D); } });
    return out;
  }

  /* ---------------- Main : attraper, lancer ---------------- */
  let hintEl = null, hintTimer = null;
  const css = document.createElement('style');
  css.textContent = `.bl-hint{position:absolute;left:50%;top:18px;transform:translateX(-50%);z-index:30;display:flex;align-items:center;gap:10px;padding:10px 16px;border-radius:999px;background:rgba(30,22,14,.86);color:#fff7e6;font:700 14px Nunito,system-ui;box-shadow:0 10px 26px rgba(0,0,0,.3);pointer-events:none}.bl-hint img{width:22px;height:22px;object-fit:contain}`;
  document.head.append(css);
  function hint(r, text, ms) {
    const host = r.canvas.parentElement; if (!host) return;
    if (!hintEl || !hintEl.isConnected) { hintEl = document.createElement('div'); hintEl.className = 'bl-hint'; host.append(hintEl); }
    hintEl.innerHTML = `<img src="${IMG}" alt="">${text}`; clearTimeout(hintTimer); hintTimer = setTimeout(() => { hintEl?.remove(); hintEl = null; }, ms || 2600);
  }
  function hitBall(r, p) {
    if (!ball || ['held', 'gone'].includes(ball.mode) || window.CannelleAffaires?.dans?.(ID)) return false;
    const tol = Math.max(16 / r.camera.zoom, 0);
    if (ball.mode === 'carried') {
      const a = dog(r); if (!a || a.visit) return false;
      const k = C.depthScale(r.getScene(), a.y), size = (r.getScene().dog?.size || 60) * k;
      return Math.hypot(p[0] - a.x, p[1] - (a.y - size * .4)) < Math.max(size * .45, tol);
    }
    const k = C.depthScale(r.getScene(), ball.y), d = D * k;
    return Math.hypot(p[0] - ball.x, p[1] - (ball.y - d * (CFG.plat ? .25 : .5) - (ball.z || 0))) < Math.max(d * (D > 20 ? .62 : 1.1), tol);
  }
  // On reprend la balle : Cannelle arrête sa course et se remet à te regarder.
  function stopPlay(r) {
    const a = dog(r);
    if (a && play) { a.urgentFree = false; delete a.__ballTo; if (a.attention && !a.attention.session) a.attention.remaining = 0; if (a.stage === 'travel') { a.route = []; a.goal = null; a.stage = 'rest'; a.state = 'idle'; a.speed = 0; a.wait = 1; } }
    play = null;
  }
  let bound = null, firstGrab = true;
  function bind() {
    const r = renderer(); if (!r || !isMap(r) || bound === r.canvas) return;
    bound = r.canvas; const cv = r.canvas;
    if (!r.extraObjects) r.extraObjects = extra; else { const prev = r.extraObjects; r.extraObjects = function (s) { return [...(prev.call(this, s) || []), ...extra.call(this, s)]; }; }
    if (!ball) freshBall(r);
    cv.addEventListener('pointerdown', e => {
      const R = renderer(); if (!R || window.cannelleTutorialRunning || e.button !== 0) return;
      const p = R.point(e); if (!hitBall(R, p)) return;
      e.stopImmediatePropagation(); e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      stopPlay(R);
      held = { id: e.pointerId, samples: [[p[0], p[1], performance.now()]], mood: { engaged: false, reactAt: 0 } };
      Object.assign(ball, { mode: 'held', x: p[0], y: p[1] + 2, z: 22, vx: 0, vy: 0, vz: 0, alpha: 1, fade: false, fadeAt: 0, thrown: false });
      cv.style.cursor = 'grabbing';
      if (firstGrab) { firstGrab = false; hint(R, 'Fais un geste et relâche pour lancer ' + LE); }
      else if (!hoopHint) { const h = PAN()?.hoops?.() || []; if (h.some(q => Math.hypot(q.cx - ball.x, q.cy - ball.y) < 650)) { hoopHint = true; hint(R, 'Panier : un geste vif vers le cercle, et lâche en bougeant'); } }
    }, true);
    cv.addEventListener('pointermove', e => {
      const R = renderer(); if (!R) return;
      if (held && held.id === e.pointerId) {
        e.stopImmediatePropagation();
        const p = R.point(e), t = performance.now(); ball.x = p[0]; ball.y = p[1] + 2;
        // tous les points du geste (la souris en donne souvent plusieurs par image) pour mesurer sa vraie vitesse
        let co = []; try { co = e.getCoalescedEvents?.() || []; } catch (_) {}
        if (co.length > 1) { const off = t - e.timeStamp; for (const c of co) { const q = R.point(c); held.samples.push([q[0], q[1], Math.min(t, c.timeStamp + off)]); } }
        else held.samples.push([p[0], p[1], t]);
        while (held.samples.length > 2 && t - held.samples[0][2] > 400) held.samples.shift();
        return;
      }
      if (hitBall(R, R.point(e))) { cv.dataset.blHover = '1'; cv.style.cursor = 'grab'; } else if (cv.dataset.blHover) { delete cv.dataset.blHover; cv.style.cursor = ''; }
    }, true);
    const release = e => {
      if (!held || held.id !== e.pointerId) return;
      e.stopImmediatePropagation(); e.cannelleCarryHandled = true;
      const R = renderer(), t = performance.now(), lastS = held.samples.at(-1), S = t - lastS[2] > 320 ? [] : held.samples.filter(s => t - s[2] < 340);
      // (pointeur immobile depuis un moment avant de lâcher : la balle tombe simplement ; une petite hésitation ne compte pas)
      const mood = held.mood; held = null; cv.style.cursor = '';
      { const a0 = R && dog(R); if (a0 && ['Remarque ' + LE, 'Regarde ' + LE, 'Veut jouer avec toi'].includes(a0.activity)) a0.activity = 'Observe les alentours'; }
      let vx = 0, vy = 0;
      // La vitesse retenue est le moment le plus vif du geste (sur ~40 ms), pas la moyenne : un geste qui
      // ralentit un peu juste avant de lâcher part quand même, dans la direction de ce mouvement vif.
      if (S.length >= 2) {
        let best = 0;
        for (let i = S.length - 1; i > 0; i--) {
          let j = i - 1; while (j > 0 && S[i][2] - S[j][2] < 40) j--;
          const dt = Math.max(.016, (S[i][2] - S[j][2]) / 1000), ux = (S[i][0] - S[j][0]) / dt, uy = (S[i][1] - S[j][1]) / dt, v = Math.hypot(ux, uy);
          if (v > best) { best = v; vx = ux; vy = uy; }
        }
        // geste lent puis arrêt net : on garde la moyenne (elle est plus douce)
        if (best < 60) { const a = S[0], b = S.at(-1), dt = Math.max(.016, (b[2] - a[2]) / 1000); vx = (b[0] - a[0]) / dt; vy = (b[1] - a[1]) / dt; }
      }
      // La force vient du geste : plus il est ample et rapide, plus la balle part loin et haut.
      let sp = Math.hypot(vx, vy); const MAX = 1150; if (sp > MAX) { vx *= MAX / sp; vy *= MAX / sp; sp = MAX; }
      const from = { x: ball.x, y: ball.y };
      Object.assign(ball, { mode: 'fly', vx: vx * (CFG.elan || .9), vy: vy * (CFG.elan || .9), vz: sp > 60 ? VZ(sp) : 0, thrown: sp > 60, from, alpha: 1 });
      // Lancer vers un panier de basket : tir en cloche (voir panier-basket.js)
      { const lob = R && PAN()?.viser?.(R, ball, vx, vy, sp, D); if (lob) Object.assign(ball, lob, { rimHit: 0, boardHit: 0 }); }
      { const a = R && dog(R), now = performance.now();
        if (a && sp > 60 && canPlay(a) && Math.hypot(a.x - from.x, a.y - from.y) < NEAR) {
          // Il la guettait : il part tout de suite. Il ne la regardait pas : il met un court instant à comprendre.
          ball.thrown = false; if (a.attention && !a.attention.session) a.attention.remaining = 0;
          if (!lasse(a)) { compteLancer(); play = { phase: mood?.engaged ? 'run' : 'wait', until: now + rnd(250, 750), t0: now, from, need: true, chase: true }; }
        } else if (sp <= 60 && mood?.engaged) {
          // Reprise sans lancer : il se lasse un peu, et décroche après un instant variable.
          teaseLevel(now); tease += 1;
          if (a?.attention && !a.attention.session) a.attention.remaining = rnd(.2, 1.6);
        }
      }
      if (R && blocked(geometry(R), [ball.x, ball.y])) { const h = home(R); Object.assign(ball, h); }
    };
    cv.addEventListener('pointerup', release, true);
    cv.addEventListener('pointercancel', release, true);
    cv.addEventListener('lostpointercapture', e => { if (held && held.id === e.pointerId) release(e); }, true);
  }
  setInterval(bind, 800);

  let last = performance.now();
  function tick(t) {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    const r = renderer();
    if (r && isMap(r) && ball && !reduced()) { try { step(r, dt); think(r, t); } catch (_) {} }
    // Dès le lancer, ses transitions (se relever, se tourner) passent en accéléré : il démarre tout de suite.
    if (r && play?.phase === 'run') { const a = dog(r); if (a?.bridge) a.bridge.time += dt * 3.5; if (a?.stage === 'travel' && a.urgentFree) { a.turnSlow = 0; if ((a.speed || 0) < 55) a.speed = (a.speed || 0) + 90 * dt; } }
    else if (r && isMap(r) && ball && reduced()) { try { if (ball.mode === 'fly') { ball.z = 0; ball.mode = 'rest'; ball.restAt = t; } think(r, t); } catch (_) {} }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  return {
    id: ID, joue: () => !!play,
    // pour les photos souvenirs : où était le jouet à cet instant, et le remettre là le temps d'un cliché
    _photo: {
      saisir: () => ball ? { x: +ball.x.toFixed(1), y: +ball.y.toFixed(1), z: +(ball.z || 0).toFixed(1), mode: ball.mode === 'held' ? 'fly' : ball.mode, alpha: ball.alpha ?? 1, spin: +(ball.spin || 0).toFixed(2) } : null,
      poser(e) { if (!ball) return null; const av = { ...ball }; if (e) Object.assign(ball, { roof: null }, e); else ball.mode = 'gone'; return () => { for (const k of Object.keys(ball)) if (!(k in av)) delete ball[k]; Object.assign(ball, av); }; }
    },
    busy,
    // pour le coffre : où est la balle, est-elle dans la main ; et la ranger (elle s'arrête net)
    ouEst: () => ball && { x: ball.x, y: ball.y, z: ball.z || 0, mode: ball.mode, tenue: !!held },
    arreter() { const r = renderer(); if (r) { stopPlay(r); held = null; freshBall(r); } },
    ramener() { const r = renderer(); if (r) { stopPlay(r); held = null; freshBall(r); } },
    _place(x, y) { const r = renderer(); if (r) { stopPlay(r); held = null; freshBall(r); ball.x = x; ball.y = y; } },
    // Pour les tests : lance la balle depuis sa position avec une vitesse donnée (unités carte / s).
    lancer(vx, vy, opts) { if (!ball || play) return false; const from = { x: ball.x, y: ball.y }; if (opts?.z != null) ball.z = opts.z; const sp = Math.hypot(vx, vy); Object.assign(ball, { mode: 'fly', vx: vx * (opts?.geste ? .9 : 1), vy: vy * (opts?.geste ? .9 : 1), vz: VZ(sp), thrown: true, from, alpha: 1 });
      // opts.geste : se comporte exactement comme un lancer à la souris (tir en cloche vers un panier compris)
      if (opts?.vz != null) ball.vz = opts.vz;
      if (opts?.geste) { const r = renderer(); const lob = r && PAN()?.viser?.(r, ball, vx, vy, sp, D); if (lob) Object.assign(ball, lob, { rimHit: 0, boardHit: 0 }); }
      return true; },
    _murs(x, y) { const r = renderer(); const g = geometry(r); return g.walls.map((w, i) => inside([x, y], w) ? (g.wallItems[i] ? g.wallItems[i].type + ':' + Math.round(VOL()?.hauteur(g.base, g.wallItems[i], x, y) || -1) : 'zone') : null).filter(Boolean); },
    _geo() { const r = renderer(); const g = geometry(r); return { walls: g.walls.length, test: [400,420,440,460,480,500].map(y => [y, blocked(g, [1440, y]), outside(g, [1440, y])]) }; },
    // Cannelle a la balle dans la gueule : il va là où on a cliqué (renvoie false sinon).
    suivre(p) { const r = renderer(), a = dog(r); if (!r || !a || play?.phase !== 'carry' || ball?.mode !== 'carried') return false; const now = performance.now(); play.follow = { x: p[0], y: p[1] }; play.followNew = true; play.followUntil = now + 7000; play.t0 = now; return true; },
    aLaBalle() { return play?.phase === 'carry' && ball?.mode === 'carried'; },
    eau: (x, y) => waterAt(x, y),
    _carry() { const r = renderer(); if (ball) ball.mode = 'carried'; play = { phase: 'carry', t0: performance.now() + 1e9, from: home(r) }; },
    get etat() { return { ball: ball && { x: Math.round(ball.x), y: Math.round(ball.y), z: Math.round(ball.z), mode: ball.mode, thrown: !!ball.thrown, toit: ball.roof?.type || null }, play: play && play.phase }; }
  };
  }
  const IMGS = 'images/objets/';
  JOUETS.balle = creer({ id: 'balle', img: IMGS + 'balle.webp', D: 12, nom: 'La balle', le: 'la balle', sa: 'sa balle', panier: true });
  // le frisbee : il plane tant qu'il va vite, se pose presque sans rebondir ; Cannelle le rapporte dans la gueule
  JOUETS.frisbee = creer({ id: 'frisbee', img: IMGS + 'frisbee.webp', D: 17, nom: 'Le frisbee', le: 'le frisbee', sa: 'son frisbee', plat: true, bouche: 'image',
    portance: 400, air: .32, rebondSol: .14, rebondMur: .3, frott: 340, elan: 1, vz: sp => Math.min(210, 45 + sp * .15) });
  // le ballon de plage : gros et léger, l'air le freine, il rebondit haut ; Cannelle le pousse du museau, et il rebondit sur lui
  JOUETS.ballon = creer({ id: 'ballon', img: IMGS + 'ballon-plage.webp', D: 26, nom: 'Le ballon', le: 'le ballon', sa: 'son ballon', pousse: true, rebondChien: true,
    G: 560, air: 1.35, rebondSol: .68, rebondMur: .8, frott: 75, elan: .78, vz: sp => Math.min(400, 120 + sp * .36) });
  window.CannelleJouets = JOUETS;
  // l'ancien nom reste pour le reste du site ; « occupé » et « dans la gueule » valent pour n'importe quel jouet
  const tous = () => Object.values(JOUETS);
  window.CannelleBalle = Object.defineProperties(Object.defineProperties({}, Object.getOwnPropertyDescriptors(JOUETS.balle)), Object.getOwnPropertyDescriptors({
    busy: () => tous().some(j => j.busy()),
    aLaBalle: () => tous().some(j => j.aLaBalle()),
    suivre: p => tous().some(j => j.suivre(p))
  }));
})();
