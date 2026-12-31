const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const E=require('../docs/logic'),{plan,at,date,shift,duration,min}=E;
const t={id:'a',title:'Work',estimate:180,chunk:60,due:'2026-12-25',buffer:1};
test('Blocks respect teaching, avoid overlap, leave a full spare day and exclude deadline',()=>{
 const d='2026-12-21',event={start:at(d,'09:00'),end:at(d,'10:30')};
 let p=plan([t,{...t,id:'b'}],[event],{},at(d));
 assert.equal(p.blocks.length,6);assert.equal(p.blocks[0].start,event.end);
 assert.equal(date(p.blocks.at(-1).start),'2026-12-23');
 assert.equal(duration(p.blocks),360*min);
});
test('Warn immediately when capacity is insufficient',()=>{
 const p=plan([t],[],{},at('2026-12-23'));
 assert.equal(p.warnings.a,120);assert.equal(plan([t],[],{},at(t.due)).blocks.length,0);
});
test('Work intervals merge and clip across midnight',()=>{
 const logs=[{start:0,end:90},{start:20,end:40},{start:75,end:95}];
 assert.equal(duration(logs),95);assert.equal(duration(logs,25,60),35);
 assert.equal(shift('2026-03-29',1),'2026-03-30')
});
function sandbox(protocol='file:',config=null){
 const stub={classList:{toggle(){}},dataset:{},addEventListener(){},showModal(){},close(){},scrollIntoView(){},querySelector(){return stub},querySelectorAll(){return []},documentElement:{dataset:{},classList:{toggle(){}}}};
 stub.DAYLINE=config;
 const ctx={URL,URLSearchParams,Blob,Cloud:{save:async items=>{(stub.saved??=[]).push(items)}},Portfolio:require('../docs/portfolio.js'),document:stub,window:stub,localStorage:{getItem(){},setItem(){}},crypto:require('crypto'),location:{hash:'',protocol},scrollTo(){},confirm(){return true},setInterval(){},clearTimeout(){},setTimeout(){},console,Engine:E};
 vm.runInNewContext(fs.readFileSync(__dirname+'/../docs/london.js','utf8'),ctx);
 const js=fs.readFileSync(__dirname+'/../docs/app.js','utf8');
 vm.runInNewContext(js.replace(/welcome\(\);\s*\}\)\(\);\s*$/,String.raw`
 welcome();
 globalThis.testAPI={receive,previousMounts,rideProgress,portfolioRows,portfolioSelection,isMount,isPet,activeMount,tagTrip,travelStats,owns,talentNodes,dailyPowers,direction,tongue,focusOf,drawElf,inventoryList,talentPoints,activeSheet,loadout,itemPrice,periodKey,statGates,stub:document,ctxLoc:location,exportPNG,threshold,journeyLevel,artifactLevel,heroData,chronicle,makeSteps,allocate,lifeDetails,driveURL,preview,timePNG,timeReport,questValue,unlockAt,seasonNow,readingReport,filmReport,setAnchor:d=>{if(period==='day')selectReportDay(d);else anchor=d;render()},bounds,fitnessStats,targetAt,loadBackup,action,render,fields,calc,get,all,seed,taskRow,change,updateTask,stopRows,amount,go:navigate,openForm,header,nav,kinds,form:()=>modal,content:()=>root.innerHTML,setEmpty(){rows=[];render()},state:()=>({activities,logs,tasks,agenda,preferences})};
 })();`),ctx);
 return ctx.testAPI
}
test('Hosted builds never fall back to demo, even if config.js is missing',()=>{
 for(const config of [null,{firebase:{projectId:'test'},owner:'test'}]){
  const x=sandbox('https:',config);
  x.action('demo');
  assert.doesNotMatch(x.content(),/data-a="demo"|<nav>/);
  assert.match(x.content(),config?/type="password"/:/docs\/config\.js/);
 }
});
test('Missing private artwork prompts once on both journey and outfits',()=>{
 const x=sandbox();x.action('demo');x.ctxLoc.protocol='https:';x.go('quests');
 for(const tab of ['journey','looks']){
  x.action('sub',tab);
  assert.equal(x.content().match(/id="elfFile"/g).length,1);
  assert.match(x.content(),/Private\/MyElf.png/);
  assert.doesNotMatch(x.content(),/portrait waiting/);
 }
});
test('Both languages and themes render all routes, filters, empty states and entry forms',()=>{
 const x=sandbox();x.action('demo');
 for(let i=0;i<2;i++){
 for(const key of Object.keys(x.nav)){x.go(key);assert.ok(x.content().length>1000,key);assert.ok(!x.content().includes('undefined'),key)}
 x.go('library');for(const sub of ['catalog','quotes','stats','shelf'])x.action('sub',sub);
 x.go('calendar');x.action('view','month');x.action('next');
 x.go('tasks');for(const f of ['risk','today','done','doing','all'])x.action('filter',f);
 for(const kind of Object.keys(x.kinds))assert.ok(x.fields({kind,book:'media0'}).includes('label'),kind);
 x.action('theme');x.action('language');
 }
 x.setEmpty();for(const k of Object.keys(x.nav))x.go(k);
 assert.deepEqual(Array.from(x.state().activities,a=>a.id),['step','plank','stretch','abs']);
});
test('Task switch, stop, automatic Work and manual tracking',()=>{
 const x=sandbox();x.action('demo');x.action('status','t0');
 assert.equal(x.get('active').task,'t0');x.action('status','courseTask');
 assert.equal(x.get('t0').status,'open');assert.equal(x.get('active').task,'courseTask');
 x.action('status','courseTask');assert.equal(x.get('courseTask').status,'open');assert.ok(!x.get('active'));
 x.action('run','reading');assert.equal(x.get('active_reading').cat,'reading');x.action('stop');assert.ok(!x.get('active_reading'));
 x.change({id:'i',kind:'icloud',events:[{kind:'apple',id:'a',start:Date.now()-4000,end:Date.now()+5000,work:true,title:'Class'}]});
 assert.ok(x.state().logs.find(l=>l.id==='a'));x.action('exception','a');assert.ok(!x.state().logs.find(l=>l.id==='a'));
});
test('Health archive and media progress',()=>{
 const x=sandbox();x.action('demo');x.go('health');x.action('increase','plank');assert.equal(x.amount(x.get('plank')||{id:'plank'}),60);
 x.action('archive','plank');assert.ok(x.get('plank').archived);
 x.go('library');x.action('bump','media0');x.action('bump','media1');assert.equal(x.get('media0').pos,220);assert.equal(x.get('media1').pos,190);
 x.go('cinema');x.action('bump','media4');assert.equal(x.get('media4').pos,3);
});
test('Setup reads Firebase object safely and limits rules to owner',()=>{
 const setup=fs.readFileSync(__dirname+'/../Setup.html','utf8').split('<script>')[1].split('</script>')[0];
 const ctx={document:{getElementById:()=>({})}};vm.runInNewContext(setup+';globalThis.tpl=template',ctx);
 const data={apiKey:'A'.repeat(39),authDomain:'one-app.firebaseapp.com',projectId:'one-app',appId:'1:123:web:01'};
 assert.equal(ctx.prepare('uid-1',JSON.stringify(data)).firebase.projectId,'one-app');
 assert.equal(ctx.prepare('uid',JSON.stringify(data).replace(/"(\w+)":/g,'$1: ')).firebase.appId,data.appId);
 assert.throws(()=>ctx.prepare("uid' +",JSON.stringify(data)));
 assert.throws(()=>ctx.prepare("uid",JSON.stringify({private_key:'test'})));
 assert.equal(ctx.tpl.trim(),fs.readFileSync(__dirname+'/../firestore.rules','utf8').trim());
});
test('Submissions save a project with an early task, health entry and reading history',async()=>{
 const x=sandbox();x.action('demo');
 async function put(record,values){
 x.openForm(record);const el=x.form();el.elements=Object.entries(values).map(([name,value])=>({name,value:String(value),type:typeof value==='number'?'number':'text',valueAsNumber:value}));
 await el.onsubmit({preventDefault(){}});
 }
 await put({kind:'project'},{title:'Study',stage:'draft',due:shift(date(),7)});
 const r=x.all('project').find(p=>p.title==='Study');assert.equal(x.get('due_'+r.id).project,r.id);
 await put({kind:'healthlog',exercise:'plank'},{day:date(),value:55});assert.equal(x.amount({id:'plank'}),55);
 await put({kind:'progress',book:'media0'},{day:date(),pages:3,minutes:0});assert.equal(x.get('media0').pos,213);
});
test('Work time follows the event even when the tab opened later',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();
 const end=Date.now()-4000;
 x.change({id:'i',kind:'icloud',events:[{kind:'apple',id:'a',start:end-90*min,end,work:true,title:'Class'},{kind:'apple',id:'b',start:end-30*min,end,work:false,title:'Reading'}]});
 assert.equal(duration(x.state().logs),90*min);
});
test('HTML in a title remains inert',()=>{
 const x=sandbox();x.action('demo');x.change({kind:'task',title:'<script>test</script>',id:'fake',status:'open',estimate:15});
 x.go('tasks');assert.ok(x.content().includes('&lt;script&gt;'));assert.ok(!x.content().includes('<script>'));
});
test('Import Ex Libris with audiobook, quote and progress, without duplicates',async()=>{
 const x=sandbox();x.action('demo');x.setEmpty();
 const file={text:async()=>JSON.stringify({app:'ExLibris_Olto',books:[{title:'Test',author:'A',sessions:[{date:date(),minutes:20,pages:0}],quotes:[{text:'Quote',location:'11'}],formats:{audio:true},rating:4.5,status:'finished',audioMinutes:20}]})};
 await x.loadBackup(file);await x.loadBackup(file);
 assert.equal(x.all('book').length,1);const b=x.all('book')[0];
 assert.equal(b.pos,20);assert.equal(b.status,'heard');assert.equal(b.rating,4.5);
 assert.equal(x.all('quote')[0].book,b.id);assert.equal(x.all('progress')[0].minutes,20);
});
test('Firebase adapter scopes reads and writes to owner, stops listeners and rejects wrong UID',async()=>{
 let uid='not-owner',notify,snapshot,scoped,written,unsub=false,signedOut=false;
 const auth={initializeAuth(){return {}},inMemoryPersistence:{},signInWithEmailAndPassword:async()=>({user:{uid}}),signOut:async()=>{signedOut=true}};
 const db={getFirestore(){return {}},collection(...parts){return scoped=parts.slice(1).join('/')},onSnapshot(ref,opts,fn){notify=fn;return ()=>unsub=true},doc(collection,id){return collection+'/'+id},writeBatch(){return {set(ref,doc){written=[ref,doc]},commit:async()=>{}}}};
 const ctx={window:{DAYLINE:{firebase:{},owner:'real'}},Blob,modules:[{initializeApp(){return {}}},auth,db]};
 let source=fs.readFileSync(__dirname+'/../docs/store.js','utf8').replace(/await Promise\.all\(.*\);/,'modules;');
 vm.runInNewContext(source+';globalThis.client=Cloud;',ctx);
 const c=ctx.client;
 await assert.rejects(c.signin('','',()=>{},()=>{}),/owner/);assert.ok(signedOut);
 uid='real';await c.signin('','',(data,state)=>snapshot={data,state},e=>{throw e});
 assert.equal(scoped,'users/real/items');
 await c.save([{id:'one',kind:'task',title:'Private'}]);assert.equal(written[0],scoped+'/one');
 notify({docs:[{id:'one',data:()=>written[1]}],metadata:{}});assert.equal(snapshot.data[0].title,'Private');assert.equal(snapshot.state,'saved');
 await c.out();assert.ok(unsub);await assert.rejects(c.save([]),/unauthorized/);
});
test('Levels continue beyond 52 and have consistent boundaries',()=>{
 const x=sandbox();for(let i=1;i<=200;i++){assert.equal(x.journeyLevel(x.threshold(i)),i);assert.equal(x.journeyLevel(x.threshold(i+1)-1),i)}
});
test('Completed today remains crossed out and toggling a task does not farm XP',()=>{
 const x=sandbox();x.action('demo');x.go('tasks');x.action('done','t0');
 const xp=x.heroData().xp;assert.equal(x.get('t0').completedDay,E.date());assert.ok(x.content().includes('item muted'));
 x.action('done','t0');x.action('done','t0');assert.equal(x.heroData().xp,xp);
 x.go('today');assert.ok(x.content().includes('item muted'));
 x.change({...x.get('t0'),completedDay:shift(date(),-1)});assert.ok(!x.content().includes('item muted'));
 x.go('tasks');x.action('filter','done');assert.ok(x.content().includes('item muted'));
});
test('Named subtasks keep completion on reorder and close the goal',()=>{
 const x=sandbox();x.action('demo');x.go('plans');const r=x.get('goal1');
 assert.equal(x.makeSteps(r,'add\n'+r.steps[0].title)[1].done,true);
 for(const index of [1,2])x.action('step','goal1',{dataset:{index}});
 assert.equal(x.get('goal1').pos,3);assert.ok(x.content().includes('complete'));
});
test('Balance allocates overlap once, prioritizing work',()=>{
 const x=sandbox(),m=x.allocate([{start:0,end:90,cat:'work'},{start:10,end:130,cat:'python'},{start:90,end:110,cat:'rest'}],0,130);
 assert.deepEqual([...m.values()],[90,30,10]);assert.equal([...m.values()].reduce((a,b)=>a+b),130);
});
test('Monthly reading report includes imported mixed formats and excludes duplicates',async()=>{
 const x=sandbox();x.action('demo');x.setEmpty();
 const end=E.date().split('-').reverse().join('.');
 const file={text:async()=>JSON.stringify({app:'ExLibris_Olto',books:[{title:'Book',author:'A',dates:'01.01.2020 – '+end,sessions:[],formats:{epub:true,audio:true},status:'finished',pages:150,audioMinutes:90,rating:4.5}]})};
 await x.loadBackup(file);const b=x.all('book')[0];
 let r=x.readingReport();assert.equal(r.done.length,1);assert.equal(r.kpis[1][1],150);assert.equal(r.kpis[2][1],'1 ч 30 мин');assert.equal(r.mix[2],1);
 x.change({id:'s',kind:'progress',book:b.id,day:date(),pages:15,minutes:60});
 r=x.readingReport();assert.equal(r.kpis[1][1],15);assert.equal(r.kpis[2][1].trim(),'1 ч');
 assert.equal(x.bounds('2024-02-11','month')[1],'2024-02-29');
});
test('Interactive drinks are separate from rewards, and activity history distinguishes missing and missed',()=>{
 const x=sandbox();x.action('demo');x.go('health');let xp=x.heroData().xp;
 for(const k of ['water','coffee','tea'])x.action('drink',k);assert.equal(x.all('drink').length,3);assert.equal(x.heroData().xp,xp);
 x.action('undoDrink',x.all('drink')[0].id);assert.equal(x.all('drink').length,2);
 x.action('fitNo','plank');assert.equal(x.amount({id:'plank'}),0);
 x.action('fitDone','plank');assert.equal(x.amount({id:'plank'}),60);
 for(const k of ['exercise','step','drinks','archive']){x.action('filter',k);assert.ok(!x.content().includes('NaN'))}
});
test('Private vault encrypts and reopens without exposing the sample credentials',async()=>{
 const vault=require('../docs/secure.js'),pass='a separate test phrase only',r=await vault.unlock(pass);
 const doc=await vault.seal([{title:'Sample account',key:'DummySecret'}],r.key,r.salt);
 assert.ok(!JSON.stringify(doc).includes('DummySecret'));assert.equal((await vault.unlock(pass,doc)).items[0].key,'DummySecret');
 await assert.rejects(vault.unlock('other test phrase',doc));
});
test('Classic slot progression spans the journey through level 74',()=>{
 const x=sandbox(),levels=new Set();
 for(let i=0;i<4;i++){
  assert.equal(x.artifactLevel(i,0),1);
  for(let j=1;j<=11;j++){
   const l=x.artifactLevel(i,j);
   assert.ok(l>x.artifactLevel(i,j-1));levels.add(l)
  }
 }
 assert.equal(levels.size,44);assert.equal(Math.max(...levels),74);
});
test('Film recap separates sessions across months, counts unfinished series, honors exact duration and excludes books',()=>{
 const x=sandbox();x.action('demo');x.go('cinema');x.setEmpty();x.action('sub','stats');x.setAnchor('2026-02-13');
 const tv={id:'tv',kind:'film',type:'series',status:'watching',title:'Mystery',genre:'Mystery, Drama',episodeMinutes:45,total:8,season:1,pos:4,rating:4.5};
 const movie={id:'one',kind:'film',type:'film',title:'One',status:'finished',finished:'2026-02-05',author:'Director',genre:'Drama',total:120,rating:0};
 const session={id:'p',kind:'progress',book:'tv',day:'2026-01-31',pages:1};
 x.change(tv,movie,session,{...session,id:'p2',day:'2026-02-01',pages:2},{...session,id:'p3',day:'2026-02-08',minutes:66},
  {...movie,id:'book',kind:'book',format:'paper',rating:5},{...session,id:'q',book:'book',day:'2026-02-06',pages:25},
  {...movie,id:'planned',status:'planned',finished:''});
 let r=x.filmReport();
 assert.equal(r.wall.length,2);assert.equal(r.done.length,1);assert.equal(r.kpis[1][1],3);assert.equal(r.kpis[2][1],'4.60');assert.equal(r.kpis[3][1],'4.50');
 assert.equal(r.bins[0].showMin,90);assert.equal(r.bins[7].showMin,66);assert.equal(r.bins[4].filmMin,120);assert.equal(r.genre[0][1],2);
 assert.equal(x.readingReport().done.length,1);assert.equal(x.readingReport().kpis[1][1],25);
 x.change({...tv,status:'finished',finished:'2026-02-22'});r=x.filmReport();
 assert.equal(r.done.length,2);assert.equal(r.kpis[1][1],3);assert.equal(r.kpis[2][1],'4.60');
 x.setAnchor('2026-01-01');r=x.filmReport();assert.equal(r.wall.length,1);assert.equal(r.done.length,0);assert.equal(r.kpis[1][1],1);
 x.action('period','all');assert.equal(x.filmReport().bins[0].episodes,4);
 x.action('filmScope','film');assert.equal(x.filmReport().wall[0].title,'One');assert.equal(x.filmReport().wall.length,1);
 x.action('filmScope','series');assert.equal(x.filmReport().wall.length,1);assert.equal(x.filmReport().kpis[2][1],'3.35');
});
test('Viewing reports support legacy entries without a duration, log deletion and no duplicate completion totals',()=>{
 const x=sandbox();x.action('demo');x.go('cinema');x.setEmpty();x.action('sub','stats');
 x.change({id:'m',kind:'film',type:'series',status:'finished',title:'A',finished:date(),total:8,pos:8,season:2});
 assert.equal(x.filmReport().kpis[1][1],8);assert.ok(x.filmReport().missing);assert.equal(x.filmReport().kpis[2][1],'–');
 x.change({id:'p',kind:'progress',day:date(),book:'m',pages:3});assert.equal(x.filmReport().kpis[1][1],3);
 x.change({...x.get('m'),episodeMinutes:50});assert.equal(x.filmReport().kpis[2][1],'2.50');
 x.action('delete','p');assert.equal(x.get('m').status,'watching');assert.equal(x.filmReport().wall.length,0);
 x.change({id:'n',kind:'film',type:'film',status:'finished',title:'B',finished:date(),total:120,pos:120},{id:'s',kind:'progress',day:date(),book:'n',pages:120});
 assert.equal(x.filmReport().kpis[2][1],'2.00');assert.equal(x.filmReport().wall.length,1);
});
test('Cinema statistics and library labels stay separate across filters, languages, periods and themes',()=>{
 const x=sandbox();x.action('demo');
 for(let i=0;i<2;i++){
  x.go('cinema');x.action('sub','stats');
  for(const scope of ['all','film','series'])for(const period of ['week','month','year','all'])for(const line of ['count','time']){
   x.action('filmScope',scope);x.action('period',period);x.action('filmGraph',line);
   assert.match(x.content(),i?/Poster wall/:/Стена постеров/);assert.doesNotMatch(x.content(),/undefined|NaN|EX LIBRIS|EPUB/);
  }
  x.go('library');x.action('sub','stats');assert.match(x.content(),/EX LIBRIS/);assert.doesNotMatch(x.content(),/Poster wall|Стена постеров/);
  x.action('theme');x.action('language');
 }
});
test('A dated session promotes a planned show and preserves its season and exact runtime',async()=>{
 const x=sandbox();x.action('demo');x.go('cinema');x.setEmpty();
 x.change({id:'s',kind:'film',title:'Series',type:'series',status:'planned',episodeMinutes:42,total:12,season:3,pos:0});
 x.openForm({kind:'progress',book:'s'});const el=x.form();
 el.elements=[{name:'day',type:'date',value:date()},{name:'pages',type:'number',valueAsNumber:2},{name:'minutes',type:'number',valueAsNumber:95}];
 await el.onsubmit({preventDefault(){}});
 assert.equal(x.get('s').status,'watching');assert.equal(x.get('s').pos,2);
 assert.equal(x.filmReport().entries[0].season,3);assert.equal(x.filmReport().entries[0].minutes,95);
 x.action('bump','s');assert.equal(x.filmReport().wall[0].minutes,137);
 assert.equal(x.filmReport().kpis[1][1],3);
});
async function submitRow(x,r,values){
 x.openForm(r);const f=x.form();
 f.elements=Object.entries(values).map(([name,value])=>({name,value:String(value),type:typeof value==='number'?'number':'text',valueAsNumber:value}));
 await f.onsubmit({preventDefault(){}});
}
test('Subtasks close and reopen the task, halt its work session and do not duplicate XP',async()=>{
 const x=sandbox();x.action('demo');x.go('tasks');x.setEmpty();
 await submitRow(x,{kind:'task'},{title:'Lecture',status:'open',checklist:'Slides\nTalk\n',estimate:90,spent:0,chunk:45});
 const id=x.all('task')[0].id;
 x.action('status',id);assert.equal(x.get('active').task,id);
 x.action('taskStep',id,{dataset:{index:0}});assert.equal(x.get(id).status,'doing');
 x.action('taskStep',id,{dataset:{index:1}});assert.equal(x.get(id).status,'done');assert.ok(!x.get('active'));assert.equal(x.get(id).completedDay,date());
 const xp=x.heroData().xp;assert.equal(xp,20);
 x.action('taskStep',id,{dataset:{index:1}});assert.equal(x.get(id).status,'open');
 x.action('taskStep',id,{dataset:{index:1}});assert.equal(x.heroData().xp,xp);
 await submitRow(x,x.get(id),{checklist:'Talk\nSlides\nQ&A',status:'done'});assert.equal(x.get(id).status,'open');assert.ok(x.get(id).steps[0].done);
});
test('Teaching projects have deadlines without counting as research. Plans retain their old link',async()=>{
 const x=sandbox();x.action('demo');x.go('tasks');x.action('sub','projects');
 await submitRow(x,{kind:'project'},{title:'Grammar Lectures',type:'lecture',stage:'draft',due:shift(date(),10)});
 const p=x.all('project').find(r=>r.type==='lecture');
 assert.ok(x.content().includes(p.title));assert.ok(x.get('due_'+p.id));
 x.action('done','due_'+p.id);assert.equal(x.chronicle().skill[1],0);
 x.go('science');assert.ok(!x.content().includes(p.title));assert.ok(x.content().includes(x.get('study').title));
 x.go('tasks');x.action('sub','plans');assert.ok(x.content().includes(x.get('goal1').title));
 x.go('plans');x.action('sub','tasks');assert.ok(x.content().includes('data-id="projects"'));
});
test('Manual quests unlock one reward and equip a keepsake. Undo removes XP and locks that keepsake',async()=>{
 const x=sandbox();x.action('demo');x.go('quests');x.setEmpty();
 await submitRow(x,{kind:'quest'},{title:'Write 2 chapters',target:2,pos:0,begin:date(),metric:'manual',relic:'0',reward:75});
 const q=x.all('quest')[0];x.action('questPlus',q.id);assert.equal(x.heroData().xp,0);
 x.action('questPlus',q.id);x.action('questPlus',q.id);assert.equal(x.heroData().xp,75);
 assert.equal(x.heroData().collection.length,50);x.action('talisman','0');assert.equal(x.heroData().talisman,0);
 x.action('questMinus',q.id);assert.equal(x.heroData().xp,0);assert.equal(x.heroData().talisman,-1);
});
test('A dated automatic quest clips minutes and earlier activity and preserves rewards after the deadline',()=>{
 const x=sandbox();x.action('demo');x.go('quests');x.setEmpty();
 const d=shift(date(),-2),start=at(d);
 x.change({id:'autoQuest',kind:'quest',metric:'python',target:30,begin:d,due:d,reward:40,relic:'18',title:'Code'},
 {id:'python1',kind:'log',cat:'python',start:start-12*min,end:start+30*min},
 {id:'python2',kind:'log',cat:'python',start:start+5*min,end:start+10*min});
 const h=x.heroData();assert.equal(h.personal[0].value,30);assert.ok(h.personal[0].won);assert.ok(!h.collection[12].earned);assert.ok(h.collection[18].earned);
});
test('Time statistics split a midnight boundary and remove work overlap from other categories',()=>{
 const x=sandbox();x.action('demo');x.go('time');x.setEmpty();x.action('sub','stats');
 const d='2025-02-01',s=at(d);x.setAnchor(d);
 x.change({id:'n',kind:'log',cat:'python',start:s-60*min,end:s+90*min},{id:'w',kind:'log',cat:'work',start:s+60*min,end:s+120*min});
 let r=x.timeReport();assert.equal(r.total,120*min);assert.equal(r.work,60*min);assert.equal(r.life,60*min);
 assert.equal(r.series[0].work,1);assert.equal(r.series[0].life,1);assert.equal(r.series.length,28);
 x.action('period','all');r=x.timeReport();assert.equal(r.total,180*min);assert.equal(r.parts.reduce((n,p)=>n+p.value,0),r.total);
});
test('Fifteen portrait choices, old outfit compatibility and all quest sections in two languages',()=>{
 const x=sandbox();x.action('demo');x.go('quests');x.ctxLoc.protocol='file:';
 assert.deepEqual(Array.from(x.unlockAt),[1,6,11,16,21,26,31,36,41,46,51,56,61,66,71]);
 x.change({kind:'gear',id:'gear',look:1},{kind:'quest',metric:'manual',id:'award',target:1,pos:1,begin:date(),reward:1500,title:'Win'});
 assert.equal(x.heroData().look,0);
 for(let i=0;i<2;i++){
  for(const tab of ['journey','looks','gear','skills','relics','talents','stats']){
   x.action('sub',tab);assert.doesNotMatch(x.content(),/undefined|NaN/);
   if(tab==='looks')assert.equal(x.content().match(/class="styleCell/g).length,15);
   if(tab==='relics')assert.equal(x.content().match(/data-a="talisman"/g).length,50);
  }
  x.action('language');x.action('theme');
 }
});
test('Repeatable personal quests aggregate rewards across cycles, reverse correctly and survive redraw',()=>{
 const x=sandbox();x.action('demo');x.go('quests');x.setEmpty();
 x.change({id:'repeat',kind:'quest',metric:'manual',repeat:true,pos:0,target:2,title:'A',reward:50,begin:date(),relic:'48'});
 for(let i=0;i<6;i++)x.action('questPlus','repeat');
 x.render();assert.equal(x.heroData().personal[0].count,3);assert.equal(x.heroData().xp,150);
 assert.match(x.content(),/Получено × 3/);assert.equal(x.heroData().collection[48].count,3);
 x.action('questMinus','repeat');assert.equal(x.heroData().xp,100);assert.equal(x.heroData().collection[48].count,2);
 x.action('sub','relics');assert.match(x.content(),/gem48 sparkle/);assert.match(x.content(),/Получено × 2/);
});
test('Autocounted activity and weekly award counts reflect actual sources',()=>{
 const x=sandbox();x.action('demo');x.go('quests');x.setEmpty();
 const d=date(),prev=shift(d,-7);
 x.change({id:'q',kind:'quest',metric:'python',repeat:true,target:60,begin:prev,reward:40,relic:'42',title:'Python'},
 ...[prev,shift(prev,-7)].map(day=>({id:'l'+day,kind:'log',cat:'python',start:at(day,'12:00'),end:at(day,'16:00')})));
 const h=x.heroData();assert.equal(h.chronicle.times[4],2);assert.equal(h.collection[12].count,4);
 assert.equal(h.collection[42].count,4);assert.equal(h.personal[0].count,4);
});
test('Classic 5.2 still auto-equips every five levels',()=>{
 const x=sandbox();x.action('demo');x.go('quests');x.setEmpty();x.action('classic');
 const set=l=>x.change({kind:'quest',metric:'manual',id:'xp',begin:date(),target:1,repeat:true,pos:x.threshold(l),reward:1,title:'Study'});
 for(let i=1;i<=75;i++){set(i);assert.equal(x.heroData().look,Math.floor((i-1)/5))}
 set(6);x.action('equip','0');set(10);assert.equal(x.heroData().look,0);set(11);assert.equal(x.heroData().look,2);
 assert.match(x.content(),/<details><summary>Как начисляется опыт[\s\S]+Заменить портрет[\s\S]+<\/details>/);
 x.action('sub','gear');for(const key of ['weapon','charm','friend','scene'])assert.equal(x.content().split('data-a="artifact" data-id="'+key+'"').length-1,12);
});
test('50 treasure and 3 cup assets are distinct self-contained WebP images',()=>{
 const css=fs.readFileSync(__dirname+'/../docs/assets/treasures.css','utf8');
 const images=[...css.matchAll(/\.gem(\d+)\{--jewel:url\("data:image\/webp;base64,([A-Za-z0-9+\/=]+)"\)/g)];
 assert.equal(images.length,53);assert.equal(new Set(images.map(m=>m[2])).size,53);
 images.forEach((m,i)=>{assert.equal(+m[1],i);assert.equal(Buffer.from(m[2],'base64').toString('ascii',8,12),'WEBP')});
});
test('Weight is visible by default. Fractional values update by date without XP',async()=>{
 const x=sandbox();x.action('demo');x.go('health');x.setEmpty();assert.match(x.content(),/data-id="weight"/);
 x.action('filter','weight');const day=date(),before={kind:'weight'};
 await submitRow(x,before,{day,kg:61.25});await submitRow(x,x.get('weight_'+day),{day,kg:61.5});
 await submitRow(x,before,{day:shift(day,-1),kg:62.5});x.action('fitDay',day);
 assert.equal(x.all('weight').length,2);assert.equal(x.heroData().xp,0);assert.match(x.content(),/61.5/);
 await submitRow(x,before,{day:shift(day,1),kg:62.3});assert.equal(x.all('weight').length,2);
 x.action('filter','drinks');assert.equal(x.content().match(/class="chalice gem/g).length,3);
});
test('Apple Calendar import counts work only, replaces a monthly snapshot and shows the updated count',()=>{
 const x=sandbox();x.action('demo');x.go('calendar');x.setEmpty();
 const start=at(shift(date(),-1),'13:00'),source={id:'icloud_test',kind:'icloud',updated:Date.now()};
 const event={id:'apple_1',kind:'apple',title:'Lecture',start,end:start+60*min,work:true};
 x.change({...source,events:[event,{...event,id:'apple_2',work:false},{...event,id:'apple_3',allDay:true}]});
 assert.match(x.content(),/iCloud · 3/);assert.equal(x.state().logs.length,1);
 x.change({...source,events:[{...event,title:'Updated'}]});assert.equal(x.state().agenda.length,1);assert.equal(x.state().agenda[0].title,'Updated');
});

test('An untimed task has no block, stays visible and can be deleted without losing the log',async()=>{
 const x=sandbox();x.action('demo');x.go('tasks');x.setEmpty();
 await submitRow(x,{kind:'task'},{title:'Meeting notes',status:'open',begin:date(),estimate:NaN,chunk:NaN,spent:0,checklist:'Part 1'});
 const task=x.all('task')[0];
 assert.ok(!('estimate' in task)&&!('chunk' in task));
 assert.equal(plan([task],[]).blocks.length,0);
 x.go('calendar');assert.match(x.content(),/class="floating/);assert.doesNotMatch(x.content(),/data-a="slot"/);
 x.go('today');assert.match(x.content(),/Meeting notes/);
 x.action('taskTime',task.id);assert.match(x.form().innerHTML,/datetime-local/);
 x.action('status',task.id);assert.equal(x.get('active').task,task.id);
 x.action('delete',task.id);assert.ok(!x.get('active')&&!x.get(task.id));
 assert.equal(x.all('log')[0].task,task.id);
});
test('Balance keeps a transparent outline over the six sectors in both worlds and themes',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();x.go('time');x.action('sub','balance');
 const end=Date.now()-min;
 x.change({id:'job',kind:'log',cat:'work',start:end-60*min,end});
 assert.equal(x.lifeDetails().score.toFixed(1),'1.7');
 for(const world of ['fantasy','space']){
  if(world==='space')x.action('world');
  for(let theme=0;theme<2;theme++){
   x.action('theme');
   for(const span of ['day','week','month']){
    x.action('balanceSpan',span);
    const wheel=x.content().match(/<svg class="lifeWheel".*?<\/svg>/s)[0];
    const outline=wheel.match(/<polygon [^>]+>/)[0];
    assert.deepEqual(outline.match(/\bfill="[^"]*"/g),['fill="none"']);
    assert.match(outline,/stroke="var\(--ink\)"/);
    assert.equal(wheel.match(/<textPath/g).length,6);
    assert.doesNotMatch(wheel,/NaN|Infinity/);
   }
  }
 }
});
test('Sleep stays outside the six-area wheel and stays last even when it is the longest log',()=>{
 const x=sandbox();x.action('demo');x.go('time');x.setEmpty();x.action('period','all');
 const end=Date.now()-min;
 x.change({id:'s',kind:'log',cat:'sleep',start:end-480*min,end});
 assert.equal(x.lifeDetails().total,0);assert.equal(x.lifeDetails().score,null);
 x.action('run','sleep');assert.equal(x.get('active'),undefined);
 x.change({id:'code',kind:'log',title:'Python',cat:'python',start:end-45*min,end});
 const r=x.timeReport();assert.equal(r.sleep,435*min);assert.equal(r.life,45*min);
 const w=x.lifeDetails();assert.equal(w.total,45*min);assert.equal(w.axes.length,6);
 assert.equal(r.parts.at(-1).id,'sleep');
 const mind=w.axes.find(a=>a.c.id==='intellectual');
 assert.equal(mind.value,45*min);assert.equal(mind.goal,330);
 assert.ok(Math.abs(mind.score-10*45/330)<1e-8);
 assert.ok(!w.axes.some(a=>a.c.id==='sleep'));
 x.action('sub','balance');x.action('language');assert.match(x.content(),/Programming/);
 assert.equal(x.content().match(/<textPath/g).length,6);
 assert.match(x.content(),/>Intellectual<\/textPath>/);assert.doesNotMatch(x.content(),/>Programming<\/textPath>/);
 assert.doesNotMatch(x.content(),/NaN|Infinity/);
});
test('Existing House chores is Family, Sleep is last and edits reclassify history without rewriting it',async()=>{
 const x=sandbox();x.action('demo');x.go('time');x.setEmpty();x.action('language');
 const end=Date.now()-min,cat={kind:'category',id:'home1',title:'House chores'};
 const past={kind:'log',id:'old',cat:cat.id,start:end-60*min,end};
 x.change(cat,past);
 const axis=id=>x.lifeDetails().axes.find(a=>a.c.id===id);
 assert.equal(axis('family').value,60*min);assert.equal(axis('family').goal,180);
 assert.match(x.fields(cat),/value="family" selected/);
 assert.match(x.fields({kind:'category'}),/name="balanceGroup" required/);
 await submitRow(x,{kind:'category'},{title:'Yoga at home',balanceGroup:'health'});
 const yoga=x.all('category').find(c=>c.title==='Yoga at home');
 assert.ok(axis('health').members.some(c=>c.id===yoga.id));
 for(const section of x.content().split('</section>').filter(s=>s.includes('Yoga at home'))){
  assert.ok(section.indexOf('Sleep')>section.indexOf('Yoga at home'));
 }
 assert.match(x.fields({kind:'log'}),/Yoga at home<\/option><option value="sleep" [^>]*>Sleep<\/option><\/select>/);
 await submitRow(x,cat,{title:cat.title,balanceGroup:'rest'});
 assert.equal(axis('family').value,0);assert.equal(axis('rest').value,60*min);
 assert.equal(x.get('old'),past);
 x.action('archive',cat.id);assert.equal(axis('rest').value,60*min);
 assert.ok(x.content().indexOf('House chores')<x.content().indexOf('Sleep'));
});
test('Two simultaneous intellectual timers share a single sector, Work wins and Travel is optional',async()=>{
 const x=sandbox();x.action('demo');x.go('time');x.setEmpty();
 const end=Date.now()-min;
 const log=(cat,a,b)=>({kind:'log',id:'t'+cat,cat,start:end-a*min,end:end-b*min});
 x.change(log('reading',120,60),log('python',120,60),log('watch',120,60),log('languages',60,30),log('work',45,30),log('road',30,0));
 const axis=id=>x.lifeDetails().axes.find(a=>a.c.id===id);
 assert.equal(axis('intellectual').value,45*min);assert.equal(axis('work').value,15*min);
 assert.equal(axis('rest').value,30*min);assert.equal(x.lifeDetails().total,90*min);
 await submitRow(x,{id:'road',kind:'category',label:'Дорога|Travel'},{title:'Дорога',balanceGroup:'work'});
 assert.equal(x.lifeDetails().work,45*min);assert.equal(x.lifeDetails().total,120*min);
 x.action('language');assert.match(x.content(),/>Travel</);
});
test('Legacy goals combine by area, can be replaced, and zero still hides the area',async()=>{
 const x=sandbox();x.action('demo');x.go('time');x.setEmpty();
 const limits={kind:'limits',id:'limits',work:2100,reading:45,python:60,languages:30,watch:100,rest:75,h:90};
 x.change(limits,{kind:'category',id:'h',title:'Домашние дела'});
 const goals=()=>Object.fromEntries(x.lifeDetails().axes.map(a=>[a.c.id,a.goal]));
 assert.deepEqual(goals(),{work:2100,science:180,intellectual:135,health:90,rest:175,family:90});
 assert.equal(x.fields(limits).match(/name="area_/g).length,6);
 await submitRow(x,limits,{area_family:120,area_health:0,area_work:2000});
 assert.deepEqual(goals(),{work:2000,science:180,intellectual:135,rest:175,family:120});
});
test('Absolute percentages are independent of page and audio totals',async()=>{
 const x=sandbox();x.action('demo');x.go('library');x.setEmpty();
 for(const format of ['audio','epub']){
  const b={id:format,kind:'book',format,status:'planned',title:'Novel',pos:0,total:0};
  x.change(b);
  await submitRow(x,{kind:'progress',book:b.id},{day:date(),pages:0,minutes:0,percent:42.5});
  assert.equal(x.get(b.id).percent,42.5);
  assert.equal(x.get(b.id).status,format==='audio'?'listening':'reading');
  await submitRow(x,{kind:'progress',book:b.id},{day:date(),pages:0,minutes:0,percent:53});
  x.action('bump',b.id);assert.equal(x.get(b.id).percent,54);
  assert.match(x.content(),/54%/);assert.equal(x.get(b.id).pos,0);
 }
 assert.equal(x.readingReport().kpis[1][1],0);
 assert.ok(x.readingReport().bins.every(d=>!d.pages&&!d.minutes));
});
test('Drive file preview uses only validated links and does not load on page open',async()=>{
 const x=sandbox();x.action('demo');x.go('journal');x.setEmpty();
 const host='https://drive.google.com/',folder=host+'drive/u/1/folders/my-folder';
 assert.ok(x.driveURL(folder,true));assert.ok(!x.driveURL(folder));
 assert.ok(!x.driveURL('https://drive.google.com.fake.test/file/d/fake123'));
 assert.ok(!x.driveURL('javascript:alert(1)'));
 const one=host+'file/d/abc123/view?usp=sharing&resourcekey=secret';
 assert.equal(x.driveURL(one).preview,host+'file/d/abc123/preview?resourcekey=secret');
 await submitRow(x,{kind:'note'},{day:date(),mood:'calm',title:'Day',driveLink:one+'\n'+host+'open?id=abcd234',driveAudio:host+'file/d/music123/view'});
 const r=x.all('note')[0];assert.equal(r.files.length,3);assert.ok(r.files[2].audio);
 assert.equal(x.content().match(/data-a="preview"/g).length,3);assert.doesNotMatch(x.content(),/<iframe/);
 const box={};x.preview(r,{dataset:{index:2},closest:()=>({querySelector:()=>box})});
 assert.match(box.innerHTML,/music123\/preview/);
});
test('Weight graph uses a dash only for increases and a single final star',()=>{
 const x=sandbox();x.action('demo');x.go('health');x.setEmpty();
 x.change(...[70,69,69.2,68].map((kg,i)=>({kind:'weight',id:'w'+i,day:shift(date(),i-3),kg})));
 x.action('filter','weight');
 assert.equal(x.content().match(/stroke-dasharray="5 5"/g).length,1);
 assert.equal(x.content().match(/class="lastWeight"/g).length,1);
});
test('Restore checks the owner, metadata does not replace rows and exit detaches',async()=>{
 let notify,watch,chosen,cleared=false,detached=false;
 const instance={currentUser:{uid:'owner'},authStateReady:async()=>{}};
 const auth={initializeAuth:()=>instance,inMemoryPersistence:'memory',browserLocalPersistence:'device',
  setPersistence:async(a,p)=>{chosen=p},signInWithEmailAndPassword:async()=>({user:instance.currentUser}),
  signOut:async()=>{cleared=true},onAuthStateChanged(a,cb){watch=cb;return ()=>{}}};
 const db={getFirestore:()=>({}),collection:()=>({}),onSnapshot(ref,opts,fn){notify=fn;return ()=>{detached=true}}};
 const ctx={window:{DAYLINE:{firebase:{},owner:'owner'}},modules:[{initializeApp(){return {}}},auth,db]};
 let source=fs.readFileSync(__dirname+'/../docs/store.js','utf8').replace(/await Promise\.all\(.*\);/,'modules;');
 vm.runInNewContext(source+';globalThis.client=Cloud;',ctx);
 const c=ctx.client,events=[];
 let exited=false;
 assert.equal(await c.restore((data,state)=>events.push({data,state}),e=>{throw e},()=>exited=true),true);
 notify({docChanges:()=>[{type:'added',doc:{id:'item',data:()=>({body:'{}'})}}],metadata:{hasPendingWrites:true}});
 notify({docChanges:()=>[],metadata:{}});
 assert.equal(events[0].data[0].id,'item');assert.equal(events[1].data,null);assert.equal(events[1].state,'saved');
 watch(null);assert.ok(exited&&detached);
 await c.signin('','',()=>{},()=>{},true);assert.equal(chosen,'device');
 await c.signin('','',()=>{},()=>{},false);assert.equal(chosen,'memory');
 instance.currentUser={uid:'other'};await assert.rejects(c.restore(),/owner/);assert.ok(cleared);
});

test('500-page book at 10% gives 50 pages, 15% adds only 25 and a duplicate adds nothing',async()=>{
 const x=sandbox();x.action('demo');x.go('library');x.setEmpty();
 const book='A500';x.change({kind:'book',id:book,format:'paper',status:'reading',pos:0,total:500,title:'Text'});
 const log=async(percent,extra={})=>submitRow(x,{kind:'progress',book},{day:date(),percent,pages:0,minutes:0,...extra});
 await log(10);assert.equal(x.get(book).pos,50);assert.equal(x.readingReport().kpis[1][1],50);
 await log(15);await log(15);assert.equal(x.all('progress').length,2);
 assert.equal(x.get(book).pos,75);assert.equal(x.readingReport().kpis[1][1],75);
 assert.equal(x.questValue({metric:'pages',begin:date()}),75);
 x.action('bump',book);assert.equal(x.readingReport().kpis[1][1],80);
 await log(20,{pages:18});assert.equal(x.get(book).pos,100);assert.equal(x.readingReport().kpis[1][1],98);
 x.action('delete',x.all('progress').at(-1).id);assert.equal(x.get(book).percent,16);assert.equal(x.get(book).pos,80);
});
test('Entering a percentage on the book form and finishing adds only the remaining pages',async()=>{
 const x=sandbox();x.action('demo');x.go('library');x.setEmpty();x.stub.files=[];
 await submitRow(x,{kind:'book'},{title:'Novel',format:'epub',total:500,pos:0,status:'reading',percent:10});
 const {id}=x.all('book')[0];assert.equal(x.get(id).pos,50);
 await submitRow(x,x.get(id),{percent:15});assert.equal(x.get(id).pos,75);
 await submitRow(x,x.get(id),{title:'New title'});assert.equal(x.all('progress').length,2);
 await submitRow(x,x.get(id),{status:'finished'});assert.equal(x.get(id).percent,100);assert.equal(x.readingReport().kpis[1][1],500);
});
test('Mixed and audio books convert to minutes and honor separately logged time',async()=>{
 const x=sandbox();x.action('demo');x.go('library');x.setEmpty();
 for(const format of ['audio','both']){
  x.change({id:format,kind:'book',format,status:'listening',pos:0,total:format==='both'?500:600,audioTotal:600,title:'Story'});
  await submitRow(x,{kind:'progress',book:format},{day:date(),percent:10,pages:0,minutes:0});
  assert.equal(x.get(format).pos,60);
  await submitRow(x,{kind:'progress',book:format},{day:date(),percent:20,pages:0,minutes:30});
  assert.equal(x.get(format).pos,120);
 }
 assert.equal(x.readingReport().kpis[2][1].trim(),'3 ч');assert.equal(x.readingReport().kpis[1][1],0);
});
test('Later totals convert previous percentages and rounding never loses a page',async()=>{
 const x=sandbox();x.action('demo');x.go('library');x.setEmpty();x.stub.files=[];
 const book='abc';
 x.change({kind:'book',id:book,title:'Story',format:'paper',status:'reading',pos:0,total:0});
 for(const percent of [10,33.33,66.67])await submitRow(x,{kind:'progress',book},{percent,day:date()});
 assert.equal(x.readingReport().kpis[1][1],0);
 await submitRow(x,x.get(book),{total:101});assert.equal(x.get(book).pos,67);
 assert.equal(x.readingReport().kpis[1][1],67);
 await submitRow(x,{kind:'progress',book},{day:date(),percent:100});
 assert.equal(x.readingReport().kpis[1][1],101);
});

// No account, Google APIs or personal files are used by this fixture.
function driveFixture(){
 const fields={},messages=[],calls=[],origin='https://example.test';
 let receive,oauth,pick;
 const folder={id:'folderID',name:'Journal',mimeType:'application/vnd.google-apps.folder',permissions:[{type:'user'}],capabilities:{canAddChildren:true}};
 const opener={postMessage(m,o){assert.equal(o,origin);messages.push(m)}};
 const google={accounts:{oauth2:{initTokenClient(o){oauth=o;return {requestAccessToken(){}}}}},picker:{
  DocsView:class{setIncludeFolders(){return this}setSelectFolderEnabled(){return this}setMimeTypes(){return this}},
  PickerBuilder:class{setDeveloperKey(){return this}setAppId(){return this}setOAuthToken(){return this}setLocale(){return this}setOrigin(){return this}setTitle(){return this}addView(){return this}setCallback(cb){pick=cb;return this}build(){return this}setVisible(){pick({action:'picked',docs:[folder]})}},
  ViewId:{FOLDERS:'folders'},Action:{PICKED:'picked',CANCEL:'cancel'}
 }};
 const ctx={document:{documentElement:{dataset:{}},getElementById:id=>fields[id]||=( {hidden:false})},
  window:{addEventListener:(type,cb)=>receive=cb,close(){},google,gapi:{load(k,o){o.callback()}}},
  opener,google,location:{origin},URL,Blob,crypto:require('crypto'),fetch:async(url,options)=>{
   calls.push({url:String(url),options});
   const data=String(url).includes('about?')?{user:{emailAddress:'test@example.test'}}:String(url).includes('upload/')?{id:'uploadID'+calls.length,parents:['folderID']}:folder;
   return {ok:true,json:async()=>data,headers:{get:()=> 'https://www.googleapis.com/upload/drive/v3/files?upload_id=test'}};
  }};
 ctx.gapi=ctx.window.gapi;
 vm.runInNewContext(fs.readFileSync(__dirname+'/../docs/drive.js','utf8'),ctx);
 const data={app:'dayline-upload',lang:'en',client:'729499219020-test.apps.googleusercontent.com'};
 receive({origin:'https://another.test',source:opener,data});assert.equal(fields.connect.textContent,undefined);
 receive({origin,source:opener,data});fields.connect.onclick();
 assert.equal(oauth.scope,'https://www.googleapis.com/auth/drive.file');
 return {fields,folder,messages,calls,async connect(){oauth.callback({access_token:'test-only'});await new Promise(r=>setImmediate(r))}};
}
test('Drive picker selects the parent, upload returns image and audio to the editor without OAuth data',async()=>{
 const {fields,connect,calls,messages}=driveFixture();await connect();
 assert.equal(fields.send.hidden,true);await fields.pick.onclick();assert.equal(fields.send.hidden,false);
 fields.file.files=[Object.assign(new Blob(['a'],{type:'image/png'}),{name:'a.png'}),Object.assign(new Blob(['b'],{type:'audio/mpeg'}),{name:'b.mp3'})];
 fields.file.onchange();await fields.upload.onclick();
 const writes=calls.filter(x=>x.options.method==='POST');
 assert.equal(writes.length,2);
 for(const {options} of writes)assert.match(await options.body.text(),/"parents":\["folderID"\]/);
 assert.equal(messages[1].type,'uploaded');assert.equal(messages[1].audio,false);assert.equal(messages[2].audio,true);
 assert.equal(messages[2].folder,'folderID');assert.doesNotMatch(JSON.stringify(messages),/test-only|access_token/);
});
test('Drive rejects public, read-only and unverified folders even if permissions changed after selection',async()=>{
 const {fields,connect,folder,calls}=driveFixture();await connect();await fields.pick.onclick();
 fields.file.files=[Object.assign(new Blob(['a'],{type:'audio/mpeg'}),{name:'a.mp3'})];fields.file.onchange();
 folder.permissions.push({type:'anyone'});await fields.upload.onclick();assert.equal(fields.send.hidden,true);assert.match(fields.status.textContent,/private folder/);
 folder.permissions=[];await fields.pick.onclick();assert.equal(fields.send.hidden,true);
 folder.permissions=[{type:'user'}];folder.capabilities.canAddChildren=false;await fields.pick.onclick();assert.equal(fields.send.hidden,true);
 assert.ok(!calls.some(c=>c.options.method==='POST'));
});
test('Drive rejects oversize files and uses the selected parent for larger audio',async()=>{
 const {fields,connect,calls}=driveFixture();await connect();await fields.pick.onclick();
 const file={type:'audio/mpeg',size:26000000,name:'voice.mp3'};
 fields.file.files=[file];fields.file.onchange();assert.equal(fields.upload.disabled,true);
 file.size=7000000;fields.file.onchange();await fields.upload.onclick();
 const start=calls.find(c=>c.url.includes('uploadType=resumable'));
 assert.equal(JSON.parse(start.options.body).parents[0],'folderID');
 assert.equal(calls.at(-1).options.method,'PUT');
});
test('Uploaded files use inline previews, links stay on demand, and only metadata is saved',async()=>{
 const x=sandbox();x.action('demo');x.go('journal');x.setEmpty();
 const r={kind:'note',title:'Entry',day:date(),mood:'calm'};x.openForm(r);
 const f=x.form();f._files=[{name:'photo.jpg',url:'https://drive.google.com/file/d/photo1/view',audio:false,uploaded:true}];
 f._folder='folderID';f.elements=[];await f.onsubmit({preventDefault(){}});
 assert.match(x.get('drivePrefs').folder,/folders\/folderID/);
 assert.match(x.content(),/iframe data-drive loading="lazy"/);
 assert.doesNotMatch(JSON.stringify(x.all('note')),/blob:|data:image|access_token/);
});

function game(){
 const x=sandbox();x.action('demo');x.go('quests');x.setEmpty();x.action('language');return x;
}
function grant(n){return {kind:'quest',metric:'manual',id:'xp',begin:date(),target:1,repeat:true,pos:n,reward:1,title:'Study'}}
test('Wallet prices, duplicate prevention, insufficient balance, purchase and equipment survive XP reduction',()=>{
 const x=game();x.change(grant(1020),...visits(7));const h=()=>x.heroData();
 assert.equal(h().gold,510);assert.equal(x.itemPrice('weapon:3'),510);
 for(const id of ['weapon:1','weapon:4','weapon:03','weapon:3:4','bad:1'])x.action('buy',id);
 assert.equal(x.get('wallet'),undefined);
 x.action('buy','weapon:3');x.action('buy','weapon:3');assert.equal(h().gold,0);assert.equal(h().spent,510);
 x.action('artifact','weapon',{dataset:{index:3}});x.change(grant(0));
 assert.equal(x.loadout(h()).weapon,3);assert.equal(h().gold,0);
 x.change({...x.get('wallet'),bought:['weapon:3','weapon:3','invalid']});assert.equal(h().spent,510);
});
test('Day and week periods reset, keep prior XP, unlock a keepsake, and undo only this period',async()=>{
 for(const cadence of ['day','week']){
  const x=game(),key=x.periodKey(cadence),prev=shift(key,cadence==='week'?-7:-1);
  const old={id:'q',kind:'quest',metric:'manual',title:'Repeat',target:2,reward:35,repeat:true,cadence,begin:prev,posKey:prev,pos:2,relic:'18',log:[prev,prev,'bad']};
  x.change(old);const q=()=>x.heroData().personal[0];
  assert.equal(q().value,0);assert.equal(q().periodDone,false);assert.equal(q().count,1);assert.equal(x.heroData().collection[18].earned,true);
  x.action('questPlus','q');x.action('questPlus','q');x.action('questPlus','q');
  assert.equal(q().count,2);assert.equal(q().periodDone,true);assert.equal(x.heroData().xp,70);
  x.action('questMinus','q');assert.equal(q().value,1);assert.equal(q().count,1);
  await submitRow(x,x.get('q'),{cadence:'epic',project:'missing'});assert.equal(x.get('q').cadence,cadence);
  await submitRow(x,x.get('q'),{pos:2});assert.equal(q().count,2);
 }
});
test('Recurring quests cannot award progress for a future date or past deadline',async()=>{
 const x=game();
 const q={kind:'quest',metric:'manual',title:'Future',target:1,reward:5,begin:shift(date(),1),cadence:'day'};
 await submitRow(x,{kind:'quest'},{...q,pos:1});assert.equal(x.all('quest').length,0);
 x.change({...q,id:'q'});x.action('questPlus','q');assert.equal(x.heroData().xp,0);
 x.change({...q,id:'q',begin:shift(date(),-2),due:shift(date(),-1)});x.action('questPlus','q');assert.equal(x.heroData().xp,0);
});
test('Epics follow a real project stage and show only the share of project tasks completed',async()=>{
 const x=game(),p={id:'p',kind:'project',title:'Module',type:'course',stage:'draft'};
 const epic={title:'Epic',cadence:'epic',project:'p',reward:250};
 await submitRow(x,{kind:'quest'},epic);assert.equal(x.all('quest').length,0);
 x.change(p,...['a','b','due_p'].map(id=>({id,kind:'task',title:id,project:'p',status:id==='b'?'open':'done',completedDay:date()})));
 await submitRow(x,{kind:'quest'},epic);const q=x.all('quest')[0];
 assert.equal(x.questValue(q),0);assert.match(x.content(),/width:50%"><\/i><\/div><small>1 \/ 2 · Module/);
 for(const stage of ['complete','published','defended']){x.change({...p,stage});assert.equal(x.questValue(q),1);assert.equal(x.heroData().personal[0].count,1)}
 x.action('questPlus',q.id);assert.equal(x.get(q.id).pos,0);x.change(p);assert.equal(x.questValue(q),0);
});
test('Streak awards each threshold once per run and allows an empty current day',()=>{
 const x=game(),notes=Array.from({length:100},(_,i)=>({id:'day'+i,kind:'note',day:shift(date(),-i-1)}));
 x.change(...notes,...[102,103,104].map(i=>({id:'day'+i,kind:'note',day:shift(date(),-i)})));
 const s=x.chronicle().streak;assert.equal(s.current,100);assert.equal(s.best,100);
 assert.deepEqual([...s.hits],[2,1,1,1,1,1]);assert.equal(s.bonus,1550);
 x.change({id:'another',kind:'note',day:date()});assert.equal(x.chronicle().streak.bonus,s.bonus);
});
test('Talent ranks cost a point, obey school requirements, recalculate and reset without consuming base XP',()=>{
 const x=game();x.change(grant(6000),...visits(84),...Array.from({length:10},(_,i)=>({id:'t'+i,kind:'task',title:'Task',status:'done',completedDay:date()})));
 const base=x.heroData();x.action('talent','bookworm');assert.equal(x.get('talents'),undefined);
 for(let i=0;i<4;i++)x.action('talent','diligence');
 assert.equal(x.heroData().xp,base.xp+20);assert.equal(x.heroData().talents.spent,2);
 x.change({id:'vol',kind:'book',title:'Novel',status:'finished',finished:date()});
 const without=x.heroData().xp-20;
 x.action('talent','bookworm');
 x.action('talent','bookworm');assert.equal(x.heroData().talents.spent,3);
 x.action('talentReset');assert.equal(x.heroData().xp,without);
 assert.equal(x.heroData().talents.points,4);
});
test('Stats count past but not upcoming work events, sport timers and actual point gains',()=>{
 const x=game(),now=Date.now(),today=date(),week=E.monday(today);
 const log=(id,cat,day,n)=>({id,kind:'log',cat,start:at(day),end:at(day)+min*n});
 x.change(log('old','python',shift(week,-1),25),log('code','python',week,5),log('sport1','sport',shift(today,-1),5),
 ...[-2,1].map(i=>({id:'class'+i,kind:'event',title:'Class',work:true,start:now+i*min,end:now+(i+1)*min})));
 const stats=x.heroData().stats;assert.equal(stats.length,5);assert.equal(stats[3].points,3);
 assert.equal(stats[1].points,4);assert.equal(stats[0].last,week);assert.equal(stats[0].week,2);
 assert.equal(Object.keys(x.statGates).length,21);
 x.action('restore','mind');x.action('restore','mind');assert.equal(x.all('quest').length,1);
});
test('Personal appearance changes keep both sheets. Classic mode retains new progress and restores original rules',()=>{
 const x=game();x.stub.style={setProperty(){},removeProperty(){}};
 const pic={kind:'portrait',picture:'data:image/jpeg;base64,AAAA',count:15};
 x.change({...pic,id:'portrait'},{...pic,id:'silverPortrait'},grant(25),{kind:'quest',id:'d',title:'Routine',cadence:'day',target:1,pos:1,posKey:date(),log:[date()],metric:'manual',reward:20});
 x.change({kind:'wallet',id:'wallet',styles:['silver:0']});x.action('wearStyle','silver:0');assert.equal(x.activeSheet().id,'silverPortrait');
 x.action('sub','looks');assert.equal(x.content().match(/class="styleCell/g).length,15);
 x.action('classic');assert.equal(x.activeSheet().id,'portrait');assert.equal(x.heroData().xp,25);
 assert.doesNotMatch(x.content(),/data-id="talents"|Day streak/);
 x.action('classic');assert.equal(x.heroData().xp,45);assert.equal(x.activeSheet().id,'silverPortrait');
 x.action('wearStyle','dark:0');assert.equal(x.activeSheet().id,'portrait');assert.ok(x.get('silverPortrait'));
});
test('Backup restores wallet, ranks and routine logs without replacing existing entries or importing private sheets',async()=>{
 const x=game();x.change(grant(50));
 await x.loadBackup({text:async()=>JSON.stringify({app:'Dayline1',items:[grant(1000),{kind:'wallet',id:'wallet',bought:['weapon:3']},{kind:'talents',id:'talents',ranks:{diligence:1}},{kind:'portrait',id:'silverPortrait',picture:'fake'},{kind:'quest',id:'r',cadence:'week',target:1,reward:20,log:[E.monday(date())]}]})});
 assert.equal(x.get('xp').pos,50);assert.equal(x.get('silverPortrait'),undefined);
 assert.equal(x.heroData().spent,510);assert.equal(x.heroData().talents.spent,1);assert.equal(x.heroData().personal.find(q=>q.id==='r').count,1);
});

// Non-consecutive days with no streak XP allow independent tests of the two gates.
function visits(count){
 return Array.from({length:count},(_,i)=>{
  const d=shift(date(),-2*i-1),start=at(d,'12:00');
  return {id:'visit'+i,kind:'log',cat:'work',start,end:start+min};
 });
}
function bothSheets(x){
 x.stub.style={setProperty(){},removeProperty(){}};
 const pic={kind:'portrait',picture:'data:image/jpeg;base64,AAAA',count:15};
 x.change({...pic,id:'portrait'},{...pic,id:'silverPortrait'});
}
test('New levels need both distinct activity days and XP. Progress is carried forward across breaks',()=>{
 const x=game();x.change(grant(99999));assert.equal(x.heroData().level,1);
 x.change(...visits(6));assert.equal(x.heroData().level,1);
 x.change({...visits(1)[0],id:'duplicate'});assert.equal(x.heroData().chronicle.daysActive,6);
 x.change(...visits(7));assert.equal(x.heroData().level,2);
 x.change(grant(399));assert.equal(x.heroData().level,1);
 x.change(grant(400));assert.equal(x.heroData().level,2);
 x.change(...visits(14),grant(809));assert.equal(x.heroData().level,2);
 x.change(grant(810));assert.equal(x.heroData().level,3);
 assert.equal(x.journeyLevel(999999,365),53);
 assert.equal(x.journeyLevel(x.threshold(71),490),71);
 assert.equal(x.journeyLevel(x.threshold(73),503),72);
 assert.equal(x.journeyLevel(x.threshold(73),504),73);
 assert.doesNotMatch(x.content(),/NaN|Infinity|-\d+ XP/);
});
test('Talent points arrive only every third level, 27th at level 82',()=>{
 const x=game();x.change(grant(10000),...visits(20));x.action('talent','diligence');
 assert.equal(x.get('talents'),undefined);assert.equal(x.heroData().talents.points,0);
 x.change(...visits(21),{kind:'task',id:'one',status:'done',title:'Task',completedDay:date()});assert.equal(x.heroData().talents.points,1);
 x.action('talent','diligence');x.action('talent','diligence');assert.equal(x.heroData().talents.spent,1);
 x.change(...visits(42));assert.equal(x.heroData().talents.points,1);
 assert.equal(x.talentPoints(81),26);assert.equal(x.talentPoints(82),27);assert.equal(x.talentPoints(244),81);assert.equal(x.talentPoints(500),81);
});
test('Thirty distinct offers. No auto-equip, double charging, purchase ahead of level or free colour swap',()=>{
 const x=game();bothSheets(x);x.change(...visits(14),grant(810),{kind:'gear',id:'gear',silver:true,look15:1});
 const h=()=>x.heroData();
 assert.equal(h().style,'dark:0');assert.equal(h().gold,405);
 for(const id of ['dark:0','dark:1','silver:1','silver:15','silver:00'])x.action('buyStyle',id);
 assert.equal(x.get('wallet'),undefined);
 x.action('appearance','silver');x.action('previewHair','silver');x.action('wearStyle','silver:0');
 assert.equal(h().style,'dark:0');x.action('buyStyle','silver:0');x.action('buyStyle','silver:0');
 assert.equal(h().gold,55);assert.equal(h().style,'dark:0');x.action('wearStyle','silver:0');
 assert.equal(h().style,'silver:0');assert.equal(x.activeSheet().id,'silverPortrait');
 x.change(grant(x.threshold(6)),...visits(35));
 assert.equal(h().style,'silver:0');assert.equal(h().look,0);x.action('buyStyle','dark:1');
 assert.equal(h().spent,775);x.action('wearStyle','dark:1');assert.equal(h().look,1);
 x.action('wearStyle','silver:1');assert.equal(h().style,'dark:1');
 x.change(grant(0));assert.equal(h().gold,0);assert.equal(h().style,'dark:1');
 x.action('wearStyle','silver:0');assert.equal(h().style,'silver:0');
 x.change(grant(200000),...visits(504));
 for(const hair of ['dark','silver'])for(let i=0;i<15;i++)x.action('buyStyle',hair+':'+i);
 assert.equal(h().styles.size,30);assert.equal(h().spent,35700);
 x.action('wearStyle','silver:14');assert.equal(h().look,14);
});
test('Equipment and outfits use one wallet. Limited funds cannot be spent twice',()=>{
 const x=game();bothSheets(x);x.change(grant(810),...visits(14));x.action('buy','weapon:2');
 assert.equal(x.heroData().gold,165);x.action('buyStyle','silver:0');assert.equal(x.heroData().styles.size,1);
 x.change(grant(2000));x.action('buyStyle','silver:0');x.action('buy','weapon:3');
 assert.equal(x.heroData().spent,590);assert.equal(x.heroData().gold,410);
 assert.equal(x.heroData().styles.size,2);
});
test('Backup restores individual outfits and the selection even when the private sheets load later',async()=>{
 const x=game();
 await x.loadBackup({text:async()=>JSON.stringify({app:'Dayline1',items:[{kind:'wallet',id:'wallet',styles:['silver:0','silver:0','invalid']},{kind:'gear',id:'gear',style:'silver:0'}]})});
 assert.equal(x.heroData().styles.size,2);assert.equal(x.heroData().style,'dark:0');assert.equal(x.heroData().spent,350);
 bothSheets(x);assert.equal(x.heroData().style,'silver:0');
});

test('The bag only offers owned gear. Shop purchase is permanent, with no free equip, duplicates or forged keys',()=>{
 const x=game();x.change(grant(2000));x.action('sub','character');
 const owned=()=>[...x.content().split('class="owned">')[1].split('</div>')[0].matchAll(/data-id="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(owned(),['scene:0','scene:12']);
 assert.doesNotMatch(x.content(),/data-a="buy"|data-id="head:1"/);
 x.action('fit','head:1');x.action('keepFit');assert.equal(x.get('gear'),undefined);
 x.action('sub','gear');assert.match(x.content(),/data-a="buy" data-id="head:1"/);
 for(const key of ['head:01','__proto__:1','head:-1','head:1','head:1'])x.action('buy',key);
 assert.equal(x.heroData().spent,150);assert.equal(x.get('wallet').bought.length,1);
 x.action('sub','character');assert.ok(owned().includes('head:1'));
 x.action('fit','head:1');assert.match(x.content(),/Equipment preview/);assert.equal(x.get('gear'),undefined);
 x.action('cancelFit');assert.equal(x.get('gear'),undefined);
 x.action('fit','head:1');x.action('keepFit');x.change(grant(0));
 assert.equal(x.loadout(x.heroData()).head,1);assert.ok(owned().includes('head:1'));
});
test('Zoom works without a preview. Each equipped layer can be removed and re-equipped without changing XP or the portrait',()=>{
 const x=game();x.action('sub','character');x.action('zoomFit','ring');assert.match(x.content(),/zoom-ring/);
 x.action('zoomFit','');assert.doesNotMatch(x.content(),/zoom-ring/);
 const outfit={id:'gear',kind:'gear',head:0,shoulders:0,chest:0,arms:0,boots:0,charm:0,cape:0,belt:0,ring:0,weapon:0,friend:1};
 x.change(grant(5000),...visits(63),outfit);
 const xp=x.heroData().xp;
 for(const slot of ['head','shoulders','chest','arms','boots','charm','cape','belt','ring','weapon','friend']){
  const key=slot+':'+x.loadout(x.heroData())[slot],re=new RegExp('class="part layer-'+slot+' ');
  assert.match(x.content(),re);x.action('fit',key);assert.doesNotMatch(x.content(),re);
  x.action('keepFit');assert.equal(x.get('gear')[slot],-1);
  x.action('sub','journey');x.action('sub','character');assert.doesNotMatch(x.content(),re);
  x.action('fit',key);x.action('keepFit');assert.match(x.content(),re);
 }
 assert.equal(x.heroData().xp,xp);assert.equal(x.get('portrait'),undefined);
});
test('Saved sets restore gear only on confirmation and cannot restore an unowned item',()=>{
 const x=game();x.change(grant(5000),...visits(63),{id:'gear',kind:'gear',belt:0,ring:0});x.action('sub','character');const name='Library <night>';
 x.stub.value=name;x.action('saveSet');
 assert.match(x.content(),/Library &lt;night&gt;/);assert.equal(x.get('gear').sets.length,1);
 x.action('fit','belt:0');x.action('keepFit');
 x.action('loadSet',name);assert.equal(x.get('gear').belt,-1);
 x.action('keepFit');assert.equal(x.get('gear').belt,0);
 const old=x.get('gear');x.change({...old,sets:[{name,items:{...old.sets[0].items,ring:3}}]});
 x.action('loadSet',name);x.action('keepFit');assert.equal(x.get('gear').ring,0);
 x.action('cancelFit');x.action('dropSet',name);assert.equal(x.get('gear').sets.length,0);
});
test('All 91 items can be selected after earning their requirements. All twelve pendants have separate artwork',()=>{
 const x=game();x.action('sub','character');x.change(grant(200000),...visits(560),...journeys(300,130));
 assert.equal(x.inventoryList.length,91);assert.equal(new Set(x.inventoryList.map(v=>v.key)).size,91);
 assert.equal(new Set(x.inventoryList.filter(v=>v.slot==='charm').map(v=>v.art)).size,12);
 for(const o of x.inventoryList){
  if(x.isMount(o)){x.action('ride',o.key);assert.equal(x.activeMount(x.heroData()).j,o.j);continue}
  x.action('fit',o.key);assert.doesNotMatch(x.content(),/assets\/undefined|NaN%/);x.action('keepFit');
  if(x.get('gear')[o.slot]===-1){x.action('fit',o.key);x.action('keepFit')}
  assert.equal(x.loadout(x.heroData())[o.slot],o.j);
 }
});
test('Character upload is private, with no attempt to use the pose sheet as a fallback',()=>{
 const x=game();x.ctxLoc.protocol='https:';x.action('sub','character');
 assert.match(x.content(),/id="characterFile"/);assert.doesNotMatch(x.content(),/class="baseElf(?: fittedFeet)?"/);
 x.change({id:'characterPortrait',kind:'portrait',picture:'data:image/webp;base64,AAAA'});
 assert.match(x.content(),/class="baseElf(?: fittedFeet)?"/);assert.doesNotMatch(x.content(),/id="characterFile"/);
});

test('Fitting uses front rims and a single pair of boots for every material. Unequipping restores the original artwork.',()=>{
 const x=game();x.action('sub','character');
 const bought=[0,1,2,3].flatMap(i=>['boots:'+i,'belt:'+i]);
 for(const j of [0,1,2,3]){
  x.change({id:'wallet',kind:'wallet',bought},{id:'gear',kind:'gear',boots:j,belt:j,weapon:0});
  const rim=[1,2].includes(j)?'moonRim':'sunRim',html=x.content();
  assert.equal(html.split('class="part layer-boots '+rim+'"').length,3);
  assert.ok(html.includes('class="part layer-belt '+rim+'"'));
  assert.match(html,/class="baseElf fittedFeet"/);
  x.action('fit','boots:'+j);assert.doesNotMatch(x.content(),/layer-boots|fittedFeet/);
  assert.match(x.content(),/class="baseElf"/);x.action('cancelFit');
  assert.match(x.content(),/class="baseElf fittedFeet"/);
 }
});
test('Only the quill gets a connector. Grip and feather follow preview, cancel and removal together.',()=>{
 const x=game();x.action('sub','character');
 x.change(grant(1000),...visits(7));
 const check=visible=>{for(const key of ['heldQuill','quillGrip'])assert.equal(x.content().includes(key),visible)};
 check(false);x.action('fit','weapon:0');check(true);x.action('cancelFit');check(false);
 x.action('fit','weapon:0');x.action('keepFit');check(true);
 x.action('fit','weapon:0');x.action('keepFit');check(false);
});

test('Parallel travel, reading, audio and task timers stop independently and reject duplicates',()=>{
 const x=game();x.go('time');
 x.change({kind:'task',id:'testtask',title:'Write',status:'open'});
 for(const key of ['road','reading','listening','road','sleep'])x.action('run',key);
 assert.equal(x.all('timer').length,3);
 x.action('status','testtask');assert.equal(x.all('timer').length,4);
 x.go('today');
 for(const id of ['active_reading','active_listening','active_road','active'])assert.ok(x.content().includes('data-a="stop" data-id="'+id+'"'));
 x.action('stop','active_road');x.action('stop','active_road');
 assert.equal(x.all('log').length,1);assert.equal(x.get('testtask').status,'doing');
 x.action('done','testtask');assert.equal(x.get('testtask').status,'done');
 assert.equal(x.all('timer').length,2);
 x.action('archive','listening');assert.equal(x.all('timer').length,1);
 x.action('stop','active_reading');assert.equal(x.all('log').length,4);
});
test('Legacy active travel timer coexists with work and overlap counts once',()=>{
 const x=game(),start=Date.now()-60*min;
 x.change({kind:'timer',id:'active',cat:'road',start,title:'Trip'},{kind:'timer',id:'active_listening',cat:'listening',start,title:'Audio'});
 const rows=x.state().logs;
 assert.equal(duration(rows,start,start+60*min),60*min);
 const shares=x.allocate(rows,start,start+60*min);
 assert.equal(shares.get('road'),30*min);assert.equal(shares.get('listening'),30*min);
 x.action('run','work');x.action('stop','active');assert.equal(x.get('active_work').cat,'work');
 x.action('stop','active_work');assert.equal(x.all('timer')[0].cat,'listening');
});
test('Research has three independent paths tied to dissertation, paper stages and scientific sources',()=>{
 const x=game(),d=date();x.change(grant(6000),...visits(84),
  {kind:'project',id:'th',type:'thesis',stage:'draft',title:'Research'},
  {kind:'project',id:'pa',type:'paper',stage:'review',title:'Journal'},
  {kind:'task',id:'task1',project:'th',status:'open',title:'Chapter',steps:[{done:true,day:d,title:'Step'}]},
  {kind:'task',id:'task2',project:'pa',status:'done',completedDay:d,title:'Abstract'},
  {kind:'book',id:'src',title:'Methods',language:'English',status:'reading',percent:15,genre:'Linguistics'},
  {kind:'quote',id:'quote1',title:'Definition',book:'src'});
 const data=()=>x.heroData().talents.metrics;
 assert.equal(data().thesis,1);assert.equal(data().method,1);assert.equal(data().paper,2);assert.equal(data().submission,1);assert.equal(data().author,0);
 assert.equal(data().sources,1);assert.equal(data().academic,0);assert.equal(data().collector,1);
 x.action('sub','talents');x.action('inspectTalent','paper');assert.match(x.content(),/Paper tasks/);
 x.action('talent','submission');assert.equal(x.heroData().talents.spent,0);
 x.action('talent','paper');x.action('talent','submission');x.action('talent','author');
 assert.equal(x.heroData().talents.spent,2);
 x.change({...x.get('pa'),stage:'published'},{...x.get('src'),status:'finished',finished:d});
 assert.equal(data().author,1);assert.equal(data().academic,1);assert.equal(data().reader,1);
 x.action('talent','author');assert.equal(x.heroData().talents.spent,3);
 assert.equal(x.talentNodes.length,27);assert.equal(new Set(x.talentNodes.map(n=>n.key)).size,27);
 assert.ok(Object.values(data()).every(Number.isFinite));
 assert.ok(x.talentNodes.every(n=>Number.isFinite(data()[n.key])));
});
test('Polyglot covers study and programming. Languages alone do not count as technology',()=>{
 const x=game(),end=Date.now();
 x.change({kind:'category',id:'en',title:'English'},{kind:'category',id:'dev',title:'Swift',talentArea:'programming'},
 {kind:'log',id:'l1',start:end-90*min,end:end-30*min,cat:'en'},{kind:'log',id:'l2',start:end-45*min,end,cat:'dev'},
 {kind:'talents',id:'talents',ranks:{scholar:1,polyglot:2,bookworm:1,chronicler:1}});
 const t=x.heroData().talents;
 assert.equal(t.spent,5);assert.equal(t.metrics.coder,45);assert.equal(t.metrics.polyglot,90);
 assert.equal(t.metrics.linguist,60);assert.equal(t.metrics.algorithm>=1,true);
 assert.equal(x.questValue({metric:'python',begin:shift(date(),-1)}),45);
 assert.equal(x.questValue({metric:'languages',begin:shift(date(),-1)}),60);
 assert.ok(!x.talentNodes.some(n=>/French|EN or FR/.test(n.title)));
});
test('Language shelf, manual direction, shared foreign reading and safe book labels',()=>{
 const x=game();x.go('library');x.change(...['English','Русский','français'].map((language,i)=>({language,id:'b'+i,title:'<Fancy>'+i,kind:'book',genre:'Fantasy',direction:i===1?'science':'auto',finished:date(),status:'finished'})));
 assert.equal(x.direction({genre:'Научная фантастика'}),'fiction');
 assert.equal(x.direction({genre:'Scientific literature'}),'science');
 x.action('sub','shelf');const html=x.content();
 for(const color of ['#812c45','#154537','#295991'])assert.ok(html.includes(color));
 assert.doesNotMatch(html,/<Fancy>/);assert.equal(x.heroData().talents.metrics.reader,2);
 assert.equal(x.heroData().talents.metrics.fiction,2);assert.equal(x.heroData().talents.metrics.academic,1);
 x.action('filter','ru');assert.match(x.content(),/Fancy&gt;1/);assert.doesNotMatch(x.content(),/Fancy&gt;2/);
 assert.match(x.fields(x.get('b0')),/name="direction"/);
});
test('Daily drink meters respond to servings and removal. Latest weight has a luminous halo',()=>{
 const x=game(),d=date();x.go('health');x.action('filter','drinks');
 x.change(...['water','tea','coffee'].map((type,i)=>({kind:'drink',id:'drink'+i,type,ml:100,day:d})));
 assert.equal(x.dailyPowers(d).water,4);assert.equal(x.dailyPowers(d).energy,4);assert.equal(x.dailyPowers(shift(d,-1)).water,0);
 x.action('undoDrink','drink1');assert.equal(x.dailyPowers(d).energy,2);
 x.change({kind:'drink',id:'bulk',type:'water',ml:3000,day:d});
 assert.equal(x.dailyPowers(d).water,100);assert.match(x.content(),/Vitality/);
 x.change({kind:'weight',id:'last',kg:60,day:d});x.action('filter','weight');
 assert.match(x.content(),/class="starAura"/);assert.match(x.content(),/class="lastWeight"/);
});
test('Starting clothes are neutral. Unlocks do not auto-equip. Old free items do not bypass gates',()=>{
 const x=game();x.go('quests');x.action('sub','character');
 const empty=()=>{const v=x.loadout(x.heroData());for(const [k,j] of Object.entries(v))assert.equal(j,k==='scene'?12:-1)};
 empty();assert.match(x.content(),/walkingStick/);assert.doesNotMatch(x.content(),/part layer-|withGuardian/);
 x.change(...visits(7),grant(1000),{kind:'gear',id:'gear',head:0,arms:0,friend:0,weapon:12});empty();
 assert.equal(x.heroData().level,2);assert.equal(x.activeMount(x.heroData()),null);
 assert.ok(!x.owns(x.heroData(),'friend:0'));
 x.change({kind:'gear',id:'gear'},grant(200000),...visits(560));empty();
 x.action('sub','mounts');assert.match(x.content(),/Elven stables/);assert.equal(x.activeMount(x.heroData()),null);
});
test('Multiple removals and additions stay together until save, cancel discards, reset keeps purchases',()=>{
 const x=game();x.change({id:'gear',kind:'gear',head:0,belt:0,boots:0,scene:12},{id:'wallet',kind:'wallet',bought:['head:0','belt:0','boots:0','ring:0']});
 x.action('sub','character');const preview=()=>{x.action('fit','head:0');x.action('fit','belt:0');x.action('fit','ring:0')};
 preview();assert.doesNotMatch(x.content(),/layer-head|layer-belt/);assert.match(x.content(),/layer-ring/);assert.equal(x.get('gear').head,0);
 x.action('cancelFit');assert.match(x.content(),/layer-head/);assert.match(x.content(),/layer-belt/);
 preview();x.action('keepFit');x.action('sub','journey');x.action('sub','character');
 const v=x.loadout(x.heroData());assert.equal(v.head,-1);assert.equal(v.belt,-1);assert.equal(v.ring,0);assert.equal(v.boots,0);
 x.action('baseFit');x.action('keepFit');assert.doesNotMatch(x.content(),/part layer-/);assert.equal(x.heroData().bought.length,4);
});
test('Twelve mounts never enter the doll or bag. Six pets have their own artwork and leave hero size unchanged',()=>{
 const x=game();x.action('sub','mounts');assert.equal(x.content().match(/steedCard unowned/g).length,12);
 x.action('ride','friend:0');assert.equal(x.activeMount(x.heroData()),null);
 x.action('sub','gear');x.action('shopSlot','friend');assert.equal(x.content().match(/article class="unowned"/g).length,6);
 x.change(grant(200000),...visits(560),...journeys(50,150));x.action('sub','character');assert.doesNotMatch(x.content(),/creature steed/);
 for(const o of x.inventoryList.filter(o=>o.slot==='friend')){
  const h=x.drawElf({friend:o.j});
  assert.doesNotMatch(h,/guardian|withGuardian|creature steed/);
  assert.equal(h.includes('layer-friend'),x.isPet(o));
 }
 x.action('ride','friend:5');x.action('fit','friend:1');x.action('keepFit');
 assert.equal(x.activeMount(x.heroData()).j,5);assert.equal(x.get('gear').friend,1);
 x.action('fit','friend:5');x.action('keepFit');assert.equal(x.get('gear').friend,1);
});
test('Previous wallet prices and outfits survive mount split. Old mount sets leave the stable unchanged',()=>{
 const x=game();x.change({id:'wallet',kind:'wallet',bought:['friend:5','weapon:3']},
 {id:'gear',kind:'gear',friend:5,sets:[{name:'Old',items:{friend:5,weapon:3,scene:0}}]});
 assert.equal(x.heroData().spent,30*(x.artifactLevel(2,5)+x.artifactLevel(0,3)));
 x.action('sub','mounts');x.action('ride','friend:5');x.action('sub','character');
 x.action('loadSet','Old');x.action('keepFit');assert.equal(x.get('gear').weapon,3);assert.equal(x.get('gear').mount,5);
 assert.equal(x.loadout(x.heroData()).friend,-1);
});
test('Travel earns access without retroactive XP. Rides are bound at timer start and counted once per day',()=>{
 const x=game(),end=at(shift(date(),-1),'16:00'),hour=60*min;
 const past={kind:'log',id:'past',cat:'road',start:end-8*hour,end,title:'Travel'};
 x.change(past,...journeys(10,65));assert.equal(x.owns(x.heroData(),'friend:3'),true);assert.equal(x.heroData().travel.xp,0);
 x.action('ride','friend:3');x.action('run','road');assert.equal(x.get('active_road').ride,3);
 x.action('ride','friend:3');x.action('stop','active_road');assert.equal(x.all('log').at(-1).ride,3);
 x.change({id:'gear',kind:'gear',mount:3,mountSince:end-6*hour});
 const old={...past};x.tagTrip(old,past);assert.equal(old.ride,undefined);
 const trip={...past,start:end-hour,id:'trip'};x.tagTrip(trip,{});assert.equal(trip.ride,3);
 const xp=x.heroData().xp;x.change(trip,{...trip,id:'overlap'});assert.equal(x.heroData().xp,xp+4);
 x.change({...trip,start:end-5*hour});assert.equal(x.heroData().travel.xp,12);
 x.action('ride','friend:3');assert.equal(x.heroData().travel.xp,12);assert.equal(x.activeMount(x.heroData()),null);
 trip.cat='reading';x.tagTrip(trip,old);assert.equal(trip.ride,undefined);
});
test('A purchased dragon costs gold once and remains eligible independently of level',()=>{
 const x=game();x.change(grant(4000),...journeys(190,20));x.action('buy','friend:0');x.action('buy','friend:0');
 assert.equal(x.heroData().spent,1680);x.action('ride','friend:0');x.change(grant(0));
 assert.equal(x.activeMount(x.heroData()).j,0);assert.doesNotMatch(x.drawElf({friend:0}),/layer-friend/);
});
test('The reflected bow grip sits in the fist, with the string clear and the arm on top',()=>{
 const x=game();x.action('sub','character');
 x.change({id:'wallet',kind:'wallet',bought:['weapon:2','arms:0']});
 x.action('fit','weapon:2');x.action('fit','arms:0');x.action('keepFit');
 x.action('zoomFit','grip');
 const html=x.content();
 assert.match(html,/zoom-grip/);
 const match=html.match(/heldBow" style="left:([-\d.]+)%;top:([-\d.]+)%;width:([\d.]+)%;height:([\d.]+)%;transform:rotate\(([\d.]+)deg\) scaleX\(-1\)/);
 assert.ok(match);
 const [left,top,w,h,angle]=match.slice(1).map(Number);
 const sx=w*16/3/78,sy=h*8/112,cx=(left+w/2)*16/3,cy=(top+h/2)*8;
 assert.ok(Math.abs(sx-sy)<.001);assert.equal(angle,30);
 assert.ok(Math.abs(cx+14.75*sx-89.5)<1 && Math.abs(cy-10*sy-241)<1);
 assert.ok(cx-7*sx<65);
 assert.ok(html.indexOf('heldBow')<html.indexOf('class="baseElf')&&html.indexOf('class="baseElf')<html.indexOf('layer-arms'));
 x.action('zoomFit','');x.action('fit','weapon:2');x.action('keepFit');
 assert.match(x.content(),/walkingStick/);assert.doesNotMatch(x.content(),/heldBow/);
});
test('The book sits under the fingers and ring, alongside the bow. Treasury rewards unlock it independently',()=>{
 const x=game();x.action('sub','character');x.action('pickSlot','tome');
 assert.match(x.content(),/Reading days/);assert.match(x.content(),/Journal days/);
 x.action('fit','tome:0');x.action('keepFit');assert.equal(x.loadout(x.heroData()).tome,-1);
 x.change({id:'wallet',kind:'wallet',bought:['weapon:2','ring:0']},{...grant(1),relic:'6'});
 assert.equal(x.owns(x.heroData(),'tome:0'),true);assert.equal(x.loadout(x.heroData()).tome,-1);
 x.action('fit','weapon:2');x.action('fit','ring:0');x.action('fit','tome:0');x.action('keepFit');
 const html=x.content();assert.match(html,/heldBow/);assert.match(html,/bookCover gem6/);assert.match(html,/layer-tome spine0/);
 assert.ok(html.indexOf('class="baseElf')<html.indexOf('layer-tome')&&html.indexOf('layer-tome')<html.indexOf('overBook')&&html.indexOf('overBook')<html.indexOf('layer-ring'));
 x.stub.value='Archive';x.action('saveSet');x.action('fit','tome:0');x.action('keepFit');
 assert.equal(x.get('gear').weapon,2);assert.equal(x.get('gear').ring,0);assert.equal(x.get('gear').tome,-1);
 x.action('loadSet','Archive');x.action('keepFit');assert.equal(x.get('gear').tome,0);
 x.action('baseFit');x.action('keepFit');assert.doesNotMatch(x.content(),/overBook|heldBow/);
});
test('Buying an offhand volume does not grant a treasury achievement, old gear has no automatic book',()=>{
 const x=game();x.change(grant(1500),{kind:'gear',id:'gear',weapon:0});x.action('sub','character');
 x.action('buy','tome:1');x.action('buy','tome:1');assert.equal(x.heroData().spent,540);
 assert.equal(x.heroData().collection[18].earned,false);assert.equal(x.loadout(x.heroData()).tome,-1);
 x.action('fit','tome:1');x.action('keepFit');assert.equal(x.get('gear').tome,1);assert.match(x.content(),/bookCover gem18/);assert.match(x.content(),/layer-tome spine1/);
});

test('Research has separate timers for papers and theses without stopping a work task',()=>{
 const x=sandbox();x.action('demo');x.go('science');
 x.action('status','t0');x.action('status','t1');
 assert.equal(x.get('active_science').task,'t1');assert.equal(x.get('active').task,'t0');
 x.action('status','t2');assert.equal(x.get('t1').status,'open');assert.equal(x.get('active_science').task,'t2');
 x.action('done','t2');assert.ok(!x.get('active_science'));assert.equal(x.get('active').task,'t0');
 assert.equal(x.all('log').filter(l=>l.cat==='science').length,2);
 x.action('focusScience','');assert.equal(x.get('active_science').cat,'science');
 x.action('focusScience','active_science');assert.ok(!x.get('active_science'));
});
test('Old research sessions are classified on read, with a separate wheel, report and talent',()=>{
 const x=sandbox();x.action('demo');x.go('time');x.setEmpty();
 const d=shift(date(),-1),start=at(d,'10:00');
 x.change({kind:'project',id:'p',type:'paper',title:'Paper'},{kind:'task',id:'task1',project:'p',title:'Review',status:'open'},
 {kind:'log',id:'l',cat:'work',task:'task1',start,end:start+60*min},
 {kind:'log',id:'w',cat:'work',start:start+60*min,end:start+90*min});
 x.action('period','day');x.setAnchor(d);
 const r=x.timeReport();assert.equal(r.work,30*min);assert.equal(r.science,60*min);assert.equal(r.life,0);assert.equal(r.series[0].science,1);
 assert.equal(x.get('l').cat,'work');assert.equal(x.lifeDetails().science,60*min);assert.equal(x.heroData().talents.metrics.scholar,1);
 assert.equal(x.heroData().talents.metrics.workday,0);
 x.action('taskTime','task1');assert.match(x.form().innerHTML,/value="science" selected/);
});
test('Current pages give daily differences, never double count, and support undo',async()=>{
 const x=sandbox();x.action('demo');x.go('library');x.setEmpty();x.stub.files=[];
 const book='b',d=shift(date(),-1),log=(day,pageAt)=>submitRow(x,{kind:'progress',book},{day,positionMode:'pages',pageAt});
 x.change({kind:'book',id:book,title:'Novel',format:'paper',status:'planned',total:500,pos:0});
 await log(d,14);await log(date(),23);await log(date(),28);await log(date(),28);await log(date(),22);
 assert.equal(x.all('progress').length,3);x.action('period','day');x.setAnchor(d);
 assert.equal(x.readingReport().kpis[1][1],14);x.setAnchor(date());assert.equal(x.readingReport().kpis[1][1],14);
 await submitRow(x,{kind:'progress',book},{day:date(),positionMode:'percent',percent:10});
 assert.equal(x.get(book).pos,50);assert.equal(x.readingReport().kpis[1][1],36);
 await log(date(),60);assert.equal(x.readingReport().kpis[1][1],46);
 x.action('delete',x.all('progress').at(-1).id);assert.equal(x.get(book).pos,50);assert.equal(x.get(book).percent,10);
 await submitRow(x,x.get(book),{positionMode:'pages',title:'New title',pageAt:65,status:'reading',format:'paper',total:500});
 assert.equal(x.get(book).title,'New title');assert.equal(x.readingReport().kpis[1][1],51);
});
test('Audio totals and positions use separate hours and minutes, including completion',async()=>{
 const x=sandbox();x.action('demo');x.go('library');x.setEmpty();x.stub.files=[];
 await submitRow(x,{kind:'book'},{title:'Audio',format:'audio',status:'listening',lengthHours:10,lengthMinutes:20,positionMode:'minutes',positionHours:1,positionMinutes:55});
 const b=x.all('book')[0];assert.equal(b.total,620);assert.equal(b.pos,115);
 await submitRow(x,{kind:'progress',book:b.id},{day:date(),positionMode:'minutes',positionHours:2,positionMinutes:5});
 assert.equal(x.all('progress').at(-1).minutes,10);assert.equal(x.get(b.id).pos,125);
 assert.equal(x.readingReport().kpis[2][1],'2 ч 5 мин');
 await submitRow(x,x.get(b.id),{title:b.title,status:'heard',format:'audio',positionMode:'minutes',lengthHours:10,lengthMinutes:20});
 assert.equal(x.all('progress').at(-1).minutes,495);assert.equal(x.readingReport().bins.reduce((s,d)=>s+d.minutes,0),620);
 assert.ok(!('positionHours' in x.get(b.id)));assert.ok(!('lengthMinutes' in x.get(b.id)));
});
test('Switch between text and audio without crediting the same part twice',async()=>{
 const x=sandbox();x.action('demo');x.go('library');x.setEmpty();
 x.change({kind:'book',id:'mixed',title:'Test',status:'reading',format:'both',total:500,audioTotal:600,pos:50});
 const log=v=>submitRow(x,{kind:'progress',book:'mixed'},{day:date(),...v});
 await log({positionMode:'minutes',positionHours:1,positionMinutes:12});
 assert.equal(x.all('progress')[0].minutes,12);await log({positionMode:'pages',pageAt:80});
 assert.equal(x.all('progress')[1].pages,20);assert.equal(x.get('mixed').pos,80);
});
test('Day is a single local date across reports, health and the character',()=>{
 const x=sandbox();x.action('demo');x.action('period','day');x.setAnchor(date());
 assert.equal(x.timeReport().series.length,1);assert.equal(x.readingReport().bins.length,1);assert.equal(x.filmReport().bins.length,1);
 for(const p of ['library','cinema','time']){x.go(p);x.action('sub','stats');assert.match(x.content(),/data-a="period" data-id="day"/);assert.doesNotMatch(x.content(),/NaN|Infinity/)}
 x.go('health');x.action('fitSpan','day');x.action('filter','weight');assert.doesNotMatch(x.content(),/NaN|Infinity/);
 x.go('quests');x.action('sub','stats');x.action('statSpan','day');assert.doesNotMatch(x.content(),/NaN|Infinity/);
});
test('iCloud event can count as Research without modifying the calendar',()=>{
 const x=sandbox();x.action('demo');x.go('calendar');x.setEmpty();
 const end=Date.now()-min;
 x.change({id:'cal',kind:'icloud',events:[{kind:'apple',id:'writing',start:end-60*min,end,work:true,title:'Writing'}]});
 x.action('scienceEvent','writing');assert.equal(x.state().logs[0].cat,'science');assert.equal(x.get('cal').events[0].work,true);
 x.action('exception','writing');assert.equal(x.state().logs[0].cat,'work');
});
test('Unknown length preserves percent gains until the book length is supplied',async()=>{
 const x=sandbox();x.action('demo');x.go('library');x.setEmpty();x.stub.files=[];
 await submitRow(x,{kind:'book'},{title:'Novel',format:'paper',status:'reading',positionMode:'percent',percent:10});
 const b=x.all('book')[0];
 await submitRow(x,{kind:'progress',book:b.id},{day:date(),positionMode:'percent',percent:14.5});
 x.action('sub','stats');assert.match(x.content(),/14.5 п. п./);
 await submitRow(x,x.get(b.id),{title:'Novel',format:'paper',status:'reading',positionMode:'percent',total:500,percent:NaN});
 assert.equal(x.readingReport().kpis[1][1],73);assert.equal(x.all('progress').length,2);
});
test('Existing Articles category leaves Work without a database migration',async()=>{
 const x=sandbox();x.action('demo');x.go('time');x.setEmpty();
 const cat={kind:'category',id:'custom',title:'Articles',balanceGroup:'work',talentArea:'work'},end=Date.now()-min;
 x.change(cat,{kind:'log',id:'old',cat:'custom',start:end-60*min,end});
 x.action('period','all');assert.equal(x.timeReport().science,60*min);assert.equal(x.timeReport().work,0);
 assert.equal(x.lifeDetails().work,0);assert.equal(x.focusOf({cat:'custom'}),'science');assert.equal(x.get('custom').balanceGroup,'work');
 await submitRow(x,cat,{title:'Articles',balanceGroup:'science',talentArea:'science'});
 assert.equal(x.get('custom').balanceGroup,'science');assert.equal(x.heroData().talents.metrics.scholar,1);
});

test('Browse earlier report days, including month and year boundaries, without changing history',()=>{
 const x=sandbox();x.action('demo');x.go('library');x.setEmpty();
 const book='b',d='2024-02-29';
 x.change({id:book,kind:'book',status:'reading',format:'paper',title:'Book'},
  {id:'log1',kind:'progress',book,day:d,pages:15},{id:'log2',kind:'progress',book,day:'2024-03-01',pages:22},
  {id:'f',kind:'film',type:'film',title:'Film',status:'finished',finished:d,total:95});
 x.action('sub','stats');x.action('period','day');x.action('reportDate','2024-03-01');x.action('reportDate','prev');
 assert.equal(x.readingReport().first,d);assert.equal(x.readingReport().kpis[1][1],15);
 assert.match(x.content(),/value="2024-02-29"/);assert.match(x.content(),/Предыдущий день/);
 x.go('cinema');x.action('sub','stats');assert.equal(x.filmReport().done.length,1);
 x.action('reportDate','next');assert.equal(x.filmReport().done.length,0);assert.equal(x.readingReport().kpis[1][1],22);
 x.action('reportDate','2025-01-01');x.action('reportDate','prev');assert.equal(x.timeReport().first,'2024-12-31');
 x.action('reportDate','2025-02-29');assert.equal(x.readingReport().first,'2024-12-31');
 x.action('reportDate','today');x.action('reportDate','next');x.action('reportDate',shift(date(),1));assert.equal(x.readingReport().first,date());
 assert.match(x.content(),/data-id="next"[^>]+disabled/);assert.equal(x.all('progress').length,2);
});
test('Day clips the work log, research, report and balance at both local midnights',()=>{
 const x=sandbox();x.action('demo');x.go('time');x.setEmpty();
 const d='2025-01-03',start=at(d),end=at(shift(d,1));
 const log=(id,cat,a,b)=>({kind:'log',id,title:id,cat,start:a,end:b});
 x.change(log('old','work',start-120*min,start),log('late','work',start-30*min,start+25*min),
 log('research','science',end-45*min,end+75*min),log('tomorrow','work',end,end+55*min));
 x.action('range','day');x.action('reportDate',d);assert.match(x.content(),/00:00 – 00:25/);
 assert.match(x.content(),/23:15 – 24:00/);assert.doesNotMatch(x.content(),/>old<|>tomorrow</);
 x.go('work');assert.match(x.content(),/00:00 – 00:25/);assert.doesNotMatch(x.content(),/23:15 – 24:00/);
 x.go('science');assert.match(x.content(),/45 мин/);
 x.action('period','day');x.action('balanceSpan','day');assert.equal(x.timeReport().total,70*min);
 assert.equal(x.lifeDetails().work,25*min);assert.equal(x.lifeDetails().science,45*min);
 x.action('reportDate','next');assert.match(x.content(),/1 ч 15 мин/);
 // The work event overlaps the first 55 minutes. Only the remaining 20 are allocated to science.
 assert.equal(x.lifeDetails().work,55*min);assert.equal(x.lifeDetails().science,20*min);
 assert.equal(x.timeReport().total,75*min);
});
test('Day steps use the local day length at the clock change',()=>{
 const x=sandbox();x.action('demo');x.go('time');x.setEmpty();
 x.action('period','day');x.action('balanceSpan','day');
 for(const d of ['2025-03-30','2025-10-26']){
  const start=at(d),end=at(shift(d,1));
  x.change({id:'s',kind:'log',cat:'science',start:start-min,end:end+min});
  x.action('reportDate',shift(d,1));x.action('reportDate','prev');
  assert.equal(x.timeReport().total,end-start);assert.equal(x.lifeDetails().total,end-start);
 }
});
test('Attribute gains follow selected day, while health entry dates, XP and levels stay independent',()=>{
 const x=sandbox();x.action('demo');x.go('quests');x.setEmpty();
 const d=shift(date(),-1);
 x.change({kind:'note',id:'n',title:'Field notes',day:d},{kind:'weight',id:'w',kg:60,day:d});
 const before=x.heroData();
 x.action('sub','stats');x.action('statSpan','day');x.action('reportDate','prev');
 assert.equal(x.heroData().stats[2].day,4);assert.equal(x.heroData().xp,before.xp);assert.equal(x.heroData().level,before.level);
 x.go('health');x.action('filter','weight');x.action('fitSpan','day');
 assert.match(x.content(),new RegExp('value="'+date()+'"'));x.action('healthDate','prev');
 assert.match(x.content(),/60 кг/);x.action('healthDate','today');assert.doesNotMatch(x.content(),/60 кг/);
 x.action('period','day');assert.equal(x.timeReport().first,d);x.action('reportDate','today');assert.equal(x.heroData().stats[2].day,0);
});

function journeys(n,minutes){
 return Array.from({length:n},(_,i)=>{
  const start=at(shift(date(),-i*3-2),'10:00');
  return {id:'trip'+i,kind:'log',cat:'road',start,end:start+minutes*min};
 });
}
test('A week cannot unlock any mount by stats, wealth, level or hours alone',()=>{
 const x=game();
 const trips=Array.from({length:7},(_,i)=>{
  const start=at(shift(date(),-1-i),'05:00');
  return {id:'s'+i,kind:'log',cat:'road',start,end:start+15*60*min};
 });
 x.change(grant(200000),...visits(560),...trips);
 const hero=x.heroData();
 assert.equal(hero.travel.days,7);
 for(const o of x.inventoryList.filter(x.isMount)){
  assert.equal(x.owns(hero,o.key),false);
  x.action('buy',o.key);assert.equal(x.get('wallet'),undefined);
 }
 x.action('sub','mounts');assert.equal(x.content().match(/rareSteed/g).length,6);
});
test('Travel awards require both regularity and time, while purchases require regularity and gold',()=>{
 const x=game();x.change(grant(5000),...journeys(8,20));
 const t=x.heroData().travel;assert.equal(t.days,8);assert.ok(t.weeks>=3);
 assert.equal(x.owns(x.heroData(),'friend:3'),false);x.action('buy','friend:3');
 assert.equal(x.owns(x.heroData(),'friend:3'),true);x.action('buy','friend:7');
 assert.equal(x.owns(x.heroData(),'friend:7'),false);
 const a=game();a.change(...journeys(8,120));assert.ok(a.owns(a.heroData(),'friend:3'));
 assert.equal(a.heroData().spent,0);
 const b=game();b.change(...journeys(12,19));assert.equal(b.heroData().travel.days,0);
});
test('Older automatic awards survive without spending gold or giving future mounts the old rules',()=>{
 const x=game(),end=at(shift(date(),-1),'22:00');
 x.change({id:'ride1',kind:'log',cat:'road',start:end-21*60*min,end});
 const unlocked=x.previousMounts(x.heroData());assert.deepEqual([...unlocked],[3,7]);
 x.change({kind:'stableLegacy',id:'stableLegacy',unlocked});
 x.action('ride','friend:7');assert.equal(x.activeMount(x.heroData()).j,7);
 x.change(...visits(560),grant(200000));
 assert.equal(x.heroData().spent,0);assert.ok(x.owns(x.heroData(),'friend:3'));assert.ok(!x.owns(x.heroData(),'friend:5'));
});
test('Enter a forgotten research session with optional title, keep it separate from a running timer and reject duplicates',async()=>{
 const x=game();x.go('time');x.action('range','day');x.action('reportDate','2025-01-03');x.action('run','reading');
 x.action('manualTime','science');assert.match(x.form().innerHTML,/2025-01-03T11:00/);assert.match(x.form().innerHTML,/value="science" selected/);
 const values={cat:'science',start:'2025-01-03T23:45',end:'2025-01-04T00:15',title:''};
 await submitRow(x,{kind:'log',approximate:true},values);
 const r=x.all('log')[0];assert.equal(r.end-r.start,30*min);assert.ok(r.approximate);assert.equal(r.title,'Research');
 assert.ok(x.get('active_reading'));x.action('period','day');assert.equal(x.timeReport().science,15*min);
 await submitRow(x,{kind:'log'},values);await submitRow(x,{kind:'log'},{...values,end:values.start});assert.equal(x.all('log').length,1);
});
test('Portfolio includes complete calendar years or selected records, filters by completion year and restores from backup',async()=>{
 const x=game();x.go('portfolio');const P=require('../docs/portfolio.js'),year=+date().slice(0,4);
 await submitRow(x,{kind:'publication'},{title:'A study',authors:'A. Smith',year:year-2,publicationType:'article',venue:'Journal'});
 await submitRow(x,{kind:'training'},{title:'Course',provider:'University',started:(year-1)+'-12-01',completed:year+'-01-12',hours:72});
 await submitRow(x,{kind:'training'},{title:'Invalid',started:'2025-03-10',completed:'2025-03-01'});
 assert.equal(x.all('training').length,1);const old={kind:'publication',id:'old',title:'Earlier paper',year:year-3,publicationType:'article'};
 x.change(old);x.action('portfolioSpan','three');assert.equal(x.portfolioRows().list.length,2);
 x.action('portfolioSpan','year');assert.equal(x.portfolioRows().list.length,1);
 x.action('pickVisible');x.portfolioSelection.add('old');x.action('portfolioSpan','selected');
 assert.equal(x.portfolioRows().list.length,2);assert.doesNotMatch(x.content(),/A study/);
 const data=x.portfolioRows().data;assert.equal(P.filter(data,{kind:'training',query:'university'}).length,1);
 x.setEmpty();await x.loadBackup({text:async()=>JSON.stringify({app:'Dayline1',items:data})});
 assert.equal(x.portfolioRows().data.length,3);
});
test('DOCX is a local Word archive with escaped text, dates, hours and no private notes',async()=>{
 const P=require('../docs/portfolio.js');
 const rows=[{kind:'publication',title:'Research & <teaching>',authors:'Иванова А.',year:2025,publicationType:'article',notes:'PRIVATE',doi:'10.0/example'},
  {kind:'training',title:'Курс',completed:'2026-04-15',hours:72,provider:'Университет',certificate:'ABC'}];
 const doc=P.docx(rows,{name:'Автор',period:'2024 – 2026'}),bytes=Buffer.from(await doc.arrayBuffer());
 assert.equal(bytes.readUInt32LE(0),0x04034b50);assert.equal(bytes.readUInt32LE(bytes.length-22),0x06054b50);
 const s=bytes.toString();for(const t of ['word/document.xml','Research &amp; &lt;teaching&gt;','Иванова А.','15.04.2026','72 ч','ABC'])assert.ok(s.includes(t),t);
 assert.doesNotMatch(s,/PRIVATE|undefined|NaN/);
 assert.throws(()=>P.docx([]));assert.ok(P.validate({...rows[1],completed:'2025-02-29'}));
});
test('The previous stable is carried forward once after confirmed sync, never from an offline snapshot',async()=>{
 const x=sandbox(),end=at(shift(date(),-1),'22:00');
 const data=[{id:'ride1',kind:'log',cat:'road',start:end-21*60*min,end}];
 x.ctxLoc.hash='#quests';x.ctxLoc.search='?view=mounts';
 x.receive(data,'offline');assert.equal(x.stub.saved,undefined);
 x.receive(null,'saved');await new Promise(resolve=>setImmediate(resolve));
 const grant=x.stub.saved[0][0];
 assert.equal(grant.id,'stableLegacy');assert.deepEqual([...grant.unlocked],[3,7]);
 x.receive([...data,grant],'saving',[grant.id]);x.receive(null,'saved');
 assert.equal(x.stub.saved.length,1);assert.match(x.content(),/2\/12/);
});


test('Space and fantasy retain XP, gold and separate equipment across every tab',()=>{
 const x=sandbox();x.action('demo');x.go('quests');
 const before=x.heroData();
 x.action('world');assert.match(x.content(),/Карта экспедиции/);
 for(const tab of ['character','mounts','gear','looks','relics','talents','skills','stats','journey']){
  x.action('sub',tab);assert.match(x.content(),/Снаряжение/);
  if(tab==='mounts'){assert.equal((x.content().match(/steedCard unowned/g)||[]).length,12)}
 }
 x.action('wearSpace','bot-0');assert.equal(x.get('gear').space_bot,-1);
 x.action('wearSpace','ship-0');assert.equal(x.get('gear').space_ship,undefined);
 x.action('world');assert.equal(x.heroData().xp,before.xp);assert.equal(x.heroData().gold,before.gold);
 assert.doesNotMatch(x.content(),/Звёздный путь/);
 x.action('world');assert.equal(x.get('gear').space_bot,-1);
 x.action('language');assert.match(x.content(),/Star journey/);
 for(const k of Object.keys(x.nav))x.go(k);
});
test('Space purchases share one wallet, ignore duplicates and preserve the elf loadout',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();
 x.change({id:'gear',kind:'gear',mount:7,style:'old'},...Array.from({length:220},(_,i)=>({id:'task'+i,kind:'task',title:'a',status:'done',completedDay:shift(date(),-i%35)})));
 x.action('world');const h=x.heroData();assert.ok(h.level>=5);
 x.action('purchaseSpace','suit-1');x.action('purchaseSpace','suit-1');
 assert.equal(x.heroData().gold,h.gold-150);
 x.action('wearSpace','suit-1');assert.equal(x.get('gear').space_suit,1);
 x.action('world');assert.equal(x.get('gear').mount,7);assert.equal(x.get('gear').style,'old');
 assert.equal(x.heroData().gold,h.gold-150);
});
test('Space flight is stamped only on new trips and does not multiply XP across worlds',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();x.action('world');
 x.change({id:'wallet',kind:'wallet',spaceItems:['ship-0']});
 x.action('wearSpace','ship-0');
 const t=x.get('gear').flightSince;
 const trip={cat:'road',start:t+1};x.tagTrip(trip,{});
 assert.equal(trip.flight,true);assert.equal(trip.ride,3);
 const old={cat:'road',start:t-60000};x.tagTrip(old,{});assert.equal(old.ride,undefined);
 x.action('world');const other={cat:'road',start:t+2};x.tagTrip(other,{});assert.equal(other.ride,undefined);
});

test('Space reuses the full character, equipment, talents and finds screens',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();x.go('quests');x.action('world');
 const count=re=>(x.content().match(re)||[]).length;
 x.action('sub','character');assert.equal(count(/data-a="pickSlot" data-id="(head|shoulders|chest|arms|boots|belt|ring|weapon|charm|cape)"/g),10);
 for(const cl of ['fittingRoom','progressPanel','schools','numbersGear','favorites','pilotDoll','owned','zoomKeys'])assert.ok(x.content().includes(cl),cl);
 x.action('sub','talents');assert.equal(count(/data-a="inspectTalent"/g),27);
 x.action('sub','relics');assert.equal(count(/data-a="talisman"/g),50);
 x.action('sub','looks');assert.equal(count(/class="crewSample"/g),15);
 x.action('previewHair','silver');assert.equal(count(/braid-hd[.]png/g),15);
 x.action('sub','gear');
 for(const slot of new Set(x.inventoryList.map(o=>o.slot))){
  x.action('shopSlot',slot);
  const items=x.inventoryList.filter(o=>o.slot===slot&&!x.isMount(o));
  assert.equal(count(/<article class="(unowned|acquired)"/g),items.length,slot);
 }
});
test('Orbital fitting, bonuses, presets and shopping are isolated from fantasy',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();x.go('quests');
 x.change({id:'gear',kind:'gear',head:2,sets:[{name:'Wood',items:{head:2}}],space_bot:1},{id:'wallet',kind:'wallet',spaceItems:['bot-1','suit-1'],bought:['head:2']},
 ...Array.from({length:260},(_,i)=>({id:'mission'+i,kind:'task',title:'a',status:'done',completedDay:date()})));
 x.action('world');const before=x.heroData();
 assert.equal(x.loadout(before).friend,2);assert.equal(x.loadout(before).head,-1);
 assert.ok(before.gold>=x.itemPrice('head:0'));x.action('buy','head:0');x.action('buy','head:0');assert.equal(x.heroData().gold,before.gold-x.itemPrice('head:0'));
 x.action('fit','head:0');assert.match(x.content(),/orbital-head/);x.action('keepFit');
 x.stub.value='Flight';x.action('saveSet');assert.equal(x.get('gear').orbital.sets[0].name,'Flight');
 x.action('fit','head:0');x.action('fit','friend:2');x.action('keepFit');
 assert.equal(x.loadout(x.heroData()).friend,-1);assert.equal(x.loadout(x.heroData()).head,-1);
 x.action('loadSet','Flight');x.action('keepFit');assert.equal(x.loadout(x.heroData()).head,0);
 x.action('world');assert.equal(x.loadout(x.heroData()).head,2);assert.equal(x.get('gear').sets[0].name,'Wood');
});

test('Each of the 30 flight uniforms supports all ten wearable layers plus companion and tablet',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();x.go('quests');x.action('world');
 const rig={head:1,charm:0,shoulders:2,chest:0,arms:0,boots:2,belt:3,cape:0,weapon:12,ring:2,tome:1,friend:11,scene:7};
 const items=Object.entries(rig).map(([k,j])=>k+':'+j);
 x.change({id:'gear',kind:'gear',orbital:rig},{id:'wallet',kind:'wallet',orbital:items,spaceItems:Array.from({length:29},(_,i)=>'suit-'+(i+1))});
 x.action('sub','character');
 for(let i=0;i<30;i++){
  x.action('wearSpace','suit-'+i);
  assert.equal((x.content().match(/class="orbLayer /g)||[]).length,15);
  assert.equal(x.content().includes('braid-hd.png'),i>=15);
  assert.match(x.content(),/viewBox="0 0 1024 1536"/);
  assert.match(x.content(),/flight-kit.png/);
  assert.doesNotMatch(x.content(),/space\/(crew|silver)[.]png/);
 }
});

test('Space scenery covers navigation, nested tabs and all deck choices without leaking to Fantasy',()=>{
 const x=sandbox();x.action('demo');x.action('world');
 const css=fs.readFileSync(__dirname+'/../docs/style.css','utf8');
 const file=name=>__dirname+'/../docs/assets/space/scenery/'+name+'.jpg';
 const seen=new Set();
 function check(name){
  assert.equal(x.stub.documentElement.dataset.scenery,name);
  assert.ok(css.includes('data-scenery="'+name+'"'),name);
  assert.ok(fs.statSync(file(name)).size>5000,name);
  assert.match(x.content(),/class="(hero |chapter|season")/);
  seen.add(name);
 }
 for(const k of Object.keys(x.nav)){
  x.go(k);check(({today:'dawn',quests:'journey'})[k]||k);
 }
 for(const [page,tabs,action='sub'] of [
  ['tasks',['projects','plans']],['library',['shelf','quotes','stats']],['cinema',['stats']],
  ['health',['step','drinks','weight','archive'],'filter'],['time',['stats','balance']],
  ['calendar',['month'],'view'],['quests',['gear','mounts','talents','looks','stats','skills','relics']]
 ]){
  x.go(page);
  for(const key of tabs){
   x.action(action,key);
   const report={library:'reading-stats',cinema:'film-stats',time:'time-stats'};
   check(key==='stats'&&report[page]||key);
  }
 }
 assert.equal(seen.size,34);
 for(const name of ['login','night'])assert.ok(css.includes('scenery/'+name+'.jpg')&&fs.existsSync(file(name)));
 x.action('sub','character');assert.match(x.content(),/scenery\/deck12\.jpg/);
 assert.doesNotMatch(x.content(),/class="chapter/);
 x.action('sub','gear');x.action('shopSlot','scene');
 for(let i=0;i<13;i++)assert.ok(x.content().includes('scenery/deck'+i+'.jpg')&&fs.existsSync(file('deck'+i)));
 x.action('world');x.go('library');assert.equal(x.stub.documentElement.dataset.scenery,'');
 assert.doesNotMatch(x.content(),/class="chapter|space\/scenery/);
});

test('Space fitting previews each layer independently and preserves the saved loadout until Apply',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();x.go('quests');x.action('world');
 const rig={head:1,charm:0,shoulders:2,chest:0,arms:0,boots:2,belt:3,cape:0,weapon:0,ring:2,tome:1};
 const items=Object.entries(rig).map(([k,j])=>k+':'+j);
 x.change({id:'gear',kind:'gear',orbital:rig},{id:'wallet',kind:'wallet',orbital:items});
 x.action('sub','character');
 const worn=k=>x.content().includes('orbital-'+k+'"');
 for(const [slot,j] of Object.entries(rig)){
  assert.ok(worn(slot),slot);
  x.action('fit',slot+':'+j);
  assert.equal(worn(slot),false,slot);
  assert.equal(x.get('gear').orbital[slot],j);
  for(const other of Object.keys(rig))if(other!==slot)assert.ok(worn(other),other);
  x.action('cancelFit');assert.ok(worn(slot));
 }
 x.action('fit','boots:2');x.action('fit','head:1');x.action('keepFit');
 assert.equal(x.get('gear').orbital.boots,-1);assert.equal(x.get('gear').orbital.head,-1);
 assert.ok(worn('chest'));assert.ok(worn('belt'));
 for(const focus of ['head','grip','boots','ring']){
  x.action('zoomFit',focus);assert.ok(x.content().includes('pilotDoll zoom-'+focus+'"'));x.action('zoomFit');
 }
 x.action('world');assert.doesNotMatch(x.content(),/pilotArt|flight-kit|orbLayer/);
});
test('Space art uses a transparent HD grid, valid masks and tool handles behind the fingers',()=>{
 const dir=__dirname+'/../docs/assets/space/';
 for(const file of ['pilot-hd','braid-hd','jacket','coat','eva','flight-kit','arm-rest','arm-driver','arm-scan']){
  const b=fs.readFileSync(dir+file+'.png');
  assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20),b[25]],[1024,1536,6]);
 }
 const x=sandbox();x.action('demo');x.setEmpty();x.go('quests');x.action('world');
 x.change({id:'wallet',kind:'wallet',orbital:Array.from({length:14},(_,n)=>'weapon:'+n)});
 x.action('sub','character');
 for(let i=0;i<14;i++){
  x.action('fit','weapon:'+i);
  const html=x.content(),svg=html.match(/<svg class="pilotArt".*?<\/svg>/s)[0];
  assert.ok(svg.includes('arm-'+([1,6,9,11].includes(i)?'driver':'scan')+'.png'));
  assert.ok(svg.includes('orbital-weapon')&&svg.indexOf('orbital-weapon')<svg.indexOf('pilot-hd.png'));
  assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
  for(const [,id] of svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(svg.includes('id="'+id+'"'));
  x.action('cancelFit');
 }
});
test('Journey shows the saved space outfit and hand pose, never an unfinished fitting',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();x.go('quests');x.action('world');
 x.change({id:'gear',kind:'gear',orbital:{head:1,arms:0,weapon:1,boots:2}},
  {id:'wallet',kind:'wallet',orbital:['arms:0','head:1','weapon:1','boots:2','weapon:2']});
 const art=()=>x.content().match(/<svg class="pilotArt".*?<\/svg>/s)[0].replace(/flight\d+-/g,'flight-');
 x.action('sub','character');
 const saved=art();
 for(const slot of ['head','arms','weapon','boots'])assert.ok(saved.includes('orbital-'+slot));
 assert.match(saved,/arm-driver\.png/);
 x.action('fit','weapon:2');const scan=art();assert.match(scan,/arm-scan\.png/);
 x.action('sub','journey');assert.equal(art(),saved);
 x.action('sub','character');x.action('fit','weapon:2');x.action('keepFit');
 x.action('sub','journey');assert.equal(art(),scan);
 x.action('sub','character');x.action('fit','weapon:2');x.action('keepFit');
 x.action('sub','journey');assert.match(art(),/arm-rest\.png/);
 assert.doesNotMatch(art(),/orbital-weapon/);assert.match(art(),/orbital-arms/);
});
test('Each talent and school keeps one distinct illustration across worlds and locales',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();x.go('quests');
 const keys='scholar thesis method paper submission author sources academic collector polyglot linguist reader coder algorithm engineer bookworm fiction chronicler workday mentor designer diligence questor rhythm vigor persist rested mind word order'.split(' ');
 const art=fs.readFileSync(__dirname+'/../docs/assets/talent-art.jpg');
 assert.equal(art.readUInt16BE(0),0xffd8);
 function verify(html,expected){
  const tags=html.match(/<i class="piece"[^>]+>/g)||[];
  assert.equal(tags.length,expected);
  const cells=new Set(),ids=[];
  for(const tag of tags){
   const key=tag.match(/data-talent-icon="(\w+)"/)?.[1],n=keys.indexOf(key);
   assert.ok(n>=0,tag);
   assert.match(tag,/--aspect:1;background-image:url\(assets\/talent-art\.jpg\);background-size:600% 500%/);
   const pos=tag.match(/background-position:([\d.]+% [\d.]+%)/)?.[1];
   assert.equal(pos,n%6*20+'% '+Math.floor(n/6)*25+'%',key);
   cells.add(pos);ids.push(key);
  }
  assert.equal(cells.size,expected);
  return ids;
 }
 for(const world of ['fantasy','space','london']){
  x.action('world',world);
  for(let lang=0;lang<2;lang++){
   x.action('sub','character');
   assert.deepEqual(verify(x.content().match(/<div class="schools">.*?<\/div>/s)[0],3),keys.slice(-3));
   x.action('sub','talents');
   const tree=x.content().split('<div class="branches">')[1];
   verify(tree,30);
   const nodes=[...tree.matchAll(/data-a="inspectTalent" data-id="(\w+)"[^>]*>\s*<span class="runeArt">(.*?)<b>/g)];
   assert.equal(nodes.length,27);
   for(const [,key,icon] of nodes)assert.deepEqual(verify(icon,1),[key]);
   x.action('language');
  }
 }
});
test('All four London cameras hang from a separate grip, with only the camera in the shop',()=>{
 const L=require('node:vm').runInNewContext(fs.readFileSync(__dirname+'/../docs/london.js','utf8')+';London;');
 for(const j of [2,5,8,11]){
  for(const chest of [-1,0]){
   const doll=L.doll(0,{weapon:j,chest});
   assert.equal((doll.match(/camera\.jpg\?v=2/g)||[]).length,3);
   assert.match(doll,/mask="url\(#ld\d+_wrist\)"/);
   assert.equal(doll.includes('coat.jpg'),chest===0);
  }
  const shop=L.icon({slot:'weapon',j});
  assert.equal((shop.match(/camera\.jpg/g)||[]).length,1);
  assert.doesNotMatch(shop,/wrist|cutout/);
 }
 for(const weapon of [-1,0,1])assert.doesNotMatch(L.doll(0,{weapon}),/camera\.jpg|wrist/);
});
test('Film shelves group statuses, keep plans separate and combine type, genre and duration',()=>{
 const x=sandbox();x.action('demo');x.go('cinema');x.setEmpty();
 const film={kind:'film',type:'film',status:'planned',pos:0,genre:'Драма;  Фэнтези # драма'};
 x.change({...film,id:'long',title:'Long',total:121},{...film,id:'short',title:'Short',total:77},
  {...film,id:'tv',title:'Episodes',type:'series',episodeMinutes:43,total:8,genre:'драма'},
  {...film,id:'other',title:'Different',genre:'Комедия'},{...film,id:'u',title:'Unknown'},
  {...film,id:'a',title:'Active',status:'watching'},{...film,id:'b',title:'Done',status:'finished'},
  {...film,id:'c',title:'Paused',status:'paused',pos:15,began:'2026-03-01'});
 x.action('sub','shelf');
 for(const s of ['watching','finished','paused'])assert.match(x.content(),new RegExp('data-shelf="'+s+'"'));
 assert.doesNotMatch(x.content(),/data-shelf="planned"|>Long</);
 x.action('startFilm','c');assert.equal(x.get('c').pos,15);assert.equal(x.get('c').began,'2026-03-01');
 x.action('sub','watchlist');x.action('filmGenre','драма');x.action('filmOrder','short');
 const titles=()=>Array.from(x.content().matchAll(/<strong>([^<]+)<\/strong>/g),m=>m[1]);
 assert.deepEqual(titles(),['Episodes','Short','Long','Unknown']);
 assert.match(x.content(),/8 × 43 мин/);assert.doesNotMatch(x.content(),/data-shelf="watching"/);
 x.action('filter','film');assert.deepEqual(titles(),['Short','Long','Unknown']);
 x.action('filmGenre','комедия');assert.deepEqual(titles(),['Different']);
 x.action('clearFilms');assert.equal(titles().length,5);
 x.action('startFilm','long');assert.equal(x.get('long').status,'watching');assert.equal(x.get('long').began,date());
 assert.equal(x.get('long').pos,0);assert.equal(x.all('progress').length,0);assert.doesNotMatch(x.content(),/>Long</);
 x.action('sub','shelf');assert.match(x.content(),/>Long</);
 x.action('finishFilm','long');assert.equal(x.get('long').status,'watching');assert.match(x.form().innerHTML,/value="finished" selected/);
 x.action('language');x.action('world');x.action('sub','watchlist');assert.match(x.content(),/Start watching/);
 x.go('library');x.action('sub','shelf');assert.doesNotMatch(x.content(),/filmGenre|filmCase/);
});
test('Film genre picker preserves custom labels, escapes text and counts a genre once per title',async()=>{
 const x=sandbox();x.action('demo');x.go('cinema');x.setEmpty();x.stub.files=[];
 const f={kind:'film',type:'film',title:'One',id:'f',genre:'Драма, <noir>',status:'finished',finished:date(),total:90};
 x.change(f,{...f,id:'two',title:'Two',genre:'драма'});
 const html=x.fields(f);assert.match(html,/data-id="Драма" aria-pressed="true"/);assert.match(html,/&lt;noir&gt;/);assert.doesNotMatch(html,/<noir>/);
 const field={value:f.genre,form:{querySelectorAll:()=>[]}},el={form:{elements:{namedItem:()=>field}}};
 x.action('toggleGenre','драма',el);assert.equal(field.value,'<noir>');
 x.action('toggleGenre','Драма',el);assert.equal(field.value,'<noir>, Драма');
 await submitRow(x,f,{genre:field.value+'; драма # Новый жанр'});
 assert.equal(x.get('f').genre,'<noir>, Драма, Новый жанр');assert.equal(x.filmReport().genre[0][1],2);
 x.action('filmGenre','новый жанр');assert.match(x.content(),/>One</);assert.doesNotMatch(x.content(),/>Two</);
 x.action('sub','shelf');assert.equal(x.content().match(/class="filmCase"/g).length,2);assert.doesNotMatch(x.content(),/<noir>/);
});

test('London offers all screens and equipment in both languages and keeps new characters in starter clothes',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();x.go('quests');x.action('world','london');
 const count=re=>(x.content().match(re)||[]).length;
 assert.match(x.content(),/Дело о ласточке/);
 assert.equal(x.loadout(x.heroData()).chest,-1);
 assert.equal(x.loadout(x.heroData()).scene,12);
 for(const language of ['ru','en']){
  for(const key of Object.keys(x.nav))x.go(key);
  x.go('quests');
  for(const tab of ['journey','character','skills','mounts','gear','stats','talents','looks','relics']){
   x.action('sub',tab);
   assert.equal(x.stub.documentElement.dataset.scenery,tab);
   assert.doesNotMatch(x.content(),/NaN|undefined|DRAFT|pilotDoll|elfFile|assets\/space\//);
   if(tab==='journey')assert.equal(count(/<li class="(solved|current|)">/g),12);
   if(tab==='relics')assert.equal(count(/data-a="talisman"/g),50);
   if(tab==='looks')assert.equal(count(/class="ldSample"/g),30);
   if(tab==='mounts')assert.equal(count(/class="steedCard/g),12);
   if(tab==='talents')assert.equal(count(/data-a="inspectTalent"/g),27);
   if(tab==='gear'){
    let n=0;
    for(const slot of new Set(x.inventoryList.map(o=>o.slot))){
     x.action('shopSlot',slot);
     const items=count(/<article class="(unowned|acquired)"/g);n+=items;
     if(slot==='friend')assert.equal(items,6);
    }
    assert.equal(n,79);
   }
  }
  x.action('theme');x.action('language');
 }
});
test('London fitting, purchases and saves are isolated while XP and spending stay shared',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();
 x.change({id:'gear',kind:'gear',head:2,sets:[{name:'Wood',items:{head:2}}],orbital:{arms:2}},...Array.from({length:220},(_,i)=>({id:'task'+i,kind:'task',title:'a',status:'done',completedDay:shift(date(),-i%35)})));
 const before=x.heroData();x.go('quests');x.action('world','london');
 assert.equal(x.heroData().xp,before.xp);
 for(const k of ['chest:0','shoulders:0','weapon:0','tome:0','friend:1']){
  if(!x.owns(x.heroData(),k))x.action('buy',k);
  x.action('fit',k);
 }
 assert.equal(x.loadout(x.heroData()).chest,-1);
 x.action('keepFit');
 assert.equal(x.loadout(x.heroData()).chest,0);
 x.action('fit','chest:0');x.action('fit','shoulders:0');x.action('cancelFit');
 assert.equal(x.loadout(x.heroData()).shoulders,0);
 x.action('fit','chest:0');x.action('fit','shoulders:0');x.action('keepFit');
 for(const k of ['chest','shoulders'])assert.equal(x.loadout(x.heroData())[k],-1);
 const gold=x.heroData().gold;
 x.action('londonLook','look-1');x.action('londonLook','look-1');
 assert.equal(x.heroData().gold,gold-90);
 assert.equal(x.get('gear').londonLook,1);
 x.action('world','space');assert.equal(x.get('gear').orbital.arms,2);
 x.action('world','fantasy');assert.equal(x.get('gear').sets[0].name,'Wood');assert.equal(x.get('gear').head,2);
 assert.equal(x.heroData().gold,gold-90);
 x.action('world','london');assert.equal(x.loadout(x.heroData()).weapon,0);assert.equal(x.loadout(x.heroData()).chest,-1);
});
test('London travel starts after selection and the old worlds keep their own transport',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();x.action('world','london');
 x.action('ride','friend:3');assert.equal(x.get('gear')?.londonRide,undefined);
 x.change({id:'wallet',kind:'wallet',london:['friend:3','friend:3','bad']});
 assert.equal(x.heroData().spent,x.itemPrice('friend:3'));
 x.action('ride','friend:3');const since=x.get('gear').londonSince;
 const trip=start=>{const o={cat:'road',start};x.tagTrip(o,{});return o};
 assert.equal(trip(since-1).ride,undefined);assert.equal(trip(since).ride,3);assert.equal(trip(since).londonTrip,true);
 x.action('world','space');assert.equal(trip(since+1).ride,undefined);
 x.action('world','fantasy');assert.equal(trip(since+2).ride,undefined);
});
test('London can be opened by a direct link after login and the case route uses saved clothes only',()=>{
 const x=sandbox();x.ctxLoc.hash='#quests';x.ctxLoc.search='?world=london&view=character';
 x.receive([{kind:'wallet',id:'wallet',london:['chest:0']}],'saved');
 assert.equal(x.stub.documentElement.dataset.world,'london');
 assert.match(x.content(),/fittingRoom/);
 x.action('fit','chest:0');x.action('sub','journey');
 assert.doesNotMatch(x.content(),/coat\.jpg/);
 x.action('fit','chest:0');x.action('keepFit'); const gear=x.stub.saved.flat().find(r=>r.id==='gear');assert.equal(gear.london.chest,0); x.receive([x.get('wallet'),gear],'saved',['gear']);x.action('sub','journey');
 assert.match(x.content(),/coat\.jpg/);
 x.action('world','space');assert.doesNotMatch(x.content(),/assets\/london/);
});
test('Each London slot and the final look render independently with a valid source file',()=>{
 const x=sandbox();x.action('demo');x.setEmpty();x.go('quests');x.action('world','london');
 const items=x.inventoryList.filter(o=>!x.isMount(o));
 x.change({id:'wallet',kind:'wallet',london:[...items.map(o=>o.key),'look-29']});
 x.action('londonLook','look-29');
 assert.equal(x.get('gear').londonLook,29);
 for(const o of items){
  x.action('fit',o.key);
  const html=x.content();
  assert.match(html,/class="doll detective/);
  assert.doesNotMatch(html,/undefined|NaN|DRAFT/);
  const ids=[...html.matchAll(/<clipPath id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const [,path] of html.matchAll(/(assets\/london\/[\w.-]+)/g))assert.ok(fs.existsSync(__dirname+'/../docs/'+path),path);
  x.action('cancelFit');
 }
});
