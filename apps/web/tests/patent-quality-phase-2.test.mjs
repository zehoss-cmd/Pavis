import {test} from 'node:test';
import assert from 'node:assert/strict';
import {qualityCountries,qualityPriorityRules,qualityReturnQuery} from '../src/domain/patents/quality.ts';
import {qualitySnapshotCsv,readQualitySnapshot,compareQualitySnapshots} from '../src/domain/patents/quality-snapshots.ts';

test('canonical countries include PCT and safely reject arbitrary query shapes',()=>{
 assert.deepEqual(qualityCountries('WO,KR,KR'),['KR','WO']);
 assert.deepEqual(qualityCountries('KR, WO'),[]);
 assert.deepEqual(qualityCountries('KR,WO,select=foo'),[]);
 assert.deepEqual(qualityPriorityRules([1,4,7,12],'required'),[1,4]);
 assert.deepEqual(qualityPriorityRules([1,4,7,12],'reference'),[7,12]);
 assert.equal(qualityReturnQuery('scope=organization&country=WO,KR&work=remediation&review_after=https://example.invalid'),'scope=organization&country=KR%2CWO&work=remediation');
});

test('CSV snapshot comparison validates version, organization, coverage, and chronology',()=>{
 const org='e1000000-0000-4000-8000-000000000001',id='e1000000-0000-4000-8000-000000000002';
 const previous={scope:{org,country:'KR,WO',rule:0,priority:''},at:'2026-12-05T10:00:00.000Z',findings:[{id,rule:1},{id,rule:7}]};
 const current={...previous,at:'2026-12-06T10:00:00.000Z',findings:[{id,rule:7},{id,rule:8}]};
 assert.deepEqual(readQualitySnapshot(qualitySnapshotCsv(previous)),previous);
 const changes=compareQualitySnapshots(previous,current);
 assert.deepEqual(Object.fromEntries(Object.entries(changes).map(([key,items])=>[key,items.map(item=>item.rule)])),{added:[8],resolved:[1],persistent:[7]});
 assert.equal(compareQualitySnapshots(previous,{...current,scope:{...current.scope,country:'KR'}}),null);
 assert.equal(compareQualitySnapshots(current,previous),null);
 assert.equal(readQualitySnapshot(qualitySnapshotCsv({...previous,findings:[{id,rule:1},{id,rule:1}]})),null);
 assert.equal(readQualitySnapshot(qualitySnapshotCsv(previous).replace('asset_id','other')),null);
});
