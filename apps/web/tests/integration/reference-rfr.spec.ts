import {randomUUID} from 'node:crypto';
import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('the installed review calculator is not public and does not create a saved valuation',async ({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires the disposable local Supabase stack');
 const client=createClient(url,key),email='rfr-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const signup=await client.auth.signUp({email,password});if(signup.error)throw signup.error;
 const {data:org,error}=await client.rpc('create_organization',{org_name:'RFR reference test'});if(error)throw error;
 const list='/account/organizations/'+org+'/valuations/dcf';
 await page.goto(list+'/reference');
 await expect(page).toHaveURL(/\/login(?:\?|$)/);
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/,{timeout:60_000});
 await page.goto(list);
 await page.getByRole('link',{name:'특허 로열티공제법 검토'}).click();
 await expect(page).toHaveURL(/\/valuations\/dcf\/reference$/);
 await page.getByRole('button',{name:'가상 예시 불러오기'}).click();
 await page.getByRole('button',{name:'검토 금액 계산'}).click();
 await expect(page.getByRole('region',{name:'추정 현재가치'})).toBeVisible();
 const result=await client.from('royalty_dcf_assessments').select('id',{count:'exact',head:true}).eq('organization_id',org);
 expect(result.error).toBeNull();
 expect(result.count).toBe(0);
});
