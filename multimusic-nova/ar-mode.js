/* MultiMusic AR: one game engine, three presentation paths.
   Native WebXR passthrough (Quest / ARCore); on iOS, camera + relative
   device orientation (not a claim of six-degree-of-freedom room tracking).
   No images, location or camera frames are sent to any server. */
(() => {
'use strict';
const T=window.THREE, game=window.MultiMusicARBridge, world=window.NovaWorld, $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
if(!T||!game||!$('#openAR'))return;
const AR=window.MultiMusicAR={active:false,entering:false,mode:null};
const chooser=document.createElement('section');chooser.id='ar-chooser';chooser.hidden=true;chooser.setAttribute('role','dialog');chooser.setAttribute('aria-modal','true');
chooser.innerHTML='<div class="ar-chooser-card"><div class="ar-label">MULTIMUSIC · MIXED REALITY</div><h2>Tu mundo, tu misión.</h2><p>Los retos de siempre, ahora flotando en tu habitación. Juega sentado o de pie, sin caminar ni apuntar a personas.</p><button id="ar-native" class="ar-choose" disabled>◈ Iniciar realidad aumentada<small>Meta Quest · manos o mandos / Android · pantalla táctil</small></button><button id="ar-camera" class="ar-choose">▣ Jugar con la cámara<small>iPhone y Android · objetos 3D con seguimiento de orientación cuando esté disponible</small></button><button id="ar-preview" class="ar-choose ar-secondary">▷ Vista de prueba 3D<small>Explora y juega sin cámara, en cualquier ordenador</small></button><p id="ar-status" role="status">Comprobando compatibilidad…</p><button id="ar-cancel" class="ar-choose ar-close">Cerrar</button></div>';
document.body.append(chooser);
const layer=document.createElement('div');layer.id='ar-layer';layer.hidden=true;layer.innerHTML='<video id="ar-video" playsinline muted autoplay hidden></video><canvas id="ar-canvas" aria-label="Juego espacial MultiMusic"></canvas><div id="ar-mobile-ui"><div class="ar-mobile-top"><button id="ar-exit">‹ Salir AR</button><span id="ar-mode-label">MULTIMUSIC AR</span><button id="ar-recenter">Centrar</button></div><div class="ar-mobile-bottom"><span id="ar-help">Pulsa las piezas flotantes para jugar.</span></div></div>';document.body.append(layer);
const video=$('#ar-video'),canvas=$('#ar-canvas'),status=$('#ar-status');
const ua=navigator.userAgent;
const isQuest=/OculusBrowser|Quest|Horizon/i.test(ua);
const isIOS=!isQuest&&(/iPad|iPhone|iPod/i.test(ua)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=!isQuest&&/Android/i.test(ua);
const isMobile=!isQuest&&(isIOS||isAndroid||navigator.userAgentData?.mobile===true);
const questSpace=()=>kind==='xr'&&isQuest;
let renderer,scene,camera,root,ui,decor,session,stream,ref,orientation=null,orientationZero=null,lastOrientation=null,orientationEnabled=false,needCenter=true,kind='',signature='',cards=[],texts=[],objects=[],effects=[],controllers=[],hands=[],last=0,rankPage=0,rowSignature='',roundNodes=[],uiKey='',frontScale=1,compact=false,fitWidth=1.6,starting=false,epoch=0,frameNo=0,attackShown=false,previousWin=false;
let ambientTheme='',ambientPieces=[],arSizeObserver=null;
const raycaster=new T.Raycaster(),p=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),v=new T.Vector3(),forward=new T.Vector3(0,0,-1);
const time=()=>performance.now();
const color=()=>game.state().edition==='classic'?'#ffcf84':'#76eaff', classic=()=>game.state().edition==='classic';
const txt=id=>$(id)?.textContent?.trim()||'';
function modeStatus(text){status.textContent=text}
function configureChooser(nativeSupported,cameraFallback=false){
 const n=$('#ar-native'),c=$('#ar-camera'),preview=$('#ar-preview');
 n.hidden=!isQuest&&!(isMobile&&!isIOS&&nativeSupported&&!cameraFallback);
 c.hidden=isQuest||!isMobile||!n.hidden;
 preview.hidden=isQuest||isMobile;
 if(isQuest){chooser.querySelector('h2').textContent='MultiMusic en realidad mixta';chooser.querySelector('.ar-chooser-card > p').textContent='Tu juego en el espacio de casa. Entra en AR con un toque o vuelve a la pantalla normal.';$('#ar-cancel').textContent='Jugar en modo normal';}
 n.disabled=!nativeSupported;c.disabled=!navigator.mediaDevices?.getUserMedia;
 n.innerHTML=isQuest?'◈ Iniciar AR en Meta Quest<small>Mandos, manos y realidad mixta</small>':'◈ Iniciar AR en Android<small>Realidad aumentada · toca las piezas en pantalla</small>';
 c.innerHTML=isIOS?'▣ Iniciar AR en iPhone / iPad<small>Cámara y seguimiento de orientación</small>':'▣ Iniciar AR con la cámara<small>Objetos 3D · toca las piezas en pantalla</small>';
 preview.innerHTML='▷ Vista 3D de prueba<small>Juega sin cámara en tu ordenador</small>';
}
async function openChooser(){chooser.hidden=false;modeStatus('Comprobando compatibilidad…');configureChooser(false);$('#ar-native').disabled=true;$('#ar-camera').disabled=true;
 try{const supported=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar');if(chooser.hidden)return;configureChooser(supported);
 modeStatus(isQuest?(supported?'Realidad mixta disponible.':'Este navegador no admite realidad mixta. Abre el navegador de Meta Quest.'):isMobile?(supported&&!isIOS?'Realidad aumentada espacial disponible.':navigator.mediaDevices?.getUserMedia?'Cámara disponible.':'La cámara no está disponible en este navegador.'):'Vista 3D sin cámara.');
 }catch{configureChooser(false);modeStatus(isQuest?'Abre el navegador de Meta Quest.':isMobile?'Puedes jugar con la cámara si está disponible.':'Vista 3D sin cámara.')}}
$('#openAR').onclick=()=>game.prepare(openChooser);$('#ar-cancel').onclick=()=>chooser.hidden=true;
$('#ar-native').onclick=()=>{chooser.hidden=true;game.prepare(()=>launch('xr'))};$('#ar-camera').onclick=()=>launch('camera');$('#ar-preview').onclick=()=>launch('preview');$('#ar-exit').onclick=()=>stop();$('#ar-recenter').onclick=()=>center();
function toggleReach(){frontScale=frontScale===1?(questSpace()?.32:.43):1;needCenter=true;signature=''}
function center(){needCenter=true;if(kind!=='xr'){orientationZero=lastOrientation?{...lastOrientation}:null;orientation=new T.Quaternion()}}
function safeDispose(obj){obj.traverse(o=>{if(o.userData.arOwn){o.geometry?.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const mat of mats){mat?.map?.dispose();mat?.dispose()}}});obj.parent?.remove(obj)}
function releaseCharacter(r){r.mixer?.stopAllAction();if(r.model)r.mixer?.uncacheRoot(r.model);for(const g of r.ownedGeometries||[])g?.dispose();for(const m of r.ownedMaterials||[])m?.dispose();r.group.removeFromParent()}
function resetLayer(){for(const r of objects)releaseCharacter(r);for(const o of [...ui.children])safeDispose(o);cards=[];texts=[];roundNodes=[];objects=[];rowSignature='';attackShown=false;rankPage=0}
function setupRenderer(){
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));
 scene=new T.Scene();camera=new T.PerspectiveCamera(62,1,.03,40);camera.position.set(0,0,0);
 root=new T.Group();scene.add(root);ui=new T.Group();root.add(ui);decor=new T.Group();scene.add(decor);ambientTheme='';ambientPieces=[];
 scene.add(new T.HemisphereLight(0xebf8ff,0x645d56,2.4));const light=new T.DirectionalLight(0xffffff,3);light.position.set(2,5,4);scene.add(light);
 resize();center();
}
// Fit the 3D viewport to the unobstructed area between the actual overlay bars.
// Pointer coordinates already use the canvas rectangle, so interaction and
// rendering stay aligned when a foldable rotates or the browser chrome changes.
function layoutAspect(){return kind==='xr'?(layer.clientWidth||innerWidth)/(layer.clientHeight||innerHeight):camera?.aspect||((layer.clientWidth||innerWidth)/(layer.clientHeight||innerHeight))}
function landscapeAR(){return !questSpace()&&(layer.clientWidth||innerWidth)>1.30*(layer.clientHeight||innerHeight)}
function narrowAR(){return !questSpace()&&!landscapeAR()&&(layer.clientWidth||innerWidth)<350}
function resize(){
 if(!renderer)return;
 if(kind!=='xr'){
  const rect=layer.getBoundingClientRect(),uiBar=$('#ar-mobile-ui'),topBar=uiBar.querySelector('.ar-mobile-top'),bottomBar=uiBar.querySelector('.ar-mobile-bottom'),cs=getComputedStyle(uiBar),top=Math.max(0,topBar.getBoundingClientRect().bottom-rect.top+3),bottom=getComputedStyle(bottomBar).visibility==='hidden'?Math.max(3,Number.parseFloat(cs.paddingBottom)||0):Math.max(4,rect.bottom-bottomBar.getBoundingClientRect().top+3);
  const left=Math.max(0,Number.parseFloat(cs.paddingLeft)||0),right=Math.max(0,Number.parseFloat(cs.paddingRight)||0),w=Math.max(1,rect.width-left-right),h=Math.max(1,rect.height-top-bottom);
  Object.assign(canvas.style,{top:top+'px',left:left+'px',right:'auto',bottom:'auto',width:w+'px',height:h+'px'});camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
 }else if(!questSpace()){
  // The actual XR renderer owns the framebuffer; only recalculate the layout.
  Object.assign(canvas.style,{top:'',left:'',right:'',bottom:'',width:'',height:''});
 }
 const width=calcWidth();if(Math.abs(width-fitWidth)>.009){fitWidth=width;signature=''}
}
function calcWidth(){if(questSpace())return 2.15;const aspect=layoutAspect();return Math.max(.25,Math.min(landscapeAR()?4.8:1.50,2*1.62*Math.tan(31*Math.PI/180)*aspect*.88))}
// DeviceOrientation coordinates are fixed to the hardware, not the current
// screen orientation (W3C Z-X'-Y'' rotation). Use the camera's physical optical
// axis and Earth's up direction so Safari's portrait/landscape roll cannot
// rotate the movement axes by 90 degrees. Keep the virtual horizon upright.
function cameraAngles(alpha,beta,gamma,lastHeading=0){
 const rad=Math.PI/180;
 const sensor=new T.Quaternion().setFromEuler(new T.Euler(beta*rad,alpha*rad,-gamma*rad,'YXZ')).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2));
 const direction=new T.Vector3(0,0,-1).applyQuaternion(sensor),horizontal=Math.hypot(direction.x,direction.z);
 return {heading:horizontal>.055?Math.atan2(-direction.x,-direction.z):lastHeading,elevation:Math.atan2(direction.y,horizontal)};
}
function orientationHandler(e){
 if(!Number.isFinite(e.alpha)||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
 const angles=cameraAngles(e.alpha,e.beta,e.gamma,lastOrientation?.heading||0);
 if(!orientationZero)orientationZero={...angles};lastOrientation=angles;
 const delta=angles.heading-orientationZero.heading,yaw=Math.atan2(Math.sin(delta),Math.cos(delta));
 const pitch=Math.max(-Math.PI*.47,Math.min(Math.PI*.47,angles.elevation-orientationZero.elevation));
 orientation=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'));
 if(!orientationEnabled){orientationEnabled=true;$('#ar-mode-label').textContent='AR · ORIENTACIÓN';$('#ar-help').textContent='Gira el móvil para explorar. Pulsa las piezas. Centrar recoloca el juego.'}
}
async function launch(which){
 if(starting||AR.active)return;starting=true;const ticket=++epoch;modeStatus('Preparando experiencia…');for(const b of chooser.querySelectorAll('button'))b.disabled=true;
 try{
  // Unlock the existing menu soundtrack on the actual launch gesture,
  // before requesting XR or camera permission (which consumes activation).
  AR.entering=true;game.resumeMusic();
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
  layer.hidden=false;chooser.hidden=true;document.body.classList.add('ar-active');AR.active=true;AR.entering=false;AR.mode=which;fitWidth=calcWidth();
  setupRenderer();document.fonts?.load('65px "Noto Music"').then(()=>{signature=''}).catch(()=>{});window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);if(window.ResizeObserver){arSizeObserver=new ResizeObserver(()=>{if(AR.active&&renderer)resize()});for(const el of [layer,$('.ar-mobile-top'),$('.ar-mobile-bottom')])if(el)arSizeObserver.observe(el)}
  $('#ar-mobile-ui').hidden=which==='xr';$('#ar-mode-label').textContent=which==='preview'?'VISTA 3D · SIN CÁMARA':'AR · CÁMARA';$('#ar-help').textContent=which==='camera'?'Pulsa las piezas. En iPhone, la posición es relativa a la cámara.':'Pulsa las piezas para probar la mecánica.';
  if(which==='xr'){
   renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
   session.addEventListener('end',onSessionEnd,{once:true});session.addEventListener('select',selectXR);session.addEventListener('visibilitychange',visibilityXR);
   setupControllers();await renderer.xr.setSession(session);ref=renderer.xr.getReferenceSpace();renderer.setAnimationLoop(frame);
  }else renderer.setAnimationLoop(frame);
  // XR session transition may temporarily pause media; restore it here.
  game.resumeMusic();
  canvas.addEventListener('pointerup',pointerSelect,{passive:false});
 }catch(e){console.warn('AR unavailable',e);await stop(true);chooser.hidden=false;configureChooser(false,which==='xr'&&!isQuest);modeStatus(which==='xr'?(isQuest?'No se pudo iniciar la realidad mixta. Comprueba los permisos y vuelve a intentarlo.':'No se pudo iniciar AR espacial. Puedes usar la cámara.'):which==='camera'?'No se pudo abrir la cámara. Comprueba los permisos.':'El dispositivo no admite esta vista 3D.');}
 finally{starting=false;for(const b of chooser.querySelectorAll('button'))b.disabled=false;if(isQuest){try{$('#ar-native').disabled=!(navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar'))}catch{$('#ar-native').disabled=true}}}
}
function onSessionEnd(){queueMicrotask(()=>stop(false,true))}
function visibilityXR(){if(session?.visibilityState==='hidden')stop(false)}
async function stop(keepChooser=false,fromXR=false){
 ++epoch;let old=session;session=null;if(old){old.removeEventListener('select',selectXR);old.removeEventListener('visibilitychange',visibilityXR);old.removeEventListener('end',onSessionEnd);if(!fromXR)try{await old.end()}catch{}}
 if(renderer){renderer.setAnimationLoop(null);if(ui)resetLayer();if(decor)for(const child of [...decor.children])safeDispose(child);ambientTheme='';ambientPieces=[];if(scene)scene.traverse(o=>{if(o.userData.arOwn&&o.parent===scene){o.geometry?.dispose();o.material?.dispose()}});renderer.dispose();renderer=null}
 if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.pause();video.srcObject=null;video.hidden=true;
 removeEventListener('deviceorientation',orientationHandler,true);removeEventListener('resize',resize);window.visualViewport?.removeEventListener('resize',resize);arSizeObserver?.disconnect();arSizeObserver=null;Object.assign(canvas.style,{top:'',left:'',right:'',bottom:'',width:'',height:''});canvas.removeEventListener('pointerup',pointerSelect);
 const was=AR.active;AR.active=false;AR.entering=false;AR.mode=null;layer.hidden=true;document.body.classList.remove('ar-active');orientation=orientationZero=lastOrientation=null;orientationEnabled=false;ref=null;signature='';uiKey='';rowSignature='';effects=[];controllers=[];hands=[];cards=[];texts=[];objects=[];last=0;frontScale=1;previousWin=false;starting=false;
 if(was)game.leave();else game.resumeMusic();if(!keepChooser)chooser.hidden=true;
}
function own(o){o.userData.arOwn=true;return o}
function rounded(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
 // Fit actual glyph ink, not only font size or string width. Canvas textures
 // can otherwise crop descenders and accents on shallow, very wide AR panels.
 function drawLines(c,text,x,y,maxWidth,size,weight='700',col='#fff',lineHeight=1.16,maxHeight=Infinity,wrap=false){
  const value=String(text||'').trim();if(!value)return;
  c.fillStyle=col;c.textAlign='center';c.textBaseline='alphabetic';
  const base=value.split('\n'),variants=[base];
  if(wrap&&base.length===1){const words=value.split(/\s+/);if(words.length>2){let best=null;for(let i=1;i<words.length;i++){const left=words.slice(0,i).join(' '),right=words.slice(i).join(' '),diff=Math.abs(left.length-right.length);if(!best||diff<best.diff)best={lines:[left,right],diff}}if(best)variants.push(best.lines)}}
  const fit=lines=>{
   let ss=Math.max(1,Math.floor(size)),metrics,top,bottom,step;
   for(;ss>=1;ss--){
    c.font=weight+' '+ss+'px Inter, Arial, sans-serif';step=ss*lineHeight;
    metrics=lines.map((l,i)=>{const m=c.measureText(l),asc=m.actualBoundingBoxAscent||ss*.78,desc=Math.max(0,m.actualBoundingBoxDescent??ss*.22);return{asc,desc,width:Math.max(m.width,(m.actualBoundingBoxLeft||0)+(m.actualBoundingBoxRight||0)),offset:i*step}});
    top=Math.min(...metrics.map(m=>m.offset-m.asc));bottom=Math.max(...metrics.map(m=>m.offset+m.desc));
    if(metrics.every(m=>m.width<=maxWidth)&&bottom-top<=maxHeight)break;
   }
   return{lines,ss:Math.max(1,ss),metrics,top,bottom,step};
  };
  let best=fit(base);for(const v of variants.slice(1)){const candidate=fit(v);if(candidate.ss>best.ss*1.12)best=candidate}
  c.font=weight+' '+best.ss+'px Inter, Arial, sans-serif';
  const baseline=y-(best.top+best.bottom)/2;
  best.lines.forEach((line,i)=>c.fillText(line,x,baseline+i*best.step));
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
  const c=o.ctx,w=o.cv.width,h=o.cv.height,padX=Math.max(4,Math.min(w*.018,h*.055)),padY=Math.max(3,Math.min(h*.045,12)),red=state==='wrong',green=state==='correct'||state==='won',lit=state==='lit',neutral=state==='disabled',edge=red?'#ff546f':green?'#57ffad':lit?accent:neutral?'#71909e':accent;
  c.clearRect(0,0,w,h);
  if(o.background){const gradient=c.createLinearGradient(0,0,w,h);if(red){gradient.addColorStop(0,'#a32a48');gradient.addColorStop(1,'#48162b')}else if(green){gradient.addColorStop(0,'#14794e');gradient.addColorStop(1,'#063c35')}else if(lit){gradient.addColorStop(0,accent);gradient.addColorStop(1,'#234b72')}else if(classic()){gradient.addColorStop(0,'#714726');gradient.addColorStop(1,'#34251e')}else{gradient.addColorStop(0,'#1b4964');gradient.addColorStop(1,'#0c223d')}
  rounded(c,padX,padY,w-padX*2,h-padY*2,Math.min(28,h*.12));c.fillStyle=gradient;c.fill();if(o.border){c.strokeStyle=edge;c.lineWidth=Math.min(lit||green||red?9:4,h*.065);c.stroke();c.strokeStyle='#ffffff45';c.lineWidth=Math.min(2,h*.026);rounded(c,padX*2,padY*2,w-padX*4,h-padY*4,Math.min(24,h*.09));c.stroke()}
  if(classic()&&o.block){c.globalAlpha=.11;c.strokeStyle='#ffaa66';for(let i=0;i<13;i++){let x=i/13*w;c.beginPath();c.moveTo(x,padY*2);c.lineTo(x+Math.sin(i)*10,h-padY*2);c.stroke()}c.globalAlpha=1}
  }
  if(staffIndex!==null)drawStaff(c,staffIndex,w,h);
  else{
   const marginX=Math.max(w*.078,padX*2+5),marginY=Math.max(h*.15,padY*2+5),innerW=w-marginX*2,innerH=h-marginY*2;
   const hasSub=!!String(sub||'').trim(),hasExtra=!!String(extra||'').trim(),gap=h*.065;
   const contentH=innerH-(hasExtra?innerH*.20+gap:0);
   const mainH=hasSub?(contentH-gap)*.64:contentH,subH=hasSub?contentH-gap-mainH:0;
   const mainSize=o.isAnswer?Math.min(h*.54,w*.55,265):Math.min(h*(hasSub?.43:.52),w*.25,116);
   drawLines(c,label,w/2,marginY+mainH/2,innerW,mainSize,'800',neutral?'#c5d6e0':'#ffffff',1.14,mainH,!o.isAnswer);
   if(hasSub)drawLines(c,sub,w/2,marginY+mainH+gap+subH/2,innerW,Math.min(h*.20,w*.085,39),'600','#e1eef5',1.14,subH,true);
   if(hasExtra)drawLines(c,extra,w/2,h-marginY-innerH*.10,innerW,Math.min(h*.12,24),'600','#b7deec',1.14,innerH*.20,true);
  }
 if(o.block){o.block.material.color.set(red?0x9f1737:green?0x187748:lit?accent:classic()?0x865025:0x21425b);o.block.material.emissive.set(edge);o.block.material.emissiveIntensity=red||green||lit?.38:.05}
 o.texture.needsUpdate=true;
}
function place(o,x,y,z,yaw=0){o.group.position.set(x,y,z);o.group.rotation.y=yaw;o.baseYaw=yaw;return o}
function panel(x,y,w,h,label='',sub='',state='normal',accent=color(),staffIndex=null){let o=surface(w,h);place(o,x,y,questSpace()?-2.12:-1.76,questSpace()?-x*.22:0);paint(o,label,sub,state,accent,staffIndex);texts.push(o);return o}
function card(x,y,w,h,label,sub,action,{state='normal',accent=color(),yaw=0,z=-1.66,button=null}={}){
 const o=surface(w,h,{solid:true});place(o,x,y,z,yaw);o.action=action;o.enabled=!!action;o.button=button;o.isAnswer=!!button;o.plane.userData.arCard=o;o.block.userData.arCard=o;paint(o,label,sub,state,accent);cards.push(o);return o;
}
function bottomButton(label,action,x=0,w=.33){return card(x,questSpace()?(uiKey==='play'?-1.27:-.94):landscapeAR()?-.75:(uiKey==='play'?-.87:-.78),w,questSpace()?.19:landscapeAR()?.23:.145,label,'',action,{z:questSpace()?-2.12:-1.73,yaw:questSpace()?-x*.22:0})}
function buttonAction(el){return()=>game.button(el)}
function menuGrid(entries,y=.20){const n=entries.length,cols=n<=3?n:n===4?2:Math.min(narrowAR()?4:5,n),gap=questSpace()?.10:narrowAR()?.015:.028,w=(fitWidth-gap*(cols-1))/cols,h=questSpace()?.29:narrowAR()&&n>8?.195:.245;
 entries.forEach((e,i)=>{let r=Math.floor(i/cols),count=Math.min(cols,n-r*cols),j=i%cols,x=(j-(count-1)/2)*(w+gap);card(x,y-r*(h+(questSpace()?.10:.065)),w,h,e.label,e.sub,e.action,{accent:e.accent||color(),state:e.state||'normal',z:questSpace()?-2.08:-1.73,yaw:questSpace()?-x*.22:0})})
}
function makeCharacter(parent,x,y,z,scale,kindName){
 if(!world.arCharacter)return null;try{const r=world.arCharacter(parent,classic()?0xc5613e:0x67e9ff,scale,kindName);r.group.position.set(x,y,z);r.baseY=y;r.arBaseScale=scale;r.arLift=0;
 // Nova shares the primitive mesh geometries and most materials with the
 // regular renderer. Only its per-robot torso/glow/core are owned by this rig.
 if(!classic()){r.ownedGeometries=[r.core?.geometry];r.ownedMaterials=[r.glow,r.group.children[0]?.material]}else if(r.original)r.ownedMaterials=[r.glow];
 objects.push(r);return r}catch(e){console.warn('AR character unavailable',e);return null}
}
function portraitAR(){return !questSpace()&&(layer.clientWidth||innerWidth)<(layer.clientHeight||innerHeight)*.95}
function homeMascot(){
 const wide=questSpace(),old=classic();
 // In the headset the host occupies the empty central space below the
 // reach switch, between the two bottom controls, slightly in front of them.
 // The mobile layout has no reach switch, so the mascot floats over its title.
 const y=wide?(old?-1.045:-1.015):.68,z=wide?(old?-1.83:-1.78):-2.02;
 const scale=wide?(old?.15:.19):.115;
 const r=makeCharacter(ui,0,y,z,scale,old?'guard':null);
 if(r){r.group.rotation.y=.07;r.arMascot=true;r.arBob=.009}
 return r;
}
function answerRobot(o){
 const wide=questSpace(),scale=wide?Math.min(o.h*.32,o.w*.30,.100):Math.min(o.h*.27,o.w*.35,.063);
 // Keep the head and shoulders above its own block, behind the block face.
 // Each row has its own vertical breathing space; no robot sits on the text.
 const offset=wide?.13:.10,x=o.group.position.x-Math.sin(o.baseYaw)*offset,z=o.group.position.z-Math.cos(o.baseYaw)*offset;
 const visibleHeight=wide?.14:narrowAR()?.038:.078,base=o.group.position.y+o.h*.5+visibleHeight-2.91*scale;
 const r=makeCharacter(ui,x,base,z,scale,null);if(r){r.group.rotation.y=o.baseYaw;r.arPad=o;r.arBob=wide?.009:.005;r.arBaseScale=scale}
 return r;
}
// Keep ambience in the real room, not attached to the answer board's scale.
function rebuildDecor(){
 const theme=classic()?'classic':'nova';if(ambientTheme===theme&&ambientPieces.length)return;
 for(const o of [...decor.children])safeDispose(o);ambientTheme=theme;ambientPieces=[];
 const palette=classic()?[0xf5c879,0xffdda2,0xdfa1ff,0x83cbe9]:[0x76dcff,0x9caaff,0x75edca,0xd19bff];
 // Open a generous forward corridor for the entire game. The remaining
 // decorations extend around both sides, behind the player and overhead.
 const slots=[];
 for(let i=0;i<14;i++){const a=(58+i*(244/13))*Math.PI/180;slots.push({a,y:.02+Math.sin(i*1.7)*.47,r:2.9+(i%3)*.33})}
 for(let i=0;i<8;i++){const a=(45+i*45)*Math.PI/180;slots.push({a,y:1.55+(i%3)*.16,r:2.65+(i%2)*.35})}
 for(let i=0;i<4;i++){const a=(100+i*54)*Math.PI/180;slots.push({a,y:-.88-(i%2)*.22,r:3.22})}
 if(questSpace()){
  for(let i=0;i<18;i++)slots.push({a:(62+i*236/17)*Math.PI/180,y:.47+Math.sin(i*2.1)*.84,r:2.55+(i%4)*.36,symbol:true});
  for(let i=0;i<8;i++)slots.push({a:(45+i*45)*Math.PI/180,y:1.88+(i%2)*.22,r:2.55+(i%3)*.28,symbol:true});
  // A softly glowing foreground of musical and mathematical glyphs appears
  // only while browsing menus. Interleave heights and depths across the view.
  const menuSlots=[[-34,.85,2.4],[-20,1.12,2.5],[-8,.94,2.3],[13,1.08,2.4],[32,.87,2.5],
    [-27,.27,1.80],[-14,-.02,1.95],[0,.16,1.82],[15,-.11,1.93],[31,.28,1.85],
    [-33,-.77,2.25],[-15,-.63,1.94],[9,-.60,1.89],[28,-.85,2.2]];
  menuSlots.forEach(([a,y,r])=>slots.push({a:a*Math.PI/180,y,r,symbol:true,menuOnly:true}));
 }
 const symbols=['♫','2','7','×','♪','3 × 4','♬','5','+','𝄞','8','6 × 2','9','♩','4','÷','10','𝄢','1','−','2 + 5','DO','6','MI','SOL','12'];
 let symbolIndex=0;
 slots.forEach(({a,y,r,symbol=false,menuOnly=false},i)=>{
  const group=new T.Group();decor.add(group);const tint=palette[i%palette.length],style=i%5;
  const mat=(opacity)=>new T.MeshBasicMaterial({color:tint,transparent:true,opacity,depthWrite:false,toneMapped:false});
  const mesh=(g,opacity,x=0,yy=0,z=0)=>{const o=own(new T.Mesh(g,mat(opacity)));o.position.set(x,yy,z);o.userData.ambientOpacity=opacity;group.add(o);return o};
  // Actual curved/rounded 3D objects, not billboarded square particles.
  if(symbol){
   const label=symbols[symbolIndex++%symbols.length],cv=document.createElement('canvas');cv.width=256;cv.height=128;
   const ctx=cv.getContext('2d');ctx.clearRect(0,0,256,128);ctx.font=(label.length>2?'bold 57px':'bold 92px')+' "Noto Music", system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillStyle='#'+tint.toString(16).padStart(6,'0');ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=10;ctx.fillText(label,128,66,235);
   const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;
   const o=own(new T.Mesh(new T.PlaneGeometry(.31,.155),new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.55,depthWrite:false,toneMapped:false,side:T.DoubleSide})));o.userData.ambientOpacity=.55;group.add(o);
  }else if(style===0){const ring=mesh(new T.TorusGeometry(.105,.006,8,36),.42);ring.rotation.x=.45;mesh(new T.SphereGeometry(.020,10,8),.64)}
  else if(style===1){const gem=mesh(new T.OctahedronGeometry(.052,0),.44);gem.scale.y=1.5;const orbit=mesh(new T.TorusGeometry(.087,.004,6,24),.32);orbit.rotation.x=Math.PI/2}
  else if(style===2){mesh(new T.SphereGeometry(.037,12,10),.32);mesh(new T.SphereGeometry(.018,10,8),.76)}
  else if(style===3&&classic()){const crescent=mesh(new T.TorusGeometry(.093,.007,8,30,Math.PI*1.55),.45);crescent.rotation.z=.48;const jewel=mesh(new T.SphereGeometry(.017,10,8),.64,.077,.055,0)}
  else if(style===3){const ring=mesh(new T.TorusGeometry(.089,.006,7,30),.42);ring.rotation.y=.56;const orb=mesh(new T.SphereGeometry(.023,12,8),.58,.08,0,0)}
  else {const gem=mesh(new T.IcosahedronGeometry(.040,0),.40);gem.rotation.z=.4;mesh(new T.SphereGeometry(.011,8,6),.69,.060,.036,-.018)}
  group.position.set(Math.sin(a)*r,y,-Math.cos(a)*r);group.rotation.y=-a;
  ambientPieces.push({group,base:group.position.clone(),yaw:-a,phase:i*2.39996,radius:symbol?.19:.14,symbol,menuOnly});
 });
}
// Conservatively reserve the angular silhouette of each game panel/card.
// This also protects the play area if the user walks or turns in passthrough,
// even when a decoration would otherwise project over it from behind.
function updateAmbient(t,frameXR,s){
 if(!decor)return;decor.visible=!!s.effects;if(!decor.visible)return;
 const eye=new T.Vector3();if(kind==='xr'){const pose=frameXR?.getViewerPose(ref||renderer.xr.getReferenceSpace());if(!pose)return;const pos=pose.transform.position;eye.set(pos.x,pos.y,pos.z)}else camera.getWorldPosition(eye);
 root.updateMatrixWorld(true);decor.updateMatrixWorld(true);
 const zones=[];for(const panel of [...cards,...texts]){if(!panel.group.visible)continue;const center=panel.group.getWorldPosition(new T.Vector3()),d=center.sub(eye),len=d.length();if(len<.02)continue;const scale=panel.group.getWorldScale(new T.Vector3());const radius=Math.hypot(panel.w*scale.x*.5,panel.h*scale.y*.5)+.055;zones.push({direction:d.divideScalar(len),angle:Math.asin(Math.min(.99,radius/len))})}
 const decorationEffects=effects.filter(e=>e.ambient&&e.object.parent===decor);for(const e of decorationEffects){const d=decor.localToWorld(e.object.position.clone()).sub(eye),l=d.length();e.object.visible=l>.45&&!zones.some(z=>d.clone().normalize().dot(z.direction)>Math.cos(Math.min(Math.PI,z.angle+Math.asin(Math.min(.99,.06/l))+.035)))}
 ambientPieces.forEach((piece,i)=>{
  const {group,base,phase,yaw,radius,menuOnly}=piece,seconds=t*.001;
  if(menuOnly&&!['home','select','settings'].includes(uiKey)){group.visible=false;piece.clearSince=null;return}
  const drift=menuOnly?2.2:1;
  group.position.set(base.x+.045*drift*Math.sin(seconds*.55+phase),base.y+.075*drift*Math.sin(seconds*.68+phase),base.z+.045*drift*Math.cos(seconds*.43+phase));
  group.rotation.set(.16*Math.sin(seconds*.45+phase),yaw+.23*Math.sin(seconds*.36+phase),.12*Math.cos(seconds*.40+phase));
  const d=decor.localToWorld(group.position.clone()).sub(eye),distance=d.length();if(distance<.45){group.visible=false;piece.clearSince=null;return}
  d.divideScalar(distance);const angle=Math.asin(Math.min(.99,radius/distance));
  // Margin covers stereo eye separation and a small amount of head motion
  // between frames; no object may overlap an answer or results panel.
  const blocked=zones.some(z=>d.dot(z.direction)>Math.cos(Math.min(Math.PI,z.angle+angle+(group.visible?.035:.065))));
  // Menu glyphs may drift into the foreground. Keep them translucent over
  // controls, while preserving the strict angular protection during play/results.
  if(blocked&&!menuOnly){group.visible=false;piece.clearSince=null;return}
  if(!group.visible||piece.clearSince==null)piece.clearSince=t;
  group.visible=true;const fade=Math.min(1,.15+(t-piece.clearSince)/350);
  group.children.forEach(o=>{if(o.material)o.material.opacity=(o.userData.ambientOpacity||.5)*fade*(menuOnly&&blocked?.48:1)});
 });
}
function activeView(){if($('#graduation').classList.contains('open'))return 'graduation';if($('#dialog').classList.contains('open'))return 'dialog';if($('#result').classList.contains('open'))return 'result';return game.state().screen}
function build(view,s){
 resetLayer();rebuildDecor();uiKey=view;layer.dataset.view=view;let title=classic()?'MULTIMUSIC · CLÁSICO':'MULTIMUSIC · NOVA';
 if(view==='home'){
 const homeDrop=questSpace()?0:.13;
 panel(0,.62-homeDrop,fitWidth,.22,title,'REALIDAD AUMENTADA');
 panel(0,.38-homeDrop,fitWidth*.96,.19,'Elige tu misión',s.alias?'Jugador: '+s.alias:'');
 menuGrid([{label:'×',sub:'Tablas de multiplicar',action:buttonAction($('.mode[data-mode=math]'))},{label:'♫',sub:'Notas y oído',action:buttonAction($('.mode[data-mode=notes]'))},{label:'◇',sub:'Memoria',action:buttonAction($('.mode[data-mode=memory]'))},...(classic()?[{label:'♬',sub:'Tocar libre',action:buttonAction($('#freeClassic'))}]:[])],.11-homeDrop);
 bottomButton(classic()?'Nova':'Clásico',buttonAction($('#classic')),-fitWidth*(questSpace()?.335:.30),fitWidth*.39);
 bottomButton(questSpace()?'Modo normal':'Salir AR',()=>stop(),fitWidth*(questSpace()?.335:.30),fitWidth*.39);
 if(kind==='xr'&&isQuest)card(0,classic()?-.49:-.30,fitWidth*.40,.13,frontScale===1?'Acercar para tocar':'Alejar piezas','',toggleReach);homeMascot();
 }else if(view==='select'){
 panel(0,.62,fitWidth,.23,txt('#selectTitle'),s.mode==='memory'?'Meta: 8 secuencias':s.settings.learn?'Aprendizaje sin tiempo':s.mode==='math'?'Meta: menos de 15 s':'Meta: menos de 24 s');
 const entries=$$('#levels .level').map(b=>({label:b.querySelector('strong')?.textContent||b.querySelector('b')?.textContent,sub:b.querySelector('small')?.textContent||'',state:b.classList.contains('done')?'won':b.classList.contains('not-earned')?'wrong':'normal',action:buttonAction(b)}));menuGrid(entries,.24);
 bottomButton('‹ Menú',buttonAction($('[data-back]')),-fitWidth*.30,fitWidth*.36);
 bottomButton('Ajustes',()=>{stop().then(()=>$('#quickSettings').click())},fitWidth*.30,fitWidth*.36);
 }else if(view==='play'){
 const wide=questSpace(),land=landscapeAR(),left=land?-fitWidth*.327:0,leftW=land?fitWidth*.325:fitWidth;
 const hud=panel(left,wide?.91:land?.65:.64,wide?1.82:leftW,wide?.25:land?.25:.21);hud.role='hud';
 const question=panel(left,wide?.55:land?.27:.365,wide?1.48:leftW*.90,wide?.37:land?.39:.29);question.role='question';
 const hint=panel(left,wide?.24:land?-.04:.12,wide?1.44:leftW*.94,wide?.16:land?.20:.13);hint.role='hint';
 const bottom=panel(left,wide?-1.02:land?-.36:-.73,wide?2.12:leftW*.97,wide?.22:land?.26:.17);bottom.role='bottom';
 const back=bottomButton('‹ Volver',buttonAction($('#exitRound')),-fitWidth*(land?.30:.39),fitWidth*.31);
 if(s.level?.mode==='ear')bottomButton('▶ Oír nota',buttonAction($('#replay')),fitWidth*(land?.30:.39),fitWidth*.31);
 else bottomButton('Centrar',()=>center(),fitWidth*(land?.30:.39),fitWidth*.31);
 if(wide)card(0,-1.27,fitWidth*.23,.19,frontScale===1?'Acercar':'Alejar','',toggleReach,{z:-2.12});
 buildAnswers(s);
 }else if(view==='dialog'){
 panel(0,.35,fitWidth,.30,txt('#dialogTitle'),txt('#dialogText'));
 bottomButton('Cancelar',buttonAction($('#cancelDialog')),-fitWidth*.27,fitWidth*.42);
 bottomButton('Continuar',buttonAction($('#okDialog')),fitWidth*.27,fitWidth*.42);
 }else if(view==='result'){
 const win=$('#result .resultbox').classList.contains('win');
 if(questSpace()){
 panel(-.94,.45,1.42,.34,txt('#resultTitle'),txt('#resultScore'),win?'won':'wrong');
 const res=panel(-.94,.10,1.42,.23,txt('#resultText'),txt('#resultPlayer'));res.role='resultSummary';
 const ranks=panel(.92,.09,1.44,.95);ranks.role='ranks';
 card(.50,-.52,.62,.18,'↑ Anteriores','',()=>{rankPage=Math.max(0,rankPage-rankPageSize())},{z:-2.12,yaw:-.09});
 card(1.34,-.52,.62,.18,'Siguientes ↓','',()=>{rankPage+=rankPageSize()},{z:-2.12,yaw:-.27});
 card(-1.32,-.58,.64,.20,'‹ Menú','',buttonAction($('#backResult')),{z:-2.12,yaw:.29});
 card(-.56,-.58,.64,.20,'Repetir','',buttonAction($('#again')),{z:-2.12,yaw:.12});
 }else if(landscapeAR()){
 const lx=-fitWidth*.265,rx=fitWidth*.238;
 panel(lx,.49,fitWidth*.43,.33,txt('#resultTitle'),txt('#resultScore'),win?'won':'wrong');
 const res=panel(lx,.10,fitWidth*.43,.27,txt('#resultText'),txt('#resultPlayer'));res.role='resultSummary';
 const ranks=panel(rx,.18,fitWidth*.49,.94);ranks.role='ranks';
 card(rx-fitWidth*.125,-.45,fitWidth*.23,.18,'↑ Anteriores','',()=>{rankPage=Math.max(0,rankPage-rankPageSize())},{z:-1.73});
 card(rx+fitWidth*.125,-.45,fitWidth*.23,.18,'Siguientes ↓','',()=>{rankPage+=rankPageSize()},{z:-1.73});
 bottomButton('‹ Menú',buttonAction($('#backResult')),-fitWidth*.265,fitWidth*.25);bottomButton('Repetir',buttonAction($('#again')),fitWidth*.265,fitWidth*.25);
 }else{
 panel(0,.59,fitWidth,.25,txt('#resultTitle'),txt('#resultScore'),win?'won':'wrong');
 const res=panel(0,.35,fitWidth*.96,.16,txt('#resultText'),txt('#resultPlayer'));res.role='resultSummary';
 const ranks=panel(0,-.06,fitWidth*.96,.61);ranks.role='ranks';
 bottomButton('‹ Menú',buttonAction($('#backResult')),-fitWidth*.30,fitWidth*.38);
 bottomButton('Repetir',buttonAction($('#again')),fitWidth*.30,fitWidth*.38);
 card(-fitWidth*.26,-.46,fitWidth*.32,.12,'↑ Anteriores','',()=>{rankPage=Math.max(0,rankPage-rankPageSize())});
 card(fitWidth*.26,-.46,fitWidth*.32,.12,'Siguientes ↓','',()=>{rankPage+=rankPageSize()});
 }
 if(win&&s.effects){confetti();if(classic()){const r=makeCharacter(ui,questSpace()?0:landscapeAR()?-fitWidth*.265:fitWidth*.66,questSpace()?-.60:landscapeAR()?-.46:-.42,questSpace()?-2.30:-1.88,landscapeAR()?.10:.18,'dance-'+(s.level?.mode==='ear'?'notes':s.level?.mode||'math'));if(r)r.group.rotation.y=-.2}else{const wide=questSpace(),portrait=portraitAR(),r=makeCharacter(ui,wide?0:portrait?0:landscapeAR()?-fitWidth*.265:fitWidth*.5+.23,wide?-.48:portrait?.73:landscapeAR()?-.46:-.34,wide?-2.32:portrait?-2.08:-1.84,wide?.24:portrait?.11:landscapeAR()?.10:.19);if(r){r.arBob=.012;r.group.rotation.y=-.12}}}
 }else if(view==='graduation'){
 panel(0,.51,fitWidth,.25,'¡Maestro MultiMusic!','16/16 retos superados','won');
 panel(0,.14,fitWidth*.73,.34,'★ DIPLOMA ★',s.alias||'','won');
 makeCharacter(ui,-fitWidth*.53,-.42,-1.74,.22,'dance-math');
 bottomButton('Continuar',buttonAction($('#closeGraduation')),0,fitWidth*.5);confetti();
 }else{
 panel(0,.35,fitWidth,.30,'MultiMusic AR','Vuelve al juego normal para cambiar ajustes.');
 bottomButton(questSpace()?'Modo normal':'Salir AR',()=>stop(),0,fitWidth*.5);
 }
 updateDynamic(view,s,true);
}
function getButtons(){return $$('#answers .answer')}
function buttonLabel(b){return b.getAttribute('aria-label')||b.querySelector('.quiz-label,.memory-label')?.textContent||b.textContent.trim()}
function buildAnswers(s){
 const btns=getButtons();if(!btns.length)return;roundNodes=btns.slice();
 let count=btns.length,land=landscapeAR(),cols=narrowAR()?Math.min(4,count):count<=5?count:Math.ceil(count/2),rows=Math.ceil(count/cols),gap=land?.055:narrowAR()?.010:compact?.014:.026,w=(fitWidth*(land?.625:1)-gap*(cols-1))/cols,h=land?.36:narrowAR()&&rows>2?.15:compact?.20:.224;
 const wide=questSpace();if(wide){w=count<=4?.40:.33;h=.32}
 btns.forEach((b,i)=>{const row=Math.floor(i/cols),num=Math.min(cols,count-row*cols),j=i%cols,u=j-(num-1)/2;
  let x=u*(w+gap),z=-1.65+Math.abs(u)*.025,y=-.16-row*(h+.10)+Math.abs(u)*.020,yaw=-x*.28;
  if(land){x=fitWidth*.175+u*(w+gap);z=-1.73;y=(rows===1?.11:.32)-row*(h+.15);yaw=0}else if(narrowAR()&&rows>2){y=-.10-row*(h+.06);yaw=0}
  if(wide){const angle=u*(num<=3?.42:.32)+(rows>1?(row===0?-.035:.035):0),radius=row===0?2.13:2.02;x=Math.sin(angle)*radius;z=-Math.cos(angle)*radius;y=-.18-row*.50+Math.abs(u)*.055;yaw=-angle}
 const obj=card(x,y,w,h,buttonLabel(b),'',buttonAction(b),{button:b,yaw,z,accent:s.noColors?color():b.style.getPropertyValue('--tone')||color()});
 obj.baseY=y;obj.slot=i;obj.answer=true;
 if(!classic()&&s.effects)answerRobot(obj);
 });
}
function clearAnswers(){for(const o of cards.filter(c=>c.answer)){safeDispose(o.group)}cards=cards.filter(c=>!c.answer);for(const r of objects.filter(r=>r.arPad)){releaseCharacter(r)}objects=objects.filter(r=>!r.arPad)}
function rankPageSize(){return landscapeAR()&&(layer.clientHeight||innerHeight)<400?3:5}
function updateRanks(o){
 const rows=$$('#resultRankBody .rankrow, #resultRankBody .rank-row, #resultRankBody > div').filter(x=>x.textContent.trim()&&x.querySelector('b,strong,span'));
 const pageSize=rankPageSize(),ownIndex=rows.findIndex(x=>x.classList.contains('own'));const key=rows.map(r=>r.textContent).join('|');if(rowSignature!==key){rankPage=ownIndex>=0?Math.max(0,ownIndex-Math.floor(pageSize/2)):0;rowSignature=key}rankPage=Math.min(rankPage,Math.max(0,rows.length-pageSize));
 const label=txt('#resultRankStatus'),list=rows.slice(rankPage,rankPage+pageSize).map(r=>({line:r.innerText.replace(/\s+/g,' ').trim(),own:r.classList.contains('own')}));
 const cache=JSON.stringify([label,list,txt('#onlineStatus'),rankPage]);if(o.cache===cache)return;o.cache=cache;
 const c=o.ctx,w=o.cv.width,h=o.cv.height;c.clearRect(0,0,w,h);rounded(c,8,8,w-16,h-16,20);c.fillStyle=classic()?'#302118':'#0a1e35';c.fill();c.strokeStyle=color();c.lineWidth=4;c.stroke();
  // The ranking has separate padded bands for heading, five rows and footer.
  drawLines(c,label,w/2,h*.13,w*.84,Math.min(30,h*.080),'700','#dcf9ff',1.12,h*.10,true);
  list.forEach((row,i)=>{const step=pageSize===3?.18:.115,y=h*(.29+i*step),rh=pageSize===3?.145:.090;if(row.own){c.fillStyle='#187c4a';rounded(c,Math.max(14,w*.045),y-h*rh*.5,w-Math.max(28,w*.09),h*rh,10);c.fill()}drawLines(c,row.line,w/2,y,w*.84,Math.min(pageSize===3?39:28,h*(pageSize===3?.10:.066)),'700',row.own?'#9fffd4':'#fff',1.12,h*(pageSize===3?.11:.072))});
  if(!list.length)drawLines(c,txt('#resultRankBody')||'Consultando…',w/2,h*.49,w*.82,27,'600','#fff',1.14,h*.35,true);
  drawLines(c,txt('#onlineStatus'),w/2,h*.88,w*.84,Math.min(21,h*.055),'600','#b6dded',1.12,h*.08,true);o.texture.needsUpdate=true;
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
  if(cl.contains('memory-hit')){o.flipAt=b._memoryHitAt||o.flipAt||time();yaw+=Math.min(1,(time()-o.flipAt)/510)*Math.PI*2}else o.flipAt=0;
  o.group.rotation.y=yaw;o.group.scale.setScalar(correct&&s.effects?Math.max(.06,1-(time()-o.successAt)/580):1);
 }
 for(const r of objects.filter(x=>x.arPad)){
  const pad=r.arPad,scale=pad.group.scale.x;r.group.visible=pad.group.visible;
  if(pad.successAt&&!r.arDissolving&&pad.group.visible){r.arDissolving=true;if(s.effects){const pos=r.group.position.clone();pos.y+=r.arBaseScale*2.35;burstAt(pos,0x82f9ff)}}
  // Shrink in sync and lift the shrinking robot slightly so the disappearance
  // remains visible above the block instead of being swallowed by it.
  r.arLift=(1-scale)*(r.arBaseScale*1.7+.026);r.group.scale.setScalar(r.arBaseScale*scale);
  // A short, slightly delayed hop and wiggle on actual player presses only.
  // Keep the robot behind its panel, rather than mirroring the full panel spin.
  if(s.level?.mode==='memory'){
   const hit=pad.button._memoryHitAt,elapsed=Number.isFinite(hit)?time()-hit-65:Infinity;
   const f=Math.max(0,Math.min(1,elapsed/440)),hop=Math.sin(Math.PI*f);
   r.arLift+=hop*(questSpace()?.068:.037);
   r.group.rotation.y=pad.baseYaw+Math.sin(2*Math.PI*f)*.20;
   r.group.rotation.z=hop*Math.sin(2*Math.PI*f)*.095;
   if(r.arms)r.arms.forEach((arm,i)=>arm.rotation.z=(i?1:-1)*(.25+.55*hop));
  }
 }
 if($('#shock').classList.contains('on')&&!attackShown&&s.effects){attackShown=true;attackEffect()}if(!$('#shock').classList.contains('on'))attackShown=false;
}
function attackEffect(){
 const r=makeCharacter(ui,0,-.23,-1.52,.17,classic()?'mage':null);if(r){r.until=time()+700;world.arAnimation?.(r,'mage_attack_1',true)}
 const a=new T.Vector3(0,-.02,-1.49),b=new T.Vector3(0,-.35,-.65);root.localToWorld(a);root.localToWorld(b);beam(a,b,0xff5578,true,350);
}
function burstAt(pos,colorValue){for(let i=0;i<12;i++){const mesh=own(new T.Mesh(new T.IcosahedronGeometry(.012,0),new T.MeshBasicMaterial({color:colorValue,transparent:true,toneMapped:false})));mesh.position.copy(pos);ui.add(mesh);effects.push({object:mesh,until:time()+480,start:time(),velocity:new T.Vector3((Math.random()-.5)*.8,Math.random()*.55+.08,(Math.random()-.5)*.4),duration:480})}}
function confetti(){
 // A celebration around the space, never raining over the score/answers.
 const colors=[0x60fff0,0xffcf78,0xff9aff,0x83aaff];
 for(let i=0;i<24;i++){
  const a=(64+(i%12)*21.1)*Math.PI/180,r=2.85+.22*(i%3),y=.75+(i%4)*.26;
  const mesh=own(new T.Mesh(i%3===0?new T.TorusGeometry(.027,.005,6,18):new T.OctahedronGeometry(.022,0),new T.MeshBasicMaterial({color:colors[i%4],transparent:true,opacity:.8,depthWrite:false,toneMapped:false})));
  mesh.position.set(Math.sin(a)*r,y,-Math.cos(a)*r);decor.add(mesh);
  effects.push({object:mesh,until:time()+2800,start:time(),duration:2800,velocity:new T.Vector3(Math.sin(a)*.06,-.13-Math.random()*.09,-Math.cos(a)*.06),spin:true,ambient:true});
 }
}
// A toy electric arc. Its axis uses the WebXR target ray, not the differently
// oriented controller grip. All geometry is purely visual.
const UP=new T.Vector3(0,1,0), emitterScale=.66, muzzleDistance=()=>emitterScale*(classic()?.30:.32);
const pointerColor=source=>source?.handedness==='left'?0x22e87b:0x329dff;
const pointerCore=col=>col===0x22e87b?0xc2ffda:0xa9dcff;
function makeArcMesh(group,radius,col,opacity){
 const mesh=own(new T.Mesh(new T.CylinderGeometry(radius,radius,1,7),new T.MeshBasicMaterial({color:col,transparent:true,opacity,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending})));
 mesh.userData.alpha=opacity;group.add(mesh);return mesh;
}
function setSegment(mesh,a,b,alpha=1){
 const delta=b.clone().sub(a),len=delta.length();mesh.visible=len>.0001;mesh.position.copy(a).lerp(b,.5);mesh.quaternion.setFromUnitVectors(UP,delta.normalize());mesh.scale.y=Math.max(.0001,len);mesh.material.opacity=mesh.userData.alpha*alpha;
}
function makeArc(group,col,jagged){
 const count=jagged?22:1,core=[],halo=[],branches=[];
 for(let i=0;i<count;i++){halo.push(makeArcMesh(group,jagged?.022:.014,col,jagged?.32:.26));core.push(makeArcMesh(group,jagged?.005:.004,jagged?pointerCore(col):0xeafeff,.96))}
 if(jagged)for(let k=0;k<3;k++)branches.push(Array.from({length:6},()=>makeArcMesh(group,.0035,col,.65)));
 return {core,halo,branches,count,jagged,seed:Math.random()*200};
}
function drawBeam(arc,a,b,t,fade=1){
 const axis=b.clone().sub(a),len=axis.length();if(len<.002)return;
 const direction=axis.clone().normalize(),side=new T.Vector3().crossVectors(direction,Math.abs(direction.y)>.9?new T.Vector3(1,0,0):UP).normalize(),other=new T.Vector3().crossVectors(direction,side).normalize();
 const tick=Math.floor(t/24),seed=arc.seed,noise=i=>Math.sin(i*12.9898+tick*78.233+seed*3.1),flicker=arc.jagged?(.78+.22*Math.abs(Math.sin(t*.075+seed))):1;
 const points=[];for(let i=0;i<=arc.count;i++){const f=i/arc.count,point=a.clone().addScaledVector(axis,f);
  if(arc.jagged&&i>0&&i<arc.count){const envelop=Math.pow(Math.sin(Math.PI*f),.62),amp=Math.min(.13,len*.085)*envelop;point.addScaledVector(side,amp*(.58*Math.sin(f*42-t*.024+seed)+.42*noise(i)));point.addScaledVector(other,amp*(.58*Math.cos(f*51+t*.029+seed)+.42*noise(i+90)))}
  points.push(point)
 }
 for(let i=0;i<arc.count;i++){setSegment(arc.halo[i],points[i],points[i+1],fade*flicker);setSegment(arc.core[i],points[i],points[i+1],fade*(.9+.1*flicker))}
 if(arc.jagged)arc.branches.forEach((list,k)=>{
  const idx=4+k*5,from=points[idx],to=points[Math.min(arc.count,idx+5)];let last=from;
  list.forEach((mesh,j)=>{const f=(j+1)/list.length,n=from.clone().lerp(to,f);const envelope=Math.sin(Math.PI*f)*Math.min(.10,len*.07);n.addScaledVector(side,envelope*(k%2?1:-1)*(.65+.35*noise(j+11*k)));n.addScaledVector(other,envelope*.6*Math.sin(t*.037+j*2+k));setSegment(mesh,last,n,fade*flicker*.72);last=n})
 })
}
function beam(a,b,col,jagged=false,duration=170,source=null){
 const group=new T.Group();scene.add(group);const arc=makeArc(group,col,jagged),start=time();drawBeam(arc,a,b,start);
 const data={object:group,until:start+duration,start,duration,beam:{a:a.clone(),b:b.clone(),arc,source,range:a.distanceTo(b)}};effects.push(data);return data;
}
function pointerSelect(e){if(!AR.active||kind==='xr')return;e.preventDefault();const bounds=canvas.getBoundingClientRect();raycaster.setFromCamera(new T.Vector2((e.clientX-bounds.left)/bounds.width*2-1,-((e.clientY-bounds.top)/bounds.height*2-1)),camera);hit(raycaster.ray.origin,raycaster.ray.direction,false)}
function rayTarget(origin,direction){
 root.updateMatrixWorld(true);raycaster.set(origin,direction);
 const targets=cards.filter(c=>c.enabled&&c.group.visible).flatMap(c=>[c.plane,c.block].filter(Boolean));return raycaster.intersectObjects(targets,false)[0]||null;
}
function hit(origin,direction,shoot=false,source=null){
 const start=shoot?origin.clone().addScaledVector(direction,muzzleDistance()):origin;
 const h=rayTarget(start,direction),obj=h?.object.userData.arCard;
 if(shoot){game.shot?.();if(game.state().effects)beam(start,h?.point||start.clone().addScaledVector(direction,3.8),pointerColor(source),true,classic()?300:235,source)}
 if(obj&&obj.enabled){obj.action?.();return true}return false;
}
function toyEmitter(classicStyle,tint){
 const group=new T.Group();
 const metal=new T.MeshStandardMaterial({color:classicStyle?0xd4a15b:0x9ebfce,roughness:.27,metalness:.68});
 const shell=new T.MeshStandardMaterial({color:classicStyle?0x783744:0x203b55,roughness:.29,metalness:.38});
 const dark=new T.MeshStandardMaterial({color:classicStyle?0x30222b:0x07141e,roughness:.38,metalness:.20});
 const accent=new T.MeshStandardMaterial({color:classicStyle?0x98c6d9:0x527d97,roughness:.22,metalness:.47});
 const glow=new T.MeshBasicMaterial({color:tint,toneMapped:false});
 const glass=new T.MeshStandardMaterial({color:tint,transparent:true,opacity:.37,roughness:.18,metalness:.26,emissive:tint,emissiveIntensity:.3,depthWrite:false});
 const add=(g,mat,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{const o=own(new T.Mesh(g,mat.clone()));o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(sx,sy,sz);group.add(o);return o};
 const sphere=(mat,x,y,z,sx,sy,sz)=>add(new T.SphereGeometry(1,18,14),mat,x,y,z,0,0,0,sx,sy,sz);
 const cyl=(mat,x,y,z,r1,r2,length)=>add(new T.CylinderGeometry(r1,r2,length,18),mat,x,y,z,Math.PI/2);
 const ring=(mat,z,r,t)=>add(new T.TorusGeometry(r,t,9,24),mat,0,0,z);
 const handle=(mat,x,y,z)=>add(new T.CapsuleGeometry(.025,.069,5,12),mat,x,y,z,-.30,0,0,1,.95,1.12);
 if(classicStyle){
  // Rounded pulp-SF ray toy: enamel shell, gold collars, glass crystal,
  // glowing scalloped conductor rings and contrasting curved grip.
  sphere(shell,0,0,-.055,.066,.059,.09);sphere(metal,0,.005,-.012,.052,.045,.055);
  sphere(metal,0,-.014,-.091,.056,.046,.048);cyl(dark,0,0,-.14,.037,.044,.10);
  cyl(metal,0,0,-.205,.023,.040,.075);sphere(glass,0,0,-.249,.032,.032,.045);
  sphere(glow,0,0,-.268,.018,.018,.029);
  for(let i=0;i<4;i++){const z=-.126-i*.039,r=.055-i*.007;ring(metal,z,r,.008);ring(glow,z-.008,r*.79,.0038)}
  for(const sign of [-1,1]){sphere(accent,sign*.057,0,-.060,.012,.034,.045);for(let i=0;i<3;i++)sphere(glow,sign*.064,.019-i*.018,-.055,.0047,.006,.007)}
  handle(dark,0,-.072,-.015);sphere(shell,0,-.118,-.003,.036,.024,.044);
  add(new T.TorusGeometry(.031,.007,8,20),metal,0,-.067,-.058,0,Math.PI/2,0,1,1.15,.85);
  cyl(metal,0,0,-.284,.020,.023,.022);ring(glow,-.295,.017,.004);
 }else{
  // Layered, sculpted sci-fi toy with an illuminated energy chamber.
  sphere(shell,0,0,-.073,.065,.054,.107);sphere(metal,0,.028,-.074,.052,.029,.092);sphere(dark,0,-.028,-.106,.045,.026,.076);
  cyl(dark,0,0,-.175,.031,.048,.095);cyl(metal,0,0,-.234,.027,.039,.079);sphere(glass,0,0,-.242,.039,.039,.054);
  sphere(glow,0,0,-.264,.018,.018,.044);ring(metal,-.191,.046,.007);ring(glow,-.205,.038,.004);ring(metal,-.275,.033,.007);
  for(const sign of [-1,1]){sphere(accent,sign*.053,.003,-.085,.024,.034,.075);for(let j=0;j<3;j++){sphere(glow,sign*.077,.004,-.05-j*.028,.006,.012,.008)}}
  handle(shell,0,-.071,-.023);sphere(dark,0,-.12,-.009,.034,.022,.039);
  cyl(metal,0,0,-.304,.019,.027,.027);ring(glow,-.318,.020,.0045);
  sphere(glow,0,.053,-.067,.012,.004,.031);
  for(const sign of [-1,1]){add(new T.TorusGeometry(.023,.0035,8,20),metal,sign*.076,.003,-.080,0,Math.PI/2);sphere(dark,sign*.078,-.020,-.130,.004,.010,.023);sphere(glow,sign*.081,-.020,-.129,.003,.004,.018)}
 }
 for(const mat of [metal,shell,dark,accent,glow,glass])mat.dispose();
 group.scale.setScalar(emitterScale);return group;
}
function setupControllers(){
 for(let i=0;i<2;i++){
  const ctrl=renderer.xr.getController(i);scene.add(ctrl);
  const grip=renderer.xr.getControllerGrip(i);scene.add(grip);
  // Put the visible toy in the aim coordinate system, including the muzzle.
  const emitter=new T.Group();ctrl.add(emitter);emitter.visible=false;
  const guide=own(new T.Mesh(new T.CylinderGeometry(.0025,.0025,1,6),new T.MeshBasicMaterial({color:0x88dfff,transparent:true,opacity:.24,depthWrite:false,toneMapped:false})));scene.add(guide);guide.visible=false;
  const reticle=own(new T.Mesh(new T.RingGeometry(.012,.017,28),new T.MeshBasicMaterial({color:0x9de7ff,transparent:true,opacity:.70,depthWrite:false,toneMapped:false,side:T.DoubleSide})));scene.add(reticle);reticle.visible=false;
  ctrl.addEventListener('connected',e=>{ctrl.userData.source=e.data;emitter.visible=e.data.targetRayMode==='tracked-pointer'&&!e.data.hand});
  ctrl.addEventListener('disconnected',()=>{ctrl.userData.source=null;emitter.visible=false;guide.visible=false;reticle.visible=false});
  controllers.push({ctrl,grip,emitter,guide,reticle,style:null});
  const hand=renderer.xr.getHand(i);scene.add(hand);const tip=own(new T.Mesh(new T.SphereGeometry(.013,12,8),new T.MeshBasicMaterial({color:0xacefff,transparent:true,opacity:.72,toneMapped:false})));hand.add(tip);tip.visible=false;hands.push({hand,tip,lastTouch:null,lastTouchTime:0});
 }
}
function rayPose(frameXR,source){
 try{const t=frameXR?.getPose(source.targetRaySpace,ref||renderer.xr.getReferenceSpace())?.transform;if(!t)return null;return {origin:new T.Vector3(t.position.x,t.position.y,t.position.z),direction:new T.Vector3(0,0,-1).applyQuaternion(new T.Quaternion(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w))}}catch{return null}
}
function selectXR(e){if(!AR.active||!session)return;const pose=rayPose(e.frame,e.inputSource);if(!pose)return;
 const isHand=!!e.inputSource.hand,shoot=e.inputSource.targetRayMode==='tracked-pointer'&&!isHand;
 if(isHand&&hands.some(h=>time()-h.lastTouchTime<350))return;
 hit(pose.origin,pose.direction,shoot,shoot?e.inputSource:null)
}
function updateGuide(ctl,frameXR){
 const source=ctl.ctrl.userData.source,isPointer=source?.targetRayMode==='tracked-pointer'&&!source.hand;
 const tint=pointerColor(source);ctl.guide.material.color.setHex(tint);ctl.reticle.material.color.setHex(pointerCore(tint));
 const pose=isPointer?rayPose(frameXR,source):null;ctl.emitter.visible=!!pose;ctl.guide.visible=!!pose;ctl.reticle.visible=false;if(!pose)return;
 const a=pose.origin.clone().addScaledVector(pose.direction,muzzleDistance()),target=rayTarget(a,pose.direction),b=target?.point||a.clone().addScaledVector(pose.direction,3.8),delta=b.clone().sub(a),len=delta.length();
 ctl.guide.position.copy(a).lerp(b,.5);ctl.guide.quaternion.setFromUnitVectors(UP,delta.normalize());ctl.guide.scale.y=Math.max(.001,len);ctl.guide.material.opacity=target?.38:.20;
 ctl.reticle.position.copy(b).addScaledVector(pose.direction,-.006);ctl.reticle.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),pose.direction.clone().negate());ctl.reticle.material.opacity=target?.85:.30;ctl.reticle.visible=true;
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
 else{root.position.set(0,0,0);root.rotation.set(0,0,0);if(orientationEnabled&&lastOrientation){orientationZero={...lastOrientation};orientation=new T.Quaternion()}}
 root.scale.setScalar(frontScale);decor.position.copy(root.position);decor.quaternion.copy(root.quaternion);decor.scale.setScalar(1);needCenter=false;
}
function frame(t,frameXR){if(!AR.active||!renderer)return; if(kind==='xr'){frameXR=frameXR||renderer.xr.getFrame?.();if(!frameXR)return}const dt=Math.min(.05,(t-last)/1000||.016);last=t;
 if(kind==='camera'&&orientation)camera.quaternion.copy(orientation);else if(kind!=='xr')camera.quaternion.identity();
 if(kind==='xr'&&!ref)ref=renderer.xr.getReferenceSpace();placeRoot(frameXR);
 const s=game.state(),view=activeView();game.frame();if(view!==uiKey&&!questSpace()){layer.dataset.view=view;resize()}const sig=[view,s.edition,s.mode,s.level?.id,landscapeAR(),Math.round(fitWidth*100),view==='select'?$$('#levels .level').map(b=>b.textContent).join('|'):'',view==='play'?s.free:'',classic()&&world.arOriginalReady?.()].join(':');
 if(sig!==signature){signature=sig;build(view,s)}
 else updateDynamic(view,s);
 if(kind==='xr'){
  for(const ctl of controllers){const tint=pointerColor(ctl.ctrl.userData.source);if(ctl.style!==s.edition||ctl.tint!==tint){for(const c of [...ctl.emitter.children])safeDispose(c);ctl.emitter.add(toyEmitter(classic(),tint));ctl.style=s.edition;ctl.tint=tint}updateGuide(ctl,frameXR)}
  updateHands();
 }
 for(const r of [...objects]){if(r.until&&t>r.until){releaseCharacter(r);objects=objects.filter(x=>x!==r);continue}if(r.mixer)r.mixer.update(dt);else{r.group.position.y=r.baseY+(r.arLift||0)+Math.sin(t*.002+objects.indexOf(r))*(r.arBob??.025);if(r.head)r.head.rotation.y=Math.sin(t*.001)*.10;if(r.core)r.core.rotation.y=t*.001}}
 effects=effects.filter(e=>{if(t>=e.until||!e.object.parent){safeDispose(e.object);return false}if(e.beam){const d=e.beam,pose=d.source?rayPose(frameXR,d.source):null;if(pose){d.a.copy(pose.origin).addScaledVector(pose.direction,muzzleDistance());d.b.copy(d.a).addScaledVector(pose.direction,d.range)}drawBeam(d.arc,d.a,d.b,t,Math.min(1,(e.until-t)/85));return true}if(e.velocity)e.object.position.addScaledVector(e.velocity,dt);if(e.spin)e.object.rotation.z+=dt*3;e.object.traverse(o=>{if(o.material?.transparent)o.material.opacity=Math.min(1,(e.until-t)/Math.min(250,e.duration))});return true});
 updateAmbient(t,frameXR,s);renderer.render(scene,camera);frameNo++;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&AR.active&&kind!=='xr')stop()});
addEventListener('pagehide',()=>{if(AR.active)stop()});
// An immersive WebXR session requires browser-recognized user activation.
// Present AR first on Quest, and enter directly whenever launch activation exists.
if(isQuest&&navigator.xr){openChooser();if(navigator.userActivation?.isActive){chooser.hidden=true;game.prepare(()=>launch('xr'))}}
})();
