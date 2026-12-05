import { test, expect } from '@playwright/test';

test('quick status keeps other search controls and resets the page',async ({page})=>{
 await page.goto('/patent-record-ux?field=title&q=포장&country=KR&sort=title&page=3');
 const filter=page.getByRole('combobox',{name:'법적 상태 빠른 필터'});
 await expect(filter).toHaveValue('');
 await filter.selectOption('pending');
 await expect(page).toHaveURL(url=>url.searchParams.get('status')==='pending');
 const params=new URL(page.url()).searchParams;
 expect(Object.fromEntries(params)).toEqual({field:'title',q:'포장',country:'KR',status:'pending',sort:'title'});
 await expect(filter).toHaveValue('pending');
 await expect(page.getByRole('table').getByRole('row')).toHaveCount(2);
 await filter.selectOption('');
 await expect(page).toHaveURL(url=>!url.searchParams.has('status'));
 await expect(page.getByRole('table').getByRole('row')).toHaveCount(3);
});

test('density is restored after reload but belongs to the current list scope',async ({page})=>{
 await page.goto('/patent-record-ux');
 const density=page.getByRole('checkbox',{name:'간결한 목록 보기'});
 await expect(density).not.toBeChecked();
 await density.check();
 await page.reload();
 await expect(density).toBeChecked();
 await page.getByRole('link',{name:'다른 계정의 목록'}).click();
 await expect(page).toHaveURL(/scope=other/);
 await expect(density).not.toBeChecked();
 await page.goto('/patent-record-ux');
 await expect(density).toBeChecked();
 await density.uncheck();
 await page.reload();
 await expect(density).not.toBeChecked();
});

test('record copy uses a clean protected link and a bounded summary',async ({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{value:{writeText:(text:string)=>{
   document.body.dataset.copied=text;
   return Promise.resolve();
  }}});
 });
 await page.goto('/patent-record-ux?view=detail&return_list=private-search');
 await page.getByRole('button',{name:'특허 링크 복사'}).click();
 await expect(page.getByText('특허 링크를 복사했습니다.')).toBeVisible();
 await expect(page.locator('body')).toHaveAttribute('data-copied',/\/patents\/22222222-2222-4222-8222-222222222222$/);
 await page.getByRole('button',{name:'특허 서지정보 복사'}).click();
 await expect(page.getByText('특허 서지정보를 복사했습니다.')).toBeVisible();
 const value=await page.locator('body').getAttribute('data-copied');
 expect(value).toContain('발명의 명칭: 포장재 내구성 향상 기술');
 expect(value).toContain('출원번호: 10-2026-0000042');
 expect(value).not.toMatch(/공개번호|예시 회사|private-search/);
 await expect(page.getByRole('link',{name:'같은 패밀리 특허 보기'})).toHaveAttribute('href',/\/patents\?family=33333333-3333-4333-8333-333333333333#/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.goto('/patent-record-ux?view=detail&withoutFamily=1');
 await expect(page.getByRole('link',{name:'같은 패밀리 특허 보기'})).toHaveCount(0);
});

test('clipboard permission failure offers selectable text',async ({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error('denied'))}}));
 await page.goto('/patent-record-ux?view=detail');
 await page.getByRole('button',{name:'특허 링크 복사'}).click();
 await expect(page.getByRole('textbox',{name:'특허 링크 직접 복사'})).toHaveValue(/\/patents\/22222222-2222-4222-8222-222222222222$/);
 await page.getByRole('button',{name:'특허 서지정보 복사'}).click();
 await expect(page.getByRole('textbox',{name:'특허 서지정보 직접 복사'})).toHaveValue(/출원번호: 10-2026-0000042/);
});

test('patent search uses picklists and keeps a selected legacy jurisdiction',async ({page})=>{
 await page.goto('/patent-record-ux?country=ZZ');
 const mainSearch=page.locator('form.patent-search');
 const jurisdiction=mainSearch.getByRole('combobox',{name:'관할',exact:true});
 await expect(jurisdiction).toHaveValue('ZZ');
 await expect(jurisdiction.locator('optgroup[label="기존 값"] option')).toHaveText('ZZ');
 await jurisdiction.selectOption('EP');
 await mainSearch.getByRole('combobox',{name:'법적 상태',exact:true}).selectOption('pending');
 await mainSearch.getByRole('combobox',{name:'특허 패밀리',exact:true}).selectOption({label:'예시 패밀리'});
 await mainSearch.getByRole('button',{name:'검색',exact:true}).click();
 await expect(page).toHaveURL(url=>url.searchParams.get('country')==='EP' && url.searchParams.get('status')==='pending' && url.searchParams.has('family'));
 await expect(jurisdiction).toHaveValue('EP');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('patent search fields stay compact while action buttons keep their padding',async ({page})=>{
 await page.goto('/patent-record-ux');
 const search=page.locator('form.patent-search');
 const expectedHeight=(page.viewportSize()?.width??0)<=760?38:34;
 for(const field of [search.getByRole('searchbox'),search.getByRole('combobox',{name:'관할',exact:true}),page.getByRole('combobox',{name:'법적 상태 빠른 필터'})]){
  await expect(field).toHaveCSS('font-size','14px');
  await expect(field).toHaveCSS('padding-top','3px');
  await expect(field).toHaveCSS('padding-bottom','3px');
  expect((await field.boundingBox())?.height).toBe(expectedHeight);
 }
 await expect(search.getByRole('button',{name:'검색',exact:true})).toHaveCSS('padding-top','12px');
});

test('browser default text scaling enlarges patent fields and reflows the narrow search form',async ({page,context})=>{
 await page.setViewportSize({width:390,height:844});
 const cdp=await context.newCDPSession(page);
 await cdp.send('Page.setFontSizes',{fontSizes:{standard:32}});
 await page.goto('/patent-record-ux?country=KR');
 const search=page.locator('form.patent-search');
 const country=search.getByRole('combobox',{name:'관할',exact:true});
 const searchTerm=search.getByRole('searchbox');
 await expect(country).toHaveCSS('font-size','28px');
 await expect(searchTerm).toHaveCSS('font-size','28px');
 await expect(country).toHaveCSS('padding-top','3px');
 expect((await country.boundingBox())?.height).toBeGreaterThanOrEqual(76);
 const columns=await search.evaluate(node=>getComputedStyle(node).gridTemplateColumns);
 expect(columns.trim().split(/\s+/)).toHaveLength(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await country.selectOption('EP');
 await expect(country).toHaveValue('EP');
 await page.goto('/patent-registration');
 const title=page.getByRole('textbox',{name:'발명의 명칭',exact:true});
 await expect(title).toHaveCSS('font-size','28px');
 expect((await title.boundingBox())?.height).toBeGreaterThanOrEqual(76);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('advanced search submits filing range, missing field and filing order with the other filters',async ({page})=>{
 await page.goto('/patent-record-ux?country=KR&page=2');
 const form=page.locator('form.patent-search');
 await expect(form.getByLabel('출원일 시작')).toBeHidden();
 await form.getByText('상세 조건 · 출원일 및 미입력 항목',{exact:true}).click();
 await form.getByLabel('출원일 시작').fill('2026-12-01');
 await form.getByLabel('출원일 종료').fill('2025-01-01');
 await form.getByRole('combobox',{name:'미입력 항목'}).selectOption('registration_number');
 await form.getByRole('combobox',{name:'정렬'}).selectOption('filing_newest');
 await form.getByRole('button',{name:'검색',exact:true}).click();
 await expect(page).toHaveURL(url=>url.searchParams.get('missing')==='registration_number');
 expect(new URL(page.url()).searchParams.get('filing_from')).toBe('2026-12-01');
 await expect(form.getByLabel('출원일 시작')).toHaveValue('2025-01-01');
 await expect(form.getByLabel('출원일 종료')).toHaveValue('2026-12-01');
 await page.getByRole('combobox',{name:'법적 상태 빠른 필터'}).selectOption('pending');
 await expect(page).toHaveURL(url=>{
  const p=url.searchParams;
  return p.get('status')==='pending' && p.get('country')==='KR' && p.get('filing_from')==='2025-01-01'
   && p.get('filing_to')==='2026-12-01' && p.get('missing')==='registration_number' && p.get('sort')==='filing_newest' && !p.has('page');
 });
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('bibliographic columns are optional, restore after reload and are scoped by account',async ({page})=>{
 await page.goto('/patent-record-ux');
 const extras=page.getByRole('checkbox',{name:'서지 항목 더 보기'});
 const results=page.getByRole('table',{name:'특허 검색 결과'});
 await expect(results.getByText(/10-2910001/)).toHaveCount(0);
 await extras.check();
 await expect(results.getByText(/10-2910001/)).toBeVisible();
 await expect(results.getByText(/2024-06-03/)).toBeVisible();
 await expect(page.getByRole('checkbox',{name:'간결한 목록 보기'})).not.toBeChecked();
 await page.reload();
 await expect(extras).toBeChecked();
 await page.getByRole('link',{name:'다른 계정의 목록'}).click();
 await expect(extras).not.toBeChecked();
 await page.goto('/patent-record-ux');
 await expect(extras).toBeChecked();
 await extras.uncheck();
 await expect(results.getByText(/10-2910001/)).toHaveCount(0);
});

test('compares two or three patents on the current page and does not carry selection into other results',async ({page})=>{
 await page.goto('/patent-record-ux?review=1');
 await page.getByRole('button',{name:'특허 비교',exact:true}).click();
 const choices=page.getByRole('checkbox',{name:/비교 선택/});
 const show=page.getByRole('button',{name:'선택한 특허 비교'});
 await expect(choices).toHaveCount(4);
 await expect(show).toBeDisabled();
 await choices.nth(0).check();
 await choices.nth(1).check();
 await show.click();
 const panel=page.getByRole('region',{name:'특허 서지정보 비교'});
 await expect(panel.getByRole('article')).toHaveCount(2);
 await expect(panel.getByRole('heading',{name:'특허 서지정보 비교'})).toBeFocused();
 await expect(panel.getByText('10-2910001')).toBeVisible();
 await expect(panel.getByRole('link',{name:'재활용 포장 밀봉 구조'})).toHaveAttribute('href',/asset=4444/);
 await choices.nth(2).check();
 await expect(panel.getByRole('article')).toHaveCount(3);
 await expect(choices.nth(3)).toBeDisabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await panel.getByRole('button',{name:'비교 닫기'}).click();
 await expect(show).toBeFocused();
 await expect(panel).toBeHidden();
 await page.getByRole('combobox',{name:'법적 상태 빠른 필터'}).selectOption('pending');
 await expect(page).toHaveURL(/status=pending/);
 await expect(page.getByRole('button',{name:'특허 비교',exact:true})).toHaveCount(0);
 await expect(choices).toHaveCount(0);
});
