/* MultiMusic AR: one game engine, three presentation paths.
   Native WebXR passthrough (Quest / ARCore); on iOS, camera + relative
   device orientation (not a claim of six-degree-of-freedom room tracking).
   No images, location or camera frames are sent to any server. */
(() => {
'use strict';
const T=window.THREE, game=window.MultiMusicARBridge, world=window.NovaWorld, $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
if(!T||!game||!$('#openAR'))return;
const AR=window.MultiMusicAR={active:false,mode:null};
const chooser=document.createElement('section');chooser.id='ar-chooser';chooser.hidden=true;chooser.setAttribute('role','dialog');chooser.setAttribute('aria-modal','true');
chooser.innerHTML='<div class="ar-chooser-card"><div class="ar-label">MULTIMUSIC · MIXED REALITY</div><h2>Tu mundo, tu misión.</h2><p>Los retos de siempre, ahora flotando en tu habitación. Juega sentado o de pie, sin caminar ni apuntar a personas.</p><button id="ar-native" class="ar-choose" disabled>◈ Iniciar realidad aumentada<small>Meta Quest · manos o mandos / Android · pantalla táctil</small></button><button id="ar-camera" class="ar-choose">▣ Jugar con la cámara<small>iPhone y Android · objetos 3D con seguimiento de orientación cuando esté disponible</small></button><button id="ar-preview" class="ar-choose ar-secondary">▷ Vista de prueba 3D<small>Explora y juega sin cámara, en cualquier ordenador</small></button><p id="ar-status" role="status">Comprobando compatibilidad…</p><button id="ar-cancel" class="ar-choose ar-close">Cerrar</button></div>';
document.body.append(chooser);
const layer=document.createElement('div');layer.id='ar-layer';layer.hidden=true;layer.innerHTML='<video id="ar-video" playsinline muted autoplay hidden></video><canvas id="ar-canvas" aria-label="Juego espacial MultiMusic"></canvas><div id="ar-mobile-ui"><div class="ar-mobile-top"><button id="ar-exit">‹ Salir AR</button><span id="ar-mode-label">MULTIMUSIC AR</span><button id="ar-recenter">Centrar</button></div><div class="ar-mobile-bottom"><span id="ar-help">Pulsa las piezas flotantes para jugar.</span></div></div>';document.body.append(layer);
const video=$('#ar-video'),canvas=$('#ar-canvas'),status=$('#ar-status');
const isQuest=/OculusBrowser|Quest|Horizon/i.test(navigator.userAgent);
let renderer,scene,camera,root,ui,decor,session,stream,ref,orientation=null,orientationZero=null,lastOrientation=null,orientationEnabled=false,needCenter=true,kind='',signature='',cards=[],texts=[],objects=[],effects=[],controllers=[],hands=[],last=0,rankPage=0,rowSignature='',roundNodes=[],uiKey='',frontScale=1,compact=false,fitWidth=1.6,starting=false,epoch=0,frameNo=0,attackShown=false,previousWin=false;
const raycaster=new T.Raycaster(),p=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),v=new T.Vector3(),forward=new T.Vector3(0,0,-1);
const time=()=>performance.now();
const color=()=>game.state().edition==='classic'?'#ffcf84':'#76eaff', classic=()=>game.state().edition==='classic';
const txt=id=>$(id)?.textContent?.trim()||'';
function modeStatus(text){status.textContent=text}
async function openChooser(){chooser.hidden=false;modeStatus('Comprobando compatibilidad…');$('#ar-native').disabled=true;$('#ar-camera').disabled=!navigator.mediaDevices?.getUserMedia;try{const supported=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar');if(chooser.hidden)return;$('#ar-native').disabled=!supported;modeStatus(supported?'Tu navegador admite WebXR con realidad aumentada.':'Usa la cámara si estás en un móvil, o la vista 3D de prueba.')}catch{modeStatus('Realidad aumentada nativa no disponible. Usa la cámara o la vista 3D.')}}
$('#openAR').onclick=()=>game.prepare(openChooser);$('#ar-cancel').onclick=()=>chooser.hidden=true;
$('#ar-native').onclick=()=>launch('xr');$('#ar-camera').onclick=()=>launch('camera');$('#ar-preview').onclick=()=>launch('preview');$('#ar-exit').onclick=()=>stop();$('#ar-recenter').onclick=()=>center();
function toggleReach(){frontScale=frontScale===1?.43:1;needCenter=true;signature=''}
function center(){needCenter=true;if(kind!=='xr')orientationZero=lastOrientation?.clone()||null}
function safeDispose(obj){obj.traverse(o=>{if(o.userData.arOwn){o.geometry?.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const mat of mats){mat?.map?.dispose();mat?.dispose()}}});obj.parent?.remove(obj)}
function resetLayer(){for(const o of [...ui.children])safeDispose(o);cards=[];texts=[];roundNodes=[];objects=[];rowSignature='';attackShown=false;rankPage=0}
function setupRenderer(){
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));
 scene=new T.Scene();camera=new T.PerspectiveCamera(62,1,.03,40);camera.position.set(0,0,0);
 root=new T.Group();scene.add(root);ui=new T.Group();root.add(ui);decor=new T.Group();root.add(decor);
 scene.add(new T.HemisphereLight(0xebf8ff,0x645d56,2.4));const light=new T.DirectionalLight(0xffffff,3);light.position.set(2,5,4);scene.add(light);
 resize();center();
}
function resize(){if(!renderer||kind==='xr')return;const w=layer.clientWidth||innerWidth,h=layer.clientHeight||innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);const width=calcWidth();if(Math.abs(width-fitWidth)>.04){fitWidth=width;signature=''}}
function calcWidth(){const aspect=(layer.clientWidth||innerWidth)/(layer.clientHeight||innerHeight);return compact?Math.max(.69,Math.min(1.42,2*1.72*Math.tan(31*Math.PI/180)*aspect*.85)):1.62}
function orientationHandler(e){
 if(!Number.isFinite(e.alpha)||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
 const rad=Math.PI/180,screenAngle=(screen.orientation?.angle??window.orientation??0)*rad;
 const pose=new T.Quaternion().setFromEuler(new T.Euler(e.beta*rad,e.alpha*rad,-e.gamma*rad,'YXZ')).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-screenAngle));
 if(!orientationZero)orientationZero=pose.clone();lastOrientation=pose.clone();orientation=orientationZero.clone().invert().multiply(pose);
 if(!orientationEnabled){orientationEnabled=true;$('#ar-mode-label').textContent='AR · ORIENTACIÓN';$('#ar-help').textContent='Gira el móvil para explorar. Pulsa las piezas. Centrar recoloca el juego.'}
}
async function launch(which){
 if(starting||AR.active)return;starting=true;const ticket=++epoch;modeStatus('Preparando experiencia…');for(const b of chooser.querySelectorAll('button'))b.disabled=true;
 try{
  let sensorPermission=null;kind=which;compact=which==='camera'||which==='preview'&&innerHeight>innerWidth||which==='xr'&&!isQuest;
  if(which==='xr'){
   // Request on the user's actual click, not after a network or permission wait.
   session=await navigator.xr.requestSession('immersive-ar',{optionalFeatures:['local-floor','hand-tracking']});
   if(ticket!==epoch){await session.end();return}
  }else if(which==='camera'){
   if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function')sensorPermission=DeviceOrientationEvent.requestPermission().catch(()=>null);
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
   if(ticket!==epoch){stream.getTracks().forEach(t=>t.stop());return}
   video.srcObject=stream;video.hidden=false;await video.play();
   if(sensorPermission)await sensorPermission;
   addEventListener('deviceorientation',orientationHandler,true);
  }
  layer.hidden=false;chooser.hidden=true;document.body.classList.add('ar-active');AR.active=true;AR.mode=which;fitWidth=calcWidth();
  setupRenderer();document.fonts?.load('65px "Noto Music"').then(()=>{signature=''}).catch(()=>{});window.addEventListener('resize',resize);
  $('#ar-mobile-ui').hidden=which==='xr';$('#ar-mode-label').textContent=which==='preview'?'VISTA 3D · SIN CÁMARA':'AR · CÁMARA';$('#ar-help').textContent=which==='camera'?'Pulsa las piezas. En iPhone, la posición es relativa a la cámara.':'Pulsa las piezas para probar la mecánica.';
  if(which==='xr'){
   renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
   session.addEventListener('end',onSessionEnd,{once:true});session.addEventListener('select',selectXR);session.addEventListener('visibilitychange',visibilityXR);
   setupControllers();await renderer.xr.setSession(session);ref=renderer.xr.getReferenceSpace();renderer.setAnimationLoop(frame);
  }else renderer.setAnimationLoop(frame);
  canvas.addEventListener('pointerup',pointerSelect,{passive:false});
 }catch(e){console.warn('AR unavailable',e);await stop(true);chooser.hidden=false;modeStatus(which==='xr'?'No se pudo iniciar WebXR. Prueba la cámara o la vista 3D.':which==='camera'?'No se pudo abrir la cámara. Comprueba los permisos o usa la vista 3D.':'El dispositivo no admite esta vista 3D.');}
 finally{starting=false;for(const b of chooser.querySelectorAll('button'))b.disabled=false;try{$('#ar-native').disabled=!(navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar'))}catch{$('#ar-native').disabled=true}}
}
function onSessionEnd(){queueMicrotask(()=>stop(false,true))}
function visibilityXR(){if(session?.visibilityState==='hidden')stop(false)}
async function stop(keepChooser=false,fromXR=false){
 ++epoch;let old=session;session=null;if(old){old.removeEventListener('select',selectXR);old.removeEventListener('visibilitychange',visibilityXR);old.removeEventListener('end',onSessionEnd);if(!fromXR)try{await old.end()}catch{}}
 if(renderer){renderer.setAnimationLoop(null);if(ui)resetLayer();if(scene)scene.traverse(o=>{if(o.userData.arOwn&&o.parent===scene){o.geometry?.dispose();o.material?.dispose()}});renderer.dispose();renderer=null}
 if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.pause();video.srcObject=null;video.hidden=true;
 removeEventListener('deviceorientation',orientationHandler,true);removeEventListener('resize',resize);canvas.removeEventListener('pointerup',pointerSelect);
 const was=AR.active;AR.active=false;AR.mode=null;layer.hidden=true;document.body.classList.remove('ar-active');orientation=orientationZero=lastOrientation=null;orientationEnabled=false;ref=null;signature='';uiKey='';rowSignature='';effects=[];controllers=[];hands=[];cards=[];texts=[];objects=[];last=0;frontScale=1;previousWin=false;starting=false;
 if(was)game.leave();if(!keepChooser)chooser.hidden=true;
}
function own(o){o.userData.arOwn=true;return o}
function rounded(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function drawLines(c,text,x,y,maxWidth,size,weight='700',col='#fff',lineHeight=1.16){
 c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font=weight+' '+size+'px Inter, Arial, sans-serif';
 const lines=String(text).split('\n');for(let i=0;i<lines.length;i++){let ss=size;while(c.measureText(lines[i]).width>maxWidth&&ss>12){ss-=2;c.font=weight+' '+ss+'px Inter, Arial, sans-serif'}c.fillText(lines[i],x,y+(i-(lines.length-1)/2)*size*lineHeight,maxWidth)}
}
function drawStaff(c,index,w,h){
 const xa=w*.10,xb=w*.90,base=h*.68,step=h*.088,yn=base+step-index*step/2;
 c.strokeStyle='#d3e2e8';c.lineWidth=2.2;for(let i=0;i<5;i++){c.beginPath();c.moveTo(xa,base-i*step);c.lineTo(xb,base-i*step);c.stroke()}
 c.font=Math.round(h*.58)+'px "Noto Music",serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f9ffff';c.fillText('𝄞',w*.23,h*.48);
 const nx=w*.63; c.strokeStyle='#eefcff';c.lineWidth=3; if(index===0){c.beginPath();c.moveTo(nx-w*.08,yn);c.lineTo(nx+w*.08,yn);c.stroke()}
 c.save();c.translate(nx,yn);c.rotate(-.30);c.fillStyle='#ffffff';c.beginPath();c.ellipse(0,0,h*.055,h*.036,0,0,Math.PI*2);c.fill();c.restore();c.beginPath();const down=yn<base-2*step;c.moveTo(nx+(down?-h*.05:h*.05),yn);c.lineTo(nx+(down?-h*.05:h*.05),yn+(down?1:-1)*h*.255);c.stroke();
}
function surface(w,h,{width=512,background=true,border=true,solid=false}={}){
 const group=new T.Group(),cv=document.createElement('canvas');cv.width=width;cv.height=Math.max(80,Math.round(width*h/w));let ctx=cv.getContext('2d');const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;
 const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:true,toneMapped:false,side:T.DoubleSide});
 let plane=own(new T.Mesh(new T.PlaneGeometry(w,h),material));plane.position.z=solid ? .038 : .003;group.add(plane);
 let block=null;if(solid){block=own(new T.Mesh(new T.BoxGeometry(w*.99,h*.99,.074),new T.MeshStandardMaterial({color:classic()?0x8d572d:0x183a54,roughness:.36,metalness:classic()?.15:.55,emissive:0x000000,emissiveIntensity:0})));group.add(block)}
 const o={group,plane,block,cv,ctx,texture,w,h,background,border,cache:'',action:null,enabled:false};
 ui.add(group);return o;
}
function paint(o,label='',sub='',state='normal',accent=color(),staffIndex=null,extra=''){
 const key=JSON.stringify([label,sub,state,accent,staffIndex,extra,classic()]);if(o.cache===key)return;o.cache=key;
 const c=o.ctx,w=o.cv.width,h=o.cv.height,pad=Math.max(5,w*.018),red=state==='wrong',green=state==='correct'||state==='won',lit=state==='lit',neutral=state==='disabled',edge=red?'#ff546f':green?'#57ffad':lit?accent:neutral?'#71909e':accent;
 c.clearRect(0,0,w,h);
 if(o.background){const gradient=c.createLinearGradient(0,0,w,h);if(red){gradient.addColorStop(0,'#a32a48');gradient.addColorStop(1,'#48162b')}else if(green){gradient.addColorStop(0,'#14794e');gradient.addColorStop(1,'#063c35')}else if(lit){gradient.addColorStop(0,accent);gradient.addColorStop(1,'#234b72')}else if(classic()){gradient.addColorStop(0,'#714726');gradient.addColorStop(1,'#34251e')}else{gradient.addColorStop(0,'#1b4964');gradient.addColorStop(1,'#0c223d')}
 rounded(c,pad,pad,w-pad*2,h-pad*2,Math.min(28,h*.12));c.fillStyle=gradient;c.fill();if(o.border){c.strokeStyle=edge;c.lineWidth=lit||green||red?9:4;c.stroke();c.strokeStyle='#ffffff45';c.lineWidth=2;rounded(c,pad*2,pad*2,w-pad*4,h-pad*4,Math.min(24,h*.09));c.stroke()}
 if(classic()&&o.block){c.globalAlpha=.11;c.strokeStyle='#ffaa66';for(let i=0;i<13;i++){let x=i/13*w;c.beginPath();c.moveTo(x,pad*2);c.lineTo(x+Math.sin(i)*10,h-pad*2);c.stroke()}c.globalAlpha=1}
 }
 if(staffIndex!==null)drawStaff(c,staffIndex,w,h);
 else{const size=o.isAnswer?Math.min(h*.62,w*.59,280):Math.min(h*(sub?.trim()?.length ? .47 : .58),w*.25,116);drawLines(c,label,w/2,sub?h*.40:h*.50,w*.86,size,'800',neutral?'#c5d6e0':'#ffffff');if(sub)drawLines(c,sub,w/2,h*.75,w*.87,Math.min(h*.18,w*.08,39),'600','#e1eef5')}
 if(extra)drawLines(c,extra,w/2,h*.91,w*.88,Math.min(h*.12,24),'600','#b7deec');
 if(o.block){o.block.material.color.set(red?0x9f1737:green?0x187748:lit?accent:classic()?0x865025:0x21425b);o.block.material.emissive.set(edge);o.block.material.emissiveIntensity=red||green||lit?.38:.05}
 o.texture.needsUpdate=true;
}
function place(o,x,y,z,yaw=0){o.group.position.set(x,y,z);o.group.rotation.y=yaw;o.baseYaw=yaw;return o}
function panel(x,y,w,h,label='',sub='',state='normal',accent=color(),staffIndex=null){let o=surface(w,h);place(o,x,y,-1.76);paint(o,label,sub,state,accent,staffIndex);texts.push(o);return o}
function card(x,y,w,h,label,sub,action,{state='normal',accent=color(),yaw=0,z=-1.66,button=null}={}){
 const o=surface(w,h,{solid:true});place(o,x,y,z,yaw);o.action=action;o.enabled=!!action;o.button=button;o.isAnswer=!!button;o.plane.userData.arCard=o;o.block.userData.arCard=o;paint(o,label,sub,state,accent);cards.push(o);return o;
}
function bottomButton(label,action,x=0,w=.33){return card(x,uiKey==='play'?-.88:-.78,w,.145,label,'',action,{z:-1.73})}
function buttonAction(el){return()=>game.button(el)}
function menuGrid(entries,y=.20){const n=entries.length,cols=n<=3?n:n===4?2:Math.min(5,n),gap=.028,w=(fitWidth-gap*(cols-1))/cols,h=n>6?.245:.245;
 entries.forEach((e,i)=>{let r=Math.floor(i/cols),count=Math.min(cols,n-r*cols),j=i%cols,x=(j-(count-1)/2)*(w+gap);card(x,y-r*(h+.065),w,h,e.label,e.sub,e.action,{accent:e.accent||color(),state:e.state||'normal',z:-1.73})})
}
function makeCharacter(parent,x,y,z,scale,kindName){
 if(!world.arCharacter)return null;try{const r=world.arCharacter(parent,classic()?0xc5613e:0x67e9ff,scale,kindName);r.group.position.set(x,y,z);r.baseY=y;objects.push(r);return r}catch(e){console.warn('AR character unavailable',e);return null}
}
function rebuildDecor(){
 for(const o of [...decor.children])safeDispose(o);const accent=classic()?0xffd18c:0x77ddff;
 // Only a few translucent decorations, never an opaque virtual room.
 const geom=new T.TorusGeometry(.24,.007,8,48);
 for(let i of [-1,1]){const ring=own(new T.Mesh(geom.clone(),new T.MeshBasicMaterial({color:accent,transparent:true,opacity:.48,toneMapped:false})));ring.position.set(i*fitWidth*.64,-.10,-1.91);ring.rotation.set(-.6,.25*i,0);decor.add(ring)}
 const stars=new T.BufferGeometry(),pts=[];for(let i=0;i<45;i++){let a=i*2.39996;let r=.65+(i%7)*.10;pts.push(Math.cos(a)*r,Math.sin(a)*r*.53-.08,-1.9-(i%3)*.10)}stars.setAttribute('position',new T.Float32BufferAttribute(pts,3));const dots=own(new T.Points(stars,new T.PointsMaterial({color:accent,size:.014,transparent:true,opacity:.55,toneMapped:false})));decor.add(dots);geom.dispose();
}
function activeView(){if($('#graduation').classList.contains('open'))return 'graduation';if($('#dialog').classList.contains('open'))return 'dialog';if($('#result').classList.contains('open'))return 'result';return game.state().screen}
function build(view,s){
 resetLayer();rebuildDecor();uiKey=view;layer.dataset.view=view;let title=classic()?'MULTIMUSIC · CLÁSICO':'MULTIMUSIC · NOVA';
 if(view==='home'){
 panel(0,.62,fitWidth,.20,title,'REALIDAD AUMENTADA');
 panel(0,.38,fitWidth*.96,.17,'Elige tu misión',s.alias?'Jugador: '+s.alias:'');
 menuGrid([{label:'×',sub:'Tablas de multiplicar',action:buttonAction($('.mode[data-mode=math]'))},{label:'♫',sub:'Notas y oído',action:buttonAction($('.mode[data-mode=notes]'))},{label:'◇',sub:'Memoria',action:buttonAction($('.mode[data-mode=memory]'))},...(classic()?[{label:'♬',sub:'Tocar libre',action:buttonAction($('#freeClassic'))}]:[])],.11);
 bottomButton(classic()?'Nova':'Clásico',buttonAction($('#classic')),-fitWidth*.30,fitWidth*.39);
 bottomButton('Salir AR',()=>stop(),fitWidth*.30,fitWidth*.39);
 if(kind==='xr'&&isQuest)card(0,-.49,fitWidth*.40,.13,frontScale===1?'Acercar para tocar':'Alejar piezas','',toggleReach);const mascot=makeCharacter(ui,0,-.70,-1.82,.095,classic()?'guard':null);if(mascot)mascot.group.rotation.y=.15;
 }else if(view==='select'){
 panel(0,.62,fitWidth,.21,txt('#selectTitle'),s.mode==='memory'?'Meta: 8 secuencias':s.settings.learn?'Aprendizaje sin tiempo':s.mode==='math'?'Meta: menos de 15 s':'Meta: menos de 24 s');
 const entries=$$('#levels .level').map(b=>({label:b.querySelector('strong')?.textContent||b.querySelector('b')?.textContent,sub:b.querySelector('small')?.textContent||'',state:b.classList.contains('done')?'won':b.classList.contains('not-earned')?'wrong':'normal',action:buttonAction(b)}));menuGrid(entries,.24);
 bottomButton('‹ Menú',buttonAction($('[data-back]')),-fitWidth*.30,fitWidth*.36);
 bottomButton('Ajustes',()=>{stop().then(()=>$('#quickSettings').click())},fitWidth*.30,fitWidth*.36);
 }else if(view==='play'){
 const hud=panel(0,.64,fitWidth,.19);hud.role='hud';
 const question=panel(0,.34,fitWidth*.90,.29);question.role='question';
 const hint=panel(0,.095,fitWidth*.94,.105);hint.role='hint';
 const bottom=panel(0,-.68,fitWidth*.97,.15);bottom.role='bottom';
 const back=bottomButton('‹ Volver',buttonAction($('#exitRound')),-fitWidth*.30,fitWidth*.36);
 if(s.level?.mode==='ear')bottomButton('▶ Oír nota',buttonAction($('#replay')),fitWidth*.30,fitWidth*.36);
 else bottomButton('Centrar',()=>center(),fitWidth*.30,fitWidth*.36);
 if(kind==='xr'&&isQuest)card(0,-.88,fitWidth*.19,.14,frontScale===1?'Acercar':'Alejar','',toggleReach);
 buildAnswers(s);
 }else if(view==='dialog'){
 panel(0,.35,fitWidth,.30,txt('#dialogTitle'),txt('#dialogText'));
 bottomButton('Cancelar',buttonAction($('#cancelDialog')),-fitWidth*.27,fitWidth*.42);
 bottomButton('Continuar',buttonAction($('#okDialog')),fitWidth*.27,fitWidth*.42);
 }else if(view==='result'){
 const win=$('#result .resultbox').classList.contains('win');
 panel(0,.59,fitWidth,.25,txt('#resultTitle'),txt('#resultScore'),win?'won':'wrong');
 const res=panel(0,.35,fitWidth*.96,.14,txt('#resultText'),txt('#resultPlayer'));res.role='resultSummary';
 const ranks=panel(0,-.06,fitWidth*.96,.61);ranks.role='ranks';
 bottomButton('‹ Menú',buttonAction($('#backResult')),-fitWidth*.30,fitWidth*.38);
 bottomButton('Repetir',buttonAction($('#again')),fitWidth*.30,fitWidth*.38);
 card(-fitWidth*.26,-.46,fitWidth*.32,.12,'↑ Anteriores','',()=>{rankPage=Math.max(0,rankPage-5)});
 card(fitWidth*.26,-.46,fitWidth*.32,.12,'Siguientes ↓','',()=>{rankPage+=5});
 if(win&&s.effects){confetti();if(classic()){const r=makeCharacter(ui,fitWidth*.66,-.42,-1.88,.18,'dance-'+(s.level?.mode==='ear'?'notes':s.level?.mode||'math'));if(r)r.group.rotation.y=-.2}else makeCharacter(ui,fitWidth*.65,-.46,-1.87,.18)}
 }else if(view==='graduation'){
 panel(0,.51,fitWidth,.25,'¡Maestro MultiMusic!','16/16 retos superados','won');
 panel(0,.14,fitWidth*.73,.34,'★ DIPLOMA ★',s.alias||'','won');
 makeCharacter(ui,-fitWidth*.53,-.42,-1.74,.22,'dance-math');
 bottomButton('Continuar',buttonAction($('#closeGraduation')),0,fitWidth*.5);confetti();
 }else{
 panel(0,.35,fitWidth,.30,'MultiMusic AR','Vuelve al juego normal para cambiar ajustes.');
 bottomButton('Salir AR',()=>stop(),0,fitWidth*.5);
 }
 updateDynamic(view,s,true);
}
function getButtons(){return $$('#answers .answer')}
function buttonLabel(b){return b.getAttribute('aria-label')||b.querySelector('.quiz-label,.memory-label')?.textContent||b.textContent.trim()}
function buildAnswers(s){
 const btns=getButtons();if(!btns.length)return;roundNodes=btns.slice();
 let count=btns.length,cols=count<=5?count:Math.ceil(count/2),rows=Math.ceil(count/cols),gap=compact?.014:.026,w=(fitWidth-gap*(cols-1))/cols,h=compact?.20:.224;
 btns.forEach((b,i)=>{const row=Math.floor(i/cols),num=Math.min(cols,count-row*cols),j=i%cols,u=(j-(num-1)/2),x=u*(w+gap),arcRise=Math.abs(u)*.020,z=-1.65+Math.abs(u)*.025,y=-.16-row*(h+.045)+arcRise;
 const obj=card(x,y,w,h,buttonLabel(b),'',buttonAction(b),{button:b,yaw:-x*.28,z,accent:s.noColors?color():b.style.getPropertyValue('--tone')||color()});
 obj.baseY=y;obj.slot=i;obj.answer=true;
 if(!classic()&&!compact&&s.effects&&row===0){const r=makeCharacter(ui,x,y+h*.35,z-.13,.041);if(r){r.group.rotation.y=obj.baseYaw;r.arPad=obj}}
 });
}
function clearAnswers(){for(const o of cards.filter(c=>c.answer)){safeDispose(o.group)}cards=cards.filter(c=>!c.answer);for(const r of objects.filter(r=>r.arPad)){r.mixer?.stopAllAction();r.group.removeFromParent()}objects=objects.filter(r=>!r.arPad)}
function updateRanks(o){
 const rows=$$('#resultRankBody .rankrow, #resultRankBody .rank-row, #resultRankBody > div').filter(x=>x.textContent.trim()&&x.querySelector('b,strong,span'));
 const ownIndex=rows.findIndex(x=>x.classList.contains('own'));const key=rows.map(r=>r.textContent).join('|');if(rowSignature!==key){rankPage=ownIndex>=0?Math.max(0,ownIndex-2):0;rowSignature=key}rankPage=Math.min(rankPage,Math.max(0,rows.length-5));
 const label=txt('#resultRankStatus'),list=rows.slice(rankPage,rankPage+5).map(r=>({line:r.innerText.replace(/\s+/g,' ').trim(),own:r.classList.contains('own')}));
 const cache=JSON.stringify([label,list,txt('#onlineStatus'),rankPage]);if(o.cache===cache)return;o.cache=cache;
 const c=o.ctx,w=o.cv.width,h=o.cv.height;c.clearRect(0,0,w,h);rounded(c,8,8,w-16,h-16,20);c.fillStyle=classic()?'#302118':'#0a1e35';c.fill();c.strokeStyle=color();c.lineWidth=4;c.stroke();
 drawLines(c,label,w/2,h*.10,w*.90,Math.min(30,h*.08),'700','#dcf9ff');
 list.forEach((row,i)=>{const y=h*(.25+i*.12);if(row.own){c.fillStyle='#187c4a';rounded(c,14,y-h*.046,w-28,h*.092,10);c.fill()}drawLines(c,row.line,w/2,y,w*.89,Math.min(28,h*.066),'700',row.own?'#9fffd4':'#fff')});
 if(!list.length)drawLines(c,txt('#resultRankBody')||'Consultando…',w/2,h*.45,w*.88,27,'600');
 drawLines(c,txt('#onlineStatus'),w/2,h*.91,w*.90,Math.min(21,h*.055),'600','#b6dded');o.texture.needsUpdate=true;
}
function updateDynamic(view,s,force=false){
 if(view==='result'){const ranks=texts.find(x=>x.role==='ranks');if(ranks&&(force||!ranks.updated||time()-ranks.updated>200)){ranks.updated=time();updateRanks(ranks)}return}
 if(view!=='play')return;
 const btns=getButtons();if(btns.length!==roundNodes.length||btns.some((b,i)=>b!==roundNodes[i])){clearAnswers();buildAnswers(s)}
 const deadline=$('#play').classList.contains('deadline-over')||$('#play').classList.contains('deadline-warning'),earned=$('#play').classList.contains('memory-earned');
 const hud=texts.find(x=>x.role==='hud'),question=texts.find(x=>x.role==='question'),hint=texts.find(x=>x.role==='hint'),bottom=texts.find(x=>x.role==='bottom');
 const hm=txt('#hudMetric'),tm=txt('#timer');paint(hud,txt('#roundTitle')+'  ·  '+tm,hm,earned?'won':deadline?'wrong':'normal');
 const svg=$('#question svg.staff');let note=null;if(svg){const cy=Number(svg.querySelector('ellipse')?.getAttribute('cy'));if(Number.isFinite(cy))note=Math.round((129-cy)/9)}
 paint(question,svg?'':txt('#question'),'', 'normal',color(),note);
 paint(hint,txt('#phase'),txt('#hint'),$('#shock').classList.contains('on')?'wrong':earned?'won':'normal');
 const live=$('#memoryLive')?.hidden?'':txt('#memoryLabel')+txt('#memoryElapsed')+' · '+txt('#memoryPosition');
 paint(bottom,txt('#roundProgress')+'  ·  '+txt('#goal'),live,earned?'won':deadline?'wrong':'normal');
 for(const o of cards.filter(c=>c.answer)){
  const b=o.button,cl=b.classList;const gone=cl.contains('vanished'),correct=cl.contains('correct-green')||cl.contains('disintegrate'),wrong=cl.contains('wrong'),lit=cl.contains('lit')||cl.contains('learn-hint');
  if(correct&&!o.successAt){o.successAt=time();if(s.effects)burstAt(o.group.position,0x60ffab)}
  if(wrong&&!o.wrongAt){o.wrongAt=time();if(s.effects)burstAt(o.group.position,0xff5578)}if(!wrong)o.wrongAt=0;
  o.group.visible=!gone;o.enabled=!b.disabled&&!gone;
  const tone=s.noColors?color():b.style.getPropertyValue('--tone')||color();
  paint(o,buttonLabel(b),'',wrong?'wrong':correct?'correct':lit?'lit':b.disabled?'disabled':'normal',tone);
  const rotation=s.rotation&&!s.free&&!gone&&s.effects;let yaw=o.baseYaw;if(rotation){const dur=Number.parseFloat(b.style.getPropertyValue('--spin-duration'))||2; yaw+=time()/1000*2*Math.PI/dur*(o.slot%2?-1:1)}
  if(cl.contains('memory-hit')){if(!o.flipAt)o.flipAt=time();yaw+=Math.min(1,(time()-o.flipAt)/510)*Math.PI*2}else o.flipAt=0;
  o.group.rotation.y=yaw;o.group.scale.setScalar(correct&&s.effects?Math.max(.06,1-(time()-o.successAt)/580):1);
 }
 for(const r of objects.filter(x=>x.arPad)){r.group.visible=r.arPad.group.visible;r.group.scale.setScalar(.041*r.arPad.group.scale.x)}
 if($('#shock').classList.contains('on')&&!attackShown&&s.effects){attackShown=true;attackEffect()}if(!$('#shock').classList.contains('on'))attackShown=false;
}
function attackEffect(){
 const r=makeCharacter(ui,0,-.23,-1.52,.17,classic()?'mage':null);if(r){r.until=time()+700;world.arAnimation?.(r,'mage_attack_1',true)}
 const a=new T.Vector3(0,-.02,-1.49),b=new T.Vector3(0,-.35,-.65);root.localToWorld(a);root.localToWorld(b);beam(a,b,0xff5578,true,350);
}
function burstAt(pos,colorValue){for(let i=0;i<12;i++){const mesh=own(new T.Mesh(new T.IcosahedronGeometry(.012,0),new T.MeshBasicMaterial({color:colorValue,transparent:true,toneMapped:false})));mesh.position.copy(pos);ui.add(mesh);effects.push({object:mesh,until:time()+480,start:time(),velocity:new T.Vector3((Math.random()-.5)*.8,Math.random()*.55+.08,(Math.random()-.5)*.4),duration:480})}}
function confetti(){for(let i=0;i<45;i++){const mesh=own(new T.Mesh(new T.BoxGeometry(.012,.035,.012),new T.MeshBasicMaterial({color:[0x60fff0,0xffcf78,0xff9aff,0x83aaff][i%4],transparent:true,toneMapped:false})));mesh.position.set((Math.random()-.5)*fitWidth,.65+Math.random()*.3,-1.95-Math.random()*.2);ui.add(mesh);effects.push({object:mesh,until:time()+3300,start:time(),duration:3300,velocity:new T.Vector3((Math.random()-.5)*.35,-.35-Math.random()*.25,0),spin:true})}}
function drawBeam(group,a,b,col,jagged){
 for(const c of [...group.children])safeDispose(c);let points=[a.clone()];let n=jagged?12:1;
 for(let i=1;i<=n;i++){let f=i/n;let x=a.clone().lerp(b,f);if(i<n&&jagged){x.x+=(Math.random()-.5)*.07;x.y+=(Math.random()-.5)*.07}points.push(x)}
 for(let i=1;i<points.length;i++){let delta=points[i].clone().sub(points[i-1]),length=delta.length();if(length<.0001)continue;const line=own(new T.Mesh(new T.CylinderGeometry(.006,.006,length,6),new T.MeshBasicMaterial({color:col,transparent:true,opacity:1,toneMapped:false})));line.position.copy(points[i-1]).lerp(points[i],.5);line.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());group.add(line);if(jagged){const glow=own(new T.Mesh(new T.CylinderGeometry(.013,.013,length,6),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.30,toneMapped:false,depthWrite:false})));glow.position.copy(line.position);glow.quaternion.copy(line.quaternion);group.add(glow)}}
}
function beam(a,b,col,jagged=false,duration=170){const group=new T.Group();scene.add(group);drawBeam(group,a,b,col,jagged);effects.push({object:group,until:time()+duration,start:time(),duration,beam:jagged?{a,b,col,next:time()+35}:null});
}
function pointerSelect(e){if(!AR.active||kind==='xr')return;e.preventDefault();const bounds=canvas.getBoundingClientRect();raycaster.setFromCamera(new T.Vector2((e.clientX-bounds.left)/bounds.width*2-1,-((e.clientY-bounds.top)/bounds.height*2-1)),camera);hit(raycaster.ray.origin,raycaster.ray.direction,false)}
function hit(origin,direction,shoot=false,beamStart=null){
 raycaster.set(origin,direction);const targets=cards.filter(c=>c.enabled&&c.group.visible).flatMap(c=>[c.plane,c.block].filter(Boolean));const hits=raycaster.intersectObjects(targets,false);const h=hits[0],obj=h?.object.userData.arCard;
 if(shoot&&game.state().effects)beam(beamStart||origin.clone(),h?.point||origin.clone().addScaledVector(direction,2.8),classic()?0x47bfff:0x78edff,classic(),classic()?240:130);
 if(obj&&obj.enabled){obj.action?.();return true}return false;
}
function toyEmitter(classicStyle){const group=new T.Group(),body=new T.MeshStandardMaterial({color:classicStyle?0xe8a951:0x87a9c5,roughness:.34,metalness:.5}),dark=new T.MeshStandardMaterial({color:classicStyle?0x7d3440:0x152938,roughness:.45,metalness:.3}),glow=new T.MeshBasicMaterial({color:0x55d7ff,toneMapped:false});
 const add=(g,mat,x,y,z,rx=0)=>{const o=own(new T.Mesh(g,mat.clone()));o.position.set(x,y,z);o.rotation.x=rx;group.add(o);return o};
 if(classicStyle){add(new T.SphereGeometry(.055,16,12),body,0,0,-.05);add(new T.CylinderGeometry(.035,.045,.12,12),dark,0,0,-.12,Math.PI/2);for(let i=0;i<3;i++)add(new T.TorusGeometry(.047-i*.006,.008,8,18),body,0,0,-.10-i*.035,0);add(new T.SphereGeometry(.026,16,10),glow,0,0,-.205);add(new T.CapsuleGeometry(.022,.08,4,8),dark,0,-.05,-.015,-.25)}
 else{add(new T.BoxGeometry(.07,.07,.17),body,0,0,-.075);add(new T.BoxGeometry(.045,.047,.09),dark,0,0,-.19);add(new T.BoxGeometry(.035,.10,.045),dark,0,-.065,-.035,-.2);add(new T.SphereGeometry(.018,12,8),glow,0,0,-.244);add(new T.BoxGeometry(.018,.012,.09),glow,0,.042,-.08)}
 body.dispose();dark.dispose();glow.dispose();return group;
}
function setupControllers(){
 for(let i=0;i<2;i++){
  const ctrl=renderer.xr.getController(i);scene.add(ctrl);
  const grip=renderer.xr.getControllerGrip(i);scene.add(grip);
  const emitter=new T.Group();grip.add(emitter);emitter.visible=false;
  ctrl.addEventListener('connected',e=>{ctrl.userData.source=e.data;emitter.visible=e.data.targetRayMode==='tracked-pointer'&&!e.data.hand});
  ctrl.addEventListener('disconnected',()=>{ctrl.userData.source=null;emitter.visible=false});
  controllers.push({ctrl,grip,emitter,style:null});
  const hand=renderer.xr.getHand(i);scene.add(hand);const tip=own(new T.Mesh(new T.SphereGeometry(.013,12,8),new T.MeshBasicMaterial({color:0xacefff,transparent:true,opacity:.72,toneMapped:false})));hand.add(tip);tip.visible=false;hands.push({hand,tip,lastTouch:null,lastTouchTime:0});
 }
}
function selectXR(e){if(!AR.active||!session)return;let pose;
 try{pose=e.frame.getPose(e.inputSource.targetRaySpace,ref||renderer.xr.getReferenceSpace())}catch{}
 if(!pose)return;const tr=pose.transform;p.set(tr.position.x,tr.position.y,tr.position.z);q.set(tr.orientation.x,tr.orientation.y,tr.orientation.z,tr.orientation.w);v.copy(forward).applyQuaternion(q);
 // Direct touch is handled separately; pinch/trigger uses the same game buttons.
 const isHand=!!e.inputSource.hand,shoot=e.inputSource.targetRayMode==='tracked-pointer'&&!isHand;
 if(isHand&&hands.some(h=>time()-h.lastTouchTime<350))return;
 const ctl=shoot?controllers.find(c=>c.ctrl.userData.source===e.inputSource):null;let start=null;if(ctl){ctl.emitter.updateWorldMatrix(true,false);start=ctl.emitter.localToWorld(new T.Vector3(0,0,classic()?-.205:-.244))}
 hit(p.clone(),v.clone(),shoot,start)
}
function updateHands(){
 for(const h of hands){const joint=h.hand.joints?.['index-finger-tip'];h.tip.visible=!!(h.hand.visible&&joint?.visible);if(!h.tip.visible){h.lastTouch=null;continue}joint.getWorldPosition(p);h.hand.worldToLocal(h.tip.position.copy(p));root.updateMatrixWorld(true);
 let found=null;for(const o of cards){if(!o.enabled||!o.group.visible)continue;v.copy(p);o.group.worldToLocal(v);if(Math.abs(v.x)<o.w*.49&&Math.abs(v.y)<o.h*.49&&Math.abs(v.z-.04)<.035){found=o;break}}
 if(found&&found!==h.lastTouch&&time()-h.lastTouchTime>280){h.lastTouchTime=time();found.action?.()}h.lastTouch=found;
 }
}
function placeRoot(frameXR){
 if(!needCenter)return;
 if(kind==='xr'){const pose=frameXR?.getViewerPose(ref||renderer.xr.getReferenceSpace());if(!pose)return;const tr=pose.transform;root.position.set(tr.position.x,tr.position.y,tr.position.z);q.set(tr.orientation.x,tr.orientation.y,tr.orientation.z,tr.orientation.w);v.copy(forward).applyQuaternion(q);if(compact)root.quaternion.copy(q);else root.rotation.set(0,Math.atan2(-v.x,-v.z),0)}
 else{root.position.set(0,0,0);root.rotation.set(0,0,0);if(orientationEnabled&&lastOrientation){orientationZero=lastOrientation.clone();orientation=new T.Quaternion()}}
 root.scale.setScalar(frontScale);needCenter=false;
}
function frame(t,frameXR){if(!AR.active||!renderer)return;const dt=Math.min(.05,(t-last)/1000||.016);last=t;
 if(kind==='camera'&&orientation)camera.quaternion.copy(orientation);else if(kind!=='xr')camera.quaternion.identity();
 if(kind==='xr'&&!ref)ref=renderer.xr.getReferenceSpace();placeRoot(frameXR);
 const s=game.state(),view=activeView();game.frame();const sig=[view,s.edition,s.mode,s.level?.id,Math.round(fitWidth*100),view==='select'?$$('#levels .level').map(b=>b.textContent).join('|'):'',view==='play'?s.free:'',classic()&&world.arOriginalReady?.()].join(':');
 if(sig!==signature){signature=sig;build(view,s)}
 else updateDynamic(view,s);
 if(kind==='xr'){
  for(const ctl of controllers){if(ctl.style!==s.edition){for(const c of [...ctl.emitter.children])safeDispose(c);ctl.emitter.add(toyEmitter(classic()));ctl.style=s.edition}if(ctl.ctrl.userData.source?.hand)ctl.emitter.visible=false}
  updateHands();
 }
 for(const r of [...objects]){if(r.until&&t>r.until){r.group.removeFromParent();r.mixer?.stopAllAction();objects=objects.filter(x=>x!==r);continue}if(r.mixer)r.mixer.update(dt);else{r.group.position.y=r.baseY+Math.sin(t*.002+objects.indexOf(r))*.025;if(r.head)r.head.rotation.y=Math.sin(t*.001)*.10;if(r.core)r.core.rotation.y=t*.001}}
 effects=effects.filter(e=>{if(t>=e.until||!e.object.parent){safeDispose(e.object);return false}if(e.beam&&t>=e.beam.next){drawBeam(e.object,e.beam.a,e.beam.b,e.beam.col,true);e.beam.next=t+35}if(e.velocity)e.object.position.addScaledVector(e.velocity,dt);if(e.spin)e.object.rotation.z+=dt*3;e.object.traverse(o=>{if(o.material?.transparent)o.material.opacity=Math.min(1,(e.until-t)/Math.min(250,e.duration))});return true});
 renderer.render(scene,camera);frameNo++;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&AR.active&&kind!=='xr')stop()});
addEventListener('pagehide',()=>{if(AR.active)stop()});
})();
