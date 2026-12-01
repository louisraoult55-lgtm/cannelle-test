/* Cannelle World — moteur indépendant, sans dépendance ni personnage vectoriel. */
(function (root) {
  'use strict';
  const legacyAssetPaths = {"images/cannelle-validees/preserve-36e8bac0092a01974fc9.webp": "images/carte/terrain-jour.webp", "images/niveaux-jour-nuit/roue-n1.webp": "images/niveaux-jour-nuit/roue-socle.webp"};
  const clone = x => Array.isArray(x)?x.map(clone):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).filter(([k])=>!['__proto__','constructor','prototype'].includes(k)).map(([k,v])=>[k,clone(v)])):(typeof x==='string' && Object.prototype.hasOwnProperty.call(legacyAssetPaths,x) ? legacyAssetPaths[x] : x);
  const DIRECTIONS = ['s','sw','w','nw','n','ne','e','se'];
  const CATALOG = [
    ['maison','Maison de Cannelle','fiche'],['mairie','Mairie','petition'],
    ['roue','Grande roue','tirage'],['arcade','Arcade','jeux'],
    ['kiosque','Kiosque à journaux','blog'],['musee','Musée','album'],
    ['ecole','École','quiz'],['studio','Cinéma','commande'],
    ['radio','Antenne radio','reseau'],['stade','Stade','defis'],['boutique','Boutique','boutique']
  ].map(([id,name,target])=>({id,name,target,levels:['','',''],night:'',width:150,height:150,footW:90,footH:35}));
  const defaults = () => ({
    schema:'cannelle-land',version:1,width:1735,height:907,
    terrain:{day:'images/carte/terrain-jour.webp',sunset:'',night:'',cloudy:''},
    time:{mode:'manual',hour:12,secondsPerDay:120}, weather:{mode:'clear',intensity:0.4,wind:15},
    depth:{enabled:true,farScale:.85,farY:227,nearY:771},
    appearance:{contactShadows:true,shadowOpacity:.22,harmonize:true,strength:.45,buildingSoftness:0},
    pixelated:true,catalog:clone(CATALOG),items:[],paths:[],lights:[],smokes:[],
    zones:[
      {id:'plaine',name:'Plaine • contour de départ à affiner',kind:'buildable',points:[[20,238],[390,228],[650,250],[1100,220],[1665,256],[1710,621],[1540,676],[1260,724],[1080,752],[952,689],[854,736],[620,719],[369,671],[103,640],[20,590]]},
      {id:'riviere',name:'Rivière • ponts à régler',kind:'blocked',points:[[0,251],[118,314],[228,332],[341,349],[434,394],[560,421],[681,461],[718,497],[682,525],[791,555],[874,592],[911,644],[932,690],[922,749],[996,787],[947,822],[871,774],[877,691],[861,649],[832,622],[747,594],[660,566],[632,535],[654,499],[639,485],[540,455],[417,425],[322,382],[219,365],[91,346],[0,290]]}
    ],
    wheel:{base:'',rim:'',cabin:'',nightBase:'',nightRim:'',nightCabin:'',cx:0,cy:-100,diameter:160,cabinW:27,cabinH:33,pivotX:0.5,pivotY:0.12,duration:24,projection:1,yaw:0,
      anchors:Array.from({length:12},(_,i)=>({x:Math.sin(i*Math.PI/6)*76,y:-Math.cos(i*Math.PI/6)*76}))},
    dog:{enabled:true,size:60,speed:38,fps:12,rates:{walk:12,idle:4,sit:4,lie:3,sitDown:8,lieDown:8},frame:256,anchorX:0.5,anchorY:0.86,
      sheets:{walk:'',idle:'',sit:'',lie:'',sitDown:'',lieDown:''},frames:{walk:2,idle:1,sit:1,lie:1,sitDown:1,lieDown:1},
      nodes:[],edges:[]}
  });
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function onSegment(a,b,p){return Math.abs(cross(a,b,p))<1e-6 && p[0]>=Math.min(a[0],b[0])-1e-6 && p[0]<=Math.max(a[0],b[0])+1e-6 && p[1]>=Math.min(a[1],b[1])-1e-6 && p[1]<=Math.max(a[1],b[1])+1e-6;}
  function intersects(a,b,c,d){
    const x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);
    return (x*y<0 && z*w<0)||onSegment(a,b,c)||onSegment(a,b,d)||onSegment(c,d,a)||onSegment(c,d,b);
  }
  function inside(p,poly){
    let hit=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j]; if(onSegment(a,b,p))return true;
      if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;
    }return hit;
  }
  const edges = p=>p.map((a,i)=>[a,p[(i+1)%p.length]]);
  const overlap=(a,b)=>a.some(p=>inside(p,b))||b.some(p=>inside(p,a))||edges(a).some(([p,q])=>edges(b).some(([r,s])=>intersects(p,q,r,s)));
  const simple=p=>p.length>=3 && Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1];},0))>1 && !edges(p).some(([a,b],i)=>edges(p).some(([c,d],j)=>j>i+1 && !(i===0&&j===p.length-1) && intersects(a,b,c,d)));
  function contained(a,b){return a.every(p=>inside(p,b)) && !edges(a).some(([p,q])=>edges(b).some(([r,s])=>cross(p,q,r)*cross(p,q,s)<0 && cross(r,s,p)*cross(r,s,q)<0));}
  function axisSegment(a,b){const dx=Math.abs(b[0]-a[0]),dy=Math.abs(b[1]-a[1]);return Math.hypot(dx,dy)>.001&&(dx<.001||dy<.001||Math.abs(dx-dy)<.001);}
  function snapPathPoint(a,p,width=Infinity,height=Infinity){
    let best=null,error=Infinity;
    for(const [dx,dy] of [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]){
      let t=Math.max(0,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy));
      if(dx)t=Math.min(t,dx>0?(width-a[0])/dx:-a[0]/dx);if(dy)t=Math.min(t,dy>0?(height-a[1])/dy:-a[1]/dy);
      const q=[a[0]+dx*t,a[1]+dy*t],d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<error){best=q;error=d;}
    }return best;
  }
  function movePathVertex(points,index,p,width,height){
    const q=index?snapPathPoint(points[index-1],p,width,height):p,dx=q[0]-points[index][0],dy=q[1]-points[index][1];
    const out=points.map((v,j)=>j<index?[...v]:[v[0]+dx,v[1]+dy]);
    if(out.some(v=>v[0]<0||v[1]<0||v[0]>width||v[1]>height)||out.slice(1).some((v,j)=>!axisSegment(out[j],v)))throw Error('Déplacement impossible : conserve les huit axes et les limites de la carte.');return out;
  }
  function alignPath(scene,points){
    const out=[[...points[0]]];
    for(const b of points.slice(1)){const a=out.at(-1);if(Math.hypot(b[0]-a[0],b[1]-a[1])<.001)continue;
      if(axisSegment(a,b)){out.push([...b]);continue;}
      const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.min(Math.abs(dx),Math.abs(dy)),sx=Math.sign(dx),sy=Math.sign(dy);
      const options=[[a[0]+sx*d,a[1]+sy*d],[b[0]-sx*d,b[1]-sy*d]];
      const corner=options.find(q=>pathClear(scene,a,q)&&pathClear(scene,q,b));if(!corner){const issue=pathIssue(scene,[a,options[0],b]);const error=Error(pathIssueMessage(issue)||'Impossible d’aligner ce segment.');error.pathIssue=issue;throw error;}out.push(corner,[...b]);
    }return out;
  }
  function depthScale(scene,y){const d=scene?.depth;if(!d?.enabled)return 1;const t=Math.max(0,Math.min(1,(y-d.farY)/(d.nearY-d.farY)));return d.farScale+(1-d.farScale)*t;}
  // Building geometry is normalized in the image, so moving/resizing keeps it aligned.
  function itemPoint(scene,item,p){const k=depthScale(scene,item.y);return [item.x+(p[0]-.5)*item.width*k,item.y+(p[1]-1)*item.height*k];}
  function localPoint(scene,item,p){const k=depthScale(scene,item.y);return [.5+(p[0]-item.x)/(item.width*k),1+(p[1]-item.y)/(item.height*k)];}
  function collisionShape(item){return item.collision||[[.5-item.footW/item.width/2,1-item.footH/item.height/2],[.5+item.footW/item.width/2,1-item.footH/item.height/2],[.5+item.footW/item.width/2,1+item.footH/item.height/2],[.5-item.footW/item.width/2,1+item.footH/item.height/2]];}
  function entranceShape(item){const e=item.entrance||{x:.5+(item.visit?.dx||0)/item.width-8/item.width,y:1+(item.visit?.dy??(item.footH/2+14))/item.height-8/item.height,w:16/item.width,h:16/item.height};return e;}
  function entrancePolygon(scene,item){const e=entranceShape(item);return [[e.x,e.y],[e.x+e.w,e.y],[e.x+e.w,e.y+e.h],[e.x,e.y+e.h]].map(p=>itemPoint(scene,item,p));}
  function doorPoint(scene,item){if(!item.entrance){const k=depthScale(scene,item.y);return [item.x+(item.visit?.dx||0)*k,item.y+(item.visit?.dy??(item.footH/2+14))*k];}const e=entranceShape(item);return itemPoint(scene,item,[e.x+e.w/2,e.y+e.h/2]);}
  function shapeSimple(points){return simple(points.map(p=>p.map(v=>v*1000000)));}
  function geometryValid(obj){const n=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b,p=obj?.collision,e=obj?.entrance;return (p===undefined||(Array.isArray(p)&&p.length<=64&&p.every(q=>Array.isArray(q)&&q.length===2&&q.every(v=>n(v,-20,20)))&&shapeSimple(p)))&&(e===undefined||(e&&n(e.x,-20,20)&&n(e.y,-20,20)&&n(e.w,.001,20)&&n(e.h,.001,20)));}
  function copyGeometry(from,to){for(const key of ['collision','entrance']){if(from[key])to[key]=clone(from[key]);else delete to[key];}return to;}
  function pathObstruction(scene,a,b){
    const inMap=p=>p[0]>=0&&p[1]>=0&&p[0]<=scene.width&&p[1]<=scene.height;
    if(!inMap(a)||!inMap(b))return {kind:'map',id:'',name:'Bord de la carte',points:[],point:!inMap(a)?a:b};
    const obstacles=scene.items.map(i=>({kind:'building',id:i.id,name:i.name||i.type,points:footprint(i,scene)})).concat(scene.zones.filter(z=>['blocked','walkblocked','water'].includes(z.kind)).map(z=>({kind:'zone',id:z.id,name:z.name||z.kind,points:z.points})));
    for(const o of obstacles){
      if(inside(a,o.points))return {...o,point:[...a]};
      for(const [c,d] of edges(o.points))if(intersects(a,b,c,d)){
        const dx=b[0]-a[0],dy=b[1]-a[1],ex=d[0]-c[0],ey=d[1]-c[1],den=dx*ey-dy*ex;
        const t=Math.abs(den)>1e-12?Math.max(0,Math.min(1,((c[0]-a[0])*ey-(c[1]-a[1])*ex)/den)):0;
        return {...o,point:[a[0]+t*dx,a[1]+t*dy]};
      }
      if(inside(b,o.points))return {...o,point:[...b]};
    }
    return null;
  }
  function pathIssue(scene,points){
    if(points.length===1)return pathObstruction(scene,points[0],points[0]);
    for(let j=1;j<points.length;j++){const issue=pathObstruction(scene,points[j-1],points[j]);if(issue)return {...issue,segment:[points[j-1],points[j]]};}return null;
  }
  function pathIssueMessage(issue){return issue?(issue.kind==='building'?'Emprise au sol du bâtiment / décor « ':issue.kind==='zone'?'Zone « ':'Limite « ')+issue.name+' » : passage bloqué par cet obstacle.':'';}
  function pathClear(scene,a,b){return !pathObstruction(scene,a,b);}

  function pathSnap(scene,p,tolerance=12){let best=null;for(const path of scene.paths)for(let j=1;j<path.points.length;j++){const a=path.points[j-1],b=path.points[j],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1))),q=[a[0]+t*dx,a[1]+t*dy],distance=Math.hypot(p[0]-q[0],p[1]-q[1]);if(distance<=tolerance&&(!best||distance<best.distance))best={kind:'path',path,point:q,distance,item:{name:path.name}};}return best;}
  function pathDock(scene,p,tolerance=12){
    const candidates=scene.items.filter(i=>scene.catalog.find(c=>c.id===i.type)?.category==='building').map(i=>{const point=doorPoint(scene,i);return {kind:'building',item:i,point,distance:Math.hypot(point[0]-p[0],point[1]-p[1]),hit:inside(p,footprint(i,scene))||inside(p,entrancePolygon(scene,i))};});
    return candidates.filter(v=>v.hit||v.distance<=tolerance).sort((a,b)=>Number(b.hit)-Number(a.hit)||(a.hit?b.item.y-a.item.y:a.distance-b.distance))[0]||null;
  }
  function syncPathAttachments(scene,before){
    for(const path of scene.paths){if(!path.anchors)continue;const old=before.paths.find(p=>p.id===path.id);
      if(old&&JSON.stringify(path.points)!==JSON.stringify(old.points)){delete path.anchors;delete path.knots;continue;}
      const knots=clone(path.knots||path.points);let changed=false;
      for(const [key,index] of [['start',0],['end',knots.length-1]]){const id=path.anchors[key];if(!id)continue;const item=scene.items.find(i=>i.id===id);if(!item){delete path.anchors[key];continue;}const prior=before.items.find(i=>i.id===id);if(prior&&JSON.stringify([prior.collision,prior.width,prior.height,prior.footW,prior.footH])!==JSON.stringify([item.collision,item.width,item.height,item.footW,item.footH]))changed=true;const p=doorPoint(scene,item);if(Math.hypot(p[0]-knots[index][0],p[1]-knots[index][1])>.001){knots[index]=p;changed=true;}}
      if(changed){path.points=alignPath(scene,knots);if(path.points.slice(1).some((p,j)=>!pathClear(scene,path.points[j],p)))throw Error('Le chemin relié traverse un obstacle. Déplace la porte ou détache le chemin.');path.knots=knots;}
    }
  }
  function wheelAngle(w,time=0){return (w.phase||0)+time*Math.PI*2/w.duration;}
  function wheelPoint(p,angle,inverse=false,projection=1,yaw=0){
    const a=inverse?-angle:angle,k=Math.cos(yaw*Math.PI/180),skew=Math.sqrt(Math.max(0,1-projection*projection))*Math.sin(yaw*Math.PI/180);
    const x=inverse?p.x/k:p.x,y=inverse?(p.y-skew*x)/projection:p.y;
    const rx=x*Math.cos(a)-y*Math.sin(a),ry=x*Math.sin(a)+y*Math.cos(a);
    return inverse?{x:rx,y:ry}:{x:rx*k,y:rx*skew+ry*projection};
  }
  function effectPoint(scene,e,inverse=false){const item=scene.items?.find(i=>i.id===e.itemId);if(!item)return {x:e.x,y:e.y,scale:1};const scale=depthScale(scene,item.y),k=inverse?1/scale:scale;return {x:item.x+(e.x-item.x)*k,y:item.y+(e.y-item.y)*k,scale};}
  function itemBounds(scene,item){const scale=depthScale(scene,item.y),width=item.width*scale,height=item.height*scale;return {x:item.x-width/2,y:item.y-height,width,height};}
  function itemContains(scene,item,p){const b=itemBounds(scene,item);return p[0]>=b.x&&p[0]<=b.x+b.width&&p[1]>=b.y&&p[1]<=b.y+b.height;}
  function footprint(item,scene){if(item.collision)return item.collision.map(p=>itemPoint(scene,item,p));const k=depthScale(scene,item.y),w=item.footW*k/2,h=item.footH*k/2;return [[item.x-w,item.y-h],[item.x+w,item.y-h],[item.x+w,item.y+h],[item.x-w,item.y+h]];}
  // Une orientation est une image dédiée, jamais une rotation à plat du dessin.
  function itemSources(scene,item){
    const c=scene.catalog.find(c=>c.id===item.type);if(!c)return {base:'',night:'',snow:'',fallback:false};
    const level=item.level-1,requested=item.direction||'s';
    let base=c.levels[level]||'',view='s';
    if(item.type==='roue')base=base||scene.wheel.base;
    if(c.directional){
      if(c.views?.[requested]){base=c.views[requested];view=requested;}
      else if(!base){view=DIRECTIONS.find(d=>c.views?.[d])||'s';base=c.views?.[view]||'';}
    }
    return {base,view,fallback:!!c.directional&&view!==requested,
      night:(item.type==='roue'?scene.wheel.nightBase:'')||(c.directional?c.nightViews?.[view]:'')||(!c.directional||view==='s'?c.nightLevels?.[level]||c.night:'')||'',
      snow:(c.directional?c.snowViews?.[view]:'')||(!c.directional||view==='s'?c.snowLevels?.[level]:'')||''};
  }
  // Distance entre deux segments (0 s'ils se croisent).
  function segDist(a,b,c,d){
    if(intersects(a,b,c,d))return 0;
    const pt=(p,s,e)=>{const dx=e[0]-s[0],dy=e[1]-s[1],t=Math.max(0,Math.min(1,((p[0]-s[0])*dx+(p[1]-s[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-s[0]-t*dx,p[1]-s[1]-t*dy);};
    return Math.min(pt(a,c,d),pt(b,c,d),pt(c,a,b),pt(d,a,b));
  }
  // Route tracée dans l'atelier qui passe sous l'emprise (avec sa demi-largeur et 2 px de marge).
  function roadUnder(scene,poly){
    for(const path of scene.paths||[]){
      const pts=path.points||[],half=(Number(path.width)||16)/2+2;
      for(let j=1;j<pts.length;j++){
        const a=pts[j-1],b=pts[j];
        if(inside(a,poly)||inside(b,poly))return path;
        if(edges(poly).some(([c,d])=>segDist(a,b,c,d)<half))return path;
      }
    }
    return null;
  }
  // options.roads : refuse aussi les routes tracées (placements faits par la joueuse).
  const DECO_EDGE=260;
  function canPlace(scene,item,options={}){
    const p=footprint(item,scene);
    // Les décorations peuvent aller jusqu'aux bords de l'écran (le paysage qui prolonge la carte sur les côtés).
    const deco=scene.catalog?.find(c=>c.id===item.type)?.category==='decoration',ext=deco?DECO_EDGE:0;
    if(p.some(([x,y])=>x<-ext||y<0||x>scene.width+ext||y>scene.height))return 'Trop au bord : ici, ce n’est que le décor autour de la carte';
    const water=scene.catalog.find(c=>c.id===item.type)?.placement==='water';
    const allowed=scene.zones.filter(z=>z.kind===(water?'water':'buildable'));
    if(water&&!allowed.length)return 'Dessine une zone Eau dans Monde → Limites pour placer ce bateau';
    if(allowed.length && !allowed.some(z=>contained(p,z.points)))return water?'Toute l’emprise doit rester dans une zone Eau':'Hors de la zone constructible';
    // Une zone Eau explicite autorise les bateaux même sur une ancienne zone interdite.
    const zone=scene.zones.find(z=>(water?['road']:['blocked','road','water']).includes(z.kind)&&overlap(p,z.points));
    if(zone)return 'Zone réservée : '+zone.name;
    const reserved=scene.zones.find(z=>z.onlyType&&z.onlyType!==item.type&&overlap(p,z.points));if(reserved)return 'Zone réservée à un autre type : '+reserved.name;
    const other=scene.items.find(i=>i.id!==item.id&&overlap(p,footprint(i,scene)));
    if(other)return 'Emplacement occupé : '+other.name;
    if(options.roads&&!water&&roadUnder(scene,p))return 'Impossible de poser ça sur un chemin';
    return '';
  }
  function walkable(scene,a,b){
    const inMap=p=>p[0]>=0&&p[1]>=0&&p[0]<=scene.width&&p[1]<=scene.height;
    if(!inMap(a)||!inMap(b))return false;
    const allowed=scene.zones.filter(z=>z.kind==='roam');if(allowed.length&&!allowed.some(z=>inside(a,z.points)&&inside(b,z.points)&&!edges(z.points).some(([c,d])=>intersects(a,b,c,d))))return false;
    const polys=scene.zones.filter(z=>['blocked','walkblocked','water'].includes(z.kind)).map(z=>z.points).concat(scene.items.map(i=>footprint(i,scene)));
    return !polys.some(p=>inside(a,p)||inside(b,p)||edges(p).some(([c,d])=>intersects(a,b,c,d)));
  }
  function routes(scene,start){
    const nodes=new Map(scene.dog.nodes.map(n=>[n.id,n])),dist=new Map(),prev=new Map(),todo=new Set(nodes.keys()),adj=new Map([...nodes.keys()].map(k=>[k,[]]));
    if(!nodes.has(start))return new Map();dist.set(start,0);
    for(const e of scene.dog.edges){const a=nodes.get(e.a),b=nodes.get(e.b);if(a&&b&&walkable(scene,[a.x,a.y],[b.x,b.y])){const d=Math.hypot(a.x-b.x,a.y-b.y);adj.get(e.a).push([e.b,d]);adj.get(e.b).push([e.a,d]);}}
    while(todo.size){let u=null;for(const id of todo)if(dist.has(id)&&(u===null||dist.get(id)<dist.get(u)))u=id;if(u===null)break;todo.delete(u);
      for(const [v,length] of adj.get(u)){if(!todo.has(v))continue;const d=dist.get(u)+length;if(d<(dist.get(v)??Infinity)){dist.set(v,d);prev.set(v,u);}}
    }
    const paths=new Map();for(const end of dist.keys()){const out=[end];while(out[0]!==start)out.unshift(prev.get(out[0]));paths.set(end,out);}return paths;
  }
  function route(scene,start,end){return routes(scene,start).get(end)||[];}
  function weights(hour){const h=((hour%24)+24)%24;
    if(h<6||h>=21)return {day:0,sunset:0,night:1};
    if(h<8){const t=(h-6)/2;return {day:t,sunset:0,night:1-t};}
    if(h<17)return {day:1,sunset:0,night:0};
    if(h<19){const t=(h-17)/2;return {day:1-t,sunset:t,night:0};}
    const t=(h-19)/2;return {day:0,sunset:1-t,night:t};
  }
  function safeSource(s){return typeof s==='string' && s.length<24000000 && (!s||/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s)||(!/^[a-z]+:/i.test(s)&&!s.startsWith('//')&&!/[<>"'\x00-\x1f]/.test(s)&&!s.split(/[?#]/)[0].toLowerCase().endsWith('.svg')));}
  // Non-destructive corrections in normalized frame coordinates, shared by every player.
  function poseTransform(cfg,sample){const t=cfg.poseAdjustments?.[sample.kind]?.[(sample.row||0)+':'+sample.frame];return {x:t?.x||0,y:t?.y||0,scale:t?.scale??1};}
  function posePoint(cfg,sample,p,inverse=false){const t=poseTransform(cfg,sample),ax=cfg.anchorX??.5,ay=cfg.anchorY??.86;if(t.scale===1&&!t.x&&!t.y)return [...p];return inverse?[(p[0]-ax-t.x)/t.scale+ax,(p[1]-ay-t.y)/t.scale+ay]:[ax+(p[0]-ax)*t.scale+t.x,ay+(p[1]-ay)*t.scale+t.y];}
  function poseRect(cfg,sample,x=0,y=0,size=1){const p=posePoint(cfg,sample,[0,0]),t=poseTransform(cfg,sample);return {x:x+p[0]*size,y:y+p[1]*size,w:size*t.scale,h:size*t.scale};}
  function drawPose(g,im,cfg,sample,x,y,size,sourceRow=sample.row||0){const r=poseRect(cfg,sample,x,y,size),f=cfg.frame;g.drawImage(im,sample.frame*f,sourceRow*f,f,f,r.x,r.y,r.w,r.h);return r;}
  function adjustPoses(cfg,sample,scope,target){
    const selected=poseTransform(cfg,sample),rows=scope==='movement'?(C_directionRows(sample.kind)):([sample.row||0]);
    const keys=rows.flatMap(row=>Array.from({length:scope==='frame'?1:cfg.frames[sample.kind]||1},(_,i)=>({kind:sample.kind,row,frame:scope==='frame'?sample.frame:i})));
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));cfg.poseAdjustments??={};cfg.poseAdjustments[sample.kind]??={};
    for(const f of keys){const key=f.row+':'+f.frame;if(target===null){delete cfg.poseAdjustments[f.kind][key];continue;}const t=poseTransform(cfg,f);cfg.poseAdjustments[f.kind][key]={x:clamp(t.x+target.x-selected.x,-1,1),y:clamp(t.y+target.y-selected.y,-1,1),scale:clamp(t.scale*target.scale/selected.scale,.25,3)};}
    if(!Object.keys(cfg.poseAdjustments[sample.kind]).length)delete cfg.poseAdjustments[sample.kind];
  }
  function C_directionRows(kind){return api.directionRows?api.directionRows(kind):api.frontOnly(kind)?[0]:[0,1,2,3,4,5,6,7];}
  function validatePoseAdjustments(cfg){
    const a=cfg.poseAdjustments;if(a===undefined)return;
    const bad=()=>{throw Error('Projet invalide : recalage des poses');};
    if(!a||Array.isArray(a)||typeof a!=='object'||Object.keys(a).length>256)bad();
    for(const [kind,frames] of Object.entries(a)){
      if(!/^[a-zA-Z][a-zA-Z0-9]*$/.test(kind)||!cfg.frames?.[kind]||!frames||typeof frames!=='object'||Array.isArray(frames)||Object.keys(frames).length>256)bad();
      for(const [key,t] of Object.entries(frames)){if(!/^[0-7]:(?:[0-9]|[12][0-9]|3[01])$/.test(key)||!t||typeof t!=='object'||!Number.isFinite(t.x)||Math.abs(t.x)>1||!Number.isFinite(t.y)||Math.abs(t.y)>1||!Number.isFinite(t.scale)||t.scale<.25||t.scale>3)bad();}
    }
  }
  // Ces deux lieux ont été retirés du jeu. Nettoyer aussi les anciens projets,
  // sans effacer les soldes ni les niveaux des bâtiments encore disponibles.
  function retireBuildings(raw){
    if(!raw||!Array.isArray(raw.items)||!Array.isArray(raw.catalog))return raw;
    const s=clone(raw),types=new Set(['laboratoire','salon-toilettage']);
    const removed=new Set(s.items.filter(i=>types.has(i.type)).map(i=>i.id));
    s.items=s.items.filter(i=>!types.has(i.type));s.catalog=s.catalog.filter(c=>!types.has(c.id));
    if(s.laboratory)s.laboratory.enabled=false;
    if(Array.isArray(s.paths))s.paths=s.paths.filter(p=>!['Chemin du salon','Entrée du salon','Allée du laboratoire'].includes(p.name)).map(p=>{if(p.anchors)for(const k of ['start','end'])if(removed.has(p.anchors[k]))delete p.anchors[k];return p;});
    for(const key of ['lights','smokes'])if(Array.isArray(s[key]))s[key]=s[key].filter(e=>!removed.has(e.itemId));
    if(Array.isArray(s.dog?.nodes)){
      s.dog.nodes=s.dog.nodes.filter(n=>!removed.has(n.itemId));const ids=new Set(s.dog.nodes.map(n=>n.id));
      if(Array.isArray(s.dog.edges))s.dog.edges=s.dog.edges.filter(e=>ids.has(e.a)&&ids.has(e.b));
      for(const cfg of [s.dog,...s.animals||[]])if(cfg.homeNode&&!ids.has(cfg.homeNode))cfg.homeNode='';
    }
    return s;
  }
  function validate(raw){
    const bad=m=>{throw new Error('Projet invalide : '+m);};
    if(!raw||raw.schema!=='cannelle-land'||raw.version!==1)bad('format ou version inconnue');
    const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
    raw=retireBuildings(raw);
    if(!num(raw.width,100,8192)||!num(raw.height,100,8192))bad('dimensions');
    for(const k of ['catalog','items','zones','paths','lights','smokes'])if(!Array.isArray(raw[k])||raw[k].length>500)bad(k);
    const point=p=>Array.isArray(p)&&p.length===2&&num(p[0],0,raw.width)&&num(p[1],0,raw.height);
    const str=s=>typeof s==='string'&&s.length<=300;
    const unique=xs=>new Set(xs.map(x=>x.id)).size===xs.length&&xs.every(x=>str(x.id)&&x.id&&!['__proto__','constructor','prototype'].includes(x.id));
    if(!raw.terrain||!['day','sunset','night','cloudy'].every(k=>safeSource(raw.terrain[k])))bad('images terrain');
    for(const c of raw.catalog)if(!str(c.name)||!str(c.id)||!Array.isArray(c.levels)||c.levels.length!==3||!c.levels.every(safeSource)||!safeSource(c.night)||!['width','height','footW','footH'].every(k=>num(c[k],1,2000))||!str(c.target))bad('catalogue');
    for(const i of raw.items)if(!str(i.id)||!str(i.name)||!raw.catalog.some(c=>c.id===i.type)||!num(i.x,0,raw.width)||!num(i.y,0,raw.height)||!['width','height','footW','footH'].every(k=>num(i[k],1,2000))||![1,2,3].includes(i.level))bad('bâtiment');
    for(const obj of [...raw.catalog,...raw.items]){
      if(obj.collision!==undefined&&(!Array.isArray(obj.collision)||obj.collision.length>64||!obj.collision.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>num(n,-20,20)))||!shapeSimple(obj.collision)))bad('contour du bâtiment');
      const e=obj.entrance;if(e!==undefined&&(!e||!num(e.x,-20,20)||!num(e.y,-20,20)||!num(e.w,.001,20)||!num(e.h,.001,20)))bad('zone d’entrée');
    }
    for(const z of raw.zones)if(!str(z.id)||!str(z.name)||!['buildable','blocked','walkblocked','road','roam','water','bounce','pass'].includes(z.kind)||!Array.isArray(z.points)||z.points.length>500||!z.points.every(point)||!simple(z.points))bad('polygone');
    for(const p of raw.paths)if(!str(p.id)||!str(p.name)||!Array.isArray(p.points)||p.points.length<2||p.points.length>500||!p.points.every(point)||!num(p.width,1,100)||!/^#[0-9a-f]{6}$/i.test(p.color)||(p.texture!==undefined&&!num(p.texture,0,1)))bad('chemin');
    for(const p of raw.paths)if(p.axisLocked&&p.points.slice(1).some((b,i)=>!axisSegment(p.points[i],b)))bad('chemin : segments limités aux huit directions');
    for(const p of raw.paths){if(p.anchors&&(!p.knots||!p.axisLocked||typeof p.anchors!=='object'||Object.entries(p.anchors).some(([k,id])=>!['start','end'].includes(k)||typeof id!=='string'||!raw.items.some(i=>i.id===id))))bad('raccord du chemin');if(p.knots&&(!Array.isArray(p.knots)||p.knots.length<2||p.knots.length>500||!p.knots.every(point)))bad('points du raccord');}
    if(!raw.time||!['manual','real','cycle'].includes(raw.time.mode)||!num(raw.time.hour,0,24)||!num(raw.time.secondsPerDay,15,3600))bad('heure');
    if(!raw.weather||!['clear','cloudy','rain','storm','snow','fog'].includes(raw.weather.mode)||!num(raw.weather.intensity,0,1)||!num(raw.weather.wind,-100,100))bad('météo');
    if(typeof raw.pixelated!=='boolean')bad('rendu');
    const appearance={...defaults().appearance,...raw.appearance};
    if(typeof appearance.contactShadows!=='boolean'||typeof appearance.harmonize!=='boolean'||!num(appearance.shadowOpacity,0,.6)||!num(appearance.strength,0,1)||!num(appearance.buildingSoftness,0,1.5))bad('ombres et couleurs');
    for(const item of raw.items)if(item.contactShadow!==undefined&&typeof item.contactShadow!=='boolean')bad('ombre du bâtiment');
    for(const item of raw.items)for(const [key,min,max] of [['shadowX',-300,300],['shadowY',-300,300],['shadowAngle',-180,180],['shadowLength',.05,2],['shadowStrength',0,.65],['shadowBlur',0,12]])if(item[key]!==undefined&&!num(item[key],min,max))bad('ombre portée du bâtiment');
    const depth={enabled:true,farScale:.85,farY:Math.round(raw.height*.25),nearY:Math.round(raw.height*.85),...raw.depth};
    if(typeof depth.enabled!=='boolean'||!num(depth.farScale,.5,1)||!num(depth.farY,0,8192)||!num(depth.nearY,depth.farY+1,8192))bad('profondeur');
    for(const profile of [raw.dog,...raw.animals||[]])if(profile)validatePoseAdjustments(profile);
    const dog=raw.dog,w=raw.wheel;
    if(w?.phase!==undefined&&!num(w.phase,-Math.PI*2,Math.PI*2))bad('angle de la roue');
    if(w?.projection!==undefined&&!num(w.projection,.65,1))bad('perspective de la roue');
    if(w?.yaw!==undefined&&!num(w.yaw,-45,45))bad('orientation de la roue');
    if(!dog||!Array.isArray(dog.nodes)||!Array.isArray(dog.edges)||dog.nodes.length>500||dog.edges.length>2000||!num(dog.size,8,500)||!num(dog.speed,1,300)||!num(dog.fps,1,30)||!num(dog.frame,16,1024)||!num(dog.anchorX,0,1)||!num(dog.anchorY,0,1)||typeof dog.enabled!=='boolean')bad('Cannelle');
    for(const k of ['walk','idle','sit','lie','sitDown','lieDown'])if(!num(dog.rates?.[k],1,30)||!safeSource(dog.sheets?.[k])||!Number.isInteger(dog.frames?.[k])||!num(dog.frames[k],1,32))bad('animation '+k);
    for(const n of dog.nodes)if(!str(n.id)||!str(n.name)||!num(n.x,0,raw.width)||!num(n.y,0,raw.height)||!num(n.pause,0,120)||!['idle','sit','lie'].includes(n.pose))bad('destination');
    for(const e of dog.edges)if(!dog.nodes.some(n=>n.id===e.a)||!dog.nodes.some(n=>n.id===e.b)||e.a===e.b)bad('liaison');
    if(!w||!['base','rim','cabin'].every(k=>safeSource(w[k]))||!['nightBase','nightRim','nightCabin'].every(k=>w[k]===undefined||safeSource(w[k]))||!num(w.duration,4,180)||!num(w.diameter,20,1000)||!num(w.cx,-1000,1000)||!num(w.cy,-1000,1000)||!num(w.cabinW,1,200)||!num(w.cabinH,1,200)||!num(w.pivotX,0,1)||!num(w.pivotY,0,1)||!Array.isArray(w.anchors)||w.anchors.length>32||w.anchors.some(a=>!num(a.x,-1000,1000)||!num(a.y,-1000,1000)))bad('roue');
    for(const l of raw.lights)if(!str(l.id)||!num(l.x,0,raw.width)||!num(l.y,0,raw.height)||!num(l.radius,1,300)||!num(l.power,0,1)||!/^#[0-9a-f]{6}$/i.test(l.color))bad('lumière');
    if(raw.nightLighting!==undefined&&(!raw.nightLighting||typeof raw.nightLighting!=='object'||typeof raw.nightLighting.automatic!=='boolean'))bad('reflets automatiques');
    for(const l of raw.lights){
      if(l.kind!==undefined&&!['halo','ground','water'].includes(l.kind))bad('type de reflet');
      if(l.aspect!==undefined&&!num(l.aspect,.05,3))bad('étirement du reflet');
      if(l.angle!==undefined&&!num(l.angle,-180,180))bad('orientation du reflet');
      if(l.name!==undefined&&!str(l.name))bad('nom de lumière');
    }
    for(const s of raw.smokes)if(!str(s.id)||!num(s.x,0,raw.width)||!num(s.y,0,raw.height)||!safeSource(s.image)||!num(s.size,1,200)||!num(s.rise,1,400)||!num(s.drift,-200,200)||!num(s.duration,1,20))bad('fumée');
    for(const xs of [raw.items,raw.catalog,raw.zones,raw.paths,raw.lights,raw.smokes,dog.nodes])if(!unique(xs))bad('identifiants dupliqués');
    return {...clone(raw),depth,appearance,wheel:{...clone(raw.wheel),projection:raw.wheel.projection??1,yaw:raw.wheel.yaw??0},paths:raw.paths.map(p=>({...clone(p),texture:p.texture??.7}))};
  }
  const transitionPose=kind=>kind==='sitDown'?'sit':kind==='lieDown'?'lie':null;
  function animationSequence(cfg,kind){
    const end=transitionPose(kind);
    if(end&&cfg.frames[kind]===1){
      const standing=cfg.sheets.idle?'idle':cfg.sheets.walk?'walk':kind;
      return [{kind:standing,frame:0},{kind,frame:0},{kind:cfg.sheets[end]?end:standing,frame:0}];
    }
    return Array.from({length:cfg.frames[kind]},(_,frame)=>({kind,frame}));
  }
  function animationDuration(cfg,kind){return animationSequence(cfg,kind).length/cfg.rates[kind];}
  const frontOnly=kind=>kind==='play'||kind==='playTail';
  const playDuration=cfg=>Math.max(10,Math.min(60,Number(cfg.playSeconds)||10));
  function playSample(cfg,elapsed){
    const t=Math.max(0,elapsed),duration=playDuration(cfg),count=cfg.frames.play||4;
    if(t<3)return {kind:'play',frame:Math.floor(t*count*2/3)%count,row:0,label:'Appel au jeu · cycle '+(t<1.5?1:2)+' / 2'};
    if(t<duration)return {kind:cfg.sheets.playTail?'playTail':'play',frame:cfg.sheets.playTail?Math.floor((t-3)*(cfg.frames.playTail||2)*10/(duration-3))%(cfg.frames.playTail||2):count-1,row:0,label:'Remue la queue · cycle '+Math.min(10,1+Math.floor((t-3)*10/(duration-3)))+' / 10'};
    return {kind:cfg.sheets.idle?'idle':cfg.sheets.walk?'walk':'play',frame:cfg.sheets.idle||cfg.sheets.walk?0:count-1,row:0,label:'Retour debout'};
  }
  const api={retireBuildings,poseTransform,posePoint,poseRect,drawPose,adjustPoses,validatePoseAdjustments,pathObstruction,pathIssue,pathIssueMessage,shapeSimple,geometryValid,itemPoint,localPoint,collisionShape,entranceShape,entrancePolygon,copyGeometry,pathClear,pathSnap,doorPoint,pathDock,syncPathAttachments,wheelAngle,wheelPoint,itemSources,axisSegment,snapPathPoint,movePathVertex,alignPath,depthScale,effectPoint,itemBounds,itemContains,frontOnly,playDuration,playSample,clone,defaults,CATALOG,DIRECTIONS,inside,intersects,overlap,simple,contained,footprint,canPlace,walkable,route,routes,weights,validate,safeSource,transitionPose,animationSequence,animationDuration};
  if(typeof module!=='undefined')module.exports=api;
  root.CannelleLandCore=api;
})(typeof window!=='undefined'?window:globalThis);
