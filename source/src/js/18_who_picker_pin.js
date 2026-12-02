/* ================= who picker + PIN ================= */
let pinFor=null,pinVal='';
function openPick(from){pinFor=null;drawPick();$('pickX').style.visibility=me?'visible':'hidden';openSheet('pick',from)}
function drawPick(){
  if(!pinFor){$('pickBody').innerHTML=`<div class="pick">${M().map(m=>`<button class="pk glass${m.id===me?' cur':''}" data-pk="${esc(m.id)}"><span class="dot" style="background:radial-gradient(120% 120% at 30% 20%,rgba(255,255,255,.55),${m.c} 60%)">${esc(m.n[0]||'?')}</span><span>${esc(m.n)}</span></button>`).join('')}</div><p class="foot">Entries you add from this phone are saved under this ID. Change names and PINs in Settings.</p>`;
    if(!RM)$('pickBody').querySelectorAll('.pk').forEach((x,i)=>x.animate([{transform:'translateY(30px) scale(.8)',opacity:0,filter:'blur(6px)'},{transform:'none',opacity:1,filter:'blur(0)'}],{duration:600,delay:80+i*70,easing:SPRING,fill:'backwards'}));return}
  const m=mem(pinFor);$('pickBody').innerHTML=`<div class="pinw"><span class="dot" style="width:56px;height:56px;margin:0 auto;font-size:22px;background:${m.c}">${esc(m.n[0])}</span><div class="big2">Enter ${esc(m.n)}’s PIN</div><div class="pd" id="pd">${[0,1,2,3].map(i=>`<i class="${i<pinVal.length?'f':''}"></i>`).join('')}</div>
    <div class="pp">${['1','2','3','4','5','6','7','8','9','back','0','⌫'].map(k=>`<button class="${k.length>1?'e':''}" data-k="${k}">${k==='back'?'Back':k}</button>`).join('')}</div></div>`}
function choose(id){me=id;ls.set('hx_me',id);render();drawSet();closeSheet();const m=mem(id);toast('Hi, '+m.n,'New entries from this phone are saved as '+m.n,false);const av=chipEl(id);av&&jelly(av,1.4)}
$('pickBody').addEventListener('click',e=>{const p=e.target.closest('[data-pk]');if(p){const m=mem(p.dataset.pk);jelly(p,1);if(m.pin&&m.id!==me){pinFor=m.id;pinVal='';drawPick()}else setTimeout(()=>choose(m.id),180);return}
  const k=e.target.closest('[data-k]');if(!k)return;const v=k.dataset.k;
  if(v==='back'){pinFor=null;drawPick();return}if(v==='⌫'){pinVal=pinVal.slice(0,-1);drawPick();return}
  if(pinVal.length<4)pinVal+=v;drawPick();
  if(pinVal.length===4){const m=mem(pinFor);if(pinVal===m.pin)setTimeout(()=>choose(m.id),150);else{const d=$('pd');d.classList.add('bad');AU.low();haptic();setTimeout(()=>{pinVal='';drawPick()},450)}}});



