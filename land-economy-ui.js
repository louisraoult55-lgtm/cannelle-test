(function(){
  'use strict';const E=window.CannelleEconomy,C=window.CannelleLandCore;let storage=null;try{storage=localStorage;}catch{}const town=new E.Town(storage);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const wallet={balance:()=>window.cannelleGetNuggets?.()||0,spend:n=>window.cannelleSpendNuggets?.(n)===true,earn:(n,reason)=>window.cannelleEarnNuggets?.(n,reason),canEarn:()=>typeof window.cannelleEarnNuggets==='function'};
  const NUGGET='images/currency/nugget-gold.webp';
  // Ce que chaque bâtiment ouvre sur le site.
  const ROLES={maison:'La fiche de Cannelle, son refuge.',mairie:'Les pétitions de la ville.',roue:'La grande roue et ses tirages.',arcade:'Tous les jeux de Cannelle World.',kiosque:'Le journal et ses nouvelles.',musee:'L’album et ses cartes.',ecole:'Le quiz du jour.',studio:'Tes demandes au cinéma.',radio:'Le réseau social.',stade:'Les défis.',boutique:'La boutique de Cannelle.'};
  // Images du site : version .webp légère si elle existe, sinon l'originale.
  const optimized=src=>{try{return window.CannelleLandRenderer?.optimizedSource?.(src)||src;}catch{return src;}};

  /* Présentation de la boutique : fenêtre centrée, cartes soignées. */
  if(!document.getElementById('cs-shop-style')){const st=document.createElement('style');st.id='cs-shop-style';st.textContent=`
dialog.cs-shop{position:fixed;inset:0;margin:auto;width:min(1060px,calc(100vw - 40px));height:min(860px,calc(100dvh - 48px));max-height:none;max-width:none;padding:0;border:0;border-radius:28px;background:#fbf7ee;color:#2f4536;box-shadow:0 30px 90px rgba(18,34,28,.45);overflow:hidden;font-family:Nunito,system-ui,sans-serif;flex-direction:column}
dialog.cs-shop[open]{display:flex;animation:csIn .28s cubic-bezier(.2,.8,.3,1) both}
dialog.cs-shop::backdrop{background:rgba(22,38,32,.55);backdrop-filter:blur(3px)}
@keyframes csIn{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}
.cs-shop .cs-top{position:relative;padding:26px 30px 0;background:linear-gradient(180deg,#f3ead4 0%,#fbf7ee 100%);flex:none}
.cs-shop .cs-top:after{content:'';position:absolute;inset:0;background:radial-gradient(circle at 92% -20%,rgba(226,170,70,.22),transparent 45%);pointer-events:none}
.cs-shop .cs-row{position:relative;display:flex;align-items:flex-start;gap:16px}
.cs-shop .cs-kick{font:800 11px/1 Nunito,system-ui;letter-spacing:.18em;color:#a07a3c;text-transform:uppercase}
.cs-shop h2{margin:8px 0 4px!important;font:700 34px/1.05 'Playfair Display',Georgia,serif!important;letter-spacing:-.6px;color:#2b4232!important}
.cs-shop .cs-sub{margin:0;font-size:14.5px;color:#66745e}
.cs-shop .cs-grow{flex:1;min-width:0}
.cs-shop .cs-purse{display:flex;align-items:center;gap:10px;padding:8px 16px 8px 9px;border-radius:999px;background:#fff;border:1px solid #ecdcb2;box-shadow:0 4px 14px rgba(160,120,40,.14);white-space:nowrap}
.cs-shop .cs-purse img{width:32px;height:32px;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(140,90,10,.3))}
.cs-shop .cs-purse b{font:800 20px/1 Nunito,system-ui;color:#6d4512}
.cs-shop .cs-purse small{display:block;font:800 9.5px/1 Nunito,system-ui;letter-spacing:.14em;color:#b08a48;margin-top:3px}
.cs-shop .cs-close{flex:none;width:42px;height:42px;padding:0!important;min-height:0!important;border-radius:50%!important;border:1px solid #e3dac4!important;background:#fffdf7!important;color:#5d6a55!important;font-size:22px!important;line-height:1;cursor:pointer;transition:background .15s,transform .15s}
.cs-shop .cs-close:hover{background:#f1e9d6!important;transform:rotate(90deg)}
.cs-shop .cs-tabs{position:relative;display:flex;gap:6px;margin:20px 0 0;padding:0;border-bottom:1px solid #e8e0cc}
.cs-shop .cs-tabs button{position:relative;display:flex;align-items:center;gap:8px;padding:12px 16px 14px!important;min-height:0!important;border:0!important;border-radius:12px 12px 0 0!important;background:transparent!important;color:#76836c!important;font:800 14px Nunito,system-ui!important;cursor:pointer;box-shadow:none!important}
.cs-shop .cs-tabs button:hover{color:#3d5a44!important;background:rgba(255,255,255,.55)!important}
.cs-shop .cs-tabs button[aria-pressed=true]{color:#2b4232!important;background:#fbf7ee!important}
.cs-shop .cs-tabs button[aria-pressed=true]:after{content:'';position:absolute;left:14px;right:14px;bottom:-1px;height:3px;border-radius:3px 3px 0 0;background:#d99a2b}
.cs-shop .cs-tabs i{font-style:normal;font-size:16px}
.cs-shop .cs-tabs em{font-style:normal;min-width:20px;padding:2px 7px;border-radius:999px;background:#ece5d2;color:#6c7462;font-size:11px;text-align:center}
.cs-shop .cs-tabs button[aria-pressed=true] em{background:#f6e3b5;color:#7a5216}
.cs-shop .cs-body{flex:1;overflow:auto;padding:22px 30px 30px;scrollbar-width:thin;scrollbar-color:#d6cbb0 transparent}
.cs-shop .cs-note{margin:0 0 16px;padding:10px 14px;border-radius:12px;background:#f1ecdc;color:#6a6248;font-size:13px}
.cs-shop .cs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:18px}
.cs-shop .cs-card{position:relative;display:flex;flex-direction:column;border-radius:22px;background:#fff;border:1px solid #ebe4d2;box-shadow:0 2px 0 rgba(255,255,255,.9) inset,0 6px 18px rgba(70,60,30,.06);overflow:hidden;transition:transform .2s,box-shadow .2s}
.cs-shop .cs-card:hover{transform:translateY(-3px);box-shadow:0 14px 30px rgba(70,60,30,.13)}
.cs-shop .cs-stage{position:relative;height:178px;background:radial-gradient(ellipse at 50% 92%,#dfe9cf 0%,#eef2e2 38%,#f8f6ee 70%);overflow:hidden}
.cs-shop .cs-stage:before{content:'';position:absolute;left:18%;right:18%;bottom:14px;height:18px;border-radius:50%;background:radial-gradient(rgba(60,70,40,.22),transparent 70%)}
.cs-shop .cs-stage img{position:absolute;inset:12px 14px 10px;width:calc(100% - 28px);height:calc(100% - 22px);object-fit:contain;transition:opacity .35s,transform .35s;filter:drop-shadow(0 8px 10px rgba(50,40,20,.18))}
.cs-shop .cs-card:hover .cs-stage img{transform:scale(1.04)}
.cs-shop .cs-stage img.cs-next{opacity:0}
.cs-shop .cs-card.cs-peek .cs-stage img.cs-now{opacity:0}
.cs-shop .cs-card.cs-peek .cs-stage img.cs-next{opacity:1}
.cs-shop .cs-missing{position:absolute;inset:0;display:grid;place-items:center;color:#9aa38e;font-size:13px}
.cs-shop .cs-chip{position:absolute;top:12px;left:12px;padding:5px 10px;border-radius:999px;background:rgba(255,255,255,.92);color:#4b5c45;font:800 11px Nunito,system-ui;box-shadow:0 2px 8px rgba(0,0,0,.08)}
.cs-shop .cs-chip.gold{background:linear-gradient(135deg,#f7d67e,#e0a63a);color:#4a2e08}
.cs-shop .cs-chip.green{background:#dcebd3;color:#2f5a37}
.cs-shop .cs-peek-label{position:absolute;right:12px;top:12px;padding:5px 10px;border-radius:999px;background:#2f4536;color:#fff8e6;font:800 11px Nunito,system-ui;opacity:0;transform:translateY(-4px);transition:.25s}
.cs-shop .cs-card.cs-peek .cs-peek-label{opacity:1;transform:none}
.cs-shop .cs-info{display:flex;flex-direction:column;gap:6px;padding:14px 16px 16px;flex:1}
.cs-shop .cs-info h3{margin:0!important;font:700 19px/1.2 'Playfair Display',Georgia,serif!important;color:#2b4232!important}
.cs-shop .cs-desc{margin:0;font-size:12.5px;line-height:1.5;color:#6c7864}
.cs-shop .cs-pips{display:flex;align-items:center;gap:5px;margin:2px 0}
.cs-shop .cs-pips span{width:22px;height:6px;border-radius:6px;background:#ebe5d4}
.cs-shop .cs-pips span.on{background:linear-gradient(90deg,#e2a13a,#f0c463)}
.cs-shop .cs-pips small{margin-left:4px;font:800 11px Nunito,system-ui;color:#8a7650}
.cs-shop .cs-actions{display:grid;gap:7px;margin-top:auto;padding-top:8px}
.cs-shop .cs-buy{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:44px!important;padding:6px 6px 6px 16px!important;border:0!important;border-radius:14px!important;background:linear-gradient(180deg,#43704f,#355c40)!important;color:#fffdf2!important;font:800 13.5px Nunito,system-ui!important;cursor:pointer;box-shadow:0 6px 14px rgba(53,92,64,.22)!important;transition:transform .15s,filter .15s}
.cs-shop .cs-buy:hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.06)}
.cs-shop .cs-buy>span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cs-shop .cs-buy .cs-price{flex:none;display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:10px;background:rgba(255,255,255,.16);font-weight:800}
.cs-shop .cs-price img{width:17px;height:17px;object-fit:contain}
.cs-shop .cs-buy.solo{justify-content:center;padding:6px 16px!important}
.cs-shop .cs-buy:disabled{cursor:default;background:#efebdf!important;color:#8a8f7c!important;box-shadow:none!important}
.cs-shop .cs-buy:disabled .cs-price{background:#e4dfcf}
.cs-shop .cs-ghost{width:100%;min-height:40px!important;border-radius:13px!important;border:1px solid #ddd5bf!important;background:#fffdf7!important;color:#3d5a44!important;font:800 13px Nunito,system-ui!important;cursor:pointer}
.cs-shop .cs-ghost:hover{background:#f5efe0!important}
.cs-shop .cs-max{display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;border-radius:14px;background:linear-gradient(135deg,#fff2cf,#f8e0a6);color:#7a5216;font:800 13px Nunito,system-ui}
.cs-shop .cs-empty{grid-column:1/-1;padding:40px;text-align:center;color:#7d8873;font-size:14px}
.cs-shop .cs-toast{position:absolute;left:50%;bottom:22px;transform:translate(-50%,20px);max-width:80%;padding:12px 18px;border-radius:14px;background:#2b4232;color:#fff8e6;font:700 14px Nunito,system-ui;box-shadow:0 12px 30px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:.3s}
.cs-shop .cs-toast.show{opacity:1;transform:translate(-50%,0)}
@media(max-width:700px){.cs-shop .cs-top{padding:20px 18px 0}.cs-shop .cs-body{padding:16px 18px 24px}.cs-shop h2{font-size:27px!important}.cs-shop .cs-row{flex-wrap:wrap}.cs-shop .cs-tabs button{padding:10px 10px 12px!important}}
@media (prefers-reduced-motion: reduce){dialog.cs-shop[open]{animation:none}.cs-shop .cs-card,.cs-shop .cs-stage img{transition:none}}`;document.head.append(st);}

  function open(scene,onChange,visit,id,options={}){
    const store=options.town||town,purse=options.wallet||wallet,d=document.createElement('dialog');let tab=id?'owned':(['food','decoration'].includes(options.tab)?options.tab:'owned');
    d.className='cs-shop';d.setAttribute('aria-label','Boutique de la ville');
    d.innerHTML='<div class="cs-top"><div class="cs-row"><div class="cs-grow"><span class="cs-kick">Cannelle World · Boutique</span><h2>La boutique de la ville</h2><p class="cs-sub">'+(options.preview?'Essai de l’atelier · Nuggets fictifs, aucune dépense sur ton compte.':'Améliore les lieux de Cannelle et embellis sa ville.')+'</p></div><div class="cs-purse" title="Tes Nuggets"><img src="'+NUGGET+'" alt=""><span><b data-balance></b><small>NUGGETS</small></span></div><button class="cs-close" data-close aria-label="Fermer">×</button></div>'
      +'<div class="cs-tabs" role="tablist"><button data-shop-tab="owned"><i aria-hidden="true">🏠</i>Améliorations<em data-count="owned"></em></button><button data-shop-tab="decoration"><i aria-hidden="true">🌳</i>Décorations<em data-count="decoration"></em></button><button data-shop-tab="food"><i aria-hidden="true">🍗</i>Nourriture<em data-count="food"></em></button></div></div>'
      +'<div class="cs-body"><div class="cs-grid" data-town-list></div></div><p class="cs-toast" role="status" aria-live="polite"></p>';
    const fmt=n=>Math.floor(n).toLocaleString('fr-FR');
    const price=n=>'<span class="cs-price"><img src="'+NUGGET+'" alt="">'+fmt(n)+'</span>';
    const stage=(src,name,next,chip)=>'<div class="cs-stage">'+(src?'<img class="cs-now" src="'+esc(optimized(src))+'" alt="'+esc(name)+'" data-orig="'+esc(src)+'">':'<span class="cs-missing">Visuel à venir</span>')+(next?'<img class="cs-next" src="'+esc(optimized(next.src))+'" alt="" data-orig="'+esc(next.src)+'"><span class="cs-peek-label">Aperçu niveau '+next.level+'</span>':'')+(chip||'')+'</div>';
    const pips=(level,max)=>max>1?'<div class="cs-pips">'+Array.from({length:max},(_,i)=>'<span class="'+(i<level?'on':'')+'"></span>').join('')+'<small>Niveau '+level+' / '+max+'</small></div>':'';
    let renderedBalance,toastTimer;
    const toast=t=>{const el=d.querySelector('.cs-toast');if(!t){el.classList.remove('show');return;}el.textContent=t;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3200);};
    const lists={
      owned:()=>store.allItems(scene).filter(i=>i.type!=='casino'&&(!id||i.id===id)&&store.record(i).level&&scene.catalog.find(c=>c.id===i.type)?.category==='building'),
      decoration:()=>store.allItems(scene).filter(i=>i.fixedDecoration),
      food:()=>scene.catalog.filter(c=>c.category==='food'&&(c.id!=='croquettes'||window.CannelleProgression?.croquettesOk))
    };
    function render(){
      renderedBalance=purse.balance();const money=purse.balance();
      d.querySelector('[data-balance]').textContent=fmt(money);
      d.querySelectorAll('[data-shop-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.shopTab===tab)));
      for(const k of Object.keys(lists)){const el=d.querySelector('[data-count="'+k+'"]');try{el.textContent=lists[k]().length;}catch{el.textContent='';}}
      let html='';
      if(tab==='owned'){
        html=lists.owned().map(i=>{
          const c=scene.catalog.find(c=>c.id===i.type),level=Math.min(store.record(i).level,c.maxLevel),next=level+1,source=C.itemSources(scene,{...i,level}).base,nextSrc=next<=c.maxLevel?C.itemSources(scene,{...i,level:next}).base:null,ready=!!nextSrc,cost=c.economy.costs[next-1];
          const chip=level>=c.maxLevel?'<span class="cs-chip gold">★ Niveau max</span>':'<span class="cs-chip">Niveau '+level+'</span>';
          let buy;
          if(next>c.maxLevel)buy='<div class="cs-max">✨ Niveau maximal atteint</div>';
          else if(!ready)buy='<button class="cs-buy solo" disabled>Prochain niveau bientôt</button>';
          else{const miss=Math.ceil(cost-money);buy='<button class="cs-buy" data-buy="'+esc(i.id)+'" data-peek '+(miss>0?'disabled':'')+'><span>'+(miss>0?'Il manque '+fmt(miss):'Niveau '+next)+'</span>'+price(cost)+'</button>';}
          return '<article class="cs-card">'+stage(source,c.name,ready?{src:nextSrc,level:next}:null,chip)+'<div class="cs-info"><h3>'+esc(i.name)+'</h3><p class="cs-desc">'+esc(ROLES[i.type]||c.benefit||'')+'</p>'+pips(level,c.maxLevel)+'<div class="cs-actions">'+buy+(c.target?'<button class="cs-ghost" data-visit="'+esc(i.id)+'">Ouvrir</button>':'')+'</div></div></article>';
        }).join('')||'<p class="cs-empty">Aucun bâtiment à améliorer pour le moment.</p>';
      }else if(tab==='decoration'){
        html=lists.decoration().map(i=>{
          const c=scene.catalog.find(c=>c.id===i.type),record=store.record(i),owned=record.level>0,stored=owned&&record.decorStored,offer=store.offer(scene,c.id),cost=offer.cost,ready=scene.economy.enabled&&!offer.locked;
          const chip=offer.locked?'<span class="cs-chip">🔒 À débloquer</span>':stored?'<span class="cs-chip">Rangée</span>':owned?'<span class="cs-chip green">✓ Sur la carte</span>':'';
          const can=options.onPlace&&ready&&(owned||money>=cost),miss=Math.ceil(cost-money);
          const label=stored?'Remettre sur la carte':owned?'Déplacer':offer.locked?'Bonheur maximal requis':!ready?'Bientôt disponible':!cost?'Placer gratuitement':miss>0?'Il manque '+fmt(miss):'Placer';
          return '<article class="cs-card">'+stage(C.itemSources(scene,i).base,c.name,null,chip)+'<div class="cs-info"><h3>'+esc(i.name)+'</h3><p class="cs-desc">'+esc(c.benefit||'')+'</p><div class="cs-actions"><button class="cs-buy'+(owned||!cost?' solo':'')+'" data-decor="'+esc(i.id)+'" data-type="'+esc(i.type)+'" '+(!can?'disabled':'')+'><span>'+label+'</span>'+(owned||!cost?'':price(cost))+'</button>'+(owned&&!stored?'<button class="cs-ghost" data-store-decor="'+esc(i.id)+'">Retirer de la carte</button>':'')+(c.id==='pavillon-repos'?'<button class="cs-ghost" data-test-pavilion="'+esc(i.id)+'">Tester l’animation</button>':'')+'</div></div></article>';
        }).join('')||'<p class="cs-empty">Les décorations seront bientôt disponibles.</p>';
      }else html=lists.food().map(c=>{
        const offer=store.offer(scene,c.id),ready=!!offer.image&&scene.economy.enabled&&!offer.locked&&(c.category!=='food'||scene.progression?.enabled),action=offer.slot?'data-buy="'+esc(offer.slot.id)+'"':'data-place="'+esc(c.id)+'"',available=ready&&(offer.slot||options.onPlace)&&money>=offer.cost,miss=Math.ceil(offer.cost-money);
        const label=offer.locked?'Bonheur maximal requis':!ready?'Bientôt disponible':miss>0?'Il manque '+fmt(miss):offer.slot?'Construire':'Servir';
        const chip=offer.gift?'<span class="cs-chip gold">🎁 Offerte</span>':'';
        return '<article class="cs-card">'+stage(offer.image,c.name,null,chip)+'<div class="cs-info"><h3>'+esc(c.name)+'</h3><p class="cs-desc">'+esc(c.benefit||'')+'</p><div class="cs-actions"><button class="cs-buy'+(offer.cost?'':' solo')+'" '+action+' '+(!available?'disabled':'')+'><span>'+label+'</span>'+(offer.cost?price(offer.cost):'')+'</button></div></div></article>';
      }).join('');
      const list=d.querySelector('[data-town-list]');list.innerHTML=html;
      // Si la version légère d'une image manque, on reprend l'originale.
      list.querySelectorAll('img[data-orig]').forEach(im=>{im.onerror=()=>{if(im.src.indexOf(im.dataset.orig)<0){im.onerror=null;im.src=im.dataset.orig;}};});
    }
    // Survol du bouton « Passer au niveau » : aperçu du niveau suivant.
    d.addEventListener('pointerover',e=>{const card=e.target.closest('.cs-card');d.querySelectorAll('.cs-peek').forEach(c=>{if(c!==card||!e.target.closest('[data-peek]'))c.classList.remove('cs-peek');});if(card&&e.target.closest('[data-peek]')&&card.querySelector('.cs-next'))card.classList.add('cs-peek');});
    d.addEventListener('pointerleave',()=>d.querySelectorAll('.cs-peek').forEach(c=>c.classList.remove('cs-peek')));
    d.onclick=e=>{const b=e.target.closest('button');if(!b){if(e.target===d)d.close();return;}
      if(b.hasAttribute('data-close')){d.close();return;}
      if(b.dataset.shopTab&&['owned','decoration','food'].includes(b.dataset.shopTab)){tab=b.dataset.shopTab;id=null;render();d.querySelector('.cs-body').scrollTop=0;return;}
      if(b.dataset.visit){const i=store.scene(scene).items.find(i=>i.id===b.dataset.visit);d.close();if(i)visit(i);return;}
      if(b.dataset.storeDecor){
        const result=store.storeDecoration(scene,b.dataset.storeDecor);
        if(result.ok)onChange();
        render();toast(result.message);
        return;
      }
      if(b.dataset.testPavilion){
        const pavilion=store.allItems(scene).find(i=>i.id===b.dataset.testPavilion);
        if(pavilion){d.close();window.CannelleProgression.previewPavilion(scene,pavilion);}
        return;
      }
      if(b.dataset.decor){d.close();options.onPlace?.(b.dataset.type,b.dataset.decor);return;}
      if(b.dataset.place){const type=b.dataset.place;d.close();options.onPlace?.(type);return;}
      const result=b.dataset.buy?store.purchase(scene,b.dataset.buy,purse):null;
      if(result){toast(result.message);if(result.ok)onChange();render();}
    };
    document.body.append(d);render();d.showModal();const timer=setInterval(()=>{d.querySelector('[data-balance]').textContent=fmt(purse.balance());if(purse.balance()!==renderedBalance)render();},2000);d.onclose=()=>{clearInterval(timer);clearTimeout(toastTimer);d.remove();};return d;
  }
  // Anciennes étiquettes « +N Nuggets » supprimées. Les pastilles de notification
  // rouges au-dessus des bâtiments sont dessinées par land-notifications.js.
  function badges(){}
  window.CannelleTownUI={town,open,badges,wallet};
})();
