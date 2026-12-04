/* ================= the menu: the ••• button, holding the header, or pulling the page down =================
   Like an iPhone menu: press, slide the finger over the choices (each one ticks as you cross it) and let go on the one you
   want. A plain tap works too — the menu then stays open for the next tap. */
const MENU=$('menu');let menuOpen=false,mDrag=null,mHl=null,mSkip=0;
function openMenu(x,y,o){if(menuOpen)return;menuOpen=true;AU.soft();haptic();const cm=mem(me);$('menuWho').textContent=cm?cm.n:'Choose';
  MENU.hidden=false;$('mscrim').classList.add('on');const w=MENU.offsetWidth,h=MENU.offsetHeight;let L,T,ox,oy;
  if(o&&o.anchor){const r=o.anchor.getBoundingClientRect();L=Math.max(12,Math.min(innerWidth-w-12,r.right-w));T=Math.min(innerHeight-h-12,r.bottom+8);ox=r.right-L-r.width/2;oy=-6;o.anchor.classList.add('on')}
  else{L=Math.max(12,Math.min(innerWidth-w-12,x-w/2));T=Math.max(12,Math.min(innerHeight-h-12,y+14));ox=x-L;oy=y-T}
  MENU.style.left=L+'px';MENU.style.top=T+'px';MENU.style.transformOrigin=`${ox}px ${oy}px`;
  mDrag=o&&o.ptr!=null?{id:o.ptr,x:o.x,y:o.y,moved:false}:null;
  if(!RM&&MENU.animate)MENU.animate([{transform:'scale(.4)',opacity:0},{transform:'none',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.9,.25,1)'})}
function closeMenu(){if(!menuOpen)return;menuOpen=false;mDrag=null;hl(null);$('mscrim').classList.remove('on');$('mBtn').classList.remove('on');
  if(!RM&&MENU.animate){MENU.animate([{transform:'none',opacity:1},{transform:'scale(.7)',opacity:0}],{duration:160,easing:'ease-in'}).onfinish=()=>{if(!menuOpen)MENU.hidden=true}}else MENU.hidden=true}
function hl(b){if(b===mHl)return;if(mHl)mHl.classList.remove('hl');mHl=b;if(b){b.classList.add('hl');AU.tick();haptic()}}
const mAt=(x,y)=>{const el=document.elementFromPoint(x,y);return el&&el.closest?el.closest('#menu [data-m]'):null};
function mPick(m){closeMenu();if(m==='share'){shareNow();return}   // at once: the share sheet only opens straight from a touch
  setTimeout(()=>{if(m==='rep'){rp.who=filt;openRep(null)}else if(m==='set'){drawSet();openSheet('set',null)}else openPick(null)},RM?0:110)}
/* the finger slides over the choices */
addEventListener('pointermove',e=>{if(!menuOpen||!mDrag||e.pointerId!==mDrag.id)return;
  if(Math.hypot(e.clientX-mDrag.x,e.clientY-mDrag.y)>6)mDrag.moved=true;hl(mAt(e.clientX,e.clientY))},{capture:true,passive:true});
addEventListener('pointerup',e=>{if(!mDrag||e.pointerId!==mDrag.id)return;const d=mDrag;mDrag=null;const b=mAt(e.clientX,e.clientY);
  if(b&&(d.moved||d.inMenu)){mSkip=performance.now();hl(null);mPick(b.dataset.m);return}
  hl(null)},{capture:true});
addEventListener('pointercancel',e=>{if(mDrag&&e.pointerId===mDrag.id){mDrag=null;hl(null)}},{capture:true});
addEventListener('touchmove',e=>{if(menuOpen&&mDrag)e.preventDefault()},{passive:false});   // the page stays still while choosing
MENU.addEventListener('pointerdown',e=>{mDrag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,inMenu:true};hl(e.target.closest('[data-m]'))});
MENU.addEventListener('click',e=>{if(performance.now()-mSkip<600)return;const b=e.target.closest('[data-m]');if(b)mPick(b.dataset.m)});
$('mscrim').onclick=closeMenu;
/* the ••• button: the menu opens the moment it is touched, so the same press can slide straight onto a choice */
$('mBtn').addEventListener('pointerdown',e=>{e.stopPropagation();if(menuOpen){closeMenu();return}openMenu(0,0,{anchor:$('mBtn'),ptr:e.pointerId,x:e.clientX,y:e.clientY})});
$('mBtn').addEventListener('click',e=>e.stopPropagation());
/* holding the header opens it under the finger */
let hHold=0,hStart=null;
$('hero').addEventListener('pointerdown',e=>{if(e.target.closest('button,input,.sum'))return;hStart={x:e.clientX,y:e.clientY,id:e.pointerId};clearTimeout(hHold);
  hHold=setTimeout(()=>{if(hStart){jelly($('ttl'),.35);openMenu(hStart.x,hStart.y,{ptr:hStart.id,x:hStart.x,y:hStart.y});hStart=null}},450)});
$('hero').addEventListener('pointermove',e=>{if(hStart&&Math.hypot(e.clientX-hStart.x,e.clientY-hStart.y)>8){clearTimeout(hHold);hStart=null}});
['pointerup','pointercancel','pointerleave'].forEach(t=>$('hero').addEventListener(t,()=>{clearTimeout(hHold);hStart=null}));
/* pulling the page down from the top */
let pull=null;
PAGE.addEventListener('touchstart',e=>{if(PAGE.scrollTop<=0&&e.touches.length===1)pull={x:e.touches[0].clientX,y:e.touches[0].clientY,fired:false};else pull=null},{passive:true});
PAGE.addEventListener('touchmove',e=>{if(!pull||pull.fired||cube)return;const dy=e.touches[0].clientY-pull.y,dx=e.touches[0].clientX-pull.x;if(dy>84&&dy>Math.abs(dx)*1.5&&PAGE.scrollTop<=0){pull.fired=true;openMenu(innerWidth/2,60)}},{passive:true});
addEventListener('touchend',()=>{pull=null},{passive:true});
addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
/* nothing in the app pops up the browser's own long-press menu (Copy, Translate, Speak, Open link…) — only text fields do */
document.addEventListener('contextmenu',e=>{if(!(e.target.closest&&e.target.closest('input,textarea')))e.preventDefault()});
