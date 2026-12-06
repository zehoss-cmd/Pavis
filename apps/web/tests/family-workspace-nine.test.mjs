import {test} from 'node:test';
import assert from 'node:assert/strict';
import {familyListPageQuery,parseFamilyListOrigin,parseFamilyListView,familyListPagination,familyRecentSearches} from '../src/lib/patents/family-list.ts';

test('family detail returns to the exact allowlisted list context and matching UUID only',()=>{
 const id='bb000000-0000-4000-8000-000000000001';
 const options=parseFamilyListView({q:'패밀리',page:'2',size:'10',mine:'1',sort:'my_updated',anchor:id.toUpperCase()});
 const query=familyListPageQuery(options.q,options.page,options.sort,options);
 assert.equal(parseFamilyListOrigin(query+'&redirect=https://example.invalid',id),query);
 assert.equal(parseFamilyListOrigin(query,'bb000000-0000-4000-8000-000000000002'),null);
 assert.equal(parseFamilyListOrigin('https://example.invalid/path',id),null);
 assert.equal(parseFamilyListView({sort:'my_updated',size:'901',anchor:'unsafe'}).sort,'name');
 assert.equal(familyListPagination(3,25,5,10).first,21);
 assert.equal(familyListPagination(3,25,5,10).last,3);
});
test('recent searches reject malformed data, trim duplicates and cap local history',()=>{
 assert.deepEqual(familyRecentSearches('[" 체크 ","체크","A",null,{"name":"bad"}]'),['체크','A']);
 assert.deepEqual(familyRecentSearches('{bad'),[]);
 assert.equal(familyRecentSearches(JSON.stringify(Array.from({length:20},(_,i)=>'s'+i))).length,8);
});
