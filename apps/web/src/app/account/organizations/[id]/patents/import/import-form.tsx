'use client';
import { useActionState, useEffect, useId, useRef, useState } from 'react';
import { UnsavedChangesStatus } from '@/components/unsaved-changes-status';
import { maxPatentImportKilobytes, patentImportFileError } from '@/lib/patents/import-file';
import Link from '@/components/navigation-link';
import { ImportPreview } from './import-preview';
import { groupImportIssues } from './import-review-issues';
import { ImportErrors } from './import-errors';
import { handleCsv } from './actions';
import { initialImportState, type ImportState } from './state';
type LocalImportState = ImportState & { reviewVersion?: string };
export function ImportForm({org,listHref}:{org:string;listHref:string}) {
 return <ImportFormView org={org} listHref={listHref} handleAction={handleCsv}/>;
}
export function ImportFormView({org,handleAction,listHref}:{org:string;handleAction:typeof handleCsv;listHref?:string}) {
 const reviewHeading=useRef<HTMLHeadingElement>(null);
 const fileInput=useRef<HTMLInputElement>(null);
 const fileErrorId=useId();
 const [fileError,setFileError]=useState<string|null>(null);
 const [selectedFile,setSelectedFile]=useState<{name:string;size:number}|null>(null);
 const fileName=selectedFile?.name ?? '';
 const [fileVersion,setFileVersion]=useState(0);
 const [state,action,pending]=useActionState(async (previous:LocalImportState,form:FormData):Promise<LocalImportState> => {
  const result=await handleAction(previous,form);
  return {...result,reviewVersion:String(form.get('review_version'))};
 },initialImportState as LocalImportState);
 const [operation,setOperation]=useState<'preview'|'commit'>('preview');
 const errorRows=groupImportIssues(state.errors);
 const registered=state.stage==='success' && state.reviewVersion===String(fileVersion);
 const hasCurrentReview=state.stage==='preview' && state.reviewVersion===String(fileVersion);
 useEffect(()=>{
  if(hasCurrentReview && !pending && operation==='preview') reviewHeading.current?.focus();
 },[hasCurrentReview,pending,operation,state]);
 const hasUnfinishedImport=!registered && (Boolean(fileName) || hasCurrentReview || pending);
 function changeFile(file?:File) {
  setSelectedFile(file ? {name:file.name,size:file.size} : null);
  setFileError(file ? patentImportFileError(file) : null);
  setFileVersion(version=>version+1);
 }
 function resetImport() {
  if(fileInput.current) fileInput.current.value='';
  changeFile();
 }
 const chooseFile=()=>fileInput.current?.click();
 return <><form action={action} onSubmit={()=>setOperation('preview')}><input type="hidden" name="organization" value={org}/><input type="hidden" name="operation" value="preview"/><input type="hidden" name="review_version" value={fileVersion}/><label>CSV 또는 XLSX 파일<input ref={fileInput} name="file" type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required disabled={pending} aria-invalid={Boolean(fileError)} aria-describedby={fileError ? fileErrorId : undefined} onChange={event=>changeFile(event.currentTarget.files?.[0])}/></label><button type="submit" disabled={pending || Boolean(fileError)}>{pending&&operation==='preview'?'파일 검토 중...':'파일 검토'}</button></form>
 {fileError && <p className="form-message" id={fileErrorId} role="alert">{fileError}</p>}
 {fileName && !registered && <div className="patent-actions">
  <p className="legal-event-note">작업 중인 파일 <strong>{fileName}</strong>{selectedFile && <> · {selectedFile.size.toLocaleString('ko-KR')}바이트 / {maxPatentImportKilobytes}KB</>}</p>
  <button type="button" className="asset-overview-link" disabled={pending} onClick={resetImport}>가져오기 초기화</button>
 </div>}
 {fileName && !fileError && state.stage==='preview' && state.reviewVersion!==String(fileVersion) && <p role="status">파일이 변경되었습니다. 등록하려면 선택한 파일을 다시 검토해 주세요.</p>}
 {state.stage==='preview' && state.reviewVersion===String(fileVersion) && !(pending&&operation==='preview') && <section><h2 ref={reviewHeading} className="asset-list-results" tabIndex={-1}>검토 결과</h2><p>{state.count ?? state.rows.length}건 · 오류 {state.errors.length}건{errorRows.size>0 && ` · 오류가 있는 데이터 행 ${errorRows.size}개`}</p><ImportPreview key={fileVersion} rows={state.rows} errors={state.errors} issues={errorRows}
  chooseFile={chooseFile} pending={pending}/>{state.errors.length===0 && <form action={action} onSubmit={()=>setOperation('commit')}><input type="hidden" name="organization" value={org}/><input type="hidden" name="operation" value="commit"/><input type="hidden" name="review_version" value={fileVersion}/><input type="hidden" name="rows" value={JSON.stringify(state.rows)}/><p>등록을 누르면 미리보기 필터로 가려진 행을 포함해 검토한 전체 {state.rows.length}건이 저장됩니다.</p><button type="submit" disabled={pending}>{pending&&operation==='commit'?'등록 중...':'확인 후 등록'}</button></form>}</section>}
 <UnsavedChangesStatus active={hasUnfinishedImport}/>
 {pending && <p role="status">{operation==='preview'?'파일을 검토하고 있습니다.':'특허를 등록하고 있습니다.'} 잠시만 기다려 주세요.</p>}
 {state.stage==='error' && state.reviewVersion===String(fileVersion) && <ImportErrors key={fileVersion} errors={state.errors} chooseFile={chooseFile} pending={pending}/>}{registered && <section aria-label="특허 파일 등록 완료">
  <p className="form-message" role="status">{state.count}건의 특허를 등록했습니다.</p>
  <div className="patent-actions">
   {listHref && <Link className="asset-overview-link" href={listHref} prefetch={false}>특허 목록 결과로</Link>}
   <button className="asset-overview-link" type="button" onClick={chooseFile}>다음 파일 선택</button>
  </div>
 </section>}</>;
}
