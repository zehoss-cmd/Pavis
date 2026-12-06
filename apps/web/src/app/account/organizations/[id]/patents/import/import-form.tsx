'use client';
import './import-workspace.css';
import { useActionState, useEffect, useId, useRef, useState, useSyncExternalStore, type DragEvent } from 'react';
import { UnsavedChangesStatus } from '@/components/unsaved-changes-status';
import { maxPatentImportKilobytes, patentImportFileError } from '@/lib/patents/import-file';
import Link from '@/components/navigation-link';
import { ImportPreview } from './import-preview';
import type {PatentCsvRow} from '@/lib/patents/csv-import';
import { groupImportIssues } from './import-review-issues';
import { ImportErrors } from './import-errors';
import { handleCsv } from './actions';
import { initialImportState } from './state';
import { importWorkflow, type LocalImportState } from './import-workflow';
const subscribeToHydration=()=>()=>{};
const isHydrated=()=>true;
const isServer=()=>false;
export function ImportForm({org,listHref}:{org:string;listHref:string}) {
 return <ImportFormView org={org} listHref={listHref} handleAction={handleCsv}/>;
}
export function ImportFormView({org,handleAction,listHref}:{org:string;handleAction:typeof handleCsv;listHref?:string}) {
 const hydrated=useSyncExternalStore(subscribeToHydration,isHydrated,isServer);
 const reviewHeading=useRef<HTMLHeadingElement>(null);
 const completionHeading=useRef<HTMLHeadingElement>(null);
 const [resetMessage,setResetMessage]=useState('');
 const [readyFile,setReadyFile]=useState(false);
 const [dragActive,setDragActive]=useState(false);
 const [dropError,setDropError]=useState('');
 const fileInput=useRef<HTMLInputElement>(null);
 const fileErrorId=useId();
 const [fileError,setFileError]=useState<string|null>(null);
 const [selectedFile,setSelectedFile]=useState<{name:string;size:number}|null>(null);
 const fileName=selectedFile?.name ?? '';
 const [draft,setDraft]=useState<PatentCsvRow[]|null>(null);
 const [fileVersion,setFileVersion]=useState(0);
 const [state,action,pending]=useActionState(async (previous:LocalImportState,form:FormData):Promise<LocalImportState> => {
  const result=await handleAction(previous,form);
  if(form.get('operation')==='review_rows'&&result.stage==='preview'&&result.editedReviewAccepted===true)setDraft(null);
  return {...result,reviewVersion:String(form.get('review_version'))};
 },initialImportState as LocalImportState);
 const [operation,setOperation]=useState<'preview'|'review_rows'|'commit'>('preview');
 const errorRows=groupImportIssues(state.errors);
 const {registered,hasCurrentReview,canCommit}=importWorkflow(state,fileVersion);
 useEffect(()=>{
  if(hasCurrentReview && !pending && operation!=='commit') reviewHeading.current?.focus();
 },[hasCurrentReview,pending,operation,state]);
 useEffect(()=>{
  if(registered && !pending) completionHeading.current?.focus();
 },[registered,pending]);
 const hasUnfinishedImport=!registered && (Boolean(fileName) || hasCurrentReview || pending);
 function changeFile(file?:File) {
  setDraft(null);
  setResetMessage('');
  setDropError('');
  setReadyFile(Boolean(file));
  setSelectedFile(file ? {name:file.name,size:file.size} : null);
  setFileError(file ? patentImportFileError(file) : null);
  setFileVersion(version=>version+1);
 }
 function resetImport() {
  if(fileInput.current) fileInput.current.value='';
  changeFile();
  setResetMessage('파일 선택과 검토 결과를 초기화했습니다.');
  fileInput.current?.focus();
 }
 const chooseFile=()=>fileInput.current?.click();
 function dropFile(event:DragEvent<HTMLDivElement>) {
  event.preventDefault();
  setDragActive(false);
  if(!hydrated || pending || !fileInput.current) return;
  const files=event.dataTransfer.files;
  if(!files.length) return;
  if(files.length!==1) {
   setDropError('파일은 한 번에 하나만 놓아 주세요.');
   return;
  }
  try {
   fileInput.current.files=files;
   changeFile(fileInput.current.files?.[0]);
  } catch {
   setDropError('이 브라우저에서는 파일을 끌어 놓을 수 없습니다. 파일 선택 버튼을 이용해 주세요.');
  }
 }
 return <><form action={action} onSubmit={()=>{setOperation('preview');setReadyFile(false);setDropError('');}}>
  <input type="hidden" name="organization" value={org}/><input type="hidden" name="operation" value="preview"/><input type="hidden" name="review_version" value={fileVersion}/>
  <div className="reg-file-drop" data-drag-active={dragActive}
   onDragOver={event=>{
    if(!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect=!hydrated||pending?'none':'copy';
    if(hydrated&&!pending) setDragActive(true);
   }} onDragLeave={event=>{
    if(!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragActive(false);
   }} onDrop={dropFile}>
   <p>이곳에 파일을 끌어 놓거나 아래에서 선택하세요.</p>
   <label>CSV 또는 XLSX 파일<input ref={fileInput} name="file" type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required disabled={!hydrated||pending} aria-invalid={Boolean(fileError)} aria-describedby={fileError ? `${fileErrorId} ${fileErrorId}-help` : `${fileErrorId}-help`} onChange={event=>changeFile(event.currentTarget.files?.[0])}/></label>
   <p id={`${fileErrorId}-help`}>CSV 또는 Excel(.xlsx) 파일 · 최대 {maxPatentImportKilobytes}KB</p>
  </div>
  <button type="submit" disabled={pending || !readyFile || Boolean(fileError)}>{pending&&operation==='preview'?'파일 검토 중...':'파일 검토'}</button>
 </form>
 {dropError && <p className="form-message" role="alert">{dropError}</p>}
 {resetMessage && <p role="status">{resetMessage}</p>}
 {readyFile && !fileError && !pending && <p role="status">검토할 파일이 준비되었습니다.</p>}
 {fileError && <p className="form-message" id={fileErrorId} role="alert">{fileError}</p>}
 {fileName && !registered && <div className="patent-actions">
  <p className="legal-event-note">작업 중인 파일 <strong>{fileName}</strong> · {fileName.split('.').at(-1)?.toUpperCase()}{selectedFile && <> · {selectedFile.size.toLocaleString('ko-KR')}바이트 / {maxPatentImportKilobytes}KB</>}</p>
  <button type="button" className="asset-overview-link" disabled={pending} onClick={resetImport}>가져오기 초기화</button>
 </div>}
 {fileName && !fileError && state.stage==='preview' && state.reviewVersion!==String(fileVersion) && <p role="status">파일이 변경되었습니다. 등록하려면 선택한 파일을 다시 검토해 주세요.</p>}
 {state.stage==='preview' && state.reviewVersion===String(fileVersion) && !(pending&&operation==='preview') && <section><h2 ref={reviewHeading} className="asset-list-results" tabIndex={-1}>검토 결과</h2><p>{state.count ?? state.rows.length}건 · 오류 {state.errors.length}건{errorRows.size>0 && ` · 오류가 있는 데이터 행 ${errorRows.size}개`}</p>{draft&&<p role="status">미리보기에서 수정했습니다. 아래 오류는 수정 전의 검토 결과입니다. 등록 전 다시 검토해 주세요.</p>}
 <ImportPreview key={fileVersion} rows={draft??state.rows} errors={state.errors} issues={errorRows} locations={state.locations}
  chooseFile={chooseFile} pending={pending} onEdit={(index,row)=>setDraft(current=>(current??state.rows).map((item,position)=>position===index?row:item))}/>
 {(draft||state.errors.length>0)&&state.rows.length>0&&<form action={action} onSubmit={()=>setOperation('review_rows')}>
  <input type="hidden" name="organization" value={org}/><input type="hidden" name="operation" value="review_rows"/>
  <input type="hidden" name="review_version" value={fileVersion}/><input type="hidden" name="rows" value={JSON.stringify(draft??state.rows)}/>
  <button type="submit" disabled={pending}>수정한 행 다시 검토</button>
 </form>}
 {canCommit&&!draft && <form action={action} onSubmit={()=>setOperation('commit')}><input type="hidden" name="organization" value={org}/><input type="hidden" name="operation" value="commit"/><input type="hidden" name="review_version" value={fileVersion}/><input type="hidden" name="rows" value={JSON.stringify(state.rows)}/><p><strong>{fileName}</strong> · 등록을 누르면 미리보기 필터로 가려진 행을 포함해 검토한 전체 {state.rows.length}건이 저장됩니다.</p><button type="submit" disabled={pending}>{pending&&operation==='commit'?'등록 중...':'확인 후 등록'}</button></form>}</section>}
 <UnsavedChangesStatus active={hasUnfinishedImport}/>
 {pending && <p role="status">{operation==='preview'?'파일을 검토하고 있습니다.':operation==='review_rows'?'수정한 행과 중복 여부를 확인하고 있습니다.':'특허를 등록하고 있습니다.'} 잠시만 기다려 주세요.</p>}
 {state.stage==='error' && state.reviewVersion===String(fileVersion) && <ImportErrors key={fileVersion} errors={state.errors} chooseFile={chooseFile} pending={pending}/>}{registered && <section aria-label="특허 파일 등록 완료">
  <h2 ref={completionHeading} className="asset-list-results" tabIndex={-1}>등록 완료</h2>
  <p className="form-message" role="status">{state.count}건의 특허를 등록했습니다.</p>
  {fileName && <p>처리한 파일 <strong>{fileName}</strong></p>}
  <div className="patent-actions">
   {listHref && <Link className="asset-overview-link" href={listHref} prefetch={false}>특허 목록 결과로</Link>}
   <button className="asset-overview-link" type="button" onClick={chooseFile}>다음 파일 선택</button>
  </div>
 </section>}</>;
}
