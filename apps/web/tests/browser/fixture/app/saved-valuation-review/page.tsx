import '../../../../../src/app/workspace-lightning.css';
import { SavedReviewCard,SavedReviewFilters,SavedReviewPagination } from '../../../../../src/app/account/organizations/[id]/valuations/saved-review-tools';
import { parseSavedReview,savedReviewOriginValue } from '../../../../../src/lib/valuations/saved-review';

export default async function Page({searchParams}:{searchParams:Promise<Record<string,string>>}){
 const flags=await searchParams,view=parseSavedReview(flags),context=view??parseSavedReview({})!;
 const path='/saved-valuation-review';
 const count=context.status==='draft'?26:52;
 const rows=[
  {id:'bb000000-0000-4000-8000-000000000001',title:'재가열 면 식감 보존 공정',date:'2026-11-20',status:'draft',value:'정성 가중 평균 3.80 / 5',meta:'기본 모델 · qualitative-v1'},
  {id:'bb000000-0000-4000-8000-000000000002',title:'유통 중 소스 성상 안정화',date:'2026-11-12',status:'final',value:'정성 가중 평균 4.15 / 5',meta:'기본 모델 · qualitative-v1'},
 ].filter(row=>context.status==='all'||row.status===context.status);
 return <div className="workspace"><div className="workspace-content"><main className="auth-page"><div className="auth-card patent-card">
  <p>가상 테스트 데이터</p><h1>특허 정성평가</h1><h2 id="valuation-records">평가 기록</h2>
  <SavedReviewFilters path={path} view={context} invalid={!view}/>
  {view&&<><SavedReviewPagination path={path} view={context} count={count} length={rows.length} label="정성평가 기록 페이지"/>
  <ul className="audit-list" aria-label="정성평가 검색 결과">{rows.map(row=><SavedReviewCard key={row.id} {...row}
   detailsLabel="정성평가 상세" href={path+'/detail?'+new URLSearchParams({from_list:savedReviewOriginValue(view)})}
   notes={<p>합성 평가 근거</p>} draftActions={row.status==='draft'?<button type="button">초안 삭제</button>:undefined}/>)}</ul></>}
 </div></main></div></div>;
}
