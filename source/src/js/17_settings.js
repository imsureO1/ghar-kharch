/* ================= settings ================= */
const tgl=(id,v)=>{const b=$(id);if(!b)return;b.classList.toggle('on',!!v);b.setAttribute('aria-checked',v?'true':'false')};
const STANDALONE=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
let updReady=false;
function drawSet(){const es=$('eStat');if(es)es.textContent=Earth.status();
  const cm=mem(me);$('sWho').textContent=(cm?cm.n:'Choose')+' ›';
  $('sMode').innerHTML=MODES.map(m=>`<option ${m.n===mode?'selected':''}>${m.n}</option>`).join('');
  $('sLang').value=ls.get('gk_lang','en-IN');
  $('sMem').innerHTML=M().map(m=>`<div class="mem" data-m="${esc(m.id)}"><span class="dot" style="background:${m.c}">${esc(m.n[0]||'?')}</span><input value="${esc(m.n)}" data-f="n" maxlength="20" aria-label="Name"><input class="pin" value="${esc(m.pin||'')}" data-f="pin" inputmode="numeric" maxlength="4" placeholder="PIN" aria-label="PIN"><button class="rm" data-rm="${esc(m.id)}" aria-label="Remove">−</button></div>`).join('');
  $('sCat').innerHTML=cfg.cats.length?cfg.cats.map(c=>`<button type="button" data-rc="${esc(c.k)}"><i class="sw" style="background:${c.c};display:inline-block;margin-right:6px"></i>${esc(c.n)}<span class="cx">✕</span></button>`).join(''):'<span style="color:var(--mute);font-size:14px;padding:4px">26 categories are built in (milk, sabzi, petrol, bijli, kiraya, EMI, puja, gifts…). Add your own here if something is missing.</span>';
  const L=cfg.learn||{},lk=Object.keys(L);
  $('sLearn').innerHTML=lk.length?lk.map(k=>{const c=cat(L[k].c);return `<button type="button" class="ich" data-lw="${esc(k)}" style="--c:${c.c}"><i>${svgI(c.i||'tag',15)}</i>${esc(L[k].w)} → ${esc(c.n)}<span class="cx">✕</span></button>`}).join(''):'<span style="color:var(--mute);font-size:14px;padding:4px">Nothing yet. Tap any entry, change its category, and its words are learned.</span>';
  $('sCount').textContent=rows.length.toLocaleString('en-IN');const f=rows.reduce((a,r)=>r.d&&(!a||r.d<a)?r.d:a,'');$('sSince').textContent=f?nice(f):'—';
  drawSync();
  ACCT_FLOW.drawAcctSet();ACCT_FLOW.drawFam();
  try{$('sScr').textContent=VH.probe()}catch(_){}
  tgl('sSpin',TURN.on);tgl('sTilt',TURN.tilt);$('sTilt').closest('.fl').style.opacity=TURN.on?'':'.45';
  tgl('sIntro',ls.get('gk_intro',true));tgl('sLive',LIVE.st.on);tgl('sLiveHd',LIVE.st.hd);tgl('sSun',ls.get('gk_sun',true));tgl('sHi',!ls.get('hx_no8k',false));
  $('sLiveHd').closest('.fl').style.opacity=LIVE.st.on?'':'.45';
  $('sLiveSt').textContent=LIVE.label();
  $('sVer').textContent=APPV;
  $('sOff').textContent=navigator.serviceWorker&&navigator.serviceWorker.controller?'Yes ✓':'—';
  $('sUpdRow').hidden=!updReady;
  $('sInst').hidden=STANDALONE();
  if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>{$('sSpace').textContent=e&&e.usage?(e.usage/1048576).toFixed(e.usage>1e8?0:1)+' MB':'—'}).catch(()=>{});
  $('sSrvW').hidden=SERVER.baked&&!MOCK;
  if(!SERVER.baked){const l=ls.get('gk_server',null)||{};if(document.activeElement!==$('sUrl'))$('sUrl').value=l.url||'';if(document.activeElement!==$('sKey'))$('sKey').value=l.key||''}
  $('sSrvNote').textContent=SERVER.baked?'Server set in the app (config.js).':SERVER.url?'Connected to '+SERVER.url.replace(/^https?:\/\//,''):'Paste the Project URL and the publishable key from Supabase → Project Settings → API Keys. Both are safe to share.'}
$('sMem').addEventListener('change',e=>{const i=e.target.closest('input');if(!i)return;const m=mem(i.closest('[data-m]').dataset.m);if(!m)return;
  if(i.dataset.f==='n'){const v=i.value.trim();if(v)m.n=v}else{const v=i.value.replace(/\D/g,'');if(v&&v.length!==4){toast('PIN must be 4 digits','',false);i.value=m.pin||'';return}m.pin=v}saveCfg()});
$('sMem').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;
  if(M().length<=1){toast('Keep at least one person','',false);return}
  if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='✕';setTimeout(()=>{b.classList.remove('arm');b.textContent='−'},2500);toast('Tap again to remove','Their old entries stay in reports',false);return}
  cfg.members=M().filter(m=>m.id!==b.dataset.rm);if(me===b.dataset.rm){me=null;ls.set('hx_me',null)}if(filt===b.dataset.rm)filt=null;saveCfg()});
$('sAddM').onclick=()=>{const n=$('sNewM').value.trim();if(!n)return;let id=n.toLowerCase().replace(/[^a-z0-9]+/g,'')||'p';while(mem(id))id+='2';
  cfg.members=[...M(),{id,n,c:PAL[M().length%PAL.length],pin:''}];$('sNewM').value='';saveCfg()};
$('sAddC').onclick=()=>{const n=$('sNewC').value.trim();if(!n)return;if(cats().some(c=>c.n.toLowerCase()===n.toLowerCase())){toast('That category already exists','',false);return}
  cfg.cats=[...cfg.cats,{k:'c'+Date.now().toString(36),n,c:PAL[(cfg.cats.length+3)%PAL.length]}];$('sNewC').value='';saveCfg()};
$('sCat').onclick=e=>{const b=e.target.closest('[data-rc]');if(!b)return;cfg.cats=cfg.cats.filter(c=>c.k!==b.dataset.rc);saveCfg();toast('Category removed','Old entries show as its code until you re-add it',false)};
$('sMode').onchange=()=>{mode=$('sMode').value;ls.set('hx_mode',mode)};
$('sWho').onclick=e=>openPick(e.currentTarget);
$('sCsv').onclick=e=>download(`home-expenses_all_${iso(T0)}.csv`,csv(rows),e.currentTarget);
$('sLang').onchange=()=>{ls.set('gk_lang',$('sLang').value);toast('Voice typing: '+($('sLang').value==='hi-IN'?'हिंदी':'English (India)'),'Tap the mic and speak',false)};
$('sIntro').onclick=()=>{const v=!ls.get('gk_intro',true);ls.set('gk_intro',v);tgl('sIntro',v)};
$('sLive').onclick=()=>{LIVE.set(!LIVE.st.on);drawSet()};
$('sSpin').onclick=()=>{TURN.setOn(!TURN.on);drawSet()};
$('sTilt').onclick=()=>{if(!TURN.on)return;TURN.setTilt(!TURN.tilt);drawSet()};
$('sLiveHd').onclick=()=>{if(!LIVE.st.on)return;LIVE.setHD(!LIVE.st.hd);drawSet()};
$('sSun').onclick=()=>{const v=!ls.get('gk_sun',true);ls.set('gk_sun',v);Earth.sunMode(v);tgl('sSun',v);toast(v?'Real sunlight':'Always daytime over India',v?'Day and night follow this phone’s clock':'The planet stays lit, whatever the time',false)};
$('sHi').onclick=()=>{const off=!ls.get('hx_no8k',false);ls.set('hx_no8k',off);tgl('sHi',!off);toast(off?'8K detail off':'8K detail on','Takes effect the next time you open the app',false)};
$('sSyncNow').onclick=e=>{jelly(e.currentTarget,.6);if(!API.on()){toast('No server set up','Entries are kept on this phone',false);return}
  if(!ACCT.u){ACCT_FLOW.show('email');return}if(!ACCT.ok()){toast('Not in the family yet','Waiting for the admin to accept',false);return}
  if(navigator.onLine===false){toast('Offline','Everything is saved on this phone and will sync later',false);return}
  SYNC.run().then(()=>{drawSet();toast(SYNC.st.state==='synced'?'Synced':'Not synced',SYNC.st.state==='synced'?'Same entries on every phone':SYNC.st.err,false)})};
$('sImp').onclick=()=>$('sFile').click();
$('sFile').onchange=async()=>{const f=$('sFile').files&&$('sFile').files[0];$('sFile').value='';if(!f)return;
  try{const r=importCsv(await f.text());if(r.err&&!r.added){toast('Couldn’t import',r.err,false);return}
    toast(r.added?'Imported '+r.added+(r.added===1?' entry':' entries'):'Nothing new to import',[r.skipped?r.skipped+' already here':'',r.bad?r.bad+' rows skipped':''].filter(Boolean).join(' · '),false)}
  catch(e){toast('Couldn’t read that file','Choose a CSV file',false)}};
$('sUpd').onclick=()=>UPD.restart();
/* Settings › Check now: like Software Update — "Up to date", or it fetches the new version and restarts into it */
$('sChk').onclick=async()=>{const b=$('sChk');if(b.dataset.busy)return;b.dataset.busy=1;b.textContent='Checking…';
  const r=await UPD.check(true);delete b.dataset.busy;
  b.textContent=r.offline?'No internet':r.newer?'Downloading…':'Up to date ✓';if(!r.newer)setTimeout(()=>{b.textContent='Check now'},2600)};
$('sSrvSave').onclick=()=>{const url=$('sUrl').value.trim(),key=$('sKey').value.trim();
  if(url&&!/^https:\/\/[^\s]+$/.test(url)){toast('The URL should start with https://','',false);return}
  ls.set('gk_server',url&&key?{url,key}:null);toast('Saved','Restarting…',false);setTimeout(()=>location.reload(),700)};
$('sResync').onclick=()=>{if(!ACCT.ok()){toast('Not in the family yet','',false);return}SYNC.full();toast('Downloading everything again','',false)};
$('sErase').onclick=async e=>{const b=e.currentTarget;if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Tap again to erase';setTimeout(()=>{if(b.isConnected){b.classList.remove('arm');b.textContent='Erase this phone'}},3500);return}
  const unsynced=SYNC.pending();if(unsynced&&ACCT.ok()&&b.dataset.sure!=='1'){b.dataset.sure='1';toast(unsynced+(unsynced===1?' entry hasn’t':' entries haven’t')+' reached the server yet','Tap Erase again to lose them anyway, or Sync now first',false);return}
  try{await API.signOut()}catch(er){}
  try{Object.keys(localStorage).filter(k=>k.startsWith(LSP)&&(k.slice(LSP.length).startsWith('gk')||k.slice(LSP.length).startsWith('hx_'))).forEach(k=>localStorage.removeItem(k))}catch(er){}
  try{const c=await caches.open('gk-live');await c.delete('live-clouds.jpg')}catch(er){}
  toast('Erased','Starting fresh…',false);setTimeout(()=>location.reload(),800)};
$('sLearn').onclick=e=>{const b=e.target.closest('[data-lw]');if(!b||!cfg.learn)return;delete cfg.learn[b.dataset.lw];saveCfg();toast('Forgotten','That word goes back to the built-in list',false)};
