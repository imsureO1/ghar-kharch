/* ================= liquid helpers ================= */
const dropAt={};
function moveDrop(wid,idx){const w=$(wid),d=w.querySelector('.drop'),bs=w.querySelectorAll('.sb button');
  if(idx<0||!bs[idx]){d.classList.remove('on');dropAt[wid]=null;return}
  const b=bs[idx],wr=w.getBoundingClientRect(),br=b.getBoundingClientRect();const x=br.left-wr.left,wd=br.width;
  const prev=dropAt[wid];d.classList.add('on');d.style.left=x+'px';d.style.width=wd+'px';
  if(prev&&Math.abs(prev.x-x)>1&&d.animate&&!RM){const span=Math.abs(x-prev.x)+Math.max(wd,prev.w);
    d.animate([{left:prev.x+'px',width:prev.w+'px',transform:'scaleY(1)'},{left:Math.min(prev.x,x)+'px',width:span+'px',transform:'scaleY(.7)',offset:.42},{left:x+'px',width:wd+'px',transform:'scaleY(1.14)',offset:.72},{left:x+'px',width:wd+'px',transform:'scaleY(1)'}],{duration:600,easing:'cubic-bezier(.3,.9,.4,1)'})}
  dropAt[wid]={x,w:wd}}
function counter(el){let cur=0,a;return (n,inst)=>{cancelAnimationFrame(a);if(inst||RM){cur=n;el.textContent=inr(n);return}const from=cur,t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/520),e=1-Math.pow(1-k,4);cur=from+(n-from)*e;el.textContent=inr(cur);if(k<1)a=requestAnimationFrame(f)};a=requestAnimationFrame(f)}}
const countTo=counter($('total')),countMini=counter($('mTot')),countRep=counter($('rTot'));
document.addEventListener('pointermove',e=>{const g=e.target.closest&&e.target.closest('.glass');if(!g)return;const r=g.getBoundingClientRect();
  g.style.setProperty('--sx',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');g.style.setProperty('--sy',((e.clientY-r.top)/r.height*100).toFixed(1)+'%');g.classList.add('lit');clearTimeout(g._lt);g._lt=setTimeout(()=>g.classList.remove('lit'),900)},{passive:true});
document.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('.glass');if(!g)return;const r=g.getBoundingClientRect();g.style.setProperty('--sx',((e.clientX-r.left)/r.width*100)+'%');g.style.setProperty('--sy',((e.clientY-r.top)/r.height*100)+'%');g.classList.add('lit');clearTimeout(g._lt);g._lt=setTimeout(()=>g.classList.remove('lit'),900)},{passive:true});
function jelly(el,amt=1){if(RM||!el.animate)return;el.animate([{transform:'scale(1)'},{transform:`scale(${1+.09*amt},${1-.06*amt})`},{transform:`scale(${1-.04*amt},${1+.05*amt})`},{transform:'scale(1)'}],{duration:620,easing:'ease-out'})}

