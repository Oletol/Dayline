'use strict';
// A separate vault is sealed on this device before it reaches Firestore.
const VaultCodec=(()=>{
 const utf=new TextEncoder(),b64=a=>btoa(Array.from(new Uint8Array(a),v=>String.fromCharCode(v)).join('')),un=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 async function derive(pass,salt){
  const k=await crypto.subtle.importKey('raw',utf.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 const spec=iv=>({name:'AES-GCM',iv,additionalData:utf.encode('dayline.vault.v1'),tagLength:128});
 async function seal(records,key,salt){
  const iv=random(12),data=await crypto.subtle.encrypt(spec(iv),key,utf.encode(JSON.stringify(records)));
  return {id:'vault',kind:'sealed',v:1,salt:b64(salt),iv:b64(iv),data:b64(data)};
 }
 async function unlock(pass,doc){
  if(doc&&doc.v!==1)throw Error('version');
  const salt=doc?un(doc.salt):random(16),key=await derive(pass,salt);
  const items=doc?JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(spec(un(doc.iv)),key,un(doc.data)))):[];
  if(!Array.isArray(items))throw Error('invalid');
  return {items,key,salt};
 }
 return {unlock,seal};
})();
if(typeof module!=='undefined')module.exports=VaultCodec;
