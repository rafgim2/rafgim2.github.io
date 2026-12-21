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
  const a=await connect(), b=await connect(), c=await connect(), d=await connect();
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
  d.send({type:'join',code:first.code,name:'Dani'});
  const fourth=(await d.get(state('lobby'))).room;
  assert.deepEqual(paths,Array(4).fill('/mazo-flash'));
  b.send({type:'start'});
  await b.get(codeIs('host_only'));
  a.send({type:'start'});
  const ids=[first.you,guest.you,third.you,fourth.you], seated=new Map([[ids[0],a],[ids[1],b],[ids[2],c],[ids[3],d]]);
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
      await d.get(state('react',r=>r.round===round&&r.responders.length===2));
      c.send({type:'press',round});
      const closed=(await d.get(state('feedback',r=>r.round===round))).room;
      assert.equal(closed.inputs,false);
      assert.equal(closed.responders.length,3);
      d.send({type:'press',round});
    }
    const result=(await a.get(state('feedback',r=>r.round===round))).room;
    assert.equal(result.card.truth,truth);
    assert.equal(result.first,truth?ids[0]:null);
    assert.equal(result.verdicts[ids[0]],truth?'correct':'wrong');
    assert.equal(result.verdicts[ids[2]],'correct');
    assert.equal(result.verdicts[ids[3]],truth?'late':'correct');
    assert.equal(result.players[3].wrong,0);
    assert.equal(result.verdicts[ids[1]],'correct');
    assert.deepEqual(result.penalties,[truth?ids[3]:ids[0]]);
    assert.ok(result.collected>=1);
  }
  assert.equal(both.size,2);
  a.send({type:'leave'});
  await a.get(m=>m.type==='left');
  const next=(await b.get(state('lobby',r=>r.players.length===3&&r.host===ids[1]))).room;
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


test('starts with three cards by default and supports 3, 6 and 12',async t=>{
  const {connect}=await kit(t);
  for(const hand of [undefined,3,6,12]){
    const a=await connect(), b=await connect();
    a.send({type:'create',options:{draw:'manual',hand}});
    const lobby=(await a.get(state('lobby'))).room;
    const expected=hand??3;
    assert.equal(lobby.options.hand,String(expected));
    b.send({type:'join',code:lobby.code,name:'B'});
    await a.get(state('lobby',r=>r.players.length===2));
    a.send({type:'start'});
    const r=(await b.get(state('ready'))).room;
    assert.deepEqual(r.players.map(p=>p.hand),[expected,expected]);
    a.ws.terminate();b.ws.terminate();
  }
});

test('first to three permits four earlier rematches, then locks the final podium',async t=>{
  const {connect}=await kit(t,{react:125,feedback:25});
  const a=await connect(), b=await connect(), guest=await connect();
  a.send({type:'create',name:'Ana',options:{series:'three',draw:'manual',hand:3}});
  const lobby=(await a.get(state('lobby'))).room;
  b.send({type:'join',name:'Biel',code:lobby.code});
  const joined=(await b.get(state('lobby'))).room;
  await a.get(state('lobby',r=>r.players.length===2));
  assert.equal(lobby.options.series,'three');assert.equal(lobby.seriesTarget,3);
  assert.equal(lobby.seriesChampion,null);
  const clients=new Map([[lobby.you,a],[joined.you,b]]);
  let lastRound=0;
  let wins=[0,0];
  const order=[lobby.you,joined.you,lobby.you,joined.you,lobby.you];
  for(let game=0;game<order.length;game++){
    const expected=order[game];
    a.send({type:'start'});
    for(let i=0;i<9;i++){
      const ready=(await a.get(state('ready',r=>r.round>lastRound))).room;
      lastRound=ready.round;
      if(i===0) assert.deepEqual(ready.players.map(p=>p.wins),wins);
      clients.get(ready.turn).send({type:'press',round:lastRound});
      const card=(await a.get(m=>m.type==='state'&&m.room.round===lastRound&&['react','end'].includes(m.room.phase))).room;
      if(card.phase==='end'){
        assert.equal(card.winner,expected);
        wins=expected===lobby.you?[wins[0]+1,wins[1]]:[wins[0],wins[1]+1];
        assert.deepEqual(card.players.map(p=>p.wins),wins);
        assert.equal(card.seriesChampion,game===4?expected:null);
        break;
      }
      assert.ok(i<8,'expected a winner before nine cards');
      if(card.card.a*card.card.b===card.card.rhs) clients.get(expected).send({type:'press',round:lastRound});
      await a.get(state('feedback',r=>r.round===lastRound));
    }
    if(game===0){
      guest.send({type:'join',name:'Tarde',code:lobby.code});
      await guest.get(codeIs('in_progress'));
    }
  }
  assert.deepEqual(wins,[3,2]);
  a.send({type:'start'});await a.get(codeIs('series_complete'));
  guest.send({type:'join',name:'Tarde',code:lobby.code});
  await guest.get(codeIs('series_complete'));
});
