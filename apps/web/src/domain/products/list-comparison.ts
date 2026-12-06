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
