(function(){
  'use strict';
  let panel=null;const state={mode:'auto',hour:null,intensity:.85};
  const renderer=()=>window.CannelleLand?.getRenderer?.();
  function belgianHour(){const [h,m]=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Brussels',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).split(':').map(Number);return h+m/60;}
  function apply(){
    const r=renderer();if(!r)return;
    if(state.hour===null)delete r.previewHour;else r.previewHour=state.hour;
    if(state.mode==='auto')delete r.creatorWeather;
    else r.creatorWeather={mode:state.mode,intensity:state.intensity,storms:true};
    // Preview only: neither the exported map nor the game's clock is changed.
    r.updateWeather(r.getScene(),100);
  }
  function open(){
    if(panel){panel.hidden=false;return;}
    const style=document.createElement('style');style.textContent=`
      #map-creator{position:fixed;left:16px;bottom:20px;z-index:1200;width:min(310px,calc(100vw - 32px));max-height:70dvh;overflow:auto;box-sizing:border-box;padding:18px;background:#1d2429f5;color:#f7f0e4;border:1px solid #ffffff24;border-radius:18px;box-shadow:0 12px 40px #0006;font:14px Nunito,sans-serif}
      #map-creator[hidden]{display:none}#map-creator header{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}#map-creator button,#map-creator select,#map-creator input[type=time]{background:#343c42;color:#fff;border:1px solid #ffffff30;border-radius:8px;padding:8px;font:inherit}#map-creator label{display:block;margin:12px 0 5px}#map-creator select,#map-creator input[type=range]{width:100%}#map-creator .mc-presets{display:flex;gap:5px;margin-top:8px;flex-wrap:wrap}#map-creator small{display:block;color:#c4c8cb;line-height:1.45;margin-top:12px}#map-creator button{cursor:pointer}#map-creator :focus-visible{outline:2px solid #edc77b;outline-offset:2px}`;document.head.append(style);
    panel=document.createElement('section');panel.id='map-creator';panel.setAttribute('aria-label','Mode créateur de la carte');
    panel.innerHTML=`<header><strong>Météo et heure</strong><button type="button" data-close aria-label="Fermer">×</button></header>
      <label for="mc-weather">Météo</label><select id="mc-weather"><option value="auto">Automatique · Bruxelles (Open-Meteo)</option><option value="clear">Soleil</option><option value="cloudy">Nuageux</option><option value="rain">Pluie</option><option value="storm">Orage</option><option value="fog">Brouillard</option><option value="snow">Neige</option></select>
      <label for="mc-intensity">Intensité <output id="mc-value">85 %</output></label><input id="mc-intensity" type="range" min="10" max="100" value="85">
      <label for="mc-hour">Heure du décor</label><input id="mc-hour" type="time" value="12:00"><div class="mc-presets"><button data-hour="8">Matin</button><button data-hour="12">Midi</button><button data-hour="18">Coucher</button><button data-hour="0">Nuit</button></div>
      <p><button data-reset>Rétablir le mode automatique</button></p><small role="status">Réglages temporaires pour cette visite. Fermer le panneau conserve l’aperçu ; recharger rétablit la carte. L’horloge du jeu reste inchangée.</small>`;
    document.body.append(panel);
    const hour=panel.querySelector('#mc-hour'),intensity=panel.querySelector('#mc-intensity'),weather=panel.querySelector('#mc-weather');
    const showHour=h=>{const m=Math.round(h*60)%1440;hour.value=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};showHour(state.hour??belgianHour());
    weather.onchange=()=>{state.mode=weather.value;apply();};
    intensity.oninput=()=>{state.intensity=Number(intensity.value)/100;panel.querySelector('#mc-value').textContent=intensity.value+' %';apply();};
    hour.oninput=()=>{if(!hour.value)return;const [h,m]=hour.value.split(':').map(Number);state.hour=h+m/60;apply();};
    panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-close'))panel.hidden=true;if(b.hasAttribute('data-hour')){state.hour=Number(b.dataset.hour);showHour(state.hour);apply();}if(b.hasAttribute('data-reset')){state.hour=null;state.mode='auto';weather.value='auto';apply();showHour(belgianHour());}});
    panel.addEventListener('keydown',e=>{if(e.key==='Escape'){panel.hidden=true;document.getElementById('cr-fab')?.focus();}});
  }
  window.CannelleMapCreator={open};
})();
