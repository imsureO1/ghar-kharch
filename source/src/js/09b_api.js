/* ================= the family server (Supabase): sign in with an email code, the admin lets people in, shared records =========
   All of it is optional. With no server set up, or no internet, the app keeps working on the phone; this file only talks to
   the server when it can. The Project URL and the publishable key are public by design — the database rules (row level
   security, see supabase/setup.sql) decide who may read or write anything. */
const SERVER=(()=>{const c=window.GK_CONFIG||{},l=ls.get('gk_server',null)||{};
  const url=String(c.supabaseUrl||l.url||'').trim().replace(/\/+$/,''),key=String(c.supabaseKey||l.key||'').trim();
  return{url,key,baked:!!(c.supabaseUrl&&c.supabaseKey)}})();
const MOCK=/[?&]mock\b/.test(location.search);       // a pretend server inside the browser, for testing without the internet
/* friendly words for what went wrong */
/* a real network failure (no internet, server unreachable) — not a server that answered with an error */
const isNet=e=>!!e&&(navigator.onLine===false||e.name==='TypeError'||(e.name==='AuthRetryableFetchError'&&!(e.status>=500))||e.status===0||/failed to fetch|load failed|networkerror|network request failed|offline/i.test(String(e.message||e)));
function errText(e){if(!e)return'Something went wrong';
  const c=String(e.code||e.error_code||''),m=String(e.message||e.msg||e),st=+e.status||0;
  const det=' ['+[e.name&&e.name!=='Error'?e.name:'',st||'',c].filter(Boolean).join(' ')+(m?(e.name||st||c?': ':'')+m.slice(0,100):'')+']';   // the exact reason, small, so it can be fixed
  if(navigator.onLine===false)return'No internet — try again when you are online';
  if((e.name==='AuthRetryableFetchError'&&st>=500)||/timeout|timed out/i.test(m))return'The server took too long. Sending the email may be failing — check Supabase → Authentication → SMTP settings.'+det;
  if(isNet(e))return'Couldn’t reach the server. Check the internet and try again.'+det;
  if(c==='email_address_not_authorized'||/not authorized/i.test(m))return'The server can’t email this address yet. The admin needs to switch on Gmail sending (custom SMTP) in Supabase.';
  if(c==='over_email_send_rate_limit'||st===429||/rate limit|security purposes/i.test(m))return'Too many codes asked for. Wait a minute, then try again.';
  if(/sending|smtp|mail/i.test(m)&&st>=500)return'The server couldn’t send the email. Check Supabase → Authentication → SMTP settings (Gmail App Password).'+det;
  if(c==='otp_expired'||/expired|invalid/i.test(m))return'That code is wrong or has expired. Check the latest email, or ask for a new code.';
  if(c==='validation_failed'||/valid email|invalid format/i.test(m))return'That email doesn’t look right.';
  if(c==='signup_disabled'||/signups not allowed/i.test(m))return'New sign-ups are switched off on the server (Supabase → Authentication → Sign In / Providers → allow new users).';
  if(c==='42501'||/permission|row-level|policy/i.test(m))return'Not allowed — the admin hasn’t let this account in.';
  if(c==='42P01'||/relation .* does not exist|schema cache/i.test(m))return'The server isn’t set up yet (run supabase/setup.sql in the SQL Editor).';
  return m.slice(0,140)+det}

/* the token inside an email link, whatever wraps it: the Supabase link itself, Gmail's google.com/url?q=… redirect, extra text */
function linkToken(text){let t=String(text||'').trim();
  for(let i=0;i<4;i++){const m=/[?&#]token=([^&#\s"'<>]+)/.exec(t);if(m)return decodeURIComponent(m[1]);try{const d=decodeURIComponent(t);if(d===t)break;t=d}catch(e){break}}
  return''}
const API=(()=>{
  let sb=null,lib=null,ready=null,chan=null,rt='',cbs={};
  const store={getItem:k=>{try{return localStorage.getItem(LSP+k)}catch(e){return null}},setItem:(k,v)=>{try{localStorage.setItem(LSP+k,v)}catch(e){}},removeItem:k=>{try{localStorage.removeItem(LSP+k)}catch(e){}}};
  const on=()=>MOCK||!!(SERVER.url&&SERVER.key);
  const acct=()=>ls.get('gk_acct',null);
  const uid=()=>{const a=acct();return a&&a.id};
  const ok=(r)=>{if(r.error)throw r.error;return r.data};
  function loadLib(){if(window.supabase&&window.supabase.createClient)return Promise.resolve(window.supabase);
    return lib||(lib=new Promise((res,no)=>{const s=document.createElement('script');s.src='vendor/supabase.js';s.async=true;
      s.onload=()=>window.supabase?res(window.supabase):no(new Error('library'));s.onerror=()=>{lib=null;no(new TypeError('library load failed'))};document.head.appendChild(s)}))}
  /* who is signed in is also kept by the app itself, so a phone that is offline when its sign-in needs refreshing stays signed in */
  function seen(s){if(s&&s.user){const a={id:s.user.id,email:s.user.email||''};const o=acct();if(!o||o.id!==a.id||o.email!==a.email)ls.set('gk_acct',a)}}
  function init(){if(!on())return Promise.resolve(null);if(ready)return ready;
    if(MOCK){ready=Promise.resolve(MK.init());return ready}
    ready=loadLib().then(S=>{sb=S.createClient(SERVER.url,SERVER.key,{auth:{storage:store,storageKey:'gk-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},realtime:{params:{eventsPerSecond:5}}});
      sb.auth.onAuthStateChange((ev,s)=>{if(s)seen(s);if(ev==='SIGNED_OUT'){ls.del('gk_acct');ls.del('gk_member')}setTimeout(()=>cbs.auth&&cbs.auth(ev),0)});
      return sb.auth.getSession().then(r=>{const s=r&&r.data&&r.data.session;if(s)seen(s);cleanUrl();return acct()},()=>{cleanUrl();return acct()})}).catch(e=>{ready=null;throw e});
    return ready}
  const need=async()=>{await init();if(!sb&&!MOCK)throw new TypeError('offline')};
  /* a sign-in link leaves its tokens (or an error) in the address: read once, then wipe them from the address bar */
  function cleanUrl(){if(/access_token|error_description|error_code|[?&]code=/.test(location.hash+location.search)){try{history.replaceState(null,'',location.pathname+location.search.replace(/[?&]code=[^&]*/,''))}catch(e){}}}
  return{on,init,cb(k,f){cbs[k]=f},rtState:()=>rt,
    async sendCode(email){await need();if(MOCK)return MK.sendCode(email);ok(await sb.auth.signInWithOtp({email,options:{shouldCreateUser:true}}))},
    async verify(email,token){await need();if(MOCK)return MK.verify(email,token);const d=ok(await sb.auth.verifyOtp({email,token,type:'email'}));seen(d.session);return acct()},
    /* the email had a link instead of a code: the link's token works too (pasted, not tapped) */
    async verifyLink(tokenHash){await need();if(MOCK)return MK.verifyLink(tokenHash);const d=ok(await sb.auth.verifyOtp({token_hash:tokenHash,type:'email'}));seen(d.session);return acct()},
    async signOut(){this.unlive();try{if(MOCK)MK.signOut();else{await need();const r=await sb.auth.signOut({scope:'local'});if(r.error)throw r.error}}catch(e){store.removeItem('gk-auth')}
      ls.del('gk_acct');ls.del('gk_member')},
    async me(){await need();if(MOCK)return MK.me();return ok(await sb.from('members').select('*').eq('user_id',uid()).maybeSingle())},
    async request(name){await need();if(MOCK)return MK.request(name);const a=acct();
      const r=await sb.from('members').insert({user_id:a.id,email:a.email,name}).select().single();
      if(r.error&&String(r.error.code)==='23505')return this.me();return ok(r)},
    async rename(name){await need();if(MOCK)return MK.update(uid(),{name});ok(await sb.from('members').update({name}).eq('user_id',uid()))},
    async members(){await need();if(MOCK)return MK.members();return ok(await sb.from('members').select('*').order('created_at',{ascending:true}))||[]},
    async setMember(id,patch){await need();if(MOCK)return MK.update(id,patch);
      const d=ok(await sb.from('members').update(patch).eq('user_id',id).select());if(!d||!d.length)throw{code:'42501',message:'not allowed'};return d[0]},
    async removeMember(id){await need();if(MOCK)return MK.remove(id);ok(await sb.from('members').delete().eq('user_id',id))},
    async push(list){if(!list.length)return;await need();if(MOCK)return MK.push(list);ok(await sb.from('expenses').upsert(list,{onConflict:'id'}))},
    async pull(since){await need();if(MOCK)return MK.pull(since);let out=[],from=0;
      for(;;){let q=sb.from('expenses').select('*');if(since)q=q.gte('updated_at',since);
        const d=ok(await q.order('updated_at',{ascending:true}).order('id',{ascending:true}).range(from,from+999))||[];out=out.concat(d);if(d.length<1000)break;from+=1000}
      return out},
    async getCfg(){await need();if(MOCK)return MK.getCfg();return ok(await sb.from('config').select('data,updated_at').eq('id','family').maybeSingle())},
    async putCfg(data){await need();if(MOCK)return MK.putCfg(data);ok(await sb.from('config').upsert({id:'family',data},{onConflict:'id'}))},
    /* live: other phones' changes arrive within a second while the app is open */
    live(){if(chan||!on())return;if(MOCK){chan=MK.live(cbs,s=>{rt=s});return}if(!sb)return;
      chan=sb.channel('gk-family')
        .on('postgres_changes',{event:'*',schema:'public',table:'expenses'},p=>{if(p.new&&p.new.id&&cbs.row)cbs.row(p.new)})
        .on('postgres_changes',{event:'*',schema:'public',table:'config'},p=>{if(p.new&&p.new.data&&cbs.cfg)cbs.cfg(p.new)})
        .on('postgres_changes',{event:'*',schema:'public',table:'members'},p=>{if(cbs.mem)cbs.mem(p.eventType,p.new,p.old)})
        .subscribe(s=>{const was=rt;rt=s;if(s==='SUBSCRIBED'&&was!=='SUBSCRIBED'&&cbs.up)cbs.up()})},
    unlive(){if(!chan)return;try{if(MOCK)chan.close();else sb.removeChannel(chan)}catch(e){}chan=null;rt=''}}
})();

/* the account as this phone knows it (kept, so it works offline): signed in? let in by the admin? */
const ACCT={get u(){return ls.get('gk_acct',null)},get m(){const m=ls.get('gk_member',null),u=this.u;return m&&u&&m.user_id===u.id?m:null},
  ok(){const m=this.m;return API.on()&&!!m&&m.status==='approved'},admin(){return this.ok()&&this.m.role==='admin'}};

/* ---------- the pretend server (only with ?mock): the same rules as supabase/setup.sql, kept in this browser ---------- */
const MK=(()=>{if(!MOCK)return null;
  const K='gk_mock_db',sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const load=()=>{try{return JSON.parse(localStorage.getItem(K))||{users:{},members:{},expenses:{},config:{},t:0}}catch(e){return{users:{},members:{},expenses:{},config:{},t:0}}};
  const save=d=>localStorage.setItem(K,JSON.stringify(d));
  const now=d=>{const t=Math.max(Date.now(),(d.t||0)+1);d.t=t;return new Date(t).toISOString()};
  const net=async()=>{await sleep(90);if(navigator.onLine===false||localStorage.getItem('gk_mock_down'))throw new TypeError('Failed to fetch')};
  const sess=()=>ls.get('gk_mock_sess',null);
  const me_=d=>{const s=sess();return s&&d.members[s.id]};
  const approved=d=>{const m=me_(d);return!!m&&m.status==='approved'},admin=d=>{const m=me_(d);return!!m&&m.status==='approved'&&m.role==='admin'};
  const deny=()=>{throw{code:'42501',message:'new row violates row-level security policy'}};
  return{
    init(){const s=sess();if(s)ls.set('gk_acct',{id:s.id,email:s.email});return ls.get('gk_acct',null)},
    async sendCode(email){await net();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))throw{code:'validation_failed',message:'Unable to validate email address: invalid format'};
      const d=load();d.codes=d.codes||{};d.codes[email.toLowerCase()]='123456';d.links=d.links||{};d.links['tok'+email.toLowerCase().replace(/[^a-z0-9]/g,'')]=email.toLowerCase();save(d)},
    async verifyLink(t){await net();const d=load(),e=d.links&&d.links[t];if(!e)throw{code:'otp_expired',message:'Email link is invalid or has expired'};delete d.links[t];save(d);d.codes=d.codes||{};d.codes[e]='LINK';save(d);return this.verify(e,'LINK')},
    async verify(email,token){await net();const d=load(),e=email.toLowerCase();if(!d.codes||d.codes[e]!==String(token))throw{code:'otp_expired',message:'Token has expired or is invalid'};
      delete d.codes[e];let u=d.users[e];if(!u){u={id:'u'+Math.random().toString(36).slice(2,10),email:e};d.users[e]=u}save(d);
      ls.set('gk_mock_sess',u);ls.set('gk_acct',{id:u.id,email:u.email});return ls.get('gk_acct',null)},
    signOut(){ls.del('gk_mock_sess')},
    async me(){await net();const d=load();return me_(d)||null},
    async request(name){await net();const d=load(),s=sess();if(!s)deny();if(d.members[s.id])throw{code:'23505',message:'duplicate'};
      const first=!Object.values(d.members).some(m=>m.role==='admin'&&m.status==='approved');
      d.members[s.id]={user_id:s.id,email:s.email,name,person:null,role:first?'admin':'member',status:first?'approved':'pending',created_at:now(d),decided_at:first?now(d):null,decided_by:null};save(d);return d.members[s.id]},
    async update(id,patch){await net();const d=load(),s=sess(),m=d.members[id];if(!m||!s)deny();
      if(id!==s.id&&!admin(d))deny();const n={...m,...patch,user_id:m.user_id,email:m.email,created_at:m.created_at};
      if(!admin(d)){n.role=m.role;n.status=m.status}else if(n.status!==m.status){n.decided_at=now(d);n.decided_by=s.id}
      if(m.role==='admin'&&(n.role!=='admin'||n.status!=='approved')&&!Object.values(d.members).some(x=>x.role==='admin'&&x.status==='approved'&&x.user_id!==id)){n.role='admin';n.status='approved'}
      d.members[id]=n;now(d);save(d);return n},
    async remove(id){await net();const d=load(),s=sess();if(!admin(d)||id===s.id)deny();delete d.members[id];now(d);save(d)},
    async members(){await net();const d=load(),s=sess();return Object.values(d.members).filter(m=>approved(d)||(s&&m.user_id===s.id)).sort((a,b)=>a.created_at<b.created_at?-1:1)},
    async push(list){await net();const d=load();if(!approved(d))deny();list.forEach(r=>{d.expenses[r.id]={...(d.expenses[r.id]||{}),...r,updated_at:now(d)}});save(d)},
    async pull(since){await net();const d=load();if(!approved(d))return[];return Object.values(d.expenses).filter(r=>!since||r.updated_at>=since).sort((a,b)=>a.updated_at<b.updated_at?-1:a.updated_at>b.updated_at?1:0)},
    async getCfg(){await net();const d=load();if(!approved(d))return null;return d.config.family||null},
    async putCfg(data){await net();const d=load();if(!approved(d))deny();d.config.family={data,updated_at:now(d)};save(d)},
    /* "realtime": another tab writing the pretend database shows up here through the storage event */
    live(cbs,st){let last=load();st('SUBSCRIBED');
      const f=e=>{if(e.key!==K)return;const d=load(),s=sess();
        if(approved(d)){Object.values(d.expenses).forEach(r=>{const o=last.expenses[r.id];if(!o||o.updated_at!==r.updated_at)cbs.row&&cbs.row(r)});
          const c=d.config.family;if(c&&(!last.config.family||last.config.family.updated_at!==c.updated_at))cbs.cfg&&cbs.cfg(c)}
        Object.values(d.members).forEach(m=>{const o=last.members[m.user_id];if((approved(d)||(s&&m.user_id===s.id))&&JSON.stringify(o)!==JSON.stringify(m))cbs.mem&&cbs.mem(o?'UPDATE':'INSERT',m,o||{})});
        Object.keys(last.members).forEach(id=>{if(!d.members[id])cbs.mem&&cbs.mem('DELETE',{},{user_id:id})});
        last=d};
      addEventListener('storage',f);return{close(){removeEventListener('storage',f)}}}}
})();
