/* ================= the real sky =================
   41,000 real stars (every star brighter than magnitude 8, from the Hipparcos catalogue via d3-celestial) and the Milky Way,
   each exactly where it is right now. The sky turns around the planet once a sidereal day by the phone's clock, and every
   turn of the camera — moving through days, zooming, the opening shot — carries it along, as a real camera in orbit would.
   The planet hides what is behind it simply by being drawn over the sky (it is opaque), so the sky never cuts a hole of its
   own — a hole computed for a slightly different screen size is what once showed as a black disc under the Earth. */
const SKY=(()=>{
  const cv=$('stars'),x=cv.getContext('2d'),mwc=document.createElement('canvas'),mx=mwc.getContext('2d');
  let cat=null,n=0,mw=null,MW=0,MH=0,img=null,key='',drawn=0,dpr=1,W=0,H=0;
  const gmst=t=>{const d=t/864e5+2440587.5-2451545;return((280.46061837+360.98564736629*d)%360)*DEG};
  /* star colour from its B−V index: hot blue-white → sun-like white → cool orange */
  function col(bv){const k=Math.max(-.3,Math.min(1.8,bv));
    if(k<0)return[.74,.82,1];if(k<.45)return[.86+.3*k,.9+.2*k,1];if(k<1.1){const t=(k-.45)/.65;return[1,1-.1*t,1-.25*t]}const t=Math.min(1,(k-1.1)/.7);return[1,.9-.12*t,.75-.2*t]}
  let cs=[];
  fetch('tex/sky.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{const dv=new DataView(b);n=b.byteLength/6|0;const c=new Float32Array(n*6),k=[];
    for(let i=0;i<n;i++){const ra=dv.getUint16(i*6,true)/65535*2*Math.PI,de=(dv.getUint16(i*6+2,true)/65535*180-90)*DEG,mag=dv.getUint8(i*6+4)/25-2,bv=dv.getUint8(i*6+5)/100-.5,[r,g,bl]=col(bv);
      /* how a star looks: brightness and size both follow its magnitude — the faintest (8) are pin-pricks you only just see */
      c.set([Math.cos(de)*Math.sin(ra),Math.sin(de),Math.cos(de)*Math.cos(ra),Math.max(.2,Math.min(1,1.02-(mag+1.5)*.09)),Math.max(.5,1.6-(mag+1.5)*.14),mag],i*6);
      k.push(`rgb(${r*255|0},${g*255|0},${bl*255|0})`)}
    cat=c;cs=k;key=''}).catch(()=>{});
  const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=MW=im.width;c.height=MH=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
    const d=g.getImageData(0,0,MW,MH).data;mw=new Uint8Array(MW*MH);for(let i=0;i<mw.length;i++)mw[i]=d[i*4];key=''};im.src='tex/mw.jpg';
  /* the canvas takes its size from the page (it runs a little past the bottom of the screen, under the home bar) */
  function size(){dpr=Math.min(2,devicePixelRatio||1);cv.style.width='';cv.style.height='';W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);key=''}
  /* the Milky Way: worked out on a coarse grid (one sample per 6 px) and drawn smoothed — it is a soft glow anyway */
  function milkyWay(c,ct,st){const cs=6,gw=Math.ceil(W/cs)+1,gh=Math.ceil(H/cs)+1;if(mwc.width!==gw||mwc.height!==gh||!img){mwc.width=gw;mwc.height=gh;img=mx.createImageData(gw,gh)}
    const d=img.data,m=c.m,f=c.f,D=c.D;
    for(let j=0;j<gh;j++){const vy=(c.cy-j*cs)/f;for(let i=0;i<gw;i++){const vx=(i*cs-c.cx)/f,L=1/Math.sqrt(vx*vx+vy*vy+1),ux=vx*L,uy=vy*L,uz=-L,k=(i+j*gw)*4;
      const bx=m[0][0]*ux+m[0][1]*uy+m[0][2]*uz,by=m[1][0]*ux+m[1][1]*uy+m[1][2]*uz,bz=m[2][0]*ux+m[2][1]*uy+m[2][2]*uz;
      const ix=bx*ct+bz*st,iz=bz*ct-bx*st;
      let u=Math.atan2(ix,iz)/(2*Math.PI);if(u<0)u+=1;const v=(.5-Math.asin(Math.max(-1,Math.min(1,by)))/Math.PI);
      const p=mw[Math.min(MH-1,v*MH|0)*MW+Math.min(MW-1,u*MW|0)]/255;
      d[k]=240;d[k+1]=238;d[k+2]=255;d[k+3]=p*p*40+p*16}}
    mx.putImageData(img,0,0);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(mwc,0,0,gw*cs,gh*cs)}
  function draw(c){const t=Earth.S.skyT||Date.now(),th=gmst(t),ct=Math.cos(th),st=Math.sin(th),m=c.m,D=c.D,f=c.f;
    x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
    if(mw)milkyWay(c,ct,st);
    STARS=[];if(!cat)return;
    for(let i=0;i<n;i++){const o=i*6,ix=cat[o],iy=cat[o+1],iz=cat[o+2];
      const bx=ix*ct-iz*st,bz=iz*ct+ix*st;                                         // the sky as the turning Earth sees it now
      const vz=m[0][2]*bx+m[1][2]*iy+m[2][2]*bz;if(vz>-1e-3)continue;              // behind the camera
      const vx=m[0][0]*bx+m[1][0]*iy+m[2][0]*bz,vy=m[0][1]*bx+m[1][1]*iy+m[2][1]*bz;
      const sx=c.cx+f*vx/-vz,sy=c.cy-f*vy/-vz;if(sx<-8||sx>W+8||sy<-8||sy>H+8)continue;
      const a=cat[o+3],r=cat[o+4];x.fillStyle=cs[i];
      if(cat[o+5]<2){x.globalAlpha=a*.1;x.beginPath();x.arc(sx,sy,r*4.2,0,6.2832);x.fill();x.globalAlpha=a*.28;x.beginPath();x.arc(sx,sy,r*2,0,6.2832);x.fill()}
      x.globalAlpha=a;if(r<.8)x.fillRect(sx-r,sy-r,r*2,r*2);else{x.beginPath();x.arc(sx,sy,r,0,6.2832);x.fill()}
      if(STARS.length<700)STARS.push({x:sx,y:sy,r,a,c:cs[i]})}
    x.globalAlpha=1;
    drawn=performance.now()}
  /* redraw only when the camera moved (or every 20 s, as the sky turns) */
  let last=null;
  function loop(){requestAnimationFrame(loop);if(document.hidden)return;
    if(cv.clientWidth!==W||cv.clientHeight!==H||Math.min(2,devicePixelRatio||1)!==dpr)size();   // re-measured every frame: never stretched
    const k=Earth.camKey()+(cat?1:0)+(mw?1:0)+W+'x'+H;
    if(k===key&&performance.now()-drawn<2e4)return;key=k;last=Earth.cam();draw(last)}
  size();addEventListener('resize',()=>{clearTimeout(size._t);size._t=setTimeout(size,200)});requestAnimationFrame(loop);
  return{redraw(){key=''},check(){return{W,H,dpr,bw:cv.width,bh:cv.height,cw:cv.clientWidth,ch:cv.clientHeight,cx:last&&last.cx,cy:last&&last.cy,f:last&&last.f}}}
})();
