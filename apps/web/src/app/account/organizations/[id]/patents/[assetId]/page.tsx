import { AssetActivity,AssetViewRecorder } from '@/components/asset-activity';
import { LastAssetSaveValue } from '@/components/last-asset-save';
import type { LastAssetSave } from '@/lib/activity/asset-activity';
import { portfolioOriginHref,portfolioOriginParams } from '@/domain/portfolios/origin';
import { validPortfolioId } from '@/domain/portfolios/list';
import type { ReactNode } from 'react';
import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { PatentStatus } from '../patent-status';
import { PatentAssetSummary } from './asset-summary';
import { PatentRecordUtilities } from './record-utilities';
import { PatentRecordTabs } from './record-tabs';
import { patentLegalPath } from '@/domain/patents/legal-path';
import { statusLabels } from '../form-data';
import { assetListResultsAnchor } from '@/components/asset-list-results';
import Link from '@/components/navigation-link';
import { ConfirmSubmit } from '@/components/confirm-submit';
import { deleteAsset } from '../actions';
import { notFound } from 'next/navigation';
import { qualityReturnQuery } from '@/domain/patents/quality';
import { patentListReviewSearch, patentPageQuery } from '@/lib/patents/search';
import { PatentReviewNavigation } from './review-navigation';
import { patentReviewWindow, patentReviewNeighbors } from '@/lib/patents/review-window';
import { withPatentFilters, withPatentSort } from '@/lib/patents/search-query';
import { PatentPrintButton, PatentPrintSheet } from './print-sheet';
import { patentAccess } from '@/lib/patents/access';
import { familyReturnQuery, savedFamilyContext } from '@/lib/patents/family-search';
import { AssetForm,type Asset,type Family } from '../form';
import { LinkedProducts } from './linked-products';
import { LinkedPortfolios } from './linked-portfolios';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export default async function PatentDetail({params,searchParams}:{params:Promise<{id:string;assetId:string}>;searchParams:Promise<{error?:string;saved?:string;edit_key?:string;from_family?:string | string[];family_q?:string | string[];family_page?:string | string[];return_family?:string | string[];product_page?:string|string[];linked_portfolio_page?:string|string[];return_list?:string|string[];return_quality?:string|string[];from_portfolio?:string|string[];portfolio_origin?:string|string[]}>}) {
  const {id,assetId}=await params;
  if(!uuid.test(assetId)) notFound();
  const {supabase,organization,canWrite,canReadValuation,canAudit}=await patentAccess(id);
  const [{data:asset,error},{data:families,error:familyError}]=await Promise.all([supabase.from('patent_assets').select('id,record_number,updated_at,family_id,title,jurisdiction,application_number,publication_number,registration_number,rights_holder,inventors,filing_date,priority_date,legal_status,source,verified_date').eq('organization_id',id).eq('id',assetId).maybeSingle(),supabase.from('patent_families').select('id,name').eq('organization_id',id).order('name').limit(200)]);
  if(error || !asset) notFound();
  const item=asset as Asset,flags=await searchParams;
  const familyReturn = familyReturnQuery(flags);
  const returnFamily = typeof flags.return_family === 'string' && uuid.test(flags.return_family) ? flags.return_family : item.family_id;
  const reviewSearch=patentListReviewSearch(flags.return_list);
  const listQuery=reviewSearch ? patentPageQuery(reviewSearch,reviewSearch.page).slice(1) : '';
  const reviewWindow=reviewSearch ? patentReviewWindow(reviewSearch.page) : null;
  const reviewRows=reviewSearch && reviewWindow ? withPatentSort(
    withPatentFilters(supabase.from('patent_assets').select('id').eq('organization_id',id),reviewSearch),
    reviewSearch.sort,
  ).range(reviewWindow.start,reviewWindow.end) : null;
  const listHref=`/account/organizations/${id}/patents${listQuery?`?${listQuery}`:''}${assetListResultsAnchor}`;
  const contextParams=new URLSearchParams(savedFamilyContext({...flags,return_family:returnFamily}));
  if(reviewSearch)contextParams.set('return_list',listQuery);
  const fromQuality=typeof flags.return_quality==='string';
  const qualityQuery=qualityReturnQuery(flags.return_quality);
  if(fromQuality)contextParams.set('return_quality',qualityQuery);
  let fromPortfolio:string|undefined;
  if(validPortfolioId(flags.from_portfolio)){
   const linked=await supabase.from('patent_portfolio_assets').select('id').eq('organization_id',id).eq('portfolio_id',flags.from_portfolio).eq('asset_id',assetId).maybeSingle();
   if(linked.data){
    fromPortfolio=portfolioOriginHref(id,flags.from_portfolio,flags.portfolio_origin);
    for(const [key,value] of portfolioOriginParams(flags.from_portfolio,flags.portfolio_origin))contextParams.set(key,value);
   }
  }
  const context=contextParams.toString();
  const familyList=(families || []) as Family[];
  let familyMissing=!!familyError;
  if(item.family_id && !familyList.some(f=>f.id===item.family_id)) {
    const {data:currentFamily,error:currentFamilyError}=await supabase.from('patent_families').select('id,name').eq('organization_id',id).eq('id',item.family_id).maybeSingle();
    if(currentFamilyError || !currentFamily) familyMissing=true; else familyList.push(currentFamily as Family);
  }
  const recordHref = `/account/organizations/${id}/patents/${assetId}`;
  const eventsHref = recordHref + '/events';
  const currentFamily = familyList.find(f => f.id === item.family_id);
  const familyHref = item.family_id ? `/account/organizations/${id}/patents/families/${item.family_id}` : null;
  const returnFamilyId = familyReturn ? returnFamily : null;
  const {stage,steps} = patentLegalPath(item);
  const auditRef={org:id,kind:'patent' as const,asset:assetId};
  const [{data:events,error:eventError},neighborResult,lastSave] = await Promise.all([supabase.from('patent_legal_events')
    .select('id,event_date,legal_status').eq('organization_id',id).eq('asset_id',assetId)
    .order('event_date',{ascending:false}).order('id',{ascending:false}).limit(3),reviewRows,supabase.rpc('asset_last_saved',{p_org:id,p_kind:auditRef.kind,p_asset:assetId}).maybeSingle()]);
  const neighbors=reviewSearch && reviewWindow && neighborResult?.data && !neighborResult.error
    ? patentReviewNeighbors(neighborResult.data,assetId,reviewSearch.page,reviewWindow.start) : null;

  const tabs: {id:string;label:string;content:ReactNode}[] = [
    {id:'patent-details',label:'상세',content:<PatentAssetSummary key={item.id} item={item} eventsHref={eventsHref} asOf={new Date().getTime()} canEdit={canWrite && !familyMissing}/>},
    {id:'patent-documents',label:'문서',content:<><h2>문서</h2><p>현재 특허 레코드에는 문서 첨부와 미리보기 기능이 연결되어 있지 않습니다.</p></>},
    {id:'patent-family',label:'패밀리',content:<><h2>연결된 특허 패밀리</h2>
      {familyMissing ? <p role="alert">패밀리 목록을 불러오지 못했습니다.</p> :
        familyHref ? <Link href={familyHref}>{currentFamily?.name || '연결된 패밀리 보기'}</Link> : <p>연결된 특허 패밀리가 없습니다.</p>}</>},
    {id:'patent-relations',label:'관계',content:<>
     <LinkedProducts organization={id} asset={assetId} supabase={supabase} context={flags} canonicalContext={context}/>
     <LinkedPortfolios organization={id} asset={assetId} supabase={supabase} requested={flags.linked_portfolio_page} productPage={flags.product_page} context={context}/>
    </>},
    {id:'patent-history',label:'이력',content:<><h2>법적 상태 이력</h2>
      <p>등록된 법적 이벤트를 확인합니다. 이력과 현재 상태는 별도로 관리됩니다.</p>
      <Link href={eventsHref}>법적 상태 이력 보기</Link>
      {canReadValuation && <p><Link href={recordHref + '/valuations'}>가치평가 이력</Link></p>}
      {canAudit && <AssetActivity key={assetId} reference={auditRef}/>}</>},
  ];
  if(canWrite) tabs.push({id:'edit-patent',label:'편집',content:<>
    <h2>정보 수정</h2>{familyMissing ? <p role="alert">패밀리 목록을 불러오지 못해 편집할 수 없습니다.</p> :
      <AssetForm key={item.id+':'+(flags.edit_key??'initial')} org={id} families={familyList} asset={item} returnContext={context}/>}
    <div className="ipf-delete"><form action={deleteAsset}>
      <input type="hidden" name="return_context" value={context}/>
      <input type="hidden" name="organization" value={id}/>
      <input type="hidden" name="asset" value={item.id}/>
      <ConfirmSubmit message={`특허 “${item.title}”을 삭제할까요? 삭제 후 30일 동안 휴지통에서 복구할 수 있습니다. 후속 업무 등 연결된 기록이 있으면 삭제가 제한됩니다. 확정된 가치평가가 있는 특허는 삭제할 수 없습니다.`}>특허 삭제</ConfirmSubmit>
    </form></div>
  </>});
  const initial = typeof flags.product_page === 'string'||typeof flags.linked_portfolio_page==='string' ? 'patent-relations' : 'patent-details';

  return <main className="ipf-record">
    <AssetViewRecorder {...auditRef}/>
    <nav className="ipf-breadcrumb" aria-label="이전 화면">
      <Link href={listHref}>{reviewSearch ? '이전 특허 검색 결과로' : '특허 목록으로'}</Link>
      {fromPortfolio&&<Link href={fromPortfolio}>포트폴리오의 연결된 특허로</Link>}
      {fromQuality && <Link href={`/account/organizations/${id}/patents/quality${qualityQuery?`?${qualityQuery}`:''}`}>품질 점검으로 돌아가기</Link>}
      {returnFamilyId && <Link href={`/account/organizations/${id}/patents/families/${returnFamilyId}${familyReturn}`}>패밀리 검색 결과로 돌아가기</Link>}
    </nav>
    {reviewSearch && neighbors && <PatentReviewNavigation
      path={`/account/organizations/${id}/patents`} search={reviewSearch} neighbors={neighbors}/>}
    <section className="ipf-highlight" aria-label="특허 하이라이트">
      <WorkspacePageHeader kind="patent" context={`${organization.name} / 특허`} title={item.title}
        actions={<>{canWrite && !familyMissing && <a className="record-primary" href="#edit-patent">정보 수정</a>}
          <PatentPrintButton/><Link className="ipf-button" href={recordHref+'/follow-up'} prefetch={false}>후속 업무</Link>{canWrite && <Link className="ipf-button" href={recordHref + '/marketplace'} prefetch={false}>거래 게시물 관리</Link>}</>}>
        <dl className="ipf-highlight-fields">
          <div><dt>레코드 식별번호</dt><dd><span data-testid="asset-record-number">{asset.record_number}</span></dd></div>
          <div><dt>관할</dt><dd>{item.jurisdiction || '미입력'}</dd></div>
          <div><dt>법적 상태</dt><dd><PatentStatus value={item.legal_status}/></dd></div>
          <div><dt>출원번호</dt><dd>{item.application_number || '미입력'}</dd></div>
          <div><dt>등록번호</dt><dd>{item.registration_number || '미입력'}</dd></div>
          <div><dt>출원일</dt><dd>{item.filing_date || '미입력'}</dd></div>
          <div><dt>최종 수정</dt><dd><LastAssetSaveValue record={lastSave.data as LastAssetSave|null} failed={!!lastSave.error} canAudit={canAudit}/></dd></div>
          <div><dt>권리자</dt><dd>{item.rights_holder || '미입력'}</dd></div>
        </dl>
      </WorkspacePageHeader>
      <p className="asset-activity-notice">이 상세 화면의 열람은 조직 관리자용 활동 이력에 기록됩니다.</p>
      <PatentRecordUtilities key={item.id} org={id} item={item} familyId={currentFamily?.id}/>
    </section>
    <section className="ipf-card ipf-path" aria-labelledby="patent-path-title">
      <div className="ipf-path-heading"><h2 id="patent-path-title">법적 절차</h2><span>레코드 기준 · 권리 상태 {statusLabels[item.legal_status] || '미확인'}</span></div>
      <ol aria-label="법적 절차 단계">{steps.map(step => <li key={step.id} aria-current={stage === step.id ? 'step' : undefined} data-recorded={step.recorded}>
        {step.recorded && stage !== step.id && <><span aria-hidden="true">✓ </span><span className="ipf-visually-hidden">기록 있음: </span></>}{step.label}
      </li>)}</ol>
      {!stage && <p>현재 단계가 확인되지 않았습니다.</p>}
    </section>
    {flags.saved && <p className="form-message" role="status">특허 정보를 저장했습니다.</p>}
    {flags.error && <p className="form-message" role="alert">{flags.error==='duplicate' ? '같은 국가에 동일한 출원번호가 이미 등록되어 있습니다.' : flags.error==='linked' ? '후속 업무, 포트폴리오, 제품, 법적 상태 이력 또는 가치평가에 연결된 특허입니다. 연결을 확인해 주세요. 확정된 가치평가가 있는 특허는 삭제할 수 없습니다.' : '작업을 완료하지 못했습니다. 입력 내용과 권한을 확인해 주세요.'}</p>}
    <div className="ipf-columns">
      <PatentRecordTabs tabs={tabs} initial={initial} recordHref={recordHref}/>
      <aside className="ipf-sidebar" aria-label="대표 도면 및 활동">
        <section className="ipf-card"><h2>대표 도면</h2><div className="ipf-side-body"><p>현재 특허 레코드에는 대표 도면 기능이 연결되어 있지 않습니다.</p></div></section>
        <section className="ipf-card"><h2>활동</h2><div className="ipf-side-body">
          <h3>최근 법적 이벤트</h3>
          {eventError ? <p role="alert">법적 이벤트를 불러오지 못했습니다.</p> : events?.length ?
            <ul className="ipf-timeline">{events.map(event => <li key={event.id}><time dateTime={event.event_date}>{event.event_date}</time><strong>{statusLabels[event.legal_status] || '미확인'}</strong></li>)}</ul> :
            <p>아직 등록된 법적 이벤트가 없습니다.</p>}
          <Link href={eventsHref} prefetch={false}>전체 이력 보기</Link>
        </div></section>
      </aside>
    </div>
    <PatentPrintSheet item={item}/>
  </main>;
}
