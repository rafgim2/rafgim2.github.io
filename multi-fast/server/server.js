'use strict';
const http=require('node:http');
const {randomInt}=require('node:crypto');
const {WebSocketServer,WebSocket}=require('ws');
const {step,angleDelta,dir,W,H}=require('./physics');
const arithmetic=require('./arithmetic');
const FRAME=1000/120, MATCH=45000, MAX_ROOMS=24, PROTOCOL=3, SERIES_GOAL=3;
const rooms=new Map(), facts=Array.from({length:10},(_,i)=>Array.from({length:10-i},(_,j)=>[i+1,i+j+1])).flat();
const origin=process.env.MF_ORIGIN||'https://rafgim2.github.io';
const server=http.createServer((req,res)=>{
 if(req.url!=='/healthz'){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':'application/json','Access-Control-Allow-Origin':origin,'Cache-Control':'no-store'});
 res.end(JSON.stringify({ok:true,protocol:PROTOCOL,addSub:true}));
});
const wss=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
server.on('upgrade',(req,socket,head)=>{
 if(req.url!=='/rooms'||req.headers.origin!==origin||wss.clients.size>=120){
  socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;
 }
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));
});
function tell(ws,obj){
 if(ws.readyState!==WebSocket.OPEN)return;
 if(ws.bufferedAmount>131072){ws.terminate();return;}
 ws.send(typeof obj==='string'?obj:JSON.stringify(obj));
}
function broadcast(room,obj){
 const data=JSON.stringify(obj);
 for(const ws of room.members)tell(ws,data);
}
function lobby(room){
 broadcast(room,{type:'lobby',code:room.code,members:room.members.map(p=>p.nick),mode:room.mode,turn:room.turn,notes:room.notes});
}
function err(ws,message){tell(ws,{type:'error',message});}
function name(s){
 return typeof s==='string'?(s.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu,'').trim().slice(0,20)):'';
}
function shuffled(a){
 for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}
 return a;
}
function remove(ws){
 const r=ws.room;if(!r)return;ws.room=null;
 if(ws===r.host){
  rooms.delete(r.code);
  for(const p of r.members){if(p===ws)continue;tell(p,{type:'closed',message:'El anfitrión salió de la sala.'});p.room=null;}
 }else{
  const p=r.riders?.find(p=>p.ws===ws);
  r.members=r.members.filter(s=>s!==ws);
  if(r.phase==='lobby')lobby(r);
  else if(r.phase==='end'){
   r.votes.clear();
   broadcast(r,r.v===1?{type:'replay-ready',ready:r.members.length>=2}:replayState(r,'rematch-state',{left:ws.nick}));
  }else if(p&&(r.phase==='count'||r.phase==='race')){
   const wasAlive=p.alive;p.alive=false;p.steer=null;
   if(wasAlive)event(r,'crash',{ids:[p.id]});
   const left=r.riders.filter(p=>p.alive);
   if(left.length<=1)finish(r,left);
  }
 }
}
function begin(r){
 const now=performance.now();
 r.phase='count';r.start=now+3100;r.end=r.start+MATCH;r.sim=r.start;r.net=0;r.next=r.start+1900;
 r.q=null;r.qid=0;r.bag=[];r.tracks=new Map();r.stamp=0;
 if(!r.facts.length)r.facts=shuffled(facts.slice());
 const seeds=[[.13,.28,3],[.86,.72,1],[.13,.57,3],[.86,.43,1]];
 r.riders=r.members.map((ws,id)=>{
  let [x,y,d]=seeds[id];x=Math.floor(x*W);y=Math.floor(y*H);
  return {ws,id,x,y,d,heading:d===3?0:Math.PI,alive:true,speedPct:0,correct:0,creditUntil:0,steer:null,snapHeading:null,distance:0,trail:[[x,y]],sent:0};
 });
 for(const p of r.riders)tell(p.ws,{type:'begin',mode:r.mode,turn:r.turn,me:p.id,host:p.ws===r.host,names:r.riders.map(q=>q.ws.nick),w:W,h:H});
 snapshot(r,now);
}
function event(r,kind,details={}){broadcast(r,{type:'event',kind,...details});}
function snapshot(r,t){
 const q=r.q, rem=Math.round(Math.max(0,r.end-t));
 const players=r.riders.map(p=>{
  const n=Math.max(0,p.sent-1),trail=p.trail.slice(n).map(([x,y])=>[+x.toFixed(3),+y.toFixed(3)]);p.sent=p.trail.length;
  return [+p.x.toFixed(3),+p.y.toFixed(3),+p.heading.toFixed(4),p.alive,p.speedPct,p.correct,p.creditUntil>t,n,trail,p.steer?.released?null:p.steer?.direction];
 });
 broadcast(r,{type:'state',phase:r.phase,go:Math.round(r.start-t),rem,players,
  q:q&&{id:q.id,stage:q.stage,kind:r.mode,a:q.a,b:q.b,op:q.op,value:q.stage==='done'?q.actual:q.proposal,shown:q.shown,heard:q.stage==='ready'?undefined:q.heard,winner:q.winner,attempts:[...q.attempts],ms:Math.round((q.closes||0)-t)}});
}
function replayState(r,type,extra={}){
 return {type,ready:r.members.length>=2,total:r.members.length,seriesChampion:r.seriesChampion??null,
  votes:r.riders.filter(p=>r.votes.has(p.ws)).map(p=>p.id),...extra};
}
function finish(r,leaders){
 if(r.phase==='end')return;
 r.phase='end';r.touched=performance.now();r.votes=new Set();
 if(leaders.length===1){
  const victor=leaders[0],winner=victor.ws;
  winner.wins=(winner.wins||0)+1;
  if(r.v>=3&&winner.wins>=SERIES_GOAL)r.seriesChampion=victor.id;
 }
 snapshot(r,r.touched);
 broadcast(r,replayState(r,'finish',{ids:leaders.map(p=>p.id),wins:r.riders.map(p=>p.ws.wins||0)}));
}
function boost(p){p.speedPct=p.speedPct?p.speedPct+48:96;}
function newQuestion(r,t){
 const q={id:++r.qid,stage:'ready',at:t+360,attempts:new Set(),winner:null};
 if(r.mode==='addsub'){
  const operation=(r.arithmetic??=arithmetic.deck())();
  if(!operation){r.next=Infinity;return;}
  Object.assign(q,operation);
 }else if(r.mode==='math'){
  if(!r.facts.length){r.next=Infinity;return;}
  let [a,b]=r.facts.pop();if(randomInt(2))[a,b]=[b,a];
  const actual=a*b,match=!randomInt(2);
  const decoys=[actual+a,actual-a,actual+b,actual-b,actual+1,actual-1,actual+2,actual-2].filter(v=>v>=1&&v<=100&&v!==actual);
  Object.assign(q,{a,b,actual,match,proposal:match?actual:decoys[randomInt(decoys.length)]});
 }else{
  if(!r.bag.length)r.bag=shuffled(r.notes.flatMap(i=>[[i,true],[i,false]]));
  const [shown,match]=r.bag.pop(),choices=r.notes.filter(i=>i!==shown),near=choices.filter(i=>Math.abs(i-shown)<=2),pool=near.length?near:choices;
  Object.assign(q,{shown,match,heard:match?shown:pool[randomInt(pool.length)]});
 }
 r.q=q;r.net=0;
}
function closeQuestion(r,t,winner=null){
 Object.assign(r.q,{stage:'done',hide:t+1750,winner});r.next=t+4400;r.net=0;
}
function answer(r,p,m,t){
 const q=r.q;
 if(r.phase!=='race'||q?.stage!=='open'||m.id!==q.id||typeof m.value!=='boolean'||q.attempts.has(p.id)||t>=q.closes)return;
 q.attempts.add(p.id);r.net=0;
 if(m.value!==q.match){
  boost(p);event(r,'miss',{id:p.id,speed:p.speedPct});
  if(r.riders.filter(p=>p.alive).every(p=>q.attempts.has(p.id)))closeQuestion(r,t);
 }else{
  p.correct++;p.creditUntil=t+2300;
  const rivals=r.riders.filter(x=>x.alive&&x!==p);rivals.forEach(boost);
  event(r,'correct',{id:p.id,ids:rivals.map(v=>v.id)});closeQuestion(r,t,p.id);
 }
}
wss.on('connection',ws=>{
 ws.seen=true;ws.on('pong',()=>{ws.seen=true;});ws.on('error',()=>{});ws.on('close',()=>remove(ws));
 const born=performance.now();let limitAt=born,rate=0,lastEntry=0,hasEntered=false;
 ws.on('message',(data,binary)=>{
  if(binary)return ws.close(1003);
  const now=performance.now();
  if(now-limitAt>=1000){limitAt=now;rate=0;}
  if(++rate>45)return ws.close(1008,'Límite');
  let m;try{m=JSON.parse(data.toString());}catch{return;}
  if(!m||typeof m!=='object')return;
  let r=ws.room;
  if(!r&&(m.type==='create'||m.type==='join')){
   if(now-lastEntry<700&&lastEntry)return;lastEntry=now;
   if(![1,2,PROTOCOL].includes(m.v))return err(ws,'Actualiza la página para usar el modo online.');
   ws.nick=name(m.name);if(!ws.nick)return err(ws,'Escribe tu nombre.');
   if(m.type==='create'){
    if(rooms.size>=MAX_ROOMS)return err(ws,'Hay demasiadas salas abiertas. Vuelve a intentarlo en un momento.');
    let code;do{code=String(randomInt(100000,1000000));}while(rooms.has(code));
    const notes=Array.from({length:8},(_,i)=>i).filter(i=>Array.isArray(m.notes)&&m.notes.includes(i));
    r={code,v:m.v,host:ws,members:[],mode:m.mode==='ear'?'ear':m.v>=3&&m.addSub===true&&m.mode==='addsub'?'addsub':'math',turn:m.turn==='progressive'?'progressive':'snap',notes:notes.length>=2?notes:[0,2,4],phase:'lobby',touched:now,facts:[]};
    rooms.set(code,r);
   }else{
    if(typeof m.code!=='string'||!/^\d{6}$/.test(m.code))return err(ws,'El código tiene seis cifras.');
    r=rooms.get(m.code);if(!r)return err(ws,'Esa sala no existe o ya se cerró.');
    if(r.v!==m.v)return err(ws,'Actualizad la página para usar la misma versión del juego.');
    if(r.mode==='addsub'&&m.addSub!==true)return err(ws,'Actualizad la página para usar el modo de sumas y restas.');
    if(r.phase!=='lobby')return err(ws,'Ya han empezado. Cread otra sala para jugar juntos.');
    if(r.members.length>=4)return err(ws,'La sala ya tiene cuatro jugadores.');
   }
   ws.room=r;ws.wins=0;hasEntered=true;r.members.push(ws);r.touched=now;
   tell(ws,{type:'joined',host:r.host===ws});lobby(r);return;
  }
  if(!r)return;
  if(m.type==='leave'){remove(ws);return;}
  if(m.type==='start'){
   if(ws!==r.host)return;
   if(r.phase!=='lobby'&&!(r.phase==='end'&&r.v===1))return;
   if(r.members.length<2)return err(ws,'Hace falta al menos otro jugador.');
   begin(r);return;
  }
  if(m.type==='rematch'){
   if(r.v<2||r.phase!=='end'||r.seriesChampion!=null||r.members.length<2||r.votes.has(ws))return;
   r.votes.add(ws);r.touched=now;
   if(r.members.every(player=>r.votes.has(player)))begin(r);
   else broadcast(r,replayState(r,'rematch-state'));
   return;
  }
  if(m.type==='new-series'){
   if(r.v<3||r.phase!=='end'||r.seriesChampion==null||r.members.length<2||r.votes.has(ws))return;
   r.votes.add(ws);r.touched=now;
   if(r.members.every(player=>r.votes.has(player))){
    for(const player of r.members)player.wins=0;
    r.seriesChampion=null;
    begin(r);
   }else broadcast(r,replayState(r,'rematch-state'));
   return;
  }
  if(r.phase!=='race'&&r.phase!=='count')return;
  const p=r.riders.find(p=>p.ws===ws);if(!p?.alive)return;
  if(m.type==='answer')return answer(r,p,m,now);
  if(m.type==='release'){if(p.steer)p.steer.released=true;return;}
  if(m.type==='steer'&&Number.isInteger(m.d)&&m.d>=0&&m.d<=3){
   if(r.turn==='snap'){
    const [dx,dy]=dir[m.d],h=Math.atan2(dy,dx);
    if(p.snapHeading===null&&Math.abs(Math.abs(angleDelta(p.heading,h))-Math.PI/2)<.00001)p.snapHeading=h;
   }else{
    const begins=Math.max(now,r.start);
    p.steer={direction:m.d,begins,minUntil:begins+46,released:m.tap===true};
   }
  }
 });
 setTimeout(()=>{if(!hasEntered&&!ws.room)ws.close(1000);},120000).unref();
});
const heart=setInterval(()=>{
 for(const ws of wss.clients){
  if(!ws.seen)ws.terminate();else{ws.seen=false;ws.ping();}
 }
},20000);heart.unref();
const simulation=setInterval(()=>{
 const t=performance.now();
 for(const r of rooms.values()){
  if(r.phase==='lobby'||r.phase==='end'){
   if(t-r.touched>600000){rooms.delete(r.code);for(const ws of r.members){ws.room=null;tell(ws,{type:'closed',message:'La sala caducó por inactividad.'});ws.close();}}
   continue;
  }
  if(r.phase==='count'&&t>=r.start){r.phase='race';r.net=0;}
  if(r.phase==='race'){
   if(t>=r.end){
    const alive=r.riders.filter(p=>p.alive), best=Math.max(...alive.map(p=>p.correct));finish(r,alive.filter(p=>p.correct===best));continue;
   }
   const q=r.q;
   if(q?.stage==='ready'&&t>=q.at){q.stage='open';q.closes=t+4200;r.net=0;}
   else if(q?.stage==='open'&&t>=q.closes){
    if(!q.attempts.size){const alive=r.riders.filter(p=>p.alive);alive.forEach(boost);event(r,'timeout',{ids:alive.map(p=>p.id)});}
    closeQuestion(r,t);
   }else if(q?.stage==='done'&&t>=q.hide){r.q=null;r.net=0;}
   else if(!q&&t>=r.next&&r.end-t>5300)newQuestion(r,t);
   if(t-r.sim>120)r.sim=t-120;
   while(r.sim+FRAME<=t){
    r.sim+=FRAME;
    const ids=step(r,r.sim,FRAME);
    if(ids.length){
     event(r,'crash',{ids});r.net=0;
     const alive=r.riders.filter(p=>p.alive);if(alive.length<=1){finish(r,alive);break;}
    }
   }
  }
  if((r.phase==='race'||r.phase==='count')&&t-r.net>50){r.net=t;snapshot(r,t);}
 }
},8);simulation.unref();
server.listen(Number(process.env.PORT)||10000,'0.0.0.0');
process.on('SIGTERM',()=>{for(const ws of wss.clients)ws.close(1012);server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),1000).unref();});
