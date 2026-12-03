export const productListSorts = {
 newest:'최근 등록순', name:'제품명순', launch_year:'출시연도 최신순', revenue_year:'매출 기준연도 최신순',
} as const;

export const productCurrencies = ['KRW','USD','EUR','JPY'] as const;

export function productListOptions(params:URLSearchParams) {
 const year=params.get('launch_year') ?? '';
 const currency=params.get('currency');
 const sort=params.get('sort');
 return {
  year:/^(18\d{2}|19\d{2}|20\d{2}|2100)$/.test(year) ? year : '',
  currency:productCurrencies.find(value=>value===currency) ?? '',
  sort:sort && Object.hasOwn(productListSorts,sort) ? sort as keyof typeof productListSorts : 'newest' as const,
 };
}

export function productOptionsQuery(options:ReturnType<typeof productListOptions>) {
 const params=new URLSearchParams();
 if(options.year) params.set('launch_year',options.year);
 if(options.currency) params.set('currency',options.currency);
 if(options.sort!=='newest') params.set('sort',options.sort);
 return params.toString();
}
