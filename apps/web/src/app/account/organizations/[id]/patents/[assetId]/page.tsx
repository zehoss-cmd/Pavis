import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { PatentStatus } from '../patent-result-table';
import { PatentAssetSummary } from './asset-summary';
import { assetListResultsAnchor } from '@/components/asset-list-results';
import Link from '@/components/navigation-link';
import { ConfirmSubmit } from '@/components/confirm-submit';
import { deleteAsset } from '../actions';
import { notFound } from 'next/navigation';
import { qualityReturnQuery } from '@/domain/patents/quality';
import { patentListReturnQuery } from '@/lib/patents/search';
import { patentAccess } from '@/lib/patents/access';
import { familyReturnQuery, savedFamilyContext } from '@/lib/patents/family-search';
import { AssetForm,type Asset,type Family } from '../form';
import { LinkedProducts } from './linked-products';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export default async function PatentDetail({params,searchParams}:{params:Promise<{id:string;assetId:string}>;searchParams:Promise<{error?:string;saved?:string;from_family?:string | string[];family_q?:string | string[];family_page?:string | string[];return_family?:string | string[];product_page?:string|string[];return_list?:string|string[];return_quality?:string|string[]}>}) {
  const {id,assetId}=await params;
  if(!uuid.test(assetId)) notFound();
  const {supabase,organization,canWrite,canReadValuation}=await patentAccess(id);
  const [{data:asset,error},{data:families,error:familyError}]=await Promise.all([supabase.from('patent_assets').select('id,family_id,title,jurisdiction,application_number,publication_number,registration_number,rights_holder,inventors,filing_date,priority_date,legal_status,source,verified_date').eq('organization_id',id).eq('id',assetId).maybeSingle(),supabase.from('patent_families').select('id,name').eq('organization_id',id).order('name').limit(200)]);
  if(error || !asset) notFound();
  const item=asset as Asset,flags=await searchParams;
  const familyReturn = familyReturnQuery(flags);
  const returnFamily = typeof flags.return_family === 'string' && uuid.test(flags.return_family) ? flags.return_family : item.family_id;
  const listQuery=patentListReturnQuery(flags.return_list);
  const listHref=`/account/organizations/${id}/patents${listQuery?`?${listQuery}`:''}${assetListResultsAnchor}`;
  const contextParams=new URLSearchParams(savedFamilyContext({...flags,return_family:returnFamily}));
  if(listQuery)contextParams.set('return_list',listQuery);
  const fromQuality=typeof flags.return_quality==='string';
  const qualityQuery=qualityReturnQuery(flags.return_quality);
  if(fromQuality)contextParams.set('return_quality',qualityQuery);
  const context=contextParams.toString();
  const familyList=(families || []) as Family[];
  let familyMissing=!!familyError;
  if(item.family_id && !familyList.some(f=>f.id===item.family_id)) {
    const {data:currentFamily,error:currentFamilyError}=await supabase.from('patent_families').select('id,name').eq('organization_id',id).eq('id',item.family_id).maybeSingle();
    if(currentFamilyError || !currentFamily) familyMissing=true; else familyList.push(currentFamily as Family);
  }
  return <main className="auth-page"><Link href={listHref} className="logo">◈ <span>PAVIS</span></Link><div className="auth-card patent-card"><WorkspacePageHeader kind="patent" context={`${organization.name} / 특허 자산`} title={item.title} actions={canWrite&&!familyMissing&&<a className="record-primary" href="#edit-patent">정보 수정</a>}><span className="record-meta-label">관할 <strong>{item.jurisdiction}</strong></span><span className="record-meta-label">법적 상태 <PatentStatus value={item.legal_status}/></span></WorkspacePageHeader>{fromQuality&&<Link className="asset-overview-link" href={`/account/organizations/${id}/patents/quality${qualityQuery?`?${qualityQuery}`:  ''}`}>품질 점검으로 돌아가기</Link>}<Link className="asset-overview-link" href={listHref}>{listQuery ? '이전 특허 검색 결과로' : '특허 목록 결과로'}</Link>{flags.saved && <p className="form-message" role="status">특허 정보를 저장했습니다.</p>}{flags.error && <p className="form-message" role="alert">{flags.error==='duplicate' ? '같은 국가에 동일한 출원번호가 이미 등록되어 있습니다.' : flags.error==='linked' ? '포트폴리오, 제품, 법적 상태 이력 또는 가치평가에 연결된 특허입니다. 연결을 확인해 주세요. 확정된 가치평가가 있는 특허는 삭제할 수 없습니다.' : '작업을 완료하지 못했습니다. 입력 내용과 권한을 확인해 주세요.'}</p>}<PatentAssetSummary item={item} eventsHref={`/account/organizations/${id}/patents/${assetId}/events`}/><p>법적 상태는 입력된 정보이며 공식 확인 결과를 뜻하지 않습니다.</p><nav className="patent-actions" aria-label="특허 상세 빠른 메뉴">{canWrite&&<Link className="patent-action" href={`/account/organizations/${id}/patents/${assetId}/marketplace`} prefetch={false}><span className="patent-action-copy"><strong>거래 게시물 관리</strong><small>익명 거래 초안 작성 및 승인</small></span></Link>}{(familyReturn ? returnFamily : item.family_id) && <Link className="patent-action" href={`/account/organizations/${id}/patents/families/${familyReturn ? returnFamily : item.family_id}${familyReturn}`}><span className="patent-action-icon" aria-hidden="true">◇</span><span className="patent-action-copy"><strong>{familyReturn ? '검색 결과로 돌아가기' : '패밀리 연결 특허'}</strong><small>{familyReturn ? '검색어와 페이지 유지' : '같은 패밀리의 특허 보기'}</small></span></Link>}<Link className="patent-action" href={`/account/organizations/${id}/patents/${assetId}/events`}><span className="patent-action-icon" aria-hidden="true">▤</span><span className="patent-action-copy"><strong>법적 상태 이력</strong><small>등록된 상태와 출처 확인</small></span></Link>{canReadValuation&&<Link className="patent-action" href={`/account/organizations/${id}/patents/${assetId}/valuations`}><span className="patent-action-icon" aria-hidden="true">◈</span><span className="patent-action-copy"><strong>가치평가 이력</strong><small>이 특허의 평가 결과와 근거</small></span></Link>}</nav><LinkedProducts organization={id} asset={assetId} supabase={supabase} context={flags}/>{familyMissing && <p className="form-message" role="alert">패밀리 목록을 불러오지 못했습니다.</p>}{canWrite && !familyMissing && <><h2 id="edit-patent">정보 수정</h2><AssetForm org={id} families={familyList} asset={item} returnContext={context}/></>}{canWrite && <form action={deleteAsset}><input type="hidden" name="return_context" value={context}/><input type="hidden" name="organization" value={id}/><input type="hidden" name="asset" value={item.id}/><ConfirmSubmit message={`특허 “${item.title}”을 삭제할까요? 삭제 후 30일 동안 휴지통에서 복구할 수 있습니다. 연결된 기록이 있으면 삭제가 제한됩니다. 확정된 가치평가가 있는 특허는 삭제할 수 없습니다.`}>특허 삭제</ConfirmSubmit></form>}<Link href={listHref}> 특허 목록으로</Link></div></main>;
}
