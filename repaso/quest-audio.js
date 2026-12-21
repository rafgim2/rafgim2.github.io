/* Licensed source recordings only: no MIDI, no synthesized fallback. */
// Bota de Oro: original cue generated with Suno (91d593ab-d955-430c-b522-f767c95f9cc8).
const rqAudioFiles={menu:'menu',game:'game',victory:'victory',goldBoot:'bota-de-oro',correct:'correct',wrong:'wrong',ui:'ui'};
const rqSoundVol={correct:.81, wrong:.72, ui:.5, victory:.82, goldBoot:.90};
const rqTracks={};
for(const [k,file] of Object.entries(rqAudioFiles)){
 const a=new Audio('./audio/'+file+'.mp3');
 a.preload=k==='menu'||k==='game'?'none':'auto';
 a.loop=k==='menu'||k==='game';
 a.volume=k==='game'?.23:k==='menu'?.34:rqSoundVol[k];
 rqTracks[k]=a;
}
function rqPref(k,d){try{return JSON.parse(localStorage.getItem('rqAudio_'+k))??d}catch{return d}}
function rqSave(k,v){try{localStorage.setItem('rqAudio_'+k,JSON.stringify(v))}catch{}}
let rqSound=rqPref('sound',true),rqMusic=rqPref('music',true),rqAudioReady=false,rqNowMusic='',rqPlayback=null;
let rqSoundContext=null,rqSoundClips=null,rqActiveClips=new Set();
function rqUnlock(){
 rqAudioReady=true;
 try{
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(!rqSoundContext&&Ctx)rqSoundContext=new Ctx();
  if(!rqSoundContext)return;
  if(rqSoundContext.state!=='running')rqSoundContext.resume().catch(()=>{});
  if(!rqSoundClips){
   rqSoundClips={};
   for(const k of Object.keys(rqSoundVol)) fetch(rqTracks[k].src).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
    .then(b=>rqSoundContext.decodeAudioData(b)).then(b=>rqSoundClips[k]=b).catch(()=>{});
  }
 }catch{}
}
function rqAudioStop(k,reset=false){
 const t=rqTracks[k];t.pause();if(reset){try{t.currentTime=0}catch{}}
 for(const s of rqActiveClips)if(s.key===k){try{s.node.stop()}catch{}}
}
function rqPlaySound(k){
 if(!rqSound||!rqAudioReady||document.hidden)return;
 const t=rqTracks[k];
 if(rqSoundContext?.state==='running'&&rqSoundClips?.[k]){
  const n=rqSoundContext.createBufferSource(),g=rqSoundContext.createGain();
  n.buffer=rqSoundClips[k];g.gain.value=rqSoundVol[k];n.connect(g).connect(rqSoundContext.destination);
  const rec={node:n,key:k};
  rqActiveClips.add(rec);n.onended=()=>{rqActiveClips.delete(rec);n.disconnect();g.disconnect()};
  n.start();return;
 }
 try{t.currentTime=0;t.play().catch(()=>{})}catch{}
}
function rqMusicSync(){
 const desired=rqAudioReady&&rqMusic&&!document.hidden?(mode==='game'?'game':(mode==='result'?'':'menu')):'';
 if(desired!==rqNowMusic){
  if(desired)rqAudioStop('goldBoot',true);
  if(rqNowMusic)rqAudioStop(rqNowMusic,true);
  rqNowMusic=desired;rqPlayback=null;
 }
 if(desired&&rqTracks[desired].paused&&!rqPlayback){
  const p=rqTracks[desired].play();
  rqPlayback=p;
  if(p)p.catch(()=>{}).finally(()=>{if(rqPlayback===p)rqPlayback=null});
 }
}
function rqAudioUI(){
 const va=lang==='va',box=document.querySelector('#rqAudio');
 box.innerHTML='<button id="rqSound" type="button" aria-pressed="'+rqSound+'">'+(rqSound?'🔊 ':'🔇 ')+(va?'Sons':'Sonidos')+'</button><button id="rqMusic" type="button" aria-pressed="'+rqMusic+'">🎵 Música</button>';
 document.querySelector('#rqSound').onclick=()=>{
  rqUnlock();rqSound=!rqSound;rqSave('sound',rqSound);
  if(rqSound)rqPlaySound('ui');else for(const k of Object.keys(rqSoundVol))rqAudioStop(k,true);
  rqAudioUI();document.querySelector('#rqSound').focus({preventScroll:true});
 };
 document.querySelector('#rqMusic').onclick=()=>{
  rqUnlock();rqMusic=!rqMusic;rqSave('music',rqMusic);rqMusicSync();
  rqAudioUI();document.querySelector('#rqMusic').focus({preventScroll:true});
 };
}
document.addEventListener('click',event=>{
 if(!event.isTrusted)return;
 const b=event.target.closest('button');
 if(!b&&!event.target.closest('input,select,summary'))return;
 rqUnlock();rqMusicSync();
 if(b&&!b.matches('#rqSound,#rqMusic,[data-answer],#next'))rqPlaySound('ui');
},true);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)for(const k of Object.keys(rqSoundVol))rqAudioStop(k,true);
 rqMusicSync();
});
window.addEventListener('pagehide',()=>{
 for(const k of Object.keys(rqAudioFiles))rqAudioStop(k,true);
 rqNowMusic='';rqPlayback=null;
});
window.addEventListener('pageshow',rqMusicSync);
