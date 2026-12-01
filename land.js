/* Contours de survol : indépendants des collisions et des portes. */
(function(root){
'use strict';
const C=()=>root.CannelleLandCore;
const key=i=>JSON.stringify([i.type,i.level||1,i.direction||'s']);
function config(scene,item){return scene.buildingHotspots?.[key(item)]||{points:[[0,0],[1,0],[1,1],[0,1]],anchor:[.5,-.08],icon:'',image:''};}
function points(scene,item){return config(scene,item).points.map(p=>C().itemPoint(scene,item,p));}
// Seuls les bâtiments (et les lieux qui ouvrent une rubrique) se cliquent : jamais les décorations.
function clickable(scene,i){const c=scene.catalog.find(c=>c.id===i.type);return i.type!=='pavillon-repos'&&(c?.category==='building'||!!c?.target);}
function hit(scene,p){return [...scene.items].sort((a,b)=>b.y-a.y).find(i=>clickable(scene,i)&&C().inside(p,points(scene,i)));}
function validate(cfg){return cfg&&Array.isArray(cfg.points)&&cfg.points.length>=3&&cfg.points.length<=64&&cfg.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=-2&&v<=3))&&C().shapeSimple(cfg.points)&&Array.isArray(cfg.anchor)&&cfg.anchor.length===2&&cfg.anchor.every(v=>Number.isFinite(v)&&v>=-2&&v<=3)&&typeof cfg.icon==='string'&&cfg.icon.length<=16&&typeof cfg.image==='string'&&C().safeSource(cfg.image);}
const buildingIcons={"maison": "<path d=\"m3 11 9-8 9 8M5 10v11h5v-7h4v7h5V10\"/>", "mairie": "<path d=\"m2 8 10-5 10 5H2Zm1 13h18M5 11v7m5-7v7m4-7v7m5-7v7\"/>", "roue": "<circle cx=\"12\" cy=\"10\" r=\"7\"/><path d=\"m9 21 3-11 3 11M7 21h10M5 10h14M12 3v7m-5-5 10 10m0-10L7 15\"/>", "arcade": "<path d=\"M8 8h8c4 0 7 11 4 12-2 1-4-3-5-3H9c-1 0-3 4-5 3C1 19 4 8 8 8ZM7 11v5m-2-2.5h4m6-1h.01M18 15h.01M12 8V4\"/>", "kiosque": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"17\" rx=\"2\"/><path d=\"M7 8h10M7 12h4m3 0h3M7 16h4m3 0h3\"/>", "musee": "<path d=\"m2 7 10-5 10 5H2Zm1 15h18M4 19h16M6 10v6m6-6v6m6-6v6\"/>", "ecole": "<path d=\"m2 8 10-5 10 5-10 5L2 8Zm4 3v7c4 3 8 3 12 0v-7M22 8v9\"/>", "studio": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"17\" rx=\"2\"/><path d=\"M3 9h18M7 4l3 5m3-5 3 5m-6 4 5 3-5 3v-6Z\"/>", "radio": "<path d=\"M3.6 10.2a7.6 7.6 0 0 0 10.2 10.2Z\"/><path d=\"m8.7 15.3 3.4-3.4\"/><path d=\"M16.8 13.2a6 6 0 0 0-6-6\"/><path d=\"M20.8 13.2a10 10 0 0 0-10-10\"/>", "stade": "<path d=\"M2 10v4m3-7v10m3-7v4m0-2h8m0-2v4m3-7v10m3-7v4\"/>", "boutique": "<path d=\"M5 8h14l2 13H3L5 8Zm3 1V6a4 4 0 0 1 8 0v3\"/>", "casino": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"3\"/><circle cx=\"8\" cy=\"8\" r=\".7\"/><circle cx=\"16\" cy=\"8\" r=\".7\"/><circle cx=\"12\" cy=\"12\" r=\".7\"/><circle cx=\"8\" cy=\"16\" r=\".7\"/><circle cx=\"16\" cy=\"16\" r=\".7\"/>", "salon-toilettage": "<circle cx=\"6\" cy=\"17\" r=\"3\"/><circle cx=\"18\" cy=\"17\" r=\"3\"/><path d=\"M8 15 19 3M16 15 5 3\"/>", "laboratoire": "<path d=\"M9 3h6m-5 0v7L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3M7 16h10\"/>"};
function buildingIcon(type){if(type==='casino')return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.6 8.6a3.5 3.5 0 1 1 5.6 2.8c-1.3 1-2.2 1.7-2.2 3.4"/><path d="M12 18.9v.2" stroke-width="2.4"/></svg>';return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(buildingIcons[type]||buildingIcons.mairie)+'</svg>';}
function mount(home,r,getScene,activate){
 const host=home.querySelector('.ld-world-viewport'),layer=document.createElement('div');layer.className='ld-building-labels';host.append(layer);
 let hovered=null,selectedId=null,nodes=new Map(),previousScene=null,domView='',lastHover=null,lastSelected=null;
 function clear(){hovered=null;}
 r.canvas.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch'){clear();return;}{const h=hit(getScene(),r.point(e));hovered=h&&h.type!=='pavillon-repos'?h.id:null;}});
 r.canvas.addEventListener('pointerleave',clear);
 addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);addEventListener('hashchange',clear);
 function update(scene){
  if(previousScene!==scene){previousScene=scene;domView='';const ids=new Set();for(const item of scene.items){const cat=scene.catalog.find(c=>c.id===item.type);if(cat?.category!=='building'&&!cat?.target)continue;ids.add(item.id);let b=nodes.get(item.id);if(!b){b=document.createElement('button');b.type='button';b.className='ld-building-label';b.dataset.itemId=item.id;b.hidden=true;b.innerHTML='<span class="ld-building-icon" aria-hidden="true"></span><span class="ld-building-dot" aria-hidden="true" hidden></span><span class="ld-building-name"></span>';b.onclick=e=>{e.stopPropagation();b.blur();clear();const i=getScene().items.find(x=>x.id===item.id);if(i)activate(i);};b.onpointerenter=()=>hovered=item.id;b.onfocus=()=>{/* nom affiché au clavier seulement : après un clic le bouton gardait le focus et le nom restait affiché */if(b.matches(':focus-visible'))hovered=item.id;};b.onpointerleave=b.onblur=clear;nodes.set(item.id,b);layer.append(b);}
   b.querySelector('.ld-building-name').textContent=item.name;const cfg=config(scene,item),icon=b.querySelector('.ld-building-icon');icon.replaceChildren();if(cfg.image){const im=document.createElement('img');im.src=cfg.image;im.alt='';icon.append(im);}else icon.innerHTML=buildingIcon(item.type);b.title=item.name;b.setAttribute('aria-label',item.name);b.dataset.notification='';
  }for(const [id,b]of nodes)if(!ids.has(id)){b.remove();nodes.delete(id);}}
  const view=[r.camera.x,r.camera.y,r.camera.zoom,r.w,r.h].join(':');
  if(view!==domView||hovered!==lastHover||selectedId!==lastSelected){layer.style.setProperty('--ld-pin-size',Math.max(20,Math.min(42,r.camera.zoom*48))+'px');domView=view;lastHover=hovered;lastSelected=selectedId;for(const item of scene.items){const b=nodes.get(item.id);if(!b)continue;const p=C().itemPoint(scene,item,config(scene,item).anchor);
   if(item.type==='roue'&&!scene.buildingHotspots?.[key(item)]&&Number.isFinite(scene.wheel?.cy)){const w=scene.wheel,k=item.width/150;p[1]=item.y+(w.cy*k-w.diameter*.43*k*(w.projection??1))*C().depthScale(scene,item.y);}
   const x=p[0]*r.camera.zoom+r.camera.x,y=p[1]*r.camera.zoom+r.camera.y-8;b.style.left=x+'px';b.style.top=Math.max(46,y)+'px';b.hidden=x<10||y<0||x>r.w-10||y>r.h;b.classList.toggle('is-revealed',(hovered||selectedId)===item.id);b.classList.toggle('is-hovered',hovered===item.id);}}
  for(const item of scene.items){const b=nodes.get(item.id);if(!b)continue;const n=root.CannelleMapNotifications?.forItem(scene,item)||{count:0,tip:''};if(b.dataset.notification!==String(n.count)){b.dataset.notification=String(n.count);b.querySelector('.ld-building-dot').hidden=!n.count;b.title=item.name+(n.tip?' · '+n.tip:'');b.setAttribute('aria-label',b.title);}}
  const item=scene.items.find(i=>i.id===hovered);if(item)r.drawItemOutline(item,scene);
 }
 function openPlaces(){
  const dialog=document.createElement('dialog');dialog.className='ld-places-dialog';dialog.setAttribute('aria-label','Les lieux de Cannelle World');
  dialog.innerHTML='<header><div><small>EXPLORER LA VILLE</small><h2>Les lieux</h2></div><button type="button" data-close aria-label="Fermer">×</button></header><div class="ld-places-list"></div>';
  const scene=getScene(),list=dialog.querySelector('.ld-places-list');
  for(const item of scene.items){if(!nodes.has(item.id))continue;const b=document.createElement('button');b.type='button';b.innerHTML=buildingIcon(item.type)+'<span></span>';b.querySelector('span').textContent=item.name;const n=root.CannelleMapNotifications?.forItem(scene,item);if(n?.count){b.classList.add('has-news');b.setAttribute('aria-label',item.name+' · '+n.tip);}b.onclick=()=>{dialog.close();activate(item);};list.append(b);}
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
 }
 return {update,clear,openPlaces,select(id){selectedId=id||null;update(getScene());}};
}
function editor(scene,done){
 const types=scene.catalog.filter(c=>c.category==='building'||c.target);if(!types.length)return;
 const d=document.createElement('dialog');d.className='ld-contour-editor';d.setAttribute('aria-label','Éditeur de contours des bâtiments');
 d.innerHTML=`<header><h2>Éditeur de contours</h2><button data-close aria-label="Fermer">×</button></header><p>Trace la silhouette visible du bâtiment. Ces points servent au survol et au clic, pas aux déplacements de Cannelle.</p><div class="ld-contour-layout"><div><canvas width="860" height="650" tabindex="0" aria-label="Aperçu : tracer les points du contour ou déplacer l’icône"></canvas><div class="ld-contour-tools"><button data-mode="adjust">Déplacer les points</button><button data-mode="trace">Nouveau contour</button><button data-mode="icon">Placer l’icône</button><button data-back>Retirer le dernier point</button><button data-delete>Supprimer le point sélectionné</button><button data-reset>Contour rectangulaire</button></div></div><aside><label>Bâtiment<select data-type></select></label><label>Niveau<select data-level><option>1</option><option>2</option><option>3</option></select></label><label>Orientation<select data-direction></select></label><label>Nom<input data-name maxlength="80"></label><label>Icône (emoji ou symbole)<input data-icon maxlength="16"></label><label>Ou une image PNG / WebP / JPEG<input data-image type="file" accept="image/png,image/webp,image/jpeg"></label><button data-clear-image>Retirer l’image d’icône</button><label>Zoom de l’aperçu<input data-zoom type="range" min="0.5" max="3" step="0.1" value="1"></label><p>Pour positionner l’icône et le nom, choisis « Placer l’icône », puis clique ou glisse dans l’aperçu. Chaque niveau et orientation garde son propre contour. Applique avant de changer de bâtiment.</p><button data-apply>Appliquer sans fermer</button></aside></div><p role="status" aria-live="polite"></p>`;
 const q=s=>d.querySelector(s),canvas=q('canvas'),g=canvas.getContext('2d'),status=q('[role=status]');
 for(const c of types){const o=document.createElement('option');o.value=c.id;o.textContent=c.name;q('[data-type]').append(o);}
 for(const [v,t]of [['s','Bas'],['sw','Avant gauche'],['w','Gauche'],['nw','Arrière gauche'],['n','Haut'],['ne','Arrière droite'],['e','Droite'],['se','Avant droite']]){const o=document.createElement('option');o.value=v;o.textContent=t;q('[data-direction]').append(o);}
 let item,cfg,image=null,iconImage=null,mode='adjust',selected=-1,drag=null,token=0,dirty=false;
 function rect(){const zoom=Number(q('[data-zoom]').value),scale=Math.min(560/item.width,420/item.height)*zoom;return {x:430-item.width*scale/2,y:390-item.height*scale/2,w:item.width*scale,h:item.height*scale};}
 function at(p){const b=rect();return [b.x+p[0]*b.w,b.y+p[1]*b.h];}
 function point(e){const b=canvas.getBoundingClientRect(),r=rect();return [( (e.clientX-b.left)*canvas.width/b.width-r.x)/r.w,((e.clientY-b.top)*canvas.height/b.height-r.y)/r.h].map(v=>Math.max(-2,Math.min(3,v)));}
 function draw(){if(!item)return;const b=rect();g.clearRect(0,0,860,650);g.fillStyle='#edf0df';g.fillRect(0,0,860,650);if(image)g.drawImage(image,b.x,b.y,b.w,b.h);else{g.strokeStyle='#adb59a';g.strokeRect(b.x,b.y,b.w,b.h);g.fillStyle='#445340';g.fillText('Image indisponible pour ce niveau / cette orientation',200,70);}
 g.beginPath();cfg.points.forEach((p,n)=>n?g.lineTo(...at(p)):g.moveTo(...at(p)));if(cfg.points.length>=3)g.closePath();g.strokeStyle='#bc572f';g.lineWidth=3;g.stroke();cfg.points.forEach((p,n)=>{g.beginPath();g.arc(...at(p),n===selected?7:5,0,Math.PI*2);g.fillStyle=n===selected?'#335740':'#fff';g.fill();g.stroke();});
 const [x,y]=at(cfg.anchor);g.font='600 19px system-ui';const text=q('[data-name]').value,w=g.measureText(text).width+24;g.fillStyle='#fffaf0';g.fillRect(x-w/2,y-25,w,30);g.fillStyle='#314934';g.textAlign='center';g.fillText(text,x,y-4);if(iconImage)g.drawImage(iconImage,x-18,y-67,36,36);else{g.font='30px system-ui';g.fillText(cfg.icon,x,y-34);}g.textAlign='left';
 }
 async function load(){const seq=++token,c=types.find(c=>c.id===q('[data-type]').value);item={...c,type:c.id,level:Number(q('[data-level]').value),direction:q('[data-direction]').value};cfg=C().clone(config(scene,item));q('[data-name]').value=c.name;q('[data-icon]').value=cfg.icon;image=null;iconImage=null;selected=-1;mode='adjust';dirty=false;status.textContent='';draw();
 try{const src=C().itemSources(scene,item).base;if(src){const im=await root.CannelleWorkshop.loadImage(src);if(seq!==token||!d.isConnected)return;image=im;}}catch{status.textContent='Image indisponible : importe-la dans Bâtiments & décors.';}
 if(cfg.image){const im=new Image();im.onload=()=>{if(seq===token&&d.isConnected){iconImage=im;draw();}};im.src=cfg.image;}draw();}
 function apply(){if(!validate(cfg)){status.textContent='Trace au moins 3 points, sans croisement, avant d’appliquer.';return false;}const name=q('[data-name]').value.trim();if(!name){status.textContent='Donne un nom au bâtiment.';return false;}if(done(key(item),C().clone(cfg),item.type,name)===false){status.textContent='Enregistrement impossible : vérifie les réglages.';return false;}scene.buildingHotspots??={};scene.buildingHotspots[key(item)]=C().clone(cfg);types.find(c=>c.id===item.type).name=name;for(const i of scene.items)if(i.type===item.type)i.name=name;for(const o of q('[data-type]').options)if(o.value===item.type)o.textContent=name;dirty=false;status.textContent='Appliqué. Pense à Enregistrer et publier pour ton site.';return true;}
 for(const el of d.querySelectorAll('[data-type],[data-level],[data-direction]'))el.onchange=()=>{if(dirty&&!apply()){q('[data-type]').value=item.type;q('[data-level]').value=item.level;q('[data-direction]').value=item.direction;return;}load();};
 q('[data-name]').oninput=()=>{dirty=true;draw();};q('[data-icon]').oninput=e=>{cfg.icon=e.target.value;dirty=true;draw();};q('[data-zoom]').oninput=draw;
 q('[data-image]').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>500000){status.textContent='Choisis une image PNG, WebP ou JPEG de moins de 500 Ko.';return;}const seq=token;const data=await new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.onerror=reject;fr.readAsDataURL(file);});if(seq!==token)return;const im=new Image();im.onload=()=>{if(seq!==token)return;cfg.image=data;iconImage=im;dirty=true;draw();};im.onerror=()=>status.textContent='Image illisible.';im.src=data;}catch{status.textContent='Impossible de lire cette image.';}};
 q('[data-clear-image]').onclick=()=>{cfg.image='';iconImage=null;dirty=true;draw();};
 for(const b of d.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;selected=-1;if(mode==='trace'){cfg.points=[];dirty=true;}status.textContent=mode==='trace'?'Clique pour ajouter les points (3 minimum), puis passe à Déplacer les points.':mode==='icon'?'Clique ou glisse pour placer l’icône et le nom.':'Glisse un point pour l’ajuster.';draw();};
 q('[data-back]').onclick=()=>{cfg.points.pop();selected=-1;dirty=true;draw();};q('[data-delete]').onclick=()=>{if(selected>=0){cfg.points.splice(selected,1);selected=-1;dirty=true;draw();}};q('[data-reset]').onclick=()=>{cfg.points=[[0,0],[1,0],[1,1],[0,1]];dirty=true;draw();};
 canvas.onpointerdown=e=>{e.preventDefault();canvas.setPointerCapture(e.pointerId);const p=point(e);if(mode==='icon'){cfg.anchor=p;drag='icon';dirty=true;}else if(mode==='trace'){if(cfg.points.length<64)cfg.points.push(p);dirty=true;}else{const xy=at(p);selected=cfg.points.findIndex(v=>Math.hypot(...at(v).map((n,i)=>n-xy[i]))<14);drag=selected>=0?selected:null;}draw();};canvas.onpointermove=e=>{if(drag===null)return;const p=point(e);if(drag==='icon')cfg.anchor=p;else cfg.points[drag]=p;dirty=true;draw();};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 q('[data-apply]').onclick=()=>{if(apply())draw();};
 q('[data-close]').onclick=()=>{if(!dirty||apply())d.close();};d.oncancel=e=>{if(dirty&&!apply())e.preventDefault();};d.onclose=()=>{token++;d.remove();};document.body.append(d);d.showModal();load();
}
function install(){const core=C(),base=core.validate;core.validate=raw=>{const result=base(raw),all=result.buildingHotspots;if(all!==undefined){if(!all||typeof all!=='object'||Array.isArray(all)||Object.keys(all).length>2000||Object.values(all).some(v=>!validate(v)))throw Error('Projet invalide : contours de survol');}return result;};}
root.CannelleBuildingUI={key,config,points,hit,validate,mount,editor,install};
})(window);

/* Atelier et intégration : un même modèle pour l'accueil et tous les modules. */
(async function(){
  'use strict';
  const moduleBase=document.currentScript?.src||location.href;
  try{for(const [globalName,file] of [['CannelleProgression','land-progression.js'],['CannelleProgressionUI','land-progression-ui.js'],['CannelleLaboratory','land-laboratory.js'],['CannelleLaboratoryUI','land-laboratory-ui.js']])if(!window[globalName])await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL(file,moduleBase).href;script.onload=resolve;script.onerror=()=>reject(Error('Fichier manquant : '+file));document.head.append(script);});}catch(error){const warning=document.createElement('p');warning.setAttribute('role','alert');warning.textContent='Cannelle World : '+error.message+'. Recopie tous les fichiers du pack.';(document.getElementById('land-standalone')||document.body).prepend(warning);return;}

  window.CannelleBuildingUI.install();
  const C=window.CannelleLandCore,R=window.CannelleLandRenderer,W=window.CannelleWorkshop,CareUI=window.CannelleCareUI,TownUI=window.CannelleTownUI;
  if(!C||!R)return;
  const isAuthor=!!document.getElementById('land-standalone');
  let homePlacement=null,placementRequest=0,buildingOverlay=null;
  const restPoses={idle:'debout',sit:'assise',lie:'allongée'};
  const singlePosePath=path=>/^dog\.sheets\.(idle|sit|lie|sitDown|lieDown)$/.test(path);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid=()=>crypto.randomUUID?crypto.randomUUID():'land-'+Date.now()+'-'+Math.random().toString(36).slice(2);
  let scene=C.defaults(),db=null,saveTimer,savedMessage='Projet prêt',studio=null,editor=null,home=null,homeRenderer=null;
  let dogTab='animations',animationGroup='move';let selected=null,moduleKey='ready',tool='select',draft=[],draftCursor=null,pendingType=null,paused=false,linkFrom=null,anchorIndex=0,vertexIndex=0;
  let diagnostic=null,exporting=false,placementImage=null,draftAnchors={},dockPreview=null,pathProblem=null;
  let history=[],future=[],savePromise=Promise.resolve(),lastFocus=null,oldOverflow='';
  try{if(window.CANNELLE_LAND_SCENE)scene=C.validate(window.CANNELLE_LAND_SCENE);}catch(e){savedMessage=e.message;}
  try{
    if(isAuthor||new URLSearchParams(location.search).get('preview')==='1'){
    db=await new Promise((resolve,reject)=>{const q=indexedDB.open('cannelle-land-atelier',1);q.onupgradeneeded=()=>q.result.createObjectStore('projects');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
    const saved=await new Promise((resolve,reject)=>{const q=db.transaction('projects').objectStore('projects').get(isAuthor?'draft':'published');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
    if(saved){scene=C.validate(saved);savedMessage='Brouillon restauré';}
    }
  }catch(e){savedMessage='Sauvegarde locale indisponible ou brouillon invalide. Exporte ton projet.';}
  if(!isAuthor)scene.economy.enabled=true;
  function message(t){savedMessage=t;const el=studio?.querySelector('[role=status]');if(el)el.textContent=t;}
  function persist(){
    if(!isAuthor)return Promise.resolve(false);
    if(!db){message('En mémoire seulement — exporte ton projet JSON.');return Promise.resolve(false);}
    const snapshot=C.clone(scene);
    savePromise=savePromise.catch(()=>{}).then(()=>new Promise(resolve=>{
      try{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'draft');tx.oncomplete=()=>{message('Enregistré sur cet appareil · '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));resolve(true);};tx.onabort=tx.onerror=()=>{message('Stockage plein ou indisponible — exporte ton projet.');resolve(false);};}catch(e){message('Sauvegarde impossible — exporte ton projet.');resolve(false);}
    }));return savePromise;
  }
  function publishPreview(snapshot){
    if(!db)return Promise.reject(new Error('Stockage local indisponible. Exporte land-scene.js pour tester sur le site.'));
    const copy=C.clone(snapshot);copy.economy.enabled=true;
    return new Promise((resolve,reject)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(copy,'published');tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||new Error('Copie locale impossible'));});
  }
  function changed(){diagnostic=null;CareUI.save(homeRenderer);clearTimeout(saveTimer);saveTimer=setTimeout(persist,450);editor?.resetDog();homeRenderer?.resetDog();renderHomeLinks();}
  function remember(stack,snapshot){stack.push(snapshot);while(stack.length>15)stack.shift();}
  function checkEditedPaths(before){for(const p of scene.paths){const old=before.paths.find(v=>v.id===p.id);if(!p.axisLocked||old&&JSON.stringify(old.points)===JSON.stringify(p.points))continue;const issue=C.pathIssue(scene,p.points);if(issue){pathProblem=issue;throw Error(C.pathIssueMessage(issue));}}}
  function transact(fn,{replace=false}={}){const prev=C.clone(scene);try{fn(scene);if(!replace)for(const i of scene.items){const old=prev.items.find(v=>v.id===i.id);if(old&&['width','height','footW','footH'].some(k=>old[k]!==i[k])){const cat=scene.catalog.find(c=>c.id===i.type);for(const k of ['width','height','footW','footH'])cat[k]=i[k];if(!i.collision)i.collision=C.clone(C.collisionShape(['width','height'].some(k=>old[k]!==i[k])?old:i));C.copyGeometry(i,cat);}}if(!replace)checkEditedPaths(prev);if(!replace)window.CannelleLife?.syncAttached(scene,prev);scene=C.validate(scene);remember(history,prev);future=[];changed();inspect();return true;}catch(e){scene=prev;message(e.message);inspect();return false;}}
  function undo(redo=false){const from=redo?future:history,to=redo?history:future;if(!from.length)return;remember(to,C.clone(scene));scene=from.pop();selected=null;draft=[];changed();inspect();message(redo?'Modification rétablie':'Modification annulée');}
  const pathGet=(p)=>p.split('.').reduce((o,k)=>o?.[k],scene);
  function pathSet(p,v){const keys=p.split('.'),last=keys.pop();let o=scene;for(const key of keys){if(['__proto__','constructor','prototype'].includes(key)||['__proto__','constructor','prototype'].includes(last))throw new Error('Champ interdit');o=o[key];}o[last]=v;}
  function field(label,path,type='number',min,max,step=1){const shadowDefaults={shadowX:0,shadowY:0,shadowAngle:-140,shadowLength:.45,shadowStrength:.28,shadowBlur:2};const value=pathGet(path)??shadowDefaults[path.split('.').at(-1)]??(path.endsWith('.aspect')?1:path.endsWith('.angle')?0:path.endsWith('.name')?'Lumière':'');return `<label class="ld-field">${esc(label)}<input data-field="${esc(path)}" type="${type}" value="${esc(value)}" ${min!==undefined?`min="${min}"`:''} ${max!==undefined?`max="${max}"`:''} step="${step}"></label>`;}
  function choice(label,path,options){return `<label class="ld-field">${esc(label)}<select data-field="${esc(path)}">${options.map(([v,t])=>`<option value="${esc(v)}" ${String(v)===String(pathGet(path)??(path.endsWith('.kind')?'halo':''))?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;}
  function upload(label,path){const exists=!!pathGet(path),anim=/^(dog|animals\.\d+)\.sheets\./.test(path);return `<div class="ld-upload"><span>${esc(label)}<small style="display:block;color:#a5b9ad">${exists?'Image chargée':'Image à fournir'}</small></span><button data-upload="${esc(path)}">${exists?'Remplacer':'Importer'}</button>${exists?`<button class="ld-clear" data-clear="${esc(path)}" aria-label="Retirer ${esc(label)}">×</button>`:''}</div>${anim?`<div class="ld-animation-tools"><button data-strips="${esc(path)}">${C.frontOnly(path.split('.').pop())?'Importer les poses de face':['scratchSit','carry'].includes(path.split('.').pop())?'Assembler S / O / N / E':'Assembler 8 directions'}</button>${exists?`<button data-animation-preview="${esc(path)}">Vérifier l’animation</button>`:''}</div>`:''}`;}
  const button=(label,action,extra='')=>`<button data-action="${action}" ${extra}>${label}</button>`;
  const hint=t=>`<p>${t}</p>`;
  function current(){if(!selected)return null;return selected.collection==='nodes'?scene.dog.nodes.find(x=>x.id===selected.id):scene[selected.collection]?.find(x=>x.id===selected.id);}
  function prefix(){if(!selected)return '';const xs=selected.collection==='nodes'?scene.dog.nodes:scene[selected.collection];return (selected.collection==='nodes'?'dog.nodes':selected.collection)+'.'+xs.findIndex(x=>x.id===selected.id);}
  function list(collection){const xs=collection==='nodes'?scene.dog.nodes:scene[collection];return `<div class="ld-list">${xs.map((x,i)=>`<button data-select="${collection}" data-id="${esc(x.id)}" class="${selected?.id===x.id?'selected':''}">${esc(x.name||((collection==='lights'?'Lumière':'Fumée')+' '+(i+1)))}</button>`).join('')}</div>`;}
  let pendingLight={kind:'ground',radius:55,power:.7,color:'#ffd28b',aspect:.35,angle:0};
  const lightColors=[['Or chaud','#ffd28b'],['Blanc doux','#fff2dd'],['Bleu glacier','#83caff'],['Turquoise','#69f0db'],['Rose néon','#ff78c9'],['Violet','#b89bff'],['Rouge','#ff7777'],['Vert','#a5ed8c']];
  function inspect(){
    if(!studio)return;
    studio.querySelectorAll('[data-module]').forEach(b=>b.classList.toggle('active',b.dataset.module===moduleKey));
    const panel=studio.querySelector('.ld-inspector'),item=current(),pre=prefix();let html='';
    const remove=item?button('Supprimer la sélection','delete','class="ld-danger"'):'';
    if(moduleKey==='publish'){html='<h2>Enregistrer et publier</h2>'+hint('Le projet JSON conserve les positions exactes, les routes et tous tes réglages. Les images importées restent incluses ; celles du site gardent leurs références. Choisis la copie avec images pour un projet autonome.')+'<div class="ld-settings-grid"><section class="ld-animation-card"><h3>Sauvegarder</h3>'+button('Enregistrer le brouillon','save')+button('Télécharger mon projet JSON','export-json')+button('Télécharger avec les images','export-json-images')+button('Restaurer un projet','import-json')+'</section><section class="ld-animation-card"><h3>Mettre sur l’accueil</h3>'+button('Voir l’accueil final','public-preview')+button('Vérifier le projet','audit')+button('Exporter land-scene.js','export-js')+'</section></div>';}else if(moduleKey==='ready'){
      const issues=diagnostic||W.audit(scene),errors=issues.filter(i=>i.level==='error').length;
      html='<h2>Préparer mon monde</h2>'+hint('Tout se règle ici. Commence par les images et les lieux, puis vérifie la promenade et les ambiances.')+'<div class="ld-card"><b>'+ (errors?errors+' point(s) à compléter':'Aucun blocage détecté')+'</b><small>'+scene.items.length+' lieux · '+scene.dog.nodes.length+' destinations · '+W.assets(scene).length+' images renseignées</small></div>'+button('Vérifier toutes les images','audit','class="ld-primary"')+button('Importer un lot d’images','bulk-images')+button('Tutoriel pas à pas','help')+button('Les prompts à copier','life-prompts')+'<h3>À vérifier</h3>'+issues.map(i=>'<button class="ld-check '+(i.level==='error'?'ld-danger':'')+'" data-module="'+esc(i.module)+'">'+(i.level==='error'?'À compléter · ':'Conseil · ')+esc(i.text)+'</button>').join('')+hint('Les conseils n’empêchent pas l’export. Les erreurs doivent être corrigées avant de publier. Le projet JSON reste exportable à tout moment pour garder ton travail.');
    }else if(moduleKey==='contours'){
      html='<h2>Éditeur de contours</h2>'+hint('Définis les silhouettes de survol et place les noms et icônes au-dessus des bâtiments, pour chaque niveau et orientation.')+button('Ouvrir l’éditeur de contours','building-contours','class="ld-primary"');
    }else if(moduleKey==='care'){
      html='<h2>Les moments avec Cannelle</h2>'+hint('Un clic sur un animal le fait patienter, puis il reprend sa route au même endroit. Les essais de l’atelier utilisent 100 Nuggets fictifs.')+'<label class="ld-field"><input type="checkbox" data-field="care.enabled" '+(scene.care.enabled?'checked':'')+'>Activer les interactions</label><label class="ld-field"><input type="checkbox" data-field="care.needs" '+(scene.care.needs?'checked':'')+'>Faim et humeur évolutives</label>'+field('Prix d’un repas (Nuggets)','care.feedCost','number',0,1000)+field('Délai entre les repas (s)','care.feedCooldown','number',10,3600)+field('Pause au clic (s)','care.attentionSeconds','number',5,120)+button('Tester avec Cannelle','care-open','class="ld-primary"')+hint('Repas, eau gratuite, caresses, jeu et repos. Les besoins et les souvenirs sont conservés dans le navigateur du visiteur. Aucune dégradation pendant son absence.')+upload('Manger (facultatif)','dog.sheets.eat')+upload('Caresse (facultatif)','dog.sheets.pet');
    }else if(moduleKey==='economy'){
      html='<h2>Construction & Nuggets</h2>'+hint('La boutique est accessible sur l’accueil final : bâtiments, décorations et améliorations en Nuggets. La progression reste propre à ce navigateur.')+hint('Importe les images dans Bâtiments et règle les prix par niveau. Les visiteurs peuvent placer leurs achats. Pour imposer un emplacement, place toi-même un bâtiment puis décoche « Construit au départ ».')+button('Régler les bâtiments','go-buildings')+button('Voir l’accueil final','public-preview')+window.CannelleProgressionUI.editorPanel({scene,field,upload,button});
    }else if(moduleKey==='preview'){
      html='<h2>Le monde prend vie</h2>'+hint('Clique sur Cannelle pour interagir. Les dépenses de cet aperçu sont fictives.')+button('Un moment avec Cannelle','care-open')+button(paused?'Reprendre les animations':'Mettre en pause','pause-world')+button('Vérifier avant publication','audit')+'<div data-life-status class="ld-empty"></div>';
    }else if(moduleKey==='terrain'){
      html='<h2>Le terrain</h2>'+hint('Une toile commune pour toute la ville. Remplace la référence par la même image sans chemins.')+
        `<div class="ld-card"><b>${scene.width} × ${scene.height} pixels</b><small>Coordonnées natives conservées à tous les niveaux de zoom.</small></div>`+
        upload('Jour','terrain.day')+upload('Coucher de soleil','terrain.sunset')+upload('Nuit','terrain.night')+upload('Ciel couvert (facultatif)','terrain.cloudy')+
        `<label class="ld-field"><input type="checkbox" data-field="pixelated" ${scene.pixelated?'checked':''}>Préserver les pixels, sans lissage</label>`+
        '<h3>Intégration des bâtiments et décors</h3>'+
        `<label class="ld-field"><input type="checkbox" data-field="appearance.contactShadows" ${scene.appearance.contactShadows?'checked':''}>Ombres automatiques au sol</label>`+
        field('Intensité des ombres (0 à 0,6)','appearance.shadowOpacity','number',0,.6,.01)+
        `<label class="ld-field"><input type="checkbox" data-field="appearance.harmonize" ${scene.appearance.harmonize?'checked':''}>Harmoniser la lumière et les couleurs</label>`+
        field('Intensité de l’harmonisation (0 à 1)','appearance.strength','number',0,1,.05)+
        field('Douceur des bâtiments (0 = netteté d’origine)','appearance.buildingSoftness','number',0,1.5,.05)+
        hint('La douceur atténue les contours et les petits détails pour mieux accorder les bâtiments au paysage. Les images originales sont conservées. Les ombres restent au contact du sol. Mets la douceur à 0 pour comparer.')+
        '<h3>Un projet qui voyage</h3>'+button('Exporter le projet JSON','export-json')+button('Importer un lot d’images','bulk-images')+button('Importer un projet','import-json')+button('Recharger la scène publiée','load-published')+
        hint('Le terrain accepte différentes résolutions aux mêmes proportions (tolérance 0,5 %). Le JSON conserve les coordonnées exactes et les références aux images du site. La copie avec images est disponible dans Enregistrer et publier.')+
        button('Guide des images et de l’atelier','guide');
    }else if(moduleKey==='buildings'){
      html='<h2>Bâtiments & décors</h2>'+hint('Choisis un élément, importe son image, puis place-le sur le terrain. Son emprise au sol empêche les collisions.')+
        `<label class="ld-field">Catalogue<select id="ld-catalog">${[['building','Bâtiments'],['decoration','Décorations'],['food','Nourriture']].map(([kind,label])=>`<optgroup label="${label}">${scene.catalog.filter(c=>c.category===kind).map(c=>`<option value="${esc(c.id)}" ${pendingType===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
      const cat=scene.catalog.find(c=>c.id===(pendingType||scene.catalog[0].id)),idx=scene.catalog.indexOf(cat);
      if(cat){html+=Array.from({length:cat.maxLevel||3},(_,n)=>upload(cat.directional?'Image de repli (facultative)':'Niveau '+(n+1),`catalog.${idx}.levels.${n}`)).join('')+button('＋ Placer sur la carte','place','class="ld-primary"')+button('＋ Nouveau décor','new-decoration');}
      html+=list('items');
      if(item&&selected.collection==='items'){
        html+=button('Régler taille, contour et entrée','building-editor','class="ld-primary"')+`<label class="ld-field"><input type="checkbox" data-field="${pre}.contactShadow" ${item.contactShadow!==false?'checked':''}>Ombre automatique pour cet élément</label>`+'<h3>'+esc(item.name)+'</h3>'+field('Nom',pre+'.name','text')+'<div class="ld-grid">'+field('Position X',pre+'.x','number',0,scene.width)+field('Position Y (pieds)',pre+'.y','number',0,scene.height)+field('Largeur image',pre+'.width','number',1,2000)+field('Hauteur image',pre+'.height','number',1,2000)+(item.collision?'':field('Emprise largeur',pre+'.footW','number',1,2000)+field('Emprise profondeur',pre+'.footH','number',1,2000))+'</div>'+choice('Niveau visuel',pre+'.level',[[1,'Niveau 1'],[2,'Niveau 2'],[3,'Niveau 3']].filter(([n])=>n<=(scene.catalog.find(c=>c.id===item.type)?.maxLevel||3)).map(([n,l])=>[String(n),l]))+'<label class="ld-field"><input type="checkbox" data-field="'+pre+'.startBuilt" '+(item.startBuilt?'checked':'')+'>Construit au départ dans Ma ville</label>'+button('Dupliquer','duplicate')+remove;
        html+='<h3>Ombre portée</h3>'+button(tool==='shadow'?'✓ Terminer le placement':'✥ Placer l’ombre sur la carte','place-shadow','class="ld-primary"')+button('Recentrer l’ombre','reset-shadow')+hint('En mode placement : glisse le disque bleu pour déplacer l’ombre, le disque doré pour son angle et sa longueur. Clique ailleurs sur le terrain pour y poser sa base. Les boutons Annuler/Rétablir restent disponibles.')+hint('Ajuste le décalage X/Y pour placer l’ombre au pied du bâtiment. L’angle et la longueur orientent sa projection. Ces réglages sont conservés dans le projet exporté.')+'<div class="ld-grid">'+field('Décalage X',pre+'.shadowX','number',-300,300)+field('Décalage Y',pre+'.shadowY','number',-300,300)+field('Angle (°)',pre+'.shadowAngle','number',-180,180)+field('Longueur (× hauteur)',pre+'.shadowLength','number',.05,2,.05)+field('Opacité',pre+'.shadowStrength','number',0,.65,.01)+field('Flou',pre+'.shadowBlur','number',0,12,.5)+'</div>';
      }else html+=hint('Les images manquantes ne sont pas remplacées par des dessins provisoires. La rubrique du site reste accessible dans sa navigation.');
    }else if(moduleKey==='zones'){
      html='<h2>Les limites</h2>'+hint('Trace tes contours point par point. La fermeture reste manuelle. Après validation, glisse les petits sommets pour affiner.')+
        `<label class="ld-field">Type de la nouvelle zone<select id="ld-zone-kind"><option value="roam">Territoire autorisé à Cannelle</option><option value="blocked">Interdite : construction et Cannelle</option><option value="buildable">Constructible</option><option value="water">Eau · bateaux uniquement</option><option value="walkblocked">Interdite à Cannelle seulement</option><option value="road">Réservée aux chemins</option><option value="bounce">Rebond de la balle (la balle rebondit sur ses bords)</option><option value="pass">Passage de la balle (la balle traverse, même un bâtiment)</option></select></label>`+button('＋ Dessiner un contour','draw-zone','class="ld-primary"')+list('zones');
      if(item&&selected.collection==='zones')html+=field('Nom',pre+'.name','text')+choice('Rôle',pre+'.kind',[['roam','Territoire autorisé à Cannelle'],['blocked','Interdite à tous'],['buildable','Constructible'],['water','Eau · bateaux uniquement'],['walkblocked','Interdite à Cannelle'],['road','Réservée aux chemins'],['bounce','Rebond de la balle'],['pass','Passage de la balle']])+choice('Réserver à un type',pre+'.onlyType',[['','Tous les types'],...scene.catalog.map(c=>[c.id,c.name])])+hint(item.points.length+' points. Les contrôles portent sur toute l’emprise au sol, pas seulement son centre.')+remove;
      html+=hint('Trace un territoire autorisé autour de la plaine : Cannelle reste dedans. Les zones interdites et les bâtiments restent des obstacles. Plusieurs territoires séparés ne sont pas franchissables entre eux.');
      html+=hint('Les contours fournis sont une ébauche. Pour un pont, découpe une ouverture dans la zone rivière et relie les deux rives.');
    }else if(moduleKey==='paths'){
      html='<h2>Les chemins</h2>'+hint('Chaque segment suit une des huit directions de Cannelle : horizontal, vertical ou diagonale à 45°. Clique pour placer un virage, puis termine. Le tracé reste indépendant du fond.')+button('＋ Tracer un chemin','draw-path','class="ld-primary"')+list('paths');
      if(item&&selected.collection==='paths'&&!item.axisLocked)html+=hint('Ancien tracé libre : aligne-le pour utiliser les huit directions. Les points existants seront conservés, avec des virages ajoutés si nécessaire.')+button('Aligner sur les 8 directions','align-path');
      if(item?.axisLocked&&selected.collection==='paths')html+=hint('Déplacer un sommet recale la suite du chemin pour conserver ses angles. Ajouter un sommet le place sur le segment. Retirer un sommet est possible si les segments restants respectent les huit axes.');
      if(item?.anchors&&selected.collection==='paths')html+=hint('Ce chemin suit les entrées de ses bâtiments. Un déplacement impossible est refusé pour éviter de traverser un obstacle.')+button('Détacher des bâtiments','detach-path');
      if(item&&selected.collection==='paths')html+=field('Nom',pre+'.name','text')+field('Largeur',pre+'.width','number',1,100)+field('Couleur',pre+'.color','color')+field('Texture (0 = lisse, 1 = marquée)',pre+'.texture','range',0,1,.05)+remove;
      html+=hint('Les contours au sol sont visibles pendant le tracé. Un passage bloqué devient rouge et indique le nom du bâtiment ou de la zone concernée. Survole le carré d’entrée ou la base du bâtiment pour t’y raccorder. Plusieurs chemins peuvent rejoindre la même entrée. Clique près d’un chemin existant pour créer une jonction ; les croisements deviennent des intersections. Règle d’abord chaque contour et entrée dans Bâtiments & décors. Les sentiers se fondent dans l’herbe et leurs virages sont arrondis. Les points du tracé guident toujours Cannelle selon ses huit directions. La texture reste fixe pendant le zoom.');
      html+=hint('Les animaux en promenade libre détectent ces chemins automatiquement. Aucune liaison ni trajectoire à créer. Ils peuvent aussi emprunter la prairie autorisée.');
    }else if(moduleKey==='dog'){
      html='<h2>Cannelle</h2>'+'<label class="ld-field"><input type="checkbox" data-field="dog.enabled" '+(scene.dog.enabled?'checked':'')+'>Afficher Cannelle</label>'+hint('Uniquement tes images PNG ou WebP. 8 directions en lignes, les étapes de chaque mouvement en colonnes.')+
        '<h3>Planches d’animation</h3>'+['walk','idle','sit','lie','sitDown','lieDown'].map((k,i)=>upload(['Marche','Attente debout','Assis','Allongé','S’asseoir / se relever','S’allonger / se relever'][i],'dog.sheets.'+k)+(C.transitionPose(k)?hint('Une seule pose intermédiaire par direction. La lecture réutilise Debout → Intermédiaire → '+(k==='sitDown'?'Assis':'Allongé')+', puis le chemin inverse pour se relever. Utilise « Assembler 8 directions » pour importer les huit images carrées.'+(scene.dog.frames[k]>1&&scene.dog.sheets[k]?' L’ancienne planche reste active jusqu’à son remplacement.':''))+field('Étapes / seconde','dog.rates.'+k,'number',1,30):restPoses[k]?hint('Une seule pose '+restPoses[k]+' par direction suffit. Clique sur « Assembler 8 directions » et importe une image carrée pour chaque orientation.'+(scene.dog.frames[k]>1&&scene.dog.sheets[k]?' Ta planche animée existante reste utilisable jusqu’à son remplacement.':'')):'<div class="ld-grid">'+field('Images / direction','dog.frames.'+k,'number',1,32)+field('Images / seconde','dog.rates.'+k,'number',1,30)+'</div>')).join('')+
        '<div class="ld-grid">'+field('Case source (px)','dog.frame','number',16,1024)+field('Taille affichée','dog.size','number',8,500)+field('Vitesse (px/s)','dog.speed','number',1,300)+field('Ancrage X','dog.anchorX','number',0,1,.01)+field('Ancrage pieds Y','dog.anchorY','number',0,1,.01)+'</div>'+
        '<h3>Destinations</h3>'+button('＋ Ajouter un point','add-node','class="ld-primary"')+button('Relier deux points','link-nodes')+list('nodes');
      if(item&&selected.collection==='nodes')html+=field('Nom',pre+'.name','text')+'<div class="ld-grid">'+field('X',pre+'.x','number',0,scene.width)+field('Y',pre+'.y','number',0,scene.height)+'</div>'+choice('Pose à l’arrivée',pre+'.pose',[['idle','Debout'],['sit','Assis'],['lie','Allongé']])+field('Pause (secondes)',pre+'.pause','number',0,120)+button('Retirer ses liaisons','unlink-node')+remove;
      html+=hint('Les liaisons rouges sont bloquées par une zone ou un bâtiment. Cannelle ne les emprunte pas. Son point au sol détermine s’il passe devant ou derrière un bâtiment.');
    }else if(moduleKey==='time'){
      html='<h2>Du jour à la nuit</h2>'+hint('Vraies images superposées avec fondu. Sans variante importée, le terrain reste sur une image disponible.')+
        choice('Horloge','time.mode',[['manual','Heure de test'],['real','Heure locale du visiteur'],['cycle','Cycle accéléré']])+field('Heure de départ / test','time.hour','range',0,23.99,.05)+`<div class="ld-badge">${Math.floor(scene.time.hour)} h ${String(Math.floor(scene.time.hour%1*60)).padStart(2,'0')}</div>`+field('Durée du cycle (secondes)','time.secondsPerDay','number',15,3600)+
        upload('Jour','terrain.day')+upload('Coucher de soleil','terrain.sunset')+upload('Nuit','terrain.night')+
        hint('6–8 h : aube · 8–17 h : jour · 17–19 h : coucher · 19–21 h : crépuscule · 21–6 h : nuit. Les bâtiments peuvent recevoir leur propre variante nocturne.');
    }else if(moduleKey==='wheel'){
      html='<h2>La grande roue</h2>'+hint('Place d’abord « Grande roue » dans Bâtiments. Le socle reste fixe, la roue tourne et chaque nacelle garde sa verticale.')+
        button('Éditer et animer la roue','wheel-editor','class="ld-primary"')+upload('Socle fixe','wheel.base')+upload('Cercle seul, sans nacelles','wheel.rim')+upload('Une nacelle','wheel.cabin')+
        '<h3>Éclairage de nuit</h3>'+upload('Socle de nuit','wheel.nightBase')+upload('Cercle de nuit','wheel.nightRim')+upload('Nacelle de nuit','wheel.nightCabin')+
        '<div class="ld-grid">'+field('Centre X / socle','wheel.cx','number',-1000,1000)+field('Centre Y / sol','wheel.cy','number',-1000,1000)+field('Diamètre','wheel.diameter','number',20,1000)+field('Rotation (s)','wheel.duration','number',4,180)+field('Perspective verticale (1 = face)','wheel.projection','number',.65,1,.01)+field('Orientation latérale (degrés)','wheel.yaw','number',-45,45,1)+field('Nacelle largeur','wheel.cabinW','number',1,200)+field('Nacelle hauteur','wheel.cabinH','number',1,200)+field('Pivot nacelle X','wheel.pivotX','number',0,1,.01)+field('Pivot nacelle Y','wheel.pivotY','number',0,1,.01)+'</div>'+
        `<h3>Points d’accroche</h3><label class="ld-field">Nacelle<select id="ld-anchor">${scene.wheel.anchors.map((a,i)=>`<option value="${i}" ${anchorIndex===i?'selected':''}>Nacelle ${i+1}</option>`).join('')}</select></label>`;
      if(scene.wheel.anchors[anchorIndex])html+='<div class="ld-grid">'+field('Accroche X',`wheel.anchors.${anchorIndex}.x`,'number',-1000,1000,.1)+field('Accroche Y',`wheel.anchors.${anchorIndex}.y`,'number',-1000,1000,.1)+'</div>';
      html+=button('＋ Nacelle','add-anchor')+button('− Nacelle','remove-anchor')+hint('La rotation est figée dans ce module pour régler les ancrages. « Aperçu » permet de tester toute la scène. Glisse les petits points sur la roue pour ajuster chaque accroche.');
    }else if(moduleKey==='lights'){
      const active=item&&selected.collection==='lights'?item:pendingLight;
      html='<h2>Lumières & reflets</h2>'+hint('Place un reflet sur la carte, puis déplace-le par glisser-déposer. Les couleurs apparaissent progressivement la nuit.')+
        button(editor?.previewHour===23?'✓ Aperçu de nuit actif':'Voir en pleine nuit','light-night','aria-pressed="'+(editor?.previewHour===23)+'" class="ld-primary"')+
        hint('Cet aperçu ne change pas l’heure du jeu.')+
        '<label class="ld-field"><input type="checkbox" data-light-automatic '+(scene.nightLighting?.automatic!==false?'checked':'')+'>Reflets automatiques des bâtiments</label>'+
        '<div class="ld-light-add">'+button('＋ Reflet au sol','add-ground')+button('＋ Reflet sur l’eau','add-water')+button('＋ Halo lumineux','add-light')+'</div>'+
        '<h3>Couleur '+(active===item?'de la sélection':'du prochain reflet')+'</h3><div class="ld-light-palette">'+lightColors.map(([name,color])=>'<button type="button" data-light-swatch="'+color+'" aria-label="'+name+'" aria-pressed="'+(active.color===color)+'" title="'+name+'" style="--swatch:'+color+'"><span></span></button>').join('')+'</div>';
      if(active===item){
        html+=field('Couleur personnalisée',pre+'.color','color')+field('Nom',pre+'.name','text')+choice('Type',pre+'.kind',[['halo','Halo lumineux'],['ground','Reflet au sol'],['water','Reflet sur l’eau']])+
        '<div class="ld-grid">'+field('X',pre+'.x','number',0,scene.width)+field('Y',pre+'.y','number',0,scene.height)+field('Rayon',pre+'.radius','number',1,300)+field('Intensité',pre+'.power','range',0,1,.05)+field('Étirement vertical',pre+'.aspect','number',.05,3,.05)+field('Rotation (°)',pre+'.angle','number',-180,180,5)+'</div>'+button('Dupliquer ce reflet','duplicate-light')+remove;
      }else html+='<label class="ld-field">Couleur personnalisée<input type="color" data-light-next-color value="'+pendingLight.color+'"></label>';
      html+='<h3>Mes lumières</h3>'+list('lights');
    }else if(moduleKey==='smoke'){
      html='<h2>La fumée</h2>'+hint('La fumée est dessinée automatiquement : place simplement le point de sortie sur la cheminée. Les volutes montent, se tordent au vent et s’effacent toutes seules.')+button('＋ Placer une cheminée','add-smoke','class="ld-primary"')+list('smokes');
      if(item&&selected.collection==='smokes')html+='<div class="ld-grid">'+field('X',pre+'.x','number',0,scene.width)+field('Y',pre+'.y','number',0,scene.height)+field('Taille',pre+'.size','number',1,200)+field('Hauteur',pre+'.rise','number',1,400)+field('Dérive',pre+'.drift','number',-200,200)+field('Durée (s)',pre+'.duration','number',1,20,.1)+'</div>'+remove;
    }else if(moduleKey==='weather'){
      html='<h2>L’atmosphère</h2>'+hint('Effets superposés au terrain. Prévisualisation manuelle, sans service météo externe.')+choice('Ambiance','weather.mode',[['clear','Ciel dégagé'],['rain','Pluie'],['snow','Neige'],['fog','Brume']])+field('Intensité','weather.intensity','range',0,1,.05)+field('Vent horizontal','weather.wind','number',-100,100)+upload('Terrain couvert (facultatif)','terrain.cloudy')+hint('La neige anime des flocons : elle ne recouvre pas encore le terrain ou les toits. Les effets respectent la préférence de réduction des animations.');
    }
    if(item?.points&&['zones','paths'].includes(moduleKey)&&(moduleKey!=='paths'||item.axisLocked)){vertexIndex=Math.min(vertexIndex,item.points.length-1);html+='<h3>Sommet '+(vertexIndex+1)+'</h3><div class="ld-grid">'+field('X',pre+'.points.'+vertexIndex+'.0','number',0,scene.width)+field('Y',pre+'.points.'+vertexIndex+'.1','number',0,scene.height)+'</div>'+button('Ajouter un sommet','insert-vertex')+button('Retirer ce sommet','remove-vertex');}
    if(item&&['lights','smokes'].includes(selected?.collection))html+=choice('Attaché à un bâtiment',pre+'.itemId',[['','Libre'],...scene.items.map(i=>[i.id,i.name])]);
    if(moduleKey==='terrain')html+='<h3>Profondeur du paysage</h3><label class="ld-field"><input type="checkbox" data-field="depth.enabled" '+(scene.depth.enabled?'checked':'')+'>Réduire légèrement les éléments au loin</label>'+field('Taille au fond (×)','depth.farScale','number',.5,1,.01)+field('Ligne du fond (Y)','depth.farY','number',0,scene.height)+field('Premier plan (Y)','depth.nearY','number',1,scene.height)+hint('Par défaut : 15 % plus petit au fond, taille normale au premier plan. Cannelle, les bâtiments et les arbres suivent le même effet. Le point au sol sert de repère pour passer devant ou derrière ; utilise des images transparentes et une petite emprise pour les troncs.');
    const lifePanel=window.CannelleLifeEditor?.render(moduleKey,{scene,selected,item,pre,field,choice,upload,button,hint,esc,list,pendingType,dogTab,animationGroup});
    if(lifePanel)html=lifePanel.replace??(html+(lifePanel.append||''));
    if(moduleKey==='dog')html=html.replace('Ajoute les images de marche et d’attente pour voir Cannelle.','Importe la marche et définis un territoire accessible pour voir Cannelle. Les poses d’attente sont facultatives dans l’atelier.');
    panel.innerHTML=html;
    const workspace=['ready','care','economy','animals','publish','contours'].includes(moduleKey)||(moduleKey==='dog'&&dogTab!=='freedom');studio.classList.toggle('ld-workspace',workspace);studio.classList.toggle('ld-map-workspace',!workspace);
    studio.dataset.module=moduleKey;studio.querySelectorAll('[data-section]').forEach(b=>{const active=sectionOf(moduleKey)===b.dataset.section;b.classList.toggle('active',active);});studio.querySelectorAll('.ld-nav [data-module]').forEach(b=>b.hidden=sectionOf(b.dataset.module)!==sectionOf(moduleKey));
    const tools=Array.from(studio.querySelectorAll('.ld-nav [data-module]')).filter(b=>!b.hidden);const pick=document.createElement('select');pick.className='ld-mobile-tools';pick.setAttribute('aria-label','Outil de cet espace');pick.dataset.modulePicker='';pick.innerHTML=tools.map(b=>`<option value="${b.dataset.module}" ${b.dataset.module===moduleKey?'selected':''}>${b.textContent}</option>`).join('');panel.prepend(pick);
    if(!workspace)requestAnimationFrame(()=>editor?.resize());
    studio.querySelector('[data-action="undo"]').disabled=!history.length;studio.querySelector('[data-action="redo"]').disabled=!future.length;
    studio.querySelector('[data-action="finish"]').hidden=!['zone','path'].includes(tool);
    studio.querySelector('[data-action="cancel"]').hidden=tool==='select';
    studio.querySelector('[data-action="point-back"]').hidden=!['zone','path'].includes(tool);
  }
  function select(collection,id){selected={collection,id};vertexIndex=0;if(collection==='items')pendingType=current()?.type;inspect();}
  function setTool(t){tool=t;draft=[];draftCursor=null;dockPreview=null;pathProblem=null;draftAnchors={};linkFrom=null;inspect();message(({zone:'Clique les sommets, puis « Fermer le contour ».',path:'Clique le parcours, puis « Terminer ».','place':'Clique un emplacement libre.','add-node':'Clique la destination de Cannelle.','link':'Clique un premier point, puis un second.','light':'Clique le centre du halo.','smoke':'Clique la sortie de cheminée.'})[t]||'Sélection active');}
  let zoneKind='blocked';
  function finishDraft(){
    if(tool==='zone'){
      if(!C.simple(draft)){message('Il faut au moins 3 points et un contour sans croisement.');return;}
      const id=uid();transact(()=>scene.zones.push({id,name:'Nouvelle zone',kind:zoneKind,points:C.clone(draft)}));selected={collection:'zones',id};
    }else if(tool==='path'){
      if(draft.length<2){message('Ajoute au moins deux points.');return;}
      let points;try{points=C.alignPath(scene,draft);}catch(e){pathProblem=e.pathIssue||null;message(e.message);return;}
      pathProblem=C.pathIssue(scene,points);if(pathProblem){message(C.pathIssueMessage(pathProblem)+' Le contour concerné est affiché en rouge.');return;}
      const id=uid();if(!transact(()=>scene.paths.push({id,name:'Nouveau chemin',axisLocked:true,width:12,color:'#d9b387',points, ...(Object.keys(draftAnchors).length?{anchors:C.clone(draftAnchors),knots:C.clone(draft)}:{})})))return;selected={collection:'paths',id};
    }setTool('select');
  }
  function inBounds(p){return p[0]>=0&&p[1]>=0&&p[0]<=scene.width&&p[1]<=scene.height;}
  function bounded(p){return [Math.max(0,Math.min(scene.width,Math.round(p[0]))),Math.max(0,Math.min(scene.height,Math.round(p[1])))];}
  function hit(p){
    const tol=9/editor.camera.zoom;
    if(moduleKey==='dog'){const n=scene.dog.nodes.find(n=>Math.hypot(n.x-p[0],n.y-p[1])<tol);return n?{collection:'nodes',id:n.id}:null;}
    if(['lights','smoke'].includes(moduleKey)){const collection=moduleKey==='smoke'?'smokes':'lights';const i=scene[collection].find(i=>{const v=C.effectPoint(scene,i);return Math.hypot(v.x-p[0],v.y-p[1])<tol;});return i?{collection,id:i.id}:null;}
    if(moduleKey==='paths'){const path=scene.paths.find(v=>v.points.slice(1).some((b,j)=>{const a=v.points[j],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t)<Math.max(tol,v.width/2);}));return path?{collection:'paths',id:path.id}:null;}
    if(moduleKey==='zones'){const z=[...scene.zones].reverse().find(z=>C.inside(p,z.points));return z?{collection:'zones',id:z.id}:null;}
    if(moduleKey!=='buildings')return null;
    const i=[...scene.items].sort((a,b)=>b.y-a.y).find(i=>C.itemContains(scene,i,p));
    return i?{collection:'items',id:i.id}:null;
  }
  function mapClick(p){
    if(!inBounds(p))return;p=bounded(p);
    if(tool==='insert'&&current()?.points){const obj=current();let best=0,distance=Infinity;const pts=obj.points,limit=selected.collection==='zones'?pts.length:pts.length-1;for(let j=0;j<limit;j++){const a=pts[j],b=pts[(j+1)%pts.length],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);if(d<distance){distance=d;best=j;}}if(selected.collection==='paths'){const a=pts[best],b=pts[best+1],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(.01,Math.min(.99,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));p=[a[0]+t*dx,a[1]+t*dy];}transact(()=>obj.points.splice(best+1,0,p));vertexIndex=best+1;setTool('select');return;}
    if(tool==='path'){
      const dock=C.pathDock(scene,p,12/editor.camera.zoom)||C.pathSnap(scene,p,10/editor.camera.zoom);
      if(dock){
        pathProblem=C.pathIssue(scene,[dock.point]);if(pathProblem){message(C.pathIssueMessage(pathProblem)+' Déplace le carré d’entrée dans un passage libre.');return;}
        if(!draft.length){draft.push(dock.point);if(dock.kind==='building')draftAnchors.start=dock.item.id;message('Départ relié à '+dock.item.name+' · clique pour poursuivre le chemin.');return;}
        if(Math.hypot(draft.at(-1)[0]-dock.point[0],draft.at(-1)[1]-dock.point[1])<1)return;
        try{const join=C.alignPath(scene,[draft.at(-1),dock.point]);pathProblem=C.pathIssue(scene,join);if(pathProblem)throw Error(C.pathIssueMessage(pathProblem));}catch(e){pathProblem=e.pathIssue||pathProblem;message(e.message);return;}
        draft.push(dock.point);if(dock.kind==='building')draftAnchors.end=dock.item.id;finishDraft();return;
      }
    }
    if(['zone','path'].includes(tool)){if(tool==='path'){if(draft.length){p=C.snapPathPoint(draft.at(-1),p,scene.width,scene.height);if(Math.hypot(p[0]-draft.at(-1)[0],p[1]-draft.at(-1)[1])<1)return;}pathProblem=C.pathIssue(scene,draft.length?[draft.at(-1),p]:[p]);if(pathProblem){message(C.pathIssueMessage(pathProblem)+' Ce point n’a pas été ajouté.');return;}}draft.push(p);draftCursor=null;message(draft.length+' points · '+(tool==='path'?'axes à 45° · Terminer pour enregistrer':'fermeture manuelle'));return;}
    if(tool==='place'){
      const c=scene.catalog.find(x=>x.id===(pendingType||scene.catalog[0].id));
      const direction=c.directional&&!c.levels[0]?(C.DIRECTIONS.find(d=>c.views[d])||'s'):'s';
      if(!C.itemSources(scene,{type:c.id,level:1,direction}).base){message('Importe d’abord une image de cet élément.');return;}
      const i=C.copyGeometry(c,{id:uid(),type:c.id,name:c.name,x:p[0],y:p[1],width:c.width,height:c.height,footW:c.footW,footH:c.footH,level:1,direction});
      const source=C.itemSources(scene,i).base,image=editor.asset(source),ratio=placementImage?.src===source?placementImage.ratio:image?image.naturalHeight/image.naturalWidth:null;
      if(ratio&&!c.collision)i.height=Math.min(2000,Math.max(1,Math.round(i.width*ratio)));
      const error=C.canPlace(scene,i);if(error){message('Placement refusé · '+error);return;}
      transact(()=>scene.items.push(i));selected={collection:'items',id:i.id};setTool('select');return;
    }
    if(tool==='add-node'){
      if(!C.walkable(scene,p,p)){message('Cette destination est dans un obstacle.');return;}
      const id=uid();transact(()=>scene.dog.nodes.push({id,name:'Destination '+(scene.dog.nodes.length+1),x:p[0],y:p[1],pause:4,pose:'idle'}));selected={collection:'nodes',id};setTool('select');return;
    }
    if(tool==='link'){
      const n=scene.dog.nodes.find(n=>Math.hypot(n.x-p[0],n.y-p[1])<14/editor.camera.zoom);if(!n)return;
      if(!linkFrom){linkFrom=n.id;message('Choisis le second point.');return;}
      if(linkFrom===n.id)return;const a=scene.dog.nodes.find(n=>n.id===linkFrom);
      if(!C.walkable(scene,[a.x,a.y],[n.x,n.y])){message('Liaison bloquée : contourne l’obstacle avec un point intermédiaire.');return;}
      if(!scene.dog.edges.some(e=>(e.a===a.id&&e.b===n.id)||(e.b===a.id&&e.a===n.id)))transact(()=>scene.dog.edges.push({a:a.id,b:n.id}));setTool('select');return;
    }
    if(tool==='light'||tool==='smoke'){
      const id=uid(),collection=tool==='light'?'lights':'smokes';transact(()=>scene[collection].push(collection==='lights'?{id,name:(pendingLight.kind==='ground'?'Reflet au sol':pendingLight.kind==='water'?'Reflet sur l’eau':'Halo')+' '+(scene.lights.length+1),x:p[0],y:p[1],...pendingLight}:{id,x:p[0],y:p[1],image:'',size:25,rise:80,drift:15,duration:5}));selected={collection,id};setTool('select');return;
    }
    const found=hit(p);selected=found;inspect();
  }
  function overlay(r,s){
    if(moduleKey==='preview')return;
    const g=r.ctx,z=r.camera.zoom,colors={roam:'#77e6c1',blocked:'#ff9c88',buildable:'#b9d7a1',walkblocked:'#a9b6fa',road:'#edce91',water:'#56bfff',bounce:'#ff5fd2',pass:'#ffe14d'};
    if(['zones','buildings','paths'].includes(moduleKey))for(const zone of s.zones)r.poly(zone.points,colors[zone.kind]+(selected?.id===zone.id?'25':'0d'),colors[zone.kind]+'bb',1/z);
    if(moduleKey==='buildings'||moduleKey==='zones'||moduleKey==='paths')for(const i of s.items)r.poly(C.footprint(i,s),C.canPlace(s,i)?'#fd806033':'#b9d7a112',selected?.id===i.id?'#fff4bb':'#c9dcad88',1/z);
    const cur=current();if(cur&&selected.collection==='items'&&moduleKey==='buildings'){g.strokeStyle='#f8d596';g.lineWidth=1/z;const b=C.itemBounds(s,cur);g.strokeRect(b.x,b.y,b.width,b.height);}
    const dot=(x,y,color='#e9d19e',radius=3)=>{g.beginPath();g.arc(x,y,radius/z,0,Math.PI*2);g.fillStyle=color;g.fill();};
    if(cur&&selected?.collection==='items'&&moduleKey==='buildings'){const [x,y]=C.doorPoint(s,cur);r.poly(C.entrancePolygon(s,cur),'#77e6c133','#77e6c1',2/z);dot(x,y,C.walkable(s,[x,y],[x,y])?'#ffd27a':'#ff6655',7);g.fillStyle='#ffd27a';g.font=`${12/z}px system-ui`;g.fillText('Entrée',x+11/z,y);}
    if(tool==='shadow'&&cur&&selected?.collection==='items'){
      const h=shadowHandles(cur);g.save();g.lineWidth=2/z;g.strokeStyle='#ffda87';g.setLineDash([5/z,4/z]);g.beginPath();g.moveTo(...h.base);g.lineTo(...h.tip);g.stroke();g.setLineDash([]);
      dot(...h.base,'#74dfff',10);dot(...h.tip,'#ffda87',10);g.font=`${13/z}px system-ui`;g.fillStyle='#fff';g.shadowColor='#000';g.shadowBlur=4;g.fillText('Déplacer',h.base[0]+14/z,h.base[1]);g.fillText('Direction / longueur',h.tip[0]+14/z,h.tip[1]);g.restore();
    }
    if(cur?.points&&['zones','paths'].includes(moduleKey))cur.points.forEach(p=>dot(...p));
    if(moduleKey==='dog'){
      for(const e of (s.dog.freedom?.enabled?[]:s.dog.edges)){const a=s.dog.nodes.find(n=>n.id===e.a),b=s.dog.nodes.find(n=>n.id===e.b);if(!a||!b)continue;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.strokeStyle=C.walkable(s,[a.x,a.y],[b.x,b.y])?'#d5e0b6':'#ff9879';g.lineWidth=2/z;g.stroke();}
      for(const n of s.dog.nodes){dot(n.x,n.y,selected?.id===n.id||linkFrom===n.id?'#fff3af':'#cde0c3',5);g.font=`${11/z}px system-ui`;g.fillStyle='#fff';g.fillText(n.name,n.x+9/z,n.y-9/z);}
    }
    if(moduleKey==='lights'||moduleKey==='smoke')for(const i of s[moduleKey==='lights'?'lights':'smokes']){const v=C.effectPoint(s,i);dot(v.x,v.y);if(selected?.id===i.id){g.strokeStyle='#dfc394';g.lineWidth=1/z;g.beginPath();g.ellipse(v.x,v.y,(i.radius||15)*v.scale,(i.radius||15)*v.scale*(i.aspect??1),(i.angle||0)*Math.PI/180,0,Math.PI*2);g.stroke();}}
    if(moduleKey==='wheel'){
      const i=s.items.find(i=>i.type==='roue');if(i){const w=s.wheel,scale=i.width/150*C.depthScale(scene,i.y);s.wheel.anchors.forEach((p,j)=>{const q=C.wheelPoint(p,C.wheelAngle(w),false,w.projection??1,w.yaw||0);dot(i.x+(w.cx+q.x)*scale,i.y+(w.cy+q.y)*scale,j===anchorIndex?'#fff':'#e9bd7c',j===anchorIndex?4:2.5);});dot(i.x+w.cx*scale,i.y+w.cy*scale,'#92cce0',3);}
    }
    if(tool==='path'&&draft.length&&draftCursor){g.save();g.setLineDash([5/z,4/z]);g.strokeStyle=pathProblem?'#ff6666':'#fff2b0';g.lineWidth=2/z;g.beginPath();g.moveTo(...draft.at(-1));for(const p of dockPreview?.points?.slice(1)||[draftCursor])g.lineTo(...p);g.stroke();g.restore();}
    if(tool==='path'&&dockPreview){dot(...dockPreview.point,dockPreview.valid?'#86efac':'#ff8877',7);g.fillStyle=dockPreview.valid?'#c7f9d4':'#ffaaa0';g.font=`${12/z}px system-ui`;g.fillText((dockPreview.valid?'Relier à ':'Raccord bloqué · ')+dockPreview.item.name,dockPreview.point[0]+12/z,dockPreview.point[1]-10/z);}
    if(moduleKey==='paths'&&pathProblem){
      r.poly(pathProblem.points,'#ff554433','#ff6655',2/z);
      if(pathProblem.segment){g.beginPath();g.moveTo(...pathProblem.segment[0]);g.lineTo(...pathProblem.segment[1]);g.strokeStyle='#ff6655';g.lineWidth=3/z;g.stroke();}
      const [x,y]=pathProblem.point;dot(x,y,'#ff6655',5);g.font=`${12/z}px system-ui`;const label=pathProblem.name,tw=g.measureText(label).width;g.fillStyle='#281b1bef';g.fillRect(x+7/z,y-25/z,tw+10/z,20/z);g.fillStyle='#fff';g.fillText(label,x+12/z,y-11/z);
    }
    if(draft.length){g.beginPath();draft.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle='#fff2b0';g.lineWidth=2/z;g.stroke();draft.forEach(p=>dot(...p));}
  }
  // Shared by the home map and atelier preview; short clicks keep their existing behavior.
  function bindPickup(canvas,r,enabled,getScene){
    const Care=window.CannelleCare;let pending=null,held=null,timer=null,follow=null,consumed=null;
    const clear=()=>{clearTimeout(timer);timer=null;pending=null;};
    function finish(){held=null;clear();if(follow){r.followId=follow;follow=null;}canvas.style.cursor='';}
    function cancel(){if(pending)consumed=pending.pointerId;if(held){Care.cancelLift(held.actor);consumed=held.pointerId;}finish();}
    r.cancelCarry=cancel;
    const hidden=()=>{if(document.hidden)cancel();};
    window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',hidden);
    r.carryCleanup=()=>{cancel();window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',hidden);};
    canvas.addEventListener('pointerdown',e=>{
      if(held||pending){cancel();return;}
      if(!enabled()||e.button!==0||e.isPrimary===false)return;
      const p=r.point(e),id=CareUI.hit(r,p),entry=r.population.find(v=>v.actor.id===id);
      if(!entry||!Care.canLift(entry.actor))return;
      pending={entry,x:e.clientX,y:e.clientY,pointerId:e.pointerId};const start=pending;
      timer=setTimeout(()=>{timer=null;if(pending!==start||r.disposed||!enabled())return;
        if(!Care.lift(entry.actor,entry.config)){clear();return;}
        const at=r.point({clientX:start.x,clientY:start.y});held={...entry,pointerId:start.pointerId,grip:[at[0]-entry.actor.x,at[1]-entry.actor.y]};pending=null;consumed=start.pointerId;
        r.beforeCarry?.();follow=r.followId;r.followId=null;r.focusGoal=null;canvas.style.cursor='grabbing';
        message('Cannelle est dans ta main · relâche sur le repère vert pour le reposer · Échap pour annuler.');
      },500);
    },true);
    canvas.addEventListener('pointermove',e=>{
      if(held&&e.pointerId===held.pointerId){const p=r.point(e);Care.moveLift(getScene(),held.config,held.actor,[p[0]-held.grip[0],p[1]-held.grip[1]]);e.preventDefault();e.stopImmediatePropagation();return;}
      if(pending&&Math.hypot(e.clientX-pending.x,e.clientY-pending.y)>8)clear();
    },true);
    function end(e){
      if(held&&e.pointerId===held.pointerId){
        if(e.type==='pointerup'){const p=r.point(e);Care.moveLift(getScene(),held.config,held.actor,[p[0]-held.grip[0],p[1]-held.grip[1]]);const ok=Care.drop(getScene(),held.config,held.actor);message(ok?'Cannelle a été reposé.':'Emplacement interdit : retour au point de départ.');finish();}
        else cancel();
      }
      if(pending?.pointerId===e.pointerId)clear();
      if(consumed===e.pointerId){e.cannelleCarryHandled=true;consumed=null;}
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,end,true);
    canvas.addEventListener('keydown',e=>{if(e.key==='Escape'&&(held||pending)){cancel();e.preventDefault();e.stopImmediatePropagation();}},true);
    for(const event of ['wheel','dblclick'])canvas.addEventListener(event,e=>{if(held){e.preventDefault();e.stopImmediatePropagation();}},true);
  }
  function shadowHandles(item){
    const scale=C.depthScale(scene,item.y),angle=(item.shadowAngle??-140)*Math.PI/180,len=item.height*(item.shadowLength??.45)*scale;
    const base=[item.x+(item.shadowX??0)*scale,item.y+(item.shadowY??0)*scale];
    return {base,tip:[base[0]+Math.cos(angle)*len,base[1]+Math.sin(angle)*len],scale};
  }
  function moveShadow(item,kind,p,offset=[0,0]){
    const h=shadowHandles(item),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    if(kind==='shadow-base'){item.shadowX=clamp((p[0]-offset[0]-item.x)/h.scale,-300,300);item.shadowY=clamp((p[1]-offset[1]-item.y)/h.scale,-300,300);}
    else {const dx=p[0]-h.base[0],dy=p[1]-h.base[1];item.shadowAngle=Math.atan2(dy,dx)*180/Math.PI;item.shadowLength=clamp(Math.hypot(dx,dy)/(item.height*h.scale),.05,2);}
  }
  function bindCanvas(canvas,r,isEditor){
    let drag=null,space=false,touches=new Map(),pinch=null;
    bindPickup(canvas,r,()=>!space&&(!isEditor||moduleKey==='preview'),()=>isEditor?scene:TownUI.town.scene(scene));
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('wheel',e=>{e.preventDefault();const box=canvas.getBoundingClientRect();r.zoomAt(Math.exp(-e.deltaY*.0015),e.clientX-box.left,e.clientY-box.top);},{passive:false});
    canvas.addEventListener('keydown',e=>{if(e.code==='Escape'&&isEditor&&tool==='shadow'){if(drag?.before)scene=drag.before;drag=null;touches.clear();setTool('select');e.preventDefault();}if(e.code==='Space'){space=true;e.preventDefault();}});canvas.addEventListener('keyup',e=>{if(e.code==='Space')space=false;});canvas.addEventListener('blur',()=>space=false);
    canvas.addEventListener('pointerdown',e=>{
      canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(touches.size===2){if(drag?.before)scene=drag.before;drag=null;const [a,b]=[...touches.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2};return;}
      const p=r.point(e);drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,p,moved:false,kind:'pan',button:e.button};
      if(!isEditor||moduleKey==='preview'||space||e.button!==0)return;
      if(tool==='shadow'&&selected?.collection==='items'){
        const item=current(),h=shadowHandles(item),tol=18/r.camera.zoom;drag.before=C.clone(scene);drag.item=item;
        if(Math.hypot(p[0]-h.tip[0],p[1]-h.tip[1])<tol){drag.kind='shadow-tip';return;}
        drag.kind='shadow-base';drag.offset=Math.hypot(p[0]-h.base[0],p[1]-h.base[1])<tol?[p[0]-h.base[0],p[1]-h.base[1]]:[0,0];
        if(drag.offset[0]===0&&drag.offset[1]===0){moveShadow(item,drag.kind,p);drag.moved=true;}return;
      }
      if(tool!=='select'){drag.kind='click';return;}
      const cur=current(),tolerance=8/r.camera.zoom;
      if(cur?.visit&&moduleKey==='buildings'){const door=C.doorPoint(scene,cur);if(Math.hypot(door[0]-p[0],door[1]-p[1])<tolerance){drag.kind='door';drag.before=C.clone(scene);drag.item=cur;return;}}
    if(cur?.points&&['zones','paths'].includes(moduleKey)&&(moduleKey!=='paths'||cur.axisLocked)){const k=cur.points.findIndex(a=>Math.hypot(a[0]-p[0],a[1]-p[1])<tolerance);if(k>=0){vertexIndex=k;inspect();drag.kind='vertex';drag.index=k;drag.before=C.clone(scene);return;}}
      if(moduleKey==='wheel'){
        const i=scene.items.find(i=>i.type==='roue');if(i){const w=scene.wheel,scale=i.width/150*C.depthScale(scene,i.y),k=w.anchors.findIndex(a=>{const q=C.wheelPoint(a,C.wheelAngle(w),false,w.projection??1,w.yaw||0);return Math.hypot(i.x+(w.cx+q.x)*scale-p[0],i.y+(w.cy+q.y)*scale-p[1])<tolerance;});
          if(k>=0){anchorIndex=k;drag.kind='anchor';drag.before=C.clone(scene);drag.item=i;inspect();return;}}
      }
      const found=hit(p);if(found){selected=found;inspect();if(['items','nodes','lights','smokes'].includes(found.collection)){drag.kind='object';drag.before=C.clone(scene);const i=current(),v=['lights','smokes'].includes(found.collection)?C.effectPoint(scene,i):i;drag.offset=[p[0]-v.x,p[1]-v.y];}}
    });
    canvas.addEventListener('pointermove',e=>{
      if(touches.has(e.pointerId))touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(touches.size===2&&pinch){const [a,b]=[...touches.values()],x=(a.x+b.x)/2,y=(a.y+b.y)/2,d=Math.hypot(a.x-b.x,a.y-b.y),box=canvas.getBoundingClientRect();r.zoomAt(d/Math.max(1,pinch.distance),x-box.left,y-box.top);r.camera.x+=x-pinch.x;r.camera.y+=y-pinch.y;pinch={distance:d,x,y};return;}
      if(isEditor&&tool==='path'){
        const p=bounded(r.point(e));dockPreview=C.pathDock(scene,p,12/r.camera.zoom)||C.pathSnap(scene,p,10/r.camera.zoom);
        if(draft.length){draftCursor=C.snapPathPoint(draft.at(-1),p,scene.width,scene.height);if(dockPreview){try{dockPreview.points=C.alignPath(scene,[draft.at(-1),dockPreview.point]);dockPreview.valid=dockPreview.points.slice(1).every((q,j)=>C.pathClear(scene,dockPreview.points[j],q));}catch(e){dockPreview.valid=false;dockPreview.issue=e.pathIssue||null;}}}
        else if(dockPreview)dockPreview.valid=C.pathClear(scene,dockPreview.point,dockPreview.point);
        pathProblem=dockPreview?.issue||C.pathIssue(scene,draft.length?(dockPreview?.points||[draft.at(-1),dockPreview?.point||draftCursor]):[dockPreview?.point||p]);
      }
      if(!drag)return;const p=bounded(r.point(e));if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;
      if(drag.kind==='shadow-base'||drag.kind==='shadow-tip')moveShadow(drag.item,drag.kind,p,drag.offset);
      if(drag.kind==='pan'){r.camera.x+=e.clientX-drag.lastX;r.camera.y+=e.clientY-drag.lastY;}
      if(drag.kind==='object'){const i=current(),v={...i,x:Math.max(0,Math.min(scene.width,p[0]-drag.offset[0])),y:Math.max(0,Math.min(scene.height,p[1]-drag.offset[1]))},q=['lights','smokes'].includes(selected.collection)?C.effectPoint(scene,v,true):v;i.x=q.x;i.y=q.y;}
      if(drag.kind==='door'){const i=drag.item,scale=C.depthScale(scene,i.y);if(i.entrance){const q=C.localPoint(scene,i,p);i.entrance.x=q[0]-i.entrance.w/2;i.entrance.y=q[1]-i.entrance.h/2;}else{i.visit.dx=(p[0]-i.x)/scale;i.visit.dy=(p[1]-i.y)/scale;}}
      if(drag.kind==='vertex'){if(selected.collection==='paths'){try{const original=drag.before.paths.find(v=>v.id===selected.id);current().points=C.movePathVertex(original.points,drag.index,p,scene.width,scene.height);}catch(e){message(e.message);}}else current().points[drag.index]=p;}
      if(drag.kind==='anchor'){const i=drag.item,w=scene.wheel,scale=i.width/150*C.depthScale(scene,i.y);w.anchors[anchorIndex]=C.wheelPoint({x:(p[0]-i.x)/scale-w.cx,y:(p[1]-i.y)/scale-w.cy},C.wheelAngle(w),true,w.projection??1,w.yaw||0);}
      drag.lastX=e.clientX;drag.lastY=e.clientY;
    });
    const end=e=>{
      if(e.cannelleCarryHandled){drag=null;touches.clear();pinch=null;return;}
      touches.delete(e.pointerId);if(pinch){pinch=null;drag=null;return;}if(!drag)return;const d=drag;drag=null;
      if(e.type==='pointercancel'){if(d.before)scene=d.before;inspect();return;}
      if(d.before&&d.moved){
        try{checkEditedPaths(d.before);window.CannelleLife?.syncAttached(scene,d.before);C.validate(scene);const i=current();if(selected?.collection==='items'&&!d.kind.startsWith('shadow-')){const error=C.canPlace(scene,i);if(error)throw new Error(error);}if(selected?.collection==='nodes'&&!C.walkable(scene,[i.x,i.y],[i.x,i.y]))throw new Error('Destination dans un obstacle');remember(history,d.before);future=[];changed();inspect();}catch(error){scene=d.before;message('Déplacement refusé · '+error.message);inspect();}return;
      }
      if(d.kind.startsWith('shadow-'))return;
      if(!d.moved&&d.button===0){const p=r.point(e);if(isEditor&&moduleKey!=='preview')mapClick(p);else{const visibleScene=isEditor?scene:TownUI.town.scene(scene),animal=CareUI.hit(r,p);if(animal){buildingOverlay?.select(null);CareUI.focus(r,visibleScene,animal);return;}const i=[...visibleScene.items].sort((a,b)=>b.y-a.y).find(i=>C.itemContains(visibleScene,i,p));if(i){if(!isEditor&&scene.economy.enabled)TownUI.open(scene,()=>{renderHomeLinks();},navigate,i.id);else navigate(i);}}}
    };canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  }
  // Vue d'ensemble fixe : tout le terrain reste à l'écran, à toute taille de fenêtre.
  function bindHomeCanvas(r){
    const canvas=r.canvas;
    bindPickup(canvas,r,()=>!studio&&!homePlacement&&!r.carePetting,()=>TownUI.town.scene(scene));
    let press=null;
    canvas.style.height='100%';canvas.style.aspectRatio='auto';canvas.style.touchAction='pinch-zoom';
    canvas.setAttribute('aria-label','Carte de Cannelle World. Molette : zoom de ×1 à ×2. Glisse pour explorer, Échap pour voir toute la carte. Appui long sur Cannelle pour le déplacer.');
    // La carte passe sous la barre du haut, mais elle se cadre dans la partie visible, sous la barre : même cadrage qu'avant.
    const barre=()=>{try{const n=document.getElementById('site-nav');if(!n||!document.body.classList.contains('cl-world-home'))return 0;const b=n.getBoundingClientRect().bottom-canvas.getBoundingClientRect().top;return b>0&&b<r.h*.4?b:0;}catch(_){return 0;}};
    const baseZoom=()=>Math.min(r.w/scene.width,(r.h-barre())/scene.height);
    function clampCamera(){
      if(!r.w||!r.h)return;
      const c=r.camera,z=baseZoom();c.zoom=Math.max(z,Math.min(z*(r.zoomLimit||2),c.zoom));
      const w=scene.width*c.zoom,h=scene.height*c.zoom;
      // En zoom, on peut glisser jusqu'au bord de ce que montre la vue d'ensemble (le paysage sur les côtés), pas plus loin.
      const m=Math.max(r.tutoMarge||0,Math.min(scene.height*.5,(r.w/z-scene.width)/2)); // (la visite guidée peut aller sur tout le paysage des côtés)
      c.x=Math.max(r.w-(scene.width+m)*c.zoom,Math.min(m*c.zoom,c.x));
      const b=barre();c.y=h<=r.h-b?b+(r.h-b-h)/2:Math.max(r.h-h,Math.min(b,c.y));
    }
    function fit(){
      if(!r.w||!r.h)return;
      const b=barre(),z=Math.min(r.w/scene.width,(r.h-b)/scene.height);
      Object.assign(r.camera,{zoom:z,x:(r.w-scene.width*z)/2,y:b+(r.h-b-scene.height*z)/2});
      r.focusGoal=null;
    }
    const originalResize=r.resize.bind(r);
    r.resize=()=>{originalResize();fit();};r.fit=fit;
    r.zoomAt=(factor,x=r.w/2,y=r.h/2)=>{
      if(!r.w||!r.h||!Number.isFinite(factor)||factor<=0)return;
      const c=r.camera,old=c.zoom,z=baseZoom();c.zoom=Math.max(z,Math.min(z*2,old*factor));
      c.x=x-(x-c.x)*c.zoom/old;c.y=y-(y-c.y)*c.zoom/old;
      r.focusGoal=null;clampCamera();
    };
    // Les soins gardent le cadrage choisi à la molette.
    r.onFocusChange=()=>{r.focusGoal=null;clampCamera();};
    r.updateFocus=dt=>{r.focusGoal=null;clampCamera();r.focusPanelUpdate?.(dt);};
    r.beforeCarry=()=>{press=null;};r.resize();
    (canvas.closest('.ld-world-viewport')||canvas).addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey)return;
      e.preventDefault();if(r.population?.some(p=>p.actor.carry))return;
      const box=canvas.getBoundingClientRect(),unit=e.deltaMode===1?16:e.deltaMode===2?r.h:1;
      r.zoomAt(Math.exp(-Math.max(-500,Math.min(500,e.deltaY*unit))*.0015),e.clientX-box.left,e.clientY-box.top);
    },{passive:false});
    canvas.addEventListener('dblclick',e=>e.preventDefault());
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0||e.isPrimary===false)return;
      canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
      press={id:e.pointerId,x:e.clientX,y:e.clientY,cameraX:r.camera.x,cameraY:r.camera.y,moved:false};
    });
    canvas.addEventListener('pointermove',e=>{
      if(homePlacement)updatePlacement(r.point(e));
      if(press?.id===e.pointerId){
        const dx=e.clientX-press.x,dy=e.clientY-press.y;if(Math.hypot(dx,dy)>6)press.moved=true;
        if(press.moved&&!homePlacement&&!r.carePetting){r.camera.x=press.cameraX+dx;r.camera.y=press.cameraY+dy;clampCamera();}
      }
    });
    function end(e){
      if(e.cannelleCarryHandled){press=null;return;}
      if(!press||press.id!==e.pointerId)return;
      const click=(!press.moved||(homePlacement?.slotId&&e.pointerType==='touch'))&&e.type==='pointerup';press=null;if(!click||studio)return;
      const p=r.point(e);if(homePlacement){confirmPlacement(p);return;}
      const visible=TownUI.town.scene(scene);
      // Le pavillon de repos n'est plus cliquable (pas de panneau) : seul Cannelle, s'il y est, réagit au clic.
      const animal=CareUI.hit(r,p);
      if(animal){buildingOverlay?.select(null);CareUI.focus(r,visible,animal);return;}
      const item=window.CannelleBuildingUI.hit(visible,p);if(item&&item.type!=='pavillon-repos')activateBuilding(item);else{buildingOverlay?.select(null);if(r===homeRenderer)CareUI.close();}
    }
    canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
    canvas.addEventListener('lostpointercapture',()=>{press=null;});
    canvas.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();if(homePlacement)cancelPlacement();else CareUI.close();buildingOverlay?.select(null);fit();}
      if(e.key==='Enter'){e.preventDefault();if(homePlacement)confirmPlacement([homePlacement.item.x,homePlacement.item.y]);else buildingOverlay?.openPlaces();}
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))e.preventDefault();
    });
  }
  function openShop(id,tab){CareUI.close();homeRenderer?.endFocus(false);cancelPlacement();TownUI.open(scene,()=>{renderHomeLinks();},navigate,id,{onPlace:beginPlacement,tab});}
  function cancelPlacement(){home?.classList.remove('ld-is-placing');placementRequest++;homePlacement=null;const bar=home?.querySelector('.ld-placement-bar');if(bar)bar.hidden=true;}
  async function beginPlacement(type,slotId){
    if(scene.catalog.find(c=>c.id===type)?.category==='decoration'&&!slotId){openShop(null,'decoration');return;}
    if(scene.catalog.find(c=>c.id===type)?.category==='building')return;
    // un repas (ou de l'eau) : directement dans sa gamelle (ou son bol), s'ils sont là
    try{if(!slotId&&await window.CannelleAffaires?.servir?.(type,scene,TownUI,homeRenderer)){CareUI.close();return;}}catch(_){}
    if(typeof window.navigateTo==='function')window.navigateTo('accueil');
    CareUI.close();homeRenderer?.endFocus(false);const request=++placementRequest,offer=TownUI.town.offer(scene,type);if(!offer?.image)return;
    const bar=home.querySelector('.ld-placement-bar');bar.hidden=false;bar.querySelector('button').textContent='Annuler';bar.querySelector('[role=status]').textContent='Préparation de '+offer.catalog.name+'…';
    try{
      const im=await W.loadImage(offer.image);if(request!==placementRequest)return;
      const c=offer.catalog,direction=c.directional&&!c.levels[0]?(C.DIRECTIONS.find(d=>c.views[d])||'s'):'s',height=c.collision?c.height:Math.max(1,Math.min(2000,c.width*im.naturalHeight/im.naturalWidth));
      home.classList.add('ld-is-placing');homePlacement={type,cost:offer.cost,item:C.copyGeometry(c,{id:'purchase-preview',type,name:c.name,level:1,direction,width:c.width,height,footW:c.footW,footH:c.footH,x:scene.width/2,y:scene.height/2})};
      if(slotId){
        const slot=TownUI.town.allItems(scene).find(i=>i.id===slotId&&i.fixedDecoration);
        if(!slot){cancelPlacement();return;}
        Object.assign(homePlacement,{slotId,item:{...slot},ghosts:window.CannelleDecorations.ghostImages(im)});
        if(TownUI.town.record(slot).level)homePlacement.cost=0;
      }
      homeRenderer.endFocus(false);homeRenderer.focusGoal=null;updatePlacement([homePlacement.item.x,homePlacement.item.y]);homeRenderer.canvas.focus({preventScroll:true});
    }catch(error){if(request===placementRequest)bar.querySelector('[role=status]').textContent='Image indisponible. Réessaie plus tard.';}
  }
  function updatePlacement(p){
    if(!homePlacement)return;const v=homePlacement,i=v.item;i.x=p[0];i.y=p[1];
    v.error=v.slotId?TownUI.town.decorationError(scene,i):C.canPlace({...scene,items:TownUI.town.allItems(scene)},i,{roads:true});if(v.error.startsWith('Dessine une zone Eau'))v.error='Ce bateau doit être placé dans une zone d’eau disponible.';
    home.querySelector('.ld-placement-bar [role=status]').textContent=i.name+' · '+v.cost+' Nuggets · '+(v.error||(v.cost?'Clique pour placer et acheter.':'Clique pour placer gratuitement.'));
  }
  function confirmPlacement(p){
    if(!homePlacement)return;updatePlacement(p);if(homePlacement.error)return;
    const v=homePlacement,result=v.slotId?TownUI.town.installDecoration(scene,v.slotId,p,TownUI.wallet):TownUI.town.place(scene,v.type,p,TownUI.wallet,{height:v.item.height});
    if(result.ok){const actor=homeRenderer.life.actors.get('cannelle');if(window.CannelleProgression.isFood(v.type)&&actor&&!actor.specialMeal&&!actor.visit&&!actor.carry){window.CannelleCare.release(actor);actor.route=[];actor.goal=null;actor.stage='rest';actor.state=actor.pose='idle';actor.wait=0;}cancelPlacement();renderHomeLinks();const bar=home.querySelector('.ld-placement-bar');bar.hidden=false;bar.querySelector('[role=status]').textContent=result.message;bar.querySelector('button').textContent='Fermer';}
    else home.querySelector('.ld-placement-bar [role=status]').textContent=result.message;
  }
  function homeOverlay(r,s){
    TownUI.badges(r,s);buildingOverlay?.update(s);if(!homePlacement)return;const i=homePlacement.item,g=r.ctx;if(homePlacement.ghosts){window.CannelleDecorations.drawGhost(r,s,i,homePlacement.ghosts,!!homePlacement.error);return;}g.save();g.globalAlpha=.65;r.drawItem(i,s);g.globalAlpha=1;g.strokeStyle=homePlacement.error?'#ed776e':'#63d899';g.lineWidth=2/r.camera.zoom;g.beginPath();C.footprint(i,s).forEach((p,j)=>j?g.lineTo(...p):g.moveTo(...p));g.closePath();g.stroke();g.restore();
  }
  function navigate(i){if(!i)return;if(i.type==='casino'){window.CannelleCabane.open();return;}const c=scene.catalog.find(c=>c.id===i.type);if(!c?.target)return;if(typeof window.navigateTo==='function'){closeStudio();window.navigateTo(c.target);}else message(c.name+' → rubrique '+c.target+' (accessible dans index.html)');}
  function renderHomeLinks(){ /* Les noms sont maintenant ancrés aux bâtiments. */ }
  function activateBuilding(i){if(homePlacement)return;if(i.type==='casino'){window.CannelleCabane.open();return;}buildingOverlay?.select(i.id);const c=scene.catalog.find(c=>c.id===i.type);if(c?.target){navigate(i);buildingOverlay?.select(null);}else openShop(i.id);}

  function help(){
    const steps=isAuthor?[['Bienvenue à Cannelle World','Sur l’accueil, utilise la molette pour zoomer jusqu’à ×2. Glisse pour explorer et appuie sur Échap pour revenir à la vue générale. Les bâtiments ouvrent les rubriques du site.'],['1 · Préparer les images','Dans Préparation, importe un lot aux noms du carnet de prompts. Dans Cannelle, tu peux assembler huit grilles ou bandes en une animation et vérifier chaque direction.'],['2 · Construire les lieux','Importe le niveau 1, place le bâtiment sur la plaine puis ajuste son emprise au sol. Un à trois niveaux selon le bâtiment. Délimite les zones Eau pour les bateaux et les limites de Cannelle.'],['3 · Tracer la promenade','Définis le territoire autorisé dans Monde → Limites. Les chemins sont facultatifs ; Cannelle calcule ses détours. Règle les portes des bâtiments et place des lieux de repos.'],['4 · Faire vivre le monde','Teste le jour, la nuit et la météo. Clique sur Cannelle dans Aperçu pour un repas, une caresse ou une pause. Ces essais sont gratuits avec un solde fictif.'],['5 · Les Nuggets de la ville','La boutique propose les améliorations des bâtiments existants et les décorations à placer sur la carte. Les bâtiments ne produisent pas de Nuggets.'],['6 · Vérifier et publier','Enregistre ton projet JSON pour conserver tes positions et réglages. La copie avec images est autonome. Corrige les erreurs dans Préparation avant de publier la scène sur ton site.']]:[['Bienvenue à Cannelle World','Utilise la molette pour zoomer jusqu’à ×2, puis glisse la carte. Échap revient à la vue générale. Clique sur Cannelle pour t’en occuper.'],['Ta ville','La boutique améliore les bâtiments existants. Les décorations se superposent à la carte à l’emplacement de ton choix.']];let index=0;
    const d=document.createElement('dialog');d.className='ld-care-dialog';d.setAttribute('aria-label','Premiers pas');d.innerHTML='<small data-step></small><h2></h2><p></p><div class="ld-care-actions"><button data-prev>Précédent</button><button data-next>Suivant</button><button data-close>Fermer</button></div>';const draw=()=>{d.querySelector('[data-step]').textContent=(index+1)+' / '+steps.length;d.querySelector('h2').textContent=steps[index][0];d.querySelector('p').textContent=steps[index][1];d.querySelector('[data-prev]').disabled=!index;d.querySelector('[data-next]').textContent=index===steps.length-1?'Commencer':'Suivant';};d.querySelector('[data-prev]').onclick=()=>{index--;draw();};d.querySelector('[data-next]').onclick=()=>{if(index===steps.length-1)d.close();else{index++;draw();}};d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>{d.remove();try{localStorage.setItem('cannelle-land-tutorial-v1','1');}catch(e){}};document.body.append(d);draw();d.showModal();
  }
  // Substitution visuelle temporaire, réservée à l'atelier. Jamais enregistrée.
  let previewSource=null,previewScene=null;
  function studioScene(){
    if(!scene.dog.sheets.walk||scene.dog.sheets.idle)return scene;
    if(previewSource!==scene){
      previewSource=scene;
      previewScene={...scene,dog:{...scene.dog,
        sheets:{...scene.dog.sheets,idle:scene.dog.sheets.walk},
        frames:{...scene.dog.frames,idle:scene.dog.frames.walk},
        rates:{...scene.dog.rates,idle:0}}};
    }
    return previewScene;
  }
  function sectionOf(key){return ['ready','preview'].includes(key)?'overview':['terrain','buildings','contours','zones','paths','wheel','economy'].includes(key)?'world':['dog','care','animals'].includes(key)?'cannelle':['time','weather','lights','smoke'].includes(key)?'ambience':'publish';}
  function openStudio(module='ready'){
    if(!isAuthor||studio)return;homeRenderer?.endFocus();CareUI.save(homeRenderer);lastFocus=document.activeElement;oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';moduleKey=module;selected=null;tool='select';
    studio=document.createElement('div');studio.className='land-studio';studio.setAttribute('role','dialog');studio.setAttribute('aria-modal','true');studio.setAttribute('aria-label','Atelier Cannelle World');
    const modules=[['publish','↑','Enregistrer & publier'],['preview','▷','Observer le monde'],['ready','✓','Préparation'],['care','♥','Soins & interactions'],['economy','✦','Construction & Nuggets'],['terrain','01','Terrain'],['buildings','02','Bâtiments & décors'],['contours','◇','Éditeur de contours'],['zones','03','Zones & limites'],['paths','04','Chemins'],['dog','05','Cannelle'],['wheel','06','Grande roue'],['time','07','Jour / nuit'],['lights','08','Lumières & reflets'],['smoke','09','Fumée'],['weather','10','Météo'],['animals','11','Autres animaux']];
    studio.innerHTML=`<header class="ld-top"><div class="ld-title">Atelier Cannelle World<small>Un paysage. Mille petites histoires.</small></div><div class="ld-actions"><span class="ld-badge">CRÉATION LOCALE</span>${button('Annuler','undo')}${button('Rétablir','redo')}${button('Aperçu','preview')}${button('Accueil final','public-preview')}${button('Enregistrer','save')}${button('Publier (.zip)','export-js','class="ld-primary"')}${button('Fermer','close')}</div></header><div class="ld-layout"><aside class="ld-nav"><small>ESPACES</small>${[['overview','Vue d’ensemble'],['world','Monde'],['cannelle','Cannelle'],['ambience','Ambiance'],['publish','Publication']].map(([key,title])=>`<button data-section="${key}">${title}</button>`).join('')}<small>OUTILS</small>${modules.map(([key,n,title])=>`<button data-module="${key}"><span style="opacity:.5;font-size:10px;margin-right:7px">${n}</span>${title}</button>`).join('')}<small>À ton rythme</small>${button('Comment commencer','help')}</aside><div class="ld-center"><canvas tabindex="0" aria-label="Carte éditable : sélection et déplacement des objets"></canvas><div class="ld-float">${button('−','zoom-out')}${button('Ajuster','fit')}${button('+','zoom-in')}${button('Terminer / fermer','finish','hidden')}${button('Retirer un point','point-back','hidden')}${button('Annuler le tracé','cancel','hidden')}</div><div class="ld-canvas-note">Molette : zoom · espace + glisser : déplacer la vue · flèches : 1 px · Maj : 10 px</div></div><aside class="ld-inspector"></aside></div><footer class="ld-status"><span role="status" aria-live="polite">${esc(savedMessage)}</span><span>Repère ${scene.width} × ${scene.height} · sans lissage</span></footer>`;
    document.body.appendChild(studio);
    editor=new R(studio.querySelector('canvas'),studioScene,{overlay,background:()=>!!studio,paused:()=>paused||moduleKey==='wheel'});
    // Fixer l'angle, indépendamment de l'heure d'ouverture de l'atelier.
    const oldDraw=editor.drawItem.bind(editor);editor.drawItem=(i,s)=>{const t=editor.clock;if(moduleKey==='wheel')editor.clock=0;oldDraw(i,s);editor.clock=t;};
    CareUI.setup(editor,true);bindCanvas(editor.canvas,editor,true);inspect();bindStudio();studio.lifeTimer=setInterval(()=>{const box=studio?.querySelector('[data-life-status]');if(box&&editor){const actors=editor.population||[];box.textContent=actors.length?actors.map(x=>x.actor.name+' : '+x.actor.activity).join(' · '):'Ajoute des images et des destinations accessibles pour voir les animaux.';}const log=studio?.querySelector('[data-routine-log]');if(log)log.textContent=(editor.population||[]).map(x=>x.actor.name+' — '+(x.config.routines?'routines activées':'routines désactivées')+' · '+(window.CannelleLife.isNight(editor.hour,x.config)?'horaire de nuit':'horaire de jour')+'\nActions autonomes importées : '+Object.keys(window.CannelleCare.RULES).filter(k=>x.config.sheets[k]&&(!x.config.availableRows?.[k]||x.config.availableRows[k].length)).length+' / '+Object.keys(window.CannelleCare.RULES).length+'\nDernières routines\n'+(x.actor.routineBrain?.log||[]).slice(0,6).map(e=>e.at+' s · '+e.label+' · '+Math.round(e.probability*100)+' %'+(Number.isInteger(e.row)?' · '+C.DIRECTIONS[e.row].toUpperCase():'')+(e.available?'':' · image indisponible pour cette direction')).join('\n')).join('\n');},1000);studio.querySelector('[data-module="'+module+'"]').focus();
  }
  function closeStudio(){if(!studio)return;persist();CareUI.close();clearInterval(studio.lifeTimer);editor.destroy();studio.remove();studio=null;editor=null;document.body.style.overflow=oldOverflow;lastFocus?.focus?.({preventScroll:true});}
  function download(name,text,type){const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  async function pickFile(accept,multiple=false){return new Promise(resolve=>{const input=document.createElement('input');input.type='file';input.accept=accept;input.multiple=multiple;input.onchange=()=>resolve(multiple?[...input.files]:input.files[0]||null);input.oncancel=()=>resolve(null);input.click();});}
  async function importImage(path){
    const file=await pickFile('image/png,image/webp,image/jpeg');if(!file)return;
    try{
      if(file.size>8*1024*1024)throw new Error('Image trop lourde (8 Mo maximum).');
      if(!['image/png','image/webp','image/jpeg'].includes(file.type))throw new Error('Utilise PNG, WebP ou JPEG. Aucun SVG.');
      if((path.startsWith('dog.sheets.')||/^animals\.\d+\.sheets\./.test(path))&&file.type==='image/jpeg')throw new Error('Les personnages nécessitent PNG ou WebP transparent.');
      const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});
      const img=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Image illisible'));im.src=src;});
      if(img.width*img.height>24000000)throw new Error('Image trop grande : maximum 24 millions de pixels.');
      if(/^(dog|animals\.\d+)\.sheets\./.test(path)&&C.frontOnly(path.split('.').pop())){const parts=path.split('.'),kind=parts.pop();parts.pop();const cfg=pathGet(parts.join('.'));const canvas=W.frontAtlas(img,cfg,kind),value=canvas.toDataURL('image/png');if(transact(()=>{pathSet(path,value);delete cfg.availableRows?.[kind];cfg.frames[kind]=C.sourceCount(kind);}))message('Poses de face importées · '+file.name);return;}
      if(path.startsWith('terrain.')&&!W.terrainFits(img.width,img.height,scene))throw new Error(`Le terrain doit garder les proportions de ${scene.width} × ${scene.height} (image reçue : ${img.width} × ${img.height}). Une autre résolution est acceptée, avec une tolérance de 0,5 %. Aucun recadrage automatique.`);
      if(path.startsWith('dog.sheets.')||/^animals\.\d+\.sheets\./.test(path)){const cfg=path.startsWith('dog.')?scene.dog:scene.animals[Number(path.split('.')[1])],kind=path.split('.').pop(),count=singlePosePath(path)&&img.width===cfg.frame&&img.height===cfg.frame*8?1:cfg.frames[kind],w=cfg.frame*count,h=cfg.frame*8;if(img.width!==w||img.height!==h)throw new Error(`Planche attendue : ${w} × ${h} px (${count} colonnes × 8 directions).`);}
      const imported=transact(()=>{pathSet(path,src);if(/^(dog|animals\.\d+)\.sheets\./.test(path)){const parts=path.split('.'),kind=parts.pop();parts.pop();delete pathGet(parts.join('.')).availableRows?.[kind];}if(singlePosePath(path)&&img.width===scene.dog.frame)scene.dog.frames[path.split('.').pop()]=1;if(/^catalog\.\d+\.(levels\.0|views\.s)$/.test(path)){const c=scene.catalog[Number(path.split('.')[1])];c.height=Math.min(2000,Math.max(1,Math.round(c.width*img.height/img.width)));}});if(imported)message('Image importée · '+file.name);
    }catch(e){message(e.message);}
  }
  async function bulkImages(){
    const files=await pickFile('image/png,image/webp,image/jpeg',true);if(!files?.length)return;
    const updates=[],unknown=[];try{message('Import du lot…');for(const file of files){const name=file.name.replace(/\.(png|webp|jpe?g)$/i,'');let path=null;
      const terrains={'terrain-jour':'day','terrain-coucher':'sunset','terrain-nuit':'night','terrain-nuageux':'cloudy','terrain-neige-jour':'snowDay','terrain-neige-nuit':'snowNight'};
      if(terrains[name])path='terrain.'+terrains[name];
      if(name==='roue-cercle')path='wheel.rim';if(name==='roue-nacelle')path='wheel.cabin';
      path=W.catalogImagePath(scene,name)||path;if(name==='roue-socle')path='wheel.base';
      if(name==='roue-socle-nuit')path='wheel.nightBase';if(name==='roue-cercle-nuit')path='wheel.nightRim';if(name==='roue-nacelle-nuit')path='wheel.nightCabin';
      for(const k of Object.keys(scene.dog.sheets))if(name==='cannelle-'+k)path='dog.sheets.'+k;
      if(!path){unknown.push(file.name);continue;}const {src,im}=await W.readImage(file);
      if(path.startsWith('terrain.')&&!W.terrainFits(im.width,im.height,scene))throw new Error(file.name+' : conserve les proportions du terrain '+scene.width+' × '+scene.height+' (tolérance 0,5 %), quelle que soit la résolution.');
      if(path.startsWith('dog.sheets.')&&C.frontOnly(path.split('.').pop())){if(file.type==='image/jpeg')throw new Error('Utilise PNG ou WebP pour Cannelle.');const kind=path.split('.').pop(),value=W.frontAtlas(im,scene.dog,kind).toDataURL('image/png');updates.push({path,src:value,frontCount:C.sourceCount(kind)});continue;}
      if(path.startsWith('dog.sheets.')){const k=path.split('.').pop();if(file.type==='image/jpeg'||im.width!==scene.dog.frame*(singlePosePath(path)&&im.width===scene.dog.frame?1:scene.dog.frames[k])||im.height!==scene.dog.frame*8)throw new Error(file.name+' : planche complète de 8 directions attendue en PNG ou WebP. Les bandes s’assemblent dans Cannelle.');}updates.push({path,src,ratio:im.height/im.width,singlePose:singlePosePath(path)&&im.width===scene.dog.frame});}
      if(updates.length&&transact(()=>updates.forEach(u=>{pathSet(u.path,u.src);if(/^catalog\.\d+\.(levels\.0|views\.s)$/.test(u.path)){const c=scene.catalog[Number(u.path.split('.')[1])];c.height=Math.max(1,Math.min(2000,Math.round(c.width*u.ratio)));}if(u.singlePose)scene.dog.frames[u.path.split('.').pop()]=1;if(u.frontCount)scene.dog.frames[u.path.split('.').pop()]=u.frontCount;})))message(updates.length+' images importées.'+(unknown.length?' Non reconnues : '+unknown.join(', '):''));else if(!updates.length)message('Aucun nom reconnu. Utilise les noms du carnet de prompts ou les imports individuels.');
    }catch(e){message('Lot non importé · '+e.message);}
  }
  function bindStudio(){
    studio.addEventListener('click',async e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.lightSwatch){const color=b.dataset.lightSwatch;if(selected?.collection==='lights'&&current())transact(()=>current().color=color);else{pendingLight.color=color;inspect();}return;}
      if(b.dataset.section){moduleKey={overview:'ready',world:'terrain',cannelle:'dog',ambience:'time',publish:'publish'}[b.dataset.section];selected=null;setTool('select');return;}
      if(b.dataset.dogTab){dogTab=b.dataset.dogTab;inspect();return;}
      if(b.dataset.animationGroup){animationGroup=b.dataset.animationGroup;inspect();return;}
      if(b.dataset.module){moduleKey=b.dataset.module;selected=null;setTool('select');return;}
      if(b.dataset.select){select(b.dataset.select,b.dataset.id);return;}
      if(b.dataset.strips||b.dataset.animationPreview){const path=b.dataset.strips||b.dataset.animationPreview,parts=path.split('.'),kind=parts.pop();parts.pop();const cfg=pathGet(parts.join('.'));if(b.dataset.strips){const settings=C.clone(cfg);if(singlePosePath(path))settings.frames[kind]=1;if(C.frontOnly(kind))settings.frames[kind]=C.sourceCount(kind);W.strips(settings,kind,(src,rows,count)=>transact(()=>{pathSet(path,src);cfg.availableRows??={};cfg.availableRows[kind]=rows;cfg.frames[kind]=count;}));}else W.preview(C.clone(cfg),kind);return;}
      if(b.dataset.upload){await importImage(b.dataset.upload);return;}
      if(b.dataset.clear){transact(()=>pathSet(b.dataset.clear,''));return;}
      const a=b.dataset.action;
      if(a==='place-shadow'&&selected?.collection==='items'){
        if(tool==='shadow'){setTool('select');message('Placement terminé. Enregistre ou exporte ton projet.');}
        else{transact(()=>{current().contactShadow=true;scene.appearance.contactShadows=true;});setTool('shadow');message('Disque bleu : position · disque doré : direction et longueur. Choisis Midi dans l’aperçu si tu travailles de nuit.');}return;
      }
      if(a==='reset-shadow'&&selected?.collection==='items'){transact(()=>{for(const key of ['shadowX','shadowY','shadowAngle','shadowLength','shadowStrength','shadowBlur'])delete current()[key];});return;}
      if(a==='building-editor'&&selected?.collection==='items'){W.buildingEditor(scene,current(),updated=>transact(()=>{const index=scene.items.findIndex(i=>i.id===updated.id);scene.items[index]=updated;const cat=scene.catalog.find(c=>c.id===updated.type);for(const k of ['width','height','footW','footH'])cat[k]=updated[k];C.copyGeometry(updated,cat);const err=C.canPlace(scene,updated);if(err)throw Error(err);}));return;}
      if(a==='wheel-editor'){W.wheelEditor(scene,w=>transact(()=>scene.wheel=w));return;}
      if(a==='public-preview'){try{await persist();await publishPreview(scene);window.open('index.html?preview=1','_blank','noopener');message('Accueil final prêt : copie locale séparée du brouillon.');}catch(error){message(error.message);}return;}
      if(a==='detach-path'&&selected?.collection==='paths'){transact(()=>{delete current().anchors;delete current().knots;});return;}
      if(a==='go-zones'){moduleKey='zones';inspect();return;}
      if(a==='progress-preview'){window.CannelleProgressionUI.preview(scene);return;}
      if(a==='building-contours'){window.CannelleBuildingUI.editor(scene,(key,cfg,type,name)=>transact(()=>{scene.buildingHotspots??={};scene.buildingHotspots[key]=cfg;scene.catalog.find(c=>c.id===type).name=name;for(const i of scene.items)if(i.type===type)i.name=name;}));return;}
      if(a==='go-buildings'){moduleKey='buildings';inspect();return;}
      if(a==='pause-world'){paused=!paused;inspect();return;}
      if(a==='care-open'){if(!CareUI.open(editor,scene))message('Active Cannelle, importe Marche et vérifie ses limites.');return;}
      if(a==='audit'){message('Vérification des images et des trajets…');const snapshot=scene;diagnostic=await W.verify(snapshot);if(scene!==snapshot){diagnostic=null;message('La scène a changé : relance la vérification.');return;}moduleKey='ready';inspect();message('Vérification terminée.');return;}
      if(a==='bulk-images'){await bulkImages();return;}
      if(a==='fit-item-image'&&selected?.collection==='items'){
        const id=current().id,src=C.itemSources(scene,current()).base;
        if(!src){message('Importe une image pour cet élément.');return;}
        try{const im=await W.loadImage(src);if(transact(()=>{const item=scene.items.find(i=>i.id===id);if(!item)return;item.height=Math.max(1,Math.min(2000,Math.round(item.width*im.naturalHeight/im.naturalWidth)));}))message('Proportions de l’image appliquées.');}catch(e){message(e.message);}return;
      }
      if(a==='duplicate'&&selected?.collection==='items'){const copy=C.clone(current());copy.id=uid();copy.name+=' · copie';let found=false;for(let y=copy.y;y<scene.height&&!found;y+=20)for(let x=Math.max(0,copy.x);x<scene.width;x+=20){copy.x=x;copy.y=y;if(!C.canPlace(scene,copy)){found=true;break;}}if(found){transact(()=>scene.items.push(copy));select('items',copy.id);}else message('Aucun emplacement libre proche.');return;}
      if(window.CannelleLifeEditor?.action(a,{scene,selected,item:current(),transact,message,select,uid,inspect}))return;
      if(a==='close'){if(document.getElementById('land-standalone')){moduleKey='preview';inspect();message('Aperçu · choisis un module à gauche pour reprendre.');}else closeStudio();}
      if(a==='fit')editor.fit();if(a==='zoom-in')editor.zoomAt(1.25);if(a==='zoom-out')editor.zoomAt(.8);
      if(a==='save')await persist();if(a==='undo')undo();if(a==='redo')undo(true);
      if(a==='preview'){moduleKey=moduleKey==='preview'?'terrain':'preview';selected=null;setTool('select');}
      if(a==='help')help();if(a==='guide')window.open('GUIDE-CANNELLE-LAND.md','_blank','noopener');
      if(a==='load-published'){transact(()=>scene=window.CANNELLE_LAND_SCENE?C.validate(window.CANNELLE_LAND_SCENE):C.defaults(),{replace:true});selected=null;editor.fit();inspect();message('Scène publiée rechargée. Annuler permet de retrouver le brouillon.');}
      if(a==='export-json'||a==='export-json-images'||a==='export-js'){
        if(exporting)return;exporting=true;message(a==='export-json'?'Préparation du projet…':'Préparation du fichier avec ses images…');
        try{const snapshot=C.clone(scene);if(a==='export-js'){snapshot.economy.enabled=true;diagnostic=await W.verify(snapshot);if(diagnostic.some(i=>i.level==='error')){moduleKey='ready';inspect();message('Corrige les erreurs avant de publier. Le JSON permet de sauvegarder le travail en cours.');return;}}
          // Saving exact scene data must work even when local/remote image pixels are protected.
          const packed=a==='export-json'?snapshot:await W.portable(snapshot),json=JSON.stringify(packed);if(new Blob([json]).size>100*1024*1024)throw new Error('Le projet dépasse 100 Mo. Optimise les images avant l’export.');
          if(a==='export-json'){download('cannelle-land-projet.json',json,'application/json');message('Projet exporté : positions, routes et réglages conservés. Les images du site restent liées à leurs fichiers.');}
          else if(a==='export-json-images'){download('cannelle-land-projet-complet.json',json,'application/json');message('Projet autonome exporté, images incluses.');}
          else {
            if(!window.CannellePublish)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='land-publish.js';script.onload=resolve;script.onerror=()=>{script.remove();reject(new Error('Chargement de l’outil de publication impossible. Réessaie.'));};document.head.append(script);});
            const result=await window.CannellePublish.download(packed);
            message('Publication exportée : '+result.imageCount+' images séparées. Décompresse le ZIP à la racine du site.');
          }
        }catch(e){message('Export impossible · '+e.message);}finally{exporting=false;}return;
      }
      if(a==='import-json'){const f=await pickFile('.json,application/json');if(!f)return;try{if(f.size>100*1024*1024)throw new Error('Projet trop volumineux (100 Mo maximum).');const incoming=C.validate(JSON.parse(await f.text()));if(transact(()=>scene=incoming,{replace:true})){selected=null;editor.fit();inspect();message('Projet importé. Annuler permet de revenir au précédent.');}}catch(error){message(error.message);}}
      if(a==='place'){
        const id=studio.querySelector('#ld-catalog').value;pendingType=id;
        const c=scene.catalog.find(c=>c.id===id),direction=c.directional&&!c.levels[0]?(C.DIRECTIONS.find(d=>c.views[d])||'s'):'s',src=C.itemSources(scene,{type:id,level:1,direction}).base;
        if(!src){message('Importe d’abord une image de cet élément.');return;}
        try{const im=await W.loadImage(src);if(!studio||pendingType!==id)return;placementImage={src,ratio:im.naturalHeight/im.naturalWidth};setTool('place');}catch(e){message(e.message);}return;
      }
      if(a==='new-decoration'){const id='atelier-deco-'+uid();transact(()=>scene.catalog.push({id,name:'Décoration '+(scene.catalog.length-10),target:'',levels:['','',''],night:'',width:85,height:85,footW:40,footH:20}));pendingType=id;inspect();}
      if(a==='draw-zone'){zoneKind=studio.querySelector('#ld-zone-kind').value;selected=null;setTool('zone');}
      if(a==='insert-vertex'){setTool('insert');message('Clique près d’un segment pour insérer un sommet.');}
      if(a==='remove-vertex'&&current()?.points){const obj=current(),min=selected.collection==='zones'?3:2;if(obj.points.length>min){transact(()=>obj.points.splice(vertexIndex,1));vertexIndex=Math.max(0,vertexIndex-1);inspect();}else message('Le tracé doit garder au moins '+min+' sommets.');}
      if(a==='align-path'&&selected?.collection==='paths')transact(()=>{const obj=current();obj.points=C.alignPath(scene,obj.points);obj.axisLocked=true;});
      if(a==='draw-path'){selected=null;setTool('path');}
      if(a==='finish')finishDraft();if(a==='point-back'){draft.pop();pathProblem=null;delete draftAnchors.end;if(!draft.length)draftAnchors={};dockPreview=null;}if(a==='cancel')setTool('select');
      if(a==='add-node')setTool('add-node');if(a==='link-nodes')setTool('link');
      if(a==='light-night'){editor.previewHour=editor.previewHour===23?null:23;inspect();return;}
      if(['add-light','add-ground','add-water'].includes(a)){pendingLight.kind=a==='add-ground'?'ground':a==='add-water'?'water':'halo';pendingLight.aspect=a==='add-ground'?.35:a==='add-water'?1.4:1;selected=null;editor.previewHour=23;setTool('light');return;}
      if(a==='duplicate-light'&&selected?.collection==='lights'){const copy=C.clone(current());copy.id=uid();copy.name=(copy.name||'Lumière')+' · copie';copy.x=Math.min(scene.width,copy.x+20);if(transact(()=>scene.lights.push(copy)))select('lights',copy.id);return;}
      if(a==='add-smoke')setTool('smoke');
      if(a==='add-anchor'){if(scene.wheel.anchors.length<32)transact(()=>scene.wheel.anchors.push({x:0,y:-scene.wheel.diameter/2}));}
      if(a==='remove-anchor'){transact(()=>scene.wheel.anchors.splice(anchorIndex,1));anchorIndex=Math.max(0,anchorIndex-1);inspect();}
      if(a==='unlink-node'&&selected?.collection==='nodes')transact(()=>scene.dog.edges=scene.dog.edges.filter(e=>e.a!==selected.id&&e.b!==selected.id));
      if(a==='delete'&&selected){const s=selected;transact(()=>{if(s.collection==='nodes'){scene.dog.nodes=scene.dog.nodes.filter(n=>n.id!==s.id);scene.dog.edges=scene.dog.edges.filter(e=>e.a!==s.id&&e.b!==s.id);}else scene[s.collection]=scene[s.collection].filter(i=>i.id!==s.id);});selected=null;inspect();}
      if(a==='paths-to-dog')transact(()=>W.connectPaths(scene,uid));
    });
    studio.addEventListener('input',e=>{if(!e.target.matches('[data-animation-search]'))return;const q=e.target.value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'');studio.querySelectorAll('[data-card-group]').forEach(card=>card.hidden=q?!card.textContent.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q):card.dataset.cardGroup!==animationGroup);});
    studio.addEventListener('change',e=>{
      if(e.target.matches('[data-light-next-color]')){pendingLight.color=e.target.value;return;}
      if(e.target.matches('[data-light-automatic]')){transact(()=>scene.nightLighting={...(scene.nightLighting||{}),automatic:e.target.checked});return;}
      if(e.target.matches('[data-module-picker]')){moduleKey=e.target.value;selected=null;setTool('select');return;}
      if(e.target.id==='ld-catalog'){pendingType=e.target.value;inspect();return;}
      if(e.target.id==='ld-anchor'){anchorIndex=Number(e.target.value);inspect();return;}
      const p=e.target.dataset.field;if(!p)return;let v=e.target.type==='checkbox'?e.target.checked:e.target.type==='number'||e.target.type==='range'?Number(e.target.value):e.target.value;if(p.endsWith('.level')||p.endsWith('.maxLevel'))v=Number(v);if(/\.economy\.(costs|rates|caps)\./.test(p))v=Number(v);
      transact(()=>{const vertex=p.match(/^paths\.(\d+)\.points\.(\d+)\.([01])$/);if(vertex){const obj=scene.paths[Number(vertex[1])],index=Number(vertex[2]),q=[...obj.points[index]];q[Number(vertex[3])]=v;obj.points=C.movePathVertex(obj.points,index,q,scene.width,scene.height);}else pathSet(p,v);if(/^dog\.nodes\.\d+\.[xy]$/.test(p)){const n=scene.dog.nodes[Number(p.split('.')[2])];if(!C.walkable(scene,[n.x,n.y],[n.x,n.y]))throw new Error('Destination dans un obstacle');}if(p.startsWith('items.')){const i=scene.items[Number(p.split('.')[1])],error=C.canPlace(scene,i);if(error)throw new Error(error);const c=scene.catalog.find(c=>c.id===i.type);if(!c.levels[i.level-1]&&i.level>1)throw new Error('Importe l’image de ce niveau avant de l’activer.');}});
    });
    studio.addEventListener('keydown',e=>{
      if(e.key==='Tab'){const nodes=[...studio.querySelectorAll('button:not(:disabled):not([hidden]),input,select,canvas')].filter(n=>n.getClientRects().length);const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault();}else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault();}return;}
      if(e.key==='Escape'){if(editor?.followId){editor.endFocus();return;}if(tool!=='select')setTool('select');else if(!document.getElementById('land-standalone'))closeStudio();return;}
      if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey);return;}
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();persist();return;}
      if(e.key==='Enter'&&['zone','path'].includes(tool)){finishDraft();e.preventDefault();return;}
      const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],i=current();
      if(d&&i&&'x'in i){e.preventDefault();transact(()=>{const step=e.shiftKey?10:1;i.x+=d[0]*step;i.y+=d[1]*step;if(selected.collection==='nodes'&&!C.walkable(scene,[i.x,i.y],[i.x,i.y]))throw new Error('Destination dans un obstacle');if(selected.collection==='items'){const err=C.canPlace(scene,i);if(err)throw new Error(err);}});}
    });
  }
  const standalone=document.getElementById('land-standalone');
  if(standalone)openStudio();
  else{
    const legacy=document.getElementById('acm');if(!legacy)return;
    legacy.style.display='none';const oldHint=legacy.nextElementSibling;if(oldHint?.classList.contains('acm-hint'))oldHint.style.display='none';
    // L'accueil a déjà réservé l'emplacement de la carte (#ld-home-early) avec le décor
    // affiché : on le reprend tel quel pour qu'il n'y ait aucun saut ni écran vide.
    const early=document.getElementById('ld-home-early'),wait=early?.querySelector('.ld-map-wait');
    home=early||document.createElement('div');home.className='land';home.removeAttribute('id');home.innerHTML=`<div class="ld-world-viewport"><canvas class="ld-map" tabindex="0" aria-label="Carte de Cannelle World"></canvas><div class="ld-map-tools" aria-label="Explorer la carte"><button type="button" data-action="places" aria-label="Tous les lieux de la ville">☷ <span>Les lieux</span></button><button type="button" data-action="zoom-in" aria-label="Agrandir la carte">+</button><button type="button" data-action="fit" aria-label="Vue générale de la carte">−</button></div><button type="button" class="ld-world-news" data-action="journal"><span class="ld-news-led" aria-hidden="true"></span><b>Le journal</b><span data-world-news>Les nouvelles de Cannelle World</span><span aria-hidden="true">↗</span></button><div class="ld-corner-controls"><button type="button" data-action="home-care" aria-label="Prendre soin de Cannelle"><span class="ld-shortcut-icon" aria-hidden="true"><svg viewBox="0 0 32 32" fill="currentColor" focusable="false"><ellipse cx="16" cy="22" rx="8" ry="6.5"/><ellipse cx="6.5" cy="14" rx="3.2" ry="4.1" transform="rotate(-25 6.5 14)"/><ellipse cx="12.5" cy="7.5" rx="3" ry="4"/><ellipse cx="20" cy="7.5" rx="3" ry="4"/><ellipse cx="26" cy="14" rx="3.2" ry="4.1" transform="rotate(25 26 14)"/></svg></span><span class="ld-shortcut-copy"><strong>Cannelle</strong><small>Prendre soin de lui</small></span><svg class="ld-shortcut-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m7 5 5 5-5 5"/></svg></button><button type="button" data-action="town" aria-label="Ouvrir la boutique de la ville"><span class="ld-shortcut-icon" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M7 12h18l-1.5 15h-15L7 12Z"/><path d="M11.5 12V9a4.5 4.5 0 0 1 9 0v3"/><path d="m13 20 2 2 4-4"/></svg></span><span class="ld-shortcut-copy"><strong>Boutique</strong><small>Embellir la ville</small></span><svg class="ld-shortcut-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m7 5 5 5-5 5"/></svg></button></div></div><div class="ld-placement-bar" hidden><span role="status"></span><button data-action="cancel-purchase">Annuler</button></div>`;
    const toolbar=document.createElement('div');toolbar.className='cl-world-actions';toolbar.setAttribute('aria-label','Actions de la ville');
    for(const button of home.querySelectorAll('.ld-corner-controls button'))toolbar.append(button);
    const places=home.querySelector('[data-action="places"]');places.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/></svg><span>Les lieux</span>';toolbar.append(places);
    toolbar.append(home.querySelector('.ld-world-news'));
    home.querySelector('.ld-corner-controls').remove();home.querySelector('.ld-map-tools').remove();
    document.querySelector('nav').append(toolbar);
    if(wait)home.querySelector('.ld-world-viewport').append(wait);
    if(!early)legacy.after(home);homeRenderer=new R(home.querySelector('canvas'),()=>TownUI.town.scene(scene),{overlay:homeOverlay,vit:true,visible:()=>!studio&&document.getElementById('accueil')?.classList.contains('active')});
    // Le décor d'attente s'efface seulement quand toutes les images demandées par la carte
    // (terrain, bâtiments, Cannelle) sont chargées et que la carte a été dessinée.
    // Photo de la carte complète, réutilisée par l'accueil comme décor à la visite suivante
    // (la carte apparaît alors entière dès l'arrivée). Prise quand la carte est prête et en quittant le site.
    let encodingPreview=false;
    const snapshotHome=()=>{
      const canvas=homeRenderer.canvas;
      if(encodingPreview || !canvas.width || !canvas.height || !document.getElementById('accueil')?.classList.contains('active'))return;
      encodingPreview=true;
      try{
        const preview=document.createElement('canvas');
        preview.width=Math.min(1200,canvas.width);
        preview.height=Math.round(canvas.height*preview.width/canvas.width);
        preview.getContext('2d').drawImage(canvas,0,0,preview.width,preview.height);
        preview.toBlob(blob=>{
          if(!blob || blob.size*4/3+32>=900000){encodingPreview=false;return;}
          const reader=new FileReader();
          reader.onload=()=>{try{localStorage.setItem('cannelleLandHomePreview-v6',reader.result);}catch{}};
          reader.onloadend=()=>{encodingPreview=false;};
          reader.readAsDataURL(blob);
        },'image/webp',.8);
      }catch{encodingPreview=false;}
    };
    window.addEventListener('pagehide',snapshotHome);
    if(!wait)setTimeout(()=>window.dispatchEvent(new Event('cannelle-land-ready')),1500);
    if(wait){const started=performance.now();let stable=0;const reveal=()=>{wait.classList.add('done');setTimeout(()=>wait.remove(),450);setTimeout(snapshotHome,1500);window.dispatchEvent(new Event('cannelle-land-ready'));};const check=()=>{if(!wait.isConnected)return;const entries=[...homeRenderer.images.values()],loaded=entries.filter(e=>e.ok||e.error).length;window.dispatchEvent(new CustomEvent('cannelle-land-progress',{detail:{loaded,total:entries.length}}));const settled=entries.length>1&&loaded===entries.length;stable=settled?stable+1:0;if(stable>=4||performance.now()-started>15000)reveal();else requestAnimationFrame(check);};requestAnimationFrame(check);}CareUI.setup(homeRenderer,false);bindHomeCanvas(homeRenderer);buildingOverlay=window.CannelleBuildingUI.mount(home,homeRenderer,()=>TownUI.town.scene(scene),activateBuilding);window.CannelleProgressionUI.attach(home,homeRenderer,()=>scene,()=>{renderHomeLinks();},beginPlacement);
    window.CannelleCompanionUI?.mount(home,homeRenderer,()=>scene,TownUI.town,TownUI.wallet);
    const handleHomeAction=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.action;if(a&&a!=='home-care')CareUI.close();if(a==='home-care'){if(document.querySelector('#accueil .ld-world-care')){CareUI.close();homeRenderer?.endFocus?.(false);}else CareUI.focus(homeRenderer,TownUI.town.scene(scene));}if(a==='town')openShop();if(a==='places')buildingOverlay?.openPlaces();if(a==='journal')window.CannelleUI?.navigate('blog');if(a==='cancel-purchase')cancelPlacement();if(a==='fit')homeRenderer.fit();if(a==='zoom-in')homeRenderer.zoomAt(1.25);if(a==='zoom-out')homeRenderer.zoomAt(.8);if(a==='help')help();if(b.dataset.visit)navigate(TownUI.town.allItems(scene).find(i=>i.id===b.dataset.visit));};home.addEventListener('click',handleHomeAction);toolbar.addEventListener('click',handleHomeAction);

    const news=toolbar.querySelector('[data-world-news]');let previousNews=-1;
    const refreshNews=()=>{const n=Number(window.cannelleGetUnreadBlogCount?.())||0;if(n===previousNews)return;previousNews=n;news.textContent=n?n+' nouveauté'+(n>1?'s':'')+' à découvrir':'Les nouvelles de Cannelle World';news.parentElement.classList.toggle('has-news',n>0);news.parentElement.setAttribute('aria-label','Le journal · '+news.textContent);news.parentElement.title=news.textContent;};
    refreshNews();setInterval(()=>{if(document.body.classList.contains('cl-world-home'))refreshNews();},5000);
    delete window.cannelleOpenAnimationEditor;delete window.cannelleOpenMapEditor;delete window.cannelleAccueilCreatorTab;
    // La boutique de la ville s'ouvre uniquement depuis la carte (bouton « Boutique » de l'accueil) : rien n'est ajouté dans la rubrique Boutique du site.
  }
  window.CannelleLand={openFood:()=>openShop(null,'food'),placeFood:beginPlacement,...(isAuthor?{open:openStudio,save:persist}:{}),getScene:()=>C.clone(scene),getRenderer:()=>editor||homeRenderer,validate:C.validate};
  window.addEventListener('pagehide',()=>{CareUI.save(homeRenderer);clearTimeout(saveTimer);persist();});
  setInterval(()=>CareUI.save(homeRenderer),15000);

})();
