'use strict';
(()=>{
const {min,pad,date,at,shift,monday,duration,plan}=Engine;
// The English and Russian labels live together as RU|EN. User content is escaped separately.
const $=s=>document.querySelector(s),root=$('#app'),modal=$('#modal');
const prefsStore={
 getItem(k){try{return localStorage.getItem(k)}catch{return null}},
 setItem(k,v){try{localStorage.setItem(k,v)}catch{}}
};
let space=prefsStore.getItem('dl.world')==='space'&&prefsStore.getItem('dl.quests')!=='classic';
let london=prefsStore.getItem('dl.world')==='london'&&prefsStore.getItem('dl.quests')!=='classic';
const worldId=()=>london?'london':space?'space':'fantasy';
const worlds={fantasy:'Фэнтези|Fantasy',space:'Космос|Space',london:'Лондон|London'};
const worldToggle=()=>'<select name="gameWorld" class="worldChoice" aria-label="'+T('Игровой мир|Game world')+'">'+Object.entries(worlds).map(([k,name])=>'<option value="'+k+'" '+(worldId()===k?'selected':'')+'>'+T(name)+'</option>').join('')+'</select>';
let classic=prefsStore.getItem('dl.quests')==='classic';
let lang=prefsStore.getItem('dl.lang')||'ru',dark=prefsStore.getItem('dl.theme')==='dark',motion=prefsStore.getItem('dl.motion')!=='no';
let page='today',filter='',search='',rows=[],demo=false,ready=false,sync='',cal=date(),range='week',listMode=false,sky='auto',view='week',todo,agenda=[],preferences,now,today,projects,goals,activities=[],categories=[],logs,timers=[],running,books,films,tasks,icloud,records,toastHandle,sub='',quoteSearch='',pending=0;
const en=()=>lang==='en',T=s=>String(s??'').split('|')[en()?1:0]??String(s??'').split('|')[0];
const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const all=kind=>rows.filter(r=>r.kind===kind),get=id=>rows.find(r=>r.id===id),id=()=>crypto.randomUUID();
const dstr=(d,props={day:'numeric',month:'short'})=>d?new Date(typeof d==='string'?at(d,'12:00'):d).toLocaleDateString(en()?'en-GB':'ru-RU',props):'';
const hm=ts=>new Date(ts).toTimeString().slice(0,5),clock=n=>[Math.floor(n/36e5),Math.floor(n/min)%60,Math.floor(n/1000)%60].map(pad).join(':');
const dur=n=>{let m=Math.floor(n/min);return (m>=60?Math.floor(m/60)+T(' ч | h '):'')+(m%60||m<60?(m%60)+T(' мин| min'):'')};
const seq=n=>Array.from({length:n},(_,i)=>i),pct=(n,m)=>m?Math.max(0,Math.min(100,Math.round(n*100/m))):0;
const nav={today:'Сегодня|Today',tasks:'Задачи|Tasks',calendar:'Календарь|Calendar',work:'Работа|Work',time:'Время|Time',science:'Наука|Research',portfolio:'Портфолио|Portfolio',plans:'Планы|Plans',health:'Здоровье|Health',library:'Библиотека|Library',cinema:'Кино и сериалы|Film & TV',journal:'Дневник|Journal',notes:'Заметки|Notes',quests:'Квесты|Quests',settings:'Настройки|Settings'};
const path={portfolio:'M5 3H19V21H5ZM9 7H15M9 11H15M9 15H12',notes:'M4 3H20V16L15 21H4ZM15 21V16H20M8 8H16M8 12H14',quests:'M12 2L15 9 22 12 15 15 12 22 9 15 2 12 9 9Z',
 today:'M3 11 12 3 21 11V21H15V14H9V21H3Z',tasks:'M3 6l2 2 4-5M12 6h9M3 16l2 2 4-5M12 16h9',calendar:'M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21M8 14H9M14 14H15M8 17H9',work:'M3 7H21V21H3ZM8 7V4H16V7M3 12Q12 16 21 12M12 12V16',time:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 6V12L16 15',science:'M8 3H16M10 3V10L4 19Q3 21 6 21H18Q21 21 20 19L14 10V3M7 15H17',plans:'M5 22V3M5 4Q9 1 13 4T21 4V14Q17 17 13 14T5 14',health:'M12 21C-8 9 7-2 12 7C17-2 32 9 12 21ZM3 12H8L10 9 13 15 15 12H21',library:'M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6V21',cinema:'M3 4H21V20H3ZM7 4V20M17 4V20M3 9H7M3 15H7M17 9H21M17 15H21M10 9L14 12 10 15Z',journal:'M4 20L5 15 17 3 21 7 9 19ZM14 6L18 10M13 21H21',settings:'M4 6H12M16 6H20M12 4H16V8H12ZM4 17H8M12 17H20M8 15H12V19H8Z',moon:'M20 15A9 9 0 0 1 9 3A9.5 9.5 0 1 0 20 15Z',sun:'M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5',add:'M12 4V20M4 12H20',play:'M6 4L20 12 6 20Z',pause:'M8 5V19M16 5V19',check:'M4 12L9 17 20 6',back:'M15 5L8 12 15 19',next:'M9 5L16 12 9 19',close:'M6 6L18 18M18 6L6 18',exit:'M10 4H4V20H10M9 12H21M16 7L21 12 16 17',search:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15L21 21'};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path[k]}"/></svg>`;
const btn=(a,s='',b='',cls='',ic='',hint='')=>`<button type="button" class="${cls}" data-a="${a}" data-id="${esc(b)}" ${hint?'title="'+esc(T(hint))+'" aria-label="'+esc(T(hint))+'"':''}>${ic?icon(ic):''}${esc(T(s))}</button>`;
const go=(k,label=nav[k],cls='')=>btn('go',label,k,cls,k);
const add=(k,label)=>btn('new',label,k,'primary','add'),edit=(r,label='Изменить|Edit')=>btn('edit',label,r.id,'small');
const bar=(n,m)=>`<div class="bar"><i style="width:${pct(n,m)}%"></i></div>`,chip=(v,c='')=>`<span class="chip ${c}">${esc(v)}</span>`;
const title=(s,right='')=>`<div class="line heading"><h2>${esc(T(s))}</h2>${right}</div>`,empty=s=>`<p class="empty">${esc(T(s))}</p>`;
const tabs=(map,current,a)=>`<div class="tabs">${Object.entries(map).map(([k,v])=>btn(a,v,k,k===current?'selected':'')).join('')}</div>`;
const card=(body,cl='')=>`<section class="card ${cl}">${body}</section>`,pair=(a,b,c='')=>`<div class="pair ${c}">${a}${b}</div>`;
const row=(a,b='',c='')=>`<div class="line item ${c}"><div class="grow">${a}</div><div class="actions">${b}</div></div>`;
const item=(name,meta='')=>`<strong>${esc(name)}</strong><small>${esc(meta)}</small>`;
function toast(message){$('#toast').textContent=T(message);clearTimeout(toastHandle);toastHandle=setTimeout(()=>$('#toast').textContent='',5000)}
// Illustration keys are chosen only from known screen names.
function spaceScenery(){
 if(!ready)return 'login';
 switch(page){
  case 'today':return 'dawn';
  case 'calendar':return view==='month'?'month':'calendar';
  case 'tasks':return ['plans','projects'].includes(sub)?sub:'tasks';
  case 'health':return ['step','drinks','weight','archive'].includes(filter)?filter:'health';
  case 'time':return sub==='stats'?'time-stats':sub==='balance'?'balance':'time';
  case 'library':return sub==='stats'?'reading-stats':['quotes','shelf'].includes(sub)?sub:'library';
  case 'cinema':return sub==='stats'?'film-stats':'cinema';
  case 'quests':return ['character','skills','mounts','gear','stats','talents','looks','relics'].includes(sub)?sub:'journey';
  default:return page;
 }
}
function settings(){
 document.documentElement.dataset.scenery=space||london?spaceScenery():'';

 document.documentElement.dataset.world=worldId();
 nav.quests=london?'Расследования|Cases':space?'Миссии|Missions':'Квесты|Quests';
 document.documentElement.dataset.section=ready?page:'login';
 document.documentElement.dataset.season=seasonNow();
 updateSky();
 document.documentElement.lang=lang;document.documentElement.dataset.mode=dark?'dark':'light';document.documentElement.classList.toggle('still',!motion)}
function toggles(){return btn('language',en()?'RU':'EN','','clear')+btn('theme','','','clear',dark?'sun':'moon','Сменить тему|Switch theme')}
const label=r=>r?.id==='python'&&(!r.title||r.title==='Python'||r.title==='Programming'||r.title==='Программирование')?T(catBase.python):r?.id==='work'&&(!r.title||r.title==='Work')?T(nav.work):r?.title||T(r?.label||'');
const defaults={step:['Шаги|Steps','steps',6000,500],plank:['Планка|Plank','sec',60,20],stretch:['Растяжка|Stretching','minutes',10,5],abs:['Пресс|Abs','reps',1,1]};
const units={steps:'шагов|steps',sec:'сек|sec',minutes:'мин|min',reps:'раз|reps',km:'км|km'};
const catBase={work:'Работа|Work',science:nav.science,reading:'Чтение|Reading',listening:'Аудиокниги|Audiobooks',watch:'Кино и сериалы|Film & TV',sport:'Здоровье|Health',road:'Дорога|Travel',python:'Программирование|Programming',languages:'Языки|Languages',rest:'Отдых|Rest',sleep:'Сон|Sleep'};
const statuses={open:'В плане|Planned',doing:'В работе|In progress',done:'Готово|Done'};
const kinds={publication:'Публикация|Publication',training:'Повышение квалификации|Professional development',quest:'Личный квест|Personal quest',weight:'Вес|Weight',memo:'Заметка|Note',drink:'Напиток|Drink',cups:'Порции и цели|Servings and targets',limits:'Баланс|Balance',task:'Задача|Task',event:'Событие|Event',project:'Научный проект|Research project',goal:'Цель|Goal',note:'Дневник|Journal',exercise:'Упражнение|Exercise',category:'Категория|Category',log:'Запись времени|Time entry',book:'Книга|Book',film:'Фильм или сериал|Film or series',quote:'Цитата|Quote',progress:'Прогресс|Progress',healthlog:'Запись активности|Activity entry',prefs:nav.settings};
// The UI and time reports are derived from the same immutable calendar snapshot.
function calc(){
 now=Date.now();today=date(now);preferences=get('prefs')||{};
 projects=all('project').filter(isResearch);goals=all('goal');books=all('book').map(b=>b.originalDates&&!b.finished&&['heard','finished'].includes(b.status)?{...b,...originalDates(b.originalDates)}:b);films=all('film');tasks=all('task');
 categories=[...Object.entries(catBase).map(([id,label])=>get(id)||{id,label,kind:'category'}),...all('category').filter(c=>!catBase[c.id])].sort(sleepLast);
 activities=[...Object.entries(defaults).map(([id,[label,unit,target,step]])=>get(id)||{id,label,unit,target,step,kind:'exercise'}),...all('exercise').filter(x=>!defaults[x.id])];
 icloud=all('icloud').flatMap(x=>x.events);
 
 agenda=[...all('event'),...icloud].map(e=>{const override=get('ex_'+e.id),science=override?.science??!!e.science;return {...e,science,work:!science&&(override?.work??e.work)}}).sort((a,b)=>a.start-b.start);
 todo=plan(tasks,agenda,preferences,now);
 // Reclassify linked historical sessions in memory. Stored logs remain intact.
 records=all('log').map(byProject);
 timers=all('timer').map(byProject).filter(t=>t.start>0&&!t.end);
 running=timers.find(t=>t.cat==='work');
 const auto=agenda.filter(e=>(e.work||e.science)&&!e.allDay&&e.start<=now&&preferences.auto!==false)
 .map(e=>{
  const cat=e.science?'science':'work',c=get(cat),cutoff=c?.archived?c.disabledAt:Infinity;
  return {...e,cat,end:Math.min(e.end,cutoff),source:'calendar'};
 }).filter(e=>e.end>e.start);
 logs=[...records,...auto,...timers].map(e=>({...e,end:Math.min(e.end||now,now)})).filter(e=>e.end>=e.start);
}
const find=id=>get(id)||activities.find(e=>e.id===id)||categories.find(e=>e.id===id)||agenda.find(e=>e.id===id);
const onDay=(a,d)=>a.filter(e=>e.start<at(shift(d,1))&&e.end>at(d));
const workHours=(from=at(today),to=now)=>duration(logs.filter(l=>l.cat==='work'),from,to);
// Submit related changes (task status, timer and time log) as one Firestore batch.
function change(...items){
 if(!ready)return;
 const map=new Map(items.map(o=>[o.id,o]));items=[...map.values()];
 if(demo){rows=[...rows.filter(x=>!map.has(x.id)),...items.filter(o=>!o.remove)];render();return}
 pending++;Cloud.save(items).catch(e=>toast(e.message==='size'?'Слишком большой файл|File too large':'Не сохранено. Проверьте сеть и права Firestore.|Save failed. Check network and Firestore rules.')).finally(()=>pending--);
}
function remove(r){return {id:r.id,remove:true}}
function stopRows(timer=running,end=Date.now()){
 if(!timer)return [];
 const task=get(timer.task);
 return [{...timer,id:id(),kind:'log',end:Math.max(end,timer.start)},remove(timer),...(task?.status==='doing'?[{...task,status:'open'}]:[])];
}
function start(cat,title,task='',project=''){
 const previous=timers.find(t=>t.cat===cat);
 if(previous&&!['work','science'].includes(cat))return [];
 // Keep the 6.0 work key unless an older non-work timer occupies it.
 const key=previous?.id||(cat==='work'&&!get('active')?'active':'active_'+cat);
 const stamp=Date.now();
 return [...stopRows(previous||null,stamp),{id:key,kind:'timer',start:stamp,cat,title,task,project,...rideStamp(cat,stamp)}];
}
function stopButton(l){
 return btn('stop','Стоп|Stop',l.id,'small','',T('Остановить · |Stop · ')+(l.title||label(find(l.cat))).replaceAll('|',' '));
}
function taskCat(t){return isResearch(get(t.project))?'science':'work'}
function byProject(l){
 if(l.cat!=='work')return l;
 const project=l.project||get(l.task)?.project;
 return isResearch(get(project))?{...l,project,cat:'science'}:l;
}
function stopTask(id){return timers.filter(t=>t.task===id).flatMap(t=>stopRows(t))}
function allowTaskStart(t){
 const cat=taskCat(t);
 return preferences.taskAuto===false||get(cat)?.archived||!timers.some(l=>l.cat===cat&&l.task!==t.id)||
 confirm(T('Заменить текущий таймер в категории «|Replace the current timer in “')+T(catBase[cat])+T('»?|”?'));
}
function updateTask(t){
 t={...t,completedDay:t.status==='done'?(get(t.id)?.status==='done'?t.completedDay||date():date()):''};
 const cat=taskCat(t),active=timers.find(l=>l.task===t.id);
 let changes=[];
 if(active&&t.status==='doing'&&active.cat===cat){
  changes=[{...active,title:t.title,project:t.project||''}];
 }else{
  if(active)changes=stopRows(active);
  if(t.status==='doing'&&!get(cat)?.archived&&preferences.taskAuto!==false)changes.push(...start(cat,t.title,t.id,t.project||''));
 }
 return [...changes,t];
}
const syncLabels={saving:'Сохранение…|Saving…',saved:'Синхронизировано|Synced',offline:'Нет соединения|Offline'};
function header(){
 return `<header><div class="wrap"><div class="line brand"><button data-a="go" data-id="today" class="logo"><img src="assets/mark.svg" alt=""><b>${page==='library'?'Ex Libris':'Dayline'}</b></button>
 <div class="actions"><span id="sync" class="${sync}">${demo?T('Демо · без сохранения|Demo · temporary'):T(syncLabels[sync])}</span>${btn('quick','', '', 'gold','add','Добавить|Quick add')}${worldToggle()}${toggles()}${btn('go','','settings','clear','settings',nav.settings)}${btn('out','','','clear','exit',demo?'Закрыть демо|Exit demo':'Выйти|Log out')}</div></div>
 <nav>${Object.keys(nav).filter(k=>k!=='settings'&&k!=='plans').map(k=>go(k,nav[k],page===k?'current':'')).join('')}</nav></div></header>`;
}
function starscape(){return `<div class="stars" aria-hidden="true">${seq(34).map(i=>`<i style="left:${i*47%99}%;top:${(i*19+5)%81}%;animation-delay:-${i*.38}s">✦</i>`).join('')}</div>
 <svg class="dragon" viewBox="0 0 210 88" aria-hidden="true"><path d="M1 63Q18 61 43 70Q65 78 90 55L74 56L94 48Q103 39 119 43Q140 49 150 33L159 25L154 16L165 23L171 21L180 26L195 29L189 33L172 32Q159 33 151 47Q145 55 126 58L136 65L144 61L137 70L112 59L92 62Q61 86 42 74Q14 65 1 63Z"/><path class="wing" d="M118 51Q104 10 71 4L26 10Q51 11 53 24Q74 17 80 37Q100 30 109 54ZM120 49Q114 19 131 5L162 1Q141 12 140 24Q127 25 120 49Z"/></svg>`}
function localDemo(){return !window.DAYLINE&&location.protocol==='file:'}
function welcome(){
 resetFit();root.style?.removeProperty('--rig');root.style?.removeProperty('--myElf');root.style?.removeProperty('--shopElf');previewHair='';
 settings();
 root.innerHTML=`<div class="gate">${starscape()}<section class="login card"><div class="line"><strong class="logo"><img src="assets/mark.svg" alt="">Dayline</strong><div>${toggles()}</div></div><h1>${T('Личный планировщик|Personal planner')}</h1>
 ${window.DAYLINE?`<form id="login"><label>Email<input type="email" name="email" autocomplete="username" required></label><label>${T('Пароль|Password')}<input type="password" name="password" autocomplete="current-password" required></label>${check('remember','Запомнить меня на этом личном устройстве|Keep me signed in on this personal device',true)}<button class="primary">${T('Войти|Sign in')}</button>${btn('reset','Забыли пароль?|Forgot password?')}</form>`:!localDemo()?`<p role="alert">${T('Не удалось загрузить настройки входа. Обновите страницу. Если ошибка повторится, проверьте файл docs/config.js на GitHub.|Sign-in settings unavailable. Refresh the page. If the problem persists, check docs/config.js on GitHub.')}</p>`:`<p>${T('Для личных записей подключите Firebase по инструкции. В демо можно проверить все разделы. Изменения исчезнут при выходе.|Set up Firebase for personal use. Try the demo first. Changes disappear when you leave.')}</p>${btn('demo','Открыть демо|Explore demo','','primary')}`}
 <small id="error" role="alert"></small></section></div>`;
}
function render(){
 if(!ready)return welcome();
 refreshAt=0;calc();settings();root.style?.removeProperty('--shopElf');if(!activeSheet())root.style?.removeProperty('--myElf');
 const sections={today:dashboard,tasks:taskPage,calendar:calendarPage,work:timePage,time:timePage,health:wellness,science:sciencePage,portfolio:portfolioPage,plans:taskPage,journal:journalNew,notes:notesPage,quests:questPage,library:mediaPage,cinema:mediaPage,settings:configPage};
 root.innerHTML=header()+`<main class="wrap">${sections[page]()}</main>`;
 const navEl=$('nav'),current=$('nav .current');
 if(current&&navEl.scrollWidth>navEl.clientWidth)navEl.scrollLeft=current.offsetLeft-navEl.clientWidth/2+current.offsetWidth/2;
 tick();
}
function navigate(k){resetFit();lock();fitDate='';page=k;filter='';search='';sub='';resetFilmFilters();cal=date();location.hash=k;render();scrollTo(0,0)}
function head(k,buttons=''){if(space||london||!['library','cinema'].includes(k))return pageIntro('Личный планировщик|Personal planner',nav[k],buttons);return `<div class="line page"><h1>${T(nav[k])}</h1><div class="actions">${buttons}</div></div>`}
function tick(){
 const n=Date.now();
 const point=document.querySelector('.dial g');
 if(point&&today){
  const first=at(today),span=at(shift(today,1))-first;
  point.setAttribute?.('transform','rotate('+(180+360*(n-first)/span)+' 120 120)');
 }
 document.querySelectorAll('[data-tick]').forEach(x=>x.textContent=x.dataset.tick==='now'?new Date().toTimeString().slice(0,8):clock(Math.max(0,n-Number(x.dataset.tick))));
}


const learningTypes={course:'Курс|Course',manual:'Учебное пособие|Textbook',lecture:'Лекции|Lectures',other:'Другой проект|Other project'};
const learningStages={draft:'В планах|Planned',active:'В работе|In progress',review:'Проверка|Review',complete:'Завершён|Completed'};
const isResearch=r=>!!r&&['thesis','paper'].includes(r.type);
function projectFields(r,t,due){
 const academic=isResearch(r);
 if(academic)return t+pair(select('type','Тип|Type',r.type,types),select('stage','Статус|Status',r.stage,stages))+due+input('journal','Журнал или кафедра|Journal or department',r.journal)+input('authors','Соавторы|Co-authors',r.authors)+input('doi','DOI',r.doi)+input('link','Ссылка HTTPS|HTTPS link',r.link,'url','pattern="https://.+"')+area('notes','Этапы, замечания и источники|Milestones, reviews and sources',r.notes);
 return t+pair(select('type','Тип проекта|Project type',r.type,learningTypes),select('stage','Статус|Status',r.stage,learningStages))+due+area('notes','Цель и материалы|Objective and materials',r.notes)+input('link','Ссылка HTTPS|HTTPS link',r.link,'url','pattern="https://.+"')+'<small>'+T('Укажите срок, чтобы создать задачу для сдачи проекта. Добавить задачи можно на вкладке «Проекты».|A due date creates a delivery task. Add more tasks on the Projects tab.')+'</small>';
}
function workspaces(){
 const list=all('project').filter(p=>!isResearch(p));
 return tabs({all:'Все проекты|All projects',...learningTypes},filter||'all','filter')+
 '<div class="pair">'+(list.filter(p=>!filter||filter==='all'||filter===p.type).map(p=>{
 const linked=tasks.filter(t=>t.project===p.id),n=linked.filter(t=>t.status==='done').length;
 return card('<div class="line">'+chip(T(learningTypes[p.type]))+chip(T(learningStages[p.stage]),'ok')+'</div>'+titlePlain(p.title,edit(p))+
 '<p>'+esc(p.notes)+'</p>'+link(p.link)+row(item(n+' / '+linked.length+T(' задач · осталось | tasks · left ')+(linked.length-n),p.due?T('Срок · |Due · ')+dstr(p.due):''),chip(dur(duration(logs.filter(l=>l.project===p.id)))))+bar(n,linked.length)+linked.map(taskRow).join('')+btn('linked','Задача проекта|Project task',p.id,'','add'),'folio');
 }).join('')||empty('Создайте проект для курса, лекций, учебного пособия или другой работы.|Start a course, lecture, textbook or another project.'))+'</div>';
}
function taskSteps(t){
 const steps=t.steps||[];
 if(!steps.length)return page==='tasks'&&t.status!=='done'?btn('addSteps','Подзадачи|Subtasks',t.id,'small addStep','add'):'';
 const n=steps.filter(s=>s.done).length;
 return '<div class="checklist"><small>'+n+' / '+steps.length+' · '+T('осталось |left ')+(steps.length-n)+'</small>'+bar(n,steps.length)+
 steps.map((s,i)=>`<button class="stepRow ${s.done?'crossed':''}" data-a="taskStep" data-index="${i}" data-id="${t.id}" aria-pressed="${!!s.done}"><b>${s.done?'✓':'○'}</b><span>${esc(s.title)}</span></button>`).join('')+'</div>';
}
function withSteps(t,steps){
 const closed=steps.length&&steps.every(s=>s.done);
 return {...t,steps,status:closed?'done':t.status==='done'?'open':t.status};
}
function completeTask(t){
 if(t.status==='done'){
  const steps=[...(t.steps||[])];
  if(steps.length&&steps.every(s=>s.done))steps[steps.length-1]={...steps.at(-1),day:'',done:false};
  return {...t,steps,status:'open'};
 }
 if(t.steps?.some(s=>!s.done)&&!confirm(T('Завершить все оставшиеся подзадачи?|Complete all remaining subtasks?')))return null;
 return {...t,status:'done',steps:(t.steps||[]).map(s=>s.done?s:{...s,day:today,done:true})};
}
function pageIntro(name,caption,actions=''){
 return `<section class="chapter"><div class="runes" aria-hidden="true">${seq(12).map(i=>'<i style="left:'+(42+i*19%55)+'%;top:'+(6+i*37%88)+'%;animation-delay:-'+i*.73+'s"></i>').join('')}</div><div class="chapterCopy"><small>DAYLINE &nbsp; / &nbsp; ${esc(T(name))}</small><h1>${esc(T(caption))}</h1></div><div class="actions">${actions}</div></section>`;
}

function untimed(t){return !(t.estimate>0)}
function onList(t,d){
 if(!untimed(t))return false;
 if(t.status==='done')return t.completedDay===d;
 return (t.begin||t.due||today)===d;
}
function needsAttention(t){
 return t.status!=='done'&&!!(todo.warnings[t.id]||(!untimed(t)&&t.steps?.some(s=>!s.done)&&t.spent>=t.estimate)||
  (untimed(t)&&t.due&&shift(t.due,-(1+Number(t.buffer??1)))<=today));
}
function inFocus(t){
 return t.completedDay===today||t.status!=='done'&&(t.status==='doing'||needsAttention(t)||
  untimed(t)&&(t.begin||t.due||today)<=today||onDay(todo.blocks,today).some(b=>b.id===t.id));
}
function taskRow(t){
 const tracked=duration(logs.filter(l=>l.task===t.id));
 const tools=btn('taskTime','Внести время|Log time',t.id,'small')+btn('delete','Удалить|Delete',t.id,'small taskDelete');
 const slot=todo.blocks.find(b=>b.id===t.id),warn=todo.warnings[t.id],active=t.status==='doing',done=t.status==='done';
 return row(`<div class="task">${btn('done',done?'✓':'',t.id,'check '+(done?'checked':''),'',done?'Вернуть|Reopen':'Завершить|Complete')}<div><button class="text" data-a="edit" data-id="${t.id}">${t.star?'★ ':''}${esc(t.title)}</button><small>${esc([T(statuses[t.status]),done?dstr(t.completedDay):'',slot?dstr(slot.start)+' · '+hm(slot.start):untimed(t)&&t.begin?dstr(t.begin):'',tracked?T('Учтено |Logged ')+dur(tracked):'',t.due?T('Сдать |Due ')+dstr(t.due):'',get(t.project)?.title].filter(Boolean).join(' · '))}</small>${warn?chip(T('Не хватает |Short by ')+dur(warn*min),'bad'):''}${!done&&!untimed(t)&&t.steps?.some(s=>!s.done)&&t.spent>=t.estimate?chip(T('Уточните оценку времени|Update time estimate'),'bad'):''}${taskSteps(t)}</div></div>`,tools+(done?'':btn('status','',t.id,'circle',active?'pause':'play',active?'Пауза|Pause':statuses.doing)),done?'muted':'');
}
function dayItems(d){return onDay([...agenda,...todo.blocks],d).sort((a,b)=>a.start-b.start)}
function eventRow(e){
 const active=e.start<=now&&now<e.end&&!e.allDay;
 return row(`<div class="event"><time>${e.allDay?T('Весь день|All day'):hm(e.start)+' – '+hm(e.end)}</time><button class="text" data-a="${e.kind==='slot'?'slot':'edit'}" data-id="${e.id}" data-length="${e.len||0}">${esc(e.title)}</button></div>`,chip(e.kind==='slot'?(get(e.id)&&taskCat(get(e.id))==='science'?T(nav.science):T('Задача|Task')):e.science?T(nav.science):e.work?(e.kind==='apple'?'iCloud · '+T(nav.work):T(nav.work)):e.kind==='apple'?'iCloud':T('Личное|Personal'),active?'ok':''),active?'active':'');
}
function dial(items){
 const a=at(today),len=at(shift(today,1))-a,angle=t=>360*(t-a)/len+180;
 const current=items.find(e=>e.start<=now&&now<e.end&&!e.allDay)||items.find(e=>e.start>now);
 const arcs=items.filter(i=>!i.allDay).map((e,i)=>{
 const start=Math.max(e.start,a),size=(Math.min(a+len,e.end)-start)*100/len;
 return `<circle cx="120" cy="120" r="103" transform="rotate(${angle(start)-90} 120 120)" pathLength="100" stroke="${['#f5ba66','#7ed5bf','#ad99f9','#f48d95','#85caff'][i%5]}" stroke-width="9" stroke-dasharray="${Math.max(.15,size-.35)} 100"/>`}).join('');
 return `<div class="dial"><svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="103" stroke="#fff5" stroke-width="9"/><circle cx="120" cy="120" r="92" stroke="#fffa" pathLength="144" stroke-dasharray=".25 .75"/>${arcs}<g transform="rotate(${angle(now)} 120 120)"><circle cx="120" cy="17" r="6" fill="#fff" stroke="#d0635f" stroke-width="3"/></g></svg><div><small>${current?T(current.start<=now?'Сейчас|Now':'Далее|Up next'):T('Местное время|Local time')}</small><strong data-tick="now"></strong><span>${esc(current?.title||T('Свободное время|Free time'))}</span>${current?'<small>'+hm(current.start)+' – '+hm(current.end)+'</small>':''}</div></div>`;
}
function dashboard(){
 const items=dayItems(today),hour=new Date().getHours(),night=sky==='auto'?dark||hour<6||hour>=20:sky==='night';
 const due=tasks.filter(t=>t.status!=='done'&&t.due).sort((a,b)=>a.due.localeCompare(b.due));
 const doing=tasks.filter(inFocus);
 const welcome=T(hour<6?'Доброй ночи|Good night':hour<12?'Доброе утро|Good morning':hour<18?'Добрый день|Good afternoon':'Добрый вечер|Good evening');
 const act=activities.find(r=>!r.archived),book=books.find(b=>['reading','listening'].includes(b.status)),film=films.find(f=>f.status==='watching');
 const tile=(k,s,v,x,m)=>`<button data-a="go" data-id="${k}" class="tile">${icon(k)}<span>${T(nav[k])}</span><b>${esc(s)}</b><small>${esc(v)}</small>${bar(x,m)}</button>`;
 const scienceToday=duration(logs.filter(isScienceTime),at(today),now);
 const live=[...timers,...agenda.filter(e=>(e.work||e.science)&&!e.allDay&&e.start<=now&&now<e.end&&logs.some(l=>l.id===e.id))];
 return live.map(l=>`<div class="line tracking"><div><b>● ${esc(l.title||T(nav.work))}</b> · <span data-tick="${l.start}"></span></div>${l.kind==='timer'?stopButton(l):l.science?go('science',nav.science,'small'):go('work',nav.work,'small')}</div>`).join('')+`<div class="hero ${night?'night':''}">${starscape()}<div class="greeting"><div class="eyebrow"><i></i>${dstr(today,{weekday:'long',day:'numeric',month:'long'})}</div><h1>${welcome}${preferences.name?',<br><em>'+esc(preferences.name)+'</em>':''}</h1>
 <div class="actions">${btn('new','Новая задача|New task','task','light','add')}${btn('sky',T({auto:'Авто|Auto',day:'День|Day',night:'Ночь|Night'}[sky]),'','glass',night?'moon':'sun','Сменить небо|Change sky')}</div></div>${dial(items)}</div>
 <div class="tiles">${tile('work',dur(workHours()),live?.cat&&live.cat!=='work'?T('Личный таймер|Personal timer'):live?.title||T('За сегодня|Today'),workHours(),8*36e5)}
 ${tile('science',dur(scienceToday),projects.length+' '+T('· проекты|· projects'),scienceToday,areaGoal(get('limits')||{},'science')*min/7)}
 ${tile('health',act?amount(act)+' '+T(units[act.unit]):'0',label(act),act?amount(act):0,act?.target)}
 ${tile('library',book?.title||T('Мои книги|My books'),book?mediaMeta(book):T('Добавить книгу|Add book'),bookPercent(book)??book?.pos,bookPercent(book)==null?book?.total:100)}
 ${tile('cinema',film?.title||T('Моя коллекция|My collection'),film?mediaMeta(film):T('Добавить фильм|Add film'),film?.pos,film?.total)}</div>`+
 pair(card(title('Распорядок дня|Day schedule',go('calendar','Календарь|Calendar','small'))+(items.map(eventRow).join('')||empty('Сегодня нет запланированных событий.|Nothing scheduled today.'))+add('event','Событие|Event')),
 card(title('Ближайшие сроки|Upcoming deadlines',go('tasks','Все задачи|All tasks','small'))+(due.slice(0,5).map(taskRow).join('')||empty('Нет задач со сроком.|No deadlines.'))))+
 pair(card(title(T('В фокусе|Focus')+' · '+T('готово |done ')+doing.filter(r=>r.status==='done').length+' / '+doing.length,btn('focus','Таймер|Focus timer','','small','time'))+(doing.map(taskRow).join('')||empty('На сегодня всё сделано.|Nothing left today.'))),
 card(title('Заметки дня|Day notes',add('note','Записать|Write'))+all('note').filter(r=>r.day===today).map(r=>row(item(r.title,r.notes),edit(r))).join('')+btn('closeDay','Завершить день|Close the day')))+heroMini()+drinksPanel(today);
}
function taskPage(){
 const tab=page==='plans'?'plans':sub||'tasks';
 const intro=pageIntro('Планирование|Planning','Задачи и проекты|Tasks and projects',btn('focus','Таймер|Focus timer','','glass','time')+(tab==='projects'?btn('createProject','Проект|Project','','gold','add'):tab==='plans'?btn('new','Цель|Goal','goal','gold','add'):btn('new','Задача|Task','task','gold','add')))+tabs({tasks:'Задачи|Tasks',projects:'Проекты|Projects',plans:'Планы и цели|Plans and goals'},tab,'sub');
 if(tab==='projects')return intro+workspaces();
 if(tab==='plans')return intro+planCards();
 const groups={all:'Активные и готовые сегодня|Active and done today',today:'Сегодня|Today',risk:'Требуют решения|At risk',doing:statuses.doing,done:statuses.done};
 const f=filter||'all',open=tasks.filter(t=>t.status!=='done'||t.completedDay===today);
 const list=f==='done'?tasks.filter(t=>t.status==='done'):f==='today'?open.filter(inFocus):f==='risk'?open.filter(needsAttention):f==='doing'?open.filter(t=>t.status==='doing'):open;
 return intro+tabs(groups,f,'filter')+
 pair(card(title('Мои задачи|My tasks',chip(T('Выполнено сегодня · |Done today · ')+tasks.filter(r=>r.completedDay===today).length))+(list.sort((a,b)=>Number(!!b.star)-Number(!!a.star)||(a.due||'9999').localeCompare(b.due||'9999')).map(taskRow).join('')||empty('Здесь пока нет задач.|No tasks here yet.'))),
 card(title('План работы|Work plan')+'<p>'+T('Задачи без оценки видны в списке на выбранную дату. Для остальных планируется один блок в день. Нажмите блок, чтобы зачесть минуты. Пропущенные блоки планируются заново.|Tasks without estimates stay on the date list. Other tasks get one block a day. Tap a block to credit minutes. Missed blocks are rescheduled.')+'</p>'+todo.blocks.slice(0,24).map(b=>row(item(b.title,dstr(b.start)+' · '+hm(b.start)+' – '+hm(b.end)),`<button data-a="slot" data-id="${b.id}" data-length="${b.len}">${dur(b.len*min)}</button>`)).join('')+go('settings','Часы работы|Working hours')));
}
function calendarPage(){
 const month=view==='month',first=month?cal.slice(0,8)+'01':cal,start=monday(first),days=seq(month?42:7).map(i=>shift(start,i));
 return head(page,add('event','Событие|Event'))+`<div class="line page">${tabs({week:'Неделя|Week',month:'Месяц|Month'},view,'view')}<div class="actions">${btn('prev','','','','back','Назад|Previous')}${btn('now','Сегодня|Today')}${btn('next','','','','next','Вперёд|Next')}<input aria-label="${T(nav.calendar)}" type="date" id="cal" value="${cal}"></div></div>`+
 card(title(dstr(cal,{month:'long',year:'numeric'}),go('settings',icloud.length?'iCloud · '+icloud.length:'iCloud','small'))+`<div class="week ${view}">${days.map(d=>{
 const items=dayItems(d),floating=tasks.filter(t=>onList(t,d)),due=tasks.filter(t=>t.due===d&&t.status!=='done');
 return `<button class="day ${d===cal?'selected':''} ${d===today?'today':''}" data-a="day" data-id="${d}"><b>${dstr(d,{weekday:'short',day:'numeric'})}</b>${floating.slice(0,month?1:4).map(t=>`<span class="floating ${t.status==='done'?'crossed':''}">◇ ${esc(t.title)}</span>`).join('')}${items.slice(0,month?2:9).map(e=>`<span class="${e.kind==='slot'?'slot':''}">${e.allDay?'':hm(e.start)} ${esc(e.title)}</span>`).join('')}${due.length?'<span class="bad">'+T('Сдать|Due')+' · '+due.length+'</span>':''}<em>${items.length+floating.length||''}</em></button>`}).join('')}</div>`)+
 card(title(dstr(cal,{weekday:'long',day:'numeric',month:'long'}))+(dayItems(cal).map(eventRow).join('')||empty('Нет событий|No events'))+tasks.filter(t=>onList(t,cal)||t.due===cal&&t.status!=='done').map(taskRow).join(''));
}
const seasonLabels={auto:'По календарю|Automatic',winter:'Зима|Winter',spring:'Весна|Spring',summer:'Лето|Summer',autumn:'Осень|Autumn'};
const seasonKeys=Object.keys(seasonLabels).slice(1);
let seasonChoice=prefsStore.getItem('dl.season')||'auto';
function seasonNow(){
 return seasonKeys.includes(seasonChoice)?seasonChoice:seasonKeys[Math.floor((+date().slice(5,7)%12)/3)];
}
function updateSky(){
 const sky=document.getElementById?.('fall'),season=ready&&motion?london?'rain':space?'space':seasonNow():'';
 if(!sky||sky.dataset.sky===season)return;
 sky.dataset.sky=season;
 sky.innerHTML=season?seq(42).map(i=>{
  if(season==='rain')return '<i class="ldRain" style="left:'+((i*73+11)%100)+'%;animation-delay:-'+((i*37.61)%9)+'s;animation-duration:'+(1.45+i%7*.16)+'s"></i>';
  const star=space||i%4===0,size=star?8+i%6:season==='winter'?6+i%10:5+i%8;
  return '<i class="'+(star?'glint':'flake')+'" style="left:'+((i*73+11)%100)+'%;top:'+(star?(i*41+8)%100+'%':'-25px')+';--s:'+size+'px;--wind:'+(i*19%126-63)+'px;--time:'+(star?4+i%5:14+i%13)+'s;animation-delay:-'+((i*37.61)%29)+'s">'+(!star&&season==='winter'&&i%3?'❄':'')+'</i>';
 }).join(''):'';
}
function seasonHero(key,name,line,actions){
 const season=seasonNow();
 const particles=motion?seq(9).map(i=>'<i class="starbit" style="left:'+(i*53+7)%99+'%;top:'+(i*37+12)%96+'%;--size:'+(5+i*13%8)+'px;--delay:-'+i*1.41+'s"></i>').join(''):'';
 return `<section class="season"><div class="seasonArt" aria-hidden="true"></div><div class="weather" aria-hidden="true">${particles}</div><div class="sText"><small>${T(nav[key]).toUpperCase()} &nbsp; · &nbsp; ${london?T('ЛОНДОН|LONDON'):space?T('ОРБИТАЛЬНАЯ СТАНЦИЯ|ORBITAL STATION'):T(seasonLabels[season]).toUpperCase()}</small><h1>${T(name)}</h1><p>${esc(line)}</p><div class="actions">${actions}${select('seasonMode','Сезон|Season',seasonChoice,seasonLabels)}${btn('motion',motion?'✦':'✧','','glass','','Включить или выключить мерцание|Toggle sparkles')}</div></div></section>`;
}
const colorWheel=['#193a60','#26846f','#d89a39','#9467a7','#c4576d','#4f91b6','#9a6b45','#638b48','#7368c8','#2b9c9b'];
function sleepLast(a,b){return Number(a.id==='sleep')-Number(b.id==='sleep')}
function timeReport(){
 const [first,last]=bounds(reportDate(),period);
 const from=period==='all'?Math.min(now,...logs.map(l=>l.start)):at(first);
 const to=period==='all'?now:Math.min(now,at(shift(last,1)));
 const heading=period==='all'?T(periods.all):period==='day'?dstr(first,{day:'numeric',month:'long',year:'numeric'}):period==='week'?dstr(first)+' – '+dstr(last,{day:'numeric',month:'short',year:'numeric'}):period==='month'?dstr(first,{month:'long',year:'numeric'}):first.slice(0,4);
 const bins=new Map();
 function bucket(day){
  const k=day.slice(0,period==='year'?7:period==='all'?4:10);
  if(!bins.has(k))bins.set(k,{label:period==='year'?dstr(day,{month:'short'}):period==='all'?k:period==='week'?dstr(day,{weekday:'short'}):String(+day.slice(-2)),work:0,science:0,life:0,sleep:0});
  return bins.get(k);
 }
 if(period!=='all')for(let d=first;d<=last;d=shift(d,1))bucket(d);
 // The chart and the summary use exactly the same shares of concurrent time.
 const research=new Set(categories.filter(c=>categoryArea(c)==='science').map(c=>c.id));
 const portions=allocate(logs,from,to,(cat,t,end,count)=>{
  const which=research.has(cat)?'science':['work','sleep'].includes(cat)?cat:'life';
  while(t<end){
   const d=date(t),next=Math.min(end,period==='all'?at((+d.slice(0,4)+1)+'-01-01'):at(shift(d,1)));
   if(!(next>t))break;
   bucket(d)[which]+=(next-t)/3600000/count;
   t=next;
  }
 });
 const total=[...portions.values()].reduce((a,b)=>a+b,0);
 const parts=[...portions].filter(([,n])=>n>0).map(([id,value],i)=>{
  const j=categories.findIndex(c=>c.id===id);
  return {id,value,name:label(find(id))||T('Прочее|Other'),color:colorWheel[j]||'hsl('+(j<0?i:j)*137%360+',45%,48%)'};
 }).sort((a,b)=>sleepLast(a,b)||b.value-a.value);
 const work=portions.get('work')||0,science=[...research].reduce((n,k)=>n+(portions.get(k)||0),0),sleep=portions.get('sleep')||0,life=Math.max(0,total-work-science-sleep);
 const series=[...bins].sort(([a],[b])=>a.localeCompare(b)).map(([,b])=>({...b,work:+b.work.toFixed(2),science:+b.science.toFixed(2),life:+Math.max(0,b.life).toFixed(2),sleep:+Math.max(0,b.sleep).toFixed(2)}));
 return {parts,first,heading,total,life,work,science,sleep,series,kpis:[['Учтено|Tracked',dur(total)],['Работа|Work',dur(work)],[nav.science,dur(science)],['Личное|Personal',dur(life)],['Сон|Sleep',dur(sleep)]]};
}
function timeStats(){
 const r=timeReport();
 const years=period==='year'?logs.flatMap(l=>[date(l.start),date(l.end)]):[];
 let offset=0;
 const slices=r.parts.map(p=>{const start=offset;offset+=100*p.value/r.total;return p.color+' '+start+'% '+offset+'%'}).join(',');
 const pie=r.total?`<div class="timePie"><div class="wheel" role="img" aria-label="${esc(T('Распределение времени|Time by category'))}" style="background:conic-gradient(${slices})"><div><small>${T('Всего|Total')}</small><strong>${dur(r.total)}</strong></div></div><div>${r.parts.map(p=>row('<i class="swatch" style="background:'+p.color+'"></i>'+esc(p.name),dur(p.value)+chip(pct(p.value,r.total)+'%'))).join('')}</div></div>`:empty('За выбранный период время не записано.|No time tracked in this period.');
 return card(periodControls(years))+
 '<div class="report"><div class="banner line"><div><small>DAYLINE &nbsp; / &nbsp; '+T('ВРЕМЯ|TIME')+'</small><h2>'+T('Статистика · |Statistics · ')+esc(r.heading)+'</h2></div>'+btn('timePNG','Карточка итогов (PNG)|Summary (PNG)','','gold')+'</div><div class="reportBody"><div class="numbers timeNums">'+r.kpis.map(([k,v])=>'<div><strong>'+T(k)+'</strong><b>'+v+'</b></div>').join('')+'</div>'+
 title('Куда уходит время|Where time goes')+pie+'<div class="paper">'+title('Активность в часах|Activity in hours')+chart(r.series,[['work',nav.work,'#c38b2f'],['science',nav.science,areaColors.science],['life','Личное|Personal','#278766'],['sleep',catBase.sleep,'#8174c7']])+'</div><p>'+T('Учитывается только записанное время. При пересечениях сначала учитывается работа, затем другие занятия и в последнюю очередь сон. Сон не входит в личное время и баланс.|Only tracked time counts. Overlaps prioritize work, then other activities, then sleep. Sleep is excluded from personal time and balance.')+'</p></div></div>';
}
async function timePNG(){
 const r=timeReport(),canvas=document.createElement('canvas'),filename='Dayline-Time-'+period+'-'+(period==='all'?'all':r.first)+'.png';
 const h=620+Math.max(6,r.parts.length)*72,w=1440,s=Math.min(1,14000/h,Math.sqrt(15000000/(h*w)));
 canvas.width=w*s;canvas.height=h*s;const c=canvas.getContext('2d');c.scale(s,s);
 const paint=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const write=(text,x,y,size,color='#142b49',font='Georgia',width=1260)=>{c.font=size+'px '+font;c.fillStyle=color;c.fillText(text,x,y,width)};
 paint(0,0,w,h,'#fcfaf5');paint(0,0,w,184,'#142944');paint(0,180,w,4,'#dbaf55');
 c.fillStyle='#ffde88';c.beginPath();
 for(let i=0;i<8;i++){const a=i*Math.PI/4,b=i%2?4:19;c.lineTo(78+b*Math.cos(a),53+b*Math.sin(a))}c.closePath();c.fill();
 write('DAYLINE     /     '+T('ВРЕМЯ|TIME'),112,62,28,'#ffde88','Arial');write(T('Итоги · |Recap · ')+r.heading,64,137,56,'white');
 r.kpis.forEach(([k,v],i)=>{const a=60+267*i;paint(a,232,248,150,'#efede7');write(T(k),a+18,278,24,'#405472','Arial',210);write(v,a+18,345,37,'#142944','Georgia',212)});
 let angle=-Math.PI/2;
 function sector(end,color){c.beginPath();c.moveTo(330,691);c.arc(330,691,237,angle,end);c.closePath();c.fillStyle=color;c.fill();angle=end}
 if(!r.total)sector(angle+Math.PI*2,'#eee9df');
 r.parts.forEach((p,i)=>{sector(angle+2*Math.PI*p.value/r.total,p.color);const y=490+i*72;paint(675,y-24,24,24,p.color);write(p.name,718,y,30,'#142944','Georgia',310);write(dur(p.value),1046,y,26,'#405472','Arial',180);write(pct(p.value,r.total)+'%',1260,y,26,'#405472','Arial',110)});
 c.beginPath();c.arc(330,691,140,0,Math.PI*2);c.fillStyle='#fcfaf5';c.fill();c.textAlign='center';write(dur(r.total),330,706,37,'#142944','Georgia',228);c.textAlign='left';
 write(T('Доли рассчитаны по записанному времени|Shares are based on tracked time'),64,h-50,26,'#8d6322','Arial');
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error();
 const a=document.createElement('a');a.download=filename;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}

// Academic records and local Word export. Selection stays in this tab only.
const portfolioKinds={all:'Все записи|All records',...Portfolio.groups};
const portfolioSpans={all:'Все годы|All years',year:'Год|Year',three:'3 года|3 years',selected:'Выбранные|Selected'};
const portfolioSelection=new Set();
let portfolioSpan='all',portfolioYear='',exportDraft=null;
function portfolioFields(r,linkField,notes){
 const pub=r.kind==='publication';
 const name=input('title',pub?'Название публикации|Publication title':'Название программы|Course title',r.title,'text','required maxlength="1000"');
 const info=pub?
 pair(select('publicationType','Вид публикации|Publication type',r.publicationType||'article',Portfolio.types),num('year','Год публикации|Publication year',r.year||+today.slice(0,4),1000,9999))+
 input('authors','Авторы в порядке публикации|Authors in publication order',r.authors)+
 input('venue','Журнал, сборник или издательство|Journal, proceedings or publisher',r.venue)+
 pair(input('volume','Том|Volume',r.volume),input('issue','Номер|Issue',r.issue))+
 pair(input('pageRange','Страницы или номер статьи|Pages or article number',r.pageRange),input('doi','DOI',r.doi))+
 area('citation','Готовое библиографическое описание · по желанию|Formatted citation · optional',r.citation)+
 '<small>'+T('Если заполнить это поле, в Word попадёт ваша формулировка целиком. Включите в неё DOI, если он нужен.|A supplied citation replaces the generated reference in Word. Include the DOI there if needed.')+'</small>':
 input('provider','Организация|Provider',r.provider)+
 pair(input('started','Дата начала|Start date',r.started,'date'),input('completed','Дата окончания|Completion date',r.completed||today,'date','required'))+
 pair(input('hours','Академические часы|Academic hours',r.hours??'','number','min="0.01" max="100000" step="0.01"'),input('certificate','Удостоверение или сертификат · номер|Certificate number',r.certificate));
 return name+info+linkField+notes+'<small>'+T('Заметки сохраняются только в Dayline и не попадают в DOCX.|Notes stay in Dayline and are excluded from the DOCX.')+'</small>';
}
function portfolioRows(){
 const data=rows.filter(r=>Object.hasOwn(Portfolio.groups,r.kind));
 const selected=portfolioSpan==='selected',kind=selected?'all':filter||'all',year=+(portfolioYear||today.slice(0,4));
 const list=Portfolio.filter(data,{kind,span:portfolioSpan,year,selected:portfolioSelection,query:selected?'':search});
 return {data,list,year,selected,kind};
}
function portfolioPeriod(year){
 return portfolioSpan==='three'?(year-2)+' – '+year:portfolioSpan==='year'?String(year):T(portfolioSpans[portfolioSpan]);
}
function portfolioPage(){
 const {data,list,year,selected,kind}=portfolioRows();
 const years=[...new Set([year,...seq(8).map(i=>+today.slice(0,4)-i),...data.flatMap(r=>[0,1,2].map(n=>Portfolio.yearOf(r)+n).filter(y=>y<=+today.slice(0,4)||y===Portfolio.yearOf(r)))])].filter(Number.isInteger).sort((a,b)=>b-a);
 const pubs=list.filter(r=>r.kind==='publication').length;
 const hours=+list.reduce((v,r)=>v+(r.kind==='training'?r.hours||0:0),0).toFixed(2);
 for(const key of portfolioSelection)if(!data.some(r=>r.id===key))portfolioSelection.delete(key);
 const count=portfolioSelection.size;
 const tools=tabs({...portfolioSpans,selected:T(portfolioSpans.selected)+' · '+count},portfolioSpan,'portfolioSpan')+
 (['three','year'].includes(portfolioSpan)?'<label>'+T(portfolioSpan==='year'?'Год|Year':'Последний год|End year')+'<select name="portfolioYear">'+years.map(y=>'<option value="'+y+'" '+(y===year?'selected':'')+'>'+y+'</option>').join('')+'</select></label>':'');
 const pick=selected?'':('<div class="line page">'+tabs(portfolioKinds,kind,'filter')+'<label class="search">'+icon('search')+'<input type="search" id="search" value="'+esc(search)+'" placeholder="'+T('Название, автор, организация|Title, author, provider')+'"></label></div>');
 const summary=[portfolioPeriod(year),T('Публикаций |Publications ')+pubs,T('Курсов |Courses ')+(list.length-pubs),hours?hours+T(' ак. ч.| academic hours'):''].filter(Boolean).join(' · ');
 const controls=(list.length&&!selected?btn('pickVisible','Отметить все в списке|Select visible','','small'):'')+
 (count?btn('clearPortfolio','Снять отметки|Clear selection','','small'):'')+
 (count&&!selected?btn('portfolioExport',T('Выбранные · DOCX|Selected · DOCX')+' · '+count,'selected','primary'):'')+
 '<button type="button" class="'+(count&&!selected?'small':'primary')+'" data-a="portfolioExport" '+(list.length?'':'disabled')+'>'+T(count&&!selected?'Весь список · DOCX|Visible list · DOCX':'Скачать DOCX|Download DOCX')+' · '+list.length+'</button>';
 const entries=list.map(r=>{
  const pub=r.kind==='publication',detail=Portfolio.description(r,en());
  const type=pub?T(Portfolio.types[r.publicationType]):T('Курс|Course');
  return `<article class="recordEntry"><label><input type="checkbox" data-record="${esc(r.id)}" ${portfolioSelection.has(r.id)?'checked':''}>
   <span><small>${Portfolio.yearOf(r)} &nbsp; · &nbsp; ${type}</small><strong>${esc(r.title)}</strong><span>${esc(detail)}</span>${r.doi?'<small>DOI '+esc(r.doi)+'</small>':''}</span></label>
   <div class="actions">${link(r.link)}${edit(r)}</div></article>`;
 }).join('');
 const hint=selected?'Отметьте записи в списке за любой год. Выбранные записи можно объединить в один документ.|Tick records from any year to combine them in one document.':data.length?'Нет записей по этим условиям.|No records match these filters.':'Добавьте публикацию или курс. Для готовой статьи в разделе «Наука» доступна кнопка «В портфолио».|Add a publication or course. A published paper can also be added from Research.';
 return pageIntro('Академический архив|Academic records',nav.portfolio,btn('new','Публикация|Publication','publication','gold','add')+btn('new','Курс повышения квалификации|Professional development','training','gold','add'))+
 card(pick+'<div class="line page">'+tools+'</div><div class="recordSummary"><strong>'+esc(summary)+'</strong><div class="actions">'+controls+'</div></div>'+
 (!selected&&count?'<small>'+T('В выборку входят все отмеченные записи, в том числе за другие годы.|Selection includes all checked records, even from other years.')+'</small>':'')+
 (entries||empty(hint)),'portfolioList');
}
function preparePortfolio(checked=false){
 const view=portfolioRows();
 const list=checked?Portfolio.filter(view.data,{span:'selected',selected:portfolioSelection}):view.list;
 if(!list.length)return;
 const period=checked?T(portfolioSpans.selected):portfolioPeriod(view.year);
 exportDraft={period,ids:list.map(r=>r.id),versions:list.map(r=>r.updated)};
 const summary=list.map(r=>'<li>'+Portfolio.yearOf(r)+' · '+esc(r.title)+'</li>').join('');
 show('Выгрузка в Word|Word export','<p>'+esc(period)+' · '+T('Записей |Records ')+list.length+'</p>'+
 input('reportName','ФИО для документа · по желанию|Name on document · optional',preferences.name||'')+
 '<ol class="exportList">'+summary+'</ol><small>'+T('Язык заголовков совпадает с языком интерфейса. Заметки исключены.|Headings use the interface language. Notes are excluded.')+'</small><div class="actions">'+btn('savePortfolio','Скачать DOCX|Download DOCX','','primary')+'</div><small role="alert"></small>');
}
function downloadPortfolio(){
 if(!exportDraft)return;
 const list=exportDraft.ids.map(get);
 if(list.some((r,i)=>!r||r.updated!==exportDraft.versions[i]))return toast('Список изменился. Откройте выгрузку повторно.|Records changed. Reopen export.');
 try{
  const blob=Portfolio.docx(list,{name:modal.querySelector('[name="reportName"]').value.trim(),period:exportDraft.period,en:en()});
  const a=document.createElement('a');
  a.download='Dayline-'+(en()?'Portfolio':'Портфолио')+'-'+exportDraft.period.replaceAll(' ','-')+'.docx';
  a.href=URL.createObjectURL(blob);document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);exportDraft=null;modal.close();
 }catch{modal.querySelector('[role=alert]').textContent=T('Проверьте даты, названия и часы в выбранных записях.|Check the dates, titles and hours of the selected entries.')}
}
function manualLog(cat){
 const forDay=(page==='time'&&sub==='stats'?period==='day':page==='time'&&sub==='balance'?balanceSpan==='day':['time','work','science'].includes(page)&&range==='day');
 const d=forDay?selectedDay():today;
 const end=d===today?Math.floor(Date.now()/min)*min:at(d,'12:00');
 openForm({kind:'log',cat:cat||'work',start:end-60*min,end,approximate:true});
}
function logPreview(form,r){
 if(!form.elements?.namedItem)return;
 const read=name=>form.elements.namedItem(name).value;
 const output=form.querySelector('#sessionLength');
 function update(){
  const start=+new Date(read('start')),end=+new Date(read('end'));
  const overlap=logs.some(l=>l.id!==r.id&&l.cat===read('cat')&&l.start<end&&l.end>start);
  output.textContent=!(end>start)?T('Укажите конец позже начала. После полуночи выберите следующую дату.|End must follow start. For overnight sessions, choose the next date.'):
   end>Date.now()?T('Сессия ещё не закончилась.|Session has not ended yet.'):
   T('Длительность · |Duration · ')+dur(end-start)+(overlap?T(' · Пересечение в этой категории учитывается один раз.| · Overlapping time in this category counts once.'):'');
 }
 form.addEventListener('input',update);form.addEventListener('change',update);update();
}
function timePage(){
 const intro=pageIntro('Учёт времени|Time tracking',nav[page],go(page==='work'?'time':'work')+btn('manualTime','Добавить сессию|Add past session','work','gold','add'))+(page==='work'?'':tabs({timers:'Таймеры|Timers',stats:'Статистика|Statistics',balance:'Баланс|Balance'},sub||'timers','sub'));
 if(page==='time'&&sub==='stats')return intro+timeStats();
 if(page==='time'&&sub==='balance')return intro+balance();
 const work=page==='work',{from,to}=trackedRange();
 const included=logs.filter(l=>l.end>from&&l.start<to&&(!work||l.cat==='work')).sort((a,b)=>b.start-a.start);
 const total=duration(included,from,to);
 const live=logs.filter(l=>l.end===now&&(l.kind==='timer'||l.source==='calendar')&&(!work||l.cat==='work'));
 return intro+spanControls({day:'День|Day',week:'Неделя|Week',month:'Месяц|Month'},range,'range')+
 pair(card(title('Сейчас|Now',work?'':add('category','Категория|Category'))+(work?'':'<small>'+T('Забыли включить таймер? Нажмите «+ Время» рядом с категорией и укажите начало и конец. Таймеры можно запускать одновременно.|Forgot to start a timer? Use “+ Time” beside a category to enter the start and end. Timers can run together.')+'</small>')+(live.map(l=>row(item(l.title,l.source==='calendar'?T('По расписанию|Calendar'):label(find(l.cat))),`<b data-tick="${l.start}"></b>`+(l.kind==='timer'?stopButton(l):edit(l)))).join('')||empty('Таймеры остановлены|No running timers'))+
 (work?go('settings','Правила учёта|Tracking rules'):categories.map(c=>{
  const meta=['work','science'].includes(c.id)?T('Авто и вручную|Auto and manual'):c.id==='sleep'?T('Вручную · вне баланса|Manual · excluded from balance'):T(areaChoices[categoryArea(c)]);
  const activeTimer=timers.find(l=>l.cat===c.id);
  const actions=c.archived?btn('archive','Вернуть|Restore',c.id):c.id==='sleep'?btn('sleepEntry','Записать сон|Log sleep','','small','add'):(activeTimer?stopButton(activeTimer):btn('run','',c.id,'circle','play','Запустить|Start'))+btn('manualTime','Время|Time',c.id,'small logAdd','add',T('Внести время · |Log time · ')+label(c))+edit(c);
  const mount=c.id==='road'&&!classic?london?(activeTimer?findMount(activeTimer.ride):activeMount(heroData())):space?flightLabel(activeTimer):(activeTimer?findMount(activeTimer.ride):get('gear')?.mountSince?activeMount(heroData()):null):null;
  return row(item(label(c),mount?meta+' · '+T(activeTimer?.londonTrip?London.catalog.names[mount.key]:activeTimer?.flight?ships[flightIds.indexOf(activeTimer.ride)]:!activeTimer&&london?London.catalog.names[mount.key]:mount.name):meta),actions);
 }).join(''))),
 card(title('Итого за период|Period total')+`<h1>${dur(total)}</h1>`+
 (work?[['calendar','По календарю|Calendar'],['task','Задачи|Tasks'],['other','Вручную|Manual']]:categories.map(c=>[c.id,label(c)])).map(([k,v])=>{
 const n=duration(included.filter(l=>(work?(l.source==='calendar'?'calendar':l.task?'task':'other'):l.cat)===k),from,to);
 return row(esc(work?T(v):v)+bar(n,total),dur(n))}).join('')+
 '<p>'+T('Пересечения в общем итоге считаются один раз. В каждой строке показано полное время занятия.|Overlaps count once in the total. Each row shows the full duration.')+'</p>'))+
 card(title('Журнал|Time log')+(included.map(l=>timeRow(l,from,to)).join('')||empty('Записей пока нет|No entries yet.')));
}
const amount=(r,d=today)=>get('h_'+r.id+'_'+d)?.value||0;
function titlePlain(s,r=''){return `<div class="line heading"><h2>${esc(s)}</h2>${r}</div>`}
const stages={draft:'Пишу|Drafting',sent:'Отправлена|Submitted',review:'На рецензии|In review',revision:'Доработка|Revision',published:'Опубликовано|Published',defended:'Защищена|Defended'};
const types={thesis:'Диссертация|Thesis',paper:'Статья|Paper'};
function isScienceTime(l){return categoryArea(categories.find(c=>c.id===l.cat)||{})==='science'}
function sciencePage(){
 const live=timers.find(t=>t.cat==='science');
 const {from,to}=trackedRange();
 const time=duration(logs.filter(isScienceTime),from,to);
 const controls=live?stopButton(live):get('science')?.archived?btn('archive','Вернуть таймер|Restore timer','science'):btn('run','Начать|Start','science','gold','play');
 const summary=card(title('Научный фокус|Research focus','<div class="actions">'+controls+btn('manualTime','Время|Time','science','small','add')+'</div>')+spanControls({day:periods.day,week:periods.week,month:periods.month},range,'range')+
 row(item(T(nav.science),(to===now&&live?.title)||T('Статьи и диссертация · отдельно от работы|Papers and theses · separate from work')), '<strong>'+dur(time)+'</strong>'));

 const list=projects.filter(r=>!filter||filter==='all'||r.type===filter);
 return pageIntro('Наука|Research','Диссертация и статьи|Thesis and papers',go('portfolio',nav.portfolio,'glass')+btn('new','Исследование|Research project','project','gold','add'))+summary+tabs({all:'Обзор|Overview',...types},filter||'all','filter')+
 `<div class="pair">${list.map(r=>{
 const linked=tasks.filter(t=>t.project===r.id),done=linked.filter(t=>t.status==='done').length;
 return card(chip(T(types[r.type]))+chip(T(stages[r.stage]),'ok')+titlePlain(r.title,edit(r))+
 `<p>${esc([r.journal,r.authors,r.doi,r.notes].filter(Boolean).join('\n'))}</p>${link(r.link)}
 <div class="line">${chip(dur(duration(logs.filter(l=>l.project===r.id),from,to)))}<small>${done} / ${linked.length} · ${dstr(r.due)}</small></div>${bar(done,linked.length)}`+
 (r.type==='paper'&&r.stage==='published'?btn('fromPaper',all('publication').some(x=>x.sourcePaper===r.id)?'Открыть публикацию|Open publication':'В портфолио|Add to portfolio',r.id,'small'):'')+linked.map(taskRow).join('')+btn('linked',r.type==='thesis'?'Раздел или задача|Section or task':'Этап или задача|Stage or task',r.id,'','add'));
 }).join('')||empty('Добавьте диссертацию или статью. Этапы появятся в задачах.|Add a thesis or paper. Its stages appear in Tasks.')}</div>`;
}
const moods={calm:'Спокойно|Calm',happy:'Радостно|Happy',busy:'Насыщенно|Busy',tired:'Устала|Tired'};
const bookStates={planned:'В планах|To read',reading:'Читаю|Reading',listening:'Слушаю|Listening',finished:'Прочитано|Read',heard:'Прослушано|Listened',paused:'Отложено|Paused'};
const filmStates={planned:'Хочу посмотреть|Watchlist',watching:'Смотрю|Watching',finished:'Посмотрела|Watched',paused:'Отложено|Paused'};
const formats={paper:'Бумага|Print',epub:'EPUB',audio:'Аудио|Audio',both:'Текст и аудио|Text and audio'},movies={film:'Фильм|Film',series:'Сериал|Series'};
function link(url){return /^https:\/\//i.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${T('Открыть ссылку|Open link')}</a>`:''}
function measure(r){return T(r.kind==='film'?r.type==='series'?'серий|episodes':'мин|min':r.format==='audio'||['listening','heard'].includes(r.status)?'мин|min':'стр.|pp.')}
function bookUnit(b){
 const audio=b.format==='audio'||['listening','heard'].includes(b.status);
 const key=audio?'minutes':'pages';
 const total=Number(audio&&b.format==='both'?b.audioTotal:b.total)||0;
 return {key,total,unit:T(audio?'мин|min':'стр.|pp.')};
}
function bookPercent(b){
 if(b?.kind!=='book')return null;
 if(Number.isFinite(b.percent))return b.percent;
 const {total}=bookUnit(b);
 return total>0?Math.min(100,+((b.pos||0)*100/total).toFixed(2)):null;
}
// Round the two absolute positions, not individual increments. Small sessions then add up.
const atPercent=(total,pct)=>Math.round(total*Math.round(pct*100)/10000);
function bookPosition(b){
 const {total}=bookUnit(b);
 return total>0&&Number.isFinite(b.percent)?atPercent(total,b.percent):b.pos||0;
}
function asPercentSession(b,p,previous=bookPercent(b)||0){
 const {key,total}=bookUnit(b);
 const from=Math.max(previous,b.furthest||0);
 const result={...p,fromPercent:Math.min(from,p.percent),unitKey:key};
 if(!p.pages&&!p.minutes){
  result.converted=true;
  result[key]=Math.max(0,atPercent(total,p.percent)-atPercent(total,from));
 }
 return result;
}
// Resolve percentages recorded before a length was supplied, including version 5.0 logs.
// The raw entries stay intact. Manual amounts always take precedence.
function readingSessions(){
 const volumes=new Map(books.map(b=>[b.id,b])),positions=new Map();
 return all('progress').filter(p=>volumes.has(p.book))
 .sort((a,b)=>(a.day||'').localeCompare(b.day||'')||(a.updated||0)-(b.updated||0)).map(p=>{
  const b=volumes.get(p.book),key=p.unitKey||bookUnit(b).key;
  const total=key==='minutes'&&b.format==='both'?b.audioTotal:b.total;
  const previous=positions.get(b.id)||0;
  if(!Number.isFinite(p.percent)){
   if(total)positions.set(b.id,previous+(+p[key]||0)*100/total);
   return p;
  }
  positions.set(b.id,Math.max(previous,p.percent));
  if(!total||(!p.converted&&(p.pages||p.minutes)))return p;
  const from=p.fromPercent??previous;
  return {...p,converted:true,fromPercent:from,[key]:Math.max(0,atPercent(total,p.percent)-atPercent(total,from))};
 });
}
function durationFields(prefix,n){
 return pair(input(prefix+'Hours','Часы|Hours',n?Math.floor(n/60):'','number','min="0" max="16666" step="1" placeholder="0"'),
 input(prefix+'Minutes','Минуты|Minutes',n?n%60:'','number','min="0" max="59" step="1" placeholder="00"'));
}
function bookFields(b,session=false){
 const audio=b.format==='audio',mixed=b.format==='both',key=bookUnit(b).key;
 const mode=b.percent!=null?'percent':key;
 const group=(id,html)=>'<div data-position="'+id+'">'+html+'</div>';
 return '<section class="bookPosition">'+(session?'':group('textLength',bookAmount('total','Всего страниц|Total pages',audio?0:b.total))+
 group('audioLength','<strong>'+T('Длительность аудиокниги|Audiobook length')+'</strong>'+durationFields('length',audio?b.total:mixed?b.audioTotal:0)))+
 (b.id?'<small>'+T('Сохранено · |Saved · ')+esc(mediaMeta(b))+'</small>':'')+
 select('positionMode','Где вы остановились?|Current position',mode,{pages:'Страница|Page',minutes:'Время с начала аудиокниги|Elapsed audio time',percent:'Процент|Percentage'})+
 group('pages',bookAmount('pageAt','Текущая страница|Current page'))+
 group('minutes',durationFields('position'))+
 group('percent',input('percent','Текущая позиция, %|Current position, %','','number','min="0" max="100" step="0.01" placeholder="42.5"'))+
 '<small>'+T('Введите показание с устройства. В статистику попадёт только разница с прошлой отметкой.|Enter the position on your device. Only the change since your last entry counts.')+'</small><strong id="percentPreview" aria-live="polite"></strong></section>';
}
const asMinutes=(v,key)=>(v[key+'Hours']||0)*60+(v[key+'Minutes']||0);
function withLength(b,v){
 if(!('format' in v))return {...b};
 const format=v.format,status=v.status;
 return {...b,format,status,total:format==='audio'?asMinutes(v,'length'):v.total||0,audioTotal:format==='both'?asMinutes(v,'length'):0};
}
const positionInputs=['positionMode','positionHours','positionMinutes','pageAt','lengthHours','lengthMinutes'];
function positionChange(old,book,v,session){
 const mode=v.positionMode,percent=mode==='percent';
 const raw=mode==='pages'?v.pageAt:percent?v.percent:
  [v.positionHours,v.positionMinutes].some(Number.isFinite)?asMinutes(v,'position'):NaN;
 const complete=!session&&['finished','heard'].includes(book.status);
 const before=bookUnit(old),previous=bookPercent(old),saved=bookPosition(old);
 const b={...book};
 if(b.format==='audio'&&['reading','finished'].includes(b.status))b.status=complete?'heard':'listening';
 if(b.format!=='both'&&b.format!=='audio'&&['listening','heard'].includes(b.status))b.status=complete?'finished':'reading';
 if(b.format==='both'&&Number.isFinite(raw)&&!percent&&!complete)b.status=mode==='minutes'?'listening':'reading';
 const {key,total}=bookUnit(b),switched=key!==before.key;
 const start=switched||old.percent!=null?atPercent(total,previous||0):saved;
 const value=complete&&(total||previous!=null||percent&&Number.isFinite(raw))?100:raw;
 const byPercent=percent||complete&&value===100&&!!(total||previous!=null);
 if(!Number.isFinite(value)){
  if(session)return {error:'Укажите текущую позицию.|Enter your current position.'};
  if(switched&&saved&&previous==null)return {error:'Сначала укажите объём исходного формата.|Set the original length before switching formats.'};
  if(switched&&previous!=null)b.percent=previous;
  b.pos=start;
  if(total&&start>total)return {error:'Объём меньше сохранённой позиции.|Length is below the saved position.'};
  return {book:b};
 }
 const pos=byPercent?atPercent(total,value):value;
 if(value<0||byPercent&&value>100||total&&pos>total)return {error:'Проверьте позицию и общий объём книги.|Check the position and book length.'};
 if((switched&&saved&&previous==null)||(byPercent&&saved&&!total&&previous==null)||(!byPercent&&previous>0&&(switched||old.percent!=null)&&!total)){
  return {error:'Для смены единиц укажите объём книги в карточке.|Set the book length before switching units.'};
 }
 const from=switched||old.percent!=null?previous||0:total?saved*100/total:0;
 const diff=pos-start;
 if(byPercent?value<from&&(old.percent!=null||!total||diff!==0):diff<0)return {error:'Позиция меньше сохранённой. Если последняя отметка ошибочна, удалите её в истории чтения.|Earlier position. Delete the last entry in Reading history to correct it.'};
 const same=byPercent?value===from||total&&diff===0&&old.percent==null&&saved>0:!diff;
 if(same&&session)return {error:'Эта позиция уже учтена.|This position is already recorded.'};
 b.pos=pos;
 if(byPercent){b.percent=value;b.furthest=value}
 else{delete b.percent;delete b.furthest}
 if(!complete&&b.status==='planned'&&value>0)b.status=key==='minutes'?'listening':'reading';
 if(same||complete&&['finished','heard'].includes(old.status)&&!Number.isFinite(raw))return {book:b};
 const day=complete?b.finished||today:session?v.day:today;
 if(!day||day>today||all('progress').some(p=>p.book===b.id&&p.day>day))return {error:'Выберите дату от последней отметки до сегодняшнего дня.|Choose a date between your last entry and today.'};
 const p={kind:'progress',book:b.id,day,unitKey:key,pages:0,minutes:0,[key]:Math.max(0,diff),
  previousPosition:{status:old.status||'planned',pos:saved,percent:old.percent??null,furthest:old.furthest??null,began:old.began||'',finished:old.finished||''}};
 if(byPercent)Object.assign(p,{converted:true,fromPercent:from,percent:value});
 if(!complete)b.began=b.began||day;
 return {book:b,entry:p};
}
function bindBookPreview(form,r){
 const session=r.kind==='progress',b=session?get(r.book):r;
 if(b?.kind!=='book'||!form.elements?.namedItem)return;
 const el=k=>form.elements.namedItem(k);
 const preview=()=>{
  const format=el('format')?.value||b.format||'paper',mode=el('positionMode');
  for(const opt of mode.options){
   opt.hidden=opt.disabled=opt.value==='pages'&&format==='audio'||opt.value==='minutes'&&!['both','audio'].includes(format);
  }
  if(!mode.value||mode.selectedOptions[0]?.disabled)mode.value=format==='audio'?'minutes':'pages';
  for(const group of form.querySelectorAll('[data-position]')){
   const id=group.dataset.position;
   group.hidden=id==='textLength'?format==='audio':id==='audioLength'?!['audio','both'].includes(format):mode.value!==id;
   for(const input of group.querySelectorAll('input'))input.disabled=group.hidden;
  }
  const v={};
  for(const name of [...positionInputs,'percent','format','status','total','day','finished']){
   const x=el(name);
   if(x&&!x.disabled)v[name]=x.type==='number'?x.valueAsNumber:x.value;
  }
  const output=form.querySelector('#percentPreview');
  output.textContent='';
  if(![v.percent,v.pageAt,v.positionHours,v.positionMinutes].some(Number.isFinite)&&!['finished','heard'].includes(v.status))return;
  const {error,entry:p}=positionChange(b,withLength({...b,finished:v.finished},v),v,session);
  if(error){output.textContent=T(error);return}
  if(!p)return;
  output.textContent=T('В статистику · +|To record · +')+(p.pages?p.pages+T(' стр.| pp.'):p.minutes?dur(p.minutes*min):
   +(p.percent-p.fromPercent).toFixed(2)+T(' п. п. · для пересчёта укажите объём| pp · add length to convert'));
 };
 form.addEventListener('input',preview);form.addEventListener('change',preview);preview();
}
function mediaMeta(r){
 const percent=bookPercent(r);
 if(r.kind==='book'){
  const {total,unit}=bookUnit(r),pos=bookPosition(r);
  return [percent==null?'':percent+'%',!total&&percent!=null?'':bookUnit(r).key==='minutes'?dur(pos*min)+' / '+(total?dur(total*min):'…'):pos+' / '+(total||'…')+' '+unit].filter(Boolean).join(' · ');
 }
 return [r.type==='series'?T('Сезон |Season ')+r.season:'',r.pos+' / '+(r.total||'…')+' '+measure(r)].filter(Boolean).join(' · ');
}

// Genre and language stay independent, so a French novel can advance both paths.
const bookDirections={auto:'По жанру и тегам|From genres and tags',fiction:'Художественная литература|Fiction',science:'Научная литература|Academic',tech:'Технологии|Technology',study:'Учебная литература|Education',other:'Другое|Other'};
const tongues={en:'Английский|English',ru:'Русский|Russian',fr:'Французский|French',other:'Другие языки|Other languages'};
function tongue(value){
 const s=String(value||'').trim().toLowerCase();
 if(/^(en(g)?\b|english|англ|англий|anglais|🇬🇧|🇺🇸)/u.test(s))return 'en';
 if(/^(fr(a|e)?\b|french|франц|fran[cç]ais|🇫🇷)/u.test(s))return 'fr';
 if(/^(ru(s)?\b|russian|рус|russe|🇷🇺)/u.test(s))return 'ru';
 return 'other';
}
function direction(b){
 if(b.direction!=='auto'&&Object.hasOwn(bookDirections,b.direction))return b.direction;
 const s=[b.genre,b.tags].join(' ').toLowerCase();
 if(/non[- ]?fiction|нон[- ]?фикш/.test(s)&&!/науч|академ|scien|research/.test(s))return 'other';
 if(/science fiction|sci[- ]?fi|научная фантастика/.test(s))return 'fiction';
 if(/науч|исслед|монограф|лингвист|академ|педагог|scientific|academic|research|linguist|monograph/.test(s))return 'science';
 if(/fiction|novel|fantas|myster|romance|detective|thriller|classics|poetry|roman\b|фэнт|фант|роман|худож|приключ|сказк|классик|детектив|триллер|поэзи/.test(s))return 'fiction';
 if(/програм|компьют|технолог|python|coding|programming|computer science|technology/.test(s))return 'tech';
 if(/scien/.test(s))return 'science';
 if(/учеб|пособи|методик|textbook|educat|didacti/.test(s))return 'study';
 return 'other';
}
const timerFocus={auto:'Автоматически|Automatic',languages:'Языки|Languages',english:tongues.en,french:tongues.fr,programming:'Программирование|Programming',work:nav.work,science:nav.science,rest:'Отдых|Rest',none:'Без специализации|No specialisation'};
function focusOf(l){
 if(l.cat==='sleep')return 'none';
 if(l.cat==='science'||l.cat==='work')return byProject(l).cat;
 const c=categories.find(c=>c.id===l.cat);
 if(!c)return 'none';
 if(legacyResearch(c))return 'science';
 if(c.talentArea!=='auto'&&Object.hasOwn(timerFocus,c.talentArea))return c.talentArea;
 const name=(c.title||'').trim();
 if(c.id==='python'||/^(python|programming|coding|программирование|javascript|java|c\+\+|sql)$/i.test(name))return 'programming';
 const lang=tongue(name);
 if(lang==='en'||lang==='fr')return lang==='en'?'english':'french';
 if(c.id==='languages'||/язык|languages?/i.test(name))return 'languages';
 const area=categoryArea(c);
 return ['work','science','rest'].includes(area)?area:'none';
}
const bindings={en:['#812c45','#552035','#942c38','#6e2130','#682038'],ru:['#24634c','#154537','#317660','#185634','#255044'],fr:['#295991','#18385d','#386dbc','#23487d','#323e76'],other:['#633c70','#40294e','#7c4c89','#503869','#584060']};
function libraryShelf(){
 const dirs=Object.keys(bookDirections).slice(1),marks=['✧','☼','⌘','✎','◇'];
 const volumes=books.filter(b=>(!filter||filter==='all'||tongue(b.language)===filter)&&[b.title,b.author,b.language,b.genre,b.tags,b.series].join(' ').toLowerCase().includes(search.toLowerCase()))
 .sort((a,b)=>Object.keys(tongues).indexOf(tongue(a.language))-Object.keys(tongues).indexOf(tongue(b.language))||dirs.indexOf(direction(a))-dirs.indexOf(direction(b))||String(a.title).localeCompare(b.title));
 const keys=dirs.map((d,i)=>`<span>${marks[i]} ${T(bookDirections[d])}</span>`).join('');
 return `<section class="parchment libraryHall"><div class="line"><h2>${T('Книжная полка|Bookshelf')} · ${volumes.length}</h2>${searchBar()}</div>
 <div class="tabs">${['all',...Object.keys(tongues)].map(k=>`<button data-a="filter" data-id="${k}" aria-pressed="${k===(filter||'all')}">${k==='all'?T('Все|All'):`<i style="background:${bindings[k][0]}"></i>${T(tongues[k])}`}</button>`).join('')}</div>
 <div class="legendBooks">${keys}</div><div class="shelf rareBooks">${volumes.map(b=>{
 const l=tongue(b.language),d=direction(b),i=dirs.indexOf(d),tip=[b.title,b.author,b.language,T(bookDirections[d])].filter(Boolean).join(' · ');
 return `<button class="bound" data-a="edit" data-id="${esc(b.id)}" style="--cloth:${bindings[l][i]};--rise:${[0,14,7,18,4][i]}px" title="${esc(tip)}" aria-label="${esc(tip)}"><span>${marks[i]}</span><b>${esc(b.title)}</b><small>${l==='other'?'✦':l.toUpperCase()}</small></button>`;
 }).join('')||empty('Нет книг для этой полки|No books on this shelf')}</div></section>`;
}

const hasPoster=r=>/^data:image\/(jpeg|png|webp);base64,/.test(r.cover);
function cover(r){
 const x=r.art??(r.kind==='book'?0:4);
 return hasPoster(r)?`<img class="cover" alt="" src="${esc(r.cover)}">`:`<span class="cover" style="background-position:${x%4*100/3}% ${Math.floor(x/4)*100}%"></span>`;
}
const stars=n=>`<span class="rating" style="--score:${n*20}%" aria-label="${n}/5">★★★★★</span>`;
const filmGenreNames=['Драма|Drama','Комедия|Comedy','Детектив|Mystery','Триллер|Thriller','Фантастика|Sci-fi','Фэнтези|Fantasy','Мистика|Supernatural','Мелодрама|Romance','Приключения|Adventure','Боевик|Action','Криминал|Crime','Ужасы|Horror','Исторический|Historical','Биография|Biography','Документальный|Documentary','Анимация|Animation','Семейный|Family','Мюзикл|Musical'];
const genreKey=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
function filmGenres(value){
 const names=new Map();
 for(const part of String(value||'').split(/[,;#]/)){
  const key=genreKey(part);
  if(key&&!names.has(key))names.set(key,part.trim());
 }
 return names;
}
function genreEditor(value){
 const selected=filmGenres(value),choices=filmGenres(filmGenreNames.map(T).join(','));
 for(const f of films)for(const [key,name] of filmGenres(f.genre))if(!choices.has(key))choices.set(key,name);
 return input('genre','Жанры · выберите или введите свои через запятую|Genres · select or enter your own, separated by commas',value)+
 '<div class="genreChoices">'+[...choices].map(([key,name])=>`<button type="button" class="small" data-a="toggleGenre" data-id="${esc(name)}" aria-pressed="${selected.has(key)}">${esc(name)}</button>`).join('')+'</div>';
}
function syncGenreChoices(field,name){
 const selected=filmGenres(field.value);
 if(name){
  const key=genreKey(name);
  if(!selected.delete(key))selected.set(key,name);
  field.value=[...selected.values()].join(', ');
 }
 for(const button of field.form.querySelectorAll('[data-a="toggleGenre"]'))button.setAttribute('aria-pressed',selected.has(genreKey(button.dataset.id)));
}
let filmGenre='',filmOrder='recent';
function resetFilmFilters(){filmGenre='';filmOrder='recent'}
function genreFilter(data){
 const choices=new Map();
 for(const f of data)for(const [key,name] of filmGenres(f.genre))if(!choices.has(key))choices.set(key,name);
 if(!choices.has(filmGenre))filmGenre='';
 if(!choices.size)return '';
 const options=[...choices].sort((a,b)=>a[1].localeCompare(b[1],lang));
 return `<select name="filmGenre" aria-label="${T('Жанр|Genre')}"><option value="">${T('Все жанры|All genres')}</option>${options.map(([key,name])=>`<option value="${esc(key)}" ${filmGenre===key?'selected':''}>${esc(name)}</option>`).join('')}</select>`;
}
function matchesMedia(r){
 return (!filter||filter==='all'||r.status===filter||r.type===filter)&&
 (!filmGenre||r.kind!=='film'||filmGenres(r.genre).has(filmGenre))&&
 [r.title,r.author,r.tags,r.language,r.series,r.genre].join(' ').toLowerCase().includes(search.trim().toLowerCase());
}
const filmMinutes=f=>+(f.type==='series'?f.episodeMinutes:f.total)||0;
function shelfPoster(f){
 const series=f.type==='series',done=f.status==='finished',waiting=f.status==='planned'||f.status==='paused';
 const minutes=filmMinutes(f),genres=[...filmGenres(f.genre).values()].join(' · ');
 const runtime=minutes?dur(minutes*min).trim():'';
 const detail=f.status==='planned'?(series&&f.total&&minutes?f.total+' × '+runtime:
  series&&f.total?T('Серий · |Episodes · ')+f.total:series&&minutes?runtime+T(' / серия| / episode'):runtime):
  done?[f.finished?dstr(f.finished,{day:'numeric',month:'short',year:'numeric'}):'',f.rating?'★ '+f.rating:''].filter(Boolean).join(' · '):
  mediaMeta({...f,pos:f.pos||0,season:f.season||1});
 const poster=hasPoster(f)?cover(f):
  `<span aria-hidden="true" class="reelArt" style="--hue:${[...String(f.title)].reduce((h,c)=>(h*31+c.codePointAt(0))%360,0)}"><span>${esc([...String(f.title||'✦')][0])}</span></span>`;
 const action=waiting?btn('startFilm',f.status==='paused'?'Продолжить|Resume':'Начать смотреть|Start watching',f.id,'small'):
  done?'':btn('progress','Записать просмотр|Log viewing',f.id,'small')+btn('finishFilm',filmStates.finished,f.id,'small');
 return `<article class="filmCase"><button class="filmPoster" data-a="edit" data-id="${esc(f.id)}" title="${esc([f.title,f.author,genres].filter(Boolean).join(' · '))}">
  <span class="filmFrame">${poster}<span class="filmType">${T(series?movies.series:movies.film)}</span></span>
  <strong>${esc(f.title)}</strong>${genres?`<span class="filmGenres">${esc(genres)}</span>`:''}
  ${detail?`<span class="filmDetail">${esc(detail)}</span>`:''}</button>${action?`<div class="shelfActions">${action}</div>`:''}</article>`;
}
function cinemaShelf(planned){
 const data=films.filter(f=>(f.status==='planned')===planned),picker=genreFilter(data);
 const selected=data.filter(matchesMedia).sort((a,b)=>{
  const byName=()=>String(a.title).localeCompare(b.title,lang);
  if(filmOrder==='title')return byName();
  if(filmOrder==='short')return (filmMinutes(a)||Infinity)-(filmMinutes(b)||Infinity)||byName();
  return String(b.finished||'').localeCompare(a.finished||'')||(b.updated||0)-(a.updated||0)||byName();
 });
 const order={recent:'Сначала новые|Newest first',title:'По названию|By title',short:'Сначала короткие|Shortest first'};
 const groups=planned?['planned']:['watching','finished','paused'];
 const racks=groups.map(status=>{
  const items=selected.filter(f=>f.status===status);
  if(!items.length)return '';
  return `<section class="filmRack" data-shelf="${status}"><h2>${T(filmStates[status])} <small>${items.length}</small></h2><div class="filmGrid">${items.map(shelfPoster).join('')}</div></section>`;
 }).join('');
 const none=data.length?empty('Нет совпадений|No matches')+btn('clearFilms','Сбросить фильтры|Clear filters'):
  planned?empty('Здесь появятся фильмы и сериалы со статусом «Хочу посмотреть».|Titles marked Watchlist will appear here.'):
  empty('Здесь появятся начатые, просмотренные и отложенные фильмы и сериалы.|Watching, watched and paused titles will appear here.')+btn('sub',filmStates.planned,'watchlist');
 return `<section class="parchment libraryHall cinemaHall">
  <div class="filmTools">${tabs(filmScopes,filter||'all','filter')}${searchBar()}${picker}
  <select name="filmOrder" aria-label="${T('Сортировка|Sort by')}">${Object.entries(order).map(([k,v])=>`<option value="${k}" ${k===filmOrder?'selected':''}>${T(v)}</option>`).join('')}</select></div>
  ${racks||none}</section>`;
}
function mediaPage(){
 const b=page==='library',data=b?books:films,states=b?bookStates:filmStates;

 const current=data.filter(r=>['reading','listening','watching'].includes(r.status));
 const finished=data.filter(r=>['finished','heard'].includes(r.status)&&r.finished?.startsWith(today.slice(0,4)));
 const target=(b?preferences.bookTarget:preferences.filmTarget)||24;
 const top=head(page,add(b?'book':'film',b?'Добавить книгу|Add book':'Добавить в список|Add to list'))+
 (b?tabs({catalog:'Библиотека|Library',quotes:'Цитатник|Quotes',stats:'Статистика|Statistics',shelf:'Книжная полка|Bookshelf'},sub||'catalog','sub'):tabs({catalog:'Коллекция|Collection',shelf:'Кинополка|Film shelf',watchlist:filmStates.planned,stats:'Статистика|Statistics'},sub||'catalog','sub'));
 if(b&&sub==='quotes')return top+card(title('Цитатник|Quotes',books.length?add('quote','Цитата|Quote'):'')+searchBar()+
 (all('quote').filter(q=>[q.title,q.notes,get(q.book)?.title,get(q.book)?.author].join(' ').toLowerCase().includes(search.toLowerCase())).map(q=>row(`<blockquote>${esc(q.title)}</blockquote>`+item(get(q.book)?.title||'',q.notes),edit(q))).join('')||empty('Цитат пока нет|No quotes yet')));
 if(b&&sub==='shelf')return top+libraryShelf();
 if(!b&&(sub==='shelf'||sub==='watchlist'))return top+cinemaShelf(sub==='watchlist');
 if(sub==='stats')return top+statistics();
 const picker=b?'':genreFilter(data),selected=data.filter(matchesMedia).sort((a,b)=>b.updated-a.updated);
 return top+`<div class="grid currentMedia">${current.slice(0,2).map(r=>card(`<div class="media">${cover(r)}<div class="grow">${item(r.title,mediaMeta(r))}${bar(bookPercent(r)??r.pos,bookPercent(r)==null?r.total:100)}<div class="actions">${b?'':btn('bump',r.percent!=null?'+ 1%':r.type==='series'?'+ 1':'+ 10',r.id,'small')}${btn('progress',b?'Указать позицию|Update position':'Записать|Log',r.id,'small')}</div></div></div>`)).join('')}
 ${card(title('Цель на год|Yearly goal',btn('go','','settings','quiet','settings','Изменить|Edit'))+`<h2>${finished.length} / ${target}</h2>`+bar(finished.length,target))}</div>`+
 `<div class="line page${b?'':' filmTools'}">${searchBar()}${picker}${btn('list',listMode?'Карточки|Cards':'Список|List')}</div>`+tabs({all:'Все|All',...(b?{}:movies),...states},filter||'all','filter')+
 `<div class="${listMode?'list':'pair'}">${selected.map(r=>card(`<div class="media">${cover(r)}<div class="grow"><div class="line">${chip(T(states[r.status]),'ok')}${chip(r.language||'')}</div><button class="text serif" data-a="edit" data-id="${r.id}">${esc(r.title)}</button><small>${esc([r.author,r.series,b?'':r.genre,r.tags].filter(Boolean).join(' · '))}</small>${b?'<small>'+esc(mediaMeta(r))+'</small>'+bar(bookPercent(r)??0,100):''}<div class="line">${chip(T((b?formats:movies)[r.format||r.type]))}${stars(r.rating||0)}</div><div class="actions">${edit(r)}${btn('progress','Прогресс|Progress',r.id,'small')}${b?btn('quote','Цитата|Quote',r.id,'small'):''}${link(r.link)}</div></div></div>`)).join('')||empty('Записей нет|No entries')}</div>`;
}
function searchBar(){return `<label class="search">${icon('search')}<input type="search" value="${esc(search)}" id="search" placeholder="${T(page==='notes'?'Заголовок или текст заметки|Note title or text':page==='cinema'?'Название, жанр, режиссёр|Title, genre, director':'Название, автор, язык или тег|Title, author, language or tag')}"></label>`}
function configPage(){
 const apple=all('icloud').sort((a,b)=>b.updated-a.updated)[0];
 return head(page)+card(title('Google Диск · дневник|Google Drive · journal',btn('driveConfig','Настроить|Configure'))+item(T('Фото и аудио из записи дневника|Photos and audio from journal entries'),T('Прямая загрузка по желанию. Доступ только к файлам приложения.|Optional direct uploads with per-file access.')))+pair(card(title('Личные настройки|Personal settings',btn('prefs','Изменить|Edit'))+
 row(item(preferences.name||'Dayline',(preferences.from||'09:00')+' – '+(preferences.to||'18:00')))+
 row(T('Анимация|Animations'),btn('motion',motion?'Выключить|Disable':'Включить|Enable'))+
 row(T('Язык и тема|Language and theme'),toggles())+
 row(item(T('Игровой мир|Game world'),T(worlds[worldId()])),worldToggle())+
 row(item(T('Квесты на этом устройстве|Quests on this device'),classic?T('Классический режим 5.2. Новые квесты и покупки сохранены.|Classic 5.2 mode. New quests and purchases are retained.'):T('Новые квесты, таланты и золото. Можно временно вернуться к прежнему расчёту опыта.|New quests, talents and gold. You can switch back to the original XP rules.')),btn('classic',classic?'Вернуть 6.0|Enable 6.0':'Режим 5.2|5.2 mode','','small'))+row(T('Резервная копия|Backup'),btn('backup','Скачать JSON|Download JSON'))+
 `<p>${T('Экспорт содержит ваши личные данные. Храните его отдельно от сайта.|Exports contain private information. Keep them outside the site.')}</p>
 <label>${T('Импорт Ex Libris или копии Dayline|Import Ex Libris or Dayline backup')}<input id="import" type="file" accept=".json"></label>`),
 card(title('Apple Calendar · iCloud')+
 item(apple?new Date(apple.updated).toLocaleString(lang):T('Нет данных|No data'),T('Событий · |Events · ')+icloud.length+' · '+T('Рабочих · |Work · ')+agenda.filter(e=>e.kind==='apple'&&e.work).length)+
 '<p>'+T('Меняйте расписание в Календаре Apple. Dayline Bridge на Mac обновляет выбранные календари каждые 10 минут. Окно можно свернуть. После закрытия войдите в Bridge снова.|Edit your schedule in Apple Calendar. Dayline Bridge on your Mac updates selected calendars every 10 minutes. Minimize the window to keep syncing. Sign in again after closing Bridge.')+'</p>'+
 (demo?chip(T('Демо|Demo')):btn('bridge','Конфигурация для Mac|Mac configuration'))+(apple?btn('unlink','Удалить импорт|Clear imported calendar'):'')+
 title('Автоучёт работы|Automatic Work tracking',btn('prefs','Изменить|Edit'))+
 row(T('Рабочие события|Work events'),chip(T(preferences.auto===false?'Выкл.|Off':'Вкл.|On')))+row(T('Задачи в работе|Tasks in progress'),chip(T(preferences.taskAuto===false?'Выкл.|Off':'Вкл.|On')))+
 '<p>'+T('При выключении учёта календаря пересчитывается вся история. Записи по задачам остаются.|Switching off calendar tracking recalculates all periods. Logged tasks remain.')+'</p>'));
}
const input=(k,name,v='',type='text',extra='')=>`<label>${T(name)}<input name="${k}" type="${type}" value="${esc(v)}" ${extra}></label>`;
const num=(k,name,v=0,lo=0,hi=1000000,step=1)=>input(k,name,v,'number',`required min="${lo}" max="${hi}" step="${step}"`);
const bookAmount=(k,name,value)=>input(k,name,value||'','number','min="0" max="1000000" step="1" placeholder="–"');
const check=(k,name,v)=>`<label class="checkline"><input type="checkbox" name="${k}" ${v?'checked':''}>${T(name)}</label>`;
const select=(k,name,v,map,translate=true,required=false)=>`<label>${T(name)}<select name="${k}"${required?" required":""}>${Object.entries(map).map(([id,l])=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(translate?T(l):l)}</option>`).join('')}</select></label>`;
const area=(k,name,v='')=>`<label>${T(name)}<textarea name="${k}" maxlength="30000" rows="3">${esc(v)}</textarea></label>`;
const options=(a,none=false)=>Object.fromEntries([...(none?[['','–']]:[]),...a.map(r=>[r.id,label(r)])]);
function show(s,html){modal.innerHTML=title(s,btn('close','','','quiet','close','Закрыть|Close'))+html;if(!modal.open)modal.showModal();modal.scrollTop=0}
function fields(r){
 const k=r.kind,t=input('title','Название|Title',label(r),'text','required maxlength="250"'),due=input('due','Срок|Due date',r.due,'date'),notes=area('notes','Заметки|Notes',r.notes),day=input('day','Дата|Date',r.day||today,'date','required'),linkField=input('link','Ссылка HTTPS|HTTPS link',r.link,'url','pattern="https://.+"');
 switch(k){
 case 'quest':return questFields(r,t,due);
 case 'prefs':return input('name','Как к вам обращаться?|Display name',r.name,'text','maxlength="30"')+pair(input('from','Начало дня|Start of day',r.from||'09:00','time','required'),input('to','Конец дня|End of day',r.to||'18:00','time','required'))+
 check('rest','Не планировать по воскресеньям|Keep Sundays free',r.rest)+check('auto','Учитывать события работы и науки|Track work and research events',r.auto!==false)+check('taskAuto','Запускать «Науку» для статей и диссертации, «Работу» для остальных задач|Start Research for papers and theses, Work for other tasks',r.taskAuto!==false)+pair(num('bookTarget','Книг за год|Books per year',r.bookTarget||24,1),num('filmTarget','Фильмов и сериалов|Films and series',r.filmTarget||24,1));
 case 'task':return t+pair(select('status','Статус|Status',r.status,statuses),select('project','Проект или исследование|Project or research',r.project,options(all('project'),true),false))+area('checklist','Подзадачи · по одной на строке|Subtasks · one per line',(r.steps||[]).map(s=>s.title).join('\n'))+pair(input('begin','Начать|Start',r.begin||today,'date','required'),due)+pair(input('estimate','Оценка, мин · необязательно|Estimate in minutes · optional',r.estimate||'','number','min="1" max="1000000" step="1" placeholder="–"'),input('chunk','Максимум в день, мин|Daily limit in minutes',r.chunk||'','number','min="1" step="1" placeholder="–"'))+'<small>'+T('Без оценки задача появится в списке на дату начала без назначения времени. Фактическое время можно внести после выполнения.|Leave the estimate blank to list this task on its start date without a time slot. Log actual time afterwards.')+'</small>'+pair(num('buffer','Запас полных дней|Full buffer days',r.buffer??1,0,180),num('spent','Уже сделано, мин|Completed minutes',r.spent||0))+check('star','Важная задача|Priority',r.star)+notes;
 case 'training':case 'publication':return portfolioFields(r,linkField,notes);
 case 'event': case 'log':{
 const a=r.start||(k==='log'?Date.now()-60*min:at(page==='calendar'?cal:today,hm(Date.now()))),b=r.end||a+60*min;
 const stamp=v=>date(v)+'T'+hm(v);
 const category=select('cat','Категория|Category',r.cat||'work',options(categories.filter(c=>!c.archived||c.id===r.cat)),false,true);
 return (k==='event'?t:category+input('title','Название · необязательно|Title · optional',r.title,'text','maxlength="250"'))+(r.cat==='sleep'?'<small>'+T('Укажите даты и время засыпания и пробуждения. Можно выбрать разные даты.|Enter the dates and times of falling asleep and waking up. Dates may differ.')+'</small>':'')+pair(input('start','Начало|Start',stamp(a),'datetime-local','required'),input('end','Конец|End',stamp(b),'datetime-local','required'))+(k==='event'?select('eventFocus','Учёт времени|Time tracking',r.science?'science':r.work?'work':'none',{none:'Не учитывать|Do not track',work:nav.work,science:nav.science}):'<strong id="sessionLength" aria-live="polite"></strong>'+check('approximate','Время указано примерно|Approximate times',r.approximate))+notes}
 case 'project':return projectFields(r,t,due);
 case 'goal':return t+due+area('checklist','Подзадачи · по одной на строке. Если они есть, прогресс считается автоматически.|One subtask per line. A checklist replaces numeric progress.',(r.steps||[]).map(s=>s.title).join('\n'))+pair(num('pos','Готово|Done',r.pos),num('total','Цель|Target',r.total||10,1))+notes;
 case 'note':return t+pair(day,select('mood','Настроение|Mood',r.mood,moods))+journalFields(r)+notes;
 case 'weight':return input('day','Дата|Date',r.day||today,'date','required max="'+today+'"')+input('kg','Вес, кг|Weight, kg',r.kg??'','text','required inputmode="decimal" pattern="[0-9]+([.,][0-9]{1,3})?"')+area('notes','Самочувствие|How I felt',r.notes);
 case 'memo':return t+check('pin','Закрепить|Pin',r.pin)+notes+linkField;
 case 'cups':return cupFields(r);
 case 'limits':return limitFields(r);
 case 'drivePrefs':return input('folder','Папка дневника на Google Диске|Journal folder on Google Drive',r.folder,'url')+
 '<small>'+T('Загрузка уже настроена. Откройте запись и нажмите «Загрузить фото или аудио». Выберите нужный аккаунт Google. Выберите папку через Google. Ссылка сама по себе не даёт разрешения на загрузку. Папка сохранится вместе с записью.|Uploads are configured. Open an entry, select Upload photo or audio, then choose the right Google account. Choose the folder in Google to grant access. The folder is saved with the entry.')+'</small>'+
 '<details '+(r.client?'open':'')+'><summary>'+T('Другой проект Google Cloud · необязательно|Use another Google Cloud project · optional')+'</summary>'+
 '<p>'+T('Оставьте поле пустым для Dayline. Свой Client ID нужен только для замены подключения.|Leave blank for Dayline. A custom client ID is needed only to replace the connection.')+'</p>'+
 input('client','Google OAuth Client ID',r.client,'text','autocomplete="off" placeholder="…apps.googleusercontent.com"')+
 '<small>'+T('Скопируйте Client ID для Web application. Client Secret – конфиденциальный ключ, Dayline его не использует.|Copy the Web application client ID. The client secret is confidential and Dayline does not use it.')+'</small>'+
 '<a href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noopener noreferrer">'+T('Открыть список клиентов Google Cloud|Open Google Cloud clients')+'</a></details>';
 case 'drink':return day+num('ml',T(drinks[r.type]||'Объём|Amount')+T(' · мл| · ml'),r.ml||250,1,5000);
 case 'fitGoal':return day+num('target','Новая цель|New goal',r.target,0.1,100000,.1);
 case 'category':
  if(r.id==='science')return empty('Статьи и диссертация учитываются отдельно от работы.|Papers and theses are tracked separately from work.');
  if(r.id==='work')return empty('Работа всегда входит в одноимённую сферу. Название зависит от языка интерфейса.|Work is always in the Work area. Its name follows the interface language.');
  return t+select('talentArea','Направление для талантов|Talent focus',r.talentArea||'auto',timerFocus)+select('balanceGroup','Сфера баланса|Balance area',r.id?categoryArea(r):'',{'':'Выберите сферу…|Choose an area…',...areaChoices},true,true)+
   '<small>'+T('Сфера и направление применяются и к прошлым записям этого таймера.|The area and talent focus also apply to past entries for this timer.')+'</small>';
 case 'exercise':return t+select('unit','Единица|Unit',r.unit||'reps',units)+pair(num('target','Цель в день|Daily goal',r.target||10,0.1,100000,.1),num('step','За один раз|Per set',r.step||5,0.1,100000,.1));
 case 'healthlog':return day+num('value','Итого за день|Daily total',r.value,0,1000000,r.exercise==='step'?1:'any')+area('notes','Маршрут или самочувствие|Route or how you felt',r.notes);
 case 'book':case 'film':{
 const b=k==='book';
 return t+pair(input('author',b?'Автор|Author':'Режиссёр|Director',r.author),input('language','Язык|Language',r.language))+pair(select('status','Статус|Status',r.status,b?bookStates:filmStates),b?select('format','Формат|Format',r.format,formats):select('type','Тип|Type',r.type,movies))+
 pair(b?input('series','Серия книг|Book series',r.series):'<div id="seasonFields" '+(r.type==='series'?'':'hidden')+'>'+num('season','Сезон|Season',r.season||1,1)+'</div>',input('tags','Теги|Tags',r.tags))+
 (b?input('genre','Жанры через запятую|Genres, comma-separated',r.genre)+select('direction','Направление книги|Book category',r.direction||'auto',bookDirections):genreEditor(r.genre))+(b?bookFields(r):'<div id="episodeFields" '+(r.type==='series'?'':'hidden')+'>'+num('episodeMinutes','Обычная длина серии, мин · 0, если неизвестна|Typical episode length in minutes · 0 if unknown',r.episodeMinutes||0,0,1440)+'</div>')+(b?'':pair(num('pos','Последняя серия / минута|Last episode or minute',r.pos),num('total','Всего серий / минут|Total episodes or minutes',r.total)))+
 pair(input('began','Начало|Started',r.began,'date'),input('finished','Завершено|Completed',r.finished,'date'))+
 `<label>${T('Моя оценка|My rating')}<div class="actions">${stars(r.rating||0)}<input type="range" min="0" max="5" step=".5" value="${r.rating||0}" name="rating"><output>${r.rating||0}</output></div></label>`+
 area('review','Мой отзыв · по желанию|Review · optional',r.review)+linkField+
 `<label>${T('Обложка или постер|Cover or poster')}<input type="file" accept="image/jpeg,image/png,image/webp" id="cover"></label>`+
 (r.cover?check('clearCover','Убрать обложку|Remove cover',false):'')}
 case 'quote':return select('book','Книга|Book',r.book,options(books),false)+area('title','Цитата|Quote',r.title)+input('notes','Страница или глава|Page or chapter',r.notes);
 case 'progress':return day+(get(r.book)?.kind==='book'?bookFields(get(r.book),true):get(r.book)?.type==='series'?pair(num('pages','Просмотрено серий|Episodes watched',1,1),num('minutes','Минут за сеанс · 0 для расчёта по длине серии|Session minutes · 0 to use episode length',0))+ '<small>'+T('Длина серии, мин · |Episode length, min · ')+(get(r.book)?.episodeMinutes||'–')+'</small>':num('pages','Просмотрено минут|Minutes watched',10,1));
 }
}

async function imageData(file,size=560){
 if(!file||!file.size)return '';
 if(file.size>15e6)throw Error('image');
 const img=new Image(),url=URL.createObjectURL(file);
 try{img.src=url;await img.decode();const canvas=document.createElement('canvas'),s=Math.min(1,size/Math.max(img.width,img.height));canvas.width=img.width*s;canvas.height=img.height*s;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.84)}finally{URL.revokeObjectURL(url)}
}
function filmFields(type){
 const series=type==='series';
 for(const key of ['episodeFields','seasonFields']){
  const box=$('#'+key);box.hidden=!series;box.querySelector('input').disabled=!series;
 }
 for(const [name,seriesLabel,filmLabel] of [['pos','Просмотрено серий|Episodes watched','Просмотрено минут|Minutes watched'],['total','Всего серий|Total episodes','Длительность, мин|Runtime, min']]){
  const el=$('#edit').elements.namedItem(name);
  if(el)el.parentElement.firstChild.textContent=T(series?seriesLabel:filmLabel);
 }
}
function openForm(r){
 if(r.kind==='log')r=byProject(r);
 if(r.kind==='category'&&r.id&&legacyResearch(r))r={...r,balanceGroup:'science',talentArea:'science'};
 if(r.kind==='category'&&['work','science'].includes(r.id))r={...r,title:T(nav[r.id])};
 if(r.kind==='book')r={...r,pos:bookPosition(r)};
 if(r.kind==='book'&&r.originalDates&&!r.finished&&['heard','finished'].includes(r.status))r={...r,...originalDates(r.originalDates)};
 if(r.kind==='apple'){
  show('Apple Calendar',item(r.title,dstr(r.start)+' · '+hm(r.start)+' – '+hm(r.end))+'<p>'+T('Изменить время можно в Календаре Apple.|Edit the time in Apple Calendar.')+'</p>'+(r.allDay?'':btn('exception',r.work?'Исключить из работы|Exclude from Work':'Считать рабочим|Count in Work',r.id)+btn('scienceEvent',r.science?'Исключить из науки|Exclude from Research':'Отнести к науке|Count in Research',r.id)));return
 }
 const savedBook=r.kind==='progress'?JSON.stringify(get(r.book)):null;
 const openedPeriod=periodKey(r.cadence),exists=!!r.id,baseJSON=JSON.stringify(find(r.id)),k=r.kind;
 show(kinds[k]||({drivePrefs:'Google Drive',fitGoal:'Цель|Target'})[k],`<form id="edit">${fields(r)}<div class="line footer"><div>${exists&&!['prefs','healthlog','exercise','cups','limits','drivePrefs'].includes(k)?btn(k==='category'?'archive':'delete','Удалить|Delete',r.id,'danger'):''}</div><button class="primary">${T('Сохранить|Save')}</button></div><small role="alert"></small></form>`);
 const form=$('#edit');
 if(k==='log')logPreview(form,r);
 if(k==='note')form._prefsBefore=JSON.stringify(get('drivePrefs'));
 if(k==='healthlog')form.dataset.exercise=r.exercise;
 if(k==='book'||k==='progress')bindBookPreview(form,r);
 if(k==='quest'&&form.elements?.namedItem)syncQuestFields(form);
 if(k==='film'&&form.elements?.namedItem)filmFields(form.elements.namedItem('type').value);
 form.onsubmit=async e=>{
 e.preventDefault();
 const warn=s=>{form.querySelector('[role=alert]').textContent=T(s)};
 let o={...r,id:r.id||id(),updated:Date.now()},more=[];
 for(const el of form.elements)if(!el.disabled&&el.name&&(el.type!=='radio'||el.checked))o[el.name]=el.type==='checkbox'?el.checked:['range','number'].includes(el.type)?el.valueAsNumber:el.value.trim();
 if(k==='log'&&!o.title)o.title=label(find(o.cat));
 if(k==='publication'||k==='training'){
  if(k==='training'&&!Number.isFinite(o.hours))delete o.hours;
  const message=Portfolio.validate(o);if(message)return warn(message);
  if(!exists&&o.sourcePaper&&all('publication').some(p=>p.sourcePaper===o.sourcePaper))return warn('Публикация уже добавлена.|Publication already added.');
 }
 if('title'in o&&!o.title&&o.id!=='work')return warn('Введите название или текст.|Enter a title or text.');
 const absolute=(k==='book'||k==='progress')&&!!o.positionMode;
 if(k==='progress'&&savedBook!==JSON.stringify(get(r.book)))return warn('Позиция изменилась. Откройте книгу заново.|Position changed. Reopen this book.');
 if(absolute){
  const session=k==='progress',old=session?get(o.book):r;
  const {error,book,entry}=positionChange(old,session?old:withLength({...r,id:o.id,finished:o.finished},o),o,session);
  if(error)return warn(error);
  if(session){
   if(!entry)return warn('Эта позиция уже учтена.|This position is already recorded.');
   more.push({...book,updated:o.updated});o={...entry,id:o.id,updated:o.updated};
  }else{
   for(const key of [...positionInputs,'percent','furthest'])delete o[key];
   for(const key of ['status','total','audioTotal','pos','percent','furthest'])if(book[key]!=null)o[key]=book[key];
   if(entry)more.push({...entry,id:id(),updated:o.updated});
  }
 }
 if(!absolute&&['progress','book'].includes(k)){
  if(!Number.isFinite(o.percent))delete o.percent;
  else if(o.percent<0||o.percent>100)return warn('Укажите процент от 0 до 100.|Enter a percentage from 0 to 100.');
 }
 if(k==='book'&&!absolute){
  o.pos ||= 0;o.total ||= 0;o.audioTotal ||= 0;
  const previous=bookPercent(r)||0,complete=['finished','heard'].includes(o.status);
  if(complete&&(o.percent!=null||r.percent!=null))o.percent=100;
  const {total}=bookUnit(o);
  if(o.percent!=null){
   if(total)o.pos=atPercent(total,o.percent);
   if(o.percent>Math.max(previous,r.furthest||0)){
    const p={kind:'progress',book:o.id,id:id(),day:complete?o.finished||today:today,updated:o.updated,pages:0,minutes:0,percent:o.percent};
    more.push(asPercentSession(o,p,previous));
   }
   o.furthest=Math.max(previous,o.percent,r.furthest||0);
   if(o.percent>0&&o.status==='planned')o.status=o.format==='audio'?'listening':'reading';
  }else delete o.furthest;
  if(total&&o.pos>total)return warn('Прогресс превышает указанный объём.|Progress exceeds the total.');
 }
 if(k==='progress'&&get(o.book)?.kind==='book'){o.pages ||= 0;o.minutes ||= 0}
 if(k==='film'&&o.total>0&&o.pos>o.total)return warn('Прогресс превышает указанный объём.|Progress exceeds the total.');
 if(k==='prefs'&&o.from>=o.to)return warn('Проверьте рабочие часы.|Check working hours.');
 if(k==='log'||k==='event'){
  o.start=+new Date(o.start);o.end=+new Date(o.end);
  if(k==='event'&&o.eventFocus){o.work=o.eventFocus==='work';o.science=o.eventFocus==='science';delete o.eventFocus}
  if(k==='log'){
   if(!categories.some(c=>c.id===o.cat))return warn('Выберите категорию.|Choose a category.');
   if(records.some(l=>l.id!==o.id&&l.cat===o.cat&&l.start===o.start&&l.end===o.end))return warn('Такая сессия уже есть в журнале.|This session is already logged.');
   tagTrip(o,r);
  }
  if(!(o.end>o.start)||k==='log'&&o.end>Date.now())return warn('Конец должен быть позже начала. Журнал принимает только прошедшее время.|End must follow start. Logs can only be in the past.');
 }
 if(k==='category'){
  o.focusSchema=1;
  if(['work','science'].includes(r.id))o.balanceGroup=r.id;
  if(!Object.hasOwn(areaChoices,o.balanceGroup))return warn('Выберите сферу баланса.|Choose a balance area.');
  if(r.id==='work'||(catBase[r.id]&&o.title===T(catBase[r.id]))){delete o.title;o.label=catBase[r.id]}
 }
 if(k==='weight'){
 o.kg=Number(String(o.kg).replace(',','.'));
 if(!o.day||o.day>today||!Number.isFinite(o.kg)||o.kg<=0||o.kg>1000)return warn('Проверьте вес и дату. Будущие даты недоступны.|Check the weight and date. Future dates are unavailable.');
 fitDate=o.day;
 const key='weight_'+o.day;if(get(key)&&key!==r.id&&!confirm(T('Заменить запись за эту дату?|Replace entry for this date?')))return;
 if(r.id&&r.id!==key)more.push(remove(r));o.id=key
 }
 if(k==='quest'){
  if((o.cadence==='day'||o.cadence==='week')&&(date()!==today||r.cadence&&openedPeriod!==periodKey(r.cadence)))return warn('Начался новый период. Откройте квест заново.|New period. Reopen this quest.');
  if(!o.relic)o.relic='';
  if(r.id&&(r.cadence||'')!==(o.cadence||'')&&(routineDone(r).length||r.pos||questValue(r)>0))return warn('У квеста есть прогресс. Для другого типа создайте отдельный квест.|This quest has progress. Create a separate quest for a different type.');
  if(o.cadence==='day'||o.cadence==='week'){
   if(o.pos&&(o.begin>today||o.due&&o.due<today)&&o.pos!==routineValue(r))return warn('Дата вне периода квеста.|Today is outside the quest dates.');
   o.metric='manual';o.repeat=true;delete o.project;if(!(o.target>=1))o.target=1;
   const key=periodKey(o.cadence);o.pos=Math.min(Math.max(0,o.pos||0),o.target);o.posKey=key;
   o.log=routineDone(o).filter(x=>x!==key);if(o.pos>=o.target)o.log.push(key);
  }else if(o.cadence==='epic'){
   o.metric='manual';o.target=1;o.repeat=false;delete o.begin;delete o.due;o.pos=0;delete o.log;delete o.posKey;
   if(get(o.project)?.kind!=='project')return warn('Выберите проект для эпического квеста.|Choose a project for an epic quest.');
  }else{delete o.cadence;delete o.project;delete o.log;delete o.posKey}
  if(o.due&&o.due<o.begin)return warn('Срок раньше даты начала.|Due date precedes start.');
  if(!o.repeat&&o.metric==='manual'&&o.pos>o.target)return warn('Прогресс превышает цель.|Progress exceeds target.');
  if(page==='quests'){sub='journey';filter=''}
 }
 if(k==='task'){
  if(!(o.estimate>0)){delete o.estimate;delete o.chunk;delete o.credited}
  else if(!(o.chunk>0))delete o.chunk;
 }
 if(k==='task'&&'checklist' in o){
  const steps=makeSteps(r,o.checklist);delete o.checklist;
  if(o.status==='done'&&r.status!=='done'&&steps.some(s=>!s.done)){
   if(!confirm(T('Завершить все подзадачи?|Complete all subtasks?')))return;
   o.steps=steps.map(s=>s.done?s:{...s,done:true,day:today});
  }else if(steps.length){
   if(r.status==='done'&&o.status!=='done'&&steps.every(s=>s.done))steps[steps.length-1]={...steps.at(-1),done:false,day:''};
   o=withSteps(o,steps);
  }else o.steps=[];
 }
 if(k==='goal'){
  o.steps=makeSteps(r,o.checklist||'');delete o.checklist;
  if(o.steps.length){o.total=o.steps.length;o.pos=o.steps.filter(s=>s.done).length}
 }
 if(k==='note'){
  o.files=[...(r.files||[]).filter((_,i)=>!o['drop'+i]),...(form._files||[])];
  for(const [text,audio] of [[o.driveLink,false],[o.driveAudio,true]]){
   for(const url of (text||'').split(/\s+/).filter(Boolean)){
    const file=driveURL(url);
    if(!file)return warn('Вставьте ссылку на отдельный файл Google Диска. Для папки есть поле в настройках.|Paste a Google Drive file link. Set the folder separately in Settings.');
    if(!o.files.some(x=>driveURL(x.url)?.id===file.id))o.files.push({url:file.view,name:'',audio});
   }
  }
  if(form._folder&&driveURL(get('drivePrefs')?.folder,true)?.id!==form._folder&&form._prefsBefore===JSON.stringify(get('drivePrefs'))){
   more.push({...get('drivePrefs'),id:'drivePrefs',kind:'drivePrefs',folder:'https://drive.google.com/drive/folders/'+form._folder,updated:Date.now()});
  }
  delete o.driveAudio;
  delete o.driveLink;for(const k of Object.keys(o))if(/^drop\d+$/.test(k))delete o[k];
 }
 if(k==='drivePrefs'&&o.folder&&!driveURL(o.folder,true))return warn('Проверьте ссылку на папку Google Диска.|Check your Google Drive folder URL.');
 if(k==='drivePrefs'&&o.client&&!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(o.client))return warn('Проверьте Client ID|Check client ID');
 if(k==='fitGoal'||k==='exercise'&&r.id&&o.target!==r.target){
  const old=k==='fitGoal'?find(r.exercise):r,base=k==='fitGoal'?old:o;
  const day=k==='fitGoal'?o.day:today;
  const targets=[...(old.targets||[]).filter(t=>t.day!==day),{day,value:o.target}].sort((a,b)=>a.day.localeCompare(b.day));
  o={...base,initial:old.initial??old.target,targets,target:targets.at(-1).value};
 }
 if(k==='healthlog'&&o.day>today)return warn('Выберите сегодня или прошедшую дату.|Choose today or a past date.');
 if(k==='healthlog'&&r.exercise==='step'&&!Number.isInteger(o.value))return warn('Введите целое число шагов.|Enter a whole step count.');
 if(k==='healthlog'){fitDate=o.day;fitKey=o.exercise}if(k==='healthlog')o.id='h_'+o.exercise+'_'+o.day;
 if(k==='book'||k==='film'){
  if(k==='film'&&r.type&&r.type!==o.type&&all('progress').some(p=>p.book===r.id))return warn('Сначала удалите сеансы просмотра. У фильмов и сериалов разные единицы учёта.|Remove viewing sessions before changing type. Films and series use different units.');
  if(k==='film'&&o.genre!==r.genre)o.genre=[...filmGenres(o.genre).values()].join(', ');
  if(o.clearCover)o.cover='';
  try{o.cover=await imageData($('#cover').files[0])||o.cover||''}catch{return warn('Проверьте изображение, максимум 15 МБ.|Check image, maximum 15 MB.')}
  o.art=o.art??Math.floor(Math.random()*4)+(k==='film'?4:0);
  if(['finished','heard'].includes(o.status)){o.finished=o.finished||today;const total=k==='book'?bookUnit(o).total:o.total;if(total)o.pos=total}else o.finished='';
  if(['reading','listening','watching'].includes(o.status))o.began=o.began||today;
 }
 if(k==='progress'&&!absolute){
  if(!o.pages&&!o.minutes&&o.percent==null)return warn('Укажите объём.|Enter progress.');
  const media=get(o.book);
  if(!media)return warn('Карточка удалена.|Title no longer available.');
  if(media.kind==='film'){
   if(media.total>0&&(+media.pos||0)+o.pages>media.total&&media.status!=='finished')return warn('Проверьте оставшееся число серий или минут.|Check remaining episodes or minutes.');
   if(media.type==='series')o.season=media.season||1;
  }
  if(media.kind==='book'&&o.percent!=null){
   if(o.percent<bookPercent(media))return warn('Позиция меньше предыдущей. Для исправления откройте карточку книги.|This position is earlier than the previous one. Edit the book details to correct it.');
   if(!o.pages&&!o.minutes&&o.percent===(bookPercent(media)??0))return warn('Эта позиция уже учтена.|This position is already recorded.');
   o=asPercentSession(media,o);
  }
  more.push(advance(media,o));
 }
 if(k==='project'){
  const tid='due_'+o.id,old=get(tid);
  if(o.due!==r.due)delete o.skipDue;
  if(o.due&&!o.skipDue)more.push(...updateTask({kind:'task',begin:today,buffer:1,status:'open',...old,id:tid,title:o.title,project:o.id,due:o.due,...(['published','defended','complete'].includes(o.stage)&&!old?.steps?.some(s=>!s.done)?{status:'done'}:{})}));
  else if(old)more.push(...stopTask(tid),remove(old));
 }
 if(exists&&baseJSON!==JSON.stringify(find(r.id)))return warn('Запись изменилась на другом устройстве. Откройте её заново.|Record changed on another device. Reopen it.');
 if(k==='task'&&o.status==='doing'&&!allowTaskStart(o))return;
 if(k==='task'&&!o.steps?.length&&o.estimate>0&&o.spent>=o.estimate&&o.status!=='done'&&r.status!=='done')o.status='done';
 if(k==='task'&&o.steps?.some(s=>!s.done)&&o.estimate>0&&o.spent>=o.estimate&&o.status!=='done')toast('Остались подзадачи. Увеличьте оценку времени для планирования.|Subtasks remain. Increase estimated time to schedule them.');
 if(k==='task'&&o.due&&o.status!=='done'&&plan([o],agenda,preferences).warnings[o.id])toast('До срока мало времени. Проверьте раздел «Требуют решения».|Time is short. Check At risk.');
 if(page==='portfolio'&&!exists&&Object.hasOwn(Portfolio.groups,k)){portfolioSpan='all';filter='';search=''}
 modal.close();change(...more,...(k==='task'?updateTask(o):[o]));
 };
}
function advance(r,p){
 const result={...r,updated:Date.now()};
 if(r.status==='planned'){
  result.status=r.kind==='film'?'watching':r.format==='audio'||p.minutes&&!p.pages?'listening':'reading';
  result.began=r.began||p.day;
 }
 if(r.kind==='film'){
  result.pos=(+r.pos||0)+(+p.pages||0);
  if(r.total)result.pos=Math.min(r.total,result.pos);
  return result;
 }
 const {key,total}=bookUnit(result),n=+p[key]||0;
 result.pos=bookPosition(r)+n;
 if(total)result.pos=Math.min(total,result.pos);
 if(Number.isFinite(p.percent)){
  result.percent=p.percent;
  if(total)result.pos=atPercent(total,p.percent);
 }else if(r.percent!=null&&total&&n)result.percent=Math.min(100,+(result.pos*100/total).toFixed(2));
 if(result.percent!=null)result.furthest=Math.max(result.percent,r.furthest||0);
 return result;
}
function download(name,data){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function loadBackup(file){
 if(!file)return;
 try{
 const obj=JSON.parse(await file.text());let list=[];
 if(obj.app==='ExLibris_Olto'){
 for(const b of obj.books){
  const audio=b.formats?.audio&&!b.formats?.paper&&!b.formats?.epub;
  const book=id(),sessions=b.sessions||[],title=String(b.title);
  if(books.some(r=>r.title===title&&r.author===b.author))continue;
  const pos=sessions.reduce((sum,s)=>sum+(Number(audio?s.minutes:s.pages)||0),0);
  let img='';if(/^data:image\/(jpeg|png|webp);base64,/.test(b.coverDataUrl)&&b.coverDataUrl.length<650000)img=b.coverDataUrl;
  const status=audio&&b.status==='finished'?'heard':audio&&b.status==='reading'?'listening':bookStates[b.status]?b.status:'planned';
  list.push({kind:'book',id:book,author:b.author||'',title,language:b.language||'',series:b.series||'',tags:(b.tags||[]).join(', '),review:b.review||'',format:audio?'audio':b.formats?.audio?'both':b.formats?.epub?'epub':'paper',status,rating:Number(b.rating)||0,cover:img,link:b.cloudUrl||b.storeUrl||'',total:Number(audio?b.audioMinutes:b.pages)||0,pos,originalDates:b.dates||'',audioTotal:audio?0:Number(b.audioMinutes)||0,...originalDates(b.dates),updated:Date.now()});
  for(const s of sessions)list.push({kind:'progress',id:id(),day:s.date||today,book,minutes:Number(s.minutes)||0,pages:Number(s.pages)||0});
  for(const q of b.quotes||[])list.push({kind:'quote',id:id(),book,title:q.text||'',notes:q.location||''});
 }
 }else if(obj.app==='Dayline1'&&Array.isArray(obj.items)){
 list=obj.items.filter(r=>(Object.hasOwn(kinds,r.kind)||r.kind==='stableLegacy'&&r.id==='stableLegacy'||r.kind==='gear'&&r.id==='gear'||r.kind==='wallet'&&r.id==='wallet'||r.kind==='talents'&&r.id==='talents')&&typeof r.id==='string'&&!r.id.startsWith('active_')&&!['vault','active','portrait','silverPortrait','characterPortrait','drivePrefs'].includes(r.id)&&/^[a-zA-Z0-9_-]{1,140}$/.test(r.id)&&!get(r.id));
 const numeric=['estimate','spent','chunk','buffer','target','step','pos','total','pages','minutes','value','start','end','rating','season','art','filmTarget','bookTarget','episodeMinutes','reward'];
 for(const r of list){
  if(numeric.some(k=>r[k]!==undefined&&!Number.isFinite(r[k])))throw Error('number');
  if(['day','due','begin','began','finished'].some(k=>r[k]&&!/^\d{4}-\d{2}-\d{2}$/.test(r[k])))throw Error('date');
  if(['title','author','name','notes','link','language','label','project','book','exercise'].some(k=>r[k]!=null&&typeof r[k]!=='string'))throw Error('field');
  if(Object.hasOwn(Portfolio.groups,r.kind)&&Portfolio.validate(r))throw Error('portfolio');
  if(r.kind==='task'&&r.status==='doing')r.status='open';
  delete r.remove;
 }
 }else throw Error();
 if(!list.length)return toast('Нет новых записей|No new records');
 if(!confirm(T('Добавить записей из вашего файла? Существующие записи сохранятся. |Add records from your file? Existing records will remain. ')+list.length))return;
 if(demo)change(...list);else {
 while(list.length){let size=0,batch=[];while(list.length&&batch.length<300&&size<5e6){let o=list.shift();size+=new Blob([JSON.stringify(o)]).size;batch.push(o)}await Cloud.save(batch)}
 }
 toast('Импорт завершён|Import complete');
 }catch{toast('Ошибка импорта. Проверьте JSON и соединение.|Import failed. Check JSON and connection.')}
}
const demoGenres=['Детектив, Драма|Mystery, Drama','Фантастика, Драма|Sci-fi, Drama','Фэнтези, Мистика|Fantasy, Mystery','Комедия|Comedy'];
function seed(){
 const d=date(),dayStart=at(d,'09:00'),clockStart=Math.floor(Date.now()/min)*min;
 rows=[{id:'prefs',kind:'prefs',name:'Olto'},{id:'study',kind:'project',title:T('Цифровая дидактика|Digital didactics'),type:'thesis',stage:'draft',notes:T('Глава 2 · Цифровая эргономика|Chapter 2 · Digital ergonomics')},
 {id:'qPython',kind:'quest',metric:'python',title:T('Руны программирования|Programming runes'),begin:d,due:shift(d,7),target:120,reward:50,relic:'13',pos:0},
 {id:'qLecture',kind:'quest',metric:'manual',title:T('Три главы пособия|Three textbook chapters'),begin:d,target:3,reward:100,relic:'8',pos:1},
 {id:'course1',kind:'project',type:'course',title:T('Цифровые инструменты преподавателя|Digital teaching tools'),stage:'active',notes:T('Курс для магистрантов|Master’s course')},
 {id:'courseTask',kind:'task',title:T('Подготовить первую лекцию|Prepare the first lecture'),project:'course1',status:'open',estimate:90,spent:0,chunk:45,begin:d,due:shift(d,12),steps:[{title:T('Собрать источники|Collect sources'),done:true,day:d},{title:T('Подобрать примеры|Select examples'),done:false},{title:T('Записать видео|Record the video'),done:false}]},
 {id:'paper',kind:'project',title:T('Паттерны цифрового поведения|Digital behaviour patterns'),type:'paper',stage:'revision'},
 ...[T('Проверить 24 эссе|Review 24 essays'),T('Уточнить критерии анализа|Refine the criteria'),T('Ответить рецензенту|Reply to reviewer')].map((title,i)=>({kind:'task',id:'t'+i,title,project:['','study','paper'][i],estimate:[180,90,120][i],chunk:60,spent:0,begin:d,due:shift(d,6+i),status:'open',buffer:1,star:i===0})),
 ...[T('Практическая фонетика|Practical phonetics'),T('Консультация|Office hours'),'English Reading Club'].map((title,i)=>({kind:'event',id:'event'+i,work:i<2,title,start:dayStart+[30,240,540][i]*min,end:dayStart+[120,300,600][i]*min})),
 ...['step','plank','stretch'].flatMap((exercise,i)=>seq(7).map(j=>({kind:'healthlog',exercise,day:shift(d,-j),id:'h_'+exercise+'_'+shift(d,-j),value:[4200,40,5][i]+(i===0?j*340:0)}))),
 ...['Jane Eyre','Emma','The Waves','The Secret Garden','Sherlock','Arrival','Supernatural','Midnight in Paris'].map((title,i)=>({kind:i<4?'book':'film',id:'media'+i,art:i,title,genre:i<4?T('Классика|Classics'):T(demoGenres[i-4]),episodeMinutes:i===4?90:i===6?42:0,language:'EN',author:['Charlotte Brontë','Jane Austen','Virginia Woolf','Frances Hodgson Burnett','Paul McGuigan','Denis Villeneuve','Kim Manners','Woody Allen'][i]||'',status:['reading','listening','heard','finished','watching','finished','finished','planned'][i],format:i<4?i===1||i===2?'audio':'paper':'',type:i<4?'':i===4||i===6?'series':'film',season:1,pos:[210,180,490,325,2,116,22,0][i],total:[500,720,490,325,3,116,22,94][i],rating:[0,0,4.5,5,4.5,4,5,0][i],finished:[2,3,6].includes(i)?d:i===5?shift(d,-Math.min(3,+d.slice(-2)-1)):'',updated:now-i})),
 ...seq(2).map(i=>({id:'watched'+i,kind:'progress',book:'media4',season:1,day:shift(d,-i),pages:1,minutes:0})),
 ...seq(11).map(i=>({id:'series'+i,kind:'progress',book:'media6',season:1,day:shift(d,-i),pages:2,minutes:0})),
 ...['python','languages','rest','reading','sport'].map((cat,i)=>({kind:'log',id:'timeDemo'+i,cat,title:T(catBase[cat]),start:clockStart-(150+i*85)*min,end:clockStart-(150+i*85-[30,40,50,45,20][i])*min})),
 ...seq(9).map(i=>({id:'entry'+i,kind:'progress',book:i%2?'media0':'media1',day:shift(d,-i),pages:i%2?25:0,minutes:i%2?0:30})),
 ...['The Fellowship of the Ring','Fourth Wing','The Way of Kings'].map((title,i)=>({kind:'book',id:'shelf'+i,title,author:['J. R. R. Tolkien','Rebecca Yarros','Brandon Sanderson'][i],status:'planned',format:'paper',language:'EN',tags:'Fantasy',art:[3,0,2][i],pos:0,total:0,updated:now-50-i})),
 {kind:'goal',id:'goal1',title:T('Курс по цифровой дидактике|Digital didactics course'),pos:1,total:3,steps:[{title:T('Составить программу|Write syllabus'),done:true,day:d},{title:T('Записать видео|Record videos')},{title:T('Подготовить задания|Create tasks')}]},
 {kind:'quote',id:'q1',book:'media0',title:'I am no bird; and no net ensnares me.',notes:'Jane Eyre'},
 {kind:'log',id:'sample',title:T('Работа над главой|Chapter draft'),project:'study',cat:'work',start:clockStart-90*min,end:clockStart-45*min}];
}
let focusEnd=0;
function focusView(){
 const active=timers.find(t=>t.cat==='science');
 const research=get('science')?.archived?'':row(item(T(nav.science),active?.title||T('Статьи и диссертация|Papers and theses')),btn('focusScience',active?'Стоп|Stop':'Начать|Start',active?.id||'','small'));
 show('Фокус|Focus',`<h1 id="focusTime">${clock(Math.max(0,focusEnd-Date.now()))}</h1><div class="actions">${[25,50,0].map(n=>btn('count',n?n+T(' мин| min'):'Сброс|Reset',String(n))).join('')}</div><p>${T('Обратный отсчёт подаёт сигнал в открытой вкладке. Для статистики включите таймер задачи или «Науку» и остановите его после занятия.|The countdown alerts you in this tab. For statistics, start a task or Research and stop it after the session.')}</p>`+research);
}

// Date ranges and reading statistics. A dated session always wins over a book total.
let period='month',anchor='',fitDate='',fitSpan='week',fitMetric='value',fitKey='plank',drinkDay='';
const periods={day:'День|Day',week:'Неделя|Week',month:'Месяц|Month',year:'Год|Year',all:'Всё время|All time'};
// Browse local calendar dates. Health has its own date because it also dates new entries.
let dailyDate='';
const selectedDay=()=>dailyDate||today;
const reportDate=()=>period==='day'?selectedDay():anchor||today;
function selectReportDay(value,health=false){
 const current=health?fitDate||today:selectedDay();
 const d=value==='today'?today:value==='prev'?shift(current,-1):value==='next'?shift(current,1):value;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d<'1000-01-01'||d>today||date(at(d,'12:00'))!==d)return;
 if(health)fitDate=d===today?'':d;
 else dailyDate=d===today?'':d;
}
function dayPicker(health=false){
 const d=health?fitDate||today:selectedDay();
 const action=health?'healthDate':'reportDate';
 const button=(key,label,glyph,disabled)=>`<button type="button" data-a="${action}" data-id="${key}" aria-label="${T(label)}" title="${T(label)}" ${disabled?'disabled':''}>${glyph?icon(glyph):T(label)}</button>`;
 return `<div class="dayPicker" role="group" aria-label="${T('Дата отчёта|Report date')}">
 ${button('prev','Предыдущий день|Previous day','back',d==='1000-01-01')}
 <input type="date" ${health?'name="healthDate"':'name="statsDate"'} data-date-action="${action}" aria-label="${T('Выбрать дату|Choose date')}" value="${d}" min="1000-01-01" max="${today}">
 ${button('next','Следующий день|Next day','next',d>=today)}
 ${button('today',nav.today,'',d===today)}</div>`;
}
function periodControls(years){
 const d=reportDate();
 let picker='';
 if(period==='day')picker=dayPicker();
 if(period==='week')picker=input('statsDate','День недели|Day in week',d,'date');
 if(period==='month')picker=input('statsDate','Месяц|Month',d.slice(0,7),'month');
 if(period==='year'){
  const choices=[...new Set([d,today,...years,...seq(8).map(i=>String(+today.slice(0,4)-i))].filter(Boolean).map(d=>d.slice(0,4)))].sort().reverse();
  picker=select('statsYear','Год|Year',d.slice(0,4),Object.fromEntries(choices.map(y=>[y,y])));
 }
 return '<div class="line page">'+tabs(periods,period,'period')+picker+'</div>';
}
function spanControls(choices,span,action){
 const controls=tabs(choices,span,action);
 return span==='day'?'<div class="line page dayControls">'+controls+dayPicker()+'</div>':controls;
}
function trackedRange(){
 const d=range==='day'?selectedDay():today;
 const from=at(bounds(d,range)[0]);
 const to=range==='day'?Math.min(now,at(shift(d,1))):now;
 return {from,to};
}
function timeRow(l,from,to){
 const start=Math.max(from,l.start),end=Math.min(l.end,to);
 const finish=end===at(shift(date(start),1))?'24:00':(date(start)===date(end)?'':dstr(end)+' · ')+hm(end);
 const meta=(l.approximate?'≈ ':'')+dstr(start)+' · '+hm(start)+' – '+finish+' · '+label(find(l.cat));
 const name=l.cat==='python'&&l.title==='Python'?T(catBase.python):l.title||label(find(l.cat));
 const control=l.kind==='timer'?(to===now?stopButton(l):''):edit(l);
 return row(item(name,meta),dur(end-start)+control);
}
function bounds(d,p){
 const y=+d.slice(0,4),m=+d.slice(5,7);
 if(p==='day')return [d,d];
 if(p==='week')return [monday(d),shift(monday(d),6)];
 if(p==='month')return [d.slice(0,7)+'-01',date(new Date(y,m,0,12))];
 if(p==='year')return [y+'-01-01',y+'-12-31'];
 return ['0001-01-01','9999-12-31'];
}
const avg=a=>a.length?a.reduce((n,x)=>n+x,0)/a.length:0;
const sum=(a,k)=>a.reduce((n,r)=>n+(Number(r[k])||0),0);
function originalDates(raw){
 const dates=(String(raw||'').match(/\d{2}\.\d{2}\.\d{4}|\d{4}-\d\d-\d\d/g)||[]).map(d=>d.includes('.')?d.split('.').reverse().join('-'):d).filter(d=>Number.isFinite(at(d))&&date(at(d))===d);
 return {began:dates[0]||'',finished:dates.at(-1)||''};
}
function endOfBook(b){return b.finished||originalDates(b.originalDates).finished}
function bookSize(b){return b.format==='audio'?(+b.total||0)*.5:(+b.total||0)+(+b.audioTotal||0)*.5}
function readingReport(){
 const [first,last]=bounds(reportDate(),period),within=d=>d&&d>=first&&d<=last;
 const history=readingSessions();
 const done=books.filter(b=>['finished','heard'].includes(b.status)&&(period==='all'||within(endOfBook(b)))).map(b=>({...b,finished:endOfBook(b)})).sort((a,b)=>a.finished.localeCompare(b.finished)||a.updated-b.updated);
 const entries=history.filter(p=>within(p.day));
 const points=[...entries];
 for(const b of done){
  if(history.some(p=>p.book===b.id&&(p.previousPosition||Number.isFinite(p.percent))))continue;
  const audio=b.status==='heard'||b.format==='audio',n=Number(bookUnit(b).total||b.pos||0);
  const k=audio?'minutes':'pages';
  if(!audio&&b.audioTotal&&!history.some(p=>p.book===b.id&&p.minutes>0))points.push({book:b.id,day:b.finished,minutes:b.audioTotal});
  if(n&&!history.some(p=>p.book===b.id&&p[k]>0))points.push({book:b.id,day:b.finished,[k]:n});
 }
 const buckets=new Map();
 function bucket(day){
  const key=day.slice(0,period==='year'?7:period==='all'?4:10);
  if(!buckets.has(key))buckets.set(key,{label:period==='year'?dstr(day,{month:'short'}):period==='all'?key:period==='week'?dstr(day,{weekday:'short'}):String(+day.slice(-2)),pages:0,minutes:0});
  return buckets.get(key);
 }
 if(period!=='all')for(let d=first;d<=last;d=shift(d,1))bucket(d);
 for(const p of points){if(!p.day)continue;const b=bucket(p.day);b.pages+=+p.pages||0;b.minutes+=+p.minutes||0}
 const ratings=done.map(b=>+b.rating).filter(n=>n>0);
 const score=ratings.length?avg(ratings).toFixed(2):'–';
 const genre=new Map(),authors=new Map(),mix=[0,0,0],count=(map,key)=>{if(key)map.set(key,(map.get(key)||0)+1)};
 for(const b of done){
  count(authors,b.author?.trim());for(const g of new Set((b.genre||b.tags||'').split(/[,;#]/).map(g=>g.trim())))count(genre,g);
  mix[b.format==='both'?2:b.format==='audio'||b.status==='heard'?0:1]++;
 }
 const top=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,6);
 const lengths=done.filter(b=>b.total>0).sort((a,b)=>bookSize(a)-bookSize(b));
 const heading=period==='all'?T(periods.all):period==='day'?dstr(first,{day:'numeric',month:'long',year:'numeric'}):period==='week'?dstr(first)+' – '+dstr(last,{day:'numeric',month:'short',year:'numeric'}):period==='month'?dstr(first,{month:'long',year:'numeric'}):first.slice(0,4);
 const minutes=sum(points,'minutes');
 return {done,entries,heading,first,last,genre:top(genre),authors:top(authors),mix,bins:[...buckets].sort(([a],[b])=>a.localeCompare(b)).map(x=>x[1]),
 kpis:[['Книг|Books',done.length,'за период|completed'],['Страниц|Pages',sum(points,'pages'),'Бумага и EPUB|Print and EPUB'],['Аудио|Audio',dur(minutes*min),'Прослушано|Listened'],['Средний балл|Average',score,'из 5|out of 5']],
 milestones:[['Первая|First',done[0]],['Последняя|Last',done.at(-1)],['Самая длинная|Longest',lengths.at(-1)],['Самая короткая|Shortest',lengths[0]]]};
}
function chart(points,series,weight=false){
 if(!points.length)return empty('Нет записей за период|No entries in this period');
 const vals=series.flatMap(([k])=>points.map(p=>p[k])).filter(Number.isFinite);
 if(!vals.length)return empty('Нет записей за период|No entries in this period');
 let lo=Math.min(0,...vals),hi=Math.max(1,...vals);if(hi>20)hi=Math.ceil(hi/4)*4;if(series[0][1]==='Вес, кг|Weight, kg'){lo=Math.max(0,Math.floor(Math.min(...vals))-1);hi=Math.ceil(Math.max(...vals))+1}
 const y=v=>207-(v-lo)*180/(hi-lo),x=i=>points.length===1?413:56+715*i/(points.length-1);
 const lines=series.map(([k,label,col])=>{
 let prev=null,segments='',dots='';
 points.forEach((v,i)=>{
  if(!Number.isFinite(v[k]))return;
  const a=x(i),b=y(v[k]),labelText='<title>'+esc(v.day||v.label)+' · '+esc(T(label))+' · '+v[k]+'</title>';
  if(prev){
   const mid=(prev.x+a)/2,up=weight&&b<prev.y;
   segments+='<path d="M'+prev.x+','+prev.y+' C'+mid+','+prev.y+' '+mid+','+b+' '+a+','+b+'" stroke="'+col+'" stroke-width="1.75" '+(up?'stroke-dasharray="5 5" ':'')+'fill="none"/>';
  }
  prev={x:a,y:b};
  if(weight&&i===points.length-1){
   const star=seq(10).map(j=>{const angle=j*Math.PI/5,r=j%2?5:12;return [a+r*Math.sin(angle),b-r*Math.cos(angle)].join(',')});
   dots+='<g class="starAura" transform="translate('+a+' '+b+')" aria-hidden="true"><circle r="16" fill="#ffbf3e" opacity=".3"/><path fill="#ffe781" d="M0 -23 L3 -3 23 0 3 3 0 23 -3 3 -23 0 -3 -3 Z"/></g><polygon class="lastWeight" points="'+star.join(' ')+'" fill="#dca340" stroke="#92581a" stroke-width=".8" stroke-linejoin="round">'+labelText+'</polygon>';
  }else if(points.length<100) dots+='<circle cx="'+a+'" cy="'+b+'" r="'+(points.length>35?1.7:3.1)+'" fill="'+col+'">'+labelText+'</circle>';
 });
 return segments+dots;
 }).join('');
 return `<div class="plot"><svg viewBox="0 0 806 248" role="img" aria-label="${esc(series.map(s=>T(s[1])).join(', '))}">${seq(5).map(i=>`<path d="M56 ${27+45*i}H771" stroke="currentColor" opacity=".14"/><text x="46" y="${32+45*i}" text-anchor="end">${+(hi-(hi-lo)*i/4).toFixed(2)}</text>`).join('')}${points.map((p,i)=>i%Math.ceil(points.length/12)?'':`<text x="${x(i)}" y="234" text-anchor="middle">${esc(p.label)}</text>`).join('')}${lines}</svg></div><div class="actions center">${series.map(([,v,c])=>`<small><i style="color:${c}">━●━</i> ${esc(T(v))}</small>`).join('')}</div>`;
}
const readSeries=[['pages','Прочитано страниц|Pages read','#278766'],['minutes','Прослушано минут|Minutes listened','#df9c0a']];
// Viewing sessions keep their own date, season and optional exact duration.
// Older entries store movie minutes or episode counts in "pages".
const filmScopes={all:'Все|All',film:'Фильмы|Films',series:'Сериалы|Series'};
let filmScope='all',filmGraph='auto';
const filmLines={
 time:[['filmMin','Фильмы, мин|Films, min','#278766'],['showMin','Сериалы, мин|Series, min','#df9c0a']],
 count:[['movies','Фильмов завершено|Films finished','#278766'],['episodes','Серий просмотрено|Episodes watched','#df9c0a']]
};
function filmReport(){
 const [first,last]=bounds(reportDate(),period);
 const within=d=>d&&d>=first&&d<=last;
 const titles=films.filter(f=>filmScope==='all'||f.type===filmScope);
 const byId=new Map(titles.map(f=>[f.id,f]));
 const sessions=all('progress').filter(p=>byId.has(p.book)&&p.day&&p.pages>0);
 const logged=new Set(sessions.map(p=>p.book));
 const entries=[],bins=new Map(),seen=new Map(),done=[];
 function bucket(day){
  const key=day.slice(0,period==='year'?7:period==='all'?4:10);
  if(!bins.has(key))bins.set(key,{label:period==='year'?dstr(day,{month:'short'}):period==='all'?key:period==='week'?dstr(day,{weekday:'short'}):String(+day.slice(-2)),filmMin:0,showMin:0,movies:0,episodes:0});
  return bins.get(key);
 }
 if(period!=='all')for(let d=first;d<=last;d=shift(d,1))bucket(d);
 function add(f,day,count,session,finished){
  if(!seen.has(f.id))seen.set(f.id,{...f,firstDay:day,lastDay:day,episodes:0,minutes:0});
  const item=seen.get(f.id),series=f.type==='series',episodes=series?count:0;
  const minutes=series?(+session?.minutes||episodes*(+f.episodeMinutes||0)):count;
  item.episodes+=episodes;item.minutes+=minutes;
  if(day<item.firstDay)item.firstDay=day;
  if(day>item.lastDay)item.lastDay=day;
  if(day){
   const b=bucket(day);b.episodes+=episodes;b[series?'showMin':'filmMin']+=minutes;
   if(finished&&!series)b.movies++;
  }
  if(session||count||!logged.has(f.id))entries.push({id:session?.id,book:f.id,day,episodes,minutes,season:session?.season||f.season||1,series});
 }
 for(const p of sessions)if(within(p.day))add(byId.get(p.book),p.day,+p.pages,p,false);
 for(const f of titles){
  if(f.status!=='finished'||!(period==='all'||within(f.finished)))continue;
  done.push(f);
  // Never count an entire running time or season again on completion.
  add(f,f.finished||'',logged.has(f.id)?0:+(f.total||f.pos||0),null,true);
 }
 const wall=[...seen.values()].sort((a,b)=>a.firstDay.localeCompare(b.firstDay)||(a.updated||0)-(b.updated||0));
 const latest=[...wall].sort((a,b)=>a.lastDay.localeCompare(b.lastDay)).at(-1);
 const ratings=wall.map(f=>+f.rating).filter(n=>n>0);
 const genre=new Map(),genreLabels=new Map(),authors=new Map(),mix=[0,0];
 const count=(m,v)=>{if(v)m.set(v,1+(m.get(v)||0))};
 for(const f of wall){
  count(authors,f.author?.trim());
  for(const [key,name] of filmGenres(f.genre||f.tags)){
   if(!genreLabels.has(key))genreLabels.set(key,name);
   count(genre,genreLabels.get(key));
  }
  mix[f.type==='series'?1:0]++;
 }
 const top=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,6);
 const minutes=sum(wall,'minutes'),episodes=sum(wall,'episodes');
 const watchDays=new Set(entries.map(e=>e.day).filter(Boolean)).size;
 const finishedFilms=done.filter(f=>f.type!=='series').length;
 const completion=filmScope==='all'?T('Фильмы |Films ')+finishedFilms+T(' · сериалы | · series ')+(done.length-finishedFilms):T(filmScopes[filmScope]);
 const missing=entries.some(e=>!e.minutes);
 const lengths=wall.filter(f=>f.minutes>0).sort((a,b)=>a.minutes-b.minutes);
 const favourite=wall.filter(f=>f.rating>0).sort((a,b)=>b.rating-a.rating)[0];
 const header=period==='all'?T(periods.all):period==='day'?dstr(first,{day:'numeric',month:'long',year:'numeric'}):period==='week'?dstr(first)+' – '+dstr(last,{day:'numeric',month:'short',year:'numeric'}):period==='month'?dstr(first,{month:'long',year:'numeric'}):first.slice(0,4);
 const heading=filmScope==='all'?header:T(filmScopes[filmScope])+' · '+header;
 const graph=filmGraph==='auto'?(missing||!minutes?'count':'time'):filmGraph;
 const lines=filmLines[graph].filter((_,i)=>filmScope==='all'||i===(filmScope==='film'?0:1));
 return {first,last,heading,done,wall,entries,mix,genre:top(genre),authors:top(authors),missing,graph,lines,
  bins:[...bins].sort(([a],[b])=>a.localeCompare(b)).map(x=>x[1]),
  kpis:[['Завершено|Completed',done.length,completion],
  filmScope==='film'?['Дней с кино|Days with films',watchDays,T('Фильмов за период · |Films watched · ')+mix[0]]:['Серий|Episodes',episodes,T('Сериалов за период · |Series watched · ')+mix[1]],
  ['Часов просмотра|Hours watched',minutes||!missing?(minutes/60).toFixed(2):'–',missing?T('Известно минут · |Known minutes · ')+minutes:minutes+T(' мин| min')],
  ['Средний балл|Average rating',ratings.length?avg(ratings).toFixed(2):'–','из 5|out of 5']],
  milestones:[['Первый просмотр|First watch',wall[0]],['Последний просмотр|Last watch',latest],['Больше всего времени|Most time',lengths.at(-1)],['Лучшая оценка|Highest rating',favourite]]};
}
function viewingHistory(r){
 return card(title('История просмотров|Viewing history')+(r.entries.sort((a,b)=>b.day.localeCompare(a.day)).map(e=>{
  const details=[e.series?T('Сезон |Season ')+e.season+' · '+e.episodes+T(' сер.| ep.'):'',e.minutes?dur(e.minutes*min):'',!e.id?T('Из карточки|From details'):''].filter(Boolean).join(' · ');
  return row(item(get(e.book)?.title,dstr(e.day,{day:'numeric',month:'short',year:'numeric'})),esc(details)+(e.id?btn('delete','×',e.id,'small','','Удалить запись|Delete entry'):edit(get(e.book))));
 }).join('')||empty('Нет просмотров за период|No viewing history this period')));
}
function readingDays(entries){
 const groups=new Map();
 for(const p of entries){
  if(!groups.has(p.day))groups.set(p.day,new Map());
  const day=groups.get(p.day);
  if(!day.has(p.book))day.set(p.book,{pages:0,minutes:0,percent:0});
  const count=day.get(p.book);
  count.pages+=p.pages||0;count.minutes+=p.minutes||0;
  if(p.percent!=null&&!p.pages&&!p.minutes)count.percent+=Math.max(0,p.percent-(p.fromPercent||0));
 }
 if(!groups.size)return '';
 return card(title('По дням|Daily reading')+[...groups].sort(([a],[b])=>b.localeCompare(a)).map(([d,items])=>
  '<strong>'+dstr(d,{year:'numeric',month:'short',day:'numeric'})+'</strong>'+[...items].map(([id,n])=>row(esc(get(id)?.title),
  chip([n.pages?n.pages+T(' стр.| pp.'):null,n.minutes?dur(n.minutes*min):null,n.percent?+n.percent.toFixed(2)+T(' п. п.| pp'):null].filter(Boolean).join(' · ')||'–'))).join('')).join(''));
}
function statistics(){
 const cinema=page==='cinema',r=cinema?filmReport():readingReport();
 const wall=cinema?r.wall:r.done;
 const years=cinema?films.map(f=>f.finished):books.map(endOfBook);
 const intro=cinema?T('КИНО И СЕРИАЛЫ|FILM & TV'):'EX LIBRIS';
 const emptyWall=cinema?'Нет просмотров за период|No titles watched':'Нет завершённых книг|No completed books';
 const graph=cinema?title('Активность просмотров|Viewing activity',tabs({time:'Минуты|Minutes',count:filmScope==='series'?'Серии|Episodes':filmScope==='film'?'Фильмы|Films':'Фильмы и серии|Films & episodes'},r.graph,'filmGraph'))+chart(r.bins,r.lines):title('Активность · страницы и минуты аудио|Activity · pages and audio minutes')+chart(r.bins,readSeries);
 const note=cinema?T('Постеры и оценки учитывают все просмотры за период, включая начатые сериалы. Без записей о просмотрах весь объём учитывается в день завершения.|Posters and ratings include all titles watched, even ongoing series. Without logged sessions, the full runtime or episode count goes to the completion date.'):'';
 const missing=cinema&&r.missing?'<p>'+T('Время учтено частично. Укажите длительность фильма или серии в карточке, чтобы дополнить расчёт.|Some durations are missing. Add a film or episode duration in the title details to complete the calculation.')+'</p>':'';
 const formats=cinema?['Фильмы|Films','Сериалы|Series']:['Аудио|Audio','EPUB / Бумага|EPUB / Print','Аудио + текст|Audio + text'];
 if(period==='year')years.push(...all('progress').filter(p=>get(p.book)?.kind===(cinema?'film':'book')).map(p=>p.day));
 const total=wall.length||1,p1=100*r.mix[0]/total,p2=100*(r.mix[0]+r.mix[1])/total;
 return card(`${periodControls(years)}${cinema?tabs(filmScopes,filmScope,'filmScope'):''}`)+
 `<div class="report"><div class="banner line"><div><small>${intro} · ${esc(preferences.name||'Dayline')}</small><h2>${T('Статистика|Statistics')} · ${esc(r.heading)}</h2></div><div class="actions">${btn('png','Карточка итогов (PNG)|Summary (PNG)','summary','gold') }${btn('png',cinema?'Стена постеров (PNG)|Poster wall (PNG)':'Книжная стена (PNG)|Book wall (PNG)','wall','glass')}</div></div>
 <div class="reportBody"><div class="numbers">${r.kpis.map(([k,n,s])=>`<div><strong>${T(k)}</strong><b>${n}</b><small>${T(s)}</small></div>`).join('')}</div>
 <div class="paper">${graph}${missing}</div>
 ${title(cinema?'Главные просмотры периода|Viewing highlights':'Книги-вехи периода|Milestones')}<div class="numbers">${r.milestones.map(([s,b])=>`<div>${b?cover(b):'–'}<strong>${T(s)}</strong><small>${esc(b?.title||'')}</small></div>`).join('')}</div>
 ${pair(card(title('Топ жанров|Top genres')+r.genre.map(([k,v])=>row(esc(k),v)+bar(v,r.genre[0][1])).join('')),card(title(cinema?'Топ режиссёров|Top directors':'Топ авторов|Top authors')+r.authors.map(([v,n])=>chip(v+' ('+n+')')).join('')+title(cinema?'Фильмы и сериалы|Films and series':'Соотношение форматов|Format mix')+`<div class="media"><div class="pie" style="background:${wall.length?cinema?`conic-gradient(#1d4269 0 ${p1}%,#238667 ${p1}% 100%)`:`conic-gradient(#101b30 0 ${p1}%,#1d4269 ${p1}% ${p2}%,#238667 ${p2}% 100%)`:'var(--edge)'}"></div><div>${formats.map((f,i)=>`<small><b style="color:${['#101b30','#1d4269','#238667'][cinema?i+1:i]}">●</b> ${T(f)} · ${r.mix[i]} (${pct(r.mix[i],total)}%)</small>`).join('')}</div></div>`))}
 ${title(cinema?'Стена постеров|Poster wall':'Книжная стена периода|Book wall',chip(wall.length))}<div class="wall">${wall.map(b=>`<button class="quiet" data-a="edit" data-id="${b.id}" title="${esc(b.title)}">${cover(b)}</button>`).join('')||empty(emptyWall)}</div>
 <small>${cinema?note:T('Если по книге нет записей о страницах или аудио, её объём учитывается в день завершения. Для сравнения длины две минуты аудио приравнены к странице.|Without session logs, totals count on completion day. Length treats two audio minutes as one page.')}</small></div></div>`+
 (cinema?viewingHistory(r):readingDays(r.entries)+card(title('История чтения|Reading history')+r.entries.sort((a,b)=>b.day.localeCompare(a.day)||(b.updated||0)-(a.updated||0)).map(p=>row(item(get(p.book)?.title,dstr(p.day)+(p.percent!=null?' · '+p.percent+'%':'')),(p.converted&&(p.pages||p.minutes)?'≈ ':'')+[p.pages?p.pages+' '+T('стр.|pp.'):'',p.minutes?dur(p.minutes*min):''].filter(Boolean).join(' · ')+btn('delete','×',p.id))).join('')));
}
// Draw exports directly at print resolution. Cover fallback works under file://.
async function exportPNG(mode){
 const cinema=page==='cinema',r=cinema?filmReport():readingReport(),lines=cinema?r.lines:readSeries;
 const summary=mode==='summary',list=cinema?r.wall:r.done;
 const filename=(cinema?'Dayline-Cinema-'+filmScope:'ExLibris')+'-'+mode+'-'+(period==='all'?'all':r.first)+'-'+period+'.png';
 const cols=summary?6:Math.min(8,Math.max(3,Math.ceil(Math.sqrt(list.length*1.35)))),w=1440,margin=60,cell=(w-2*margin)/cols;
 const stride=cell*1.55;
 const start=summary?1240:225,height=start+Math.ceil(list.length/cols)*stride+115;
 if(!list.length&&!summary)return toast(cinema?'Нет просмотров за период|No titles watched':'Нет завершённых книг|No completed books');
 const canvas=document.createElement('canvas'),scale=Math.min(1,15000/height,Math.sqrt(15000000/(height*w)));
 canvas.width=Math.round(w*scale);canvas.height=Math.round(height*scale);
 const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
 const box=(x,y,b,h,col,rad=0)=>{ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(x,y,b,h,rad);ctx.fill()};
 const write=(s,x,y,sz,width=1300,color='#172b46',center=false,font='Georgia')=>{
 ctx.font=sz+'px '+font;ctx.fillStyle=color;ctx.textAlign=center?'center':'left';s=String(s);if(ctx.measureText(s).width>width){s=s.slice(0,120);while(s.length>1&&ctx.measureText(s+'…').width>width)s=s.slice(0,-1);s+='…'}ctx.fillText(s,x,y)};
 box(0,0,w,height,'#fcfaf5');box(0,0,w,181,'#122743');box(0,181,w,4,'#cda754');
 function sparkle(x,y,r,color){ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,b=i%2?r*.25:r;ctx.lineTo(x+b*Math.cos(a),y+b*Math.sin(a))}ctx.closePath();ctx.fillStyle=color;ctx.fill()}
 sparkle(74,54,18,'#ffde88');write((cinema?T('КИНО И СЕРИАЛЫ|FILM & TV'):'EX LIBRIS')+'     /     '+(preferences.name||'DAYLINE'),106,63,26,1250,'#ffde88',false,'Arial');
 write((cinema?T(summary?'Итоги просмотров|Viewing recap':'Стена постеров|Poster wall'):summary?T('Итоги чтения|Reading recap'):T('Книжная стена|Book wall'))+'  ·  '+r.heading,60,137,54,1300,'#fff');
 if(summary){
 r.kpis.forEach(([k,v,s],i)=>{const a=60+i*334;box(a,227,316,166,'#eeece6',20);write(T(k),a+158,268,24,290,'#34445c',true,'Arial');write(v,a+158,332,55,280,'#112841',true);write(T(s),a+158,371,22,280,'#5e6570',true,'Arial')});
 box(60,428,1320,422,'#f1efe9',22);
 lines.forEach(([,s,col],i)=>write('●  '+T(s),120+i*600,490,28,540,col,false,'Arial'));
 const peak=Math.max(1,...r.bins.flatMap(b=>lines.map(([k])=>b[k]))),pos=i=>r.bins.length===1?736:156+i*1160/Math.max(1,r.bins.length-1);
 seq(5).forEach(i=>{box(156,540+i*60,1160,1,'#d7d4ca');write(+(peak*(1-i/4)).toFixed(2),105,548+i*60,18,70,'#566379',true,'Arial')});
 r.bins.forEach((b,i)=>{if(i%Math.ceil(r.bins.length/12)===0)write(b.label,pos(i),823,21,80,'#3b4660',true,'Arial')});
 lines.forEach(([k,,col])=>{ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=5;r.bins.forEach((b,i)=>{const x=pos(i),y=780-240*b[k]/peak;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();r.bins.forEach((b,i)=>box(pos(i)-6,774-240*b[k]/peak,12,12,col,6))});
 r.milestones.forEach(([name,b],i)=>{const a=60+(i%2)*665,z=912+Math.floor(i/2)*93;write(T(name),a,z,23,605,'#996b25',false,'Arial');write(b?.title||'–',a,z+38,32,610)});
 write(T('Жанры  ·  |Genres  ·  ')+(r.genre.map(([n])=>n).join('   /   ')||'–'),60,1110,26,1300);
 write(T(cinema?'Режиссёры  ·  |Directors  ·  ':'Авторы  ·  |Authors  ·  ')+(r.authors.map(([n])=>n).join('   /   ')||'–'),60,1155,26,1300);
 write(cinema?T('Фильмы  |Films  ')+r.mix[0]+T('       Сериалы  |       Series  ')+r.mix[1]+(r.missing?T('       ·  Время указано не для всех просмотров|       ·  Some durations missing'):''):T('Аудио|Audio')+'  '+r.mix[0]+'       EPUB / '+T('Бумага|Print')+'  '+r.mix[1]+'       '+T('Аудио и текст|Audio and text')+'  '+r.mix[2],60,1200,23,1300,'#677486',false,'Arial');
 }
 async function image(src){const img=new Image();img.src=src;await img.decode();return img}
 let atlas;
 if(location.protocol!=='file:')try{atlas=await image('assets/covers.png')}catch{}
 for(const [i,b] of list.entries()){
 const offset=cinema&&list.length<cols?(cols-list.length)*cell/2:0;
 const x=margin+offset+(i%cols)*cell+9,y=start+Math.floor(i/cols)*stride,ww=cell-18,hh=1.35*ww;
 let drawn=false;
 if(String(b.cover||'').startsWith('data:image/'))try{
  const poster=await image(b.cover);
  if(cinema){
   const ratio=Math.min(ww/poster.width,hh/poster.height),sw=poster.width*ratio,sh=poster.height*ratio;
   box(x,y,ww,hh,'#122743',6);ctx.drawImage(poster,x+(ww-sw)/2,y+(hh-sh)/2,sw,sh);
  }else ctx.drawImage(poster,x,y,ww,hh);
  drawn=true;
 }catch{}
 if(!drawn&&atlas&&demo&&/^media/.test(b.id)){ctx.drawImage(atlas,(b.art%4)*atlas.width/4,Math.floor(b.art/4)*atlas.height/2,atlas.width/4,atlas.height/2,x,y,ww,hh);drawn=true}
 if(!drawn){box(x,y,ww,hh,['#182841','#432c26','#265349','#382944'][i%4],10);ctx.strokeStyle='#c8a05c';ctx.lineWidth=1.7;ctx.strokeRect(x+10,y+10,ww-20,hh-20);sparkle(x+ww/2,y+hh*.25,ww*.09,'#ffe19b');const words=b.title.split(' '),half=words.length>1&&b.title.length>13?Math.ceil(words.length/2):words.length;write(words.slice(0,half).join(' '),x+ww/2,y+hh*.46,ww*.10,ww-30,'#fff',true);write(words.slice(half).join(' '),x+ww/2,y+hh*.54,ww*.10,ww-30,'#fff',true);write(b.author||'',x+ww/2,y+hh*.65,ww*.073,ww-30,'#ffe19b',true)}
 write(b.title,x+ww/2,y+hh+31,Math.min(21,ww*.112),ww,'#112841',true);
 }
 sparkle(76,height-62,17,'#956b28');write(T(cinema?'Названий за период|Titles watched':'Книг за период|Books completed')+'  ·  '+list.length,108,height-54,24,1300,'#956b28');
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error();
 const a=document.createElement('a');a.download=filename;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}


// Personal fitness diary. A blank is distinct from a recorded zero.
function weightPage(day){
 const list=all('weight').filter(x=>x.day<=day).sort((a,b)=>a.day.localeCompare(b.day));
 const start=fitSpan==='all'?'':shift(day,1-({day:1,week:7,month:30,quarter:90}[fitSpan]));
 const selected=list.filter(v=>v.day>=start),first=(fitSpan==='day'?list.at(-2)?.kg:null)??selected[0]?.kg;
 const plot=selected.map(v=>({label:dstr(v.day),day:v.day,value:v.kg,diff:+(v.kg-first).toFixed(3),relative:+((v.kg-first)*100/first).toFixed(2)}));
 const metric={value:'Вес, кг|Weight, kg',diff:'От старта, кг|Change, kg',relative:'От старта, %|Change, %'},key=fitMetric==='goal'?'value':fitMetric;
 const kg=T(' кг| kg'),last=selected.at(-1),delta=last?+(last.kg-first).toFixed(3):0;
 const summary=last?'<div class="numbers">'+[
 ['Последний вес|Latest weight',last.kg+kg],['Изменение|Change',(delta>0?'+':'')+delta+kg],
 ['Среднее|Average',(sum(selected,'kg')/selected.length).toFixed(3)+kg],['Измерений|Measurements',selected.length]
 ].map(([label,value])=>'<div><small>'+T(label)+'</small><strong>'+value+'</strong></div>').join('')+'</div>':'';
 return card(title('Динамика веса|Weight trend',btn('weight','Записать вес|Log weight',day,'primary'))+summary+
 tabs(metric,key,'fitMetric')+tabs({day:periods.day,week:periods.week,month:'30 дней|30 days',quarter:'90 дней|90 days',all:periods.all},fitSpan,'fitSpan')+(fitSpan==='day'?dayPicker(true):'')+chart(plot,[[key,metric[key],'#bf7084']],true)+(last?'<div class="slopeKey"><small>'+T('Снижение или без изменений|Down or unchanged')+'</small><small>'+T('Рост|Up')+'</small><small>★ '+T('Последнее измерение|Latest measurement')+'</small></div>':''))+
 card(title('Летопись взвешиваний|Weight history')+selected.map((v,i)=>row(item(dstr(v.day)+' · '+v.kg+T(' кг| kg'),v.notes),(i?chip((v.kg-selected[i-1].kg).toFixed(3)):'')+edit(v))).reverse().join('')+(selected.length?'':empty('Запишите первое измерение за этот период.|Log your first measurement for this period.')));
}
const drinks={water:'Вода|Water',coffee:'Кофе|Coffee',tea:'Чай|Tea'};
const cupSizes={water:250,coffee:150,tea:200};
function dailyPowers(day){
 const entries=all('drink').filter(e=>e.day===day);
 const ml=k=>sum(entries.filter(e=>e.type===k),'ml');
 const limit=n=>Math.min(100,Math.max(0,Math.round(n*10)/10));
 return {water:limit(ml('water')*.04),energy:limit((ml('coffee')+ml('tea'))*.02)};
}
function powerBars(day){
 const values=dailyPowers(day);
 return `<div class="powers">${[['water','Жизненная сила|Vitality'],['energy','Бодрость|Energy']].map(([key,title])=>`<div><div class="line"><strong>${T(title)}</strong><b>${values[key]} / 100</b></div>${bar(values[key],100)}</div>`).join('')}</div>`;
}

function drinksPanel(day){
 const data=all('drink').filter(x=>x.day===day);
 return card(title('Напитки|Drinks',chip(dstr(day)))+powerBars(day)+'<small>'+T('Игровые очки за 100 мл · вода +4 к жизненной силе, кофе или чай +2 к бодрости. Шкалы обновляются каждый день.|Game points per 100 ml · water +4 vitality, coffee or tea +2 energy. Both reset daily.')+'</small>'+`<div class="grid cups">${Object.entries(drinks).map(([k,name],i)=>{
 const entries=data.filter(e=>e.type===k).sort((a,b)=>a.updated-b.updated),ml=sum(entries,'ml'),goal=get('cups')?.[k]||0,portion=get('cups')?.[k+'Size']||cupSizes[k];
 return `<div class="cup c${i}"><div class="line"><strong>${T(name)}</strong><span>${entries.length} ×</span></div><div class="cupMain"><button class="chalice gem${50+i}" data-a="drink" data-id="${k}" type="button" aria-label="${T(name)} · +${portion}${T(' мл| ml')}" ><span></span></button><div><h2>${ml} ${T('мл|ml')}</h2><small>${goal?T('Цель |Target ')+goal+' · '+pct(ml,goal)+'%':T('Без цели|No target')}</small>${goal?bar(ml,goal):''}</div></div><div class="actions center">${entries.length?btn('undoDrink','−',entries.at(-1).id,'small','','Отменить последнюю порцию|Undo last serving'):''}${btn('drink','+ '+portion+' '+T('мл|ml'),k,'primary small') }${btn('portion','…',k,'small','','Другой объём|Custom portion')}</div></div>`
 }).join('')}</div>`+row(esc(T('Объёмы и личные цели|Servings and personal targets')),btn('cups','Изменить|Edit'))+
 (data.length?`<details><summary>${T('Записи за день|Daily entries')}</summary>${data.map(v=>row(item(T(drinks[v.type]),v.ml+' '+T('мл|ml')),btn('undoDrink','Удалить|Delete',v.id))).join('')}</details>`:''));
}
function cupFields(r){return Object.entries(drinks).map(([k,v])=>pair(num(k+'Size',T(v)+T(' · порция, мл| · serving, ml'),r[k+'Size']||cupSizes[k],1,5000),num(k,'Цель в мл · 0 без цели|Goal in ml · 0 for none',r[k]||0,0,50000))).join('')}
const targetAt=(a,d)=>[...(a.targets||[])].filter(x=>x.day<=d).sort((x,y)=>y.day.localeCompare(x.day))[0]?.value??a.initial??a.target;
function fitnessStats(a,to,span){
 const history=all('healthlog').filter(x=>x.exercise===a.id).sort((x,y)=>x.day.localeCompare(y.day));
 const start=span==='all'?history[0]?.day||to:shift(to,1-({day:1,week:7,month:30,quarter:90}[span]));
 const entries=history.filter(x=>x.day>=start&&x.day<=to),base=(span==='day'?history.filter(x=>x.day<to).at(-1)?.value:null)??entries[0]?.value??0;
 const met=r=>r.markOnly&&r.value==null||r.value>=targetAt(a,r.day);
 let streak=0;for(let i=entries.length-1;i>=0&&entries[i].day===shift(to,-streak)&&met(entries[i]);i--)streak++;
 return {history,entries,streak,success:entries.filter(met).length,best:Math.max(0,...history.map(r=>r.value)),series:entries.filter(r=>r.value!=null).map(r=>({day:r.day,label:dstr(r.day),value:r.value,diff:+(r.value-base).toFixed(2),relative:base?Math.round((r.value-base)*100/base):0,goal:pctUncapped(r.value,targetAt(a,r.day))}))}
}
function pctUncapped(n,m){return m?Math.round(n*100/m):0}
function wellness(){
 const d=fitDate||today,days=seq(7).map(i=>shift(monday(d),i)),active=activities.filter(r=>!r.archived);
 const tab=filter||'exercise',list=active.filter(r=>tab==='step'?r.id==='step':r.id!=='step'),a=list.find(x=>x.id===fitKey)||list[0];
 const top=seasonHero('health','Дневник активности|Activity diary',dstr(d,{weekday:'long',day:'numeric',month:'long'}),btn('new','Упражнение|Exercise','exercise','gold','add')+`<a class="glass" style="color:inherit;text-decoration:underline;text-underline-offset:4px;padding:.6em .9em" href="./trail/" target="_blank" rel="noopener">${T('Две тропы|Two Trails')}</a>`)+`<div class="well"><div class="line page">${tabs({exercise:'Упражнения|Exercises',step:'Прогулки и шаги|Walks and steps',drinks:'Напитки|Drinks',weight:'Вес|Weight',archive:'Архив|Archive'},tab,'filter')}${dayPicker(true)}</div>`;
 if(tab==='weight')return top+weightPage(d)+'</div>';
 if(tab==='archive')return top+card(title('Архив|Archive')+(activities.filter(r=>r.archived).map(r=>row(item(label(r)),btn('archive','Вернуть|Restore',r.id))).join('')||empty('Архив пуст|No archived exercises')))+ '</div>';
 if(tab==='drinks'){
  const n={day:1,week:7,month:30}[drinkSpan];
  return top+drinksPanel(d)+card(title('Напитки · мл|Drinks · ml')+tabs({day:periods.day,week:periods.week,month:'30 дней|30 days'},drinkSpan,'drinkSpan')+(drinkSpan==='day'?dayPicker(true):'')+chart(seq(n).map(i=>{const day=shift(d,i+1-n);return {label:dstr(day),...Object.fromEntries(Object.keys(drinks).map(k=>[k,sum(all('drink').filter(r=>r.day===day&&r.type===k),'ml')]))}}),Object.entries(drinks).map(([k,v],i)=>[k,v,['#5795cc','#b6794c','#449977'][i]])))+'</div>';
 }
 if(!a)return top+empty('Верните упражнение из архива или добавьте новое.|Restore an exercise or create one.')+'</div>';
 const f=fitnessStats(a,d,fitSpan),metric={value:'Значение|Value',diff:'Изменение|Change',relative:'Изменение, %|Change, %',goal:'Цель, %|Target, %'};
 const panel=card(title(tab==='step'?'Записать прогулку|Log walk':'Запись за день|Day entry',chip(dstr(d)))+list.map(x=>{
 const entry=get('h_'+x.id+'_'+d),n=entry?.value,unit=T(units[x.unit]),goal=targetAt(x,d);
 return `<div class="entry"><div class="line"><button class="text serif" data-a="metricKey" data-id="${x.id}">${esc(label(x))}</button><small>${entry?.markOnly&&n==null?'✓':n??'–'} / ${goal} ${unit}</small></div>${bar(n||0,goal)}<div class="actions">${btn('quickFit','+ '+x.step,x.id,'small')}${btn('fitDone','✓',x.id,'small '+(n>=goal?'yes':''),'','Выполнено|Met goal')}${btn('fitNo','×',x.id,'small '+(n===0?'no':''),'','Не сделано|Not done')}${btn('healthlog','Записать|Log',x.id,'small')}</div>${x.id==='step'?'<div class="actions">'+[5000,8000,10000,12500].map(n=>btn('walk',String(n),String(n),'small')).join('')+'</div>':''}</div>`}).join(''));
 const week=card(title('Моя неделя|My week',btn('fitDay','',shift(d,-7),'small','back','Ранее|Earlier')+btn('fitDay','',shift(d,7)>today?today:shift(d,7),'small','next','Позже|Later'))+
 `<small>${dstr(days[0])} – ${dstr(days[6])}</small><div class="scroll"><table><thead><tr><th></th>${days.map(day=>`<th><button data-a="fitDay" data-id="${day}" class="quiet ${day===d?'selected':''}" ${day>today?'disabled':''}>${dstr(day,{weekday:'short'})}<br>${+day.slice(-2)}</button></th>`).join('')}</tr></thead><tbody>${list.map(x=>`<tr><th>${esc(label(x))}</th>${days.map(day=>{const log=get('h_'+x.id+'_'+day),n=log?.value,marked=log?.markOnly&&n==null,ok=marked||n>=targetAt(x,day);return `<td><button class="mark ${n==null?'':ok?'yes':'no'}" data-a="fitCell" data-id="${x.id}" data-day="${day}" ${day>today?'disabled':''}>${marked?'✓':n==null?'–':ok?'✓':n?'◐':'×'}</button><small>${n??''}</small></td>`}).join('')}</tr>`).join('')}</tbody></table></div><small>${T('✓ Цель достигнута   ·   ◐ Частично   ·   × Нет   ·   – Нет записи|✓ Goal met   ·   ◐ Partial   ·   × Missed   ·   – No record')}</small>`);
 const plots=card(titlePlain(label(a),btn('goalFit','Новая цель|New goal',a.id))+`<div class="actions">${list.map(x=>btn('metricKey',label(x),x.id,x.id===a.id?'selected':'')).join('')}</div>`+
 tabs(metric,fitMetric,'fitMetric')+tabs({day:periods.day,week:'Неделя|Week',month:'30 дней|30 days',quarter:'90 дней|90 days',all:periods.all},fitSpan,'fitSpan')+(fitSpan==='day'?dayPicker(true):'')+
 chart(f.series,[[fitMetric,metric[fitMetric],'#bf7182']])+`<div class="numbers">${[['Дней с целью|Days met',f.success],['Регулярность|Consistency',pct(f.success,f.entries.length)+'%'],['Серия|Streak',f.streak],['Рекорд|Record',f.best]].map(([k,v])=>`<div><small>${T(k)}</small><b>${v}</b></div>`).join('')}</div><small>${T('Регулярность считается по отмеченным дням. Пропуски прерывают серию. Изменение считается от первой записи периода.|Consistency uses logged days. Missing days break the streak. Change is relative to the first entry.')}</small><details><summary>${T('История целей|Goal history')}</summary>${row(T('Исходная цель|Initial target'),a.initial??a.target)}${(a.targets||[]).map(t=>row(dstr(t.day),t.value)).join('')}</details><div class="actions">${edit(a)}${btn('archive','В архив|Archive',a.id)}</div>`);
 return top+pair(panel,week,'fitness')+plots+card(title('Журнал активности|Activity log')+[...f.entries].reverse().map(v=>row(item(dstr(v.day,{year:'numeric',month:'short',day:'numeric'}),v.notes),(v.markOnly&&v.value==null?'✓':v.value+' '+T(units[a.unit]))+btn('fitDay','Открыть|Open',v.day,'small')+btn('delete','×',v.id,'small'))).join(''))+'</div>';
}
function recordFit(r,value,day=fitDate||today){
 const key='h_'+r.id+'_'+day;change({...get(key),id:key,kind:'healthlog',day,exercise:r.id,value:+value.toFixed(2)});
}
function planCards(){
 const done=goals.filter(g=>g.steps?.length?g.steps.every(s=>s.done):g.pos>=g.total);
 return card(title('Мои планы|My plans',chip(done.length+' / '+goals.length))+bar(done.length,goals.length))+
 `<div class="pair">${goals.map(r=>{
 const steps=r.steps||[],n=steps.length?steps.filter(x=>x.done).length:r.pos,total=steps.length||r.total;
 return card(titlePlain(r.title,edit(r))+item(n+' / '+total+' · '+T('Осталось |Left ')+Math.max(0,total-n),dstr(r.due))+bar(n,total)+'<p>'+esc(r.notes)+'</p>'+
 steps.map((s,i)=>`<button class="stepRow ${s.done?'crossed':''}" data-a="step" data-id="${r.id}" data-index="${i}" aria-pressed="${!!s.done}"><b>${s.done?'✓':'○'}</b><span>${esc(s.title)}</span></button>`).join('')+
 (steps.length?'':btn('advance','+ 1',r.id))+btn('edit','Подзадачи|Subtasks',r.id,'small','add'),n>=total?'complete':'')
 }).join('')||empty('Добавьте цель и напишите по одной подзадаче в строке.|Add a goal and write one subtask per line.')}</div>`;
}
function makeSteps(r,text){
 const old=[...(r.steps||[])];return text.split('\n').map(s=>s.trim()).filter(Boolean).map(title=>{
 const i=old.findIndex(x=>x.title===title);return i<0?{title,done:false}:old.splice(i,1)[0]})
}

// Attribute each millisecond only once. Work takes priority during overlaps.
function allocate(rows,from,to,slice){
 const edges=[];
 for(const r of rows){const a=Math.max(from,r.start),b=Math.min(to,r.end);if(b>a)edges.push([a,r.cat,1],[b,r.cat,-1])}
 const current=new Map(),totals=new Map();let prev=from;
 for(const [t,k,dir] of edges.sort((a,b)=>a[0]-b[0])){
  const awake=[...current.keys()].filter(k=>k!=='sleep');
  const keys=current.has('work')?['work']:awake.length?awake:[...current.keys()];
  if(t>prev)for(const cat of keys){
   totals.set(cat,(totals.get(cat)||0)+(t-prev)/keys.length);
   slice?.(cat,prev,t,keys.length);
  }
  current.set(k,(current.get(k)||0)+dir);if(!current.get(k))current.delete(k);prev=t;
 }
 return totals;
}
const lifeAreas={work:nav.work,science:nav.science,intellectual:'Интеллект|Intellectual',health:'Здоровье|Health',rest:'Отдых|Rest',family:'Семья|Family'};
const areaChoices={...lifeAreas,none:'Вне баланса|Outside balance'};
const areaColors={science:'#4a9db7',work:'#e6b62f',intellectual:'#477de1',health:'#2cbea7',rest:'#975ed8',family:'#d95377'};
const defaultAreas={science:'science',work:'work',reading:'intellectual',listening:'intellectual',languages:'intellectual',python:'intellectual',sport:'health',watch:'rest',rest:'rest',road:'none',sleep:'none'};
function originalArea(c){
 if(Object.hasOwn(defaultAreas,c.id))return defaultAreas[c.id];
 // Legacy custom timers have no group. Match familiar names without changing stored entries.
 const name=String(c.title||'').trim().toLowerCase().replace(/[-_\s]+/g,' ');
 if(/^(research|science|thesis|papers?|articles?|research (papers?|articles?)|dissertation|наука|статьи|статья|научные статьи|диссертация)$/.test(name))return 'science';
 if(/^(house ?chores?|household chores?|chores?|house ?work|family|home chores?|семья|домашние дела|дела по дому|уборка)$/.test(name))return 'family';
 if(/^(health|sport[s]?|exercise|workouts?|fitness|yoga|walking|running|здоровье|спорт|тренировки?|тренировка|йога|ходьба|бег)$/.test(name))return 'health';
 if(/^(rest|movies?|cinema|theat(er|re)|entertainment|отдых|фильмы|кино|театр|развлечения)$/.test(name))return 'rest';
 if(/^(work|career|financial|finances?|работа|карьера|финансы)$/.test(name))return 'work';
 if(/^(reading|languages?|python|programming|study|learning|чтение|языки|программирование|учёба|учеба)$/.test(name))return 'intellectual';
 return 'none';
}
// Before 6.3 research timers could only be assigned to broader groups.
function legacyResearch(c){
 return !c.focusSchema&&originalArea(c)==='science'&&(!c.balanceGroup||c.balanceGroup==='work');
}
function categoryArea(c){
 if(legacyResearch(c))return 'science';
 if(['work','science','sleep'].includes(c.id))return defaultAreas[c.id];
 return Object.hasOwn(areaChoices,c.balanceGroup)?c.balanceGroup:originalArea(c);
}
function areaGoal(goals,id){
 if(goals['area_'+id]!=null)return goals['area_'+id];
 // Merge old targets once by their original area. Reassigning a timer should not move the goal.
 const old={work:2400,reading:120,python:90,languages:120,sport:90,watch:90,rest:180};
 const values=categories.filter(c=>originalArea(c)===id).map(c=>goals[c.id]??old[c.id]).filter(Number.isFinite);
 return values.length?Math.min(10080,values.reduce((sum,n)=>sum+n,0)):180;
}
let balanceSpan='week',statSpan='week',drinkSpan='week';
function lifeDetails(){
 const days={day:1,week:7,month:30}[balanceSpan],last=balanceSpan==='day'?selectedDay():today;
 const from=at(shift(last,1-days)),to=Math.min(now,at(shift(last,1))),goals=get('limits')||{};
 const groups=new Map(categories.map(c=>[c.id,categoryArea(c)]));
 const grouped=logs.map(l=>({...l,cat:groups.get(l.cat)})).filter(l=>Object.hasOwn(lifeAreas,l.cat));
 const totals=allocate(grouped,from,to);
 const total=[...totals.values()].reduce((sum,n)=>sum+n,0),work=totals.get('work')||0,science=totals.get('science')||0,life=Math.max(total-work-science,0);
 const axes=Object.entries(lifeAreas).map(([id,label])=>{
  const goal=areaGoal(goals,id)*days/7,value=totals.get(id)||0,isWork=id==='work';
  const members=categories.filter(c=>groups.get(c.id)===id&&(!c.archived||logs.some(l=>l.cat===c.id&&l.end>from&&l.start<to)));
  // A ceiling for work. Do not infer a perfect score from a missing log.
  const score=!goal||!value?0:10*Math.min(1,isWork?goal*min/value:value/(goal*min));
  return {c:{id,label},members,goal,value,isWork,score,delta:goal*min-value};
 }).filter(r=>r.goal>0);
 const score=axes.some(x=>x.value)?axes.reduce((a,x)=>a+x.score,0)/axes.length:null;
 return {axes,score,from,total,work,science,life};
}
function lifeWheel({axes,score}){
 if(!axes.length)return empty('Включите хотя бы одну цель.|Enable at least one target.');
 const step=2*Math.PI/axes.length,point=(r,a)=>[+(290+r*Math.sin(a)).toFixed(2),+(290-r*Math.cos(a)).toFixed(2)];
 const atPoint=(r,a)=>point(r,a).join(' '),end=r=>41+r*18.2;
 const ring=(r,i,sweep=1)=>{
  const a=i*step+.003,b=(i+1)*step-.003;
  return atPoint(r,sweep?a:b)+' A '+r+' '+r+' 0 '+Number(step-.006>Math.PI)+' '+sweep+' '+atPoint(r,sweep?b:a);
 };
 const points=axes.map(({score},i)=>point(end(score),(i+.5)*step));
 const parts=axes.map(({c,score},i)=>{
  const radius=end(score),reverse=Math.cos((i+.5)*step)<0;
  const name=label(c),id='axis'+i,room=Math.floor(step*250/11);
  const title=name+' · '+score.toFixed(1)+' / 10';
  return `<g><title>${esc(title)}</title><path d="M${ring(radius,i)} L${ring(41,i,0)}Z" fill="${areaColors[c.id]}" opacity=".88"/><path id="${id}" d="M${ring(reverse?247:260,i,reverse?0:1)}" fill="none"/><text fill="currentColor" text-anchor="middle" font-size="19" font-weight="550"><textPath href="#${id}" startOffset="50%">${esc(name.length>room?name.slice(0,room-1)+'…':name)}</textPath></text></g>`;
 }).join('');
 const rings=seq(11).map(i=>`<circle cx="290" cy="290" r="${end(i)}" fill="none" stroke="currentColor" stroke-width="${i===10?1.5:.85}" opacity="${i===10?.7:.35}"/>`).join('');
 const spokes=axes.map((_,i)=>`<path d="M${atPoint(41,i*step)} L${atPoint(223,i*step)}" stroke="currentColor" stroke-width="1" opacity=".52"/>`).join('');
 return `<svg class="lifeWheel" viewBox="0 0 580 580" role="img" aria-label="${T('Колесо баланса|Wheel of life')}"><circle cx="290" cy="290" r="223" fill="var(--soft)"/>${parts}${rings}${spokes}<polygon points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round"/>${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5.6" fill="var(--ink)" stroke="var(--paper)" stroke-width="1.5"/>`).join('')}<circle cx="290" cy="290" r="40" fill="#19273b"/><text x="290" y="300" fill="#fffbed" font-family="Georgia" font-size="32" text-anchor="middle">${score==null?'–':+score.toFixed(1)}</text></svg>`;
}
function balance(){
 const report=lifeDetails(),{axes,from,total,work,science,life}=report;
 return card(title('Колесо баланса|Wheel of life',btn('limits','Мои ориентиры|My targets'))+
 spanControls({day:periods.day,week:periods.week,month:'30 дней|30 days'},balanceSpan,'balanceSpan')+
 '<small>'+(balanceSpan==='day'?dstr(from,{weekday:'long',day:'numeric',month:'long'}):dstr(from)+' – '+dstr(today))+' · '+T('Без сна · цели пропорциональны числу дней|Sleep excluded · targets scaled to the number of days')+'</small>'+
 '<div class="lifeGrid">'+lifeWheel(report)+'<div>'+axes.map(({c,goal,value,isWork,score,delta,members})=>{
 const gap=isWork?delta<0:delta>0,mark=!value?T('Нет записей|No log'):gap?(isWork?T('Сверх лимита |Over by '):T('До цели |To go '))+dur(Math.abs(delta)):isWork?T('В пределах лимита|Within limit'):T('Цель достигнута|Goal met');
 return row('<div class="axisKey"><i style="background:'+areaColors[c.id]+'"></i>'+item(label(c),dur(value)+' / '+dur(goal*min))+'</div><small class="areaMembers">'+esc(members.map(label).join(' · ')||T('Назначьте категорию в «Таймерах»|Assign a category in Timers'))+'</small>',chip(mark,gap?'bad':value?'ok':'')+'<b>'+score.toFixed(1)+'</b>');
 }).join('')+'</div></div>'+
 '<div class="numbers balance">'+[[nav.work,work],[nav.science,science],['Личное|Personal',life],['В сферах баланса|Across life areas',total]].map(([k,v])=>'<div><strong>'+T(k)+'</strong><b>'+dur(v)+'</b><small>'+(total?pct(v,total)+'%':'–')+'</small></div>').join('')+'</div>'+
 '<details><summary>'+T('Как читать колесо|How to read the wheel')+'</summary><p>'+T('В центре средний балл по включённым сферам из 10. У работы 10 баллов в пределах лимита, выше него балл равен 10 × лимит / фактическое время. Для остальных сфер это 10 × время / цель, максимум 10. Без записей сектор получает 0, даже если вы просто забыли включить таймер. Нулевая цель исключает сектор. Сферу можно изменить в «Таймерах». Одновременные занятия в одной сфере считаются один раз. Работа имеет приоритет, остальные пересечения делятся поровну между сферами. Сон и категории вне баланса не учитываются.|The center shows the mean of enabled scores out of 10. Work scores 10 within the limit and 10 × limit / time above it. Other areas score 10 × time / goal, capped at 10. No logs score zero, even if a timer was forgotten. Set a target to zero to omit a sector. Change areas in Timers. Overlapping timers in the same area count once. Work takes priority and other overlaps are split equally between areas. Sleep and unassigned categories are excluded.')+'</p></details>');
}
function limitFields(r){return '<p>'+T('Минут за семь дней. Для работы задайте максимум, для остальных сфер минимум. Ноль отключает сектор.|Minutes per seven days. Work uses a maximum, others a minimum. Zero hides a sector.')+'</p>'+Object.entries(lifeAreas).map(([id,name])=>num('area_'+id,name,areaGoal(r,id),0,10080)).join('')}

const outfits=['Странница|Wanderer','Травница|Herbalist','Хранительница|Keeper','Вестница|Messenger','Следопыт|Ranger','Алхимик|Alchemist','Чародейка|Enchantress','Звездочёт|Stargazer','Картограф|Cartographer','Мореплавательница|Navigator','Рыцарь|Knight','Укротительница драконов|Dragon tamer','Ледяная волшебница|Frost mage','Страж леса|Forest guardian','Королева|Queen'];
const oldLooks=[0,2,4,7,10,14];
// Each school has three paths. A root unlocks two independent specialisations.
// Original keys and XP streams remain valid for previously earned ranks.
// Fixed atlas cells. Titles, ranks and the order of paths can change independently.
const talentCells=Object.freeze({
 scholar:0,thesis:1,method:2,paper:3,submission:4,author:5,
 sources:6,academic:7,collector:8,polyglot:9,linguist:10,reader:11,
 coder:12,algorithm:13,engineer:14,bookworm:15,fiction:16,chronicler:17,
 workday:18,mentor:19,designer:20,diligence:21,questor:22,rhythm:23,
 vigor:24,persist:25,rested:26,mind:27,word:28,order:29
});
function talentIcon(key){
 const cell=talentCells[key];
 if(!Number.isInteger(cell))throw Error('Missing talent artwork: '+key);
 return '<i class="piece" data-talent-icon="'+key+'" aria-hidden="true" style="--aspect:1;background-image:url(assets/talent-art.jpg);background-size:600% 500%;background-position:'+cell%6*20+'% '+Math.floor(cell/6)*25+'%"></i>';
}
const schools=[
 ['mind','Школа исследований|Research',[
  ['Диссертация|Dissertation',[
   ['scholar','Исследователь|Researcher','Часы науки, научные задачи и подзадачи, публикации и защиты|Research hours, tasks, subtasks, publications and defences',[1,12,50],'science'],
   ['thesis','Диссертант|Thesis writer','Задачи и подзадачи по диссертации или защита|Thesis tasks, subtasks or defence',[1,10,40]],
   ['method','Методолог|Methodologist','Дни работы над задачами и подзадачами диссертации|Days with completed thesis tasks or subtasks',[3,15,60]]]],
  ['Научные статьи|Papers',[
   ['paper','Рукопись|Manuscript','Задачи и подзадачи по статьям, отправленные рукописи|Paper tasks, subtasks and submitted manuscripts',[1,10,40]],
   ['submission','Рецензирование|Peer review','Статьи, отправленные в журнал, в том числе опубликованные|Submitted papers, including published ones',[1,5,15]],
   ['author','Автор статей|Author','Опубликованные статьи|Published papers',[1,4,10]]]],
  ['Научная литература|Academic reading',[
   ['sources','Поиск источников|Sources','Научные книги с прогрессом или завершённые|Academic books started or completed',[1,6,25]],
   ['academic','Эрудит|Erudite','Завершённые научные книги|Finished academic books',[1,5,20]],
   ['collector','Картотека|Index cards','Цитаты из научных книг|Quotes from academic books',[2,15,60]]]]]],
 ['word','Слово и технологии|Language and technology',[
  ['Языки|Languages',[
   ['polyglot','Полиглот|Polyglot','Минуты языков и программирования|Language and coding minutes',[30,900,4500],'study'],
   ['linguist','Лингвист|Linguist','Минуты иностранных языков|Natural language minutes',[60,1200,6000]],
   ['reader','В оригинале|In the original','Книги на английском или французском|Books finished in English or French',[1,6,24]]]],
  ['Технологии|Technology',[
   ['coder','Программист|Programmer','Минуты программирования|Programming minutes',[30,600,3000]],
   ['algorithm','Алгоритмы|Algorithms','Дни с программированием|Days spent coding',[3,20,75]],
   ['engineer','Инженер|Engineer','Часы программирования|Hours of coding',[5,40,150]]]],
  ['Книги и дневник|Books and journal',[
   ['bookworm','Книжник|Bookworm','Завершённые книги|Finished books',[1,12,45],'books'],
   ['fiction','Сказитель|Storyteller','Художественные книги|Finished fiction',[1,8,30]],
   ['chronicler','Летописец|Chronicler','Дни с записями в дневнике|Journal days',[1,14,60],'journal']]]]],
 ['order','Порядок и выживание|Order and survival',[
  ['Работа|Work',[
   ['workday','Мастер дела|Craft','Часы работы|Hours of work',[1,40,180]],
   ['mentor','Наставник|Mentor','Прошедшие рабочие события|Completed work events',[3,30,120]],
   ['designer','Методист|Course designer','Завершённые курсы, лекции и пособия|Completed courses, lectures and textbooks',[1,5,15]]]],
  ['Порядок|Order',[
   ['diligence','Прилежность|Diligence','Задачи и подзадачи|Tasks and subtasks',[1,10,50],'tasks'],
   ['questor','Искатель|Questor','Награды за личные квесты|Personal quest rewards',[1,12,50],'quests'],
   ['rhythm','Ритм|Rhythm','Квесты недели и печати|Weekly quests and seals',[1,12,50],'weekly']]],
  ['Выживание|Survival',[
   ['vigor','Движение|Vigor','Дни с упражнениями|Exercise days',[1,14,60],'move'],
   ['persist','Стойкость духа|Persistence','Лучшая серия дней|Best day streak',[3,21,75],'streak'],
   ['rested','Восстановление|Recovery','Часы отдыха без сна|Leisure hours excluding sleep',[2,25,100]]]]]]
];
const talentMax=3,talentRate=.1;
const talentTree=schools.map(([id,name,paths])=>({id,name,paths:paths.map(([label,entries])=>({label,nodes:entries.map(([key,title,what,goals,stream],i)=>({key,title,icon:talentCells[key],what,goals,stream,parent:i?entries[0][0]:null}))}))}));
const nodesOf=b=>b.paths.flatMap(p=>p.nodes);
const talentNodes=talentTree.flatMap(nodesOf);
function talentMetrics(c,personal){
 const finished=books.filter(b=>['finished','heard'].includes(b.status)&&(!b.finished||b.finished<=today));
 const focus=logs.map(l=>({start:l.start,end:l.end,focus:focusOf(l)}));
 const minutes=(...keys)=>Math.floor(duration(focus.filter(l=>keys.includes(l.focus)))/min);
 const coding=minutes('programming');
 const complete=new Set(tasks.filter(t=>t.status==='done'&&(!t.completedDay||t.completedDay<=today)));
 const research=tasks.filter(t=>isResearch(get(t.project))).flatMap(t=>[
  ...(complete.has(t)?[t]:[]),...(t.steps||[]).filter(s=>s.done&&(!s.day||s.day<=today)).map(s=>({project:t.project,completedDay:s.day}))
 ]);
 const published=projects.filter(p=>p.type==='paper'&&p.stage==='published').length;
 const defended=projects.filter(p=>p.type==='thesis'&&p.stage==='defended').length;
 const submitted=projects.filter(p=>p.type==='paper'&&['sent','review','revision','published'].includes(p.stage)).length;
 const thesisTasks=research.filter(t=>get(t.project).type==='thesis');
 const academicIds=new Set(books.filter(b=>direction(b)==='science').map(b=>b.id));
 const started=new Set([...finished,...books.filter(b=>b.pos>0||b.percent>0)].map(b=>b.id));
 for(const p of all('progress'))if(p.day<=today&&(p.pages>0||p.minutes>0||p.percent>0||p.pos>0))started.add(p.book);
 const codeDays=new Set();
 for(const span of Engine.merge(focus.filter(l=>l.focus==='programming'&&l.end>l.start))){
  for(let d=date(span.start),n=0;at(d)<span.end&&n<3660;n++,d=shift(d,1))codeDays.add(d);
 }
 return {
  scholar:research.length+published+defended+Math.floor(minutes('science')/60),thesis:thesisTasks.length+defended,method:new Set(thesisTasks.map(t=>t.completedDay).filter(Boolean)).size,
  paper:research.length-thesisTasks.length+submitted,submission:submitted,author:published,
  sources:[...started].filter(id=>academicIds.has(id)).length,collector:all('quote').filter(q=>academicIds.has(q.book)).length,
  bookworm:finished.length,fiction:finished.filter(b=>direction(b)==='fiction').length,academic:finished.filter(b=>direction(b)==='science').length,
  coder:coding,algorithm:codeDays.size,engineer:Math.floor(coding/60),
  polyglot:minutes('programming','languages','french','english'),linguist:minutes('languages','french','english'),
  reader:finished.filter(b=>['en','fr'].includes(tongue(b.language))).length,chronicler:c.skill[6],
  workday:Math.floor(minutes('work')/60),mentor:agenda.filter(e=>e.work&&!e.allDay&&e.end<=now).length,
  designer:all('project').filter(p=>['course','manual','lecture'].includes(p.type)&&p.stage==='complete').length,
  diligence:complete.size+[...goals,...tasks].flatMap(t=>t.steps||[]).filter(s=>s.done).length,
  questor:sum(personal,'count'),rhythm:c.wins+c.seals.length,vigor:c.skill[3],persist:c.streak.best,rested:Math.floor(minutes('rest')/60)
 };
}
function talentState(streams,metrics){
 const saved=classic?{}:get('talents')?.ranks||{},ranks={},branch={},gains={};let bonus=0,spent=0;
 for(const b of talentTree)for(const {key,stream} of nodesOf(b)){
  const rank=Number.isInteger(saved[key])?Math.max(0,Math.min(talentMax,saved[key])):0;
  ranks[key]=rank;spent+=rank;branch[b.id]=(branch[b.id]||0)+rank;
  gains[key]=stream?Math.floor((streams[stream]||0)*talentRate*rank):[0,5,15,30][rank];
  bonus+=gains[key];
 }
 return {ranks,bonus,spent,branch,gains,metrics};
}
function canStudy(t,node){
 return !!node&&t.points>0&&t.ranks[node.key]<talentMax&&(t.ranks[node.key]>0||!node.parent||t.ranks[node.parent]>0)&&t.metrics[node.key]>=node.goals[t.ranks[node.key]];
}

function heroData(){
 const done=tasks.filter(t=>t.status==='done'),parts=[...goals,...tasks].flatMap(g=>g.steps||[]).filter(s=>s.done),read=books.filter(b=>['finished','heard'].includes(b.status)).length;
 const activeDays=new Set(all('healthlog').filter(r=>r.value>0).map(r=>r.day)).size;
 const study=duration(logs.filter(l=>['languages','english','french','programming'].includes(focusOf(l))));
 const science=done.filter(t=>isResearch(get(t.project))).length,writing=new Set(all('note').map(r=>r.day)).size;
 const quests=[['✧','Закрыть три задачи|Complete three tasks',done.length,3,'Печать воли|Seal of will'],['✎','Завершить этап исследования|Finish a research task',science,1,'Золотое перо|Golden quill'],['☽','Прочитать или прослушать книгу|Finish a book',read,1,'Хранительница книг|Book keeper'],['✥','Три дня активности|Three active days',activeDays,3,'Лесная тропа|Forest path'],['ᚱ','Час программирования или языков|One hour of programming or languages',Math.floor(study/min),60,'Мастер рун|Rune master'],['✵','Пять подзадач|Finish five subtasks',parts.length,5,'Архитектор|Architect'],['✦','Семь дней с записями в дневнике|Seven journal days',writing,7,'Летописец|Chronicler']];
 const personal=all('quest').filter(q=>!classic||!q.cadence).map(q=>{const routine=q.cadence==='day'||q.cadence==='week',value=routine?routineValue(q):questValue(q),count=routine?routineDone(q).length:rewardCount(value,q.target,q.repeat);
  return {...q,value,count,won:count>0,periodDone:routine?value>=q.target:count>0}}).sort((a,b)=>Number(a.periodDone)-Number(b.periodDone)||(a.due||'9999').localeCompare(b.due||'9999'));
 const c=chronicle(),earned=quests.filter(([,s,n,g])=>n>=g),base=done.length*10+parts.length*5+read*30+activeDays*10+Math.floor(study/min/15)*5+writing*5+quests.reduce((n,[,,v,g])=>n+rewardCount(v,g,true)*25,0)+c.bonus+personal.reduce((n,q)=>n+q.count*q.reward,0);
 // Talent bonuses depend only on activity streams, never on level, so XP stays well defined.
 const streams={tasks:done.length*10+parts.length*5,books:read*30,science:science*10+5*tasks.filter(t=>isResearch(get(t.project))).flatMap(t=>t.steps||[]).filter(s=>s.done).length,study:Math.floor(study/min/15)*5,journal:writing*5,move:activeDays*10,streak:c.streak.bonus,weekly:c.wins*20+c.seals.length*80,quests:quests.reduce((n,[,,v,g])=>n+rewardCount(v,g,true)*25,0)+personal.reduce((n,q)=>n+q.count*q.reward,0)};
 const tal=talentState(streams,talentMetrics(c,personal)),travel=travelStats(),xp=base+tal.bonus+travel.xp;
 const level=journeyLevel(xp,c.daysActive),max=unlockAt.filter(n=>level>=n).length-1,gear=get('gear')||{};
 const styles=classic?new Set([startingStyle]):wardrobe(),style=classic?startingStyle:equippedStyle(styles);
 const styleSpent=[...styles].reduce((n,k)=>n+styleOffer(k).cost,0);
 const bought=!classic&&Array.isArray(get('wallet')?.bought)?[...new Set(get('wallet').bought.filter(k=>itemPrice(k)>0))]:[],spaceOwned=cargo(),orbital=gearPurchases(),ldOwned=londonPurchases(),spent=ldOwned.reduce((n,k)=>n+londonPrice(k),0)+orbital.reduce((n,k)=>n+itemPrice(k),0)+spaceOwned.reduce((total,k)=>total+spaceOffer(k).cost,0)+styleSpent+bought.reduce((n,k)=>n+itemPrice(k),0),gold=Math.max(0,Math.floor(xp/2)-spent);
 const stats=statDefs.map(([sid],i)=>{
  const points=c.stats.total[i],level=statLevel(points),last=c.stats.last[i]||'';
  const idle=last?Math.round((at(today)-at(last))/86400000):null;
  return {id:sid,points,level,from:statNeed(level),to:statNeed(level+1),day:c.stats.day[i],month:c.stats.month[i],year:c.stats.year[i],week:c.stats.week[i],prev:c.stats.prev[i],last,tired:points>0&&idle!==null&&idle>=14};
 });
 const open=classic?[]:[...bought,...Object.entries(statGates).filter(([key,[sid,l]])=>!isMount(catalog.get(key))&&stats[statDefs.findIndex(d=>d[0]===sid)].level>=l).map(([key])=>key)];
 if(!classic){
  const legacy=get('stableLegacy')?.unlocked;
  for(const j of mounts){
   const key='friend:'+j,retained=Object.hasOwn(previousHours,j)&&Array.isArray(legacy)&&legacy.includes(j);
   if((retained||rideProgress(travel,j).earned)&&!open.includes(key))open.push(key);
  }
 }
 const choice=gear.look15??oldLooks[gear.look];
 const look=!classic?styleOffer(style).i:Number.isInteger(choice)&&choice>=0&&choice<=max&&(gear.lookTier??choice)===max?choice:max;
 const collection=relics.map((_,i)=>relicState(i,c,personal));
 if(!classic)tomes.forEach(({relic},j)=>{
  if(collection[relic].earned&&!open.includes('tome:'+j))open.push('tome:'+j);
 });
 const pin=london?gear.londonPin:space?gear.spacePin:gear.talisman,talisman=Number.isInteger(pin)&&collection[pin]?.earned?pin:-1;
 return {ldOwned,orbital,cargo:spaceOwned,quests,xp,travel,level,look,style,styles,earned,chronicle:c,personal,collection,talisman,bought,open,stats,spent,gold,talents:{...tal,points:Math.max(0,talentPoints(level)-tal.spent),streams}};
}
function validSheet(key){const r=get(key);return r?.kind==='portrait'&&typeof r.picture==='string'&&r.picture.startsWith('data:image/jpeg;base64,')?r:null}
// An outfit is a full illustration. Its price and ownership are independent of its matching colourway.
const startingStyle='dark:0';
let previewHair='';
const styleKey=(hair,i)=>hair+':'+i;
function styleOffer(key){
 if(typeof key!=='string'||!/^(dark|silver):([0-9]|1[0-4])$/.test(key))return null;
 const [hair,n]=key.split(':'),i=+n,silver=hair==='silver',level=unlockAt[i]+(silver?2:0);
 return {key,hair,i,level,cost:key===startingStyle?0:300+25*(level-1),name:T(outfits[i])+' · '+T(silver?'Серебряная коса|Silver braid':'Тёмные волосы|Dark hair')};
}
function wardrobe(){
 const saved=get('wallet')?.styles;
 return new Set([startingStyle,...(Array.isArray(saved)?saved.filter(k=>styleOffer(k)):[])]);
}
function sheetFor(hair){
 return validSheet(hair==='silver'?'silverPortrait':'portrait');
}
function sheetAvailable(hair){
 return !!sheetFor(hair)||demo&&location.protocol==='file:'&&hair==='dark';
}
function equippedStyle(owned=wardrobe()){
 const key=get('gear')?.style;
 return owned.has(key)&&sheetAvailable(styleOffer(key).hair)?key:startingStyle;
}
function activeSheet(){return classic?validSheet('portrait'):sheetFor(styleOffer(equippedStyle()).hair)}
function appearance(){
 if(classic||validSheet('silverPortrait'))return '';
 return '<div class="appearance"><label>'+T('Второй лист · MyElf-Silver.png|Second sheet · MyElf-Silver.png')+'<input type="file" id="silverFile" accept="image/png,image/jpeg"></label><small>'+T('Выберите файл из папки Private. Он добавит в лавку 15 серебряных образов. Покупки сохранятся.|Choose the file in Private to list 15 silver outfits in the shop. Purchases are retained.')+'</small></div>';
}
function outfitShop(h){
 const own=h.styles,worn=styleOffer(h.style);
 const hair=previewHair||worn.hair,available=sheetAvailable(hair);
 const options=['dark','silver'].map(key=>{
  const count=outfits.filter((_,i)=>own.has(styleKey(key,i))).length;
  return btn('previewHair',T(key==='silver'?'Серебряная коса|Silver braid':'Тёмные волосы|Dark hair')+' · '+count+'/15',key,key===hair?'selected':'');
 }).join('');
 const cells=!available?[]:outfits.map((name,i)=>{
  const o=styleOffer(styleKey(hair,i)),equipped=o.key===h.style,owned=own.has(o.key),locked=h.level<o.level,short=Math.max(0,o.cost-h.gold);
  const caption=owned?T('В гардеробе|Owned'):locked||short?'✦ '+o.cost:T('Ур. |Lv ')+o.level;
  const action=owned?equipped?chip('✓ '+T('Надето|Equipped'),'ok'):btn('wearStyle','Надеть|Equip',o.key,'small'):
   locked?chip(T('С уровня |From level ')+o.level):short?chip(T('Не хватает ✦ |Short ✦ ')+short):btn('buyStyle',T('Купить · ✦ |Buy · ✦ ')+o.cost,o.key,'gold small');
  return '<div class="styleCell'+(owned?'':' unowned')+(equipped?' worn':'')+'">'+portrait(i,hair)+'<strong>'+esc(T(name))+'</strong><small>'+caption+'</small><div>'+action+'</div></div>';
 });
 return card(title('Лавка образов|Outfit shop',chip('✦ '+h.gold+T(' золота| gold')))+
  '<div class="line styleIntro">'+item(T('Сейчас надето|Wearing'),worn.name)+chip(own.size+' / 30')+'</div>'+
  '<p>'+T('Каждый образ включает причёску и наряд. Вкладки меняют только витрину. Достигнув нужного уровня, купите образ за золото, затем нажмите «Надеть».|Each outfit includes a hairstyle and clothing. Tabs only change the preview. Reach the required level, buy the look with gold, then choose Equip.')+'</p>'+
  '<div class="tabs">'+options+'</div>'+(!available?appearance():(sheetFor(hair)?.count!==15&&sheetFor(hair)?empty('Для всех образов загрузите лист из 15 иллюстраций в разделе «Как начисляется опыт».|Upload the full 15-outfit sheet under How XP works.'):'<div class="grid gear">'+cells.join('')+'</div>')));
}
function styleAction(a,key){
 const o=styleOffer(key);
 if(classic||!o||!sheetAvailable(o.hair)||sheetFor(o.hair)&&sheetFor(o.hair).count!==15)return;
 const h=heroData();
 if(a==='wearStyle'){
  if(h.styles.has(key)&&h.style!==key)change({...get('gear'),kind:'gear',id:'gear',style:key});
  return;
 }
 if(h.styles.has(key)||h.level<o.level||h.gold<o.cost)return;
 if(!confirm(o.name+'\n'+T('Купить за ✦ |Buy for ✦ ')+o.cost+'? '+T('Останется ✦ |Remaining ✦ ')+(h.gold-o.cost)))return;
 change({...get('wallet'),kind:'wallet',id:'wallet',styles:[...h.styles,key].filter(k=>k!==startingStyle)});
}

function hasPortrait(){
 return !!activeSheet()||demo&&location.protocol==='file:';
}
function portraitPicker(){
 const loaded=!!validSheet('portrait')||demo&&location.protocol==='file:';
 const label=loaded?'Заменить портрет|Replace portrait':'Загрузить 15 образов|Load all 15 outfits';
 const help=loaded&&(!get('portrait')||get('portrait').count===15)?'Все 15 образов загружены.|All 15 outfits are loaded.':
 'Выберите файл Private/MyElf.png целиком из распакованной папки Dayline. Не загружайте его на GitHub.|Choose the entire Private/MyElf.png sheet from the extracted Dayline folder. Keep it off GitHub.';
 return '<div>'+title(label)+'<p id="portraitHint">'+T(help)+'</p>'+
 (!loaded&&!demo?'<p>'+T('После синхронизации образы появятся на всех ваших устройствах. Первый доступен сразу, остальные открываются с ростом уровня.|Your outfits will sync across devices. The first is available immediately. Level up to unlock more.')+'</p>':'')+
 '<label>MyElf.png<input type="file" id="elfFile" aria-describedby="portraitHint" accept="image/png,image/jpeg,image/webp"></label>'+
 (get('portrait')?btn('delete','Удалить портрет|Remove portrait','portrait','small'):'')+'</div>';
}
function portrait(i,preview=''){
 const sheet=preview?sheetFor(preview):activeSheet();let src=sheet?.picture,old=!!src&&sheet.count!==15;
 const idx=old?oldLooks.filter(n=>n<=i).length-1:i;
 if((preview&&i>0&&src)||/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(src||'')){
  const prop=preview?'--shopElf':'--myElf';
  if(!preview||i===0)root.style.setProperty(prop,"url('"+src+"')");
  src='var('+prop+')'
 }else if(demo&&location.protocol==='file:')src="url('../Private/MyElf.png')";
 else return '<span class="portrait waiting" role="img" aria-label="'+T('Загрузите портрет|Upload portrait')+'">✧</span>';
 const x=old?idx%3*50:idx%5*25,y=old?(idx<3?0:100):Math.floor(idx/5)*50;
 return `<span class="portrait ${old?'legacy':'full'}" role="img" aria-label="${T(outfits[i])}" style="background-image:${src};background-position:${x}% ${y}%"></span>`;
}
function heroMini(){
 if(london)return detective(heroData(),true);
 if(space)return astronaut(heroData(),true);
 const h=heroData();
 return card(`<div class="media compactElf">${hasPortrait()?regalia(h):''}<div class="grow">${title('Путь эльфийки|Elf journey',go('quests',hasPortrait()?'Квесты|Quests':'Загрузить образы|Load outfits','small'))}${chip(T('Уровень |Level ')+h.level)} ${h.xp} XP${classic?'':' · ✦ '+h.gold} ${levelProgress(h,true)}<small>${T(outfits[h.look])}</small></div></div>`)
}
const relics=[
 'Перо павлина|Peacock quill','Песочные часы|Hourglass','Крылатый компас|Winged compass',
 'Книга открытий|Book of discoveries','Астролябия|Astrolabe','Фонарь учёной|Scholar’s lantern',
 'Изумрудный том|Emerald tome','Лунный сапфир|Moon sapphire','Башня знаний|Tower of knowledge',
 'Крылатый сапог|Winged boot','Лист дуба|Oak leaf','Белый олень|White stag',
 'Руна логики|Rune of logic','Золотой питон|Golden python','Механический дракон|Clockwork dragon',
 'Ключ переводчика|Translator’s key','Свиток странствий|Voyager’s scroll','Призма языков|Prism of tongues',
 'Рубиновый дневник|Ruby diary','Чернильница|Inkwell','Огненный феникс|Fire phoenix',
 'Солнечный диск|Sun disk','Жемчужина|Pearl','Опаловая корона|Opal crown',
 'Часы леса|Forest hourglass','Клинки дозора|Watch blades','Корона ветра|Crown of wind',
 'Небесная сфера|Celestial sphere','Звёздная труба|Stargazer’s telescope','Хрустальная башня|Crystal spire',
 'Книга рощи|Grove grimoire','Сова архивов|Archive owl','Дворец рукописей|Palace of manuscripts',
 'Лунный олень|Moon stag','Сапоги ветра|Wind boots','Пегас|Pegasus',
 'Латунный скарабей|Brass scarab','Куб алгоритмов|Algorithm cube','Змей механика|Artificer’s serpent',
 'Лира барда|Bard’s lyre','Раковина эха|Echo shell','Райская птица|Bird of paradise',
 'Печать хрониста|Chronicler’s seal','Свиток памяти|Memory scroll','Древо сказаний|Tree of tales',
 'Небесный лотос|Sky lotus','Звезда луны|Moonstar','Спящий дракон|Slumbering dragon',
 'Замок восьми троп|Castle of eight paths','Кольцо равновесия|Ring of balance'
];
// Original IDs stay fixed. New ranks are appended so stored quest rewards keep their meaning.
const relicGoals=[
 [15,60,180,360,600,1000],[4,12,30,50,80,120],[10,40,110,160,230,300],[10,45,130,180,250,320],
 [120,480,1500,3000,4800,7200],[120,480,1500,3000,4800,7200],[10,35,100,150,210,300],[240,900,3000,4800,7200,10800]
];
function rewardCount(value,target,repeat){
 if(!(target>0)||!Number.isFinite(value))return 0;
 return Math.max(0,Math.min(repeat?Infinity:1,Math.floor(value/target)));
}
const awardText=count=>T('Получено × |Earned × ')+count;
const questMetrics={manual:'Отмечаю сама|Manual count',tasks:'Готовые задачи|Finished tasks',steps:'Подзадачи|Subtasks',science:'Задачи по науке|Research tasks',books:'Завершённые книги|Books finished',pages:'Страницы по записям|Pages logged',films:'Фильмы и сериалы целиком|Completed films and series',activity:'Дни движения|Active days',walk:'Число шагов|Step count',python:'Программирование, мин|Programming, min',languages:'Языки, мин|Languages, min',writing:'Дни в дневнике|Journal days',rest:'Отдых и кино, мин|Leisure and film, min'};
const cadenceTypes={'':'Обычный|Regular',day:'Ежедневный|Daily',week:'Еженедельный|Weekly',epic:'Эпический, связан с проектом|Epic, linked to a project'};
const doneStages=['published','defended','complete'];
const periodKey=c=>c==='week'?monday(today):today;
const routineDone=q=>Array.isArray(q.log)?[...new Set(q.log.filter(x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&x<=today&&date(at(x))===x&&(q.cadence!=='week'||monday(x)===x)))].sort():[];
const routineValue=q=>q.posKey===periodKey(q.cadence)?q.pos||0:routineDone(q).includes(periodKey(q.cadence))?q.target:0;
function epicState(q){
 const p=get(q.project),ts=tasks.filter(t=>t.project===q.project&&!String(t.id).startsWith('due_'));
 return {p,done:ts.filter(t=>t.status==='done').length,total:ts.length,finished:!!p&&doneStages.includes(p.stage)};
}
function syncQuestFields(form){
 const field=name=>form.elements.namedItem(name),type=field('cadence').value,epic=type==='epic';
 for(const [name,show] of Object.entries({cadence:!classic,project:epic,metric:!type,target:!epic,repeat:!type,pos:!epic&&(!!type||field('metric').value==='manual'),begin:!epic,due:!epic})){
  const el=field(name);el.disabled=!show;el.closest('label').hidden=!show;
 }
 field('project').required=epic;
}
function questFields(r,t,due){
 return t+select('cadence','Тип квеста|Quest type',r.cadence||'',cadenceTypes)+select('project','Проект для эпика|Project for an epic',r.project||'',options(all('project'),true),false)+'<small>'+T('Ежедневный и еженедельный квесты отмечаются вручную: прогресс обнуляется каждый период, а награда начисляется за каждый выполненный период. Эпический квест выполнен, когда выбранный проект получает статус завершённого. Для него удобно поставить большую награду и артефакт.|Daily and weekly quests are marked by hand. Progress resets each period and every completed period earns the reward. An epic quest is complete when its project reaches a finished status. Give it a big reward and an artifact.')+'</small>'+pair(select('metric','Что считать|Measure',r.metric||'manual',questMetrics),num('target','Цель|Target',r.target||1,1,10000000))+
 pair(input('begin','Начало|Start',r.begin||today,'date','required'),due)+
 pair(num('reward','Награда, XP|Reward, XP',r.reward||25,1,500),select('relic','Артефакт в награду|Artifact reward',String(r.relic??''),Object.fromEntries([['','Без предмета|No item'],...relics.map((v,i)=>[String(i),london?London.catalog.treasures[i]:space?spaceRelic(i):v])])) )+
 check('repeat','Повторять награду за каждую полную цель|Repeat the reward each time the target is met',r.repeat??!r.id)+
 area('notes','Описание|Description',r.notes)+'<small>'+T('Учитываются записи от даты начала до срока включительно. Вручную можно добавлять по единице. Укажите число уже выполненных шагов для ручного квеста.|Records count from start through the due date. For manual quests, use +1 or enter your current count.')+'</small>'+num('pos','Уже сделано · только вручную|Progress · manual only',r.cadence==='day'||r.cadence==='week'?routineValue(r):r.pos||0,0,10000000);
}
function questValue(q){
 if(q.cadence==='epic')return epicState(q).finished?1:0;
 const start=q.begin||'0001-01-01',end=q.due&&q.due<today?q.due:today;
 if(start>today)return 0;
 const valid=d=>!!d&&d>=start&&d<=end;
 const completed=t=>t.status==='done'&&valid(t.completedDay);
 switch(q.metric){
 case 'tasks':return tasks.filter(completed).length;
 case 'science':return tasks.filter(t=>completed(t)&&isResearch(get(t.project))).length;
 case 'steps':return [...tasks,...goals].flatMap(t=>t.steps||[]).filter(s=>s.done&&valid(s.day)).length;
 case 'books':return books.filter(b=>['finished','heard'].includes(b.status)&&valid(endOfBook(b))).length;
 case 'films':return films.filter(b=>b.status==='finished'&&valid(b.finished)).length;
 case 'pages':return sum(readingSessions().filter(e=>valid(e.day)),'pages');
 case 'activity':return new Set(all('healthlog').filter(e=>e.value>0&&valid(e.day)).map(e=>e.day)).size;
 case 'walk':return sum(all('healthlog').filter(e=>e.exercise==='step'&&valid(e.day)),'value');
 case 'writing':return new Set(all('note').filter(e=>valid(e.day)).map(e=>e.day)).size;
 case 'python':case 'languages':case 'rest':return Math.floor(duration(logs.filter(l=>q.metric==='python'?focusOf(l)==='programming':q.metric==='languages'?['languages','english','french'].includes(focusOf(l)):['rest','watch'].includes(l.cat)),at(start),at(shift(end,1)))/min);
 default:return +q.pos||0;
 }
}
function relicState(i,c,personal){
 const skill=Math.floor((i%24)/3),rank=i%3+(i>=24?3:0);
 const n=i===48?c.wins:i===49?c.seals.length:Math.floor(c.skill[skill]);
 const target=i===48?100:i===49?12:relicGoals[skill][rank];
 const matches=personal.filter(q=>q.relic===String(i)&&q.won);
 const count=rewardCount(n,target,true)+sum(matches,'count');
 return {skill,n,target,custom:matches[0],earned:count>0,count};
}
function relicIcon(i,active=true){
 if(london)return '<span class="ldClue '+(active?'':'dimSpec')+'">'+London.sheet(i)+'</span>';
 if(space)return '<span aria-hidden="true" class="specimen '+(active?'':'dimSpec')+'" style="background-position:'+((i/5|0)*100/9)+'% '+[0,25,48,70.5,95][i%5]+'%"></span>';
 return '<span class="relicIcon gem'+i+(active?' sparkle':' locked')+'" title="'+esc(T(relics[i]))+'" aria-hidden="true"></span>';
}
function customQuests(h){
 const cards=h.personal.map(q=>{
  const manual=q.metric==='manual'&&q.cadence!=='epic',expired=q.due&&q.due<today,can=(!q.begin||q.begin<=today)&&!expired;
  const routine=q.cadence==='day'||q.cadence==='week',epic=q.cadence==='epic',es=epic?epicState(q):null;
  const next=routine?q.target:epic?es.total:q.repeat?(q.count+1)*q.target:q.target,progress=routine?q.value:epic?es.done:q.repeat?q.value%q.target:Math.min(q.value,q.target),shown=epic?es.done:q.value;
  return card('<div class="line">'+(routine?chip(T(cadenceTypes[q.cadence])):'')+chip(q.periodDone?awardText(q.count):expired?T('Срок прошёл|Past due'):routine?awardText(q.count):T(q.cadence?cadenceTypes[q.cadence]:questMetrics[q.metric]),q.periodDone?'ok':expired?'bad':'')+edit(q)+'</div>'+
  '<div class="questline">'+(q.relic!==''&&relics[q.relic]?relicIcon(+q.relic,q.won):'')+'<div class="grow">'+item(q.title,[q.notes,q.due?T('До |Due ')+dstr(q.due,{day:'numeric',month:'short',year:'numeric'}):''].filter(Boolean).join(' · '))+(epic&&!es.total?'':bar(progress,epic?es.total:q.target))+'<small>'+(epic&&!es.total?T('Нет задач|No tasks'):shown+' / '+next)+(epic?' · '+(es.p?esc(es.p.title):T('Проект удалён|Project removed')):'')+' · +'+q.reward+' XP'+(relics[q.relic]?' · '+(space?spaceRelic(+q.relic):T(relics[q.relic])):'')+(q.repeat?' · '+T('Всего |Total ')+q.count*q.reward+' XP':'')+'</small></div></div>'+
  (manual?'<div class="actions">'+(q.value?btn('questMinus','− 1',q.id,'small'):'')+(can&&(routine?q.value<q.target:q.repeat||!q.won)?btn('questPlus','+ 1',q.id,'small'):'')+'</div>':'')+'');
 }).join('');
 return card(title(london?'Личные дела|Personal cases':space?'Личные миссии|Personal missions':'Личные квесты|Personal quests',add('quest','Квест|Quest'))+(cards||empty('Создайте задание и выберите награду. Например, 120 минут программирования за неделю.|Choose a goal and reward. Try 120 minutes of programming in one week.')),'customQuests');
}
function treasure(h){
 const show=filter||'all';
 return card(title(london?'Архив улик|Evidence archive':space?'Находки экспедиции|Expedition finds':'Сокровищница|Treasury',chip(h.collection.filter(s=>s.earned).length+' / '+relics.length))+
 tabs({all:'Все|All',earned:'Получены|Earned',locked:'Ещё закрыты|Locked'},show,'filter')+
 '<p>'+T('Предмет открывается за достижение или за личный квест с этой наградой. Выберите один талисман для портрета.|Reach a milestone or finish a personal quest with this reward. Equip one keepsake on your portrait.')+'</p>'+
 '<div class="treasury">'+(relics.map((name,i)=>{
 const {skill,n,target,earned,custom,count}=h.collection[i];
 if(show==='earned'&&!earned||show==='locked'&&earned)return '';
 const source=i===48?'Недельные квесты|Weekly quests':i===49?'Месячные печати|Monthly seals':skillNames[skill];
 const unit=i>=48?'':T([4,5,7].includes(skill)?' мин| min':[2,3,6].includes(skill)?' дн.| days':' дел| tasks');
 return `<button class="relicCard ${h.talisman===i?'worn':''}" ${earned?'':'disabled'} data-a="talisman" data-id="${i}">${relicIcon(i,earned)}<strong>${london?T(London.catalog.treasures[i]):space?spaceRelic(i):T(name)}</strong><small>${custom?esc(custom.title)+' · '+T('Квест|Quest'):T(source)+' · '+n+' / '+(target*(Math.floor(n/target)+1))+unit}</small>${bar(custom?target:n%target,target)}${earned?chip(awardText(count),'ok'):''}<small>${h.talisman===i?T('Снять|Remove'):earned?T('Надеть|Equip'):T('Закрыто|Locked')}</small></button>`
 }).join('')||empty('Здесь пока нет предметов|No items yet'))+'</div>');
}
function statsPage(h){
 const weekDay=new Date(at(today)).getDay(),late=weekDay===0||weekDay>=3;
 const rows=h.stats.map((x,i)=>row('<strong>'+T(statDefs[i][1])+'</strong> '+chip(T('Ур. |Lv ')+x.level)+'<small>'+T(statDefs[i][2])+' · '+x.points+T(' очк.| pts')+'</small>'+bar(x.points-x.from,x.to-x.from)+(x.tired?'<small>'+T('Отдыхает, роста давно не было|Resting, no growth for a while')+'</small>':''),chip('+'+x[statSpan]+' · '+T(periods[statSpan])))).join('');
 const best=[...h.stats].sort((a,b)=>b.week-a.week)[0],quiet=h.stats.filter(x=>x.week===0&&x.points>0),tired=h.stats.filter(x=>x.tired);
 const weekText=best.week>0?T('На этой неделе сильнее всего растёт характеристика |This week the strongest growth is in ')+'«'+statName(best.id)+'» (+'+best.week+').':T('На этой неделе записей пока нет.|No records this week yet.');
 const quietText=late&&quiet.length?' '+T('Пока без роста |No growth yet in ')+quiet.map(x=>statName(x.id)).join(', ')+'.':'';
 const dropped=h.stats.filter(x=>x.prev>0&&x.week===0&&late).map(x=>statName(x.id));
 const prevText=dropped.length?' '+T('На прошлой неделе рост был у этих характеристик, а на этой нет. |Last week these grew but this week they did not. ')+dropped.join(', ')+'.':'';
 return card(title('Характеристики героя|Hero attributes')+spanControls({day:periods.day,week:periods.week,month:periods.month,year:periods.year},statSpan,'statSpan')+rows+'<small>'+T('Характеристики растут от записей в приложении и открывают особые предметы на вкладке «Снаряжение». Опыт они не меняют.|Attributes grow from records in the app and open special items in Equipment. They do not change XP.')+'</small>','stats')+
  (statSpan==='week'?card(title('Итоги недели|Weekly review')+'<p>'+weekText+quietText+prevText+'</p>','statWeek'):'')+
  card(title('Равновесие|Balance')+(tired.length?tired.map(x=>row('<strong>'+statName(x.id)+'</strong><small>'+T('Последний рост | Last growth ')+x.last+'</small>',btn('restore',h.personal.some(q=>q.recovery===x.id&&(!q.due||q.due>=today))?'Открыть квест|View quest':'Квест восстановления|Recovery quest',x.id,'small'))).join('')+'<small>'+T('Это не штраф, а подсказка. Квест на две отметки в неделю поможет вернуть интерес.|This is a hint, not a penalty. A quest with two marks per week can bring the habit back.')+'</small>':'<p>'+T('Все характеристики в тонусе.|All attributes are in good shape.')+'</p>'),'statBalance');
}
function questPage(){
 if(london)return londonPage(heroData(),sub||"journey");
 if(space)return spacePage(heroData(),sub||'journey');
 const h=heroData(),hasPic=hasPortrait(),tab=sub||'journey';
 const top=(['character','talents','gear','mounts'].includes(tab)&&!classic?'':seasonHero('quests','Путь эльфийки|Elf journey',T('Уровень |Level ')+h.level+'  ·  '+h.xp+' XP'+(classic?'':'  ·  ✦ '+h.gold+T(' золота| gold')),btn('new','Создать квест|New quest','quest','gold','add')))+
 tabs({journey:'Путь|Journey',...(classic?{}:{character:'Персонаж|Character',mounts:'Конюшня|Mounts'}),skills:'Навыки и печати|Skills and seals',...(classic?{}:{stats:'Характеристики|Attributes',talents:'Таланты|Talents'}),relics:'Сокровищница|Treasury',looks:'Образы|Outfits',gear:'Снаряжение|Equipment'},tab,'sub');
 if(tab==='mounts'&&!classic)return top+stablePage(h);
 if(tab==='character'&&!classic)return top+characterPage(h);
 if(tab==='gear'&&!classic)return top+armory(h);
 if(tab==='relics')return top+treasure(h);
 if(tab==='stats')return top+statsPage(h);
 if(tab==='talents')return top+talentPage(h);
 if(tab==='gear'||tab==='skills')return top+journeyExtras(h,tab);
 if(tab==='looks'&&!hasPic)return top+card(portraitPicker()+appearance());
 if(tab==='looks'&&!classic)return top+outfitShop(h);
 if(tab==='looks')return top+card(appearance()+title('Образы героини|Heroine outfits',chip(unlockAt.filter(l=>h.level>=l).length+' / 15'))+'<p>'+T('Новый образ открывается каждые пять уровней. До следующего открытия можно носить любой доступный образ.|A new outfit unlocks every five levels. Choose any available look until the next unlock.')+'</p>'+
 '<div class="grid gear">'+outfits.map((v,i)=>`<button data-a="equip" data-id="${i}" class="${i===h.look?'worn':''}" ${h.level<unlockAt[i]?'disabled':''}>${portrait(i)}<strong>${T(v)}</strong><small>${h.level<unlockAt[i]?T('С уровня |Level ')+unlockAt[i]:h.look===i?T('Надето|Equipped'):T('Надеть|Equip')}</small></button>`).join('')+'</div>');
 const profile=card((hasPic?regalia(h):portraitPicker())+title(T(outfits[h.look]),chip(T('Ур. |Lv ')+h.level))+levelProgress(h)+
 (classic?'':'<p>'+chip('✦ '+h.gold+T(' золота| gold'))+'</p>')+(h.talisman>=0?'<p>'+T('Талисман · |Keepsake · ')+T(relics[h.talisman])+'</p>':''),'profile');
 const badges=card(title('Повторяемые достижения|Recurring milestones',chip(h.earned.length+' / '+h.quests.length))+h.quests.map(([mark,s,v,n,t])=>{
  const count=rewardCount(v,n,true);
  return row('<strong>'+mark+'  '+T(s)+'</strong>'+bar(v%n,n)+'<small>'+T(t)+' · +25 XP · '+v+' / '+(count+1)*n+'</small>',chip(awardText(count),count?'ok':''));
 }).join(''));
 return top+pair(profile,'<div class="questColumn">'+customQuests(h)+(classic?'':streakCard(h))+badges+'</div>','questLayout')+card('<details><summary>'+T('Как начисляется опыт|How XP works')+'</summary><p>'+T('Задача и день активности дают по 10 XP, подзадача, день с записью и 15 минут учёбы по 5 XP. За книгу начисляется 30 XP. Награду за свой квест выбираете вы. Каждое повторное достижение даёт 25 XP, а повторяемый личный квест даёт выбранное число XP за каждую полную цель. Отмена пересчитывает награды. Уровни продолжаются без ограничения.|Tasks and active days earn 10 XP each. Subtasks, journal days and each 15 minutes of study earn 5 XP. A book earns 30 XP. Each recurring milestone awards 25 XP and each full cycle of a repeatable personal quest earns its chosen XP. Undo recalculates rewards. Levels continue indefinitely.')+'</p>'+(classic?'':'<p>'+T('Для каждого повышения нужны семь разных дней активности и опыт. Дни считаются как в серии, но могут идти с перерывами. Первое повышение стоит 400 XP, каждое следующее на 10 XP дороже. Лишний опыт и дни переходят дальше. Купленные образы остаются в гардеробе.|Each level-up needs seven distinct active days and XP. The same days count as in streaks, with gaps allowed. The first level-up costs 400 XP, then 10 XP more each time. Extra days and XP carry over. Purchased outfits stay in your wardrobe.')+'</p>')+(hasPic?portraitPicker():'')+(classic?'':rigPicker())+(!classic&&validSheet('silverPortrait')?'<label>MyElf-Silver.png<input type="file" id="silverFile" accept="image/png,image/jpeg"></label>'+btn('delete','Удалить серебряный лист|Remove silver sheet','silverPortrait','small'):'')+'</details>');
}

const stickers=['','🐉','📚','🗝️','🦉','🧙‍♀️','🌙','⚔️','🪶','🔮','🧭','🪄','🌿','⭐','🐾','🫖','🧝🏻‍♀️','🏰','🕯️'];
const stickerHTML=r=>stickers.includes(r.sticker)?r.sticker:'';
function journalNew(){
 return head(page,folderButton()+add('note','Запись|Entry'))+(all('note').sort((a,b)=>b.day.localeCompare(a.day)).map(r=>card(chip(dstr(r.day,{day:'numeric',month:'long',year:'numeric'}))+chip(T(moods[r.mood]))+titlePlain(stickerHTML(r)+' '+r.title,edit(r))+'<p>'+esc(r.notes)+'</p>'+attachments(r))).join('')||empty('Запишите, чем запомнился день.|Capture a memory from today.'));
}
function driveURL(value,folder=false){
 try{
  const u=new URL(value);
  if(u.origin!=='https://drive.google.com'||u.username||u.password)return;
  const path=folder?/^\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)\/?$/:/^\/file\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/(?:view|preview|edit))?\/?$/;
  const id=u.pathname.match(path)?.[1]||(!folder&&u.pathname==='/open'&&u.searchParams.get('id'));
  if(!id||!/^[\w-]{5,200}$/.test(id))return;
  const key=u.searchParams.get('resourcekey'),query=key?'?resourcekey='+encodeURIComponent(key):'';
  const base='https://drive.google.com/file/d/'+id;
  return {id,view:folder?u.href:base+'/view'+query,preview:base+'/preview'+query};
 }catch{return}
}
function safeDrive(url){return !!driveURL(url)}
function folderButton(){
 const folder=driveURL(get('drivePrefs')?.folder,true);
 return folder?'<a class="folderLink" href="'+esc(folder.view)+'" target="_blank" rel="noopener noreferrer">'+T('Папка дневника|Journal folder')+'</a>':'';
}
function attachmentName(x,i){return x.name||T(x.audio?'Аудио|Audio':'Фото|Photo')+' · '+(i+1)}
function inlineMedia(x,i){
 const file=driveURL(x.url);
 if(!file)return '';
 const local=previews.get(file.id)?.url,name=esc(attachmentName(x,i));
 if(local)return x.audio?'<audio controls preload="metadata" aria-label="'+name+'" src="'+esc(local)+'"></audio>':'<img loading="lazy" alt="'+name+'" src="'+esc(local)+'">';
 return '<iframe data-drive loading="lazy" title="'+name+'" referrerpolicy="no-referrer" src="'+esc(file.preview)+'"></iframe><small>'+T('Если файл не виден, проверьте аккаунт Google и доступ к файлу.|If the preview is unavailable, check your Google account and file access.')+'</small>';
}
function attachments(r){
 return (r.files||[]).map((x,i)=>{
  const file=driveURL(x.url);
  if(!file)return '';
  const shown=!!x.uploaded;
  const toggle=btn('preview',shown?'Скрыть|Hide':x.audio?'Слушать|Listen':'Посмотреть|View',r.id,'small').replace('data-a=', 'data-index="'+i+'" data-a=');
  const load=x.uploaded&&!previews.has(file.id)?btn('readMedia','Открыть через Google|Load with Google',file.id,'small'):'';
  return '<div class="driveFile '+(x.audio?'sound':'picture')+'">'+row(item(attachmentName(x,i)),toggle+load+'<a target="_blank" rel="noopener noreferrer" href="'+esc(file.view)+'">'+T('Открыть на Диске|Open in Drive')+'</a>')+'<div class="driveFrame">'+(shown?inlineMedia(x,i):'')+'</div></div>';
 }).join('');
}
function preview(r,el){
 const i=+el.dataset.index,x=r.files[i],file=driveURL(x?.url);
 if(!file)return;
 const target=el.closest('.driveFile').querySelector('.driveFrame'),show=!target.firstChild;
 target.innerHTML=show?inlineMedia(x,i):'';
 el.textContent=T(show?'Скрыть|Hide':x.audio?'Слушать|Listen':'Посмотреть|View');
}
function journalFields(r){
 return `<div class="stickers">${stickers.map((s,i)=>`<label><input type="radio" name="sticker" value="${s}" ${stickerHTML(r)===s?'checked':''}><span>${s||'×'}</span></label>`).join('')}</div>`+
 (r.files||[]).map((f,i)=>check('drop'+i,T('Отвязать |Detach ')+esc(attachmentName(f,i)),false)).join('')+
 '<div class="upload">'+(demo?T('В демо доступны только ссылки.|Demo supports links only.'):btn('drive','Загрузить фото или аудио|Upload photo or audio','','primary','add')+
 '<small>'+T('Выберите аккаунт Google и папку. Файлы останутся на Диске, даже если отменить запись.|Choose a Google account and folder. Files remain on Drive even if you cancel this entry.')+'</small><div id="attached" role="status"></div>')+'</div>'+
 '<details><summary>'+T('Прикрепить по ссылке с Диска|Attach from a Drive link')+'</summary>'+folderButton()+
 '<small>'+T('Вставьте по одной ссылке на файл в каждой строке.|Paste one file link per line.')+'</small>'+
 area('driveLink','Фото · ссылки Google Диска|Photos · Google Drive links')+area('driveAudio','Аудио · ссылки Google Диска|Audio · Google Drive links')+'</details>';
}

let vault=null,vaultTimeout,locking=0,driveWindow=null;
function lock(){
 clearTimeout(vaultTimeout);vault=null;locking++;
 if(modal.dataset.secure){modal.close();modal.innerHTML='';delete modal.dataset.secure}
}
function refreshLock(){if(vault){clearTimeout(vaultTimeout);vaultTimeout=setTimeout(lock,120000)}}
function sealedScreen(){
 lock();modal.dataset.secure='true';
 const doc=get('vault'),run=locking;
 show('Личный сейф|Personal vault',`<form id="unlock" autocomplete="off"><p>${T('Мастер-фраза хранится только у вас. Восстановить её через Firebase нельзя. Для критически важных паролей рекомендуем специализированный менеджер паролей.|Only you know the master passphrase. Firebase cannot recover it. Use a dedicated password manager for critical credentials.')}</p>
 ${input('phrase',doc?'Мастер-фраза|Master passphrase':'Новая мастер-фраза · от 16 символов|New passphrase · 16 characters minimum','','password','required minlength="16" autocomplete="off"')}
 ${doc?'':input('again','Повторите фразу|Repeat passphrase','','password','required autocomplete="off"')}
 <button class="primary">${T(doc?'Открыть|Unlock':'Создать сейф|Create vault')}</button><small role="alert"></small></form>`);
 const form=$('#unlock');
 form.onsubmit=async e=>{
  e.preventDefault();const password=form.elements.phrase.value;
  if(!doc&&password!==form.elements.again.value){form.querySelector('small').textContent=T('Фразы не совпадают|Passphrases do not match');return}
  form.reset();
  try{
   const next=await VaultCodec.unlock(password,doc);
   if(run!==locking||!modal.open||!ready)return;
   vault={...next,version:doc?.data};refreshLock();
   if(!doc){await saveVault([]);return}
   vaultList()
  }catch{form.querySelector('small').textContent=T('Не удалось открыть. Проверьте фразу и защищённое соединение.|Cannot unlock. Check passphrase and HTTPS.')}
 }
}
function vaultList(){
 if(!vault)return;refreshLock();
 show('Личный сейф|Personal vault',btn('secretNew','Запись|Entry','','primary','add')+btn('lock','Закрыть сейф|Lock')+
 vault.items.map((v,i)=>row(item(v.title),btn('secretEdit','Открыть|Open',String(i)))).join('')+'<small>'+T('Блокируется через две минуты бездействия или при уходе с вкладки.|Locks after two idle minutes or when you leave this tab.')+'</small>');
}
function editSecret(i){
 if(!vault)return;const r=vault.items[i]||{};
 show('Защищённая запись|Secure entry',`<form id="secret" autocomplete="off">${input('label','Название|Title',r.title,'text','required maxlength="160"')}${input('account','Логин|Login',r.account)}${input('key','Пароль|Password',r.key,'password','autocomplete="new-password"') }${btn('peek','Показать / скрыть|Show / hide')}${area('details','Важные сведения|Private details',r.details)}
 <div class="actions">${i>=0?btn('secretRemove','Удалить|Delete',String(i),'danger'):''}${btn('vaultList','Назад|Back')}<button class="primary">${T('Сохранить и закрыть|Save and lock')}</button></div><small role="alert"></small></form>`);
 $('#secret').onsubmit=e=>{
  e.preventDefault();if(!vault)return;const f=e.target.elements,items=[...vault.items];
  items[i<0?items.length:i]={title:f.label.value,account:f.account.value,key:f.key.value,details:f.details.value};
  saveVault(items)
 };
}
async function saveVault(items){
 if(!vault)return;
 const owner=vault,doc=await VaultCodec.seal(items,owner.key,owner.salt);
 if(vault!==owner)return;
 if(get('vault')?.data!==owner.version){lock();toast('Сейф изменён. Откройте его заново.|Vault changed. Please reopen.');return}
 if(doc.data.length>850000){modal.querySelector('[role=alert]').textContent=T('Сейф заполнен|Vault full');return}
 lock();change(doc)
}
function notesPage(){
 return head(page,add('memo','Заметка|Note'))+card(title('Личный сейф|Personal vault',btn('vault',get('vault')?'Открыть|Unlock':'Создать|Create','','primary'))+
 '<p>'+T('Для паролей и важных данных используйте сейф. Обычные заметки включаются в резервную копию открытым текстом.|Use the vault for passwords and private data. Normal notes are included in plain text backups.')+'</p>'+
 (demo?chip(T('Демо · используйте только вымышленные данные|Demo · use fictitious entries only'),'bad'):get('vault')?btn('vaultBackup','Скачать зашифрованную копию|Download encrypted backup'):`<label>${T('Восстановить зашифрованный сейф|Restore encrypted vault')}<input type="file" id="restoreVault" accept=".json"></label>`))+
 searchBar()+`<div class="pair memos">${all('memo').filter(x=>(x.title+' '+x.notes).toLowerCase().includes(search.toLowerCase())).sort((a,b)=>Number(b.pin)-Number(a.pin)||b.updated-a.updated).map(x=>card(titlePlain((x.pin?'✦ ':'')+x.title,edit(x))+'<p>'+esc(x.notes)+'</p>'+link(x.link))).join('')}</div>`;
}
modal.addEventListener('cancel',lock);
modal.addEventListener('close',()=>{
 if(drivePopup.form&&!modal.open){
  if(driveWindow&&!driveWindow.closed)driveWindow.close();
  drivePopup.form=null;driveWindow=null;
 }
});
modal.addEventListener('input',refreshLock);modal.addEventListener('click',refreshLock);
document.addEventListener('visibilitychange',()=>{if(document.hidden)lock()});
window.addEventListener('pagehide',lock);
// Public identifier of the Dayline Journal web client. Only the Google window handles OAuth.
const journalClient='729499219020-munoljpliclbcbdmcfebg8i2s73usrvg.apps.googleusercontent.com';
function driveClient(){return get('drivePrefs')?.client||journalClient}
const previews=new Map();
function clearMedia(){
 for(const p of previews.values())URL.revokeObjectURL(p.url);
 previews.clear();
 if(driveWindow&&!driveWindow.closed)driveWindow.close();
 driveWindow=null;drivePopup.form=null;drivePopup.read='';
}
function rememberMedia(id,file){
 if(!(file instanceof Blob)||!file.size||file.size>25000000||!/^(image|audio)\//.test(file.type))return;
 if(previews.has(id))URL.revokeObjectURL(previews.get(id).url);
 previews.set(id,{url:URL.createObjectURL(file),size:file.size});
 let memory=[...previews.values()].reduce((s,p)=>s+p.size,0);
 for(const [key,p] of previews){
  if(memory<=75000000)break;
  if(key!==id){memory-=p.size;URL.revokeObjectURL(p.url);previews.delete(key)}
 }
}
function drivePopup(read=''){
 const f=read?null:$('#edit');
 if((!f&&!read)||demo||!ready)return;
 if(driveWindow&&!driveWindow.closed){driveWindow.focus();return}
 drivePopup.form=f;drivePopup.read=read;
 driveWindow=window.open('./drive.html?v=5.1','_blank','width=740,height=760');
 if(!driveWindow)toast('Разрешите всплывающие окна|Allow popups');
}
window.addEventListener('message',e=>{
 if(!ready||demo||e.origin!==location.origin||!driveWindow||e.source!==driveWindow||e.data?.app!=='dayline-drive')return;
 const f=drivePopup.form,read=drivePopup.read,{type,id,file,folder}=e.data;
 if(!read&&(!modal.open||$('#edit')!==f))return;
 const prefs=get('drivePrefs');
 if(type==='ready'){
  driveWindow.postMessage({app:'dayline-upload',lang,dark,client:driveClient(),read,folder:f?._folder||driveURL(prefs?.folder,true)?.id||''},location.origin);
  return;
 }
 if(!/^[\w-]{5,200}$/.test(id))return;
 if(read){
  if(type==='read'&&read===id){
   rememberMedia(id,file);render();
  }
  return;
 }
 if(type!=='uploaded'||!/^[\w-]{5,200}$/.test(folder))return;
 const url='https://drive.google.com/file/d/'+id+'/view';
 rememberMedia(id,file);
 f._files ||= [];
 if(!f._files.some(x=>x.url===url))f._files.push({url,name:String(e.data.name||'').slice(0,250),audio:!!e.data.audio,uploaded:true});
 f._folder=folder;
 $('#attached').innerHTML=f._files.map((x,i)=>'<div class="driveFrame">'+inlineMedia(x,i)+'</div><small>'+esc(x.name)+'</small>').join('')+
 '<strong>'+T('Уже на Диске. Сохраните запись дневника.|Uploaded to Drive. Save this journal entry.')+'</strong>';
});

// Lifetime level, independent skill trees, rotating weekly goals and monthly seals.
const unlockAt=seq(15).map(i=>1+5*i);
// Levels use cumulative XP and unique activity dates. Missed days never reset either gate.
const daysPerLevel=7,levelsPerPoint=3;
const threshold=l=>{
 const n=l-1;
 return classic?100*n+5*n*(n-1)/2:400*n+10*n*(n-1)/2;
};
function journeyLevel(xp,days=Infinity){
 const start=classic?100:400,step=classic?5:10,b=start-step/2;
 const byXP=1+Math.floor((Math.sqrt(b*b+2*step*xp)-b)/step);
 return classic?byXP:Math.min(byXP,1+Math.floor(days/daysPerLevel));
}
const talentPoints=level=>Math.min(talentNodes.length*talentMax,Math.floor((level-1)/levelsPerPoint));
function levelProgress(h,compact=false){
 const lo=threshold(h.level),hi=threshold(h.level+1),x=Math.max(0,hi-h.xp);
 const byXP=Math.min(1,(h.xp-lo)/(hi-lo)),left=Math.max(0,h.level*daysPerLevel-h.chronicle.daysActive);
 if(classic)return bar(h.xp-lo,hi-lo)+(compact?'':'<small>'+x+T(' XP до следующего уровня| XP to level up')+'</small>');
 const byDays=Math.min(1,1-left/daysPerLevel);
 const tip=[x?x+' XP':'',left?T('Дни активности · |Active days · ')+left:''].filter(Boolean).join(' · ');
 if(compact)return bar(Math.min(byXP,byDays),1)+'<small>'+T('Осталось · |Remaining · ')+tip+'</small>';
 const meter=(name,ratio,remaining)=>'<div class="levelMeter"><small>'+name+'</small><strong>'+(remaining||'✓')+'</strong></div>'+bar(ratio,1);
 return '<div class="levelRoad"><strong>'+T('До уровня |To level ')+(h.level+1)+'</strong>'+
  meter(T('Осталось XP|XP remaining'),byXP,x)+meter(T('Дней активности осталось|Active days remaining'),byDays,left)+'</div>';
}
const skillNames=['Дела|Tasks','Наука|Research','Чтение|Books','Движение|Movement','Программирование|Programming','Языки|Languages','Дневник|Journal','Отдых|Leisure'];
// Five attributes grow from existing records. They never add XP, so levels stay well defined.
const statDefs=[
 ['mind','Интеллект|Intellect','Наука, чтение, программирование и языки|Research, reading, programming and languages'],
 ['body','Стойкость|Endurance','Движение и спорт|Movement and sport'],
 ['wisdom','Мудрость|Wisdom','Дневник и отдых|Journal and rest'],
 ['charm','Харизма|Charisma','Занятия, лекции и встречи|Classes, lectures and meetings'],
 ['will','Воля|Willpower','Дела, подзадачи и недельные квесты|Tasks, subtasks and weekly quests']
];
const statPoints=(sk,ev,extra)=>[sk[1]*3+sk[2]*4+Math.floor(sk[4]/30)*2+Math.floor(sk[5]/30)*2,sk[3]*4,sk[6]*4+Math.floor(sk[7]/60),ev*3,sk[0]*2+extra].map(Math.floor);
const statNeed=l=>5*l*(l-1),statLevel=p=>Math.floor((1+Math.sqrt(1+p/1.25))/2);
const statName=id=>T(statDefs.find(d=>d[0]===id)[1]);
// Items that also open when an attribute reaches a level, even before the hero level.
const statGates={'weapon:2':['body',3],'weapon:3':['body',5],'weapon:4':['mind',5],'weapon:5':['will',6],'weapon:8':['will',9],'weapon:10':['wisdom',10],
 'charm:1':['mind',3],'charm:3':['will',4],'charm:5':['charm',8],'charm:8':['wisdom',6],'charm:9':['mind',10],
 'friend:1':['mind',4],'friend:3':['body',4],'friend:5':['charm',5],'friend:7':['wisdom',5],'friend:8':['will',8],'friend:11':['body',12],
 'scene:6':['charm',4],'scene:7':['mind',6],'scene:8':['wisdom',6],'scene:9':['body',4]};
const streakSteps=[[3,15],[7,40],[14,80],[30,200],[60,400],[100,800]];
function streakCard(h){
 const s=h.chronicle.streak,next=streakSteps.find(([n])=>n>s.current);
 return card(title('Серия дней|Day streak',chip('✦ '+s.current+T(' дн.| days')))+
  bar(s.current,next?next[0]:Math.max(1,s.current))+
  '<small>'+(next?T('До следующей награды ещё |Until the next reward ')+(next[0]-s.current)+T(' дн. · +| days · +')+next[1]+' XP':T('В этой серии получены все награды|Every reward reached in this streak'))+' · '+T('Рекорд |Best ')+s.best+T(' дн.| days')+'</small>'+
  streakSteps.map(([n,xp],i)=>row('<strong>'+n+T(' дн. подряд| days in a row')+'</strong>',chip(awardText(s.hits[i]),s.hits[i]?'ok':'')+chip('+'+xp+' XP'))).join('')+
  '<p>'+T('День идёт в серию, если в нём есть любая запись. Это выполненная задача или подзадача, учёба, чтение, движение, заметка в дневнике, время в таймере или отметка ежедневного квеста. Если сегодня записей ещё нет, серия не прерывается до конца дня. Каждая достигнутая отметка серии даёт опыт один раз за серию.|A day counts if it has any record. That means a finished task or subtask, study, reading, movement, a journal note, tracked time or a daily quest mark. If nothing is recorded today yet, the streak holds until the day ends. Each milestone pays XP once per streak.')+'</p>','streakCard');
}
function chronicle(){
 const weeks=new Map(),months=new Map(),skill=skillNames.map(()=>0),days=new Map(),week=monday(today),active=new Set();
 function score(d,i,n){
  if(!d||d>today||!n||!/^\d{4}-\d\d-\d\d$/.test(d))return;
  active.add(d);
  const w=monday(d),month=d.slice(0,7);if(!weeks.has(w))weeks.set(w,skillNames.map(()=>0));weeks.get(w)[i]+=n;skill[i]+=n;
  if(!days.has(d))days.set(d,skillNames.map(()=>0));days.get(d)[i]+=n;
  if(!months.has(month))months.set(month,new Set());months.get(month).add(i);
 }
 for(const t of tasks.filter(t=>t.status==='done'))score(t.completedDay,isResearch(get(t.project))?1:0,1);
 for(const g of [...goals,...tasks])for(const step of g.steps||[])if(step.done)score(step.day,isResearch(get(g.project))?1:0,1);
 const pages=all('progress').filter(e=>get(e.book)?.kind==='book');
 for(const day of new Set(pages.map(e=>e.day).concat(books.filter(b=>['finished','heard'].includes(b.status)).map(b=>b.finished))))score(day,2,1);
 for(const day of new Set(all('healthlog').filter(e=>e.value>0).map(e=>e.day)))score(day,3,1);
 for(const day of new Set(all('note').map(e=>e.day)))score(day,6,1);
 for(const [idx,keys] of [[4,['python']],[5,['languages']],[7,['rest','watch']]]){
  for(const seg of Engine.merge(logs.filter(l=>idx===4?focusOf(l)==='programming':idx===5?['languages','english','french'].includes(focusOf(l)):keys.includes(l.cat)))){
   for(let d=date(seg.start),n=0;at(d)<seg.end&&n<3660;d=shift(d,1),n++)
    score(d,idx,(Math.min(seg.end,at(shift(d,1)))-Math.max(seg.start,at(d)))/min);
  }
 }
 const sportDays=new Set(),sportIds=new Set(categories.filter(c=>categoryArea(c)==='health').map(c=>c.id));
 for(const l of logs)if(l.end>l.start){
  for(let d=date(l.start),n=0;at(d)<l.end&&n<3660;d=shift(d,1),n++){
   active.add(d);if(sportIds.has(l.cat))sportDays.add(d);
  }
 }
 // Past work events (classes, lectures, consultations) feed Charisma.
 const eventsByDay=new Map();
 for(const e of (agenda||[]))if(e.work&&!e.allDay&&(e.end||e.start)<=Date.now()){
  const d=date(e.start);eventsByDay.set(d,(eventsByDay.get(d)||0)+1);active.add(d);
 }
 for(const q of all('quest'))if(q.cadence==='day')for(const d of routineDone(q))if(d<=today)active.add(d);
 const runs=[];let run=[];
 for(const d of [...active].sort()){if(run.length&&shift(run.at(-1),1)===d)run.push(d);else{if(run.length)runs.push(run);run=[d]}}
 if(run.length)runs.push(run);
 const lastRun=runs.at(-1),streak={
  current:lastRun&&[today,shift(today,-1)].includes(lastRun.at(-1))?lastRun.length:0,
  best:Math.max(0,...runs.map(r=>r.length)),
  hits:streakSteps.map(([n])=>runs.filter(r=>r.length>=n).length),
  bonus:runs.reduce((t,r)=>t+streakSteps.reduce((a,[n,xp])=>a+(r.length>=n?xp:0),0),0)
 };
 const targetsFor=w=>[4,1,2,3,30,40,2,60].map((v,i)=>v+(Math.floor(at(w,'12:00')/(7*86400000))+i)%3*Math.ceil(v*.25));
 const weekly=weeks.get(week)||skillNames.map(()=>0),weeklyTargets=targetsFor(week);
 const times=skillNames.map(()=>0);
 for(const [w,r] of weeks){const goals=targetsFor(w);r.forEach((v,i)=>{if(v>=goals[i])times[i]++})}
 const wins=times.reduce((a,b)=>a+b,0);
 const seals=[...months].filter(([,set])=>set.size>=4).map(([m])=>m).sort();
 // Count point changes on the day the threshold was crossed, including across week boundaries.
 const blank=()=>statDefs.map(()=>0),stats={total:blank(),day:blank(),month:blank(),year:blank(),week:blank(),prev:blank(),last:statDefs.map(()=>'')};
 const runningSkills=skillNames.map(()=>0),monthSkills=new Set();
 let w,month,totals,limits,ev=0,extra=0;
 const previous=shift(week,-7);
 for(const d of [...new Set([...days.keys(),...eventsByDay.keys(),...sportDays])].sort()){
  const key=monday(d);
  if(w!==key){w=key;totals=skillNames.map(()=>0);limits=targetsFor(w)}
  if(month!==d.slice(0,7)){month=d.slice(0,7);monthSkills.clear()}
  (days.get(d)||[]).forEach((value,i)=>{
   if(!value)return;
   if(!monthSkills.has(i)&&monthSkills.size===3)extra+=10;
   monthSkills.add(i);
   if(totals[i]<limits[i]&&totals[i]+value>=limits[i])extra+=3;
   totals[i]+=value;runningSkills[i]+=value;
  });
  if(sportDays.has(d)&&!days.get(d)?.[3])runningSkills[3]++;
  ev+=eventsByDay.get(d)||0;
  const next=statPoints(runningSkills,ev,extra);
  next.forEach((v,i)=>{
   const gain=v-stats.total[i];if(gain>0)stats.last[i]=d;
   if(d===selectedDay())stats.day[i]+=gain;
   if(d.slice(0,7)===today.slice(0,7))stats.month[i]+=gain;
   if(d.slice(0,4)===today.slice(0,4))stats.year[i]+=gain;
   if(w===week)stats.week[i]+=gain;
   if(w===previous)stats.prev[i]+=gain;
  });
  stats.total=next;
 }
 return {weekly,weeklyTargets,skill,seals,wins,times,months,streak,stats,daysActive:active.size,bonus:wins*20+seals.length*80+(classic?0:streak.bonus)};
}
const gearMap={
 weapon:['Перо|Quill','Кинжал|Dagger','Лук|Bow','Меч|Sword','Посох|Staff','Клинки|Blades','Копьё зари|Dawn spear','Серп луны|Moonsickle','Арбалет|Crossbow','Молот рун|Rune hammer','Звёздный жезл|Star wand','Клинок дракона|Dragonblade'],
 charm:['Луна|Moon','Звезда|Star','Кристалл|Crystal','Ключ|Key','Комета|Comet','Корона|Crown','Золотой лист|Golden leaf','Кольцо прилива|Tide ring','Лотос|Lotus','Око небес|Sky eye','Янтарное солнце|Amber sun','Вечное пламя|Eternal flame'],
 friend:['Дракон|Dragon','Совёнок|Owlet','Лисёнок|Fox kit','Волк|Wolf','Воронёнок|Raven chick','Единорог|Unicorn','Рысёнок|Lynx kitten','Олень|Stag','Орлёнок|Eaglet','Пантера|Panther','Пегас|Pegasus','Фениксёнок|Baby phoenix'],
 scene:['Лес|Forest','Ночь|Night','Рассвет|Dawn','Север|North','Сумерки|Dusk','Золото|Gold','Водопад|Waterfall','Обсерватория|Observatory','Архив|Archives','Поляна|Glade','Аврора|Aurora','Вечный рассвет|Eternal dawn']};
const marks={weapon:['🪶','🗡️','🏹','⚔️','🪄','⚔','➳','☾','➶','⚒','⚚','🗡'],charm:['☽','✦','💎','🗝️','☄','♛','🍂','💍','🪷','🧿','☀','🔥'],friend:['🐉','🦉','🦊','🐺','🐦‍⬛','🦄','🐾','🦌','🦅','🐈‍⬛','🪽','🐦‍🔥']};
const slots={weapon:'Оружие|Weapon',charm:'Амулет|Amulet',friend:'Спутник|Companion',scene:'Фон и рамка|Backdrop and frame'};
// Original thresholds for classic mode and previously priced items.
function artifactLevel(slot,index){
 if(index===0)return 1;
 if(!Number.isInteger(index)||index<1||index>11||!Number.isInteger(slot)||slot<0||slot>3)return Infinity;
 return [2,3,4,6,8,10,13,15,17,20,22,25,28,31,34,37,40,44,47,50][(index-1)*4+slot]??(51+(index-6)*4+slot);
}
// Character uses one fixed, transparent rig. Style sheets stay independent.
const armor={
 head:['Диадема|Circlet',0,9,0],shoulders:['Наплечники|Pauldrons',1,10,1],chest:['Кираса|Cuirass',5,14,1],
 arms:['Наручи|Bracers',2,11,4],boots:['Сапоги|Boots',6,15,4],cape:['Плащ|Cloak',4,13,2],
 belt:['Пояс|Belt',3,12,1],ring:['Кольцо|Ring',7,7,3]
};
const gearSlots={head:armor.head[0],shoulders:armor.shoulders[0],chest:armor.chest[0],arms:armor.arms[0],boots:armor.boots[0],charm:slots.charm,cape:armor.cape[0],belt:armor.belt[0],ring:armor.ring[0],weapon:slots.weapon,friend:'Питомцы|Pets',scene:'Место|Location',tome:'Книги|Books'};
// Each closed book has a full cover in the shop and a spine facing out in the hand.
const tomes=[{relic:6,level:12,stat:2},{relic:18,level:18,stat:4}];
const places=['glade','stars','vale','glade','study','glade','vale','stars','study','glade','stars','vale','gallery'];
// Keep 6.1 wallet keys. Mounts are selected independently of the paper doll and outfits.
const mounts=[0,3,5,7,9,10,12,13,14,15,16,17],pets=[1,2,4,6,8,11];
const isMount=o=>o?.slot==='friend'&&mounts.includes(o.j);
const isPet=o=>o?.slot==='friend'&&pets.includes(o.j);
// Minimum travel days, distinct active weeks and hours. Gold may replace only the hours.
const rideGoals={
 3:[8,3,15],7:[18,6,36],13:[28,10,60],5:[42,14,90],
 15:[60,19,130],9:[80,25,170],12:[100,32,220],10:[125,40,280],
 14:[155,49,345],0:[185,58,420],16:[215,68,500],17:[250,80,600]
};
const previousHours={0:120,3:8,5:40,7:20,9:60,10:90};
const newSteeds=['Грифон рассвета|Dawn griffin','Снежный барс|Snow leopard','Нефритовый цилинь|Jade qilin','Бурый страж|Brown sentinel','Аметистовая виверна|Amethyst wyvern','Жар-птица|Firebird'];
function rideProgress(travel,j){
 const [days,weeks,hours]=rideGoals[j];
 const eligible=travel.days>=days&&travel.weeks>=weeks;
 return {eligible,earned:eligible&&travel.minutes>=hours*60,days,weeks,hours};
}
function previousMounts(h){
 return Object.keys(previousHours).map(Number).filter(j=>{
  const o=findMount(j),gate=statGates[o.key];
  return get('gear')?.mount===j||h.bought.includes(o.key)||h.level>=o.level||
   h.travel.minutes>=previousHours[j]*60||!!(gate&&h.stats.find(s=>s.id===gate[0])?.level>=gate[1]);
 });
}
// Capture old automatic unlocks only once, on a server-confirmed snapshot.
// No prices, purchases, activity logs or gear are rewritten.
let savingLegacy=false;
function preserveStable(){
 if(demo||!ready||savingLegacy||get('stableLegacy')||sync!=='saved')return;
 calc();
 const mode=classic;
 let unlocked;
 try{classic=false;unlocked=previousMounts(heroData())}finally{classic=mode}
 savingLegacy=true;
 Cloud.save([{kind:'stableLegacy',id:'stableLegacy',unlocked}])
 .catch(()=>toast('Не удалось сохранить прежнюю конюшню. Проверьте подключение.|Could not save your previous stable. Check your connection.'))
 .finally(()=>{savingLegacy=false});
}
function travelCalendar(trips){
 const spans=Engine.merge(trips),byDay=new Map();
 for(const span of spans){
  for(let d=date(span.start),n=0;at(d)<span.end&&n<3660;d=shift(d,1),n++){
   const ms=Math.min(span.end,at(shift(d,1)))-Math.max(span.start,at(d));
   byDay.set(d,(byDay.get(d)||0)+ms);
  }
 }
 const days=[...byDay].filter(([,ms])=>ms>=20*min).map(([d])=>d);
 return {days:days.length,weeks:new Set(days.map(monday)).size};
}

const findMount=j=>Number.isInteger(j)&&mounts.includes(j)?catalog.get('friend:'+j):null;
function activeMount(h){
 const o=findMount(london?get('gear')?.londonRide:get('gear')?.mount);
 return !classic&&o&&owns(h,o.key)?o:null;
}
function rideStamp(cat,start){
 if(london&&cat==='road'){
  const since=get('gear')?.londonSince,o=activeMount(heroData());
  return o&&since&&start>=since?{ride:o.j,rideSince:since,londonTrip:true}:{};
 }
 if(space&&cat==='road'){
  const since=get('gear')?.flightSince;
  if(!since||start<since)return {};
  const i=selectedSpace(heroData(),'ship');
  return i<0?{}:{ride:flightIds[i],rideSince:since,flight:true};
 }
 if(classic||cat!=='road'||!get('gear')?.mountSince||start<get('gear').mountSince)return {};
 const o=activeMount(heroData());
 return o?{ride:o.j,rideSince:get('gear').mountSince}:{};
}
function tagTrip(o,r){
 if(o.cat!=='road'){delete o.londonTrip;delete o.flight;delete o.ride;delete o.rideSince;return}
 // An old trip stays unmounted even when its notes are edited.
 if(!r.id||r.cat!=='road')Object.assign(o,rideStamp(o.cat,o.start));
}
function travelStats(){
 const trips=records.filter(l=>l.cat==='road'&&l.end>l.start&&l.end<=now);
 const minutes=Math.floor(duration(trips)/min);
 if(classic)return {minutes,xp:0};
 // Count real time once even if two intervals overlap. Split by local calendar day.
 const days=new Map();
 const spans=trips.filter(l=>findMount(l.ride)&&l.rideSince>0).map(l=>({start:Math.max(l.start,l.rideSince),end:l.end}));
 for(const s of Engine.merge(spans)){
  for(let d=date(s.start),i=0;at(d)<s.end&&i<3660;i++,d=shift(d,1)){
   const ms=Math.min(s.end,at(shift(d,1)))-Math.max(s.start,at(d));
   days.set(d,(days.get(d)||0)+ms);
  }
 }
 const xp=[...days.values()].reduce((v,ms)=>v+Math.min(12,2*Math.floor(ms/(30*min))),0);
 return {minutes,xp,...travelCalendar(trips)};
}
function creatureArt(o){
 const ride=isMount(o),extra=ride&&o.j>=12,i=extra?o.j-12:(ride?mounts:pets).indexOf(o.j);
 // The transparent gutter is slightly above the midline in both sheets.
 const split=extra?493:ride?489:472,top=i<3?0:split,height=i<3?split:1024-split;
 return `<i class="piece creature ${extra?'steed rareSteed':ride?'steed':'pet'}" aria-hidden="true" style="--aspect:${512/height};background-size:300% ${102400/height}%;background-position:${i%3*50}% ${top?100:0}%"></i>`;
}
function stablePage(h){
 const current=space?findMount(flightIds[selectedSpace(h,'ship')]):activeMount(h),travel=h.travel;
 const list=mounts.map(findMount).sort((a,b)=>rideGoals[a.j][1]-rideGoals[b.j][1]);
 const have=list.filter(o=>owns(h,o.key)).length;
 const cards=list.map(o=>{
  const own=owns(h,o.key),selected=current===o,cost=itemPrice(o.key);
  const progress=rideProgress(travel,o.j);
  const requirements=[[T('Дни|Days'),travel.days,progress.days],[T('Недели|Weeks'),travel.weeks,progress.weeks],[T('Часы|Hours'),Math.floor(travel.minutes/60),progress.hours]]
   .map(([name,value,goal])=>'<div class="rideGoal"><span>'+name+'</span>'+bar(value,goal)+'<span>'+Math.min(value,goal)+' / '+goal+'</span></div>').join('');
  return `<article class="steedCard ${own?'acquired':'unowned'} ${selected?'saddled':''}">
   <div class="meadow">${jewel(o)}</div><h2>${gearName(o)}</h2>
   ${own?`<small>${selected?T('В пути с вами|Your travel companion'):(space?h.cargo.includes('ship-'+flightIds.indexOf(o.j)):(london?h.ldOwned:h.bought).includes(o.key))?T('Куплено|Purchased'):T('Заработано|Earned')}</small>
   ${btn('ride',london?(selected?'Идти пешком|Walk':'Выбрать|Select'):space?(selected?'В ангар|Dock':'Выбрать корабль|Select ship'):selected?'Оставить в конюшне|Return to stable':'Взять в путь|Select mount',o.key,selected?'':'gold')}`:
   `<div class="rideGoals">${requirements}</div>
   <button data-a="buy" data-id="${o.key}" ${!progress.eligible||h.gold<cost?'disabled':''}>${T('Купить|Buy')} · ✦ ${cost}</button>`}
  </article>`;
 }).join('');
 return `<section class="parchment bazaar stable"><div class="line"><h2>${T(london?'Транспорт|Transport':space?'Ангар|Hangar':'Эльфийская конюшня|Elven stables')} · ${have}/${list.length}</h2><b>✦ ${h.gold} ${T('золота|gold')}</b></div>
 <div class="trail"><strong>${current?gearName(current):T(space?'Без корабля|No ship':'Пешком|On foot')}</strong>
 <span>${T('В дороге|Travel')} · ${dur(travel.minutes*min)}</span><span>${T('Дней |Days ')+travel.days} · ${T('Недель |Weeks ')+travel.weeks}</span><span>+${travel.xp} XP</span></div>
 <p>${T(london?'День в пути засчитывается за 20 минут. Наберите дни и недели для покупки или выполните все три условия для бесплатного открытия.|Travel for 20 minutes to count a day. Meet the day and week targets to buy, or all three to unlock for free.':space?'День засчитывается от 20 минут в дороге. Наберите дни и недели для покупки. Выполните также норму часов, чтобы получить корабль бесплатно.|Travel for at least 20 minutes in a day. Meet day and week targets to buy a ship or meet all three targets to earn it.':'Каждый день с 20 минутами в «Дороге» засчитывается один раз. В зачёт идёт каждая неделя с таким днём. Дни и недели обязательны даже для покупки. Наберите ещё и нужное число часов, чтобы получить маунта бесплатно.|Each day with at least 20 minutes in Travel counts once. Each week with such a day counts once. Both targets apply to purchases too. Meet the hours target as well to earn the mount for free.')}</p>
 <small>${T(london?'Выберите транспорт до поездки. Каждые 30 минут дают 2 XP, до 12 XP в день на все миры.|Select transport before travelling. Earn 2 XP per 30 minutes, up to 12 XP daily across all worlds.':space?'Выберите корабль до поездки. За каждые 30 минут начисляется 2 XP, до 12 XP в день на все миры.|Select a ship before travel. Earn 2 XP per 30 minutes, up to 12 XP per day across all worlds.':'Выберите маунта до поездки. Каждые 30 минут с ним дают 2 XP, до 12 XP в день. Учитываются завершённые таймеры и ручные записи.|Choose a mount before the trip. Every 30 minutes riding earns 2 XP, up to 12 XP a day. Completed timers and manual entries count.')}</small>
 <div class="mountGrid">${cards}</div><div class="bagFoot">${btn('sub','Персонаж|Character','character')}${go('time',nav.time)}</div></section>`;
}


const inventoryList=[];
function register(slot,j,name,level,art,stat,shift=0){
 const rank=level>=45?3:level>=20?2:level>=5?1:0;
 const bonus=statDefs.map((_,i)=>i===stat?1+rank*2+Math.floor(level/12):0);
 inventoryList.push({slot,j,name,level,art,shift,rank,bonus,key:slot+':'+j});
}
for(const [i,[k,names]] of Object.entries(gearMap).entries()){
 names.forEach((name,j)=>{
  const art={friend:[16,17,18,32,33,34,35,36,37,38,39,19],weapon:[40,41,23,42,22,42,43,44,45,46,21,47],charm:seq(12).map(n=>48+n)}[k]?.[j];
  const level=j===0?{weapon:2,charm:6,friend:56,scene:1}[k]:artifactLevel(i,j);
  register(k,j,name,level,art,[0,2,3,-1][i],k==='scene'?[0,0,0,65,30,295,150,55,0,315,275,250][j]:j===5&&k==='weapon'?75:0);
 });
}
register('weapon',12,'Посох леса|Forest staff',7,20,2);
register('weapon',13,'Лунный посох|Moonstaff',24,21,0,12);
register('scene',12,'Лунная библиотека|Moonlit library',1,null,-1);
const firstArmor={head:4,shoulders:6,chest:7,arms:5,boots:3,cape:8,belt:4,ring:9};
for(const [i,[k,[label,gold,silver,stat]]] of Object.entries(armor).entries()){
 ['Лес|Woodland','Лунный свет|Moonlight','Аметист|Amethyst','Пламя|Ember'].forEach((set,j)=>{
  const name=[0,1].map(n=>label.split('|')[n]+' · '+set.split('|')[n]).join('|');
  register(k,j,name,[firstArmor[k],5+i*2,24+i*3,50+i*3][j],j===1||j===2?silver:gold,(stat+(j===2?2:0))%5,k==='ring'?[0,120,190,-72][j]:[0,0,55,-38][j]);
 });
}
tomes.forEach(({relic,level,stat},j)=>register('tome',j,relics[relic],level,relic,stat));
newSteeds.forEach((name,i)=>register('friend',12+i,name,[85,62,100,72,115,130][i],null,-1));
const catalog=new Map(inventoryList.map(o=>[o.key,o]));
const owns=(h,key)=>london?londonOwns(h,key):space?orbitalOwns(h,key):catalog.has(key)&&(h.open.includes(key)||(!isMount(catalog.get(key))&&catalog.get(key).level<=h.level));
const itemPrice=key=>{const l=catalog.get(key)?.level;return l>1?l*30:0};
const rigSlots=Object.keys(gearSlots);
function loadout(h,saved=flightGear()){
 return Object.fromEntries(rigSlots.map(k=>{
  const j=saved[k],start=k==='scene'?12:-1;
  if(classic)return [k,Number.isInteger(j)&&j>=0&&j<12&&h.level>=artifactLevel(Object.keys(slots).indexOf(k),j)?j:0];
  const o=Number.isInteger(j)?catalog.get(k+':'+j):null;
  return [k,o&&!isMount(o)&&owns(h,o.key)?j:start];
 }));
}
const selectedGear=(v,k)=>catalog.get(k+':'+v[k]);
const bonuses=v=>statDefs.map((_,i)=>rigSlots.reduce((s,k)=>s+(selectedGear(v,k)?.bonus[i]||0),0));
const savedSets=()=>{const sets=flightGear().sets;return Array.isArray(sets)?sets.filter(s=>typeof s?.name==='string'&&s.items&&typeof s.items==='object'):[]};
let fitting=null,zoom='',shopSlot='head';
function resetFit(){fitting=null;zoom=''}
const changedSlots=(v,next)=>rigSlots.filter(s=>next[s]!==v[s]);
function fitState(h,v){
 if(!fitting)return v;
 // Draft contains slot changes only. Always re-check the latest ownership.
 return loadout(h,{...v,...fitting.patch});
}
function wear(values){resetFit();change({...get('gear'),kind:'gear',id:'gear',...values})}
function fitAction(a,k){
 const h=heroData(),v=loadout(h),o=catalog.get(k),sets=savedSets();
 if(classic)return;
 if(a==='fit'){
  if(!o||isMount(o)||!owns(h,k))return;
  const next=fitState(h,v),remove=next[o.slot]===o.j&&o.slot!=='scene';
  const patch={...fitting?.patch,[o.slot]:remove?-1:o.j};
  if(patch[o.slot]===v[o.slot])delete patch[o.slot];
  fitting=Object.keys(patch).length?{patch,key:k,remove}:null;
  zoom='';sub='character';
 }else if(a==='baseFit'){
  const basic=loadout(h,{scene:v.scene});
  fitting={patch:basic,name:T('Базовый комплект|Basic outfit')};zoom='';
 }else if(a==='keepFit'){
  if(!fitting)return;
  const next=fitState(h,v);
  if(!Object.entries(fitting.patch).every(([slot,j])=>next[slot]===j))return toast('Часть набора недоступна|Some items are unavailable');
  return fitWear(fitting.patch);
 }else if(a==='saveSet'){
  const name=$('#setName').value.trim().slice(0,40);
  if(!name||fitting)return;
  const prev=sets.find(s=>s.name===name);
  if(prev&&!confirm(T('Заменить комплект?|Replace saved set?')))return;
  return fitWear({sets:[...sets.filter(s=>s.name!==name),{name,items:v}]});
 }else if(a==='loadSet'||a==='dropSet'){
  const set=sets.find(s=>s.name===k);if(!set)return;
  if(a==='dropSet'){if(confirm(T('Удалить комплект?|Delete saved set?')))fitWear({sets:sets.filter(s=>s!==set)});return}
  // A 6.1 set may contain a riding animal. Keep the stable selection separate.
  const patch=Object.fromEntries(rigSlots.map(slot=>[slot,set.items[slot]??(slot==='scene'?12:-1)]));
  if(findMount(patch.friend))patch.friend=-1;
  fitting={patch,name:set.name};zoom='';
 }else if(a==='zoomFit')zoom=zoom?'':(['ring','boots','grip'].includes(k)?k:'head');
 else if(a==='shopSlot'&&Object.hasOwn(gearSlots,k))shopSlot=k;
 else if(a==='cancelFit')resetFit();
 render();
 if(a==='fit'||a==='loadSet'||a==='zoomFit'||a==='baseFit')$('.fittingRoom')?.scrollIntoView?.({block:'start'});
}


// Sprite windows are inset per object to keep neighbouring artwork out of the frame.
const cropBoxes=[
 [3,30,110,58],[121,5,106,106],[261,2,54,109],[347,26,109,76],
 [1,117,112,109],[136,116,72,111],[250,117,68,109],[351,128,100,84],
 [11,234,96,109],[117,254,112,61],[234,234,108,106],[374,231,57,110],
 [3,375,111,69],[116,346,114,110],[253,345,71,110],[369,346,64,110],
 [12,7,103,106],[128,6,86,106],[242,3,95,111],[346,1,113,113],
 [21,118,74,111],[132,117,79,112],[247,116,81,113],[363,116,78,112]
];
function sprite(n,deg=0){
 if(london)return London.sheet((n+50)%50);
 if(space)return orbitalIcon('tools',26+((n-24)%10+10)%10);
 const [x,y,w,h]=n>=48?[n%4*115+2,Math.floor((n-48)/4)*460/3+1,111,150]:cropBoxes[n]||[n%4*115+1,Math.floor(n%16/4)*115+1,113,113];
 const file=['items','magic','more','pendants'][Math.floor(n/16)];
 return `<i class="piece" aria-hidden="true" style="--aspect:${w/h};background-image:url(assets/${file}.webp);background-size:${46000/w}% ${46000/h}%;background-position:${x*100/(460-w)}% ${y*100/(460-h)}%;filter:hue-rotate(${deg}deg)"></i>`;
}
const sceneStyle=o=>london?London.scene(o.j):space?portStyle(o.j):`background-image:url(assets/${places[o.j]}.webp);filter:hue-rotate(${o.shift}deg)`;
const jewel=o=>london?London.icon(o):space?orbitalJewel(o):o.slot==='tome'?`<i class="piece bookCover gem${o.art}" aria-hidden="true"></i>`:o.slot==='friend'?creatureArt(o):o.slot==='scene'?`<i class="piece place" style="${sceneStyle(o)}"></i>`:sprite(o.art,o.shift);
const tier=o=>T(['Обычный|Common','Редкий|Rare','Эпический|Epic','Легендарный|Legendary'][o.rank]);
const effects=o=>o.bonus.map((v,i)=>v?'+'+v+' '+T(statDefs[i][1]):'').filter(Boolean).join(' · ');
function slotButton(o,worn=false){
 const tip=[Object.hasOwn(armor,o.slot)?null:T(slotNames()[o.slot]),gearName(o),tier(o),effects(o),worn?T('Надето|Equipped'):''].filter(Boolean).join(' · ');
 return `<button type="button" class="socket q${o.rank}${worn?' hasGear':''}${fitting?.key===o.key?' inspecting':''}" title="${esc(tip)}" aria-label="${esc(tip)}" data-a="fit" data-id="${o.key}">${jewel(o)}</button>`;
}
function privateRig(){
 const r=get('characterPortrait');
 if(r?.kind==='portrait'&&typeof r.picture==='string'&&/^data:image\/(webp|png);base64,[A-Za-z0-9+/]+=*$/.test(r.picture))return r.picture;
 return demo&&location.protocol==='file:'?'../Private/Character.png':'';
}
const rigPicker=()=>`<label>${T('Фигура для примерки|Fitting model')} · Private/Character.png<input type="file" id="characterFile" accept="image/png"></label>`;
async function saveRig(file){
 if(get('characterPortrait')&&!confirm(T('Заменить фигуру для примерки?|Replace the fitting model?')))return;
 if(!file||file.size>15e6||file.type!=='image/png')return toast('Выберите Character.png|Choose Character.png');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  if(Math.abs(img.width/img.height-2/3)>.002||img.height<900)throw Error();
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  for(const size of [1440,1200,960,810]){
   c.height=size;c.width=size*2/3;ctx.drawImage(img,0,0,c.width,size);
   if(ctx.getImageData(1,1,1,1).data[3]>15)throw Error();
   const picture=c.toDataURL('image/webp',.94);
   if(picture.length<=870000&&ready){change({kind:'portrait',id:'characterPortrait',picture});return}
  }
  throw Error();
 }catch{toast('Нужен оригинал Private/Character.png. Попробуйте Chrome.|Use the original Private/Character.png. Try Chrome.')}
 finally{URL.revokeObjectURL(url)}
}
function drawElf(v){
 const src=privateRig();
 if(!src)return `<div class="needElf">${rigPicker()}<small>${T('Загрузите файл один раз. Он останется в личном хранилище.|Load once. Your illustration stays in private storage.')}</small></div>`;
 root.style?.setProperty('--rig',"url('"+src+"')");
 const layer=(key,x,y,w,h,angle=0,flip=false,extra='')=>{
  const o=selectedGear(v,key);
  return o?`<span class="part layer-${key} ${extra}" style="left:${x/5.333333}%;top:${y/8}%;width:${w/5.333333}%;height:${h/8}%;transform:rotate(${angle}deg) scaleX(${flip?-1:1})">${jewel(o)}${key==='head'?jewel(o):''}</span>`:'';
 };
 const j=v.weapon,staff=[4,10,12,13].includes(j);
 let weapon=j===-1?'<span class="shaft walkingStick"></span>':'';
 if(staff)weapon='<span class="shaft"></span>'+layer('weapon',43,32,94,152,0,false,'enchanted');
 else if(j===0)weapon=layer('weapon',47.3,25,103,198,0,false,'heldQuill');
 else if(j===2){
  // Rotated 78×112 atlas crop. Its leather grip is (+14.75,−10)
  // from centre after reflection and rotation. The palm is (89.5,241).
  const s=2.64;
  weapon=layer('weapon',89.5-(39+14.75)*s,241-(56-10)*s,78*s,112*s,30,true,'heldBow');
 }
 else if(j===6)weapon=layer('weapon',14,14,152,742);
 else if(j===8)weapon=layer('weapon',-20,55,218,237);
 else if([1,3,5,11].includes(j))weapon=layer('weapon',33,j===1?195:170,113,j===1?266:380)+(j===5?layer('weapon',277,239,94,320,26,true):'');
 else if(j>=0)weapon=layer('weapon',12,20,155,262);
 // Body coordinates use an 800-unit height. The feet have different angles and depths.
 const rim=k=>selectedGear(v,k)?.art===armor[k][2]?'moonRim':'sunRim';
 const boots=rim('boots'),silver=boots==='moonRim';
 const leftBoot=layer('boots',silver?135:129,584,silver?92:100,204,1,false,boots);
 const rightBoot=layer('boots',silver?279:272,589,silver?92:100,211,-1,true,boots);
 const companion=selectedGear(v,'friend'),book=selectedGear(v,'tome');
 // Keep the thumb behind the spine and re-draw only the fingers above it.
 const held=book?layer('tome',370.5,378,27,110,7,false,'spine'+book.j)+'<span class="overBook"></span>':'';
 return `<div class="doll zoom-${zoom}" aria-hidden="true">
 ${layer('cape',62,123,405,627)}${weapon}<span class="baseElf${leftBoot?' fittedFeet':''}"></span>
 ${j===0?'<span class="quillGrip"></span>':''}
 ${leftBoot}${rightBoot}
 ${layer('chest',202,106,136,208,0,false,rim('chest'))}${layer('belt',214,229,112,65,0,false,rim('belt'))}
 ${layer('shoulders',164,119,78,72,-6,false,rim('shoulders'))}${layer('shoulders',302,121,71,69,8,true,rim('shoulders'))}
 ${layer('arms',111,217,46,79,100,false,rim('arms'))}${layer('arms',351,258,45,103,-19,false,rim('arms'))}
 ${layer('head',246,16,76,22,-4,false,rim('head'))}${layer('charm',241,122,61,83)}
 ${held}
 ${layer('ring',391.5,389,10.5,9,16,false,'enchanted')}
 ${isPet(companion)&&!zoom?layer('friend',340,612,168,168,0,false,'companion familiar'):''}
 </div>`;
}
function roomScene(h,v){
 const column=(a,b)=>rigSlots.slice(a,b).map(k=>{
  const o=selectedGear(v,k);
  const tip=T(slotNames()[k])+(fitting&&Object.hasOwn(fitting.patch,k)?T(' · вернуть| · undo removal'):T(' · свободно| · empty'));
  return o?slotButton(o):`<button class="socket vacant" title="${tip}" aria-label="${tip}" data-a="pickSlot" data-id="${k}">${jewel(catalog.get(k+':0'))}</button>`;
 }).join('');
 const owned=inventoryList.filter(o=>!isMount(o)&&owns(h,o.key));
 const money=T(' золота| gold'),count=owned.length;
 return `<div class="parchment stage">
 <div class="gallery"><div class="landscape" style="${sceneStyle(selectedGear(v,'scene'))}"></div>
 <div class="embers">${seq(15).map(i=>`<i style="left:${(i*41+8)%91+4}%;top:${(i*17+10)%80+8}%;animation-delay:-${i*.39}s"></i>`).join('')}</div>
 <div class="characterName"><h1>${esc(preferences.name||'Olto')}</h1>${T('Уровень |Level ')}${h.level} · ${T(london?'Частный детектив|Private detective':space?'Космонавт-исследователь|Space Scientist':'Эльфийка-учёная|Elven Scholar')}</div>
 ${london?londonDoll(h,v,zoom):space?spaceDoll(h,v):drawElf(v)}
 <div class="rack leftRack">${column(0,5)}</div><div class="rack rightRack">${column(5,10)}</div>
 <div class="zoomKeys">${zoom?btn('zoomFit','Во весь рост|Full view'):['head','grip','ring','boots'].map((k,i)=>btn('zoomFit',['Портрет|Portrait','В руке|Grip',selectedGear(v,'tome')?(london?'Блокнот|Notebook':space?'Планшет|Tablet':'Книга|Book'):'Кольцо|Ring',london?'Ботинки|Boots':'Сапоги|Boots'][i],k)).join('')}</div>
 </div>
 <div class="bag"><div class="bagHead"><b>${T('Инвентарь|Inventory')} · ${count}</b><span>✦ ${h.gold}${money}</span></div>
 <small>${T('Нажмите на надетую вещь, чтобы снять её. Примерьте несколько вещей и сохраните выбор.|Tap equipped gear to remove it. Try several changes and save them together.')}</small>
 <div class="owned">${owned.map(o=>slotButton(o,v[o.slot]===o.j)).join('')}</div>
 <div class="bagFoot">${fitting?'':btn('baseFit','Базовый комплект|Basic outfit','','small')}${fitting?'':btn('pickSlot',slotNames().tome,'tome','small')}${fitting?'':btn('pickSlot',slotNames().friend,'friend','small')}${fitting?fitButtons(loadout(h),v):btn('sub','Лавка снаряжения|Equipment shop','gear','small')+btn('sub','Образы|Outfits','looks','small')}</div></div></div>`;
}

function fitButtons(v,next){
 const invalid=Object.entries(fitting.patch).some(([slot,j])=>next[slot]!==j);
 return (invalid?T('Часть набора недоступна|Some items are unavailable'):changedSlots(v,next).length?btn('keepFit','Сохранить|Apply changes','','gold'):'')+btn('cancelFit','Отмена|Cancel');
}
function fittingPanel(v,next){
 const changes=changedSlots(v,next),before=bonuses(v),delta=bonuses(next).map((n,i)=>n-before[i]);
 const summary=changes.map(k=>{
  const to=selectedGear(next,k),from=selectedGear(v,k);
  return '<small>'+(to?'+ ':'− ')+esc(gearName(to||from))+'</small>';
 }).join('');
 return `<section class="parchment compare" aria-live="polite">
 <h2>${fitting.name?esc(fitting.name):T('Примерка|Equipment preview')}</h2>
 ${summary||'<small>'+T('Без изменений|No changes')+'</small>'}
 ${delta.map((d,i)=>d?`<span class="${d>0?'plus':'minus'}">${T(statDefs[i][1])} ${d>0?'+':''}${d} </span>`:'').join('')}
 <div class="tabs">${fitButtons(v,next)}</div></section>`;
}
function characterPage(h){
 const v=loadout(h),next=fitState(h,v);
 const b=bonuses(next),t=h.talents;
 const meter=(key,n,m)=>`<div class="line"><small>${T(key)}</small><span>${Math.min(n,m)} / ${m}</span></div>${bar(n,m)}`;
 const groups=talentTree.map(({id,name},i)=>`<button data-a="sub" data-id="talents" title="${T(name)}">${talentIcon(id)}${T(['Наука|Research','Слово и код|Word & code','Порядок|Order'][i])}<small>${t.branch[id]} / ${nodesOf(talentTree[i]).length*talentMax}</small></button>`).join('');
 return `<div class="fittingRoom">${roomScene(h,next)}
 <aside class="panels">
 ${fitting?fittingPanel(v,next):''}
 <section class="parchment progressPanel"><h2>${T('До уровня |To level ')}${h.level+1}</h2>
 ${meter('Опыт|Experience',h.xp-threshold(h.level),threshold(h.level+1)-threshold(h.level))}
 ${meter('Дни активности|Active days',Math.max(0,h.chronicle.daysActive-(h.level-1)*daysPerLevel),daysPerLevel)}${powerBars(today)}</section>
 <section class="parchment"><h2>${T('Характеристики|Attributes')}</h2>
 <table class="numbersGear"><thead><tr><th></th><th>${T('База|Base')}</th><th>${T('Вещи|Gear')}</th><th>${T('Всего|Total')}</th></tr></thead><tbody>
 ${h.stats.map((s,i)=>`<tr><th>${talentIcon(['academic','vigor','chronicler','linguist','persist'][i])}${T(statDefs[i][1])}</th><td>${s.points}</td><td class="plus">+${b[i]}</td><td>${s.points+b[i]}</td></tr>`).join('')}</tbody></table>
 <small>${T('Бонусы вещей не влияют на XP и открытие наград.|Gear bonuses do not affect XP or unlocks.')}</small></section>
 ${fitting?'':`<section class="parchment"><div class="line"><h2>${T('Таланты|Talents')}</h2><span>${T('Очки · |Points · ')}${t.points}</span></div><div class="schools">${groups}</div>${btn('sub','Древо талантов|View talent tree','talents','treeLink')}</section>`}
 </aside></div>
 <section class="parchment favorites"><h2>${T('Мои комплекты|Favorite sets')}</h2>
 ${fitting?'':`<div class="tabs"><input id="setName" maxlength="40" aria-label="${T('Название комплекта|Set name')}" placeholder="${T('Название комплекта|Set name')}">${btn('saveSet','Сохранить комплект|Save current set')}</div>`}
 ${savedSets().map(s=>`<div class="line"><strong>${esc(s.name)}</strong><div class="actions">${btn('loadSet','Примерить|Try on',s.name)}${btn('dropSet','Удалить|Delete',s.name)}</div></div>`).join('')}</section>`;
}
function armory(h){
 const v=loadout(h);
 return `<section class="parchment bazaar"><div class="line"><h2>${T('Лавка снаряжения|Equipment shop')}</h2><b>✦ ${h.gold}</b></div>
 <p>${T('Предмет можно заработать или купить заранее. Уровень героини и уровни характеристик учитываются отдельно.|Earn gear or buy it early. Hero levels and attribute levels are counted separately.')}</p>
 ${tabs(slotNames(),shopSlot,'shopSlot')}
 ${shopSlot==='tome'?'<p>'+T(london?'Блокнот можно получить за чтение или ведение дневника. Во второй руке можно держать лупу, зонт или фотоаппарат.|Earn a notebook by reading or journaling. Carry a magnifier, umbrella or camera in the other hand.':space?'Планшет в одной руке, инструмент в другой. Находки открывают планшеты бесплатно.|Carry a tablet opposite your tool. Expedition finds also unlock tablets.':'Героиня держит закрытую книгу в руке с кольцом. Оружие остаётся в другой руке. Книги, полученные в сокровищнице, уже доступны бесплатно. Покупка открывает только предмет экипировки.|Your character carries a closed book in her ring hand and keeps her weapon in the other. Books earned in the treasury are already available for free. Buying a book unlocks the equipment only.')+'</p>':''}
 <div class="market">${inventoryList.filter(o=>o.slot===shopSlot&&!isMount(o)).map(o=>{
 const own=owns(h,o.key),gate=statGates[o.key],cost=itemPrice(o.key);
 const reward=o.slot==='tome'&&h.collection[o.art];
 return `<article class="${own?'acquired':'unowned'}"><span class="socket q${o.rank}">${jewel(o)}</span><strong>${gearName(o)}</strong>
 <small>${tier(o)} · ${effects(o)||T('Пейзаж|Scenery')}</small>
 ${reward&&!own?'<small>'+T(o.j===0?'Дни чтения|Reading days':'Дни с записями в дневнике|Journal days')+' · '+reward.n+' / '+reward.target+T(' или| or')+'</small>':''}
 ${own?btn('fit',v[o.slot]===o.j?'Надето|Equipped':'Примерить|Try on',o.key):`<small>${T('Уровень |Level ')}${o.level}${gate?T(' или | or ')+statName(gate[0])+' '+gate[1]:''}</small><button data-a="buy" data-id="${o.key}" ${cost>h.gold?'disabled':''}>${T('Купить|Buy')} · ✦ ${cost}</button>`}</article>`;
 }).join('')}</div>${btn('sub','Мой персонаж|My character','character','treeLink')}</section>`;
}
let focusTalent='';
function talentPage(h){
 const t=h.talents,spent=t.spent+t.points;
 const nodeTile=node=>{
  const {key,title,goals,what}=node,rank=t.ranks[key],goal=goals[Math.min(rank,2)],value=t.metrics[key]||0;
  const locked=!rank,can=canStudy(t,node),full=rank===3;
  const info=T(what)+' · '+value+' / '+goal;
  return `<button type="button" class="runeNode ${rank?'learnt':''} ${can?'available':''} ${locked?'dormant':''}" data-a="inspectTalent" data-id="${key}" title="${esc(info)}" aria-pressed="${focusTalent===key}">
  <span class="runeArt">${talentIcon(key)}<b>${rank}/3</b></span><strong>${T(title)}</strong>
  <small>${full?T('Максимум|Max'):value+' / '+goal}</small>${bar(value,goal)}</button>`;
 };
 const detail=node=>{
  const {key,title,what,parent,stream,goals}=node,rank=t.ranks[key],value=t.metrics[key]||0,goal=goals[rank],can=canStudy(t,node);
  const requires=!rank&&parent&&!t.ranks[parent]?T('Сначала изучите «|First learn “')+T(talentNodes.find(n=>n.key===parent).title)+T('»|”'):'';
  const need=[requires,value<goal?T('Осталось · |Remaining · ')+(goal-value):'',t.points?'':T('Нужно одно очко|Needs one point')].filter(Boolean).join(' · ');
  return `<section class="studyInfo"><b>${T(title)} · ${rank}/3</b><small>${T(what)} · ${value}${goal?' / '+goal:''}</small>
  <small>${T('Бонус|Bonus')} +${t.gains[key]} XP · ${stream?T('+10% за ранг|+10% per rank'):T('Ранги дают 5, 15 и 30 XP|Ranks give 5, 15 and 30 XP')}</small>
  ${rank===3?T('Максимум|Max'):can?btn('talent','Изучить за 1 очко|Learn for 1 point',key,'gold small'):'<small>'+need+'</small>'}</section>`;
 };
 const branches=talentTree.map((b,i)=>`<section class="parchment branch" style="--shine:${['#75c6ff','#de92ff','#ffd383'][i]}">
 ${talentIcon(b.id)}<h2>${T(b.name)}</h2><b>${t.branch[b.id]} / ${nodesOf(b).length*3}</b>
 ${b.paths.map(({label,nodes})=>{
  const picked=nodes.find(node=>node.key===focusTalent);
  return `<div class="runePath ${t.ranks[nodes[0].key]?'lit':''}"><h3>${T(label)}</h3>
   ${nodeTile(nodes[0])}<div class="fork">${nodes.slice(1).map(nodeTile).join('')}</div>
   ${picked?detail(picked):''}</div>`;
 }).join('')}</section>`).join('');
 return `<div class="treePage"><section class="parchment"><div class="line"><h1>${T('Древо талантов|Talent tree')}</h1>${btn('sub','Персонаж|Character','character')}</div>
 <b>${T('Свободные очки · |Available points · ')}${t.points}　✦　+${t.bonus} XP</b>
 <p>${T('Нажмите на значок, чтобы увидеть условие и изучить талант. Первый ранг верхнего таланта открывает две специализации. Одно очко даётся за три повышения уровня.|Select an icon to see its requirements and learn the talent. The first rank in a path opens two specialisations. Earn one point every three level-ups.')}</p>
 ${spent<talentNodes.length*3?T('Следующее очко на уровне |Next point at level ')+(1+levelsPerPoint*(spent+1)):''} ${t.spent?btn('talentReset','Сбросить таланты|Reset talents','','small'):''}</section>
 <div class="branches">${branches}</div></div>`;
}

function regalia(h){
 const v=loadout(h);
 return `<div class="regalia tone${v.scene}">${portrait(h.look)}${h.talisman>=0?relicIcon(h.talisman):""}<div class="sigils">${Object.keys(marks).filter(k=>v[k]>=0).map(k=>`<span title="${T(selectedGear(v,k).name)}">${marks[k][v[k]]||'⚚'}</span>`).join('')}</div></div>`;
}
function journeyExtras(h,tab){
 const c=h.chronicle,v=loadout(h),w=monday(today),m=today.slice(0,7);
 if(tab==='gear')return card(title('Артефакты и спутники|Artifacts and companions',classic?'':chip('✦ '+h.gold+T(' золота| gold')))+`<div class="pair">${Object.keys(slots).map((k,i)=>`<div><strong>${T(slots[k])}</strong><div class="tabs">${gearMap[k].map((name,j)=>{
 const l=artifactLevel(i,j),own=h.level>=l||h.open.includes(k+':'+j),gate=!classic&&statGates[k+':'+j],cost=itemPrice(k+':'+j);return `<div class="shopItem"><button data-a="artifact" data-id="${k}" data-index="${j}" class="equipmentOption ${v[k]===j?'selected':''}" ${own?'':'disabled'}>${k==='scene'?'<i class="frameSample tone'+j+'"></i>':marks[k][j]} ${T(name)} ${own?'':'· '+T('ур. |Lv ')+l+(gate?' · '+statName(gate[0])+' '+gate[1]:'')}</button>${own||classic?'':'<button class="small" type="button" data-a="buy" data-id="'+k+':'+j+'" '+(cost>h.gold?'disabled':'')+'>'+T('Купить|Buy')+' · ✦ '+cost+'</button>'}</div>`}).join('')}</div></div>`).join('')}</div><small>${classic?'':T('Лавка образов и снаряжение используют общий кошелёк. Дополнительные предметы видны на рамке героини. Доступное золото равно половине XP за вычетом покупок. Предмет стоит 30 золота за каждый требуемый уровень. Покупки сохраняются при уменьшении XP.|Outfits and equipment share a wallet. Equipment appears on the portrait frame. Available gold is half your XP minus purchases. Each required level costs 30 gold. Purchases stay unlocked if XP decreases.')}</small>`);
 return card(title('Квесты недели · навыки|Weekly quests · skills',chip(dstr(w)+' – '+dstr(shift(w,6))))+
 `<div class="pair">${skillNames.map((s,i)=>{
 const time=[4,5,7].includes(i),unit=time?T(' мин| min'):[2,3,6].includes(i)?T(' дн.| days'):T(' дел| tasks');
 const rank=1+Math.floor(c.skill[i]/[10,3,7,7,120,120,7,180][i]);
 return row(item(T(s)+' · '+T('ранг |rank ')+rank,Math.floor(c.weekly[i])+' / '+c.weeklyTargets[i]+unit+' · '+awardText(c.times[i]))+bar(c.weekly[i],c.weeklyTargets[i]),chip(c.weekly[i]>=c.weeklyTargets[i]?'✓ +20 XP':'+20 XP',c.weekly[i]>=c.weeklyTargets[i]?'ok':''))
 }).join('')}</div><p>${T('Дела включают подзадачи. Наука учитывает задачи по диссертации и статьям. Чтение, движение и дневник считаются по дням с записями. Учёба и отдых учитываются по таймерам.|Tasks include subtasks. Research counts thesis and paper tasks. Reading, movement and journal count active days. Study and leisure use tracked minutes.')}</p>`)+
 card(title('Печати года|Yearly seals',chip((c.months.get(m)?.size||0)+' / 4'))+
 `<p>${T('Получите 80 XP за месяц с записями в четырёх разных сферах. Уровни не ограничены.|Earn 80 XP for activity in four areas in a month. Levels have no cap.')}</p><div class="seals">${seq(12).map(i=>{const key=today.slice(0,5)+pad(i+1);return `<div class="${c.seals.includes(key)?'earned':''}"><b>${'✦✧❖✺❈☀✹❂✵✶✷❄'[i]}</b><small>${dstr(key+'-01',{month:'short'})}</small></div>`}).join('')}</div>`);
}


// London shares XP, skills and coins. The ledger, outfits, evidence pin and transport are world-specific.
const londonPrice=k=>itemPrice(k)||London.catalog.looks.find(o=>o.key===k)?.cost||0;
function londonPurchases(){
 const ids=get('wallet')?.london;
 return [...new Set(Array.isArray(ids)?ids:[])].filter(k=>typeof k==='string'&&londonPrice(k)>0);
}
function londonOwns(h,k){
 const o=catalog.get(k);
 if(!o)return false;
 if(h.ldOwned.includes(k))return true;
 if(isMount(o))return rideProgress(h.travel,o.j).earned;
 const gate=statGates[k];
 return o.level<=h.level||!!(gate&&h.stats.find(s=>s.id===gate[0])?.level>=gate[1])||
  (o.slot==='tome'&&!!h.collection[o.art]?.earned);
}
function londonPay(h,k){
 return change({...get('wallet'),kind:'wallet',id:'wallet',london:[...h.ldOwned,k]});
}
function londonLookAction(k){
 const o=London.catalog.looks.find(v=>v.key===k);
 if(!london||!o)return;
 const h=heroData();
 if(!o.cost||h.ldOwned.includes(k))return wear({londonLook:o.i});
 if(h.level>=o.level&&h.gold>=o.cost&&confirm(T('Купить за |Buy for ')+o.cost+T(' золота? | gold? ')+T(o.name)))return londonPay(h,k);
}
function londonLook(h){
 const i=get('gear')?.londonLook;
 return Number.isInteger(i)&&h.ldOwned.includes('look-'+i)?i:0;
}
function londonDoll(h,v,z=''){
 const companion=selectedGear(v,'friend');
 return '<div class="doll detective zoom-'+z+'">'+London.doll(londonLook(h),v)+
  (isPet(companion)&&!z?'<div class="ldPet" title="'+esc(gearName(companion))+'">'+London.icon(companion)+'</div>':'')+'</div>';
}
function detective(h,mini=false){
 const v=loadout(h),ride=activeMount(h);
 const photo='<div class="orbPortrait" style="'+London.scene(v.scene)+'">'+londonDoll(h,v)+'</div>';
 if(mini)return card('<div class="media">'+photo+'<div class="grow">'+title(London.catalog.title)+levelProgress(h,true)+go('quests',nav.quests,'small')+'</div></div>','astroMini');
 return card(photo+title(London.catalog.looks[londonLook(h)].name,chip(T('Ур. |Lv ')+h.level))+levelProgress(h)+
 (v.friend>=0?row(T('Спутник|Companion'),gearName(selectedGear(v,'friend'))):'')+
 (ride?row(T('Транспорт|Transport'),gearName(ride)):'')+
 (h.talisman>=0?row(relicIcon(h.talisman),T(London.catalog.treasures[h.talisman])):'')+
 btn('sub','Персонаж|Character','character','small'),'profile');
}
function londonLooks(h){
 return card(title('Гардероб|Wardrobe',chip((1+h.ldOwned.filter(k=>k.startsWith('look-')).length)+' / 30'))+
 '<p>'+T('Верхняя одежда и аксессуары остаются в вашем комплекте при смене образа.|Changing your look keeps your chosen outerwear and accessories.')+'</p><div class="ldLooks">'+
 London.catalog.looks.map(o=>{
  const own=!o.cost||h.ldOwned.includes(o.key),active=londonLook(h)===o.i;
  const control=active?chip(T('Надето|Equipped'),'ok'):own?btn('londonLook','Надеть|Wear',o.key):h.level<o.level?chip(T('С уровня |From level ')+o.level):h.gold<o.cost?chip(T('Не хватает ✦ |Short ✦ ')+(o.cost-h.gold)):btn('londonLook',T('Купить|Buy')+' · ✦ '+o.cost,o.key);
  return '<article class="'+(own?'acquired':'unowned')+'"><div class="ldSample">'+London.doll(o.i,{})+'</div><strong>'+T(o.name)+'</strong>'+control+'</article>';
 }).join('')+'</div>');
}
const leads=[
 ['Бейкер-стрит|Baker Street','В почтовом ящике лежит билет на вчерашний поезд. На обороте нарисована ласточка.|Yesterday’s train ticket is in the letterbox. Someone drew a swallow on the back.'],
 ['Паддингтон|Paddington','В камере хранения под знаком ласточки остался только мокрый зонт.|Only a wet umbrella remains in the locker marked with a swallow.'],
 ['Гайд-парк|Hyde Park','На ручке зонта выгравирован номер лодки. Лодочник помнит пассажира с футляром.|A boat number is engraved on the handle. The boatman remembers a passenger with a case.'],
 ['Мейфэр|Mayfair','В мастерской скрипичных дел находят футляр. Под бархатом спрятана театральная программа.|A violin maker has the case. A theatre programme lies beneath its velvet lining.'],
 ['Сохо|Soho','В программе обведены три ноты. Пианист узнаёт позывные старой радиостанции.|Three notes are circled. A pianist recognises a radio station’s call sign.'],
 ['Стрэнд|Strand','В записи слышен бой часов. Один удар повторяется с той же помехой.|A clock chimes on the recording. One chime repeats with exactly the same crackle.'],
 ['Вестминстер|Westminster','Запись смонтирована. Недостающие секунды меняют время встречи свидетелей.|The recording was spliced. The missing seconds change the time the witnesses met.'],
 ['Уотерлоо|Waterloo','Камера на вокзале показывает обоих свидетелей. Они меняются одинаковыми футлярами.|Station footage shows the two witnesses exchanging identical cases.'],
 ['Саутуарк|Southwark','Второй футляр хранится у реставратора. В нём лежит карта речных причалов.|A restorer has the second case. It holds a map of river piers.'],
 ['Тауэрский мост|Tower Bridge','Линии на карте сходятся у старой типографии. На каждой странице её каталога стоит ласточка.|The lines meet at a print shop. A swallow marks every page of its catalogue.'],
 ['Гринвич|Greenwich','В типографии нашли клише для поддельных билетов. Один билет ещё не предъявлен.|The print shop holds plates for forged tickets. One ticket is still unused.'],
 ['Кингс-Кросс|King’s Cross','Кассир опознаёт покупателя. В его футляре обнаружены оригиналы билетов и вырезанная лента. Дело закрыто.|The clerk identifies the buyer. His case contains the original tickets and the missing tape. Case closed.']
];
function londonRoute(h){
 const n=Math.min(leads.length-1,Math.floor((h.level-1)/5));
 return card(title('Дело о ласточке|The Swallow Case',chip((n+1)+' / 12'))+'<ol class="leads">'+leads.map(([name,clue],i)=>
 '<li class="'+(n===i?'current':n>i?'solved':'')+'">'+(i<=n?'<details '+(n===i?'open':'')+'><summary>'+T(name)+'</summary><p>'+T(clue)+'</p></details>':'<small>'+T(name)+' · '+T('Ур. |Lv ')+(1+5*i)+'</small>')+'</li>').join('')+'</ol>');
}
function londonPage(h,tab){
 const labels={journey:'Путь|Journey',character:'Персонаж|Character',mounts:'Транспорт|Transport',skills:'Навыки и печати|Skills and seals',stats:'Характеристики|Attributes',talents:'Таланты|Talents',relics:'Улики|Evidence',looks:'Образы|Looks',gear:'Снаряжение|Equipment'};
 const hero=tab==='character'?'':'<section class="chapter"><div class="chapterCopy"><small>DAYLINE &nbsp; / &nbsp; '+T('ЛОНДОН|LONDON')+'</small><h1>'+T(tab==='journey'?London.catalog.title:labels[tab])+'</h1><p>'+T('Уровень |Level ')+h.level+' · '+h.xp+' XP · ✦ '+h.gold+'</p></div><div class="actions">'+btn('new','Новое дело|New case','quest','gold','add')+'</div></section>';
 const top=hero+tabs(labels,tab,'sub');
 const panels={skills:()=>journeyExtras(h,tab),stats:statsPage,talents:talentPage,relics:treasure,character:characterPage,gear:armory,mounts:stablePage,looks:londonLooks};
 if(Object.hasOwn(panels,tab))return top+panels[tab](h);
 const badges=card(title('Повторяемые достижения|Recurring milestones')+h.quests.map(([mark,s,v,n])=>row('<strong>'+T(s)+'</strong>'+bar(v%n,n)+'<small>'+v+' / '+(Math.floor(v/n)+1)*n+' · +25 XP</small>',chip(awardText(rewardCount(v,n,true))))).join(''));
 return top+pair(detective(h),'<div class="questColumn">'+customQuests(h)+londonRoute(h)+badges+streakCard(h)+'</div>','questLayout')+card('<details><summary>'+T('Как начисляется опыт|How XP works')+'</summary><p>'+T('Задача приносит 10 XP, подзадача 5 XP, книга 30 XP. Для уровня нужны опыт и семь дней активности. За каждые три повышения вы получаете очко таланта. Общий запас золота равен половине опыта за вычетом покупок во всех мирах.|Earn 10 XP per task, 5 per subtask and 30 per book. Each level requires XP and seven active days. Three levels grant one talent point. Gold equals half your XP minus purchases in all worlds.')+'</p></details>');
}

// Space shares activity and XP. Cosmetics and flight selection have their own keys.
const suitNames=['Исследовательница|Explorer','Пилот|Pilot','Марсианский десант|Mars lander','Капитан|Captain','Лунная экспедиция|Lunar expedition','Туманность|Nebula','Адмирал|Admiral','Техник|Technician','Спасатель|Rescuer','Навигатор|Navigator','Биолог|Biologist','Орбитальный пилот|Orbital pilot','Полярник|Polar explorer','Инженер|Engineer','Дипломат|Diplomat',
 'Кадет|Cadet','Радист|Radio officer','Геолог|Geologist','Командир|Commander','Лунный патруль|Lunar patrol','Аврора|Aurora','Маршал|Marshal','Разведчица|Scout','Медик|Medic','Штурман|Flight officer','Арктика|Arctic','Рейнджер|Ranger','Селена|Selene','Механик|Mechanic','Императрица|Empress'];
const bots=['Линза|Lens','Искра|Spark','Минерва|Minerva','Гелиос|Helios','Фотон|Photon','Кварк|Quark'];
const ships=['Вега|Vega','Импульс|Impulse','Близнецы|Gemini','Стриж|Swift','Солнечный парус|Solar sail','Кеплер|Kepler','Горизонт|Horizon','Аметист|Amethyst','Арго|Argo','Затмение|Eclipse','Атлантида|Atlantis','Феникс|Phoenix'];
const flightIds=[...mounts].sort((a,b)=>rideGoals[a][1]-rideGoals[b][1]);
const destinations=['Земля|Earth','Луна|Moon','Марс|Mars','Церера|Ceres','Европа|Europa','Ганимед|Ganymede','Титан|Titan','Энцелад|Enceladus','Тритон|Triton','Плутон|Pluto','Эрида|Eris','Проксима b|Proxima b'];
// Preserve the seven original identifiers and prices, sort the display by unlock level.
const suitLevels=[1,5,10,20,35,55,80,15,25,30,40,45,50,60,65,...unlockAt.map(n=>n+2)];
const botLevels=[1,8,24,48,32,55];
function spaceOffer(key){
 const [type,n]=String(key).split('-'),i=Number(n);
 if(!Number.isInteger(i)||i<0||key!==type+'-'+i)return;
 const name=({suit:suitNames,bot:bots,ship:ships})[type]?.[i];
 if(typeof name!=='string')return;
 const level=type==='suit'?suitLevels[i]:type==='bot'?botLevels[i]:0;
 return {key,type,i,name,level,cost:type==='ship'?itemPrice('friend:'+flightIds[i]):level===1?0:30*level};
}
function cargo(){
 const ids=get('wallet')?.spaceItems;
 return [...new Set(Array.isArray(ids)?ids:[])].filter(k=>spaceOffer(k)?.cost>0);
}
function available(h,o){
 return !!o&&(o.cost===0||h.cargo.includes(o.key)||o.type==='ship'&&rideProgress(h.travel,flightIds[o.i]).earned);
}
function selectedSpace(h,type){
 const i=get('gear')?.['space_'+type]??(type==='ship'?-1:0);
 return available(h,spaceOffer(type+'-'+i))?i:type==='suit'?0:-1;
}
function spaceAction(a,k){
 const h=heroData(),o=spaceOffer(k);
 if(!space||classic||!o)return;
 const {type,i,name,cost,level}=o;
 if(a==='purchaseSpace'){
  if(available(h,o)||h.gold<cost||h.level<level||type==='ship'&&!rideProgress(h.travel,flightIds[i]).eligible)return;
  if(!confirm(T('Купить за |Buy for ')+cost+T(' золота? | gold? ')+T(name)))return;
  return change({...get('wallet'),kind:'wallet',id:'wallet',spaceItems:[...h.cargo,k]});
 }
 if(!available(h,o))return;
 const off=selectedSpace(h,type)===i;
 if(off&&type==='suit')return;
 wear({['space_'+type]:off?-1:i,...(type==='ship'?{flightSince:off?0:Date.now()}:{})});
}
// Both worlds use one catalog of mechanics and separate inventories.
const spaceSlots={...gearSlots,head:'Гарнитуры|Headsets',shoulders:'Наплечники|Pauldrons',chest:'Бронежилеты|Vests',arms:'Наручи|Arm guards',boots:'Магнитные ботинки|Mag boots',charm:'Знаки миссий|Mission pins',cape:'Ранцы|Jetpacks',belt:'Пояса|Belts',ring:'Кольца|Rings',weapon:'Инструменты|Tools',friend:'Роботы-питомцы|Robot pets',scene:'Локации|Locations',tome:'Планшеты|Tablets'};
const orbitalNames={
 weapon:['Плазменный зонд|Plasma probe','Лазерный резак|Laser cutter','Сканер|Scanner','Антенна|Antenna','Коллектор|Collector','Двойная призма|Twin prism','Бур|Drill','УФ-лампа|UV lamp','Радар|Radar','Гайковёрт|Wrench','Звёздный жезл|Star rod','Горелка|Torch','Биозонд|Bio probe','Телескоп|Telescope'],
 scene:['Мостик|Bridge','Лунная база|Moon base','Марс|Mars','Обсерватория|Observatory','Европа|Europa','Биосфера|Biosphere','Сатурн|Saturn','Туманность|Nebula','Звёздный архив|Star archive','Океан|Ocean','Полярная станция|Polar outpost','Гелиополис|Heliopolis','Орбита|Orbit'],
 tome:['Атлас|Atlas','Бортовой журнал|Ship log'],
 charm:gearMap.charm
};
const orbitalSets=['Полярная звезда|Polaris','Орион|Orion','Андромеда|Andromeda','Антарес|Antares'];
function gearName(o){
 if(london)return T(London.catalog.names[o.key]);
 if(!space)return T(o.name);
 if(isMount(o))return T(ships[flightIds.indexOf(o.j)]);
 if(isPet(o))return T(bots[pets.indexOf(o.j)]);
 return orbitalNames[o.slot]?T(orbitalNames[o.slot][o.j]):T(spaceSlots[o.slot])+' · '+T(orbitalSets[o.j]);
}
const slotNames=()=>london?London.catalog.slots:space?spaceSlots:gearSlots;
function flightGear(){
 const g=get('gear')||{};
 if(london)return g.london||{};
 if(!space)return g;
 return {friend:pets[g.space_bot??0]??-1,...g.orbital};
}
function gearPurchases(){
 const ids=get('wallet')?.orbital;
 return [...new Set(Array.isArray(ids)?ids:[])].filter(k=>itemPrice(k)>0&&!isMount(catalog.get(k)));
}
function orbitalOwns(h,key){
 const o=catalog.get(key);
 if(!o)return false;
 if(isMount(o))return available(h,spaceOffer('ship-'+flightIds.indexOf(o.j)));
 if(isPet(o)&&available(h,spaceOffer('bot-'+pets.indexOf(o.j))))return true;
 const gate=statGates[key];
 return h.level>=o.level||h.orbital.includes(key)||!!(gate&&h.stats[statDefs.findIndex(d=>d[0]===gate[0])]?.level>=gate[1])||
  (o.slot==='tome'&&!!h.collection[o.art]?.earned);
}
function fitWear(values){
 if(london)return wear({london:{...flightGear(),...values}});
 if(!space)return wear(values);
 const orbital={...flightGear(),...values};
 return wear({orbital,space_bot:pets.indexOf(orbital.friend)});
}
function portStyle(i){
 const deck=Number.isInteger(i)&&i>=0&&i<=12?i:12;
 return 'background-image:url(assets/space/scenery/deck'+deck+'.jpg);background-position:50% 80%;background-size:cover';
}
// Coordinates in the artwork's native grid, inset to avoid neighbouring icons.
function orbitalIcon(file,n){
 const row=Math.floor(n/6),col=n%6;
 const xs=file==='tools'?[8,227,430,628,830,1036,1250]:[3,220,425,634,848,1049,1253];
 const ys=file==='tools'?[0,198,381,579,779,991,1230]:[0,215,428,636,848,1017,1254];
 const x=xs[col]+1,y=ys[row]+1,w=xs[col+1]-x-1,h=ys[row+1]-y-1;
 // Talent badges use auto height. Equipment stays in its fixed slot.
 const H=1254,aspect=file==='tools'&&n>=26?'--aspect:'+w/h+';':'';
 return '<i class="piece" aria-hidden="true" style="'+aspect+'background-image:url(assets/space/'+file+'.png);background-size:'+125400/w+'% '+H*100/h+'%;background-position:'+x*100/(1254-w)+'% '+y*100/(H-h)+'%"></i>';
}
function orbitalJewel(o){
 const {slot:k,j}=o;
 if(k==='scene')return '<i class="piece place" style="'+portStyle(j)+'"></i>';
 if(k==='friend'){
  const i=isMount(o)?flightIds.indexOf(j):pets.indexOf(j)+12;
  if(i>=16)return orbitalIcon('rig',34+i-16);
  return '<i class="piece fleetArt" style="background-position:'+i%4*100/3+'% '+[0,32,63,94][Math.floor(i/4)]+'%"></i>';
 }
 if(k==='weapon'||k==='charm')return orbitalIcon('tools',k==='weapon'?12+j:j);
 const col=['head','shoulders','chest','arms','boots','cape'].indexOf(k);
 return orbitalIcon('rig',col>=0?6*j+col:({belt:24,ring:28,tome:32})[k]+j);
}
// Artwork and clipping contours share a 1024 x 1536 coordinate system.
// Each uniform uses a cut and a dye. Only cool fabric changes colour,
// so brass embroidery, skin and the cream lining keep their highlights.
const uniforms=[
 ['pilot-hd'],['jacket',.26,1.35,.32],['eva',1.72,.35,-.84],['coat'],['eva',1.38,1.04,.22],
 ['eva',.7,-.05,-.13],['coat',.04,-.23,-.88],['pilot-hd',.87,-.36,-.63],['eva',2.2,1,-.82],['jacket'],
 ['coat',.05,.69,-.21],['jacket',2.2,.42,-.57],['pilot-hd',.62,.65,.46],['eva',.95,.13,-.77],['coat',2.45,1.53,.1],
 ['pilot-hd',-.28,-.45,-.38],['jacket',.04,.91,.2],['eva',1.13,-.33,-.74],['coat',1.65,1.18,.53],['eva',.18,-.21,-.78],
 ['coat',.11,1.22,.43],['coat',1.31,-.15,-.65],['jacket',1.85,.89,-.42],['eva',1.82,-.24,-.81],['coat',.54,.6,.44],
 ['pilot-hd',1.23,1.06,.87],['pilot-hd',.27,.19,-.84],['coat',2.05,1.12,1.41],['jacket',.82,.05,-.82],['coat',3.3,2.42,1.16]
];
const flightDyes=[[],[.05,-.49,-.13],[.76,-.38,.05],[1.3,-.67,-.71]];
// Front edges only. Paired pieces follow each limb separately.
const flightCuts={
 head:['399,138 411,90 428,53 453,24 477,11 505,5 535,9 560,20 584,42 600,76 607,114 612,143 605,166 588,181 577,195 554,208 534,218 515,218 511,209 518,202 545,200 565,191 574,179 555,175 551,150 554,120 564,107 580,103 574,79 561,53 543,38 520,32 498,31 477,38 456,55 442,80 432,105 443,109 451,131 451,171 441,178 415,179 400,165'],
 shoulders:['302,392 307,337 323,303 351,282 378,270 392,274 400,285 404,317 398,328 383,338 367,339 355,364 334,368 319,380 317,393',
 '619,302 626,275 636,271 663,281 686,301 699,329 705,382 698,393 691,388 687,377 677,369 657,364 646,338 628,333 620,322'],
 chest:['379,371 399,281 432,274 469,317 491,350 512,412 536,352 557,316 588,274 619,279 639,367 628,428 604,465 596,498 615,556 576,570 512,576 444,570 403,557 423,498 398,449'],
 belt:['365,586 380,572 405,567 409,578 471,589 501,589 517,586 553,589 600,577 615,566 628,571 637,609 627,627 609,636 602,656 583,663 568,658 562,640 535,641 514,649 487,648 467,643 432,641 426,657 386,654 368,645'],
 arms:['143,571 156,561 163,546 160,529 149,516 184,517 224,510 253,499 268,518 279,553 270,572 253,582 215,574',
 '666,604 681,588 701,578 722,574 734,578 753,642 764,676 769,719 759,711 747,704 733,707 723,723 706,691 701,663'],
 boots:['251,1535 255,1440 288,1390 287,1230 301,1235 312,1250 368,1251 386,1246 405,1235 406,1535',
 '582,1233 609,1249 680,1249 701,1230 750,1518 606,1533']
};
// The fingers and the handle are painted together. Fit the working end
// of each device onto that handle, with its own pivot in the tools atlas.
const instrumentHeads=[
 [54,383,198,544,129,527,.87],[248,392,443,488,316,483,.88],
 null,[656,388,818,539,737,516,.9],[873,386,1004,541,936,522,.88],
 [1088,386,1202,537,1144,519,.94],null,[271,580,382,740,327,722,.89],
 [455,583,610,732,523,716,.85],[639,582,819,685,753,686,.98],
 [862,580,1009,726,937,702,.92],[1055,582,1244,708,1114,705,1],
 [58,787,176,960,109,950,.84],[221,787,432,903,321,899,.82]
];
const flightPose=v=>!selectedGear(v,'weapon')?'rest':[1,6,9,11].includes(v.weapon)?'driver':'scan';
// Position at the rolled cuff. The wrist guard follows the forearm.
const flightArms={
 rest:{dx:-6,dy:-37,outline:()=>'170,501 371,501 372,529 358,590 316,704 300,890 157,890',guard:[716,646,274,637,44,1]},
 driver:{dx:-52,dy:-22,outline:head=>(head?'181,692 219,660 247,646 265,584 294,492':'54,492')+' 407,492 406,540 385,580 330,651 310,789 '+(head?'194,765':'40,789'),guard:[716,646,307,606,65,.93]},
 scan:{dx:-38,dy:-9,outline:head=>(head?'212,350 262,343 262,332 296,328 302,337 314,344':'170,248 320,248')+' 329,440 330,479 404,479 402,544 374,592 172,592',guard:[212,541,316,477,69,.76]}
};
// Tuck the silver braid behind the nape. Each uniform must cover the
// hair at its own collar without showing the original brunette layer.
const flightCollars={
 'pilot-hd':'0,269 413,269 446,237 459,228 467,224 478,229 520,230 544,224 556,230 574,243 608,272 602,280 620,288 654,291',
 jacket:'0,268 414,268 411,263 446,231 464,220 478,229 520,230 545,219 560,227 605,267 598,273 630,283 655,291',
 eva:'0,273 420,271 420,265 446,237 465,225 478,229 520,230 544,225 565,236 595,264 591,270 609,278 654,292',
 coat:'0,284 394,279 426,268 447,256 454,240 457,224 461,219 478,229 520,230 550,219 556,225 558,242 564,257 582,268 606,278 661,294'
};
let pilotSequence=0;
function pilotArt(suit,v={}){
 const id='flight'+(++pilotSequence)+'-',silver=suit>=15,[cut,...dye]=uniforms[suit];
 let defs='',layers='',serial=0;
 const picture=(file,rect='',attrs='')=>'<image href="assets/space/'+file+'.png" '+(rect||'width="1024" height="1536"')+' '+attrs+'/>';
 function mask(points,art){
  const key=id+'m'+serial++;
  defs+='<clipPath id="'+key+'"><polygon points="'+points+'"/></clipPath>';
  return '<g clip-path="url(#'+key+')">'+art+'</g>';
 }
 function tint(key,values,art){
  if(!values.length)return art;
  // Add signed multiples of max(blue - red, 0), preserving warm pixels.
  const [r,g,b]=values;
  const matrix=[1-r,0,r,0,0, -g,1,g,0,0, -b,0,1+b,0,0, -20,0,20,0,0];
  if(!defs.includes('id="'+id+key+'"'))defs+='<filter color-interpolation-filters="sRGB" id="'+id+key+'">'+
   '<feColorMatrix values="'+matrix.join(' ')+'"/><feComposite in2="SourceGraphic" operator="atop"/></filter>';
  return '<g filter="url(#'+id+key+')">'+art+'</g>';
 }
 function add(slot,art){layers+='<g class="orbLayer orbital-'+slot+'">'+art+'</g>'}
 function sprite(file,x,y,w,h,l,t,r,b){
  const sx=w/(r-l),sy=h/(b-t);
  return mask([x+','+y,(x+w)+','+y,(x+w)+','+(y+h),x+','+(y+h)].join(' '),
   picture(file,'x="'+(x-l*sx)+'" y="'+(y-t*sy)+'" width="'+1254*sx+'" height="'+1254*sy+'"','preserveAspectRatio="none"'));
 }
 const kit=slot=>{
  const item=selectedGear(v,slot);
  if(item)for(const edge of flightCuts[slot])add(slot,tint('gear'+item.j,flightDyes[item.j],mask(edge,picture('flight-kit'))));
 };
 if(selectedGear(v,'cape')){
  add('cape',tint('gear'+v.cape,flightDyes[v.cape],picture('jetpack','x="228" y="229" width="552" height="418"','preserveAspectRatio="none"')));
 }
 const pose=flightPose(v),{dx,dy,outline,guard}=flightArms[pose];
 const transform=(matrix,art)=>'<g transform="matrix('+matrix.join(' ')+')">'+art+'</g>';
 const offset=art=>transform([1,0,0,1,dx,dy],art);
 const turn=(art,angle,x,y)=>'<g transform="rotate('+angle+' '+x+' '+y+')">'+art+'</g>';
 const head=instrumentHeads[v.weapon];
 let arm=mask(outline(head),picture('arm-'+pose));
 if(head){
  const [l,t,r,b,axis,base,s]=head,low=pose==='driver';
  const x=low?209:281,y=low?671:332;
  let end=sprite('tools',x-(axis-l)*s,y-(base-t)*s,(r-l)*s,(b-t)*s,l,t,r,b);
  if(v.weapon===1||v.weapon===11)end=transform([-1,0,0,1,x*2,0],end);
  arm=turn(end,low?-40:-15,x,y)+arm;
 }
 const bent=offset(arm);
 if(pose==='rest')layers+=bent;
 else add('weapon',bent);
 if(selectedGear(v,'tome'))add('tome','<g transform="rotate(-9 750 790)">'+
  (v.tome?sprite('rig',714,745,156,195,640,1020,817,1215):sprite('rig',714,745,156,195,418,1020,616,1254))+'</g>');
 const shod=!!selectedGear(v,'boots'),body=picture(cut);
 const neckline=flightCollars[cut]+' 673,310 685,352 690,401 693,461 704,490 1024,500';
 if(silver)layers+=mask('390,0 620,0 620,168 584,181 582,193 579,201 574,210 567,219 562,228 559,237 554,244 546,235 520,234 477,234 460,232 447,220 390,220',picture('braid-hd'));
 const figure=silver||shod?mask((silver?neckline:'0,0 1024,0')+' 1024,'+(shod?1264:1536)+' 0,'+(shod?1264:1536),body):body;
 // Exclude the old forearm even when the character is unarmed.
 layers+=tint('suit',dye,mask('0,0 1024,0 1024,1536 0,1536 0,603 379,603 380,526 359,526 350,512 330,498 306,485 289,483 0,483',figure));
 kit('chest');kit('shoulders');kit('belt');kit('boots');kit('head');
 if(selectedGear(v,'arms')){
  const dye=flightDyes[v.arms],piece=i=>mask(flightCuts.arms[i],picture('flight-kit'));
  const [x,y,u,w,angle,size]=guard;
  const guardArt=transform([size,0,0,size,u-size*x,w-size*y],piece(pose==='scan'?0:1));
  add('arms',tint('gear'+v.arms,dye,offset(turn(guardArt,angle,u,w))));
  add('arms',tint('gear'+v.arms,dye,piece(1)));
 }
 if(selectedGear(v,'charm')){
  const i=v.charm,x=[10,230,432,632,831,1038,1250],c=i%6,y=i<6?0:199;
  add('charm',sprite('tools',564,323,67,65,x[c],y,x[c+1],i<6?198:380));
 }
 if(selectedGear(v,'ring')){
  const [x,y]=[[875,862],[1073,862],[22,1048],[228,1048]][v.ring];
  add('ring','<g transform="rotate(10 762 806)">'+sprite('rig',751,794,23,17,x,y,x+161,y+103)+'</g>');
 }
 return '<svg class="pilotArt" viewBox="0 0 1024 1536" aria-hidden="true"><defs>'+defs+'</defs>'+layers+'</svg>';
}
function spaceDoll(h,v){
 const friend=selectedGear(v,'friend');
 return '<div class="doll pose-'+flightPose(v)+' pilotDoll zoom-'+zoom+'" aria-hidden="true">'+pilotArt(selectedSpace(h,'suit'),v)+
  (zoom||!friend?'':'<span class="orbLayer orbital-friend">'+orbitalJewel(friend)+'</span>')+'</div>';
}
function astronaut(h,mini=false){
 const i=selectedSpace(h,'suit'),v=loadout(h);
 const body='<div class="orbPortrait" style="'+portStyle(v.scene)+'">'+spaceDoll(h,v)+'</div>';
 if(mini)return card('<div class="media">'+body+'<div class="grow">'+title('Звёздная экспедиция|Star expedition')+chip(T('Ур. |Lv ')+h.level+' · '+h.xp+' XP')+levelProgress(h,true)+go('quests','Миссии|Missions','small')+'</div></div>','astroMini');
 return card(body+title(suitNames[i],chip(T('Ур. |Lv ')+h.level))+levelProgress(h)+
 (v.friend>=0?row(T('Спутник|Companion'),T(bots[pets.indexOf(v.friend)])):'')+
 (selectedSpace(h,'ship')>=0?row(T('Корабль|Ship'),T(ships[selectedSpace(h,'ship')])):'')+
 (h.talisman>=0?row(relicIcon(h.talisman),spaceRelic(h.talisman)):'')+
 btn('sub','Персонаж|Character','character','small'),'profile');
}
function suitShop(h){
 const current=selectedSpace(h,'suit'),hair=previewHair||(current>=15?'silver':'dark');
 const suits=suitNames.map((name,i)=>spaceOffer('suit-'+i)),count=suits.filter(o=>available(h,o)).length;
 const options=['dark','silver'].map((key,j)=>btn('previewHair',T(j?'Серебряная коса|Silver braid':'Тёмные волосы|Dark hair')+' · '+suits.slice(j*15,j*15+15).filter(o=>available(h,o)).length+'/15',key,key===hair?'selected':'')).join('');
 const cells=suits.filter(o=>(o.i>=15)===(hair==='silver')).sort((a,b)=>a.level-b.level).map(o=>{
  const own=available(h,o),active=o.i===current;
  const action=own?(active?chip(T('Надето|Equipped'),'ok'):btn('wearSpace','Надеть|Equip',o.key,'small')):
   h.level<o.level?chip(T('С уровня |From level ')+o.level):h.gold<o.cost?chip(T('Не хватает ✦ |Short ✦ ')+(o.cost-h.gold)):btn('purchaseSpace','Купить|Buy',o.key,'gold small');
  return '<article class="styleCell '+(active?'worn':own?'':'unowned')+'"><span class="crewSample">'+pilotArt(o.i)+'</span><strong>'+T(o.name)+'</strong><small>'+(own?T('В гардеробе|Owned'):o.cost+' ✦')+'</small><div>'+action+'</div></article>';
 }).join('');
 return card(title('Лавка образов|Outfit shop',chip('✦ '+h.gold))+row(item(T('Сейчас надето|Wearing'),T(suitNames[current])),chip(count+' / 30'))+'<div class="tabs">'+options+'</div><div class="crewGrid">'+cells+'</div>'+btn('sub','Мой персонаж|My character','character'));
}

function routeMap(h){
 const reached=Math.min(11,Math.floor((h.level-1)/5));
 return card(title('Карта экспедиции|Expedition map',chip(T(destinations[reached])))+
 '<div class="orbitTrack">'+destinations.map((d,i)=>'<div class="'+(i===reached?'here':i<reached?'visited':'')+'"><i style="--h:'+i*47+'deg"></i>'+T(d)+'<small>'+T('Ур. |Lv ')+(1+5*i)+'</small></div>').join('')+'</div>','orbitMap');
}
function spaceRelic(i){
 const objects=['Метеорит|Meteorite','Спектр|Spectrum','Кристалл|Crystal','Капсула|Capsule','Маяк|Beacon'];
 const sites=['Луна|Moon','Марс|Mars','Венера|Venus','Европа|Europa','Ио|Io','Титан|Titan','Церера|Ceres','Тритон|Triton','Эрида|Eris','Плутон|Pluto'];
 return T(objects[i%5])+' · '+T(sites[Math.floor(i/5)]);
}
function spacePage(h,tab){
 const labels={journey:'Путь|Journey',character:'Персонаж|Character',mounts:'Ангар|Hangar',skills:'Навыки и печати|Skills and seals',stats:'Характеристики|Attributes',talents:'Таланты|Talents',relics:'Сокровищница|Treasury',looks:'Образы|Outfits',gear:'Снаряжение|Equipment'};
 // The wardrobe scene is the header for the character tab.
 const caption=tab==='journey'?'Звёздный путь|Star journey':labels[tab]||labels.journey;
 const hero=tab==='character'?'':'<section class="chapter expeditionHero"><div class="chapterCopy"><small>DAYLINE &nbsp; / &nbsp; '+T('ЭКСПЕДИЦИЯ|EXPEDITION')+'</small><h1>'+T(caption)+'</h1><p>'+T('Уровень |Level ')+h.level+' · '+h.xp+' XP · ✦ '+h.gold+'</p></div><div class="actions">'+btn('new','Новая миссия|New mission','quest','gold','add')+'</div></section>';
 const top=hero+tabs(labels,tab,'sub');
 if(tab==='skills')return top+journeyExtras(h,tab);
 if(tab==='stats')return top+statsPage(h);
 if(tab==='talents')return top+talentPage(h);
 if(tab==='relics')return top+treasure(h);
 if(tab==='character')return top+characterPage(h);
 if(tab==='gear')return top+armory(h);
 if(tab==='mounts')return top+stablePage(h);
 if(tab==='looks')return top+suitShop(h);



 const badges=card(title('Миссии экспедиции|Expedition missions')+h.quests.map(([mark,s,v,n])=>row('<strong>'+T(s)+'</strong>'+bar(v%n,n)+'<small>'+v+' / '+(Math.floor(v/n)+1)*n+' · +25 XP</small>',chip(awardText(rewardCount(v,n,true))))).join(''));
 return top+pair(astronaut(h),'<div class="questColumn">'+routeMap(h)+customQuests(h)+badges+streakCard(h)+'</div>','questLayout')+card('<details><summary>'+T('Как начисляется опыт|How XP works')+'</summary><p>'+T('Задача приносит 10 XP, подзадача 5 XP, книга 30 XP. Для повышения уровня нужны опыт и семь дней активности. За каждые три повышения даётся очко таланта. Общий запас золота равен половине опыта за вычетом покупок во всех мирах.|Earn 10 XP per task, 5 per subtask and 30 per book. Each level requires XP and seven active days. Three levels grant one talent point. Gold equals half your XP minus purchases in all worlds.')+'</p></details>');
}
function flightLabel(timer){
 if(timer)return findMount(timer.ride);
 if(!get('gear')?.flightSince)return null;
 const i=selectedSpace(heroData(),'ship');
 return i<0?null:{name:ships[i]};
}
function action(a,k,el){
 if(!ready&&!['language','theme','demo','reset'].includes(a))return;
 const r=find(k);
 switch(a){

 case 'weight':openForm(get('weight_'+k)||{day:k,kind:'weight'});return;

 case 'timePNG':timePNG().catch(()=>toast('Ошибка PNG|PNG error'));return;
 case 'period':period=k;break;
 case 'reportDate':case 'healthDate':selectReportDay(k,a==='healthDate');break;
 case 'toggleGenre':syncGenreChoices(el.form.elements.namedItem('genre'),k);return;
 case 'filmGenre':filmGenre=k;break;
 case 'filmOrder':filmOrder=k;break;
 case 'clearFilms':filter='';search='';resetFilmFilters();break;
 case 'finishFilm':
  if(r?.kind==='film'&&r.status==='watching')openForm({...r,status:'finished',finished:today});
  return;
 case 'startFilm':
  if(r?.kind!=='film'||!['planned','paused'].includes(r.status))return;
  change({...r,status:'watching',began:r.began||today,finished:'',updated:Date.now()});
  toast('Теперь на кинополке «Смотрю»|Now on the Watching shelf');return;
 case 'filmScope':filmScope=k;break;
 case 'filmGraph':filmGraph=k;break;
 case 'png':exportPNG(k).catch(()=>toast('Ошибка PNG. Выберите более короткий период.|PNG export failed. Try a shorter period.'));return;
 case 'step':{
 const steps=r.steps.map((s,i)=>i===+el.dataset.index?{...s,day:s.done?'':date(),done:!s.done}:s);
 change({...r,steps,pos:steps.filter(s=>s.done).length,total:steps.length});return}
 case 'fitMetric':fitMetric=k;break;
 case 'drinkSpan':drinkSpan=k;break;
 case 'fitSpan':fitSpan=k;break;
 case 'metricKey':fitKey=k;break;
 case 'fitDay':selectReportDay(k,true);break;
 case 'fitCell':fitDate=el.dataset.day;fitKey=k;openForm({kind:'healthlog',exercise:k,value:amount(r,fitDate),day:fitDate,notes:get('h_'+k+'_'+fitDate)?.notes});return;
 case 'fitDone':recordFit(r,targetAt(r,fitDate||today));return;
 case 'fitNo':recordFit(r,0);return;
 case 'quickFit':recordFit(r,amount(r,fitDate||today)+r.step);return;
 case 'walk':recordFit(find('step'),Number(k));return;
 case 'goalFit':openForm({kind:'fitGoal',exercise:k,day:fitDate||today,target:targetAt(r,fitDate||today)});return;
 case 'cups':openForm({id:'cups',kind:'cups',...get('cups')});return;
 case 'drink':change({id:id(),kind:'drink',type:k,day:page==='health'?fitDate||today:today,updated:Date.now(),ml:get('cups')?.[k+'Size']||cupSizes[k]});return;
 case 'portion':openForm({kind:'drink',type:k,day:page==='health'?fitDate||today:today,ml:get('cups')?.[k+'Size']||cupSizes[k]});return;
 case 'undoDrink':change(remove(r));return;
 case 'limits':openForm({id:'limits',kind:'limits',...get('limits')});return;
 case 'questPlus':case 'questMinus':{
  if(!r||r.kind!=='quest'||r.metric!=='manual'||r.cadence==='epic')return;
  if(date()!==today){render();return}
  if(a==='questPlus'&&(r.begin>today||r.due&&r.due<today))return;
  if(r.cadence==='day'||r.cadence==='week'){
   const key=periodKey(r.cadence),cur=routineValue(r),next=Math.max(0,Math.min(r.target,cur+(a==='questPlus'?1:-1)));
   const log=routineDone(r).filter(x=>x!==key);
   if(next>=r.target)log.push(key);
   if(next>=r.target&&cur<r.target)toast(T('Квест выполнен · +|Quest completed · +')+r.reward+' XP');
   change({...r,pos:next,posKey:key,log});return;
  }
  const pos=Math.max(0,Math.min(r.repeat?10000000:r.target,(r.pos||0)+(a==='questPlus'?1:-1)));
  if(pos>0&&pos%r.target===0&&pos>(r.pos||0))toast(T('Квест выполнен · +|Quest completed · +')+r.reward+' XP');
  change({...r,pos});return}
 case 'previewHair':if(!classic&&['dark','silver'].includes(k))previewHair=k;break;
 case 'buyStyle':case 'wearStyle':styleAction(a,k);return;
 case 'world':
  resetFit();previewHair="";shopSlot='head';
  {const next=Object.hasOwn(worlds,k)?k:(space?'fantasy':'space');space=next==='space';london=next==='london'}
  if((space||london)&&classic){classic=false;prefsStore.setItem('dl.quests','full')}
  prefsStore.setItem('dl.world',worldId());
  if(page==='quests'){sub='';filter=''}
  break;
 case 'londonLook':return londonLookAction(k);
 case 'purchaseSpace':case 'wearSpace':return spaceAction(a,k);
 case 'classic':london=false;space=false;prefsStore.setItem('dl.world','fantasy');previewHair='';classic=!classic;prefsStore.setItem('dl.quests',classic?'classic':'full');sub='';break;
 case 'restore':{
  const x=statDefs.find(d=>d[0]===k);if(!x)return;
  if(all('quest').some(q=>q.recovery===k&&(!q.due||q.due>=today))){sub='journey';break}
  change({id:id(),kind:'quest',recovery:k,title:T('Вернуть форму · |Back in shape · ')+T(x[1]),metric:'manual',cadence:'week',target:2,reward:20,repeat:true,begin:today,due:'',pos:0,posKey:periodKey('week'),log:[],relic:''});
  toast(T('Квест добавлен на вкладке «Путь»|Quest added on the Journey tab'));return}
 case 'inspectTalent':{
  focusTalent=focusTalent===k?'':k;render();
  if(focusTalent)root.querySelector('.studyInfo')?.scrollIntoView?.({block:'nearest'});
  return}
 case 'talent':{
  if(classic)return;
  const h=heroData(),t=h.talents;
  if(!canStudy(t,talentNodes.find(node=>node.key===k)))return;
  change({...get('talents'),id:'talents',kind:'talents',ranks:{...t.ranks,[k]:t.ranks[k]+1}});
  toast(T('Талант изучен|Talent learned'));return}
 case 'talentReset':if(get('talents')&&confirm(T('Сбросить таланты? Уровень и золото пересчитаются. Останутся только очки по новой шкале, часть рангов может стать недоступна. Покупки сохранятся.|Reset talents? Level and gold will be recalculated. Only points earned under the new rules remain, so some ranks may be unavailable. Purchases are kept.')))change({...get('talents'),id:'talents',kind:'talents',ranks:{}});return;
 case 'baseFit':case 'fit':case 'keepFit':case 'cancelFit':case 'saveSet':case 'loadSet':case 'dropSet':case 'zoomFit':case 'shopSlot':return fitAction(a,k);
 case 'pickSlot':{
  if(!Object.hasOwn(gearSlots,k))return;
  if(fitting){
   if(Object.hasOwn(fitting.patch,k)){
    delete fitting.patch[k];fitting.key='';fitting.name='';
    if(!Object.keys(fitting.patch).length)resetFit();
   }else toast('Сохраните или отмените примерку перед переходом в лавку.|Apply or cancel your changes before visiting the shop.');
   break;
  }
  resetFit();sub='gear';shopSlot=k;break}
 case 'ride':{
  const o=catalog.get(k),h=heroData();
  if(space&&isMount(o))return spaceAction('wearSpace','ship-'+flightIds.indexOf(o.j));
  if(classic||!isMount(o)||!owns(h,k))return;
  const off=activeMount(h)===o;
  if(london)return wear({londonRide:off?-1:o.j,londonSince:off?0:Date.now()});
  return wear({mount:off?-1:o.j,mountSince:off?0:Date.now()})}
 case 'buy':{
  const h=heroData(),cost=itemPrice(k);
  if(classic||!cost||owns(h,k))return;
  const offer=catalog.get(k);
  if(space&&isMount(offer))return spaceAction('purchaseSpace','ship-'+flightIds.indexOf(offer.j));
  if(isMount(offer)&&!rideProgress(h.travel,offer.j).eligible)return toast('Сначала наберите нужное число дней и недель в дороге.|Meet the travel day and week targets first.');
  if(h.gold<cost){toast('Не хватает золота|Not enough gold');return}
  if(!confirm(T('Купить за |Buy for ')+cost+T(' золота? | gold? ')+gearName(offer)))return;
  if(london)return londonPay(h,k);
  if(space)return change({...get('wallet'),id:'wallet',kind:'wallet',orbital:[...h.orbital,k]});
  change({...get('wallet'),id:'wallet',kind:'wallet',bought:[...h.bought,k]});
  toast(T('Куплено за |Bought for ')+cost+T(' золота| gold'));return}
 case 'talisman':{const h=heroData();if(h.collection[+k]?.earned)change({...get('gear'),kind:'gear',id:'gear',[london?'londonPin':space?'spacePin':'talisman']:h.talisman===+k?-1:+k});return}
 case 'equip':if(classic&&heroData().level>=unlockAt[+k])change({...get('gear'),kind:'gear',id:'gear',look15:+k,lookTier:Math.min(14,Math.floor((heroData().level-1)/5))});return;
 case 'artifact':{
  const j=+el.dataset.index,key=k+':'+j,o=catalog.get(key),h=heroData();
  if(!Object.hasOwn(slots,k)||!o||j>=12)return;
  if(classic?h.level>=artifactLevel(Object.keys(slots).indexOf(k),j):!isMount(o)&&owns(h,key))wear({[k]:j});
  return}
 case 'vault':sealedScreen();return;
 case 'lock':lock();return;
 case 'secretNew':editSecret(-1);return;
 case 'secretEdit':editSecret(+k);return;
 case 'secretRemove':if(vault&&confirm(T('Удалить запись?|Delete entry?')))saveVault(vault.items.filter((_,i)=>i!==+k));return;
 case 'peek':{const p=$('#secret').elements.key;p.type=p.type==='password'?'text':'password';return}
 case 'vaultList':vaultList();return;
 case 'vaultBackup':download('Vault-'+today+'.json',get('vault'));return;
 case 'preview':preview(r,el);return;
 case 'driveConfig':openForm({id:'drivePrefs',kind:'drivePrefs',...get('drivePrefs')});return;
 case 'drive':drivePopup();return;
 case 'readMedia':drivePopup(k);return;


 case 'language':
  if(demo)for(const f of films){
   const names=demoGenres[f.art-4];
   if(names&&/^media[4-7]$/.test(f.id)&&f.genre===T(names))f.genre=names.split('|')[en()?0:1];
  }
  lang=en()?'ru':'en';prefsStore.setItem('dl.lang',lang);render();return;
 case 'theme':dark=!dark;prefsStore.setItem('dl.theme',dark?'dark':'light');render();return;
 case 'motion':motion=!motion;prefsStore.setItem('dl.motion',motion?'yes':'no');break;
 case 'reset':{const email=$('#login').elements.email;if(!email.reportValidity())return;Cloud.reset(email.value).then(()=>toast('Проверьте почту|Check your email')).catch(()=>toast('Ошибка отправки|Could not send'));return}
 case 'demo':if(!localDemo())return;demo=true;ready=true;now=Date.now();seed();navigate('today');return;
 case 'out':if(pending||sync==='saving')return toast('Дождитесь сохранения|Wait for changes to save');Cloud.out().catch(()=>toast('Проверьте выход из аккаунта|Check sign-out'));endSession();return;
 case 'go':modal.close();navigate(k);return;
 case 'sky':sky={auto:'day',day:'night',night:'auto'}[sky];break;
 case 'filter':filter=k;break;
 case 'sub':resetFit();if(page==='plans'){page='tasks';location.hash='tasks'}sub=k;filter='';search='';resetFilmFilters();break;
 case 'list':listMode=!listMode;break;
 case 'quick':show('Добавить|Quick add',`<div class="grid">${['task','event','project','publication','training','note','memo','book','film','goal','log','exercise'].map(x=>add(x,kinds[x])).join('')}</div>`);return;
 case 'createProject':openForm({kind:'project',type:Object.hasOwn(learningTypes,filter)?filter:'course'});return;
 case 'manualTime':manualLog(k);return;
 case 'portfolioSpan':portfolioSpan=k;break;
 case 'pickVisible':portfolioRows().list.forEach(r=>portfolioSelection.add(r.id));break;
 case 'clearPortfolio':portfolioSelection.clear();if(portfolioSpan==='selected')portfolioSpan='all';break;
 case 'portfolioExport':preparePortfolio(k==='selected');return;
 case 'savePortfolio':downloadPortfolio();return;
 case 'fromPaper':if(r?.type==='paper'&&r.stage==='published')openForm(all('publication').find(x=>x.sourcePaper===k)||
  {kind:'publication',sourcePaper:k,title:r.title,authors:r.authors||'',venue:r.journal||'',doi:r.doi||'',link:r.link||'',publicationType:'article'});return;
 case 'new':if(k==='log'){manualLog('work');return}openForm({kind:k,...(k==='project'?{type:filter==='paper'?'paper':'thesis'}:{})});return;
 case 'prefs':openForm({id:'prefs',kind:'prefs',...preferences});return;
 case 'edit':if(r)openForm(r);return;
 case 'close':lock();modal.close();return;
 case 'closeDay':openForm({kind:'note',title:T('Итоги дня|Day review'),notes:T('Три хороших события\n\nЧто перенести на завтра?\n|Three good things\n\nWhat should move to tomorrow?\n')});return;
 case 'focus':focusView();return;
 case 'focusScience':modal.close();action(k?'stop':'run',k||'science');return;
 case 'count':focusEnd=k==='0'?0:Date.now()+Number(k)*min;focusView();return;
 case 'linked':openForm({kind:'task',project:k,due:r.due||''});return;
 case 'delete':{
 if(r?.kind==='progress'){
 const q=get(r.book);
 if(!q||!confirm(T(q.kind==='film'&&q.status==='finished'&&(!r.season||r.season===q.season)?'Удалить просмотр, вычесть его из прогресса и вернуть статус «Смотрю»?|Delete this session, reduce progress and return to Watching?':'Убрать запись и вычесть её из прогресса?|Remove entry and deduct progress?')))return;
 if(q.kind==='film'&&q.type==='series'&&r.season&&r.season!==q.season){change(remove(r));return}
 if(q.kind==='book'){
  if(all('progress').some(p=>p.book===q.id&&p.previousPosition)){
   const entries=readingSessions().filter(e=>e.book===q.id);
   if(!r.previousPosition||entries.at(-1)?.id!==k)return toast('Удаляйте отметки с последней, чтобы сохранить расчёт разницы.|Remove the latest entry first to preserve differences.');
   const updated={...q,...r.previousPosition,updated:Date.now()};
   if(updated.percent==null)delete updated.percent;
   if(updated.furthest==null)delete updated.furthest;
   updated.pos=bookPosition(updated);
   change(remove(r),updated);return;
  }
  const p=readingSessions().find(p=>p.id===k)||r,{key,total}=bookUnit(q);
  const updated={...q};
  if(Number.isFinite(q.percent)){
   const diff=p.percent!=null?Math.max(0,p.percent-(p.fromPercent||0)):total?(p[key]||0)*100/total:0;
   updated.percent=Math.max(0,+(q.percent-diff).toFixed(2));
   updated.furthest=updated.percent;
  }
  updated.pos=total&&updated.percent!=null?bookPosition(updated):Math.max(0,(q.pos||0)-(p[key]||0));
  if(['finished','heard'].includes(q.status)&&updated.percent!=null&&updated.percent<100){
   updated.status=key==='minutes'?'listening':'reading';updated.finished='';
  }
  change(remove(r),updated);return;
 }
 const inc=advance({...q,pos:0,total:0},r).pos;
 const reopen=q.kind==='film'&&q.status==='finished'?{status:'watching',finished:''}:{};
 change(remove(r),{...q,...reopen,pos:Math.max(0,q.pos-inc)});return;
 }
 if(!r||!confirm(T(r.kind==='task'?'Удалить задачу и подзадачи? Время останется в журнале.|Delete the task and subtasks? Logged time will be kept.':['film','book'].includes(r.kind)?'Удалить запись, цитаты и историю этой карточки?|Delete entry, quotes and progress history?':'Удалить запись?|Delete this entry?')))return;
 const more=rows.filter(q=>q.book===k||q.id==='due_'+k).map(remove);
 if(r.kind==='task'&&r.project&&k==='due_'+r.project&&get(r.project))more.push({...get(r.project),skipDue:true});
 if(r.kind==='project')more.push(...tasks.filter(t=>t.project===k&&t.id!=='due_'+k).map(t=>({...t,project:''})));
 modal.close();change(...stopTask(k),...stopTask('due_'+k),...more,remove(r));return}
 case 'taskTime':openForm({kind:'log',cat:taskCat(r),task:r.id,title:r.title,project:r.project||''});return;
 case 'addSteps':openForm(r);$('#edit').elements.namedItem('checklist').focus();return;
 case 'taskStep':{
  const steps=r.steps.map((s,i)=>i===+el.dataset.index?{...s,day:s.done?'':date(),done:!s.done}:s);
  change(...updateTask(withSteps(r,steps)));return}
 case 'done':{const t=completeTask(r);if(t)change(...updateTask(t));return}
 case 'status':if(r.status!=='doing'&&!allowTaskStart(r))return;change(...updateTask({...r,status:r.status==='doing'?'open':'doing'}));return;
 case 'slot':{
 const n=+el.dataset.length;show(taskCat(r)==='science'?'Научный фокус|Research focus':'Блок работы|Work block',item(r.title,dur(n*min))+`<div class="actions">${btn('status',r.status==='doing'?'Пауза|Pause':'В работу|Start task',k)}<button data-a="credit" data-id="${k}" data-length="${n}" class="primary">${T('Зачесть блок|Complete block')}</button>${edit(r)}</div>`);return}
 case 'credit':{const spent=Number(r.spent||0)+Number(el.dataset.length);modal.close();change(...updateTask({...r,spent,credited:today,status:spent>=r.estimate&&!r.steps?.some(s=>!s.done)?'done':'open'}));return}
 case 'view':view=k;break;
 case 'prev':case 'next':{let dx=a==='next'?1:-1;cal=view==='week'?shift(cal,dx*7):date(new Date(+cal.slice(0,4),+cal.slice(5,7)-1+dx,1));break}
 case 'now':cal=today;break;
 case 'day':cal=k;break;
 case 'range':range=k;break;
 case 'balanceSpan':balanceSpan=k;break;
 case 'statSpan':statSpan=k;break;
 case 'sleepEntry':{const end=Math.floor(Date.now()/min)*min;openForm({kind:'log',cat:'sleep',title:T(catBase.sleep),start:end-8*3600000,end});return}
 case 'run':if(k==='sleep'||!categories.some(c=>c.id===k&&!c.archived)||timers.some(t=>t.cat===k))return;change(...start(k,label(r)));return;
 case 'stop':{const t=k?timers.find(x=>x.id===k):timers.length===1?timers[0]:null;if(t)change(...stopRows(t));return}
 case 'archive':if(!r.archived&&r.kind==='category'&&!confirm(T('Убрать категорию? История сохранится. Для работы остановится автоучёт.|Remove category? History stays. Removing Work stops automatic tracking.')))return;
 modal.close();change(...timers.filter(t=>t.cat===k).flatMap(t=>stopRows(t)),{...r,archived:!r.archived,disabledAt:Date.now()});return;
 case 'increase':change({id:'h_'+k+'_'+today,kind:'healthlog',day:today,exercise:k,...get('h_'+k+'_'+today),value:+(amount(r)+r.step).toFixed(2)});return;
 case 'healthlog':{const d=fitDate||today;openForm({kind:'healthlog',exercise:k,value:amount(r,d),day:d,notes:get('h_'+k+'_'+d)?.notes});return}
 case 'advance':change({...r,pos:Math.min(r.total,r.pos+1)});return;
 case 'quote':openForm({kind:'quote',book:k});return;
 case 'progress':openForm({kind:'progress',book:k});return;
 case 'bump':{
 if(r.kind==='book'&&r.percent!=null){
  if(r.percent>=100)return toast('Достигнут конец. Измените статус.|Finished. Update the status.');
  const p={id:id(),kind:'progress',day:today,book:k,pages:0,minutes:0,percent:Math.min(100,+(r.percent+1).toFixed(2))};
  const session=asPercentSession(r,{...p,updated:Date.now()});
  change(advance(r,session),session);return;
 }
 const n=Math.min(r.total?r.total-r.pos:10,r.type==='series'?1:10);if(n<=0)return toast('Достигнут конец. Измените статус.|Finished. Update the status.');
 const audio=measure(r)===T('мин|min')&&r.kind==='book',p={kind:'progress',id:id(),day:today,book:k,pages:audio?0:n,minutes:audio?n:0};if(r.type==='series')p.season=r.season||1;change(advance(r,p),p);return}
 case 'exception':case 'scienceEvent':modal.close();change({id:'ex_'+k,kind:'exception',work:a==='exception'&&!r.work,science:a==='scienceEvent'&&!r.science});return;
 case 'bridge':download('Dayline-Mac.json',{projectId:DAYLINE.firebase.projectId,apiKey:DAYLINE.firebase.apiKey,owner:DAYLINE.owner});return;
 case 'unlink':if(confirm(T('Сначала остановите Bridge. Удалить копии событий из Dayline?|Stop Bridge first. Remove imported events from Dayline?')))change(...all('icloud').map(remove));return;
 case 'backup':download('Dayline-'+today+'.json',{app:'Dayline1',items:rows.filter(r=>(Object.hasOwn(kinds,r.kind)||r.kind==='stableLegacy'&&r.id==='stableLegacy'||r.kind==='gear'&&r.id==='gear'||r.kind==='wallet'&&r.id==='wallet'||r.kind==='talents'&&r.id==='talents'))});return;
 case 'print':window.print();return;
 }
 render();
}
document.addEventListener('click',e=>{const el=e.target.closest('button[data-a]');if(!el)return;const {a,id}=el.dataset;if(a==='status')modal.close();action(a,id,el)});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='search'){const pos=el.selectionStart;search=el.value;render();$('#search').focus({preventScroll:true});$('#search').setSelectionRange(pos,pos)}
 if(el.name==='genre'&&el.form?.querySelector('.genreChoices'))syncGenreChoices(el);
 if(el.name==='rating'){$('output').value=el.value;$('#edit .rating').style.setProperty('--score',el.value*20+'%')}
});
document.addEventListener('change',async e=>{
 const x=e.target;
 if(x.name==='gameWorld')return action('world',x.value);
 if(x.dataset.record){if(x.checked)portfolioSelection.add(x.dataset.record);else portfolioSelection.delete(x.dataset.record);render();return}
 if(x.name==='filmGenre'||x.name==='filmOrder'){action(x.name,x.value);return}
 if(x.name==='portfolioYear'){portfolioYear=x.value;render();return}
 if(x.id==='characterFile'&&x.files[0])return saveRig(x.files[0]);
 if(x.name==='cadence'||x.name==='metric')syncQuestFields(x.form);
 if(x.name==='seasonMode'){seasonChoice=x.value;prefsStore.setItem('dl.season',x.value);render();return}
 if(x.name==='type'&&$('#episodeFields'))filmFields(x.value);
 if(x.dataset.dateAction){action(x.dataset.dateAction,x.value);return}
 if(x.name==='statsDate'&&x.value){anchor=x.type==='month'?x.value+'-01':x.value;render();return}
 if(x.name==='statsYear'){anchor=x.value+'-01-01';render();return}
 if(['elfFile','silverFile'].includes(x.id)&&x.files[0]){
  const silver=x.id==='silverFile',key=silver?'silverPortrait':'portrait';
  if(get(key)&&!confirm(T('Заменить этот лист образов? Второй лист сохранится.|Replace this outfit sheet? The other sheet will be kept.'))){x.value='';return}
  try{
   const file=x.files[0];if(file.size>15e6)throw Error();
   const picture=await imageData(file,1500),probe=new Image();probe.src=picture;await probe.decode();
   if(Math.abs(probe.width/probe.height-1)>.02||silver&&Math.min(probe.width,probe.height)<1254)throw Error();
   let safe=picture;
   for(const size of [1150,1000,850]){
    if(safe.length<=870000)break;
    safe=await imageData(file,size);
   }
   if(!safe||safe.length>870000)throw Error();
   if(!ready||!x.isConnected)return;
   change({id:key,kind:'portrait',picture:safe,count:15});
  }catch{toast('Нужен квадратный лист из 15 образов до 15 МБ. Для второго листа минимум 1254 × 1254.|Choose a square 15-outfit sheet up to 15 MB. The second sheet must be at least 1254 × 1254.')}return;
 }
 if(x.id==='restoreVault'&&x.files[0]&&!get('vault')){
  try{const o=JSON.parse(await x.files[0].text());if(o.v!==1||o.id!=='vault'||o.kind!=='sealed'||![o.iv,o.data,o.salt].every(k=>typeof k==='string'&&/^[a-z0-9+/=]+$/i.test(k)))throw Error();
  if(!get('vault')&&confirm(T('Восстановить зашифрованный сейф?|Restore encrypted vault?')))change({id:'vault',kind:'sealed',v:1,salt:o.salt,iv:o.iv,data:o.data});
  }catch{toast('Проверьте файл сейфа.|Check your vault backup.')}return}
 if(e.target.id==='cal'&&e.target.value){cal=e.target.value;render()}if(e.target.id==='import')loadBackup(e.target.files[0]);if(e.target.name==='day'&&$('#edit')?.elements.value?.name==='value'){const f=$('#edit');if(f.dataset.exercise){f.elements.value.value=amount(find(f.dataset.exercise),e.target.value);f.elements.notes.value=get('h_'+f.dataset.exercise+'_'+e.target.value)?.notes||''}}});
let refreshAt=0,nextCheck=0,restoring=false;
function endSession(){
 portfolioSelection.clear();portfolioYear='';portfolioSpan='all';exportDraft=null;
 clearMedia();
 lock();modal.close();modal.innerHTML='';rows=[];calc();focusEnd=0;demo=ready=false;sync='';search='';refreshAt=0;root.innerHTML='';location.hash='';welcome();
}
function loginFailed(){
 Cloud.out().catch(()=>{});endSession();
 $('#error').textContent=T('Не удалось войти. Проверьте почту, пароль, UID, сеть и правила Firestore.|Sign-in failed. Check email, password, UID, network and Firestore rules.');
}
function receive(data,state,ids=[]){
 sync=state;
 const badge=$('#sync');
 if(badge){badge.className=state;badge.textContent=T(syncLabels[state])}
 if(!data){preserveStable();return}
 const first=!ready;
 const unchanged=!first&&page!=='settings'&&ids.length&&ids.every(id=>{
  const before=get(id),after=data.find(v=>v.id===id);
  return before?.kind==='icloud'&&after?.kind==='icloud'&&JSON.stringify(before.events)===JSON.stringify(after.events);
 });
 ready=true;rows=data;preserveStable();
 if(unchanged)return;
 if(first){
  const key=location.hash.slice(1);
  const folder=key.match(/^journal-folder=([\w-]{5,200})$/);
  page=folder?'journal':Object.hasOwn(nav,key)?key:'today';
  const params=new URLSearchParams(location.search),viewKey=params.get('view');
  // A direct case link opens the requested world without replacing the device's default.
  if(page==='quests'&&params.get('world')==='london'){
   london=true;space=classic=false;
   if(window.history?.replaceState){
    params.delete('world');params.delete('view');
    window.history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);
   }
  }
  sub=page==='quests'&&!classic&&['character','talents','mounts','gear'].includes(viewKey)?viewKey:'';
  cal=date();render();
  if(folder){
   location.hash='journal';
   openForm({id:'drivePrefs',kind:'drivePrefs',...get('drivePrefs'),folder:'https://drive.google.com/drive/folders/'+folder[1]});
  }
  return;
 }
 if(state==='saving'||pending){render();return}
 // Keep the latest remote data available for navigation. Defer idle-screen updates.
 calc();refreshAt ||= Date.now()+15000;
}
async function resume(){
 restoring=true;
 try{await Cloud.restore(receive,loginFailed,endSession)}
 catch{if(!ready)$('#error').textContent=T('Не удалось восстановить вход. Проверьте соединение.|Unable to restore session. Check connection.')}
 finally{restoring=false}
}
document.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target;if(f.id!=='login')return;
 if(restoring)return toast('Проверяю сохранённый вход…|Checking saved session…');
 const b=f.querySelector('button');b.disabled=true;$('#error').textContent=T('Подключение…|Connecting…');
 try{await Cloud.signin(f.elements.email.value.trim(),f.elements.password.value,receive,loginFailed,f.elements.remember.checked,endSession)}catch{loginFailed()}
});
window.addEventListener('hashchange',()=>{const p=location.hash.slice(1);if(ready&&Object.hasOwn(nav,p)&&p!==page)navigate(p)});
window.addEventListener('beforeunload',e=>{if(pending||sync==='saving'){e.preventDefault();e.returnValue=true}});
// Avoid replacing the page on an idle login screen or while editing a form.
setInterval(()=>{
 if(!ready)return;tick();
 if(focusEnd&&Date.now()>=focusEnd){focusEnd=0;toast('Время вышло. Сделайте перерыв.|Session complete. Take a break.')}
 if($('#focusTime'))$('#focusTime').textContent=clock(Math.max(0,focusEnd-Date.now()));
 const n=Date.now();
 if(n<nextCheck&&(!refreshAt||n<refreshAt))return;
 nextCheck=n+5000;
 if(document.hidden||modal.open||['INPUT','TEXTAREA','SELECT','IFRAME'].includes(document.activeElement?.tagName)||document.querySelector('iframe[data-drive]:focus')||[...document.querySelectorAll('.driveFrame audio')].some(a=>!a.paused))return;
 const eventBoundary=['today','time','work','calendar'].includes(page)&&[...agenda,...todo.blocks].some(e=>[e.start,e.end].some(t=>t>now&&t<=n));
 if((refreshAt&&n>=refreshAt)||date(n)!==today||eventBoundary){
  const opened=[...root.querySelectorAll('details')].map(e=>e.open);
  render();root.querySelectorAll('details').forEach((e,i)=>{if(opened[i])e.open=true});
 }
},1000);
if(window.DAYLINE&&typeof Cloud!=='undefined'&&Cloud.restore)resume();
welcome();
})();
