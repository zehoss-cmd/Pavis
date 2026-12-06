import {test,expect} from '@playwright/test';

test('follow-up board shows relative days, date buckets and type navigation',async({page})=>{
 await page.goto('/follow-up-review?view=org');
 await expect(page.getByText('기한 경과 · 2일')).toBeVisible();
 await expect(page.getByRole('link',{name:/특허별 업무 열기: 가상 포장 특허/}).first()).toHaveAttribute('href','/patents/example-patent/follow-up');
 await page.getByRole('link',{name:'기한 경과 1건'}).click();
 await expect(page.getByRole('heading',{name:'유지 여부 검토'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'법적 상태 확인'})).toHaveCount(0);
 await page.getByLabel('업무 유형 필터').selectOption('verification');
 await page.getByRole('button',{name:'유형 적용'}).click();
 await expect(page.getByText('이 유형에 해당하는 업무가 없습니다.')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('record follow-up actions work and are hidden for viewers',async({page})=>{
 await page.goto('/follow-up-review?role=viewer');
 await expect(page.getByRole('button',{name:'완료 처리'})).toHaveCount(0);
 await expect(page.getByText('후속 업무 추가',{exact:true})).toHaveCount(0);
 await page.goto('/follow-up-review');
 await page.getByText('후속 업무 추가',{exact:true}).click();
 await page.locator('#create-follow-up').getByLabel('업무 이름').fill('출원 답변 검토');
 await page.locator('#create-follow-up').getByLabel('내부 확인 예정일').fill('2026-12-11');
 await page.getByRole('button',{name:'업무 추가',exact:true}).click();
 await expect(page).toHaveURL(/result=created/);
 const item=page.getByRole('listitem').filter({hasText:'유지 여부 검토'});
 await item.getByRole('button',{name:'완료 처리'}).click();
 await expect(page.getByRole('button',{name:'다시 열기'})).toBeVisible();
});
