import test from 'node:test';
import assert from 'node:assert/strict';
import {trademarkQualityConditions} from '../src/domain/trademarks/quality.ts';
import {trademarkFilters,trademarkHref} from '../src/domain/trademarks/registry.ts';

test('quality queue URLs preserve ordinary filters and reject unknown modes',()=>{
 const f=trademarkFilters({q:'테스트',jurisdiction:'KR',status:'registered',renewal:'next30',quality:'registrationNumber',page:'2'});
 const url=new URL(trademarkHref('/trademarks',f),'https://example.com');
 assert.equal(url.searchParams.get('quality'),'registrationNumber');
 assert.equal(url.searchParams.get('q'),'테스트');
 assert.equal(url.searchParams.get('jurisdiction'),'KR');
 assert.equal(url.searchParams.get('renewal'),'next30');
 assert.equal(url.searchParams.get('page'),'2');
 assert.equal(trademarkFilters({quality:'__proto__'}).quality,'');
 assert.equal(trademarkFilters({quality:['registrationNumber','familyLink']}).quality,'');
});

test('registration gaps apply to registered marks, other gaps do not change status',()=>{
 assert.deepEqual(trademarkQualityConditions,{
  registrationNumber:[['eq','status','registered'],['is','registration_number',null]],
  registrationDate:[['eq','status','registered'],['is','registration_date',null]],
  niceClasses:[['eq','nice_classes','{}']],
  familyLink:[['is','family_id',null]],
 });
});
