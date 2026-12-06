import {test,expect} from '@playwright/test';

test('관할 검색·정렬, 세 관할 비교 및 선택 링크를 지도 타일 없이 확인한다',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async(text:string)=>{document.body.dataset.copiedGeography=text;}}});});
 const family='bb000000-0000-4000-8000-000000000002';
 await page.goto('/intelligence-geography?family='+family+'&country=ZZ&unrelated=test');
 const details=page.getByRole('region',{name:'국가를 선택하세요'});
 await expect(details).toBeVisible();
 const list=page.getByRole('region',{name:'국가·관할 목록'});
 await expect(list.getByRole('listitem').first()).toContainText('대한민국');
 await list.getByLabel('관할 정렬').selectOption('applications');
 await expect(list.getByRole('listitem').first()).toContainText('미국');
 await list.getByLabel('관할 이름 또는 코드 검색').fill('pct');
 await expect(list.getByRole('listitem')).toHaveCount(1);
 await list.getByRole('button',{name:/PCT 국제출원/}).click();
 await expect(page).toHaveURL(url=>url.searchParams.get('country')==='WO'&&url.searchParams.get('family')===family);
 await expect(page.getByRole('link',{name:'해당 특허 목록 보기'})).toHaveAttribute('href',new RegExp('country=WO&family='+family));
 await page.getByRole('button',{name:'이 관할 비교에 추가'}).click();
 await list.getByRole('button',{name:'관할 검색어 지우기'}).click();
 for(const name of [/대한민국/,/미국/]){
  await list.getByRole('button',{name}).click();
  await page.getByRole('button',{name:'이 관할 비교에 추가'}).click();
 }
 const compare=page.getByRole('region',{name:'관할 비교'});
 await expect(compare).toContainText('선택 3 / 3개');
 await expect(compare).toContainText('6건 · 50%');
 await list.getByRole('button',{name:/일본/}).click();
 await expect(page.getByRole('button',{name:'이 관할 비교에 추가'})).toBeDisabled();
 await compare.getByRole('button',{name:'WO 비교 해제'}).click();
 await expect(page.getByRole('button',{name:'이 관할 비교에 추가'})).toBeEnabled();
 await page.reload();
 await expect(page.getByRole('heading',{name:'일본 (JP)'})).toBeVisible();
 await page.getByRole('button',{name:'관할 링크 복사'}).click();
 await expect(page.locator('body')).toHaveAttribute('data-copied-geography',new RegExp('family='+family+'&country=JP$'));
 await page.getByRole('button',{name:'관할 선택 해제'}).click();
 await expect(page).toHaveURL(url=>!url.searchParams.has('country')&&url.searchParams.get('family')===family);
});
