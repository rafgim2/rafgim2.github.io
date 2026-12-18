'use strict';
// Beat timing uses seconds on the race recording, not time since the browser
// drew a frame. The asset's first kick is at 120 ms and beats are ~509 ms apart.
const NEON_KICK=.120,NEON_BEAT=.509;
const NEON_MAX_RATE=1.35,NEON_BOOST_GAP=.70;
function neonRaceTempo(){
 let steps=0,last=-Infinity;
 return {
  speed:()=>Math.min(NEON_MAX_RATE,1+.78*(1-.89**steps)),
  reset(){steps=0;last=-Infinity;},
  // A cluster of wrong answers can speed up several bikes, but is one
  // musical accent. Later misses still increase the tempo normally.
  bump(t){if(t-last<NEON_BOOST_GAP||steps>=6)return false;last=t;steps++;return true;}
 };
}
function neonBeatStrength(age,interval){
 if(age<0||!Number.isFinite(age)||!Number.isFinite(interval)||interval<=0)return 0;
 const phase=age/interval;
 if(phase>=.62)return 0;
 const attack=Math.min(1,phase/.032),tail=(1-Math.max(0,phase-.032)/.588);
 return attack*tail**2.5;
}
// Preload compressed bytes immediately; decoding uses the live device audio format.
let neonRaceFile=null,neonRaceBytes=null;
function preloadNeonRace(url){
 if(neonRaceFile!==url){
  neonRaceFile=url;
  neonRaceBytes=fetch(url).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
 }
 return neonRaceBytes;
}
if(window.neonTrackFiles?.race)preloadNeonRace(window.neonTrackFiles.race);

function buildRecordedNeonMusic(ac,output,files){
 const master=ac.createGain(),mediaGain=ac.createGain();
 master.gain.value=0;master.connect(output);mediaGain.connect(master);
 let scene=null,mix=-1,decoded=null,playing=null,raceOffset=0;
 const tracks={};
 for(const name of ['menu','race']){
  const el=new Audio(files[name]);el.preload=name==='menu'?'auto':'none';el.loop=true;el.playsInline=true;
  ac.createMediaElementSource(el).connect(name==='race'?mediaGain:master);tracks[name]=el;
 }
 const race=tracks.race,tempo=neonRaceTempo(),speed=tempo.speed,RAMP=.34;
 function play(el){el.play().catch(()=>{});}
 function duration(){return decoded?.duration||race.duration;}
 function wrapped(pos){
  const len=duration();return Number.isFinite(len)&&len>0?(pos%len+len)%len:Math.max(0,pos);
 }
 function offsetAt(p,t){
  const dt=Math.max(0,t-p.at),u=Math.min(dt,RAMP);
  return wrapped(p.base+p.from*u+.5*(p.to-p.from)*u*u/RAMP+p.to*(dt-u));
 }
 function rateAt(p,t){return p.from+(p.to-p.from)*Math.min(1,Math.max(0,(t-p.at)/RAMP));}
 function startBuffer(){
  if(!decoded||playing||scene!=='race')return;
  const now=ac.currentTime,n=ac.createBufferSource(),gain=ac.createGain(),from=race.paused?speed():1;
  const crossfade=!race.paused&&race.readyState>=2,offset=wrapped(crossfade?race.currentTime:raceOffset);
  n.buffer=decoded;n.loop=true;n.connect(gain);gain.connect(master);
  n.playbackRate.setValueAtTime(from,now);n.playbackRate.linearRampToValueAtTime(speed(),now+RAMP);
  gain.gain.setValueAtTime(crossfade?0:1,now);
  if(crossfade)gain.gain.linearRampToValueAtTime(1,now+.08);
  const state={n,gain,at:now,base:offset,from,to:speed()};
  n.onended=()=>{n.disconnect();gain.disconnect();};
  n.start(now,offset);playing=state;
  if(crossfade){
   mediaGain.gain.cancelScheduledValues(now);mediaGain.gain.setValueAtTime(1,now);
   mediaGain.gain.linearRampToValueAtTime(0,now+.08);
   setTimeout(()=>{if(playing===state)race.pause();},110);
  }else race.pause();
 }
 const bytes=preloadNeonRace(files.race);
 bytes?.then(data=>{if(data)return ac.decodeAudioData(data.slice(0));}).then(buffer=>{
  if(buffer){decoded=buffer;startBuffer();}
 }).catch(()=>{});
 function stopRace(){
  const p=playing,now=ac.currentTime;
  if(p){
   raceOffset=offsetAt(p,now);playing=null;
   const amp=p.gain.gain;amp.cancelScheduledValues(now);amp.setTargetAtTime(0,now,.012);p.n.stop(now+.065);
  }else if(Number.isFinite(race.currentTime))raceOffset=race.currentTime;
  race.pause();
  mediaGain.gain.cancelScheduledValues(now);mediaGain.gain.setValueAtTime(1,now);
 }
 function activateRace(){
  if(decoded){startBuffer();return;}
  // If the player starts on a slow connection, play the same file at its
  // native speed until the decoded loop can take over without a gap.
  try{race.currentTime=raceOffset;}catch{}
  play(race);
 }
 return {
  setScene(s,unused=0,reset=false){
   if(scene===s&&!reset){
    if(s==='menu'&&tracks.menu.paused)play(tracks.menu);
    else if(s==='race'&&!playing&&race.paused)activateRace();
    return;
   }
   if(scene==='race')stopRace();
   if(s!=='menu')tracks.menu.pause();
   scene=s;mix=-1;
   if(s==='race'){
    if(reset){tempo.reset();raceOffset=0;}
    activateRace();
   }else if(s==='menu')play(tracks.menu);
  },
  tick(duck=false,hold=false){
   if(!scene)return;
   const level=duck?.105:scene==='menu'?.36:hold?.21:.35;
   if(level!==mix){const t=ac.currentTime;master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(level,t,duck?.030:.11);mix=level;}
  },
  beat(){
   if(scene!=='race'||ac.state!=='running')return 0;
   const position=playing?offsetAt(playing,ac.currentTime):!race.paused&&!race.seeking&&race.readyState>=2?race.currentTime:0;
   const played=position-NEON_KICK;
   return played<0?0:neonBeatStrength(played%NEON_BEAT,NEON_BEAT);
  },
  miss(){
   if(scene!=='race'||!tempo.bump(ac.currentTime))return;
   const p=playing;if(!p)return;
   // Ramp the running Web Audio source instead of restarting or changing
   // the pitch-preserving decoder. Anchor the beat to the same rate ramp.
   const now=ac.currentTime,base=offsetAt(p,now),from=rateAt(p,now),to=speed();
   const rate=p.n.playbackRate;rate.cancelScheduledValues(now);rate.setValueAtTime(from,now);rate.linearRampToValueAtTime(to,now+RAMP);
   Object.assign(p,{at:now,base,from,to});
  },
  speed,get scene(){return scene;}
 };
}
window.createNeonMusic=function(ac,output){
 if(window.neonTrackFiles?.menu&&window.neonTrackFiles?.race){
  try{return buildRecordedNeonMusic(ac,output,window.neonTrackFiles);}catch{}
 }
 const master=ac.createGain();master.gain.value=0;master.connect(output);
 let lane=null,scene=null,next=0,k=0,mix=-1,raceBeats=[];
 const tempo=neonRaceTempo(),speed=tempo.speed;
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
 function setScene(s,t=0,force=false){
  if(scene===s&&!force)return;
  const now=ac.currentTime;
  if(lane){
   const old=lane;old.gain.cancelScheduledValues(now);old.gain.setTargetAtTime(.0001,now,.022);
   setTimeout(()=>old.disconnect(),420);
  }
  scene=s;k=0;next=now+.035;mix=-1;raceBeats=[];
  if(force&&s==='race')tempo.reset();
  if(!s){lane=null;return;}
  lane=ac.createGain();lane.gain.value=1;lane.connect(master);
 }
 function tick(duck=false,hold=false){
  if(!lane||ac.state!=='running')return;
  const now=ac.currentTime,level=duck?.085:scene==='menu'?.33:hold?.21:.35;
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
 return{setScene,tick,beat,miss(){if(scene==='race')tempo.bump(ac.currentTime);},speed,get scene(){return scene;}};
};
