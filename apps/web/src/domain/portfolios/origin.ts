import { parsePortfolioAssetQuery,parsePortfolioPage,portfolioChoiceField,portfolioPageQuery } from '../../lib/portfolios/pagination.ts';
import { portfolioListReturn,validPortfolioId } from './list.ts';

export function portfolioOriginParams(portfolioId:unknown,raw:unknown) {
 if(!validPortfolioId(portfolioId))return new URLSearchParams();
 const source=typeof raw==='string'&&raw.length<=3200?new URLSearchParams(raw):new URLSearchParams();
 const local=portfolioPageQuery(parsePortfolioPage(source.get('page')),parsePortfolioAssetQuery(source.get('asset_query')),parsePortfolioPage(source.get('choice_page')),portfolioListReturn(source.get('return_portfolios')),portfolioChoiceField(source.get('asset_field'))).slice(1);
 const p=new URLSearchParams({from_portfolio:portfolioId});
 if(local)p.set('portfolio_origin',local);
 return p;
}
export function portfolioOriginHref(org:string,portfolioId:unknown,raw:unknown) {
 const reference=portfolioOriginParams(portfolioId,raw);
 const id=reference.get('from_portfolio');
 if(!validPortfolioId(id))return undefined;
 const query=reference.get('portfolio_origin');
 return `/account/organizations/${org}/portfolios/${id}${query?'?'+query:''}#linked-portfolio-patents`;
}
