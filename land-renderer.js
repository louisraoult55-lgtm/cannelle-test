(function(){
  'use strict';
  const GAIT_SHEETS=['walk','run','runStart','runStop','runTurn','walkStart','walkStop','walkTurn','turnRest','idle','sit','sitDown','lie','lieDown','sniffWalk','sniffWalkUp','sniffWalkDown','sleep','sleepDown','sitLie','pantSit','scratchSit','yawn','stretch','clickLook','clickLookSit','clickLookLie'];
  const C=window.CannelleLandCore;
  function mapItemSources(scene,item){
    const sources=C.itemSources(scene,item);
    if(item.type!=='casino'||!/^images\/cabane\/(fermee|ouverte)\.webp$/.test(sources.base))return sources;
    return {...sources,night:sources.base.replace('.webp','-nuit.webp')};
  }
  function smooth(a,b,t){t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t);}
  function hash(x,y){let n=Math.imul(x+91,374761393)^Math.imul(y+47,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
  function noise(x,y,size){x/=size;y/=size;const ix=Math.floor(x),iy=Math.floor(y),u=smooth(0,1,x-ix),v=smooth(0,1,y-iy);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;}
  // Les images du site sont en WebP. Une ancienne référence .png/.jpg sous images/
  // (projet JSON ou scène exportés avant la conversion) est d'abord tentée en .webp ;
  // si ce fichier n'existe pas (import personnel), asset() recharge l'original.
  function optimizedSource(src){
    if(typeof src!=='string'||!src||src.startsWith('data:')||src.startsWith('blob:'))return src;
    try{const url=new URL(src,document.baseURI),base=new URL('images/',document.baseURI);
      if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return src;
      if(!/\.(png|jpe?g)$/i.test(url.pathname))return src;
      url.pathname=url.pathname.replace(/\.(png|jpe?g)$/i,'.webp');return url.href;
    }catch{return src;}
  }
  // Brussels is the reference point for the Belgian map. Light also works offline.
  const belgianClock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Brussels',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
  let sunSlot=-1,sunState;
  function brusselsSun(now=Date.now()){
    const slot=Math.floor(now/60000);
    if(slot===sunSlot)return sunState;
    const date=new Date(now),year=date.getUTCFullYear();
    const day=(Date.UTC(year,date.getUTCMonth(),date.getUTCDate())-Date.UTC(year,0,1))/86400000+1;
    const utc=date.getUTCHours()+date.getUTCMinutes()/60;
    const a=2*Math.PI/365*(day-1+(utc-12)/24);
    const eq=229.18*(.000075+.001868*Math.cos(a)-.032077*Math.sin(a)-.014615*Math.cos(2*a)-.040849*Math.sin(2*a));
    const dec=.006918-.399912*Math.cos(a)+.070257*Math.sin(a)-.006758*Math.cos(2*a)+.000907*Math.sin(2*a)-.002697*Math.cos(3*a)+.00148*Math.sin(3*a);
    const rad=Math.PI/180,lat=50.85*rad,angle=(utc*15+4.35+eq/4-180)*rad;
    const elevation=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(angle))/rad;
    const daylight=Math.min(1,Math.max(0,(elevation+6)/12));
    const [h,m]=belgianClock.format(date).split(':').map(Number);
    sunSlot=slot;
    return sunState={civil:h+m/60,light:Math.sin(angle)<0?6+2*daylight:21-4*daylight};
  }
  const meteoKey='cwBruxellesMeteoV1',quarter=15*60000;
  let lastReport=null,nextRequest=0,requestActive=false;
  function weatherReading(c){
    if(!c||!Number.isInteger(c.weather_code)||!Number.isFinite(c.time))return null;
    const code=c.weather_code;
    const precip=Math.max(0,Number(c.precipitation)||0);
    // Sur le site il ne pleut que s'il pleut VRAIMENT à Bruxelles : une vraie pluie ou une averse (pas une simple
    // bruine sans eau mesurée, ni le brouillard, ni un ciel gris). Orage et neige suivent aussi la vraie météo.
    const pluie=[61,63,65,66,67,80,81,82].includes(code)||(code>=51&&code<=57&&precip>=.3);
    const mode=code>=95?'storm':[71,73,75,77,85,86].includes(code)?'snow':pluie?'rain':'clear';
    const wind=(Number(c.wind_speed_10m)||0)*Math.sin((Number(c.wind_direction_10m)||0)*Math.PI/180)*-1;
    return {mode,intensity:mode==='storm'?.95:Math.min(.95,.40+precip*.3),wind:Math.max(-100,Math.min(100,wind)),cover:Math.min(1,Math.max(0,(Number(c.cloud_cover)||0)/100))};
  }
  try{lastReport=JSON.parse(localStorage.getItem(meteoKey));if(!weatherReading(lastReport))lastReport=null;}catch{}
  function brusselsWeather(now){
    if(!requestActive&&now>=nextRequest&&!document.hidden){
      requestActive=true;nextRequest=now+quarter;
      const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),9000);
      fetch('https://api.open-meteo.com/v1/forecast?latitude=50.85&longitude=4.35&current=weather_code,cloud_cover,precipitation,wind_speed_10m,wind_direction_10m&timezone=Europe%2FBrussels&timeformat=unixtime',{signal:abort.signal})
        .then(r=>{if(!r.ok)throw Error('weather');return r.json();}).then(data=>{
          if(!weatherReading(data.current))throw Error('weather');
          lastReport=data.current;try{localStorage.setItem(meteoKey,JSON.stringify(lastReport));}catch{}
        }).catch(()=>{nextRequest=Date.now()+5*60000;}).finally(()=>{clearTimeout(timer);requestActive=false;});
    }
    return lastReport&&Math.abs(now-lastReport.time*1000)<6*3600000?lastReport:null;
  }
  class LandRenderer {
    constructor(canvas,getScene,options={}){
      this.canvas=canvas;this.ctx=canvas.getContext('2d');this.getScene=getScene;this.options=options;
      this.images=new Map();this.lastImageTrim=0;this.buildingCache=new Map();this.buildingCacheBytes=0;this.renderGate=null;this.camera={x:0,y:0,zoom:1};this.clock=0;this.hour=12;this.last=0;this.disposed=false;
      this.reduced=matchMedia('(prefers-reduced-motion: reduce)');this.dog=null;this.dogRevision=null;
      this.life=window.CannelleLife?new window.CannelleLife.Life():null;this.population=[];this.weather={mode:'clear',event:'none',rain:0,snow:0,fog:0,cloud:0,winter:0,storm:0,wind:0};
      this.belgianMap=canvas.classList.contains("ld-map")&&!document.getElementById("land-standalone");
      const initial=getScene(),date=new Date();this.hour=this.belgianMap?brusselsSun().light:initial.time.mode==='real'?date.getHours()+date.getMinutes()/60:initial.time.hour;
      if(this.belgianMap)this.updateWeather(initial,100);
      else if(window.CannelleLife)Object.assign(this.weather,window.CannelleLife.weatherAt(initial,0));
      this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);this.resize();
      this.loop=this.loop.bind(this);this.raf=requestAnimationFrame(this.loop);
    }
    destroy(){this.carryCleanup?.();this.endFocus(false);this.disposed=true;cancelAnimationFrame(this.raf);this.observer.disconnect();this.images.clear();this.softSpriteCache=[];this.cycleSprites=[];this.buildingCache.clear();this.buildingCacheBytes=0;this.pathLayer=null;this.roadTerrain=null;this.mapSeams=null;}
    resize(){const rect=this.canvas.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return;const home=this.canvas.classList?.contains('ld-map');const dpr=Math.min(devicePixelRatio||1,home?1.25:2,Math.sqrt((home?3000000:6000000)/(rect.width*rect.height)));this.w=rect.width;this.h=rect.height;this.dpr=dpr;this.canvas.width=Math.round(this.w*dpr);this.canvas.height=Math.round(this.h*dpr);if(!this.fitted&&this.w>0){this.fit();this.fitted=true;}}
    fit(){const s=this.getScene();this.camera.zoom=Math.min(this.w/s.width,this.h/s.height)*0.97;this.camera.x=(this.w-s.width*this.camera.zoom)/2;this.camera.y=(this.h-s.height*this.camera.zoom)/2;}
    point(e){const r=this.canvas.getBoundingClientRect();return [(e.clientX-r.left-this.camera.x)/this.camera.zoom,(e.clientY-r.top-this.camera.y)/this.camera.zoom];}
    zoomAt(factor,x=this.w/2,y=this.h/2){const c=this.camera,old=c.zoom;c.zoom=Math.max(0.12,Math.min(8,old*factor));c.x=x-(x-c.x)*c.zoom/old;c.y=y-(y-c.y)*c.zoom/old;}
    asset(src){
      if(!src)return null;
      const now=performance.now();
      if(!this.images.has(src)){
        const im=new Image(),entry={im,ok:false,error:false,bytes:0,lastUsed:now};
        this.images.set(src,entry);im.decoding='async';
        const preferred=optimizedSource(src);let fallback=false;
        im.onload=()=>{entry.ok=true;entry.bytes=im.naturalWidth*im.naturalHeight*4;};
        im.onerror=()=>{if(!fallback&&preferred!==src){fallback=true;im.src=src;}else entry.error=true;};
        im.src=preferred;
      }
      const a=this.images.get(src);a.lastUsed=now;return a.ok?a.im:null;
    }
    trimImages(now=performance.now()){
      if(now-this.lastImageTrim<1000)return;this.lastImageTrim=now;
      // Budget indicatif de pixels décodés. Ne jamais jeter les images encore actives.
      const budget=256*1024*1024;
      let bytes=0;for(const a of this.images.values())bytes+=a.bytes||0;
      if(bytes<=budget)return;
      const scene=this.getScene(),pinned=new Set();
      for(const cfg of [scene.dog,...(scene.animals||[])])for(const key of ['idle','walk','sit','lie'])if(cfg?.sheets?.[key])pinned.add(cfg.sheets[key]);
      // Les planches de déplacement de Cannelle restent chargées : sinon, rechargées en pleine course, il se figeait une fraction de seconde.
      for(const key of GAIT_SHEETS)if(scene.dog?.sheets?.[key])pinned.add(scene.dog.sheets[key]);
      // Les images des bâtiments et décorations posés restent aussi chargées.
      try{for(const i of scene.items){const q=C.itemSources(scene,i);for(const v of [q?.base,q?.night,q?.snow])if(v)pinned.add(v);}}catch(_){}
      const ref=this.lastRenderAt||now;// « inutilisée » se mesure en temps de carte affichée : quitter la carte un moment ne vide plus les images
      const candidates=[...this.images].filter(([src,a])=>!pinned.has(src)&&(a.ok||a.error)&&ref-a.lastUsed>10000).sort((a,b)=>a[1].lastUsed-b[1].lastUsed);
      for(const [src,a] of candidates){if(bytes<=budget)break;this.images.delete(src);a.im.onload=null;a.im.onerror=null;bytes-=a.bytes||0;}
    }
    drawSoftImage(im,x,y,w,h){
      const softness=this.buildingSoftness||0,g=this.ctx;
      if(!softness){g.drawImage(im,x,y,w,h);return;}
      // Pre-filter at 3x world resolution: subpixel blur on the visible canvas
      // can round to zero when the whole city is zoomed out.
      const density=Math.min(3,2048/Math.max(w,h)),width=Math.max(1,Math.ceil(w*density)),height=Math.max(1,Math.ceil(h*density));
      // Le filtre de couleur en cours (lumière du jour, nuit…) est appliqué une fois dans la copie
      // en cache, au lieu d'être recalculé à chaque image (très coûteux pour la Grande Roue).
      const tone=g.filter&&g.filter!=='none'?g.filter:'';
      const padding=Math.ceil(softness*density*3)+2,key=[width,height,softness,tone].join('|');
      this.softSpriteCache??=[];let entry=this.softSpriteCache.find(e=>e.im===im&&e.key===key);
      if(!entry){
        const canvas=document.createElement('canvas');canvas.width=width+padding*2;canvas.height=height+padding*2;
        const c=canvas.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.filter=(tone?tone+' ':'')+`blur(${softness*density}px)`;c.drawImage(im,padding,padding,width,height);
        entry={im,key,canvas,bytes:canvas.width*canvas.height*4};this.softSpriteCache.push(entry);
        let bytes=this.softSpriteCache.reduce((n,e)=>n+e.bytes,0);while(bytes>32*1024*1024&&this.softSpriteCache.length>1)bytes-=this.softSpriteCache.shift().bytes;
      }else{this.softSpriteCache.splice(this.softSpriteCache.indexOf(entry),1);this.softSpriteCache.push(entry);}
      if(tone){g.save();g.filter='none';}
      g.drawImage(entry.canvas,x-padding*w/width,y-padding*h/height,entry.canvas.width*w/width,entry.canvas.height*h/height);
      if(tone)g.restore();
    }
    sprite(src,x,y,w,h,alpha=1){if(alpha<=0)return false;const im=this.asset(src);if(!im)return false;this.ctx.save();this.ctx.globalAlpha*=alpha;this.drawSoftImage(im,x,y,w,h);this.ctx.restore();return true;}
    cycleSprite(daySource,nightSource,x,y,w,h,nightWeight){
      const day=this.asset(daySource),night=this.asset(nightSource),n=Math.round(Math.max(0,Math.min(1,nightWeight))*100)/100;
      if(!day&&!night)return;
      if(!night||n===0){if(day)this.drawSoftImage(day,x,y,w,h);else this.drawSoftImage(night,x,y,w,h);return;}
      if(!day||n===1){this.drawSoftImage(night,x,y,w,h);return;}
      // Blend in an isolated premultiplied layer. Source-over would leave a
      // daytime fringe or make the building partly transparent at dusk.
      const density=Math.min(3,1024/Math.max(w,h)),width=Math.max(1,Math.round(w*density)),height=Math.max(1,Math.round(h*density));
      this.cycleSprites??=[];
      let entry=this.cycleSprites.find(e=>e.day===day&&e.night===night&&e.width===width&&e.height===height&&e.n===n);
      if(!entry){
        this.cycleSprites=this.cycleSprites.filter(e=>e.day!==day||e.night!==night);
        const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
        const c=canvas.getContext('2d');c.imageSmoothingQuality='high';c.globalAlpha=1-n;c.drawImage(day,0,0,width,height);
        c.globalCompositeOperation='lighter';c.globalAlpha=n;c.drawImage(night,0,0,width,height);
        entry={day,night,width,height,n,canvas};this.cycleSprites.push(entry);if(this.cycleSprites.length>32)this.cycleSprites.shift();
      }
      this.drawSoftImage(entry.canvas,x,y,w,h);
    }
    poly(points,fill,stroke,width=1){if(!points.length)return;const g=this.ctx;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}}
    resetDog(){if(window.CannelleWorkshop){const used=new Set(window.CannelleWorkshop.assets(this.getScene()).map(a=>a.src));for(const key of this.images.keys())if(!used.has(key))this.images.delete(key);}this.dog=null;this.life?.reset();this.population=[];}
    updateDog(dt,scene){
      if(this.life){if((this.reduced.matches||window.CannelleUI?.reduced()))for(const a of this.life.actors.values())if(a.attention)this.life.stepAttention?.(a,scene.dog,dt);this.population=this.life.update(scene,(this.reduced.matches||window.CannelleUI?.reduced())?0:dt,this.belgianMap?(this.previewHour??brusselsSun().civil):this.hour,this.weather);this.dog=this.population.find(x=>x.actor.id==='cannelle')?.actor||null;return;}
      const cfg=scene.dog,nodes=cfg.nodes;
      if(!cfg.enabled||!nodes.length){this.dog=null;return;}
      if(!this.dog || !nodes.some(n=>n.id===this.dog.node)){
        const n=nodes.find(n=>C.walkable(scene,[n.x,n.y],[n.x,n.y]));if(!n)return;
        this.dog={x:n.x,y:n.y,node:n.id,route:[],row:0,state:'idle',elapsed:0,wait:1,pose:'idle',stage:'rest'};
      }
      const d=this.dog;d.elapsed+=dt;
      if((this.reduced.matches||window.CannelleUI?.reduced()))return;
      if(d.stage==='down'||d.stage==='up'){
        const duration=C.animationDuration(cfg,d.state);
        if(d.elapsed>=duration){d.elapsed=0;if(d.stage==='down'){d.state=d.pose;d.stage='rest';}else{d.state='idle';d.stage='travel';}}
        return;
      }
      if(d.stage==='rest'){
        d.wait-=dt;if(d.wait>0)return;
        const candidates=nodes.filter(n=>n.id!==d.node).sort(()=>Math.random()-.5);
        let r=[];for(const n of candidates){r=C.route(scene,d.node,n.id);if(r.length>1)break;}
        if(r.length<2){d.wait=2;return;}d.route=r.slice(1);
        if(['sit','lie'].includes(d.state)){
          const trans=d.state==='sit'?'sitDown':'lieDown';
          if(cfg.sheets[trans]){d.state=trans;d.stage='up';d.elapsed=0;return;}
        }
        d.stage='travel';
      }
      if(d.stage==='travel'){
        const target=nodes.find(n=>n.id===d.route[0]);
        if(!target){d.stage='rest';d.wait=1;d.state='idle';return;}
        if(!C.walkable(scene,[d.x,d.y],[target.x,target.y])){this.resetDog();return;}
        const dx=target.x-d.x,dy=target.y-d.y,len=Math.hypot(dx,dy),step=cfg.speed*dt;
        d.row=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+6+8)%8;
        d.state='walk';
        if(len<=step){d.x=target.x;d.y=target.y;d.node=target.id;d.route.shift();
          if(!d.route.length){d.pose=target.pose;d.wait=target.pause;d.elapsed=0;d.stage='rest';d.state=target.pose;
            const trans=target.pose==='sit'?'sitDown':target.pose==='lie'?'lieDown':null;
            if(trans&&cfg.sheets[trans]){d.state=trans;d.stage='down';}
          }
        }else{d.x+=dx/len*step;d.y+=dy/len*step;}
      }
    }
    focusActor(id){
      if(!this.life.actors.has(id))return false;
      this.selectedId=id;this.followId=id;this.focusGoal=null;this.onFocusChange?.(true);return true;
    }
    endFocus(reset=true){
      this.selectedId=null;this.followId=null;this.focusPanel?.remove();this.focusPanel=null;this.focusPanelUpdate=null;this.onFocusChange?.(false);
      if(reset){const s=this.getScene(),z=Math.min(this.w/s.width,this.h/s.height);this.focusGoal={zoom:z,x:(this.w-s.width*z)/2,y:(this.h-s.height*z)/2};}
    }
    updateFocus(dt,scene){
      let target=this.focusGoal;
      if(this.followId){const a=this.life.actors.get(this.followId);if(!a){this.endFocus();return;}const z=Math.min(this.w/scene.width,this.h/scene.height)*2;target={zoom:z,x:this.w*.5-a.x*z,y:this.h*.55-a.y*z};}
      if(target){const ease=(this.reduced.matches||window.CannelleUI?.reduced())?1:1-Math.exp(-dt*8);for(const k of ['x','y','zoom'])this.camera[k]+=(target[k]-this.camera[k])*ease;
        const c=this.camera,w=scene.width*c.zoom,h=scene.height*c.zoom;c.x=w<=this.w?(this.w-w)/2:Math.max(this.w-w,Math.min(0,c.x));c.y=h<=this.h?(this.h-h)/2:Math.max(this.h-h,Math.min(0,c.y));
        if(!this.followId&&Math.abs(c.zoom-target.zoom)<.0001)this.focusGoal=null;
      }
      this.focusPanelUpdate?.(dt);
    }
    drawDog(scene,actor=this.dog,config=scene.dog){
      const d=actor,c={...config,size:config.size*C.depthScale(scene,actor?.carry?.scaleY??actor?.y??0)};if(!d||d.visit?.phase==='inside')return;
      // A missing rest/action sheet must not make an imported walking dog disappear.
      const transitioning=(d.stage==='up'||d.stage==='down')&&C.transitionPose(d.state);
      let sample=window.CannelleCare?.sample(d,c)||(d.state==='play'?C.playSample(c,d.elapsed,d.row):null);
      if(d.state==='play'){this.asset(c.sheets.play);this.asset(c.sheets.playTail);}
      if(transitioning&&!d.bridge){const sequence=C.animationSequence(c,d.state);for(const entry of sequence)this.asset(c.sheets[entry.kind]);let index=Math.min(sequence.length-1,Math.floor(d.elapsed*c.rates[d.state]));if(d.stage==='up')index=sequence.length-1-index;sample=sequence[index];}
      // Allongé vers le haut (de dos) : toujours la pose « endormi », la seule qui rende bien de dos.
      {const k=sample?.kind||d.state,row=sample?.row??(C.frontOnly(d.state)?0:d.row),last=(c.frames[k]||1)-1;
       if(row===4&&c.sheets.sleep&&(k==='lie'||k==='clickLookLie'||k==='sleepDown'||((k==='lieDown'||k==='sitLie')&&(sample?sample.frame===last:d.stage==='rest'))))sample={kind:'sleep',frame:0,row:4};}
      let state=null,im=null;
      // Planche pas encore chargée (première fois qu'il prend cette pose) : on garde l'image d'avant
      // une fraction de seconde au lieu d'afficher Cannelle debout, ce qui faisait une saccade.
      {const want=sample?.kind||d.state,src=c.sheets[want],entry=src&&this.images.get(src);
       if(src&&(!entry||(!entry.ok&&!entry.error))){const last=this.lastDrawn?.get(d);if(last&&performance.now()-last.at<1500){this.asset(src);state=last.state;im=last.im;sample=last.sample;}}}
      if(!im)for(const key of [...new Set([sample?.kind||d.state,...(d.state==='play'?['play']:[]),'idle','walk',d.state])]){
        if(window.CannelleCare&&!window.CannelleCare.has(c,key,sample?.row??d.row))continue;
        const candidate=this.asset(c.sheets[key]),count=c.frames[key];
        if(candidate&&candidate.naturalWidth===c.frame*count&&candidate.naturalHeight===c.frame*8){state=key;im=candidate;break;}
      }
      if(!im){
        const desired=sample?.row??d.row;
        for(const key of ['idle','walk','sit','lie']){const available=c.availableRows?.[key]||[0,1,2,3,4,5,6,7],candidate=this.asset(c.sheets[key]);if(!candidate||!available.length||candidate.naturalWidth!==c.frame*c.frames[key]||candidate.naturalHeight!==c.frame*8)continue;
          const row=available.slice().sort((a,b)=>Math.min((a-desired+8)%8,(desired-a+8)%8)-Math.min((b-desired+8)%8,(desired-b+8)%8))[0];state=key;im=candidate;sample={kind:key,frame:0,row};break;
        }
      }
      if(!im)return;
      if(sample&&im)(this.lastDrawn??=new WeakMap()).set(d,{state,im,sample,at:performance.now()});
      const count=c.frames[state],f=c.frame,walkStandIn=state==='walk'&&d.state!=='walk';
      let frame=walkStandIn?0:state==='walk'&&Number.isFinite(d.phase)?Math.floor(d.phase)%count:Math.floor(d.elapsed*c.rates[state])%count;
      if(sample)frame=state===sample.kind?sample.frame:d.state==='play'&&state==='play'?count-1:0;
      const opacity=d.visit?(d.visit.phase==='enter'?1-Math.min(1,d.visit.time/.8):Math.min(1,d.visit.time/.8)):1;this.ctx.save();this.ctx.globalAlpha*=opacity;
      if(sample?.flip){this.ctx.save();this.ctx.translate(2*d.x+(1-2*c.anchorX)*c.size,0);this.ctx.scale(-1,1);}
      frame=Math.max(0,Math.min(count-1,frame));
      const drawnPose={kind:state,frame,row:sample?.row??(C.frontOnly(d.state)?0:d.row)},rect=C.poseRect(c,drawnPose,d.x-c.anchorX*c.size,d.y-c.anchorY*c.size,c.size);
      // Pattes toujours posées sur sa position : les réglages de pose remontaient Cannelle de
      // ~13 px quand il marche de côté (il semblait flotter au-dessus du chemin ou du pont).
      /* (calage auto du 15/11 : les réglages de pose posent maintenant les pattes au sol, plus besoin d'annuler leur hauteur) */
      if(d.id==='cannelle'&&!d.carry)try{this.drawDogShadow(c,im,drawnPose,rect,d,!!sample?.flip);}catch(_){}
      if(this.selectedId===d.id){
        this.outlineCache??=new Map();const row=sample?.row??(C.frontOnly(d.state)?0:d.row),key=c.sheets[state]+':'+frame+':'+row+':'+f;
        let mask=this.outlineCache.get(key);if(!mask){mask=document.createElement('canvas');mask.width=mask.height=f;const mg=mask.getContext('2d');mg.drawImage(im,frame*f,row*f,f,f,0,0,f,f);mg.globalCompositeOperation='source-in';mg.fillStyle='#fff';mg.fillRect(0,0,f,f);if(this.outlineCache.size>=12)this.outlineCache.delete(this.outlineCache.keys().next().value);this.outlineCache.set(key,mask);}
        const radius=2/(this.camera?.zoom||1);for(let i=0;i<12;i++){const angle=i*Math.PI/6;this.ctx.drawImage(mask,rect.x+Math.cos(angle)*radius,rect.y+Math.sin(angle)*radius,rect.w,rect.h);}
      }
      // Match the night ambience for every pose, including carried actors and bowls.
      // Keep the selection outline readable and leave daytime colours untouched.
      const night=C.weights(this.hour).night;
      if(night>0){const inherited=this.ctx.filter;this.ctx.filter=(inherited&&inherited!=='none'?inherited+' ':'')+`brightness(${(1-.55*night).toFixed(3)}) saturate(${(1-.18*night).toFixed(3)})`;}
      const bowl=c.validated?.bowls?.[state];
      if(bowl){const dish=this.asset(bowl.image),pos=bowl.positions[drawnPose.row];if(dish&&pos){const bp=C.posePoint(c,drawnPose,[pos[0]/256,pos[1]/256]);this.ctx.drawImage(dish,d.x-c.anchorX*c.size+bp[0]*c.size,d.y-c.anchorY*c.size+bp[1]*c.size,bowl.width/256*c.size,bowl.height/256*c.size);}}
      C.drawPose(this.ctx,im,c,drawnPose,d.x-c.anchorX*c.size,d.y-c.anchorY*c.size,c.size);
      if(sample?.flip)this.ctx.restore();this.ctx.restore();
      if((d.id==='cannelle'||d===this.dog) && (d.sleeping||d.state==='sleep'||sample?.kind==='sleep') && !d.carry && !d.attention){
        this.drawSleepLetters(d,rect);
      }
    }
    drawSleepLetters(actor,rect){
      const g=this.ctx,z=this.camera.zoom||1,reduced=this.reduced?.matches||window.CannelleUI?.reduced?.();
      const scale=Math.max(.75,Math.min(1.3,rect.w/65)),baseX=rect.x+rect.w*.63,baseY=actor.y-rect.h*.25;
      g.save();g.filter='none';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
      for(let i=0;i<3;i++){
        const t=reduced?(i+.5)/3:((this.clock/3.2+i/3)%1);
        const alpha=reduced ? .7 : Math.sin(Math.PI*t)*.85;
        const x=baseX+(8+14*t+Math.sin(t*Math.PI*2)*3)*scale,y=baseY-(8+40*t)*scale;
        g.globalAlpha=alpha;g.font=`700 ${(8+4*t)*scale}px Georgia,serif`;g.lineWidth=2/z;
        g.strokeStyle='#23384dbb';g.fillStyle='#e8f5ff';g.strokeText('Z',x,y);g.fillText('Z',x,y);
      }
      g.restore();
    }
    // A short contact shadow follows the actual lower silhouette, including transparent margins.
    // There is no detached ellipse or projected copy of the building.
    drawContactShadows(scene){
      const settings=scene.appearance||C.defaults().appearance;
      if(!settings.contactShadows||!settings.shadowOpacity)return;
      const g=this.ctx;
      for(const item of scene.items){
        const cat=scene.catalog.find(c=>c.id===item.type);
        if(!cat||cat.placement==='water'||item.contactShadow===false)continue;
        const src=C.itemSources(scene,item),im=this.asset(src.base)||this.asset(src.night)||this.asset(src.snow);
        if(!im)continue;
        const k=Math.min(1,384/Math.max(im.naturalWidth,im.naturalHeight));
        const width=Math.max(1,Math.round(im.naturalWidth*k)),height=Math.max(1,Math.round(im.naturalHeight*k));
        // Keep the contact about 3 world pixels deep even when the sprite is resized.
        const reach=Math.max(4,Math.min(24,Math.ceil(height/Math.max(1,item.height)*2.8)));
        this.contactMasks??=new WeakMap();let variants=this.contactMasks.get(im);
        if(!variants){variants=new Map();this.contactMasks.set(im,variants);}let entry=variants.get(reach);
        if(!entry){
          const sample=document.createElement('canvas');sample.width=width;sample.height=height;
          const sg=sample.getContext('2d');sg.drawImage(im,0,0,width,height);
          let data=null;try{data=sg.getImageData(0,0,width,height).data;}catch{/* Do not invent a floating shadow for unreadable local-file origins. */}
          entry={mask:null,height,reach};
          if(data){
            const lower=new Int32Array(width).fill(-1);let floor=0;
            for(let x=0;x<width;x++)for(let y=height-1;y>=0;y--)if(data[(y*width+x)*4+3]>96){lower[x]=y;floor=Math.max(floor,y);break;}
            const mask=document.createElement('canvas');mask.width=width;mask.height=height+reach;
            const mg=mask.getContext('2d'),pixels=mg.createImageData(width,height+reach);
            for(let x=0;x<width;x++){
              const y=lower[x];if(y<0||y<floor-height*.38)continue;
              for(let d=-2;d<reach;d++){const yy=y+d;if(yy<0)continue;const j=(yy*width+x)*4;pixels.data[j]=24;pixels.data[j+1]=34;pixels.data[j+2]=23;pixels.data[j+3]=d<0?130:Math.round(235*Math.pow(1-d/reach,2));}
            }
            mg.putImageData(pixels,0,0);
            // Blur the small cached mask once, rather than filtering the whole world each frame.
            const soft=document.createElement('canvas');soft.width=mask.width;soft.height=mask.height;
            const softContext=soft.getContext('2d');softContext.filter='blur('+(0.55*height/Math.max(1,item.height)).toFixed(2)+'px)';softContext.drawImage(mask,0,0);entry.mask=soft;
          }
          if(variants.size>=8)variants.delete(variants.keys().next().value);variants.set(reach,entry);
        }
        if(!entry.mask)continue;
        const box=C.itemBounds(scene,item);
        g.save();g.globalAlpha*=settings.shadowOpacity;
        g.drawImage(entry.mask,box.x,box.y,box.width,box.height*entry.mask.height/entry.height);g.restore();
      }
    }
    // Ombre de Cannelle en temps réel : la silhouette exacte de l'image en cours, couchée au sol
    // dans la même direction que les ombres des bâtiments, plus nette au soleil, presque effacée la nuit ou sous les nuages.
    drawDogShadow(c,im,pose,rect,d,flip){
      const w=C.weights(this.hour),cloud=this.weather?.cloud||0,f=c.frame,g=this.ctx;
      const sun=(1-w.night*.82)*(1-cloud*.6),alpha=.5*sun;
      // petit contact sous les pattes, toujours là (même la nuit) : il ne flotte jamais
      const fx=flip?d.x+(1-2*c.anchorX)*c.size:d.x,fy=d.y;
      g.save();g.globalAlpha*=.22*(1-w.night*.4);g.fillStyle='#1b231d';g.beginPath();g.ellipse(fx,fy-c.size*.01,c.size*.13,c.size*.035,0,0,Math.PI*2);g.fill();g.restore();
      if(alpha<.02)return;
      this.dogShadowCache??=new Map();const key=im.src+':'+pose.frame+':'+pose.row;
      let m=this.dogShadowCache.get(key);
      if(!m){const pad=12,size=128,k=size/f;
        const a=document.createElement('canvas');a.width=a.height=size;const ag=a.getContext('2d');ag.drawImage(im,pose.frame*f,pose.row*f,f,f,0,0,size,size);ag.globalCompositeOperation='source-in';ag.fillStyle='#18211b';ag.fillRect(0,0,size,size);
        m=document.createElement('canvas');m.width=m.height=size+pad*2;const mg=m.getContext('2d');mg.filter='blur(1.6px)';mg.drawImage(a,pad,pad);m.pad=pad/k;
        if(this.dogShadowCache.size>=48)this.dogShadowCache.delete(this.dogShadowCache.keys().next().value);this.dogShadowCache.set(key,m);}
      // même direction que les ombres des bâtiments de la carte (vers le haut à droite)
      const ang=-55*Math.PI/180,len=.62,kx=-Math.cos(ang)*len*(flip?-1:1),ky=-Math.sin(ang)*len;
      const sx=rect.w/f;
      g.save();g.globalAlpha*=alpha;g.translate(fx,fy);g.transform(1,0,kx,ky,0,0);g.translate(-fx,-fy);
      g.drawImage(m,rect.x-m.pad*sx,rect.y-m.pad*sx,rect.w+2*m.pad*sx,rect.h+2*m.pad*sx);g.restore();
    }
    itemLighting(scene,hasNight=false){
      const settings=scene.appearance||C.defaults().appearance;
      if(!settings.harmonize||!settings.strength)return 'none';
      const t=settings.strength,w=C.weights(this.hour),cloud=this.weather?.cloud||0;
      // Keep authored night images and their lit windows bright; adapt day-only assets.
      const fallbackNight=hasNight?0:w.night;
      const brightness=1-t*(.04+.10*cloud+.58*fallbackNight);
      const saturation=1-t*(.12+.12*cloud+.2*fallbackNight);
      // Arrondi au centième : invisible à l'œil, mais les bâtiments ne sont plus recalculés à chaque image au coucher du soleil.
      return `brightness(${brightness.toFixed(2)}) contrast(${(1-.06*t).toFixed(2)}) saturate(${saturation.toFixed(2)}) sepia(${(.14*t*w.sunset).toFixed(2)})`;
    }
    drawItem(i,scene){
      const c=scene.catalog.find(c=>c.id===i.type);if(!c)return;
      const g=this.ctx,x=i.x-i.width/2,y=i.y-i.height;
      const {base,night,snow}=mapItemSources(scene,i);
      const n=C.weights(this.hour).night;
      this.cycleSprite(base,night,x,y,i.width,i.height,n);
      if(snow)this.sprite(snow,x,y,i.width,i.height,this.weather.winter);
      if(i.type==='roue'){
        const reduced=this.reduced.matches||window.CannelleUI?.reduced?.()||false;
        const w=scene.wheel,scale=i.width/150,cx=i.x+w.cx*scale,cy=i.y+w.cy*scale,a=C.wheelAngle(w,reduced?0:this.clock);
        const bulb=(bx,by,color,size=1.05,power=1)=>{
          if(power===0)return;
          this.wheelLightSprites??=new Map();let glow=this.wheelLightSprites.get(color);
          if(!glow){glow=document.createElement('canvas');glow.width=glow.height=72;const c=glow.getContext('2d'),gradient=c.createRadialGradient(36,36,0,36,36,35);
            for(const [stop,tint] of [[0,'#fffdf3'],[.12,'#fff5dc'],[.23,color],[.35,color+'a0'],[.65,color+'42'],[1,color+'00']])gradient.addColorStop(stop,tint);
            c.fillStyle=gradient;c.fillRect(0,0,72,72);this.wheelLightSprites.set(color,glow);}
          const radius=size*scale*4.8;g.save();g.filter='none';g.globalAlpha*=n*power;g.globalCompositeOperation='screen';g.drawImage(glow,bx-radius,by-radius,radius*2,radius*2);g.restore();
        };
        g.save();g.translate(cx,cy);const pr=w.projection??1,ya=(w.yaw||0)*Math.PI/180;g.transform(Math.cos(ya),Math.sqrt(Math.max(0,1-pr*pr))*Math.sin(ya),0,pr,0,0);g.rotate(a);this.cycleSprite(w.rim,w.nightRim,-w.diameter*scale/2,-w.diameter*scale/2,w.diameter*scale,w.diameter*scale,n);
        if(n>.001){
          const radius=w.diameter*.422;
          const light=(x,y,angle,reach,size)=>{for(const v of this.wheelShowLight(angle,reach,reduced))bulb(x,y,v.color,size,v.power);};
          for(let j=0;j<96;j++){const t=j*Math.PI*2/96;light(Math.cos(t)*radius*scale,Math.sin(t)*radius*scale,j/96,1,1.05);}
          for(let j=0;j<8;j++){const t=j*Math.PI/4;for(let r=14;r<radius-5;r+=8)light(Math.cos(t)*r*scale,Math.sin(t)*r*scale,j/8,r/radius,.82);}
          for(let j=0;j<12;j++){const t=j*Math.PI/6;light(Math.cos(t)*10*scale,Math.sin(t)*10*scale,j/12,0,.57);}
        }g.restore();
        for(const [ai,p] of w.anchors.entries()){const q=C.wheelPoint(p,a,false,w.projection??1,w.yaw||0),px=cx+q.x*scale,py=cy+q.y*scale;
          this.cycleSprite(w.cabin,w.nightCabin,px-w.cabinW*w.pivotX*scale,py-w.cabinH*w.pivotY*scale,w.cabinW*scale,w.cabinH*scale,n);
          // Tour de grande roue (petits-evenements.js) : la tête de Cannelle dans sa nacelle.
          if(this.wheelRider?.index===ai)try{this.wheelRider.draw(this,px,py,w,scale,n,a);}catch(_){}
          if(n>.001)for(const v of this.wheelShowLight(Math.atan2(p.y,p.x)/(Math.PI*2),1,reduced))for(const dx of [-.32,-.16,0,.16,.32])bulb(px+dx*w.cabinW*scale,py+(w.cabinH*(.19-w.pivotY)+Math.abs(dx)*2)*scale,v.color,.5,v.power);}
      }
    }
    wheelShowLight(angle,reach,reduced=this.reduced?.matches||window.CannelleUI?.reduced?.()){
      const time=reduced?0:this.clock;
      if(!this.wheelPalette){
        // 96 cached hues, even during crossfades: memory stays bounded.
        this.wheelPalette=Array.from({length:96},(_,i)=>{
          const h=i/96*6,c=.75,x=c*(1-Math.abs(h%2-1)),m=.25;
          const rgb=h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x];
          return '#'+rgb.map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('');
        });
      }
      if(!this.wheelShow)this.wheelShow={mode:Math.floor(Math.random()*9),previous:0,start:time,next:time+16+Math.random()*10};
      const show=this.wheelShow;
      if(!reduced&&time>=show.next){show.previous=show.mode;show.mode=(show.mode+1+Math.floor(Math.random()*8))%9;show.start=time;show.next=time+16+Math.random()*10;show.transition=true;}
      const sample=mode=>{
        const t=time,turn=angle*2*Math.PI;let hue=angle-t*.035,power=1;
        if(mode===1){hue=reach*.7-t*.065;power=.4+.6*(.5+.5*Math.sin(reach*9-t*2));} // waves from the hub
        if(mode===2){hue=angle+reach*.55-t*.055;power=.35+.65*(.5+.5*Math.cos(turn*3+reach*5-t*1.7));} // spiral
        if(mode===3){hue=angle*.4+t*.035;power=.2+.8*Math.pow(.5+.5*Math.cos(turn*3-t*1.6),3);} // three soft chasers
        if(mode===4){hue=.55+.18*Math.sin(t*.35)+reach*.18;power=.45+.55*(.5+.5*Math.sin(t*1.25-reach*3));} // breathing blues and violets
        if(mode===5){hue=angle+Math.sin(t*.3)*.3;power=.25+.75*(.5+.5*Math.sin(turn-reach*6+t*1.3));} // progressive fan
        const pulse=p=>{const v=((p%1)+1)%1;return v<.12?v/.12:v<.48?1:v<.65?1-(v-.48)/.17:0;};
        if(mode===6){hue=angle+reach*.4+t*.025;power=.06+.94*pulse(t*.8+Math.floor(angle*8)/2);} // alternating banks, soft blink edges
        if(mode===7){hue=reach*.6-t*.04;power=.08+.92*pulse(t*.7-reach*.75);} // expanding rings, hub to rim
        if(mode===8){hue=angle-t*.05;power=.08+.92*pulse(t*.6+Math.floor(angle*8)/8);} // sequential eight-spoke marquee
        const position=((hue%1+1)%1)*96,index=Math.floor(position),fraction=position-index;
        return [{color:this.wheelPalette[index%96],power:power*(1-fraction)},{color:this.wheelPalette[(index+1)%96],power:power*fraction}];
      };
      if(reduced)return [{color:this.wheelPalette[Math.floor(((angle%1+1)%1)*96)%96],power:.8}];
      const f=Math.min(1,Math.max(0,(time-show.start)/3)),mix=f*f*(3-2*f);
      if(show.transition&&mix<1){const old=sample(show.previous),now=sample(show.mode);return [...old.map(v=>({...v,power:v.power*(1-mix)})),...now.map(v=>({...v,power:v.power*mix}))];}
      return sample(show.mode);
    }
    drawItemOutline(item,scene){
      const source=C.itemSources(scene,item),base=this.asset(source.base)||this.asset(source.night);if(!base)return;
      const depth=C.depthScale(scene,item.y),zoom=this.camera.zoom||1,density=Math.min(2,Math.max(.5,zoom*depth)),pad=4/(zoom*depth),w=scene.wheel,k=item.width/150;
      let left=-item.width/2,top=-item.height,right=item.width/2,bottom=0;
      if(item.type==='roue'){const reach=Math.max(w.diameter/2,...w.anchors.map(p=>Math.hypot(p.x,p.y)))+Math.max(w.cabinW,w.cabinH);left=Math.min(left,(w.cx-reach)*k);right=Math.max(right,(w.cx+reach)*k);top=Math.min(top,(w.cy-reach)*k);bottom=Math.max(bottom,(w.cy+reach)*k);}
      const key=[item.id,item.width,item.height,depth,zoom,item.type==='roue'?this.clock:0].join('|');let entry=this.hoverOutline;
      if(!entry||entry.key!==key||entry.base!==base){
        const mask=document.createElement('canvas');mask.width=Math.ceil((right-left+pad*2)*density);mask.height=Math.ceil((bottom-top+pad*2)*density);
        const m=mask.getContext('2d');m.scale(density,density);m.translate(pad-left,pad-top);m.drawImage(base,-item.width/2,-item.height,item.width,item.height);
        if(item.type==='roue'){
          const angle=C.wheelAngle(w,(this.reduced.matches||window.CannelleUI?.reduced())?0:this.clock),rim=this.asset(w.rim),cabin=this.asset(w.cabin),pr=w.projection??1,ya=(w.yaw||0)*Math.PI/180;
          if(rim){m.save();m.translate(w.cx*k,w.cy*k);m.transform(Math.cos(ya),Math.sqrt(Math.max(0,1-pr*pr))*Math.sin(ya),0,pr,0,0);m.rotate(angle);m.drawImage(rim,-w.diameter*k/2,-w.diameter*k/2,w.diameter*k,w.diameter*k);m.restore();}
          if(cabin)for(const p of w.anchors){const q=C.wheelPoint(p,angle,false,pr,w.yaw||0);m.drawImage(cabin,(w.cx+q.x-w.cabinW*w.pivotX)*k,(w.cy+q.y-w.cabinH*w.pivotY)*k,w.cabinW*k,w.cabinH*k);}
        }
        m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation='source-in';m.fillStyle='#fff';m.fillRect(0,0,mask.width,mask.height);
        const canvas=document.createElement('canvas');canvas.width=mask.width;canvas.height=mask.height;const g=canvas.getContext('2d'),radius=2*density/(zoom*depth);
        for(let j=0;j<16;j++){const a=j*Math.PI/8;g.drawImage(mask,Math.cos(a)*radius,Math.sin(a)*radius);}
        g.globalCompositeOperation='destination-out';g.drawImage(mask,0,0);
        entry=this.hoverOutline={key,base,canvas};
      }
      const g=this.ctx;g.save();g.filter='none';g.drawImage(entry.canvas,item.x+(left-pad)*depth,item.y+(top-pad)*depth,entry.canvas.width/density*depth,entry.canvas.height/density*depth);g.restore();
    }
    drawTerrainBackdrop(scene){
      if(!this.canvas.classList?.contains('ld-map')||!scene.surroundings||!/terrain-v[23]-jour\.(webp|png|jpe?g)(?:[?#].*)?$/i.test(scene.terrain?.day||''))return;
      const g=this.ctx,c=this.camera,z=c.zoom;
      // The opaque terrain fills the entire viewport at this zoom.
      if(c.x<=-1 && c.y<=-1 && c.x+scene.width*z>=this.w+1 && c.y+scene.height*z>=this.h+1)return;
      const w=C.weights(this.hour),loaded=[];
      for(const key of ['day','sunset','night']){const im=this.asset(scene.surroundings[key]);if(im)loaded.push({im,weight:w[key]});}
      if(!loaded.length)return;
      if(!loaded.some(v=>v.weight>0))loaded[0].weight=1;
      const left=-c.x/z,top=-c.y/z,vw=this.w/z,vh=this.h/z;
      let total=0;g.save();
      for(const {im,weight} of loaded){if(weight<=0)continue;total+=weight;g.globalAlpha=weight/total;
        const h=scene.height,pw=h*im.naturalWidth/im.naturalHeight,x=(scene.width-pw)/2,y=(c.x>0||c.x+scene.width*z<this.w)?-24:0;
        // Real outpainted scenery extends the map on wide displays. Only empty
        // sky and open water extend vertically on tall screens.
        g.drawImage(im,x,y,pw,h);
        if(top<0)g.drawImage(im,0,0,im.naturalWidth,1,x,top,pw,-top+1/z);
        if(top+vh>h+y)g.drawImage(im,0,im.naturalHeight-1,im.naturalWidth,1,x,h+y-1/z,pw,top+vh-h-y+1/z);
        if(left<x)g.drawImage(im,0,0,1,im.naturalHeight,left,0,x-left+1/z,h);
        if(left+vw>x+pw)g.drawImage(im,im.naturalWidth-1,0,1,im.naturalHeight,x+pw-1/z,0,left+vw-x-pw+1/z,h);
      }
      if(this.weather.cloud>0){g.globalAlpha=this.weather.cloud*.20;g.fillStyle='#293749';g.fillRect(left,top,vw,vh);}
      g.restore();
    }
    drawMapMargins(scene){
      if(!this.canvas.classList?.contains('ld-map')||!scene.surroundings||!/terrain-v[23]-jour\.(webp|png|jpe?g)(?:[?#].*)?$/i.test(scene.terrain?.day||''))return;
      const g=this.ctx,c=this.camera,z=c.zoom,wt=C.weights(this.hour);
      // Extend only empty sky / open sea for portrait screens, sampling the
      // active terrain itself so there is no change of colour at its edge.
      if(c.y>.01){g.save();let cumulative=0;
        for(const key of ['day','sunset','night']){const im=this.asset(scene.terrain[key]);if(!im||wt[key]<=0)continue;cumulative+=wt[key];g.globalAlpha=wt[key]/cumulative;
          const top=-c.y/z,bottom=(this.h-c.y)/z;
          g.drawImage(im,0,0,im.naturalWidth,1,0,top,scene.width,-top+1/z);
          g.drawImage(im,0,im.naturalHeight-1,im.naturalWidth,1,0,scene.height-1/z,scene.width,bottom-scene.height+1/z);
        }
        if(this.weather.cloud>0){g.globalAlpha=this.weather.cloud*.2;g.fillStyle='#293749';const t=c.y/z;g.fillRect(0,-t,scene.width,t+1/z);g.fillRect(0,scene.height-1/z,scene.width,t+1/z);}
        g.restore();
      }
      if(c.x<=.01&&c.x+scene.width*z>=this.w-.01)return;
      const ims=['day','sunset','night'].map(k=>({im:this.asset(scene.surroundings[k]),weight:wt[k]})).filter(v=>v.im&&v.weight>0);
      if(!ims.length)return;
      const key=JSON.stringify([scene.surroundings,ims.map(v=>Math.round(v.weight*100)),Math.round(this.weather.cloud*100),scene.width,scene.height]);
      if(this.mapSeams?.key!==key){const size=84,pad=2,parts=[];
        for(const right of [false,true]){const layer=document.createElement('canvas');layer.width=size+pad;layer.height=scene.height;const q=layer.getContext('2d'),start=right?scene.width-size:-pad;let total=0;
          for(const {im,weight} of ims){total+=weight;q.globalAlpha=weight/total;const pw=scene.height*im.naturalWidth/im.naturalHeight,x=(scene.width-pw)/2-start;q.drawImage(im,x,-24,pw,scene.height);q.drawImage(im,0,im.naturalHeight-1,im.naturalWidth,1,x,scene.height-24,pw,24);}
          q.globalAlpha=this.weather.cloud*.2;q.fillStyle='#293749';q.fillRect(0,0,size+pad,scene.height);q.globalAlpha=1;
          // The blend narrows before the piers: no second copy can bleed in
          // from the decorative panorama near these precise foreground objects.
          this.seamMasks??=[];
          const side=right?1:0;
          let mask=this.seamMasks[side];
          if(!mask || mask.height!==scene.height || mask.width!==size+pad){
            mask=document.createElement('canvas');mask.width=size+pad;mask.height=scene.height;
            const mg=mask.getContext('2d'),pixels=mg.createImageData(mask.width,mask.height);
            for(let y=0;y<scene.height;y++){
              const reach=size-60*smooth(scene.height*.58,scene.height*.68,y);
              for(let x=0;x<mask.width;x++){
                const distance=Math.max(0,right?size-1-x:x-pad);
                pixels.data[(y*mask.width+x)*4+3]=Math.round(255*Math.max(0,1-distance/reach));
              }
            }
            mg.putImageData(pixels,0,0);this.seamMasks[side]=mask;
          }
          q.globalCompositeOperation='destination-in';q.drawImage(mask,0,0);parts.push({layer,start});
        }this.mapSeams={key,parts};
      }
      for(const {layer,start} of this.mapSeams.parts)g.drawImage(layer,start,0);
    }
    drawTerrain(scene,dt){
      let wanted=scene.time.hour;
      if(scene.time.mode==='real'){const date=new Date();wanted=date.getHours()+date.getMinutes()/60+date.getSeconds()/3600;}
      if(scene.time.mode==='cycle')wanted=(scene.time.hour+this.clock*24/scene.time.secondsPerDay)%24;
      if(Number.isFinite(this.previewHour))wanted=this.previewHour; // Atelier only; never written to the scene.
      if(this.belgianMap&&!Number.isFinite(this.previewHour))wanted=brusselsSun().light;
      let delta=((wanted-this.hour+36)%24)-12;
      // Grand écart (retour sur la carte après un moment ailleurs) : on se cale tout de suite sur l'heure, sans fondu jour/nuit.
      const snap=Math.abs(delta)>.2&&!Number.isFinite(this.previewHour);
      this.hour=(this.hour+delta*((snap||this.reduced.matches||window.CannelleUI?.reduced())?1:Math.min(1,dt*2))+24)%24;
      const w=C.weights(this.hour),available={};let total=0;
      for(const key of ['day','sunset','night']){const im=this.asset(scene.terrain[key]);if(im&&window.CannelleWorkshop.terrainFits(im.naturalWidth,im.naturalHeight,scene)){available[key]=im;total+=w[key];}}
      const g=this.ctx;g.fillStyle='#759368';g.fillRect(0,0,scene.width,scene.height);
      if(total<0.0001){const im=available.day||Object.values(available)[0];if(im)g.drawImage(im,0,0,scene.width,scene.height);}
      else{let cumulative=0;for(const key of ['day','sunset','night'])if(available[key]&&w[key]>0){cumulative+=w[key];g.globalAlpha=w[key]/cumulative;g.drawImage(available[key],0,0,scene.width,scene.height);}g.globalAlpha=1;}
      if(scene.terrain.cloudy)this.sprite(scene.terrain.cloudy,0,0,scene.width,scene.height,this.weather.cloud*.7*(1-w.night));
      // Rain/cloud cover also works without a separate weather texture, and
      // never paints the bright daytime overcast image over the night terrain.
      if(this.weather.cloud>0){g.save();g.globalAlpha=this.weather.cloud*(scene.terrain.cloudy ? .10+.10*w.night : .20);g.fillStyle='#293749';g.fillRect(0,0,scene.width,scene.height);g.restore();}
      if(this.weather.winter>0){const day=this.asset(scene.terrain.snowDay),night=this.asset(scene.terrain.snowNight);if(day)this.sprite(scene.terrain.snowDay,0,0,scene.width,scene.height,this.weather.winter*(night?1:1-w.night));if(night)this.sprite(scene.terrain.snowNight,0,0,scene.width,scene.height,this.weather.winter*w.night);}
    }
    updateWeather(scene,dt){
      if(!window.CannelleLife)return;
      let override=this.creatorWeather,observed=null;
      if(this.belgianMap&&!override){
        const report=brusselsWeather(Date.now());
        if(report!==this.report || !this.localWeather){
          this.report=report;this.localWeather=weatherReading(report)||{mode:'clear',intensity:0,wind:0,cover:0};
        }
        observed=this.localWeather;
        // Pluie, orage et neige suivent la vraie météo de Bruxelles. Tout le reste du temps, la météo est celle
        // du site : beau temps, ciel dégagé (jamais gris ni nuageux, même si le ciel belge l'est).
        if(['rain','storm','snow'].includes(observed.mode))override=observed;
        else{override={mode:'clear',intensity:0,wind:observed.wind||0,cover:0};observed={...observed,cover:0};}
      }
      const weatherScene=override?{...scene,weather:{...scene.weather,...override,strategy:'manual',calendar:{enabled:false},event:'none',storms:override.mode==='storm'}}:scene;
      const target=window.CannelleLife.weatherAt(weatherScene,this.clock);
      if(observed)target.cloud=Math.max(observed.cover,observed.mode==='storm'?.85:0);
      this.weather.mode=target.mode;this.weather.event=target.event;
      for(const k of ['rain','snow','fog','cloud','winter','storm','wind'])this.weather[k]+=(target[k]-this.weather[k])*((this.reduced.matches||window.CannelleUI?.reduced())?1:Math.min(1,dt*(this.creatorWeather?4:.35)));
    }
    drawNightLight(scene,source){
      const night=C.weights(this.hour).night;if(night<=.001||!source.power)return;
      if(source.itemId&&scene.items.some(item=>item.id===source.itemId&&item.type==='casino'))return;
      const p=C.effectPoint(scene,source),r=source.radius*p.scale,g=this.ctx;
      const aspect=source.aspect??(source.kind==='ground'?.35:1);
      const reduced=this.reduced?.matches||window.CannelleUI?.reduced?.();
      g.save();g.filter='none';g.globalCompositeOperation='screen';g.globalAlpha*=night*source.power;
      g.translate(p.x,p.y);g.rotate((source.angle||0)*Math.PI/180);g.scale(1,aspect);
      const gradient=g.createRadialGradient(0,0,0,0,0,r);gradient.addColorStop(0,source.color+'dd');gradient.addColorStop(.28,source.color+'90');gradient.addColorStop(1,source.color+'00');g.fillStyle=gradient;g.fillRect(-r,-r,2*r,2*r);
      if(source.kind==='water'){
        // User-placed ripples; movement stops when reduced motion is requested.
        const t=reduced?0:this.clock;g.globalAlpha*=.55;g.strokeStyle=source.color;g.lineWidth=1.5/Math.max(.3,aspect);g.lineCap='round';
        for(let k=0;k<13;k++){const y=(k/12*1.8-.9)*r,span=r*.62*(1-Math.abs(y/r))*(.8+.2*Math.sin(k*7.1+t*1.5));const wob=Math.sin(k*2.7+t*1.7)*r*.09;g.beginPath();g.moveTo(-span+wob,y);g.lineTo(span+wob,y);g.stroke();}
      }
      g.restore();
    }
    drawEffects(scene){
      const g=this.ctx,night=C.weights(this.hour).night;
      if(night>0.001)for(const source of scene.lights)if(!source.kind||source.kind==='halo')this.drawNightLight(scene,source);
      if(!(this.reduced.matches||window.CannelleUI?.reduced()))this.drawSmokes(scene);
    }
    // Fumée de cheminée entièrement dessinée par code : des volutes douces, irrégulières,
    // qui montent en ralentissant, s'élargissent, se tordent au vent puis se dissipent.
    smokePuffs(){
      if(this._smokePuffs)return this._smokePuffs;
      let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
      this._smokePuffs=[0,1,2,3,4].map(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
        for(let k=0;k<22;k++){const a=rnd()*Math.PI*2,d=Math.pow(rnd(),.7)*30,cx=64+Math.cos(a)*d,cy=64+Math.sin(a)*d*.85,r=14+rnd()*20,o=.07+rnd()*.09,v=226+Math.round(rnd()*22);
          const gr=x.createRadialGradient(cx,cy,0,cx,cy,r);gr.addColorStop(0,`rgba(${v},${v},${v+3},${o})`);gr.addColorStop(.55,`rgba(${v-6},${v-6},${v-2},${o*.55})`);gr.addColorStop(1,`rgba(${v-10},${v-10},${v-6},0)`);x.fillStyle=gr;x.fillRect(0,0,128,128);}
        // léger creux d'ombre en bas de la volute pour lui donner du volume
        const sh=x.createRadialGradient(64,82,0,64,82,40);sh.addColorStop(0,'rgba(120,118,122,.10)');sh.addColorStop(1,'rgba(120,118,122,0)');x.globalCompositeOperation='source-atop';x.fillStyle=sh;x.fillRect(0,0,128,128);
        return c;});
      return this._smokePuffs;
    }
    drawSmokes(scene){
      const g=this.ctx,puffs=this.smokePuffs(),w=C.weights(this.hour),night=w.night||0,wind=(this.weather?.wind||0),wet=Math.max(this.weather?.rain||0,this.weather?.snow||0);
      const lum=1-night*.45,N=22;
      for(const source of scene.smokes||[]){
        const p=C.effectPoint(scene,source),size=(source.size||25)*p.scale,rise=(source.rise||80)*p.scale,drift=(source.drift||15)*p.scale,dur=Math.max(2,source.duration||5)*1.6;
        g.save();
        for(let i=N-1;i>=0;i--){
          const h=Math.sin(i*12.9898+(source.x||0)*.07)*43758.5453,j=h-Math.floor(h);
          const t=((this.clock/dur)+i/N+j*.04)%1;if(t<.002)continue;
          const up=t*(1.15-.3*t),lean=(drift+wind*18*p.scale)*Math.pow(t,1.35);
          const wob=Math.sin(this.clock*.7+i*1.9)*size*.22*t+Math.sin(this.clock*1.6+i*.7)*size*.08*t;
          const x=p.x+lean+wob,y=p.y-up*rise*(1-wet*.25);
          const sz=size*(.5+t*3.1+j*.2);
          const a=Math.min(1,t/.04)*Math.pow(1-t,1.35)*(.95-wet*.25)*(1-night*.62);if(a<.01)continue;
          g.save();g.globalAlpha=a;g.translate(x,y);g.rotate(j*6.28+this.clock*.12*(j<.5?1:-1)+t*.8);
          g.drawImage(puffs[i%puffs.length],-sz/2,-sz/2,sz,sz*(.9+.15*t));g.restore();
        }
        g.restore();
      }
    }
    drawWeatherField(scene){
      const g=this.ctx,weather=this.weather,z=this.camera.zoom,t=this.clock;
      const left=-this.camera.x/z,top=-this.camera.y/z,width=this.w/z,height=this.h/z;
      if(weather.storm>.001){
        const night=C.weights(this.hour).night;
        g.save();
        g.globalAlpha=weather.storm*(.39-.18*night);
        g.fillStyle='#101b30';
        g.fillRect(left,top,width,height);
        g.restore();
      }
      if(this.reduced.matches||window.CannelleUI?.reduced())return;
      g.save();
      if(weather.fog>.01){
        const haze=g.createLinearGradient(0,0,0,scene.height*.6);
        haze.addColorStop(0,'#d9e3ec00');haze.addColorStop(1,'#d9e3ec');
        g.globalAlpha=weather.fog*.28;g.fillStyle=haze;g.fillRect(left,top,width,height);
      }
      // World-space tiles: independent seeds and fall times, stable under zoom.
      const tile=256;
      for(const snow of [false,true]){
        const amount=snow?weather.snow:weather.rain;
        if(amount<.015)continue;
        const layers=snow?1:3;
        for(let layer=0;layer<layers;layer++){
          const count=Math.ceil((snow?9:17+layer*3)*Math.sqrt(amount)*(1+weather.storm*.35));
          g.globalAlpha=snow?.7:(.32+layer*.10)*Math.sqrt(amount);
          g.lineWidth=.63+layer*.23;g.lineCap='round';g.strokeStyle='#e0eef9';g.fillStyle='#fff';
          g.beginPath();
          for(let i=0;i<count;i++){
            const id=i+layer*53, speed=snow?32+hash(id,88)*24:390+layer*130+hash(id,11)*179;
            const travel=t*speed, drift=t*weather.wind*(.6+hash(id,79)*.9);
            for(let row=Math.floor((top-travel)/tile)-1;row<=Math.floor((top+height-travel)/tile);row++){
              for(let col=Math.floor((left-drift)/tile)-1;col<=Math.floor((left+width-drift)/tile)+1;col++){
                const seed=col*761+id*353,phase=hash(seed,row+51)*6.283;
                const y=(row+hash(seed,row))*tile+travel;
                const gust=Math.sin(t*1.2+y*.004+col*.55);
                const x=(col+hash(seed,row+17))*tile+drift+gust*(snow?9:4)+Math.sin(t+phase)*2;
                if(y<top-18||y>top+height||x<left-8||x>left+width+8)continue;
                if(snow){const r=1+hash(seed,row+72);g.moveTo(x+r,y);g.arc(x,y,r,0,Math.PI*2);}
                else{
                  const length=(3.2+layer*2.2)*(0.7+hash(seed,row+5)*1.3);
                  const lean=weather.wind/speed+gust*.10+Math.sin(phase)*.055;
                  g.moveTo(x,y);g.lineTo(x+lean*length,y+length);
                }
              }
            }
          }
          if(snow)g.fill();else g.stroke();
        }
      }
      if(weather.storm>.1){
        const phase=t%19;
        if(scene.weather.flashes&&phase>14&&phase<15.5){
          g.globalAlpha=Math.sin((phase-14)/1.5*Math.PI)*.08*weather.storm;
          g.fillStyle='#d9e4f5';g.fillRect(left,top,width,height);
        }
      }
      g.restore();
    }
    roadCurve(points,width,scene){
      const out=[points[0]];
      for(let i=1;i<points.length-1;i++){
        const a=points[i-1],b=points[i],c=points[i+1],d1=Math.hypot(b[0]-a[0],b[1]-a[1]),d2=Math.hypot(c[0]-b[0],c[1]-b[1]);if(!d1||!d2)continue;
        const ux=(a[0]-b[0])/d1,uy=(a[1]-b[1])/d1,vx=(c[0]-b[0])/d2,vy=(c[1]-b[1])/d2;
        // Keep the original navigation vertex inside the visible bend, even at right angles.
        const effective=width*C.depthScale(scene,b[1]),turn=Math.hypot(ux+vx,uy+vy)/2,r=Math.min(effective*1.5,effective*.55/Math.max(.01,turn),d1*.3,d2*.3);
        const p=[b[0]+ux*r,b[1]+uy*r],q=[b[0]+vx*r,b[1]+vy*r];out.push(p);
        for(let j=1;j<=12;j++){const t=j/12;out.push([(1-t)**2*p[0]+2*(1-t)*t*b[0]+t*t*q[0],(1-t)**2*p[1]+2*(1-t)*t*b[1]+t*t*q[1]]);}
      }
      out.push(points.at(-1));return out;
    }
    roadTerrainPixels(scene,image){
      if(this.roadTerrain?.image===image&&this.roadTerrain.width===scene.width&&this.roadTerrain.height===scene.height)return this.roadTerrain.pixels;
      let pixels=null;
      if(image)try{const c=document.createElement('canvas'),scale=Math.min(1,2048/Math.max(scene.width,scene.height));c.width=Math.ceil(scene.width*scale);c.height=Math.ceil(scene.height*scale);const g=c.getContext('2d');g.drawImage(image,0,0,c.width,c.height);pixels=g.getImageData(0,0,c.width,c.height);}catch(e){/* Local-file browser restrictions: keep the transparent earth layer usable. */}
      this.roadTerrain={image,width:scene.width,height:scene.height,pixels};return pixels;
    }
    paintRoadGroup(ctx,paths,scene,scale,terrain){
      const {width,color}=paths[0],amount=paths[0].texture??.7,curves=paths.map(p=>this.roadCurve(p.points,width,scene));
      const trace=g=>{g.beginPath();for(const curve of curves)curve.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));};
      if(!amount){trace(ctx);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap=ctx.lineJoin='round';ctx.stroke();return;}
      // Rasterize a distance band with native Canvas strokes, then shade only covered pixels.
      // A shared mask makes joins between equal-material paths seamless.
      const reach=width*.65+6;let left=scene.width,top=scene.height,right=0,bottom=0;
      for(const p of paths)for(const [x,y] of p.points){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
      left=Math.max(0,Math.floor(left-reach));top=Math.max(0,Math.floor(top-reach));right=Math.min(scene.width,Math.ceil(right+reach));bottom=Math.min(scene.height,Math.ceil(bottom+reach));
      const w=right-left,h=bottom-top;if(w<=0||h<=0)return;
      const layer=document.createElement('canvas');layer.width=Math.ceil(w*scale);layer.height=Math.ceil(h*scale);const g=layer.getContext('2d');
      g.scale(scale,scale);g.translate(-left,-top);g.lineCap=g.lineJoin='round';trace(g);
      for(let k=40;k>=0;k--){const value=Math.round(255*(1-k/40));g.strokeStyle=`rgb(${value},${value},${value})`;g.lineWidth=Math.max(.25,2*reach*k/40);g.stroke();}
      const im=g.getImageData(0,0,layer.width,layer.height),data=im.data,rgb=[1,3,5].map((i,j)=>parseInt(color.slice(i,i+2),16)*[.765,.799,.748][j]),strength=amount/.7;
      for(let py=0;py<layer.height;py++){
        const y=top+py/scale,depth=C.depthScale(scene,y);
        for(let px=0;px<layer.width;px++){
          const k=(py*layer.width+px)*4;if(!data[k+3])continue;
          const x=left+px/scale,dist=reach*(1-data[k]/255),half=width*.5*depth*(.94+(noise(x,y,24)-.5)*.22*strength);
          const edge=half+((noise(x,y,3.5)-.5)*2.8+(noise(x,y,10)-.5)*2)*Math.min(1,width/10)*strength;
          const fade=Math.min(2.4,width*.24),coverage=1-smooth(edge-fade,edge+fade,dist);
          if(coverage<=0){data[k+3]=0;continue;}
          let lum=112;
          if(terrain){const tx=Math.max(0,Math.min(terrain.width-1,Math.floor(x*terrain.width/scene.width))),ty=Math.max(0,Math.min(terrain.height-1,Math.floor(y*terrain.height/scene.height))),j=(ty*terrain.width+tx)*4;lum=terrain.data[j]*.3+terrain.data[j+1]*.59+terrain.data[j+2]*.11;}
          const broad=noise(x,y,20),grain=hash(Math.floor(x*2),Math.floor(y*2)),pebble=noise(x,y,1.4);
          const shade=((broad-.5)*22+(grain-.5)*17+(pebble>.76?15:pebble<.18?-12:0))*strength+(lum-112)*.16;
          const center=1-smooth(half*.35,half,dist),opacity=coverage*(.67+.20*center+.10*broad);
          for(let j=0;j<3;j++)data[k+j]=rgb[j]+shade;data[k+3]=Math.round(255*opacity);
        }
      }
      g.setTransform(1,0,0,1,0,0);g.putImageData(im,0,0);ctx.drawImage(layer,left,top,w,h);
    }
    drawPaths(scene){
      // Paths painted into the terrain still guide navigation, but draw no overlay.
      const visiblePaths=scene.paths.filter(p=>p.render!==false);
      if(!visiblePaths.length){this.pathLayer=null;this.roadTerrain=null;return;}
      const terrainImage=scene.terrain?.day?this.asset(scene.terrain.day):null;
      let key;const home=this.canvas.classList?.contains('ld-map');if(home&&this.pathKeyScene===scene)key=this.pathKey;else{key=JSON.stringify([scene.width,scene.height,scene.depth,scene.paths.map(p=>[p.points,p.width,p.color,p.texture??.7,p.render!==false]),scene.items.map(i=>[i.id,i.type,i.x,i.y,i.width,i.height,i.entrance,i.visit])]);this.pathKeyScene=scene;this.pathKey=key;}
      if(this.pathLayer?.key!==key||this.pathLayer.terrainImage!==terrainImage){
        const scale=Math.min(2,4096/Math.max(scene.width,scene.height),Math.sqrt(12000000/(scene.width*scene.height)));
        const canvas=document.createElement('canvas');canvas.width=Math.ceil(scene.width*scale);canvas.height=Math.ceil(scene.height*scale);const g=canvas.getContext('2d');g.scale(scale,scale);
        const terrain=this.roadTerrainPixels(scene,terrainImage),groups=new Map();
        const renderedPaths=visiblePaths.slice();
        // The animal stops in front of the door; the visible path continues beneath
        // the building sprite, so an artificial grass gap never separates the entrance.
        for(const item of scene.items){
          if(scene.catalog.find(c=>c.id===item.type)?.category!=='building')continue;
          const door=C.doorPoint(scene,item),joined=visiblePaths.find(p=>[p.points[0],p.points.at(-1)].some(q=>Math.hypot(q[0]-door[0],q[1]-door[1])<1));
          if(joined)renderedPaths.push({...joined,points:[door,[item.x,item.y]]});
        }
        for(const p of renderedPaths){const id=JSON.stringify([p.width,p.color,p.texture??.7]);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(p);}
        for(const paths of groups.values())this.paintRoadGroup(g,paths,scene,scale,terrain);
        this.pathLayer={key,canvas,terrainImage};
      }
      const g=this.ctx,n=Math.round(C.weights(this.hour).night*100)/100,cloud=Math.round(this.weather.cloud*100)/100,keyTone=n+'|'+cloud;
      let canvas=this.pathLayer.canvas;
      if(n||cloud){
        if(this.pathLayer.tone!==keyTone){
          const tint=document.createElement('canvas');tint.width=canvas.width;tint.height=canvas.height;
          const c=tint.getContext('2d');c.filter=`brightness(${1-.64*n-.12*cloud}) saturate(${1-.30*n})`;c.drawImage(canvas,0,0);
          this.pathLayer.tinted=tint;this.pathLayer.tone=keyTone;
        }
        canvas=this.pathLayer.tinted;
      }
      g.save();g.imageSmoothingEnabled=true;g.drawImage(canvas,0,0,scene.width,scene.height);g.restore();
    }
    // Ordre d'affichage Cannelle / bâtiments : on regarde où il est par rapport au pied
    // du bâtiment (son emprise au sol), pas seulement par rapport à son point le plus bas.
    // Devant une façade ou à côté du bâtiment, il passe devant ; vraiment derrière, il est caché.
    dogDepth(scene,actor,config){
      let key=this.mealDepth(scene,actor);if(actor.specialMeal)return key;
      const k=C.depthScale(scene,actor.y),half=(config?.size||60)*k*.45;
      for(const it of scene.items){
        const b=C.itemBounds(scene,it);if(actor.x+half<b.x||actor.x-half>b.x+b.width||actor.y<b.y||actor.y-(config?.size||60)*k>b.y+b.height)continue;
        const f=C.footprint(it,scene);if(!f||f.length<3)continue;
        const xs=f.map(p=>p[0]),minX=Math.min(...xs),maxX=Math.max(...xs),cx=actor.x;
        // À côté du bâtiment (hors de ses murs) : aucun mur ne peut le cacher, il passe devant.
        if(cx<minX||cx>maxX){if(actor.y>Math.min(...f.map(p=>p[1]))&&key<=it.y)key=it.y+.01;continue;}
        // bord avant du pied (le plus bas à l'écran) à cette abscisse
        let front=-Infinity;for(let n=0;n<f.length;n++){const p=f[n],q=f[(n+1)%f.length];if((p[0]-cx)*(q[0]-cx)<=0&&p[0]!==q[0]){const u=(cx-p[0])/(q[0]-p[0]);front=Math.max(front,p[1]+(q[1]-p[1])*u);}else if(p[0]===cx)front=Math.max(front,p[1]);}
        if(!Number.isFinite(front))continue;
        if(actor.y>=front-.5){if(key<=it.y)key=it.y+.01;}else if(key>it.y)key=it.y-.01;
      }
      return key;
    }
    // Quand Cannelle mange ou boit, sa tête baissée passe devant l'assiette ou la gamelle.
    mealDepth(scene,actor){const m=actor.specialMeal;if(!m)return actor.y;const plate=scene.items.find(i=>i.id===m.itemId);return plate?Math.max(actor.y,plate.y+.01):actor.y;}
    drawWorldObjects(scene){
      this.drawContactShadows(scene);
      const objects=scene.items.map(i=>i.type==='coin-cannelle'?{y:i.y-i.height*C.depthScale(scene,i.y)*.98,order:-5,draw:()=>this.drawItem(i,scene)}:{y:i.y,order:1,draw:()=>this.drawItem(i,scene)});
      if(this.life){for(const {actor,config} of this.population)if(!actor.carry||(actor.carry.phase==='landing'&&actor.carry.time>=.2))objects.push({y:this.dogDepth(scene,actor,config),order:0,draw:()=>this.drawDog(scene,actor,config)});}else if(this.dog)objects.push({y:this.dog.y,order:0,draw:()=>this.drawDog(scene)});
      // Objets ajoutés par d'autres fichiers (balle…), triés avec Cannelle et les bâtiments.
      if(this.extraObjects)try{for(const o of this.extraObjects(scene)||[])objects.push(o);}catch(_){}
      objects.sort((a,b)=>a.y-b.y||a.order-b.order).forEach(o=>o.draw());
    }
    drawCarried(scene){
      for(const {actor:a,config:c} of this.population){if(!a.carry||(a.carry.phase==='landing'&&a.carry.time>=.2))continue;const g=this.ctx,q=a.carry,scale=C.depthScale(scene,q.scaleY);g.save();g.strokeStyle=q.valid?'#b8f3c4':'#ff817a';g.lineWidth=2/(this.camera.zoom||1);g.beginPath();g.ellipse(a.x,a.y,c.size*.18*scale,c.size*.07*scale,0,0,Math.PI*2);g.stroke();g.translate(0,-q.height*scale);this.drawDog(scene,a,c);g.restore();}
    }
    // Le monde continue de vivre quand on ne le regarde pas (autre onglet du site, autre fenêtre) : simulation sans dessin.
    simuler(dt){
      if(this.disposed)return;this.simAt=performance.now();
      if(this.options.paused?.())return;
      const s=this.getScene();if(!s)return;this.clock+=dt;this.updateWeather(s,dt);this.updateDog(dt,s);
    }
    loop(now){
      if(this.disposed)return;
      // Gating before simulation: elapsed time remains the time since the last rendered frame.
      const interval=1000/60;
      if(this.renderGate!==null&&now-this.renderGate<interval-.1){this.raf=requestAnimationFrame(this.loop);return;}
      this.renderGate=this.renderGate===null?now:this.renderGate+Math.floor((now-this.renderGate+.1)/interval)*interval;
      const dt=Math.min(.05,(now-(this.last||now))/1000);this.last=now;
      // De retour après une absence où rien n'a tourné : on rattrape d'abord le temps perdu (vie-en-fond.js).
      const vf=this.options.vit&&window.CannelleVieEnFond;if(vf&&!document.hidden&&this.simAt&&performance.now()-this.simAt>1000)vf.rattraper();
      if(!document.hidden && (this.options.visible?.()??true) && (this.canvas.getClientRects().length||this.options.background?.())){
        this.lastRenderAt=now;const paused=this.options.paused?.()||!!(vf&&vf.occupe());const step=paused?0:dt;if(!paused)this.clock+=dt;
        const s=this.getScene();this.updateWeather(s,step);this.updateDog(step,s);this.updateFocus(dt,s);this.simAt=performance.now();
        const g=this.ctx;g.setTransform(this.dpr,0,0,this.dpr,0,0);g.fillStyle='#172b28';g.fillRect(0,0,this.w,this.h);
        g.translate(this.camera.x,this.camera.y);g.scale(this.camera.zoom,this.camera.zoom);g.imageSmoothingEnabled=!s.pixelated;
        this.drawTerrainBackdrop(s);
        g.save();g.beginPath();g.rect(0,0,s.width,s.height);g.clip();this.drawTerrain(s,dt);g.restore();
        this.drawMapMargins(s);
        // Les décorations peuvent déborder sur le paysage des côtés : on ne coupe qu'en haut et en bas.
        g.save();g.beginPath();g.rect(-300,0,s.width+600,s.height);g.clip();
        this.drawPaths(s);
        this.drawWorldObjects(s);this.drawEffects(s);g.restore();
        this.drawWeatherField(s);
        g.save();g.beginPath();g.rect(0,0,s.width,s.height);g.clip();this.drawCarried(s);g.restore();this.options.overlay?.(this,s);g.setTransform(this.dpr,0,0,this.dpr,0,0);
      }else if(this.options.vit&&!(vf&&vf.occupe()))this.simuler(dt);
      if(!this.gaitPreloaded){const dog=this.getScene?.()?.dog;if(dog?.sheets){this.gaitPreloaded=true;for(const k of GAIT_SHEETS){const src=dog.sheets[k];if(!src)continue;this.asset(src);try{this.images.get(src)?.im.decode?.().catch(()=>{});}catch(_){}}}}this.trimImages(now);this.raf=requestAnimationFrame(this.loop);
    }
  }
  const drawBuilding=LandRenderer.prototype.drawItem;
  LandRenderer.prototype.drawItem=function(item,scene){drawBuilding.call(this,item,scene);const v=item.visit,a=this.population?.find(p=>p.actor.visit?.itemId===item.id)?.actor;if(!v?.image||!a||a.visit.phase==='inside')return;const im=this.asset(v.image);if(!im)return;const fw=im.naturalWidth/v.frames,frame=Math.min(v.frames-1,Math.floor(a.visit.time*v.fps));this.ctx.drawImage(im,frame*fw,0,fw,im.naturalHeight,item.x-item.width/2,item.y-item.height,item.width,item.height);};
  const drawDepthItem=LandRenderer.prototype.drawItem;
  LandRenderer.prototype.drawItem=function(item,scene){
    const scale=C.depthScale(scene,item.y),g=this.ctx,sources=mapItemSources(scene,item);
    const base=this.asset(sources.base),night=this.asset(sources.night),snow=this.asset(sources.snow);
    const filter=this.itemLighting(scene,!!night);
    const category=scene.catalog.find(c=>c.id===item.type)?.category;
    const softness=category==='building'?Math.max(0,Math.min(1.5,Number(scene.appearance?.buildingSoftness)||0)):0;
    const drawSoft=item=>{const previous=this.buildingSoftness;this.buildingSoftness=softness;try{drawDepthItem.call(this,item,scene);}finally{this.buildingSoftness=previous;}};
    const direct=()=>{g.save();g.translate(item.x,item.y);g.scale(scale,scale);g.translate(-item.x,-item.y);g.filter=filter;try{drawSoft(item);}finally{g.restore();}};
    // Wheel and doors in motion must remain live. Editor previews remain uncached.
    if(!this.canvas.classList?.contains('ld-map')||item.type==='roue'||this.population?.some(p=>p.actor.visit?.itemId===item.id))return direct();
    if(!base&&!night&&!snow){
      // Images en cours de rechargement : on garde l'ancien calque plutôt que de faire disparaître le bâtiment.
      const old=this.buildingCache.get(item.id);
      if(old?.width){g.save();g.filter='none';g.drawImage(old.canvas,item.x-item.width*scale/2-old.padding*item.width/old.width*scale,item.y-item.height*scale-old.padding*item.height/old.height*scale,old.canvas.width*item.width/old.width*scale,old.canvas.height*item.height/old.height*scale);g.restore();}
      return;
    }
    const density=Math.max(.5,Math.min(2,Math.ceil(this.camera.zoom*this.dpr*scale*4)/4));
    const width=Math.max(1,Math.ceil(item.width*density)),height=Math.max(1,Math.ceil(item.height*density));
    const padding=softness?Math.ceil(softness*density*3)+1:0;
    const bytes=(width+padding*2)*(height+padding*2)*4,budget=64*1024*1024;
    if(bytes>budget/4)return direct();
    const n=Number(C.weights(this.hour).night.toFixed(2)),winter=Number(this.weather.winter.toFixed(2));
    // Jamais de calque mis en cache tant que ses images ne sont pas toutes chargées : sinon un bâtiment
    // pouvait rester vide (invisible) jusqu'au prochain changement de lumière, par exemple après la panne.
    if((sources.base&&!base)||(sources.night&&n>0&&!night)||(sources.snow&&winter>0&&!snow))return direct();
    const key=[width,height,item.width,item.height,filter,softness,n,winter,scene.pixelated].join('|');
    let entry=this.buildingCache.get(item.id);
    if(!entry||entry.key!==key||entry.base!==base||entry.night!==night||entry.snow!==snow){
      if(entry){this.buildingCacheBytes-=entry.bytes;this.buildingCache.delete(item.id);}
      // Avoid a cache thrash if a very large town exceeds the budget.
      for(const [id,old] of this.buildingCache){if(this.buildingCacheBytes+bytes<=budget)break;if(performance.now()-old.used>2000){this.buildingCache.delete(id);this.buildingCacheBytes-=old.bytes;}}
      if(this.buildingCacheBytes+bytes>budget)return direct();
      const canvas=document.createElement('canvas');canvas.width=width+padding*2;canvas.height=height+padding*2;
      const c=canvas.getContext('2d');c.translate(padding,padding);c.scale(width/item.width,height/item.height);c.imageSmoothingEnabled=!scene.pixelated;c.filter=filter;
      this.ctx=c;
      try{drawSoft({...item,x:item.width/2,y:item.height});}finally{this.ctx=g;}
      entry={canvas,key,base,night,snow,bytes,used:performance.now(),width,height,padding};this.buildingCache.set(item.id,entry);this.buildingCacheBytes+=bytes;
    }
    entry.used=performance.now();g.save();g.filter='none';g.drawImage(entry.canvas,item.x-item.width*scale/2-padding*item.width/width*scale,item.y-item.height*scale-padding*item.height/height*scale,entry.canvas.width*item.width/width*scale,entry.canvas.height*item.height/height*scale);g.restore();
  };
  LandRenderer.BUILD='accueil-v7';
  LandRenderer.optimizedSource=optimizedSource;
  window.CannelleLandRenderer=LandRenderer;
})();
