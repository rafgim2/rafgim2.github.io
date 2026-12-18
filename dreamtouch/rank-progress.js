const styles=`
.dt-race-milestone{position:absolute;inset:0;z-index:2;display:grid;place-content:center;justify-items:center;gap:4px;box-sizing:border-box;padding:12px;pointer-events:none;user-select:none;opacity:0;text-align:center;color:#fff4d8;font-family:system-ui,sans-serif;line-height:1;text-shadow:0 2px 8px #11192f}
.dt-race-milestone[data-show]{animation:dt-race-milestone 1.24s ease-out both}
.dt-race-milestone small{font-size:clamp(11px,3.8vmin,26px);font-weight:750;letter-spacing:.11em;text-transform:uppercase}
.dt-race-milestone strong{font-size:clamp(30px,min(11vw,13vh),104px);font-weight:850;letter-spacing:-.04em}
@keyframes dt-race-milestone{0%{opacity:0;transform:scale(.97)}18%,48%{opacity:.30;transform:scale(1)}100%{opacity:0;transform:scale(1.025)}}
@media(prefers-reduced-motion:reduce){.dt-race-milestone[data-show]{animation:dt-race-milestone-fade .95s linear both}@keyframes dt-race-milestone-fade{0%,100%{opacity:0}20%,62%{opacity:.30}}}
#guideStatus.dt-race{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px;box-sizing:border-box;width:100%;margin:4px auto 0;padding:5px 9px;border:1px solid #6f9ac05c;border-radius:9px;background:#0d1832;color:#edf6ff;text-align:left;font:600 11px/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums}
#guideStatus.dt-race[hidden],#performance.dt-race-active footer>.progress{display:none}
.dt-race-score{font-size:13px;font-weight:800;white-space:nowrap}
.dt-race-place{min-width:0;text-align:right;color:#cde2ff;white-space:nowrap}
.dt-race-place[data-leading=true]{color:#ffe191}
.dt-race-track{position:relative;grid-column:1/-1;height:6px;border-radius:9px;background:#33476a}
.dt-race-fill{position:absolute;inset:0;border-radius:inherit;background:linear-gradient(90deg,#68b8ff,#91f0dc);transform-origin:left;transform:scaleX(0);transition:transform .19s ease-out}
.dt-race-target{position:absolute;top:-2px;bottom:-2px;width:3px;border-radius:3px;background:#ffe191;transform:translateX(-50%);box-shadow:0 0 4px #ffe191a0}
.dt-race-target[hidden]{display:none}
.dt-race-goal{grid-column:1/-1;color:#cde2ff;font-size:10px;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@keyframes dt-race-pass{35%{color:#a4f6db;text-shadow:0 0 8px #61fcd088}}
.dt-race-place.dt-race-pass{animation:dt-race-pass .55s ease-out}
@media(max-height:500px){#guideStatus.dt-race{margin-top:3px;padding:4px 8px;gap:3px 8px}.dt-race-track{height:5px}}
@media(prefers-reduced-motion:reduce){.dt-race-fill{transition:none}.dt-race-place.dt-race-pass{animation:none}}
`;
const copy={
 es:{points:'Puntos', loading:'Cargando clasificación…',offline:'Clasificación no disponible',empty:'¡Estrena la clasificación!',first:'¡Vas en cabeza! Sigue sumando.',keep:'Sigue sumando. Cada toque cuenta.',go:'Clava el centro cuando se encoja la diana.',outside:'Objetivo: top 10', top:n=>'A '+n+' pts del top 10', heads:'Vas en el', big:n=>n+'.º puesto',place:n=>'Puesto '+n+' provisional',goal:(n,p)=>'A '+n+' pts del puesto '+p},
 en:{points:'Points', loading:'Loading leaderboard…',offline:'Leaderboard unavailable',empty:'Set the first score!',first:'You’re in the lead! Keep going.',keep:'Keep scoring. Every tap counts.',go:'Tap the center as the target shrinks.',outside:'Goal: top 10', top:n=>n+' pts to the top 10',heads:'You’re in',big:n=>n+(['st','nd','rd'][n-1]||'th')+' place',place:n=>'Provisional place '+n,goal:(n,p)=>n+' pts to reach place '+p},
 zh:{points:'分數',loading:'正在載入排行榜…',offline:'排行榜暫時無法使用',empty:'創下第一個成績吧！',first:'目前領先！繼續加油。',keep:'繼續加分，每一下都算數。',go:'圓圈縮小時點擊中心。',outside:'目標：前 10 名',top:n=>'距離前 10 名還差 '+n+' 分',heads:'你暫時來到',big:n=>'第 '+n+' 名',place:n=>'暫列第 '+n+' 名',goal:(n,p)=>'距離第 '+p+' 名還差 '+n+' 分'}
};
export function getStanding(scores,total){
 const ahead=scores.filter(s=>s>=total);
 if(!ahead.length)return {rank:1,target:null,next:0};
 const rank=ahead.length+1;
 const target=(rank>10?ahead[9]:ahead.at(-1))+1;
 return {rank,target,next:ahead.filter(s=>s>=target).length+1};
}
export function attachRankProgress(hud,max,loadScores){
 if(!document.getElementById('dt-race-style')){
  const sheet=document.createElement('style');sheet.id='dt-race-style';sheet.textContent=styles;document.head.append(sheet);
 }
 hud.classList.add('dt-race');
 hud.innerHTML='<strong class="dt-race-score"></strong><span class="dt-race-place" aria-live="polite"></span><div class="dt-race-track" role="progressbar" aria-valuemin="0"><i class="dt-race-fill" aria-hidden="true"></i><i class="dt-race-target" aria-hidden="true" hidden></i></div><div class="dt-race-goal"></div>';
 const [value,place,track,goal]=hud.children,[fill,marker]=track.children;
 track.setAttribute('aria-valuemax',String(max));
 const pad=hud.closest('#performance')?.querySelector('#pad'),milestone=document.createElement('div');
 milestone.className='dt-race-milestone';milestone.setAttribute('aria-hidden','true');
 const milestoneLead=document.createElement('small'),milestonePlace=document.createElement('strong');
 milestone.append(milestoneLead,milestonePlace);pad?.append(milestone);
 const clearMilestone=()=>milestone.removeAttribute('data-show');
 milestone.addEventListener('animationend',clearMilestone);
 function flashPlace(t,rank){
  clearMilestone();milestoneLead.textContent=t.heads;milestonePlace.textContent=t.big(rank);
  void milestone.offsetWidth;milestone.setAttribute('data-show','');
 }
 place.addEventListener('animationend',()=>place.classList.remove('dt-race-pass'));
 let state='idle',scores=[],current=0,hits=0,generation=0,lastRank=null;
 function paint(total=current,played=hits){
  if(played<hits||hud.hidden){lastRank=null;place.classList.remove('dt-race-pass');clearMilestone();}
  current=total;hits=played;
  const lang=document.documentElement.lang||'es',t=copy[lang.split('-')[0]]||copy.es;
  const fmt=new Intl.NumberFormat(lang);
  value.textContent=t.points+': '+fmt.format(total);
  fill.style.transform='scaleX('+Math.min(1,total/max)+')';
  track.setAttribute('aria-label',t.points);track.setAttribute('aria-valuenow',String(total));
  let label='',detail=t.go,target=null,rank=null;
  if(state==='loading')label=t.loading;
  else if(state==='offline')label=t.offline;
  else if(state==='ready'){
   if(!scores.length)detail=t.empty;
   else{
    const s=getStanding(scores,total);rank=s.rank;
    label=rank>10?t.outside:t.place(rank);
    if(rank===1)detail=t.first;
    else if(s.target<=total+Math.max(0,max-played*100)){target=s.target;const remaining=fmt.format(s.target-total);detail=rank>10?t.top(remaining):t.goal(remaining,s.next);}
    else detail=t.keep;
   }
  }
  marker.hidden=target===null;
  if(target!==null)marker.style.left=Math.min(100,target*100/max)+'%';
  if(place.textContent!==label)place.textContent=label;
  place.dataset.leading=String(rank===1);
  if(!hud.hidden&&lastRank!==null&&rank!==null&&rank<=10&&rank<lastRank){
   place.classList.remove('dt-race-pass');void place.offsetWidth;place.classList.add('dt-race-pass');flashPlace(t,rank);
  }
  lastRank=rank;
  if(goal.textContent!==detail)goal.textContent=detail;
 }
 async function refresh(alias){
  const token=++generation;state='loading';lastRank=null;place.classList.remove('dt-race-pass');clearMilestone();paint();
  try{
   const next=await loadScores(alias);
   if(token!==generation)return;
   scores=next.filter(n=>Number.isSafeInteger(n)&&n>=0&&n<=max).sort((a,b)=>b-a).slice(0,20);
   state='ready';
  }catch(e){if(token!==generation)return;state='offline';}
  paint();
 }
 paint();
 return {paint,refresh};
}
