/* Cannelle World — identité, avatars partagés et apparence locale. */
(() => {
 'use strict';
 const KEY='cannelleIdentityV1', PREF='cannelleBannerV1';
 const names=['Chihuahua','Chat','Renard','Hibou','Axolotl','Ours','Lapin','Raton laveur','Grenouille','Tigre','Chien blanc','Pingouin','Panda roux','Capybara','Dragon','Hérisson'];
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}};
 const validPhoto=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)&&s.length<500000;
 const norm=v=>v?.kind==='photo'&&validPhoto(v.src)?{kind:'photo',src:v.src}:{kind:'preset',index:Number.isInteger(v?.index)&&v.index>=0&&v.index<16?v.index:0};
 let avatar=norm(read(KEY,{})), prefs=read(PREF,{});
 const color=c=>/^#[0-9a-f]{6}$/i.test(c||'');
 const safePrefs=()=>({color:color(prefs.color)?prefs.color:'#191d21',greeting:prefs.greeting!==false});
 const account=()=>read('cannelleAccount',{});
 function paint(el,value=avatar){
  el.classList.add('cw-avatar');el.style.backgroundImage=value.kind==='photo'?`url("${value.src}")`:'url("images/identity/avatars.webp")';
  el.style.backgroundSize=value.kind==='photo'?'cover':'400% 400%';el.style.backgroundPosition=value.kind==='photo'?'center':`${value.index%4*100/3}% ${Math.floor(value.index/4)*100/3}%`;
 }
 function syncAvatars(){document.querySelectorAll('[data-player-avatar]').forEach(el=>paint(el));}
 function saveAvatar(value){try{localStorage.setItem(KEY,JSON.stringify(value));}catch{throw Error('Impossible de sauvegarder : le stockage du navigateur est plein.');}avatar=value;syncAvatars();window.dispatchEvent(new Event('cannelle:avatar-changed'));}
 function applyTheme(){
  const p=safePrefs(),rgb=p.color.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4),lum=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
  document.documentElement.style.setProperty('--cw-bar',p.color);document.documentElement.style.setProperty('--cw-ink',lum>.179?'#18212b':'#fff7ea');
 }
 function savePrefs(){try{localStorage.setItem(PREF,JSON.stringify(safePrefs()));}catch{throw Error('La préférence ne peut pas être enregistrée sur cet appareil.');}applyTheme();if(!safePrefs().greeting)document.getElementById('cw-welcome')?.remove();}
 function mountAvatar(host){
  const box=document.createElement('section');box.className='cw-avatar-editor';
  box.innerHTML='<h3>Ton avatar</h3><p>Choisis un portrait ou importe ta photo.</p><div class="cw-avatar-preview" data-player-avatar role="img" aria-label="Ton avatar actuel"></div><div class="cw-avatar-grid"></div><label class="cw-upload">Importer ma photo<input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Importer ma photo"></label><p class="cw-help">JPG, PNG ou WebP · 8 Mo maximum. La photo est centrée et conservée sur cet appareil.</p><p role="status" class="cw-note"></p>';
  const grid=box.querySelector('.cw-avatar-grid'),note=box.querySelector('.cw-note');
  function selectState(){grid.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(avatar.kind==='preset'&&avatar.index===i)));paint(box.querySelector('[data-player-avatar]'));}
  names.forEach((name,index)=>{const b=document.createElement('button');b.type='button';b.title=name;b.setAttribute('aria-label',name);paint(b,{kind:'preset',index});b.onclick=()=>{upload++;try{saveAvatar({kind:'preset',index});selectState();note.textContent='Avatar enregistré.';}catch(e){note.textContent=e.message;}};grid.append(b);});
  let upload=0;
  box.querySelector('input').onchange=async e=>{
   const file=e.target.files[0],ticket=++upload;if(!file)return;
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){note.textContent='Choisis une image JPG, PNG ou WebP de moins de 8 Mo.';e.target.value='';return;}
   note.textContent='Préparation de ta photo…';let url;
   try{url=URL.createObjectURL(file);const im=new Image();im.src=url;await im.decode();if(ticket!==upload)return;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#f7eddf';ctx.fillRect(0,0,256,256);const side=Math.min(im.naturalWidth,im.naturalHeight);ctx.drawImage(im,(im.naturalWidth-side)/2,(im.naturalHeight-side)/2,side,side,0,0,256,256);
    saveAvatar({kind:'photo',src:canvas.toDataURL('image/jpeg',.88)});selectState();note.textContent='Photo enregistrée. Elle apparaît aussi dans tes jeux.';
   }catch(e){note.textContent=e.message||'Cette image ne peut pas être lue.';}finally{if(url)URL.revokeObjectURL(url);e.target.value='';}
  };
  host.prepend(box);selectState();
 }
 function mountSettings(host){
  const section=document.createElement('section');section.className='cw-settings';section.innerHTML='<h3>Apparence de la bannière</h3><div class="cw-swatches"></div><label class="cw-color-label">Couleur personnalisée <input type="color" aria-label="Couleur de la bannière"></label><label class="cw-check"><input type="checkbox">Afficher le message d’accueil</label><p class="cw-help">Les changements sont enregistrés sur cet appareil.</p><p role="status" class="cw-note"></p>';
  const input=section.querySelector('[type=color]'),check=section.querySelector('[type=checkbox]'),note=section.querySelector('.cw-note');input.value=safePrefs().color;check.checked=safePrefs().greeting;
  const set=c=>{prefs={...safePrefs(),color:c};try{savePrefs();input.value=c;note.textContent='Couleur enregistrée.';}catch(e){note.textContent=e.message;}};
  [['Charbon','#191d21'],['Forêt','#203c34'],['Bleu nuit','#192d49'],['Prune','#432b42'],['Terre','#623d2c'],['Crème','#eee5d5']].forEach(([name,c])=>{const b=document.createElement('button');b.type='button';b.style.background=c;b.title=name;b.setAttribute('aria-label',name);b.onclick=()=>set(c);section.querySelector('.cw-swatches').append(b);});
  input.oninput=()=>set(input.value);check.onchange=()=>{prefs={...safePrefs(),greeting:check.checked};try{savePrefs();note.textContent='Préférence enregistrée.';}catch(e){note.textContent=e.message;}};host.prepend(section);
 }
 function mountAbout(host){
  const box=document.createElement('section');box.className='cw-about';box.innerHTML='<h3>Cannelle World</h3><p>Le petit monde de Cannelle : ses jeux, ses histoires et ses secrets.</p><h4>Explorer le site</h4><div class="cw-about-links"></div><h4>Informations et aide</h4><div class="cw-info-links"></div><small>Les achats et la monnaie du jeu sont fictifs.</small>';
  [['jeux','Mini-jeux'],['boutique','Boutique'],['blog','Actualité'],['album','Album'],['quiz','Quiz'],['fiche','Fiche officielle'],['petition','Pétitions'],['commande','Personnalisation'],['tirage','Tirage']].forEach(([page,label])=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{document.getElementById('ps-overlay')?.classList.remove('active');window.CannelleUI?.navigate(page);};box.querySelector('.cw-about-links').append(b);});
  [['contact','Aide et contact'],['legal','Mentions légales']].forEach(([page,label])=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>window.cannelleOpenProfileSection(page);box.querySelector('.cw-info-links').append(b);});host.append(box);
 }
 let welcomeShown=false;
 function welcome(){
  if(welcomeShown||!safePrefs().greeting||!document.body.classList.contains('cl-world-home')||document.getElementById('ac-overlay')||document.querySelector('#cl-loader:not(.cl-done)'))return;
  const a=account();if(!a.pseudo)return;welcomeShown=true;const hour=new Date().getHours(),greet=hour<5||hour>=18?'Bonsoir':'Bonjour',phrases=hour<5?['Un petit tour sous les étoiles ?','La ville veille encore un peu.']:hour<12?['Une nouvelle journée commence ici.','Prends le temps de faire un petit tour.']:hour<18?['Une petite pause en ville ?','Cannelle est ravi de te retrouver.']:['Installe-toi pour une soirée tranquille.','La ville s’illumine pour la soirée.'];
  const box=document.createElement('aside');box.id='cw-welcome';const title=document.createElement('strong'),p=document.createElement('p'),close=document.createElement('button');title.textContent=`${greet} ${a.pseudo}`;p.textContent=phrases[new Date().getDate()%phrases.length];close.type='button';close.textContent='×';close.setAttribute('aria-label','Fermer le message d’accueil');close.onclick=()=>box.remove();box.append(title,p,close);document.body.append(box);setTimeout(()=>{box.classList.add('cw-leaving');setTimeout(()=>box.remove(),450);},14000);
 }
 function mountClock(parent){
  const clock=document.createElement('time');clock.className='cw-clock';clock.title='Heure de Bruxelles';
  const hour=document.createElement('span'),date=document.createElement('span');hour.className='cw-clock-hour';date.className='cw-clock-date';clock.append(hour,date);parent.append(clock);
  const timeFormat=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Brussels',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const dateFormat=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Brussels',weekday:'short',day:'numeric',month:'short'});
  const fullFormat=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Brussels',dateStyle:'full',timeStyle:'short'});
  let timer;
  function refresh(){
   clearTimeout(timer);const now=new Date();hour.textContent=timeFormat.format(now);date.textContent=dateFormat.format(now);clock.dateTime=now.toISOString();clock.setAttribute('aria-label',fullFormat.format(now));
   if(!document.hidden)timer=setTimeout(refresh,60000-(Date.now()%60000)+50);
  }
  document.addEventListener('visibilitychange',refresh);window.addEventListener('pageshow',refresh);window.addEventListener('pagehide',()=>clearTimeout(timer));refresh();
 }
 function init(){
  applyTheme();const nav=document.getElementById('site-nav');if(!nav)return;
  nav.classList.add('cw-header');document.body.classList.add('cw-shell');const logo=nav.querySelector('.logo');if(logo){logo.innerHTML='<img src="images/app/cannelle-land-logo.webp" alt="" width="44" height="44" draggable="false">';logo.setAttribute('aria-label','Cannelle World — accueil');logo.title='Cannelle World';}
  const tabs=document.createElement('div');tabs.className='cw-tabs';tabs.setAttribute('aria-label','Navigation de la ville');
  const defs=[['carte','La carte','⌂',()=>{if(document.body.classList.contains('cl-world-home'))document.querySelector('.cl-world-actions [data-action=places]')?.click();else window.CannelleUI.navigate('accueil');}],['cannelle','Cannelle','♡',()=>document.querySelector('.cl-world-actions [data-action=home-care]')?.click()],['journal','Le journal','▤',()=>document.querySelector('.cl-world-actions [data-action=journal]')?.click()],['boutique','Boutique','◇',()=>document.querySelector('.cl-world-actions [data-action=town]')?.click()],['espace','Mon espace','▥',()=>{window.cannelleOpenWorldSpace?.();}]];
  const paths={carte:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/>',cannelle:'<ellipse cx="12" cy="16" rx="5" ry="4"/><ellipse cx="5" cy="10" rx="2" ry="3"/><ellipse cx="10" cy="5" rx="2" ry="3"/><ellipse cx="16" cy="5" rx="2" ry="3"/><ellipse cx="21" cy="11" rx="2" ry="3"/>',journal:'<path d="M5 3h16v18H3V7h2m0-4v18M9 7h8M9 11h8M9 15h8"/>',boutique:'<path d="M4 8h16l-1 13H5L4 8Zm4 0V6a4 4 0 0 1 8 0v2"/>',espace:'<path d="M3 21h18M6 17V9m6 8V3m6 14v-6"/>'};
  defs.forEach(([id,label,icon,fn])=>{const b=document.createElement('button');b.type='button';b.dataset.cwTab=id;b.innerHTML=`<span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths[id]}</svg></span><span>${label}</span>`;b.onclick=fn;tabs.append(b);});nav.append(tabs);
  const pageLabel=document.createElement('span');pageLabel.className='cw-page-label';nav.append(pageLabel);
  const actions=document.createElement('div');actions.className='cw-personal';
  mountClock(actions);['ng-counter','msg-fab','ps-fab'].forEach(id=>{const el=document.getElementById(id);if(el)actions.append(el);});nav.append(actions);
  const fab=document.getElementById('ps-fab');if(fab){fab.querySelector('svg')?.remove();const av=document.createElement('span');av.dataset.playerAvatar='';av.setAttribute('aria-hidden','true');fab.prepend(av);fab.title='Mon profil';}
  const space=nav.querySelector('.cl-world-space');if(space)space.hidden=true;
  document.title='Cannelle World';
  const update=()=>{const page=(location.hash.match(/page=([^&]+)/)||[])[1]||'accueil';const names={jeux:'Les jeux',quiz:'Le quiz',defis:'Les défis',tirage:'La grande roue',album:'Mon album',commande:'Mes demandes',fiche:'Cannelle',blog:'Le journal',reseau:'Le réseau social',petition:'Les pétitions',boutique:'La boutique'};pageLabel.textContent=names[page]||'';tabs.querySelectorAll('button').forEach(b=>{const active=b.dataset.cwTab==='carte'&&page==='accueil'||b.dataset.cwTab==='journal'&&page==='blog'||b.dataset.cwTab==='boutique'&&page==='boutique';if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});syncAvatars();welcome();};
  window.addEventListener('cannelle:navigate',update);window.addEventListener('storage',e=>{if(e.key===KEY||e.key==='cannelleAccount'){avatar=norm(read(KEY,{}));syncAvatars();}if(e.key===PREF){prefs=read(PREF,{});applyTheme();}});
  let pending=false;new MutationObserver(records=>{if(!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1)))return;if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;syncAvatars();welcome();});}).observe(document.body,{childList:true,subtree:true});
  const dash=document.getElementById('acc-world-panel');if(dash){dash.querySelector('header small').textContent='CANNELLE WORLD';const sections=dash.querySelectorAll(':scope > section');if(sections.length>1)dash.insertBefore(sections[1],sections[0]);}
  update();
 }
 window.CannelleIdentity={mountAvatar,mountSettings,mountAbout,sync:syncAvatars,paint,get:()=>({...avatar})};
 document.addEventListener('DOMContentLoaded',init);
})();

/* Le carnet de bord de Cannelle World. */
(() => {
  'use strict';
  const KEY = 'cannelleCarnetV1';
  const get = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  };
  const raw = key => { try {return localStorage.getItem(key);} catch {return null;} };
  const put = value => { try {localStorage.setItem(KEY, JSON.stringify(value));} catch {} };
  const format = n => n.toLocaleString('fr-FR');
  const day = (d = new Date()) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const valid = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && day(new Date(s+'T12:00:00')) === s && s <= day();
  const date = s => new Date(s+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
  const elapsed = s => Math.round((Date.parse(day())-Date.parse(s))/86400000);
  function nextBirthday(birth, today) {
    const [year, month, dayOfMonth] = today.split('-').map(Number);
    const [, birthMonth, birthDay] = birth.split('-').map(Number);
    const midnight = Date.UTC(year, month - 1, dayOfMonth);
    function occurrence(y) {
      const lastDay = new Date(Date.UTC(y, birthMonth, 0)).getUTCDate();
      return Date.UTC(y, birthMonth - 1, Math.min(birthDay, lastDay));
    }
    let target = occurrence(year);
    if (target < midnight) target = occurrence(year + 1);
    return {days:(target-midnight)/86400000, date:new Date(target).toLocaleDateString('fr-FR',{day:'numeric',month:'long',timeZone:'UTC'})};
  }
  const num = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
  const array = key => { const v=get(key,[]);return Array.isArray(v)?v:[]; };
  const unique = key => new Set(array(key).filter(x=>typeof x==='string')).size;
  const state = () => get(KEY,{});
  function visit() {
    const s=state(), days=[...new Set([...(s.days||[]),...array('cannelleDefisVisitDays'),day()].filter(valid))].sort();
    if(!s.start){
      s.start=day();
      const log=get('cannelleDefisEarnLog',{});
      s.olderEarnings=Object.values(log).reduce((v,n)=>v+num(n),0)+num(get('cannelleDefisEarnedTotal',0));
    }
    const changed=JSON.stringify(days)!==JSON.stringify(s.days);s.days=days;if(changed)put(s);
    return s;
  }
  visit(); // Capture legacy totals before the deferred game scripts award anything.
  function element(tag,txt,cls) {
    const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el;
  }
  function button(txt,fn) {const b=element('button',txt);b.type='button';b.onclick=fn;return b;}
  let dialog,content;
  const counters = new Map();
  const digits = new Intl.NumberFormat('fr-FR');
  function animateCounter(counter) {
    const {node, total, final} = counter;
    if (counter.frame || !dialog.open || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let start;
    function tick(now) {
      if (!dialog.open || !node.isConnected) {
        node.textContent = final;
        counter.frame = 0;
        return;
      }
      start ??= now;
      const t = Math.min(1, (now - start) / 1400);
      const value = t === 1 ? final : digits.format(Math.round(total * (1 - (1-t)**3)));
      if (node.textContent !== value) node.textContent = value;
      counter.frame = t < 1 ? window.requestAnimationFrame(tick) : 0;
    }
    if (total && window.requestAnimationFrame) counter.frame = window.requestAnimationFrame(tick);
  }
  function stopCounters() {
    for (const c of counters.values()) {
      if (c.frame) window.cancelAnimationFrame(c.frame);
      c.node.textContent = c.final;
      c.frame = 0;
    }
  }
  /* ---------- Les souvenirs : des moments vécus, datés, enregistrés la première fois ---------- */
  const SKEY='cannelleSouvenirsV1';
  // Tous les souvenirs possibles, dans l'ordre où ils s'affichent quand ils sont encore à vivre.
  const SOUVENIRS=[
    // [id, titre, image de secours, légende, indice tant que le souvenir est à vivre]
    ['arrivee','Mes premiers pas dans Cannelle World','images/carnet/ville-jour.webp','Le jour où tout a commencé.',''],
    ['premier-repas','Mon premier repas pour Cannelle','images/repas/nuggets.webp','Une assiette posée sur la carte… et un chihuahua très reconnaissant.','Il a souvent un petit creux.'],
    ['premiere-eau','Sa première gamelle d’eau','images/repas/eau.webp','Il a bu jusqu’à la dernière goutte.','Courir partout, ça donne soif.'],
    ['premiere-balle','Notre première partie de balle','images/vie-carte/pensee-balle.webp','Lancée, rattrapée, rapportée (presque).','Une balle rouge dort dans le coffre.'],
    ['premier-frisbee','Son premier frisbee','images/objets/frisbee.webp','Attrapé en plein vol. Enfin, presque.','Un jouet qui plane attend dans le coffre.'],
    ['ballon-plage','Le ballon de plage','images/objets/ballon-plage.webp','Il le pousse du museau, et le ballon rebondit partout.','Un gros ballon tout léger attend dans le coffre.'],
    ['couverture','Bien au chaud sous la couverture','images/objets/couverture.webp','On ne voyait plus que le bout de son museau.','Et si tu le bordais ?'],
    ['coffre','Mon premier achat au coffre','images/objets/coffre-ouvert.webp','Le coffre à côté de sa maison a toujours quelque chose à vendre.','Le coffre à côté de sa maison vend des trésors.'],
    ['premier-panier','Mon premier panier de basket','images/decorations/panier-basket.webp','Swish. Cannelle n’en revenait pas.','Une balle, un panier… tu vois l’idée.'],
    ['grande-roue','Son tour de grande roue','images/niveaux-jour-nuit/roue-cercle.webp','Il a vu toute la ville d’en haut.','Cannelle rêve de voir la ville d’en haut.'],
    ['cadeau-gagne','Le bon cadeau parmi les trois','images/vie-carte/cadeau.webp','Un seul contenait quelque chose. Tu l’as trouvé.','Parfois, Cannelle t’attend avec trois paquets.'],
    ['tresor','Le trésor déterré','images/vie-carte/reaction-tresor.webp','Six clics au même endroit, et des Nuggets sous la terre.','Le sol cache des choses, si on insiste.'],
    ['reveil','Le réveil en fanfare','images/vie-carte/reaction-reveil-grognon.webp','Il dormait si bien… Il s’en souvient encore.','Il ne faut pas réveiller un chihuahua qui dort. Enfin…'],
    ['panne','Le courant est revenu','images/parabole/parabole-n1-nuit.webp','La ville était dans le noir. Tu as tout rebranché.','Un soir, toute la ville s’éteindra.'],
    ['toilettage','Son premier toilettage','images/vie-ville/toilettage.webp','Il est ressorti tout brillant.','Un salon pourrait s’installer en ville.'],
    ['amelioration','Le premier bâtiment agrandi','images/carnet/ville-jour.webp','La ville grandit, et c’est grâce à toi.','Les bâtiments peuvent grandir.'],
    ['dauphins','Les dauphins','images/vie-carte/dauphin.webp','Ils ont sauté juste devant nous.','Quelque chose saute parfois dans la mer…'],
    ['coucher-soleil','Le premier coucher de soleil','images/carnet/ville-jour.webp','Toute la ville est devenue orange.','Reviens en fin de journée.'],
    ['premiere-nuit','Notre première nuit','images/carnet/ville-jour.webp','Les fenêtres s’allument une à une.','Reviens quand il fait nuit.'],
    ['premiere-pluie','Le premier jour de pluie','images/vie-carte/pensee-parapluie.webp','Cannelle déteste ça. Toi, tu es venue quand même.','Un jour, il pleuvra sur la ville.'],
    ['premiere-neige','La première neige','images/vie-carte/pensee-flocon.webp','Tout est devenu blanc pendant la nuit.','L’hiver, il arrive que tout devienne blanc.'],
    ['noel','Noël à Cannelle World','images/vie-carte/pensee-cadeau-noel.webp','La ville avait mis ses plus belles lumières.','Reviens en décembre.'],
    ['premiere-carte','Ma première carte','', 'Le début de la collection.','Un album attend ses premières cartes.'],
    ['legendaire','Ma première légendaire','', 'Une carte rare, rare, rare.','Certaines cartes sont presque introuvables.'],
    ['article','Ma première lecture du journal','', '','Le journal de la ville raconte tout.'],
    ['petition','Ma première pétition signée','', '','Cannelle a des causes à défendre.'],
    ['maison','Tous les objets de la maison retrouvés','images/fiche/cannelle-scene.png','Rien n’a échappé à ta loupe.','Sa maison est pleine d’objets à trouver.'],
    ['death-note-nom','Le premier nom dans le carnet noir','images/objets/death-note.webp','Quarante secondes plus tard…','Un carnet noir, et des règles très sérieuses.'],
    ['death-note','Le carnet noir au fond de l’eau','images/objets/death-note.webp','Plouf. Personne ne le reverra jamais.','Certains objets sont mieux au fond de l’eau.'],
    ['bon-beaute','Le bon rien que pour moi','images/cadeaux/bon-beaute.webp','Gardé précieusement.','Un cadeau pas comme les autres t’attend.'],
    ['cle-cabane','La clé de la vieille cabane','images/vie-carte/cle-cabane.webp','100 % : personne n’était allé aussi loin.','Tout au bout du chemin : 100 %.']
  ];
  const souvenirs=()=>{const v=get(SKEY,{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{};};
  // Appelé par les autres fichiers au moment où le souvenir se produit (une seule fois).
  function ajouter(id,extra){
    if(!SOUVENIRS.some(x=>x[0]===id))return;
    const all=souvenirs();if(all[id])return;
    all[id]={t:day(),...(extra&&typeof extra==='object'?extra:{})};
    try{localStorage.setItem(SKEY,JSON.stringify(all));}catch{}
    // la photo du moment : le photographe attend le bon instant et cadre ce qui compte
    try{window.CannelleSouvenirPhotos?.demander?.(id);}catch{}
  }
  window.CannelleSouvenirs={ajouter,liste:()=>({...souvenirs()})};

  /* Son portrait et ce qu'il dit : ce qu'il est en train de faire, sinon ce qu'il ressent, sinon le temps qu'il fait. */
  function humeur(R,a){
    const V='images/vie-carte/',choix=l=>l[Math.floor(Date.now()/60000)%l.length];
    if(!a)return [V+'reaction-surpris.webp','Je t’attends sur la carte !'];
    const dedans=a.visit?.phase==='inside';
    if(a.sleeping||a.routineBrain?.active?.key==='sleep'||(dedans&&/Dort/.test(a.activity||'')))return [V+'reaction-dodo.webp',choix(['Chut… je rêve de nuggets.','Zzz… encore cinq minutes.','Je dors. Enfin, j’essaie.'])];
    if(dedans&&a.visit.__act?.img)return [V+a.visit.__act.img+'.webp',choix(['Je suis très occupé, là.','Reviens plus tard, c’est important ce que je fais.','Tu veux venir voir ?','Ne dis rien à personne.'])];
    if((a.hunger||0)>70)return [V+'pensee-gamelle.webp',choix(['J’ai un petit creux. Un GROS petit creux.','Mon ventre fait des bruits bizarres.','Tu n’aurais pas un nugget ?'])];
    if((a.thirst||0)>70)return [V+'pensee-eau.webp',choix(['J’ai la langue toute sèche.','Un peu d’eau, s’il te plaît ?'])];
    if((a.energy??100)<30)return [V+'pensee-coussin.webp',choix(['Mes pattes ne veulent plus avancer.','Je crois que j’ai besoin d’une sieste.'])];
    if((a.joy??50)<30)return [V+'reaction-boude.webp',choix(['Je boude. Tu sais très bien pourquoi.','Je ne te parle plus. Enfin… presque plus.','Une caresse ? Il en faudra plus que ça.'])];
    if((a.joy??50)<35)return [V+'pensee-coeur-brise.webp',choix(['Tu viens jouer avec moi ?','Je m’ennuie un peu sans toi.'])];
    const m=R?.weather||{};let w={};try{w=window.CannelleLandCore.weights(R.hour)||{};}catch{}
    if((m.rain||0)>.25)return [V+'pensee-parapluie.webp',choix(['Il pleut. Je boude.','Je déteste avoir les pattes mouillées.'])];
    if((m.snow||0)>.3)return [V+'pensee-flocon.webp',choix(['Il neige ! Il neige !','J’ai froid aux coussinets.'])];
    if((w.night||0)>.6)return [V+'pensee-lune.webp',choix(['La ville est belle, la nuit.','Je monte la garde. On ne sait jamais.'])];
    if((a.joy??50)>70)return [V+'reaction-surpris.webp',choix(['Je suis le plus heureux des chihuahuas.','Quelle belle journée !','J’ai envie de courir partout.'])];
    return [V+'reaction-perplexe.webp',choix(['Qu’est-ce qu’on fait aujourd’hui ?','Je me demande ce qu’il y a derrière la colline.','Tu as vu ? Rien. Moi non plus.'])];
  }
  function render() {
    const s=visit(), album=window.CannelleAlbum?.cards?.()||[], owned=album.filter(c=>c.owned);
    const counts={cards:owned.length,reads:unique('cannelleBlogRead'),signs:unique('cannellePetitionsSigned')};
    const wallet=get('cannelleWalletAtomicV1',{}), acct=get('cannelleAccount',{});
    const recorded=raw('cannelleSiteFirstVisitDate');
    const joined=[recorded,s.days[0]].filter(valid).sort()[0]||day();
    dialog.querySelector('h2').textContent='Notre vie avec Cannelle';
    window.CannelleIdentity?.paint(dialog.querySelector('.cn-avatar'));
    stopCounters();counters.clear();
    content.replaceChildren();

    /* 1. Cannelle en ce moment */
    const R=window.CannelleLand?.getRenderer?.(),a=R?.life?.actors?.get?.('cannelle');
    const now=element('section',undefined,'nv-now');
    const portrait=element('img');portrait.className='nv-portrait';portrait.alt='';portrait.src='images/vie-carte/reaction-surpris.webp';
    const [src,phrase]=humeur(R,a);portrait.src=src;portrait.onerror=()=>{portrait.onerror=null;portrait.src='images/vie-carte/reaction-surpris.webp';};
    const info=element('div',undefined,'nv-info');
    info.append(element('small','Cannelle en ce moment'),element('h3',a?(a.activity||'Se promène'):'Il t’attend sur la carte'));
    if(a){
      const g=element('div',undefined,'nv-jauges');
      const jauge=(label,v,col)=>{const box=element('div');const b=element('i');const val=Math.max(0,Math.min(100,Math.round(v)));b.style.setProperty('--v',val+'%');b.style.setProperty('--c',col);box.append(element('span',label),element('b',undefined),element('em',val+' %'));box.children[1].append(b);box.title=label+' : '+val+' %';g.append(box);};
      jauge('Ventre plein',100-(a.hunger||0),'#e7a24a');jauge('Bien hydraté',100-(a.thirst||0),'#59a7e0');jauge('Énergie',a.energy??100,'#7cc46a');jauge('Bonheur',a.joy??50,'#ef7aa8');
      info.append(g);
    }
    info.append(element('p','« '+phrase+' »','nv-phrase'));
    const voir=button('Aller le voir',()=>{dialog.close();window.CannelleUI?.navigate?.('accueil');setTimeout(()=>{const r=window.CannelleLand?.getRenderer?.();r?.focusActor?.('cannelle');},350);});
    voir.className='nv-voir';
    now.append(portrait,info,voir);content.append(now);

    /* 2. Nos souvenirs */
    const sv=souvenirs();
    if(!sv.arrivee){sv.arrivee={t:joined};try{localStorage.setItem(SKEY,JSON.stringify(sv));}catch{}}
    // souvenirs que l'on peut retrouver à partir de ce qui est déjà enregistré
    const ordered=array('cannelleAlbumUnlocked'),byId=new Map(owned.map(c=>[c.key,c]));
    const sorted=[...new Set([...ordered.map(k=>byId.get(k)).filter(Boolean),...owned])];
    const legend=sorted.find(c=>c.rarity==='legendaire');
    const firstRead=array('cannelleBlogRead').find(k=>typeof k==='string'),firstSign=array('cannellePetitionsSigned').find(k=>typeof k==='string');
    const art=firstRead&&(window.CannelleEditorial?.articles||[]).find(x=>x.key===firstRead);
    const pet=firstSign&&window.cannellePetitionInfo?.(firstSign);
    const finishedHouse=document.getElementById('uc-gauge-count')?.textContent.trim()==='Terminé'||s.seen?.includes('home');
    const derive={
      'premiere-carte':sorted[0]&&{img:window.CannelleAlbum.imgDir+sorted[0].img,nom:sorted[0].name,carte:true},
      'legendaire':legend&&{img:window.CannelleAlbum.imgDir+legend.img,nom:legend.name,carte:true},
      'article':art&&{img:art.img?'images/blog/'+art.img:'',nom:art.title},
      'petition':pet&&{img:pet.img,nom:pet.title},
      'maison':finishedHouse&&{},
      'death-note-nom':((get('cannelleDeathNoteV1',{})?.morts||[]).length>0)&&{}
    };
    let changed=false;
    for(const [id,v] of Object.entries(derive))if(v&&!sv[id]){sv[id]={t:day()};changed=true;}
    if(changed)try{localStorage.setItem(SKEY,JSON.stringify(sv));}catch{}
    const vecus=[],avivre=[];
    const prete=!!window.CannellePhotos?.pret?.();
    for(const [id,titre,img,texte,indice] of SOUVENIRS){
      const rec=sv[id],d=derive[id];
      // une vraie photo du moment quand il y en a une ; sinon l'image habituelle
      const photo=prete&&!(d&&d.carte)?window.CannelleSouvenirPhotos?.photo?.(id):null;
      if(rec)vecus.push({id,titre,photo,img:(d&&d.img)||img||rec.img,texte:rec.nom&&id==='amelioration'?rec.nom+' : '+texte:(d&&d.nom)||texte,t:rec.t,carte:!!(d&&d.carte)});
      else avivre.push({id,titre,indice});
    }
    vecus.sort((x,y)=>String(y.t).localeCompare(String(x.t)));
    const gal=element('section',undefined,'nv-souvenirs');
    const head=element('div',undefined,'nv-head');head.append(element('h3','Nos souvenirs'),element('small',vecus.length+' vécus · '+avivre.length+' encore à vivre'));
    gal.append(head);
    const grid=element('div',undefined,'nv-grille');
    for(const m of vecus){
      const card=element('button',undefined,'nv-polaroid'+(m.carte?' nv-carte':''));card.type='button';
      const fig=element('span',undefined,'nv-photo');
      if(m.photo){fig.append(window.CannellePhotos.cadre(m.photo,360));fig.classList.add('nv-vraie');}
      else if(m.img){if(m.carte){const bg=element('img');bg.className='nv-flou';bg.alt='';bg.src=m.img;fig.append(bg);}const im=element('img');im.alt='';im.src=m.img;im.onerror=()=>{im.remove();};fig.append(im);}
      card.append(fig,element('b',m.titre),element('small',m.t&&valid(m.t)?date(m.t):''));
      card.onclick=()=>agrandir(m);
      grid.append(card);
    }
    for(const m of avivre.slice(0,Math.max(3,6-vecus.length%3))){
      const card=element('div',undefined,'nv-polaroid nv-avenir');
      card.append(element('span','?','nv-photo'),element('b','Souvenir à vivre'),element('small',m.indice||'Continue de jouer…'));
      grid.append(card);
    }
    gal.append(grid);content.append(gal);

    /* 3. Les chiffres et le défi épinglé */
    const bas=element('section',undefined,'nv-bas');
    const chips=element('div',undefined,'nv-chiffres');
    const chip=(v,l)=>{const c=element('span');c.append(element('b',v),document.createTextNode(' '+l));chips.append(c);};
    chip(format(elapsed(joined))+' j','dans Cannelle World');chip(format(s.days.length),'jours de visite');
    chip(format(num(s.olderEarnings)+num(wallet.carnetEarned)),'Nuggets gagnés');chip(format(counts.cards)+(album.length?' / '+format(album.length):''),'cartes');
    chip(format(counts.reads),'articles lus');chip(format(counts.signs),'pétitions signées');
    if(valid(acct.naissance)){const b=nextBirthday(acct.naissance,day());chip(b.days?format(b.days)+' j':'Aujourd’hui !',b.days?'avant ton anniversaire':'joyeux anniversaire');}
    bas.append(chips);
    const challenge=window.cannelleDefiEpingle?.();
    const openChallenges=()=>{dialog.close();if(!window.cannelleOuvrirDefiEpingle?.())window.CannelleUI.navigate('defis');};
    const defi=element('div',undefined,'nv-defi');
    if(challenge){
      const pr=element('progress');pr.max=challenge.target;pr.value=challenge.current;pr.setAttribute('aria-label',challenge.title);
      defi.append(element('small','Défi épinglé'),element('b',challenge.title),pr,element('span',format(challenge.current)+' / '+format(challenge.target)),button(challenge.done?'Voir les défis':challenge.ready?'Ma récompense':'Ouvrir',openChallenges));
    }else defi.append(element('small','Défi épinglé'),button('Choisir un défi à épingler',openChallenges));
    bas.append(defi);content.append(bas);

    function agrandir(m){
      const box=element('div',undefined,'nv-zoom');box.setAttribute('role','dialog');box.setAttribute('aria-label',m.titre);
      const inner=element('div',undefined,'nv-zoom-in'+(m.carte?' nv-carte':''));
      if(m.photo)inner.append(window.CannellePhotos.cadre(m.photo,1040));
      else if(m.img){const im=element('img');im.alt='';im.src=m.img;im.onerror=()=>im.remove();inner.append(im);}
      inner.append(element('h3',m.titre));if(m.texte)inner.append(element('p',m.texte));if(m.t&&valid(m.t))inner.append(element('small',date(m.t)));
      const x=button('×',()=>box.remove());x.className='nv-x';x.setAttribute('aria-label','Fermer');inner.append(x);
      box.append(inner);box.onclick=e=>{if(e.target===box)box.remove();};
      dialog.append(box);x.focus();
    }
  }
  function init(){
    visit();
    const style=document.createElement('link');style.rel='stylesheet';style.href='carnet.css?v=photos-1';document.head.append(style);
    dialog=element('dialog');dialog.id='cw-carnet';dialog.setAttribute('aria-labelledby','cn-title');
    const head=element('header'),av=element('span',undefined,'cn-avatar'),title=element('h2','Mon carnet de bord');title.id='cn-title';
    const close=button('×',()=>dialog.close());close.setAttribute('aria-label','Fermer mon espace');head.append(av,title,close);
    content=element('div',undefined,'cn-content');dialog.append(head,content);document.body.append(dialog);
    dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
    dialog.addEventListener('close',()=>{if(!dialog.open)stopCounters();});
    window.cannelleOpenWorldSpace=()=>{render();if(!dialog.open)dialog.showModal();dialog.scrollTop=0;counters.forEach(animateCounter);};
    window.addEventListener('cannelle:navigate',()=>{if(dialog.open)dialog.close();visit();});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)visit();});
    window.addEventListener('storage',e=>{if(dialog.open && e.key!==KEY)render();});
  }
  document.addEventListener('DOMContentLoaded',init);
})();
