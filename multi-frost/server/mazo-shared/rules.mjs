import {NOTE_LIST,BASS_NOTE_LIST} from './notes.mjs';
export const random=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
export const pick=arr=>arr[random(0,arr.length-1)];
export function notesFor(o){
 const ns=o.clef==='bass'?BASS_NOTE_LIST:NOTE_LIST;
 return ns.filter(n=>o.level==='chromatic'?o.pitches.includes(n.id):!n.acc&&(o.level==='octave'||n.midi<=ns[0].midi+7));
}
export function question(o,truth,prev=''){
 if(o.mode==='music'){
  const ns=notesFor(o);const same=ns.filter(x=>x.id!==prev);const note=pick(same.length?same:ns);const answer=truth?note:pick(ns.filter(n=>n.midi!==note.midi));
  return {truth,note,answer,key:note.id};
 }
 let a,b,op,correct,key;
 for(let tries=0;tries<15;tries++){
  if(o.mode==='tables'){a=random(o.tables==='low'?2:o.tables==='high'?6:1,o.tables==='low'?5:10);b=random(1,10);op='×';correct=a*b;}
  else{const max=Number(o.limit);const sum=Math.random()<.5;op=sum?'+':'−';a=random(sum?1:2,sum?max-1:max);b=random(1,sum?max-a:a);correct=sum?a+b:a-b;}
  key=[a,op,b].join('');if(key!==prev)break;
 }
 let choices=[-10,-9,-5,-3,-2,-1,1,2,3,5,9,10].map(d=>correct+d).filter(x=>x>=0&&x<=(o.mode==='tables'?100:Number(o.limit)));
 if(op==='×') choices=[...choices,...[correct-a,correct+a,correct-b,correct+b].filter(x=>x>=0&&x<=100)];
 const rhs=truth?correct:pick(choices);
 return {truth,a,b,op,correct,rhs,key};
}
export function penalty(truth,n,responders){
 if(!truth)return responders.length?[responders[0]]:[];
 if(n===2&&responders.length)return [1-responders[0]];
 const missed=Array.from({length:n},(_,i)=>i).filter(i=>!responders.includes(i));
 if(missed.length)return missed;
 return n>1?responders.slice(-1):[];
}

export function reactionComplete(truth,n,count){
 return !truth||count>=Math.max(1,n-1);
}

export function playerVerdict(phase,truth,responders,id,penalized=[]){
 const answered=responders.includes(id);
 if(phase==='react'&&!answered||phase!=='react'&&phase!=='feedback')return '';
 if(truth)return !answered||penalized.includes(id)?'late':'correct';
 return answered?'wrong':'correct';
}

const CPU={
 easy:{correct:.70,mistake:.22,lo:.58,hi:.91},
 normal:{correct:.88,mistake:.10,lo:.42,hi:.75},
 boss:{correct:.98,mistake:.025,lo:.23,hi:.45},
};
export function botReaction(level,truth,windowMs,rng=Math.random){
 const p=CPU[level]||CPU.easy;
 if(rng()>=(truth?p.correct:p.mistake))return null;
 return Math.min(windowMs-60,Math.max(260,Math.round(windowMs*(p.lo+(p.hi-p.lo)*rng()))));
}
