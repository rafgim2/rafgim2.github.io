/* La cucaracha: optional melody-only notation. Reads the existing attack clock;
   does not drive audio, the metronome or any scoring. */
(()=>{
'use strict';
const app=document.getElementById('app'), panel=document.getElementById('performance');
const pad=document.getElementById('pad');
const meter=document.getElementById('score').dataset;
const tick=Number(meter.metBeat)/2, pickup=Math.round(Number(meter.metOffset)/tick), measure=2*Number(meter.metBar);
const times=scoreTimes.map(t=>Math.round((t-scoreTimes[0])/tick));
if(!(tick>0)||pickup!==3||measure!==6||times.some((t,i)=>Math.abs(t*tick-(scoreTimes[i]-scoreTimes[0]))>.003))return;

const pitches={60:0,62:1,64:2,65:3,67:4,69:5,70:6,72:7,74:8,76:9,77:10,79:11,81:12,82:13,84:14,86:15};
if(score.some(g=>g.length!==1||pitches[g[0][0]]===undefined))return;
const yFor=p=>76-p*4; // ledger C4 at y=76, bottom line E4 at y=68
const bars=[];
for(let i=0;i<times.length;i++){
 const bar=Math.floor((times[i]-pickup)/measure)+1;
 const start=bar===0?0:pickup+(bar-1)*measure;
 const end=bar===0?pickup:start+measure;
 const duration=(times[i+1]??end)-times[i];
 if(![1,2,3,4,6].includes(duration)||times[i]+duration>end)return;
 (bars[bar]??=[]).push({i,p:pitches[score[i][0][0]],slot:times[i]-start,duration});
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
.dt-score-cursor circle{fill:#174f87;stroke:#fff6e6;stroke-width:1.5}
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
 es:['Partitura · melodía','Nota que suena','Siguiente nota','Melodía en clave de sol, compás de tres por cuatro.','Partitura: visible','Partitura: oculta','Pulsa al llegar la línea'],
 en:['Score · melody','Note playing','Next note','Melody in treble clef, three-four time.','Score: shown','Score: hidden','Tap when the line arrives'],
 'zh-Hant':['樂譜・旋律','正在播放的音符','下一個音符','高音譜號旋律，四分之三拍。','樂譜：顯示','樂譜：隱藏','游標到達時輕觸']
};
const line=(parent,x1,y1,x2,y2,stroke='currentColor',width=1.15)=>el('line',{x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-linecap':'round'},parent);
function svgText(parent,txt,x,y,size,weight=500){
 const t=el('text',{x,y,fill:'currentColor','font-size':size,'font-weight':weight,'font-family':'Georgia,serif'},parent);t.textContent=txt;
}
let rendered=-1,highlight=null,nodes=new Map(),cursor,pageTick,pageStop;
const left=77,right=346,gutter=9;
const unit=(right-left)/(2*measure);
const barOf=t=>Math.max(0,Math.min(bars.length-1,Math.floor((t-pickup)/measure)+1));
// The next measure is visible before a turn; keep the final pair together.
const pageOf=t=>Math.max(0,Math.min(bars.length-2,barOf(t)));
const startOf=page=>page===0?0:pickup+(page-1)*measure;
const position=t=>left+(t-pageTick)*unit;
function updateToggle(){
 const t=translations[document.documentElement.lang]||translations.es;
 toggle.querySelector('span').textContent=t[enabled?4:5];
 toggle.setAttribute('aria-pressed',String(enabled));
}
toggle.addEventListener('click',()=>{enabled=!enabled;updateToggle();sync();});
updateToggle();
function render(page){
 if(page===rendered)return;
 rendered=page;highlight=null;nodes=new Map();svg.replaceChildren();
 const marks=el('g',{'aria-hidden':'true'},svg);
 const selected=bars.slice(page,page+2).map((notes,j)=>({notes,index:page+j}));
 pageTick=startOf(page);
 const lengthOf=i=>i===0?pickup:measure;
 pageStop=pageTick+selected.reduce((s,b)=>s+lengthOf(b.index),0);
 const staffEnd=position(pageStop)-gutter;
 for(let y=36;y<=68;y+=8)line(svg,9,y,staffEnd,y,'#806d68',.9);
 // Vector treble clef and B-flat key signature, independent of installed fonts.
 el('path',{d:'M24 79C17 78 17 70 23 71C29 72 26 79 21 78M24 80C34 79 31 66 29 55L24 36C21 23 24 11 30 9C34 17 32 25 26 33L16 47C7 59 12 70 23 70C33 70 38 60 32 53C26 46 16 54 20 61C21 63 23 64 25 63',fill:'none',stroke:'currentColor','stroke-width':2.35,'stroke-linecap':'round','stroke-linejoin':'round'},svg);
 el('path',{d:'M41 38V59C51 55 49 48 41 52',stroke:'currentColor','stroke-width':1.65,fill:'none','stroke-linecap':'round'},svg);
 svgText(svg,'3',51,51,17,700);svgText(svg,'4',51,67,17,700);
 let x0=left;
 for(const {notes,index} of selected){
  const length=lengthOf(index),end=x0+length*unit;
  if(index)svgText(svg,String(index),x0-4,27,10);
  const items=notes.map(n=>({...n,x:x0+n.slot*unit,y:yFor(n.p)}));
  for(let n=0;n<items.length;n++){
   const a=items[n], b=items[n+1];
   const aligned=(index===0?(a.slot-1+2)%2:a.slot%2)===0;
   if(a.duration===1&&b?.duration===1&&b.slot===a.slot+1&&aligned){
    const up=(a.p+b.p)<16;
    const top=up?Math.min(a.y,b.y)-24:Math.max(a.y,b.y)+24;
    a.beam={up,top,next:b};b.beam={up,top};n++;
   }
  }
  for(const n of items){
   const {x,y,p,duration,beam}=n, up=beam?.up??p<8;
   const g=el('g',{'data-note':n.i},svg);
   const areaX=x-gutter,areaW=duration*unit;
   const mark=el('rect',{x:areaX,y:6,width:areaW,height:79,rx:6,fill:'#f9d991',class:'dt-note-mark'},marks);nodes.set(n.i,[g,mark]);
   if(p<=0)for(let l=0;l>=p;l-=2)line(g,x-8,yFor(l),x+8,yFor(l));
   if(p>=12)for(let l=12;l<=p;l+=2)line(g,x-8,yFor(l),x+8,yFor(l));
   el('ellipse',{cx:x,cy:y,rx:5.25,ry:3.55,transform:'rotate(-19 '+x+' '+y+')',fill:duration>=4?'#fff6e6':'currentColor',stroke:'currentColor','stroke-width':duration>=4?1.6:.6},g);
   const stem=x+(up?4.65:-4.65), endY=beam?.top??(y+(up?-24:24));
   line(g,stem,y,stem,endY,'currentColor',1.45);
   if(beam?.next)line(g,stem,endY,beam.next.x+(up?4.65:-4.65),endY,'currentColor',3.3);
   if(duration===1&&!beam){
    const f=up?1:-1;
    el('path',{d:`M${stem} ${endY}c .6 ${7*f} 13 ${7*f} 7 ${17*f} C ${stem+10} ${endY+9*f} ${stem+2} ${endY+12*f} ${stem} ${endY+5*f}Z`,fill:'currentColor'},g);
   }
   if(duration===3||duration===6)el('circle',{cx:x+9.5,cy:y-(p%2===0?4:0),r:1.55,fill:'currentColor'},g);
  }
  line(svg,end-gutter,36,end-gutter,68,'#614a49',1.1).dataset.scoreBar=index;
  if(index===bars.length-1)line(svg,end-gutter-3,36,end-gutter-3,68,'#614a49',1.1);
  x0=end;
 }
 // Draw above the stave, with a pointer at its top and a translucent thin stroke.
 cursor=el('g',{class:'dt-score-cursor','aria-hidden':'true'},svg);
 el('path',{d:'M0 22V83',opacity:'.74'},cursor);
 el('circle',{cy:18,r:4.15},cursor);
}
let previousLabel='',frame=0,lastX=null,tapTime=0,tapIndex=-1,freeStart=0,lastIdx=-1;
window.dtNotationTap=(i,at)=>{tapIndex=i;tapTime=at;};
const nominal=i=>scoreTimes[i]-scoreTimes[0];
function paint(now){
 frame=0;
 if(!enabled||panel.hidden||document.hidden)return;
 const listening=app.classList.contains('dt-listening');
 const gameDue=window.dtNotationGameClock?.();
 const game=gameDue!=null;
 const t=translations[document.documentElement.lang]||translations.es;
 const mode=listening?1:game?6:2;
 const labelKey=t[0]+mode;
 if(labelKey!==previousLabel){
  previousLabel=labelKey;title.textContent=t[0];status.textContent=t[mode];svg.setAttribute('aria-label',t[3]);
 }
 const i=Math.max(0,Math.min(times.length-1,idx-(listening?1:0)));
 let time;
 if(listening)time=window.dtNotationListenClock?.()??0;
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
 if(page!==rendered){render(page);lastX=null;}
 const next=nodes.get(i);
 if(highlight!==next){
  highlight?.forEach(n=>n.classList.remove('dt-note-current'));next?.forEach(n=>n.classList.add('dt-note-current'));highlight=next;
 }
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
  highlight?.forEach(n=>n.classList.remove('dt-note-current'));highlight=null;
 }
}
new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(updateToggle).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
document.addEventListener('visibilitychange',sync);
document.getElementById('reset').addEventListener('click',()=>{lastIdx=-1;freeStart=0;tapIndex=-1;},true);
sync();
})();
