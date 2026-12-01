/* Besoins, interactions et souvenirs. Les essais de l'atelier sont isolés. */
(function(root){
  'use strict';
  const C=root.CannelleLandCore,L=root.CannelleLife;
  // All new sheets use the same eight-row atlas internally. Front-only sources
  // are expanded by the importer; opposite facial reactions use a mirror.
  const MOVEMENTS={
    carry:['Porté en l’air · S/O/N/E',1,1],putDown:['Être reposé au sol · face',3,7],
    pee:['Faire pipi',3,5],poop:['Faire ses besoins',3,5],
    pantSit:['Halètement assis · face',6,8],scratchSit:['Se gratter assis · S/O/N/E',4,10],
    sleep:['Dormir',1,1],rollSide:['Allongé → sur le flanc',3,6],
    petSideHead:['Sur le flanc · caresse tête',2,6],offerBelly:['Depuis la caresse sur le flanc → ventre',3,6],
    bellyRub:['Caresse du ventre',2,6],run:['Course',3,9],sniffWalk:['Marche en reniflant',2,6],
    yawn:['Bâiller debout',4,5],lick:['Se lécher le museau',4,6],clickLook:['Regarder le joueur au clic',1,5],
    sleepDown:['Baisser la tête pour dormir · intermédiaire facultatif',1,5],
    sniffWalkDown:['Baisser la tête en marchant · facultatif',2,6],
    sitLie:['Assis → allongé · intermédiaire facultatif',1,5],
    clickTurn:['Tourner la tête vers le joueur · facultatif',1,5],
    runStart:['Marche → course · facultatif',1,6]

  };
  for(const [prefix,label] of [['petStand','Debout'],['petSit','Assis'],['petLie','Allongé']]){
    for(const [suffix,zone] of [['Cheek','visage à gauche'],['CheekRight','visage à droite'],['Center','milieu / crâne'],['Chin','sous le menton'],['NeckLeft','cou à gauche'],['Neck','cou à droite'],['Paw','patte à gauche'],['PawRight','patte à droite']])MOVEMENTS[prefix+suffix]=[label+' · '+zone,2,6];
  }
  MOVEMENTS.petSideHeadLeft=['Sur le flanc · tête à gauche',2,6];MOVEMENTS.petSideHeadRight=['Sur le flanc · tête à droite',2,6];
  MOVEMENTS.petStandBack=['Debout · dos',2,6];
  Object.assign(L.STATES,MOVEMENTS);
  const oldFrontOnly=C.frontOnly;
  C.frontOnly=kind=>oldFrontOnly(kind)||(Object.hasOwn(MOVEMENTS,kind)&&!['carry','pee','poop','sleep','scratchSit','run','sniffWalk','yawn','lick','clickLook','sleepDown','sniffWalkDown','sitLie','clickTurn','runStart'].includes(kind));
  C.sourceCount=kind=>MOVEMENTS[kind]?.[1]||(kind==='play'?4:kind==='playTail'?2:null);
  C.directionRows=kind=>C.frontOnly(kind)?[0]:['scratchSit','carry'].includes(kind)?[0,2,4,6]:[0,1,2,3,4,5,6,7];
  const baseDefaults=C.defaults,baseValidate=C.validate;
  const SETTINGS={enabled:true,feedCost:5,feedCooldown:60,attentionSeconds:20,needs:true};
  function upgrade(raw){const s=C.clone(raw);if(s?.schema==='cannelle-land'){s.care={...SETTINGS,...s.care};for(const c of [s.dog,...s.animals||[]])if(c){c.motion={run:true,sniffWalk:true,gestures:true,runMultiplier:1.8,sniffMultiplier:.65,transitionFps:6,...c.motion};c.availableRows??={};if(c.carryDirections!==4){if(c.sheets?.carry)c.availableRows.carry=[0];c.carryDirections=4;}upgradePlan(c);upgradeTouch(c);}}return s;}
  C.defaults=()=>upgrade(baseDefaults());
  C.validate=raw=>{const s=baseValidate(upgrade(raw)),c=s.care;if(typeof c.enabled!=='boolean'||typeof c.needs!=='boolean'||!Number.isInteger(c.feedCost)||c.feedCost<0||c.feedCost>1000||!Number.isInteger(c.feedCooldown)||c.feedCooldown<10||c.feedCooldown>3600||!Number.isFinite(c.attentionSeconds)||c.attentionSeconds<5||c.attentionSeconds>120)throw new Error('Projet invalide : soins de Cannelle');for(const a of [s.dog,...s.animals]){validatePlan(a);validateTouch(a);const m=a.motion;if(!['run','sniffWalk','gestures'].every(k=>typeof m[k]==='boolean')||!Number.isFinite(m.runMultiplier)||m.runMultiplier<1||m.runMultiplier>3||!Number.isFinite(m.sniffMultiplier)||m.sniffMultiplier<.2||m.sniffMultiplier>1||!Number.isFinite(m.transitionFps)||m.transitionFps<2||m.transitionFps>15)throw Error('Projet invalide : mouvements');if(!a.availableRows||typeof a.availableRows!=='object'||Object.values(a.availableRows).some(rows=>!Array.isArray(rows)||rows.some(r=>!Number.isInteger(r)||r<0||r>7)))throw Error('Projet invalide : directions disponibles');}return s;};
  const clamp=(n,def)=>Number.isFinite(n)?Math.min(100,Math.max(0,n)):def;
  function normalize(raw={}){return {hunger:clamp(raw.hunger,30),thirst:clamp(raw.thirst,20),energy:clamp(raw.energy,85),joy:clamp(raw.joy,70),bond:clamp(raw.bond,0),lastFeed:Math.max(0,Number(raw.lastFeed)||0),lastPet:Math.max(0,Number(raw.lastPet)||0),lastPlay:Math.max(0,Number(raw.lastPlay)||0),meals:Math.max(0,Math.floor(Number(raw.meals)||0)),journal:Array.isArray(raw.journal)?raw.journal.filter(x=>x&&typeof x.text==='string'&&Number.isFinite(x.at)).slice(-12):[]};}
  class Store{
    constructor(storage,key='cannelle-land-care-v1'){this.storage=storage;this.key=key;this.available=true;this.records={};try{const r=JSON.parse(storage?.getItem(key)||'{}');for(const [id,v] of Object.entries(r))if(v&&typeof v==='object'&&!['__proto__','constructor','prototype'].includes(id))this.records[id]=normalize(v);}catch(e){this.available=false;}}
    get(id){return normalize(this.records[id]);}
    put(a){this.records[a.id]=normalize(a);try{this.storage?.setItem(this.key,JSON.stringify(this.records));}catch(e){this.available=false;}}
  }
  const originalSpawn=L.Life.prototype.spawn,originalStep=L.Life.prototype.stepActor;
  L.Life.prototype.spawn=function(scene,cfg,index){const a=originalSpawn.call(this,scene,cfg,index);if(a)Object.assign(a,this.careStore?.get(cfg.id)||normalize());return a;};
  L.Life.prototype.stepActor=function(scene,cfg,a,dt,hour,weather){
    if(scene.care?.needs){a.hunger=Math.min(100,a.hunger+dt*.00105);a.joy=Math.max(15,a.joy-dt*.0035);}
    if(!a.attention&&!cfg.routinePlan&&stepRest(this,scene,cfg,a,dt,hour))return;
    originalStep.call(this,scene,cfg,a,dt,hour,weather);
    if(a.state==='play')a.joy=Math.min(100,a.joy+dt*.6);
  };
  function attend(a,seconds=20){
    if(!a)return false;
    if(a.routineBrain?.active){const m=a.routineBrain.active;a.routineBrain.active=null;a.state=['sit','lie','sleep','rollSide','offerBelly'].includes(m.key)?(m.key==='sit'?'sit':'lie'):'idle';a.pose=a.state;a.stage='rest';a.elapsed=0;a.wait=4;}
    if(!a.attention&&a.state==='play'){a.state='idle';a.pose='idle';a.stage='rest';a.elapsed=0;a.wait=.4;}
    if(!a.attention){a.attention={remaining:seconds,idleState:['sit','lie'].includes(a.state)?a.state:'idle',previous:{stage:a.stage,state:a.state,elapsed:a.elapsed,wait:a.wait,speed:a.speed,row:a.row,activity:a.activity,afterAction:a.afterAction,resume:a.resume,wakeStretch:a.wakeStretch},actionRemaining:0};delete a.restMotion;a.sleeping=false;a.stage='interaction';a.state=['sit','lie'].includes(a.state)?a.state:'idle';a.elapsed=0;a.speed=0;a.activity='Te regarde';}
    else a.attention.remaining=seconds;
    return true;
  }
  function release(a){if(!a?.attention)return;delete a.restMotion;const p=a.attention.previous;delete a.attention;Object.assign(a,p);a.speed=0;}
  L.Life.prototype.stepAttention=function(a,cfg,dt){const q=a.attention;if(!q)return;if(q.session){if(!q.uiDriven)stepSession(a,cfg,dt);return;}a.elapsed+=dt;q.remaining-=dt;q.actionRemaining-=dt;if(q.actionRemaining<=0&&a.state!==q.idleState){a.state=q.idleState||'idle';a.elapsed=0;a.activity='Profite de ta compagnie';}if(q.remaining<=0)release(a);};
  const journal=(a,text,now)=>{a.journal.push({at:now,text});a.journal=a.journal.slice(-12);};
  function perform(scene,life,id,action,wallet,now=Date.now()){
    const cfg=life.profiles(scene).find(c=>c.id===id),a=life.actors.get(id),c=scene.care||SETTINGS;
    const fail=message=>({ok:false,message});
    if(!c.enabled)return fail('Les interactions sont désactivées.');if(!a||!cfg)return fail('Cet animal n’est pas encore sur la carte.');
    if(action==='resume'){if(a.attention?.session)closeSession(a,cfg);else release(a);return {ok:true,message:'La promenade reprend.'};}
    if(!['feed','water','pet','play','rest'].includes(action))return fail('Action inconnue.');
    if(a.attention?.session)return fail('Termine la caresse avant de choisir un autre soin.');
    if(a.attention?.actionRemaining>0)return fail('Laisse-le terminer son petit moment.');
    const priorVisual=api.currentPose?.(a,cfg);let state='idle',duration=4,text='';
    if(action==='feed'){
      const remaining=Math.ceil((a.lastFeed+c.feedCooldown*1000-now)/1000);
      if(remaining>0)return fail('Il savoure encore son repas. Réessaie dans '+remaining+' s.');
      if(a.hunger<15)return fail('Il n’a pas faim pour le moment.');
      if(c.feedCost>0&&(!wallet||wallet.balance()<c.feedCost))return fail('Il faut '+c.feedCost+' Nuggets pour ce repas.');
      if(c.feedCost>0&&!wallet.spend(c.feedCost))return fail('Le repas n’a pas été payé. Aucun soin appliqué.');
      a.hunger=Math.max(0,a.hunger-45);a.energy=Math.min(100,a.energy+8);a.joy=Math.min(100,a.joy+8);a.bond=Math.min(100,a.bond+3);a.lastFeed=now;a.meals++;state='eat';duration=5;text='Savoure son repas';journal(a,'Un repas partagé avec toi',now);
    }
    if(action==='water'){if(a.thirst<10)return fail('Il a déjà bien bu.');a.thirst=Math.max(0,a.thirst-60);state='drink';text='Boit de l’eau';}
    if(action==='pet'){if(now-a.lastPet<15000)return fail('Il profite encore de ta dernière caresse.');a.lastPet=now;a.joy=Math.min(100,a.joy+12);a.bond=Math.min(100,a.bond+1);state='pet';text='Apprécie ta caresse';journal(a,'Une pause câlin',now);}
    if(action==='play'){if(a.energy<20)return fail('Il préfère se reposer avant de jouer.');if(now-a.lastPlay<20000)return fail('Laisse-lui quelques secondes entre deux jeux.');a.lastPlay=now;a.energy=Math.max(0,a.energy-12);a.joy=Math.min(100,a.joy+20);a.bond=Math.min(100,a.bond+2);state='play';duration=C.playDuration(cfg)+.4;a.row=0;text='Joue avec toi';journal(a,'Un petit jeu ensemble',now);}
    if(action==='rest'){state='lie';duration=12;a.energy=Math.min(100,a.energy+12);text='Prend une pause tranquille';}
    a.externalFrom=priorVisual;attend(a,Math.max(c.attentionSeconds,duration+3));a.attention.actionRemaining=duration;a.state=state;a.elapsed=0;a.activity=text;
    life.careStore?.put(a);
    return {ok:true,message:text+(cfg.sheets[state]?'':' · animation dédiée à importer'),cost:action==='feed'?c.feedCost:0};
  }
  const neutralKind=pose=>({stand:'idle',sit:'sit',lie:'lie',flank:'rollSide',belly:'offerBelly'}[pose]);
  const frame=(kind,index=0,flip=false)=>({kind,frame:index,row:0,flip});
  const frames=(cfg,kind,flip=false)=>!cfg.sheets[kind]?[]:Array.from({length:cfg.frames[kind]||1},(_,i)=>frame(kind,i,flip));
  const equal=(a,b)=>a.kind===b.kind&&a.frame===b.frame&&!!a.flip===!!b.flip;
  function posturePath(cfg,pose){
    const standing=frame(cfg.sheets.idle?'idle':'walk'),path=[standing];
    if(pose==='stand')return path;
    if(pose==='sit'){if(cfg.sheets.sitDown)path.push(...frames(cfg,'sitDown'));path.push(frame('sit'));return path;}
    if(cfg.sheets.lieDown)path.push(...frames(cfg,'lieDown'));path.push(frame('lie'));
    if(['flank','belly'].includes(pose))path.push(...frames(cfg,'rollSide'));
    // The belly stretch starts at the LAST side-head caress, not plain lying.
    if(pose==='belly')path.push(...frames(cfg,'petSideHead'),...frames(cfg,'offerBelly'));
    return path;
  }
  function availablePosture(cfg,pose){
    return ({stand:[cfg.sheets.idle?'idle':'walk'],sit:['sit'],lie:['lie'],flank:['lie','rollSide'],belly:['lie','offerBelly']}[pose]||['missing']).every(k=>cfg.sheets[k]);
  }
  function startSession(a,cfg){
    attend(a,120);delete a.restMotion;delete a.externalFrom;delete a.bridge;delete a.lookPending;
    const q=a.attention;if(q.session)return q;
    q.session=true;q.returnPose=['sit','lie'].includes(q.previous.state)?q.previous.state:'stand';q.posture=['sit','lie'].includes(a.state)?a.state:'stand';q.path=posturePath(cfg,q.posture);q.visual=q.path.at(-1);q.motion=null;q.pendingZone=null;q.held=false;q.pendingPosture=null;q.closing=false;
    const oldRow=a.row; a.row=0;a.state=neutralKind(q.posture);a.activity='Prêt pour une caresse';
    if(oldRow!==0){const oldPath=q.path.map(f=>({...f,row:oldRow}));const turn=turnFrames(cfg,oldRow,0);const entry=[...oldPath.slice().reverse(),...turn,...q.path.slice(1)];q.motion={type:'posture',frames:entry,index:0,time:0,fps:cfg.motion.transitionFps,target:q.posture,targetPath:q.path};q.visual=entry[0];}
    return q;
  }
  function setPosture(a,cfg,pose){
    if(!availablePosture(cfg,pose))return false;
    const q=startSession(a,cfg);q.remaining=120;
    if(q.motion){q.pendingPosture=pose;petEnd(a);return true;}
    const target=posturePath(cfg,pose),old=q.path;let common=0;
    while(common<Math.min(old.length,target.length)&&equal(old[common],target[common]))common++;
    const direct=cfg.sheets.sitLie&&['sit','lie'].includes(q.posture)&&['sit','lie'].includes(pose)&&q.posture!==pose;
    const mid=direct?frames(cfg,'sitLie'):[];if(direct&&pose==='sit')mid.reverse();
    const route=direct?[q.visual,...mid,target.at(-1)]:[...old.slice(Math.max(0,common-1)).reverse(),...target.slice(common)];
    q.motion={type:'posture',frames:route.length?route:[target.at(-1)],index:0,time:0,fps:6,target:pose,targetPath:target};q.visual=q.motion.frames[0];a.activity='Change de position';return true;
  }
  const ZONES={cheekLeft:'Joue gauche',cheekRight:'Joue droite',center:'Milieu / crâne',chin:'Sous le menton',neckRight:'Cou à droite',neckLeft:'Cou à gauche',pawLeft:'Patte gauche',pawRight:'Patte droite',back:'Dos',head:'Tête',belly:'Ventre'};
  function reaction(cfg,pose,zone){
    if(pose==='belly')return zone==='belly'?{kind:cfg.sheets.bellyRub?'bellyRub':'offerBelly',hold:!cfg.sheets.bellyRub}:null;
    if(pose==='flank'){const kind={head:'petSideHead',cheekLeft:'petSideHeadLeft',cheekRight:'petSideHeadRight'}[zone];return kind&&cfg.sheets[kind]?{kind,flip:false}:null;}
    const prefix={stand:'petStand',sit:'petSit',lie:'petLie'}[pose];
    const map={cheekLeft:['Cheek',false],cheekRight:['CheekRight',false],center:['Center',false],chin:['Chin',false],neckRight:['Neck',false],neckLeft:['NeckLeft',false],pawLeft:['Paw',false],pawRight:['PawRight',false],back:['Back',false]};
    const r=map[zone];if(!prefix||!r||(zone==='back'&&pose!=='stand'))return null;
    const kind=prefix+r[0];return cfg.sheets[kind]?{kind,flip:r[1]}:null;
  }
  function zones(cfg,pose){return Object.keys(ZONES).filter(z=>reaction(cfg,pose,z));}
  // Per-frame contours override the neutral posture only where explicitly adjusted.
  function touchZones(cfg,pose,visual){const raw={...cfg.touch.zones[pose],...(visual?cfg.touch.frames?.[pose]?.[visual.kind]?.[visual.frame]:null)},f=visual||posturePath(cfg,pose).at(-1);if(!f)return raw;const t=C.poseTransform(cfg,f);if(!t.x&&!t.y&&t.scale===1)return raw;return Object.fromEntries(Object.entries(raw).map(([k,points])=>[k,points.map(p=>C.posePoint(cfg,{...f,row:f.row||0},p))]));}
  function hitZone(pose,x,y,cfg,visual){
    if(cfg?.touch?.zones?.[pose]){const area=p=>Math.abs(p.reduce((sum,v,i)=>{const w=p[(i+1)%p.length];return sum+v[0]*w[1]-w[0]*v[1];},0));return Object.entries(touchZones(cfg,pose,visual)).filter(([,p])=>p.length>=3&&C.inside([x,y],p)).sort((a,b)=>area(a[1])-area(b[1]))[0]?.[0]||null;}
    if(x<.08||x>.92||y<.06||y>.96)return null;
    if(pose==='flank')return x<.62&&y>.32?'head':null;
    if(pose==='belly')return x>.25&&x<.78&&y>.35&&y<.8?'belly':null;
    const headTop=pose==='stand'?.31:pose==='sit'?.14:.4;
    if(y<headTop)return pose==='stand'&&y>.08?'back':null;
    if(y<.66){if(y<headTop+.12||x>.42&&x<.58)return 'center';return x<.5?'cheekLeft':'cheekRight';}
    if(y<.79)return x<.38?'neckLeft':x>.62?'neckRight':'chin';
    return x<.5?'pawLeft':'pawRight';
  }
  const TOUCH_POSES=['stand','sit','lie','flank','belly'];
  const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  function touchDefaults(){const zones={};for(const pose of ['stand','sit','lie']){const top=pose==='stand'?.31:pose==='sit'?.14:.4;zones[pose]={cheekLeft:rect(.12,top+.12,.3,.66-top-.12),cheekRight:rect(.58,top+.12,.3,.66-top-.12),center:rect(.42,top,.16,.66-top),chin:rect(.38,.66,.24,.13),neckLeft:rect(.12,.66,.26,.13),neckRight:rect(.62,.66,.26,.13),pawLeft:rect(.15,.79,.33,.15),pawRight:rect(.52,.79,.33,.15)};if(pose==='stand')zones[pose].back=rect(.25,.08,.5,.23);}zones.flank={head:rect(.22,.4,.25,.3),cheekLeft:rect(.08,.4,.14,.3),cheekRight:rect(.47,.4,.15,.3)};zones.belly={belly:rect(.25,.35,.53,.45)};return {zones,frames:{},autoProgress:true,moveThreshold:.004,settleSeconds:.18,seconds:{stand:8,sit:12,lie:14,flank:10}};}
  function upgradeTouch(c){const d=touchDefaults(),t=c.touch||{};c.touch={...d,...t,seconds:{...d.seconds,...t.seconds},zones:Object.fromEntries(TOUCH_POSES.map(p=>[p,{...d.zones[p],...t.zones?.[p]}]))};}
  function validateTouch(c){
    const t=c.touch,n=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
    if(typeof t.autoProgress!=='boolean'||!n(t.moveThreshold,.001,.05)||!n(t.settleSeconds,.05,.5)||!Object.values(t.seconds).every(v=>n(v,2,120)))throw Error('Réglages de caresse invalides');
    const contours=(zones,label)=>{if(!zones||typeof zones!=='object'||Array.isArray(zones))throw Error('Zones de caresse invalides');for(const [zone,points] of Object.entries(zones)){if(!Object.hasOwn(ZONES,zone)||!Array.isArray(points)||points.length>32||points.some(v=>!Array.isArray(v)||v.length!==2||!v.every(x=>n(x,0,1)))||(points.length&&(!C.simple(points.map(v=>v.map(x=>x*1000)))||points.length<3)))throw Error('Contour de caresse invalide : '+label+' / '+zone);}};
    for(const p of TOUCH_POSES)contours(t.zones[p],p);
    if(!t.frames||typeof t.frames!=='object'||Array.isArray(t.frames))throw Error('Zones par image invalides');
    for(const [p,kinds] of Object.entries(t.frames)){if(!TOUCH_POSES.includes(p)||!kinds||typeof kinds!=='object'||Array.isArray(kinds))throw Error('Posture de caresse invalide');for(const [kind,frames] of Object.entries(kinds)){if(!Object.hasOwn(MOVEMENTS,kind)||!frames||typeof frames!=='object'||Array.isArray(frames))throw Error('Réaction de caresse invalide');for(const [index,zones] of Object.entries(frames)){if(!/^(0|[1-9][0-9]?)$/.test(index)||Number(index)>31)throw Error('Image de caresse invalide');contours(zones,p+' / '+kind+' / '+index);}}}
  }
  function touchDown(a,cfg,x,y){const q=startSession(a,cfg);q.strokeGesture=true;q.contact=true;q.strokePoint=[x,y];q.strokePose=q.posture;q.strokeCredit=0;q.strokeDistance=0;q.strokeAge=1;q.remaining=120;return hitZone(q.posture,x,y,cfg,q.visual);}
  function touchMove(a,cfg,x,y,seconds,store){const q=a.attention;if(!q?.session||!q.contact||q.closing)return false;const old=q.strokePoint;q.strokePoint=[x,y];if(q.strokePose!==q.posture){q.strokePose=q.posture;q.strokeCredit=0;return false;}if(q.pendingPosture||q.motion?.type==='posture')return false;const zone=hitZone(q.posture,x,y,cfg,q.visual);if(!old||!zone||!reaction(cfg,q.posture,zone)||!Number.isFinite(seconds)||seconds<=0){petEnd(a);return false;}const distance=Math.hypot(x-old[0],y-old[1]);q.strokeDistance=(q.strokeDistance||0)+distance;if(q.strokeDistance<cfg.touch.moveThreshold)return false;q.strokeDistance=0;if(distance>.2){petEnd(a);return false;}q.strokeAge=0;q.strokeCredit=Math.min(.12,(q.strokeCredit||0)+Math.min(.06,seconds));return petStart(a,cfg,zone,store);}
  function touchUp(a){const q=a?.attention;if(q){q.contact=false;q.strokeCredit=0;q.strokeDistance=0;}petEnd(a);}
  function touchTick(a,cfg,dt){const q=a.attention;if(!q?.strokeGesture)return;q.strokeAge=(q.strokeAge||0)+dt;const moving=q.contact&&q.strokeAge<=cfg.touch.settleSeconds;if(!moving&&q.held)petEnd(a);const active=moving&&q.motion?.type==='pet'&&q.motion.direction===1;
    if(active){const time=Math.min(dt,q.strokeCredit||0);q.strokeCredit=Math.max(0,(q.strokeCredit||0)-time);q.affectionTime=(q.affectionTime||0)+time;}
    const next={stand:'sit',sit:'lie',lie:'flank',flank:'belly'}[q.posture];if(cfg.touch.autoProgress&&next&&active&&q.affectionTime>=cfg.touch.seconds[q.posture]){if(availablePosture(cfg,next)){q.affectionTime=0;q.pendingPosture=next;petEnd(a);q.strokeCredit=0;}else q.progressBlocked=next;}
  }
  function rewardPet(a,store,now=Date.now()){
    if(now-a.lastPet<15000)return;
    a.lastPet=now;a.joy=Math.min(100,a.joy+12);a.bond=Math.min(100,a.bond+1);journal(a,'Une pause câlin',now);store?.put(a);
  }
  function petStart(a,cfg,zone,store){
    const q=startSession(a,cfg),r=reaction(cfg,q.posture,zone);if(!r||q.closing)return false;
    q.remaining=120;q.held=true;q.pendingZone=zone;
    if(q.motion){if(q.motion.type==='pet'){if(q.motion.zone!==zone)q.motion.direction=-1;else if(q.strokeGesture)q.motion.direction=1;}return true;}
    q.pendingZone=null;
    const sequence=[q.path.at(-1),...(r.hold?[]:frames(cfg,r.kind,r.flip))];
    q.motion={type:'pet',frames:sequence,index:0,time:0,fps:cfg.rates[r.kind]||6,direction:1,zone};
    a.activity='Caresse · '+ZONES[zone];rewardPet(a,store);return true;
  }
  function petEnd(a){const q=a?.attention;if(!q?.session)return;q.held=false;q.pendingZone=null;if(q.motion?.type==='pet')q.motion.direction=-1;}
  function closeSession(a,cfg){const q=a?.attention;if(!q?.session){release(a);return;}q.closing=true;q.pendingPosture=q.returnPose;petEnd(a);if(!q.motion)setPosture(a,cfg,q.returnPose);}
  function stepSession(a,cfg,dt){if(root.CannelleValidated?.petStep(a,cfg,dt))return;
    const q=a.attention;touchTick(a,cfg,dt);a.elapsed+=dt;if(!q.held)q.remaining-=dt;
    if(q.remaining<=0&&!q.closing)closeSession(a,cfg);
    const m=q.motion;
    if(m){m.time+=dt;let n=Math.floor(m.time*m.fps);m.time-=n/m.fps;
      while(n-->0&&q.motion===m){
        if(m.type==='pet'){
          const next=m.index+m.direction;
          if(next<0){q.motion=null;q.visual=q.path.at(-1);a.activity='Profite de ta compagnie';break;}
          // Keep the final reaction frame while stroking; release reverses from the current frame.
          m.index=Math.min(m.frames.length-1,next);q.visual=m.frames[m.index];
        }else if(m.index+1<m.frames.length){m.index++;q.visual=m.frames[m.index];}
        else{q.motion=null;q.posture=m.target;q.path=m.targetPath;q.visual=q.path.at(-1);a.state=neutralKind(q.posture);a.activity='Profite de ta compagnie';}
      }
    }
    if(!q.motion){
      if(q.pendingPosture){const pose=q.pendingPosture;q.pendingPosture=null;if(pose!==q.posture)setPosture(a,cfg,pose);}
      else if(q.held&&q.pendingZone){const zone=q.pendingZone;q.pendingZone=null;petStart(a,cfg,zone);}
      if(q.closing&&!q.motion&&q.posture===q.returnPose){
        if(!q.returnTurn&&q.previous.row!==0){q.returnTurn=true;const oldPath=q.path,target=oldPath.map(f=>({...f,row:q.previous.row}));q.motion={type:'posture',frames:[...oldPath.slice().reverse(),...turnFrames(cfg,0,q.previous.row),...target.slice(1)],index:0,time:0,fps:cfg.motion.transitionFps,target:q.returnPose,targetPath:target};}
        else release(a);
      }
    }
  }
  function sample(a,cfg){
    if(a.attention?.session)return a.attention.visual;
    if(a.restMotion&&root.CannelleValidated?.active(cfg))return root.CannelleValidated.loop(cfg,a.restMotion.kind,a.restMotion.elapsed,a.row);
    if(a.restMotion)return {kind:a.restMotion.kind,frame:Math.floor(a.restMotion.elapsed*cfg.rates[a.restMotion.kind])%cfg.frames[a.restMotion.kind],row:a.row};
    if(a.sleeping&&cfg.sheets.sleep)return {kind:'sleep',frame:0,row:a.row};
    return null;
  }
  function stepRest(life,scene,cfg,a,dt,hour){
    if(a.stage!=='rest'||!['sit','lie'].includes(a.state)){delete a.restMotion;delete a.restVisit;a.sleeping=false;return false;}
    a.sleeping=has(cfg,'sleep',a.row)&&a.state==='lie'&&a.elapsed>5&&(cfg.sleepStart>cfg.sleepEnd?(hour>=cfg.sleepStart||hour<cfg.sleepEnd):(hour>=cfg.sleepStart&&hour<cfg.sleepEnd));
    a.scratchCooldown=Math.max(0,(a.scratchCooldown||0)-dt);
    if(a.restMotion){const m=a.restMotion;m.elapsed+=dt;a.elapsed+=dt;if(m.elapsed>=m.duration){delete a.restMotion;a.activity='Se repose assis';}return true;}
    if(a.state!=='sit'||!cfg.sheets.sit||!cfg.routines||a.elapsed<2)return false;
    if(a.restVisit)return false;a.restVisit=true;
    let kind=null;
    if([0,2,4,6].includes(a.row)&&cfg.sheets.scratchSit&&!a.scratchCooldown&&life.random()<.3){kind='scratchSit';a.scratchCooldown=60;}
    else if(a.row===0&&cfg.sheets.pantSit&&life.random()<.45)kind='pantSit';
    if(kind){a.restMotion={kind,elapsed:0,duration:kind==='scratchSit'?cfg.frames[kind]/cfg.rates[kind]*3:4};a.activity=kind==='scratchSit'?'Se gratte, assis':'Halète doucement, assis';return true;}
    return false;
  }
  // Motion graph: optional artwork never blocks a route. Each frame retains its row.
  function has(cfg,kind,row=0){return !!cfg.sheets[kind]&&(!cfg.availableRows?.[kind]||cfg.availableRows[kind].includes(C.frontOnly(kind)?0:row));}
  function neutral(cfg,row=0,kind='idle'){const k=[kind,'idle','walk','sit','lie'].find(k=>has(cfg,k,row));return {kind:k||'idle',frame:0,row};}
  function seq(cfg,kind,row=0){return has(cfg,kind,row)?Array.from({length:cfg.frames[kind]||1},(_,frame)=>({kind,frame,row:C.frontOnly(kind)?0:row})):[];}
  function turnFrames(cfg,from,to,kind='idle'){if(root.CannelleValidated?.active(cfg))return root.CannelleValidated.turns(cfg,from,to);const out=[];let row=from;for(let i=0;i<8&&row!==to;i++){const diff=(to-row+8)%8;row=(row+(diff<=4?1:7))%8;out.push(neutral(cfg,row,kind));}return out;}
  function routeTo(cfg,kind,row=0){if(root.CannelleValidated?.active(cfg))return root.CannelleValidated.route(cfg,kind,row);
    const base=neutral(cfg,row),out=[base];
    if(['sit','pantSit','scratchSit'].includes(kind)){out.push(...seq(cfg,'sitDown',row),neutral(cfg,row,'sit'));if(kind!=='sit')out.push(...seq(cfg,kind,row));}
    else if(['lie','sleep'].includes(kind)){out.push(...seq(cfg,'lieDown',row),neutral(cfg,row,'lie'));if(kind==='sleep')out.push(...seq(cfg,'sleepDown',row),...seq(cfg,'sleep',row));}
    else if(['rollSide','petSideHead','offerBelly','bellyRub'].includes(kind)){out.push(...seq(cfg,'lieDown',row),neutral(cfg,row,'lie'),...seq(cfg,'rollSide',0));if(kind!=='rollSide')out.push(...seq(cfg,'petSideHead',0));if(['offerBelly','bellyRub'].includes(kind))out.push(...seq(cfg,'offerBelly',0));if(kind==='bellyRub')out.push(...seq(cfg,'bellyRub',0));}
    else if(kind==='sniffWalk'){out.push(...seq(cfg,'sniffWalkDown',row),...seq(cfg,'sniffWalk',row));}
    else if(kind==='run'){out.push(...seq(cfg,'runStart',row),...seq(cfg,'run',row));}
    else if(kind==='clickLook'){out.push(...seq(cfg,'clickTurn',row),...seq(cfg,'clickLook',row));}
    else if(kind!=='idle')out.push(...seq(cfg,kind,row));
    return out;
  }
  function connect(cfg,from,to){if(root.CannelleValidated?.active(cfg))return root.CannelleValidated.connect(cfg,from,to);
    if(from.kind===to.kind&&from.row===to.row)return [];
    const row=from.row??0,newRow=to.row??row,out=[from];
    const distinct=frames=>frames.filter((f,i)=>!i||!equal(f,frames[i-1])||f.row!==frames[i-1].row);
    // Seated gestures must enter/leave through their seated neutral pose.
    // This also lets connect handle standing up and turning before sitting again.
    if(['scratchSit','pantSit'].includes(from.kind)){
      const rest=neutral(cfg,row,'sit');
      return distinct([from,rest,...connect(cfg,rest,to),to]);
    }
    if(['scratchSit','pantSit'].includes(to.kind)){
      const rest=neutral(cfg,newRow,'sit');
      return distinct([...connect(cfg,from,rest),rest,to]);
    }
    const add=(k,reverse=false)=>{const a=seq(cfg,k,row);out.push(...(reverse?a.reverse():a));};
    if(['sit','lie'].includes(from.kind)&&['sit','lie'].includes(to.kind)&&row===newRow&&has(cfg,'sitLie',row)){add('sitLie',to.kind==='sit');out.push(to);return out;}
    if(from.kind==='sniffWalk'){add('sniffWalkDown',true);}
    else if(from.kind==='run')add('runStart',true);
    else if(from.kind==='sleep'){add('sleepDown',true);out.push(neutral(cfg,row,'lie'));if(to.kind!=='lie'||row!==newRow)add('lieDown',true);}
    else if(from.kind==='sit'&&(to.kind!=='sit'||row!==newRow))add('sitDown',true);
    else if(from.kind==='lie'&&((to.kind!=='lie'&&to.kind!=='sleep')||row!==newRow))add('lieDown',true);
    else if(from.kind==='clickLook'){add('clickLook',true);add('clickTurn',true);}
    else if(from.kind==='play')out.push(...seq(cfg,'play',row).slice((from.frame||0)+1));
    else if(from.kind==='playTail'&&has(cfg,'play',row))out.push(seq(cfg,'play',row)[0]);
    else if(from.kind.startsWith('petStand'))out.push(...seq(cfg,from.kind,row).slice(0,from.frame||0).reverse());
    else if(['shake','sniff','eat','drink','stretch','yawn','lick'].includes(from.kind)){
      // Finish the gesture, rather than reversing a swallow, lick or yawn.
      out.push(...seq(cfg,from.kind,row).slice((from.frame||0)+1));
    }
    const sameRest=row===newRow&&(from.kind==='lie'&&to.kind==='sleep'||from.kind==='sleep'&&to.kind==='lie');
    const gait=['walk','run','sniffWalk'];
    if(!sameRest&&!(gait.includes(from.kind)&&gait.includes(to.kind)&&row===newRow))out.push(neutral(cfg,row));
    out.push(...turnFrames(cfg,row,newRow));
    if(to.kind==='sleep')out.push(...(from.kind==='lie'&&row===newRow?[]:seq(cfg,'lieDown',newRow)),neutral(cfg,newRow,'lie'),...seq(cfg,'sleepDown',newRow));
    else if(to.kind==='sit')out.push(...seq(cfg,'sitDown',newRow));
    else if(to.kind==='lie'&&(from.kind!=='sleep'||row!==newRow))out.push(...seq(cfg,'lieDown',newRow));
    else if(to.kind==='sniffWalk')out.push(...seq(cfg,'sniffWalkDown',newRow));
    else if(to.kind==='run')out.push(...seq(cfg,'runStart',newRow));
    else if(to.kind==='playTail'&&has(cfg,'play',newRow))out.push(seq(cfg,'play',newRow)[0]);
    else if(to.kind==='clickLook')out.push(...seq(cfg,'clickTurn',newRow),...seq(cfg,'clickLook',newRow));
    out.push(to);return out.filter((f,i)=>!i||!equal(f,out[i-1])||f.row!==out[i-1].row);
  }
  function previewTimeline(cfg,fromKind,toKind,row=0,mode='roundtrip'){if(root.CannelleValidated?.active(cfg))return root.CannelleValidated.preview(cfg,fromKind,toKind,row,mode);
    const part=(kind,phase)=>{
      const r=C.frontOnly(kind)?0:row,n=cfg.frames[kind]||1;
      if(!has(cfg,kind,r))return [{kind,frame:0,row:r,duration:1,phase,missing:true}];
      const frames=seq(cfg,kind,r),repeats=['walk','run','sniffWalk'].includes(kind)?2:1;
      return Array.from({length:repeats},()=>frames.map(f=>({...f,duration:n===1?1:1/(cfg.rates[kind]||6),phase}))).flat();
    };
    const first=part(fromKind,'Départ');if(mode==='single')return first;
    const last=part(toKind,'Arrivée');
    const connection=(a,b,phase)=>{
      if(a.missing||b.missing)return [];
      let frames;
      if(['rollSide','petSideHead','offerBelly','bellyRub'].some(k=>[a.kind,b.kind].includes(k))){
        const p=routeTo(cfg,a.kind,a.row),q=routeTo(cfg,b.kind,b.row);let common=0;
        while(common<Math.min(p.length,q.length)&&p[common].kind===q[common].kind&&p[common].frame===q[common].frame&&p[common].row===q[common].row)common++;
        frames=[...p.slice(Math.max(0,common-1)).reverse(),...q.slice(common)];
      }else frames=connect(cfg,a,b);
      // The preceding/following movement already displays these endpoint frames.
      // Repeating them here adds an artificial pause at each join.
      const same=(x,y)=>equal(x,y)&&x.row===y.row;
      if(frames.length&&same(frames[0],a))frames=frames.slice(1);
      if(frames.length&&same(frames.at(-1),b))frames=frames.slice(0,-1);
      return frames.map(f=>({...f,duration:1/(cfg.motion?.transitionFps||6),phase}));
    };
    return [...first,...connection(first.at(-1),last[0],'Raccord aller'),...last,...connection(last.at(-1),first[0],'Raccord retour')];
  }
  // One draw per opportunity; residual probability means keep the current activity.
  const RULES={
    pee:{label:'Fait pipi à l’écart',group:'toilet',chance:70,cooldown:180,min:4,max:6},
    poop:{label:'Fait ses besoins à l’écart',group:'toilet',chance:30,cooldown:240,min:5,max:8},
    run:{label:'Courir un moment',group:'travel',chance:15,cooldown:45,min:4,max:8},
    sniffWalk:{label:'Renifler en marchant',group:'travel',chance:30,cooldown:18,min:3,max:7},
    sit:{label:'S’asseoir et observer',group:'rest',chance:28,cooldown:40,min:12,max:22},
    lie:{label:'S’allonger et se reposer',group:'rest',chance:16,cooldown:65,min:18,max:32},
    sniff:{label:'Renifler sur place',group:'rest',chance:18,cooldown:25,min:3,max:6},
    yawn:{label:'Bâiller',group:'seated',chance:12,cooldown:70,min:2,max:3},
    lick:{label:'Se lécher le museau',group:'rest',chance:10,cooldown:35,min:2,max:3},
    play:{label:'Inviter le joueur à jouer',group:'rest',chance:8,cooldown:100,min:10,max:12},
    scratchSit:{label:'Se gratter assis',group:'seated',chance:20,cooldown:75,min:2,max:4},
    pantSit:{label:'Haleter assis de face',group:'seated',chance:18,cooldown:50,min:3,max:6},
    sleep:{label:'Dormir pendant la nuit',group:'night',chance:65,cooldown:80,min:30,max:55},
    rollSide:{label:'Se coucher sur le flanc',group:'lying',chance:15,cooldown:85,min:8,max:14},
    offerBelly:{label:'S’étirer et présenter le ventre',group:'lying',chance:8,cooldown:100,min:6,max:10},
    stretch:{label:'S’étirer',group:'wake',chance:65,cooldown:45,min:1,max:2,extra:{group:'rest',chance:7}},
    shake:{label:'Se secouer',group:'wet',chance:85,cooldown:50,min:2,max:3,extra:{group:'rest',chance:5}},
    bark:{label:'Aboyer après quelque chose',group:'rest',chance:6,cooldown:90,min:1.4,max:2.2},
    headTilt:{label:'Pencher la tête, curieux',group:'rest',chance:5,cooldown:90,min:1.5,max:2.5},
    greet:{label:'Saluer un compagnon proche',group:'social',chance:50,cooldown:60,min:2,max:3}
  };
  function planDefaults(){return {version:1,intervalMin:12,intervalMax:22,rules:Object.fromEntries(Object.entries(RULES).map(([k,r])=>[k,{chance:r.chance,cooldown:r.cooldown,min:r.min,max:r.max}]))};}
  function upgradePlan(c){const d=planDefaults(),old=c.routinePlan||{};c.routinePlan={...d,...old,rules:Object.fromEntries(Object.keys(RULES).map(k=>[k,{...d.rules[k],...old.rules?.[k]}]))};}
  function validatePlan(c){const p=c.routinePlan,n=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;if(!n(p.intervalMin,3,120)||!n(p.intervalMax,p.intervalMin,180))throw Error('Intervalles de routines invalides');for(const k of Object.keys(RULES)){const r=p.rules[k];if(!n(r.chance,0,100)||!n(r.cooldown,0,600)||!n(r.min,1,120)||!n(r.max,r.min,180))throw Error('Routine invalide : '+k);}}
  function routineState(a){return a.routineBrain??={clock:0,next:5,nextTravel:5,cooldowns:{},log:[],active:null,last:null,childAt:0};}
  function eligible(cfg,a,key,hour,weather){
    const night=L.isNight(hour,cfg),wet=weather.rain>.12||weather.snow>.3;
    if(key==='run')return !!cfg.motion.run&&a.energy>45;
    if(key==='sniffWalk')return !!cfg.motion.sniffWalk&&!wet;
    if(key==='play')return !night&&!wet&&a.energy>45;
    if(['yawn','lick'].includes(key))return !!cfg.motion.gestures;
    if(key==='sleep')return night;
    if(key==='scratchSit')return [0,2,4,6].includes(a.row)||[0,2,4,6].some(row=>has(cfg,key,row));
    if(key==='pantSit')return a.row===0||has(cfg,key,0);
    if(['rollSide','offerBelly'].includes(key))return (a.row===0||has(cfg,key,0))&&!wet;
    return !wet||['shake','greet','stretch'].includes(key);
  }
  function probabilities(cfg,a,groups,hour,weather){
    const r=routineState(a),entries=[],child=groups.includes('seated')||groups.includes('lying');
    for(const [key,def] of Object.entries(RULES)){
      if(!cfg.sheets?.[key])continue; // pas d'image pour cette action (se rouler, ventre, besoins…) : on ne la tire jamais, sinon il clignotait debout
      const viaExtra=!groups.includes(def.group)&&def.extra&&groups.includes(def.extra.group);
      if((!groups.includes(def.group)&&!viaExtra)||!eligible(cfg,a,key,hour,weather)||r.clock<(r.cooldowns[key]||0)||((viaExtra||['bark','headTilt'].includes(key))&&!has(cfg,key,C.frontOnly(key)?0:a.row))
        // Enchaîné pendant qu'il est assis/couché : seulement ce qui existe dans SA direction, sinon il se relevait, tournait et se rasseyait.
        ||(child&&(!has(cfg,key,C.frontOnly(key)?0:a.row)||(C.frontOnly(key)&&a.row!==0))))continue;
      let weight=viaExtra?def.extra.chance:(cfg.routinePlan.rules[key]||def).chance;
      if(key===r.last)weight*=.25;
      if(key==='lie'&&a.energy<40)weight*=2;
      if(key==='yawn'&&a.energy<40)weight*=2;
      if(key==='play'&&a.joy<40)weight*=1.5;
      if(weight>0)entries.push({key,weight});
    }
    const denominator=Math.max(100,entries.reduce((sum,e)=>sum+e.weight,0));
    return entries.map(e=>({...e,probability:e.weight/denominator}));
  }
  function drawRoutine(life,cfg,a,groups,hour,weather){const choices=probabilities(cfg,a,groups,hour,weather),roll=life.random();let sum=0;for(const e of choices){sum+=e.probability;if(roll<sum)return e;}return null;}
  function recordRoutine(cfg,a,choice,row){const r=routineState(a),setting=cfg.routinePlan.rules[choice.key]||RULES[choice.key];/* après s'être assis ou couché, il reste debout un bon moment avant de se rasseoir */if(['sit','lie','sleep'].includes(choice.key))for(const k of ['sit','lie'])r.cooldowns[k]=Math.max(r.cooldowns[k]||0,r.clock+60);r.cooldowns[choice.key]=r.clock+setting.cooldown;r.last=choice.key;r.log.unshift({at:Math.round(r.clock),kind:choice.key,label:RULES[choice.key].label,probability:choice.probability,row,available:has(cfg,choice.key,row)});r.log.length=Math.min(12,r.log.length);}
  function duration(life,cfg,key){const d=cfg.routinePlan.rules[key]||RULES[key];const seconds=d.min+life.random()*(d.max-d.min);return key==='play'?Math.max(C.playDuration(cfg),seconds):seconds;}
  function fullPath(cfg,key,row){return routeTo(cfg,key,row).map(f=>({...f,row:C.frontOnly(f.kind)?0:row}));}
  function startRoutine(life,cfg,a,choice,child=false){
    const r=routineState(a),key=choice.key,front=C.frontOnly(key);let row=front?0:(r.active?.row??a.row);
    const rows=(cfg.availableRows?.[key]||[0,1,2,3,4,5,6,7]).filter(v=>has(cfg,key,v)&&(cfg.validated||key!=='scratchSit'||[0,2,4,6].includes(v)));
    if(!front&&rows.length&&!rows.includes(row)){const distance=v=>Math.min((v-row+8)%8,(row-v+8)%8);row=rows.slice().sort((x,y)=>distance(x)-distance(y))[0];}
    recordRoutine(cfg,a,choice,row);
    const start=api.routineSample(a,cfg)||api.currentPose(a,cfg),target=has(cfg,key,row)?fullPath(cfg,key,row):[start],source=fullPath(cfg,start.kind,start.row??a.row);
    let common=0;while(common<Math.min(source.length,target.length)&&equal(source[common],target[common])&&source[common].row===target[common].row)common++;
    let entry=[start,...source.slice(Math.max(0,common-1)).reverse(),...turnFrames(cfg,start.row??a.row,row),...target.slice(common)];
    if(child&&['scratchSit','pantSit'].includes(key))entry=[start,...turnFrames(cfg,start.row??a.row,row,'sit'),...seq(cfg,key,row).slice(0,1)];
    let endpoint=target.at(-1)||neutral(cfg,row);const hold=duration(life,cfg,key);
    const toilet=['pee','poop'].includes(key)&&has(cfg,key,row);if(toilet){const frames=seq(cfg,key,row);endpoint=frames[Math.min(1,frames.length-1)];entry=[start,...frames.slice(0,2)];}
    const action={key,row,phase:'entry',frames:entry,index:0,time:0,elapsed:0,duration:hold,endpoint,origin:start,exit:entry.slice().reverse(),child:null,childChecked:false,missing:!has(cfg,key,row),oldActivity:a.activity};
    if(toilet)action.exit=[endpoint,...seq(cfg,key,row).slice(2),start];
    if(root.CannelleValidated?.active(cfg)&&!action.missing){const baseClip=cfg.validated.clips[key],c={...baseClip,...baseClip?.byRow?.[row]};action.endpoint={kind:key,frame:c?.loop[0]||0,row};action.frames=root.CannelleValidated.connect(cfg,start,action.endpoint);action.exit=root.CannelleValidated.connect(cfg,action.endpoint,start);if(!action.frames.length)action.frames=[action.endpoint];if(!action.exit.length)action.exit=[start];}
    if(child)r.active.child=action;else r.active=action;a.activity=RULES[key].label+(action.missing?' · image indisponible':'');
    return action;
  }
  function routineSample(a,cfg){const active=a.routineBrain?.active;if(!active)return null;const m=active.child||active;
    if(m.phase!=='hold')return m.frames[Math.min(m.index,m.frames.length-1)]||m.origin;
    if(m.missing)return m.origin;
    if(m.key==='play')return C.playSample(cfg,Math.min(m.elapsed,C.playDuration(cfg)-.001),m.row);
    if(['sit','lie','sleep','rollSide','offerBelly','pee','poop'].includes(m.key))return m.endpoint;
    if(root.CannelleValidated?.active(cfg)){const f=root.CannelleValidated.loop(cfg,m.key,m.elapsed,m.row);if(f)return f;}
    const count=cfg.frames[m.key]||1,once=['yawn','lick','stretch'].includes(m.key);
    return {kind:m.key,row:m.row,frame:once?Math.min(count-1,Math.floor(m.elapsed*cfg.rates[m.key])):Math.floor(m.elapsed*cfg.rates[m.key])%count};
  }
  function stepRoutine(life,scene,cfg,a,dt,hour,weather){
    if(!cfg.routinePlan||a.visit)return false;const r=routineState(a);if(a.attention)return false;r.clock+=dt;
    const sheltered=scene.dog.nodes.some(n=>n.id===a.node&&['home','shelter'].includes(n.tag));
    const wet=!sheltered&&(weather.rain>.12||weather.snow>.3);
    if(r.active){
      if(scene.care?.needs)a.hunger=Math.min(100,a.hunger+dt*.00105);a.thirst=Math.min(100,a.thirst+dt*.002);if(['sit','lie','sleep'].includes(r.active.key))a.energy=Math.min(100,a.energy+dt*.8);
      const parent=r.active,m=parent.child||parent;
      if((!cfg.routines||wet)&&m.phase!=='exit'){m.phase='exit';m.frames=m.exit;m.index=0;m.time=0;}
      if(m.phase==='hold'){
        m.elapsed+=dt;
        if(m===parent&&!m.missing&&!m.childChecked&&m.elapsed>=3){m.childChecked=true;const groups=m.key==='sit'?['seated']:m.key==='lie'?['lying','night']:[];const choice=drawRoutine(life,cfg,{...a,row:m.row},groups,hour,weather);if(choice){startRoutine(life,cfg,a,choice,true);return true;}}
        if(m.elapsed>=m.duration){m.phase='exit';m.frames=m.exit;m.index=0;m.time=0;}
      }else{m.time+=dt;while(m.time>=(m.frames[m.index]?.duration||1/cfg.motion.transitionFps)){m.time-=m.frames[m.index]?.duration||1/cfg.motion.transitionFps;m.index++;if(m.index>=m.frames.length){if(m.phase==='entry'){m.phase='hold';m.index=0;}else{if(parent.child){parent.child=null;a.activity=RULES[parent.key].label+(parent.missing?' · image indisponible':'');}else{r.active=null;r.next=r.clock+cfg.routinePlan.intervalMin+life.random()*(cfg.routinePlan.intervalMax-cfg.routinePlan.intervalMin);a.activity=m.oldActivity;}if(m.key==='sleep'&&cfg.routines){const wake=drawRoutine(life,cfg,a,['wake'],hour,weather);if(wake)startRoutine(life,cfg,a,wake,m!==parent);}}break;}}}
      return true;
    }
    if(!cfg.routines){a.travelMode='walk';a.routineMissing=null;return false;}
    if(['up','down','action','orientRest'].includes(a.stage)||a.lookPending||a.restMotion)return false;
    if(a.stage==='travel'){
      if(a.urgentFree){a.travelMode='run';return false;}
      if(r.travelUntil&&r.clock>=r.travelUntil){a.travelMode='walk';r.travelUntil=0;a.routineMissing=null;}
      if(r.clock<(r.nextTravel||0))return false;
      r.nextTravel=r.clock+cfg.routinePlan.intervalMin+life.random()*(cfg.routinePlan.intervalMax-cfg.routinePlan.intervalMin);
      const choice=drawRoutine(life,cfg,a,['travel'],hour,weather);
      if(choice){recordRoutine(cfg,a,choice,a.row);a.travelMode=choice.key;r.travelUntil=r.clock+duration(life,cfg,choice.key);a.routineMissing=has(cfg,choice.key,a.row)?null:RULES[choice.key].label;}
      else{a.travelMode='walk';a.routineMissing=null;}
      return false;
    }
    if(a.stage!=='rest'||!['idle','sit','lie'].includes(a.state)||r.clock<r.next||wet)return false;
    r.next=r.clock+cfg.routinePlan.intervalMin+life.random()*(cfg.routinePlan.intervalMax-cfg.routinePlan.intervalMin);
    const groups=a.state==='sit'?['seated']:a.state==='lie'?['lying','night']:L.isNight(hour,cfg)?['night','rest']:['rest'];
    const choice=drawRoutine(life,cfg,a,groups,hour,weather);if(!choice)return false;
    startRoutine(life,cfg,a,choice);return true;
  }
  const bondLabel=a=>a.bond>=60?'Complice':a.bond>=20?'Ami':'Fait connaissance';
  // S'asseoir pour un événement (cadeau, balle, tutoriel…) : s'il est déjà assis (ou en train), il reste
  // comme il est. Avant, on relançait l'animation « s'asseoir » depuis le début : on le voyait se relever
  // d'un coup puis se rasseoir très vite, comme en double.
  const SEATED=['sit','sitDown','pantSit','scratchSit','yawn','clickLookSit'];
  function sitDown(a,row){
    if(!a)return false;
    // Assis par une routine (s'asseoir, haleter, se gratter…) : on arrête la routine sans le faire se relever.
    const rb=a.routineBrain?.active;
    if(rb&&['sit','pantSit','scratchSit','yawn'].includes(rb.key)){a.routineBrain.active=null;a.state=rb.key==='sit'?'sit':'sit';delete a.bridge;delete a.validatedBlend;}
    if(SEATED.includes(a.state)){if(a.attention)a.attention.actionRemaining=Math.min(a.attention.actionRemaining??0,a.state==='sitDown'?a.attention.actionRemaining??.66:0);return false;}
    if(Number.isFinite(row))a.row=row;a.state='sitDown';a.elapsed=0;if(a.attention)a.attention.actionRemaining=.66;return true;
  }
  const api={previewTimeline,touchZones,validateTouch,touchDefaults,touchDown,touchMove,touchUp,touchTick,TOUCH_POSES,startRoutine,RULES,planDefaults,probabilities,routineState,routineSample,stepRoutine,drawRoutine,recordRoutine,MOVEMENTS,ZONES,has,neutral,seq,routeTo,connect,turnFrames,posturePath,availablePosture,startSession,setPosture,reaction,zones,hitZone,petStart,petEnd,closeSession,stepSession,sample,SETTINGS,upgrade,normalize,Store,attend,release,perform,bondLabel,sitDown};root.CannelleCare=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);

/* Coordinated playback shared by the world, the focused view and the workshop. */
(function(root){
  'use strict';
  const Care=root.CannelleCare,C=root.CannelleLandCore,L=root.CannelleLife;
  const oldSample=Care.sample,oldStep=L.Life.prototype.stepActor;
  L.Life.prototype.routineEvent=function(cfg,a,key,hour,weather){
    const r=Care.routineState(a);r.events??={};if(r.clock<(r.events[key]||0))return false;r.events[key]=r.clock+10;
    const choices=Care.probabilities(cfg,a,[Care.RULES[key].group],hour,weather),choice=choices.find(c=>c.key===key);
    if(!choice||this.random()>=choice.probability)return false;Care.recordRoutine(cfg,a,choice,a.row);return true;
  };
  const signature=f=>f.kind+':'+(f.row||0);
  function pose(a,cfg){
    if(cfg.validated?.version===79&&a.state==='stretch'&&a.stage==='action')return Care.sample(a,cfg);
    const special=Care.routineSample(a,cfg)||oldSample(a,cfg);if(special)return special;
    if(root.CannelleValidated?.active(cfg)&&!['up','down'].includes(a.stage)&&!['walk','run','sniffWalk'].includes(a.state)){const f=root.CannelleValidated.loop(cfg,a.state,a.elapsed,a.row);if(f)return f;}
    if(a.gesture)return {kind:a.gesture.kind,frame:Math.min((cfg.frames[a.gesture.kind]||1)-1,Math.floor(a.gesture.elapsed*(cfg.rates[a.gesture.kind]||6))),row:a.row};
    if(a.state==='play')return C.playSample(cfg,a.elapsed,a.row);
    if(C.transitionPose(a.state)&&['up','down'].includes(a.stage)){const s=C.animationSequence(cfg,a.state),i=Math.min(s.length-1,Math.floor(a.elapsed*cfg.rates[a.state]));return {...s[a.stage==='up'?s.length-1-i:i],row:a.row};}
    const n=cfg.frames[a.state]||1;
    return {kind:a.state,frame:['walk','run','sniffWalk'].includes(a.state)?Math.floor((a.stridePhase??(a.phase/(cfg.frames.walk||1))??0)*n)%n:Math.floor(a.elapsed*(cfg.rates[a.state]||1))%n,row:C.frontOnly(a.state)?0:a.row};
  }
  function bridge(a,cfg,frames){
    const clean=frames.filter(f=>Care.has(cfg,f.kind,f.row||0));
    if(clean.length>1)a.bridge={frames:clean,index:0,time:0,fps:cfg.motion?.transitionFps||6};
  }
  function stepBridge(a,dt){const b=a.bridge;if(!b)return false;b.time+=dt;while(b.time>=(b.frames[b.index]?.duration||1/b.fps)){b.time-=b.frames[b.index]?.duration||1/b.fps;b.index++;if(b.index>=b.frames.length){delete a.bridge;if(a.restoreActivity){a.activity=a.restoreActivity;delete a.restoreActivity;}break;}}return true;}
  Care.sample=function(a,cfg){const b=a.bridge;return b?b.frames[b.index]:Care.routineSample(a,cfg)|| (a.gesture?pose(a,cfg):oldSample(a,cfg))||(['run','sniffWalk'].includes(a.state)?pose(a,cfg):null);};
  Care.currentPose=pose;Care.beginBridge=bridge;
  Care.requestLook=function(a,cfg){if(!a||a.attention||a.lookPending||a.bridge)return; a.lookPending=true;a.lookWait=0;};
  L.Life.prototype.stepActor=function(scene,cfg,a,dt,hour,weather){
    if(a.attention?.session){delete a.externalFrom;delete a.bridge;delete a.lookPending;oldStep.call(this,scene,cfg,a,dt,hour,weather);return;}
    if(stepBridge(a,dt))return;
    if(a.externalFrom){const from=a.externalFrom;delete a.externalFrom;bridge(a,cfg,Care.connect(cfg,from,pose(a,cfg)));if(a.bridge)return;}
    const before=pose(a,cfg),stage=a.stage;
    if(a.lookPending){
      a.lookWait+=dt;
      // Let an existing transition land before the click reaction takes over.
      if(!['up','down','action'].includes(a.stage)){
        if(a.stage==='travel'&&a.speed>2){a.travelMode='walk';oldStep.call(this,scene,{...cfg,speed:2,motion:{...cfg.motion,run:false,sniffWalk:false,runMultiplier:1,sniffMultiplier:1}},a,dt,hour,weather);return;}
        delete a.lookPending;
        const reaction=Care.lookSequence?.(a,cfg,before);
        if(reaction?.length){a.restoreActivity=a.activity;bridge(a,cfg,reaction);a.activity='Te regarde avec curiosité';return;}
        const row=a.row,to={kind:'clickLook',frame:(cfg.frames.clickLook||1)-1,row};
        if(Care.has(cfg,'clickLook',row)){
          const path=Care.connect(cfg,before,to),hold=Array.from({length:Math.ceil((cfg.motion?.transitionFps||6)*1.2)},()=>to);
          a.restoreActivity=a.activity;bridge(a,cfg,[...path,...hold,...Care.connect(cfg,to,before)]);a.activity='Te regarde';return;
        }
      }
    }
    if(Care.stepRoutine(this,scene,cfg,a,dt,hour,weather)){}
    else if(a.gesture){a.gesture.elapsed+=dt;a.elapsed+=dt;if(a.gesture.elapsed>=a.gesture.duration){delete a.gesture;a.activity='Observe les alentours';}}
    else oldStep.call(this,scene,cfg,a,dt,hour,weather);
    if(a.stage==='travel'&&a.routineMissing)a.activity=a.routineMissing+' · image indisponible';
    if(!cfg.routinePlan&&!a.attention&&!a.gesture&&!a.restMotion&&a.stage==='rest'&&a.state==='idle'&&cfg.routines&&cfg.motion?.gestures){
      a.gestureCooldown=Math.max(0,(a.gestureCooldown??12)-dt);
      if(a.gestureCooldown===0&&a.elapsed>2){a.gestureCooldown=20+this.random()*25;const available=['yawn','lick'].filter(k=>Care.has(cfg,k,a.row));if(available.length){const kind=available[Math.floor(this.random()*available.length)];a.gesture={kind,elapsed:0,duration:cfg.frames[kind]/cfg.rates[kind]};a.activity=kind==='yawn'?'Bâille':'Se lèche le museau';}}
    }
    const after=pose(a,cfg);
    if(!(cfg.validated?.version===79&&((a.stage==='action'&&a.state==='stretch')||(stage==='action'&&before.kind==='stretch')))&&signature(before)!==signature(after)&&!a.attention?.session&&!a.routineBrain?.active&&!(cfg.validated&&['walk','run','sniffWalk'].includes(before.kind)&&['walk','run','sniffWalk'].includes(after.kind))){
      // The existing sit/lie player already supplies endpoints; don't run it twice.
      if(['up','down'].includes(a.stage)||['up','down'].includes(stage)){
        if(before.kind==='sleep')bridge(a,cfg,[before,...Care.seq(cfg,'sleepDown',before.row).reverse(),Care.neutral(cfg,before.row,'lie')]);
      }else if(cfg.validated||before.row===after.row||['walk','run','sniffWalk'].includes(before.kind)){
        bridge(a,cfg,Care.connect(cfg,before,after));
      }
    }
  };
})(typeof window!=='undefined'?window:globalThis);

/* Player pickup: one owner, frozen routines, safe ground placement. */
(function(root){
  'use strict';
  const Care=root.CannelleCare,C=root.CannelleLandCore,L=root.CannelleLife;
  const oldSample=Care.sample,oldStep=L.Life.prototype.stepActor;
  Care.canLift=a=>!!a&&!a.carry&&!a.visit&&!a.attention;
  Care.lift=function(a,cfg){
    if(!Care.canLift(a))return false;
    const original=C.clone(a),fallback=Care.currentPose(a,cfg),distance=row=>Math.min((row-a.row+8)%8,(a.row-row+8)%8);
    const rows=[0,2,4,6].sort((x,y)=>distance(x)-distance(y)),row=rows.find(r=>Care.has(cfg,'carry',r))??rows[0];
    a.carry={phase:'held',time:0,height:0,original,fallback,row,valid:true,scaleY:a.y};
    a.stage='carried';a.speed=0;a.row=row;a.activity='Dans ta main';return true;
  };
  Care.canPlaceAnimal=function(scene,cfg,p){
    if(!p.every(Number.isFinite)||p[0]<0||p[1]<0||p[0]>scene.width||p[1]>scene.height)return false;
    if(!L.freeClear(scene,p,p))return false;
    // Graph-only projects must retain a reachable connection after repositioning.
    return cfg.freedom?.enabled!==false||scene.dog.nodes.some(n=>C.walkable(scene,p,[n.x,n.y]));
  };
  Care.moveLift=function(scene,cfg,a,p){if(a?.carry?.phase!=='held')return false;a.x=p[0];a.y=p[1];a.carry.valid=Care.canPlaceAnimal(scene,cfg,p);return a.carry.valid;};
  Care.cancelLift=function(a){if(!a?.carry)return;const original=a.carry.original;for(const k of Object.keys(a))delete a[k];Object.assign(a,original);};
  Care.drop=function(scene,cfg,a){
    if(a?.carry?.phase!=='held')return false;
    const q=a.carry,valid=Care.canPlaceAnimal(scene,cfg,[a.x,a.y]);
    if(!valid){a.x=q.original.x;a.y=q.original.y;}
    q.phase='landing';q.time=0;q.startHeight=q.height;q.valid=valid;a.activity=valid?'Se repose au sol':'Retour au point de départ';return valid;
  };
  Care.stepLift=function(scene,cfg,a,dt){
    const q=a.carry;if(!q)return false;q.time+=dt;
    if(q.phase==='held'){q.height=Math.min(1,q.time/.18)*cfg.size*.3;return true;}
    q.height=q.startHeight*Math.max(0,1-q.time/.2);q.scaleY=q.original.y+(a.y-q.original.y)*Math.min(1,q.time/.2);
    const duration=Care.has(cfg,'putDown',0)?cfg.frames.putDown/cfg.rates.putDown:.25;
    if(q.time>=.2+duration){
      const x=a.x,y=a.y,row=Care.has(cfg,'putDown',0)?0:q.row;Care.cancelLift(a);a.x=x;a.y=y;a.row=row;a.speed=0;a.phase=0;a.elapsed=0;a.state=a.pose='idle';a.stage='rest';a.wait=1.5;a.route=[];a.goal=null;a.pendingReplan=false;a.turnTimer=0;a.activity='Observe son nouvel emplacement';
      for(const key of ['bridge','externalFrom','gesture','restMotion','restOrientation','travelMode','lookPending','localNext','restoreActivity','afterAction','resume','wakeStretch','routineMissing'])delete a[key];
      delete a.routineBrain;
      if(cfg.freedom?.enabled!==false){const id=a.id+'-placed';a.node=id;a.freeNodes=[{id,x,y,tag:'walk',pose:'idle',pause:1.5}];}
      else{const n=scene.dog.nodes.filter(n=>C.walkable(scene,[x,y],[n.x,n.y])).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(n){a.node=n.id;a.route=[n.id];a.stage='travel';}}
    }
    return true;
  };
  Care.sample=function(a,cfg){const q=a.carry;if(!q)return oldSample(a,cfg);
    if(q.phase==='landing'&&q.time>=.2){if(Care.has(cfg,'putDown',0))return {kind:'putDown',row:0,frame:Math.min(cfg.frames.putDown-1,Math.floor((q.time-.2)*cfg.rates.putDown))};return Care.neutral(cfg,q.row);}
    if(Care.has(cfg,'carry',q.row))return {kind:'carry',row:q.row,frame:Math.min(cfg.frames.carry-1,Math.floor(q.time*cfg.rates.carry))};
    return q.fallback;
  };
  L.Life.prototype.stepActor=function(scene,cfg,a,dt,hour,weather){if(Care.stepLift(scene,cfg,a,dt))return;oldStep.call(this,scene,cfg,a,dt,hour,weather);};
})(typeof window!=='undefined'?window:globalThis);

(function(root){
class CannelleCaressesDebout {
  constructor() {
    this.frame=0; this.target=0; this.mode='head'; this.side=0;
    this.engaged=false; this.lastMotion=-Infinity; this.motion=0;
    this.previous=null; this.filteredX=127; this.lastTick=0; this.lastStep=-Infinity;
    this.candidate=null; this.candidateSince=0; this.held=null; this.grip=null;
    this.edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[3,6],[6,7],[3,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,0],[13,15],[15,16],[13,17],[17,18]];
    this.landmarks=[
      [127,109,158],[127,117,163],[127,119,166],[127,121,168],
      [125,120,168],[122,120,168],[131,120,168],[134,120,168],
      [127,116,164],[127,110,160],[127,98,149],[127,93,143],[127,88,139],
      [127,85,136],[127,98,147],[119,86,136],[112,86,136],[135,86,136],[144,86,136]
    ];
    this.zones={head:{x:127,y:109,rx:25,ry:18},neck:{x:127,y:158,rx:29,ry:17}};
  }
  inside(p,z,margin=0) {return ((p.x-z.x)/(z.rx+margin))**2+((p.y-z.y)/(z.ry+margin))**2<=1;}
  clear() {this.previous=null;this.engaged=false;this.motion=0;this.lastMotion=-Infinity;this.held=null;this.side=0;this.filteredX=127;this.candidate=null;this.grip=null;}
  hold(mode,side) {this.held={mode,side};}
  move(p,t) {
    const old=this.previous;this.previous={...p,t};
    if(!old)return;
    const dt=t-old.t,d=Math.hypot(p.x-old.x,p.y-old.y);
    let candidate=null;
    const h=this.inside(p,this.zones.head),n=this.inside(p,this.zones.neck);
    if(h)candidate='head';else if(n)candidate='neck';
    const retained=this.engaged && (this.inside(p,this.zones[this.mode],15) || (this.grip && this.inside(p,this.grip,15)) ||
      (p.x>=88 && p.x<=167 && p.y>=this.zones.head.y-15 && p.y<=this.zones.neck.y+15));
    if(!candidate && !retained){this.engaged=false;this.motion=0;this.lastMotion=-Infinity;this.candidate=null;return;}
    if(dt<=0 || dt>200 || d>24 || d/dt>0.7 || d<0.2)return;
    this.motion=Math.min(16,this.motion+d);
    if(this.motion<2.5)return;
    if(!this.engaged && candidate){this.mode=candidate;this.candidate=null;this.grip={...this.zones[candidate]};}
    else if(candidate && candidate!==this.mode){
      if(this.candidate!==candidate){this.candidate=candidate;this.candidateSince=t;}
      else if(t-this.candidateSince>=80){this.mode=candidate;this.candidate=null;this.grip={...this.zones[candidate]};}
    } else this.candidate=null;
    this.engaged=true;this.lastMotion=t;
    this.filteredX+=(p.x-this.filteredX)*(1-Math.exp(-dt/90));
    const v=Math.max(-2,Math.min(2,(this.filteredX-127)/11));
    while(this.side<2 && v>this.side+0.65)this.side++;
    while(this.side>-2 && v<this.side-0.65)this.side--;
  }
  next(target,active) {
    if(this.frame===target)return target;
    const queue=[[this.frame]],seen=new Set([this.frame]);
    for(let k=0;k<queue.length;k++){
      const path=queue[k],last=path[path.length-1];
      for(const [a,b] of this.edges){
        const n=a===last?b:b===last?a:null;
        if(n===null || seen.has(n) || (active && this.frame!==0 && n===0))continue;
        const next=[...path,n];if(n===target)return next[1];seen.add(n);queue.push(next);
      }
    }
    return this.frame;
  }
  tick(t,reduced=false) {
    const dt=Math.max(0,Math.min(80,t-this.lastTick));this.lastTick=t;
    this.motion=Math.max(0,this.motion-dt*0.008);
    this.active=!!this.held || this.engaged && t-this.lastMotion<320;
    if(!this.active && t-this.lastMotion>900)this.engaged=false;
    const mode=this.held?this.held.mode:this.mode,side=this.held?this.held.side:this.side;
    this.inputMode=mode;this.inputSide=side;
    const targets=mode==='head'?[5,4,3,6,7]:[18,17,13,15,16];
    this.target=this.active?targets[side+2]:0;
    if(reduced)this.frame=this.target;
    else if(t-this.lastStep>=140 && this.frame!==this.target){this.frame=this.next(this.target,this.active);this.lastStep=t;}
    const [hx,hy,ny]=this.landmarks[this.frame];
    const a=1-Math.exp(-dt/65);
    this.zones.head.x+=(hx-this.zones.head.x)*a;this.zones.head.y+=(hy-this.zones.head.y)*a;
    this.zones.neck.y+=(ny-this.zones.neck.y)*a;
    return this.frame;
  }
}


root.CannelleCaressesDebout=CannelleCaressesDebout;
})(typeof window!=='undefined'?window:globalThis);

(function(root){
class CannelleCaressesAssises {
  constructor() {
    this.frame=0; this.target=0; this.mode='head'; this.side=0;
    this.engaged=false; this.lastMotion=-Infinity; this.motion=0;
    this.previous=null; this.filteredX=127; this.lastTick=0; this.lastStep=-Infinity;
    this.candidate=null; this.candidateSince=0; this.held=null; this.grip=null;
    this.edges=[[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [4, 7], [7, 8], [4, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 0], [14, 16], [16, 17], [14, 18], [18, 19]];
    this.landmarks=[[127, 104, 157], [127, 108, 160], [127, 111, 163], [127, 113, 166], [127, 115, 168], [125, 115, 168], [122, 115, 168], [130, 115, 168], [133, 115, 168], [127, 114, 166], [127, 111, 163], [127, 105, 158], [127, 100, 153], [127, 95, 149], [127, 94, 147], [127, 99, 153], [123, 94, 147], [118, 94, 147], [132, 94, 147], [137, 94, 147]];
    this.zones={head:{x:127,y:104,rx:25,ry:18},neck:{x:127,y:157,rx:29,ry:17}};
  }
  inside(p,z,margin=0) {return ((p.x-z.x)/(z.rx+margin))**2+((p.y-z.y)/(z.ry+margin))**2<=1;}
  clear() {this.previous=null;this.engaged=false;this.motion=0;this.lastMotion=-Infinity;this.held=null;this.side=0;this.filteredX=127;this.candidate=null;this.grip=null;}
  hold(mode,side) {this.held={mode,side};}
  move(p,t) {
    const old=this.previous;this.previous={...p,t};
    if(!old)return;
    const dt=t-old.t,d=Math.hypot(p.x-old.x,p.y-old.y);
    let candidate=null;
    const h=this.inside(p,this.zones.head),n=this.inside(p,this.zones.neck);
    if(h)candidate='head';else if(n)candidate='neck';
    const retained=this.engaged && (this.inside(p,this.zones[this.mode],15) || (this.grip && this.inside(p,this.grip,15)) ||
      (p.x>=88 && p.x<=167 && p.y>=this.zones.head.y-15 && p.y<=this.zones.neck.y+15));
    if(!candidate && !retained){this.engaged=false;this.motion=0;this.lastMotion=-Infinity;this.candidate=null;return;}
    if(dt<=0 || dt>200 || d>24 || d/dt>0.7 || d<0.2)return;
    this.motion=Math.min(16,this.motion+d);
    if(this.motion<2.5)return;
    if(!this.engaged && candidate){this.mode=candidate;this.candidate=null;this.grip={...this.zones[candidate]};}
    else if(candidate && candidate!==this.mode){
      if(this.candidate!==candidate){this.candidate=candidate;this.candidateSince=t;}
      else if(t-this.candidateSince>=80){this.mode=candidate;this.candidate=null;this.grip={...this.zones[candidate]};}
    } else this.candidate=null;
    this.engaged=true;this.lastMotion=t;
    this.filteredX+=(p.x-this.filteredX)*(1-Math.exp(-dt/90));
    const v=Math.max(-2,Math.min(2,(this.filteredX-127)/11));
    while(this.side<2 && v>this.side+0.65)this.side++;
    while(this.side>-2 && v<this.side-0.65)this.side--;
  }
  next(target,active) {
    if(this.frame===target)return target;
    const queue=[[this.frame]],seen=new Set([this.frame]);
    for(let k=0;k<queue.length;k++){
      const path=queue[k],last=path[path.length-1];
      for(const [a,b] of this.edges){
        const n=a===last?b:b===last?a:null;
        if(n===null || seen.has(n) || (active && this.frame!==0 && n===0))continue;
        const next=[...path,n];if(n===target)return next[1];seen.add(n);queue.push(next);
      }
    }
    return this.frame;
  }
  tick(t,reduced=false) {
    const dt=Math.max(0,Math.min(80,t-this.lastTick));this.lastTick=t;
    this.motion=Math.max(0,this.motion-dt*0.008);
    this.active=!!this.held || this.engaged && t-this.lastMotion<320;
    if(!this.active && t-this.lastMotion>900)this.engaged=false;
    const mode=this.held?this.held.mode:this.mode,side=this.held?this.held.side:this.side;
    this.inputMode=mode;this.inputSide=side;
    const targets=mode==='head'?[6,5,4,7,8]:[19,18,14,16,17];
    this.target=this.active?targets[side+2]:0;
    if(reduced)this.frame=this.target;
    else if(t-this.lastStep>=140 && this.frame!==this.target){this.frame=this.next(this.target,this.active);this.lastStep=t;}
    const [hx,hy,ny]=this.landmarks[this.frame];
    const a=1-Math.exp(-dt/65);
    this.zones.head.x+=(hx-this.zones.head.x)*a;this.zones.head.y+=(hy-this.zones.head.y)*a;
    this.zones.neck.y+=(ny-this.zones.neck.y)*a;
    return this.frame;
  }
}


root.CannelleCaressesAssises=CannelleCaressesAssises;
})(typeof window!=='undefined'?window:globalThis);

/* Animations validées V78. Un seul sprite entier à chaque instant. */
(function(root){
'use strict';
const C=root.CannelleLandCore,L=root.CannelleLife,Care=root.CannelleCare;
const moving=k=>['walk','run','sniffWalk','walkTurn','runTurn','weakWalk','severeWeakWalk','weakWalkTurn','severeWeakWalkTurn','sniffWalkTurn'].includes(k);
const active=cfg=>[78,79].includes(cfg?.validated?.version);
const fr=(kind,frame=0,row=0,duration)=>({kind,frame,row,...(duration?{duration}:{})});
const clip=(cfg,k,row=0)=>{const c=cfg.validated.clips[k];return c?{...c,...c.byRow?.[row]}:null;};
function sequence(cfg,k,part='loop',row=0){const c=clip(cfg,k,row);return c?(c[part]||[]).map((i,j)=>fr(k,i,row,c[part+'Durations']?.[j]||1/c.fps)):[];}
function unique(xs){return xs.filter((x,i)=>!i||x.kind!==xs[i-1].kind||x.row!==xs[i-1].row||x.frame!==xs[i-1].frame);}
function sampleLoop(cfg,k,time,row=0){const c=clip(cfg,k,row);if(!c)return null;const ids=c.loop;return fr(k,ids[Math.floor(Math.max(0,time)*c.fps)%ids.length],row);}
function posture(cfg,p,row=0){
 if(p==='idle'||p==='stand')return [fr('idle',0,row)];
 if(p==='sit')return [fr('idle',0,row),...sequence(cfg,'sitDown','loop',row),fr('sit',0,row)];
 if(p==='lie')return [fr('idle',0,row),...sequence(cfg,'lieDown','loop',row),fr('lie',0,row)];
 return [fr('idle',0,row)];
}
function turns(cfg,from,to){
 const result=[];let row=from;
 for(let guard=0;guard<8&&row!==to;guard++){
  const sign=((to-row+8)%8)<=4?1:-1,next=(row+sign+8)%8;
  // Six approved frames per quarter turn: diagonal reached between frames 2/3.
  const quarter=sign===1?Math.floor(row/2)*2:Math.floor(next/2)*2;
  const firstHalf=sign===1?row%2===0:next%2===0;
  let ids=firstHalf?[0,1,2]:[3,4,5];if(sign<0)ids.reverse();
  result.push(...ids.map(i=>fr('turnRest',i,quarter,.16)));row=next;
 }
 result.push(fr('idle',0,to));return result;
}
function enterTo(cfg,k,row,frame){
 const xs=sequence(cfg,k,['sitDown','lieDown','sitLie','sleepDown'].includes(k)?'loop':'enter',row),i=xs.findIndex(f=>f.frame===frame);
 return i<0?xs:xs.slice(0,i+1);
}
function exitFrom(cfg,from){
 if(['sitDown','lieDown','sitLie','sleepDown'].includes(from.kind)){
  const xs=sequence(cfg,from.kind,'loop',from.row||0),i=xs.findIndex(f=>f.frame===from.frame);
  return i<0?[]:xs.slice(0,i).reverse();
 }
 const row=from.row||0,xs=sequence(cfg,from.kind,'exit',row),i=xs.findIndex(f=>f.frame===from.frame);
 if(i>=0)return xs.slice(i+1);
 const entering=sequence(cfg,from.kind,'enter',row),j=entering.findIndex(f=>f.frame===from.frame);
 return j>=0?entering.slice(0,j).reverse():xs;
}
function route(cfg,k,row=0,targetFrame){
 if(['idle','sit','lie'].includes(k))return posture(cfg,k,row);
 if(k==='sleep')return [...posture(cfg,'lie',row),...sequence(cfg,'sleepDown','loop',row),fr('sleep',0,row)];
 const c=clip(cfg,k,row);if(!c)return [fr('idle',0,row)];
 const target=targetFrame??c.loop[0];
 return unique([...posture(cfg,c.basis,row),...enterTo(cfg,k,row,target),fr(k,target,row)]);
}
function connect(cfg,from,to){
 // A transition's endpoint IS its neutral posture. Do not treat a seated
 // endpoint as standing simply because the sheet starts from standing.
 const canonical=f=>{
  const endpoints={sitDown:['idle','sit'],lieDown:['idle','lie'],sitLie:['sit','lie'],sleepDown:['lie','sleep']},pair=endpoints[f.kind];
  if(pair&&f.frame===0)return {...f,kind:pair[0],frame:0};
  if(pair&&f.frame===cfg.frames[f.kind]-1)return {...f,kind:pair[1],frame:0};
  if(f.kind==='lieDown'&&f.frame===cfg.frames.sitDown-1)return {...f,kind:'sit',frame:0};
  return f;
 };
 from=canonical(from);to=canonical(to);
 if(from.kind===to.kind&&from.row===to.row)return [];
 const row=from.row||0,r=to.row||0,fc=clip(cfg,from.kind,row),tc=clip(cfg,to.kind,r);
 if(moving(from.kind)&&moving(to.kind)){
  if(from.kind===to.kind)return [to]; // real-time heading handles moving turns
  const counts=[6,4,4,6,4,6,4,4],map=([k,i,ms])=>fr(k==='depart'?'runStart':k,k==='walk'?Math.floor(i*12/counts[r]):i,r,ms/1000);
  const source=cfg.validated.gaitSequences.walkRun[r];
  if(from.kind==='walk'&&to.kind==='run')return [from,...source.filter(s=>['Accélération','Impulsion'].includes(s[3])).map(map),fr('run',0,r,.06)];
  if(from.kind==='run'&&to.kind==='walk')return [from,...source.filter(s=>['Décélération','Retour à la marche'].includes(s[3])).map(map)];
  if(from.kind==='sniffWalk')return [from,...sequence(cfg,'sniffWalkUp','loop',r),to];
  if(to.kind==='sniffWalk')return [from,...sequence(cfg,'sniffWalkDown','loop',r),fr('sniffWalk',Math.floor(2*12/counts[r]),r,.96/12)];
 }
 if(['sit','lie'].includes(from.kind)&&['sit','lie'].includes(to.kind)&&row===r){let s=sequence(cfg,'sitLie','loop',r);if(to.kind==='sit')s.reverse();return unique([from,...s,to]);}
 let out=[from];
 if(moving(from.kind))out.push(...sequence(cfg,from.kind==='run'?'runStop':'walkStop','loop',row));
 else if(from.kind==='sleep')out.push(...sequence(cfg,'sleepDown','loop',row).reverse(),fr('lie',0,row));
 else if(fc)out.push(...exitFrom(cfg,from));
 const basis=from.kind==='sleep'?'lie':['sit','lie'].includes(from.kind)?from.kind:fc?.basis||'idle';
 const destBasis=['sit','lie'].includes(to.kind)?to.kind:to.kind==='sleep'?'lie':tc?.basis||'idle';
 if(basis===destBasis&&row===r&&!moving(to.kind)){
  if(to.kind==='sleep')out.push(...sequence(cfg,'sleepDown','loop',r));
  else out.push(...enterTo(cfg,to.kind,r,to.frame));
  return unique([...out,to]);
 }
 out.push(...posture(cfg,basis,row).reverse());
 if(row!==r)out.push(...turns(cfg,row,r));
 if(moving(to.kind))out.push(...sequence(cfg,to.kind==='run'?'runStart':'walkStart','loop',r));
 else out.push(...route(cfg,to.kind,r,to.frame));
 return unique([...out,to]);
}
function preview(cfg,from,to,row,mode){
 const part=(kind,phase)=>{
  const r=C.frontOnly(kind)?0:row;
  if(!Care.has(cfg,kind,r))return [{kind,row:r,frame:0,duration:1,phase,missing:true}];
  const c=clip(cfg,kind,r);if(!c)return [{kind,row:r,frame:0,duration:1,phase}];
  if(c.timeline)return c.timeline.map(f=>({...fr(kind,f.frame,r,f.duration),phase}));
  let xs=[...sequence(cfg,kind,'enter',r),...sequence(cfg,kind,'loop',r),...sequence(cfg,kind,'exit',r)];
  if(moving(kind))xs=[...xs,...xs];
  return xs.map(x=>({...x,duration:x.duration||1/c.fps,phase}));
 };
 const a=part(from,'Départ');if(mode==='single')return a;const b=part(to,'Arrivée');
 const link=(x,y,label)=>x.missing||y.missing?[]:connect(cfg,x,y).slice(1,-1).map(f=>({...f,duration:f.duration||.14,phase:label}));
 return [...a,...link(a.at(-1),b[0],'Raccord aller'),...b,...link(b.at(-1),a[0],'Raccord retour')];
}
const extra={walkTurn:['Marche · virages',12,1000/60],runTurn:['Course · virages',8,1000/60],walkStart:['Départ en marche',3,1000/150],walkStop:['Arrêt de marche',3,1000/150],runStop:['Arrêt de course',3,1000/150],sniffWalkUp:['Reniflement → marche',1,1000/140],turnRest:['Rotation sur place · quarts',6,6.25],petStandGraph:['Caresses debout · toutes les réactions',19,1000/140],petSitGraph:['Caresses assises · toutes les réactions',20,1000/140]};
Object.assign(L.STATES,extra);Object.assign(Care.MOVEMENTS,extra);
L.STATES.yawn[0]='Bâiller assis';L.STATES.pantSit[0]='Halètement assis · cinq directions';L.STATES.scratchSit[0]='Se gratter assis · huit directions';
const oldFront=C.frontOnly,oldRows=C.directionRows;
const oldCount=C.sourceCount;C.sourceCount=k=>extra[k]?.[1]||oldCount(k);
C.frontOnly=k=>['play','playTail','pantSit'].includes(k)?false:['petStandGraph','petSitGraph','shake'].includes(k)?true:oldFront(k);
C.directionRows=k=>k==='turnRest'?[0,2,4,6]:k==='scratchSit'?[0,1,2,3,4,5,6,7]:oldRows(k);

const approvedCounts={"walk": [12, 16.666666666666668], "walkTurn": [12, 16.666666666666668], "run": [8, 16.666666666666668], "runTurn": [8, 16.666666666666668], "sniffWalk": [12, 12.5], "idle": [1, 1], "walkStart": [3, 6.666666666666667], "walkStop": [3, 6.666666666666667], "runStart": [3, 8.333333333333334], "runStop": [3, 6.666666666666667], "sit": [1, 1], "sitDown": [4, 6.25], "sitLie": [4, 6.25], "lie": [1, 1], "lieDown": [7, 6.25], "sleepDown": [4, 4.166666666666667], "sleep": [1, 1], "yawn": [4, 4.166666666666667], "sniff": [4, 2.2222222222222223], "play": [4, 2.2222222222222223], "drink": [6, 6.25], "eat": [6, 4.166666666666667], "playTail": [4, 5.555555555555555], "shake": [4, 10], "lick": [4, 8.333333333333334], "pantSit": [4, 4.545454545454546], "scratchSit": [4, 5.555555555555555], "sniffWalkDown": [2, 7.142857142857143], "sniffWalkUp": [1, 7.142857142857143], "turnRest": [6, 6.25], "petStandGraph": [19, 7.142857142857143], "petStandCenter": [4, 7.142857142857143], "petStandCheek": [6, 7.142857142857143], "petStandCheekRight": [6, 7.142857142857143], "petStandChin": [3, 7.142857142857143], "petStandNeckLeft": [5, 7.142857142857143], "petStandNeck": [5, 7.142857142857143], "petSitGraph": [20, 7.142857142857143], "petSitCenter": [5, 7.142857142857143], "petSitCheek": [7, 7.142857142857143], "petSitCheekRight": [7, 7.142857142857143], "petSitChin": [3, 7.142857142857143], "petSitNeckLeft": [5, 7.142857142857143], "petSitNeck": [5, 7.142857142857143]};
for(const [k,[n,fps]] of Object.entries(approvedCounts)){if(L.STATES[k]){L.STATES[k][1]=n;L.STATES[k][2]=fps;}}
C.sourceCount=k=>approvedCounts[k]?.[0]||extra[k]?.[1]||oldCount(k);
const oldPlay=C.playSample;C.playSample=(cfg,t,row=0)=>active(cfg)?sampleLoop(cfg,t<Math.min(3,C.playDuration(cfg))?'play':'playTail',t,row):oldPlay(cfg,t);
const oldSample=Care.sample;
Care.sample=function(a,cfg){
 if(!active(cfg))return oldSample(a,cfg);
 if(a.attention?.session||a.carry)return oldSample(a,cfg);
 if(a.validatedBlend){const f=a.validatedBlend.frames[a.validatedBlend.index];/* pendant le passage marche/course, il continue de tourner : la planche suit son cap actuel */if(f&&a.validatedHeading!=null&&['walk','run','runStart','walkStart'].includes(f.kind)){const hr=((Math.round(a.validatedHeading/(Math.PI/4))%8)+8)%8;if(hr!==f.row&&Math.min((hr-a.row+8)%8,(a.row-hr+8)%8)<=2&&Care.has(cfg,f.kind,hr))return {...f,row:hr};}return f;}
 if(a.bridge)return oldSample(a,cfg);
 if(a.routineBrain?.active)return Care.routineSample(a,cfg);
 if(moving(a.state)&&a.stage==='travel'){
  const angle=a.validatedHeading??a.row*Math.PI/4,dir=((Math.round(angle/(Math.PI*2)*16)%16)+16)%16;
  const k=a.state==='sniffWalk'?'sniffWalk':a.state==='run'?(dir%2?'runTurn':'run'):(dir%2?'walkTurn':'walk');
  // (reniflement en virage retiré : il renifle en marchant avec la planche la plus proche de son cap)
  const hr=a.state==='sniffWalk'?Math.round(dir/2)%8:Math.floor(dir/2),r=a.state==='sniffWalk'&&!Care.has(cfg,'sniffWalk',hr)?a.row:hr;const n=cfg.frames[k];
  return fr(k,Math.floor(((((a.stridePhase||0)%1)+1)%1)*n+1e-8)%n,r);
 }
 const special=oldSample(a,cfg);if(special)return special;
 if(clip(cfg,a.state)&&!['up','down'].includes(a.stage))return sampleLoop(cfg,a.state,a.elapsed,a.row);
 return null;
};
const oldStep=L.Life.prototype.stepActor;
L.Life.prototype.stepActor=function(scene,cfg,a,dt,hour,weather){
 if(!active(cfg))return oldStep.call(this,scene,cfg,a,dt,hour,weather);
 const before=Care.sample(a,cfg)||fr(a.state,0,a.row);const state=a.state,prev=a.validatedHeading??a.row*Math.PI/4;
 oldStep.call(this,scene,cfg,a,dt,hour,weather);
 delete a.fatigueKind;delete a.fatigueDisplayKind;delete a.fatigueSwitchCooldown;
 if(a.stage==='travel'&&moving(a.state)){
  const target=a.row*Math.PI/4,delta=Math.atan2(Math.sin(target-prev),Math.cos(target-prev));
  // Au premier pas (après un départ ou un demi-tour sur place), il part déjà tourné du bon côté : pas d'image de travers.
  a.validatedHeading=!moving(before.kind)&&!a.validatedBlend&&!['runStart','walkStart','runStop','walkStop','sniffWalkUp','sniffWalkDown'].includes(before.kind)?target:prev+Math.max(-Math.PI*dt,Math.min(Math.PI*dt,delta));
 }else a.validatedHeading=a.row*Math.PI/4;
 if(a.validatedBlend){const b=a.validatedBlend;b.time+=dt;while(b.index<b.frames.length&&b.time>=(b.frames[b.index].duration||.14)){b.time-=b.frames[b.index].duration||.14;b.index++;}if(b.index>=b.frames.length){const last=b.frames.at(-1);if(moving(last.kind)&&last.kind===a.state){a.stridePhase=Math.floor(a.stridePhase||0)+(last.frame+1)/cfg.frames[last.kind];a.phase=a.stridePhase*cfg.frames.walk;}delete a.validatedBlend;}}
 if(a.stage==='travel'&&moving(a.state)&&moving(state)&&state!==a.state&&!a.attention){const hr=((Math.round((a.validatedHeading??a.row*Math.PI/4)/(Math.PI/4))%8)+8)%8,end=fr(a.state,0,hr),all=connect(cfg,{...before,kind:state},end),xs=all.length>1?all.slice(1):all;/* sans l'image de départ (déjà à l'écran) : elle restait figée 0,14 s puis la direction sautait */a.validatedBlend={frames:xs,index:0,time:0};}
 if(a.attention||a.carry){delete a.validatedBlend;delete a.fatigueDisplayKind;}
};
function graphKind(p){return p==='sit'?'petSitGraph':'petStandGraph';}
function support(a,cfg){return active(cfg)&&a.attention?.session&&['stand','sit'].includes(a.attention.posture);}
function graph(a,cfg){const q=a.attention;if(!q.validatedPet||q.validatedPet.pose!==q.posture){q.validatedPet={pose:q.posture,time:0,controller:new (q.posture==='sit'?root.CannelleCaressesAssises:root.CannelleCaressesDebout)()};}return q.validatedPet;}
function zoneName(mode,side){return mode==='head'?(side<0?'cheekLeft':side>0?'cheekRight':'center'):(side<0?'neckLeft':side>0?'neckRight':'chin');}
function petStep(a,cfg,dt){
 const q=a.attention;if(!support(a,cfg)||q.motion?.type==='posture')return false;
 const p=graph(a,cfg),c=p.controller;p.time+=dt*1000;
 if(q.closing||q.pendingPosture)c.clear();
 if(p.holdUntil&&p.time>p.holdUntil){c.clear();p.holdUntil=0;}
 const f=c.tick(p.time,!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches);q.visual=fr(graphKind(q.posture),f,0);q.held=c.active;q.remaining-=c.active?0:dt;a.elapsed+=dt;
 a.activity=c.active?'Caresse · '+Care.ZONES[zoneName(c.inputMode,c.inputSide)]:'Profite de ta compagnie';
 if(!f&&!c.active&&(q.pendingPosture||q.closing||q.remaining<=0)){delete q.validatedPet;q.visual=q.path.at(-1);return false;}
 return true;
}
const oldDown=Care.touchDown,oldMove=Care.touchMove,oldUp=Care.touchUp,oldPet=Care.petStart,oldEnd=Care.petEnd,oldSet=Care.setPosture;
Care.touchDown=function(a,cfg,x,y){const result=oldDown(a,cfg,x,y);if(support(a,cfg)){const p=graph(a,cfg);p.controller.previous={x:x*256,y:y*256,t:p.time};}return result;};
Care.touchMove=function(a,cfg,x,y,seconds,store){
 if(!support(a,cfg))return oldMove(a,cfg,x,y,seconds,store);
 const q=a.attention;if(!q.contact||q.closing||q.pendingPosture||q.motion?.type==='posture')return false;
 const p=graph(a,cfg);p.controller.move({x:x*256,y:y*256},p.time);q.remaining=120;
 if(p.controller.engaged&&Date.now()-(a.lastPet||0)>15000){a.lastPet=Date.now();a.joy=Math.min(100,a.joy+12);a.bond=Math.min(100,a.bond+1);store?.put(a);}
 return p.controller.engaged;
};
Care.touchUp=function(a){a.attention?.validatedPet?.controller.clear();return oldUp(a);};
Care.petStart=function(a,cfg,z,store){if(!support(a,cfg))return oldPet(a,cfg,z,store);const p=graph(a,cfg),mode=['chin','neckLeft','neckRight'].includes(z)?'neck':'head',side=['cheekLeft','neckLeft'].includes(z)?-2:['cheekRight','neckRight'].includes(z)?2:0;p.controller.hold(mode,side);p.holdUntil=p.time+1200;return true;};
Care.petEnd=function(a){a.attention?.validatedPet?.controller.clear();return oldEnd(a);};
Care.setPosture=function(a,cfg,p){if(support(a,cfg)&&a.attention.validatedPet?.controller.frame){a.attention.pendingPosture=p;a.attention.validatedPet.controller.clear();return true;}delete a.attention?.validatedPet;return oldSet(a,cfg,p);};
const oldZones=Care.touchZones;
Care.touchZones=function(cfg,p,visual){
 if(!active(cfg)||!['stand','sit'].includes(p))return oldZones(cfg,p,visual);
 const controller=new (p==='sit'?root.CannelleCaressesAssises:root.CannelleCaressesDebout)(),f=visual?.kind===graphKind(p)?visual.frame:0,[hx,hy,ny]=controller.landmarks[f];
 const rect=(x,y,w,h)=>[[x/256,y/256],[(x+w)/256,y/256],[(x+w)/256,(y+h)/256],[x/256,(y+h)/256]];
 return {cheekLeft:rect(hx-30,hy-18,20,36),center:rect(hx-10,hy-18,20,36),cheekRight:rect(hx+10,hy-18,20,36),neckLeft:rect(98,ny-17,20,34),chin:rect(118,ny-17,20,34),neckRight:rect(138,ny-17,20,34)};
};
const oldHit=Care.hitZone;Care.hitZone=(p,x,y,cfg,visual)=>active(cfg)&&['stand','sit'].includes(p)?Object.entries(Care.touchZones(cfg,p,visual)).find(([,poly])=>C.inside([x,y],poly))?.[0]||null:oldHit(p,x,y,cfg,visual);
root.CannelleValidated={active,sequence,loop:sampleLoop,route,connect,preview,turns,petStep};
})(typeof window!=='undefined'?window:globalThis);

/* Révision 79 : poses approuvées et marches liées aux besoins. */
(function(root){
'use strict';
const C=root.CannelleLandCore,L=root.CannelleLife,Care=root.CannelleCare;
const added={clickLook:['Regard au clic · debout',6,10],clickLookSit:['Regard au clic · assis',6,10],clickLookLie:['Regard au clic · allongé',6,10],headTilt:['Regard puis tête penchée · debout',11,10],weakWalk:['Marche affaiblie · jauge à moitié',12,1000/60],severeWeakWalk:['Marche très affaiblie · cadence divisée par deux',12,1000/120],carry:['Porté en l’air · face',1,1],pee:['Pipi · patte arrière levée, sans jet',8,1000/130]};
Object.assign(L.STATES,added);Object.assign(Care.MOVEMENTS,added);
const front=C.frontOnly,rows=C.directionRows,count=C.sourceCount;
C.frontOnly=k=>Object.hasOwn(added,k)?false:front(k);
C.directionRows=k=>k==='carry'?[0,2,4,6]:Object.hasOwn(added,k)?[0,1,2,3,4,5,6,7]:rows(k);
C.sourceCount=k=>added[k]?.[1]||count(k);
const enabled=cfg=>cfg?.validated?.version===79;
const clip=(cfg,k,row)=>{const c=cfg.validated?.clips?.[k];return c?{...c,...c.byRow?.[row]}:null;};
const timeline=(cfg,k,row)=>{const c=clip(cfg,k,row);return (c?.timeline||[]).map(f=>({kind:k,row,frame:f.frame,duration:f.duration}));};
const duration=xs=>xs.reduce((sum,x)=>sum+x.duration,0);
function at(xs,t){for(const x of xs){if(t<x.duration)return x;t-=x.duration;}return xs.at(-1);}
// Needs remain active, but walking always keeps its usual pose and cadence.
Care.travelFatigue=function(){ return null; };

Care.lookSequence=function(a,cfg,before){
 if(!enabled(cfg))return null;
 const basis=['sit','lie'].includes(before.kind)?before.kind:clip(cfg,before.kind,before.row)?.basis||'idle';
 const kind=cfg.validated.clickReaction[basis==='idle'?'stand':basis]||'clickLook';
 const row=before.row??a.row;if(!Care.has(cfg,kind,row))return null;
 const neutral={kind:basis,frame:0,row},xs=timeline(cfg,kind,row);
 // Whole sprites only, with the approved reverse sequence back to the neutral.
 return [...Care.connect(cfg,before,neutral),...xs,...Care.connect(cfg,neutral,before)];
};
const oldSample=Care.sample,oldDuration=C.animationDuration;
Care.sample=function(a,cfg){
 if(enabled(cfg)&&a.state==='stretch'&&a.stage==='action'&&!a.carry&&!a.bridge&&!a.attention&&!a.routineBrain?.active){return at(timeline(cfg,'stretch',a.row),a.elapsed);}
 return oldSample(a,cfg);
};
C.animationDuration=(cfg,k)=>enabled(cfg)&&k==='stretch'?duration(timeline(cfg,k,0)):oldDuration(cfg,k);
const oldValidate=C.validate;
C.validate=function(raw){const s=oldValidate(raw);for(const cfg of [s.dog,...s.animals])if(enabled(cfg)){
 const f=cfg.validated.fatigue;if(!f||typeof f.enabled!=='boolean'||![f.mildGauge,f.severeGauge,f.minimumSpeedMultiplier,f.normalFrameMs,f.severeFrameMs].every(Number.isFinite)||f.severeGauge<0||f.mildGauge<=f.severeGauge||f.mildGauge>100||f.minimumSpeedMultiplier<=0||f.minimumSpeedMultiplier>1||f.normalFrameMs<=0||f.severeFrameMs<=0)throw Error('Projet invalide : marches affaiblies');
 for(const [k,c] of Object.entries(cfg.validated.clips)){for(const r of cfg.availableRows[k]||[]){const merged={...c,...c.byRow?.[r]};for(const x of merged.timeline||[])if(!Number.isInteger(x.frame)||x.frame<0||x.frame>=cfg.frames[k]||!Number.isFinite(x.duration)||x.duration<=0)throw Error('Projet invalide : séquence '+k);}}
 }return s;};
Care.approvedTimeline=timeline;
})(typeof window!=='undefined'?window:globalThis);

/* Audit revision 3: new sheets remain ordinary, single-sprite animations. */
(function(root){
 'use strict';
 const C=root.CannelleLandCore,Care=root.CannelleCare,L=root.CannelleLife;
 const additions={weakWalkTurn:['Marche affaiblie · virages',12,1000/60],severeWeakWalkTurn:['Marche très affaiblie · virages',12,1000/120],sniffWalkTurn:['Reniflement · virages',12,12.5]};
 Object.assign(L.STATES,additions);Object.assign(Care.MOVEMENTS,additions);
 const front=C.frontOnly,rows=C.directionRows,count=C.sourceCount;
 C.frontOnly=k=>Object.hasOwn(additions,k)?false:front(k);
 C.directionRows=k=>Object.hasOwn(additions,k)?[0,1,2,3,4,5,6,7]:rows(k);
 C.sourceCount=k=>k==='sleepDown'?5:additions[k]?.[1]||count(k);
 L.STATES.sleepDown[1]=5;Care.MOVEMENTS.sleepDown[1]=5;
})(typeof window!=='undefined'?window:globalThis);

/* Garde-fou : Cannelle ne doit jamais rester planté sans raison.
   S'il ne bouge plus alors qu'il est censé marcher, ou s'il reste immobile très longtemps
   sans routine, ni visite, ni sieste, ni caresse en cours, on le remet en route depuis là où il est. */
(function(root){
 'use strict';
 const L=root.CannelleLife;if(!L?.Life||L.Life.prototype.__antiBlocage)return;
 const update=L.Life.prototype.update;
 L.Life.prototype.__antiBlocage=true;
 L.Life.prototype.update=function(scene,dt,hour,weather){
  const out=update.call(this,scene,dt,hour,weather);
  try{
   const a=this.actors?.get('cannelle');if(!a||!(dt>0))return out;
   const w=a.__garde??={x:a.x,y:a.y,still:0,idle:0};
   const moved=Math.hypot(a.x-w.x,a.y-w.y)>.5;w.x=a.x;w.y=a.y;
   const busy=a.visit||a.attention||a.carry||a.specialMeal||a.routineBrain?.active||['lie','sleep','sit','sleepDown','lieDown','sitDown','drink','eat','play'].includes(a.state);
   // Seulement quand il est vraiment censé marcher : assis, retenu par un événement ou une caresse, ce n'est pas un blocage
   // (sinon le garde-fou le relevait, et il se rasseyait aussitôt : la « double assise »).
   const wants=a.stage==='travel'&&!a.attention&&!a.pavilionRest&&((a.route&&a.route.length)||['walk','run','sniffWalk'].includes(a.state));
   w.still=moved||!wants?0:w.still+dt;
   w.idle=moved||busy?0:w.idle+dt;
   // Hors de tout passage (dans l'eau, dans un mur…) sans raison : il ne pourrait plus jamais repartir.
   const base0=scene._freeBase||scene,lost=!a.visit&&!a.carry&&!a.attention&&a.stage!=='travel'&&L.freeClear&&!L.freeClear(base0,[a.x,a.y],[a.x,a.y]);
   w.lost=lost?(w.lost||0)+dt:0;
   if(w.still>12||w.idle>90||w.lost>3){w.lost=0;if(a.routineBrain)a.routineBrain.active=null;
    w.still=w.idle=0;
    delete a.bridge;delete a.validatedBlend;delete a.__ballTo;a.urgentFree=false;a.turnSlow=0;
    // Posé hors d'un passage libre : on le remet sur le point libre le plus proche.
    const base=scene._freeBase||scene;
    if(L.freeClear&&!L.freeClear(base,[a.x,a.y],[a.x,a.y])){let best=null,bd=1e9;for(let r=6;r<=90&&!best;r+=6)for(let i=0;i<16;i++){const t=i/16*Math.PI*2,p=[a.x+Math.cos(t)*r,a.y+Math.sin(t)*r];if(L.freeClear(base,p,p)){const dd=r;if(dd<bd){bd=dd;best=p;}}}if(best){a.x=best[0];a.y=best[1];}}
    const h={id:a.id+'-here',x:a.x,y:a.y,tag:'walk',pose:'idle',pause:0};
    a.freeNodes=[h,...(a.freeNodes||[]).filter(n=>n.id!==h.id)];a.node=h.id;
    a.route=[];a.goal=null;a.stage='rest';a.state=a.pose='idle';a.wait=0;a.speed=0;a.elapsed=0;
   }
  }catch(_){}
  return out;
 };
})(typeof window!=='undefined'?window:globalThis);

