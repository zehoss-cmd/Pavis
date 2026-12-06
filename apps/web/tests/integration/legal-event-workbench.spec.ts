import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('legal event date window, review order and minimal CSV survive a saved edit',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='legal-workbench-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const auth=await client.auth.signUp({email,password});if(auth.error)throw auth.error;
 const org=await client.rpc('create_organization',{org_name:'법적 상태 점검 조직'});if(org.error)throw org.error;
 const id=org.data;
 const asset=await client.from('patent_assets').insert({organization_id:id,title:'법적 상태 검토 특허',jurisdiction:'KR'}).select('id').single();
 if(asset.error)throw asset.error;
 const base={organization_id:id,asset_id:asset.data.id,legal_status:'granted'};
 const inserted=await client.from('patent_legal_events').insert([
  {...base,event_date:'2025-12-31',note:'범위 이전 비공개'},
  {...base,event_date:'2026-01-01',note:'시작일 비공개',source:'출처 비공개'},
  {...base,event_date:'2026-01-15',note:'종료일 비공개',verified_date:'2026-01-16'},
  {...base,event_date:'2026-01-16',note:'범위 이후 비공개'},
 ]);
 if(inserted.error)throw inserted.error;
 await page.goto('/login');await page.getByLabel('Email address').fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();await expect(page).toHaveURL(/\/account$/);
 const path='/account/organizations/'+id+'/patents/'+asset.data.id+'/events';
 await page.goto(path);
 await page.locator('select[name=event_status]').selectOption('granted');
 await page.getByLabel('사건일 시작',{exact:true}).fill('2026-01-01');
 await page.getByLabel('사건일 종료',{exact:true}).fill('2026-01-15');
 await page.locator('select[name=event_sort]').selectOption('oldest');
 await page.getByRole('button',{name:'이력 필터 적용'}).click();
 await expect(page).toHaveURL(/event_sort=oldest/);
 const list=page.getByRole('list',{name:'법적 상태 사건 목록'});
 await expect(list.getByRole('listitem')).toHaveCount(2);
 await expect(list.getByRole('listitem').first()).toContainText('2026-01-01');
 await expect(list.getByRole('listitem').last()).toContainText('2026-01-15');
 const dl=page.waitForEvent('download');
 await page.getByRole('button',{name:'현재 페이지 이력 요약 CSV'}).click();
 const csv=await readFile((await (await dl).path())!,'utf8');
 expect(csv).toContain('"2026-01-01"');
 expect(csv).toContain('"2026-01-15"');
 expect(csv).not.toContain('비공개');
 expect(csv).not.toContain(asset.data.id);
 expect(csv).not.toContain('"2025-12-31"');
 await list.getByText('이력 수정',{exact:true}).first().click();
 await list.locator('details[open] textarea[name=note]').fill('확인 업데이트');
 await list.getByRole('button',{name:'변경 저장',exact:true}).click();
 await expect(page).toHaveURL(/updated=1.*event_from=2026-01-01.*event_to=2026-01-15.*event_sort=oldest/);
 await expect(list).toContainText('확인 업데이트');
 await page.goto(path+'?event_from=2026-01-01&event_to=2026-01-15&event_sort=oldest&page=4');
 await page.getByRole('link',{name:'검색 조건을 유지한 마지막 페이지로'}).click();
 await expect(list.getByRole('listitem')).toHaveCount(2);
 await expect(page).toHaveURL(/event_from=2026-01-01.*event_sort=oldest/);
});
