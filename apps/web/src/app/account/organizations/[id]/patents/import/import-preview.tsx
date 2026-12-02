'use client';

import { useEffect, useId, useState } from 'react';
import { csvHeaders, patentImportColumns } from '@/lib/patents/import-columns';
import type { PatentCsvRow } from '@/lib/patents/csv-import';
import { ImportErrors } from './import-errors';

const primaryColumns=csvHeaders.slice(0,3);

export function ImportPreview({rows,errors,issues,chooseFile,pending}:{
 rows:PatentCsvRow[];
 errors:string[];
 issues:ReadonlyMap<number,string[]>;
 chooseFile:()=>void;
 pending:boolean;
}) {
 const id=useId();
 const [query,setQuery]=useState('');
 const [onlyErrors,setOnlyErrors]=useState(false);
 const [compact,setCompact]=useState(false);
 const [target,setTarget]=useState<{index:number}|null>(null);
 const rowId=(index:number)=>`${id}-import-row-${index}`;
 const keyword=query.trim().toLowerCase();
 const visible=rows.map((row,index)=>({row,index})).filter(({row,index})=>
  (!onlyErrors || issues.has(index)) &&
  (!keyword || row.title.toLowerCase().includes(keyword) || row.application_number.toLowerCase().includes(keyword)));
 const columns=compact ? primaryColumns : csvHeaders;

 useEffect(()=>{
  if(target===null) return;
  const row=document.getElementById(`${id}-import-row-${target.index}`);
  row?.focus({preventScroll:true});
  row?.scrollIntoView({block:'nearest',inline:'nearest'});
 },[id,target]);

 function jump(index:number) {
  setQuery('');
  setTarget({index});
 }

 return <>
  {errors.length>0 && <ImportErrors errors={errors} chooseFile={chooseFile} pending={pending}
   rowAnchor={index=>index<rows.length ? rowId(index) : undefined} onRowLink={jump}/>}
  {rows.length>0 && <>
   <div className="patent-actions">
    <label>미리보기 검색 <input type="search" value={query} maxLength={300}
     onChange={event=>setQuery(event.target.value)}/></label>
    {issues.size>0 && <label><input type="checkbox" checked={onlyErrors}
     onChange={event=>setOnlyErrors(event.target.checked)}/> 오류 행만 보기 ({issues.size}건)</label>}
    <button type="button" className="asset-overview-link" aria-pressed={compact} onClick={()=>setCompact(!compact)}>{compact ? '전체 열 보기' : '주요 열 보기'}</button>
   </div>
   <p role="status">미리보기 {rows.length}행 중 {visible.length}행 표시</p>
   {visible.length===0 ? <div>
    <p>조건에 맞는 미리보기 행이 없습니다.</p>
    <button type="button" onClick={()=>{setQuery('');setOnlyErrors(false);}}>미리보기 필터 초기화</button>
   </div> : <>
    <p className="table-scroll-hint">표를 옆으로 스크롤해 모든 항목을 확인하세요.</p>
    <div className="import-table-wrap" role="region" aria-label="특허 가져오기 미리보기 표" tabIndex={0}>
     <table className="import-table">
      <thead><tr><th scope="col">데이터 순번</th>{columns.map(column=>
       <th key={column} scope="col">{patentImportColumns[column].label}</th>)}</tr></thead>
      <tbody>{visible.map(({row,index})=><tr key={index} id={rowId(index)} tabIndex={-1}>
       <td>{index+1}{issues.has(index) && ' · 오류'}</td>
       {columns.map(column=><td key={column}>{row[column]}
        {column==='title' && issues.has(index) && <details><summary>이 행의 오류</summary>
         <ul>{issues.get(index)?.map((message,position)=><li key={position}>{message}</li>)}</ul>
        </details>}
       </td>)}
      </tr>)}</tbody>
     </table>
    </div>
   </>}
  </>}
 </>;
}
