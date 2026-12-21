'use strict';
const {randomInt,randomUUID}=require('node:crypto');

module.exports=function attachRebote(wss,opts={}){
 const roundMs=opts.roundMs??30_000, between=opts.between??4000, reconnectMs=opts.reconnectMs??35_000;
 const capacity=opts.capacity??16, rooms=new Map(), clients=new Set();
 const emit=(ws,message)=>{if(ws?.readyState!==1)return;if(ws.bufferedAmount>64_000){ws.terminate();return;}ws.send(JSON.stringify(message));};
 const error=(ws,code,message)=>emit(ws,{t:'error',code,message});
 function publish(room){
  for(const p of room.players){
   if(!p.ws)continue;
   emit(p.ws,{t:'state',room:{code:room.code,phase:room.phase,kind:room.kind,max:room.max,obstacles:room.obstacles,round:room.round,roundId:room.roundId,startAt:room.startAt,finishAt:room.finishAt,nextAt:room.nextAt,serverNow:Date.now(),selfId:p.id,hostId:room.hostId,winnerId:room.winnerId,roundWinnerId:room.roundWinnerId,players:room.players.map(x=>({id:x.id,index:x.index,score:x.score,wins:x.wins,connected:!!x.ws}))}});
  }
 }
 function distribute(room,ms,callback){
  clearTimeout(room.timer);
  room.timer=setTimeout(()=>{if(rooms.get(room.code)===room)callback(room);},ms);
  room.timer.unref?.();
 }
 function remove(room,p){
  if(p.ws){p.ws.member=null;p.ws=null;}
  room.players=room.players.filter(x=>x!==p);
  if(!room.players.length){clearTimeout(room.timer);rooms.delete(room.code);return;}
  if(room.hostId===p.id)room.hostId=room.players.find(x=>x.ws)?.id??room.players[0].id;
  if(room.phase==='lobby')room.players.forEach((x,i)=>x.index=i);
  else if(room.players.length===1&&room.phase!=='finished'){
   clearTimeout(room.timer);room.phase='finished';room.winnerId=null;room.roundWinnerId=null;room.nextAt=null;
  }
  room.touched=Date.now();publish(room);
 }
 function detach(ws,retire=false){
  const m=ws.member;ws.member=null;
  if(!m||m.player.ws!==ws)return;
  m.player.ws=null;
  if(retire)remove(m.room,m.player);
  else{m.player.disconnected=Date.now();publish(m.room);}
 }
 function bind(ws,room,p){
  p.ws=ws;p.disconnected=0;ws.member={room,player:p};room.touched=Date.now();
  emit(ws,{t:'session',code:room.code,token:p.token});publish(room);
 }
 function enter(ws,room){
  const p={id:randomUUID(),token:randomUUID(),index:room.players.length,score:0,wins:0,last:0,ws:null,disconnected:0};
  room.players.push(p);room.hostId??=p.id;bind(ws,room,p);
 }
 function allocate(){
  for(let n=0;n<40;n++){const code=String(randomInt(100000,1000000));if(!rooms.has(code))return code;}
 }
 function startRound(room){
  if(room.players.length<2)return;
  room.phase='playing';room.round++;room.roundId=randomUUID();room.startAt=Date.now()+650;room.finishAt=room.startAt+roundMs;room.nextAt=null;room.winnerId=null;room.roundWinnerId=null;
  for(const p of room.players){p.score=0;p.last=0;}
  room.touched=Date.now();publish(room);distribute(room,650+roundMs,finishRound);
 }
 function finishRound(room){
  if(room.phase!=='playing')return;
  const best=Math.max(...room.players.map(p=>p.score));
  const leaders=room.players.filter(p=>p.score===best);
  const winner=leaders.length===1?leaders[0]:null;
  if(winner)winner.wins++;
  const champion=room.players.find(p=>p.wins>=2);
  room.roundWinnerId=winner?.id??null;room.nextAt=null;room.touched=Date.now();
  if(champion||room.round>=3){room.phase='finished';room.winnerId=champion?.id??null;}
  else{room.phase='round';room.winnerId=room.roundWinnerId;room.nextAt=Date.now()+between;distribute(room,between,startRound);}
  publish(room);
 }
 function command(ws,m){
  const now=Date.now(),member=ws.member;
  if(m.t==='ping'){emit(ws,{t:'pong',serverNow:now});return;}
  if(!member){
   if(m.t==='create'){
    if(rooms.size>=capacity)return error(ws,'capacity','No hay sitio para más salas ahora mismo.');
    const code=allocate();if(!code)return error(ws,'capacity','No se pudo reservar un código.');
    const room={code,players:[],phase:'lobby',round:0,roundId:null,startAt:null,finishAt:null,nextAt:null,winnerId:null,roundWinnerId:null,touched:now,kind:['times','mixed','notes'].includes(m.kind)?m.kind:'times',max:[20,40,60,100].includes(m.max)?m.max:20,obstacles:m.obstacles===true};
    rooms.set(code,room);room.hostId=null;enter(ws,room);return;
   }
   if((m.t==='join'||m.t==='resume')&&typeof m.code==='string'&&/^\d{6}$/.test(m.code)){
    const room=rooms.get(m.code);if(!room)return error(ws,'missing','Esa sala no existe o ya se cerró.');
    if(m.t==='resume'){
     const p=typeof m.token==='string'&&room.players.find(x=>x.token===m.token);
     if(!p||(!p.ws&&now-p.disconnected>reconnectMs))return error(ws,'expired','Ya no puedes volver a esa sala.');
     if(p.ws&&p.ws!==ws){const old=p.ws;old.member=null;old.close(1000);}
     bind(ws,room,p);return;
    }
    if(room.phase!=='lobby')return error(ws,'started','Esta serie ya ha empezado.');
    if(room.players.length>=4)return error(ws,'full','La sala ya tiene cuatro jugadores.');
    enter(ws,room);return;
   }
   return error(ws,'command','La petición de sala no es válida.');
  }
  const {room,player}=member;
  if(m.t==='leave'){detach(ws,true);ws.close(1000);return;}
  if(m.t==='start'){
   if(player.id!==room.hostId||room.phase!=='lobby')return;
   if(room.players.length<2||room.players.some(p=>!p.ws))return error(ws,'players','Espera a que haya al menos dos jugadores conectados.');
   startRound(room);return;
  }
  if(m.t==='score'&&room.phase==='playing'&&room.roundId===m.roundId&&now>=room.startAt&&now<room.finishAt){
   if(!Number.isInteger(m.score)||m.score!==player.score+1||m.score>120||now-player.last<130)return;
   player.score=m.score;player.last=now;publish(room);
  }
 }
 wss.on('connection',ws=>{
  clients.add(ws);ws.member=null;ws.alive=true;ws.since=Date.now();let at=ws.since,quota=0;
  ws.on('pong',()=>{ws.alive=true;});
  ws.on('close',()=>{clients.delete(ws);detach(ws);});
  ws.on('error',()=>ws.terminate());
  ws.on('message',(data,binary)=>{
   if(binary||data.length>1024)return ws.close(1003);
   const now=Date.now();if(now-at>=1000){at=now;quota=0;}
   if(++quota>15)return ws.close(1008);
   try{const m=JSON.parse(data.toString());if(m&&typeof m==='object'&&!Array.isArray(m))command(ws,m);}catch{}
  });
 });
 const expiry=setInterval(()=>{
  const now=Date.now();
  for(const room of rooms.values()){
   if(now-room.touched>15*60_000){
    clearTimeout(room.timer);rooms.delete(room.code);
    for(const p of room.players)if(p.ws){error(p.ws,'expired','La sala ha caducado.');p.ws.member=null;p.ws.close(1000);}
    continue;
   }
   for(const p of [...room.players])if(!p.ws&&now-p.disconnected>reconnectMs)remove(room,p);
  }
 },opts.sweepMs??1000);expiry.unref();
 const heartbeat=setInterval(()=>{
  for(const ws of clients){if(!ws.alive||(!ws.member&&Date.now()-ws.since>60_000)){ws.terminate();continue;}ws.alive=false;ws.ping();}
 },15000);heartbeat.unref();
 wss.once('close',()=>{clearInterval(expiry);clearInterval(heartbeat);for(const r of rooms.values())clearTimeout(r.timer);rooms.clear();});
};
