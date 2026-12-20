import {TYPES} from './notes.js';
let audioCtx=null;
export function initAudio(){
 try{if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;audioCtx=new AC();}
 if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});return true;}catch(e){return false;}
}
export function getAudioContext(){return audioCtx;}
// Sonidos sintetizados en el navegador. Solo las cinco notas del juego.
// Piano sintético cálido: varias cuerdas armónicas ligeramente desafinadas,
// ataque percutivo breve y cola natural. Sin archivos ni conexión.
export function playPianoNote(note,offset=0,duration=1.55){
 const entry=TYPES[note];if(!entry||!initAudio())return;
 const start=audioCtx.currentTime+.03+offset;
 const base=440*Math.pow(2,(entry.midi-69)/12);
 const end=start+Math.max(.45,duration);
 // El brillo de las frecuencias altas decae más deprisa que el fundamental.
 const partials=[
  {n:1,amp:.20,decay:.60},{n:2,amp:.085,decay:.43},
  {n:3,amp:.043,decay:.33},{n:4,amp:.023,decay:.24},
  {n:5,amp:.012,decay:.18},{n:6,amp:.006,decay:.15}
 ];
 partials.forEach(({n,amp,decay})=>{
  // Una pequeña inarmonicidad da un ataque más parecido al de cuerda real.
  const freq=base*n*Math.sqrt((1+.00018*n*n)/(1+.00018));
  const o=audioCtx.createOscillator(),gain=audioCtx.createGain();
  o.type='sine';o.frequency.setValueAtTime(freq,start);
  gain.gain.setValueAtTime(.0001,start);
  gain.gain.exponentialRampToValueAtTime(amp,start+.009);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002,amp*decay),start+.20);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002,amp*decay*.37),end-.08);
  gain.gain.exponentialRampToValueAtTime(.0001,end);
  o.connect(gain);gain.connect(audioCtx.destination);
  o.start(start);o.stop(end+.025);
 });
 // Segundo hilo de cuerda suave, para el batido natural del piano.
 const string=audioCtx.createOscillator(),env=audioCtx.createGain();
 string.type='sine';string.frequency.setValueAtTime(base*1.0007,start);
 env.gain.setValueAtTime(.0001,start);
 env.gain.exponentialRampToValueAtTime(.055,start+.012);
 env.gain.exponentialRampToValueAtTime(.018,end-.09);
 env.gain.exponentialRampToValueAtTime(.0001,end);
 string.connect(env);env.connect(audioCtx.destination);
 string.start(start);string.stop(end+.025);
}

export function fanfare(){['do','mi','sol','mi','fa','sol','do5'].forEach((note,i)=>playPianoNote(note,i*.18,i===6?1:.32));}
let noiseBuffer;
export function percussion(collect=false,delay=0){
 if(!initAudio())return;
 const ac=audioCtx,s=ac.currentTime+.008+delay;
 if(!noiseBuffer){
  noiseBuffer=ac.createBuffer(1,Math.floor(ac.sampleRate*.24),ac.sampleRate);
  const a=noiseBuffer.getChannelData(0);let r=701;
  for(let i=0;i<a.length;i++){r=(Math.imul(r,1664525)+1013904223)|0;a[i]=r/2147483648;}
 }
 const hit=(when,duration,level,hz,kind)=>{
  const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
  src.buffer=noiseBuffer;f.type=kind;f.frequency.setValueAtTime(hz,when);f.Q.value=.7;
  g.gain.setValueAtTime(.0001,when);g.gain.linearRampToValueAtTime(level,when+.006);
  g.gain.exponentialRampToValueAtTime(.0001,when+duration);
  src.connect(f);f.connect(g);g.connect(ac.destination);src.start(when);src.stop(when+duration+.01);
 };
 if(collect){hit(s,.12,.43,1900,'bandpass');hit(s+.061,.17,.48,720,'lowpass');}
 else{hit(s,.045,.58,3550,'bandpass');hit(s,.047,.50,850,'lowpass');}
}
export function successCue(){
 if(!initAudio())return;
 const ac=audioCtx, start=ac.currentTime+.004;
 for(const [offset,midi] of [[0,81],[.054,88],[.113,95],[.158,100]]){
  const at=start+offset, end=at+(offset>.14?.145:.105);
  const bell=ac.createOscillator(), envelope=ac.createGain();
  bell.type='triangle';bell.frequency.setValueAtTime(440*2**((midi-69)/12),at);
  envelope.gain.setValueAtTime(.0001,at);envelope.gain.linearRampToValueAtTime(offset>.10?.37:.32,at+.004);
  envelope.gain.exponentialRampToValueAtTime(.0001,end);
  bell.connect(envelope);envelope.connect(ac.destination);bell.start(at);bell.stop(end+.008);
 }
}
export function failureCue(delay=0){
 if(!initAudio())return;
 const ac=audioCtx,t=ac.currentTime+.005+delay;
 const b=ac.createOscillator(),shape=ac.createGain(),filter=ac.createBiquadFilter();
 b.type='triangle';filter.type='lowpass';filter.frequency.value=1050;
 b.frequency.setValueAtTime(405,t);
 b.frequency.exponentialRampToValueAtTime(145,t+.066);
 b.frequency.exponentialRampToValueAtTime(275,t+.120);
 b.frequency.exponentialRampToValueAtTime(110,t+.188);
 b.frequency.exponentialRampToValueAtTime(162,t+.235);
 b.frequency.exponentialRampToValueAtTime(79,t+.310);
 shape.gain.setValueAtTime(.0001,t);
 shape.gain.linearRampToValueAtTime(.38,t+.008);
 shape.gain.exponentialRampToValueAtTime(.11,t+.10);
 shape.gain.linearRampToValueAtTime(.21,t+.135);
 shape.gain.exponentialRampToValueAtTime(.045,t+.231);
 shape.gain.exponentialRampToValueAtTime(.0001,t+.335);
 b.connect(filter);filter.connect(shape);shape.connect(ac.destination);b.start(t);b.stop(t+.34);
}

// A glassy upward sparkle moving with the winning card, then a soft landing bell.
export function magicFlightCue(seconds){
 if(!initAudio())return;
 const ac=audioCtx,start=ac.currentTime+.012,gain=ac.createGain();
 const voices=[];let remaining=0,cancelled=false;
 gain.gain.value=.78;gain.connect(ac.destination);
 const bell=(midi,where,level,tail)=>{
  const at=start+where*seconds,end=at+tail,root=440*2**((midi-69)/12);
  for(const [ratio,mix] of [[1,1],[2.013,.29]]){
   const o=ac.createOscillator(),e=ac.createGain();
   o.type='sine';o.frequency.value=root*ratio;
   e.gain.setValueAtTime(.0001,at);
   e.gain.linearRampToValueAtTime(level*mix,at+.013);
   e.gain.exponentialRampToValueAtTime(.0001,end);
   o.connect(e);e.connect(gain);remaining++;
   o.onended=()=>{o.disconnect();e.disconnect();if(--remaining===0)gain.disconnect();};
   o.start(at);o.stop(end+.004);voices.push(o);
  }
 };
 for(const [note,where] of [[72,0],[79,.15],[84,.28],[88,.42],[91,.57],[96,.68]])bell(note,where,.16,.15);
 bell(79,.91,.20,.16);bell(84,.91,.13,.16);bell(91,.95,.08,.14);
 return ()=>{
  if(cancelled)return;cancelled=true;const now=ac.currentTime;
  gain.gain.setTargetAtTime(.0001,now,.012);
  for(const o of voices){try{o.stop(now+.045);}catch{}}
 };
}
