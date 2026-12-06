import {portfolioMaxPage,portfolioPageSize} from '../../lib/portfolios/pagination.ts';
export function linkedPortfolioPageInfo(count:number,page:number,displayed:number) {
 return {last:Math.min(portfolioMaxPage,Math.max(1,Math.ceil(count/portfolioPageSize))),
  from:displayed?(page-1)*portfolioPageSize+1:0,to:displayed?(page-1)*portfolioPageSize+displayed:0,
  stale:count>0&&displayed===0&&page>1,
  capped:count>portfolioMaxPage*portfolioPageSize};
}
