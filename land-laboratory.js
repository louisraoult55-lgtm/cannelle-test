/* Laboratoire : un compagnon persistant, mêmes sprites, activités partagées. */
(function(root){
'use strict';
if(root.CannelleLaboratory)return;
const C=root.CannelleLandCore,L=root.CannelleLife,E=root.CannelleEconomy,P=root.CannelleProgression,Care=root.CannelleCare;
const KEY='cannelle-land-laboratory-v1',ID='clone-cannelle-1',stores=new WeakMap(),contexts=new WeakMap(),actorLives=new WeakMap();
const DEFAULTS={enabled:true,buildingCost:2500,cloneCost:800,social:true,intervalMin:35,intervalMax:65};
function upgrade(raw){const s=C.clone(raw);if(s?.schema!=='cannelle-land')return s;s.laboratory={...DEFAULTS,...s.laboratory};s.laboratoryVersion=1;
for(const cfg of [s.dog,...s.animals||[]])if(cfg?.validated&&cfg.frame===256){cfg.sheets.bark||='images/cannelle-validees/bark.webp';cfg.frames.bark=6;cfg.rates.bark=12;cfg.availableRows.bark=[0,1,2,3,4,5,6,7];cfg.validated.clips.bark={basis:'idle',enter:[0],loop:[0,1,2,3,2,4,5,0],exit:[0],fps:12};}
if(!s.catalog.some(c=>c.id==='laboratoire'))s.catalog.push({id:'laboratoire',name:'Laboratoire de Cannelle',category:'building',role:'none',target:'',benefit:'Crée un compagnon de Cannelle qui se promène, joue et se repose avec lui.',maxLevel:1,levels:['images/vie-ville/laboratoire.webp','',''],night:'',width:150,height:145,footW:100,footH:42,economy:{costs:[2500,0,0],rates:[0,0,0],caps:[0,0,0]}});
s.catalog.find(c=>c.id==='laboratoire').economy.costs[0]=s.laboratory.buildingCost;return s;}
L.STATES.bark=['Aboyer',6,12];Care.MOVEMENTS.bark=L.STATES.bark;
const oldFront=C.frontOnly,oldRows=C.directionRows,oldCount=C.sourceCount;C.frontOnly=k=>k==='bark'?false:oldFront(k);C.directionRows=k=>k==='bark'?[0,1,2,3,4,5,6,7]:oldRows(k);C.sourceCount=k=>k==='bark'?6:oldCount(k);
const defaults=C.defaults,validate=C.validate;
C.defaults=()=>validate(upgrade(defaults()));
C.validate=raw=>{const s=validate(upgrade(raw)),p=s.laboratory;if(typeof p.enabled!=='boolean'||typeof p.social!=='boolean'||!['buildingCost','cloneCost'].every(k=>Number.isInteger(p[k])&&p[k]>=0&&p[k]<=100000)||!Number.isInteger(p.intervalMin)||!Number.isInteger(p.intervalMax)||p.intervalMin<10||p.intervalMax<p.intervalMin||p.intervalMax>600)throw Error('Projet invalide : laboratoire');return s;};
class Store{
 constructor(storage){this.storage=storage;this.data={version:1,clone:null};this.available=true;this.reload();}
 reload(){try{const raw=this.storage?.getItem(KEY);if(raw){const d=JSON.parse(raw),a=d.clone;this.data={version:1,clone:d.version===1&&a?.id===ID&&typeof a.name==='string'&&a.name.trim()&&a.name.length<=30?{id:ID,name:a.name.trim(),x:Number.isFinite(a.x)?a.x:null,y:Number.isFinite(a.y)?a.y:null}:null};}}catch{this.available=false;}return this.data;}
 save(){try{this.storage?.setItem(KEY,JSON.stringify(this.data));return true;}catch{this.available=false;return false;}}
 rename(name){this.reload();name=String(name||'').trim();if(!this.data.clone||!name||name.length>30)return false;const old=this.data.clone.name;this.data.clone.name=name;if(this.save())return true;this.data.clone.name=old;return false;}
}
function forTown(town){if(!stores.has(town))stores.set(town,new Store(town.storage));return stores.get(town);}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function spacing(scene,cfg,y){return Math.max(24,cfg.size*C.depthScale(scene,y)*.40);}
function safePoint(scene,cfg,origin,others=[],radius=0){
 for(let ring=0;ring<7;ring++)for(let k=0;k<16;k++){const r=radius+ring*18,angle=k*Math.PI/8,p=[origin[0]+Math.cos(angle)*r,origin[1]+Math.sin(angle)*r];if(p[0]<10||p[1]<10||p[0]>scene.width-10||p[1]>scene.height-10||!L.freeClear(scene,p,p))continue;if(others.some(a=>!a.visit&&!a.carry&&Math.hypot(p[0]-a.x,p[1]-a.y)<spacing(scene,cfg,p[1])*1.15))continue;return p;}return null;
}
function builtLab(scene,town){return town.scene(scene).items.find(i=>i.type==='laboratoire');}
function create(scene,town,wallet,name){
 const fail=message=>({ok:false,message}),store=forTown(town);store.reload();
 if(!scene.laboratory?.enabled||!scene.economy.enabled)return fail('Le laboratoire est désactivé.');
 if(store.data.clone)return fail('Ton compagnon existe déjà. Cette version accueille un seul clone.');
 if(!scene.dog.enabled||!scene.dog.freedom?.enabled||!scene.dog.sheets.walk)return fail('Active Cannelle et sa promenade libre avant le clonage.');
 if(scene.animals.length>=12||scene.animals.some(a=>a.id===ID))return fail('La carte ne peut pas accueillir ce compagnon.');
 name=String(name||'').trim();if(!name||name.length>30)return fail('Choisis un prénom de 1 à 30 caractères.');
 const visible=town.scene(scene),lab=visible.items.find(i=>i.type==='laboratoire');if(!lab)return fail('Construis d’abord le laboratoire.');
 const door=C.doorPoint(visible,lab);if(!L.freeClear(visible,door,door))return fail('Dégage l’entrée du laboratoire avant le clonage.');
 const others=town.livePopulation||[town.liveActor].filter(Boolean),point=safePoint(visible,scene.dog,door,others,24);if(!point||!L.freePath(visible,door,point))return fail('Il manque de la place devant le laboratoire.');
 const cost=scene.laboratory.cloneCost;if(cost>0&&(!wallet||wallet.balance()<cost))return fail('Il faut '+cost+' Nuggets pour créer ce compagnon.');
 // Reserve the unique slot before debit. A second synchronous purchase sees it.
 store.data.clone={id:ID,name,x:point[0],y:point[1]};if(!store.save()){store.data.clone=null;return fail('Sauvegarde indisponible : aucun clonage ni paiement effectué.');}
 let paid=cost===0;try{if(cost>0)paid=wallet.spend(cost)===true;}catch{paid=false;}
 if(!paid){store.data.clone=null;store.save();return fail('Le paiement a échoué. Aucun clone créé.');}
 town.revision++;return {ok:true,message:name+' rejoint Cannelle !',cost,id:ID};
}
const townScene=E.Town.prototype.scene;
E.Town.prototype.scene=function(base){const raw=townScene.call(this,base),store=forTown(this),a=store.data.clone,signature=String(!!base.laboratory?.enabled)+':'+(a?.name||'');if(this.labBase===raw&&this.labSignature===signature)return this.labScene;
let s=raw;if(base.laboratory?.enabled&&a&&!raw.animals.some(c=>c.id===ID)&&raw.animals.length<12){s={...raw,animals:[...raw.animals,{...raw.dog,id:ID,name:a.name,labClone:true,social:false,personality:'friendly',nodes:undefined,edges:undefined}]};}
const ctx={town:this,store};contexts.set(s,ctx);const progression=P.sceneStores.get(raw);if(progression)P.sceneStores.set(s,progression);this.labBase=raw;this.labSignature=signature;this.labScene=s;return s;};
function clean(a){for(const k of ['bridge','gesture','restMotion','validatedBlend','restOrientation','lookPending','travelMode','localNext','restoreActivity','afterAction','resume','wakeStretch'])delete a[k];if(a.routineBrain)a.routineBrain.active=null;}
function settle(a,pose='idle'){clean(a);a.state=a.pose=pose;a.stage='rest';a.elapsed=0;a.wait=3;a.speed=0;a.route=[];a.goal=null;const n={id:a.id+'-social-rest',x:a.x,y:a.y,tag:'walk',pose,pause:3};a.node=n.id;a.freeNodes=[n];a.greetCooldown=60;}
function interrupt(life,a){if(!a)return;const cfg=life?.worldScene&&life.profiles(life.worldScene).find(c=>c.id===a.id),visual=cfg&&a.socialAction?Care.sample(a,cfg):null;if(a.socialAction){const pose=a.socialAction.kind==='sleep'&&a.socialAction.phase==='hold'?'lie':'idle';delete a.socialAction;settle(a,pose);}delete a.socialWaiting;if(a.socialFollow||a.socialApproach){delete a.socialFollow;delete a.socialApproach;if(!a.attention&&!a.carry)settle(a);}if(visual)a.externalFrom=visual;if(life)life.socialNext=life.clock+12;}
function available(a){return a&&!a.visit&&!a.attention&&!a.carry&&!a.specialMeal&&!a.requestedVisit&&!a.socialAction&&!a.socialWaiting&&!a.socialFollow&&!a.socialApproach&&!a.routineBrain?.active&&!a.bridge&&!a.gesture&&!a.restMotion&&!['up','down','action','orientRest'].includes(a.stage);}
const rowTo=(dx,dy)=>(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+14)%8;
function beginAction(a,cfg,kind,row,seconds,label){
 if(!Care.has(cfg,kind,row))return false;const from=Care.sample(a,cfg)||Care.currentPose(a,cfg),to=root.CannelleValidated?.loop(cfg,kind,0,row)||{kind,row,frame:0};clean(a);a.route=[];a.speed=0;a.stage='social';a.state=a.pose='idle';a.row=row;a.activity=label;a.socialAction={kind,row,seconds,elapsed:0,phase:'entry',index:0,time:0,frames:Care.connect(cfg,from,to),target:to};if(kind==='bark'){const choices=[1,3,4].filter(n=>n!==a.lastSocialBarks),life=actorLives.get(a),n=seconds<1?1:choices[Math.floor((life?.random()??Math.random())*choices.length)];a.lastSocialBarks=n;const xs=[{kind,row,frame:0,duration:.5}];for(let j=0;j<n;j++)[1,2,3,2,4,5].forEach((frame,i)=>xs.push({kind,row,frame,duration:[.09,.07,.09,.07,.09,j<n-1?.22:.13][i]}));xs.push({kind,row,frame:0,duration:.6});a.socialAction.barkFrames=xs;a.socialAction.seconds=xs.reduce((sum,f)=>sum+f.duration,0);}return true;
}
function actionSample(a,cfg){const m=a.socialAction;if(!m)return null;if(m.phase==='hold'&&m.barkFrames){let t=m.elapsed;for(const f of m.barkFrames){if(t<f.duration)return f;t-=f.duration;}return m.barkFrames.at(-1);}if(m.phase==='hold')return root.CannelleValidated?.loop(cfg,m.kind,m.elapsed,m.row)||m.target;return m.frames[Math.min(m.index,m.frames.length-1)]||m.target;}
function tickAction(a,cfg,dt){const m=a.socialAction;if(!m)return;const seq=()=>{m.time+=dt;while(m.index<m.frames.length&&m.time>=(m.frames[m.index].duration||.12)){m.time-=m.frames[m.index].duration||.12;m.index++;}return m.index>=m.frames.length;};
if(m.phase==='hold'){m.elapsed+=dt;if(m.kind==='sleep'){a.energy=Math.min(100,a.energy+dt*.9);a.sleeping=true;}if(m.elapsed>=m.seconds){const from=actionSample(a,cfg);m.frames=Care.connect(cfg,from,{kind:'idle',row:m.row,frame:0});m.phase='exit';m.index=0;m.time=0;a.sleeping=false;}}
else if(seq()){if(m.phase==='entry'){m.phase='hold';m.elapsed=0;}else{delete a.socialAction;settle(a);a.activity='Reprend sa promenade';}}
}
function route(life,scene,a,cfg,p,label,mode='walk'){
 const path=L.freePath(scene,[a.x,a.y],p,false);if(!path?.length)return false;
 const nodes=[{id:a.id+'-social-here',x:a.x,y:a.y,tag:'walk',pose:'idle',pause:0},...path.map(([x,y],i)=>({id:a.id+'-social-'+i,x,y,name:label,tag:'walk',pose:'idle',pause:2}))];
 a.node=nodes[0].id;a.freeNodes=nodes;a.goal={node:nodes.at(-1),route:nodes.slice(1).map(n=>n.id),pose:'idle',reason:label};a.route=a.goal.route.slice();a.stage='travel';a.travelMode=mode;a.activity=label;a.wait=0;return true;
}
function pair(life,scene){const a=life.actors.get('cannelle'),b=life.actors.get(ID);if(!a||!b)return null;const ca=scene.dog,cb=life.profiles(scene).find(c=>c.id===ID);return {a,b,ca,cb};}
function request(life,scene,kind){const p=pair(life,scene),fail=message=>({ok:false,message});if(!scene.laboratory?.social||!p)return fail('Il faut Cannelle et son compagnon sur la carte.');const {a,b,ca,cb}=p;if(!available(a)||!available(b)||a.hunger>85||b.hunger>85||a.thirst>85||b.thirst>85)return fail('Laisse-les terminer leur activité et vérifie leurs besoins.');
 if(kind==='follow'){
  const leader=a.stage==='travel'?a:b.stage==='travel'?b:a,follower=leader===a?b:a,fc=leader===a?cb:ca;
  if(leader.stage!=='travel'||!['idle','walk','run','sniffWalk'].includes(follower.state))return fail('Attends que l’un se promène et que l’autre soit debout.');
  if(distance(a,b)<spacing(scene,ca,a.y)||distance(a,b)>420)return fail('Ils doivent être à une distance raisonnable.');
  follower.socialFollow={leader:leader.id,until:life.clock+8+life.random()*5,next:0};follower.greetCooldown=60;life.socialNext=life.clock+scene.laboratory.intervalMin;return {ok:true,message:'Un petit bout de promenade ensemble.'};
 }
 if(kind==='nap'){
  if(a.stage!=='rest'||b.state!=='idle'||b.energy>98||distance(a,b)>420)return fail('Attends une pause de Cannelle pour les réunir.');
  const offset=spacing(scene,ca,a.y)*1.5,spots=[[a.x+offset,a.y],[a.x-offset,a.y],[a.x+offset,a.y+12],[a.x-offset,a.y+12]];
  const pos=spots.find(x=>L.freeClear(scene,x,x)&&L.freePath(scene,[b.x,b.y],x));if(!pos)return fail('Pas assez de place pour une sieste côte à côte.');
  if(!route(life,scene,b,cb,pos,'Rejoint Cannelle pour une sieste'))return fail('Le chemin est bloqué.');
  b.socialApproach={leader:a.id,kind:'nap',until:life.clock+20,x:a.x,y:a.y};a.socialWaiting={follower:b.id,until:life.clock+20};a.wait=Math.max(a.wait,22);a.greetCooldown=60;life.socialNext=life.clock+scene.laboratory.intervalMin;return {ok:true,message:'Ils se préparent une sieste côte à côte.'};
 }
 if(kind==='bark'){
  if(a.stage!=='rest'||b.stage!=='rest'||distance(a,b)>140||distance(a,b)<spacing(scene,ca,a.y)||!L.freeClear(scene,[a.x,a.y],[b.x,b.y]))return fail('Attends qu’ils soient au repos et proches l’un de l’autre.');
  const row=rowTo(b.x-a.x,b.y-a.y),back=(row+4)%8;
  if(!beginAction(a,ca,'bark',row,1.4,'Appelle '+b.name))return fail('Animation indisponible.');
  beginAction(b,cb,'headTilt',back,1.8,'Écoute Cannelle');b.socialReplyAt=life.clock+5;life.socialNext=life.clock+scene.laboratory.intervalMin;return {ok:true,message:'Ils échangent un petit bonjour.'};
 }
 return fail('Activité inconnue.');
}
const lp=L.Life.prototype,spawn=lp.spawn,update=lp.update,step=lp.stepActor;
lp.spawn=function(scene,cfg,index){const a=spawn.call(this,scene,cfg,index);if(!a)return a;actorLives.set(a,this);if(cfg.id===ID){const saved=this.labContext?.store.data.clone,lab=scene.items.find(i=>i.type==='laboratoire'),origin=saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)?[saved.x,saved.y]:lab?C.doorPoint(scene,lab):[a.x,a.y];const p=safePoint(scene,cfg,origin,[...this.actors.values()]);if(!p)return null;a.x=p[0];a.y=p[1];settle(a);a.wait=3;a.activity='Découvre sa nouvelle maison';}return a;};
function segmentDistance(a,b,p){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(a.x+t*dx-p.x,a.y+t*dy-p.y);}
lp.stepActor=function(runtime,cfg,a,dt,hour,weather){
 const scene=runtime._freeBase||runtime;
 if(a.socialAction){if(a.attention||a.carry){delete a.socialAction;}else{if(scene.laboratory?.social===false&&a.socialAction.phase==='hold')a.socialAction.seconds=0;tickAction(a,cfg,dt);if(scene.care?.needs){a.hunger=Math.min(100,a.hunger+dt*.06);a.thirst=Math.min(100,a.thirst+dt*.3);}return;}}
 const external=a.attention||a.carry||a.visit||a.specialMeal;
 if(a.socialWaiting){const f=this.actors.get(a.socialWaiting.follower);if(external||!f?.socialApproach||this.clock>a.socialWaiting.until||weather.rain>.12||scene.laboratory?.social===false){delete a.socialWaiting;}else{a.speed=0;a.activity='Attend son compagnon pour une sieste';return;}}
 if(external){delete a.socialFollow;delete a.socialApproach;}
 const f=a.socialFollow;
 if(f){const leader=this.actors.get(f.leader);if(!leader||leader.visit||leader.attention||leader.carry||leader.specialMeal||this.clock>f.until||a.energy<25||a.hunger>85||a.thirst>85||weather.rain>.12||scene.laboratory?.social===false){delete a.socialFollow;}else if(this.clock>=f.next){f.next=this.clock+.8;const d=distance(a,leader),gap=spacing(scene,cfg,a.y)*1.8;if(d>gap+10){const ratio=gap/(d||1),p=[leader.x+(a.x-leader.x)*ratio,leader.y+(a.y-leader.y)*ratio];route(this,scene,a,cfg,p,'Suit '+leader.name,leader.state==='run'&&a.energy>45?'run':'walk');}else if(a.stage==='rest')a.wait=1;}}
 if(runtime._freeBase)runtime.dog.nodes=a.freeNodes||runtime.dog.nodes;
 let profile=cfg;if(a.socialFollow||a.socialApproach)profile={...cfg,routines:false,routinePlan:null};
 const before={x:a.x,y:a.y,stride:a.stridePhase,phase:a.phase};step.call(this,runtime,profile,a,dt,hour,weather);
 // Stop a movement before it passes through another animal, including a stationary one.
 if(!a.carry&&!a.visit&&(before.x!==a.x||before.y!==a.y)&&this.actors.has(ID)){
 const hit=[...this.actors.values()].find(o=>o!==a&&!o.visit&&!o.carry&&segmentDistance(before,a,o)<spacing(scene,cfg,a.y)&&distance(a,o)<Math.hypot(before.x-o.x,before.y-o.y));
 if(hit){a.x=before.x;a.y=before.y;a.stridePhase=before.stride;a.phase=before.phase;a.speed=0;a.state='idle';a.activity='Laisse passer son compagnon';a.labBlocked=(a.labBlocked||0)+dt;
  if(a.labBlocked>1){const final=a.goal?.node,sep=spacing(scene,cfg,a.y)*1.7,dx=a.x-hit.x,dy=a.y-hit.y,len=Math.hypot(dx,dy)||1;const choices=[[a.x-dy/len*sep,a.y+dx/len*sep],[a.x+dy/len*sep,a.y-dx/len*sep]];const p=choices.find(p=>L.freeClear(scene,[a.x,a.y],p)&&Math.hypot(p[0]-hit.x,p[1]-hit.y)>sep);if(p)route(this,scene,a,cfg,p,'Contourne doucement son compagnon');a.labBlocked=0;}
 }else a.labBlocked=0;
 }
 const q=a.socialApproach;if(q){const leader=this.actors.get(q.leader);if(!leader||!leader.socialWaiting||leader.attention||leader.carry||leader.visit||Math.hypot(leader.x-q.x,leader.y-q.y)>18||this.clock>q.until){delete a.socialApproach;}else if(a.stage==='rest'&&distance(a,leader)<spacing(scene,cfg,a.y)*2){delete a.socialApproach;delete leader.socialWaiting;const other=this.profiles(scene).find(c=>c.id===leader.id);beginAction(leader,other,'sleep',0,12,'Fait la sieste avec '+a.name);beginAction(a,cfg,'sleep',0,12,'Fait la sieste avec Cannelle');}}
};
lp.update=function(scene,dt,hour,weather){this.labContext=contexts.get(scene)||this.labContext;const out=update.call(this,scene,dt,hour,weather);if(this.townContext)this.townContext.town.livePopulation=[...this.actors.values()];
const cfgs=this.profiles(scene);for(const a of this.actors.values()){actorLives.set(a,this);const profile=cfgs.find(c=>c.id===a.id);if(profile)a.name=profile.name;if(a.socialReplyAt&&this.clock>a.socialReplyAt&&available(a)){delete a.socialReplyAt;const other=this.actors.get('cannelle'),cfg=cfgs.find(c=>c.id===a.id);if(other&&!other.visit&&!other.attention&&distance(a,other)<150)beginAction(a,cfg,'bark',rowTo(other.x-a.x,other.y-a.y),.7,'Répond à Cannelle');}}
if(dt>0&&scene.laboratory?.enabled&&scene.laboratory.social&&!(weather.rain>.12||weather.snow>.3)){
 this.socialNext??=this.clock+12;if(this.clock>=this.socialNext){this.socialNext=this.clock+scene.laboratory.intervalMin+this.random()*(scene.laboratory.intervalMax-scene.laboratory.intervalMin);const p=pair(this,scene);if(p){const kind=p.a.stage==='travel'||p.b.stage==='travel'?'follow':this.random()<.5?'nap':'bark';request(this,scene,kind);}}
}
if(dt>0&&this.labContext&&this.clock>=(this.labSaveAt||0)){this.labSaveAt=this.clock+5;checkpoint(this);}return out;};
function checkpoint(life){const s=life.labContext?.store,a=life.actors.get(ID);if(!s||!a||a.carry)return;s.reload();if(!s.data.clone)return;s.data.clone.x=a.x;s.data.clone.y=a.y;s.save();life.careStore?.put(a);}
const sample=Care.sample;Care.sample=(a,cfg)=>!a.attention&&!a.carry&&a.socialAction?actionSample(a,cfg):sample(a,cfg);
const lift=Care.lift;Care.lift=function(a,cfg){if(!Care.canLift(a))return false;interrupt(actorLives.get(a),a);return lift(a,cfg);};
const move=Care.moveLift,drop=Care.drop;function occupied(scene,cfg,a){const life=actorLives.get(a);return !!life&&[...life.actors.values()].some(o=>o!==a&&!o.visit&&!o.carry&&distance(a,o)<spacing(scene,cfg,a.y));}
Care.moveLift=function(scene,cfg,a,p){const valid=move(scene,cfg,a,p);if(valid&&occupied(scene,cfg,a))a.carry.valid=false;return !!a.carry?.valid;};
Care.drop=function(scene,cfg,a){if(a?.carry?.phase==='held'&&occupied(scene,cfg,a)){a.x=a.carry.original.x;a.y=a.carry.original.y;a.carry.valid=false;drop(scene,cfg,a);return false;}return drop(scene,cfg,a);};
root.CannelleLaboratory={KEY,ID,DEFAULTS,Store,forTown,upgrade,create,builtLab,request,interrupt,checkpoint,contexts,spacing,safePoint,beginAction};
})(typeof window!=='undefined'?window:globalThis);
