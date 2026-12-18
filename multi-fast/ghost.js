'use strict';
/* Read the same board a player sees. Forecast a turn and its escape, then try to cut ahead. */
window.MultiFastGhost=(()=>{
 const STEP=35,CELL=1.65;
 const segment=(ax,ay,bx,by)=>({ax,ay,bx,by});
 function gap2(a,b){
  const px=b.bx-b.ax,py=b.by-b.ay,d=px*px+py*py;
  const f=d?Math.max(0,Math.min(1,((a.bx-b.ax)*px+(a.by-b.ay)*py)/d)):0;
  return (a.bx-b.ax-f*px)**2+(a.by-b.ay-f*py)**2;
 }
 function directions(p,env){
  return env.dir.slice(0,4).flatMap(([x,y],i)=>{
   const a=Math.abs(env.angleDelta(p.heading,Math.atan2(y,x)));
   return a>=.36&&a<=2.46&&(!env.snap||Math.abs(a-Math.PI/2)<.00001)?[i]:[];
  });
 }
 function grid(env,p){
  const nx=Math.ceil(env.w/CELL),ny=Math.ceil(env.h/CELL),size=nx*ny;
  const index=(x,y)=>Math.min(nx-1,Math.max(0,Math.floor(x/CELL)))+nx*Math.min(ny-1,Math.max(0,Math.floor(y/CELL)));
  const base=new Uint8Array(size),xQ=new Int16Array(size),seen=new Uint32Array(size);
  let gen=0;
  function paint(board,ax,ay,bx,by){
   const count=Math.max(1,Math.ceil(Math.hypot(ax-bx,ay-by)/.58));
   for(let j=0;j<=count;j++)board[index(ax+(bx-ax)*j/count,ay+(by-ay)*j/count)]=1;
  }
  for(const bike of [p,...env.rivals]){
   const trail=bike.trail||[];
   for(let j=1;j<trail.length;j++)paint(base,...trail[j-1],...trail[j]);
  }
  function area(board,x,y,h){
   // Seed a little ahead of the bike, rather than in the cell occupied by its own trail.
   let start=-1;
   for(const direction of [0,.5,-.5])for(const ahead of [1.32,2.1,2.7]){
    const a=x+Math.cos(h+direction)*ahead,b=y+Math.sin(h+direction)*ahead;
    if(a<0||b<0||a>env.w-1||b>env.h-1)continue;
    const c=index(a,b);if(!board[c]&&start<0)start=c;
   }
   if(start<0&&!board[index(x,y)])start=index(x,y);
   if(start<0)return 0;
   let r=0,w=1;gen++;xQ[0]=start;seen[start]=gen;
   const visit=i=>{if(!board[i]&&seen[i]!==gen){seen[i]=gen;xQ[w++]=i;}};
   while(r<w){
    const i=xQ[r++],col=i%nx;
    if(col>0)visit(i-1);if(col+1<nx)visit(i+1);
    if(i>=nx)visit(i-nx);if(i+nx<size)visit(i+nx);
   }
   return w;
  }
  function forecast(points){
   const board=base.slice();
   for(let i=1;i<points.length;i++)paint(board,points[i-1].x,points[i-1].y,points[i].x,points[i].y);
   return board;
  }
  return {base,area,forecast,size};
 }
 function plan(p,t,env){
  const foe=env.rivals.find(q=>q.alive);
  const target=foe&&{x:foe.x,y:foe.y,h:foe.heading,speed:env.speedOf(foe),hx:Math.cos(foe.heading),hy:Math.sin(foe.heading)};
  function simulate(from,d,horizon,offset=0,past=[]){
   const q={...from,steer:from.steer?{...from.steer}:null},pts=[{x:q.x,y:q.y,ms:offset}],segments=past.slice();
   if(d!==null){
    const [dx,dy]=env.dir[d];
    if(env.snap)q.snapHeading=Math.atan2(dy,dx);
    else q.steer={direction:d,begins:t+offset,minUntil:t+offset+46,released:false};
   }
   const until=Math.floor(horizon/STEP)*STEP;
   let progressed=0;
   for(let ms=STEP;ms<=until;ms+=STEP){
    const now=offset+ms,m=env.moveStep(q,t+now,STEP);
    if(m.bx<.045||m.by<.045||m.bx>env.w-1-.045||m.by>env.h-1-.045||env.hitTrack(m))break;
    // Do not assume the rival holds its course forever; avoid an imminent projected head-on.
    if(target&&now<=640){
     const x=target.x+target.hx*target.speed*now,y=target.y+target.hy*target.speed*now;
     if(Math.hypot(x-m.bx,y-m.by)<.76)break;
    }
    if(segments.some(s=>m.distance-s.d>.95&&gap2(m,s)<.28**2))break;
    segments.push({...segment(m.ax,m.ay,m.bx,m.by),d:m.distance});
    Object.assign(q,{x:m.bx,y:m.by,heading:m.heading,distance:m.distance});
    pts.push({x:q.x,y:q.y,ms:now});progressed=ms;
   }
   return {q,pts,segments,progressed};
  }
  const opts=[null,...directions(p,env)];
  const runway=simulate(p,null,840).progressed,view=grid(env,p);
  const foeArea=target?view.area(view.base,target.x,target.y,target.h):0;
  const leadAim=target?Math.min(16,Math.max(5,1500*target.speed)):0;
  const targetX=target?Math.min(env.w-2,Math.max(1,target.x+target.hx*leadAim)):0;
  const targetY=target?Math.min(env.h-2,Math.max(1,target.y+target.hy*leadAim)):0;
  function offense(points,board,safeArea){
   if(!target||safeArea<4)return 0;
   const end=points.at(-1),start=points[0];
   let score=19*(Math.hypot(start.x-targetX,start.y-targetY)-Math.hypot(end.x-targetX,end.y-targetY));
   for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j];
    const side=(a.x-target.x)*target.hy-(a.y-target.y)*target.hx;
    const next=(b.x-target.x)*target.hy-(b.y-target.y)*target.hx;
    const front=(b.x-target.x)*target.hx+(b.y-target.y)*target.hy;
    if(side*next<=0&&front>2.6&&front<18&&front>target.speed*(b.ms+130)){score+=115;break;}
   }
   const enemy= view.area(board,target.x,target.y,target.h);
   score+=Math.min(230,2.6*Math.max(0,foeArea-enemy));
   return score;
  }
  function weight(first,second){
   const points=[...first.pts,...second.pts.slice(1)];
   const board=view.forecast(points),q=second.q,open=view.area(board,q.x,q.y,q.heading);
   const usableOpen=Math.min(open,view.size*.57);
   const ms=first.progressed+second.progressed;
   const long=ms>=915;
   return {score:ms*.77+Math.sqrt(usableOpen)*49+(long?0:-340)
          +(ms<650?-900:0)+(open<5?-430:0)+offense(points,board,open),ms};
  }
  const routes=opts.map(d=>{
   const first=simulate(p,d,420);
   if(first.progressed<210)return {d,ms:first.progressed,score:-2500+first.progressed};
   const seconds=[null,...directions(first.q,env)];
   const branches=seconds.map(k=>weight(first,simulate(first.q,k,875,first.progressed,first.segments)));
   branches.sort((a,b)=>b.score-a.score);
   return {d,ms:branches[0].ms,score:branches[0].score+Math.min(100,branches.filter(r=>r.ms>=1120).length*34)};
  }).sort((a,b)=>b.score-a.score);
  const best=routes[0],stay=routes.find(r=>r.d===null);
  if(best?.d!=null&&best.ms>=210&&(runway<480||t-p.cpuTurnAt>=125)&&
      (stay.ms<750||best.score>stay.score+42)){
   env.turn(best.d);p.cpuTurnAt=t;
  }
 }
 // The tactical planner may take risks. This final guard runs at the actual physics
 // tick and can overrule it, without changing speed, walls, or collision rules.
 function protect(p,t,dt,env){
  const first=t-dt;
  const actionList=q=>{
   if(env.snap){
    return [null,...(q.snapHeading!==null?[-2]:[]),...env.dir.slice(0,4).flatMap(([x,y],i)=>
     Math.abs(Math.abs(env.angleDelta(q.heading,Math.atan2(y,x)))-Math.PI/2)<.00001?[i]:[])];
   }
   return [null,...(q.steer&&!q.steer.released?[-1]:[]),...env.dir.flatMap(([x,y],i)=>
    q.steer?.direction!==i&&Math.abs(env.angleDelta(q.heading,Math.atan2(y,x)))>.025?[i]:[])];
  };
  function apply(q,act,at){
   if(act===null)return;
   if(act===-2){q.snapHeading=null;return;}
   if(act===-1){q.steer.released=true;return;}
   if(env.snap){const [x,y]=env.dir[act];q.snapHeading=Math.atan2(y,x);return;}
   q.steer={direction:act,token:'cpu',begins:at,minUntil:at+env.minTap,released:false};
  }
  function probe(from,act,n,depth=0,history=[]){
   const q={...from,steer:from.steer?{...from.steer}:null};
   apply(q,act,first+depth*dt);
   const path=history.slice();
   let done=0;
   for(let i=1;i<=n;i++){
    const m=env.moveStep(q,first+(depth+i)*dt,dt);
    if(!env.safe(m,depth+i===1)||path.some(s=>m.distance-s.distance>=.88&&env.trackCross(m,s)))break;
    path.push(m);
    Object.assign(q,{x:m.bx,y:m.by,heading:m.heading,distance:m.distance});done++;
   }
   return {q,depth:depth+done,done,path,act};
  }
  // Ordinarily leave the hunting planner completely in charge.
  const horizon=Math.ceil(440/dt);
  const preferred=probe(p,null,horizon);
  if(preferred.done===horizon)return;
  // Search varied checkpoints down to one tick, allowing a last-moment change
  // even when a longer movement would hit a wall. Save the exact first action.
  let beam=[{q:p,depth:0,path:[],root:null}],best={depth:preferred.done,root:null};
  for(let layer=0;layer<5;layer++){
   const choices=[];
   for(const node of beam)for(const act of actionList(node.q)){
    const maxSteps=Math.min(horizon-node.depth,act===null?14:10);
    if(maxSteps<=0)continue;
    const candidate=probe(node.q,act,maxSteps,node.depth,node.path);
    if(!candidate.done)continue;
    const root=layer===0?act:node.root;
    if(candidate.depth>best.depth)best={depth:candidate.depth,root};
    if(best.depth>=horizon){apply(p,best.root,first);return;}
    choices.push({...candidate,root});
    if(candidate.done>2&&candidate.done<maxSteps){
     const n=probe(node.q,act,Math.max(1,candidate.done>>1),node.depth,node.path);
     if(n.done)choices.push({...n,root});
    }
   }
   const seen=new Set();
   beam=choices.sort((a,b)=>b.depth-a.depth).filter(n=>{
    const key=[Math.round(n.q.x*5),Math.round(n.q.y*5),Math.round(n.q.heading*12),n.q.steer?.direction].join(',');
    if(seen.has(key))return false;
    seen.add(key);return true;
   }).slice(0,8);
   if(!beam.length)break;
  }
  apply(p,best.root,first);
 }
 return Object.freeze({plan,protect});
})();
