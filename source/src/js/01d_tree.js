/* ================= the tree: group › category › item › kind =================
   Groups hold categories (an entry keeps its category, as before). Items and kinds are read from what was written —
   "Pepsi 40" is Food › Eating Out › Cold Drinks › Pepsi — so old entries fall into place too, and nothing new is stored. */
const GROUPS=[
  {k:'g_food',n:'Food',c:'#ff9f0a',i:'food',cats:['grocery','veg','milk','food']},
  {k:'g_home',n:'Home',c:'#ac8e68',i:'home',cats:['rent','home','maid']},
  {k:'g_bills',n:'Bills',c:'#ffd60a',i:'power',cats:['power','water','gas','mobile']},
  {k:'g_travel',n:'Travel',c:'#00c7be',i:'travel',cats:['fuel','vehicle','toll','travel']},
  {k:'g_health',n:'Health',c:'#ff375f',i:'med',cats:['med']},
  {k:'g_edu',n:'Education',c:'#5e5ce6',i:'edu',cats:['edu']},
  {k:'g_shop',n:'Shopping',c:'#ff6ec7',i:'shop',cats:['clothes','care','shop']},
  {k:'g_money',n:'Money',c:'#e5b53b',i:'save',cats:['emi','save','insure']},
  {k:'g_gift',n:'Gifts & Puja',c:'#ff2d55',i:'gift',cats:['gift','puja']},
  {k:'g_fun',n:'Fun',c:'#da8fff',i:'fun',cats:['fun']},
  {k:'g_other',n:'Other',c:'#8e8e93',i:'tag',cats:['other']}];
const GROUP_OF={};GROUPS.forEach(g=>g.cats.forEach(c=>GROUP_OF[c]=g.k));
const grp=k=>GROUPS.find(g=>g.k===k)||GROUPS[GROUPS.length-1];
const groupOf=c=>GROUP_OF[c]||'g_other';                                     // the family's own categories sit in Other
const groupCats=g=>g.k==='g_other'?['other',...((cfg&&cfg.cats)||[]).map(c=>c.k)]:g.cats;
/* names a category had before it moved into a group (old CSV files still import) */
const OLDN={'travel & transport':'travel','home & repairs':'home','shopping':'shop','eating out':'food','household help':'maid'};

/* ---- the items, read from ITEM_SRC ---- */
const ITEMS={};
ITEM_SRC.forEach(src=>{let c=null,it=null;
  src.split('\n').forEach(line=>{if(!line.trim())return;
    if(line[0]==='#'){c=line.slice(1).trim();ITEMS[c]=ITEMS[c]||[];it=null;return}
    const eq=line.indexOf('=');if(!c||eq<0)return;
    let n=line.slice(0,eq).trim();const w=line.slice(eq+1).split(',').map(x=>x.trim()).filter(Boolean);
    if(/^\s/.test(line)&&it){it.kinds.push({n,w});return}
    const low=n[0]==='~';if(low)n=n.slice(1);it={n,low,w,kinds:[]};ITEMS[c].push(it)})});

/* ---- per category: an index of its items' words (exact · sounds-alike · phrases · one-typo) ---- */
const IIX={};
for(const c in ITEMS){const X=new Map(),P=new Map(),F=[],PH=[];
  const put=(m,key,v)=>{const a=m.get(key)||[];if(!a.some(e=>e.i===v.i&&e.k===v.k))a.push(v);m.set(key,a)};
  /* a kind's words first: a word written under both the item and one of its kinds names that kind */
  ITEMS[c].forEach((it,i)=>{const seen=new Set();[...it.kinds.map((kd,k)=>[kd.w,k]),[it.w,-1]].forEach(([ws,k])=>ws.forEach(raw=>{
    const t=toks(raw[0]==='~'?raw.slice(1):raw);if(!t.length)return;const v={i,k},key=t.join(' ');if(k<0&&seen.has(key))return;seen.add(key);
    if(t.length>1){PH.push({t,p:t.map(phon),v});return}
    const x=t[0],p=phon(x);put(X,x,v);if(x.length>=4&&p.length>=4)put(P,p,v);if(p.length>=5)F.push([p,v])}))});
  PH.sort((a,b)=>b.t.length-a.t.length);IIX[c]={X,P,F,PH}}

/* which item (and kind) of category c does this text name? null when it names none */
const ITC=new Map();
function itemOf(text,c){const ix=IIX[c];text=String(text||'').trim();if(!ix||!text)return null;
  const key=c+'|'+text;if(ITC.has(key))return ITC.get(key);
  const T=toks(text),P=T.map(phon),taken=T.map(()=>false),hits=[];
  for(const ph of ix.PH){const n=ph.t.length;                                   // longest phrases first; a word is used once
    for(let a=0;a+n<=T.length;a++){let ok=true;
      for(let j=0;j<n;j++){const t=T[a+j];if(taken[a+j]||!(t===ph.t[j]||sing(t)===ph.t[j]||(ph.p[j].length>=3&&P[a+j]===ph.p[j]))){ok=false;break}}
      if(ok){hits.push({pos:a,len:n,i:ph.v.i,k:ph.v.k});for(let j=0;j<n;j++)taken[a+j]=true}}}
  T.forEach((t,a)=>{if(taken[a]||STOP.has(t)||/^\d/.test(t))return;
    const e=ix.X.get(t)||ix.X.get(sing(t))||(t.length>=4&&P[a].length>=4?ix.P.get(P[a]):null);
    if(e){e.forEach(v=>hits.push({pos:a,len:1,i:v.i,k:v.k}));return}
    if(P[a].length>=5){const f=ix.F.find(([p])=>lev1(P[a],p));if(f)hits.push({pos:a,len:.5,i:f[1].i,k:f[1].k})}});
  let r=null;
  if(hits.length){const L=ITEMS[c];let pool=hits.filter(h=>!L[h.i].low);if(!pool.length)pool=hits;
    pool.sort((x,y)=>x.pos-y.pos||y.len-x.len||(y.k>=0)-(x.k>=0));const i=pool[0].i;
    const kh=hits.filter(h=>h.i===i&&h.k>=0).sort((x,y)=>x.pos-y.pos||y.len-x.len)[0];
    r={i,k:kh?kh.k:-1,item:L[i].n,kind:kh?L[i].kinds[kh.k].n:''}}
  if(ITC.size>4000)ITC.clear();ITC.set(key,r);return r}
const rowItem=r=>itemOf([r.note,r.text].filter(Boolean).join(' · '),r.cat);

/* ---- the items' words also help find the category ("Thums Up 40" is Eating Out) — but never take a word
   the main library already gives to another category, nor one two categories' items both use ---- */
(()=>{const owner=new Map(),cand=new Map();
  LIB.forEach(([k,,,,ws])=>ws.split('|').forEach(raw=>{if(!raw)return;const key=toks(raw[0]==='~'?raw.slice(1):raw).join(' ');if(key){const s=owner.get(key)||new Set();s.add(k);owner.set(key,s)}}));
  for(const c in ITEMS)ITEMS[c].forEach(it=>[it.w,...it.kinds.map(k=>k.w)].forEach(ws=>ws.forEach(raw=>{
    const weak=raw[0]==='~',t=toks(weak?raw.slice(1):raw);if(!t.length)return;const key=t.join(' ');
    const e=cand.get(key)||{cats:new Set(),weak:true,t};e.cats.add(c);if(!weak)e.weak=false;cand.set(key,e)})));
  const phonOwn=new Map();WP.forEach((a,p)=>phonOwn.set(p,new Set(a.map(x=>x.c))));
  cand.forEach((e,key)=>{if(e.cats.size!==1||owner.has(key))return;const c=[...e.cats][0],t=e.t;
    if(t.length>1){PHR.push({t,p:t.map(phon),c,w:t.length+.5});return}
    const x=t[0];if(x.length<3||/^\d/.test(x))return;                       // two-letter words count only once the category is known
    const w=e.weak?.45:1,p=phon(x),add=(m,k2)=>{const a=m.get(k2)||[];if(!a.some(q=>q.c===c))a.push({c,w});m.set(k2,a)};
    add(WX,x);
    if(x.length>=4&&p.length>=4){const o=phonOwn.get(p);if(!o||(o.size===1&&o.has(c)))add(WP,p)}
    if(p.length>=7&&!e.weak&&!WF.some(([q])=>q===p))WF.push([p,c])});   // one-typo matching only for long words: short ones collide with everyday words
  PHR.sort((a,b)=>b.t.length-a.t.length)})();
