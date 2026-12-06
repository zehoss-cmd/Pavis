export const productListSorts = {
 newest:'최근 등록순', name:'제품명순', name_desc:'제품명 역순', launch_year:'출시연도 최신순', launch_asc:'출시연도 오래된 순', revenue_year:'매출 기준연도 최신순', revenue_asc:'매출 기준연도 오래된 순',
} as const;

export const productCurrencies = ['KRW','USD','EUR','JPY'] as const;
const validYear=(year:string)=>/^(18\d{2}|19\d{2}|20\d{2}|2100)$/.test(year);

export function productListOptions(params:URLSearchParams) {
 const rawYear=params.get('launch_year')??'';
 const from=params.get('launch_from')??'';
 const to=params.get('launch_to')??'';
 const undated=params.get('launch_undated')==='1';
 const hasBounds=from!==''||to!=='';
 const year=validYear(rawYear)&&!hasBounds?rawYear:'';
 const yearFrom=validYear(from)?from:'';
 const yearTo=validYear(to)?to:'';
 const currency=params.get('currency');
 const sort=params.get('sort');
 const rangeError=undated?null:hasBounds?
  ((from!==''&&!yearFrom)||(to!==''&&!yearTo))?'invalid':yearFrom&&yearTo&&yearFrom>yearTo?'order':null
  :rawYear!==''&&!year?'invalid':null;
 return {
  year:undated?'':year,yearFrom:undated?'':yearFrom,yearTo:undated?'':yearTo,rangeError,undated,
  currency:productCurrencies.find(value=>value===currency) ?? '',
  sort:sort && Object.hasOwn(productListSorts,sort) ? sort as keyof typeof productListSorts : 'newest' as const,
  view:params.get('view')==='table'?'table' as const:'list' as const,
 };
}

export function productOptionsQuery(options:ReturnType<typeof productListOptions>) {
 const params=new URLSearchParams();
 if(!options.rangeError) {
  if(options.undated)params.set('launch_undated','1');
  else if(options.year) params.set('launch_year',options.year);
  else if(options.yearFrom&&options.yearFrom===options.yearTo)params.set('launch_year',options.yearFrom);
  else {
   if(options.yearFrom)params.set('launch_from',options.yearFrom);
   if(options.yearTo)params.set('launch_to',options.yearTo);
  }
 }
 if(options.currency) params.set('currency',options.currency);
 if(options.sort!=='newest') params.set('sort',options.sort);
 if(options.view==='table') params.set('view','table');
 return params.toString();
}
export function launchYearLabel(options:ReturnType<typeof productListOptions>) {
 if(options.rangeError)return '';
 if(options.undated)return '출시연도 미입력';
 if(options.year)return options.year+'년';
 if(options.yearFrom===options.yearTo&&options.yearFrom)return options.yearFrom+'년';
 return options.yearFrom&&options.yearTo ? `${options.yearFrom}–${options.yearTo}년`
  : options.yearFrom?`${options.yearFrom}년 이후(포함)`:options.yearTo?`${options.yearTo}년 이전(포함)`:'';
}


export type ProductSort=keyof typeof productListSorts;
export type SortableProductColumn='name'|'launch'|'year';
const directions={name:['name','name_desc'],launch:['launch_asc','launch_year'],year:['revenue_asc','revenue_year']} as const;
export function productHeaderSort(column:SortableProductColumn,current:ProductSort) {
 const [asc,desc]=directions[column];
 return {
  next:current===asc?desc:current===desc?asc:column==='name'?asc:desc,
  direction:current===asc?'ascending' as const:current===desc?'descending' as const:undefined,
 };
}
export function productOrder(sort:ProductSort) {
 if(sort==='name'||sort==='name_desc')return {column:'name',ascending:sort==='name'};
 if(sort==='launch_year'||sort==='launch_asc')return {column:'launch_year',ascending:sort==='launch_asc'};
 if(sort==='revenue_year'||sort==='revenue_asc')return {column:'revenue_year',ascending:sort==='revenue_asc'};
 return {column:'created_at',ascending:false};
}
export function koreanCurrentYear(date:Date) {
 return Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',year:'numeric'}).format(date));
}
export function recentProductYears(year:number,span:number) {
 const last=Math.min(2100,year);
 return Array.from({length:span},(_,index)=>last-index).filter(value=>value>=1800);
}
