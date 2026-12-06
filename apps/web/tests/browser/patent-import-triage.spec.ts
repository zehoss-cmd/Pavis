import {test,expect} from '@playwright/test';

test('parseable row problems remain visible and editing requires a separate complete review',async({page})=>{
 await page.goto('/patent-import-triage');
 const file=page.getByLabel('CSV 또는 XLSX 파일');
 await expect(file).toBeEnabled();
 await file.setInputFiles({name:'가상-특허.csv',mimeType:'text/csv',buffer:Buffer.from(
  'title,jurisdiction,application_number,filing_date\n,KR,10-2026-0000042,2026-02-30\n합성 특허 B,US,US-2026-008765,2026-05-02\n'
 )});
 await page.getByRole('button',{name:'파일 검토',exact:true}).click();
 await expect(page.getByRole('heading',{name:'검토 결과'})).toBeVisible();
 await expect(page.getByRole('region',{name:'특허 가져오기 미리보기 표'})).toContainText('CSV 마지막 줄 2');
 await page.getByRole('combobox',{name:'오류 분류',exact:true}).selectOption('dated');
 await expect(page.locator('ul.import-errors')).toContainText('YYYY-MM-DD 날짜');
 await expect(page.locator('ul.import-errors')).not.toContainText('300자');
 await page.getByRole('button',{name:'데이터 1번 행 수정'}).click();
 const editor=page.getByRole('region',{name:'데이터 1번 수정'});
 expect(await editor.getByRole('textbox').first().evaluate(el=>getComputedStyle(el).padding)).toBe('3px');
 await editor.getByLabel('발명의 명칭',{exact:true}).fill('합성 특허 A');
 await editor.getByLabel('출원일',{exact:true}).fill('2026-02-28');
 await expect(page.getByRole('button',{name:'확인 후 등록'})).toHaveCount(0);
 await page.getByRole('button',{name:'수정한 행 다시 검토'}).click();
 await expect(page.getByRole('button',{name:'확인 후 등록'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'등록 완료'})).toHaveCount(0);
 await expect(page.getByRole('region',{name:'특허 가져오기 미리보기 표'})).toContainText('합성 특허 A');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});
