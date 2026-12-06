import assert from 'node:assert/strict';
import test from 'node:test';
import {mergeAssetEdit,reviewAssetEdit,readAssetEditVersion} from '../src/domain/workspace/asset-edit.ts';
import {canonicalProductEdit,productEditGroups,patentEditGroups} from '../src/domain/workspace/asset-edit-fields.ts';
test('different user edits merge without discarding either version',()=>{
 const base={name:'제품',launch_year:'2025'},latest={...base,name:'첫 계정의 이름'},mine={...base,launch_year:'2026'};
 assert.deepEqual(mergeAssetEdit(productEditGroups,base,mine,latest,{}),{name:'첫 계정의 이름',launch_year:'2026'});
 assert.equal(reviewAssetEdit(productEditGroups,base,mine,latest)[0].overlap,false);
});
test('different edits to currency and year still conflict as a single revenue assumption',()=>{
 const base={revenue_year:'2025',revenue_currency:'KRW',revenue_amount:'1,200.00'};
 const a=canonicalProductEdit(base), b=canonicalProductEdit({...base,revenue_currency:'USD'}), c=canonicalProductEdit({...base,revenue_year:'2026'});
 assert.equal(a.revenue_amount,'1200');
 const groups=reviewAssetEdit(productEditGroups,a,b,c);
 assert.equal(groups[0].overlap,true);
 assert.equal(mergeAssetEdit(productEditGroups,a,b,c,{}),null);
 assert.deepEqual(mergeAssetEdit(productEditGroups,a,b,c,{[groups[0].id]:'latest'}),c);
 assert.deepEqual(mergeAssetEdit(productEditGroups,a,b,c,{[groups[0].id]:'mine'}),b);
});
test('patent status and its evidence cannot silently diverge; invalid versions fail closed',()=>{
 const base={legal_status:'pending',verified_date:'2026-01-01'},mine={...base,legal_status:'granted'},latest={...base,verified_date:'2026-02-01'};
 assert.equal(mergeAssetEdit(patentEditGroups,base,mine,latest,{}),null);
 assert.equal(readAssetEditVersion('2026-01-01T01:01:01.123456+00:00'),'2026-01-01T01:01:01.123456+00:00');
 for(const token of [undefined,'2026-01-01','now','2026-01-01T01:01:01+09:00','*'])assert.equal(readAssetEditVersion(token),null);
});
