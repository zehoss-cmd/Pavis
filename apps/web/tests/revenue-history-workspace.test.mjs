import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
 filterAnnualRevenueYears,revenueReviewHistoryParams,revenueReviewHistoryStatus,revenueReviewLastPage,revenueReviewSnapshotDifference,
} from '../src/domain/products/revenue-review-history.ts';
test('annual period retains both endpoints and leaves the source untouched',()=>{
 const rows=[{revenue_year:2026},{revenue_year:2025},{revenue_year:2024},{revenue_year:2020}];
 assert.deepEqual(filterAnnualRevenueYears(rows,2024,2025).rows.map(row=>row.revenue_year),[2025,2024]);
 assert.deepEqual(filterAnnualRevenueYears(rows,null,2020).rows,[rows[3]]);
 assert.equal(filterAnnualRevenueYears(rows,2026,2025).invalid,true);
 assert.equal(rows.length,4);
});
test('review filters allow only valid status and retain authorized list context when paging',()=>{
 assert.equal(revenueReviewHistoryStatus('pending'),'pending');
 assert.equal(revenueReviewHistoryStatus('not_requested'),'');
 assert.equal(revenueReviewHistoryStatus(['pending','reviewed']),'');
 const context=new URLSearchParams({return_page:'7',return_query:'sample'});
 const query=revenueReviewHistoryParams(context,2024,'superseded',3);
 assert.equal(query.toString(),'return_page=7&return_query=sample&year=2024&status=superseded&page=3');
 assert.equal(revenueReviewHistoryParams(query,null,'',1).toString(),context.toString());
 assert.equal(revenueReviewLastPage(26),2);assert.equal(revenueReviewLastPage(0),1);assert.equal(revenueReviewLastPage(25001),1000);
});
test('snapshot comparison flags exact fields without conflating zero and missing or converting currency',()=>{
 const prior={name:'old',revenue_year:2024,revenue_amount:0,revenue_currency:'KRW'};
 const current={name:'new',revenue_year:2025,revenue_amount:null,revenue_currency:'USD'};
 const rows=revenueReviewSnapshotDifference(prior,current);
 assert.equal(rows.filter(row=>row.changed).length,4);
 assert.deepEqual(rows[2],{label:'매출액',before:'0',after:'미입력',changed:true});
 assert.deepEqual(rows[3],{label:'매출 통화',before:'KRW',after:'USD',changed:true});
 assert.equal(revenueReviewSnapshotDifference(prior,prior).some(row=>row.changed),false);
});
