
/* DreamTouch free interpretation. Private to this screen; no leaderboard writes. */
(()=>{
if(typeof score==='undefined'||typeof scoreTimes==='undefined'||score.length!==scoreTimes.length||score.length<4||window.dtInterpret)return;
const take=[], appFinish=document.getElementById('finish'), appPerf=document.getElementById('performance');
if(!appFinish||!appPerf)return;


const avg=a=>a.reduce((s,n)=>s+n,0)/a.length;
const med=a=>{const b=[...a].sort((x,y)=>x-y),k=Math.floor(b.length/2);return b.length%2?b[k]:(b[k-1]+b[k])/2;};
const unit=x=>Math.min(1,Math.max(0,x));
const grade=(error,grace,limit)=>1-unit((error-grace)/(limit-grace));
function makeAssessor(notes,times,slug,settings={}){
 const gaps=times.slice(1).map((t,i)=>Math.max(.001,t-times[i]));
 const base=med(gaps);
 // Very close MIDI attacks may be staggered chord notes, not rhythm errors.
 const usable=gaps.map((d,i)=>d>=Math.min(.055,base*.42)?i:-1).filter(i=>i>=0);
 const explicit=Array.isArray(settings.phraseEnds)?settings.phraseEnds:slug.startsWith('estrellita-')?[6,13,20,27,34,41]:null;
 const picks=new Set([gaps.length-1]);
 if(explicit){
  for(const i of explicit)if(Number.isInteger(i)&&i>=2&&i<gaps.length)picks.add(i);
 }else{
  const minSep=Math.max(5,Math.min(18,Math.round(notes.length/8)));
  const candidates=gaps.map((d,i)=>{
   const near=gaps.slice(Math.max(0,i-5),i+5).filter((_,j)=>j+Math.max(0,i-5)!==i);
   const ratio=d/med(near), pulseBefore=gaps.slice(Math.max(0,i-4),i);
   return {i,ratio,d,arrival:pulseBefore.length>2 && med(pulseBefore)>=base*.6};
  }).filter(c=>c.i>=4&&c.ratio>=1.64&&c.d>=base*1.35&&c.arrival).sort((a,b)=>b.ratio-a.ratio);
  for(const c of candidates)if([...picks].every(i=>Math.abs(i-c.i)>=minSep))picks.add(c.i);
 }
 const cadences=[...picks].sort((a,b)=>a-b);
 const cadenceSteps=cadences.map(end=>({end,window:usable.filter(i=>i>=end-3&&i<=end),before:usable.filter(i=>i>=end-9&&i<=end-4)})).filter(c=>c.window.length>=3);
 const velocity=g=>Math.max(...(g.some(n=>n[2]===0)?g.filter(n=>n[2]===0):g).map(n=>n[1]));
 // Use only known primary downbeats, never every pair of subdivisions.
 const markers={
  'estrellita-del-lugar':[96],'estrellita-interpretacion':[96],'hanschen-klein':[96],
  'cumpleanos-feliz':[94,98,92],'noche-de-paz':[92,96],'dulce-navidad':[93,95],
  'campana-sobre-campana':[96],'frere-jacques':[96],'himno-de-la-alegria':[96],
  'la-cucaracha':[95],'old-macdonald':[95],'bella-ciao':[95],'chopsticks':[94,99],
  'minueto-sol-mayor':[96],'musette-re-mayor':[96,92],'para-elisa':[96,92],
  'bach-preludio-1':[92,96],'passacaglia':[96,92]
 };
 const v=notes.map(velocity);
 let downbeats=[];
 if(Number(settings.beatSeconds)>0&&Number(settings.beatsPerBar)>0){
  const bar=Number(settings.beatSeconds)*Number(settings.beatsPerBar), origin=Number(settings.downbeatSeconds??times[0]);
  downbeats=times.map((sec,i)=>Math.abs((sec-origin)/bar-Math.round((sec-origin)/bar))<.035?i:-1).filter(i=>i>=0);
 }else if(markers[slug]){
  downbeats=v.map((vel,i)=>markers[slug].includes(vel)?i:-1).filter(i=>i>=0);
 }
 const accented=new Set(downbeats);
 const bars=downbeats.map((at,k)=>{
  const next=downbeats[k+1]??v.length, until=Math.min(next,at+16);
  const rest=Array.from({length:Math.max(0,until-at-1)},(_,i)=>at+i+1).filter(i=>!accented.has(i));
  if(!rest.length)return null;
  const planned=v[at]-med(rest.map(i=>v[i]));
  return {at,rest,goal:Math.min(.105,Math.max(.024,.70*planned/127))};
 }).filter(x=>x);
 return function assess(events){
  if(events.length!==times.length||usable.length<3)return null;
  const scale=events.slice(1).map((e,i)=>Math.max(.001,e.t-events[i].t)/gaps[i]);
  const pulse=med(usable.map(i=>scale[i])),usableSet=new Set(usable);
  const log=scale.map(x=>Math.log(x/pulse));

  const closingNotes=new Set(cadenceSteps.flatMap(c=>c.window));
  const assisted=new Map();
  const phrasingValues=[];
  for(const {end,window,before} of cadenceSteps){
   const stable=before.filter(i=>!closingNotes.has(i));
   const previousPulse=stable.length>=2?med(stable.map(i=>log[i])):before.length?med(before.map(i=>log[i])):0;
   const contour=window.map(i=>log[i]-previousPulse);
   const inner=contour.slice(0,-1), last=contour.at(-1), pre=inner.at(-1);
   const variation=inner.slice(1).map((value,i)=>Math.abs(value-inner[i]));
   const smoothness=variation.length?avg(variation.map(x=>grade(x,.33,.80))):1;
   const approach=avg(inner.map(x=>grade(Math.max(0,Math.abs(x)-.27),.06,.53)));
   // A clearly progressive landing or a single comfortable breath are both
   // musical possibilities. An unembellished steady ending is also valid.
   const breadth=last-inner[0];
   const gradual=pre>=.025&&breadth>=.11&&contour.slice(1).every((x,i)=>x>=contour[i]-.24)&&last-pre<=.55;
   const realBoundary=!!explicit||end===gaps.length-1;
   const landingRoom=gradual?.86:realBoundary?.64:.50;
   const landing=last>=0?grade(last,landingRoom,landingRoom+.67):grade(-last,.22,.71);
   const shape=.72*approach+.28*smoothness;
   const expression=(landing>.95&&shape>.92)?unit(Math.max(last,0)/.26):0;
   // Small expressive differences can add a little credit without making
   // rubato mandatory, or grading guesses at a phrase ending too harshly.
   const reliability=realBoundary?1:.72;
   const loss=(.55*(1-shape)+.45*(1-landing))*reliability;
   phrasingValues.push(unit(.97+.03*expression-loss));
   for(let j=0;j<window.length;j++){
    const isLast=j===window.length-1;
    const credit=isLast?landing:gradual?grade(Math.max(0,Math.abs(contour[j])-.16),.22,.78):0;
    if(credit>0&&shape>.72)assisted.set(window[j],credit);
   }
  }
  const rhythm=avg(usable.map(i=>{
   if(assisted.has(i))return assisted.get(i);
   const wider=[];for(let j=i-4;j<=i+4;j++)if(j!==i&&usableSet.has(j)&&!assisted.has(j))wider.push(j);
   const local=wider.length?med(wider.map(j=>log[j])):0;
   const relative=grade(Math.abs(log[i]-local),.095,.65);
   // A changing general tempo can be musical, but an isolated jagged gap is not.
   const broad=grade(Math.max(0,Math.abs(log[i])-.50),.06,.68);
   return .86*relative+.14*broad;
  }));
  const phrasing=phrasingValues.length?avg(phrasingValues):rhythm;
  const accents=bars.length?avg(bars.map(({at,rest,goal})=>{
   const diff=events[at].intensity-med(rest.map(i=>events[i].intensity));
   return diff>=0?.78+.22*unit(diff/goal):.78-.48*unit(-diff/.22);
  })):null;
  const result=(45*rhythm+40*phrasing+(accents===null?0:15*accents))/(accents===null?85:100);
  return {rhythm:Math.round(100*rhythm),accents:accents===null?null:Math.round(100*accents),
   phrasing:Math.round(100*phrasing),score:Math.round(100*result)};
 };
}
const assessmentTag=document.getElementById('score');
const assessmentSettings={...(assessmentTag?.dataset??{})};
try{assessmentSettings.phraseEnds=JSON.parse(assessmentSettings.phraseEnds||'null');}catch(e){assessmentSettings.phraseEnds=null;}
const assess=makeAssessor(score,scoreTimes,location.pathname.split('/')[1]||'',assessmentSettings);

const verdicts={
 es:{title:'Tu interpretación',plain:'Valoración personal',rhythm:'Ritmo',accents:'Acentos',phrasing:'Fraseo',copy:'Escúchala primero y luego tócala libremente. Verás tu valoración al final, no mientras tocas.',tip:'Toca arriba para dar más fuerza. Deja respirar la última nota de cada frase.',hint:'Cada toque avanza una nota. Arriba, más fuerte.',good:'¡Muy buena interpretación!',tips:{rhythm:'Prueba a mantener un pulso más regular, a la velocidad que te resulte cómoda.',accents:'Prueba a dar un poco más de peso al primer tiempo del compás.',phrasing:'Al cerrar la frase, puedes mantener el pulso o dejar un poco de aire antes de seguir.'},about:'Ritmo 45 %, fraseo 40 % y acentos 15 % si la obra tiene tiempos fuertes identificados. Puedes cerrar una frase a pulso, respirar un poco o hacer un ritardando. No se mide el pedal.'},
 en:{title:'Your performance',plain:'Personal assessment',rhythm:'Rhythm',accents:'Accents',phrasing:'Phrasing',copy:'Listen first, then play freely. You’ll see your rating at the end, not while you play.',tip:'Tap higher for a stronger note. Let the last note of each phrase breathe.',hint:'Each tap plays one note. Higher means louder.',good:'Beautifully played!',tips:{rhythm:'Try to keep a steadier pulse at a speed that feels comfortable.',accents:'Give the first beat of each bar a little more weight.',phrasing:'Try ending the phrase steadily or giving it a little room before continuing.'},about:'Rhythm 45%, phrasing 40%, and accents 15% where downbeats are known. A steady ending, a little breathing room or a gradual slowdown can all work. The sustain pedal is not assessed.'},
 'zh-Hant':{title:'你的演奏',plain:'個人演奏評量',rhythm:'節奏',accents:'重音',phrasing:'樂句',copy:'先聽，再自由演奏。評分只會在演奏結束後顯示。',tip:'點得越高，聲音越強。讓每個樂句的最後一個音多停留一下。',hint:'每點一下就奏出一個音。越往上，聲音越強。',good:'你讓這首旋律閃閃發光！',tips:{rhythm:'試著以自己舒服的速度維持穩定的拍子。',accents:'每小節第一拍可以略重一些。',phrasing:'樂句結尾可以維持拍子，或稍微停留一下再繼續。'},about:'節奏佔 45%、樂句佔 40%，可辨識小節強拍時，重音佔 15%。樂句結尾可以維持拍子、稍作停留或自然漸慢。不評估踏板。'}
};
const $=id=>document.getElementById(id);
const rating=document.createElement('section');
rating.id='dt-take-rating';rating.hidden=true;rating.setAttribute('aria-labelledby','dt-take-title');
rating.innerHTML='<h2 id="dt-take-title" tabindex="-1"></h2><p id="dt-take-plain"></p><div id="dt-take-stars" aria-hidden="true"></div><div class="dt-take-number" aria-hidden="true"><span id="dt-take-number">0</span><small> / 100</small></div><div class="dt-take-sr" id="dt-take-final-access" role="status"></div>'+['rhythm','accents','phrasing'].map(k=>'<div class="dt-take-row" id="dt-take-'+k+'-row"><span id="dt-take-'+k+'-label"></span><span class="dt-take-track" aria-hidden="true"><i id="dt-take-'+k+'-bar"></i></span><b id="dt-take-'+k+'"></b></div>').join('')+'<p id="dt-take-tip"></p><p id="dt-take-about"></p>';
appFinish.insertBefore(rating,$('again'));
const ratingRows=['rhythm','accents','phrasing'];
const starShape='M24 2L30.7 16 46 18.3 35 29.2 37.6 44.6 24 37.4 10.4 44.6 13 29.2 2 18.3 17.3 16Z';
$('dt-take-stars').innerHTML=Array.from({length:5},(_,i)=>'<svg viewBox="0 0 48 48" class="dt-take-star"><defs><clipPath id="dt-take-clip-'+i+'"><rect width="0" height="48"/></clipPath></defs><path d="'+starShape+'" class="dt-take-shell"/><path d="'+starShape+'" class="dt-take-fill" clip-path="url(#dt-take-clip-'+i+')"/></svg>').join('');
const fills=[...$('dt-take-stars').querySelectorAll('rect')];
let ratingFrame=0,ratingValue=null;

const climbProgress=t=>.22*t+.78*(t*t*(3-2*t));
let ratingTone=null;

function stopRatingTone(){
 const tone=ratingTone;
 if(!tone)return;
 ratingTone=null;
 const now=ac.currentTime;
 try{
  tone.level.gain.setTargetAtTime(0,now,.008);
  for(const osc of tone.oscillators)osc.stop(now+.035);
 }catch(e){try{tone.level.disconnect();}catch(e){}}
}
function playRatingSparkles(points,ms){
 if(!points||!ms||!ac||!master||ac.state!=='running')return;
 stopRatingTone();
 const t0=ac.currentTime+.018,seconds=ms/1000,end=t0+seconds;
 const level=ac.createGain(),oscillators=[];
 const tone={level,oscillators};
 ratingTone=tone;
 let alive=0;
 // Bright, irregular little pairs: no sliding pitch or sustained tone.
 const glass=[1046.50,1567.98,1318.51,1760,1174.66];
 function clockAt(fraction){
  let lo=0,hi=1;
  for(let i=0;i<14;i++){const m=(lo+hi)/2;if(climbProgress(m)<fraction)lo=m;else hi=m;}
  return t0+seconds*(lo+hi)/2;
 }
 function fleck(hz,when,peak,tail){
  const osc=ac.createOscillator(),spark=ac.createGain();
  const until=Math.min(when+tail,end);
  if(until<=when+.015){osc.disconnect();spark.disconnect();return;}
  alive++;oscillators.push(osc);
  osc.type='sine';osc.frequency.setValueAtTime(hz,when);
  spark.gain.setValueAtTime(.0001,when);
  spark.gain.linearRampToValueAtTime(peak,when+.005);
  spark.gain.exponentialRampToValueAtTime(.0001,until);
  osc.connect(spark).connect(level);
  osc.onended=()=>{
   osc.disconnect();spark.disconnect();
   if(--alive===0){level.disconnect();if(ratingTone===tone)ratingTone=null;}
  };
  osc.start(when);osc.stop(until+.006);
 }
 try{
  level.gain.value=1;level.connect(master);
  for(let i=0;i<Math.ceil(points/20);i++){
   const achieved=Math.min(points,(i+1)*20);
   const midpoint=i*20+(achieved-i*20)*.68;
   const onset=clockAt(midpoint/points);
   const base=glass[i];
   fleck(base,onset,.054,.21);
   fleck(base*2.013,onset+.009,.012,.095);
   fleck(glass[(i+2)%glass.length]*1.5,onset+.055,.025,.13);
   if(i===Math.ceil(points/20)-1)fleck(2093,Math.max(onset+.105,end-.145),.025,.16);
  }
  return (t0-ac.currentTime)*1000;
 }catch(e){stopRatingTone();}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRatingTone();});

function hideRating(){stopRatingTone();cancelAnimationFrame(ratingFrame);rating.hidden=true;appFinish.classList.remove('dt-rated-finish');ratingValue=null;fills.forEach(e=>e.setAttribute('width','0'));}
function translateRating(){
 const l=verdicts[document.documentElement.lang]||verdicts.es;$('dt-take-title').textContent=l.title;$('dt-take-plain').textContent=l.plain;
 $('dt-take-about').textContent=l.about;
 for(const k of ratingRows)$('dt-take-'+k+'-label').textContent=l[k];
 if(ratingValue){const low=ratingRows.filter(k=>ratingValue[k]!==null).reduce((a,b)=>ratingValue[a]<=ratingValue[b]?a:b);$('dt-take-tip').textContent=ratingValue[low]>=90?l.good:l.tips[low];}
}
function showRating(){
 const r=assess(take);if(!r)return;
 ratingValue=r;
 rating.hidden=false;appFinish.classList.add('dt-rated-finish');
 $('dt-take-final-access').textContent=r.score+' / 100';
 for(const k of ratingRows){$('dt-take-'+k+'-row').hidden=r[k]===null;$('dt-take-'+k).textContent=r[k]+'%';$('dt-take-'+k+'-bar').style.width=r[k]+'%';}
 translateRating();$('dt-take-title').focus({preventScroll:true});
 const duration=!r.score||matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.round(1740+7.6*r.score);
 const audioDelay=playRatingSparkles(r.score,duration)||0;
 const started=performance.now()+audioDelay;
 function render(now){const step=duration?unit((now-started)/duration):1, value=r.score*climbProgress(step);
 $('dt-take-number').textContent=Math.round(value);
 fills.forEach((rect,i)=>rect.setAttribute('width',String(48*unit(value/20-i))));
 if(step<1)ratingFrame=requestAnimationFrame(render);}
 render(started);
}

function capture(i,intensity){
 if(document.getElementById('pad').classList.contains('guide-enabled')||document.getElementById('app').classList.contains('dt-listening'))return;
 if(i===0)take.length=0;
 if(i===take.length)take.push({t:performance.now()/1000,intensity});
}
function clear(){take.length=0;hideRating();}
function finishFree(){
 if(!document.getElementById('pad').classList.contains('guide-enabled')&&take.length===score.length)showRating();
}
window.dtInterpret={capture,clear,finish:finishFree};
// Keep visible results in the selected language without restarting the reveal.
new MutationObserver(()=>{if(ratingValue)translateRating();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
