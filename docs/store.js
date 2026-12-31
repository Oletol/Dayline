'use strict';
const Cloud=(()=>{
 let auth,A,F,db,stop,uid,base,epoch=0;
 const config=window.DAYLINE;
 let connecting,unwatch;
 function connect(){
  if(!connecting)connecting=initialize().catch(e=>{connecting=null;throw e});
  return connecting;
 }
 async function initialize(){
  const url='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
  const [App,Auth,Fire]=await Promise.all(['app','auth','firestore'].map(name=>import(url+name+'.js')));
  const app=App.initializeApp(config.firebase);
  A=Auth;F=Fire;db=F.getFirestore(app);
  auth=A.initializeAuth(app,{persistence:[A.indexedDBLocalPersistence,A.browserLocalPersistence,A.inMemoryPersistence].filter(Boolean)});
  await auth.authStateReady?.();
 }
 function detach(){
  epoch++;stop?.();unwatch?.();stop=unwatch=base=null;
 }
 async function restore(onData,onError,onExit){
  await connect();
  if(!auth.currentUser)return false;
  return attach(auth.currentUser,onData,onError,onExit);
 }
 async function signin(email,password,onData,onError,remember=false,onExit){
  await connect();
  if(A.setPersistence)await A.setPersistence(auth,remember?A.browserLocalPersistence:A.inMemoryPersistence);
  const user=(await A.signInWithEmailAndPassword(auth,email,password)).user;
  return attach(user,onData,onError,onExit);
 }
 async function attach(user,onData,onError,onExit){
  detach();
  if(user.uid!==config.owner){await A.signOut(auth);throw Error('owner')}
  uid=user.uid;
  const run=epoch,cache=new Map();
  let initial=true;
  base=F.collection(db,'users',uid,'items');
  unwatch=A.onAuthStateChanged?.(auth,next=>{
   if(run===epoch&&next?.uid!==uid){detach();onExit?.()}
  });
  stop=F.onSnapshot(base,{includeMetadataChanges:true},snap=>{
   if(run!==epoch)return;
   try{
    const changes=snap.docChanges?.()||snap.docs.map(doc=>({doc,type:'added'}));
    for(const {doc,type} of changes){
     if(type==='removed')cache.delete(doc.id);
     else cache.set(doc.id,{...JSON.parse(doc.data().body),id:doc.id});
    }
    const state=snap.metadata.hasPendingWrites?'saving':snap.metadata.fromCache?'offline':'saved';
    onData(initial||changes.length?[...cache.values()]:null,state,changes.map(c=>c.doc.id));
    initial=false;
   }catch(e){if(run===epoch)onError(e)}
  },e=>{if(run===epoch)onError(e)});
  return true;
 }
 async function save(rows){
  if(!base)throw Error('unauthorized');
  if(rows.length>450)throw Error('limit');
  const batch=F.writeBatch(db);
  const fields={weight:'w',h_step:'s',h_plank:'p',h_stretch:'t',h_abs:'a'};
  const days=new Map();
  for(const item of rows){
   const match=/^(weight|h_step|h_plank|h_stretch|h_abs)_([0-9]{4}-[0-9]{2}-[0-9]{2})$/.exec(item.id);
   if(!match)continue;
   const [,prefix,date]=match, k=fields[prefix], doc=days.get(date)||{};
   doc[k]=item.remove?F.deleteField():k==='w'?item.kg:item.markOnly&&item.value==null?true:item.value;
   days.set(date,doc);
  }
  for(const [date,doc] of days)batch.set(F.doc(db,'trail','o','days',date),doc,{merge:true});
  for(const item of rows){
   const ref=F.doc(base,item.id);
   if(item.remove)batch.delete(ref);
   else{
    const body=JSON.stringify(item);
    if(new Blob([body]).size>900000)throw Error('size');
    batch.set(ref,{body});
   }
  }
  await batch.commit();
 }
 async function reset(email){await connect();await A.sendPasswordResetEmail(auth,email)}
 async function out(){detach();if(auth)await A.signOut(auth)}
 return {restore,signin,save,reset,out};
})();
