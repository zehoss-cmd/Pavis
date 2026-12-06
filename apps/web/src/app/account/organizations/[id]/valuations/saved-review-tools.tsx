import type { ReactNode } from 'react';
import Link from '@/components/navigation-link';
import { SubmitButton } from '@/components/submit-button';
import { savedReviewAnchor,savedReviewHref,savedReviewPages,savedReviewQuery,type SavedReviewContext } from '@/lib/valuations/saved-review';
import './saved-review.css';

export function SavedReviewFilters({path,view,invalid}:{path:string;view:SavedReviewContext;invalid:boolean}){
 const picker=savedReviewQuery(view,1,{filters:false});
 const reset=path+'?'+picker+'#valuation-records';
 return <section aria-labelledby="saved-review-filter">
  <h3 id="saved-review-filter">저장 평가 검색</h3>
  {invalid&&<p className="form-message" role="alert">상태 또는 기준일 범위를 확인해 주세요. 시작일은 종료일 이후일 수 없습니다.</p>}
  <form key={view.status+view.from+view.to} className="portfolio-asset-search" action={path+'#valuation-records'} method="get">
   {[...picker].map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
   <label>평가 상태<select name="record_status" defaultValue={view.status}>
    <option value="all">전체 상태</option><option value="draft">초안</option><option value="final">확정</option>
   </select></label>
   <label>기준일 시작<input type="date" name="record_from" defaultValue={view.from}/></label>
   <label>기준일 종료<input type="date" name="record_to" defaultValue={view.to}/></label>
   <SubmitButton>평가 검색</SubmitButton><Link href={reset}>평가 검색 초기화</Link>
  </form>
 </section>;
}
export function SavedReviewPagination({path,view,count,length,label}:{path:string;view:SavedReviewContext;count:number;length:number;label:string}){
 const {last,capped,start,end}=savedReviewPages(view.page,count,length);
 const current=view.page;
 return <>
  <p role="status">검색 결과 전체 {count.toLocaleString('ko-KR')}건{length>0&&` · ${start}–${end}번째 표시`}</p>
  {last>1&&<nav className="patent-pagination" aria-label={label}>
   {current>1&&<><Link href={savedReviewHref(view,1)}>첫 페이지</Link><Link href={savedReviewHref(view,current-1)} rel="prev">이전</Link></>}
   <span aria-current="page">{current} / {last}페이지</span>
   {current<last&&<><Link href={savedReviewHref(view,current+1)} rel="next">다음</Link><Link href={savedReviewHref(view,last)}>마지막 페이지</Link></>}
   <form method="get" action={path+'#valuation-records'} className="patent-actions asset-page-jump">
    {[...savedReviewQuery(view,1)].map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
    <label>평가 기록 페이지 번호<input key={current} name="page" type="number" inputMode="numeric" min={1} max={last} step={1} defaultValue={current} required/></label>
    <button type="submit">이동</button>
   </form>
  </nav>}
  {capped&&<p>표시할 수 있는 페이지 한도에 도달했습니다. 기준일이나 상태를 좁혀 주세요.</p>}
 </>;
}
export function SavedReviewCard({id,title,date,status,value,meta,href,detailsLabel,notes,draftActions,exportAction}:{
 id:string;title:string;date:string;status:string;value:string;meta?:string;href:string;
 detailsLabel:string;notes:ReactNode;draftActions?:ReactNode;exportAction?:ReactNode;
}){
 return <li id={savedReviewAnchor(id)} className="pavis-saved-review-card">
  <strong>{title}</strong>
  <div className="pavis-saved-review-facts"><time dateTime={date}>{date}</time><span aria-hidden="true">·</span><span className="pavis-saved-review-status">{status==='final'?'확정':'초안'}</span></div>
  <p className="pavis-saved-review-value">{value}{meta&&<small> · {meta}</small>}</p>
  <Link href={href} className="asset-overview-link">{detailsLabel}</Link>
  <details className="pavis-saved-review-disclosure"><summary>평가 근거 펼치기</summary><div>{notes}</div></details>
  {(draftActions||exportAction)&&<details className="pavis-saved-review-disclosure"><summary>{draftActions?(exportAction?'초안 관리 및 내려받기':'초안 관리'):'내려받기'}</summary>
   <div>{exportAction}{draftActions}</div>
  </details>}
 </li>;
}
