
/* DreamTouch free interpretation. Private to this screen; no leaderboard writes. */
(()=>{
if(typeof score==='undefined'||typeof scoreTimes==='undefined'||score.length!==scoreTimes.length||score.length<4||window.dtInterpret)return;
const take=[], appFinish=document.getElementById('finish'), appPerf=document.getElementById('performance');
if(!appFinish||!appPerf)return;

const avg=a=>a.reduce((s,n)=>s+n,0)/a.length;
const med=a=>{const b=[...a].sort((x,y)=>x-y),k=Math.floor(b.length/2);return b.length%2?b[k]:(b[k-1]+b[k])/2;};
const unit=x=>Math.min(1,Math.max(0,x));
const grade=(error,grace,limit)=>1-unit((error-grace)/(limit-grace));
const referenceGaps=scoreTimes.slice(1).map((t,i)=>Math.max(.001,t-scoreTimes[i]));
const isTwinkle=location.pathname.split('/')[1]==='estrellita-del-lugar';
const base=med(referenceGaps), minSeparation=isTwinkle?2:Math.min(11,Math.max(3,Math.floor(score.length/10)));
const candidates=referenceGaps.map((d,i)=>{
 const nearby=referenceGaps.slice(Math.max(0,i-4),i+5).filter((_,j)=>j+Math.max(0,i-4)!==i);
 const prominence=d/med(nearby);
 return {i,prominence,d};
});
const phraseEnds=[];
for(const e of candidates.filter(e=>isTwinkle?e.d>1.6*base:e.prominence>=1.55 && e.d>=base*1.25)
 .sort((a,b)=>b.prominence-a.prominence)){
 if(phraseEnds.every(i=>Math.abs(i-e.i)>=minSeparation))phraseEnds.push(e.i);
}
if(!phraseEnds.length){
// In evenly flowing pieces, sample longer musical windows instead of inventing pauses.
 const spacing=Math.max(2,Math.floor(referenceGaps.length/7));
 for(let i=spacing;i<referenceGaps.length-1;i+=spacing)phraseEnds.push(i);
}
const endsSet=new Set(phraseEnds), ordinary=referenceGaps.map((_,i)=>i).filter(i=>!endsSet.has(i));
const velocity=g=>Math.max(...(g.some(n=>n[2]===0)?g.filter(n=>n[2]===0):g).map(n=>n[1]));
let dynamicsSource, pairs=[];
function getAccentPairs(){
 const v=score.map(velocity);
 if(dynamicsSource&&v.every((value,i)=>value===dynamicsSource[i]))return pairs;
 dynamicsSource=v;pairs=[];
 const span=Math.max(...v)-Math.min(...v);
 const threshold=isTwinkle?1:Math.max(3,Math.min(9,span*.13));
 for(let i=0;i<v.length-1;i++){
  const diff=v[i]-v[i+1];
  if(isTwinkle?diff>=threshold:Math.abs(diff)>=threshold)
   pairs.push([i,Math.sign(diff),Math.max(.015,Math.min(.24,.90*Math.abs(diff)/127))]);
 }
 return pairs;
}
function assess(events){
 if(events.length!==scoreTimes.length||!ordinary.length)return null;
 const gaps=events.slice(1).map((e,i)=>Math.max(.001,e.t-events[i].t));
 const relative=gaps.map((d,i)=>d/referenceGaps[i]);
 const tempo=med(ordinary.map(i=>relative[i]));
 const rhythm=avg(ordinary.map(i=>grade(Math.abs(Math.log(relative[i]/tempo)),.085,.64)));
 const ends=phraseEnds.map(i=>{
  const around=ordinary.filter(j=>Math.abs(j-i)<=4);
  const local=around.length?med(around.map(j=>relative[j])):tempo;
  const drift=Math.log(relative[i]/local);
  return drift<0?grade(-drift,.10,.65):grade(drift,.20,.85);
 });
 const phrasing=ends.length?avg(ends):rhythm;
 const marks=getAccentPairs();
 const accents=marks.length?avg(marks.map(([i,sign,threshold])=>unit(sign*(events[i].intensity-events[i+1].intensity)/threshold))):null;
 const result=(55*rhythm+20*phrasing+(accents===null?0:25*accents))/(accents===null?75:100);
 return {rhythm:Math.round(100*rhythm),accents:accents===null?null:Math.round(100*accents),phrasing:Math.round(100*phrasing),score:Math.round(100*result)};
}
const verdicts={
 es:{title:'Tu interpretación',plain:'Valoración personal',rhythm:'Ritmo',accents:'Acentos',phrasing:'Fraseo',copy:'Escúchala primero y luego tócala libremente. Verás tu valoración al final, no mientras tocas.',tip:'Toca arriba para dar más fuerza. Deja respirar la última nota de cada frase.',hint:'Cada toque avanza una nota. Arriba, más fuerte.',good:'¡Muy buena interpretación!',tips:{rhythm:'Prueba a mantener un pulso más regular, a la velocidad que te resulte cómoda.',accents:'Toca más arriba en los tiempos fuertes y más abajo en los débiles.',phrasing:'Dentro de cada frase, mantén el pulso y deja sonar más tiempo la última nota antes de seguir.'},about:'Ritmo 55 %, acentos 25 %, fraseo 20 %. La valoración no depende de la velocidad general. El fraseo se estima por la duración relativa de los finales de frase, no por el pedal.'},
 en:{title:'Your performance',plain:'Personal assessment',rhythm:'Rhythm',accents:'Accents',phrasing:'Phrasing',copy:'Listen first, then play freely. You’ll see your rating at the end, not while you play.',tip:'Tap higher for a stronger note. Let the last note of each phrase breathe.',hint:'Each tap plays one note. Higher means louder.',good:'Beautifully played!',tips:{rhythm:'Try to keep a steadier pulse at a speed that feels comfortable.',accents:'Tap higher on strong beats and lower on weak beats.',phrasing:'Keep a steady pulse within each phrase and let its last note ring a little longer.'},about:'Rhythm 55%, accents 25%, phrasing 20%. Overall speed does not affect the rating. Phrasing is estimated from relative lengths at phrase endings, not the sustain pedal.'},
 'zh-Hant':{title:'你的演奏',plain:'個人演奏評量',rhythm:'節奏',accents:'重音',phrasing:'樂句',copy:'先聽，再自由演奏。評分只會在演奏結束後顯示。',tip:'點得越高，聲音越強。讓每個樂句的最後一個音多停留一下。',hint:'每點一下就奏出一個音。越往上，聲音越強。',good:'你讓這首旋律閃閃發光！',tips:{rhythm:'試著以自己舒服的速度維持穩定的拍子。',accents:'強拍點高一點，弱拍點低一點。',phrasing:'樂句中維持穩定的拍子，最後一個音多停留一下。'},about:'節奏佔 55%、重音佔 25%、樂句佔 20%。整體快慢不影響評分。樂句依句尾音符的相對時值估算，不依踏板判定。'}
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
