/* Ville locale : construction et trois niveaux.
   Les bâtiments ne produisent AUCUN Nugget (production retirée) :
   on dépense des Nuggets pour construire / améliorer, on n'en gagne jamais en récoltant. */
(function(root){
  'use strict';
  const C=root.CannelleLandCore,defaults=C.defaults,validate=C.validate;
  function upgrade(raw){const s=C.clone(raw);if(s?.schema!=='cannelle-land')return s;s.economy??={enabled:true};for(const c of s.catalog||[]){c.economy??={costs:c.category==='building'?[25,50,100]:[5,0,0],rates:[0,0,0],caps:[20,40,60]};c.economy.rates=[0,0,0];}for(const i of s.items||[])i.startBuilt??=true;return s;}
  C.defaults=()=>upgrade(defaults());C.validate=raw=>{const s=upgrade(validate(upgrade(raw)));if(typeof s.economy.enabled!=='boolean')throw new Error('Projet invalide : économie');for(const c of s.catalog)for(const k of ['costs','rates','caps'])if(!Array.isArray(c.economy[k])||c.economy[k].length!==3||!c.economy[k].every(n=>Number.isInteger(n)&&n>=0&&n<=100000))throw new Error('Projet invalide : tarif ou production');for(const i of s.items)if(typeof i.startBuilt!=='boolean')throw new Error('Projet invalide : construction initiale');return s;};
  class Town{
    constructor(storage){this.storage=storage;this.records={};this.placements=[];this.revision=0;this.available=true;try{const r=JSON.parse(storage?.getItem('cannelle-land-town-v1')||'{}');if(r&&typeof r==='object'&&!Array.isArray(r))this.records=r;const p=JSON.parse(storage?.getItem('cannelle-land-town-placements-v1')||'[]');if(Array.isArray(p))this.placements=p.slice(0,300).filter(i=>i&&typeof i.id==='string'&&i.id.startsWith('placed-')&&typeof i.type==='string'&&['x','y','width','height','footW','footH'].every(k=>Number.isFinite(i[k])&&i[k]>=(k==='x'?-2000:0)&&i[k]<=8192)&&['width','height','footW','footH'].every(k=>i[k]>=1&&i[k]<=2000)&&C.DIRECTIONS.includes(i.direction)).map(p=>{const {id,type,x,y,width,height,footW,footH,direction}=p,out={id,type,x,y,width,height,footW,footH,direction};return C.geometryValid(p)?C.copyGeometry(p,out):out;});}catch(e){this.available=false;}}
    save(){this.revision++;try{this.storage?.setItem('cannelle-land-town-v1',JSON.stringify(this.records));this.storage?.setItem('cannelle-land-town-placements-v1',JSON.stringify(this.placements));}catch(e){this.available=false;}}
    record(i,now=Date.now()){let r=Object.hasOwn(this.records,i.id)?this.records[i.id]:null;if(!r||!Number.isInteger(r.level)||r.level<0||r.level>3||!Number.isFinite(r.at)||!Number.isFinite(r.bank)){r={level:i.startBuilt?i.level:0,at:now,bank:0};Object.defineProperty(this.records,i.id,{value:r,writable:true,enumerable:true,configurable:true});this.save();}return r;}
    allItems(s){
      const extras=this.placements.filter(p=>s.catalog.some(c=>c.id===p.type)&&!s.items.some(i=>i.id===p.id)).map(p=>{const c=s.catalog.find(c=>c.id===p.type),template=s.items.find(i=>i.type===p.type&&i.visit),ratio=template?p.width/template.width:1;return {...C.copyGeometry(p.collision||p.entrance?p:c,{...p}),name:c.name,level:1,startBuilt:true,visit:template?{...C.clone(template.visit),dx:template.visit.dx*ratio,dy:template.visit.dy*ratio}:{enabled:c.role!=='none',interior:c.category==='building',dx:0,dy:p.footH/2+14,stay:35,image:'',frames:1,fps:6}};});
      return [...s.items,...extras];
    }
    removePlaced(s,id){
      const index=this.placements.findIndex(p=>p.id===id),item=this.placements[index];
      if(index<0||s.items.some(i=>i.id===id)||s.catalog.find(c=>c.id===item.type)?.category!=='building')return {ok:false,message:'Ce bâtiment fait partie du décor de base. Modifie-le dans l’atelier.'};
      const before=this.placements.slice();this.placements.splice(index,1);this.save();
      if(!this.available){this.placements=before;this.revision++;return {ok:false,message:'Enregistrement impossible. Le bâtiment est conservé.'};}
      this.removedPlacement={item,index};return {ok:true,message:'Bâtiment ajouté retiré. Aucun autre bâtiment ni Nugget n’a été modifié.'};
    }
    undoRemove(){
      const previous=this.removedPlacement;if(!previous||this.placements.some(i=>i.id===previous.item.id))return {ok:false,message:'Rien à rétablir.'};
      this.placements.splice(Math.min(previous.index,this.placements.length),0,previous.item);this.save();
      if(!this.available){this.placements=this.placements.filter(i=>i.id!==previous.item.id);this.revision++;return {ok:false,message:'Enregistrement impossible.'};}
      this.removedPlacement=null;return {ok:true,message:'Le bâtiment a été rétabli à son emplacement.'};
    }
    offer(s,id){const c=s.catalog.find(c=>c.id===id);if(!c)return null;const slot=this.allItems(s).find(i=>i.type===id&&!this.record(i).level);return {catalog:c,slot,cost:c.economy.costs[0],image:C.itemSources(s,{type:id,level:1,direction:slot?.direction||'s'}).base};}
    place(s,type,point,wallet,size){
      if(this.placements.length>=300)return {ok:false,message:'Ta ville a atteint sa capacité de 300 achats placés.'};
      const offer=this.offer(s,type);if(!s.economy.enabled||!offer?.image)return {ok:false,message:'Cet élément n’est pas encore disponible.'};
      const c=offer.catalog,direction=c.directional&&!c.levels[0]?(C.DIRECTIONS.find(d=>c.views[d])||'s'):'s';
      const i=C.copyGeometry(c,{id:'placed-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),type,name:c.name,x:point[0],y:point[1],width:c.width,height:size?.height||c.height,footW:c.footW,footH:c.footH,direction,level:1,startBuilt:true});
      if(![i.x,i.y,i.height].every(Number.isFinite)||i.height<1||i.height>2000)return {ok:false,message:'Emplacement invalide.'};
      const err=C.canPlace({...s,items:this.allItems(s)},i,{roads:true});if(err)return {ok:false,message:err};
      const cost=offer.cost;if(cost>0&&(!wallet||wallet.balance()<cost||!wallet.spend(cost)))return {ok:false,message:'Nuggets insuffisants. Aucun achat effectué.'};
      this.placements.push(i);this.records[i.id]={level:1,bank:0,at:Date.now()};this.save();return {ok:true,message:c.name+' installé.',item:i};
    }
    amount(){return 0;} // aucune production de Nuggets par les bâtiments
    purchase(s,id,wallet,now=Date.now()){const i=this.allItems(s).find(i=>i.id===id);if(!s.economy.enabled||!i)return {ok:false,message:'Construction indisponible.'};const c=s.catalog.find(c=>c.id===i.type),r=this.record(i,now),next=r.level+1;if(next>c.maxLevel)return {ok:false,message:'Niveau maximal atteint.'};if(!C.itemSources(s,{...i,level:next}).base)return {ok:false,message:'Ce niveau sera disponible prochainement.'};const cost=c.economy.costs[next-1];if(cost>0&&(!wallet||wallet.balance()<cost||!wallet.spend(cost)))return {ok:false,message:'Nuggets insuffisants. Aucun changement.'};r.bank=0;r.level=next;r.at=now;this.save();return {ok:true,message:next===1?'Bâtiment construit.':'Niveau '+next+' débloqué.'};}
    collect(){return {ok:false,message:'Les bâtiments ne produisent pas de Nuggets.'};}
    scene(base){if(!base.economy.enabled)return base;if(this.cachedBase===base&&this.cachedRevision===this.revision)return this.cached;const s=C.clone(base);s.items=this.allItems(s).map(C.clone).filter(i=>{const r=this.record(i);if(!r.level)return false;i.level=Math.min(r.level,s.catalog.find(c=>c.id===i.type).maxLevel);return true;});const built=new Set(s.items.map(i=>i.id));s.dog.nodes=s.dog.nodes.filter(n=>!n.itemId||built.has(n.itemId));for(const key of ['lights','smokes'])s[key]=s[key].filter(e=>!e.itemId||built.has(e.itemId));const nodes=new Set(s.dog.nodes.map(n=>n.id));s.dog.edges=s.dog.edges.filter(e=>nodes.has(e.a)&&nodes.has(e.b));this.cached=s;this.cachedBase=base;this.cachedRevision=this.revision;return s;}
  }
  const api={Town,upgrade};root.CannelleEconomy=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
