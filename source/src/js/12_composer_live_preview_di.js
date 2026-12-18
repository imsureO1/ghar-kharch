/* ================= composer: live preview + dictation ================= */
const MIC='<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const UP='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
let listening=false,base='',tgtWho=null;
function syncBtn(){const b=$('go');const typed=$('q').value.trim();b.classList.toggle('rec',listening);
  b.innerHTML=listening?'<svg width="16" height="16" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="currentColor"/></svg>':(typed?UP:dict?MIC:KBD);
  b.setAttribute('aria-label',listening?'Stop':(typed?'Save':dict?'Speak':'Type'))}
/* no microphone here: the button shows a keyboard and opens it */
const KBD='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M8 14h8"/></svg>';
/* the live read-out under the text box: as you type or speak, it shows — big — what the app understood */
const dayWord=iso_=>{const t=iso(T0);return iso_===t?'Today':iso_===iso(addD(T0,-1))?'Yesterday':nice(iso_)};
function pvHTML(pid){const v=$('q').value.trim();if(!v)return '';const f0=filt;filt=pid;const p=parse(v);filt=f0;const c=cat(p.cat);
  const who=c.t?mName(p.who)+' → '+mName(c.t):mName(p.who),sub=[who,p.mode,dayWord(p.d)].join(' · ');
  const it=!c.t&&!p.guessed?itemOf(v,p.cat):null;   // and what inside it: Eating Out › Pepsi
  return `<div class="pvi" style="background:${c.c}">${svgI(c.i||'tag',22)}</div><div class="pvm"><b>${esc(p.guessed?'Other':c.n+(it?' › '+(it.kind||it.item):''))}</b><span>${esc(p.guessed?sub+' · set it later by tapping the entry':sub)}</span></div><div class="pva${p.amt>0?'':' no'}">${p.amt>0?inr(p.amt):'₹ ?'}</div>`}
function preview(){const v=$('q').value.trim(),pv=$('pv');let who=null;
  if(v){const p=parse(v);const c=cat(p.cat);pv.innerHTML=pvHTML(filt);pv.classList.add('on');who=c.t||p.who}
  else pv.classList.remove('on');
  if(who!==tgtWho){tgtWho=who;$('pgd').querySelectorAll('[data-pd]').forEach(b=>b.classList.toggle('tgt',!!who&&b.dataset.pd===who&&who!==filt))}}
$('q').addEventListener('input',()=>{syncBtn();preview()});
$('q').addEventListener('focus',()=>jelly($('form'),.25));
$('q').addEventListener('blur',()=>{if(!$('q').value.trim()){tgtWho=null;$('pgd').querySelectorAll('.tgt').forEach(b=>b.classList.remove('tgt'))}});
$('form').addEventListener('submit',e=>{e.preventDefault();
  if(listening){dict.stop().then(()=>submit($('q').value)).catch(()=>{});return}
  if(!$('q').value.trim()&&dict){base='';dict.start().catch(er=>{if(er&&er.code==='not_granted'){dict=null;syncBtn()}toast('Microphone not available','Type instead, or use the mic on your keyboard')});return}
  if(!$('q').value.trim()){$('q').focus();return}   // nothing typed and no microphone: open the keyboard (its own mic works)
  submit($('q').value);$('q').blur()});

/* voice typing: the phone's own speech recognition (Safari and Chrome have it built in). Hindi or English (India) — set in
   Settings. Where it isn't available, the mic on the keyboard still works. */
function mkDict(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return null;
  let rec=null,stopOk=null;const h={};
  return{onPartial(f){h.p=f},onFinal(f){h.f=f},onState(f){h.s=f},
    start(){return new Promise((ok,no)=>{let started=false,fin='';
      try{rec=new SR();rec.lang=ls.get('gk_lang','en-IN');rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1}catch(e){no({code:'failed'});return}
      rec.onstart=()=>{started=true;h.s&&h.s({state:'listening'});ok()};
      rec.onresult=e=>{let f='',t='';for(let i=0;i<e.results.length;i++){const r=e.results[i];if(r.isFinal)f+=r[0].transcript;else t+=r[0].transcript}fin=f;h.p&&h.p({text:(f+' '+t).trim()})};
      rec.onerror=e=>{const c=e.error==='not-allowed'||e.error==='service-not-allowed'?'not_granted':e.error;if(!started)no({code:c});else if(c==='not_granted')toast('Microphone not allowed','Allow it in Settings, or use the mic on your keyboard',false)};
      rec.onend=()=>{rec=null;if(fin&&h.f)h.f({text:fin});h.s&&h.s({state:'idle'});if(stopOk){stopOk();stopOk=null}if(!started)no({code:'failed'})};
      try{rec.start()}catch(e){no({code:'failed'})}})},
    stop(){return new Promise(ok=>{if(!rec){ok();return}stopOk=ok;try{rec.stop()}catch(e){ok()}setTimeout(()=>{if(stopOk){stopOk();stopOk=null}},1500)})}}}
function initDict(){dict=mkDict();if(!dict){syncBtn();return}
  dict.onPartial(({text})=>{if(text){$('q').value=(base+' '+text).trim();preview()}});
  dict.onFinal(({text})=>{base=(base+' '+text).trim();$('q').value=base;preview();syncBtn()});
  dict.onState(({state})=>{listening=state!=='idle';syncBtn();$('q').placeholder=listening?'Listening…':qHint()});syncBtn()}
/* the field says what it is for; once you are in it, it shows how */
const qHint=()=>document.activeElement===$('q')?'e.g. Milk 60 cash':'Add an expense';
$('q').addEventListener('focus',()=>{if(!listening)$('q').placeholder=qHint()});$('q').addEventListener('blur',()=>{if(!listening)$('q').placeholder=qHint()});
