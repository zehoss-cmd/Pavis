'use client';

import { useState } from 'react';

export function ImportErrors({errors,chooseFile,pending}:{errors:string[];chooseFile:()=>void;pending:boolean}) {
 const report=errors.join('\n');
 const [copyStatus,setCopyStatus]=useState('');
 async function copyErrors() {
  try {
   await navigator.clipboard.writeText(report);
   setCopyStatus('오류 목록을 복사했습니다.');
  } catch {
   setCopyStatus('자동 복사를 사용할 수 없습니다. 오류 메시지를 선택해 복사해 주세요.');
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
  <ul className="import-errors" role="alert">{errors.map((error,index)=><li key={index}>{error}</li>)}</ul>
  <div className="patent-actions">
   <button type="button" onClick={copyErrors}>오류 목록 복사</button>
   <button type="button" onClick={downloadErrors}>오류 목록 다운로드</button>
   <button type="button" onClick={chooseFile} disabled={pending}>수정한 파일 선택</button>
  </div>
  <p role="status">{copyStatus}</p>
  <p>원본을 수정한 뒤 파일을 다시 선택하고 검토해 주세요. 데이터 순번은 제목 행과 빈 행을 제외한 순서입니다.</p>
 </div>;
}
