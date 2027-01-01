/* DreamTouch reference listening. Uses the stored score's original onset clock;
   touch performance, effects, notes and existing playback engine are unchanged. */
(()=>{
'use strict';
const intro=document.getElementById('intro');
if(intro){
 const fullscreenStyles=document.createElement('style');fullscreenStyles.textContent="#dt-fullscreen{box-sizing:border-box;display:grid;place-items:center;flex:none;width:44px;height:44px;padding:0;border:1px solid #e4a3b780;border-radius:12px;background:#301725;color:#fff0f5;cursor:pointer}#dt-fullscreen:hover{border-color:#ffcadb;background:#482338}#dt-fullscreen:focus-visible{outline:2px solid #ffcadb;outline-offset:3px}#intro #dt-fullscreen{position:absolute;z-index:3;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right))}";document.head.append(fullscreenStyles);
 (()=>{
 const host=intro, root=document.documentElement;
 const enter=root.requestFullscreen||root.webkitRequestFullscreen;
 const exit=document.exitFullscreen||document.webkitExitFullscreen;
 if(!host||window.self!==window.top||!enter||!exit||!(document.fullscreenEnabled??document.webkitFullscreenEnabled??true))return;
 const control=document.createElement('button');
 control.type='button';control.id='dt-fullscreen';
 control.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg>';
 const glyph=control.querySelector('path');
 const active=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
 const labels={es:['Pantalla completa','Salir de pantalla completa'],en:['Fullscreen','Exit fullscreen'],zh:['全螢幕','離開全螢幕']};
 const update=()=>{
  const full=active(),label=(labels[root.lang.split('-')[0]]||labels.es)[Number(full)];
  control.title=label;control.setAttribute('aria-label',label);
  glyph.setAttribute('d',full?'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4':'M9 4H4v5m11-5h5v5m0 6v5h-5M4 15v5h5');
 };
 control.addEventListener('click',async()=>{
  try{if(active())await exit.call(document);else await enter.call(root);}catch{}
  update();
 });
 document.addEventListener('fullscreenchange',update);
 document.addEventListener('webkitfullscreenchange',update);
 new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['lang']});
 update();host.append(control);
})();

 const css=document.createElement('style');css.textContent='#intro .dt-catalog-back{display:inline-flex;flex:none;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:4px 12px;margin:6px auto 0;color:var(--dt-ink,inherit);font:500 14px/1.2 system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}#intro .dt-catalog-back:hover{opacity:.82}#intro .dt-catalog-back:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:5px}@media(max-height:500px){#intro .dt-catalog-back{margin-top:3px;min-height:36px}}';
 document.head.appendChild(css);
 if(!intro.querySelector('.dt-catalog-back'))intro.insertAdjacentHTML('beforeend',"<a class=\"dt-catalog-back\" href=\"../dreamtouch/\"><svg viewBox=\"0 0 24 24\" width=\"17\" height=\"17\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M19 12H5m7-7-7 7 7 7\"/></svg><span>Volver al catálogo</span></a>");
 const label=intro.querySelector('.dt-catalog-back span');
 const translateBack=()=>{label.textContent=({es:'Volver al catálogo',en:'Back to catalogue','zh-Hant':'返回樂曲目錄'})[document.documentElement.lang]||'Volver al catálogo';};
 translateBack();
 new MutationObserver(translateBack).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
if(typeof score==='undefined'||typeof scoreTimes==='undefined'||!score.length||scoreTimes.length!==score.length)return;
// Refresh cached touch bounds after score/HUD/layout changes, before a touch is processed.
if(typeof padRect!=='undefined'&&typeof pad!=='undefined'&&typeof perf!=='undefined'){
 const refreshPadRect=()=>{if(!perf.hidden)padRect=pad.getBoundingClientRect();};
 if(typeof ResizeObserver==='function')new ResizeObserver(refreshPadRect).observe(pad);
 for(const type of ['pointerdown','touchstart','mousedown','keydown'])perf.addEventListener(type,refreshPadRect,{capture:true,passive:true});
 window.addEventListener('resize',refreshPadRect);
 new MutationObserver(refreshPadRect).observe(perf,{attributes:true,attributeFilter:['hidden']});
}
// DreamTouch piano-only make-up gain, with a transparent section and a peak
// ceiling for dense chords. The metronome and result effects stay on master.
const pianoRoutes=new WeakMap();
let pianoCurve;
window.dtPianoMix={
 level(v){return .11+.69*Math.pow(Math.max(0,Math.min(1,v)),1.35);},
 output(ctx,master){
  const route=pianoRoutes.get(ctx);
  if(route?.master===master)return route.input;
  try{
   if(!pianoCurve){
    pianoCurve=new Float32Array(4097);
    for(let i=0;i<pianoCurve.length;i++){
     const x=2*i/(pianoCurve.length-1)-1;
     const a=Math.abs(x)*4*1.7;
     const y=a<=.97?a:.97+.36*(1-Math.exp(-(a-.97)/.36));
     pianoCurve[i]=Math.sign(x)*y;
    }
   }
   const input=ctx.createGain(), guard=ctx.createWaveShaper();
   input.gain.value=.25;
   guard.curve=pianoCurve;
   // No look-ahead: keep the original touch-to-audio timing.
   input.connect(guard);guard.connect(master);
   pianoRoutes.set(ctx,{input,master});
   return input;
  }catch(e){return master;} // Keep normal audio if the gain graph is unavailable.
 }
};

// Safari on iOS can route Web Audio through the silent-mode-sensitive ambient
// session. An explicit playback gesture can select the music playback category.
if(typeof appleTouch!=='undefined'&&appleTouch&&!/CriOS|FxiOS|EdgiOS|OPiOS/i.test(navigator.userAgent)&&typeof ensureAudio==='function'){
 const session=navigator.audioSession;
 if(session){
  let previous=null;
  function playback(){
   try{
    if(session.type!=='playback'){
     previous=session.type||'auto';
     session.type='playback';
    }
   }catch(e){previous=null;} // Keep the normal Web Audio path on older WebKit.
  }
  function releasePlayback(){
   if(previous===null)return;
   try{if(session.type==='playback')session.type=previous;}catch(e){}
   previous=null;
  }
  const openAudio=ensureAudio;
  ensureAudio=function(){
   playback();
   return openAudio.apply(this,arguments);
  };
  const performancePanel=document.getElementById('performance');
  if(performancePanel){
   new MutationObserver(()=>{if(performancePanel.hidden)releasePlayback();}).observe(performancePanel,{attributes:true,attributeFilter:['hidden']});
   // After using another app, the context may still report "running" while
   // Safari has dropped the media session. Re-select it at the next gesture.
   performancePanel.addEventListener('pointerdown',()=>{if(!document.hidden)playback();},{capture:true,passive:true});
   performancePanel.addEventListener('keydown',e=>{if(!e.repeat&&!document.hidden)playback();},true);
   for(const id of ['again'])document.getElementById(id)?.addEventListener('click',playback,true);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)releasePlayback();});
  window.addEventListener('pagehide',releasePlayback);
 }
}

// For unshaped MIDI, use gentle musical accents rather than a volume sweep.
const scoreNode=document.getElementById('score');
if(scoreNode&&!scoreNode.dataset.dynamics&&new Set(score.flat().map(n=>n[1])).size===1){
 const explicitBeat=Number(scoreNode.dataset.beatSeconds), beats=Number(scoreNode.dataset.beatsPerBar)||4;
 const origin=Number(scoreNode.dataset.downbeatSeconds??scoreTimes[0]);
 const intervals=scoreTimes.slice(1).map((t,i)=>t-scoreTimes[i]).filter(t=>t>.08&&t<1.6).sort((a,b)=>a-b);
 const median=intervals[Math.floor(intervals.length/2)]||.5;
 const beat=explicitBeat>0?explicitBeat:median<.36?2*median:median;
 const phase=t=>(t-origin)/beat, near=q=>Math.abs(q-Math.round(q))<=.16;
 const grid=explicitBeat>0||scoreTimes.filter(t=>near(phase(t))||near(phase(t)*2)).length>=.86*scoreTimes.length;
 score.forEach((g,i)=>{
  const q=phase(scoreTimes[i]), bar=((Math.round(q)%beats)+beats)%beats;
  const v=grid&&near(q)?bar===0?96:beats===4&&bar===2?85:77:grid?70:78;
  g.forEach(n=>{n[1]=v-(n[2]===1?4:0);});
 });
 scoreNode.dataset.dynamics='pulse';
 scoreNode.textContent=JSON.stringify(score);
}
const langs={es:{listen:'Escuchar',stop:'Detener',loading:'Preparando audio…',playing:'Escuchando',hint:'Escucha el ritmo de la obra',touch:'Tocar',again:'Volver a escuchar'},en:{listen:'Listen',stop:'Stop',loading:'Preparing audio…',playing:'Listening',hint:'Listen to the rhythm of the piece',touch:'Play',again:'Listen again'},'zh-Hant':{listen:'聆聽',stop:'停止',loading:'正在準備音訊…',playing:'聆聽中',hint:'聆聽樂曲的節奏',touch:'演奏',again:'再次聆聽'}};
const words=()=>langs[document.documentElement.lang]||langs.es;
const css=document.createElement('style');css.textContent='.dt-listen-choices{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;max-width:100%}.dt-listen-choices .primary{min-width:0;margin:0;padding:13px 22px}.dt-listen-button{font:600 14px system-ui,sans-serif;padding:12px 19px;border-radius:22px;border:1px solid currentColor;background:transparent;color:inherit;min-height:44px}.dt-listen-button:disabled{opacity:.55}.dt-listening #pad{cursor:default}.dt-listening #pedal{display:none}.dt-listen-stop{min-height:38px}.dt-listen-stop[hidden]{display:none!important}@media(max-height:500px){.dt-listen-choices .primary,.dt-listen-button{padding:9px 16px;min-height:36px}}';document.head.appendChild(css);
const startEl=document.getElementById('start'),choices=document.createElement('div');choices.className='dt-listen-choices';startEl.parentNode.insertBefore(choices,startEl);const listen=document.createElement('button');listen.type='button';listen.className='dt-listen-button';listen.id='dt-listen';choices.append(listen,startEl);
const stop=document.createElement('button');stop.type='button';stop.className='chip dt-listen-stop';stop.hidden=true;stop.id='dt-listen-stop';const controls=document.querySelector('#performance .controls');controls.insertBefore(stop,controls.firstChild);
let running=false,preparing=false,clock=0,next=0,visual=0,timer=0,frame=0,token=0;const scheduled=new Set();
const times=scoreTimes.map(t=>t-scoreTimes[0]);if(times.some((t,i)=>!Number.isFinite(t)||(i&&t<times[i-1])))return;
// Note lengths are reconstructed from the next onset in the same hand, as
// DreamTouch attack groups contain no MIDI note-off data.
const nextHand=[Infinity,Infinity],durations=Array(score.length);
for(let i=score.length-1;i>=0;i--){durations[i]=score[i].map(n=>Math.max(.09,Math.min(4.5,Number.isFinite(nextHand[n[2]])?nextHand[n[2]]-times[i]:1.4)));for(const n of score[i])nextHand[n[2]]=times[i];}
function translate(){listen.textContent='♪ '+words().listen;stop.textContent=words().stop;startEl.textContent=words().touch;
 const describedCompetition={es:'Escucha primero. Toca a tu ritmo para ver tu valoración al final, o compite en la clasificación online.',en:'Listen first. Play at your own pace for a personal rating, or compete on the online leaderboard.','zh-Hant':'先聽，再自由演奏並在結束後查看評分，或參加線上競賽。'};
 const describedGuide={es:'Escucha primero. Toca a tu ritmo para ver tu valoración al final, o sigue la guía sin competir.',en:'Listen first. Play at your own pace for a personal rating, or follow the guide without competing.','zh-Hant':'先聽，再自由演奏並在結束後查看個人評分，也可以跟著引導演奏，不參加競賽。'};
 const descriptions=document.documentElement.dataset.dtMode==='competition'?describedCompetition:describedGuide;
 const hint=document.getElementById('dt-mode-summary');if(hint)hint.textContent=descriptions[document.documentElement.lang]||descriptions.es;}
translate();new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
let reopenAfterCancel=false;
function cancel(){token++;running=false;preparing=false;clearInterval(timer);cancelAnimationFrame(frame);timer=frame=0;for(const src of scheduled){try{src.stop();}catch(e){}}scheduled.clear();stop.hidden=true;listen.disabled=false;document.getElementById('app').classList.remove('dt-listening');translate();}
const durationData=document.getElementById('score-durations');
let explicitDurations=null;
if(durationData){try{const d=JSON.parse(durationData.textContent);
 if(Array.isArray(d)&&d.length===score.length&&d.every((g,i)=>Array.isArray(g)&&g.length===score[i].length&&g.every(v=>Number.isFinite(v)&&v>0&&v<=12)))explicitDurations=d;
}catch(e){}}
const heardDurations=explicitDurations||durations;
const listenEnd=explicitDurations?heardDurations.reduce((max,group,i)=>Math.max(max,times[i]+Math.max(...group)),0)+.2:times.at(-1)+1.8;
function note(n,v,hand,at,len){const sample=samples.get(n);if(!sample||!ac||!master)return;const src=ac.createBufferSource(),gain=ac.createGain();src.buffer=sample.buffer;src.connect(gain);gain.connect(window.dtPianoMix?.output(ac,master)??master);const soft=(.08+.72*Math.pow(Math.max(.12,v/127),1.25))*(hand===1?.55:1),end=at+Math.min(len,Math.max(.02,sample.buffer.duration-sample.offset));gain.gain.setValueAtTime(soft,at);gain.gain.setValueAtTime(soft,Math.max(at,end-.045));gain.gain.linearRampToValueAtTime(0,end+.16);scheduled.add(src);src.onended=()=>{scheduled.delete(src);try{src.disconnect();gain.disconnect();}catch(e){}};src.start(at,sample.offset);src.stop(end+.18);}
function schedule(){if(!running||!ac||ac.state!=='running')return;const horizon=ac.currentTime+.12;while(next<score.length&&clock+times[next]<=horizon){const i=next++,at=Math.max(ac.currentTime,clock+times[i]);score[i].forEach((n,j)=>note(n[0],n[1],n[2],at,heardDurations[i][j]));}}
function draw(){if(!running)return;const now=ac.currentTime-clock;let latest=-1;while(visual<score.length&&times[visual]<=now)latest=visual++;if(latest>=0){idx=latest+1;update();const r=padRect||pad.getBoundingClientRect(),chord=score[latest],v=Math.max(.15,chord[0][1]/127);try{burst(r.left+r.width*(.25+.5*((latest%7)/6)),r.top+r.height*(1-v),v,chord[0][0]);}catch(e){}}
if(visual===score.length&&now>=listenEnd){cancel();playing=false;perf.hidden=true;finish.hidden=false;return;}frame=requestAnimationFrame(draw);}
async function begin(){if(preparing||running||starting)return;reopenAfterCancel=false;preparing=true;const mine=++token;listen.disabled=true;listen.textContent=words().loading;try{await beginPerformance();if(mine!==token){if(reopenAfterCancel){reopenAfterCancel=false;goHome();}return;}if(!ac||ac.state!=='running'||!ready||perf.hidden){return;}playing=false;stopAll();idx=0;update();document.getElementById('app').classList.add('dt-listening');stop.hidden=false;document.getElementById('hint').classList.add('gone');document.getElementById('dynamic').textContent=words().playing;clock=ac.currentTime+.09;next=0;visual=0;running=true;schedule();timer=setInterval(schedule,25);frame=requestAnimationFrame(draw);}catch(e){console.error('DreamTouch listening:',e);cancel();}finally{if(mine===token){preparing=false;listen.disabled=false;translate();}}}
// Read-only audio clock for tracks that opt into a score display.
if(document.documentElement.hasAttribute('data-dt-notation'))window.dtNotationListenClock=()=>running&&ac?ac.currentTime-clock:null;
listen.addEventListener('click',begin);stop.addEventListener('click',()=>{cancel();goHome();});for(const id of ['reset','exit','home','again','start'])document.getElementById(id)?.addEventListener('click',()=>{if(running||preparing)cancel();},true);document.addEventListener('visibilitychange',()=>{if(document.hidden&&(running||preparing)){reopenAfterCancel=preparing;cancel();goHome();}});
window.addEventListener('pagehide',()=>{if(running||preparing){reopenAfterCancel=preparing;cancel();goHome();}});
/* A tab-local shuffle across the live catalogue. No personal data is stored here. */
const shuffleKey='dt-shuffle-played-v1', nextKey='dt-shuffle-next-v1';
const shuffleLabels={
 es:['Otra canción al azar','Buscando otra canción…','Ya has pasado por todas las canciones sencillas de esta sesión.','No se ha podido cargar el catálogo. Vuelve a intentarlo.','Empezar esta canción'],
 en:['Another random song','Finding another song…','You’ve gone through every easy song in this session.','Couldn’t load the catalogue. Please try again.','Start this song'],
 'zh-Hant':['隨機換一首','正在挑選下一首…','這次已經輪過所有簡單曲目。','無法載入曲目，請再試一次。','開始這首曲子']
};
const shuffleText=()=>shuffleLabels[document.documentElement.lang]||shuffleLabels.es;
const songPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const thisSong=location.pathname.replace(/\/index\.html$|\/$/,'').split('/').pop();
const catalogueURL=new URL('catalog.json',document.currentScript.src);
function shuffleImage(value){
 if(typeof value!=='string'||!value)return '';
 try{const u=new URL(value,catalogueURL);return u.origin===location.origin?u.href:'';}catch(e){return '';}
}
const visited=readVisited();
function readVisited(){
 try{const a=JSON.parse(sessionStorage.getItem(shuffleKey)||'[]');
 return new Set(Array.isArray(a)?a.filter(s=>typeof s==='string'&&songPattern.test(s)):[]);}
 catch(e){return new Set();}
}
function markVisited(song){
 visited.add(song);
 try{sessionStorage.setItem(shuffleKey,JSON.stringify([...visited]));}catch(e){}
}
function existingShuffleHost(){
 if(window===window.top)return null;
 try{return window.top.location.origin===location.origin?window.top.dtShuffleHost:null;}
 catch(e){return null;}
}
const shuffleParent=existingShuffleHost();
// Keep the already-running piano in this tab while replacing only the song view.
function openShuffledSong(url){
 const host=shuffleParent||createShuffleHost();
 if(!host?.open(url))location.assign(url);
}
function createShuffleHost(){
 if(window!==window.top||ac?.state!=='running')return null;
 if(window.dtShuffleHost)return window.dtShuffleHost;
 const context=ac, app=document.getElementById('app');
 let frame=null;
 return window.dtShuffleHost={
  audio(){return context.state==='running'?context:null;},
  open(url){
   const next=new URL(url,location.href);
   if(next.origin!==location.origin||!/^\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(next.pathname)||
     next.searchParams.get('from')!=='shuffle')return false;
   if(frame){frame.contentWindow.location.replace(next.href);return true;}
   frame=document.createElement('iframe');frame.id='dt-shuffle-frame';frame.title='DreamTouch';
   frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:#090e1b';
   frame.src=next.href;document.body.append(frame);
   if(app){app.inert=true;app.setAttribute('aria-hidden','true');}
   return true;
  },
  ready(view,title){
   if(view!==frame?.contentWindow)return;
   try{history.replaceState(history.state,'',view.location.pathname);document.title=title;}catch(e){}
  }
 };
}
if(shuffleParent){
 const oldAudio=shuffleParent.audio();
 if(oldAudio){
  ac=oldAudio;master=ac.createGain();master.gain.value=.65;master.connect(ac.destination);
  window.addEventListener('pagehide',()=>{try{master.disconnect();}catch(e){}},{once:true});
 }
 intro.querySelector('.dt-catalog-back')?.setAttribute('target','_top');
}
function shuffleToggle(id){
 const value=document.getElementById(id)?.getAttribute('aria-pressed');
 return value==='true'?true:value==='false'?false:null;
}
function shufflePreferences(){
 return {
  metronome:shuffleToggle('dt-intro-metronome'),
  score:shuffleToggle('dt-intro-score'),
  pedal:shuffleToggle('pedal'),
  target:intro.querySelector('.dt-target-pick [aria-pressed="true"]')?.dataset.targetMode
 };
}
function applyShufflePreferences(prefs){
 if(!prefs)return;
 for(const [key,id] of [['metronome','dt-intro-metronome'],['score','dt-intro-score'],['pedal','pedal']]){
  const wanted=prefs[key],current=shuffleToggle(id);
  if(typeof wanted==='boolean'&&current!==null&&current!==wanted)document.getElementById(id).click();
 }
 if(prefs.target==='fixed'||prefs.target==='mobile')
  intro.querySelector('.dt-target-pick [data-target-mode="'+prefs.target+'"]')?.click();
}
let queued=null;
try{
 const q=JSON.parse(sessionStorage.getItem(nextKey)||'null');
 if(q?.song===thisSong&&['play','listen','fixed','mobile','duration'].includes(q.mode)&&
    new URLSearchParams(location.search).get('from')==='shuffle'){
  queued={mode:q.mode,image:shuffleImage(q.image),prefs:q.prefs};sessionStorage.removeItem(nextKey);
 }
}catch(e){}
let completedMode='play';
listen.addEventListener('click',()=>{completedMode='listen';},true);
startEl.addEventListener('click',()=>{completedMode='play';},true);
const more=document.createElement('button'),moreStatus=document.createElement('p');
more.id='dt-shuffle-next';more.type='button';more.className='dt-listen-button';
moreStatus.id='dt-shuffle-status';moreStatus.hidden=true;moreStatus.setAttribute('role','status');
const after=document.getElementById('again');
after.after(more,moreStatus);
const catalogueBack=document.createElement('a');
catalogueBack.id='dt-finish-catalog';catalogueBack.href=new URL('./',catalogueURL).href;
if(shuffleParent)catalogueBack.target='_top';
(document.getElementById('home')||moreStatus).after(catalogueBack);
catalogueBack.addEventListener('click',async event=>{
 if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 const saving=window.dtShuffleGame?.waitForScore();
 if(!saving)return;
 event.preventDefault();
 try{await saving;}catch(e){}
 const destination=shuffleParent?window.top:window;
 destination.location.assign(catalogueBack.href);
});

const shuffleCSS=document.createElement('style');shuffleCSS.textContent=
 '#finish{justify-content:safe center}#finish>*{flex-shrink:0}#dt-shuffle-next,#dt-shuffle-status{color:var(--dt-shuffle-ink,inherit)}#dt-shuffle-next{margin:8px 0 2px}#dt-shuffle-status{font:500 13px/1.35 system-ui,sans-serif;max-width:32ch;margin:6px 0}#dt-shuffle-start{font-weight:750;margin:4px 0}#dt-finish-catalog{display:inline-flex;align-items:center;min-height:44px;padding:0 12px;color:var(--dt-shuffle-ink,inherit);font:600 14px/1.2 system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px}#dt-finish-catalog:focus-visible{outline:2px solid currentColor;outline-offset:3px}#finish #dt-shuffle-next{background:#166a40;color:#fff;border:1px solid #6bdd99;font-weight:750}#finish #dt-shuffle-next:not(:disabled):hover{background:#1b784b}#finish #dt-shuffle-next:focus-visible,#dt-shuffle-start:focus-visible{outline:2px solid #8ce9b2;outline-offset:3px}.dt-shuffle-waiting{margin:0;color:#e3c88a}.dt-shuffle-waiting:empty{display:none}.dt-shuffle-open{color:#e4e9f4;font-size:13px;text-decoration:underline}#dt-shuffle-intro [hidden]{display:none!important}'+
 "#dt-shuffle-intro{box-sizing:border-box;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:0;overflow:auto;background:radial-gradient(ellipse at 50% 24%,#233857,#090e1b 72%);color:#f5f7fd;text-align:center;font-family:system-ui,sans-serif}\n#dt-shuffle-intro::backdrop{background:#090e1b}\n.dt-shuffle-card{box-sizing:border-box;min-height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:clamp(7px,2.4dvh,22px);padding:max(12px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}\n.dt-shuffle-kicker{margin:0;color:#e3c88a;text-transform:uppercase;letter-spacing:.18em;font-size:clamp(10px,2.6dvh,13px);font-weight:650}\n#dt-shuffle-title{margin:0;outline:none;color:inherit;line-height:1.13;font-size:clamp(21px,min(7.5vw,7.6dvh),48px);font-weight:750;max-width:min(100%,25ch);text-wrap:balance;overflow-wrap:anywhere}\n.dt-shuffle-art{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;width:min(72vw,48dvh,330px);aspect-ratio:1;border-radius:20px;overflow:hidden;background:#16253c;box-shadow:0 12px 40px #0008,0 0 0 1px #ffffff38}\n.dt-shuffle-art>img,.dt-shuffle-art>svg{display:block;width:100%;height:100%;object-fit:contain}\n.dt-shuffle-line{width:min(42vw,150px);height:3px;border-radius:4px;background:#c9d4e54a;overflow:hidden}\n.dt-shuffle-line::before{content:\"\";display:block;width:100%;height:100%;background:#e3c88a;transform:scaleX(var(--dt-shuffle-progress,0));transform-origin:left center}\n";
document.head.append(shuffleCSS);
const finishCopy=finish.querySelector('.copy');
if(finishCopy)finish.style.setProperty('--dt-shuffle-ink',getComputedStyle(finishCopy).color);
let shuffleStatus=0,shuffleBusy=false,shuffleEnded=false;
function translateShuffle(){
 const t=shuffleText();more.textContent='⤨ '+t[0];
 catalogueBack.textContent=({es:'Volver al catálogo',en:'Back to catalogue','zh-Hant':'返回樂曲目錄'})[document.documentElement.lang]||'Volver al catálogo';

 moreStatus.hidden=!shuffleStatus;if(shuffleStatus)moreStatus.textContent=t[shuffleStatus];
}
translateShuffle();
new MutationObserver(translateShuffle).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
new MutationObserver(()=>{if(!perf.hidden&&idx===0&&songPattern.test(thisSong))markVisited(thisSong);})
 .observe(perf,{attributes:true,attributeFilter:['hidden']});
more.addEventListener('click',async()=>{
 if(shuffleBusy||shuffleEnded||finish.hidden)return;
 shuffleBusy=true;more.disabled=true;shuffleStatus=1;translateShuffle();
 if(songPattern.test(thisSong))markVisited(thisSong);
 const game=window.dtShuffleGame;
 const mode=(window.dtDuration?.finished()?'duration':null)||game?.finishedMode()||completedMode,prefs=shufflePreferences();
 try{
  const result=await fetch(catalogueURL,{cache:'no-cache'});
  if(!result.ok)throw Error('catalogue');
  const catalogue=await result.json();
  const available=[...new Map(catalogue.filter(x=>x.category==='simple'&&
    typeof x.id==='string'&&songPattern.test(x.id)&&!visited.has(x.id)).map(x=>[x.id,x])).values()];
  if(!available.length){shuffleEnded=true;shuffleStatus=2;return;}
  const selected=available[Math.floor(Math.random()*available.length)],song=selected.id;
  // Keep the existing competition save alive until it settles.
  await game?.waitForScore();
  if(finish.hidden){shuffleStatus=0;return;}
  markVisited(song);
  try{sessionStorage.setItem(nextKey,JSON.stringify({song,mode,image:shuffleImage(selected.image),prefs}));}catch(e){}
  stopAll();
  openShuffledSong(new URL('../'+song+'/?from=shuffle',catalogueURL).href);
 }catch(e){shuffleStatus=3;}
 finally{shuffleBusy=false;more.disabled=shuffleEnded||(shuffleStatus===1);translateShuffle();}
});
function createShuffleIntro(){
 const modal=document.createElement('dialog');modal.id='dt-shuffle-intro';
 modal.setAttribute('aria-labelledby','dt-shuffle-title');
 modal.addEventListener('cancel',e=>e.preventDefault());
 const layout=document.createElement('div');layout.className='dt-shuffle-card';
 const eyebrow=document.createElement('p');eyebrow.className='dt-shuffle-kicker';
 const title=document.createElement('h2');title.id='dt-shuffle-title';title.tabIndex=-1;
 const art=document.createElement('div');art.className='dt-shuffle-art';art.setAttribute('aria-hidden','true');
 const line=document.createElement('div');line.className='dt-shuffle-line';line.setAttribute('aria-hidden','true');
 const srcArt=intro.querySelector('.emblem svg, .emblem img');
 const fallback=srcArt?.cloneNode(true);
 if(fallback){fallback.removeAttribute('id');art.append(fallback);}
 const lang=document.documentElement.lang;
 eyebrow.textContent=({es:'A continuación',en:'Up next','zh-Hant':'下一首'})[lang]||'A continuación';
 title.textContent=intro.querySelector('h1')?.textContent?.trim()||'DreamTouch';
 layout.append(eyebrow,art,title,line);modal.append(layout);document.body.append(modal);
 intro.style.visibility='hidden';
 modal.showModal();title.focus({preventScroll:true});
 return {modal,layout,line};
}
async function holdShuffleIntro(image,art,line){
 const duration=2000;
 if(image){
  const pic=new Image();pic.alt='';pic.src=image;
  pic.decode().then(()=>{if(art.isConnected)art.replaceChildren(pic);}).catch(()=>{});
 }
 // Count only frames the player can actually see, even after switching apps.
 await new Promise(resolve=>{
  let last=null,total=0;
  const visibility=()=>{last=null;};
  document.addEventListener('visibilitychange',visibility);
  function frame(now){
   if(!document.hidden){if(last!==null)total+=now-last;last=now;}
   if(total>=duration){document.removeEventListener('visibilitychange',visibility);resolve();return;}
   line.style.setProperty('--dt-shuffle-progress',String(total/duration));
   requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
 });
}

async function launchShuffle(){
 if(!queued)return;
 const {mode:requested,image,prefs}=queued;queued=null;
 let busy=false;
 const {modal,layout,line}=createShuffleIntro();
 shuffleParent?.ready(window,document.title);
 const closeCover=()=>{observer.disconnect();modal.close();modal.remove();intro.style.removeProperty('visibility');};
 const observer=new MutationObserver(()=>{if(!perf.hidden&&intro.hidden)closeCover();});
 observer.observe(perf,{attributes:true,attributeFilter:['hidden']});
 const waiting=document.createElement('p');waiting.className='dt-shuffle-waiting';waiting.setAttribute('role','status');
 const button=document.createElement('button');button.id='dt-shuffle-start';button.type='button';
 button.className='dt-listen-button';button.hidden=true;
 const lang=document.documentElement.lang;
 const labels=({
  es:['Preparando la canción…','Toca para activar el sonido','Abrir la canción'],
  en:['Getting the song ready…','Tap to enable sound','Open the song'],
  'zh-Hant':['正在準備樂曲…','輕觸以啟用聲音','開啟樂曲']
 })[lang]||['Preparando la canción…','Toca para activar el sonido','Abrir la canción'];
 button.textContent=labels[1];
 const openSong=document.createElement('a');openSong.href=location.pathname;openSong.target='_top';openSong.textContent=labels[2];openSong.className='dt-shuffle-open';openSong.hidden=true;
 layout.append(waiting,button,openSong);
 function warmAudio(){try{ensureAudio().catch(()=>{});}catch(e){}}
 // A tap on the preview can enable sound without shortening the preview.
 modal.addEventListener('pointerdown',e=>{if(e.isTrusted&&!e.target.closest('button,a'))warmAudio();});
 warmAudio();
 const pianoReady=shuffleParent&&ac?.state==='running'?Promise.resolve().then(()=>prepareSamples()).catch(()=>{}):null;
 const runNext=async(event)=>{
  if(busy||intro.hidden)return;
  busy=true;button.hidden=true;openSong.hidden=true;waiting.textContent=labels[0];
  try{
   if(requested==='listen'){completedMode='listen';await begin();}
   else if(requested==='play'){completedMode='play';await beginPerformance();}
   else if(requested==='duration'&&window.dtDuration)await window.dtDuration.open();
   else if(window.dtShuffleGame)await window.dtShuffleGame.start(requested,Boolean(event?.isTrusted));
  }catch(e){console.warn('DreamTouch shuffle start:',e);}
  finally{
   busy=false;
   // If iOS needs a gesture, keep it on this cover, never send the player through the menu.
   if(perf.hidden){
    waiting.textContent='';button.hidden=false;openSong.hidden=false;
   }
  }
 };
 button.addEventListener('click',runNext);
 try{await holdShuffleIntro(image,layout.querySelector('.dt-shuffle-art'),line);}catch(e){}
 line.hidden=true;
 if(pianoReady){waiting.textContent=labels[0];await pianoReady;}
 if(document.readyState==='loading')
  await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
 applyShufflePreferences(prefs);
 if(ac?.state==='running')await runNext();
 else button.hidden=false;
}

const durationUrl=new URL('duration.js?v=6',document.currentScript.src).href;
function loadDuration(){return new Promise(resolve=>{const script=document.createElement('script');script.src=durationUrl;script.addEventListener('load',resolve,{once:true});script.addEventListener('error',resolve,{once:true});document.head.append(script);});}

if(!document.getElementById('dtGame')){
 const extension=document.createElement('script');
 const mode=document.documentElement.dataset.dtMode;
 extension.src=new URL(mode==='competition'?'game.js?v=41':'guided.js?v=3',document.currentScript.src).href;
 extension.addEventListener('load',()=>{loadDuration().then(launchShuffle);},{once:true});
 extension.addEventListener('error',()=>{loadDuration().then(launchShuffle);},{once:true});
 document.head.append(extension);
}else{loadDuration().then(launchShuffle);}
})();
