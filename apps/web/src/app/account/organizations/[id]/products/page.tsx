import './product-list-workspace.css';
import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { launchYearLabel, productCurrencies, productListOptions, productListSorts, productOptionsQuery, koreanCurrentYear, recentProductYears, productHeaderSort, productOrder } from '@/domain/products/list-options';
import { AssetSearchEmpty } from '@/components/asset-search-empty';
import { AssetSearchFilters } from '@/components/asset-search-filters';
import { AssetListPagination } from '@/components/asset-list-pagination';
import { AssetListResults, assetListResultsAnchor } from '@/components/asset-list-results';
import { SavedSearches } from '@/components/saved-searches';
import { CopySearchLink } from '@/components/copy-search-link';
import Link from '@/components/navigation-link';
import { patentAccess } from '@/lib/patents/access';
import { LoadError } from '@/components/load-error';
import { EmptyState } from '@/components/empty-state';
import { literalSearchPattern } from '@/lib/patents/search';
import type { Product } from '@/domain/products/validation';
import styles from './list-filters.module.css';
import { revenueFilterOptions, revenueFilter, productListQuery, previousRevenueYear, productReturnContext, productDetailContext, productPageInfo, productPageSize } from '@/domain/products/revenue-filter';
import { ProductForm } from './form';
import { ProductListActions,ProductListItem } from './product-list-item';
import { CompactProductTable,ProductColumn,ProductComparisonCheck,ProductListWorkspace,ProductMissingLabel } from './product-list-workspace';
import { productCompareCells } from '@/domain/products/list-comparison';
export default async function Products({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const {id}=await params,flags=await searchParams,{supabase,organization,accountId,canWrite}=await patentAccess(id);
 const now=new Date();
 const filter=revenueFilter(flags.revenue),previousYear=previousRevenueYear(now);
 const latestYear=koreanCurrentYear(now);
 const {q,page}=productReturnContext(flags.q,filter,flags.page);
 const raw=new URLSearchParams();
 for(const name of ['launch_year','launch_from','launch_to','launch_undated','currency','sort','view']){
  const value=flags[name];if(typeof value==='string')raw.set(name,value);
 }
 const options=productListOptions(raw);
 const path=`/account/organizations/${id}/products`;
 const optionQuery=productOptionsQuery(options);
 const filtered=Boolean(q || filter || launchYearLabel(options) || options.currency);
 const hasContext=Boolean(filtered || optionQuery);
 const size=productPageSize;
 function filteredProducts(head=false,withLaunch=true) {
  let query=supabase.from('product_assets').select('id,name,launch_year,revenue_year,revenue_amount,revenue_currency',{count:'exact',head}).eq('organization_id',id);
  if(withLaunch&&options.undated)query=query.is('launch_year',null);
  else if(withLaunch&&options.year)query=query.eq('launch_year',Number(options.year));
  else if(withLaunch){
   if(options.yearFrom)query=query.gte('launch_year',Number(options.yearFrom));
   if(options.yearTo)query=query.lte('launch_year',Number(options.yearTo));
  }
  if(options.currency) query=query.eq('revenue_currency',options.currency);
  if(q)query=query.ilike('name',literalSearchPattern(q));
  if(filter==='missing')query=query.is('revenue_amount',null);
  else if(filter==='present')query=query.not('revenue_amount','is',null);
  else if(filter==='outdated')query=query.lt('revenue_year',previousYear);
  return query;
 }
 const order=productOrder(options.sort);
 const listRequest=options.rangeError?null:filteredProducts().order(order.column,{ascending:order.ascending,nullsFirst:false}).order('id',{ascending:false}).range((page-1)*size,page*size-1);
 const previewYears=recentProductYears(latestYear,5);
 const showYears=flags.year_preview==='1'&&!options.rangeError;
 const [result,yearPreview]=await Promise.all([
  listRequest,
  showYears?Promise.all([...previewYears,null].map(async(year)=>{
   const request=filteredProducts(true,false);
   const {count,error}=await (year===null?request.is('launch_year',null):request.eq('launch_year',year));
   return {year,count,error:!!error};
  })):null,
 ]);
 // PostgREST can reject an offset beyond the end after a record is removed.
 const recovery=result?.status===416&&page>1?await filteredProducts(true):null;
 const {error,count}=recovery??result??{error:null,count:null};
 const list=(result?.data||[]) as Product[];
 const link=(n:number)=>productListQuery(q,filter,n,optionQuery);
 const info=productPageInfo(page,count??0,list.length);
 const clearLaunch={...options,year:'',yearFrom:'',yearTo:'',rangeError:null,undated:false};
 const resetQuery=productListQuery('','',1,productOptionsQuery({...clearLaunch,currency:''}));
 const context=productDetailContext(q,filter,String(page),optionQuery).toString();
 const detailHref=(product:Product)=>`${path}/${product.id}${context?'?'+context:''}`;
 const previewParams=new URLSearchParams(link(page));
 if(!showYears)previewParams.set('year_preview','1');
 const previewHref='?'+previewParams.toString()+'#product-launch-preview';
 const lookupYear=(year:number|null)=>productListQuery(q,filter,1,productOptionsQuery({...clearLaunch,undated:year===null,year:year===null?'':String(year)}))+assetListResultsAnchor;
 const headerHref=(column:'name'|'launch'|'year')=>productListQuery(q,filter,1,productOptionsQuery({...options,sort:productHeaderSort(column,options.sort).next}))+assetListResultsAnchor;
 const stalePage=page>1 && (count??0)>0;
 return <main className="auth-page"><div className="auth-card patent-card"><WorkspacePageHeader kind="product" context={organization.name} title="제품 자산" description="제품과 매출 기준연도 정보를 관리합니다."/><nav className="patent-actions" aria-label="제품 자산 빠른 메뉴"><a className="patent-action" href={assetListResultsAnchor}>목록 결과 보기</a>{canWrite && <a className="patent-action" href="#register-product"><span className="patent-action-copy"><strong>제품 등록</strong><small>새 제품 정보 입력</small></span></a>}<Link className="patent-action" href={`/account/organizations/${id}/patents`}><span className="patent-action-copy"><strong>특허 자산 보기</strong><small>보유 특허 관리</small></span></Link>{canWrite&&<Link className="patent-action" href={`/account/organizations/${id}/recycle-bin`}><span className="patent-action-copy"><strong>휴지통</strong><small>삭제한 제품 복구</small></span></Link>}</nav>
 {flags.deleted&&<p className="form-message" role="status">제품을 삭제했습니다. 30일 이내에 휴지통에서 복구할 수 있습니다.</p>}
 <nav className={styles.filters} aria-label="제품 매출 빠른 필터">
  {revenueFilterOptions.map(({value,label}) => <Link key={value} className="asset-overview-link"
    href={productListQuery(q,value,1,optionQuery)} aria-current={filter===value?'page':undefined}>{label}</Link>)}
 </nav>
 <p>매출 미입력은 어느 연도에도 매출액을 저장하지 않은 제품입니다. 0으로 입력한 매출은 입력됨으로 표시합니다. 기준연도 확인은 매출 기준연도가 전년도보다 오래된 제품입니다.</p><h2 id="product-search" className="asset-list-results" tabIndex={-1}>제품 검색 조건</h2><form key={JSON.stringify([q,filter,optionQuery,options.yearFrom,options.yearTo,options.rangeError])} method="get" action={assetListResultsAnchor} className="search-form"><label>제품 검색<input type="search" name="q" maxLength={100} defaultValue={q} placeholder="제품명 검색"/></label><label>매출 정보<select name="revenue" defaultValue={filter}>{revenueFilterOptions.map(({value,label}) => <option key={value} value={value}>{label}</option>)}</select></label><label>출시 시작연도<input name="launch_from" type="number" inputMode="numeric" min={1800} max={2100} step={1} defaultValue={options.year||options.yearFrom}/></label>
 <label>출시 종료연도<input name="launch_to" type="number" inputMode="numeric" min={1800} max={2100} step={1} defaultValue={options.year||options.yearTo}/></label>
 <label>출시연도 값<select name="launch_undated" defaultValue={options.undated?'1':''}><option value="">입력값 기준 검색</option><option value="1">미입력만</option></select></label>
 <label>매출 통화<select name="currency" defaultValue={options.currency}><option value="">모든 통화</option>{productCurrencies.map(currency=><option key={currency}>{currency}</option>)}</select></label>
 <label>제품 정렬<select name="sort" defaultValue={options.sort}>{Object.entries(productListSorts).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
 {options.view==='table'&&<input type="hidden" name="view" value="table"/>}<button type="submit">검색</button><Link href={`/account/organizations/${id}/products`}>초기화</Link></form>

 <nav className="pavis-product-launch-quick" aria-label="출시연도 바로 검색">
  {([3,5] as const).map(span=>{
   const years=recentProductYears(latestYear,span),last=years.at(-1);
   return last&&<Link key={span} className="asset-overview-link" href={productListQuery(q,filter,1,productOptionsQuery({...clearLaunch,yearFrom:String(last),yearTo:String(years[0])}))+assetListResultsAnchor}>최근 {span}년</Link>;
  })}
  <Link className="asset-overview-link" href={lookupYear(null)}>출시연도 미입력만</Link>
 </nav>
 <section id="product-launch-preview" className="pavis-product-launch-preview" aria-label="출시연도별 제품 수">
  {!options.rangeError&&<Link className="asset-overview-link" href={previewHref}>{showYears?'연도별 건수 숨기기':'연도별 건수 미리보기'}</Link>}
  {yearPreview&&<>
   <p>제품명·매출 조건은 유지하고, 선택한 출시연도는 빼고 집계합니다. 최근 5년과 출시연도 미입력 건수만 표시합니다.</p>
   {yearPreview.every(row=>row.error)?<LoadError message="연도별 건수를 불러오지 못했습니다."/>:
    <ul className="pavis-product-launch-quick">{yearPreview.map(row=><li key={row.year??'undated'}><Link className="asset-overview-link" href={lookupYear(row.year)}>
     {row.year===null?'미입력':row.year+'년'} · {row.error||row.count===null?'집계 불가':row.count.toLocaleString('ko-KR')+'개'}
    </Link></li>)}</ul>}
  </>}
 </section>
 {options.rangeError ? <p role="alert" className="form-message">{options.rangeError==='order'?'출시 시작연도는 종료연도보다 같거나 빨라야 합니다.':'출시연도는 1800년부터 2100년 사이 숫자로 입력해 주세요.'}</p>:<>
 <SavedSearches account={accountId} path={`/account/organizations/${id}/products`} query={hasContext ? link(1) : null}/>
 {hasContext && <CopySearchLink key={link(1)} href={`/account/organizations/${id}/products${link(1)}`}/>}
 <AssetListResults searchAnchor={filtered && count===0 && !error ? undefined : "#product-search"}>{error||count===null?'목록 결과':<>{filtered?'검색 결과':'등록된 제품'} 전체 {(count??0).toLocaleString('ko-KR')}개{list.length>0&&` · ${info.firstItem.toLocaleString('ko-KR')}–${info.lastItem.toLocaleString('ko-KR')}번째 표시`}</>}</AssetListResults>
 <AssetSearchFilters label="적용 중인 제품 검색 조건" clearAllQuery={resetQuery} filters={[
    {label:'제품명',value:q,clear:{label:'검색어 지우기',query:productListQuery('',filter,1,optionQuery)}},
    {label:'매출',value:filter ? revenueFilterOptions.find(option=>option.value===filter)?.label ?? '' : '',clear:{label:'매출 필터 해제',query:productListQuery(q,'',1,optionQuery)}},
    {label:'출시연도',value:launchYearLabel(options),clear:{label:'출시연도 해제',query:productListQuery(q,filter,1,productOptionsQuery(clearLaunch))}},
    {label:'매출 통화',value:options.currency,clear:{label:'통화 해제',query:productListQuery(q,filter,1,productOptionsQuery({...options,currency:''}))}},
    {label:'정렬',value:options.sort==='newest' ? '' : productListSorts[options.sort]},
 ]}/>
    {error||count===null?<LoadError message="제품 목록을 불러오지 못했습니다."/>:<>

  {list.length>0
   ? <><nav className="patent-actions" aria-label="제품 목록 보기 방식">
    <Link className="asset-overview-link" aria-current={options.view==='list'?'page':undefined} href={productListQuery(q,filter,page,productOptionsQuery({...options,view:'list'}))+assetListResultsAnchor}>카드 목록</Link>
    <Link className="asset-overview-link" aria-current={options.view==='table'?'page':undefined} href={productListQuery(q,filter,page,productOptionsQuery({...options,view:'table'}))+assetListResultsAnchor}>간단 표</Link>
   </nav>
   <ProductListWorkspace key={id+accountId} scope={{org:id,account:accountId,detailPrefix:path+'/',detailQuery:context?'?'+context:''}} products={list.map(product=>({product,href:detailHref(product)}))}>
    {options.view==='table'?<CompactProductTable preferences={accountId+':'+id} sort={options.sort} sortLinks={{name:headerHref('name'),launch:headerHref('launch'),year:headerHref('year')}}>{list.map(product=>{
     const cells=productCompareCells(product), detail=detailHref(product);
     return <tr key={product.id}><td><ProductComparisonCheck product={product}/></td><th scope="row"><Link href={detail} data-product-row="true">{product.name}</Link><ProductMissingLabel product={product}/></th>
      <ProductColumn field="launch">{cells.launch}</ProductColumn><ProductColumn field="year">{cells.year}</ProductColumn><ProductColumn field="amount">{cells.amount}</ProductColumn><ProductColumn field="currency">{cells.currency}</ProductColumn>
      <td><ProductListActions detail={detail} org={id} product={product} canWrite={canWrite} q={q} filter={filter} page={page} options={optionQuery} previousYear={previousYear}/></td></tr>;
    })}</CompactProductTable>:<ul className="asset-list">{list.map(product=><ProductListItem key={product.id} org={id} product={product} canWrite={canWrite} q={q} filter={filter} page={page} options={optionQuery} previousYear={previousYear} selection={<ProductComparisonCheck product={product}/>}/>)}</ul>}
   </ProductListWorkspace></>
   : filtered && count===0 ? <AssetSearchEmpty searchAnchor="#product-search" resetQuery={resetQuery}/> : <EmptyState
      title={stalePage?'이 페이지에 제품이 없습니다':'등록된 제품이 없습니다'}
      description={stalePage?'같은 검색 조건에서 볼 수 있는 페이지로 이동할 수 있습니다.':canWrite?'아래에서 제품 정보를 등록해 보세요.':'제품 등록은 조직 관리자 또는 IP 관리자에게 문의해 주세요.'}
      action={stalePage?{href:link(info.last)+assetListResultsAnchor,label:`${info.last}페이지로 돌아가기`}:undefined}/>}
  {list.length>0&&info.last>1&&<AssetListPagination path={`/account/organizations/${id}/products`} label="제품 목록 페이지" page={page} last={info.last} pageQuery={link}/>}
  {info.capped&&<p>현재 조건에서는 처음 {info.last.toLocaleString('ko-KR')}페이지만 열 수 있습니다. 검색어 또는 매출 필터로 결과를 좁혀 주세요.</p>}
 </>}
 </>}
 {canWrite&&<><h2 id="register-product" tabIndex={-1}>제품 등록</h2><ProductForm org={id} previousYear={previousYear}/></>}<p>제품 매출은 입력된 참고 정보이며, 가치평가에 자동 반영되지 않습니다.</p></div></main>;
}
