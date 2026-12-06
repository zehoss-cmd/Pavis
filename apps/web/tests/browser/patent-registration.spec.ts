import { test, expect } from '@playwright/test';

test('manual registration shortcuts are usable without replacing the selected family', async ({page})=>{
 await page.goto('/patent-registration');
 const title=page.getByLabel('발명의 명칭');
 const jurisdiction=page.getByRole('combobox',{name:'관할 국가 코드'});
 const number=page.getByLabel('출원번호',{exact:true});
 const family=page.getByRole('combobox',{name:'특허 패밀리',exact:true});
 const search=page.getByRole('searchbox',{name:'패밀리 이름으로 검색'});
 await title.fill('포장재 내구성 향상 기술');
 await jurisdiction.selectOption('KR');
 await expect(jurisdiction).toHaveValue('KR');
 await expect(jurisdiction.locator('optgroup[label="자주 사용하는 관할"] option[value="EP"]')).toHaveText(/유럽 특허청/);
 await expect(jurisdiction.locator('option[value="VN"]')).toHaveCount(1);
 await expect(page.getByRole('button',{name:'등록 후 계속 입력'})).toHaveCSS('background-color','rgb(255, 255, 255)');
 await search.fill('포장');
 await expect(family.locator('option')).toHaveCount(2);
 await family.selectOption('package');
 await search.fill('없는 항목');
 await expect(page.getByText('일치하는 패밀리 없음')).toBeVisible();
 await expect(family).toHaveValue('package');
 await search.fill('');
 await expect(family.locator('option')).toHaveCount(4);
 await number.fill('KR 10-2026-0000042');
 await jurisdiction.selectOption('US');
 await expect(page.getByRole('button',{name:/숫자만 남기기/})).toHaveCount(0);
 await jurisdiction.selectOption('KR');
 await page.getByRole('button',{name:'숫자만 남기기: 1020260000042'}).click();
 await expect(number).toHaveValue('1020260000042');
 await expect(page.getByText('출원번호를 숫자 13자리로 정리했습니다.')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByRole('button',{name:'등록 후 계속 입력'}).click();
 await expect(page).toHaveURL(/patent-registration\?mock_next=1/);
});

test('dropping a CSV never registers until preview and confirmation', async ({page})=>{
 await page.goto('/patent-registration?mode=import');
 const transfer=async (names:string[])=>page.evaluateHandle((files)=>{
  const dt=new DataTransfer();
  files.forEach(name=>dt.items.add(new File(['title,jurisdiction,application_number\nDrag test,KR,DRAG-01\n'],name,{type:'text/csv'})));
  return dt;
 },names);
 const drop=page.locator('.reg-file-drop');
 await drop.dispatchEvent('drop',{dataTransfer:await transfer(['test-a.csv','test-b.csv'])});
 await expect(page.getByText('파일은 한 번에 하나만 놓아 주세요.')).toBeVisible();
 await expect(page.getByRole('button',{name:'파일 검토',exact:true})).toBeDisabled();
 await drop.dispatchEvent('drop',{dataTransfer:await transfer(['test.txt'])});
 await expect(page.getByText('CSV 또는 XLSX 파일을 선택해 주세요.')).toBeVisible();
 await expect(page.getByRole('button',{name:'파일 검토',exact:true})).toBeDisabled();
 await drop.dispatchEvent('drop',{dataTransfer:await transfer(['test.csv'])});
 await expect(page.getByText('검토할 파일이 준비되었습니다.')).toBeVisible();
 await expect(page.getByRole('heading',{name:'검토 결과'})).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByRole('button',{name:'파일 검토',exact:true}).click();
 await expect(page.getByRole('heading',{name:'검토 결과'})).toBeVisible();
 await expect(page.getByText('Drag test',{exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'등록 완료'})).toHaveCount(0);
 await page.getByRole('button',{name:'확인 후 등록'}).click();
 await expect(page.getByRole('heading',{name:'등록 완료'})).toBeVisible();
});

test('single-line registration inputs and picklists stay compact without shrinking text',async ({page})=>{
 await page.goto('/patent-registration');
 const title=page.getByRole('textbox',{name:'발명의 명칭',exact:true});
 const jurisdiction=page.getByRole('combobox',{name:'관할 국가 코드'});
 const expectedHeight=(page.viewportSize()?.width??0)<=760?38:34;
 for(const field of [title,jurisdiction]){
  await expect(field).toHaveCSS('font-size','14px');
  await expect(field).toHaveCSS('padding-top','3px');
  await expect(field).toHaveCSS('padding-bottom','3px');
  expect((await field.boundingBox())?.height).toBe(expectedHeight);
 }
 await jurisdiction.selectOption('KR');
 await expect(jurisdiction).toHaveValue('KR');
});

test('registration identifies the destination and distinguishes registration from publishing',async({page})=>{
 for(const path of ['/patent-registration','/patent-registration?mode=import']){
  await page.goto(path);
  await expect(page.getByText('등록 대상: 예시 조직',{exact:true})).toBeVisible();
  await expect(page.getByText(/특허를 등록해도 IP 거래 목록에 공개되지 않습니다/)).toBeVisible();
 }
});
