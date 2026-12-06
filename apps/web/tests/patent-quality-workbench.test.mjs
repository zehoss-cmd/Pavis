import {test} from 'node:test';
import assert from 'node:assert/strict';
import {qualityView,qualityScopeQuery,sortQualityRows,visibleQualityRules,qualityReturnQuery} from '../src/domain/patents/quality.ts';
import {qualityCsv} from '../src/domain/patents/quality-csv.ts';

test('country, priority and rule are scoped to the selected scan and returned from the detail',()=>{
 const org=qualityScopeQuery('KR','findings',7,true);
 assert.equal(org.get('country'),'KR');
 assert.equal(org.get('rule'),'7');
 assert.equal(org.get('scope'),'organization');
 assert.equal(org.get('sort'),'findings');
 assert.equal(qualityReturnQuery(org.toString()),org.toString());
 assert.equal(qualityScopeQuery('KR','findings',7,false).get('scope'),null);
 assert.equal(qualityView(new URLSearchParams('country=KR,BAD&sort=other')).toString(),'');
});

test('finding priority is stable for ties and does not count hidden rules',()=>{
 const rows=[{name:'A',rules:[1]},{name:'B',rules:[1,2]},{name:'C',rules:[2,3]}];
 assert.deepEqual(sortQualityRows(rows,'findings',r=>r.rules.length).map(r=>r.name),['B','C','A']);
 assert.deepEqual(sortQualityRows(rows,'findings',r=>visibleQualityRules(r.rules,2).length).map(r=>r.name),['B','C','A']);
 assert.deepEqual(rows.map(r=>r.name),['A','B','C']);
 assert.deepEqual(visibleQualityRules([1,2,3],2),[2]);
});

test('result CSV labels the scan boundary, selected rules and preserves spreadsheet escaping',()=>{
 const csv=qualityCsv('2026-12-06',2,51,[['id','=1+1','KR','123','권리자 누락']],'조직 전체 · KR');
 assert.match(csv,/"점검 항목","점검 범위"/);
 assert.match(csv,/"2026-12-06","2","51","id","'=1\+1","KR","123","권리자 누락","조직 전체 · KR"/);
 assert.doesNotMatch(csv,/발명자 누락/);
});
