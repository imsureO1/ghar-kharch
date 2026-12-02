/* ================= hidden menu: hold the header, or pull the page down ================= */
const MENU=$('menu');let menuOpen=false;
function openMenu(x,y){if(menuOpen)return;menuOpen=true;AU.soft();haptic();const cm=mem(me);$('menuWho').textContent=cm?cm.n:'Choose';
  MENU.hidden=false;$('mscrim').classList.add('on');const w=MENU.offsetWidth,h=MENU.offsetHeight;
  const L=Math.max(12,Math.min(innerWidth-w-12,x-w/2)),T=Math.max(12+(window.visualViewport?0:0),Math.min(innerHeight-h-12,y+14));
  MENU.style.left=L+'px';MENU.style.top=T+'px';MENU.style.transformOrigin=`${x-L}px ${y-T}px`;
  if(!RM&&MENU.animate)MENU.animate([{transform:'scale(.2)',opacity:0,filter:'blur(8px)'},{transform:'scale(1.03)',opacity:1,filter:'blur(0)',offset:.65},{transform:'none'}],{duration:440,easing:'cubic-bezier(.3,1.2,.4,1)'})}
function closeMenu(){if(!menuOpen)return;menuOpen=false;$('mscrim').classList.remove('on');
  if(!RM&&MENU.animate){MENU.animate([{transform:'none',opacity:1},{transform:'scale(.6)',opacity:0}],{duration:200,easing:'ease-in'}).onfinish=()=>{if(!menuOpen)MENU.hidden=true}}else MENU.hidden=true}
$('mscrim').onclick=closeMenu;
MENU.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;closeMenu();
  setTimeout(()=>{if(m==='rep'){rp.who=filt;openRep(null)}else if(m==='set'){drawSet();openSheet('set',null)}else openPick(null)},RM?0:120)});
let hHold=0,hStart=null;
$('hero').addEventListener('pointerdown',e=>{if(e.target.closest('button,input,.sum'))return;hStart={x:e.clientX,y:e.clientY};clearTimeout(hHold);
  hHold=setTimeout(()=>{if(hStart){jelly($('ttl'),.5);openMenu(hStart.x,hStart.y);hStart=null}},480)});
$('hero').addEventListener('pointermove',e=>{if(hStart&&Math.hypot(e.clientX-hStart.x,e.clientY-hStart.y)>8){clearTimeout(hHold);hStart=null}});
['pointerup','pointercancel','pointerleave'].forEach(t=>$('hero').addEventListener(t,()=>{clearTimeout(hHold);hStart=null}));
$('hero').addEventListener('contextmenu',e=>e.preventDefault());
let pull=null;
PAGE.addEventListener('touchstart',e=>{if(PAGE.scrollTop<=0&&e.touches.length===1)pull={x:e.touches[0].clientX,y:e.touches[0].clientY,fired:false};else pull=null},{passive:true});
PAGE.addEventListener('touchmove',e=>{if(!pull||pull.fired||cube)return;const dy=e.touches[0].clientY-pull.y,dx=e.touches[0].clientX-pull.x;if(dy>84&&dy>Math.abs(dx)*1.5&&PAGE.scrollTop<=0){pull.fired=true;openMenu(innerWidth/2,60)}},{passive:true});
addEventListener('touchend',()=>{pull=null},{passive:true});
addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});

