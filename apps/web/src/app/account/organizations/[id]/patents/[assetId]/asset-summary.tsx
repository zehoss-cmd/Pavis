'use client';

import { useState } from 'react';
import { CopyPatentNumber } from '@/components/copy-patent-number';
import Link from '@/components/navigation-link';
import type { Asset } from '../form-data';
import { patentEditFieldEvent, reviewFields } from './review-fields';

export function PatentAssetSummary({item,eventsHref,canEdit=false}:{item:Asset;eventsHref:string;canEdit?:boolean}) {
 const [filledOnly,setFilledOnly]=useState(false);
 const fields=reviewFields.map(([field,label,copy])=>({field,label,copy,value:item[field]?.trim()??''}));
 const missing=fields.filter(({value})=>!value);
 const visible=filledOnly?fields.filter(({value})=>value):fields;
 return <section className="record-detail-section" aria-labelledby="patent-summary">
  <div className="patent-summary-heading">
   <h2 id="patent-summary">특허 핵심 정보</h2>
   {missing.length>0 && <label className="patent-filled-toggle"><input type="checkbox" checked={filledOnly} onChange={event=>setFilledOnly(event.currentTarget.checked)}/> 입력된 항목만 보기</label>}
  </div>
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
  </dl> : <p>입력된 세부 항목이 없습니다.</p>}
  <Link className="asset-overview-link" href={eventsHref} prefetch={false}>법적 이벤트 보기</Link>
 </section>;
}
