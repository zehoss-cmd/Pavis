import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {test,expect} from '@playwright/test';

test('organization product list filters inclusive launch bounds and preserves table mode after detail',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='product-workspace-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const signup=await client.auth.signUp({email,password});if(signup.error)throw signup.error;
 const made=await client.rpc('create_organization',{org_name:'Product Workspace QA'});if(made.error)throw made.error;
 const other=await client.rpc('create_organization',{org_name:'Other Workspace QA'});if(other.error)throw other.error;
 const org=made.data;
 const seed=await client.from('product_assets').insert([
  {organization_id:org,name:'예시 제품 시작',launch_year:2020,revenue_year:2025,revenue_amount:0,revenue_currency:'KRW'},
  {organization_id:org,name:'예시 제품 종료',launch_year:2024,revenue_year:2024,revenue_amount:100,revenue_currency:'USD'},
  {organization_id:org,name:'연도 제외 제품',launch_year:2019},
  {organization_id:other.data,name:'조직 제외 제품',launch_year:2022},
 ]);if(seed.error)throw seed.error;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();await expect(page).toHaveURL(/\/account$/);
 const path='/account/organizations/'+org+'/products';
 await page.goto(path);
 await page.getByLabel('출시 시작연도').fill('2020');await page.getByLabel('출시 종료연도').fill('2024');
 await page.getByRole('button',{name:'검색',exact:true}).click();
 await expect(page.getByRole('heading',{name:/검색 결과 전체 2개/})).toBeVisible();
 await expect(page.getByRole('link',{name:/연도 제외 제품|조직 제외 제품/})).toHaveCount(0);
 await page.getByRole('link',{name:'간단 표',exact:true}).click();
 const table=page.getByRole('table',{name:'제품 목록 표',exact:true});
 await expect(table).toBeVisible();
 await table.getByRole('link',{name:'예시 제품 시작',exact:true}).click();
 await page.getByRole('link',{name:'제품 목록 결과로'}).click();
 await expect(table).toBeVisible();
 await expect(page.getByLabel('출시 시작연도')).toHaveValue('2020');
 await expect(page.getByLabel('출시 종료연도')).toHaveValue('2024');
 await page.getByLabel('출시 시작연도').fill('2025');
 await page.getByRole('button',{name:'검색',exact:true}).click();
 await expect(page.getByRole('alert').filter({hasText:'출시 시작연도는 종료연도보다 같거나 빨라야 합니다.'})).toBeVisible();
 await expect(table).toHaveCount(0);
 await page.goto(path+'?launch_year=2024&view=table');
 await expect(page.getByLabel('출시 시작연도')).toHaveValue('2024');
 await expect(page.getByLabel('출시 종료연도')).toHaveValue('2024');
 await expect(table.getByRole('link',{name:'예시 제품 종료',exact:true})).toBeVisible();
 await expect(table.getByRole('link',{name:'예시 제품 시작',exact:true})).toHaveCount(0);
});
