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
 await page.getByRole('link',{name:'복구한 레코드 보기'}).click();
 await expect(page.getByRole('heading',{name:'복구 대상 제품',exact:true})).toBeVisible();
});
