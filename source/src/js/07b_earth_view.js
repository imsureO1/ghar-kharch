/* ================= the planet, up close =================
   Pinch the Earth and it grows right where it is, while everything else — the money, the list, the dial and its numbers — slides
   up and out of the way. (Or swipe the Earth up from today's dial: it rises and floats as a whole ball.) Now it is a ball in your
   hand: one finger turns it any way you like and a flick keeps it spinning; pinch to zoom, double-tap to zoom in where you tapped.
   To put it back, do what you would do with a real thing: throw it down (or pull it down by the sky around it, or squeeze it
   small) — the planet drops back into the dial and everything slides back down. No buttons. It is the same camera that draws
   the stars, so the sky turns and zooms with it. The zoom is a lens, not a flight: the picture grows about your fingers. */
const EV=(()=>{
  const eg=$('eg'),hint=$('eHint'),body=document.body,S=Earth.S;
  let on=false,moving=false,P=new Map(),pend=new Map(),g=null,raf=0,R0=1,lastTap={t:0,x:0,y:0},wq=0,leaving=false;
  const Wd=()=>innerWidth,Hd=()=>innerHeight;
  const Rfit=()=>Math.min(Wd(),Hd())*.42,Rmax=()=>Wd()*3.1,PH=80*DEG;
  const cam=()=>({x:Wd()/2+S.ox,y:S.oy+S.cy,R:S.Rs,lam:S.lam+S.sw,phi:S.phi});
  function put(c){S.sw=0;Earth.view({Rs:c.R,cy:c.y-S.oy,ox:c.x-Wd()/2,lam:c.lam,phi:c.phi,D:3.6})}
  const soft=R=>{const a=Rfit(),b=Rmax();return R<a?a-(a-R)*.45:R>b?b+(R-b)*.25:R};
  const softPhi=p=>p>PH?PH+(p-PH)*.25:p<-PH?-PH+(p+PH)*.25:p;
  const clamp01=x=>Math.max(0,Math.min(1,x));
  /* the rest of the app: 1 = in its place, 0 = slid up out of sight. Live while a finger decides, animated otherwise */
  function ui(k){body.classList.remove('emode');body.classList.add('ezoom');body.style.setProperty('--eui',clamp01(k).toFixed(3))}
  function uiAway(){body.classList.remove('ezoom');body.classList.add('emode')}
  function uiBack(){body.classList.remove('ezoom','emode')}
  function stop(){cancelAnimationFrame(raf);raf=0}
  function anim(c0,c1,ms,done,ease){stop();moving=true;const t0=performance.now(),e=ease||(k=>1-Math.pow(1-k,3));
    const f=()=>{const k=Math.min(1,(performance.now()-t0)/ms),q=e(k),L=(a,b)=>a+(b-a)*q;
      put({x:L(c0.x,c1.x),y:L(c0.y,c1.y),R:c0.R*Math.pow(c1.R/c0.R,q),lam:L(c0.lam,c1.lam),phi:L(c0.phi,c1.phi)});
      if(k<1)raf=requestAnimationFrame(f);else{raf=0;moving=false;done&&done()}};raf=requestAnimationFrame(f)}
  /* where the camera may rest: within the zoom limits, the whole planet centred once it fits, the middle of the screen on the Earth */
  function legal(c,ax,ay){const w=Wd(),h=Hd(),R=Math.max(Rfit(),Math.min(Rmax(),c.R)),k=R/c.R;ax=ax==null?w/2:ax;ay=ay==null?h/2:ay;
    let x=ax+(c.x-ax)*k,y=ay+(c.y-ay)*k;
    if(2*R<Math.min(w,h)*.97){x=w/2;y=h*.47}
    else{const dx=x-w/2,dy=y-h/2,d=Math.hypot(dx,dy),lim=R*.88;if(d>lim){x=w/2+dx/d*lim;y=h/2+dy/d*lim}}
    return{x,y,R,lam:c.lam,phi:Math.max(-PH,Math.min(PH,c.phi))}}
  function settle(ax,ay){const c=cam(),t=legal(c,ax,ay);
    if(Math.abs(t.x-c.x)+Math.abs(t.y-c.y)+Math.abs(t.R-c.R)+Math.abs(t.phi-c.phi)*300<1.5){moving=false;return}
    anim(c,t,420)}
  const dialCam=c0=>{const R1=RSK[level]*G.W;let dl=(HOME.lon*DEG-c0.lam)%(2*Math.PI);if(dl>Math.PI)dl-=2*Math.PI;if(dl<-Math.PI)dl+=2*Math.PI;
    return{x:Wd()/2,y:S.oy+LIMB+R1,R:R1,lam:c0.lam+dl,phi:-6*DEG}};
  function enter(){if(on)return;on=true;leaving=false;S.evOn=true;stop();
    clearTimeout(setPos.h);S.hm=null;Earth.fold();R0=S.Rs;put(cam());
    svg.style.transform='';svg.style.opacity='';
    body.classList.add('eon');ui(1);
    try{const a=document.activeElement;if(a&&a.blur&&a!==body)a.blur()}catch(_){}
    AU.tick();haptic()}
  function settled(){uiAway();
    const n=+ls.get('hx_ehint',0);if(n<3){ls.set('hx_ehint',n+1);hint.classList.add('on');clearTimeout(hint._t);hint._t=setTimeout(()=>hint.classList.remove('on'),3200)}}
  /* back into the dial: the planet drops into place while everything slides back down (a throw makes it quicker) */
  function exit(v){if(!on||leaving)return;leaving=true;stop();g=null;P.clear();hint.classList.remove('on');
    uiBack();AU.tick();haptic();
    const c0=cam(),ms=v?Math.max(300,Math.min(560,640-v*140)):620;
    anim(c0,dialCam(c0),ms,()=>{on=false;leaving=false;S.evOn=false;S.ox=0;body.classList.remove('eon');earthGeom(true);Earth.release();drawArc()},
      v?(k=>1-Math.pow(1-k,2.2)):null)}
  /* swiped up from today's dial: the planet rises and floats, whole, in the middle of the stars */
  function rise(){if(on||introOn)return;enter();const c0=cam(),R=Math.min(Wd()*.47,Hd()*.3);
    anim(c0,{x:Wd()/2,y:Hd()*.47,R,lam:c0.lam,phi:(HOME.lat-12)*DEG},700,null,k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2);uiAway();settled()}
  function zoomTo(c,x,y,f){const R=Math.min(Rmax(),c.R*f),k=R/c.R;anim(c,legal({...c,R,x:x+k*(c.x-x),y:y+k*(c.y-y)},x,y),400)}
  const onDisc=(x,y)=>{const c=cam();return Math.hypot(x-c.x,y-c.y)<c.R*1.02};
  /* the gesture: the same pointers whether they began on the dial or on the planet */
  function anchor(){const ps=[...P.values()],c=cam();
    if(ps.length>=2){const[a,b]=ps;g={n:2,d0:Math.max(24,Math.hypot(a.x-b.x,a.y-b.y)),m0:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},c0:c,m:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}}}
    else if(ps.length===1){const a=ps[0];g={n:1,p0:{x:a.x,y:a.y},c0:c,vx:0,vy:0,t:performance.now(),lx:a.x,ly:a.y,moved:false,
      sky:!onDisc(a.x,a.y),pull:false,was:g&&g.n===2}}
    else g=null}
  function move(){if(!g)return;const ps=[...P.values()];
    if(g.n===2&&ps.length>=2){const[a,b]=ps,d=Math.hypot(a.x-b.x,a.y-b.y),m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};g.m=m;
      const R=soft(g.c0.R*d/g.d0),k=R/g.c0.R;
      put({...g.c0,R,x:m.x+k*(g.c0.x-g.m0.x),y:m.y+k*(g.c0.y-g.m0.y)});
      if(g.dial&&!g.inView)ui(clamp01(1-Math.abs(Math.log(R/R0))/Math.log(1.4)));
      else if(R<Rfit()){g.inView=1;ui((Rfit()-R)/(Rfit()*.2)*.75)}           // squeezed smaller than the whole Earth: the app starts to come back
      else if(g.inView){ui(0)}}
    else if(g.n===1&&ps.length===1){const a=ps[0],now=performance.now(),dt=Math.max(4,now-g.t);
      g.vx=g.vx*.5+.5*(a.x-g.lx)/dt;g.vy=g.vy*.5+.5*(a.y-g.ly)/dt;g.t=now;g.lx=a.x;g.ly=a.y;
      const dx=a.x-g.p0.x,dy=a.y-g.p0.y;
      if(!g.moved){if(Math.hypot(dx,dy)<7)return;g.moved=true;g.pull=g.sky&&g.p0.y<Hd()*.2&&dy>Math.abs(dx)*1.3;g.p0={x:a.x,y:a.y};return}   // pulling the sky down only from the very top: a thumb resting higher up just turns the planet
      if(g.pull){const p=clamp01(dy/(Hd()*.42));put({...g.c0,y:g.c0.y+Math.max(0,dy)*.9,R:g.c0.R*(1-.18*p)});ui(p*.85);return}   // pulled down by the sky
      const R=g.c0.R;put({...g.c0,lam:g.c0.lam-dx/R,phi:softPhi(g.c0.phi+dy/R)})}}
  /* a flick keeps the planet turning, slowing like a globe on a good bearing */
  function fling(vx,vy){const R=S.Rs;let vl=-vx/R*1000,vp=vy/R*1000,lt=performance.now();if(Math.hypot(vl,vp)<.08){settle();return}
    moving=true;const f=()=>{const now=performance.now(),dt=Math.min(.05,(now-lt)/1000);lt=now;const c=cam();
      c.lam+=vl*dt;c.phi=c.phi+vp*dt;if(c.phi>PH||c.phi<-PH){c.phi=Math.max(-PH,Math.min(PH,c.phi));vp=0}put(c);
      const fr=Math.exp(-dt*3.2);vl*=fr;vp*=fr;if(Math.hypot(vl,vp)>.03)raf=requestAnimationFrame(f);else{raf=0;settle()}};stop();raf=requestAnimationFrame(f)}
  function lift(e){const p=P.get(e.pointerId);if(!p)return;e.stopPropagation();P.delete(e.pointerId);
    const was=g;
    if(P.size){anchor();if(g&&was)g.pinch=was.n===2?was:was.pinch;return}   // one finger of a pinch is up: the pinch is remembered
    g=null;if(leaving||!was)return;
    const pin=was.n===2?was:(!was.moved&&was.pinch)||null;                // what is ending is a pinch
    if(pin&&pin.dial&&!pin.inView){                                          // the pinch that pulled the planet out of the dial
      const k=S.Rs/R0;if(k>.86&&k<1.16){exit();return}settled();settle(pin.m.x,pin.m.y);return}
    if(pin){if(S.Rs<Rfit()*.86){exit();return}uiAway();settle(pin.m.x,pin.m.y);return}
    if(was.pinch){if(was.pinch.dial&&!was.pinch.inView)settled();else uiAway();settle();return}   // a finger kept turning it after a pinch
    const fast=performance.now()-was.t<90;
    if(was.pull){const p=(e.clientY-was.p0.y)/(Hd()*.42);if(p>.38||(fast&&was.vy>.6&&p>.12)){exit(Math.max(0,was.vy));return}
      uiAway();anim(cam(),legal(was.c0),380);return}
    if(was.moved){
      if(fast&&was.vy>1&&was.vy>Math.abs(was.vx)*2.4&&e.clientY-was.p0.y>Hd()*.22){exit(was.vy);return}   // thrown down — a long, fast throw, not a quick spin: back into the dial
      if(fast)fling(was.vx,was.vy);else settle();return}
    const now=performance.now();                           // a tap: two make a double-tap
    if(now-lastTap.t<330&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<44){lastTap.t=0;
      const c=cam();if(c.R<Rmax()*.62)zoomTo(c,e.clientX,e.clientY,2.2);else anim(c,legal({...c,R:Rfit()*1.08}),460);return}
    lastTap={t:now,x:e.clientX,y:e.clientY};settle()}
  /* fingers on the dial: if a second joins, the planet comes out */
  $('earthWrap').addEventListener('pointerdown',e=>{if(on||introOn||cube||!gest.contains(e.target)||e.pointerType==='mouse')return;
    pend.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pend.size>=2){e.stopPropagation();clearTimeout(holdT);
      if(drag){drag=null;svg.style.transform='';svg.style.opacity='';S.tExpo=1;snap()}
      enter();for(const[id,p]of pend)P.set(id,p);pend.clear();anchor();if(g)g.dial=true}},true);
  eg.addEventListener('pointerdown',e=>{if(!on||leaving)return;try{eg.setPointerCapture(e.pointerId)}catch(_){}
    stop();moving=true;P.set(e.pointerId,{x:e.clientX,y:e.clientY});anchor()});
  addEventListener('pointermove',e=>{const q=pend.get(e.pointerId);if(q){q.x=e.clientX;q.y=e.clientY}
    const p=P.get(e.pointerId);if(!p)return;e.stopPropagation();p.x=e.clientX;p.y=e.clientY;move()},true);
  addEventListener('pointerup',e=>{pend.delete(e.pointerId);lift(e)},true);
  addEventListener('pointercancel',e=>{pend.delete(e.pointerId);lift(e)},true);
  /* trackpads and mice: pinch (ctrl + wheel) on the dial brings it out; on the planet the wheel zooms */
  function wheel(e){e.preventDefault();e.stopImmediatePropagation();if(leaving)return;if(!on){enter();settled()}const c=cam(),k=Math.exp(-e.deltaY*(e.ctrlKey?.012:.0025));
    const R=Math.max(Rfit()*.9,Math.min(Rmax()*1.05,c.R*k)),q=R/c.R;put({...c,R,x:e.clientX+q*(c.x-e.clientX),y:e.clientY+q*(c.y-e.clientY)});
    clearTimeout(wq);wq=setTimeout(()=>settle(e.clientX,e.clientY),160)}
  gest.addEventListener('wheel',e=>{if(e.ctrlKey&&!introOn)wheel(e)},{passive:false,capture:true});
  eg.addEventListener('wheel',wheel,{passive:false});
  eg.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('keydown',e=>{if(on&&e.key==='Escape')exit()});
  /* Safari's own page zoom would fight the planet's: the app never zooms as a page */
  document.addEventListener('gesturestart',e=>e.preventDefault());
  return{busy:()=>on&&(moving||P.size>0),get on(){return on},exit,enter,rise}
})();
