'use strict';
const Trail=(()=>{
 const people=['o','r'], fields=['w','s','p','t','a'], skills=['s','p','t','a','log','all'], marks=[3,7,14,21,30,60,90,180,365];
 const pad=n=>String(n).padStart(2,'0'),key=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
 const shift=(day,n)=>{let d=new Date(day+'T12:00:00'); d.setDate(d.getDate()+n);return key(d)};
 const valid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&shift(d,0)===d;
 const dates=(end,n)=>Array.from({length:n},(_,i)=>shift(end,i+1-n));
 const monday=d=>shift(d,-((new Date(d+'T12:00:00').getDay()+6)%7));
 const def=()=>({days:{},notes:{},profile:{start:null,goal:null,base:null,plans:{},outfit:0,show:true}});
 const empty=()=>({o:def(),r:def()});
 const ok=(k,v)=>(['t','a'].includes(k)&&v===true)||(Number.isFinite(v)&&v>=0&&v<=({w:1000,s:1000000,p:86400,t:1440,a:100000})[k]&&(k!=='w'||v>0)&&(k!=='s'||Number.isInteger(v)));
 const ids={w:'weight_',s:'h_step_',p:'h_plank_',t:'h_stretch_',a:'h_abs_'};
 function fromDL(id,item){
  const k=fields.find(k=>id.startsWith(ids[k]));if(!k)return;
  const d=id.slice(ids[k].length);if(!valid(d))return;
  const v=k==='w'?item.kg:item.markOnly&&item.value==null?true:item.value;
  if(item.remove||ok(k,v))return {d,k,v:item.remove?null:v}
 }
 function toDL(k,d,v,old={}){
  const id=ids[k]+d;
  return k==='w'?{...old,id,day:d,kind:'weight',kg:v}:{...old,id,day:d,kind:'healthlog',exercise:ids[k].slice(2,-1),value:v===true?null:v,markOnly:v===true}
 }
 function legacy(input,until){
  const out=empty(),skip=new Set(input.deletedIds||[]),conflicts=[];
  if(input.isDemo||!Array.isArray(input.participants))throw Error('Нужен архив основного дневника');
  for(const who of people){
   const list=input.participants.filter(p=>p.name.trim().toLowerCase()===(who==='o'?'олеся':'роза'));
   if(list.length!==1)throw Error('Неоднозначный профиль');
   const p=list[0],x=out[who],match=r=>r.participantId===p.id&&!skip.has(r.id);
   const plans={'2000-01-01':{s:+p.dailyStepsGoal||6000,p:1,rest:[]}};
   function add(day,k,v){
    if(!valid(day)||day>until||!ok(k,v))throw Error('Проверьте данные за '+day);
    const rec=x.days[day]??={};
    if(k in rec&&rec[k]!==v)throw Error('Два замера за '+day);
    rec[k]=v
   }
   for(const [table,k,prop] of [['entries','w','weight'],['stepEntries','s','steps']]){
    for(const r of input[table].filter(match)){
     add(r.date,k,+r[prop]);
     if(r.note)(x.notes[r.date]??={})[k]=String(r.note)
    }
   }
   const fit=new Map();
   for(const r of (input.exercises||[]).filter(match))if(!fit.has(r.date)||fit.get(r.date).updated<=r.updated)fit.set(r.date,r);
   for(const [day,r] of [...fit].sort(([a],[b])=>a.localeCompare(b))){
    if(day.startsWith('goal:')){if(!valid(day.slice(5)))throw Error('Дата цели');plans[day.slice(5)]={p:r.removed?1:r.seconds||1};continue}
    if(r.removed)continue;
    for(const [k,v]of Object.entries({p:r.seconds,t:r.stretch,a:r.abs}))if(v!=null)add(day,k,v===false?0:v)
   }
   const last=Object.keys(x.days).sort().reverse().find(d=>x.days[d].w);
   Object.assign(x.profile,{start:+p.startWeight,goal:+p.targetWeight,base:x.days[last]?.w||+p.startWeight,plans});
  }
  return {out,conflicts}
 }
 function combine(src,items){
  const {out,conflicts}=src,creates=[],o=out.o;
  for(const [id,r] of Object.entries(items)){
   const z=fromDL(id,r);if(!z)continue;
   const {d,k,v}=z,day=o.days[d]??={};
   if(day[k]!=null&&day[k]!==v&&!(day[k]===true&&v>0))conflicts.push([d,k,day[k],v]);
   day[k]=v
  }
  for(const [d,row]of Object.entries(o.days))for(const [k,v]of Object.entries(row)){
   const id=ids[k]+d;
   if(!Object.hasOwn(items,id))creates.push(toDL(k,d,v))
  }
  return {out,conflicts,creates}
 }
 function plan(x,d){
  const p={s:6000,p:1,rest:[]};
  for(const k of Object.keys(x.profile.plans).sort())if(k<=d)Object.assign(p,x.profile.plans[k]);
  return p
 }
 const recorded=r=>fields.some(k=>r?.[k]!=null);
 const milestones=[[3,15],[7,40],[14,80],[30,200],[60,400],[100,800]];
 const weeklyTarget=w=>3+(Math.floor(Date.parse(w+'T12:00:00')/604800000)+3)%3;
 const active=r=>['s','p','t','a'].some(k=>r?.[k]>0);
 function progress(x,end){
  const keys=Object.keys(x.days).filter(d=>d<=end&&recorded(x.days[d])).sort();
  const stats=Object.fromEntries(skills.map(k=>[k,{now:0,best:0,count:0,repeat:marks.map(()=>0)}]));
  const weeks={},months={},walkWeeks=new Set(),week=monday(end),awards=milestones.map(()=>0);let walkDays=0,bestMovement=0,streak=0;
  let xp=0,steps=0,sec=0,full=[],days=0,weights=[],runs=0;
  if(keys.length)for(let d=keys[0];d<=end;d=shift(d,1)){
   const r=x.days[d]||{},p=plan(x,d),rest=p.rest.includes(new Date(d+'T12:00:00').getDay());
   const hits={s:r.s>=p.s,p:r.p>=p.p,t:r.t>0,a:r.a>0,log:recorded(r)};
   hits.all=hits.s&&hits.p&&hits.t&&hits.a;
   if(hits.all)full.push(d);
   if(hits.s){walkDays++;walkWeeks.add(monday(d))}
   if(active(r)){
    days++;streak++;bestMovement=Math.max(bestMovement,streak);
    milestones.forEach(([n],i)=>{if(streak===n)awards[i]++});
    const w=monday(d);weeks[w]=(weeks[w]||0)+1;
    const m=months[d.slice(0,7)]??=new Set();
    for(const k of ['s','p','t','a'])if(r[k]>0)m.add(k)
   }else if(!rest&&d!==end)streak=0
   steps+=r.s||0;sec+=r.p||0;if(r.p>0)runs++;
   if(r.w)weights.push([d,r.w]);
   for(const k of skills){
    const c=stats[k];
    if(hits[k]){
     c.count++;c.best=Math.max(c.best,++c.now);
     marks.forEach((v,i)=>{if(c.now%v===0)c.repeat[i]++});
     if(k!=='log')xp+=k==='s'?25:k==='all'?10:15
    }else if(d!==end&&!rest)c.now=0
   }
  }
  const targets=xp,wins=Object.keys(weeks).filter(w=>weeks[w]>=weeklyTarget(w)).length;
  const seals=Object.values(months).filter(m=>m.size===4).length;
  const income={move:days*10,three:Math.floor(days/3)*25,targets,weekly:wins*20,month:seals*80,series:awards.reduce((a,c,i)=>a+c*milestones[i][1],0)};
  xp=Object.values(income).reduce((a,v)=>a+v,0);
  const need=n=>400*n+5*n*(n-1);let level=1;
  while(xp>=need(level)&&days>=level*7)level++;
  return {income,awards,bestMovement,streak,wins,seals,walkDays,walkWeeks:walkWeeks.size,weekDays:weeks[week]||0,weekGoal:weeklyTarget(week),xp,days,steps,sec,runs,level,next:need(level),stats,weights,full,stars:Object.values(stats).reduce((a,c)=>a+c.repeat.filter(Boolean).length,0)}
 }
 function form(x,end){
  const ws=Object.keys(x.days).filter(d=>d<=end&&x.days[d].w).sort();
  const recent=ws.length?ws.filter(d=>d>=shift(ws.at(-1),-6)):[];
  const avg=recent.length?recent.reduce((s,d)=>s+x.days[d].w,0)/recent.length:null;
  const {base,goal,show}=x.profile;
  let amount=0;
  if(show&&avg&&base)amount=avg>base?Math.min(1,(avg-base)/8):Math.max(-1,(avg-base)/Math.max(1,base-(goal||base-8)));
  return {avg,amount,asOf:ws.at(-1)}
 }
 function team(data,d){
  const [a,b]=people.map(id=>progress(data[id],d)),both=a.full.filter(v=>b.full.includes(v));
  let days=0,best=0,last;
  for(const date of both){days=last&&shift(last,1)===date?days+1:1;best=Math.max(best,days);last=date}
  const walks=[a.steps,b.steps],steps=walks[0]+walks[1];
  return {steps,both:both.length,best,route:Math.min(steps,Math.min(...walks)*4)}
 }
 return {active,milestones,fields,people,skills,marks,key,shift,valid,dates,monday,ok,empty,ids,fromDL,toDL,legacy,combine,plan,progress,recorded,form,team}
})();
if(typeof module!=='undefined')module.exports=Trail;
