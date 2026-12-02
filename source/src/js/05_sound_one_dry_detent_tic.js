/* ================= sound: one dry detent tick, like the iPhone timer wheel — no music, no reverb ================= */
let userMoved=false,sndOn=ls.get('hx_snd',true),hapOn=ls.get('hx_hap',true);
const AU=(()=>{
  const AC=window.AudioContext||window.webkitAudioContext;
  let ctx=null,out=null,T1=null,T2=null,T3=null,last=-1;
  // build the tick once: a 0.6 ms snap + a short plastic "body" + a tiny glassy edge, all gone in ~12 ms
  function make(f1,f2,amp){const sr=ctx.sampleRate,n=Math.floor(sr*.024),b=ctx.createBuffer(1,n,sr),d=b.getChannelData(0);let seed=12345;
    const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647)*2-1;
    let lpn=0;
    for(let i=0;i<n;i++){const t=i/sr;lpn+=(rnd()-lpn)*.42;
      d[i]=lpn*Math.exp(-t/.0007)*.5+Math.sin(2*Math.PI*f1*t)*Math.exp(-t/.0022)+Math.sin(2*Math.PI*f2*t+.7)*Math.exp(-t/.0008)*.22+Math.sin(2*Math.PI*420*t)*Math.exp(-t/.0028)*.22}
    let px=0,py=0;for(let i=0;i<n;i++){const x=d[i],y=x-px+.996*py;px=x;py=y;d[i]=y}   // remove DC
    let pk=0;for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(d[i]));for(let i=0;i<n;i++){const fi=Math.min(1,i/8);d[i]=d[i]/pk*amp*fi}
    return b}
  function init(){try{ctx=new AC({latencyHint:'interactive'})}catch(e){ctx=new AC()}
    out=ctx.createGain();out.gain.value=1;out.connect(ctx.destination);
    T1=make(1850,4300,.62);T2=make(2300,5200,.34);T3=make(1250,3100,.55)}
  function unlock(){if(!AC)return;if(!ctx){try{init()}catch(e){return}}if(ctx.state!=='running')ctx.resume().catch(()=>{})}
  function play(b,vol=1,gap=.016){if(!sndOn||!ctx||ctx.state!=='running'||!b)return;const now=ctx.currentTime;if(now-last<gap)return;last=now;
    const s=ctx.createBufferSource();s.buffer=b;if(vol!==1){const g=ctx.createGain();g.gain.value=vol;s.connect(g);g.connect(out)}else s.connect(out);s.start(now)}
  const tick=fast=>play(T1,fast?.72:1),soft=()=>play(T2,1,.03),low=()=>play(T3,1,.03),none=()=>{};
  return{unlock,tick,soft,low,
    again:soft,tap:soft,land:soft,edge:low,trash:low,zoom:()=>tick(),hold:low,home:()=>tick(),buzz:low,
    send:none,open:none,close:none,settle:none,swell:none,release:none}
})();
const hapL=$('hapL');
const hapI=$('hapI');
/* iOS gives a real Taptic tick when a switch toggles; never steal focus from the text box for it */
function haptic(delay){if(!hapOn)return;const go=()=>{const a=document.activeElement;
    if(!(a&&a!==hapI&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))){try{hapL.click();hapI.blur()}catch(e){}}
    try{navigator.vibrate&&navigator.vibrate(5)}catch(e){}};delay?setTimeout(go,delay):go()}
addEventListener('pointerdown',()=>AU.unlock(),{passive:true,capture:true});addEventListener('keydown',()=>AU.unlock(),{capture:true});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.closest('#gest'))return;if(b.matches('.pk,.go,.pre button,.ch button,.pp button,.btn,.lnk,.sh button,.mi'))AU.soft()},true);
function drawToggles(){[['sSnd',sndOn],['sHap',hapOn]].forEach(([id,v])=>{const b=$(id);b.classList.toggle('on',v);b.setAttribute('aria-checked',v)})}
$('sSnd').onclick=()=>{sndOn=!sndOn;ls.set('hx_snd',sndOn);drawToggles();if(sndOn){AU.unlock();setTimeout(()=>AU.tick(),40)}};
$('sHap').onclick=()=>{hapOn=!hapOn;ls.set('hx_hap',hapOn);drawToggles();haptic()};
drawToggles();

