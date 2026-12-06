import { portfolioListReturn } from '@/domain/portfolios/list';
import { assetListResultsAnchor } from '@/components/asset-list-results';
import { EmptyState } from '@/components/empty-state';
import { LoadError } from '@/components/load-error';
import { SubmitButton } from '@/components/submit-button';
import Link from '@/components/navigation-link';
import { ConfirmSubmit } from '@/components/confirm-submit';
import { notFound } from 'next/navigation';
import { patentAccess } from '@/lib/patents/access';
import { parsePortfolioPage, portfolioPageSize, portfolioMaxPage, portfolioPageQuery, parsePortfolioAssetQuery, portfolioChoiceEmpty } from '@/lib/portfolios/pagination';
import { changeAssignment, managePortfolio } from '../actions';
import { PortfolioEditForm } from '../edit-form';
import { portfolioOriginParams } from '@/domain/portfolios/origin';
import { literalSearchPattern } from '@/lib/patents/search';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Asset={id:string;title:string;jurisdiction:string;application_number:string|null};
export default async function PortfolioDetail({params,searchParams}:{params:Promise<{id:string;portfolioId:string}>;searchParams:Promise<{error?:string;created?:string;added?:string;removed?:string;updated?:string;page?:string|string[];asset_query?:string|string[];choice_page?:string|string[];return_portfolios?:string|string[]}>}) {
  const {id,portfolioId}=await params,flags=await searchParams;
  const page=parsePortfolioPage(flags.page), choicePage=parsePortfolioPage(flags.choice_page), assetQuery=parsePortfolioAssetQuery(flags.asset_query), offset=(page-1)*portfolioPageSize, choiceOffset=(choicePage-1)*portfolioPageSize;
  if(!uuid.test(portfolioId)) notFound();
  const returnContext=portfolioListReturn(flags.return_portfolios);
  const listParams=new URLSearchParams(returnContext);
  if(flags.updated&&listParams.has('q')&&listParams.get('anchor')===portfolioId) listParams.set('saved_portfolio',portfolioId);
  const listHref=`/account/organizations/${id}/portfolios${listParams.size?'?'+listParams:''}${assetListResultsAnchor}`;
  const patentContext=portfolioOriginParams(portfolioId,portfolioPageQuery(page,assetQuery,choicePage,returnContext).slice(1));
  const detailHref=(pageNumber:number,query='',otherPage=1)=>portfolioPageQuery(pageNumber,query,otherPage,returnContext);
  const {supabase,organization,canWrite}=await patentAccess(id);
  let choicesQuery=supabase.from('patent_assets').select('id,title,jurisdiction,application_number').eq('organization_id',id);
  if(assetQuery) choicesQuery=choicesQuery.ilike('title',literalSearchPattern(assetQuery));
  const [{data:portfolio,error:portfolioError},{data:links,error:linksError},{data:choiceRows,error:choicesError}]=await Promise.all([
    supabase.from('patent_portfolios').select('id,name,description,updated_at').eq('organization_id',id).eq('id',portfolioId).maybeSingle(),
    supabase.from('patent_portfolio_assets').select('asset_id').eq('organization_id',id).eq('portfolio_id',portfolioId).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+portfolioPageSize),
    canWrite ? choicesQuery.order('created_at',{ascending:false}).order('id',{ascending:false}).range(choiceOffset,choiceOffset+portfolioPageSize) : Promise.resolve({data:[],error:null}),
  ]);
  if(portfolioError) throw new Error('포트폴리오를 불러오지 못했습니다.');
  if(!portfolio) notFound();
  const hasNext=(links?.length||0)>portfolioPageSize;
  const ids=(links || []).slice(0,portfolioPageSize).map(link=>link.asset_id);
  const {data:assets,error:assetsError}=ids.length ? await supabase.from('patent_assets').select('id,title,jurisdiction,application_number').eq('organization_id',id).in('id',ids) : {data:[],error:null};
  const byId=new Map(((assets || []) as Asset[]).map(a=>[a.id,a]));
  const choices=(choiceRows||[]).slice(0,portfolioPageSize);
  const choicesHasNext=(choiceRows?.length||0)>portfolioPageSize;
  const choiceIds=choices.map(item=>item.id);
  const {data:choiceLinks,error:choiceLinksError}=canWrite&&choiceIds.length?await supabase.from('patent_portfolio_assets').select('asset_id').eq('organization_id',id).eq('portfolio_id',portfolioId).in('asset_id',choiceIds):{data:[],error:null};
  const alreadyLinked=new Set((choiceLinks||[]).map(item=>item.asset_id));
  const available=((choices || []) as Asset[]).filter(a=>!alreadyLinked.has(a.id));
  const hasError=linksError || assetsError;
  const choiceEmpty=portfolioChoiceEmpty(choicePage,assetQuery,choices.length,choicesHasNext);
  const choiceEmptyAction=choiceEmpty.action==='next' ? {href:detailHref(page,assetQuery,choicePage+1),label:'다음 페이지'} : choiceEmpty.action==='previous' ? {href:detailHref(page,assetQuery,choicePage-1),label:'이전 페이지'} : choiceEmpty.action==='reset' ? {href:detailHref(page),label:'검색 초기화'} : {href:`/account/organizations/${id}/patents/register`,label:'특허 등록하기'};
  return <main className="auth-page"><Link href={listHref} className="logo">◈ <span>PAVIS</span></Link><div className="auth-card patent-card"><p className="eyebrow">PATENT PORTFOLIO</p><h1>{portfolio.name}</h1><p>{organization.name} · {portfolio.description || '설명 없음'}</p><Link className="asset-overview-link" href={listHref}>포트폴리오 목록 결과로</Link>{(flags.created||flags.added||flags.removed||flags.updated) && <p className="form-message" role="status">{flags.created?'포트폴리오를 만들었습니다.':flags.added?'특허를 연결했습니다.':flags.updated?'포트폴리오를 수정했습니다.':'포트폴리오에서 연결을 해제했습니다.'}</p>}{flags.error && <p className="form-message" role="alert">{flags.error==='duplicate'?'이미 연결된 특허입니다.':flags.error==='linked'?'연결된 특허가 있습니다. 모든 연결을 먼저 해제해 주세요.':'작업을 완료하지 못했습니다. 권한과 정보를 확인해 주세요.'}</p>}<h2 id="linked-portfolio-patents">연결된 특허</h2><p>최근 연결순 · 페이지당 25건</p>{hasError ? <LoadError message="연결된 특허를 불러오지 못했습니다."/> : ids.length ? <ul className="asset-list">{ids.map(assetId=>{const asset=byId.get(assetId);return asset ? <li key={assetId}><Link href={`/account/organizations/${id}/patents/${asset.id}?${patentContext}`}><strong>{asset.title}</strong><span>{asset.jurisdiction} · {asset.application_number || '출원번호 미입력'}</span></Link>{canWrite && <form action={changeAssignment}><input type="hidden" name="organization" value={id}/>{returnContext&&<input type="hidden" name="return_portfolios" value={returnContext}/>}<input type="hidden" name="portfolio" value={portfolioId}/><input type="hidden" name="asset" value={asset.id}/><input type="hidden" name="operation" value="remove"/><input type="hidden" name="page" value={page}/><input type="hidden" name="asset_query" value={assetQuery}/><input type="hidden" name="choice_page" value={choicePage}/><SubmitButton>연결 해제</SubmitButton></form>}</li> : null})}</ul> : <EmptyState title={page>1?'이 페이지에 연결된 특허가 없습니다':'연결된 특허가 없습니다'} description={page>1?'이전 페이지에서 연결된 특허를 확인해 주세요.':canWrite?'아래에서 이 포트폴리오에 특허를 연결할 수 있습니다.':'특허 연결은 조직 관리자 또는 IP 관리자에게 문의해 주세요.'} action={page>1?{href:detailHref(page-1,assetQuery,choicePage),label:'이전 페이지'}:canWrite?{href:'#connect-assets',label:'특허 연결하기'}:undefined}/>}{!hasError && (page>1||hasNext) && <nav className="patent-pagination" aria-label="연결된 특허 페이지">{page>1&&<Link href={detailHref(page-1,assetQuery,choicePage)}>이전</Link>}<span>{page}페이지</span>{hasNext&&page<portfolioMaxPage&&<Link href={detailHref(page+1,assetQuery,choicePage)}>다음</Link>}{hasNext&&page===portfolioMaxPage&&<span>표시 가능한 페이지 한도입니다.</span>}</nav>}
  {canWrite && <><h2 id="connect-assets">특허 연결</h2><p>특허명으로 검색할 수 있습니다. 검색 결과를 최근 등록순으로 페이지당 25건씩 확인합니다. 이미 연결된 특허는 선택 목록에서 제외됩니다. 연결 해제는 특허 자체를 삭제하지 않습니다.</p><form method="get" className="portfolio-asset-search">{page>1&&<input type="hidden" name="page" value={page}/>}  {returnContext&&<input type="hidden" name="return_portfolios" value={returnContext}/>}<label>연결할 특허 검색<input type="search" name="asset_query" maxLength={100} defaultValue={assetQuery} placeholder="특허명 입력" /></label><SubmitButton>특허 검색</SubmitButton><Link href={detailHref(page)}>검색 초기화</Link></form>{choicesError || choiceLinksError ? <LoadError message="특허 선택 목록을 불러오지 못했습니다."/> : available.length ? <form action={changeAssignment}><input type="hidden" name="organization" value={id}/>{returnContext&&<input type="hidden" name="return_portfolios" value={returnContext}/>}<input type="hidden" name="portfolio" value={portfolioId}/><input type="hidden" name="operation" value="add"/><input type="hidden" name="page" value={page}/><input type="hidden" name="asset_query" value={assetQuery}/><input type="hidden" name="choice_page" value={choicePage}/><label>연결할 특허<select name="asset" required defaultValue=""><option value="" disabled>특허를 선택하세요</option>{available.map(a=><option key={a.id} value={a.id}>{a.title} · {a.jurisdiction} · {a.application_number || '번호 미입력'}</option>)}</select></label><SubmitButton>특허 연결</SubmitButton></form> : <EmptyState title={choiceEmpty.title} description={choiceEmpty.description} action={choiceEmptyAction}/>}{!choicesError && !choiceLinksError && (choicePage>1||choicesHasNext) && <nav className="patent-pagination" aria-label="연결할 특허 페이지">{choicePage>1&&<Link href={detailHref(page,assetQuery,choicePage-1)}>이전</Link>}<span>{choicePage}페이지</span>{choicesHasNext&&choicePage<portfolioMaxPage&&<Link href={detailHref(page,assetQuery,choicePage+1)}>다음</Link>}{choicesHasNext&&choicePage===portfolioMaxPage&&<span>표시 가능한 페이지 한도입니다.</span>}</nav>}</>}
  {canWrite && <><h2>포트폴리오 수정</h2><PortfolioEditForm key={`${portfolio.id}:${portfolio.updated_at}`} org={id} id={portfolioId} name={portfolio.name} description={portfolio.description??''} returnContext={returnContext}/><form action={managePortfolio}><input type="hidden" name="organization" value={id}/>{returnContext&&<input type="hidden" name="return_portfolios" value={returnContext}/>}<input type="hidden" name="portfolio" value={portfolioId}/><input type="hidden" name="operation" value="delete"/><ConfirmSubmit message={`포트폴리오 “${portfolio.name}”을 삭제할까요? 30일 내에 복구할 수 있으며 연결된 특허가 있으면 먼저 연결을 해제해야 합니다.`}>포트폴리오 삭제</ConfirmSubmit></form></>}<Link href={listHref}> 포트폴리오 목록으로</Link></div></main>;
}
