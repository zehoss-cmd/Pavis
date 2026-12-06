'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { csvHeaders, patentImportColumns } from '@/lib/patents/import-columns';
import type { PatentCsvRow } from '@/lib/patents/csv-import';
import { statusLabels } from '../form-data';
import { activePreviewFilterCount, filterImportPreview, initialPreviewFilters, previewOptions, previewSortLabels, type PreviewSort } from './import-preview-filters';
import { ImportErrors } from './import-errors';
import {ImportRowEditor} from './import-row-editor';

const primaryColumns=csvHeaders.slice(0,3);
function shortSource(source:string) {
 const csv=/^CSV 레코드 마지막 줄 (\d+)$/.exec(source);
 if(csv)return 'CSV 마지막 줄 '+csv[1];
 const xlsx=/^XLSX (\d+)행$/.exec(source);
 return xlsx?'Excel '+xlsx[1]+'행':source;
}

export function ImportPreview({rows,errors,issues,locations,chooseFile,pending,onEdit}:{
 rows:PatentCsvRow[];
 errors:string[];
 issues:ReadonlyMap<number,string[]>;
 locations?:readonly string[];
 onEdit?:(index:number,row:PatentCsvRow)=>void;
 chooseFile:()=>void;
 pending:boolean;
}) {
 const id=useId();
 const [filters,setFilters]=useState(initialPreviewFilters);
 const [sort,setSort]=useState<PreviewSort>('original');
 const searchInput=useRef<HTMLInputElement>(null);
 const errorListId=`${id}-issues`;
 const [editing,setEditing]=useState<number|null>(null);
 const [compact,setCompact]=useState(false);
 const [target,setTarget]=useState<{index:number}|null>(null);
 const rowId=(index:number)=>`${id}-import-row-${index}`;
 const countries=previewOptions(rows,'jurisdiction');
 const statuses=previewOptions(rows,'legal_status');
 const visible=filterImportPreview(rows,issues,filters,sort);
 const filterCount=activePreviewFilterCount(filters);
 const searchHintId=`${id}-search-hint`;
 const columns=compact ? primaryColumns : csvHeaders;

 useEffect(()=>{
  if(target===null) return;
  const row=document.getElementById(`${id}-import-row-${target.index}`);
  row?.focus({preventScroll:true});
  row?.scrollIntoView({block:'nearest',inline:'nearest'});
 },[id,target]);

 const issueIndexes=[...issues.keys()].filter(index=>index>=0 && index<rows.length).sort((a,b)=>a-b);
 const issuePosition=target ? issueIndexes.indexOf(target.index) : -1;

 function jump(index:number) {
  setFilters(previous=>({...initialPreviewFilters,onlyErrors:previous.onlyErrors}));
  setTarget({index});
 }

 return <>
  {errors.length>0 && <ImportErrors headingId={errorListId} errors={errors} chooseFile={chooseFile} pending={pending}
   rowAnchor={index=>index<rows.length ? rowId(index) : undefined} onRowLink={jump}/>}
  {issueIndexes.length>0 && <nav className="patent-actions" aria-label="오류 행 탐색">
   <button type="button" onClick={()=>jump(issueIndexes[0])}>첫 오류 행</button>
   <button type="button" disabled={issuePosition<=0} onClick={()=>jump(issueIndexes[issuePosition-1])}>이전 오류 행</button>
   <button type="button" disabled={issuePosition>=issueIndexes.length-1} onClick={()=>jump(issueIndexes[issuePosition+1])}>다음 오류 행</button>
   <button type="button" onClick={()=>jump(issueIndexes[issueIndexes.length-1])}>마지막 오류 행</button>
  </nav>}
  {editing!==null&&rows[editing]&&onEdit&&<ImportRowEditor key={editing} row={rows[editing]} index={editing} source={locations?.[editing]} onChange={row=>onEdit(editing,row)} disabled={pending} onClose={()=>{const previous=editing;setEditing(null);requestAnimationFrame(()=>document.getElementById(rowId(previous)+'-edit')?.focus());}}/>}
  {rows.length>0 && <>
   <fieldset className="valuation-fieldset"><legend>미리보기 조건</legend><div className="patent-actions">
    <label>미리보기 검색 <input ref={searchInput} type="search" aria-describedby={searchHintId} placeholder="발명의 명칭, 특허번호, 권리자" value={filters.query} maxLength={300}
     onChange={event=>setFilters({...filters,query:event.target.value})}/></label>
    {filters.query && <button type="button" onClick={()=>{setFilters({...filters,query:''});searchInput.current?.focus();}}>미리보기 검색어 지우기</button>}
    <label>미리보기 국가 <select value={filters.country} onChange={event=>setFilters({...filters,country:event.target.value})}>
     <option value="">모든 국가</option>{countries.map(([country,count])=><option key={country} value={country}>{country} ({count}건)</option>)}
    </select></label>
    <label>미리보기 법적 상태 <select value={filters.status} onChange={event=>setFilters({...filters,status:event.target.value})}>
     <option value="">모든 상태</option>{statuses.map(([status,count])=><option key={status} value={status}>{statusLabels[status] ?? status} ({count}건)</option>)}
    </select></label>
    {issues.size>0 && <label><input type="checkbox" checked={filters.onlyErrors}
     onChange={event=>setFilters({...filters,onlyErrors:event.target.checked})}/> 오류 행만 보기 ({issues.size}건)</label>}
    <button type="button" className="asset-overview-link" aria-pressed={compact} aria-controls={`${id}-preview-table`} disabled={visible.length===0} onClick={()=>setCompact(!compact)}>{compact ? '전체 열 보기' : '주요 열 보기'}</button>
    <label>미리보기 정렬 <select value={sort} onChange={event=>setSort(event.target.value as PreviewSort)}>
     {Object.entries(previewSortLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}
    </select></label>
    {filterCount>0 && <button type="button" onClick={()=>{setFilters(initialPreviewFilters);searchInput.current?.focus();}}>미리보기 필터 초기화</button>}
   </div>
   <p id={searchHintId}>발명의 명칭, 출원·공개·등록번호, 권리자로 검색합니다.</p>
   </fieldset>
   <p role="status">미리보기 {rows.length}행 중 {visible.length}행 표시
    {filterCount>0 && <> · 적용 조건 {filterCount}개</>}
    {filters.query.trim() && <> · 검색어 <strong>{filters.query.trim()}</strong></>}
   </p>
   {visible.length===0 ? <div>
    <p>조건에 맞는 미리보기 행이 없습니다.</p>
   </div> : <>
    <p className="table-scroll-hint">{compact ? '주요 열을 표시합니다. 세부 정보는 전체 열 보기에서 확인할 수 있습니다.' : '표를 옆으로 스크롤해 모든 항목을 확인하세요.'}</p>
    <div id={`${id}-preview-table`} className="import-table-wrap" role="region" aria-label="특허 가져오기 미리보기 표" tabIndex={0}>
     <table className="import-table pavis-import-preview-table"><caption>등록 전 특허 데이터 미리보기</caption>
      <thead><tr><th scope="col">데이터 순번</th>{columns.map(column=>
       <th key={column} scope="col">{patentImportColumns[column].label}</th>)}</tr></thead>
      <tbody>{visible.map(({row,index})=><tr key={index} id={rowId(index)} tabIndex={-1}>
       <th scope="row">{index+1}{issues.has(index) && ' · 오류'}{locations?.[index]&&<small className="pavis-import-source" title={locations[index]}>{shortSource(locations[index])}</small>}{onEdit&&<button type="button" className="asset-overview-link pavis-import-row-button" id={rowId(index)+'-edit'} aria-label={`데이터 ${index+1}번 행 수정`} disabled={pending} onClick={()=>setEditing(index)}>수정</button>}</th>
       {columns.map(column=><td key={column}>{row[column] || <span aria-label="미입력">—</span>}
        {column==='title' && issues.has(index) && <details><summary>이 행의 오류 <span>({issues.get(index)?.length}건)</span></summary>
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
