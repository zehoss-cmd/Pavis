import test from 'node:test';
import assert from 'node:assert/strict';
import {readListingDraft,readListingRevision} from '../src/domain/marketplace/listings.ts';
function form(values={}) {
 const f=new FormData();
 for(const [key,value] of Object.entries({
  category:'food',mode:'license',headline:'  식품 보관 기술  ',summary:'  냉장 제품의 보관 중 품질 변화를 줄이는 데 활용합니다.  ',revision:'7',...values
 })) f.set(key,value);
 return f;
}
test('a draft requires independently authored, bounded content and allowed choices',()=>{
 assert.deepEqual(readListingDraft(form()),{category:'food',mode:'license',headline:'식품 보관 기술',summary:'냉장 제품의 보관 중 품질 변화를 줄이는 데 활용합니다.'});
 for(const patch of [{category:'toString'},{mode:'unknown'},{headline:'짧음'},{summary:'x'.repeat(501)},{summary:'상세 문의는 example@example.invalid로 부탁드립니다.'},{summary:'설명은 https://example.invalid 주소에서 확인 가능'}]){
  assert.equal(readListingDraft(form(patch)),null);
 }
});
test('only non-negative signed PostgreSQL integer revisions are accepted',()=>{
 assert.equal(readListingRevision(form()),7);
 assert.equal(readListingRevision(form({revision:'0'})),0);
 for(const revision of ['','-1','1.1',' 1 ','1e0','2147483648']){
  assert.equal(readListingRevision(form({revision})),null);
 }
});
