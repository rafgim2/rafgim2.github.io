'use strict';
(()=>{
 const dialog=$('#online-dialog'), form=$('#online-form'), room=$('#online-room'), status=$('#online-status');
 const dev=['localhost','127.0.0.1'].includes(location.hostname);
 const api=dev?'http://'+location.hostname+':10000':'https://multi-fast-series.onrender.com';
 const previous=dev?'http://'+location.hostname+':10001':'https://multi-fast-revancha.onrender.com';
 const initialQuery=new URLSearchParams(location.search);
 let allowLegacyRoom=true;
 let ws,host=false,code='',entry='create',pending,inRoom=false,token=null,retry,epoch=0,stamp=0,remaining=0,questionKey='',lastLive=-1,shownStatus='',localN=2,lobbyCount=0,submittedQuestion=null;
 const visible=(id,on)=>{$(id).toggleAttribute('hidden',!on);};
 const log=s=>{status.textContent=tr(s);};
 const send=obj=>{if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj));};
 function clearSocket(){
  epoch++;clearTimeout(retry);pending=null;
  if(ws){const s=ws;ws=null;if(s.readyState<=WebSocket.OPEN)s.close();}
 }
 function open(kind,inputCode='',message=''){
  entry=kind;allowLegacyRoom=true;lobbyCount=0;dialog.classList.remove('guest-waiting');visible('#online-arrival',false);form.hidden=false;room.hidden=true;$('#online-submit').disabled=false;
  $('#online-title').textContent=kind==='create'?tr('Crear sala online'):tr('Unirse a una sala');
  $('#online-submit').textContent=kind==='create'?tr('Crear sala'):tr('Entrar en la sala');
  const c=$('#online-code');c.required=kind==='join';c.value=inputCode;visible('#online-code-label',kind==='join');
  const label=$('#online-name');let saved='';try{saved=sessionStorage.getItem('mf-online-name')||'';}catch{}label.value=saved||names[0]||'';
  log(message);$('#online-close').textContent=tr('Volver');if(!dialog.open)dialog.showModal();
 }
 $('#online-create').addEventListener('click',()=>open('create'));
 $('#online-join').addEventListener('click',()=>open('join'));
 $('#online-code').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6);});
 form.noValidate=true; // App validation follows the selected language.
 form.addEventListener('submit',e=>{
  e.preventDefault();audioReady();
  const name=$('#online-name').value.trim(),inputCode=$('#online-code').value;
  if(!name){$('#online-name').focus();return log('Escribe tu nombre.');}
  if(entry==='join'&&!/^\d{6}$/.test(inputCode)){$('#online-code').focus();return log('El código tiene seis cifras.');}
  try{sessionStorage.setItem('mf-online-name',name);}catch{}
  clearSocket();pending={type:entry,v:3,name,code:inputCode,mode:chosenMode,turn:chosenTurn,notes:chosenNotes};
  $('#online-submit').disabled=true;$('#online-close').textContent=tr('Cancelar');
  const id=epoch,until=performance.now()+80000;
  let activeApi=api;
  log(tr('Conectando… El primer acceso puede tardar un poco.'));
  const connect=()=>{
   if(id!==epoch||!pending)return;
   if(performance.now()>until){clearSocket();$('#online-submit').disabled=false;return log(tr('No se pudo conectar. Inténtalo otra vez.'));}
   const socket=new WebSocket(activeApi.replace(/^http/,'ws')+'/rooms');ws=socket;
   const slow=setTimeout(()=>{if(socket.readyState===WebSocket.CONNECTING)socket.close();},12000);
   socket.addEventListener('open',()=>{clearTimeout(slow);if(ws===socket&&pending)send(pending);});
   socket.addEventListener('message',e=>{
    if(ws!==socket)return;
    let m;try{m=JSON.parse(e.data);}catch{return;}
    // Existing invite codes continue to work after moving new series to v3.
    if(m.type==='error'&&m.message==='Esa sala no existe o ya se cerró.'
       &&pending?.type==='join'&&pending.v===3&&allowLegacyRoom){
     ws=null;socket.close();pending.v=2;activeApi=previous;
     fetch(activeApi+'/healthz',{cache:'no-store'}).catch(()=>{});
     connect();return;
    }
    receive(m);
   });
   socket.addEventListener('close',()=>{
    clearTimeout(slow);if(ws!==socket)return;
    if(inRoom){quit(tr('Se perdió la conexión con la sala.'));return;}
    retry=setTimeout(connect,2500);
   });
  };
  fetch(api+'/healthz',{cache:'no-store'}).catch(()=>{});
  connect();
 });
 function quit(message=''){
  send({type:'leave'});clearSocket();inRoom=false;host=false;token=null;
  if(online.active){
   online.active=false;n=localN;registration();document.body.classList.remove('online-play');visible('#online-strip',false);
   if($('#finish').open)$('#finish').close();
   visible('#rematch-status',false);$('#replay').hidden=false;$('#replay').disabled=false;$('#replay').textContent=tr('REVANCHA ↗');$('#setup').textContent=tr('CAMBIAR JUGADORES');
   $('#setup').click();
  }
  if(message)open('join',code,message);else if(dialog.open)dialog.close();
 }
 $('#online-close').addEventListener('click',()=>quit());
 $('#online-exit').addEventListener('click',()=>quit());
 dialog.addEventListener('cancel',e=>{e.preventDefault();quit();});
 $('#online-copy').addEventListener('click',async()=>{
  const link=new URL(location.pathname,location.origin);link.searchParams.set('sala',code);link.searchParams.set('red','3');
  try{await navigator.clipboard.writeText(link.href);log(tr('Enlace copiado.'));}
  catch{log(tr('Comparte este código: {code}',{code}));}
 });
 $('#online-start').addEventListener('click',()=>{audioReady();send({type:'start'});void enterFullscreen();});
 const auto=initialQuery.get('sala');if(/^\d{6}$/.test(auto||'')){open('join',auto);allowLegacyRoom=initialQuery.get('red')!=='3';history.replaceState(null,'',location.pathname);}
 function begin(m){
  resetSeriesScreen();
  if(dialog.open)dialog.close();if($('#finish').open)$('#finish').close();
  if(!online.active)localN=n;
  online.active=true;online.me=m.me;host=m.host;token=null;stamp=0;online.beat=0;lastLive=-1;questionKey='';shownStatus='';submittedQuestion=null;
  n=m.names.length;W=m.w;H=m.h;quizMode=m.mode;turnStyle=m.turn;question=null;toastUntil=0;fxEnd=0;sparks=[];rings=[];
  riders=m.names.map((name,i)=>({id:i,name,color:colors[i],speedPct:0,correct:0,creditUntil:0,alive:true,x:0,y:0,d:3,heading:0,trail:[]}));
  $('#dock-mode').textContent=quizMode==='math'?tr('TABLAS DEL 1 AL 10'):tr('OÍDO MUSICAL');
  $('#dock-idle span').textContent=tr('Siguiente pregunta en breve');$('#clock').textContent='00:45';
  $('#callout').hidden=true;questionVisible(false);resetDeck();
  document.body.classList.add('online-play');visible('#online-strip',true);
  $('#online-you').textContent=tr('Sala {code} · Tú: {name}',{code,name:m.names[m.me]});$('#online-you').style.color=colors[m.me];
  visible('#rematch-status',false);$('#replay').hidden=false;$('#replay').disabled=false;$('#replay').textContent=tr('REVANCHA ↗');$('#setup').textContent=tr('SALIR DE LA SALA');
  setMode('count');controls();resize();window.scrollTo(0,0);
 }
 function showQuestion(q,t){
  if(!q){if(question){question=null;questionKey='';questionVisible(false);}return;}
  const key=q.id+':'+q.stage;
  const changed=key!==questionKey;
  // During the result the server sends the product, not the original proposition.
  // Keep the proposition received while this question was active; never show the product.
  const proposal=q.kind!=='math'?undefined:q.stage!=='done'?q.value:question?.id===q.id?question.proposal:undefined;
  questionKey=key;question={...q,proposal,attempts:new Set(q.attempts),closes:t+q.ms};
  if(q.id===submittedQuestion)question.attempts.add(online.me);
  if(!changed)return;
  questionVisible(true);visible('#staff',q.kind==='ear'&&q.stage!=='ready');
  visible('#math-statement',q.kind==='math'&&q.stage!=='ready'&&Number.isFinite(proposal));
  if(q.stage==='ready'){
   $('#cue').textContent=q.kind==='math'?tr('DUELO DE TABLAS'):tr('DUELO DE OÍDO');
   $('#question').textContent=q.kind==='math'?tr('Prepárate para calcular'):tr('Prepárate para escuchar');
   $('#progress').style.transform='scaleX(1)';
  }else{
   if(q.kind==='math'){
    $('#math-statement').textContent=Number.isFinite(proposal)?q.a+' × '+q.b+' = '+proposal:'';
    $('#question').textContent=q.stage==='open'?tr('¿Es correcta la multiplicación?'):'';
   }else{
    setNote(q.shown);
    $('#staff').setAttribute('aria-label',tr('Nota escrita: {note}',{note:tr(notes[q.shown])}));
    $('#question').textContent=q.stage==='open'?tr('¿Es la nota que suena?'):'';
    if(q.stage==='open')playQuizNote(pitches[q.heard]);
   }
   $('#cue').textContent=q.stage==='open'?tr('VERDADERO O FALSO'):q.winner!=null?tr('⚡ {name} ACERTÓ',{name:riders[q.winner].name}):tr('FIN DEL DUELO');
   if(q.stage==='done')showVerdict(q.kind==='math'?(Number.isFinite(proposal)?proposal===q.a*q.b:undefined):q.shown===q.heard);
   $('#progress').style.transform=q.stage==='done'?'scaleX(0)':'scaleX(1)';
  }
 }
 function update(m){
  if(!online.active)return;
  const t=performance.now();
  if(m.phase==='race'&&mode==='count')setMode('race');
  const count=stamp===0;
  if(m.phase==='count'){
   const beat=Math.ceil(m.go/800);
   if(beat!==online.beat||count){online.beat=beat;if(beat<=3&&beat>0)tone(beat===1?67:62,.16,0,.18);}
  }else if(mode==='race'&&online.beat>0){online.beat=0;tone(74,.17,0,.18);}
  startAt=t+m.go;stamp=t;remaining=m.rem;
  let live=0;
  for(const [i,row] of m.players.entries()){
   const p=riders[i],[x,y,heading,alive,speed,correct,credit,offset,tail,direction]=row;
   const from=count||!alive?[x,y]:online.position(p,t);
   Object.assign(p,{from,x,y,heading,alive,speedPct:speed,correct,creditUntil:credit?t+200:0,steer:direction==null?null:{direction,released:false},arrived:t});
   p.trail.splice(offset,p.trail.length-offset,...tail);if(alive)live++;
  }
  showQuestion(m.q,t);
  const label=mode+'|'+questionKey+'|'+m.players.map(r=>[r[3],r[4],r[6],r[9]].join()).join(';')+'|'+(question?[...question.attempts].join():'');
  if(label!==shownStatus){shownStatus=label;controls();}
  if(live!==lastLive){lastLive=live;$('#live-count').textContent=tr('{count} EN PISTA',{count:live});}
 }
 function fx(m){
  const ridersFor=(m.ids||[]).map(i=>riders[i]).filter(Boolean);
  if(m.kind==='crash'){ridersFor.forEach(p=>burst(p.x,p.y,p.color,66));crashSound();return;}
  if(m.kind==='miss'){
   const p=riders[m.id];burst(p.x,p.y,'#ffb05d',24,true);music?.miss();if(!audio||audio.currentTime>=noteUntil)tone(46,.18,0,.14,'triangle');
   toast(tr('{name} falló · Su moto: +{speed} %',{name:p.name,speed:m.speed}),2200);
  }else if(m.kind==='correct'){
   const p=riders[m.id];burst(p.x,p.y,p.color,14,true);ridersFor.forEach(q=>burst(q.x,q.y,'#ffb05d',24,true));
   fxEnd=performance.now()+230;if(!audio||audio.currentTime>=noteUntil){tone(76,.21,0,.15,'triangle');tone(83,.24,(audio?.currentTime||0)+.095,.12);}
   toast(tr('{name} acertó · Se aceleran los rivales',{name:p.name}),3100);
  }else if(m.kind==='timeout'){
   ridersFor.forEach(p=>burst(p.x,p.y,'#ffb05d',24,true));music?.miss();toast(tr('Se acabó el tiempo · Todas las motos aceleran'),3000);
  }
 }
 function showRematch(m){
  const final=m.seriesChampion!=null;
  const button=$(final?'#new-series':'#replay'),note=$('#rematch-status'),votes=m.votes||[];
  $('#replay').hidden=final;$('#new-series').hidden=!final;
  const accepted=votes.includes(online.me),rival=votes.find(id=>id!==online.me);
  button.hidden=false;button.disabled=!m.ready||accepted;
  button.textContent=final
   ?accepted?tr('ESPERANDO NUEVA SERIE'):rival!=null?tr('ACEPTAR NUEVA SERIE'):tr('NUEVA SERIE ↗')
   :accepted?tr('ESPERANDO REVANCHA'):rival!=null?tr('ACEPTAR REVANCHA'):tr('REVANCHA ↗');
  const tally=m.total>2?' · '+tr('{count} de {total} listos',{count:votes.length,total:m.total}):'';
  if(final){
   if(!m.ready)note.textContent=tr('Ya no queda otro jugador en la sala.');
   else if(accepted)note.textContent=tr('Esperando a que el resto acepte')+tally;
   else if(rival!=null)note.textContent=tr('{name} propone una nueva serie',{name:riders[rival].name})+tally;
   else note.textContent=m.left?tr('{name} salió de la sala.',{name:m.left}):'';
  }else if(!m.ready)note.textContent=m.left?tr('{name} salió de la sala. No hay revancha.',{name:m.left}):tr('Ya no queda otro jugador en la sala.');
  else if(accepted)note.textContent=tr('Esperando a que el resto acepte')+(mfLanguage==='zh-Hant'?'。':'.')+tally;
  else if(rival!=null)note.textContent=tr('{name} ha pedido revancha',{name:riders[rival].name})+(mfLanguage==='zh-Hant'?'。':'.')+tally;
  else note.textContent=m.left?tr('{name} salió. Podéis pedir otra revancha.',{name:m.left}):'';
  visible('#rematch-status',!!note.textContent);
 }
 function receive(m){
  if(m.type==='error'){if(pending){clearSocket();$('#online-submit').disabled=false;$('#online-close').textContent=tr('Volver');}log(m.message);return;}
  if(m.type==='closed'){quit(m.message);return;}
  if(m.type==='joined'){host=m.host;inRoom=true;pending=null;return;}
  if(m.type==='lobby'){
   code=m.code;form.hidden=true;
   if(!host){
    const first=!dialog.classList.contains('guest-waiting');
    room.hidden=true;dialog.classList.add('guest-waiting');log('');
    $('#online-title').textContent=tr('Esperando a que el anfitrión empiece la partida');
    if(first)$('#online-title').focus();
    return;
   }
   const count=m.members.length;
   const arrival=count>lobbyCount&&count>1?m.members[count-1]:null;
   lobbyCount=count;room.hidden=false;$('#online-title').textContent=tr('Sala online');$('#online-close').textContent=tr('Salir de la sala');$('#online-code-show').textContent=code;
   $('#online-rules').textContent=(m.mode==='math'?tr('Tablas del 1 al 10'):tr('Oído musical')+' · '+m.notes.map(i=>tr(notes[i])).join(', '))+' · '+(m.turn==='snap'?tr('Giro de 90°'):tr('Giro progresivo'));
   $('#online-roster').replaceChildren(...m.members.map((name,i)=>{const li=document.createElement('li');li.textContent=name+(i===0?' · '+tr('anfitrión'):'');li.style.color=colors[i];return li;}));
   $('#online-start').hidden=false;$('#online-start').disabled=count<2;
   const banner=$('#online-arrival');
   visible('#online-arrival',count>1);
   banner.textContent=arrival?tr('✓ Se ha unido {name} · {count} de 4 jugadores',{name:arrival,count}):tr('{count} de 4 jugadores en la sala',{count});
   log(count<2?tr('Comparte el código y espera a otro jugador.'):'');
   return;
  }
  if(m.type==='begin'){begin(m);return;}
  if(!online.active)return;
  if(m.type==='state')update(m);
  if(m.type==='event')fx(m);
  if(m.type==='finish'){
   end(m.ids.map(i=>riders[i]),m.wins,m.seriesChampion);
   showRematch(m);
  }
  if(m.type==='rematch-state')showRematch(m);
 }
 online={
  active:false,me:0,beat:0,
  position(p,t){const f=Math.max(0,Math.min(1,(t-(p.arrived||t))/55)),from=p.from||[p.x,p.y];return [from[0]+(p.x-from[0])*f,from[1]+(p.y-from[1])*f];},
  frame(t){
   if(mode==='race'&&stamp){
    const sec=Math.max(0,Math.ceil((remaining-Math.min(210,t-stamp))/1000)),label='00:'+String(sec).padStart(2,'0');
    if($('#clock').textContent!==label)$('#clock').textContent=label;
    if(question?.stage==='open')$('#progress').style.transform='scaleX('+Math.max(0,Math.min(1,(question.closes-t)/4200))+')';
   }
  },
  steer(d,key,tap){token=key;send({type:'steer',d,tap});},
  release(key){if(token!==null&&(key===null||key===token)){token=null;send({type:'release'});}},
  answer(value){
   const q=question;
   if(mode!=='race'||q?.stage!=='open'||submittedQuestion===q.id||q.attempts.has(online.me)
      ||!riders[online.me]?.alive||performance.now()>=q.closes||ws?.readyState!==WebSocket.OPEN)return;
   send({type:'answer',id:q.id,value});
   submittedQuestion=q.id;q.attempts.add(online.me);controls();
   // Only the player who answered sees this early result. Everybody else can still answer.
   showVerdict(q.kind==='math'?(Number.isFinite(q.proposal)?q.proposal===q.a*q.b:undefined):q.shown===q.heard);
  },
  rematch(){if(!seriesFinished&&!$('#replay').disabled){audioReady();send({type:'rematch'});}},
  newSeries(){if(seriesFinished&&!$('#new-series').disabled){audioReady();send({type:'new-series'});}},
  leave:quit
 };
})();
