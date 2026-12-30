/* Web equivalent of the native Firebase access, with per-alias anonymous identities.
   This public Firebase client identifier grants no administrative permissions. */
(()=>{
'use strict';
if(new URLSearchParams(location.search).get('school')==='1')return;
const base='https://multimusic-2-leaderboards-default-rtdb.europe-west1.firebasedatabase.app',boards=new Set(['table_2','table22','table3','table4','table5','table6','table7','table8','table9','table10','tableemn','tableet','simon4','simon6','simon8','simon10']);
let apiPromise=null,chain=Promise.resolve();const sessions=new Map();
const keyOf=name=>String(name||'visitante').replace(/[^A-Za-z0-9]/g,'').slice(0,20).toLowerCase()||'visitante';
function api(){return apiPromise||(apiPromise=fetch('firebase-public-key.txt').then(r=>{if(!r.ok)throw Error('config');return r.text()}).then(x=>x.trim()))}
async function request(url,method='GET',body,form=false){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);try{const opt={method,signal:controller.signal,cache:'no-store'};if(body!==undefined){opt.headers={'Content-Type':form?'application/x-www-form-urlencoded':'application/json'};opt.body=form?body:JSON.stringify(body)}const r=await fetch(url,opt);if(!r.ok){const e=new Error('Conexión');e.status=r.status;throw e}return await r.json()}finally{clearTimeout(timer)}}
async function auth(alias){const profile=keyOf(alias);let session=sessions.get(profile);if(session&&session.expiry>Date.now())return session;
 let old;try{old=JSON.parse(localStorage.getItem('nova-web:identity:'+profile)||'null')}catch{}
 const k=await api();let a;
 if(old?.refresh){try{a=await request('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(k),'POST',new URLSearchParams({grant_type:'refresh_token',refresh_token:old.refresh}).toString(),true);session={token:a.id_token,uid:a.user_id,refresh:a.refresh_token,expiry:Date.now()+(Number(a.expires_in)-60)*1000}}catch(e){if(e.status!==400&&e.status!==401)throw e}}
 if(!session||session.expiry<=Date.now()){a=await request('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+encodeURIComponent(k),'POST',{returnSecureToken:true});session={token:a.idToken,uid:a.localId,refresh:a.refreshToken,expiry:Date.now()+(Number(a.expiresIn)-60)*1000}}
 sessions.set(profile,session);localStorage.setItem('nova-web:identity:'+profile,JSON.stringify({uid:session.uid,refresh:session.refresh}));return session;
}
function url(path,session){return base+'/'+path+'.json?auth='+encodeURIComponent(session.token)}
function merge(board,uid,legacy,scores,nova){
 const memory=board.startsWith('simon'),names=new Map(),byUid=new Map(),nameKey=x=>String(x.name).trim().toLowerCase(),better=(a,b)=>memory?a.score>b.score:a.score<b.score;
 const serverTime=x=>{const t=x?.['.priority'];return typeof t==='number'&&Number.isFinite(t)&&t>=1577836800000&&t<=Date.now()+86400000?t:0};
 for(const [source,records] of [['legacy',legacy],['nova',nova],['scores',scores]])for(const [id,x] of Object.entries(records||{})){
  const raw=Number(x?.score);if(!Number.isFinite(raw)||raw<=0||(memory&&source==='nova'))continue;
  const score=memory||source==='nova'?raw:Math.round(raw*10000)/1000;
  const row={name:x.username||'Jugador',score,country:x.country||'ZZ',own:source!=='legacy'&&id===uid,id:source+':'+id,tier:source==='scores'?2:source==='nova'?1:0,updated:source==='scores'?serverTime(x):0};
  if(source==='legacy'){const key=nameKey(row),prior=names.get(key);if(!prior||better(row,prior))names.set(key,row)}
  else byUid.set(id,row);
 }
 // Store each player's own authenticated record; display exactly one row by
 // case-insensitive alias, selecting the newest server-stamped score (even if
 // slower). Never erase another UID's data or the immutable historical records.
 // Pre-migration entries have no timestamp; show a player's own existing entry
 // in their view rather than incorrectly hiding it behind a faster namesake.
 function newer(a,b){if(a.tier!==b.tier)return a.tier>b.tier;if(a.updated!==b.updated)return a.updated>b.updated;if(!a.updated&&a.own!==b.own)return a.own;if(a.updated)return a.id>b.id;return better(a,b)||(a.score===b.score&&a.id>b.id)}
 const ownRaw=byUid.get(uid),ownRecord=ownRaw?{name:ownRaw.name,score:ownRaw.score,country:ownRaw.country,updated:ownRaw.updated}:null;
 for(const x of byUid.values()){const key=nameKey(x),prior=names.get(key);if(!prior||newer(x,prior))names.set(key,x)}
 const all=[...names.values()];all.sort((a,b)=>(memory?b.score-a.score:a.score-b.score)||a.id.localeCompare(b.id));
 let rank=0,previous,own=null;
 for(let i=0;i<all.length;i++){const x=all[i];if(i===0||x.score!==previous)rank=i+1;x.rank=rank;previous=x.score;delete x.id;delete x.tier;delete x.updated;if(x.own)own=x}
 const index=all.findIndex(x=>x.own);
 return {ok:true,scores:all,around:index<0?all.slice(0,17):all.slice(Math.max(0,index-8),index+9),total:all.length,own,ownRecord}
}
async function rows(board,alias,session){if(!boards.has(board))throw Error('board');const s=session||await auth(alias);let [l,c,n]=await Promise.all(['legacy','scores','nova'].map(p=>request(url(p+'/'+board,s)+(p==='scores'?'&format=export':''))));return merge(board,s.uid,l,c,n)}
async function save(board,alias,value){if(!boards.has(board))throw Error('board');let name=String(alias).replace(/[^A-Za-z0-9]/g,'').slice(0,20)||'Jugador';let score=Number(value);const memory=board.startsWith('simon');if(!Number.isFinite(score)||score<=0||score>(memory?100000000:36000000))throw Error('score');const s=await auth(name),path=url('scores/'+board+'/'+s.uid,s);const old=await request(path);if(old?.username)name=old.username;let country=(navigator.language.match(/-([A-Z]{2})(?:-|$)/i)||[])[1]?.toUpperCase()||'ZZ';
 // Firebase's supported priority metadata stores the server's receipt time
 // atomically with the score, with no change to the protected record fields
 // or owner-only security rules.
 await request(path,'PUT',{username:name,score:memory?score:score/10,country,'.priority':{'.sv':'timestamp'}});
 const result=await rows(board,alias,s);if(!result.ownRecord||Math.abs(result.ownRecord.score-score)>.01)throw Error('La marca aún no se refleja en la clasificación');return {...result,savedScore:score}
}
function enqueue(id,job){chain=chain.catch(()=>{}).then(async()=>{let resp;try{resp=await job()}catch{resp={ok:false}}window.novaOnlineResponse?.(id,resp)})}
window.NativeNova={onlineRankFor(board,alias,id){enqueue(id,()=>rows(board,alias))},onlineRank(board,id){let alias;try{alias=JSON.parse(localStorage.getItem('nova:alias')||'""')}catch{}enqueue(id,()=>rows(board,alias))},onlineSave(board,alias,score,id){enqueue(id,()=>save(board,alias,score))},classic(){try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});window.novaResume?.()}catch{}}};
})();
