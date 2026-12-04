/* ================= person screens: the top of the app is a cube you turn with your finger =================
   Everyone → Papa → Mummy → Me → Didi → (back to Everyone). The face follows the finger 1:1 and can be held half-turned;
   let go past a third of the way (or flick) and it lands on the next face. The planet turns with it — one full revolution
   for one full trip round the family — and its atmosphere takes on the colour of whoever's face is coming in. */
const DECK=$('deck'),FA=$('fa'),FB=$('fb'),GH=$('ghost'),SHA=FA.querySelector('.shade'),SHB=FB.querySelector('.shade');
let cube=null,cubeP=0,cubeRaf=0,cubeNb=-1,cubeJust=false;
const nScr=()=>screens().length;
let persp=1150;
function deckPersp(){persp=Math.max(1150,innerWidth*2.6);DECK.style.perspective=persp+'px'}
deckPersp();addEventListener('resize',deckPersp);
/* a face is seen only while its outside still points at the eye; past that (≈81° here) a real box would hide it behind the front face */
function faceT(el,sh,deg){const w=DECK.clientWidth/2;
  el.style.visibility=Math.cos(deg*DEG)>w/(persp+w)?'':'hidden';
  el.style.transform=Math.abs(deg)>.001?`translateZ(${-w}px) rotateY(${deg.toFixed(3)}deg) translateZ(${w}px)`:'';
  sh.style.opacity=Math.abs(deg)>.001?((1-Math.cos(deg*DEG))*.66).toFixed(3):'0'}
function prepNb(dir){const n=nScr(),i=((scrIdx(filt)+dir)%n+n)%n;if(i===cubeNb&&!FB.hidden)return;cubeNb=i;
  GH.innerHTML=ghostHTML(screens()[i]);GH.scrollTop=0;FB.hidden=false}
/* finger left → the cube turns left: this face swings away to the left and the next one comes round from the right (seen from outside, like a real box) */
function cubeSet(p){cubeP=p;const a=p*90;faceT(FA,SHA,a);
  if(Math.abs(p)>.0005){prepNb(p<0?1:-1);faceT(FB,SHB,a+(p<0?90:-90))}else{FB.hidden=true;cubeNb=-1}
  Earth.swipe(-p*.7);                              // the planet leans with the turn (≈40°) …
  const nb=cubeNb>=0?screens()[cubeNb]:filt;Earth.tintMix(filt?mColor(filt):null,nb?mColor(nb):null,Math.min(1,Math.abs(p)))}
/* a spring with Apple's page feel: ~0.4 s response, barely any overshoot */
function cubeTo(target,v0,done){cancelAnimationFrame(cubeRaf);let p=cubeP,v=v0||0,last=performance.now();
  if(RM){cubeSet(target);done&&done();return}
  const k=2*Math.PI/.40,z=.9;
  const f=t=>{const dt=Math.min(.032,Math.max(.001,(t-last)/1000));last=t;
    const acc=-k*k*(p-target)-2*z*k*v;v+=acc*dt;p+=v*dt;
    if(Math.abs(p-target)<.0012&&Math.abs(v)<.03){cubeRaf=0;cubeSet(target);done&&done();return}
    cubeSet(Math.max(-1.02,Math.min(1.02,p)));cubeRaf=requestAnimationFrame(f)};
  cubeRaf=requestAnimationFrame(f)}
/* the new face is in front: hand over to the live page (same pixels), reset the cube */
function cubeLand(){const id=screens()[cubeNb];filt=id;TOT=null;cubeNb=-1;catF=null;
  PAGE.classList.add('swap');PAGE.scrollTop=0;heroFx();$('sum').classList.remove('open');
  render(true);drawArc();
  faceT(FA,SHA,0);FB.hidden=true;faceT(FB,SHB,0);GH.innerHTML='';cubeP=0;
  Earth.fold();Earth.tint(id?mColor(id):null);setTimeout(()=>{if(!cube&&!cubeRaf)Earth.home(1500)},160);   // … and swings back home
  requestAnimationFrame(()=>requestAnimationFrame(()=>PAGE.classList.remove('swap')))}
let turnQ=0;
function cubeSettle(target,v){if(target){AU.tick();haptic()}
  cubeTo(target,v,()=>{if(target)cubeLand();else{FB.hidden=true;cubeNb=-1;GH.innerHTML=''}if(turnQ){const d=turnQ;turnQ=0;setTimeout(()=>turn(d),30)}})}
function turn(dir){if(cube)return;if(cubeRaf){turnQ=dir;return}if(document.activeElement===$('q'))$('q').blur();cubeSettle(-dir,0)}   // dir +1 = next person
PAGE.addEventListener('pointerdown',e=>{if(e.button>0||openS||menuOpen)return;
  const edge=e.clientX<24||e.clientX>innerWidth-24,t=e.target,inp=t.closest&&t.closest('input');edgeGrab=edge;
  if(!edge&&(t.closest('.rc')||(inp&&document.activeElement===inp)))return;
  const grab=!!cubeRaf;if(grab){cancelAnimationFrame(cubeRaf);cubeRaf=0}
  cube={x0:e.clientX,y0:e.clientY,pid:e.pointerId,mode:grab?'h':null,base:cubeP,t:performance.now(),lx:e.clientX,v:0};
  if(grab){try{PAGE.setPointerCapture(e.pointerId)}catch(_){}}},{capture:true});
PAGE.addEventListener('pointermove',e=>{if(!cube||e.pointerId!==cube.pid)return;
  if(!cube.mode){const dx=e.clientX-cube.x0,dy=e.clientY-cube.y0;if(Math.abs(dx)<9&&Math.abs(dy)<9)return;
    if(Math.abs(dx)>Math.abs(dy)*1.15){cube.mode='h';cube.x0=e.clientX;cube.lx=e.clientX;cube.t=performance.now();try{PAGE.setPointerCapture(e.pointerId)}catch(_){}
      if(document.activeElement===$('q'))$('q').blur();if(openRow)closeRow(openRow,true);clearTimeout(hHold);hStart=null}
    else{cube=null;return}}
  const W=DECK.clientWidth,now=performance.now();
  const p=Math.max(-1,Math.min(1,cube.base+(e.clientX-cube.x0)/W));
  const iv=(e.clientX-cube.lx)/Math.max(1,now-cube.t);cube.v=cube.v*.35+iv*.65;cube.t=now;cube.lx=e.clientX;
  cubeSet(p)},{capture:true});
function cubeEnd(e){if(!cube||(e&&e.pointerId!==cube.pid))return;const c=cube;cube=null;setTimeout(()=>edgeGrab=false,0);
  if(c.mode!=='h'){if(Math.abs(cubeP)>.0005)cubeSettle(0,0);return}
  cubeJust=true;setTimeout(()=>cubeJust=false,90);
  const vp=(performance.now()-c.t>140?0:c.v)*1000/DECK.clientWidth,s=Math.sign(cubeP);
  let target=0;
  if(Math.abs(vp)>.8&&Math.abs(cubeP)>.03)target=Math.sign(vp)===s?s:0;
  else if(Math.abs(cubeP)>.33)target=s;
  cubeSettle(target,vp)}
PAGE.addEventListener('pointerup',cubeEnd,{capture:true});
PAGE.addEventListener('pointercancel',e=>{if(cube&&cube.mode==='h')cubeEnd(e);else{cube=null;edgeGrab=false;if(!cubeRaf&&Math.abs(cubeP)>.0005)cubeSettle(0,0)}},{capture:true});
PAGE.addEventListener('click',e=>{if(cubeJust){e.preventDefault();e.stopPropagation();cubeJust=false}},true);
$('pgd').addEventListener('click',()=>turn(1));
$('cg').addEventListener('click',e=>{const m=e.target.closest('[data-more]');if(m){catOpen=m.dataset.more==='1';AU.soft();render();return}
  const b=e.target.closest('[data-ck]');if(!b)return;catF=catF===b.dataset.ck?null:b.dataset.ck;AU.tick();haptic();jelly(b,.6);render(true)});
addEventListener('keydown',e=>{const a=document.activeElement;if(openS||menuOpen||(a&&a.id!=='hapI'&&/input|select|textarea/i.test(a.tagName||'')))return;
  if(e.key==='ArrowRight')turn(1);else if(e.key==='ArrowLeft')turn(-1)});
/* first visit: half a second's peek at Papa's face so the turn is discoverable */
function cubePeek(){if(RM||ls.get('hx_peek',false))return;ls.set('hx_peek',true);
  cubeTo(-.17,0,()=>setTimeout(()=>{if(!cube)cubeTo(0,0,()=>{FB.hidden=true;cubeNb=-1;GH.innerHTML=''})},320))}
Earth.S.canWork=()=>!drag&&!cube&&!cubeRaf&&!sw&&!introMoving&&!EV.busy()&&performance.now()-lastSpin>400;
