'use client';
import {useState,useTransition} from 'react';
import {searchTrademarkFamilyChoices} from './family-actions';
import styles from './trademark.module.css';

export type FamilyChoice={id:string;name:string};
export function TrademarkFamilyPicker({org,selected,choices}:{org:string;selected:string;choices:FamilyChoice[]}){
 const [query,setQuery]=useState('');
 const [items,setItems]=useState(choices);
 const [value,setValue]=useState(selected);
 const [retained,setRetained]=useState(choices.find(f=>f.id===selected));
 const [message,setMessage]=useState('');
 const [pending,start]=useTransition();
 const options=value&&!items.some(f=>f.id===value)?[{id:value,name:retained?.id===value?retained.name:'선택한 패밀리'},...items]:items;
 const search=()=>start(async()=>{
   try{
    const result=await searchTrademarkFamilyChoices(org,query);
    if(result.error){setMessage('패밀리 검색에 실패했습니다. 다시 시도해 주세요.');return;}
    setItems(result.items);
    setMessage(result.items.length?result.items.length+'개 표시': '검색 결과가 없습니다.');
   }catch{setMessage('패밀리 검색에 실패했습니다. 다시 시도해 주세요.');}
 });
 return <div className={styles.familyPicker}>
  <label htmlFor="trademark-family-choice">상표패밀리</label>
  <select id="trademark-family-choice" name="family_id" value={value} onChange={e=>{setValue(e.target.value);setRetained(options.find(f=>f.id===e.target.value));}}>
   <option value="">연결 없음</option>{options.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
  </select>
  <div className={styles.familySearch}><input aria-label="상표패밀리 이름 검색" value={query} maxLength={100} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(!pending)search();}}} placeholder="이름으로 더 찾기"/><button type="button" disabled={pending} onClick={search}>{pending?'검색 중…':'패밀리 검색'}</button></div>
  {message&&<small aria-live="polite">{message}</small>}
 </div>;
}
