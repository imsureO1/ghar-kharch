/* ================= account: sign in with an email code, ask to join, the admin accepts =================
   Like a follow request: someone signs in with their email and asks to join; the family's admin sees the request (a red badge
   next to the date at the top, and in Settings) and accepts or discards it; the person's app notices by itself and lets them in.
   The very first account on a new server becomes the admin. With no server set up, none of this shows. */
const IOS_SAFARI=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)&&!STANDALONE();
const ACCT_FLOW=(()=>{
  let view='email',email=ls.get('gk_email',''),busy=false,resendAt=0,resT=0,fam=ls.get('gk_fam',[]),pollT=0,menuFor=null;
  const okMail=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
  const nameOf=m=>m.name||String(m.email||'').split('@')[0]||'Someone';
  function err(t){const e=$('aErr');if(e)e.textContent=t||''}
  const T={email:['Sign in',1],code:['Sign in',1],name:['Join the family',0],wait:['Request sent',1],declined:['Not accepted',1],admin:['Welcome',0],joined:['Welcome',0]};
  function draw(){const b=$('acctBody');const [t,cl]=T[view]||['Account',1];$('acctT').textContent=t;$('acctX').style.visibility=cl?'visible':'hidden';
    if(view==='email')b.innerHTML=`<div class="acc"><div class="aic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.6 7.2 8.4 5.9 8.4-5.9"/></svg></div><div class="big2">Sign in with email</div>
      <p class="sub">We’ll email you a code. No password to remember.</p>
      <div class="box"><div class="fl"><input id="aEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Your email" value="${esc(email)}" enterkeyhint="send" aria-label="Email"></div></div>
      <button class="btn y wide" data-a="send">Send code</button>
      <button class="lnk" data-a="skip">Not now — use on this phone only</button><p class="aerr" id="aErr"></p>${IOS_SAFARI()?'<div class="inst" style="text-align:left"><b>First, put the app on your Home Screen</b>Tap <span class="shr"></span> Share below, then <b>Add to Home Screen</b>, open it from there and sign in inside it. (The Home Screen app keeps its own sign-in.)</div>':''}</div>`;
    else if(view==='code'){b.innerHTML=`<div class="acc"><div class="aic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/></svg></div><div class="big2">Enter the code</div>
      <p class="sub">Sent to <b>${esc(email)}</b>. It can take a minute — check Spam too.</p>
      <input id="aCode" class="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="10" placeholder="······" enterkeyhint="done" aria-label="Code from the email">
      <button class="btn y wide" data-a="verify">Sign in</button>
      <div class="row2"><button class="lnk" data-a="back">Change email</button><button class="lnk" data-a="resend" id="aRes">Send again</button></div><p class="aerr" id="aErr"></p>
      <div class="lbox"><button class="lnk" data-a="showlink">Email has a link, not a code?</button>
        <div id="aLinkBox" hidden><p class="sub" style="font-size:14px;margin:8px 4px 12px">In the email, <b>press and hold</b> the link → <b>Copy Link</b>. Don’t tap it. Then:</p>
        <button class="btn y wide" data-a="pastelink">Paste the link</button>
        <div class="box" style="margin-top:10px"><div class="fl"><input id="aLink" placeholder="…or paste it here" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Link from the email"></div></div></div></div></div>`;resTick()}
    else if(view==='name')b.innerHTML=`<div class="acc"><div class="aic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="8" r="3.6"/><path d="M3.5 20.5c1.2-3.8 3.6-5.6 6.5-5.6 1.4 0 2.7.4 3.8 1.2"/><path d="M18 14.5v6M15 17.5h6"/></svg></div><div class="big2">Ask to join the family</div>
      <p class="sub">Signed in as <b>${esc((ACCT.u||{}).email||email)}</b>. Write your name so the admin knows it’s you.</p>
      <div class="box"><div class="fl"><input id="aName" maxlength="30" placeholder="Your name" value="${esc(ls.get('gk_myname',''))}" autocapitalize="words" enterkeyhint="send" aria-label="Your name"></div></div>
      <button class="btn y wide" data-a="req">Send request</button>
      <p class="sub" style="font-size:13px;margin-top:12px">The first person on a new family becomes its admin straight away.</p>
      <button class="lnk" data-a="out">Use a different email</button><p class="aerr" id="aErr"></p></div>`;
    else if(view==='wait')b.innerHTML=`<div class="acc"><div class="aic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.1 2"/></svg></div><div class="big2">Waiting for the admin</div>
      <p class="sub">Your request has reached the family’s admin. As soon as they accept it, this phone joins by itself — you’ll see it right here.</p>
      <button class="btn wide" data-a="check">Check now</button>
      <button class="btn wide" data-a="meanwhile">Use on this phone meanwhile</button>
      <button class="lnk" data-a="out">Sign out</button><p class="aerr" id="aErr"></p></div>`;
    else if(view==='declined')b.innerHTML=`<div class="acc"><div class="aic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M8.6 15.4l6.8-6.8"/></svg></div><div class="big2">Request not accepted</div>
      <p class="sub">The admin didn’t accept <b>${esc((ACCT.u||{}).email||email)}</b>. You can still use the app on this phone, or sign in with another email.</p>
      <button class="btn wide" data-a="meanwhile">Use on this phone only</button>
      <button class="lnk" data-a="out">Sign in with another email</button></div>`;
    else if(view==='admin')b.innerHTML=`<div class="acc"><div class="aic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2 5.4 6v5.2c0 4.1 2.8 7.7 6.6 9.4 3.8-1.7 6.6-5.3 6.6-9.4V6z"/><path d="m9.1 12.2 2 2 3.9-4"/></svg></div><div class="big2">You’re the admin</div>
      <p class="sub">This is a new family. When someone opens the app and signs in with their email, their request comes to you — a red badge next to the date, and in Settings — and you accept or discard it.</p>
      <button class="btn y wide" data-a="done">Start</button></div>`;
    else if(view==='joined')b.innerHTML=`<div class="acc"><div class="aic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="m8.2 12.4 2.6 2.6 5-5.2"/></svg></div><div class="big2">You’re in!</div>
      <p class="sub">The family’s entries are coming to this phone. Everything you add now is shared with the family.</p>
      <button class="btn y wide" data-a="done">Start</button></div>`}
  function show(v){view=v;draw();if(!openS||openS.id!=='acct')openSheet('acct',null);clearTimeout(pollT);if(v==='wait')poll()}
  function resTick(){clearTimeout(resT);const r=$('aRes');if(!r)return;const s=Math.ceil((resendAt-Date.now())/1000);
    if(s>0){r.disabled=true;r.textContent='Send again in '+s+'s';resT=setTimeout(resTick,1000)}else{r.disabled=false;r.textContent='Send again'}}
  async function act(btn,fn){if(busy)return;busy=true;err('');const t=btn&&btn.innerHTML;if(btn){btn.disabled=true;btn.innerHTML='<span class="spin"></span>'+btn.textContent}
    try{await fn()}catch(e){console.warn('account step failed',e);err(errText(e));AU.low()}finally{busy=false;if(btn&&btn.isConnected){btn.disabled=false;btn.innerHTML=t}}}
  async function send(btn){const e=String($('aEmail').value||'').trim().toLowerCase();if(!okMail(e)){err('That email doesn’t look right.');jelly($('aEmail').closest('.box'),.6);return}
    email=e;ls.set('gk_email',e);
    await act(btn,async()=>{await API.sendCode(e);resendAt=Date.now()+60000;view='code';draw();setTimeout(()=>{const c=$('aCode');c&&c.focus()},380)})}
  async function verify(btn){const c=String($('aCode').value||'').replace(/\D/g,'');if(c.length<6){err('Type the code from the email.');return}
    await act(btn,async()=>{await API.verify(email,c);ls.set('gk_localok',false);ls.set('gk_meanwhile',false);API.live();await signedIn()})}
  /* just signed in: already in the family? waiting? never asked? */
  async function signedIn(){let m=null;try{m=await API.me()}catch(e){if(isNet(e)){closeSheet();toast('Signed in','No internet right now — the family joins when you’re online',false);return}throw e}
    if(!m){view='name';draw();setTimeout(()=>{const n=$('aName');n&&!n.value&&n.focus()},380);return}
    got(m,'signin')}
  /* sign in with the link from the email (copied, not tapped): the link carries the same one-time key as the code */
  async function viaLink(text,btn){const t=linkToken(text);if(!t){err('That isn’t the link from the email. Press and hold the link in the email → Copy Link.');return false}
    await act(btn,async()=>{await API.verifyLink(t);ls.set('gk_localok',false);ls.set('gk_meanwhile',false);API.live();await signedIn()});return true}
  async function pasteLink(btn){let t='';try{t=await navigator.clipboard.readText()}catch(e){}
    if(!t){err('Couldn’t read the copied link — paste it into the box below.');const i=$('aLink');i&&i.focus();return}
    viaLink(t,btn)}
  async function request(btn){const n=String($('aName').value||'').trim();if(!n){err('Write your name first.');return}ls.set('gk_myname',n);
    await act(btn,async()=>{const m=await API.request(n);got(m,'request')})}
  /* the account's place in the family changed (or was checked) */
  function got(m,src){if(!m)return;const old=ACCT.m;ls.set('gk_member',m);
    const was=old&&old.status,inSheet=openS&&openS.id==='acct';
    if(m.status==='approved'){if(was!=='approved'){SYNC.joined();loadFam();
        /* a brand-new family: the "Me" in the list of people becomes the founder's own name, so it means the same on every phone */
        if(src==='request'&&m.role==='admin'&&m.name){const x=cfg.members.find(p=>p.id==='me'&&p.n==='Me');if(x){x.n=m.name.slice(0,20);saveCfg()}}
        if(inSheet||src==='request'||src==='signin'){view=src==='request'&&m.role==='admin'?'admin':'joined';if(inSheet)draw();else show(view)}
        else{toast('You’re in','The family’s entries are coming to this phone',false);AU.soft()}}
      else if(old&&old.role!==m.role&&m.role==='admin')toast('You’re now an admin','You can accept people in Settings',false)}
    else if(m.status==='pending'){if(inSheet||src==='request'||src==='signin')show('wait')}
    else if(m.status==='rejected'){if(was!=='rejected'||inSheet||src==='signin')show('declined')}
    badge();drawSet()}
  function removed(){if(!ACCT.m)return;ls.del('gk_member');fam=[];ls.set('gk_fam',[]);badge();drawSet();toast('This account left the family','Entries stay on this phone',false)}
  /* while waiting: look again every 15 seconds (the live link usually tells us sooner) */
  function poll(){clearTimeout(pollT);pollT=setTimeout(async()=>{if(view!=='wait'||!openS||openS.id!=='acct')return;if(!document.hidden)await check(true);poll()},15000)}
  async function check(quiet){if(!ACCT.u||!API.on())return;
    try{const m=await API.me();if(!m){if(ACCT.m&&ACCT.m.status==='approved')removed();else if(!quiet)show('name');return}
      const o=ACCT.m;if(!o||o.status!==m.status||o.role!==m.role)got(m,quiet?'quiet':'check');else{ls.set('gk_member',m);if(!quiet&&view==='wait')err('Not yet — still waiting for the admin.')}}
    catch(e){if(!quiet)err(errText(e))}}
  async function signOut(){clearTimeout(pollT);await API.signOut();fam=[];ls.set('gk_fam',[]);ls.set('gk_meanwhile',false);badge();drawSet();show('email')}
  /* ---------- the family list in Settings (the admin accepts, discards, makes admins, removes) ---------- */
  async function loadFam(){if(!ACCT.ok())return;try{fam=await API.members()||[];ls.set('gk_fam',fam)}catch(e){}badge();if(openS&&openS.id==='set')drawFam()}
  const reqs=()=>ACCT.admin()?fam.filter(m=>m.status==='pending'):[];
  function badge(){const n=reqs().length,b=$('reqB'),mb=$('menuBadge');b.hidden=!n;b.textContent=n;b.setAttribute('aria-label',n+(n===1?' request':' requests')+' to join');mb.hidden=!n;mb.textContent=n}
  function drawFam(){const w=$('sFamW');if(!ACCT.ok()){w.hidden=true;return}w.hidden=false;const u=ACCT.u,adm=ACCT.admin();
    const P=fam.filter(m=>m.status==='pending'),A=fam.filter(m=>m.status==='approved'),R=fam.filter(m=>m.status==='rejected');let h='';
    if(adm)h+='<div class="fsub">Requests to join</div>'+(P.length?P.map(m=>`<div class="fm" data-u="${esc(m.user_id)}"><div class="mid"><b>${esc(nameOf(m))}</b><span>${esc(m.email)} · ${ago(Date.parse(m.created_at)||Date.now())}</span></div><div class="acts2"><button class="no" data-f="discard">Discard</button><button class="ok" data-f="accept">Accept</button></div></div>`).join('')
      :'<div class="fempty">No requests right now. Ask your family to open the app and sign in with their email — their request will show up here.</div>');
    h+='<div class="fsub">In the family</div>'+A.map(m=>{const isMe=m.user_id===u.id,op=menuFor===m.user_id;
      return `<div class="fm" data-u="${esc(m.user_id)}"><div class="mid"><b>${esc(nameOf(m))}</b><span>${esc(m.email)}</span></div>${isMe?'<span class="frole me">You</span>':''}${m.role==='admin'?'<span class="frole">Admin</span>':''}${adm&&!isMe?'<button class="fmore" data-f="menu" aria-label="More">•••</button>':''}${op?`<div class="acts2">${m.role==='admin'?'<button data-f="demote">Remove admin</button>':'<button data-f="promote">Make admin</button>'}<button class="no" data-f="remove">Remove from family</button></div>`:''}</div>`}).join('');
    if(adm&&R.length)h+='<div class="fsub">Not accepted</div>'+R.map(m=>`<div class="fm" data-u="${esc(m.user_id)}"><div class="mid"><b>${esc(nameOf(m))}</b><span>${esc(m.email)}</span></div><div class="acts2"><button data-f="forget">Delete</button><button class="ok" data-f="accept">Accept</button></div></div>`).join('');
    $('sFam').innerHTML=h;$('sFamCap').textContent=adm?'Family · you are the admin':'Family'}
  const DONE={accept:'Accepted — they’re in',discard:'Request discarded',promote:'Now an admin',demote:'No longer an admin',remove:'Removed from the family',forget:'Deleted'};
  $('sFam').addEventListener('click',async e=>{const b=e.target.closest('[data-f]');if(!b||b.disabled)return;const row=b.closest('[data-u]'),id=row&&row.dataset.u,f=b.dataset.f,m=fam.find(x=>x.user_id===id);if(!m)return;
    if(f==='menu'){menuFor=menuFor===id?null:id;drawFam();return}
    if(/^(remove|discard|forget)$/.test(f)&&!b.classList.contains('arm')){b.classList.add('arm');const t=b.textContent;b.textContent='Sure?';setTimeout(()=>{if(b.isConnected){b.classList.remove('arm');b.textContent=t}},2600);return}
    b.disabled=true;
    try{if(f==='accept')await API.setMember(id,{status:'approved'});else if(f==='discard')await API.setMember(id,{status:'rejected'});
      else if(f==='promote')await API.setMember(id,{role:'admin'});else if(f==='demote')await API.setMember(id,{role:'member'});
      else await API.removeMember(id);
      menuFor=null;AU.soft();haptic();toast(DONE[f],nameOf(m),false);await loadFam()}
    catch(er){b.disabled=false;toast('Couldn’t do that',errText(er),false)}});
  function openFam(){drawSet();openSheet('set',null);setTimeout(()=>{const w=$('sFamW');if(w&&!w.hidden)w.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})},480)}
  $('reqB').addEventListener('click',e=>{e.stopPropagation();openFam()});
  /* ---------- the account box in Settings ---------- */
  function drawAcctSet(){const el=$('sAcct');if(!API.on()){el.innerHTML='<div class="fl"><span>Family sync<small>Not set up on this copy of the app (see Advanced, below)</small></span></div>';return}
    const u=ACCT.u,m=ACCT.m;
    if(!u){el.innerHTML='<div class="fl"><span>Not signed in<small>Sign in with your email to share entries with the family</small></span><button class="lnk" data-s="signin">Sign in ›</button></div>';return}
    const st=!m?'Not in the family yet':m.status==='approved'?(m.role==='admin'?'Admin of the family':'In the family'):m.status==='pending'?'Waiting for the admin to accept':'Request not accepted';
    el.innerHTML=`<div class="fl"><span>${esc(u.email)}<small>${esc(st)}</small></span>${!m||m.status!=='approved'?'<button class="lnk" data-s="status">Open ›</button>':''}</div>
      ${m?`<div class="fl"><label for="sMyName">Your name</label><input id="sMyName" value="${esc(m.name||'')}" maxlength="30" placeholder="Your name"></div>`:''}
      <div class="fl"><button class="lnk red" data-s="out">Sign out</button></div>`}
  $('sAcct').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;const s=b.dataset.s;
    if(s==='signin')show('email');
    else if(s==='status'){const m=ACCT.m;show(!m?'name':m.status==='pending'?'wait':'declined');if(!m||m.status==='pending')check(true)}
    else if(s==='out'){if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Tap again to sign out';setTimeout(()=>{if(b.isConnected){b.classList.remove('arm');b.textContent='Sign out'}},3000);return}signOut()}});
  $('sAcct').addEventListener('change',async e=>{if(e.target.id!=='sMyName')return;const n=e.target.value.trim();if(!n)return;
    try{await API.rename(n);const m=ACCT.m;if(m){m.name=n;ls.set('gk_member',m)}toast('Name saved','',false);loadFam()}catch(er){toast('Couldn’t save the name',errText(er),false)}});
  /* ---------- the sheet's buttons ---------- */
  $('acctBody').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;
    if(a==='showlink'){const x=$('aLinkBox');x.hidden=!x.hidden;b.hidden=true;return}
    if(a==='pastelink'){pasteLink(b);return}
    if(a==='send')send(b);else if(a==='verify')verify(b);
    else if(a==='resend'){if(Date.now()<resendAt)return;act(b,async()=>{await API.sendCode(email);resendAt=Date.now()+60000;resTick();err('');toast('New code sent',email,false)})}
    else if(a==='back'){view='email';draw()}
    else if(a==='skip'){ls.set('gk_localok',true);closeSheet()}
    else if(a==='req')request(b);else if(a==='check')act(b,()=>check(false));
    else if(a==='meanwhile'){ls.set('gk_meanwhile',true);closeSheet()}
    else if(a==='out')act(b,signOut);else if(a==='done')closeSheet()});
  $('acctBody').addEventListener('keydown',e=>{if(e.key!=='Enter')return;const t=e.target.id;e.preventDefault();
    const q=s=>$('acctBody').querySelector(s);if(t==='aEmail')send(q('[data-a="send"]'));else if(t==='aCode')verify(q('[data-a="verify"]'));else if(t==='aName')request(q('[data-a="req"]'))});
  /* the code fills itself from Mail (iOS) or is pasted whole: sign in as soon as it is complete */
  $('acctBody').addEventListener('input',e=>{if(e.target.id==='aLink'){const v=e.target.value;if(linkToken(v)&&!busy)viaLink(v,$('acctBody').querySelector('[data-a="pastelink"]'));return}
    if(e.target.id!=='aCode')return;const v=e.target.value.replace(/\D/g,'');if(v!==e.target.value)e.target.value=v;err('');
    clearTimeout(e.target._t);if(v.length===6||v.length===8)e.target._t=setTimeout(()=>{if(e.target.value===v&&!busy)verify($('acctBody').querySelector('[data-a="verify"]'))},450)});
  /* live news about members: my own request decided, or (for the admin) someone new asking */
  API.cb('mem',(type,n,o)=>{const u=ACCT.u;if(!u)return;const id=(n&&n.user_id)||(o&&o.user_id);
    if(id===u.id){if(type==='DELETE')removed();else got(n,'live');return}
    if(ACCT.admin()&&type==='INSERT'&&n&&n.status==='pending'){AU.soft();haptic();toastAct(nameOf(n)+' wants to join',n.email,'Open',openFam,9000)}
    if(ACCT.ok())loadFam()});
  API.cb('auth',ev=>{if(ev==='SIGNED_OUT'){fam=[];badge();drawSet()}});
  addEventListener('online',()=>setTimeout(()=>{if(ACCT.u)check(true)},1200));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ACCT.u&&API.on())setTimeout(()=>{check(true);if(ACCT.ok())loadFam()},700)});
  /* at start: what does this phone need? Returns true when it opened the sheet (the who-picker then waits) */
  async function boot(){if(!API.on())return false;badge();
    try{await API.init()}catch(e){}
    const u=ACCT.u;if(!u){if(ls.get('gk_localok',false))return false;show('email');return true}
    API.live();const c=ACCT.m;
    if(c&&c.status==='approved'){SYNC.soon(0);loadFam().then(()=>{const n=reqs().length;if(n)toastAct(n===1?nameOf(reqs()[0])+' wants to join':n+' people want to join','Accept or discard in Settings','Open',openFam,8000)});check(true);return false}
    try{const m=await API.me();if(!m){show('name');return true}
      if(m.status==='approved'){got(m,'boot');return false}
      ls.set('gk_member',m);if(ls.get('gk_meanwhile',false)){drawSet();return false}
      show(m.status==='pending'?'wait':'declined');return true}
    catch(e){return false}}
  return{boot,check,show,drawAcctSet,drawFam,loadFam,badge,openFam}
})();
