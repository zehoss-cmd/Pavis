export const productListSorts = {
 newest:'최근 등록순', name:'제품명순', launch_year:'출시연도 최신순', revenue_year:'매출 기준연도 최신순',
} as const;

export const productCurrencies = ['KRW','USD','EUR','JPY'] as const;
const validYear=(year:string)=>/^(18\d{2}|19\d{2}|20\d{2}|2100)$/.test(year);

export function productListOptions(params:URLSearchParams) {
 const rawYear=params.get('launch_year')??'';
 const from=params.get('launch_from')??'';
 const to=params.get('launch_to')??'';
 const hasBounds=from!==''||to!=='';
 const year=validYear(rawYear)&&!hasBounds?rawYear:'';
 const yearFrom=validYear(from)?from:'';
 const yearTo=validYear(to)?to:'';
 const currency=params.get('currency');
 const sort=params.get('sort');
 const rangeError=hasBounds?
  ((from!==''&&!yearFrom)||(to!==''&&!yearTo))?'invalid':yearFrom&&yearTo&&yearFrom>yearTo?'order':null
  :rawYear!==''&&!year?'invalid':null;
 return {
  year,yearFrom,yearTo,rangeError,
  currency:productCurrencies.find(value=>value===currency) ?? '',
  sort:sort && Object.hasOwn(productListSorts,sort) ? sort as keyof typeof productListSorts : 'newest' as const,
  view:params.get('view')==='table'?'table' as const:'list' as const,
 };
}

export function productOptionsQuery(options:ReturnType<typeof productListOptions>) {
 const params=new URLSearchParams();
 if(!options.rangeError) {
  if(options.year) params.set('launch_year',options.year);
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
 if(options.year)return options.year+'년';
 if(options.yearFrom===options.yearTo&&options.yearFrom)return options.yearFrom+'년';
 return options.yearFrom&&options.yearTo ? `${options.yearFrom}–${options.yearTo}년`
  : options.yearFrom?`${options.yearFrom}년 이후(포함)`:options.yearTo?`${options.yearTo}년 이전(포함)`:'';
}
