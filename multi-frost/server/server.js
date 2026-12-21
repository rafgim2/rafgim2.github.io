'use strict';
const http = require('node:http');
const {randomInt,randomUUID} = require('node:crypto');
const {WebSocketServer,WebSocket} = require('ws');
const PORT = process.env.PORT===undefined?10000:Number(process.env.PORT), PROD=process.env.NODE_ENV==='production';
const ROUND=PROD?60_000:Math.max(1_000,Math.min(60_000,Number(process.env.ROUND_MS)||60_000));
const COUNTDOWN=2_500, NEXT=1100, MAX_ROOMS=24, ROOM_IDLE=30*60_000;
const ORIGINS=new Set(['https://rafgim2.github.io']);
const rooms=new Map();
const wsServer=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
const MAZO_ORIGINS=new Set(['https://a-contratiempo-rafa.skillfulsparrow64.chatgpt.site','https://rafgim2.github.io']);
const mazoWs=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false});
require('./online-server.cjs')(mazoWs);
const REBOTE_ORIGINS=new Set(['https://rebote-flash-rafa.skillfulsparrow64.chatgpt.site','https://rafgim2.github.io']);
const reboteWs=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
require('./rebote-online.cjs')(reboteWs);
const arithmeticMode=mode=>mode==='sum'||mode==='add';
const NOTES=['Do grave','Re','Mi','Fa','Sol','La','Si','Do agudo'];
const DELTAS=[-10,-9,-5,-3,-2,-1,1,2,3,5,9,10];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const send=(s,message)=>{if(s.readyState===WebSocket.OPEN){if(s.bufferedAmount>131072)return s.terminate();s.send(JSON.stringify(message))}};
const reject=(s,message)=>send(s,{t:'error',message});
function settings(o){
 return {mode:['sum','add','music'].includes(o.mode)?o.mode:'multiply',level:['quick','hard'].includes(o.level)?o.level:'all',
  sumLimit:[20,40,60,100].includes(o.sumLimit)?o.sumLimit:o.mode==='sum'?20:100,max:[2,3,4].includes(o.max)?o.max:4};
}
function questionPool(c,op){
 const rows=[];
 if(c.mode==='music')return shuffle(NOTES.map((result,note)=>({result,note})));
 if(c.mode==='multiply'){
  const lo=c.level==='quick'?2:c.level==='hard'?6:1,hi=c.level==='quick'?5:10;
  for(let a=lo;a<=hi;a++)for(let b=1;b<=10;b++)if(b<lo||b>hi||a<=b)rows.push({a,b,result:a*b,op:'×'});
 }else{
  for(let a=0;a<=c.sumLimit;a++)for(let b=0;b<=c.sumLimit;b++){
   if(op===0&&a<=b&&a+b<=c.sumLimit)rows.push({a,b,result:a+b,op:'+'});
   if(op===1&&a>=b)rows.push({a,b,result:a-b,op:'−'});
  }
 }
 return shuffle(rows);
}
function getQuestion(r,p){
 const group=r.config.mode==='add'?(r.firstOperator+p.turn)%2:0;
 const used=new Set([...r.players.values()].map(q=>q.question?.result));
 let deck=r.decks[group],i=deck.findIndex(q=>!used.has(q.result));
 if(i<0){deck=r.decks[group]=questionPool(r.config,group);i=deck.findIndex(q=>!used.has(q.result))}
 const [q]=deck.splice(i,1);
 const max=arithmeticMode(r.config.mode)?r.config.sumLimit:100;
 const options=r.config.mode==='music'?shuffle(NOTES.filter(n=>n!==q.result)).slice(0,3):
  shuffle(DELTAS).map(d=>q.result+d).filter(n=>n>=(arithmeticMode(r.config.mode)?0:1)&&n<=max).slice(0,3);
 return {id:randomUUID(),...q,opts:shuffle([q.result,...options])};
}
function publicQuestion(q){
 return q.note!==undefined?{id:q.id,note:q.note,opts:q.opts}:{id:q.id,a:q.a,b:q.b,op:q.op,opts:q.opts};
}
function roster(r){return [...r.players.values()].map((p,i)=>({id:p.id,name:'Jugador '+(i+1),score:p.score,connected:p.connected}))}
function each(r,fn){for(const p of r.players.values())if(p.connected)fn(p)}
function pushRoom(r){
 const players=roster(r);
 each(r,p=>send(p.ws,{t:'room',host:p.id===r.host,me:p.id,code:r.code,config:r.config,players,state:r.state}));
}
function closeRoom(r){
 clearTimeout(r.timer);
 each(r,p=>{clearTimeout(p.next);p.ws.room=null;reject(p.ws,'La sala se ha cerrado.');p.ws.close(1000)});
 rooms.delete(r.code);
}
function leave(ws){
 const r=ws.room;if(!r)return;
 ws.room=null;
 const p=r.players.get(ws.id);if(!p)return;
 clearTimeout(p.next);p.connected=false;p.question=null;
 if(r.state!=='playing')r.players.delete(p.id);
 const connected=[...r.players.values()].filter(q=>q.connected);
 if(!connected.length){closeRoom(r);return}
 if(r.host===p.id)r.host=connected[0].id;
 pushRoom(r);
}
function newCode(){
 let c;do{c=String(randomInt(100000,1000000))}while(rooms.has(c));return c;
}
function join(ws,r){
 const id=ws.id;
 r.players.set(id,{id,ws,connected:true,score:0,turn:0,question:null});
 ws.room=r;r.touched=Date.now();pushRoom(r);
}
function start(r){
 if(r.state!=='lobby'&&r.state!=='finished')return;
 for(const [id,p] of r.players)if(!p.connected)r.players.delete(id);
 if(r.players.size<2)return reject(r.players.get(r.host).ws,'Hacen falta al menos dos jugadores.');
 r.state='playing';r.touched=Date.now();r.startsAt=r.touched+COUNTDOWN;r.endsAt=r.startsAt+ROUND;
 r.decks=[questionPool(r.config,0),r.config.mode==='add'?questionPool(r.config,1):[]];
 r.firstOperator=randomInt(2);
 each(r,p=>{p.score=0;p.turn=0;p.question=null;p.blocked=false});
 each(r,p=>{p.question=getQuestion(r,p)});
 const players=roster(r);
 each(r,p=>send(p.ws,{t:'start',startsAt:r.startsAt,endsAt:r.endsAt,serverNow:Date.now(),question:publicQuestion(p.question),players}));
 r.timer=setTimeout(()=>{
   if(r.state!=='playing')return;
   r.state='finished';r.touched=Date.now();
   const players=roster(r);
   each(r,p=>{clearTimeout(p.next);p.question=null;send(p.ws,{t:'end',players});});
   for(const [id,p] of r.players)if(!p.connected)r.players.delete(id);
   pushRoom(r);
 },COUNTDOWN+ROUND);
}
function shot(ws,r,m){
 const p=r.players.get(ws.id),now=Date.now();
 if(r.state!=='playing'||p.blocked||now<r.startsAt||now>=r.endsAt)return;
 const q=p.question,i=m.i;
 if(!q||m.id!==q.id||!Number.isInteger(i)||i< -1||i>3)return;
 p.blocked=true;
 const win=q.opts[i]===q.result;if(win)p.score++;
 send(ws,{t:'result',id:q.id,win,result:q.result,score:p.score});
 if(win){const players=roster(r);each(r,k=>send(k.ws,{t:'scores',players}));}
 p.next=setTimeout(()=>{
  if(!p.connected||r.state!=='playing'||Date.now()>=r.endsAt)return;
  p.turn++;p.question=getQuestion(r,p);p.blocked=false;
  send(ws,{t:'question',question:publicQuestion(p.question)});
 },NEXT);
}
wsServer.on('connection',ws=>{
 ws.id=randomUUID();ws.alive=true;ws.since=Date.now();ws.window=ws.since;ws.count=0;
 ws.on('error',()=>{});
 ws.on('pong',()=>{ws.alive=true});
 ws.on('close',()=>leave(ws));
 ws.on('message',(buf,isBinary)=>{
  if(isBinary)return;
  const now=Date.now();if(now-ws.window>5000){ws.window=now;ws.count=0}
  if(++ws.count>24)return ws.close(1008);
  let m;try{m=JSON.parse(buf.toString())}catch{return}
  if(!m||typeof m!=='object')return;
  const r=ws.room;
  if(m.t==='create'&&!r){
   if(rooms.size>=MAX_ROOMS)return reject(ws,'No hay sitio para más salas ahora mismo.');
   const room={code:newCode(),state:'lobby',host:ws.id,players:new Map(),config:settings(m),touched:now};
   rooms.set(room.code,room);join(ws,room);return;
  }
  if(m.t==='join'&&!r){
   if(typeof m.code!=='string'||!/^\d{6}$/.test(m.code))return reject(ws,'Escribe un código de seis cifras.');
   const room=rooms.get(m.code);
   if(!room)return reject(ws,'No existe esa sala. Revisa el código.');
   if(room.state==='playing')return reject(ws,'La partida ya ha empezado. Espera a que termine.');
   if(room.players.size>=room.config.max)return reject(ws,'Esa sala está llena.');
   join(ws,room);return;
  }
  if(!r)return;
  if(m.t==='leave'){leave(ws);return}
  if(m.t==='start'&&r.host===ws.id){start(r);return}
  if(m.t==='shot')shot(ws,r,m);
 });
});
const server=http.createServer((req,res)=>{
 if(req.method==='GET'&&req.url==='/healthz'){
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':PROD?'https://rafgim2.github.io':'*'});
  return res.end(JSON.stringify({ok:true,game:'multi-frost'}));
 }
 if(req.method==='GET'&&req.url==='/mazo-flash/healthz'){
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':PROD?'https://a-contratiempo-rafa.skillfulsparrow64.chatgpt.site':'*'});
  return res.end(JSON.stringify({ok:true,game:'mazo-flash'}));
 }
 if(req.method==='GET'&&req.url==='/rebote-flash/healthz'){
  const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
  if(!PROD)headers['Access-Control-Allow-Origin']='*';
  else if(REBOTE_ORIGINS.has(req.headers.origin))headers['Access-Control-Allow-Origin']=req.headers.origin;
  res.writeHead(200,headers);
  return res.end(JSON.stringify({ok:true,game:'rebote-flash'}));
 }
 res.writeHead(404);res.end('Not found');
});
server.on('upgrade',(req,socket,head)=>{
 const origin=req.headers.origin||'';
 const dev=!PROD&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
 if(req.url==='/rebote-flash'){
  if((!REBOTE_ORIGINS.has(origin)&&!dev)||reboteWs.clients.size>=48){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;}
  reboteWs.handleUpgrade(req,socket,head,ws=>reboteWs.emit('connection',ws,req));return;
 }
 if(req.url==='/mazo-flash'){
  if((!MAZO_ORIGINS.has(origin)&&!dev)||mazoWs.clients.size>=56){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return}
  mazoWs.handleUpgrade(req,socket,head,ws=>mazoWs.emit('connection',ws,req));
  return;
 }
 if(req.url!=='/rooms'||(!ORIGINS.has(origin)&&!dev)||wsServer.clients.size>=120){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return}
 wsServer.handleUpgrade(req,socket,head,ws=>wsServer.emit('connection',ws,req));
});
const housekeeping=setInterval(()=>{
 const now=Date.now();
 for(const r of rooms.values())if(r.state!=='playing'&&now-r.touched>ROOM_IDLE)closeRoom(r);
 for(const ws of wsServer.clients){
  if(!ws.alive||(!ws.room&&now-ws.since>60_000)){ws.terminate();continue}
  ws.alive=false;ws.ping();
 }
},15000);
housekeeping.unref();
server.listen(PORT,'0.0.0.0',()=>console.log('Multi-Frost rooms on '+server.address().port));

