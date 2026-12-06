import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';

test('패밀리 목록은 조직별 정확한 검색 건수와 수정순을 보여주고 삭제로 비어 버린 페이지를 복구한다',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='family-list-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const user=await client.auth.signUp({email,password});if(user.error)throw user.error;
 const first=await client.rpc('create_organization',{org_name:'Family list QA'});
 const second=await client.rpc('create_organization',{org_name:'Other family list QA'});
 if(first.error||second.error)throw first.error??second.error;
 const org=first.data,other=second.data;
 const seeded=await client.from('patent_families').insert([
  ...Array.from({length:26},(_,i)=>({organization_id:org,name:'검증 패밀리 '+String(i+1).padStart(2,'0')})),
  {organization_id:other,name:'검증 패밀리 타조직'},
  {organization_id:org,name:'일치하지 않는 패밀리'},
 ]).select('id,name');
 if(seeded.error)throw seeded.error;
 const latest=seeded.data.find(row=>row.name==='검증 패밀리 01');
 const update=await client.from('patent_families').update({name:'검증 패밀리 01 수정'}).eq('organization_id',org).eq('id',latest!.id);
 if(update.error)throw update.error;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);
 const path='/account/organizations/'+org+'/patents/families';
 await page.goto(path+'?'+new URLSearchParams({q:'검증 패밀리',sort:'updated'}));
 await expect(page.getByRole('heading',{name:/검색 결과 전체 26개/})).toBeVisible();
 const rows=page.getByRole('list',{name:'패밀리 검색 결과'});
 await expect(rows.getByRole('link').first()).toHaveAccessibleName(/검증 패밀리 01 수정/);
 await expect(rows.getByRole('link',{name:/타조직/})).toHaveCount(0);
 await rows.getByRole('listitem').first().locator('summary').click();
 await rows.getByRole('textbox',{name:'패밀리 이름'}).fill('검증 패밀리 01 두 번째 수정');
 await rows.getByRole('button',{name:'이름 수정'}).click();
 await expect(page).toHaveURL(url=>url.searchParams.get('sort')==='updated'&&url.searchParams.get('updated')==='1');
 await expect(rows.getByRole('link').first()).toHaveAccessibleName(/두 번째 수정/);
 await page.getByRole('navigation',{name:'패밀리 목록 페이지'}).getByRole('link',{name:'다음',exact:true}).click();
 await expect(rows.getByRole('listitem')).toHaveCount(1);
 await rows.locator('summary').click();
 await rows.getByRole('button',{name:'패밀리 삭제',exact:true}).click();
 await page.getByRole('dialog',{name:'패밀리 삭제 확인'}).getByRole('button',{name:'패밀리 삭제',exact:true}).click();
 await expect(page).toHaveURL(url=>!url.searchParams.has('page')&&url.searchParams.get('deleted')==='1'&&url.searchParams.get('sort')==='updated');
 await expect(page.getByRole('heading',{name:/검색 결과 전체 25개/})).toBeVisible();
});
