/* ================= parsing: one line of text or speech → amount · category · who · how · when ================= */
const DEV='०१२३४५६७८९';
const rx=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function has(t,w){return w.some(x=>x&&new RegExp('(^|[^a-z\\u0900-\\u097f])'+rx(x)+'($|[^a-z\\u0900-\\u097f])').test(t))}
const memWords=m=>{const n=m.n.toLowerCase();return[...(ALIAS[m.id]||[]),...(/^(me|mein|main)$/.test(n)?[]:[n])]};   // "me" is also Hindi for "in" (bike me petrol)
const GIVE=['gave','give','given','diye','diya','de diye','de diya','bheje','bheja','sent','transfer kiye','दिए','दिया','दे दिए','भेजे','भेजा'];
const WEEK=[['sunday','ravivar','raviwar','itvaar','itwar','रविवार','इतवार'],['monday','somvar','somwar','सोमवार'],['tuesday','mangalvar','mangalwar','मंगलवार'],['wednesday','budhvar','budhwar','बुधवार'],['thursday','guruvar','guruwar','brihaspativar','veervar','गुरुवार','बृहस्पतिवार'],['friday','shukravar','shukrawar','शुक्रवार'],['saturday','shanivar','shaniwar','शनिवार']];
const UNIT='(?:(k|hazar|hazaar|hajar|thousand|हज़ार|हजार|lakh|lac|लाख|sau|सौ)(?![a-z\u0900-\u097f]))?';
const QTY=/^(kg|kgs|kilo|kilos|g|gm|gms|gram|grams|l|ltr|ltrs|litre|litres|liter|liters|ml|packet|packets|pack|packs|pkt|pcs|pc|piece|pieces|dozen|darjan|box|boxes|bottle|bottles|nos|plate|plates|cup|cups|bag|bags|km|kms|month|months|mahine|din|days|day|baar|times|x|किलो|लीटर|पैकेट|दर्जन)$/;
const AMTV=(n,u)=>{let a=parseFloat(n);u=u||'';if(/^(k|hazar|hazaar|hajar|thousand|हज़ार|हजार)$/.test(u))a*=1000;else if(/^(lakh|lac|लाख)$/.test(u))a*=1e5;else if(/^(sau|सौ)$/.test(u))a*=100;return a};
function amountOf(t){
  /* a number standing on its own wins (so "Jio4G 299" is 299) — but not a quantity ("4 litre", "2 kg"); a ₹ / rs / rupaye next to it wins outright;
     otherwise the first number anywhere; then amounts said in words ("do hazar") */
  const re=new RegExp('(^|[\\s₹])(\\d+(?:\\.\\d+)?)\\s*'+UNIT+'(?=$|[\\s,!])','g');let m,first=null,cur=null;
  while((m=re.exec(t))){const after=t.slice(m.index+m[0].length).trim().split(/\s+/)[0]||'',before=t.slice(0,m.index+m[1].length).trim().split(/\s+/).pop()||'';
    if(!m[3]&&QTY.test(after))continue;
    if(m[1]==='₹'||/^(rs|rs\.|inr|₹)$/.test(before)||/^(rs|rupees|rupaye|rupay|rupee|rupye|₹|रुपये|रुपए|रूपये)$/.test(after)){cur=AMTV(m[2],m[3]);break}
    if(first==null)first=AMTV(m[2],m[3])}
  if(cur!=null)return cur;if(first!=null)return first;
  const m2=t.match(new RegExp('(\\d+(?:\\.\\d+)?)\\s*'+UNIT+'(?![\\d\\/-])'));
  if(m2)return AMTV(m2[1],m2[2]);
  return wordAmount(toks(t))}
function parse(raw){
  let t=' '+raw.toLowerCase().replace(/[०-९]/g,d=>DEV.indexOf(d)).replace(/(\d),(?=\d)/g,'$1')+' ';
  const amt=amountOf(t);
  /* when: the day under the dial, moved by yesterday / day before / a weekday name */
  let d=level===0?addD(T0,Math.round(pos)):T0;
  if(has(t,['parso','parson','parsoon','day before yesterday','परसों']))d=addD(d,-2);
  else if(has(t,['yesterday','kal','kl','कल']))d=addD(d,-1);
  else{const wd=WEEK.findIndex(ws=>has(t,ws));if(wd>=0){const back=(d.getDay()-wd+7)%7;d=addD(d,-back)}}
  const md=MODES.find(x=>has(t,x.w));
  /* who: "Papa ne" / "by Papa" / just "Papa" pays; "Didi ki fees" is for Didi, not paid by her; "Mummy ko diye" is money handed to Mummy */
  const T=toks(t),mi={};
  M().forEach(p=>{const ws=memWords(p).map(w=>toks(w).join(' '));for(let i=0;i<T.length;i++){const one=T[i],two=T[i]+' '+(T[i+1]||'');
    if(ws.includes(one)||ws.includes(two)){mi[p.id]={i,next:T[i+(ws.includes(two)&&!ws.includes(one)?2:1)]||'',prev:T[i-1]||''};break}}});
  const give=has(t,GIVE);let c=null,w=null,forWho=null;
  if(give){const tg=Object.keys(mi).find(id=>{const x=mi[id];return x.next==='ko'||x.prev==='to'||x.prev==='gave'||x.prev==='give'||x.prev==='diye'||x.prev==='diya'})||Object.keys(mi).find(id=>id!==me&&mi[id].next!=='ne');
    if(tg)c='t:'+tg}
  for(const id in mi){if(c==='t:'+id)continue;const x=mi[id];
    if(/^(ki|ka|ke|for|liye|keliye)$/.test(x.next)||x.prev==='for'){forWho=forWho||id;continue}
    if(!w)w=id}
  let guessed=false,words=[];
  if(!c){const skip=new Set(Object.values(MODES).flatMap(x=>x.w.flatMap(toks)).concat(M().flatMap(p=>memWords(p).flatMap(toks))));
    const r=classify(raw,skip);if(r.cat){c=r.cat;words=r.words}else guessed=true}
  if(c&&!c.startsWith('t:')&&!cats().some(x=>x.k===c))c=null;
  if(!c){c='other';guessed=true}
  /* the note keeps what isn't already captured as amount / category / person / mode / day */
  const FILL='to by paid rs rupees rupaye rupay rupee rupye inr yesterday today aaj kal parso parson ka ki ke ko ne se me mein for liye wala wale wali saade sadhe saadhe sirf bas only li le liya lia liye lena kiya kiye kari kara karaya karwaya bhara bhari chadhaye chadhaya laye lae lekar aaya aayi gaya gayi hua hui pe par wapas और का की के को ने से में पे पर लिया ली किया भरा रुपये रुपए रूपये रुपया';
  const dropP=new Set([...words.flatMap(toks),...M().flatMap(p=>memWords(p).flatMap(toks)),...MODES.flatMap(x=>x.w.flatMap(toks)),...GIVE.flatMap(toks),...WEEK.flat().flatMap(toks),...toks(FILL)].map(phon));
  let note=raw.split(/\s+/).filter(x=>{const tt=toks(x);return tt.some(t=>!/^\d/.test(t)&&!dropP.has(phon(t))&&NUMW[t]==null&&NUMM[t]==null&&NUMF[t]==null&&!QTY.test(t))}).join(' ').trim();
  if(forWho&&!new RegExp(rx(mName(forWho)),'i').test(note))note=(note?note+' · ':'')+'for '+mName(forWho);
  return{amt,cat:c,who:w||filt||me||M()[0].id,mode:md?md.n:mode,d:iso(d),note:note.slice(0,80),guessed,words}}
