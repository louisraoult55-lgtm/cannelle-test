/* Cannelle World — factures, bonheur de la ville, visites et friandises.
   Configuration dans la scène ; progression du visiteur stockée séparément. */
(function(root){
 'use strict';
 if(root.CannelleProgression)return;
 const C=root.CannelleLandCore,E=root.CannelleEconomy,L=root.CannelleLife,Care=root.CannelleCare;
 const FOODS={crepes:{name:'Crêpes',cost:20,hunger:50,energy:4,envie:.9},nuggets:{name:'Nuggets',cost:30,hunger:70,energy:6,envie:1},poulet:{name:'Poulet',cost:45,hunger:95,energy:10,envie:1},eau:{name:'Eau',cost:10,hunger:0,energy:0,water:true,envie:1},croquettes:{name:'Croquettes',cost:8,hunger:55,energy:5,envie:.3}};
 // Les croquettes n'apparaissent dans la boutique qu'une fois leur image ajoutée (images/repas/croquettes).
 let croquettesOk=false;{const im=new Image();im.onload=()=>{croquettesOk=true;};im.src='images/repas/croquettes.webp';}
 const saucissesOk=false; // saucisses retirées du jeu
 // Envie d'aller manger ou boire ce qu'on lui a posé. Il ne voit pas ce qui est trop loin ; plus il a faim
 // (ou soif), plus il y va ; on peut l'encourager en cliquant sur l'assiette ; les croquettes, il faut insister.
 const incites=new Map(),refus=new Map(); // refus : il a décidé de ne pas y aller, il ne se repose la question qu'un peu plus tard
 function envie(base,a,item){
  const f=FOODS[item.type]||{envie:1.2},d=Math.hypot(item.x-a.x,item.y-a.y),inc=incites.get(item.id),n=inc&&Date.now()-inc.t<30000?inc.n:0;
  if(d>(n?750:430))return 0; // à l'autre bout de la carte : il ne le voit pas
  const besoin=f.water?(a.thirst||0):(a.hunger||0),gout=f.envie??1;
  let p=besoin>=75?1:besoin>=50?.55:besoin>=30?.22:.06;
  if(d<160)p+=.15; // posé juste devant lui
  p+=n*.22;
  return Math.max(0,Math.min(1,p*gout+(gout<.5&&n>=4?.35:0)));
 }
 const isFood=type=>type==='nugget-doree'||!!FOODS[type];
 const clearScenes=new WeakMap();function withoutFood(scene){if(!clearScenes.has(scene))clearScenes.set(scene,{...scene,items:scene.items.filter(i=>!isFood(i.type))});return clearScenes.get(scene);}
 const oldWalkable=C.walkable;C.walkable=(scene,a,b)=>oldWalkable(withoutFood(scene),a,b);
 function mealPoint(scene,item,cfg=scene.dog){let y=item.y;for(let n=0;n<3;n++)y=item.y-item.height*.5*C.depthScale(scene,item.y)+(cfg.anchorY-.805)*cfg.size*C.depthScale(scene,y);return [item.x,y];}
 const KEY='cannelle-land-progression-v1',DAY=86400000,sceneStores=new WeakMap(),townStores=new WeakMap();
 const DEFAULTS={enabled:true,bills:{enabled:true,days:5,electricity:70,gas:40,image:''},happiness:{max:1000,upgrade:100,decoration:20,variety:15,perType:3,rewardCoins:1000,rewardTreats:3,royalImage:'images/vie-ville/maison-royale.webp'},grooming:{stay:20,shineSeconds:180,cooldownSeconds:300},golden:{cost:450,seconds:120}};
 function entry(id,name,category,role,image,cost,width,height,footW,footH){return {id,name,category,role,target:'',benefit:'',maxLevel:1,levels:[image,'',''],night:'',width,height,footW,footH,economy:{costs:[cost,0,0],rates:[0,0,0],caps:[0,0,0]}};}
 function upgrade(raw){
  const s=C.clone(raw);if(s?.schema!=='cannelle-land')return s;
  const p=s.progression||{};s.progression={...C.clone(DEFAULTS),...p};for(const k of ['bills','happiness','grooming','golden'])s.progression[k]={...DEFAULTS[k],...p[k]};
  const defs=[entry('salon-toilettage','Salon de toilettage','building','shop','images/vie-ville/toilettage.webp',300,150,133,95,35),entry('nugget-doree','Nugget dorée','food','none','images/vie-ville/nugget-doree.webp',450,26,26,12,8),entry('statue-bonheur','Statue du bonheur','decoration','landmark','images/vie-ville/statue-bonheur.webp',700,60,80,30,20)];
  defs[0].benefit='Cannelle y entre pour un toilettage et ressort tout brillant.';defs[1].benefit='Une friandise rare : une traînée dorée suit Cannelle après son repas.';defs[2].benefit='Récompense exclusive du bonheur maximal. Le premier exemplaire est offert.';defs[2].rewardOnly=true;
  for(const [id,f] of Object.entries(FOODS)){const d=entry(id,f.name,'food','none','images/repas/'+id+'.png',f.cost,32,22,24,12);d.benefit=f.water?'Une gamelle d’eau à placer pour Cannelle.':'Une assiette à placer : Cannelle vient manger.';defs.push(d);}
  for(const d of defs)if(!s.catalog.some(c=>c.id===d.id))s.catalog.push(d);
  for(const c of s.catalog)if(FOODS[c.id]&&/\.png$/.test(c.levels?.[0]||''))c.levels[0]='images/repas/'+c.id+'.webp'; // (les repas sont en .webp)
  for(const c of s.catalog)if(FOODS[c.id])c.benefit=FOODS[c.id].water?'Une bouteille à verser toi-même dans son bol d’eau.':c.id==='croquettes'?'À verser toi-même dans sa gamelle.':'À poser toi-même dans son assiette : Cannelle vient manger.';
  s.catalog.find(c=>c.id==='nugget-doree').economy.costs[0]=s.progression.golden.cost;
  s.progressionVersion=1;return s;
 }
 const baseDefaults=C.defaults,baseValidate=C.validate;
 C.defaults=()=>baseValidate(upgrade(baseDefaults()));
 C.validate=raw=>{
  const s=baseValidate(upgrade(raw)),p=s.progression;
  const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
  if(typeof p.enabled!=='boolean'||typeof p.bills.enabled!=='boolean'||!integer(p.bills.days,1,365)||!integer(p.bills.electricity,0,100000)||!integer(p.bills.gas,0,100000)||!C.safeSource(p.bills.image))throw Error('Projet invalide : factures');
  if(!['max','upgrade','decoration','variety','perType','rewardCoins','rewardTreats'].every(k=>integer(p.happiness[k],k==='max'||k==='perType'?1:0,k==='perType'?100:k==='rewardTreats'?100:1000000))||!C.safeSource(p.happiness.royalImage))throw Error('Projet invalide : bonheur');
  if(!integer(p.grooming.stay,5,300)||!integer(p.grooming.shineSeconds,1,86400)||!integer(p.grooming.cooldownSeconds,0,86400)||!integer(p.golden.cost,0,100000)||!integer(p.golden.seconds,1,86400))throw Error('Projet invalide : effets spéciaux');
  return s;
 };
 function billSession(){try{return Math.max(0,Number(root.cannelleGetAlertSessionCount?.()??root.localStorage?.getItem('cannelleAlerteSessionCount'))||0);}catch{return 0;}}
 const blank=()=>({version:1,anchor:null,lastPeriod:0,pending:null,paid:0,billsShown:false,points:0,upgrades:{},decorations:{},claimed:false,statueGift:0,treats:0,royal:false,effects:{goldenUntil:0,shineUntil:0},consumed:{},groomed:{},celebrateUntil:0});
 function normalized(r){
  const s=blank();if(!r||r.version!==1)return s;
  for(const k of ['anchor','lastPeriod','paid','points','statueGift','treats','celebrateUntil'])if(Number.isFinite(r[k])&&r[k]>=0)s[k]=r[k];
  for(const k of ['claimed','royal'])s[k]=r[k]===true;
  for(const k of ['upgrades','decorations','consumed','groomed'])if(r[k]&&typeof r[k]==='object'&&!Array.isArray(r[k]))s[k]=C.clone(r[k]);
  for(const k of ['goldenUntil','shineUntil'])if(Number.isFinite(r.effects?.[k]))s.effects[k]=Math.max(0,r.effects[k]);
  if(r.pending&&['period','electricity','gas','createdAt'].every(k=>Number.isFinite(r.pending[k])&&r.pending[k]>=0))s.pending=C.clone(r.pending);
  // Les anciennes factures déjà payées ne doivent pas revenir après la mise à jour.
  s.billsShown=r.billsShown===true||s.paid>0;
  return s;
 }
 class Progress {
  constructor(storage){this.storage=storage;this.available=true;this.data=blank();this.reload();}
  reload(){try{const raw=this.storage?.getItem(KEY);if(raw)this.data=normalized(JSON.parse(raw));}catch{this.available=false;}return this.data;}
  save(){try{this.storage?.setItem(KEY,JSON.stringify(this.data));return true;}catch{this.available=false;return false;}}
  visit(scene,now=Date.now(),session=billSession()){
   const p=scene.progression;if(!p?.enabled||!p.bills.enabled)return null;
   this.reload();const d=this.data;
   if(d.billsShown||session<8)return null;
   // Une seule facture, sans cumul ni délai en jours, même pour une ancienne sauvegarde.
   if(!d.pending?.oneTime){d.pending={period:1,electricity:p.bills.electricity,gas:p.bills.gas,createdAt:now,oneTime:true};this.save();}
   return d.pending;
  }
  showBills(scene,session=billSession()){
   if(!this.visit(scene,Date.now(),session))return false;
   this.data.billsShown=true;
   if(!this.save()){this.data.billsShown=false;return false;}
   return true;
  }
  dismissBills(){this.reload();if(!this.data.billsShown)return;this.data.pending=null;this.save();}
  pay(scene,wallet,now=Date.now()){
   this.reload();const b=this.data.pending;if(!scene.progression.enabled||!scene.progression.bills.enabled||!this.data.billsShown||!b)return {ok:false,message:'Aucune facture à payer.'};
   const total=b.electricity+b.gas;if(total&&(!wallet||wallet.balance()<total))return {ok:false,message:'Pas assez de Nuggets. La facture reste en attente.'};
   const before=C.clone(this.data);this.data.pending=null;this.data.paid++;
   if(!this.save()){this.data=before;return {ok:false,message:'Sauvegarde indisponible. Aucun paiement effectué.'};}
   if(total&&wallet.spend(total)!==true){this.data=before;this.save();return {ok:false,message:'Le paiement a échoué. La facture reste en attente.'};}
   return {ok:true,message:'PAYÉ · Merci ! Les bills sont réglées.',cost:total};
  }
  sync(scene,town){
   if(!scene.progression?.enabled)return;this.reload();const d=this.data,h=scene.progression.happiness;let changed=false;const counts={};
   for(const i of town.allItems(scene)){
    const c=scene.catalog.find(c=>c.id===i.type),r=town.record(i);if(!c||!r.level)continue;
    if(c.category==='building'){
     const highest=Math.min(r.level,c.maxLevel),previous=Number(d.upgrades[i.id])||1;
     if(highest>previous){d.points+=(highest-previous)*h.upgrade;d.upgrades[i.id]=highest;changed=true;}
    }else if(c.category==='decoration'&&!c.rewardOnly)counts[c.id]=(counts[c.id]||0)+1;
   }
   for(const [type,count]of Object.entries(counts)){const n=Math.min(h.perType,count),prev=Number(d.decorations[type])||0;if(n>prev){d.points+=(n-prev)*h.decoration+(prev===0?h.variety:0);d.decorations[type]=n;changed=true;}}
   d.points=Math.min(h.max,d.points);if(changed)this.save();
  }
  claim(scene,wallet,now=Date.now()){
   this.reload();const d=this.data,h=scene.progression.happiness;
   if(!scene.progression.enabled||d.claimed||d.points<h.max)return {ok:false,message:'La récompense n’est pas disponible.'};
   if(h.rewardCoins&&(!wallet?.earn||wallet.canEarn?.()===false))return {ok:false,message:'Portefeuille indisponible. Ta récompense reste disponible.'};
   const before=wallet?.balance?.()||0,snapshot=C.clone(d);
   d.claimed=true;d.royal=true;d.statueGift=1;d.treats+=h.rewardTreats;d.celebrateUntil=now+20000;
   if(!this.save()){this.data=snapshot;return {ok:false,message:'Sauvegarde indisponible. Ta récompense reste à récupérer.'};}
   if(h.rewardCoins){const result=wallet.earn(h.rewardCoins,'Bonheur maximal de Cannelle');if(result===false||(wallet.balance?.()??before)<before+h.rewardCoins){this.data=snapshot;this.save();return {ok:false,message:'La récompense n’a pas pu être versée.'};}}
   return {ok:true,message:'Fête de Cannelle ! Maison royale, '+h.rewardCoins+' Nuggets et '+h.rewardTreats+' nuggets dorées débloqués.'};
  }
  consume(scene,id,type='nugget-doree',now=Date.now()){
   this.reload();if(this.data.consumed[id])return false;
   const before=C.clone(this.data);this.data.consumed[id]=now;if(type==='nugget-doree')this.data.effects.goldenUntil=Math.max(now,this.data.effects.goldenUntil)+scene.progression.golden.seconds*1000;if(!this.save()){this.data=before;return false;}return true;
  }
  groom(scene,id,now=Date.now()){this.reload();this.data.groomed[id]=now;this.data.effects.shineUntil=now+scene.progression.grooming.shineSeconds*1000;this.save();}
 }
 function forTown(town){if(!townStores.has(town))townStores.set(town,new Progress(town.storage));return townStores.get(town);}
 // Town progression never changes the authored scene or the player's existing wallet.
 const tp=E.Town.prototype,oldScene=tp.scene,oldOffer=tp.offer,oldPlace=tp.place,oldPurchase=tp.purchase;
 tp.offer=function(scene,id){const o=oldOffer.call(this,scene,id);if(!o)return o;const p=forTown(this);p.reload();o.locked=!!o.catalog.rewardOnly&&!p.data.claimed;if(id==='statue-bonheur'&&p.data.statueGift>0)o.cost=0;if(id==='nugget-doree'){o.slot=null;o.cost=p.data.treats>0?0:scene.progression.golden.cost;o.gift=p.data.treats>0;}return o;};
 tp.place=function(scene,type,point,wallet,size){
  const p=forTown(this),o=this.offer(scene,type);if(o?.locked)return {ok:false,message:'Atteins le bonheur maximal pour débloquer cette décoration.'};
  if(isFood(type)){
   if(!scene.progression.enabled)return {ok:false,message:'Les friandises sont désactivées.'};
   const test=C.copyGeometry(o.catalog,{...o.catalog,id:'food-preview',type,x:point[0],y:point[1],direction:'s',level:1});
   if(this.allItems(scene).filter(i=>isFood(i.type)&&!p.data.consumed[i.id]).length>=3)return {ok:false,message:'Trois assiettes ou gamelles maximum. Laisse Cannelle terminer.'};
   if(!this.available)return {ok:false,message:'Sauvegarde indisponible : aucun repas acheté.'};
   if(!this.liveActor||this.liveActor.visit||this.liveActor.carry)return {ok:false,message:'Attends que Cannelle soit disponible sur la carte.'};
   const base=this.scene(scene),door=mealPoint(base,test);
   const action=FOODS[type]?.water?'drink':'eat';if(!Care.has(scene.dog,action,0))return {ok:false,message:'La pose '+action+' de face doit être disponible avant de servir.'};
   if(!L.freeClear(base,door,door)||!scene.dog.freedom?.enabled||(this.liveActor&&!L.freePath(base,[this.liveActor.x,this.liveActor.y],door,true)))return {ok:false,message:'Pose la nourriture sur un passage accessible à Cannelle (promenade libre activée).'};
  }
  const result=oldPlace.call(this,scene,type,point,wallet,size);
  if(result.ok){if(type==='nugget-doree'&&p.data.treats>0)p.data.treats--;if(type==='statue-bonheur'&&p.data.statueGift>0)p.data.statueGift--;p.save();p.sync(scene,this);}
  return result;
 };
 tp.purchase=function(scene,id,wallet,now){const item=this.allItems(scene).find(i=>i.id===id),p=forTown(this),o=item?this.offer(scene,item.type):null;if(o?.locked)return {ok:false,message:'Bonheur maximal requis.'};if(isFood(item?.type))return {ok:false,message:'Choisis la friandise dans Nourriture, puis pose-la sur la carte.'};const gift=item?.type==='statue-bonheur'&&p.data.statueGift>0&&!this.record(item).level;let target=scene;if(gift){target={...scene,catalog:scene.catalog.map(c=>c.id==='statue-bonheur'?{...c,economy:{...c.economy,costs:[0,0,0]}}:c)};}const r=oldPurchase.call(this,target,id,wallet,now);if(r.ok){if(gift){p.data.statueGift--;p.save();}p.sync(scene,this);}return r;};
 tp.scene=function(base){
  const raw=oldScene.call(this,base),p=forTown(this);if(this.progressSyncBase!==base||this.progressSyncRevision!==this.revision){p.sync(base,this);this.progressSyncBase=base;this.progressSyncRevision=this.revision;}
  const signature=this.revision+':'+p.data.claimed+':'+p.data.royal+':'+Object.keys(p.data.consumed).length+':'+base.progression?.enabled;
  if(this.progressBase===raw&&this.progressSignature===signature)return this.progressScene;
  const s=C.clone(raw);s.items=s.items.filter(i=>!p.data.consumed[i.id]);
  for(const i of s.items){if(i.type==='salon-toilettage')i.visit={...i.visit,enabled:true,interior:true,stay:s.progression.grooming.stay};if(isFood(i.type))i.visit={...i.visit,enabled:false,interior:false};}
  if(s.progression.enabled&&p.data.claimed&&p.data.royal&&s.progression.happiness.royalImage){const c=s.catalog.find(c=>c.id==='maison');if(c)c.levels=c.levels.map(()=>s.progression.happiness.royalImage);}
  sceneStores.set(s,{town:this,progress:p});this.progressBase=raw;this.progressSignature=signature;this.progressScene=s;return s;
 };
 function setGoal(life,runtime,cfg,a,node,reason){
  const base=runtime._freeBase||runtime,route=L.freePath(base,[a.x,a.y],[node.x,node.y],true);if(!route)return null;
  const nodes=[{id:a.id+'-here',x:a.x,y:a.y,tag:'walk',pose:a.pose,pause:0},...route.map(([x,y],i)=>({id:a.id+'-step-'+i,x,y,name:node.name,tag:'walk',pose:'idle',pause:0}))];
  Object.assign(nodes.at(-1),node,{id:nodes.at(-1).id});a.node=nodes[0].id;a.freeNodes=nodes;runtime.dog.nodes=nodes;a.freeGoal=node;
  return {node:nodes.at(-1),route:nodes.slice(1).map(n=>n.id),pose:node.pose||'idle',reason};
 }
 const lp=L.Life.prototype,oldUpdate=lp.update,oldChoose=lp.choose,oldArrive=lp.arrive,oldStep=lp.stepActor;
 // Très faim (ou très soif) avec un repas en vue : il interrompt sa petite pause pour aller manger.
 function faimUrgente(life,scene,a){
  if(!a||a.visit||a.attention||a.carry||a.specialMeal||a.pavilionRest||a.sleeping||a.__ride||a.stage!=='rest')return;
  const rk=a.routineBrain?.active?.key;if(rk==='sleep')return;
  const p=life.townContext?.progress,base=scene._freeBase||scene;if(!p)return;
  if(Date.now()-(a.lastPlacedMeal||0)<15000)return;
  const f=base.items.find(i=>isFood(i.type)&&!p.data.consumed[i.id]&&((FOODS[i.type]?.water?a.thirst:a.hunger)||0)>=75&&(FOODS[i.type]?.envie??1)>=.5&&Math.hypot(i.x-a.x,i.y-a.y)<430);
  if(!f)return;
  if(a.routineBrain?.active)a.routineBrain.active=null;
  a.requestedFood=f.id;a.wait=0;
 }
 lp.update=function(scene,dt,hour,weather){this.townContext=sceneStores.get(scene)||this.townContext;this.progressEnabled=scene.progression?.enabled;this.worldScene=scene;
  this.__faimT=(this.__faimT||0)+dt;if(this.__faimT>1.5){this.__faimT=0;try{faimUrgente(this,scene,this.actors.get('cannelle'));}catch(_){}}
  const out=oldUpdate.call(this,scene,dt,hour,weather);if(this.townContext)this.townContext.town.liveActor=this.actors.get('cannelle');return out;};
 lp.choose=function(scene,cfg,a,hour,weather){
  const base=scene._freeBase||scene,p=this.townContext?.progress;
  if(base.progression?.enabled&&a.id==='cannelle'&&cfg.freedom?.enabled&&p){
   if(a.requestedVisit){const node=L.places(base).find(x=>x.itemId===a.requestedVisit);delete a.requestedVisit;if(node){const goal=setGoal(this,scene,cfg,a,node,'Va à '+node.name);if(goal)return goal;}}
   const foods=base.items.filter(i=>isFood(i.type)&&!p.data.consumed[i.id]).sort((x,y)=>Math.hypot(x.x-a.x,x.y-a.y)-Math.hypot(y.x-a.x,y.y-a.y));
   if(a.requestedFood){const want=foods.find(i=>i.id===a.requestedFood);delete a.requestedFood;if(want){const [x,y]=mealPoint(base,want,cfg),node={itemId:want.id,placeKey:want.id,name:want.name,x,y,tag:'food',pose:'idle',pause:5,interior:false};const goal=setGoal(this,scene,cfg,a,node,'Va voir ce que tu lui as donné');if(goal)return goal;}}
   for(const i of foods){if(Date.now()-(a.lastPlacedMeal||0)<15000)break;const r=refus.get(i.id);if(r&&Date.now()<r)continue;if(this.random()>=envie(base,a,i)){refus.set(i.id,Date.now()+20000+this.random()*20000);continue;}const [x,y]=mealPoint(base,i,cfg),node={itemId:i.id,placeKey:i.id,name:i.name,x,y,tag:'food',pose:'idle',pause:5,interior:false};const goal=setGoal(this,scene,cfg,a,node,'Rejoint '+i.name);if(goal)return goal;}
  }
  if(a.id==='cannelle'&&cfg.freedom?.enabled&&cfg.routines&&(a.energy<35||weather.rain>.12)){
   const pavilion=base.items.find(i=>i.type==='pavillon-repos'&&(a.placeCooldowns?.[i.id]||0)<=(a.behaviorTime||0));
   if(pavilion){
    const node=L.places(base).find(n=>n.itemId===pavilion.id);
    if(node){const goal=setGoal(this,scene,cfg,a,{...node,pose:'lie',pause:35},'Va se reposer au pavillon');if(goal)return goal;}
   }
  }
  // Avoid repeatedly selecting the grooming salon immediately after a visit.
  let filtered=scene;
  if(p&&base.progression?.enabled){const now=Date.now();const items=base.items.filter(i=>i.type!=='salon-toilettage'||now-(p.data.groomed[i.id]||0)>=base.progression.grooming.cooldownSeconds*1000);if(items.length!==base.items.length)filtered=scene._freeBase?{...scene,_freeBase:{...base,items}}:{...scene,items};}
  return oldChoose.call(this,filtered,cfg,a,hour,weather);
 };
 // Chaque étape utilise les planches et les cadences du personnage de la carte.
 function pavilionSequence(cfg,arrivalRow,ctx){
  // Chaque passage au pavillon est différent : un coup d'œil, une pause assise, un vrai repos,
  // ou une longue sieste. La nuit, la pluie et la fatigue rendent les longues pauses plus probables.
  const rnd=typeof ctx?.random==='function'?ctx.random:Math.random,R=(a,b)=>a+rnd()*(b-a);
  const night=!!ctx?.night,wet=!!ctx?.wet,tired=(ctx?.energy??100)<35,stretch=wet?1.6:1;
  const steps=[];
  function add(frames,end,activity){
   if(frames.length)steps.push({frames,end,activity,duration:frames.reduce((n,f)=>n+f.duration,0)});
  }
  function frames(kind,row){
   let f=root.CannelleValidated?.active(cfg)?root.CannelleValidated.sequence(cfg,kind,'loop',row):[];
   if(!f.length)f=Array.from({length:cfg.frames[kind]||0},(_,frame)=>({kind,row,frame}));
   return f.map(x=>({...x,duration:x.duration||1/(cfg.rates?.[kind]||8)}));
  }
  function clip(kind,row,repeats,end,activity,reverse=false){
   if(!Care.has(cfg,kind,row))return false;
   let f=frames(kind,row);if(!f.length)return false;if(reverse)f=f.slice().reverse();
   add(Array.from({length:repeats},()=>f).flat(),end,activity);return true;
  }
  // Une animation en boucle pendant environ « seconds » secondes.
  function loop(kind,row,seconds,end,activity){
   if(!Care.has(cfg,kind,row))return false;
   const f=frames(kind,row),one=f.reduce((n,x)=>n+x.duration,0);if(!f.length||!one)return false;
   add(Array.from({length:Math.max(1,Math.round(seconds/one))},()=>f).flat(),end,activity);return true;
  }
  const hold=(kind,row,duration,end,activity)=>add([{kind,row,frame:0,duration}],end,activity);
  const turn=(from,to,end)=>add(Care.turnFrames(cfg,from,to).map(f=>({...f,duration:f.duration||.1})),end,'Se tourne');
  const pick=w=>{const t=Object.values(w).reduce((a,b)=>a+b,0);let r=rnd()*t;for(const [k,v] of Object.entries(w)){r-=v;if(r<=0)return k;}return Object.keys(w)[0];};
  const w=wet?{court:5,assis:25,repos:35,sieste:35}:night?{court:14,assis:16,repos:28,sieste:42}:{court:30,assis:32,repos:26,sieste:12};
  if(tired){w.sieste+=30;w.court=Math.max(2,w.court-10);}
  const variante=pick(w);
  // Arrivée
  clip('walkStop',arrivalRow,1,0,'S’arrête devant le pavillon');
  hold('idle',arrivalRow,R(.3,.9),0,'Observe le pavillon');
  turn(arrivalRow,4,0);
  clip('walk',4,2,1,'Monte les marches');
  turn(4,0,1);
  clip('sitDown',0,1,1,'S’assoit');
  const petitsGestes=(n)=>{for(let k=0;k<n;k++){const g=pick({rien:3,gratte:3,leche:2,baille:2,halete:night||wet?0:2,regarde:2});
   if(g==='rien')hold('sit',0,R(1.5,4)*stretch,1,'Se repose sur le dallage');
   else if(g==='gratte')clip('scratchSit',0,Math.round(R(2,4)),1,'Se gratte sur le dallage')||hold('sit',0,2,1,'Se repose sur le dallage');
   else if(g==='leche')clip('lick',0,Math.round(R(1,2)),1,'Se lèche le museau')||hold('sit',0,2,1,'Se repose sur le dallage');
   else if(g==='baille')clip('yawn',0,1,1,'Bâille')||hold('sit',0,2,1,'Se repose sur le dallage');
   else if(g==='halete')loop('pantSit',0,R(2,4),1,'Halète doucement, assis')||hold('sit',0,2,1,'Se repose sur le dallage');
   else clip('clickLookSit',0,1,1,'Regarde autour de lui')||hold('sit',0,2,1,'Regarde autour de lui');
  }};
  if(variante==='court'||variante==='assis'){
   hold('sit',0,R(1,2.5),1,'Se pose un instant');
   petitsGestes(variante==='court'?Math.round(R(0,1)):Math.round(R(2,4)));
   if(variante==='assis')hold('sit',0,R(3,8)*stretch,1,'Se repose sur le dallage');
   clip('sitDown',0,1,1,'Se relève',true);
  }else{
   hold('sit',0,R(1,2.5),1,'Se repose sur le dallage');
   petitsGestes(Math.round(R(0,2)));
   clip('sitLie',0,1,1,'Se couche');
   if(variante==='repos'){
    hold('lie',0,R(12,35)*stretch,1,'Se repose au pavillon');
    if(rnd()<.4)clip('yawn',0,1,1,'Bâille')||null;
    hold('lie',0,R(4,10),1,'Se repose au pavillon');
   }else{
    hold('lie',0,R(3,7),1,'Se repose au pavillon');
    const dort=clip('sleepDown',0,1,1,'S’endort');
    if(dort){loop('sleep',0,R(45,130)*stretch,1,'Dort au pavillon');clip('sleepDown',0,1,1,'Se réveille',true);}
    else hold('lie',0,R(45,110)*stretch,1,'Dort au pavillon');
    hold('lie',0,R(2,5),1,'Émerge doucement');
   }
   clip('lieDown',0,1,1,'Se relève',true);
  }
  clip('walk',0,2,0,'Descend les marches');
  clip('walkStop',0,1,0,'Reprend sa promenade');
  return steps;
 }
 function advancePavilion(a,dt){
  const rest=a.pavilionRest;
  rest.time+=dt;
  while(rest.index<rest.steps.length&&rest.time>=rest.steps[rest.index].duration){
   const finished=rest.steps[rest.index++];
   rest.time-=finished.duration;rest.start=finished.end;
  }
  const step=rest.steps[rest.index];
  if(!step){delete a.pavilionRest;a.row=0;a.stage='rest';a.state=a.pose='idle';a.wait=1;a.goal=null;a.route=[];a.elapsed=0;return;}
  const fraction=rest.time/step.duration;
  rest.progress=rest.start+(step.end-rest.start)*fraction;
  let time=rest.time;
  for(const frame of step.frames){rest.frame=frame;if(time<frame.duration)break;time-=frame.duration;}
  a.activity=step.activity;a.row=rest.frame.row;a.state=rest.frame.kind;a.elapsed=rest.time;
  if(a.state==='lie')a.energy=Math.min(100,a.energy+dt*.9);
 }
 lp.arrive=function(a,cfg,node,weather){
  const pavilion=a.id==='cannelle'&&node.itemId&&this.worldScene?.items.find(i=>i.id===node.itemId&&i.type==='pavillon-repos');
  if(pavilion){
   const door=C.doorPoint(this.worldScene,pavilion);
   if(Math.hypot(door[0]-a.x,door[1]-a.y)<4){
    a.goal={...a.goal,pose:'lie',reason:'Se repose au pavillon'};
    a.pavilionRest={id:pavilion.id,x:pavilion.x,y:pavilion.y,progress:0,start:0,time:0,index:0,steps:pavilionSequence(cfg,a.row,{random:()=>this.random(),night:L.isNight(a.worldHour??12,cfg),wet:(weather?.rain||0)>.12||(weather?.snow||0)>.3,energy:a.energy})};
    node={...node,pose:'lie',interior:false,pause:35};
   }
  }
  oldArrive.call(this,a,cfg,node,weather);
  if(a.pavilionRest){delete a.validatedBlend;delete a.bridge;delete a.restOrientation;a.stage='pavilion';advancePavilion(a,0);return;}
  if(a.id!=='cannelle')return;
  if(a.visit){const grooming=this.worldScene?.items.find(i=>i.id===node.itemId)?.type==='salon-toilettage';a.visit.purpose=node.tag==='home'&&(L.isNight(a.worldHour??12,cfg)||a.energy<35)?'sleep':node.tag==='home'?'home':grooming?'groom':'visit';if(grooming)a.visit.duration=this.worldScene.progression.grooming.stay;}
  if(node.tag==='food'&&this.progressEnabled&&this.townContext){delete a.bridge;delete a.gesture;delete a.validatedBlend;if(a.routineBrain)a.routineBrain.active=null;const item=this.worldScene.items.find(i=>i.id===node.itemId),kind=FOODS[item?.type]?.water?'drink':'eat';delete a.attention;delete a.restMotion;delete a.lookPending;const turns=Care.turnFrames(cfg,a.row,0);a.specialMeal={itemId:node.itemId,type:item?.type||'nugget-doree',kind,time:0,turns,turnTime:turns.length/12};a.row=0;a.state=kind;a.stage='specialMeal';a.elapsed=0;a.speed=0;a.activity='Prend son repas';}
 };
 lp.stepActor=function(scene,cfg,a,dt,hour,weather){
  const ctx=this.townContext,base=scene._freeBase||scene;
  if(a.pavilionRest){
   const rest=a.pavilionRest,item=base.items.find(i=>i.id===rest.id);
   if(item&&item.x===rest.x&&item.y===rest.y&&!a.carry&&!a.attention){
    advancePavilion(a,dt);return;
   }
   delete a.pavilionRest;a.stage='rest';a.state=a.pose='idle';a.wait=1;a.goal=null;a.route=[];
  }
  if(a.specialMeal){const meal=a.specialMeal;meal.time+=dt;a.elapsed+=dt;if(meal.time>=meal.turnTime+5){const {itemId:id,type}=meal,f=FOODS[type]||{hunger:45,energy:8};if(ctx?.progress.consume(base,id,type)){try{window.CannelleSouvenirs?.ajouter(f.water?'premiere-eau':'premier-repas',{img:type==='nugget-doree'?'images/vie-ville/nugget-doree.webp':'images/repas/'+type+'.webp'});}catch(_){}if(f.water)a.thirst=Math.max(0,(a.thirst||0)-85);else{a.hunger=Math.max(0,(a.hunger||0)-f.hunger);a.energy=Math.min(100,a.energy+f.energy);a.meals=(a.meals||0)+1;}a.lastPlacedMeal=Date.now();a.lastFeed=Date.now();ctx.town.placements=ctx.town.placements.filter(i=>i.id!==id);delete ctx.town.records[id];ctx.town.save();this.careStore?.put(a);}delete a.specialMeal;a.state=a.pose='idle';a.stage='rest';a.wait=1;a.elapsed=0;a.route=[];a.goal=null;}return;}

  const visit=a.visit,priorPhase=visit?.phase;
  oldStep.call(this,scene,cfg,a,dt,hour,weather);
  if(visit&&priorPhase==='inside'&&a.visit?.phase==='exit'&&ctx&&base.progression?.enabled&&a.id==='cannelle'&&base.items.find(i=>i.id===visit.itemId)?.type==='salon-toilettage'){ctx.progress.groom(base,visit.itemId);try{window.CannelleSouvenirs?.ajouter('toilettage');}catch(_){}}
  if(a.visit?.phase==='inside'&&a.visit.purpose==='sleep')a.activity='Dort dans sa maison';
 };
 const drawDog=root.CannelleLandRenderer.prototype.drawDog;
 root.CannelleLandRenderer.prototype.drawDog=function(scene,actor=this.dog,config=scene.dog){
  const rest=actor?.pavilionRest;
  if(!rest||!scene.items)return drawDog.call(this,scene,actor,config);
  const item=scene.items.find(i=>i.id===rest.id);
  if(!item||item.x!==rest.x||item.y!==rest.y)return drawDog.call(this,scene,actor,config);
  const k=C.depthScale(scene,item.y),t=rest.progress,b=C.itemBounds(scene,item);
  // Le point d’appui suit le bord du dallage, juste derrière la marche supérieure.
  const floorInset=item.height*.175;
  const g=this.ctx;g.save();g.translate(0,-(item.visit.dy+floorInset)*k*t);
  try{drawDog.call(this,scene,actor,config);}finally{g.restore();}
  if(t>.25){
   const front=this.asset('images/decorations/pavillon-repos-avant.webp'),frontNight=this.asset('images/decorations/pavillon-repos-avant-nuit.webp'),n=C.weights(this.hour).night||0;
   // la nuit, l'avant du pavillon prend sa version éclairée par la lanterne (fondu comme le reste du pavillon)
   if(front){g.save();g.filter=this.itemLighting(scene,!!frontNight);g.drawImage(front,b.x,b.y,b.width,b.height);if(frontNight&&n>.01){g.globalAlpha*=n;g.drawImage(frontNight,b.x,b.y,b.width,b.height);}g.restore();}
  }
 };
 const oldSample=Care.sample;Care.sample=function(a,cfg){if(a.pavilionRest?.frame)return a.pavilionRest.frame;if(a.specialMeal){const m=a.specialMeal;if(m.time<m.turnTime)return m.turns[Math.min(m.turns.length-1,Math.floor(m.time*12))];const t=m.time-m.turnTime,count=cfg.frames[m.kind]||6,frame=t<.9?Math.floor(t/.9*3):t<4.2?2+Math.floor((t-.9)*4)%2:4+Math.floor((t-4.2)/.8*2);return {kind:m.kind,row:0,frame:Math.min(count-1,frame)};}return oldSample(a,cfg);};
 const originalPerform=Care.perform;Care.perform=function(scene,life,id,action,...args){if(action==='feed'||action==='water')return {ok:false,message:'Choisis une assiette ou une gamelle dans Boutique → Nourriture.'};if(life.actors.get(id)?.pavilionRest)return {ok:false,message:'Cannelle se repose au pavillon.'};if(life.actors.get(id)?.specialMeal)return {ok:false,message:'Laisse Cannelle terminer son repas.'};return originalPerform.call(this,scene,life,id,action,...args);};

 const oldLift=Care.canLift;Care.canLift=a=>!a?.pavilionRest&&!a?.specialMeal&&oldLift(a);

 async function previewPavilion(scene,item){
  const d=document.createElement('dialog');
  d.className='ld-care-dialog';
  d.setAttribute('aria-label','Tester le pavillon');
  d.innerHTML='<div class="ld-care-head"><h2>Pavillon de repos</h2><button data-close aria-label="Fermer">×</button></div><canvas width="720" height="560" style="display:block;width:100%;max-height:60vh;object-fit:contain" aria-label="Animation de Cannelle dans le pavillon"></canvas><p role="status">Chargement des poses de Cannelle…</p><div class="ld-care-actions"><button data-replay disabled>Rejouer</button><button data-exit disabled>Voir la sortie</button></div>';
  const status=d.querySelector('[role=status]'),replay=d.querySelector('[data-replay]'),exit=d.querySelector('[data-exit]');
  const canvas=d.querySelector('canvas'),g=canvas.getContext('2d'),cfg=scene.dog;
  const door=C.doorPoint(scene,item),testScene={...scene,items:[item]},assets=new Map();
  const view=Object.assign(Object.create(root.CannelleLandRenderer.prototype),{ctx:g,hour:13,clock:0,asset:src=>assets.get(src)});
  const steps=pavilionSequence(cfg,4,true),source=C.itemSources(scene,item).base;
  let actor,request=0,previous=0;
  const box=C.itemBounds(scene,item),scale=Math.min(canvas.width/(box.width*1.55),canvas.height/(box.height+door[1]-item.y+cfg.size*.6));
  function render(){
   g.setTransform(1,0,0,1,0,0);g.fillStyle='#c4c9a3';g.fillRect(0,0,canvas.width,canvas.height);
   g.setTransform(scale,0,0,scale,canvas.width/2-item.x*scale,canvas.height*.08-box.y*scale);
   g.drawImage(assets.get(source),box.x,box.y,box.width,box.height);
   view.drawDog(testScene,actor,cfg);
  }
  function tick(now){
   const dt=previous?Math.min((now-previous)/1000,.1):0;previous=now;view.clock+=dt;
   advancePavilion(actor,dt);render();exit.disabled=actor.pavilionRest?.frame?.kind!=='lie';
   if(status.textContent!==actor.activity)status.textContent=actor.activity;
   if(actor.pavilionRest)request=requestAnimationFrame(tick);
   else{exit.disabled=true;status.textContent='Visite terminée';}
  }
  function restart(){
   cancelAnimationFrame(request);previous=0;
   actor={id:'cannelle',x:door[0],y:door[1],row:4,energy:50,state:'idle',pose:'idle',stage:'pavilion',elapsed:0,
    pavilionRest:{id:item.id,x:item.x,y:item.y,progress:0,start:0,time:0,index:0,steps}};
   exit.disabled=true;request=requestAnimationFrame(tick);
  }
  exit.onclick=()=>{
   const rest=actor?.pavilionRest;if(!rest||rest.frame.kind!=='lie')return;
   rest.time=rest.steps[rest.index].duration;
  };
  replay.onclick=restart;d.querySelector('[data-close]').onclick=()=>d.close();
  d.onclose=()=>{cancelAnimationFrame(request);d.remove();};document.body.append(d);d.showModal();
  try{
   const urls=new Set([source,'images/decorations/pavillon-repos-avant.webp','images/decorations/pavillon-repos-avant-nuit.webp',cfg.sheets.idle]);
   for(const step of steps)for(const frame of step.frames)if(cfg.sheets[frame.kind])urls.add(cfg.sheets[frame.kind]);
   await Promise.all([...urls].filter(Boolean).map(async url=>assets.set(url,await root.CannelleWorkshop.loadImage(url))));
   if(!d.open)return;
   replay.disabled=false;restart();
  }catch{if(d.open)status.textContent='Une image du pavillon ou une planche de Cannelle manque. Vérifie que le ZIP a été extrait dans le dossier du site.';}
 }
 // Clic sur une assiette ou une gamelle : on l'encourage. Renvoie true s'il se décide à y aller.
 function inciter(life,item){
  const a=life?.actors?.get('cannelle');if(!a||!item||!isFood(item.type))return false;
  const inc=incites.get(item.id),now=Date.now(),n=inc&&now-inc.t<30000?inc.n+1:1;incites.set(item.id,{n,t:now});refus.delete(item.id);
  if(a.requestedFood===item.id||a.freeGoal?.itemId===item.id||a.specialMeal?.itemId===item.id)return true; // il y va déjà
  const base=life.worldScene||{};if(Math.random()>=envie(base,a,item))return false;
  a.requestedFood=item.id;
  if(a.stage==='rest'&&!a.attention&&!a.visit&&!a.pavilionRest)a.wait=Math.min(a.wait||0,.2);
  else if(a.stage==='travel'&&a.freeGoal?.tag!=='food'&&a.route?.length>1)a.route=a.route.slice(0,1); // il s'arrête au prochain pas
  return true;
 }
 const api={inciter,isFoodType:t=>isFood(t),get croquettesOk(){return croquettesOk;},get saucissesOk(){return saucissesOk;},pavilionSequence,previewPavilion,FOODS,isFood,mealPoint,DEFAULTS,KEY,DAY,Progress,upgrade,forTown,sceneStores,setGoal};root.CannelleProgression=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
