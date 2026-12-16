'use strict';
/* The local opponent plans against the same walls, trail and steering as a human. */
window.MultiFastSolo=(()=>{
 const levels=Object.freeze({
  easy:{label:'Fácil',reaction:235,horizon:720,margin:430,noise:260,delay:2800,jitter:1050,accuracy:.48},
  normal:{label:'Normal',reaction:145,horizon:1050,margin:485,noise:125,delay:1900,jitter:1200,accuracy:.72},
  hard:{label:'Difícil',reaction:80,horizon:1400,margin:530,noise:45,delay:1230,jitter:850,accuracy:.92},
  ghost:{label:'Máquina Fantasma',reaction:58,horizon:1780,margin:760,noise:12,delay:1060,jitter:480,accuracy:.95,lookAhead:true}
 });
 function setup(p){p.cpuNext=0;p.cpuTurnAt=0;p.cpuQuestion=null;p.cpuReply=0;}
 function plan(p,t,level,env){
  const step=45,travel=env.speedOf(p),turns=[];
  const preview=(d,horizon=level.horizon,start=p,offset=0)=>{
   const time=t+offset;
   const q={...start,steer:start.steer?{...start.steer}:null};
   if(d!==null){
    const vector=env.dir[d];
    if(env.snap)q.snapHeading=Math.atan2(vector[1],vector[0]);
    else q.steer={direction:d,begins:time,minUntil:time+46,released:false};
   }
   for(let ms=step;ms<=horizon;ms+=step){
    const move=env.moveStep(q,time+ms,step);
    if(move.bx<.02||move.by<.02||move.bx>env.w-1-.02||move.by>env.h-1-.02||env.hitTrack(move))return {safe:ms-step,p:q};
    if(ms+offset<=250&&env.rivals.some(r=>r.alive&&Math.hypot(r.x-move.bx,r.y-move.by)<.83+travel*ms*.2))return {safe:ms-step,p:q};
    Object.assign(q,{x:move.bx,y:move.by,heading:move.heading,distance:move.distance});
   }
   return {safe:horizon,p:q};
  };
  const directions=q=>env.dir.slice(0,4).flatMap(([dx,dy],d)=>{
   const a=Math.abs(env.angleDelta(q.heading,Math.atan2(dy,dx)));
   return a>=.37&&a<=2.42&&(!env.snap||Math.abs(a-Math.PI/2)<=.00001)?[d]:[];
  });
  const straight=preview(null);
  if(level.lookAhead){
   // Look past the next corner. Prefer routes with a second safe option instead of blind alleys.
   if(straight.safe>=1370&&p.x>3&&p.x<env.w-4&&p.y>3&&p.y<env.h-4)return;
   const routes=[null,...directions(p)].map(d=>{
    const lead=preview(d,675);
    if(lead.safe<225)return {d,score:lead.safe-800,safe:lead.safe};
    const exits=[null,...directions(lead.p)].map(dir=>preview(dir,900,lead.p,lead.safe).safe).sort((a,b)=>b-a);
    const room=Math.min(lead.p.x,env.w-1-lead.p.x,lead.p.y,env.h-1-lead.p.y);
    return {d,safe:lead.safe,score:lead.safe+.78*(exits[0]||0)+.26*(exits[1]||0)+Math.max(0,room)*8+Math.random()*level.noise};
   }).sort((a,b)=>b.score-a.score);
   const stay=routes.find(r=>r.d===null),pick=routes[0];
   if(pick.d!==null&&pick.safe>=180&&(straight.safe<level.margin||pick.score>stay.score+245)&&
       (straight.safe<450||t-p.cpuTurnAt>280)){env.turn(pick.d);p.cpuTurnAt=t;}
   return;
  }
  if(straight.safe>=level.margin&&(t-p.cpuTurnAt<950||Math.random()>.17))return;
  for(const d of directions(p)){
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
