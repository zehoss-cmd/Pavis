import {test,expect} from '@playwright/test';

test('company-label disclosure is off initially and enable/disable waits for confirmation',async({page})=>{
 await page.goto('/community-settings');
 const settings=page.getByRole('region',{name:'커뮤니티 회사명 공개'});
 const enable=settings.getByRole('button',{name:'회사명 공개 선택 허용하기',exact:true});
 await expect(settings.getByText('회사명 공개 선택 허용 안 함',{exact:true})).toBeVisible();
 await enable.click();
 const dialog=page.getByRole('dialog');
 await expect(dialog).toContainText('이전 회사명 표시는 복원하지 않습니다');
 await dialog.getByRole('button',{name:'취소'}).click();
 await expect(dialog).toBeHidden();
 await expect(enable).toBeVisible();
 await enable.click();
 await dialog.getByRole('button',{name:'회사명 공개 선택 허용하기',exact:true}).click();
 await expect(settings.getByRole('status')).toContainText('커뮤니티 공개 설정을 저장');
 await settings.getByRole('button',{name:'회사명 공개 끄기',exact:true}).click();
 await expect(dialog).toContainText('게시 내용은 유지됩니다');
 await dialog.getByRole('button',{name:'회사명 공개 끄기',exact:true}).click();
 await expect(settings.getByText('회사명 공개 선택 허용 안 함',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});
test('active member sees Community entry even without settings; no organization has neither',async({page})=>{
 await page.goto('/community-settings?role=viewer');
 const nav=page.getByRole('navigation',{name:'주 메뉴'});
 await expect(nav.getByRole('link',{name:'커뮤니티',exact:true})).toHaveAttribute('href',/\/account\/community\?org=f610/);
 await expect(page.getByRole('region',{name:'커뮤니티 회사명 공개'})).toHaveCount(0);
 await page.goto('/community-settings?role=outsider');
 await expect(nav.getByRole('link',{name:'커뮤니티',exact:true})).toHaveCount(0);
});
