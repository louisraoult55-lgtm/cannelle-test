/* Calques de ville : même cadrage que le terrain, comme la chambre de Clairval.
   Les emplacements sont définis ici, jamais dans la sauvegarde du joueur. */
(function(root){
 'use strict';
 const C=root.CannelleLandCore, T=root.CannelleEconomy.Town.prototype;
 const approved=[
  {id:'pavillon-repos',name:'Pavillon de repos',benefit:'Cannelle peut y faire une sieste ou s’abriter de la pluie.',width:115,height:110,footW:88,footH:32},
  {id:'fontaine-cannelle',name:'Fontaine de Cannelle',benefit:'Une fontaine en pierre ornée de la statue de Cannelle.',width:90,height:45,footW:72,footH:28},
  {id:'statue-cannelle-or',name:'Statue de Cannelle en or',benefit:'Cannelle en héros, sculpté en or sur un socle de pierre.',width:40,height:54,footW:30,footH:12},
  // Le plancher est clôturé : le contour interdit suit les barrières (du pied jusqu'au-dessus des poteaux), ouvert devant pour entrer.
  {id:'coin-cannelle',name:'Le coin de Cannelle',benefit:'Un plancher clôturé en plein air pour ranger ses affaires : sa couverture pliée, sa balle, sa gamelle.',width:190,height:108,footW:3,footH:2,collision:[[0.9615,0.5058],[0.7814,0.6711],[0.7814,0.7868],[0.9822,0.605],[0.9822,0.4893],[0.9615,0.3901],[0.5,0.0298],[0.0375,0.3901],[0.0169,0.4893],[0.0169,0.605],[0.2186,0.7868],[0.2186,0.6711],[0.0375,0.5058],[0.5,0.1455]]},
  {id:'panier-basket',name:'Panier de basket',benefit:'Un vrai panier : lance la balle dedans, elle rebondit sur le cercle et le panneau… et parfois elle rentre !',width:35,height:66,footW:12,footH:4}
 ];
 const scenery=[
 ];
 // Décorations de saison : placées par Louis dans l'atelier, visibles seulement pendant
 // leur période (Noël : 10 décembre → 2 janvier). Jamais en vente dans la boutique de Kira.
 const seasonal=[
  {id:'sapin-noel',name:'Sapin de Noël',season:'noel',benefit:'Décoration de Noël.',width:82,height:133,footW:30,footH:14,at:[1065,668]},
  {id:'bonhomme-neige',name:'Bonhomme de neige',season:'noel',benefit:'Décoration de Noël.',width:58,height:80,footW:30,footH:14,at:[1355,632]},
  {id:'traineau-noel',name:'Traîneau du Père Noël',season:'noel',benefit:'Décoration de Noël.',width:108,height:102,footW:80,footH:26,at:[240,612]}
 ];
 const seasonOf=new Map(seasonal.map(c=>[c.id,c.season]));
 // Dans l'atelier, toujours visibles pour pouvoir les placer.
 const inWorkshop=()=>/atelier\.html/i.test(root.location?.pathname||'');
 const seasonOn=season=>{if(inWorkshop())return true;try{return !!root.cannelleSeasonActive?.(season);}catch{return false;}};
 const sceneryIds=new Set([...scenery,...seasonal].map(c=>c.id));
 const definitions=[...approved,...scenery,...seasonal.map(({season,at,...c})=>c)];
 const approvedIds=new Set(definitions.map(c=>c.id));
 // Les arbres et lampadaires du paysage ont été retirés (21 nov.) : plus rien à semer.
 function seedScenery(scene){scene.villageSceneryVersion=1;return scene;}
 function addDecorations(scene){
  const orientations=()=>Object.fromEntries(C.DIRECTIONS.map(direction=>[direction,'']));
  for(const definition of definitions){
   const existing=scene.catalog.find(c=>c.id===definition.id);
   if(existing){
    for(const field of ['views','nightViews','snowViews'])existing[field]={...orientations(),...existing[field]};
    existing.benefit??=definition.benefit;
    continue;
   }
   scene.catalog.push({...definition,category:'decoration',target:'',role:'none',
    placement:'land',directional:false,views:orientations(),nightViews:orientations(),snowViews:orientations(),maxLevel:1,
    levels:['images/decorations/'+definition.id+'.webp','',''],night:'',nightLevels:['','',''],snowLevels:['','',''],
    economy:{costs:[sceneryIds.has(definition.id)?0:5,0,0],rates:[0,0,0],caps:[0,0,0]}});
  }
  // Versions de nuit (même cadrage que le jour, lumières allumées) : fondu jour → nuit sans décalage.
  for(const c of scene.catalog)if(['sapin-noel','bonhomme-neige','traineau-noel','pavillon-repos'].includes(c.id)){c.night='images/decorations/'+c.id+'-nuit.webp';c.nightLevels=[c.night,'',''];}
  return scene;
 }
 function resetDecor(scene){
  const cabin=scene.catalog.find(c=>c.id==='casino');
  if(cabin){
   Object.assign(cabin,{name:'La vieille cabane',target:'',role:'none',maxLevel:1,benefit:'Une trappe dans les ruines.',approvedLighting:false,
    levels:['images/cabane/fermee.webp','',''],night:'',nightLevels:['','',''],snowLevels:['','',''],directional:false});
   for(const i of scene.items.filter(i=>i.type==='casino')){i.name=cabin.name;i.level=1;i.startBuilt=true;if(i.visit)i.visit.enabled=false;}
  }
  if(scene.coinFenceVersion!==3){
   // Nouveau plancher avec barrières : même largeur qu'avant, nouvelle hauteur d'image, et le contour des barrières.
   const model=approved.find(c=>c.id==='coin-cannelle');
   for(const entry of [...scene.catalog,...scene.items]){
    if((entry.type||entry.id)!==model.id)continue;
    const scale=(entry.width||model.width)/model.width;
    entry.width=Math.round(model.width*scale);entry.height=Math.round(model.height*scale);entry.footW=model.footW;entry.footH=model.footH;
    entry.collision=model.collision.map(p=>[...p]);
    if(entry.benefit)entry.benefit=model.benefit;
   }
   scene.coinFenceVersion=3;
  }
  if(scene.pavilionSizeVersion!==2){
   const model=approved.find(c=>c.id==='pavillon-repos');
   for(const entry of [...scene.catalog,...scene.items]){
    if((entry.type||entry.id)!==model.id)continue;
    const scale=entry.width===model.width&&entry.height===model.height?1:entry.width/(scene.spaciousPavilion?186:109);
    for(const key of ['width','height','footW','footH'])entry[key]=Math.min(2000,Math.max(1,Math.round(model[key]*scale)));
   }
   scene.pavilionSizeVersion=2;
  }
  const retired=new Set(scene.catalog.filter(c=>c.category==='decoration'&&!approvedIds.has(c.id)&&!c.id.startsWith('atelier-deco-')).map(c=>c.id));
  const previous={...scene,items:scene.items};
  scene.catalog=scene.catalog.filter(c=>!retired.has(c.id));
  scene.items=scene.items.filter(i=>!retired.has(i.type));
  if(scene.items.length!==previous.items.length)root.CannelleLife.syncAttached(scene,previous);
  for(const zone of scene.zones)if(retired.has(zone.onlyType))zone.onlyType='';
  if((scene.seasonalDecorVersion||0)<1){
   // Première fois : emplacements de départ, que Louis déplace ensuite dans l'atelier.
   for(const c of seasonal){
    if(scene.items.some(i=>i.type===c.id))continue;
    scene.items.push({id:'saison-'+c.id,type:c.id,name:c.name,x:c.at[0]*scene.width/1774,y:c.at[1]*scene.height/887,width:c.width,height:c.height,footW:c.footW,footH:c.footH,level:1,direction:'s',startBuilt:true,
     visit:{enabled:false,interior:false,dx:0,dy:0,stay:5,image:'',frames:1,fps:6}});
   }
   scene.seasonalDecorVersion=1;
  }
  if((scene.villageSceneryVersion||0)<2){
   for(const c of scene.catalog)if(sceneryIds.has(c.id))c.economy.costs[0]=0;
   seedScenery(scene);
   scene.villageSceneryVersion=2;
  }
  if(!inWorkshop())applyPrices(scene);
  return scene;
 }
 // Prix de l'économie du site (calés pour un 100 % en 2 à 3 mois). L'atelier garde ses
 // propres valeurs : seuls le site et la partie de Kira utilisent ces prix.
 const PRIX={niveaux:[250,500],decors:{'fontaine-cannelle':350,'pavillon-repos':500,'statue-cannelle-or':3000,'panier-basket':450,'coin-cannelle':200}};
 function applyPrices(scene){
  for(const c of scene.catalog||[]){
   if(c.category==='building'&&c.maxLevel>=2&&c.economy?.costs){c.economy.costs=[c.economy.costs[0],PRIX.niveaux[0],PRIX.niveaux[1]];}
   else if(PRIX.decors[c.id]!=null&&c.economy?.costs)c.economy.costs=[PRIX.decors[c.id],0,0];
  }
 }
 const defaults=C.defaults,validate=C.validate,canPlace=C.canPlace;
 C.defaults=(...args)=>resetDecor(addDecorations(defaults(...args)));
 C.validate=(raw,...args)=>{
  // Les premières fontaines avaient des tables d’orientation vides dans les brouillons.
  if(raw?.catalog?.some(c=>approvedIds.has(c.id))){
   const repaired={...raw,catalog:raw.catalog.map(c=>approvedIds.has(c.id)?{...c}:c)};
   return resetDecor(validate(addDecorations(repaired),...args));
  }
  return resetDecor(addDecorations(validate(raw,...args)));
 };
 C.canPlace=function(scene,item,options){
  if(options?.roads||!approvedIds.has(item.type))return canPlace(scene,item,options);
  return C.footprint(item,scene).some(([x,y])=>x<-260||x>scene.width+260||y<0||y>scene.height)?'Trop au bord : ici, ce n’est que le décor autour de la carte':'';
 };
 const all=T.allItems,place=T.place,purchase=T.purchase;
 function fixedItems(scene){
  // Un décor créé dans l'atelier sans image n'est jamais proposé à Kira.
  const types=new Set(scene.catalog.filter(c=>c.category==='decoration'&&!seasonOf.has(c.id)&&c.levels?.[0]).map(c=>c.id));
  const slots=scene.items.filter(i=>types.has(i.type)).map(i=>({...i,sourceId:i.id,id:'fixed-decor-'+i.id}));
  for(const c of scene.catalog){
   if(!types.has(c.id)||slots.some(i=>i.type===c.id))continue;
   slots.push(C.copyGeometry(c,{id:'decor-slot-'+c.id,type:c.id,name:c.name,
    x:scene.width/2,y:scene.height/2,width:c.width,height:c.height,footW:c.footW,footH:c.footH,direction:'s',
    visit:{enabled:false,interior:false,dx:0,dy:0,stay:5,image:'',frames:1,fps:6}}));
  }
  for(const slot of slots)if(slot.type==='pavillon-repos'){
   slot.visit={...slot.visit,role:'shelter',enabled:true,interior:false,dx:0,dy:slot.footH/2+12,stay:35};
  }
  return slots.map(i=>({...i,startBuilt:false,fixedDecoration:true,level:1}));
 }
 T.allItems=function(scene){
  const types=new Set(scene.catalog.filter(c=>c.category!=='decoration').map(c=>c.id));
  const slots=fixedItems(scene);
  for(const i of slots){
   const p=this.records[i.id]?.decorPosition;
   if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){i.x=p.x;i.y=p.y;}
   // Posé en partie hors de la carte : joli décor, mais Cannelle ne peut pas aller jusqu'aux marches.
   if(i.visit?.enabled&&C.footprint(i,scene).some(([x])=>x<0||x>scene.width))i.visit={...i.visit,enabled:false};
  }
  const own=[...all.call(this,scene).filter(i=>types.has(i.type)),...slots];
  // Les décorations de Kira passent toujours en premier : si elle a déjà installé
  // quelque chose à l'emplacement d'une décoration de saison, celle-ci ne s'affiche pas.
  const box=i=>{const f=C.footprint(i,scene),xs=f.map(p=>p[0]),ys=f.map(p=>p[1]);return [Math.min(...xs)-6,Math.min(...ys)-6,Math.max(...xs)+6,Math.max(...ys)+6];};
  const taken=own.filter(i=>{
   if(i.fixedDecoration){const r=this.records[i.id];return !!r?.level&&!r.decorStored;}
   return String(i.id).startsWith('placed-');
  }).map(box);
  const free=i=>{const b=box(i);return !taken.some(t=>b[0]<t[2]&&b[2]>t[0]&&b[1]<t[3]&&b[3]>t[1]);};
  const season=scene.items.filter(i=>seasonOf.has(i.type)&&seasonOn(seasonOf.get(i.type))).map(i=>({...i,startBuilt:true,level:1,seasonalDecoration:true})).filter(free);
  return [...own,...season];
 };
 const townScene=T.scene;
 const lightsReady=new WeakSet();
 T.scene=function(base){
  const scene=townScene.call(this,base);
  if(scene===base||lightsReady.has(scene))return scene;
  scene.items=scene.items.filter(i=>!i.fixedDecoration||!this.records[i.id]?.decorStored);
  const installed=new Map(scene.items.filter(i=>i.fixedDecoration&&i.sourceId).map(i=>[i.sourceId,i]));
  for(const light of base.lights){
   const item=installed.get(light.itemId);
   if(!item)continue;
   const origin=base.items.find(i=>i.id===light.itemId);
   scene.lights.push({...light,itemId:item.id,x:item.x+light.x-origin.x,y:item.y+light.y-origin.y});
  }
  lightsReady.add(scene);
  return scene;
 };
 T.decorationError=function(scene,item){
  const placed=this.scene(scene).items.filter(i=>i.id!==item.id);
  const err=C.canPlace({...scene,items:placed},item,{roads:true});
  if(err)return err;
  const land=scene.zones.filter(z=>z.kind==='roam');
  // Hors de la carte (paysage des côtés), on regarde le terrain au bord de la carte à la même hauteur.
  const W=scene.width,foot=C.footprint(item,scene).map(([x,y])=>[Math.max(14,Math.min(W-14,x)),y]),outside=C.footprint(item,scene).some(([x])=>x<0||x>W);
  if(land.length&&!land.some(z=>C.contained(foot,z.points)))return 'Choisis un emplacement sur la terre ferme.';
  if(item.type==='pavillon-repos'&&!outside){
   const candidate={...scene,items:[...placed,item]},door=C.doorPoint(candidate,item);
   if(!root.CannelleLife.freeClear(candidate,door,door))return 'Laisse de la place devant les marches pour Cannelle.';
  }
  return '';
 };
 T.storeDecoration=function(scene,id){
  const item=this.allItems(scene).find(i=>i.fixedDecoration&&i.id===id);
  const record=item&&this.record(item);
  if(!this.available||!record?.level)return {ok:false,message:'Décoration indisponible.'};
  if(!record.decorStored){
   record.decorStored=true;
   this.save();
   if(!this.available){delete record.decorStored;return {ok:false,message:'Le retrait n’a pas pu être enregistré.'};}
  }
  return {ok:true,message:item.name+' : décoration rangée.'};
 };
 T.installDecoration=function(scene,id,point,wallet){
  const i=this.allItems(scene).find(i=>i.id===id&&i.fixedDecoration);
  if(!i||!scene.economy.enabled||!this.available||!point.every(Number.isFinite))return {ok:false,message:'Installation indisponible.'};
  const [x,y]=point,err=this.decorationError(scene,{...i,x,y});
  if(err)return {ok:false,message:err};
  const record=this.record(i);
  const previous=record.decorPosition;
  record.decorPosition={x,y};
  if(!record.level){
   const result=purchase.call(this,scene,id,wallet);
   if(!result.ok){
    if(previous)record.decorPosition=previous;else delete record.decorPosition;
    return result;
   }
  }else{
   const wasStored=record.decorStored;
   delete record.decorStored;
   this.save();
   if(!this.available){
    if(wasStored)record.decorStored=true;
    if(previous)record.decorPosition=previous;else delete record.decorPosition;
    return {ok:false,message:'Le placement n’a pas pu être enregistré.'};
   }
  }
  return {ok:true,message:i.name+' en place.'};
 };
 function ghostImages(im){
  return ['#19dc76','#fa353b'].map(color=>{
   const layer=document.createElement('canvas');layer.width=im.naturalWidth;layer.height=im.naturalHeight;
   const g=layer.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-atop';
   g.fillStyle=color;g.globalAlpha=.72;g.fillRect(0,0,layer.width,layer.height);return layer;
  });
 }
 function drawGhost(r,s,item,images,invalid){
  const b=C.itemBounds(s,item),g=r.ctx;g.save();g.globalAlpha=.8;
  g.drawImage(images[invalid?1:0],b.x,b.y,b.width,b.height);
  g.globalAlpha=1;g.strokeStyle=invalid?'#ff494b':'#38e988';g.lineWidth=2/r.camera.zoom;
  g.beginPath();C.footprint(item,s).forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.stroke();g.restore();
 }
 T.place=function(scene,type,point,wallet,size){
  const category=scene.catalog.find(c=>c.id===type)?.category;
  if(category==='building')return {ok:false,message:'Les bâtiments existants peuvent uniquement être améliorés.'};
  if(category==='decoration')return {ok:false,message:'Choisis la décoration à placer dans la boutique.'};
  return place.call(this,scene,type,point,wallet,size);
 };
 T.purchase=function(scene,id,wallet,now){
  const item=this.allItems(scene).find(i=>i.id===id),c=scene.catalog.find(c=>c.id===item?.type);
  if(c?.category==='building'&&!this.record(item).level)return {ok:false,message:'La construction de nouveaux bâtiments est désactivée.'};
  if(c?.category==='decoration')return {ok:false,message:'Choisis un emplacement sur la carte.'};
  return purchase.call(this,scene,id,wallet,now);
 };
 // Chaque calque occupe exactement le repère du fond. Il est composé une seule
 // fois, puis dessiné à sa profondeur pour que Cannelle passe devant ou derrière.
 const R=root.CannelleLandRenderer.prototype,draw=R.drawItem,destroy=R.destroy;
 R.drawItem=function(item,scene){
  if(!item.fixedDecoration)return draw.call(this,item,scene);
  const src=C.itemSources(scene,item),im=this.asset(src.base);if(!im)return;
  const night=this.asset(src.night),n=night?Number((C.weights(this.hour).night||0).toFixed(2)):0;
  const filter=this.itemLighting(scene,!!night);
  // Calque serré autour de la déco (au lieu d'un calque de la taille de toute la carte) et lumière
  // déjà appliquée dedans : chaque image ne coûte plus qu'un simple dessin, même la nuit, même avec
  // beaucoup de décos. Recomposé seulement quand l'heure, la météo ou le zoom changent vraiment.
  const scale=C.depthScale(scene,item.y),w=item.width*scale,h=item.height*scale,x0=item.x-w/2,y0=item.y-h;
  const density=Math.max(1,Math.min(3,Math.ceil((this.camera?.zoom||1)*(this.dpr||1)*4)/4));
  const ox=Math.floor(x0)-1,oy=Math.floor(y0)-1,cw=Math.ceil(x0+w)-ox+1,ch=Math.ceil(y0+h)-oy+1;
  const key=[src.base,src.night,x0,y0,w,h,density,filter,n].join('|');
  this.decorationLayers??=new Map();
  let L=this.decorationLayers.get(item.id);
  if(!L||L.key!==key){
   const c=document.createElement('canvas');c.width=Math.ceil(cw*density);c.height=Math.ceil(ch*density);
   const g=c.getContext('2d');g.scale(density,density);g.filter=filter;g.drawImage(im,x0-ox,y0-oy,w,h);
   if(night&&n>0){g.globalAlpha=n;g.drawImage(night,x0-ox,y0-oy,w,h);}
   L={key,canvas:c,ox,oy,cw:c.width/density,ch:c.height/density};this.decorationLayers.set(item.id,L);
  }
  this.ctx.drawImage(L.canvas,L.ox,L.oy,L.cw,L.ch);
 };
 R.destroy=function(){this.decorationLayers?.clear();destroy.call(this);};
 root.CannelleDecorations={slots:{},fixedItems,ghostImages,drawGhost,seasonal:seasonal.map(c=>c.id)};
})(window);

(function(root){
 'use strict';
 const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const raw=key=>{try{return localStorage.getItem(key);}catch{return null;}};
 const array=key=>{const value=get(key,[]);return Array.isArray(value)?value:[];};
  const baseArticles=[
  [
    "inconnu-92-petitions",
    "Des comptes détournés pour signer des pétitions : la piste « inconnu_92 »"
  ],
  [
    "pas-de-reseaux",
    "Pourquoi Cannelle n'a-t-il toujours aucun compte officiel sur les réseaux sociaux ?"
  ],
  [
    "cannelle-x-louis-vuitton",
    "Cannelle x Louis Vuitton : une collaboration exclusive dévoilée"
  ],
  [
    "cannelle-x-red-bull",
    "Cannelle x Red Bull : une canette collector en édition limitée"
  ],
  [
    "interview-confession-douche",
    "Cannelle se confie : « Au début, je pensais que la douche, c'était pour boire »"
  ],
  [
    "mystere-fake-pee",
    "Le mystère du « fake pee » : pourquoi Cannelle lève la patte sans jamais aller au bout ?"
  ],
  [
    "qui-est-shelby",
    "Mais qui est vraiment Shelby ? Toute l'histoire de cette rivalité de quartier"
  ],
  [
    "cannelle-x-pizza-hut",
    "Cannelle x Pizza Hut : un partenariat qui fait déjà jaser"
  ],
  [
    "chute-dans-les-escaliers",
    "Cannelle se confie sur une chute restée longtemps inexpliquée"
  ],
  [
    "concours-de-beaute-teaser",
    "Cannelle bientôt sur un concours de beauté ?"
  ],
  [
    "pourquoi-pas-reelu",
    "Pourquoi Cannelle ne s'est-il pas représenté à l'élection présidentielle américaine ?"
  ],
  [
    "origine-du-nom",
    "Les vraies raisons derrière le nom « Cannelle »"
  ],
  [
    "croquettes-bannies-enghien",
    "Les croquettes bientôt bannies à Enghien ? Cannelle veut aller plus loin"
  ],
  [
    "petition-sopk",
    "Cannelle se mobilise pour la recherche sur le SOPK"
  ],
  [
    "nouveau-jeu-teaser",
    "Un nouveau jeu Cannelle en préparation"
  ]
], petitions=[
  [
    "remboursement-livre",
    "Remboursez le livre inachevé de Cannelle"
  ],
  [
    "nuggets-gratuits",
    "Nuggets gratuits à vie pour tous les chiens"
  ],
  [
    "candidature-presidentielle",
    "Candidature officielle de Cannelle à l'élection présidentielle des États-Unis"
  ],
  [
    "prison-abandon",
    "Des peines de prison plus lourdes pour l'abandon d'un chien"
  ],
  [
    "amour-sucre-saison-2",
    "Une deuxième saga pour Amour Sucré"
  ],
  [
    "plus-grand-chihuahua",
    "Reconnaissance officielle de Cannelle comme le plus grand chihuahua du monde"
  ],
  [
    "plus-rapide-chihuahua",
    "Reconnaissance officielle de Cannelle comme le chihuahua le plus rapide du monde"
  ],
  [
    "investisseur-mysterieux",
    "Non au rachat de Cannelle World par un mystérieux investisseur milliardaire"
  ],
  [
    "carte-clash-royale",
    "Une carte Cannelle officielle dans Clash Royale"
  ],
  [
    "canari-disparu",
    "Lancement d'une enquête officielle sur la disparition d'un canari du quartier"
  ],
  [
    "recherche-sopk",
    "Financer enfin une vraie recherche sur le SOPK"
  ],
  [
    "enquete-snow-tenerife",
    "Enquête sur la situation de Snow, aperçu près du port de Los Cristianos, à Tenerife"
  ],
  [
    "rattrapage-examen-quiz",
    "Un rattrapage pour l'examen final du Quiz"
  ]
], riddles=[
  [
    "passeur",
    "Le passeur du lac"
  ],
  [
    "poules",
    "Poules et lapins"
  ],
  [
    "gants",
    "Dans le noir de la grange"
  ],
  [
    "leviers",
    "Les trois leviers du moulin"
  ],
  [
    "devinette",
    "Les devinettes de Pépin"
  ],
  [
    "b_points",
    "Les neuf points"
  ],
  [
    "coffres",
    "Les trois coffres d’Aurèle"
  ],
  [
    "cruches",
    "Les cruches de Berthe"
  ],
  [
    "allumettes",
    "Les allumettes de Gaspard"
  ],
  [
    "tarte",
    "L’interrogatoire de la tarte"
  ],
  [
    "carillon",
    "Le carillon de l’horloge"
  ],
  [
    "hanoi",
    "Les anneaux d’Ysolde"
  ],
  [
    "ponts",
    "Les ponts du marais"
  ],
  [
    "b_nenuphar",
    "Les nénuphars du Prince"
  ],
  [
    "code",
    "Le cadenas du temple"
  ],
  [
    "suite",
    "Le mur des symboles"
  ],
  [
    "miroirs",
    "Le rayon de lune"
  ],
  [
    "orgue",
    "La mélodie oubliée"
  ],
  [
    "banquet",
    "Le banquet d’Aliénor"
  ],
  [
    "pont",
    "Le pont dans la nuit"
  ],
  [
    "final",
    "Les cinq trésors du Roi"
  ],
  [
    "duel",
    "Le duel des deux frères"
  ],
  [
    "poids",
    "Les poids de l’herboriste"
  ],
  [
    "ages",
    "Les petits-enfants d’Yvon"
  ],
  [
    "lucioles",
    "Le tableau des lucioles"
  ],
  [
    "obelisques",
    "Les obélisques oubliés"
  ],
  [
    "sacs",
    "Les sacs de Nadir"
  ],
  [
    "signaux",
    "Les signaux de la tour"
  ],
  [
    "glissade",
    "Le lac gelé des cimes"
  ],
  [
    "wagonnets",
    "Les wagonnets de Gustave"
  ],
  [
    "anniversaire",
    "L’anniversaire de Rosa"
  ],
  [
    "chiots",
    "Les chapeaux du chenil"
  ],
  [
    "jumeaux",
    "Les palefreniers jumeaux"
  ],
  [
    "lanternes",
    "La galerie des lanternes"
  ],
  [
    "tresor",
    "Les douze nuggets du trésor"
  ]
], courseSouvenirs=[
  [
    "campagne",
    "Campagne"
  ],
  [
    "paris",
    "Paris"
  ],
  [
    "louvre",
    "Louvre"
  ],
  [
    "metro",
    "Metro"
  ],
  [
    "belgique",
    "Belgique"
  ],
  [
    "pays-bas",
    "Pays bas"
  ],
  [
    "allemagne",
    "Allemagne"
  ],
  [
    "suisse",
    "Suisse"
  ],
  [
    "italie",
    "Italie"
  ],
  [
    "grece",
    "Grece"
  ],
  [
    "turquie",
    "Turquie"
  ],
  [
    "inde",
    "Inde"
  ],
  [
    "chine",
    "Chine"
  ],
  [
    "japon",
    "Japon"
  ],
  [
    "new-york",
    "New york"
  ],
  [
    "far-west",
    "Far west"
  ],
  [
    "israel",
    "Israel"
  ],
  [
    "afghanistan",
    "Afghanistan"
  ],
  [
    "mexique",
    "Mexique"
  ],
  [
    "jungle",
    "Jungle"
  ],
  [
    "maroc",
    "Maroc"
  ],
  [
    "antarctique",
    "Antarctique"
  ],
  [
    "kenya",
    "Kenya"
  ],
  [
    "egypte",
    "Egypte"
  ],
  [
    "coree",
    "Coree"
  ],
  [
    "lune",
    "Lune"
  ],
  [
    "lune-cachee",
    "Lune cachee"
  ]
];
  const readingKey='cannelleLecturesVuesV1';
  function rememberReading(id){
    const known=array(readingKey);
    if(!known.includes(id))try{localStorage.setItem(readingKey,JSON.stringify([...known,id]));}catch{}
  }
  function observeReadings(){
    if(!window.IntersectionObserver)return;
    const selector='#rs-feed article[data-post^="journal-"],#ce-book-reader section h2';
    const visible=new IntersectionObserver(entries=>{
      for(const e of entries){
        if(!e.isIntersecting || document.hidden)continue;
        const post=e.target.dataset.post;
        const id=post || 'page-'+(Array.from(e.target.closest('dialog').querySelectorAll('section h2')).indexOf(e.target)+1);
        rememberReading(id);
        visible.unobserve(e.target);
      }
    });
    function watch(root){if(root.matches?.(selector))visible.observe(root);root.querySelectorAll?.(selector).forEach(el=>visible.observe(el));}
    const mutations=new MutationObserver(records=>{
      for(const r of records)for(const node of r.addedNodes)if(node.nodeType===1)watch(node);
    });
    const social=document.getElementById('reseau');
    if(social){watch(social);mutations.observe(social,{childList:true,subtree:true});}
    function watchBook(){
      const reader=document.querySelector('#ce-book-reader[open]');
      if(reader){watch(reader);mutations.observe(reader,{childList:true,subtree:true});}
    }
    document.addEventListener('toggle',e=>{if(e.target.id==='ce-book-reader')watchBook();},true);
    document.addEventListener('click',e=>{if(e.target.closest('[data-ce-read]'))queueMicrotask(watchBook);});
  }
  if(typeof document!=='undefined'){if(document.readyState==='complete')observeReadings();else document.addEventListener('DOMContentLoaded',observeReadings);}

  /* Le 100 % de Cannelle World, tel que Louis l'a défini :
     album complet, maison, bâtiments principaux de la ville au maximum, défis
     permanents, quiz (4 thèmes + examen passé une fois), mini-jeux (défis de
     Nuggets Blast, quête du Morpion, niveaux du Triomino), Clairval, Royaume
     des Énigmes terminé, Course de Cannelle en or, une commande, une pétition.
     progress() sert aussi au carnet secret de Cannelle. */
  function progress(){
    const rows=[], unavailable=[];
    function item(group,label,current,total=1){
      const n=Number(current);
      rows.push({group,label,current:Math.max(0,Math.min(total,Math.floor(n)||0)),total});
    }
    function provider(name,fn){
      try{fn();}catch{unavailable.push(name);}
    }
    provider('Album',()=>{
      const cards=window.CannelleAlbum.cards();
      if(!cards.length)throw Error();
      item('Album','Cartes de la collection',cards.filter(c=>c.owned).length,cards.length);
    });
    provider('Maison de Cannelle',()=>{
      const text=document.getElementById('uc-gauge-count')?.textContent.trim();
      const gauge=text?.match(/(\d+)\s*\/\s*(\d+)/);
      if(text==='Terminé'||raw('cannelle-univers-victory-once'))item('Maison de Cannelle','Objets et parties cachées',72,72);
      else if(gauge&&+gauge[2]>0)item('Maison de Cannelle','Objets et parties cachées',+gauge[1],+gauge[2]);
      else throw Error();
    });
    provider('Ville',()=>{
      const scene=window.CannelleLand.getScene(), records=get('cannelle-land-town-v1',{});
      for(const i of scene.items){
        const c=scene.catalog.find(c=>c.id===i.type);
        if(c?.category!=='building'||c.maxLevel<=1||!i.startBuilt&&!records[i.id]?.level)continue;
        const start=Math.max(1,i.level||1);
        if(c.maxLevel>start)item('Ville',c.name+' · niveau '+c.maxLevel,(records[i.id]?.level??start)-start,c.maxLevel-start);
      }
    });
    provider('Défis permanents',()=>{
      for(const d of window.cannelleProgressionDefis())item('Défis permanents',d.name,d.count,d.total);
    });
    const quiz=get('cannelleQuizThemeProgress',{});
    for(const [k,v] of Object.entries({animaux:'Animaux',geographie:'Géographie',genetique:'Génétique',histoire:'Histoire'}))item('Quiz','Les 100 questions · '+v,quiz[k]?.completed);
    const exams=[get('cannelleQuizExamResult',{}),...array('cannelleQuizExamHistory')];
    item('Quiz','Passer l’examen final une fois',exams.some(e=>e&&e.date&&!e.abandoned));
    const blast=get('cannelleBlastChallenges',{});
    item('Mini-jeux','Nuggets Blast · vider tout le plateau',blast.vide);
    item('Mini-jeux','Nuggets Blast · atteindre 1 000 points',blast.mille);
    item('Mini-jeux','Nuggets Blast · atteindre 10 000 points',blast.dixMille);
    item('Mini-jeux','Morpion · aller au bout du défi de Cannelle',get('cannelleMorpionQuest',{}).questResolved);
    const tri=get('cannelleTriominoProgress',{}).beaten||[];
    for(const [k,label] of Object.entries({chiot:'Chiot',normal:'Normal',ruse:'Rusé',champion:'Champion'}))item('Mini-jeux','Triomino · battre Cannelle en '+label,tri.includes(k));
    const activeStory=get('clairval-ch1-v8',{});
    for(let n=1;n<=15;n++){
      const flag=n===1?'chapterDone':'c'+n+'Done';
      const chapter=get('clairval-s1-fin-ch'+n,null);
      item('Amour Sucré 2','Terminer le chapitre '+n,!!(chapter?.F?.[flag]||activeStory.F?.[flag]||activeStory.ch>n));
    }
    const realm=get('royaume_enigmes_v1',{});
    item('Royaume des Énigmes','Ouvrir la porte du trône (fin du jeu)',realm.res?.final?.solved);
    const race=get('course_cannelle_v1',{});
    for(const [k,label] of [["campagne", "Campagne"], ["paris", "Paris"], ["louvre", "Louvre"], ["metro", "Métro"], ["belgique", "Belgique"], ["pays-bas", "Pays-Bas"], ["allemagne", "Allemagne"], ["suisse", "Suisse"], ["italie", "Italie"], ["grece", "Grèce"], ["turquie", "Turquie"], ["mer-morte", "Mer Morte"], ["israel", "Israël"], ["afghanistan", "Afghanistan"], ["inde", "Inde"], ["inde-rue", "Inde (la rue)"], ["chine", "Chine"], ["japon", "Japon"], ["new-york", "New York"], ["far-west", "Far West"], ["far-west-mine", "La mine d’or"], ["mexique", "Mexique"], ["jungle", "Jungle"], ["bresil-foret", "Forêt du jaguar"], ["bresil-mangrove", "Mangrove"], ["maroc", "Maroc"], ["marrakech", "Marrakech"], ["algerie", "Alger"], ["kenya", "Kenya"], ["egypte", "Égypte"], ["egypte-pyramide", "Approche de la pyramide"], ["coree", "Corée"], ["coree-base", "Corée (la base)"], ["lune", "Lune"], ["lune-base", "Lune (la base)"], ["lune-cachee", "Face cachée de la Lune"], ["antarctique", "Antarctique"], ["blizzard", "Blizzard"], ["antarctique-finale", "La dernière banquise"]])item('Course de Cannelle','Médaille d’or · '+label,(race.medals?.[k]||0)>=3);
    item('Boutique','Passer une commande',array('cannelleOrders').length>0);
    item('Pétitions','Signer une pétition',array('cannellePetitionsSigned').length>0);
    const done=rows.reduce((a,r)=>a+r.current,0),total=rows.reduce((a,r)=>a+r.total,0);
    return {rows,unavailable,done,total};
  }
  function complete(){
    const p=progress();
    return p.total>0 && p.unavailable.length===0 && p.done===p.total;
  }
 const storageKey='cannelleCabaneCaveV1';
 let state=raw(storageKey)||'locked';
 function save(next){localStorage.setItem(storageKey,next);state=next;}
 const original=CannelleLandCore.itemSources;
 CannelleLandCore.itemSources=function(scene,item){
  if(item.type==='casino')return {base:'images/cabane/'+(state==='open'?'ouverte':'fermee')+'.webp',night:'',snow:'',view:'s',fallback:false};
  return original(scene,item);
 };
 // 100 % atteint : la clé est « prête ». Le chibi l'annonce, puis Cannelle l'attend sur la
 // carte dans un cadeau doré (cadeaux.js) ; c'est en l'ouvrant que Kira obtient la clé.
 function checkKey(){if(state==='locked'){try{if(complete()){save('ready');root.dispatchEvent?.(new CustomEvent('cannelle:cle-prete'));}}catch{}}}
 function giveKey(){if(state==='open')return true;try{save('key');return true;}catch{return false;}}
 if(typeof root.addEventListener==='function'){
  root.addEventListener('focus',checkKey);
  setInterval(checkKey,30000); // la clé arrive aussi pendant qu'elle joue
  root.addEventListener('storage',e=>{if(e.key===storageKey||e.key===null)state=raw(storageKey)||'locked';});
 }
 function installCreatorKey(){
  const panel=document.getElementById('cr-panel');
  if(!panel || panel.dataset.cabaneKeyInstalled)return;
  panel.dataset.cabaneKeyInstalled='1';
  function render(){
   const host=panel.querySelector('.cr-testzone')||panel.querySelector('.cr-panel-head');
   if(!host)return;
   let button=host.querySelector('[data-cabane-key]');
   if(!button){
    button=document.createElement('button');button.type='button';button.className='cr-mini-btn';button.dataset.cabaneKey='';
    host.append(button);
   }
   button.onclick=()=>{
     try{
      // Lance la vraie séquence des 100 % (chibi, puis cadeau doré devant Cannelle).
      if(raw(storageKey)!=='open'){save('ready');localStorage.removeItem('cannelleCentPourCentAnnonce');root.dispatchEvent(new CustomEvent('cannelle:cle-prete'));}
      panel.querySelector('#cr-panel-close')?.click();
      render();
     }catch{button.textContent='Enregistrement impossible · Réessayer';}
    };
   const value=raw(storageKey);
   button.disabled=value==='key'||value==='open'||value==='ready';
   button.textContent=value==='open'?'Revoir le déverrouillage de la cabane':value==='key'?'Clé obtenue · Rendez-vous à la cabane':value==='ready'?'Séquence des 100 % en cours (carte)':'Tester la séquence des 100 %';
   if(value==='open'){
    button.disabled=false;
    button.onclick=()=>{panel.querySelector('#cr-panel-close')?.click();open(true);};
   }

  }
  new MutationObserver(render).observe(panel,{childList:true});
  root.addEventListener('storage',e=>{if(e.key===storageKey||e.key===null)render();});
  render();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installCreatorKey,{once:true});
 else installCreatorKey();
 document.addEventListener('click',e=>{if(e.target.closest?.('#cr-fab'))installCreatorKey();});
 /* Carnet secret de Cannelle : verrouillé par le mot de passe que Louis donne
    si elle bloque. Il liste ce qu'il reste à faire pour obtenir la clé. */
 const CARNET_KEY='cannelleCarnetSecretOuvert';
 const CARNET_HASH='b7e945ff75e9ee14a465d01926d603ce8fe3c27384c8895c7fb02a233475bf8a';
 const carnetNorm=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'');
 async function carnetCheck(value){
  const v=carnetNorm(value);
  try{
   const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v));
   return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')===CARNET_HASH;
  }catch{return v===['eiram','rutuf','nom','siuol'].join('').split('').reverse().join('');}
 }
 function carnetStyle(){
  if(document.querySelector('style[data-carnet]'))return;
  const st=document.createElement('style');st.dataset.carnet='';
  st.textContent=`.cn-open{margin:6px auto 0;border:1px dashed #a88a66;border-radius:999px;padding:8px 16px;background:#fff8ec;color:#5a3d2e;font:600 14px/1.2 system-ui,sans-serif;cursor:pointer}
.cn-open:hover{background:#fff1da}
.cn-box{margin:14px auto 0;max-width:460px;text-align:left;background:#fffaf1;border:1px solid #d9c6a8;border-radius:14px;padding:16px 18px;box-shadow:inset 0 0 0 4px #f5ead6}
.cn-box h3{margin:0 0 6px;font:600 20px/1.2 Georgia,serif;color:#452d34}
.cn-box p{margin:0 0 10px;font-size:14px;color:#5c4640}
.cn-form{display:flex;gap:8px}
.cn-form input{flex:1;min-width:0;border:1px solid #c9b391;border-radius:10px;padding:9px 12px;font:15px system-ui,sans-serif;background:#fff}
.cn-form button,.cn-close{border:0;border-radius:10px;padding:9px 14px;background:#6b4a36;color:#fff8ec;font:700 14px system-ui,sans-serif;cursor:pointer}
.cn-err{color:#a23a2a;font-weight:600;min-height:1.2em;margin:8px 0 0!important}
.cn-total{display:flex;align-items:center;gap:10px;margin:4px 0 12px}
.cn-bar{flex:1;height:10px;border-radius:99px;background:#eadcc4;overflow:hidden}
.cn-bar i{display:block;height:100%;background:linear-gradient(90deg,#d79a4c,#a8642f);border-radius:99px}
.cn-total b{font:700 15px system-ui,sans-serif;color:#6b4a36}
.cn-group{border-top:1px solid #eadcc4;padding:9px 0 7px}
.cn-group h4{display:flex;justify-content:space-between;gap:10px;margin:0;font:700 15px system-ui,sans-serif;color:#452d34}
.cn-group h4 span{font-weight:600;color:#8a6a52;white-space:nowrap}
.cn-group.ok h4 span{color:#3f7a46}
.cn-group ul{margin:6px 0 0;padding-left:18px;font-size:13.5px;color:#5c4640}
.cn-group li{margin:2px 0}
.cn-list{padding-right:2px}`;
  document.head.append(st);
 }
 function carnetList(box){
  const p=progress(), order=[], groups=new Map();
  for(const r of p.rows){if(!groups.has(r.group)){groups.set(r.group,[]);order.push(r.group);}groups.get(r.group).push(r);}
  const pct=p.total?Math.floor(p.done/p.total*100):0, shown=p.done===p.total&&!p.unavailable.length?100:Math.min(99,pct);
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let html='<h3>Le carnet secret de Cannelle</h3><p>Tout ce qu’il te reste à faire pour que Cannelle te donne la clé de la cabane.</p>'
   +'<div class="cn-total"><div class="cn-bar"><i style="width:'+shown+'%"></i></div><b>'+shown+' %</b></div><div class="cn-list">';
  for(const name of order){
   const rows=groups.get(name), d=rows.reduce((a,r)=>a+r.current,0), t=rows.reduce((a,r)=>a+r.total,0), left=rows.filter(r=>r.current<r.total);
   const count=rows.length===1&&rows[0].total>1?d+' / '+t:rows.filter(r=>r.current>=r.total).length+' / '+rows.length;
   html+='<section class="cn-group'+(left.length?'':' ok')+'"><h4>'+esc(name)+'<span>'+(left.length?count:'Terminé ✓')+'</span></h4>';
   if(left.length&&!(rows.length===1&&rows[0].total>1)){
    html+='<ul>'+left.slice(0,8).map(r=>'<li>'+esc(r.label)+(r.total>1?' ('+r.current+' / '+r.total+')':'')+'</li>').join('')+(left.length>8?'<li>… et '+(left.length-8)+' autres</li>':'')+'</ul>';
   }
   html+='</section>';
  }
  for(const name of p.unavailable)html+='<section class="cn-group"><h4>'+esc(name)+'<span>à vérifier</span></h4><ul><li>Ouvre cette partie du site une fois, puis reviens au carnet.</li></ul></section>';
  box.innerHTML=html+'</div>';
 }
 function carnet(entry){
  carnetStyle();
  const btn=document.createElement('button');btn.type='button';btn.className='cn-open';btn.textContent='🔒 Le carnet secret de Cannelle';
  entry.append(btn);
  btn.onclick=()=>{
   btn.remove();
   const box=document.createElement('div');box.className='cn-box';entry.append(box);
   if(raw(CARNET_KEY)==='1'){carnetList(box);return;}
   box.innerHTML='<h3>Le carnet secret de Cannelle</h3><p>Il est fermé par un mot de passe. Si tu bloques, demande-le à Louis&nbsp;!</p><form class="cn-form"><input type="password" autocomplete="off" aria-label="Mot de passe du carnet" placeholder="Mot de passe"><button type="submit">Ouvrir</button></form><p class="cn-err" role="status"></p>';
   const input=box.querySelector('input'),err=box.querySelector('.cn-err');
   input.focus();
   box.querySelector('form').onsubmit=async e=>{
    e.preventDefault();
    if(await carnetCheck(input.value)){try{localStorage.setItem(CARNET_KEY,'1');}catch{}carnetList(box);}
    else{err.textContent='Ce n’est pas le bon mot de passe. Demande-le à Louis\u00a0!';input.select();}
   };
  };
 }
 // Le carnet secret s'ouvre seulement en cliquant 6 fois de suite sur le logo en haut à gauche.
 function carnetDialog(){
  if(document.querySelector('dialog.cn-dialog'))return;
  carnetStyle();
  if(!document.querySelector('style[data-carnet-dialog]')){const st=document.createElement('style');st.dataset.carnetDialog='';st.textContent=`.cn-dialog{position:fixed;inset:0;margin:auto;border:0;padding:0;background:transparent;width:min(500px,94vw);height:fit-content;max-height:88vh;overflow:visible}
.cn-dialog::backdrop{background:rgba(30,18,8,.55)}
.cn-dialog .cn-box{margin:0;max-height:84vh;overflow:auto;position:relative;box-shadow:inset 0 0 0 4px #f5ead6,0 18px 50px rgba(0,0,0,.35)}
.cn-dialog .cn-x{position:absolute;top:-12px;right:-12px;z-index:2;width:34px;height:34px;border:0;border-radius:50%;background:#6b4a36;color:#fff8ec;font:700 20px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.3)}`;document.head.append(st);}
  const d=document.createElement('dialog');d.className='cn-dialog';d.setAttribute('aria-label','Le carnet secret de Cannelle');
  d.innerHTML='<button type="button" class="cn-x" aria-label="Fermer">×</button><div class="cn-host"></div>';
  document.body.append(d);
  const host=d.querySelector('.cn-host');carnet(host);host.querySelector('.cn-open')?.click();
  d.querySelector('.cn-x').onclick=()=>d.close();
  d.addEventListener('click',e=>{if(e.target===d)d.close();});
  d.addEventListener('close',()=>d.remove());
  d.showModal();host.querySelector('input')?.focus();
 }
 let logoClicks=[];
 document.addEventListener('click',e=>{
  if(!e.target.closest?.('header .logo, .logo[data-target]'))return;
  const t=performance.now();
  if(logoClicks.length&&t-logoClicks.at(-1)>1500)logoClicks=[];
  logoClicks.push(t);
  if(logoClicks.length>=6){logoClicks=[];setTimeout(carnetDialog,80);}
 },true);
 function open(replay=false){
  if(document.querySelector('dialog.cabane-album[open]'))return;
  if(!document.querySelector('link[data-cabane-album]')){
   const css=document.createElement('link');
   css.rel='stylesheet';css.href='cabane-album.css?v=lettre-3';css.dataset.cabaneAlbum='';
   document.head.append(css);
  }
  const modal=document.createElement('dialog');
  modal.className='cabane-album';
  modal.setAttribute('aria-label','La vieille cabane');
  modal.innerHTML='<button type="button" class="ca-close" aria-label="Fermer">×</button><main class="ca-stage"></main>';
  const stage=modal.querySelector('main'),close=modal.querySelector('.ca-close');
  const {photos,videos,mot}=root.CannelleCabane.souvenirs;
  let spread=0,phase,busy=false;
  const seenKey='cannelleCabaneAlbumFeuilleteV1';
  const reduced=()=>root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const q=s=>stage.querySelector(s);
  close.onclick=()=>modal.close();
  modal.onclose=()=>{modal.querySelector('video')?.pause();modal.remove();};
  function face(photoIndex){
   const page=document.createElement('div');page.className='paper';
   if(photoIndex<0){page.innerHTML='<div class="inscription"><i>Pour toi</i><h3>Mes premières<br>années</h3><span>✴</span></div>';return page;}
   const photo=photos[photoIndex];
   if(!photo)return page;
   const print=document.createElement('figure'),img=new Image(),cap=document.createElement('figcaption');
   img.src=photo.src;img.alt=photo.title;cap.textContent=photo.title;print.append(img,cap);page.append(print);return page;
  }
  function leather(){
   const panel=document.createElement('div');panel.className='leather';
   panel.innerHTML='<div class="gold-frame"><small>Pour toi</small><strong>L’album de<br><em>mon enfance</em></strong><span class="cameo"></span><i>Souvenirs de famille</i></div>';
   return panel;
  }
  function cover(){
   phase='cover';modal.className='cabane-album book-room';modal.setAttribute('aria-label','L’album de mon enfance');
   stage.innerHTML='<div class="cover-scene"><button class="closed-book" aria-label="Ouvrir l’album"></button></div><button class="book-action">Ouvrir l’album <span>→</span></button>';
   const front=q('.closed-book');front.append(leather());
   front.onclick=q('.book-action').onclick=()=>{if(busy)return;book();turn(0,'opening');};
  }
  function book(){
   phase='book';stage.innerHTML='<div class="spread"><div class="leftpage"></div><div class="rightpage"></div></div><div class="book-tools"><button data-prev>← Précédente</button><output aria-live="polite"></output><button data-next>Tourner la page →</button></div>';
   q('[data-prev]').onclick=()=>turn(spread-1);q('[data-next]').onclick=advance;
   q('.rightpage').onclick=advance;q('.leftpage').onclick=()=>turn(spread-1);
  }
  function advance(){if(spread*2+1>=photos.length)turn(spread,'closing');else turn(spread+1);}
  function turn(to,mode){
   if(busy||to<0)return;busy=true;
   const from=spread,back=to<from,box=q('.spread'),left=q('.leftpage'),right=q('.rightpage');
   const leaf=document.createElement('div');leaf.className='leaf'+(back?' reverse':'');
   const front=document.createElement('div'),rear=document.createElement('div');front.className='leaf-front';rear.className='leaf-rear';
   if(mode==='closing'){
    leaf.classList.add('reverse');front.append(face(2*from-1));rear.append(leather());left.replaceChildren();
   }else if(mode==='opening'){
    left.replaceChildren();right.replaceChildren(face(0));front.append(leather());rear.append(face(-1));
   }else if(back){
    left.replaceChildren(face(2*to-1));front.append(face(2*from-1));rear.append(face(2*to));
   }else{
    right.replaceChildren(face(2*to));front.append(face(2*from));rear.append(face(2*to-1));
   }
   leaf.append(front,rear);box.append(leaf);
   const dir=leaf.classList.contains('reverse')?1:-1;
   const anim=leaf.animate([{transform:'rotateY(0deg)'},{transform:'rotateY('+dir*74+'deg) rotateZ('+dir*.9+'deg)',offset:.42},{transform:'rotateY('+dir*180+'deg)'}],{duration:reduced()?0:mode?1000:830,easing:'cubic-bezier(.42,.02,.18,1)',fill:'forwards'});
   anim.finished.then(()=>{
    if(!modal.open)return;
    if(mode==='closing'){try{localStorage.setItem(seenKey,'1');}catch{}busy=false;gallery();return;}
    spread=to;left.replaceChildren(face(2*to-1));right.replaceChildren(face(2*to));leaf.remove();busy=false;
    q('[data-prev]').disabled=!spread;
    q('[data-next]').textContent=2*to+1>=photos.length?'Refermer l’album →':'Tourner la page →';
    q('output').textContent=(to?2*to+'–':'')+Math.min(photos.length,2*to+1)+' / '+photos.length;
    if(mode==='opening')q('[data-next]').focus({preventScroll:true});
   });
  }
  let category='photos',selected=0;
  function gallery(){
   phase='gallery';modal.className='cabane-album archive-room';modal.setAttribute('aria-label','L’album secret');
   stage.innerHTML='<div class="archive-head"><h2>L’album<br><i>secret.</i></h2><div class="filmstrip" aria-hidden="true"></div></div><nav class="archive-nav" aria-label="Collections"></nav><div class="archive-grid"></div>';
   [0,14,18].forEach(i=>{if(photos[i]){const img=new Image();img.alt='';img.src=photos[i].thumb;q('.filmstrip').append(img);}});
   const tabs=[['photos','Photographies',photos.length],['films','Films',videos.length]];
   if(mot)tabs.push(['mot','Pour toi',1]);
   for(const [key,label,qty] of tabs){
    const b=document.createElement('button');b.innerHTML='<span></span><small></small>';b.firstChild.textContent=label;b.lastChild.textContent=qty;b.setAttribute('aria-pressed',String(category===key));b.onclick=()=>{category=key;gallery();};q('.archive-nav').append(b);
   }
   q('.archive-grid').classList.toggle('lettre',category==='mot');
   if(category==='mot'){
    // Le mot de Louis. La première fois : une enveloppe posée sur une table, à côté d'une rose (film 3D).
    // Un clic l'ouvre, la lettre en sort et vient vers nous ; on peut alors la lire. Ensuite : la lettre directement.
    const grid=q('.archive-grid'),vuKey='cannelleCabaneLettreOuverteV1';
    const ecrire=arrive=>{
     grid.replaceChildren();
     const lettre=document.createElement('article');lettre.className='ca-lettre'+(arrive?' arrive':'');
     for(const bloc of mot.split(/\n\s*\n/)){const p=document.createElement('p');p.textContent=bloc.trim();lettre.append(p);}
     const signe=document.createElement('p');signe.className='ca-signe';signe.textContent='Louis';lettre.append(signe);
     const revoir=document.createElement('button');revoir.type='button';revoir.className='ca-revoir';revoir.textContent='Revoir l’ouverture de l’enveloppe';
     revoir.onclick=()=>enveloppe();
     grid.append(lettre,revoir);
     if(arrive)grid.scrollIntoView({block:'start',behavior:'smooth'});
    };
    const enveloppe=()=>{
     grid.replaceChildren();
     const scene=document.createElement('section');scene.className='ca-enveloppe';
     scene.innerHTML='<button type="button" class="ca-env-ecran" aria-label="Ouvrir l’enveloppe"><video muted playsinline preload="auto" poster="images/cabane/lettre/attente.jpg" aria-hidden="true"></video><span class="ca-env-fondu" aria-hidden="true"></span></button><div class="ca-env-bas"><div><small>Pour toi</small><h3>Une lettre t’attend</h3></div><button type="button" class="ca-env-ouvrir">Ouvrir l’enveloppe</button></div>';
     grid.append(scene);
     const video=scene.querySelector('video'),ecran=scene.querySelector('.ca-env-ecran'),bouton=scene.querySelector('.ca-env-ouvrir');
     let lance=false;
     const fin=()=>{if(!scene.isConnected)return;try{localStorage.setItem(vuKey,'1');}catch{}scene.classList.add('fini');setTimeout(()=>{if(scene.isConnected)ecrire(true);},520);};
     const rate=()=>{if(!scene.isConnected)return;try{localStorage.setItem(vuKey,'1');}catch{}ecrire(true);};
     const ouvrir=()=>{
      if(lance)return;lance=true;bouton.disabled=true;bouton.textContent='…';ecran.classList.add('joue');
      video.src='images/cabane/lettre/ouverture.mp4';video.muted=true;video.onended=fin;video.onerror=rate;
      video.play().catch(rate);
     };
     ecran.onclick=bouton.onclick=ouvrir;
     setTimeout(()=>{if(scene.isConnected)scene.scrollIntoView({block:'end',behavior:'smooth'});},60);
    };
    if(raw(vuKey)==='1'||reduced())ecrire(false);else enveloppe();
    return;
   }
   const films=category==='films',items=films?videos:photos;
   q('.archive-grid').classList.toggle('cinema',films);
   items.forEach((item,i)=>{
    const b=document.createElement('button');b.className='archive-card';
    const img=new Image();img.alt='';img.loading='lazy';img.src=films?item.poster:item.thumb;
    const wrap=document.createElement('span');wrap.className='archive-thumb';wrap.append(img);
    if(films){const play=document.createElement('i');play.textContent='▶';play.setAttribute('aria-hidden','true');wrap.append(play);}
    const label=document.createElement('strong');label.textContent=item.title;b.append(wrap,label);b.onclick=()=>view(i);q('.archive-grid').append(b);
   });
   q('.archive-nav [aria-pressed="true"]').focus({preventScroll:true});
  }
  function view(i){
   modal.querySelector('video')?.pause();
   phase='view';selected=i;
   const films=category==='films',items=films?videos:photos,item=items[i];
   stage.innerHTML='<div class="archive-view"><button class="back-archive">← L’album</button><div class="projection"></div><div class="viewer-foot"><h2></h2><nav><button data-prev aria-label="Souvenir précédent">←</button><output></output><button data-next aria-label="Souvenir suivant">→</button></nav></div></div>';
   const media=document.createElement(films?'video':'img');
   if(films){media.controls=true;media.playsInline=true;media.preload='metadata';media.poster=item.poster;media.setAttribute('aria-label',item.title);}else media.alt=item.title;
   media.src=item.src;q('.projection').append(media);q('h2').textContent=item.title;q('output').textContent=(i+1)+' / '+items.length;
   q('[data-prev]').disabled=!i;q('[data-next]').disabled=i===items.length-1;
   q('[data-prev]').onclick=()=>view(i-1);q('[data-next]').onclick=()=>view(i+1);
   q('.back-archive').onclick=()=>{media.pause?.();gallery();stage.querySelectorAll('.archive-card')[selected]?.focus();};q('.back-archive').focus();
  }
  function entrance(){
   phase='entry';
   stage.innerHTML='<section class="ca-entry"><img class="ca-ruin" src="images/cabane/fermee.webp" alt=""><h2>La vieille cabane</h2><p></p></section>';
   const entry=stage.firstElementChild,status=entry.querySelector('p');
   if(state==='ready'){status.textContent='La trappe est toujours fermée… Mais Cannelle a l’air d’avoir quelque chose pour toi. Va le voir sur la carte !';return;}
   if(state!=='key' && !(replay===true && state==='open')){status.textContent='La trappe est fermée à clé. Cannelle garde la clé bien cachée : il faut terminer tout Cannelle World pour l’obtenir.';return;}
   modal.classList.add('key-cinema');
   stage.innerHTML='<section class="key-detail"><button type="button" class="key-screen" aria-label="Insérer et tourner la clé"><video muted playsinline preload="none" poster="images/cabane/serrure/attente.jpg" aria-hidden="true"></video></button><div class="key-caption"><div><small>La vieille cabane</small><h2>La serrure de la trappe</h2></div><button type="button" class="key-start">Tourner la clé</button></div><p role="status"></p></section>';
   const video=q('video'),trigger=q('.key-start'),screen=q('.key-screen'),notice=q('[role=status]');
   let playing=false,skip=false;
   function enterAlbum(){
    if(!modal.open||phase!=='entry')return;
    if(state!=='open'){
     try{save('open');}catch{playing=false;skip=true;trigger.disabled=false;trigger.textContent='Réessayer';notice.textContent='Impossible d’enregistrer l’ouverture.';return;}
    }
    if(raw(seenKey)==='1')gallery();else cover();
   }
   function failed(){
    if(!modal.open||phase!=='entry')return;
    playing=false;skip=true;trigger.disabled=false;trigger.textContent='Ouvrir la trappe';notice.textContent='La vidéo de la serrure est indisponible.';
   }
   function unlock(){
    if(playing)return;
    if(reduced()||skip){enterAlbum();return;}
    playing=true;trigger.disabled=true;trigger.textContent='Déverrouillage…';
    video.src='images/cabane/serrure/deverrouillage.mp4';
    video.muted=true;video.onended=enterAlbum;video.onerror=failed;video.play().catch(failed);
   }
   screen.onclick=trigger.onclick=unlock;
  }
  modal.onkeydown=e=>{
   if(!['book','view'].includes(phase)||e.target.closest('video')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();stage.querySelector(e.key==='ArrowLeft'?'[data-prev]':'[data-next]').click();
  };
  document.body.append(modal);checkKey();
  if(state==='open' && replay!==true){if(raw(seenKey)==='1')gallery();else cover();}else entrance();
  modal.showModal();
 }
 root.CannelleCabane={open,checkKey,giveKey,progres:()=>progress(),state:()=>state,souvenirs:{photos:["Le bonnet à pompon", "Dans le grand miroir", "Sous le mobile", "Les bras grands ouverts", "Les pieds en l’air", "Entre deux girafes", "La petite cuillère", "Il en reste sur le menton", "Au réveil", "Les mains sur le drap", "Par-dessus le bord du parc", "Tous au salon", "Le biberon sur le canapé", "Une grimace au jardin", "Les pieds dans les vagues", "Le seau vert", "Du sable dans la pelle", "Un doigt devant l’objectif", "Les yeux dans les yeux"].map((title,i)=>({title,src:'images/cabane/album/'+(i+1)+'.webp',thumb:'images/cabane/album/'+(i+1)+'-mini.webp'})),videos:[{"src": "images/cabane/films/20080605131356.mp4", "poster": "images/cabane/films/20080605131356.webp", "title": "5 juin 2008 · 13 h 13"}, {"src": "images/cabane/films/20080611192114.mp4", "poster": "images/cabane/films/20080611192114.webp", "title": "11 juin 2008 · 19 h 21"}, {"src": "images/cabane/films/20080628154913.mp4", "poster": "images/cabane/films/20080628154913.webp", "title": "28 juin 2008 · 15 h 49"}, {"src": "images/cabane/films/20080628161657.mp4", "poster": "images/cabane/films/20080628161657.webp", "title": "28 juin 2008 · 16 h 16"}, {"src": "images/cabane/films/20080628161812.mp4", "poster": "images/cabane/films/20080628161812.webp", "title": "28 juin 2008 · 16 h 18"}],mot:'Félicitations, tu as terminé le site ! J’espère que tu as passé du bon temps dessus et qu’il t’a plu. Je sais à quel point Cannelle est ce qui compte le plus pour toi, alors je ne pouvais pas me tromper en te faisant ce cadeau.\n\nÀ l’heure où je t’écris ces mots, nous sommes la veille de ton anniversaire. J’aurais voulu avoir encore plus de temps pour peaufiner certaines choses et ajouter encore plus de contenu, mais je n’arrive jamais à m’arrêter, alors tant mieux.\n\nJ’ai vraiment pris du plaisir à créer ce site pour toi. J’aime créer les choses à ma manière, et encore plus quand il s’agit de toi. Je veux que tu saches que je t’aime plus que tout au monde : même si on me proposait l’univers, je te choisirais toi, sans hésiter. Tu es et tu seras toujours la plus belle chose qui me soit jamais arrivée.'}};
})(window);
