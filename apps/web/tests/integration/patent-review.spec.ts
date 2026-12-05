import {randomUUID} from 'node:crypto';
import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('patent filing dates and missing-field searches agree with CSV export',async ({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key) throw new Error('Requires the disposable local Supabase stack');
 const client=createClient(url,key);
 const email='patent-review-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const signup=await client.auth.signUp({email,password});if(signup.error)throw signup.error;
 const {data:org,error}=await client.rpc('create_organization',{org_name:'Patent review test'});if(error)throw error;
 const rows=[
  {title:'[REVIEW] At Start',filing_date:'2025-01-01',registration_number:null,jurisdiction:'KR'},
  {title:'[REVIEW] At End',filing_date:'2025-12-31',registration_number:null,jurisdiction:'KR'},
  {title:'[REVIEW] Registered',filing_date:'2025-06-01',registration_number:'REVIEW-R-1',jurisdiction:'KR'},
  {title:'[REVIEW] Outside',filing_date:'2024-12-31',registration_number:null,jurisdiction:'KR'},
  {title:'[REVIEW] Undated',filing_date:null,registration_number:null,jurisdiction:'KR'},
  {title:'[REVIEW] Other Country',filing_date:'2025-05-01',registration_number:null,jurisdiction:'US'},
 ];
 const seeded=await client.from('patent_assets').insert(rows.map(row=>({...row,organization_id:org})));
 if(seeded.error)throw seeded.error;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/,{timeout:60_000});
 const list='/account/organizations/'+org+'/patents';
 await page.goto(list+'?country=KR&sort=filing_oldest');
 const table=page.getByRole('table',{name:'특허 검색 결과'});
 const links=table.getByRole('link');
 await expect(links).toHaveText(['[REVIEW] Outside','[REVIEW] At Start','[REVIEW] Registered','[REVIEW] At End','[REVIEW] Undated']);
 await page.getByText('상세 조건 · 출원일 및 미입력 항목',{exact:true}).click();
 await page.getByLabel('출원일 시작').fill('2025-01-01');
 await page.getByLabel('출원일 종료').fill('2025-12-31');
 await page.getByRole('combobox',{name:'미입력 항목'}).selectOption('registration_number');
 await page.getByRole('combobox',{name:'정렬',exact:true}).selectOption('filing_newest');
 await page.getByRole('button',{name:'검색',exact:true}).click();
 await expect(links).toHaveText(['[REVIEW] At End','[REVIEW] At Start']);
 await page.getByRole('checkbox',{name:'서지 항목 더 보기'}).check();
 await expect(table.getByText(/2025-12-31/)).toBeVisible();
 const query=new URL(page.url()).search;
 const csv=await page.request.get(list+'/export'+query);
 expect(csv.ok()).toBeTruthy();
 const content=await csv.text();
 expect(content).toContain('[REVIEW] At End');
 expect(content).toContain('[REVIEW] At Start');
 expect(content.indexOf('[REVIEW] At End')).toBeLessThan(content.indexOf('[REVIEW] At Start'));
 expect(content).not.toMatch(/Registered|Outside|Undated|Other Country/);
 await page.getByRole('link',{name:'출원일 범위 해제'}).click();
 await expect(links).toHaveText(['[REVIEW] At End','[REVIEW] At Start','[REVIEW] Outside','[REVIEW] Undated']);
});
