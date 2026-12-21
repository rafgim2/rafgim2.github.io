import {NOTE_LIST,BASS_NOTE_LIST,trebleClef} from './notes.js';
import {initAudio,getAudioContext,playPianoNote,percussion,successCue,failureCue,magicFlightCue} from './piano.js?v=magic1';
import {victoryAudio} from './victory.js?v=party3';
import {question,notesFor,penalty,playerVerdict,reactionComplete,botReaction} from './rules.js?v=late1';
import {zh} from './zh.js?v=hand3';
import {en} from './en.js?v=hand3';
import {SERIES_TARGET,winsOf,isSeriesPoint,awardLocalRound,seriesEnded} from './series.js?v=three1';
const ROUND_TIME=57_000, STARTING_HAND=3, FINAL_TARGET=3;
const overtimeText={
 'Tiempo de partida':['Round timer','本局倒數'],
 'Modo eliminación':['Elimination mode','淘汰模式'],
 '⚠ ELIMINACIÓN · 3 aciertos o último en pie':['⚠ ELIMINATION · 3 correct taps or last player standing','⚠ 淘汰賽 · 答對 3 次或成為最後一人'],
 'Aciertos en la final':['Correct taps in the final','決賽答對次數'],
 '¡Tres aciertos!':['Three correct taps!','答對三次！'],
 'Todos eliminados':['Everyone was eliminated','所有玩家已淘汰'],
 'Fuera':['Eliminated','已淘汰'],
 'eliminado':['eliminated','出局'],
 'Eliminados':['Eliminated','已淘汰'],
 'Sin ganador':['No winner','無人獲勝'],
 'Nadie pulsó a tiempo':['Nobody tapped in time','沒有人及時按下'],
 'Último en pie':['Last player standing','最後留下的玩家'],
 'Carta falsa · nadie queda eliminado':['False card · nobody is eliminated','錯誤卡牌 · 無人淘汰'],
 'Se acabó el tiempo':['Time’s up','時間到'],
};
const $=id=>document.getElementById(id);
let wins=Array(8).fill(0);
const tracks={menu:$('audio-menu'),game:$('audio-game'),elimination:$('audio-elimination')};
const victory=victoryAudio($('audio-win'),getAudioContext);
const magicTrack=victoryAudio($('audio-magic'),getAudioContext);
const seriesVictory=victoryAudio($('audio-series'),getAudioContext);
const sr={en:{'Primero en ganar 3 partidas':'First to 3 wins','Siguiente partida':'Next game','Series ganada':'Series won','CAMPEÓN DE LA SERIE':'SERIES CHAMPION','Tres victorias':'Three wins','Esperando la siguiente partida':'Waiting for the next game','Victorias de la serie':'Series wins','La primera persona que gana 3 partidas se lleva la serie.':'First player to win 3 games takes the series.'},zh:{'Primero en ganar 3 partidas':'先贏 3 場者獲勝','Siguiente partida':'下一場','Series ganada':'贏得系列賽','CAMPEÓN DE LA SERIE':'系列賽冠軍','Tres victorias':'三場勝利','Esperando la siguiente partida':'等待下一場','Victorias de la serie':'系列賽勝場','La primera persona que gana 3 partidas se lleva la serie.':'率先贏得 3 場的玩家獲得系列賽冠軍。'}};
const activeVictory=()=>model?.seriesFinal?seriesVictory:victory;
const MAGIC_FLIGHT_MS=2350, FINAL_FANFARE_AT=1.12, SERIES_FANFARE_AT=.42; // audio cue points in seconds
let finalFlightActive=false,flightHasFinalMix=false,cancelFlightCue,confettiFrame=0,finalLanding=null;
function clearFlightCue(keepMix=false){
 if(!keepMix){magicTrack.stop();seriesVictory.stop();flightHasFinalMix=false;cancelAnimationFrame(confettiFrame);}
 cancelFlightCue?.();cancelFlightCue=null;
}
function endMagicFocus(keepMix=false){
 finalFlightActive=false;delete $('board').dataset.magicFlight;clearFlightCue(keepMix);
}
function startMagicFocus(animate,grand=false,player){
 finalFlightActive=true;
 if(animate)$('board').dataset.magicFlight='true';
 aud();
 if(grand){
  fillCelebration($('pile-art'));
  const crown=()=>{
   $('board').classList.add('series-finale');
   if(model?.phase==='finishing')$('stageLabel').textContent=t('CAMPEÓN DE LA SERIE')+' · '+(player?.name||'');
  };
  if(sound&&unlocked){
   flightHasFinalMix=true;seriesVictory.play();
   syncConfetti(seriesVictory,SERIES_FANFARE_AT,780,crown);
  }else{
   crown();startConfetti();
  }
  return;
 }
 if(sound&&unlocked){
  if(animate){
   fillCelebration($('pile-art')); // Prepare off-cue, so the first frame only has to reveal it.
   flightHasFinalMix=true;magicTrack.play();syncConfetti(magicTrack,FINAL_FANFARE_AT-.023,MAGIC_FLIGHT_MS+280);
  }
  else cancelFlightCue=magicFlightCue(.55);
 }
}
for(const [k,a] of Object.entries(tracks)){a.loop=true;a.preload='auto';a.volume=k==='menu'?.47:.38}
let lang='es';try{const saved=localStorage.getItem('mazo-flash-language');if(['es','en','zh'].includes(saved))lang=saved;}catch{}
let view='menu', sound=true, unlocked=false, winnerAnnounced=false, model=null, timeout=0, botTimer=0, frame=0, ticket=0;
let eliminationTrackFailed=false;
function fallbackEliminationMusic(){
 if(eliminationTrackFailed)return;
 eliminationTrackFailed=true;
 aud();
}
tracks.elimination.addEventListener('error',fallbackEliminationMusic);
const original=new Map(), optionLabels={tables:'Multiplicaciones',arithmetic:'Sumas y restas',music:'Notas musicales'};
const t=s=>overtimeText[s]?.[lang==='en'?0:lang==='zh'?1:-1]||sr[lang]?.[s]||(lang==='zh'?zh[s]:lang==='en'?en[s]:null)||s;
const nameFor=i=>t('Jugador')+' '+(i+1);
function displayOnlinePlayers(r){return r.players.map((p,i)=>({...p,name:nameFor(i)}));}
function showEliminated(people,noWinner){
 if(noWinner){set('feedback','Todos eliminados');return;}
 $('feedback').textContent=people.length===1?people[0].name+' · '+t('eliminado'):t('Eliminados')+' · '+people.map(p=>p.name).join(', ');
}
const pitches={treble:['do','re','mi','fa','sol'],bass:['bdo3','bre3','bmi3','bfa3','bsol3']};
const settings=()=>Object.fromEntries(new FormData($('form')));
const botLabels={easy:'Fácil',normal:'Normal',boss:'Jefe del Mazo · Difícil'};
const soloBot=o=>o.playType!=='online'&&o.players==='1'&&o.soloStyle==='bot';
const allowed=()=>{const o=settings();return o.mode!=='music'||o.level!=='chromatic'||pitches[o.clef].length===5};
const ear=o=>o.mode==='music'&&o.musicMode==='ear';
let alarmTimer=0;
const alarmTones=new Set();
function canSoundAlarm(){return unlocked&&sound&&view==='play'&&model?.elimination&&model.phase!=='end'&&!winnerAnnounced&&!finalFlightActive&&!ear(model.o);}
function playAlarmPair(){
 if(!canSoundAlarm()||document.hidden)return;
 try{
  const c=getAudioContext();
  if(!c||c.state!=='running')return;
  for(const [delay,hz] of [[0,690],[.165,535]]){
   const tone=c.createOscillator(),gain=c.createGain(),start=c.currentTime+delay+.007;
   tone.type='triangle';tone.frequency.value=hz;
   gain.gain.setValueAtTime(.0001,start);
   gain.gain.exponentialRampToValueAtTime(.058,start+.012);
   gain.gain.exponentialRampToValueAtTime(.0001,start+.102);
   tone.connect(gain);gain.connect(c.destination);
   alarmTones.add(tone);
   tone.onended=()=>{alarmTones.delete(tone);tone.disconnect();gain.disconnect();};
   tone.start(start);tone.stop(start+.105);
  }
 }catch{}
}
function syncEliminationAlarm(){
 if(!canSoundAlarm()){
  if(alarmTimer){clearInterval(alarmTimer);alarmTimer=0;}
  for(const tone of alarmTones){try{tone.stop();}catch{}}
  return;
 }
 if(!alarmTimer){playAlarmPair();alarmTimer=setInterval(playAlarmPair,4440);}
}
function aud(){
 let selected=null;
 if(unlocked&&sound){
  if(view==='menu'||view==='config'||view==='online')selected='menu';
  else if(view==='play'&&model&&!winnerAnnounced&&!finalFlightActive&&!ear(model.o)){
   selected=model.elimination&&!eliminationTrackFailed?'elimination':'game';
  }
 }
 for(const [k,a] of Object.entries(tracks)){
  if(k!==selected&&(!a.paused||a.currentTime>0)){a.pause();a.currentTime=0;}
 }
 const next=tracks[selected];
 if(next?.paused&&!next.ended)next.play().catch(error=>{
  // A deliberate pause or blocked autoplay is not a missing or unplayable file.
  if(selected==='elimination'&&(next.error||error?.name==='NotSupportedError'))fallbackEliminationMusic();
 });
 syncEliminationAlarm();
 $('sound').setAttribute('aria-pressed',String(sound));$('sound').setAttribute('aria-label',t(sound?'Silenciar':'Activar sonido'));
 $('sound').innerHTML='♫ <span>'+t(sound?'Sonido':'En silencio')+'</span>';
}
function unlock(){if(!unlocked){unlocked=true;initAudio();victory.prepare();magicTrack.prepare();seriesVictory.prepare();aud();}}
document.addEventListener('pointerdown',unlock,{once:true,capture:true});
document.addEventListener('keydown',unlock,{once:true,capture:true});
const set=(id,s)=>$(id).textContent=t(s);
function swap(v){
 if(v!=='result'){clearWinnerCue();if(finalFlightActive)endMagicFocus();}
 view=v;
 $('play').dataset.result=String(v==='result');
 for(const k of ['menu','config','online','play','result'])$(k).hidden=k!==v&&!(k==='play'&&v==='result');
 $('lanes').hidden=v==='result';$('ruleLine').hidden=v==='result';
 $('board').classList.toggle('finished',v==='result');
 if(v!=='result'){$('board').classList.remove('celebrate','party-live','confetti-live','series-finale');$('winner-confetti').replaceChildren();$('board').style.removeProperty('--finished-center');}
 $('language').hidden=v==='play'||v==='result';aud();
}
function noteName(n,o){
 const hi=n.id==='do5'||n.id==='bdo4';
 const ny=n.word.replace(/[⁴⁵]/g,'');
 const a={DO:'C',RE:'D',MI:'E',FA:'F',SOL:'G',LA:'A',SI:'B'};
 const s=o.notation==='american'?ny.replace(/SOL|DO|RE|MI|FA|LA|SI/,x=>a[x]):ny[0]+ny.slice(1).toLowerCase();
 return hi?s+(o.notation==='american'?(o.clef==='bass'?'4':'5'):(lang==='zh'?'（高）':lang==='en'?' high':' agudo')):s;
}
function staff(n,o){
 const bass=o.clef==='bass',x=166,y=n.y;
 const lines=(bass?[59,83,107,131,155]:[22,46,70,94,118]).map(a=>'<path d="M17 '+a+' H230"/>').join('');
 const ledger=bass&&y===35?35:!bass&&y>=142?142:null;
 const b='<path d="M30 122 Q70 97 70 72 C70 51 35 50 32 71 Q30 84 41 82 Q49 80 46 72 Q44 67 38 71 M78 72 h2 M78 94 h2" fill="none" stroke="currentColor" stroke-width="5"/>';
 return '<svg viewBox="0 0 245 170" role="img" aria-label="'+t(bass?'Pentagrama en clave de fa':'Pentagrama en clave de sol')+'"><g stroke="currentColor" stroke-width="2.6">'+lines+
 (ledger===null?'':'<path d="M142 '+ledger+' H191"/>')+'</g>'+(bass?b:trebleClef.replace('#182e50','currentColor'))+
 '<ellipse cx="'+x+'" cy="'+y+'" rx="12" ry="8" fill="currentColor" transform="rotate(-16 '+x+' '+y+')"/><path d="M'+(y<(bass?107:70)?x-10:x+10)+' '+y+' v'+(y<(bass?107:70)?37:-37)+'" stroke="currentColor" stroke-width="2.7"/>'+
 (n.acc?'<text x="128" y="'+(y+8)+'" font-size="29" fill="currentColor">'+(n.acc==='sharp'?'♯':'♭')+'</text>':'')+'</svg>';
}
function addButton(to,label,fn,pressed){const b=document.createElement('button');b.type='button';b.textContent=label;if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));b.onclick=fn;to.append(b);}
function configChanged(){
 const o=settings();
 $('tableOptions').hidden=o.mode!=='tables';$('limitOptions').hidden=o.mode!=='arithmetic';$('musicOptions').hidden=o.mode!=='music';
 $('cardOptions').hidden=!ear(o);$('chromatic').hidden=o.level!=='chromatic';
 $('summary').textContent=t(optionLabels[o.mode])+' · '+(soloBot(o)?t('Contra el ordenador'):o.players+' '+t(o.players==='1'?'jugador':'jugadores'));
 $('solo-style').hidden=o.playType==='online'||o.players!=='1';$('cpu-level').hidden=!soloBot(o);
 const available=o.clef==='bass'?BASS_NOTE_LIST:NOTE_LIST;
 const np=pitches[o.clef];
 $('pitchChoices').replaceChildren();$('practice').replaceChildren();
 if(o.mode==='music'){
  if(o.level==='chromatic'){
   for(const n of available)addButton($('pitchChoices'),noteName(n,o),()=>{
    const i=np.indexOf(n.id);
    if(i>=0)np.splice(i,1);
    else{const enh=np.findIndex(id=>available.find(m=>m.id===id).midi===n.midi);if(enh>=0)np.splice(enh,1,n.id);else if(np.length<5)np.push(n.id);}
    configChanged();
   },np.includes(n.id));
   $('pitchCount').textContent=np.length+' / 5 '+t('sonidos elegidos');
  }
  for(const n of notesFor({...o,pitches:np}))addButton($('practice'),noteName(n,o),()=>{
   const a=tracks.menu, v=a.volume;a.volume=.08;initAudio();playPianoNote(n.id);
   setTimeout(()=>{a.volume=v===.08?.50:v},1350);
  });
 }
 $('config-players').hidden=o.playType==='online';set('config-start',o.playType==='online'?'Jugar online':'Jugar en esta pantalla');$('config-start').disabled=!allowed();
}
let roundClock=0;
const activeSeats=m=>m.players.map((p,i)=>p.out?-1:i).filter(i=>i>=0);
function paintClock(m){
 const play=$('play'), clock=$('clock'), notice=$('elimination-alert');
 clock.hidden=!m.endsAt;
 const left=Math.max(0,Math.ceil((m.endsAt-performance.now())/1000));
 const display=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
 if(m.endsAt&&clock.textContent!==display)clock.textContent=display;
 play.dataset.urgent=String(left<=15);play.dataset.elimination=String(!!m.elimination);
 if(m.elimination&&notice.hidden)notice.textContent=t('⚠ ELIMINACIÓN · 3 aciertos o último en pie');
 notice.hidden=!m.elimination;
}
function tickClock(m){
 if(model!==m||m.phase==='end'||m.phase==='finishing')return;
 if(!m.net&&performance.now()>=m.endsAt)enterElimination(m);
 paintClock(m);
}
function enterElimination(m,kick=true){
 if(m.elimination||m.phase==='finishing'||m.phase==='end')return;
 if(m.players.length===1){
  if(m.phase==='react'){m.practiceDone=true;resolve();return;}
  set('feedback','Se acabó el tiempo');end(0);return;
 }
 m.elimination=true;paintClock(m);m.players.forEach(p=>renderFinalTally(p,true));aud();
 if(m.phase==='ready'&&kick)later(deal,220);
}
function stop(){clearInterval(roundClock);finalLanding=null;endMagicFocus();clearWinnerCue();$('winner-confetti').replaceChildren();document.querySelectorAll('.fly-card,.turn-pass').forEach(e=>e.remove());ticket++;clearTimeout(timeout);clearTimeout(botTimer);cancelAnimationFrame(frame);model=null;}
function later(f,ms){const id=ticket;clearTimeout(timeout);timeout=setTimeout(()=>{if(id===ticket&&model)f()},ms);}
function menu(){closeOnline();stop();configChanged();swap('menu');$('start').focus({preventScroll:true});}
function labels(){
 document.documentElement.lang=lang==='zh'?'zh-TW':lang;document.title='Mazo Flash · '+(lang==='en'?'Tap if it’s true':lang==='zh'?'正確就按':'Pulsa si es verdad');
 const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let n;while(n=walk.nextNode()){const v=n.textContent.trim();if(!v)continue;if(n.parentElement?.dataset.dynamicLabel==='true')continue;if(!original.has(n)&&(zh[v]||en[v]||sr.en[v]))original.set(n,{v,raw:n.textContent});if(original.has(n)){const x=original.get(n);n.textContent=x.raw.replace(x.v,t(x.v));}}
 $('language').value=lang;
 for(const [id,key] of [['language','Idioma'],['home','Volver al menú'],['full','Pantalla completa'],['clock','Tiempo de partida']])$(id).setAttribute('aria-label',t(key));
 if(view==='online')showLobby(onlineRoom);
 configChanged();aud();
}
function begin(keep=false){
 closeOnline();$('again').hidden=false;$('again').disabled=false;set('again','Volver a jugar');
 if(keep!==true)wins.fill(0);else if(wins.some(x=>winsOf(x)===SERIES_TARGET))return;
 if(!allowed()){swap('config');return;}
 stop();const o=settings();o.pitches=[...pitches[o.clef]];
 initAudio();
 const players=Array.from({length:Number(o.players)},(_,i)=>({name:nameFor(i),hand:STARTING_HAND,ok:0,wrong:0,late:0,button:null}));
 if(soloBot(o))players.push({name:t(o.cpuLevel==='boss'?'Jefe del Mazo':'Ordenador'),hand:STARTING_HAND,ok:0,wrong:0,late:0,button:null,bot:true});
 model={o,players,seriesTarget:players.length>1?SERIES_TARGET:1,pile:0,turn:0,endsAt:performance.now()+ROUND_TIME,phase:'wait',prev:'',q:null,responses:[],round:0,deck:[],limit:o.pace==='easy'?2550:o.pace==='fast'?1250:1750};
 $('play-mode').textContent=t(optionLabels[o.mode])+(players.length>1?' · '+t('Primero en ganar 3 partidas'):'');
 $('lanes').style.setProperty('--players',players.length);$('lanes').dataset.many=String(players.length>4);$('lanes').replaceChildren();
 players.forEach((p,i)=>{
  const b=document.createElement('button');b.type='button';b.className='pad';b.innerHTML='<span class="turn-chip" hidden></span><span class="pad-title"><span class="name"></span><span class="series-tally" hidden><span aria-hidden="true">🏆 </span><b></b></span><span class="final-tally" hidden><b>0</b><span>/3</span></span></span><span class="hand-row"><span class="hand-stack" aria-hidden="true"></span><span class="hand"></span></span><small></small><strong class="last-card" hidden></strong><strong class="pill-verdict" hidden></strong>';
  b.querySelector('.name').textContent=p.name;
  b.dataset.bot=String(!!p.bot);
  if(!p.bot){b.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();press(i)});
  b.addEventListener('click',e=>{if(e.detail===0)press(i)});} 
  $('lanes').appendChild(b);p.button=b;
 });
 set('ruleLine',soloBot(o)?'Pulsa si es verdad · Tu rival es el ordenador · Espacio o 1':players.length===1?'Pulsa si es verdad · Deja pasar si es falso · Espacio o 1':'Pulsa tu zona si es verdad · Si es falso, no pulses · Teclas 1 a 8');
 swap('play'); $('play').focus({preventScroll:true}); window.scrollTo(0,0); paintClock(model);const current=model;roundClock=setInterval(()=>tickClock(current),125);ready(420);
}
function renderLayers(art,count,cap){
 const depth=Math.min(count,cap);
 art.dataset.empty=String(count===0);
 if(art.childElementCount===depth)return;
 while(art.childElementCount>depth)art.lastElementChild.remove();
 while(art.childElementCount<depth){
  const i=art.childElementCount, layer=document.createElement('i');
  layer.style.setProperty('--level',String(i));
  layer.style.setProperty('--tilt',((i%3-1)*3)+'deg');
  layer.style.setProperty('--offset',((i%3-1)*2)+'px');
  art.append(layer);
 }
}
function renderPile(count){
 $('pile-total').textContent=String(count);
 $('pile-units').textContent=t(count===1?'carta':'cartas');
 $('pile').dataset.empty=String(count===0);
 renderLayers($('pile-art'),count,10);
}
function renderSeriesTally(p,count){
 const badge=p.button.querySelector('.series-tally');
 const enabled=model.seriesTarget===SERIES_TARGET;
 badge.hidden=!enabled;
 if(enabled){
  const n=winsOf(count);
  badge.querySelector('b').textContent=n+'/'+SERIES_TARGET;
  badge.setAttribute('aria-label',t('Victorias de la serie')+': '+n+'/'+SERIES_TARGET);
  badge.dataset.matchPoint=String(isSeriesPoint(n));
 }
}
function renderFinalTally(p,visible){
 const tally=p.button.querySelector('.final-tally');
 tally.hidden=!visible;
 if(!visible)return;
 const value=Number(p.finalHits)||0;
 const label=t('Aciertos en la final')+': '+value+'/'+FINAL_TARGET;
 if(tally.getAttribute('aria-label')!==label){
  tally.setAttribute('aria-label',label);
  tally.querySelector('b').textContent=value;
 }
}
function nextEligibleAfterOut(m){
 if(!m.players[m.turn]?.out)return;
 for(let shift=1;shift<=m.players.length;shift++){
  const i=(m.turn+shift)%m.players.length;
  if(!m.players[i].out){m.turn=i;return;}
 }
}
function renderHand(player){
 const {button,hand}=player;
 button.querySelector('.hand').textContent=hand+' '+t(hand===1?'carta':'cartas');
 renderLayers(button.querySelector('.hand-stack'),hand,8);
 const last=button.querySelector('.last-card');
 last.textContent=t('¡Última carta!');
 last.hidden=hand!==1||player.out;
}
function showDealer(players,next,played,phase){
 const taking=phase==='ready'||phase==='feedback';
 const actor=taking?next:played;
 const badge=$('deal-status');
 badge.dataset.mode=taking?'turn':'dealt';
 const playedLast=!taking&&actor?.hand===0;
 const label=actor?t(playedLast?'Última carta de':phase==='ready'?'Turno de':phase==='feedback'?'Siguiente turno:':'Carta de')+' '+actor.name:'';
 const line=label+(actor?.hand===1?' · '+t('¡Última carta!'):'');
 if(badge.textContent!==line)badge.textContent=line;
 badge.dataset.last=String(playedLast||actor?.hand===1);
 const previous=players.find(p=>p.button.dataset.dealer==='turn');
 for(const p of players){
  p.button.dataset.dealer=p===next?'turn':p===played&&!taking?'dealt':'';
  const chip=p.button.querySelector('.turn-chip');
  chip.hidden=p!==next;
  if(!chip.hidden)chip.textContent=t(phase==='ready'?'Turno':'Siguiente');
 }
 if(next&&previous&&previous!==next)passTurn(previous,next);
}
function passTurn(from,to){
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate)return;
 const existing=document.querySelector('.turn-pass');if(existing)existing.remove();
 const a=from.button.getBoundingClientRect(),b=to.button.querySelector('.turn-chip').getBoundingClientRect();
 const x=a.left+a.width/2,y=a.top-(b.height/2+7);
 const dx=b.left+b.width/2-x,dy=b.top+b.height/2-y;
 const el=document.createElement('span');
 el.className='turn-pass';el.setAttribute('aria-hidden','true');el.textContent=dx<0?'‹':'›';
 el.style.left=(x-12)+'px';el.style.top=(y-12)+'px';document.body.append(el);
 const anim=el.animate([
  {transform:'translate(0,0) scale(.65)',opacity:.78},
  {transform:'translate('+(dx*.50)+'px,'+(dy*.5-24)+'px) scale(1)',opacity:1,offset:.49},
  {transform:'translate('+dx+'px,'+dy+'px) scale(.72)',opacity:0}
 ],{duration:330,easing:'ease-in-out',fill:'both'});
 anim.addEventListener('finish',()=>el.remove(),{once:true});
 anim.addEventListener('cancel',()=>el.remove(),{once:true});
}
function flyDeal(player,finale=false,grand=false){
 const canAnimate=player?.button&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&Element.prototype.animate;
 if(finale)startMagicFocus(!!canAnimate,grand,player);
 if(!canAnimate)return finale?550:0;
 const from=player.button.querySelector('.hand-stack').getBoundingClientRect();
 const to=$('pile-art').getBoundingClientRect();
 const x=from.left+from.width/2,y=from.top+from.height/2;
 const dx=to.left+to.width/2-x,dy=to.top+to.height*.57-y;
 const el=document.createElement('span');
 el.className='fly-card fly-deal'+(finale?' fly-finale':'');el.setAttribute('aria-hidden','true');el.textContent='ϟ';
 if(!finale){el.style.left=(x-22)+'px';el.style.top=(y-31)+'px';}
 document.body.append(el);
 if(finale){
  el.style.left=(x-el.offsetWidth/2)+'px';el.style.top=(y-el.offsetHeight/2)+'px';
 }
 const distance=Math.hypot(dx,dy);
 const duration=finale?MAGIC_FLIGHT_MS:Math.min(680,Math.max(540,Math.round(480+distance*.27)));
 const anim=el.animate(finale?[
  {transform:'translate(0,0) perspective(580px) rotateZ(-18deg) rotateY(-12deg) scale(.57)',opacity:1},
  {transform:'translate('+(dx*.22)+'px,'+(dy*.19-24)+'px) perspective(580px) rotateZ(35deg) rotateY(70deg) scale(1.15)',opacity:1,offset:.22},
  {transform:'translate('+(dx*.44)+'px,'+(dy*.44-45)+'px) perspective(580px) rotateZ(135deg) rotateY(188deg) scale(1.63)',opacity:1,offset:.46},
  {transform:'translate('+(dx*.64)+'px,'+(dy*.62-49)+'px) perspective(580px) rotateZ(241deg) rotateY(278deg) scale(1.69)',opacity:1,offset:.68},
  {transform:'translate('+(dx*.84)+'px,'+(dy*.84-28)+'px) perspective(580px) rotateZ(345deg) rotateY(357deg) scale(1.22)',opacity:1,offset:.86},
  {transform:'translate('+dx+'px,'+dy+'px) perspective(580px) rotateZ(450deg) rotateY(360deg) scale(.54)',opacity:.92}
 ]:[
  {transform:'translate(0,0) rotate(-13deg) scale(.71)',opacity:1},
  {transform:'translate('+(dx*.50)+'px,'+(dy*.48-15)+'px) rotate(10deg) scale(1)',opacity:1,offset:.56},
  {transform:'translate('+dx+'px,'+dy+'px) rotate(90deg) scale(.62)',opacity:.48}
 ],{duration,easing:finale?'linear':'cubic-bezier(.30,.64,.34,1)',fill:'both'});
 if(finale)finalLanding={anim,el};
 else anim.addEventListener('finish',()=>el.remove(),{once:true});
 anim.addEventListener('cancel',()=>el.remove(),{once:true});
 return duration;
}
function verdictLabel(verdict,first){
 return verdict==='out'?t('Fuera'):verdict==='correct'?t(first?'1.º · Acierto':'✓ Acierto'):verdict==='wrong'?t('× La carta era falsa'):verdict==='late'?t('◷ Llegaste tarde'):'';
}
function refresh(pen=[]){
 const m=model;
 renderPile(m.pile);
 const played=m.phase==='ready'?null:m.players[m.dealer];
 const next=played?.hand===0&&!m.elimination?null:m.players[m.turn];
 showDealer(m.players,next,played,m.phase);
 m.players.forEach((p,i)=>{
  const active=!m.elimination&&!p.out&&m.phase==='ready'&&m.turn===i&&m.o.draw==='manual';
  const can=!p.out&&!p.bot&&(active||(m.phase==='react'&&!m.responses.includes(i)));
  p.button.setAttribute('aria-disabled',String(!can));
  p.button.dataset.active=String(active);p.button.dataset.pressed=String((m.phase==='react'||m.phase==='feedback')&&m.responses.includes(i));p.button.dataset.state=pen.includes(i)?'penalty':'';
  renderHand(p);renderSeriesTally(p,wins[i]);renderFinalTally(p,m.elimination);
  p.button.dataset.out=String(!!p.out);
  const verdict=p.out?'out':m.knockout&&m.phase==='feedback'&&m.q?.truth&&!m.responses.includes(i)?'':playerVerdict(m.phase,m.q?.truth,m.responses,i,pen);
  const first=verdict==='correct'&&m.q?.truth&&m.responses[0]===i;
  p.button.dataset.first=String(first);
  p.button.dataset.verdict=verdict;const label=p.button.querySelector('.pill-verdict');label.hidden=!verdict;
  label.textContent=verdictLabel(verdict,first&&m.players.length>1);
  p.button.querySelector('small').textContent=p.out?'':pen.includes(i)?t('Recoge el montón'):p.bot?t(botLabels[m.o.cpuLevel]):active?t('Saca una carta'):!verdict&&m.responses.includes(i)?t('✓ Pulsado'):t('Tecla')+' '+(i+1);
 });
}
function ready(delay=350){
 const m=model;m.phase='ready';m.responses=[];m.q=null;
 const c=$('card');c.classList.remove('enter','miss-card');c.dataset.state='back';c.textContent='♫';$('feedback').textContent='';$('repeat').hidden=true;$('timebar').style.transform='scaleX(1)';
 set('stageLabel','Siguiente carta');refresh();
 if(m.elimination||m.o.draw==='auto')later(deal,delay);else if(m.players[m.turn].bot){set('feedback','El ordenador saca una carta…');later(deal,m.o.cpuLevel==='boss'?330:530);}else set('feedback','Toca tu zona para sacar la carta');
}
function promoteCard(){const c=$('card');c.classList.remove('enter');void c.offsetWidth;c.classList.add('enter');}
function deal(){
 const m=model;if(!m||m.phase!=='ready')return;
 if(performance.now()>=m.endsAt)enterElimination(m,false);
 if(m.phase!=='ready')return;
 m.knockout=!!m.elimination;m.outThisCard=[];
 const seats=activeSeats(m);
 m.dealer=m.turn;m.turn=seats[(seats.indexOf(m.turn)+1)%seats.length];
 const dealer=m.players[m.dealer];if(!m.knockout){dealer.hand--;m.pile++;}m.round++;
 if(!m.knockout&&m.players.length>1&&dealer.hand===0){
  m.phase='finishing';refresh();renderPile(m.pile-1);
  m.seriesFinal=isSeriesPoint(wins[m.dealer]);
  const flight=flyDeal(dealer,true,m.seriesFinal);
  finishAfterLanding(dealer,flight,false,()=>end(m.dealer),m.pile);return;
 }
 if(!m.deck.length){
  const block=ear(m.o)?[true,false,false,false,false]:[true,true,false,false];
  for(let i=block.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[block[i],block[j]]=[block[j],block[i]];}
  m.deck=block;
 }
 m.q=question(m.o,m.deck.pop(),m.prev);m.prev=m.q.key;m.phase='dealing';refresh();const c=$('card');c.dataset.state='';$('feedback').textContent='';
 set('stageLabel',ear(m.o)?'Escucha y observa':'¿Es verdad?');
 if(m.q.note){
  c.innerHTML=staff(m.q.note,m.o);
  if(!ear(m.o)||m.o.staff==='name'){
   const label=document.createElement('span');label.className='notename';label.textContent=noteName(ear(m.o)?m.q.note:m.q.answer,m.o);c.append(label);
  }
 }else c.textContent=m.q.a+' '+m.q.op+' '+m.q.b+' = '+m.q.rhs;
 promoteCard();flyDeal(m.players[m.dealer]);
 if(ear(m.o)&&sound)playPianoNote(m.q.answer.id);
 m.phase='react';m.deadline=performance.now()+m.limit;$('repeat').hidden=!ear(m.o);refresh();
 const timer=now=>{if(model!==m||m.phase!=='react')return;$('timebar').style.transform='scaleX('+Math.max(0,(m.deadline-now)/m.limit)+')';frame=requestAnimationFrame(timer);};
 frame=requestAnimationFrame(timer);later(resolve,m.limit);
 if(soloBot(m.o)&&!m.players[1].out){const wait=botReaction(m.o.cpuLevel,m.q.truth,m.limit);if(wait!==null)botTimer=setTimeout(()=>{if(model===m&&m.phase==='react')press(1,true);},wait);}
}
function press(i,byBot=false){
 const m=model;if(!m||!m.players[i]||m.players[i].out||!!m.players[i].bot!==byBot)return;
 if(m.phase==='ready'&&!m.elimination&&performance.now()<m.endsAt&&m.o.draw==='manual'&&m.turn===i){const b=m.players[i].button;b.classList.remove('tap-pop');void b.offsetWidth;b.classList.add('tap-pop');if(sound)percussion(false);deal();return;}
 if(m.phase!=='react'||m.responses.includes(i))return;
 if(performance.now()>=m.deadline){resolve();return;}
 const first=m.responses.length===0;
 m.responses.push(i);const b=m.players[i].button;b.classList.remove('tap-pop');void b.offsetWidth;b.classList.add('tap-pop');
 if(sound){if(!m.q.truth)failureCue();else if(first||m.knockout)successCue();else percussion(false);}
 if(m.knockout){
  const p=m.players[i];
  if(m.q.truth){
   p.finalHits=(p.finalHits||0)+1;p.ok++;
   refresh();
   if(p.finalHits>=FINAL_TARGET||activeSeats(m).every(seat=>m.responses.includes(seat)))resolve();
  }else{
   p.out=true;p.wrong++;(m.outThisCard??=[]).push(i);
   nextEligibleAfterOut(m);showEliminated(m.outThisCard.map(seat=>m.players[seat]),!activeSeats(m).length);
   refresh();
   if(activeSeats(m).length<=1)resolve();
  }
  return;
 }
 refresh();
 if(reactionComplete(m.q.truth,activeSeats(m).length,m.responses.length))resolve();
}
function throwCards(to,total){
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const rect=$('pile-art').getBoundingClientRect();
 const max=Math.min(total,6);
 for(const i of to){
  const dst=model.players[i].button.querySelector('.hand').getBoundingClientRect();
  for(let n=0;n<max;n++){
   const card=document.createElement('span');card.className='fly-card';card.setAttribute('aria-hidden','true');card.textContent='♪';
   Object.assign(card.style,{left:rect.x+rect.width/2-17+'px',top:rect.y+rect.height/2-24+'px'});
   document.body.appendChild(card);
   const dx=dst.x+dst.width/2-(rect.x+rect.width/2), dy=dst.y+dst.height/2-(rect.y+rect.height/2), spread=(n-(max-1)/2)*12;
   const anim=card.animate([
    {transform:'translate(0,0) rotate('+spread+'deg) scale(1.13)',opacity:0},
    {transform:'translate('+(dx*.50+spread)+'px,'+(dy*.31-22)+'px) rotate('+(27+spread)+'deg) scale(1)',opacity:1,offset:.46},
    {transform:'translate('+dx+'px,'+dy+'px) rotate('+(-12+spread/2)+'deg) scale(.38)',opacity:.15}
   ],{duration:480,delay:n*43,easing:'ease-in-out',fill:'both'});
   anim.addEventListener('finish',()=>card.remove(),{once:true});
  }
 }
}
function resolve(){
 const m=model;if(!m||m.phase!=='react')return;
 cancelAnimationFrame(frame);clearTimeout(timeout);clearTimeout(botTimer);m.phase='feedback';$('repeat').hidden=true;
 const q=m.q,p=m.players;
 if(m.knockout){
  $('card').dataset.state=q.truth?'good':'bad';
  let winner;
  if(q.truth){
   winner=m.responses.find(i=>(p[i].finalHits||0)>=FINAL_TARGET);
   if(winner===undefined&&!m.responses.length){
    const seats=activeSeats(m);for(const i of seats){p[i].out=true;p[i].late++;}
    m.noWinnerCause='silent';winner=null;set('feedback','Nadie pulsó a tiempo');
   }else set('feedback',winner===undefined?'✓ Era verdad':'¡Tres aciertos!');
  }else{
   const remaining=activeSeats(m);
   if(remaining.length===1)winner=remaining[0];
   else if(!remaining.length){m.noWinnerCause='false';winner=null;set('feedback','Todos eliminados');}
   else if(!m.outThisCard.length)set('feedback','Carta falsa · nadie queda eliminado');
  }
  refresh();
  later(winner===undefined?()=>ready():()=>end(winner),1250);
  return;
 }
 const got=penalty(q.truth,p.length,m.responses);
 if(sound&&!q.truth&&m.responses.length===0)successCue();
 for(let i=0;i<p.length;i++){
  const verdict=playerVerdict('feedback',q.truth,m.responses,i,got);
  if(verdict==='correct')p[i].ok++;else if(verdict==='late')p[i].late++;else p[i].wrong++;
 }
 $('card').dataset.state=q.truth?'good':'bad';
 if(got.length&&p.length>1){
  for(const i of got)p[i].hand+=m.pile;throwCards(got,m.pile);
  $('feedback').textContent=(q.truth?t('Era verdad: '):t('Era falso: '))+got.map(i=>p[i].name).join(', ')+' · +'+m.pile+' '+t(m.pile===1?'carta':'cartas');
  m.pile=0;
 }else if(p.length===1){const ok=m.responses.includes(0)===q.truth;set('feedback',ok?'✓ ¡Bien!':'× Esta no');if(!ok){$('card').classList.remove('miss-card');void $('card').offsetWidth;$('card').classList.add('miss-card');}}
 else set('feedback',q.truth?'✓ Era verdad':'✓ Era falso: nadie recoge');
 refresh(p.length>1?got:[]);
 if(m.practiceDone){set('feedback','Se acabó el tiempo');end(0);}else if(p.length===1&&p[0].hand===0)later(()=>finishAfterLanding(p[0],0,true,()=>end(0)),650);else later(()=>ready(),got.length?1250:1050);
}
function clearWinnerCue(){
 if(winnerAnnounced){winnerAnnounced=false;victory.stop();seriesVictory.stop();clearFlightCue();}
}
function cueWinner(){
 if(winnerAnnounced)return;
 winnerAnnounced=true;endMagicFocus(true);aud();
 if(!flightHasFinalMix){
  const track=activeVictory();
  if(unlocked&&sound){track.play();syncConfetti(track,.012,320);}
  else startConfetti();
 }
}
function showFinish(player,practice){
 const c=$('card');
 c.classList.remove('enter','miss-card');c.dataset.state='finisher';
 const headline=document.createElement('strong'),subline=document.createElement('span');
 headline.id='winner';
 headline.textContent=practice?t('¡Mazo completado!'):(lang==='zh'?player.name+' 獲勝！':lang==='en'?player.name+' wins!':'¡Gana '+player.name+'!');
 const grand=!!model?.seriesFinal;
 subline.textContent=grand?t('Tres victorias')+' · '+SERIES_TARGET+'/'+SERIES_TARGET:practice?player.name:t(model?.elimination?'Último en pie':'Se queda sin cartas');
 if(grand)set('stageLabel','CAMPEÓN DE LA SERIE');
 const orbit=document.createElement('span');
 orbit.className='party-orbit';orbit.setAttribute('aria-hidden','true');
 orbit.innerHTML='<span class="party-card"><b class="party-face party-front">ϟ</b><b class="party-face party-back">✦</b></span>';
 if(grand)orbit.innerHTML='<span class="series-trophy">🏆</span><span class="series-stars">✦ ✦ ✦</span>';
 c.replaceChildren(orbit,headline,subline);
 $('board').classList.toggle('series-finale',grand);
 $('board').classList.add('party-live');
}
function finishAfterLanding(player,flight,practice,done,pileTotal){
 model.phase='finishing';cancelAnimationFrame(frame);clearTimeout(botTimer);
 for(const p of model.players)p.button.setAttribute('aria-disabled','true');
 $('repeat').hidden=true;$('timebar').style.transform='scaleX(0)';
 $('feedback').textContent='';
 set('stageLabel',practice?'FIN DE LA PARTIDA':'¡Última carta!');
 const reveal=()=>{if(pileTotal!==undefined)renderPile(pileTotal);showFinish(player,practice);cueWinner();later(done,model.seriesFinal?2700:2000);};
 const landing=finalLanding;
 finalLanding=null;
 if(landing){
  const round=model;
  let settled=false;
  const land=()=>{
   if(settled)return;
   settled=true;
   if(model===round&&model.phase==='finishing')reveal();
   landing.el.remove();
  };
  landing.anim.addEventListener('finish',land,{once:true});
  later(land,flight+120); // Backup for a throttled browser tab.
 }else if(flight>0)later(reveal,flight);else reveal();
}
function syncConfetti(track,offset,fallbackMs,accompany){
 if($('board').classList.contains('confetti-live'))return;
 cancelAnimationFrame(confettiFrame);
 const deadline=performance.now()+fallbackMs;
 const tick=now=>{
  if(track.elapsed()>=offset||now>=deadline){accompany?.();startConfetti();}
  else confettiFrame=requestAnimationFrame(tick);
 };
 confettiFrame=requestAnimationFrame(tick);
}
function startConfetti(){
 cancelAnimationFrame(confettiFrame);
 const board=$('board');
 if(board.classList.contains('confetti-live'))return;
 if(!$('winner-confetti').firstChild)fillCelebration($('card').querySelector('.party-orbit')||$('card'));
 board.classList.add('confetti-live');
}
function fillCelebration(origin){
 const layer=$('winner-confetti');
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const palette=['#ffc86a','#b6ffdc','#fa7ab8','#ba9df9','#fff1bb','#76dcff','#ff895f'];
 const burstCount=model?.seriesFinal?36:22,rainCount=model?.seriesFinal?60:44,fragment=document.createDocumentFragment();
 const between=(low,high)=>low+Math.random()*(high-low);
 const css=(value,unit)=>value.toFixed(2)+unit;
 const board=$('board').getBoundingClientRect();
 const card=origin.getBoundingClientRect();
 const cx=(card.left+card.width/2-board.left)/Math.max(1,board.width)*100;
 const cy=card.top+card.height/2-board.top;
 // Keep trajectories in a stable coordinate space when scores replace the controls.
 layer.style.setProperty('--rain-distance',Math.ceil(Math.max(board.height,window.innerHeight))+28+'px');
 const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
 for(let i=0;i<burstCount+rainCount;i++){
  const burst=i<burstCount,piece=document.createElement('i');
  const w=between(4,11);
  piece.className=burst?'party-burst':'party-rain';
  if(i%4===0)piece.classList.add('party-dot');
  const span=burst?between(.86,1.8):between(3.1,7.2);
  const phase=(i-burstCount+between(.1,.9))/rainCount;
  for(const [k,v] of Object.entries({
   '--x':css(burst?clamp(cx+between(-16,16),5,95):between(1,99),'%'),
   '--y':css(burst?clamp(cy+between(-.09,.09)*board.height,24,Math.max(24,board.height-28)):-20,'px'),
   '--c':palette[Math.floor(Math.random()*palette.length)],
   '--w':css(w*(burst?1.26:1),'px'),'--h':css(i%4===0?w:between(8,17),'px'),
   '--d':css(burst?(i<16?0:between(0,.26)):-phase*span,'s'),
   '--span':css(span,'s'),
   '--wind':css(burst?Math.min(board.width*.54,380)*between(-1,1):between(-62,62),'px'),
   '--lift':css(burst?between(-155,-34):between(-18,10),'px'),
   '--spin':css(between(-730,760),'deg')
  }))piece.style.setProperty(k,v);
  fragment.append(piece);
 }
 layer.append(fragment);
}
function end(i){
 const m=model;if(!m||m.phase==='end')return;
 m.phase='end';clearInterval(roundClock);clearTimeout(timeout);cancelAnimationFrame(frame);
 const solo=m.players.length===1,series=m.seriesTarget===SERIES_TARGET;
 const champion=Number.isInteger(i)?m.players[i]:null;
 if(champion&&!solo&&!m.net)m.seriesFinal=awardLocalRound(wins,i);
 const count=p=>m.net?winsOf(p.wins):winsOf(wins[m.players.indexOf(p)]);
 if(!champion){
  const c=$('card'),title=document.createElement('strong'),subline=document.createElement('span');
  c.classList.remove('enter','miss-card');c.dataset.state='finisher';
  title.id='winner';title.textContent=t('Sin ganador');subline.textContent=t(m.noWinnerCause==='false'?'Todos eliminados':'Nadie pulsó a tiempo');
  c.replaceChildren(title,subline);$('feedback').textContent='';$('repeat').hidden=true;
  $('board').classList.remove('party-live','series-finale');
 }else if(!winnerAnnounced){showFinish(champion,solo);cueWinner();}
 const order=[...m.players].sort((a,b)=>Number(b===m.players[i])-Number(a===m.players[i])||(series?count(b)-count(a):0)||a.hand-b.hand||b.ok-a.ok);
 const rows=document.createDocumentFragment();
 for(const p of order){
  const li=document.createElement('li'),b=document.createElement('b'),num=document.createElement('strong'),detail=document.createElement('small');
  b.textContent=p.name;
  num.textContent=series?'🏆 '+count(p)+'/'+SERIES_TARGET:solo?p.ok+'/'+m.round:p.hand+' '+t(p.hand===1?'carta':'cartas');
  if(series){num.className='series-score';num.setAttribute('aria-label',t('Victorias de la serie')+': '+count(p)+'/'+SERIES_TARGET);}
  detail.textContent=(m.elimination?t('Aciertos en la final')+': '+(p.finalHits||0)+'/'+FINAL_TARGET+' · ':'')+p.ok+' '+t('aciertos')+' · '+p.wrong+' '+t('errores')+(p.late?' · '+p.late+' '+t('fuera de tiempo'):'');
  li.append(b,num,detail);rows.append(li);
 }
 $('scores').replaceChildren(rows);
 const centerHeight=$('center').getBoundingClientRect().height;
 if(centerHeight>0)$('board').style.setProperty('--finished-center',centerHeight+'px');
 swap('result');if(champion){cueWinner();$('board').classList.add('celebrate');}
 $('again').hidden=!!m.seriesFinal;
 const waiting=!!m.net&&onlineRoom?.host!==onlineRoom?.you;
 $('again').disabled=waiting;
 set('again',waiting?(series?'Esperando la siguiente partida':'Esperando revancha del anfitrión'):(series?'Siguiente partida':'Volver a jugar'));
 ($('again').hidden||waiting?$('endmenu'):$('again')).focus({preventScroll:true});
}
$('form').addEventListener('change',()=>configChanged());
$('form').addEventListener('submit',e=>{e.preventDefault();if(settings().playType==='online')enterOnline();else begin();});
$('settings').onclick=()=>{configChanged();swap('config');$('config').scrollIntoView({block:'start'});};
$('back').onclick=$('home').onclick=$('quit').onclick=$('endmenu').onclick=menu;
$('start').onclick=()=>begin();$('again').onclick=()=>{if(model?.seriesFinal)return;if(model?.net){sendOnline({type:'start'});return;}begin(true);};
$('repeat').onclick=()=>{if(model?.phase==='react'&&ear(model.o)&&sound&&model.q?.answer)playPianoNote(model.q.answer.id,0,.8)};
$('sound').onclick=()=>{sound=!sound;if(!sound){clearFlightCue();if(winnerAnnounced)startConfetti();}aud();if(winnerAnnounced){
 if(sound){initAudio();activeVictory().play(true);}else activeVictory().stop();
}};
$('full').onclick=()=>{try{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();p?.catch(()=>{});}catch{}};
$('full').hidden=!document.documentElement.requestFullscreen;
$('language').onchange=()=>{lang=$('language').value;try{localStorage.setItem('mazo-flash-language',lang);}catch{}labels();};
window.addEventListener('keydown',e=>{if(view!=='play'||e.repeat)return;if(model?.net){if(e.code==='Space'&&!['BUTTON','INPUT','SELECT'].includes(document.activeElement?.tagName)){e.preventDefault();onlinePress();}return;}let i=/^[1-8]$/.test(e.key)?Number(e.key)-1:e.code==='Space'&&(model.players.length===1||model.players.some(p=>p.bot))&&!['BUTTON','INPUT'].includes(document.activeElement?.tagName)?0:-1;if(i>=0){e.preventDefault();press(i);}});
const ONLINE_URL='wss://multi-frost-salas.onrender.com/mazo-flash';
let socket=null, onlineRoom=null, connectToken=0, retry=0, connecting=false, statusKey='', onlinePushed=false;
function status(s){statusKey=s;set('online-status',s);}
function closeOnline(){
 ++connectToken;clearTimeout(retry);connecting=false;onlineRoom=null;onlinePushed=false;const s=socket;socket=null;
 if(s){if(s.readyState===WebSocket.OPEN)s.send(JSON.stringify({type:'leave'}));s.close();}
}
function enterOnline(){
 closeOnline();stop();$('room-code').value='';$('room-code').disabled=false;
 swap('online');status('');showLobby(null);$('room-create').focus({preventScroll:true});window.scrollTo(0,0);
}
function sendOnline(payload){
 if(socket?.readyState!==WebSocket.OPEN)return false;
 socket.send(JSON.stringify(payload));return true;
}
function requestOnline(payload){
 if(connecting||onlineRoom)return;
 if(socket?.readyState===WebSocket.OPEN){sendOnline(payload);return;}
 closeOnline();connecting=true;status('Conectando con el servidor…');showLobby(null);
 const token=connectToken,until=Date.now()+95000;
 let opened=false,started=Date.now();
 function connect(){
  if(token!==connectToken)return;
  if(Date.now()>until){connecting=false;status('No se pudo conectar. Inténtalo otra vez.');showLobby(null);return;}
  if(Date.now()-started>6500)status('El servidor tarda en despertar. Seguimos intentando conectar.');
  let s;try{s=new WebSocket(ONLINE_URL);}catch{connecting=false;status('No se pudo conectar. Inténtalo otra vez.');showLobby(null);return;}
  socket=s;
  s.onopen=()=>{if(token!==connectToken)return;opened=true;clearTimeout(retry);sendOnline(payload);};
  s.onmessage=e=>{
   if(token!==connectToken)return;let msg;try{msg=JSON.parse(e.data);}catch{return;}
   if(msg.type==='state'&&msg.room){connecting=false;status('');applyOnline(msg.room);}
   else if(msg.type==='left'){enterOnline();}
   else if(msg.type==='error'){connecting=false;const detail=({room_missing:'El código no corresponde a una sala abierta.',room_full:'La sala está llena.',in_progress:'La partida ya ha empezado.'})[msg.code]||'No se pudo completar esa acción.';status(detail);if(!onlineRoom)showLobby(null);}
  };
  s.onclose=()=>{
   if(token!==connectToken)return;
   if(!opened){clearTimeout(retry);retry=setTimeout(connect,2200);return;}
   closeOnline();stop();swap('online');status('Se perdió la conexión con la sala.');showLobby(null);
  };
  retry=setTimeout(()=>{if(!opened&&s===socket&&s.readyState===WebSocket.CONNECTING)s.close();},24000);
 }
 connect();
}
function showLobby(room){
 const inRoom=!!room;$('online-entry').hidden=inRoom;$('online-lobby').hidden=!inRoom;$('room-start').hidden=!inRoom||room.host!==room.you;
 $('online-back').textContent=t(inRoom?'Salir de la sala':'Volver');$('online-status').textContent=t(statusKey);
 $('room-create').disabled=connecting;$('room-join').querySelector('button').disabled=connecting;
 if(!room)return;
 $('room-pin').textContent=room.code;$('room-names').replaceChildren();
 for(const p of displayOnlinePlayers(room)){
  const li=document.createElement('li');li.textContent=p.name+(p.id===room.you?' · '+t('Tú'):'')+(p.id===room.host?' · '+t('Anfitrión'):'');$('room-names').append(li);
 }
 $('room-start').disabled=room.players.length<2;
 const msg=room.host!==room.you?'Esperando a que el anfitrión empiece.':room.players.length<2?'Esperando a que se una alguien más.':'Ya podéis empezar.';
 set('online-status',statusKey||msg);
}
function buildOnlineModel(r){
 const players=displayOnlinePlayers(r).map(p=>({...p,button:null}));
 model={net:true,o:r.options,players,seriesTarget:r.seriesTarget||1,pile:0,turn:0,phase:'wait',q:null,responses:[],round:-1,limit:1750};
 $('lanes').style.setProperty('--players',players.length);$('lanes').dataset.many=String(players.length>4);$('lanes').replaceChildren();
 for(const p of players){
  const b=document.createElement(p.id===r.you?'button':'div');if(p.id===r.you)b.type='button';b.className='pad';b.dataset.self=String(p.id===r.you);b.dataset.other=String(p.id!==r.you);
  b.innerHTML='<span class="turn-chip" hidden></span><span class="pad-title"><span class="name"></span><span class="series-tally" hidden><span aria-hidden="true">🏆 </span><b></b></span><span class="final-tally" hidden><b>0</b><span>/3</span></span></span><span class="hand-row"><span class="hand-stack" aria-hidden="true"></span><span class="hand"></span></span><small></small><strong class="last-card" hidden></strong><strong class="pill-verdict" hidden></strong>';
  b.querySelector('.name').textContent=p.name;
  if(p.id===r.you){
   b.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();onlinePress();});
   b.addEventListener('click',e=>{if(e.detail===0)onlinePress();});
  }
  $('lanes').append(b);p.button=b;
 }
}
function syncOnlineClock(r,m){
 const wasEliminating=!!m.elimination;
 m.elimination=!!r.elimination;
 if(wasEliminating!==m.elimination&&r.phase!=='end')aud();
 m.endsAt=r.roundEndsAt?performance.now()+Math.max(0,r.roundEndsAt-r.serverNow):0;
 paintClock(m);clearInterval(roundClock);
 if(m.endsAt)roundClock=setInterval(()=>tickClock(m),125);
}
function onlinePress(){
 const r=onlineRoom;if(view!=='play'||!r?.inputs||onlinePushed)return;
 if(sendOnline({type:'press',round:r.round})){
  onlinePushed=true;const b=model.players.find(p=>p.id===r.you)?.button;if(b){b.classList.remove('tap-pop');void b.offsetWidth;b.classList.add('tap-pop');}
  if(r.phase==='ready'&&sound)percussion(false);
 }
}
function applyOnline(r){
 const previous=onlineRoom;onlineRoom=r;
 if(r.round!==previous?.round||r.phase!==previous?.phase)onlinePushed=false;
 if(r.phase==='lobby'){
  if(model?.net)stop();
  swap('online');showLobby(r);return;
 }
 if(r.phase==='end'){
  if(previous?.phase==='end')return;if(!model?.net)buildOnlineModel(r);
  Object.assign(model,{o:r.options,round:r.round,seriesTarget:r.seriesTarget||1,seriesFinal:seriesEnded(r),noWinnerCause:r.noWinnerCause});
  model.players.forEach(p=>Object.assign(p,displayOnlinePlayers(r).find(x=>x.id===p.id)||{}));
  const idx=model.players.findIndex(p=>p.id===r.winner);if(idx<0&&r.winner!=null){swap('online');showLobby(r);return;}
  syncOnlineClock(r,model);
  const showEnd=()=>end(idx<0?null:idx);
  if(idx<0){showEnd();return;}
  if(!r.elimination&&view==='play'&&previous?.phase==='ready'){
   renderPile(Math.max(0,r.pile-1));model.players.forEach(renderHand);
   const p=model.players.find(x=>x.id===r.dealer);
   showDealer(model.players,null,p,'end');
   const card=$('card');card.dataset.state='back';card.textContent='ϟ';
   finishAfterLanding(model.players[idx],flyDeal(p,true,model.seriesFinal),false,showEnd,r.pile);return;
  }
  renderPile(r.pile);showDealer(model.players,null,model.players[idx],'end');
  if(!r.elimination){set('stageLabel','¡Última carta!');$('feedback').textContent='';}$('repeat').hidden=true;
  showEnd();
  return;
 }
 if(!model?.net||model.players.length!==r.players.length||previous?.phase==='end')buildOnlineModel(r);
 const m=model;Object.assign(m,{o:r.options,q:r.card,phase:r.phase,round:r.round,seriesTarget:r.seriesTarget||1,seriesFinal:false});
 for(const p of m.players)Object.assign(p,displayOnlinePlayers(r).find(x=>x.id===p.id)||{});
 if(view!=='play'){swap('play');$('again').textContent=t('Volver a jugar');$('play').focus({preventScroll:true});window.scrollTo(0,0);}
 $('play-mode').textContent=t(optionLabels[m.o.mode])+' · '+r.code+(m.seriesTarget===SERIES_TARGET?' · '+t('Primero en ganar 3 partidas'):'');
 set('ruleLine','Pulsa tu zona o la barra espaciadora si es verdad.');
 syncOnlineClock(r,m);renderPile(r.pile);
 const dealer=r.phase==='ready'?null:m.players.find(p=>p.id===r.dealer);
 const next=m.players.find(p=>p.id===r.turn);
 showDealer(m.players,next,dealer,r.phase);
 const card=$('card');
 const isNew=r.round!==previous?.round||(previous?.phase!=='react'&&r.phase==='react');
 if(r.phase==='ready'){
  card.classList.remove('enter','miss-card');card.dataset.state='back';card.textContent='ϟ';$('feedback').textContent='';$('repeat').hidden=true;$('timebar').style.transform='scaleX(1)';
  set('stageLabel','Siguiente carta');
  if(r.inputs)set('feedback','Toca tu zona para sacar la carta');
 }else if(r.card&&(isNew||previous?.phase==='ready')){
  card.dataset.state='';$('feedback').textContent='';set('stageLabel',ear(m.o)?'Escucha y observa':'¿Es verdad?');
  if(r.card.note){
   card.innerHTML=staff(r.card.note,m.o);
   if(!ear(m.o)||m.o.staff==='name'){const label=document.createElement('span');label.className='notename';label.textContent=noteName(ear(m.o)?r.card.note:r.card.answer,m.o);card.append(label);}
   if(ear(m.o)&&sound&&r.card.answer)playPianoNote(r.card.answer.id);
  }else card.textContent=r.card.a+' '+r.card.op+' '+r.card.b+' = '+r.card.rhs;
  promoteCard();
 }
 $('repeat').hidden=r.phase!=='react'||!ear(m.o);
 cancelAnimationFrame(frame);
 if(r.phase==='react'){
  const cutoff=performance.now()+Math.max(0,r.deadline-(r.serverNow||Date.now()));
  const timer=now=>{if(onlineRoom!==r)return;$('timebar').style.transform='scaleX('+Math.min(1,Math.max(0,(cutoff-now)/(r.windowMs||1750)))+')';if(now<cutoff)frame=requestAnimationFrame(timer);};frame=requestAnimationFrame(timer);
 }
 if(r.phase==='react'&&r.knockout){
  const ids=r.outThisCardIds||[];
  if(ids.length)showEliminated(m.players.filter(p=>ids.includes(p.id)),false);
  if(sound&&ids.includes(r.you)&&!previous?.outThisCardIds?.includes(r.you))failureCue();
 }
 const firstNew=r.first!=null&&(!previous||r.round!==previous.round||previous.first!==r.first);
 if(sound&&firstNew&&r.verdicts?.[r.first]==='correct')successCue();
 if(r.phase==='feedback'){
  const initial=previous?.phase!=='feedback'||previous?.round!==r.round;
  const pen=r.penalties||[];
  card.dataset.state=r.card?.truth===false?'bad':'good';
  if(r.knockout){
   const out=m.players.filter(p=>(r.outThisCardIds??[r.outThisCard]).includes(p.id));
   if(r.noWinnerCause==='silent')set('feedback','Nadie pulsó a tiempo');
   else if(out.length)showEliminated(out,m.players.every(p=>p.out));
   else if(r.card?.truth)set('feedback',m.players.some(p=>p.finalHits>=FINAL_TARGET)?'¡Tres aciertos!':'✓ Era verdad');
   else set('feedback','Carta falsa · nadie queda eliminado');
  }else if(pen.length){
   const people=m.players.filter(p=>pen.includes(p.id));$('feedback').textContent=people.map(p=>p.name).join(', ')+' · +'+r.collected+' '+t(r.collected===1?'carta':'cartas');
   if(initial){throwCards(people.map(p=>m.players.indexOf(p)),r.collected);if(sound&&r.card?.truth===false)failureCue();}
  }else set('feedback',r.card?.truth===false?'✓ Era falso: nadie recoge':'✓ Era verdad');
 }
 for(const p of m.players){
  const b=p.button,v=p.out?'out':r.knockout?r.verdicts?.[p.id]||'':r.phase==='feedback'?playerVerdict('feedback',r.card?.truth,r.responders||[],p.id,r.penalties||[]):r.verdicts?.[p.id]||'',isFirst=v==='correct'&&r.first===p.id;
  b.dataset.out=String(!!p.out);b.dataset.verdict=v;b.dataset.first=String(isFirst);b.dataset.pressed=String((r.responders||[]).includes(p.id));b.dataset.active=String(r.phase==='ready'&&r.inputs&&p.id===r.you);b.dataset.state=(r.penalties||[]).includes(p.id)?'penalty':'';
  b.setAttribute('aria-disabled',String(p.id!==r.you||!r.inputs));
  renderHand(p);renderSeriesTally(p,p.wins);renderFinalTally(p,r.elimination);const mark=b.querySelector('.pill-verdict');mark.hidden=!v;mark.textContent=verdictLabel(v,isFirst);
  b.querySelector('small').textContent=p.out?'':(r.penalties||[]).includes(p.id)?t('Recoge el montón'):r.phase==='ready'&&r.turn===p.id&&m.o.draw==='manual'?t('Saca una carta'):p.id===r.you?t('Tú'):'';
 }
 if(r.phase==='react'&&isNew)flyDeal(dealer);
}
$('online-menu').onclick=enterOnline;
$('online-back').onclick=menu;
$('room-create').onclick=()=>{if(!allowed()){status('Selecciona cinco notas para crear la sala.');return;}const o=settings();o.series='three';o.pitches=[...pitches[o.clef]];requestOnline({type:'create',options:o});};
$('room-join').onsubmit=e=>{e.preventDefault();const code=$('room-code').value.trim();if(!/^\d{6}$/.test(code)){status('Escribe un código de seis cifras.');return;}requestOnline({type:'join',code});};
$('room-start').onclick=()=>sendOnline({type:'start'});
$('room-copy').onclick=async()=>{if(!onlineRoom)return;try{await navigator.clipboard.writeText(onlineRoom.code);status('Código copiado');}catch{const sel=getSelection(),range=document.createRange();range.selectNodeContents($('room-pin'));sel.removeAllRanges();sel.addRange(range);}};
labels();
