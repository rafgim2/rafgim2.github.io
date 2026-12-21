"use strict";
const Rebound=(()=>{
  const W=300,H=460,INSET=13,LAUNCH_Y=119,MIN_Y=310,MAX_Y=435,TARGET_RADIUS=32,EPS=1e-5;
  const minX=INSET+10,maxX=W-minX,minY=24;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const len=(x,y)=>Math.hypot(x,y);
  const dist=(a,b)=>len(a.x-b.x,a.y-b.y);
  const point=(x,y)=>({x,y});
  const direction=(a,b)=>{const x=b.x-a.x,y=b.y-a.y,n=len(x,y);return point(x/n,y/n);};
  function rayCircle(o,v,c,r){
    const dx=c.x-o.x,dy=c.y-o.y,d=dx*v.x+dy*v.y;
    const discriminant=r*r-(dx*dx+dy*dy-d*d);
    if(discriminant<0)return Infinity;
    const t=d-Math.sqrt(discriminant);
    return t>EPS?t:Infinity;
  }
  function rayRamp(o,v,line){
    const {a,dx,dy}=line, determinant=v.x*dy-v.y*dx;
    if(Math.abs(determinant)<EPS)return Infinity;
    const rx=a.x-o.x,ry=a.y-o.y;
    const t=(rx*dy-ry*dx)/determinant, ratio=(rx*v.y-ry*v.x)/determinant;
    // Both faces reflect, but ignore the contact we are just leaving.
    return t>EPS&&ratio>=-EPS&&ratio<=1+EPS?t:Infinity;
  }
  function reflect(v,{tx,ty}){
    const dot=v.x*tx+v.y*ty;
    return point(2*dot*tx-v.x,2*dot*ty-v.y);
  }
  const incomingX=(launchX,angle,y)=>launchX+Math.tan(angle*Math.PI/180)*(y-LAUNCH_Y);
  const inward=(p,v,maxY)=>(p.x>minX+EPS||v.x>=-EPS)&&(p.x<maxX-EPS||v.x<=EPS)&&(p.y>minY+EPS||v.y>=-EPS)&&(p.y<maxY-EPS||v.y<=EPS);
  const drawBounds=(height=H)=>{const extra=Math.max(0,height-H);return {min:MIN_Y+Math.round(extra*.89),max:MAX_Y+extra};};
  function obstacleLayout(seed,height=H){
    // Identical per-round lanes, proportional vertical positions on every viewport.
    let state=17;
    for(const c of String(seed))state=(Math.imul(state,41)+c.charCodeAt(0))>>>0;
    const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
    const side=random()<.5?1:-1, span=drawBounds(height).min-148;
    return [.27+random()*.13,.60+random()*.11].map((fraction,i)=>{
      const x=58+random()*9, r=16+random()*2;
      return {x:(i===0?side:-side)===1?x:W-x,y:143+fraction*span,r,collisionRadius:r+8};
    });
  }
  const dot=(a,b)=>a.x*b.x+a.y*b.y;
  function clearOfBumpers(p,v,t,obstacles,departing){
    if(departing&&dot(v,{x:p.x-departing.x,y:p.y-departing.y})<-EPS)return false;
    return obstacles.every(c=>c===departing||rayCircle(p,v,c,c.collisionRadius)>t+EPS);
  }
  function steering(o,heading,ramp,targets,maxY,extra,obstacles,departing=null){
    // Loop assistance is applied only at a physical rail or bumper contact.
    // Its visibility graph cannot pass through a ramp or a bumper.
    function direct(p){
      return targets.flatMap(c=>{
        const v=direction(p,c), hit=rayCircle(p,v,c,TARGET_RADIUS);
        return hit<Infinity&&rayRamp(p,v,ramp)>hit+EPS&&clearOfBumpers(p,v,hit,obstacles,p===o?departing:null)?[{v}]:[];
      });
    }
    const turn=(a,b)=>a.x*b.x+a.y*b.y;
    const best=items=>items.reduce((a,b)=>!a||turn(b.v,heading)>turn(a.v,heading)+EPS?b:a,null);
    const clear=direct(o);if(clear.length)return best(clear);
    const xs=[minX,(2*minX+maxX)/3,(minX+2*maxX)/3,maxX];
    const bounds=drawBounds(H+extra);
    const ys=[minY,bounds.min-20,bounds.min+12,bounds.max-12,...obstacles.flatMap(c=>[c.y-c.collisionRadius-6,c.y+c.collisionRadius+6]),maxY];
    const rails=[...xs.flatMap(x=>[point(x,minY),point(x,maxY)]),...ys.slice(1,-1).flatMap(y=>[point(minX,y),point(maxX,y)])]
      .filter(p=>dist(p,o)>1&&Math.abs((p.x-ramp.a.x)*ramp.dy-(p.y-ramp.a.y)*ramp.dx)>.1);
    function edgeBetween(p,q){
      const t=dist(p,q);if(t<EPS)return null;
      const v=direction(p,q);return rayRamp(p,v,ramp)>t+EPS&&clearOfBumpers(p,v,t,obstacles,p===o?departing:null)?{v,t}:null;
    }
    const levels=new Map(rails.filter(p=>direct(p).length).map(p=>[p,0]));
    for(let i=0;i<rails.length&&levels.size;i++){
      const exits=rails.filter(p=>levels.get(p)===i);
      const accessible=exits.flatMap(p=>{const edge=edgeBetween(o,p);return edge?[{...edge,waypoint:p}]:[];});
      if(accessible.length)return best(accessible);
      for(const p of rails)if(!levels.has(p)&&exits.some(q=>edgeBetween(p,q)))levels.set(p,i+1);
    }
    return null;
  }
  function launchPath(line,launchX,targets,angle=0,height=H,obstacles=[]){
    const extra=Math.max(0,height-H),maxY=H+extra-minY;
    const bounds=drawBounds(height);
    if(!line)return null;
    const {a,b}=line, dx=b.x-a.x,dy=b.y-a.y,length=len(dx,dy);
    if(length<29)return null;
    const ramp={a,dx,dy,tx:dx/length,ty:dy/length};
    const r=angle*Math.PI/180, incoming=point(Math.sin(r),Math.cos(r));
    if(Math.abs(incoming.x*dy-incoming.y*dx)<.14*length)return null;
    const start=point(launchX,LAUNCH_Y), along=rayRamp(start,incoming,ramp);
    const x=launchX+incoming.x*along,y=LAUNCH_Y+incoming.y*along;
    if(!Number.isFinite(along)||y<bounds.min||y>bounds.max||x<minX||x>maxX||!clearOfBumpers(start,incoming,along,obstacles,null))return null;
    const nodes=[start,{x,y,event:"ramp"}];
    let o=nodes[1], v=reflect(incoming,ramp), travel=along, waypoint=null;
    // If the launch catches the rail and ramp at once, back into the same free region.
    if(!inward(o,v,maxY))v=point(-incoming.x,-incoming.y);
    for(let i=0;i<26;i++){
      const side=v.x<-EPS?(minX-o.x)/v.x:v.x>EPS?(maxX-o.x)/v.x:Infinity;
      const end=v.y<-EPS?(minY-o.y)/v.y:v.y>EPS?(maxY-o.y)/v.y:Infinity;
      const bank=Math.min(side,end);
      const guide=waypoint?dist(o,waypoint):Infinity;
      const rampT=rayRamp(o,v,ramp);
      let t=Math.min(bank,guide,rampT),hit=-1,bumper=-1;
      for(let j=0;j<obstacles.length;j++){
        const c=obstacles[j], d=rayCircle(o,v,c,c.collisionRadius);
        if(d<t){t=d;bumper=j;}
      }
      for(let j=0;j<targets.length;j++){
        const d=rayCircle(o,v,targets[j],TARGET_RADIUS);
        if(d<=t){t=d;hit=j;}
      }
      if(!Number.isFinite(t))break;
      o=point(clamp(o.x+v.x*t,minX,maxX),clamp(o.y+v.y*t,minY,maxY));
      travel+=t;
      if(hit>=0){nodes.push(o);return {nodes,hit};}
      waypoint=null;
      if(rampT<=t+EPS){
        const previous=v;v=reflect(v,ramp);
        if(!inward(o,v,maxY))v=point(-previous.x,-previous.y);
        nodes.push({...o,event:"ramp"});continue;
      }
      if(bumper>=0&&rampT>t+EPS){
        const c=obstacles[bumper], normal=direction(c,o), projection=dot(v,normal);
        const vx=v.x-2*projection*normal.x, vy=v.y-2*projection*normal.y, speed=len(vx,vy);
        v=point(vx/speed,vy/speed);
        // The circular normal reflects naturally; only a genuine loop gets a safe nudge on impact.
        const rescue=targets.length&&(travel>=1650+2.6*extra||i>=7)?steering(o,v,ramp,targets,maxY,extra,obstacles,c):null;
        if(rescue){v=rescue.v;waypoint=rescue.waypoint??null;}
        nodes.push({...o,event:"obstacle",obstacle:bumper});continue;
      }
      if(Math.abs(t-side)<EPS)v.x=-v.x;
      if(Math.abs(t-end)<EPS)v.y=-v.y;
      const rescue=targets.length&&(travel>=1650+2.6*extra||i>=7)?steering(o,v,ramp,targets,maxY,extra,obstacles):null;
      if(rescue){v=rescue.v;waypoint=rescue.waypoint??null;}
      if(t>EPS)nodes.push({...o,event:rescue?"spring":"wall"});
    }
    return {nodes,hit:-1};
  }

  function layoutPath(nodes){let distance=0;return nodes.map((p,i)=>{if(i)distance+=dist(p,nodes[i-1]);return {...p,d:distance};});}
  function positionAt(nodes,d){
    for(let i=1;i<nodes.length;i++)if(d<=nodes[i].d){
      const a=nodes[i-1],b=nodes[i], t=(d-a.d)/(b.d-a.d||1);
      return point(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
    }
    return nodes.at(-1);
  }
  return {W,H,INSET,LAUNCH_Y,MIN_Y,MAX_Y,TARGET_RADIUS,clamp,incomingX,drawBounds,obstacleLayout,launchPath,layoutPath,positionAt};
})();
if(typeof module!=="undefined")module.exports=Rebound;
