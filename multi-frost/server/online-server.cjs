'use strict';

const {randomInt} = require('node:crypto');

const DEFAULTS = {
  mode: 'tables', musicMode: 'reading', clef: 'treble', level: 'octave',
  notation: 'latin', staff: 'name', tables: 'all', limit: '20',
  draw: 'auto', hand: '3', pace: 'normal', series: 'three'
};
const CHOICES = {
  mode: ['tables','arithmetic','music'], musicMode: ['reading','ear'],
  clef: ['treble','bass'], level: ['natural','octave','chromatic'],
  notation: ['latin','american'], staff: ['name','only'], tables: ['all','low','high'],
  limit: ['20','40','60','100'], draw: ['manual','auto'],
  pace: ['easy','normal','fast']
};
const DEFAULT_PITCHES = {treble: ['do','re','mi','fa','sol'], bass: ['bdo3','bre3','bmi3','bfa3','bsol3']};
const windows = {easy:2550, normal:1750, fast:1250};
const MAX_PAYLOAD = 4096;
const ROUND_LIMIT = 57_000;
const FINAL_TARGET = 3;

function attachMazo(wss, config = {}) {
  const maxRooms = config.maxRooms ?? 24;
  const maxSockets = config.maxSockets ?? 120;
  const times = config.times ?? {};
  const rules = Promise.all([import('./mazo-shared/rules.mjs'),import('./mazo-shared/notes.mjs')]);
  const rooms = new Map(), clients = new Set();
  const active = room => room.players.filter(p=>!p.out);

  function deliver(ws, payload) {
    if (ws.readyState !== 1) return;
    if (ws.bufferedAmount > 128*1024) { ws.terminate(); return; }
    ws.send(JSON.stringify(payload), err => { if(err) ws.terminate(); });
  }
  function error(ws,code,message) { deliver(ws,{type:'error',code,message}); }
  function frame(room,id) {
    let card = room.card;
    if (card && room.phase === 'react') {
      const {truth,correct,...observable} = card;
      card = observable;
    }
    const p = room.players.find(p => p.id===id);
    return {
      code:room.code,host:room.host,you:id,phase:room.phase,options:room.options,
      players:room.players.map(({id,hand,ok,wrong,late,wins,out,finalHits},i)=>({id,name:'Jugador '+(i+1),hand,ok,wrong,late,wins,out,finalHits})),
      turn:room.turn,dealer:room.dealer,pile:room.pile,card,
      responders:[...room.responders],verdicts:room.verdicts,first:room.first,
      penalties:room.penalties,collected:room.collected,winner:room.winner,
      seriesTarget:room.seriesTarget,seriesChampion:room.seriesChampion,
      round:room.round,deadline:room.deadline,serverNow:Date.now(),
      windowMs:reactionWindow(room),roundEndsAt:room.roundEndsAt||0,elimination:!!room.elimination,
      knockout:!!room.knockout,outThisCardIds:room.outThisCardIds,noWinnerCause:room.noWinnerCause,
      inputs:Boolean(p && !p.out && ((room.phase==='ready'&&!room.elimination&&room.options.draw==='manual'&&room.turn===id)
        || (room.phase==='react'&&!room.responders.includes(id)&&Date.now()<room.deadline)))
    };
  }
  function publish(room) {
    for (const p of room.players) deliver(p.ws,{type:'state',room:frame(room,p.id)});
  }
  function clear(room) { clearTimeout(room.timer); room.timer=null; }
  function clearRoundClock(room){clearTimeout(room.roundClock);room.roundClock=null;}
  function enterElimination(room,kick=true){
    if(room.elimination||room.phase==='end'||room.phase==='lobby')return;
    room.elimination=true;
    if(kick&&room.phase==='ready')schedule(room,times.automatic??180,()=>deal(room));
    publish(room);
  }
  function finish(room,p){
    clear(room);clearRoundClock(room);
    room.phase='end';room.winner=p?.id??null;
    if(p){p.wins++;if(p.wins>=room.seriesTarget)room.seriesChampion=p.id;}
    publish(room);
  }
  function schedule(room,ms,fn) {
    clear(room);
    room.timer=setTimeout(()=>{
      room.timer=null;
      if(rooms.get(room.code)===room) fn();
    },ms);
    room.timer.unref?.();
  }
  function resetRound(room) {
    room.card=null; room.responders=[]; room.verdicts={}; room.first=null;
    room.penalties=[]; room.collected=0; room.deadline=0;
    room.knockout=false;room.outThisCardIds=[];
  }
  function reactionWindow(room) { return times.react ?? windows[room.options.pace]; }
  function shuffle(a) {
    for(let i=a.length-1;i>0;i--) { const j=randomInt(i+1); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  }
  function ready(room,delay=times.automatic ?? 180) {
    resetRound(room);
    room.phase='ready';
    room.round++;
    publish(room);
    if(room.elimination||room.options.draw==='auto') schedule(room,delay,()=>deal(room));
  }
  function start(room) {
    clear(room);clearRoundClock(room);
    room.elimination=false;room.roundEndsAt=Date.now()+(times.roundLimit??ROUND_LIMIT);
    room.roundClock=setTimeout(()=>{if(rooms.get(room.code)===room)enterElimination(room);},times.roundLimit??ROUND_LIMIT);
    room.roundClock.unref?.();
    room.pile=0;room.dealer=null;room.winner=null;room.noWinnerCause=null;room.deck=[];room.previous='';
    room.turn=room.players[0].id;
    for(const p of room.players) {p.hand=Number(room.options.hand);p.ok=0;p.wrong=0;p.late=0;p.out=false;p.finalHits=0;}
    ready(room,times.initial ?? 850);
  }
  function deal(room) {
    if(room.phase!=='ready') return;
    if(Date.now()>=room.roundEndsAt)enterElimination(room,false);
    room.knockout=room.elimination;
    const eligible=active(room),index=eligible.findIndex(p=>p.id===room.turn);
    if(index<0)return;
    const played=eligible[index];
    room.dealer=played.id;
    room.turn=eligible[(index+1)%eligible.length].id;
    if(!room.knockout){
      played.hand--;room.pile++;
      if(played.hand===0)return finish(room,played);
    }
    if(!room.deck.length) room.deck=shuffle(room.options.mode==='music'&&room.options.musicMode==='ear'
      ?[true,false,false,false,false]:[true,true,false,false]);
    room.card=room.rules.question(room.options,room.deck.pop(),room.previous);
    room.previous=room.card.key;
    room.phase='react'; room.deadline=Date.now()+reactionWindow(room);
    publish(room);
    schedule(room,reactionWindow(room),()=>resolve(room));
  }
  function resolve(room,publishNow=true) {
    if(room.phase!=='react') return;
    clear(room);
    room.phase='feedback'; room.deadline=0;
    const {truth}=room.card;
    if(room.knockout){
      let winner;
      if(truth){
        winner=room.players.find(p=>!p.out&&p.finalHits>=FINAL_TARGET);
        if(!winner&&!room.responders.length){
          const silent=active(room);for(const p of silent){p.out=true;p.late++;}
          room.outThisCardIds=silent.map(p=>p.id);room.noWinnerCause='silent';winner=null;
        }
      }else{
        const remaining=active(room);
        if(remaining.length===1)winner=remaining[0];
        else if(!remaining.length){room.noWinnerCause='false';winner=null;}
      }
      if(publishNow)publish(room);
      schedule(room,times.feedback??1250,winner===undefined?()=>ready(room):()=>finish(room,winner));
      return;
    }
    const indices=room.responders.map(id=>room.players.findIndex(p=>p.id===id));
    const selected=room.rules.penalty(truth,room.players.length,indices);
    room.penalties=selected.map(index=>room.players[index].id);
    room.collected=selected.length?room.pile:0;
    for(const p of room.players) {
      const verdict=room.rules.playerVerdict('feedback',truth,room.responders,p.id,room.penalties);
      room.verdicts[p.id]=verdict;
      if(verdict==='correct') p.ok++; else if(verdict==='late') p.late++; else p.wrong++;
      if(room.penalties.includes(p.id)) p.hand+=room.collected;
    }
    if(room.penalties.length) room.pile=0;
    if(publishNow) publish(room);
    schedule(room,times.feedback ?? (room.penalties.length?1250:1050),()=>ready(room));
  }
  function nextEligibleAfterOut(room){
    const start=room.players.findIndex(p=>p.id===room.turn);
    if(start<0||!room.players[start].out)return;
    for(let shift=1;shift<=room.players.length;shift++){
      const p=room.players[(start+shift)%room.players.length];
      if(!p.out){room.turn=p.id;return;}
    }
  }
  function press(room,id,token) {
    if(token!==undefined && (!Number.isSafeInteger(token)||token!==room.round)) return;
    const player=room.players.find(p=>p.id===id);
    if(!player||player.out)return;
    if(Date.now()>=room.roundEndsAt&&room.phase==='ready')enterElimination(room);
    if(room.phase==='ready') {
      if(!room.elimination&&room.options.draw==='manual'&&room.turn===id) deal(room);
      return;
    }
    if(room.phase!=='react'||room.responders.includes(id)) return;
    if(Date.now()>=room.deadline) { resolve(room);return; }
    const {truth}=room.card;
    room.responders.push(id);
    room.verdicts[id]=truth?'correct':'wrong';
    if(truth&&room.first===null) room.first=id;
    if(room.knockout){
      if(truth){
        player.ok++;player.finalHits++;
        if(player.finalHits>=FINAL_TARGET||active(room).every(p=>room.responders.includes(p.id)))resolve(room);
        else publish(room);
      }else{
        player.out=true;player.wrong++;room.outThisCardIds.push(id);
        nextEligibleAfterOut(room);
        if(active(room).length<=1)resolve(room);
        else publish(room);
      }
      return;
    }
    if(room.rules.reactionComplete(truth,active(room).length,room.responders.length)) resolve(room);
    else publish(room);
  }
  function cleanOptions(input,notes) {
    const o={...DEFAULTS};
    if(input && typeof input==='object'&&!Array.isArray(input)) for(const key of Object.keys(CHOICES)) {
      const raw=input[key];
      const v=typeof raw==='string'||typeof raw==='number'?String(raw):null;
      if(v!==null&&CHOICES[key].includes(v)) o[key]=v;
    }
    const pitchList=o.clef==='bass'?notes.BASS_NOTE_LIST:notes.NOTE_LIST;
    const raw=Array.isArray(input?.pitches)?input.pitches.slice(0,20):[];
    const set=new Set();
    o.pitches=[];
    for(const id of raw) {
      if(typeof id!=='string') continue;
      const item=pitchList.find(x=>x.id===id);
      if(!item||set.has(item.midi)) continue;
      set.add(item.midi); o.pitches.push(id);
      if(o.pitches.length===5) break;
    }
    if(o.pitches.length!==5) o.pitches=[...DEFAULT_PITCHES[o.clef]];
    return o;
  }
  function destroy(room) {
    clear(room);clearRoundClock(room);
    rooms.delete(room.code);
    for(const p of room.players) {
      p.ws.mazo=null;
      error(p.ws,'room_expired','La sala ha caducado. Crea una nueva.');
      p.ws.close(1000,'room expired');
    }
    room.players.length=0;
  }
  function depart(ws,ack=false) {
    const member=ws.mazo;
    ws.mazo=null;
    if(ack) deliver(ws,{type:'left'});
    if(!member) return;
    const room=member.room;
    room.players=room.players.filter(p=>p.id!==member.id);
    if(!room.players.length) {clear(room);clearRoundClock(room); rooms.delete(room.code);return;}
    // The already-published podium is immutable when players leave after the final.
    if(room.seriesChampion!==null) return;
    if(room.host===member.id) room.host=room.players[0].id;
    if(room.seriesTarget>1) for(const p of room.players) {p.wins=0;p.hand=0;p.ok=0;p.wrong=0;p.late=0;}
    clear(room);clearRoundClock(room);
    room.elimination=false;room.roundEndsAt=0;
    resetRound(room);
    room.phase='lobby'; room.turn=null; room.dealer=null; room.winner=null; room.pile=0;
    room.lastAt=Date.now();
    publish(room);
  }
  function allocate() {
    for(let i=0;i<50;i++) {
      const code=String(randomInt(100000,1000000));
      if(!rooms.has(code)) return code;
    }
    return null;
  }
  function addPlayer(room,ws) {
    const id=room.nextId++;
    room.players.push({id,ws,hand:0,ok:0,wrong:0,late:0,wins:0});
    ws.mazo={room,id};
    if(room.host===null) room.host=id;
    room.lastAt=Date.now(); publish(room);
  }
  function command(ws,m,shared,notes) {
    const current=ws.mazo;
    if(m.type==='create'||m.type==='join') {
      if(current) return error(ws,'already_joined','Sal de la sala actual antes de entrar en otra.');
      let room;
      if(m.type==='create') {
        if(rooms.size>=maxRooms) return error(ws,'server_full','Ahora mismo hay demasiadas salas.');
        const code=allocate();
        if(!code) return error(ws,'server_full','No se pudo reservar un código.');
        const options=cleanOptions(m.options,notes);
        room={code,options,rules:shared,players:[],nextId:1,host:null,
          phase:'lobby',turn:null,dealer:null,pile:0,round:0,winner:null,
          seriesTarget:3,seriesChampion:null,lastAt:Date.now(),timer:null};
        resetRound(room);rooms.set(code,room);
      } else {
        const code=typeof m.code==='string'?m.code.trim():String(m.code??'');
        if(!/^\d{6}$/.test(code)||!(room=rooms.get(code))) return error(ws,'room_missing','No encuentro esa sala.');
        if(room.seriesChampion!==null) return error(ws,'series_complete','La serie ha terminado. Cread una sala nueva para otra.');
        if(room.phase!=='lobby') return error(ws,'in_progress','La partida o la serie ya ha empezado.');
        if(room.players.length>=8) return error(ws,'room_full','La sala está llena.');
      }
      addPlayer(room,ws);
      return;
    }
    if(m.type==='leave') return depart(ws,true);
    if(!current) return error(ws,'no_room','Todavía no estás en una sala.');
    const {room,id}=current;
    if(m.type==='start'){
      if(room.host!==id) return error(ws,'host_only','Solo el anfitrión puede empezar.');
      if(room.seriesChampion!==null) return error(ws,'series_complete','La serie ha terminado. Cread una sala nueva para otra.');
      if(room.players.length<2) return error(ws,'not_enough','Hacen falta al menos dos jugadores.');
      if(room.phase!=='lobby'&&room.phase!=='end') return error(ws,'in_progress','La partida ya ha empezado.');
      room.lastAt=Date.now(); start(room);
    } else if(m.type==='press'){
      room.lastAt=Date.now(); press(room,id,m.round);
    } else error(ws,'unknown_command','Acción no reconocida.');
  }
  function onConnection(ws) {
    if(clients.size>=maxSockets) { error(ws,'server_full','El servidor está lleno.');ws.close(1013,'capacity');return; }
    ws.mazo=null;
    clients.add(ws);
    let pong=true,earned=Date.now(),tokens=22;
    ws.on('pong',()=>{pong=true;});
    ws.mazoHeartbeat=()=>{if(!pong){ws.terminate();return;}pong=false;ws.ping();};
    ws.on('close',()=>{clients.delete(ws);depart(ws);});
    ws.on('error',()=>ws.terminate());
    ws.on('message',async(raw,binary)=>{
      if(binary||raw.length>MAX_PAYLOAD){ws.close(binary?1003:1009,'unsupported payload');return;}
      const now=Date.now();tokens=Math.min(22,tokens+(now-earned)*.016);earned=now;
      if(tokens<1){ws.close(1008,'rate limit');return;}
      tokens--;
      let m;
      try{m=JSON.parse(raw.toString());}catch{return error(ws,'bad_message','Mensaje no válido.');}
      if(!m||typeof m!=='object'||Array.isArray(m)||typeof m.type!=='string') return error(ws,'bad_message','Mensaje no válido.');
      try {
        const [shared,notes]=await rules;
        if(ws.readyState===1) command(ws,m,shared,notes);
      } catch {
        error(ws,'internal','No se pudo completar esa acción.');
      }
    });
  }
  wss.on('connection',onConnection);
  const cleanup=setInterval(()=>{
    for(const ws of clients) if(ws.readyState===1) ws.mazoHeartbeat();
    for(const r of rooms.values()) if(Date.now()-r.lastAt>(times.ttl ?? 25*60_000)) destroy(r);
  },times.heartbeat ?? 30_000);
  cleanup.unref?.();
  wss.once('close',()=>{
    clearInterval(cleanup);
    for(const r of rooms.values()){clear(r);clearRoundClock(r);}
    rooms.clear();
  });
}

module.exports=attachMazo;
