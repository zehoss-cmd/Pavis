import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseSavedReview,parseSavedReviewOrigin,savedReviewHref,savedReviewPages,savedReviewOriginValue,savedReviewRedirect,mergeReviewFilters} from '../src/lib/valuations/saved-review.ts';

test('saved assessment filters are date validated and carry only allowlisted scope across pages',()=>{
 assert.equal(parseSavedReview({record_from:'2026-02-29'}),null);
 assert.equal(parseSavedReview({record_from:'2026-11-30',record_to:'2026-11-01'}),null);
 assert.equal(parseSavedReview({record_status:['draft','final']}),null);
 const view=parseSavedReview({record_status:'draft',record_from:'2026-11-01',page:'3'});
 const raw=savedReviewOriginValue(view);
 assert.equal(raw,'record_status=draft&record_from=2026-11-01&page=3');
 assert.equal(savedReviewHref(parseSavedReviewOrigin(raw+'&next=https://example.invalid'),3,'bb000000-0000-4000-8000-000000000001'),'?'+raw+'#valuation-record-bb000000-0000-4000-8000-000000000001');
 assert.equal(mergeReviewFilters('?asset_query=a#picker',view),'?asset_query=a&record_status=draft&record_from=2026-11-01#picker');
});
test('saved assessment page ranges and redirects preserve chosen filter but never external href',()=>{
 const form=new FormData();form.set('from_list','record_status=final&page=3&next=https://example.invalid');
 assert.equal(savedReviewRedirect('delete',form,'list'),'?delete=1&record_status=final&page=3#valuation-records');
 assert.match(savedReviewRedirect('update',form,'detail'),/^\?update=1&from_list=record_status/);
 assert.deepEqual(savedReviewPages(4,51,0),{last:3,current:3,capped:false,start:0,end:0});
 assert.deepEqual(savedReviewPages(3,51,1),{last:3,current:3,capped:false,start:51,end:51});
});
