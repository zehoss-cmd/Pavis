import {test} from 'node:test';
import assert from 'node:assert/strict';
import {patentReviewWindow,patentReviewNeighbors} from '../src/lib/patents/review-window.ts';
import {patentListReviewSearch} from '../src/lib/patents/search.ts';

test('review windows contain the current page and at most one neighbor per adjacent page',()=>{
 assert.deepEqual(patentReviewWindow(1),{start:0,end:25});
 assert.deepEqual(patentReviewWindow(2),{start:24,end:50});
 assert.deepEqual(patentReviewWindow(1000),{start:24974,end:24999});
 const rows=Array.from({length:27},(_,i)=>({id:String(i+25)}));
 assert.deepEqual(patentReviewNeighbors(rows,'26',2,24),{position:26,previous:'25',next:'27'});
 assert.equal(patentReviewNeighbors(rows,'25',2,24),null);
 assert.equal(patentReviewNeighbors(rows,'not-in-filter',2,24),null);
 assert.equal(patentReviewNeighbors([{id:'only'}],'only',1,0).next,null);
});

test('an explicit empty list query enables navigation but a directly opened record does not',()=>{
 assert.equal(patentListReviewSearch(undefined),null);
 assert.equal(patentListReviewSearch(['sort=title']),null);
 assert.equal(patentListReviewSearch('').page,1);
 assert.equal(patentListReviewSearch('country=KR&page=2&redirect=https://example.com').page,2);
 assert.equal(patentListReviewSearch('x'.repeat(4097)),null);
});
