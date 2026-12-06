import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {test,expect} from '@playwright/test';

test('product list previews launch years, reauthorizes cross-page comparison and sorts from table headers',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='product-advanced-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const signup=await client.auth.signUp({email,password});if(signup.error)throw signup.error;
 const made=await client.rpc('create_organization',{org_name:'Product Advanced QA'});if(made.error)throw made.error;
 const other=await client.rpc('create_organization',{org_name:'Another Product Advanced QA'});if(other.error)throw other.error;
 const org=made.data;
 const current=Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',year:'numeric'}).format(new Date()));
 const seed=await client.from('product_assets').insert([
  ...Array.from({length:26},(_,index)=>({
   organization_id:org,name:'검증 '+String(index+1).padStart(2,'0'),launch_year:index===25?null:current,
   revenue_year:current-1,revenue_amount:index,revenue_currency:'KRW',
  })),
  {organization_id:other.data,name:'검증 비공개 조직',launch_year:current,revenue_year:current-1,revenue_amount:999,revenue_currency:'KRW'},
 ]).select('id,name');if(seed.error)throw seed.error;
 const foreign=seed.data.find(row=>row.name==='검증 비공개 조직')!;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();await expect(page).toHaveURL(/\/account$/);
 const path='/account/organizations/'+org+'/products';
 await page.goto(path);
 await page.getByRole('link',{name:'최근 3년',exact:true}).click();
 await expect(page.getByLabel('출시 시작연도')).toHaveValue(String(current-2));
 await expect(page.getByRole('heading',{name:/검색 결과 전체 25개/})).toBeVisible();
 await page.getByRole('link',{name:'최근 5년',exact:true}).click();
 await expect(page.getByLabel('출시 시작연도')).toHaveValue(String(current-4));
 await page.getByRole('link',{name:'연도별 건수 미리보기',exact:true}).click();
 const preview=page.getByRole('region',{name:'출시연도별 제품 수'});
 await expect(preview.getByRole('link',{name:current+'년 · 25개'})).toBeVisible();
 await expect(preview.getByRole('link',{name:'미입력 · 1개'})).toBeVisible();
 await preview.getByRole('link',{name:'미입력 · 1개'}).click();
 await expect(page.getByRole('heading',{name:/검색 결과 전체 1개/})).toBeVisible();
 await expect(page.getByRole('checkbox',{name:'검증 26 비교 선택'})).toBeVisible();
 await page.goto(path+'?sort=name&view=table');
 const table=page.getByRole('table',{name:'제품 목록 표',exact:true});
 await expect(table.getByRole('columnheader',{name:'제품명 정렬'})).toHaveAttribute('aria-sort','ascending');
 await table.getByRole('link',{name:'제품명 정렬'}).click();
 await expect(table.getByRole('columnheader',{name:'제품명 정렬'})).toHaveAttribute('aria-sort','descending');
 await expect(table.getByRole('rowheader').first()).toContainText('검증 26');
 await page.getByRole('checkbox',{name:'검증 26 비교 선택'}).check();
 await page.getByRole('navigation',{name:'제품 목록 페이지'}).getByRole('link',{name:'다음',exact:true}).click();
 await page.getByRole('checkbox',{name:'검증 01 비교 선택'}).check();
 await page.getByRole('button',{name:'비교 보기',exact:true}).click();
 const compare=page.getByRole('table',{name:'선택한 제품 비교표'});
 await expect(compare.getByRole('link',{name:'검증 26',exact:true})).toBeVisible();
 await expect(compare.getByRole('link',{name:'검증 01',exact:true})).toBeVisible();
 await expect(compare.getByText('누락 1개')).toBeVisible();
 const identity=(await client.auth.getUser()).data.user!.id;
 await page.evaluate(({identity,org,id})=>{
  const key='pavis:products:compare:v1:'+identity+':'+org;
  const ids=JSON.parse(sessionStorage.getItem(key)??'[]') as string[];
  sessionStorage.setItem(key,JSON.stringify([...ids,id]));
  window.dispatchEvent(new Event('pavis:product-list-browser-state'));
 },{identity,org,id:foreign.id});
 await expect(page.getByRole('button',{name:'볼 수 없는 선택 제거'})).toBeVisible();
 await expect(compare.getByText('검증 비공개 조직')).toHaveCount(0);
});
