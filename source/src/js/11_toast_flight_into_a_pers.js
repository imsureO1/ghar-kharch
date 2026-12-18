/* ================= toast + flight to where the money went ================= */
let tt,actFn=null;function toast(msg,sub,undo){actFn=null;$('undo').textContent='Undo';$('tmsg').innerHTML=esc(msg)+(sub?'<small>'+esc(sub)+'</small>':'');$('undo').hidden=!undo;const t=$('toast');t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),4200)}
/* a toast with its own button (Open, Reload…) instead of Undo */
function toastAct(msg,sub,label,fn,ms){toast(msg,sub,true);$('undo').textContent=label;actFn=fn;clearTimeout(tt);tt=setTimeout(()=>{$('toast').classList.remove('on');actFn=null},ms||6500)}
const NOTES=[587.33,698.46,880,1046.5,783.99,659.25,523.25];
const noteOf=id=>NOTES[Math.max(0,M().findIndex(m=>m.id===id))%NOTES.length];
const chipEl=id=>$('pgd').querySelector(`[data-pd="${CSS.escape(id||'')}"]`);   // a person's page dot in the header
function fly(text,color,fromEl,toEl,done){
  const g=fromEl.getBoundingClientRect(),tg=toEl.getBoundingClientRect();
  const sx=g.left+Math.min(g.width,120)/2+(fromEl.id==='q'?20:0),sy=g.top+g.height/2,ex=tg.left+tg.width/2,ey=tg.top+tg.height/2;
  const pan=(ex/innerWidth)*2-1;
  if(RM||!document.body.animate){done(pan);return}
  const d=document.createElement('div');d.className='fly';d.textContent=text;d.style.setProperty('--c',color);document.body.appendChild(d);
  const P=(x,y,s,r)=>`translate(${x}px,${y}px) translate(-50%,-50%) scale(${s}) rotate(${r}deg)`;
  const lift=Math.max(60,Math.abs(sy-ey)*.6+40),mx=(sx+ex)/2,my=Math.min(sy,ey)-lift;
  const a=d.animate([{transform:P(sx,sy,.35,0),opacity:0},{transform:P(sx+(mx-sx)*.25,sy-(sy-my)*.55,1.15,-5),opacity:1,offset:.25},{transform:P(mx,my,1,3),offset:.55},{transform:P(ex,ey,.85,0),opacity:1,offset:.86},{transform:P(ex,ey,.15,0),opacity:0}],{duration:920,easing:'cubic-bezier(.45,0,.2,1)'});
  a.onfinish=()=>{d.remove();const rp=document.createElement('div');rp.className='ripple';rp.style.left=ex+'px';rp.style.top=ey+'px';document.body.appendChild(rp);
    rp.animate([{transform:'scale(.5)',opacity:1},{transform:'scale(7)',opacity:0}],{duration:700,easing:'ease-out'}).onfinish=()=>rp.remove();
    jelly(toEl,1.4);done(pan)}}
async function submit(raw){
  raw=raw.trim();if(!raw)return;const p=parse(raw);
  if(!(p.amt>0)){toast('No amount found','Try “Milk 60 cash”');jelly($('form'),.6);AU.low();return}
  if(!me){openPick(null);return}
  const id='x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const o={amt:p.amt,cat:p.cat,who:p.who,by:me,mode:p.mode,d:p.d,note:p.note,text:raw.slice(0,140),ts:Date.now()};
  const c=cat(o.cat),tr=c.t;
  /* the amount flies to whatever on this screen it changes: the total if it counts here, otherwise that person's page dot */
  const fromEl=$('q'),toEl=(tr?chipEl(tr):(!filt||filt===o.who)?$('total'):chipEl(o.who))||$('total');
  $('q').value='';syncBtn();preview();lastId=id;undoFn=null;mode=p.mode;ls.set('hx_mode',mode);jelly($('go'),1.4);haptic();
  fly(inr(o.amt),c.c,fromEl,toEl,pan=>{AU.soft();haptic();Earth.pulse();jelly($('total'),1)});
  newId=id;
  const it=tr?null:itemOf(raw,o.cat);
  try{await put(id,o);toast(inr(o.amt)+' · '+c.n,[it?it.kind||it.item:'',mName(o.who)+(tr?' → '+mName(tr):''),o.mode].filter(Boolean).join(' · '),true)}
  catch(e){toast('Could not save',e&&e.code==='quota_exceeded'?'Storage is full':'Please try again');return}
}
$('undo').onclick=async()=>{if(actFn){const f=actFn;actFn=null;$('toast').classList.remove('on');try{await f()}catch(e){}return}if(undoFn){const f=undoFn;undoFn=null;$('toast').classList.remove('on');try{await f()}catch(e){}return}if(lastId){const id=lastId;lastId=null;$('toast').classList.remove('on');try{await drop(id);AU.low()}catch(e){}}};

