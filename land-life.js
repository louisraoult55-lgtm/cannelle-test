/* Vie du monde : météo fictive, usages des lieux et animaux indépendants. */
(function(root){
  'use strict';
  const C=root.CannelleLandCore||(typeof require==='function'?require('./land-core.js'):null);
  const STATES={walk:['Marche',2,6],idle:['Attente',1,1],sit:['Assis',1,1],lie:['Allongé',1,1],sitDown:['S’asseoir',1,6],lieDown:['S’allonger',1,6],sniff:['Renifler sur place',2,6],drink:['Boire',2,6],play:['Appel au jeu · 4 poses de face',4,12],playTail:['Queue joyeuse · 2 poses de face',2,3],shake:['S’ébrouer',2,8],stretch:['S’étirer',6,8],greet:['Saluer',6,8],eat:['Manger',6,8],pet:['Recevoir une caresse',6,8]};
  const TAGS=[['walk','Passage'],['home','Maison / sommeil'],['shelter','Abri contre la pluie'],['water','Point d’eau'],['sniff','Plantes / odeurs'],['rest','Repos / ombre'],['play','Jeux'],['landmark','Lieu à observer'],['beach','Plage / repos extérieur'],['shop','Magasin à visiter'],['casino','Casino à visiter']];
  const LEVELS={
    maison:['Cottage simple','Cottage avec porche couvert','Cottage fleuri avec petit jardin'],
    mairie:['Petite mairie','Mairie avec horloge et parvis','Mairie fleurie avec petit campanile'],
    roue:['Grande roue unique · socle, cercle et nacelles séparés'],
    arcade:['Petite salle rétro','Arcade avec façade animée','Arcade avec auvent et terrasse'],
    kiosque:['Kiosque bleu simple','Kiosque avec auvent','Kiosque avec présentoirs et fleurs'],
    musee:['Petit pavillon à colonnes','Pavillon avec galerie','Musée avec parvis soigné'],
    ecole:['École avec horloge, sans clocher','Clocher avec cloche grise, sans bancs','Cloche dorée et bancs sur le côté'],
    studio:['Petit cinéma','Cinéma avec façade améliorée','Cinéma avec façade de prestige'],
    radio:['Antenne indépendante haute','Antenne renforcée et équipée','Antenne avec plateforme technique'],
    stade:['Petit terrain et gradin','Terrain avec deux gradins','Petit stade avec tribune couverte'],
    boutique:['Boutique SHOP','Boutique avec vitrine et store latéral','Niveau supplémentaire facultatif'],
    casino:['Casino · entrée de la rubrique Jeux']
  };
  const DECOR=[
    ['abri','Abri de promenade','shelter','Cannelle s’y rend quand il pleut ou que l’orage arrive.',120,95,85,35],
    ['fontaine','Fontaine basse','water','Point d’eau pour boire lorsque la soif augmente.',80,65,50,25],
    ['massif','Massif de fleurs','sniff','Pause de reniflement pendant les promenades.',80,60,45,22],
    ['arbre','Arbre feuillu','rest','Repos et récupération d’énergie en journée.',80,100,24,18],
    ['banc','Banc de parc','rest','Pause assise à proximité du banc.',110,60,85,24],
    ['statue','Statue de Cannelle','landmark','Lieu de curiosité et halte au cours d’une promenade.',45,65,28,20],
    ['jouets','Aire de jouets','play','Petite séance de jeu quand Cannelle a de l’énergie.',100,65,60,30],
    ['niche','Niche de repos','home','Destination de sommeil et de repos nocturne.',85,75,55,30],
    ['lampadaire','Lampadaire','none','Décor ; ajouter un halo dans le module Lumières.',40,110,18,16],
    ['haie','Petite haie','none','Décor et obstacle au sol pour organiser les passages.',95,65,78,24],
    ['sapin','Sapin','rest','Ombre et repos à proximité du tronc.',65,110,22,18],
    ['cerisier','Cerisier fleuri','rest','Ombre et repos à proximité du tronc.',80,100,24,18],
    ['palmier','Palmier','rest','Un coin ombragé près de la plage.',65,115,22,18],
    ['roses','Massif de roses','sniff','Cannelle peut venir renifler les fleurs.',55,40,35,18],
    ['bateau','Barque','none','À placer dans une zone Eau. Coque coupée à la ligne de flottaison.',105,65,70,30],
    ['yacht','Yacht','none','À placer dans une zone Eau. Image sans mer intégrée.',165,100,115,42],
    ['poubelle','Poubelle de parc','none','Petit décor placé au bord des allées.',30,46,20,16]
  ].map(([id,name,role,benefit,width,height,footW,footH])=>({id,name,role,benefit,width,height,footW,footH,target:'',category:'decoration',maxLevel:1,levels:['','',''],night:'',nightLevels:['','',''],snowLevels:['','','']}));
  const CASINO={id:'casino',name:'Casino',target:'jeux',category:'building',maxLevel:1,role:'casino',benefit:'Cannelle peut le visiter ; un clic ouvre la rubrique Jeux.',width:150,height:150,footW:90,footH:35,levels:['','',''],night:''};
  const baseDefaults=C.defaults,baseValidate=C.validate;
  function enrichAnimal(a){
    a.playSeconds??=10;a.freedom={enabled:true,pathPreference:75,visitChance:30,homeChance:65,toiletChance:12,...a.freedom};
    a.name??='Cannelle';a.species??='dog';a.personality??='friendly';a.stride??=26;a.acceleration??=55;a.sleepStart??=22;a.sleepEnd??=7;a.social??=true;a.homeNode??='';a.routines??=true;
    for(const [k,[,frames,fps]] of Object.entries(STATES)){a.sheets[k]??='';a.frames[k]??=frames;a.rates[k]??=fps;}
    return a;
  }
  function upgrade(raw){
    const s=C.clone(raw);if(!s||s.schema!=='cannelle-land'||s.version!==1)return s;
    s.lifeVersion??=1;s.animals??=[];for(const z of s.zones||[])z.onlyType??='';for(const e of [...s.lights||[],...s.smokes||[]])e.itemId??='';
    if(s.terrain){s.terrain.snowDay??='';s.terrain.snowNight??='';}
    if(s.weather){Object.assign(s.weather,{strategy:s.weather.strategy??'manual',event:s.weather.event??'none',interval:s.weather.interval??180,storms:s.weather.storms??true,flashes:s.weather.flashes??false,calendar:s.weather.calendar??{enabled:false,start:'2026-12-20',end:'2027-01-05',event:'winter'}});}
    if(Array.isArray(s.catalog)){
      const first=!s.catalogRevision;
      for(const d of [...DECOR,CASINO])if(!s.catalog.some(c=>c.id===d.id))s.catalog.push(C.clone(d));
      for(const c of s.catalog){c.category??=LEVELS[c.id]?'building':'decoration';c.maxLevel??=c.category==='building'?3:1;c.role??=c.id==='maison'?'home':c.id==='stade'?'play':'landmark';c.nightLevels??=['','',''];c.snowLevels??=['','',''];c.benefit??=c.category==='building'?'Accès à la rubrique du site. Les niveaux sont visuels.':'Lieu de promenade.';}
      for(const c of s.catalog){
        c.placement??=['bateau','yacht'].includes(c.id)?'water':'land';
        c.directional??=c.id==='banc';
        for(const key of ['views','nightViews','snowViews'])c[key]??=Object.fromEntries(C.DIRECTIONS.map(d=>[d,'']));
        if(c.id==='roue'){
          c.maxLevel=1;
          // Conserver visible un ancien socle uniquement importé en N2/N3.
          for(const k of ['levels','nightLevels','snowLevels'])if(!c[k][0])c[k][0]=c[k].find(Boolean)||'';
        }
        if(first&&['stade','boutique'].includes(c.id)&&c.maxLevel===3&&!c.levels[2]&&!c.nightLevels[2]&&!c.snowLevels[2]&&!(s.items||[]).some(i=>i.type===c.id&&i.level===3))c.maxLevel=2;
        if(first&&c.id==='studio'&&c.name==='Studio cinéma')c.name='Cinéma';
      }
      s.catalogRevision=1;
    }
    for(const i of s.items||[]){const c=s.catalog?.find(c=>c.id===i.type);i.direction??='s';if(i.type==='roue')i.level=1;if(i.type==='studio'&&i.name==='Studio cinéma')i.name='Cinéma';i.visit={enabled:c?.role!=='none',interior:c?.category==='building',dx:0,dy:i.footH/2+14,stay:35,image:'',frames:1,fps:6,...i.visit};}
    if(s.dog?.sheets&&s.dog?.rates&&s.dog?.frames){enrichAnimal(s.dog);for(const n of s.dog.nodes||[]){n.tag??='walk';n.itemId??='';}}
    for(const a of s.animals||[])if(a?.sheets&&a?.rates&&a?.frames)enrichAnimal(a);
    return s;
  }
  C.defaults=()=>upgrade(baseDefaults());
  C.validate=function(raw){
    const s=baseValidate(upgrade(raw));
    const bad=m=>{throw new Error('Projet invalide : '+m);},num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
    if(s.lifeVersion!==1)bad('version vie du monde');
    for(const k of ['snowDay','snowNight'])if(!C.safeSource(s.terrain[k]))bad('terrain saisonnier');
    const w=s.weather;
    if(!['manual','dynamic'].includes(w.strategy)||!['none','winter','autumn','birthday'].includes(w.event)||!num(w.interval,30,3600)||typeof w.storms!=='boolean'||typeof w.flashes!=='boolean')bad('météo dynamique');
    const calendar=w.calendar,validDate=str=>typeof str==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(str)&&!Number.isNaN(Date.parse(str))&&new Date(str).toISOString().slice(0,10)===str;
    if(!calendar||typeof calendar.enabled!=='boolean'||!validDate(calendar.start)||!validDate(calendar.end)||calendar.start>calendar.end||!['winter','autumn','birthday'].includes(calendar.event))bad('dates de l’événement');
    for(const c of s.catalog){if(!['building','decoration','food'].includes(c.category)||![1,2,3].includes(c.maxLevel)||!['none',...TAGS.map(t=>t[0])].includes(c.role)||typeof c.benefit!=='string'||c.benefit.length>1000)bad('usage du décor');for(const k of ['nightLevels','snowLevels'])if(!Array.isArray(c[k])||c[k].length!==3||!c[k].every(C.safeSource))bad('variantes des niveaux');
      if(!['land','water'].includes(c.placement)||typeof c.directional!=='boolean'||(c.directional&&(c.category!=='decoration'||c.maxLevel!==1)))bad('placement ou orientations du décor');
      for(const k of ['views','nightViews','snowViews'])if(!c[k]||typeof c[k]!=='object'||Array.isArray(c[k])||Object.keys(c[k]).some(d=>!C.DIRECTIONS.includes(d))||!C.DIRECTIONS.every(d=>C.safeSource(c[k][d])))bad('images par orientation');
    }
    for(const z of s.zones)if(typeof z.onlyType!=='string'||(z.onlyType&&!s.catalog.some(c=>c.id===z.onlyType)))bad('type de zone réservé');
    for(const e of [...s.lights,...s.smokes])if(typeof e.itemId!=='string'||(e.itemId&&!s.items.some(i=>i.id===e.itemId)))bad('effet attaché');
    for(const i of s.items){if(i.level>s.catalog.find(c=>c.id===i.type).maxLevel)bad('niveau non disponible');if(!C.DIRECTIONS.includes(i.direction))bad('orientation du décor');}
    for(const i of s.items){const v=i.visit;if(!v||typeof v.enabled!=='boolean'||typeof v.interior!=='boolean'||!num(v.dx,-2000,2000)||!num(v.dy,-2000,2000)||!num(v.stay,5,300)||!C.safeSource(v.image)||!Number.isInteger(v.frames)||!num(v.frames,1,32)||!num(v.fps,1,30))bad('entrée du bâtiment');}
    for(const n of s.dog.nodes)if(!TAGS.some(t=>t[0]===n.tag)||typeof n.itemId!=='string'||(n.itemId&&!s.items.some(i=>i.id===n.itemId)))bad('usage de la destination');
    if(!Array.isArray(s.animals)||s.animals.length>12||new Set(s.animals.map(a=>a.id)).size!==s.animals.length)bad('liste des animaux');
    for(const a of [s.dog,...s.animals]){
      if(typeof a.name!=='string'||!a.name||a.name.length>100||!['dog','cat','rabbit','fox'].includes(a.species)||!['friendly','shy','independent'].includes(a.personality)||typeof a.social!=='boolean'||typeof a.routines!=='boolean'||!num(a.stride,2,200)||!num(a.acceleration,5,300)||!num(a.sleepStart,0,23.99)||!num(a.sleepEnd,0,23.99)||typeof a.homeNode!=='string')bad('profil animal');
      const f=a.freedom;if(typeof f.enabled!=='boolean'||!['pathPreference','visitChance','homeChance','toiletChance'].every(k=>num(f[k],0,100)))bad('promenade libre');
      if(!num(a.playSeconds,10,60))bad('durée de jeu (10 à 60 s)');
      for(const k of Object.keys(STATES))if(!C.safeSource(a.sheets?.[k])||!Number.isInteger(a.frames?.[k])||!num(a.frames[k],1,32)||!num(a.rates?.[k],1,30))bad('animation '+k);
      if(a!==s.dog){if(typeof a.id!=='string'||['cannelle','__proto__','constructor','prototype',''].includes(a.id))bad('identifiant animal');baseValidate({...s,dog:{...a,nodes:s.dog.nodes,edges:s.dog.edges}});}
    }
    return s;
  };
  function newAnimal(id){const a=enrichAnimal(C.clone(baseDefaults().dog));delete a.nodes;delete a.edges;return {...a,id,name:'Nouvel animal',enabled:false,size:48};}
  function syncAttached(scene,previous){
    C.syncPathAttachments(scene,previous);
    const removed=new Set();
    for(const n of scene.dog.nodes){if(!n.itemId)continue;const i=scene.items.find(i=>i.id===n.itemId),old=previous.items.find(i=>i.id===n.itemId);if(!i){removed.add(n.id);continue;}if(old){n.x+=i.x-old.x;n.y+=i.y-old.y;}const cat=scene.catalog.find(c=>c.id===i.type),before=previous.catalog.find(c=>c.id===i.type);if(cat&&before&&cat.role!==before.role)n.tag=cat.role==='none'?'walk':cat.role;}
    for(const cfg of [scene.dog,...scene.animals||[]])if(cfg.homeNode&&!scene.dog.nodes.some(n=>n.id===cfg.homeNode&&!removed.has(n.id)))cfg.homeNode='';
    for(const key of ['lights','smokes']){scene[key]=scene[key].filter(e=>!e.itemId||scene.items.some(i=>i.id===e.itemId));for(const e of scene[key])if(e.itemId){const i=scene.items.find(i=>i.id===e.itemId),old=previous.items.find(i=>i.id===e.itemId);if(old){e.x+=i.x-old.x;e.y+=i.y-old.y;}}}
    scene.dog.nodes=scene.dog.nodes.filter(n=>!removed.has(n.id));scene.dog.edges=scene.dog.edges.filter(e=>!removed.has(e.a)&&!removed.has(e.b));
  }
  function eventAt(scene,date=new Date()){
    const w=scene.weather,c=w.calendar;
    const key=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
    return c?.enabled&&key>=c.start&&key<=c.end?c.event:w.event;
  }
  function weatherAt(scene,elapsed,date=new Date()){
    const w=scene.weather,event=eventAt(scene,date),slot=Math.floor(elapsed/w.interval);
    const sequence=event==='winter'?['cloudy','snow','snow','clear','fog','snow']:event==='autumn'?['cloudy','rain','fog','clear','rain','cloudy']:['clear','cloudy','rain','cloudy','clear','storm','cloudy','clear'];
    let mode=w.strategy==='dynamic'?sequence[((slot%sequence.length)+sequence.length)%sequence.length]:w.mode;
    if(mode==='storm'&&!w.storms)mode='rain';
    const intense=mode==='storm'?Math.max(.7,w.intensity):w.intensity;
    return {mode,event,rain:['rain','storm'].includes(mode)?intense:0,snow:mode==='snow'?intense:0,fog:mode==='fog'?intense:0,cloud:['cloudy','rain','storm','snow','fog'].includes(mode)?(mode==='storm'?.9:.65):0,winter:event==='winter'?1:0,storm:mode==='storm'?1:0,wind:w.wind};
  }
  const isNight=(h,a)=>a.sleepStart>a.sleepEnd?h>=a.sleepStart||h<a.sleepEnd:h>=a.sleepStart&&h<a.sleepEnd;
  const rowTo=(dx,dy)=>(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+14)%8;
  const WET=w=>w.rain>.12||w.snow>.3;
  // Navigation is derived from terrain limits and obstacles, never saved as drawn routes.
  const navCache=new WeakMap();
  function pathDistance(scene,p){let best=Infinity;for(const path of scene.paths)for(let i=1;i<path.points.length;i++){const a=path.points[i-1],b=path.points[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));best=Math.min(best,Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)-path.width/2);}return best;}
  function freeClear(scene,a,b){return [[0,0],[-5,0],[5,0],[0,-5],[0,5]].every(([x,y])=>C.walkable(scene,[a[0]+x,a[1]+y],[b[0]+x,b[1]+y]));}
  function navigation(scene){if(navCache.has(scene))return navCache.get(scene);const step=Math.max(24,Math.sqrt(scene.width*scene.height/3500)),cols=Math.ceil(scene.width/step),rows=Math.ceil(scene.height/step),cells=[];
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const p=[(x+.5)*step,(y+.5)*step];cells.push(freeClear(scene,p,p)?{p,x,y,road:pathDistance(scene,p)<=step*.55}:null);}
    const nav={cells,cols,rows,step,edges:new Map()};navCache.set(scene,nav);return nav;
  }
  // Follow drawn centerlines exactly instead of alternating neighboring grid cells.
  const roadCache=new WeakMap();
  function projectRoad(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return [a[0]+t*dx,a[1]+t*dy];}
  function roadSegments(scene){
    if(roadCache.has(scene))return roadCache.get(scene);const segments=[];
    for(const path of scene.paths)for(let i=1;i<path.points.length;i++){const a=path.points[i-1],b=path.points[i];if(Math.hypot(b[0]-a[0],b[1]-a[1])>.001)segments.push({a,b,points:[a,b]});}
    if(segments.length>1500){roadCache.set(scene,[]);return [];}
    const cross=(x,y)=>x[0]*y[1]-x[1]*y[0];
    for(let i=0;i<segments.length;i++)for(let j=i+1;j<segments.length;j++){
      const a=segments[i],b=segments[j],r=[a.b[0]-a.a[0],a.b[1]-a.a[1]],v=[b.b[0]-b.a[0],b.b[1]-b.a[1]],delta=[b.a[0]-a.a[0],b.a[1]-a.a[1]],den=cross(r,v);
      if(Math.abs(den)>.0001){const t=cross(delta,v)/den,u=cross(delta,r)/den;if(t>=0&&t<=1&&u>=0&&u<=1){const p=[a.a[0]+t*r[0],a.a[1]+t*r[1]];a.points.push(p);b.points.push(p);}}
      else for(const [from,to] of [[a,b],[b,a]])for(const p of [from.a,from.b]){const q=projectRoad(p,to.a,to.b);if(Math.hypot(q[0]-p[0],q[1]-p[1])<.001)to.points.push(p);}
    }roadCache.set(scene,segments);return segments;
  }
  function roadPath(scene,start,end){
    const segments=roadSegments(scene).map(s=>({...s,points:[...s.points]}));if(!segments.length)return null;
    const nodes=[],edges=[],keys=new Map(),add=p=>{const key=p.map(v=>v.toFixed(4)).join(',');if(!keys.has(key)){keys.set(key,nodes.length);nodes.push(p);edges.push([]);}return keys.get(key);},link=(i,j,cost,road)=>{if(i!==j){edges[i].push({i:j,cost,road});edges[j].push({i,cost,road});}};
    const first=add(start),last=add(end);
    for(const [p,id] of [[start,first],[end,last]]){
      const nearest=segments.map(s=>{const q=projectRoad(p,s.a,s.b);return {s,q,d:Math.hypot(q[0]-p[0],q[1]-p[1])};}).sort((a,b)=>a.d-b.d).filter(v=>freeClear(scene,p,v.q)).slice(0,4);
      for(const v of nearest){v.s.points.push(v.q);link(id,add(v.q),v.d,false);}
    }
    for(const s of segments){s.points.sort((a,b)=>Math.hypot(a[0]-s.a[0],a[1]-s.a[1])-Math.hypot(b[0]-s.a[0],b[1]-s.a[1]));for(let k=1;k<s.points.length;k++){const a=s.points[k-1],b=s.points[k];if(freeClear(scene,a,b))link(add(a),add(b),Math.hypot(b[0]-a[0],b[1]-a[1])*.45,true);}}
    const costs=new Map([[first,0]]),prev=new Map(),open=[{i:first,cost:0}],closed=new Set();
    while(open.length){open.sort((a,b)=>b.cost-a.cost);const v=open.pop();if(closed.has(v.i))continue;if(v.i===last)break;closed.add(v.i);for(const e of edges[v.i]){const cost=v.cost+e.cost;if(cost<(costs.get(e.i)??Infinity)){costs.set(e.i,cost);prev.set(e.i,{i:v.i,road:e.road});open.push({i:e.i,cost});}}}
    if(!costs.has(last))return null;const result=[];let i=last,usedRoad=false;while(i!==first){result.unshift(nodes[i]);const p=prev.get(i);if(!p)return null;usedRoad||=p.road;i=p.i;}if(!usedRoad)return null;
    const out=[];for(let k=0;k<result.length;k++){const a=out.at(-1)||start,b=result[k],c=result[k+1];if(Math.hypot(b[0]-a[0],b[1]-a[1])<.001)continue;if(c&&Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))<.001&&(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])>=0)continue;out.push(b);}return out;
  }

  // Les ponts : quand un trajet passe sur un pont, Cannelle suit toujours le même tracé,
  // au milieu du tablier, en épousant la courbe de l'arche (et non plus un trajet au hasard).
  // Tablier relevé sur le terrain ; le décalage met ses pattes au milieu, entre les parapets,
  // tout en restant dans les zones autorisées de l'atelier.
  const BRIDGE_DECKS={
    'Pont amont':{shift:8,points:[[452,394],[468,389],[490,385],[515,382.5],[540,381],[565,382],[590,383.5],[608,386],[622,391]]},
    'Pont aval':{shift:14,points:[[722,588],[740,581],[765,576],[795,572],[825,570],[850,569.5],[875,570],[905,572.5],[930,576],[948,585]]}
  };
  function deckOf(name){const d=BRIDGE_DECKS[name];return d?d.points.map(([x,y],i,all)=>[x,y+(i===0||i===all.length-1?Math.min(d.shift,6):d.shift)]):null;}
  function snapBridges(scene,start,route){
    let pts=[start,...route];
    for(const name of Object.keys(BRIDGE_DECKS)){
      const deck=deckOf(name),x0=deck[0][0],x1=deck.at(-1)[0];
      const yAt=x=>{for(let k=1;k<deck.length;k++)if(x<=deck[k][0]){const a=deck[k-1],b=deck[k],u=(x-a[0])/(b[0]-a[0]||1);return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,u));}return deck.at(-1)[1];};
      const inBand=p=>p[0]>=x0-6&&p[0]<=x1+6&&Math.abs(p[1]-yAt(Math.max(x0,Math.min(x1,p[0]))))<34;
      const idx=pts.map((p,i)=>inBand(p)?i:-1).filter(i=>i>=0);
      if(!idx.length)continue;
      const i0=idx[0],i1=idx.at(-1),west=pts[i0][0]<pts[i1][0];
      // Seulement une vraie traversée (d'une rive à l'autre), pas un passage au bord.
      const cross=pts.slice(i0,i1+1),minX=Math.min(...cross.map(p=>p[0])),maxX=Math.max(...cross.map(p=>p[0]));
      if(maxX-minX<(x1-x0)*.7)continue;
      const path=west?deck.slice():deck.slice().reverse();
      // On garde le point de départ et ce qui est avant / après le pont.
      const head=pts.slice(0,i0),tail=pts.slice(i1+1);
      if(i0===0)head.push(pts[0]);
      const joined=[...head,...path,...tail];
      const ok=joined.every((p,i)=>i===0||C.walkable(scene,joined[i-1],p));
      if(ok)pts=joined;
    }
    return pts.slice(1);
  }
  function freePath(scene,start,end,preferRoad=false){const r=freePathRaw(scene,start,end,preferRoad);if(!r||!r.length)return r;try{return snapBridges(scene,start,r);}catch(e){return r;}}
  function freePathRaw(scene,start,end,preferRoad=false){if(!freeClear(scene,end,end))return null;if(preferRoad){const road=roadPath(scene,start,end);if(road)return road;}if(!preferRoad&&freeClear(scene,start,end))return [end];const nav=navigation(scene),{cells,cols,rows}=nav;
    const nearest=p=>cells.map((c,i)=>c?{i,d:Math.hypot(c.p[0]-p[0],c.p[1]-p[1])}:null).filter(Boolean).sort((a,b)=>a.d-b.d).slice(0,32).find(v=>freeClear(scene,p,cells[v.i].p))?.i;
    const first=nearest(start),last=nearest(end);if(first===undefined||last===undefined)return roadPath(scene,start,end);
    const costs=new Map([[first,0]]),prev=new Map(),open=[{i:first,f:0}],closed=new Set();let found=false;
    while(open.length){open.sort((a,b)=>b.f-a.f);const {i}=open.pop();if(closed.has(i))continue;if(i===last){found=true;break;}closed.add(i);const cell=cells[i];
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const x=cell.x+dx,y=cell.y+dy;if(x<0||y<0||x>=cols||y>=rows)continue;const j=y*cols+x,n=cells[j];if(!n||closed.has(j))continue;const key=Math.min(i,j)+':'+Math.max(i,j);if(!nav.edges.has(key))nav.edges.set(key,freeClear(scene,cell.p,n.p));if(!nav.edges.get(key))continue;const cost=costs.get(i)+Math.hypot(dx,dy)*nav.step*(preferRoad&&n.road?.45:1);if(cost>=(costs.get(j)??Infinity))continue;costs.set(j,cost);prev.set(j,i);open.push({i:j,f:cost+Math.hypot(n.p[0]-end[0],n.p[1]-end[1])*(preferRoad?.45:1)});}}
    if(!found)return roadPath(scene,start,end);const path=[end];let i=last;while(i!==first){path.unshift(cells[i].p);i=prev.get(i);if(i===undefined)return null;}path.unshift(cells[first].p);
    // Only remove straight grid runs. Keep road preference and obstacle detours.
    const out=[];for(let k=0;k<path.length;k++){const a=out.at(-1)||start,b=path[k],c=path[k+1];if(c&&Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))<.001&&freeClear(scene,a,c))continue;out.push(b);}return out;
  }
  function places(scene){const out=scene.dog.nodes.filter(n=>n.tag!=='walk'&&!n.itemId).map(n=>({...n,placeKey:n.id}));for(const item of scene.items){const cat=scene.catalog.find(c=>c.id===item.type),v=item.visit||{},role=v.role||cat?.role||'landmark';if(v.enabled===false||role==='none')continue;const [x,y]=C.doorPoint(scene,item);out.push({id:'place-'+item.id,placeKey:item.id,itemId:item.id,name:item.name,x,y,tag:role,pose:['home','rest','beach'].includes(role)?'lie':'idle',pause:6,interior:v.interior??cat?.category==='building',stay:v.stay||35});}return out.filter(n=>freeClear(scene,[n.x,n.y],[n.x,n.y]));}
  function freeScene(scene,a){const nodes=a.freeNodes||[];return {...scene,_freeBase:scene,_freeActor:a,dog:{...scene.dog,nodes,edges:[]}};}
  function chooseFree(life,runtime,cfg,a,hour,weather){const scene=runtime._freeBase,wet=WET(weather),night=isNight(hour,cfg),f=cfg.freedom,ps=places(scene),clock=a.behaviorTime||0;let candidates=[];
    const add=(p,weight,reason,pose=p.tag==='sniff'?'sniff':p.tag==='play'&&!p.interior?'play':p.tag==='rest'?'sit':'idle')=>{const cooldown=(a.placeCooldowns?.[p.placeKey]||0)>clock,urgent=wet||(night&&p.tag==='home');if(cooldown&&!urgent)return;const repeat=!urgent&&(a.recentPlaces||[]).includes(p.placeKey)?.2:1;candidates.push({p,weight:weight*repeat,reason,pose});};
    // Les bâtiments gardent toujours la même part des sorties, même quand on ajoute beaucoup de décorations.
    const nIn=Math.max(1,ps.filter(p=>p.interior).length),nOut=Math.max(1,ps.filter(p=>!p.interior).length);
    if(cfg.routines){for(const p of ps){if(wet){if(['home','shelter'].includes(p.tag))add(p,1000/(1+Math.hypot(p.x-a.x,p.y-a.y)/200),'Court se mettre à l’abri','sit');continue;}if(night&&['home','rest','beach'].includes(p.tag))add(p,p.tag==='home'?f.homeChance:Math.max(1,100-f.homeChance),'Cherche un endroit pour dormir','lie');/* Cannelle ne boit plus toute seule : seulement quand on lui pose une gamelle d’eau. */else if(a.energy<35&&['home','rest','beach'].includes(p.tag))add(p,80,'Va se reposer','lie');else add(p,p.interior?f.visitChance*.75/nIn:f.visitChance*.25/nOut,p.interior?'Va visiter '+p.name:'Explore '+p.name);}}
    const nightRest=cfg.routines&&night&&(a.energy<40||life.random()<(a.goal?.pose==='lie'?.4:.65));
    const cells=navigation(scene).cells.filter(Boolean);let toilet=cfg.routines&&!wet&&!night&&clock>(a.nextToilet??120)&&life.random()<f.toiletChance/100;
    for(let k=0;k<12&&cells.length;k++){const p=cells[Math.floor(life.random()*cells.length)].p;if(Math.hypot(a.x-p[0],a.y-p[1])<45)continue;if(toilet&&(pathDistance(scene,p)<30||ps.some(n=>Math.hypot(n.x-p[0],n.y-p[1])<75)))continue;
      const n={id:'wander',name:toilet?'Coin tranquille':'Prairie',x:p[0],y:p[1],tag:toilet?'toilet':nightRest?'rest':'walk',pose:nightRest?'lie':'idle',pause:5+life.random()*6,placeKey:'field-'+Math.round(p[0]/100)+'-'+Math.round(p[1]/100)};
      candidates.push({p:n,weight:wet&&ps.some(n=>['home','shelter'].includes(n.tag))?0:night?8:Math.max(1,100-f.visitChance)/12,reason:toilet?'Cherche un coin à l’écart':nightRest?'Se repose dehors':'Explore librement',pose:n.pose});}
    if(!wet&&a.thirst>75&&candidates.some(c=>c.p.tag==='water')){candidates=candidates.filter(c=>c.p.tag==='water');toilet=false;}
    else if(!wet&&night&&candidates.some(c=>c.p.tag==='home')&&life.random()<f.homeChance/100){candidates=candidates.filter(c=>c.p.tag==='home');toilet=false;}
    if(toilet)candidates=candidates.filter(c=>c.p.tag==='toilet');
    for(let attempts=0;attempts<8&&candidates.length;attempts++){const total=candidates.reduce((n,c)=>n+c.weight,0);if(!total)break;let roll=life.random()*total,index=candidates.length-1;for(let i=0;i<candidates.length;i++){roll-=candidates[i].weight;if(roll<=0){index=i;break;}}const c=candidates.splice(index,1)[0],route=freePath(scene,[a.x,a.y],[c.p.x,c.p.y],!toilet&&life.random()<f.pathPreference/100);if(!route)continue;
      const start={id:a.id+'-here',x:a.x,y:a.y,tag:a.location?.tag||'walk',pose:a.pose,pause:0};const nodes=[start,...route.map(([x,y],i)=>({id:a.id+'-step-'+i,name:c.p.name,x,y,tag:'walk',pose:'idle',pause:0}))];Object.assign(nodes.at(-1),c.p,{id:nodes.at(-1).id});a.node=start.id;a.freeNodes=nodes;runtime.dog.nodes=nodes;a.urgentFree=wet&&['home','shelter'].includes(c.p.tag);a.freeGoal=c.p;return {node:nodes.at(-1),route:nodes.slice(1).map(n=>n.id),pose:c.pose,reason:c.reason};}
    return null;
  }
  class Life {
    constructor(random=Math.random){this.random=random;this.actors=new Map();this.clock=0;this.routeCache=new Map();this.routeScene=null;}
    reset(){this.actors.clear();this.routeCache.clear();}
    profiles(scene){return [{...scene.dog,id:'cannelle'},...scene.animals];}
    spawn(scene,cfg,index){
      let nodes=scene.dog.nodes.filter(n=>C.walkable(scene,[n.x,n.y],[n.x,n.y]));
      if(cfg.freedom?.enabled){const home=nodes.find(n=>n.id===cfg.homeNode&&freeClear(scene,[n.x,n.y],[n.x,n.y]));const cells=home?[]:navigation(scene).cells.filter(Boolean);const p=home?[home.x,home.y]:cells[Math.floor(this.random()*cells.length)]?.p;nodes=home?[home]:p?[{id:cfg.id+'-spawn',x:p[0],y:p[1],tag:'walk',pose:'idle',pause:1}]:[];}
      const n=nodes.find(n=>n.id===cfg.homeNode)||nodes[index%Math.max(1,nodes.length)];if(!n)return null;
      return {freeNodes:cfg.freedom?.enabled?[n]:null,id:cfg.id,name:cfg.name,x:n.x,y:n.y,node:n.id,route:[],row:0,state:'idle',elapsed:0,wait:1,pose:'idle',stage:'rest',speed:0,phase:0,thirst:20,energy:85,recent:[],greetCooldown:0,wet:false,activity:'Observe les alentours',turnTimer:0,yieldTime:0,goal:null,pendingReplan:false};
    }
    choose(scene,cfg,a,hour,weather){
      if(scene._freeBase)return chooseFree(this,scene,cfg,a,hour,weather);
      const options=[];const wet=WET(weather),night=isNight(hour,cfg);if(this.routeScene!==scene){this.routeCache.clear();this.routeScene=scene;}if(!this.routeCache.has(a.node)){this.routeCache.set(a.node,C.routes(scene,a.node));if(this.routeCache.size>32)this.routeCache.delete(this.routeCache.keys().next().value);}const routes=this.routeCache.get(a.node);
      for(const n of scene.dog.nodes){const r=routes.get(n.id)||[];if(!r.length||!C.walkable(scene,[n.x,n.y],[n.x,n.y]))continue;
        let score=this.random()*3-(a.recent.includes(n.id)?2:0),pose=n.pose,reason='Se promène';
        if(cfg.routines){
          if(wet&&['shelter','home'].includes(n.tag)){score+=1000;pose='sit';reason='Se met à l’abri';}
          else if(night&&n.tag==='home'){score+=800;pose='lie';reason='Va dormir';}
          else if(a.hunger>70&&n.tag==='home'){score+=45;pose='sit';reason='Attend un repas à la maison';}
          else if(a.joy<40&&a.energy>40&&n.tag==='play'&&!wet&&!night){score+=35;pose='play';reason='A envie de jouer';}
          else if(a.energy<40&&['rest','home'].includes(n.tag)){score+=60;pose='lie';reason='Se repose';}
          else if(n.tag==='sniff'&&!wet){score+=4;pose='sniff';reason='Explore les odeurs';}
          else if(n.tag==='play'&&a.energy>60&&!wet&&!night){score+=3;pose='play';reason='Va jouer';}
          else if(n.tag==='landmark'){score+=1;pose='sit';reason='Observe un lieu';}
          else if(n.tag==='rest'&&!wet){score+=1;pose='sit';reason='Fait une pause';}
          if(cfg.homeNode===n.id&&night)score+=10;
          if(cfg.personality==='shy')for(const other of this.actors.values())if(other.id!==a.id&&Math.hypot(n.x-other.x,n.y-other.y)<70)score-=20;
        }
        if(n.id===a.node){if(!(wet&&['shelter','home'].includes(n.tag))&&!(night&&n.tag==='home')&&!(a.thirst>50&&n.tag==='water')&&!(a.energy<40&&['rest','home'].includes(n.tag)))score-=50;}
        options.push({node:n,route:r.slice(1),pose,reason,score});
      }
      return options.sort((a,b)=>b.score-a.score)[0]||null;
    }
    arrive(a,cfg,node,weather){
      if(cfg.freedom?.enabled&&node.placeKey){a.location=node;a.recentPlaces=[...(a.recentPlaces||[]),node.placeKey].slice(-5);a.placeCooldowns??={};a.placeCooldowns[node.placeKey]=(a.behaviorTime||0)+90;}a.urgentFree=false;
      let nextPose=a.goal?.pose||node.pose;
      // Location preferences select a destination; optional gestures use the shared scheduler.
      const placeRoutine=cfg.routinePlan&&['play','sniff'].includes(nextPose)?nextPose:null;
      if(placeRoutine)nextPose='idle';
      const clock=a.behaviorTime||0,night=isNight(a.worldHour??12,cfg),safe=!WET(weather)||['home','shelter'].includes(node.tag);
      // Ordinary route points also support spontaneous rests, without a house.
      if(!cfg.routinePlan&&cfg.routines&&safe&&nextPose==='idle'&&clock>=(a.nextNaturalRest??15)){
        const options=['sit','lie'].filter(k=>cfg.sheets[k]&&(!cfg.availableRows?.[k]||cfg.availableRows[k].length));
        if(options.length){nextPose=night&&options.includes('lie')?'lie':options.length>1?(a.lastNaturalRest==='sit'?'lie':a.lastNaturalRest==='lie'?'sit':this.random()<.65?'sit':'lie'):options[0];a.lastNaturalRest=nextPose;a.naturalRest=true;a.nextNaturalRest=clock+(night?65:35)+this.random()*30;a.goal={...a.goal,pose:nextPose,reason:night&&nextPose==='lie'?'Se couche pour dormir':nextPose==='sit'?'S’assoit pour observer':'S’allonge un moment'};}
      }
      const settled=a.stage==='rest'&&a.state===nextPose;
      a.pose=nextPose;a.activity=a.goal?.reason||'Fait une pause';a.wait=Math.max(node.pause, a.pose==='drink'?8:a.pose==='lie'?20:a.pose==='play'?8:5);a.elapsed=0;a.speed=0;a.stage='rest';a.state=a.pose;
      if(a.naturalRest){a.wait=Math.max(a.wait,(night&&a.pose==='lie'?30:10)+this.random()*10);a.naturalRest=false;}
      if(a.pose==='play'){a.row=0;a.wait=C.playDuration(cfg);a.activity='A envie de jouer avec toi';}
      a.recent.push(node.id);if(a.recent.length>3)a.recent.shift();
      const trans=settled?null:a.pose==='sit'?'sitDown':a.pose==='lie'?'lieDown':null;
      if(trans&&cfg.sheets[trans]){a.state=trans;a.stage='down';}
      const restRows=cfg.availableRows?.[a.pose]||[0,1,2,3,4,5,6,7];
      const sleepingRows=night&&a.pose==='lie'&&cfg.sheets.sleep?restRows.filter(row=>!cfg.availableRows?.sleep||cfg.availableRows.sleep.includes(row)):[];
      const available=sleepingRows.length?sleepingRows:restRows;
      if(['sit','lie'].includes(a.pose)&&available.length&&!available.includes(a.row)){
const target=available.slice().sort((x,y)=>Math.min((x-a.row+8)%8,(a.row-x+8)%8)-Math.min((y-a.row+8)%8,(a.row-y+8)%8))[0];
        a.restOrientation={row:target,stage:a.stage,state:a.state};a.stage='orientRest';a.state='idle';
      }
      if(cfg.freedom?.enabled&&node.interior&&node.itemId&&!a.attention){a.visit={itemId:node.itemId,name:node.name,phase:'enter',time:0,duration:(node.stay||35)*(0.7+this.random()*.6)};a.state=a.pose='idle';a.stage='rest';}
      if(cfg.freedom?.enabled&&node.tag==='toilet'){a.nextToilet=(a.behaviorTime||0)+180+this.random()*180;const care=root.CannelleCare,choice=care?.drawRoutine(this,cfg,a,['toilet'],a.worldHour??12,weather);if(choice)care.startRoutine(this,cfg,a,choice);}
      if(placeRoutine&&!node.interior&&!WET(weather)&&root.CannelleCare?.has(cfg,placeRoutine,0))root.CannelleCare.startRoutine(this,cfg,a,{key:placeRoutine,probability:1});
      if(a.wet&&['shelter','home'].includes(node.tag)&&(!cfg.routinePlan?cfg.sheets.shake:this.routineEvent?.(cfg,a,'shake',a.worldHour??12,weather))){a.state='shake';a.stage='action';a.afterAction=trans&&cfg.sheets[trans]?trans:a.pose;a.resume=trans&&cfg.sheets[trans]?'down':'rest';a.wet=false;}
    }
    // En sortant, Cannelle réapparaît un peu devant la porte (et plus collé au mur),
    // seulement si cet endroit est libre.
    stepOut(scene,a,v){
      const base=scene._freeBase||scene,item=base.items.find(i=>i.id===v.itemId);if(!item)return;
      const f=C.footprint(item,base);if(!f?.length)return;
      const cx=f.reduce((n,p)=>n+p[0],0)/f.length,cy=f.reduce((n,p)=>n+p[1],0)/f.length;
      let dx=a.x-cx,dy=a.y-cy;const L=Math.hypot(dx,dy)||1;dx=dx/L*.45;dy=Math.max(.75,dy/L);{const m=Math.hypot(dx,dy);dx/=m;dy/=m;}
      const k=C.depthScale(base,a.y);
      for(const d of [22,18,14,10,6]){const p=[a.x+dx*d*k,a.y+dy*d*k];if(freeClear(base,[a.x,a.y],p)&&C.walkable(scene,[a.x,a.y],p)){a.x=p[0];a.y=p[1];return;}}
    }
    stepActor(scene,cfg,a,dt,hour,weather){
      if(a.visit){const v=a.visit,tag=a.location?.tag,stay=cfg.routines&&((tag==='home'&&isNight(hour,cfg))||(['home','shelter'].includes(tag)&&WET(weather)));a.activity=(v.phase==='inside'?'Dans ':v.phase==='enter'?'Entre dans ':'Sort de ')+v.name;if(v.phase==='inside'&&v.statut)a.activity=v.statut;v.time+=dt;if(v.phase==='enter'&&v.time>=.8){v.phase='inside';v.time=0;}else if(v.phase==='inside'&&v.time>=v.duration&&!stay){v.phase='exit';v.time=0;this.stepOut?.(scene,a,v);}else if(v.phase==='exit'&&v.time>=.8){delete a.visit;a.wait=2;a.state=a.pose='idle';a.elapsed=0;}a.energy=Math.min(100,a.energy+dt*.4);return;}
      if(a.attention){this.stepAttention?.(a,cfg,dt);return;}
      a.worldHour=hour;a.behaviorTime=(a.behaviorTime||0)+dt;
      a.elapsed+=dt;a.greetCooldown=Math.max(0,a.greetCooldown-dt);a.thirst=Math.min(100,a.thirst+dt*.002);a.turnTimer=Math.max(0,a.turnTimer-dt);
      const current=scene.dog.nodes.find(n=>n.id===a.node);if(!current)return;
      if(WET(weather)&&!['shelter','home'].includes(current.tag))a.wet=true;
      if(a.stage==='rest'&&a.state==='drink'){a.thirst=Math.max(0,a.thirst-dt*8);}
      if(a.stage==='rest'&&['lie','sit'].includes(a.state))a.energy=Math.min(100,a.energy+dt*.9);
      if(a.stage==='rest'&&a.state==='play'){
        a.row=0;a.wait=Math.max(0,C.playDuration(cfg)-a.elapsed);
        if(a.elapsed>=C.playDuration(cfg)){a.state='idle';a.pose='idle';a.elapsed=0;a.wait=.4;a.activity='Reprend sa promenade';return;}
        a.activity=a.elapsed<3?'A envie de jouer avec toi':'Attend que tu joues avec lui';
        a.energy=Math.max(0,a.energy-dt*.8);if(Number.isFinite(a.joy))a.joy=Math.min(100,a.joy+dt);return;}
      if(a.stage==='orientRest'){
        const r=a.restOrientation;if(!r){a.stage='rest';return;}
        if(a.row!==r.row){if(a.turnTimer===0){const diff=(r.row-a.row+8)%8;a.row=(a.row+(diff<=4?1:7))%8;a.turnTimer=.12;}return;}
        a.stage=r.stage;a.state=r.state;a.elapsed=0;delete a.restOrientation;return;
      }
      if(a.stage==='down'||a.stage==='up'||a.stage==='action'){
        if(a.elapsed>=C.animationDuration(cfg,a.state)){const previous=a.stage;a.elapsed=0;
          if(previous==='up'&&a.wakeStretch&&(cfg.sheets.stretch||cfg.routinePlan)&&(!cfg.routinePlan||this.routineEvent?.(cfg,a,'stretch',hour,weather))){a.stage='action';a.state='stretch';a.afterAction='idle';a.resume='travel';a.wakeStretch=false;}
          else{a.stage=previous==='up'?'travel':previous==='action'?(a.resume||'rest'):'rest';a.state=previous==='up'?'idle':a.afterAction||a.pose;a.afterAction=null;a.resume=null;}if(previous==='up'&&a.localNext){delete a.localNext;this.arrive(a,cfg,current,weather);}}
        return;
      }
      if(a.stage==='rest'){
        const needsShelter=cfg.routines&&WET(weather)&&!['shelter','home'].includes(current.tag);
        if(needsShelter)a.wait=0;
        a.wait-=dt;if(a.wait>0)return;
        const goal=this.choose(scene,cfg,a,hour,weather);if(!goal){a.wait=3;return;}a.goal=goal;a.route=goal.route;a.activity=goal.reason;
        if(!a.route.length){
          if(['sit','lie'].includes(a.state)&&a.state!==goal.pose){const trans=a.state==='sit'?'sitDown':'lieDown';if(cfg.sheets[trans]){a.localNext=true;a.state=trans;a.stage='up';a.elapsed=0;return;}}
          this.arrive(a,cfg,current,weather);return;
        }
        if(['sit','lie'].includes(a.state)){const trans=a.state==='sit'?'sitDown':'lieDown';a.wakeStretch=a.state==='lie';if(cfg.sheets[trans]){a.state=trans;a.stage='up';a.elapsed=0;return;}}
        if(!cfg.routinePlan&&a.state==='lie'&&cfg.sheets.stretch){a.state='stretch';a.stage='action';a.afterAction='idle';a.resume='travel';a.elapsed=0;return;}
        a.stage='travel';a.elapsed=0;a.travelMode=null;
      }
      if(a.stage==='travel'){
        const target=scene.dog.nodes.find(n=>n.id===a.route[0]);if(!target){a.stage='rest';a.state='idle';a.wait=1;return;}
        if(!C.walkable(scene,[a.x,a.y],[target.x,target.y])){a.stage='rest';a.state='idle';a.activity='Attend un passage libre';a.route=[];a.wait=2;return;}
        const dx=target.x-a.x,dy=target.y-a.y,len=Math.hypot(dx,dy),desired=rowTo(dx,dy);
        if(cfg.validated){if(a.row!==desired&&a.row!=null){const turn=Math.min((desired-a.row+8)%8,(a.row-desired+8)%8);if(turn>=2)a.turnSlow=Math.max(a.turnSlow||0,.16*turn);}a.row=desired;}else if(a.row!==desired){if(a.turnTimer===0){let diff=(desired-a.row+8)%8;a.row=(a.row+(diff<=4?1:7))%8;a.turnTimer=.08;}a.state='idle';a.speed=Math.max(0,a.speed-cfg.acceleration*dt);return;}
        if(a.urgentFree)a.travelMode='run';
        if(!a.travelMode&&cfg.routinePlan)a.travelMode='walk';
        if(!a.travelMode){const m=cfg.motion||{};a.travelMode=m.sniffWalk&&root.CannelleCare?.has(cfg,'sniffWalk',a.row)&&!WET(weather)&&(a.goal?.pose==='sniff'||this.random()<.22)?'sniffWalk':m.run&&root.CannelleCare?.has(cfg,'run',a.row)&&a.energy>45&&len>180&&(WET(weather)||this.random()<.14)?'run':'walk';}
        if(!cfg.routinePlan&&cfg.routines&&cfg.motion?.sniffWalk&&!WET(weather)&&root.CannelleCare?.has(cfg,'sniffWalk',a.row)){
          if(a.travelMode==='sniffWalk'){
            a.sniffRemaining??=3+this.random()*3;a.sniffRemaining-=dt;
            if(a.sniffRemaining<=0){a.travelMode='walk';a.sniffRemaining=null;a.nextSniff=(a.behaviorTime||0)+10+this.random()*15;}
          }else{a.nextSniff??=(a.behaviorTime||0)+8+this.random()*12;if((a.behaviorTime||0)>=a.nextSniff&&a.travelMode!=='run'){a.travelMode='sniffWalk';a.sniffRemaining=3+this.random()*3;}}
        }
        if((!cfg.routines||WET(weather))&&a.travelMode==='sniffWalk'){a.travelMode='walk';a.sniffRemaining=null;}
        const fatigue=root.CannelleCare?.travelFatigue?.(scene,cfg,a);
        a.fatigueKind=fatigue?.kind||null;
        const mode=fatigue?.kind?'walk':root.CannelleCare?.has(cfg,a.travelMode,a.row)?a.travelMode:'walk';
        // Course un peu moins rapide, et on ralentit dans les virages serrés : il ne file plus de droite à gauche.
        a.turnSlow=Math.max(0,(a.turnSlow||0)-dt);const turnCap=a.turnSlow>0?cfg.speed*.5:Infinity;
        const topSpeed=Math.min(turnCap,cfg.speed*(fatigue?.factor??1)*(mode==='run'?Math.min(1.55,cfg.motion?.runMultiplier||1.8):mode==='sniffWalk'?(cfg.motion?.sniffMultiplier||.65):1));
        const stopping=a.route.length===1?Math.sqrt(2*cfg.acceleration*len):topSpeed;
        const desiredSpeed=Math.min(topSpeed,Math.max(0,stopping));a.speed+=Math.max(-cfg.acceleration*(a.turnSlow>0?2.5:1)*dt,Math.min(cfg.acceleration*dt,desiredSpeed-a.speed));
        let step=Math.min(len,a.speed*dt);let yielding=false;
        // Courte attente de courtoisie : priorité stable, pas de traversée du voisin.
        for(const other of this.actors.values())if(other.id!==a.id&&a.id>other.id&&Math.hypot(a.x-other.x,a.y-other.y)<Math.max(12,cfg.size*.22)&&len>step){const nx=a.x+dx/(len||1)*step,ny=a.y+dy/(len||1)*step;if(Math.hypot(nx-other.x,ny-other.y)<Math.hypot(a.x-other.x,a.y-other.y)){yielding=true;if(a.yieldTime<1.5){step=0;a.activity='Laisse passer un voisin';}}}
        a.yieldTime=yielding?a.yieldTime+dt:0;
        if(step>0){a.state=mode==='run'&&a.speed<cfg.speed*(a.state==='run'?.95:1.15)?'walk':mode;a.stillTime=0;}else{a.stillTime=(a.stillTime||0)+dt;if(a.stillTime>.18||!['walk','run','sniffWalk'].includes(a.state))a.state='idle';}a.stridePhase=(a.stridePhase||0)+step/((fatigue?.stride||cfg.stride)*(mode==='run'?1.4:1));a.phase=a.stridePhase*cfg.frames.walk;if(mode==='sniffWalk')a.activity='Renifle en marchant';else if(mode==='run')a.activity='Court';else if(!yielding)a.activity=a.fatigueKind==='severeWeakWalk'?'Marche très fatiguée':a.fatigueKind==='weakWalk'?'Marche fatiguée':a.goal?.reason||'Se promène';a.energy=Math.max(0,a.energy-step*.008);
        if(step>=len-.05){a.x=target.x;a.y=target.y;a.node=target.id;a.route.shift();
          if(cfg.routines&&WET(weather)&&!['shelter','home'].includes(a.goal?.node.tag)){a.route=[];a.goal=null;}
          if(!a.route.length)this.arrive(a,cfg,target,weather);
        }else if(step>0){a.x+=dx/len*step;a.y+=dy/len*step;}
      }
    }
    update(scene,dt,hour,weather){
      this.clock+=dt;const profiles=this.profiles(scene).filter(c=>c.enabled&&c.sheets.walk),ids=new Set(profiles.map(c=>c.id));
      for(const id of this.actors.keys())if(!ids.has(id))this.actors.delete(id);
      profiles.forEach((cfg,index)=>{let a=this.actors.get(cfg.id);if(!a||(!cfg.freedom?.enabled&&!scene.dog.nodes.some(n=>n.id===a.node))){a=this.spawn(scene,cfg,index);if(a)this.actors.set(cfg.id,a);}if(a&&dt>0){const runtime=cfg.freedom?.enabled?freeScene(scene,a):scene;this.stepActor(runtime,cfg,a,dt,hour,weather);}});
      if(dt>0&&!WET(weather))for(let i=0;i<profiles.length;i++)for(let j=i+1;j<profiles.length;j++){
        const ca=profiles[i],cb=profiles[j],a=this.actors.get(ca.id),b=this.actors.get(cb.id);if(!a||!b||a.visit||b.visit||a.attention||b.attention||a.restMotion||b.restMotion||!ca.social||!cb.social||ca.personality!=='friendly'||cb.personality!=='friendly'||a.stage!=='rest'||b.stage!=='rest'||['lie','play'].includes(a.state)||['lie','play'].includes(b.state)||a.greetCooldown||b.greetCooldown)continue;
        if(a.routineBrain?.active||b.routineBrain?.active)continue;
        if(Math.hypot(a.x-b.x,a.y-b.y)>55||!C.walkable(scene,[a.x,a.y],[b.x,b.y]))continue;
        if(ca.routinePlan&&!this.routineEvent?.(ca,a,'greet',hour,weather))continue;
        for(const [self,other] of [[a,b],[b,a]]){self.state='greet';self.elapsed=0;self.wait=3;self.greetCooldown=60;self.activity='Salue '+other.name;self.row=rowTo(other.x-self.x,other.y-self.y);}
      }
      return [...this.actors.values()].map(a=>({actor:a,config:profiles.find(c=>c.id===a.id)}));
    }
  }
  const api={roadPath,navigation,freePath,freeClear,places,chooseFree,STATES,TAGS,LEVELS,DECOR,upgrade,newAnimal,syncAttached,eventAt,weatherAt,isNight,Life};
  root.CannelleLife=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
