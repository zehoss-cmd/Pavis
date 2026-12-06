import { parsePortfolioAssetQuery,parsePortfolioPage,portfolioMaxPage,portfolioPageSize } from '../../lib/portfolios/pagination.ts';

export const portfolioSearchFields = {all:'이름 및 설명',name:'이름',description:'설명'} as const;
export const portfolioListSorts = {newest:'최근 생성순',oldest:'오래된 생성순',name:'이름순',modified:'최근 수정순',linked:'연결 특허 많은 순'} as const;
export const portfolioPageSizes = [10,25,50] as const;
type SearchField=keyof typeof portfolioSearchFields;
export type PortfolioSort=keyof typeof portfolioListSorts;
export type PortfolioList = {query:string; field:SearchField; sort:PortfolioSort; page:number; size:number};
export const validPortfolioId=(value:unknown):value is string=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export const isPortfolioSort=(value:unknown):value is PortfolioSort=>typeof value==='string'&&Object.hasOwn(portfolioListSorts,value);
export function portfolioListState(q:unknown,field:unknown,sort:unknown,page:unknown,size?:unknown):PortfolioList {
 return {
  query:parsePortfolioAssetQuery(q),
  field:field==='description'||field==='name'?field:'all',
  sort:isPortfolioSort(sort)?sort:'newest',
  page:parsePortfolioPage(page),
  size:size==='10'?10:size==='50'?50:portfolioPageSize,
 };
}
export function portfolioListParams(state:PortfolioList,page=state.page) {
 const params=new URLSearchParams();
 if(state.query)params.set('q',state.query);
 if(state.field!=='all')params.set('field',state.field);
 if(state.sort!=='newest')params.set('sort',state.sort);
 if(page>1)params.set('page',String(page));
 if(state.size!==portfolioPageSize)params.set('size',String(state.size));
 return params;
}
export function portfolioListHref(state:PortfolioList,page=state.page) {
 const query=portfolioListParams(state,page).toString();
 return query ? '?'+query : '?';
}
/** Only bounded same-organization return state is round-trippable. */
export function portfolioListReturn(value:unknown) {
 if(typeof value!=='string'||value.length>2400)return '';
 const params=new URLSearchParams(value);
 if(['q','field','sort','page','size','anchor'].some(key=>params.getAll(key).length>1))return '';
 const result=portfolioListParams(portfolioListState(params.get('q'),params.get('field'),params.get('sort'),params.get('page'),params.get('size')));
 const anchor=params.get('anchor');
 if(validPortfolioId(anchor))result.set('anchor',anchor);
 return result.toString();
}
export function portfolioListPageInfo(page:number,count:number,displayed:number,size=portfolioPageSize) {
 return {
  last:Math.min(portfolioMaxPage,Math.max(1,Math.ceil(count/size))),
  firstItem:displayed?(page-1)*size+1:0,
  lastItem:displayed?(page-1)*size+displayed:0,
  capped:count>portfolioMaxPage*size,
 };
}
export function portfolioHighlight(text:string,needle:string) {
 if(!needle)return [{text,match:false}];
 const escaped=needle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 return text.split(new RegExp(`(${escaped})`,'giu')).map((part,index)=>({text:part,match:index%2===1}));
}
