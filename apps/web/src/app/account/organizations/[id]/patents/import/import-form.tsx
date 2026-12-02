'use client';
import { useActionState, useEffect, useId, useRef, useState } from 'react';
import { UnsavedChangesStatus } from '@/components/unsaved-changes-status';
import { maxPatentImportKilobytes, patentImportFileError } from '@/lib/patents/import-file';
import Link from '@/components/navigation-link';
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
 const [onlyErrors,setOnlyErrors]=useState(false);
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
 const rowsId=useId();
 const rowId=(index:number)=>`${rowsId}-import-row-${index}`;
 const showOnlyErrors=onlyErrors&&errorRows.size>0;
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
  setOnlyErrors(false);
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
 {state.stage==='preview' && state.reviewVersion===String(fileVersion) && !(pending&&operation==='preview') && <section><h2 ref={reviewHeading} className="asset-list-results" tabIndex={-1}>검토 결과</h2><p>{state.count ?? state.rows.length}건 · 오류 {state.errors.length}건{errorRows.size>0 && ` · 오류가 있는 데이터 행 ${errorRows.size}개`}</p>{state.errors.length>0 && <ImportErrors key={fileVersion} rowAnchor={index=>index<state.rows.length ? rowId(index) : undefined} errors={state.errors} chooseFile={chooseFile} pending={pending}/>}{state.rows.length>0 && <>{errorRows.size>0&&<label><input type="checkbox" checked={showOnlyErrors} onChange={event=>setOnlyErrors(event.target.checked)}/> 오류 행만 보기 ({errorRows.size}건)</label>}<p className="table-scroll-hint">표를 옆으로 스크롤해 모든 항목을 확인하세요.</p><div className="import-table-wrap" role="region" aria-label="특허 가져오기 미리보기 표" tabIndex={0}><table className="import-table"><thead><tr><th scope="col">데이터 순번</th><th scope="col">발명의 명칭</th><th scope="col">국가</th><th scope="col">출원번호</th><th scope="col">공개번호</th><th scope="col">등록번호</th><th scope="col">권리자</th><th scope="col">발명자</th><th scope="col">우선일</th><th scope="col">출원일</th><th scope="col">법적 상태</th><th scope="col">출처</th><th scope="col">확인일</th></tr></thead><tbody>{state.rows.map((row,i)=>(!showOnlyErrors||errorRows.has(i))&&<tr key={i} id={rowId(i)} tabIndex={-1}><td>{i+1}{errorRows.has(i)&&' · 오류'}</td><td>{row.title}
 {errorRows.has(i) && <details><summary>이 행의 오류</summary><ul>{errorRows.get(i)?.map((message,index)=><li key={index}>{message}</li>)}</ul></details>}</td><td>{row.jurisdiction}</td><td>{row.application_number}</td><td>{row.publication_number}</td><td>{row.registration_number}</td><td>{row.rights_holder}</td><td>{row.inventors}</td><td>{row.priority_date}</td><td>{row.filing_date}</td><td>{row.legal_status}</td><td>{row.source}</td><td>{row.verified_date}</td></tr>)}</tbody></table></div></>}{state.errors.length===0 && <form action={action} onSubmit={()=>setOperation('commit')}><input type="hidden" name="organization" value={org}/><input type="hidden" name="operation" value="commit"/><input type="hidden" name="review_version" value={fileVersion}/><input type="hidden" name="rows" value={JSON.stringify(state.rows)}/><p>등록을 누르면 검토한 {state.rows.length}건이 한 번에 저장됩니다.</p><button type="submit" disabled={pending}>{pending&&operation==='commit'?'등록 중...':'확인 후 등록'}</button></form>}</section>}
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
