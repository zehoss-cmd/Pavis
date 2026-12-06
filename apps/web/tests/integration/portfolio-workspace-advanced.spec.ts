import {randomUUID} from 'node:crypto';
import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('portfolio UX keeps search, focus, private browser preferences, and linked-record origin',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='portfolio-advanced-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 if((await client.auth.signUp({email,password})).error)throw new Error('Auth fixture failed');
 const {data:org,error:orgError}=await client.rpc('create_organization',{org_name:'Portfolio Advanced QA'});if(orgError)throw orgError;
 const {data:other,error:otherError}=await client.rpc('create_organization',{org_name:'Other Portfolio Advanced QA'});if(otherError)throw otherError;
 const {data:portfolios,error:portfolioError}=await client.from('patent_portfolios').insert([
  {organization_id:org,name:'고유 100% 제목',description:'내부 설명'},
  {organization_id:org,name:'설명 결과',description:'고유 100% 설명'},
  ...Array.from({length:9},(_,i)=>({organization_id:org,name:'A '+String(i),description:'고유 100% 설명'})),
  {organization_id:org,name:'포함되지 않음 100X',description:'일치하지 않음'},
 ]).select('id,name');if(portfolioError)throw portfolioError;
 const selected=portfolios.find(item=>item.name==='고유 100% 제목')!;
 const {data:patent,error:patentError}=await client.from('patent_assets').insert({organization_id:org,title:'연결 특허 제목',jurisdiction:'KR'}).select('id').single();if(patentError)throw patentError;
 const assigned=await client.from('patent_portfolio_assets').insert({organization_id:org,portfolio_id:selected.id,asset_id:patent.id});if(assigned.error)throw assigned.error;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();await expect(page).toHaveURL(/\/account$/);
 const path='/account/organizations/'+org+'/portfolios';
 await page.goto(path);
 await page.getByRole('searchbox',{name:'포트폴리오 검색'}).fill('100%');
 await page.getByRole('combobox',{name:'포트폴리오 정렬'}).selectOption('linked');
 await page.getByRole('combobox',{name:'페이지당 결과'}).selectOption('10');
 await page.getByRole('button',{name:'검색',exact:true}).click();
 const results=page.getByRole('heading',{name:/검색 결과 전체 11개/});
 await expect(results).toContainText('1–10번째');
 await expect(results).toBeFocused();
 const selectedLink=page.getByRole('link',{name:/고유 100% 제목/});
 await expect(selectedLink).toContainText('연결 특허 1건');
 await expect(selectedLink.locator('mark')).toHaveText('100%');
 await expect(page.getByText('포함되지 않음 100X')).toHaveCount(0);
 await page.getByRole('button',{name:'현재 정렬을 기본값으로 저장'}).click();
 await expect(page.getByText(/기본: 연결 특허 많은 순/)).toBeVisible();
 await page.getByText('최근 검색 (1개)',{exact:true}).click();
 await expect(page.getByRole('link',{name:'100% · 이름 및 설명'})).toBeVisible();
 await selectedLink.click();
 await page.getByRole('link',{name:/연결 특허 제목/}).click();
 await page.getByRole('link',{name:'포트폴리오의 연결된 특허로'}).click();
 await expect(page).toHaveURL(/#linked-portfolio-patents$/);
 await page.getByRole('textbox',{name:'이름',exact:true}).fill('검색을 벗어나는 제목');
 await expect(page.getByText('저장하지 않은 변경사항이 있습니다.',{exact:true})).toBeVisible();
 page.once('dialog',dialog=>dialog.dismiss());
 await page.getByRole('link',{name:'포트폴리오 목록 결과로'}).click();
 await expect(page.getByRole('heading',{name:selected.name,exact:true})).toBeVisible();
 await page.getByRole('button',{name:'변경 저장'}).click();
 await expect(page.getByRole('heading',{name:'검색을 벗어나는 제목',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'포트폴리오 목록 결과로'}).click();
 await expect(page.getByText(/더 이상 일치하지 않습니다/)).toBeVisible();
 await page.goto(path);await expect(page.getByRole('combobox',{name:'포트폴리오 정렬'})).toHaveValue('linked');
 await page.goto('/account/organizations/'+other+'/portfolios');
 await expect(page.getByRole('combobox',{name:'포트폴리오 정렬'})).toHaveValue('newest');
 await expect(page.getByText(/최근 검색 \(/)).toHaveCount(0);
});
