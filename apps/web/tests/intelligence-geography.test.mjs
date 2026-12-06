import {test} from 'node:test';
import assert from 'node:assert/strict';
import {countryName,geographyFill,geographyList,registeredJurisdiction} from '../src/lib/patents/geography-explorer.ts';

const rows=[{jurisdiction:'WO',total:3,applications:2,registrations:0},{jurisdiction:'KR',total:9,applications:6,registrations:5},{jurisdiction:'US',total:7,applications:7,registrations:2}];
test('jurisdiction names, codes and independent totals can be ranked without mutating scoped input',()=>{
 assert.match(countryName('WO'),/PCT/);
 assert.deepEqual(geographyList(rows,'pct','total').map(row=>row.jurisdiction),['WO']);
 assert.deepEqual(geographyList(rows,'kr','total').map(row=>row.jurisdiction),['KR']);
 assert.deepEqual(geographyList(rows,'','applications').map(row=>row.jurisdiction),['US','KR','WO']);
 assert.deepEqual(rows.map(row=>row.jurisdiction),['WO','KR','US']);
 assert.equal(geographyFill(2,3),'66.7%');
 assert.equal(geographyFill(0,0),'—');
});
test('bookmarked selections may only choose an already visible jurisdiction',()=>{
 assert.equal(registeredJurisdiction('kr',rows),'KR');
 assert.equal(registeredJurisdiction('JP',rows),'');
 assert.equal(registeredJurisdiction(['KR'],rows),'');
 assert.equal(registeredJurisdiction('../../outside',rows),'');
});
