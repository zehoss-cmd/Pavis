import type { Product } from './validation';

const amount=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2});

export function productListSummary(product:Product,previousYear:number) {
 const outdated=product.revenue_amount!==null && product.revenue_year!==null && product.revenue_year<previousYear;
 const launch=product.launch_year ? `출시 ${product.launch_year}년` : '출시연도 미입력';
 const revenue=product.revenue_amount===null ? '매출 미입력'
  : `${product.revenue_year}년 매출 ${amount.format(product.revenue_amount)} ${product.revenue_currency}`;
 return {launch,revenue,outdated,needsRevenue:product.revenue_amount===null || outdated};
}
