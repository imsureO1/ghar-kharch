/* ================= list: deferred paint + swipe (left delete · right again) ================= */
const TRASH='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>';
const AGAIN='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>';
let listT=0,pendingHtml=null,undoFn=null,openRow=null,openSide=0,swJust=false,sw=null;
function putList(html,inst){clearTimeout(listT);
  if(!inst&&(sw||openRow)){pendingHtml=html;return}
  if(!inst&&(drag||performance.now()-lastSpin<90)){listT=setTimeout(()=>putList(html),110);return}
  if(inst){pendingHtml=null;if(openRow){openRow=null;openSide=0}sw=null}
  if(html!==$('list')._h){$('list').innerHTML=html;$('list')._h=html}}
function flushList(){if(pendingHtml!=null&&!sw&&!openRow){const h=pendingHtml;pendingHtml=null;putList(h)}}
const REV=84;
function setX(row,x,anim){const rc=row.querySelector('.rc'),act=row.querySelector('.act'),a2=row.querySelector('.act2'),W=row.clientWidth;
  const tr=anim?'transform .5s cubic-bezier(.3,1.25,.4,1),width .5s cubic-bezier(.3,1.25,.4,1)':'none';rc.style.transition=act.style.transition=a2.style.transition=tr;
  rc.style.transform=x?`translateX(${x}px)`:'';act.style.width=Math.max(0,-x)+'px';a2.style.width=Math.max(0,x)+'px';
  row.classList.toggle('full',-x>W*.62);row.classList.toggle('fullR',x>W*.62)}
function closeRow(row,instant){if(!row)return;setX(row,0,!instant);if(openRow===row){openRow=null;openSide=0}setTimeout(flushList,520)}
function undoDel(o){if(!o)return;undoFn=()=>put(o.id,(({id,...r})=>r)(o));lastId=null;toast('Deleted',inr(o.amt)+' · '+cat(o.cat).n,true)}
function killRow(row,full){const id=row.dataset.id,o=rows.find(r=>r.id===id);if(!o)return;openRow=null;openSide=0;sw=null;
  const W=row.clientWidth,rc=row.querySelector('.rc'),act=row.querySelector('.act');AU.trash();haptic();
  rc.style.transition=act.style.transition='transform .28s cubic-bezier(.4,0,.2,1),width .28s cubic-bezier(.4,0,.2,1)';rc.style.transform=`translateX(${-W}px)`;act.style.width=W+'px';row.classList.add('full');
  const h=row.offsetHeight;setTimeout(()=>{const a=row.animate?row.animate([{height:h+'px',opacity:1},{height:'0px',opacity:0}],{duration:300,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}):null;
    const fin=async()=>{rows=rows.filter(r=>r.id!==id);TOT=null;pendingHtml=null;$('list')._h=null;render();drawArc();try{await drop(id);undoDel(o)}catch(e){toast('Could not delete','Please try again',false)}};
    a?a.onfinish=fin:fin()},full?120:240)}
async function againRow(row){const o=rows.find(r=>r.id===row.dataset.id);closeRow(row);if(!o)return;
  const d=level===0?iso(addD(T0,Math.round(pos))):iso(T0);const id='x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const n={amt:o.amt,cat:o.cat,who:o.who,by:me||o.by,mode:o.mode,d,note:o.note,text:o.text,ts:Date.now()};
  AU.soft();haptic();const c=cat(n.cat);const to=(c.t?chipEl(c.t):(!filt||filt===n.who)?$('total'):chipEl(n.who))||$('total');
  PAGE.scrollTo({top:0,behavior:RM?'auto':'smooth'});
  setTimeout(()=>fly(inr(n.amt),c.c,row.querySelector('.ic')||row,to,pan=>{AU.soft();Earth.pulse()}),RM?0:260);
  newId=id;try{await put(id,n);undoFn=()=>drop(id);lastId=null;toast('Added again',inr(n.amt)+' · '+c.n+' · '+(d===iso(T0)?'today':nice(d)),true)}catch(e){toast('Could not save','Please try again',false)}}
const LST=$('list');
LST.addEventListener('pointerdown',e=>{const rc=e.target.closest('.rc');if(!rc||e.button>0||edgeGrab)return;const row=rc.parentElement;
  if(openRow&&openRow!==row){closeRow(openRow)}
  const b0=openRow===row?openSide*REV:0;
  sw={row,x0:e.clientX,y0:e.clientY,base:b0,x:b0,mode:null,t:performance.now(),lx:e.clientX,v:0,pid:e.pointerId,wasFull:0}},{passive:true});
LST.addEventListener('pointermove',e=>{if(!sw||e.pointerId!==sw.pid)return;const dx=e.clientX-sw.x0,dy=e.clientY-sw.y0;
  if(!sw.mode){if(Math.abs(dx)>9&&Math.abs(dx)>Math.abs(dy)*1.15){sw.mode='h';try{sw.row.setPointerCapture(e.pointerId)}catch(_){}}else if(Math.abs(dy)>9){sw.mode='v';return}else return}
  if(sw.mode!=='h')return;const W=sw.row.clientWidth;let x=sw.base+dx;
  if(x<-W)x=-W-(-W-x)*.2;if(x>W)x=W+(x-W)*.2;
  const now=performance.now();sw.v=(e.clientX-sw.lx)/Math.max(1,now-sw.t);sw.t=now;sw.lx=e.clientX;sw.x=x;setX(sw.row,x,false);
  const full=x<-W*.62?-1:x>W*.62?1:0;if(full!==sw.wasFull){sw.wasFull=full;haptic();if(full)AU.low();else AU.soft();
    const btn=sw.row.querySelector(full>0||x>0?'.ragain':'.rdel');btn&&btn.animate&&btn.animate([{transform:'scale(1)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'})}});
function swEnd(e){if(!sw||(e&&e.pointerId!==sw.pid))return;const s=sw;sw=null;if(s.mode!=='h'){flushList();return}swJust=true;setTimeout(()=>swJust=false,60);
  const W=s.row.clientWidth;
  if(-s.x>W*.62||(s.v<-1.6&&-s.x>W*.35)){killRow(s.row,true);return}
  if(s.x>W*.62||(s.v>1.6&&s.x>W*.35)){againRow(s.row);return}
  if(-s.x>REV*.5||(s.v<-.45&&s.x<0)){openRow=s.row;openSide=-1;setX(s.row,-REV,true);haptic()}
  else if(s.x>REV*.5||(s.v>.45&&s.x>0)){openRow=s.row;openSide=1;setX(s.row,REV,true);haptic()}
  else{setX(s.row,0,true);if(openRow===s.row){openRow=null;openSide=0}setTimeout(flushList,520)}}
LST.addEventListener('pointerup',swEnd);LST.addEventListener('pointercancel',e=>{if(sw&&sw.mode==='h')swEnd(e);else sw=null});
document.addEventListener('pointerdown',e=>{if(openRow&&!openRow.contains(e.target))closeRow(openRow)},{capture:true,passive:true});
PAGE.addEventListener('scroll',()=>{if(openRow)closeRow(openRow)},{passive:true});

