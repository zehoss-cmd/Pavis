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
