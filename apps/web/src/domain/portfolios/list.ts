import { clampPortfolioPage,parsePortfolioAssetQuery,parsePortfolioPage,portfolioMaxPage,portfolioPageSize } from '../../lib/portfolios/pagination.ts';

export const portfolioSearchFields = {name:'이름',description:'설명'} as const;
export const portfolioListSorts = {newest:'최근 생성순',oldest:'오래된 생성순',name:'이름순'} as const;
type SearchField=keyof typeof portfolioSearchFields;
type Sort=keyof typeof portfolioListSorts;
export type PortfolioList = {query:string; field:SearchField; sort:Sort; page:number};
export function portfolioListState(q:unknown,field:unknown,sort:unknown,page:unknown):PortfolioList {
 return {
  query:parsePortfolioAssetQuery(q),
  field:field==='description'?'description':'name',
  sort:sort==='oldest'||sort==='name'?sort:'newest',
  page:parsePortfolioPage(page),
 };
}
export function portfolioListParams(state:PortfolioList,page=state.page) {
 const params=new URLSearchParams();
 if(state.query)params.set('q',state.query);
 if(state.field!=='name')params.set('field',state.field);
 if(state.sort!=='newest')params.set('sort',state.sort);
 if(page>1)params.set('page',String(page));
 return params;
}
export function portfolioListHref(state:PortfolioList,page=state.page) {
 const query=portfolioListParams(state,page).toString();
 return query ? '?'+query : '?';
}
/** Only the local list state is round-trippable; complete URLs and unrelated keys are discarded. */
export function portfolioListReturn(value:unknown) {
 if(typeof value!=='string'||value.length>2400)return '';
 const params=new URLSearchParams(value);
 if(['q','field','sort','page'].some(key=>params.getAll(key).length>1))return '';
 return portfolioListParams(portfolioListState(params.get('q'),params.get('field'),params.get('sort'),params.get('page'))).toString();
}
export function portfolioListPageInfo(page:number,count:number,displayed:number) {
 return {
  last:clampPortfolioPage(portfolioMaxPage,count),
  firstItem:displayed?(page-1)*portfolioPageSize+1:0,
  lastItem:displayed?(page-1)*portfolioPageSize+displayed:0,
  capped:count>portfolioMaxPage*portfolioPageSize,
 };
}
