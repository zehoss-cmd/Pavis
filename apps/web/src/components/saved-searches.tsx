'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from './navigation-link';

const changeEvent='pavis:saved-searches';
function subscribe(notify:()=>void) {
 window.addEventListener(changeEvent,notify);
 window.addEventListener('storage',notify);
 return ()=>{
  window.removeEventListener(changeEvent,notify);
  window.removeEventListener('storage',notify);
 };
}

export function SavedSearches({account,path,query}:{
 account:string; path:string; query:string|null;
}) {
 const key=`pavis:saved-searches:v1:${account}:${path}`;
 const raw=useSyncExternalStore(subscribe,()=>{
  try { return localStorage.getItem(key) ?? '[]'; }
  catch { return '[]'; }
 },()=> '[]');
 const [message,setMessage]=useState('');
 let saved:string[]=[];
 try {
  const parsed:unknown=JSON.parse(raw);
  if(Array.isArray(parsed)) saved=parsed.filter((item):item is string =>
   typeof item==='string' && item.startsWith('?') && item.length<=4096).slice(0,10);
 } catch { /* Ignore invalid stored values. */ }

 function update(next:string[],feedback:string) {
  try {
   localStorage.setItem(key,JSON.stringify(next));
   window.dispatchEvent(new Event(changeEvent));
   setMessage(feedback);
  } catch {
   setMessage('브라우저에 검색 조건을 저장할 수 없습니다.');
  }
 }

 return <section aria-label="검색 즐겨찾기">
  <h2>검색 즐겨찾기</h2>
  <p>이 브라우저에 최대 10개를 저장할 수 있습니다.</p>
  {query && <button type="button" className="asset-overview-link"
   disabled={saved.includes(query) || saved.length>=10}
   onClick={()=>update([query,...saved],'검색 조건을 저장했습니다.')}>현재 검색 저장</button>}
  {saved.length>0 && <ul className="audit-list">{saved.map(item=>{
   const filters=new URLSearchParams(item);
   const label=[
    filters.get('q'),filters.get('country'),filters.get('status'),
    filters.get('revenue'),filters.get('sort'),filters.get('family') ? '패밀리' : '',
   ].filter(Boolean).join(' · ');
   return <li key={item}><div className="patent-actions">
    <Link className="asset-overview-link" href={path+item}>{label || '저장된 검색'}</Link>
    <button type="button" className="asset-overview-link" aria-label={`${label || '저장된 검색'} 삭제`}
     onClick={()=>update(saved.filter(entry=>entry!==item),'검색 즐겨찾기를 삭제했습니다.')}>삭제</button>
   </div></li>;
  })}</ul>}
  <span role="status">{message}</span>
 </section>;
}
