/* DreamTouch: optional melody notation. Reads the existing attack clock;
   does not drive audio, the metronome or any scoring. */
(()=>{
'use strict';
const app=document.getElementById('app'), panel=document.getElementById('performance');
const pad=document.getElementById('pad');
const raw=document.getElementById('dt-display-score');
if(!raw)return;
const {key,num,den,measure,pickup,tick,events,page:preferredPage}=JSON.parse(raw.textContent);
if(!events.length||!(tick>0))return;
const times=scoreTimes.map(t=>Math.round((t-scoreTimes[0])/tick));
const firstBar=pickup?1:0;
const barOf=t=>t<pickup?0:firstBar+Math.floor((t-pickup)/measure);
const barStart=b=>b<firstBar?0:pickup+(b-firstBar)*measure;
const yFor=p=>76-4*p;
const bars=Array.from({length:barOf(events.at(-1)[0])+1},(_,i)=>({id:i,start:barStart(i),length:i<firstBar?pickup:measure,notes:[]}));
const keyAlt=Array(7).fill(0);(key<0?[6,2,5,1,4,0,3]:[3,0,4,1,5,2,6]).slice(0,Math.abs(key)).forEach(n=>keyAlt[n]=Math.sign(key));
const pitchClass=p=>((p%7)+7)%7;
for(const [start,len,i,heads,n,dots,triplet,tied,ornament] of events){
 const bar=bars[barOf(start)];
 bar.notes.push({start,len,i,heads,n,dots,triplet,tied,ornament});
}
for(const {notes} of bars){
 const state=new Map();
 for(const n of notes)n.pitches=n.heads.map(([p,alter])=>{
  const was=state.get(p)??keyAlt[pitchClass(p)];
  if(!n.tied)state.set(p,alter);
  return [p,!n.tied&&alter!==was?alter:null];
 });
}
const css=document.createElement('style');css.textContent=`
.dt-mini-score{box-sizing:border-box;flex:none;width:min(calc(100% - 24px),590px);margin:0 auto 5px;padding:5px 10px 0;border-radius:12px;background:#fff6e6;color:#302129;border:1px solid #e6c6a9;box-shadow:0 6px 16px #08030529;pointer-events:none;z-index:2}
 .dt-mini-score[hidden]{display:none!important}
.dt-score-options{display:flex;justify-content:center;flex-wrap:wrap;gap:6px;max-width:100%;margin:2px 0 7px}
#intro .dt-score-options button{min-height:36px;margin:0;padding:7px 12px}
#dt-intro-score{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid #756237;border-radius:20px;background:#1f2939;color:#eff4ff;font:600 12px system-ui}
#dt-intro-score[aria-pressed=true]{background:#e8bc67;color:#251a18;border-color:#946a25}
#dt-intro-score:focus-visible{outline:2px solid #fff4d8;outline-offset:2px}
.dt-score-cursor{fill:none;stroke:#174f87;stroke-width:2.5;stroke-linecap:round}
.dt-score-cursor path,.dt-score-cursor circle{vector-effect:non-scaling-stroke}
.dt-score-cursor circle{fill:#174f87;stroke:#fff6e6;stroke-width:1.5}.dt-score-cursor .dt-duration-cursor-fill{stroke:#149b58;stroke-width:3.4}.dt-score-cursor.dt-duration-full circle{fill:#149b58}
.dt-score-label{display:flex;justify-content:space-between;align-items:center;gap:8px;font:600 11px/1.1 system-ui,sans-serif}
.dt-score-label span:last-child{color:#69434a;font-weight:500;text-align:right}
.dt-mini-score svg{display:block;width:100%;height:clamp(72px,12vh,106px);color:#32232b;overflow:visible}
.dt-mini-score .dt-note-mark{visibility:hidden}.dt-mini-score .dt-note-mark.dt-note-current{visibility:visible}
.dt-mini-score .dt-note-current{color:#8e321e}
@media(max-height:500px){.dt-mini-score{padding-top:3px;margin-bottom:2px}.dt-mini-score svg{height:64px}}
`;
document.head.append(css);
const strip=document.createElement('section');strip.className='dt-mini-score';strip.hidden=true;
const label=document.createElement('div');label.className='dt-score-label';
const title=document.createElement('span'), status=document.createElement('span');label.append(title,status);strip.append(label);
const ns='http://www.w3.org/2000/svg';
function el(tag,attrs={},parent=null){
 const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
 parent?.append(n);return n;
}
const svg=el('svg',{viewBox:'0 0 360 94',role:'img',focusable:'false'},strip);
panel.insertBefore(strip,pad);
const options=document.createElement('div');options.className='dt-score-options';
const metro=document.getElementById('dt-intro-metronome');
(metro||document.getElementById('dt-mode-summary')).after(options);
if(metro)options.append(metro);
const toggle=document.createElement('button');toggle.type='button';toggle.id='dt-intro-score';
toggle.innerHTML='<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11.5V4.5l8-2v7M5 11.5c0 1-1 1.8-2.2 1.8s-2-.5-2-1.3 1-1.7 2.2-1.7S5 10.7 5 11.5Zm8-2c0 1-1 1.8-2.2 1.8s-2-.5-2-1.3 1-1.7 2.2-1.7 2 .4 2 1.2Z"/></svg><span></span>';
options.append(toggle);
let enabled=true;
const translations={
 es:['Partitura · melodía','Nota que suena','Siguiente nota','Melodía en clave de sol, con el ritmo de esta versión.','Partitura: visible','Partitura: oculta','Pulsa al llegar la línea','Mantén la nota hasta completar el círculo'],
 en:['Score · melody','Note playing','Next note','Melody in treble clef, with the rhythm of this arrangement.','Score: shown','Score: hidden','Tap when the line arrives','Hold until the ring is full'],
 'zh-Hant':['樂譜・旋律','正在播放的音符','下一個音符','高音譜號旋律及此版本的節奏。','樂譜：顯示','樂譜：隱藏','游標到達時輕觸','按住直到光環填滿']
};
const line=(parent,x1,y1,x2,y2,stroke='currentColor',width=1.15)=>el('line',{x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-linecap':'round'},parent);
function svgText(parent,txt,x,y,size,weight=500){
 const t=el('text',{x,y,fill:'currentColor','font-size':size,'font-weight':weight,'font-family':'Georgia,serif'},parent);t.textContent=txt;
}
let rendered=-1,highlight=null,drawn=[],cursor,cursorFill,progressStops=[],activeMark=null,pageStart=0,pageStop=0,lastX=null;
const left=66+Math.abs(key)*10,right=350,gutter=9;
const perPage=Math.max(2,preferredPage||2);
// A single, fixed scale for an entire song, including shorter pickup/final systems.
const units=(right-left)/(measure*perPage);
const maxY=Math.max(86,...events.flatMap(([, , ,heads])=>heads.map(([p])=>yFor(p)+8)));
svg.setAttribute('viewBox',`0 0 360 ${maxY+8}`);
const position=t=>left+(t-pageStart)*units;
// Overlap consecutive windows by one measure: the upcoming bar is on
// screen before the cursor enters it, even when the opening is a pickup.
const stride=perPage-1;
const lastPage=Math.max(0,bars.length-perPage);
const pageOf=t=>Math.min(lastPage,stride*Math.floor(barOf(Math.max(0,t))/stride));
function updateToggle(){
 const t=translations[document.documentElement.lang]||translations.es;
 toggle.querySelector('span').textContent=t[enabled?4:5];
 toggle.setAttribute('aria-pressed',String(enabled));
}
toggle.addEventListener('click',()=>{enabled=!enabled;updateToggle();sync();});
updateToggle();
function accidental(parent,kind,x,y){
 const g=el('g',{transform:`translate(${x} ${y})`,fill:'none',stroke:'currentColor','stroke-width':1.25,'stroke-linecap':'round','stroke-linejoin':'round'},parent);
 const forms={1:'M-2 -7V6 M2 -8V5 M-4 -1l8-2 M-4 3l8-2',0:'M-2 -8V4l4-2v5 M2 7V-4l-4 2v-6','-1':'M-2 -9V6C6 3 6 -4 -2 -1'};
 el('path',{d:forms[kind]},g);
}
function curve(parent,a,b,y,up){
 if(b-a<3)return;
 el('path',{d:`M${a} ${y}Q${(a+b)/2} ${y+(up?8:-8)} ${b} ${y}`,fill:'none',stroke:'currentColor','stroke-width':1.2},parent);
}
function render(page){
 if(page===rendered)return;
 rendered=page;highlight=null;activeMark=null;drawn=[];lastX=null;svg.replaceChildren();
 const defs=el('defs',{},svg),gradient=el('linearGradient',{id:'dt-note-duration-fill'},defs);
 el('stop',{offset:0,'stop-color':'#65e49d'},gradient);
 progressStops=[el('stop',{offset:0,'stop-color':'#65e49d','data-duration-progress':''},gradient),el('stop',{offset:0,'stop-color':'#f9d991','data-duration-progress':''},gradient)];
 el('stop',{offset:1,'stop-color':'#f9d991'},gradient);
 const selected=bars.slice(page,page+perPage);
 pageStart=selected[0].start;
 pageStop=selected.at(-1).start+selected.at(-1).length;
 const staffEnd=position(pageStop)-gutter;
 const marks=el('g',{'aria-hidden':'true'},svg);
 for(let y=36;y<=68;y+=8)line(svg,9,y,staffEnd,y,'#806d68',.9);
 el('path',{d:'M24 79C17 78 17 70 23 71C29 72 26 79 21 78M24 80C34 79 31 66 29 55L24 36C21 23 24 11 30 9C34 17 32 25 26 33L16 47C7 59 12 70 23 70C33 70 38 60 32 53C26 46 16 54 20 61C21 63 23 64 25 63',fill:'none',stroke:'currentColor','stroke-width':2.35,'stroke-linecap':'round','stroke-linejoin':'round'},svg);
 (key<0?[6,9,5,8,4,7,3]:[10,7,11,8,5,9,6]).slice(0,Math.abs(key)).forEach((p,j)=>accidental(svg,Math.sign(key),42+10*j,yFor(p)));
 svgText(svg,String(num),left-22,51,17,700);svgText(svg,String(den),left-22,67,17,700);
 for(const {id,start,length,notes} of selected){
  const startX=position(start)-gutter,end=position(start+length)-gutter;
  if(id>=firstBar)svgText(svg,String(1+id-firstBar),startX+5,27,10);
  const items=notes.map(n=>({...n,x:position(n.start),w:n.len*units,
    ys:n.pitches.map(([p])=>yFor(p)),left:startX,right:end}));
  const beat=den===8?18:12;
  // Beam equal or mixed eighths/sixteenths inside their beat (compound grouping in 6/8).
  for(let j=0;j<items.length;){
   const a=items[j];let k=j+1;
   while(k<items.length&&a.n>=8&&a.ys.length&&items[k].n>=8&&items[k].ys.length&&Boolean(a.triplet)===Boolean(items[k].triplet)&&(a.triplet||Math.floor((a.start-start-(id<firstBar?length:0))/beat)===Math.floor((items[k].start-start-(id<firstBar?length:0))/beat)))k++;
   if(k-j>1){
    const chain=items.slice(j,k),ys=chain.flatMap(v=>v.ys);
    const up=ys.reduce((s,v)=>s+v,0)/ys.length>52;
    const top=up?Math.min(...ys)-23:Math.max(...ys)+23;
    chain.forEach((v,z)=>v.beam={up,top,next:chain[z+1],previous:chain[z-1]});
   }
   j=k;
  }
  for(const n of items){
   const {i,x,ys,n:denom,dots,w,beam,pitches,ornament}=n;
   const g=el('g',{'data-note':i,'data-measure':id,'data-tick':n.start,'data-tied':n.tied},svg);
   drawn.push(n);
   if(i<0){
    if(denom<=2){
     el('rect',{x:x-5,y:denom===1?52:48,width:10,height:4,fill:'currentColor'},g);
    }else if(denom===4){
     el('path',{d:`M${x-1} 42l5 8-7 6 6 4c-9-1-5 5-2 7`,fill:'none',stroke:'currentColor','stroke-width':2.4,'stroke-linecap':'round','stroke-linejoin':'round'},g);
    }else{
     el('path',{d:`M${x+4} 46l-6 15m6-15q-4 7-8 3`,fill:'none',stroke:'currentColor','stroke-width':1.75,'stroke-linecap':'round'},g);
     el('circle',{cx:x-4,cy:48,r:2.5,fill:'currentColor'},g);
     if(denom>=16)el('circle',{cx:x-6,cy:55,r:2,fill:'currentColor'},g);
    }
    for(let d=0;d<dots;d++)el('circle',{cx:x+8+4*d,cy:52,r:1.55,fill:'currentColor'},g);
    continue;
   }
   const areaX=x-gutter;
   const areaW=w;
   const mark=el('rect',{x:areaX,y:6,width:areaW,height:maxY-1,rx:5,fill:'#f9d991',class:'dt-note-mark'},marks);
   n.elements=[g,mark];
   const up=beam?.up??(ys.reduce((s,v)=>s+v,0)/ys.length>52);
   const widest=Math.max(...ys),highest=Math.min(...ys);
   const painted=pitches.map(([p,alter],j)=>{
    const displaced=j>0&&Math.abs(p-pitches[j-1][0])===1;
    return {p,alter,x:x+(displaced?(up?6:-6):0),y:yFor(p)};
   });
   for(const {p,alter,x:hx,y} of painted){
    if(p<=0)for(let l=0;l>=p;l-=2)line(g,hx-7,yFor(l),hx+7,yFor(l));
    if(p>=12)for(let l=12;l<=p;l+=2)line(g,hx-7,yFor(l),hx+7,yFor(l));
    if(alter!==null)accidental(g,alter,hx-10,y);
    el('ellipse',{cx:hx,cy:y,rx:denom===1?5.8:5,ry:3.3,transform:`rotate(-19 ${hx} ${y})`,fill:denom<=2?'#fff6e6':'currentColor',stroke:'currentColor','stroke-width':denom<=2?1.6:.6},g);
    for(let d=0;d<dots;d++)el('circle',{cx:hx+8.5+4*d,cy:y-(p%2===0?4:0),r:1.45,fill:'currentColor'},g);
   }
   if(ornament){
    const y=Math.min(22,highest-12);
    el('path',{d:`M${x-7} ${y}l2 -3 3 6 3 -6 3 6 3 -3`+(ornament==='mordent'?` M${x} ${y-6}v12`:''),fill:'none',stroke:'currentColor','stroke-width':1.2,'stroke-linecap':'round','stroke-linejoin':'round'},g);
   }
   if(denom>1){
    const stem=x+(up?4.4:-4.4),endY=beam?.top??(up?highest-23:widest+23);
    line(g,stem,up?widest:highest,stem,endY,'currentColor',1.45);
    if(beam?.next){
     const xNext=beam.next.x+(up?4.4:-4.4);
     line(g,stem,endY,xNext,endY,'currentColor',3.3);
     if(denom>=16&&beam.next.n>=16)line(g,stem,endY+(up?5:-5),xNext,endY+(up?5:-5),'currentColor',2.55);
    }
    if(beam&&denom>=16&&!(beam.next?.n>=16)&&!(beam.previous?.n>=16)){
     const y=endY+(up?5:-5);
     line(g,stem,y,stem+(beam.next?6:-6),y,'currentColor',2.55);
    }
    if(denom>=8&&!beam){
     const f=up?1:-1;
     for(let flag=0;flag<(denom>=16?2:1);flag++){
      const ey=endY+flag*5*f;
      el('path',{d:`M${stem} ${ey}c .6 ${7*f} 13 ${7*f} 7 ${17*f} C ${stem+10} ${ey+9*f} ${stem+2} ${ey+12*f} ${stem} ${ey+5*f}Z`,fill:'currentColor'},g);
     }
    }
   }
  }
  for(let j=0;j<items.length;j++){
   const n=items[j];
   if(n.triplet&&!items[j-1]?.triplet){
    let k=j;while(items[k+1]?.triplet)k++;
    const endItem=items[k],y=Math.min(28,...items.slice(j,k+1).flatMap(o=>o.ys.map(v=>v-5)));
    const mid=(n.x+endItem.x)/2;
    svgText(svg,'3',mid-2.5,y,9,700);
    line(svg,n.x,y+3,mid-6,y+3);line(svg,mid+6,y+3,endItem.x,y+3);
   }
  }
  line(svg,end,36,end,68,'#614a49',1.1).dataset.scoreBar=id;
  if(id===bars.length-1)line(svg,end-3,36,end-3,68,'#614a49',1.1);
 }
 // Ties belong to printed continuations, not new timing targets.
 for(let j=0;j<drawn.length;j++){
  const n=drawn[j];if(n.i<0)continue;
  const prev=drawn[j-1],next=drawn[j+1];
  if(n.tied&&prev?.i!==n.i)for(const y of n.ys)curve(svg,n.left+2,n.x-4,y+(y>=52?4:-4),y>=52);
  if(next?.i===n.i&&next.tied)for(const y of n.ys)curve(svg,n.x+5,next.x-5,y+(y>=52?4:-4),y>=52);
  else if(!next&&events.some(e=>e[0]===n.start+n.len&&e[2]===n.i&&e[7]))for(const y of n.ys)curve(svg,n.x+5,staffEnd-1,y+(y>=52?4:-4),y>=52);
 }
 cursor=el('g',{class:'dt-score-cursor','aria-hidden':'true'},svg);
 el('path',{d:`M0 22V${maxY-3}`,opacity:'.74'},cursor);
 cursorFill=el('path',{d:`M0 ${maxY-3}V22`,class:'dt-duration-cursor-fill',pathLength:100,'stroke-dasharray':100,'stroke-dashoffset':100,visibility:'hidden'},cursor);
 el('circle',{cy:18,r:4.15},cursor);
}
let previousLabel='',frame=0,tapTime=0,tapIndex=-1,freeStart=0,lastIdx=-1;
window.dtNotationTap=(i,at)=>{tapIndex=i;tapTime=at;};
const nominal=i=>scoreTimes[i]-scoreTimes[0];
function paint(now){
 frame=0;
 if(!enabled||panel.hidden||document.hidden)return;
 const listening=app.classList.contains('dt-listening');
 const duration=window.dtDurationNotationClock?.(now),gameDue=window.dtNotationGameClock?.();
 const game=duration!=null||gameDue!=null;
 const t=translations[document.documentElement.lang]||translations.es;
 const mode=duration?7:listening?1:game?6:2;
 const labelKey=t[0]+mode;
 if(labelKey!==previousLabel){
  previousLabel=labelKey;title.textContent=t[0];status.textContent=t[mode];svg.setAttribute('aria-label',t[3]);
 }
 const i=Math.max(0,Math.min(times.length-1,duration?.index??(idx-(listening?1:0))));
 let time;
 if(duration)time=duration.time;
 else if(listening)time=window.dtNotationListenClock?.()??0;
 else if(game)time=nominal(i)+Math.min(0,now/1000-gameDue)/(window.dtNotationGameScale?.()||1);
 else if(i===0){
  if(lastIdx!==0||!freeStart){freeStart=now;}
  time=Math.min(0,(now-freeStart)/1000-beatSeconds());
 }else if(tapIndex===i-1&&ac){
  // Free mode waits at the next note; it never judges or advances a touch.
  time=Math.min(nominal(i),nominal(i-1)+Math.max(0,ac.currentTime-tapTime));
 }else time=nominal(i);
 if(!listening&&idx>=times.length)time=nominal(i);
 lastIdx=idx;
 const scoreTick=time/tick;
 const page=pageOf(scoreTick);
 if(page!==rendered)render(page);
 const next=(listening&&!duration?drawn.find(n=>n.i===i&&scoreTick>=n.start-.025&&scoreTick<n.start+n.len+.015):drawn.find(n=>n.i===i&&!n.tied))?.elements;
 if(highlight!==next){
  highlight?.forEach(n=>n.classList.remove('dt-note-current'));next?.forEach(n=>n.classList.add('dt-note-current'));highlight=next;
 }
 // The printed highlight and the cursor share the hold's exact progress;
 // do not use the MIDI interval, which includes the finger-lift margin.
 const mark=duration?next?.find(n=>n.classList.contains('dt-note-mark')):null;
 if(activeMark!==mark){activeMark?.setAttribute('fill','#f9d991');mark?.setAttribute('fill','url(#dt-note-duration-fill)');activeMark=mark;}
 const progress=duration?.progress??0;
 for(const stop of progressStops)stop.setAttribute('offset',String(progress));
 cursorFill.setAttribute('visibility',duration?.holding?'visible':'hidden');
 cursorFill.setAttribute('stroke-dashoffset',String(100*(1-progress)));
 cursor.classList.toggle('dt-duration-full',progress>=1);
 const x=position(scoreTick);
 const showing=x>=left-21&&scoreTick<=pageStop+.01;
 cursor.setAttribute('visibility',showing?'visible':'hidden');
 if(showing&&x!==lastX){cursor.setAttribute('transform',`translate(${x.toFixed(3)} 0)`);lastX=x;}
 frame=requestAnimationFrame(paint);
}
function beatSeconds(){return 2*tick;}
function sync(){
 const visible=enabled&&!panel.hidden;
 if(strip.hidden===visible){
  strip.hidden=!visible;
  if(!panel.hidden)resize();
 }
 if(visible&&!document.hidden){if(!frame)paint(performance.now());}
 else{
  if(frame){cancelAnimationFrame(frame);frame=0;}
  lastIdx=-1;freeStart=0;
  highlight?.forEach(n=>n.classList.remove('dt-note-current'));highlight=null;activeMark?.setAttribute('fill','#f9d991');activeMark=null;
 }
}
new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(updateToggle).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
document.addEventListener('visibilitychange',sync);
document.getElementById('reset').addEventListener('click',()=>{lastIdx=-1;freeStart=0;tapIndex=-1;},true);
sync();
})();

