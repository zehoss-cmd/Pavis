import { test, expect } from '@playwright/test';
import path from 'node:path';

test('changing the selected file requires a new preview before import', async ({page}) => {
 await page.goto('/');
 const file=page.locator('input[type=file]');
 await file.setInputFiles({name:'first.csv',mimeType:'text/csv',buffer:Buffer.from('title,jurisdiction,application_number\nfirst.csv,KR,1001')});
 await page.getByRole('button',{name:'파일 검토',exact:true}).click();
 await expect(page.getByRole('cell',{name:'first.csv'})).toBeVisible();
 await expect(page.getByRole('button',{name:'확인 후 등록'})).toBeVisible();
 await file.setInputFiles({name:'second.csv',mimeType:'text/csv',buffer:Buffer.from('title,jurisdiction,application_number\nsecond.csv,KR,1002')});
 await expect(page.getByText('파일이 변경되었습니다.',{exact:false})).toBeVisible();
 await expect(page.getByRole('button',{name:'확인 후 등록'})).toHaveCount(0);
 await page.getByRole('button',{name:'파일 검토',exact:true}).click();
 await expect(page.getByRole('cell',{name:'second.csv'})).toBeVisible();
 await expect(page.getByRole('cell',{name:'first.csv'})).toHaveCount(0);
 await page.getByRole('button',{name:'확인 후 등록'}).click();
 await expect(page.getByText('1건의 특허를 등록했습니다.',{exact:false})).toBeVisible();
});

test('confirmation cancel and Escape do not submit; confirm submits once', async ({page}) => {
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');
 const trigger=page.getByRole('button',{name:'특허 삭제',exact:true});
 const dialog=page.getByRole('dialog',{name:'특허 삭제 확인'});
 const count=page.getByLabel('제출 횟수');
 await trigger.click();
 await expect(dialog).toBeVisible();
 await dialog.getByRole('button',{name:'취소'}).click();
 await expect(dialog).toBeHidden();
 await expect(count).toHaveText('0');
 await trigger.click();
 await page.keyboard.press('Escape');
 await expect(dialog).toBeHidden();
 await expect(count).toHaveText('0');
 await trigger.click();
 await dialog.getByRole('button',{name:'특허 삭제'}).click();
 await expect(count).toHaveText('1');
});

test('download reports pending, successful file and errors without saving HTML', async ({page}) => {
 let status=200, type='text/csv; charset=utf-8';
 await page.route('**/test-download',async route=>{
  await new Promise(resolve=>setTimeout(resolve,250));
  await route.fulfill({status,contentType:type,body:'sample'});
 });
 await page.goto('/');
 const downloadSection=page.getByRole('region',{name:'다운로드'});
 const button=downloadSection.getByRole('button',{name:'CSV 다운로드'});
 const file=page.waitForEvent('download');
 await button.click();
 await expect(page.getByRole('button',{name:'파일 준비 중...'})).toBeDisabled();
 expect((await file).suggestedFilename()).toBe('example.csv');
 await expect(page.getByText('다운로드가 시작되었습니다.',{exact:false})).toBeVisible();
 status=413;
 await button.click();
 await expect(downloadSection.getByRole('alert')).toContainText('검색 조건을 좁힌');
 status=409;
 await button.click();
 await expect(downloadSection.getByRole('alert')).toContainText('평가 자료가 완전하지 않아');
 status=401;
 await button.click();
 await expect(downloadSection.getByRole('alert')).toContainText('로그인 상태와 접근 권한');
 status=200; type='text/html';
 await button.click();
 await expect(downloadSection.getByRole('alert')).toContainText('파일을 준비하지 못했습니다');
});


test('invalid and duplicate CSV rows cannot be registered', async ({page}) => {
 await page.goto('/');
 const file=page.locator('input[type=file]');
 const select=async (name:string,content:string) => {
  await file.setInputFiles({name,mimeType:'text/csv',buffer:Buffer.from(content)});
  await page.getByRole('button',{name:'파일 검토',exact:true}).click();
 };
 await select('invalid.csv','title,jurisdiction,application_number\n특허,K,');
 await expect(page.getByRole('alert').filter({hasText:'국가는 KR'})).toBeVisible();
 await expect(page.getByRole('button',{name:'확인 후 등록'})).toHaveCount(0);
 await file.setInputFiles({name:'duplicate.csv',mimeType:'text/csv',buffer:Buffer.from('title,jurisdiction,application_number\n첫 특허,KR,AB 1\n둘째 특허,kr,ab1')});
 await expect(page.getByText('파일이 변경되었습니다.',{exact:false})).toBeVisible();
 await page.getByRole('button',{name:'파일 검토',exact:true}).click();
 await expect(page.getByRole('alert').filter({hasText:'국가·출원번호가 중복'})).toBeVisible();
 await expect(page.getByRole('button',{name:'확인 후 등록'})).toHaveCount(0);
 await select('existing.csv','title,jurisdiction,application_number\n\n기존 특허,KR,EXISTS-001');
 await expect(page.getByRole('alert').filter({hasText:'이미 등록되어 있습니다'})).toContainText('CSV 레코드 마지막 줄 3');
 await expect(page.getByRole('button',{name:'확인 후 등록'})).toHaveCount(0);
});

test('commit conflict reports the source line without another preview',async({page})=>{
 await page.goto('/');
 await page.locator('input[type=file]').setInputFiles({name:'late.csv',mimeType:'text/csv',buffer:Buffer.from('title,jurisdiction,application_number\n\n특허,KR,AFTER-PREVIEW')});
 await page.getByRole('button',{name:'파일 검토',exact:true}).click();
 await page.getByRole('button',{name:'확인 후 등록'}).click();
 await expect(page.getByRole('alert').filter({hasText:'이미 등록되어 있습니다'})).toContainText('CSV 레코드 마지막 줄 3');
 await expect(page.getByRole('button',{name:'확인 후 등록'})).toHaveCount(0);
});

test('a real XLSX fixture is previewed and can be confirmed', async ({page}) => {
 await page.goto('/');
 await page.locator('input[type=file]').setInputFiles(path.resolve(__dirname,'../fixtures/patent-excel.xlsx'));
 await page.getByRole('button',{name:'파일 검토',exact:true}).click();
 await expect(page.getByRole('cell',{name:'실제 엑셀 양식'})).toBeVisible();
 await expect(page.getByRole('cell',{name:'001234'})).toBeVisible();
 await expect(page.getByRole('cell',{name:'2025-02-14'})).toBeVisible();
 await page.getByRole('button',{name:'확인 후 등록'}).click();
 await expect(page.getByText('1건의 특허를 등록했습니다.',{exact:false})).toBeVisible();
});

test('old file errors and success messages clear when another file is selected', async ({page}) => {
 await page.goto('/');
 const file=page.locator('input[type=file]');
 const review=page.getByRole('button',{name:'파일 검토',exact:true});
 await file.setInputFiles({name:'empty.csv',mimeType:'text/csv',buffer:Buffer.alloc(0)});
 await expect(page.getByRole('alert').filter({hasText:'파일은 비어 있지 않아야'})).toBeVisible();
 await expect(review).toBeDisabled();
 await file.setInputFiles({name:'valid.csv',mimeType:'text/csv',buffer:Buffer.from('title,jurisdiction,application_number\n새 특허,KR,1001')});
 await expect(page.getByRole('alert').filter({hasText:'파일은 비어 있지 않아야'})).toHaveCount(0);
 await expect(review).toBeEnabled();
 await review.click();
 await expect(page.getByRole('cell',{name:'새 특허'})).toBeVisible();
 await page.getByRole('button',{name:'확인 후 등록'}).click();
 const success=page.getByText('1건의 특허를 등록했습니다.',{exact:false});
 await expect(success).toBeVisible();
 await file.setInputFiles({name:'next.csv',mimeType:'text/csv',buffer:Buffer.from('title,jurisdiction,application_number\n다음 특허,KR,1002')});
 await expect(success).toHaveCount(0);
});

for (const [label,button] of [['특허 등록 시험','특허 등록'],['특허 수정 시험','변경 저장']] as const) {
 test(`${label}: duplicate and network errors preserve fields for retry`, async ({page}) => {
  await page.goto('/');
  const section=page.getByRole('region',{name:label});
  await section.getByLabel('발명의 명칭').fill('보존할 특허');
  await section.getByRole('combobox',{name:'관할 국가 코드'}).selectOption('KR');
  await section.getByLabel('특허 패밀리').selectOption('family');
  await section.getByLabel('출원번호').fill('DUP');
  await section.getByLabel('권리자').fill('테스트 권리자');
  await section.getByLabel('법적 상태').selectOption('granted');
  await section.getByLabel('정보 출처').fill('테스트 출처');
  await section.getByRole('button',{name:button}).click();
  await expect(section.getByRole('button',{name:'처리 중...'})).toBeDisabled();
  await expect(section.getByLabel('발명의 명칭')).toBeDisabled();
  await expect(section.getByRole('alert')).toContainText('동일한 출원번호');
  await expect(section.getByLabel('발명의 명칭')).toHaveValue('보존할 특허');
  await expect(section.getByLabel('특허 패밀리')).toHaveValue('family');
  await expect(section.getByLabel('권리자')).toHaveValue('테스트 권리자');
  await expect(section.getByLabel('법적 상태')).toHaveValue('granted');
  await expect(section.getByLabel('정보 출처')).toHaveValue('테스트 출처');
  await section.getByLabel('출원번호').fill('NETWORK');
  await section.getByRole('button',{name:button}).click();
  await expect(section.getByRole('alert')).toContainText('저장 여부를 확인');
  await expect(section.getByLabel('발명의 명칭')).toHaveValue('보존할 특허');
  await expect(section.getByLabel('정보 출처')).toHaveValue('테스트 출처');
  await section.getByLabel('출원번호').fill('AUTH');
  await section.getByRole('button',{name:button}).click();
  await expect(section.getByRole('alert')).toContainText('로그인 상태를 확인');
  await expect(section.getByLabel('발명의 명칭')).toHaveValue('보존할 특허');
  await expect(section.getByLabel('법적 상태')).toHaveValue('granted');
  await section.getByLabel('출원번호').fill('RETRY');
  await section.getByRole('button',{name:button}).click();
  await expect(page).toHaveURL(/mock_saved=1/);
 });
}

for (const [label,button] of [['정성평가 초안 시험','초안 저장'],['정성평가 수정 시험','변경 저장']] as const) {
 test(`${label}: draft inputs survive save, connection and session errors`, async ({page}) => {
  await page.goto('/');
  const section=page.getByRole('region',{name:label});
  if(label==='정성평가 초안 시험') {
   await section.getByLabel('대상 특허').selectOption('asset2');
   await section.getByLabel('평가 모델').selectOption('model2');
  }
  await section.getByLabel('평가 기준일').fill('2026-05-01');
  for (const [name,value] of [['법적 안정성 점수','0'],['기술성 점수','2'],['시장성 점수','3'],['사업화 가능성 점수','4']] as const) await section.getByLabel(name).selectOption(value);
  await section.getByLabel('법적 안정성 근거').fill('저장 실패');
  await section.getByLabel('기술성 근거').fill('유지할 근거');
  await section.getByRole('button',{name:button}).click();
  await expect(section.getByRole('button',{name:'처리 중...'})).toBeDisabled();
  await expect(section.getByRole('alert')).toContainText('저장하지 못했습니다');
  await expect(section.getByLabel('평가 기준일')).toHaveValue('2026-05-01');
  await expect(section.getByLabel('법적 안정성 점수')).toHaveValue('0');
  await expect(section.getByLabel('기술성 점수')).toHaveValue('2');
  await expect(section.getByLabel('기술성 근거')).toHaveValue('유지할 근거');
  if(label==='정성평가 초안 시험') {
   await expect(section.getByLabel('대상 특허')).toHaveValue('asset2');
   await expect(section.getByLabel('평가 모델')).toHaveValue('model2');
  }
  await section.getByLabel('법적 안정성 근거').fill('연결 오류');
  await section.getByRole('button',{name:button}).click();
  await expect(section.getByRole('alert')).toContainText('저장 여부를 확인');
  await expect(section.getByLabel('기술성 근거')).toHaveValue('유지할 근거');
  await section.getByLabel('법적 안정성 근거').fill('인증 오류');
  await section.getByRole('button',{name:button}).click();
  await expect(section.getByRole('alert')).toContainText('로그인 상태를 확인');
  await expect(section.getByLabel('법적 안정성 점수')).toHaveValue('0');
  await section.getByLabel('법적 안정성 근거').fill('확인된 근거');
  await section.getByRole('button',{name:button}).click();
  await expect(page).toHaveURL(/mock_quality_saved=1/);
 });
}

for (const [label,button] of [['금액평가 초안 시험','초안 저장 및 계산'],['금액평가 수정 시험','변경 저장']] as const) {
 test(`${label}: monetary inputs survive save, connection and session errors`, async ({page}) => {
  await page.goto('/');
  const section=page.getByRole('region',{name:label});
  if(label==='금액평가 초안 시험') await section.getByLabel('대상 특허').selectOption('asset2');
  await section.getByLabel('평가 기준일').fill('2026-05-01');
  await section.getByLabel('시나리오').selectOption('optimistic');
  await section.locator('[name="currency"]').selectOption('USD');
  for(const [name,value] of [['years','7'],['base_sales','1234.50'],['growth_rate','-10'],['royalty_rate','4.25'],['contribution_rate','80'],['annual_cost','0'],['tax_rate','20'],['discount_rate','9.5']] as const) await section.locator(`[name="${name}"]`).fill(value);
  await section.getByLabel('가정의 근거와 출처').fill('저장 실패');
  await section.getByRole('button',{name:button}).click();
  await expect(section.getByRole('button',{name:'처리 중...'})).toBeDisabled();
  await expect(section.getByRole('alert')).toContainText('저장하지 못했습니다');
  await expect(section.getByLabel('평가 기준일')).toHaveValue('2026-05-01');
  await expect(section.getByLabel('시나리오')).toHaveValue('optimistic');
  await expect(section.locator('[name="currency"]')).toHaveValue('USD');
  for(const [name,value] of [['years','7'],['base_sales','1234.50'],['growth_rate','-10'],['royalty_rate','4.25'],['contribution_rate','80'],['annual_cost','0'],['tax_rate','20'],['discount_rate','9.5']] as const) await expect(section.locator(`[name="${name}"]`)).toHaveValue(value);
  if(label==='금액평가 초안 시험') await expect(section.getByLabel('대상 특허')).toHaveValue('asset2');
  await section.getByLabel('가정의 근거와 출처').fill('연결 오류');
  await section.getByRole('button',{name:button}).click();
  await expect(section.getByRole('alert')).toContainText('저장 여부를 확인');
  await expect(section.locator('[name="annual_cost"]')).toHaveValue('0');
  await section.getByLabel('가정의 근거와 출처').fill('인증 오류');
  await section.getByRole('button',{name:button}).click();
  await expect(section.getByRole('alert')).toContainText('로그인 상태를 확인');
  await expect(section.locator('[name="currency"]')).toHaveValue('USD');
  await section.getByLabel('가정의 근거와 출처').fill('확인된 가정');
  await section.getByRole('button',{name:button}).click();
  await expect(page).toHaveURL(/mock_dcf_saved=1/);
 });
}

for (const [label,button] of [['포트폴리오 생성 시험','포트폴리오 생성'],['포트폴리오 수정 시험','변경 저장']] as const) {
 test(`${label}: portfolio inputs survive save, connection and session errors`, async ({page}) => {
  await page.goto('/');
  const section=page.getByRole('region',{name:label});
  await section.getByLabel('이름').fill('유지할 포트폴리오');
  for(const [value,message] of [['저장 실패','저장하지 못했습니다'],['연결 오류','포트폴리오 목록에서 저장 여부를 확인'],['인증 오류','로그인 상태를 확인']] as const) {
   await section.getByLabel('설명').fill(value);
   await section.getByRole('button',{name:button}).click();
   await expect(section.getByRole('button',{name:'처리 중...'})).toBeDisabled();
   await expect(section.getByRole('alert')).toContainText(message);
   await expect(section.getByLabel('이름')).toHaveValue('유지할 포트폴리오');
   await expect(section.getByLabel('설명')).toHaveValue(value);
  }
  await section.getByLabel('설명').fill('확인된 설명');
  await section.getByRole('button',{name:button}).click();
  await expect(page).toHaveURL(/mock_portfolio_saved=1/);
 });
}

for (const motion of ['reduce','no-preference'] as const) {
 test(`confirmation dialog supports keyboard and restores focus (${motion})`, async ({page}) => {
  await page.emulateMedia({reducedMotion:motion});
  await page.goto('/');
  const trigger=page.getByRole('button',{name:'특허 삭제',exact:true});
  const dialog=page.getByRole('dialog',{name:'특허 삭제 확인'});
  const cancel=dialog.getByRole('button',{name:'취소'});
  const confirm=dialog.getByRole('button',{name:'특허 삭제'});
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(cancel).toBeFocused();
  await expect(dialog).toHaveAccessibleDescription('특허 견본을 삭제할까요?');
  await page.keyboard.press('Tab');
  await expect(confirm).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(cancel).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel('제출 횟수')).toHaveText('0');
  await page.keyboard.press('Enter');
  await expect(cancel).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel('제출 횟수')).toHaveText('0');
  await expect.poll(()=>page.evaluate(()=>document.body.style.overflow)).toBe('');
 });
}

test('keyboard focus remains visible on text fields and selectors', async ({page}) => {
 await page.goto('/');
 const section=page.getByRole('region',{name:'포트폴리오 생성 시험'});
 const name=section.getByLabel('이름'), description=section.getByLabel('설명');
 await name.focus();
 await page.keyboard.press('Tab');
 await expect(description).toBeFocused();
 await expect(description).toHaveCSS('outline-style','solid');
 await expect(description).toHaveCSS('outline-width','3px');
 const select=page.getByRole('region',{name:'정성평가 초안 시험'}).getByLabel('대상 특허');
 await select.focus();
 await expect(select).toHaveCSS('outline-style','solid');
 await expect(select).toHaveCSS('outline-width','3px');
});


test('model registration preserves weights and text after failures', async ({page}) => {
 await page.goto('/');
 const section=page.getByRole('region',{name:'모델 등록 시험'});
 const button=section.getByRole('button',{name:'모델 버전 등록'});
 await section.getByLabel('모델 이름').fill('장기 기술 평가');
 await section.getByLabel('버전').fill('duplicate');
 await section.getByLabel('기준 설명 및 출처').fill('작성한 가중치 근거');
 for(const [name,value] of [['legal','40'],['technical','30'],['market','20'],['commercial','0']] as const) await section.locator(`[name="${name}_weight"]`).fill(value);
 await button.click();
 await expect(section.getByRole('alert')).toContainText('합계 100%');
 await expect(section.locator('[name="legal_weight"]')).toHaveValue('40');
 await section.locator('[name="commercial_weight"]').fill('10');
 for(const [value,message] of [['duplicate','같은 이름과 버전'],['network','모델 목록에서 등록 여부'],['session','로그인 상태'],['save','등록하지 못했습니다']] as const) {
  await section.getByLabel('버전').fill(value);
  await button.click();
  await expect(section.getByRole('button',{name:'처리 중...'})).toBeDisabled();
  await expect(section.getByRole('alert')).toContainText(message);
  await expect(section.getByLabel('모델 이름')).toHaveValue('장기 기술 평가');
  await expect(section.getByLabel('기준 설명 및 출처')).toHaveValue('작성한 가중치 근거');
  for(const [name,weight] of [['legal','40'],['technical','30'],['market','20'],['commercial','10']] as const) await expect(section.locator(`[name="${name}_weight"]`)).toHaveValue(weight);
 }
 await section.getByLabel('버전').fill('v2');
 await button.click();
 await expect(page).toHaveURL(/mock_model_saved=1/);
});


for (const [label,button] of [['법적 이력 추가 시험','이력 추가'],['법적 이력 수정 시험','변경 저장']] as const) {
 test(`${label}: preserves legal event inputs after save errors`, async ({page}) => {
  await page.goto('/');
  const section=page.getByRole('region',{name:label});
  await section.getByLabel('사건일').fill('2025-10-15');
  await section.getByLabel('당시 상태').selectOption('granted');
  await section.locator('[name="source"]').fill('확인한 공보');
  await section.locator('[name="verified_date"]').fill('2025-11-01');
  for(const [note,message] of [['입력 오류','입력한 날짜'],['저장 실패','이력을 저장하지 못했습니다'],['연결 오류','이력 목록에서 저장 여부'],['인증 오류','로그인 상태']] as const) {
   await section.locator('[name="note"]').fill(note);
   await section.getByRole('button',{name:button}).click();
   await expect(section.getByRole('button',{name:'처리 중...'})).toBeDisabled();
   await expect(section.getByRole('alert')).toContainText(message);
   await expect(section.getByLabel('사건일')).toHaveValue('2025-10-15');
   await expect(section.getByLabel('당시 상태')).toHaveValue('granted');
   await expect(section.locator('[name="source"]')).toHaveValue('확인한 공보');
   await expect(section.locator('[name="verified_date"]')).toHaveValue('2025-11-01');
   await expect(section.locator('[name="note"]')).toHaveValue(note);
  }
  await section.locator('[name="note"]').fill('최종 메모');
  await section.getByRole('button',{name:button}).click();
  await expect(page).toHaveURL(/mock_legal_event_saved=1/);
 });
}


test('patent status overview exposes counts and navigable filters', async ({page}) => {
 await page.goto('/');
 const overview=page.getByRole('region',{name:'특허 현황 시험'});
 await expect(overview.getByRole('heading',{name:'특허 현황'})).toBeVisible();
 const registered=overview.getByRole('link',{name:/등록.*12/});
 await expect(registered).toHaveAttribute('href','?country=US&status=granted');
 await expect(registered).toHaveAttribute('aria-current','true');
 await expect(overview.getByRole('link',{name:/전체.*120/})).toHaveAttribute('href','?country=US');
 await expect(overview.getByRole('link',{name:/출원 중.*28/})).toHaveAttribute('href','?country=US&status=pending');
 await expect(overview).toContainText('입력된 법적 상태');
 await registered.click();
 await expect(page).toHaveURL(/\?country=US&status=granted/);
});


test('country overview labels partial sample and links to country filter', async ({page}) => {
 await page.goto('/');
 const overview=page.getByRole('region',{name:'국가별 현황 시험'});
 await expect(overview.getByRole('heading',{name:'국가별 특허 현황'})).toBeVisible();
 await expect(overview).toContainText('전체 1,400건 중 최근 등록 1,000건 기준');
 await expect(overview).toContainText('표시 범위 밖의 특허는');
 const korea=overview.getByRole('link',{name:/KR.*600건.*60.0%/});
 await expect(korea).toHaveAttribute('href','?country=KR&status=granted');
 await expect(overview.getByRole('link',{name:/US.*300건.*30.0%/})).toHaveAttribute('aria-current','true');
 await korea.click();
 await expect(page).toHaveURL(/\?country=KR/);
});

test('profile presents account details and editable name without horizontal overflow', async ({page}) => {
 await page.goto('/profile-preview');
 await expect(page.getByRole('heading',{name:'내 프로필'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'이재호'})).toBeVisible();
 await expect(page.getByText('이메일 인증 완료')).toBeVisible();
 const name=page.getByLabel('이름',{exact:true});
 await expect(name).toHaveValue('이재호');
 await expect(page.getByLabel('휴대전화 번호 선택')).toHaveValue('010-1234-5678');
 await expect(page.getByLabel('직책 선택')).toHaveValue('IP 매니저');
 await name.fill('새 이름');
 await expect(name).toHaveValue('새 이름');
 await expect(page.getByRole('link',{name:'비밀번호 재설정'})).toHaveAttribute('href','/forgot-password');
 await expect(page.getByRole('link',{name:'내 조직 보기'})).toHaveAttribute('href','/account');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});


test('single organization remains selectable and creation starts from its button', async ({page}) => {
 await page.goto('/organization-preview');
 const selector=page.getByLabel('현재 조직');
 await expect(selector).toBeVisible();
 await expect(selector.locator('option')).toHaveCount(2);
 await expect(selector).toHaveValue('3dbe1094-356b-44dd-9ab1-774bf3f995ff');
 const input=page.getByLabel('조직 이름');
 await expect(input).toBeHidden();
 await page.getByText('새 조직 만들기',{exact:true}).click();
 await expect(input).toBeVisible();
 await input.fill('새 조직');
 await expect(page.getByRole('button',{name:'조직 만들기',exact:true})).toBeVisible();
});

test('business card submission rejects unsupported file types', async ({page}) => {
 await page.goto('/business-card-preview');
 const file=page.getByLabel('명함 이미지');
 await file.setInputFiles({name:'test.txt',mimeType:'text/plain',buffer:Buffer.from('not a business card')});
 await page.getByRole('button',{name:'인증 검토 요청'}).click();
 await expect(page.locator('.business-card-form [role=alert]')).toContainText('JPG 또는 PNG');
 await file.setInputFiles({name:'card.png',mimeType:'image/png',buffer:Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])});
 await expect(page.locator('.business-card-form [role=alert]')).toHaveCount(0);
});

test('map country list shows counts and keeps country and family in patent link', async ({page}) => {
 await page.route('https://tiles.openfreemap.org/styles/liberty',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({version:8,sources:{},layers:[{id:'background',type:'background',paint:{'background-color':'#eef2f5'}}]})}));
 await page.goto('/map-preview');
 await expect(page.locator('.maplibregl-canvas')).toBeVisible();
 await expect(page.locator('.patent-map-canvas')).toHaveAttribute('data-map-ready','true');
 await expect(page.locator('.map-warning')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'대한민국 2건'})).toBeInViewport();
 await page.getByRole('button',{name:'대한민국 (KR) 2건'}).click();
 await expect(page.getByRole('heading',{name:'대한민국 (KR)'})).toBeVisible();
 await expect(page.getByText('출원번호 입력')).toBeVisible();
 await expect(page.getByRole('link',{name:'해당 특허 목록 보기'})).toHaveAttribute('href',/country=KR&family=c2000000-0000-4000-8000-000000000001/);
 await page.getByRole('button',{name:/\(EP\) 1건/}).click();
 await expect(page.getByRole('link',{name:'해당 특허 목록 보기'})).toHaveAttribute('href',/country=EP&family=/);
 await expect(page.locator('.map-attribution').getByText('OpenFreeMap',{exact:true})).toBeVisible();
});

test('import recovery filters rows, copies issues and chooses a corrected file',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async (text:string)=>{document.body.dataset.copiedErrors=text;}}});
 });
 await page.goto('/');
 const importFile=page.locator('input[type=file]');
 await expect(importFile).toBeEnabled();
 await importFile.setInputFiles({name:'mixed.csv',mimeType:'text/csv',buffer:Buffer.from('title,jurisdiction,application_number\n정상,KR,NEW-001\n중복,KR,EXISTS-001')});
 await page.getByRole('button',{name:'파일 검토',exact:true}).click();
 await expect(page.getByRole('heading',{name:'검토 결과'})).toBeFocused();
 await expect(page.getByText(/오류가 있는 데이터 행 1개/)).toBeVisible();
 const table=page.getByRole('table',{name:'등록 전 특허 데이터 미리보기'}).filter({hasText:'EXISTS-001'});
 await expect(table.getByText('NEW-001')).toBeVisible();
 await expect(page.getByRole('option',{name:'KR (2건)'})).toHaveCount(1);
 await page.getByRole('searchbox',{name:'미리보기 검색'}).fill('NEW-001');
 await expect(page.getByText(/적용 조건 1개/)).toBeVisible();
 await page.getByRole('button',{name:'미리보기 검색어 지우기'}).click();
 await expect(page.getByRole('searchbox',{name:'미리보기 검색'})).toBeFocused();
 await page.getByRole('button',{name:'첫 오류 행'}).click();
 await expect(table.getByRole('row').filter({hasText:'EXISTS-001'})).toBeFocused();
 await page.getByRole('checkbox',{name:/오류 행만 보기/}).check();
 await expect(table.getByText('NEW-001')).toHaveCount(0);
 await expect(table.getByText('2 · 오류')).toBeVisible();
 await page.getByRole('searchbox',{name:'미리보기 검색'}).fill('NEW-001');
 await expect(page.getByText('조건에 맞는 미리보기 행이 없습니다.')).toBeVisible();
 await page.getByRole('link',{name:'데이터 2번으로 이동'}).click();
 await expect(page.getByRole('searchbox',{name:'미리보기 검색'})).toHaveValue('');
 const invalidRow=table.getByRole('row').filter({hasText:'EXISTS-001'});
 await expect(invalidRow).toBeFocused();
 await page.getByRole('button',{name:'주요 열 보기'}).click();
 await expect(table.getByRole('columnheader',{name:'공개번호'})).toHaveCount(0);
 await page.getByRole('button',{name:'전체 열 보기'}).click();
 await expect(table.getByRole('columnheader',{name:'공개번호'})).toBeVisible();
 await invalidRow.getByText(/^이 행의 오류/).click();
 await expect(invalidRow.getByText(/CSV 레코드 마지막 줄 3/)).toBeVisible();
 const [report]=await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button',{name:'오류 목록 다운로드'}).click(),
 ]);
 expect(report.suggestedFilename()).toBe('pavis-patent-import-errors.txt');
 const stream=await report.createReadStream();
 const chunks:Buffer[]=[];
 for await (const chunk of stream) chunks.push(Buffer.from(chunk));
 expect(Buffer.concat(chunks).toString('utf8')).toContain('CSV 레코드 마지막 줄 3');
 await page.getByRole('button',{name:'오류 목록 복사'}).click();
 await expect(page.locator('body')).toHaveAttribute('data-copied-errors',/CSV 레코드 마지막 줄 3/);
 await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw new Error('denied');};});
 await page.getByRole('button',{name:'오류 목록 복사'}).click();
 await expect(page.getByRole('textbox',{name:'복사용 오류 목록'})).toHaveValue(/CSV 레코드 마지막 줄 3/);
 await expect(page.getByRole('textbox',{name:'복사용 오류 목록'})).toBeFocused();
 const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.getByRole('button',{name:'수정한 파일 선택'}).click()]);
 await chooser.setFiles({name:'fixed.csv',mimeType:'text/csv',buffer:Buffer.from('title,jurisdiction,application_number\n정상,KR,NEW-001')});
 await expect(page.getByRole('button',{name:'확인 후 등록'})).toHaveCount(0);
 await page.getByRole('button',{name:'파일 검토',exact:true}).click();
 await expect(page.getByRole('button',{name:'확인 후 등록'})).toBeVisible();
});

test('검색 링크 복사 실패 시 현재 검색 주소를 직접 복사할 수 있다', async ({page}) => {
 await page.addInitScript(() => {
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('denied');}}});
 });
 await page.goto('/');
 await page.getByRole('button',{name:'검색 링크 복사'}).click();
 await expect(page.getByText('아래 주소를 직접 복사해 주세요.')).toBeVisible();
 await expect(page.getByRole('textbox',{name:'검색 링크'}))
  .toHaveValue(new URL('/account/organizations/test-only/patents?country=KR&status=granted',page.url()).href);
});

test('검색 즐겨찾기를 저장하고 새로고침 후 다시 열거나 삭제한다',async ({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'현재 검색 저장'}).click();
 await page.reload();
 const saved=page.getByRole('region',{name:'검색 즐겨찾기'});
 await expect(saved.getByRole('button',{name:'현재 검색 저장'})).toBeDisabled();
 await saved.getByRole('button',{name:/검색 1개 펼치기/}).click();
 await saved.getByRole('link',{name:'TEST',exact:true}).click();
 await expect(page).toHaveURL(/\?q=TEST$/);
 await saved.getByRole('button',{name:'TEST 이름 변경'}).click();
 await saved.getByLabel('즐겨찾기 이름').fill('내 TEST 검색');
 await saved.getByRole('button',{name:'이름 저장'}).click();
 await page.reload();
 await saved.getByRole('button',{name:/검색 1개 펼치기/}).click();
 const renamed=saved.getByRole('link',{name:'내 TEST 검색',exact:true});
 await expect(renamed).toHaveAttribute('href','/?q=TEST');
 await saved.getByRole('button',{name:'내 TEST 검색 삭제'}).click();
 await expect(renamed).toHaveCount(0);
});

test('기존 검색 즐겨찾기를 상단에 고정하고 해제한다',async ({page})=>{
 await page.addInitScript(()=>{
  const key='pavis:saved-searches:v1:test-user:/';
  if(localStorage.getItem(key)===null) localStorage.setItem(key,JSON.stringify(['?q=TEST','?q=TEST2']));
 });
 await page.goto('/');
 const saved=page.getByRole('region',{name:'검색 즐겨찾기'});
 await expect(saved.getByRole('link')).toHaveCount(0);
 await saved.getByRole('button',{name:/검색 2개 펼치기/}).click();
 await saved.getByRole('button',{name:'TEST2 상단 고정',exact:true}).click();
 await page.reload();
 await expect(saved.getByRole('link')).toHaveCount(1);
 await expect(saved.getByRole('link').first()).toHaveText('TEST2');
 const pinned=saved.getByRole('button',{name:'TEST2 상단 고정',exact:true});
 await expect(pinned).toHaveAttribute('aria-pressed','true');
 await saved.getByRole('button',{name:'TEST2 삭제',exact:true}).click();
 await expect(saved.getByRole('link',{name:'TEST2',exact:true})).toHaveCount(0);
 await saved.getByRole('button',{name:'삭제 취소'}).click();
 await expect(saved.getByRole('link').first()).toHaveText('TEST2');
 await expect(pinned).toHaveAttribute('aria-pressed','true');
 await pinned.click();
 await expect(pinned).toHaveAttribute('aria-pressed','false');
 await expect(saved.getByRole('link').first()).toHaveText('TEST');
});

test('목록 결과 바로가기가 검색 결과 제목으로 이동한다',async ({page})=>{
 await page.goto('/');
 await page.getByRole('link',{name:'목록 결과 보기'}).click();
 await expect(page).toHaveURL(/#asset-list-results$/);
 await expect(page.getByRole('heading',{name:'검색 결과 전체 25건'})).toBeInViewport();
 await page.getByRole('link',{name:'검색 조건 수정'}).first().click();
 await expect(page).toHaveURL(/#test-search$/);
 await page.getByLabel('테스트 검색어').fill('TEST');
 await page.getByRole('button',{name:'테스트 검색 실행'}).click();
 await expect(page).toHaveURL(/\?q=TEST#asset-list-results$/);
});

test('페이지 번호를 입력해도 검색 조건과 결과 위치가 유지된다',async ({page})=>{
 await page.goto('/');
 const pagination=page.getByRole('navigation',{name:'테스트 목록 페이지'});
 const input=pagination.getByRole('spinbutton',{name:'페이지 번호'});
 await input.fill('9');
 await pagination.getByRole('button',{name:'이동',exact:true}).click();
 await expect(page).not.toHaveURL(/page=9/);
 await input.fill('4');
 await pagination.getByRole('button',{name:'이동',exact:true}).click();
 await expect(page).toHaveURL(/\?q=TEST&page=4#asset-list-results$/);
 await expect(page.getByRole('heading',{name:'검색 결과 전체 25건'})).toBeInViewport();
});

test('결과에서 관할 조건을 해제해도 법적 상태와 결과 위치를 유지한다',async ({page})=>{
 await page.goto('/?country=KR&status=granted#asset-list-results');
 const filters=page.getByRole('list',{name:'적용 중인 테스트 조건'});
 await expect(filters).toContainText('관할 KR');
 await filters.getByRole('link',{name:'관할 해제'}).click();
 await expect(page).toHaveURL(/\?status=granted#asset-list-results$/);
});

test('결과에서 필터를 모두 해제해도 정렬과 결과 위치를 유지한다',async ({page})=>{
 await page.goto('/?country=KR&status=granted&sort=title&page=2#asset-list-results');
 await page.getByRole('link',{name:'필터 모두 해제'}).click();
 await expect(page).toHaveURL(/\?sort=title#asset-list-results$/);
});

test('빈 검색 결과에서 조건을 수정하거나 전체 목록으로 이동한다',async ({page})=>{
 await page.goto('/?country=KR&sort=title#asset-list-results');
 const empty=page.getByRole('region',{name:'검색 결과가 없습니다'});
 await empty.getByRole('link',{name:'검색 조건 수정'}).click();
 await expect(page).toHaveURL(/#test-search$/);
 await empty.getByRole('link',{name:'전체 목록 보기'}).click();
 await expect(page).toHaveURL(/\?sort=title#asset-list-results$/);
});
