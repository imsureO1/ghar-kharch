/* ================= opening shot: the whole Earth, then it rolls down into the dial =================
   Like waking an iPhone with the Earth wallpaper and swiping up: first the full globe mid-screen with today's date and today's
   spending above it (where a lock screen keeps its clock). Then the planet grows, slides down and tips forward — Gwalior climbs
   from the middle of the disc toward the horizon — until it rests as the big curve under the dial. The number flies up into
   its place at the top, and the page settles in around it. */
function bez(x1,y1,x2,y2){const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx,cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;
  const X=t=>((ax*t+bx)*t+cx)*t,Y=t=>((ay*t+by)*t+cy)*t,dX=t=>(3*ax*t+2*bx)*t+cx;
  return x=>{if(x<=0)return 0;if(x>=1)return 1;let t=x;for(let i=0;i<8;i++){const d=dX(t);if(Math.abs(d)<1e-6)break;t=Math.min(1,Math.max(0,t-(X(t)-x)/d))}return Y(t)}}
const EZ=bez(.52,0,.12,1);                       // starts the way a finger starts to pull, lands without a bump
let introOn=false,introMoving=false;   // while the planet is moving, big textures wait (no hitch mid-flight)
const introWait=[];function afterIntro(f){if(introOn)introWait.push(f);else f()}
function lockDate(){const d=new Date();return d.toLocaleDateString('en-GB',{weekday:'long'})+', '+d.getDate()+' '+d.toLocaleDateString('en-GB',{month:'long'})}
/* straight after the app restarted itself into a new version, it opens without the show */
const quietStart=()=>{try{return sessionStorage.getItem('gk_upd')==='1'}catch(e){return false}};
function intro(){const S=Earth.S,W=G.W,H=innerHeight;
  const R1=RSK[level]*W,p1={Rs:R1,cy:LIMB+R1,phi:-6*DEG,lam:HOME.lon*DEG,D:3.6};
  const fin=()=>{introMoving=false;Earth.view(p1);Earth.release();earthGeom(true);S.expo=S.tExpo=1;pos=0;lastI=0;render();drawArc();
    document.body.classList.remove('intro');introOn=false;const w=introWait.splice(0);w.forEach(f=>{try{f()}catch(e){}})};
  if(RM||!document.body.animate||!Earth.ok()||!ls.get('gk_intro',true)||quietStart()){fin();return}
  introOn=true;document.body.classList.add('intro');
  const TS=+(/[?&]slow=(\d+)/.exec(location.search)||[0,1])[1];   // test only: run the shot slower
  const d=pageData(filt),lk=$('lock'),la=$('lkAmt');lk.hidden=false;
  $('lkDate').textContent=lockDate();
  la.textContent=inr(d.tot);
  $('lkSub').textContent=(filt?mName(filt)+' · ':'')+(d.tot?'spent today':'nothing spent today');
  la.style.fontSize=Math.round(Math.min(96,W*.86/(Math.max(3,la.textContent.length)*.6)))+'px';
  /* the start: a full globe a little below the middle of the screen, seen from far away (a long lens, nearly flat) */
  const R0=Math.min(.484*W,.3*H),p0={Rs:R0,cy:.58*H-stageTop,phi:(HOME.lat-2.4)*DEG,lam:(HOME.lon+9)*DEG,D:7.7};
  Earth.view(p0);S.expo=0;S.tExpo=0;
  pos=0;lastI=0;render();
  const anims=[];
  lk.animate([{opacity:0,transform:'translateY(10px) scale(.97)'},{opacity:1,transform:'none'}],{duration:700,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});
  const t0=performance.now();let tReady=0,tMove=0,raf=0,quick=false,flipped=false,fa=null,ui=false;
  const L=(a,b,k)=>a+(b-a)*k;
  /* touching the screen during the shot finishes it quickly instead of fighting the finger */
  const hurry=()=>{if(!tMove){tMove=performance.now()}quick=true};
  addEventListener('pointerdown',hurry,{capture:true});
  function startUI(){ui=true;
    /* the number flies from the lock position into the page's total; the rest of the page settles in around it */
    const a=la.getBoundingClientRect(),b=$('total').getBoundingClientRect();
    const fs1=parseFloat(getComputedStyle($('total')).fontSize)||64,fs0=parseFloat(la.style.fontSize)||90,sc=fs1/fs0;
    const dx=(b.left)-(a.left),dy=(b.top+b.height/2)-(a.top+a.height/2);
    const dur=(quick?380:1050)*TS;
    fa=la.animate([{transform:'none'},{transform:`translate(${dx}px,${dy}px) scale(${sc})`}],{duration:dur,easing:'cubic-bezier(.5,0,.12,1)',fill:'forwards'});
    $('lkDate').animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-26px) scale(.92)'}],{duration:quick?220:520,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
    $('lkSub').animate([{opacity:1},{opacity:0}],{duration:quick?160:360,fill:'forwards'});
    const items=[['#eb',.1],['#pgd',.2],['#ttl',.14],['#tsub',.5],['#sum',.55],['#form',.34],['#pv',.42],['#cg',.46],['#list',.52]];
    items.forEach(([sel,k])=>{const el=document.querySelector(sel);if(!el)return;
      anims.push(el.animate([{opacity:0,transform:'translateY(14px) scale(1.06)'},{opacity:1,transform:'none'}],{duration:quick?300:760,delay:(quick?.15:k)*dur*.85,easing:'cubic-bezier(.2,.9,.25,1)',fill:'both'}))});
    fa.onfinish=()=>{flipped=true}}
  function step(now){raf=requestAnimationFrame(step);const t=now-t0;
    /* wait for the real colour map (and, if it comes quickly, the mountains), then let the globe be seen for a moment */
    if(!tReady&&((S.dayOK&&(S.nrmOK||t>1500)&&t>350)||t>2600))tReady=now;
    const fade=tReady?Math.min(1,(now-tReady)/(520*TS)):Math.min(.35,t/1800);
    S.expo=S.tExpo=fade*fade*(3-2*fade);
    if(!tMove&&tReady&&now-tReady>900*TS)tMove=now;
    if(tMove)introMoving=true;
    if(!tMove)return;
    if(quick)S.expo=S.tExpo=1;
    const dur=(quick?420:1500)*TS,k=Math.min(1,(now-tMove)/dur),e=EZ(k);
    Earth.view({Rs:L(p0.Rs,p1.Rs,e),cy:L(p0.cy,p1.cy,e),phi:L(p0.phi,p1.phi,e),lam:L(p0.lam,p1.lam,e),D:L(p0.D,p1.D,e)});
    if(!ui&&k>.06)startUI();
    /* the dial fades in on the planet's rim and its numbers sweep in to today (the picture only: the page stays on today) */
    if(k>.5){const kk=Math.min(1,(k-.5)/.5);pos=-3*Math.pow(1-kk,3);drawArc();if(!step.dial){step.dial=1;document.body.classList.add('dialIn')}}
    if(k>=1&&(flipped||!fa)){cancelAnimationFrame(raf);removeEventListener('pointerdown',hurry,{capture:true});pos=0;
      $('total').animate([{opacity:0},{opacity:1}],{duration:160,fill:'backwards'});
      lk.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'}).onfinish=()=>{lk.hidden=true};
      document.body.classList.remove('dialIn');fin();anims.forEach(a=>{try{a.cancel()}catch(e){}})}}
  raf=requestAnimationFrame(step)}
