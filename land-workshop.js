/* Contrôles avant publication, import raster et assemblage des bandes. */
(function(root){
  'use strict';
  const C=root.CannelleLandCore;
  // Les coordonnées du monde sont indépendantes de la résolution de l'image.
  // Une tolérance de 0,5 % absorbe les quelques pixels d'écart de génération.
  function terrainFits(width,height,s){return width>0&&height>0&&Math.abs((width/height)/(s.width/s.height)-1)<=.005;}
  function catalogImagePath(s,name){
    for(const [i,c] of s.catalog.entries()){
      const ids=c.id==='studio'?['studio','cinema']:[c.id],prefix='catalog.'+i+'.';
      for(const id of ids){
        if(name===id&&c.category==='decoration')return prefix+'levels.0';
        for(let j=0;j<c.maxLevel;j++)for(const [suffix,key] of [['','levels'],['-nuit','nightLevels'],['-neige','snowLevels']])if(name===id+'-n'+(j+1)+suffix)return prefix+key+'.'+j;
        if(c.directional)for(const d of C.DIRECTIONS)for(const [suffix,key] of [['','views'],['-nuit','nightViews'],['-neige','snowViews']])if(name===id+'-'+d+suffix)return prefix+key+'.'+d;
      }
    }return null;
  }
  function assets(s){const out=[],add=(path,src,label,width,height)=>{if(src)out.push({path,src,label,width,height});};
    for(const [k,v] of Object.entries(s.terrain))add('terrain.'+k,v,'Terrain · '+k,s.width,s.height);
    for(const [k,v] of Object.entries(s.surroundings||{}))add('surroundings.'+k,v,'Prolongement du paysage · '+k);
    s.catalog.forEach((c,i)=>{for(const k of ['levels','nightLevels','snowLevels'])c[k].forEach((src,j)=>add(`catalog.${i}.${k}.${j}`,src,c.name+' · '+k+' '+(j+1)));add(`catalog.${i}.night`,c.night,c.name+' · nuit');});
    s.catalog.forEach((c,i)=>{for(const k of ['views','nightViews','snowViews'])for(const [d,src] of Object.entries(c[k]||{}))add(`catalog.${i}.${k}.${d}`,src,c.name+' · '+d.toUpperCase()+' · '+k);});
    if(s.progression){add('progression.bills.image',s.progression.bills.image,'Image des bills');add('progression.happiness.royalImage',s.progression.happiness.royalImage,'Maison royale');}
    for(const k of ['base','rim','cabin','nightBase','nightRim','nightCabin'])add('wheel.'+k,s.wheel[k],'Roue · '+k);
    s.items.forEach((v,i)=>add(`items.${i}.visit.image`,v.visit?.image,'Entrée · '+v.name));
    for(const [path,cfg] of [['dog',s.dog],...s.animals.map((a,i)=>['animals.'+i,a])])for(const [k,src] of Object.entries(cfg.sheets))add(path+'.sheets.'+k,src,cfg.name+' · '+k,cfg.frame*cfg.frames[k],cfg.frame*8);
    for(const [path,cfg] of [['dog',s.dog],...s.animals.map((a,i)=>['animals.'+i,a])])for(const [kind,bowl] of Object.entries(cfg.validated?.bowls||{}))add(path+'.validated.bowls.'+kind+'.image',bowl.image,cfg.name+' · gamelle '+kind);
    return out;
  }
  function audit(s){const issues=[],add=(level,text,module)=>issues.push({level,text,module});
    try{C.validate(s);}catch(e){add('error',e.message,'terrain');return issues;}
    if(!s.terrain.day)add('error','Importe le terrain de jour.','terrain');
    if(!s.terrain.night)add('warning','La variante nuit manque : le fond restera sur une image disponible.','time');
    for(const i of s.items){const c=s.catalog.find(c=>c.id===i.type),err=C.canPlace(s,i),sources=C.itemSources(s,i);if(err)add('error',i.name+' : '+err,'buildings');if(!sources.base)add('error',i.name+' : image du niveau '+i.level+' manquante.','buildings');else if(sources.fallback)add('warning',i.name+' : orientation '+i.direction.toUpperCase()+' absente ; une autre vue reste affichée.','buildings');if(!s.dog.freedom?.enabled&&c.role!=='none'&&!s.dog.nodes.some(n=>n.itemId===i.id))add('warning',i.name+' : aucun point d’accès pour les routines.','buildings');}
    if(s.dog.freedom?.enabled){if(!root.CannelleLife.navigation(s).cells.some(Boolean))add('error','Aucune surface accessible pour Cannelle : vérifie ses limites.','zones');for(const i of s.items.filter(i=>i.visit?.enabled)){if(!root.CannelleLife.places(s).some(p=>p.itemId===i.id))add('warning',i.name+' : entrée bloquée, déplace son repère.','buildings');}}
    const nodes=s.dog.nodes;
    for(const n of (s.dog.freedom?.enabled?[]:nodes))if(!C.walkable(s,[n.x,n.y],[n.x,n.y]))add('error',n.name+' se trouve dans un obstacle.','dog');
    let blocked=0;for(const e of s.dog.edges){const a=nodes.find(n=>n.id===e.a),b=nodes.find(n=>n.id===e.b);if(a&&b&&!C.walkable(s,[a.x,a.y],[b.x,b.y]))blocked++;}
    if(blocked&&!s.dog.freedom?.enabled)add('error',blocked+' liaison(s) de promenade traversent un obstacle.','dog');
    if(nodes.length>1&&!s.dog.freedom?.enabled){const reachable=C.routes(s,nodes[0].id);if(reachable.size<nodes.length)add('warning',(nodes.length-reachable.size)+' destination(s) isolée(s) du premier point.','dog');}
    for(const cfg of [s.dog,...s.animals].filter(c=>c.enabled)){
      const module=cfg===s.dog?'dog':'animals';if(!cfg.sheets.walk)add('error',cfg.name+' : planche Marche manquante.',module);else if(!cfg.sheets.idle)add('warning',cfg.name+' : Attente facultative ; une pose de marche restera fixe pendant les pauses.',module);
      if(!cfg.freedom?.enabled&&!nodes.length)add('error',cfg.name+' : ajoute des destinations.','dog');
      if(cfg.sheets.offerBelly&&!cfg.sheets.lie)add('warning',cfg.name+' : importe Allongé comme position de départ du ventre.',module);
      for(const [kind,rows] of Object.entries(cfg.availableRows||{}))if(cfg.sheets[kind]&&rows.length<(C.directionRows?.(kind)||C.DIRECTIONS).length)add('warning',cfg.name+' · '+kind+' : directions partielles, une pose de repli est utilisée dans les autres orientations.',module);
      if(cfg.sheets.rollSide&&!cfg.sheets.lie)add('warning',cfg.name+' : importe Allongé pour le passage sur le flanc.',module);
      if((cfg.sheets.pantSit||cfg.sheets.scratchSit)&&!cfg.sheets.sit)add('warning',cfg.name+' : importe Assis pour le halètement et le grattage.',module);
      if(!cfg.freedom?.enabled&&cfg.homeNode&&!nodes.some(n=>n.id===cfg.homeNode))add('error',cfg.name+' : son point de départ a été supprimé.',module);
    }
    const places=s.dog.freedom?.enabled?root.CannelleLife.places(s):nodes;
    for(const [tag,label] of [['home','une maison'],['shelter','un abri'],['water','un point d’eau'],['sniff','des odeurs'],['play','un lieu de jeu']])if(!places.some(n=>n.tag===tag))add('warning','Ajoute '+label+' accessible pour enrichir les routines.','dog');
    if(s.items.some(i=>i.type==='roue'))for(const k of ['rim','cabin'])if(!s.wheel[k])add('error','Grande roue : '+(k==='rim'?'cercle':'nacelle')+' manquant.','wheel');
    return issues;
  }
  function load(src,{forExport=false}={}){return new Promise((resolve,reject)=>{
    const im=new Image(),preferred=root.CannelleLandRenderer?.optimizedSource(src)||src;
    let fallback=false;const timer=setTimeout(()=>{im.onload=im.onerror=null;reject(new Error('Chargement trop long'));},12000);
    // Export needs readable pixels; ordinary previews may still display a remote image.
    if(forExport&&!src.startsWith('data:'))im.crossOrigin='anonymous';
    im.decoding='async';im.onload=()=>{clearTimeout(timer);resolve(im);};
    im.onerror=()=>{if(!fallback&&preferred!==src){fallback=true;im.src=src;}else{clearTimeout(timer);reject(new Error('Image introuvable ou illisible'));}};im.src=preferred;
  });}
  async function readImage(file){if(file.size>8*1024*1024)throw new Error(file.name+' : 8 Mo maximum.');if(!['image/png','image/webp','image/jpeg'].includes(file.type))throw new Error('Utilise PNG, WebP ou JPEG, sans SVG.');const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('Lecture impossible'));r.readAsDataURL(file);});const im=await load(src);if(im.width*im.height>24000000)throw new Error('24 millions de pixels maximum.');return {src,im};}
  async function verify(s){const issues=audit(s),seen=new Map();for(const asset of assets(s)){try{if(!seen.has(asset.src)){const image=await load(asset.src);seen.set(asset.src,{width:image.width,height:image.height});}const im=seen.get(asset.src);if(asset.width&&(asset.path.startsWith('terrain.')?!terrainFits(im.width,im.height,s):(im.width!==asset.width||im.height!==asset.height)))throw new Error(`dimensions attendues ${asset.width} × ${asset.height}, reçues ${im.width} × ${im.height}`);}catch(e){issues.push({level:'error',text:asset.label+' : '+e.message,module:asset.path.startsWith('dog')?'dog':'terrain'});}}return issues;}
  async function portable(scene){
    const result=C.clone(scene),seen=new Map();
    async function embed(a){
      if(!a.src||a.src.startsWith('data:'))return a.src;
      if(!seen.has(a.src)){
        let data=await root.CannelleApprovedLighting?.exportImage(a.src)||null;const preferred=root.CannelleLandRenderer?.optimizedSource(a.src)||a.src;
        // Conserver les octets WebP/PNG, sans réencoder systématiquement en PNG.
        for(const source of data?[]:[...new Set([preferred,a.src])]){
          try{const response=await fetch(source);if(!response.ok)continue;const blob=await response.blob();
            if(!/^image\/(png|webp|jpeg)$/.test(blob.type))continue;
            data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Lecture impossible'));reader.readAsDataURL(blob);});
            // Vérifier aussi qu'une réponse HTTP valide contient bien une image lisible.
            await load(data);break;
          }catch{data=null;}
        }
        if(!data){
          try{const im=await load(a.src,{forExport:true}),canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;canvas.getContext('2d').drawImage(im,0,0);data=canvas.toDataURL('image/png');}
          catch{throw new Error('Impossible d’inclure l’image « '+a.label+' ». Utilise « Télécharger mon projet JSON » pour conserver tes positions et réglages avec les références aux images.');}
        }
        seen.set(a.src,data);
      }
      return seen.get(a.src);
    }
    for(const a of assets(result)){
      const data=await embed(a),keys=a.path.split('.'),last=keys.pop();let at=result;for(const k of keys)at=at[k];at[last]=data;
    }
    for(const cfg of Object.values(result.buildingHotspots||{}))if(cfg.image)cfg.image=await embed({src:cfg.image,label:'Icône d’un bâtiment'});
    return result;
  }

  function directionLayout(width,height,count){
    if(!Number.isInteger(count)||count<1||count>32||width<1||height<1)throw new Error('Dimensions ou nombre de poses invalides.');
    const cols=Math.ceil(count/2),ratio=width/height;
    const layouts=count===1?[{cols:1,rows:1,name:'pose'}]:[{cols:count,rows:1,name:'bande'},{cols,rows:2,name:'grille'}];
    const layout=layouts.find(v=>Math.abs(ratio/(v.cols/v.rows)-1)<.03);
    if(!layout&&count===1)throw new Error('Une image carrée contenant une seule pose est attendue pour cette direction.');
    if(!layout)throw new Error(`Format attendu : une bande de ${count} cases ou une grille de ${cols} colonnes × 2 lignes, avec des cases carrées et sans marge extérieure.`);
    if(width/layout.cols<16||height/layout.rows<16)throw new Error('Les cases source sont trop petites.');
    return {...layout,cells:Array.from({length:count},(_,i)=>{const col=i%layout.cols,row=Math.floor(i/layout.cols),x=Math.round(col*width/layout.cols),y=Math.round(row*height/layout.rows);return {x,y,w:Math.round((col+1)*width/layout.cols)-x,h:Math.round((row+1)*height/layout.rows)-y};})};
  }
  function directionCanvas(im,cfg,kind){
    const layout=directionLayout(im.width,im.height,cfg.frames[kind]),canvas=document.createElement('canvas');
    canvas.width=cfg.frame*cfg.frames[kind];canvas.height=cfg.frame;const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
    layout.cells.forEach((c,j)=>g.drawImage(im,c.x,c.y,c.w,c.h,j*cfg.frame,0,cfg.frame,cfg.frame));
    return canvas;
  }
  function frontAtlas(im,cfg,kind){
    const count=C.sourceCount?.(kind)||cfg.frames[kind],canvas=document.createElement('canvas');
    if(im.width===count*cfg.frame&&im.height===8*cfg.frame){canvas.width=im.width;canvas.height=im.height;canvas.getContext('2d').drawImage(im,0,0);return canvas;}
    const layout=directionLayout(im.width,im.height,count);
    canvas.width=count*cfg.frame;canvas.height=cfg.frame*8;
    const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
    for(let row=0;row<8;row++)layout.cells.forEach((c,col)=>g.drawImage(im,c.x,c.y,c.w,c.h,col*cfg.frame,row*cfg.frame,cfg.frame,cfg.frame));
    return canvas;
  }
  function describe(kind){
    const descriptions={weakWalk:'Marche avec le cou abaissé et un regard fatigué. Utilisée quand la satiété ou l’hydratation descend à 50 %. Le déplacement et la cadence ralentissent progressivement.',severeWeakWalk:'Marche avec le cou très abaissé. À 20 % de satiété ou d’hydratation, la cadence et la vitesse cible sont divisées par deux. Les huit directions sont disponibles.',clickLookSit:'Cannelle reste assise, tourne le regard vers le joueur, puis revient exactement à sa pose assise neutre.',clickLookLie:'Cannelle reste allongée, tourne le regard vers le joueur, puis revient à sa pose allongée neutre, avec la caméra en plongée.',headTilt:'Debout : regarde le joueur, penche légèrement la tête, puis revient en sens inverse à sa pose neutre. Déclenché au clic.',carry:'Porté par le joueur après un appui long. Ce pack contient la pose de face, pattes relâchées dans le vide. Les autres orientations restent importables. L’orientation la plus proche de celle de Cannelle est conservée pendant le portage ; une diagonale rejoint une direction cardinale. La dernière pose reste affichée pendant le clic maintenu.',putDown:'Trois poses de face : pattes qui touchent le sol, légère flexion, retour debout. Jouées une seule fois au relâchement, puis Cannelle reprend sa routine. Même taille et ancrage que Debout.',walk:'Deux pas alternés. Utilisés pendant ses promenades libres ; garde le corps et les appuis alignés.',idle:'Debout immobile. Pose de base entre deux activités et avant les réactions au joueur.',sit:'Position assise finale. Cannelle observe ou se repose ; ne fournis pas une transition ici.',lie:'Position allongée finale, éveillé. Sert au repos, aux caresses et au départ du sommeil.',sitDown:'Intermédiaire debout → assis. La pose debout et la pose assise sont reprises automatiquement ; le retour se lit à l’envers.',lieDown:'Intermédiaire debout → allongé. L’avant descend ; les poses de départ et d’arrivée sont déjà réutilisées.',run:'Trois étapes de course. Utilisées pour de courts élans et pour rejoindre un refuge sous la pluie.',sniffWalk:'Deux pas réellement alternés avec le museau baissé. Apparaît au cours de la promenade.',sniff:'Reniflement sur place à l’arrêt. Les pattes restent fixes, la tête explore le sol.',sleep:'Allongé endormi. Utilisé la nuit, à la maison ou dans un lieu de repos extérieur.',scratchSit:'Grattage avec la patte arrière, uniquement assis. Bas, gauche, haut, droite ; aucune diagonale.',pantSit:'Assis, bouche ouverte et respiration. Uniquement de face après un repos assis.',play:'Invitation au jeu face au joueur. Quatre poses jouées deux fois, puis la queue prolonge l’invitation.',playTail:'Deux positions de queue après l’appel au jeu. Le tout reste visible au moins dix secondes.',rollSide:'Trois étapes allongé → sur le flanc. Départ depuis Allongé, retour inversé.',offerBelly:'Étirement depuis le flanc pour présenter le ventre. Réutilise la dernière caresse sur le flanc.',bellyRub:'Réaction à une caresse du ventre. Avance jusqu’à la dernière image, la maintient pendant la caresse, puis revient en sens inverse à l’arrêt ou au relâchement.',yawn:'Bâillement debout, bouche qui s’ouvre puis se referme. Occasionnel à l’arrêt, favorisé par la fatigue.',lick:'Langue sur le côté puis au milieu, retour bouche fermée. Occasionnel à l’arrêt.',clickLook:'Le corps garde sa direction, cou et tête se tournent vers le joueur. Déclenché par un clic.',shake:'Ébrouement du corps avec la tête alternant les côtés. Peut se produire après la pluie.',stretch:'Étirement au réveil : avance jusqu’à la pose étirée, puis rejoue les images en sens inverse pour revenir debout.',greet:'Salut lors d’une rencontre avec un autre animal sociable.',drink:'Boire, tête baissée. Déclenché à un point d’eau accessible quand il a soif ou par le joueur.',eat:'Manger. Uniquement après un repas demandé ; aucune dépense automatique.',pee:'Faire pipi dans un coin à l’écart des chemins et des entrées. Patte arrière levée, maintien, puis retour en sens inverse. Sans jet. Sept directions validées ; depuis la face, Cannelle se tourne vers une direction disponible.',poop:'Faire ses besoins à l’écart. Trois étapes : abaisser l’arrière, posture accroupie, relèvement. Image encore à produire.',sleepDown:'Baisser la tête entre Allongé et Dormir. Intermédiaire facultatif, utilisé aussi en sens inverse.',sitLie:'Intermédiaire direct assis → allongé ; sinon le moteur repasse par debout.',sniffWalkDown:'Abaisser le museau entre marche et marche reniflante. Facultatif.',runStart:'Démarrage entre marche et course. Facultatif.',clickTurn:'Rotation du cou et de la tête vers le joueur avant le regard. Facultatif.'};
    if(kind.startsWith('pet')){const pose=kind.startsWith('petSit')?'assis':kind.startsWith('petLie')?'allongé':kind.startsWith('petSideHead')?'sur le flanc':'debout';const zone={CheekRight:'visage à droite',NeckLeft:'cou à gauche',PawRight:'patte à droite',Cheek:'visage à gauche',Center:'milieu du crâne',Chin:'sous le menton',Neck:'cou à droite',Paw:'patte gauche',Back:'dos'}[kind.replace(/^pet(Stand|Sit|Lie)/,'')]||(kind.endsWith('Left')?'tête à gauche':kind.endsWith('Right')?'tête à droite':'tête');return 'Caresse '+zone+', '+pose+'. Garde cette posture de base : seule la réaction bouge. Dernière pose maintenue tant que le clic reste appuyé, puis retour en sens inverse.';}
    return descriptions[kind]||'Geste déclenché pendant une interaction avec le joueur.';
  }
  function strips(cfg,kind,done){
    const front=C.frontOnly(kind),directionRows=C.directionRows?.(kind)||[0,1,2,3,4,5,6,7];
    const d=document.createElement('dialog');d.className='ld-care-dialog ld-asset-dialog';d.setAttribute('aria-label','Assembler une animation');
    d.innerHTML='<h2>Assembler les 8 directions</h2><p>'+(cfg.frames[kind]===1?'Une seule image carrée par direction, contenant la pose choisie. Aucun découpage en plusieurs poses n’est nécessaire.':'Une image par direction : grille de '+Math.ceil(cfg.frames[kind]/2)+' colonnes × 2 lignes, ou ancienne bande de '+cfg.frames[kind]+' cases. Les étapes se lisent de gauche à droite, puis sur la ligne suivante.')+'</p><p>Les cases sont converties en '+cfg.frame+' × '+cfg.frame+' px, sans lissage. Utilise Aligner les poses pour corriger leur position et leur taille avant assemblage. Le dessin lui-même reste inchangé.</p><div class="ld-strips"></div><p role="status" aria-live="polite">Tu peux vérifier une seule direction avant de fournir les huit.</p><div class="ld-care-actions"><button data-assemble>Assembler et importer</button><button data-close>Fermer</button></div>';
    if(C.transitionPose(kind)&&cfg.frames[kind]===1)d.querySelector('p').textContent='Une seule image carrée intermédiaire par direction. Les poses Debout et '+(kind==='sitDown'?'Assis':'Allongé')+' déjà importées seront réutilisées pour la transition et le retour. Vérifie l’enchaînement pour comparer leur taille et leur ancrage.';
    const rows=directionRows.map(i=>['S · face au joueur','SO','O · gauche','NO','N · dos','NE','E · droite','SE'][i]),files=new Array(rows.length),edits=new Array(rows.length),counts=rows.map(()=>cfg.frames[kind]);
    const note=document.createElement('p');note.textContent='Import partiel accepté. Les directions déjà chargées sont conservées. Pour les déplacements uniquement, les directions droites absentes peuvent être obtenues par miroir des gauches. Une direction sans image utilisera la pose de repli.';d.querySelector('.ld-strips').before(note);
    if(front){d.querySelector('h2').textContent='Importer les poses face au joueur';d.querySelector('p').textContent=cfg.frames[kind]+' poses vers le bas : bande horizontale ou grille sur deux lignes. Aucune autre direction à fournir. Pour les caresses, importe séparément les côtés gauche et droit, sans miroir automatique.';d.querySelector('[role=status]').textContent='Tu peux aligner les poses avant leur import.';}
    if(kind==='carry'){d.querySelector('h2').textContent='Porté en l’air · quatre directions';d.querySelector('p').textContent='Une image carrée par direction : Bas, Gauche, Haut, Droite. Aucune diagonale. Tu peux aussi fournir plusieurs étapes : la dernière reste maintenue.';d.querySelector('[role=status]').textContent='Importe les quatre directions, ou commence par une seule.';note.textContent='Chaque direction possède son propre import, sans miroir automatique. Les directions déjà importées sont conservées.';}
    if(kind==='scratchSit'){d.querySelector('h2').textContent='Grattage assis · quatre directions';d.querySelector('p').textContent='4 poses par direction, en grille 2 × 2 ou bande. Fournis S, O et N. E peut être importée ou créée par miroir de O. Aucune diagonale.';}
    if(kind.startsWith('pet')||kind==='bellyRub'){d.querySelector('h2').textContent='Importer une réaction de caresse';d.querySelector('p').textContent='Une planche face au joueur pour cette posture et ce côté précis. Importe les étapes de réaction, sans ajouter la pose neutre : elle est déjà réutilisée. Délimite la zone dans « Dessiner les zones de caresse ».';}
    const tutorial=document.createElement('section');tutorial.className='ld-animation-help';tutorial.innerHTML='<strong>'+((root.CannelleLife?.STATES[kind]||[])[0]||kind)+'</strong>';const explanation=document.createElement('p');explanation.textContent=describe(kind);tutorial.append(explanation);d.querySelector('h2').after(tutorial);const steps=document.createElement('p');steps.className='ld-import-steps';steps.textContent='1 · Choisis une image par direction   →   2 · Vérifie et aligne   →   3 · Importe';tutorial.after(steps);
    async function directionImage(i){if(edits[i])return load(edits[i].src);return (await readImage(files[i])).im;}
    rows.forEach((label,i)=>{const row=document.createElement('div');row.className='ld-direction-card';const thumb=document.createElement('img');thumb.className='ld-direction-thumb';thumb.alt='Aperçu de la direction '+label;thumb.hidden=true;row.append(thumb);const l=document.createElement('label');l.textContent=label;const input=document.createElement('input');input.type='file';input.accept='image/png,image/webp';input.setAttribute('aria-label','Direction '+label);input.onchange=()=>{files[i]=input.files[0];edits[i]=null;view.disabled=align.disabled=!files[i];align.textContent='Aligner les poses';const file=files[i];thumb.hidden=true;if(file)readImage(file).then(({src})=>{if(files[i]!==file)return;thumb.src=src;thumb.hidden=false;d.querySelector('[role=status]').textContent=files.filter(Boolean).length+' direction(s) prête(s). Vérifie l’alignement puis importe.';}).catch(e=>{d.querySelector('[role=status]').textContent=e.message;});};l.append(input);row.append(l);const countLabel=document.createElement('label');countLabel.textContent='Poses dans cette image ';const countInput=document.createElement('input');countInput.type='number';countInput.min=1;countInput.max=32;countInput.value=counts[i];countInput.disabled=front;countInput.onchange=()=>{counts[i]=Math.max(1,Math.min(32,Math.floor(Number(countInput.value)||1)));countInput.value=counts[i];edits[i]=null;};countLabel.append(countInput);row.append(countLabel);const view=document.createElement('button');view.textContent='Vérifier cette direction';view.dataset.directionPreview=String(i);view.disabled=true;view.onclick=async()=>{view.disabled=true;try{if(!files[i]||!['image/png','image/webp'].includes(files[i].type))throw new Error('Utilise un PNG ou WebP transparent.');const im=await directionImage(i),canvas=directionCanvas(im,{...cfg,frames:{...cfg.frames,[kind]:counts[i]}},kind);if(!d.isConnected)return;preview({...cfg,frames:{...cfg.frames,[kind]:counts[i]},sheets:{...cfg.sheets,[kind]:canvas.toDataURL('image/png')}},kind,label,directionRows[i]);}catch(e){d.querySelector('[role=status]').textContent=e.message;}finally{view.disabled=!files[i];}};const align=document.createElement('button');align.textContent='Aligner les poses';align.dataset.directionAlign=String(i);align.disabled=true;align.onclick=async()=>{align.disabled=true;try{if(!root.CannellePoseEditor)throw new Error('Recharge la page après avoir installé land-pose-editor.js.');if(!files[i]||!['image/png','image/webp'].includes(files[i].type))throw new Error('Utilise un PNG ou WebP transparent.');const original=files[i],source=edits[i]?null:(await readImage(original)).src;if(!d.isConnected||files[i]!==original)return;root.CannellePoseEditor.open({src:source,project:edits[i]?.project,count:counts[i],frame:cfg.frame,done:(src,project)=>{if(!d.isConnected||files[i]!==original)return false;edits[i]={src,project};align.textContent='Poses corrigées · modifier';d.querySelector('[role=status]').textContent=label+' : réglages appliqués. Clique sur Assembler et importer pour enregistrer la planche dans la scène.';}});}catch(e){d.querySelector('[role=status]').textContent=e.message;}finally{align.disabled=!files[i];}};row.append(view,align);d.querySelector('.ld-strips').append(row);});
    d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>d.remove();d.querySelector('[data-assemble]').onclick=async()=>{
      const status=d.querySelector('[role=status]'),button=d.querySelector('[data-assemble]');if(!files.some(Boolean)){status.textContent='Choisis au moins une direction à importer.';return;}
      button.disabled=true;try{
        const count=Math.max(cfg.sheets[kind]?cfg.frames[kind]:1,...counts.filter((_,i)=>files[i]));
        const canvas=document.createElement('canvas');canvas.width=cfg.frame*count;canvas.height=cfg.frame*8;if(canvas.width*canvas.height>24000000)throw new Error('La planche dépasse 24 millions de pixels.');const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
        const available=new Set();
        if(cfg.sheets[kind]){const old=await load(cfg.sheets[kind]);if(old.width===cfg.frames[kind]*cfg.frame&&old.height===8*cfg.frame){for(const row of cfg.availableRows?.[kind]||directionRows){for(let j=0;j<count;j++)g.drawImage(old,Math.min(cfg.frames[kind]-1,Math.floor(j*cfg.frames[kind]/count))*cfg.frame,row*cfg.frame,cfg.frame,cfg.frame,j*cfg.frame,row*cfg.frame,cfg.frame,cfg.frame);available.add(row);}}}
        for(let i=0;i<8;i++){
          if(!front&&!directionRows.includes(i))continue;
          let sourceRow=front?0:directionRows.indexOf(i),mirror=false;
          if(kind!=='carry'&&!files[sourceRow]&&!available.has(i)&&i>=5){sourceRow=directionRows.indexOf(8-i);mirror=sourceRow>=0&&!!files[sourceRow];}
          if(!files[sourceRow])continue;
          if(!['image/png','image/webp'].includes(files[sourceRow].type))throw new Error(rows[sourceRow]+' : utilise PNG ou WebP.');
          const im=await directionImage(sourceRow),layout=directionLayout(im.width,im.height,counts[sourceRow]);g.clearRect(0,i*cfg.frame,canvas.width,cfg.frame);
          for(let j=0;j<count;j++){const cell=layout.cells[Math.min(layout.cells.length-1,Math.floor(j*layout.cells.length/count))];g.save();if(mirror){g.translate((2*j+1)*cfg.frame,0);g.scale(-1,1);}g.drawImage(im,cell.x,cell.y,cell.w,cell.h,j*cfg.frame,i*cfg.frame,cfg.frame,cfg.frame);g.restore();}available.add(i);
        }
        if(!d.isConnected)return;const src=canvas.toDataURL('image/png');if(src.length>12*1024*1024)throw new Error('La planche assemblée est trop lourde. Utilise des images optimisées.');if(done(src,[...available].sort(),count)!==false)d.close();
      }catch(e){status.textContent=e.message;}finally{button.disabled=false;}
    };
    document.body.append(d);d.showModal();
  }
  function preview(cfg,kind,singleDirection=null,directionRow=0){
    if(kind==='play'&&!singleDirection)return playPreview(cfg);
    if(C.frontOnly(kind)&&!singleDirection){singleDirection='S · face au joueur';directionRow=0;}
    const combined=Boolean(C.transitionPose(kind)&&cfg.frames[kind]===1),sequence=C.animationSequence(cfg,kind),count=sequence.length;
    const d=document.createElement('dialog');d.className='ld-care-dialog';
    d.innerHTML='<h2>Vérifier l’animation</h2><p></p><canvas class="ld-sprite-preview" width="320" height="320"></canvas><label>Direction <select data-direction></select></label><label data-sense-label>Sens <select data-sense><option value="down">Se poser</option><option value="up">Se relever</option></select></label><label>Étape <input type="range" min="0" max="'+(count-1)+'" value="0"></label><div class="ld-care-actions"><button data-play>Pause</button><button data-close>Fermer</button></div><p role="status"></p>';
    d.querySelector('p').textContent=combined?'Debout → Intermédiaire → '+(kind==='sitDown'?'Assis':'Allongé')+'. Choisis Se relever pour lire le retour. Mets en pause et change d’étape pour comparer la taille et l’ancrage. Aucun trajet nécessaire.':'Contrôle les pieds, les raccords et la silhouette dans chaque direction. Ce lecteur utilise uniquement la planche sélectionnée : aucune image d’attente ni aucun trajet ne sont nécessaires.';
    const select=d.querySelector('[data-direction]'),sense=d.querySelector('[data-sense]'),range=d.querySelector('input'),play=d.querySelector('[data-play]'),status=d.querySelector('[role=status]');
    d.querySelector('[data-sense-label]').hidden=!C.transitionPose(kind);
    (singleDirection?[singleDirection]:(C.directionRows?.(kind)||[0,1,2,3,4,5,6,7]).map(i=>C.DIRECTIONS[i])).forEach((v,i)=>{const o=document.createElement('option');o.value=singleDirection?directionRow:(C.directionRows?.(kind)||[0,1,2,3,4,5,6,7])[i];o.textContent=v.toUpperCase();select.append(o);});
    if(count===1){range.parentElement.hidden=true;play.hidden=true;d.querySelector('h2').textContent='Vérifier la pose';}
    const canvas=d.querySelector('canvas'),g=canvas.getContext('2d'),images=new Map(),warnings=[];
    let playing=count>1,frame=0,raf=0,last=null,closed=false;
    const describe=()=>{
      const index=sense.value==='up'?count-1-frame:frame;
      const label=combined?['Debout','Intermédiaire',kind==='sitDown'?'Assis':'Allongé'][index]:count===1?'Une seule pose · image fixe.':'Étape '+(index+1)+' / '+count;
      status.textContent=label+(warnings.length?' · '+warnings.join(' · '):'');
    };
    range.oninput=()=>{playing=false;frame=+range.value;play.textContent='Lire';describe();};
    play.onclick=()=>{playing=!playing;last=null;play.textContent=playing?'Pause':'Lire';};
    sense.onchange=()=>{frame=0;range.value=0;last=null;describe();};
    const draw=now=>{
      if(closed)return;
      if(last===null)last=now;
      if(playing&&now-last>=1000/cfg.rates[kind]){frame=(frame+Math.floor((now-last)*cfg.rates[kind]/1000))%count;range.value=frame;last=now;describe();}
      const sample=sequence[sense.value==='up'?count-1-frame:frame],im=images.get(sample.kind)||images.get(kind);
      const actualKind=images.has(sample.kind)?sample.kind:kind,row=singleDirection&&actualKind===kind?0:+select.value;
      g.clearRect(0,0,320,320);g.imageSmoothingEnabled=false;
      if(im)C.drawPose(g,im,cfg,{kind:actualKind,frame:actualKind===sample.kind?sample.frame:0,row:singleDirection?directionRow:row},0,0,320,row);
      g.strokeStyle='#dfc394';g.beginPath();g.moveTo(0,cfg.anchorY*320);g.lineTo(320,cfg.anchorY*320);g.moveTo(cfg.anchorX*320,0);g.lineTo(cfg.anchorX*320,320);g.stroke();
      raf=requestAnimationFrame(draw);
    };
    d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>{closed=true;cancelAnimationFrame(raf);d.remove();};document.body.append(d);d.showModal();
    if(combined){
      if(!cfg.sheets.idle)warnings.push(cfg.sheets.walk?'Debout utilise la première pose de marche':'Pose debout manquante : aperçu partiel');
      if(!cfg.sheets[C.transitionPose(kind)])warnings.push('Pose finale manquante : aperçu partiel');
    }
    Promise.all([...new Set([kind,...sequence.map(v=>v.kind)])].map(async key=>{
      if(!cfg.sheets[key])return;
      try{const im=await load(cfg.sheets[key]),rows=singleDirection&&key===kind&&!C.frontOnly(key)?1:C.frontOnly(key)&&im.height===cfg.frame?1:8;
        if(im.width!==cfg.frame*cfg.frames[key]||im.height!==cfg.frame*rows)throw new Error('dimensions incorrectes');
        if(!closed)images.set(key,im);
      }catch(e){warnings.push(key+' : '+e.message);}
    })).then(()=>{if(closed)return;describe();raf=requestAnimationFrame(draw);});
  }
  function playPreview(cfg){
    const duration=C.playDuration(cfg),end=duration+.4,d=document.createElement('dialog');d.className='ld-care-dialog';
    d.innerHTML='<h2>Appel au jeu · face au joueur</h2><p>Deux cycles de jeu en 3 secondes, puis dix cycles de queue. Retour debout après '+duration+' secondes. Aucun trajet nécessaire.</p><canvas class="ld-sprite-preview" width="320" height="320"></canvas><label>Temps (secondes) <input type="range" min="0" max="'+end+'" step="0.05" value="0"></label><div class="ld-care-actions"><button data-play>Pause</button><button data-restart>Recommencer</button><button data-close>Fermer</button></div><p role="status"></p>';
    const range=d.querySelector('input'),button=d.querySelector('[data-play]'),status=d.querySelector('[role=status]'),g=d.querySelector('canvas').getContext('2d'),images=new Map(),warnings=[];
    let time=0,last=null,playing=true,closed=false,raf=0;
    range.oninput=()=>{time=+range.value;playing=false;button.textContent='Lire';};
    button.onclick=()=>{if(time>=end)time=0;playing=!playing;last=null;button.textContent=playing?'Pause':'Lire';};
    d.querySelector('[data-restart]').onclick=()=>{time=0;last=null;playing=true;button.textContent='Pause';};
    d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>{closed=true;cancelAnimationFrame(raf);d.remove();};
    document.body.append(d);d.showModal();
    if(!cfg.sheets.playTail)warnings.push('Queue manquante : dernière pose de jeu maintenue');
    if(!cfg.sheets.idle&&!cfg.sheets.walk)warnings.push('Debout manquant : dernière pose de jeu maintenue');
    const draw=now=>{if(closed)return;if(last!==null&&playing)time=Math.min(end,time+(now-last)/1000);last=now;if(time>=end){playing=false;button.textContent='Rejouer';}range.value=time;
      const sample=C.playSample(cfg,time),key=[sample.kind,'play','idle','walk'].find(k=>images.has(k)),im=images.get(key),frame=key===sample.kind?sample.frame:key==='play'?cfg.frames.play-1:0;
      g.clearRect(0,0,320,320);g.imageSmoothingEnabled=false;if(im)C.drawPose(g,im,cfg,{kind:key,frame,row:0},0,0,320);
      g.strokeStyle='#dfc394';g.beginPath();g.moveTo(0,cfg.anchorY*320);g.lineTo(320,cfg.anchorY*320);g.moveTo(cfg.anchorX*320,0);g.lineTo(cfg.anchorX*320,320);g.stroke();
      status.textContent=sample.label+' · '+time.toFixed(1)+' / '+duration+' s'+(warnings.length?' · '+warnings.join(' · '):'');raf=requestAnimationFrame(draw);
    };
    Promise.all(['play','playTail','idle','walk'].map(async key=>{if(!cfg.sheets[key])return;try{const im=await load(cfg.sheets[key]);if(im.width!==cfg.frame*cfg.frames[key]||im.height!==cfg.frame*8)throw Error('dimensions incorrectes');if(!closed)images.set(key,im);}catch(e){warnings.push(key+' : '+e.message);}})).then(()=>{if(!closed)raf=requestAnimationFrame(draw);});
  }
  function buildingEditor(scene,source,done){
    const item=C.clone(source),d=document.createElement('dialog');d.className='ld-care-dialog ld-building-editor';d.setAttribute('aria-label','Taille, contour et entrée du bâtiment');
    item.collision=C.clone(C.collisionShape(item));item.entrance=C.clone(C.entranceShape(item));
    let im=null,closed=false,mode='adjust',pending=[],vertex=-1,drag=null,space=false,ratio=item.height/item.width,zoom=1,view={scale:1,x:0,y:0};
    d.innerHTML='<div class="ld-care-head"><div><small>BÂTIMENT SÉLECTIONNÉ</small><h2>Taille, contour et entrée</h2></div><button data-close aria-label="Fermer">×</button></div><p>Trace en rouge la base occupée au sol : Cannelle la contournera. Place ensuite le carré vert juste devant la porte, hors du contour rouge. Les parties hautes de l’image restent visibles quand Cannelle passe derrière.</p><div class="ld-building-layout"><div><canvas width="760" height="600" tabindex="0" aria-label="Tracer le contour au sol et placer la zone d’entrée"></canvas><p>Molette : zoom · espace + glisser : déplacer la vue</p><label class="ld-field">Zoom de travail<input data-zoom type="range" min=".5" max="3" step=".1" value="1"></label><div class="ld-building-tools"><button data-mode="adjust">Ajuster les points</button><button data-mode="outline">Tracer le contour</button><button data-mode="entry">Dessiner l’entrée</button><button data-finish>Fermer le contour</button><button data-back>Retirer le dernier point</button><button data-remove>Supprimer le point sélectionné</button></div></div><section><h3>Dimensions de l’image</h3><label class="ld-field">Largeur sur la carte<input data-size="width" type="number" min="1" max="2000" step="1"></label><label class="ld-field">Hauteur sur la carte<input data-size="height" type="number" min="1" max="2000" step="1"></label><label><input data-ratio type="checkbox" checked> Conserver les proportions</label><button data-image-ratio>Reprendre les proportions de l’image</button><h3>Le carré d’entrée</h3><p>En mode ajustement, glisse le carré pour le déplacer. Son coin inférieur droit permet de l’agrandir. Le point au centre est la destination de Cannelle et des chemins.</p><button data-entry-reset>Entrée devant la base</button><button data-outline-reset>Reprendre l’emprise rectangulaire</button><p>La taille et les limites seront aussi utilisées par défaut pour les prochains exemplaires de ce type dans l’atelier et la boutique. Les exemplaires déjà posés gardent leurs propres réglages.</p></section></div><p role="status" aria-live="polite"></p><div class="ld-care-actions"><button data-apply>Appliquer et définir les valeurs par défaut</button><button data-close>Annuler</button></div>';
    const canvas=d.querySelector('canvas'),g=canvas.getContext('2d'),status=d.querySelector('[role=status]');
    const say=t=>status.textContent=t;
    function sync(){for(const el of d.querySelectorAll('[data-size]'))el.value=Math.round(item[el.dataset.size]*100)/100;d.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));d.querySelector('[data-finish]').disabled=mode!=='outline'||pending.length<3;d.querySelector('[data-back]').disabled=!pending.length;d.querySelector('[data-remove]').disabled=vertex<0||item.collision.length<=3;}
    function fit(){const e=item.entrance,points=[[0,0],[1,1],...item.collision,[e.x,e.y],[e.x+e.w,e.y+e.h]],xs=points.map(p=>p[0]*item.width),ys=points.map(p=>p[1]*item.height),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);view.scale=Math.min(660/(right-left||1),510/(bottom-top||1))*zoom;view.x=380-(left+right)/2*view.scale;view.y=300-(top+bottom)/2*view.scale;}
    const at=p=>[view.x+p[0]*item.width*view.scale,view.y+p[1]*item.height*view.scale];
    const point=e=>{const b=canvas.getBoundingClientRect();return [((e.clientX-b.left)*760/b.width-view.x)/(item.width*view.scale),((e.clientY-b.top)*600/b.height-view.y)/(item.height*view.scale)];};
    function polygon(points,closed,fill){if(!points.length)return;g.beginPath();points.forEach((p,j)=>{const q=at(p);j?g.lineTo(...q):g.moveTo(...q);});if(closed)g.closePath();if(fill){g.fillStyle=fill;g.fill();}g.strokeStyle='#ff847b';g.lineWidth=2;g.stroke();points.forEach((p,j)=>{const q=at(p);g.beginPath();g.arc(...q,j===vertex?6:4,0,Math.PI*2);g.fillStyle=j===vertex?'#fff1a6':'#ff847b';g.fill();});}
    function draw(){if(closed)return;g.clearRect(0,0,760,600);const pos=at([0,0]),w=item.width*view.scale,h=item.height*view.scale;if(im)g.drawImage(im,...pos,w,h);else{g.strokeStyle='#c5d7ca';g.strokeRect(...pos,w,h);}polygon(item.collision,true,'#ff63472e');if(pending.length)polygon(pending,false);const e=item.entrance,a=at([e.x,e.y]),b=at([e.x+e.w,e.y+e.h]),center=at([e.x+e.w/2,e.y+e.h/2]);g.fillStyle='#7ae6ae44';g.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);g.strokeStyle='#9cf0bf';g.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);g.fillStyle='#ceffdf';g.fillRect(b[0]-5,b[1]-5,10,10);g.beginPath();g.arc(...center,4,0,Math.PI*2);g.fill();sync();}
    function finish(){if(!C.shapeSimple(pending)){say('Ajoute au moins trois points sans croisement avant de fermer.');return;}item.collision=C.clone(pending);pending=[];vertex=-1;mode='adjust';fit();draw();say('Contour fermé. Glisse les points pour affiner, puis place l’entrée.');}
    canvas.onpointerdown=e=>{if(e.button===1||space){e.preventDefault();canvas.focus();canvas.setPointerCapture(e.pointerId);drag={kind:'pan',id:e.pointerId,x:e.clientX,y:e.clientY,vx:view.x,vy:view.y};return;}if(e.button!==0)return;const p=point(e);canvas.focus();canvas.setPointerCapture(e.pointerId);if(mode==='outline'){if(pending.length>=64){say('Le contour peut contenir au maximum 64 sommets.');return;}pending.push(p);draw();return;}if(mode==='entry'){drag={kind:'new-entry',start:p,id:e.pointerId};return;}const q=at(p),entry=item.entrance,end=at([entry.x+entry.w,entry.y+entry.h]);if(Math.hypot(q[0]-end[0],q[1]-end[1])<12){drag={kind:'size-entry',id:e.pointerId};return;}if(p[0]>=entry.x&&p[0]<=entry.x+entry.w&&p[1]>=entry.y&&p[1]<=entry.y+entry.h){drag={kind:'entry',dx:p[0]-entry.x,dy:p[1]-entry.y,id:e.pointerId};return;}vertex=item.collision.findIndex(v=>{const a=at(v);return Math.hypot(a[0]-q[0],a[1]-q[1])<12;});if(vertex>=0)drag={kind:'vertex',id:e.pointerId};draw();};
    canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;if(drag.kind==='pan'){const rect=canvas.getBoundingClientRect();view.x=drag.vx+(e.clientX-drag.x)*760/rect.width;view.y=drag.vy+(e.clientY-drag.y)*600/rect.height;draw();return;}const p=point(e),en=item.entrance;if(drag.kind==='vertex')item.collision[vertex]=p;if(drag.kind==='entry'){en.x=p[0]-drag.dx;en.y=p[1]-drag.dy;}if(drag.kind==='size-entry'){en.w=Math.max(.001,p[0]-en.x);en.h=Math.max(.001,p[1]-en.y);}if(drag.kind==='new-entry'){const a=drag.start;item.entrance={x:Math.min(p[0],a[0]),y:Math.min(p[1],a[1]),w:Math.max(.001,Math.abs(p[0]-a[0])),h:Math.max(.001,Math.abs(p[1]-a[1]))};}draw();};
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{if(drag?.kind==='new-entry')mode='adjust';drag=null;draw();};
    canvas.onkeydown=e=>{if(e.code==='Space'){space=true;e.preventDefault();}if(e.key==='Enter'&&mode==='outline'){e.preventDefault();finish();}};
    canvas.onkeyup=e=>{if(e.code==='Space')space=false;};canvas.onblur=()=>space=false;canvas.addEventListener('wheel',e=>{e.preventDefault();const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*760/rect.width,y=(e.clientY-rect.top)*600/rect.height,next=Math.max(.5,Math.min(3,zoom*Math.exp(-e.deltaY*.001))),f=next/zoom;view.x=x-(x-view.x)*f;view.y=y-(y-view.y)*f;view.scale*=f;zoom=next;d.querySelector('[data-zoom]').value=zoom;draw();},{passive:false});
    d.oninput=e=>{const el=e.target;if(el.hasAttribute('data-zoom')){zoom=Number(el.value);fit();draw();}if(el.dataset.size&&el.value&&el.checkValidity()){const key=el.dataset.size;item[key]=Number(el.value);if(d.querySelector('[data-ratio]').checked)item[key==='width'?'height':'width']=key==='width'?item.width*ratio:item.height/ratio;else ratio=item.height/item.width;fit();draw();}};
    d.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-close')){d.close();return;}if(b.dataset.mode){mode=b.dataset.mode;pending=[];vertex=-1;say(mode==='outline'?'Clique les sommets au sol, puis « Fermer le contour ».':mode==='entry'?'Clique et glisse pour dessiner le carré devant la porte.':'Glisse un sommet rouge ou le carré vert.');}if(b.hasAttribute('data-finish'))finish();if(b.hasAttribute('data-back'))pending.pop();if(b.hasAttribute('data-remove')&&vertex>=0&&item.collision.length>3){item.collision.splice(vertex,1);vertex=-1;}if(b.hasAttribute('data-image-ratio')&&im){ratio=im.naturalHeight/im.naturalWidth;item.height=item.width*ratio;fit();}if(b.hasAttribute('data-outline-reset')){delete item.collision;item.collision=C.clone(C.collisionShape(item));fit();}if(b.hasAttribute('data-entry-reset')){const maxY=Math.max(...item.collision.map(p=>p[1])),centerX=(Math.min(...item.collision.map(p=>p[0]))+Math.max(...item.collision.map(p=>p[0])))/2;item.entrance={x:centerX-8/item.width,y:maxY+6/item.height,w:16/item.width,h:16/item.height};fit();}if(b.hasAttribute('data-apply')){if(pending.length){say('Ferme ton contour avant d’appliquer.');return;}try{const next=C.clone(scene),index=next.items.findIndex(i=>i.id===item.id);next.items[index]=item;C.validate(next);const err=C.canPlace(next,item);if(err)throw Error(err);const door=C.doorPoint(next,item);if(![[0,0],[-5,0],[5,0],[0,-5],[0,5]].every(([x,y])=>C.pathClear(next,[door[0]+x,door[1]+y],[door[0]+x,door[1]+y])))throw Error('L’entrée est dans un obstacle ou trop proche du contour. Décale le carré un peu devant la base.');if(done(C.clone(item))!==false)d.close();else say('Modification refusée : vérifie les raccords ou les obstacles autour du bâtiment.');}catch(error){say(error.message);}return;}draw();};
    d.onclose=()=>{closed=true;d.remove();};document.body.append(d);d.showModal();fit();draw();const src=C.itemSources(scene,item).base;if(src)load(src).then(image=>{if(!closed){im=image;draw();}}).catch(()=>say('L’image n’a pas pu être chargée. Les contours restent réglables.'));
  }
  function wheelEditor(scene,done){
    const draft=C.clone(scene.wheel),d=document.createElement('dialog');d.className='ld-care-dialog ld-wheel-editor';d.setAttribute('aria-label','Éditeur de la grande roue');
    let selected=0,playing=false,angle=draft.phase||0,raf=0,last=0,closed=false,drag=null,mode='move',view={x:0,y:0,scale:1};
    const inputs=[['cx','Centre X',-1000,1000,1],['cy','Centre Y',-1000,1000,1],['diameter','Diamètre',20,1000,1],['duration','Tour complet (s)',4,180,1],['cabinW','Largeur cabine',1,200,1],['cabinH','Hauteur cabine',1,200,1],['pivotX','Pivot cabine X',0,1,.01],['pivotY','Pivot cabine Y',0,1,.01]];
    d.innerHTML='<div class="ld-care-head"><div><small>ASSEMBLAGE</small><h2>La grande roue</h2></div><button data-close aria-label="Fermer">×</button></div><p>Glisse un point pour placer une cabine, ou le centre doré pour déplacer la roue. Lance la rotation pour vérifier : les cabines restent verticales. Le pivot indique leur point de suspension dans l’image (0 = haut / gauche, 1 = bas / droite).</p><div class="ld-wheel-layout"><div><canvas width="640" height="560" tabindex="0" aria-label="Grande roue : déplacer les accroches, flèches pour ajuster la cabine sélectionnée"></canvas><div class="ld-care-actions"><button data-play>▶ Tester la rotation</button><button data-reset>Angle initial</button></div><label class="ld-field">Angle de test <input data-angle type="range" min="0" max="360" step="1" value="0"></label></div><section><div class="ld-grid">'+inputs.map(([key,label,min,max,step])=>'<label class="ld-field">'+label+'<input data-wheel="'+key+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+draft[key]+'"></label>').join('')+'</div><label class="ld-field">Cabine sélectionnée<select data-selection></select></label><div class="ld-grid"><label class="ld-field">Accroche X<input data-pin="x" type="number" min="-1000" max="1000" step=".1"></label><label class="ld-field">Accroche Y<input data-pin="y" type="number" min="-1000" max="1000" step=".1"></label></div><div class="ld-care-actions"><button data-add>Ajouter une cabine</button><button data-remove>Retirer cette cabine</button></div><details><summary>Répartition régulière</summary><label class="ld-field">Nombre de cabines<input data-count type="number" min="1" max="32" value="'+Math.max(1,draft.anchors.length)+'"></label><label class="ld-field">Rayon des accroches<input data-radius type="number" min="1" max="1000" value="'+Math.round(draft.diameter*.475)+'"></label><button data-distribute>Remplacer les accroches</button></details></section></div><p role="status" aria-live="polite"></p><div class="ld-care-actions"><button data-apply>Appliquer à la scène</button><button data-close>Annuler</button></div>';
    const canvas=d.querySelector('canvas'),g=canvas.getContext('2d'),status=d.querySelector('[role=status]'),images=new Map(),preview=C.clone(scene);
    preview.wheel=draft;preview.depth.enabled=false;
    const existing=scene.items.find(i=>i.type==='roue'),catalog=scene.catalog.find(c=>c.id==='roue'),item={id:'wheel-preview',type:'roue',x:0,y:0,width:150,height:existing?existing.height/existing.width*150:catalog.height/catalog.width*150,level:1};
    const painter=Object.create(root.CannelleLandRenderer.prototype);Object.assign(painter,{ctx:g,asset:src=>images.get(src),hour:12,weather:{winter:0},reduced:{matches:false},clock:0,population:[]});
    function feedback(text){status.textContent=text;}
    function fields(){
      const select=d.querySelector('[data-selection]');select.innerHTML=draft.anchors.map((_,i)=>'<option value="'+i+'">Cabine '+(i+1)+'</option>').join('');selected=Math.min(selected,draft.anchors.length-1);select.value=String(selected);
      for(const input of d.querySelectorAll('[data-pin]')){input.disabled=selected<0;input.value=selected<0?'':Math.round(draft.anchors[selected][input.dataset.pin]*10)/10;}
      d.querySelector('[data-remove]').disabled=selected<0;d.querySelector('[data-add]').disabled=draft.anchors.length>=32;
    }
    function pause(){playing=false;d.querySelector('[data-play]').textContent='▶ Tester la rotation';}
    function recenter(){
      const radius=Math.max(draft.diameter/2,...draft.anchors.map(p=>Math.hypot(p.x,p.y)))+Math.max(draft.cabinW,draft.cabinH)+12;
      const minX=Math.min(-75,draft.cx-radius),maxX=Math.max(75,draft.cx+radius),minY=Math.min(-item.height,draft.cy-radius),maxY=Math.max(0,draft.cy+radius);
      view.scale=Math.min(590/(maxX-minX),510/(maxY-minY));view.x=320-(minX+maxX)/2*view.scale;view.y=280-(minY+maxY)/2*view.scale;
    }
    function local(e){const b=canvas.getBoundingClientRect();return {x:((e.clientX-b.left)*640/b.width-view.x)/view.scale,y:((e.clientY-b.top)*560/b.height-view.y)/view.scale};}
    function draw(now){
      if(closed)return;if(playing&&last)angle=(angle+Math.min(.1,(now-last)/1000)*Math.PI*2/draft.duration)%(Math.PI*2);last=now;
      g.clearRect(0,0,640,560);g.save();g.translate(view.x,view.y);g.scale(view.scale,view.scale);draft.phase=angle;painter.drawItem(item,preview);
      g.lineWidth=1/view.scale;g.strokeStyle='#90a39688';g.beginPath();for(let j=0;j<=64;j++){const a=j*Math.PI*2/64,p=C.wheelPoint({x:Math.cos(a)*draft.diameter/2,y:Math.sin(a)*draft.diameter/2},0,false,draft.projection??1,draft.yaw||0);if(j)g.lineTo(draft.cx+p.x,draft.cy+p.y);else g.moveTo(draft.cx+p.x,draft.cy+p.y);}g.stroke();
      for(let i=0;i<draft.anchors.length;i++){const p=C.wheelPoint(draft.anchors[i],angle,false,draft.projection??1,draft.yaw||0);g.fillStyle=i===selected?'#f6d494':'#e3eee3';g.beginPath();g.arc(draft.cx+p.x,draft.cy+p.y,(i===selected?6:4)/view.scale,0,Math.PI*2);g.fill();}
      g.strokeStyle='#e6ba65';g.lineWidth=2/view.scale;g.beginPath();g.moveTo(draft.cx-8/view.scale,draft.cy);g.lineTo(draft.cx+8/view.scale,draft.cy);g.moveTo(draft.cx,draft.cy-8/view.scale);g.lineTo(draft.cx,draft.cy+8/view.scale);g.stroke();g.restore();
      if(playing)d.querySelector('[data-angle]').value=Math.round(angle*180/Math.PI);raf=requestAnimationFrame(draw);
    }
    function movePin(p){const q=C.wheelPoint({x:p.x-draft.cx,y:p.y-draft.cy},angle,true,draft.projection??1,draft.yaw||0);draft.anchors[selected]={x:Math.max(-1000,Math.min(1000,q.x)),y:Math.max(-1000,Math.min(1000,q.y))};fields();}
    canvas.onpointerdown=e=>{
      if(e.button!==0)return;pause();canvas.focus();const p=local(e);canvas.setPointerCapture(e.pointerId);
      if(mode==='add'){if(draft.anchors.length<32){draft.anchors.push({x:0,y:0});selected=draft.anchors.length-1;movePin(p);}mode='move';feedback('Cabine ajoutée. Glisse son point pour l’ajuster.');recenter();return;}
      const radius=12/view.scale;
      if(Math.hypot(p.x-draft.cx,p.y-draft.cy)<radius){drag={kind:'center',id:e.pointerId,dx:p.x-draft.cx,dy:p.y-draft.cy};return;}
      let best=-1,dist=radius;draft.anchors.forEach((pin,i)=>{const q=C.wheelPoint(pin,angle,false,draft.projection??1,draft.yaw||0),n=Math.hypot(p.x-draft.cx-q.x,p.y-draft.cy-q.y);if(n<dist){dist=n;best=i;}});
      if(best>=0){selected=best;drag={kind:'pin',id:e.pointerId};fields();}
    };
    canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const p=local(e);if(drag.kind==='pin')movePin(p);else{draft.cx=Math.max(-1000,Math.min(1000,p.x-drag.dx));draft.cy=Math.max(-1000,Math.min(1000,p.y-drag.dy));for(const k of ['cx','cy'])d.querySelector('[data-wheel="'+k+'"]').value=Math.round(draft[k]);}};
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;recenter();};
    canvas.onkeydown=e=>{const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(delta&&selected>=0){e.preventDefault();pause();const p=C.wheelPoint(draft.anchors[selected],angle,false,draft.projection??1,draft.yaw||0),step=e.shiftKey?10:1;movePin({x:draft.cx+p.x+delta[0]*step,y:draft.cy+p.y+delta[1]*step});recenter();}};
    d.oninput=e=>{const el=e.target;if(el.hasAttribute('data-angle')){pause();angle=Number(el.value)*Math.PI/180;return;}if(el.dataset.wheel||el.dataset.pin){if(!el.checkValidity()||el.value==='')return;pause();if(el.dataset.wheel)draft[el.dataset.wheel]=Number(el.value);else if(selected>=0)draft.anchors[selected][el.dataset.pin]=Number(el.value);recenter();}};
    d.onchange=e=>{if(e.target.hasAttribute('data-selection')){selected=Number(e.target.value);fields();}};
    d.onclick=e=>{const b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-close')){d.close();return;}
      if(b.hasAttribute('data-play')){playing=!playing;last=0;b.textContent=playing?'Ⅱ Mettre en pause':'▶ Tester la rotation';mode='move';}
      if(b.hasAttribute('data-reset')){pause();angle=0;d.querySelector('[data-angle]').value=0;}
      if(b.hasAttribute('data-add')){pause();mode='add';feedback('Clique sur la roue pour créer un point de suspension.');}
      if(b.hasAttribute('data-remove')&&selected>=0){draft.anchors.splice(selected,1);fields();recenter();}
      if(b.hasAttribute('data-distribute')){const count=d.querySelector('[data-count]'),radius=d.querySelector('[data-radius]');if(!count.checkValidity()||!radius.checkValidity()||!count.value||!radius.value)return;pause();draft.anchors=Array.from({length:Number(count.value)},(_,i)=>({x:Math.sin(i*2*Math.PI/Number(count.value))*Number(radius.value),y:-Math.cos(i*2*Math.PI/Number(count.value))*Number(radius.value)}));selected=0;fields();recenter();feedback('Accroches réparties régulièrement. Tu peux encore les déplacer.');}
      if(b.hasAttribute('data-apply')){for(const el of d.querySelectorAll('[data-wheel],[data-pin]'))if(!el.disabled&&(!el.checkValidity()||el.value==='')){el.reportValidity();return;}draft.phase=angle;if(done(C.clone(draft))!==false)d.close();else feedback('Réglages refusés : vérifie les valeurs.');}
    };
    d.onclose=()=>{closed=true;cancelAnimationFrame(raf);d.remove();};document.body.append(d);d.showModal();fields();recenter();raf=requestAnimationFrame(draw);
    const source=C.itemSources(preview,item).base;
    Promise.allSettled([...new Set([source,draft.rim,draft.cabin].filter(Boolean))].map(async src=>images.set(src,await load(src)))).then(results=>{if(closed)return;if(!existing&&images.has(source)){const im=images.get(source);item.height=150*im.naturalHeight/im.naturalWidth;recenter();}const missing=[!source?'socle':'',!draft.rim?'roue':'',!draft.cabin?'cabine':''].filter(Boolean);feedback(missing.length?'À importer dans le module : '+missing.join(', ')+'. Les points restent réglables.':results.some(r=>r.status==='rejected')?'Une image n’a pas pu être chargée.':'Images chargées. Sélectionne une cabine et teste le mouvement.');});
  }
  function connectPaths(scene,uid){
    const segments=[];for(const p of scene.paths)for(let i=1;i<p.points.length;i++)segments.push({a:p.points[i-1],b:p.points[i],points:[p.points[i-1],p.points[i]]});
    for(let i=0;i<segments.length;i++)for(let j=i+1;j<segments.length;j++){const u=segments[i],v=segments[j],ax=u.b[0]-u.a[0],ay=u.b[1]-u.a[1],bx=v.b[0]-v.a[0],by=v.b[1]-v.a[1],den=ax*by-ay*bx;
      if(Math.abs(den)<1e-8){for(const point of [...u.points,...v.points])for(const seg of [u,v]){const dx=seg.b[0]-seg.a[0],dy=seg.b[1]-seg.a[1],t=((point[0]-seg.a[0])*dx+(point[1]-seg.a[1])*dy)/(dx*dx+dy*dy||1);if(t>=0&&t<=1&&Math.hypot(point[0]-seg.a[0]-t*dx,point[1]-seg.a[1]-t*dy)<.01)seg.points.push(point);}continue;}
      const dx=v.a[0]-u.a[0],dy=v.a[1]-u.a[1],t=(dx*by-dy*bx)/den,q=(dx*ay-dy*ax)/den;if(t>=0&&t<=1&&q>=0&&q<=1){const p=[u.a[0]+t*ax,u.a[1]+t*ay];u.points.push(p);v.points.push(p);}}
    for(const seg of segments){seg.points.sort((a,b)=>Math.hypot(a[0]-seg.a[0],a[1]-seg.a[1])-Math.hypot(b[0]-seg.a[0],b[1]-seg.a[1]));let prev=null;for(const [x,y] of seg.points){if(!C.walkable(scene,[x,y],[x,y])){prev=null;continue;}let n=scene.dog.nodes.find(n=>Math.hypot(n.x-x,n.y-y)<1);if(!n){n={id:uid(),name:'Passage '+(scene.dog.nodes.length+1),x,y,pause:1,pose:'idle',tag:'walk',itemId:''};scene.dog.nodes.push(n);}if(prev&&prev.id!==n.id&&C.walkable(scene,[prev.x,prev.y],[n.x,n.y])&&!scene.dog.edges.some(e=>e.a===prev.id&&e.b===n.id||e.a===n.id&&e.b===prev.id))scene.dog.edges.push({a:prev.id,b:n.id});prev=n;}}
  }
  const api={buildingEditor,wheelEditor,loadImage:load,catalogImagePath,describe,frontAtlas,playPreview,terrainFits,directionLayout,directionCanvas,connectPaths,assets,audit,verify,portable,readImage,strips,preview};root.CannelleWorkshop=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
