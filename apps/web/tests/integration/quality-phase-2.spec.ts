import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

test('조직 전체 점검의 실제 배치에서 KR/WO만 집계하고 다른 관할과 조직을 제외한다',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='quality-phase2-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const authentication=await client.auth.signUp({email,password});if(authentication.error)throw authentication.error;
 const first=await client.rpc('create_organization',{org_name:'Quality scope QA'});
 const second=await client.rpc('create_organization',{org_name:'Other quality QA'});
 if(first.error||second.error)throw first.error??second.error;
 const org=first.data,other=second.data;
 const seeded=await client.from('patent_assets').insert([
  {organization_id:org,jurisdiction:'KR',title:'범위 확인 한국 특허'},
  {organization_id:org,jurisdiction:'WO',title:'범위 확인 PCT 특허'},
  {organization_id:org,jurisdiction:'US',title:'범위 제외 미국 특허'},
  {organization_id:other,jurisdiction:'KR',title:'별도 조직 특허'},
 ]);
 if(seeded.error)throw seeded.error;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);
 await page.goto('/account/organizations/'+org+'/patents/quality?scope=organization&country=KR%2CWO');
 await expect(page.getByLabel('조직 전체 점검 요약')).toContainText('점검 대상 2건');
 await page.getByText('관할별 점검 수',{exact:true}).click();
 const counts=page.getByLabel('관할별 점검 수');
 await expect(counts).toContainText('KR · 점검 1건');
 await expect(counts).toContainText('PCT (WO) · 점검 1건');
 await expect(page.getByRole('link',{name:/별도 조직 특허|범위 제외 미국 특허/})).toHaveCount(0);
 await expect(page.getByRole('link',{name:/범위 확인 PCT 특허/})).toBeVisible();
});
