'use strict';
const Atelier=(()=>{
 const slots={head:'Венец',shoulders:'Наплечники',chest:'Доспех',arms:'Наручи',boots:'Сапоги',charm:'Амулет',cape:'Плащ',belt:'Пояс',ring:'Кольцо',weapon:'Оружие',pet:'Питомец',scene:'Место',tome:'Книга',look:'Образ',ride:'Скакун'};
 const stats=['Выносливость','Сила','Гибкость','Ловкость','Воля'],schools=['Движение','Равновесие','Постоянство'];
 const talents=['Лёгкий шаг','Крылья ветра','Стремительность','Каменная опора','Стальной щит','Мастерство','Ловкость','Ритм','Час пути','Тишина','Дыхание','Источник','Точность','Гармония','Плавность','Живой огонь','Сияние','Рассвет','Хроника','Верность пути','Мудрость','Порядок','Верный выбор','Печать воли','Наблюдение','Открытие','Хранительница'].map((name,i)=>({name,cell:[24,9,23,2,25,14,16,19,29,26,27,11,0,13,28,1,7,5,17,15,8,21,4,22,6,12,10][i],stat:[0,1,3,2,2,3,4,4,0][Math.floor(i/3)]}));
 const goods=[],by=new Map(),add=(slot,j,name,level,art,stat=-1,hue=0,task=null)=>{
  const o={key:slot+'-'+j,slot,j,name,level,art,stat,hue,task,bonus:stat<0?0:1+Math.floor(level/10),price:level*30};
  goods.push(o);by.set(o.key,o)
 };
 const feats={s:'дней с целью по шагам',p:'дней с целью по планке',t:'дней растяжки',a:'дней с прессом',all:'полных комплексов',run:'дней движения подряд',days:'активных дней',weeks:'недельных целей'};
 const sets=['Изумрудный лес','Лунный свет','Аметист','Пламя'];
 for(const [i,[slot,a,b,level,stat,k,n]] of [['head',0,9,4,4,'run',7],['shoulders',1,10,6,1,'p',12],['chest',5,14,7,1,'all',7],['arms',2,11,5,3,'a',7],['boots',6,15,3,0,'s',5],['cape',4,13,8,2,'t',14],['belt',3,12,4,3,'p',5],['ring',7,7,9,4,'weeks',4]].entries())
  sets.forEach((s,j)=>add(slot,j,slots[slot]+' · '+s,[level,6+2*i,24+3*i,50+3*i][j],j===1||j===2?b:a,(stat+(j===2?2:0))%5,(slot==='ring'?[0,120,190,-72]:[0,0,55,-38])[j],[k,n*[1,3,9,18][j]]));
 const levels=[2,3,4,6,9,12,16,21,27,35,46,60];
 ['Перо','Кинжал','Лук','Меч','Посох света','Клинок сумерек','Копьё зари','Серп луны','Арбалет','Молот рун','Звёздный жезл','Клинок дракона','Посох леса','Лунный посох'].forEach((n,j)=>add('weapon',j,n,levels[j]||[7,24][j-12],[40,41,23,42,22,42,43,44,45,46,21,47,20,21][j],1,j===5?95:0,j<4?['a',[3,8,15,22][j]]:null));
 ['Луна','Звезда','Кристалл','Ключ','Комета','Корона','Золотой лист','Кольцо прилива','Лотос','Око небес','Янтарное солнце','Вечное пламя'].forEach((n,j)=>add('charm',j,n,levels[j]+1,j+48,2,0,['t',[3,7,14,21,30,45,60,90,120,160,230,365][j]]));
 ['Звёздный сад','Лесная тропа','Долина','Архив','Рассвет','Лунная библиотека','Север','Сумерки','Золото','Водопад','Поляна','Аврора','Вечный рассвет'].forEach((n,j)=>add('scene',j,n,[1,2,3,4,5,7,10,14,20,28,39,55,72][j],['stars','glade','vale','study','glade','gallery','stars','vale','study','vale','glade','stars','gallery'][j],-1,[0,0,0,0,302,0,60,50,30,330,170,295,325][j],j===1?['days',3]:null));
 ['Совёнок','Лисёнок','Воронёнок','Рысёнок','Орлёнок','Феникс'].forEach((n,j)=>add('pet',j,n,[4,9,18,28,45,65][j],'pets',4,0,['run',[7,14,30,60,90,180][j]]));
 ['Книга троп','Летопись звёзд'].forEach((n,j)=>add('tome',j,n,[12,18][j],28+j,4));
 ['Волк','Олень','Снежный барс','Единорог','Бурый страж','Пантера','Грифон','Пегас','Цилинь','Дракон','Виверна','Жар-птица'].forEach((n,j)=>{
  add('ride',j,n,0,j<12?'mounts':'',-1);
  Object.assign(goods.at(-1),{idx:[1,3,7,2,9,4,6,5,8,0,10,11][j],days:[8,18,28,42,60,80,100,125,155,185,215,250][j],weeks:[3,6,10,14,19,25,32,40,49,58,68,80][j]})
 });
 ['Роса','Вереск','Ирис','Янтарь','Опал','Мята','Рубин','Лазурь','Сирень','Яшма','Шалфей','Агат','Жемчуг','Гранат','Затмение'].forEach((name,i)=>{
  for(let j=0;j<2;j++)add('look',2*i+j,name+(j?' · ночь':' · день'),1+5*i,j?14:5,-1,[0,285,70,315,120,25,205,50,90,165,350,240,15,190,255][i])
 });
 const points=g=>Math.min(81,Math.floor((g.level-1)/3));
 const best=g=>Math.max(0,...g.awards.map((a,i)=>a?[3,7,14,30,60,100][i]:0),g.bestMovement||0);
 function task(o,g){
  g=g.season||g;
  if(o.slot==='ride')return [[g.walkDays,o.days,'дней с целью по шагам'],[g.walkWeeks,o.weeks,'разных недель с выполненной целью']];
  if(!o.task)return [];
  const [k,n]=o.task;
  return [[k==='run'?best(g):k==='days'?g.days:k==='weeks'?g.wins:g.stats[k].count,n,feats[k]]]
 }
 const practice=o=>o.slot==='ride'||o.key==='scene-0'?0:Math.max(3,Math.min(18,o.level-3),Math.ceil(Math.max(0,o.level-9)*7.5));
 const ready=(o,g)=>(g.season||g).full.length>=practice(o);
 const earned=(o,g)=>!ready(o,g)?false:o.slot==='ride'?task(o,g).every(([v,n])=>v>=n):o.slot==='look'?false:g.level>=o.level||task(o,g).some(([v,n])=>v>=n);
 const owned=(o,g,d)=>earned(o,g)||d.bought.includes(o.key);
 function read(raw,g){
  let r;try{r=JSON.parse(raw)}catch{}
  const d={bought:[...new Set(Array.isArray(r?.bought)?r.bought:[])].filter(k=>by.get(k)?.price>0&&k!=='scene-0'),kit:{},ranks:talents.map(()=>0)};
  for(const [slot,key] of Object.entries(r?.kit||{})){
   const o=by.get(key);if(o&&o.slot===slot&&owned(o,g,d))d.kit[slot]=key
  }
  if(d.kit.tome)delete d.kit.weapon;
  for(let i=0;i<talents.length;i++)if(Number.isInteger(r?.ranks?.[i])&&canLearn(d,g,i))d.ranks[i]=Math.max(0,Math.min(r.ranks[i],3,free(d,g)));
  return d
 }
 const free=(d,g)=>points(g)-d.ranks.reduce((a,b)=>a+b,0);
 // Saved ranks use their original indices. Both leaves now require the root of their branch.
 const parent=i=>i%3?i-i%3:null;
 const bridges=[
  ['Ветер в парусах',2,4,0],['Шаг пантеры',5,7,3],['Хранительница ветра',0,8,4],
  ['Лунная тропа',11,13,2],['Солнечный круг',14,16,1],['Хранительница света',9,17,4],
  ['Вечный огонь',20,22,4],['Серебряная нить',23,25,0],['Хранительница времени',18,26,3]
 ];
 function bonds(d,g){
  return bridges.map(([name,left,right,stat],i)=>{
   const master=i%3===2,need=master?90:15;
   const keys=master?Array.from({length:9},(_,j)=>left+j):[left,right],rank=master?1:2;
   const active=keys.every(k=>d.ranks[k]>=rank)&&g.completed>=need;
   return {name,stat,keys,rank,need,active,bonus:master?8:3}
  })
 }
 const canLearn=(d,g,i)=>!!talents[i]&&Number.isInteger(i)&&free(d,g)>0&&d.ranks[i]<3&&(parent(i)===null||d.ranks[parent(i)]>0);

 const spent=d=>d.bought.reduce((s,k)=>s+by.get(k).price,0);
 const balance=(d,g)=>Math.max(0,Math.floor(g.xp/2)-spent(d));
 const canBuy=(o,g,d)=>ready(o,g)&&o.price>0&&!owned(o,g,d)&&balance(d,g)>=o.price&&(o.slot!=='look'||g.level>=o.level);
 function toggle(o,d,g){
  if(!owned(o,g,d))return false;
  if(d.kit[o.slot]===o.key)delete d.kit[o.slot];
  else{if(o.slot==='tome')delete d.kit.weapon;if(o.slot==='weapon')delete d.kit.tome;d.kit[o.slot]=o.key}
  return true
 }
 function buy(o,d,g){if(!canBuy(o,g,d))return false;d.bought.push(o.key);return toggle(o,d,g)}
 const threshold=n=>n*400+5*n*(n-1);
 return {parent,bonds,practice,ready,goods,by,slots,stats,schools,talents,points,task,earned,owned,read,free,canLearn,spent,balance,canBuy,toggle,buy,threshold}
})();
if(typeof module!=='undefined')module.exports=Atelier;

(()=>{
const M=Trail,$=s=>document.querySelector(s),root=$('#app'),modal=$('#modal');
const names={o:'Олеся',r:'Роза'},labels={w:'Вес',s:'Шаги',p:'Планка',t:'Растяжка',a:'Пресс',log:'Дневник',all:'Полный комплекс'},units={w:'кг',s:'шагов',p:'с',t:'мин',a:'раз'};
const pages=['Сегодня','Дневник','Мы вдвоём','Героини','Награды','Путешествие','Настройки'];
const pathNames=['Долина пробуждения','Серебряный лес','Озеро отражений','Цветущие холмы','Обсерватория ветров','Солнечный берег','Изумрудные острова','Город фонтанов','Янтарная долина','Горы туманов','Хрустальные пещеры','Небесная цитадель'];
const badgeNames=['Искра','Первая звезда','Серебряный лист','Кристалл постоянства','Лунный амулет','Сердце леса','Крылья хранительницы','Корона стихий','Легенда года'];
const symbols=['✦','❖','❧','✧','☾','❀','✵','♕','☀'];
const now=()=>M.key(new Date()),fmt=(d,y=false)=>new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',...(y?{year:'numeric'}:{})}),num=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:3});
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
try{document.documentElement.classList.toggle('dark',localStorage.getItem('trailTheme')!=='light')}catch{}
function info(s){clearTimeout(errorTimer);$('#msg').textContent=s;errorTimer=setTimeout(()=>$('#msg').textContent='',6000)}
function err(e){
 const msg=({'auth/invalid-credential':'Проверьте адрес и пароль.','auth/invalid-login-credentials':'Проверьте адрес и пароль.','auth/email-already-in-use':'Этот адрес уже зарегистрирован. Выберите вход или восстановите пароль.','auth/weak-password':'Пароль должен содержать не менее шести символов.','permission-denied':'Нет доступа к дневнику. Проверьте адрес и подтвердите почту.','auth/too-many-requests':'Слишком много попыток. Попробуйте позже.','auth/network-request-failed':'Нет связи с Firebase.','unavailable':'Сеть недоступна. Повторите позже.'})[e.code]||(/^[А-ЯЁ]/.test(e.message)?e.message:'Не удалось завершить действие. Проверьте соединение и повторите.');
 const spot=modal.open?$('#err'):$('#notice');if(spot)spot.textContent=msg;else info(msg)
}
function download(name,data,type='application/json'){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([data],{type}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function login(view='entry'){
 document.querySelector('.sportDialog')?.remove();
 resetCloset();me=null;modal.close();modal.innerHTML="";imageCache.clear();state=M.empty();art={};plan=null;stamp++;edit=null;
 const verify=view==='verify';
 root.innerHTML='<div class="center"><section class="grid login"><div class="sky">'+logo+'<h1>Две тропы</h1></div><div class="stack">'+
 (verify?'<h2>Подтвердите почту</h2><p>Запросите письмо на основную почту. Откройте ссылку в нём и вернитесь сюда.</p>'+btn('resend','Отправить письмо','primary')+btn('verified','Почта подтверждена')+btn('out','Другой логин','link'):
 '<form class="stack" id="auth" data-mode="login">'+input('email','Электронная почта','','type="email" required autocomplete="username" autocapitalize="none" spellcheck="false"')+input('password','Пароль','','type="password" minlength="6" required autocomplete="current-password"')+'<label><input type="checkbox" name="remember" checked> Запомнить меня</label><button class="primary">Войти</button></form>'+btn('reset','Забыли пароль?','link'))+
 '<p class="warn" role="status" id="notice"></p></div></section></div>'
}

function boot(id,ready){
 if(!id||id==='verify')return login(id);
 resetCloset();modal.close();modal.innerHTML="";edit=null;imageCache.clear();shiftView=null;me=focus=id;at=now();page=0;state=M.empty();art={};plan=null;
 if(!ready){
  root.innerHTML='<main class="fit stack">'+card('Подключение дневника',id==='o'?'<p>Выберите закрытый пакет с архивом и образами. Сначала покажем сверку.</p><input aria-label="Архив и образы" type="file" id="pack" accept=".json"><div id="report"></div>':'<p>Олеся ещё не завершила перенос истории.</p>')+'<p id="notice" class="warn"></p>'+btn('out','Выйти')+'</main>';return
 }
 root.innerHTML='<p class="loader">Сверяем записи…</p>';
 Store.watch(state,art,render,e=>{Store.stop();login();err(e)})
}
function avatar(id){return '<span class="avatar '+id+'" style="background-image:url('+ (art.faces||'') +')"></span>'}
const imageCache=new Map();
const A=Atelier,asset=n=>'../assets/'+n+'.webp';
const cropBoxes=[
 [3,30,110,58],[121,5,106,106],[261,2,54,109],[347,26,109,76],
 [1,117,112,109],[136,116,72,111],[250,117,68,109],[351,128,100,84],
 [11,234,96,109],[117,254,112,61],[234,234,108,106],[374,231,57,110],
 [3,375,111,69],[116,346,114,110],[253,345,71,110],[369,346,64,110],
 [12,7,103,106],[128,6,86,106],[242,3,95,111],[346,1,113,113],
 [21,118,74,111],[132,117,79,112],[247,116,81,113],[363,116,78,112]
];

function spriteBox(o){
 const n=o.art;
 if(typeof n==='number'){
  const [x,y,w,h]=n>=48?[n%4*115+2,Math.floor((n-48)/4)*460/3+1,111,150]:cropBoxes[n]||[n%4*115+1,Math.floor(n%16/4)*115+1,113,113];
  return [['items','magic','more','pendants'][Math.floor(n/16)],x/460,y/460,w/460,h/460]
 }
 if(o.slot==='pet'||o.slot==='ride'){
  const i=o.idx??o.j,pet=o.slot==='pet',cut=(pet?472:i>5?493:489)/1024;
  return [pet?'pets':i>5?'mounts2':'mounts',i%3/3,i%6>2?cut:0,1/3,i%6>2?1-cut:cut]
 }
 return [n,0,0,1,1]
}
function jewel(o){
 const [n,x,y,w,h]=spriteBox(o),ratio=o.slot==='scene'||o.slot==='pet'||o.slot==='ride'?1:w/h;
 return '<i class="artPiece" aria-hidden="true" style="width:'+Math.min(100,ratio*100)+'%;height:'+Math.min(100,100/ratio)+'%;background-image:url('+asset(n)+');background-size:'+(w===1?'cover':100/w+'% '+100/h+'%')+';background-position:'+(w===1?'center':100*x/(1-w)+'% '+100*y/(1-h)+'%')+';filter:hue-rotate('+o.hue+'deg)"></i>'
}
const contours={
 o:'M333 108 C369 92 428 135 427 218 L421 293 444 306 Q493 313 500 338 L515 399 510 401 Q509 476 521 533 L527 663 Q537 665 529 720 L529 764 Q522 801 480 809 Q479 836 460 925 L464 1000 Q471 1030 449 1188 L453 1221 Q458 1260 498 1289 Q511 1299 505 1314 L449 1320 394 1300 400 1192 Q398 1120 389 1095 Q381 1078 392 993 Q380 960 380 896 L364 731 Q350 769 289 958 Q266 1008 252 1060 L208 1199 Q203 1268 222 1325 L223 1336 Q191 1351 155 1337 Q150 1267 164 1198 Q174 1030 199 984 Q232 937 222 737 Q222 700 254 603 Q211 598 189 569 Q171 564 102 473 Q97 466 111 446 Q155 391 178 379 L210 341 Q237 315 264 304 Q285 281 277 211 Q272 132 333 108Z M240 397 Q253 407 256 425 Q266 508 290 511 L282 546 250 565 215 541 194 522 158 463Z M461 466 L456 515 Q457 553 495 671 L494 702 Q499 663 470 551Z',
 r:'M725 64 Q802 49 819 188 L835 264 Q880 270 888 297 L900 360 897 365 Q894 452 905 484 Q914 562 909 627 L912 683 Q915 730 899 762 L877 781 Q851 926 877 967 Q903 1027 919 1200 Q938 1284 981 1312 L988 1336 Q931 1356 909 1334 L877 1322 877 1209 Q858 1133 832 1092 Q815 1052 810 989 Q778 908 776 850 L750 708 Q734 809 747 890 Q750 907 742 956 Q756 1008 753 1051 L751 1177 758 1177 766 1247 762 1312 Q723 1321 698 1312 Q696 1297 709 1274 L718 1242 Q709 1180 707 1180 L674 1042 Q664 999 677 941 Q647 803 630 754 L631 770 616 752 631 791 Q595 784 591 765 L581 741 584 696 Q576 682 585 631 Q585 533 602 475 L609 365 604 361 612 311 Q616 278 661 275 Q635 232 664 124 Q675 75 725 64Z M655 367 L661 435 650 506 622 601 619 644 Q630 596 667 507 L669 455Z M846 365 L832 479 Q834 494 860 558 L875 639 Q878 592 854 510Z'
};
const hair={o:'M272 108H428L419 303 340 299 Q340 346 329 397 Q317 481 334 509 Q247 534 259 328Z',r:'M631 42H849L837 253 Q831 309 752 322 L790 283 711 273 722 318 Q640 310 631 242Z'};
function loadSprite(src){
 if(!imageCache.has(src))imageCache.set(src,new Promise((ok,no)=>{const a=new Image();a.onload=()=>ok(a);a.onerror=()=>{imageCache.delete(src);no(Error('Не открылась иллюстрация'))};a.src=src}));
 return imageCache.get(src)
}
async function paint(el,over){
 if(!el)return;const version=++renderSeq;el.dataset.paint=String(version);
 if(!el||!art.duo)return;
 const id=el.dataset.hero,left=id==='o',d=kitView(id),gear=el.dataset.base?{}:Object.fromEntries(Object.entries(d.kit).map(([s,k])=>[s,A.by.get(k)]));
 const look=gear.look;
 const base=await loadSprite(art.duo),images={};
 await Promise.all([...new Set(Object.values(gear).filter(o=>typeof o.art==='number').map(o=>spriteBox(o)[0]))].map(async n=>images[n]=await loadSprite(asset(n))));
 if(String(version)!==el.dataset.paint||!el.isConnected)return;
 const tmp=document.createElement('canvas');tmp.width=1500;tmp.height=1402;
 const c=tmp.getContext('2d');c.translate(180,0);
 const outline=new Path2D(contours[id]);
 function figure(p,filter='none'){
  c.save();c.clip(outline,'evenodd');if(boots){c.beginPath();c.rect(0,0,1122,1130);c.clip()}if(p)c.clip(new Path2D(p));c.filter=filter;c.drawImage(base,0,0,1122,1402);c.restore()
 }
 function layer(o,x,y,w,h,ang=0,mirror=false,top=0){
  if(!o)return;
  const [n,a,b,u,v]=spriteBox(o),img=images[n];c.save();c.translate(x,y);c.rotate(ang*Math.PI/180);if(mirror)c.scale(-1,1);
  c.beginPath();c.rect(-w/2,-h/2+h*top,w,h*(1-top));c.clip();
  if(o.hue)c.filter='hue-rotate('+o.hue+'deg)';
  c.drawImage(img,a*img.width,b*img.height,u*img.width,v*img.height,-w/2,-h/2,w,h);c.restore()
 }
 const {head,shoulders,chest,arms,boots,charm,belt,ring,weapon,tome}=gear;
 const cx=left?367:750,hy=left?765:739,hx=left?507:890;
 layer(gear.cape||look&&{...look,art:look.j%2?13:4},cx,left?790:757,left?727:760,1010);
 if(weapon){
  const j=weapon.j;
  if([4,10,12,13].includes(j)){
   c.save();c.translate(hx,hy);c.rotate(.066);c.translate(-hx,-hy);c.fillStyle='#59412a';c.fillRect(hx-8,292,16,931);c.fillStyle='#efc579';c.fillRect(hx-4,292,4,931);
   layer(weapon,hx,234,180,265);c.restore()
  }else if(j===2)layer(weapon,hx+64,hy-45,315,465,30,true);
  else if([1,3,5,11].includes(j))layer(weapon,hx+53,hy+165,150,510,-18);
  else if(j===6)layer(weapon,hx,hy-50,145,1110);
  else if(j===0)layer(weapon,hx+20,hy-134,121,312,8);
  else layer(weapon,hx+40,hy-100,248,335,19)
 }
 figure();
 if(look){
  const clothing=left?'M200 341L268 286 344 304 Q395 420 450 309 L507 335 519 399 469 421 483 627 497 703 476 798 484 1152 94 1152 234 646 250 604 342 609 346 533 274 532 248 395 190 356Z':'M593 350L640 263 674 270 Q757 375 836 266 L913 353 846 378 848 490 877 640 852 814 940 1152 648 1152 608 846 618 671 660 381Z';
  figure(clothing,'saturate(1.7) hue-rotate('+look.hue+'deg) brightness('+(look.j%2?.87:1.35)+')')
 }
 if(left){
  layer(chest||look,370,467,258,348,1);layer(belt,367,552,211,114,-1,false,.22);
  layer(shoulders,235,346,134,116,-8);layer(shoulders,475,352,118,116,7,true);
  if(chest||look||belt||shoulders){figure(hair.o);figure('M167 531L220 536 303 536 339 549 337 562 344 577 334 594 317 604 231 606 181 585Z')}
  layer(arms,188,532,83,151,-47);layer(arms,504,632,78,177,-6,true);
  layer(charm,383,360,114,142,-6);layer(head,356,148,142,67,-11,false,head?.j===1||head?.j===2?.29:0);
  layer(ring,299,581,19,21,-74);
 }else{
  layer(chest||look,750,424,250,338);layer(belt,751,512,203,113,0,false,.22);
  layer(shoulders,643,309,120,116,-6);layer(shoulders,862,306,120,116,7,true);
  if(chest||look||shoulders)figure(hair.r);
  layer(arms,604,596,82,179,6);layer(arms,887,590,83,183,-6,true);
  layer(charm,748,321,117,148);layer(head,733,106,144,68,-5,false,head?.j===1||head?.j===2?.29:0);
  layer(ring,601,749,22,18,-20)
 }
 if(boots){
  if(left){layer(boots,195,1185,162,331,11);layer(boots,444,1165,174,326,-4,true)}
  else{layer(boots,707,1161,152,318,-7);layer(boots,909,1179,168,348,-11,true)}
 }
 if(tome)layer(tome,hx+64,hy+60,190,228,-15);
 if(weapon||tome)figure(left?'M489 795L505 742 528 731 534 778 499 811 478 812Z':'M873 755 L888 719 913 718 912 790 861 788Z');
 const ctx=el.getContext('2d'),n=over??M.form(state[id],at).amount;
 ctx.clearRect(0,0,el.width,el.height);
 const center=left?330:761,rig=M.layout(id);
 for(let y=0;y<1402;y++){
  const z=y+(left?0:44),curve=Math.max(0,Math.min(1,(z-339)/180,(1100-z)/460)),factor=1+curve*(rig.bulk+n*(left?.105:.093));
  const source=y-rig.drop*Math.max(0,Math.min(1,(1130-y)/790));
  ctx.drawImage(tmp,0,source,1500,1,520+(cx-center)-(cx+180)*factor,y,1500*factor,1)
 }
}
function sideBySide(){
 return '<details class="card paired"><summary>Героини в одном масштабе · 165 и 170 см</summary>'+
 '<div class="together">'+M.people.map(id=>{
  const line=M.form(state[id],at),avg=line.avg&&state[id].profile.show?' · '+num(line.avg)+' кг':'';
  return '<figure><figcaption>'+names[id]+'<small>'+M.heights[id]+' см'+avg+'</small></figcaption><canvas width="1040" height="1402" data-hero="'+id+'" data-base="yes" aria-label="'+names[id]+' · '+M.heights[id]+' см"></canvas></figure>'
 }).join('')+'</div><small>Без экипировки. Рост показан в одном масштабе, вес – среднее за 7 дней до последнего замера. Изменения силуэта условны.</small></details>'
}

function dateBar(){return '<div class="flex datebar">'+btn('prev','‹')+'<input type="date" id="date" aria-label="Дата дневника" max="'+now()+'" value="'+at+'">'+(at<now()?btn('next','›')+btn('today','Сегодня','link'):'')+'</div>'}
function pickPerson(){return '<div class="actions">'+M.people.map(id=>btn('person:'+id,names[id],id===focus?'active':'')).join('')+'</div>'}
function level(id){
 const g=M.progress(state[id],at);
 return '<div class="flex">'+avatar(id)+'<div><h3>'+names[id]+'</h3><small>Уровень '+g.level+' · '+num(g.xp)+' опыта · '+g.stars+' из 54 наград</small></div></div>'+bar(g.xp,g.next)+'<small>До уровня '+(g.level+1)+' · '+num(Math.max(0,g.next-g.xp))+' опыта и '+Math.max(0,g.level*7-g.days)+' дн.</small>'
}
function stats(x){
 const r=M.progress(x,at),k=r.weights.at(-1),delta=k&&x.profile.start?+(k[1]-x.profile.start).toFixed(3):null;
 return '<div class="grid three keep">'+[['Вес',k?num(k[1])+' кг':'–'],['От старта',delta!=null?(delta>0?'+':'')+num(delta)+' кг':'–'],['Цель',x.profile.goal?num(x.profile.goal)+' кг':'–']].map(([a,b])=>'<div><small>'+a+'</small><h3>'+b+'</h3></div>').join('')+'</div>'+(k?'<small>Замер за '+fmt(k[0],true)+'</small>':'')
}
function streaks(id){
 const x=state[id],{stats:st,customStats}=M.progress(x,at);
 return [...M.skills,...Object.keys(customStats)].map(k=>{
  const c=st[k]||customStats[k],next=M.marks.find(v=>v>c.now);
  return row('<b>'+esc(labels[k]||c.name)+'</b><small>Рекорд · '+c.best+' дн.</small>','<b>'+c.now+' дн.</b> '+(next?'<small>До значка · '+(next-c.now)+'</small>':pill('365+')))
 }).join('')
}
function home(){
 const x=state[me],todayCard=planToday(x,at);
 return '<div class="dashboard"><div class="stack"><section class="card dress">'+arena(me)+'<div class="actions centered">'+btn('page:3','Моя героиня','gold')+btn('tab:goods','Лавка')+btn('tab:earn','Как заработать')+'</div></section>'+card('Динамика веса',stats(x)+chart('w',[me],30,'raw'))+'</div><div class="stack">'+todayCard+nextPrize(me)+levelPanel(me)+card('Мои серии',streaks(me)+btn('page:4','Все награды','link'))+'</div></div>'
}
function metricsFor(ids){
 const items=['w','s','p','t','a'].map(k=>({key:k,name:labels[k],unit:units[k]})),seen=new Set();
 for(const id of ids)for(const d of Object.keys(state[id].profile.plans).sort()){
  if(d>at)continue;
  for(const o of state[id].profile.plans[d].custom||[]){
   const code=sportKey(o.name)+'-'+o.unit;
   if(!seen.has(code)){seen.add(code);items.push({key:o.id,name:o.name+' · '+M.unitsExtra[o.unit],unit:M.unitsExtra[o.unit],code})}
  }
 }
 return items
}
function diagram(ids){
 const items=metricsFor(ids),m=items.find(m=>m.key===metric)||items[0];
 const modes=m.key==='w'?{raw:'кг',delta:'Изменение, кг',percent:'Изменение, %'}:{raw:m.unit,goal:'К цели, %'};
 const selector=(a,map,v)=>'<div class="switchLine">'+Object.entries(map).map(([k,t])=>btn(a+':'+k,esc(t),k===v?'picked':'')).join('')+'</div>';
 return '<section class="card diagram">'+line(selector('metric',Object.fromEntries(items.map(o=>[o.key,o.name])),m.key),selector('mode',modes,mode))+
 '<div class="legend">'+ids.map(id=>'<span class="'+id+'"><i></i>'+names[id]+'</span>').join('')+'</div>'+chart(m.key,ids,period,m.key===metric?mode:'raw',m)+'</section>'
}
function chart(k,ids,n,kind,m={name:labels[k],unit:units[k]}){
 const all=ids.map(id=>{
  const x=state[id];
  return calendarValues(x).flatMap(d=>{
   if(d>at||n&&d<M.shift(at,1-n))return [];
   const p=M.plan(x,d),key=m.code?p.custom.find(o=>sportKey(o.name)+'-'+o.unit===m.code)?.id:k;
   const val=M.entry(x,d)[key],goal=M.goal(p,key);
   if(val==null||kind==='goal'&&goal&&val===true)return [];
   if((kind==='delta'||kind==='percent')&&!x.profile.start)return [];
   return [[d,kind==='goal'?100*val/(goal||1):kind==='delta'?val-x.profile.start:kind==='percent'?(val-x.profile.start)*100/x.profile.start:+val,val]]
  })
 });
 const flat=all.flat();if(!flat.length)return empty('За этот период записей нет');
 const start=flat.map(r=>r[0]).sort()[0],end=flat.map(r=>r[0]).sort().at(-1);
 const time=d=>Date.parse(d)/86400000,values=flat.map(r=>r[1]),hi=Math.max(...values),lo=Math.min(...values);
 const span=hi-lo,rough=span/3,scale=Math.pow(10,Math.floor(Math.log10(rough||1))),step=([1,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*scale>=rough)||10)*scale;
 const bottom=span?Math.floor(lo/step)*step:lo-1,top=span?Math.ceil(hi/step)*step:lo+1;
 const compact=typeof innerWidth==='number'&&innerWidth<620,wide=ids.length===2||page===1,W=compact?352:wide?850:565,H=compact?209:wide?239:207,L=compact?60:wide?65:51,R=W-(compact?31:40),ground=H-35;
 const x=d=>start===end?(L+R)/2:L+(R-L)*(time(d)-time(start))/(time(end)-time(start)),y=v=>ground-(ground-23)*(v-bottom)/(top-bottom);
 const ticks=span?Math.round((top-bottom)/step)+1:3;
 let out='<div class="lineChart"><svg class="graph" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(m.name)+' по дням">';
 out+=seq(ticks,i=>{
  const v=bottom+(span?step:1)*i;
  return '<path stroke="currentColor" opacity=".18" vector-effect="non-scaling-stroke" stroke-width=".65" stroke-dasharray="1 5" d="M'+L+' '+y(v)+'H'+(R+8)+'"/><text class="axis" text-anchor="end" x="'+(L-12)+'" y="'+(y(v)+4)+'">'+num(v)+'</text>'
 });
 const labelsX=Math.min(compact?2:wide?6:4,1+time(end)-time(start));
 out+=seq(labelsX,i=>{
  const d=M.shift(start,Math.round((time(end)-time(start))*i/Math.max(1,labelsX-1)));
  return '<text class="axis" text-anchor="middle" x="'+x(d)+'" y="'+(H-9)+'">'+fmt(d)+'</text>'
 });
 const paths=[],dots=[],tips=new Map();
 all.forEach((ls,i)=>{
  if(!ls.length)return;
  const color='var(--'+ids[i]+')',points=ls.map(([d,v])=>[x(d),y(v)]),id='wash'+ids[i]+k;
  const slope=points.map(([a,b],j)=>j?(b-points[j-1][1])/(a-points[j-1][0]):0);
  const tangent=points.map((p,j)=>j===0?slope[1]:j===points.length-1?slope[j]:slope[j]*slope[j+1]<=0?0:2*slope[j]*slope[j+1]/(slope[j]+slope[j+1]));
  let path='M'+points[0];
  points.slice(1).forEach(([a,b],j)=>{
   const [u,v]=points[j],h=(a-u)/3;
   path+=' C'+[u+h,v+h*tangent[j],a-h,b-h*tangent[j+1],a,b].join(' ')
  });
  out+='<defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+color+'" stop-opacity=".065"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></linearGradient></defs>'+
   '<path d="'+path+' V'+ground+' H'+points[0][0]+'Z" fill="url(#'+id+')"/>';
  paths.push('<path class="thread" pathLength="1" stroke="'+color+'" stroke-linecap="round" fill="none" d="'+path+'"/>');
  ls.forEach(([d,v,orig],j)=>{
   const item=names[ids[i]]+' · '+(kind==='raw'&&(orig===true||m.unit==='отметка')?(orig?'Да':'Нет'):num(v)+' '+(kind==='percent'||kind==='goal'?'%':m.unit));
   tips.set(d,[...(tips.get(d)||[]),item]);
   if(j===ls.length-1)dots.push('<g transform="translate('+x(d)+' '+y(v)+')"><circle r="4" fill="'+color+'" opacity=".22"/><g transform="scale(.77)"><g class="starTip"><path fill="#fff1bc" d="M0 -10Q.9 -1 8 0Q.9 1 0 10Q-.9 1 -8 0Q-.9 -1 0 -10"/><path fill="'+color+'" d="M-8 -10l.6 3.4L-4 -6l-3.4.6L-8 -2l-.6-3.4L-12 -6l3.4-.6Z"/></g></g></g>');
   else if(ls.length<70)dots.push('<circle fill="'+color+'" cx="'+x(d)+'" cy="'+y(v)+'" r="1.15"/>')
  })
 });
 const dates=[...tips.keys()].sort();
 return out+paths.join('')+dots.join('')+dates.map((d,i)=>{
  const left=i?(x(d)+x(dates[i-1]))/2:L-12,right=i+1<dates.length?(x(d)+x(dates[i+1]))/2:R+12;
  return '<g class="plotHit" data-tip="'+esc([fmt(d,true),...tips.get(d)].join('　'))+'"><rect fill="transparent" x="'+left+'" y="6" width="'+(right-left)+'" height="'+ground+'"/><path stroke="currentColor" d="M'+x(d)+' 10V'+ground+'"/></g>'
 }).join('')+'</svg><output>Коснитесь линии, чтобы увидеть значения за день</output></div>'
}
const calendarValues=x=>M.calendar(x);
function graphTip(e){
 const point=e.target.closest?.('[data-tip]');if(!point)return;
 point.closest('.lineChart').querySelector('output').textContent=point.dataset.tip
}
document.addEventListener('pointerover',graphTip);
document.addEventListener('pointerdown',graphTip);

function filters(){
 return '<div class="actions">'+[[1,'День'],[7,'7 дней'],[30,'30 дней'],[90,'90 дней'],[0,'Всё время']].map(([k,v])=>btn('period:'+k,v,k===period?'active':'')).join('')+'</div>'
}
const relevant=id=>M.calendar(state[id]).filter(d=>d<=at&&(!period||d>=M.shift(at,1-period))).reverse();
function journal(compare){
 const ids=compare?M.people:[me];
 const summary=ids.map(id=>{
  const x=state[id],ds=relevant(id),sum=k=>ds.reduce((n,d)=>n+(M.entry(x,d)[k]||0),0),count=k=>ds.filter(d=>M.entry(x,d)[k]>0).length;
  return card('',line('<h2 class="'+id+'">'+(id==='o'?'☾ ':'❀ ')+names[id]+'</h2>',pill(ds.length+' дн. с записями'))+stats(x)+row('Шаги за период',num(sum('s')))+row('Планка за период',seconds(sum('p')))+row('Растяжка · Пресс',count('t')+' дн. · '+count('a')+' дн.')+'<div class="sportStats">'+sportStats(x,ds)+'</div><details class="fold"><summary>Серии и рекорды</summary>'+streaks(id)+'</details>')
 }).join('');
 const rows=ids.flatMap(id=>relevant(id).map(d=>[id,d])).sort((a,b)=>b[1].localeCompare(a[1]));
 const extra=(id,d)=>M.plan(state[id],d).custom.filter(o=>M.entry(state[id],d)[o.id]!=null).map(o=>esc(o.name)+' · '+(o.unit==='tick'?(M.entry(state[id],d)[o.id]?'Да':'Нет'):num(M.entry(state[id],d)[o.id])+' '+M.unitsExtra[o.unit])).join('<br>');
 return (!compare&&at===now()?addSportButton():'')+line(filters(),compare?btn('export','Скачать CSV'):btn('edit:'+at,'Запись за '+fmt(at),'primary'))+
 '<div class="'+(compare?'grid':'stack')+'">'+summary+'</div>'+diagram(ids)+(compare?sideBySide():'')+
 card('История',rows.length?'<div class="table"><table><thead><tr><th>Дата</th><th>Героиня</th>'+M.fields.map(k=>'<th>'+labels[k]+'</th>').join('')+'<th>Другие занятия</th><th></th></tr></thead><tbody>'+rows.map(([id,d])=>'<tr><td>'+fmt(d,true)+'</td><td class="'+id+'">'+names[id]+'</td>'+M.fields.map(k=>'<td>'+value(k,M.entry(state[id],d)[k])+'</td>').join('')+'<td>'+extra(id,d)+'</td><td>'+(id===me?btn('edit:'+d,'Изменить','link'):'')+'</td></tr>').join('')+'</tbody></table></div>':empty('Записей пока нет'))
}
function gem(i,j){
 const c=['#335680','#775294','#377e61','#a24e59','#467681','#836438'][j%6],n=5+i;
 return '<svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="36" fill="'+c+'" stroke="#b48b48" stroke-width="3"/><circle cx="45" cy="45" r="29" stroke="#f5d992" fill="none"/>'+seq(n,k=>'<path transform="rotate('+360*k/n+' 45 45)" fill="#f3d9a1" d="M45 2L50 12L45 22L40 12Z"/>')+'<text x="45" y="55" font-size="29" text-anchor="middle" fill="#ffe4a8">'+symbols[i]+'</text></svg>'
}
function badges(){
 const g=M.progress(state[focus],at);
 const more=Object.values(g.customStats);return line(pickPerson(),pill((g.stars+more.reduce((a,t)=>a+t.repeat.filter(Boolean).length,0))+' из '+(54+9*more.length)))+trophies(g)+'<small>Награды остаются после перерыва. Множитель показывает число полных серий. Исправление старых записей пересчитывает результат.</small>'+[...M.skills,...Object.keys(g.customStats)].map((k,j)=>{
  const c=g.stats[k]||g.customStats[k];
  return card('',line('<h2>'+esc(labels[k]||c.name)+'</h2>','<small>Сейчас '+c.now+' дн. · Рекорд '+c.best+' дн.</small>')+'<div class="badges">'+seq(9,i=>'<div class="gem '+(c.repeat[i]?'':'locked')+'">'+gem(i,j)+'<b>'+badgeNames[i]+'</b><small>'+M.marks[i]+' дн.'+(c.repeat[i]?' · × '+c.repeat[i]:'')+'</small></div>')+'</div>')
 }).join('')
}
function quest(title,n,v,unit){
 return '<div class="row">'+line('<h3>'+title+'</h3>',n>=v?pill('Выполнено'):'')+bar(n,v)+'<small>'+num(n)+' из '+num(v)+' '+unit+'</small></div>'
}
function mapView(){
 const team=M.team(state,at),loc=Math.min(11,Math.floor(team.route/200000)),walk=M.people.map(id=>M.progress(state[id],at).steps);
 const ride=A.by.get(kitView(me).kit.ride);
 return '<div class="dashboard"><section class="card dress">'+arena(me)+'</section><div class="stack">'+(ride?card('В пути · '+ride.name,'<div class="steed">'+jewel(ride)+'</div>'+btn('tab:ride','Мои скакуны')):card('Спутник в пути','<p>Первый скакун открывается за 8 дней с нормой шагов в течение как минимум 3 разных недель.</p>'+btn('tab:ride','Посмотреть скакунов','link')))+'<section class="cover sky" style="background-position:center 45%;background-size:cover;padding:28px">'+kick('Остановка '+(loc+1)+' из 12')+'<h1>'+pathNames[loc]+'</h1><p>'+num(team.steps)+' шагов вместе</p></section></div></div>'+
 '<div class="grid">'+card('Вклад в путь',row('Олеся',num(walk[0])+' шагов')+row('Роза',num(walk[1])+' шагов')+quest(loc===11?'Завершение маршрута':'К следующей остановке',team.route,200000*(loc+1),'шагов')+'<small>На каждые 200 000 шагов пути каждая вносит не меньше четверти. Остальные шаги сохраняются в общей сумме.</small>')+
 card('Общие испытания',quest('Дорога через лес',team.route,100000,'шагов')+quest('Две звезды',team.best,7,'дней подряд с полным комплексом у обеих')+quest('Сила союза',team.both,20,'совместных комплексов'))+'</div>'+
 '<div class="route">'+pathNames.map((name,i)=>'<div class="stop '+(i<=loc?'open':'')+'">'+gem(i%9,i)+'<small>Глава '+(i+1)+'</small><h3>'+name+'</h3><small>'+num(i*200000)+' шагов</small></div>').join('')+'</div>'
}
let draft=null,shop='bag',slot='boots',zoom='',school=0;
function resetCloset(){chosen=null;draft=null;shop='bag';slot='boots';zoom='';school=0}
const game=id=>M.journey(state[id],now()),raw=id=>state[id].profile.gear??null;
const kitView=id=>page===3&&id===me&&draft?draft.d:A.read(raw(id),game(id));
const sparkle=()=>'<div class="dust" aria-hidden="true">'+seq(20,i=>'<i style="left:'+(5+i*41%91)+'%;top:'+(6+i*23%88)+'%;animation-delay:-'+i*1.17+'s;width:'+(i%4?5:12)+'px"></i>')+'</div>';
const icon=i=>'<i class="skillArt" style="background-position:'+i%6*20+'% '+Math.floor(i/6)*25+'%"></i>';
function tile(o,action,style='',name=o.name){
 return '<button type="button" class="tile '+style+'" data-act="'+action+'" title="'+name+'" aria-label="'+name+'">'+jewel(o)+'</button>'
}
function arena(id,detail=false){
 const d=kitView(id),g=game(id),scene=A.by.get(d.kit.scene||'scene-0');
 const block=key=>{
  if(key==='weapon'&&d.kit.tome)key='tome';
  const equipped=A.by.get(d.kit[key]),o=equipped||A.by.get(key+'-0');
  return tile(o,detail&&equipped&&id===me?'wear:'+o.key:'slot:'+key,(equipped?'worn':'ghost')+(key==='pet'?' pet':''),equipped?(id===me&&detail?'Снять · ':'')+o.name:A.slots[key])
 };
 return '<div class="arena '+(detail?zoom:'')+'"><div class="vista" style="background-image:url('+asset(scene.art)+');filter:hue-rotate('+scene.hue+'deg)"></div>'+sparkle()+
 '<div class="insignia"><h2>'+names[id]+'</h2>Уровень '+g.level+' · '+(id==='o'?'Хранительница звёзд':'Хранительница рощи')+'</div>'+
 '<canvas width="1040" height="1402" data-hero="'+id+'" aria-label="Героиня '+names[id]+' в выбранной экипировке"></canvas>'+
 '<div class="rail">'+['head','shoulders','chest','arms','boots'].map(block).join('')+'</div><div class="rail other">'+['charm','cape','belt','ring','weapon'].map(block).join('')+'</div>'+block('pet')+'</div>'
}
function meter(label,v,n){return '<div class="gauge">'+line('<span>'+label+'</span>','<b>'+num(v)+' / '+num(n)+'</b>')+bar(v,n)+'</div>'}
function nextPrize(id){
 const g=game(id),d=kitView(id),options=A.goods.filter(o=>o.task&&A.ready(o,g)&&!A.owned(o,g,d)).map(o=>{
  const [v,n,t]=A.task(o,g)[0],current=o.task[0]==='run'?g.season.streak:v;
  return {o,n,t,current,left:n-current}
 }).sort((a,b)=>a.left-b.left);
 if(g.completed<3)return card('Ближайшее испытание',meter('Первые три дня с выполненным планом',g.completed,3)+'<small>С 1 января дни с выполненным планом открывают доступ к первым вещам в лавке.</small>');if(!options.length)return '';
 const {o,n,t,current}=options[0];
 return card('Ближайшее испытание','<div class="offer">'+tile(o,'slot:'+o.slot)+'<div><h3>'+o.name+'</h3>'+meter(t,current,n)+'</div>'+btn('slot:'+o.slot,'Условия')+'</div>')
}
function levelPanel(id){
 const g=game(id),lo=A.threshold(g.level-1),days=g.days-(g.level-1)*7;
 const r=M.entry(state[id],now()),p=M.plan(state[id],now()),check=M.check(r,p),energy=Math.round(100*check.done/check.total);
 const vitality=Math.round(100*M.dates(now(),7).filter(k=>M.active(M.entry(state[id],k))).length/7);
 return card('До уровня '+(g.level+1),sparkle()+meter('Опыт',Math.max(0,Math.min(g.next-lo,g.xp-lo)),g.next-lo)+meter('Активные дни',Math.min(days,7),7)+
 '<div class="grid keep">'+meter('Бодрость',vitality,100)+meter('Энергия',energy,100)+'</div><small>Бодрость зависит от дней движения за неделю, энергия – от доли выполненных целей плана сегодня.</small>'+btn('tab:earn','Как заработать XP и золото','link'))
}
function ledger(g,d){
 const titles=['Дни движения · 10 XP за день','Каждые 3 активных дня · 25 XP','Личные цели и комплексы','Недельные цели · 20 XP','Печати месяца · 80 XP','Серии движения'];
 const next=M.milestones.find(([n])=>n>g.streak);
 return '<h3>Как заработать</h3>'+meter('Следующая награда · 25 XP',g.days%3,3)+meter('Движение на этой неделе · 20 XP',g.weekDays,g.weekGoal)+(next?meter('Серия движения · '+next[1]+' XP',g.streak,next[0]):'')+
 '<p>Любое записанное движение даёт активный день. Для зачёта плана выполните цели выбранного режима. Несколько тренировок за день дают один активный день. Вес на опыт не влияет.</p>'+
 '<p>За норму шагов добавляется 25 XP, за каждую другую выполненную цель – 15 XP. Всего за занятия до 70 XP в день, ещё 10 XP за выполнение плана.</p>'+
 '<p>Запишите четыре разных вида активности хотя бы раз за календарный месяц, чтобы получить печать.</p>'+
 '<p>Награды за серию начисляются один раз за каждую отметку в серии. Запланированный отдых сохраняет серию.</p><div class="medals">'+M.milestones.map(([n,xp],i)=>'<div class="'+(g.awards[i]?'lit':'')+'">'+n+' дн.<small>+'+xp+' XP · × '+g.awards[i]+'</small></div>').join('')+'</div>'+
 penaltyInfo(g)+'<h3>Кошелёк</h3>'+Object.values(g.income).map((v,i)=>row(titles[i],num(v)+' XP')).join('')+row('Пропуски','−'+g.penalty+' XP')+row('Всего опыта',num(g.xp)+' XP')+row('Заработано · 1 за 2 XP',num(Math.floor(g.xp/2))+' зол.')+row('Покупки',num(A.spent(d))+' зол.')+d.bought.map(k=>row(A.by.get(k).name,'−'+A.by.get(k).price)).join('')+row('Остаток',num(A.balance(d,g))+' зол.')+
 '<small>Исправления записей пересчитывают опыт и доступ к наградам. Купленные вещи сохраняются. У каждой героини свой кошелёк, отдельный от Dayline.</small>'
}
function traits(id){
 const d=kitView(id),g=game(id),base=[g.days*4,g.stats.p.count*4,g.stats.t.count*4,g.stats.a.count*4,g.full.length*2+g.wins*3];
 const bonus=base.map(()=>0);
 for(const key of Object.values(d.kit)){const o=A.by.get(key);if(o.stat>=0)bonus[o.stat]+=o.bonus}
 d.ranks.forEach((v,i)=>base[A.talents[i].stat]+=v*2);for(const bond of A.bonds(d,g))if(bond.active)base[bond.stat]+=bond.bonus;
 return card('Характеристики','<table class="traits"><thead><tr><th></th><th>База</th><th>Вещи</th><th>Итого</th></tr></thead><tbody>'+A.stats.map((s,i)=>'<tr><th>'+icon([24,25,26,29,7][i])+s+'</th><td>'+base[i]+'</td><td>+'+bonus[i]+'</td><td>'+num(base[i]+bonus[i])+'</td></tr>').join('')+'</tbody></table><small>База включает тренировки и таланты. Бонусы экипировки не влияют на опыт и доступ к наградам.</small>')+
 card('Таланты · '+A.free(d,g)+' очк.','<div class="schools">'+A.schools.map((s,i)=>btn('school:'+i,rune(27+i)+s+'<small>'+d.ranks.slice(i*9,i*9+9).reduce((a,b)=>a+b,0)+' / 27</small>')).join('')+'</div>'+btn('tab:tree','Дерево талантов','wide'))
}
// Each symbol is a separate vector path in the interactive map, with a stable rank key.
const runes={
 step:'M13 25Q9 20 9 14C8 5 17 3 19 10Q21 15 18 18L18 24ZM14 28L19 27Q21 34 15 33Z M24 15L23 10Q22 4 28 5Q33 7 28 16ZM24 19H28V22H24Z',
 wing:'M5 31Q13 30 17 23Q29 23 30 17L21 18Q32 15 33 7Q19 11 15 11T7 23ZM9 26L21 16',
 bolt:'M22 3L6 21H16L12 34L31 14H20Z',
 stone:'M3 27L8 16L17 7L28 12L33 27Z M8 16L20 18L28 12M20 18L16 27M17 7L20 18',
 shield:'M18 3Q23 8 31 8Q31 26 18 33Q5 26 5 8Q13 8 18 3ZM18 8V28M11 16H25',
 mountain:'M2 28L14 9L20 17L25 6L34 28ZM9 17L14 19L17 14M20 17L25 21L29 16',
 swirl:'M30 7Q5 2 6 22Q7 34 22 30Q33 27 28 15Q24 8 16 15Q10 22 19 23Q24 23 21 18',
 pulse:'M2 18H9L13 7L18 29L23 12L26 18H34',
 sand:'M8 4H28M8 32H28M10 5Q10 14 18 18Q26 22 26 31M26 5Q26 14 18 18Q10 22 10 31M12 28L18 24L24 28ZM13 10H23',
 leaf:'M5 31L25 12M10 26Q3 9 30 5Q30 34 10 26M15 21V15M19 17H24',
 breath:'M4 13H21C31 13 27 3 22 6M2 18H29C35 18 33 10 30 11M5 23H20C29 23 24 33 19 30',
 spring:'M18 3C14 11 7 16 7 22A11 11 0 0 0 29 22C29 16 22 11 18 3ZM12 21Q11 26 17 28',
 target:'M29 15A12 12 0 1 1 21 7M24 18A6 6 0 1 1 18 12M18 18L31 5M24 12V6L29 2V7H34L29 12Z',
 arc:'M4 31Q2 8 31 5L4 31ZM6 7L29 29M25 29H29V25',
 spark:'M18 3Q20 16 32 18Q20 20 18 33Q16 20 4 18Q16 16 18 3ZM27 4V10M24 7H30',
 dawn:'M3 23H33M10 23A8 8 0 0 1 26 23M18 5V11M5 10L10 15M31 10L26 15M7 28H29M13 32H23',
 moon:'M23 4A14 14 0 1 0 32 23A13 13 0 0 1 23 4ZM26 9V17M22 13H30',
 cycle:'M28 10A13 13 0 1 0 31 18M22 10H28V4M18 10V18L24 22',
 compass:'M18 4A14 14 0 1 0 18 32A14 14 0 0 0 18 4M26 9L15 15L10 27L21 21ZM15 15L21 21',
 trail:'M4 32C32 20 2 17 21 11M14 32C40 20 10 17 21 11M21 11V2L31 5L21 8',
 seal:'M18 4L30 11V25L18 32L6 25V11ZM12 17L17 22L25 12',
 fire:'M17 3Q33 13 28 25Q23 35 12 30Q4 26 8 13L13 18Q18 14 17 3ZM18 30Q12 26 19 18Q25 27 18 30',
 star:'M18 3L22 13L33 14L25 21L27 32L18 26L9 32L11 21L3 14L14 13Z',
 sun:'M11 18A7 7 0 1 0 25 18A7 7 0 1 0 11 18M18 2V7M18 29V34M2 18H7M29 18H34M7 7L10 10M26 26L29 29M7 29L10 26M26 10L29 7',
 eye:'M2 18Q18 -2 34 18Q18 38 2 18ZM12 18A6 6 0 1 0 24 18A6 6 0 1 0 12 18M18 16V20',
 book:'M18 9Q13 4 3 6V27Q12 25 18 30Q24 25 33 27V6Q23 4 18 9V30M8 12L13 13M23 13L28 12M8 18L13 19M23 19L28 18',
 crown:'M5 25L3 9L12 17L18 4L24 17L33 9L30 25ZM7 30H29M18 17V21',
 wind:'M18 29L16 18L3 6L6 18L14 23M18 29L20 18L33 6L30 18L22 23M18 6V11',
 lotus:'M18 30Q5 18 18 3Q31 18 18 30ZM18 30Q3 29 3 13Q9 13 12 18M18 30Q33 29 33 13Q27 13 24 18',
 oak:'M18 33V14M18 22L10 15M18 22L26 15M12 25C0 26 1 12 9 12C9 -1 27 -1 27 12C35 12 36 26 24 25M12 32L18 28L24 32'
};
const runeKeys=['step','wing','bolt','stone','shield','mountain','swirl','pulse','sand','leaf','breath','spring','target','arc','spark','dawn','moon','cycle','compass','trail','seal','fire','star','sun','eye','book','crown','wind','lotus','oak'];
const rune=i=>'<svg class="rune" viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+runes[runeKeys[i]]+'"/></svg>';
let chosen=null;
function tree(g,d){
 const start=school*9,idx=chosen>=start&&chosen<start+9&&chosen!==null?chosen:start;
 const t=A.talents[idx],rank=d.ranks[idx],parent=A.parent(idx),free=A.free(d,g),mine=focus===me;
 const schoolLinks=A.bonds(d,g).slice(school*3,school*3+3);
 const reason=!mine?'Таланты другой героини доступны для просмотра.':rank===3?'Высший ранг':parent!=null&&!d.ranks[parent]?'Сначала изучите «'+A.talents[parent].name+'».':!free?'Следующее очко на уровне '+(4+3*A.points(g))+'.':'';
 const node=(i,x,y)=>{
  const t=A.talents[i],v=d.ranks[i],ready=A.canLearn(d,g,i);
  return '<button type="button" class="bud '+(v?'lit ':ready?'ready ':'')+(i===idx?'selected':'')+'" aria-pressed="'+(i===idx)+'" aria-label="'+t.name+' · ранг '+v+' из 3" data-act="inspect:'+i+'" style="left:'+x+'%;top:'+y+'%">'+rune(i)+'<span>'+t.name+'</span><i>'+'◆'.repeat(v)+'◇'.repeat(3-v)+'</i></button>'
 };
 const branch=(x,y,X,Y,lit)=>'<path d="M'+x+' '+y+' C'+x+' '+(y+Y)/2+' '+X+' '+(y+Y)/2+' '+X+' '+Y+'" class="'+(lit?'lit':'')+'"/>';
 let wires='',nodes='';
 for(let j=0;j<3;j++){
  const i=start+3*j,x=17+33*j;
  wires+=branch(50,9,x,33,d.ranks[i]);nodes+=node(i,x,33);
  for(let k=1;k<=2;k++){
   const X=x+(k===1?-8:8);
   wires+=branch(x,33,X,66,d.ranks[i+k]);nodes+=node(i+k,X,66)
  }
  if(j<2){
   const X=x+16.5;
   wires+=branch(x+8,66,X,91,schoolLinks[j].active)+branch(x+25,66,X,91,schoolLinks[j].active);
   nodes+='<span class="knot '+(schoolLinks[j].active?'lit':'')+'" style="left:'+X+'%">'+(j+1)+'</span>'
  }
 }
 return '<div class="talentMap world'+school+'">'+line('<h3>Дерево талантов</h3>',pill('Очки · '+free))+
 '<div class="guilds">'+A.schools.map((s,i)=>btn('school:'+i,rune(27+i)+s,i===school?'picked':'')).join('')+'</div>'+
 '<div class="branches"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+wires+'</svg><div class="sigil">'+rune(27+school)+'</div>'+nodes+'</div>'+
 '<div class="focusNode" aria-live="polite">'+line('<h3>'+t.name+'</h3>',pill('Ранг '+rank+' / 3'))+
 '<p>'+A.stats[t.stat]+(rank===0?' · +2 за первый ранг':' · +'+rank*2+(rank<3?' сейчас, +'+(rank+1)*2+' на следующем ранге':' за все ранги'))+'</p>'+
 (reason?'<small>'+reason+'</small>':btn('learn:'+idx,rank?'Повысить ранг · 1 очко':'Изучить · 1 очко','primary'))+
 (draft&&mine?'<div class="actions">'+btn('commit','Сохранить изменения','gold')+btn('undo','Отменить','link')+'</div>':'')+'</div>'+
 '<h3>Связи талантов</h3>'+schoolLinks.map(({name,keys,rank,active,stat,bonus,need},j)=>
 '<div class="bond '+(active?'lit':'')+'"><b>'+(j===2?'✦':j+1)+' · '+name+' · +'+bonus+' к характеристике «'+A.stats[stat]+'»</b><small>'+
 (j===2?'Все девять талантов школы':keys.map(k=>'«'+A.talents[k].name+'»').join(' и '))+' · ранг '+rank+' или выше · '+Math.min(g.completed,need)+' / '+need+' выполненных планов'+(active?' · Активно':'')+'</small></div>').join('')+
 '<small>Выберите знак на дереве. После первого ранга доступны обе ветви. Первое очко на 4-м уровне, затем каждые три уровня. Связи дают бонус к характеристикам и не меняют опыт.</small></div>'
}

const tabs={bag:'Инвентарь',goods:'Лавка',look:'Образы',pet:'Питомцы',ride:'Скакуны',tree:'Таланты',earn:'Как заработать'};
function shopPane(id,g,d){
 if(shop==='earn')return ledger(g,d);
 if(shop==='tree')return tree(g,d);
 const inv=shop==='bag',cat=shop==='goods'?slot:shop,edit=id===me;
 const items=A.goods.filter(o=>inv?o.slot!=='ride'&&o.key!=='scene-0'&&A.owned(o,g,d):o.slot===cat);
 if(inv&&!items.length)return '<p class=empty>В инвентаре пока пусто. Откройте первые вещи за выполнение плана с 1 января 2027 г.</p>';if(inv)return '<div class="goods">'+items.map(o=>tile(o,edit?'wear:'+o.key:'slot:'+o.slot,d.kit[o.slot]===o.key?'checked':'',o.name+(o.bonus?' · +'+o.bonus+' '+A.stats[o.stat] :''))).join('')+'</div><small>'+(edit?'Нажмите на вещь, чтобы надеть или снять её. Сохраните комплект после примерки.':'Здесь можно посмотреть, что заработала другая героиня.')+'</small>';
 const picker=shop==='goods'?'<div class="actions choices">'+Object.keys(A.slots).filter(k=>!['look','pet','ride'].includes(k)).map(k=>btn('slot:'+k,A.slots[k],slot===k?'active':'')).join('')+'</div>':'';
 const help=cat==='ride'?'Выполняйте цель по шагам в разные недели. Скакун появится в путешествии. Купить его нельзя.':cat==='look'?'Цвет и фасон меняются вместе с плащом. Надетые доспехи и плащ перекрывают образ. Новая пара каждые 5 уровней. Для поздних образов нужны и выполненные планы.':'Вещь открывается бесплатно за достижение или уровень. Редкие вещи требуют ещё и выполненных планов. До этого порога купить их за золото нельзя.';
 return picker+'<small>Занятия и планы для вещей считаются с 1 января 2027 г. '+help+'</small>'+items.map(o=>{
  const own=A.owned(o,g,d),on=d.kit[o.slot]===o.key,can=A.canBuy(o,g,d),task=A.task(o,g);
  const title='<b>'+o.name+'</b>'+(o.bonus?'<small>'+A.stats[o.stat]+' +'+o.bonus+'</small>':'');
  let action=own?(on?'Снять':o.slot==='ride'?'В путь':'Надеть'):can?'Купить · '+o.price+' зол.':'';
  const need=own?(d.bought.includes(o.key)?'Куплено':'Получено'):o.slot==='ride'?'Оба условия':(o.slot==='look'?'Покупка с уровня ':'Бесплатно с уровня ')+o.level+(task.length?' или за достижение':'');
  return '<div class="offer '+(own?'':'lockedItem')+'"><div class="tile">'+jewel(o)+'</div><div>'+title+'<small>'+need+'</small>'+(!own&&A.practice(o)?meter('Обязательно · выполненные планы',g.completed,A.practice(o)):'')+(!own?task.map(([v,n,t])=>meter(t,v,n)).join('')+(o.price&&!can?'<small>Цена · '+o.price+' зол.'+(o.price>A.balance(d,g)?' · осталось накопить '+num(o.price-A.balance(d,g)):'')+'</small>':''):'')+'</div>'+(edit&&action?btn((own?'wear:':'buy:')+o.key,action,on?'':'gold'):on?pill('Выбрано'):'')+'</div>'
 }).join('')
}
function inventory(id){
 const d=kitView(id),g=game(id),count=A.goods.filter(o=>o.slot!=='ride'&&o.key!=='scene-0'&&A.owned(o,g,d)).length;
 const own=id===me,pending=own&&draft?d.bought.filter(k=>!A.read(raw(id),g).bought.includes(k)):[];
 return '<div class="closet"><div class="actions loupe">'+['В полный рост','Портрет','Руки','Сапоги'].map((s,i)=>btn('zoom:'+i,s,zoom===['','portrait','hands','feet'][i]?'active':'')).join('')+'</div>'+
 '<h2 class="divider">Инвентарь · '+count+' <span>✦ '+num(A.balance(d,g))+' зол.</span></h2>'+
 (own&&draft?'<div class="saveBar">'+btn('commit','Сохранить изменения','gold')+btn('undo','Отменить')+'<small>'+(pending.length?'После сохранения спишется '+num(pending.reduce((n,k)=>n+A.by.get(k).price,0))+' зол. за '+pending.map(k=>A.by.get(k).name).join(', '):'Примерка · без списания золота')+'</small></div>':'')+
 (own?'':'<p>Гардероб доступен только для просмотра.</p>')+
 (shop==='bag'?shopPane(id,g,d):'')+
 '<div class="actions choices">'+Object.entries(tabs).map(([k,t])=>btn('tab:'+k,t,shop===k?'active':'')).join('')+'</div><div id="shopPane">'+(shop!=='bag'?shopPane(id,g,d):'')+'</div></div>'
}
function heroes(){
 const x=state[focus],f=M.form(x,at),p=x.profile;
 return '<div class="dashboard"><div class="stack"><section class="card dress">'+arena(focus,true)+inventory(focus)+'</section>'+
 (focus===me?card('Мои занятия',line(addSportButton(),btn('page:6','Цели и режим','link'))+sportStats(x,relevant(me))):'')+card('Фигура · '+M.heights[focus]+' см · '+fmt(at),stats(x)+'<p>'+(f.avg?'Среднее за 7 дней до '+fmt(f.asOf)+' · '+num(f.avg)+' кг':'Пока нет замеров')+'</p>'+
 '<small>'+(p.show?'Фигура меняется в обе стороны относительно исходного образа.':'Изменения фигуры выключены.')+'</small><label class="row">Примерка · без записи в дневник<input id="try" type="range" min="-100" max="100" value="'+Math.round((shiftView??f.amount)*100)+'"></label>'+line('<small>У цели</small>','<small>Прибавка</small>')+btn('actual','Показать по замерам','link'))+'</div><div class="stack">'+levelPanel(focus)+traits(focus)+'</div></div>'
}
async function closetAction(k,v){
 if(k==='zoom'){zoom=['','portrait','hands','feet'][+v];return}
 if(k==='slot'||k==='tab'||k==='school'){
  if(page!==3){focus=me;page=3}
  if(k==='school'){shop='tree';school=+v;chosen=school*9}
  if(k==='tab')shop=v;
  if(k==='slot'){if(['ride','pet','look'].includes(v))shop=v;else{slot=v;shop='goods'}}
  requestAnimationFrame(()=>(shop==='tree'?$('.talentMap'):$('.closet'))?.scrollIntoView({block:'start'}));return
 }
 if(focus!==me||page!==3)return;
 if(k==='undo'){draft=null;return}
 const g=game(me),d=structuredClone(kitView(me)),o=A.by.get(v);
 if(draft&&draft.from!==raw(me))throw Error('Гардероб изменился на другом устройстве. Отмените примерку и повторите выбор.');
 if(k==='commit'&&draft){
  const next=JSON.stringify(d);
  if(JSON.stringify(A.read(next,g))!==next||d.bought.slice(A.read(raw(me),g).bought.length).reduce((n,k)=>n+A.by.get(k).price,0)>A.balance(A.read(raw(me),g),g))throw Error('Доступные награды изменились. Отмените примерку и выберите заново.');
  if(!demo)await Store.wardrobe(me,draft.from,next);
  state[me].profile.gear=next;draft=null;info('Изменения сохранены');return
 }
 if(k==='learn'&&A.canLearn(d,g,+v))d.ranks[+v]++;
 else if(k==='wear'&&o&&A.toggle(o,d,g))zoom='';
 else if(k==='buy'&&o&&A.buy(o,d,g))zoom='';
 else return;
 const previous=A.read(raw(me),g);
 d.bought=d.bought.filter(key=>previous.bought.includes(key)||Object.values(d.kit).includes(key));
 draft={from:draft?draft.from:raw(me),d};
 if(k!=='learn')requestAnimationFrame(()=>$('.arena')?.scrollIntoView({block:'start'}))
}

const modesPlan={one:'Лёгкий · одна цель',half:'Обычный · не меньше половины',all:'Полный · все цели'};
const seasons={auto:'По календарю',winter:'Зима',spring:'Весна',summer:'Лето',autumn:'Осень'};
let climate='auto',moving=true;
try{climate=localStorage.getItem('trailsWeather')||'auto';moving=localStorage.getItem('trailsFX')!=='off'}catch{}
function weather(){
 const s=climate!=='auto'&&Object.hasOwn(seasons,climate)?climate:Object.keys(seasons)[1+Math.floor((new Date().getMonth()+1)%12/3)];
 document.documentElement.dataset.season=s;document.documentElement.classList.toggle('still',!moving);
 let layer=$('#skyDust');
 if(!layer){
  layer=document.createElement('div');layer.id='skyDust';layer.setAttribute('aria-hidden','true');document.body.appendChild(layer)
 }
 if(layer.dataset.season!==s){
  layer.dataset.season=s;
  layer.innerHTML=seq(114,i=>{
   const star=i<85;
   return '<i class="'+(star?(i%4?'pinLight':'shimmer'):'mote')+'" style="left:'+((i*61.803+4)%100)+'%;top:'+(star?(i*27.971+3)%100+'%':'-25px')+';--drift:'+(i*19%160-80)+'px;--size:'+(star?(i%4?1+i%2:5+i%6):4+i%6)+'px;animation-duration:'+(star?2.8+i%6*.56:11+i%14)+'s;animation-delay:-'+i*1.77+'s">'+(!star&&s==='winter'&&i%2?'❄':'')+'</i>'
  })
 }
 return seasons[s]
}
const modeDay=()=>now()<M.launch?M.launch:now();
const activityName=o=>esc(o.name)+' · '+M.unitsExtra[o.unit];
function scheduleForm(d){
 const p=M.plan(state[me],d);
 return '<div class="stack" id="scheduleForm">'+pick('routineMode','Когда засчитывать день',modesPlan,p.mode)+
 '<small>Отметьте обязательные занятия. Остальные можно записывать дополнительно. В день отдыха пропуск не учитывается.</small>'+
 ['s','p','t','a',...p.custom.map(o=>o.id)].map(k=>{
  const o=p.custom.find(o=>o.id===k),tag=o?activityName(o):labels[k]+', '+units[k],target=M.goal(p,k);
  return '<div class="goalRow"><label><input type="checkbox" name="required" value="'+k+'" '+(p.routine.includes(k)?'checked':'')+'> '+tag+'</label>'+
   (o?.unit==='tick'?'<small>По отметке</small>':'<input aria-label="Цель · '+tag+'" name="goal_'+k+'" type="number" step="'+(o?.unit==='km'?'.01':'1')+'" min="'+(['a','t'].includes(k)?0:o?.unit==='km'?'.01':1)+'" max="'+({p:86400,t:1440,a:100000}[k]||1000000)+'" value="'+target+'" required>')+'</div>'
 }).join('')+'<small>Для растяжки и пресса цель 0 означает «по отметке».</small>'+
 '<div id="additions"></div>'+btn('newActivity','＋ Добавить занятие')+
 '<div><b>Дни отдыха</b><div class="pick">'+['Вс','Пн','Вт','Ср','Чт','Пт','Сб'].map((l,i)=>'<label><input name="rest" type="checkbox" value="'+i+'" '+(p.rest.includes(i)?'checked':'')+'>'+l+'</label>').join('')+'</div></div></div>'
}
function addActivity(){
 const k='x'+crypto.randomUUID().replaceAll('-','').slice(0,12);
 $('#additions').insertAdjacentHTML('beforeend','<section class="addition" id="'+k+'"><input type="hidden" name="newKeys" value="'+k+'">'+input('name_'+k,'Название занятия','','required maxlength="40" placeholder="Например, приседания"')+'<div class="grid keep">'+pick('unit_'+k,'Измерение',{tick:'Отметка',sec:'Секунды',min:'Минуты',rep:'Повторы',km:'Километры'},'tick')+input('goal_'+k,'Цель',1,'type="number" min=".01" max="1000000" step=".01" disabled required')+'</div>'+line('<label><input type="checkbox" name="required" value="'+k+'" checked> В плане</label>',btn('removeNew:'+k,'Убрать','link'))+'</section>')
}
function settings(){
 const x=state[me],p=x.profile,d=modeDay(),changes=Object.keys(p.plans).filter(k=>k>=now()&&p.plans[k].routine).sort();
 return '<div class="grid"><form id="plans" class="card stack"><h2>План занятий · '+names[me]+'</h2>'+
 input('since','Действует с',d,'id="since" type="date" min="'+now()+'" required')+(changes.length?'<small>Сохранённые планы · '+changes.map(k=>fmt(k,true)).join(' · ')+'</small>':'')+
 scheduleForm(d)+'<button class="primary">Сохранить план</button><small>План действует до следующего изменения. При смене даты откроются сохранённые цели выбранного дня.</small></form><div class="stack">'+
 card('Времена года',pick('climate','Оформление на этом устройстве',seasons,climate)+'<label class="fx"><input type="checkbox" id="motion" '+(moving?'checked':'')+'> Снег, лепестки, светлячки и искры</label>')+
 '<form class="card stack" id="bodyGoals"><h2>Моя героиня</h2>'+input('goal','Желаемый вес, кг',p.goal,'type="text" inputmode="decimal" pattern="[0-9]+([.,][0-9]{1,3})?" required')+'<label><input name="show" type="checkbox" '+(p.show?'checked':'')+'> Менять силуэт по динамике веса</label><button>Сохранить цель</button></form>'+
 card('Мой дневник','<p>Показатели и новые занятия видны обеим героиням. Заметки доступны только автору. С Dayline синхронизируются пять основных показателей Олеси.</p><div class="row actions">'+btn('backup','Мой архив JSON')+btn('export','Сравнение CSV')+'</div>')+
 card('Опыт и награды',penaltyInfo(game(me))+btn('tab:earn','Посмотреть все начисления','link'))+
 card('Устройство · Две тропы 3.3',line(btn('theme','Сменить тему'),btn('out',demo?'Сбросить пример':'Выйти')))+'</div></div>'
}
async function setRoutine(a){
 const d=a.get('since'),rest=a.getAll('rest').map(Number),routine=a.getAll('required');
 if(!M.valid(d)||d<now())throw Error('Выберите сегодня или будущую дату');
 if(rest.length===7||!routine.length)throw Error('Выберите хотя бы одно занятие и один тренировочный день');
 const x=state[me],plan=M.plan(x,d);
 const custom=plan.custom.map(o=>({...o,goal:o.unit==='tick'?0:+a.get('goal_'+o.id)}));
 for(const id of a.getAll('newKeys')){
  const name=a.get('name_'+id).trim().replace(/\s+/g,' '),unit=a.get('unit_'+id),goal=unit==='tick'?0:+a.get('goal_'+id);
  if(!name||[...Object.values(labels),...custom.map(o=>o.name),...Object.values(x.profile.plans).flatMap(v=>(v.custom||[]).map(t=>t.name))].some(t=>sportKey(t)===sportKey(name)))throw Error('Укажите уникальное название занятия');
  if(['rep','sec','min'].includes(unit)&&!Number.isInteger(goal))throw Error('Укажите цель целым числом');
  custom.push({id,name,unit,goal})
 }
 const next={custom,routine,mode:a.get('routineMode'),rest};
 for(const k of ['s','p','a','t'])next[k]=+a.get('goal_'+k);
 await savePlans(me,{[d]:next});
 render();info('План сохранён с '+fmt(d,true))
}
function extraFields(p,r){
 return p.custom.map(o=>o.unit==='tick'?pick(o.id,esc(o.name),{'':'Нет записи',1:'Выполнено',0:'Нет'},r[o.id]??''):
 input(o.id,activityName(o)+' · цель '+num(o.goal),r[o.id]??'','type="number" step="'+(o.unit==='km'?'.01':'1')+'" min="0" max="1000000"')).join('')
}
function penaltyInfo(g){
 return '<p>С 1 января 2027 г. за каждую пару подряд пропущенных тренировочных дней снимается 10 XP. День закрывается в полночь. Отдых не прерывает и не удлиняет серию. Исправление записи возвращает баллы.</p>'+
 row('Пропуски подряд',g.missed)+row('Потеряно опыта','−'+g.penalty+' XP')+
 (g.penaltyDates.length?'<details><summary>Когда снимались баллы</summary>'+g.penaltyDates.map(([d,n])=>row(fmt(d,true),'−'+n+' XP')).join('')+'</details>':'')
}
function planToday(x,d){
 const p=M.plan(x,d),r=M.entry(x,d),test=M.check(r,p),rest=p.rest.includes(new Date(d+'T12:00:00').getDay()),g=game(me);
 const metrics=[...p.routine,...['s','p','t','a',...p.custom.map(o=>o.id)].filter(k=>!p.routine.includes(k)&&(k==='s'||M.isExtra(k)||r[k]!=null))];
 return card('',line('<h2>'+fmt(d,true)+'</h2>',btn('edit:'+d,M.recorded(r)?'Изменить':'Записать','primary'))+
 line(addSportButton(),btn('page:6','Цели и режим','link'))+
 kick(rest?'День отдыха':test.pass?'План выполнен':modesPlan[p.mode])+
 '<div class="grid keep">'+metrics.map(k=>{
  const o=p.custom.find(o=>o.id===k),goal=M.goal(p,k),amount=o?(r[k]==null?'–':o.unit==='tick'?(r[k]?'Да':'Нет'):num(r[k])+' '+M.unitsExtra[o.unit]):value(k,r[k]);
  return '<div class="metric"><small>'+(o?esc(o.name):labels[k])+(M.reached(r,p,k)?' ✦':'')+'</small><h3>'+amount+'</h3>'+bar(r[k]===true&&goal?0:+r[k]||0,goal||1)+'<small>'+(p.routine.includes(k)?'Цель':'Дополнительно')+' · '+(goal?o?num(goal)+' '+M.unitsExtra[o.unit]:value(k,goal):'отметка')+'</small></div>'
 }).join('')+'</div>'+row('Вес за день','<b>'+value('w',r.w)+'</b>')+row('Цели плана',pill(test.done+' из '+test.total+' · нужно '+test.need))+
 (d===now()&&!rest&&!test.pass&&g.missed%2?'<small class="warn">За предыдущий тренировочный день цель не выполнена. Если пропустить и сегодня, спишется до 10 XP.</small>':''))
}
function trophies(g){
 return card('Созвездие постоянства',meter('Дни с выполненным планом с 2027 года',g.completed,M.trophyDays.find(n=>n>g.completed)||620)+'<div class="constellation">'+M.trophyDays.map((n,i)=>'<div class="'+(g.completed>=n?'lit':'')+'">'+gem(i%9,i%6)+'<b>'+n+' дн.</b></div>').join('')+'</div><small>Каждая звезда открывается за суммарное число выполненных планов. Пропуски не отнимают уже зажжённые звёзды.</small>')
}

function render(){
 if(!me)return;
 const pos=$('nav')?.scrollLeft||0,season=weather();
 root.innerHTML='<header><div class="wrap">'+
 '<div class="line top"><div class="logo">'+logo+'Две тропы</div><div class="actions"><small>'+names[me]+' · '+(demo?'Пример':navigator.onLine?'В сети':'Без сети')+'</small>'+(me==='o'&&!demo?'<a style="color:inherit;text-underline-offset:4px" href="../#health" target="_blank" rel="noopener">Dayline</a>':'')+btn('theme',document.documentElement.classList.contains('dark')?'Светлая':'Тёмная')+(demo?btn('switch','Сменить профиль'):btn('out','Выйти'))+'</div></div>'+
 '<nav>'+pages.map((t,i)=>btn('page:'+i,t,page===i?'on':'')).join('')+'</nav></div></header><main class="stack">'+
 (demo?'<div class="pill">Демонстрационные записи · изменения только до закрытия страницы</div>':'')+
 '<div class="seasonTitle line"><div><small>✦ '+season+' · Две тропы</small>'+(page===3?pickPerson():'<h1>'+(page===0?(at===now()?'Сегодня':'Другой день'):pages[page])+'</h1>')+'</div>'+(page<6?dateBar():'')+'</div>'+
 [home,()=>journal(false),()=>journal(true),heroes,badges,mapView,settings][page]()+'</main>';
 $('nav').scrollLeft=pos;
 const active=$('nav .on');if(active.offsetLeft+active.offsetWidth>innerWidth+pos||active.offsetLeft<pos)$('nav').scrollLeft=active.offsetLeft-16;
 for(const canvas of document.querySelectorAll('canvas[data-hero]'))paint(canvas,page===3?shiftView:null).catch(()=>info('Не удалось показать иллюстрацию'))
}
function exercise(k,label,unit,r){
 return '<div class="grid keep">'+pick(k+'flag',label,{'':'Нет записи',yes:'Выполнено',no:'Не выполнено'},r[k]==null?'':r[k]?'yes':'no')+input(k,unit+' · по желанию',r[k]===true||!r[k]?'':r[k],'type="number" min="0" step="any" max="'+(k==='t'?1440:100000)+'" inputmode="decimal"')+'</div>'
}
const presetSports=[['Йога','min',15],['Приседания','rep',10],['Плавание','min',20],['Ходьба','km',2],['Велосипед','km',3],['Отжимания','rep',10],['Пилатес','min',15],['Баланс','sec',30]];
const sportKey=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
const addSportButton=()=>btn('sport','＋ Добавить занятие','addSport');
function sportStats(x,ds){
 return M.plan(x,at).custom.map(o=>{
  const values=ds.map(d=>M.logAt(x,d)[o.id]).filter(v=>v>0);
  const sum=values.reduce((a,b)=>a+b,0);
  return row(esc(o.name),values.length+' дн.'+(o.unit==='tick'?'':' · '+num(sum)+' '+M.unitsExtra[o.unit]))
 }).join('')
}
function showSport(){
 const dlg=document.createElement('dialog'),owner=me,d=now(),x=state[owner],p=M.plan(x,d);
 const fromDay=modal.open&&edit?.d===d;
 const since=d<M.launch?M.launch:d;
 const presets=presetSports.map(([name],i)=>p.custom.some(o=>sportKey(o.name)===sportKey(name))?'':'<button type="button" data-preset="'+i+'">'+name+'</button>').join('');
 dlg.className='sportDialog';dlg.setAttribute('aria-label','Новое занятие');
 dlg.innerHTML='<form class="stack" id="sportForm">'+line('<h2>Занятие · '+names[owner]+'</h2>','<button type="button" class="link" data-close>Закрыть</button>')+
 '<div class="sportPresets">'+presets+'</div>'+input('sportName','Название','','maxlength="40" required placeholder="Выберите выше или введите своё"')+
 '<div class="grid keep">'+pick('sportUnit','Как измерять',{tick:'Отметка',sec:'Секунды',min:'Минуты',rep:'Повторы',km:'Километры'},'tick')+input('sportGoal','Цель',1,'type="number" step="1" min="1" max="1000000" required disabled')+'</div>'+
 '<label class="fx"><input type="checkbox" name="inPlan"> Включить в план с '+fmt(since,true)+'</label><small>Без галочки занятие можно записывать в любой день без штрафа за пропуск.</small><div class="warn" role="alert"></div><button class="primary">Добавить занятие</button></form>';
 document.body.appendChild(dlg);
 const form=dlg.querySelector('form'),{sportName:name,sportUnit:unit,sportGoal:goal,inPlan}=form.elements;
 const update=()=>{goal.disabled=unit.value==='tick';goal.step=goal.min=unit.value==='km'?'.01':'1'};
 unit.onchange=update;
 dlg.querySelector('[data-close]').onclick=()=>dlg.close();
 dlg.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{
  const item=presetSports[+b.dataset.preset];name.value=item[0];unit.value=item[1];goal.value=item[2];update();
  if(!goal.disabled)goal.focus()
 });
 dlg.addEventListener('close',()=>dlg.remove(),{once:true});
 dlg.showModal();
 form.onsubmit=async e=>{
  e.preventDefault();e.stopPropagation();
  if(form.dataset.busy)return;
  form.dataset.busy='1';const submit=form.querySelector('button.primary');submit.disabled=true;
  try{
   if(owner!==me||now()!==d)throw Error('Закройте окно и откройте текущий день заново.');
   const title=name.value.trim().replace(/\s+/g,' '),o={name:title,id:'x'+crypto.randomUUID().replaceAll('-','').slice(0,12),unit:unit.value,goal:goal.disabled?0:+goal.value};
   const existing=[...Object.values(labels),...Object.values(x.profile.plans).flatMap(v=>(v.custom||[]).map(t=>t.name))];
   if(!title||existing.some(t=>sportKey(t)===sportKey(title)))throw Error('Укажите уникальное название. Проверьте также будущие планы.');
   const current=M.plan(x,d),changes={[d]:{custom:[...current.custom,o]}};
   if(inPlan.checked)changes[since]={...changes[since],routine:[...M.plan(x,since).routine,o.id]};
   await savePlans(owner,changes);
   dlg.close();
   if(owner!==me)return;
   if(fromDay&&modal.open){
    edit.p.custom=[...edit.p.custom,o];
    const box=$('#customFields');box.insertAdjacentHTML('beforeend',extraFields({custom:[o]},{}));box.querySelector('[name="'+o.id+'"]').focus()
   }else{
    at=d;render();
    if(page===0||page===1){openDay(d);$('#day [name="'+o.id+'"]').focus()}
   }
   info('Добавлено · '+title)
  }catch(err){dlg.querySelector('.warn').textContent=err.message;delete form.dataset.busy;submit.disabled=false}
 }
}
async function savePlans(owner,patch){
 if(!owner||me!==owner)throw Error('Войдите снова');
 const x=state[owner];
 if(!demo)await Store.changePlan(owner,x.profile.plans,patch);
 for(const [d,v] of Object.entries(patch))x.profile.plans[d]={...x.profile.plans[d],...v}
}

function openDay(d){
 if(!M.valid(d)||d>now())return;
 const x=state[me],r=M.entry(x,d),oldNote=x.notes[d]?.text||'';
 edit={d,r,oldNote,id:me,p:M.plan(x,d),log:x.profile.plans[d]?.log||'{}'};
 modal.innerHTML='<form class="stack" id="day">'+line('<h2>'+names[me]+' · '+fmt(d,true)+'</h2>',btn('cancel','Закрыть','link'))+
 '<div class="grid keep">'+input('w','Вес, кг',r.w,'type="text" inputmode="decimal" pattern="[0-9]+([.,][0-9]{1,3})?"')+input('s','Шаги',r.s,'type="number" min="0" max="1000000" step="1" inputmode="numeric"')+'</div>'+
 input('p','Планка, секунд',r.p,'type="number" min="0" max="86400" step="any" inputmode="decimal"')+'<small id="min">'+(r.p?seconds(r.p):'Можно ввести, например, 95 секунд')+'</small>'+
 exercise('t','Растяжка','Минуты',r)+exercise('a','Пресс','Повторы',r)+'<div class="stack" id="customFields">'+extraFields(edit.p,r)+'</div>'+(d===now()?addSportButton():'')+
 '<label>Личная заметка<textarea name="text" maxlength="4000">'+esc(oldNote)+'</textarea></label>'+
 ['w','s'].filter(k=>x.notes[d]?.[k]).map(k=>'<small>'+labels[k]+' · '+esc(x.notes[d][k])+'</small>').join('')+
 '<small>Очистите отдельное поле, чтобы удалить его значение.'+(me==='o'?' Показатели синхронизируются с Dayline.':'')+'</small><div class="warn" role="alert" id="err"></div>'+
 line('<button class="primary">Сохранить</button>',M.recorded(r)?btn('clear','Удалить показатели','danger'):'')+'</form>';modal.showModal()
}
async function submitDay(f,clear=false){
 const {d,r,oldNote,id}=edit;if(me!==id)return;
 const before=game(id);const a=new FormData(f),newRow={};
 if(!clear){
  for(const k of M.fields){
   const v=a.get(k),flag=a.get(k+'flag');
   if(flag==='no')newRow[k]=0;else if(v!=='')newRow[k]=k==='w'?M.weight(v):Number(v);else if(flag==='yes')newRow[k]=true;
   if(k in newRow&&!M.ok(k,newRow[k]))throw Error('Проверьте поле «'+labels[k]+'»')
  }
 }
 const extra={};
 if(!clear)for(const o of edit.p.custom){
  const v=a.get(o.id);
  if(v!=null&&v!==''){
   extra[o.id]=+v;
   if(!Number.isFinite(+v)||+v<0||+v>1000000)throw Error('Проверьте дополнительное занятие')
  }
 }
 const removed=[...M.fields,...edit.p.custom.map(o=>o.id)].filter(k=>extra[k]==null).filter(k=>r[k]!=null&&newRow[k]==null);
 if(removed.length&&!confirm('Удалить за '+fmt(d,true)+' у '+names[id]+(id==='o'?' в обоих приложениях':'')+' следующие показатели? '+removed.map(k=>labels[k]||edit.p.custom.find(o=>o.id===k)?.name).join(', ')))return;
 const text=clear?oldNote:a.get('text').trim();
 if(!M.recorded(newRow)&&!Object.keys(extra).length&&!removed.length&&!text&&!oldNote)throw Error('Добавьте показатель или заметку.');
 const next=JSON.stringify(extra);if(demo){state[me].profile.plans[d]={...state[me].profile.plans[d],log:next};state[me].days[d]=newRow;state[me].notes[d]={text}}else await Store.save(d,r,newRow,text,oldNote,{old:edit.log,next});
 at=d;modal.close();render();const after=game(id),delta=after.xp-before.xp,prizes=A.goods.filter(o=>!A.earned(o,before)&&A.earned(o,after)&&!A.read(raw(id),after).bought.includes(o.key));info((demo?'Изменено в примере':'Сохранено в Firebase')+(delta>0?' · +'+delta+' XP':'')+(prizes.length?' · Получено · '+prizes.map(o=>o.name).join(', '):''))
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
  if(f.id==='plans')await setRoutine(a);
  if(f.id==='bodyGoals'){
   const patch={show:a.has('show'),goal:M.weight(a.get('goal'))};if(!M.ok('w',patch.goal))throw Error('Проверьте желаемый вес');
   if(!demo)await Store.profile(patch);
   Object.assign(state[me].profile,patch);render();info('Цель сохранена')
  }
 })
});
function csv(){
 const custom=metricsFor(M.people).filter(o=>o.code),safe=t=>'"'+(/^[=+@-]/.test(t.trim())?"'":'')+t.replaceAll('"','""')+'"';
 const lines=[['Дата','Героиня','Вес (кг)','Шаги','Планка (с)','Растяжка (мин)','Пресс (повторы)',...custom.map(o=>safe(o.name+' · '+o.unit))]];
 for(const id of M.people)for(const d of relevant(id)){
  const r=M.entry(state[id],d),p=M.plan(state[id],d);
  lines.push([d,names[id],...[...M.fields,...custom.map(m=>p.custom.find(o=>sportKey(o.name)+'-'+o.unit===m.code)?.id)].map(k=>r[k]===true?'Да':r[k]==null?'':String(r[k]).replace('.',','))])
 }
 download('Trail-'+at+'.csv','\uFEFF'+lines.map(row=>row.join(';')).join('\r\n'),'text/csv;charset=utf-8')
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-act]')?.dataset.act;if(!action||loading)return;
 const [k,v]=action.split(':');
 run(async()=>{
  switch(k){
   case 'sport':showSport();return;case 'inspect':chosen=+v;break;case 'newActivity':addActivity();return;case 'removeNew':$('#'+v).remove();return;case 'out':imageCache.clear();await Store.logout();login();return;
   case 'switch':resetCloset();me=focus=me==='o'?'r':'o';break;

   case 'verified':await Store.login('verified');return;
   case 'resend':await Store.login('resend');info('Проверьте почту');return;
   case 'reset':{const mail=$('input[name=email]');if(!mail.reportValidity())return;await Store.login('reset',mail.value.trim());$('#notice').textContent='Если логин зарегистрирован, ссылка придёт на основную почту. Проверьте также папку «Спам».';return}
   case 'theme':{const dark=document.documentElement.classList.toggle('dark');try{localStorage.setItem('trailTheme',dark?'dark':'light')}catch{}break}
   case 'page':page=+v;shop='bag';zoom='';focus=me;shiftView=null;scrollTo(0,0);break;
   case 'person':focus=v;zoom='';shiftView=null;break;
   case 'wear':case 'slot':case 'school':case 'tab':case 'buy':case 'learn':case 'zoom':case 'commit':case 'undo':await closetAction(k,v);break;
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
 if(el.id==='since'&&M.valid(el.value)&&el.value>=now())$('#scheduleForm').outerHTML=scheduleForm(el.value);
 if(el.name==='climate'||el.id==='motion'){
  if(el.id==='motion')moving=el.checked;else climate=el.value;
  try{localStorage.setItem('trailsWeather',climate);localStorage.setItem('trailsFX',moving?'on':'off')}catch{}
  const name=weather();$('.seasonTitle small').textContent='✦ '+name+' · Две тропы'
 }
 if(el.name?.startsWith('unit_x')){
  const target=el.form.elements['goal_'+el.name.slice(5)];target.disabled=el.value==='tick';target.step=target.min=el.value==='km'?'.01':'1'
 }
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
