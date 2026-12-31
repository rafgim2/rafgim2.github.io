/* Original procedural geometry, no external art assets. */
(()=>{'use strict';let world={setMode(){},setEdition(){},pulse(){},fireworks(){},setEffects(){},setCount(){},hideSlot(){},vanish(){},alignTargets(){},attack(){},clearAttack(){},resultDance(){},stopResultDance(){},dispose(){}};window.NovaWorld=world;if(!window.THREE)return;try{
const T=THREE,canvas=document.querySelector('#scene'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new T.Scene();scene.fog=new T.FogExp2(0x071325,.034);
const camera=new T.PerspectiveCamera(42,1,.1,120);camera.position.set(0,5.6,13.8);camera.lookAt(0,1.6,0);
const ambient=new T.HemisphereLight(0xbdeeff,0x243451,3.0);scene.add(ambient);const sun=new T.DirectionalLight(0x9fe5ff,4.0);sun.position.set(6,7,8);scene.add(sun);const rim=new T.PointLight(0x9d74ff,24,28,2);rim.position.set(-5,3,-4);scene.add(rim);
let hudFlags=[];
let edition='nova',mode='home',effects=true,prev=0,sceneGroup,hero,mini=[],rings=[],particles=[],pulseEnd=0,burstEnd=0,attackBot=null,attackUntil=0,bolt=null,vanishes=[];
const mat=(color,metalness=.6,roughness=.28,emissive=0x000000,intensity=0)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:intensity});
const white=mat(0xc8e7f2,.65,.25),dark=mat(0x15273b,.6,.35),black=mat(0x071421,.35,.3),chrome=mat(0x80a1b7,.9,.16),vio=mat(0xb0a0ff,.45,.28,0x8959ff,1.25);
const geo={sphere:new T.SphereGeometry(1,28,20),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,24),caps:new T.CapsuleGeometry(.5,.8,4,12),torus:new T.TorusGeometry(1,.018,8,80)};
function mesh(parent,geometry,material,x,y,z,sx=1,sy=sx,sz=sx){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
function robot(parent,color,scale=1){if(edition==='classic')return originalCharacter(parent,color,scale)||skeleton(parent,color,scale);const group=new T.Group();group.scale.setScalar(scale);parent.add(group);const glow=new T.MeshBasicMaterial({color,toneMapped:false}),body=mat(0x98b7d0,.75,.22);let r={group,glow,arms:[],eyes:[],baseY:0};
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
// Load the original UE4 meshes, textures, animation clips and room placements.
const classicModels={};let classicLoading=null,classicLoaded=false,classicRoomReady=false;const roomNameFor=(m,gameplay)=>gameplay?(m==='memory'?'room-memory':m==='notes'?'room-notes':'room-game'):'room-menu';
function loadClassicAssets(){if(classicLoading)return classicLoading;const tools=window.ClassicThreeTools;if(!tools?.GLTFLoader)return Promise.resolve(false);const loader=new tools.GLTFLoader();const names=['room-menu','room-game','room-memory','room-notes','guard','mage','grunt','dance-math','dance-notes','dance-memory'];classicLoading=Promise.all(names.map(async n=>{let g=await loader.loadAsync('classic-art/'+n+'.glb');g.scene.traverse(o=>{if(o.isMesh){o.userData.classicOriginal=true;o.frustumCulled=false;if(o.material){o.material.side=T.DoubleSide;o.material.roughness=.85}}});classicModels[n]=g;if(edition==='classic'&&!classicRoomReady&&!document.body.classList.contains('playing')&&n===roomNameFor(mode,['math','notes','memory'].includes(mode)))build(mode)})).then(()=>{classicLoaded=true;document.body.dataset.classicAssets='original';if(edition==='classic'&&!classicRoomReady&&!document.body.classList.contains('playing'))build(mode);return true}).catch(e=>{console.warn('Original classic assets not yet available',e);classicLoading=null;return false});return classicLoading}
function playOriginal(r,name,once=false){if(!r?.mixer)return;let a=r.actions[name];if(!a)return;if(r.action!==a){r.action?.stop();r.action=a}a.reset();a.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);a.clampWhenFinished=once;a.play()}
function originalCharacter(parent,color,scale,forced=null){let name=forced||(scale<.5?'grunt':scale>1.5?'guard':'mage');let src=classicModels[name];if(!src)return null;let group=new T.Group();group.scale.setScalar(scale);parent.add(group);const model=window.ClassicThreeTools.clone(src.scene);let size=name==='guard'||name.startsWith('dance-')?2.09:1.74;model.scale.setScalar(2.6/size);group.add(model);const mixer=new T.AnimationMixer(model),actions={};src.animations.forEach(a=>actions[a.name]=mixer.clipAction(a));const r={group,glow:new T.MeshBasicMaterial({color,toneMapped:false}),head:new T.Object3D(),core:new T.Object3D(),arms:[],eyes:[],baseY:0,mixer,actions,original:true,model,name};playOriginal(r,Object.keys(actions)[0]);return r}
function originalRoom(m,gameplay){const name=roomNameFor(m,gameplay);const src=classicModels[name];if(!src)return false;const room=src.scene.clone(true);// The cooked levels contain scroll actors parked in mid-air. Only show a diploma
// in the separate successful-result scene. Replace those props with grounded
// stacks of books using the exact original game's book geometry and materials.
const stacks=[];room.traverse(o=>{if(/^SM_Prop_Scroll_01_/.test(o.name))o.visible=false;if(/^SM_Prop_BookPile_0[13]_/.test(o.name))stacks.push(o)});
function bookPile(template,x,y,z,yaw,scale=1){if(!template)return;const book=template.clone(true);book.name='Decorative_BookStack';book.visible=true;book.matrixAutoUpdate=true;book.position.set(x,y,z);book.rotation.set(0,yaw,0);book.scale.setScalar(scale);room.add(book)}
const first=stacks[0],last=stacks.at(-1);
if(name==='room-menu'){bookPile(first,.45,1.4,7.58,.26,1);bookPile(last,4.35,0,6.12,-.15,1.18)}
else if(name==='room-memory'){bookPile(first,-4.75,1.324,15.38,.2,1)}
else{bookPile(first,-5.2,1.698,15.34,.2,1.25)}sceneGroup.add(room);
if(gameplay){
 const pair=({"room-game":[1680,1681],"room-notes":[1767,1768],"room-memory":[1960,1961]})[name];
 hudFlags=(pair||[]).map((id,i)=>{
  const source=room.getObjectByName('SM_Prop_Banner_Small_01_'+id);if(!source)return null;
  const flag=source.clone(true);flag.matrixAutoUpdate=true;flag.position.set(0,0,0);flag.rotation.set(0,0,i===0?Math.PI/2:-Math.PI/2);flag.scale.set(1,1,1);flag.updateMatrix();
  const group=new T.Group();group.add(flag);group.visible=false;sceneGroup.add(group);
  return {source,flag,group,i};
 }).filter(Boolean);
}
const warm=new T.PointLight(0xffcb83,27,19,2);warm.position.set(-4,4,5);sceneGroup.add(warm);const fill=new T.PointLight(0xffd5ab,18,16,2);fill.position.set(4,4,8);sceneGroup.add(fill);return true}
// Classic web adaptation, based on the medieval room and skeleton mage of the original project.
const ivory=mat(0xe4d6aa,.02,.85),boneDark=mat(0xbcb08a,.05,.79),socket=mat(0x30291f,.02,.92),wood=mat(0x553218,.06,.85),woodLight=mat(0x87613a,.03,.87),stone=mat(0x676056,.03,.95),iron=mat(0x574b39,.45,.65);
const skullGeo=new T.IcosahedronGeometry(1,1),boneGeo=new T.CylinderGeometry(1,1,1,7),crystalGeo=new T.OctahedronGeometry(.2),flameGeo=new T.ConeGeometry(.15,.55,7);
function skeleton(parent,color,scale){const group=new T.Group();group.scale.setScalar(scale);parent.add(group);const glow=new T.MeshBasicMaterial({color,toneMapped:false}),cloth=mat(color,.04,.89);const r={group,glow,arms:[],eyes:[],baseY:0};
 // Spine, pelvis, ribs, and jointed limbs.
 mesh(group,boneGeo,boneDark,0,1.15,0,.095,1.27,.09);
 for(let i=0;i<5;i++){const y=1.16+i*.14,w=.40-i*.035;let a=mesh(group,geo.torus,ivory,0,y,0,w,w*.6,w);a.rotation.x=Math.PI/2}
 mesh(group,skullGeo,boneDark,0,.76,0,.33,.23,.22);mesh(group,geo.box,ivory,0,1.58,.12,.17,.48,.12);
 const head=new T.Group();head.position.y=2.14;group.add(head);r.head=head;
 mesh(head,skullGeo,ivory,0,.04,0,.49,.50,.40);mesh(head,geo.box,ivory,0,-.31,.10,.53,.23,.43);
 mesh(head,geo.box,socket,0,-.25,.331,.46,.085,.025);for(let z=-2;z<=2;z++)mesh(head,geo.box,ivory,z*.083,-.24,.354,.057,.12,.04);
 mesh(head,skullGeo,socket,0,-.10,.358,.075,.11,.045);
 for(let k of [-1,1]){mesh(head,skullGeo,socket,k*.19,.01,.30,.15,.15,.12);r.eyes.push(mesh(head,skullGeo,glow,k*.19,.01,.40,.047,.047,.018));
 const a=new T.Group();a.position.set(k*.37,1.65,0);a.rotation.z=k*.25;group.add(a);r.arms.push(a);mesh(a,skullGeo,ivory,0,0,0,.13,.13,.13);mesh(a,boneGeo,ivory,0,-.22,0,.075,.45,.075);mesh(a,skullGeo,boneDark,0,-.46,0,.12,.12,.12);mesh(a,boneGeo,ivory,-.042,-.63,0,.048,.34,.045);mesh(a,boneGeo,ivory,.042,-.63,0,.048,.34,.045);mesh(a,skullGeo,ivory,0,-.83,0,.11,.15,.10);
 mesh(group,boneGeo,ivory,k*.18,.49,0,.085,.50,.085);mesh(group,skullGeo,boneDark,k*.18,.31,0,.11,.11,.11);mesh(group,boneGeo,ivory,k*.18,.16,0,.07,.29,.07);mesh(group,geo.box,ivory,k*.18,.055,.12,.20,.11,.38)}
 r.core=mesh(group,crystalGeo,glow,0,1.46,.26,.45,.45,.45);
 if(scale>1){mesh(group,new T.ConeGeometry(.57,.74,7),cloth,0,2.77,0);mesh(group,geo.cylinder,cloth,0,2.43,0,.66,.08,.66);mesh(group,geo.box,cloth,0,1.04,-.24,.70,1.42,.09);mesh(group,geo.box,wood,.75,1.1,.12,.10,2.1,.10);mesh(group,crystalGeo,glow,.75,2.23,.12,1,1.5,1)}
 return r}
function medievalRoom(m,gameplay,col){const g=sceneGroup;const warm=new T.MeshBasicMaterial({color:0xffb74f,toneMapped:false}),red=mat(0x9b3440,.02,.94),blue=mat(0x354f83,.03,.92);
 // Timber flooring, stone walls and ceiling beams.
 for(let i=0;i<18;i++)mesh(g,geo.box,i%2?wood:woodLight,(i-8.5)*.88,-.14,-1,.86,.27,20);
 mesh(g,geo.box,stone,0,3,-9.6,17,6,.45);
 for(let i of [-1,1])mesh(g,geo.box,stone,i*8,3,-2,.45,6,16);
 for(let y=.4;y<6;y+=.8){for(let x=-7.6;x<8;x+=1.51)mesh(g,geo.box,stone,x+(Math.round(y/.8)%2)*.4,y,-9.25,1.45,.75,.22)}
 for(let i of [-1,1]){let x=i*6.9;mesh(g,geo.box,wood,x,2.9,-8.8,.33,5.8,.9);mesh(g,geo.box,wood,x,4.9,-5,.34,.33,8);
 // Bookcases with multicoloured spines and shelves.
 const bx=i*4.3;mesh(g,geo.box,wood,bx,1.65,-8.6,2.1,3.3,.73);for(let y=.45;y<3.25;y+=.81){mesh(g,geo.box,woodLight,bx,y,-8.12,2.14,.12,.75);for(let j=0;j<9;j++){let h=.34+(j%4)*.08;mesh(g,geo.box,[red,blue,woodLight,ivory][j%4],bx-.86+j*.21,y+.09+h/2,-7.95,.16,h,.30)}}
 // Tall banners, brass sconces and candles.
 mesh(g,geo.box,i<0?red:blue,i*2.7,3.75,-8.95,1.5,2.3,.12);mesh(g,geo.box,woodLight,i*2.7,4.98,-8.8,1.72,.10,.12);
 for(let k=0;k<2;k++){const tx=i*(5.6+k*1.65),tz=-6.2+k*3.1;mesh(g,geo.box,wood,tx,1.4,tz,.13,2.8,.13);mesh(g,geo.cylinder,iron,tx,2.8,tz,.25,.14,.25);mesh(g,flameGeo,warm,tx,3.08,tz,1,1,1);const light=new T.PointLight(0xff9a35,17,9,2);light.position.set(tx,3.1,tz+.4);g.add(light)}
 }
 mesh(g,geo.box,red,0,-.004,1.2,5.6,.035,7.8);for(let i of [-1,1])mesh(g,geo.box,woodLight,i*2.7,.018,1.2,.08,.025,7.7);
 for(let z=-8;z<3;z+=3)mesh(g,geo.box,wood,0,5.6,z,16.3,.35,.45);
 if(m==='notes'){mesh(g,geo.box,wood,0,1,-7,3.3,1.8,.9);for(let k=0;k<12;k++)mesh(g,geo.box,k%5===1||k%5===3?socket:ivory,(k-5.5)*.24,.96,-6.49,.22,.11,.48)}
}
const stars=new T.BufferGeometry(),starArray=new Float32Array(400*3);let seed=123456;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}for(let i=0;i<400;i++){starArray[i*3]=(rnd()-.5)*95;starArray[i*3+1]=rnd()*42-5;starArray[i*3+2]=-12-rnd()*45}stars.setAttribute('position',new T.BufferAttribute(starArray,3));const starfield=new T.Points(stars,new T.PointsMaterial({color:0xc2ecff,size:.07,transparent:true,opacity:.8,sizeAttenuation:true}));scene.add(starfield);
const colors={home:0x5de9ff,math:0xffbd63,notes:0x57e9ff,memory:0xbd84ff,settings:0x6da6e8,rank:0x72f4ba};
function ring(parent,r,pos,material,rx=Math.PI/2){let g=mesh(parent,geo.torus,material,...pos,r,r,r);g.rotation.x=rx;return g}
function clean(g){if(!g)return;g.traverse(o=>{if(o.isMesh&&o.geometry&&!o.userData.classicOriginal&&![...Object.values(geo),skullGeo,boneGeo,crystalGeo,flameGeo].includes(o.geometry))o.geometry.dispose()});scene.remove(g)}
function build(m){hudFlags=[];delete document.body.dataset.hudFlags;clean(sceneGroup);sceneGroup=new T.Group();scene.add(sceneGroup);rings=[];mini=[];hero=null;attackBot=null;attackUntil=0;bolt=null;vanishes=[];const col=colors[m]||colors.home,glow=new T.MeshBasicMaterial({color:col,toneMapped:false}),floor=mat(0x1d3852,.82,.39),floor2=mat(0x0d1f39,.55,.45);let gameplay=['math','notes','memory'].includes(m);
 classicRoomReady=false;if(edition==='classic'){classicRoomReady=originalRoom(m,gameplay);if(!classicRoomReady)medievalRoom(m,gameplay,col)}else{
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
 }
 if(gameplay){hero=robot(sceneGroup,col,.85);hero.group.position.set(0,.1,-.7);hero.baseY=.1;hero.group.visible=edition==='classic'?false:m==='memory';attackBot=robot(sceneGroup,0xff556e,1.3);attackBot.group.position.set(0,.1,.15);attackBot.baseY=.1;attackBot.group.visible=false;attackBot.head.rotation.x=.07;for(let k=0;k<10;k++){let a=(k-4.5)*.28;let b=robot(sceneGroup,[0x62e6ff,0xd398ff,0xffd47e,0x73edb6,0xff91b7][k%5],.39);b.group.position.set((k-4.5)*1.27,.04,2.0+Math.abs(a)*.38);b.baseY=.04;b.group.visible=edition!=='classic';if(edition!=='classic'&&m==="memory"){let gem=mesh(b.group,new T.OctahedronGeometry(.23),b.glow,0,2.9,0,1,1.5,1);gem.rotation.z=.2}else if(edition!=='classic'&&m==="notes"){let orb=ring(b.group,.42,[0,1.3,0],b.glow);orb.rotation.y=.4}mini.push(b)}}
 else{hero=robot(sceneGroup,0x73e9ff,1.67);hero.group.position.set(3.55,.08,.25);hero.baseY=.08;hero.group.visible=edition!=='classic';if(edition!=='classic')rings.push(ring(sceneGroup,1.75,[3.55,.05,.25],glow))}
 camera.fov=edition==='classic'&&classicRoomReady?53:42;camera.updateProjectionMatrix();camera.position.set(0,gameplay?5.4:5.7,gameplay?13:14);camera.lookAt(gameplay?0:0.4,gameplay?1.6:1.8,0);if(edition==='classic'&&classicRoomReady){camera.position.set(0,gameplay?4.7:4,13);camera.lookAt(0,gameplay?2.3:3.85,0);if(!gameplay){hero.group.position.set(-2.2,.02,4.7);hero.baseY=.02;hero.group.scale.setScalar(1.43);hero.group.visible=false}else{hero.group.visible=false;attackBot.group.position.set(0,1.5,3);attackBot.baseY=1.5;mini.forEach(b=>b.group.visible=false)}}fitClassicHome();layoutClassicHUD();
}
function fitClassicHome(){if(edition!=='classic'||mode!=='home'||!hero)return;const portrait=innerHeight>innerWidth;if(classicRoomReady){hero.group.position.x=portrait?-1.4:-2.2;camera.lookAt(portrait?.4:0,portrait?2.5:3.85,0)}else{hero.group.position.x=portrait?.8:3.55;camera.lookAt(portrait?.8:.4,portrait?.35:1.8,0)}}
// Fit the two original mesh banners to the live HUD, in screen space, while
// retaining the actual model and material. Responsive even when the room is cropped.
function layoutClassicHUD(){
 const active=edition==='classic'&&document.body.classList.contains('playing')&&hudFlags.length===2;
 if(!active){delete document.body.dataset.hudFlags;hudFlags.forEach(({source,group})=>{source.visible=true;group.visible=false});return;}
 camera.updateMatrixWorld(true);
 const d=8,half=d*Math.tan(T.MathUtils.degToRad(camera.fov/2));
 let ready=true;hudFlags.forEach(({source,flag,group,i})=>{
  const rect=document.querySelector(i===0?'#exitRound':'#hudScore').getBoundingClientRect();
  if(rect.width<30||rect.height<20){ready=false;return;}
  const width=rect.width/innerWidth*2*half*camera.aspect,height=rect.height/innerHeight*2*half;
  flag.scale.set(height/1.459029,width/3.845728,1);
  // Center the mesh about its local bounding box, including its original pivot.
  flag.position.copy(new T.Vector3(.0010705*flag.scale.x,1.90569575*flag.scale.y,.04031935).applyQuaternion(flag.quaternion).multiplyScalar(-1));
  group.quaternion.copy(camera.quaternion);
  group.position.copy(camera.localToWorld(new T.Vector3(((rect.left+rect.width/2)/innerWidth*2-1)*half*camera.aspect,(1-(rect.top+rect.height/2)/innerHeight*2)*half,-d)));
  source.visible=false;group.visible=true;
 });
 if(ready)document.body.dataset.hudFlags='original';
 else{delete document.body.dataset.hudFlags;hudFlags.forEach(({source,group})=>{source.visible=true;group.visible=false})}
}
world.layoutHUD=layoutClassicHUD;
function resize(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();fitClassicHome();layoutClassicHUD()}addEventListener('resize',resize);resize();build('home');
const pGeo=new T.BufferGeometry(),pArray=new Float32Array(160*3),pVel=new Float32Array(160*3);pGeo.setAttribute('position',new T.BufferAttribute(pArray,3));const pMat=new T.PointsMaterial({size:.13,vertexColors:true,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending});const pColors=new Float32Array(160*3);pGeo.setAttribute('color',new T.BufferAttribute(pColors,3));const pSystem=new T.Points(pGeo,pMat);pSystem.visible=false;scene.add(pSystem);
function burst(color,count=160,at=null){const col=new T.Color(color);for(let i=0;i<160;i++){pArray[i*3]=at?at.x:hero?hero.group.position.x:0;pArray[i*3+1]=at?at.y:1.7;pArray[i*3+2]=at?at.z:0;pVel[i*3]=(rnd()-.5)*8;pVel[i*3+1]=rnd()*6+1;pVel[i*3+2]=(rnd()-.5)*5;let cc=i%3===0?new T.Color(0xffda7a):i%3===1?col.clone():new T.Color(0xd3a8ff);pColors[i*3]=cc.r;pColors[i*3+1]=cc.g;pColors[i*3+2]=cc.b}pGeo.attributes.color.needsUpdate=true;pGeo.attributes.position.needsUpdate=true;pSystem.visible=true;pMat.opacity=1;burstEnd=performance.now()+2400}
const baseScale=.39,ray=new T.Raycaster(),floorPlane=new T.Plane(new T.Vector3(0,1,0),-.04);
function clearAttack(){stopClassicAttack();if(attackBot)attackBot.group.visible=false;attackUntil=0;if(bolt){sceneGroup?.remove(bolt);bolt.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});bolt=null}}
world.setMode=m=>{if(m!==mode){clearAttack();mode=m;build(m)}};
world.setEdition=v=>{if(edition===v)return;clearAttack();edition=v;const c=v==='classic';starfield.visible=!c;scene.fog.color.setHex(c?0x49301e:0x071325);scene.fog.density=c?.024:.034;ambient.color.setHex(c?0xffdda2:0xbdeeff);ambient.groundColor.setHex(c?0x6a4626:0x243451);ambient.intensity=c?2.3:3;sun.color.setHex(c?0xffc778:0x9fe5ff);sun.intensity=c?2.7:4;rim.color.setHex(c?0xffa143:0x9d74ff);rim.intensity=c?16:24;build(mode);if(c)loadClassicAssets()};
world.setEffects=v=>{effects=v};world.clearAttack=clearAttack;
world.setCount=(n,neutral=false,palette=null)=>{mini.forEach((b,i)=>{if(edition!=='classic'&&b.glow?.color)b.glow.color.set(neutral?0x8ebad7:palette?.[i]||[0x62e6ff,0xd398ff,0xffd47e,0x73edb6,0xff91b7][i%5]);b.group.visible=edition!=='classic'&&i<n;b.group.scale.setScalar(baseScale);b.group.userData.gone=false;if(b.original)playOriginal(b,'grunt_idle');if(i<n){b.group.position.x=(i-(n-1)/2)*(n>6?1.27:1.45);b.group.position.z=3.0-Math.abs(i-(n-1)/2)*.38}});vanishes=[]};
world.alignTargets=targets=>{camera.updateMatrixWorld();targets.forEach(([x,y],i)=>{if(!mini[i])return;ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);let p=new T.Vector3();if(ray.ray.intersectPlane(floorPlane,p)&&Math.abs(p.x)<14&&p.z<11&&p.z>-10){mini[i].group.position.x=p.x;mini[i].group.position.z=p.z}})};
world.hideSlot=i=>{const b=mini[i];if(b){b.group.userData.gone=true;b.group.visible=false}};
world.vanish=i=>{const b=mini[i];if(!b||b.group.userData.gone)return;b.group.userData.gone=true;if(b.original)playOriginal(b,'grunt_die',true);if(!effects){b.group.visible=false;return}const pos=b.group.position.clone();pos.y+=.55;burst(0x9deaff,160,pos);vanishes.push({r:b,start:performance.now()})};
let attackScene=null,attackRenderer=null,attackCamera=null,attackFigure=null,attackBounds=null,attackWand=null;
const attackPoint=new T.Vector3(),attackScreen=new T.Vector3();
function stopClassicAttack(){const c=document.querySelector('#classic-attack');if(c)c.classList.remove('show');if(attackFigure)attackFigure.mixer?.stopAllAction();attackScene=null;attackFigure=null;attackWand=null}
function measureAttack(r){
 // Measure the real skinned mesh across its attack animation, not an arbitrary square.
 // The red crystal at the end of the original staff is vertex 735 in the mage cloth/staff mesh.
 const meshes=[];r.model.traverse(o=>{if(o.isSkinnedMesh){meshes.push(o);if(o.geometry.attributes.position.count===803)attackWand=o}});
 if(!attackBounds){
   const bounds=new T.Box3(),v=new T.Vector3(),duration=Math.min(.72,r.actions.mage_attack_1.getClip().duration);
   for(let i=0;i<=30;i++){
     r.mixer.setTime(i/30*duration);r.group.updateMatrixWorld(true);
     for(const m of meshes){m.skeleton.update();for(let j=0;j<m.geometry.attributes.position.count;j++){m.getVertexPosition(j,v);m.localToWorld(v);bounds.expandByPoint(v)}}
   }
   const margin=.045;
   attackBounds={left:bounds.min.x-margin,right:bounds.max.x+margin,bottom:bounds.min.y-margin,top:bounds.max.y+margin};
   r.mixer.setTime(0);playOriginal(r,'mage_attack_1',true);r.group.updateMatrixWorld(true);
 }
 return attackBounds
}
function fitClassicAttack(){const c=document.querySelector('#classic-attack'),play=document.querySelector('#play'),q=document.querySelector('#questionBox');if(!c||!play||!q||!attackBounds)return;const box=play.getBoundingClientRect(),question=q.getBoundingClientRect(),center=box.left+box.width*.5;const top=Math.max(box.top,question.bottom)+2;const pads=Array.from(document.querySelectorAll('#answers .answer')).filter(e=>getComputedStyle(e).visibility!=='hidden').map(b=>b.getBoundingClientRect()).filter(b=>b.width>0&&b.height>0);const ratio=(attackBounds.right-attackBounds.left)/(attackBounds.top-attackBounds.bottom);const max=Math.floor(Math.min(box.width*.97/ratio,box.height*.90));let height=0,end=box.bottom-3;
 // A tight rectangular viewport fits the full animated silhouette into the
 // central gap; only tiles intersecting its actual width limit its height.
 for(let h=max;h>=10;h--){const left=center-h*ratio/2,right=center+h*ratio/2,nearest=pads.filter(p=>p.left<right+2&&p.right>left-2).reduce((y,p)=>Math.min(y,p.top-2),box.bottom-3);if(top+h<=nearest){height=h;end=nearest;break}}
 if(!height)height=Math.max(0,Math.floor(Math.min(max,end-top)));const width=height*ratio;c.style.setProperty('--attack-width',width+'px');c.style.setProperty('--attack-height',height+'px');c.style.setProperty('--attack-top',Math.max(0,top-box.top+(end-top-height)/2)+'px');c.style.setProperty('--attack-x',center-box.left+'px');if(attackRenderer&&height)attackRenderer.setSize(Math.max(1,Math.round(width)),Math.max(1,Math.round(height)),false);
}
world.attackTip=()=>{const c=document.querySelector('#classic-attack.show');if(!c||!attackWand||!attackCamera)return null;attackWand.getVertexPosition(735,attackPoint);attackWand.localToWorld(attackPoint);attackScreen.copy(attackPoint).project(attackCamera);const r=c.getBoundingClientRect();return [r.left+(attackScreen.x+1)*r.width*.5,r.top+(1-attackScreen.y)*r.height*.5]};
addEventListener('resize',()=>{if(document.querySelector('#classic-attack.show'))fitClassicAttack()});
function startClassicAttack(){const c=document.querySelector('#classic-attack');if(!c||!classicModels.mage)return false;try{
 if(!attackRenderer){attackRenderer=new T.WebGLRenderer({canvas:c,alpha:true,antialias:true});attackRenderer.setPixelRatio(1.5);attackRenderer.setClearColor(0,0);attackRenderer.outputColorSpace=T.SRGBColorSpace;attackRenderer.toneMapping=T.ACESFilmicToneMapping;attackRenderer.toneMappingExposure=1.35;attackRenderer.setSize(300,300,false)}
 attackScene=new T.Scene();attackScene.add(new T.HemisphereLight(0xffefd9,0xa78365,3.8));const key=new T.DirectionalLight(0xffeddb,4.5);key.position.set(1,3,6);attackScene.add(key);const fill=new T.DirectionalLight(0xf9cd89,1.8);fill.position.set(-4,1,1);attackScene.add(fill);
 attackFigure=originalCharacter(attackScene,0xff556e,1.12,'mage');if(!attackFigure)return false;playOriginal(attackFigure,'mage_attack_1',true);const b=measureAttack(attackFigure),cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2;attackCamera=new T.OrthographicCamera(b.left-cx,b.right-cx,b.top-cy,b.bottom-cy,.01,30);attackCamera.position.set(cx,cy,7);attackCamera.lookAt(cx,cy,0);attackCamera.updateProjectionMatrix();attackCamera.updateMatrixWorld();c.classList.add('show');fitClassicAttack();return true
 }catch(e){console.warn('Foreground mage unavailable',e);stopClassicAttack();return false}}
world.attack=()=>{clearAttack();if(window.MultiMusicAR?.active)return;if(!effects||!attackBot)return;const foreground=edition==='classic'&&startClassicAttack();attackBot.group.visible=!foreground;if(attackBot.original)playOriginal(attackBot,'mage_attack_1',true);attackUntil=performance.now()+720;attackBot.group.scale.setScalar(1.05);attackBot.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*.86);
 if(foreground)return; // classic lightning is attached to the animated staff in screen space
 bolt=new T.Group();sceneGroup.add(bolt);let path=[new T.Vector3(0,1.7,.65)];const n=11;for(let i=1;i<=n;i++){let f=i/n;path.push(new T.Vector3((i===n?0:(rnd()-.5)*.8)*Math.sin(f*Math.PI),1.7+f*.9+(i===n?0:(rnd()-.5)*.62),.65+f*10.4))}
 const bright=new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.92}),outer=new T.LineBasicMaterial({color:0xff557e,transparent:true,opacity:.8});bolt.add(new T.Line(new T.BufferGeometry().setFromPoints(path),bright));
 for(let k=0;k<4;k++){let pts=path.map((p,i)=>new T.Vector3(p.x+(i===0?0:(rnd()-.5)*.22),p.y+(i===0?0:(rnd()-.5)*.28),p.z));bolt.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),outer.clone()))}
 const point=new T.PointLight(0xff496a,18,14,2);point.position.set(0,2.1,2.4);bolt.add(point);
};
world.pulse=(ok,index=-1)=>{if(!effects)return;pulseEnd=performance.now()+450;if(hero&&hero.group.visible){hero.eyes.forEach(e=>e.scale.y=ok?.19:.06);hero.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(ok?.85:.05))}if(index>=0&&mini[index%mini.length])mini[index%mini.length].group.userData.flash=performance.now()+380};world.fireworks=()=>{if(effects)burst(0x84f2ff)};
let resultScene=null,resultRenderer=null,resultCamera=null,resultDancer=null,resultDiploma=null;
world.stopResultDance=()=>{const c=document.querySelector('#classic-dance');if(c)c.classList.remove('show','diploma');resultDiploma=null;if(resultDancer)resultDancer.mixer?.stopAllAction();resultScene=null;resultDancer=null};
world.resultDance=(m,earned=false)=>{world.stopResultDance();if(window.MultiMusicAR?.active)return;if(edition!=='classic'||!classicModels['dance-'+m])return;const c=document.querySelector('#classic-dance');try{
 if(!resultRenderer){resultRenderer=new T.WebGLRenderer({canvas:c,alpha:true,antialias:true});resultRenderer.setPixelRatio(1.5);resultRenderer.setClearColor(0,0);resultRenderer.outputColorSpace=T.SRGBColorSpace;resultRenderer.toneMapping=T.ACESFilmicToneMapping;resultRenderer.toneMappingExposure=1.2}
 resultScene=new T.Scene();resultScene.add(new T.HemisphereLight(0xffedc5,0x765034,3));const l=new T.DirectionalLight(0xffddaa,3);l.position.set(2,4,5);resultScene.add(l);resultDancer=originalCharacter(resultScene,0xffd18c,1,'dance-'+m);if(!resultDancer)return;
 // The original central scroll starts hidden in the Unreal levels and is revealed
 // only on reaching the time/sequence goal. Move that same mesh into the web results.
 if(earned){const model=classicModels['room-game']?.scene.getObjectByName('SM_Prop_Scroll_01_1795');if(model){resultDiploma=new T.Group();const scroll=model.clone(true);scroll.visible=true;scroll.matrixAutoUpdate=true;scroll.position.set(0,0,0);scroll.rotation.set(0,0,0);scroll.scale.setScalar(2.1);scroll.updateMatrix();resultDiploma.add(scroll);resultDiploma.position.set(1.05,1.36,0);resultDiploma.rotation.z=-.42;resultScene.add(resultDiploma);resultDancer.group.position.x=-1.02;c.classList.add('diploma')}}
 const halfWidth=resultDiploma?2.45:1.65;resultCamera=new T.OrthographicCamera(-halfWidth,halfWidth,1.65,-1.65,.01,30);resultCamera.position.set(0,1.35,7);resultCamera.lookAt(0,1.35,0);resultCamera.updateProjectionMatrix();c.classList.add('show');resultRenderer.setSize(resultDiploma?416:280,280,false)
 }catch(e){console.warn('Celebration model unavailable',e);world.stopResultDance()}};
// Shared original characters for the optional spatial renderer.
world.arCharacter=(parent,color,scale,kind)=>edition==='classic'?(originalCharacter(parent,color,scale,kind)||skeleton(parent,color,scale)):robot(parent,color,scale);
world.arAnimation=(r,name,once)=>playOriginal(r,name,once);
world.arOriginalReady=()=>classicLoaded;
function frame(t){requestAnimationFrame(frame);if(document.hidden||window.MultiMusicAR?.active)return;let dt=Math.min(.033,(t-prev)/1000||.016);prev=t;let phase=t*.001;if(attackUntil){if(t>=attackUntil)clearAttack();else if(attackBot){let f=1-(attackUntil-t)/720;attackBot.group.scale.setScalar(1.05+.28*Math.sin(Math.PI*f));attackBot.group.position.y=attackBot.baseY+(attackBot.original?0:.38*Math.sin(Math.PI*f));if(bolt)bolt.visible=true}}
 vanishes=vanishes.filter(v=>{let f=(t-v.start)/340;if(f>=1){v.r.group.visible=false;return false}v.r.group.scale.setScalar(baseScale*(1-.82*f));return true});
 if(hero?.original){hero.mixer.update(dt)}if(attackBot?.original&&attackBot.group.visible)attackBot.mixer.update(dt);if(hero&&!hero.original){hero.group.position.y=hero.baseY+Math.sin(phase*2)*.10;hero.head.rotation.y=Math.sin(phase*.75)*.14;hero.core.rotation.y=phase*.6;if(t>pulseEnd){hero.eyes.forEach(e=>e.scale.y=.12);hero.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(.25+.07*Math.sin(phase*2+i)))}else{hero.group.position.y+=Math.sin((pulseEnd-t)*.012)*.22}hero.group.rotation.y=Math.sin(phase*.5)*.08}mini.forEach((b,i)=>{if(b.original){if(b.group.visible)b.mixer.update(dt);return}b.group.position.y=b.baseY+.05*Math.sin(phase*2+i);b.head.rotation.y=Math.sin(phase+i)*.15;if(b.group.userData.flash>t)b.group.position.y+=.23*Math.sin((b.group.userData.flash-t)*.008);});if(pSystem.visible){for(let i=0;i<160;i++){pVel[i*3+1]-=5.8*dt;for(let j=0;j<3;j++)pArray[i*3+j]+=pVel[i*3+j]*dt}pGeo.attributes.position.needsUpdate=true;pMat.opacity=Math.max(0,(burstEnd-t)/1500);if(t>burstEnd)pSystem.visible=false}
 renderer.render(scene,camera);if(attackFigure&&attackScene&&attackRenderer){attackFigure.mixer.update(dt);attackRenderer.render(attackScene,attackCamera)}if(resultDancer&&resultScene&&resultRenderer){resultDancer.mixer.update(dt);if(resultDiploma){resultDiploma.rotation.y+=dt*2.7;resultDiploma.position.y=1.36+Math.sin(phase*2)*.10}resultRenderer.render(resultScene,resultCamera)}}requestAnimationFrame(frame);
}catch(e){console.warn('3D unavailable; menus remain playable',e)}})();
