// Play decoded audio on the same user-unlocked context as the game cues.
// Separate HTML audio elements can be blocked at the end of a round on iOS.
export function victoryAudio(media, getContext) {
 let buffer, loading, source, startedAt=0, revision=0;
 function prepare(){
  const ctx=getContext();
  if(!ctx)return Promise.resolve(null);
  if(!loading)loading=fetch(media.currentSrc||media.src).then(r=>{
   if(!r.ok)throw Error('Fanfare unavailable');
   return r.arrayBuffer();
  }).then(data=>new Promise((resolve,reject)=>ctx.decodeAudioData(data,resolve,reject)))
   .then(decoded=>buffer=decoded,()=>{loading=null;return null;});
  return loading;
 }
 function stop(){
  revision++;
  if(source){try{source.stop();}catch{}source=null;}
  media.pause();
  try{media.currentTime=0;}catch{}
 }
 function play(manual=false){
  stop();
  const id=revision;
  const fromMedia=()=>{if(id===revision){try{media.play()?.catch(()=>{});}catch{}}};
  const fromBuffer=(decoded)=>{
   if(id!==revision)return;
   const ctx=getContext();
   if(!decoded||ctx?.state!=='running'){fromMedia();return;}
   try{
    const node=ctx.createBufferSource(), gain=ctx.createGain();
    node.buffer=decoded;gain.gain.value=.82;node.connect(gain);gain.connect(ctx.destination);
    node.onended=()=>{node.disconnect();gain.disconnect();if(source===node)source=null;};
    startedAt=ctx.currentTime;node.start(startedAt);source=node;
   }catch{fromMedia();}
  };
  if(buffer)fromBuffer(buffer);
  else if(manual){prepare();fromMedia();}
  else prepare().then(fromBuffer);
 }
 function elapsed(){
  if(!source)return media.paused?0:media.currentTime;
  const ctx=getContext();
  const output=ctx.getOutputTimestamp?.().contextTime;
  const now=output>0?output:ctx.currentTime;
  return Math.max(0,now-startedAt);
 }
 return {prepare,play,stop,elapsed};
}
