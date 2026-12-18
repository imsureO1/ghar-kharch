/* ================= storage: on the phone first, then the family server =================
   Every entry is written to the phone at once — so the app works with no internet at all — and put in an outbox. When the server
   is set up, you are signed in and the admin has let you in, the outbox goes up in the background and the other phones' entries
   come down (and arrive live while the app is open). A deleted entry is kept as a marked row so the delete can travel too. */
const ALL=new Map();                                   // id → the row as kept on this phone (deleted ones included)
let OUT=new Set(ls.get('gk_out',[])),cfgDirty=!!ls.get('gk_cfgdirty',false),mergeT=0;
(ls.get('gk_rows',[])||[]).forEach(r=>{if(r&&r.id)ALL.set(r.id,r)});
function saveNow(){const a=ls.set('gk_rows',[...ALL.values()]),b=ls.set('gk_out',[...OUT]);return a&&b}
function saveSoon(){clearTimeout(mergeT);mergeT=setTimeout(saveNow,250)}
const norm=(id,o)=>{let c=String(o.cat||'other');if(c==='tMummy')c='t:mummy';if(c==='tDidi')c='t:didi';
  return{id,amt:+o.amt||0,cat:c,who:memId(o.who),by:memId(o.by),mode:String(o.mode||''),d:String(o.d||''),note:String(o.note||''),text:String(o.text||''),ts:+o.ts||0}};
function refreshRows(){rows=[...ALL.values()].filter(r=>!r.del).map(r=>norm(r.id,r));TOT=null;tollFix()}
/* FASTag, toll and parking now have their own category (Travel › Toll & FASTag): entries the app had put under Vehicle move
   there by themselves — unless someone moved them back by hand (then the learned words keep them in Vehicle) */
let tollT=0;
function tollFix(){clearTimeout(tollT);tollT=setTimeout(()=>{try{
  const L=[...ALL.values()].filter(r=>!r.del&&r.cat==='vehicle'&&classify([r.text,r.note].filter(Boolean).join(' ')).cat==='toll');if(!L.length)return;
  L.forEach(r=>{ALL.set(r.id,{...r,cat:'toll',v:(r.v||0)+1});OUT.add(r.id)});saveNow();loadLocal();SYNC.soon()}catch(e){}},1500)}
function loadLocal(){refreshRows();render();drawArc();drawSet()}
function redraw(){refreshRows();render();drawArc();drawSet();if(openS&&openS.id==='rep')calcRep(false)}
async function put(id,o){const prev=ALL.get(id);
  const r={id,amt:+o.amt||0,cat:String(o.cat||'other'),who:String(o.who||''),by:String(o.by||''),mode:String(o.mode||''),d:String(o.d||''),note:String(o.note||''),text:String(o.text||''),ts:+o.ts||Date.now(),del:0,v:((prev&&prev.v)||0)+1,up:prev&&prev.up||''};
  ALL.set(id,r);OUT.add(id);
  if(!saveNow()){if(prev)ALL.set(id,prev);else ALL.delete(id);OUT.delete(id);saveNow();throw{code:'quota_exceeded'}}
  loadLocal();SYNC.soon()}
async function drop(id){const prev=ALL.get(id);if(!prev)return;ALL.set(id,{...prev,del:1,v:(prev.v||0)+1});OUT.add(id);saveNow();loadLocal();SYNC.soon()}
/* the family's settings (people, PINs, own categories, learned words) travel the same way */
function saveCfg(){learnIdx();ls.set('hx_cfg',cfg);cfgDirty=true;ls.set('gk_cfgdirty',true);render();drawSet();SYNC.soon()}
const okC=c=>/^#[0-9a-f]{3,8}$/i.test(c)?c:'#8e8e93';
function applyCfg(v){if(!v||!Array.isArray(v.members)||!v.members.length)return false;
  cfg={members:v.members.slice(0,30).map(m=>({id:String(m.id).slice(0,40),n:String(m.n||m.id).slice(0,30),c:okC(m.c),pin:String(m.pin||'').replace(/\D/g,'').slice(0,4)})),
    cats:Array.isArray(v.cats)?v.cats.slice(0,80).map(c=>({k:String(c.k).slice(0,40),n:String(c.n).slice(0,30),c:okC(c.c)})):[],
    learn:(()=>{const L={},s=v.learn&&typeof v.learn==='object'?v.learn:{};Object.keys(s).slice(0,400).forEach(k=>{const x=s[k];if(x&&typeof x.c==='string')L[String(k).slice(0,40)]={c:x.c.slice(0,40),w:String(x.w||k).slice(0,40)}});return L})()};
  learnIdx();ls.set('hx_cfg',cfg);render();drawSet();if(openS&&openS.id==='pick'&&!pinFor)drawPick();return true}

const toRemote=r=>({id:r.id,amt:+r.amt||0,cat:r.cat||'other',d:/^\d{4}-\d\d-\d\d$/.test(r.d)?r.d:null,mode:r.mode||null,note:r.note||null,text:r.text||null,who:r.who||null,by_person:r.by||null,ts:r.ts||null,deleted:!!r.del});
const fromRemote=x=>({id:String(x.id),amt:+x.amt||0,cat:String(x.cat||'other'),who:x.who||'',by:x.by_person||'',mode:x.mode||'',d:x.d?String(x.d).slice(0,10):'',note:x.note||'',text:x.text||'',ts:+x.ts||0,del:x.deleted?1:0,v:0,up:String(x.updated_at||'')});

/* the sync: outbox up, news down — whenever something changes, the internet comes back or the app is opened again */
const SYNC=(()=>{
  const st={state:'',at:ls.get('gk_synced_at',0),err:'',busy:false,first:false};
  let timer=0,again=false,fails=0;
  const can=()=>ACCT.ok();
  function soon(ms){clearTimeout(timer);if(can())timer=setTimeout(run,ms==null?600:ms)}
  function merge(list){let ch=0,mx=ls.get('gk_last','');
    list.forEach(x=>{if(!x||x.id==null)return;const up=String(x.updated_at||'');if(up>mx)mx=up;const id=String(x.id);
      if(OUT.has(id))return;                       // this phone's own newer change is still on its way up: it wins
      const cur=ALL.get(id);if(cur&&cur.up&&cur.up===up)return;ALL.set(id,fromRemote(x));ch++});
    if(mx)ls.set('gk_last',mx);if(ch){saveSoon();redraw()}return ch}
  async function pushRows(){for(let guard=0;OUT.size&&guard<50;guard++){
      const ids=[...OUT].slice(0,400),sent=ids.map(id=>ALL.get(id)).filter(Boolean),vs=new Map(sent.map(r=>[r.id,r.v]));
      if(!sent.length){ids.forEach(id=>OUT.delete(id));continue}
      await API.push(sent.map(toRemote));
      let done=0;ids.forEach(id=>{const r=ALL.get(id);if(!r||r.v===vs.get(id)){OUT.delete(id);done++}});saveNow();if(!done)break}}
  async function pullRows(){const last=ls.get('gk_last','');const since=last?new Date(Date.parse(last)-120000).toISOString():'';merge(await API.pull(since))}
  async function syncCfg(){if(cfgDirty){await API.putCfg(JSON.parse(JSON.stringify(cfg)));cfgDirty=false;ls.set('gk_cfgdirty',false);return}
    const x=await API.getCfg();if(!x){await API.putCfg(JSON.parse(JSON.stringify(cfg)));return}   // a new family: this phone's people become everyone's
    if(!cfgDirty)applyCfg(x.data)}
  async function run(){clearTimeout(timer);if(!can())return;if(st.busy){again=true;return}
    if(navigator.onLine===false){st.state='offline';drawSync();return}
    st.busy=true;st.state='syncing';drawSync();
    try{await API.init();await pushRows();await pullRows();await syncCfg();
      st.at=Date.now();ls.set('gk_synced_at',st.at);st.state='synced';st.err='';fails=0;API.live()}
    catch(e){st.err=errText(e);st.state=isNet(e)?'offline':'error';fails++;
      if(String(e&&e.code)==='42501')ACCT_FLOW.check(false);               // maybe this account was removed from the family
      timer=setTimeout(run,Math.min(300000,15000*Math.pow(2,Math.min(4,fails-1))))}
    finally{st.busy=false;drawSync();if(again){again=false;soon(150)}}}
  /* a fresh start for a phone that was just let in: the family's settings win over this phone's defaults */
  function joined(){cfgDirty=false;ls.set('gk_cfgdirty',false);ls.set('gk_last','');soon(50)}
  function full(){ls.set('gk_last','');soon(0)}
  API.cb('row',x=>{merge([x])});
  API.cb('cfg',x=>{if(!cfgDirty)applyCfg(x.data)});
  API.cb('up',()=>soon(300));                                              // live link (re)connected: catch up on anything missed
  addEventListener('online',()=>soon(800));
  addEventListener('offline',()=>{st.state='offline';drawSync()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)soon(400)});
  setInterval(()=>{if(!document.hidden&&can()&&Date.now()-st.at>5*6e4)soon(0)},6e4);
  function label(){if(!API.on())return'This phone only';if(!ACCT.u)return'Not signed in — entries stay on this phone';
    const m=ACCT.m;if(!m)return'Signed in · waiting to join the family';if(m.status==='pending')return'Waiting for the admin to accept';if(m.status!=='approved')return'Not part of the family — entries stay on this phone';
    const n=OUT.size+(cfgDirty?1:0),w=n?' · '+n+(n===1?' change':' changes')+' waiting':'';
    if(st.state==='syncing')return'Syncing…';if(st.state==='offline')return'Offline'+(w||' · all saved on this phone');if(st.state==='error')return'Sync problem: '+st.err;
    if(!st.at)return'Not synced yet'+w;return'Synced '+ago(st.at)+w}
  return{st,soon,run,joined,full,label,pending:()=>OUT.size}
})();
function ago(t){const s=Math.max(0,(Date.now()-t)/1000);if(s<45)return'just now';if(s<3600)return Math.round(s/60)+' min ago';if(s<86400)return Math.round(s/3600)+' h ago';return nice(iso(new Date(t)))}
function drawSync(){const e=$('sSync');if(e)e.textContent=SYNC.label()}
