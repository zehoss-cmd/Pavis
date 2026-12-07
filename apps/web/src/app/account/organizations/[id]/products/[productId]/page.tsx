import './revenue-history.css';
import { AssetActivity,AssetViewRecorder } from '@/components/asset-activity';
import { LastAssetSaveValue } from '@/components/last-asset-save';
import type { LastAssetSave } from '@/lib/activity/asset-activity';
import { assetListResultsAnchor } from '@/components/asset-list-results';
import styles from './section-nav.module.css';
import Link from '@/components/navigation-link';
import { notFound } from 'next/navigation';
import { patentAccess } from '@/lib/patents/access';
import { ConfirmSubmit } from '@/components/confirm-submit';
import { LoadError } from '@/components/load-error';
import { productYear, type Product } from '@/domain/products/validation';
import { ProductForm } from '../form';
import { deleteProduct } from '../actions';
import { AnnualRevenue, type AnnualRevenueRow } from './annual-revenue';
import { ProductPatentLinks } from './patent-links';
import { ValuationReadiness } from './valuation-readiness';
import { RevenueReview, currentReviewStatus, loadLatestRevenueReview } from './revenue-review';
import { productDetailContext, productListQuery, productReturnContext } from '@/domain/products/revenue-filter';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export default async function ProductDetail({params,searchParams}:{params:Promise<{id:string;productId:string}>;searchParams:Promise<{saved?:string;edit_key?:string;revenue_edit_year?:string;error?:string;review_requested?:string;review_error?:string;return_revenue?:string;return_query?:string;return_options?:string;return_page?:string;asset_field?:string|string[];asset_query?:string|string[];choice_page?:string|string[];linked_page?:string|string[];linked?:string;unlinked?:string;link_error?:string}>}) {
 const {id,productId}=await params;if(!uuid.test(productId))notFound();
 const {supabase,organization,canWrite,canReadValuation,canAudit}=await patentAccess(id),flags=await searchParams;
 const {data,error}=await supabase.from('product_assets').select('id,record_number,updated_at,name,launch_year,revenue_year,revenue_amount,revenue_currency,revenue_revision').eq('organization_id',id).eq('id',productId).maybeSingle();
 if(error)return <main className="auth-page"><LoadError message="제품 정보를 불러오지 못했습니다."/></main>;
 if(!data)notFound();const product=data as Product,previousYear=Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',year:'numeric'}).format(new Date()))-1;
 const context=productReturnContext(flags.return_query,flags.return_revenue,flags.return_page,flags.return_options);
 const countLinks=()=>supabase.from('product_patent_links').select('patent_id',{count:'exact',head:true}).eq('organization_id',id).eq('product_id',productId);
 const auditRef={org:id,kind:'product' as const,asset:productId};
 const [review,linked,missing,annual,lastSave]=await Promise.all([
  loadLatestRevenueReview(supabase,id,productId),
  countLinks(),
  countLinks().is('contribution_rate',null),
  supabase.from('product_annual_revenue').select('revenue_year,revenue_amount,revenue_currency,revenue_revision,review_status')
   .eq('organization_id',id).eq('product_id',productId).order('revenue_year',{ascending:false}),
  supabase.rpc('asset_last_saved',{p_org:id,p_kind:auditRef.kind,p_asset:productId}).maybeSingle(),
 ]);
 const draftRevenue=canWrite?annual.data?.find(row=>row.revenue_year===productYear(flags.revenue_edit_year)):undefined;
 const listHref=`/account/organizations/${id}/products${productListQuery(context.q,context.filter,context.page,context.options)}${assetListResultsAnchor}`;
 return <main className="auth-page"><div className="auth-card patent-card"><AssetViewRecorder {...auditRef}/><p className="eyebrow">PRODUCT DETAIL</p><h1>{product.name}</h1><Link className="asset-overview-link" href={listHref}>제품 목록 결과로</Link><p>레코드 식별번호: <span data-testid="asset-record-number">{data.record_number}</span></p><p>{organization.name} · 출시 {product.launch_year?`${product.launch_year}년`:'미입력'}</p><p>{product.revenue_amount!==null?`${product.revenue_year}년 매출 ${new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2}).format(product.revenue_amount)} ${product.revenue_currency}`:'매출 미입력'}</p><p className="asset-activity-notice">이 상세 화면의 열람은 조직 관리자용 활동 이력에 기록됩니다.</p><p>최종 수정: <LastAssetSaveValue record={lastSave.data as LastAssetSave|null} failed={!!lastSave.error} canAudit={canAudit}/></p>{flags.saved&&<p className="form-message" role="status">제품 정보를 저장했습니다.</p>}{flags.error&&<p className="form-message" role="alert">{flags.error==='linked'?'연결된 특허가 있습니다. 제품을 삭제하려면 먼저 특허 연결을 해제해 주세요.':'삭제하지 못했습니다. 권한과 상태를 확인해 주세요.'}</p>}<nav className={styles.links} aria-label="제품 상세 바로가기">
   <a href="#valuation-readiness">가치평가 준비</a>
   <a href="#annual-revenue">연도별 매출</a>
   <a href="#revenue-review">매출 검토</a>
   <a href="#product-patents">관련 특허</a>
   {canAudit && <a href="#asset-activity">활동 이력</a>}
   {canWrite && <a href="#edit-product">정보 수정</a>}
 </nav><ValuationReadiness revenueYear={product.revenue_year} hasRevenue={product.revenue_amount!==null} previousYear={previousYear} reviewStatus={currentReviewStatus(review,data.revenue_revision)} linkedCount={linked.error?null:linked.count} missingCount={missing.error?null:missing.count} canWrite={canWrite} valuationHref={canReadValuation?`/account/organizations/${id}/valuations`:undefined}/><AnnualRevenue org={id} product={product} revision={data.revenue_revision} rows={(annual.data??[]) as AnnualRevenueRow[]} failed={!!annual.error} canWrite={canWrite} context={context}/><RevenueReview org={id} product={product.id} revision={data.revenue_revision} hasRevenue={product.revenue_amount!==null} canWrite={canWrite} review={review} context={context} flags={flags}/><ProductPatentLinks org={id} product={product.id} canWrite={canWrite} supabase={supabase} flags={flags} returnSearch={productDetailContext(context.q,context.filter,String(context.page),context.options).toString()}/>{canAudit&&<AssetActivity key={productId} reference={auditRef}/>}{canWrite&&<><h2 id="edit-product">정보 수정</h2><ProductForm key={(draftRevenue?.revenue_year??'current')+':'+(flags.edit_key??'initial')} org={id} product={product} revenue={draftRevenue} previousYear={previousYear} returnRevenue={context.filter} returnQuery={context.q} returnPage={context.page} returnOptions={context.options}/><form action={deleteProduct}><input type="hidden" name="organization" value={id}/><input type="hidden" name="product" value={product.id}/><ConfirmSubmit message={`제품 “${product.name}”을 삭제할까요? 삭제 후 30일 동안 휴지통에서 복구할 수 있습니다. 연결된 특허가 있으면 먼저 연결을 해제해 주세요.`}>제품 삭제</ConfirmSubmit></form></>}<Link href={listHref}>제품 목록으로</Link></div></main>;
}
