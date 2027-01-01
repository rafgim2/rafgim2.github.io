import * as T from 'https://cdn.jsdelivr.net/npm/three@0.138.0/build/three.module.js';
// Native Quest mixed reality. Note cards are educational game objects; visuals and sound
// of the fictional light controllers are reused from the existing AR School Quiz.
export async function launch(session,settings,c,onClose){
 let renderer,scene,camera,anchor=null,uiAnchor=null,ref=null,closed=false,phase='loading',lastFrame=0,clockStart=0,nextAt=0;
 let orbit=null;let deck=[],idx=0,score=0,wrong=0,correct=0,streak=0,attempts=0,help=0,missed=new Set(),current=null,sourceKind='',targets=[],available=[],panel=null,hud=null,query=null,controls=[],decor=[],pending=0,locked=false,feedback='',flashUntil=0,finishPlayed=false;
 const records=new Map(),pressStates=new WeakMap(),bolts=[],bursts=[],fades=new Map(),owned=new Set(),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const L=(es,zh)=>settings.lang==='zh-TW'?zh:es;
 const colorFor=src=>src?.handedness==='left'?0x71ffd0:0x68c8ff;
 const title=L('NOTE-LINK • REALIDAD AUMENTADA','NOTE-LINK • 混合實境');
 const colors={teal:'#91ffdb',blue:'#7ee2ff',gold:'#ffe388',purple:'#b9a2ff',wrong:'#ff9fbb'};
 const QuizSFX=(()=>{

 let ctx=null,bus=null,buffers=null;const active=new Set();
 function build(type){
  const sr=ctx.sampleRate,duration={pulse:.245,correct:.37,wrong:.31,warning:.15,control:.1}[type],n=Math.ceil(sr*duration),b=ctx.createBuffer(1,n,sr),out=b.getChannelData(0);let phase=0,phase2=0,noiseState=0,seed=8123,peak=0;
  for(let i=0;i<n;i++){
   const t=i/sr,u=t/duration,attack=Math.min(1,t/.004),release=Math.min(1,(duration-t)/.025);seed=(Math.imul(seed,1664525)+1013904223)|0;const white=(seed/2147483648);noiseState=.76*noiseState+.24*white;let sample=0;
   if(type==='pulse'){ // brief descending electronic chirp and air tail, like a retro sci-fi effect
    const f=2350*Math.exp(-14*t)+155;phase+=2*Math.PI*f/sr;phase2+=2*Math.PI*(f*.58+80)/sr;
    sample=(.7*Math.sin(phase+.75*Math.sin(phase2))+.16*Math.sin(phase*2)+.18*noiseState)*Math.exp(-14*t)+.06*white*Math.exp(-42*t);
   }else if(type==='correct'){ // clear, shimmering impact, no theme or tune
    phase+=2*Math.PI*(980+1200*Math.min(1,t/.12))/sr;phase2+=2*Math.PI*(1575+850*Math.min(1,t/.10))/sr;
    sample=(.55*Math.sin(phase)+.21*Math.sin(phase2)+.13*Math.sin(phase*1.72))*Math.exp(-8*t)+.1*white*Math.exp(-35*t);
   }else if(type==='wrong'){
    const f=290-125*u;phase+=2*Math.PI*f/sr;phase2+=2*Math.PI*(f*1.43)/sr;
    sample=(.58*Math.sin(phase)+.22*Math.sin(phase2)+.08*Math.sin(phase*3)+.12*noiseState)*Math.exp(-7*t);
   }else if(type==='warning'){
    phase+=2*Math.PI*960/sr;sample=(.78*Math.sin(phase)+.13*Math.sin(phase*2))*Math.exp(-9*t);
   }else{phase+=2*Math.PI*(620+300*u)/sr;sample=.75*Math.sin(phase)*Math.exp(-28*t);}
   out[i]=sample*attack*release;peak=Math.max(peak,Math.abs(out[i]));
  }
  // Headroom even with two simultaneous controllers and an answer cue.
  const gain=.8/Math.max(.001,peak);for(let i=0;i<n;i++)out[i]*=gain;return b;
 }
 function unlock(){
  try{if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;ctx=c.audioContext()||new A();bus=ctx.createGain();bus.gain.value=.70;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=18;limiter.ratio.value=5;limiter.attack.value=.002;limiter.release.value=.09;bus.connect(limiter);limiter.connect(ctx.destination);buffers=Object.fromEntries(['pulse','correct','wrong','warning','control'].map(k=>[k,build(k)]));}
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});return !!buffers;
  }catch{return false}
 }
 function play(type){
  if(!unlock()||!buffers[type]){const e=document.getElementById({correct:'successSound',wrong:'errorSound',warning:'beepSound'}[type]);if(e)e.cloneNode().play().catch(()=>{});return;}
  
  const emit=()=>{if(!ctx||ctx.state!=='running')return;try{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buffers[type];g.gain.value={pulse:.92,correct:.76,wrong:.76,warning:.91,control:.34}[type];s.connect(g);g.connect(bus);s.onended=()=>{active.delete(s);s.disconnect();g.disconnect()};active.add(s);s.start();}catch{}};
  if(ctx.state==='running')emit();else ctx.resume().then(emit).catch(()=>{});
 }
 function stop(){for(const s of active){try{s.stop()}catch{}}active.clear();}
 
 return {unlock,play,stop};
})();


 function getRay(frame,source,ref){
   if(!frame||!source||!ref)return null;
   try{const xr=source.targetRaySpace&&frame.getPose(source.targetRaySpace,ref);if(xr?.transform){const p=xr.transform.position,q=xr.transform.orientation;return new T.Raycaster(new T.Vector3(p.x,p.y,p.z),new T.Vector3(0,0,-1).applyQuaternion(new T.Quaternion(q.x,q.y,q.z,q.w)).normalize())}}catch{}
   if(source.hand){try{const tip=frame.getJointPose(source.hand.get('index-finger-tip'),ref),wrist=frame.getJointPose(source.hand.get('wrist'),ref);if(tip&&wrist){const a=tip.transform.position,b=wrist.transform.position;const from=new T.Vector3(b.x,b.y,b.z),to=new T.Vector3(a.x,a.y,a.z);return new T.Raycaster(to,to.clone().sub(from).normalize())}}catch{}}
   try{const xr=source.gripSpace&&frame.getPose(source.gripSpace,ref);if(xr?.transform){const p=xr.transform.position,q=xr.transform.orientation;return new T.Raycaster(new T.Vector3(p.x,p.y,p.z),new T.Vector3(0,0,-1).applyQuaternion(new T.Quaternion(q.x,q.y,q.z,q.w)).normalize())}}catch{}
   return null;
 }
 function nearest(ray){if(!ray)return null;scene.updateMatrixWorld(true);let nearestHit=null;
  // Use plane bounds directly for moving, flat cards; this also handles exact center/triangle seam hits.
  for(const m of available){if(!m?.visible)continue;const inv=new T.Matrix4().copy(m.matrixWorld).invert(),o=ray.ray.origin.clone().applyMatrix4(inv),d=ray.ray.direction.clone().transformDirection(inv);if(Math.abs(d.z)<1e-6)continue;const t=-o.z/d.z;if(t<=0)continue;const p=o.clone().addScaledVector(d,t),g=m.geometry.parameters;if(Math.abs(p.x)>g.width*.5+.003||Math.abs(p.y)>g.height*.5+.003)continue;const point=p.applyMatrix4(m.matrixWorld),distance=point.distanceTo(ray.ray.origin);if(!nearestHit||distance<nearestHit.distance)nearestHit={object:m,point,distance};}return nearestHit;
 }
 function makeWand(color){
   const group=new T.Group(),shell=new T.MeshStandardMaterial({color:0x182b3d,metalness:.50,roughness:.27}),silver=new T.MeshStandardMaterial({color:0x8ea7b8,metalness:.65,roughness:.24}),glow=new T.MeshBasicMaterial({color});
   const add=(geom,mat,x,y,z,rx=0)=>{const o=new T.Mesh(geom,mat);o.position.set(x,y,z);o.rotation.x=rx;group.add(o);return o};
   const body=add(new T.SphereGeometry(.052,20,14),shell,0,0,-.045);body.scale.set(.78,.70,1.8);
   const jewel=add(new T.SphereGeometry(.027,20,12),glow,0,0,-.126);jewel.scale.z=.63;
   for(const [z,r] of [[-.105,.035],[-.13,.027],[-.07,.041]])add(new T.TorusGeometry(r,.004,10,36),z===-.13?glow:silver,0,0,z);
   for(const side of [-1,1]){const fin=add(new T.SphereGeometry(.018,14,10),glow,side*.035,.005,-.05);fin.scale.set(.36,.6,2.3);}
   const grip=add(new T.CylinderGeometry(.017,.024,.078,16),shell,0,-.051,-.002,-.27);
   add(new T.TorusGeometry(.023,.003,8,24),silver,0,-.090,.010,Math.PI/2);
   group.name='Note-Link light controller';group.renderOrder=5;return group;
 }
 function beamMesh(color,opacity,radius){const material=new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending});const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,1,8),material);mesh.visible=false;mesh.name='Note-Link aim guide';scene.add(mesh);return mesh}
 function setBeam(mesh,start,end){const delta=end.clone().sub(start);const distance=delta.length();if(distance<.04){mesh.visible=false;return}mesh.visible=true;mesh.scale.y=distance;mesh.position.copy(start).addScaledVector(delta,.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())}
 function makeAim(source){
   const color=colorFor(source),g=source.hand?null:makeWand(color);if(g)scene.add(g);
   const beam=beamMesh(color,source.hand?.14:.24,source.hand?.002:.0025);
   const reticle=new T.Mesh(new T.RingGeometry(.012,.019,24),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.82,depthWrite:false,blending:T.AdditiveBlending}));reticle.visible=false;reticle.name='Note-Link aim reticle';scene.add(reticle);
   return {g,beam,reticle,source,color};
 }
 const yAxis=()=>new T.Vector3(0,1,0),forward=()=>new T.Vector3(0,0,-1);
 function updateAim(rec,ray){
   if(!ray){if(rec.g)rec.g.visible=false;rec.beam.visible=false;rec.reticle.visible=false;return}
   const direction=ray.ray.direction,origin=ray.ray.origin;const hit=nearest(ray);
   if(rec.g){rec.g.visible=true;rec.g.position.copy(origin);rec.g.quaternion.setFromUnitVectors(forward(),direction)}
   const start=origin.clone().addScaledVector(direction,rec.g?.15:.025);
   const end=hit?.point||origin.clone().addScaledVector(direction,2.1);
   setBeam(rec.beam,start,end);rec.reticle.visible=!!hit;
   if(hit){rec.reticle.position.copy(hit.point).addScaledVector(direction,-.015);rec.reticle.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),direction.clone().negate())}
 }
 function fire(ray,hit,source){
   if(!T||!scene||!ray)return;
   if(c.soundEnabled()&&source&&!source.hand&&source.targetRayMode!=='screen'){try{if(typeof QuizSFX!=='undefined')QuizSFX.play('pulse')}catch{}}
   const color=colorFor(source),direction=ray.ray.direction,from=ray.ray.origin.clone().addScaledVector(direction,source?.hand?.02:.15);
   const to=hit?.point||ray.ray.origin.clone().addScaledVector(direction,4);const length=from.distanceTo(to);if(length<.035)return;
   if(source?.targetRayMode==='screen')return;if(source?.hand){burstAt(to,color,14,.18);return}
   const group=new T.Group();const outer=new T.Mesh(new T.CylinderGeometry(.017,.017,.24,10),new T.MeshBasicMaterial({color,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending}));outer.rotation.x=Math.PI/2;group.add(outer);
   const inner=new T.Mesh(new T.CylinderGeometry(.008,.008,.24,8),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending}));inner.rotation.x=Math.PI/2;group.add(inner);group.quaternion.setFromUnitVectors(forward(),direction);group.position.copy(from);group.name='Note-Link light pulse';scene.add(group);bolts.push({group,from,to,start:performance.now(),duration:clamp(length*80,65,210),color});
 }
 function burstAt(pos,color,n=28,size=.22){if(!T||!scene||!pos)return;const geometry=new T.BufferGeometry(),pts=new Float32Array(n*3),vel=[];for(let i=0;i<n;i++){pts[i*3]=pos.x;pts[i*3+1]=pos.y;pts[i*3+2]=pos.z;let v=new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(size*(.6+Math.random()));vel.push(v)}geometry.setAttribute('position',new T.BufferAttribute(pts,3));const mat=new T.PointsMaterial({color,size:.019,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending});const points=new T.Points(geometry,mat);scene.add(points);const ring=new T.Mesh(new T.RingGeometry(.015,.023,40),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}));ring.name='Note-Link card dissolve';ring.position.copy(pos);if(anchor)ring.quaternion.copy(anchor.q);scene.add(ring);bursts.push({points,ring,vel,position:pos.clone(),start:performance.now(),duration:530})}
 function rr(ctx,x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else{ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath()}}
 function text(ctx,str,x,y,size,color='#eafff8',max=900,weight='800'){ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;let f=size;ctx.font=`${weight} ${f}px Arial,sans-serif`;while(f>18&&ctx.measureText(str).width>max){f-=2;ctx.font=`${weight} ${f}px Arial,sans-serif`}ctx.fillText(str,x,y,max)}
 function texCanvas(w,h){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');const texture=new T.CanvasTexture(canvas);texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.encoding=T.sRGBEncoding;return{canvas,ctx,texture}}
 function gradientPanel(ctx,W,H,accent=colors.teal,fill1='#142d4be6',fill2='#2a2456e6',inset=10,r=34){ctx.clearRect(0,0,W,H);const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,fill1);g.addColorStop(1,fill2);ctx.fillStyle=g;rr(ctx,inset,inset,W-2*inset,H-2*inset,r);ctx.fill();ctx.strokeStyle=accent;ctx.lineWidth=7;ctx.stroke();ctx.fillStyle='#ffffff12';rr(ctx,inset+13,inset+13,W-2*inset-26,H*.13,r/2);ctx.fill()}
 function makePlane(w,h,name,W=1024,H=512){const data=texCanvas(W,H);const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:data.texture,transparent:true,side:T.DoubleSide,depthWrite:false}));mesh.name=name;mesh.userData={...data};owned.add(mesh);scene.add(mesh);return mesh}
 function remove(mesh){if(!mesh)return;scene.remove(mesh);owned.delete(mesh);mesh.geometry?.dispose();mesh.material?.map?.dispose();mesh.material?.dispose()}
 function visualAt(mesh,x,y,z,a=anchor){mesh.position.copy(V(x,y,z).applyQuaternion(a.q).add(a.p));mesh.quaternion.copy(a.q)}
 function viewer(frame){try{const v=frame.getViewerPose(ref);if(v?.transform){const a=v.transform.position,b=v.transform.orientation;return{p:V(a.x,a.y,a.z),q:new T.Quaternion(b.x,b.y,b.z,b.w)}}}catch{}return null}
 function yawQuat(pose){const dir=V(0,0,-1).applyQuaternion(pose.q);return Q().setFromAxisAngle(V(0,1,0),Math.atan2(-dir.x,-dir.z))}
 function makeAnchor(pose){anchor={p:pose.p.clone(),q:yawQuat(pose)};uiAnchor={p:pose.p.clone(),q:anchor.q.clone()}}
 function followUI(pose,dt){if(!uiAnchor)return;const a=1-Math.exp(-11*dt);uiAnchor.p.lerp(pose.p,a);uiAnchor.q.slerp(yawQuat(pose),a)}
 function makeLabel(name,strings,width,height,W,H,accent=colors.teal){const m=makePlane(width,height,name,W,H);paintLabel(m,strings,accent);return m}
 function paintLabel(m,strings,accent=colors.teal){const{canvas,ctx,texture}=m.userData,W=canvas.width,H=canvas.height;gradientPanel(ctx,W,H,accent);const n=strings.length;strings.forEach((s,i)=>text(ctx,s,W/2,H*(i+1)/(n+1),n===1?Math.floor(H*.46):Math.min(76,H/(n+1)*.84),i===0?accent:'#f2faff',W-78));texture.needsUpdate=true}
 function cardTexture(mesh,n,k,isSource){const {canvas,ctx,texture}=mesh.userData,W=canvas.width,H=canvas.height;const accent=isSource?colors.gold:colors.teal;gradientPanel(ctx,W,H,accent,'#153e56f5','#241b49f3',10,40);
  const bodyX=34,bodyY=75,bodyW=W-68,bodyH=H-140;
  ctx.fillStyle='#edf8ff';rr(ctx,bodyX,bodyY,bodyW,bodyH,24);ctx.fill();ctx.strokeStyle='#92e8df';ctx.lineWidth=4;ctx.stroke();
  text(ctx,isSource?L('TU CARTA','你的卡片'):c.tr(c.kindLabels[k]),W/2,43,35,accent,W-80);
  if(k==='name'){text(ctx,n.letter+n.oct,W/2,bodyY+bodyH*.37,164,'#243d5c',bodyW-20);text(ctx,n.name,W/2,bodyY+bodyH*.73,70,'#304d6b',bodyW-20)}
  else if(k==='ear'){text(ctx,'♫',W/2,bodyY+bodyH*.32,155,'#266784',bodyW-30);text(ctx,L('Escucha','聽音'),W/2,bodyY+bodyH*.72,48,'#304d6b',bodyW-20)}
  else{let svg=k==='staff'?c.staff(n):c.keyboard(n);const image=new Image(),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));image.onload=()=>{try{if(!owned.has(mesh))return;const ratio=k==='staff'?148/140:160/116,amp=Math.min((bodyW-20)/ratio,bodyH-16),w=amp*ratio;ctx.drawImage(image,bodyX+(bodyW-w)/2,bodyY+(bodyH-amp)/2,w,amp);texture.needsUpdate=true}finally{URL.revokeObjectURL(url)}};image.onerror=()=>URL.revokeObjectURL(url);image.src=url}
  text(ctx,isSource?c.tr(c.kindLabels[k]):'✦',W/2,H-33,isSource?31:34,accent,W-65);texture.needsUpdate=true;
 }
 function makeCard(n,k,isSource=false){const m=makePlane(isSource?.35:.40,isSource?.42:.46,isSource?'Note-Link source card':'Note-Link flying card',512,590);m.userData.note=n;m.userData.kind=k;cardTexture(m,n,k,isSource);return m}
 function makeControl(label,action,x,y,z,w=.27,h=.115){const m=makeLabel('Note-Link '+action,[label],w,h,512,180,colors.blue);m.userData.action=action;m.userData.point=[x,y,z];controls.push(m);return m}
 function clearControls(){controls.forEach(remove);controls=[]}
 function clearCards(){targets.forEach(remove);targets=[];remove(query);query=null;fades.clear();available=[]}
 function spawnDecor(){if(decor.length)return;for(let i=0;i<20;i++){const phi=(i/20)*Math.PI*2;const m=makePlane(.11,.11,'Note-Link decorative glyph',128,128);const{ctx,texture}=m.userData;text(ctx,['♪','♫','♬','✦'][i%4],64,64,80,['#67dfbd','#c7b1ff','#92eaff','#ffd982'][i%4]);texture.needsUpdate=true;m.material.opacity=.32;m.userData.theta=phi;m.userData.baseRadius=2.8+Math.random()*.7;m.userData.height=-.35+Math.random()*1.5;decor.push(m)}}
 function layoutDecor(t){decor.forEach((m,i)=>{const a=m.userData.theta+t*.00009,rad=m.userData.baseRadius;visualAt(m,Math.cos(a)*rad,m.userData.height+Math.sin(t*.00065+i)*.13,Math.sin(a)*rad);m.quaternion.copy(anchor.q);m.material.opacity=(Math.abs(Math.cos(a))>.58||Math.sin(a)>.05)?.32:.12})}
 function resetDeck(review=null){pending++;clearCards();remove(panel);panel=null;remove(hud);hud=null;clearControls();deck=review?.length?c.mix(review):c.mix(c.all.slice(c.ranges[settings.range].ids[0],c.ranges[settings.range].ids[1]+1));idx=score=wrong=correct=streak=attempts=help=0;missed=new Set();phase='playing';finishPlayed=false;locked=false;clockStart=performance.now();nextAt=0;feedback=L('Elige la carta equivalente','找出相同音高的卡片');hud=makeLabel('Note-Link status',[title],1.22,.21,1280,260,colors.blue);makeControl(L('Menú','選單'),'exit',-.74,.66,-1.45,.24,.13);makeControl(L('Centrar','置中'),'recenter',.74,.66,-1.45,.24,.13);makeControl(L('Escuchar','聽音'),'listen',.30,-.60,-1.24,.19,.12);makeControl(L('Pista','提示'),'hint',-.30,-.60,-1.24,.19,.12);c.resumeAR(settings.mode);nextRound();updateHUD(true)}
 function nextRound(){if(phase!=='playing'||closed)return;if(idx>=deck.length){finish(true);return}clearCards();locked=false;attempts=0;current=deck[idx];const [a,b]=c.kinds(settings.mode);sourceKind=a;query=makeCard(current,a,true);query.userData.action='listen';
  const notes=c.pickTargets(current,{range:settings.range,options:settings.options});
  // Place the complete set in a real horizontal 360° ring, not an array in front.
  // Random starting azimuth and direction per round; coherent drift keeps cards from
  // clustering, while independent radial, height and angular changes make them lively.
  const step=Math.PI*2/notes.length;orbit={start:performance.now(),angle:Math.random()*Math.PI*2,dir:Math.random()<.5?-1:1,speed:.28+Math.random()*.15,wave:Math.random()*6.28};
  notes.forEach((note,i)=>{const m=makeCard(note,b(note)),a=(i+.10*(Math.random()*2-1))*step;
    m.userData.flight={angle:a,radius:2.08+Math.random()*.38,height:.06+Math.random()*.28,phase:Math.random()*6.28,turn:Math.random()*6.28,da:0,dr:0,dy:0,va:0,vr:0,vy:0,target:[0,0,0],change:0};targets.push(m)});
  if(sourceKind==='ear')c.tone(current,true);feedback=sourceKind==='ear'?L('Escucha y busca alrededor la nota','聽音並環顧四周尋找音符'):L('Gira y busca la carta de la misma nota','轉身尋找相同音高的卡片');updateHUD(true);
 }
 function fly(m,t,dt,pose){const f=m.userData.flight;if(t>f.change){f.change=t+360+Math.random()*840;f.target=[(Math.random()*2-1)*.12,(Math.random()*2-1)*.27,(Math.random()*2-1)*.22]}
  const damp=4.5,follow=9.0;f.va+=(follow*(f.target[0]-f.da)-damp*f.va)*dt;f.vr+=(follow*(f.target[1]-f.dr)-damp*f.vr)*dt;f.vy+=(follow*(f.target[2]-f.dy)-damp*f.vy)*dt;f.da+=f.va*dt;f.dr+=f.vr*dt;f.dy+=f.vy*dt;
  const time=Math.max(0,(t-orbit.start)/1000),drift=orbit.dir*(time*orbit.speed+.24*Math.sin(time*.66+orbit.wave)+.10*Math.sin(time*1.41+orbit.wave));
  const theta=orbit.angle+f.angle+drift+f.da+.08*Math.sin(time*(1.55+.25*Math.cos(f.turn))+f.phase);
  const rad=clamp(f.radius+f.dr+.18*Math.sin(time*1.13+f.turn),1.75,2.85),y=clamp(f.height+f.dy+.14*Math.sin(time*1.8+f.phase*1.6),-.12,.62);
  visualAt(m,Math.sin(theta)*rad,y,-Math.cos(theta)*rad);if(pose){m.lookAt(pose.p);m.rotateZ(Math.sin(time*1.7+f.phase)*.10)}
  const fade=fades.get(m);if(fade){const u=clamp((t-fade.start)/420,0,1);m.scale.setScalar(1+u*.36);m.material.opacity=1-u;if(u>=1)m.visible=false;}
 }
 let lastHUD='';
 function updateHUD(force=false){if(!hud)return;const sec=settings.timed?Math.max(0,Math.ceil(60-(performance.now()-clockStart)/1000)):null;let copy=[title,`${L('Estrellas','星星')} ${score}    ·    ${L('Notas','音符')} ${correct}/${deck.length}    ·    ${settings.timed?(sec+L(' s',' 秒')):(L('Racha','連勝')+' '+streak)}`,feedback];const key=copy.join('|');if(force||key!==lastHUD){lastHUD=key;paintLabel(hud,copy,settings.timed&&sec<=5?colors.wrong:colors.teal)}}
 function handleHit(ray,source){if(!ray||closed||!anchor)return;const hit=nearest(ray);fire(ray,hit,source);if(!hit)return;const m=hit.object;const action=m.userData.action;
  if(action==='exit'){session.end().catch(()=>close());return}if(action==='recenter'){anchor=null;return}if(action==='restart'){resetDeck();return}if(action==='review'){resetDeck(deck.filter((n,i)=>missed.has(n.id)||i>=idx));return}
  if(phase!=='playing'||locked||!current)return;
  if(action==='listen'){c.tone(current,true);return}if(action==='hint'){if(!query.userData.hinted){query.userData.hinted=true;help++;streak=0;missed.add(current.id)}const target=targets.find(a=>a.userData.note.id===current.id);if(target){target.material.color.set(0xb1ffd1);burstAt(target.position,0xaffecc,24,.25)}c.tone(current,true);feedback=L('Encuentra la carta iluminada','尋找發光卡片');updateHUD(true);return}
  if(!targets.includes(m)||m.visible===false)return;
  const note=m.userData.note;if(note.id===current.id){locked=true;correct++;idx++;const perfect=attempts===0&&!query.userData.hinted;streak=perfect?streak+1:0;const points=perfect?10+Math.min(5,streak-1)*2:5;score+=points;feedback=L('¡Perfecto! ','太棒了！')+c.label(note)+'  +'+points+' ★';m.material.color.set(0x9cffca);burstAt(m.position,0x80ffc8,65,.58);burstAt(m.position,0xffd57f,32,.42);fades.set(m,{start:performance.now()});if(c.soundEnabled())QuizSFX.play('correct');c.tone(note,sourceKind==='ear');nextAt=performance.now()+760;updateHUD(true)}
  else{wrong++;attempts++;streak=0;missed.add(current.id);feedback=L('¡Casi! Prueba con otra carta.','差一點！試試其他卡片。');m.material.color.set(0xff8989);m.userData.flash=performance.now()+380;burstAt(m.position,0xff5577,22,.20);if(c.soundEnabled())QuizSFX.play('wrong');updateHUD(true)}
 }
 function finish(win){if(phase!=='playing')return;phase='result';locked=true;clearCards();clearControls();remove(hud);hud=null;const acc=correct+wrong+help?Math.round(correct/(correct+wrong+help)*100):0;panel=makeLabel('Note-Link result',[win?L('✦ ¡MISIÓN CUMPLIDA!','✦ 任務完成！'):L('FIN DE LA EXPLORACIÓN','探索結束'),`${L('Notas','音符')} ${correct}/${deck.length}   ·   ${L('Estrellas','星星')} ${score}`,`${L('Precisión','正確率')} ${acc}%`,win?L('¡Has iluminado la constelación!','你點亮了星座！'):L('Puedes volver a practicar','再練習一次吧！')],1.19,.74,1440,880,win?colors.teal:colors.gold);makeControl(L('Otra aventura','再玩一次'),'restart',0,-.39,-1.52,.47,.17);makeControl(L('Menú','選單'),'exit',.47,-.39,-1.52,.33,.17);if(missed.size||idx<deck.length)makeControl(L('Repasar','複習'),'review',-.47,-.39,-1.52,.33,.17);if(!finishPlayed){finishPlayed=true;c.finishAR(score,win);if(win)for(let i=0;i<6;i++)burstAt((uiAnchor||anchor).p.clone().add(V((Math.random()-.5)*1.5,.4+Math.random()*.5,-1.8).applyQuaternion((uiAnchor||anchor).q)),i%2?0xa2ffe0:0xffe185,32,.62)}}
 function disposeObj(o){scene.remove(o);o.traverse?.(m=>{m.geometry?.dispose();if(m.material){const mats=Array.isArray(m.material)?m.material:[m.material];mats.forEach(x=>x.dispose())}})}
 function effects(t){for(let i=bolts.length-1;i>=0;i--){const b=bolts[i],u=clamp((t-b.start)/b.duration,0,1);b.group.position.copy(b.from).lerp(b.to,u);if(u>=1){disposeObj(b.group);bolts.splice(i,1)}}for(let i=bursts.length-1;i>=0;i--){const b=bursts[i],u=clamp((t-b.start)/b.duration,0,1),p=b.points.geometry.attributes.position.array;for(let j=0;j<b.vel.length;j++){let v=b.vel[j];p[j*3]=b.position.x+v.x*u;p[j*3+1]=b.position.y+v.y*u;p[j*3+2]=b.position.z+v.z*u}b.points.geometry.attributes.position.needsUpdate=true;b.points.material.opacity=1-u;b.ring.scale.setScalar(1+7*u);b.ring.material.opacity=(1-u)*.85;if(u>=1){disposeObj(b.points);disposeObj(b.ring);bursts.splice(i,1)}}}
 function trigger(src,ray,t,kind){if(!src||!ray)return;let s=pressStates.get(src);if(!s){s={pressed:false,last:-Infinity,suppress:false};pressStates.set(src,s)}if(kind==='selectstart'||kind==='gamepad'){if(s.pressed||t-s.last<150)return;s.pressed=true;s.suppress=true;s.last=t;handleHit(ray,src)}else if(kind==='select'){if(s.suppress){s.suppress=false;return}if(t-s.last<220)return;s.last=t;handleHit(ray,src)}}
 function select(e){const src=e.inputSource;if(!src)return;const t=performance.now();if(e.type==='selectend'){const state=pressStates.get(src);if(state){state.pressed=false;setTimeout(()=>{if(!state.pressed)state.suppress=false},280)}return}const ray=getRay(e.frame,src,ref);trigger(src,ray,t,e.type)}
 function render(t,frame){if(closed||!frame)return;const pose=viewer(frame);if(!pose)return;const dt=Math.min(.05,Math.max(.001,(t-(lastFrame||t))/1000));lastFrame=t;if(!anchor){makeAnchor(pose);spawnDecor();if(phase==='loading')resetDeck()}
  if(phase==='playing'){
   if(settings.timed&&t-clockStart>=60000&&idx<deck.length)finish(false);
   else if(locked&&nextAt&&t>=nextAt){nextAt=0;nextRound()}
  }
  followUI(pose,dt);
  if(phase==='playing'){if(query)visualAt(query,0,-.60,-1.20,uiAnchor);for(const m of targets){fly(m,t,dt,pose);if(m.userData.flash&&t>m.userData.flash){m.userData.flash=0;m.material.color.set(0xffffff)}}if(hud){visualAt(hud,0,.91,-1.82,uiAnchor);updateHUD()}}
  if(panel)visualAt(panel,0,.22,-1.72,uiAnchor);for(const m of controls){visualAt(m,...m.userData.point,uiAnchor)}layoutDecor(t);available=(phase==='playing'?[...controls,query,...(locked?[]:targets)]:controls).filter(m=>m?.visible);scene.updateMatrixWorld(true);
  const seen=new Set(session.inputSources||[]);for(const src of seen){if(src.targetRayMode==='screen')continue;let r=records.get(src);if(!r){r=makeAim(src);records.set(src,r)}const ray=getRay(frame,src,ref);updateAim(r,ray);const pressed=!!src.gamepad?.buttons?.[0]?.pressed;let st=pressStates.get(src);if(pressed&&ray)trigger(src,ray,t,'gamepad');else if(st?.pressed){st.pressed=false;setTimeout(()=>{if(!st.pressed)st.suppress=false},280)}}
  for(const [src,r] of records)if(!seen.has(src)){if(r.g)disposeObj(r.g);disposeObj(r.beam);disposeObj(r.reticle);records.delete(src)}effects(t);renderer.render(scene,camera);
 }
 function close(){if(closed)return;closed=true;renderer?.setAnimationLoop(null);for(const type of ['selectstart','select','selectend'])session.removeEventListener(type,select);QuizSFX.stop();clearCards();clearControls();for(const m of [...owned])remove(m);for(const r of records.values()){if(r.g)disposeObj(r.g);disposeObj(r.beam);disposeObj(r.reticle)}records.clear();for(const b of bolts)disposeObj(b.group);for(const b of bursts){disposeObj(b.points);disposeObj(b.ring)}renderer?.domElement.remove();renderer?.dispose();c.leaveAR();onClose?.()}
 try{scene=new T.Scene();scene.add(new T.HemisphereLight(0xe9f9ff,0x102536,2.1));const directional=new T.DirectionalLight(0xffffff,1.55);directional.position.set(1,3,2);scene.add(directional);camera=new T.PerspectiveCamera(70,innerWidth/innerHeight,.01,50);renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setClearColor(0x000000,0);renderer.outputEncoding=T.sRGBEncoding;renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));renderer.setSize(innerWidth,innerHeight);renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');renderer.domElement.className='quest-canvas';document.body.append(renderer.domElement);session.addEventListener('end',close,{once:true});for(const type of ['selectstart','select','selectend'])session.addEventListener(type,select);c.enterAR(settings.mode);QuizSFX.unlock();await renderer.xr.setSession(session);ref=renderer.xr.getReferenceSpace();if(closed)return;renderer.setAnimationLoop(render);
 // Test hook is only available in localhost, never on the published site.
 if(location.hostname==='127.0.0.1'||location.hostname==='localhost')window.__noteLinkAR={get:()=>({scene,camera,anchor,targets,query,phase,idx,score,wrong,correct,current,controls,available,feedback,clockStart,renderer,bolts,bursts}),setTime:t=>{clockStart=t},end:()=>session.end()};
 }catch(error){try{await session.end()}catch{}close();throw error}
}
