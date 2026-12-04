/* ================= the planet, up close =================
   Two fingers on the Earth and it comes out of the dial: the app steps aside and the planet is yours. Pinch to zoom — from the
   whole Earth hanging in the real stars to a country filling the screen — one finger to turn it (it keeps turning a little when
   you let go), double-tap to zoom in where you tapped, Done to put it back. It is the same camera that draws the stars, so the
   sky turns and zooms with it. The zoom is a lens, not a flight: the picture grows about your fingers exactly like a photo. */
const EV=(()=>{
  const eg=$('eg'),done=$('eDone'),hint=$('eHint'),body=document.body,S=Earth.S;
  let on=false,moving=false,P=new Map(),pend=new Map(),g=null,raf=0,first=false,R0=1,lastTap={t:0,x:0,y:0},wq=0;
  const Wd=()=>innerWidth,Hd=()=>innerHeight;
  const Rfit=()=>Math.min(Wd(),Hd())*.42,Rmax=()=>Wd()*3.1,PH=80*DEG;
  const cam=()=>({x:Wd()/2+S.ox,y:S.oy+S.cy,R:S.Rs,lam:S.lam+S.sw,phi:S.phi});
  function put(c){S.sw=0;Earth.view({Rs:c.R,cy:c.y-S.oy,ox:c.x-Wd()/2,lam:c.lam,phi:c.phi,D:3.6})}
  const soft=R=>{const a=Rfit(),b=Rmax();return R<a?a-(a-R)*.3:R>b?b+(R-b)*.25:R};
  const softPhi=p=>p>PH?PH+(p-PH)*.25:p<-PH?-PH+(p+PH)*.25:p;
  const uiK=k=>Math.max(0,Math.min(1,1-Math.abs(Math.log(k))/Math.log(1.4)));
  function stop(){cancelAnimationFrame(raf);raf=0}
  function anim(c0,c1,ms,done){stop();moving=true;const t0=performance.now(),e=k=>1-Math.pow(1-k,3);
    const f=()=>{const k=Math.min(1,(performance.now()-t0)/ms),q=e(k),L=(a,b)=>a+(b-a)*q;
      put({x:L(c0.x,c1.x),y:L(c0.y,c1.y),R:c0.R*Math.pow(c1.R/c0.R,q),lam:L(c0.lam,c1.lam),phi:L(c0.phi,c1.phi)});
      if(k<1)raf=requestAnimationFrame(f);else{raf=0;moving=false;done&&done()}};raf=requestAnimationFrame(f)}
  /* where the camera may rest: never zoomed past the limits, the whole planet centred once it fits, the middle of the screen always on the Earth */
  function legal(c,ax,ay){const w=Wd(),h=Hd(),R=Math.max(Rfit(),Math.min(Rmax(),c.R)),k=R/c.R;ax=ax==null?w/2:ax;ay=ay==null?h/2:ay;
    let x=ax+(c.x-ax)*k,y=ay+(c.y-ay)*k;
    if(2*R<Math.min(w,h)*.97){x=w/2;y=h*.47}
    else{const dx=x-w/2,dy=y-h/2,d=Math.hypot(dx,dy),lim=R*.88;if(d>lim){x=w/2+dx/d*lim;y=h/2+dy/d*lim}}
    return{x,y,R,lam:c.lam,phi:Math.max(-PH,Math.min(PH,c.phi))}}
  function settle(ax,ay){const c=cam(),t=legal(c,ax,ay);
    if(Math.abs(t.x-c.x)+Math.abs(t.y-c.y)+Math.abs(t.R-c.R)+Math.abs(t.phi-c.phi)*300<1.5){moving=false;return}
    anim(c,t,420)}
  function enter(){if(on)return;on=true;S.evOn=true;stop();
    clearTimeout(setPos.h);S.hm=null;Earth.fold();R0=S.Rs;put(cam());
    body.classList.add('ezoom');body.style.setProperty('--eui','1');
    try{const a=document.activeElement;if(a&&a.blur&&a!==body)a.blur()}catch(_){}
    AU.tick();haptic()}
  function stay(){body.classList.remove('ezoom');body.classList.add('emode');
    const n=+ls.get('hx_ehint',0);if(n<3){ls.set('hx_ehint',n+1);hint.classList.add('on');clearTimeout(hint._t);hint._t=setTimeout(()=>hint.classList.remove('on'),2800)}}
  function exit(){if(!on||exit.go)return;exit.go=1;stop();g=null;P.clear();hint.classList.remove('on');
    body.classList.remove('emode','ezoom');AU.tick();haptic();
    const c0=cam(),R1=RSK[level]*G.W;let dl=(HOME.lon*DEG-c0.lam)%(2*Math.PI);if(dl>Math.PI)dl-=2*Math.PI;if(dl<-Math.PI)dl+=2*Math.PI;
    anim(c0,{x:Wd()/2,y:S.oy+LIMB+R1,R:R1,lam:c0.lam+dl,phi:-6*DEG},640,()=>{on=false;S.evOn=false;exit.go=0;S.ox=0;earthGeom(true);Earth.release();drawArc()})}
  function zoomTo(c,x,y,f){const R=Math.min(Rmax(),c.R*f),k=R/c.R;anim(c,legal({...c,R,x:x+k*(c.x-x),y:y+k*(c.y-y)},x,y),400)}
  /* the gesture: the same pointers whether they began on the dial or on the planet */
  function anchor(){const ps=[...P.values()],c=cam();
    if(ps.length>=2){const[a,b]=ps;g={n:2,d0:Math.max(24,Math.hypot(a.x-b.x,a.y-b.y)),m0:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},c0:c,m:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}}}
    else if(ps.length===1){const a=ps[0];g={n:1,p0:{x:a.x,y:a.y},c0:c,vx:0,vy:0,t:performance.now(),lx:a.x,ly:a.y,moved:false,t0:performance.now(),was:g&&g.n===2}}
    else g=null}
  function move(){if(!g)return;const ps=[...P.values()];
    if(g.n===2&&ps.length>=2){const[a,b]=ps,d=Math.hypot(a.x-b.x,a.y-b.y),m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};g.m=m;
      const R=soft(g.c0.R*d/g.d0),k=R/g.c0.R;
      put({...g.c0,R,x:m.x+k*(g.c0.x-g.m0.x),y:m.y+k*(g.c0.y-g.m0.y)});
      if(body.classList.contains('ezoom'))body.style.setProperty('--eui',uiK(R/R0).toFixed(3))}
    else if(g.n===1&&ps.length===1){const a=ps[0],now=performance.now(),dt=Math.max(4,now-g.t);
      g.vx=g.vx*.5+.5*(a.x-g.lx)/dt;g.vy=g.vy*.5+.5*(a.y-g.ly)/dt;g.t=now;g.lx=a.x;g.ly=a.y;
      const dx=a.x-g.p0.x,dy=a.y-g.p0.y;if(!g.moved&&Math.hypot(dx,dy)>7){g.moved=true;g.p0={x:a.x,y:a.y};return}
      if(g.moved){const R=g.c0.R;put({...g.c0,lam:g.c0.lam-dx/R,phi:softPhi(g.c0.phi+dy/R)})}}}
  /* a flick keeps the planet turning, slowing like a globe on a good bearing */
  function fling(vx,vy){const R=S.Rs;let vl=-vx/R*1000,vp=vy/R*1000,lt=performance.now();if(Math.hypot(vl,vp)<.08){settle();return}
    moving=true;const f=()=>{const now=performance.now(),dt=Math.min(.05,(now-lt)/1000);lt=now;const c=cam();
      c.lam+=vl*dt;c.phi=c.phi+vp*dt;if(c.phi>PH||c.phi<-PH){c.phi=Math.max(-PH,Math.min(PH,c.phi));vp=0}put(c);
      const fr=Math.exp(-dt*3.2);vl*=fr;vp*=fr;if(Math.hypot(vl,vp)>.03)raf=requestAnimationFrame(f);else{raf=0;settle()}};stop();raf=requestAnimationFrame(f)}
  function lift(e){const p=P.get(e.pointerId);if(!p)return;e.stopPropagation();P.delete(e.pointerId);
    const was=g;if(P.size){anchor();return}g=null;
    if(!body.classList.contains('emode')){                 // the pinch that pulled the planet out of the dial
      const k=S.Rs/R0;if(k>.86&&k<1.16){exit();return}stay();settle(was&&was.m?was.m.x:null,was&&was.m?was.m.y:null);return}
    if(!was)return;
    if(was.n===2){settle(was.m.x,was.m.y);return}
    if(was.moved){if(performance.now()-was.t<90)fling(was.vx,was.vy);else settle();return}
    if(was.was){settle();return}                          // the last finger of a pinch is not a tap
    const now=performance.now();                           // a tap: two make a double-tap
    if(now-lastTap.t<330&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<44){lastTap.t=0;
      const c=cam();if(c.R<Rmax()*.62)zoomTo(c,e.clientX,e.clientY,2.2);else anim(c,legal({...c,R:Rfit()*1.08}),460);return}
    lastTap={t:now,x:e.clientX,y:e.clientY};settle()}
  /* fingers on the dial: if a second joins, the planet comes out */
  $('earthWrap').addEventListener('pointerdown',e=>{if(on||introOn||cube||!gest.contains(e.target)||e.pointerType==='mouse')return;
    pend.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pend.size>=2){e.stopPropagation();clearTimeout(holdT);
      if(drag){drag=null;svg.style.transform='';svg.style.opacity='';S.tExpo=1;snap()}
      enter();for(const[id,p]of pend)P.set(id,p);pend.clear();anchor()}},true);
  eg.addEventListener('pointerdown',e=>{if(!on||exit.go)return;try{eg.setPointerCapture(e.pointerId)}catch(_){}
    stop();moving=true;P.set(e.pointerId,{x:e.clientX,y:e.clientY});anchor()});
  addEventListener('pointermove',e=>{const q=pend.get(e.pointerId);if(q){q.x=e.clientX;q.y=e.clientY}
    const p=P.get(e.pointerId);if(!p)return;e.stopPropagation();p.x=e.clientX;p.y=e.clientY;move()},true);
  addEventListener('pointerup',e=>{pend.delete(e.pointerId);lift(e)},true);
  addEventListener('pointercancel',e=>{pend.delete(e.pointerId);lift(e)},true);
  /* trackpads and mice: pinch (ctrl + wheel) on the dial brings it out; on the planet the wheel zooms */
  function wheel(e){e.preventDefault();e.stopImmediatePropagation();if(!on){enter();stay()}const c=cam(),k=Math.exp(-e.deltaY*(e.ctrlKey?.012:.0025));
    const R=Math.max(Rfit()*.9,Math.min(Rmax()*1.05,c.R*k)),q=R/c.R;put({...c,R,x:e.clientX+q*(c.x-e.clientX),y:e.clientY+q*(c.y-e.clientY)});
    clearTimeout(wq);wq=setTimeout(()=>settle(e.clientX,e.clientY),160)}
  gest.addEventListener('wheel',e=>{if(e.ctrlKey&&!introOn)wheel(e)},{passive:false,capture:true});
  eg.addEventListener('wheel',wheel,{passive:false});
  eg.addEventListener('contextmenu',e=>e.preventDefault());
  done.addEventListener('click',exit);
  addEventListener('keydown',e=>{if(on&&e.key==='Escape')exit()});
  /* Safari's own page zoom would fight the planet's: the app never zooms as a page */
  document.addEventListener('gesturestart',e=>e.preventDefault());
  return{busy:()=>on&&(moving||P.size>0),get on(){return on},exit,enter}
})();
