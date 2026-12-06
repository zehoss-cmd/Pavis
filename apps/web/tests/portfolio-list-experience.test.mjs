import test from 'node:test';
import assert from 'node:assert/strict';
import {portfolioListState,portfolioListHref,portfolioListReturn,portfolioListPageInfo} from '../src/domain/portfolios/list.ts';
import {portfolioPageQuery} from '../src/lib/portfolios/pagination.ts';

test('portfolio list accepts only known search fields and sorts and caps pagination',()=>{
 assert.deepEqual(portfolioListState('  카테고리  ','organization_id','desc','9999'),{query:'카테고리',field:'all',sort:'newest',page:1000,size:25});
 assert.deepEqual(portfolioListState(['hidden'],'description','oldest','-4'),{query:'',field:'description',sort:'oldest',page:1,size:25});
});
test('portfolio links preserve the original state through list and detail navigation',()=>{
 const state=portfolioListState('산업 % & 기술','description','name','2');
 assert.equal(portfolioListHref(state,1),'?q=%EC%82%B0%EC%97%85+%25+%26+%EA%B8%B0%EC%88%A0&field=description&sort=name');
 const context=portfolioListHref(state).slice(1);
 const nested=new URLSearchParams(portfolioPageQuery(3,'별도 연결 검색',2,context));
 assert.equal(nested.get('return_portfolios'),context);
 assert.equal(nested.get('asset_query'),'별도 연결 검색');
 assert.equal(portfolioListReturn(context+'&next=https%3A%2F%2Finvalid.example#x'),context);
 assert.equal(portfolioListReturn('https://elsewhere.example/'),'');
 assert.equal(portfolioListReturn('sort=name&sort=oldest'),'');
 assert.equal(portfolioListReturn('q='+('x'.repeat(2400))),'');
});
test('exact totals produce the displayed item range and correct recovery page',()=>{
 assert.deepEqual(portfolioListPageInfo(2,26,1),{last:2,firstItem:26,lastItem:26,capped:false});
 assert.deepEqual(portfolioListPageInfo(9,26,0),{last:2,firstItem:0,lastItem:0,capped:false});
 assert.deepEqual(portfolioListPageInfo(9,0,0),{last:1,firstItem:0,lastItem:0,capped:false});
 assert.equal(portfolioListPageInfo(1000,25001,25).capped,true);
});

test('portfolio highlighting treats wildcard and regex special characters literally',async()=>{
 const {portfolioHighlight}=await import('../src/domain/portfolios/list.ts');
 const terms=portfolioHighlight('Scale 100% + [Plan] / 100X','100% + [plan]');
 assert.deepEqual(terms.filter(term=>term.match).map(term=>term.text),['100% + [Plan]']);
 assert.equal(portfolioHighlight('Plan B','[').some(term=>term.match),false);
 assert.equal(terms.map(term=>term.text).join(''),'Scale 100% + [Plan] / 100X');
});
test('dynamic size, anchor and same-origin patent breadcrumb are preserved',async()=>{
 const {portfolioOriginHref}=await import('../src/domain/portfolios/origin.ts');
 const id='0a000000-0000-4000-8000-000000000001';
 const context=portfolioListHref(portfolioListState('existing','all','modified','3','10')).slice(1)+'&anchor='+id;
 const query=new URLSearchParams({page:'2',asset_query:'related',choice_page:'3',return_portfolios:context,next:'https://foreign.example'});
 const backlink=portfolioOriginHref(id,id,query.toString());
 const parsed=new URL(backlink,'https://example.invalid');
 assert.equal(parsed.origin,'https://example.invalid');
 assert.equal(parsed.hash,'#linked-portfolio-patents');
 assert.equal(parsed.searchParams.get('return_portfolios'),context);
 assert.equal(parsed.searchParams.get('next'),null);
 assert.equal(portfolioOriginHref(id,'//foreign.example',''),undefined);
 assert.deepEqual(portfolioListPageInfo(3,26,6,10),{last:3,firstItem:21,lastItem:26,capped:false});
});
