import {randomUUID} from 'node:crypto';
import {test,expect,type Page} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('asset detail logs the two accounts independently and only the organization admin sees the history',async({browser})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 async function person(label:string){
  const client=createClient(url!,key!),email='asset-activity-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
  const auth=await client.auth.signUp({email,password});if(auth.error||!auth.data.user)throw auth.error??new Error('Test user missing');
  const profile=await client.from('profiles').upsert({user_id:auth.data.user.id,display_name:label});if(profile.error)throw profile.error;
  return {client,email,password,id:auth.data.user.id};
 }
 const [admin,editor]=await Promise.all([person('감사 관리자'),person('특허 담당자')]);
 const created=await admin.client.rpc('create_organization',{org_name:'Asset activity QA'});if(created.error)throw created.error;
 const org=created.data;
 const invitation=await admin.client.rpc('create_organization_invitation',{p_org:org,p_email:editor.email,p_role:'ip_manager'});if(invitation.error)throw invitation.error;
 const accepted=await editor.client.rpc('accept_organization_invitation',{p_invite:invitation.data});if(accepted.error)throw accepted.error;
 const [patent,product]=await Promise.all([
  admin.client.from('patent_assets').insert({organization_id:org,title:'이력 테스트 특허',jurisdiction:'KR'}).select('id').single(),
  admin.client.from('product_assets').insert({organization_id:org,name:'이력 테스트 제품',launch_year:2024}).select('id').single(),
 ]);
 if(patent.error||product.error)throw patent.error??product.error;
 const adminContext=await browser.newContext({baseURL:'http://127.0.0.1:3200',viewport:{width:390,height:844}});
 const editorContext=await browser.newContext({baseURL:'http://127.0.0.1:3200',viewport:{width:390,height:844}});
 try{
  const [adminPage,editorPage]=await Promise.all([adminContext.newPage(),editorContext.newPage()]);
  async function sign(page:Page,user:typeof admin){
   await page.goto('/login');
   await page.getByLabel('Email address').fill(user.email);
   await page.getByLabel('Password',{exact:true}).fill(user.password);
   await page.getByRole('button',{name:'Sign in'}).click();
   await expect(page).toHaveURL(/\/account$/);
  }
  await Promise.all([sign(adminPage,admin),sign(editorPage,editor)]);
  const root='/account/organizations/'+org;
  for(const kind of ['patent','product'] as const){
   const asset=(kind==='patent'?patent.data:product.data)!.id;
   const href=root+'/'+(kind==='patent'?'patents':'products')+'/'+asset;
   const args={p_org:org,p_kind:kind,p_asset:asset};
   await editorPage.bringToFront();
   await editorPage.goto(href);
   await expect(editorPage.getByText('기능 적용 후 수정 기록 없음')).toBeVisible();
   if(kind==='patent')await editorPage.getByRole('tab',{name:'편집',exact:true}).click();
   const field=editorPage.getByLabel(kind==='patent'?'발명의 명칭':'제품명',{exact:true});
   await field.fill('변경 값은 감사 기록에 복제하지 않음');
   await editorPage.getByRole('button',{name:'변경 저장',exact:true}).click();
   await expect(editorPage).toHaveURL(/saved=1/);
   await expect(editorPage.getByText('기능 적용 후 수정 기록 없음')).toHaveCount(0);
   await expect(editorPage.getByRole('heading',{name:'레코드 활동 이력'})).toHaveCount(0);
   await adminPage.bringToFront();
   await adminPage.goto(href);
   if(kind==='patent')await adminPage.getByRole('tab',{name:'이력',exact:true}).click();
   else await adminPage.getByRole('link',{name:'활동 이력',exact:true}).click();
   const history=adminPage.getByRole('region',{name:'레코드 활동 이력'});
   await history.getByRole('button',{name:'활동 이력 불러오기'}).click();
   await expect(history.getByText('수정 저장',{exact:true})).toBeVisible();
   await expect(history.getByText('변경 항목: '+(kind==='patent'?'특허 제목':'제품명'))).toBeVisible();
   await expect(history).not.toContainText('변경 값은 감사 기록에 복제하지 않음');
   await history.getByRole('combobox',{name:'유형'}).selectOption('viewed');
   await expect(history.getByText('수정 저장',{exact:true})).toHaveCount(0);
   await expect.poll(async()=>{
    const views=await admin.client.rpc('list_asset_activity',{...args,p_filter:'viewed',p_before_time:null,p_before_id:null});
    if(views.error)throw views.error;
    return new Set((views.data??[]).map((row:{actor_id:string})=>row.actor_id)).size;
   }).toBe(2);
   await history.getByRole('button',{name:'활동 이력 새로고침'}).click();
   await expect(history.getByText('특허 담당자 · 계정 '+editor.id.slice(-8)).first()).toBeVisible();
   await expect(history.getByText('감사 관리자 · 계정 '+admin.id.slice(-8)).first()).toBeVisible();
  }
 }finally{await Promise.all([adminContext.close(),editorContext.close()]);}
});
