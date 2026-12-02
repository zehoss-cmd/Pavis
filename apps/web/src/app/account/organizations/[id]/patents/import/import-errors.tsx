'use client';

import { useEffect, useRef, useState } from 'react';

import { importIssueRow } from './import-review-issues';

export function ImportErrors({errors,chooseFile,pending,rowAnchor,onRowLink}:{
 errors:string[];chooseFile:()=>void;pending:boolean;rowAnchor?:(index:number)=>string|undefined;
 onRowLink?:(index:number)=>void;
}) {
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
  <ul className="import-errors" role="alert">{errors.map((error,index)=>{
   const row=importIssueRow(error);
   const target=row===null ? undefined : rowAnchor?.(row);
   return <li key={index}>{error}{target && <>{' '}<a href={`#${target}`} onClick={event=>{
    if(row===null || !onRowLink || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onRowLink(row);
   }}>데이터 {(row ?? 0)+1}번으로 이동</a></>}</li>;
  })}</ul>
  <div className="patent-actions">
   <button type="button" onClick={copyErrors}>오류 목록 복사</button>
   <button type="button" onClick={downloadErrors}>오류 목록 다운로드</button>
   <button type="button" onClick={chooseFile} disabled={pending}>수정한 파일 선택</button>
  </div>
  <p role="status">{copyStatus}</p>
  {manualCopy && <label>복사용 오류 목록<textarea ref={manualField} readOnly rows={5}
   value={report} onFocus={event=>event.currentTarget.select()}/></label>}
  <p>원본을 수정한 뒤 파일을 다시 선택하고 검토해 주세요. 데이터 순번은 제목 행과 빈 행을 제외한 순서입니다.</p>
 </div>;
}
