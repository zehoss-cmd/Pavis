import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suggestedKoreanApplicationNumber } from '../src/lib/patents/registration-input.ts';

test('suggests only a format change for Korean patent application numbers',()=>{
 assert.equal(suggestedKoreanApplicationNumber('KR','KR 10-2026-0000042'),'1020260000042');
 assert.equal(suggestedKoreanApplicationNumber('KR','１０－２０２６－０００００４２'),'1020260000042');
 assert.equal(suggestedKoreanApplicationNumber('KR','1020260000042'),null);
 assert.equal(suggestedKoreanApplicationNumber('US','KR 10-2026-0000042'),null);
 assert.equal(suggestedKoreanApplicationNumber('KR','KR 10-2026-0000042 A'),null);
 assert.equal(suggestedKoreanApplicationNumber('KR','20-2026-0000042'),null);
 assert.equal(suggestedKoreanApplicationNumber('KR','KR 10-2026-00042'),null);
});
