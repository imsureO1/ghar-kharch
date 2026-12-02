/* ================= constants ================= */
const PAL=['#0a84ff','#ff375f','#30d158','#bf5af2','#ff9f0a','#64d2ff','#5e5ce6','#ffd60a','#ac8e68','#ff6b22'];
const ALIAS={papa:['papa','dad','father','pitaji','पापा'],mummy:['mummy','mumma','mom','mother','maa','मम्मी'],me:['myself','i paid','maine','mene','मैंने'],didi:['didi','sister','दीदी']};
const MODES=[{n:'Cash',w:['cash','nakad','nakd','naqad','haath me','नकद','कैश']},{n:'UPI',w:['upi','gpay','g pay','google pay','phonepe','phone pe','paytm','bhim','online','qr','scan karke','यूपीआई','ऑनलाइन','फोनपे','पेटीएम','गूगल पे']},{n:'Card',w:['card','debit','debit card','credit','swipe','कार्ड']},{n:'Bank',w:['bank','neft','rtgs','imps','transfer','cheque','net banking','netbanking','बैंक','चेक']}];
const LV=['Day','Week','Month','Year'];
const MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const ML=['January','February','March','April','May','June','July','August','September','October','November','December'];
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],WL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const p2=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const fromIso=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const nice=s=>{const d=fromIso(s);return d.getDate()+' '+MS[d.getMonth()]+' '+d.getFullYear()};
/* kept on the phone (localStorage). ?phone=A in the address keeps a separate set — only for testing two phones in one browser */
const LSP=(()=>{const m=/[?&]phone=(\w+)/.exec(location.search);return m?m[1]+':':''})();
const ls={get(k,d){try{const v=localStorage.getItem(LSP+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(LSP+k,JSON.stringify(v));return true}catch(e){return false}},del(k){try{localStorage.removeItem(LSP+k)}catch(e){}}};
const T0=(()=>{const d=new Date();d.setHours(0,0,0,0);return d})();
const wkStart=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const MAX=[1095,156,48,10];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPRING='cubic-bezier(.34,1.45,.55,1)';

