import {test,expect} from '@playwright/test';

test('display year scopes the CSV but retains YoY from the preceding stored year',async({page})=>{
 await page.goto('/revenue-history-workspace');
 const annual=page.getByRole('region',{name:'연도별 매출'});
 await annual.getByRole('combobox',{name:'표시 시작 연도'}).selectOption('2025');
 await expect(annual.getByRole('status')).toContainText('1 / 3개 연도');
 const row=annual.getByRole('listitem');
 await expect(row).toHaveCount(1);
 await expect(row).toContainText('2025년 · 125 KRW');
 await expect(row).toContainText('25%');
 const downloaded=page.waitForEvent('download');
 await annual.getByRole('button',{name:'연도별 매출 CSV 다운로드'}).click();
 const file=await downloaded,stream=await file.createReadStream();
 expect(stream).not.toBeNull();
 const chunks:Buffer[]=[];for await(const chunk of stream!)chunks.push(Buffer.from(chunk));
 const csv=Buffer.concat(chunks).toString('utf8');
 expect(csv).toContain('2025,125');expect(csv).not.toContain('2024,100');
 await annual.getByRole('combobox',{name:'표시 종료 연도'}).selectOption('2024');
 await expect(annual.getByRole('alert')).toBeVisible();
 await expect(annual.getByRole('button',{name:'연도별 매출 CSV 다운로드'})).toHaveCount(0);
 await annual.getByRole('button',{name:'표시 연도 초기화'}).click();
 await expect(row).toHaveCount(3);
});
test('submitted versus current shows just the saved values and fits narrow viewports',async({page})=>{
 await page.goto('/revenue-history-workspace');
 await page.getByText('제출 당시와 현재 비교 · 3개 변경',{exact:true}).click();
 const compare=page.getByRole('table',{name:'제출 당시와 현재 제품 정보 비교'});
 await expect(compare.getByRole('row',{name:/매출액/})).toContainText('100');
 await expect(compare.getByRole('row',{name:/매출액/})).toContainText('125');
 await expect(compare.getByRole('row',{name:/매출 통화/})).not.toContainText('변경');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
 expect(await compare.locator('td').first().evaluate(el=>getComputedStyle(el).padding)).toBe('3px');
});
