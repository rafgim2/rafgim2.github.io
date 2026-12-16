'use strict';
/* The local opponent plans against the same walls, trail and steering as a human. */
window.MultiFastSolo=(()=>{
 const levels=Object.freeze({
  easy:{label:'Fácil',reaction:235,horizon:720,margin:430,noise:260,delay:2800,jitter:1050,accuracy:.48},
  normal:{label:'Normal',reaction:145,horizon:1050,margin:485,noise:125,delay:1900,jitter:1200,accuracy:.72},
  hard:{label:'Difícil',reaction:80,horizon:1400,margin:530,noise:45,delay:1230,jitter:850,accuracy:.92}
 });
 function setup(p){p.cpuNext=0;p.cpuTurnAt=0;p.cpuQuestion=null;p.cpuReply=0;}
 function plan(p,t,level,env){
  const step=45,travel=env.speedOf(p),turns=[];
  const preview=(d,horizon=level.horizon,start=p)=>{
   const q={...start,steer:start.steer?{...start.steer}:null};
   if(d!==null){
    const vector=env.dir[d];
    if(env.snap)q.snapHeading=Math.atan2(vector[1],vector[0]);
    else q.steer={direction:d,begins:t,minUntil:t+46,released:false};
   }
   for(let ms=step;ms<=horizon;ms+=step){
    const move=env.moveStep(q,t+ms,step);
    if(move.bx<.02||move.by<.02||move.bx>env.w-1-.02||move.by>env.h-1-.02||env.hitTrack(move))return {safe:ms-step,p:q};
    if(ms<=250&&env.rivals.some(r=>r.alive&&Math.hypot(r.x-move.bx,r.y-move.by)<.83+travel*ms*.2))return {safe:ms-step,p:q};
    Object.assign(q,{x:move.bx,y:move.by,heading:move.heading,distance:move.distance});
   }
   return {safe:horizon,p:q};
  };
  const straight=preview(null);
  if(straight.safe>=level.margin&&(t-p.cpuTurnAt<950||Math.random()>.17))return;
  for(let d=0;d<4;d++){
   const [dx,dy]=env.dir[d],a=Math.abs(env.angleDelta(p.heading,Math.atan2(dy,dx)));
   if(a<.37||a>2.42||(env.snap&&Math.abs(a-Math.PI/2)>.00001))continue;
   const candidate=preview(d),q=candidate.p;
   const center=Math.min(q.x,env.w-1-q.x,q.y,env.h-1-q.y);
   const variability=Math.random()*level.noise;
   turns.push({d,safe:candidate.safe,score:candidate.safe+Math.max(0,center)*6+variability});
  }
  turns.sort((a,b)=>b.score-a.score);
  const choice=turns.find(c=>c.safe>=step*3&&c.safe>straight.safe-((straight.safe>=level.margin)?level.noise:0));
  if(choice){env.turn(choice.d);p.cpuTurnAt=t;}
 }
 function tick(p,t,question,key,env){
  if(!p?.alive)return;
  const level=levels[key]||levels.easy;
  if(question?.stage==='open'&&!question.attempts.has(p.id)){
   if(p.cpuQuestion!==question){
    p.cpuQuestion=question;p.cpuReply=t+level.delay+Math.random()*level.jitter;
   }
   if(t>=p.cpuReply)env.answer(Math.random()<level.accuracy?question.match:!question.match);
  }
  if(t<p.cpuNext)return;
  p.cpuNext=t+level.reaction;
  plan(p,t,level,env);
 }
 return Object.freeze({levels,setup,tick});
})();
