'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {once}=require('node:events');
const WebSocket=require('ws');
const attach=require('./online-server.cjs');

async function kit(t,times={}) {
  const paths=[];
  const h=http.createServer((_,res)=>res.end('existing service'));
  const wss=new WebSocket.WebSocketServer({noServer:true,maxPayload:4096});
  attach(wss,{times:{initial:35,automatic:30,react:300,feedback:70,...times}});
  h.on('upgrade',(req,socket,head)=>{
    paths.push(req.url);
    if(req.url!=='/mazo-flash') return socket.destroy();
    wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
  });
  h.listen(0,'127.0.0.1');
  await once(h,'listening');
  t.after(async()=>{
    for(const ws of wss.clients) ws.terminate();
    await new Promise(resolve=>wss.close(resolve));
    await new Promise(resolve=>h.close(resolve));
  });
  async function connect(){
    const ws=new WebSocket('ws://127.0.0.1:'+h.address().port+'/mazo-flash');
    const queue=[],waiters=new Set();
    ws.on('message',raw=>{
      const m=JSON.parse(raw.toString());
      const matched=[...waiters].find(w=>w.filter(m));
      if(matched){waiters.delete(matched);clearTimeout(matched.timer);matched.resolve(m);}
      else queue.push(m);
    });
    await once(ws,'open');
    return {
      ws,
      send:(m)=>ws.send(JSON.stringify(m)),
      get:(filter)=>{
        const i=queue.findIndex(filter);
        if(i!==-1) return Promise.resolve(queue.splice(i,1)[0]);
        return new Promise((resolve,reject)=>{
          const w={filter,resolve};waiters.add(w);
          w.timer=setTimeout(()=>{waiters.delete(w);reject(new Error('Message timeout'))},1600);
        });
      }
    };
  }
  return {connect,paths};
}
const state=(phase,predicate=()=>true)=>m=>m.type==='state'&&m.room.phase===phase&&predicate(m.room);
const codeIs=code=>m=>m.type==='error'&&m.code===code;

test('room routing, host authority, multiplayer verdicts, true vs false and timeout',async t=>{
  const {connect,paths}=await kit(t);
  const a=await connect(), b=await connect(), c=await connect();
  a.send({type:'create',name:'Ana',options:{draw:'manual',mode:'tables'}});
  const first=(await a.get(state('lobby'))).room;
  assert.match(first.code,/^\d{6}$/); assert.equal(first.host,first.you);
  assert.equal(first.options.draw,'manual');
  b.send({type:'join',code:first.code,name:'Biel'});
  const guest=(await b.get(state('lobby'))).room;
  assert.notEqual(guest.you,first.you);
  c.send({type:'join',code:first.code,name:'Carmen'});
  const third=(await c.get(state('lobby'))).room;
  assert.equal(third.players.length,3);
  assert.deepEqual(paths,['/mazo-flash','/mazo-flash','/mazo-flash']);
  b.send({type:'start'});
  await b.get(codeIs('host_only'));
  a.send({type:'start'});
  const ids=[first.you,guest.you,third.you], seated=new Map([[ids[0],a],[ids[1],b],[ids[2],c]]);
  let both=new Set(), round=0;
  for(let i=0;i<4;i++){
    const ready=(await a.get(state('ready',r=>r.round>round))).room;
    round=ready.round;
    const dealer=seated.get(ready.turn);
    dealer.send({type:'press',round:round-1});
    dealer.send({type:'press',round});
    const react=(await a.get(state('react',r=>r.round===round))).room;
    assert.equal(react.responders.length,0);
    assert.ok(react.deadline>Date.now());
    assert.equal(react.card.truth,undefined); assert.equal(react.card.correct,undefined);
    assert.equal(react.card.op,'×');
    const truth=react.card.a*react.card.b===react.card.rhs;
    both.add(truth);
    a.send({type:'press',round});
    if(truth) {
      const updated=(await b.get(state('react',r=>r.round===round&&r.responders.length===1))).room;
      assert.equal(updated.first,ids[0]); assert.equal(updated.verdicts[ids[0]],'correct');
      assert.equal(updated.verdicts[ids[2]],undefined);
      a.send({type:'press',round}); // duplicate
      b.send({type:'press',round});
    }
    const result=(await a.get(state('feedback',r=>r.round===round))).room;
    assert.equal(result.card.truth,truth);
    assert.equal(result.first,truth?ids[0]:null);
    assert.equal(result.verdicts[ids[0]],truth?'correct':'wrong');
    assert.equal(result.verdicts[ids[2]],truth?'wrong':'correct');
    assert.equal(result.verdicts[ids[1]],'correct');
    assert.deepEqual(result.penalties,[truth?ids[2]:ids[0]]);
    assert.ok(result.collected>=1);
  }
  assert.equal(both.size,2);
  a.send({type:'leave'});
  await a.get(m=>m.type==='left');
  const next=(await b.get(state('lobby',r=>r.players.length===2&&r.host===ids[1]))).room;
  assert.equal(next.pile,0);
});

test('automatic musical room, podium, only host can restart and keeps wins',async t=>{
  const {connect}=await kit(t,{react:180,feedback:45});
  const a=await connect(), b=await connect();
  a.send({type:'create',name:'A',options:{mode:'music',musicMode:'ear',clef:'bass',level:'chromatic',
    pitches:['bdo3','bre3','bmi3','bfa3','bsol3'],draw:'auto',hand:6}});
  const lobby=(await a.get(state('lobby'))).room;
  b.send({type:'join',name:'B',code:lobby.code});
  await a.get(state('lobby',r=>r.players.length===2));
  a.send({type:'start'});
  let after=0,end;
  for(let i=0;i<=12;i++){
    const m=await a.get(m=>m.type==='state'&&['react','end'].includes(m.room.phase)&&m.room.round>after);
    const r=m.room; after=r.round;
    if(r.phase==='end'){end=r;break;}
    assert.equal(r.card.truth,undefined);assert.ok(r.card.note.id&&r.card.answer.id);
    assert.ok(r.card.answer.midi>=48&&r.card.answer.midi<=60);
    if(r.card.note.midi===r.card.answer.midi) a.send({type:'press',round:r.round});
  }
  assert.ok(end);assert.equal(end.winner,lobby.you);
  assert.equal(end.players.find(p=>p.id===end.winner).hand,0);
  assert.equal(end.players.find(p=>p.id===end.winner).wins,1);
  b.send({type:'start'});await b.get(codeIs('host_only'));
  a.send({type:'start'});
  const next=(await a.get(state('ready',r=>r.round>after))).room;
  assert.equal(next.players[0].wins,1);assert.equal(next.players[0].hand,6);
});

test('all four tap on a true card: first three green, last red',async t=>{
 const {connect}=await kit(t);const clients=[];
 for(let i=0;i<4;i++)clients.push(await connect());
 clients[0].send({type:'create',name:'A',options:{draw:'manual',mode:'tables'}});
 const lobby=(await clients[0].get(state('lobby'))).room;
 for(let i=1;i<4;i++)clients[i].send({type:'join',code:lobby.code,name:'P'+i});
 const seated=(await clients[0].get(state('lobby',r=>r.players.length===4))).room;
 const ids=seated.players.map(p=>p.id);
 clients[0].send({type:'start'});
 let round=0;
 for(let i=0;i<4;i++){
  const ready=(await clients[0].get(state('ready',r=>r.round>round))).room;
  round=ready.round;
  clients[ids.indexOf(ready.turn)].send({type:'press',round});
  const react=(await clients[0].get(state('react',r=>r.round===round))).room;
  if(react.card.a*react.card.b!==react.card.rhs)continue;
  for(let n=0;n<3;n++){
   clients[n].send({type:'press',round});
   await clients[0].get(state('react',r=>r.round===round&&r.responders.length===n+1));
  }
  clients[3].send({type:'press',round});
  const result=(await clients[0].get(state('feedback',r=>r.round===round))).room;
  assert.deepEqual(ids.map(id=>result.verdicts[id]),['correct','correct','correct','wrong']);
  assert.deepEqual(result.penalties,[ids[3]]);
  return;
 }
 assert.fail('balanced deck did not contain a true card');
});
