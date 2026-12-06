import '../../../../../src/app/workspace-lightning.css';
import '../../../../../src/app/account/organizations/[id]/patents/import/import-workspace.css';
import {ImportFormView} from '../../../../../src/app/account/organizations/[id]/patents/import/import-form';
import type {ImportState} from '../../../../../src/app/account/organizations/[id]/patents/import/state';
import {parsePatentCsv,validateRows} from '../../../../../src/lib/patents/csv-import';

async function mockReview(previous:ImportState,form:FormData):Promise<ImportState> {
 'use server';
 if(form.get('operation')==='review_rows'){
  const parsed=validateRows(JSON.parse(String(form.get('rows'))));
  return {stage:'preview',...parsed,locations:previous.locations,count:parsed.rows.length,editedReviewAccepted:true};
 }
 if(form.get('operation')==='commit')return {stage:'success',rows:[],errors:[],count:previous.rows.length};
 const file=form.get('file');
 if(!(file instanceof File))return {stage:'error',rows:[],errors:['파일 없음']};
 const parsed=parsePatentCsv(await file.text());
 return {stage:'preview',...parsed,count:parsed.rows.length};
}
export default function Page(){
 return <div className="workspace"><div className="workspace-content"><main className="auth-page"><div className="auth-card patent-card">
  <h1>특허 일괄 등록 · 가상 데이터</h1>
  <ImportFormView org="fixture-only" handleAction={mockReview}/>
 </div></main></div></div>;
}
