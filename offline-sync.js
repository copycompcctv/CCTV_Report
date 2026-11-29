/* Copy Computer durable offline queue. IndexedDB is device-local; Supabase remains the source of truth. */
(function(){
 'use strict';
 const DB_NAME='copycomputer-offline-v1',DB_VERSION=1;
 let dbPromise;
 function openDb(){
  if(dbPromise)return dbPromise;
  dbPromise=new Promise((resolve,reject)=>{
   if(!('indexedDB' in window)){reject(new Error('IndexedDB tidak tersedia di perangkat ini'));return}
   const req=indexedDB.open(DB_NAME,DB_VERSION);
   req.onupgradeneeded=()=>{
    const db=req.result;
    if(!db.objectStoreNames.contains('snapshots'))db.createObjectStore('snapshots',{keyPath:'key'});
    if(!db.objectStoreNames.contains('ops'))db.createObjectStore('ops',{keyPath:'opId'});
   };
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(req.error||new Error('Gagal membuka penyimpanan offline'));
  });
  return dbPromise;
 }
 function requestValue(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
 async function putSnapshot(key,value){
  const db=await openDb();return new Promise((resolve,reject)=>{
   const tx=db.transaction('snapshots','readwrite');tx.objectStore('snapshots').put({key,value,updatedAt:Date.now()});
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Gagal menyimpan cache offline'));
  });
 }
 async function getSnapshot(key){
  const db=await openDb();const tx=db.transaction('snapshots','readonly');
  const row=await requestValue(tx.objectStore('snapshots').get(key));return row&&row.value;
 }
 async function enqueue(op){
  const db=await openDb();
  const opId=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2);
  const item=Object.assign({opId,createdAt:Date.now(),attempts:0},op);
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('ops','readwrite');tx.objectStore('ops').put(item);
   tx.oncomplete=()=>resolve(item);tx.onerror=()=>reject(tx.error||new Error('Gagal membuat antrean offline'));
  });
 }
 async function listOps(scope){
  const db=await openDb();const all=await requestValue(db.transaction('ops','readonly').objectStore('ops').getAll());
  return all.filter(x=>!scope||x.scope===scope).sort((a,b)=>a.createdAt-b.createdAt);
 }
 async function removeOp(opId){
  const db=await openDb();return new Promise((resolve,reject)=>{
   const tx=db.transaction('ops','readwrite');tx.objectStore('ops').delete(opId);
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Gagal menghapus antrean offline'));
  });
 }
 async function updateOp(op){
  const db=await openDb();return new Promise((resolve,reject)=>{
   const tx=db.transaction('ops','readwrite');tx.objectStore('ops').put(op);
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Gagal memperbarui antrean offline'));
  });
 }
 window.CCOfflineStore={putSnapshot,getSnapshot,enqueue,listOps,removeOp,updateOp};
})();