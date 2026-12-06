import assert from 'node:assert/strict';
import test from 'node:test';
import {followupToday,followupDueLabel,readFollowupFields,readFollowupQuery,followupQuery} from '../src/domain/patents/follow-up.ts';
test('relative due day uses Seoul date and handles leap dates',()=>{
 const today=followupToday(new Date('2028-02-28T15:01:00Z'));
 assert.equal(today,'2028-02-29');
 assert.equal(followupDueLabel('2028-02-29',today),'오늘 예정');
 assert.equal(followupDueLabel('2028-03-01',today),'D-1');
 assert.equal(followupDueLabel('2028-02-27',today),'기한 경과 · 2일');
});
test('task fields and filters validate explicitly entered dates and known values',()=>{
 const f=new FormData();
 f.set('title',' 상태 확인 ');f.set('kind','verification');f.set('due_date','2028-02-29');
 assert.deepEqual(readFollowupFields(f),{title:'상태 확인',kind:'verification',due_date:'2028-02-29'});
 f.set('due_date','2027-02-29');assert.equal(readFollowupFields(f),null);
 f.set('due_date','2028-02-29');f.set('title','  ');assert.equal(readFollowupFields(f),null);
 assert.equal(followupQuery(readFollowupQuery({bucket:'overdue',kind:'maintenance',page:'5'}),2),'?bucket=overdue&kind=maintenance&page=2');
 assert.deepEqual(readFollowupQuery({bucket:'unknown',kind:'constructor',page:'9999'}),{bucket:'open',kind:'',page:100});
});
