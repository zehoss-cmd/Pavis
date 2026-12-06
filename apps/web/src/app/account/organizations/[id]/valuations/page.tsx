import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { parseValuationPage, valuationPageSize, valuationMaxPage, parseAssessmentAssetQuery, assessmentAssetPageQuery } from '@/lib/valuations/pagination';
import { DraftForm } from './draft-form';
import { DownloadButton } from '@/components/download-button';
import { LoadError } from '@/components/load-error';
import { EmptyState } from '@/components/empty-state';
import { SubmitButton } from '@/components/submit-button';
import Link from '@/components/navigation-link';
import { notFound,redirect } from 'next/navigation';
import { parseSavedReview,savedReviewPages,savedReviewOriginValue,savedReviewQuery,mergeReviewFilters,type SavedReviewSearch } from '@/lib/valuations/saved-review';
import { SavedReviewCard,SavedReviewFilters,SavedReviewPagination } from './saved-review-tools';
import { ConfirmSubmit } from '@/components/confirm-submit';
import { patentAccess } from '@/lib/patents/access';
import { literalSearchPattern } from '@/lib/patents/search';
import { requestedAssetId, selectedRequestedAsset } from '@/lib/patents/requested-asset';
import { manageValuation, saveValuation } from './actions';
import { QualitativeFields, dimensions } from './qualitative-fields';
type Assessment={id:string;asset_id:string;assessment_date:string;status:string;score:number;weighted_score:number;model_id:string|null;model_version:string;legal_score:number;technical_score:number;market_score:number;commercial_score:number;legal_note:string|null;technical_note:string|null;market_note:string|null;commercial_note:string|null};
function Hidden({org,id,operation,page,origin}:{org:string;id?:string;operation:string;page?:number;origin?:string}) {return <><input type="hidden" name="organization" value={org}/>{id&&<input type="hidden" name="id" value={id}/>}<input type="hidden" name="operation" value={operation}/>{page&&<input type="hidden" name="page" value={page}/>} {origin&&<input type="hidden" name="from_list" value={origin}/>}</>}
export default async function Valuations({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<SavedReviewSearch&{error?:string;create?:string;update?:string;delete?:string;finalize?:string}>}) {
 const {id}=await params,flags=await searchParams;const {supabase,organization,canWrite}=await patentAccess(id);if(!canWrite) notFound();
 const review=parseSavedReview(flags),reviewForm=review??parseSavedReview({asset:flags.asset,asset_query:flags.asset_query,asset_page:flags.asset_page,model:flags.model})!;
 const page=reviewForm.page,offset=(page-1)*valuationPageSize;
 const path=`/account/organizations/${id}/valuations`;
 const origin=savedReviewOriginValue(reviewForm);
 const reviewFields=()=>[...savedReviewQuery(reviewForm,1,{picker:false})].map(([name,value])=><input key={name} name={name} value={value} type="hidden"/>);
 const assetPage=parseValuationPage(flags.asset_page), assetQuery=parseAssessmentAssetQuery(flags.asset_query), assetOffset=(assetPage-1)*valuationPageSize;
 let assetsRequest=supabase.from('patent_assets').select('id,title').eq('organization_id',id);
 if(assetQuery) assetsRequest=assetsRequest.ilike('title',literalSearchPattern(assetQuery));

 function recordsRequest(head=false){
  let request=supabase.from('valuation_assessments').select('id,asset_id,assessment_date,status,score,weighted_score,model_id,model_version,legal_score,technical_score,market_score,commercial_score,legal_note,technical_note,market_note,commercial_note',{count:'exact',head}).eq('organization_id',id);
  if(review&&review.status!=='all')request=request.eq('status',review.status);
  if(review?.from)request=request.gte('assessment_date',review.from);
  if(review?.to)request=request.lte('assessment_date',review.to);
  return request;
 }
 const [{data:assets,error:assetsError},recordResult,{data:models,error:modelsError}]=await Promise.all([
  assetsRequest.order('title').order('id').range(assetOffset,assetOffset+valuationPageSize),
  review?recordsRequest().order('assessment_date',{ascending:false}).order('id',{ascending:false}).range(offset,offset+valuationPageSize-1):null
  ,supabase.from('valuation_models').select('id,name,version').eq('organization_id',id).order('created_at',{ascending:false}).limit(200)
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

 const modelOptions=[...(models||[])];
 const modelId=requestedAssetId(flags.model), modelRequested=typeof flags.model==='string'&&!!flags.model;
 let requestedModelError=false;
 if(modelId&&!modelOptions.some(model=>model.id===modelId)) {
  const {data,error}=await supabase.from('valuation_models').select('id,name,version').eq('organization_id',id).eq('id',modelId).maybeSingle();
  requestedModelError=!!error;
  if(data) modelOptions.push(data);
 }
 const selectedModel=selectedRequestedAsset(modelId,modelOptions);
 const modelNames=new Map(modelOptions.map(m=>[m.id,`${m.name} · ${m.version}`]));
 const missingModelIds=[...new Set(records.map(record=>record.model_id).filter((model):model is string=>!!model&&!modelNames.has(model)))];
 let recordModelsError=false;
 if(missingModelIds.length) {
  const {data,error}=await supabase.from('valuation_models').select('id,name,version').eq('organization_id',id).in('id',missingModelIds);
  recordModelsError=!!error;
  for(const model of data||[]) modelNames.set(model.id,`${model.name} · ${model.version}`);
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
 const missingAssetIds=[...new Set(records.map(record=>record.asset_id).filter(asset=>!names.has(asset)))];
 let recordAssetsError=false;
 if(missingAssetIds.length) {
  const {data,error}=await supabase.from('patent_assets').select('id,title').eq('organization_id',id).in('id',missingAssetIds);
  recordAssetsError=!!error;
  for(const asset of data||[]) names.set(asset.id,asset.title);
 }
 return <main className="auth-page"><Link href={`/account/organizations/${id}`} className="logo">◈ <span>PAVIS</span></Link><div className="auth-card patent-card"><WorkspacePageHeader kind="valuation" context={organization.name} title="특허 정성평가" description="평가 모델을 선택하고 특허의 정성적 가치를 검토합니다."/><p>법적 안정성·기술성·시장성·사업화 가능성을 각 0~5점으로 기록하고 선택한 모델의 가중치로 평균합니다. 점수는 입력자의 판단이며 특허의 금액이나 공식 감정 결과가 아닙니다.</p><p><Link href={`/account/organizations/${id}/valuations/dcf`}>로열티 기반 금액평가 </Link></p><p><Link href={`/account/organizations/${id}/valuations/models`}>평가 모델과 가중치 관리 </Link></p><p>초안은 수정하거나 삭제 후 30일 내 휴지통에서 복구할 수 있습니다. 네 항목의 근거를 모두 입력해야 확정할 수 있으며, 확정 후에는 변경·삭제할 수 없습니다. 재평가하려면 새 평가를 작성하세요.</p>{flags.error&&<p className="form-message" role="alert">{flags.error==='evidence'?'확정하지 못했습니다. 네 항목의 근거와 권한을 확인해 주세요.':'처리하지 못했습니다. 입력 내용과 권한을 확인해 주세요.'}</p>}{(flags.create||flags.update||flags.delete||flags.finalize)&&<p className="form-message" role="status">{flags.create?'초안을 저장했습니다.':flags.update?'초안을 수정했습니다.':flags.delete?'초안을 삭제했습니다. 30일 내 휴지통에서 복구할 수 있습니다.':'평가를 확정했습니다.'}</p>}<h2 id="valuation-records">평가 기록</h2><p>평가 기준일 내림차순 · 페이지당 25건</p>
 <SavedReviewFilters path={path} view={reviewForm} invalid={!review}/>
 {review&&(recordsError||count===null||assetsError||recordAssetsError||modelsError||recordModelsError?<LoadError message="기록을 불러오지 못했습니다."/>:<>
  <SavedReviewPagination path={path} view={reviewForm} count={count!} length={records.length} label="정성평가 기록 페이지"/>
  {records.length?<ul className="audit-list" aria-label="정성평가 검색 결과">{(records as Assessment[]).map(item=><SavedReviewCard key={item.id} id={item.id}
    title={names.get(item.asset_id)||'연결된 특허'} date={item.assessment_date} status={item.status} value={`정성 가중 평균 ${Number(item.weighted_score).toFixed(2)} / 5`} meta={item.model_id?(modelNames.get(item.model_id)||'등록된 모델'):'기본 모델 · qualitative-v1'}
    href={path+'/'+item.id+'?'+new URLSearchParams({from_list:origin})} detailsLabel="정성평가 상세"
    notes={<>{dimensions.map(({key,label})=><p key={key}>{label}: {item[`${key}_score`]}점 · 근거: {item[`${key}_note`]||'미입력'}</p>)}</>} exportAction={<DownloadButton href={`${path}/${item.id}/export`} filename={`pavis-qualitative-${item.id}.csv`} format="csv">정성평가 CSV 다운로드</DownloadButton>} draftActions={item.status==='draft'?<><details><summary>초안 수정</summary><DraftForm action={saveValuation}><Hidden org={id} id={item.id} operation="update" page={page} origin={origin}/><QualitativeFields item={item}/><SubmitButton>변경 저장</SubmitButton></DraftForm></details><form action={manageValuation}><Hidden org={id} id={item.id} operation="finalize" page={page} origin={origin}/><ConfirmSubmit variant="primary" message="평가를 확정할까요? 확정 후에는 수정하거나 삭제할 수 없습니다.">평가 확정</ConfirmSubmit></form><form action={manageValuation}><Hidden org={id} id={item.id} operation="delete" page={page} origin={origin}/><ConfirmSubmit message="초안을 삭제할까요? 30일 이내 휴지통에서 복구할 수 있습니다.">초안 삭제</ConfirmSubmit></form></>:undefined}/>)}</ul>:
   <EmptyState title={review.status!=='all'||review.from||review.to?'조건에 맞는 평가 기록이 없습니다':'아직 등록된 정성평가가 없습니다'}
     description="검색 조건을 바꾸거나 새 평가를 시작하세요." action={{href:'#create-assessment',label:'초안 작성하기'}}/>}
 </>)}<h2 id="create-assessment">정성평가 초안 추가</h2><p>평가 내용을 입력하기 전에 대상 특허를 검색하고 선택해 주세요. 검색하거나 특허 목록 페이지를 바꾸면 작성 중인 평가 내용이 초기화됩니다.</p><form method="get" action="#create-assessment" className="portfolio-asset-search">{reviewFields()}{page>1&&<input type="hidden" name="page" value={page}/>} {modelId&&<input type="hidden" name="model" value={modelId}/>}<label>대상 특허 이름 검색<input type="search" name="asset_query" maxLength={100} defaultValue={assetQuery} placeholder="특허명 입력"/></label><SubmitButton>특허 검색</SubmitButton><Link href={mergeReviewFilters(assessmentAssetPageQuery(1,'',page,null,modelId),review)}>검색 초기화</Link></form>{assetsError?<p>특허 목록을 불러오지 못했습니다.</p>:!assetOptions.length?<p>{assetQuery?"검색 결과가 없습니다. 다른 특허명으로 검색해 주세요.":assetPage>1?"이 페이지에 특허가 없습니다. 이전 페이지를 확인해 주세요.":"먼저 특허 자산을 등록해 주세요."}</p>:<><p>특허명 순 · 페이지당 25건</p>{assetId&&!selectedAsset&&<p role="alert" className="form-message">요청한 특허를 선택할 수 없습니다. 목록에서 특허를 선택해 주세요.</p>}{(assetPage>1||assetHasNext)&&<nav className="patent-pagination" aria-label="평가 대상 특허 페이지">{assetPage>1&&<Link href={mergeReviewFilters(assessmentAssetPageQuery(assetPage-1,assetQuery,page,assetId,modelId),review)}>이전 특허</Link>}<span>{assetPage}페이지</span>{assetHasNext&&assetPage<valuationMaxPage&&<Link href={mergeReviewFilters(assessmentAssetPageQuery(assetPage+1,assetQuery,page,assetId,modelId),review)}>다음 특허</Link>}{assetHasNext&&assetPage===valuationMaxPage&&<span>표시 가능한 페이지 한도입니다. 검색어를 입력해 주세요.</span>}</nav>}{modelRequested&&!selectedModel&&<p role="alert" className="form-message">{requestedModelError?"선택한 모델을 불러오지 못했습니다. 다시 시도해 주세요.":"요청한 모델을 선택할 수 없습니다. 모델 관리에서 다시 선택해 주세요."}</p>}<DraftForm key={`${selectedAsset}:${selectedModel}`} action={saveValuation}><Hidden org={id} operation="create" origin={origin}/><label>대상 특허<select name="asset" required defaultValue={selectedAsset}><option value="">특허 선택</option>{assetOptions.map(asset=><option key={asset.id} value={asset.id}>{asset.title}</option>)}</select></label><label>평가 모델<select name="model" defaultValue={selectedModel}><option value="">기본 모델 · 항목별 25%</option>{modelOptions.map(model=><option key={model.id} value={model.id}>{model.name} · {model.version}</option>)}</select></label>{modelsError&&<p role="alert">모델을 불러오지 못했습니다. 기본 모델만 표시됩니다.</p>}<QualitativeFields/><SubmitButton disabled={modelRequested&&!selectedModel}>초안 저장</SubmitButton></DraftForm></>}{!assetsError&&!assetOptions.length&&assetPage>1&&<Link href={mergeReviewFilters(assessmentAssetPageQuery(assetPage-1,assetQuery,page,assetId,modelId),review)}>이전 특허 페이지</Link>}<Link href={`/account/organizations/${id}/recycle-bin`}>휴지통 </Link></div></main>;
}
