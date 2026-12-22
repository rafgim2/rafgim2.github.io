(()=>{
 'use strict';
 const localhost=['localhost','127.0.0.1'].includes(location.hostname);
 const api=localhost?'http://'+location.hostname+':10000':'https://multi-frost-salas.onrender.com';
 const dialog=document.createElement('dialog');dialog.id='rebote-online-dialog';dialog.setAttribute('aria-labelledby','rebote-room-title');
 dialog.innerHTML='<section><p class="eyebrow">REBOTE FLIP · ONLINE</p><h2 id="rebote-room-title">Jugar online</h2><p id="rebote-room-help">Cada jugador juega desde su dispositivo. La sala es para 2–4 jugadores.</p><div data-online-entry><button type="button" class="primary" data-create>Crear sala</button><form data-join><label>Código de sala<input inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" required></label><button type="submit" class="secondary">Unirse</button></form></div><div data-online-lobby hidden><p>Código de sala <output data-code></output></p><button type="button" data-copy class="secondary">Copiar código</button><ol data-players></ol><button type="button" data-start class="primary">Empezar partida</button><p data-wait hidden>Esperando a que el anfitrión empiece.</p></div><p data-status role="status"></p><button type="button" data-close class="secondary">Volver</button></section>';
 document.body.append(dialog);
 const toast=document.createElement('p');toast.id='rebote-online-connection';toast.setAttribute('role','status');toast.hidden=true;document.body.append(toast);
 const $=sel=>dialog.querySelector(sel);
 const emit=(type,detail)=>document.dispatchEvent(new CustomEvent(type,{detail}));
 const status=msg=>{$('[data-status]').textContent=msg;};
 let settings={},ws=null,token=null,code='',raw=null,queue=null,latest=null,retry=null,timeout=null,clock=null,offset=null,busy=false,resuming=false,reconnectUntil=0,stagedScore=null;
 function send(m){if(ws?.readyState!==WebSocket.OPEN)return false;ws.send(JSON.stringify(m));return true;}
 function connection(connected){
  emit('rebote-online-connection',{connected});
  toast.hidden=connected||!token;
  toast.textContent=toast.hidden?'':'Intentando volver a la sala…';
 }
 function paint(){
  const entry=$('[data-online-entry]'),lobby=$('[data-online-lobby]');
  entry.hidden=!!raw;lobby.hidden=!raw;
  $('[data-create]').disabled=busy;$('[data-join] button').disabled=busy;$('[data-join] input').disabled=busy;
  $('[data-close]').textContent=raw?'Salir de la sala':'Volver';
  if(!raw)return;
  $('[data-code]').textContent=raw.code;
  const host=raw.hostId===raw.selfId;
  $('[data-start]').hidden=!host;$('[data-wait]').hidden=host;
  $('[data-start]').disabled=raw.players.length<2||raw.players.some(p=>!p.connected)||!ready();
  $('[data-players]').replaceChildren(...raw.players.map(p=>{
   const li=document.createElement('li');
   li.textContent='Jugador '+(p.index+1)+(p.id===raw.hostId?' · Anfitrión':'')+(p.id===raw.selfId?' · Tú':'')+(p.connected?'':' · Reconectando');return li;
  }));
 }
 function ready(){return ws?.readyState===WebSocket.OPEN&&!!token&&!resuming&&!!raw;}
 function ping(){if(!clock&&send({t:'ping'}))clock={at:Date.now()};}
 function syncTime(value,receive){
  if(clock){
   const midpoint=(clock.at+receive)/2,estimate=value-midpoint;
   if(receive-clock.at<1500)offset=offset===null?estimate:Math.round(offset*.55+estimate*.45);
   clock=null;
  }
 }
 function distribute(room){
  const before=raw?.phase;raw=room;
  if(room.phase==='lobby')paint();
  else if(dialog.open)dialog.close();
  const o=offset??(room.serverNow-Date.now());
  latest={...room,serverStartAt:room.startAt,serverFinishAt:room.finishAt,startAt:room.startAt==null?null:room.startAt-o,finishAt:room.finishAt==null?null:room.finishAt-o,nextAt:room.nextAt==null?null:room.nextAt-o};
  if(stagedScore){
   const self=room.players.find(p=>p.id===room.selfId);
   if(room.phase!=='playing'||room.roundId!==stagedScore.roundId||self?.score>=stagedScore.score)stagedScore=null;
   else if(before===room.phase&&self?.score===stagedScore.score-1&&stagedScore.retry){stagedScore.retry=false;send({t:'score',score:stagedScore.score,roundId:stagedScore.roundId});}
  }
  emit('rebote-online-state',latest);
 }
 function release(notify=true){
  const s=ws;ws=null;clearTimeout(retry);clearTimeout(timeout);retry=null;
  if(s?.readyState<=WebSocket.OPEN){if(notify&&s.readyState===WebSocket.OPEN)s.send(JSON.stringify({t:'leave'}));s.close();}
  token=null;code='';raw=null;latest=null;queue=null;clock=null;offset=null;busy=false;resuming=false;reconnectUntil=0;stagedScore=null;
  connection(false);paint();
 }
 function leave(){release();if(dialog.open)dialog.close();}
 function failed(msg){
  const wasPlaying=raw&&raw.phase!=='lobby';
  release(false);
  if(wasPlaying){emit('rebote-online-ended',{message:msg});toast.textContent=msg;toast.hidden=false;setTimeout(()=>{if(!token)toast.hidden=true;},6500);}
  else{if(!dialog.open)dialog.showModal();status(msg);}
 }
 function connect(){
  const limit=reconnectUntil;
  if(Date.now()>limit){failed(token?'No se pudo volver a la sala.':'No se pudo conectar. Inténtalo otra vez.');return;}
  const socket=new WebSocket(api.replace(/^http/,'ws')+'/rebote-flash');ws=socket;
  timeout=setTimeout(()=>{if(ws===socket&&socket.readyState===WebSocket.CONNECTING)socket.close();},10_000);
  socket.onopen=()=>{
   if(ws!==socket)return;
   clearTimeout(timeout);
   ping();
   if(token){resuming=true;send({t:'resume',code,token});}
   else if(queue)send(queue);
  };
  socket.onmessage=event=>{
   if(ws!==socket)return;
   let m;try{m=JSON.parse(event.data);}catch{return;}
   if(m.t==='pong'){syncTime(m.serverNow,Date.now());return;}
   if(m.t==='session'){
    token=m.token;code=m.code;busy=false;queue=null;return;
   }
   if(m.t==='state'){
    const resumed=resuming;
    resuming=false;status('');distribute(m.room);
    if(resumed||m.room.phase==='lobby')connection(true);
    return;
   }
   if(m.t==='error'){
    if(resuming||m.code==='expired'){failed(m.message);return;}
    if(!token){failed(m.message);return;}
    status(m.message);
   }
  };
  socket.onerror=()=>{};
  socket.onclose=()=>{
   if(ws!==socket)return;ws=null;clearTimeout(timeout);clock=null;
   if(token&&!resuming)reconnectUntil=Date.now()+32_000;
   if(stagedScore)stagedScore.retry=true;
   resuming=!!token;connection(false);
   if(dialog.open)status(token?'Volviendo a la sala…':'Conectando… El servidor puede tardar un poco en arrancar.');
   if(token||queue)retry=setTimeout(connect,1200);
   else failed('Se perdió la conexión con la sala.');
  };
 }
 function request(m){
  if(busy||token)return;
  release(false);busy=true;queue=m;reconnectUntil=Date.now()+85_000;paint();
  status('Conectando… El servidor puede tardar un poco en arrancar.');
  fetch(api+'/rebote-flash/healthz',{cache:'no-store'}).catch(()=>{});
  connect();
 }
 function open(next={}){
  settings=next;
  if(!dialog.open)dialog.showModal();
  status('');paint();
  $('[data-create]').focus();
 }
 $('[data-create]').onclick=()=>request({t:'create',kind:settings.kind,max:Number(settings.max),obstacles:settings.obstacles===true,single:true});
 $('[data-join] input').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6);});
 $('[data-join]').addEventListener('submit',e=>{e.preventDefault();const n=$('[data-join] input').value;if(/^\d{6}$/.test(n))request({t:'join',code:n,single:true});});
 $('[data-start]').onclick=()=>{if(ready())send({t:'start'});};
 $('[data-close]').onclick=leave;
 $('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(code);status('Código copiado.');}catch{status('Comparte este código: '+code);}};
 dialog.addEventListener('cancel',e=>{e.preventDefault();leave();});
 setInterval(()=>{if(ready())ping();},7000);
 window.ReboteOnline={open,leave,connected:ready,reportGolden({roundId}){
  if(!ready()||raw.phase!=='playing'||raw.golden!==true||raw.roundId!==roundId)return false;
  return send({t:'golden-hit',roundId});
 },reportScore({score,roundId}){
  if(!ready()||raw.phase!=='playing'||raw.roundId!==roundId)return false;
  const sent=send({t:'score',score,roundId});if(sent)stagedScore={score,roundId,retry:false};
  return sent;
 }};
})();
