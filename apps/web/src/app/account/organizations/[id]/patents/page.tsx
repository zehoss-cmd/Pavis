import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { PatentResultTable } from './patent-result-table';
import { PatentQuickStatus } from './quick-status';
import { PatentListMenu } from './list-menu';
import { AssetSearchEmpty } from '@/components/asset-search-empty';
import { AssetSearchFilters } from '@/components/asset-search-filters';
import { AssetListPagination } from '@/components/asset-list-pagination';
import { AssetListResults, assetListResultsAnchor } from '@/components/asset-list-results';
import { SavedSearches } from '@/components/saved-searches';
import { CopySearchLink } from '@/components/copy-search-link';
import { PatentSearchForm } from './search-form';
import { LoadError } from '@/components/load-error';
import { EmptyState } from '@/components/empty-state';
import { PatentExportControls } from './export-controls';
import Link from '@/components/navigation-link';
import { patentAccess } from '@/lib/patents/access';
import { maxPage, pageSize, parsePatentSearch, patentPageQuery, patentSortLabels, patentMissingLabels, searchFields, type SearchParams } from '@/lib/patents/search';
import { withPatentFilters, withPatentSort } from '@/lib/patents/search-query';
import { statusLabels,type Family } from './form';
import { PatentOverview } from './patent-overview';

export default async function Patents({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<SearchParams>}) {
  const {id}=await params, flags=await searchParams;
  const {supabase,organization,accountId,canWrite}=await patentAccess(id);
  const search=parsePatentSearch(flags);
  const from=(search.page-1)*pageSize;
  function filteredPatents(head=false) {
    return withPatentFilters(supabase.from('patent_assets')
      .select('id,title,jurisdiction,application_number,publication_number,registration_number,filing_date,legal_status',{count:'exact',head})
      .eq('organization_id',id),search);
  }
  const ordered=withPatentSort(filteredPatents(),search.sort);
  const [result,{data:families,error:familyError}]=await Promise.all([
    ordered.range(from,from+pageSize-1),
    supabase.from('patent_families').select('id,name').eq('organization_id',id).order('name').limit(200),
  ]);
  const recovery=result.status===416&&search.page>1?await filteredPatents(true):null;
  const {error:assetError,count}=recovery??result;
  const assets=result.data??[];
  const last=Math.min(maxPage,Math.max(1,Math.ceil((count??0)/pageSize)));
  const listContext=patentPageQuery(search,search.page).slice(1);
  const registrationSearch=listContext?`?${new URLSearchParams({return_list:listContext})}`:'';
  const detailSearch=`?${new URLSearchParams({return_list:listContext})}`;
  const registerHref=`/account/organizations/${id}/patents/register${registrationSearch}`;
  const showOverview=flags.overview==='1';
  const overviewParams=new URLSearchParams(listContext);
  if(!showOverview) overviewParams.set('overview','1');
  const overviewQuery=`?${overviewParams}`;
  const pageHref=(page:number)=>patentPageQuery(search,page);
  const sortLabel=patentSortLabels[search.sort as keyof typeof patentSortLabels];
  const familyList=(families || []) as Family[];
  const filtered=!!(search.q || search.country || search.status || search.family || search.filingFrom || search.filingTo || search.missing);
  const resetQuery=patentPageQuery({...search,q:'',country:'',status:'',family:'',filingFrom:'',filingTo:'',missing:''},1);
  const stalePage=search.page>1 && (count??0)>0;
  return <main className="auth-page"><Link href={`/account/organizations/${id}`} className="logo">◈ <span>PAVIS</span></Link><div className="auth-card patent-card"><WorkspacePageHeader kind="patent" context={organization.name} title="특허 자산" description="등록된 특허의 검색과 권리 현황을 확인합니다." actions={<><Link className="ipf-button" href={`/account/organizations/${id}/patents/follow-up`}>후속 업무</Link>{canWrite&&<Link className="record-primary" href={registerHref}>특허 등록</Link>}</>}/><span id="register-patent" aria-hidden="true"/><span id="registration-methods" aria-hidden="true"/><PatentListMenu org={id} canWrite={canWrite}/>{search.family && <p>선택한 패밀리에 연결된 특허만 표시합니다. <Link href={`/account/organizations/${id}/intelligence?family=${search.family}`}>패밀리 지도 보기</Link></p>}<p>법적 상태와 권리 정보는 입력한 출처에서 별도 확인이 필요합니다.</p>{!search.family && <section id="patent-overview" aria-label="특허 현황">
      <a className="asset-overview-link" href={`${overviewQuery}#patent-overview`}>{showOverview ? '특허 현황 닫기' : '특허 현황 보기'}</a>
      {showOverview && <PatentOverview supabase={supabase} id={id} search={search}/>}
    </section>}{flags.deleted && <p className="form-message" role="status">특허를 삭제했습니다.</p>}{flags.error && <p className="form-message" role="alert">{flags.error==='duplicate' ? '같은 국가에 동일한 출원번호가 이미 등록되어 있습니다.' : '저장하지 못했습니다. 입력 내용과 권한을 확인해 주세요.'}</p>}
    <section aria-labelledby="patent-search">
      <h2 id="patent-search" className="asset-list-results" tabIndex={-1}>특허 검색</h2>
      <PatentSearchForm search={search} families={familyList} resetHref={`/account/organizations/${id}/patents`}/>
    </section>

    <AssetListResults searchAnchor={filtered && count===0 && !assetError ? undefined : "#patent-search"}>{assetError||count===null?'목록 결과':<>{filtered?'검색 결과':'등록된 특허'} 전체 {(count??0).toLocaleString('ko-KR')}건{assets.length>0&&` · ${(from+1).toLocaleString('ko-KR')}–${(from+assets.length).toLocaleString('ko-KR')}번째 표시`}</>}</AssetListResults>
 <AssetSearchFilters label="적용 중인 특허 검색 조건" clearAllQuery={resetQuery} filters={[
    {label:searchFields[search.field],value:search.q,clear:{label:'검색어 지우기',query:patentPageQuery({...search,q:''},1)}},
    {label:'관할',value:search.country,clear:{label:'관할 해제',query:patentPageQuery({...search,country:''},1)}},
    {label:'법적 상태',value:search.status ? statusLabels[search.status] ?? search.status : '',clear:{label:'법적 상태 해제',query:patentPageQuery({...search,status:''},1)}},
    {label:'패밀리',value:search.family ? familyList.find(family=>family.id===search.family)?.name ?? '선택한 패밀리' : '',clear:{label:'패밀리 해제',query:patentPageQuery({...search,family:''},1)}},
    {label:'출원일',value:search.filingFrom || search.filingTo ? [search.filingFrom||'제한 없음',search.filingTo||'제한 없음'].join(' ~ ') : '',clear:{label:'출원일 범위 해제',query:patentPageQuery({...search,filingFrom:'',filingTo:''},1)}},
    {label:'미입력',value:search.missing ? patentMissingLabels[search.missing] : '',clear:{label:'미입력 조건 해제',query:patentPageQuery({...search,missing:''},1)}},
    {label:'정렬',value:sortLabel ?? '최근 등록순'},
 ]}/>
    <PatentQuickStatus search={search}/>
    {assetError||count===null ? <LoadError message="특허 목록을 불러오지 못했습니다."/> : <>{assets.length ? <PatentResultTable assets={assets} viewKey={listContext} densityKey={`pavis:patent-list-density:${accountId}:${id}`} href={assetId=>`/account/organizations/${id}/patents/${assetId}${detailSearch}`}/> : filtered && count===0 ? <AssetSearchEmpty searchAnchor="#patent-search" resetQuery={resetQuery}/> : <EmptyState title={stalePage ? '이 페이지에 특허가 없습니다' : '아직 등록된 특허가 없습니다'} description={stalePage ? '같은 검색 조건에서 볼 수 있는 페이지로 이동할 수 있습니다.' : canWrite ? '직접 입력, 외부 조회, 파일 일괄 등록 중에서 선택할 수 있습니다.' : '특허 등록은 조직 관리자 또는 IP 관리자에게 문의해 주세요.'} action={stalePage ? {href:pageHref(last)+assetListResultsAnchor,label:`${last}페이지로 돌아가기`} : canWrite ? {href:registerHref,label:'특허 등록하기'} : undefined}/>}</>}
    {!assetError&&count!==null&&assets.length>0&&last>1&&<AssetListPagination path={`/account/organizations/${id}/patents`} label="특허 목록 페이지" page={search.page} last={last} pageQuery={pageHref}/>}
    {!assetError&&count!==null&&count>maxPage*pageSize&&<p>처음 {maxPage.toLocaleString('ko-KR')}페이지만 열 수 있습니다. 검색 조건을 좁혀 주세요.</p>}
    <details className="reg-disclosure"><summary>검색 즐겨찾기 및 링크</summary>
      <SavedSearches account={accountId} path={`/account/organizations/${id}/patents`} query={filtered || search.sort!=='newest' ? patentPageQuery(search,1) : null}/>
      {(filtered||search.sort!=='newest') && <CopySearchLink key={patentPageQuery(search,1)} href={`/account/organizations/${id}/patents${patentPageQuery(search,1)}`}/>}
    </details>
    {!assetError && count!==null && count>0 && <details className="reg-disclosure"><summary>검색 결과 내보내기</summary>
      <PatentExportControls org={id} search={search} count={count} pageCount={assets.length}/>
    </details>}
    {familyError && search.family && <LoadError message="패밀리 이름을 불러오지 못했습니다."/>}
    <Link href={`/account/organizations/${id}`}>조직 관리로</Link>
   </div></main>;
}
