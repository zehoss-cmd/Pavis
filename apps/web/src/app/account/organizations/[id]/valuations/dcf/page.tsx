import { parseValuationPage, valuationPageSize, valuationMaxPage, parseAssessmentAssetQuery, assessmentAssetPageQuery } from '@/lib/valuations/pagination';
import { literalSearchPattern } from '@/lib/patents/search';
import { DraftForm } from '../draft-form';
import { LoadError } from '@/components/load-error';
import { EmptyState } from '@/components/empty-state';
import { SubmitButton } from '@/components/submit-button';
import Link from '@/components/navigation-link';
import { notFound,redirect } from 'next/navigation';
import { parseSavedReview,savedReviewPages,savedReviewOriginValue,savedReviewQuery,mergeReviewFilters,type SavedReviewSearch } from '@/lib/valuations/saved-review';
import { SavedReviewCard,SavedReviewFilters,SavedReviewPagination } from '../saved-review-tools';
import { ConfirmSubmit } from '@/components/confirm-submit';
import { patentAccess } from '@/lib/patents/access';
import { requestedAssetId, selectedRequestedAsset } from '@/lib/patents/requested-asset';
import { manageDcf, saveDcf } from './actions';
import { DcfFields } from './dcf-fields';
type RecordItem={id:string;asset_id:string;valuation_date:string;scenario:string;currency:string;years:number;base_sales:number;growth_rate:number;royalty_rate:number;contribution_rate:number;annual_cost:number;tax_rate:number;discount_rate:number;assumptions:string|null;model_version:string;result_text:string;status:string};
const scenarios:Record<string,string>={conservative:'보수',base:'기준',optimistic:'낙관'};

function Hidden({org,id,operation,page,origin}:{org:string;id?:string;operation:string;page?:number;origin?:string}) {return <><input type="hidden" name="organization" value={org}/>{id&&<input type="hidden" name="id" value={id}/>}<input type="hidden" name="operation" value={operation}/>{page&&<input type="hidden" name="page" value={page}/>} {origin&&<input type="hidden" name="from_list" value={origin}/>}</>}
export default async function DcfPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<SavedReviewSearch&{error?:string;create?:string;update?:string;delete?:string;finalize?:string}>}) {
 const {id}=await params,flags=await searchParams;const {supabase,organization,canWrite}=await patentAccess(id);if(!canWrite) notFound();
 const review=parseSavedReview(flags),reviewForm=review??parseSavedReview({asset:flags.asset,asset_query:flags.asset_query,asset_page:flags.asset_page,model:flags.model})!;
 const page=reviewForm.page,offset=(page-1)*valuationPageSize;
 const path=`/account/organizations/${id}/valuations/dcf`;
 const origin=savedReviewOriginValue(reviewForm);
 const reviewFields=()=>[...savedReviewQuery(reviewForm,1,{picker:false})].map(([name,value])=><input key={name} name={name} value={value} type="hidden"/>);
 const assetPage=parseValuationPage(flags.asset_page), assetQuery=parseAssessmentAssetQuery(flags.asset_query), assetOffset=(assetPage-1)*valuationPageSize;
 let assetsRequest=supabase.from('patent_assets').select('id,title').eq('organization_id',id);
 if(assetQuery) assetsRequest=assetsRequest.ilike('title',literalSearchPattern(assetQuery));

 function recordsRequest(head=false){
  let request=supabase.from('royalty_dcf_assessments').select('id,asset_id,valuation_date,scenario,currency,years,base_sales,growth_rate,royalty_rate,contribution_rate,annual_cost,tax_rate,discount_rate,assumptions,model_version,result_text,status',{count:'exact',head}).eq('organization_id',id);
  if(review&&review.status!=='all')request=request.eq('status',review.status);
  if(review?.from)request=request.gte('valuation_date',review.from);
  if(review?.to)request=request.lte('valuation_date',review.to);
  return request;
 }
 const [{data:assets,error:assetsError},recordResult]=await Promise.all([
  assetsRequest.order('title').order('id').range(assetOffset,assetOffset+valuationPageSize),
  review?recordsRequest().order('valuation_date',{ascending:false}).order('id',{ascending:false}).range(offset,offset+valuationPageSize-1):null

 ]);
 const recovery=page>1&&recordResult?.status===416?await recordsRequest(true):null;
 const checked=recovery??recordResult;
 const recordsError=checked?.error,count=checked?.count??null;
 const records=recordResult?.data??[];
 if(review&&!recordsError&&count!==null){
  const info=savedReviewPages(page,count,records.length);
  if(info.current!==page){
   const query=savedReviewQuery(review,info.current);
   for(const flag of ['create','update','delete','finalize'] as const)if(flags[flag]==='1')query.set(flag,'1');
   if(flags.error==='evidence'||flags.error==='save')query.set('error',flags.error);
   redirect(path+'?'+query+'#valuation-records');
  }
 }

 const assetId=requestedAssetId(flags.asset);
 const assetHasNext=(assets?.length||0)>valuationPageSize;
 const assetOptions=(assets||[]).slice(0,valuationPageSize);
 if(assetId&&!assetOptions.some(asset=>asset.id===assetId)) {
  const {data:requestedAsset}=await supabase.from('patent_assets').select('id,title').eq('organization_id',id).eq('id',assetId).maybeSingle();
  if(requestedAsset) assetOptions.push(requestedAsset);
 }
 const selectedAsset=selectedRequestedAsset(assetId,assetOptions);
 const names=new Map(assetOptions.map(a=>[a.id,a.title]));
 const missingAssetIds=[...new Set((records||[]).map(record=>record.asset_id).filter(asset=>!names.has(asset)))];
 let recordAssetsError=false;
 if(missingAssetIds.length) {
  const {data,error}=await supabase.from('patent_assets').select('id,title').eq('organization_id',id).in('id',missingAssetIds);
  recordAssetsError=!!error;
  for(const asset of data||[]) names.set(asset.id,asset.title);
 }
 return <main className="auth-page"><Link href={`/account/organizations/${id}/valuations`} className="logo">◈ <span>PAVIS</span></Link><div className="auth-card patent-card"><p className="eyebrow">ROYALTY DCF · PHASE 2</p><h1>로열티 기반 금액평가</h1><p>{organization.name} · royalty-dcf-v1</p><p>입력한 가정에 따른 추정치입니다. 결과는 공인 감정이나 거래가격이 아니며, 가정의 타당성과 권리기간을 별도로 확인해야 합니다.</p><p>연 매출 × 로열티율 × 기여도에서 연 비용을 뺀 금액에 세금을 적용하고, 매년 말 현금흐름을 기준일로 할인합니다. 양의 이익에만 세금을 적용하며 결손금 이월, 잔존가치, 환율 변환은 포함하지 않습니다. 매출은 첫해 이후 성장률을 매년 적용합니다.</p><p>보수·기준·낙관 가정은 각각 별도 평가로 작성합니다. 시나리오끼리 비교할 때 같은 특허와 기준일·통화를 확인하세요. 시나리오 및 특허별 금액은 합산하지 않습니다.</p><p><Link href={`/account/organizations/${id}/valuations/dcf/compare`}>시나리오 비교 </Link> · <Link href={`/account/organizations/${id}/valuations/dcf/reference`} prefetch={false}>특허 로열티공제법 검토</Link></p><p>초안은 수정하거나 삭제 후 30일 내 복구할 수 있습니다. 가정의 근거를 입력한 후 확정하면 수정·삭제할 수 없으며, 재평가는 새 기록으로 작성합니다.</p>{flags.error&&<p className="form-message" role="alert">{flags.error==='evidence'?'확정하지 못했습니다. 가정의 근거와 권한을 확인해 주세요.':'처리하지 못했습니다. 입력 내용과 권한을 확인해 주세요.'}</p>}{(flags.create||flags.update||flags.delete||flags.finalize)&&<p className="form-message" role="status">{flags.create?'초안을 저장했습니다.':flags.update?'초안을 수정했습니다.':flags.delete?'초안을 삭제했습니다. 30일 내 휴지통에서 복구할 수 있습니다.':'평가를 확정했습니다.'}</p>}<h2 id="valuation-records">평가 기록</h2><p>평가 기준일 내림차순 · 페이지당 25건 · 금액은 통화의 기본 단위</p>
 <SavedReviewFilters path={path} view={reviewForm} invalid={!review}/>
 {review&&(recordsError||count===null||assetsError||recordAssetsError?<LoadError message="기록을 불러오지 못했습니다."/>:<>
  <SavedReviewPagination path={path} view={reviewForm} count={count!} length={records.length} label="금액평가 기록 페이지"/>
  {records.length?<ul className="audit-list" aria-label="금액평가 검색 결과">{(records as RecordItem[]).map(item=><SavedReviewCard key={item.id} id={item.id}
    title={names.get(item.asset_id)||'연결된 특허'} date={item.valuation_date} status={item.status} value={`추정 현재가치 ${item.result_text} ${item.currency}`} meta={`${scenarios[item.scenario]} · ${item.model_version}`}
    href={path+'/'+item.id+'?'+new URLSearchParams({from_list:origin})} detailsLabel="연도별 계산 근거 보기"
    notes={<><p>기간 {item.years}년 · 첫해 매출 {item.base_sales} · 성장률 {item.growth_rate}% · 로열티율 {item.royalty_rate}% · 기여도 {item.contribution_rate}%</p><p>연 비용 {item.annual_cost} · 세율 {item.tax_rate}% · 할인율 {item.discount_rate}%</p><p>가정 근거: {item.assumptions||'미입력'}</p></>} draftActions={item.status==='draft'?<><details><summary>초안 수정</summary><DraftForm action={saveDcf}><Hidden org={id} id={item.id} operation="update" page={page} origin={origin}/><DcfFields item={item}/><SubmitButton>변경 저장</SubmitButton></DraftForm></details><form action={manageDcf}><Hidden org={id} id={item.id} operation="finalize" page={page} origin={origin}/><ConfirmSubmit variant="primary" message="평가를 확정할까요? 확정 후에는 수정하거나 삭제할 수 없습니다.">평가 확정</ConfirmSubmit></form><form action={manageDcf}><Hidden org={id} id={item.id} operation="delete" page={page} origin={origin}/><ConfirmSubmit message="초안을 삭제할까요? 30일 이내 휴지통에서 복구할 수 있습니다.">초안 삭제</ConfirmSubmit></form></>:undefined}/>)}</ul>:
   <EmptyState title={review.status!=='all'||review.from||review.to?'조건에 맞는 평가 기록이 없습니다':'아직 등록된 금액평가가 없습니다'}
     description="검색 조건을 바꾸거나 새 평가를 시작하세요." action={{href:'#create-assessment',label:'초안 작성하기'}}/>}
 </>)}<h2 id="create-assessment">금액평가 초안 추가</h2><p>평가 내용을 입력하기 전에 대상 특허를 검색하고 선택해 주세요. 검색하거나 특허 목록 페이지를 바꾸면 작성 중인 평가 내용이 초기화됩니다.</p><form method="get" action="#create-assessment" className="portfolio-asset-search">{reviewFields()}{page>1&&<input type="hidden" name="page" value={page}/>}<label>대상 특허 이름 검색<input type="search" name="asset_query" maxLength={100} defaultValue={assetQuery} placeholder="특허명 입력"/></label><SubmitButton>특허 검색</SubmitButton><Link href={mergeReviewFilters(assessmentAssetPageQuery(1,'',page,null),review)}>검색 초기화</Link></form>{assetsError?<p>특허 목록을 불러오지 못했습니다.</p>:!assetOptions.length?<p>{assetQuery?"검색 결과가 없습니다. 다른 특허명으로 검색해 주세요.":assetPage>1?"이 페이지에 특허가 없습니다. 이전 페이지를 확인해 주세요.":"먼저 특허 자산을 등록해 주세요."}</p>:<><p>특허명 순 · 페이지당 25건</p>{assetId&&!selectedAsset&&<p role="alert" className="form-message">요청한 특허를 선택할 수 없습니다. 목록에서 특허를 선택해 주세요.</p>}{(assetPage>1||assetHasNext)&&<nav className="patent-pagination" aria-label="평가 대상 특허 페이지">{assetPage>1&&<Link href={mergeReviewFilters(assessmentAssetPageQuery(assetPage-1,assetQuery,page,assetId),review)}>이전 특허</Link>}<span>{assetPage}페이지</span>{assetHasNext&&assetPage<valuationMaxPage&&<Link href={mergeReviewFilters(assessmentAssetPageQuery(assetPage+1,assetQuery,page,assetId),review)}>다음 특허</Link>}{assetHasNext&&assetPage===valuationMaxPage&&<span>표시 가능한 페이지 한도입니다. 검색어를 입력해 주세요.</span>}</nav>}<DraftForm key={selectedAsset} action={saveDcf}><Hidden org={id} operation="create" origin={origin}/><label>대상 특허<select name="asset" required defaultValue={selectedAsset}><option value="">특허 선택</option>{assetOptions.map(asset=><option key={asset.id} value={asset.id}>{asset.title}</option>)}</select></label><DcfFields/><SubmitButton>초안 저장 및 계산</SubmitButton></DraftForm></>}{!assetsError&&!assetOptions.length&&assetPage>1&&<Link href={mergeReviewFilters(assessmentAssetPageQuery(assetPage-1,assetQuery,page,assetId),review)}>이전 특허 페이지</Link>}<Link href={`/account/organizations/${id}/recycle-bin`}>휴지통 </Link></div></main>;
}
