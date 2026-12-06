import assert from 'node:assert/strict';
import {test} from 'node:test';
import {normalizeExternalNumber,previewExternalMapping} from '../src/app/account/organizations/[id]/patents/external/lookup-input.ts';

test('normalizes known pasted number forms without guessing an office or kind',()=>{
 assert.equal(normalizeExternalNumber('kipris','ＫＲ １０–２００５–００５００２６'),'1020050050026');
 assert.equal(normalizeExternalNumber('kipris','10-2005-0050026'),'1020050050026');
 assert.equal(normalizeExternalNumber('kipris','US 10-2005-0050026'),'');
 assert.equal(normalizeExternalNumber('google',' us7650331b1 '),'US-7650331-B1');
 assert.equal(normalizeExternalNumber('google','JP H12 A'),'JP-H12-A');
 assert.equal(normalizeExternalNumber('google','US-TEST001-B1'),'US-TEST001-B1');
 assert.equal(normalizeExternalNumber('google','7650331B1'),'');
 assert.equal(normalizeExternalNumber('google','US7650331'),'');
 assert.equal(normalizeExternalNumber('google','prefix https://example.invalid/US7650331B1'),'');
 assert.equal(normalizeExternalNumber('kipris','KR'+' '.repeat(80)+'1020050050026'),'');
});
test('maps only the known provider fields and leaves missing data blank',()=>{
 const fields=previewExternalMapping({title:' 표시명 ',jurisdiction:'KR',application_number:'1',publication_number:'',
  registration_number:'',rights_holder:'',filing_date:'',source:'KIPRISPlus'});
 assert.equal(fields.length,8);
 assert.equal(fields[0].value,'표시명');
 assert.deepEqual(fields.filter(field=>!field.value).map(field=>field.label),['공개번호','등록번호','권리자','출원일']);
 assert.equal(fields.some(field=>field.label==='법적 상태'),false);
});
