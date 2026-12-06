'use client';

import {useEffect,useState,useTransition} from 'react';
import {loadAssetActivity,recordAssetView} from '@/lib/activity/asset-activity-actions';
import {activityActor,activityDate,activityFilters,eventLabels,fieldLabels,type ActivityCursor,type ActivityFilter,type AssetEvent,type AssetReference} from '@/lib/activity/asset-activity';
import styles from './asset-activity.module.css';

export function AssetViewRecorder({asset,kind,org}:AssetReference) {
 useEffect(()=>{
  let running=false,done=false;
  const record=()=>{
   if(running || done || document.visibilityState!=='visible')return;
   running=true;
   void recordAssetView({asset,kind,org}).then(ok=>{done=ok;}).catch(()=>{}).finally(()=>{running=false;});
  };
  record();
  document.addEventListener('visibilitychange',record);
  window.addEventListener('online',record);
  return ()=>{
   document.removeEventListener('visibilitychange',record);
   window.removeEventListener('online',record);
  };
 },[asset,kind,org]);
 return null;
}

export function AssetActivity({reference}:{reference:AssetReference}) {
 const [rows,setRows]=useState<AssetEvent[]|null>(null);
 const [next,setNext]=useState<ActivityCursor|null>(null);
 const [filter,setFilter]=useState<ActivityFilter>('all');
 const [failed,setFailed]=useState(false);
 const [loading,start]=useTransition();
 function load(newFilter:ActivityFilter,newCursor:ActivityCursor|null=null) {
  setFailed(false);
  start(async()=>{
   const result=await loadAssetActivity(reference,newFilter,newCursor).catch(()=>null);
   if(!result){setFailed(true);return;}
   start(()=>{
    setRows(previous=>newCursor?[...(previous??[]),...result.rows]:result.rows);
    setNext(result.next);
    setFilter(newFilter);
   });
  });
 }
 return <section id="asset-activity" className={styles.section} aria-labelledby="asset-activity-title">
  <h2 id="asset-activity-title">레코드 활동 이력</h2>
  <p>조직 관리자만 열람할 수 있습니다. 저장된 변경 항목명만 남기며, 이전 값과 입력 중인 내용은 남기지 않습니다.</p>
  <div className={styles.controls}>
   {rows!==null&&<label>유형 <select value={filter} disabled={loading} onChange={event=>load(event.target.value as ActivityFilter)}>
    {Object.entries(activityFilters).map(([value,label])=><option key={value} value={value}>{label}</option>)}
   </select></label>}
   <button type="button" disabled={loading} onClick={()=>load(filter)}>{rows===null?'활동 이력 불러오기':'활동 이력 새로고침'}</button>
  </div>
  {failed&&<p role="alert">활동 이력을 불러오지 못했습니다. 다시 시도해 주세요.</p>}
  {loading&&<p role="status">활동 이력을 불러오는 중입니다.</p>}
  {rows!==null&&(rows.length?<ol aria-label="레코드 활동" className={styles.rows}>
   {rows.map(event=><li key={event.id}>
    <div><strong>{eventLabels[event.event_kind]}</strong><time dateTime={event.occurred_at}>{activityDate(event.occurred_at)} KST</time></div>
    <div title={event.actor_id??undefined}>{activityActor(event)}</div>
    {event.changed_fields.length>0&&<div>변경 항목: {event.changed_fields.map(field=>fieldLabels[field]??'기타').join(', ')}</div>}
   </li>)}
  </ol>:!loading&&<p>이 유형의 기록이 없습니다. 기능 적용 이전 이력과 목록 조회는 포함되지 않습니다.</p>)}
  {next&&<button type="button" disabled={loading} onClick={()=>load(filter,next)}>이전 활동 더 보기</button>}
 </section>;
}
