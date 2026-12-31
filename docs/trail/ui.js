'use strict';
(()=>{
const M=Trail,$=s=>document.querySelector(s),root=$('#app'),modal=$('#modal');
const names={o:'Олеся',r:'Роза'},labels={w:'Вес',s:'Шаги',p:'Планка',t:'Растяжка',a:'Пресс',log:'Дневник',all:'Полный комплекс'},units={w:'кг',s:'шагов',p:'с',t:'мин',a:'раз'};
const pages=['Сегодня','Дневник','Мы вдвоём','Героини','Награды','Путешествие','Настройки'];
const pathNames=['Долина пробуждения','Серебряный лес','Озеро отражений','Цветущие холмы','Обсерватория ветров','Солнечный берег','Изумрудные острова','Город фонтанов','Янтарная долина','Горы туманов','Хрустальные пещеры','Небесная цитадель'];
const badgeNames=['Искра','Первая звезда','Серебряный лист','Кристалл постоянства','Лунный амулет','Сердце леса','Крылья хранительницы','Корона стихий','Легенда года'];
const symbols=['✦','❖','❧','✧','☾','❀','✵','♕','☀'];
const now=()=>M.key(new Date()),fmt=(d,y=false)=>new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',...(y?{year:'numeric'}:{})}),num=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
const esc=s=>String(s??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';'),seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const seconds=v=>v<60?num(v)+' с':Math.floor(v/60)+' мин '+(v%60?num(v%60)+' с':'');
const value=(k,v)=>v==null?'–':v===true?'Выполнено':(k==='t'||k==='a')&&v===0?'Нет':k==='p'?seconds(v):num(v)+' '+units[k];
const btn=(a,t,c='')=>'<button type="button" class="'+c+'" data-act="'+a+'">'+t+'</button>';
const logo='<svg viewBox="0 0 64 64" fill="none" stroke="#f1d189" stroke-width="2.3" aria-hidden="true"><circle cx="32" cy="32" r="29"/><path d="M32 6C31 18 42 23 48 32C42 41 31 45 32 58C31 43 23 40 16 32C22 23 31 18 32 6Z"/><path d="M5 32H59M32 19V45M18 10Q8 25 15 38T43 56"/></svg>';
const bar=(v,max)=>'<div class="track"><i style="width:'+Math.min(100,Math.max(0,100*v/(max||1)))+'%"></i></div>';
const line=(a,b='')=>'<div class="line">'+a+b+'</div>',row=(a,b)=>'<div class="line row"><div>'+a+'</div><div>'+b+'</div></div>',card=(a,b='')=>'<section class="card">'+(a?'<h2>'+a+'</h2>':'')+b+'</section>';
const pill=s=>'<span class="pill">'+s+'</span>',empty=t=>'<p class="empty">'+t+'</p>',kick=t=>'<div class="kicker">'+t+'</div>';
const input=(k,t,v,attributes='')=>'<label>'+t+'<input name="'+k+'" value="'+esc(v)+'" '+attributes+'></label>';
const pick=(k,t,items,val)=>'<label>'+t+'<select name="'+k+'">'+Object.entries(items).map(([v,n])=>'<option value="'+v+'" '+(String(val)===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
let state=M.empty(),art={},me=null,at=now(),page=0,focus='o',metric='w',period=30,mode='raw',shiftView=null,loading=false,stamp=0,plan=null,errorTimer,edit,renderSeq=0;
const demo=false;
try{document.documentElement.classList.toggle('dark',localStorage.getItem('trailTheme')==='dark')}catch{}
function info(s){clearTimeout(errorTimer);$('#msg').textContent=s;errorTimer=setTimeout(()=>$('#msg').textContent='',6000)}
function err(e){
 const msg=({'auth/invalid-credential':'Проверьте адрес и пароль.','auth/invalid-login-credentials':'Проверьте адрес и пароль.','auth/email-already-in-use':'Этот адрес уже зарегистрирован. Выберите вход или восстановите пароль.','auth/weak-password':'Пароль должен содержать не менее шести символов.','permission-denied':'Нет доступа к дневнику. Проверьте адрес и подтвердите почту.','auth/too-many-requests':'Слишком много попыток. Попробуйте позже.','auth/network-request-failed':'Нет связи с Firebase.','unavailable':'Сеть недоступна. Повторите позже.'})[e.code]||(/^[А-ЯЁ]/.test(e.message)?e.message:'Не удалось завершить действие. Проверьте соединение и повторите.');
 const spot=modal.open?$('#err'):$('#notice');if(spot)spot.textContent=msg;else info(msg)
}
function download(name,data,type='application/json'){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([data],{type}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function login(view='entry'){
 me=null;modal.close();modal.innerHTML="";imageCache.clear();state=M.empty();art={};plan=null;stamp++;edit=null;
 const verify=view==='verify',reg=view==='new';
 root.innerHTML='<div class="center"><section class="grid login"><div class="sky">'+logo+'<div>'+kick('Дневник активности')+'<h1>Две тропы</h1><p>Наш путь к лучшей версии себя</p></div></div><div class="stack"><h2>'+(verify?'Подтвердите почту':reg?'Первый вход Розы':'Войти в дневник')+'</h2>'+
 (verify?'<p>Перейдите по ссылке из письма и войдите повторно. До подтверждения статистика закрыта.</p>'+btn('out','Вернуться ко входу','primary')+btn('resend','Запросить письмо ещё раз'):
 '<form class="stack" id="auth" data-mode="'+(reg?'new':'login')+'">'+input('email','Электронная почта','','type="email" required autocomplete="username"')+input('password','Пароль','','type="password" minlength="6" required autocomplete="'+(reg?'new-password':'current-password')+'"')+'<label><input type="checkbox" name="remember" checked> Запомнить на этом устройстве</label><button class="primary">'+(reg?'Создать аккаунт и подтвердить почту':'Войти')+'</button></form>'+
 (reg?btn('entry','У меня есть пароль','link'):line(btn('reset','Забыли пароль?','link'),btn('register','Первый вход Розы','link')))+
 '<small>Олеся входит с данными Dayline. Роза при первом входе задаёт собственный пароль.</small>')+'<p class="warn" role="status" id="notice"></p></div></section></div>'
}
function boot(id,ready){
 if(!id||id==='verify')return login(id);
 modal.close();modal.innerHTML="";edit=null;imageCache.clear();shiftView=null;me=focus=id;at=now();page=0;state=M.empty();art={};plan=null;
 if(!ready){
  root.innerHTML='<main class="fit stack">'+card('Подключение дневника',id==='o'?'<p>Выберите закрытый пакет с архивом и образами. Сначала покажем сверку.</p><input aria-label="Архив и образы" type="file" id="pack" accept=".json"><div id="report"></div>':'<p>Олеся ещё не завершила перенос истории.</p>')+'<p id="notice" class="warn"></p>'+btn('out','Выйти')+'</main>';return
 }
 root.innerHTML='<p class="loader">Сверяем записи…</p>';
 Store.watch(state,art,render,e=>{Store.stop();login();err(e)})
}
function avatar(id){return '<span class="avatar '+id+'" style="background-image:url('+ (art.faces||'') +')"></span>'}
const imageCache=new Map();
async function paint(el,over){
 const version=++renderSeq;
 if(!el||!art.duo)return;
 const pictures=await Promise.all(['duo','goal','gain'].map(k=>{
  const src=art[k]||art.duo;if(!imageCache.has(src))imageCache.set(src,new Promise((ok,no)=>{const a=new Image();a.onload=()=>ok(a);a.onerror=no;a.src=src}));return imageCache.get(src)
 }));
 if(version!==renderSeq||!el.isConnected)return;
 const ctx=el.getContext('2d');ctx.drawImage(pictures[0],0,0,1122,1402);
 for(const id of M.people){
  const n=over!=null&&id===focus?over:M.form(state[id],at).amount;
  if(!n)continue;
  const x=id==='o'?0:562;
  ctx.save();ctx.beginPath();ctx.rect(x,349,560,780);ctx.clip();ctx.globalAlpha=Math.abs(n);
  ctx.drawImage(pictures[n<0?1:2],0,0,1122,1402);ctx.restore()
 }
}
function scene(){return '<div class="scene">'+(art.duo?'<canvas width="1122" height="1402" aria-label="Олеся слева, Роза справа"></canvas>':'<b>Загрузка портретов…</b>')+'</div>'}
function dateBar(){return '<div class="flex datebar">'+btn('prev','‹')+'<input type="date" id="date" aria-label="Дата дневника" max="'+now()+'" value="'+at+'">'+(at<now()?btn('next','›')+btn('today','Сегодня','link'):'')+'</div>'}
function pickPerson(){return '<div class="actions">'+M.people.map(id=>btn('person:'+id,names[id],id===focus?'active':'')).join('')+'</div>'}
function level(id){
 const g=M.progress(state[id],at);
 return '<div class="flex">'+avatar(id)+'<div><h3>'+names[id]+'</h3><small>Уровень '+g.level+' · '+num(g.xp)+' опыта · '+g.stars+' из 54 наград</small></div></div>'+bar(g.xp,g.next)+'<small>До уровня '+(g.level+1)+' · '+num(Math.max(0,g.next-g.xp))+' опыта и '+Math.max(0,g.level*7-g.days)+' дн.</small>'
}
function stats(x){
 const r=M.progress(x,at),k=r.weights.at(-1),delta=k&&x.profile.start?+(k[1]-x.profile.start).toFixed(2):null;
 return '<div class="grid three keep">'+[['Вес',k?num(k[1])+' кг':'–'],['От старта',delta!=null?(delta>0?'+':'')+num(delta)+' кг':'–'],['Цель',x.profile.goal?num(x.profile.goal)+' кг':'–']].map(([a,b])=>'<div><small>'+a+'</small><h3>'+b+'</h3></div>').join('')+'</div>'+(k?'<small>Замер за '+fmt(k[0],true)+'</small>':'')
}
function streaks(id){
 const x=state[id],st=M.progress(x,at).stats;
 return M.skills.map(k=>{
  const c=st[k],next=M.marks.find(v=>v>c.now);
  return row('<b>'+labels[k]+'</b><small>Рекорд · '+c.best+' дн.</small>','<b>'+c.now+' дн.</b> '+(next?'<small>До значка · '+(next-c.now)+'</small>':pill('365+')))
 }).join('')
}
function home(){
 const x=state[me],r=x.days[at]||{},p=M.plan(x,at),g=M.progress(x,at),rest=p.rest.includes(new Date(at+'T12:00:00').getDay());
 const todayCard=card('',line('<h2>'+fmt(at,true)+'</h2>',btn('edit:'+at,M.recorded(r)?'Изменить':'Записать','primary'))+(rest?pill('День отдыха'):'')+
 '<div class="grid keep">'+['s','p','t','a'].map(k=>'<div class="metric"><small>'+labels[k]+'</small><h3>'+value(k,r[k])+'</h3>'+(k==='s'||k==='p'?bar(r[k]||0,p[k])+'<small>Цель · '+value(k,p[k])+'</small>':'')+'</div>').join('')+'</div>'+row('Вес за день','<b>'+value('w',r.w)+'</b>')+row('Комплекс',pill(g.full.includes(at)?'Выполнен':'Выполнено '+['s','p','t','a'].filter(k=>r[k]>=(p[k]||1)).length+' из 4')));
 return '<div class="dashboard"><div class="stack"><section class="cover"><div class="heroPic">'+(art.faces?'<img alt="Олеся и Роза" src="'+art.faces+'">':'')+'</div><div class="coverCopy">'+kick('Наш путь к лучшей версии себя')+line('<h2>'+pathNames[Math.min(11,Math.floor(M.team(state,at).route/200000))]+'</h2>',btn('page:5','Карта','gold'))+'</div></section>'+card('',level(me))+card('Динамика веса',stats(x)+chart('w',[me],30,'raw'))+'</div><div class="stack">'+todayCard+card('Мои серии',streaks(me)+btn('page:4','Все награды','link'))+'</div></div>'
}
function chart(k,ids,n,kind){
 const all=ids.map(id=>{
  const x=state[id],keys=Object.keys(x.days).filter(d=>d<=at&&(!n||d>=M.shift(at,1-n))&&x.days[d][k]!=null).sort();
  return keys.map(d=>{const v=x.days[d][k],p=M.plan(x,d);
   return [d,kind==='goal'?100*v/(p[k]||1):kind==='delta'?v-x.profile.start:kind==='percent'?(v-x.profile.start)*100/x.profile.start:+v]})
 });
 const flat=all.flat();if(!flat.length)return empty('За этот период записей нет');
 const start=n?M.shift(at,1-n):flat.map(r=>r[0]).sort()[0];
 const time=d=>Date.parse(d)/86400000,values=flat.map(r=>r[1]),hi=Math.max(...values),lo=Math.min(...values),gap=Math.max(.1,(hi-lo)*.12);
 const x=d=>66+502*(time(d)-time(start))/Math.max(1,time(at)-time(start)),y=v=>180-155*(v-lo+gap)/(hi-lo+2*gap);
 let out='<svg class="graph" viewBox="0 0 600 218" role="img" aria-label="'+labels[k]+' по дням">';
 for(const v of [...new Set([lo,(hi+lo)/2,hi])])out+='<path stroke="var(--line)" d="M63 '+y(v)+'H583"/><text fill="currentColor" font-size="15" text-anchor="end" x="57" y="'+(y(v)+5)+'">'+num(v)+'</text>';
 all.forEach((ls,i)=>{
  const color='var(--'+ids[i]+')';
  out+='<polyline stroke="'+color+'" stroke-width="3" stroke-linejoin="round" fill="none" points="'+ls.map(([d,v])=>x(d)+','+y(v)).join(' ')+'"/>';
  ls.forEach(([d,v],j)=>{out+='<circle fill="'+color+'" cx="'+x(d)+'" cy="'+y(v)+'" r="4"><title>'+names[ids[i]]+' · '+fmt(d)+' · '+num(v)+'</title></circle>';
   if(j===ls.length-1&&k==='w')out+='<text x="'+x(d)+'" y="'+(y(v)+6)+'" fill="#edb845" style="filter:drop-shadow(0 0 4px #edb845)" text-anchor="middle" font-size="22">★</text>'
  })
 });
 return out+'<g font-size="16" fill="currentColor"><text x="65" y="211">'+fmt(start)+'</text><text text-anchor="end" x="573" y="211">'+fmt(at)+'</text></g></svg>'
}
function filters(){
 return '<div class="actions">'+[[1,'День'],[7,'7 дней'],[30,'30 дней'],[90,'90 дней'],[0,'Всё время']].map(([k,v])=>btn('period:'+k,v,k===period?'active':'')).join('')+'</div>'
}
const relevant=id=>Object.keys(state[id].days).filter(d=>d<=at&&(!period||d>=M.shift(at,1-period))&&M.recorded(state[id].days[d])).sort().reverse();
function journal(compare){
 const ids=compare?M.people:[me];
 const summary=ids.map(id=>{
  const x=state[id],ds=relevant(id),sum=k=>ds.reduce((n,d)=>n+(x.days[d][k]||0),0),count=k=>ds.filter(d=>x.days[d][k]>0).length;
  return card('',line('<h2 class="'+id+'">'+(id==='o'?'☾ ':'❀ ')+names[id]+'</h2>',pill(ds.length+' дн. с записями'))+stats(x)+row('Шаги за период',num(sum('s')))+row('Планка за период',seconds(sum('p')))+row('Растяжка · Пресс',count('t')+' дн. · '+count('a')+' дн.')+'<details class="fold"><summary>Серии и рекорды</summary>'+streaks(id)+'</details>')
 }).join('');
 const rows=ids.flatMap(id=>relevant(id).map(d=>[id,d])).sort((a,b)=>b[1].localeCompare(a[1]));
 let modes=metric==='w'?{raw:'Вес, кг',delta:'От старта, кг',percent:'От старта, %'}:{raw:metric==='p'?'Секунды':'Шаги',goal:'Выполнение цели, %'};
 return line(filters(),compare?btn('export','Скачать CSV'):btn('edit:'+at,'Запись за '+fmt(at),'primary'))+
 '<div class="'+(compare?'grid':'stack')+'">'+summary+'</div>'+card('',line('<div class="actions">'+['w','s','p'].map(k=>btn('metric:'+k,labels[k],k===metric?'active':'')).join('')+'</div>','<div class="actions">'+Object.keys(modes).map(k=>btn('mode:'+k,modes[k],mode===k?'active':'')).join('')+'</div>')+ids.map(id=>'<b class="'+id+'">● '+names[id]+'</b>　').join('')+chart(metric,ids,period,mode))+
 card('История',rows.length?'<div class="table"><table><thead><tr><th>Дата</th><th>Героиня</th>'+M.fields.map(k=>'<th>'+labels[k]+'</th>').join('')+'<th></th></tr></thead><tbody>'+rows.map(([id,d])=>'<tr><td>'+fmt(d,true)+'</td><td class="'+id+'">'+names[id]+'</td>'+M.fields.map(k=>'<td>'+value(k,state[id].days[d][k])+'</td>').join('')+'<td>'+(id===me?btn('edit:'+d,'Изменить','link'):'')+'</td></tr>').join('')+'</tbody></table></div>':empty('Записей пока нет'))
}
function gem(i,j){
 const c=['#335680','#775294','#377e61','#a24e59','#467681','#836438'][j%6],n=5+i;
 return '<svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="36" fill="'+c+'" stroke="#b48b48" stroke-width="3"/><circle cx="45" cy="45" r="29" stroke="#f5d992" fill="none"/>'+seq(n,k=>'<path transform="rotate('+360*k/n+' 45 45)" fill="#f3d9a1" d="M45 2L50 12L45 22L40 12Z"/>')+'<text x="45" y="55" font-size="29" text-anchor="middle" fill="#ffe4a8">'+symbols[i]+'</text></svg>'
}
function badges(){
 const g=M.progress(state[focus],at);
 return line(pickPerson(),pill(g.stars+' из 54'))+'<small>Награды остаются после перерыва. Множитель показывает число полных серий. Исправление старых записей пересчитывает результат.</small>'+M.skills.map((k,j)=>{
  const c=g.stats[k];
  return card('',line('<h2>'+labels[k]+'</h2>','<small>Сейчас '+c.now+' дн. · Рекорд '+c.best+' дн.</small>')+'<div class="badges">'+seq(9,i=>'<div class="gem '+(c.repeat[i]?'':'locked')+'">'+gem(i,j)+'<b>'+badgeNames[i]+'</b><small>'+M.marks[i]+' дн.'+(c.repeat[i]?' · × '+c.repeat[i]:'')+'</small></div>')+'</div>')
 }).join('')
}
function quest(title,n,v,unit){
 return '<div class="row">'+line('<h3>'+title+'</h3>',n>=v?pill('Выполнено'):'')+bar(n,v)+'<small>'+num(n)+' из '+num(v)+' '+unit+'</small></div>'
}
function mapView(){
 const team=M.team(state,at),loc=Math.min(11,Math.floor(team.route/200000)),walk=M.people.map(id=>M.progress(state[id],at).steps);
 return '<section class="cover sky" style="background-position:center 45%;background-size:cover;padding:28px">'+kick('Остановка '+(loc+1)+' из 12')+'<h1>'+pathNames[loc]+'</h1><p>'+num(team.steps)+' шагов вместе</p></section>'+
 '<div class="grid">'+card('Вклад в путь',row('Олеся',num(walk[0])+' шагов')+row('Роза',num(walk[1])+' шагов')+quest(loc===11?'Завершение маршрута':'К следующей остановке',team.route,200000*(loc+1),'шагов')+'<small>На каждые 200 000 шагов пути каждая вносит не меньше четверти. Остальные шаги сохраняются в общей сумме.</small>')+
 card('Общие испытания',quest('Дорога через лес',team.route,100000,'шагов')+quest('Две звезды',team.best,7,'дней подряд с полным комплексом у обеих')+quest('Сила союза',team.both,20,'совместных комплексов'))+'</div>'+
 '<div class="route">'+pathNames.map((name,i)=>'<div class="stop '+(i<=loc?'open':'')+'">'+gem(i%9,i)+'<small>Глава '+(i+1)+'</small><h3>'+name+'</h3><small>'+num(i*200000)+' шагов</small></div>').join('')+'</div>'
}
function heroes(){
 const x=state[focus],g=M.progress(x,at),f=M.form(x,at),p=x.profile;
 return '<div class="dashboard"><div class="cover">'+scene()+'<div class="float">☾ Олеся　·　❀ Роза</div></div><div class="stack">'+card('',pickPerson()+'<br>'+level(focus)+
 '<div class="row">'+stats(x)+'</div><p>'+(f.avg?'Среднее за 7 дней до '+fmt(f.asOf)+' · '+num(f.avg)+' кг':'Пока нет замеров')+'</p>'+
 '<small>'+(p.show?'Фигура меняется в обе стороны относительно исходного образа.':'Изменения фигуры выключены.')+'</small><label class="row">Примерка · без записи в дневник<input id="try" type="range" min="-100" max="100" value="'+Math.round((shiftView??f.amount)*100)+'"></label>'+line('<small>У цели</small>','<small>Прибавка</small>')+btn('actual','Показать по замерам','link'))+
 card('Навыки',row('Выносливость',num(g.steps)+' шагов')+row('Сила',seconds(g.sec)+' в планке')+row('Гибкость',g.stats.t.count+' дн.')+row('Постоянство',g.stats.log.best+' дн. подряд')+row('Самодисциплина',g.days+' записанных дней'))+
 card('Личные испытания',quest('Лёгкая поступь',g.stats.s.count,30,'дней с нормой шагов')+quest('Стальная опора',g.sec,3600,'с в планке')+quest('Ритм',g.stats.all.count,21,'полных комплексов'))+'</div></div>'
}
function settings(){
 const x=state[me],p=x.profile,z=M.plan(x,now());
 return '<div class="grid"><form id="plans" class="card stack"><h2>Мои цели · '+names[me]+'</h2>'+
 input('goal','Желаемый вес, кг',p.goal,'type="number" step=".01" min="1" max="1000" required')+
 input('s','Шагов в день',z.s,'type="number" min="1" max="1000000" step="1" required')+
 input('p','Планка, секунд',z.p,'type="number" min="1" step="1" max="86400" required')+
 '<div><b>Дни отдыха</b><div class="pick">'+['Вс','Пн','Вт','Ср','Чт','Пт','Сб'].map((l,i)=>'<label><input name="rest" type="checkbox" value="'+i+'" '+(z.rest.includes(i)?'checked':'')+'>'+l+'</label>').join('')+'</div><small>План и отдых действуют с сегодняшнего дня. Пропущенный отдых не обрывает серию и не добавляет дней.</small></div><label><input name="show" type="checkbox" '+(p.show?'checked':'')+'> Менять силуэт по динамике веса</label><button class="primary">Сохранить цели</button></form><div class="stack">'+
 card('Мой дневник','<p>Показатели и достижения видны обеим героиням. Заметки доступны только автору. Цели для серий действуют в этом трекере.</p><div class="row actions">'+btn('backup','Мой архив JSON')+btn('export','Сравнение CSV')+'</div>')+
 card('Опыт и награды','<p>День с записью приносит 10 опыта. Личная норма шагов даёт 25, планка по цели, растяжка и пресс – по 15. Ещё 10 приносит полный комплекс.</p><p>Первый уровень развития требует 400 опыта и 7 разных дней. Снижение и прибавка веса не меняют опыт.</p>')+
 card('Устройство',line(btn('theme','Сменить тему'),btn('out',demo?'Сбросить пример':'Выйти')))+
 '</div></div>'
}
function render(){
 if(!me)return;
 const pos=$('nav')?.scrollLeft||0;
 root.innerHTML='<header><div class="wrap">'+
 '<div class="line top"><div class="logo">'+logo+'Две тропы</div><div class="actions"><small>'+names[me]+' · '+(demo?'Пример':navigator.onLine?'В сети':'Без сети')+'</small>'+(me==='o'&&!demo?'<a style="color:inherit;text-underline-offset:4px" href="../#health" target="_blank" rel="noopener">Dayline</a>':'')+btn('theme',document.documentElement.classList.contains('dark')?'Светлая':'Тёмная')+(demo?btn('switch','Сменить профиль'):btn('out','Выйти'))+'</div></div>'+
 '<nav>'+pages.map((t,i)=>btn('page:'+i,t,page===i?'on':'')).join('')+'</nav></div></header><main class="stack">'+
 (demo?'<div class="pill">Демонстрационные записи · изменения только до закрытия страницы</div>':'')+
 line('<h1>'+(page===0?(at===now()?'Сегодня':'Другой день'):pages[page])+'</h1>',page<6?dateBar():'')+
 [home,()=>journal(false),()=>journal(true),heroes,badges,mapView,settings][page]()+'</main>';
 $('nav').scrollLeft=pos;
 const active=$('nav .on');if(active.offsetLeft+active.offsetWidth>innerWidth+pos||active.offsetLeft<pos)$('nav').scrollLeft=active.offsetLeft-16;
 if(page===3)paint($('canvas'),shiftView).catch(()=>info('Не удалось показать иллюстрацию'))
}
function exercise(k,label,unit,r){
 return '<div class="grid keep">'+pick(k+'flag',label,{'':'Нет записи',yes:'Выполнено',no:'Не выполнено'},r[k]==null?'':r[k]?'yes':'no')+input(k,unit+' · по желанию',r[k]===true||!r[k]?'':r[k],'type="number" min="0.1" step="0.1" max="'+(k==='t'?1440:100000)+'" inputmode="decimal"')+'</div>'
}
function openDay(d){
 if(!M.valid(d)||d>now())return;
 const x=state[me],r={...x.days[d]},oldNote=x.notes[d]?.text||'';
 edit={d,r,oldNote,id:me};
 modal.innerHTML='<form class="stack" id="day">'+line('<h2>'+names[me]+' · '+fmt(d,true)+'</h2>',btn('cancel','Закрыть','link'))+
 '<div class="grid keep">'+input('w','Вес, кг',r.w,'type="number" min="1" max="1000" step="0.01" inputmode="decimal"')+input('s','Шаги',r.s,'type="number" min="0" max="1000000" step="1" inputmode="numeric"')+'</div>'+
 input('p','Планка, секунд',r.p,'type="number" min="0" max="86400" step="0.1" inputmode="decimal"')+'<small id="min">'+(r.p?seconds(r.p):'Можно ввести, например, 95 секунд')+'</small>'+
 exercise('t','Растяжка','Минуты',r)+exercise('a','Пресс','Повторы',r)+
 '<label>Личная заметка<textarea name="text" maxlength="4000">'+esc(oldNote)+'</textarea></label>'+
 ['w','s'].filter(k=>x.notes[d]?.[k]).map(k=>'<small>'+labels[k]+' · '+esc(x.notes[d][k])+'</small>').join('')+
 '<small>Очистите отдельное поле, чтобы удалить его значение.'+(me==='o'?' Показатели синхронизируются с Dayline.':'')+'</small><div class="warn" role="alert" id="err"></div>'+
 line('<button class="primary">Сохранить</button>',M.recorded(r)?btn('clear','Удалить показатели','danger'):'')+'</form>';modal.showModal()
}
async function submitDay(f,clear=false){
 const {d,r,oldNote,id}=edit;if(me!==id)return;
 const a=new FormData(f),newRow={};
 if(!clear){
  for(const k of M.fields){
   const v=a.get(k),flag=a.get(k+'flag');
   if(flag==='no')newRow[k]=0;else if(v!=='')newRow[k]=Number(v);else if(flag==='yes')newRow[k]=true;
   if(k in newRow&&!M.ok(k,newRow[k]))throw Error('Проверьте поле «'+labels[k]+'»')
  }
 }
 const removed=M.fields.filter(k=>r[k]!=null&&newRow[k]==null);
 if(removed.length&&!confirm('Удалить за '+fmt(d,true)+' у '+names[id]+(id==='o'?' в обоих приложениях':'')+' следующие показатели? '+removed.map(k=>labels[k]).join(', ')))return;
 const text=clear?oldNote:a.get('text').trim();
 if(!M.recorded(newRow)&&!removed.length&&!text&&!oldNote)throw Error('Добавьте показатель или заметку.');
 if(demo){state[me].days[d]=newRow;state[me].notes[d]={text}}else await Store.save(d,r,newRow,text,oldNote);
 at=d;modal.close();render();info(demo?'Изменено в примере':'Сохранено в Firebase')
}
async function run(fn){
 if(loading)return;loading=true;
 const buttons=[...document.querySelectorAll('button:not(:disabled)')];buttons.forEach(b=>b.disabled=true);
 try{await fn()}catch(e){err(e)}finally{loading=false;buttons.forEach(b=>b.disabled=false)}
}
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,a=new FormData(f);
 run(async()=>{
  if(f.id==='auth')await Store.login(f.dataset.mode,a.get('email').trim(),a.get('password'),a.has('remember'));
  if(f.id==='day')await submitDay(f);
  if(f.id==='plans'){
   const rest=a.getAll('rest').map(Number);if(rest.length===7)throw Error('Нужен хотя бы один активный день');
   const p={goal:+a.get('goal'),show:a.has('show'),plans:{[now()]:{s:+a.get('s'),p:+a.get('p'),rest}}};
   if(demo)state[me].profile={...state[me].profile,...p,plans:{...state[me].profile.plans,...p.plans}};else await Store.profile(p);
   render();info('Цели сохранены')
  }
 })
});
function csv(){
 const lines=[['Дата','Героиня','Вес (кг)','Шаги','Планка (с)','Растяжка (мин)','Пресс (повторы)']];
 for(const id of M.people)for(const d of relevant(id))lines.push([d,names[id],...M.fields.map(k=>{const v=state[id].days[d][k];return v===true?'Да':v==null?'':String(v).replace('.',',')})]);
 download('Trail-'+at+'.csv','\uFEFF'+lines.map(row=>row.join(';')).join('\r\n'),'text/csv;charset=utf-8')
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-act]')?.dataset.act;if(!action||loading)return;
 const [k,v]=action.split(':');
 run(async()=>{
  switch(k){
   case 'out':imageCache.clear();await Store.logout();login();return;
   case 'switch':me=focus=me==='o'?'r':'o';break;
   case 'entry':login();return;
   case 'register':login('new');return;
   case 'resend':await Store.login('resend');info('Проверьте почту');return;
   case 'reset':{const mail=$('input[name=email]');if(!mail.reportValidity())return;await Store.login('reset',mail.value.trim());info('Если адрес зарегистрирован, письмо придёт на почту');return}
   case 'theme':{const dark=document.documentElement.classList.toggle('dark');try{localStorage.setItem('trailTheme',dark?'dark':'light')}catch{}break}
   case 'page':page=+v;focus=me;shiftView=null;scrollTo(0,0);break;
   case 'person':focus=v;shiftView=null;break;
   case 'actual':shiftView=null;break;
   case 'period':period=+v;break;
   case 'metric':metric=v;mode='raw';break;
   case 'mode':mode=v;break;
   case 'prev':at=M.shift(at,-1);shiftView=null;break;
   case 'next':if(at<now())at=M.shift(at,1);shiftView=null;break;
   case 'today':at=now();shiftView=null;break;
   case 'edit':openDay(v);return;
   case 'cancel':modal.close();return;
   case 'clear':await submitDay($('#day'),true);return;
   case 'export':csv();return;
   case 'backup':download('Trail-'+me+'-'+now()+'.json',JSON.stringify(state[me],null,2));return;
   case 'activate':{
    const panel=$('#report');panel.textContent='Переносим и проверяем…';
    const result=await Store.activate(plan);
    panel.innerHTML='<h2>Перенос проверен</h2><p>Дат в Firebase · Олеся '+result[0]+' · Роза '+result[1]+'</p>'+btn('reload','Открыть дневник');return
   }
   case 'report':download('Trail-differences.json',JSON.stringify(plan.conflicts));return;
   case 'reload':location.reload();return;
  }
  render()
 })
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='try'){shiftView=el.value/100;paint($('canvas'),shiftView);return}
 if(el.name==='p'&&modal.open)$('#min').textContent=seconds(+el.value);
 if(modal.open&&['t','a'].includes(el.name)&&el.value)el.form.elements[el.name+'flag'].value='yes';
 if(modal.open&&['tflag','aflag'].includes(el.name)&&el.value!=='yes')el.form.elements[el.name[0]].value=''
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='date'&&M.valid(el.value)&&el.value<=now()){at=el.value;shiftView=null;render()}
 if(el.id==='pack'&&el.files[0])run(async()=>{
  $('#report').textContent='Проверяем историю…';
  plan=await Store.prepare(JSON.parse(await el.files[0].text()));
  $('#report').innerHTML='<p>Дат у Олеси · '+Object.keys(plan.out.o.days).length+'<br>Дат у Розы · '+Object.keys(plan.out.r.days).length+'<br>Дополнений в Dayline · '+plan.creates.length+'<br>Различий · '+plan.conflicts.length+'</p><p>При совпадении дат и показателей сохраняется значение Dayline. Закрытые заметки остаются личными.</p>'+
    (plan.conflicts.length?'<details><summary>Посмотреть расхождения</summary>'+plan.conflicts.map(([d,k,a,b])=>row(fmt(d)+' · '+labels[k],value(k,a)+' / '+value(k,b))).join('')+'</details>'+btn('report','Скачать сверку'):'')+btn('activate','Перенести и проверить','primary')
 })
});
addEventListener('online',()=>{if(me&&$('nav'))render()});addEventListener('offline',()=>{if(me&&$('nav'))render()});
let current=now();setInterval(()=>{if(now()!==current){if(at===current)at=now();current=now();if($('nav'))render()}},30000);
Store.load(boot,e=>{login();err(e)}).catch(e=>{login();err(e)})
})();
