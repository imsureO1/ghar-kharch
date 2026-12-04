/* ================= boot ================= */
layout();render();initDict();loadLocal();Earth.sunMode(ls.get('gk_sun',true));intro();
afterIntro(async()=>{let shown=false;try{shown=await ACCT_FLOW.boot()}catch(e){}
  if(!shown&&!mem(me))setTimeout(()=>{if(!openS)openPick(null)},500);
  setTimeout(function pk(){if(openS||menuOpen||cube||drag||!mem(me)){setTimeout(pk,1500);return}cubePeek()},1500);
  setTimeout(()=>LIVE.refresh(false),900);
  /* in Safari on an iPhone: once, a nudge to put it on the Home Screen (full screen, works offline) */
  if(IOS_SAFARI()&&!ls.get('gk_insttip',false))setTimeout(()=>{if(openS)return;ls.set('gk_insttip',true);toastAct('Add it to your Home Screen','It opens full-screen and works offline','How',()=>{drawSet();openSheet('set',null);setTimeout(()=>$('sInst').scrollIntoView({behavior:'smooth',block:'center'}),480)},9000)},6000)});
/* offline: the app (and its Earth pictures) are kept on the phone by a service worker after the first visit */
let hiddenAt=0;
if('serviceWorker' in navigator&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname))&&!/[?&]nosw\b/.test(location.search)){
  const had=!!navigator.serviceWorker.controller;let chk=Date.now();
  navigator.serviceWorker.register('sw.js').then(reg=>{
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-chk>30*6e4){chk=Date.now();reg.update().catch(()=>{})}});
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});   // ask the phone not to clear it when space runs low
  }).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||updReady)return;updReady=true;drawSet();
    toastAct('New version ready','It loads the next time you open the app','Reload',()=>location.reload(),8000)});
}
/* coming back to the app: a new day (or a new version) starts fresh; otherwise catch up */
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=Date.now();return}
  const away=hiddenAt?Date.now()-hiddenAt:0;
  if(iso(new Date())!==iso(T0)||(updReady&&away>60000)){location.reload();return}
  if(away>20000)Earth.S.boost=.5});
addEventListener('offline',()=>toast('You’re offline','Keep adding — everything is saved on this phone',false));
addEventListener('online',()=>{if(ACCT.ok()&&SYNC.pending())toast('Back online','Sending this phone’s new entries',false)});
/* test hook (only with ?test in the address) */
if(/[?&]test\b/.test(location.search))window.__t={parse,classify,cubeSet,cubeLand,get intro(){return introOn},sunNow:Earth.sunNow,get cube(){return cube},get cubeRaf(){return cubeRaf},get cubeP(){return cubeP},get openS(){return openS&&openS.id},get menuOpen(){return menuOpen},turn,get pos(){return pos},get level(){return level},get drag(){return drag},get filt(){return filt},setPos,snap,render,drawArc,Earth,AU,
  API,ACCT,ACCT_FLOW,SYNC,LIVE,ALL,OUT,importCsv,parseCsv,put,drop,get rows(){return rows},get cfg(){return cfg},get me(){return me},get stars(){return STARS.length},SKY,closeSheet,openSheet};
