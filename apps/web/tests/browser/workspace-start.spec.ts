import {test,expect} from '@playwright/test';

test('pending invites lead to the correct organization before creation; missing invites explain recovery',async({page})=>{
 await page.goto('/workspace-start?case=invite');
 const hero=page.getByRole('region',{name:'업무 공간부터 준비하세요'});
 await expect(hero.getByRole('link',{name:'받은 초대 확인 (1)'})).toHaveAttribute('href','#workspace-invitations');
 await expect(page.getByRole('button',{name:'조직 만들기',exact:true})).toBeHidden();
 const invites=page.locator('#workspace-invitations');
 await expect(invites).toContainText('조회자');
 await expect(invites.getByRole('button',{name:'초대 수락'})).toBeVisible();
 await page.goto('/workspace-start');
 await expect(page.getByRole('link',{name:'새 조직 만들기'})).toHaveAttribute('href','#organizations');
 await expect(page.locator('#workspace-invitations')).toContainText('demo@example.com');
 await expect(page.getByLabel('조직 이름')).toBeVisible();
 await page.goto('/workspace-start?case=error');
 await expect(page.getByRole('button',{name:'다시 시도'})).toHaveCount(2);
 await expect(page.getByRole('link',{name:'새 조직 만들기'})).toHaveCount(0);
});

test('inline organization errors retain the name and show the correction next to the input',async({page})=>{
 await page.goto('/workspace-start');
 const name=page.getByRole('textbox',{name:'조직 이름'}), submit=page.getByRole('button',{name:'조직 만들기',exact:true});
 await name.fill('   ');
 await submit.click();
 await expect(page.locator('.organization-create').getByRole('alert')).toContainText('공백을 제외한 조직 이름');
 await expect(name).toHaveValue('   ');
 await name.fill('다시 시도할 회사 이름');
 await submit.click();
 await expect(page.locator('.organization-create').getByRole('alert')).toContainText('조직을 만들지 못했습니다');
 await expect(name).toHaveValue('다시 시도할 회사 이름');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('workspace roles and handoffs are scoped; extra shortcuts are disclosed on demand',async({page})=>{
 await page.goto('/workspace-start?case=handoff');
 const handoff=page.getByRole('region',{name:'다음 업무를 시작하세요'});
 await expect(handoff).toContainText('가상 특허법인');
 await expect(handoff.getByRole('link',{name:'특허 목록 열기'})).toHaveAttribute('href','/account/organizations/79d34922-4ef1-4d42-8117-1362e3dcd33a/patents');
 await expect(handoff.getByRole('link',{name:'특허 등록하기'})).toHaveCount(0);
 const row=page.getByRole('listitem').filter({hasText:'가상 특허법인'});
 await expect(row).toContainText('내 역할: 조회자');
 await expect(row.getByRole('link',{name:'조직 정보'})).toBeHidden();
 await row.getByText('다른 업무',{exact:true}).click();
 await expect(row.getByRole('link',{name:'조직 정보'})).toBeVisible();
 await expect(row.getByRole('link',{name:'조직 관리'})).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.goto('/workspace-start?case=admin');
 await expect(page.getByRole('link',{name:'특허 등록하기'})).toHaveAttribute('href','/account/organizations/7da28a36-578d-41d5-a2e3-bcc063a75540/patents/register');
 await page.goto('/workspace-start?case=multi');
 await expect(page.getByRole('link',{name:'내 조직 선택'})).toHaveAttribute('href','#organizations');
});
