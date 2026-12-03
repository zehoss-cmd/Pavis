'use client';

import { useId, useState, useSyncExternalStore } from 'react';
import { readSavedSearches, savedSearchLimit, savedSearchNameLimit, type SavedSearch } from './saved-search-data';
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
 const saved=readSavedSearches(raw);
 const [expanded,setExpanded]=useState(false);
 const listId=useId();
 const unpinnedCount=saved.filter(entry=>!entry.pinned).length;
 const visible=[...saved].sort((a,b)=>Number(b.pinned)-Number(a.pinned))
  .filter(entry=>expanded || entry.pinned);
 const [deleted,setDeleted]=useState<{key:string;entry:SavedSearch;index:number}|null>(null);
 const undo=deleted?.key===key ? deleted : null;
 const [editing,setEditing]=useState<string|null>(null);

 function update(next:SavedSearch[],feedback:string,showAll=false) {
  try {
   localStorage.setItem(key,JSON.stringify(next));
   window.dispatchEvent(new Event(changeEvent));
   setMessage(feedback);
   setEditing(null);
   if(showAll) setExpanded(true);
   return true;
  } catch {
   setMessage('브라우저에 검색 조건을 저장할 수 없습니다.');
   return false;
  }
 }

 function remove(query:string) {
  const index=saved.findIndex(entry=>entry.query===query);
  if(index<0) return;
  if(update(saved.filter(entry=>entry.query!==query),'검색 즐겨찾기를 삭제했습니다.')) {
   setDeleted({key,entry:saved[index],index});
  }
 }

 function restore() {
  if(!undo) return;
  if(saved.some(entry=>entry.query===undo.entry.query)) {
   setMessage('이 검색 조건은 이미 저장되어 있습니다.');
   setDeleted(null);
   return;
  }
  if(saved.length>=savedSearchLimit) {
   setMessage('저장 한도에 도달해 삭제를 취소할 수 없습니다.');
   return;
  }
  const next=[...saved];
  next.splice(undo.index,0,undo.entry);
  if(update(next,'검색 즐겨찾기를 복원했습니다.',true)) setDeleted(null);
 }

 return <section aria-label="검색 즐겨찾기">
  <h2>검색 즐겨찾기</h2>
  <p>이 브라우저에 최대 10개를 저장할 수 있습니다.</p>
  {query && <button type="button" className="asset-overview-link"
   disabled={saved.some(item=>item.query===query) || saved.length>=savedSearchLimit}
   onClick={()=>update([{query,name:'',pinned:false},...saved],'검색 조건을 저장했습니다.',true)}>현재 검색 저장</button>}
  {unpinnedCount>0 && <button type="button" className="asset-overview-link" aria-expanded={expanded} aria-controls={listId}
   onClick={()=>{setExpanded(!expanded);setEditing(null);}}>
   {expanded ? '고정하지 않은 검색 접기' : `고정하지 않은 검색 ${unpinnedCount}개 펼치기`}
  </button>}
  <div id={listId}>{visible.length>0 && <ul className="audit-list">{visible.map(({query:item,name,pinned})=>{
   const filters=new URLSearchParams(item);
   const label=[
    filters.get('q'),filters.get('country'),filters.get('status'),
    filters.get('revenue'),filters.get('launch_year'),filters.get('currency'),filters.get('sort'),filters.get('family') ? '패밀리' : '',
   ].filter(Boolean).join(' · ');
   const title=name || label || '저장된 검색';
   return <li key={item}>
    {editing===item ? <form onSubmit={event=>{
     event.preventDefault();
     const value=new FormData(event.currentTarget).get('name');
     if(typeof value!=='string' || !value.trim()) return;
     update(saved.map(entry=>entry.query===item ? {...entry,name:value.trim()} : entry),'즐겨찾기 이름을 변경했습니다.');
    }}>
     <label>즐겨찾기 이름<input name="name" defaultValue={title.slice(0,savedSearchNameLimit)} maxLength={savedSearchNameLimit} required/></label>
     <div className="patent-actions">
      <button type="submit">이름 저장</button>
      <button type="button" onClick={()=>setEditing(null)}>취소</button>
     </div>
    </form> : <div className="patent-actions">
    <Link className="asset-overview-link" href={path+item}>{title}</Link>
    <button type="button" className="asset-overview-link" aria-pressed={pinned} aria-label={`${title} 상단 고정`}
     onClick={()=>update(saved.map(entry=>entry.query===item ? {...entry,pinned:!pinned} : entry),
      pinned ? '상단 고정을 해제했습니다.' : '검색을 상단에 고정했습니다.',pinned)}>{pinned ? '고정 해제' : '상단 고정'}</button>
    <button type="button" className="asset-overview-link" aria-label={`${title} 이름 변경`}
     onClick={()=>setEditing(item)}>이름 변경</button>
    <button type="button" className="asset-overview-link" aria-label={`${title} 삭제`}
     onClick={()=>remove(item)}>삭제</button>
   </div>}</li>;
  })}</ul>}</div>
  <span role="status">{message}</span>
  {undo && <button type="button" className="asset-overview-link" onClick={restore}>삭제 취소</button>}
 </section>;
}
