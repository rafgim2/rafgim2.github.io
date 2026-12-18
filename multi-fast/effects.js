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
 let winVoice=null,lastCrash=-10;
 const round={url:window.neonTrackFiles?.victory,buffer:null,flight:null};
 const series={url:'series-victory.mp3?v=suno',buffer:null,flight:null};
 function prepareCue(cue){
  if(!cue.url)return null;
  if(!cue.flight){
   cue.flight=fetch(cue.url,{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer();}).then(bytes=>ac.decodeAudioData(bytes)).then(buf=>{cue.buffer=buf;return buf;}).catch(()=>{cue.flight=null;return null;});
  }
  return cue.flight;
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
  if(!winVoice)return;
  const {src,gain}=winVoice,t=ac.currentTime;
  winVoice=null;
  gain.gain.setTargetAtTime(.0001,t,.015);
  try{src.stop(t+.075);}catch{}
 }
 const victoryFade=Float32Array.from({length:48},(_,i)=>(1+Math.cos(Math.PI*i/47))/2);
 function playCue(cue,delay=.08){
  const fanfare=cue.buffer;
  if(!fanfare)return false;
  stopVictory();
  const src=ac.createBufferSource(),gain=ac.createGain(),tail=ac.createGain();
  const start=ac.currentTime+delay,fade=Math.min(cue===series?.24:1.15,fanfare.duration*.32);
  src.buffer=fanfare;gain.gain.value=.78;
  tail.gain.value=1;
  tail.gain.setValueCurveAtTime(victoryFade,start+fanfare.duration-fade,fade);
  src.connect(gain).connect(tail).connect(bus);winVoice={src,gain};
  src.onended=()=>{if(winVoice?.src===src)winVoice=null;src.disconnect();gain.disconnect();tail.disconnect();};
  src.start(start);
  return true;
 }
 return {crash,stopVictory,prepareVictory:()=>prepareCue(round),prepareSeriesVictory:()=>prepareCue(series),victory:delay=>playCue(round,delay),seriesVictory:delay=>playCue(series,delay)};
};
