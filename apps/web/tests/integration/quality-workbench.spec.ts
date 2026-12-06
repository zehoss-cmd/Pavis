import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('품질점검에서 한국 특허를 페이지 분할 전에 찾고 같은 관할의 표시된 항목만 다운로드한다',async ({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='quality-picklist-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const auth=await client.auth.signUp({email,password});if(auth.error)throw auth.error;
 const created=await client.rpc('create_organization',{org_name:'Quality workbench QA'});if(created.error)throw created.error;
 const org=created.data;
 const kr=await client.from('patent_assets').insert([
  {organization_id:org,jurisdiction:'KR',title:'품질 개선 한국 특허 1'},
  {organization_id:org,jurisdiction:'KR',title:'품질 개선 한국 특허 2'},
 ]);
 if(kr.error)throw kr.error;
 const us=await client.from('patent_assets').insert(Array.from({length:26},(_,i)=>({organization_id:org,jurisdiction:'US',title:'품질 개선 미국 특허 '+i})));
 if(us.error)throw us.error;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);
 await page.goto('/account/organizations/'+org+'/patents/quality?view=assets');
 await expect(page.getByLabel('현재 페이지 점검 요약')).toContainText('점검 대상 25건');
 await expect(page.getByRole('link',{name:/품질 개선 한국 특허/})).toHaveCount(0);
 await page.getByLabel('점검 관할').selectOption('KR');
 await page.locator('select[name=rule]').selectOption('7');
 await page.getByRole('button',{name:'보기 적용'}).click();
 await expect(page.getByLabel('현재 페이지 점검 요약')).toContainText('점검 대상 2건');
 await expect(page.getByRole('link',{name:/품질 개선 한국 특허/})).toHaveCount(2);
 const waiting=page.waitForEvent('download');
 await page.getByRole('button',{name:'현재 표시된 발견 사항 CSV'}).click();
 const dl=await waiting;
 const csv=await readFile((await dl.path())!,'utf8');
 expect(csv).toContain('권리자 누락');
 expect(csv).toContain('페이지별 · KR');
 expect(csv).not.toContain('발명자 누락');
 expect(csv).not.toContain('품질 개선 미국 특허');
 await page.getByRole('link',{name:'조직 전체 점검',exact:true}).click();
 await expect(page.getByLabel('조직 전체 점검 요약')).toContainText('점검 대상 2건');
 await expect(page.getByLabel('점검 관할')).toHaveValue('KR');
 await expect(page.locator('#organization-quality-rule')).toHaveValue('7');
});
