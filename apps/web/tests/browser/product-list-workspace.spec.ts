import {test,expect} from '@playwright/test';

test('compact table contains overflow and comparison respects selection and original currencies',async({page})=>{
 await page.goto('/product-list-workspace');
 const workspace=page.getByRole('region',{name:'제품 비교',exact:true});
 await expect(workspace.getByRole('button',{name:'비교 보기'})).toBeDisabled();
 for(const name of ['A','B','C'])await page.getByRole('checkbox',{name:'가상 제품 '+name+' 비교 선택'}).check();
 await expect(page.getByRole('checkbox',{name:'가상 제품 D 비교 선택'})).toBeDisabled();
 await workspace.getByRole('button',{name:'비교 보기'}).click();
 const comparison=workspace.getByRole('table',{name:'선택한 제품 비교표'});
 await expect(comparison).toBeVisible();
 await expect(comparison.getByRole('row',{name:/매출 통화/})).toContainText('KRW');
 await expect(comparison.getByRole('row',{name:/매출 통화/})).toContainText('USD');
 await expect(comparison.getByRole('row',{name:/매출액/})).toContainText('0');
 await expect(workspace.getByText(/환산·합산하지 않습니다/)).toBeVisible();
 const scroller=page.getByRole('region',{name:'제품 목록 표 가로 스크롤'});
 const compact=page.getByRole('table',{name:'제품 목록 표',exact:true});
 expect(await compact.locator('td').first().evaluate(el=>getComputedStyle(el).padding)).toBe('3px');
 if(page.viewportSize()!.width<600)expect(await scroller.evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
 expect(await scroller.evaluate(el=>el.clientWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
 await workspace.getByRole('button',{name:'선택 지우기'}).click();
 await expect(comparison).toBeHidden();
 await expect(page.getByRole('checkbox',{name:'가상 제품 D 비교 선택'})).toBeEnabled();
});
