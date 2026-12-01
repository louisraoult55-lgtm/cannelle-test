(function(){
  'use strict';
  const Care=window.CannelleCare,C=window.CannelleLandCore;
  let dialog=null,storage=null,worldClose=null;
  try{storage=localStorage;}catch(e){}
  const store=new Care.Store(storage);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function setup(renderer,preview){if(!renderer.careEndWrapped){const end=renderer.endFocus.bind(renderer);renderer.endFocus=function(...args){this.careCleanup?.();return end(...args);};
    const update=renderer.updateFocus;
    if(update)renderer.updateFocus=function(dt,scene){
      const id=this.followId,panel=this.focusPanel,a=this.life.actors.get(id);
      if(!panel||!a)return update.call(this,dt,scene);
      // Réserver la place du panneau sans changer le zoom ni redessiner Cannelle.
      const box=panel.getBoundingClientRect(),compact=this.w<=600,z=Math.min(this.w/scene.width,this.h/scene.height)*2;
      const x=compact?this.w*.5:(this.w+Math.min(box.width+28,this.w*.5))*.5;
      const y=compact?Math.min(this.h-65,Math.max(this.h*.8,box.height+105)):this.h*.6;
      this.followId=null;this.focusGoal={zoom:z,x:x-a.x*z,y:y-a.y*z};
      update.call(this,dt,scene);
      if(this.focusPanel===panel){this.followId=id;this.focusGoal=null;}
    };
    renderer.careEndWrapped=true;}renderer.life.careStore=preview?new Care.Store(null):store;renderer.carePreview=preview;renderer.careWallet=100;}
  function wallet(r){return r.carePreview?{balance:()=>r.careWallet,spend:n=>{if(r.careWallet<n)return false;r.careWallet-=n;return true;}}:{balance:()=>window.cannelleGetNuggets?.()||0,spend:n=>window.cannelleSpendNuggets?.(n)===true};}
  function save(r){if(r&&!r.carePreview)for(const a of r.life.actors.values())store.put(a);}
  function close(){worldClose?.();dialog?.close();}
  function open(r,scene,id='cannelle',options={}){
    if(r.canvas&&!r.carePreview&&!options.standalone)return worldCare(r,scene,id,true);
    if(!scene.care.enabled&&!options.standalone)return false;
    const a=r.life.actors.get(id),cfg=r.life.profiles(scene).find(c=>c.id===id);if(!a||!cfg)return false;
    close();a.externalFrom=Care.sample(a,cfg)||Care.currentPose(a,cfg);delete a.bridge;delete a.lookPending;Care.attend(a,scene.care.attentionSeconds);
    const restore=document.activeElement,panel=document.createElement('dialog');dialog=panel;
    panel.className='ld-care-dialog';panel.setAttribute('aria-label','Un moment avec '+a.name);
    panel.innerHTML=`<div class="ld-care-head"><div><small>${r.carePreview?'ESSAI · SANS EFFET SUR TES SOINS':'UN MOMENT ENSEMBLE'}</small><h2>${esc(a.name)}</h2></div><button data-care="close" aria-label="Fermer">×</button></div>
      <div class="ld-care-layout"><section class="ld-pet-stage"><p data-care-activity></p><canvas class="ld-sprite-preview" data-pet-canvas width="384" height="384" aria-label="Caresser Cannelle : maintenir et bouger sur une zone" style="touch-action:none;cursor:grab"></canvas>
      <p class="ld-care-hint">Maintiens le clic et bouge doucement pour le caresser.</p>
      <div class="ld-care-actions" data-postures>${[['stand','Debout'],['sit','Assis'],['lie','Allongé'],['flank','Sur le flanc'],['belly','Présenter le ventre']].map(([k,v])=>`<button data-posture="${k}">${v}</button>`).join('')}</div>
      <label>Zone <select data-pet-zone></select></label><button data-pet-hold>Faire un petit geste</button><button data-pet-stop>Terminer les caresses</button>
      <p role="status" aria-live="polite">Les positions et réactions deviennent disponibles après import de leurs images.</p>
      </section><section class="ld-pet-details"><div class="ld-needs">${[['hunger','Satiété'],['thirst','Hydratation'],['energy','Énergie'],['joy','Bonne humeur']].map(([k,label])=>`<label>${label}<output data-need-value="${k}"></output><meter data-need="${k}" min="0" max="100" value="50"></meter></label>`).join('')}</div>
      <p><b data-bond></b> · <span data-wallet></span> Nuggets${r.carePreview?' de test':''}</p>
      <div class="ld-care-actions"><button data-care="feed">Offrir un repas · ${scene.care.feedCost} Nuggets</button><button data-care="water">Donner de l’eau · gratuit</button><button data-care="pet">Caresser</button><button data-care="play">Jouer ensemble</button><button data-care="rest">Pause repos</button><button data-care="resume">Reprendre la promenade</button></div>
      <details><summary>Petits souvenirs</summary><ul data-journal></ul></details></section></div>`;
    document.body.append(panel);
    const canvas=panel.querySelector('canvas'),g=canvas.getContext('2d'),status=panel.querySelector('[role=status]'),zoneSelect=panel.querySelector('[data-pet-zone]'),hold=panel.querySelector('[data-pet-hold]');
    let pointer=null,last=0,raf=0,closed=false,lastZones='';
    const session=()=>{const q=Care.startSession(a,cfg);q.uiDriven=true;return q;};
    const message=text=>status.textContent=text;
    const update=()=>{
      const q=a.attention,pose=q?.posture||(['sit','lie'].includes(a.state)?a.state:'stand');
      panel.querySelector('[data-care-activity]').textContent=a.activity;
      panel.querySelector('[data-wallet]').textContent=wallet(r).balance();panel.querySelector('[data-bond]').textContent=Care.bondLabel(a);
      for(const meter of panel.querySelectorAll('[data-need]')){const k=meter.dataset.need;meter.value=['hunger','thirst'].includes(k)?100-a[k]:a[k];const label=panel.querySelector('[data-need-value="'+k+'"]');if(label)label.textContent=Math.round(meter.value)+' %';}
      panel.querySelector('[data-journal]').innerHTML=a.journal.length?a.journal.slice().reverse().map(j=>'<li>'+esc(j.text)+'</li>').join(''):'<li>Vos petits moments apparaîtront ici.</li>';
      for(const b of panel.querySelectorAll('[data-care]'))if(!['close','resume'].includes(b.dataset.care))b.disabled=q?.actionRemaining>0||(q?.session&&b.dataset.care!=='pet');
      for(const b of panel.querySelectorAll('[data-posture]')){b.disabled=!Care.availablePosture(cfg,b.dataset.posture)||q?.actionRemaining>0||q?.closing;b.setAttribute('aria-pressed',String(pose===b.dataset.posture));}
      const zs=Care.zones(cfg,pose),key=zs.join('|');
      if(lastZones!==key||!zoneSelect.options.length){lastZones=key;zoneSelect.innerHTML=zs.length?zs.map(z=>`<option value="${z}">${Care.ZONES[z]}</option>`).join(''):'<option value="">Aucune réaction importée</option>';}
      hold.disabled=!zs.length||q?.actionRemaining>0||q?.closing;
    };
    let previousMove=0;
    const coordinates=e=>{const b=canvas.getBoundingClientRect();return [((e.clientX-b.left)/b.width*384-17)/350,((e.clientY-b.top)/b.height*384-17)/350];};
    const end=()=>{pointer=null;Care.touchUp(a);};
    canvas.addEventListener('pointerdown',e=>{if(e.button!==0||pointer!==null||a.attention?.actionRemaining>0)return;session();const [x,y]=coordinates(e);Care.touchDown(a,cfg,x,y);e.preventDefault();pointer=e.pointerId;previousMove=performance.now();canvas.setPointerCapture(e.pointerId);message('Main posée : bouge doucement pour caresser.');});
    canvas.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;const now=performance.now(),[x,y]=coordinates(e),moved=Care.touchMove(a,cfg,x,y,Math.max(.001,(now-previousMove)/1000),r.life.careStore);previousMove=now;if(moved)message('Caresse · '+(Care.ZONES[Care.hitZone(a.attention.posture,x,y,cfg,a.attention.visual)]||'continue'));});
    // Accessible alternative: every deliberate activation represents one short stroke.
    hold.addEventListener('click',()=>{session();const polygon=Care.touchZones(cfg,a.attention.posture,a.attention.visual)[zoneSelect.value];if(!polygon?.length)return;const q=a.attention;if(q.closing||q.pendingPosture||q.motion?.type==='posture')return;q.strokeGesture=true;q.contact=true;q.strokeAge=0;q.strokeCredit=.06;Care.petStart(a,cfg,zoneSelect.value,r.life.careStore);message('Un petit geste effectué. Répète pour continuer à caresser.');});
    for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end);
    window.addEventListener('blur',end);const hidden=()=>{if(document.hidden)end();};document.addEventListener('visibilitychange',hidden);
    panel.querySelector('[data-pet-stop]').onclick=()=>{end();Care.closeSession(a,cfg);message('Retour à sa position, puis reprise de la routine.');};
    panel.addEventListener('click',e=>{
      const posture=e.target.closest('[data-posture]');if(posture){session();end();Care.setPosture(a,cfg,posture.dataset.posture);update();return;}
      const b=e.target.closest('[data-care]');if(!b)return;const action=b.dataset.care;
      if(action==='close'){close();return;}
      if(action==='pet'){session();update();message('Maintiens le clic et bouge doucement sur une zone.');return;}
      if(action==='resume'){end();Care.closeSession(a,cfg);close();return;}
      const result=Care.perform(scene,r.life,id,action,wallet(r));message(result.message);update();
    });
    const draw=now=>{
      if(closed)return;const dt=Math.min(.05,last?(now-last)/1000:0);last=now;
      if(!document.hidden){
        if(a.attention?.session)Care.stepSession(a,cfg,dt);
        else if(options.standalone&&a.attention)r.life.stepAttention(a,cfg,dt);
        g.clearRect(0,0,384,384);g.imageSmoothingEnabled=false;
        const size=350,shown={...a,x:17+cfg.anchorX*size,y:17+cfg.anchorY*size};
        window.CannelleLandRenderer.prototype.drawDog.call({ctx:g,asset:src=>r.asset(src)},{dog:cfg},shown,{...cfg,size});
      }
      raf=requestAnimationFrame(draw);
    };
    let interval;
    panel.addEventListener('close',()=>{closed=true;end();if(a.attention){a.attention.uiDriven=false;Care.closeSession(a,cfg);}clearInterval(interval);cancelAnimationFrame(raf);window.removeEventListener('blur',end);document.removeEventListener('visibilitychange',hidden);save(r);panel.remove();if(dialog===panel){dialog=null;restore?.focus?.({preventScroll:true});}},{once:true});
    if(options.standalone){session();if(!Care.availablePosture(cfg,'stand')){const pose=['sit','lie'].find(p=>Care.availablePosture(cfg,p));if(pose){a.attention.posture=pose;a.attention.path=Care.posturePath(cfg,pose);a.attention.visual=a.attention.path.at(-1);}}}
    update();panel.showModal();interval=setInterval(update,200);raf=requestAnimationFrame(draw);return true;
  }
  function preview(scene){
    const life=new window.CannelleLife.Life(),cfg={...scene.dog,id:'cannelle'},a={...Care.normalize(),id:'cannelle',name:cfg.name,x:0,y:0,row:0,state:'idle',stage:'rest',pose:'idle',elapsed:0,wait:5,speed:0,route:[],activity:'Aperçu des caresses'};
    life.actors.set(a.id,a);life.careStore=new Care.Store(null);const images=new Map();
    const r={life,carePreview:true,careWallet:100,asset(src){if(!src)return null;if(!images.has(src)){const im=new Image(),v={im,ok:false};images.set(src,v);im.onload=()=>v.ok=true;im.src=src;}const v=images.get(src);return v.ok?v.im:null;}};
    return open(r,scene,a.id,{standalone:true});
  }
  function zoneEditor(cfg,done){
    const touch=C.clone(cfg.touch),panel=document.createElement('dialog');panel.className='ld-care-dialog ld-touch-editor';panel.setAttribute('aria-label','Dessiner les zones de caresse');
    panel.innerHTML='<div class="ld-care-head"><div><small>CARESSES · ZONES PAR POSTURE</small><h2>Où peut-on le caresser ?</h2></div><button data-close>Annuler</button></div><p>Choisis une posture et une zone. Clique autour de la partie du corps, puis ferme le contour. Glisse les points pour les ajuster. Choisis aussi l’image affichée pour ajuster les contours sur chaque étape de la réaction. Sans ajustement, la zone de base est utilisée. Gauche et droite désignent les côtés de l’image.</p><div class="ld-touch-layout"><div><canvas data-zone-canvas width="512" height="512" style="touch-action:none"></canvas><div class="ld-care-actions"><button data-zone-close>Fermer le contour</button><button data-zone-undo>Retirer le dernier point</button></div></div><section><label>Posture<select data-zone-posture></select></label><label>Image affichée<select data-zone-image></select></label><label>Zone à dessiner<select data-zone-name></select></label><p data-zone-reaction></p><button data-zone-new>Redessiner cette zone</button><button data-zone-remove>Désactiver cette zone</button><button data-zone-inherit>Reprendre la zone de base</button><p>Les contours proposés sont indicatifs : adapte-les à tes images. En cas de chevauchement, la plus petite zone est prioritaire.</p><label><input type="checkbox" data-zone-auto> Changer progressivement de posture</label><div data-zone-times></div><label>Seuil du mouvement (fraction de l’image)<input data-zone-threshold type="number" min="0.001" max="0.05" step="0.001"></label><button data-zone-test>Tester avec ces zones</button><button data-zone-save>Enregistrer toutes les zones</button></section></div><p role="status" aria-live="polite"></p>';
    const canvas=panel.querySelector('canvas'),g=canvas.getContext('2d'),poseSelect=panel.querySelector('[data-zone-posture]'),zoneSelect=panel.querySelector('[data-zone-name]'),imageSelect=panel.querySelector('[data-zone-image]'),status=panel.querySelector('[role=status]'),images=new Map();let pose='stand',zone='cheekLeft',draft=null,drag=-1,dirty=false,closed=false;
    poseSelect.innerHTML=Care.TOUCH_POSES.map((p,i)=>'<option value="'+p+'">'+['Debout','Assis','Allongé','Sur le flanc','Ventre'][i]+'</option>').join('');
    panel.querySelector('[data-zone-auto]').checked=touch.autoProgress;panel.querySelector('[data-zone-threshold]').value=touch.moveThreshold;
    panel.querySelector('[data-zone-times]').innerHTML=Object.entries(touch.seconds).map(([p,v],i)=>'<label>'+['Debout → assis','Assis → allongé','Allongé → flanc','Flanc → ventre'][i]+' (secondes de mouvement)<input type="number" min="2" max="120" data-zone-seconds="'+p+'" value="'+v+'"></label>').join('');
    function selectedImage(){if(!imageSelect.value)return null;const [kind,index]=imageSelect.value.split(':');return {kind,frame:Number(index)};}
    function base(){return selectedImage()||Care.posturePath(cfg,pose).at(-1);}
    function allPoints(){return Care.touchZones({...cfg,touch},pose,selectedImage());}
    function putPoints(points){points=points.map(p=>C.posePoint(cfg,base(),p,true).map(v=>Math.max(0,Math.min(1,v))));const image=selectedImage();if(!image){touch.zones[pose][zone]=points;return;}touch.frames??={};touch.frames[pose]??={};touch.frames[pose][image.kind]??={};touch.frames[pose][image.kind][image.frame]??={};touch.frames[pose][image.kind][image.frame][zone]=points;}
    function fillImages(){imageSelect.innerHTML='<option value="">Pose de base</option>';const kinds=[...new Set(Object.keys(touch.zones[pose]).map(z=>Care.reaction(cfg,pose,z)?.kind).filter(Boolean))];for(const kind of kinds){const group=document.createElement('optgroup');group.label=window.CannelleLife.STATES[kind][0];for(let i=0;i<(cfg.frames[kind]||1);i++){const option=document.createElement('option');option.value=kind+':'+i;option.textContent='Image '+(i+1)+(i===cfg.frames[kind]-1?' · dernière pose maintenue':'');group.append(option);}imageSelect.append(group);}}
    function render(){if(closed)return;g.clearRect(0,0,512,512);g.fillStyle='#526858';g.fillRect(0,0,512,512);const b=base(),im=images.get(cfg.sheets[b.kind]);if(im)C.drawPose(g,im,cfg,{...b,row:0},0,0,512);
      for(const [z,points] of Object.entries(allPoints())){if(!points.length||z===zone&&draft)continue;draw(points,z===zone?'#ffe095':'#a9d8cb',true,z===zone);}
      if(draft)draw(draft,'#ffe095',false,true);
      panel.querySelector('[data-zone-inherit]').hidden=!selectedImage();const r=Care.reaction(cfg,pose,zone);panel.querySelector('[data-zone-reaction]').textContent=r?'Réaction : '+window.CannelleLife.STATES[r.kind][0]+' · image importée.':'Réaction à importer pour cette zone. Le contour peut déjà être enregistré.';
    }
    function draw(points,color,fill,handles){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x*512,y*512):g.moveTo(x*512,y*512));if(fill)g.closePath();g.strokeStyle=color;g.lineWidth=2;g.stroke();if(fill){g.fillStyle=color+'28';g.fill();}if(handles)for(const [x,y] of points){g.beginPath();g.arc(x*512,y*512,5,0,Math.PI*2);g.fillStyle=color;g.fill();}}
    async function loadPose(){const b=base(),src=cfg.sheets[b.kind];status.textContent=src?(selectedImage()?'Ajuste cette image uniquement. Les zones non modifiées reprennent celles de base.':'Dessine sur la pose de base. Aucun changement n’est enregistré avant validation.'):'Image de base manquante pour cette posture. Tu peux préparer les zones puis les ajuster après import.';if(src&&!images.has(src)){const im=new Image();im.onload=()=>{images.set(src,im);render();};im.onerror=()=>{status.textContent='Impossible de charger l’image de base.';};im.src=src;}render();}
    function pickPose(){draft=null;drag=-1;pose=poseSelect.value;zoneSelect.innerHTML=Object.keys(touch.zones[pose]).map(z=>'<option value="'+z+'">'+Care.ZONES[z]+'</option>').join('');zone=zoneSelect.value;fillImages();loadPose();}
    const point=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];};
    canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;const p=point(e),points=draft||allPoints()[zone];drag=points.findIndex(v=>Math.hypot(v[0]-p[0],v[1]-p[1])<.025);if(drag<0){if(!draft){draft=[];status.textContent='Nouveau contour : ajoute au moins trois points puis ferme-le.';}if(draft.length<32)draft.push(p);dirty=true;}else{canvas.setPointerCapture(e.pointerId);}render();});
    canvas.addEventListener('pointermove',e=>{if(drag<0)return;if(draft)draft[drag]=point(e);else{const points=C.clone(allPoints()[zone]);points[drag]=point(e);putPoints(points);}dirty=true;render();});for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>drag=-1);
    imageSelect.onchange=()=>{draft=null;drag=-1;loadPose();};panel.querySelector('[data-zone-inherit]').onclick=()=>{const image=selectedImage();if(image)delete touch.frames?.[pose]?.[image.kind]?.[image.frame]?.[zone];draft=null;render();};
    poseSelect.onchange=pickPose;zoneSelect.onchange=()=>{zone=zoneSelect.value;draft=null;render();};
    panel.querySelector('[data-zone-new]').onclick=()=>{draft=[];render();};panel.querySelector('[data-zone-remove]').onclick=()=>{putPoints([]);draft=null;dirty=true;render();};
    panel.querySelector('[data-zone-undo]').onclick=()=>{if(!draft)draft=C.clone(allPoints()[zone]);draft.pop();render();};
    panel.querySelector('[data-zone-close]').onclick=()=>{if(!draft||draft.length<3||!C.simple(draft.map(v=>v.map(x=>x*1000)))){status.textContent='Il faut au moins trois points et aucun croisement.';return;}putPoints(C.clone(draft));draft=null;dirty=true;status.textContent='Contour fermé. Tu peux déplacer ses points.';render();};
    function settings(){if(draft){status.textContent='Ferme le contour en cours ou change de zone avant de continuer.';return null;}touch.autoProgress=panel.querySelector('[data-zone-auto]').checked;touch.moveThreshold=Number(panel.querySelector('[data-zone-threshold]').value);for(const input of panel.querySelectorAll('[data-zone-seconds]'))touch.seconds[input.dataset.zoneSeconds]=Number(input.value);try{Care.validateTouch({...cfg,touch});return C.clone(touch);}catch(e){status.textContent=e.message;return null;}}
    panel.querySelector('[data-zone-test]').onclick=()=>{const t=settings();if(!t)return;const s=C.defaults();s.dog={...cfg,touch:t};preview(s);};
    panel.querySelector('[data-zone-save]').onclick=()=>{const t=settings();if(t&&done(t)!==false)panel.close();};panel.querySelector('[data-close]').onclick=()=>panel.close();panel.onclose=()=>{closed=true;panel.remove();};document.body.append(panel);panel.showModal();pickPose();return panel;
  }
  function motionPreview(scene,done){
    const cfg=scene.dog,panel=document.createElement('dialog');panel.className='ld-care-dialog ld-motion-editor';panel.setAttribute('aria-label','Raccords et recalage de Cannelle');
    panel.innerHTML=`<style>
      .ld-motion-editor{width:min(1120px,96vw);max-width:1120px;padding:24px;max-height:92dvh}.ld-motion-editor h2{margin:0 0 10px}.ld-motion-editor .motion-layout{display:grid;grid-template-columns:minmax(320px,1.35fr) minmax(250px,1fr);gap:22px}.ld-motion-editor .motion-controls{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}.ld-motion-editor label{display:block}.ld-motion-editor select,.ld-motion-editor input[type=number]{width:100%;box-sizing:border-box}.ld-motion-editor canvas{width:100%;max-width:512px;display:block;margin:auto;touch-action:none;cursor:move;background:repeating-conic-gradient(#718169 0% 25%,#63755c 0% 50%) 0 / 24px 24px}.ld-motion-editor .motion-frames{display:flex;gap:5px;overflow:auto;max-width:100%;padding:8px 0}.ld-motion-editor .motion-frames button{flex:0 0 auto;min-width:45px;padding:8px}.ld-motion-editor button[aria-current=true]{outline:2px solid #ffe09c}.ld-motion-editor .motion-note{font-size:13px;color:#c9d3c8}.ld-motion-editor [data-warning]{color:#ffd49d}.ld-motion-editor [data-frame]{width:100%}.ld-motion-editor .motion-buttons{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}@media(max-width:760px){.ld-motion-editor .motion-layout{grid-template-columns:1fr}.ld-motion-editor{padding:15px}.ld-motion-editor canvas{max-height:44dvh;width:auto;max-width:100%}}
    </style><h2>Raccords et recalage de Cannelle</h2>
    <p>Lis chaque mouvement en entier, puis ses raccords. Mets en pause pour ajuster une image ou un ensemble de poses. Les modifications seront utilisées partout après « Appliquer ».</p>
    <div class="motion-controls"><label>Départ / mouvement à vérifier<select data-from></select></label><label>Arrivée<select data-to></select></label><label>Direction<select data-row></select></label><label>Lecture<select data-mode><option value="roundtrip">Départ → arrivée → retour</option><option value="single">Mouvement seul en boucle</option></select></label></div>
    <div class="motion-layout"><section><canvas width="512" height="512" tabindex="0" aria-label="Pose : glisser pour déplacer, flèches pour ajuster"></canvas><p data-motion-status role="status"></p><input type="range" data-frame min="0" max="1" value="0" aria-label="Image dans l’enchaînement"><div class="motion-buttons"><button data-prev>← Image</button><button data-play>Pause</button><button data-next>Image →</button><button data-restart>Rejouer</button></div><label>Vitesse du test<select data-speed><option value=".25">Ralenti ×0,25</option><option value=".5">Ralenti ×0,5</option><option value="1" selected>Normale</option><option value="2">Rapide ×2</option></select></label><div class="motion-frames" data-frames aria-label="Images de la séquence"></div></section>
    <section><h3>Réglage de l’image affichée</h3><p data-selected></p><label>Appliquer le réglage à<select data-scope><option value="frame">Cette image uniquement</option><option value="direction">Toutes les images de ce mouvement, dans cette direction</option><option value="movement">Ce mouvement dans toutes ses directions</option></select></label><div class="motion-controls"><label>Taille (%)<input data-size type="number" min="25" max="300" step="1"></label><label>Décalage horizontal (px)<input data-x type="number" step="1"></label><label>Décalage vertical (px)<input data-y type="number" step="1"></label></div><p class="motion-note">Glisse Cannelle dans le cadre. Flèches : 1 px, Maj : 10 px. La taille est ajustée autour du repère au sol. Un réglage groupé conserve les différences déjà corrigées entre images.</p><div class="motion-buttons"><button data-reset>Réinitialiser la sélection</button><button data-undo>Annuler</button><button data-redo>Rétablir</button></div><h3>Comparer les proportions</h3><label><input data-ghost type="checkbox" checked> Superposer une référence translucide</label><label>Référence<select data-reference><option value="idle">Debout neutre</option><option value="sit">Assis</option><option value="lie">Allongé</option></select></label><label><input data-guides type="checkbox" checked> Afficher le repère au sol</label><p data-warning></p><p data-missing class="motion-note"></p><p class="motion-note">Une image absente est signalée, sans être remplacée par une autre pose. Les raccords utilisent les intermédiaires disponibles du moteur. Ajoute une image de transition dans Images & poses si le saut reste visible malgré le recalage.</p><div class="motion-buttons"><button data-apply>Appliquer</button><button data-close>Fermer</button></div><p data-save-status role="status"></p></section></div>`;
    const q=s=>panel.querySelector(s),from=q('[data-from]'),to=q('[data-to]'),row=q('[data-row]'),slider=q('[data-frame]'),canvas=q('canvas'),g=canvas.getContext('2d');
    const label=k=>window.CannelleLife.STATES[k]?.[0]||k;
    for(const select of [from,to])for(const kind of Object.keys(cfg.frames)){const o=document.createElement('option');o.value=kind;o.textContent=label(kind)+(cfg.sheets[kind]?'':' · à importer');select.append(o);}
    from.value=cfg.sheets.run?'run':'walk';to.value='idle';C.DIRECTIONS.forEach((v,i)=>{const o=document.createElement('option');o.value=i;o.textContent=['Bas','Bas gauche','Gauche','Haut gauche','Haut','Haut droite','Droite','Bas droite'][i];row.append(o);});
    let timeline=[],index=0,time=0,last=0,raf=0,playing=true,closed=false,drag=null,history=[],future=[],lastSync='';
    const cache=new Map(),bounds=new Map();
    const asset=src=>{if(!src)return null;if(!cache.has(src)){const e={im:new Image(),ok:false,error:false};cache.set(src,e);e.im.onload=()=>e.ok=true;e.im.onerror=()=>e.error=true;e.im.src=src;}const e=cache.get(src);return e.ok?e.im:null;};
    const current=()=>timeline[index];
    function remember(){history.push(C.clone(cfg.poseAdjustments||{}));if(history.length>30)history.shift();future=[];}
    function pause(){playing=false;time=0;q('[data-play]').textContent='Lire';}
    function describe(){const f=current();if(!f)return;const t=C.poseTransform(cfg,f);q('[data-selected]').textContent=label(f.kind)+' · '+C.DIRECTIONS[f.row].toUpperCase()+' · image '+(f.frame+1)+' / '+cfg.frames[f.kind];q('[data-size]').value=+(t.scale*100).toFixed(2);q('[data-x]').value=+(t.x*cfg.frame).toFixed(2);q('[data-y]').value=+(t.y*cfg.frame).toFixed(2);for(const k of ['x','y']){q('[data-'+k+']').min=-cfg.frame;q('[data-'+k+']').max=cfg.frame;}for(const b of q('[data-frames]').children)b.setAttribute('aria-current',String(+b.dataset.index===index));q('[data-undo]').disabled=!history.length;q('[data-redo]').disabled=!future.length;for(const selector of ['[data-size]','[data-x]','[data-y]','[data-reset]'])q(selector).disabled=!!f.missing;lastSync=index+':'+JSON.stringify(t);}
    function rebuild(){timeline=Care.previewTimeline(cfg,from.value,to.value,+row.value,q('[data-mode]').value);index=0;time=0;last=0;slider.max=Math.max(0,timeline.length-1);slider.value=0;to.disabled=q('[data-mode]').value==='single';q('[data-frames]').replaceChildren();for(const [i,f] of timeline.entries()){const b=document.createElement('button');b.textContent=String(f.frame+1);b.title=f.phase+' · '+label(f.kind)+' · image '+(f.frame+1);b.dataset.index=i;b.onclick=()=>{pause();index=i;slider.value=i;describe();};q('[data-frames]').append(b);asset(cfg.sheets[f.kind]);}describe();}
    function applyTarget(target,record=true){const f=current();if(!f||f.missing)return;if(![target.x,target.y,target.scale].every(Number.isFinite))return;pause();if(record)remember();C.adjustPoses(cfg,f,q('[data-scope]').value,target);describe();q('[data-save-status]').textContent='Modifications en cours — clique sur Appliquer pour les utiliser partout.';}
    for(const [selector,key,divisor] of [['[data-size]','scale',100],['[data-x]','x',cfg.frame],['[data-y]','y',cfg.frame]]){q(selector).onfocus=pause;q(selector).onchange=e=>applyTarget({...C.poseTransform(cfg,current()),[key]:e.target.valueAsNumber/divisor});}
    q('[data-reset]').onclick=()=>{pause();remember();C.adjustPoses(cfg,current(),q('[data-scope]').value,null);describe();};
    q('[data-undo]').onclick=()=>{if(!history.length)return;pause();future.push(C.clone(cfg.poseAdjustments||{}));cfg.poseAdjustments=history.pop();describe();};q('[data-redo]').onclick=()=>{if(!future.length)return;pause();history.push(C.clone(cfg.poseAdjustments||{}));cfg.poseAdjustments=future.pop();describe();};
    const point=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height];};
    canvas.onpointerdown=e=>{if(e.button!==0||current()?.missing)return;pause();remember();drag={id:e.pointerId,point:point(e),transform:C.poseTransform(cfg,current())};canvas.setPointerCapture(e.pointerId);canvas.focus();e.preventDefault();};
    canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const p=point(e);applyTarget({...drag.transform,x:drag.transform.x+(p[0]-drag.point[0]),y:drag.transform.y+(p[1]-drag.point[1])},false);};
    for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>drag=null);
    canvas.onkeydown=e=>{const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!direction)return;e.preventDefault();const t=C.poseTransform(cfg,current()),step=(e.shiftKey?10:1)/cfg.frame;applyTarget({...t,x:t.x+direction[0]*step,y:t.y+direction[1]*step});};
    function imageBounds(im,f){const key=f.kind+':'+f.row+':'+f.frame;if(bounds.has(key))return bounds.get(key);try{const c=document.createElement('canvas');c.width=c.height=128;const cg=c.getContext('2d');cg.drawImage(im,f.frame*cfg.frame,f.row*cfg.frame,cfg.frame,cfg.frame,0,0,128,128);const data=cg.getImageData(0,0,128,128).data;let l=128,t=128,r=-1,b=-1;for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(data[(y*128+x)*4+3]>12){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}const result=r<0?null:[[l/128,t/128],[(r+1)/128,(b+1)/128]];bounds.set(key,result);return result;}catch{bounds.set(key,null);return null;}}
    function draw(now){if(closed)return;const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
      const pending=timeline.some(f=>{const src=cfg.sheets[f.kind];if(!src||f.missing)return false;asset(src);const e=cache.get(src);return !e.ok&&!e.error;});
      if(playing&&!pending&&timeline.length){time+=dt*Number(q('[data-speed]').value);while(time>=current().duration){time-=current().duration;index=(index+1)%timeline.length;}slider.value=index;}
      g.clearRect(0,0,512,512);g.imageSmoothingEnabled=!scene.pixelated;const f=current();if(!f){raf=requestAnimationFrame(draw);return;}
      const t=C.poseTransform(cfg,f),key=index+':'+JSON.stringify(t);if(key!==lastSync)describe();
      const ref={kind:q('[data-reference]').value,frame:0,row:f.row},refIm=Care.has(cfg,ref.kind,ref.row)?asset(cfg.sheets[ref.kind]):null;
      if(q('[data-ghost]').checked&&refIm){g.save();g.globalAlpha=.25;C.drawPose(g,refIm,cfg,ref,0,0,512);g.restore();}
      const im=f.missing?null:asset(cfg.sheets[f.kind]),valid=im&&im.naturalWidth===cfg.frame*cfg.frames[f.kind]&&im.naturalHeight===cfg.frame*8;
      if(valid)C.drawPose(g,im,cfg,f,0,0,512);
      if(q('[data-guides]').checked){g.save();g.strokeStyle='#ffe3a8';g.setLineDash([5,5]);g.beginPath();g.moveTo(cfg.anchorX*512,0);g.lineTo(cfg.anchorX*512,512);g.moveTo(0,cfg.anchorY*512);g.lineTo(512,cfg.anchorY*512);g.stroke();g.restore();}
      q('[data-motion-status]').textContent=(pending?'Chargement… · ':'')+f.phase+' · '+label(f.kind)+' · image '+(f.frame+1)+' / '+cfg.frames[f.kind]+' · étape '+(index+1)+' / '+timeline.length;
      let warning=f.missing?'Image absente pour cette direction.':im&&!valid?'Dimensions de la planche incorrectes : réimporte ce mouvement.':cache.get(cfg.sheets[f.kind])?.error?'Impossible de lire cette planche.':'';
      if(valid){const b=imageBounds(im,f);if(b){const a=C.posePoint(cfg,f,b[0]),z=C.posePoint(cfg,f,b[1]);if(a[0]<0||a[1]<0||z[0]>1||z[1]>1)warning='La silhouette dépasse du cadre : réduis-la ou rapproche-la du centre.';}}
      q('[data-warning]').textContent=warning;
      const missing=[...new Set(timeline.filter(f=>f.missing).map(f=>label(f.kind)))],used=[...new Set(timeline.filter(f=>f.phase.startsWith('Raccord')).map(f=>label(f.kind)))];const optional=q('[data-mode]').value==='single'?[]:[...new Set([from.value,to.value].flatMap(k=>({run:['runStart'],sniffWalk:['sniffWalkDown'],sleep:['sleepDown'],sit:['sitDown'],lie:['lieDown'],clickLook:['clickTurn']}[k]||[])))].filter(k=>!Care.has(cfg,k,C.frontOnly(k)?0:+row.value));q('[data-missing]').textContent=(optional.length?'Intermédiaires facultatifs absents : '+optional.map(label).join(', ')+'. ':'')+(missing.length?'À importer : '+missing.join(', ')+'. ':'')+(q('[data-ghost]').checked&&!refIm?'Référence absente ou en chargement. ':'')+(used.length?'Raccords joués : '+used.join(' → ')+'.':'Aucun intermédiaire dans ce test.');
      raf=requestAnimationFrame(draw);
    }
    for(const select of [from,to,row,q('[data-mode]')])select.onchange=rebuild;
    slider.oninput=()=>{pause();index=+slider.value;describe();};
    for(const [selector,delta] of [['[data-prev]',-1],['[data-next]',1]])q(selector).onclick=()=>{pause();index=(index+delta+timeline.length)%timeline.length;slider.value=index;describe();};
    q('[data-play]').onclick=e=>{playing=!playing;last=0;e.target.textContent=playing?'Pause':'Lire';};q('[data-restart]').onclick=()=>{rebuild();playing=true;q('[data-play]').textContent='Pause';};
    q('[data-apply]').disabled=!done;q('[data-apply]').onclick=()=>{try{C.validatePoseAdjustments(cfg);if(done?.(C.clone(cfg.poseAdjustments||{}))!==false)q('[data-save-status]').textContent='Réglages appliqués partout. Tu peux continuer les ajustements.';else q('[data-save-status]').textContent='Enregistrement refusé : vérifie les réglages.';}catch(e){q('[data-save-status]').textContent=e.message;}};
    q('[data-close]').onclick=()=>panel.close();panel.onclose=()=>{closed=true;cancelAnimationFrame(raf);cache.clear();bounds.clear();panel.remove();};document.body.append(panel);panel.showModal();rebuild();raf=requestAnimationFrame(draw);return panel;
  }
  // Panneau « Cannelle » : présentation soignée (avatar, bonheur en anneau, besoins en tuiles).
  if(!document.getElementById('cc-panel-style')){const st=document.createElement('style');st.id='cc-panel-style';st.textContent=`
#accueil .land .ld-world-care.cc-panel{width:316px;padding:16px 16px 14px;border-radius:24px;border:1px solid rgba(255,255,255,.75);background:linear-gradient(180deg,rgba(255,252,243,.97),rgba(250,244,229,.96));box-shadow:0 18px 50px rgba(20,36,30,.28),0 2px 0 rgba(255,255,255,.8) inset;backdrop-filter:blur(8px);font-family:Nunito,system-ui,sans-serif;color:#2f4536;animation:ccIn .28s ease-out both}
@keyframes ccIn{from{opacity:0;transform:translateY(-6px) scale(.98)}to{opacity:1;transform:none}}
#accueil .cc-head{display:grid!important;grid-template-columns:52px 1fr auto;gap:12px;align-items:center;margin-bottom:14px!important}
#accueil .cc-ava{width:52px;height:52px;border-radius:50%;object-fit:cover;background:#e9a24b;border:3px solid #fff;box-shadow:0 0 0 2px #e3b25c,0 6px 14px rgba(120,70,20,.25)}
#accueil .cc-id{min-width:0;display:grid;gap:2px}
#accueil .cc-id strong{font:700 23px/1.05 'Playfair Display',Georgia,serif!important;color:#2b4232;letter-spacing:-.3px}
#accueil .cc-status{display:flex;align-items:center;gap:6px;font-size:12px;color:#6c7a64;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#accueil .cc-status:before{content:'';flex:none;width:7px;height:7px;border-radius:50%;background:#6fae5c;box-shadow:0 0 0 3px rgba(111,174,92,.2)}
#accueil .cc-away-mode .cc-status:before{background:#e0a93b;box-shadow:0 0 0 3px rgba(224,169,59,.25)}
#accueil .land .cc-head [data-exit]{width:32px;height:32px;min-height:0!important;padding:0!important;border-radius:50%!important;border:0!important;background:#efe8d6!important;color:#5f6a55!important;font-size:18px!important;line-height:1;align-self:start}
#accueil .land .cc-head [data-exit]:hover{background:#e4dac2!important}
#accueil .land .ld-world-care .cc-happy{display:grid!important;grid-template-columns:60px 1fr;gap:12px;align-items:center;width:100%;margin:0 0 12px!important;padding:10px 12px!important;border:1px solid #efd9a6!important;border-radius:18px!important;background:linear-gradient(135deg,#fff6dc,#fbe8bd)!important;text-align:left;cursor:pointer;transition:transform .15s,box-shadow .15s}
#accueil .land .ld-world-care .cc-happy:hover{transform:translateY(-1px);box-shadow:0 6px 16px rgba(170,120,30,.18)!important}
#accueil .cc-ring{--p:0;position:relative;width:60px;height:60px;border-radius:50%;background:conic-gradient(#e2a13a calc(var(--p)*1%),#f1dfb6 0);display:grid;place-items:center}
#accueil .cc-ring:before{content:'';position:absolute;inset:7px;border-radius:50%;background:#fffaf0}
#accueil .cc-ring b{position:relative;font:800 14px Nunito,system-ui;color:#8a5a14}
#accueil .cc-happy-txt{display:grid;gap:1px}
#accueil .cc-happy-txt span{font:700 16px 'Playfair Display',Georgia,serif;color:#6d4512}
#accueil .cc-happy-txt small{font-size:11.5px;color:#a07a3c;font-weight:700}
#accueil .cc-needs{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important;margin-bottom:12px}
#accueil .cc-need{display:grid;grid-template-columns:auto 1fr auto;grid-template-rows:auto auto;gap:4px 7px;align-items:center;padding:9px 10px;border-radius:14px;background:#fff;border:1px solid #ece6d6;box-shadow:0 1px 0 rgba(255,255,255,.9) inset}
#accueil .cc-ico{grid-row:1;width:24px;height:24px;border-radius:8px;display:grid;place-items:center;font-size:13px;background:#f5efe0}
#accueil .cc-lab{font-size:11.5px;font-weight:700;color:#55644f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#accueil .cc-val{font-size:11.5px;font-weight:800;color:#2f4536}
#accueil .cc-bar{grid-column:1/-1;height:7px;border-radius:7px;background:#efeadc;overflow:hidden}
#accueil .cc-bar i{display:block;height:100%;width:0;border-radius:7px;transition:width .6s ease}
#accueil .cc-hunger .cc-bar i{background:linear-gradient(90deg,#c9a15a,#e2b765)}#accueil .cc-hunger .cc-ico{background:#f8ecd2}
#accueil .cc-thirst .cc-bar i{background:linear-gradient(90deg,#5aa2c9,#79c0e0)}#accueil .cc-thirst .cc-ico{background:#e3f1f8}
#accueil .cc-energy .cc-bar i{background:linear-gradient(90deg,#e0b13a,#f2cf5c)}#accueil .cc-energy .cc-ico{background:#fbf2d4}
#accueil .cc-joy .cc-bar i{background:linear-gradient(90deg,#e07f74,#f0a598)}#accueil .cc-joy .cc-ico{background:#fbe6e2}
#accueil .cc-need.cc-low{border-color:#f0c2b5;background:#fff7f4}#accueil .cc-need.cc-low .cc-val{color:#c4553f}
#accueil .cc-away{margin-bottom:4px;padding:11px 12px;border-radius:14px;background:#f3eedf;border:1px dashed #d9cfb3}
#accueil .cc-away p{margin:0 0 9px;font-size:12px;line-height:1.45;color:#5d6a55}
#accueil .land .ld-world-care.cc-panel button[data-call],#accueil .land .ld-world-care.cc-panel [data-expand]{width:100%;min-height:40px!important;border:0!important;border-radius:13px!important;background:linear-gradient(180deg,#43704f,#355c40)!important;color:#fffdf2!important;font:800 13px Nunito,system-ui!important;box-shadow:0 6px 14px rgba(53,92,64,.25)!important}
#accueil .land .ld-world-care.cc-panel button[data-call]:disabled{opacity:.7}
#accueil .land .ld-world-care.cc-panel .ld-world-postures{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;margin-bottom:8px;border-radius:13px;background:#efe9d9}
#accueil .land .ld-world-care.cc-panel .ld-world-postures button{border:0!important;background:transparent!important;border-radius:10px!important;font:700 12px Nunito,system-ui!important;min-height:32px!important}
#accueil .land .ld-world-care.cc-panel .ld-world-postures button[aria-pressed=true],#accueil .land .ld-world-care.cc-panel .ld-world-postures button:hover{background:#fffdf5!important;box-shadow:0 2px 5px rgba(80,90,60,.12)!important}
#accueil .land .ld-world-care.cc-panel .ld-world-buttons{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#accueil .land .ld-world-care.cc-panel .ld-world-buttons button{min-height:38px!important;border-radius:12px!important;border:1px solid #e1dac6!important;background:#fffdf7!important;font:700 12.5px Nunito,system-ui!important;color:#35523e!important}
#accueil .land .ld-world-care.cc-panel .ld-world-buttons .cc-ball{grid-column:1/-1}
#accueil .land .ld-world-care.cc-panel .ld-world-buttons button:hover{background:#f6f0e0!important}
#accueil .land .ld-world-care.cc-panel .ld-world-buttons button[aria-pressed=true]{background:#365e43!important;color:#fff!important;border-color:#365e43!important}
#accueil .land .ld-world-care.cc-panel [role=status]{margin-top:8px;font-size:11.5px;color:#6b5a3a}
@media(max-width:600px){#accueil .land .ld-world-care.cc-panel{width:calc(100% - 20px)}}
@media (prefers-reduced-motion: reduce){#accueil .land .ld-world-care.cc-panel{animation:none}}`;document.head.append(st);}
  function worldCare(r,scene,id='cannelle',interactive=false){
    const a=r.life.actors.get(id),cfg=r.life.profiles(scene).find(c=>c.id===id);if(!a||!cfg)return false;
    // Dans un bâtiment, en train de manger ou porté : on montre quand même ses statistiques.
    const away=!!(a.specialMeal||a.carry||a.visit);
    close();if(!away){if(!r.focusActor(id))return false;Care.requestLook(a,cfg);}
    const host=r.canvas.parentElement,panel=document.createElement('aside');panel.className='ld-world-care cc-panel'+(away?' cc-away-mode':'');panel.setAttribute('aria-label','Informations de '+a.name);
    panel.innerHTML='<div class="ld-world-care-head cc-head"><img class="cc-ava" src="images/reseau/avatar-cannelle-01.webp" alt=""><div class="cc-id"><strong></strong><span class="cc-status" data-status></span></div><button data-exit aria-label="Fermer les informations">×</button></div><button data-happy class="cc-happy"><span class="cc-ring"><b></b></span><span class="cc-happy-txt"><span>Bonheur</span><small>Voir ma progression ›</small></span><progress max="100" hidden></progress></button><div class="ld-world-needs cc-needs"></div><div class="cc-away" hidden><p data-away-text></p><button data-call>Appeler Cannelle</button></div><div class="ld-world-actions"><button data-expand>Interagir</button><div data-expanded hidden><div class="ld-world-postures"><button data-posture="stand">Debout</button><button data-posture="sit">Assis</button><button data-posture="lie">Allongé</button></div><div class="ld-world-buttons"><button data-pet>Caresser</button><button data-play>Jouer</button><button data-rest>Repos</button><button data-food>Nourriture</button><button data-ball class="cc-ball">🎾 Ramener la balle</button></div></div></div><span role="status" aria-live="polite"></span>';
    panel.querySelector('strong').textContent=a.name;
    for(const [k,label,icon] of [['hunger','Satiété','🍖'],['thirst','Eau','💧'],['energy','Énergie','⚡'],['joy','Humeur','💛']]){const row=document.createElement('div');row.className='cc-need cc-'+k;row.innerHTML='<span class="cc-ico" aria-hidden="true"></span><span class="cc-lab"></span><b class="cc-val"></b><span class="cc-bar"><i></i></span><meter min="0" max="100" hidden></meter>';row.querySelector('.cc-ico').textContent=icon;row.querySelector('.cc-lab').textContent=label;row.querySelector('meter').dataset.need=k;panel.querySelector('.ld-world-needs').append(row);}
    host.append(panel);r.focusPanel=panel;host.classList.add('ld-care-visible');
    let petting=false,pointer=null,lastMove=0,closed=false;
    const message=t=>panel.querySelector('[role=status]').textContent=t;
    const expanded=()=>{panel.querySelector('[data-expand]').hidden=true;panel.querySelector('[data-expanded]').hidden=false;};if(interactive)expanded();
    const finish=()=>{pointer=null;Care.touchUp(a);};
    const cleanup=()=>{if(closed)return;closed=true;finish();r.carePetting=false;if(a.attention?.session)Care.closeSession(a,cfg);for(const [name,fn] of events)r.canvas.removeEventListener(name,fn,true);window.removeEventListener('blur',finish);host.classList.remove('ld-care-visible');panel.remove();if(r.focusPanel===panel){r.focusPanel=null;r.focusPanelUpdate=null;}save(r);if(worldClose===cleanup)worldClose=null;r.careCleanup=null;};
    const end=()=>{cleanup();if(!away)r.endFocus();};
    const point=e=>{const [x,y]=r.point(e),size=cfg.size*C.depthScale(r.getScene(),a.y),f=Care.sample(a,cfg)||Care.currentPose(a,cfg),box=C.poseRect(cfg,f,a.x-cfg.anchorX*size,a.y-cfg.anchorY*size,size);let px=(x-box.x)/box.w;if(f?.flip)px=1-px;return [px,(y-box.y)/box.h];};
    const down=e=>{if(!petting||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();const p=point(e);if(p.some(v=>v<0||v>1))return;pointer=e.pointerId;lastMove=performance.now();Care.touchDown(a,cfg,...p);r.canvas.setPointerCapture(pointer);};
    const move=e=>{if(pointer!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();const now=performance.now();Care.touchMove(a,cfg,...point(e),Math.max(.001,(now-lastMove)/1000),r.life.careStore);lastMove=now;};
    const up=e=>{if(pointer===e.pointerId){e.preventDefault();e.stopImmediatePropagation();finish();}};
    const events=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up]];for(const [name,fn]of events)r.canvas.addEventListener(name,fn,true);window.addEventListener('blur',finish);r.careCleanup=cleanup;worldClose=cleanup;
    panel.querySelector('[data-exit]').onclick=end;
    panel.querySelector('[data-call]').onclick=e=>{const v=a.visit;if(v&&v.phase==='inside'){if(window.CannelleSortir)window.CannelleSortir(a);else v.duration=Math.min(v.duration||0,v.time||0);e.target.disabled=true;e.target.textContent='Il arrive…';}};panel.querySelector('[data-expand]').onclick=expanded;
    panel.querySelector('[data-food]').onclick=()=>{end();window.CannelleLand?.openFood?.();};
    panel.querySelector('[data-ball]').onclick=()=>{window.CannelleBalle?.ramener?.();message('La balle t’attend devant la maison de Cannelle.');};
    panel.querySelector('[data-happy]').onclick=()=>window.CannelleProgressionUI.panel(scene,window.CannelleTownUI.town,window.CannelleTownUI.wallet,r,()=>{},type=>{end();window.CannelleLand?.placeFood?.(type);});
    const session=()=>{const q=Care.startSession(a,cfg);q.uiDriven=false;return q;};
    panel.querySelector('[data-pet]').onclick=e=>{petting=!petting;r.carePetting=petting;e.target.setAttribute('aria-pressed',String(petting));if(petting){session();message('Bouge doucement sur Cannelle pour le caresser.');}else{finish();Care.closeSession(a,cfg);message('');}};
    for(const b of panel.querySelectorAll('[data-posture]')){b.disabled=!Care.availablePosture(cfg,b.dataset.posture);b.onclick=()=>{session();Care.setPosture(a,cfg,b.dataset.posture);};}
    for(const [sel,action] of [['[data-play]','play'],['[data-rest]','rest']])panel.querySelector(sel).onclick=()=>{petting=false;r.carePetting=false;finish();if(a.attention?.session){Care.closeSession(a,cfg);message('Laisse-le finir sa caresse, puis réessaie.');return;}const result=Care.perform(scene,r.life,id,action,wallet(r));message(result.ok?'':result.message);};
    let elapsed=1;r.focusPanelUpdate=dt=>{elapsed+=dt;if(elapsed<.2)return;elapsed=0;const current=r.life.actors.get(id);if(!current){end();return;}for(const m of panel.querySelectorAll('[data-need]')){const v=Math.max(0,Math.min(100,Math.round(['hunger','thirst'].includes(m.dataset.need)?100-current[m.dataset.need]:current[m.dataset.need])));m.value=v;const row=m.closest('.cc-need');row.querySelector('.cc-val').textContent=v+' %';row.querySelector('i').style.width=v+'%';row.classList.toggle('cc-low',v<25);}
      // Ce qu'il fait en ce moment, et s'il est sorti du bâtiment, le panneau complet revient.
      const where=current.visit?r.getScene().items.find(i=>i.id===current.visit.itemId):null;panel.querySelector('[data-status]').textContent=where?'Dans '+(where.name||'un bâtiment'):current.specialMeal?'Prend son repas':current.carry?'Dans tes bras':(current.activity||'Se promène');
      if(away){panel.querySelector('.cc-away').hidden=false;panel.querySelector('.ld-world-actions').hidden=true;panel.querySelector('[data-away-text]').textContent=where?'Cannelle est à l’intérieur. Tu peux l’appeler pour qu’il sorte jouer avec toi.':current.specialMeal?'Laisse-le finir son repas, il revient tout de suite.':'Repose-le pour jouer avec lui.';panel.querySelector('[data-call]').hidden=!where;if(!current.visit&&!current.specialMeal&&!current.carry){cleanup();worldCare(r,scene,id,interactive);return;}}const p=window.CannelleProgression.forTown(window.CannelleTownUI.town);const h=scene.progression.happiness,max=h.max||1,pct=Math.min(100,Math.floor(p.data.points/max*100));panel.querySelector('[data-happy]').hidden=!scene.progression.enabled;panel.querySelector('progress').value=pct;panel.querySelector('[data-happy] b').textContent=pct+'%';panel.querySelector('.cc-ring').style.setProperty('--p',pct);};r.focusPanelUpdate(1);return true;
  }
  function focus(r,scene,id='cannelle'){return worldCare(r,scene,id,false);}
  function hit(r,p){return [...r.population].sort((a,b)=>b.actor.y-a.actor.y).find(({actor:a,config:c})=>{const size=c.size*C.depthScale(r.getScene?.(),a.y),f=Care.sample(a,c)||Care.currentPose(a,c),box=C.poseRect(c,f,a.x-c.anchorX*size,a.y-c.anchorY*size,size);if(f.flip)box.x=2*a.x+(1-2*c.anchorX)*size-box.x-box.w;return !a.visit&&p[0]>=box.x&&p[0]<=box.x+box.w&&p[1]>=box.y&&p[1]<=box.y+box.h;})?.actor.id;}
  window.CannelleCareUI={zoneEditor,setup,open,focus,hit,save,close,preview,motionPreview};
})();
