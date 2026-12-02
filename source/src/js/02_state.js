/* ================= state ================= */
let rows=[],db=null,smp=null,dict=null,dl=null,filt=null,level=0,pos=0,lastId=null,newId=null;
let cfg=ls.get('hx_cfg',null)||{members:[{id:'papa',n:'Papa',c:'#0a84ff',pin:''},{id:'mummy',n:'Mummy',c:'#ff375f',pin:''},{id:'me',n:'Me',c:'#30d158',pin:''},{id:'didi',n:'Didi',c:'#bf5af2',pin:''}],cats:[]};
learnIdx();
let me=ls.get('hx_me',null),mode=ls.get('hx_mode','Cash');
const M=()=>cfg.members;
const mem=id=>M().find(m=>m.id===id);
const mName=id=>(mem(id)||{n:id||'—'}).n;
const mColor=id=>(mem(id)||{c:'#636366'}).c;
function memId(x){if(!x)return '';const s=String(x).toLowerCase();const m=M().find(m=>m.id===x||m.n.toLowerCase()===s);return m?m.id:String(x)}
function cats(){return[...BASE.slice(0,-1),...cfg.cats.map(c=>({k:c.k,n:c.n,c:c.c,i:'tag'})),BASE[BASE.length-1]]}
function cat(k){if(k&&k.startsWith('t:')){const id=k.slice(2);return{k,n:'Given to '+mName(id),c:mColor(id),t:id,i:'give'}}return cats().find(c=>c.k===k)||{k,n:k==='other'?'Other':String(k),c:'#636366',i:'tag'}}
const isT=r=>r.cat.startsWith('t:');
const PAGE=$('page');                              // the live face's scroller
let edgeGrab=false;                                // a turn started at the screen edge owns the gesture, even over a list row
