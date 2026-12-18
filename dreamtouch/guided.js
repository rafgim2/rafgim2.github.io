/* Guided performance: rhythm and dynamics, without scoring or a leaderboard. */
(() => {
 'use strict';
 if (typeof score==='undefined'||typeof scoreTimes==='undefined'||!score.length||
     score.length!==scoreTimes.length||typeof beginPerformance!=='function')return;
 const el=id=>document.getElementById(id);
 const introPanel=el('intro'),startEl=el('start'),p=el('pad'),panel=el('performance');
 if(!introPanel||!startEl||!p||!panel||el('dtGuide'))return;
 const times=scoreTimes,clamp01=v=>Math.max(0,Math.min(1,v));
 const velocities=score.map(g=>g.reduce((sum,n)=>sum+n[1],0)/Math.max(1,g.length));
 const pulseDynamics=el('score')?.dataset.dynamics==='pulse';
 const quietest=velocities.reduce((a,b)=>Math.min(a,b),Infinity);
 const loudest=velocities.reduce((a,b)=>Math.max(a,b),-Infinity),range=loudest-quietest;
 let enabled=false,due=0,shown=-1,layout=[],initialRemaining=1,frame=0;
 const css=document.createElement('style');css.textContent=`
#intro{justify-content:safe center}
#intro>*{flex-shrink:0}
#intro .emblem{width:clamp(64px,17dvh,136px);height:clamp(64px,17dvh,136px)}
#intro .credit{position:static;margin-top:8px}
#intro #load{margin-top:12px}
#intro .dt-listen-choices{gap:9px}
#intro #start,#intro #dtGuide{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px}
#intro .dt-listen-choices .dt-listen-button{color:var(--dt-ink,inherit)}
#intro #start,#intro #dtGuide{background:transparent;border:1px solid currentColor;border-radius:22px;color:var(--dt-ink,inherit);box-shadow:none;font:600 14px/1.2 system-ui,sans-serif;padding:12px 19px}
#intro #start:not(:disabled):hover,#intro #dtGuide:hover{background:#ffffff14}
@media(max-height:500px){#intro #start,#intro #dtGuide{padding:9px 16px}}
#intro #start{--mode-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M9%2018V5l11-2v13%22%2F%3E%3Cellipse%20cx%3D%226%22%20cy%3D%2218%22%20rx%3D%223%22%20ry%3D%222%22%2F%3E%3Cellipse%20cx%3D%2217%22%20cy%3D%2216%22%20rx%3D%223%22%20ry%3D%222%22%2F%3E%3C%2Fsvg%3E")}
#intro #dtGuide{--mode-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%229%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%221%22%2F%3E%3C%2Fsvg%3E")}
#intro #start::before,#intro #dtGuide::before{content:"";flex:none;width:17px;height:17px;background:currentColor;mask:var(--mode-icon) center/contain no-repeat}
#guideTargets{position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden}
.guideTarget{position:absolute;box-sizing:border-box;border:3px solid #ffdc61;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 2px #122039,inset 0 0 0 1px #122039,0 1px 9px #0b15288a;will-change:width,height}
.guideTarget:after{content:"";position:absolute;left:50%;top:50%;width:7px;height:7px;border-radius:50%;background:#ffdf72;transform:translate(-50%,-50%);box-shadow:0 0 0 2px #122039}
#pad.guide-enabled .hint{visibility:hidden}
#pad.guide-enabled #verse{display:none}
#guideTargets[hidden]{display:none}
#intro .dt-guide-copy{margin:8px 0 0;padding:7px 12px;border-radius:12px;background:#121e35;color:#eef6ff;font:500 13px/1.35 system-ui,sans-serif;max-width:320px}
html[data-dt-palette=light] #intro .dt-guide-copy{background:#fffaf0;color:#142744}
#guideTargets .guideTarget[data-ready=true]{border-color:#79f5ab}
#guideTargets .guideTarget[data-ready=true]::after{background:#bdffd0;width:10px;height:10px;box-shadow:0 0 0 1.5px #122039,0 0 11px #79f5ab85}
#guideTargets .dt-cue-limit{position:absolute;box-sizing:border-box;pointer-events:none;left:50%;top:50%;width:var(--dt-hit-diameter);height:var(--dt-hit-diameter);transform:translate(-50%,-50%);border:2px solid #fff4d2;border-radius:50%;box-shadow:0 0 0 1.5px #122039,inset 0 0 0 1px #122039;background:transparent}
#guideTargets .dt-cue-aligned .dt-cue-limit{opacity:0}`;
 document.head.append(css);
 const themeCopy=introPanel.querySelector('.copy');
 if(themeCopy)introPanel.style.setProperty('--dt-ink',getComputedStyle(themeCopy).color);
 const button=document.createElement('button');button.type='button';button.id='dtGuide';button.className='primary';
 const description=document.createElement('p');description.className='dt-guide-copy';description.id='dtGuideCopy';
 button.setAttribute('aria-describedby',description.id);
 startEl.after(button);(startEl.closest('.dt-listen-choices')||button).after(description);
 const layer=document.createElement('div');layer.id='guideTargets';layer.hidden=true;layer.setAttribute('aria-hidden','true');p.append(layer);
 const translations={
  es:['Tocar con guía','El verde te avisa. Toca el centro cuando coincidan los anillos. Sin puntos ni clasificación.'],
  en:['Play with guidance','Green gives you a heads-up. Tap the center when the rings meet. No scores or rankings.'],
  zh:['跟著引導演奏','圓圈變綠會先提示，兩個圓圈重合時輕觸中心。不計分，也沒有排行榜。']
 };
 function translate(){const [label,copy]=translations[document.documentElement.lang.split('-')[0]]||translations.es;
  button.textContent=label;description.textContent=copy;
 }
 translate();new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 function buildLayout(phase){
 const list=[];
 for(let i=0;i<score.length;i++){
  const prev=list[i-1],gap=i?Math.max(0,times[i]-times[i-1]):1;
  const goalX=(phase+i*.3819660112501051)%1;
  // Pulse-only arrangements stay in the middle and upper part of the pad.
  const emphasis=Math.max(...score[i].map(n=>n[1]));
  const goalY=pulseDynamics?.18+.32*(1-clamp01((emphasis-70)/26)):range>0?1-clamp01((velocities[i]-quietest)/range):.38;
  // Match the reach to the original interval, not to the extended scoring window.
  const blend=clamp01((gap-.34)/.14);
  const xStep=.063+(Math.min(.27,.12+gap*.21)-.063)*blend;
  const yStep=.083+(Math.min(.56,.25+gap*.34)-.083)*blend;
  const x=prev?Math.max(prev.x-xStep,Math.min(prev.x+xStep,goalX)):goalX;
  const y=prev&&(blend<1||(goalY>0&&goalY<1))?Math.max(prev.y-yStep,Math.min(prev.y+yStep,goalY)):goalY;
  list.push({x,y});
 }
 return list;
}
function cuePosition(i,w,h,finalRadius){
 const pos=layout[i]||{x:.5,y:.5};
 const edgeX=Math.min(w/2,Math.max(Math.min(23,w*.085),finalRadius+4)),edgeY=Math.min(h/2,Math.max(Math.min(19,h*.065),finalRadius+4));
 return {x:edgeX+(w-2*edgeX)*pos.x,y:edgeY+(h-2*edgeY)*pos.y};
}

 function clearCue(){shown=-1;layer.replaceChildren();}
 function leave(){enabled=false;cancelAnimationFrame(frame);frame=0;layer.hidden=true;clearCue();p.classList.remove('guide-enabled');}
 function step(){
  frame=0;
  if(!enabled||panel.hidden||idx>=score.length){clearCue();return;}
  const remaining=due-performance.now()/1000;
  if(remaining<=2.2){
   const w=p.clientWidth,h=p.clientHeight;
   const maxRadius=Math.min(96,w*.24,h*.18),minRadius=Math.min(maxRadius*.62,Math.max(21,Math.min(28,Math.min(w,h)*.068)));
   const pos=cuePosition(idx,w,h,minRadius);
   let target=layer.firstElementChild;
   if(shown!==idx||!target){
    shown=idx;initialRemaining=Math.max(.001,remaining);
    target=document.createElement('div');target.className='guideTarget';if(idx>0)target.classList.add('dt-cue-arriving');
    const limit=document.createElement('span');limit.className='dt-cue-limit';target.append(limit);
    layer.replaceChildren(target);
   }
   const radius=minRadius+(maxRadius-minRadius)*clamp01(remaining/initialRemaining);
   target.style.left=pos.x+'px';target.style.top=pos.y+'px';
   target.style.width=target.style.height=(radius*2)+'px';
   target.style.setProperty('--dt-hit-diameter',(2*minRadius)+'px');
   target.classList.toggle('dt-cue-aligned',remaining<=0);
   target.dataset.ready=String(remaining<=.155&&remaining>=-.085);
  }
  frame=requestAnimationFrame(step);
 }
 const originalHit=hit,originalReset=reset,originalHome=goHome;
 hit=function(){
  const before=idx;
  const outcome=originalHit.apply(this,arguments);
  if(enabled&&idx===before+1){
   clearCue();
   // Follow each recorded onset gap; a late tap never skips a note.
   due=performance.now()/1000+((times[idx]??times[before])-times[before]);
  }
  return outcome;
 };
 reset=function(){
  const outcome=originalReset.apply(this,arguments);
  if(enabled){
   layout=buildLayout(.42);due=performance.now()/1000+1.7;clearCue();
   layer.hidden=false;p.classList.add('guide-enabled');
   if(!frame)frame=requestAnimationFrame(step);
  }
  return outcome;
 };
 goHome=function(){leave();return originalHome.apply(this,arguments);};
 el('reset').onclick=reset;el('home').onclick=el('exit').onclick=goHome;
 for(const id of ['start','dt-listen'])el(id)?.addEventListener('click',leave,true);
 button.addEventListener('click',async()=>{
  if(button.disabled||starting)return;
  enabled=true;button.disabled=true;
  try{await beginPerformance();}
  finally{button.disabled=false;if(panel.hidden)leave();}
 });
})();
