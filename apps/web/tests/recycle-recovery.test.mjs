import {test} from 'node:test';
import assert from 'node:assert/strict';
import {maximumRecycleBatch,recycleContext,recycleRestorePlan,recycleReviewQuery,recycleSelection,recycleSeoulDay,recycleView,
  restoredRecycleAuditHref,restoredRecycleChild,restoredRecycleParentHref} from '../src/domain/recycle/workbench.ts';
const uuid=(n)=>`b6400000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const row=(n,kind,extra={})=>({
 id:uuid(n),record_id:uuid(100+n),kind,deleted_at:'2026-12-06T11:30:00Z',expires_at:'2027-01-05T11:30:00Z',
 duplicate_application:false,already_exists:false,dependency_kind:null,dependency_id:null,dependency_archive_id:null,model_missing:false,
 ...extra,
});
test('groups deadlines by Korea day and validates deletion range and bounded selection',()=>{
 assert.equal(recycleSeoulDay('2026-12-06T15:00:00Z'),'2026-12-07');
 assert.equal(recycleView({from:'2026-02-30'}).invalidDates,true);
 assert.equal(recycleView({from:'2026-12-06',to:'2026-12-05'}).invalidDates,true);
 const params=recycleContext('from=2026-12-05&to=2026-12-06&urgent=1&page=12&return=https://example.invalid');
 assert.equal(params.toString(),'from=2026-12-05&to=2026-12-06&urgent=1&page=12');
 assert.equal(recycleReviewQuery(params,[uuid(2)]).get('selected'),uuid(2));
 assert.equal(recycleSelection(Array.from({length:maximumRecycleBatch+1},(_,i)=>uuid(i))),null);
 assert.deepEqual(recycleSelection([uuid(1).toUpperCase(),uuid(1)]),[uuid(1)]);
});
test('parent family and patent are scheduled before child and conflicts stay out of the plan',()=>{
 const family=row(1,'family');
 const asset=row(2,'asset',{dependency_kind:'family',dependency_id:family.record_id});
 const event=row(3,'legal_event',{dependency_kind:'asset',dependency_id:asset.record_id});
 const conflict=row(4,'asset',{duplicate_application:true});
 const orphan=row(5,'legal_event',{dependency_kind:'asset',dependency_id:conflict.record_id});
 const gone=uuid(6);
 const actual=recycleRestorePlan([event.id,orphan.id,asset.id,family.id,conflict.id,gone],[asset,event,orphan,conflict,family]);
 assert.deepEqual(actual.ordered.map(x=>x.id),[family.id,asset.id,event.id]);
 assert.deepEqual(actual.blocked.map(x=>[x.id,x.reason]),[[conflict.id,'duplicate'],[orphan.id,'dependency'],[gone,'gone']]);
});
test('repeat application keys are not recovered together, and restored trails use local recognized paths',()=>{
 const one=row(1,'asset',{application_number:'QA 12',jurisdiction:'KR'});
 const two=row(2,'asset',{application_number:'qa12',jurisdiction:'KR'});
 const three=row(3,'asset',{application_number:'qa12',jurisdiction:'US'});
 assert.deepEqual(recycleRestorePlan([one.id,two.id,three.id],[one,two,three]).ordered.map(x=>x.id),[three.id]);
 assert.equal(restoredRecycleChild('royalty_dcf',one.id)?.path,'valuations');
 assert.match(restoredRecycleParentHref(uuid(20),one.id,'events'),/patents\/[^/]+\/events$/);
 assert.match(restoredRecycleAuditHref(uuid(20),'product',three.id),/kind=product&operation=patent.product.restored/);
 assert.equal(restoredRecycleAuditHref('https://example.invalid','product',three.id),null);
});
