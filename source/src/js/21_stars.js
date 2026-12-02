/* ================= stars ================= */
/* one fixed star field behind everything; the water drop reads the same list to show them refracted */
function drawStars(){const c=$('stars'),x=c.getContext('2d'),d=Math.min(2,devicePixelRatio||1),w=innerWidth,h=innerHeight+80;c.width=w*d;c.height=h*d;c.style.height=h+'px';x.setTransform(d,0,0,d,0,0);
  let s=987654321;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;const n=Math.round(w*h/1500);STARS=[];
  for(let i=0;i<n;i++){const px=rnd()*w,py=rnd()*h,big=rnd()<.045,r=big?.8+rnd()*.5:.25+rnd()*.5,a=big?.65+rnd()*.3:.16+rnd()*.45,hue=rnd();
    const col=hue<.14?'#afcdff':hue>.94?'#ffe1b9':'#fff';STARS.push({x:px,y:py,r,a,c:col});
    x.globalAlpha=a;x.fillStyle=col;x.beginPath();x.arc(px,py,r,0,7);x.fill()}
  x.globalAlpha=1;drawArc()}
drawStars();addEventListener('resize',()=>{clearTimeout(drawStars._t);drawStars._t=setTimeout(drawStars,250)});
