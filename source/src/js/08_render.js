/* ================= render: one template for the live page and for the face turning in ================= */
const screens=()=>[null,...M().map(m=>m.id)];
const scrIdx=id=>Math.max(0,screens().indexOf(id||null));
const pColor=id=>id?mColor(id):'#ffffff';
const icoBox=(c,sz)=>`<div class="ic" style="background:${c.c};color:${c.c}"><span style="color:#fff">${svgI(c.i||'tag',sz||19)}</span></div>`;
function rowHTML(r,isNew){const c=cat(r.cat),meta=[mName(r.who),r.mode,r.note].filter(Boolean).join(' · ');
  return `<div class="row${isNew?' new':''}" data-id="${esc(r.id)}"><div class="act2"><button class="ragain" data-again tabindex="-1">${AGAIN}<span>Again</span></button></div><div class="act"><button class="rdel" data-del tabindex="-1">${TRASH}<span>Delete</span></button></div><div class="rc">${icoBox(c)}<div class="mid"><b>${esc(c.n)}</b><span>${esc(meta)}</span></div><span class="amt${c.t?' t':''}">${inr(r.amt)}</span></div></div>`}
/* where the money went, in big tiles: the top categories of this screen and period; tap one to see only those entries */
let catF=null,catOpen=false;
function gridHTML(top,tot,f){if(!top.length)return '';const many=top.length>4,show=!many||catOpen?top:top.slice(0,3);
  let h=show.map(([k,v])=>{const c=cat(k);return `<button type="button" class="ct${f===k?' on':''}" data-ck="${esc(k)}" style="--c:${c.c}"><i class="ci">${svgI(c.i||'tag',21)}</i><b>${inr(v)}</b><span>${esc(c.n.split(' & ')[0])}</span><em>${tot?Math.round(v/tot*100):0}%</em></button>`}).join('');
  if(many)h+=catOpen?`<button type="button" class="ct more" data-more="0"><span>Show less</span></button>`:`<button type="button" class="ct more" data-more="1"><b>+${top.length-3}</b><span>more</span></button>`;
  return h}
/* everything one screen shows for one person (null = everyone) in the period under the dial */
function pageData(pid,cap){
  const i=Math.round(pos),{s,e}=period(level,i),a=iso(s),b=iso(e);
  const inP=rows.filter(r=>r.d>=a&&r.d<b);
  const [eb,tt]=heading();
  const spend=inP.filter(r=>!isT(r)&&(!pid||r.who===pid));
  const shown=inP.filter(r=>!pid||r.who===pid||cat(r.cat).t===pid);
  const tot=spend.reduce((x,r)=>x+r.amt,0);
  const got=pid?inP.filter(r=>cat(r.cat).t===pid).reduce((x,r)=>x+r.amt,0):0;
  const gave=inP.filter(r=>isT(r)&&(!pid||r.who===pid)).reduce((x,r)=>x+r.amt,0);
  const sub=[spend.length+(spend.length===1?' expense':' expenses')];
  if(got)sub.push('received '+inr(got));if(gave)sub.push('handed over '+inr(gave));
  const by={};spend.forEach(r=>by[r.cat]=(by[r.cat]||0)+r.amt);
  const top=Object.entries(by).sort((x,y)=>y[1]-x[1]);
  const by0={};spend.forEach(r=>by0[r.cat]=(by0[r.cat]||0)+r.amt);
  const f=!cap&&catF&&by0[catF]?catF:null;
  const list0=f?shown.filter(r=>r.cat===f):shown;
  const g={};list0.forEach(r=>(g[r.d]=g[r.d]||[]).push(r));
  const ks=Object.keys(g).sort().reverse();let left=cap||1e9;
  const list=ks.length?ks.map(d=>{if(left<=0)return '';const L=g[d].sort((x,y)=>y.ts-x.ts).slice(0,left),dt=fromIso(d);left-=L.length;
      const dl=d===iso(T0)?'Today':d===iso(addD(T0,-1))?'Yesterday':WD[dt.getDay()]+', '+dt.getDate()+' '+MS[dt.getMonth()];
      const st=g[d].filter(r=>!isT(r)).reduce((x,r)=>x+r.amt,0);
      return `<div class="gh"><span>${esc(dl)}</span><span>${inr(st)}</span></div><div class="glass grp">${L.map(r=>rowHTML(r,!cap&&r.id===newId)).join('')}</div>`}).join('')
    :`<div class="gh"></div><div class="glass grp"><div class="empty">${i===0&&level===0&&!pid?'No expenses yet today.<small>Type one above, or tap the mic and say it.</small>':`Nothing ${level===0?'on this day':'in this '+LV[level].toLowerCase()}${pid?' for '+esc(mName(pid)):''}.`}</div></div>`;
  return{pid,grid:gridHTML(top,tot,f),catF:f,ebH:pid?`<b style="color:${pColor(pid)}">${esc(mName(pid))}</b> · ${esc(eb)}`:esc(eb),eb,tt,tot,sub:sub.join(' · '),
    stk:top.map(([k,v])=>`<i style="flex:${v};background:${cat(k).c}"></i>`).join(''),
    leg:top.slice(0,6).map(([k,v])=>`<div><i class="sw" style="background:${cat(k).c}"></i><span>${esc(cat(k).n)}</span><b>${inr(v)}</b></div>`).join(''),
    hasSum:top.length>0,list}}
function dotsHTML(pid){return screens().map(id=>`<i class="${id===pid?'on':''}${tgtWho&&id===tgtWho&&id!==pid?' tgt':''}" data-pd="${esc(id||'')}" style="--c:${pColor(id)}"></i>`).join('')}
/* the neighbour's face, built from the same pieces as the live page so the hand-over at the end of a turn is pixel-identical */
function ghostHTML(pid){const d=pageData(pid,24),q=$('q');
  return `<div class="wrap"><header class="hero"><div class="ebr"><div class="eyebrow">${d.ebH}</div><div class="pg">${dotsHTML(pid)}</div></div><h1>${esc(d.tt)}</h1><div class="total">${inr(d.tot)}</div><div class="tsub">${esc(d.sub)}</div>`+
    `<div class="sum"${d.hasSum?'':' hidden'}><div class="stack">${d.stk}</div><div class="leg">${d.leg}</div></div></header>`+
    `<form class="comp"><div class="well"><input tabindex="-1" readonly placeholder="${esc(q.placeholder)}" value="${esc(q.value)}"></div><button class="go${$('go').classList.contains('rec')?' rec':''}" type="button" tabindex="-1">${$('go').innerHTML}</button></form>`+
    `<div class="pv${$('pv').classList.contains('on')?' on':''}">${pvHTML(pid)}</div><div class="cg">${d.grid}</div><div class="list">${d.list}</div></div>`}
function render(inst){
  const d=pageData(filt);
  $('eb').innerHTML=d.ebH;$('ttl').textContent=d.tt;$('pgd').innerHTML=dotsHTML(filt);
  $('mLbl').textContent=filt?mName(filt):(/^\d/.test(d.eb)||d.eb==='Week'||d.eb==='Year'?d.tt:d.eb);
  countTo(d.tot,inst);countMini(d.tot,inst);
  $('tsub').textContent=d.sub;
  $('sum').hidden=!d.hasSum;$('stk').innerHTML=d.stk;$('leg').innerHTML=d.leg;
  catF=d.catF;$('cg').innerHTML=d.grid;
  putList(d.list,inst);newId=null;
  $('dots').querySelectorAll('i').forEach((x,k)=>x.classList.toggle('on',k===level));
  if(!cube&&!cubeRaf)Earth.tint(filt?mColor(filt):null);
  const cm=mem(me);$('menuWho').textContent=cm?cm.n:'Choose';
}
