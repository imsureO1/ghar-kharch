/* ================= planet dial + water lens ================= */
const svg=$('svg'),gest=$('gest');
const LIMB=80;                                   // y of the planet's top edge inside the stage
const SPS=[44,62,50,58];let SP=44;                // arc length between numbers, per level
const SPIN=[8*DEG,12*DEG,12*DEG,12*DEG];          // how far the Earth turns per step (forward = eastward); it always comes back home
const RSK=[.80,.64,.5,.38];                       // planet radius as a share of the screen width, per level
let G={W:0,SH:0};
function layout(){const W=document.documentElement.clientWidth||innerWidth;
  let SH=Math.round(Math.max(300,Math.min(400,innerHeight*.43)));
  /* on a short screen the dial gives way, so it never covers the box where you type an expense */
  /* where a thing's bottom edge sits in the page, whatever is moving it (the offsets, not the drawn box, which may be mid-slide) */
  const pageBot=el=>{if(!el||!el.offsetHeight)return 0;let b=el.offsetHeight;for(let e=el;e&&e!==document.body;e=e.offsetParent){b+=e.offsetTop;if(e.id==='deck')break}return b};
  const wl=document.querySelector('.face.cur .well')||document.querySelector('.well');let bot=pageBot(wl);
  if(bot){const room=Math.floor(innerHeight-bot-12);if(room<SH)SH=Math.max(216,room)
    bot=Math.max(bot,pageBot($('go')))}   // the mic is a little taller than the box
  G={W,SH};document.documentElement.style.setProperty('--eh',SH+'px');
  /* the note that comes up after a save (with Undo) sits just above the Earth — but on a short phone that is right on top of the
     typing box and the mic, and the next tap on the mic would undo the expense just saved. There it comes up just below the box. */
  const de=document.documentElement,low=bot>0&&innerHeight-(SH+10)-72<bot+12;de.classList.toggle('tlow',low);if(low)de.style.setProperty('--tt',(bot+12)+'px');
  $('dots').style.top=(LIMB+14)+'px';
  stageTop=innerHeight-SH;Earth.S.oy=stageTop;requestAnimationFrame(()=>{const r=$('earthWrap').getBoundingClientRect();if(r.height)stageTop=r.top;Earth.S.oy=stageTop;drawArc()});
  earthGeom(!layout.done);layout.done=1;drawArc()}
function earthGeom(instant){const R=RSK[level]*G.W;Earth.geom(R,LIMB+R,instant)}
Earth.S.onGeom=()=>drawArc();
/* totals per dial step, cached until rows / filter / level change */
let TOT=null;
function keyOf(lv,d){if(lv===0)return iso(d);if(lv===1)return iso(wkStart(d));if(lv===2)return d.getFullYear()+'-'+p2(d.getMonth()+1);return String(d.getFullYear())}
function totals(){if(TOT&&TOT.lv===level&&TOT.f===filt&&TOT.n===rows)return TOT;const m=new Map();
  rows.forEach(r=>{if(isT(r)||(filt&&r.who!==filt)||!r.d)return;const k=keyOf(level,fromIso(r.d));m.set(k,(m.get(k)||0)+r.amt)});
  const v=[...m.values()].sort((a,b)=>a-b);const p=v.length?v[Math.min(v.length-1,Math.floor(v.length*.9))]:1;
  TOT={lv:level,f:filt,n:rows,m,p:Math.max(1,p)};return TOT}
const stepVal=i=>i>0?0:(totals().m.get(keyOf(level,period(level,i).s))||0);
/* the water drop. A capsule of water resting on the dial. Inside it the dial is magnified about the drop's centre (×1.65 in the middle,
   easing to ×1 at the wall), and — exactly like a finger dipped into a glass of water — whatever lies under the outer quarter of the drop
   is bent out of view: a number crossing the wall shows its outside half at normal size and its inside half bigger and displaced, so the
   picture breaks at the water line. Everything under the drop goes through the same optics: numbers, weekday letters, ticks and the stars behind. */
const LENS={w:68,h:46,M0:1.6,S1:.76};
const LB=LENS.S1*LENS.M0-1;                        // shape factor so the wall shows the source at 76 % of the radius
const lensS=t=>t*(1+LB*t*t)/LENS.M0;               // image (−1…1 at the wall) → where that light really comes from
const lensDS=t=>(1+3*LB*t*t)/LENS.M0;
function lensT(s){let t=s*LENS.M0;for(let k=0;k<5;k++)t-=(lensS(t)-s)/lensDS(t);return t}
let lensWob={sx:1,sy:1,tx:0};
let STARS=[],starPar=0,stageTop=0;            // the star field (filled by the stars section) and where the stage sits on screen
const f2=v=>v.toFixed(2);
function drawArc(){const W=G.W,SH=G.SH;if(!W)return;
  const Rs=Earth.S.Rs,cy=Earth.S.cy,cx=W/2;
  const Rd=Rs+30,Rn=Rd+21,Rw=Rd+36,Rl=Rn+6;          // tick base · number centre · weekday · drop centre
  const step=SP/Rn,maxT=Math.min(1.45,Math.asin(Math.min(1,(W/2+30)/Rn))),T=totals();
  const n=Math.ceil(maxT/step)+1,c=Math.round(pos);
  const wb=lensWob,hw=LENS.w/2*wb.sx,hh=LENS.h/2*wb.sy,lx=cx+wb.tx,ly=cy-Rl;
  const now=performance.now()/1000,rip=RM?0:Math.min(1.6,Math.abs(velNow)*.12);
  /* polar dial point → its image through the drop: [x, y, jx, jy] (jx, jy = local magnification), or null when it can't be seen in the drop */
  const img=(R,th)=>{const X=R*Math.sin(th)-wb.tx,Y=Rl-R*Math.cos(th),u=X/hw,v=Y/hh;if(Math.abs(u)>1.45||Math.abs(v)>1.45)return null;
    const tu=lensT(u),tv=lensT(v),x=lx+hw*tu,y=ly+hh*tv+Math.sin(x*.19+now*12)*rip*Math.max(0,1-tv*tv);return[x,y,1/lensDS(tu),1/lensDS(tv)]};
  const mtx=(p,th)=>{const cs=Math.cos(th),sn=Math.sin(th);return `matrix(${(p[2]*cs).toFixed(4)} ${(p[3]*sn).toFixed(4)} ${(-p[2]*sn).toFixed(4)} ${(p[3]*cs).toFixed(4)} ${f2(p[0])} ${f2(p[1])})`};
  let base='',mag='';
  for(let i=Math.floor(pos)-n;i<=Math.ceil(pos)+n;i++){
    for(const h of [0,.5]){const v=i+h;if(v>3||v<-MAX[level])continue;const fut=v>0;
      const th=(v-pos)*step;if(Math.abs(th)>maxT)continue;
      const op=Math.max(0,1-Math.pow(Math.abs(th)/maxT,2.4)*.95)*(fut?.32:1),deg=(th*180/Math.PI).toFixed(3);
      const near=Math.abs(Rn*th)<hw*1.9;
      if(h){base+=`<line transform="rotate(${deg} ${cx} ${cy})" x1="${cx}" y1="${cy-Rd}" x2="${cx}" y2="${cy-Rd-4}" stroke="#fff" stroke-opacity="${(op*.38).toFixed(2)}" stroke-width="1"/>`;
        if(near){const a=img(Rd,th),b=img(Rd+4,th);if(a&&b)mag+=`<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="#fff" stroke-opacity="${(op*.38).toFixed(2)}" stroke-width="${f2(1*a[2])}"/>`}
        continue}
      const isC=i===c,val=fut?0:(T.m.get(keyOf(level,period(level,i).s))||0);
      let g=`<g transform="rotate(${deg} ${cx} ${cy})" opacity="${op.toFixed(2)}">`;
      if(val>0){const bh=4+Math.min(1,Math.sqrt(val/T.p))*(Rd-Rs-11);
        g+=`<line x1="${cx}" y1="${cy-Rs-5}" x2="${cx}" y2="${(cy-Rs-5-bh).toFixed(1)}" stroke="#fff" stroke-opacity="${isC?.95:.5}" stroke-width="2.2" stroke-linecap="round"/>`}
      const tc='#fff',to=isC?1:.8,tw=isC?1.8:1.3;
      g+=`<line x1="${cx}" y1="${cy-Rd}" x2="${cx}" y2="${cy-Rd-8}" stroke="${tc}" stroke-opacity="${to}" stroke-width="${tw}" stroke-linecap="round"/>`;
      const [t1,t2]=tickLabel(level,i);
      g+=`<text class="dn${isC?' c':''}" x="${cx}" y="${(cy-Rn+4.6).toFixed(1)}">${esc(t1)}</text>`;
      if(t2)g+=`<text class="dw" x="${cx}" y="${(cy-Rw+3.4).toFixed(1)}">${esc(t2)}</text>`;
      base+=g+'</g>';
      if(!near)continue;
      /* the same marks seen through the water */
      let m=`<g opacity="${op.toFixed(2)}">`;
      const a=img(Rd,th),b=img(Rd+8,th);
      if(a&&b)m+=`<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="${tc}" stroke-opacity="${to}" stroke-width="${f2(tw*a[2])}" stroke-linecap="round"/>`;
      const pn=img(Rn,th);if(pn)m+=`<text class="dn${isC?' c':''}" transform="${mtx(pn,th)}" x="0" y="4.6">${esc(t1)}</text>`;
      if(t2){const pw=img(Rw,th);if(pw)m+=`<text class="dw" transform="${mtx(pw,th)}" x="0" y="3.4">${esc(t2)}</text>`}
      mag+=m+'</g>'}}
  /* stars behind the drop, refracted the same way (the unbent ones are hidden by the water body) */
  const so=-starPar-stageTop;let st='';
  for(const s of STARS){const y=s.y+so;if(Math.abs(s.x-lx)>hw*1.5||Math.abs(y-ly)>hh*1.5)continue;
    const u=(s.x-lx)/hw,v=(y-ly)/hh;if(Math.abs(u)>1.4||Math.abs(v)>1.4)continue;const tu=lensT(u),tv=lensT(v);if(Math.abs(tu)>1.05||Math.abs(tv)>1.05)continue;
    const k=Math.sqrt(1/lensDS(tu)/lensDS(tv));st+=`<circle cx="${f2(lx+hw*tu)}" cy="${f2(ly+hh*tv)}" r="${f2(s.r*k)}" fill="${s.c}" fill-opacity="${s.a.toFixed(2)}"/>`}
  const lt=`translate(${f2(lx)} ${f2(ly)}) scale(${wb.sx.toFixed(3)} ${wb.sy.toFixed(3)})`,w=LENS.w/2,h=LENS.h/2;
  svg.setAttribute('viewBox',`0 0 ${W} ${SH}`);
  svg.innerHTML=`<defs>
<clipPath id="lc"><rect transform="${lt}" x="${-w}" y="${-h}" width="${LENS.w}" height="${LENS.h}" rx="${h}"/></clipPath>
<mask id="lm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${SH}"><rect width="${W}" height="${SH}" fill="#fff"/><rect transform="${lt}" x="${-w}" y="${-h}" width="${LENS.w}" height="${LENS.h}" rx="${h}" fill="#000"/></mask>
<linearGradient id="lr" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".42" stop-color="#fff" stop-opacity=".12"/><stop offset=".8" stop-color="#cfe6ff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity=".62"/></linearGradient>
<linearGradient id="ls" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="lt2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".055"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="lk" cx=".5" cy="1" r=".6"><stop offset="0" stop-color="#e8f3ff" stop-opacity=".09"/><stop offset="1" stop-color="#e8f3ff" stop-opacity="0"/></radialGradient>
</defs>
<g mask="url(#lm)">${base}</g>
<g clip-path="url(#lc)"><rect transform="${lt}" x="${-w}" y="${-h}" width="${LENS.w}" height="${LENS.h}" rx="${h}" fill="#000" fill-opacity=".86"/>${st}${mag}
<g transform="${lt}"><rect x="${-w+1.6}" y="${-h+1.6}" width="${LENS.w-3.2}" height="${LENS.h-3.2}" rx="${h-1.6}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="2.6"/>
<rect x="${-w}" y="${-h}" width="${LENS.w}" height="${LENS.h}" rx="${h}" fill="url(#lk)"/><rect x="${-w}" y="${-h}" width="${LENS.w}" height="${LENS.h}" rx="${h}" fill="url(#lt2)"/></g></g>
<g transform="${lt}"><rect x="${-w+.5}" y="${-h+.5}" width="${LENS.w-1}" height="${LENS.h-1}" rx="${h-.5}" fill="none" stroke="url(#lr)" stroke-width="1"/>
<path d="M${-w+9} ${-h+5.5} Q${-w+16} ${-h+1.9} ${-4} ${-h+1.7}" stroke="url(#ls)" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<path d="M${w-14} ${h-2.2} Q${w-6} ${h-4} ${w-3.2} ${h-9}" stroke="#fff" stroke-opacity=".28" stroke-width="1" fill="none" stroke-linecap="round"/></g>`}
addEventListener('resize',()=>{clearTimeout(layout._t);layout._t=setTimeout(layout,120)});
let drag=null,anim=0,lastI=0,lastHalf=0,lp=0,lt=0,wobT=0,velNow=0,lastSpin=0,holdT=0,lastTap={t:0,x:0,y:0};
function lensFlow(){const now=performance.now(),dt=Math.max(8,now-lt),v=(pos-lp)/dt*1000;lp=pos;lt=now;velNow=v;if(RM)return;
  const s=Math.min(.22,Math.abs(v)*.016);lensWob={sx:1+s,sy:1-s*.5,tx:Math.max(-8,Math.min(8,-v*.9))};
  clearTimeout(wobT);wobT=setTimeout(settleLens,90)}
function settleLens(){const t0=performance.now(),a={...lensWob};const f=()=>{const k=Math.min(1,(performance.now()-t0)/520);const e=1-Math.exp(-6*k)*Math.cos(9*k);
    lensWob={sx:a.sx+(1-a.sx)*e,sy:a.sy+(1-a.sy)*e,tx:a.tx*(1-e)};velNow*=.8;drawArc();if(k<1)requestAnimationFrame(f);else{velNow=0;lensWob={sx:1,sy:1,tx:0};drawArc()}};requestAnimationFrame(f)}
function setPos(p){const was=pos;pos=Math.max(-MAX[level],Math.min(0,p));const dp=pos-was;
  if(dp&&!introOn){Earth.spin(-dp*SPIN[level]);clearTimeout(setPos.h);setPos.h=setTimeout(()=>{if(!drag&&!introOn)Earth.home(1700)},1300)}   // the planet turns with the dial, then comes home to Gwalior
  
  lensFlow();drawArc();
  const r=Math.round(pos);if(r!==lastI){lastI=r;if(userMoved){AU.tick(Math.abs(velNow)>18);haptic()}render()}
  if(userMoved)lastSpin=performance.now();
  if((pos===0||pos===-MAX[level])&&was!==pos&&userMoved&&Math.abs(dp)>.001)haptic()}
function snap(){cancelAnimationFrame(anim);const t=Math.round(pos);const f=()=>{const d=t-pos;if(Math.abs(d)<.01){setPos(t);return}setPos(pos+d*.24);anim=requestAnimationFrame(f)};f()}
function tween(to,ms,ease,done){cancelAnimationFrame(anim);const from=pos,t0=performance.now();const f=()=>{const k=Math.min(1,(performance.now()-t0)/ms);setPos(from+(to-from)*ease(k));if(k<1)anim=requestAnimationFrame(f);else done&&done()};f()}
const easeIO=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
function goToday(){userMoved=false;AU.tick();haptic();Earth.pulse();
  const dist=Math.abs(pos);tween(0,Math.min(1400,480+dist*6),easeIO,()=>{clearTimeout(setPos.h);Earth.home(1200)})}
/* zooming out remembers the day you were on; zooming back in returns to it (else to today, if it is in view, else to the start)
   — out to the year and back no longer lands on the 1st of January */
let zAnchor=null;
function zoom(nl){if(nl<0||nl>3||nl===level)return;AU.tick();haptic();
  const P=period(level,Math.round(pos)),out=nl>level;let d=P.s;
  if(out){if(!zAnchor)zAnchor=P.s}
  else{const T=new Date();T.setHours(0,0,0,0);if(zAnchor&&zAnchor>=P.s&&zAnchor<P.e)d=zAnchor;else if(T>=P.s&&T<P.e)d=T}
  level=nl;SP=SPS[nl];pos=idxOf(level,d);lastI=Math.round(pos);TOT=null;earthGeom(false);if(nl===0)zAnchor=null;
  if(!RM&&svg.animate)svg.animate([{opacity:.25,filter:'blur(3px)'},{opacity:1,filter:'blur(0)'}],{duration:420,easing:'ease-out'});
  drawArc();render()}
function tapRipple(x,y,big){const d=document.createElement('div');d.className='tapr';d.style.left=x+'px';d.style.top=y+'px';document.body.appendChild(d);
  if(d.animate)d.animate([{transform:'scale(.4)',opacity:1},{transform:`scale(${big?7:4.5})`,opacity:0}],{duration:big?900:650,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=()=>d.remove();else setTimeout(()=>d.remove(),700)}
gest.addEventListener('pointerdown',e=>{if(e.button>0)return;cancelAnimationFrame(anim);userMoved=true;AU.unlock();
  drag={x:e.clientX,y:e.clientY,p:pos,mode:null,t:performance.now(),lx:e.clientX,v:0,t0:performance.now()};try{gest.setPointerCapture(e.pointerId)}catch(_){}
  clearTimeout(holdT);holdT=setTimeout(()=>{if(drag&&!drag.mode){drag.mode='hold';AU.tick();haptic();tapRipple(drag.x,drag.y,true);
    const {s,e:en}=period(level,Math.round(pos));openRepRange(iso(s),iso(addD(en,-1)),filt,gest)}},560)});
gest.addEventListener('pointermove',e=>{if(!drag||drag.mode==='hold')return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.mode&&Math.hypot(dx,dy)>8){drag.mode=Math.abs(dy)>Math.abs(dx)*1.2?'v':'h';clearTimeout(holdT)}
  if(drag.mode==='h'){const now=performance.now();drag.v=(e.clientX-drag.lx)/Math.max(1,now-drag.t);drag.t=now;drag.lx=e.clientX;setPos(drag.p-dx/SP)}
  if(drag.mode==='v'){const k=Math.max(-1,Math.min(1,dy/70));svg.style.transform=`translateY(${k*16}px)`;svg.style.opacity=1-Math.abs(k)*.35;Earth.S.tExpo=1+k*.12;
    if(level===0){const R=RSK[0]*G.W;Earth.geom(R,LIMB+R+Math.max(-110,Math.min(0,dy*.5)),false)}}});   // on today's dial the planet lifts with the finger: let go high enough and it rises
function gEnd(e){clearTimeout(holdT);if(!drag)return;const dy=e.clientY-drag.y,m=drag.mode,v=drag.v,dur=performance.now()-drag.t0;drag=null;
  svg.style.transform='';svg.style.opacity='';Earth.S.tExpo=1;
  if(m==='hold')return;
  if(m==='v'){if(dy>40){earthGeom(false);zoom(level+1)}else if(dy<-40){if(level===0)EV.rise();else zoom(level-1)}else earthGeom(false);return}
  if(m==='h'){if(Math.abs(v)>.3){let vel=-v*16/SP;const f=()=>{vel*=.935;setPos(pos+vel);if(Math.abs(vel)>.02&&pos>-MAX[level]&&pos<0)anim=requestAnimationFrame(f);else snap()};anim=requestAnimationFrame(f);return}
    snap();return}
  const now=performance.now();
  if(now-lastTap.t<320&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<40){lastTap.t=0;tapRipple(e.clientX,e.clientY,true);goToday();return}
  lastTap={t:now,x:e.clientX,y:e.clientY};
  const r=gest.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,cy=Earth.S.cy,Rn=Earth.S.Rs+51;
  if(y<LIMB-6&&dur<400){const th=Math.atan2(x-G.W/2,cy-y),off=Math.round(th*Rn/SP);if(off){setPos(pos+off);snap()}}
  else tapRipple(e.clientX,e.clientY,false)}
gest.addEventListener('pointerup',gEnd);gest.addEventListener('pointercancel',e=>{clearTimeout(holdT);if(drag&&drag.mode==='h')gEnd(e);else{drag=null;svg.style.transform='';svg.style.opacity=''}});
gest.addEventListener('contextmenu',e=>e.preventDefault());
gest.addEventListener('wheel',e=>{e.preventDefault();userMoved=true;setPos(pos+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)/SP*.6);clearTimeout(gest._w);gest._w=setTimeout(snap,130)},{passive:false});

