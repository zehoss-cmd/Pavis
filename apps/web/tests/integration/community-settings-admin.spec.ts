import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {test,expect,type Page} from '@playwright/test';

test('only active organization admin can change disclosure and members retain community navigation',async({browser})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const creds=async()=>{
  const email='community-settings-'+randomUUID()+'@example.com',password='Qa9'+randomUUID(),client=createClient(url,key);
  const signup=await client.auth.signUp({email,password});if(signup.error)throw signup.error;
  return {email,password,client};
 };
 const [admin,member]=await Promise.all([creds(),creds()]);
 const created=await admin.client.rpc('create_organization',{org_name:'Community Settings QA'});if(created.error)throw created.error;
 const id=created.data;
 const invited=await admin.client.rpc('create_organization_invitation',{p_org:id,p_email:member.email,p_role:'viewer'});if(invited.error)throw invited.error;
 const joined=await member.client.rpc('accept_organization_invitation',{p_invite:invited.data});if(joined.error)throw joined.error;
 const base='http://127.0.0.1:3200',org='/account/organizations/'+id;
 const contextA=await browser.newContext(),contextB=await browser.newContext();
 const signIn=async(page:Page,identity:{email:string;password:string})=>{
  await page.goto(base+'/login');
  await page.getByLabel('Email address').fill(identity.email);await page.getByLabel('Password',{exact:true}).fill(identity.password);
  await page.getByRole('button',{name:'Sign in'}).click();await expect(page).toHaveURL(/\/account$/);
  await page.goto(base+org);
 };
 try{
  const [page,viewer]=await Promise.all([contextA.newPage(),contextB.newPage()]);
  await Promise.all([signIn(page,admin),signIn(viewer,member)]);
  const panel=page.getByRole('region',{name:'커뮤니티 회사명 공개'});
  await expect(panel.getByText('회사명 공개 선택 허용 안 함',{exact:true})).toBeVisible();
  await expect(viewer.getByRole('region',{name:'커뮤니티 회사명 공개'})).toHaveCount(0);
  const viewerNav=viewer.getByRole('navigation',{name:'주 메뉴'});
  await expect(viewerNav.getByRole('link',{name:'커뮤니티',exact:true})).toHaveAttribute('href','/account/community?org='+id);
  const forbidden=await member.client.rpc('community_set_company_name',{p_organization_id:id,p_allow:true});
  expect(Boolean(forbidden.error)||forbidden.data===false).toBe(true);
  const toggle=async(label:string)=>{
   await panel.getByRole('button',{name:label,exact:true}).click();
   await page.getByRole('dialog').getByRole('button',{name:label,exact:true}).click();
   await expect(panel.getByRole('status')).toContainText('커뮤니티 공개 설정을 저장');
  };
  await toggle('회사명 공개 선택 허용하기');
  let settings=await admin.client.rpc('community_settings',{p_organization_id:id}).single();
  expect(settings.data).toMatchObject({can_manage:true,allow_company_name:true});
  await toggle('회사명 공개 끄기');
  await expect(panel.getByText('회사명 공개 선택 허용 안 함',{exact:true})).toBeVisible();
  settings=await admin.client.rpc('community_settings',{p_organization_id:id}).single();
  expect(settings.data).toMatchObject({can_manage:true,allow_company_name:false});
 }finally{
  await Promise.all([contextA.close(),contextB.close()]);
 }
});
