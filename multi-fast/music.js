'use strict';
// Beat timing uses seconds on the race recording, not time since the browser
// drew a frame. The asset's first kick is at 120 ms and beats are ~509 ms apart.
const NEON_KICK=.120,NEON_BEAT=.509;
function neonBeatStrength(age,interval){
 if(age<0||!Number.isFinite(age)||!Number.isFinite(interval)||interval<=0)return 0;
 const phase=age/interval;
 if(phase>=.62)return 0;
 const attack=Math.min(1,phase/.032),tail=(1-Math.max(0,phase-.032)/.588);
 return attack*tail**2.5;
}
function buildRecordedNeonMusic(ac,output,files){
 const master=ac.createGain();master.gain.value=0;master.connect(output);
 let scene=null,misses=0,mix=-1;
 const tracks={};
 for(const name of ['menu','race']){
  const el=new Audio(files[name]);el.preload='auto';el.loop=true;el.playsInline=true;
  el.preservesPitch=true;el.webkitPreservesPitch=true;
  ac.createMediaElementSource(el).connect(master);tracks[name]=el;
 }
 const speed=()=>1+.78*(1-.89**misses);
 function play(el){el.play().catch(()=>{});}
 return {
  setScene(s,unused=0,reset=false){
   if(scene===s&&!reset){if(s&&tracks[s].paused)play(tracks[s]);return;}
   scene=s;mix=-1;
   for(const [name,el] of Object.entries(tracks))if(name!==s)el.pause();
   if(s==='race'&&reset){misses=0;try{tracks.race.currentTime=0;}catch{}}
   if(s){tracks[s].playbackRate=s==='race'?speed():1;play(tracks[s]);}
  },
  tick(duck=false,hold=false){
   if(!scene)return;
   const level=duck?.025:scene==='menu'?.36:hold?.21:.35;
   if(level!==mix){const t=ac.currentTime;master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(level,t,duck?.030:.11);mix=level;}
  },
  beat(){
   const track=tracks.race,played=track.currentTime-NEON_KICK;
   if(scene!=='race'||ac.state!=='running'||track.paused||track.seeking||track.readyState<2||played<0)return 0;
   return neonBeatStrength(played%NEON_BEAT,NEON_BEAT);
  },
  miss(){misses++;tracks.race.playbackRate=speed();},speed,tracks,get scene(){return scene;}
 };
}
window.createNeonMusic=function(ac,output){
 if(window.neonTrackFiles?.menu&&window.neonTrackFiles?.race){
  try{return buildRecordedNeonMusic(ac,output,window.neonTrackFiles);}catch{}
 }
 const master=ac.createGain();master.gain.value=0;master.connect(output);
 let lane=null,scene=null,next=0,k=0,misses=0,mix=-1,raceBeats=[];
 const bpm={menu:96,race:118};
 const hz=m=>440*2**((m-69)/12);
 const noise=ac.createBuffer(1,Math.floor(ac.sampleRate*.32),ac.sampleRate),samples=noise.getChannelData(0);
 let seed=807;for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;samples[i]=(seed>>>0)/2147483648-1;}
 function env(node,t,peak,attack,len,filter){
  const g=ac.createGain();g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(peak,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  if(filter)node.connect(filter).connect(g);else node.connect(g);
  g.connect(lane);node.start(t);node.stop(t+len+.01);
 }
 function osc(type,m,t,peak,len,attack=.011,cut=0){
  const o=ac.createOscillator();o.type=type;o.frequency.value=hz(m);
  let f;if(cut){f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;f.Q.value=.4;}
  env(o,t,peak,attack,len,f);
 }
 function kick(t,peak){
  const o=ac.createOscillator();o.frequency.setValueAtTime(113,t);o.frequency.exponentialRampToValueAtTime(44,t+.09);
  env(o,t,peak,.008,.21,null);
 }
 function hat(t,peak,len,clap=false){
  const n=ac.createBufferSource(),f=ac.createBiquadFilter();n.buffer=noise;
  f.type=clap?'bandpass':'highpass';f.frequency.value=clap?1470:6200;
  f.Q.value=clap?.66:.15;env(n,t,peak,.006,len,f);
 }
 const menuChords=[[45,57,60,64,71],[41,53,57,60,67],[48,55,59,64,67],[43,55,57,62,69]];
 const raceBass=[38,38,38,41,38,38,36,43];
 function menu(i,t,step){
  const j=i%16,c=menuChords[Math.floor(i/16)%4];
  if(j===0){
   osc('sine',c[0]-12,t,.19,step*14,.03);
   for(const m of c.slice(1))osc('triangle',m,t,.037,step*15,.19,880);
  }
  if(j===0||j===8)kick(t,.22);
  if(j===4||j===12)hat(t,.105,.15,true);
  if(j===2||j===6||j===10||j===14)hat(t,.075,.075);
  if([1,5,8,11,14].includes(j)){
   const m=c[1+([1,5,8,11,14].indexOf(j)%4)]+12;
   osc('sine',m,t,.11,.44,.014);osc('sine',m+12,t+.032,.022,.21);
   osc('sine',m,t+step*1.5,.034,.42);
  }
 }
 function race(i,t,step){
  const j=i%16,m=raceBass[Math.floor(i/16)%8];
  if(j%4===0)kick(t,j===0?.37:.29);
  if(j===4||j===12){hat(t,.22,.115,true);hat(t+.019,.072,.15,true);}
  if(j%2===0||i%32===29)hat(t,j%4===2?.11:.055,j%4===2?.081:.043);
  if(j%4===1||j%4===2||(i%32===31)){
   const pitch=m+(j===10?12:j===14&&i%32<16?7:0);
   osc('sawtooth',pitch,t,.19,step*.89,.012,195+j*13);
   if(j===2||j===6||j===14)osc('sine',pitch,t,.10,step*.94);
  }
  if(j===0&&i%32===0)osc('triangle',m+12,t,.045,step*10,.17,530);
 }
 function speed(){return 1+.78*(1-.89**misses);}
 function setScene(s,t=0,force=false){
  if(scene===s&&!force)return;
  const now=ac.currentTime;
  if(lane){
   const old=lane;old.gain.cancelScheduledValues(now);old.gain.setTargetAtTime(.0001,now,.022);
   setTimeout(()=>old.disconnect(),420);
  }
  scene=s;k=0;next=now+.035;mix=-1;raceBeats=[];
  if(force&&s==='race')misses=0;
  if(!s){lane=null;return;}
  lane=ac.createGain();lane.gain.value=1;lane.connect(master);
 }
 function tick(duck=false,hold=false){
  if(!lane||ac.state!=='running')return;
  const now=ac.currentTime,level=duck?.021:scene==='menu'?.33:hold?.21:.35;
  if(level!==mix){master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(level,now,duck?.030:.11);mix=level;}
  if(next<now-0.18)next=now+.022;
  while(next<now+.065){
   const interval=15/(bpm[scene]*(scene==='race'?speed():1)),at=Math.max(now+.004,next);
   if(scene==='race'&&k%4===0){raceBeats.push({at,length:interval*4});if(raceBeats.length>3)raceBeats.shift();}
   (scene==='menu'?menu:race)(k++,at,interval);next+=interval;
  }
 }
 function beat(){
  if(scene!=='race'||ac.state!=='running')return 0;
  const t=ac.currentTime;
  let last;for(const kick of raceBeats)if(kick.at<=t)last=kick;
  return last?neonBeatStrength(t-last.at,last.length):0;
 }
 return{setScene,tick,beat,miss(){misses++;},speed,get scene(){return scene;}};
};
