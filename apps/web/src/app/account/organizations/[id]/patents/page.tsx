import { PatentRegistrationMethods } from './registration-methods';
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
import { DownloadButton } from '@/components/download-button';
import { SubmitButton } from '@/components/submit-button';
import Link from '@/components/navigation-link';
import { patentAccess } from '@/lib/patents/access';
import { patentIdentifierPattern, literalSearchPattern, maxPage, pageSize, parsePatentSearch, patentPageQuery, searchFields, type SearchParams } from '@/lib/patents/search';
import { createFamily } from './actions';
import { AssetForm,statusLabels,type Asset,type Family } from './form';
import { PatentOverview } from './patent-overview';

export default async function Patents({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<SearchParams>}) {
  const {id}=await params, flags=await searchParams;
  const {supabase,organization,accountId,canWrite}=await patentAccess(id);
  const search=parsePatentSearch(flags);
  const from=(search.page-1)*pageSize;
  function filteredPatents(head=false) {
    let query=supabase.from('patent_assets').select('id,title,jurisdiction,application_number,legal_status',{count:'exact',head}).eq('organization_id',id);
    if(search.q) {
      const pattern=patentIdentifierPattern(search.field,search.q);
      query=pattern?query.filter(search.field,'imatch',pattern):query.ilike(search.field,literalSearchPattern(search.q));
    }
    if(search.country) query=query.eq('jurisdiction',search.country);
    if(search.status) query=query.eq('legal_status',search.status);
    if(search.family) query=query.eq('family_id',search.family);
    return query;
  }
  const ordered=search.sort==='title'
    ? filteredPatents().order('title').order('id')
    : filteredPatents().order('created_at',{ascending:search.sort==='oldest'}).order('id',{ascending:search.sort==='oldest'});
  const [result,{data:families,error:familyError}]=await Promise.all([
    ordered.range(from,from+pageSize-1),
    supabase.from('patent_families').select('id,name').eq('organization_id',id).order('name').limit(200),
  ]);
  const recovery=result.status===416&&search.page>1?await filteredPatents(true):null;
  const {error:assetError,count}=recovery??result;
  const assets=result.data??[];
  const last=Math.min(maxPage,Math.max(1,Math.ceil((count??0)/pageSize)));
  const listContext=patentPageQuery(search,search.page).slice(1);
  const detailSearch=listContext?`?${new URLSearchParams({return_list:listContext})}`:'';
  const showOverview=flags.overview==='1';
  const overviewParams=new URLSearchParams(listContext);
  if(!showOverview) overviewParams.set('overview','1');
  const overviewQuery=`?${overviewParams}`;
  const excelParams=new URLSearchParams(patentPageQuery(search,1));
  excelParams.set('format','xlsx');
  const pageExcelParams=new URLSearchParams(patentPageQuery(search,search.page));
  pageExcelParams.set('format','xlsx');
  pageExcelParams.set('scope','page');
  const pageHref=(page:number)=>patentPageQuery(search,page);
  const sortLabel={newest:'최근 등록순',oldest:'오래된 등록순',title:'명칭순'}[search.sort];
  const familyList=(families || []) as Family[];
  const filtered=!!(search.q || search.country || search.status || search.family);
  const resetQuery=patentPageQuery({...search,q:'',country:'',status:'',family:''},1);
  const stalePage=search.page>1 && (count??0)>0;
  return <main className="auth-page"><Link href={`/account/organizations/${id}`} className="logo">◈ <span>PAVIS</span></Link><div className="auth-card patent-card"><p className="eyebrow">PATENT ASSETS</p><h1>특허 자산</h1><p>{organization.name}의 특허를 살펴보세요.</p><PatentListMenu org={id} canWrite={canWrite}/>{search.family && <p>선택한 패밀리에 연결된 특허만 표시합니다. <Link href={`/account/organizations/${id}/intelligence?family=${search.family}`}>패밀리 지도 보기</Link></p>}<p>법적 상태와 권리 정보는 입력한 출처에서 별도 확인이 필요합니다.</p>{!search.family && <section id="patent-overview" aria-label="특허 현황">
      <a className="asset-overview-link" href={`${overviewQuery}#patent-overview`}>{showOverview ? '특허 현황 닫기' : '특허 현황 보기'}</a>
      {showOverview && <PatentOverview supabase={supabase} id={id} search={search}/>}
    </section>}{flags.deleted && <p className="form-message" role="status">특허를 삭제했습니다.</p>}{flags.family_created && <p className="form-message" role="status">패밀리를 만들었습니다.</p>}{flags.error && <p className="form-message" role="alert">{flags.error==='duplicate' ? '같은 국가에 동일한 출원번호가 이미 등록되어 있습니다.' : '저장하지 못했습니다. 입력 내용과 권한을 확인해 주세요.'}</p>}
    <section aria-labelledby="patent-search">
      <h2 id="patent-search" className="asset-list-results" tabIndex={-1}>특허 검색</h2>
      <PatentSearchForm search={search} resetHref={`/account/organizations/${id}/patents`}/>
    </section>

 <SavedSearches account={accountId} path={`/account/organizations/${id}/patents`} query={filtered || search.sort!=='newest' ? patentPageQuery(search,1) : null}/>
 {(filtered||search.sort!=='newest') && <CopySearchLink key={patentPageQuery(search,1)} href={`/account/organizations/${id}/patents${patentPageQuery(search,1)}`}/>}
    {!assetError&&<div className="patent-export"><DownloadButton href={`/account/organizations/${id}/patents/export${patentPageQuery(search,1)}`} filename="pavis-patents.csv" format="csv">검색 결과 CSV 다운로드</DownloadButton>
     <DownloadButton href={`/account/organizations/${id}/patents/export?${excelParams}`} filename="pavis-patents.xlsx" format="xlsx">검색 결과 Excel 다운로드</DownloadButton>
     {assets.length>0 && <DownloadButton href={`/account/organizations/${id}/patents/export?${pageExcelParams}`}
      filename={`pavis-patents-page-${search.page}.xlsx`} format="xlsx">현재 페이지 Excel 다운로드</DownloadButton>}
     <p>현재 적용된 검색 조건의 전체 결과를 최대 1,000건까지 내려받습니다. 1,000건을 초과하면 조건을 좁혀 주세요. 다시 가져올 때는 파일당 100건, 256KB 한도가 적용됩니다.</p></div>}
    <AssetListResults searchAnchor={filtered && count===0 && !assetError ? undefined : "#patent-search"}>{assetError||count===null?'목록 결과':<>{filtered?'검색 결과':'등록된 특허'} 전체 {(count??0).toLocaleString('ko-KR')}건{assets.length>0&&` · ${(from+1).toLocaleString('ko-KR')}–${(from+assets.length).toLocaleString('ko-KR')}번째 표시`}</>}</AssetListResults>
 <AssetSearchFilters label="적용 중인 특허 검색 조건" clearAllQuery={resetQuery} filters={[
    {label:searchFields[search.field],value:search.q,clear:{label:'검색어 지우기',query:patentPageQuery({...search,q:''},1)}},
    {label:'관할',value:search.country,clear:{label:'관할 해제',query:patentPageQuery({...search,country:''},1)}},
    {label:'법적 상태',value:search.status ? statusLabels[search.status] ?? search.status : '',clear:{label:'법적 상태 해제',query:patentPageQuery({...search,status:''},1)}},
    {label:'패밀리',value:search.family ? familyList.find(family=>family.id===search.family)?.name ?? '선택한 패밀리' : '',clear:{label:'패밀리 해제',query:patentPageQuery({...search,family:''},1)}},
    {label:'정렬',value:sortLabel ?? '최근 등록순'},
 ]}/>
    {assetError||count===null ? <LoadError message="특허 목록을 불러오지 못했습니다."/> : <>{assets.length ? <><ul className="asset-list">{assets.map((asset:Pick<Asset,'id'|'title'|'jurisdiction'|'application_number'|'legal_status'>)=><li key={asset.id}><Link href={`/account/organizations/${id}/patents/${asset.id}${detailSearch}`}><strong>{asset.title}</strong><span>{asset.jurisdiction} · {asset.application_number || '출원번호 미입력'} · {statusLabels[asset.legal_status] || '미확인'}</span></Link></li>)}</ul></> : filtered && count===0 ? <AssetSearchEmpty searchAnchor="#patent-search" resetQuery={resetQuery}/> : <EmptyState title={stalePage ? '이 페이지에 특허가 없습니다' : '아직 등록된 특허가 없습니다'} description={stalePage ? '같은 검색 조건에서 볼 수 있는 페이지로 이동할 수 있습니다.' : canWrite ? familyError ? '패밀리 목록을 불러온 뒤 직접 등록할 수 있습니다. 잠시 후 다시 시도해 주세요.' : '직접 등록하거나 파일을 가져와 특허 관리를 시작하세요.' : '특허 등록은 조직 관리자 또는 IP 관리자에게 문의해 주세요.'} action={stalePage ? {href:pageHref(last)+assetListResultsAnchor,label:`${last}페이지로 돌아가기`} : canWrite && !familyError ? {href:'#register-patent',label:'특허 등록하기'} : undefined}/>}</>}
    {!assetError&&count!==null&&assets.length>0&&last>1&&<AssetListPagination path={`/account/organizations/${id}/patents`} label="특허 목록 페이지" page={search.page} last={last} pageQuery={pageHref}/>}
    {!assetError&&count!==null&&count>maxPage*pageSize&&<p>처음 {maxPage.toLocaleString('ko-KR')}페이지만 열 수 있습니다. 검색 조건을 좁혀 주세요.</p>}
    {canWrite && <PatentRegistrationMethods org={id} canRegister={!familyError} returnContext={detailSearch.slice(1)}/>}
    {familyError && <LoadError message="패밀리 목록을 불러오지 못했습니다."/>}{canWrite && !familyError && <><h2 id="create-family">패밀리 만들기</h2><form action={createFamily}><input type="hidden" name="organization" value={id}/><label>패밀리 이름<input name="name" maxLength={200} required/></label><SubmitButton>패밀리 생성</SubmitButton></form><h2 id="register-patent" className="asset-list-results" tabIndex={-1}>특허 등록</h2><AssetForm org={id} families={familyList} returnContext={detailSearch.slice(1)}/></>}<Link href={`/account/organizations/${id}`}> 조직 관리로</Link></div></main>;
}
