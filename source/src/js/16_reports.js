/* ================= reports ================= */
const fyStart=d=>new Date(d.getMonth()>=3?d.getFullYear():d.getFullYear()-1,3,1);
const PRE=[
 ['This month',()=>[new Date(T0.getFullYear(),T0.getMonth(),1),T0]],
 ['Last month',()=>[new Date(T0.getFullYear(),T0.getMonth()-1,1),new Date(T0.getFullYear(),T0.getMonth(),0)]],
 ['Last 3 months',()=>[new Date(T0.getFullYear(),T0.getMonth()-2,1),T0]],
 ['This FY',()=>[fyStart(T0),T0]],
 ['Last FY',()=>{const s=fyStart(T0);return[new Date(s.getFullYear()-1,3,1),addD(s,-1)]}],
 ['This year',()=>[new Date(T0.getFullYear(),0,1),T0]],
 ['All time',()=>{const f=rows.reduce((a,r)=>r.d&&r.d<a?r.d:a,iso(T0));return[fromIso(f),T0]}]];
let rp={pre:0,who:null,sel:-1};
function openRepRange(a,b,who,el){rp.pre=-1;rp.who=who||null;$('rF').value=a;$('rT').value=b;openSheet('rep',el);setTimeout(()=>calcRep(true),120)}
function openRep(el){applyPre(rp.pre>=0?rp.pre:0);openSheet('rep',el);setTimeout(()=>calcRep(true),120)}
function applyPre(i){rp.pre=i;const [a,b]=PRE[i][1]();$('rF').value=iso(a);$('rT').value=iso(b)}
function drawRepCtl(){$('rPre').innerHTML=PRE.map((p,i)=>`<button class="${i===rp.pre?'on':''}" data-i="${i}">${p[0]}</button>`).join('')+`<button class="${rp.pre<0?'on':''}" data-i="-1">Custom</button>`;
  $('rW').innerHTML=[{id:null,n:'Everyone'},...M()].map(m=>`<button class="${rp.who===m.id?'on':''}" data-w="${esc(m.id||'')}">${esc(m.n)}</button>`).join('')}
$('rPre').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const i=+b.dataset.i;if(i>=0)applyPre(i);else{rp.pre=-1}calcRep(true);if(i<0)$('rF').focus()};
$('rW').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;rp.who=b.dataset.w||null;calcRep(true)};
$('rF').onchange=$('rT').onchange=()=>{rp.pre=-1;calcRep(true)};
function repData(){let a=$('rF').value||iso(T0),b=$('rT').value||iso(T0);if(a>b)[a,b]=[b,a];
  const R=rows.filter(r=>r.d>=a&&r.d<=b);const S=R.filter(r=>!isT(r)&&(!rp.who||r.who===rp.who));
  const T=R.filter(r=>isT(r)&&(!rp.who||r.who===rp.who||cat(r.cat).t===rp.who));return{a,b,R,S,T}}
function rlist(el,pairs,total,colorOf,nameOf,iconOf){el.innerHTML=pairs.length?pairs.map(([k,v])=>`<div class="r1"><span>${iconOf?`<i class="ri" style="background:${colorOf(k)}">${svgI(iconOf(k),13)}</i>`:''}${esc(nameOf(k))}</span><div class="mb"><i style="width:${(v/pairs[0][1]*100).toFixed(1)}%;background:${colorOf(k)}"></i></div><b>${inr(v)}</b><em>${total?Math.round(v/total*100):0}%</em></div>`).join(''):'<div class="empty" style="padding:16px">Nothing in this range</div>';
  if(!RM)el.querySelectorAll('.mb i').forEach((x,i)=>x.animate([{transform:'scaleX(0)'},{transform:'scaleX(1.04)',offset:.7},{transform:'scaleX(1)'}],{duration:700,delay:60*i,easing:'ease-out',fill:'backwards'}))}
function calcRep(anim){drawRepCtl();const {a,b,S,T}=repData();const tot=S.reduce((x,r)=>x+r.amt,0);countRep(tot);
  const days=Math.round((fromIso(b)-fromIso(a))/864e5)+1;
  $('rLbl').textContent=(rp.who?mName(rp.who)+' · ':'')+nice(a)+' → '+nice(b);
  $('rSub').textContent=S.length+(S.length===1?' expense':' expenses')+(T.length?' · '+inr(T.reduce((x,r)=>x+r.amt,0))+' handed over (not counted)':'');
  const big=S.reduce((m,r)=>r.amt>(m?m.amt:0)?r:m,null);
  const byM={};S.forEach(r=>{const k=r.d.slice(0,7);byM[k]=(byM[k]||0)+r.amt});
  $('rKp').innerHTML=`<div><small>Per day</small><b>${inr(tot/Math.max(1,days))}</b></div><div><small>${days>62?'Per month':'Days'}</small><b>${days>62?inr(tot/Math.max(1,Object.keys(byM).length||1)):days}</b></div><div><small>Biggest</small><b>${big?inr(big.amt):'—'}</b></div>`;
  // bars: by day if <=62 days else by month
  const buckets=[];if(days<=62){for(let i=0;i<days;i++){const d=iso(addD(fromIso(a),i));buckets.push({k:d,l:String(fromIso(d).getDate()),full:nice(d),v:0})}}
  else{let d=new Date(fromIso(a).getFullYear(),fromIso(a).getMonth(),1);const end=fromIso(b);while(d<=end){const k=d.getFullYear()+'-'+p2(d.getMonth()+1);buckets.push({k,l:MS[d.getMonth()],full:ML[d.getMonth()]+' '+d.getFullYear(),v:0});d=new Date(d.getFullYear(),d.getMonth()+1,1)}}
  const idx={};buckets.forEach((x,i)=>idx[x.k]=i);S.forEach(r=>{const k=days<=62?r.d:r.d.slice(0,7);if(k in idx)buckets[idx[k]].v+=r.amt});
  const mx=Math.max(1,...buckets.map(x=>x.v));rp.buckets=buckets;rp.sel=-1;
  $('rBars').innerHTML=buckets.map((x,i)=>`<button data-b="${i}" aria-label="${esc(x.full)}"><i style="height:${Math.max(1.5,x.v/mx*100).toFixed(1)}%;opacity:${x.v?1:.35}"></i></button>`).join('');
  $('rBarx').innerHTML=buckets.length?`<span>${esc(buckets[0].l)}</span><span>${esc(buckets[Math.floor(buckets.length/2)].l)}</span><span>${esc(buckets[buckets.length-1].l)}</span>`:'';
  $('rTip').textContent='Tap a bar to see its total';
  if(anim&&!RM)$('rBars').querySelectorAll('i').forEach((x,i)=>x.animate([{transform:'scaleY(0)'},{transform:'scaleY(1.08)',offset:.7},{transform:'scaleY(1)'}],{duration:650,delay:Math.min(500,i*(400/buckets.length)),easing:'ease-out',fill:'backwards'}));
  const byC={},byP={},byMo={};S.forEach(r=>{byC[r.cat]=(byC[r.cat]||0)+r.amt;byP[r.who]=(byP[r.who]||0)+r.amt;byMo[r.mode||'—']=(byMo[r.mode||'—']||0)+r.amt});
  const srt=o=>Object.entries(o).sort((x,y)=>y[1]-x[1]);
  drawGroups(S,tot);   // by group: tap one and it grows into its categories, items and kinds
  rlist($('rPpl'),srt(byP),tot,k=>mColor(k),k=>mName(k));
  const MC={Cash:'#30d158',UPI:'#0a84ff',Card:'#bf5af2',Bank:'#ff9f0a'};rlist($('rMode'),srt(byMo),tot,k=>MC[k]||'#8e8e93',k=>k);
  const top=[...S].sort((x,y)=>y.amt-x.amt).slice(0,5);
  $('rTop').innerHTML=top.length?top.map(r=>{const c=cat(r.cat);return `<div class="row"><div class="rc">${icoBox(c)}<div class="mid"><b>${esc(c.n)}</b><span>${esc(nice(r.d)+' · '+mName(r.who)+(r.note?' · '+r.note:''))}</span></div><span class="amt">${inr(r.amt)}</span></div></div>`}).join(''):'<div class="empty" style="padding:16px">Nothing in this range</div>';
  rp.summary={a,b,tot,S,byC:srt(byC),byP:srt(byP),byMo:srt(byMo)}}
$('rBars').onclick=e=>{const b=e.target.closest('[data-b]');if(!b)return;const i=+b.dataset.b,x=rp.buckets[i];
  $('rBars').querySelectorAll('button').forEach((y,j)=>y.classList.toggle('sel',j===i));$('rTip').textContent=x.full+' — '+inr(x.v);jelly(b.firstElementChild,1)};
const csvCell=v=>{const s=String(v??'');return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function csv(list){return['Date,Category,Amount,Paid by,Payment,Note,Written by,What was said',...[...list].sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:x.ts-y.ts).map(r=>[r.d,cat(r.cat).n,r.amt,mName(r.who),r.mode,r.note,mName(r.by),r.text].map(csvCell).join(','))].join('\n')}
/* a file out of the app: the iPhone's share sheet (Save to Files, WhatsApp, Mail…) where it exists, else a normal download */
async function download(name,data,btn){
  const file=new File(['\ufeff'+data],name,{type:'text/csv'});      // the mark at the start lets Excel read हिंदी correctly
  if(navigator.canShare&&navigator.share){try{if(navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});return}}catch(e){if(e&&e.name==='AbortError')return}}
  try{const u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),8000);toast('File ready',name,false);return}catch(e){}
  try{await navigator.clipboard.writeText(data);toast('Copied as CSV','Paste it into Sheets or Excel',false)}catch(e){toast('Download not available here','',false)}}
/* bring entries in from a CSV (for example everything downloaded from the old Claude version of this app) */
function parseCsv(t){const out=[];let row=[],cell='',q=false;t=String(t).replace(/^\ufeff/,'');
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}
    else if(ch==='"')q=true;else if(ch===','){row.push(cell);cell=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(cell);cell='';if(row.some(x=>x!==''))out.push(row);row=[]}else cell+=ch}
  row.push(cell);if(row.some(x=>x!==''))out.push(row);return out}
function importCsv(text){const R=parseCsv(text);if(R.length<2)return{added:0,skipped:0,bad:0};
  const H=R[0].map(h=>h.trim().toLowerCase()),ix=(...ns)=>{for(const n of ns){const i=H.indexOf(n);if(i>=0)return i}return -1};
  const iD=ix('date'),iC=ix('category'),iA=ix('amount'),iW=ix('paid by','who'),iM=ix('payment','mode'),iN=ix('note'),iB=ix('written by','by'),iT=ix('what was said','text');
  if(iD<0||iA<0)return{added:0,skipped:0,bad:R.length-1,err:'The file needs at least Date and Amount columns'};
  const byName=n=>{n=String(n||'').trim();if(!n)return'';const m=M().find(m=>m.n.toLowerCase()===n.toLowerCase()||m.id===n.toLowerCase());return m?m.id:n.toLowerCase().replace(/[^a-z0-9]+/g,'')||n};
  const catOf=n=>{n=String(n||'').trim();const g=/^given to (.+)$/i.exec(n);if(g)return't:'+byName(g[1]);const c=cats().find(c=>c.n.toLowerCase()===n.toLowerCase());return c?c.k:OLDN[n.toLowerCase()]||(n&&classify(n).cat)||'other'};
  const seen=new Set(rows.map(r=>[r.d,r.amt,r.who,r.text,r.note].join('|')));let added=0,skipped=0,bad=0,k=0;
  R.slice(1).forEach(c=>{const d=String(c[iD]||'').trim(),amt=parseFloat(String(c[iA]||'').replace(/[₹,\s]/g,''));
    if(!/^\d{4}-\d\d-\d\d$/.test(d)||!(amt>0)){bad++;return}
    const o={amt,cat:iC>=0?catOf(c[iC]):'other',who:iW>=0?byName(c[iW]):(me||''),by:iB>=0?byName(c[iB]):(me||''),mode:iM>=0?String(c[iM]||'').trim():'',d,note:iN>=0?String(c[iN]||'').trim().slice(0,80):'',text:iT>=0?String(c[iT]||'').trim().slice(0,140):'',ts:Date.now()+k};
    const key=[o.d,o.amt,o.who,o.text,o.note].join('|');if(seen.has(key)){skipped++;return}seen.add(key);
    const id='i'+Date.now().toString(36)+(k++).toString(36)+Math.random().toString(36).slice(2,5);
    ALL.set(id,{id,...o,del:0,v:1,up:''});OUT.add(id);added++});
  if(added){if(!saveNow())return{added:0,skipped,bad,err:'Storage is full'};loadLocal();SYNC.soon()}
  return{added,skipped,bad}}
$('rCsv').onclick=e=>{const {a,b,R}=repData();const L=R.filter(r=>!rp.who||r.who===rp.who||cat(r.cat).t===rp.who);download(`home-expenses_${a}_to_${b}.csv`,csv(L),e.currentTarget)};
/* the summary as a WhatsApp message: the title and total in bold, a line per category, then who paid */
function waText(head,S){const tot=S.reduce((x,r)=>x+r.amt,0),byC={},byP={};S.forEach(r=>{byC[r.cat]=(byC[r.cat]||0)+r.amt;byP[r.who]=(byP[r.who]||0)+r.amt});
  const srt=o=>Object.entries(o).sort((x,y)=>y[1]-x[1]),L=[`*घर का खर्च* · ${head}`,`*${inr(tot)}* · ${S.length} ${S.length===1?'expense':'expenses'}`];
  if(S.length){L.push('',...srt(byC).map(([k,v])=>`${cat(k).n} — ${inr(v)}`));const P=srt(byP).filter(([k])=>k&&k!=='undefined');
    if(P.length)L.push('',P.map(([k,v])=>`${mName(k)} ${inr(v)}`).join(' · '))}
  return L.join('\n')}
/* out through the iPhone's share sheet (WhatsApp is in it); where there is none, onto the clipboard */
async function shareText(t){
  if(navigator.share){try{await navigator.share({text:t});return}catch(e){if(e&&e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(t);toast('Copied','Paste it in WhatsApp',false)}catch(e){toast('Couldn’t share from here','',false)}}
/* what is on the screen right now — the day (or week, month, year) under the dial, for everyone or the person whose page it is */
function shareNow(){const i=Math.round(pos),{s,e}=period(level,i),a=iso(s),b=iso(e),[eb,tt]=heading();
  const S=rows.filter(r=>r.d>=a&&r.d<b&&!isT(r)&&(!filt||r.who===filt));
  shareText(waText((filt?mName(filt)+' · ':'')+(eb&&eb!==tt?eb+', ':'')+tt,S))}
$('rCopy').onclick=()=>{const s=rp.summary;if(!s)return;shareText(waText((rp.who?mName(rp.who)+' · ':'')+nice(s.a)+' – '+nice(s.b),s.S))};



