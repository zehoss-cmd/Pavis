import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parsePatentCsv} from '../src/lib/patents/csv-import.ts';
import {categorizeImportIssues,groupImportIssues} from '../src/app/account/organizations/[id]/patents/import/import-review-issues.ts';

test('parseable CSV preserves rows and original location, structural errors do not invent rows',()=>{
 const parsed=parsePatentCsv('title,jurisdiction,application_number\n,KR,10-42\nSynthetic,US,11');
 assert.equal(parsed.rows.length,2);
 assert.equal(parsed.locations?.[0],'CSV 레코드 마지막 줄 2');
 assert.match(parsed.errors[0],/데이터 1번 \(CSV 레코드 마지막 줄 2\)/);
 assert.equal(parsePatentCsv('title,unknown\na,b').rows.length,0);
 assert.equal(parsePatentCsv('title,jurisdiction,application_number\n"\n').rows.length,0);
});
test('category filters preserve source positions and all errors exactly once',()=>{
 const errors=['데이터 1번 (XLSX 2행): 출원번호를 입력해 주세요.', '데이터 2번: filing_date는 유효한 YYYY-MM-DD 날짜여야 합니다.',
  '데이터 3번: 같은 국가의 출원번호가 이미 등록되어 있습니다.','데이터 4번: source는 500자 이하여야 합니다.','파일 제목 행 오류'];
 const categories=categorizeImportIssues(errors);
 assert.equal(categories.required[0].source,'XLSX 2행');
 assert.equal(categories.dated[0].row,1);
 assert.equal(categories.duplicate[0].row,2);
 assert.equal(categories.other[0].row,3);
 assert.equal(categories.file[0].row,null);
 assert.equal(categories.all.length,5);
 assert.equal(groupImportIssues(errors).size,4);
});
