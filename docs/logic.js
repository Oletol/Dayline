'use strict';
// Local calendar dates, absolute timestamps for timed events. All spans are half-open.
const Engine=(()=>{
 const min=60000, pad=v=>String(v).padStart(2,'0');
 const date=(v=Date.now())=>{const d=new Date(v);return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')};
 const at=(d,time='00:00')=>new Date(d+'T'+time).getTime();
 const shift=(d,n)=>{let a=new Date(at(d,'12:00'));a.setDate(a.getDate()+n);return date(a)};
 const monday=d=>shift(d,-((new Date(at(d)).getDay()+6)%7));
 function merge(items,from=-Infinity,to=Infinity){
  const spans=[];
  for(const item of [...items].sort((a,b)=>a.start-b.start)){
   const a=Math.max(item.start,from),b=Math.min(item.end,to),last=spans.at(-1);
   if(!(a<b))continue;
   if(last&&a<=last.end)last.end=Math.max(b,last.end);
   else spans.push({start:a,end:b});
  }return spans
 }
 const duration=(items,a,b)=>merge(items,a,b).reduce((n,i)=>n+i.end-i.start,0);
 function plan(tasks,events,settings={},now=Date.now()){
  const today=date(now),limit=shift(today,365),blocks=[],warnings={},occupied=events.filter(e=>!e.allDay);
  const open=tasks.filter(t=>t.status!=='done').sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||Number(!!b.star)-Number(!!a.star));
  for(const t of open){
   if(!(t.estimate>0))continue;
   let need=Math.max(0,+t.estimate-(+t.spent||0)),last=t.due?shift(t.due,-(1+Number(t.buffer??1))):shift(today,60);
   // No first appearance on the due date. A short deadline triggers an immediate warning.
   let start=t.begin||today;if(start<today)start=today;
   if(t.credited===today&&start===today)start=shift(today,1);
   if(start>limit&&last>=start)continue;
   for(let d=start;need>0&&d<=last&&d<=limit;d=shift(d,1)){
    if(settings.rest&&new Date(at(d)).getDay()===0)continue;
    const a=Math.max(at(d,settings.from||'09:00'),Math.ceil(now/(15*min))*15*min),b=at(d,settings.to||'18:00');
    if(a>=b)continue;
    const busy=merge([...occupied,...blocks],a,b);
    let cursor=a;
    for(const slot of [...busy,{start:b,end:b}]){
     const space=Math.floor((slot.start-cursor)/min);
     if(space>=Math.min(15,need)){
      const len=Math.min(need,space,+t.chunk||60);
      blocks.push({id:t.id,title:t.title,kind:'slot',start:cursor,end:cursor+len*min,len});need-=len;break;
     }cursor=slot.end;
    }
   }
   if(need>0&&last<=limit)warnings[t.id]=need;
  }
  return {blocks:blocks.sort((a,b)=>a.start-b.start),warnings};
 }
 return {min,pad,date,at,shift,monday,merge,duration,plan}
})();
if(typeof module!=='undefined')module.exports=Engine;
