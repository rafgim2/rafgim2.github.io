/* La cucaracha: optional melody-only notation. Reads the existing attack clock;
   does not drive audio, the metronome or any scoring. */
(()=>{
'use strict';
const app=document.getElementById('app'), panel=document.getElementById('performance');
const pad=document.getElementById('pad'), count=document.getElementById('count');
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
.dt-mini-score[hidden],.guide-enabled .dt-mini-score{display:none!important}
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
const translations={
 es:['Partitura · melodía','Nota que suena','Siguiente nota','Melodía en clave de sol, compás de tres por cuatro.'],
 en:['Score · melody','Note playing','Next note','Melody in treble clef, three-four time.'],
 'zh-Hant':['樂譜・旋律','正在播放的音符','下一個音符','高音譜號旋律，四分之三拍。']
};
const line=(parent,x1,y1,x2,y2,stroke='currentColor',width=1.15)=>el('line',{x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-linecap':'round'},parent);
function svgText(parent,txt,x,y,size,weight=500){
 const t=el('text',{x,y,fill:'currentColor','font-size':size,'font-weight':weight,'font-family':'Georgia,serif'},parent);t.textContent=txt;
}
let rendered=-1,highlight=null,nodes=new Map();
function render(page){
 if(page===rendered)return;
 rendered=page;highlight=null;nodes=new Map();svg.replaceChildren();
 const marks=el('g',{'aria-hidden':'true'},svg);
 const selected=bars.slice(page,page+2).map((notes,j)=>({notes,index:page+j}));
 const left=64,right=346,unit=(right-left)/selected.reduce((sum,b)=>sum+(b.index===0?3:6),0);
 for(let y=36;y<=68;y+=8)line(svg,9,y,right,y,'#806d68',.9);
 // Vector treble clef and B-flat key signature, independent of installed fonts.
 el('path',{d:'M24 79C17 78 17 70 23 71C29 72 26 79 21 78M24 80C34 79 31 66 29 55L24 36C21 23 24 11 30 9C34 17 32 25 26 33L16 47C7 59 12 70 23 70C33 70 38 60 32 53C26 46 16 54 20 61C21 63 23 64 25 63',fill:'none',stroke:'currentColor','stroke-width':2.35,'stroke-linecap':'round','stroke-linejoin':'round'},svg);
 el('path',{d:'M41 38V59C51 55 49 48 41 52',stroke:'currentColor','stroke-width':1.65,fill:'none','stroke-linecap':'round'},svg);
 svgText(svg,'3',51,51,17,700);svgText(svg,'4',51,67,17,700);
 let x0=left;
 for(const {notes,index} of selected){
  const length=index===0?3:6, end=x0+length*unit;
  if(index)svgText(svg,String(index),x0+7,27,10);
  const items=notes.map(n=>({...n,x:x0+(n.slot+.56)*unit,y:yFor(n.p)}));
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
   const areaX=x-10, areaW=Math.min(end-areaX-1,Math.max(20,duration*unit-2));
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
  line(svg,end,36,end,68,'#614a49',1.1);
  if(index===bars.length-1)line(svg,end-3,36,end-3,68,'#614a49',1.1);
  x0=end;
 }
}
let previousLabel='';
function paint(){
 const visible=!panel.hidden&&!pad.classList.contains('guide-enabled');
 if(strip.hidden===visible){strip.hidden=!visible;if(!panel.hidden)resize();}
 if(!visible)return;
 const listening=app.classList.contains('dt-listening');
 const t=translations[document.documentElement.lang]||translations.es;
 const labelKey=t[0]+listening;
 if(labelKey!==previousLabel){
  previousLabel=labelKey;title.textContent=t[0];status.textContent=t[listening?1:2];svg.setAttribute('aria-label',t[3]);
 }
 const i=Math.max(0,Math.min(times.length-1,idx-(listening?1:0)));
 const bar=Math.floor((times[i]-pickup)/measure)+1;
 render(2*Math.floor(bar/2));
 const next=nodes.get(i);
 if(highlight!==next){
  highlight?.forEach(n=>n.classList.remove('dt-note-current'));next?.forEach(n=>n.classList.add('dt-note-current'));highlight=next;
 }
}
const ob=new MutationObserver(paint);
ob.observe(count,{childList:true,characterData:true,subtree:true});
ob.observe(panel,{attributes:true,attributeFilter:['class','hidden']});
ob.observe(pad,{attributes:true,attributeFilter:['class']});
ob.observe(app,{attributes:true,attributeFilter:['class']});
ob.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
paint();
})();
