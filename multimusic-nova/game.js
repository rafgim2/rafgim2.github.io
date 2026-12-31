(()=>{'use strict';const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],world=window.NovaWorld,now=()=>performance.now();
const SCHOOL=new URLSearchParams(location.search).get('school')==='1';
const PREFIX=SCHOOL?'nova:school:':'nova:';
const SCHOOL_ALIASES=['Jugador 1','Jugador 2','Jugador 3','Jugador 4'];
const MEMORY_GOAL=8, MATH_GOAL=15;
const levels=[...Array.from({length:10},(_,i)=>({id:i===0?'table_2':i===1?'table22':'table'+(i+1),mode:'math',number:i+1,name:'Tabla del '+(i+1),goal:MATH_GOAL})),{id:'tablemn',mode:'notes',name:'Notas del pentagrama',goal:24},{id:'tableet',mode:'ear',name:'Entrenamiento auditivo',goal:24},...([4,6,8,10].map(n=>({id:'simon'+n,mode:'memory',number:n,name:'Memoria · '+n+' sonidos',goal:MEMORY_GOAL})))];
// Names used by the existing Firebase bridge; aliases are explicitly kept in sync with its known board map.
const boardAliases={tablemn:'tableemn'};
const DEFAULT={rotation:false,learn:false,random:false,noColors:false,records:true,music:true,sfx:true,effects:true,volume:35};
function load(key,fallback){try{return JSON.parse(localStorage.getItem(PREFIX+key))??fallback}catch{return fallback}}
let settings={...DEFAULT,...load('settings',{})},records=load('records',{}),degrees=load('degrees',{}),attempted=load('attempted',{}),learned=load('learned',{}),lastAlias=load('alias',''),mode='math',round=null,screen='home',rankWorld=!SCHOOL,rankReq=0,toastTimer,dialogOk,onlineOptIn=SCHOOL||load('onlineOptIn',false),pending=load('onlinePendingClassic',{}),onlineBusy=false,onlineSeq=0;
function save(key,value){localStorage.setItem(PREFIX+key,JSON.stringify(value))}
for(const l of levels){if(Object.prototype.hasOwnProperty.call(degrees,l.id)||records[l.id]?.length)attempted[l.id]=true}save('attempted',attempted);
const names=['DO','RE','MI','FA','SOL','LA','SI','DO′','RE′','MI′'],freqs=[261.6256,293.6648,329.6276,349.2282,391.9954,440,493.8833,523.2511,587.3295,659.2551],tones=['#61e4fc','#ffc777','#c19bff','#7cf2b6','#ff85b4','#83a9ff','#fcf28a','#e38dff','#76e5cf','#ffab88'];
let ctx,music,thinking,finalFanfare;function audioContext(){if(!ctx){try{ctx=new(window.AudioContext||window.webkitAudioContext)()}catch{}}return ctx}function audio(){const c=audioContext();if(c?.state==='suspended')c.resume().catch(()=>{});return c}
// Original Simon materials' hues recovered from the cooked shaders (Do, Re, Mi...).
const classicMemoryTones=['#ff334d','#55f22f','#3684ff','#ffe128','#a867ff','#ff9d8b','#ff35d9','#22eaff','#12a77a','#fff3bf'];
const novaMemoryTones=['#36e7ff','#ffae23','#ae63ff','#36ff7e','#ff416a','#3e83ff','#ffed24','#ff37d8','#00d1a1','#ff824b'];
const classicMode=()=>document.body.classList.contains('classic');
const classicArtwork=['logo.png','menu-math.png','menu-notes.png','menu-memory.png'].map(file=>{const img=new Image();img.src='classic-art/'+file;return img.decode().catch(()=>null)});Promise.all(classicArtwork).then(()=>{document.body.dataset.classicArtwork='ready'});
const classicFile=n=>'classic-audio/'+n+'.mp3';
let classicPitch=null,classicSamples=[],classicBuffers={},classicLoading={};
const classicVoices=new Set();
function releaseClassicVoice(v,fade=.10){
 if(!v||v.releasing)return;v.releasing=true;
 if(v.src){const c=audioContext(),t=c?.currentTime||0;try{v.g.gain.cancelScheduledValues(t);v.g.gain.setValueAtTime(v.g.gain.value,t);v.g.gain.linearRampToValueAtTime(0,t+fade);v.src.stop(t+fade+.015)}catch{}}
 else if(v.media){const a=v.media,start=a.volume,steps=5;let i=0;v.fadeTimer=setInterval(()=>{i++;a.volume=Math.max(0,start*(1-i/steps));if(i>=steps){clearInterval(v.fadeTimer);a.pause();classicVoices.delete(v)}},fade*1000/steps)}
}
function stopClassicPitch(){for(const v of classicVoices)releaseClassicVoice(v,.08);classicPitch=null}
function cacheClassicNote(i){if(classicBuffers[i]||classicLoading[i])return;const c=audioContext();if(!c)return;classicLoading[i]=fetch(classicFile('note-'+i)).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b)).then(b=>classicBuffers[i]=b).catch(()=>{}).finally(()=>delete classicLoading[i])}
function prepareClassicNotes(){for(let i=0;i<10;i++){if(!classicSamples[i]){classicSamples[i]=new Audio(classicFile('note-'+i));classicSamples[i].preload='auto'}cacheClassicNote(i)}}
// Play the recovered original two-second piano sample all the way through.
// If another note is requested first, gently release the previous note instead
// of chopping the sample at an arbitrary duration or obscuring the new pitch.
function originalPitch(hz,dur,vol){const i=freqs.indexOf(hz);if(i<0)return false;releaseClassicVoice(classicPitch,.12);const c=audio();
 if(c&&classicBuffers[i]){let src=c.createBufferSource(),g=c.createGain(),v={src,g};src.buffer=classicBuffers[i];g.gain.value=Math.min(1,vol*1.6);src.connect(g);g.connect(c.destination);classicVoices.add(v);classicPitch=v;src.onended=()=>{classicVoices.delete(v);if(classicPitch===v)classicPitch=null;src.disconnect();g.disconnect()};src.start();return true}
 const a=(classicSamples[i]||new Audio(classicFile('note-'+i))).cloneNode();const v={media:a};a.volume=Math.min(1,vol*1.5);classicVoices.add(v);classicPitch=v;a.addEventListener('ended',()=>{clearInterval(v.fadeTimer);classicVoices.delete(v);if(classicPitch===v)classicPitch=null},{once:true});a.play().catch(()=>{classicVoices.delete(v);if(classicPitch===v)classicPitch=null});return true}
let currentPitch=null;
function playTone(hz,dur=.35,vol=.43,type='sine'){if(classicMode()&&originalPitch(hz,dur,vol))return;let c=audio();if(!c)return;let t=c.currentTime,o=c.createOscillator(),g=c.createGain();if(currentPitch){try{currentPitch.g.gain.cancelScheduledValues(t);currentPitch.g.gain.setTargetAtTime(.0001,t,.009);currentPitch.o.stop(t+.045)}catch{}}o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.014);g.gain.setValueAtTime(vol*.86,t+Math.max(.02,dur-.12));g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(c.destination);currentPitch={o,g};o.start();o.stop(t+dur+.02)}
function stopPitch(){stopClassicPitch();if(!currentPitch||!ctx)return;let t=ctx.currentTime;try{currentPitch.g.gain.cancelScheduledValues(t);currentPitch.g.gain.setTargetAtTime(.0001,t,.008);currentPitch.o.stop(t+.04)}catch{}currentPitch=null}

const soundBank={},effectBuffers=new Map(),effectLoading=new Map(),mediaBank=new Map();
const novaEffects=['nova-correct.mp3','nova-lightning.mp3','nova-tick.wav','nova-menu.wav'];
const classicEffects=['click','dissolve','wrong','lightning','laugh','start'].map(classicFile);
function cacheEffect(file){if(effectBuffers.has(file))return Promise.resolve(effectBuffers.get(file));if(effectLoading.has(file))return effectLoading.get(file);const c=audioContext();if(!c)return Promise.resolve(null);
 const pending=fetch(file).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b)).then(b=>{effectBuffers.set(file,b);document.body.dataset.preloadedEffects=String(effectBuffers.size);return b}).catch(()=>null).finally(()=>effectLoading.delete(file));effectLoading.set(file,pending);return pending
}
function cachedMedia(file){if(!mediaBank.has(file)){const a=new Audio();a.preload='auto';a.src=file;a.load();mediaBank.set(file,a)}return mediaBank.get(file)}
function preloadSoundPack(classic){for(const f of (classic?classicEffects:novaEffects))cacheEffect(f);
 if(settings.music){const files=classic?['menu','rhythm','clock'].map(classicFile):['orbit-hub.mp3','nova-thinking.mp3','nova-clock.wav'];for(const f of files)cachedMedia(f)}
 if(settings.sfx){const files=classic?['victory','degree'].map(classicFile):['nova-victory.mp3'];for(const f of [...files,classic?classicFile('lose'):'nova-defeat.mp3'])cachedMedia(f)}
}
function clip(which,volume=.55){
 if(!settings.sfx)return;const files={correct:'nova-correct.mp3',wrong:'nova-lightning.mp3',tap:'nova-tick.wav',menu:'nova-menu.wav'};const classic={'correct':'correct','wrong':'lightning','tap':'click','menu':'click','error':'wrong','dissolve':'dissolve','laugh':'laugh','start':'start'};const file=classicMode()?classicFile(classic[which]||which):files[which];if(!file)return;
 const c=audio(),buffer=effectBuffers.get(file);if(c&&buffer){try{const src=c.createBufferSource(),g=c.createGain();src.buffer=buffer;g.gain.value=volume;src.connect(g);g.connect(c.destination);src.onended=()=>{src.disconnect();g.disconnect()};src.start();return}catch{}}
 // If the user taps before the network preload finishes, retain the original
 // audio as a fallback; subsequent effects use the decoded buffer.
 cacheEffect(file);if(!soundBank[file]){soundBank[file]=new Audio(file);soundBank[file].preload='auto'}
 const a=soundBank[file].cloneNode();a.volume=volume;a.play().catch(()=>{});
}
// A short, clear sound from the user's gesture, independent of media loading.
let menuBuffer;
function menuClick(){if(!settings.sfx)return;const c=audio();if(!c)return;
 if(!menuBuffer){const rate=c.sampleRate,n=Math.ceil(rate*.115);menuBuffer=c.createBuffer(1,n,rate);const a=menuBuffer.getChannelData(0);for(let i=0;i<n;i++){let t=i/rate;let attack=Math.min(1,t/.003);a[i]=attack*(.48*Math.sin(2*Math.PI*880*t)*Math.exp(-t*40)+.30*Math.sin(2*Math.PI*1460*t)*Math.exp(-t*63)+.18*(Math.random()*2-1)*Math.exp(-t*100));}}
 const b=c.createBufferSource(),g=c.createGain();b.buffer=menuBuffer;g.gain.value=.95;b.connect(g);g.connect(c.destination);b.start();}
let arShotAt=-Infinity;
function sfx(which){if(which==='wrong'&&window.MultiMusicAR?.active&&performance.now()-arShotAt<140)return;if(which==='menu'){if(classicMode())clip('menu',.95);else menuClick();return}clip(which,which==='wrong'?.72:which==='correct'?.65:.42)}
let clockTimer=null,clockAudio=null;
function stopClock(){if(clockTimer!==null){clearInterval(clockTimer);clockTimer=null}if(clockAudio){clockAudio.pause();clockAudio.currentTime=0}}
function prepareClock(r){stopClock();if(!settings.music||r.level.mode==='ear'||r.level.mode==='memory')return;
 clockAudio=cachedMedia(classicMode()?classicFile('clock'):'nova-clock.wav');clockAudio.loop=true;clockAudio.volume=0;clockAudio.play().catch(()=>{});
}
function startClock(r){if(!settings.music||r.level.mode==='ear'||r.level.mode==='memory')return;
 if(clockAudio){clockAudio.currentTime=0;clockAudio.volume=Math.max(0,settings.volume/100*.27);clockAudio.play().catch(()=>{})}
}
function haltMusic(){music?.pause();thinking?.pause();finalFanfare?.pause()}
function updateMusic(){
 if(!music){music=cachedMedia(classicMode()?classicFile('menu'):'orbit-hub.mp3');music.loop=true;music.preload='auto'}
 if(!thinking){thinking=cachedMedia(classicMode()?classicFile('rhythm'):'nova-thinking.mp3');thinking.loop=true;thinking.preload='auto'}
 music.volume=settings.volume/100*.65;thinking.volume=settings.volume/100*.35;
 const enabled=settings.music&&(document.visibilityState==='visible'||window.MultiMusicAR?.active||window.MultiMusicAR?.entering)&&!$('#graduation').classList.contains('open');
 const focus=screen==='play'&&round?.playing&&!round.free&&['math','notes'].includes(round.level.mode);
 if(enabled&&focus){music.pause();thinking.play().catch(()=>{})}
 else{thinking.pause();if(enabled&&screen!=='play')music.play().catch(()=>{});else music.pause()}
}
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('on'),1900)}
function classicAvatar(name='greeting'){const a=$('#classic-avatar');if(!a)return;if(!classicMode()){a.removeAttribute('src');a.dataset.motion='';return}if(a.dataset.motion===name)return;a.dataset.motion=name;a.src='classic-art/rafa-'+name+'.webp'}
// Classic-only portrait slots reserve visible physical space for the original
// waist-up character; the existing dock overlays only its designated empty box.
const classicHomeReserve=document.createElement('div');classicHomeReserve.className='classic-avatar-reserve home-avatar-reserve';classicHomeReserve.setAttribute('aria-hidden','true');$('.homeleft').prepend(classicHomeReserve);
const classicSelectReserve=document.createElement('div');classicSelectReserve.className='classic-avatar-reserve select-avatar-reserve';classicSelectReserve.setAttribute('aria-hidden','true');$('.selectpanel').append(classicSelectReserve);
function placeAvatar(){if(!classicMode())return;const dock=$('#classic-avatar-dock'),w=innerWidth,h=innerHeight,portrait=h>w;if(!dock)return;
 const rect=id=>$(id)?.getBoundingClientRect();dock.style.removeProperty('visibility');const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));let size,left,bottom;
 if(screen==='home'||screen==='select'){
   const slot=screen==='home'?(portrait?classicHomeReserve:$('.heroright')):classicSelectReserve,r=slot.getBoundingClientRect();
   const maxSize=portrait?Math.min(w*.68,250):Math.min(w*.27,300);
   size=Math.floor(Math.min(r.width-6,r.height-6,maxSize));left=r.left+(r.width-size)/2;bottom=h-r.bottom+(r.height-size)/2;
   if(!Number.isFinite(size)||size<=0)return;
   dock.style.setProperty('--avatar-size',size+'px');dock.style.setProperty('--avatar-left',clamp(left,0,w-size)+'px');dock.style.setProperty('--avatar-bottom',Math.max(0,bottom)+'px');return;
 } else if(screen==='play'){const q=rect('#questionBox');if(portrait){const pads=[...document.querySelectorAll('#answers .answer')].filter(e=>e.getBoundingClientRect().height>0).map(e=>e.getBoundingClientRect().top);const top=Math.max(h*.29,(q?.bottom||h*.31)+5),end=Math.min(h*.70,pads.length?Math.min(...pads)-7:h*.70);size=Math.max(48,Math.min(w*.62,end-top));left=(w-size)/2;bottom=h-end}else{size=Math.min(w*.26,h*.39);left=w*.82-size/2;bottom=h*.49}}
 else return;
 if((w<=600&&portrait||h<=500&&!portrait)){
  const content=rect('#questionBox');
  if(screen==='play'&&portrait){const pads=[...document.querySelectorAll('#answers .answer')].map(e=>e.getBoundingClientRect().top);const top=(content?.bottom||0)+4,end=Math.min(...pads)-7;size=Math.min(w*.55,end-top);left=(w-size)/2;bottom=h-end}
  else if(screen==='play'){const q=rect('#question');const hud=rect('.play-hud');const pads=rect('#answers');size=Math.min(w*.18,(pads?.top||0)-(hud?.bottom||0)-10);left=w*.86-size/2;bottom=h-(pads?.top||h*.7)+7;}
  if(!Number.isFinite(size)||size<36){dock.style.visibility='hidden';return}
 }
 dock.style.setProperty('--avatar-size',size+'px');dock.style.setProperty('--avatar-left',clamp(left,0,w-size)+'px');dock.style.setProperty('--avatar-bottom',Math.max(0,bottom)+'px')
}
window.addEventListener('resize',()=>requestAnimationFrame(placeAvatar));document.fonts?.ready.then(()=>requestAnimationFrame(placeAvatar));if(window.ResizeObserver){const avatarObserver=new ResizeObserver(()=>requestAnimationFrame(placeAvatar));for(const selector of ['.homeleft','.homeleft .eyebrow','.selectpanel','#levels','#questionBox','#answers','.home-avatar-reserve','.select-avatar-reserve','.heroright']){const el=$(selector);if(el)avatarObserver.observe(el)}}
let avatarTimer=null;function classicReact(name){if(!classicMode())return;clearTimeout(avatarTimer);classicAvatar(name);avatarTimer=setTimeout(()=>{if(screen==='play'&&round?.playing)classicAvatar('thinking')},1150)}
let learnDelayMs=0,learnAttempt=0;
function show(s){updatePlayerChip();updateQuickSummary();if(s==='home'){learnDelayMs=0;learnAttempt=0;}screen=s;document.body.dataset.screen=s;clearTimeout(avatarTimer);if(classicMode())classicAvatar(s==='play'?'thinking':'greeting');else classicAvatar();$$('.screen').forEach(e=>e.classList.toggle('show',e.id===s));document.body.classList.toggle('playing',s==='play');$$('.nav').forEach(x=>x.classList.toggle('active',x.id===({home:'navHome',select:'navHome',rank:'navRanks',settings:'navSettings'}[s]||'')));world.setMode(s==='play'?(round?.level.mode==='ear'?'notes':round?.level.mode||'home'):s==='select'?(mode==='notes'?'notes':mode):s);world.setEffects(settings.effects);updateMusic();updateDone();requestAnimationFrame(()=>{placeAvatar();world.layoutHUD?.()})}
function updateDone(){const count=levels.filter(l=>degrees[l.id]).length;$('#completed').textContent=count;$('.medals').classList.toggle('all-completed',count===levels.length);for(const mode of ['math','notes','memory']){const group=levels.filter(l=>l.mode===mode||(mode==='notes'&&l.mode==='ear')),n=group.filter(l=>degrees[l.id]).length,started=group.some(l=>attempted[l.id]),btn=$('.mode[data-mode="'+mode+'"]');if(btn){btn.classList.toggle('group-done',n===group.length);btn.classList.toggle('group-attempted',n!==group.length&&started);btn.querySelector('small').textContent=(n===group.length?'✓ ':started?'✕ ':'◯ ')+n+' de '+group.length+' superados'}}}
function openSelect(m){learnDelayMs=0;learnAttempt=0;mode=m;const data={math:['COLECCIÓN 01 · CÁLCULO','Tablas de multiplicar','Selecciona una tabla. Consigue los diez aciertos en menos de '+MATH_GOAL+' segundos.'],notes:['COLECCIÓN 02 · MÚSICA','Entrena tus oídos','Identifica notas en el pentagrama o reconoce su altura. Objetivo: menos de 24 segundos.'],memory:['COLECCIÓN 03 · MEMORIA','Secuencias sonoras','Observa, escucha y repite. Completa 8 secuencias para conseguir el núcleo. El ritmo aumenta cada dos secuencias; puedes seguir jugando.']}[m];$('#selectEyebrow').textContent=data[0];$('#selectTitle').textContent=data[1];$('#selectSub').textContent=m!=='memory'&&settings.learn?'Practica sin límite de tiempo. Las pistas te ayudarán hasta que aciertes diez veces sin ayuda.':data[2];let group=levels.filter(l=>l.mode===m||(m==='notes'&&l.mode==='ear'));let list=document.createElement('div');list.className='levels-grid '+(m==='math'?'':'short');
group.forEach(l=>{let b=document.createElement('button');b.className='level '+(degrees[l.id]?'done':attempted[l.id]?'not-earned':'');b.style.setProperty('--accent',m==='math'?'var(--gold)':m==='memory'?'var(--violet)':'var(--cyan)');let icon=document.createElement('b');icon.textContent=l.number??(l.mode==='notes'?'♪':'◉');if(classicMode()&&l.mode==='math'){icon.classList.add('original-number');icon.style.backgroundImage='url(classic-art/'+l.number+'.png)';icon.style.setProperty('--level-icon',icon.style.backgroundImage)}let title=document.createElement('strong');title.textContent=l.mode==='math'?('× '+l.number):l.name;let small=document.createElement('small');small.textContent=settings.records&&records[l.id]?.length?recordText(l,records[l.id][0]):l.mode==='memory'?MEMORY_GOAL+' secuencias':l.goal+' s';let mark=document.createElement('span');mark.className='mark';mark.textContent=degrees[l.id]?'✓ Conseguido':attempted[l.id]?'✕ No superado':'◯ Sin jugar';if(settings.learn&&l.mode!=='memory'&&learned[l.id]){mark.textContent='✓ Aprendido';b.classList.add('learn-completed')}b.append(icon,title,small,mark);b.addEventListener('click',()=>start(l));list.append(b)});$('#levels').replaceChildren(list);show('select')}
for(const l of levels.filter(x=>x.mode==='memory')){if(!load('memoryMetric33',false)&&records[l.id])records[l.id]=records[l.id].map(x=>({...x,legacyTaps:x.value,value:Math.floor((Math.sqrt(8*x.value+1)-1)/2)})).filter(x=>x.value>0)}if(!load('memoryMetric33',false)){save('records',records);save('memoryMetric33',true)}
// Restore old marks only if the level has no explicit latest-attempt status.
// An explicit false is a real failed attempt and must never be replaced by an older record.
for(const l of levels.filter(x=>x.mode==='math'))if(!Object.prototype.hasOwnProperty.call(degrees,l.id)&&(records[l.id]||[]).some(x=>Number(x.value)>0&&Number(x.value)<l.goal)){degrees[l.id]=true;attempted[l.id]=true}
for(const l of levels.filter(x=>x.mode==='memory'))if(!Object.prototype.hasOwnProperty.call(degrees,l.id)&&(records[l.id]||[]).some(x=>Number(x.value)>=MEMORY_GOAL)){degrees[l.id]=true;attempted[l.id]=true}save('degrees',degrees);save('attempted',attempted);
function memoryPoints(sequences,elapsedMs){return Math.max(1,Math.round((100000*sequences-elapsedMs/10)*10)/10)}
function pointsText(points){return Math.round(points).toLocaleString('es-ES')+' pts'}
function recordText(l,x){return l.mode==='memory'&&Number.isFinite(x.points)?pointsText(x.points):format(l,x.value)}
function rankRecords(l,a,b){if(l.mode!=='memory')return a.value-b.value;if(Number.isFinite(a.points)&&Number.isFinite(b.points))return b.points-a.points;return b.value-a.value||Number.isFinite(b.points)-Number.isFinite(a.points)}
function format(l,value){return l.mode==='memory'?value+' secuencias':Number(value).toFixed(2)+' s'}
const challengeSettings=[['rotation','Girar las respuestas','Las piezas giran y ocultan las respuestas al voltear.'],['learn','Modo aprendizaje','Practica con pistas hasta acertar las diez sin ayuda.']];
const memorySettings=[['random','Secuencias nuevas cada ronda','Desactivado: la secuencia añade un sonido cada vez.'],['noColors','Mostrar colores','Ilumina las notas para ayudarte a recordar.',true]];
const audioSettings=[['music','Música y reloj suave','El reloj se silencia en oído y memoria.'],['sfx','Sonidos del juego','Pulsaciones, aciertos y fanfarrias.'],['effects','Efectos visuales','Partículas, pulsos y animaciones.']];
function makeToggle(key,title,desc,invert=false){let div=document.createElement('div');div.className='setting';let t=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small');b.textContent=title;s.textContent=desc;t.append(b,s);const enabled=()=>invert?!settings[key]:!!settings[key];let ctrl=document.createElement('div'),state=document.createElement('span');ctrl.className='setting-control';state.className='setting-state';state.textContent=enabled()?'Sí':'No';let btn=document.createElement('button');btn.className='toggle '+(enabled()?'on':'');btn.setAttribute('role','switch');btn.setAttribute('aria-label',title);btn.setAttribute('aria-checked',enabled());btn.onclick=()=>{settings[key]=!settings[key];save('settings',settings);btn.classList.toggle('on',enabled());btn.setAttribute('aria-checked',enabled());state.textContent=enabled()?'Sí':'No';world.setEffects(settings.effects);updateMusic();updateQuickSummary()};ctrl.append(state,btn);div.append(t,ctrl);return div}
function settingsHeading(text){let el=document.createElement('h4');el.className='setting-heading';el.textContent=text;return el}
let settingsPage='challenge';
function selectSettingsPage(page){settingsPage=page;for(const b of document.querySelectorAll('[data-settings-page]')){const on=b.dataset.settingsPage===page;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}for(const el of document.querySelectorAll('[data-settings-content]'))el.hidden=el.dataset.settingsContent!==page}
for(const b of document.querySelectorAll('[data-settings-page]'))b.onclick=()=>selectSettingsPage(b.dataset.settingsPage);
function settingsView(){$('#toggle-list').replaceChildren(...challengeSettings.map(x=>makeToggle(...x)));$('#memory-settings-list').replaceChildren(...memorySettings.map(x=>makeToggle(...x)));$('#audio-list').replaceChildren(...audioSettings.slice(0,2).map(x=>makeToggle(...x)));$('#display-list').replaceChildren(makeToggle(...audioSettings[2]),makeToggle('records','Mostrar récords en los niveles','Consulta las marcas al elegir una prueba.'));$('#playerName').value=lastAlias;$('#volume').value=settings.volume;$('#volumeValue').textContent=settings.volume+'%';selectSettingsPage(settingsPage);show('settings')}
function updateQuickSummary(){const b=$('#quickSettings');if(!b)return;b.textContent=mode==='memory'?'⚙ '+(settings.random?'Aleatorio':'Acumulativo')+' · '+(settings.noColors?'Sin color':'Color'):'⚙ Ajustes · '+(settings.learn?'Aprendizaje':'Reto')+(settings.rotation?' · Giro':'');b.setAttribute('aria-label','Ajustes de esta prueba: '+b.textContent.slice(2))}
function drawQuickSetup(){const memory=mode==='memory';$('#quickTitle').textContent=memory?'Memoria':mode==='math'?'Tablas de multiplicar':'Notas y oído';$('#quickIntro').textContent=memory?'Elige cómo recordar y repetir las secuencias.':'Elige si quieres competir o aprender a tu ritmo.';$('#quickModeChoice').hidden=memory;for(const [id,on] of [['quickChallenge',!settings.learn],['quickLearn',settings.learn]]){const b=$('#'+id);b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}$('#quickToggles').replaceChildren(...(memory?memorySettings:[challengeSettings[0]]).map(x=>makeToggle(...x)));updateQuickSummary()}
function setQuickLearn(value){settings.learn=value;save('settings',settings);drawQuickSetup()}
$('#quickChallenge').onclick=()=>setQuickLearn(false);$('#quickLearn').onclick=()=>setQuickLearn(true);
$('#quickSettings').onclick=()=>{drawQuickSetup();$('#quickDialog').classList.add('open');$('#closeQuick').focus()};
function closeQuickSetup(){$('#quickDialog').classList.remove('open');openSelect(mode);$('#quickSettings').focus()}
$('#closeQuick').onclick=closeQuickSetup;
function clearRound(){resetDeadline();closeGraduation();world.stopResultDance?.();clearTimeout(avatarTimer);document.body.classList.remove('freeplay');stopPitch();finalFanfare?.pause();finalFanfare=null;stopClock();thinking?.pause();$('#laser').classList.remove('fire');world.clearAttack?.();if(round){round.cancelled=true;round.timeouts.forEach(clearTimeout);cancelAnimationFrame(round.raf);round=null}$('#shock').classList.remove('on');$('#result').classList.remove('open');$('#result .celebration')?.remove()}
function later(r,fn,ms){let id=setTimeout(()=>{if(round===r&&!r.cancelled)fn()},ms);r.timeouts.push(id);return id}
function shuffle(a,rng=Math.random){for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function range(n){return Array.from({length:n},(_,i)=>i)}
// Randomize answer positions once per game, independently of rotating animation.
// A rare monotonic shuffle would still look ordered; reject it for these boards.
function answerSlots(n){const a=shuffle(range(n));if(n>2&&(a.every((v,i)=>v===i)||a.every((v,i)=>v===n-1-i))){[a[0],a[1]]=[a[1],a[0]]}return a}
function staff(index){const root=document.createElementNS('http://www.w3.org/2000/svg','svg');root.setAttribute('viewBox','0 0 288 160');root.setAttribute('preserveAspectRatio','xMidYMid meet');root.setAttribute('aria-label','Nota en pentagrama');root.classList.add('staff');
 const elt=(n,attrs)=>{let e=document.createElementNS(root.namespaceURI,n);for(let k in attrs)e.setAttribute(k,attrs[k]);root.append(e);return e};
 // Bottom line E4: y=111; C4 ledger: y=129. Five clear, evenly spaced lines.
 for(let i=0;i<5;i++)elt('line',{x1:14,x2:272,y1:39+i*18,y2:39+i*18,stroke:'#7398af','stroke-width':'1.4','stroke-linecap':'round'});
 let clef=elt('text',{x:38,y:105,fill:'#245673','font-size':'65','font-family':'Noto Music,serif','font-weight':'normal'});clef.textContent='𝄞';
 const y=129-index*9;if(index===0)elt('line',{x1:153,x2:206,y1:y,y2:y,stroke:'#234f6a','stroke-width':'2.3','stroke-linecap':'round'});
 elt('ellipse',{cx:180,cy:y,rx:11.5,ry:7.7,fill:'#146b86',stroke:'#155875','stroke-width':'1.2',transform:'rotate(-19 180 '+y+')'});let down=y<=75;elt('line',{x1:down?169:191,x2:down?169:191,y1:y,y2:down?y+42:y-42,stroke:'#146b86','stroke-width':'2.7','stroke-linecap':'round'});return root}

function start(l){if(!lastAlias||!onlineOptIn){promptPlayer(()=>start(l));return}clearRound();audio();if(classicMode()||l.mode==='notes')prepareClassicNotes();if(classicMode())clip('start',.65);round={level:l,alias:lastAlias,cancelled:false,timeouts:[],idx:0,correct:0,completedSequences:0,start:0,playing:false,questions:shuffle(range(10)),solved:new Set(),quizSlots:answerSlots(10),wrongCount:0,sequence:[],input:0,stage:0,raf:0,learn:settings.learn&&l.mode!=='memory',rotation:settings.rotation&&l.mode!=='memory',random:settings.random,noColors:settings.noColors};let r=round;if(r.learn){r.learnDelay=learnDelayMs=learnDelayMs?learnDelayMs+750:3000;r.learnAttempt=++learnAttempt;r.hintsUsed=0;r.unassisted=0;}
 $('#roundTitle').textContent=l.name;$('#roundType').textContent=r.learn?'MODO APRENDER':'MODO RETO';$('#hudMetric').textContent=l.mode==='memory'?'SECUENCIAS · META '+MEMORY_GOAL:r.learn?'TIEMPO LIBRE':'TIEMPO · META < '+l.goal+' s';$('#timer').textContent=l.mode==='memory'?'0':'0.00';$('#goal').textContent=r.learn?'10 sin ayuda':l.mode==='memory'?'Objetivo: '+MEMORY_GOAL+' secuencias':'Objetivo < '+l.goal+' s';$('#roundProgress').textContent='';$('#question').classList.remove('original-multiplication','nova-multiplication');$('#question').textContent='3';$('#phase').textContent='PREPÁRATE';$('#hint').textContent='';$('#meterFill').style.width='0%';$('#answers').replaceChildren();$('#replay').classList.remove('visible');show('play');prepareClock(r);const begin=()=>{r.start=now();r.playing=true;startClock(r);updateMusic();if(!r.learn)startLiveRank(r);if(l.mode==='memory'){memoryShow(r);memoryLiveTick(r)}else{nextQuestion(r);ticker(r)};placeAvatar()};begin()}
function startFreeClassic(){clearRound();audio();prepareClassicNotes();round={free:true,level:{mode:'notes',name:'Tocar libre'},playing:true,cancelled:false,timeouts:[],solved:new Set(),raf:0};const r=round;$('#roundTitle').textContent='Tocar libre';$('#roundType').textContent='EDICIÓN CLÁSICA';$('#hudMetric').textContent='';$('#timer').textContent='♫';$('#goal').textContent='';$('#roundProgress').textContent='';$('#meterFill').style.width='0%';$('#phase').textContent='TOCA LAS NOTAS';$('#question').classList.remove('original-multiplication','nova-multiplication');$('#question').textContent='♪';$('#hint').textContent='Piano libre';$('#replay').classList.remove('visible');show('play');document.body.classList.add('freeplay');setAnswers(r,range(10).map(i=>({value:i,label:names[i],tone:tones[i]})),(i,b)=>{playTone(freqs[i],1.22,.55);b.classList.add('lit');world.pulse(true,i);later(r,()=>b.classList.remove('lit'),180)})}
const DEADLINE_WARNING_SECONDS=5;
let deadlineVoice=null;
function stopDeadlineAudio(){if(!deadlineVoice)return;const v=deadlineVoice;deadlineVoice=null;try{v.osc.stop()}catch{}}
function resetDeadline(){stopDeadlineAudio();const play=$('#play');play.classList.remove('deadline-warning','deadline-over','deadline-static','memory-earned','memory-live','quiz-live');$('#memoryLive').hidden=true}
function deadlineBeep(r,expired=false){if(!settings.sfx||round!==r||!r.playing)return;const c=audio();if(!c)return;stopDeadlineAudio();const t=c.currentTime,osc=c.createOscillator(),gain=c.createGain(),v={osc,gain};deadlineVoice=v;
 // A short, separate alert voice. It never interrupts the piano note being tested.
 osc.type='sine';osc.frequency.value=expired?480:880;const volume=r.level.mode==='math'?.43:.19;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.008);gain.gain.setValueAtTime(volume,t+.065);gain.gain.exponentialRampToValueAtTime(.0001,t+.14);osc.connect(gain);gain.connect(c.destination);osc.onended=()=>{osc.disconnect();gain.disconnect();if(deadlineVoice===v)deadlineVoice=null};osc.start(t);osc.stop(t+.15)}
function updateDeadline(r,elapsed){if(r.learn||r.free||r.level.mode==='memory'||!Number.isFinite(r.level.goal))return;const remaining=r.level.goal-elapsed;
 const state=remaining<=0?'over':remaining<=DEADLINE_WARNING_SECONDS?'warning':'normal',seconds=Math.max(0,Math.ceil(remaining));
 if(r.deadlineState!==state){r.deadlineState=state;const play=$('#play');play.classList.toggle('deadline-warning',state==='warning');play.classList.toggle('deadline-over',state==='over');play.classList.toggle('deadline-static',!settings.effects);if(state==='over'){$('#goal').textContent='¡Tiempo agotado!';deadlineBeep(r,true)}}
 if(state==='warning'&&r.deadlineSecond!==seconds){r.deadlineSecond=seconds;$('#goal').textContent=(seconds===1?'¡Queda 1 s!':'¡Quedan '+seconds+' s!');deadlineBeep(r)}
}
function ticker(r){if(round!==r||!r.playing)return;const elapsed=(now()-r.start)/1000;$('#timer').textContent=elapsed.toFixed(2);updateDeadline(r,elapsed);if(!r.learn)updateLiveRank(r,elapsed*1000);if(!window.MultiMusicAR?.active)r.raf=requestAnimationFrame(()=>ticker(r))}
function originalNumber(b,value){if(!classicMode()||!Number.isInteger(Number(value))||Number(value)<1||Number(value)>100)return;const i=Number(value)-1;b.classList.add('original-answer-number');b.style.setProperty('--original-number-x',(i%10/9*100)+'%');b.style.setProperty('--original-number-y',(Math.floor(i/10)/9*100)+'%')}
function originalQuestion(q,a,b){q.classList.toggle('original-multiplication',classicMode());q.classList.toggle('nova-multiplication',!classicMode());if(classicMode()){q.style.setProperty('--original-question-x',((b-1)/9*100)+'%');q.style.setProperty('--original-question-y',((a-1)/9*100)+'%')}}
function setAnswers(r,list,handler,disabled=false){world.setCount(list.length,r.level.mode==='memory'&&r.noColors,r.level.mode==='memory'?list.map(x=>x.tone):null);let el=$('#answers');let quiz=r.level.mode!=='memory';el.className='answers arc'+(quiz?'':' memory-arc'+(r.noColors?' no-colors':''));el.replaceChildren();let n=list.length;let margin=n===4?13:n===6?8.5:n===8?6.5:5.8;let width=n===4?20:n===6?14:n===8?10.7:9;el.style.setProperty('--arc-width',width+'%');
 list.forEach((item,slot)=>{let b=document.createElement('button');b.className='answer';b.dataset.value=item.value;b.dataset.slot=slot;if(item.tone)b.style.setProperty('--tone',item.tone);b.textContent=item.label;if(r.level.mode==='math')originalNumber(b,item.label);if(item.sub){let sp=document.createElement('span');sp.textContent=item.sub;b.append(sp)}if(r.level.mode==='memory'){b.textContent='';b.classList.add('memory-key');let face=document.createElement('div');face.className='memory-face';let mark=document.createElement('span');mark.className='memory-note-symbol';mark.textContent='♪';mark.setAttribute('aria-hidden','true');let label=document.createElement('span');label.className='memory-label';label.textContent=item.label;face.append(mark,label);b.setAttribute('aria-label',item.label);const block=document.createElement('div');block.className='memory-block';block.append(face);for(const side of ['back','left','right','top','bottom']){let part=document.createElement('div');part.className='memory-side memory-'+side;part.setAttribute('aria-hidden','true');block.append(part)}b.append(block)}if(quiz){b.classList.add('memory-key','quiz-solid');const face=document.createElement('div');face.className='memory-face quiz-face';const label=document.createElement('span');label.className='quiz-label';label.append(...b.childNodes);face.append(label);b.setAttribute('aria-label',item.label);const block=document.createElement('div');block.className='memory-block quiz-block';block.append(face);for(const side of ['back','left','right','top','bottom']){let part=document.createElement('div');part.className='memory-side memory-'+side;part.setAttribute('aria-hidden','true');block.append(part)}b.append(block);if(r.rotation&&!r.free){b.classList.add('rotating');b.style.setProperty('--spin-duration',(360/(180+slot*10))+'s');b.style.setProperty('--spin-direction',slot%2?'reverse':'normal')}}let u=2*slot/(n-1)-1;b.style.setProperty('--arc-x',(margin+slot*(100-2*margin)/(n-1))+'%');b.style.setProperty('--arc-rise',Math.pow(Math.abs(u),1.6)*19+'vh');if(quiz&&r.solved.has(item.value)){b.classList.add('vanished');b.disabled=true;world.hideSlot?.(slot)}
 if(!b.disabled)b.disabled=disabled;b.onclick=()=>handler(Number(b.dataset.value),b);el.append(b)});
 requestAnimationFrame(()=>{world.alignTargets?.([...el.children].map(x=>{let b=x.getBoundingClientRect();return [b.x+b.width/2,b.y-4]}));placeAvatar()});
}

function quizOptions(r){let l=r.level;return r.quizSlots.map(i=>({value:i,label:l.mode==='math'?l.number*(i+1):names[i],tone:l.mode==='math'?'#ffcd79':'#75e7ff'}))}
function highlightAnswer(v,cls){let b=$('#answers').querySelector('[data-value="'+v+'"]');if(b)b.classList.add(cls);return b}
function nextQuestion(r){if(round!==r||!r.playing)return;let l=r.level;if(r.idx>=10){finish(r,true);return}let q=r.questions[r.idx];r.answer=q;let question=$('#question');question.classList.remove('original-multiplication','nova-multiplication');question.replaceChildren();$('#phase').textContent=l.mode==='math'?'CALCULA':l.mode==='notes'?'LEE EL PENTAGRAMA':'ESCUCHA LA NOTA';if(l.mode==='math'){question.textContent=l.number+' × '+(q+1)+(classicMode()?' = ?':'');originalQuestion(question,l.number,q+1)}else if(l.mode==='notes'){question.append(staff(q));originalPitch(freqs[q],1.22,.47)}else{question.textContent='◉';playTone(freqs[q],1.22,.47);$('#replay').classList.add('visible')}
 $('#hint').textContent='';$('#roundProgress').textContent=r.learn?'Ronda '+r.learnAttempt+' · '+r.unassisted+'/10 sin ayuda':(r.idx+1)+' de 10';$('#meterFill').style.width=(r.idx*10)+'%';
 if(r.idx===0){setAnswers(r,quizOptions(r),(v,button)=>answerQuiz(r,v,button))}
 $$('button.answer.lit,button.answer.learn-hint').forEach(b=>b.classList.remove('lit','learn-hint'));if(r.learn){const idx=r.idx;r.hintShown=false;r.hintDue=now()+r.learnDelay;later(r,()=>{if(r.idx===idx&&r.playing&&!r.lock)learningHint(r)},r.learnDelay)}
}
function learningHint(r){if(!r.learn||!r.playing||r.lock||now()+25<r.hintDue)return;const q=r.answer,l=r.level;highlightAnswer(q,'learn-hint');$('#hint').textContent='Pista: '+(l.mode==='math'?l.number*(q+1):names[q]);if(!r.hintShown){r.hintShown=true;r.hintsUsed++;if(settings.sfx&&l.mode!=='ear')playTone(freqs[q],.45,.42)}}
function magicBurst(b,color=null){if(!settings.effects)return;const box=b.getBoundingClientRect(),root=$('#play'),br=root.getBoundingClientRect(),p=document.createElement('div');p.className='magic-burst';p.style.left=(box.x+box.width/2-br.x)+'px';p.style.top=(box.y+box.height/2-br.y)+'px';for(let i=0;i<16;i++){let e=document.createElement('i');let a=i*2*Math.PI/16,rad=42+Math.random()*38;e.style.setProperty('--dx',Math.cos(a)*rad+'px');e.style.setProperty('--dy',Math.sin(a)*rad+'px');e.style.setProperty('--c',color?(i%3===0?'#ffffff':color):(i%3===0?'#ead0ff':i%3===1?'#aafcff':'#ffdf8b'));p.append(e)}root.append(p);setTimeout(()=>p.remove(),520)}
let laserRaf=0;
function fireLaser(){
 const layer=$('#laser');cancelAnimationFrame(laserRaf);layer.replaceChildren();if(!settings.effects)return;const w=layer.clientWidth,h=layer.clientHeight;if(!w||!h)return;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 '+w+' '+h);
 const line=kind=>{const p=document.createElementNS(svg.namespaceURI,'polyline');p.setAttribute('class',kind);svg.append(p);return p};
 const main=[line('laser-aura'),line('laser-core'),line('laser-white')],branches=Array.from({length:4},()=>line('laser-branch'));
 const mage=$('#classic-attack.show'),mr=mage?.getBoundingClientRect(),lr=layer.getBoundingClientRect();const fallback=mr?[mr.left+mr.width*.32-lr.left,mr.top+mr.height*.57-lr.top]:[w*.5,h*.47],end=[w*.5,h*1.04];const begin=now();let last=0,offsets=[],branchJitter=[];
 function draw(t){if(!layer.classList.contains('fire')||t-begin>720)return;
   if(t-last>38||!last||mage){
    if(t-last>38||!last){last=t;offsets=Array.from({length:9},()=>Math.random()-.5);branchJitter=Array.from({length:4},()=>({y:Math.random(),k:Array.from({length:4},()=>[Math.random()-.5,Math.random()-.5])}))}
    const tip=mage?world.attackTip?.():null;const start=tip?[tip[0]-lr.left,tip[1]-lr.top]:fallback;
    const pts=[start];
    for(let i=1;i<10;i++){let f=i/10;pts.push([start[0]+(end[0]-start[0])*f+offsets[i-1]*w*.15*Math.sin(Math.PI*f),start[1]+(end[1]-start[1])*f])}pts.push(end);
    const points=pts.map(x=>x.join(',')).join(' ');main.forEach(p=>p.setAttribute('points',points));
    branches.forEach((p,i)=>{const jtr=branchJitter[i],from=pts[2+i],to=[w*(i<2?.13+.15*i:.76+.11*(i-2)),h*(.75+jtr.y*.2)],branch=[from];for(let j=1;j<5;j++){let f=j/5;branch.push([from[0]+(to[0]-from[0])*f+jtr.k[j-1][0]*w*.075,from[1]+(to[1]-from[1])*f+jtr.k[j-1][1]*h*.05])}branch.push(to);p.setAttribute('points',branch.map(x=>x.join(',')).join(' '))})
   }laserRaf=requestAnimationFrame(draw)
 }
 layer.append(svg);layer.classList.remove('fire');void layer.offsetWidth;layer.classList.add('fire');draw(now());
}
function attack(r,b){if(classicMode())classicReact('thinking');r.lock=true;r.wrongCount++;b.classList.add('wrong');$('#phase').textContent='¡CUIDADO!';$('#hint').textContent='Prueba otra respuesta';world.attack?.(Number(b.dataset.slot));fireLaser();sfx('wrong');if(classicMode()){clip('error',.53);later(r,()=>clip('laugh',.5),300)}$('#shock').classList.add('on');
 later(r,()=>{$('#shock').classList.remove('on');$('#laser').classList.remove('fire');b.classList.remove('wrong');r.lock=false;$('#phase').textContent=r.level.mode==='math'?'CALCULA':r.level.mode==='notes'?'LEE EL PENTAGRAMA':'ESCUCHA LA NOTA';if(r.learn)learningHint(r)},720)}
function answerQuiz(r,v,b){if(round!==r||!r.playing||r.lock||r.solved.has(v))return;
 if(v!==r.answer){attack(r,b);return}if(r.learn&&!r.hintShown)r.unassisted++;if(classicMode())classicReact('correct');
 const slot=Number(b.dataset.slot);r.solved.add(v);b.disabled=true;b.classList.add('correct-green');if(classicMode())clip('dissolve',['ear','notes'].includes(r.level.mode)?.15:.55);else if(['ear','notes'].includes(r.level.mode))clip('correct',.15);else sfx('correct');r.correct++;r.idx++;
 later(r,()=>{b.classList.add('disintegrate');magicBurst(b,'#57ffaf');world.vanish?.(slot)},175);
 later(r,()=>{b.classList.remove('disintegrate','correct-green');b.classList.add('vanished')},570);
 if(r.idx===10){r.end=now();r.lock=true;cancelAnimationFrame(r.raf);stopDeadlineAudio();$('#timer').textContent=((r.end-r.start)/1000).toFixed(2);if(!r.learn)updateLiveRank(r,r.end-r.start,true);stopClock();thinking?.pause();later(r,()=>finish(r,true),630)}else{nextQuestion(r)}
}
function memoryButtons(r,disabled){
 // The same pads and robots live for the entire game. Only their input state
 // changes between playback and the player's turn; never reset their positions.
 const el=$('#answers'),max=r.level.number;
 if(r.memoryPads===el&&el.children.length===max){for(const b of el.children)b.disabled=disabled;return}
 const palette=classicMode()?classicMemoryTones:novaMemoryTones;
 setAnswers(r,answerSlots(max).map(i=>({value:i,label:names[i],tone:r.noColors?'#8ebad7':palette[i]})),(v,b)=>memoryInput(r,v,b),disabled);
 r.memoryPads=el;
}
let memoryResizeFrame;
function requestTargetLayout(){cancelAnimationFrame(memoryResizeFrame);const r=round;if(screen!=='play'||!r?.playing)return;memoryResizeFrame=requestAnimationFrame(()=>{if(round!==r||!r.playing||screen!=='play')return;const el=$('#answers');world.alignTargets?.([...el.children].map(x=>{const b=x.getBoundingClientRect();return[b.x+b.width/2,b.y-4]}));placeAvatar();world.layoutHUD?.()})}
window.addEventListener('resize',requestTargetLayout);
window.visualViewport?.addEventListener('resize',requestTargetLayout);
if(window.ResizeObserver){const targetLayoutObserver=new ResizeObserver(requestTargetLayout);for(const id of ['#play','#answers','#questionBox','.roundFoot'])targetLayoutObserver.observe($(id));}
function memoryNext(r){return Math.floor(Math.random()*r.level.number)}
// Noticeable 16% shorter interval after every pair of completed sequences.
function memoryInterval(completed){return Math.max(220,Math.round(650*Math.pow(.84,Math.floor(completed/2))))}
// Simon's original score subtracts elapsed time from each completed-sequence award.
 // Compare with a read-only board snapshot; never publish any provisional score.
function startLiveRank(r){
 const mem=r.level.mode==='memory';
 $('#play').classList.add('memory-live');$('#play').classList.toggle('quiz-live',!mem);$('#memoryLive').hidden=false;
 $('#memoryLabel').textContent=mem?'⌚ ':'Prev. ';$('#memoryElapsed').textContent=mem?'0.0 s':'—';$('#memoryPosition').textContent=SCHOOL?'Local —':'Mundial —';
 r.liveRanks=null;r.liveRankChecked=0;r.liveRankBusy=false;r.liveRankError=false;r.liveRankRevision=0;
 if(SCHOOL){r.liveRanks=(records[r.level.id]||[]).filter(x=>String(x.name).toLowerCase()!==r.alias.toLowerCase())}
 else refreshLiveRank(r);
 updateLiveRank(r,0,true);
}
async function refreshLiveRank(r){
 if(SCHOOL||round!==r||!r.playing||r.liveRankBusy||r.end)return;r.liveRankBusy=true;r.liveRankChecked=now();
 const resp=await askRank(r.level);if(round!==r||!r.playing||r.end)return;r.liveRankBusy=false;
 if(resp?.ok&&Array.isArray(resp.scores)&&allRankRows(resp).length===resp.total){
  r.liveRanks=allRankRows(resp).filter(x=>!x.own&&String(x.name).toLowerCase()!==r.alias.toLowerCase()&&Number.isFinite(Number(x.score))).map(x=>Number(x.score));r.liveRankError=false;
 }else r.liveRankError=true;
 r.liveRankRevision++;
}
function updateLiveRank(r,elapsed,force=false){
 if(round!==r||!r.playing||r.learn||r.free)return;
 const mem=r.level.mode==='memory',progress=mem?r.completedSequences:r.correct,bucket=Math.floor(elapsed/100);
 // Memory can end at any point; the timed quizzes require ten correct answers.
 // Project their completion time from the actual average pace instead of
 // misleadingly ranking a not-yet-completed quiz at its elapsed time.
 const predicted=mem?elapsed:progress>0?elapsed*10/progress:null;
 if(force||r.liveShownBucket!==bucket||r.liveShownProgress!==progress||r.liveShownRevision!==r.liveRankRevision){
  r.liveShownBucket=bucket;r.liveShownProgress=progress;r.liveShownRevision=r.liveRankRevision;
  $('#memoryElapsed').textContent=predicted===null?'—':(predicted/1000).toFixed(1)+' s';
  let label=SCHOOL?'Local':'Mundial',pos='—';
  if(progress>0&&Array.isArray(r.liveRanks)){
   const score=mem?memoryPoints(progress,elapsed):Math.round(predicted);let higher;
   if(SCHOOL){const candidate=mem?{value:progress,points:score}:{value:predicted/1000};higher=r.liveRanks.filter(x=>rankRecords(r.level,x,candidate)<0).length}
   else higher=r.liveRanks.filter(x=>mem?x>score:x<score).length;
   pos='≈#'+(higher+1)+'/'+(r.liveRanks.length+1);
  }else if(!SCHOOL&&r.liveRankError&&!r.liveRanks)pos='sin conexión';
  $('#memoryPosition').textContent=label+' '+pos;
  $('#memoryPosition').title=(mem?'Puesto provisional si terminases ahora':'Puesto y tiempo previstos si mantienes el ritmo de aciertos')+(r.liveRankError&&r.liveRanks?' · última clasificación disponible':'');
 }
 // Refresh while playing, at most once per 30 s; never on each elapsed-time tick.
 if(!SCHOOL&&!r.end&&!r.liveRankBusy&&now()-r.liveRankChecked>=30000)refreshLiveRank(r);
}
function memoryLiveTick(r){
 if(round!==r||!r.playing)return;updateLiveRank(r,Math.max(0,(r.end??now())-r.start));
 if(!r.end&&!window.MultiMusicAR?.active)r.raf=requestAnimationFrame(()=>memoryLiveTick(r));
}
function memoryProgress(r){$('#timer').textContent=String(r.completedSequences);$('#meterFill').style.width=Math.min(r.completedSequences/MEMORY_GOAL*100,100)+'%';
 if(r.completedSequences>=MEMORY_GOAL){
  $('#play').classList.add('memory-earned');$('#goal').textContent='✓ ¡Objetivo conseguido!';
  if(r.completedSequences===MEMORY_GOAL&&!r.memoryEarned){r.memoryEarned=true;const wasAll=levels.every(l=>degrees[l.id]);degrees[r.level.id]=true;attempted[r.level.id]=true;save('degrees',degrees);save('attempted',attempted);r.memoryGraduated=!wasAll&&levels.every(l=>degrees[l.id]);updateDone()}
 }
}
function memoryShow(r){if(!r.playing)return;r.stage++;
 // Original Random sequences generates an entirely new sequence each round;
 // when disabled the same prefix is retained and another note is appended.
 if(r.random)r.sequence=Array.from({length:r.stage},()=>memoryNext(r));else r.sequence.push(memoryNext(r));
 r.input=0;r.listening=true;memoryButtons(r,true);$('#phase').textContent=r.noColors?'ESCUCHA':'OBSERVA Y ESCUCHA';$('#question').classList.remove('original-multiplication','nova-multiplication');$('#question').textContent='Secuencia '+r.stage;$('#hint').textContent=r.noColors?'Sin pistas visuales':'No pulses aún';let speed=memoryInterval(r.completedSequences);r.memoryInterval=speed;$('#roundProgress').textContent='Ronda '+r.stage+' · ×'+(650/speed).toFixed(1);memoryProgress(r);
 r.sequence.forEach((v,i)=>{later(r,()=>{playTone(freqs[v],Math.min(.36,speed*.62/1000),.47);if(!r.noColors){let b=highlightAnswer(v,'lit');if(b)world.pulse(true,Number(b.dataset.slot));later(r,()=>b?.classList.remove('lit'),speed*.79)}},350+i*speed)});later(r,()=>{r.listening=false;$('#phase').textContent='TU TURNO';$('#question').textContent='Repite';$('#hint').textContent='';memoryButtons(r,false)},350+r.sequence.length*speed)
}
function memoryInput(r,v,b){if(round!==r||!r.playing||r.listening||r.lock)return;clearTimeout(b._flipTimer);b.classList.remove('memory-hit');void b.offsetWidth;b.classList.add('memory-hit');b._memoryHitAt=now();b._flipTimer=later(r,()=>b.classList.remove('memory-hit'),510);playTone(freqs[v],.32,.48);if(v!==r.sequence[r.input]){r.end=now();memoryLiveTick(r);b.classList.add('wrong');r.lock=true;world.attack?.(Number(b.dataset.slot));fireLaser();sfx('wrong');if(classicMode()){clip('error',.53);later(r,()=>clip('laugh',.5),300)}$('#shock').classList.add('on');later(r,()=>finish(r,false),720);return}r.correct++;r.input++;memoryProgress(r);if(!r.noColors){world.pulse(true,Number(b.dataset.slot));magicBurst(b,b.style.getPropertyValue('--tone'));clearTimeout(b._litTimer);b.classList.add('lit');b._litTimer=later(r,()=>b.classList.remove('lit'),380)}if(r.input===r.sequence.length){r.completedSequences++;memoryProgress(r);r.listening=true;$('#phase').textContent='SECUENCIA COMPLETA';$('#question').textContent=r.completedSequences===MEMORY_GOAL?'¡Superado!':'¡Bien!';$('#hint').textContent=r.completedSequences===MEMORY_GOAL?'¡8 secuencias! Sigue jugando':r.completedSequences%2===0&&memoryInterval(r.completedSequences)<memoryInterval(r.completedSequences-1)?'¡Aumenta la velocidad!':'Siguiente ronda…';$$('.answer').forEach(b=>b.disabled=true);later(r,()=>memoryShow(r),550)}}
function localQualifies(r,score){return !r.learn&&score>0}
function finish(r,success){if(round!==r||!r.playing)return;resetDeadline();if(r.learn&&success&&r.unassisted<10){
 stopPitch();stopClock();thinking?.pause();r.playing=false;r.lock=true;cancelAnimationFrame(r.raf);$$('.answer').forEach(b=>b.disabled=true);
 const q=$('#question');q.classList.remove('original-multiplication','nova-multiplication');q.textContent=r.unassisted+' / 10 sin ayuda';$('#phase').textContent='¡VAMOS OTRA VEZ!';$('#hint').textContent='Nueva ronda aleatoria · tendrás un poco más de tiempo';$('#roundProgress').textContent='Ronda '+r.learnAttempt+' completada';$('#replay').classList.remove('visible');
 later(r,()=>start(r.level),2300);return;
 }if(r.learn&&success&&r.unassisted===10){learned[r.level.id]=true;save('learned',learned)}
 stopPitch();stopClock();thinking?.pause();$('#laser').classList.remove('fire');r.playing=false;r.cancelled=true;r.timeouts.forEach(clearTimeout);cancelAnimationFrame(r.raf);$('#shock').classList.remove('on');$$('.answer').forEach(b=>b.disabled=true);const l=r.level,mem=l.mode==='memory',score=mem?r.completedSequences:((r.end||now())-r.start)/1000,passed=mem?score>=MEMORY_GOAL:success&&score<l.goal,valid=mem?score>0:success; r.resultScore=score;if(classicMode())classicAvatar('greeting');r.elapsedMs=(r.end||now())-r.start;r.classicPoints=mem?memoryPoints(score,r.elapsedMs):null;r.qualified=valid&&localQualifies(r,score);r.saved=false;r.valid=valid&&!r.learn;
 const wasAll=levels.every(l=>degrees[l.id]);if(!r.learn){attempted[l.id]=true;save('attempted',attempted);degrees[l.id]=passed;save('degrees',degrees);updateDone()}const all=levels.every(l=>degrees[l.id]),graduated=(!!r.memoryGraduated||!wasAll&&all)&&passed&&!r.learn;
 // The objective, not just a valid score, determines the victory or loss cue.
 const won=passed&&!r.learn||r.learn&&success&&r.unassisted===10;
 if(won)world.fireworks();
 if(settings.sfx&&!graduated){const cue=won?(classicMode()?classicFile('victory'):'nova-victory.mp3'):(classicMode()?classicFile('lose'):'nova-defeat.mp3');finalFanfare=cachedMedia(cue);finalFanfare.currentTime=0;finalFanfare.volume=won?.72:.68;finalFanfare.play().catch(()=>{})}
 $('#result .resultbox').classList.toggle('win',passed&&!r.learn);$('#result .resultbox').classList.toggle('failed',!passed&&!r.learn);$('#resultBadge').classList.toggle('earned',passed&&!r.learn);$('#resultBadge').textContent=won?'✦':'✕';$('#resultKicker').textContent=r.learn?'APRENDIZAJE CONSEGUIDO':passed?(graduated?'16 NÚCLEOS · MISIÓN FINAL':'NÚCLEO CONSEGUIDO'):'RESULTADO DE MISIÓN';$('#resultTitle').textContent=r.learn?'¡Aprendizaje conseguido!':passed?(graduated?'¡GRADO MULTIMUSIC!':'¡Misión superada!'):'Misión no completada';$('#resultText').textContent=r.learn?'Has acertado las diez preguntas sin ayuda.':mem?(score+' secuencias · '+(r.elapsedMs/1000).toFixed(2)+' s · Objetivo: '+MEMORY_GOAL+' secuencias.'):success?'Objetivo: menos de '+l.goal+' segundos.':'Respuesta incorrecta. Inténtalo otra vez.';$('#resultScore').textContent=r.learn?'10/10 sin ayuda':valid?(mem?pointsText(r.classicPoints):format(l,score)):mem?'0 secuencias':r.correct+'/10 aciertos';
 $('#resultPlayer').textContent=r.alias?'Jugador: '+r.alias:'';$('#onlineStatus').textContent='';$('#resultRankTitle').textContent=l.name;$('#resultRankStatus').textContent='Conectando…';resultRankMessage('Consultando clasificación mundial…');$('#result').classList.add('open');if(won)celebrate();if(classicMode()&&won)world.resultDance?.(l.mode==='ear'?'notes':l.mode,passed&&!r.learn);if(graduated)showGraduation();
 if(r.valid&&r.alias){saveLocal(r,r.alias);queueOnline(r,r.alias)}else{loadResultRank(r)}
}
const GRADUATION_DURATION=13500;
let graduationTimer,graduationEpoch=0,graduationAudio=null;
function closeGraduation(){clearTimeout(graduationTimer);const g=$('#graduation'),wasOpen=g.classList.contains('open');graduationEpoch++;g.classList.remove('open');g.querySelectorAll('.celebration').forEach(el=>el.remove());$('#graduationSound').hidden=true;if(graduationAudio){graduationAudio.pause();graduationAudio=null}if(wasOpen)updateMusic()}
function playGraduationAudio(epoch){if(!settings.sfx||epoch!==graduationEpoch||!$('#graduation').classList.contains('open'))return;const a=graduationAudio=cachedMedia(classicFile('degree'));a.currentTime=0;a.volume=.82;a.play().then(()=>{if(epoch===graduationEpoch)$('#graduationSound').hidden=true}).catch(()=>{if(epoch===graduationEpoch&&$('#graduation').classList.contains('open'))$('#graduationSound').hidden=false})}
function showGraduation(origin='result'){
 closeGraduation();const g=$('#graduation');const epoch=++graduationEpoch;const img=$('#finaleKnight');
 if(!img.getAttribute('src'))img.src='classic-art/graduation-knight.webp?v=68';
 $('#diplomaName').textContent=lastAlias||'';
 $('#closeGraduation').textContent=origin==='welcome'?'Ir al menú':'Ver clasificación';
 $('#finaleNext').textContent=origin==='welcome'?'Volviendo al menú…':'A continuación, la clasificación final';
 g.classList.add('open');music?.pause();thinking?.pause();finalFanfare?.pause();world.fireworks();celebrate(g,120);celebrate(g.querySelector('.finale-stage'),64);
 const bar=g.querySelector('.finale-countdown i');bar.style.animation='none';void bar.offsetWidth;bar.style.animation='';
 playGraduationAudio(epoch);graduationTimer=setTimeout(()=>{if(epoch===graduationEpoch)closeGraduation()},GRADUATION_DURATION);
}
$('#closeGraduation').onclick=closeGraduation;
$('#graduationSound').onclick=()=>playGraduationAudio(graduationEpoch);
function celebrate(target=$('#result'),count=80){if(!settings.effects)return;target.querySelector('.celebration')?.remove();const layer=document.createElement('div');layer.className='celebration';layer.setAttribute('aria-hidden','true');for(let i=0;i<count;i++){const p=document.createElement('i');p.style.left=(Math.random()*100)+'%';p.style.setProperty('--x',((Math.random()-.5)*24)+'vw');p.style.setProperty('--r',(Math.random()*1100-550)+'deg');p.style.setProperty('--c',tones[i%tones.length]);p.style.setProperty('--d',(Math.random()*.95)+'s');p.style.setProperty('--dur',(2.4+Math.random()*1.25)+'s');layer.append(p)}target.append(layer);setTimeout(()=>layer.remove(),4800)}
function cleanAlias(name){if(SCHOOL)return SCHOOL_ALIASES.includes(name)?name:'';return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/[^A-Za-z0-9]/g,'').slice(0,20)}
function updatePlayerChip(){const chip=$('#selectPlayer');if(chip){chip.textContent=lastAlias?'Jugador: '+lastAlias+' ✎':'Elegir jugador';chip.setAttribute('aria-label',lastAlias?'Cambiar jugador. Actual: '+lastAlias:'Elegir jugador')}}
function setPlayerAlias(name){lastAlias=name;onlineOptIn=true;save('alias',name);save('onlineOptIn',true);updatePlayerChip();$('#playerName').value=name;flushOnline()}
let playerContinuation=null,playerFocus=null;
function promptPlayer(next=null){playerContinuation=next;playerFocus=document.activeElement;$('#startAlias').value=lastAlias;$('#playerError').textContent='';$('#confirmPlayer').textContent=next?'Guardar y jugar':'Guardar jugador';$('#playerDialog').classList.add('open');requestAnimationFrame(()=>$('#startAlias').focus())}
function closePlayer(){const fn=playerContinuation;playerContinuation=null;$('#playerDialog').classList.remove('open');return fn}
$('#playerForm').onsubmit=e=>{e.preventDefault();const name=cleanAlias($('#startAlias').value);if(!name){$('#playerError').textContent='Escribe un alias con letras o números.';return}const fn=closePlayer();setPlayerAlias(name);if(fn)fn();else playerFocus?.focus()};
$('#cancelPlayer').onclick=()=>{closePlayer();playerFocus?.focus()};
$('#selectPlayer').onclick=()=>promptPlayer();
function saveLocal(r,name){if(r.saved||!r.qualified)return;let arr=(records[r.level.id]||[]).filter(x=>String(x.name).toLowerCase()!==name.toLowerCase());arr.push({name,value:r.resultScore,date:Date.now(),...(r.level.mode==='memory'?{points:r.classicPoints,elapsedMs:r.elapsedMs}:{})});arr.sort((a,b)=>rankRecords(r.level,a,b));records[r.level.id]=arr;save('records',records);r.saved=true}
for(const l of levels){const a=records[l.id];if(!Array.isArray(a))continue;const map=new Map();a.forEach(x=>{const key=String(x.name).toLowerCase(),old=map.get(key);if(!old||(x.date||0)>(old.date||0))map.set(key,x)});records[l.id]=[...map.values()].sort((a,b)=>rankRecords(l,a,b))}save('records',records);

const calls=new Map();
window.novaOnlineResponse=(id,resp)=>{const cb=calls.get(id);if(cb){calls.delete(id);cb(resp)}};
function nativeCall(method,...args){return new Promise(resolve=>{if(SCHOOL||!window.NativeNova||typeof NativeNova[method]!=='function'){resolve({ok:false});return}const id='r'+Date.now()+'_'+(++onlineSeq);calls.set(id,resolve);try{NativeNova[method](...args,id)}catch{calls.delete(id);resolve({ok:false})}setTimeout(()=>{if(calls.delete(id))resolve({ok:false})},65000)})}
function board(l){return boardAliases[l.id]||l.id}
function askRank(l){return window.NativeNova&&typeof NativeNova.onlineRankFor==='function'?nativeCall('onlineRankFor',board(l),lastAlias||''):nativeCall('onlineRank',board(l))}
for(const [k,v] of Object.entries(load('onlinePending',{}))){if(!k.startsWith('simon')&&(!pending[k]||v.score<pending[k].score))pending[k]=v}for(const [k,v] of Object.entries(pending)){if(k.includes('#'))continue;const newKey=k+'#'+String(v.name||'Jugador').toLowerCase();pending[newKey]={...v,board:k};delete pending[k]}save('onlinePendingClassic',pending);save('onlinePending',{});
function queueOnline(r,name){if(SCHOOL){renderSchoolResult(r);return}const l=r.level,b=board(l),key=b+'#'+name.toLowerCase(),score=l.mode==='memory'?r.classicPoints:Math.round(r.resultScore*1000);pending[key]={score,name,board:b};r.onlineKey=key;r.onlineScore=score;save('onlinePendingClassic',pending);$('#onlineStatus').textContent='Guardada en local · sincronizando mundial…';$('#resultRankStatus').textContent='Enviando tu marca…';resultRankMessage('Actualizando clasificación…');flushOnline(key)}
let onlineRetry;async function flushOnline(preferred){if(SCHOOL||onlineBusy||!onlineOptIn)return;clearTimeout(onlineRetry);onlineBusy=true;let failed=false;try{while(Object.keys(pending).length){let keys=Object.keys(pending);if(preferred&&keys.includes(preferred))keys=[preferred,...keys.filter(k=>k!==preferred)];
 for(const key of keys){let item=pending[key];if(!item)continue;let b=item.board||key.split('#')[0];let resp=await nativeCall('onlineSave',b,item.name,String(item.score));const current=round&&round.onlineKey===key&&round.onlineScore===item.score&&pending[key]===item&&$('#result').classList.contains('open');
 if(resp?.ok&&Math.abs(Number(resp.savedScore??resp.own?.score)-item.score)<.02){if(pending[key]===item){delete pending[key];save('onlinePendingClassic',pending)}if(current){$('#onlineStatus').textContent=resp.own&&Math.abs(resp.own.score-item.score)<.02?'Marca guardada en local y mundial.':'Guardada. Existe una marca posterior de este alias.';renderResultRank(round,resp)}if(screen==='rank'&&rankWorld)renderRank()}else{if(current){$('#onlineStatus').textContent='Marca guardada. Se enviará al tener conexión.';$('#resultRankStatus').textContent='Pendiente de sincronizar';resultRankMessage('Tu marca está a salvo en este dispositivo. Se sincronizará automáticamente.')}failed=true;break}}
 if(failed)break;
 }}finally{onlineBusy=false;if(failed&&navigator.onLine&&Object.keys(pending).length){clearTimeout(onlineRetry);onlineRetry=setTimeout(()=>flushOnline(),20000)}}}
function allRankRows(resp){const data=resp.scores||[];return resp.own&&!data.some(x=>x.own)?[...data,resp.own].sort((a,b)=>a.rank-b.rank):data}
const rankPagerStates=new Map();
function compactRanking(){return innerWidth<=600&&innerHeight>=innerWidth||innerHeight<=500&&innerWidth>innerHeight}
function rankPager(view){let st=rankPagerStates.get(view);if(st)return st;const bar=document.querySelector('[data-pager="'+view.id+'"]');st={view,bar,page:0,pages:[],list:true,own:-1,needsOwn:true,frame:0};rankPagerStates.set(view,st);
 const update=()=>drawRankPage(st);
 bar.querySelector('.rank-first').onclick=()=>{st.page=0;update()};
 bar.querySelector('.rank-prev').onclick=()=>{st.page--;update()};
 bar.querySelector('.rank-next').onclick=()=>{st.page++;update()};
 bar.querySelector('.rank-last').onclick=()=>{st.page=st.pages.length-1;update()};
 bar.querySelector('.rank-range').onclick=()=>{if(st.own<0)return;if(st.list){centerListRow(view,view.querySelector('.own'));return}st.page=st.pages.findIndex(p=>p.includes(st.own));update()};
 bar.querySelector('.rank-list').onclick=()=>{st.list=!st.list;st.needsOwn=true;scheduleRankPager(view)};
 if(window.MutationObserver)new MutationObserver(()=>{st.needsOwn=true;scheduleRankPager(view)}).observe(view,{childList:true});
 if(window.ResizeObserver)new ResizeObserver(()=>scheduleRankPager(view)).observe(view);
 return st;
}
function centerListRow(view,own){if(!own||!view.clientHeight)return;const vh=view.clientHeight,rh=own.offsetHeight,pad=Math.max(0,(vh-rh)/2);view.style.paddingTop=pad+'px';view.style.paddingBottom=pad+'px';view.scrollTop=Math.max(0,own.getBoundingClientRect().top-view.getBoundingClientRect().top+view.scrollTop-(vh-rh)/2)}
function drawRankPage(st){const rows=[...st.view.querySelectorAll('.rankrow')],bar=st.bar;if(!rows.length||!st.view.clientHeight)return;st.page=Math.max(0,Math.min(st.pages.length-1,st.page));const set=new Set(st.pages[st.page]||[]);for(let i=0;i<rows.length;i++)rows[i].hidden=!set.has(i);st.view.scrollTop=0;bar.querySelector('.rank-range').textContent=(st.page+1)+' / '+st.pages.length;bar.querySelector('.rank-range').disabled=st.own<0;bar.querySelector('.rank-first').disabled=bar.querySelector('.rank-prev').disabled=st.page===0;bar.querySelector('.rank-last').disabled=bar.querySelector('.rank-next').disabled=st.page>=st.pages.length-1}
function scheduleRankPager(view){const st=rankPager(view);cancelAnimationFrame(st.frame);st.frame=requestAnimationFrame(()=>{const rows=[...view.querySelectorAll('.rankrow')],compact=compactRanking()&&view.clientHeight>0;st.bar.hidden=!compact||!rows.length;
 if(!compact||!rows.length){view.classList.remove('paged');rows.forEach(x=>x.hidden=false);return}
 st.bar.classList.toggle('list-mode',st.list);st.bar.querySelector('.rank-list').textContent=st.list?'Páginas':'Lista';
 const own=rows.findIndex(x=>x.classList.contains('own'));st.own=own;
 if(st.list){view.classList.remove('paged');rows.forEach(x=>x.hidden=false);const jump=st.bar.querySelector('.rank-range');jump.textContent='Mi puesto';jump.disabled=own<0;if(st.needsOwn){if(own>=0)centerListRow(view,rows[own]);else{view.style.paddingTop='0';view.style.paddingBottom='0';view.scrollTop=0}}st.needsOwn=false;return}
 view.classList.add('paged');view.style.paddingTop='0';view.style.paddingBottom='0';rows.forEach(x=>x.hidden=false);
 const height=view.clientHeight,sizes=rows.map(x=>x.getBoundingClientRect().height||30);
 function chunk(from,to){const out=[];let page=[],used=0;for(let i=from;i<to;i++){const h=sizes[i];if(page.length&&used+h>height+1){out.push(page);page=[];used=0}page.push(i);used+=h}if(page.length)out.push(page);return out}
 let pages;
 if(own>=0){let a=own,b=own+1,used=sizes[own],above=0;while(a>0&&above+sizes[a-1]<=(height-sizes[own])/2+1&&used+sizes[a-1]<=height+1){above+=sizes[--a];used+=sizes[a]}while(b<rows.length&&used+sizes[b]<=height+1){used+=sizes[b++]}while(a>0&&used+sizes[a-1]<=height+1){used+=sizes[--a]}pages=[...chunk(0,a),Array.from({length:b-a},(_,i)=>a+i),...chunk(b,rows.length)]}else pages=chunk(0,rows.length);
 st.pages=pages;if(st.needsOwn){st.page=own>=0?Math.max(0,pages.findIndex(x=>x.includes(own))):0;st.needsOwn=false}drawRankPage(st);
 });}
for(const id of ['rankBody','resultRankBody'])rankPager(document.getElementById(id));
window.addEventListener('resize',()=>{for(const st of rankPagerStates.values())scheduleRankPager(st.view)});
function centerRankingRow(view,own,stillCurrent=()=>true){if(compactRanking()){scheduleRankPager(view);return}if(!own)return;requestAnimationFrame(()=>{if(!stillCurrent()||!own.isConnected)return;const vh=view.clientHeight,rh=own.offsetHeight,pad=Math.max(0,(vh-rh)/2);view.style.paddingTop=pad+'px';view.style.paddingBottom=pad+'px';view.scrollTop=own.getBoundingClientRect().top-view.getBoundingClientRect().top+view.scrollTop-(vh-rh)/2;})}
function resultRankMessage(message){let box=$('#resultRankBody');box.style.paddingTop='0';box.style.paddingBottom='0';let n=document.createElement('div');n.className='empty';n.textContent=message;box.replaceChildren(n)}
function renderResultRank(r,resp){if(round!==r||!$('#result').classList.contains('open'))return;
 const view=$('#resultRankBody');view.style.paddingTop='0';view.style.paddingBottom='0';if(!resp?.ok){$('#resultRankStatus').textContent='Sin conexión';resultRankMessage('No se pudo consultar la clasificación.');return}
 let data=allRankRows(resp);
 if(!data.length){$('#resultRankStatus').textContent='Sin jugadores todavía';resultRankMessage('Sé el primero en publicar una marca.');return}
 const l=r.level;
 const rows=data.map(x=>row(x.rank,x.name,l.mode==='memory'?Math.round(x.score).toLocaleString('es-ES')+' pts':format(l,x.score/1000),x.country,x.own));
 view.replaceChildren(...rows);
 const own=view.querySelector('.own');
 if(resp.own){$('#resultRankStatus').textContent='TU PUESTO · #'+resp.own.rank+' de '+resp.total;centerRankingRow(view,own,()=>round===r&&$('#result').classList.contains('open'))}
 else {$('#resultRankStatus').textContent=resp.total+' jugadores · clasificación mundial';view.scrollTop=0}
}
function renderSchoolResult(r){if(round!==r||!$('#result').classList.contains('open'))return;const l=r.level,view=$('#resultRankBody'),arr=records[l.id]||[];$('#onlineStatus').textContent=r.valid?'Marca guardada solo en este dispositivo.':'Sin marca registrada.';$('#resultRankStatus').textContent=arr.length?arr.length+' jugadores · clasificación local':'Aún no hay marcas locales';if(!arr.length){resultRankMessage('Completa una misión para registrar una marca.');return}view.replaceChildren(...arr.map((x,i)=>row(i+1,x.name,recordText(l,x),null,x.name===r.alias)));centerRankingRow(view,view.querySelector('.own'),()=>round===r&&$('#result').classList.contains('open'))}
async function loadResultRank(r){if(SCHOOL){renderSchoolResult(r);return}const resp=await askRank(r.level);if(round===r&&!r.valid||round===r&&!onlineOptIn)renderResultRank(r,resp)}
function openRank(levelId){show('rank');const sel=$('#rankLevel');if(!sel.options.length)levels.forEach(l=>{let o=document.createElement('option');o.value=l.id;o.textContent=l.name;sel.append(o)});if(typeof levelId==='string')sel.value=levelId;renderRank()}
function flag(c){if(!/^[A-Z]{2}$/.test(c)||c==='ZZ')return '🌐';return String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0)))}
function row(rank,n,value,c,own=false){let el=document.createElement('div');el.className='rankrow'+(own?' own':'');let a=document.createElement('span'),b=document.createElement('span'),cs=document.createElement('strong');a.textContent='#'+rank+' ';b.textContent=(c?flag(c)+'  ':'')+n+(own?' · TÚ':'')+' ';cs.textContent=value;el.append(a,b,cs);return el}
function empty(text){let n=document.createElement('div');n.className='empty';n.textContent=text;$('#rankBody').replaceChildren(n)}
async function renderRank(){let l=levels.find(l=>l.id===$('#rankLevel').value)||levels[0];let ticket=++rankReq;const rankView=$('#rankBody');rankView.style.paddingTop='0';rankView.style.paddingBottom='0';rankView.scrollTop=0;$('#localTab').classList.toggle('active',!rankWorld);$('#worldTab').classList.toggle('active',rankWorld);
 if(!rankWorld){let arr=records[l.id]||[];$('#rankNote').textContent='Última marca de cada alias en este dispositivo.';if(!arr.length)empty('Todavía no hay récords. Completa una misión.');else{rankView.replaceChildren(...arr.map((x,i)=>row(i+1,x.name,recordText(l,x),null,String(x.name).toLowerCase()===lastAlias.toLowerCase())));centerRankingRow(rankView,rankView.querySelector('.own'),()=>ticket===rankReq&&screen==='rank')}return}
 $('#rankNote').textContent='Mundial: jugadores históricos y nuevos, ordenados por la misma puntuación.';empty('Conectando con Firebase…');
 let resp=await askRank(l);if(ticket!==rankReq)return;if(!resp?.ok){empty('Sin conexión. Tus marcas guardadas se enviarán más tarde.');return}if(!resp.scores?.length){empty('Sé el primero en registrar una marca mundial.');return}
 let asRow=x=>row(x.rank,x.name,l.mode==='memory'?Math.round(x.score).toLocaleString('es-ES')+' pts':format(l,x.score/1000),x.country,x.own);
 const rows=allRankRows(resp).map(asRow);rankView.replaceChildren(...rows);centerRankingRow(rankView,rankView.querySelector('.own'),()=>ticket===rankReq&&screen==='rank');
 $('#rankNote').textContent=(resp.own?'Tu puesto: #'+resp.own.rank+' de '+resp.total+'. ':'Jugadores: '+resp.total+'. ')+'Incluye las marcas históricas recuperadas.';
}
function dialog(title,text,fn){$('#dialogTitle').textContent=title;$('#dialogText').textContent=text;dialogOk=fn;$('#dialog').classList.add('open')}
$('#okDialog').onclick=()=>{$('#dialog').classList.remove('open');if(dialogOk)dialogOk();dialogOk=null};$('#cancelDialog').onclick=()=>{$('#dialog').classList.remove('open');dialogOk=null};
$$('[data-mode]').forEach(x=>x.onclick=()=>{audio();openSelect(x.dataset.mode)});$$('[data-back]').forEach(x=>x.onclick=()=>show('home'));$('#navHome').onclick=()=>{audio();show('home')};$('#navSettings').onclick=settingsView;$('#navRanks').onclick=()=>openRank();$('#freeClassic').onclick=startFreeClassic;$('#exitRound').onclick=()=>round?.free?(clearRound(),show('home')):dialog('¿Salir de la misión?','Se perderá esta partida, no tus marcas.',()=>{clearRound();openSelect(mode)});$('#backResult').onclick=()=>{clearRound();openSelect(mode)};$('#again').onclick=()=>{let l=round.level;if(round.learn){learnDelayMs=0;learnAttempt=0}clearRound();start(l)};
$('#replay').onclick=()=>{let r=round;if(r?.playing&&r.level.mode==='ear')playTone(freqs[r.answer],1.22,.47)};$('#volume').oninput=e=>{settings.volume=Number(e.target.value);$('#volumeValue').textContent=settings.volume+'%';save('settings',settings);updateMusic()};$('#reset').onclick=()=>dialog('¿Restablecer progreso local?',SCHOOL?'Borra las marcas y objetivos guardados en este dispositivo.':'Borra las marcas y objetivos guardados en este dispositivo. La clasificación mundial se conserva.',()=>{records={};degrees={};attempted={};learned={};save('records',records);save('degrees',degrees);save('attempted',attempted);save('learned',learned);updateDone();toast('Progreso local restablecido')});
$('#savePlayerName').onclick=()=>{let name=cleanAlias($('#playerName').value);if(!name){toast('Escribe un alias');return}setPlayerAlias(name);toast('Jugador: '+name)};
$('#localTab').onclick=()=>{rankWorld=false;renderRank()};$('#worldTab').onclick=()=>{if(SCHOOL)return;rankWorld=true;flushOnline();renderRank()};$('#rankLevel').onchange=renderRank;let edition=load('edition','nova')==='classic'?'classic':'nova';
function setEdition(value){haltMusic();music=null;thinking=null;stopPitch();edition=value;save('edition',value);const classic=value==='classic';document.body.classList.toggle('classic',classic);classicAvatar(classic?'greeting':undefined);$('#editionLabel').textContent=classic?'C L Á S I C O':'N O V A';$('#homeEyebrow').innerHTML=classic?'MULTIMUSIC · EDICIÓN CLÁSICA WEB':'<span class="live"></span> ESTACIÓN NOVA · MISIÓN 01';$('#homeHeading').innerHTML=classic?'MultiMusic<br><em>El reto clásico</em>':'Aprende.<br><em>Supera tus marcas.</em>';$('#homeDescription').textContent=SCHOOL?'Modo aula: matemáticas, música y memoria. Las marcas se guardan únicamente en este dispositivo.':classic?'Regresa al mundo medieval de MultiMusic. Las mismas pruebas y clasificaciones mundiales de Firebase.':'Un universo de retos de matemáticas, música y memoria. Consigue los 16 núcleos del grado MultiMusic.';$('#heroName').textContent=classic?'RAFA':'NOVA-01';$('#heroDescription').textContent=classic?'Personaje del juego original':'Tu compañero de misión';$('#heroLocation').innerHTML=classic?'SALÓN DEL CASTILLO <span> // RG</span>':'ESTACIÓN ORBITAL <span> // RG</span>';$('#classic').textContent=classic?'✦ Volver a Nova':'⚔ Edición clásica';document.title=classic?'MultiMusic Clásico':'MultiMusic Nova';preloadSoundPack(classic);world.setEdition?.(value);prepareClassicNotes();show('home')}
$('#classic').onclick=()=>setEdition(edition==='classic'?'nova':'classic');$('#fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>toast('Pantalla completa no disponible'))};document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled&&!b.classList.contains('answer')&&b.id!=='replay')sfx('menu')},true);document.addEventListener('change',e=>{if(e.target instanceof HTMLSelectElement)sfx('menu')});document.addEventListener('pointerdown',()=>{audio();updateMusic()},{once:true});document.addEventListener('visibilitychange',()=>{updateMusic();if(document.hidden&&!window.MultiMusicAR?.active&&round?.playing){clearRound();openSelect(mode)}});window.novaSuspend=()=>{stopPitch();stopClock();haltMusic();if(round?.playing){clearRound();openSelect(mode);haltMusic()}};window.novaResume=()=>{updateMusic();flushOnline()};window.addEventListener('online',flushOnline);window.novaBack=()=>{if($('#quickDialog').classList.contains('open')){closeQuickSetup();return true}if($('#playerDialog').classList.contains('open')){$('#cancelPlayer').click();return true}if($('#graduation').classList.contains('open')){closeGraduation();return true}if($('#dialog').classList.contains('open')){$('#cancelDialog').click();return true}if($('#result').classList.contains('open')){$('#backResult').click();return true}if(screen==='play'){$('#exitRound').click();return true}if(screen!=='home'){show('home');return true}return false};if(SCHOOL){document.body.classList.add('school-mode');$('#worldTab').hidden=true;$('#worldTab').classList.remove('active');$('#localTab').classList.add('active');$('.result-rank .eyebrow').textContent='CLASIFICACIÓN LOCAL';$('.result-rank .tiny').textContent='Última marca de cada jugador · solo este dispositivo';$('#resultRankBody').setAttribute('aria-label','Clasificación local');$('#playerDialogTitle').textContent='¿Quién juega?';$('#playerForm>p:not(.player-consent)').textContent='Elige un jugador de la lista. No se piden datos personales.';$('.player-consent').textContent='Tus marcas se guardan solamente en este dispositivo. No se envían a internet.';$('.player-disclosure').textContent='Elige Jugador 1–4. Las marcas se quedan en este dispositivo.';$('#settings .tiny').textContent='Modo aula · sin clasificación mundial.';for(const id of ['startAlias','playerName']){const pre=$('#'+id),select=document.createElement('select');select.id=id;select.setAttribute('aria-label','Elige jugador');const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Selecciona jugador';placeholder.disabled=true;select.append(placeholder);for(const n of SCHOOL_ALIASES){const o=document.createElement('option');o.value=n;o.textContent=n;select.append(o)}select.value=SCHOOL_ALIASES.includes(lastAlias)?lastAlias:'';pre.replaceWith(select)}if(!SCHOOL_ALIASES.includes(lastAlias))lastAlias='';}
for(const f of [...classicEffects,...novaEffects])cacheEffect(f);updateDone();setEdition(edition);if(levels.every(l=>degrees[l.id]))showGraduation('welcome');flushOnline();window.addEventListener('pageshow',e=>{if(e.persisted&&levels.every(l=>degrees[l.id])&&!$('#graduation').classList.contains('open')){clearRound();show('home');showGraduation('welcome')}});
// The AR view is a rendering/input adapter, not a second game.
window.MultiMusicARBridge={
  prepare(fn){audio();if(lastAlias&&onlineOptIn)fn();else promptPlayer(fn)},
  resumeMusic(){audio();updateMusic()},
  state(){return {screen,edition,school:SCHOOL,level:round?.level,playing:!!round?.playing,free:!!round?.free,rotation:!!round?.rotation,noColors:!!round?.noColors,effects:settings.effects,learn:!!round?.learn,settings:{...settings},alias:lastAlias,mode,rank:round?.liveRanks!==null}},
  frame(){if(screen==='play'&&round?.playing&&!round.free&&!round.end){if(round.level.mode==='memory'){if(!round.learn)memoryLiveTick(round)}else ticker(round)}},
  leave(){if(round?.playing){clearRound();openSelect(mode)}else if(round&&classicMode()&&$('#result .resultbox').classList.contains('win')&&$('#result').classList.contains('open'))world.resultDance?.(round.level.mode==='ear'?'notes':round.level.mode,true);updateMusic()},
  shot(){arShotAt=performance.now();clip('wrong',(round?.level?.mode==='memory'||round?.level?.mode==='ear')?.30:.55)},
  back(){return window.novaBack()},
  button(el){if(el?.isConnected&&!el.disabled){el.click();return true}return false}
};
})();
