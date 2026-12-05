'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';

const eventName='pavis:patent-list-density-changed';
const defaultDensity=()=>false;

export function PatentListDensity({storageKey}:{storageKey:string}) {
 const [temporary,setTemporary]=useState<boolean|null>(null);
 const subscribe=useCallback((notify:()=>void)=>{
  function onStorage(event:StorageEvent){if(event.key===storageKey || event.key===null)notify();}
  function onLocal(event:Event){if((event as CustomEvent<string>).detail===storageKey)notify();}
  window.addEventListener('storage',onStorage);
  window.addEventListener(eventName,onLocal);
  return ()=>{
   window.removeEventListener('storage',onStorage);
   window.removeEventListener(eventName,onLocal);
  };
 },[storageKey]);
 const read=useCallback(()=>{
  try{return window.localStorage.getItem(storageKey)==='compact';}
  catch{return false;}
 },[storageKey]);
 const saved=useSyncExternalStore(subscribe,read,defaultDensity);
 return <label><input type="checkbox" data-patent-density="" checked={temporary??saved} onChange={event=>{
  const compact=event.currentTarget.checked;
  try{
   if(compact)window.localStorage.setItem(storageKey,'compact');
   else window.localStorage.removeItem(storageKey);
   setTemporary(null);
   window.dispatchEvent(new CustomEvent(eventName,{detail:storageKey}));
  }catch{setTemporary(compact);}
 }}/> 간결한 목록 보기</label>;
}
