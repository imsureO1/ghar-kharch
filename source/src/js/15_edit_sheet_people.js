/* ================= edit sheet ================= */
let ed=null,edCat0=null;
function chips(el,list,val,key,ico){el.innerHTML=list.map(x=>`<button type="button" class="${x[key]===val?'on':''}${ico?' ich':''}" data-v="${esc(x[key])}"${ico?` style="--c:${x.c}"`:''}>${ico?`<i>${svgI(x.i||'tag',15)}</i>`:''}${esc(x.n)}</button>`).join('')}
function openEd(r,el){ed={...r};edCat0=r.cat;$('eA').value=r.amt;$('eD').value=r.d;$('eN').value=r.note||'';
  $('eBy').textContent=(r.by?'Written by '+mName(r.by):'')+(r.text?' · said “'+r.text+'”':'');drawEd();openSheet('sheet',el)}
function drawEd(){const all=[...cats(),...M().map(m=>({k:'t:'+m.id,n:'Given to '+m.n,c:m.c,i:'give'}))];chips($('eC'),all,ed.cat,'k',1);chips($('eW'),M().map(m=>({k:m.id,n:m.n})),ed.who,'k');chips($('eM'),MODES,ed.mode,'n')}
$('eC').onclick=e=>{const b=e.target.closest('[data-v]');if(b){ed.cat=b.dataset.v;drawEd()}};
$('eW').onclick=e=>{const b=e.target.closest('[data-v]');if(b){ed.who=b.dataset.v;drawEd()}};
$('eM').onclick=e=>{const b=e.target.closest('[data-v]');if(b){ed.mode=b.dataset.v;drawEd()}};
$('ok').onclick=async()=>{if(!ed)return;const a=parseFloat($('eA').value);if(!(a>0)){$('eA').focus();return}
  const {id,...o}=ed;o.amt=a;o.d=$('eD').value||o.d;o.note=$('eN').value.trim();ed=null;closeSheet();
  const taught=o.cat!==edCat0&&!o.cat.startsWith('t:')?learnFrom(o.text||o.note,o.cat):[];
  try{await put(id,o);toast(taught.length?'Saved · learned “'+taught.join('”, “')+'”':'Saved',taught.length?'Next time it goes to '+cat(o.cat).n+' by itself':inr(a)+' · '+cat(o.cat).n,false)}catch(e){toast('Could not save','Please try again',false)}};
/* teaching: when you move an entry to another category, its own words (not amounts, names, payment words) remember that category for everyone */
function learnFrom(text,c){if(!text)return[];const skip=new Set([...M().flatMap(p=>memWords(p).flatMap(toks)),...MODES.flatMap(x=>x.w.flatMap(toks)),...GIVE.flatMap(toks),...WEEK.flat().flatMap(toks),'kal','parso','yesterday','today','aaj']);
  const raw=String(text).split(/\s+/).filter(Boolean);
  const words=raw.map(w=>({w:w.replace(/[^\p{L}\p{N}]/gu,''),t:toks(w)[0]||''})).filter(x=>x.t&&x.t.length>=3&&!/^\d/.test(x.t)&&!STOP.has(x.t)&&!skip.has(x.t)&&!NUMW[x.t]&&!NUMM[x.t]&&!NUMF[x.t]&&!(WX.get(x.t)||WX.get(sing(x.t))||(x.t.length>=4&&WP.get(phon(x.t)))));   // only words the library doesn't already know
  const pick=words.sort((a,b)=>b.t.length-a.t.length).slice(0,3);if(!pick.length)return[];
  cfg.learn=cfg.learn||{};pick.forEach(x=>{cfg.learn[phon(x.t)]={c,w:x.w.toLowerCase()}});learnIdx();saveCfg();return pick.map(x=>x.w)}
$('del').onclick=async()=>{if(!ed)return;const id=ed.id;ed=null;closeSheet();const o=rows.find(r=>r.id===id);try{await drop(id);AU.low();undoDel(o)}catch(e){toast('Could not delete','',false)}};
$('list').addEventListener('click',e=>{if(e.target.closest('[data-del]')){const r=e.target.closest('[data-id]');if(r)killRow(r,false);return}if(e.target.closest('[data-again]')){const r=e.target.closest('[data-id]');if(r)againRow(r);return}if(swJust){swJust=false;return}if(openRow){closeRow(openRow);return}const r=e.target.closest('[data-id]');if(!r)return;const x=rows.find(o=>o.id===r.dataset.id);if(x)openEd(x,r)});
