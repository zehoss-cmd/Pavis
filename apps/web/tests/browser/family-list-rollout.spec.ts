import {test,expect} from '@playwright/test';

test('패밀리 목록에서는 필요한 관리 폼만 열리고 페이지 이동에 정렬과 검색어가 남는다',async({page})=>{
 await page.goto('/family-list-rollout?q=예시&sort=updated');
 await expect(page.getByRole('heading',{name:/검색 결과 전체 53개/})).toBeVisible();
 const rows=page.getByRole('list',{name:'패밀리 검색 결과'});
 const first=rows.getByRole('listitem').nth(0),second=rows.getByRole('listitem').nth(1);
 await expect(first.getByRole('link')).toBeVisible();
 await expect(rows.getByRole('textbox')).toHaveCount(0);
 await first.locator('summary').click();
 await expect(first.getByRole('textbox')).toBeVisible();
 await second.locator('summary').click();
 await expect(second.getByRole('textbox')).toBeVisible();
 await expect(first.getByRole('textbox')).toHaveCount(0);
 const navigation=page.getByRole('navigation',{name:'패밀리 목록 페이지'});
 await navigation.getByRole('spinbutton',{name:'페이지 번호'}).fill('3');
 await navigation.getByRole('button',{name:'이동'}).click();
 await expect(page).toHaveURL(url=>url.searchParams.get('q')==='예시'&&url.searchParams.get('sort')==='updated'&&url.searchParams.get('page')==='3');
 await expect(navigation.locator('[aria-current=page]')).toHaveText('3 / 3페이지');
 await navigation.getByRole('link',{name:'이전',exact:true}).click();
 await expect(navigation.locator('[aria-current=page]')).toHaveText('2 / 3페이지');

 await page.goto('/family-list-rollout?viewer=1');
 await expect(rows.locator('summary')).toHaveCount(0);
 await expect(rows.getByRole('link').first()).toBeVisible();
});
