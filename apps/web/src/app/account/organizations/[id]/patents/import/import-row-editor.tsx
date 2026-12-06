'use client';

import {useEffect,useRef} from 'react';
import {csvHeaders,patentImportColumns,type CsvHeader} from '@/lib/patents/import-columns';
import type {PatentCsvRow} from '@/lib/patents/csv-import';

const lengths:Partial<Record<CsvHeader,number>>={title:300,jurisdiction:2,application_number:100,publication_number:100,registration_number:100,rights_holder:500,inventors:500,source:500,filing_date:10,priority_date:10,verified_date:10,legal_status:32};
export function ImportRowEditor({row,index,source,onChange,onClose,disabled}:{
 row:PatentCsvRow;index:number;source?:string;onChange:(row:PatentCsvRow)=>void;onClose:()=>void;disabled:boolean;
}) {
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>heading.current?.focus(),[index]);
 return <section className="pavis-import-edit" aria-label={`데이터 ${index+1}번 수정`}>
  <h3 ref={heading} tabIndex={-1}>데이터 {index+1}번 수정</h3>
  {source&&<p>원본 위치: {source}</p>}
  <p>변경 사항은 이 화면에만 적용됩니다. 모두 바꾼 뒤 다시 검토해야 등록할 수 있습니다.</p>
  <fieldset disabled={disabled} aria-label="수정할 특허 값">
   {csvHeaders.map(field=><label key={field}>{patentImportColumns[field].label}<input value={row[field]} maxLength={lengths[field]} onChange={event=>onChange({...row,[field]:event.target.value})}/></label>)}
  </fieldset>
  <button className="asset-overview-link" type="button" onClick={onClose}>행 수정 닫기</button>
 </section>;
}
