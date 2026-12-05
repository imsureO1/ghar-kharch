/* ================= the planet turns =================
   The Earth keeps turning — calm, but fast enough to see. Tilt the phone and it rolls the way the phone leans, like a ball
   on a tray: lean right and it turns right, faster the more you lean; lean left and it turns back the other way. Lying on
   your side with the phone, it turns towards that side. Settings › Earth: "Earth turns" stops it, "Turns with tilt" makes it
   ignore the tilt. (An iPhone asks once to allow Motion & Orientation; until then — or if not allowed — it turns slowly.) */
const TURN=(()=>{
  const S=Earth.S,BASE=1.6*DEG,FAST=8*DEG;               // radians a second: the slow turn, and full lean
  let on=ls.get('hx_spin',true),tilt=ls.get('hx_tilt',true),gam=0,has=false,asked=false,w=-BASE,q=0,lt=0;
  function listen(){if(listen.done)return;listen.done=1;
    addEventListener('deviceorientation',e=>{if(e.gamma==null)return;has=true;gam=e.gamma})}
  /* the permission has to come from a tap (an iPhone only asks then) */
  async function ask(){if(asked||!tilt||!on)return;asked=true;const D=window.DeviceOrientationEvent;
    if(D&&typeof D.requestPermission==='function'){try{if(await D.requestPermission()==='granted')listen()}catch(e){asked=false}}
    else listen()}
  const tap=()=>{if(!introOn)ask()};
  document.addEventListener('click',tap,true);document.addEventListener('touchend',tap,{capture:true,passive:true});
  listen();   // already allowed (or no permission needed): the tilt comes in straight away; otherwise the first tap asks
  function loop(ts){requestAnimationFrame(loop);const now=ts/1000,dt=Math.min(.1,lt?now-lt:.016);lt=now;
    /* which way, how fast: a slight lean changes nothing; 6°–40° of lean takes it from the slow turn to full speed that way */
    const k=tilt&&has?Math.max(0,Math.min(1,(Math.abs(gam)-6)/34)):0,dir=gam>0?1:-1;
    const target=-(BASE*(1-k)+FAST*k*dir);               // surface moving right = longitude under the camera going down
    w+=(target-w)*Math.min(1,dt*1.5);                     // a heavy ball: it gathers speed and slows down smoothly
    /* hold still while a finger (or the opening shot, or a turn of the dial) is moving it */
    const hold=!on||introOn||!!drag||!!cube||!!cubeRaf||!!S.hm||(typeof EV!=='undefined'&&EV.busy())||document.hidden;
    q+=((hold?1:0)-q)*Math.min(1,dt*(hold?8:1.2));
    S.idle=w;S.quiet=q;
    if(Math.abs(w)*(1-q)>3*DEG)S.boost=Math.max(S.boost,.12)}   // turning fast: every frame drawn, so it stays smooth
  requestAnimationFrame(loop);
  return{get on(){return on},get tilt(){return tilt},get sensing(){return has},get dbg(){return{w:+(w/DEG).toFixed(2),gam,has,q:+q.toFixed(2)}},
    setOn(v){on=!!v;ls.set('hx_spin',on);if(on)ask()},setTilt(v){tilt=!!v;ls.set('hx_tilt',tilt);if(tilt){asked=false;ask()}}}
})();
