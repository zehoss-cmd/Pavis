import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {test,expect} from '@playwright/test';

test('portfolio detail normalizes candidate filing number and never detaches until confirmed',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='portfolio-detail-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const signup=await client.auth.signUp({email,password});if(signup.error)throw signup.error;
 const created=await client.rpc('create_organization',{org_name:'Portfolio Detail QA'});if(created.error)throw created.error;
 const org=created.data;
 const portfolio=await client.from('patent_portfolios').insert({organization_id:org,name:'정밀 연결 검증'}).select('id').single();if(portfolio.error)throw portfolio.error;
 const inserted=await client.from('patent_assets').insert([
  ...Array.from({length:25},(_,i)=>({organization_id:org,title:'사전 연결 '+String(i+1),jurisdiction:'KR',application_number:null})),
  {organization_id:org,title:'번호로만 찾는 후보',jurisdiction:'KR',application_number:'10-2026-0000042'},
 ]).select('id,title');if(inserted.error)throw inserted.error;
 const target=inserted.data.find(row=>row.title==='번호로만 찾는 후보')!;
 const attached=await client.from('patent_portfolio_assets').insert(inserted.data.filter(row=>row.id!==target.id).map(row=>({organization_id:org,portfolio_id:portfolio.data.id,asset_id:row.id})));
 if(attached.error)throw attached.error;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();await expect(page).toHaveURL(/\/account$/);
 const path='/account/organizations/'+org+'/portfolios/'+portfolio.data.id;
 await page.goto(path);
 await expect(page.getByLabel('연결된 특허 집계')).toContainText('총 25건');
 const search=page.getByRole('form',{name:'연결할 특허 검색 조건'});
 await search.getByLabel('검색 기준').selectOption('application_number');
 await search.getByRole('searchbox').fill('1020260000042');
 await search.getByRole('button',{name:'특허 검색'}).click();
 await expect(page).toHaveURL(url=>url.searchParams.get('asset_field')==='application_number'&&url.searchParams.get('asset_query')==='1020260000042');
 const candidates=page.getByRole('combobox',{name:'연결할 특허',exact:true});
 await expect(candidates.locator('option[value="'+target.id+'"]')).toHaveText(/번호로만 찾는 후보/);
 await candidates.selectOption(target.id);
 await page.getByRole('button',{name:'특허 연결',exact:true}).click();
 await expect(page.getByLabel('연결된 특허 집계')).toContainText('총 26건');
 await expect(search.getByLabel('검색 기준')).toHaveValue('application_number');
 const nav=page.getByRole('navigation',{name:'연결된 특허 페이지'});
 await nav.getByRole('link',{name:'다음',exact:true}).click();
 await expect(page.getByLabel('연결된 특허 집계')).toContainText('26–26번째');
 await page.getByRole('button',{name:'연결 해제',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'연결 해제 확인'});
 await dialog.getByRole('button',{name:'취소'}).click();
 await expect(dialog).toBeHidden();
 await expect(page.getByLabel('연결된 특허 집계')).toContainText('총 26건');
 await page.getByRole('button',{name:'연결 해제',exact:true}).click();
 await dialog.getByRole('button',{name:'연결 해제',exact:true}).click();
 await expect(page.getByRole('link',{name:'1페이지로 돌아가기'})).toBeVisible();
 const preserved=await client.from('patent_assets').select('id',{count:'exact',head:true}).eq('organization_id',org);
 expect(preserved.count).toBe(26);
});
