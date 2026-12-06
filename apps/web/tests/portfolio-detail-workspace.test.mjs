import {test} from 'node:test';
import assert from 'node:assert/strict';
import {linkedPortfolioPageInfo} from '../src/domain/portfolios/detail.ts';
import {portfolioChoiceField,portfolioPageQuery} from '../src/lib/portfolios/pagination.ts';
import {portfolioOriginParams} from '../src/domain/portfolios/origin.ts';

test('exact portfolio counts yield viewed ranges, last page and orphaned page recovery',()=>{
 assert.deepEqual(linkedPortfolioPageInfo(26,2,1),{last:2,from:26,to:26,stale:false,capped:false});
 assert.deepEqual(linkedPortfolioPageInfo(25,2,0),{last:1,from:0,to:0,stale:true,capped:false});
 assert.deepEqual(linkedPortfolioPageInfo(0,2,0),{last:1,from:0,to:0,stale:false,capped:false});
 assert.equal(linkedPortfolioPageInfo(25001,1,25).capped,true);
});
test('allowlisted candidate search field survives pagination and patent return context',()=>{
 const id='f6090000-0000-4000-8000-000000000001';
 const field=portfolioChoiceField('application_number');
 const detail=portfolioPageQuery(3,'10-2026-0000042',2,'q=list',field);
 assert.equal(detail,'?page=3&asset_query=10-2026-0000042&asset_field=application_number&choice_page=2&return_portfolios=q%3Dlist');
 const returnCtx=portfolioOriginParams(id,detail.slice(1));
 assert.equal(returnCtx.get('portfolio_origin'),detail.slice(1));
 assert.equal(portfolioChoiceField(['application_number']),'title');
 assert.equal(portfolioChoiceField('organization_id'),'title');
});
