/* ================= live clouds: the real weather on the planet =================
   With internet, the clouds are today's real ones: a world cloud map rebuilt every 3 hours from weather-satellite pictures
   (Matt Eason's free Live Cloud Maps, made from EUMETSAT data). The picture is kept on the phone, so for a while after you
   go offline the planet still shows the latest weather; after that — or with no internet at all — it goes back to the
   built-in clouds. Day and night always follow the phone's own clock. */
const LIVE=(()=>{
  const SRC=hd=>(new URLSearchParams(location.search).get('liveurl'))||'https://clouds.matteason.co.uk/images/'+(hd?'4096x2048':'2048x1024')+'/clouds.jpg';
  const CN='gk-live',KEY='live-clouds.jpg',EVERY=3*36e5,KEEP=12*36e5;
  /* the built-in clouds' levels (measured on the map, ±70° latitude): the live map is levelled to look the same */
  const QS=[.5,.6,.7,.8,.9,.95,.98],BQ=[.188,.251,.326,.416,.533,.612,.686];
  const st={on:ls.get('gk_live',true),hd:ls.get('gk_live_hd',true),at:0,lm:0,how:'',busy:false,err:'',checked:0};
  const idle=()=>new Promise(ok=>{const f=()=>(!Earth.S.canWork||Earth.S.canWork())?ok():setTimeout(f,250);f()});
  async function fromCache(){try{const c=await caches.open(CN),r=await c.match(KEY);if(!r)return null;
    return{b:await r.blob(),at:+r.headers.get('x-at')||0,lm:+r.headers.get('x-lm')||0}}catch(e){return null}}
  async function toCache(b,lm){try{const c=await caches.open(CN);await c.put(KEY,new Response(b,{headers:{'content-type':'image/jpeg','x-at':String(Date.now()),'x-lm':String(lm||0)}}))}catch(e){}}
  async function net(){const ctl=window.AbortController?new AbortController():null,t=setTimeout(()=>ctl&&ctl.abort(),45000);
    try{const r=await fetch(SRC(st.hd),{mode:'cors',cache:'no-cache',signal:ctl&&ctl.signal});if(!r.ok)throw new Error('http '+r.status);
      const lm=Date.parse(r.headers.get('last-modified')||'')||Date.now(),b=await r.blob();if(b.size<10000)throw new Error('empty picture');return{b,lm}}
    finally{clearTimeout(t)}}
  /* levels: compare the new map's brightness spread with the built-in clouds and find the straight line between them */
  function levels(bm){const w=512,h=256,c=document.createElement('canvas');c.width=w;c.height=h;
    const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bm,0,0,w,h);const d=x.getImageData(0,0,w,h).data;
    const hist=new Float64Array(256);let n=0;
    for(let j=0;j<h;j++){if(Math.abs(90-(j+.5)/h*180)>=70)continue;for(let i=0;i<w;i++){hist[d[(j*w+i)*4]]++;n++}}
    const q=p=>{let a=0;const t=p*n;for(let v=0;v<256;v++){a+=hist[v];if(a>=t)return v/255}return 1};
    const L=QS.map(q);let sx=0,sy=0,sxx=0,sxy=0;const k=L.length;
    for(let i=0;i<k;i++){sx+=L[i];sy+=BQ[i];sxx+=L[i]*L[i];sxy+=L[i]*BQ[i]}
    const den=k*sxx-sx*sx;let A=den>1e-6?(k*sxy-sx*sy)/den:1,B=(sy-A*sx)/k;
    A=Math.max(.4,Math.min(3,A));B=Math.max(-.6,Math.min(.06,B));
    return[A,B]}
  async function apply(b,at,lm,how){let bm;
    try{bm=await createImageBitmap(b)}catch(e){bm=await new Promise((ok,no)=>{const u=URL.createObjectURL(b),im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=u})}
    const ab=levels(bm);await idle();
    if(!Earth.live(bm,ab))return false;st.at=at;st.lm=lm||at;st.how=how;return true}
  const age=()=>st.at?Date.now()-(st.lm||st.at):Infinity;
  async function refresh(force){if(!st.on||st.busy||!Earth.ok())return;st.busy=true;st.checked=Date.now();st.err='';
    try{const c=await fromCache(),cAge=c?Date.now()-(c.lm||c.at):Infinity;
      if(c&&!st.at&&cAge<KEEP)await apply(c.b,c.at,c.lm,'kept');                 // the latest weather kept on the phone, at once
      if(force||!c||Date.now()-c.at>=EVERY){
        if(navigator.onLine===false)throw new Error('offline');
        const n=await net();await toCache(n.b,n.lm);await apply(n.b,Date.now(),n.lm,'live')}
    }catch(e){st.err=String(e&&e.message||e);if(age()>KEEP){Earth.liveOff();st.at=0;st.how=''}}
    finally{st.busy=false;try{drawSet()}catch(e){}}}
  function set(on){st.on=on;ls.set('gk_live',on);if(on)refresh(true);else{Earth.liveOff();st.at=0;st.how=''}}
  function setHD(hd){st.hd=hd;ls.set('gk_live_hd',hd);if(st.on)refresh(true)}
  function label(){if(!st.on)return'Built-in clouds';if(st.busy&&!st.at)return'Fetching today’s clouds…';
    if(st.at){const t=new Date(st.lm||st.at),hm=t.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});
      return'Real clouds from '+(t.toDateString()===new Date().toDateString()?'':nice(iso(t))+', ')+hm+(st.how==='kept'&&st.err?' (kept on this phone — offline)':'')}
    return st.err==='offline'?'Offline — showing the built-in clouds':st.err?'Couldn’t get the real clouds ('+st.err+') — built-in clouds for now':'Built-in clouds'}
  Earth.S.onLost=()=>{st.at=0;refresh(false)};   // the picture is lost with the GPU: put it back from the phone
  /* check again when the app comes back, when the internet comes back, and every half hour while it is open */
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-st.checked>20*6e4)refresh(false)});
  addEventListener('online',()=>setTimeout(()=>refresh(false),1500));
  setInterval(()=>{if(!document.hidden&&Date.now()-st.checked>30*6e4)refresh(false)},5*6e4);
  return{st,refresh,set,setHD,label}
})();
