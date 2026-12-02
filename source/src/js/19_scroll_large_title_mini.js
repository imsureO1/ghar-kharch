/* ================= scroll: large title → mini ================= */
function heroFx(){const y=PAGE.scrollTop,h=$('hero');
  const k=Math.min(1,Math.max(0,y)/240);if(!RM){h.style.transform=k?`translateY(${k*12}px) scale(${1-k*.04})`:'';h.style.opacity=k?1-k*.5:''}
  $('mini').classList.toggle('on',y>h.offsetTop+h.offsetHeight-40)}
let ticking=false;PAGE.addEventListener('scroll',()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{ticking=false;heroFx()})},{passive:true});
$('mini').onclick=()=>{PAGE.scrollTo({top:0,behavior:RM?'auto':'smooth'});setTimeout(()=>$('q').focus(),RM?0:380)};
