
/* La guía puntúa cada pulsación aceptada por el motor original. El MIDI no cambia. */
(function(){
'use strict';
if(document.documentElement.dataset.dtMode!=='competition'||document.getElementById('dtGame')||typeof score==='undefined'||typeof scoreTimes==='undefined'||typeof hit!=='function'||typeof reset!=='function'||typeof goHome!=='function')return;
const track=location.pathname.split('/').filter(Boolean).filter(s=>s!=='index.html').at(-1);
if(!track||!/^[-a-z0-9]{1,70}$/.test(track)||!score.length||scoreTimes.length!==score.length||score.length>50000||scoreTimes.some((t,i)=>!Number.isFinite(t)||(i&&t<scoreTimes[i-1])))return;
const catalogUrl=new URL('catalog.json',document.currentScript.src);
const namesByTrack={"broken-note":["Clara","Álvaro","Nuria","Hugo","Elena"],"dream-n14":["Marta","Javi","Sofía","Bruno","Inés"],"dream-n7":["Lucía","Diego","Paula","Mateo","Eva"],"fading-lights":["Daniela","Álex","Celia","Óscar","Lola"],"para-elisa":["Julia","Sergio","Noa","Nico","Vera"],"bach-preludio-1":["Mónica","Iván","Alicia","Samuel","Sara"],"rachmaninov-concierto-2":["Carla","Andrés","Alba","Pau","Irene"],"vuelo-del-moscardon":["Adrián","Lara","Marc","Ana","Rubén"],"gymnopedie-1":["Nerea","Joel","Esther","David","Rocío"],"estrellita-del-lugar":["Marina","Mario","Violeta","Lucas","Olivia"],"hanschen-klein":["Emma","Leo","Valeria","Gael","Aitana"],"passacaglia":["Candela","Eric","Cristina","Raúl","Teresa"],"cumpleanos-feliz":["Ariadna","Felipe","Isabel","Rafael","Berta"],"noche-de-paz":["Belén","Gonzalo","Paloma","Jaime","Maite"]};
const futureNamePool=["Adela","Amalia","Andrea","Arlet","Aurora","Blanca","Beatriz","Bibiana","Carmen","Casandra","Cecilia","Coral","Dafne","Diana","Edith","Elisa","Elvira","Eloísa","Esmeralda","Gabriela","Gemma","Gloria","Helena","Jimena","Joana","Judith","Laia","Leire","Lidia","Lía","Lorena","Manuela","Mar","Mara","María","Marisa","Mencía","Mireia","Naia","Natalia","Nieves","Ona","Patricia","Rita","Sandra","Sonia","Susana","Tania","Tatiana","Vega","Victoria","Zoe","Abel","Abraham","Aitor","Alberto","Alfonso","Alonso","Antonio","Arnau","Asier","Borja","Carlos","César","Damián","Darío","Domingo","Edgar","Eduardo","Eloy","Emilio","Enric","Esteban","Fabián","Félix","Fernando","Francisco","Gabriel","Gorka","Guillermo","Héctor","Ignacio","Iker","Iñaki","Ismael","Joan","Jordi","Jorge","José","Juan","Julián","Kevin","Lorenzo","Luis","Manu","Martín","Miguel","Moisés","Nelson","Nil","Oliver","Oriol","Pablo","Pedro","Ramón","Rodrigo","Roger","Romeo","Teo","Tomás","Toni","Víctor","Xavi"];
const internationalNamePool=['Aiko','Amélie','Noah','Minji','Ethan','Leila','Haru','Finn','Mei','Léa','Samira','Theo','Ivy','Kenji','Nora','Anika','Liam','Sven','Juno','Freya','Yuna','Émile','Maya','Ingrid','Sakura','Nadir','Chloe','Aisha','Milo','Nina','Rowan','Anya','Yuki','Mina','Luca','Zuri','Elsa','Nils','Hana','Akira','Owen','Maeve','Linh','Idris','Eeva','Klara','Minae','Zayn'];
function mixReferenceNames(names,slot){
 return names.map((name,i)=>i===1||i===3?internationalNamePool[(slot*2+(i===3?1:0))%internationalNamePool.length]:name);
}
let futureNames;
async function availableNames(){
 if(namesByTrack[track])return mixReferenceNames(namesByTrack[track],Object.keys(namesByTrack).indexOf(track));
 if(!futureNames)futureNames=fetch(catalogUrl).then(r=>r.ok?r.json():[]).then(entries=>{
  const future=entries.filter(d=>d.id&&!namesByTrack[d.id]).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||a.id.localeCompare(b.id));
  const slot=future.findIndex(d=>d.id===track);
  if(slot<0)return [];
  // Reference-only names. Real aliases and stored records are never rewritten.
  return mixReferenceNames(Array.from({length:5},(_,i)=>futureNamePool[(slot*5+i)%futureNamePool.length]),slot+Object.keys(namesByTrack).length);
 }).catch(()=>{futureNames=null;return [];});
 return futureNames;
}
const css=document.createElement('style');css.textContent="\n#intro{justify-content:safe center}\n#intro>*{flex-shrink:0}\n#intro .emblem{width:clamp(64px,17dvh,136px);height:clamp(64px,17dvh,136px)}\n#intro .credit{position:static;margin-top:8px}\n#intro #load{margin-top:12px}\n#intro .dt-listen-choices{gap:9px}\n#intro #start,#intro #dtGame,#intro .dt-ranking-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px}\n#intro .dt-listen-choices .dt-listen-button{color:var(--dt-ink,inherit)}\n#intro #start,#intro #dtGame{background:transparent;border:1px solid currentColor;border-radius:22px;color:var(--dt-ink,inherit);box-shadow:none;font:600 14px/1.2 system-ui,sans-serif;padding:12px 19px}\n#intro #start:not(:disabled):hover,#intro #dtGame:hover{background:#ffffff14}\n@media(max-height:500px){#intro #start,#intro #dtGame{padding:9px 16px}}\n#intro #start{--mode-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M9%2018V5l11-2v13%22%2F%3E%3Cellipse%20cx%3D%226%22%20cy%3D%2218%22%20rx%3D%223%22%20ry%3D%222%22%2F%3E%3Cellipse%20cx%3D%2217%22%20cy%3D%2216%22%20rx%3D%223%22%20ry%3D%222%22%2F%3E%3C%2Fsvg%3E\")}\n#intro #dtGame{--mode-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%229%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%221%22%2F%3E%3C%2Fsvg%3E\")}\n#intro .dt-ranking-button{margin:22px 0 0;padding:8px 16px;border:1px solid #91b1d363;border-radius:22px;background:#141e30;color:#dcecff;--mode-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M3%2019h18M4%2019v-7h5v7m0%200V5h6v14m0%200v-9h5v9%22%2F%3E%3C%2Fsvg%3E\")}\n#intro #start::before,#intro #dtGame::before,#intro .dt-ranking-button::before{content:\"\";flex:none;width:17px;height:17px;background:currentColor;mask:var(--mode-icon) center/contain no-repeat}\n@media(max-height:500px){#intro .dt-ranking-button{margin-top:17px}}\n.dt-rank-dialog{box-sizing:border-box;width:min(92vw,410px);max-height:85dvh;margin:auto;padding:21px;border:1px solid #7997bd;border-radius:20px;background:#111b2e;color:#eef6ff;text-align:center;overflow:auto;touch-action:pan-y}\n.dt-rank-dialog::backdrop{background:#030611ba}\n.dt-rank-dialog h2{margin:0 0 12px;color:#e4f0ff;font:25px Georgia,serif}\n.dt-rank-dialog label{display:block;color:#e4f0ff;margin:8px 0}\n.dt-rank-dialog input{box-sizing:border-box;width:100%;border-radius:8px;border:1px solid #859fc2;color:#fff;background:#070e1c;padding:11px;font-size:16px}\n.dt-rank-dialog .primary,.dt-rank-dialog .secondary,#dtRankResult .secondary{min-width:0;margin:5px;padding:8px 14px;min-height:35px}\n#dtAliasInfo,#dtAliasError,#dtRanksStatus,#dtRankStatus{font:13px system-ui;color:#c0d0e7;margin:8px 0}\n#dtAliasError{color:#ffd7b6}\n#dtRanks,#dtFinalRanks{padding:0 4px 0 26px;list-style:decimal;text-align:left;font:14px system-ui}\n#dtRanks li,#dtFinalRanks li{padding:6px 0;border-bottom:1px solid #718aab35}\n#dtRanks li b,#dtFinalRanks li b{float:right;margin-left:12px;font-variant-numeric:tabular-nums}\n#finish.dt-ranked-finish{justify-content:safe center}\n#finish.dt-ranked-finish>*{flex-shrink:0}\n#finish.dt-ranked-finish .finishTitle{margin:8px 0}\n#finish.dt-ranked-finish .copy{margin-bottom:10px}\n#dtRankResult{width:min(100%,390px);margin-bottom:14px}\n.dt-final-board{border:1px solid #7997bd70;border-radius:16px;background:#111b2ed9;padding:12px 14px}\n.dt-final-board h2{margin:0;color:#e4f0ff;font:600 16px system-ui}\n#dtFinalRanksStatus{color:#c0d0e7;font:13px system-ui;margin:8px 0}\n#dtFinalRanks{max-height:min(28dvh,230px);overflow:auto;touch-action:pan-y;margin:6px 0 0;overscroll-behavior:contain}\n#dtFinalRanks:empty,#dtFinalRanksStatus:empty{display:none}\n#dtRankResult[hidden],#dtRankRetry[hidden]{display:none}\n#guideTargets{position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden}\n.guideTarget{position:absolute;box-sizing:border-box;border:3px solid #ffdc61;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 2px #122039,inset 0 0 0 1px #122039,0 1px 9px #0b15288a;will-change:width,height}\n.guideTarget:after{content:\"\";position:absolute;left:50%;top:50%;width:7px;height:7px;border-radius:50%;background:#ffdf72;transform:translate(-50%,-50%);box-shadow:0 0 0 2px #122039}\n#guideStatus{display:flex;justify-content:space-between;align-items:center;gap:6px;min-height:20px;margin-top:3px;color:#d4e8ff;font:600 11px system-ui;font-variant-numeric:tabular-nums}\n#guideStatus[hidden],#guideResult[hidden]{display:none}\n#guideLast[data-perfect=\"true\"]{color:#a1ffdb}\n#guideResult{color:#d4e8ff;font:600 16px system-ui;margin:0 0 12px}\n#pad.guide-enabled .hint{visibility:hidden}\n#pad.guide-enabled #verse{display:none}\n#guideScoreFx{position:absolute;inset:0;z-index:8;pointer-events:none;overflow:hidden}\n#guideScoreFx[hidden]{display:none}\n.guideScorePop{position:absolute;display:block;font:750 clamp(14px,4vw,19px)/1 system-ui;font-variant-numeric:tabular-nums;color:#f2faff;text-shadow:0 1px 3px #010613,0 0 5px #010613;white-space:nowrap;transform:translate(-50%,-50%);animation:guide-score-pop .48s ease-out both}\n.guideScorePop[data-points=\"100\"]{color:#a1ffdb}\n.guideScorePop[data-points=\"0\"]{color:#ffd7b6}\n@keyframes guide-score-pop{0%{opacity:0;transform:translate(-50%,-50%)}18%{opacity:1}40%{opacity:1}100%{opacity:0;transform:translate(-50%,calc(-50% - 23px))}}\n@media(prefers-reduced-motion:reduce){.guideScorePop{animation-name:guide-score-fade}@keyframes guide-score-fade{0%,100%{opacity:0}18%,40%{opacity:1}}}\n";css.textContent+='\n#guideTargets .guideTarget.dt-cue-ready::after{background:#bdffd0;width:10px;height:10px;box-shadow:0 0 0 1.5px #122039,0 0 11px #79f5ab85}';
css.textContent+='\n#guideTargets .dt-cue-limit{position:absolute;box-sizing:border-box;pointer-events:none;left:50%;top:50%;width:var(--dt-hit-diameter);height:var(--dt-hit-diameter);transform:translate(-50%,-50%);border:2px solid #fff4d2;border-radius:50%;box-shadow:0 0 0 1.5px #122039,inset 0 0 0 1px #122039;background:transparent}#guideTargets .dt-cue-aligned .dt-cue-limit{opacity:0}';css.textContent+=`
.dt-target-pick{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:1px auto 6px}
.dt-target-pick button{min-height:36px;padding:6px 12px;border:1px solid #756237;border-radius:20px;background:#1f2939;color:#eff4ff;font:600 12px system-ui}
.dt-target-pick button[aria-pressed="true"]{background:#e8bc67;color:#251a18;border-color:#946a25}
.dt-target-pick button:focus-visible{outline:2px solid #fff4d8;outline-offset:2px}
#performance.dt-fixed-competition{touch-action:none}
.guidePerfectFill{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;background:radial-gradient(circle at 43% 36%,rgba(226,255,194,.96),rgba(83,241,140,.9) 42%,rgba(16,151,87,.85) 76%,rgba(6,89,52,.9));animation:dtPerfectFill .28s ease-out both}
@keyframes dtPerfectFill{0%{opacity:.42}22%{opacity:1}55%{opacity:.87}100%{opacity:0}}
@media(prefers-reduced-motion:reduce){.guidePerfectFill{animation:dtPerfectFillReduced .18s linear both}@keyframes dtPerfectFillReduced{0%,99%{opacity:.88}100%{opacity:0}}}
`;
document.head.append(css);
const startEl=document.getElementById('start');
 const introPanel=document.getElementById('intro');
 const themeCopy=introPanel?.querySelector('.copy');
 if(themeCopy)introPanel.style.setProperty('--dt-ink',getComputedStyle(themeCopy).color);
startEl.insertAdjacentHTML('afterend',"<button type=\"button\" class=\"primary dt-game-button\" id=\"dtGame\">Competir</button>");
(startEl.closest('.dt-listen-choices')||startEl).insertAdjacentHTML('afterend',"<button type=\"button\" class=\"secondary dt-ranking-button\" data-dt-ranking>Clasificación</button>");
document.getElementById('again').insertAdjacentHTML('beforebegin',"<div id=\"dtRankResult\" hidden><p id=\"dtRankStatus\" role=\"status\"></p><button class=\"secondary\" type=\"button\" id=\"dtRankRetry\" hidden>Reintentar</button><section class=\"dt-final-board\" aria-labelledby=\"dtFinalRanksHeading\"><h2 id=\"dtFinalRanksHeading\">Clasificación</h2><p id=\"dtFinalRanksStatus\" role=\"status\"></p><ol id=\"dtFinalRanks\"></ol><button type=\"button\" class=\"secondary\" id=\"dtFinalRanksRetry\" hidden>Reintentar</button></section></div>");
document.body.insertAdjacentHTML('beforeend',"<dialog id=\"dtAliasDialog\" class=\"dt-rank-dialog\" aria-labelledby=\"dtAliasHeading\"><form id=\"dtGameForm\"><h2 id=\"dtAliasHeading\">Competir</h2><label for=\"dtAlias\">Nombre o alias</label><input id=\"dtAlias\" maxlength=\"24\" autocomplete=\"off\" spellcheck=\"false\" required aria-describedby=\"dtAliasInfo dtAliasError\"><p id=\"dtAliasInfo\">Usa un apodo. Tu resultado será público.</p><p id=\"dtAliasError\" role=\"alert\"></p><button type=\"submit\" class=\"primary\" id=\"dtGameGo\">Empezar partida</button><button type=\"button\" class=\"secondary\" data-dt-close>Cancelar</button></form></dialog><dialog id=\"dtRanksDialog\" class=\"dt-rank-dialog\" aria-labelledby=\"dtRanksHeading\"><h2 id=\"dtRanksHeading\">Clasificación</h2><p id=\"dtRanksStatus\" role=\"status\"></p><ol id=\"dtRanks\"></ol><button type=\"button\" class=\"secondary\" id=\"dtRanksRetry\" hidden>Reintentar</button><button type=\"button\" class=\"secondary\" data-dt-close>Cerrar</button></dialog>");
const p=document.getElementById('pad'),panel=document.getElementById('performance');
const layer=document.createElement('div');layer.id='guideTargets';p.append(layer);
const fx=document.createElement('div');fx.id='guideScoreFx';fx.setAttribute('aria-hidden','true');p.append(fx);
function showScore(points,x,y,rect){
 const width=p.clientWidth,height=p.clientHeight;
 const edgeX=Math.min(30,width/2),edgeY=Math.min(27,height/2);
 const localX=x-rect.left-p.clientLeft,localY=y-rect.top-p.clientTop;
 // Keep the label above the finger; flip it downward near the top edge.
 const badgeY=localY>=58?localY-36:localY+35;
 const pop=document.createElement('span');pop.className='guideScorePop';pop.textContent='+'+points;pop.dataset.points=String(points);
 pop.style.left=Math.max(edgeX,Math.min(width-edgeX,localX))+'px';
 pop.style.top=Math.max(edgeY,Math.min(height-edgeY,badgeY))+'px';
 const expiry=setTimeout(()=>pop.remove(),620);
 pop.addEventListener('animationend',()=>{clearTimeout(expiry);pop.remove();},{once:true});
 fx.append(pop);if(fx.childElementCount>12)fx.firstElementChild.remove();
}
function fixedHitRadius(w,h,max=Math.min(126,w*.41,h*.32)){
 return Math.min(max*.76,Math.max(42,Math.min(71,Math.min(w,h)*.21)));
}
function paintFixedPerfect(points){
 fx.querySelector('.guidePerfectFill')?.remove();
 if(points!==100)return;
 const fill=document.createElement('span');fill.className='guidePerfectFill';
 const diameter=Math.max(0,2*fixedHitRadius(p.clientWidth,p.clientHeight)-7);
 fill.style.width=fill.style.height=diameter+'px';
 const expiry=setTimeout(()=>fill.remove(),345);
 fill.addEventListener('animationend',()=>{clearTimeout(expiry);fill.remove();},{once:true});
 fx.append(fill);
}
// Same green fill as fixed, anchored to the new moving target instead of the tap.
css.textContent+=`
.guideTarget .guideNextPerfectFill{width:calc(var(--dt-hit-diameter) - 7px);max-width:100%;height:auto;aspect-ratio:1;z-index:-1}
.guideTarget:has(.guideNextPerfectFill){isolation:isolate}
`;
const hud=document.createElement('div');hud.id='guideStatus';
const scoreLabel=document.createElement('span'),lastLabel=document.createElement('span');lastLabel.id='guideLast';hud.append(scoreLabel,lastLabel);
panel.querySelector('footer').append(hud);
let rankProgress=null;
import('./rank-progress.js?v=2').then(({attachRankProgress})=>{
 rankProgress=attachRankProgress(hud,groups.length*100,loadProvisionalRanks);
 if(enabled&&!guidedOnly)rankProgress.refresh(playerAlias);
 renderHud();
}).catch(()=>{});
const finish=document.getElementById('finish'),result=document.createElement('p');result.id='guideResult';result.hidden=true;finish.insertBefore(result,document.getElementById('dtRankResult'));
const times=JSON.parse(document.getElementById('score-times').textContent);
const scoreNode=document.getElementById('score');
const groups=JSON.parse(scoreNode.textContent);
// Stretch complete beat grids only in the denser competition arrangements.
// The listen/practice score and the recorded leaderboard entries stay untouched.
const competitionScaleByTrack={
 'campana-sobre-campana':1.13,'la-cucaracha':1.14,'can-can':1.14,
 'gruta-del-rey-de-la-montana':1.11,'el-patio-de-mi-casa':1.13,
 'guillermo-tell':1.28,'row-row-row-your-boat':1.12,'eine-kleine-nachtmusik':1.18,
 'primavera-vivaldi':1.23,'la-donna-e-mobile':1.16,'skip-to-my-lou':1.18,
 'o-tannenbaum':1.15,'the-entertainer':1.25,'coro-nupcial-wagner':1.18,
 'santa-lucia':1.14,'jarabe-tapatio':1.16,'aleluya-handel':1.14,
 'habanera-carmen':1.27,'danza-hada-azucar':1.25
};
const competitionScale=competitionScaleByTrack[track]??1;
const minGameGap=Math.max(.18,Math.min(.32,Number(scoreNode.dataset.competitionMinGap)||.32));
const velocities=groups.map(g=>g.reduce((sum,n)=>sum+n[1],0)/Math.max(1,g.length));
const pulseDynamics=scoreNode.dataset.dynamics==='pulse'||new Set(groups.flat().map(n=>n[1])).size===1;
const quietest=velocities.reduce((a,b)=>Math.min(a,b),Infinity),loudest=velocities.reduce((a,b)=>Math.max(a,b),-Infinity),range=loudest-quietest;
const lead=2.2,clamp01=v=>Math.max(0,Math.min(1,v));
let guideFrame=0;
let enabled=false,guidedOnly=false,due=0,layout=[],total=0,last=null,played=0,shownIndex=-1,initialRemaining=0,nextPerfectIndex=-1;
let pickedMode='mobile',runMode='mobile',boardMode='mobile';
const fixedPlaying=()=>enabled&&!guidedOnly&&runMode==='fixed';
let fixedHits=0;
const clock=()=>performance.now()/1000;
function fixedTolerance(i,early){
 const gap=early?times[i]-times[i-1]:times[i+1]-times[i];
 return Math.min(.145,Number.isFinite(gap)?gap*competitionScale*.48:.145);
}
function fixedPoints(i,error){
 const abs=Math.abs(error),limit=fixedTolerance(i,error<0),perfect=Math.min(.018,limit*.42);
 if(abs>limit)return 0;
 return Math.max(1,Math.round(100*(1-Math.max(0,abs-perfect)/(limit-perfect))));
}
const words={es:['Guía','Puntos','Toca cuando los dos anillos coincidan','¡Exacto!','Puntuación final'],en:['Guide','Points','Tap when the two rings meet','Perfect!','Final score'],zh:['引導','分數','兩個圓圈重合時點擊中心','完美！','最終分數']};
function labels(){return words[document.documentElement.lang.split('-')[0]]||words.es;}
function renderHud(){
 const [,points,hint,perfect,final]=labels();
 if(guidedOnly){panel.classList.remove('dt-race-active');result.hidden=true;return;}
 panel.classList.toggle('dt-race-active',Boolean(rankProgress&&enabled));
 if(rankProgress)rankProgress.paint(total,played);
 else{
 scoreLabel.textContent=points+': '+total;
 lastLabel.textContent=last===null?(fixedPlaying()?modeWords().hint:hint):last===100?'+100 · '+perfect:'+'+last;
 lastLabel.dataset.perfect=String(last===100);
 }
 result.hidden=played===0;result.textContent=final+': '+total+' / '+(played*100);
}
function buildLayout(phase){
 const list=[];
 for(let i=0;i<groups.length;i++){
  const prev=list[i-1],gap=i?Math.max(0,times[i]-times[i-1]):1;
  const goalX=(phase+i*.3819660112501051)%1;
  // Pulse-only arrangements stay in the middle and upper part of the pad.
  const emphasis=Math.max(...groups[i].map(n=>n[1]));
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
function cuePosition(i,w,h){
 if(fixedPlaying())return {x:w/2,y:h/2};
 const pos=layout[i]||{x:.5,y:.5};
 const maxRadius=Math.min(96,w*.24,h*.18),finalRadius=guidedOnly?Math.min(8,maxRadius):Math.min(maxRadius*.62,Math.max(21,Math.min(28,Math.min(w,h)*.068)));
 const edgeX=Math.min(w/2,Math.max(Math.min(23,w*.085),finalRadius+4)),edgeY=Math.min(h/2,Math.max(Math.min(19,h*.065),finalRadius+4));
 return {x:edgeX+(w-2*edgeX)*pos.x,y:edgeY+(h-2*edgeY)*pos.y};
}
function resetClock(i){
 shownIndex=nextPerfectIndex=-1;due=clock()+1.7;
 fixedHits=0;
 if(enabled&&!guidedOnly)window.dtMetronome?.gameAnchor(due,times[i],competitionScale);
}
function precisionScore(error,distance,w,h){
 const centerSlack=Math.max(9,Math.min(w,h)*.034);
 const missDistance=Math.max(42,Math.min(w,h)*.24);
 const timeAccuracy=clamp01(1-Math.max(0,error-.075)/.35);
 const placeAccuracy=clamp01(1-Math.max(0,distance-centerSlack)/(missDistance-centerSlack));
 return Math.round(100*timeAccuracy*placeAccuracy);
}
function setMode(){
 hud.hidden=!enabled||guidedOnly;layer.hidden=!enabled;fx.hidden=!enabled||guidedOnly;if(!enabled)fx.replaceChildren();p.classList.toggle('guide-enabled',enabled);panel.classList.toggle('dt-fixed-competition',fixedPlaying());renderHud();syncGuideLoop();
}
const boardCalendar=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'});
function rankingDay(at=Date.now()){
 const parts=Object.fromEntries(boardCalendar.formatToParts(at).map(({type,value})=>[type,value]));
 return parts.year+parts.month+parts.day;
}
const migrationDay='20261217';
const rankPath=(mode,day=rankingDay())=>['dreamtouch_game_v1',(day?'d'+day+'-':'')+track+(mode==='fixed'?'-fixed':'')+'_n'+groups.length,'scores'];
const extraInternational=['Sigrid','Mina','Lucien','Yuna','Marek','Linnea','Kaito','Maeve','Elio','Astrid','Sora','Niamh','Yuki','Mila','Amir','Naomi','Felix','Chloé','Ayumi','Nils','Leon','Romy','Iris','Zora','Luka','Ingrid','Gaël','Emil','Hana','Omar','Zoë','Anouk','Oskar','Ari','Tara','Sana','Enzo','Alma','Fleur','Nikolai','Mika','Noor','Cleo','Svenja','Rami','Maya','Eleni','Fiona','Avery','Hugo','Eda','Oona','Aria','Jin','Neha','Amani','Anya','Ciaran','Silke','Milo'];
const extraLocal=['Adrián','Mireia','Inés','Celso','Alba','Martí','Laia','Dídac','Vega','Celia','Enric','Ferran','Aina','Pau','Nerea','Blanca','Nicolás','Rocío','Amparo','Iria','Ismael','Helena','Belén','Berta','Mar','Jon','Marc','Núria','Ona','Isaac','Julio','Leo','Mauro','Míriam','Neus','Noelia','Pedro','Rosana','Verónica','Irene'];
async function starterScores(mode){
 const hash=[...track].reduce((h,ch)=>(Math.imul(h,31)+ch.charCodeAt(0))>>>0,7);
 const fixed=mode==='fixed';
 const first=fixed?mixReferenceNames(Array.from({length:5},(_,i)=>futureNamePool[((hash%futureNamePool.length)+i)%futureNamePool.length]),hash%internationalNamePool.length):await availableNames();
 const names=[],seen=new Set();
 const add=name=>{const key=rankAliasKey(name);if(!seen.has(key)){seen.add(key);names.push(name);}};
 for(const name of first)add(name);
 const offset=(hash+(fixed?29:0))>>>0;
 for(let i=0;names.length<10&&i<120;i++){
  const pool=i%4===2?extraLocal:extraInternational;
  add(pool[(offset+i*7)%pool.length]);
 }
 const ratios=[.875,.796,.733,.680,.607,.571,.536,.493,.452,.409];
 return names.map((alias,i)=>({alias,score:Math.round(groups.length*100*ratios[i]),reference:true}));
}
 function mergeRanks(real,referenceScores,mode){
  const aliasKey=rankAliasKey;
  const used=new Set(real.map(d=>aliasKey(d.alias)));
  const allNames=new Set([...used,...referenceScores.map(d=>aliasKey(d.alias))]);
  const pool=extraInternational.concat(extraLocal),salt=mode==='fixed'?17:0;
  let alternative=([...track].reduce((sum,ch)=>sum+ch.charCodeAt(0),salt))%pool.length;
  const fill=referenceScores.map(entry=>{
   if(!used.has(aliasKey(entry.alias)))return entry;
   // An actual player keeps their name; give the matching reference a spare alias.
   for(let i=0;i<pool.length;i++){
    const alias=pool[(alternative++)%pool.length],key=aliasKey(alias);
    if(!allNames.has(key)){allNames.add(key);return {...entry,alias};}
   }
   return null;
  }).filter(Boolean);
  return real.concat(fill).sort((a,b)=>b.score-a.score||Number(!!a.reference)-Number(!!b.reference));
 }
const challengeRows=new Map(),challengePending=new Map();
function readChallenges(mode){
 if(challengeRows.has(mode))return Promise.resolve(challengeRows.get(mode));
 if(challengePending.has(mode))return challengePending.get(mode);
 const pending=starterScores(mode).then(rows=>{
  if(rows.length)challengeRows.set(mode,rows);
  return rows;
 }).catch(()=>[]).finally(()=>challengePending.delete(mode));
 challengePending.set(mode,pending);
 return pending;
}
const withReferences=(rows,mode)=>mergeRanks(rows,challengeRows.get(mode)||[],mode);
const rankConfig={apiKey:'AIzaSyD5EAMg-0p54f8bPq8SVdZ_ePg5Xso3cmg',authDomain:'arm1-acbba.firebaseapp.com',projectId:'arm1-acbba',appId:'1:408825932019:web:10f2079b590b4c9ca3af86'};
const el=id=>document.getElementById(id);
const gameButton=el('dtGame'),aliasDialog=el('dtAliasDialog'),ranksDialog=el('dtRanksDialog');
const aliasInput=el('dtAlias'),aliasError=el('dtAliasError'),rankStatus=el('dtRankStatus'),rankResult=el('dtRankResult'),rankRetry=el('dtRankRetry');
const ranks=el('dtRanks'),ranksStatus=el('dtRanksStatus'),ranksRetry=el('dtRanksRetry');
 const finalRanks=el('dtFinalRanks'),finalRanksStatus=el('dtFinalRanksStatus'),finalRanksRetry=el('dtFinalRanksRetry');
let playerAlias='',run=0,pendingRank=null,rankState=null,sdkPromise=null,authPromise=null;
const latestRealRanks=new Map(),readsInProgress=new Map();
const rankCacheKey=(mode,day)=>'dt-board-cache-v1:'+rankPath(mode,day)[1];
let displayedRankDay=rankingDay();
let confirmedRank=null,finalSnapshot=null;
function rememberRankRows(mode,rows,day){
 latestRealRanks.set(rankCacheKey(mode,day),rows);
 try{
  const cache=JSON.parse(sessionStorage.getItem('dt-board-cache-v1:index')||'[]').filter(k=>k!==rankCacheKey(mode,day));
  cache.push(rankCacheKey(mode,day));
  while(cache.length>35)sessionStorage.removeItem(cache.shift());
  sessionStorage.setItem(rankCacheKey(mode,day),JSON.stringify({time:Date.now(),rows}));
  sessionStorage.setItem('dt-board-cache-v1:index',JSON.stringify(cache));
 }catch(e){}
}
function lastRankRows(mode,day=rankingDay()){
 const key=rankCacheKey(mode,day);
 if(latestRealRanks.has(key))return latestRealRanks.get(key);
 try{
  const saved=JSON.parse(sessionStorage.getItem(rankCacheKey(mode,day))||'null');
  if(saved&&Date.now()-saved.time<30*60*1000&&Array.isArray(saved.rows)){
   return saved.rows.filter(row=>row&&typeof row.alias==='string'&&Number.isSafeInteger(row.score)&&row.score>=0&&row.score<=groups.length*100).slice(0,20);
  }
 }catch(e){}
 return null;
}
function includeConfirmedRank(rows){
 if(!confirmedRank||confirmedRank.day!==rankingDay())return rows;
 const key=rankAliasKey(confirmedRank.alias);
 if(rows.some(row=>rankAliasKey(row.alias)===key&&row.score>=confirmedRank.score))return rows;
 return rows.filter(row=>rankAliasKey(row.alias)!==key).concat(confirmedRank)
  .sort((a,b)=>b.score-a.score).slice(0,20);
}
function withinRankTime(promise,ms){
 let timer;
 const end=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Rank request timed out')),ms);});
 return Promise.race([promise,end]).finally(()=>clearTimeout(timer));
}
function loadRankRows(mode,force=false,day=rankingDay()){
 const key=rankCacheKey(mode,day);
 if(!force&&readsInProgress.has(key))return readsInProgress.get(key);
 // Keep one full cold-start read alive; the screen can offer a retry without
 // discarding a result that arrives after its short UI timer.
 const request=withinRankTime(readRanksFromServer(mode,day),35000)
  .then(rows=>{
   if(readsInProgress.get(key)===request&&rankingDay()===day)rememberRankRows(mode,rows,day);
   return rows;
  })
  .finally(()=>{if(readsInProgress.get(key)===request)readsInProgress.delete(key);});
 readsInProgress.set(key,request);
 return request;
}
const statusCopy={
 es:{retrySave:'Reintentar guardado',retryRead:'Recargar clasificación',retrying:'Reintentando cargar la clasificación…',slow:'La clasificación está tardando más de lo habitual…',stale:'Última clasificación disponible. No se pudo actualizar.'},
 en:{retrySave:'Retry saving',retryRead:'Reload leaderboard',retrying:'Retrying leaderboard…',slow:'The leaderboard is taking longer than usual…',stale:'Last available leaderboard. Could not refresh.'},
 zh:{retrySave:'重試儲存',retryRead:'重新載入排行榜',retrying:'正在重新載入排行榜…',slow:'排行榜載入時間較長…',stale:'顯示上次的排行榜，暫時無法更新。'}
};
const statusWords=()=>statusCopy[document.documentElement.lang.split('-')[0]]||statusCopy.es;
const ui={
 es:{game:'Competir',guided:'Tocar con guía',rank:'Clasificación diaria',alias:'Nombre o alias',info:'Usa un apodo. Tu resultado será público hasta medianoche (hora peninsular española).',newDay:'Ha empezado una nueva clasificación diaria.',go:'Empezar partida',cancel:'Cancelar',close:'Cerrar',retry:'Reintentar',bad:'Elige un apodo de 2 a 20 caracteres, sin insultos ni símbolos raros.',saving:'Guardando puntuación…',saved:'Puntuación guardada.',best:'Tu mejor marca sigue siendo',saveError:'No se pudo confirmar el guardado de tu puntuación.',loading:'Cargando clasificación…',empty:'Todavía no hay puntuaciones.',loadError:'No se pudo cargar la clasificación.'},
 en:{game:'Compete',guided:'Guided play',rank:'Daily leaderboard',alias:'Name or nickname',info:'Use a nickname. Your score will be public until midnight (Madrid time).',newDay:'A new daily leaderboard has started.',go:'Start game',cancel:'Cancel',close:'Close',retry:'Retry',bad:'Choose a nickname with 2 to 20 characters, without offensive words or unusual symbols.',saving:'Saving score…',saved:'Score saved.',best:'Your best score is still',saveError:'Could not confirm your score was saved.',loading:'Loading leaderboard…',empty:'No scores yet.',loadError:'Could not load the leaderboard.'},
 zh:{game:'競賽',guided:'引導演奏',rank:'每日排行榜',alias:'名字或暱稱',info:'請使用暱稱。你的成績將公開至馬德里時間午夜。',newDay:'新一天的排行榜已開始。',go:'開始遊戲',cancel:'取消',close:'關閉',retry:'重試',bad:'請使用 2 至 20 個字元，不要使用冒犯性詞語或特殊符號。',saving:'正在儲存分數…',saved:'分數已儲存。',best:'你的最佳成績仍是',saveError:'無法確認分數是否已儲存。',loading:'正在載入排行榜…',empty:'目前還沒有成績。',loadError:'無法載入排行榜。'}
};
const copy=()=>ui[document.documentElement.lang.split('-')[0]]||ui.es;
const modesCopy={
 es:{label:'Diana en Competir',mobile:'Diana móvil',fixed:'Diana fija',hint:'Pulsa a tiempo en cualquier punto',emptyTake:'No hubo pulsaciones a tiempo.'},
 en:{label:'Competition target',mobile:'Moving target',fixed:'Fixed target',hint:'Tap anywhere in time',emptyTake:'No on-time taps.'},
 zh:{label:'競賽靶圈',mobile:'移動靶圈',fixed:'固定靶圈',hint:'準時輕觸畫面任一處',emptyTake:'沒有準時的觸擊。'}
};
const modeWords=()=>modesCopy[document.documentElement.lang.split('-')[0]]||modesCopy.es;
function modeHeading(mode){return copy().rank+' · '+modeWords()[mode];}
function modeGroup(handler){
 const bar=document.createElement('div');bar.className='dt-target-pick';bar.setAttribute('role','group');
 for(const mode of ['mobile','fixed']){
  const b=document.createElement('button');b.type='button';b.dataset.targetMode=mode;
  b.addEventListener('click',()=>handler(mode));bar.append(b);
 }
 return bar;
}
const modeIntro=modeGroup(mode=>{
 pickedMode=mode;
 if(track==='estrellita-del-lugar')loadRankRows(mode).catch(()=>{});
 translateModeControls();
});
const modeBoard=modeGroup(mode=>{if(mode!==boardMode)readBoard(mode);});
(el('dt-intro-score')?.closest('.dt-score-options')||el('dt-intro-metronome')||el('dt-mode-summary')||el('start')).after(modeIntro);
el('dtRanksHeading').after(modeBoard);
function translateModeControls(){
 const t=modeWords();
 for(const [box,value] of [[modeIntro,pickedMode],[modeBoard,boardMode]]){
  box.setAttribute('aria-label',t.label);
  for(const b of box.children){
   b.textContent=t[b.dataset.targetMode];
   b.setAttribute('aria-pressed',String(value===b.dataset.targetMode));
  }
 }
 el('dtRanksHeading').textContent=modeHeading(boardMode);
 el('dtFinalRanksHeading').textContent=modeHeading(runMode);
 ranksRetry.textContent=statusWords().retryRead;
}
const fmt=n=>new Intl.NumberFormat(document.documentElement.lang||'es').format(n);
function translateRank(){
 const x=copy();
 if(guidedButton)guidedButton.textContent=x.guided;
 gameButton.textContent=x.game;
 el('dtAliasHeading').textContent=x.game+' · '+modeWords()[pickedMode];
 for(const b of document.querySelectorAll('[data-dt-ranking]')) b.textContent=x.rank;
 translateModeControls();
  finalRanksRetry.textContent=statusWords().retryRead;
 el('dtGameForm').querySelector('label').textContent=x.alias;
 el('dtAliasInfo').textContent=x.info;
 el('dtGameGo').textContent=x.go;
 aliasDialog.querySelector('[data-dt-close]').textContent=x.cancel;
 ranksDialog.querySelector('[data-dt-close]').textContent=x.close;
 rankRetry.textContent=statusWords().retrySave;
 if(rankState){
  const best=finalSnapshot?.rows.find(d=>confirmedRank&&rankAliasKey(d.alias)===rankAliasKey(confirmedRank.alias));
  rankStatus.textContent=rankState.key==='best'?x.best+' '+fmt(Math.max(rankState.score,best?.score??0))+'.':rankState.key==='emptyTake'?modeWords().emptyTake:x[rankState.key];
 }
}
function normalizeAlias(raw){
 const s=raw.normalize('NFKC').trim().replace(/\s+/gu,' ').replace(/([\p{L}])\1{2,}/giu,'$1');
 const folded=s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z]/g,'');
 if(s.length<2||s.length>20||!/^[\p{L}\p{M}0-9]+(?:[ ._-][\p{L}\p{M}0-9]+)*$/u.test(s)||/(puta|puto|mierda|joder|gilipoll|imbecil|fuck|shit|bitch|cabron|maricon|pendej|faggot|nigger)/.test(folded))return '';
 return s;
}
function sdk(){
 if(!sdkPromise)sdkPromise=Promise.all([
  import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
  import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js'),
  import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js')
 ]).then(([a,f,u])=>{
  const app=a.initializeApp(rankConfig,'dreamtouch-broken-note');
  return {db:f.getFirestore(app),f,auth:u.getAuth(app),u};
 }).catch(error=>{sdkPromise=null;throw error;});
 return sdkPromise;
}
async function account(){
 const c=await sdk();
 if(!authPromise)authPromise=(async()=>{
  await c.auth.authStateReady();
  return c.auth.currentUser??(await c.u.signInAnonymously(c.auth)).user;
 })().catch(error=>{authPromise=null;throw error;});
 return authPromise;
}
// Collapse cross-browser duplicates in each song, without changing row ownership.
const rankAliasKey=alias=>alias.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase();
async function readPublicRanks(mode,day,legacy=false){
 // The public leaderboard uses Firestore's short HTTPS read, without waiting
 // for the client SDK or the anonymous account used to save a score.
 const [collection,key,sub]=rankPath(mode,legacy?null:day);
 const url=new URL('https://firestore.googleapis.com/v1/projects/'+rankConfig.projectId+
   '/databases/(default)/documents/'+collection+'/'+encodeURIComponent(key)+'/'+sub);
 url.searchParams.set('pageSize','30'); // Matches the existing Firestore list permission.
 url.searchParams.set('orderBy',legacy?'updatedAt desc':'score desc');
 url.searchParams.append('mask.fieldPaths','alias');
 url.searchParams.append('mask.fieldPaths','score');
 if(legacy)url.searchParams.append('mask.fieldPaths','updatedAt');
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),7500);
 const best=new Map();
 try{
  for(let page=0;page<(legacy?20:6)&&(legacy||best.size<20);page++){
   const response=await fetch(url,{signal:ctrl.signal,credentials:'omit',cache:'no-store'});
   if(!response.ok)throw Error('Public leaderboard: '+response.status);
   const body=await response.json();
   if(!body||typeof body!=='object'||Array.isArray(body)||body.error||
    (body.documents!==undefined&&!Array.isArray(body.documents)))throw Error('Invalid leaderboard response');
   for(const doc of body.documents??[]){
    const fields=doc.fields,alias=fields?.alias?.stringValue,integer=fields?.score?.integerValue;
    if(legacy){
     const time=Date.parse(fields?.updatedAt?.timestampValue);
     if(!Number.isFinite(time))continue;
     const recorded=rankingDay(time);
     if(recorded<day)return orderedRankRows(best);
     if(recorded!==day)continue;
    }
    if(typeof integer!=='string'||!/^\d+$/.test(integer))continue;
    addRankRow(best,alias,Number(integer));
   }
   if(typeof body.nextPageToken!=='string'||!body.nextPageToken)break;
   url.searchParams.set('pageToken',body.nextPageToken);
  }
  return orderedRankRows(best);
 }finally{clearTimeout(timeout);}
}
function addRankRow(best,alias,score){
 if(typeof alias!=='string'||!Number.isSafeInteger(score)||score<0||score>groups.length*100)return;
 const key=rankAliasKey(alias);
 if(key&&(!best.has(key)||score>best.get(key).score))best.set(key,{alias,score});
}
const orderedRankRows=best=>[...best.values()].sort((a,b)=>b.score-a.score).slice(0,20);
async function readBestRanks(mode,day){
 const c=await sdk(),f=c.f,block=f.collection(c.db,...rankPath(mode,day));
 const best=new Map();
 let cursor;
 for(let page=0;page<6&&best.size<20;page++){
  const order=[f.orderBy('score','desc'),f.limit(30)];
  if(cursor)order.push(f.startAfter(cursor));
  const result=await f.getDocsFromServer(f.query(block,...order));
  for(const entry of result.docs){
   const d=entry.data();addRankRow(best,d.alias,d.score);
  }
  if(result.docs.length<30)break;
  cursor=result.docs.at(-1);
 }
 return orderedRankRows(best);
}
async function readDailyRanks(mode,day){
 try{return await readPublicRanks(mode,day);}catch(e){/* Compatible fallback for restricted networks. */}
 try{return await readBestRanks(mode,day);}
 catch(error){
  if(error?.code!=='permission-denied'&&error?.code!=='unauthenticated')throw error;
  // Do not block public boards on sign-in, but handle a credential race if
  // Firebase rejects the first read while restoring the anonymous account.
  await account();
  return readBestRanks(mode,day);
 }
}
async function readRanksFromServer(mode,day){
 const current=readDailyRanks(mode,day);
 // Preserve results earned today before the upgrade, never old all-time marks.
 if(day!==migrationDay)return current;
 const [fresh,earlier]=await Promise.all([current,readPublicRanks(mode,day,true).catch(()=>[])]);
 const best=new Map();
 for(const entry of fresh.concat(earlier))addRankRow(best,entry.alias,entry.score);
 return orderedRankRows(best);
}
async function loadProvisionalRanks(){
 // Use the same scores as the displayed table.
 const mode=runMode;
 const [real,reference]=await Promise.all([loadRankRows(mode),withinRankTime(readChallenges(mode),1300).catch(()=>[])]);
 const rows=mergeRanks(real,reference,mode);
 // The player's previous best remains a benchmark until the current run beats it.
 return rows.map(entry=>entry.score);
}
async function storeRank(payload){
 const c=await sdk(),user=await account();
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload.alias.toLowerCase()));
 const key=Array.from(new Uint8Array(hash).slice(0,12),b=>b.toString(16).padStart(2,'0')).join('');
 const ref=c.f.doc(c.db,...rankPath(payload.mode,payload.day),user.uid+'_'+key);
 return c.f.runTransaction(c.db,async tx=>{
  const previous=(await tx.get(ref)).data();
  if(previous&&previous.score>=payload.score)return {key:'best',score:previous.score,alias:previous.alias??payload.alias};
  const alias=previous?.alias??payload.alias;
  tx.set(ref,{alias,score:payload.score,hits:groups.length,updatedAt:c.f.serverTimestamp()});
  return {key:'saved',score:payload.score,alias};
 });
}
function saveRank(){
 const payload=pendingRank;
 if(!payload||payload.busy)return payload?.write;
 const result=saveRankOnce(payload);
 payload.write=result;
 return result;
}
async function saveRankOnce(payload){
 payload.busy=true;rankRetry.hidden=true;rankState={key:'saving'};translateRank();
 // Keep listening for a late confirmation even after offering a retry.
 const write=storeRank(payload).then(result=>{
  if(pendingRank!==payload||payload.run!==run||rankResult.hidden||payload.day!==rankingDay())return;
  rankState=result;pendingRank=null;rankRetry.hidden=true;
  confirmedRank={alias:result.alias,score:result.score,day:payload.day};
  paintFinalSnapshot();
  translateRank();
 });
 try{
  await withinRankTime(write,9500);
 }catch(err){
  if(pendingRank===payload){rankState={key:'saveError'};rankRetry.hidden=false;translateRank();}
 }finally{payload.busy=false;}
}

const rankRequests=new WeakMap();
 function paintRanks(list,entries){
  const rows=document.createDocumentFragment();
  for(const d of entries.slice(0,10)){
   const row=document.createElement('li'),points=document.createElement('b'),name=document.createElement('span');
   name.textContent=d.alias;points.textContent=fmt(d.score);row.append(name,points);
   rows.append(row);
  }
  list.replaceChildren(rows);
 }
 function paintFinalSnapshot(){
  const available=(finalSnapshot?.day===rankingDay()?finalSnapshot.rows:null)??lastRankRows(runMode)??[];
  const rows=includeConfirmedRank(available);
  if(rows.length)paintRanks(finalRanks,withReferences(rows,runMode));
 }
 async function readRanks(list,status,isVisible,retry,mode,force=false){
  const day=rankingDay(),request=(rankRequests.get(list)||0)+1;
  rankRequests.set(list,request);
  const current=()=>rankRequests.get(list)===request&&isVisible()&&rankingDay()===day;
  if(!current())return;
  const isFinal=list===finalRanks;
  const withPlayer=rows=>isFinal?includeConfirmedRank(rows):rows;
  const showLatest=()=>{
   const snapshot=lastRankRows(mode,day);
   if(!list.childElementCount){
    const visibleRows=withPlayer(snapshot??[]);
    if(snapshot!==null||visibleRows.length)paintRanks(list,withReferences(visibleRows,mode));
   }
   return snapshot!==null;
  };
  const workingFromSnapshot=showLatest();
  const references=readChallenges(mode);
  // A verified snapshot from warm-up is already usable. Refresh it without
  // flashing a delay warning for a leaderboard the player can already see.
  status.textContent=workingFromSnapshot?(list.childElementCount?'':copy().empty):copy().loading;
  if(retry)retry.hidden=true;
  const slow=setTimeout(()=>{
   if(!current()||workingFromSnapshot)return;
   status.textContent=statusWords().slow;
   if(retry)retry.hidden=false;
  },3600);
  try{
   for(let attempt=0;attempt<2;attempt++){
    try{
     const results=await loadRankRows(mode,force&&attempt===0,day);
     if(!current())return;
     if(isFinal)finalSnapshot={rows:results,day};
     const visibleRows=withPlayer(results);
     const combined=withReferences(visibleRows,mode);
     paintRanks(list,combined);
     status.textContent=combined.length?'':copy().empty;
     if(retry)retry.hidden=true;
     if(isFinal&&rankState?.key==='best')translateRank();
     references.then(()=>{
      if(!current())return;
      const complete=withReferences(withPlayer(results),mode);
      paintRanks(list,complete);
      status.textContent=complete.length?'':copy().empty;
     });
     return;
    }catch(err){
     if(!current())return;
     if(attempt===0){
      if(!workingFromSnapshot)status.textContent=statusWords().retrying;
      await new Promise(resolve=>setTimeout(resolve,700));
      if(!current())return;
      continue;
     }
     const previous=showLatest();
     status.textContent=previous?statusWords().stale:copy().loadError;
     if(retry)retry.hidden=false;
    }
   }
  }finally{clearTimeout(slow);}
 }
 function readBoard(mode,force=false){
  if(boardMode!==mode)ranks.replaceChildren();
  boardMode=mode;translateModeControls();
  return readRanks(ranks,ranksStatus,()=>ranksDialog.open&&boardMode===mode,ranksRetry,mode,force);
 }
 function openRanks(){
  rollRankingDay();
  if(!ranksDialog.open)ranksDialog.showModal();
  return readBoard(pickedMode);
 }
 function refreshFinalRanks(force=false){
  const currentRun=run,mode=runMode;
  return readRanks(finalRanks,finalRanksStatus,()=>run===currentRun&&!rankResult.hidden,finalRanksRetry,mode,force);
 }
 function rollRankingDay(){
  const today=rankingDay();
  if(displayedRankDay===today)return;
  displayedRankDay=today;
  latestRealRanks.clear();
  finalSnapshot=null;confirmedRank=null;
  ranks.replaceChildren();finalRanks.replaceChildren();
  if(pendingRank&&pendingRank.day!==today)pendingRank=null;
  if(!rankResult.hidden){
   if(!pendingRank){rankState={key:'newDay'};rankRetry.hidden=true;translateRank();}
   refreshFinalRanks(true);
  }
  if(ranksDialog.open)readBoard(boardMode,true);
  if(enabled&&!guidedOnly&&rankResult.hidden)rankProgress?.refresh(playerAlias);
 }
 setInterval(rollRankingDay,1000);
 window.addEventListener('focus',rollRankingDay);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollRankingDay();});
 finalRanksRetry.onclick=()=>refreshFinalRanks(true);
 ranksRetry.onclick=()=>readBoard(boardMode,true);
 window.addEventListener('online',()=>{
  if(!rankResult.hidden)refreshFinalRanks(true);
  if(ranksDialog.open)readBoard(boardMode,true);
 });
 document.querySelectorAll('[data-dt-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('[data-dt-ranking]').forEach(b=>b.onclick=openRanks);
rankRetry.onclick=saveRank;
const playerAliasKey='dreamtouch-player-alias';
function playRanked(alias,targetMode){
 rollRankingDay();
 playerAlias=alias;runMode=targetMode;enabled=true;guidedOnly=false;
 if(aliasDialog.open)aliasDialog.close();
 const ready=beginPerformance();
 loadRankRows(targetMode).catch(()=>{});
 rankProgress?.refresh(alias);
 sdk().then(account).catch(()=>{});
 return ready;
}
window.dtShuffleGame={
 finishedMode:()=>!rankResult.hidden?runMode:null,
 waitForScore:()=>pendingRank?.write,
 start(mode,showAlias){
  pickedMode=mode;translateRank();
  let alias='';
  try{alias=normalizeAlias(localStorage.getItem(playerAliasKey)||'');}catch(e){}
  if(alias)return playRanked(alias,mode);
  // No valid existing alias: the ordinary competition control still asks for one.
  if(showAlias)gameButton.click();
 }
};
gameButton.onclick=()=>{
 loadRankRows(pickedMode).catch(()=>{});
 translateRank();
 aliasError.textContent='';
 aliasInput.value=playerAlias;
 try{aliasInput.value=normalizeAlias(localStorage.getItem(playerAliasKey)||'')||'';}catch(e){}
 if(!aliasDialog.open)aliasDialog.showModal();
 if(aliasInput.value)el('dtGameForm').querySelector('[type="submit"]')?.focus();
 else aliasInput.focus();
};
el('dtGameForm').addEventListener('submit',e=>{
 e.preventDefault();
 const alias=normalizeAlias(aliasInput.value);
 if(!alias){aliasError.textContent=copy().bad;aliasInput.focus();return;}
 aliasInput.value=alias;playerAlias=alias;
 try{localStorage.setItem(playerAliasKey,alias);}catch(e){}
 playRanked(alias,pickedMode);
});
const choiceRow=el('start').closest('.dt-listen-choices');if(choiceRow)choiceRow.insertBefore(gameButton,el('start').nextSibling);
let guidedButton=null;
if(document.documentElement.hasAttribute('data-dt-guided-option')){
 guidedButton=document.createElement('button');guidedButton.type='button';guidedButton.className='secondary dt-ranking-button';guidedButton.id='dtPracticeGuide';
 const rankButton=introPanel.querySelector('[data-dt-ranking]');
 if(rankButton){
  const secondaryRow=document.createElement('div');secondaryRow.style.cssText='display:flex;justify-content:center;align-items:center;gap:8px;flex-wrap:wrap';
  rankButton.before(secondaryRow);secondaryRow.append(guidedButton,rankButton);
 }else (choiceRow||gameButton).after(guidedButton);
 guidedButton.onclick=()=>{enabled=true;guidedOnly=true;playerAlias='';beginPerformance();};
}

new MutationObserver(translateRank).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
translateRank();
// Prime this frequently replayed song's default board before the first tap.
if(track==='estrellita-del-lugar')loadRankRows(pickedMode).catch(()=>{});
new MutationObserver(renderHud).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
const guideController={
 choosePlay(){enabled=false;guidedOnly=false;playerAlias='';window.dtMetronome?.clearGame();},
 complete(){
  if(!enabled||guidedOnly||played!==groups.length||!rankResult.hidden)return;
  rollRankingDay();
  rankResult.hidden=false;finish.classList.add('dt-ranked-finish');
  finalRanks.replaceChildren();
  finalRanksStatus.textContent=copy().loading;finalRanksRetry.hidden=true;
  if(fixedPlaying()&&!fixedHits){rankState={key:'emptyTake'};translateRank();}
  else{pendingRank={alias:playerAlias,score:total,run,mode:runMode,day:rankingDay()};saveRank();}
  refreshFinalRanks();
 },
 reset(){run++;pendingRank=null;rankState=null;confirmedRank=null;finalSnapshot=null;rankResult.hidden=true;finish.classList.remove('dt-ranked-finish');rankRetry.hidden=true;layout=buildLayout(Math.random());total=0;last=null;played=0;layer.replaceChildren();fx.replaceChildren();resetClock(0);setMode();},
 hit(i,x,y){
  if(!enabled)return;
  const now=performance.now()/1000;
  if(guidedOnly){
   const interval=(times[i+1]??times[i])-times[i];
   due=now+interval;shownIndex=-1;layer.replaceChildren();return;
  }
  let points=0;const rect=p.getBoundingClientRect();
  if(shownIndex===i && Number.isFinite(times[i])){
   const pos=cuePosition(i,p.clientWidth,p.clientHeight);
   const distance=Math.hypot(x-rect.left-p.clientLeft-pos.x,y-rect.top-p.clientTop-pos.y);
   points=precisionScore(Math.abs(now-due),distance,p.clientWidth,p.clientHeight);
  }
  total+=points;last=points;played++;showScore(points,x,y,rect);renderHud();
  advanceCompetitionCue(i,now,points===100);
 }
};
const originalHit=hit,originalReset=reset,originalHome=goHome;
function advanceCompetitionCue(i,at,flashNext=false){
 nextPerfectIndex=flashNext&&i+1<groups.length?i+1:-1;
 // Neither competition mode consumes a note until the player taps it.
 // Use the MIDI gap (at the competition tempo) starting from the accepted tap.
 const interval=(times[i+1]??times[i])-times[i];
 due=at+Math.max(minGameGap,interval)*competitionScale;
 if(i+1<times.length){
  try{window.dtMetronome?.gameAnchor(due,times[i+1],competitionScale);}catch(e){}
 }
 shownIndex=-1;layer.replaceChildren();
}
function fixedTap(at,id,x,y){
 if(!fixedPlaying()||!playing||panel.hidden||document.hidden||idx>=groups.length)return;
 const i=idx,points=fixedPoints(i,at-due);
 const rect=p.getBoundingClientRect();
 // The tap height colours the sound just like in the other modes.
 // Off-pad taps use the closest band; the timing score above never uses x/y.
 const playX=Number.isFinite(x)?Math.max(rect.left,Math.min(rect.right,x)):rect.left+rect.width/2;
 const playY=Number.isFinite(y)?Math.max(rect.top,Math.min(rect.bottom,y)):rect.top+rect.height/2;
 // The score and HUD can resize the pad after a run starts.
 padRect=rect;
 const outcome=originalHit.call(null,playX,playY,id);
 // Reuse the instrument and its audio safety checks, even for an off-beat tap.
 if(idx!==i+1)return outcome;
 if(points>0)fixedHits++;
 played++;total+=points;last=points;
 paintFixedPerfect(points);
 showScore(points,rect.left+rect.width/2,rect.top+rect.height*.42,rect);renderHud();
 advanceCompetitionCue(i,at);
 if(idx===groups.length)guideController.complete();
 return outcome;
}
function eventClock(e){
 const now=clock(),raw=Number(e.timeStamp);
 const stamp=(raw>1e12?raw-performance.timeOrigin:raw)/1000;
 return Number.isFinite(stamp)&&stamp>=now-.20&&stamp<=now+.004?stamp:now;
}
function screenTap(e,id,x=e.clientX,y=e.clientY){
 if(!fixedPlaying()||!playing||panel.hidden||e.target.closest?.('button,a,input,select,textarea,dialog,[role="button"]'))return;
 if(e.type==='pointerdown'&&e.pointerType==='mouse'&&e.button!==0)return;
 if(e.type==='mousedown'&&e.button!==0)return;
 e.preventDefault();e.stopImmediatePropagation();
 fixedTap(eventClock(e),id,x,y);
}
if(window.PointerEvent){
 panel.addEventListener('pointerdown',e=>screenTap(e,e.pointerId),{capture:true,passive:false});
 for(const type of ['pointerup','pointercancel'])document.addEventListener(type,e=>{if(fixedPlaying())release(e);},true);
}else{
 panel.addEventListener('touchstart',e=>{const t=e.changedTouches[0];if(t)screenTap(e,'touch-'+t.identifier,t.clientX,t.clientY);},{capture:true,passive:false});
 panel.addEventListener('mousedown',e=>screenTap(e,'mouse'),true);
 for(const type of ['touchend','touchcancel'])document.addEventListener(type,e=>{if(fixedPlaying())for(const t of e.changedTouches)release({pointerId:'touch-'+t.identifier});},true);
}
hit=function(x,y,id){
 if(fixedPlaying())return fixedTap(clock(),id,x,y);
 const before=idx;
 const outcome=originalHit.apply(this,arguments);
 if(enabled&&idx===before+1){
  guideController.hit(before,x,y);
  if(idx===groups.length)guideController.complete();
 }
 return outcome;
};
reset=function(){const outcome=originalReset.apply(this,arguments);guideController.reset();return outcome;};
goHome=function(){guideController.choosePlay();setMode();return originalHome.apply(this,arguments);};
el('reset').onclick=reset;
el('home').onclick=el('exit').onclick=goHome;
for(const id of ['start','dt-listen'])el(id)?.addEventListener('click',()=>{guideController.choosePlay();setMode();},true);
setMode();
// The score follows the very same due time as the target and scoring.
if(document.documentElement.hasAttribute('data-dt-notation')){
 window.dtNotationGameClock=()=>enabled&&!panel.hidden?due:null;
 window.dtNotationGameScale=()=>enabled&&!guidedOnly?competitionScale:1;
}
function cueActive(){return !panel.hidden&&enabled&&idx<groups.length&&Number.isFinite(times[idx]);}
function syncGuideLoop(){if(cueActive()&&!document.hidden){if(!guideFrame)guideFrame=requestAnimationFrame(step);}else if(guideFrame){cancelAnimationFrame(guideFrame);guideFrame=0;}}
function step(){
 guideFrame=0;
 const now=clock();
 if(cueActive()&&!document.hidden){
  const fixed=fixedPlaying(),remaining=due-now;
  if(remaining<=lead){
   const w=p.clientWidth,h=p.clientHeight,pos=cuePosition(idx,w,h);
   const maxRadius=fixed?Math.min(126,w*.41,h*.32):Math.min(96,w*.24,h*.18);
   // In competition the target reaches a legible hit size right at the beat.
   // Hold that size after the beat as well, instead of shrinking to a dot.
   const minRadius=fixed?fixedHitRadius(w,h,maxRadius):guidedOnly?Math.min(8,maxRadius):Math.min(maxRadius*.62,Math.max(21,Math.min(28,Math.min(w,h)*.068)));
   let d=layer.firstElementChild;
   if(shownIndex!==idx||!d){
    shownIndex=idx;initialRemaining=Math.max(.001,remaining);
    d=document.createElement('div');d.className='guideTarget';if(idx>0)d.classList.add('dt-cue-arriving');
    if(!guidedOnly){const limit=document.createElement('span');limit.className='dt-cue-limit';limit.setAttribute('aria-hidden','true');d.append(limit);}
    if(!fixed&&!guidedOnly&&nextPerfectIndex===idx){
     nextPerfectIndex=-1;
     const fill=document.createElement('span');fill.className='guidePerfectFill guideNextPerfectFill';fill.setAttribute('aria-hidden','true');
     const expiry=setTimeout(()=>fill.remove(),345);
     fill.addEventListener('animationend',()=>{clearTimeout(expiry);fill.remove();},{once:true});
     d.prepend(fill);
    }
    layer.replaceChildren(d);
   }
   const radius=minRadius+(maxRadius-minRadius)*clamp01(remaining/initialRemaining);
   if(!guidedOnly){
    d.style.setProperty('--dt-hit-diameter',(2*minRadius)+'px');
    // At the beat the two outlines overlap. Draw a single clean ring then.
    d.classList.toggle('dt-cue-aligned',remaining<=0);
   }
   d.style.left=pos.x+'px';d.style.top=pos.y+'px';d.style.width=d.style.height=(radius*2)+'px';
   // Show the green cue slightly before the ideal touch, allowing reaction time.
   const green=!guidedOnly&&remaining<=(fixed?Math.min(.125,fixedTolerance(idx,true)):.155)&&remaining>=-.085;
   d.classList.toggle('dt-cue-ready',green);
   d.style.borderColor=green?'#79f5ab':remaining<-.25?'#ffad70':'';
  }
 }else if(layer.firstElementChild){layer.replaceChildren();shownIndex=-1;}
 syncGuideLoop();
}
new MutationObserver(syncGuideLoop).observe(panel,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('visibilitychange',syncGuideLoop);
window.addEventListener('pagehide',()=>{if(guideFrame)cancelAnimationFrame(guideFrame);guideFrame=0;});
window.addEventListener('pageshow',syncGuideLoop);
syncGuideLoop();
})();
