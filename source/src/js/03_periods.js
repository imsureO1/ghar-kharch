/* ================= periods ================= */
function period(lv,i){
  if(lv===0){const s=addD(T0,i);return{s,e:addD(s,1)}}
  if(lv===1){const s=addD(wkStart(T0),i*7);return{s,e:addD(s,7)}}
  if(lv===2){const s=new Date(T0.getFullYear(),T0.getMonth()+i,1);return{s,e:new Date(s.getFullYear(),s.getMonth()+1,1)}}
  const s=new Date(T0.getFullYear()+i,0,1);return{s,e:new Date(s.getFullYear()+1,0,1)}}
function idxOf(lv,d){
  if(lv===0)return Math.round((d-T0)/864e5);
  if(lv===1)return Math.round((wkStart(d)-wkStart(T0))/(7*864e5));
  if(lv===2)return (d.getFullYear()-T0.getFullYear())*12+d.getMonth()-T0.getMonth();
  return d.getFullYear()-T0.getFullYear()}
function tickLabel(lv,i){const {s,e}=period(lv,i);
  if(lv===0)return[String(s.getDate()),WD[s.getDay()][0]];
  if(lv===1){const l=addD(e,-1);return[s.getDate()+'–'+l.getDate(),MS[l.getMonth()]]}
  if(lv===2)return[MS[s.getMonth()],s.getMonth()===0||i===0?String(s.getFullYear()).slice(2):''];
  return[String(s.getFullYear()),'']}
function heading(){const i=Math.round(pos),{s,e}=period(level,i),l=addD(e,-1);
  if(level===0)return[i===0?'Today':i===-1?'Yesterday':WL[s.getDay()],s.getDate()+' '+ML[s.getMonth()]+(s.getFullYear()!==T0.getFullYear()?' '+s.getFullYear():'')];
  if(level===1)return[i===0?'This week':i===-1?'Last week':'Week',s.getDate()+' '+MS[s.getMonth()]+' – '+l.getDate()+' '+MS[l.getMonth()]];
  if(level===2)return[i===0?'This month':String(s.getFullYear()),ML[s.getMonth()]];
  return[i===0?'This year':'Year',String(s.getFullYear())]}

