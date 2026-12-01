/* Opacité de la barre de navigation (réglable dans Paramètres). */
(function(){
  const KEY='cannelleBarreOpaciteV1', DEF=85;
  function lire(){ try{ const v=parseInt(localStorage.getItem(KEY),10); return isNaN(v)?DEF:Math.max(30,Math.min(100,v)); }catch(e){ return DEF; } }
  function appliquer(v){ document.documentElement.style.setProperty('--cl-nav-a', (v/100).toFixed(2)); }
  function regler(v){ v=Math.max(30,Math.min(100,v|0)); try{ localStorage.setItem(KEY,String(v)); }catch(e){} appliquer(v); }
  function mountSettings(body){
    if(!body||body.querySelector('.cb-bloc')) return;
    const d=document.createElement('div');
    d.className='cb-bloc';
    d.style.cssText='margin:0 0 20px;padding:14px 16px;border:1px solid #E8DCCB;border-radius:14px;background:#FFFDF9;';
    d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;color:#5A3A22;font-size:.92rem;margin-bottom:8px;"><span>Opacité de la barre du haut</span><span class="cb-val"></span></div>'
      +'<input type="range" class="cb-range" min="30" max="100" step="1" style="width:100%;accent-color:#8B5A2B;cursor:pointer;">'
      +'<div style="display:flex;justify-content:space-between;font-size:.74rem;color:#8A7260;margin-top:4px;"><span>Transparente</span><span>Opaque</span></div>';
    const sec=body.querySelector('.cw-settings');
    if(sec){ d.style.margin='14px 0 0'; const note=[...sec.querySelectorAll('p,small')].pop(); if(note&&note.parentNode===sec) sec.insertBefore(d,note); else sec.appendChild(d); }
    else body.insertBefore(d, body.firstChild);
    const r=d.querySelector('.cb-range'), t=d.querySelector('.cb-val');
    r.value=lire(); t.textContent=r.value+' %';
    r.addEventListener('input',()=>{ regler(+r.value); t.textContent=r.value+' %'; });
  }
  appliquer(lire());
  window.CannelleBarre={ lire, regler, mountSettings };
})();
