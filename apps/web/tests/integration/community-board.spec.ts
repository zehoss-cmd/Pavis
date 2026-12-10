import {randomUUID} from 'node:crypto';
import {expect,test} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('members in separate organizations see one feed, with company mention by explicit opt-in only',async({page,browser,baseURL})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires the disposable Supabase stack');
 async function user(){
  const nonce=randomUUID(),email='community-'+nonce+'@example.com',password='Qa9'+nonce;
  const organization='Community Test '+nonce;
  const client=createClient(url!,key!);
  const signup=await client.auth.signUp({email,password});
  if(signup.error)throw signup.error;
  const created=await client.rpc('create_organization',{org_name:organization});
  if(created.error)throw created.error;
  return {client,email,password,organization,org:created.data};
 }
 async function login(target:typeof page,account:Awaited<ReturnType<typeof user>>){
  await target.goto('/account/community?org='+account.org);
  await expect(target).toHaveURL(/\/login/);
  await target.getByLabel('Email address').fill(account.email);
  await target.getByLabel('Password',{exact:true}).fill(account.password);
  await target.getByRole('button',{name:'Sign in'}).click();
  await expect(target).toHaveURL(/\/account$/);
  await target.goto('/account/community?org='+account.org);
 }
 const seller=await user(),viewer=await user();
 const context=await browser.newContext({baseURL});
 const viewerPage=await context.newPage();
 try{
  await login(page,seller);
  const title='커뮤니티 검토 '+randomUUID();
  await page.getByText('새 글 작성',{exact:true}).click();
  let form=page.getByRole('form',{name:'새 글 작성'});
  await expect(form.getByLabel('글에 회사명 표시')).toBeDisabled();
  const policy=await seller.client.rpc('community_set_company_name',{p_organization_id:seller.org,p_allow:true});
  if(policy.error)throw policy.error;
  await page.reload();
  await page.getByText('새 글 작성',{exact:true}).click();
  form=page.getByRole('form',{name:'새 글 작성'});
  await expect(form.getByLabel('글에 회사명 표시')).not.toBeChecked();
  await form.getByLabel('제목').fill(title);
  await form.getByLabel('내용').fill('공용 게시판에 공유할 수 있는 가상 자료입니다.');
  await form.getByLabel('글에 회사명 표시').check();
  await form.getByLabel('다른 회사의 PAVIS 회원도 이 글을 볼 수 있음을 확인했습니다.').check();
  await form.getByRole('button',{name:'게시하기'}).click();
  await expect(page.getByRole('heading',{name:title})).toBeVisible();
  await login(viewerPage,viewer);
  const article=viewerPage.getByRole('article').filter({has:viewerPage.getByRole('link',{name:title})});
  await expect(article.getByText(seller.organization)).toBeVisible();
  const href=await article.getByRole('link',{name:title}).getAttribute('href');
  expect(href).toContain(viewer.org);
  expect(href).not.toContain(seller.org);
  await article.getByRole('link',{name:title}).click();
  await expect(viewerPage.getByRole('button',{name:'게시글 삭제'})).toHaveCount(0);
  const comment='다른 조직의 가상 댓글';
  await viewerPage.getByRole('textbox',{name:'댓글 작성'}).fill(comment);
  await viewerPage.getByRole('button',{name:'댓글 등록'}).click();
  await expect(viewerPage.getByText(comment,{exact:true})).toBeVisible();
  await expect(viewerPage.getByText('익명',{exact:true})).toBeVisible();
  for(const allow of [false,true]){
   const rpc=await seller.client.rpc('community_set_company_name',{p_organization_id:seller.org,p_allow:allow});
   if(rpc.error)throw rpc.error;
   await viewerPage.reload();
   await expect(viewerPage.getByText(seller.organization,{exact:true})).toHaveCount(0);
   await expect(viewerPage.getByText('회사명 비공개',{exact:true})).toBeVisible();
  }
 }finally{await context.close();}
});
