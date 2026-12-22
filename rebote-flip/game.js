"use strict";
const {$,ns}={ $:s=>document.querySelector(s),ns:"http://www.w3.org/2000/svg"};
const {W,H,INSET,LAUNCH_Y,MIN_Y,MAX_Y,TARGET_RADIUS,clamp,incomingX,drawBounds,obstacleLayout,launchPath,layoutPath,positionAt}=Rebound;
const opts=$("#options"), welcome=$("#welcome"), match=$("#match"), mount=$("#lanes"), clock=$("#clock");
const results=$("#results"), roundCallout=$("#round-callout"), roundCalloutText=$("#round-callout span"), firstInstruction="Mira la flecha y dibuja una rampa para desviar la bola.";
const FLIGHT_SPEED=.730, ROUND_MS=30_000, ROUND_BREAK_MS=3_000, WINS_TO_CHAMPION=3, ROUND_INTRO_MS=2400;
const DRAW_INSET=36, TIE_MS=400, GOLDEN_MS=12000, GOLDEN_WINDOW=400;
let golden=null;
const scoredAt=row=>typeof row.scoreAt==="number"&&Number.isFinite(row.scoreAt);
function roundDecision(rows){
  const high=Math.max(...rows.map(r=>r.value)), top=rows.filter(r=>r.value===high);
  if(top.length===1)return {winner:top[0],decision:"points"};
  if(high===0||!top.every(scoredAt))return {top};
  top.sort((a,b)=>a.scoreAt-b.scoreAt);
  const close=top.filter(r=>r.scoreAt-top[0].scoreAt<=TIE_MS);
  return close.length===1?{winner:close[0],decision:"speed"}:{top:close};
}
function seeded(seed){
  let h=2166136261;
  for(const ch of String(seed))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
  return n=>((h=(Math.imul(h,1664525)+1013904223)>>>0)/4294967296*n)|0;
}
function goldenPuzzle(seed){
  const pick=seeded(seed), cap=kind==="mixed"?limit:100;
  let answer,label,note,wrong=[];
  if(kind==="notes"){
    note=pick(NOTES.length);answer=NOTES[note];
    const other=NOTES.filter(n=>n!==answer);
    wrong=[other.splice(pick(other.length),1)[0],other[pick(other.length)]];
  }else{
    let a,b,op;
    if(kind==="times"){a=2+pick(9);b=2+pick(9);op="×";answer=a*b;}
    else if(pick(2)){a=1+pick(cap-1);b=1+pick(cap-a);op="+";answer=a+b;}
    else{a=2+pick(cap-1);b=1+pick(a-1);op="−";answer=a-b;}
    label=a+" "+op+" "+b+" = ?";
    const other=[...new Set([answer-1,answer+1,answer-2,answer+2,answer-10,answer+10])].filter(n=>n>=0&&n<=cap);
    wrong=[other.splice(pick(other.length),1)[0],other[pick(other.length)]];
  }
  wrong.splice(pick(3),0,answer);
  return {q:{answer,label,note,choices:wrong},row:62+pick(3)*3,origin:144+pick(13),drop:(pick(2)?1:-1)*(10+pick(7))};
}
const DEFAULT_KIND="notes";
const NOTES=["Do grave","Re","Mi","Fa","Sol","La","Si","Do agudo"];
const CPU_LEVELS=new Map([
  ["easy",{name:"Fácil",think:3100,jitter:1550,accuracy:.65}],
  ["normal",{name:"Normal",think:1700,jitter:850,accuracy:.87}],
  ["hard",{name:"Rebotron 3000",think:310,jitter:190,accuracy:1}]
]);
const winsToChampion=()=>onlineRound?(lastNetState?.winsToChampion===3?3:2):WINS_TO_CHAMPION;
const cpuLevel=()=>CPU_LEVELS.get(series?.options.difficulty)??CPU_LEVELS.get("normal");
const isCpu=i=>Boolean(!onlineRound&&series?.options.count===1&&i===1);
const playerLabel=i=>isCpu(i)?series.options.difficulty==="hard"?"Rebotron 3000":"Ordenador":"Jugador "+(i+1);
const allowedMax=[20,40,60,100];
const inks=["#72f9d1","#ffc76d","#e9acff","#83c5ff"];
const rand=n=>Math.floor(Math.random()*n);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
let lanes=[], previous=[], pointers=new Map(), stopped=true, closing=false, finishAt=0, raf=0, lastClock="", kind=DEFAULT_KIND, limit=100;
let series=null, afterResult=0, onlineRound=null, lastOnlinePhase="", lastNetState=null, pendingScore=null;
let onlineWaiting=false, roundObstacles=null;
function node(tag,props={},parent=null,isSvg=false){
  const n=isSvg?document.createElementNS(ns,tag):document.createElement(tag);
  for(const [k,v] of Object.entries(props))k==="text"?n.textContent=v:n.setAttribute(k,v);
  parent?.append(n);return n;
}
const el=(tag,props,parent)=>node(tag,props,parent);
const sv=(tag,props,parent)=>node(tag,props,parent,true);
function question(k,i,old){
  if(k==="notes"){
    const pool=NOTES.filter(note=>!previous.includes(note)),answer=pool[rand(pool.length)];
    previous[i]=answer;
    let wrong=shuffle(NOTES.filter(note=>note!==answer)).slice(0,2);
    if(old&&[answer,...wrong].every(note=>old.choices.includes(note)))wrong[1]=NOTES.find(note=>!old.choices.includes(note));
    return {note:NOTES.indexOf(answer),answer,choices:shuffle([answer,...wrong])};
  }
  const cap=k==="mixed"?limit:100;
  let a,b,answer,op,key;
  do{
    if(k==="times"){
      a=2+rand(9);b=2+rand(9);answer=a*b;op="×";key=Math.min(a,b)+"×"+Math.max(a,b);
    }else if(rand(2)){
      a=1+rand(cap-1);b=1+rand(cap-a);answer=a+b;op="+";key=Math.min(a,b)+"+"+Math.max(a,b);
    }else{
      a=2+rand(cap-1);b=1+rand(a-1);answer=a-b;op="−";key=a+op+b;
    }
  }while(previous.includes(key));
  previous[i]=key;
  const nearby=shuffle(k==="times"?[a*(b+1),a*(b-1),(a+1)*b,(a-1)*b,answer-1,answer+1,answer+2]:[answer-1,answer+1,answer-10,answer+10,answer-2,answer+2]);
  const wrong=[...new Set(nearby)].filter(n=>n>=0&&n<=cap&&n!==answer).slice(0,2);
  while(wrong.length<2){const n=rand(cap+1);if(n!==answer&&!wrong.includes(n))wrong.push(n);}
  if(old&&[answer,...wrong].every(n=>old.choices.includes(n))){
    let n=rand(cap+1);
    while(n===answer||old.choices.includes(n))n=(n+1)%(cap+1);
    wrong[1]=n;
  }
  return {label:a+" "+op+" "+b+" = ?",answer, choices:shuffle([answer,...wrong])};
}
function questionView(l){
  const area=l.questionText,q=l.q;
  area.classList.toggle("is-staff",q.note!==undefined);
  if(q.note===undefined){area.textContent=q.label;return;}
  area.replaceChildren();
  const staff=sv("svg",{viewBox:"0 0 116 58",role:"img","aria-label":"Lee la nota en clave de sol",class:"staff"},area);
  for(let y=10;y<=42;y+=8)sv("path",{d:"M7 "+y+" H111",class:"staff-line"},staff);
  // A vector clef stays legible even where no specialist music font is installed.
  sv("path",{class:"staff-clef",d:"M23 51c-4 3-10 1-10-4 0-3 5-4 6-1 1 4-6 4-4 1 M23 51c5-3 2-13 0-23C21 19 18 11 22 5c1-3 5-6 7-3 5 7-3 15-10 21-7 6-10 11-7 17 2 5 12 6 17 1 4-4 2-11-3-13-5-2-10 1-9 5 0 2 1 4 4 4"},staff);
  const y=50-4*q.note, x=74, up=q.note<6;
  if(q.note===0)sv("path",{class:"staff-line ledger",d:"M63 50 H85"},staff);
  sv("ellipse",{class:"staff-note",cx:x,cy:y,rx:5.7,ry:4,transform:"rotate(-19 "+x+" "+y+")"},staff);
  sv("path",{class:"staff-stem",d:up?"M79 "+y+" v-22":"M69 "+y+" v22"},staff);
}
function targets(l){
  const row=golden?.puzzle.row??(62+rand(3)*3);
  l.targets=[50,150,250].map((x,i)=>({x,y:row+(i===1?-5:5),value:l.q.choices[i]}));
  l.targetEls=l.targets.map(({x,y,value})=>{
    const g=sv("g",{class:"target",transform:"translate("+x+" "+y+")"},l.bumpers);
    sv("circle",{class:"rim",r:TARGET_RADIUS},g);sv("circle",{class:"face",r:TARGET_RADIUS-5},g);
    sv("path",{class:"shine",d:"M-19 -14Q-9 -24 7 -22"},g);
    if(typeof value==="string"&&value.includes(" ")){
      const answer=sv("text",{class:"answer note-two",y:0},g);
      for(const [j,label] of value.split(" ").entries())sv("tspan",{x:0,y:j===0?-8:10,text:label},answer);
    }else sv("text",{class:typeof value==="string"?"answer note-one":value===100?"answer compact":"answer",y:1,text:value},g);
    return g;
  });
}
function makeLane(i){
  const cpu=isCpu(i), name=playerLabel(i);
  const wrap=el("section",{class:"lane","aria-label":name},mount);wrap.style.setProperty("--ink",inks[i]);
  const head=el("div",{class:"lane-head"},wrap);
  el("h2",{text:name,title:cpu?"Ordenador · "+cpuLevel().name:name},head);
  const meters=el("div",{class:"lane-meters"},head);
  const winMeter=el("span",{class:"lane-wins",hidden:"",role:"img"},meters);
  el("span",{"aria-hidden":"true",text:"🏆"},winMeter);
  const winValue=el("strong",{text:"0/"+winsToChampion()},winMeter);
  const score=el("strong",{class:"points",text:"0 pts"},meters);
  const speedBadge=el("span",{class:"speed-badge lane-speed-badge",role:"img","aria-label":"Primero en llegar","aria-hidden":"true",title:"Primero en llegar"},meters);
  el("span",{class:"lane-speed-long","aria-hidden":"true",text:"Primero en llegar"},speedBadge);
  el("span",{class:"lane-speed-short","aria-hidden":"true",text:"1.º"},speedBadge);
  const questionText=el("div",{class:"question","aria-live":"polite"},wrap);
  const s=sv("svg",{viewBox:"0 0 "+W+" "+H,role:"group",tabindex:cpu?-1:0,class:"machine","aria-label":cpu?"Tablero de "+name:"Tablero del jugador "+(i+1)+". Dibuja una línea para rebotar. Con el teclado, usa las flechas izquierda y derecha para inclinar y pulsa Intro para lanzar."},wrap);
  const defs=sv("defs",{},s), id="ball-"+i;
  const grad=sv("radialGradient",{id,cx:".33",cy:".25",r:".72"},defs);
  for(const [offset,color] of [["0","#fff"],[".34","#fff6c1"],[".68","#ffcc73"],["1","#a9465a"]])sv("stop",{offset,"stop-color":color},grad);
  const palette=(tag,id,attrs,stops)=>{
    const g=sv(tag,{id,...attrs},defs);
    for(const [offset,color,opacity] of stops)sv("stop",{offset,"stop-color":color,"stop-opacity":opacity??1},g);
    return "url(#"+id+")";
  };
  const backdrop=palette("linearGradient","cabinet-"+i,{x1:0,y1:0,x2:0,y2:1},[[0,"#302150"],[.24,"#191637"],[.73,"#141a35"],[1,"#302052"]]);
  const pocket=palette("radialGradient","well-"+i,{cx:".5",cy:".08",r:".86"},[[0,"#b388ed",.22],[.55,"#593b87",.10],[1,"#19162d",0]]);
  const metal=palette("linearGradient","metal-"+i,{x1:0,y1:0,x2:0,y2:1},[[0,"#fbd185"],[.2,"#5b457a"],[.70,"#443e75"],[1,"#bb8f65"]]);
  const drawFill=palette("linearGradient","drawing-"+i,{x1:0,y1:0,x2:0,y2:1},[[0,"#252b4e"],[.47,"#222646"],[1,"#302752"]]);
  const plate=sv("g",{class:"playfield-decor","aria-hidden":"true"},s);
  const panel=sv("rect",{x:5,y:5,width:W-10,height:H-10,rx:25,class:"panel",fill:backdrop},plate);
  const panelWell=sv("rect",{x:17,y:17,width:W-34,height:H-34,rx:19,fill:pocket},plate);
  const bevel=sv("rect",{x:11,y:11,width:W-22,height:H-22,rx:20,fill:"none",stroke:metal,class:"cabinet-bevel"},plate);
  const rails=sv("rect",{x:INSET+5,y:19,width:W-(INSET+5)*2,height:H-38,rx:17,class:"rail"},plate);
  const accents=sv("path",{class:"cabinet-accents"},plate);
  sv("path",{class:"cabinet-hardware",d:"M119 17h62m-45 0 4 5h20l4-5 M12 42v-10q0-12 12-12h11 M288 42v-10q0-12-12-12h-11"},plate);
  const zone=sv("rect",{x:DRAW_INSET,y:MIN_Y,width:W-DRAW_INSET*2,height:MAX_Y-MIN_Y,rx:15,class:"draw-zone",fill:drawFill},plate);
  const drawCorners=sv("path",{class:"draw-corners"},plate);
  const drawTab=sv("rect",{x:91,width:118,height:21,rx:10,class:"draw-tab"},plate);
  const zoneLabel=sv("text",{x:W/2,y:MAX_Y-12,text:"DIBUJA AQUÍ",class:"zone-label"},plate);
  const arrow=sv("path",{class:"drop-arrow"},s);
  const bumpers=sv("g",{class:"bumpers"},s);
  const hazards=sv("g",{class:"hazards","aria-hidden":"true"},s);
  const guidePath=sv("path",{class:"guide-path","aria-hidden":"true"},s);
  const platformBase=sv("line",{class:"platform-base"},s), line=sv("line",{class:"platform"},s);
  const ball=sv("circle",{class:"ball",r:10,fill:"url(#"+id+")"},s), burst=sv("g",{},s);
  const status=el("div",{class:"lane-status","aria-live":"polite"},wrap);
  const l={i,cpu,cpuAt:0,wrap,questionText,score,winMeter,winValue,speedBadge,s,panel,panelWell,bevel,rails,accents,zone,drawCorners,drawTab,zoneLabel,arrow,line,platformBase,guidePath,bumpers,hazards,ball,burst,status,obstacles:[],obstacleEls:[],obstacleHeight:null,origin:150,value:0,round:0,angle:0,height:H,extra:0,baseDrop:10,dropAngle:0,lean:rand(2)?1:-1,drag:null,flight:null,cooldown:0,needsNew:false};
  s.addEventListener("keydown",e=>{
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      e.preventDefault();aim(l,e.key==="ArrowLeft"?-1:1);
    }else if(e.key==="Enter"||e.key===" "){
      e.preventDefault();if(canAim(l)){if(!l.plan)keyboardLine(l);fireBall(l);}
    }
  });
  s.addEventListener("pointerdown",e=>startPointer(e,l));
  s.addEventListener("lostpointercapture",e=>releasePointer(e,true));
  nextRound(l,true);
  return l;
}
function setPoint(n,p){n.setAttribute("cx",p.x);n.setAttribute("cy",p.y);}
function setLine(n,a,b){
  for(const [k,v] of Object.entries({x1:a.x,x2:b.x,y1:a.y,y2:b.y}))n.setAttribute(k,v);
}
function nextRound(l,newQuestion){
  l.cpuAt=0;l.angle=0;l.drag=null;l.flight=null;l.cooldown=0;l.needsNew=false;
  l.wrap.classList.remove("good","bad","flying");
  if(newQuestion){
    l.q=golden?.puzzle.q??question(kind,l.i,l.q);l.round++;
    l.lean*=-1;l.baseDrop=golden?.puzzle.drop??(l.lean*(10+rand(7)));
    l.origin=golden?.puzzle.origin??(144+rand(13));
    questionView(l);
    l.bumpers.replaceChildren();targets(l);
  }
  l.targetEls.forEach(g=>g.classList.remove("goal","miss"));
  l.status.textContent="";
  l.burst.replaceChildren();
  renderTrack(l);
  setPoint(l.ball,{x:l.origin,y:LAUNCH_Y});
  drawPlatform(l,null);
  updateControls(l);
}
function availableHeight(l){
  if(golden)return H;
  const box=l.s.getBoundingClientRect();
  return box.width>0&&box.height>0?Math.max(H,Math.round(W*box.height/box.width)):H;
}
function renderObstacles(l){
  if(l.obstacleHeight===l.height)return;
  l.obstacleHeight=l.height;
  l.obstacles=roundObstacles===null?[]:obstacleLayout(roundObstacles,l.height);
  l.hazards.replaceChildren();
  l.obstacleEls=l.obstacles.map(({x,y,r})=>{
    const group=sv("g",{class:"obstacle",transform:"translate("+x+" "+y+")"},l.hazards);
    sv("circle",{class:"obstacle-ring",r:r+3},group);
    sv("circle",{class:"obstacle-face",r},group);
    const d=r*.60, edge=r*.93;
    sv("path",{class:"obstacle-teeth",d:"M0 "+(-edge)+"V"+(-d)+" M0 "+d+"V"+edge+" M"+(-edge)+" 0 H"+(-d)+" M"+d+" 0 H"+edge},group);
    sv("path",{class:"obstacle-core",d:"M-7 0 0-7 7 0 0 7Z"},group);
    return group;
  });
}
function renderTrack(l){
  l.height=availableHeight(l);l.extra=l.height-H;
  const extra=l.extra,bounds=drawBounds(l.height),y=(bounds.min+bounds.max)/2;
  const base=l.baseDrop*Math.PI/180;
  l.dropAngle=Math.atan(Math.tan(base)*(362-LAUNCH_Y)/(y-LAUNCH_Y))*180/Math.PI;
  l.s.setAttribute("viewBox","0 0 "+W+" "+l.height);
  for(const [part,inset] of [[l.panel,10],[l.panelWell,34],[l.bevel,22],[l.rails,38]])part.setAttribute("height",l.height-inset);
  const foot=l.height-24, fl=foot-11, top=bounds.min, bottom=bounds.max;
  l.accents.setAttribute("d","M19 93V151 Q19 158 24 164 M281 93V151 Q281 158 276 164 M19 "+fl+" V"+foot+" Q19 "+(foot+8)+" 28 "+(foot+8)+" H42 M281 "+fl+" V"+foot+" Q281 "+(foot+8)+" 272 "+(foot+8)+" H258");
  l.zone.setAttribute("y",top);l.zone.setAttribute("height",bottom-top);
  const left=DRAW_INSET, right=W-left;
  l.drawCorners.setAttribute("d",[
    "M"+(left+3)+" "+(top+23)+"v-6q0-14 14-14h8",
    "M"+(right-3)+" "+(top+23)+"v-6q0-14-14-14h-8",
    "M"+(left+3)+" "+(bottom-23)+"v6q0 14 14 14h8",
    "M"+(right-3)+" "+(bottom-23)+"v6q0 14-14 14h-8",
  ].join(" "));
  l.drawTab.setAttribute("y",bottom-29);l.zoneLabel.setAttribute("y",bottom-15);
  renderObstacles(l);
  const dy=53+Math.min(170,extra*.27),d=l.dropAngle*Math.PI/180,sx=l.origin+Math.tan(d)*17,sy=LAUNCH_Y+17;
  const ex=incomingX(l.origin,l.dropAngle,sy+dy),ey=sy+dy;
  const a={x:ex-Math.sin(d)*12-Math.cos(d)*8,y:ey-Math.cos(d)*12+Math.sin(d)*8};
  const b={x:ex-Math.sin(d)*12+Math.cos(d)*8,y:ey-Math.cos(d)*12-Math.sin(d)*8};
  l.arrow.setAttribute("d","M"+sx+" "+sy+" L"+ex+" "+ey+" M"+a.x+" "+a.y+" L"+ex+" "+ey+" L"+b.x+" "+b.y);
}
const resizeTracks=()=>{
  for(const l of lanes)if(!l.flight&&!l.cooldown&&l.drag===null&&l.height!==availableHeight(l)){
    renderTrack(l);
    if(l.drawn){drawPlatform(l,null);l.status.textContent="";}
  }
};
const resizeObserver=typeof ResizeObserver==="function"?new ResizeObserver(resizeTracks):null;
function getPoint(l,e){
  const matrix=l.s.getScreenCTM();
  if(!matrix)return null;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
  return {x:p.x,y:p.y};
}
function bounded(p,l){const b=drawBounds(l.height);return {x:clamp(p.x,DRAW_INSET,W-DRAW_INSET),y:clamp(p.y,b.min,b.max-12)};}
function canAim(l,computer=false){return (!l.cpu||computer)&&!stopped&&!closing&&!l.goldenHit&&!l.flight&&!l.cooldown&&l.drag===null&&performance.now()>=startsAt&&performance.now()<finishAt&&(!onlineRound||window.ReboteOnline?.connected?.()!==false);}
function updateControls(l){
  l.s.setAttribute("aria-busy",String(Boolean(l.flight||l.cooldown)));
}
function drawPlatform(l,line){
  l.drawn=line;
  const plan=line?launchPath(line,l.origin,l.targets,l.dropAngle,l.height,l.obstacles):null;
  l.plan=plan;
  l.guidePath.setAttribute("d",plan&&guideEnabled()?plan.nodes.map((p,i)=>(i?"L":"M")+p.x.toFixed(2)+" "+p.y.toFixed(2)).join(" "):"");
  l.s.classList.toggle("drawn",!!line);l.s.classList.toggle("viable",!!plan);
  if(line){setLine(l.line,line.a,line.b);setLine(l.platformBase,line.a,line.b);}
}
function startPointer(e,l){
  if(e.button!==0||pointers.has(e.pointerId)||!canAim(l))return;
  const p=getPoint(l,e), b=drawBounds(l.height);if(!p||p.x<DRAW_INSET||p.x>W-DRAW_INSET||p.y<b.min||p.y>b.max)return;
  e.preventDefault();ReboundAudio.unlock();
  l.drag=e.pointerId;l.start=bounded(p,l);pointers.set(e.pointerId,l);
  drawPlatform(l,{a:l.start,b:l.start});
  l.status.textContent="";
  try{l.s.setPointerCapture(e.pointerId);}catch(_){}
}
function movePointer(e){
  const l=pointers.get(e.pointerId);if(!l)return;
  const p=getPoint(l,e);if(!p)return;
  e.preventDefault();drawPlatform(l,{a:l.start,b:bounded(p,l)});
}
function releasePointer(e,cancel=false){
  const l=pointers.get(e.pointerId);if(!l)return;
  if(!cancel)movePointer(e);
  pointers.delete(e.pointerId);l.drag=null;
  try{if(l.s.hasPointerCapture(e.pointerId))l.s.releasePointerCapture(e.pointerId);}catch(_){}
  if(cancel){drawPlatform(l,null);l.status.textContent="";return;}
  if(!l.plan){l.status.textContent="Haz la raya más larga y cruza la caída";return;}
  fireBall(l);
}
function keyboardLine(l){
  const half=57, dy=half*Math.tan(l.angle*Math.PI/180), b=drawBounds(l.height), y=(b.min+b.max)/2;
  const cx=incomingX(l.origin,l.dropAngle,y);
  drawPlatform(l,{a:{x:cx-half,y:y-dy},b:{x:cx+half,y:y+dy}});
  l.status.textContent=l.plan?"Rampa lista. Pulsa Intro.":"Ajusta la inclinación";
}
function aim(l,dir){if(canAim(l)){l.angle=clamp(l.angle+dir*6,-36,36);keyboardLine(l);}}
function fireBall(l,computer=false){
  if(!canAim(l,computer)||!l.plan)return;
  ReboundAudio.unlock();
  ReboundAudio.play("launch");
  const route=layoutPath(l.plan.nodes);
  l.flight={t:performance.now(),route,hit:l.plan.hit,total:route.at(-1).d,eventIndex:1};
  l.wrap.classList.add("flying");
  l.status.textContent="";
  updateControls(l);
}
function cpuRamp(l,desired){
  const b=drawBounds(l.height), r=l.dropAngle*Math.PI/180;
  const target=l.targets[desired];let best=null;
  for(const fraction of [.45,.12,.76]){
    const y=b.min+(b.max-b.min)*fraction, x=incomingX(l.origin,l.dropAngle,y);
    const slope=(Math.PI/2-r+Math.atan2(target.y-y,target.x-x))/2;
    for(const delta of [0,.025,-.025,.055,-.055,.10,-.10,.17,-.17,.25,-.25]){
      const a=slope+delta, dx=Math.cos(a),dy=Math.sin(a);
      const half=Math.min(43,(x-DRAW_INSET)/Math.max(.001,Math.abs(dx)),(W-DRAW_INSET-x)/Math.max(.001,Math.abs(dx)),(y-b.min)/Math.max(.001,Math.abs(dy)),(b.max-y)/Math.max(.001,Math.abs(dy)));
      if(half<15)continue;
      const line={a:{x:x-half*dx,y:y-half*dy},b:{x:x+half*dx,y:y+half*dy}};
      const plan=launchPath(line,l.origin,l.targets,l.dropAngle,l.height,l.obstacles);
      if(plan?.hit!==desired)continue;
      const length=layoutPath(plan.nodes).at(-1).d;
      if(!best||length<best.length)best={line,length};
      if(plan.nodes.length===3)return line;
    }
  }
  return best?.line??null;
}
function tickCpu(l,now){
  if(!canAim(l,true))return;
  const {think,jitter,accuracy}=cpuLevel();
  if(!l.cpuAt){l.cpuAt=now+think+rand(jitter);return;}
  if(now<l.cpuAt)return;
  const targets=l.targets.map((_,i)=>i), correct=targets.find(i=>l.targets[i].value===l.q.answer);
  const desired=Math.random()<accuracy?correct:shuffle(targets.filter(i=>i!==correct))[0];
  const line=cpuRamp(l,desired)??cpuRamp(l,desired===correct?targets[(correct+1)%3]:targets.find(i=>i!==correct&&i!==desired));
  if(!line){l.cpuAt=now+450;return;}
  drawPlatform(l,line);fireBall(l,true);
}
function burstAt(l,p,good){
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const g=sv("g",{transform:"translate("+p.x+" "+p.y+")"},l.burst);
  sv("circle",{r:7,class:good?"burst-ring won":"burst-ring"},g);
  for(let j=0;j<10;j++){
    const a=j*Math.PI/5+Math.random()*.15;
    const c=sv("circle",{r:j%3===0?3.6:2.4,class:good?"bit won":"bit"},g);
    c.style.setProperty("--dx",Math.cos(a)*(21+rand(18))+"px");
    c.style.setProperty("--dy",Math.sin(a)*(21+rand(18))+"px");
  }
  setTimeout(()=>g.remove(),580);
}
function settle(l,now,index){
  const hit=l.targets[index], good=hit?.value===l.q.answer;
  if(hit)ReboundAudio.play(good?"good":"miss");
  l.flight=null;l.guidePath.setAttribute("d","");l.cooldown=now+(good?785:920);l.needsNew=Boolean(hit);
  l.wrap.classList.remove("flying");l.wrap.classList.add(good?"good":"bad");
  if(hit){
    l.targetEls[index].classList.add(good?"goal":"miss");
    burstAt(l,hit,good);
    l.status.textContent=good?"¡"+hit.value+"! +1 punto":hit.value+" no es correcto. "+(kind==="notes"?"Nueva nota.":"Nueva operación.");
  }else l.status.textContent="No dio a un número. Prueba otro ángulo.";
  if(golden){
    l.needsNew=false;
    if(hit&&!good)l.status.textContent=hit.value+" no es correcto. Prueba otra vez.";
    if(good&&!l.goldenHit){
      l.goldenHit=true;updateControls(l);l.status.textContent="¡Acierto de oro!";
      if(onlineRound){
        pendingScore={golden:true,roundId:onlineRound.roundId};sendPendingScore();
      }else if(!golden.hits.some(h=>h.i===l.i))golden.hits.push({i:l.i,at:now});
    }
    return;
  }
  if(good){l.value++;l.scoreAt=now;l.score.textContent=points(l.value);
    if(onlineRound){
      pendingScore={score:l.value,roundId:onlineRound.roundId};
      sendPendingScore();
      if(lastNetState)paintBoard(networkRows(lastNetState));
    }else if(series)paintBoard(localRows());
  }
}
function drawFlight(l,now){
  const f=l.flight, d=Math.min(f.total,(now-f.t)*FLIGHT_SPEED), p=positionAt(f.route,d);
  let sound=null;
  while(f.eventIndex<f.route.length-1&&d>=f.route[f.eventIndex].d){
    const contact=f.route[f.eventIndex++];
    const bump=contact.event==="obstacle";
    burstAt(l,contact,contact.event==="ramp"||contact.event==="spring");
    if(bump){
      const obstacle=l.obstacleEls[contact.obstacle];
      obstacle?.classList.remove("impact");
      if(obstacle){void obstacle.getBoundingClientRect();obstacle.classList.add("impact");}
    }
    if(sound!=="ramp"&&sound!=="spring")sound=bump?"wall":contact.event;
    if(contact.event==="spring")l.status.textContent="¡Rebote de la pared!";
  }
  if(sound&&d<f.total)ReboundAudio.play(sound);
  setPoint(l.ball,p);
  if(d>=f.total)settle(l,f.t+f.total/FLIGHT_SPEED,f.hit);
}
const points=n=>n+(n===1?" pt":" pts");
const formatTime=sec=>Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
const victoryCount=n=>n+(n===1?" victoria":" victorias");
function updateRoundCallout(now){
  const show=!golden&&now>=startsAt&&now<roundIntroUntil;
  if(roundCallout.hidden===show)roundCallout.hidden=!show;
  const age=now-startsAt, flashing=show&&age<550;
  const pulse=flashing?"1":"";
  if(match.dataset.introPulse!==pulse)match.dataset.introPulse=pulse;
  if(!flashing)return;
  match.style.setProperty("--green-intro-opacity",String(.5*Math.sin(Math.PI*age/550)));
  if(!roundIntroPlayed){
    roundIntroPlayed=true;
    if(!document.hidden&&age<180)ReboundAudio.play("countdown");
  }
}
function frame(now){
  if(stopped)return;
  updateRoundCallout(now);
  const sec=Math.max(0,Math.ceil(Math.min(golden?GOLDEN_MS:ROUND_MS,finishAt-now)/1000));
  const label=formatTime(sec);
  if(label!==lastClock){
    lastClock=label;clock.textContent=label;clock.classList.toggle("low",sec<=5);
    const warning=sec>=1&&sec<=5;
    match.dataset.countdown=String(warning);
    if(warning&&!document.hidden)ReboundAudio.play("countdown");
  }
  if(now>=finishAt){closeTimedRound();return;}
  if(onlineRound){
    const text=window.ReboteOnline?.connected?.()===false?"Reconectando… El reloj sigue en marcha.":now<startsAt?"Preparad la rampa…":golden?goldenInstruction():firstInstruction;
    if($("#instruction").textContent!==text)$("#instruction").textContent=text;
  }
  lanes.forEach(l=>{if(l.flight)drawFlight(l,now);else if(l.cooldown&&now>=l.cooldown)nextRound(l,l.needsNew);else if(l.cpu)tickCpu(l,now);});
  if(golden&&!onlineRound&&golden.hits.length&&now>=Math.min(...golden.hits.map(h=>h.at))+GOLDEN_WINDOW){endLocalGolden();return;}
  raf=requestAnimationFrame(frame);
}
function closeTimedRound(){
  if(stopped)return;
  closing=true;abort();
  // Resolve only impacts that actually took place by the exact deadline,
  // even when a frame is delayed. An unfinished ball does not earn points.
  for(const l of lanes){
    if(l.flight)drawFlight(l,finishAt);
    l.flight=null;l.wrap.classList.remove("flying");updateControls(l);
  }
  clock.textContent="0:00";clock.classList.add("low");
  stop();
  if(onlineRound){$("#back").hidden=true;$("#instruction").textContent="Esperando el resultado de la sala…";return;}
  if(golden)endLocalGolden();else endLocalRound();
}
function stop(){
  stopped=true;match.dataset.countdown="false";cancelAnimationFrame(raf);roundCallout.hidden=true;match.dataset.introPulse="";
  for(const l of lanes)l.guidePath.setAttribute("d","");
  abort();
}
const abort=()=>{for(const pointerId of pointers.keys())releasePointer({pointerId},true);};
let startsAt=0, roundIntroUntil=0, roundIntroPlayed=false;
const guideEnabled=()=>$("#guide").checked!==false;
function settings(){
  const count=clamp(Number($("#players").value)||1,1,4), option=$("#kind").value;
  const kind=["times","mixed","notes"].includes(option)?option:DEFAULT_KIND, max=Number($("#max").value);
  const difficulty=$("#difficulty").value;
  return {count,kind,difficulty:CPU_LEVELS.has(difficulty)?difficulty:"normal",max:allowedMax.includes(max)?max:100,obstacles:$("#obstacles").checked===true,guide:guideEnabled()};
}
function syncSettings(save=false){
  const cfg=settings();
  $("#max-wrap").hidden=cfg.kind!=="mixed";
  $("#difficulty-wrap").hidden=cfg.count!==1;
  const label=cfg.kind==="times"?"Multiplicaciones":cfg.kind==="notes"?"Notas musicales":"Sumas y restas hasta "+cfg.max;
  $("#menu-state").textContent=(cfg.count===1?"Contra el ordenador · "+CPU_LEVELS.get(cfg.difficulty).name:cfg.count+" jugadores")+" · "+label+(cfg.obstacles?" · Con obstáculos":"");
  if(save)try{localStorage.setItem("rebote-flash-config",JSON.stringify(cfg));}catch(_){}
  return cfg;
}
function restoreSettings(){
  try{
    const cfg=JSON.parse(localStorage.getItem("rebote-flash-config")||"null");
    if(cfg){
      if(CPU_LEVELS.has(cfg.difficulty))$("#difficulty").value=cfg.difficulty;
      if([1,2,3,4].includes(cfg.count))$("#players").value=String(cfg.count);
      if(["times","mixed","notes"].includes(cfg.kind))$("#kind").value=cfg.kind;
      if(allowedMax.includes(cfg.max))$("#max").value=String(cfg.max);
      $("#obstacles").checked=cfg.obstacles===true;
      $("#guide").checked=cfg.guide!==false;
    }
  }catch(_){}
  syncSettings();
}
function openConfig(){
  ReboundAudio.unlock();ReboundAudio.setMusic("menu");
  welcome.hidden=true;$("#configuration").hidden=false;$("#back").hidden=false;
  $("#players").focus({preventScroll:true});
}
function showMenu(leave=true){
  if(leave&&(onlineRound||onlineWaiting))window.ReboteOnline?.leave?.();
  clearTimeout(afterResult);afterResult=0;stop();resizeObserver?.disconnect();
  series=null;golden=null;match.dataset.golden="false";match.dataset.spectating="false";onlineRound=null;onlineWaiting=false;lastOnlinePhase="";lastNetState=null;pendingScore=null;
  ReboundAudio.setMusic("menu");
  $("#app").dataset.active="false";results.hidden=true;match.hidden=true;welcome.hidden=false;$("#configuration").hidden=true;$("#back").hidden=true;
  syncSettings(true);
}
function goldenInstruction(){
  return match.dataset.spectating==="true"?"Los jugadores empatados se disputan la ronda.":"Misma operación para todos. El primer acierto gana la ronda.";
}
function startBoard(indices,round,deadline,start=performance.now(),seed=null,extra=null){
  stop();resizeObserver?.disconnect();mount.replaceChildren();previous=[];lanes=[];results.hidden=true;
  golden=extra?{...extra,puzzle:goldenPuzzle(extra.seed),hits:[]}:null;
  match.dataset.golden=String(Boolean(golden));match.dataset.spectating=String(Boolean(golden)&&!indices.length);
  roundObstacles=seed;$("#app").dataset.active="true";welcome.hidden=true;$("#configuration").hidden=true;match.hidden=false;$("#back").hidden=false;
  clock.classList.remove("low");clock.textContent=formatTime((golden?GOLDEN_MS:ROUND_MS)/1000);lastClock="";
  mount.dataset.players=String(indices.length);
  for(const i of indices)lanes.push(makeLane(i));
  if(golden&&!indices.length)el("p",{class:"golden-spectator",text:"Los jugadores empatados están resolviendo la Bola de oro.",role:"status"},mount);
  $("#round-no").textContent=golden?"BOLA DE ORO · "+(golden.attempt===2?"Último intento":"Desempate"):"Ronda "+round;
  $("#instruction").textContent=golden?goldenInstruction():firstInstruction;
  finishAt=deadline;startsAt=start;
  roundIntroUntil=golden?0:Math.min(deadline,start+ROUND_INTRO_MS);roundIntroPlayed=false;
  roundCalloutText.textContent=golden?"":"Ronda "+round;
  updateRoundCallout(performance.now());
  stopped=false;closing=false;lanes.forEach(l=>{resizeObserver?.observe(l.s);updateControls(l);});resizeTracks();
  ReboundAudio.setMusic("game");
  raf=requestAnimationFrame(frame);
}
function localRows(){
  return lanes.map(l=>({i:l.i,value:l.value,scoreAt:l.scoreAt,wins:series.wins[l.i]||0,total:series.totals[l.i]||0}));
}
function enter(){
  ReboundAudio.unlock();clearTimeout(afterResult);
  if(onlineRound||onlineWaiting)window.ReboteOnline?.leave?.();
  onlineRound=null;onlineWaiting=false;pendingScore=null;lastNetState=null;lastOnlinePhase="";
  const cfg=syncSettings(true);
  series={options:cfg,round:1,wins:Array(Math.max(2,cfg.count)).fill(0),totals:Array(Math.max(2,cfg.count)).fill(0),seed:Date.now()+"-"+rand(1_000_000_000)};
  kind=cfg.kind;limit=cfg.max;startLocalRound();
}
function startLocalRound(){
  const now=performance.now();
  startBoard(series.wins.map((_,i)=>i),series.round,now+ROUND_MS,now,series.options.obstacles?series.seed+":"+series.round:null);
  paintBoard(localRows());
}
function paintBoard(rows){
  const bar=$("#series-board");bar.replaceChildren();
  const first=new Set(), byScore=new Map();
  for(const row of rows)if(row.value>0){
    if(!byScore.has(row.value))byScore.set(row.value,[]);
    byScore.get(row.value).push(row);
  }
  for(const group of byScore.values()){
    if(group.length<2||!group.every(scoredAt))continue;
    group.sort((a,b)=>a.scoreAt-b.scoreAt);
    if(group[1].scoreAt-group[0].scoreAt>TIE_MS)first.add(group[0].i);
  }
  const laneByPlayer=new Map(lanes.map(l=>[l.i,l]));
  const hasRemote=Boolean(onlineRound)&&rows.some(row=>!laneByPlayer.has(row.i));
  bar.hidden=!hasRemote;
  match.dataset.remoteScores=String(hasRemote);
  for(const row of rows){
    const l=laneByPlayer.get(row.i);
    if(l){
      l.speedBadge.hidden=rows.length===1;
      const hidden=String(!first.has(row.i));
      if(l.speedBadge.getAttribute("aria-hidden")!==hidden)l.speedBadge.setAttribute("aria-hidden",hidden);
    }
    if(l&&rows.length>1){
      l.winMeter.hidden=false;
      l.winValue.textContent=row.wins+"/"+winsToChampion();
      l.winMeter.setAttribute("aria-label",victoryCount(row.wins)+" de "+winsToChampion()+" para ganar la serie");
      l.winMeter.setAttribute("title",victoryCount(row.wins)+" en la serie");
    }
    if(l||!hasRemote)continue;
    const pill=el("div",{class:first.has(row.i)?"series-pill is-first":"series-pill"},bar);pill.style.setProperty("--ink",inks[row.i]);
    el("strong",{text:playerLabel(row.i)+(row.self?" · Tú":"")},pill);
    el("span",{text:victoryCount(row.wins)},pill);
    const pointGroup=el("div",{class:"series-points"},pill);
    el("b",{text:points(row.value)},pointGroup);
    if(rows.length>1){
      const badge=el("small",{class:"speed-badge",text:"Primero en llegar"},pointGroup);
      if(!first.has(row.i))badge.setAttribute("aria-hidden","true");
    }
  }
}
function roundConfetti(active,ink){
  const field=$("#winner-confetti");field.replaceChildren();
  if(!active)return;
  results.style.setProperty("--winner-ink",ink);
  const gold=["#fff0a0","#ffffff","#ffa552",ink,ink,ink];
  for(let i=0;i<54;i++){
    const fleck=el("i",{},field), fromLeft=i%2===0;
    fleck.style.setProperty("--from",fromLeft?"12%":"88%");
    fleck.style.setProperty("--cross",(3+(i*29)%94)+"vw");
    fleck.style.setProperty("--up",(16+(i*37)%77)+"vh");
    fleck.style.setProperty("--spin",(180+(i*97)%840)*(fromLeft?1:-1)+"deg");
    fleck.style.setProperty("--lag",(i%9)*21+"ms");
    fleck.style.setProperty("--span",(1730+(i*83)%1710)+"ms");
    fleck.style.setProperty("--fleck",gold[i%gold.length]);
    fleck.style.setProperty("--piece",(7+(i*13)%18)+"px");
  }
}
function resultView(stage,rows,winner,opts={}){
  const final=stage==="series", individual=Boolean(winner);
  ReboundAudio.setMusic(final?"finished":"result");
  results.dataset.stage=stage;results.dataset.victory=String(Boolean(winner));
  results.dataset.individual=String(individual);roundConfetti(individual,individual?inks[winner.i]:null);
  $("#result-kind").textContent=final?(winner?"GANADOR DE LA SERIE":"FIN DE LA SERIE"):individual?"VICTORIA · RONDA "+opts.round:"RONDA "+opts.round+" TERMINADA";
  const winnerName=winner?playerLabel(winner.i):"";
  $("#winner").textContent=winner?(final?winnerName:isCpu(winner.i)?"¡Gana "+winnerName+"!":"¡Gana el "+winnerName+"!"):final?"Serie sin ganador":"¡Empate en la ronda!";
  $("#result-note").textContent=winner?(final?victoryCount(winner.wins)+" en la serie.":points(winner.value)+" · "+victoryCount(winner.wins)+" en la serie."):
      final?"La serie terminó sin ganador.":"El empate no suma victorias.";
  if(!final&&opts.decision){
    const reason={points:"Más aciertos en la ronda.",speed:winner?"Llegó antes a "+(winner.value===1?"1 punto":winner.value+" puntos")+".":"",golden:"Acertó primero en la Bola de oro.",tie:"La Bola de oro no decidió la ronda. El empate no suma victorias."}[opts.decision];
    if(reason)$("#result-note").textContent=winner?reason+" "+points(winner.value)+" · "+victoryCount(winner.wins)+" en la serie.":reason;
  }
  $("#result-note").hidden=final&&Boolean(winner);
  if(final&&winner)$("#result-note").textContent="";
  const list=$("#standings");list.replaceChildren();list.hidden=final;
  const sorted=final?[]:[...rows].sort((a,b)=>b.value-a.value);
  for(const row of sorted){
    const item=el("li",{class:row.i===winner?.i?"is-winner":""},list);item.style.setProperty("--ink",inks[row.i]);
    el("span",{text:playerLabel(row.i)+(row.self?" · Tú":"")},item);
    el("strong",{text:points(row.value)+" · "+victoryCount(row.wins)},item);
  }
  $("#again").hidden=!final||Boolean(onlineRound);
  $("#menu").hidden=!final;
  $("#back").hidden=true;
  results.hidden=false;
  $("#winner").focus({preventScroll:true});
  if(winner)ReboundAudio.play(final?"series":"round");
}
function endLocalRound(){
  if(!series)return;
  const rows=localRows();
  const {winner,decision,top}=roundDecision(rows);
  if(winner){commitLocalRound(rows,winner,decision);return;}
  startLocalGolden(rows,top.map(r=>r.i),1);
}
function startLocalGolden(rows,eligible,attempt){
  const now=performance.now(),seed=series.seed+":"+series.round+":gold:"+attempt;
  startBoard(eligible,series.round,now+650+GOLDEN_MS,now+650,series.options.obstacles?seed:null,{rows,eligible,attempt,seed});
  for(const l of lanes){
    l.value=rows.find(p=>p.i===l.i).value;
    l.score.textContent=points(l.value);
  }
  paintBoard(rows);
}
function endLocalGolden(){
  stop();
  const {rows,eligible,attempt,hits}=golden;
  hits.sort((a,b)=>a.at-b.at);
  const contenders=hits.filter(h=>h.at-hits[0].at<=GOLDEN_WINDOW);
  if(contenders.length===1){
    commitLocalRound(rows,rows.find(r=>r.i===contenders[0].i),"golden");return;
  }
  if(attempt===1){startLocalGolden(rows,contenders.length?contenders.map(h=>h.i):eligible,2);return;}
  commitLocalRound(rows,null,"tie");
}
function commitLocalRound(rows,localWinner,decision){
  match.dataset.golden="false";match.dataset.spectating="false";
  golden=null;
  if(localWinner){series.wins[localWinner.i]++;localWinner.wins=series.wins[localWinner.i];}
  for(const r of rows){series.totals[r.i]+=r.value;r.total=series.totals[r.i];}
  paintBoard(rows);
  resultView("round",rows,localWinner,{round:series.round,decision});
  const cycle=series, champion=rows.find(r=>r.wins>=WINS_TO_CHAMPION)||null;
  afterResult=setTimeout(()=>{
    if(series!==cycle)return;
    if(champion){
      resultView("series",rows,champion);
    }else{series.round++;startLocalRound();}
  },ROUND_BREAK_MS);
}
function networkRows(state){
  return (state.players||[]).filter(p=>Number.isInteger(p.index)&&p.index>=0&&p.index<4).map(p=>({
    i:p.index,id:p.id,self:p.id===state.selfId,value:Math.max(Number(p.score)||0,p.id===state.selfId?(lanes[0]?.value||0):0),
    wins:Number(p.wins)||0,total:Number(p.total)||0,scoreAt:p.id===state.selfId&&(lanes[0]?.value||0)>(Number(p.score)||0)?null:p.scoreAt
  }));
}
function sendPendingScore(){
  if(!pendingScore||!onlineRound||window.ReboteOnline?.connected?.()===false)return;
  if(pendingScore.golden)window.ReboteOnline?.reportGolden?.(pendingScore);
  else window.ReboteOnline?.reportScore?.(pendingScore);
}
function onlineState({detail:state}){
  if(!state||!state.phase)return;
  if(state.phase==="lobby"){onlineWaiting=true;return;}
  const self=(state.players||[]).find(p=>p.id===state.selfId),round=Number(state.round)||1;
  if(!self||!Number.isInteger(self.index)||self.index<0||self.index>=4)return;
  if(state.phase==="playing"){
    if(!onlineRound||onlineRound.roundId!==state.roundId){
      clearTimeout(afterResult);series=null;onlineRound={roundId:state.roundId};pendingScore=null;
      kind=["times","mixed","notes"].includes(state.kind)?state.kind:"times";
      limit=allowedMax.includes(Number(state.max))?Number(state.max):100;
      const t=performance.now(), wall=Date.now();
      const isGolden=state.golden===true,eligible=!isGolden||!Array.isArray(state.eligible)||state.eligible.includes(state.selfId);
      const deadline=Number.isFinite(state.finishAt)?t+state.finishAt-wall:t+(isGolden?GOLDEN_MS:ROUND_MS);
      const start=Number.isFinite(state.startAt)?t+state.startAt-wall:t;
      startBoard(eligible?[self.index]:[],round,deadline,start,state.obstacles===true?state.roundId:null,isGolden?{seed:state.roundId,attempt:state.goldenAttempt}:null);
    }
    const l=lanes[0];
    if(l){
      l.value=Math.max(l.value,Number(self.score)||0);
      l.score.textContent=points(l.value);
      if(pendingScore&&!pendingScore.golden&&Number(self.score)>=pendingScore.score)pendingScore=null;
    }
    lastNetState=state;paintBoard(networkRows(state));
    lastOnlinePhase="playing:"+state.roundId;
  }else if(state.phase==="round"||state.phase==="finished"){
    if(!onlineRound&&match.hidden)return;
    const signature=state.phase+":"+state.roundId;
    if(signature===lastOnlinePhase)return;
    lastNetState=state;lastOnlinePhase=signature;
    stop();closing=true;pendingScore=null;golden=null;match.dataset.golden="false";match.dataset.spectating="false";
    const rows=networkRows(state),winner=rows.find(r=>r.id===state.winnerId)||null;
    // The result always takes the server's score, not a local unconfirmed score.
    for(const row of rows){const server=(state.players||[]).find(p=>p.id===row.id);row.value=Number(server?.score)||0;row.scoreAt=server?.scoreAt;}
    paintBoard(rows);
    resultView(state.phase==="finished"?"series":"round",rows,winner,{round,decision:state.decision});
  }
}
function openOnline(){
  ReboundAudio.unlock();ReboundAudio.setMusic("menu");
  if(!window.ReboteOnline?.open){
    $("#menu-state").textContent="El modo online no está disponible en este momento.";
    return;
  }
  onlineWaiting=true;window.ReboteOnline.open(syncSettings(true));
}
restoreSettings();window.ReboteGame={settings};
opts.addEventListener("submit",e=>{e.preventDefault();enter();});
for(const id of ["#players","#difficulty","#kind","#max","#obstacles","#guide"])$(id).addEventListener("change",()=>syncSettings(true));
$("#local").addEventListener("click",enter);$("#config").addEventListener("click",openConfig);
$("#config-done").addEventListener("click",()=>showMenu());$("#online").addEventListener("click",openOnline);
$("#back").addEventListener("click",()=>showMenu());$("#menu").addEventListener("click",()=>showMenu());$("#again").addEventListener("click",enter);
document.addEventListener("rebote-online-state",onlineState);
document.addEventListener("rebote-online-connection",e=>{if(e.detail?.connected)sendPendingScore();});
document.addEventListener("rebote-online-ended",e=>{showMenu(false);$("#menu-state").textContent=e.detail?.message||"La sala se ha cerrado.";});
window.addEventListener("pointermove",movePointer,{capture:true,passive:false});
window.addEventListener("pointerup",e=>releasePointer(e),true);
window.addEventListener("pointercancel",e=>releasePointer(e,true),true);
window.addEventListener("blur",abort);window.addEventListener("resize",()=>{abort();resizeTracks();});
document.addEventListener("visibilitychange",()=>{if(document.hidden)abort();});
const audioToggle=$("#sound");
function reflectSound(){
  const muted=ReboundAudio.muted;
  audioToggle.setAttribute("aria-pressed",String(!muted));
  audioToggle.title=muted?"Activar sonido":"Silenciar sonido";
}
if(!ReboundAudio.canPlay)audioToggle.hidden=true;
else{reflectSound();audioToggle.addEventListener("click",()=>{ReboundAudio.toggle();reflectSound();});}
const fs=$("#full");
if(!document.fullscreenEnabled||!document.documentElement.requestFullscreen)fs.hidden=true;
else{
  fs.addEventListener("click",async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(_){}});
  document.addEventListener("fullscreenchange",()=>{const t=document.fullscreenElement?"Salir de pantalla completa":"Pantalla completa";fs.title=t;fs.setAttribute("aria-label",t);});
}
