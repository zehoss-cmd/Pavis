import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recycleContext,recycleResults,recycleTimeLeft,recycleView,restoredRecycleTarget,recycleConfirmText} from '../src/domain/recycle/workbench.ts';
const id='22222222-2222-4222-8222-222222222222';
const entries=[
 {id:'1',kind:'product',name:'가방 A',expires_at:'2026-12-20T00:00:00Z'},
 {id:'2',kind:'product',name:'가방 B',expires_at:'2026-12-08T00:00:00Z'},
 {id:'3',kind:'asset',name:'가방 특허',expires_at:'2026-12-07T00:00:00Z'},
];
test('the loaded window is searchable by literal name, kind, and deadline without mutating source order',()=>{
 assert.deepEqual(recycleResults(entries,recycleView({kind:'product',q:' 가방 ',sort:'expiring'})).map(x=>x.id),['2','1']);
 assert.deepEqual(entries.map(x=>x.id),['1','2','3']);
 assert.equal(recycleResults(entries,recycleView({q:'_'})).length,0);
 const unnamed={...entries[0],kind:'royalty_dcf',name:null};
 assert.equal(recycleResults([unnamed],recycleView({q:'금액평가'})).length,1);
 assert.equal(recycleResults([unnamed],recycleView({q:'가방'})).length,0);
});
test('deadline labels distinguish short, urgent, expired and invalid clocks',()=>{
 const now=Date.parse('2026-12-07T23:30:00Z');
 assert.deepEqual(recycleTimeLeft(entries[1].expires_at,now),{label:'1시간 미만 남음',urgent:true});
 assert.equal(recycleTimeLeft(entries[0].expires_at,now).urgent,false);
 assert.match(recycleTimeLeft(entries[2].expires_at,now).label,/기한 만료/);
 assert.equal(recycleTimeLeft('bad',now).urgent,false);
});
test('return filters and authoritative links are constrained to recognized values and same-organization paths',()=>{
 const params=recycleContext('kind=product&q=%25&sort=expiring&url=https%3A%2F%2Fexample.invalid');
 assert.equal(params.toString(),'kind=product&q=%25&sort=expiring');
 assert.equal(restoredRecycleTarget(id,'product',id)?.href,`/account/organizations/${id}/products/${id}`);
 assert.equal(restoredRecycleTarget(id,'legal_event',id),null);
 assert.equal(restoredRecycleTarget(id,'product','https://example.invalid'),null);
 assert.match(recycleConfirmText(entries[2]),/자동 복구되지 않습니다/);
});
