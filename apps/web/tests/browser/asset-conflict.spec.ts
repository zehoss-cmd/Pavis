import {test,expect} from '@playwright/test';
test('the conflict viewer shows each version, requires a choice and never saves',async({page})=>{
 await page.goto('/asset-conflict');
 const panel=page.getByRole('region',{name:'동시 편집 충돌 검토'});
 await expect(panel).toContainText('가상 제품');
 await expect(panel).toContainText('동료 제품명');
 await expect(panel).toContainText('내 제품명');
 const apply=panel.getByRole('button',{name:'편집 화면에 반영'});
 await expect(apply).toBeDisabled();
 await panel.getByRole('button',{name:'내 입력값 사용'}).click();
 await expect(apply).toBeEnabled();
 await apply.click();
 await expect(page.getByRole('status')).toContainText('내 제품명 · 2026 · 매출 200 KRW · 저장 전');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
