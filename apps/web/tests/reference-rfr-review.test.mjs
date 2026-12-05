import {test} from 'node:test';
import assert from 'node:assert/strict';
import {referenceRfr,referenceRfrTerm,sampleReferenceRfr} from '../src/domain/valuations/reference-rfr.ts';
import {rfrMoneyInUnit,rfrMoneyToBase,rfrMoneyUnits} from '../src/domain/valuations/reference-rfr-money.ts';
import {referenceRfrCsv} from '../src/domain/valuations/reference-rfr-csv.ts';

test('all won display units round-trip exactly including cent precision',()=>{
 for(const [unit] of rfrMoneyUnits)for(const amount of ['','0','0.01','1','10000','999999999999.99','1000000000000']){
  assert.equal(rfrMoneyToBase(rfrMoneyInUnit(amount,unit),unit),amount,unit);
 }
 assert.equal(rfrMoneyToBase('1,234.5','10000'),'12345000');
 for(const value of ['-1','1e6','1,23','0.0001','1000000000000.01'])assert.equal(rfrMoneyToBase(value,'1'),null,value);
 assert.equal(rfrMoneyToBase('0.000001','10000'),'0.01');
 assert.equal(rfrMoneyToBase('0.0000001','10000'),null);
});

test('preview and main valuation use the same limiting term and partial-year horizon',()=>{
 const term=referenceRfrTerm(sampleReferenceRfr);
 const result=referenceRfr(sampleReferenceRfr);
 assert.deepEqual(term,{ok:true,end:'2030-07-01',years:4,days:181,limiting:['경제적 수명']});
 assert.equal(term.end,result.value.end);
 assert.equal(term.days,result.value.rows.at(-1).days);
 assert.equal(referenceRfrTerm({...sampleReferenceRfr,valuationDate:''}),null);
 assert.equal(referenceRfrTerm({...sampleReferenceRfr,licenseEnd:'2025-12-31'}).ok,false);
});

test('sensitivity spread changes only the range and not the central cash flows',()=>{
 const initial=referenceRfr(sampleReferenceRfr);
 const wider=referenceRfr(sampleReferenceRfr,5);
 assert.equal(initial.ok,true);assert.equal(wider.ok,true);
 assert.equal(initial.value.base,wider.value.base);
 assert.deepEqual(initial.value.rows,wider.value.rows);
 assert.deepEqual(wider.value.matrix.map(row=>row.discount),[7,12,17]);
 assert.ok(wider.value.low<initial.value.low);assert.ok(wider.value.high>initial.value.high);
});

test('review CSV has year and range details but never includes free-text evidence',()=>{
 const inputs={...sampleReferenceRfr,evidence:'=TEST: 비공개 비교 계약',termEvidence:'=TEST: 비공개 경제적 수명 이유'};
 const {value}=referenceRfr(inputs,3);
 const csv=referenceRfrCsv(inputs,value,true);
 assert.ok(csv.startsWith('\uFEFF'));
 assert.match(csv,/"가상 예시로 시작한 평가"/);
 assert.match(csv,/"최종 효익 종료일","2030-07-01"/);
 assert.match(csv,/"할인율 변동폭 \(%p\)",3.00/);
 assert.match(csv,/"기준 현재가치",737214255.10/);
 assert.match(csv,/5\.00,"2030-01-01","2030-07-01",181\.00,365\.00/);
 assert.doesNotMatch(csv,/비공개|=TEST/);
});
