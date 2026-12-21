'use strict';
(()=>{
const local=['localhost','127.0.0.1'].includes(location.hostname);
const endpoint=local?'http://'+location.hostname+':10000':'https://multi-frost-salas.onrender.com';
let ws=null,room=null,request=null,retry=0,attempt=0,flight=null,pendingQuestion=null,endsTimer=0,userRequested=false,lastScores=[];
const isArithmetic=mode=>mode==='sum'||mode==='add';
const modeText={sum:'Sumas',multiply:'Multiplicaciones',add:'Sumas y restas',music:'Lectura musical'};
const node=id=>document.getElementById(id);
function status(message){node('onlineStatus').textContent=message}
function send(m){if(ws?.readyState!==WebSocket.OPEN)return false;ws.send(JSON.stringify(m));return true}
function busy(value){for(const id of ['createFrostRoom','joinFrostRoom'])node(id).disabled=value}
function stopSocket(){
 attempt++;clearTimeout(retry);clearTimeout(endsTimer);request=null;room=null;flight=null;pendingQuestion=null;
 const old=ws;ws=null;if(old&&old.readyState<=WebSocket.OPEN)old.close();
 busy(false);
}
function open(){
 stopSocket();userRequested=true;switchView('online');useTune('menu');showRoom();
 const current=node('mode').value||'sum';
 node('onlineCurrentMode').textContent='Reto al crear: '+modeText[current]+(isArithmetic(current)?' hasta '+node('sumLimit').value:'')+' · Se cambia en Configuración.';
 status('Crea una sala o introduce el código que te han dado.');
 node('createFrostRoom').focus();
 fetch(endpoint+'/healthz',{cache:'no-store',signal:AbortSignal.timeout(30_000)}).catch(()=>{});
}
function exit(){
 userRequested=false;stopSocket();menu(false);
}
function fail(message){
 stopSocket();switchView('online');useTune('menu');showRoom();status(message);
}
function connect(packet){
 if(!userRequested||request||room)return;
 request=packet;busy(true);status('Conectando… El servidor puede tardar un momento en arrancar.');
 const generation=++attempt,start=performance.now();
 function trySocket(){
  if(generation!==attempt||!request)return;
  if(performance.now()-start>48_000){fail('No se pudo conectar. Puedes intentarlo otra vez.');return}
  const link=new WebSocket(endpoint.replace(/^http/,'ws')+'/rooms');ws=link;
  const timeout=setTimeout(()=>{if(link.readyState===WebSocket.CONNECTING)link.close()},11000);
  link.onopen=()=>{clearTimeout(timeout);if(generation===attempt){status('Conectado. Comprobando la sala…');send(packet)}};
  link.onmessage=e=>{if(generation!==attempt)return;let m;try{m=JSON.parse(e.data)}catch{return}receive(m)};
  link.onclose=()=>{
   clearTimeout(timeout);if(generation!==attempt)return;
   ws=null;
   if(room){fail('Se ha perdido la conexión. Crea una sala o vuelve a unirte con el código.');return}
   if(request)retry=setTimeout(trySocket,1600);
  };
 }
 trySocket();
}
function showRoom(){
 node('onlineForms').hidden=!!room;node('onlineLobby').hidden=!room;
 if(!room)return;
 const players=room.players.filter(p=>p.connected);
 node('frostRoomCode').textContent=room.code;
 const c=room.config,detail=isArithmetic(c.mode)?' hasta '+c.sumLimit:'';
 node('frostRoomMode').textContent=modeText[c.mode]+detail+' · '+players.length+'/'+c.max+' jugadores';
 const rows=players.map((p,i)=>{
  const item=document.createElement('li');item.textContent=playerLabel(i)+(p.id===room.me?' (tú)':'');item.style.setProperty('--color',playerColors[i]);return item;
 });
 node('frostRoomPlayers').replaceChildren(...rows);
 node('frostRoomStart').hidden=!room.host;node('frostRoomStart').disabled=players.length<2;
 status(room.host?(players.length<2?'Comparte el código y espera a que se una alguien.':'Cuando estéis listos, inicia la partida.'):'Esperando a que el anfitrión empiece.');
}
function goRoom(){
 if(!room){exit();return}
 clearTimeout(endsTimer);act++;cancelAnimationFrame(clockRaf);clearTimeout(finalTimer);
 node('lanes').replaceChildren();switchView('online');useTune('menu');showRoom();
}
function updateScores(players){
 const live=node('frostOnlineScores');if(!room)return;
 lastScores=players;
 live.replaceChildren(...players.map((p,i)=>{
  const el=document.createElement('li'),n=document.createElement('span'),score=document.createElement('b');
  el.style.setProperty('--color',playerColors[i]);n.textContent=playerLabel(i)+(p.id===room.me?' (tú)':p.connected?'':' · salió');
  score.textContent=String(p.id===room.me&&flight?flight.p.points:p.score);el.append(n,score);return el;
 }));
}
function paintOnline(p,q){
 pendingQuestion=null;
 p.q=q;
 if(q.note!==undefined)p.q.result=noteNames[q.note];
 paintQuestion(p);
 resize(p);
}
function startOnline(m){
 act++;cancelAnimationFrame(clockRaf);clearTimeout(finalTimer);clearTimeout(endsTimer);
 flight=null;pendingQuestion=null;room.state='playing';
 match={run:act,players:[],remote:true};
 const mine=m.players.findIndex(p=>p.id===room.me);
 if(mine<0){fail('No se pudo iniciar esta partida.');return}
 const p={...laneMarkup(mine),name:playerLabel(mine),i:mine,points:0,turn:0,phase:'ready',drag:null};
 p.nameEl.textContent=p.name;match.players.push(p);wire(p);
 const lanes=node('lanes');lanes.replaceChildren(p.el);lanes.dataset.count='1';node('duelCount').textContent='Online';
 node('frostOnlineScores').hidden=false;updateScores(m.players);
 switchView('game');paintOnline(p,m.question);p.phase='ready';p.launcher.setAttribute('hidden','');
 const t=performance.now(),from=t+Math.max(0,m.startsAt-m.serverNow),run=act;
 deadline=t+Math.max(0,m.endsAt-m.serverNow);
 node('clock').className='clock';node('meter').style.transform='scaleX(1)';
 musicUnlocked=true;useTune('game',true);
 function countdown(now){
  if(run!==act||phase!=='game')return;
  const left=from-now;
  if(left>0){const value=String(Math.ceil(left/1000));node('clock').textContent=value;p.hint.textContent='Prepárate · '+value;clockRaf=requestAnimationFrame(countdown);return}
  p.phase='aim';p.launcher.removeAttribute('hidden');p.hint.textContent='Desliza y suelta';tone([450,630]);tick(now);
 }
 clockRaf=requestAnimationFrame(countdown);
}
function resultSide(m){
 if(!flight||flight.id!==m.id)return;
 flight.result=m;finishShot();
}
function finishShot(){
 if(!flight?.landed||!flight.result)return;
 const {p,i,landing,run,result}=flight;flight=null;
 if(run!==act||phase==='done'||phase==='menu')return;
 p.q.result=result.result;p.points=result.score;resolve(p,i,landing,result.win,run);
 if(result.win){const pRow=lastScores.find(item=>item.id===room?.me);if(pRow)pRow.score=result.score;updateScores(lastScores)}
 if(pendingQuestion)paintOnline(p,pendingQuestion);
}
function showEnd(players){
 if(!room||!match?.remote)return;
 clearTimeout(endsTimer);cancelAnimationFrame(clockRaf);
 const r=players.map((p,i)=>({...p,name:playerLabel(i)})).sort((a,b)=>b.score-a.score);
 node('winner').textContent=r.length>1&&r[0].score===r[1].score?'¡Empate!':'¡Gana '+r[0].name+'!';
 node('rank').replaceChildren(...r.map(p=>{
  const el=document.createElement('li'),n=document.createElement('span'),cnt=document.createElement('strong');
  n.textContent=p.name;cnt.textContent=p.score+(p.score===1?' acierto':' aciertos');el.append(n,cnt);return el;
 }));
 node('new').textContent='Salir de la sala';node('again').textContent='Volver a la sala';
 switchView('done');useTune('menu');tone([490,610,780,1050]);
}
function receive(m){
 if(m.t==='error'){
  if(!room){stopSocket();showRoom()}status(m.message);return;
 }
 if(m.t==='room'){
  request=null;room=m;busy(false);
  if(phase==='online')showRoom();
  if(phase==='game'&&match?.remote)updateScores(m.players);
  return;
 }
 if(!room)return;
 if(m.t==='start'){startOnline(m);return}
 if(!match?.remote)return;
 if(m.t==='scores'){if(phase==='game')updateScores(m.players);return}
 if(m.t==='result'){resultSide(m);return}
 if(m.t==='question'&&phase==='game'){
  if(flight)pendingQuestion=m.question;
  else paintOnline(match.players[0],m.question);
  return;
 }
 if(m.t==='end'){
  if(phase==='game'||phase==='ending'){phase='ending';clearTimeout(endsTimer);endsTimer=setTimeout(()=>showEnd(m.players),380);}
 }
}
window.FrostOnline={
 shot(p,i,landing,animate){
  if(!room||!send({t:'shot',id:p.q.id,i})){fail('Se ha perdido la conexión con la sala.');return}
  flight={id:p.q.id,p,i,landing,run:act,landed:false,result:null};
  animate(()=>{if(flight?.id===p.q.id){flight.landed=true;finishShot()}});
 },
 exit,goRoom
};
node('openOnline').onclick=open;
node('leaveFrostRoom').onclick=exit;
node('createFrostRoom').onclick=()=>connect({t:'create',max:Number(node('onlineMax').value),
 mode:node('mode').value||'sum',level:node('level').value,sumLimit:Number(node('sumLimit').value)});
node('joinFrostRoom').onclick=()=>{
 const code=node('onlineCode').value.trim();
 if(!/^\d{6}$/.test(code)){status('Escribe un código de seis cifras.');node('onlineCode').focus();return}
 connect({t:'join',code});
};
node('onlineCode').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();node('joinFrostRoom').click()}});
node('frostRoomStart').onclick=()=>send({t:'start'});
node('copyFrostCode').onclick=async()=>{if(!room)return;try{await navigator.clipboard.writeText(room.code);status('Código copiado: '+room.code)}catch{status('Código para compartir: '+room.code)}};
})();
