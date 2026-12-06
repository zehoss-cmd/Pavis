import {test} from 'node:test';
import assert from 'node:assert/strict';
import {launchYearLabel,productListOptions,productOptionsQuery} from '../src/domain/products/list-options.ts';
import {productCompareCells,toggleProductComparison} from '../src/domain/products/list-comparison.ts';
import {productDetailContext,productListQuery,productReturnContext} from '../src/domain/products/revenue-filter.ts';

const options=(raw)=>productListOptions(new URLSearchParams(raw));
test('legacy year, inclusive bounds, open bounds and invalid range are distinct',()=>{
 assert.equal(launchYearLabel(options('launch_year=2025')),'2025년');
 assert.equal(launchYearLabel(options('launch_from=2024&launch_to=2026')),'2024–2026년');
 assert.equal(launchYearLabel(options('launch_from=2024')),'2024년 이후(포함)');
 assert.equal(launchYearLabel(options('launch_to=2020')),'2020년 이전(포함)');
 assert.equal(options('launch_from=2026&launch_to=2025').rangeError,'order');
 assert.equal(options('launch_from=%D7%90&launch_to=2025').rangeError,'invalid');
 assert.equal(productOptionsQuery(options('launch_from=2026&launch_to=2026')),'launch_year=2026');
});
test('table mode and bounds stay intact through detail and pagination context',()=>{
 const query=productOptionsQuery(options('launch_from=2020&launch_to=2024&view=table&currency=USD&sort=name'));
 const context=productDetailContext('제품','present','3',query);
 const returned=productReturnContext(context.get('return_query'),context.get('return_revenue'),context.get('return_page'),context.get('return_options'));
 assert.equal(returned.options,query);
 assert.equal(productListQuery(returned.q,returned.filter,returned.page,returned.options),
  '?launch_from=2020&launch_to=2024&currency=USD&sort=name&view=table&q=%EC%A0%9C%ED%92%88&revenue=present&page=3');
 assert.equal(productOptionsQuery(options('view=https%3A%2F%2Fexample.com&next=bad')),'');
});
test('comparison rejects unauthorized IDs and caps selection at three, retaining zero as entered',()=>{
 const allowed=new Set(['a','b','c','d']);
 assert.deepEqual(toggleProductComparison(['a','b','foreign','c'],'d',allowed),['a','b','c']);
 assert.deepEqual(toggleProductComparison(['a','b','c'],'b',allowed),['a','c']);
 assert.deepEqual(toggleProductComparison(['a'],'foreign',allowed),['a']);
 assert.deepEqual(productCompareCells({id:'x',name:'제품',launch_year:null,revenue_year:2025,revenue_amount:0,revenue_currency:'USD'}),{launch:'미입력',year:'2025년',currency:'USD',amount:'0'});
});
test('missing-year filter wins over ranges and header sorts alternate real columns',async()=>{
 const {recentProductYears,koreanCurrentYear,productOrder,productHeaderSort}=await import('../src/domain/products/list-options.ts');
 const missing=options('launch_from=2026&launch_to=2020&launch_undated=1');
 assert.equal(launchYearLabel(missing),'출시연도 미입력');
 assert.equal(productOptionsQuery(missing),'launch_undated=1');
 assert.equal(productHeaderSort('launch','launch_year').next,'launch_asc');
 assert.equal(productHeaderSort('year','revenue_asc').direction,'ascending');
 assert.deepEqual(productOrder('name_desc'),{column:'name',ascending:false});
 assert.deepEqual(recentProductYears(koreanCurrentYear(new Date('2025-12-31T15:00:00Z')),3),[2026,2025,2024]);
});
test('comparison group and missing warnings use exact recorded year, currency and zero',async()=>{
 const {comparisonGroup,comparisonProductIds,productMissingFields}=await import('../src/domain/products/list-comparison.ts');
 const good={id:'50000000-0000-4000-8000-000000000001',name:'zero',launch_year:2025,revenue_year:2025,revenue_amount:0,revenue_currency:'KRW'};
 assert.equal(comparisonGroup(good),'2025:KRW');
 assert.deepEqual(productMissingFields(good),[]);
 assert.equal(comparisonGroup({...good,revenue_amount:null}),'');
 assert.deepEqual(productMissingFields({...good,launch_year:null,revenue_amount:null}),['출시연도','매출액']);
 assert.deepEqual(comparisonProductIds([good.id,'not-a-uuid',good.id]),[good.id]);
});
