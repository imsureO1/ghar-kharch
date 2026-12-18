/* ================= boot ================= */
layout();render();initDict();loadLocal();Earth.sunMode(ls.get('gk_sun',true));intro();
afterIntro(async()=>{let shown=false;try{shown=await ACCT_FLOW.boot()}catch(e){}
  if(!shown&&!mem(me))setTimeout(()=>{if(!openS)openPick(null)},500);
  setTimeout(function pk(){if(openS||menuOpen||cube||drag||!mem(me)){setTimeout(pk,1500);return}cubePeek()},1500);
  setTimeout(()=>LIVE.refresh(false),900);
  /* in Safari on an iPhone: once, a nudge to put it on the Home Screen (full screen, works offline) */
  if(IOS_SAFARI()&&!ls.get('gk_insttip',false))setTimeout(()=>{if(openS)return;ls.set('gk_insttip',true);toastAct('Add it to your Home Screen','It opens full-screen and works offline','How',()=>{drawSet();openSheet('set',null);setTimeout(()=>$('sInst').scrollIntoView({behavior:'smooth',block:'center'}),480)},9000)},6000)});
/* ================= the whole screen =================
   An iPhone home-screen app can lose the bottom of its screen once the keyboard has been up (and now and then at launch): the
   page decides the screen is shorter than it is, and a black band sits above the home bar for the rest of the session.
   When that happens the page is made to measure the screen again — the full-screen layer is taken out and put back within
   one frame, so nothing flickers. (A known iOS 17/18 behaviour of installed web apps.) */
const VH=(()=>{const phone=/iPhone/.test(navigator.userAgent)&&(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches);
  /* only when the page sits under the status bar (the translucent style) is the screen's full height the right target */
  const topInset=()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat'))||0;
  let maxVH=innerHeight,useScreen=phone&&topInset()>0,tries=0;
  const portrait=()=>matchMedia('(orientation: portrait)').matches;
  const want=()=>useScreen&&portrait()?Math.max(maxVH,screen.height):maxVH;
  addEventListener('resize',()=>{if(portrait())maxVH=Math.max(maxVH,innerHeight)});
  addEventListener('orientationchange',()=>{maxVH=0;setTimeout(()=>{maxVH=innerHeight},700)});
  const typing=()=>{const a=document.activeElement;return!!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)};
  const flip=el=>{if(!el)return;const sc=[...document.querySelectorAll('.scroller')].map(x=>[x,x.scrollTop]);
    el.style.display='none';void el.offsetHeight;el.style.display='';sc.forEach(([x,t])=>{x.scrollTop=t})};
  function heal(){if(typing()||!portrait())return;const h0=innerHeight;if(want()-h0<=4)return;
    flip($('deck'));
    setTimeout(()=>{if(want()-innerHeight<=4)return;flip($('earthWrap'));
      setTimeout(()=>{if(innerHeight<=h0+4&&++tries>=2)useScreen=false},250)},140)}   // the screen really is that tall here: stop trying
  document.addEventListener('focusout',()=>setTimeout(heal,160),true);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(heal,300)});
  setTimeout(heal,1200);
  /* the page as tall as the screen, whatever height iOS gave it */
  function full(){if(!phone||!portrait())return;const H=screen.height;
    if(H>innerHeight+4){document.documentElement.style.setProperty('--fullh',H+'px');document.documentElement.classList.add('fullh')}}
  full();addEventListener('resize',full);addEventListener('orientationchange',()=>setTimeout(full,700));
  /* for Settings › App: what this phone reports (page height · screen height · the large viewport unit) */
  function probe(){const d=document.createElement('div');d.style.cssText='position:fixed;top:0;height:100lvh;width:1px;visibility:hidden;pointer-events:none';
    document.body.appendChild(d);const l=d.offsetHeight;d.remove();return innerHeight+' · '+screen.height+' · '+l+(phone?' · app':'')}
  return{heal,probe,get gap(){return Math.max(0,want()-innerHeight)}}
})();
/* ================= the watchdog =================
   Once a second (and the moment the screen changes) the app checks itself and puts right whatever has gone out of step:
   · the page's size or the iPhone's safe areas changed without a resize event (iPhones do that) → everything re-measures:
     the dial, the sky, the deck — so nothing is drawn for a screen that is no longer there;
   · the planet view was left half-open (its classes, a frozen camera, a sideways offset) → it is closed properly. */
const WATCH=(()=>{const deck=$('deck');let lw=0,lh=0,ins='',n=0;
  const insets=()=>{const cs=getComputedStyle(document.documentElement);return cs.getPropertyValue('--sat')+'|'+cs.getPropertyValue('--sab')};
  function sizeCheck(){const w=deck.clientWidth,h=deck.clientHeight,i=insets();
    const changed=lw&&(w!==lw||h!==lh||i!==ins);lw=w;lh=h;ins=i;if(changed){n++;dispatchEvent(new Event('resize'))}return changed}
  try{new ResizeObserver(()=>sizeCheck()).observe(deck)}catch(e){}
  if(window.visualViewport)visualViewport.addEventListener('resize',()=>setTimeout(sizeCheck,60));
  function heal(){const b=document.body,S=Earth.S;let k=0;try{liveHeal()}catch(_){}
    if(!EV.on&&!introOn){
      if(b.classList.contains('eon')||b.classList.contains('ezoom')||b.classList.contains('emode')){b.classList.remove('eon','ezoom','emode');k++}
      if(S.evOn){S.evOn=false;k++}
      if(S.fixed){S.ox=0;earthGeom(true);Earth.release();k++}else if(S.ox){S.ox=0;k++}}
    n+=k;return k}
  setInterval(()=>{if(document.hidden)return;sizeCheck();heal()},1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(()=>{sizeCheck();heal()},250)});
  return{sizeCheck,heal,get repairs(){return n}}
})();
/* offline: the app (and its Earth pictures) are kept on the phone by a service worker after the first visit */
let hiddenAt=0;
/* ================= updates =================
   Like an iPhone app that updated overnight: every time the app opens (and whenever you come back to it) it asks the server
   whether there is a newer version. That downloads in the background, and if you are not in the middle of something the app
   simply restarts into it — no opening animation, just a small "Updated" note. Busy? A Reload button waits for you instead.
   iPhones sometimes keep a home-screen app stuck on an old copy; if the normal way hasn't landed in 25 s, the old copy is
   replaced the hard way (the family's entries are never touched — they live in the phone's storage and on the server). */
const UPD=(()=>{
  const ok='serviceWorker' in navigator&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname))&&!/[?&]nosw\b/.test(location.search);
  const had=ok&&!!navigator.serviceWorker.controller;
  let reg=null,lastChk=0,lastTouch=0,hardT=0,force=false,fresh=false;
  try{fresh=sessionStorage.getItem('gk_upd')==='1';sessionStorage.removeItem('gk_upd')}catch(e){}
  addEventListener('pointerdown',()=>{lastTouch=Date.now()},true);addEventListener('keydown',()=>{lastTouch=Date.now()},true);
  const busy=()=>!!(openS||menuOpen||EV.on||drag||cube||cubeRaf||introOn||$('q').value.trim()||Date.now()-lastTouch<2500||
    (document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)));
  function restart(){try{sessionStorage.setItem('gk_upd','1')}catch(e){}location.reload()}
  /* the new version is on the phone: restart into it at the first quiet moment (asked for → at once), else offer it */
  function ready(){if(updReady)return;updReady=true;clearTimeout(hardT);hardT=0;try{drawSet()}catch(e){}
    if(force){restart();return}
    let n=0;const go=()=>{if(!busy()){restart();return}if(++n<14){setTimeout(go,1500);return}
      toastAct('New version ready','Tap Reload to start using it','Reload',restart,9000)};
    afterIntro(()=>setTimeout(go,300))}
  const upTo=(p,ms)=>Promise.race([p,new Promise(ok=>setTimeout(ok,ms))]);   // never wait on the phone's helper for ever
  async function hard(){hardT=0;if(updReady||!navigator.onLine)return;
    try{for(const r of await upTo(navigator.serviceWorker.getRegistrations(),3000)||[])await upTo(r.unregister(),3000)}catch(e){}
    try{for(const k of await caches.keys())if(k.startsWith('gk-app-'))await caches.delete(k)}catch(e){}   // its kept copy goes: the next start comes fresh from the server
    ready()}
  /* ask the server which version is current (never from a cache), and let the offline helper fetch it */
  async function check(manual){lastChk=Date.now();if(manual)force=true;
    let v=null;try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(r.ok)v=(await r.json()).v}catch(e){}
    if(ok)try{reg=reg||await upTo(navigator.serviceWorker.getRegistration(),3000);if(reg)reg.update().catch(()=>{})}catch(e){}   // (not awaited: on some phones it never answers)
    const newer=!!v&&v!==APPV;if(!newer)force=false;
    if(newer&&!updReady){if(!ok)ready();else if(!hardT)hardT=setTimeout(hard,manual?12000:25000)}
    return{v,newer,offline:!v}}
  if(ok){
    navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r;
      if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}).catch(()=>{});   // ask the phone not to clear it when space runs low
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)ready()});
    afterIntro(()=>setTimeout(()=>{if(navigator.onLine)check(false)},1200));
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&navigator.onLine&&Date.now()-lastChk>60e3)check(false)});
  }
  if(fresh)afterIntro(()=>setTimeout(()=>toast('Updated','You’re on the newest version',false),500));
  return{check,restart,busy}
})();
/* coming back to the app: a new day (or a new version) starts fresh; otherwise catch up */
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=Date.now();return}
  const away=hiddenAt?Date.now()-hiddenAt:0;
  if(updReady&&away>20000&&!UPD.busy()){UPD.restart();return}
  if(iso(new Date())!==iso(T0)){location.reload();return}
  if(away>20000)Earth.S.boost=.5});
addEventListener('offline',()=>toast('You’re offline','Keep adding — everything is saved on this phone',false));
addEventListener('online',()=>{if(ACCT.ok()&&SYNC.pending())toast('Back online','Sending this phone’s new entries',false)});
/* test hook (only with ?test in the address) */
if(/[?&]test\b/.test(location.search))window.__t={parse,classify,cubeSet,cubeLand,get intro(){return introOn},sunNow:Earth.sunNow,get cube(){return cube},get cubeRaf(){return cubeRaf},get cubeP(){return cubeP},get openS(){return openS&&openS.id},get menuOpen(){return menuOpen},turn,get pos(){return pos},get level(){return level},get drag(){return drag},get filt(){return filt},setPos,snap,render,drawArc,Earth,AU,
  API,ACCT,ACCT_FLOW,SYNC,LIVE,ALL,OUT,importCsv,parseCsv,put,drop,get rows(){return rows},get cfg(){return cfg},get me(){return me},get stars(){return STARS.length},SKY,closeSheet,openSheet,UPD,APPV,VH,TURN,WATCH,get updReady(){return updReady},get dict(){return dict},set dict(v){dict=v},syncBtn,GROW,itemOf,rowItem,classify,get ed(){return ed}};
/* once the page's own content is in place, the dial measures again (on a short screen it gives way to the typing box) */
setTimeout(layout,350);
