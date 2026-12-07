import {randomUUID} from 'node:crypto';
import {test,expect,type Page} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('two accounts in one organization cannot silently overwrite patent or product edits',async({browser})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 async function person(){
  const client=createClient(url!,key!),email='parallel-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
  const auth=await client.auth.signUp({email,password});if(auth.error)throw auth.error;
  return {client,email,password};
 }
 const [a,b]=await Promise.all([person(),person()]);
 const created=await a.client.rpc('create_organization',{org_name:'Concurrent Edit Enterprise'});if(created.error)throw created.error;
 const org=created.data;
 const invite=await a.client.rpc('create_organization_invitation',{p_org:org,p_email:b.email,p_role:'ip_manager'});if(invite.error)throw invite.error;
 const joined=await b.client.rpc('accept_organization_invitation',{p_invite:invite.data});if(joined.error)throw joined.error;
 const [patent,product]=await Promise.all([
  a.client.from('patent_assets').insert({organization_id:org,title:'원본 특허',jurisdiction:'KR'}).select('id,record_number').single(),
  b.client.from('product_assets').insert({organization_id:org,name:'원본 제품',launch_year:2024,revenue_year:2025,revenue_currency:'KRW',revenue_amount:100}).select('id,record_number').single(),
 ]);
 if(patent.error)throw patent.error;
 if(product.error)throw product.error;
 expect(patent.data.record_number).toMatch(/^[0-9]{18}$/);
 expect(product.data.record_number).toMatch(/^[0-9]{18}$/);
 expect(product.data.record_number).not.toBe(patent.data.record_number);
 const ctxA=await browser.newContext({baseURL:'http://127.0.0.1:3200'}),ctxB=await browser.newContext({baseURL:'http://127.0.0.1:3200'});
 try{
  const pa=await ctxA.newPage(),pb=await ctxB.newPage();
  const sign=async(page:Page,user:typeof a)=>{
   await page.goto('/login');
   await page.getByLabel('Email address').fill(user.email);
   await page.getByLabel('Password',{exact:true}).fill(user.password);
   await page.getByRole('button',{name:'Sign in'}).click();
   await expect(page).toHaveURL(/\/account$/);
  };
  await Promise.all([sign(pa,a),sign(pb,b)]);
  const revision=(p:Page)=>p.locator('input[name="edit_version"]');
  const save=(p:Page)=>p.getByRole('button',{name:'변경 저장',exact:true});
  const orgRoot='/account/organizations/'+org;
  const patentHref=orgRoot+'/patents/'+patent.data.id;
  const patentEdit=(p:Page)=>p.getByRole('tabpanel',{name:'편집',exact:true});
  for(const page of [pa,pb]){
   await page.goto(patentHref);
   await expect(page.getByTestId('asset-record-number')).toHaveText(patent.data.record_number);
   await page.getByRole('tab',{name:'편집',exact:true}).click();
   await expect(page.getByLabel('발명의 명칭')).toHaveValue('원본 특허');
  }
  expect(await revision(pa).inputValue()).toBe(await revision(pb).inputValue());
  await pa.getByLabel('발명의 명칭').fill('첫 계정 특허명');
  await patentEdit(pa).getByRole('textbox',{name:'권리자',exact:true}).fill('첫 계정 권리자');
  await pb.getByLabel('발명의 명칭').fill('둘째 계정 특허명');
  await save(pa).click();await expect(pa).toHaveURL(/saved=1/);
  await save(pb).click();
  const conflict=pb.getByRole('region',{name:'동시 편집 충돌 검토'});
  await expect(conflict).toContainText('첫 계정 특허명');
  await expect(conflict).toContainText('둘째 계정 특허명');
  await expect(save(pb)).toBeDisabled();
  let currentPatent=await a.client.from('patent_assets').select('title,rights_holder').eq('id',patent.data.id).single();
  expect(currentPatent.data?.title).toBe('첫 계정 특허명');
  await conflict.getByRole('button',{name:'내 입력값 사용'}).click();
  await conflict.getByRole('button',{name:'편집 화면에 반영'}).click();
  await expect(patentEdit(pb).getByRole('textbox',{name:'권리자',exact:true})).toHaveValue('첫 계정 권리자');
  await save(pb).click();await expect(pb).toHaveURL(/saved=1/);
  await expect(pb.getByTestId('asset-record-number')).toHaveText(patent.data.record_number);
  currentPatent=await a.client.from('patent_assets').select('title,rights_holder').eq('id',patent.data.id).single();
  expect(currentPatent.data).toEqual({title:'둘째 계정 특허명',rights_holder:'첫 계정 권리자'});
  const productHref=orgRoot+'/products/'+product.data.id;
  for(const page of [pa,pb]){
   await page.goto(productHref);
   await expect(page.getByTestId('asset-record-number')).toHaveText(product.data.record_number);
   await expect(page.getByLabel('제품명')).toHaveValue('원본 제품');
  }
  expect(await revision(pa).inputValue()).toBe(await revision(pb).inputValue());
  await pa.getByLabel('해당 연도 매출액').fill('125');
  await pb.getByLabel('통화',{exact:true}).selectOption('USD');
  await pb.getByLabel('제품명').fill('둘째 계정 제품명');
  await save(pa).click();await expect(pa).toHaveURL(/saved=1/);
  await save(pb).click();
  await expect(conflict).toContainText('매출 (금액·연도·통화)');
  await expect(conflict.getByRole('button',{name:'편집 화면에 반영'})).toBeDisabled();
  await conflict.getByRole('button',{name:'최신 저장값 사용'}).click();
  await conflict.getByRole('button',{name:'편집 화면에 반영'}).click();
  await expect(pb.getByLabel('제품명')).toHaveValue('둘째 계정 제품명');
  await expect(pb.getByLabel('통화',{exact:true})).toHaveValue('KRW');
  await save(pb).click();await expect(pb).toHaveURL(/saved=1/);
  await expect(pb.getByTestId('asset-record-number')).toHaveText(product.data.record_number);
  const currentProduct=await a.client.from('product_assets').select('name,revenue_amount,revenue_currency').eq('id',product.data.id).single();
  expect(currentProduct.data).toEqual({name:'둘째 계정 제품명',revenue_amount:125,revenue_currency:'KRW'});
 }finally{await Promise.all([ctxA.close(),ctxB.close()]);}
});
