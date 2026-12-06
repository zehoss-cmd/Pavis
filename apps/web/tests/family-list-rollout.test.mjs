import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseFamilyListView,familyListPageQuery,familyListPagination} from '../src/lib/patents/family-list.ts';

test('family sort and paging are allowlisted, local and stable',()=>{
 assert.deepEqual(parseFamilyListView({q:' A ',page:'3',sort:'updated'}),{q:'A',page:3,sort:'updated',size:25,mine:false,anchor:''});
 assert.deepEqual(parseFamilyListView({q:['A'],page:'-1',sort:'url=https://example.invalid'}),{q:'',page:1,sort:'name',size:25,mine:false,anchor:''});
 assert.equal(familyListPageQuery('/? A',2,'name_desc'),'?q=%2F%3F+A&sort=name_desc&page=2');
 assert.equal(familyListPageQuery('',1,'name'),'?');
});
test('family pagination computes exact results, finite jumps and stale page recovery',()=>{
 assert.deepEqual(familyListPagination(2,28,3),{last:2,current:2,first:26,lastItem:28,capped:false});
 assert.equal(familyListPagination(4,25,0).current,1);
 assert.equal(familyListPagination(4,0,0).last,1);
 assert.equal(familyListPagination(999,100000,25).last,1000);
 assert.equal(familyListPagination(999,100000,25).capped,true);
});
