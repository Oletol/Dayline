'use strict';
const Store=(()=>{
 let F,A,db,auth,app,who,user,sessionChanged,stops=[],serial=0;
 const ref=(...p)=>F.doc(db,'trail',...p), dl=id=>F.doc(db,'users',window.DAYLINE.owner,'items',id);
 function stop(){++serial;stops.splice(0).forEach(f=>f());who=null;user=null}
 const logout=async()=>{stop();if(auth)await A.signOut(auth)};
 async function load(start,fail){
  const root='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
  [app,F,A]=await Promise.all(['app','firestore','auth'].map(s=>import(root+s+'.js')));
  const instance=app.initializeApp(window.DAYLINE.firebase);
  db=F.getFirestore(instance);
  auth=A.initializeAuth(instance,{persistence:[A.indexedDBLocalPersistence,A.browserLocalPersistence,A.inMemoryPersistence].filter(Boolean)});
  auth.languageCode="ru";
  await auth.authStateReady();
  A.onAuthStateChanged(auth,sessionChanged=async u=>{
   stop();const n=serial;
   if(!u)return start(null);
   const id=u.uid===window.DAYLINE.owner?'o':'r';
   if(id==='r'&&!u.emailVerified)return start('verify');
   try{
    const status=await F.getDocFromServer(ref('admin','meta','ready'));
    if(n!==serial)return;
    who=id;user=u;
    start(id,status.exists())
   }catch(e){if(n===serial)fail(e)}
  })
 }
 // Resolve the second spelling locally. The wrapper keeps addresses out of the
 // published source, but anyone knowing the alias can recover the primary.
 // Firebase Auth and Firestore rules are the access boundary.
 async function resolveLogin(value){
  const email=String(value||'').trim().toLowerCase();
  if(!email.endsWith('@gmail.com'))return email;
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const packet=bytes('7Spd+LVX+l/1vncN6pqM5262xakd2pQG1NJARXN0LMdeRp8+c0QQsPS9e6RXQ9gl0TlRuUNT/LB9fuqaCpQ6+Lv3V+g=');
  if(!globalThis.crypto?.subtle)throw Error('Для входа откройте трекер в современном браузере по ссылке HTTPS.');
  const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(email),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:packet.slice(0,16),iterations:310000},material,{name:'AES-GCM',length:256},false,['decrypt']);
  try{
   const result=await crypto.subtle.decrypt({name:'AES-GCM',iv:packet.slice(16,28)},key,packet.slice(28));
   return new TextDecoder().decode(result)
  }catch(e){if(e.name==='OperationError')return email;throw e}
 }

 async function login(mode,email,password,remember){
  if(!auth)throw Error('Сервис входа загружается');
  if(mode==='reset')return A.sendPasswordResetEmail(auth,await resolveLogin(email));
  if(mode==='verified'){
   const u=auth.currentUser;
   if(!u)throw Error('Войдите снова.');
   await A.reload(u);
   if(!u.emailVerified)throw Error('Подтверждение ещё не получено. Перейдите по ссылке из письма и попробуйте снова.');
   await A.getIdToken(u,true);
   if(u===auth.currentUser)return sessionChanged(u);
   throw Error('Войдите снова.')
  }
  if(mode==='resend')return A.sendEmailVerification(auth.currentUser);
  await A.setPersistence(auth,remember?A.browserLocalPersistence:A.inMemoryPersistence);
  if(mode!=='login')throw Error('Неизвестный способ входа');
  return A.signInWithEmailAndPassword(auth,await resolveLogin(email),password)
 }
 function watch(state,art,render,fail){
  const n=serial;let loaded=0;
  function listen(path,cb){
   let first=true;
   stops.push(F.onSnapshot(F.collection(db,'trail',...path),snap=>{
    if(n!==serial)return;
    for(const c of snap.docChanges())cb(c.doc.id,c.type==='removed'?null:c.doc.data());
    if(first){first=false;loaded++}
    if(loaded>=6)render()
   },e=>{if(n===serial)fail(e)}))
  }
  for(const id of Trail.people){
   listen([id,'days'],(d,v)=>{if(Trail.valid(d)){if(v)state[id].days[d]=v;else delete state[id].days[d]}});
   listen([id,'profile'],(k,v)=>{if(k==='main'&&v)Object.assign(state[id].profile,v)})
  }
  listen([who,'notes'],(d,v)=>{if(v)state[who].notes[d]=v;else delete state[who].notes[d]});
  listen(['admin','art'],(k,v)=>{if(['duo','goal','gain','faces'].includes(k)&&v?.image?.startsWith('data:image/webp;base64,'))art[k]=v.image})
 }
 const same=(a,b)=>(a??null)===(b??null);
 async function save(d,old,row,note,oldNote,extra){
  const id=who,epoch=serial;
  if(!id||!Trail.valid(d)||d>Trail.key(new Date()))throw Error('Проверьте вход и дату');
  const keys=Trail.fields.filter(k=>!same(old[k],row[k]));
  if(keys.some(k=>row[k]!=null&&!Trail.ok(k,row[k])))throw Error('Проверьте значения');
  const dayRef=ref(id,'days',d),noteRef=ref(id,'notes',d);
  return F.runTransaction(db,async tx=>{
   const live=(await tx.get(dayRef)).data()||{},hasNote=note!==oldNote;
   const check=()=>{throw Error('Данные уже изменились. Закройте форму и откройте день заново.')};
   if(keys.some(k=>!same(live[k],old[k])))check();
   if(hasNote&&((await tx.get(noteRef)).data()?.text||'')!==oldNote)check();
   let profileRef,log;
   if(extra&&extra.old!==extra.next){
    profileRef=ref(id,'profile','main');
    const before=(await tx.get(profileRef)).data()?.plans?.[d]?.log||'{}';
    if(before!==extra.old)check();
    log=extra.next
   }
   const updates=[];
   for(const k of keys){
    if(id==='o'){
     const key=Trail.ids[k]+d,ptr=dl(key),snap=await tx.get(ptr);
     const original=snap.exists()?JSON.parse(snap.data().body):{};
     if(!same(Trail.fromDL(key,original)?.v,old[k]))check();
     updates.push([ptr,row[k]==null?null:Trail.toDL(k,d,row[k],original)])
    }
    if(row[k]==null)delete live[k];else live[k]=row[k]
   }
   if(epoch!==serial)check();
   if(keys.length)Object.keys(live).length?tx.set(dayRef,live):tx.delete(dayRef);
   for(const [ptr,item]of updates)item?tx.set(ptr,{body:JSON.stringify(item)}):tx.delete(ptr);
   if(profileRef)tx.set(profileRef,{plans:{[d]:{log}}},{merge:true});
   if(hasNote)tx.set(noteRef,{text:note},{merge:true})
  })
 }
 async function wardrobe(id,previous,gear){
  if(!who||id!==who)throw Error('Изменять можно только свою экипировку');
  const doc=ref(id,'profile','main');
  await F.runTransaction(db,async tx=>{
   const server=(await tx.get(doc)).data()?.gear??null;
   if(server!==previous)throw Error('Гардероб изменился на другом устройстве. Отмените примерку и повторите выбор.');
   tx.set(doc,{gear},{merge:true})
  })
 }
 async function changePlan(owner,plans,patch){
  if(!who||owner!==who)throw Error('Доступен только ваш план');
  const doc=ref(owner,'profile','main'),epoch=serial;
  const snapshot=p=>JSON.stringify(Object.entries(p||{}).filter(([d,v])=>Trail.valid(d)&&Object.keys(v).some(k=>k!=='log')).sort(([a],[b])=>a.localeCompare(b)).map(([d,v])=>[d,v.routine,v.mode,v.rest,v.s,v.p,v.t,v.a,v.custom?.map(t=>[t.id,t.name,t.unit,t.goal])]));
  const before=snapshot(plans);
  return F.runTransaction(db,async tx=>{
   const live=(await tx.get(doc)).data()?.plans||{};
   if(who!==owner||epoch!==serial||snapshot(live)!==before)throw Error('План изменён на другом устройстве. Откройте его заново.');
   tx.set(doc,{plans:patch},{merge:true})
  })
 }

 async function profile(p){if(!who)throw Error('Войдите снова');await F.setDoc(ref(who,'profile','main'),p,{merge:true})}
 async function prepare(pack){
  if(who!=='o'||pack.version!==1)throw Error('Проверьте файл настройки');
  const source=Trail.legacy(pack.archive,Trail.key(new Date())),items={};
  for(const stem of Object.values(Trail.ids)){
   const col=F.collection(db,'users',user.uid,'items');
   const snap=await F.getDocsFromServer(F.query(col,F.orderBy(F.documentId()),F.startAt(stem),F.endAt(stem+'\uf8ff')));
   for(const x of snap.docs)items[x.id]=JSON.parse(x.data().body)
  }
  const plan=Trail.combine(source,items);
  for(const name of ['duo','goal','gain','faces'])if(!/^data:image\/webp;base64,[a-zA-Z0-9+/=]+$/.test(pack.art[name])||pack.art[name].length>900000)throw Error('Неверные иллюстрации');
  return {...plan,items,art:pack.art}
 }
 async function activate(plan){
  if(who!=='o')throw Error('Только владелец');
  const {out,items,creates,art}=plan,ready=ref('admin','meta','ready');
  const write=[];
  for(const id of Trail.people){
   write.push([ref(id,'profile','main'),out[id].profile]);
   for(const section of ['days','notes'])for(const [d,row] of Object.entries(out[id][section]))write.push([ref(id,section,d),row]);
  }
  for(const k of ['duo','goal','gain','faces'])write.push([ref('admin','art',k),{image:art[k]}]);
  if(write.length+creates.length>=480)throw Error('Проверьте размер архива');
  await F.runTransaction(db,async tx=>{
   if((await tx.get(ready)).exists())throw Error('Перенос уже выполнен');
   const keys=[...Object.keys(items),...creates.map(r=>r.id)];
   await Promise.all(keys.map(async k=>{
    const snap=await tx.get(dl(k));
    if((snap.exists()?JSON.stringify(JSON.parse(snap.data().body)):null)!==(items[k]?JSON.stringify(items[k]):null))throw Error('История изменилась. Сверьте заново.')
   }));
   for(const [ptr,row] of write)tx.set(ptr,row,{merge:true});
   for(const r of creates)tx.set(dl(r.id),{body:JSON.stringify(r)});
   tx.set(ready,{version:1,at:F.serverTimestamp(),rows:write.length,added:creates.length,conflicts:plan.conflicts.length})
  });
  const result=[];
  for(const id of Trail.people){
   const docs=await F.getDocsFromServer(F.collection(db,'trail',id,'days'));
   for(const [d,row] of Object.entries(out[id].days)){
    const live=docs.docs.find(s=>s.id===d)?.data();
    if(!live||Object.keys(row).some(k=>!same(live[k],row[k])))throw Error('Данные отправлены. Проверьте записи за '+d)
   }
   result.push(docs.size)
  }
  return result
 }
 return {load,login,changePlan,wardrobe,logout,watch,save,profile,prepare,activate,stop};
})();
