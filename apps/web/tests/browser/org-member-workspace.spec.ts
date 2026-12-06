import {test,expect} from '@playwright/test';

test('member filters, staged permission changes, and limited invitation history',async({page},testInfo)=>{
 await page.goto('/org-member-workspace');
 await expect(page.getByText('현재 목록상 유일한 활성 관리자입니다.',{exact:false})).toBeVisible();
 const members=page.getByRole('region',{name:'구성원 관리'});
 await members.getByRole('searchbox',{name:'구성원 이메일 검색'}).fill('OWNER');
 await members.getByRole('combobox',{name:'구성원 역할 필터'}).selectOption('viewer');
 await members.getByRole('combobox',{name:'구성원 상태 필터'}).selectOption('active');
 const row=members.getByRole('form',{name:'portfolio.owner@example.invalid 권한 편집'});
 await expect(members.getByRole('form')).toHaveCount(1);
 await expect(row.getByRole('button',{name:'변경 저장'})).toBeDisabled();
 await row.locator('select[name=role]').selectOption('analyst');
 await expect(row.getByText('변경 예정: 역할: 조회자 → 평가 담당자')).toBeVisible();
 await row.getByRole('button',{name:'변경 저장'}).click();
 const dialog=page.getByRole('dialog',{name:'변경 저장 확인'});
 await expect(dialog).toContainText('역할: 조회자 → 평가 담당자');
 await dialog.getByRole('button',{name:'취소'}).click();
 await expect(dialog).toBeHidden();
 const invitations=page.getByRole('region',{name:'초대 현황'});
 await invitations.getByRole('searchbox',{name:'초대 이메일 검색'}).fill('AUDIT');
 await invitations.getByRole('combobox',{name:'초대 상태 필터'}).selectOption('pending');
 await expect(invitations.getByRole('listitem')).toHaveCount(1);
 await expect(invitations.getByText('1시간 미만 남음')).toBeVisible();
 await expect(invitations.getByText('(한국 시간)',{exact:false})).toBeVisible();
 await invitations.getByRole('button',{name:'초대 취소',exact:true}).click();
 const cancelDialog=page.getByRole('dialog',{name:'초대 취소 확인'});
 await expect(cancelDialog).toContainText('pending.audit@example.invalid');
 await cancelDialog.getByRole('button',{name:'취소',exact:true}).click();
 await expect(cancelDialog).toBeHidden();
 expect(await page.locator('main').evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(testInfo.project.use.viewport!.width);
 if(testInfo.project.name==='mobile'&&process.env.PAVIS_MEMBER_SCREENSHOT)
  await page.locator('main').screenshot({path:process.env.PAVIS_MEMBER_SCREENSHOT,type:'jpeg',quality:90,style:'nextjs-portal{display:none}'});
});
