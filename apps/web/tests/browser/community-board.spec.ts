import {expect,test} from '@playwright/test';
test('common feed shows privacy defaults and public thread identifiers only',async({page},testInfo)=>{
 await page.goto('/community-board');
 await expect(page.getByRole('heading',{name:'IP 커뮤니티'})).toBeVisible();
 await expect(page.getByLabel('참여 조직')).toHaveValue('viewer-org');
 const first=page.getByRole('article').first();
 await expect(first.getByText('회사명 비공개')).toBeVisible();
 await expect(first.getByRole('link')).toHaveAttribute('href','/account/community?org=viewer-org&post=public-post-id');
 await expect(page.getByText('가상 공개 조직')).toBeVisible();
 await page.getByText('새 글 작성',{exact:true}).click();
 const form=page.getByRole('form',{name:'새 글 작성'});
 await expect(form.getByLabel('글에 회사명 표시')).toBeDisabled();
 await expect(form.getByLabel('글에 회사명 표시')).not.toBeChecked();
 await expect(form.getByLabel('다른 회사의 PAVIS 회원도 이 글을 볼 수 있음을 확인했습니다.')).not.toBeChecked();
 expect(await page.locator('main').evaluate(element=>element.scrollWidth<=element.clientWidth)).toBe(true);
 const contained=await page.locator(".community-header").evaluate(el=>el.getBoundingClientRect().bottom>=(el.lastElementChild?.getBoundingClientRect().bottom??Infinity));
 expect(contained).toBe(true);
 if(process.env.PAVIS_COMMUNITY_SCREENSHOT&&testInfo.project.name==='mobile')
  await page.screenshot({path:process.env.PAVIS_COMMUNITY_SCREENSHOT,fullPage:true});
});
test('permitted organization allows opt-in but error keeps the draft; comments are anonymous',async({page})=>{
 await page.goto('/community-board?scope=2');
 await page.getByText('새 글 작성',{exact:true}).click();
 const form=page.getByRole('form',{name:'새 글 작성'});
 await expect(form.getByLabel('글에 회사명 표시')).toBeEnabled();
 await expect(form.getByLabel('글에 회사명 표시')).not.toBeChecked();
 await form.getByLabel('제목').fill('임시 제목');
 await form.getByLabel('내용').fill('민감정보 없는 가상 본문입니다.');
 await form.getByLabel('글에 회사명 표시').check();
 await form.getByLabel('다른 회사의 PAVIS 회원도 이 글을 볼 수 있음을 확인했습니다.').check();
 await form.getByRole('button',{name:'게시하기'}).click();
 await expect(form.getByRole('alert')).toContainText('회사명을 표시할 수 없습니다');
 await expect(form.getByLabel('제목')).toHaveValue('임시 제목');
 await page.goto('/community-board?view=thread');
 await expect(page.getByText('익명',{exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'← 게시글 목록'})).toHaveAttribute('href','/account/community?org=viewer-org&page=2');
 await expect(page.getByRole('button',{name:'게시글 삭제'})).toHaveCount(0);
 await expect(page.getByRole('form',{name:'댓글 작성'}).getByLabel('댓글 작성')).toBeVisible();
});
