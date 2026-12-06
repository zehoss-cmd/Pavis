'use client';

import { useEffect, useRef, useState } from 'react';

import { categorizeImportIssues } from './import-review-issues';

export function ImportErrors({errors,chooseFile,pending,rowAnchor,onRowLink,headingId}:{
 errors:string[];chooseFile:()=>void;pending:boolean;rowAnchor?:(index:number)=>string|undefined;
 headingId?:string;
 onRowLink?:(index:number)=>void;
}) {
 const categories=categorizeImportIssues(errors);
 const [category,setCategory]=useState<keyof typeof categories>('all');
 const categoryLabels={all:'전체 오류',rows:'행 오류',file:'파일·기타 오류',required:'필수 입력·국가 형식',dated:'날짜·법적 상태',duplicate:'중복 출원번호',other:'기타 행 오류'};
 const report=errors.join('\n');
 const [manualCopy,setManualCopy]=useState(false);
 const manualField=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>{
  if(manualCopy) manualField.current?.focus();
 },[manualCopy]);
 const [copyStatus,setCopyStatus]=useState('');
 async function copyErrors() {
  try {
   await navigator.clipboard.writeText(report);
   setManualCopy(false);
   setCopyStatus('오류 목록을 복사했습니다.');
  } catch {
   setManualCopy(true);
   setCopyStatus('아래 오류 목록을 직접 복사해 주세요.');
  }
 }
 function downloadErrors() {
  const url=URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='pavis-patent-import-errors.txt';
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <div>
  <h3 id={headingId} tabIndex={-1}>검토 오류</h3>
  <label>오류 분류 <select value={category} onChange={event=>setCategory(event.target.value as keyof typeof categories)}>
   {Object.entries(categoryLabels).map(([key,label])=><option key={key} value={key}>{label} ({categories[key as keyof typeof categories].length}건)</option>)}
  </select></label>
  {categories[category].length===0 && <p role="status">이 분류에 해당하는 오류가 없습니다.</p>}
  <details open>
   <summary>오류 목록 ({categories[category].length}건)</summary>
   {rowAnchor && onRowLink && categories[category].some(item=>item.row!==null && rowAnchor(item.row)) && <nav className="patent-actions" aria-label="오류 분류의 데이터 행">
    {[...new Set(categories[category].flatMap(item=>item.row!==null && rowAnchor(item.row) ? [item.row] : []))].map(row=>
     <button key={row} type="button" onClick={()=>onRowLink(row)}>{row+1}번 행</button>)}
   </nav>}
   <ul className="import-errors" role="alert">{categories[category].map(({error,index,row,source})=>{
   const target=row===null ? undefined : rowAnchor?.(row);
   return <li key={index}>{error}{source && <small> · 원본 위치 {source}</small>}{target && <>{' '}<a href={`#${target}`} onClick={event=>{
    if(row===null || !onRowLink || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onRowLink(row);
   }}>데이터 {(row ?? 0)+1}번으로 이동</a></>}</li>;
  })}</ul>
  </details>
  <div className="patent-actions">
   <button type="button" onClick={copyErrors}>오류 목록 복사</button>
   <button type="button" onClick={downloadErrors}>오류 목록 다운로드</button>
   <button type="button" onClick={chooseFile} disabled={pending}>수정한 파일 선택</button>
  </div>
  <p>복사와 다운로드에는 전체 오류가 포함됩니다.</p>
  <p role="status">{copyStatus}</p>
  {manualCopy && <label>복사용 오류 목록<textarea ref={manualField} readOnly rows={5}
   value={report} onFocus={event=>event.currentTarget.select()}/></label>}
  <p>{rowAnchor&&categories.rows.some(item=>item.row!==null&&rowAnchor(item.row))?'미리보기에서 행을 수정하거나 원본을 고쳐 다시 선택해 주세요.':'원본을 수정한 뒤 파일을 다시 선택하고 검토해 주세요.'} 데이터 순번은 제목 행과 빈 행을 제외한 순서입니다. 오류의 원본 위치를 참고할 수 있습니다.</p>
 </div>;
}
