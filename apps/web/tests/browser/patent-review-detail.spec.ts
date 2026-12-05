import {test,expect} from '@playwright/test';

test('review links preserve filters across the page boundary',async ({page})=>{
 await page.goto('/patent-review-detail');
 const nav=page.getByRole('navigation',{name:'특허 검색 결과 순회'});
 await expect(nav).toContainText('검색 결과 25번째');
 const previous=await nav.getByRole('link',{name:'이전 특허'}).getAttribute('href');
 const next=await nav.getByRole('link',{name:'다음 특허'}).getAttribute('href');
 const params=(href:string|null)=>new URLSearchParams(new URL(href!,'http://fixture').searchParams.get('return_list')!);
 expect(params(previous).has('page')).toBeFalsy();
 expect(Object.fromEntries(params(next))).toEqual({field:'title',q:'포장',country:'KR',sort:'title',page:'2'});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('hides unfilled fields and opens the actual edit tab focused on the chosen field',async ({page})=>{
 await page.goto('/patent-review-detail');
 const summary=page.getByRole('region',{name:'특허 핵심 정보'});
 await expect(summary.locator('dt').filter({hasText:'공개번호'})).toBeVisible();
 const toggle=summary.getByRole('checkbox',{name:'입력된 항목만 보기'});
 await toggle.check();
 await expect(summary.locator('dt').filter({hasText:'공개번호'})).toHaveCount(0);
 await expect(summary.getByText('10-2026-0000042',{exact:true})).toBeVisible();
 await summary.getByText(/미입력 항목 바로 보완/).click();
 await summary.getByRole('button',{name:'공개번호 입력'}).click();
 await expect(page).toHaveURL(/#edit-patent$/);
 const panel=page.getByRole('tabpanel',{name:'편집'});
 await expect(panel.getByRole('textbox',{name:'공개번호'})).toBeFocused();
 await panel.getByRole('textbox',{name:'공개번호'}).fill('10-2026-0000123');
 await page.getByRole('tab',{name:'상세'}).click();
 await summary.getByRole('button',{name:'등록번호 입력'}).click();
 await expect(panel.getByRole('textbox',{name:'등록번호'})).toBeFocused();
 await expect(panel.getByRole('textbox',{name:'공개번호'})).toHaveValue('10-2026-0000123');
 await page.goto('/patent-review-detail?viewer=1');
 await expect(summary.getByText(/미입력 항목 바로 보완/)).toHaveCount(0);
 await expect(page.getByRole('tab',{name:'편집'})).toHaveCount(0);
});

test('prints only the minimal patent sheet without private notes, people or navigation',async ({page})=>{
 await page.addInitScript(()=>{window.print=()=>{document.body.dataset.printed='yes';};});
 await page.goto('/patent-review-detail');
 const sheet=page.locator('.patent-print-sheet');
 await expect(sheet).toBeHidden();
 await page.getByRole('button',{name:'특허 요약 인쇄'}).click();
 await expect(page.locator('body')).toHaveAttribute('data-printed','yes');
 await page.emulateMedia({media:'print'});
 await expect(sheet).toBeVisible();
 await expect(sheet).toContainText('10-2026-0000042');
 await expect(sheet).not.toContainText(/비공개 권리자|비공개 발명자|내부 메모/);
 await expect(page.getByText('예시 작업 공간 메뉴')).toBeHidden();
 await expect(page.getByText('공통 헤더')).toBeHidden();
 await expect(page.getByRole('navigation',{name:'특허 검색 결과 순회'})).toHaveCount(0);
});

test('legal event history filter renders the chosen status independently of the record',async ({page})=>{
 await page.goto('/patent-review-detail?view=history&event_status=granted');
 await expect(page.getByRole('combobox',{name:'이력의 당시 상태'})).toHaveValue('granted');
 await expect(page.getByRole('link',{name:'이력 필터 해제'})).toBeVisible();
 await page.getByRole('combobox',{name:'이력의 당시 상태'}).selectOption('pending');
 await expect(page.getByRole('combobox',{name:'이력의 당시 상태'})).toHaveValue('pending');
});
