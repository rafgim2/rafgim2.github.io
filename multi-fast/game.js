'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const SERIES_WINS=3,RESULT_SCREEN_MS=5000;
let seriesFinished=false,seriesMenuTimer;
const ROUND=45000,STEP=196,FRAME_STEP=1000/120,STEER_RATE=Math.PI/420,MIN_TAP=46;
let W=64,H=27, online=null;
const colors=['#50fce6','#ff72bf','#ffe37f','#9d8aff'];
const pitches=[60,62,64,65,67,69,71,72], notes=['DO','RE','MI','FA','SOL','LA','SI','DO agudo'];
const allNoteIndices=pitches.map((_,i)=>i);
const defaultNotes=[0,2,4]; // Do, Mi, Sol
let chosenNotes=[...defaultNotes],roundNotes=[...defaultNotes];
const dir=[[0,-1],[-1,0],[0,1],[1,0],[1,-1],[-1,-1],[-1,1],[1,1]];
const keys=[['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE'],['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Comma','Period'],['KeyI','KeyJ','KeyK','KeyL','KeyU','KeyO'],['Numpad8','Numpad4','Numpad5','Numpad6','Numpad7','Numpad9']];
const keyLabels=['W A S D · Q / E','↑ ← ↓ → · , / .','I J K L · U / O','H B N M · T / Y'];
const symbols=['↑','←','↓','→'], moves=['arriba','izquierda','abajo','derecha'];
const canvas=$('#board'),boardCtx=canvas.getContext('2d');
const view3dCanvas=$('#rp-live'),minimapCanvas=$('#rp-minimap'),floorMath=$('#math-statement'),floorChallenge=$('#challenge'),floorStaff=$('#staff'),floorHead=$('#head'),floorVerdict=$('#quiz-verdict'),replay3d=window.MultiFastReplay;
const cameraOptions=['2d','3d','chase','cycle'];
const cameraByMode={solo:'2d',local:'2d',online:'2d'};
let cameraTarget='solo',roundView='2d',seriesCamera='2d',cameraRound=0;
try{
 const oldView=localStorage.getItem('multi-fast-arena-view')==='3d'?'3d':'2d';
 for(const key of Object.keys(cameraByMode)){
  const saved=localStorage.getItem('multi-fast-camera-'+key);
  cameraByMode[key]=cameraOptions.includes(saved)?saved:
   key!=='online'&&localStorage.getItem('multi-fast-'+key+'-chase')==='on'?'chase':oldView;
 }
}catch{}
function chooseRoundCamera(gameType,newSeries){
 if(newSeries){seriesCamera=cameraByMode[gameType];cameraRound=0;}else cameraRound++;
 const selected=seriesCamera==='cycle'?cameraOptions[cameraRound%3]:seriesCamera;
 roundView=!replay3d?'2d':selected==='chase'&&gameType==='local'?'split':selected;
}
const refreshViewChoice=()=>{
 const chase=$('[data-view="chase"]'),hint=$('#rp-chase-hint');
 const selection=cameraByMode[cameraTarget];
 $('#rp-view-label').textContent=tr('VISTA DE LA PARTIDA');
 chase.textContent=tr(cameraTarget==='local'?'Cámara trasera · pantalla dividida':'Cámara trasera');
 hint.hidden=!['chase','cycle'].includes(selection);
 hint.textContent=tr(selection==='cycle'?'Ronda 1: 2D · Ronda 2: 3D · Ronda 3: cámara trasera. Si la serie sigue, el ciclo se repite.':
  cameraTarget==='local'?'Cada jugador tiene una cámara encima de sus controles.':
  cameraTarget==='online'?'La cámara solo cambia en tu pantalla.':'Gira con ← y →. La moto avanza sola.');
 view3dCanvas.setAttribute('aria-label',tr(roundView==='chase'?'Vista desde detrás de tu moto':'Vista 3D de la pista'));
 $$('#rp-view-pick button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===selection)));
};
$('#rp-view-pick').addEventListener('click',e=>{
 const b=e.target.closest('[data-view]');if(!b||b.hidden)return;
 cameraByMode[cameraTarget]=b.dataset.view;
 refreshViewChoice();
 try{localStorage.setItem('multi-fast-camera-'+cameraTarget,b.dataset.view);}catch{}
});
document.addEventListener('mf-language-change',refreshViewChoice);

const arena=canvas.closest('.arena');let lastBeatGlow=-1,arenaPulseAt=Infinity;
const ARENA_PULSE_DELAY=7000;
const pulseOption=$('#music-pulse');
let musicPulseEnabled=false;
try{musicPulseEnabled=localStorage.getItem('multi-fast-music-pulse')==='on';}catch{}
pulseOption.checked=musicPulseEnabled;
pulseOption.addEventListener('change',()=>{
 musicPulseEnabled=pulseOption.checked;
 try{localStorage.setItem('multi-fast-music-pulse',musicPulseEnabled?'on':'off');}catch{}
});
const trailsCanvas=$('#light-trails'),trailsCtx=trailsCanvas.getContext('2d');
let ctx=boardCtx;
const background=$('#terrain'), bgCtx=background.getContext('2d',{alpha:false});let backdropKey='';
const lessMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let chosenMode='math',quizMode='math',chosenTurn='snap',turnStyle='snap',mathRemaining=null;
let n=2,names=['','','',''], riders=[], tracks=new Map(),simAt=0,sparks=[], rings=[], impacts=[], bag=[], question=null;
const NOTE_LENGTH=1.85;
let noteUntil=0,music,scaleUntil=0;
let gameFx,localWins=[],soloMenu=true,roundSolo=false,chosenDifficulty='easy',roundDifficulty='easy';
const soloRunning=()=>roundSolo&&!online?.active;
let startAt=0,nextQuiz=0,endAt=0,last=0,mode='setup', muted=false,audio,bus, fxEnd=0, registered=[], toastUntil=0, hiddenAt=0;
try{const saved=JSON.parse(localStorage.getItem('ritmo-neon-local')||'null');if(saved){names=names.map((x,i)=>typeof saved.names?.[i]==='string'?saved.names[i].slice(0,20):x);n=[2,3,4].includes(saved.count)?saved.count:2;
 const clean=Array.isArray(saved.notes)?allNoteIndices.filter(i=>saved.notes.includes(i)):[];
 if(clean.length>=2&&(clean.length<allNoteIndices.length||saved.notesPreference===2))chosenNotes=clean;
}}catch{}
const esc=s=>s.replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[v]);
function saveLocalSetup(){try{localStorage.setItem('ritmo-neon-local',JSON.stringify({names,count:n,notes:chosenNotes,notesPreference:2}));}catch{}}
function clearPlayerNames(){
 names.fill('');registered=[];
 saveLocalSetup();
 $('#online-name').value='';
 try{sessionStorage.removeItem('mf-online-name');}catch{}
}
const cleanPlayerName=value=>value.normalize().replace(/[\p{Cc}\p{Cf}]/gu,'').trim().slice(0,20);
function missingLocalNames(){return Array.from({length:n},(_,i)=>i+1).filter(i=>!cleanPlayerName(names[i-1]));}
function canStartLocal(){return soloMenu||missingLocalNames().length===0;}
function syncStartButton(){
 const missing=soloMenu?[]:missingLocalNames(),hint=$('#local-name-hint');
 $('#start').disabled=missing.length>0;
 hint.hidden=missing.length===0;
 hint.textContent=missing.length===1?tr('Escribe el nombre del jugador {n} para empezar.',{n:missing[0]}):missing.length>1
  ?tr('Escribe los nombres de los jugadores {players} para empezar.',{players:new Intl.ListFormat(mfLanguage).format(missing.map(String))}):'';
}
function registration(){
 $('#players').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.count===n)));
 $('#names').innerHTML=Array.from({length:soloMenu?1:n},(_,i)=>'<label style="--p:'+colors[i]+'">'+(soloMenu?tr('TU NOMBRE')+' · '+tr('Opcional'):'P'+(i+1)+' · '+tr('NOMBRE'))+'<input aria-label="'+(soloMenu?tr('Tu nombre'):tr('Nombre del jugador {n}',{n:i+1}))+'" type="text" maxlength="20" placeholder="'+tr('Jugador {n}',{n:i+1})+'" value="'+esc(names[i])+'" autocomplete="off"></label>').join('');
 $$('#names input').forEach((el,i)=>el.addEventListener('input',()=>{names[i]=el.value;syncStartButton();}));
 syncStartButton();
}
$('#players').addEventListener('click',e=>{const b=e.target.closest('[data-count]');if(!b)return;n=+b.dataset.count;registration();});
function refreshOpponent(){
 $$('#opponent-pick button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.opponent===cameraTarget)));
 $$('#difficulties button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.level===chosenDifficulty)));
 $('#solo-difficulty').hidden=!soloMenu;$('#local-count').hidden=soloMenu;
 $('.setup-players').classList.toggle('solo-settings',soloMenu);
 $('#start').firstChild.textContent=(soloMenu?tr('JUGAR CONTRA EL ORDENADOR'):tr('JUGAR EN LOCAL'))+' ';
 $('#setup-badge').textContent=soloMenu?tr('MODO EN SOLITARIO'):tr('MODO LOCAL');
 $('#setup-footer-count').textContent=soloMenu?tr('1 JUGADOR'):tr('2–4 JUGADORES');
 $('#live-count').textContent=soloMenu?tr('1 JUGADOR'):tr('LOCAL');refreshViewChoice();registration();
}
$('#opponent-pick').addEventListener('click',e=>{
 const b=e.target.closest('[data-opponent]');if(!b)return;cameraTarget=b.dataset.opponent;paintSettingsStart();
 $$('#opponent-pick button').forEach(button=>button.setAttribute('aria-pressed',String(button===b)));refreshViewChoice();
});
$('#difficulties').addEventListener('click',e=>{
 const b=e.target.closest('[data-level]');if(!b)return;chosenDifficulty=b.dataset.level;refreshOpponent();
});
let menuScreen='home',settingsFrom='home',settingsTab='game',homeFocus='solo';
function settingsPlayMode(){return settingsFrom==='online'?'online':settingsFrom==='play'?(soloMenu?'solo':'local'):cameraTarget;}
function paintSettingsStart(){
 const target=settingsPlayMode();
 $('#settings-start').textContent=tr(target==='online'?'Jugar online':target==='local'?'Jugar en local':'Jugar');
}
$('#settings-start').addEventListener('click',()=>{
 const target=settingsPlayMode();
 if(target==='online'){showMenuScreen('online');return;}
 soloMenu=target==='solo';refreshOpponent();paintPlayMenuTitle();
 if(canStartLocal()){start();return;}
 showMenuScreen('play');$('#names input:placeholder-shown')?.focus();
});
function setSettingsTab(tab){
 settingsTab=tab;
 $$('[data-settings-panel]').forEach(panel=>{panel.hidden=panel.dataset.settingsPanel!==tab;});
 $$('[data-settings-tab]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.settingsTab===tab)));
}
function paintPlayMenuTitle(){$('#mf-play-title').textContent=tr(soloMenu?'Un jugador':'Multijugador local');}
function showMenuScreen(next,focus=true){
 menuScreen=next;
 $$('#lobby [data-menu-screen]').forEach(panel=>{panel.hidden=panel.dataset.menuScreen!==next;});
 if(focus){
  const target=next==='home'?$('[data-menu-go="'+homeFocus+'"]'):$('#lobby [data-menu-screen="'+next+'"] h2');
  target?.focus({preventScroll:true});
  window.scrollTo(0,0);
 }
}
$('#lobby').addEventListener('click',event=>{
 const tab=event.target.closest('[data-settings-tab]');
 if(tab){setSettingsTab(tab.dataset.settingsTab);return;}
 const button=event.target.closest('[data-menu-go]');
 if(!button)return;
 const action=button.dataset.menuGo;
 if(menuScreen==='home')homeFocus=action;
 if(action==='solo'||action==='local'){
  soloMenu=action==='solo';refreshOpponent();paintPlayMenuTitle();showMenuScreen('play');return;
 }
 if(action==='settings'){
  settingsFrom=menuScreen;
  cameraTarget=menuScreen==='online'?'online':soloMenu?'solo':'local';
  refreshOpponent();paintSettingsStart();setSettingsTab('game');
 }
 if(action==='return'){showMenuScreen(settingsFrom);return;}
 showMenuScreen(action);
});
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||mode!=='setup'||$('#online-dialog').open||menuScreen==='home')return;
 event.preventDefault();showMenuScreen(menuScreen==='settings'?settingsFrom:'home');
});
refreshOpponent();
function refreshNotes(){
 $('#notes-count').textContent=tr('{count} de 8 seleccionadas · mínimo 2',{count:chosenNotes.length});
 $$('#note-options button').forEach(b=>{
  const selected=chosenNotes.includes(+b.dataset.note);
  b.setAttribute('aria-label',tr(notes[+b.dataset.note]));
  b.textContent=tr(+b.dataset.note===7?'DO ↑':notes[+b.dataset.note]);
  b.setAttribute('aria-pressed',String(selected));
  b.setAttribute('aria-disabled',String(selected&&chosenNotes.length===2));
 });
}
$('#note-options').innerHTML=notes.map((name,i)=>'<button type="button" data-note="'+i+'" aria-label="'+name+'">'+(i===7?tr('DO ↑'):name)+'</button>').join('');
$('#note-options').addEventListener('click',e=>{
 const b=e.target.closest('[data-note]');if(!b)return;
 const i=+b.dataset.note;
 if(chosenNotes.includes(i)){
  if(chosenNotes.length===2)return;
  chosenNotes=chosenNotes.filter(v=>v!==i);
 }else chosenNotes=[...chosenNotes,i].sort((a,b)=>a-b);
 refreshNotes();
});
refreshNotes();
function refreshMode(){
 const math=chosenMode!=='ear';
 $$('#modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===chosenMode)));
 $('#practice').hidden=math;
 $('#notes-pick').hidden=math;
}
$('#modes').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b)return;chosenMode=b.dataset.mode;refreshMode();});
refreshMode();
function refreshTurn(){
 $$('#turn-modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.turn===chosenTurn)));
}
$('#turn-modes').addEventListener('click',e=>{const b=e.target.closest('[data-turn]');if(!b)return;chosenTurn=b.dataset.turn;refreshTurn();});
refreshTurn();
const allFacts=Array.from({length:10},(_,i)=>Array.from({length:10-i},(_,j)=>[i+1,i+j+1])).flat();
try {
 const deck=JSON.parse(sessionStorage.getItem('ritmo-neon-tablas-v1')||'null');
 if(Array.isArray(deck)&&deck.length<=allFacts.length&&new Set(deck).size===deck.length&&deck.every(i=>Number.isInteger(i)&&i>=0&&i<allFacts.length))mathRemaining=deck;
}catch{}
let nextAddSub=null;
const quizLabel=(kind,upper=false)=>tr(kind==='addsub'?(upper?'SUMAS Y RESTAS HASTA 20':'Sumas y restas hasta 20'):kind==='ear'?(upper?'OÍDO MUSICAL':'Oído musical'):(upper?'TABLAS DEL 1 AL 10':'Tablas del 1 al 10'));
const mathCue=kind=>tr(kind==='addsub'?'DUELO DE SUMAS Y RESTAS':'DUELO DE TABLAS');
const mathPrompt=kind=>tr(kind==='addsub'?'¿Es correcta la operación?':'¿Es correcta la multiplicación?');
const equation=(q,proposal=q.proposal)=>q.a+' '+(q.op||'×')+' '+q.b+' = '+proposal;
const equationValue=q=>q.op==='+'?q.a+q.b:q.op==='−'?q.a-q.b:q.a*q.b;
function drawMathQuestion(){
 if(mathRemaining===null){
  mathRemaining=allFacts.map((_,i)=>i);
  for(let i=mathRemaining.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[mathRemaining[i],mathRemaining[j]]=[mathRemaining[j],mathRemaining[i]];}
 }
 if(!mathRemaining.length)return null;
 const id=mathRemaining.pop(),[lo,hi]=allFacts[id],reversed=Math.random()<.5;
 const [a,b]=reversed?[hi,lo]:[lo,hi],actual=a*b;
 const candidates=[actual+a,actual-a,actual+b,actual-b,actual+1,actual-1,actual+2,actual-2].filter(v=>v>=1&&v<=100&&v!==actual);
 const match=Math.random()<.5,proposal=match?actual:candidates[Math.floor(Math.random()*candidates.length)];
 try{sessionStorage.setItem('ritmo-neon-tablas-v1',JSON.stringify(mathRemaining));}catch{}
 return {kind:'math',a,b,actual,proposal,match,id};
}
function questionVisible(show){
 $('#challenge').hidden=!show;$('#dock-idle').hidden=show;
 $('#quiz-verdict').hidden=true;
}
function showVerdict(match){
 if(typeof match!=='boolean')return;
 const badge=$('#quiz-verdict'),label=tr(match?'Verdadero':'Falso');
 badge.dataset.truth=String(match);badge.textContent=(match?'✓ ':'✕ ')+label;badge.hidden=false;
 $('#question').textContent=label;
}
function audioReady(){
 if(muted)return;
 try{if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();bus=audio.createGain();bus.gain.value=.77;const limiter=audio.createDynamicsCompressor();limiter.threshold.value=-14;bus.connect(limiter).connect(audio.destination);music=window.createNeonMusic?.(audio,bus);gameFx=window.createMultiFastEffects?.(audio,bus);gameFx?.prepareVictory();gameFx?.prepareSeriesVictory();syncMusic();}
 if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{});}catch{}
}
function syncMusic(reset=false){
 if(!music)return;
 const scene=!muted&&!document.hidden?(mode==='setup'?'menu':(mode==='count'||mode==='race')?'race':null):null;
 music.setScene(scene,0,reset);
}
document.addEventListener('pointerdown',()=>{if(mode==='setup'&&!muted)audioReady();});
document.addEventListener('click',()=>{if(mode==='setup'&&!muted){audioReady();syncMusic();}});
function tone(midi,len=.29,when=0,vol=.17,kind='sine'){
 if(muted||!audio)return;
 const t=Math.max(audio.currentTime+.002,when||0),o=audio.createOscillator(),g=audio.createGain();
 o.type=kind;o.frequency.value=440*2**((midi-69)/12);g.gain.setValueAtTime(.0001,t);
 g.gain.exponentialRampToValueAtTime(vol,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(g).connect(bus);o.start(t);o.stop(t+len+.02);
}
function piano(note,t=0){tone(note,.59,t,.25);tone(note+12,.21,t,.035,'triangle');}
function playQuizNote(midi){
 if(muted||!audio)return;
 const t=audio.currentTime+.006,o=audio.createOscillator(),g=audio.createGain();
 noteUntil=t+NOTE_LENGTH;o.type='sine';o.frequency.value=440*2**((midi-69)/12);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.26,t+.022);
 g.gain.exponentialRampToValueAtTime(.16,t+.13);
 g.gain.exponentialRampToValueAtTime(.08,t+1.40);
 g.gain.exponentialRampToValueAtTime(.0001,noteUntil);
 o.connect(g).connect(bus);o.start(t);o.stop(noteUntil+.015);
 tone(midi+12,.25,t,.027,'triangle');
}

function crashSound(){
 if(!muted&&audio)gameFx?.crash(audio.currentTime<noteUntil);
}
$('#practice').addEventListener('click',()=>{
 audioReady();if(!audio||muted)return;
 if(audio.currentTime<scaleUntil)return;
 const t=audio.currentTime+.025;
 scaleUntil=t+(chosenNotes.length-1)*.26+.60;
 chosenNotes.forEach((v,i)=>piano(pitches[v],t+i*.26));
 $('#practice').textContent=tr('♫ Sonando…');
 setTimeout(()=>$('#practice').textContent=tr('♫ Escuchar las notas'),Math.round((scaleUntil-audio.currentTime)*1000));
});
$('#mute').addEventListener('click',()=>{muted=!muted;$('#mute').setAttribute('aria-pressed',String(muted));$('#mute').setAttribute('aria-label',muted?tr('Activar sonido'):tr('Silenciar sonido'));$('#mute span:first-child').textContent=muted?'⊘':'♫';$('#mute span:last-child').textContent=tr(muted?'Activar sonido':'Silenciar sonido');if(!muted)audioReady();else gameFx?.stopVictory();if(bus)bus.gain.value=muted?0:.77;syncMusic();});
const fullscreenActive=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
async function enterFullscreen(manual=false){
 if(fullscreenActive())return;
 const root=document.documentElement;
 const request=root.requestFullscreen||root.webkitRequestFullscreen;
 if(!request){if(manual)toast(tr('En móvil: gira la pantalla para tener más espacio.'),2500);return;}
 try{await request.call(root);}catch{if(manual)toast(tr('El navegador no permite pantalla completa.'),2500);}
}
$('#full').addEventListener('click',async()=>{
 if(!fullscreenActive()){await enterFullscreen(true);return;}
 try{const leave=document.exitFullscreen||document.webkitExitFullscreen;if(leave)await leave.call(document);}
 catch{toast(tr('El navegador no permite salir de pantalla completa.'),2500);}
});
function setNote(index){
 const y=62-index*4;$('#head').setAttribute('cy',y);$('#stem').setAttribute('y1',y);$('#stem').setAttribute('y2',y-24);
 $('#ledger').style.display=index===0?'':'none';
}
function resetDeck(){
 const deck=$('#deck'),split=roundView==='split';
 deck.style.setProperty('--n',online?.active?1:riders.length);
 deck.dataset.splitCount=split?String(riders.length):'';

 $('#deck').innerHTML=riders.map((p,i)=>'<section class="player" data-player="'+i+'" style="--p:'+p.color+'"><div class="player-top"><strong></strong><b class="series-tally"><i aria-hidden="true">🏆</i> <output></output></b><span></span></div><div class="inputs"><div class="dpad" aria-label="'+tr('Cruceta')+'">'+symbols.map((s,k)=>'<button aria-label="'+tr(moves[k])+'" type="button" data-d="'+k+'">'+s+'</button>').join('')+'</div><div class="answers"><button type="button" data-a="true" aria-label="'+tr('Verdadero')+'" disabled><span aria-hidden="true">✓</span> <span class="answer-abbr" aria-hidden="true">'+(mfLanguage==='zh-Hant'?'對':mfLanguage==='en'?'T':'V')+'</span><span class="word">'+tr('Verdadero')+'</span></button><button type="button" data-a="false" aria-label="'+tr('Falso')+'" disabled><span aria-hidden="true">×</span> <span class="answer-abbr" aria-hidden="true">'+(mfLanguage==='zh-Hant'?'錯':'F')+'</span><span class="word">'+tr('Falso')+'</span></button></div></div><span class="keys">'+(online?.active?tr('Flechas o WASD · V / F'):keyLabels[i])+'</span></section>').join('');
 $$('.player').forEach((node,i)=>{const p=riders[i];node.hidden=!!online?.active&&i!==online.me;node.querySelector('strong').textContent=p.name;
 if(p.cpu){node.classList.add('cpu-card');node.querySelector('.inputs').hidden=true;node.querySelector('.keys').textContent=tr('RIVAL')+' · '+tr(window.MultiFastSolo.levels[roundDifficulty].label).toLocaleUpperCase(mfLanguage);}
 else if(soloRunning())node.querySelector('.keys').textContent=tr('Flechas o WASD · V / F');
 if(split){
  const view=document.createElement('canvas');view.className='split-camera';
  view.setAttribute('aria-label',tr('Cámara de {name}',{name:p.name}));node.prepend(view);
  p.view=view;
  node.querySelector('.keys').textContent=keyLabels[i].split(' · ')[1]+' · '+['A / D','← / →','J / L','B / M'][i];
 }
 p.panel=node;p.tally=node.querySelector('.series-tally');p.status=node.querySelector('.player-top span');p.buttons=[...node.querySelectorAll('[data-a]')];p.dpad=[...node.querySelectorAll('[data-d]')];});
 updateSeriesTallies();
}
function updateSeriesTallies(){
 for(const p of riders){
  const count=online?.active?(p.id===online.me?online.ownWins:0):(localWins[p.id]||0);
  const title=tr(count===1?'{count} victoria':'{count} victorias',{count});
  p.tally.title=title;p.tally.setAttribute('aria-label',title);p.tally.querySelector('output').value=count;
 }
}
function controls(){
 for(const p of riders){
 const t=performance.now(),boost=p.speedPct>0,credit=p.creditUntil>t;
 const armed=mode==='race'&&p.alive&&question?.stage==='open'&&!question.attempts.has(p.id);
 p.panel.classList.toggle('dead',!p.alive);p.panel.classList.toggle('boost',boost&&p.alive);p.panel.classList.toggle('credit',credit&&p.alive);
 p.status.textContent=!p.alive?tr('FUERA'):boost?(credit?'✓ ':'⚡ ')+'+'+p.speedPct+' %':credit?tr('✓ ACIERTO'):question?.stage==='open'&&question.attempts.has(p.id)?tr('YA RESPONDIÓ'):tr('EN PISTA');
 p.buttons.forEach(b=>b.disabled=!armed);p.dpad.forEach((b,j)=>{b.disabled=!p.alive;b.classList.toggle('hit',p.steer?.direction===j&&!p.steer.released);});
 }
}
function setMode(m){
 if(m==='count'){
  replay3d?.close();replay3d?.reset();
 }
 if(m==='setup'){replay3d?.close();replay3d?.reset();}
 const split=m!=='setup'&&roundView==='split';
 view3dCanvas.hidden=m==='setup'||roundView==='2d'||split||!replay3d;
 view3dCanvas.setAttribute('aria-label',tr(roundView==='chase'?'Vista desde detrás de tu moto':'Vista 3D de la pista'));
 const chasing=split||!view3dCanvas.hidden&&roundView==='chase';
 document.body.classList.toggle('rp-chase-playing',chasing);
 document.body.classList.toggle('rp-chase-split',split);
 minimapCanvas.hidden=!chasing;
 document.body.classList.toggle('rp-chase-ear',chasing&&quizMode==='ear');
 document.body.classList.toggle('rp-playing-3d',split||!view3dCanvas.hidden);
 if(m==='race'&&mode!=='race')arenaPulseAt=performance.now()+ARENA_PULSE_DELAY;if(m!=='end')gameFx?.stopVictory();mode=m;document.body.classList.toggle('in-game',m!=='setup');document.body.classList.toggle('solo-play',m!=='setup'&&soloRunning());$('#lobby').hidden=m!=='setup';$('#deck').hidden=m==='setup';$('#question-dock').hidden=m==='setup';syncMusic(m==='count');}
function start(replay=false){
 if(!replay&&!canStartLocal())return;
 audioReady();if(audio&&bus)bus.gain.value=muted?0:.77;
 if(replay&&seriesFinished)return;
 resetSeriesScreen();
 if($('#finish').open)$('#finish').close();
 if(!replay){quizMode=chosenMode;turnStyle=chosenTurn;roundNotes=[...chosenNotes];roundSolo=soloMenu;roundDifficulty=chosenDifficulty;}
 if(quizMode==='math'&&mathRemaining?.length===0)mathRemaining=null;
 if(quizMode==='addsub'&&(!replay||!nextAddSub))nextAddSub=MultiFastArithmetic.deck();
 $('#dock-mode').textContent=quizLabel(quizMode,true);
 $('#dock-idle span').textContent=tr('Siguiente pregunta en breve');
 if(!replay)localWins=Array(roundSolo?2:n).fill(0);
 if(!replay)registered=names.slice(0,roundSolo?1:n).map(cleanPlayerName);
 if(!replay&&roundSolo){registered[0] ||= tr('Jugador {n}',{n:1});registered.push(tr('Ordenador'));}
 saveLocalSetup();
 riders=registered.map((name,i)=>({id:i,name,color:colors[i],steer:null,snapHeading:null,distance:0,speedPct:0,creditUntil:0,correct:0,alive:true,cpu:roundSolo&&i===1}));
 if(roundSolo)window.MultiFastSolo.setup(riders[1]);
 chooseRoundCamera(roundSolo?'solo':'local',!replay);resetDeck();setMode('count');
 const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
 W=roundView==='split'?64:aspect>=1?64:Math.max(32,Math.round(64*aspect));H=roundView==='split'?36:aspect<1?64:Math.max(21,Math.round(64/aspect));
 const seeds=[[.13,.28,3],[.86,.72,1],[.13,.57,3],[.86,.43,1]].map(([x,y,d])=>[Math.floor(x*W),Math.floor(y*H),d]),t=performance.now();startAt=t+2460;endAt=startAt+ROUND;nextQuiz=startAt+1900;
 tracks.clear();simAt=startAt;sparks=[];rings=[];impacts=[];bag=[];question=null;toastUntil=0;fxEnd=0;questionVisible(false);$('#callout').hidden=true;
 riders.forEach((p,i)=>{const [x,y,d]=seeds[i];Object.assign(p,{x,y,d,heading:Math.atan2(dir[d][1],dir[d][0]),trail:[[x,y]]});});
 controls();resize();window.scrollTo(0,0);requestAnimationFrame(()=>window.scrollTo(0,0));$('#clock').textContent='00:45';$('#live-count').textContent=tr('{count} EN PISTA',{count:riders.length});
 [62,64,67,74].forEach((v,i)=>tone(v,.17,(audio?.currentTime||0)+.03+i*.8,.18));
}
$('#start').addEventListener('click',()=>{start();});
function showSetup(){
 if($('#finish').open)$('#finish').close();
 resetSeriesScreen();setMode('setup');W=64;H=27;questionVisible(false);
 $('#callout').hidden=true;refreshOpponent();$('#clock').textContent='00:45';resize();showMenuScreen('home');
}
function leaveResults(){
 if(online?.active){online.leave();return;}
 showSetup();
}
function leaveFinalSolo(){
 if(mode==='end'&&seriesFinished&&roundSolo&&!online?.active)leaveResults();
}
$('#setup').addEventListener('click',leaveFinalSolo);
$('#finish').addEventListener('cancel',e=>{e.preventDefault();leaveFinalSolo();});
function steerOn(i,d,token,tap=false){
 const p=riders[i];if(!p?.alive||(mode!=='race'&&mode!=='count'))return;
 if(online?.active){if(i===online.me)online.steer(d,token,tap);return;}
 if(roundView==='split'||roundView==='chase'&&i===0){
  if(d!==1&&d!==3)return;
  const target=angleDelta(0,p.heading+(d===1?-Math.PI/2:Math.PI/2));
  if(turnStyle==='snap'){if(p.snapHeading===null)p.snapHeading=target;return;}
  const begins=Math.max(performance.now(),startAt);
  p.steer={direction:d,target,token,begins,minUntil:begins+MIN_TAP,released:tap};controls();return;
 }
 if(turnStyle==='snap'){
  const [dx,dy]=dir[d],next=Math.atan2(dy,dx);
  if(p.snapHeading===null&&Math.abs(Math.abs(angleDelta(p.heading,next))-Math.PI/2)<.00001)p.snapHeading=next;
  return;
 }
 const begins=Math.max(performance.now(),startAt);
 p.steer={direction:d,token,begins,minUntil:begins+MIN_TAP,released:tap};controls();
}
function steerOff(token){
 if(online?.active){online.release(token);return;}
 for(const p of riders)if(p.steer?.token===token){p.steer.released=true;controls();}
}
function releaseSteering(){
 if(online?.active){online.release(null);return;}
 for(const p of riders){p.steer=null;p.snapHeading=null;}
 if(mode==='race'||mode==='count')controls();
}
function dispatch(e,held){
 const b=e.target.closest('button'), node=b?.closest('.player');if(!node||b.disabled)return; const i=+node.dataset.player;
 if(b.dataset.d!=null){
  if(held)try{b.setPointerCapture(e.pointerId);}catch{}
  steerOn(i,+b.dataset.d,'p'+e.pointerId,!held);
 }else if(b.dataset.a!=null)answer(i,b.dataset.a==='true');
}
$('#deck').addEventListener('contextmenu',e=>{if(e.target.closest('.dpad'))e.preventDefault();});
$('#deck').addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();dispatch(e,true);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('#deck').addEventListener(event,e=>steerOff('p'+e.pointerId));
$('#deck').addEventListener('click',e=>{if(!e.detail&&(!e.pointerType||e.pointerType===''))dispatch(e,false);});
window.addEventListener('keydown',e=>{if(mode!=='race'&&mode!=='count'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if(online?.active||soloRunning()){
  const i=online?.active?online.me:0;
  const letter=e.key.toLowerCase();
  if(letter==='v'||letter==='f'){e.preventDefault();answer(i,letter==='v');return;}
  let j=keys[0].indexOf(e.code);if(j<0)j=keys[1].indexOf(e.code);if(j<0)return;e.preventDefault();
  if(j<4)steerOn(i,j,'k'+e.code);else answer(i,j===4);return;
 }
 const alt=['KeyH','KeyB','KeyN','KeyM','KeyT','KeyY'];
 const i=alt.includes(e.code)?3:keys.findIndex(row=>row.includes(e.code));if(i<0||i>=n)return; e.preventDefault();
 const j=alt.includes(e.code)?alt.indexOf(e.code):keys[i].indexOf(e.code);if(j<4)steerOn(i,j,'k'+e.code);else answer(i,j===4);
});
window.addEventListener('keyup',e=>steerOff('k'+e.code));
window.addEventListener('blur',releaseSteering);
function drawFromBag(){
 if(!bag.length){
  bag=roundNotes.flatMap(i=>[[i,true],[i,false]]);
  for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
 }
 const [shown,match]=bag.pop();let heard=shown;
 if(!match){
  const alternatives=roundNotes.filter(i=>i!==shown);
  const close=alternatives.filter(i=>Math.abs(i-shown)<=2);
  const choices=close.length?close:alternatives;
  heard=choices[Math.floor(Math.random()*choices.length)];
 }
 return {shown,match,heard};
}
function drawQuestion(t){
 const arithmetic=quizMode==='addsub'?nextAddSub():null;
 const seed=quizMode==='addsub'?(arithmetic?{...arithmetic,kind:'addsub'}:null):quizMode==='math'?drawMathQuestion():{...drawFromBag(),kind:'ear'};
 if(!seed){nextQuiz=Infinity;$('#dock-idle span').textContent=tr(quizMode==='addsub'?'Operaciones completadas':'Tablas completadas');return;}
 question={...seed,stage:'ready',cueAt:t+360,closes:0,attempts:new Set()};
 questionVisible(true);$('#staff').setAttribute('hidden','');$('#math-statement').hidden=true;
 $('#staff').setAttribute('aria-label',tr('Nota en el pentagrama'));
 $('#cue').textContent=seed.kind!=='ear'?mathCue(seed.kind):tr('DUELO DE OÍDO');
 $('#question').textContent=seed.kind!=='ear'?tr('Prepárate para calcular'):tr('Prepárate para escuchar');
 $('#progress').style.transform='scaleX(1)';controls();
}
function reveal(q,t){
 q.stage='open';q.closes=t+4200;$('#cue').textContent=tr('VERDADERO O FALSO');
 if(q.kind!=='ear'){
  $('#math-statement').textContent=equation(q);$('#math-statement').hidden=false;
  $('#question').textContent=mathPrompt(q.kind);
 }else{
  setNote(q.shown);$('#staff').removeAttribute('hidden');$('#staff').setAttribute('aria-label',tr('Nota escrita: {note}',{note:tr(notes[q.shown])}));
  $('#question').textContent=tr('¿Es la nota que suena?');playQuizNote(pitches[q.heard]);
 }
 controls();
}
function result(q,t,winner){
 q.stage='done';q.hide=t+1750;nextQuiz=t+4400;
 $('#cue').textContent=winner?tr('⚡ {name} ACERTÓ',{name:winner.name}):tr('FIN DEL DUELO');
 showVerdict(q.match);
 $('#progress').style.transform='scaleX(0)';controls();
}
function expireQuestion(q,t){
 if(q.stage!=='open')return;
 if(q.attempts.size===0){
  for(const p of riders)if(p.alive)penalize(p,t);
  music?.miss();
  toast(tr('Se acabó el tiempo · Todas las motos aceleran'),3000);
 }
 result(q,t,null);
}
function answer(i,value){
 if(online?.active){if(i===online.me)online.answer(value);return;}
 const p=riders[i],q=question,t=performance.now();
 if(mode!=='race'||!p?.alive||q?.stage!=='open'||q.attempts.has(i)||t>=q.closes)return;
 q.attempts.add(i);
 if(value!==q.match){
 // Solo feedback is private to the human; the computer can still answer.
 if(soloRunning()&&!p.cpu)showVerdict(q.match);
 penalize(p,t);music?.miss();if(!audio||audio.currentTime>=noteUntil)tone(46,.18,0,.14,'triangle');
 toast(tr('{name} falló · Su moto: +{speed} %',{name:p.name,speed:p.speedPct}),2200);controls();
 if(riders.filter(v=>v.alive).every(v=>q.attempts.has(v.id)))result(q,t,null);
 return;
 }
 p.correct++;p.creditUntil=t+2300;burst(p.x,p.y,p.color,14,true);for(const rival of riders)if(rival.alive&&rival!==p)penalize(rival,t);
 fxEnd=t+230;if(!audio||audio.currentTime>=noteUntil){tone(76,.21,0,.15,'triangle');tone(83,.24,(audio?.currentTime||0)+.095,.12);}
 toast(tr('{name} acertó · Se aceleran los rivales',{name:p.name}),3100);result(q,t,p);
}
const IMPACT_MS=840;
function detonate(x,y,color){
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 const edgeX=x<3?1:x>W-4?-1:0,edgeY=y<3?1:y>H-4?-1:0;
 const chips=Array.from({length:lessMotion?8:42},(_,i)=>{
  let theta=Math.random()*Math.PI*2;
  if((edgeX||edgeY)&&i%4!==0)theta=Math.atan2(edgeY,edgeX)+(Math.random()-.5)*Math.PI*1.1;
  return {x:Math.cos(theta),y:Math.sin(theta),radius:23+57*Math.random(),width:1.6+2.6*Math.random(),
   tail:1+18*Math.random(),phase:.74+.26*Math.random(),tint:i%5===0?'#fff9de':i%3===0?'#ff9b55':color};
 });
 impacts.push({x,y,color,at:performance.now(),chips});
 if(impacts.length>6)impacts.shift();
}
function renderImpacts(t){
 const life=lessMotion?350:IMPACT_MS;
 impacts=impacts.filter(f=>t-f.at<life);
 if(!impacts.length)return;
 const cw=canvas.clientWidth,ch=canvas.clientHeight,unit=Math.max(.76,Math.min(1.34,Math.min(cw,ch)/310));
 ctx.save();
 ctx.setTransform(canvas.width/cw,0,0,canvas.height/ch,0,0);
 for(const f of impacts){
  const u=Math.max(0,(t-f.at)/life),motion=lessMotion?.38:1-(1-u)**2.4;
  const x=Math.max(4,Math.min(cw-4,(f.x+.5)*cw/W)),y=Math.max(4,Math.min(ch-4,(f.y+.5)*ch/H));
  ctx.save();ctx.translate(x,y);ctx.scale(unit,unit);ctx.globalCompositeOperation='lighter';
  const glow=ctx.createRadialGradient(0,0,0,0,0,22+26*motion);
  glow.addColorStop(0,lessMotion?'#ffefaa6e':'#fff4c6ff');glow.addColorStop(.24,'#ffb55ecb');
  glow.addColorStop(.54,f.color+'74');glow.addColorStop(1,f.color+'00');
  ctx.globalAlpha=(1-u)**2*(lessMotion?.48:.93);
  ctx.fillStyle=glow;ctx.fillRect(-52,-52,104,104);
  ctx.lineWidth=2.7-u*1.3;ctx.strokeStyle=f.color;
  ctx.globalAlpha=.83*(1-u)**1.35;ctx.beginPath();ctx.arc(0,0,9+59*motion,0,Math.PI*2);ctx.stroke();
  if(!lessMotion){
   ctx.lineWidth=1.35;ctx.strokeStyle='#fff0c1';ctx.globalAlpha=.64*(1-u)**1.8;
   ctx.beginPath();ctx.arc(0,0,5+39*motion,0,Math.PI*2);ctx.stroke();
  }
  ctx.globalCompositeOperation='source-over';ctx.lineCap='round';
  for(const p of f.chips){
   const rem=Math.max(0,1-u/p.phase);if(!rem)continue;
   const d=6+p.radius*motion,tipX=p.x*d,tipY=p.y*d+(!lessMotion?u*u*13:0),tail=lessMotion?0:p.tail*rem;
   ctx.globalAlpha=Math.min(1,rem*1.55);
   ctx.strokeStyle=p.tint;ctx.lineWidth=p.width*(.56+.44*rem);
   ctx.beginPath();ctx.moveTo(tipX-p.x*tail,tipY-p.y*tail);ctx.lineTo(tipX+.1,tipY+.1);ctx.stroke();
  }
  ctx.restore();
 }
 ctx.restore();
}
function toast(msg,len){$('#callout').textContent=msg;$('#callout').hidden=false;toastUntil=performance.now()+len;}
function burst(x,y,c,count,soft=false){
 rings.push({x,y,c,life:1,soft});for(let i=0;i<(lessMotion?Math.min(7,count):count);i++){
 const angle=Math.random()*Math.PI*2,v=(Math.random()*.95+.13)*(soft?.6:1);
 sparks.push({x,y,c,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,life:.45+Math.random()*.65,max:.45+Math.random()*.65,size:.06+Math.random()*.2});}
}
function speedOf(p){return (1+p.speedPct/100)/STEP;}
function positionAt(p,t){
 if(online?.active)return online.position(p,t);
 const run=Math.max(0,Math.min(FRAME_STEP,t-simAt))*speedOf(p);
 return [p.x+Math.cos(p.heading)*run,p.y+Math.sin(p.heading)*run];
}
function penalize(p,t){
 p.speedPct=p.speedPct?p.speedPct+48:96;
 burst(p.x,p.y,'#ffb05d',24,true);
}
function appendTrail(p,x,y){
 const path=p.trail,tail=path.at(-1),before=path.at(-2);
 if(before){
  const u=[tail[0]-before[0],tail[1]-before[1]],v=[x-tail[0],y-tail[1]];
  if(Math.abs(u[0]*v[1]-u[1]*v[0])<.00000005&&u[0]*v[0]+u[1]*v[1]>0){path[path.length-1]=[x,y];return;}
 }
 path.push([x,y]);
}
function angleDelta(from,to){
 return Math.atan2(Math.sin(to-from),Math.cos(to-from));
}
function moveStep(p,t,dt){
 if(p.snapHeading!==null){p.heading=p.snapHeading;p.snapHeading=null;}
 let change=0;const steer=p.steer;
 if(steer){
  const end=steer.released?Math.min(t,steer.minUntil):t;
  const elapsed=Math.max(0,end-Math.max(t-dt,steer.begins));
  const [dx,dy]=dir[steer.direction],target=steer.target??Math.atan2(dy,dx);
  const raw=angleDelta(p.heading,target);
  const difference=Math.abs(Math.abs(raw)-Math.PI)<1e-8?Math.PI:raw;
  const limit=elapsed*STEER_RATE;
  change=Math.max(-limit,Math.min(limit,difference));
  if(steer.released&&t>=steer.minUntil)p.steer=null;
 }
 const midpoint=p.heading+change/2,length=speedOf(p)*dt;
 return {p,ax:p.x,ay:p.y,bx:p.x+Math.cos(midpoint)*length,by:p.y+Math.sin(midpoint)*length,
         heading:angleDelta(0,p.heading+change),distance:p.distance+length};
}
const BIN=1.5,TRAIL_HIT2=.27**2,HEAD_HIT2=.50**2;
let segmentStamp=0;
function visitBins(seg,margin,fn){
 const x0=Math.floor((Math.min(seg.ax,seg.bx)-margin)/BIN),x1=Math.floor((Math.max(seg.ax,seg.bx)+margin)/BIN);
 const y0=Math.floor((Math.min(seg.ay,seg.by)-margin)/BIN),y1=Math.floor((Math.max(seg.ay,seg.by)+margin)/BIN);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(fn((y+1)*128+x+1))return true;
 return false;
}
function addTrack(seg){
 const rec={ax:seg.ax,ay:seg.ay,bx:seg.bx,by:seg.by,id:seg.p.id,distance:seg.distance,stamp:0};
 visitBins(rec,0,k=>{if(!tracks.has(k))tracks.set(k,[]);tracks.get(k).push(rec);return false;});
}
function pointDist2(px,py,seg){
 const dx=seg.bx-seg.ax,dy=seg.by-seg.ay,l2=dx*dx+dy*dy;
 const f=l2?Math.max(0,Math.min(1,((px-seg.ax)*dx+(py-seg.ay)*dy)/l2)):0;
 return (px-seg.ax-f*dx)**2+(py-seg.ay-f*dy)**2;
}
function segmentDist2(a,b){
 const ux=a.bx-a.ax,uy=a.by-a.ay,vx=b.bx-b.ax,vy=b.by-b.ay;
 const det=ux*vy-uy*vx;
 if(Math.abs(det)>1e-10){
  const wx=b.ax-a.ax,wy=b.ay-a.ay;
  const u=(wx*vy-wy*vx)/det,v=(wx*uy-wy*ux)/det;
  if(u>=0&&u<=1&&v>=0&&v<=1)return 0;
 }
 return Math.min(pointDist2(a.ax,a.ay,b),pointDist2(a.bx,a.by,b),pointDist2(b.ax,b.ay,a),pointDist2(b.bx,b.by,a));
}
function hitTrack(move){
 const stamp=++segmentStamp;
 return visitBins(move,.27,key=>{
  const list=tracks.get(key);if(!list)return false;
  for(const seg of list){
   if(seg.stamp===stamp)continue;seg.stamp=stamp;
   if(seg.id===move.p.id&&move.distance-seg.distance<.88)continue;
   if(segmentDist2(move,seg)<TRAIL_HIT2)return true;
  }
  return false;
 });
}
function raceStep(t,dt){
 const cpu=riders[1];
 if(roundSolo&&roundDifficulty==='ghost'&&cpu?.alive&&window.MultiFastGhost?.protect){
  const rival=riders[0],forecast=rival?.alive?moveStep({...rival,steer:rival.steer?{...rival.steer}:null},t,dt):null;
  window.MultiFastGhost.protect(cpu,t,dt,{
   dir,snap:turnStyle==='snap',minTap:MIN_TAP,moveStep,angleDelta,
   trackCross:(m,s)=>segmentDist2(m,s)<TRAIL_HIT2,
   safe:(m,now)=>!(m.bx<-.10||m.bx>W-1+.10||m.by<-.10||m.by>H-1+.10||hitTrack(m)||(now&&forecast&&segmentDist2(m,forecast)<HEAD_HIT2))
  });
 }
 const moves=riders.filter(p=>p.alive).map(p=>moveStep(p,t,dt));
 for(const m of moves)m.crash=m.bx<-.10||m.bx>W-1+.10||m.by<-.10||m.by>H-1+.10||moves.some(o=>o!==m&&segmentDist2(m,o)<HEAD_HIT2)||hitTrack(m);
 let hit=false;
 for(const m of moves){
  const p=m.p;
  if(m.crash){p.alive=false;p.steer=null;hit=true;detonate(m.bx,m.by,p.color);}
  else{addTrack(m);appendTrail(p,m.bx,m.by);p.x=m.bx;p.y=m.by;p.heading=m.heading;p.distance=m.distance;}
 }
 if(hit){
  crashSound();const alive=riders.filter(p=>p.alive);$('#live-count').textContent=tr('{count} EN PISTA',{count:alive.length});controls();
  if(alive.length<=1)end(alive);
 }
}
function advance(t){
 if(t-simAt>125)simAt=t-125;
 while(mode==='race'&&simAt+FRAME_STEP<=t){simAt+=FRAME_STEP;raceStep(simAt,FRAME_STEP);}
}
function resetSeriesScreen(){
 clearTimeout(seriesMenuTimer);seriesMenuTimer=undefined;
 seriesFinished=false;
 $('#finish-actions').hidden=true;$('#setup').disabled=true;
 $('#finish').classList.remove('series-won');
 $('#rematch-status').hidden=true;
}
function end(leaders,onlineWins,seriesChampionId=null){
 if(mode==='end')return;
 setMode('end');controls();questionVisible(false);$('#callout').hidden=true;
 const win=leaders.length===1?leaders[0]:null,d=$('#finish');
 const now=performance.now();
 replay3d?.capture(now,riders,true);
 const replayCut=replay3d?.cut(now,impacts);
 if(replayCut)replayCut.limits=[W-1,H-1];
 const lastImpact=impacts.at(-1),showAfter=Math.max(lessMotion?40:510,lastImpact?lastImpact.at+(lessMotion?350:IMPACT_MS)-now:0),showAt=now+showAfter;
 const fanfareWait=()=>Math.max(.03,(showAt-performance.now())/1000+.01);
 if(!online?.active&&win)localWins[win.id]=(localWins[win.id]||0)+1;
 const scores=online?.active?(onlineWins||[]):localWins;
 if(online?.active)online.ownWins=scores[online.me]||0;
 updateSeriesTallies();
 const champion=online?.active?(seriesChampionId==null?null:riders[seriesChampionId]):win&&scores[win.id]>=SERIES_WINS?win:null;
 seriesFinished=!!champion;
 const autoReturn=seriesFinished&&(online?.active||!roundSolo);
 const canReturnManually=seriesFinished&&!autoReturn;
 $('#finish-actions').hidden=!canReturnManually;$('#setup').disabled=!canReturnManually;
 d.classList.toggle('series-won',seriesFinished);
 d.style.setProperty('--champ',(champion||win)?.color||'#69fce9');
 if(canReturnManually)$('#setup').textContent=tr('VOLVER AL MENÚ');
 $('#rematch-status').hidden=true;
 $('#resultTag').textContent=champion?tr('CAMPEÓN DE LA SERIE'):win?tr('CAMPEÓN DE LA ARENA'):tr('EMPATE EN LA ARENA');
 $('#winner').textContent=champion?champion.name:win?win.name:tr('¡Empate!');
 $('#resultDetail').textContent=champion?tr('¡Tres victorias! La serie ha terminado.'):win?(riders.filter(p=>p.alive).length===1?tr('Última moto en pie.'):tr('Tiempo cumplido. Más duelos acertados entre quienes siguieron en pista.')):(leaders.length?tr('{name} terminan igualados.',{name:new Intl.ListFormat(mfLanguage).format(leaders.map(p=>p.name))}):tr('Las últimas motos chocaron a la vez.'));
 $('#summary').replaceChildren(...riders.map(p=>{const s=document.createElement('span');s.textContent=p.name+': '+tr(p.correct===1?'{count} acierto':'{count} aciertos',{count:p.correct});s.style.color=p.color;return s;}));
 $('#match-scores').replaceChildren(...riders.map(p=>{
  const card=document.createElement('div'),label=document.createElement('span'),mark=document.createElement('strong'),count=scores[p.id]||0;
  label.textContent=p.name;mark.textContent=count;
  mark.setAttribute('aria-label',tr(count===1?'{count} victoria':'{count} victorias',{count}));
  card.style.color=p.color;card.append(label,mark);return card;
 }));
 const art=$('.finish-art');art.innerHTML='';for(let i=0;i<(champion?125:70)&&!lessMotion;i++){const p=document.createElement('i');p.style.cssText='--x:'+((Math.random()-.5)*140)+'vw;--y:'+((Math.random()-.4)*130)+'vh;--r:'+(Math.random()*1100-550)+'deg;--lag:'+(Math.random()*(champion?2.45:.38))+'s;--d:'+(champion?(3.2+Math.random()*2.9):(1.45+Math.random()*1.55))+'s;--c:'+(i%3===0?(win?.color||'#69fce9'):colors[i%4]);art.append(p);}
 if(!muted&&audio){
  const play=champion?'seriesVictory':'victory',prepare=champion?'prepareSeriesVictory':'prepareVictory';
  const fallback=()=>{
   const start=audio.currentTime+fanfareWait();
   const notes=champion?[72,67,75,77,75,79,84]:[60,64,67,72,76,79,84];
   for(const [i,note] of notes.entries())tone(note,champion&&i===6?.9:.52,start+i*(champion?.18:.09),.11,'triangle');
  };
  if(!win&&!champion){fallback();}
  else if(!gameFx?.[play]?.(fanfareWait())){
   const flight=gameFx?.[prepare]?.();
   if(!flight)fallback();
   else Promise.race([flight,new Promise(resolve=>setTimeout(resolve,950))]).then(()=>{
    if(mode==='end'&&!muted&&!gameFx?.[play]?.(fanfareWait()))fallback();
   });
  }
 }
 setTimeout(()=>{
  if(mode!=='end'||d.open)return;
  d.showModal();
  if(replayCut){
   $('#rp-label').textContent=tr('REPETICIÓN 3D');
   replay3d.show($('#rp-round'),replayCut);
  }
  if(autoReturn)seriesMenuTimer=setTimeout(()=>{
   if(mode!=='end'||!seriesFinished)return;
   leaveResults(); // Restores the previous local player count before saving.
   clearPlayerNames();registration();
  },RESULT_SCREEN_MS);
  else if(!seriesFinished)seriesMenuTimer=setTimeout(()=>{
   if(mode!=='end'||seriesFinished||!d.open)return;
   if(online?.active)online.nextRound();else start(true);
  },RESULT_SCREEN_MS);
 },showAfter);
}
const star=Array.from({length:92},()=>[Math.random(),Math.random(),.05+Math.random()*.1,Math.random()]);
function resize(){
 const px=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(canvas.clientWidth*px)),h=Math.max(1,Math.round(canvas.clientHeight*px));
 for(const layer of [canvas,trailsCanvas])if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;}
}
new ResizeObserver(resize).observe(canvas);
function positionTrailMask(){
 const challenge=$('#challenge');
 if(challenge.hidden)return;
 const item=challenge.querySelector('#staff:not([hidden]),.math-statement:not([hidden])');
 if(!item)return;
 const content=item.getBoundingClientRect(),layer=trailsCanvas.getBoundingClientRect();
 if(!content.width||!content.height||!layer.width||!layer.height)return;
 const style=trailsCanvas.style,sx=trailsCanvas.clientWidth/layer.width,sy=trailsCanvas.clientHeight/layer.height;
 style.setProperty('--quiz-mask-x',(content.left-layer.left+content.width/2)*sx+'px');
 style.setProperty('--quiz-mask-y',(content.top-layer.top+content.height/2)*sy+'px');
 style.setProperty('--quiz-mask-rx',Math.max(28,content.width*sx*.64+13)+'px');
 style.setProperty('--quiz-mask-ry',Math.max(22,content.height*sy*.75+10)+'px');
}
const trailMaskResize=new ResizeObserver(positionTrailMask);
[trailsCanvas,$('#staff'),$('#math-statement')].forEach(e=>trailMaskResize.observe(e));

function trace(path,x,y){ctx.beginPath();for(let i=0;i<path.length;i++)i===0?ctx.moveTo(path[i][0]+.5,path[i][1]+.5):ctx.lineTo(path[i][0]+.5,path[i][1]+.5);if(x!=null)ctx.lineTo(x+.5,y+.5);}
function floor(ctx){
 const bg=ctx.createRadialGradient(W*.5,H*.47,1,W*.5,H*.52,W*.55);bg.addColorStop(0,'#19233f');bg.addColorStop(.42,'#0e1630');bg.addColorStop(1,'#060b1e');
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='#25395f66';ctx.lineWidth=.035;ctx.beginPath();
 for(let x=0;x<=W;x+=1){ctx.moveTo(x,0);ctx.lineTo(x,H);}
 for(let y=0;y<=H;y+=1){ctx.moveTo(0,y);ctx.lineTo(W,y);}ctx.stroke();
 ctx.strokeStyle='#44659c6b';ctx.lineWidth=.065;ctx.beginPath();
 for(let x=0;x<=W;x+=8){ctx.moveTo(x,0);ctx.lineTo(x,H);}
 for(let y=0;y<=H;y+=5){ctx.moveTo(0,y);ctx.lineTo(W,y);}ctx.stroke();
 ctx.strokeStyle='#81b5ff92';ctx.lineWidth=.13;ctx.strokeRect(.14,.14,W-.28,H-.28);
 ctx.strokeStyle='#63eafdcb';ctx.lineWidth=.18;ctx.beginPath();
 for(const [x,y,dx,dy] of [[.5,.5,1,1],[W-.5,.5,-1,1],[.5,H-.5,1,-1],[W-.5,H-.5,-1,-1]]){ctx.moveTo(x,y+dy*1.1);ctx.lineTo(x,y);ctx.lineTo(x+dx*2.35,y);}ctx.stroke();
}
function paintFloor(time){
 const key=[W,H,canvas.width,canvas.height].join(':');
 if(key!==backdropKey){backdropKey=key;background.width=canvas.width;background.height=canvas.height;bgCtx.setTransform(background.width/W,0,0,background.height/H,0,0);floor(bgCtx);}
 ctx.clearRect(0,0,W,H);
 if(time<fxEnd){ctx.fillStyle='#ffcb6310';ctx.fillRect(0,0,W,H);}
}
function introTrails(time,bikes){
 const routes=[[[1,20],[8,20],[8,16],[15,16],[15,9],[18,9]],[[62,7],[56,7],[56,11],[49,11],[49,17],[46,17]],[[0,8],[6,8],[6,4],[12,4],[12,1]],[[63,22],[55,22],[55,25],[50,25],[50,26]]];
 routes.forEach((v,i)=>{const a=lessMotion?1:.88+.12*Math.sin(time/750+i);ctx.globalAlpha=a;renderRider({trail:v,x:v.at(-1)[0],y:v.at(-1)[1],color:colors[i],alive:true,d:[3,1,0,2][i],speedPct:0},time,bikes);});ctx.globalAlpha=1;
}
function renderRider(p,t,bikes){
 const a=ctx.globalAlpha;const [px,py]=mode==='race'&&p.alive?positionAt(p,t):[p.x,p.y];
 if(!bikes){trace(p.trail,p.alive?px:null,py);ctx.lineCap='round';ctx.lineJoin='round';
 if(!p.alive)ctx.globalAlpha=a*.49;
 ctx.strokeStyle=p.color+'25';ctx.lineWidth=1.37;ctx.stroke();
 ctx.strokeStyle=p.color+'5a';ctx.lineWidth=.81;ctx.stroke();
 ctx.strokeStyle=p.color;ctx.lineWidth=.32;ctx.stroke();
 ctx.strokeStyle='#f0feffba';ctx.lineWidth=.095;ctx.stroke();ctx.globalAlpha=a;return;}
 if(!p.alive)return;
 ctx.save();ctx.translate(px+.5,py+.5);const [dx,dy]=dir[p.d];ctx.rotate(p.heading??Math.atan2(dy,dx));
 ctx.fillStyle=p.color+'4c';ctx.beginPath();ctx.arc(0,0,.91,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=p.color;ctx.beginPath();ctx.moveTo(-.77,-.55);ctx.lineTo(.18,-.43);ctx.lineTo(.85,0);ctx.lineTo(.18,.43);ctx.lineTo(-.77,.55);ctx.lineTo(-.48,0);ctx.closePath();ctx.fill();
 ctx.fillStyle='#102040';ctx.beginPath();ctx.moveTo(-.37,-.26);ctx.lineTo(.15,-.2);ctx.lineTo(.54,0);ctx.lineTo(.15,.2);ctx.lineTo(-.37,.26);ctx.closePath();ctx.fill();
 ctx.fillStyle='#fff';ctx.fillRect(-.06,-.07,.56,.14);
 if(p.speedPct>0){
  const reach=2.1+(lessMotion?0:.18*Math.sin(t/45));ctx.fillStyle='#ffae57b0';ctx.beginPath();
  ctx.moveTo(-.52,-.54);ctx.lineTo(-reach,0);ctx.lineTo(-.52,.54);ctx.fill();
  ctx.fillStyle='#fff0b0';ctx.beginPath();ctx.moveTo(-.64,-.25);ctx.lineTo(-reach*.77,0);ctx.lineTo(-.64,.25);ctx.fill();
  ctx.strokeStyle='#ffbf73';ctx.lineWidth=.11;ctx.beginPath();ctx.arc(0,0,.83,0,Math.PI*2);ctx.stroke();
 }else if(t<p.creditUntil){
  ctx.strokeStyle=p.color;ctx.lineWidth=.105;ctx.beginPath();ctx.arc(0,0,1.02,0,Math.PI*2);ctx.stroke();
 }
 ctx.restore();
}
function renderSignals(t){
 if(mode!=='race')return;
 const sx=canvas.width/W,sy=canvas.height/H,ratio=Math.min(devicePixelRatio||1,2);
 ctx.save();ctx.setTransform(ratio,0,0,ratio,0,0);
 const maxX=canvas.width/ratio,maxY=canvas.height/ratio;
 const labels=[];
 for(const p of riders){
  if(!p.alive)continue;
  const boosted=p.speedPct>0,credit=p.creditUntil>t;if(!boosted&&!credit)continue;
  const [x,y]=positionAt(p,t),label=boosted?(credit?'✓ +':'» +')+p.speedPct+' %':tr('✓ ACIERTO');
  const base=(y+.5)*sy/ratio,lw=boosted?60:66,lx=Math.min(maxX-lw-3,Math.max(3,(x+.5)*sx/ratio-lw/2));
  let ly=base<30?base+14:base-28;
  if(labels.some(([a,b,w])=>Math.abs(ly-b)<18&&lx<a+w&&lx+lw>a))ly=base+14;
  ly=Math.min(maxY-21,Math.max(3,ly));labels.push([lx,ly,lw]);
  ctx.fillStyle=boosted?'#442316':'#0a1c2b';ctx.strokeStyle=boosted?'#ffc487':p.color;ctx.lineWidth=1;
  ctx.beginPath();ctx.roundRect(lx,ly,lw,17,5);ctx.fill();ctx.stroke();
  ctx.fillStyle=boosted?'#fff2d6':p.color;ctx.font='800 10px Neon Numerals, ui-monospace, monospace';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(label,lx+lw/2,ly+9);
 }
 ctx.restore();
}

function render(t,dt){
 // One beat moves the whole clipped arena scene together, independently of controls.
 const glow=musicPulseEnabled&&mode==='race'&&t>=arenaPulseAt&&!muted&&!lessMotion&&!document.hidden
  ?Math.round((music?.beat?.()||0)*1000)/1000:0;
 if(glow!==lastBeatGlow){arena.style.setProperty('--arena-beat',String(glow));lastBeatGlow=glow;}
 if(roundView==='split'&&mode!=='setup'){
  for(const p of riders)if(p.view)replay3d.paintLive(p.view,t,riders,[W-1,H-1],impacts,positionAt,mode,startAt,'',null,true,lessMotion,'',false,p.id===0?minimapCanvas:null,p.id,true);
  sparks.length=0;rings.length=0;impacts=impacts.filter(p=>t-p.at<IMPACT_MS);
  return;
 }
 if(!view3dCanvas.hidden){
  const showFloorQuiz=roundView!=='chase'&&mode==='race'&&!floorChallenge.hidden;
  const math=showFloorQuiz&&!floorMath.hidden?floorMath.textContent:'';
  const noteY=showFloorQuiz&&!floorStaff.hasAttribute('hidden')?Number(floorHead.getAttribute('cy')):null;
  const verdict=showFloorQuiz&&!floorVerdict.hidden?floorVerdict.textContent:'';
  replay3d.paintLive(view3dCanvas,t,riders,[W-1,H-1],impacts,positionAt,mode,startAt,math,noteY,roundView==='chase',lessMotion,verdict,floorVerdict.dataset.truth==='true',minimapCanvas,online?.active?online.me:0);
  sparks.length=0;rings.length=0;impacts=impacts.filter(p=>t-p.at<IMPACT_MS);
  return;
 }
 ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);paintFloor(t);
 ctx=trailsCtx;
 ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.clearRect(0,0,W,H);
 const starsGain=(question?.stage==='open'||question?.stage==='done')?.27:1;
 ctx.fillStyle='#b7d4ff';
 for(const [x,y,size,alpha] of star){ctx.globalAlpha=(.15+.36*alpha)*starsGain;ctx.fillRect(x*W,y*H,size,size);}
 ctx.globalAlpha=1;
 if(mode==='setup')introTrails(t,false);else for(const p of riders)renderRider(p,t,false);
 ctx=boardCtx;
 if(mode==='setup')introTrails(t,true);else for(const p of riders)renderRider(p,t,true);
 renderSignals(t);
 for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96**dt;p.vy*=.96**dt;p.life-=.045*dt;
 ctx.fillStyle=p.c;ctx.globalAlpha=Math.max(0,Math.min(p.life,1));ctx.fillRect(p.x+.5,p.y+.5,p.size,p.size);}sparks=sparks.filter(p=>p.life>0);ctx.globalAlpha=1;
 for(const r of rings){r.life-=.043*dt;ctx.globalAlpha=Math.max(0,r.life*.8);ctx.strokeStyle=r.c;ctx.lineWidth=.13;ctx.beginPath();ctx.arc(r.x+.5,r.y+.5,.4+(1-r.life)*(r.soft?1.9:4.2),0,Math.PI*2);ctx.stroke();}rings=rings.filter(r=>r.life>0);ctx.globalAlpha=1;
 renderImpacts(t);
 if(mode==='count'){
 const left=Math.ceil((startAt-t)/800),s=left>0?String(Math.min(3,left)):tr('¡YA!');
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 8px Neon Numerals, system-ui';ctx.lineWidth=.23;ctx.strokeStyle='#42edff';ctx.strokeText(s,W/2,H/2);ctx.fillStyle='#e7ffff';ctx.fillText(s,W/2,H/2);
 }
}
function frame(t){
 const dt=Math.max(.35,Math.min((t-last)/16.7,2.1));last=t;
 if(online?.active)online.frame(t);
 else if(mode==='count'&&t>=startAt){setMode('race');controls();}
 if(mode==='race'&&!online?.active){
 const seconds=Math.max(0,Math.ceil((endAt-t)/1000));
 const label='00:'+String(seconds).padStart(2,'0');if($('#clock').textContent!==label)$('#clock').textContent=label;
 if(t>=endAt){const remaining=riders.filter(p=>p.alive);const best=Math.max(...remaining.map(p=>p.correct));end(remaining.filter(p=>p.correct===best));}
 else{
 const q=question;
 if(q?.stage==='ready'&&t>=q.cueAt)reveal(q,t);
 else if(q?.stage==='open'){if(t>=q.closes)expireQuestion(q,t);else $('#progress').style.transform='scaleX('+((q.closes-t)/4200)+')';}
 else if(q?.stage==='done'&&t>=q.hide){question=null;questionVisible(false);}
 else if(!q&&t>=nextQuiz&&endAt-t>5300)drawQuestion(t);
 if(soloRunning()){
  const cpu=riders[1];
  window.MultiFastSolo.tick(cpu,t,question,roundDifficulty,{
   dir,snap:turnStyle==='snap',w:W,h:H,moveStep,angleDelta,speedOf,hitTrack,rivals:[riders[0]],
   turn:d=>steerOn(1,d,'cpu'),answer:value=>answer(1,value)
  });
 }
 advance(t);
 }
 }
 if(toastUntil&&t>toastUntil){toastUntil=0;$('#callout').hidden=true;}
 if(mode==='race')replay3d?.capture(t,riders);
 if(mode==='race')for(const p of riders){if(p.creditUntil&&t>=p.creditUntil){p.creditUntil=0;controls();}}
 music?.tick((audio?.currentTime||0)<Math.max(noteUntil,scaleUntil)||(quizMode==='ear'&&question?.stage==='ready'),mode==='count');
 render(t,dt);requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{
 if(online?.active){if(document.hidden)releaseSteering();return;}
 if(document.hidden&&mode==='race'){releaseSteering();mode='paused';hiddenAt=performance.now();controls();}
 else if(!document.hidden&&mode==='paused'){
 const dur=performance.now()-hiddenAt;endAt+=dur;nextQuiz+=dur;simAt+=dur;arenaPulseAt+=dur;riders.forEach(p=>{if(p.creditUntil)p.creditUntil+=dur;});
 if(question){if(question.stage==='open'){if(question.kind!=='ear'){question.closes+=dur;}else{question.stage='ready';question.cueAt=performance.now()+360;$('#staff').setAttribute('hidden','');$('#cue').textContent=tr('DUELO DE OÍDO');$('#question').textContent=tr('Prepárate para escuchar');}}else if(question.stage==='ready'){question.cueAt=performance.now()+360;}else if(question.hide)question.hide+=dur;}
 mode='race';controls();}
 syncMusic();
});
resize();requestAnimationFrame(frame);

document.addEventListener('mf-language-change',()=>{
 if(mode==='setup'){refreshOpponent();paintPlayMenuTitle();paintSettingsStart();refreshNotes();$('#practice').textContent=tr((audio?.currentTime||0)<scaleUntil?'♫ Sonando…':'♫ Escuchar las notas');}
 $('#mute').setAttribute('aria-label',tr(muted?'Activar sonido':'Silenciar sonido'));
 $('#mute span:last-child').textContent=tr(muted?'Activar sonido':'Silenciar sonido');
});
