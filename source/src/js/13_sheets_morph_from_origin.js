/* ================= sheets (morph from origin) ================= */
let openS=null,originEl=null;
function openSheet(id,from){const s=$(id);if(openS&&openS!==s)closeSheet(true);openS=s;originEl=from||null;try{GROW.closeAll(s,{instant:true})}catch(_){}s.hidden=false;s.scrollTop=0;$('scrim').classList.add('on');
  if(RM||!s.animate)return;const r=s.getBoundingClientRect();let dx=0,dy=r.height*.6;
  if(from){const o=from.getBoundingClientRect();dx=o.left+o.width/2-(r.left+r.width/2);dy=o.top+o.height/2-(r.top+r.height/2)}
  s.animate([{transform:`translate(${dx}px,${dy}px) scale(.12)`,opacity:0,filter:'blur(14px)',borderRadius:'60px'},{transform:'translate(0,-6px) scale(1.015)',opacity:1,filter:'blur(0)',offset:.62},{transform:'none',opacity:1,borderRadius:'38px'}],{duration:640,easing:'cubic-bezier(.3,1.15,.4,1)'})}
function closeSheet(instant){const s=openS;if(!s)return;openS=null;$('scrim').classList.remove('on');setTimeout(()=>{try{sheetClosed(s.id)}catch(e){}},0);
  if(instant||RM||!s.animate){s.hidden=true;try{GROW.closeAll(s,{instant:true})}catch(_){}return}
  const r=s.getBoundingClientRect();let dx=0,dy=r.height*.7;
  if(originEl&&document.body.contains(originEl)){const o=originEl.getBoundingClientRect();dx=o.left+o.width/2-(r.left+r.width/2);dy=o.top+o.height/2-(r.top+r.height/2)}
  s.animate([{transform:'none',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(.12)`,opacity:0,filter:'blur(12px)'}],{duration:380,easing:'cubic-bezier(.5,0,.75,0)'}).onfinish=()=>{if(openS!==s){s.hidden=true;try{GROW.closeAll(s,{instant:true})}catch(_){}}}}
document.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeSheet()});
$('scrim').onclick=()=>{if(openS&&openS.id==='pick'&&!me)return;closeSheet()};


/* after the sign-in sheet closes, a phone that hasn't picked its person yet is asked who is using it */
function sheetClosed(id){if(id==='acct')setTimeout(()=>{if(!openS&&!mem(me)&&!introOn)openPick(null)},420)}
