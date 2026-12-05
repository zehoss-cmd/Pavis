import assert from 'node:assert/strict';
import test from 'node:test';
import {emptyReferenceRfr,referenceRfr,referenceRfrReadiness,sampleReferenceRfr} from '../src/domain/valuations/reference-rfr.ts';
import {formatRfrAmount,formatRfrAmountDelta,compareReferenceRfr,referenceRfrBrief,referenceRfrDrivers,referenceRfrReconcile,referenceRfrSnapshot} from '../src/domain/valuations/reference-rfr-decision.ts';

const calc=(input=sampleReferenceRfr)=>{
 const result=referenceRfr(input);
 assert.ok(result.ok);
 return result.value;
};

test('readiness checks dates, evidence, attribution, rate order and finance limit separately',()=>{
 assert.ok(Object.values(referenceRfrReadiness(emptyReferenceRfr)).every(Boolean));
 assert.deepEqual(referenceRfrReadiness(sampleReferenceRfr),{term:null,royalty:null,finance:null});
 assert.match(referenceRfrReadiness({...sampleReferenceRfr,termEvidence:' '.repeat(12)}).term,/10자/);
 assert.match(referenceRfrReadiness({...sampleReferenceRfr,scope:'bundle'}).royalty,/배분율/);
 assert.match(referenceRfrReadiness({...sampleReferenceRfr,lowRoyalty:'4'}).royalty,/하한 ≤ 기준/);
 const oversized={...sampleReferenceRfr,netSales:'1000000000000',growth:'100'};
 assert.match(referenceRfrReadiness(oversized).finance,/계산 한도/);
 assert.equal(referenceRfr(oversized).ok,false);
});

test('comparison is signed and blocks incompatible scenarios, with no percent on non-positive bases',()=>{
 const input=sampleReferenceRfr,a=referenceRfrSnapshot(input,calc(),true);
 assert.deepEqual(compareReferenceRfr(a,{...a,base:a.base*2}),{ok:true,delta:a.base,percent:100});
 assert.equal(compareReferenceRfr(a,{...a,base:a.base/2}).percent,-50);
 assert.equal(compareReferenceRfr({...a,base:0},a).percent,null);
 assert.equal(compareReferenceRfr({...a,base:-1},a).percent,null);
 for(const b of [{...a,currency:'USD'},{...a,date:'2027-01-01'},{...a,example:false}])assert.equal(compareReferenceRfr(a,b).ok,false);
 assert.equal('evidence' in a,false);
});

test('one-way drivers match constrained matrix settings and reconcile positive and negative cashflows',()=>{
 for(const input of [sampleReferenceRfr,{...sampleReferenceRfr,discount:'0'},{...sampleReferenceRfr,annualCost:'500000000'}]){
  const value=calc(input),drivers=referenceRfrDrivers(value,Number(input.discount));
  assert.equal(drivers.length,2);
  assert.ok(drivers[0].high-drivers[0].low>=drivers[1].high-drivers[1].low);
  const vals=value.matrix.find(row=>row.discount===Number(input.discount)).values;
  const royalty=drivers.find(item=>item.key==='royalty');
  assert.equal(royalty.low,Math.min(...vals)-value.base);
  assert.equal(royalty.high,Math.max(...vals)-value.base);
  const totals=referenceRfrReconcile(value);
  assert.ok(Math.abs(totals.net+totals.discountEffect-value.base)<0.01);
  assert.ok(Math.abs(totals.royalty-totals.cost-totals.tax-totals.net)<0.01);
  if(value.base<0)assert.ok(totals.discountEffect>0);
 }
});

test('copy brief labels examples and never includes raw evidence or sales and cost assumptions',()=>{
 const brief=referenceRfrBrief({...sampleReferenceRfr,evidence:'SECRET SECRET',termEvidence:'OTHER SECRET'},calc(),true,'test-model');
 for(const content of ['가상 예시','737,214,255 KRW','test-model','공인 감정'])assert.ok(brief.includes(content));
 for(const content of ['SECRET','10,000,000,000','20,000,000'])assert.ok(!brief.includes(content));
});

test('screen amounts truncate both signs and suppress negative zero without affecting rates',()=>{
 assert.equal(formatRfrAmount(1234.99),'1,234');
 assert.equal(formatRfrAmount(-1234.99),'-1,234');
 assert.equal(formatRfrAmount(-0.99),'0');
 assert.equal(formatRfrAmountDelta(-0.99),'0');
 assert.equal(formatRfrAmountDelta(-9.99),'−9');
 assert.equal(formatRfrAmountDelta(9.99),'+9');
});
