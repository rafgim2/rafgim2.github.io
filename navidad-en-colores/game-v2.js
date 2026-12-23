'use strict';
const titles=['Muñeco de nieve','El trineo de Papá Noel','Renitos del bosque','Un árbol lleno de regalos','El taller de los elfos','Oso polar sobre hielo','Casita de jengibre','Guerra de bolas de nieve','Pingüino y muñeco de nieve','El tren de los regalos','Calcetines junto al fuego','Decorando el árbol','Papá Noel de visita','Un cachorro entre luces','Dulces navideños','Zorrito en trineo','Mercadillo navideño','Conejito abre su regalo','Una fortaleza de nieve','Pueblo de invierno',"Mapache y las bolas de Navidad","Gatito dentro del regalo","Búho con orejeras","Erizo repartidor de regalos","Ardilla y los calcetines","Panda con corona navideña","Elefante decorando el árbol","Koala con regalos","Jirafa coloca la estrella","Foca y la bola de Navidad","Nutria con un regalo","Tigre y luces navideñas","Llama con jersey de Navidad","Panda rojo y chocolate caliente","Cervatillo con trineo de regalos","Cocodrilo y muñeco de nieve","Ovejita con orejeras","Ratón y bastón de caramelo","Caballito con cascabeles","Monito con calcetín de Navidad","Sally Face y el árbol de Navidad","Sally Face y Larry envuelven regalos"];
const colors=[['Rojo','#e63c47'],['Frambuesa','#ec4899'],['Rosa','#ff9fc4'],['Naranja','#f58a32'],['Amarillo','#ffd144'],['Crema','#fff0bc'],['Verde pino','#176d52'],['Verde','#28b56b'],['Lima','#adcf42'],['Menta','#9de7c2'],['Turquesa','#20b9ba'],['Celeste','#8bc9fa'],['Azul','#3776df'],['Marino','#203b76'],['Violeta','#825bd4'],['Lavanda','#c7adff'],['Marrón','#95522f'],['Caramelo','#d89b64'],['Piel','#f5bd91'],['Gris','#a9b5c3'],['Gris oscuro','#536171'],['Negro','#252b35'],['Dorado','#d9a83b'],['Blanco','#ffffff']];
const $=id=>document.getElementById(id);
const canvas=$('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),S=640;
const STORAGE='navidad-en-colores-v1-';
let current=-1,selected='#e63c47',chosenName='Rojo',labels=null,shades=null,imageData=null,paletteData=new Map(),undo=[],redo=[],loading=false,token=0,sparkTimer;
const images=[...(window.COLOR_ART||[]), ...(window.COLOR_ART_NEW||[])];
let category='all';
function visibleIds(){return titles.map((_,i)=>i).filter(i=>category==='all'||category==='classic'&&i<20||category==='animals'&&i>=20&&i<40||category==='sally'&&i>=40)}
const records=new Map(), thumbs=new Map();
let previewObserver=null,previewQueue=[],previewRunning=false;
function readRecord(id){if(records.has(id))return records.get(id);let saved={};try{const x=JSON.parse(localStorage.getItem(STORAGE+id));if(x&&typeof x==='object'&&!Array.isArray(x))saved=x}catch{}records.set(id,saved);return saved}
function persist(){if(current<0)return;const data=Object.fromEntries(paletteData);records.set(current,data);if(paletteData.size)thumbs.set(current,{record:data,url:makeThumbURL(canvas)});else thumbs.delete(current);try{localStorage.setItem(STORAGE+current,JSON.stringify(data))}catch{}}
function gallery(){
 const area=$('gallery');area.replaceChildren();if(previewObserver)previewObserver.disconnect();previewQueue=[];
 if('IntersectionObserver' in window)previewObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){previewObserver.unobserve(entry.target);queuePreview(entry.target,Number(entry.target.dataset.scene))}},{rootMargin:'160px'});
 const ids=visibleIds();$('galleryCount').textContent=ids.length+' dibujos';
 ids.forEach((i,j)=>{const title=titles[i];
  const b=document.createElement('button');b.type='button';b.className='scene-card';b.setAttribute('aria-label','Colorear: '+title);
  const preview=document.createElement('div');preview.className='scene-preview';
  const picture=document.createElement('img');picture.alt='';picture.loading=j<8?'eager':'lazy';picture.decoding='async';picture.src=images[i]||'';preview.append(picture);
  const num=document.createElement('span');num.className='scene-num';num.textContent=String(i+1).padStart(2,'0');preview.append(num);if(i>=20){const badge=document.createElement('span');badge.className='new-badge';badge.textContent='Nuevo';preview.append(badge)}
  if(Object.keys(readRecord(i)).length){const badge=document.createElement('span');badge.className='saved-badge';badge.textContent='✦ En progreso';preview.append(badge);picture.dataset.scene=i;const cached=thumbs.get(i);if(cached&&cached.record===readRecord(i))picture.src=cached.url;else if(previewObserver)previewObserver.observe(picture);else queuePreview(picture,i)}
  const caption=document.createElement('span');caption.className='scene-info';
  const name=document.createElement('span');name.textContent=title;const arrow=document.createElement('span');arrow.textContent='❯';caption.append(name,arrow);b.append(preview,caption);b.addEventListener('click',()=>openScene(i));area.append(b);
 });
}
function goGallery(){token++;current=-1;loading=false;$('galleryView').hidden=false;$('editorView').hidden=true;gallery();window.scrollTo({top:0,behavior:'instant'})}
function setColor(hex,name='Personalizado'){
 if(!/^#[\da-f]{6}$/i.test(hex))return;
 selected=hex.toLowerCase();chosenName=name;
 $('currentColor').style.background=selected;
 $('currentColor').title=name;$('customColor').value=selected;
 for(const el of $('palette').children)el.setAttribute('aria-pressed',String(el.dataset.hex===selected));
 $('eraser').setAttribute('aria-pressed',String(selected==='#ffffff'));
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
   else if(Object.keys(rec).length){
    const bitmap=await loadImage(images[id]);
    if(img.isConnected&&readRecord(id)===rec){
     const surface=document.createElement('canvas');surface.width=surface.height=S;
     const context=surface.getContext('2d',{willReadFrequently:true});context.fillStyle='#fff';context.fillRect(0,0,S,S);context.drawImage(bitmap,0,0,S,S);
     const original=context.getImageData(0,0,S,S),regions=segment(original.data,S,S),data=new Map();
     for(const [key,val] of Object.entries(rec)){const n=Number(key);if(n>0&&n<regions.areas.length&&/^#[\\da-f]{6}$/i.test(val)&&val.toLowerCase()!=='#ffffff')data.set(n,val)}
     renderPixels(original,regions.ids,regions.gray,data);
     context.putImageData(original,0,0);const url=makeThumbURL(surface);
     thumbs.set(id,{record:rec,url});img.src=url;
    }
   }
  }
 }catch(e){console.warn('Miniatura no disponible',id,e)}
 setTimeout(runPreview,20);
}

function loadImage(src){return new Promise((resolve,reject)=>{const a=new Image();a.onload=()=>resolve(a);a.onerror=reject;a.src=src})}
async function openScene(id){
 if(!images[id]){$('status').textContent='Este dibujo no está disponible.';return}
 const request=++token;current=id;labels=null;shades=null;imageData=null;undo=[];redo=[];paletteData=new Map();loading=true;
 $('galleryView').hidden=true;$('editorView').hidden=false;$('sceneNumber').textContent='DIBUJO '+(id+1)+' DE '+titles.length;$('sceneTitle').textContent=titles[id];
 $('loading').hidden=false;updateButtons();window.scrollTo({top:0,behavior:'instant'});$('status').textContent='Preparando el dibujo…';
 try{
  const bitmap=await loadImage(images[id]);if(request!==token)return;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,S,S);ctx.drawImage(bitmap,0,0,S,S);
  imageData=ctx.getImageData(0,0,S,S);
  const result=segment(imageData.data,S,S);labels=result.ids;shades=result.gray;
  for(const [key,val] of Object.entries(readRecord(id))){const n=Number(key);if(n>0&&n<result.areas.length&&/^#[\da-f]{6}$/i.test(val)&&val.toLowerCase()!=='#ffffff')paletteData.set(n,val)}
  paint();
  loading=false;$('loading').hidden=true;updateButtons();$('status').textContent='Elige un color y toca para pintar.';
 }catch(e){if(request!==token)return;loading=false;$('loading').hidden=true;$('status').textContent='No se ha podido abrir este dibujo. Vuelve a la galería.';console.error(e);updateButtons()}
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
function paint(){if(!labels)return;renderPixels(imageData,labels,shades,paletteData);ctx.putImageData(imageData,0,0)}
function setRegion(id,val){if(val&&val!=='#ffffff')paletteData.set(id,val);else paletteData.delete(id)}
function updateButtons(){const ready=!!labels&&!loading;$('undo').disabled=!ready||!undo.length;$('redo').disabled=!ready||!redo.length;$('reset').disabled=!ready||!paletteData.size;$('download').disabled=!ready}
function changed(){paint();persist();updateButtons();$('status').textContent=paletteData.size?'¡Tu dibujo va tomando color!':'Lienzo limpio. ¡A pintar!'}
function fillAt(x,y){
 if(!labels||loading||x<0||y<0||x>=S||y>=S)return false;
 const id=labels[y*S+x];if(!id)return false;
 const old=paletteData.get(id)||'#ffffff';if(old===selected)return false;
 undo.push({id,old,next:selected});redo=[];setRegion(id,selected);changed();return true;
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0&&e.pointerType==='mouse')return;
 e.preventDefault();const r=canvas.getBoundingClientRect();
 const x=Math.floor((e.clientX-r.left)*S/r.width),y=Math.floor((e.clientY-r.top)*S/r.height);
 if(fillAt(x,y)){const s=$('spark');const box=$('canvas').parentElement.getBoundingClientRect();s.hidden=false;s.className='';s.style.left=e.clientX-box.left+'px';s.style.top=e.clientY-box.top+'px';void s.offsetWidth;s.className='spark';clearTimeout(sparkTimer);sparkTimer=setTimeout(()=>{s.hidden=true},470)}
});
$('undo').addEventListener('click',()=>{if(!undo.length)return;const a=undo.pop();redo.push(a);setRegion(a.id,a.old);changed()});
$('redo').addEventListener('click',()=>{if(!redo.length)return;const a=redo.pop();undo.push(a);setRegion(a.id,a.next);changed()});
$('reset').addEventListener('click',()=>{if(!paletteData.size||!confirm('¿Borrar todos los colores de este dibujo?'))return;paletteData.clear();undo=[];redo=[];changed()});
$('eraser').addEventListener('click',()=>setColor('#ffffff','Borrador'));
$('customColor').addEventListener('input',e=>setColor(e.target.value));
$('download').addEventListener('click',()=>{if(!labels)return;const link=document.createElement('a');link.download='Navidad en colores - '+titles[current]+'.png';link.href=canvas.toDataURL('image/png');link.click();$('status').textContent='¡Dibujo listo para guardar!'});
$('back').addEventListener('click',goGallery);
$('homeBrand').addEventListener('click',e=>{e.preventDefault();goGallery()});
$('nextScene').addEventListener('click',()=>{const ids=visibleIds();openScene(ids[(ids.indexOf(current)+1)%ids.length])});
$('surprise').addEventListener('click',()=>{const ids=visibleIds();openScene(ids[Math.floor(Math.random()*ids.length)])});
$('full').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();else $('full').title='Tu navegador no admite este modo'}catch{}});
document.addEventListener('fullscreenchange',()=>{$('full').setAttribute('aria-label',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa')});
document.addEventListener('keydown',e=>{if($('editorView').hidden)return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();(e.shiftKey?$('redo'):$('undo')).click()}});
document.querySelectorAll('.category').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;document.querySelectorAll('.category').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));gallery()}));
makePalette();gallery();
