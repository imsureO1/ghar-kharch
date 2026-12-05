/* ================= earth: a real-time rendered planet (like a photo from space) =================
   One full-screen layer. The globe is ray-cast per pixel: NASA Blue Marble colour (4K + an 8K detail band), mountains lit by
   the real sun from an elevation normal map (exaggerated, the way the eye expects them), the sea as seen from orbit — dark water
   under a bright blue veil of air, a soft sun glint — clouds that shade themselves and cast shadows, city lights at night,
   and the thin blue rim of the atmosphere. The sun is where it really is right now. */
const DEG=Math.PI/180;
const HOME={lat:26.2183,lon:78.1828};
/* where the sun is overhead at time t (NOAA's approximation, good to a few arc-minutes), as a unit vector on the globe */
function sunNow(t){const d=t?new Date(t):new Date(),y0=Date.UTC(d.getUTCFullYear(),0,1),doy=(d-y0)/864e5;
  const g=2*Math.PI/365*(doy-.5);
  const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const h=d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600;
  const lon=-15*(h-12+eq/60)*DEG;
  return[Math.cos(dec)*Math.sin(lon),Math.sin(dec),Math.cos(dec)*Math.cos(lon)]}
const Earth=(()=>{
  const cv=$('earth');
  let lastKey='',gl=null,gl2=false,P=null,U={},tDay=null,tData=null,tNrm=null,tLum=null,tCl8=null,tL8=null,tLive=null,liveAB=[1,0],dpr=1,W=0,CH=0,raf=0,last=0,frameN=0,hidden=false,failed=false,aniso=null,hiState=0;
  const S={lam:HOME.lon*DEG,sw:0,ox:0,flow:0,phi:-6*DEG,cloud:.938,Rs:300,cy:400,oy:0,tRs:300,tcy:400,vR:0,vC:0,
    tint:[.32,.6,1.0],tTint:[.32,.6,1.0],pulse:0,lights:0,boost:0,expo:1,tExpo:1,hi:0,hiOn:0,relief:0,reliefK:9,
    idle:0,quiet:0,onGeom:null,canWork:null,hm:null,sunT:0,sunB:sunNow(),dayOK:0,fixed:0,D:3.6,texLog:{},errs:[],live:0,liveK:0,onLost:null};
  /* the 8K detail band covers rows 256…2560 of an 8192×4096 map: latitude +78.75° … −22.5°, everything the dial ever shows up close */
  const B0=256/4096,B1=2560/4096;
  const VS1='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const VS2='#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  function fs(v2){return (v2?'#version 300 es\n#define GL2\n':'#extension GL_OES_standard_derivatives : enable\n')+`
precision highp float;
uniform sampler2D uDay,uData,uNrm,uLive;uniform vec2 uC,uB,uLiveAB;uniform float uF,uD,uCloud,uTime,uLights,uPulse,uExpo,uAA,uSharp,uHi,uRelief,uLiveK,uPinK,uFlow;
uniform mat3 uM;uniform vec3 uSun,uSunB,uAtm,uHome;
#ifdef GL2
uniform sampler2D uLum,uCl8,uL8;
out vec4 fragColor;
#define TG(s,u) textureGrad(s,u,dx,dy)
#define TGB(s,u,k) textureGrad(s,u,dx*k,dy*k)
#else
#define fragColor gl_FragColor
#define TG(s,u) texture2D(s,u)
#define TGB(s,u,k) texture2D(s,u)
#endif
const float PI=3.14159265;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 tone(vec3 x){vec3 o=x-.62;return mix(x,.62+.38*(1.-exp(-o/.38)),step(.62,x));}   /* straight up to 0.62, then a soft shoulder: clouds and glints never clip */
void main(){
  vec2 fc=gl_FragCoord.xy;
  vec3 rd=normalize(vec3((fc-uC)/uF,-1.));
  vec3 ro=vec3(0.,0.,uD);
  float b=dot(ro,rd),h=b*b-(uD*uD-1.);
  float dm=sqrt(max(uD*uD-b*b,0.));
  float t=h>0.?(-b-sqrt(h)):-b;
  vec3 n=normalize(ro+rd*t);
  vec3 nb=uM*n;
  vec2 uv=vec2(atan(nb.x,nb.z)/(2.*PI)+.5,.5-asin(clamp(nb.y,-1.,1.))/PI);
#ifdef GL2
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  {vec2 u2=vec2(fract(uv.x+.5),uv.y);vec2 dx2=dFdx(u2),dy2=dFdy(u2);if(abs(dx2.x)+abs(dy2.x)<abs(dx.x)+abs(dy.x)){dx.x=dx2.x;dy.x=dy2.x;}}
  dx*=uSharp;dy*=uSharp;
#endif
  vec3 air=uAtm*vec3(.36,1.04,1.04);                 /* the colour of the sky seen from above: blue leaning cyan */
  /* the atmosphere beyond the edge: a thin bright shell, lit only where the sun reaches it */
  float alt=max(dm-1.,0.);
  float sq=dot(n,uSun);
  float lq=smoothstep(-.22,.42,sq);
  vec3 atm=mix(vec3(.004,.008,.02),air*.95+vec3(.05,.05,.04),lq);
  float tq=exp(-pow((sq-.02)/.12,2.));
  atm+=vec3(1.,.5,.24)*tq*.16;
  float halo=exp(-alt/.011)*.8+exp(-alt/.036)*.11+exp(-alt/.11)*.006;
  float win=smoothstep(.27,.12,alt);              /* the glow ends well inside the drawn square: no visible edge on black */
  vec3 col=atm*halo*win;
  col+=vec3(.12,.42,.22)*exp(-pow((alt-.006)/.0035,2.))*.045*(1.-lq)*win;   /* night: the faint green airglow line over the horizon */
  col+=vec3(1.,.96,.9)*uPulse*(exp(-alt/.02)*.9+exp(-alt/.07)*.035)*win;
  float cov=smoothstep(uAA,-uAA,dm-1.);
  if(cov>0.){
    vec3 sb=uSunB,vb=uM*(-rd);
    float mu=max(dot(nb,vb),0.);                   /* 1 at the middle of the disc, 0 at its edge */
    float nl=dot(nb,sb);                            /* how high the sun stands here */
    vec3 a0=TG(uDay,uv).rgb;
    vec4 da=TG(uData,uv);
    vec3 ea=normalize(cross(vec3(0.,1.,0.),nb)+vec3(1e-5,0.,0.)),no=cross(nb,ea);
    /* the relief light: like every good shaded-relief map (and Apple's globe) mountains are modelled by a light from the upper left
       of the screen, 40° above the ground, everywhere on the day side — so they always read as mountains, never as valleys */
    vec3 hb=uM*normalize(vec3(-.62,.78,0.));
    vec3 ht=normalize(hb-nb*dot(nb,hb)+ea*1e-4);
    vec3 Lr=normalize(nb*.64+ht*.77);
    vec2 hu=vec2(dot(ht,ea),-dot(ht,no));          /* that light's direction across the map */
    float rc=1.0065,hc=b*b-(uD*uD-rc*rc);
    vec3 ncl=normalize(ro+rd*(hc>0.?(-b-sqrt(hc)):t)),nbc=uM*ncl;
    vec2 uvc=vec2(atan(nbc.x,nbc.z)/(2.*PI)+.5,.5-asin(clamp(nbc.y,-1.,1.))/PI);
    if(abs(uvc.x-uv.x)>.5)uvc.x+=uv.x>uvc.x?1.:-1.;
    /* the clouds move, gently but so you can see it: the trade winds carry the tropics' clouds west, the westerlies carry the
       middle latitudes' east (faster), the polar easterlies west again — and every cloud slowly churns as it goes. The real
       weather is where it is when the app opens; from then on it is shown on the move. */
    float alc=abs((.5-uvc.y)*PI);
    float wind=-.22+.64*smoothstep(.42,.63,alc)-.54*smoothstep(1.01,1.22,alc);          /* degrees a second */
    vec2 fl=vec2(-wind*uFlow/360.,0.)+vec2(sin(uvc.y*61.+uvc.x*9.+uTime*.09),cos(uvc.x*33.-uvc.y*7.+uTime*.07))*.0017;
    vec2 uc=uvc+vec2(uCloud,0.)+fl;
    vec2 us=uc+hu*.0011;                            /* toward the light: the cloud that throws its shadow here */
    float c4=0.,s4=0.,L4=da.r;
#ifdef GL2
    float bv=(uv.y-uB.x)*uB.y;
    float bw=uHi*smoothstep(0.,.035,bv)*smoothstep(1.,.965,bv);
#else
    float bw=0.;
#endif
    if(bw<1.){c4=mix(TG(uData,uc).g,TGB(uData,uc,4.).g,.55);s4=TGB(uData,us,2.5).g;}   /* the 4K clouds only where the 8K band doesn't reach */
#ifdef GL2
    if(bw>0.){
      vec2 bdx=vec2(dx.x,dx.y*uB.y),bdy=vec2(dy.x,dy.y*uB.y);
      float y8=textureGrad(uLum,vec2(uv.x,bv),bdx,bdy).r;
      float y4=dot(a0,vec3(.299,.587,.114));
      a0=clamp(a0+(y8-y4)*bw,0.,1.);
      c4=mix(c4,mix(textureGrad(uCl8,vec2(uc.x,bv),bdx,bdy).r,textureGrad(uCl8,vec2(uc.x,bv),bdx*4.,bdy*4.).r,.55),bw);
      s4=mix(s4,textureGrad(uCl8,vec2(us.x,(us.y-uB.x)*uB.y),bdx*2.5,bdy*2.5).r,bw);
      L4=mix(L4,textureGrad(uL8,vec2(uv.x,bv),bdx,bdy).r,bw);
    }
#endif
    /* live clouds: today's real weather (a world cloud map from the satellites, a few hours old) — they sit where they really
       are, so they don't drift; levelled on arrival to match the look of the built-in clouds */
    vec2 ucl=uvc+fl,usl=ucl+hu*.0011;
    if(uLiveK>0.){
      float lc=mix(clamp(TG(uLive,ucl).r*uLiveAB.x+uLiveAB.y,0.,1.),clamp(TGB(uLive,ucl,4.).r*uLiveAB.x+uLiveAB.y,0.,1.),.55);
      lc=clamp(lc+(c4-TGB(uData,uc,6.).g)*.5*smoothstep(.04,.35,lc),0.,1.);   /* the satellites see ~10 km; fine billows borrowed from the built-in clouds give the real ones a crisp edge */
      c4=mix(c4,lc,uLiveK);
      s4=mix(s4,clamp(TGB(uLive,usl,2.5).r*uLiveAB.x+uLiveAB.y,0.,1.),uLiveK);
    }
    vec3 al=pow(a0,vec3(2.2));
    float water=mix(smoothstep(.03,.1,a0.b-a0.r)*smoothstep(.42,.25,a0.g),da.b,uLights);
    float cl=pow(smoothstep(.06,.9,c4),.9)*.84*uLights;   /* soft veils, thick cloud almost solid */
    float cs=smoothstep(.14,.95,s4)*uLights;
    float day=smoothstep(-.06,.14,nl),df=max(nl,0.);
    float sun=pow(clamp((nl+.28)/.8,0.,1.),.62)*smoothstep(-.13,.13,nl);   /* the real sun: a wide bright day side, a soft quick fall into night */
    /* relief: slopes from the elevation map, small ones lifted a lot, steep ones less (Tibet wrinkles, Zagros folds) */
    vec2 sl=TG(uNrm,uv).rg*2.-1.;
    sl=sl*uRelief/(1.+length(sl)*uRelief*.38);
    vec3 nr=normalize(nb+ea*sl.x+no*sl.y);
    float rel=clamp(max(dot(nr,Lr),0.)/.64,0.,1.9);
    rel=mix(1.,rel,(1.-water)*(1.-cl*.9));
    vec3 land=al*sun*(.86*rel+.14)*1.05+al*vec3(.03,.04,.06)*day;
    /* the sea from orbit: dark water, the shallow seas turquoise, a deep teal where the sun is high, the faintest sheen */
    vec3 sea=(vec3(.008,.060,.118)+min(max(al-vec3(.003,.009,.028),0.)*.7,vec3(.03,.07,.07)))*sun;
    /* the sun's glint: a wind-roughened sea (Cox–Munk, ≈5 m/s) mirrors the sun into a soft bright patch where the slopes
       line up — the brightest thing on a real ocean seen from orbit; Fresnel lifts it toward the edge of the disc */
    vec3 hv=normalize(sb+vb);float nh=max(dot(nb,hv),1e-3);
    float t2=(1.-nh*nh)/(nh*nh),fr=.02+.98*pow(1.-max(dot(vb,hv),0.),5.);
    sea+=vec3(1.,.96,.9)*(exp(-t2/.042)*(.2+2.4*fr)+pow(nh,8.)*.012)*df;
    vec3 g=mix(land,sea,water);
    g*=1.-.42*cs*day*(1.-cl);                        /* cloud shadows on the ground, falling away from the light */
    /* clouds: soft, a little grey, each billow lit on the side facing the light and blue-grey on the far side */
    float self=clamp(1.+(c4-s4)*2.6,.5,1.18);
    float cdf=.04+.96*pow(clamp((nl+.22)/.75,0.,1.),.65);
    cdf*=smoothstep(-.10,.08,nl);
    vec3 cc=mix(vec3(.30,.35,.44),vec3(.66,.68,.73),clamp(self-.18,0.,1.))*cdf*(.92+.12*self);
    vec3 s=mix(g,cc,cl);
    /* night: city lights (sharp points + a soft glow), faint land and clouds under starlight */
    float nt=1.-smoothstep(-.12,.06,nl);
    /* city lights: the faintest values in the map are only noise from the photo and the compression — the display's gamma
       would turn them into an orange dust over the whole night side (the phone recording showed it), so they are cut away */
    float L=pow(max(L4-.07,0.)/.93,1.35)*uLights;
    float Lg=max(TGB(uData,uv,4.).r-.035,0.)*uLights;
    s+=vec3(1.,.58,.24)*(L*1.15+Lg*.34)*nt*(1.-cl*.78);
    float dusk=smoothstep(-.38,0.,nl);
    s+=(al*vec3(.011,.014,.022)+cl*vec3(.010,.012,.018))*nt+(al*vec3(.045,.045,.05)+cl*vec3(.028,.03,.038))*dusk*nt;   /* starlight: cool, dim */
    float tw=exp(-pow((nl-.015)/.06,2.));
    s+=vec3(1.,.42,.14)*tw*.04*(.3+cl);
    /* a final touch of colour, as a photograph would be developed */
    float ly=dot(s,vec3(.2126,.7152,.0722));
    s=max(vec3(0.),ly+(s-ly)*1.12);
    /* the air: nothing straight down, a bright blue veil toward the rim, then the glowing limb */
    float sunAir=smoothstep(-.26,.42,nl);
    float hz=.03+.8*pow(1.-mu,2.4);                  /* the blue layer: a thin veil straight down, thick toward the rim */
    vec3 veil=air*vec3(.95,1.,1.03);
    s=s*(1.-hz*.66)+veil*hz*sunAir*.96+vec3(1.,.5,.2)*hz*tw*.26;
    float cg=mix(TGB(uData,uc,20.).g,clamp(TGB(uLive,ucl,20.).r*uLiveAB.x+uLiveAB.y,0.,1.),uLiveK);   /* light scattered around big cloud masses: a soft glow, as the eye sees it */
    s+=vec3(.55,.68,.86)*smoothstep(.25,.85,cg)*.045*sunAir*(.6+.4*(1.-mu));
    s+=vec3(.45,.66,1.)*pow(1.-mu,6.)*sunAir*.2;    /* the bright soft rim of the air */
    /* home: a small warm light with a slow ring, like a pin on the planet */
    float hd=dot(nb,uHome);
    float a2=max(2.*(1.-hd),0.),an=sqrt(a2);
    float ph=fract(uTime*.38);
    float pk=uPinK;                                 /* the pin keeps its size on screen at any zoom, like a map's */
    float core=exp(-a2/(.0024*.0024*pk*pk));
    float gw=exp(-a2/(.011*.011*pk*pk))*.32;
    float ring=exp(-pow((an-(.004+.032*ph)*pk)/(.0022*pk),2.))*(1.-ph)*(1.-ph)*.7;
    s+=vec3(1.,.95,.86)*(core*3.2+gw+ring)*step(0.,hd);
    s+=vec3(1.,.96,.9)*uPulse*.03;
    col=mix(col,s,cov);
  }
  col=tone(col*uExpo);
  col=pow(col,vec3(1./2.2));
  col+=(hash(fc+fract(uTime*7.))-.5)/255.*step(.002,max(col.r,max(col.g,col.b)));
  col=max(col,vec3(0.));
  float a=max(cov,clamp(max(col.r,max(col.g,col.b))*1.3,0.,1.));
  fragColor=vec4(min(col,vec3(a)),a);
}`}
  function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){throw new Error(gl.getShaderInfoLog(s))}return s}
  function mkTex(unit,grey){gl.activeTexture(gl.TEXTURE0+unit);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    if(grey&&gl2)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1,1,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array([0]));
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([8,20,48,255]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t}
  function params(){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl2?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    if(aniso&&gl2)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(16,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}
  function unpack(){gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)}
  /* rg: the normal map only needs two channels — half the memory on the phone */
  function upload(t,unit,img,rg){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);unpack();
    if(rg&&gl2)gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,gl.RG,gl.UNSIGNED_BYTE,img);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
    params();if(gl2)gl.generateMipmap(gl.TEXTURE_2D)}
  const idle=()=>new Promise(ok=>{const f=()=>(!S.canWork||S.canWork())?ok():setTimeout(f,180);f()});
  /* loading the pictures: the colour map, the relief and the clouds/lights map are files next to the app. After the first visit
     the app's offline helper (the service worker) keeps them on the phone, so the planet is there even with no internet.
     A small 1K copy inside the page paints the very first frame at once. Every step is written down in S.texLog for Settings. */
  const TEXP='tex/';
  function viaImg(src,isBlob){return new Promise((ok,no)=>{const im=new Image();im.decoding='async';
    im.onload=()=>{(im.decode?im.decode():Promise.resolve()).then(()=>ok(im),()=>ok(im))};
    im.onerror=()=>{if(isBlob)URL.revokeObjectURL(src);no(new Error('image'))};if(isBlob)im._u=src;im.src=src})}
  function note(src,v){S.texLog[src]=v}
  function fromBlob(b,src,how){return (window.createImageBitmap?createImageBitmap(b).then(x=>{note(src,how+' → bitmap');return x}):Promise.reject(0))
    .catch(()=>viaImg(URL.createObjectURL(b),true).then(x=>{note(src,how+' → blob image');return x}))}
  function fromFile(src){return fetch(TEXP+src).then(r=>{if(!r.ok)throw new Error('http '+r.status);return r.blob()}).then(b=>fromBlob(b,src,'file'))
      .catch(e=>{S.errs.push(src+': '+(e&&(e.name+' '+e.message)||e));note(src,'file failed ('+(e&&e.message||e)+')');return viaImg(TEXP+src).then(x=>{note(src,'file plain');return x})})
      .catch(e=>{note(src,'failed');throw e})}
  function img(src){if(/^data:/.test(src))return viaImg(src);return fromFile(src)}
  function free(x){if(!x)return;try{if(x.close)x.close();else{if(x._u)URL.revokeObjectURL(x._u);x.src=''}}catch(e){}}
  function put(t,unit,src,rg){return x=>{if(!gl||failed){free(x);return false}let ok=false;try{upload(t,unit,x,rg);note(src,(S.texLog[src]||'')+' · ok '+(x.width||0)+'×'+(x.height||0));ok=true}catch(e){note(src,'GPU refused ('+(e&&e.name||e)+')');console.warn('tex',e)}free(x);return ok}}
  /* one picture: the 4K file replaces the 1K preview as soon as nobody is moving */
  function stage(t,unit,k,rg,first){return idle().then(()=>img(k+'.jpg')).then(x=>idle().then(()=>x)).then(put(t,unit,k+'.jpg',rg)).then(ok=>{if(ok)first()}).catch(()=>{})}
  function load(t,unit,src,done,rg,wait){img(src).then(im=>wait?idle().then(()=>im):im).then(im=>{if(!gl||failed){free(im);return}try{upload(t,unit,im,rg);if(!/^data:/.test(src))note(src,(S.texLog[src]||'')+' · ok '+(im.width||0)+'×'+(im.height||0));done&&done()}catch(e){note(src,'GPU refused ('+(e&&e.name||e)+')');console.warn('tex',e)}free(im)}).catch(()=>{})}
  /* 8K bands: two 4096×2304 halves of one 8192×2304 single-channel texture (each half is small enough for any phone to decode) */
  /* upload only while nobody is touching the screen, so the 8K hand-over never costs a dropped frame under the finger */
  function band(old,unit,a,b){return Promise.all([img(a),img(b)]).then(r=>idle().then(()=>r)).then(([ia,ib])=>{if(!gl||failed)throw 0;
      for(let i=0;i<8&&gl.getError();i++);
      const t=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);unpack();
      if(old)gl.deleteTexture(old);
      gl.texStorage2D(gl.TEXTURE_2D,14,gl.R8,8192,2304);
      if(gl.getError()===gl.OUT_OF_MEMORY)throw new Error('oom');
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4096,2304,gl.RED,gl.UNSIGNED_BYTE,ia);
      gl.texSubImage2D(gl.TEXTURE_2D,0,4096,0,4096,2304,gl.RED,gl.UNSIGNED_BYTE,ib);
      gl.generateMipmap(gl.TEXTURE_2D);params();free(ia);free(ib);note(a,(S.texLog[a]||'')+' · ok');
      if(gl.getError()===gl.OUT_OF_MEMORY)throw new Error('oom');return t})}
  function goHi(){if(hiState||!gl2||failed)return;hiState=1;
    const max=gl.getParameter(gl.MAX_TEXTURE_SIZE)||0,mem=navigator.deviceMemory||8;
    if(max<8192||mem<3||ls.get('hx_no8k',false)){hiState=3;S.texLog['8K']=max<8192?'GPU too small':ls.get('hx_no8k',false)?'switched off after a crash':'low memory';return}
    band(tLum,2,'y8a.jpg','y8b.jpg').then(t=>{tLum=t;return band(tCl8,3,'c8a.jpg','c8b.jpg')}).then(t=>{tCl8=t;return band(tL8,5,'l8a.jpg','l8b.jpg')}).then(t=>{tL8=t;hiState=2;S.hiOn=1;S.boost=1})
      .catch(e=>{hiState=3;S.hiOn=0;S.texLog['8K']='off ('+(e&&e.message||e)+')';console.warn('8K detail off',e&&e.message||e)})}
  function init(){
    try{const o={alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'};
      gl=/[?&]gl1\b/.test(location.search)?null:cv.getContext('webgl2',o);gl2=!!gl;   // ?gl1 = test the WebGL 1 path
     if(!gl)gl=cv.getContext('webgl',o)||cv.getContext('experimental-webgl',o);
      if(!gl)throw 0;if(!gl2)gl.getExtension('OES_standard_derivatives');
      aniso=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
      P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,gl2?VS2:VS1));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,fs(gl2)));gl.linkProgram(P);
      if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(P));gl.useProgram(P);
      const bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const loc=gl.getAttribLocation(P,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
      ['uDay','uData','uNrm','uRelief','uLum','uCl8','uL8','uLive','uLiveK','uLiveAB','uC','uB','uF','uD','uCloud','uTime','uLights','uPulse','uExpo','uAA','uSharp','uHi','uM','uSun','uSunB','uAtm','uHome','uPinK','uFlow'].forEach(k=>U[k]=gl.getUniformLocation(P,k));
      tDay=mkTex(0);tData=mkTex(1);tNrm=mkTex(4);gl.uniform1i(U.uDay,0);gl.uniform1i(U.uData,1);gl.uniform1i(U.uNrm,4);
      gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,tNrm);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,255,255]));
      if(gl2){tLum=mkTex(2,1);tCl8=mkTex(3,1);tL8=mkTex(5,1);gl.uniform1i(U.uLum,2);gl.uniform1i(U.uCl8,3);gl.uniform1i(U.uL8,5)}
      tLive=mkTex(6,1);gl.uniform1i(U.uLive,6);S.live=0;S.liveK=0;
      gl.uniform2f(U.uB,B0,1/(B1-B0));
      if(window.DAY_S)load(tDay,0,DAY_S);
      const lo=()=>{stage(tDay,0,'day',false,()=>{S.dayOK=1}).then(()=>{});stage(tNrm,4,'nrm',true,()=>{S.nrmOK=1});setTimeout(()=>stage(tData,1,'data',false,()=>{if(!S.dataOK){S.dataOK=1;setTimeout(goHi,1500)}}),160)};
      if(document.readyState==='complete')setTimeout(lo,10);else addEventListener('load',()=>setTimeout(lo,10));
    }catch(e){failed=true;gl=null;cv.parentElement.classList.add('nogl');S.dayOK=1;console.warn('earth',e&&e.message||e)}
  }
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);if(S.hiOn||hiState===1)ls.set('hx_no8k',true);failed=true;cv.parentElement.classList.add('nogl')});
  cv.addEventListener('webglcontextrestored',()=>{failed=false;hiState=0;S.hi=0;S.hiOn=0;S.dataOK=0;S.lights=0;cv.parentElement.classList.remove('nogl');init();if(gl){resize();raf=requestAnimationFrame(frame);if(S.onLost)setTimeout(S.onLost,2500)}});
  /* the layer covers the whole screen (the opening shot shows the full globe mid-screen); only the globe's own square is ever drawn */
  function resize(){W=cv.clientWidth||innerWidth;CH=cv.clientHeight||innerHeight;
    const want=Math.min(window.devicePixelRatio||1,3);dpr=Math.min(want,Math.sqrt(2.6e6/Math.max(1,W*CH)));
    const w=Math.max(1,Math.round(W*dpr)),h=Math.max(1,Math.round(CH*dpr));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
  function rot(){const L=S.lam+S.sw,cl=Math.cos(L),sl=Math.sin(L),cp=Math.cos(-S.phi),sp=Math.sin(-S.phi);
    const rx=[[1,0,0],[0,cp,-sp],[0,sp,cp]],ry=[[cl,0,sl],[0,1,0],[-sl,0,cl]];
    const m=[[0,0,0],[0,0,0],[0,0,0]];for(let i=0;i<3;i++)for(let j=0;j<3;j++){let v=0;for(let k=0;k<3;k++)v+=ry[i][k]*rx[k][j];m[i][j]=v}
    return m}
  const homeV=(()=>{const la=HOME.lat*DEG,lo=HOME.lon*DEG;return[Math.cos(la)*Math.sin(lo),Math.sin(la),Math.cos(la)*Math.cos(lo)]})();
  function spring(x,v,target,k,dt){const a=k*k*(target-x)-2*k*v;v+=a*dt;x+=v*dt;return[x,v]}
  const eIO=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
  function frame(ts){raf=requestAnimationFrame(frame);if(hidden||!gl||failed)return;frameN++;
    const now=ts/1000;
    const moving=Math.abs(S.vR)>.3||Math.abs(S.vC)>.3;
    const busy=S.boost>0||moving||S.fixed||S.hm||S.pulse>.01||S.lights<1||(S.hiOn&&S.hi<1)||(S.nrmOK&&S.relief<1)||Math.abs(S.expo-S.tExpo)>.002||Math.abs(S.liveK-S.live)>.002;
    if(!busy&&(frameN&3))return;                  // at rest: 15 frames a second (the clouds move too slowly to tell) — easier on the battery
    const dt=Math.min(.05,last?now-last:.016);last=now;
    S.boost=Math.max(0,S.boost-dt);
    if(!S.fixed){[S.Rs,S.vR]=spring(S.Rs,S.vR,S.tRs,7.5,dt);[S.cy,S.vC]=spring(S.cy,S.vC,S.tcy,7.5,dt)}
    if(moving&&!S.fixed&&S.onGeom)S.onGeom();
    for(let i=0;i<3;i++)S.tint[i]+=(S.tTint[i]-S.tint[i])*Math.min(1,dt*2.4);
    S.expo+=(S.tExpo-S.expo)*Math.min(1,dt*2.2);
    if(S.hm){const k=Math.min(1,(performance.now()-S.hm.t0)/S.hm.ms);S.lam=S.hm.L0+S.hm.d*eIO(k);if(k>=1)S.hm=null}
    S.lam+=S.idle*dt*(1-S.quiet);
    if(!S.flowT0)S.flowT0=now;S.flow=now-S.flowT0;   // the clouds' own time: how long they have been seen moving (from the real map at the start)
    S.pulse*=Math.pow(.25,dt);
    if(S.dataOK&&S.lights<1)S.lights=Math.min(1,S.lights+dt*.9);
    if(S.hiOn&&S.hi<1)S.hi=Math.min(1,S.hi+dt*1.25);
    if(S.nrmOK&&S.relief<1)S.relief=Math.min(1,S.relief+dt*1.25);
    if(S.liveK!==S.live){const k=S.live-S.liveK;S.liveK=Math.abs(k)<.002?S.live:S.liveK+k*Math.min(1,dt*1.6)}   // the real weather fades in over a second or two
    if(!S.sunFix&&now-S.sunT>20){S.sunT=now;S.sunB=sunNow()}
    resize();
    /* only the globe's square (plus its glow) is drawn; everything else stays clear */
    const cx=W/2+S.ox,cyS=S.oy+S.cy,R=S.Rs*1.3+24;
    const x0=Math.max(0,Math.floor((cx-R)*dpr)),x1=Math.min(cv.width,Math.ceil((cx+R)*dpr));
    const y0=Math.max(0,Math.floor((CH-cyS-R)*dpr)),y1=Math.min(cv.height,Math.ceil((CH-cyS+R)*dpr));
    gl.viewport(0,0,cv.width,cv.height);
    /* the shader paints every pixel of its square, so the layer is only wiped when that square moves (the opening shot) */
    const key=x0+','+y0+','+x1+','+y1+','+cv.width+','+cv.height;
    if(key!==lastKey){lastKey=key;gl.clearColor(0,0,0,0);gl.disable(gl.SCISSOR_TEST);gl.clear(gl.COLOR_BUFFER_BIT)}
    if(x1<=x0||y1<=y0)return;
    gl.enable(gl.SCISSOR_TEST);gl.scissor(x0,y0,x1-x0,y1-y0);
    const D=S.D,f=S.Rs/Math.tan(Math.asin(1/D))*dpr;   // D: camera distance in Earth radii (far = flatter, like a long lens)
    gl.uniform2f(U.uC,cx*dpr,(CH-cyS)*dpr);gl.uniform1f(U.uF,f);gl.uniform1f(U.uD,D);
    const m=rot();
    gl.uniformMatrix3fv(U.uM,false,new Float32Array([m[0][0],m[1][0],m[2][0],m[0][1],m[1][1],m[2][1],m[0][2],m[1][2],m[2][2]]));
    const sB=S.sunB,sV=[0,1,2].map(i=>m[0][i]*sB[0]+m[1][i]*sB[1]+m[2][i]*sB[2]);   // the same sun, seen from the camera (for the rim)
    gl.uniform1f(U.uCloud,S.cloud);gl.uniform1f(U.uFlow,S.flow);gl.uniform1f(U.uTime,now);gl.uniform1f(U.uSharp,.8);
    const e=S.hi*S.hi*(3-2*S.hi);gl.uniform1f(U.uHi,e);gl.uniform1f(U.uRelief,S.relief*S.reliefK);
    gl.uniform1f(U.uLiveK,S.liveK*S.lights);gl.uniform2f(U.uLiveAB,liveAB[0],liveAB[1]);
    gl.uniform1f(U.uPinK,Math.max(.25,Math.min(1.7,.8*W/S.Rs)));gl.uniform1f(U.uLights,S.lights);gl.uniform1f(U.uPulse,S.pulse);gl.uniform1f(U.uExpo,S.expo);gl.uniform1f(U.uAA,1.1*dpr*D/f);
    gl.uniform3fv(U.uSun,sV);gl.uniform3fv(U.uSunB,sB);gl.uniform3fv(U.uAtm,S.tint);gl.uniform3fv(U.uHome,homeV);
    gl.drawArrays(gl.TRIANGLES,0,3)}
  document.addEventListener('visibilitychange',()=>{hidden=document.hidden;last=0;if(hidden)S.flowT0=0;else{S.sunT=0;S.boost=.3}});   // away and back: the clouds start again from where they really are
  init();if(gl){resize();raf=requestAnimationFrame(frame)}
  const DEF=[.32,.6,1.0];
  function tintOf(hex){if(!hex)return DEF.slice();const c=parseInt(hex.slice(1),16);const lin=v=>Math.pow(v/255,2.2);const r=lin(c>>16&255),g=lin(c>>8&255),b=lin(c&255);const m=Math.max(r,g,b)||1;
    return[DEF[0]*.6+r/m*.4,DEF[1]*.6+g/m*.4,DEF[2]*.6+b/m*.4]}   // a hint of the person's colour in the air, the planet stays real
  function homeDelta(){let d=(HOME.lon*DEG-S.lam)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d}
  function status(){if(!gl||failed)return'Earth: 3D drawing is not available on this browser';
    const L=S.texLog,ok=k=>/ ok/.test(L[k]||''),f=k=>ok(k+'.jpg')?'4K ✓':ok(k+' 2K')?('2K'+(L[k+'.jpg']&&!/kept|pass|file →/.test(L[k+'.jpg'])?' (4K: '+L[k+'.jpg']+')':'')):'…';
    return'Earth pictures — colour '+f('day')+' · relief '+f('nrm')+' · clouds & lights '+f('data')+' · 8K '+(hiState===2?'✓':hiState===3?('off'+(L['8K']?' — '+L['8K']:'')):'…')+(gl2?'':' · WebGL 1')}
  function diag(){let r={};try{const g=gl&&gl.getExtension('WEBGL_debug_renderer_info');r={gl:gl2?2:gl?1:0,max:gl?gl.getParameter(gl.MAX_TEXTURE_SIZE):0,gpu:g?String(gl.getParameter(g.UNMASKED_RENDERER_WEBGL)).slice(0,80):''}}catch(e){}
    let res=[];try{res=performance.getEntriesByType('resource').filter(e=>/\.jpg/.test(e.name)).slice(-12).map(e=>({n:String(e.name).slice(-90),st:e.responseStatus||0,sz:e.transferSize||0,ms:Math.round(e.duration)}))}catch(e){}
    return{t:new Date().toISOString(),ua:navigator.userAgent.slice(0,160),href:String(location.href).split('?')[0].slice(0,160),base:String(document.baseURI).slice(0,160),origin:String(self.origin),
      dpr:window.devicePixelRatio||1,w:innerWidth,h:innerHeight,...r,hi:hiState,log:JSON.parse(JSON.stringify(S.texLog)),errs:S.errs.slice(-8),res,status:status()}}
  return{S,ok:()=>!!gl&&!failed,hi:()=>hiState===2,sunNow,status,diag,
    geom(Rs,cy,instant){S.tRs=Rs;S.tcy=cy;if(instant){S.Rs=Rs;S.cy=cy;S.vR=S.vC=0}},
    /* the opening shot drives the camera directly: radius, centre (stage coordinates), tilt and turn */
    view(o){S.fixed=1;if(o.Rs!=null){S.Rs=S.tRs=o.Rs}if(o.cy!=null){S.cy=S.tcy=o.cy}if(o.phi!=null)S.phi=o.phi;if(o.lam!=null)S.lam=o.lam;if(o.D!=null)S.D=o.D;if(o.ox!=null)S.ox=o.ox;S.vR=S.vC=0;S.boost=.3},
    release(){S.fixed=0;S.vR=S.vC=0},
    spin(d){if(S.evOn)return;S.hm=null;S.lam+=d;S.boost=.4},          // (while you hold the planet up close, the dial never turns it)
    /* back to Gwalior by the shortest way round */
    home(ms){if(S.evOn)return;const d=homeDelta();if(Math.abs(d)<1e-4){S.hm=null;return}S.hm={t0:performance.now(),L0:S.lam,d,ms:ms||1300};S.boost=(ms||1300)/1000+.3},
    /* the cube swipe: offset follows the finger; fold() keeps it when the page lands */
    swipe(rad){S.hm=null;S.sw=rad;S.boost=.4},fold(){S.lam+=S.sw;S.sw=0},
    pulse(){S.pulse=1;S.boost=1.5},
    tint(hex){S.tTint=DEF.slice()},                 // two-tone: the air stays the real blue for everyone
    tintMix(a,b,k){S.tTint=DEF.slice()},
    tintDefault(){S.tTint=DEF.slice()},
    /* live clouds: a fresh world cloud map (ImageBitmap or canvas) and the levels that make it match the built-in clouds */
    live(x,ab){if(!gl||failed||!tLive){free(x);return false}
      try{gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,tLive);unpack();
        if(gl2)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,x);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,x);
        params();if(gl2)gl.generateMipmap(gl.TEXTURE_2D);note('live',(x.width||0)+'×'+(x.height||0)+' ok')}catch(e){note('live','GPU refused');free(x);return false}
      free(x);liveAB=ab||[1,0];S.live=1;S.boost=2;return true},
    liveOff(){S.live=0;S.boost=2},
    /* the sun: where it really is now (the phone's clock), or a fixed late morning over India */
    sunMode(real){if(real){S.sunFix=0;S.sunT=0;S.sunB=sunNow();S.skyT=0}else{const d=new Date();d.setUTCHours(5,0,0,0);S.sunFix=1;S.sunB=sunNow(d);S.skyT=d.getTime()}S.boost=1},
    /* the camera, for anything drawn in the same sky (the stars): body ← view matrix, focal length and centre in CSS pixels */
    cam(){const D=S.D;if(!W)resize();return{m:rot(),f:S.Rs/Math.tan(Math.asin(1/D)),cx:(W||innerWidth)/2+S.ox,cy:S.oy+S.cy,D,W:W||innerWidth,H:CH||innerHeight}},
    camKey(){return(S.lam+S.sw).toFixed(5)+','+S.phi.toFixed(5)+','+S.Rs.toFixed(1)+','+S.ox.toFixed(1)+','+(S.oy+S.cy).toFixed(1)+','+S.D.toFixed(4)+','+(W||innerWidth)+','+(CH||innerHeight)},
    homeDelta}
})();
