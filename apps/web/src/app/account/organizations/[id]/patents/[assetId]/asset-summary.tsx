'use client';

import { useState } from 'react';
import { CopyPatentNumber } from '@/components/copy-patent-number';
import Link from '@/components/navigation-link';
import {matchingReviewFields,recordReviewGroups,verificationReview,type RecordReviewGroup} from '@/domain/patents/record-review';
import styles from './record-review.module.css';
import type { Asset } from '../form-data';
import { patentEditFieldEvent, reviewFields } from './review-fields';

export function PatentAssetSummary({item,eventsHref,canEdit=false,asOf}:{item:Asset;eventsHref:string;canEdit?:boolean;asOf?:number}) {
 const [filledOnly,setFilledOnly]=useState(false),[query,setQuery]=useState(''),[group,setGroup]=useState<RecordReviewGroup|''>('');
 const compactControl={padding:'3px',width:'100%',minWidth:0,font:'inherit',border:'1px solid #b8c7d9',borderRadius:'4px'};
 const compactLabel={display:'grid',gap:'.2rem',flex:'1 1 9rem',minWidth:0};
 const fields=reviewFields.map(([field,label,copy])=>({field,label,copy,value:item[field]?.trim()??''}));
 const missing=fields.filter(({value})=>!value);
 const visible=matchingReviewFields(fields,query,group,filledOnly);
 const verification=asOf===undefined?null:verificationReview(item.verified_date,item.source,asOf);
 return <section className="record-detail-section" aria-labelledby="patent-summary">
  <div className="patent-summary-heading">
   <h2 id="patent-summary">특허 핵심 정보</h2>
   {missing.length>0 && <label className="patent-filled-toggle"><input type="checkbox" checked={filledOnly} onChange={event=>setFilledOnly(event.currentTarget.checked)}/> 입력된 항목만 보기</label>}
  </div>
  {verification&&<div className={styles.verification} style={{display:'grid',gap:'.2rem',padding:'3px',margin:'.5rem 0',background:'#eef5fb',borderRadius:'4px'}} role="group" aria-label="확인 근거">
   <strong>법적 상태 확인일 기준</strong>
   <span style={{color:verification.attention?'#914223':undefined}}>{verification.label} · {verification.hasSource?'정보 출처 기록 있음':'정보 출처 미기록'}</span>
   <small>입력된 확인일 기준이며, 현재 권리 상태의 공식 확인이 아닙니다.</small>
  </div>}
  <div className={styles.filters} style={{display:'flex',flexWrap:'wrap',gap:'.4rem .75rem',alignItems:'end',margin:'.5rem 0'}} role="group" aria-label="이 레코드의 세부 항목 찾기">
   <label style={compactLabel}>세부 항목 검색<input type="search" style={compactControl} value={query} maxLength={100} onChange={event=>setQuery(event.target.value)} placeholder="항목명 또는 입력값"/></label>
   <label style={compactLabel}>항목 그룹<select style={compactControl} value={group} onChange={event=>setGroup(event.target.value as RecordReviewGroup|'')}>
    <option value="">모든 그룹</option>{Object.entries(recordReviewGroups).map(([value,label])=><option key={value} value={value}>{label}</option>)}
   </select></label>
   {(query||group)&&<button className="ipf-button" type="button" onClick={()=>{setQuery('');setGroup('');}}>세부 조건 초기화</button>}
  </div>
  {(query||group)&&<p aria-live="polite">항목 {visible.length}개 표시</p>}
  {canEdit && missing.length>0 && <details className="patent-fill-missing">
   <summary>미입력 항목 바로 보완 · {missing.length}개</summary>
   <p>해당하는 항목만 보완하세요. 모든 항목이 필수인 것은 아닙니다.</p>
   <div>{missing.map(({field,label})=><button className="ipf-button" type="button" key={field}
    onClick={()=>window.dispatchEvent(new CustomEvent(patentEditFieldEvent,{detail:field}))}>{label} 입력</button>)}</div>
  </details>}
  {visible.length>0 ? <dl className="dcf-field-grid">
   {visible.map(({field,label,value,copy})=><div key={field}>
    <dt>{label}</dt><dd>{value || (field==='verified_date'?'미확인':'미입력')}</dd>
    {value && copy && <dd><CopyPatentNumber key={value} label={label} value={value} compact/></dd>}
   </div>)}
  </dl> : <p>{query||group?'조건에 맞는 세부 항목이 없습니다.':'입력된 세부 항목이 없습니다.'}</p>}
  <Link className="asset-overview-link" href={eventsHref} prefetch={false}>법적 이벤트 보기</Link>
 </section>;
}
