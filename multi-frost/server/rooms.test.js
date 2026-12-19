'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {WebSocket}=require('ws');

test('room codes, host control, answers and score in a complete online round', async t=>{
 const child=spawn(process.execPath,['server.js'],{cwd:__dirname,env:{...process.env,NODE_ENV:'test',PORT:'0',ROUND_MS:'3800'},stdio:['ignore','pipe','inherit']});
 t.after(()=>child.kill());
 const [line]=await once(child.stdout,'data');
 const port=Number(String(line).trim().split(' ').at(-1));
 assert.equal((await (await fetch('http://127.0.0.1:'+port+'/healthz')).json()).game,'multi-frost');
 const connect=async()=>{
  const ws=new WebSocket('ws://127.0.0.1:'+port+'/rooms',{origin:'http://127.0.0.1'});
  t.after(()=>ws.terminate());
  const inbox=[];
  ws.on('message',buf=>inbox.push(JSON.parse(buf.toString())));
  await once(ws,'open');
  return {inbox,send:m=>ws.send(JSON.stringify(m)),assertNo:type=>assert.equal(inbox.some(m=>m.t===type),false),
   get:async(type,condition=()=>true)=>{
    const limit=Date.now()+6500;
    while(Date.now()<limit){
     const idx=inbox.findIndex(m=>m.t===type&&condition(m));
     if(idx!==-1)return inbox.splice(idx,1)[0];
     await new Promise(resolve=>setTimeout(resolve,10));
    }
    throw Error('Timed out waiting for '+type+': '+JSON.stringify(inbox));
   }};
 };
 const host=await connect(),guest=await connect(),third=await connect();
 guest.send({t:'join',code:'x'});assert.match((await guest.get('error')).message,/seis cifras/);
 host.send({t:'create',name:'Rafa',max:2,mode:'music'});
 const r=await host.get('room');
 assert.match(r.code,/^\d{6}$/);assert.equal(r.host,true);
 guest.send({t:'join',code:r.code,name:'Ana'});
 const g=await guest.get('room');assert.equal(g.host,false);
 await host.get('room',m=>m.players.length===2);
 third.send({t:'join',code:r.code,name:'Luis'});assert.match((await third.get('error')).message,/llena/);
 guest.send({t:'start'});await new Promise(r=>setTimeout(r,45));host.assertNo('start');
 host.send({t:'start'});const [hstart,gstart]=await Promise.all([host.get('start'),guest.get('start')]);
 assert.notEqual(hstart.question.note,gstart.question.note);
 assert.equal(hstart.question.opts.length,4);assert.equal('result' in hstart.question,false);
 assert.equal(hstart.endsAt-gstart.endsAt,0);
 await new Promise(r=>setTimeout(r,Math.max(0,hstart.startsAt-Date.now())+40));
 const notes=['Do grave','Re','Mi','Fa','Sol','La','Si','Do agudo'];
 const correct=notes[hstart.question.note];
 host.send({t:'shot',id:'invalid',i:0});
 host.send({t:'shot',id:hstart.question.id,i:hstart.question.opts.indexOf(correct)});
 host.send({t:'shot',id:hstart.question.id,i:hstart.question.opts.indexOf(correct)});
 guest.send({t:'shot',id:gstart.question.id,i:-1});
 const [rh,rg]=await Promise.all([host.get('result'),guest.get('result')]);
 assert.deepEqual([rh.win,rh.score,rg.win,rg.score],[true,1,false,0]);
 await host.get('question',m=>m.question.id!==hstart.question.id);
 host.assertNo('result');
 const [endHost,endGuest]=await Promise.all([host.get('end'),guest.get('end')]);
 assert.deepEqual(endHost.players,endGuest.players);
 assert.deepEqual(endHost.players.map(p=>p.score),[1,0]);
 guest.send({t:'leave'});await host.get('room',m=>m.players.length===1);
 host.send({t:'start'});assert.match((await host.get('error')).message,/al menos dos/);
});
