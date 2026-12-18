'use strict';
window.MultiFastReplay=(()=>{
 const $=s=>document.querySelector(s),span=2400;
 const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const closeAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 let tape=[],last=-Infinity,seq=0;
 function reset(){tape=[];last=-Infinity;}
 function capture(t,riders,force=false){
  if(!force&&t-last<31)return;last=t;
  tape.push({t,bikes:riders.map(p=>({id:p.id,name:p.name,c:p.color,x:p.x,y:p.y,h:p.heading,live:p.alive,trail:p.trail.slice()}))});
  while(tape.length>3&&(tape[1].t<t-span||tape.length>85))tape.shift();
 }
 function cut(t,impacts){
  const hit=impacts.at(-1);
  if(!hit||t-hit.at>320||tape.length<5)return null;
  const start=Math.max(tape[0].t,t-1500);
  return {frames:tape.slice(),from:start,to:t,impact:{x:hit.x,y:hit.y,c:hit.color||'#ffba8a'}};
 }
 function stage(canvas,data,ms){
  const c=canvas.getContext('2d'), skin=canvas.getBoundingClientRect();
  const W=skin.width,H=skin.height;if(!W||!H)return;
  const dpr=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);}
  c.setTransform(dpr,0,0,dpr,0,0);
  const dur=2200, k=clamp(ms/1700,0,1),t=mix(data.from,data.to,k);
  let i=data.frames.findIndex(f=>f.t>=t);if(i<1)i=1;
  const before=data.frames[i-1],after=data.frames[i],f=clamp((t-before.t)/Math.max(1,after.t-before.t),0,1);
  const bikes=before.bikes.map((p,j)=>{const q=after.bikes[j]||p;return {...p,x:mix(p.x,q.x,f),y:mix(p.y,q.y,f),h:p.h+closeAngle(p.h,q.h)*f,live:ms>=1700?q.live:p.live,trail:f>=.99?q.trail:p.trail};});
  const ix=data.impact.x,iy=data.impact.y;
  const sceneBikes=data.frames.at(-1).bikes;
  const near=sceneBikes.filter(p=>Math.hypot(p.x-ix,p.y-iy)<9);
  let tx=ix,ty=iy;
  if(near.length){tx=(ix+near.reduce((v,p)=>v+p.x,0))/(near.length+1);ty=(iy+near.reduce((v,p)=>v+p.y,0))/(near.length+1);}
  const focus=bikes.filter(p=>p.live&&Math.hypot(p.x-tx,p.y-ty)<13);
  const avg=focus.length?focus.reduce((a,p)=>[a[0]+p.x/focus.length,a[1]+p.y/focus.length],[0,0]):[tx,ty];
  const cx=mix(avg[0],tx,.72),cy=mix(avg[1],ty,.72);
  const yaw=.45+.28*clamp(ms/dur,0,1),co=Math.cos(yaw),si=Math.sin(yaw);
  const scale=Math.min(W/30,H/15)*(1+.12*k);
  function project(x,y,z=0){
   const dx=x-cx,dy=y-cy, a=dx*co-dy*si, b=dx*si+dy*co, p=34/Math.max(13,34+b*.62-z*.25);
   return [W*.5+a*p*scale,H*.59+(b*.52-z*.90)*p*scale,b,p];
  }
  function poly(ps,fill,stroke,width=1,glow=0){
   c.beginPath();ps.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));if(fill){c.closePath();c.fillStyle=fill;c.fill();}
   if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.shadowColor=stroke;c.shadowBlur=glow;c.stroke();c.shadowBlur=0;}
  }
  let bg=c.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,'#07091c');bg.addColorStop(.58,'#10173a');bg.addColorStop(1,'#060d20');c.fillStyle=bg;c.fillRect(0,0,W,H);
  const rx=Math.round(cx),ry=Math.round(cy),grid=18;
  for(let n=-grid;n<=grid;n++){
   const tone=n%4===0?'#62c9ff36':'#5476bc24';
   poly([project(rx+n,ry-grid),project(rx+n,ry+grid)],null,tone);
   poly([project(rx-grid,ry+n),project(rx+grid,ry+n)],null,tone);
  }
  const limits=data.limits;
  if(limits){
   const [w,h]=limits, x0=clamp(cx-17,0,w), x1=clamp(cx+17,0,w), y0=clamp(cy-17,0,h),y1=clamp(cy+17,0,h);
   for(const x of [0,w])if(Math.abs(x-cx)<15)poly([project(x,y0,.03),project(x,y1,.03)],null,'#94baff90',2,5);
   for(const y of [0,h])if(Math.abs(y-cy)<15)poly([project(x0,y,.03),project(x1,y,.03)],null,'#94baff90',2,5);
  }
  const order=[], labels=[];
  for(const p of bikes){
   const path=[...p.trail,[p.x,p.y]];
   for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j];let x=b[0]-a[0],y=b[1]-a[1],dist=Math.hypot(x,y);
    if(dist<.012)continue;
    const steps=Math.ceil(dist/2);
    for(let n=0;n<steps;n++){
     let x1=a[0]+x*n/steps,y1=a[1]+y*n/steps,x2=a[0]+x*(n+1)/steps,y2=a[1]+y*(n+1)/steps;
     if(Math.abs((x1+x2)/2-cx)>17||Math.abs((y1+y2)/2-cy)>17)continue;
     order.push({depth:project((x1+x2)/2,(y1+y2)/2)[2],draw:()=>{
      const v=.57;const at=project(x1,y1,v),bt=project(x2,y2,v),floor=[project(x1,y1),project(x2,y2)];
      poly([...floor,bt,at],p.c+'42');poly(floor,null,p.c+'65',1);poly([at,bt],null,p.c,1.35,6);
     }});
    }
   }
   if(!p.live||Math.hypot(p.x-cx,p.y-cy)>23)continue;
   const ch=Math.cos(p.h),sh=Math.sin(p.h);
   const v=(x,y,z)=>project(p.x+x*ch-y*sh,p.y+x*sh+y*ch,z);
   order.push({depth:project(p.x,p.y)[2]-.1,draw:()=>{
    // Real 3D geometry, projected as a shaded low-poly light bike.
    for(const x of [-.68,.73]){
     const wheel=Array.from({length:16},(_,n)=>v(x+.36*Math.cos(n*Math.PI/8),.05,.39+.36*Math.sin(n*Math.PI/8)));
     poly(wheel,'#080e20',p.c,2.1,8);
     poly(Array.from({length:12},(_,n)=>v(x+.17*Math.cos(n*Math.PI/6),.07,.39+.17*Math.sin(n*Math.PI/6))),'#112539',p.c+'a0',1);
    }
    const a=v(-.93,-.33,.55),b=v(.94,-.24,.51),d=v(.94,.24,.51),e=v(-.93,.33,.55),f=v(-.44,0,1.02),g=v(.38,0,.91);
    poly([e,d,g,f],'#10243b',p.c,1.4,6);poly([a,b,g,f],'#264660',p.c,1.2,5);
    poly([a,e,f],'#13273d',p.c,1.1);poly([b,d,g],p.c,'#e6ffff',1,5);
    poly([f,g],null,'#e3fcff',1.8);
   }});
   labels.push({p,anchor:v(0,0,1.03)});
  }
  order.sort((a,b)=>b.depth-a.depth).forEach(o=>o.draw());
  if(ms>=1700){
   const a=clamp((ms-1700)/490,0,1),p=project(ix,iy,.43),r=(.35+2.35*a)*scale*p[3];
   c.save();c.globalAlpha=(1-a)*.95;
   const flash=c.createRadialGradient(p[0],p[1],0,p[0],p[1],Math.max(1,r));
   flash.addColorStop(0,'#fff9e9');flash.addColorStop(.22,'#ffb765');flash.addColorStop(1,'#ff5e0000');c.fillStyle=flash;c.fillRect(p[0]-r,p[1]-r,r*2,r*2);
   c.beginPath();c.ellipse(p[0],p[1]+.3*scale,r*.8,r*.34,0,0,Math.PI*2);c.strokeStyle='#ffcb99';c.lineWidth=2;c.stroke();
   for(let j=0;j<20;j++){
    const angle=j*2.39996, power=.6+((j*13)%17)/13, dst=(a*.94+.06)*2.1*power;
    const u=project(ix+Math.cos(angle)*dst,iy+Math.sin(angle)*dst,.18+a*((j%5)+2)*.34);
    poly([p,u],null,j%4===0?'#ffffff':data.impact.c,1.6,4);
   }c.restore();
  }
  const dark=c.createLinearGradient(0,0,0,H);
  dark.addColorStop(0,'#03061285');dark.addColorStop(.26,'#03061200');dark.addColorStop(.78,'#03061200');dark.addColorStop(1,'#030612c2');c.fillStyle=dark;c.fillRect(0,0,W,H);
  const placed=[];
  c.font='800 '+(W<400?12:14)+'px system-ui';c.textAlign='center';c.textBaseline='middle';
  labels.sort((a,b)=>a.anchor[1]-b.anchor[1]).forEach(({p,anchor})=>{
   const name=Array.from(p.name).slice(0,20).join(''), width=Math.min(c.measureText(name).width+18,W*.62);
   const x=clamp(anchor[0],width/2+5,W-width/2-5);
   let y=clamp(anchor[1]-13,40,H-39);
   while(placed.some(q=>Math.abs(q.x-x)<(q.w+width)/2+4&&Math.abs(q.y-y)<25)&&y>52)y-=25;
   placed.push({x,y,w:width});
   poly([[anchor[0],anchor[1]],[x,y+11]],null,p.c+'c0',1);
   c.beginPath();c.roundRect(x-width/2,y-10,width,21,6);c.fillStyle='#061025f2';c.fill();c.strokeStyle=p.c;c.lineWidth=1;c.stroke();
   c.fillStyle=p.c;c.fillText(name,x,y+.5,width-12);
  });
 }
 function show(el,data){
  if(!el||!data)return;
  const canvas=el.querySelector('canvas'),now=performance.now(),id=++seq;el.hidden=false;
  function paint(t){
   if(id!==seq||!el.isConnected||el.hidden||!el.closest('dialog')?.open)return;
   stage(canvas,data,t-now);if(t-now<2300)requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
 }
 function close(){seq++;document.querySelectorAll('.rp-replay').forEach(el=>{el.hidden=true;});}
 function sample(names){
  const c=['#50fce6','#ff72bf'],n=names||['Luna','Hugo'],arr=[];
  for(let j=0;j<=54;j++){
   const k=j/54, x=mix(13.5,23,k), y=mix(15,9.1,k);
   const a={id:0,name:n[0],c:c[0],x,y:9,h:0,live:true,trail:[[8,16],[8,9],[x,9]]};
   const b={id:1,name:n[1],c:c[1],x:20,y,h:-Math.PI/2,live:j<54,trail:[[27,18],[20,18],[20,y]]};
   arr.push({t:j*28,bikes:[a,b]});
  }
  return {frames:arr,from:0,to:1512,impact:{x:20,y:9,c:c[1]},limits:[35,23]};
 }
 return {reset,capture,cut,close,show,sample};
})();
