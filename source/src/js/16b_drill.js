/* ================= drill-down: a row grows into its own page =================
   Tap a row and it grows to fill the sheet; its name rises to the top as the title and what is inside it comes up
   beneath. ‹ (or pulling the page down) shrinks it back into its row. One level opens on top of the other; nothing
   ever opens downwards inside a list. Used by Reports (Food › Eating Out › Cold Drinks › Pepsi › the entries) and by
   Edit, to choose a category. */
const CHEV='<svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1.5l6 6-6 6"/></svg>';
const BACKI='<svg width="11" height="19" viewBox="0 0 11 19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2L2 9.5 9 17"/></svg>';
const GROW=(()=>{
  const ST=new Map(),EASE='cubic-bezier(.2,.85,.25,1)',R=38;
  const stack=h=>{if(!ST.has(h))ST.set(h,[]);return ST.get(h)};
  const box=h=>{const r=h.getBoundingClientRect();return{x:r.left+h.clientLeft,y:r.top+h.clientTop,w:h.clientWidth,h:h.clientHeight}};
  /* the clip that shows only the given element's box (or a small middle box when it is gone or out of view) */
  function clipTo(el,b){let r=el&&el.isConnected?el.getBoundingClientRect():null;
    if(!r||r.height<4||r.bottom<b.y+8||r.top>b.y+b.h-8)r={left:b.x+b.w*.3,right:b.x+b.w*.7,top:b.y+b.h*.42,bottom:b.y+b.h*.5};
    const t=Math.max(0,r.top-b.y),l=Math.max(0,r.left-b.x),rt=Math.max(0,b.x+b.w-r.right),bt=Math.max(0,b.y+b.h-r.bottom);
    return{s:`inset(${t}px ${rt}px ${bt}px ${l}px round 18px)`,top:t}}
  const FULL=`inset(0px 0px 0px 0px round ${R}px)`;
  function open(host,from,p){const S=stack(host),b=box(host);
    const el=document.createElement('div');el.className='gp';el.setAttribute('role','dialog');el.setAttribute('aria-label',p.title);
    el.innerHTML=`<div class="gph"><button type="button" class="gpb" aria-label="Back">${BACKI}</button><div class="gpt">${p.eyebrow?`<small>${esc(p.eyebrow)}</small>`:''}<b>${esc(p.title)}</b></div>${p.amount!=null?`<span class="gpa">${esc(p.amount)}</span>`:''}</div><div class="gpl">${p.html}</div>`;
    el.style.top=host.scrollTop+'px';el.style.height=b.h+'px';
    host.appendChild(el);host.classList.add('grown');
    const ent={el,from,key:from&&from.dataset?from.dataset.gk:null,p};S.push(ent);
    el.querySelector('.gpb').onclick=()=>back(host);
    if(p.bind)p.bind(el);drag(host,el);
    if(!RM&&el.animate){const c=clipTo(from,b),hd=el.querySelector('.gph'),dy=c.top-hd.offsetTop;
      el.animate([{clipPath:c.s},{clipPath:FULL}],{duration:460,easing:EASE});
      hd.animate([{transform:`translateY(${dy}px)`,opacity:.6},{transform:'none',opacity:1}],{duration:460,easing:EASE});
      el.querySelectorAll('.gpl>*').forEach((x,i)=>x.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:420,delay:90+Math.min(i,8)*35,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}));
      if(from&&from.animate)from.animate([{transform:'scale(1)'},{transform:'scale(1.03)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'})}
    try{AU.soft();haptic()}catch(_){}
    return el}
  /* the row the page came from, as it is now (lists are redrawn: find it again by its key) */
  function originOf(host,ent,i){const S=stack(host),under=i>0?S[i-1].el:host;
    if(ent.from&&ent.from.isConnected)return ent.from;
    if(ent.key){const q=under.querySelector(`[data-gk="${CSS.escape(ent.key)}"]`);if(q)return q}
    return null}
  function back(host,opt){const S=stack(host);if(!S.length)return;const i=S.length-1,ent=S.pop(),el=ent.el;
    let fin=false;const done=()=>{if(fin)return;fin=true;el.remove();if(!stack(host).length)host.classList.remove('grown')};
    if(RM||!el.animate||(opt&&opt.instant)){done();return}
    const b=box(host),c=clipTo(originOf(host,ent,i),b),hd=el.querySelector('.gph'),cur=el.style.transform||'none';
    el.style.transform='';
    el.animate([{clipPath:FULL,transform:cur},{clipPath:c.s,transform:'none'}],{duration:380,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}).onfinish=done;
    setTimeout(done,700);   // (should the animation never finish, the page still goes)
    hd.animate([{transform:'none'},{transform:`translateY(${c.top-hd.offsetTop}px)`,opacity:.2}],{duration:380,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
    el.querySelector('.gpl').animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'})}
  /* close every page: the ones below go at once, the top one shrinks into the row that opened the first */
  function closeAll(host,opt){const S=stack(host);if(!S.length)return;
    if(opt&&opt.instant){while(S.length)S.pop().el.remove();host.classList.remove('grown');return}
    const top=S[S.length-1],first=S[0];
    for(let i=S.length-2;i>=0;i--)S[i].el.remove();
    S.length=0;S.push({el:top.el,from:first.from,key:first.key,p:top.p});back(host)}
  /* pull the page down to go back (from its top, when its list is scrolled to the top) */
  function drag(host,el){const list=el.querySelector('.gpl');let g=null;
    const start=(x,y)=>{g={x,y,t:performance.now(),on:false,top:list.scrollTop<=0||y-el.getBoundingClientRect().top<el.querySelector('.gph').offsetHeight+10}};
    const move=(x,y,ev)=>{if(!g)return;const dy=y-g.y,dx=x-g.x;
      if(!g.on){if(g.top&&dy>10&&dy>Math.abs(dx)*1.3)g.on=true;else if(Math.abs(dy)>10||Math.abs(dx)>10){if(!g.on&&(dy<0||!g.top))g=null;return}else return}
      if(ev&&ev.cancelable)ev.preventDefault();const d=Math.max(0,dy);
      el.style.transform=`translateY(${(d*.55).toFixed(1)}px) scale(${(1-Math.min(d,420)/2600).toFixed(4)})`;g.d=d;g.v=d/Math.max(1,performance.now()-g.t)};
    const end=()=>{if(!g)return;const gg=g;g=null;if(!gg.on)return;
      if(gg.d>110||(gg.v>.55&&gg.d>40)){back(host);return}
      const cur=el.style.transform;el.style.transform='';
      if(el.animate)el.animate([{transform:cur},{transform:'none'}],{duration:420,easing:'cubic-bezier(.34,1.4,.5,1)'})};
    el.addEventListener('touchstart',e=>{const t=e.touches[0];if(e.touches.length===1)start(t.clientX,t.clientY);else g=null},{passive:true});
    el.addEventListener('touchmove',e=>{const t=e.touches[0];move(t.clientX,t.clientY,e)},{passive:false});
    el.addEventListener('touchend',end,{passive:true});el.addEventListener('touchcancel',end,{passive:true});
    /* (a mouse, on a computer) */
    el.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;start(e.clientX,e.clientY);try{el.setPointerCapture(e.pointerId)}catch(_){}});
    el.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&g)move(e.clientX,e.clientY,null)});
    el.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')end()})}
  return{open,back,closeAll,depth:h=>stack(h).length,top:h=>{const S=stack(h);return S.length?S[S.length-1].el:null}}
})();

/* ---------------- Reports: group › category › item › kind › the entries ---------------- */
const pct=(v,t)=>{if(!t||!v)return 0;const p=Math.round(v/t*100);return p<1?'<1':p};
function trow(key,name,icon,color,v,max,tot,next){
  return `<${next?'button type="button"':'div'} class="r1${next?' gr':''}" data-gk="${esc(key)}"><span>${icon?`<i class="ri" style="background:${color}">${svgI(icon,13)}</i>`:''}${esc(name)}</span><div class="mb"><i style="width:${(max?v/max*100:0).toFixed(1)}%;background:${color}"></i></div><b>${inr(v)}</b><em>${pct(v,tot)}%</em>${next?`<u>${CHEV}</u>`:''}</${next?'button':'div'}>`}
function tlist(pairs){const max=pairs.length?pairs[0][1]:0,sum=pairs.reduce((s,p)=>s+p[1],0);return pairs.map(p=>trow(p[0],p[2],p[3],p[4],p[1],max,sum,p[5])).join('')}   // shares of this page's total
function sumBy(L,f){const m=new Map();L.forEach(r=>{const k=f(r);const x=m.get(k)||{v:0,n:0,L:[]};x.v+=r.amt;x.n++;x.L.push(r);m.set(k,x)});return[...m.entries()].sort((a,b)=>b[1].v-a[1].v)}
const nOf=n=>n+(n===1?' expense':' expenses');
/* the whole range's spending, grouped — what Reports shows under "By category" */
function drawGroups(S,tot){rp.S=S;rp.tot=tot;const el=$('rCat');
  if(!S.length){el.innerHTML='<div class="empty" style="padding:16px">Nothing in this range</div>';return}
  const G=sumBy(S,r=>groupOf(r.cat));
  el.innerHTML=tlist(G.map(([k,x])=>{const g=grp(k);return['g:'+k,x.v,g.n,g.i,g.c,1]}));
  if(!RM)el.querySelectorAll('.mb i').forEach((x,i)=>x.animate([{transform:'scaleX(0)'},{transform:'scaleX(1.04)',offset:.7},{transform:'scaleX(1)'}],{duration:700,delay:60*i,easing:'ease-out',fill:'backwards'}))}
/* one page of the tree, for a key: g:group · c:category · i:category:item · k:category:item:kind */
function treePage(key){const S=rp.S||[],tot=rp.tot||0,[t,a,b,c]=key.split(':');
  const page=(eyebrow,title,L,body)=>({eyebrow,title,amount:inr(L.reduce((s,r)=>s+r.amt,0)),html:`<div class="gps">${nOf(L.length)} · ${pct(L.reduce((s,r)=>s+r.amt,0),tot)}% of all spending</div>${body}`,bind:treeBind});
  const entries=(eyebrow,title,L)=>page(eyebrow,title,L,`<div class="box gpe">${[...L].sort((x,y)=>y.d<x.d?-1:y.d>x.d?1:y.ts-x.ts).map(r=>{const c=cat(r.cat),it=rowItem(r);
      return `<div class="row"><div class="rc">${icoBox(c)}<div class="mid"><b>${esc(r.note||(it?it.kind||it.item:'')||c.n)}</b><span>${esc(nice(r.d)+' · '+mName(r.who)+(r.mode?' · '+r.mode:''))}</span></div><span class="amt">${inr(r.amt)}</span></div></div>`}).join('')}</div>`);
  if(t==='g'){const g=grp(a),L=S.filter(r=>groupOf(r.cat)===a),C=sumBy(L,r=>r.cat);
    if(C.length===1)return treePage('c:'+C[0][0]);                                  // one category inside: open it straight away
    return page('',g.n,L,`<div class="box rl">${tlist(C.map(([k,x])=>{const cc=cat(k);return['c:'+k,x.v,cc.n,cc.i||'tag',cc.c,1]}))}</div>`)}
  const cc=cat(a),gname=grp(groupOf(a)).n,Lc=S.filter(r=>r.cat===a);
  if(t==='c'){if(!ITEMS[a])return entries(gname,cc.n,Lc);
    const I=sumBy(Lc,r=>{const it=rowItem(r);return it?it.i:-1});
    if(I.length===1&&I[0][0]<0)return entries(gname,cc.n,Lc);                      // nothing more exact written: the entries
    return page(gname,cc.n,Lc,`<div class="box rl">${tlist(I.map(([i,x])=>['i:'+a+':'+i,x.v,i<0?'Other':ITEMS[a][i].n,'',cc.c,1]))}</div>`)}
  const i=+b,itn=i<0?'Other':ITEMS[a][i].n,Li=Lc.filter(r=>{const it=rowItem(r);return(it?it.i:-1)===i});
  if(t==='i'){if(i<0)return entries(gname+' › '+cc.n,itn,Li);
    const K=sumBy(Li,r=>{const it=rowItem(r);return it?it.k:-1});
    if(K.length===1&&K[0][0]<0)return entries(gname+' › '+cc.n,itn,Li);
    return page(gname+' › '+cc.n,itn,Li,`<div class="box rl">${tlist(K.map(([k,x])=>['k:'+a+':'+i+':'+k,x.v,k<0?'Not specified':ITEMS[a][i].kinds[k].n,'',cc.c,1]))}</div>`)}
  const k=+c,Lk=Li.filter(r=>{const it=rowItem(r);return(it?it.k:-1)===k});
  return entries(cc.n+' › '+itn,k<0?'Not specified':ITEMS[a][i].kinds[k].n,Lk)}
function treeBind(el){el.querySelector('.gpl').addEventListener('click',e=>{const b=e.target.closest('.gr[data-gk]');if(b)GROW.open($('rep'),b,treePage(b.dataset.gk))})}
$('rCat').addEventListener('click',e=>{const b=e.target.closest('.gr[data-gk]');if(b)GROW.open($('rep'),b,treePage(b.dataset.gk))});

/* ---------------- Edit: choosing a category by going inside ---------------- */
function pickRow(k){const c=cat(k),t=c.t;const g=t?'Given to family':grp(groupOf(k)).n,n=t?mName(t):c.n;
  return `<button type="button" class="cpk" data-gk="pick"><span class="cpi" style="background:${c.c}">${svgI(c.i||'tag',17)}</span><span class="cpt"><small>${esc(g)}</small><b>${esc(n)}</b></span><u>${CHEV}</u></button>`}
function pickPage(gk){const cur=ed&&ed.cat;
  const prow=(key,icon,color,name,sub,on,next)=>`<button type="button" class="pr${on?' on':''}" data-gk="${esc(key)}"><span class="cpi" style="background:${color}">${svgI(icon,16)}</span><span class="prt"><b>${esc(name)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>${on&&!next?'<i class="prk">✓</i>':''}${next?`<u>${CHEV}</u>`:''}</button>`;
  const bind=el=>el.querySelector('.gpl').addEventListener('click',e=>{const b=e.target.closest('.pr[data-gk]');if(!b)return;const k=b.dataset.gk;
    if(k.startsWith('pg:')){const g=k.slice(3),C=g==='give'?null:groupCats(grp(g));
      if(C&&C.length===1){pickSet(C[0]);return}GROW.open($('sheet'),b,pickPage(g));return}
    pickSet(k.slice(3))});
  if(!gk){const inG=g=>cur&&(g==='give'?cur.startsWith('t:'):!cur.startsWith('t:')&&groupOf(cur)===g);
    const rowsG=GROUPS.map(g=>{const C=groupCats(g),one=C.length===1;return prow('pg:'+g.k,g.i,g.c,g.n,one?'':C.map(k=>cat(k).n.split(' & ')[0]).join(', '),inG(g.k),!one)});
    if(M().length)rowsG.push(prow('pg:give','give','#8e8e93','Given to family','Money handed over · not counted as spending',inG('give'),true));
    return{eyebrow:'',title:'Category',amount:null,html:`<div class="box prl">${rowsG.join('')}</div>`,bind}}
  if(gk==='give')return{eyebrow:'Category',title:'Given to family',amount:null,html:`<div class="box prl">${M().map(m=>prow('pc:t:'+m.id,'give',m.c,m.n,'',cur==='t:'+m.id,false)).join('')}</div>`,bind};
  const g=grp(gk);return{eyebrow:'Category',title:g.n,amount:null,html:`<div class="box prl">${groupCats(g).map(k=>{const c=cat(k);return prow('pc:'+k,c.i||'tag',c.c,c.n,(ITEMS[k]||[]).slice(0,4).map(x=>x.n).join(', '),cur===k,false)}).join('')}</div>`,bind}}
function pickSet(k){if(!ed)return;ed.cat=k;drawEd();try{haptic()}catch(_){}setTimeout(()=>GROW.closeAll($('sheet')),RM?0:120)}
