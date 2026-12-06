import '../revenue-history.css';
import Link from '@/components/navigation-link';
import { notFound } from 'next/navigation';
import { LoadError } from '@/components/load-error';
import { EmptyState } from '@/components/empty-state';
import { productDetailContext, productListQuery, productReturnContext } from '@/domain/products/revenue-filter';
import { productYear } from '@/domain/products/validation';
import { patentAccess } from '@/lib/patents/access';
import {
 isSelfReview,reviewAppliesToCurrent,reviewHistoryPage,reviewHistoryPageSize,reviewStatusLabel,
 revenueReviewHistoryParams,revenueReviewHistoryStatus,revenueReviewHistoryStatuses,revenueReviewLastPage,
} from '@/domain/products/revenue-review-history';
import { RevenueReviewSnapshotComparison } from './snapshot-difference';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Review={id:string;requester_id:string;reviewer_id:string|null;product_name:string;revenue_year:number;revenue_amount:number;revenue_currency:string;revenue_revision:number;evidence:string;status:string;review_note:string|null;created_at:string;reviewed_at:string|null};
const date=(value:string)=>new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'}).format(new Date(value));
const amount=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2});
export default async function RevenueReviewHistory({params,searchParams}:{params:Promise<{id:string;productId:string}>;searchParams:Promise<{page?:string|string[];year?:string|string[];status?:string|string[];return_query?:string;return_revenue?:string;return_options?:string;return_page?:string}>}) {
 const {id,productId}=await params;if(!uuid.test(productId))notFound();
 const {supabase,organization}=await patentAccess(id),flags=await searchParams,page=reviewHistoryPage(flags.page),size=reviewHistoryPageSize;
 const {data:product,error:productError}=await supabase.from('product_assets')
  .select('id,name,revenue_revision,revenue_year,revenue_amount,revenue_currency').eq('organization_id',id).eq('id',productId).maybeSingle();
 if(productError)return <main className="auth-page"><LoadError message="제품 정보를 불러오지 못했습니다."/></main>;
 if(!product)notFound();
 const year=productYear(flags.year),filter=revenueReviewHistoryStatus(flags.status);
 function reviews(head=false){
  let request=supabase.from('product_revenue_reviews')
   .select('id,requester_id,reviewer_id,product_name,revenue_year,revenue_amount,revenue_currency,revenue_revision,evidence,status,review_note,created_at,reviewed_at',{count:'exact',head})
   .eq('organization_id',id).eq('product_id',productId);
  if(year!==null)request=request.eq('revenue_year',year);
  if(filter)request=request.eq('status',filter);
  return request;
 }
 const result=await reviews().order('created_at',{ascending:false}).order('id',{ascending:false}).range((page-1)*size,page*size-1);
 const recovery=result.status===416&&page>1?await reviews(true):null;
 const {error,count}=recovery??result;
 const rows=(result.data??[]) as Review[];
 const last=revenueReviewLastPage(count??0);
 const base=`/account/organizations/${id}/products/${productId}`;
 const context=productReturnContext(flags.return_query,flags.return_revenue,flags.return_page,flags.return_options);
 const returnParams=productDetailContext(context.q,context.filter,String(context.page),context.options);
 const returnSearch=returnParams.toString();
 const detailHref=`${base}${returnSearch?`?${returnSearch}`:''}#${year===null?'revenue-review':'annual-revenue'}`;
 const listHref=`/account/organizations/${id}/products${productListQuery(context.q,context.filter,context.page,context.options)}`;
 const historyHref=(nextPage:number)=>`?${revenueReviewHistoryParams(returnParams,year,filter,nextPage)}`;
 const clearHref=`?${revenueReviewHistoryParams(returnParams,null,'')}`;
 return <main className="auth-page"><div className="auth-card patent-card">
  <p className="eyebrow">REVENUE REVIEW HISTORY</p>
  <h1>{year===null?'매출 검토 이력':`${year}년 매출 검토 이력`}</h1>
  <p>{organization.name} · {product.name}</p>
  <p>요청 당시의 매출 정보와 제출 근거, 운영자 의견을 확인합니다. 검토는 외부 감사나 매출액의 확정을 의미하지 않습니다.</p>
  <div className="patent-actions"><Link className="asset-overview-link" href={detailHref}>제품 상세로</Link><Link className="asset-overview-link" href={listHref}>제품 목록으로</Link></div>
  <form key={`${year??''}:${filter}`} method="get" action={base+'/review-history'} className="pavis-revenue-history-filters" aria-label="매출 검토 이력 검색">
   {[...returnParams].map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
   <label>검토 대상 연도<input name="year" type="number" inputMode="numeric" min={1800} max={2100} step={1} placeholder="전체 연도" defaultValue={year??''}/></label>
   <label>검토 상태<select name="status" defaultValue={filter}><option value="">전체 상태</option>
    {revenueReviewHistoryStatuses.map(value=><option key={value} value={value}>{reviewStatusLabel(value)}</option>)}
   </select></label>
   <button type="submit">필터 적용</button>
   {(year!==null||filter)&&<Link className="asset-overview-link" href={clearHref}>검토 필터 초기화</Link>}
  </form>
  {error||count===null?<LoadError message="매출 검토 이력을 불러오지 못했습니다."/>:<>
   <p role="status">{year!==null||filter?'검색 결과':'총'} {count.toLocaleString('ko-KR')}건 · 최근 요청순 · 한국 시간</p>
   {rows.length?<div className="revenue-history-list">{rows.map(row=>{
    const current=reviewAppliesToCurrent(row.revenue_revision,product.revenue_revision);
    return <article className="revenue-history-item" key={row.id}>
     <div className="revenue-history-heading"><h2>{reviewStatusLabel(row.status)}</h2><span className={current?'revenue-history-current':'revenue-history-previous'}>{current?'현재 제품 정보':'이전 제품 정보'}</span></div>
     <p><strong>제출 당시 제품명:</strong> {row.product_name}</p>
     <p><strong>제출 당시 매출:</strong> {row.revenue_year}년 · {amount.format(row.revenue_amount)} {row.revenue_currency}</p>
     <p><strong>요청:</strong> {date(row.created_at)}{row.reviewed_at&&<> · <strong>검토:</strong> {date(row.reviewed_at)}</>}</p>
     <p className="revenue-history-text"><strong>제출 근거:</strong> {row.evidence}</p>
     {row.review_note&&<p className="revenue-history-text"><strong>운영자 의견:</strong> {row.review_note}</p>}
     {isSelfReview(row.requester_id,row.reviewer_id)&&<p>제출자 본인이 운영자로 검토한 기록입니다.</p>}
     {!current&&<>
      <p>제품명 또는 매출이 변경되어 이 기록은 현재 정보에 적용되지 않습니다.</p>
      <RevenueReviewSnapshotComparison submitted={{name:row.product_name,revenue_year:row.revenue_year,revenue_amount:row.revenue_amount,revenue_currency:row.revenue_currency}} current={product}/>
     </>}
    </article>;
   })}</div>:count>0?<EmptyState title="이 페이지에 검토 이력이 없습니다" description="검색 조건을 유지한 채 마지막 페이지를 확인해 주세요." action={{href:historyHref(last),label:`${last}페이지로 돌아가기`}}/>
    :year!==null||filter?<EmptyState title="검토 조건에 맞는 이력이 없습니다" description="연도나 상태를 바꿔 보세요." action={{href:clearHref,label:'전체 검토 이력'}}/>
    :<EmptyState title="아직 검토 이력이 없습니다" description="제품 상세에서 매출 근거를 제출해 검토를 요청할 수 있습니다." action={{href:detailHref,label:'제품 상세로'}}/>}
   {rows.length>0&&last>1&&<nav className="patent-pagination" aria-label="매출 검토 이력 페이지">
    {page>1&&<Link rel="prev" href={historyHref(page-1)}>이전</Link>}
    <span aria-current="page">{page} / {last}페이지</span>
    {page<last&&<Link rel="next" href={historyHref(page+1)}>다음</Link>}
   </nav>}
   {count>reviewHistoryPageSize*1000&&<p>표시 가능한 페이지 한도입니다. 연도나 상태로 결과를 좁혀 주세요.</p>}
  </>}
 </div></main>;
}
