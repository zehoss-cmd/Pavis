import {test} from 'node:test';
import assert from 'node:assert/strict';
import {referenceRfr,sampleReferenceRfr} from '../src/domain/valuations/reference-rfr.ts';

const input={...sampleReferenceRfr,valuationDate:'2025-01-01',rightsEnd:'2026-01-01',economicEnd:'2027-01-01',
 netSales:'100000000',annualCost:'1000000',growth:'0',lowRoyalty:'3',baseRoyalty:'5',highRoyalty:'7',tax:'25',discount:'20'};
const calc=(changes={})=>{
 const result=referenceRfr({...input,...changes});
 assert.equal(result.ok,true);
 return result.value;
};

test('reproduces manual after-tax present value and does not double-apply a supplied allocation',()=>{
 const value=calc({coverage:'50'});
 // (100,000,000 x 5% - 1,000,000) x (1 - 25%) / 1.2 = 2,500,000
 assert.equal(value.base,2500000);
 assert.equal(value.rows[0].royalty,5000000);
 assert.equal(value.effectiveRoyalty,5);
 assert.equal(calc({scope:'bundle',coverage:'50'}).rows[0].royalty,2500000);
 assert.deepEqual(value.matrix.map(row=>row.discount),[18,20,22]);
 assert.ok(value.low<value.base&&value.base<value.high);
});

test('clips at the shortest of the terms and uses actual days for forecast and discount',()=>{
 const value=calc({rightsEnd:'2028-01-01',economicEnd:'2027-01-01',licenseEnd:'2025-07-01'});
 assert.deepEqual(value.limiting,['계약']);
 assert.equal(value.end,'2025-07-01');
 assert.equal(value.rows[0].days,181);
 assert.equal(value.rows[0].fullDays,365);
 const fullYearAfterTax=3000000;
 assert.ok(Math.abs(value.base-fullYearAfterTax*(181/365)/1.2**(181/365))<0.000001);
 const leap=calc({valuationDate:'2024-02-29',rightsEnd:'2025-02-28'});
 assert.equal(leap.rows[0].days,365);
 assert.equal(leap.rows[0].from,'2024-02-29');
 assert.equal(leap.rows[0].until,'2025-02-28');
});

test('rejects weak evidence, date overflow, absent scope and disordered rates',()=>{
 for(const invalid of [{sourceType:'none'},{evidence:'짧음'},{termEvidence:''},{rightsEnd:'2025-02-29'},{licenseEnd:'2024-01-01'},{scope:'bundle',coverage:''},{lowRoyalty:'6'},{netSales:'1e10'}, {rightsEnd:'2046-01-01',economicEnd:'2046-01-01'}]){
  assert.equal(referenceRfr({...input,...invalid}).ok,false,JSON.stringify(invalid));
 }
});

test('zero discount is accepted, overlapping endpoints are reported and losses have no tax credit',()=>{
 const value=calc({economicEnd:'2026-01-01',annualCost:'9000000',discount:'0'});
 assert.equal(value.base,-4000000);
 assert.equal(value.rows[0].tax,0);
 assert.deepEqual(value.limiting,['권리','경제적 수명']);
 assert.deepEqual(value.matrix.map(row=>row.discount),[0,2]);
});
