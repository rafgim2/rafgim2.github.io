/* DreamTouch: optional Web Audio beat reference for the Música sencilla arrangements. */
(function(){
'use strict';
const doc=document, scoreNode=doc.getElementById('score'), panel=doc.getElementById('performance'), pedalBtn=doc.getElementById('pedal');
if(doc.documentElement.dataset.dtMode!=='competition'||!scoreNode||!panel||!pedalBtn||typeof scoreTimes==='undefined')return;
const baseBeat=Number(scoreNode.dataset.metBeat), beats=Number(scoreNode.dataset.metBar), baseOffset=Number(scoreNode.dataset.metOffset||0);
let anchorScale=1;
if(!(baseBeat>=.2&&baseBeat<=3&&Number.isInteger(beats)&&beats>=2&&beats<=8&&Number.isFinite(baseOffset)))return;
const bolero=scoreNode.dataset.metSound==='bolero-snare'&&beats===3;
const snareCopy={es:['Caja','Apagada','Encendida'],en:['Snare drum','Off','On'],'zh-Hant':['小鼓','關閉','開啟']};
const copy={es:['Metrónomo','Apagado','Encendido'],en:['Metronome','Off','On'],'zh-Hant':['節拍器','關閉','開啟']};
const button=doc.createElement('button'),introButton=doc.createElement('button'),app=doc.getElementById('app');
button.type='button';button.id='dt-metronome';button.className='chip';button.setAttribute('aria-pressed','false');
const icon=bolero?'<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="8" cy="6.4" rx="6" ry="2.5"/><path d="M2 6.4v4.7c0 3.3 12 3.3 12 0V6.4M6 9v3.2m4-3.2v3.2M3 2l4 2m6-2-4 2"/></svg>':'<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.4 2h3.2l2.8 11H3.6L6.4 2Zm1.7 8.3 4.7-6.1M7.2 10.3h1.3"/></svg>';
button.innerHTML=icon+'<span></span>';pedalBtn.after(button);
introButton.type='button';introButton.id='dt-intro-metronome';introButton.innerHTML=icon+'<span></span>';
(doc.getElementById('dt-mode-summary')||doc.getElementById('start')).after(introButton);
const css=doc.createElement('style');css.textContent=`
#performance .controls{flex:none}
#dt-intro-metronome{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:36px;margin:2px 0 5px;padding:7px 12px;border:1px solid #756237;border-radius:20px;background:#1f2939;color:#eff4ff;font:600 12px system-ui}
#dt-intro-metronome[aria-pressed=true]{background:#e8bc67;color:#251a18;border-color:#946a25}
#dt-metronome{display:inline-flex;align-items:center;justify-content:center;gap:4px;padding-inline:8px}
#dt-metronome[aria-pressed=true]{background:#e8bc67;color:#251a18;border-color:#ffe2a6}
#dt-metronome.dt-met-beat{box-shadow:0 0 0 2px #f4c767}
#dt-metronome.dt-met-accent{box-shadow:0 0 0 3px #ffd879}
.dt-listening #dt-metronome{display:none}
@media(max-width:480px){#performance header>div:first-child{min-width:0} #performance header .track{font-size:clamp(12px,4.2vw,18px);overflow-wrap:anywhere}
#performance header .by{font-size:clamp(7px,2.1vw,10px);overflow-wrap:anywhere}
#performance header .controls{gap:4px} #performance header .chip{padding-inline:7px} #dt-metronome{font-size:11px}}
@media(max-width:375px){#dt-metronome svg{display:none}}
`;doc.head.append(css);
let on=false,wanted=true,listeningIntent=false,timer=0,flash=0,anchor=null,game=null,lastFire=-Infinity,epoch=0;
const queue=new Map();
const mod=(n,m)=>((n%m)+m)%m;
const visible=()=>!panel.hidden&&!doc.hidden&&!listeningIntent&&!app.classList.contains('dt-listening');
function label(){
 const words=bolero?snareCopy:copy;
 const [name,off,yes]=words[doc.documentElement.lang]||words.es;
 button.querySelector('span').textContent=name;
 introButton.querySelector('span').textContent=name+': '+(wanted?yes:off);
 for(const b of [button,introButton]){
  b.setAttribute('aria-label',name+': '+(wanted?yes:off));
  b.setAttribute('aria-pressed',String(wanted));
 }
}
function cleanPending(all=false){
 for(const [osc,t] of queue){if(all||t>ac.currentTime+.012){try{osc.stop()}catch(e){}queue.delete(osc);}}
}
function stop(){
 epoch++;on=false;clearInterval(timer);clearTimeout(flash);cleanPending(true);
 timer=flash=0;anchor=null;lastFire=-Infinity;
 button.classList.remove('dt-met-beat','dt-met-accent');label();
}
function resetPhase(start,pos,scale=1){
 const newAnchor=start-(pos-baseOffset)*scale;
 if(anchor!==null&&anchorScale===scale&&Math.abs(newAnchor-anchor)<.042)return;
 cleanPending();
 anchor=newAnchor;anchorScale=scale;
}
function tick(at,strong){
 const osc=ac.createOscillator(),gain=ac.createGain();
 const secondary=strong===2;
 osc.type='sine';osc.frequency.setValueAtTime(strong===1?1500:secondary?1210:1020,at);
 gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(strong===1?.12:secondary?.09:.075,at+.004);
 gain.gain.exponentialRampToValueAtTime(.0001,at+.048);
 osc.connect(gain);gain.connect(master);
 queue.set(osc,at);
 osc.onended=()=>{queue.delete(osc);osc.disconnect();gain.disconnect();};
 osc.start(at);osc.stop(at+.052);
 const generation=epoch;
 setTimeout(()=>{
  if(!on||generation!==epoch||!visible()||!queue.has(osc))return;
  lastFire=at;
  button.classList.add(strong===1?'dt-met-accent':'dt-met-beat');
  clearTimeout(flash);flash=setTimeout(()=>button.classList.remove('dt-met-accent','dt-met-beat'),95);
 },Math.max(0,(at-ac.currentTime)*1000));
}
// Boléro: two bars in 3/4, using six slots per quarter-note to place the triplets.
const boleroHits=new Set([0,3,4,5,6,9,10,11,12,15,18,21,22,23,24,27,28,29,30,31,32,33,34,35]);
let snareContext=null,snareSample=null;
function snareBuffer(){
 if(snareSample&&snareContext===ac)return snareSample;
 snareContext=ac;
 const duration=.13, rate=ac.sampleRate;
 snareSample=ac.createBuffer(1,Math.ceil(duration*rate),rate);
 const samples=snareSample.getChannelData(0);
 let body=0,previous=0;
 for(let i=0;i<samples.length;i++){
  const t=i/rate,white=Math.random()*2-1;
  body+=(white-body)*.17;
  const wire=.52*(white-body)+.23*(white-previous)+.44*body;
  previous=white;
  const head=.26*Math.sin(2*Math.PI*181*t)+.12*Math.sin(2*Math.PI*327*t);
  const tail=Math.min(1,(duration-t)/.025);
  samples[i]=Math.min(1,t/.0013)*tail*(wire*Math.exp(-t*40)+head*Math.exp(-t*72));
 }
 return snareSample;
}
function snare(at,slot){
 const source=ac.createBufferSource(),gain=ac.createGain(),downbeat=slot%18===0;
 const onBeat=slot%6===0;
 source.buffer=snareBuffer();
 gain.gain.value=(downbeat?.22:onBeat?.177:slot%6===3?.15:.12)*(1+(Math.random()-.5)*.09);
 source.connect(gain);gain.connect(master);
 queue.set(source,at);
 source.onended=()=>{queue.delete(source);source.disconnect();gain.disconnect();};
 source.start(at);
 const generation=epoch;
 setTimeout(()=>{
  if(!on||generation!==epoch||!visible()||!queue.has(source))return;
  lastFire=at;
  if(!onBeat)return;
  button.classList.add(downbeat?'dt-met-accent':'dt-met-beat');
  clearTimeout(flash);flash=setTimeout(()=>button.classList.remove('dt-met-accent','dt-met-beat'),95);
 },Math.max(0,(at-ac.currentTime)*1000));
}
function plan(){
 if(!on)return;
 if(!visible()){stop();return;}
 if(!ac||ac.state!=='running'||anchor===null)return;
 const now=ac.currentTime, look=.09, beat=baseBeat*anchorScale;
 if(bolero){
  const step=beat/6,first=Math.ceil((now+.009-anchor)/step);
  for(let k=first;anchor+k*step<=now+look;k++){
   const at=anchor+k*step,slot=mod(k,36);
   if(boleroHits.has(slot)&&at-lastFire>.025&&![...queue.values()].some(t=>Math.abs(t-at)<.025))snare(at,slot);
  }
  return;
 }
 const k=Math.ceil((now+.009-anchor)/beat);
 const at=anchor+k*beat;
 if(at>now+look||at-lastFire<beat*.43||[...queue.values()].some(t=>Math.abs(t-at)<beat*.43))return;
 const mark=mod(k,beats);
 tick(at,mark===0?1:beats===6&&mark===3?2:0);
}
function start(){
 if(on||!wanted||!ac||ac.state!=='running'||!visible())return;
 on=true;label();
 if(game){resetPhase(ac.currentTime+(game.due-performance.now()/1000),game.position,game.scale);}
 else {
  const pos=scoreTimes[idx]??scoreTimes[0];
  const phase=mod(pos-baseOffset,baseBeat);
  const from=phase<.0005||baseBeat-phase<.0005?0:phase;
  resetPhase(ac.currentTime+.06+from,pos);
 }
 timer=setInterval(plan,24);plan();
}
function toggle(){
 wanted=!wanted;
 if(!wanted){stop();return;}
 label();
 if(!visible())return; // Changing the choice on the song cover never starts audio.
 const generation=epoch;
 ensureAudio().then(ok=>{if(ok&&generation===epoch)start();}).catch(()=>{});
}
function syncPlayback(){
 if(!visible()){if(on)stop();return;}
 start();
}
button.addEventListener('click',toggle);
introButton.addEventListener('click',toggle);
new MutationObserver(label).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
new MutationObserver(syncPlayback).observe(panel,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(syncPlayback).observe(app,{attributes:true,attributeFilter:['class']});
doc.addEventListener('visibilitychange',syncPlayback);
window.addEventListener('pagehide',stop);
doc.addEventListener('click',e=>{
 if(e.target.closest?.('#dt-listen')){listeningIntent=true;stop();}
 else if(e.target.closest?.('#start,#again,#dt-listen-stop,#exit,#home')){
  listeningIntent=false;
  if(e.target.closest('#dt-listen-stop,#exit,#home'))stop();
 }
},true);
doc.addEventListener('submit',e=>{if(e.target.id==='dtGameForm')listeningIntent=false;},true);
doc.getElementById('pad')?.addEventListener('pointerup',()=>{if(wanted&&!on&&visible())syncPlayback();},{passive:true});
window.dtMetronome={
 gameAnchor(due,position,scale=1){
  game={due,position,scale};
  if(on&&ac?.state==='running'){
   resetPhase(ac.currentTime+(due-performance.now()/1000),position,scale);
   plan();
  }
 },
 clearGame(){if(game&&on)stop();game=null;}
};
label();
})();
