'use strict';
window.createMultiFastEffects = function (ac, bus) {
 const rate=ac.sampleRate;
 const duration=.96;
 const impact=ac.createBuffer(2,Math.round(duration*rate),rate);
 for(let ch=0;ch<2;ch++){
  const data=impact.getChannelData(ch);
  let seed=1278841+ch*35891, low=0, mid=0, hiss=0, phase=0;
  for(let i=0;i<data.length;i++){
   const t=i/rate;
   seed=(Math.imul(seed,1664525)+1013904223)|0;
   const noise=(seed>>>0)/2147483648-1;
   low+=.032*(noise-low); mid+=.18*(noise-mid); hiss+=.42*(noise-hiss);
   phase+=2*Math.PI*(43+112*Math.exp(-t*18))/rate;
   const swell=Math.min(1,t/.004);
   const crack=(noise-hiss)*Math.exp(-t*45)*.7;
   const body=Math.sin(phase)*Math.exp(-t*10.8)*.51 + low*Math.exp(-t*5.2)*.79;
   const roll=mid*Math.exp(-t*5.4)*(.59+.19*Math.sin(t*56+ch*.2));
   let sparks=0;
   for(const hit of [.053,.106,.157,.223,.348]){
    const a=t-hit-ch*.004;if(a<0)break;
    sparks+=(noise-mid)*Math.min(1,a*1400)*Math.exp(-a*62)*(.16-hit*.35);
   }
   data[i]=Math.tanh((crack+body+roll+sparks)*swell)*Math.min(1,(duration-t)/.11)*.87;
  }
 }
 let fanfare=null, loaded=null, winVoice=null, lastCrash=-10, seriesVoice=null;
 function prepareVictory(){
  const url=window.neonTrackFiles?.victory;
  if(!url)return null;
  if(!loaded){
   loaded=fetch(url,{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer();}).then(bytes=>ac.decodeAudioData(bytes)).then(buf=>{fanfare=buf;return buf;}).catch(()=>{loaded=null;return null;});
  }
  return loaded;
 }
 function crash(quiet=false){
  const t=ac.currentTime;
  if(t-lastCrash<.046)return;
  lastCrash=t;
  const src=ac.createBufferSource(), gain=ac.createGain(), filter=ac.createBiquadFilter();
  src.buffer=impact;src.playbackRate.value=.93+Math.random()*.14;
  filter.type='lowpass';filter.frequency.value=quiet?370:13500;
  gain.gain.value=quiet?.16:.68;
  src.connect(filter).connect(gain).connect(bus);
  src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
  src.start(t+.005);
 }
 function stopVictory(){
  if(seriesVoice){
   const {gain,voices}=seriesVoice,t=ac.currentTime;seriesVoice=null;
   gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(.0001,t,.016);
   voices.forEach(o=>{try{o.stop(t+.075);}catch{}});
  }
  if(!winVoice)return;
  const {src,gain}=winVoice,t=ac.currentTime;
  winVoice=null;
  gain.gain.setTargetAtTime(.0001,t,.015);
  try{src.stop(t+.075);}catch{}
 }
 const victoryFade=Float32Array.from({length:48},(_,i)=>(1+Math.cos(Math.PI*i/47))/2);
 function victory(delay=.08){
  if(!fanfare)return false;
  stopVictory();
  const src=ac.createBufferSource(),gain=ac.createGain(),tail=ac.createGain();
  const start=ac.currentTime+delay,fade=Math.min(1.15,fanfare.duration*.32);
  src.buffer=fanfare;gain.gain.value=.78;
  tail.gain.value=1;
  tail.gain.setValueCurveAtTime(victoryFade,start+fanfare.duration-fade,fade);
  src.connect(gain).connect(tail).connect(bus);winVoice={src,gain};
  src.onended=()=>{if(winVoice?.src===src)winVoice=null;src.disconnect();gain.disconnect();tail.disconnect();};
  src.start(start);
  return true;
 }
 function seriesVictory(delay=.09){
  stopVictory();
  const start=ac.currentTime+delay,len=7.15,main=ac.createGain(),voices=[],hz=m=>440*2**((m-69)/12);
  main.gain.setValueAtTime(.65,start);main.gain.setValueAtTime(.65,start+len-.8);
  main.gain.exponentialRampToValueAtTime(.0001,start+len);main.connect(bus);
  const seq=seriesVoice={gain:main,voices};
  function voice(note,offset,duration,peak,type='triangle'){
   const t=start+offset,osc=ac.createOscillator(),gain=ac.createGain();
   osc.type=type;osc.frequency.value=hz(note);gain.gain.setValueAtTime(.0001,t);
   gain.gain.exponentialRampToValueAtTime(peak,t+.018);
   gain.gain.exponentialRampToValueAtTime(Math.max(.0002,peak*.54),t+duration*.48);
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   osc.connect(gain).connect(main);osc.onended=()=>{osc.disconnect();gain.disconnect();};
   voices.push(osc);osc.start(t);osc.stop(t+duration+.01);
  }
  const bass=[[0,48,1.3],[1.35,45,1.08],[2.5,53,.94],[3.55,55,1.19],[4.85,48,2.1]];
  for(const [t,m,l] of bass){voice(m-12,t,l,.19,'sine');voice(m,t,l,.098);}
  const chords=[[0,[60,64,67]],[1.35,[57,60,64]],[2.5,[60,65,69]],[3.55,[59,62,67]],[4.85,[60,64,67,72]]];
  for(const [t,chord] of chords)for(const m of chord)voice(m,t,t<4.85?1.12:2.22,.083,'triangle');
  [[0,72,.25],[.26,76,.27],[.53,79,.31],[.82,84,.58],[1.36,81,.24],[1.62,79,.27],[1.88,76,.31],[2.16,84,.55],[2.53,77,.26],[2.8,81,.29],[3.08,84,.48],[3.57,86,.23],[3.84,83,.26],[4.12,86,.32],[4.42,89,.38],[4.85,91,2.07],[5.41,88,.87],[5.88,96,.86]]
   .forEach(([t,m,l])=>{voice(m,t,l,.103);voice(m+12,t,l*.65,.024,'sine');});
  setTimeout(()=>{if(seriesVoice===seq)seriesVoice=null;main.disconnect();},(delay+len+.1)*1000);
  return true;
 }
 return {crash,prepareVictory,victory,seriesVictory,stopVictory};
};
