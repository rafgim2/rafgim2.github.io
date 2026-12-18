'use strict';
window.MultiFastReplay=(()=>{
 const $=s=>document.querySelector(s),span=2400,replayHitMs=1700,replayEndMs=2300;
 const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const closeAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 let tape=[],last=-Infinity,seq=0;
 const liveStyles=new WeakMap(), chaseStates=new WeakMap();
 let floorLabel,floorOutcome;
 function verdictTexture(text,truth){
  if(floorOutcome?.text===text&&floorOutcome.truth===truth)return floorOutcome.canvas;
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
  const label=text.toLocaleUpperCase(),font='900 110px system-ui, sans-serif';
  g.font=font;canvas.width=Math.ceil(g.measureText(label).width)+32;canvas.height=146;
  g.font=font;g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=truth?'#b4ffd8':'#ffc2bc';g.fillText(label,canvas.width/2,73);
  floorOutcome={text,truth,canvas};return canvas;
 }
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
  const dpr=Math.min(data.split?1.25:2,devicePixelRatio||1);
  if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);}
  c.setTransform(dpr,0,0,dpr,0,0);
  const live=Array.isArray(data.liveBikes);
  let bikes=data.liveBikes;
  if(!live){
   const k=clamp(ms/replayHitMs,0,1),t=mix(data.from,data.to,k);
   let i=data.frames.findIndex(f=>f.t>=t);if(i===-1)i=data.frames.length-1;
   i=Math.max(1,i);
   const before=data.frames[i-1],after=data.frames[i],f=clamp((t-before.t)/Math.max(1,after.t-before.t),0,1);
   bikes=before.bikes.map((p,j)=>{const q=after.bikes[j]||p;return {...p,x:mix(p.x,q.x,f),y:mix(p.y,q.y,f),h:p.h+closeAngle(p.h,q.h)*f,live:ms>=replayHitMs?q.live:p.live,trail:f>=.99?q.trail:p.trail};});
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
  const fitScale=Math.max(.4,Math.min((W-2*leftPad)/(maxX-minX),(H-top-bottom)/(maxY-minY)));
  let scale=fitScale;
  let shiftX=W/2-(minX+maxX)*fitScale/2,shiftY=(top+H-bottom)/2-(minY+maxY)*fitScale/2;
  if(!live&&data.impact&&!data.reducedMotion){
   // Replay only: dolly toward the impact, with enough room for sparks
   // even when a rider hits a corner. Hold the shot through the burst.
   const u=clamp((ms-650)/(replayHitMs-650),0,1),e=u*u*(3-2*u);
   const p=camera(data.impact.x,data.impact.y,.43);
   const x=shiftX+p[0]*fitScale,y=shiftY+p[1]*fitScale;
   scale=fitScale*(1+(compact?.83:.68)*e);
   shiftX=mix(x,mix(x,W/2,.83),e)-p[0]*scale;
   shiftY=mix(y,mix(y,top+(H-top-bottom)*.50,.83),e)-p[1]*scale;
  }
  const chase=data.chase;
  const model=chase?1.38:clamp((compact?4.8:6.7)/scale,1,1.7);
  const fx=chase?Math.cos(chase.h):0,fy=chase?Math.sin(chase.h):1;
  const focal=Math.max(W*.56,H*.78),pitchC=.845,pitchS=.535,back=14,alt=12,near=2.2;
  const chaseY=H*.65-focal*(alt*pitchC-back*pitchS)/(back*pitchC+alt*pitchS);
  function screenChase(u,v,depth){
   const f=focal/Math.max(near,depth);
   return [W/2+u*f,chaseY+v*f,depth,f,u,v];
  }
  function project(x,y,z=0){
   if(chase){
    const dx=x-chase.x,dy=y-chase.y,h=alt-z,q=back+dx*fx+dy*fy;
    return screenChase(-dx*fy+dy*fx,h*pitchC-q*pitchS,q*pitchC+h*pitchS);
   }
   const p=camera(x,y,z);
   return [shiftX+p[0]*scale,shiftY+p[1]*scale,-p[2],p[3]];
  }
  function poly(ps,fill,stroke,width=1,glow=0){
   if(chase&&ps[0].length===6&&ps.some(p=>p[2]<near)){
    const cross=(a,b)=>{const k=(near-a[2])/(b[2]-a[2]);return screenChase(mix(a[4],b[4],k),mix(a[5],b[5],k),near);};
    if(ps.length===2){
     const [a,b]=ps;
     if(a[2]<near&&b[2]<near)return;
     ps=a[2]<near?[cross(a,b),b]:[a,cross(a,b)];
    }else{
     const clipped=[];
     ps.forEach((p,i)=>{const prev=ps[(i+ps.length-1)%ps.length];if((prev[2]>=near)!==(p[2]>=near))clipped.push(cross(prev,p));if(p[2]>=near)clipped.push(p);});
     if(clipped.length<3)return;ps=clipped;
    }
   }
   c.beginPath();ps.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));if(fill){c.closePath();c.fillStyle=fill;c.fill();}
   if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.shadowColor=stroke;c.shadowBlur=glow;c.stroke();c.shadowBlur=0;}
  }
  let bg=c.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,'#07091c');bg.addColorStop(.58,'#10173a');bg.addColorStop(1,'#060d20');c.fillStyle=bg;c.fillRect(0,0,W,H);
  if(chase){
   // A dim apron makes the horizon and out-of-bounds area read as a
   // continuous ground plane without weakening the bright collision rim.
   const margin=43,z=-.20,xMin=-margin,yMin=-margin,xMax=arenaW+margin,yMax=arenaH+margin;
   const apron=c.createLinearGradient(0,0,0,H);
   apron.addColorStop(0,'#090e25');apron.addColorStop(1,'#0e1731');
   poly([project(xMin,yMin,z),project(xMax,yMin,z),project(xMax,yMax,z),project(xMin,yMax,z)],apron);
   for(let x=-42;x<xMax;x+=6)poly([project(x,yMin,z),project(x,yMax,z)],null,'#34466b41');
   for(let y=-42;y<yMax;y+=6)poly([project(xMin,y,z),project(xMax,y,z)],null,'#34466b41');
  }
  const x0=0,x1=arenaW,y0=0,y1=arenaH;
  const farLeft=project(x0,y0),farRight=project(x1,y0),nearLeft=project(x0,y1),nearRight=project(x1,y1);
  const baseLeft=project(x0,y1,-floorDepth),baseRight=project(x1,y1,-floorDepth);
  const face=c.createLinearGradient(0,chase?H*.28:nearLeft[1],0,chase?H:baseLeft[1]+1);
  face.addColorStop(0,'#1c2f59');face.addColorStop(1,'#0b142d');
  poly([nearLeft,nearRight,baseRight,baseLeft],face,'#5478ad88',1);
  const deck=c.createLinearGradient(0,chase?0:farLeft[1],0,chase?H:nearLeft[1]);
  deck.addColorStop(0,'#112342');deck.addColorStop(1,'#1a2c51');
  poly([farLeft,farRight,nearRight,nearLeft],deck);
  for(let x=x0;x<=x1;x+=live?2:1)poly([project(x,y0),project(x,y1)],null,x%4===0?'#62c9ff36':'#5476bc24');
  for(let y=y0;y<=y1;y+=live?2:1)poly([project(x0,y),project(x1,y)],null,y%4===0?'#62c9ff36':'#5476bc24');
  for(const x of [0,arenaW])if(x>=x0&&x<=x1)poly([project(x,y0,.03),project(x,y1,.03)],null,'#94baffb0',2,5);
  for(const y of [0,arenaH])if(y>=y0&&y<=y1)poly([project(x0,y,.03),project(x1,y,.03)],null,'#94baffb0',2,5);
  // Paint onto the deck before trails and bikes: nothing becomes an opaque cover.
  function floorAt(screenY){
   const f=(screenY-chaseY)/focal;
   return alt*(pitchC-f*pitchS)/(pitchS+f*pitchC)-back;
  }
  function floorMark(label,flatWidth,flatTop,flatDepth,alpha,chaseWidth,chaseTop,chaseBottom){
   const front=floorAt(H*chaseTop),rear=floorAt(H*chaseBottom);
   const screenDepth=(back+(front+rear)/2)*pitchC+alt*pitchS;
   const width=(W*chaseWidth/focal)*screenDepth;
   const at=(edge,pos)=>{
    if(!chase)return project(cx+edge*flatWidth,flatTop+flatDepth*pos,.01);
    const forward=mix(front,rear,pos),side=edge*width;
    return project(chase.x+fx*forward-fy*side,chase.y+fy*forward+fx*side,.01);
   };
   c.save();c.globalAlpha=alpha;
   const strips=24;
   for(let j=0;j<strips;j++){
    const a=at(-.5,j/strips),b=at(.5,j/strips),next=at(-.5,(j+1)/strips);
    const yy=Math.round(a[1]*dpr)/dpr,bottomY=Math.round(next[1]*dpr)/dpr;
    if(bottomY>yy)c.drawImage(label,0,j*label.height/strips,label.width,label.height/strips,a[0],yy,b[0]-a[0],bottomY-yy);
   }
   c.restore();
  }
  if(live&&(data.math||data.noteY!=null||data.verdict)){
   let finishY=cy+arenaH*.07;
   if(data.math||data.noteY!=null){
    const musical=data.noteY!=null,label=musical?staffTexture(data.noteY):mathTexture(data.math).canvas;
    const h=musical?Math.min(arenaH*.55,arenaW*.64/(2.35*sp))
      :Math.min(arenaH*.36,arenaW*.76*label.height/label.width/sp);
    const w=musical?Math.min(arenaW*.64,h*sp*3.1):h*sp*label.width/label.height;
    const y=cy+arenaH*.015-h/2-(data.verdict?arenaH*.055:0);
    floorMark(label,w,y,h,musical?.54:.46,musical?.56:.70,musical?.16:.22,data.verdict?.43:.49);
    finishY=y+h+arenaH*.016;
   }
   if(data.verdict){
    const label=verdictTexture(data.verdict,data.truth),aspect=label.width/label.height;
    const h=Math.min(arenaH*.16,arenaW*.35/(aspect*sp)),w=h*sp*aspect;
    floorMark(label,w,finishY,h,.69,Math.min(.46,aspect*.085),.45,.575);
   }
  }
  function drawChaseBike(v,color,boost){
   const panels=[];
   function face(points,fill,edge=null,weight=1,glow=0){
    const ps=points.map(point=>v(...point));
    panels.push({ps,fill,edge,weight,glow,z:ps.reduce((sum,p)=>sum+p[2],0)/ps.length});
   }
   const tireRadius=.49,wheelSides=14;
   const wheelPoint=(x,y,n,r=tireRadius)=>{
    const a=2*Math.PI*n/wheelSides;
    return [x+r*Math.cos(a),y,.49+r*Math.sin(a)];
   };
   for(const [x,width] of [[-1.28,.235],[1.02,.16]]){
    const rimLeft=Array.from({length:wheelSides},(_,n)=>wheelPoint(x,-width,n));
    const rimRight=Array.from({length:wheelSides},(_,n)=>wheelPoint(x,width,n));
    for(let i=0;i<wheelSides;i++){
     const j=(i+1)%wheelSides;
     face([rimLeft[i],rimLeft[j],rimRight[j],rimRight[i]],i%2?'#17233b':'#27384c','#50637a',.78);
    }
    for(const side of [-1,1]){
     face(side<0?rimLeft:rimRight,'#091420','#44546d',.85);
     face(Array.from({length:wheelSides},(_,n)=>wheelPoint(x,side*(width+.009),n,.30)),'#153e51',color,1.35,4);
     face(Array.from({length:8},(_,n)=>wheelPoint(x,side*(width+.019),n*1.5,.115)),'#cfffff');
    }
   }
   // Creased graphite fairing, a bright shoulder and a narrow glass cockpit.
   const sections=[[-1.42,.52,.65,.98],[-.75,.60,.59,1.10],[.04,.47,.49,1.39],[.76,.39,.61,1.22],[1.41,.22,.59,.79]];
   const section=([x,w,low,top])=>[[x,-w*.58,low],[x,-w,top-.24],[x,-w*.59,top],[x,w*.59,top],[x,w,top-.24],[x,w*.58,low]];
   const rings=sections.map(section);
   const metal=['#122638','#344d64','#263c56','#426079','#162e44','#0b1c2b'];
   for(let i=1;i<rings.length;i++)for(let j=0;j<6;j++){
    const k=(j+1)%6;face([rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k]],metal[j],'#506b7e',.64);
   }
   face(rings[0],'#14243a','#768497',1.25);
   face([[-1.445,-.14,.91],[-1.445,.14,.91],[-1.445,.088,.83],[-1.445,-.088,.83]],'#e4ffff',color,1,6);
   face(rings.at(-1),'#405474',color,1.45,5);
   face([[-.69,-.27,1.13],[-.07,-.29,1.42],[.67,-.17,1.24],[.79,0,1.21],[.67,.17,1.24],[-.07,.29,1.42],[-.69,.27,1.13]],'#080f24','#71aada',1.25);
   face([[-.28,-.098,1.34],[.10,-.09,1.385],[.56,-.055,1.295]],'#b9e8ff');
   for(const n of [5,6,7,8]){
    const a=wheelPoint(-1.28,-.15,n,.499),b=wheelPoint(-1.28,.15,n,.499);
    face([a,b],null,'#9cc1d68c',1.05);
   }
   for(const side of [-1,1]){
    // Twin swept-back wings with luminous rails and diagonal tail lights.
    face([[-1.58,side*.73,.89],[-1.14,side*.86,1.0],[-.43,side*.72,1.1],[-.65,side*.44,1.07],[-1.51,side*.47,.93]],'#263e56',color,1.65,5);
    face([[-1.60,side*.70,.88],[-1.57,side*.48,.86],[-1.54,side*.45,.67],[-1.58,side*.71,.72]],'#0a1a2e','#5b7790',.85);
    face([[-1.613,side*.69,.87],[-1.611,side*.52,.84],[-1.609,side*.49,.76],[-1.608,side*.67,.79]],color,'#eaffff',1.8,Math.min(11,boost?11:7));
    face([[-1.39,side*.47,1.00],[-.78,side*.55,1.13],[-.06,side*.37,1.415],[.61,side*.26,1.26],[1.13,side*.16,.92]],null,color,1.75,4);
    face([[-1.452,side*.38,.86],[-1.451,side*.17,.83],[-1.451,side*.19,.755],[-1.452,side*.37,.78]],'#deffff',color,1.35,7);
   }
   const g=v(-.45,0,.03),u=g[3];
   if(g[2]>near){
    const radius=clamp(u*2.35,4,65);
    c.save();c.translate(g[0],g[1]);c.scale(1,.50);
    // The projected neon pool stays tight to the rear tire.
    const pool=c.createRadialGradient(0,0,0,0,0,radius);
    pool.addColorStop(0,color+(boost?'73':'4c'));pool.addColorStop(1,color+'00');
    c.fillStyle=pool;c.fillRect(-radius,-radius,2*radius,2*radius);c.restore();
   }
   panels.sort((a,b)=>b.z-a.z);
   for(const layer of panels)poly(layer.ps,layer.fill,layer.edge,layer.weight,layer.glow);
  }
  function drawBoostTrail(p,path){
   const reach=Math.min(13,6+p.boost*.045);
   let used=0;
   for(let j=path.length-1;j>0&&used<reach;j--){
    const a=path[j],b=path[j-1],len=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(len<.02)continue;
    const run=Math.min(len,reach-used),ux=(b[0]-a[0])/len,uy=(b[1]-a[1])/len;
    const pieces=Math.ceil(run/1.35);
    for(let i=0;i<pieces;i++){
     const x=run*i/pieces,y=run*(i+1)/pieces,fade=Math.max(0,1-(used+(x+y)/2)/reach);
     const start=project(a[0]+x*ux,a[1]+x*uy,.55),end=project(a[0]+y*ux,a[1]+y*uy,.55);
     c.save();c.globalAlpha=.16+.72*fade;
     poly([start,end],null,'#ff9945',2.2+fade*3.4,fade*9);
     poly([start,end],null,'#fff0bb',.7+fade*1.35);c.restore();
    }
    used+=run;
   }
  }
  function drawEngineStreams(v,p){
   for(const side of [-1,1]){
    const widen=.047,base=p.id===chase.id?.34:.27;
    for(let i=0;i<5;i++){
     const a=1.48+i*.63,b=a+.66,fade=1-i/5;
     const near=v(-a,side*(base+a*widen),.68-i*.06);
     const far=v(-b,side*(base+b*widen),.64-i*.06);
     c.save();c.globalAlpha=fade*.88;
     poly([near,far],null,'#ff9752',1.8+fade*2.9,6*fade);
     poly([near,far],null,'#fff7bd',.65+fade*1.10);c.restore();
    }
   }
  }
  function chaseBoostBadge(anchor,p){
   if(anchor[2]<near)return;
   const label='+'+p.boost+' %';
   c.save();c.font='900 '+(W<440?14:16)+'px system-ui';c.textAlign='center';c.textBaseline='middle';
   const width=c.measureText(label).width+18,height=23;
   const x=clamp(anchor[0]+width/2+12,3+width/2,W-3-width/2),y=clamp(anchor[1],16,H-16);
   c.beginPath();if(c.roundRect)c.roundRect(x-width/2,y-height/2,width,height,6);else c.rect(x-width/2,y-height/2,width,height);
   c.fillStyle='#27180df2';c.fill();c.strokeStyle='#ffae6a';c.lineWidth=1.2;c.stroke();
   c.fillStyle='#fff0c8';c.fillText(label,x,y+.5);c.restore();
  }
  const order=[], labels=[];
  let ownBoost=null;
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
   if(chase&&project(p.x,p.y,1)[2]<near-.5)continue;
   const v=(x,y,z)=>project(p.x+(x*ch-y*sh)*model,p.y+(x*sh+y*ch)*model,z*model);
   order.push({depth:project(p.x,p.y)[2]-.1,draw:()=>{
    if(chase&&p.boost){drawBoostTrail(p,path);drawEngineStreams(v,p);}
    if(chase&&p.id===chase.id){drawChaseBike(v,p.c,p.boost);return;}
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
    if(chase){
     poly([v(-.98,-.40,.63),v(-.98,.40,.63),v(-.88,.34,.92),v(-.88,-.34,.92)],'#152d43',p.c,2.8,11);
     poly([v(-1.02,-.31,.72),v(-1.02,.31,.72)],null,'#e6ffff',2.4,9);
    }
   }});
   if(!chase||p.id!==chase.id)labels.push({p,anchor:v(0,0,1.03)});
   else if(p.boost)ownBoost={p,anchor:v(-.25,.84,.99)};
  }
  order.sort((a,b)=>b.depth-a.depth).forEach(o=>o.draw());
  const bursts=live?data.liveBursts:(ms>=replayHitMs?[{...data.impact,age:ms-replayHitMs}]:[]);
  for(const hit of bursts){
   if(hit.age>=490)continue;
   const a=clamp(hit.age/490,0,1),ix=hit.x,iy=hit.y,p=project(ix,iy,.43);
   if(chase&&p[2]<near)continue;
   const r=(.35+2.35*a)*(chase?1:scale)*p[3];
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
   if(chase&&(anchor[2]<near||anchor[0]<-50||anchor[0]>W+50||anchor[1]<-10||anchor[1]>H+40))return;
   const name=Array.from(p.name).slice(0,20).join(''), width=Math.min(c.measureText(name).width+18,W*.62);
   // Stable attachment: never shift the label to avoid another rider.
   const x=anchor[0],y=anchor[1]-(compact?12:live?18:30),half=compact?6:10;
   poly([[x,anchor[1]],[x,y+half+1]],null,p.c+'a0',1);
   c.beginPath();if(c.roundRect)c.roundRect(x-width/2,y-half,width,2*half+1,compact?3:6);else c.rect(x-width/2,y-half,width,2*half+1);c.fillStyle='#061025f2';c.fill();c.strokeStyle=p.c;c.lineWidth=1;c.stroke();
   c.fillStyle=p.c;c.fillText(name,x,y+.5,width-12);
   if(live&&p.boost){
    const tag=(chase?'+':'')+String(p.boost)+' %', w=c.measureText(tag).width+11, by=y-21;
    c.beginPath();if(c.roundRect)c.roundRect(x-w/2,by-7,w,16,5);else c.rect(x-w/2,by-7,w,16);
    c.fillStyle='#2e1b31';c.fill();c.fillStyle='#ffcb96';c.fillText(tag,x,by+.5);
   }
  });
  if(ownBoost)chaseBoostBadge(ownBoost.anchor,ownBoost.p);
  if(live&&data.count){
   c.fillStyle='#0a1028b0';c.fillRect(0,0,W,H);
   c.font='900 '+Math.min(74,H*.31)+'px system-ui';c.fillStyle='#e3ffff';
   c.shadowColor='#57fce2';c.shadowBlur=22;c.fillText(data.count,W/2,H/2);c.shadowBlur=0;
  }
 }
 function paintMinimap(canvas,bikes,[arenaW,arenaH]){
  const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
  const dpr=Math.min(2,devicePixelRatio||1),px=Math.round(width*dpr),py=Math.round(height*dpr);
  if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,width,height);
  const unit=Math.min((width-9)/arenaW,(height-7)/arenaH);
  const ox=(width-arenaW*unit)/2,oy=(height-arenaH*unit)/2;
  c.strokeStyle='#6b8ebad9';c.lineWidth=1;c.strokeRect(ox,oy,arenaW*unit,arenaH*unit);
  c.save();c.beginPath();c.rect(ox-2,oy-2,arenaW*unit+4,arenaH*unit+4);c.clip();
  for(const p of bikes){
   c.beginPath();p.trail.forEach(([x,y],i)=>i?c.lineTo(ox+x*unit,oy+y*unit):c.moveTo(ox+x*unit,oy+y*unit));
   c.lineTo(ox+p.x*unit,oy+p.y*unit);c.strokeStyle=p.c+'a0';c.lineWidth=1.15;c.stroke();
   if(p.live){c.beginPath();c.arc(ox+p.x*unit,oy+p.y*unit,p.id===0?2.3:1.9,0,Math.PI*2);c.fillStyle=p.c;c.fill();}
  }
  c.restore();
 }
 function paintLive(canvas,t,riders,limits,impacts,positionAt,mode,startAt,math,noteY,chaseMode,reducedMotion,verdict,truth,minimap,focusId=0,split=false){
  const was=liveStyles.get(canvas);
  if(was&&t-was.t<(split?31:17)&&was.mode===mode&&was.math===math&&was.noteY===noteY&&was.verdict===verdict&&was.truth===truth)return;
  liveStyles.set(canvas,{t,mode,math,noteY,verdict,truth});
  const liveBikes=riders.map(p=>{
   const [x,y]=p.alive&&mode==='race'?positionAt(p,t):[p.x,p.y];
   return {id:p.id,name:p.name,c:p.color,x,y,h:p.heading,live:p.alive,trail:p.trail,boost:p.speedPct};
  });
  const liveBursts=impacts.map(hit=>({...hit,c:hit.color,age:t-hit.at})).filter(hit=>hit.age>=0&&hit.age<490);
  const player=liveBikes[focusId];let chase=null;
  if(chaseMode&&player){
   const prev=chaseStates.get(canvas);
   const f=!prev||mode==='count'?(1):1-Math.exp(-Math.min(t-prev.t,100)/(reducedMotion?64:140));
   const prevH=prev?.h??player.h;
   chase={id:focusId,x:player.x,y:player.y,h:prevH+closeAngle(prevH,player.h)*f,t};
   chaseStates.set(canvas,chase);
  }else chaseStates.delete(canvas);
  stage(canvas,{liveBikes,limits,liveBursts,math,noteY,chase,verdict,truth,split,count:mode==='count'?String(Math.max(1,Math.min(3,Math.ceil((startAt-t)/800)))):''},0);
  if(chase&&minimap&&!minimap.hidden)paintMinimap(minimap,liveBikes,limits);
 }
 function show(el,data){
  if(!el||!data)return;
  const canvas=el.querySelector('canvas'),now=performance.now(),id=++seq;
  const shot={...data,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};el.hidden=false;
  function paint(t){
   if(id!==seq||!el.isConnected||el.hidden||!el.closest('dialog')?.open)return;
   stage(canvas,shot,t-now);if(t-now<replayEndMs)requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
 }
 function close(){seq++;document.querySelectorAll('.rp-replay').forEach(el=>{el.hidden=true;});}
 return {reset,capture,cut,close,show,paintLive};
})();
