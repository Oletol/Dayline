'use strict';
const Cloud=(()=>{
 let auth,A,F,db,stop,uid,base,epoch=0;
 const config=window.DAYLINE;
 async function connect(){
  if(auth)return;
  const url='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
  const [App,Auth,Fire]=await Promise.all(['app','auth','firestore'].map(name=>import(url+name+'.js')));
  const app=App.initializeApp(config.firebase);
  A=Auth;F=Fire;db=F.getFirestore(app);
  auth=A.initializeAuth(app,{persistence:A.inMemoryPersistence});
 }
 async function signin(email,password,onData,onError){
  await connect();
  const user=(await A.signInWithEmailAndPassword(auth,email,password)).user;
  if(user.uid!==config.owner){await A.signOut(auth);throw Error('owner')}
  uid=user.uid;
  const run=++epoch;
  base=F.collection(db,'users',uid,'items');
  stop=F.onSnapshot(base,{includeMetadataChanges:true},snap=>{
   if(run!==epoch)return;
   try{
    const rows=snap.docs.map(d=>({...JSON.parse(d.data().body),id:d.id}));
    onData(rows,snap.metadata.hasPendingWrites?'saving':snap.metadata.fromCache?'offline':'saved');
   }catch(e){onError(e)}
  },onError);
 }
 async function save(rows){
  if(!base)throw Error('unauthorized');
  if(rows.length>450)throw Error('limit');
  const batch=F.writeBatch(db);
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
 async function out(){epoch++;stop?.();base=null;if(auth)await A.signOut(auth)}
 return {signin,save,reset,out};
})();
