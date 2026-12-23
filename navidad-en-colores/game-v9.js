'use strict';
const titles=['Muñeco de nieve','El trineo de Papá Noel','Renitos del bosque','Un árbol lleno de regalos','El taller de los elfos','Oso polar sobre hielo','Casita de jengibre','Guerra de bolas de nieve','Pingüino y muñeco de nieve','El tren de los regalos','Calcetines junto al fuego','Decorando el árbol','Papá Noel de visita','Un cachorro entre luces','Dulces navideños','Zorrito en trineo','Mercadillo navideño','Conejito abre su regalo','Una fortaleza de nieve','Pueblo de invierno',"Mapache y las bolas de Navidad","Gatito dentro del regalo","Búho con orejeras","Erizo repartidor de regalos","Ardilla y los calcetines","Panda con corona navideña","Elefante decorando el árbol","Koala con regalos","Jirafa coloca la estrella","Foca y la bola de Navidad","Nutria con un regalo","Tigre y luces navideñas","Llama con jersey de Navidad","Panda rojo y chocolate caliente","Cervatillo con trineo de regalos","Cocodrilo y muñeco de nieve","Ovejita con orejeras","Ratón y bastón de caramelo","Caballito con cascabeles","Monito con calcetín de Navidad","Sally Face y el árbol de Navidad","Sally Face y Larry envuelven regalos","Sally Face en Navidad en Addison","Navidad en el sótano de Larry"];
const colors=[['Rojo','#e63c47'],['Frambuesa','#ec4899'],['Rosa','#ff9fc4'],['Naranja','#f58a32'],['Amarillo','#ffd144'],['Crema','#fff0bc'],['Verde pino','#176d52'],['Verde','#28b56b'],['Lima','#adcf42'],['Menta','#9de7c2'],['Turquesa','#20b9ba'],['Celeste','#8bc9fa'],['Azul','#3776df'],['Marino','#203b76'],['Violeta','#825bd4'],['Lavanda','#c7adff'],['Marrón','#95522f'],['Caramelo','#d89b64'],['Piel','#f5bd91'],['Gris','#a9b5c3'],['Gris oscuro','#536171'],['Negro','#000000'],['Dorado','#d9a83b'],['Blanco','#ffffff']];
const $=id=>document.getElementById(id);
const canvas=$('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),S=640;
const STORAGE='navidad-en-colores-v1-';
const WHITEBOARD='whiteboard';
const titleFor=id=>id===WHITEBOARD?'Pizarra blanca':titles[id];
const BRUSH_WIDTH=7,MIN_WIDTH=3,MAX_WIDTH=24;
let brushWidth=BRUSH_WIDTH,activeStrokeWidth=BRUSH_WIDTH;
try{const saved=Number(localStorage.getItem('navidad-en-colores-brush-width'));if(Number.isInteger(saved)&&saved>=MIN_WIDTH&&saved<=MAX_WIDTH)brushWidth=saved}catch{}
let brushMode=false,eraseMode=false,strokePointer=null,activeStroke=null,strokes=[],sourcePixels=null,sourceShades=null,activeColor='#000000';
const lineSurface=document.createElement('canvas');lineSurface.width=lineSurface.height=S;
const lineContext=lineSurface.getContext('2d',{willReadFrequently:true});
const inkSurface=document.createElement('canvas'),maskSurface=document.createElement('canvas'),paperSurface=document.createElement('canvas');
for(const c of [inkSurface,maskSurface,paperSurface])c.width=c.height=S;
const inkContext=inkSurface.getContext('2d',{willReadFrequently:true}),maskContext=maskSurface.getContext('2d',{willReadFrequently:true}),paperContext=paperSurface.getContext('2d');
let current=-1,selected='#e63c47',chosenName='Rojo',labels=null,shades=null,imageData=null,paletteData=new Map(),undo=[],redo=[],loading=false,token=0,sparkTimer;
const images=[...(window.COLOR_ART||[]), ...(window.COLOR_ART_NEW||[])];
let category='all';
function visibleIds(){return titles.map((_,i)=>i).filter(i=>category==='all'||category==='classic'&&i<20||category==='animals'&&i>=20&&i<40||category==='sally'&&i>=40)}
const records=new Map(), thumbs=new Map();
let previewObserver=null,previewQueue=[],previewRunning=false;
// Existing saves were a plain mapping from region id to color. Only drawings
// with added ink use the versioned format; both stay under the original key.
function validStrokes(raw){
 if(!Array.isArray(raw))return [];
 // The first brush version saved arrays of points at 7px. Preserve them.
 return raw.map(item=>Array.isArray(item)?{points:item,width:BRUSH_WIDTH}:item).filter(item=>item&&Array.isArray(item.points)&&item.points.length>=2&&item.points.length%2===0&&item.points.every(v=>Number.isFinite(v)&&v>=0&&v<=S-1)&&Number.isInteger(item.width)&&item.width>=MIN_WIDTH&&item.width<=MAX_WIDTH).map(item=>({points:item.points,width:item.width,color:/^#[0-9a-f]{6}$/i.test(item.color)?item.color.toLowerCase():'#000000',erase:item.erase===true}));
}
function readRecord(id){
 if(records.has(id))return records.get(id);
 let saved={colors:{},strokes:[]};
 try{const x=JSON.parse(localStorage.getItem(STORAGE+id));if(x&&typeof x==='object'&&!Array.isArray(x)){if(x.version===2){saved={colors:x.colors&&typeof x.colors==='object'?x.colors:{},strokes:validStrokes(x.strokes)}}else saved.colors=x}}catch{}
 records.set(id,saved);return saved;
}
function hasProgress(rec){return rec.strokes.length>0||Object.keys(rec.colors).length>0}
function persist(){
 if(current===-1)return;
 const data={colors:Object.fromEntries(paletteData),strokes:strokes.slice()};records.set(current,data);
 if(hasProgress(data))thumbs.set(current,{record:data,url:makeThumbURL(canvas)});else thumbs.delete(current);
 try{localStorage.setItem(STORAGE+current,JSON.stringify(strokes.length?{version:2,...data}:data.colors))}catch{}
}
function gallery(){
 const area=$('gallery');area.replaceChildren();if(previewObserver)previewObserver.disconnect();previewQueue=[];
 if('IntersectionObserver' in window)previewObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){previewObserver.unobserve(entry.target);queuePreview(entry.target,Number(entry.target.dataset.scene))}},{rootMargin:'160px'});
 const ids=visibleIds();$('galleryCount').textContent=ids.length+' dibujos';refreshWhiteboard();
 ids.forEach((i,j)=>{const title=titles[i];
  const b=document.createElement('button');b.type='button';b.className='scene-card';b.setAttribute('aria-label','Colorear: '+title);
  const preview=document.createElement('div');preview.className='scene-preview';
  const picture=document.createElement('img');picture.alt='';picture.loading=j<8?'eager':'lazy';picture.decoding='async';picture.src=images[i]||'';preview.append(picture);
  const num=document.createElement('span');num.className='scene-num';num.textContent=String(i+1).padStart(2,'0');preview.append(num);if(i>=20){const badge=document.createElement('span');badge.className='new-badge';badge.textContent='Nuevo';preview.append(badge)}
  if(hasProgress(readRecord(i))){const badge=document.createElement('span');badge.className='saved-badge';badge.textContent='✦ En progreso';preview.append(badge);picture.dataset.scene=i;const cached=thumbs.get(i);if(cached&&cached.record===readRecord(i))picture.src=cached.url;else if(previewObserver)previewObserver.observe(picture);else queuePreview(picture,i)}
  const caption=document.createElement('span');caption.className='scene-info';
  const name=document.createElement('span');name.textContent=title;const arrow=document.createElement('span');arrow.textContent='❯';caption.append(name,arrow);b.append(preview,caption);b.addEventListener('click',()=>openScene(i));area.append(b);
 });
}
function refreshWhiteboard(){
 const rec=readRecord(WHITEBOARD),has=hasProgress(rec),preview=$('whiteboardPreview'),cached=thumbs.get(WHITEBOARD);
 $('whiteboardStatus').textContent=has?'Continúa tu dibujo guardado':'Un lienzo vacío para tus ideas';
 $('whiteboardAction').textContent=has?'Continuar dibujando':'Empezar a dibujar';
 preview.hidden=!has;
 if(has){if(cached&&cached.record===rec)preview.src=cached.url;else queuePreview(preview,WHITEBOARD)}
 else preview.removeAttribute('src');
}
function goGallery(){finishStroke();token++;current=-1;loading=false;$('galleryView').hidden=false;$('editorView').hidden=true;gallery();window.scrollTo({top:0,behavior:'instant'})}
function setColor(hex,name='Personalizado'){
 if(!/^#[\da-f]{6}$/i.test(hex))return;
 finishStroke();if(eraseMode){eraseMode=false;brushMode=false}selected=hex.toLowerCase();chosenName=name;
 $('currentColor').style.background=selected;
 $('currentColor').title=name;$('customColor').value=selected;
 for(const el of $('palette').children)el.setAttribute('aria-pressed',String(el.dataset.hex===selected));
 updateBrushUI();
}
function updateBrushUI(){
 const active=brushMode||eraseMode;
 $('brush').setAttribute('aria-pressed',String(brushMode));
 $('fillTool').setAttribute('aria-pressed',String(!active));
 $('eraser').setAttribute('aria-pressed',String(eraseMode));
 canvas.classList.toggle('brush-active',active);
 $('brushHint').hidden=!active;$('brushControls').hidden=!active;
 $('brushHint').textContent=eraseMode?'Arrastra para borrar tus trazos. Toca una zona para quitar su color. El dibujo original se conserva.':'Dibuja libremente con el color elegido. Usa Rellenar para pintar zonas.';
 $('brushWidth').value=brushWidth;$('brushWidthValue').textContent=brushWidth+' px';
 $('brushSample').style.setProperty('--brush-size',brushWidth+'px');
 $('brushSample').style.setProperty('--brush-color',eraseMode?'#fff':selected);
 $('brushSample').classList.toggle('eraser-sample',eraseMode);
 $('brushWidth').setAttribute('aria-label',eraseMode?'Grosor de la goma':'Grosor del pincel');
 $('currentColor').style.background=eraseMode?'#fff':selected;
}
function chooseTool(mode){
 finishStroke();brushMode=mode==='brush';eraseMode=mode==='eraser';
 updateBrushUI();$('status').textContent=eraseMode?'Borra tus trazos o el color de una zona.':brushMode?'Dibuja con cualquier color de la paleta.':'Elige un color y toca para rellenar.';
}
function makePalette(){const box=$('palette');for(const [name,hex] of colors){const b=document.createElement('button');b.type='button';b.className='swatch';b.style.background=hex;b.dataset.hex=hex;b.title=name;b.setAttribute('aria-label',name);b.addEventListener('click',()=>setColor(hex,name));box.append(b)}setColor(selected,chosenName)}
// Separate the original, immutable line art into connected white areas. A
// little directional closing joins tiny gaps in hand-drawn black contours.
function segment(data,w,h){
 const n=w*h,gray=new Uint8Array(n),dark=new Uint8Array(n),barrier=new Uint8Array(n);
 for(let i=0;i<n;i++){const p=i*4;const g=Math.round(.299*data[p]+.587*data[p+1]+.114*data[p+2]);gray[i]=g;dark[i]=g<165?1:0;barrier[i]=dark[i]}
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(!dark[i]&&((dark[i-1]&&dark[i+1])||(dark[i-w]&&dark[i+w])||(dark[i-w-1]&&dark[i+w+1])||(dark[i-w+1]&&dark[i+w-1]))){barrier[i]=1;gray[i]=Math.min(gray[i],165)}}
 const ids=new Int32Array(n),queue=new Int32Array(n),areas=[0];let id=0;
 for(let p=0;p<n;p++){
  if(barrier[p]||ids[p])continue;id++;let a=0,b=1;queue[0]=p;ids[p]=id;
  while(a<b){const k=queue[a++],x=k%w;
   const visit=q=>{if(!barrier[q]&&!ids[q]){ids[q]=id;queue[b++]=q}};
   if(x>0)visit(k-1);if(x<w-1)visit(k+1);if(k>=w)visit(k-w);if(k<n-w)visit(k+w)
  }
  areas[id]=b;
 }
 // Anti-alias edge pixels: original dark strokes remain dark after rendering.
 return {ids,gray,areas};
}

// The gallery preview is rendered using the same immutable original regions
// and the same color mapping as the editor. Only color IDs stay in storage;
// thumbnails are generated locally when needed and cached in memory.
function makeThumbURL(source){
 const small=document.createElement('canvas');small.width=small.height=320;
 small.getContext('2d').drawImage(source,0,0,320,320);
 return small.toDataURL('image/webp',.86);
}
function queuePreview(img,id){
 previewQueue.push({img,id});if(!previewRunning){previewRunning=true;setTimeout(runPreview,0)}
}
async function runPreview(){
 const task=previewQueue.shift();if(!task){previewRunning=false;return}
 const {img,id}=task;
 try{
  if(img.isConnected){
   const rec=readRecord(id),existing=thumbs.get(id);
   if(existing&&existing.record===rec)img.src=existing.url;
   else if(hasProgress(rec)){
    const bitmap=id===WHITEBOARD?null:await loadImage(images[id]);
    if(img.isConnected&&readRecord(id)===rec){
     const surface=document.createElement('canvas');surface.width=surface.height=S;
     const context=surface.getContext('2d',{willReadFrequently:true});context.fillStyle='#fff';context.fillRect(0,0,S,S);if(bitmap)context.drawImage(bitmap,0,0,S,S);
     const original=context.getImageData(0,0,S,S),previewInkSurface=document.createElement('canvas');previewInkSurface.width=previewInkSurface.height=S;
     const previewInkContext=previewInkSurface.getContext('2d');
     drawInk(previewInkContext,rec.strokes,true);context.drawImage(previewInkSurface,0,0);
     const regions=segment(context.getImageData(0,0,S,S).data,S,S),data=new Map();
     for(const [key,val] of Object.entries(rec.colors)){const n=Number(key);if(n>0&&n<regions.areas.length&&/^#[0-9a-f]{6}$/i.test(val)&&val.toLowerCase()!=='#ffffff')data.set(n,val)}
     renderPixels(original,regions.ids,segment(original.data,S,S).gray,data);
     context.putImageData(original,0,0);drawInk(previewInkContext,rec.strokes);context.drawImage(previewInkSurface,0,0);const url=makeThumbURL(surface);
     thumbs.set(id,{record:rec,url});img.src=url;
    }
   }
  }
 }catch(e){console.warn('Miniatura no disponible',id,e)}
 setTimeout(runPreview,20);
}

function loadImage(src){return new Promise((resolve,reject)=>{const a=new Image();a.onload=()=>resolve(a);a.onerror=reject;a.src=src})}
async function openScene(id){
 finishStroke();brushMode=false;eraseMode=false;updateBrushUI();
 if(id!==WHITEBOARD&&!images[id]){$('status').textContent='Este dibujo no está disponible.';return}
 const request=++token;current=id;labels=null;shades=null;imageData=null;undo=[];redo=[];paletteData=new Map();strokes=[];sourcePixels=null;loading=true;
 $('galleryView').hidden=true;$('editorView').hidden=false;$('sceneNumber').textContent=id===WHITEBOARD?'DIBUJO LIBRE':'DIBUJO '+(id+1)+' DE '+titles.length;$('sceneTitle').textContent=titleFor(id);$('nextScene').style.visibility=id===WHITEBOARD?'hidden':'visible';$('nextScene').disabled=id===WHITEBOARD;canvas.setAttribute('aria-label',id===WHITEBOARD?'Pizarra blanca para dibujar libremente':'Dibujo para colorear: toca una zona para rellenarla');
 $('loading').hidden=false;updateButtons();window.scrollTo({top:0,behavior:'instant'});$('status').textContent='Preparando el dibujo…';
 try{
  const bitmap=id===WHITEBOARD?null:await loadImage(images[id]);if(request!==token)return;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,S,S);if(bitmap)ctx.drawImage(bitmap,0,0,S,S);
  sourcePixels=ctx.getImageData(0,0,S,S);sourceShades=segment(sourcePixels.data,S,S).gray;const rec=readRecord(id);strokes=rec.strokes.slice();
  const result=rebuildLines();
  for(const [key,val] of Object.entries(rec.colors)){const n=Number(key);if(n>0&&n<result.areas.length&&/^#[\da-f]{6}$/i.test(val)&&val.toLowerCase()!=='#ffffff')paletteData.set(n,val)}
  paint();setColor(selected,chosenName);
  loading=false;$('loading').hidden=true;updateButtons();$('status').textContent='Elige un color y toca para pintar.';if(id===WHITEBOARD){setColor('#000000','Negro');chooseTool('brush');$('status').textContent='¡Crea lo que imagines! Dibuja o rellena tus formas.'}
 }catch(e){if(request!==token)return;loading=false;$('loading').hidden=true;$('status').textContent='No se ha podido abrir este dibujo. Vuelve a la galería.';console.error(e);updateButtons()}
}
// Ink is always separate from the fills. Rebuilding the barriers after a stroke
// means a previously open area becomes two independently colorable regions.
function drawPath(c,points,width=BRUSH_WIDTH,color='#000000',erase=false){
 if(!points.length)return;
 c.save();c.globalCompositeOperation=erase?'destination-out':'source-over';c.strokeStyle=color;c.fillStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';
 if(points.length===2){c.beginPath();c.arc(points[0]+.5,points[1]+.5,width/2,0,Math.PI*2);c.fill()}
 else{c.beginPath();c.moveTo(points[0]+.5,points[1]+.5);for(let i=2;i<points.length;i+=2)c.lineTo(points[i]+.5,points[i+1]+.5);c.stroke()}
 c.restore();
}
function grayPixels(data){const result=new Uint8Array(S*S);for(let i=0;i<result.length;i++)result[i]=Math.round(.299*data[i*4]+.587*data[i*4+1]+.114*data[i*4+2]);return result}
function drawInk(context,list,forceBlack=false){
 context.clearRect(0,0,S,S);
 for(const stroke of list)drawPath(context,stroke.points,stroke.width,forceBlack?'#000000':stroke.color||'#000000',stroke.erase);
}
function rebuildLines(){
 drawInk(maskContext,strokes,true);drawInk(inkContext,strokes);
 lineContext.putImageData(sourcePixels,0,0);lineContext.drawImage(maskSurface,0,0);
 const result=segment(lineContext.getImageData(0,0,S,S).data,S,S);
 imageData=new ImageData(S,S);labels=result.ids;shades=sourceShades;return result;
}
function remapColors(oldIds,newIds,oldColors){
 const votes=new Map(),best=new Map();
 for(let i=0;i<newIds.length;i++){
  const n=newIds[i],o=oldIds[i];if(!n||!o)continue;
  let tally=votes.get(n);if(!tally){tally=new Map();votes.set(n,tally)}
  const color=oldColors.get(o)||'#ffffff',count=(tally.get(color)||0)+1;tally.set(color,count);
  const win=best.get(n);if(!win||count>win.count)best.set(n,{color,count});
 }
 return new Map([...best].filter(([,v])=>v.color!=='#ffffff').map(([id,v])=>[id,v.color]));
}
function finishStroke(){
 if(!activeStroke)return;
 const stroke={points:activeStroke,width:activeStrokeWidth,color:activeColor,erase:eraseMode},p=strokePointer;activeStroke=null;strokePointer=null;
 try{if(p!==null&&canvas.hasPointerCapture(p))canvas.releasePointerCapture(p)}catch{}
 if(!sourcePixels||!labels||loading)return;
 // A tap on an unmarked area retains the original fill-erasing behavior.
 if(stroke.erase){
  drawInk(inkContext,strokes);const checkBefore=inkContext.getImageData(0,0,S,S).data;
  drawInk(inkContext,[...strokes,stroke]);
  const checkAfter=inkContext.getImageData(0,0,S,S).data;
  let touched=false;for(let i=3;i<checkBefore.length;i+=4)if(checkBefore[i]!==checkAfter[i]){touched=true;break}
  if(!touched){drawInk(inkContext,strokes);paint();if(stroke.points.length<=4){const x=stroke.points[0],y=stroke.points[1];fillAt(x,y,'#ffffff')}return}
 }
 // Preserve colors as the original and added contours change.
 const before=new Map(paletteData),oldIds=labels;
 strokes.push(stroke);rebuildLines();paletteData=remapColors(oldIds,labels,before);
 undo.push({type:'ink',stroke,before,after:new Map(paletteData)});redo=[];
 changed();$('status').textContent=stroke.erase?'Trazo borrado.':'Trazo añadido. Puedes cambiar de color o volver a rellenar.';
}
function restoreHistory(action,forward){
 if(action.type==='ink'){
  if(forward){strokes.push(action.stroke);paletteData=new Map(action.after)}
  else{strokes.pop();paletteData=new Map(action.before)}
  rebuildLines();
 }else setRegion(action.id,forward?action.next:action.old);
}
function rgb(hex){return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]}
function renderPixels(imageData,labels,shades,paletteData){
 let max=0;for(let i=0;i<labels.length;i++)if(labels[i]>max)max=labels[i];
 const lookup=new Uint8Array((max+1)*3);lookup.fill(255);
 for(const [id,color] of paletteData)lookup.set(rgb(color),id*3);
 const dest=imageData.data;
 for(let i=0;i<labels.length;i++){
  const p=i*4,g=shades[i],r=labels[i]*3;
  // White of the paper remains white until painted. The ink never disappears.
  dest[p]=Math.round(lookup[r]*g/255);dest[p+1]=Math.round(lookup[r+1]*g/255);dest[p+2]=Math.round(lookup[r+2]*g/255);dest[p+3]=255;
 }
}
function paint(){if(!labels)return;renderPixels(imageData,labels,shades,paletteData);paperContext.putImageData(imageData,0,0);previewInk()}
function previewInk(){ctx.clearRect(0,0,S,S);ctx.drawImage(paperSurface,0,0);ctx.drawImage(inkSurface,0,0)}
function setRegion(id,val){if(val&&val!=='#ffffff')paletteData.set(id,val);else paletteData.delete(id)}
function updateButtons(){const ready=!!labels&&!loading;$('undo').disabled=!ready||!undo.length;$('redo').disabled=!ready||!redo.length;$('reset').disabled=!ready||(!paletteData.size&&!strokes.length);$('brush').disabled=!ready;$('fillTool').disabled=!ready;$('eraser').disabled=!ready;$('download').disabled=!ready}
function changed(){paint();persist();updateButtons();$('status').textContent=(paletteData.size||strokes.length)?'¡Tu dibujo va tomando color!':'Lienzo limpio. ¡A pintar!'}
function fillAt(x,y,color=selected){
 if(!labels||loading||x<0||y<0||x>=S||y>=S)return false;
 const id=labels[y*S+x];if(!id)return false;
 const old=paletteData.get(id)||'#ffffff';if(old===color)return false;
 undo.push({id,old,next:color});redo=[];setRegion(id,color);changed();return true;
}
function pointAt(e,clamp=false){
 const r=canvas.getBoundingClientRect();let x=Math.floor((e.clientX-r.left)*S/r.width),y=Math.floor((e.clientY-r.top)*S/r.height);
 if(clamp){x=Math.max(0,Math.min(S-1,x));y=Math.max(0,Math.min(S-1,y))}
 return [x,y];
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0&&e.pointerType==='mouse')return;
 if(!labels||loading||activeStroke)return;
 e.preventDefault();const [x,y]=pointAt(e);
 if(x<0||x>=S||y<0||y>=S)return;
 if(brushMode||eraseMode){strokePointer=e.pointerId;activeStrokeWidth=brushWidth;activeColor=selected;activeStroke=[x,y];try{canvas.setPointerCapture(e.pointerId)}catch{}drawPath(inkContext,activeStroke,activeStrokeWidth,activeColor,eraseMode);previewInk();return}
 if(fillAt(x,y)){const s=$('spark');const box=canvas.parentElement.getBoundingClientRect();s.hidden=false;s.className='';s.style.left=e.clientX-box.left+'px';s.style.top=e.clientY-box.top+'px';void s.offsetWidth;s.className='spark';clearTimeout(sparkTimer);sparkTimer=setTimeout(()=>{s.hidden=true},470)}
});
canvas.addEventListener('pointermove',e=>{
 if(!activeStroke||e.pointerId!==strokePointer)return;e.preventDefault();
 const samples=typeof e.getCoalescedEvents==='function'?e.getCoalescedEvents():[];
 for(const sample of samples.length?samples:[e]){
  const [x,y]=pointAt(sample,true),last=activeStroke.length-2,lx=activeStroke[last],ly=activeStroke[last+1];
  if(x===lx&&y===ly)continue;
  activeStroke.push(x,y);drawPath(inkContext,[lx,ly,x,y],activeStrokeWidth,activeColor,eraseMode);
 }
 previewInk();
});
canvas.addEventListener('pointerup',e=>{if(activeStroke&&e.pointerId===strokePointer){const [x,y]=pointAt(e,true);if(activeStroke.at(-2)!==x||activeStroke.at(-1)!==y)activeStroke.push(x,y);finishStroke()}});
canvas.addEventListener('pointercancel',e=>{if(e.pointerId===strokePointer)finishStroke()});
canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===strokePointer)finishStroke()});
$('brush').addEventListener('click',()=>chooseTool('brush'));
$('fillTool').addEventListener('click',()=>chooseTool('fill'));
$('brushWidth').addEventListener('input',e=>{const width=Number(e.target.value);if(!Number.isInteger(width)||width<MIN_WIDTH||width>MAX_WIDTH)return;brushWidth=width;try{localStorage.setItem('navidad-en-colores-brush-width',String(width))}catch{}updateBrushUI()});
$('undo').addEventListener('click',()=>{finishStroke();if(!undo.length)return;const a=undo.pop();redo.push(a);restoreHistory(a,false);changed()});
$('redo').addEventListener('click',()=>{finishStroke();if(!redo.length)return;const a=redo.pop();undo.push(a);restoreHistory(a,true);changed()});
$('reset').addEventListener('click',()=>{finishStroke();if((!paletteData.size&&!strokes.length)||!confirm('¿Borrar todos los colores y trazos añadidos a este dibujo?'))return;paletteData.clear();strokes=[];undo=[];redo=[];rebuildLines();changed()});
$('eraser').addEventListener('click',()=>chooseTool('eraser'));
$('customColor').addEventListener('input',e=>setColor(e.target.value));
// Export the actual painted canvas, without sending it to a server.
let exportImage=null;
function mobileSave(){
 return !!navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'') ||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
}
function getDrawingImage(){
 const data=canvas.toDataURL('image/png'),name='Navidad en colores - '+titleFor(current)+'.png';
 let file=null;
 try{
  const raw=atob(data.split(',')[1]);const bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  file=new File([bytes],name,{type:'image/png'});
 }catch{}
 return {data,name,file};
}
function savePng(image){
 const link=document.createElement('a');link.download=image.name;link.href=image.data;
 document.body.append(link);link.click();link.remove();
 $('status').textContent='Descarga del dibujo iniciada.';
}
function canShareDrawing(image){
 try{return !!image.file&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[image.file]})}catch{return false}
}
function shareDrawing(image){
 if(!image||!canShareDrawing(image))return;
 $('saveHint').textContent='Elige Guardar imagen o Guardar en Fotos, si aparece.';
 try{
  // Invoke directly during the tap; do not await encoding or network access.
  Promise.resolve(navigator.share({files:[image.file]})).then(()=>{
   $('saveHint').textContent='Si has guardado la imagen, ya puedes cerrar esta ventana.';
  }).catch(err=>{
   $('saveHint').textContent=err?.name==='AbortError'?'Puedes volver a abrir las opciones o descargar la imagen.':'Mantén pulsada la imagen para guardarla, o usa Descargar PNG.';
  });
 }catch{$('saveHint').textContent='Mantén pulsada la imagen para guardarla, o usa Descargar PNG.'}
}
$('download').addEventListener('click',()=>{
 finishStroke();if(!labels)return;
 const image=getDrawingImage();
 if(!mobileSave()){savePng(image);return}
 exportImage=image;$('savePreview').src=image.data;
 $('saveShare').hidden=!canShareDrawing(image);
 $('saveHint').textContent='Mantén pulsado el dibujo para guardarlo en Fotos, o descarga el PNG.';
 const dialog=$('saveDialog');
 if(typeof dialog.showModal==='function'){if(!dialog.open)dialog.showModal()}
 else {dialog.setAttribute('open','');}
 if(canShareDrawing(image))shareDrawing(image);
 else if(/Android/i.test(navigator.userAgent||''))savePng(image);
});
$('saveShare').addEventListener('click',()=>shareDrawing(exportImage));
$('savePng').addEventListener('click',()=>{if(exportImage)savePng(exportImage)});
$('saveClose').addEventListener('click',()=>{const dialog=$('saveDialog');if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open')});
$('saveDialog').addEventListener('close',()=>{exportImage=null;$('savePreview').removeAttribute('src')});
$('back').addEventListener('click',goGallery);
$('homeBrand').addEventListener('click',e=>{e.preventDefault();goGallery()});
$('whiteboard').addEventListener('click',()=>openScene(WHITEBOARD));
$('nextScene').addEventListener('click',()=>{if(current===WHITEBOARD)return;const ids=visibleIds();openScene(ids[(ids.indexOf(current)+1)%ids.length])});
$('surprise').addEventListener('click',()=>{const ids=visibleIds();openScene(ids[Math.floor(Math.random()*ids.length)])});
$('full').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();else $('full').title='Tu navegador no admite este modo'}catch{}});
document.addEventListener('fullscreenchange',()=>{$('full').setAttribute('aria-label',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa')});
document.addEventListener('keydown',e=>{if($('editorView').hidden)return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();(e.shiftKey?$('redo'):$('undo')).click()}});
document.querySelectorAll('.category').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;document.querySelectorAll('.category').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));gallery()}));
makePalette();gallery();
