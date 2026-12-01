/* Atmospheric layers, cached cloud textures and ground rain impacts. */
(function(){
  'use strict';
  const R=window.CannelleLandRenderer,C=window.CannelleLandCore;if(!R||!C)return;
  const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
  function cloud(seed){
    const c=document.createElement('canvas');c.width=512;c.height=192;const g=c.getContext('2d');
    // Soft irregular overlapping volumes, generated once rather than every frame.
    for(let j=0;j<48;j++){
      const u=hash(seed+j),x=94+u*324;
      const y=93+Math.sin(u*6+seed)*15+(hash(seed+j+100)-.5)*45;
      const r=12+hash(seed+j+200)*35;
      const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,'rgba(248,250,253,.48)');a.addColorStop(.5,'rgba(233,239,247,.25)');a.addColorStop(1,'rgba(224,233,246,0)');g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r);
    }return c;
  }
  const originalAsset=R.prototype.asset, graded=new WeakMap();
  R.prototype.asset=function(src){
    const image=originalAsset.call(this,src);
    if(!image||!/(terrain-v3|panorama-v2)-jour\.webp(?:[?#]|$)/.test(src||''))return image;
    if(graded.has(image))return graded.get(image);
    const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const ctx=canvas.getContext('2d');
    // Rendering-only colour grade: original geometry and source files stay intact.
    ctx.filter='saturate(0.76) hue-rotate(4deg) brightness(1.01) contrast(0.98)';ctx.drawImage(image,0,0);
    Object.defineProperties(canvas,{naturalWidth:{value:canvas.width},naturalHeight:{value:canvas.height}});
    graded.set(image,canvas);return canvas;
  };
  const margins=R.prototype.drawMapMargins;
  const brusselsSlot=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Brussels',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
  // Stable for a local hour and shared by the workshop and the map.
  function clearCount(renderer){
    const minute=Math.floor(Date.now()/60000);
    if(renderer.skyMinute!==minute){
      renderer.skyMinute=minute;
      const slot=brusselsSlot.format(new Date());
      let seed=1;for(const c of slot)seed=Math.imul(seed,31)+c.charCodeAt(0)|0;
      renderer.clearClouds=[0,0,0,0,0,1][Math.abs(seed)%6]; // beau temps : ciel dégagé, tout au plus un petit nuage de temps en temps
    }
    return renderer.clearClouds;
  }
  R.prototype.drawMapMargins=function(scene){
    margins.call(this,scene);
    drawMarginImpacts(this,scene);
    if(!/terrain-v3-jour\./.test(scene.terrain?.day||''))return;
    const g=this.ctx,z=this.camera.zoom||1,left=-this.camera.x/z,right=left+this.w/z,top=-this.camera.y/z;
    const {cloud:cover=0,storm=0}=this.weather, night=C.weights(this.hour).night;
    const fair=clearCount(this), amount=Math.min(1,cover/.65);
    if(amount<.015 && !fair)return;
    const t=this.reduced?.matches||window.CannelleUI?.reduced?.()?0:this.clock;
    const height=scene.height, band=height*.17;
    this.skyTextures??=Array.from({length:5},(_,i)=>cloud(19+i*73));
    g.save();g.filter='none';
    if(amount>.015){
      const shade=g.createLinearGradient(0,Math.min(0,top),0,band*1.25);
      const dark=night*.85+storm*.18, rgb=[133,145,159].map(c=>Math.round(c*(1-Math.min(.91,dark))));
      const tint=a=>'rgba('+rgb.join(',')+','+a+')';
      shade.addColorStop(0,tint(.99));shade.addColorStop(.43,tint(.94));shade.addColorStop(.77,tint(.43));shade.addColorStop(1,tint(0));
      g.globalAlpha=amount;g.fillStyle=shade;
      g.fillRect(left,Math.min(0,top),right-left,band*1.25-Math.min(0,top));
    }
    // Oversized layers tile in world coordinates, so zoom never resets the clouds.
    for(let layer=0;layer<3;layer++){
      const dense=layer!==0;
      if(dense && amount<.015)continue;
      const count=dense?9:fair;
      if(!count)continue;
      const stride=scene.width/count, speed=[1.7,2.9,4.1][layer],shift=t*speed;
      for(let j=Math.floor((left-shift)/stride)-5;j<=Math.ceil((right-shift)/stride)+1;j++){
        const seed=j*31+layer*89, size=dense?stride*(1.6+hash(seed)*1.8):150+hash(seed)*270;
        const x=j*stride+shift+(hash(seed+2)-.5)*stride*.7;
        if(x+size<left||x>right)continue;
        const h=size*(dense?.29:.33);
        const altitude=layer===2?.035+.13*hash(seed+5)**1.6:layer===1?-.045+.105*hash(seed+7):.015+.09*hash(seed+5);
        const y=altitude*height-h*.48+height*.009*Math.sin(t*.022+seed);
        g.globalAlpha=(dense?amount*(layer===1?.86:.68):.63)*(1-night*.77)*(1-storm*.34);
        g.drawImage(this.skyTextures[Math.abs(j+layer*3)%5],x,y,size,h);
      }
    }
    g.restore();
  };
  function drawMarginImpacts(r,scene){
    const mask=r.weatherImpactMask,rain=r.weather.rain;
    if(!mask||rain<.02||r.reduced?.matches||window.CannelleUI?.reduced?.())return;
    const z=r.camera.zoom,left=-r.camera.x/z,right=left+r.w/z;
    if(left>=0&&right<=scene.width)return;
    const g=r.ctx,span=192,mw=mask.width/1774*scene.width,ox=mask.offsetX/1774*scene.width;
    g.save();g.lineWidth=.95;g.strokeStyle='#dfedf7';
    for(let col=Math.floor(left/span);col<=Math.floor(right/span);col++){
      if(col*span>=0&&(col+1)*span<=scene.width)continue;
      for(let i=0;i<Math.ceil(77*rain);i++){
        const seed=col*821+i*17,age=r.clock*(1.2+hash(seed+9))+hash(seed+18);
        const cycle=Math.floor(age),t=age-cycle,x=(col+hash(seed+cycle*47))*span;
        if((x>=0&&x<scene.width)||x<left||x>right)continue;
        const y=(.35+hash(seed+cycle*71+16)*.65)*scene.height;
        const u=Math.min(mask.W-1,Math.max(0,Math.floor((x-ox)/mw*mask.W)));
        const v=Math.min(mask.H-1,Math.floor(y/scene.height*mask.H));
        const wet=mask.covGrid[v*mask.W+u]>100;
        // The water renderer already draws impacts inside its panoramic mask.
        if(wet && x>=ox && x<ox+mw)continue;
        const depth=C.depthScale(scene,y),radius=(.8+t*(wet?5.8:3.2))*depth;
        g.globalAlpha=(1-t)*Math.sqrt(rain)*.74;g.beginPath();
        g.ellipse(x,y,radius,radius*(wet?.42:.25),0,0,Math.PI*2);
        if(t<.4){const lift=Math.sin(t/.4*Math.PI)*3*depth;g.moveTo(x-t*7,y-lift);g.lineTo(x-t*7,y-lift+1);g.moveTo(x+t*7,y-lift*.7);g.lineTo(x+t*7,y-lift*.7+1);}
        g.stroke();
      }
    }
    g.restore();
  }
  const paths=R.prototype.drawPaths;
  R.prototype.drawPaths=function(scene){
    paths.call(this,scene);
    if(!/terrain-v3-jour\./.test(scene.terrain?.day||''))return;
    const g=this.ctx,n=C.weights(this.hour).night,reduced=this.reduced?.matches||window.CannelleUI?.reduced?.(),time=reduced?0:this.clock;
    const rain=this.weather.rain||0,mask=window.__cannelleWaterGrid;
    if(reduced||rain<.02||!mask||Math.abs(scene.width/scene.height-mask.aspect)>.01)return;
    g.save();g.strokeStyle=n>.45?'#d5e7f5':'#e0edf5';g.lineWidth=.95;
    this.groundDropSeeds??=Array.from({length:680},(_,i)=>[1.5+hash(i+40),hash(i+700)]);
    for(let i=0;i<Math.ceil(680*rain);i++){
      const age=time*this.groundDropSeeds[i][0] + this.groundDropSeeds[i][1],cycle=Math.floor(age),t=age-cycle;
      const x=hash(i*11+cycle*97)*scene.width,y=(.35+hash(i*19+cycle*53)*.56)*scene.height;
      const gx=Math.min(mask.W-1,Math.floor(x/scene.width*mask.W)),gy=Math.min(mask.H-1,Math.floor(y/scene.height*mask.H));
      if(mask.grid[gy*mask.W+gx]>0)continue;
      const depth=C.depthScale(scene,y),r=(.8+t*3.2)*depth;
      g.globalAlpha=(1-t)*Math.sqrt(rain)*.76;
      g.beginPath();g.ellipse(x,y,r,r*.25,0,0,Math.PI*2);g.stroke();
      if(t<.4){const lift=Math.sin(t/.4*Math.PI)*3.4*depth;g.beginPath();g.moveTo(x-t*7,y-lift);g.lineTo(x-t*7,y-lift+1);g.moveTo(x+t*7,y-lift*.7);g.lineTo(x+t*7,y-lift*.7+1);g.stroke();}
    }g.restore();
  };
  const contact=R.prototype.drawContactShadows,shadowMasks=new WeakMap();
  R.prototype.drawContactShadows=function(scene){
    if(scene.appearance?.contactShadows===false)return;
    const g=this.ctx,night=C.weights(this.hour).night,cloudiness=this.weather.cloud||0;
    for(const item of scene.items){
      const cat=scene.catalog.find(c=>c.id===item.type);
      if(cat?.category!=='building'||cat.placement==='water'||item.contactShadow===false)continue;
      const im=this.asset(C.itemSources(scene,item).base);if(!im)continue;
      let mask=shadowMasks.get(im);
      if(!mask){
        mask=document.createElement('canvas');mask.width=im.naturalWidth;mask.height=im.naturalHeight;
        const c=mask.getContext('2d');c.drawImage(im,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#202b30';c.fillRect(0,0,mask.width,mask.height);shadowMasks.set(im,mask);
      }
      const angle=(item.shadowAngle??-140)*Math.PI/180,length=item.shadowLength??.45,depth=C.depthScale(scene,item.y);
      const alpha=(item.shadowStrength??.28)*(1-night*.85)*(1-cloudiness*.65);if(alpha<=.003)continue;
      // L'ombre floutée est calculée une fois puis réutilisée : le flou à chaque image coûtait
      // l'essentiel du temps de dessin de la carte. Même rendu, à la résolution de l'écran.
      const blur=item.shadowBlur??2,kx=-Math.cos(angle)*length,ky=-Math.sin(angle)*length;
      const density=Math.max(.5,Math.min(4,Math.ceil((this.camera?.zoom||1)*(this.dpr||1)*4)/4));
      const key=[mask.width,mask.height,item.width,item.height,depth.toFixed(4),kx.toFixed(4),ky.toFixed(4),blur,density].join('|');
      this.shadowCache??=new Map();let entry=this.shadowCache.get(key);
      if(!entry){
       // Boîte de l'ombre déformée, en coordonnées de la carte (relatives au pied du bâtiment).
       const pts=[[-item.width/2,-item.height],[item.width/2,-item.height],[-item.width/2,0],[item.width/2,0]].map(([x,y])=>[(x+kx*y)*depth,ky*y*depth]);
       const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),pad=Math.ceil(blur*3)+2;
       const bx=Math.min(...xs),by=Math.min(...ys),bw=Math.max(...xs)-bx,bh=Math.max(...ys)-by;
       const cw=Math.max(1,Math.ceil(bw*density)+pad*2),ch=Math.max(1,Math.ceil(bh*density)+pad*2);
       const off=document.createElement('canvas');off.width=cw;off.height=ch;const o=off.getContext('2d');
       o.filter='blur('+blur+'px)';
       o.setTransform(density,0,0,density,pad-bx*density,pad-by*density);o.scale(depth,depth);o.transform(1,0,kx,ky,0,0);
       o.drawImage(mask,-item.width/2,-item.height,item.width,item.height);
       entry={off,x:bx-pad/density,y:by-pad/density,w:cw/density,h:ch/density};
       if(this.shadowCache.size>80)this.shadowCache.delete(this.shadowCache.keys().next().value);
       this.shadowCache.set(key,entry);
      }
      g.save();g.globalAlpha=alpha;
      g.drawImage(entry.off,item.x+(item.shadowX??0)*depth+entry.x,item.y+(item.shadowY??0)*depth+entry.y,entry.w,entry.h);g.restore();
    }
    contact.call(this,scene);
  };
  // Small nocturnal groups, drawn in world space before buildings and characters.
  // Each renderer owns its particles: the workshop and homepage stay independent.
  const atmospherePaths=R.prototype.drawPaths;
  R.prototype.drawPaths=function(scene){
    atmospherePaths.call(this,scene);
    const night=C.weights(this.hour).night;
    const visibility=Math.max(0,Math.min(1,(night-.18)/.65));
    if(visibility<=0){this.fireflyLastClock=null;return;}
    const reduced=this.reduced?.matches||window.CannelleUI?.reduced?.();
    const time=Number.isFinite(this.clock)?this.clock:0;
    const dt=reduced||this.fireflyLastClock==null?0:Math.max(0,Math.min(.08,time-this.fireflyLastClock));
    this.fireflyLastClock=time;
    if(!this.fireflyGroups){
      // Quiet patches beside the banks and at the edges of the meadow.
      this.fireflyGroups=[[.17,.48],[.36,.64],[.65,.48],[.80,.65]].map(([x,y])=>({
        x,y,flies:Array.from({length:6},()=>({
          x:(Math.random()-.5)*.045,y:(Math.random()-.5)*.035,
          tx:0,ty:0,vx:0,vy:0,wait:0,phase:Math.random()*Math.PI*2,
          speed:.65+Math.random()*.55,r:.85+Math.random()*.30
        }))
      }));
    }
    const g=this.ctx,mask=window.__cannelleWaterGrid;
    const zoom=Math.max(.01,this.camera?.zoom||1);
    const rain=Math.max(0,Math.min(1,this.weather?.rain||0));
    g.save();g.filter='none';g.globalCompositeOperation='source-over';
    for(const group of this.fireflyGroups)for(const f of group.flies){
      if(!reduced){
        f.wait-=dt;
        if(f.wait<=0){
          f.tx=(Math.random()-.5)*.065;f.ty=(Math.random()-.5)*.045;
          f.wait=3+Math.random()*5;
        }
        // Spring steering, with damped velocity: no sudden turns or teleportation.
        const ease=1-Math.exp(-dt*.8);
        f.vx+=((f.tx-f.x)*.38-f.vx)*ease;
        f.vy+=((f.ty-f.y)*.38-f.vy)*ease;
        f.x+=f.vx*dt;f.y+=f.vy*dt;
      }
      const t=reduced?0:time;
      const x=(group.x+f.x)*scene.width;
      const y=(group.y+f.y)*scene.height+Math.sin(t*.65+f.phase)*1.5;
      // Keep glows off open water when the existing water mask is available.
      if(mask&&Math.abs(scene.width/scene.height-mask.aspect)<.01){
        const gx=Math.max(0,Math.min(mask.W-1,Math.floor(x/scene.width*mask.W)));
        const gy=Math.max(0,Math.min(mask.H-1,Math.floor(y/scene.height*mask.H)));
        if(mask.grid[gy*mask.W+gx]>0)continue;
      }
      const pulse=.12+.88*Math.pow((1+Math.sin(t*f.speed+f.phase))/2,2);
      const alpha=visibility*pulse*.91*(1-rain*.65);
      const radius=f.r/zoom,halo=radius*3.4;
      // A subpixel core and a tiny soft halo, never large white discs.
      if(!this.fireflySprite){
        const sprite=document.createElement('canvas');sprite.width=sprite.height=64;
        const c=sprite.getContext('2d'),glow=c.createRadialGradient(32,32,0,32,32,32);
        glow.addColorStop(0,'rgba(233,244,151,.65)');glow.addColorStop(1,'rgba(206,225,128,0)');
        c.fillStyle=glow;c.fillRect(0,0,64,64);
        c.beginPath();c.arc(32,32,32/3.4,0,Math.PI*2);c.fillStyle='#eff8ad';c.fill();
        this.fireflySprite=sprite;
      }
      g.globalAlpha=alpha;g.drawImage(this.fireflySprite,x-halo,y-halo,2*halo,2*halo);
    }
    g.restore();
  };
})();
