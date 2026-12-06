import {randomUUID} from 'node:crypto';
import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('portfolio list searches descriptions, reports exact current range, and keeps originating context',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key), email='portfolio-ux-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const {error:signup}=await client.auth.signUp({email,password});if(signup)throw signup;
 const {data:org,error:orgError}=await client.rpc('create_organization',{org_name:'Portfolio List QA'});if(orgError)throw orgError;
 const {data:otherOrg,error:otherOrgError}=await client.rpc('create_organization',{org_name:'Other Portfolio QA'});if(otherOrgError)throw otherOrgError;
 const names=Array.from({length:26},(_,i)=>'포트폴리오 '+String(i+1).padStart(2,'0'));
 const {error:seed}=await client.from('patent_portfolios').insert([
  ...names.map(name=>({organization_id:org,name,description:'검증 100% 적용'})),
  {organization_id:org,name:'비교용',description:'검증 100X 적용'},
  {organization_id:otherOrg,name:'다른 조직 전용',description:'검증 100% 적용'},
 ]);if(seed)throw seed;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);
 const path='/account/organizations/'+org+'/portfolios';
 await page.goto(path);
 await page.getByRole('combobox',{name:'검색 기준'}).selectOption('description');
 await page.getByRole('searchbox',{name:'포트폴리오 검색'}).fill('100%');
 await page.getByRole('combobox',{name:'포트폴리오 정렬'}).selectOption('name');
 await page.getByRole('button',{name:'검색',exact:true}).click();
 await expect(page.getByRole('heading',{name:/검색 결과 전체 26개/})).toContainText('1–25번째 표시');
 await expect(page.getByRole('link',{name:/비교용|다른 조직 전용/})).toHaveCount(0);
 const navigation=page.getByRole('navigation',{name:'포트폴리오 목록 페이지'});
 await navigation.getByRole('link',{name:'다음',exact:true}).click();
 await expect(page.getByRole('heading',{name:/검색 결과 전체 26개/})).toContainText('26–26번째 표시');
 await page.getByRole('link',{name:/포트폴리오 26/}).click();
 await expect(page.getByRole('heading',{name:names[25],exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'포트폴리오 목록 결과로'})).toHaveAttribute('href',/field=description&sort=name&page=2&anchor=[a-f0-9-]+#asset-list-results/);
 await page.getByRole('textbox',{name:'이름',exact:true}).fill('포트폴리오 27');
 await page.getByRole('button',{name:'변경 저장'}).click();
 await expect(page.getByRole('heading',{name:'포트폴리오 27',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'포트폴리오 목록 결과로'}).click();
 await expect(page.getByRole('combobox',{name:'포트폴리오 정렬'})).toHaveValue('name');
 await expect(page.getByRole('link',{name:/포트폴리오 27/})).toBeVisible();
 await page.goto(path+'?field=description&q=100%25&sort=name&page=999');
 await expect(page.getByRole('link',{name:'2페이지로 돌아가기'})).toBeVisible();
});
