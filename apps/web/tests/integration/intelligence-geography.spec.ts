import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';
import {randomUUID} from 'node:crypto';

test('조직 지도 URL은 다른 조직이나 다른 패밀리의 관할 수를 보여주지 않는다',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 await page.route('https://tiles.openfreemap.org/**',route=>route.abort());
 const client=createClient(url,key),email='geo-select-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const signed=await client.auth.signUp({email,password});if(signed.error)throw signed.error;
 const own=await client.rpc('create_organization',{org_name:'Geography QA'});
 const other=await client.rpc('create_organization',{org_name:'Other geography QA'});
 if(own.error||other.error)throw own.error??other.error;
 const family=await client.from('patent_families').insert({organization_id:own.data,name:'관할 QA 패밀리'}).select('id').single();
 if(family.error)throw family.error;
 const seed=await client.from('patent_assets').insert([
  {organization_id:own.data,family_id:family.data.id,jurisdiction:'KR',title:'QA KR'},
  {organization_id:own.data,jurisdiction:'WO',title:'QA WO'},
  {organization_id:other.data,jurisdiction:'US',title:'Other US'},
 ]);
 if(seed.error)throw seed.error;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);
 const path='/account/organizations/'+own.data+'/intelligence';
 await page.goto(path+'?family='+family.data.id+'&country=WO');
 const list=page.getByRole('region',{name:'국가·관할 목록'});
 await expect(page.getByRole('heading',{name:'국가를 선택하세요'})).toBeVisible();
 await expect(list.getByRole('listitem')).toHaveCount(1);
 await list.getByRole('button',{name:/대한민국/}).click();
 await expect(page.getByRole('link',{name:'해당 특허 목록 보기'})).toHaveAttribute('href',new RegExp('country=KR&family='+family.data.id));
 await page.goto(path+'?country=US');
 await expect(page.getByRole('heading',{name:'국가를 선택하세요'})).toBeVisible();
 await expect(list.getByRole('listitem')).toHaveCount(2);
 await expect(list.getByText('미국',{exact:false})).toHaveCount(0);
});
