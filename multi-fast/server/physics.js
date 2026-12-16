'use strict';
const STEP=196,STEER_RATE=Math.PI/420,W=64,H=32;
const dir=[[0,-1],[-1,0],[0,1],[1,0],[1,-1],[-1,-1],[-1,1],[1,1]];
function speedOf(p){return (1+p.speedPct/100)/STEP;}
function appendTrail(p,x,y){
 const path=p.trail,tail=path.at(-1),before=path.at(-2);
 if(before){
  const u=[tail[0]-before[0],tail[1]-before[1]],v=[x-tail[0],y-tail[1]];
  if(Math.abs(u[0]*v[1]-u[1]*v[0])<.00000005&&u[0]*v[0]+u[1]*v[1]>0){path[path.length-1]=[x,y];return;}
 }
 path.push([x,y]);
}
function angleDelta(from,to){
 return Math.atan2(Math.sin(to-from),Math.cos(to-from));
}
function moveStep(p,t,dt){
 if(p.snapHeading!==null){p.heading=p.snapHeading;p.snapHeading=null;}
 let change=0;const steer=p.steer;
 if(steer){
  const end=steer.released?Math.min(t,steer.minUntil):t;
  const elapsed=Math.max(0,end-Math.max(t-dt,steer.begins));
  const [dx,dy]=dir[steer.direction],target=Math.atan2(dy,dx);
  const raw=angleDelta(p.heading,target);
  const difference=Math.abs(Math.abs(raw)-Math.PI)<1e-8?Math.PI:raw;
  const limit=elapsed*STEER_RATE;
  change=Math.max(-limit,Math.min(limit,difference));
  if(steer.released&&t>=steer.minUntil)p.steer=null;
 }
 const midpoint=p.heading+change/2,length=speedOf(p)*dt;
 return {p,ax:p.x,ay:p.y,bx:p.x+Math.cos(midpoint)*length,by:p.y+Math.sin(midpoint)*length,
         heading:angleDelta(0,p.heading+change),distance:p.distance+length};
}
const BIN=1.5,TRAIL_HIT2=.27**2,HEAD_HIT2=.50**2;
function visitBins(seg,margin,fn){
 const x0=Math.floor((Math.min(seg.ax,seg.bx)-margin)/BIN),x1=Math.floor((Math.max(seg.ax,seg.bx)+margin)/BIN);
 const y0=Math.floor((Math.min(seg.ay,seg.by)-margin)/BIN),y1=Math.floor((Math.max(seg.ay,seg.by)+margin)/BIN);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(fn((y+1)*128+x+1))return true;
 return false;
}
function addTrack(room,seg){
 const rec={ax:seg.ax,ay:seg.ay,bx:seg.bx,by:seg.by,id:seg.p.id,distance:seg.distance,stamp:0};
 visitBins(rec,0,k=>{if(!room.tracks.has(k))room.tracks.set(k,[]);room.tracks.get(k).push(rec);return false;});
}
function pointDist2(px,py,seg){
 const dx=seg.bx-seg.ax,dy=seg.by-seg.ay,l2=dx*dx+dy*dy;
 const f=l2?Math.max(0,Math.min(1,((px-seg.ax)*dx+(py-seg.ay)*dy)/l2)):0;
 return (px-seg.ax-f*dx)**2+(py-seg.ay-f*dy)**2;
}
function segmentDist2(a,b){
 const ux=a.bx-a.ax,uy=a.by-a.ay,vx=b.bx-b.ax,vy=b.by-b.ay;
 const det=ux*vy-uy*vx;
 if(Math.abs(det)>1e-10){
  const wx=b.ax-a.ax,wy=b.ay-a.ay;
  const u=(wx*vy-wy*vx)/det,v=(wx*uy-wy*ux)/det;
  if(u>=0&&u<=1&&v>=0&&v<=1)return 0;
 }
 return Math.min(pointDist2(a.ax,a.ay,b),pointDist2(a.bx,a.by,b),pointDist2(b.ax,b.ay,a),pointDist2(b.bx,b.by,a));
}
function hitTrack(room,move){
 const stamp=++room.stamp;
 return visitBins(move,.27,key=>{
  const list=room.tracks.get(key);if(!list)return false;
  for(const seg of list){
   if(seg.stamp===stamp)continue;seg.stamp=stamp;
   if(seg.id===move.p.id&&move.distance-seg.distance<.88)continue;
   if(segmentDist2(move,seg)<TRAIL_HIT2)return true;
  }
  return false;
 });
}

function step(room,t,dt){
 const moves=room.riders.filter(p=>p.alive).map(p=>moveStep(p,t,dt));
 for(const m of moves)m.crash=m.bx<-.10||m.bx>W-1+.10||m.by<-.10||m.by>H-1+.10||moves.some(o=>o!==m&&segmentDist2(m,o)<HEAD_HIT2)||hitTrack(room,m);
 const crashed=[];
 for(const m of moves){
  const p=m.p;
  if(m.crash){p.alive=false;p.steer=null;crashed.push(p.id);}
  else{addTrack(room,m);appendTrail(p,m.bx,m.by);p.x=m.bx;p.y=m.by;p.heading=m.heading;p.distance=m.distance;}
 }
 return crashed;
}
module.exports={step,angleDelta,dir,W,H};
