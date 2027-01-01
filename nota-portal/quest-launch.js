(() => {
  'use strict';
  // Avoid exposing or requesting immersive AR on Android/iOS/non-Quest browsers.
  const isQuest=/OculusBrowser|Meta Quest|Quest [123]|Oculus Quest/i.test(navigator.userAgent||'');
  if(!isQuest||!navigator.xr||!window.isSecureContext)return;
  const c=window.NoteLinkCore,start=document.getElementById('start');
  const text=(es,zh)=>document.documentElement.lang==='zh-TW'?zh:es;
  let busy=false,mod=null,enabled=false;
  const box=document.createElement('div');box.className='quest-entry';box.id='quest-launcher';box.hidden=true;
  const title=document.createElement('strong'),tip=document.createElement('p'),status=document.createElement('p');status.className='quest-status';status.setAttribute('role','status');
  const normal=document.createElement('button');normal.className='secondary';normal.type='button';normal.addEventListener('click',()=>c.begin2D());
  box.append(title,tip,normal,status);start.before(box);
  function update(){if(!enabled)return;title.textContent=text('✦ Realidad mixta · Meta Quest','✦ 混合實境 · Meta Quest');tip.textContent=text('Mira la ficha inferior y gira para buscar las cartas que vuelan a tu alrededor en 360°. Juega desde un punto seguro, sin necesidad de caminar.','看向下方卡片，轉身尋找周圍360°飛行的卡片。不必走動，請在安全的位置遊玩。');normal.textContent=text('Jugar en pantalla (2D)','使用平面模式 (2D)');start.textContent=text('🚀 ¡Despegar en realidad aumentada!','🚀 開始混合實境冒險！')}
  document.getElementById('language').addEventListener('click',()=>queueMicrotask(update));
  navigator.xr.isSessionSupported('immersive-ar').then(supported=>{
    if(!supported)return;enabled=true;box.hidden=false;update();start.disabled=true;status.textContent=text('Preparando el universo musical…','正在準備音樂宇宙…');
    // Start importing before a gesture; requestSession itself must be called within the click.
    import('./quest-ar.js?v=2').then(m=>{mod=m;start.disabled=false;status.textContent='';start.onclick=launch}).catch(()=>{status.textContent=text('El modo AR no ha cargado. Puedes jugar en 2D.','混合實境載入失敗。你仍然可以玩平面模式。');start.disabled=false;start.textContent=text('🚀 ¡Despegar!','🚀 出發！');start.onclick=()=>c.begin2D()});
  }).catch(()=>{});
  async function launch(){if(busy||!mod)return;busy=true;start.disabled=true;status.textContent='';c.unlock();try{
    const settings=c.settings();const sessionPromise=navigator.xr.requestSession('immersive-ar',{optionalFeatures:['local-floor','hand-tracking']});
    const session=await sessionPromise;
    await mod.launch(session,settings,c,()=>{busy=false;start.disabled=false;document.body.classList.remove('quest-active');update()});
    document.body.classList.add('quest-active');
  }catch(e){console.warn('Note-Link immersive AR:',e);busy=false;start.disabled=false;status.textContent=text('No se pudo abrir la realidad aumentada. Reintenta o elige 2D.','無法啟動混合實境。請重試或選擇平面模式。');c.leaveAR()}}
})();
