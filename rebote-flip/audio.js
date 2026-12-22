"use strict";
const ReboundAudio=(()=>{
  let context, output, bedGain, bed, muted=false, scene="menu", heard=false, lastBounce=-Infinity, victory=null, duckUntil=0;
  let cache, decoded=null, gameOffset=0;
  const silent=()=>scene==="result"||scene==="finished";
  try{muted=localStorage.getItem("rebote-flash-mute")==="1";}catch(_){}
  const canPlay=typeof(window.AudioContext||window.webkitAudioContext)==="function";
  const names=["music","game","launch","bounce","good","miss","round","series"], buffers=new Map();
  function preload(){
    if(!cache)cache=Object.fromEntries(names.map(name=>[name,fetch("./audio/"+name+".mp3?v="+(name==="game"?"carril-arcade1":"ganador2"),{cache:"force-cache"}).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)]));
    return cache;
  }
  if(canPlay&&typeof fetch==="function")preload();
  function startBed(){
    if(silent())return;
    const kind=scene==="game"?"game":"music";
    const sample=buffers.get(kind);
    if(!sample||bed?.kind===kind||muted||!context||context.state!=="running"||!bedGain)return;
    const t=context.currentTime, old=bed;
    const source=context.createBufferSource(), gain=context.createGain();
    source.buffer=sample;source.loop=true;gain.gain.value=0;
    const offset=kind==="game"?gameOffset:0;
    source.connect(gain);gain.connect(bedGain);source.start(t,offset);
    gain.gain.setTargetAtTime(1,t,.08);bed={kind,source,gain,t,offset};
    source.onended=()=>{source.disconnect();gain.disconnect();};
    if(old){
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setTargetAtTime(0,t,.045);
      old.source.stop(t+.24);
    }
  }
  function volume(){return muted||silent()?0:scene==="game"?.27:.31;}
  function setMusic(next){
    if(scene!==next)stopVictory();
    scene=next;
    if(next==="finished"||next==="menu")gameOffset=0;
    if(silent()){
      if(bedGain){
        const t=context.currentTime;
        if(next==="result"&&bed?.kind==="game")gameOffset=(bed.offset+t-bed.t)%bed.source.buffer.duration;
        bedGain.gain.cancelScheduledValues(t);
        bedGain.gain.setValueAtTime(0,t);
        bed?.source.stop(t);
        bed=null;
      }
      return;
    }
    if(bedGain&&context.currentTime>=duckUntil){bedGain.gain.cancelScheduledValues(context.currentTime);bedGain.gain.setTargetAtTime(volume(),context.currentTime,.11);}
    startBed();
  }
  function unlock(){
    if(!canPlay||muted)return;
    try{
      if(!context){
        const Audio=window.AudioContext||window.webkitAudioContext;
        context=new Audio();output=context.createGain();bedGain=context.createGain();
        const limiter=context.createDynamicsCompressor();
        limiter.threshold.value=-6;limiter.knee.value=9;limiter.ratio.value=8;
        limiter.attack.value=.004;limiter.release.value=.17;
        output.gain.value=.93;bedGain.gain.value=volume();
        output.connect(limiter);bedGain.connect(limiter);limiter.connect(context.destination);
      }
      if(!decoded){
        const data=preload();
        decoded=Promise.all(names.map(async name=>{
          try{const source=await data[name];if(source)buffers.set(name,await context.decodeAudioData(source));}catch(_){}
          if(name==="music"||name==="game")startBed();
        }));
      }
      if(context.state!=="running")context.resume().then(startBed).catch(()=>{});
      else startBed();
    }catch(_){}
  }
  function stopVictory(){
    if(victory){try{victory.stop();}catch(_){}victory=null;}
    duckUntil=0;
  }
  function toggle(){
    muted=!muted;
    try{localStorage.setItem("rebote-flash-mute",muted?"1":"0");}catch(_){}
    if(!muted)unlock();else stopVictory();
    if(output)output.gain.setTargetAtTime(muted?0:.93,context.currentTime,.012);
    setMusic(scene);
    return muted;
  }
  function tick(){
    const t=context.currentTime, wave=context.createOscillator(), gain=context.createGain();
    wave.type="triangle";
    wave.frequency.setValueAtTime(590,t);
    wave.frequency.exponentialRampToValueAtTime(1040,t+.075);
    wave.frequency.exponentialRampToValueAtTime(780,t+.215);
    gain.gain.value=0;gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(.48,t+.014);
    gain.gain.exponentialRampToValueAtTime(.33,t+.18);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.29);
    wave.connect(gain);gain.connect(output);wave.start(t);wave.stop(t+.30);
    wave.onended=()=>{wave.disconnect();gain.disconnect();};
  }
  function play(event,maxSeconds){
    if(muted||!context||context.state!=="running"||!output)return;
    if(event==="countdown"){tick();return;}
    const isBounce=["wall","ramp","spring","obstacle"].includes(event);
    const name=isBounce?"bounce":event;
    const buffer=buffers.get(name);
    if(!buffer)return;
    const t=context.currentTime;
    if(isBounce&&t-lastBounce<.083)return;
    if(isBounce)lastBounce=t;
    const big=name==="round"||name==="series";
    if(big)stopVictory();
    const cue=context.createBufferSource(), gain=context.createGain();
    cue.buffer=buffer;
    gain.gain.value=big?.66:event==="wall"?.23:isBounce?.32:name==="launch"?.40:name==="good"?.48:.31;
    cue.playbackRate.value=event==="wall"?1.13:event==="spring"?.92:1;
    const duration=Number.isFinite(maxSeconds)?Math.min(buffer.duration,maxSeconds):buffer.duration;
    if(name==="round"||(name==="series"&&Number.isFinite(maxSeconds))){
      const end=t+duration, fade=Math.min(.60,duration/3);
      gain.gain.setValueAtTime(gain.gain.value,end-fade);
      gain.gain.linearRampToValueAtTime(0,end);
    }
    cue.connect(gain);gain.connect(output);
    if(big)victory=cue;
    cue.onended=()=>{if(victory===cue)victory=null;cue.disconnect();gain.disconnect();};
    cue.start(t);
    if(duration<buffer.duration)cue.stop(t+duration);
    if(!silent()&&(big||name==="good"||name==="miss")&&bedGain&&(big||t>=duckUntil)){
      duckUntil=t+(big?Math.max(.4,buffer.duration-.22):.46);
      bedGain.gain.cancelScheduledValues(t);
      bedGain.gain.setTargetAtTime(volume()*(big?.20:.84),t,.027);
      bedGain.gain.setTargetAtTime(volume(),duckUntil,.17);
    }
  }
  function firstGesture(){if(!heard){heard=true;unlock();}}
  window.addEventListener("pointerdown",firstGesture,{once:true,passive:true,capture:true});
  window.addEventListener("keydown",firstGesture,{once:true,capture:true});
  return {canPlay,unlock,play,toggle,setMusic,get muted(){return muted;}};
})();
