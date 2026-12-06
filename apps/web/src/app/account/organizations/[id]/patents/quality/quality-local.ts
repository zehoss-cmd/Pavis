'use client';

import {useSyncExternalStore} from 'react';
const changed='pavis:quality-local';
function subscribe(notify:()=>void){
 window.addEventListener(changed,notify);window.addEventListener('storage',notify);
 return ()=>{window.removeEventListener(changed,notify);window.removeEventListener('storage',notify);};
}
export function useQualityLocal(key:string) {
 return useSyncExternalStore(subscribe,()=>{
  try{return localStorage.getItem(key)??'[]';}catch{return '[]';}
 },()=> '[]');
}
export function readStringList(raw:string,max:number){
 try{const parsed:unknown=JSON.parse(raw);return Array.isArray(parsed)?parsed.filter((item):item is string=>typeof item==='string').slice(0,max):[];}
 catch{return [];}
}
export function writeQualityLocal(key:string,value:readonly string[]){
 try{localStorage.setItem(key,JSON.stringify(value));window.dispatchEvent(new Event(changed));return true;}catch{return false;}
}
