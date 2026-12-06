import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { LoadError } from '@/components/load-error';
import { EmptyState } from '@/components/empty-state';
import { SubmitButton } from '@/components/submit-button';
import { AssetListResults,assetListResultsAnchor } from '@/components/asset-list-results';
import { AssetListPagination } from '@/components/asset-list-pagination';
import Link from '@/components/navigation-link';
import { patentAccess } from '@/lib/patents/access';
import { literalSearchPattern } from '@/lib/patents/search';
import { portfolioPageSize } from '@/lib/portfolios/pagination';
import { portfolioListHref,portfolioListPageInfo,portfolioListParams,portfolioListSorts,portfolioListState,portfolioSearchFields } from '@/domain/portfolios/list';
import { savePortfolio } from './actions';
import { DraftForm } from '../valuations/draft-form';

export default async function Portfolios({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string,string|string[]|undefined>> }) {
 const {id}=await params, flags=await searchParams;
 const {supabase,organization,canWrite}=await patentAccess(id);
 const state=portfolioListState(flags.q,flags.field,flags.sort,flags.page);
 const {page,query,field,sort}=state;
 const path=`/account/organizations/${id}/portfolios`;
 const href=(pageNumber:number)=>portfolioListHref(state,pageNumber);
 const reset=path+portfolioListHref(portfolioListState('',null,sort,null));
 const detailContext=portfolioListParams(state).toString();
 const detailQuery=detailContext ? '?'+new URLSearchParams({return_portfolios:detailContext}).toString() : '';
 function filtered(head=false) {
  const request=supabase.from('patent_portfolios').select('id,name,description',{count:'exact',head}).eq('organization_id',id);
  return query ? request.ilike(field,literalSearchPattern(query)) : request;
 }
 const result=await filtered().order(sort==='name'?'name':'created_at',{ascending:sort!=='newest'})
  .order('id',{ascending:sort!=='newest'}).range((page-1)*portfolioPageSize,page*portfolioPageSize-1);
 // Deleting the last result on a page can make the previous URL out of range.
 const recovery=result.status===416&&page>1 ? await filtered(true) : null;
 const {error,count}=recovery??result;
 const portfolios=result.data??[];
 const info=portfolioListPageInfo(page,count??0,portfolios.length);
 return <main className="auth-page"><Link href={`/account/organizations/${id}`} className="logo">◈ <span>PAVIS</span></Link><div className="auth-card patent-card">
  <WorkspacePageHeader kind="portfolio" context={organization.name} title="특허 포트폴리오" description="특허를 원하는 기준으로 묶어 관리하세요."/>
  {canWrite&&<Link href={`/account/organizations/${id}/recycle-bin`}>휴지통</Link>}
  {flags.deleted&&<p className="form-message" role="status">포트폴리오를 삭제했습니다.</p>}
  {flags.error&&<p className="form-message" role="alert">포트폴리오를 만들지 못했습니다. 입력 내용과 권한을 확인해 주세요.</p>}
  <form key={JSON.stringify([query,field,sort])} method="get" action={path+assetListResultsAnchor} className="search-form">
   <label>검색 기준<select name="field" defaultValue={field}>{Object.entries(portfolioSearchFields).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
   <label>포트폴리오 검색<input type="search" name="q" maxLength={100} defaultValue={query} placeholder="검색어 입력"/></label>
   <label>포트폴리오 정렬<select name="sort" defaultValue={sort}>{Object.entries(portfolioListSorts).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
   <SubmitButton>검색</SubmitButton><Link href={path}>초기화</Link>
  </form>
  <AssetListResults>{error||count===null?'목록 결과':<>{query?'검색 결과':'등록된 포트폴리오'} 전체 {(count??0).toLocaleString('ko-KR')}개
   {portfolios.length>0&&` · ${info.firstItem.toLocaleString('ko-KR')}–${info.lastItem.toLocaleString('ko-KR')}번째 표시`}</>}</AssetListResults>
  {error||count===null?<LoadError message="포트폴리오를 불러오지 못했습니다."/>:portfolios.length?
   <ul className="asset-list">{portfolios.map(item=><li key={item.id}><Link href={`${path}/${item.id}${detailQuery}`}><strong>{item.name}</strong><span>{item.description||'설명 없음'}</span></Link></li>)}</ul>
  : count>0?<EmptyState title="이 페이지에 포트폴리오가 없습니다" description="같은 검색과 정렬 조건으로 마지막 페이지를 열 수 있습니다." action={{href:href(info.last)+assetListResultsAnchor,label:`${info.last}페이지로 돌아가기`}}/>
  : query?<EmptyState title="검색 결과가 없습니다" description="검색 기준 또는 검색어를 바꿔 보세요." action={{href:reset,label:'검색 해제'}}/>
  : <EmptyState title="아직 만든 포트폴리오가 없습니다" description={canWrite?'포트폴리오를 만들어 특허를 원하는 기준으로 묶어 보세요.':'포트폴리오 생성은 조직 관리자 또는 IP 관리자에게 문의해 주세요.'} action={canWrite?{href:'#create-portfolio',label:'포트폴리오 만들기'}:undefined}/>}
  {!error&&portfolios.length>0&&info.last>1&&<AssetListPagination path={path} label="포트폴리오 목록 페이지" page={page} last={info.last} pageQuery={href}/>}
  {!error&&info.capped&&<p>표시 가능한 페이지 한도입니다. 검색 조건을 좁혀 주세요.</p>}
  {canWrite&&<><h2 id="create-portfolio">포트폴리오 만들기</h2><DraftForm action={savePortfolio} subject="포트폴리오"><input type="hidden" name="organization" value={id}/><input type="hidden" name="operation" value="create"/><label>이름<input name="name" maxLength={200} required placeholder="예: 반도체 핵심 특허"/></label><label>설명 <small>선택 사항</small><input name="description" maxLength={500} placeholder="어떤 특허를 묶는지 적어 주세요"/></label><SubmitButton>포트폴리오 생성</SubmitButton></DraftForm></>}
  <Link href={`/account/organizations/${id}/patents`}>특허 자산으로</Link>
 </div></main>;
}
