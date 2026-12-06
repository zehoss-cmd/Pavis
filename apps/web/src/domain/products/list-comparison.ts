import type {Product} from './validation.ts';

export const productComparisonLimit=3;
const amountFormatter=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2});
export function productCompareCells(product:Product) {
 return {
  launch:product.launch_year===null?'미입력':product.launch_year+'년',
  year:product.revenue_year===null?'미입력':product.revenue_year+'년',
  currency:product.revenue_currency??'미입력',
  amount:product.revenue_amount===null?'미입력':amountFormatter.format(product.revenue_amount),
 };
}
export function toggleProductComparison(selection:string[],id:string,authorizedIds:ReadonlySet<string>) {
 const retained=[...new Set(selection)].filter(value=>authorizedIds.has(value)).slice(0,productComparisonLimit);
 if(retained.includes(id))return retained.filter(value=>value!==id);
 return authorizedIds.has(id)&&retained.length<productComparisonLimit?[...retained,id]:retained;
}

export function productMissingFields(product:Product) {
 const checks=[
  ['출시연도',product.launch_year],['매출 기준연도',product.revenue_year],
  ['매출액',product.revenue_amount],['통화',product.revenue_currency],
 ] as const;
 return checks.filter(([,value])=>value===null||value==='').map(([label])=>label);
}
export function comparisonGroup(product:Product) {
 return product.revenue_year!==null&&product.revenue_currency&&product.revenue_amount!==null
   ? `${product.revenue_year}:${product.revenue_currency}`:'';
}
export function comparisonGroupLabel(key:string) {
 const [year,currency]=key.split(':');
 return `${year}년 · ${currency}`;
}
export const compactProductFields=['launch','year','amount','currency'] as const;
export type CompactProductField=typeof compactProductFields[number];
export function isCompactProductField(value:string):value is CompactProductField {
 return compactProductFields.some(field=>field===value);
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function comparisonProductIds(value:unknown):string[] {
 return Array.isArray(value)?[...new Set(value.filter((id):id is string=>typeof id==='string'&&uuid.test(id)))].slice(0,productComparisonLimit):[];
}
