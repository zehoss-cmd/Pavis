'use client';
import {useEffect,useSyncExternalStore,useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from '@/components/navigation-link';
import {assetListResultsAnchor} from '@/components/asset-list-results';
import {isPortfolioSort,portfolioListHref,portfolioListReturn,portfolioListSorts,type PortfolioList} from '@/domain/portfolios/list';

const change='pavis:portfolio-local-data';
function subscribe(notify:()=>void) {
 window.addEventListener(change,notify);
 window.addEventListener('storage',notify);
 return ()=>{window.removeEventListener(change,notify);window.removeEventListener('storage',notify);};
}
function read(key:string) {try{return localStorage.getItem(key)??'';}catch{return '';}}
function save(key:string,value:string) {
 try{localStorage.setItem(key,value);window.dispatchEvent(new Event(change));return true;}
 catch{return false;}
}
function recentFrom(value:string) {
 try{
  const parsed:unknown=JSON.parse(value);
  return Array.isArray(parsed)?parsed.slice(0,8).map(portfolioListReturn).filter(item=>item&&new URLSearchParams(item).has('q')):[];
 }catch{return [];}
}
export function PortfolioListPreferences({account,org,path,state,usePreference}:{
 account:string;org:string;path:string;state:PortfolioList;usePreference:boolean;
}) {
 const router=useRouter(),root=`pavis:portfolio:v1:${account}:${org}`;
 const sortKey=root+':sort',recentKey=root+':recent';
 const favorite=useSyncExternalStore(subscribe,()=>read(sortKey),()=> '');
 const recentRaw=useSyncExternalStore(subscribe,()=>read(recentKey),()=> '');
 const recent=recentFrom(recentRaw);
 const [message,setMessage]=useState('');
 const search=state.query?portfolioListHref(state,1).slice(1):'';
 useEffect(()=>{
  if(!search)return;
  const next=[search,...recentFrom(read(recentKey)).filter(item=>item!==search)].slice(0,8);
  save(recentKey,JSON.stringify(next));
 },[search,recentKey]);
 useEffect(()=>{
  if(usePreference&&isPortfolioSort(favorite)&&favorite!=='newest')
    router.replace(path+'?'+new URLSearchParams({sort:favorite}),{scroll:false});
 },[favorite,usePreference,path,router]);
 return <section aria-label="포트폴리오 검색 설정">
  <button type="button" className="asset-overview-link" onClick={()=>setMessage(save(sortKey,state.sort)?'이 브라우저에서 기본 정렬로 저장했습니다.':'브라우저에 설정을 저장하지 못했습니다.')}>현재 정렬을 기본값으로 저장</button>
  {isPortfolioSort(favorite)&&<span> 기본: {portfolioListSorts[favorite]}</span>}
  <span role="status">{message}</span>
  {recent.length>0&&<details><summary>최근 검색 ({recent.length}개)</summary>
   <ul className="asset-list">{recent.map(value=>{
    const params=new URLSearchParams(value);
    return <li key={value}><Link href={path+'?'+value+assetListResultsAnchor}>{params.get('q')} · {params.get('field')==='description'?'설명':params.get('field')==='name'?'이름':'이름 및 설명'}</Link></li>;
   })}</ul>
   <button type="button" className="asset-overview-link" onClick={()=>setMessage(save(recentKey,'[]')?'이 브라우저의 최근 검색을 삭제했습니다.':'최근 검색을 지우지 못했습니다.')}>최근 검색 지우기</button>
  </details>}
 </section>;
}
export function PortfolioResultsFocus({navigationKey,position}: {navigationKey:string;position?:string}) {
 useEffect(()=>{
  if(window.location.hash!==assetListResultsAnchor)return;
  const frame=requestAnimationFrame(()=>{
   document.getElementById(assetListResultsAnchor.slice(1))?.focus({preventScroll:true});
   document.getElementById(position?'portfolio-row-'+position:assetListResultsAnchor.slice(1))?.scrollIntoView({block:position?'center':'start'});
  });
  return ()=>cancelAnimationFrame(frame);
 },[navigationKey,position]);
 return null;
}
