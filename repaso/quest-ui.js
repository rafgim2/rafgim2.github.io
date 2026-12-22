/* Presentation only. Personal challenge scoring and feedback. */
const rqIcons={es:'✍️',va:'💬',math:'⚡',medi:'🧭'};
function rqSetScreen(){
 document.body.dataset.screen=mode;
 document.body.dataset.rqSubject=subject;
}
function rqMeter(label, value, id=''){
 return '<span class="rq-meter"><small>'+label+'</small><strong'+(id?' id="'+id+'"':'')+'>'+value+'</strong></span>';
}
function rqRoundMarks(){
 return '<div class="rq-hud">'+rqMeter(rqLabel('Pregunta','Pregunta'),(i+1)+' / '+round.length)+
 '<span id="rqHitsMeter" class="rq-meter rq-hits'+(hits>=RQ_PASS?' rq-hits-passed':'')+'"><small>'+t().master+'</small><strong id="rqHits" aria-live="polite" aria-atomic="true">'+hits+' / '+round.length+'</strong></span>'+rqMeter(t().streak,'🔥 '+streak,'rqCombo')+rqMeter(rqLabel('Tiempo','Temps'),rqTime(rqAnswerMs),'rqClock')+'</div>';
}
function rqUpdateMeters(){
 document.querySelector('#rqHits').textContent=hits+' / '+round.length;
 document.querySelector('#rqHitsMeter').classList.toggle('rq-hits-passed',hits>=RQ_PASS);
 const combo=document.querySelector('#rqCombo');
 combo.textContent='🔥 '+streak;
 if(streak>=3)combo.classList.add('rq-streak');
}
function rqMarkOptions(opts,q,b,ok){
 document.querySelectorAll('[data-answer]').forEach(x=>{
  x.disabled=true;
  const isRight=opts[+x.dataset.answer]===q.opts[0];
  const mark=x.querySelector('.rq-key');
  if(isRight){x.classList.add('correct');mark.textContent='✓'}
  else if(x===b&&!ok){x.classList.add('wrong');mark.textContent='×'}
 });
}
function rqResultBody(){
 const confetti=Array.from({length:28},(_,j)=>{
  const left=(9+j*37)%100, time=3.9+(j%8)*.55, hue=[43,177,273,319,19][j%5];
  return '<i style="--x:'+left+'%;--time:'+time+'s;--delay:-'+((j*.53)%time).toFixed(2)+'s;--h:'+hue+';--spin:'+(j*57%360)+'deg;--drift:'+((j*23)%40-20)+'px"></i>'
 }).join('');
 const highlight=hits>=RQ_PASS;
 return '<section class="card rq-result"><div class="rq-result-back" aria-hidden="true"></div>'+
 (highlight?'<div class="rq-victory-confetti" aria-hidden="true">'+confetti+'</div>':'')+
 '<div class="rq-result-medal" aria-hidden="true">'+(highlight?'<img src="./media/trophy.webp" width="143" height="143" alt="">':'✨')+'</div>'+
 '<small class="rq-eyebrow">'+esc(subjects[subject].name)+' · '+rqLabel('Jugador 1','Jugador 1')+'</small><h2 tabindex="-1" id="rqResultTitle">'+t().end+'</h2>'+
 '<div class="rq-result-grid">'+rqMeter(t().master,hits+' / '+round.length)+rqMeter(t().points,rqScore(hits,rqAnswerMs))+
 rqMeter(rqLabel('Tiempo de respuesta','Temps de resposta'),rqTime(rqAnswerMs))+'</div>'+
 '<p id="rqStageStatus" role="status"></p><div id="rqStageActions" class="row"><button id="again" class="primary">'+t().again+'</button></div></section>';
}
function rqRenderQuestion(q,opts){
 const barPerc=100*(i+1)/round.length;
 app.innerHTML='<section class="card rq-game">'+rqRoundMarks()+
 '<div class="bar" role="progressbar" aria-label="'+rqLabel('Progreso del reto','Progrés del repte')+'" aria-valuemin="0" aria-valuenow="'+(i+1)+'" aria-valuemax="'+round.length+'"><i style="width:'+barPerc+'%"></i></div>'+
 '<div class="rq-question"><small class="rq-eyebrow">'+esc(q.topic)+'</small><h2 tabindex="-1" id="rqQuestionTitle">'+esc(q.prompt)+'</h2></div>'+
 '<div class="options" style="--rq-answer-count:'+opts.length+'">'+opts.map((x,j)=>'<button data-answer="'+j+'"><span class="rq-key" aria-hidden="true">'+'ABCD'[j]+'</span><span>'+esc(x)+'</span></button>').join('')+'</div>'+
 '<div id="feed" aria-live="polite" data-hint="'+rqLabel('Elige una respuesta','Tria una resposta')+'"></div></section>';
 for(const b of app.querySelectorAll('[data-answer]'))b.onclick=()=>answer(b,opts,q);
 document.querySelector('#rqQuestionTitle').focus({preventScroll:true});
}
function rqFocusTop(){
 window.scrollTo({top:0,left:0,behavior:'instant'});
}
