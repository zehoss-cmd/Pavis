import assert from 'node:assert/strict';
import test from 'node:test';
import {renewalWindow,parseFamily,trademarkSearchPattern} from '../src/domain/trademarks/workspace.ts';

test('renewal dates follow the Seoul calendar at UTC and leap month boundaries',()=>{
 const clock=new Date('2028-02-28T16:05:00Z');
 assert.deepEqual(renewalWindow('overdue',clock),{today:'2028-02-29',until:null,missing:false});
 assert.equal(renewalWindow('next30',clock).until,'2028-03-30');
 assert.equal(renewalWindow('next90',clock).until,'2028-05-29');
 assert.equal(renewalWindow('missing',clock).missing,true);
});
test('family text is validated and wildcard search input stays literal',()=>{
 const form=new FormData();
 assert.ok(parseFamily(form).error);
 form.set('name',' 두 나라 ');
 form.set('description','설명');
 assert.deepEqual(parseFamily(form),{name:'두 나라',description:'설명'});
 assert.equal(trademarkSearchPattern('*'),null);
 assert.equal(trademarkSearchPattern('a_%'),'%a\\_\\%%');
});
