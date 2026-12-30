/* Original procedural geometry, no external art assets. */
(()=>{'use strict';let world={setMode(){},pulse(){},fireworks(){},setEffects(){},setCount(){},hideSlot(){},vanish(){},alignTargets(){},attack(){},clearAttack(){},dispose(){}};window.NovaWorld=world;if(!window.THREE)return;try{
const T=THREE,canvas=document.querySelector('#scene'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new T.Scene();scene.fog=new T.FogExp2(0x071325,.034);
const camera=new T.PerspectiveCamera(42,1,.1,120);camera.position.set(0,5.6,13.8);camera.lookAt(0,1.6,0);
scene.add(new T.HemisphereLight(0xbdeeff,0x243451,3.0));const sun=new T.DirectionalLight(0x9fe5ff,4.0);sun.position.set(6,7,8);scene.add(sun);const rim=new T.PointLight(0x9d74ff,24,28,2);rim.position.set(-5,3,-4);scene.add(rim);
let mode='home',effects=true,prev=0,sceneGroup,hero,mini=[],rings=[],particles=[],pulseEnd=0,burstEnd=0,attackBot=null,attackUntil=0,bolt=null,vanishes=[];
const mat=(color,metalness=.6,roughness=.28,emissive=0x000000,intensity=0)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:intensity});
const white=mat(0xc8e7f2,.65,.25),dark=mat(0x15273b,.6,.35),black=mat(0x071421,.35,.3),chrome=mat(0x80a1b7,.9,.16),vio=mat(0xb0a0ff,.45,.28,0x8959ff,1.25);
const geo={sphere:new T.SphereGeometry(1,28,20),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,24),caps:new T.CapsuleGeometry(.5,.8,4,12),torus:new T.TorusGeometry(1,.018,8,80)};
function mesh(parent,geometry,material,x,y,z,sx=1,sy=sx,sz=sx){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
function robot(parent,color,scale=1){const group=new T.Group();group.scale.setScalar(scale);parent.add(group);const glow=new T.MeshBasicMaterial({color,toneMapped:false}),body=mat(0x98b7d0,.75,.22);let r={group,glow,arms:[],eyes:[],baseY:0};
 // rounded armored torso, floating head, visor and luminous chest
 mesh(group,geo.sphere,body,0,1.23,0,.68,.76,.44);mesh(group,geo.sphere,dark,0,1.18,.27,.54,.56,.27);
 const core=mesh(group,new T.IcosahedronGeometry(.27,1),glow,0,1.27,.53,.76,.76,.76);r.core=core;
 mesh(group,geo.torus,chrome,0,1.27,.52,.33,.33,.33);mesh(group,geo.cylinder,dark,0,.59,0,.43,.16,.43);mesh(group,geo.torus,glow,0,.54,0,.48,.48,.48).rotation.x=Math.PI/2;
 const head=new T.Group();head.position.y=2.15;group.add(head);r.head=head;
 mesh(head,geo.sphere,white,0,0,0,.66,.55,.49);mesh(head,geo.sphere,dark,0,0,.23,.57,.39,.33);mesh(head,geo.sphere,black,0,-.015,.33,.48,.31,.26);
 for(let i of [-1,1]){let eye=mesh(head,geo.sphere,glow,i*.18,.04,.56,.085,.12,.038);r.eyes.push(eye);mesh(head,geo.sphere,chrome,i*.64,-.03,0,.16,.23,.14);mesh(head,geo.sphere,glow,i*.72,-.03,.02,.08,.13,.08)}
 mesh(head,geo.cylinder,chrome,.03,.62,0,.025,.18,.025);mesh(head,geo.sphere,glow,.03,.74,0,.068,.068,.068);mesh(head,geo.sphere,dark,0,-.24,.52,.14,.035,.025);
 for(let k of [-1,1]){const arm=new T.Group();arm.position.set(k*.60,1.45,0);arm.rotation.z=k*.25;group.add(arm);r.arms.push(arm);mesh(arm,geo.sphere,chrome,0,0,0,.20,.23,.20);mesh(arm,geo.cylinder,white,0,-.28,0,.15,.44,.15);mesh(arm,geo.torus,glow,0,-.34,0,.15,.15,.15).rotation.x=Math.PI/2;mesh(arm,geo.sphere,dark,0,-.57,.01,.17,.19,.15)}
 for(let k of [-1,1]){mesh(group,geo.cylinder,chrome,k*.25,.36,0,.13,.42,.13);mesh(group,geo.sphere,white,k*.25,.15,.11,.21,.14,.27);mesh(group,geo.sphere,glow,k*.25,.13,.30,.11,.048,.045)}
 return r}
const stars=new T.BufferGeometry(),starArray=new Float32Array(400*3);let seed=123456;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}for(let i=0;i<400;i++){starArray[i*3]=(rnd()-.5)*95;starArray[i*3+1]=rnd()*42-5;starArray[i*3+2]=-12-rnd()*45}stars.setAttribute('position',new T.BufferAttribute(starArray,3));scene.add(new T.Points(stars,new T.PointsMaterial({color:0xc2ecff,size:.07,transparent:true,opacity:.8,sizeAttenuation:true})));
const colors={home:0x5de9ff,math:0xffbd63,notes:0x57e9ff,memory:0xbd84ff,settings:0x6da6e8,rank:0x72f4ba};
function ring(parent,r,pos,material,rx=Math.PI/2){let g=mesh(parent,geo.torus,material,...pos,r,r,r);g.rotation.x=rx;return g}
function clean(g){if(!g)return;g.traverse(o=>{if(o.isMesh&&o.geometry&&!Object.values(geo).includes(o.geometry))o.geometry.dispose()});scene.remove(g)}
function build(m){clean(sceneGroup);sceneGroup=new T.Group();scene.add(sceneGroup);rings=[];mini=[];hero=null;attackBot=null;attackUntil=0;bolt=null;vanishes=[];const col=colors[m]||colors.home,glow=new T.MeshBasicMaterial({color:col,toneMapped:false}),floor=mat(0x1d3852,.82,.39),floor2=mat(0x0d1f39,.55,.45);let gameplay=['math','notes','memory'].includes(m);
 // Central metallic stage, segmented landing markings and suspended energy rings
 mesh(sceneGroup,geo.cylinder,floor2,0,-.55,0,7.4,.74,7.4);mesh(sceneGroup,geo.cylinder,floor,0,-.19,0,6.8,.22,6.8);
 rings.push(ring(sceneGroup,6.5,[0,-.06,0],glow));rings.push(ring(sceneGroup,3.7,[0,-.04,0],glow));
 for(let k=0;k<16;k++){const a=k*Math.PI/8;const pad=mesh(sceneGroup,geo.box,chrome,Math.cos(a)*5.7,-.015,Math.sin(a)*5.7,.48,.045,1.1);pad.rotation.y=-a+Math.PI/2}
 const gl=new T.GridHelper(16,30,col,0x2a4660);gl.position.y=-.065;sceneGroup.add(gl);
 // Giant planet or distant crystalline landscape, depending on game world.
 if(m==='memory'){for(let i=0;i<14;i++){let a=i*2.39;let rad=7.8+(i%4)*1.3;let crystal=mesh(sceneGroup,new T.ConeGeometry(.46,2+(i%5)*.8,5),mat(0x9580ff,.55,.32,0x7358dd,.45),Math.cos(a)*rad,.2+(i%3)*.4,Math.sin(a)*rad-4,1,1,1);crystal.rotation.z=(i%2?.17:-.19)}}
 else if(m==='math'){for(let i=0;i<11;i++){let x=(i-5)*2.1;let y=1+i%4*.7;mesh(sceneGroup,geo.box,floor2,x,y,-10,1.25,y*2,.9);for(let n=0;n<3;n++)mesh(sceneGroup,geo.box,glow,x,y*.5+n*.45,-9.52,.62,.045,.02)}}
 else {const planet=mesh(sceneGroup,new T.SphereGeometry(1,48,32),mat(0x375ca4,.16,.7,0x16416c,.3),6,5,-11,3.4,3.4,3.4);planet.rotation.y=.5;const orbit=ring(sceneGroup,4.7,[6,5,-11],mat(0x80a8da,.3,.55,0x223d78,.5),1.2);orbit.rotation.z=.35;for(let i=0;i<6;i++)ring(sceneGroup,2.8+i*.18,[6,5,-11],mat(0x5d91d0,.1,.7),Math.PI/2)}
 // Station pylons and holographic strips. Leave middle of gameplay uncluttered for question.
 for(let i of [-1,1]){mesh(sceneGroup,geo.box,floor2,i*6.2,1.10,-4.0,.48,2.6,.6);mesh(sceneGroup,geo.box,glow,i*6.2,1.1,-3.66,.08,2.05,.05);mesh(sceneGroup,geo.box,chrome,i*6.2,2.5,-4,.71,.22,.71)}
 if(gameplay){hero=robot(sceneGroup,col,.85);hero.group.position.set(0,.1,-.7);hero.baseY=.1;hero.group.visible=m==='memory';attackBot=robot(sceneGroup,0xff556e,1.3);attackBot.group.position.set(0,.1,.15);attackBot.baseY=.1;attackBot.group.visible=false;attackBot.head.rotation.x=.07;for(let k=0;k<10;k++){let a=(k-4.5)*.28;let b=robot(sceneGroup,[0x62e6ff,0xd398ff,0xffd47e,0x73edb6,0xff91b7][k%5],.39);b.group.position.set((k-4.5)*1.27,.04,2.0+Math.abs(a)*.38);b.baseY=.04;if(m==="memory"){let gem=mesh(b.group,new T.OctahedronGeometry(.23),b.glow,0,2.9,0,1,1.5,1);gem.rotation.z=.2}else if(m==="notes"){let orb=ring(b.group,.42,[0,1.3,0],b.glow);orb.rotation.y=.4}mini.push(b)}}
 else{hero=robot(sceneGroup,0x73e9ff,1.67);hero.group.position.set(3.55,.08,.25);hero.baseY=.08;rings.push(ring(sceneGroup,1.75,[3.55,.05,.25],glow))}
 camera.position.set(gameplay?0:0,gameplay?5.4:5.7,gameplay?13:14);camera.lookAt(gameplay?0:0.4,gameplay?1.6:1.8,0);
}
function resize(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();build('home');
const pGeo=new T.BufferGeometry(),pArray=new Float32Array(160*3),pVel=new Float32Array(160*3);pGeo.setAttribute('position',new T.BufferAttribute(pArray,3));const pMat=new T.PointsMaterial({size:.13,vertexColors:true,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending});const pColors=new Float32Array(160*3);pGeo.setAttribute('color',new T.BufferAttribute(pColors,3));const pSystem=new T.Points(pGeo,pMat);pSystem.visible=false;scene.add(pSystem);
function burst(color,count=160,at=null){const col=new T.Color(color);for(let i=0;i<160;i++){pArray[i*3]=at?at.x:hero?hero.group.position.x:0;pArray[i*3+1]=at?at.y:1.7;pArray[i*3+2]=at?at.z:0;pVel[i*3]=(rnd()-.5)*8;pVel[i*3+1]=rnd()*6+1;pVel[i*3+2]=(rnd()-.5)*5;let cc=i%3===0?new T.Color(0xffda7a):i%3===1?col.clone():new T.Color(0xd3a8ff);pColors[i*3]=cc.r;pColors[i*3+1]=cc.g;pColors[i*3+2]=cc.b}pGeo.attributes.color.needsUpdate=true;pGeo.attributes.position.needsUpdate=true;pSystem.visible=true;pMat.opacity=1;burstEnd=performance.now()+2400}
const baseScale=.39,ray=new T.Raycaster(),floorPlane=new T.Plane(new T.Vector3(0,1,0),-.04);
function clearAttack(){if(attackBot)attackBot.group.visible=false;attackUntil=0;if(bolt){sceneGroup?.remove(bolt);bolt.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});bolt=null}}
world.setMode=m=>{if(m!==mode){clearAttack();mode=m;build(m)}};
world.setEffects=v=>{effects=v};world.clearAttack=clearAttack;
world.setCount=n=>{mini.forEach((b,i)=>{b.group.visible=i<n;b.group.scale.setScalar(baseScale);b.group.userData.gone=false;if(i<n){b.group.position.x=(i-(n-1)/2)*(n>6?1.27:1.45);b.group.position.z=3.0-Math.abs(i-(n-1)/2)*.38}});vanishes=[]};
world.alignTargets=targets=>{camera.updateMatrixWorld();targets.forEach(([x,y],i)=>{if(!mini[i])return;ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);let p=new T.Vector3();if(ray.ray.intersectPlane(floorPlane,p)&&Math.abs(p.x)<14&&p.z<11&&p.z>-10){mini[i].group.position.x=p.x;mini[i].group.position.z=p.z}})};
world.hideSlot=i=>{const b=mini[i];if(b){b.group.userData.gone=true;b.group.visible=false}};
world.vanish=i=>{const b=mini[i];if(!b||b.group.userData.gone)return;b.group.userData.gone=true;if(!effects){b.group.visible=false;return}const pos=b.group.position.clone();pos.y+=.55;burst(0x9deaff,160,pos);vanishes.push({r:b,start:performance.now()})};
world.attack=()=>{clearAttack();if(!effects||!attackBot)return;attackBot.group.visible=true;attackUntil=performance.now()+720;attackBot.group.scale.setScalar(1.05);attackBot.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*.86);
 bolt=new T.Group();sceneGroup.add(bolt);let path=[new T.Vector3(0,1.7,.65)];const n=11;for(let i=1;i<=n;i++){let f=i/n;path.push(new T.Vector3((i===n?0:(rnd()-.5)*.8)*Math.sin(f*Math.PI),1.7+f*.9+(i===n?0:(rnd()-.5)*.62),.65+f*10.4))}
 const bright=new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.92}),outer=new T.LineBasicMaterial({color:0xff557e,transparent:true,opacity:.8});bolt.add(new T.Line(new T.BufferGeometry().setFromPoints(path),bright));
 for(let k=0;k<4;k++){let pts=path.map((p,i)=>new T.Vector3(p.x+(i===0?0:(rnd()-.5)*.22),p.y+(i===0?0:(rnd()-.5)*.28),p.z));bolt.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),outer.clone()))}
 const point=new T.PointLight(0xff496a,18,14,2);point.position.set(0,2.1,2.4);bolt.add(point);
};
world.pulse=(ok,index=-1)=>{if(!effects)return;pulseEnd=performance.now()+450;if(hero&&hero.group.visible){hero.eyes.forEach(e=>e.scale.y=ok?.19:.06);hero.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(ok?.85:.05))}if(index>=0&&mini[index%mini.length])mini[index%mini.length].group.userData.flash=performance.now()+380};world.fireworks=()=>{if(effects)burst(0x84f2ff)};
function frame(t){requestAnimationFrame(frame);if(document.hidden)return;let dt=Math.min(.033,(t-prev)/1000||.016);prev=t;let phase=t*.001;if(attackUntil){if(t>=attackUntil)clearAttack();else if(attackBot){let f=1-(attackUntil-t)/720;attackBot.group.scale.setScalar(1.05+.28*Math.sin(Math.PI*f));attackBot.group.position.y=.1+.38*Math.sin(Math.PI*f);if(bolt)bolt.visible=true}}
 vanishes=vanishes.filter(v=>{let f=(t-v.start)/340;if(f>=1){v.r.group.visible=false;return false}v.r.group.scale.setScalar(baseScale*(1-.82*f));return true});
 if(hero){hero.group.position.y=hero.baseY+Math.sin(phase*2)*.10;hero.head.rotation.y=Math.sin(phase*.75)*.14;hero.core.rotation.y=phase*.6;if(t>pulseEnd){hero.eyes.forEach(e=>e.scale.y=.12);hero.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(.25+.07*Math.sin(phase*2+i)))}else{hero.group.position.y+=Math.sin((pulseEnd-t)*.012)*.22}hero.group.rotation.y=Math.sin(phase*.5)*.08}mini.forEach((b,i)=>{b.group.position.y=b.baseY+.05*Math.sin(phase*2+i);b.head.rotation.y=Math.sin(phase+i)*.15;if(b.group.userData.flash>t)b.group.position.y+=.23*Math.sin((b.group.userData.flash-t)*.008);});if(pSystem.visible){for(let i=0;i<160;i++){pVel[i*3+1]-=5.8*dt;for(let j=0;j<3;j++)pArray[i*3+j]+=pVel[i*3+j]*dt}pGeo.attributes.position.needsUpdate=true;pMat.opacity=Math.max(0,(burstEnd-t)/1500);if(t>burstEnd)pSystem.visible=false}
 renderer.render(scene,camera)}requestAnimationFrame(frame);
}catch(e){console.warn('3D unavailable; menus remain playable',e)}})();
