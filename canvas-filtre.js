/* Filtres du canvas de la carte, version rapide.
   Dans Chrome, un dessin avec ctx.filter (assombrir la nuit, flou…) sur le grand canvas de la carte
   coûte autant que de refiltrer tout l'écran. On dessine donc l'image filtrée dans un petit canvas
   de brouillon de la taille de l'objet, puis on la recopie : même rendu, 40 à 50 % d'images par
   seconde en plus la nuit. Ne touche qu'au canvas de la carte (classe ld-map), jamais aux jeux. */
(function(){
 const P=CanvasRenderingContext2D.prototype,di=P.drawImage;let scratch=null,sg=null;
 P.drawImage=function(img,...a){
  const f=this.filter;
  if(!f||f==='none'||!this.canvas.classList||!this.canvas.classList.contains('ld-map'))return di.call(this,img,...a);
  let sx,sy,sw,sh,dx,dy,dw,dh;
  if(a.length===2){[dx,dy]=a;dw=img.naturalWidth||img.width;dh=img.naturalHeight||img.height;sx=0;sy=0;sw=dw;sh=dh;}
  else if(a.length===4){[dx,dy,dw,dh]=a;sx=0;sy=0;sw=img.naturalWidth||img.width;sh=img.naturalHeight||img.height;}
  else{[sx,sy,sw,sh,dx,dy,dw,dh]=a;}
  const m=this.getTransform();
  const pts=[[dx,dy],[dx+dw,dy],[dx,dy+dh],[dx+dw,dy+dh]].map(([x,y])=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]);
  const blur=/blur\(([\d.]+)px\)/.exec(f),pad=blur?Math.ceil(+blur[1]*3*Math.hypot(m.a,m.b))+2:1;
  let bx=Math.floor(Math.min(...pts.map(p=>p[0])))-pad,by=Math.floor(Math.min(...pts.map(p=>p[1])))-pad;
  const bw=Math.ceil(Math.max(...pts.map(p=>p[0])))+pad-bx,bh=Math.ceil(Math.max(...pts.map(p=>p[1])))+pad-by;
  if(bw<=0||bh<=0||bw*bh>4e6)return di.call(this,img,...a);
  if(!scratch){scratch=document.createElement('canvas');sg=scratch.getContext('2d');}
  if(scratch.width<bw||scratch.height<bh){scratch.width=Math.max(bw,scratch.width);scratch.height=Math.max(bh,scratch.height);}
  sg.setTransform(1,0,0,1,0,0);sg.globalAlpha=1;sg.globalCompositeOperation='source-over';sg.filter='none';sg.clearRect(0,0,bw,bh);
  sg.setTransform(m.a,m.b,m.c,m.d,m.e-bx,m.f-by);sg.imageSmoothingEnabled=this.imageSmoothingEnabled;sg.imageSmoothingQuality=this.imageSmoothingQuality;sg.filter=f;
  di.call(sg,img,sx,sy,sw,sh,dx,dy,dw,dh);
  this.save();this.setTransform(1,0,0,1,0,0);this.filter='none';di.call(this,scratch,0,0,bw,bh,bx,by,bw,bh);this.restore();
 };
})();
