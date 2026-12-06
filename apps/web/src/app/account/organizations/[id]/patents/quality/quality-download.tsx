'use client';

import {useState} from 'react';
import {CsvDownload} from '@/components/csv-download';
export const qualityExportFields='기준일, 페이지, 점검 대상 수, 특허 ID, 발명의 명칭, 관할, 출원번호, 점검 항목, 점검 범위';
export function QualityDownload({csv,count,all,countAll}:{csv:string;count:number;all?:string;countAll?:number}) {
 const [scope,setScope]=useState('page');
 const showAll=scope==='all'&&Boolean(all);
 const chosen=showAll?all!:csv,rows=showAll?countAll:count;
 return <section aria-label="품질 점검 CSV">
  {all&&<label>CSV 다운로드 범위<select value={scope} onChange={event=>setScope(event.target.value)}>
   <option value="page">현재 결과 페이지</option><option value="all">조건에 맞는 전체 결과</option>
  </select></label>}
  <p aria-live="polite">다운로드 미리보기: 발견 사항 {rows??0}행</p>
  <details><summary>CSV 포함 열</summary><p>{qualityExportFields}</p></details>
  <CsvDownload csv={chosen} filename={showAll?'pavis-patent-quality-all.csv':'pavis-patent-quality.csv'}
   label={showAll?'조건에 맞는 전체 발견 사항 CSV':'현재 표시된 발견 사항 CSV'}/>
 </section>;
}
