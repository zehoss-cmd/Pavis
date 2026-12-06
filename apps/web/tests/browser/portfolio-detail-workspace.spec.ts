import {test,expect} from '@playwright/test';

test('portfolio summary and candidate input fit while unlink requires confirm',async({page})=>{
 await page.goto('/portfolio-detail-workspace?asset_field=application_number&asset_query=10-2026-0000042');
 await expect(page.getByLabel('연결된 특허 집계')).toHaveText('연결된 특허 총 26건 · 26–26번째 표시');
 await expect(page.getByLabel('검색 기준')).toHaveValue('application_number');
 await expect(page.getByRole('searchbox',{name:'연결할 특허 검색'})).toHaveValue('10-2026-0000042');
 await page.getByRole('button',{name:'연결 해제',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'연결 해제 확인'});
 await expect(dialog).toContainText('샘플 식품 포장 특허');
 await expect(dialog).toContainText('특허 레코드는 삭제되지 않습니다.');
 await dialog.getByRole('button',{name:'취소'}).click();
 await expect(dialog).toBeHidden();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
 expect(await page.getByRole('searchbox',{name:'연결할 특허 검색'}).evaluate(el=>getComputedStyle(el).padding)).toBe('3px');
});
