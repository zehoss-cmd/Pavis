import {randomUUID} from 'node:crypto';
import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';
test('recycle workbench filters records, lets users cancel, and links to a successful scoped restore',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='recovery-workbench-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const auth=await client.auth.signUp({email,password});if(auth.error)throw auth.error;
 const orgResult=await client.rpc('create_organization',{org_name:'휴지통 워크벤치 테스트'});if(orgResult.error)throw orgResult.error;
 const id=orgResult.data;
 const [product,patent]=await Promise.all([
  client.from('product_assets').insert({organization_id:id,name:'복구 대상 제품'}).select('id').single(),
  client.from('patent_assets').insert({organization_id:id,title:'복구 대상 특허',jurisdiction:'KR'}).select('id').single(),
 ]);
 if(product.error||patent.error)throw product.error??patent.error;
 const [p1,p2]=await Promise.all([
  client.from('product_assets').delete().eq('id',product.data.id),
  client.from('patent_assets').delete().eq('id',patent.data.id),
 ]);
 if(p1.error||p2.error)throw p1.error??p2.error;
 await page.goto('/login');await page.getByLabel('Email address').fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();await expect(page).toHaveURL(/\/account$/);
 const path='/account/organizations/'+id+'/recycle-bin';
 await page.goto(path);
 const filters=page.getByRole('form',{name:'휴지통 검색 조건'});
 await filters.locator('select[name=kind]').selectOption('product');
 await filters.getByRole('searchbox',{name:'이름 검색'}).fill('복구 대상');
 await filters.locator('select[name=sort]').selectOption('expiring');
 await filters.getByRole('button',{name:'조건 적용'}).click();
 await expect(page).toHaveURL(/kind=product/);
 const list=page.getByRole('list',{name:'복구 가능 레코드'});
 await expect(list.getByRole('listitem')).toHaveCount(1);
 await expect(list).toContainText('복구 대상 제품');
 await expect(list).toContainText('남음');
 const restore=list.getByRole('button',{name:'복구',exact:true});
 await restore.click();
 const dialog=page.getByRole('dialog',{name:'복구 확인'});
 await expect(dialog).toContainText('복구 대상 제품');
 await dialog.getByRole('button',{name:'취소'}).click();
 await expect(dialog).toBeHidden();
 await expect(list).toContainText('복구 대상 제품');
 await restore.click();
 await dialog.getByRole('button',{name:'복구',exact:true}).click();
 await expect(page).toHaveURL(/restored=1/);
 await expect(page).toHaveURL(/sort=expiring/);
 await expect(filters.locator('select[name=kind]')).toHaveValue('product');
 await expect(page.getByRole('link',{name:'관련 감사 기록 보기'})).toHaveAttribute('href',new RegExp('operation=patent.product.restored'));
 const popup=page.waitForEvent('popup');
 await page.getByRole('link',{name:'복구한 레코드 보기'}).click();
 const restored=await popup;
 await expect(restored.getByRole('heading',{name:'복구 대상 제품',exact:true})).toBeVisible();
 await restored.close();
 await expect(page).toHaveURL(/sort=expiring/);
});

test('review orders parent first and a new duplicate forces reconfirmation without mutating',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='recovery-review-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const auth=await client.auth.signUp({email,password});if(auth.error)throw auth.error;
 const org=await client.rpc('create_organization',{org_name:'휴지통 검토 테스트'});if(org.error)throw org.error;
 const id=org.data;
 const family=await client.from('patent_families').insert({organization_id:id,name:'선행 패밀리'}).select('id').single();
 if(family.error)throw family.error;
 const asset=await client.from('patent_assets').insert({organization_id:id,title:'후행 특허',jurisdiction:'KR',family_id:family.data.id}).select('id').single();
 const candidate=await client.from('patent_assets').insert({organization_id:id,title:'검토 후 충돌 특허',jurisdiction:'KR',application_number:'QA-111'}).select('id').single();
 if(asset.error||candidate.error)throw asset.error??candidate.error;
 const removed=await client.from('patent_assets').delete().in('id',[asset.data!.id,candidate.data!.id]);
 if(removed.error)throw removed.error;
 const removedFamily=await client.from('patent_families').delete().eq('id',family.data.id);if(removedFamily.error)throw removedFamily.error;
 await page.goto('/login');await page.getByLabel('Email address').fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();await expect(page).toHaveURL(/\/account$/);
 await page.goto('/account/organizations/'+id+'/recycle-bin');
 await expect(page.getByRole('navigation',{name:'복구 기한 빠른 필터'})).toContainText('조직 전체 3일 이내 만료 0건');
 const selection=page.getByRole('list',{name:'복구 가능 레코드'});
 await selection.getByRole('checkbox',{name:'후행 특허 복구 선택'}).check();
 await selection.getByRole('checkbox',{name:'검토 후 충돌 특허 복구 선택'}).check();
 await page.getByRole('button',{name:'선택 항목 점검'}).click();
 const plan=page.getByRole('region',{name:'복구 전 점검'});
 await expect(plan.getByRole('list',{name:'복구 제외 목록'})).toContainText('필요한 상위 특허 또는 패밀리');
 await plan.getByRole('link',{name:'상위 레코드도 점검'}).click();
 const ordered=plan.getByRole('list',{name:'복구 실행 순서'}).getByRole('listitem');
 await expect(ordered).toHaveCount(3);
 const names=await ordered.allTextContents();
 expect(names.findIndex(name=>name.includes('선행 패밀리'))).toBeLessThan(names.findIndex(name=>name.includes('후행 특허')));
 const collision=await client.from('patent_assets').insert({organization_id:id,title:'실제 활성 충돌',jurisdiction:'KR',application_number:'qa -111'});
 if(collision.error)throw collision.error;
 async function confirm() {
  await plan.getByRole('button',{name:'검토한 항목 복구',exact:true}).click();
  await plan.getByRole('dialog',{name:'검토한 항목 복구 확인'}).getByRole('button',{name:'검토한 항목 복구',exact:true}).click();
 }
 await confirm();
 await expect(page).toHaveURL(/error=reconfirm/);
 await expect(plan.getByRole('list',{name:'복구 제외 목록'})).toContainText('출원번호가');
 const notYet=await client.from('patent_families').select('id').eq('id',family.data.id).maybeSingle();
 expect(notYet.data).toBeNull();
 await confirm();
 await expect(page).toHaveURL(/batch=1/);
 await expect(page.getByRole('status').filter({hasText:'복구 2건'})).toContainText('점검에서 제외 1건');
 const recovered=await client.from('patent_assets').select('id').eq('id',asset.data!.id).maybeSingle();
 expect(recovered.data?.id).toBe(asset.data!.id);
});
