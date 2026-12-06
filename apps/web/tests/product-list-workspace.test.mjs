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
