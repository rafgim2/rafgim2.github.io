'use strict';
window.MultiFastReplay=(()=>{
 const $=s=>document.querySelector(s),span=2400;
 const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const closeAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 let tape=[],last=-Infinity,seq=0;
 const liveStyles=new WeakMap();
 let floorLabel;
 const floorStaves=new Map();
 function staffTexture(noteY){
  if(floorStaves.has(noteY))return floorStaves.get(noteY);
  const c=document.createElement('canvas');c.width=528;c.height=272;
  const g=c.getContext('2d');g.scale(4,4);
  g.lineCap='round';g.lineJoin='round';
  g.strokeStyle='#e7f6ffa6';g.lineWidth=1.35;
  g.beginPath();for(let y=22;y<=54;y+=8){g.moveTo(6,y);g.lineTo(126,y);}g.stroke();
  g.strokeStyle='#e7f6ff';g.fillStyle='#e7f6ff';g.lineWidth=2.45;
  // Vector treble clef, independent of system music-font coverage.
  g.stroke(new Path2D('M24 49 C16 48 13 43 14 37 C15 30 23 25 29 18 C34 12 33 7 31 4 C26 8 24 15 25 22 L31 53 C32 59 29 63 24 62 C21 62 19 60 19 57 M24 45 C18 43 19 37 23 35 C28 32 34 35 35 39 C37 45 32 50 24 49'));
  g.beginPath();g.ellipse(20,57,2.6,2.1,0,0,2*Math.PI);g.fill();
  g.beginPath();if(noteY===62){g.moveTo(73,62);g.lineTo(104,62);}
  g.moveTo(94,noteY);g.lineTo(94,noteY-24);g.stroke();
  g.beginPath();g.ellipse(88,noteY,7,4.7,-.22,0,2*Math.PI);g.fill();
  floorStaves.set(noteY,c);return c;
 }
 function mathTexture(text){
  if(floorLabel?.text===text)return floorLabel;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const font='900 148px ui-monospace, monospace';
  ctx.font=font;canvas.width=Math.ceil(ctx.measureText(text).width)+32;canvas.height=164;
  ctx.font=font;ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.strokeStyle='#c9e6ff';ctx.lineWidth=2;ctx.strokeText(text,canvas.width/2,80);
  ctx.fillStyle='#e7f6ff';ctx.fillText(text,canvas.width/2,80);
  return floorLabel={text,canvas};
 }
 function reset(){tape=[];last=-Infinity;}
 function capture(t,riders,force=false){
  if(!force&&t-last<41)return;last=t;
  tape.push({t,bikes:riders.map(p=>({id:p.id,name:p.name,c:p.color,x:p.x,y:p.y,h:p.heading,live:p.alive,trail:p.trail.slice()}))});
  while(tape.length>3&&(tape[1].t<t-span||tape.length>65))tape.shift();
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
  const live=Array.isArray(data.liveBikes);
  let bikes=data.liveBikes;
  if(!live){
   const k=clamp(ms/1700,0,1),t=mix(data.from,data.to,k);
   let i=data.frames.findIndex(f=>f.t>=t);if(i<1)i=1;
   const before=data.frames[i-1],after=data.frames[i],f=clamp((t-before.t)/Math.max(1,after.t-before.t),0,1);
   bikes=before.bikes.map((p,j)=>{const q=after.bikes[j]||p;return {...p,x:mix(p.x,q.x,f),y:mix(p.y,q.y,f),h:p.h+closeAngle(p.h,q.h)*f,live:ms>=1700?q.live:p.live,trail:f>=.99?q.trail:p.trail};});
  }
  const [arenaW,arenaH]=data.limits||[64,32];
  const cx=arenaW/2,cy=arenaH/2;
  // Centred physical perspective: no roll or sideways shear. World parallels
  // converge gently in depth, and the same projection is used for every mesh.
  const pitch=Math.PI*49/180,cp=Math.cos(pitch),sp=Math.sin(pitch);
  const distance=Math.max(arenaW*1.25,arenaH*cp*4.8,24);
  const floorDepth=clamp(Math.min(arenaW,arenaH)*.045,.65,1.35);
  function camera(x,y,z=0){
   const dx=x-cx,dy=y-cy, depth=dy*cp+z*sp;
   const p=distance/Math.max(distance*.60,distance-depth);
   return [dx*p,(dy*sp-z*cp)*p,depth,p];
  }
  const compact=canvas.parentElement.id==='rp-round';
  const leftPad=compact?8:W<500?14:28,top=compact?25:live?23:70,bottom=compact?7:live?10:19;
  const corners=[camera(0,0),camera(arenaW,0),camera(0,arenaH),camera(arenaW,arenaH),camera(0,arenaH,-floorDepth),camera(arenaW,arenaH,-floorDepth)];
  const minX=Math.min(...corners.map(p=>p[0])),maxX=Math.max(...corners.map(p=>p[0]));
  const minY=Math.min(...corners.map(p=>p[1])),maxY=Math.max(...corners.map(p=>p[1]));
  const scale=Math.max(.4,Math.min((W-2*leftPad)/(maxX-minX),(H-top-bottom)/(maxY-minY)));
  const model=clamp((compact?4.8:6.7)/scale,1,1.7);
  const shiftX=W/2-(minX+maxX)*scale/2,shiftY=(top+H-bottom)/2-(minY+maxY)*scale/2;
  function project(x,y,z=0){
   const p=camera(x,y,z);
   return [shiftX+p[0]*scale,shiftY+p[1]*scale,-p[2],p[3]];
  }
  function poly(ps,fill,stroke,width=1,glow=0){
   c.beginPath();ps.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));if(fill){c.closePath();c.fillStyle=fill;c.fill();}
   if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.shadowColor=stroke;c.shadowBlur=glow;c.stroke();c.shadowBlur=0;}
  }
  let bg=c.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,'#07091c');bg.addColorStop(.58,'#10173a');bg.addColorStop(1,'#060d20');c.fillStyle=bg;c.fillRect(0,0,W,H);
  const x0=0,x1=arenaW,y0=0,y1=arenaH;
  const farLeft=project(x0,y0),farRight=project(x1,y0),nearLeft=project(x0,y1),nearRight=project(x1,y1);
  const baseLeft=project(x0,y1,-floorDepth),baseRight=project(x1,y1,-floorDepth);
  const face=c.createLinearGradient(0,nearLeft[1],0,baseLeft[1]+1);
  face.addColorStop(0,'#1c2f59');face.addColorStop(1,'#0b142d');
  poly([nearLeft,nearRight,baseRight,baseLeft],face,'#5478ad88',1);
  const deck=c.createLinearGradient(0,farLeft[1],0,nearLeft[1]);
  deck.addColorStop(0,'#112342');deck.addColorStop(1,'#1a2c51');
  poly([farLeft,farRight,nearRight,nearLeft],deck);
  for(let x=x0;x<=x1;x+=live?2:1)poly([project(x,y0),project(x,y1)],null,x%4===0?'#62c9ff36':'#5476bc24');
  for(let y=y0;y<=y1;y+=live?2:1)poly([project(x0,y),project(x1,y)],null,y%4===0?'#62c9ff36':'#5476bc24');
  for(const x of [0,arenaW])if(x>=x0&&x<=x1)poly([project(x,y0,.03),project(x,y1,.03)],null,'#94baffb0',2,5);
  for(const y of [0,arenaH])if(y>=y0&&y<=y1)poly([project(x0,y,.03),project(x1,y,.03)],null,'#94baffb0',2,5);
  if(live&&(data.math||data.noteY!=null)){
   const musical=data.noteY!=null;
   const label=musical?staffTexture(data.noteY):mathTexture(data.math).canvas;
   const maxHeight=musical?Math.min(arenaH*.55,arenaW*.64/(2.35*sp))
    :Math.min(arenaH*.36,arenaW*.76*label.height/label.width/sp);
   const width=musical?Math.min(arenaW*.64,maxHeight*sp*3.1):maxHeight*sp*label.width/label.height;
   const y=cy+arenaH*.015-maxHeight/2;
   // Project scanlines onto the same plane as the deck, then paint all bikes
   // and trails over the lettering so no obstacle is masked by the question.
   c.save();c.globalAlpha=musical?.54:.46;
   const strips=24;
   for(let j=0;j<strips;j++){
    const a=project(cx-width/2,y+maxHeight*j/strips,.01);
    const b=project(cx+width/2,y+maxHeight*j/strips,.01);
    const next=project(cx-width/2,y+maxHeight*(j+1)/strips,.01);
    const yy=Math.round(a[1]*dpr)/dpr, bottomY=Math.round(next[1]*dpr)/dpr;
    if(bottomY>yy)c.drawImage(label,0,j*label.height/strips,label.width,label.height/strips,a[0],yy,b[0]-a[0],bottomY-yy);
   }
   c.restore();
  }
  const order=[], labels=[];
  for(const p of bikes){
   const path=[...p.trail,[p.x,p.y]];
   for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j];let x=b[0]-a[0],y=b[1]-a[1],dist=Math.hypot(x,y);
    if(dist<.012)continue;
    const steps=Math.ceil(dist/(live?6:3));
    for(let n=0;n<steps;n++){
     let x1=a[0]+x*n/steps,y1=a[1]+y*n/steps,x2=a[0]+x*(n+1)/steps,y2=a[1]+y*(n+1)/steps;
     order.push({depth:project((x1+x2)/2,(y1+y2)/2)[2],draw:()=>{
      const v=.57;const at=project(x1,y1,v),bt=project(x2,y2,v),floor=[project(x1,y1),project(x2,y2)];
      poly([...floor,bt,at],p.c+'42');poly(floor,null,p.c+'65',1);poly([at,bt],null,p.c,1.35,live?0:6);
     }});
    }
   }
   if(!p.live)continue;
   const ch=Math.cos(p.h),sh=Math.sin(p.h);
   const v=(x,y,z)=>project(p.x+(x*ch-y*sh)*model,p.y+(x*sh+y*ch)*model,z*model);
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
  const bursts=live?data.liveBursts:(ms>=1700?[{...data.impact,age:ms-1700}]:[]);
  for(const hit of bursts){
   if(hit.age>=490)continue;
   const a=clamp(hit.age/490,0,1),ix=hit.x,iy=hit.y,p=project(ix,iy,.43),r=(.35+2.35*a)*scale*p[3];
   c.save();c.globalAlpha=(1-a)*.95;
   const flash=c.createRadialGradient(p[0],p[1],0,p[0],p[1],Math.max(1,r));
   flash.addColorStop(0,'#fff9e9');flash.addColorStop(.22,'#ffb765');flash.addColorStop(1,'#ff5e0000');c.fillStyle=flash;c.fillRect(p[0]-r,p[1]-r,r*2,r*2);
   c.beginPath();c.ellipse(p[0],p[1]+.3*scale,r*.8,r*.34,0,0,Math.PI*2);c.strokeStyle='#ffcb99';c.lineWidth=2;c.stroke();
   for(let j=0;j<20;j++){
    const angle=j*2.39996, power=.6+((j*13)%17)/13, dst=(a*.94+.06)*2.1*power;
    const u=project(ix+Math.cos(angle)*dst,iy+Math.sin(angle)*dst,.18+a*((j%5)+2)*.34);
    poly([p,u],null,j%4===0?'#ffffff':hit.c,1.6,4);
   }c.restore();
  }
  const dark=c.createLinearGradient(0,0,0,H);
  dark.addColorStop(0,'#03061285');dark.addColorStop(.26,'#03061200');dark.addColorStop(.78,'#03061200');dark.addColorStop(1,'#030612c2');c.fillStyle=dark;c.fillRect(0,0,W,H);
  c.font='800 '+(compact?8:W<400?12:14)+'px system-ui';c.textAlign='center';c.textBaseline='middle';
  labels.forEach(({p,anchor})=>{
   const name=Array.from(p.name).slice(0,20).join(''), width=Math.min(c.measureText(name).width+18,W*.62);
   // Stable attachment: never shift the label to avoid another rider.
   const x=anchor[0],y=anchor[1]-(compact?12:live?18:30),half=compact?6:10;
   poly([[x,anchor[1]],[x,y+half+1]],null,p.c+'a0',1);
   c.beginPath();if(c.roundRect)c.roundRect(x-width/2,y-half,width,2*half+1,compact?3:6);else c.rect(x-width/2,y-half,width,2*half+1);c.fillStyle='#061025f2';c.fill();c.strokeStyle=p.c;c.lineWidth=1;c.stroke();
   c.fillStyle=p.c;c.fillText(name,x,y+.5,width-12);
   if(live&&p.boost){
    const tag=String(p.boost)+' %', w=c.measureText(tag).width+11, by=y-21;
    c.beginPath();if(c.roundRect)c.roundRect(x-w/2,by-7,w,16,5);else c.rect(x-w/2,by-7,w,16);
    c.fillStyle='#2e1b31';c.fill();c.fillStyle='#ffcb96';c.fillText(tag,x,by+.5);
   }
  });
  if(live&&data.count){
   c.fillStyle='#0a1028b0';c.fillRect(0,0,W,H);
   c.font='900 '+Math.min(74,H*.31)+'px system-ui';c.fillStyle='#e3ffff';
   c.shadowColor='#57fce2';c.shadowBlur=22;c.fillText(data.count,W/2,H/2);c.shadowBlur=0;
  }
 }
 function paintLive(canvas,t,riders,limits,impacts,positionAt,mode,startAt,math,noteY){
  const was=liveStyles.get(canvas);
  if(was&&t-was.t<17&&was.mode===mode&&was.math===math&&was.noteY===noteY)return;
  liveStyles.set(canvas,{t,mode,math,noteY});
  const liveBikes=riders.map(p=>{
   const [x,y]=p.alive&&mode==='race'?positionAt(p,t):[p.x,p.y];
   return {id:p.id,name:p.name,c:p.color,x,y,h:p.heading,live:p.alive,trail:p.trail,boost:p.speedPct};
  });
  const liveBursts=impacts.map(hit=>({...hit,c:hit.color,age:t-hit.at})).filter(hit=>hit.age>=0&&hit.age<490);
  stage(canvas,{liveBikes,limits,liveBursts,math,noteY,count:mode==='count'?String(Math.max(1,Math.min(3,Math.ceil((startAt-t)/800)))):''},0);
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
 return {reset,capture,cut,close,show,paintLive};
})();
