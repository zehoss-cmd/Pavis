import {test,expect} from '@playwright/test';

test('저장 평가 상태 및 날짜를 검색하고 읽기만 할 때는 근거와 위험 동작을 숨긴다',async({page})=>{
 await page.goto('/saved-valuation-review');
 await page.getByLabel('평가 상태').selectOption('draft');
 await page.getByLabel('기준일 시작').fill('2026-11-01');
 await page.getByLabel('기준일 종료').fill('2026-11-30');
 await page.getByRole('button',{name:'평가 검색'}).click();
 await expect(page).toHaveURL(url=>url.searchParams.get('record_status')==='draft'&&url.searchParams.get('record_from')==='2026-11-01');
 await expect(page.getByText('검색 결과 전체 26건',{exact:false})).toBeVisible();
 const region=page.getByRole('list',{name:'정성평가 검색 결과'});
 await expect(region.getByRole('listitem')).toHaveCount(1);
 await expect(region.getByText('합성 평가 근거')).toBeHidden();
 await expect(region.getByRole('button',{name:'초안 삭제'})).toHaveCount(0);
 await region.getByText('평가 근거 펼치기').click();
 await expect(region.getByText('합성 평가 근거')).toBeVisible();
 await region.getByText('초안 관리',{exact:true}).click();
 await expect(region.getByRole('button',{name:'초안 삭제'})).toBeVisible();
 const nav=page.getByRole('navigation',{name:'정성평가 기록 페이지'});
 await nav.getByRole('spinbutton').fill('2');
 await nav.getByRole('button',{name:'이동',exact:true}).click();
 await expect(page).toHaveURL(url=>url.searchParams.get('page')==='2'&&url.searchParams.get('record_to')==='2026-11-30');
 const detail=await region.getByRole('link',{name:'정성평가 상세'}).getAttribute('href');
 expect(new URLSearchParams(new URL(detail!,'https://example.invalid').searchParams.get('from_list')!).get('record_status')).toBe('draft');
 await page.goto('/saved-valuation-review?record_from=2026-11-30&record_to=2026-11-01');
 await expect(page.getByRole('main').getByRole('alert')).toContainText('시작일은 종료일 이후');
 await expect(region).toHaveCount(0);
});
