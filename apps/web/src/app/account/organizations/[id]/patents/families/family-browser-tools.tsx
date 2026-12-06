'use client';

import {useEffect,useState,useSyncExternalStore} from 'react';
import {useRouter} from 'next/navigation';
import Link from '@/components/navigation-link';
import {familyListPageQuery,parseFamilyListSort,familyRecentSearches,familyRecentLimit,type FamilyListSize,type FamilyListSort} from '@/lib/patents/family-list';

const changed='pavis:family-browser-tools';
function subscribe(callback:()=>void){
 window.addEventListener('storage',callback);window.addEventListener(changed,callback);
 return ()=>{window.removeEventListener('storage',callback);window.removeEventListener(changed,callback);};
}
function get(key:string){
 try{return localStorage.getItem(key)??'';}catch{return '';}
}
function put(key:string,value:string){
 try{localStorage.setItem(key,value);window.dispatchEvent(new Event(changed));return true;}catch{return false;}
}

export function FamilyBrowserTools({account,org,path,q,sort,size,mine,mayRecall,remember,anchor}:{
 account:string;org:string;path:string;q:string;sort:FamilyListSort;size:FamilyListSize;mine:boolean;
 mayRecall:boolean;remember:boolean;anchor:string;
}) {
 const key='pavis:family:v1:'+account+':'+org;
 const searches=key+':searches',preference=key+':sort';
 const raw=useSyncExternalStore(subscribe,()=>get(searches),()=> '');
 const [message,setMessage]=useState('');
 const router=useRouter();
 useEffect(()=>{
  if(mayRecall){
   const saved=parseFamilyListSort(get(preference));
   if(saved!=='name')router.replace(path+familyListPageQuery('',1,saved),{scroll:false});
  }
 },[mayRecall,path,preference,router]);
 useEffect(()=>{if(remember&&!mine)put(preference,sort);},[remember,sort,mine,preference]);
 useEffect(()=>{
  if(!q)return;
  const before=familyRecentSearches(get(searches));
  if(before[0]!==q)put(searches,JSON.stringify([q,...before.filter(item=>item!==q)].slice(0,familyRecentLimit)));
 },[q,searches]);
 useEffect(()=>{
  if(!anchor)return;
  const target=document.getElementById(anchor);
  if(target&&window.location.hash==='#'+anchor){target.focus({preventScroll:true});}
 },[anchor]);
 const items=familyRecentSearches(raw);
 return <details><summary>최근 패밀리 검색어</summary>
  <p>이 계정·조직의 현재 브라우저에만 저장됩니다.</p>
  {items.length===0?<p>최근 검색어가 없습니다.</p>:<>
   <ul>{items.map(item=><li key={item}><Link href={familyListPageQuery(item,1,sort,{size,mine})+'#asset-list-results'}>{item}</Link></li>)}</ul>
   <button type="button" onClick={()=>setMessage(put(searches,'[]')?'최근 검색어를 지웠습니다.':'브라우저에서 검색어를 지울 수 없습니다.')}>최근 검색어 지우기</button>
  </>}
  <p role="status">{message}</p>
 </details>;
}
