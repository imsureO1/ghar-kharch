/* ================= living glass =================
   Everything you can touch is a little liquid. A button gives under the finger — more on the side you press — leans after the
   finger while you hold it, and when you let go it springs back with a short soft wobble, like a drop settling. Switches stretch
   like a bead of water as they slide. When the page is thrown, the cards trail a moment behind each other and close up again.
   All of it moves only `scale` and `translate`, so it never fights the layout or the other animations. */
const LIVE_SEL='.go,.btn,.cb,.ch button,.pre button,.pp button,.pk,.del,#undo,.sb button,.ct,.ich,.well,.mi,.tg';
const live=new Map();let liveRaf=0,liveHeal=()=>{};
const LK=['sx','sy','tx','ty'];
function liveOf(el){let s=live.get(el);if(!s){s={sx:1,sy:1,tx:0,ty:0,v:{sx:0,sy:0,tx:0,ty:0},T:{sx:1,sy:1,tx:0,ty:0},K:30,Z:.7,t:performance.now(),down:false};live.set(el,s)}return s}
function liveStep(now){liveRaf=0;let any=false;
  live.forEach((s,el)=>{const dt=Math.min(.032,Math.max(.001,(now-s.t)/1000));s.t=now;
    const n=Math.ceil(dt/.006),h=dt/n;               // small steps: a stiff spring stays calm even when a frame comes late
    for(let i=0;i<n;i++)for(const k of LK){const a=-s.K*s.K*(s[k]-s.T[k])-2*s.Z*s.K*s.v[k];s.v[k]+=a*h;s[k]+=s.v[k]*h}
    if(!s.down&&LK.every(k=>Math.abs(s[k]-s.T[k])<.0006&&Math.abs(s.v[k])<.004)){el.style.scale='';el.style.translate='';live.delete(el);return}
    el.style.scale=s.sx.toFixed(4)+' '+s.sy.toFixed(4);el.style.translate=s.tx.toFixed(2)+'px '+s.ty.toFixed(2)+'px';any=true});
  if(any)liveRaf=requestAnimationFrame(liveStep)}
function liveKick(){if(!liveRaf)liveRaf=requestAnimationFrame(liveStep)}
if(!RM){document.body.classList.add('live');
  document.addEventListener('pointerdown',e=>{const el=e.target.closest&&e.target.closest(LIVE_SEL);if(!el||el.disabled)return;
    const r=el.getBoundingClientRect(),big=r.width*r.height>12000,s=liveOf(el);
    const fx=Math.max(-1,Math.min(1,((e.clientX-r.left)/r.width-.5)*2)),fy=Math.max(-1,Math.min(1,((e.clientY-r.top)/r.height-.5)*2));
    const d=big?.012:.045;   // Apple-calm: a slight give, no squash
    s.down=true;s.K=2*Math.PI/.2;s.Z=.8;s.r=r;s.x0=e.clientX;s.y0=e.clientY;s.big=big;s.fx=fx;s.fy=fy;
    /* pressed: it dips in, a touch more on the side the finger is on, and drifts a pixel or two toward it */
    s.T={sx:1-d,sy:1-d,tx:0,ty:0};
    /* the mic presses like a switch's knob: it swells into a clear lens, with the switch's tick */
    if(el.matches('.go')){s.knob=true;s.K=2*Math.PI/.16;s.Z=.7;s.T={sx:1.14,sy:1.14,tx:0,ty:0};el.classList.add('knob');
      /* and the switch's tick. An iPhone only lets it play while a tap counts as a real touch — the finger lifting does, the finger
         landing may not — so it plays now if it can, else the moment the finger lifts */
      const ua=navigator.userActivation;if(!ua||ua.isActive){try{haptic()}catch(_){}}else s.tickUp=true}
    liveKick()},{passive:true,capture:true});
  document.addEventListener('pointermove',e=>{live.forEach(s=>{if(!s.down)return;const dx=e.clientX-s.x0,dy=e.clientY-s.y0,m=s.big?.008:.02;
      if(s.knob){/* the mic's lens clings to the finger like a drop of water: it follows a little and stretches toward it */
        const d=Math.hypot(dx,dy)||1,k=Math.min(1,d/70),ax=Math.abs(dx)/d,ay=Math.abs(dy)/d;
        s.T.tx=Math.max(-6,Math.min(6,dx*.1));s.T.ty=Math.max(-6,Math.min(6,dy*.1));
        s.T.sx=1.14*(1+.09*k*ax-.04*k*ay);s.T.sy=1.14*(1+.09*k*ay-.04*k*ax);liveKick();return}
      /* held: it leans after the finger like a drop of water clinging to it */
      s.T.tx=Math.max(-2,Math.min(2,dx*m));s.T.ty=Math.max(-2,Math.min(2,dy*m));liveKick()})},{passive:true});
  const up=e=>{live.forEach(s=>{if(!s.down)return;s.down=false;if(s.tickUp){s.tickUp=false;if(e&&e.type==='pointerup')try{haptic()}catch(_){}}
      /* let go: back to rest through a soft wobble — wider than tall, then taller than wide, then still */
      s.K=2*Math.PI/(s.big?.42:.34);s.Z=.72;s.T={sx:1,sy:1,tx:0,ty:0};
      if(s.knob){s.knob=false;s.K=2*Math.PI/.4;s.Z=.48;s.v.sx+=.7;s.v.sy-=.7;document.querySelectorAll('.go.knob').forEach(g=>g.classList.remove('knob'))}});liveKick()};   // let go: it settles back (the mic with a little bounce)
  document.addEventListener('pointerup',up,{passive:true,capture:true});document.addEventListener('pointercancel',up,{passive:true,capture:true});
  /* the app sent to the background mid-press (or a lost finger): let go, so nothing stays pressed */
  document.addEventListener('visibilitychange',()=>{if(document.hidden)up()});addEventListener('blur',up);
  liveHeal=()=>{let d=false;live.forEach(s=>{if(s.down)d=true});if(!d)document.querySelectorAll('.go.knob').forEach(g=>g.classList.remove('knob'))}}
/* a gentle nudge for things that change without a finger on them (a saved row, a total that jumps) */
function wobble(el,amt){if(RM||!el)return;const s=liveOf(el);s.K=2*Math.PI/.4;s.Z=.7;s.v.sx+=.22*(amt||1);s.v.sy+=.22*(amt||1);liveKick()}   // a soft settle
/* switches: a real knob that stretches like a bead of water while it slides, and turns to clear glass under the finger */
function liquidToggles(){document.querySelectorAll('.tg').forEach(t=>{if(t.querySelector('.kn'))return;const k=document.createElement('i');k.className='kn';t.appendChild(k)})}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.tg');if(!t||RM)return;
  setTimeout(()=>{const k=t.querySelector('.kn');if(!k||!k.animate)return;const on=t.classList.contains('on'),a=on?0:20,b=on?20:0,m=(a+b)/2;
    k.animate([{transform:`translateX(${a}px) scale(1.15,1.12)`},{transform:`translateX(${m}px) scale(1.5,.84)`,offset:.38},{transform:`translateX(${b}px) scale(.9,1.1)`,offset:.68},{transform:`translateX(${b}px) scale(1.04,.97)`,offset:.84},{transform:`translateX(${b}px)`}],
      {duration:560,easing:'cubic-bezier(.3,.7,.3,1)'})},0)},true);
/* the page in motion: cards trail one another a little when it is thrown, then close up (like a column of water) */
const flow={v:0,y:0,last:0,t:0,raf:0,els:[]};
function flowStep(now){flow.raf=0;const dt=Math.min(.032,Math.max(.001,(now-flow.t)/1000));flow.t=now;
  flow.v*=Math.pow(.02,dt);                         // the push fades quickly once the page stops
  let any=Math.abs(flow.v)>.02;
  flow.els.forEach((c,i)=>{const s=c._fl||(c._fl={y:0,vy:0});const target=Math.max(-10,Math.min(10,flow.v*(.9+i*.55)));
    const K=2*Math.PI/.55,Z=.55,n=Math.ceil(dt/.008),h=dt/n;for(let j=0;j<n;j++){const a=-K*K*(s.y-target)-2*Z*K*s.vy;s.vy+=a*h;s.y+=s.vy*h}
    if(Math.abs(s.y)>.05||Math.abs(s.vy)>.05){any=true;c.style.translate='0 '+s.y.toFixed(2)+'px'}else{s.y=s.vy=0;c.style.translate=''}});
  if(any)flow.raf=requestAnimationFrame(flowStep)}
function flowScroll(sc){if(RM)return;const now=performance.now(),y=sc.scrollTop,dt=Math.max(8,now-(flow.last||now-16));
  const v=(y-flow.y)/dt;flow.y=y;flow.last=now;if(Math.abs(v)>8)return;   // a jump, not a throw
  flow.v=flow.v*.6+v*.4*8;
  if(!flow.raf){flow.els=[...sc.querySelectorAll('#list .grp,#list .gh+.grp')].slice(0,8);flow.t=now;flow.raf=requestAnimationFrame(flowStep)}}
liquidToggles();
PAGE.addEventListener('scroll',()=>flowScroll(PAGE),{passive:true});
