import { randomUUID } from 'node:crypto';
import { expect,test } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

test('cross-organization filters and comparison show approved anonymous data only',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires the disposable Supabase stack');
 const createUser=async()=>{
  const email='market-ui-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
  const client=createClient(url,key);
  const signup=await client.auth.signUp({email,password});if(signup.error)throw signup.error;
  const {data:org,error}=await client.rpc('create_organization',{org_name:'Catalog Test '+randomUUID()});
  if(error)throw error;
  return {client,email,password,org};
 };
 const seller=await createUser(),buyer=await createUser();
 const items=[{category:'food',mode:'either',headline:'가상 냉장 개선 제안',publish:true},
  {category:'food',mode:'license',headline:'가상 식품 공정 제안',publish:true},
  {category:'materials',mode:'license',headline:'다른 소재 분류 제안',publish:true},
  {category:'food',mode:'license',headline:'비공개 가상 미게시 제안',publish:false}];
 const privateTitle='Hidden Internal Asset '+randomUUID();
 for(const item of items){
  const {data:asset,error}=await seller.client.from('patent_assets').insert({
   organization_id:seller.org,title:privateTitle,jurisdiction:'KR',legal_status:'granted',registration_number:'KR-'+randomUUID(),
  }).select('id').single();
  if(error)throw error;
  const draft=await seller.client.rpc('marketplace_save_draft',{p_org:seller.org,p_asset:asset.id,p_revision:0,p_category:item.category,p_mode:item.mode,
   p_headline:item.headline,p_summary:'공개 가능한 범위의 가상 적용 사례입니다.'});
  if(draft.error)throw draft.error;
  if(item.publish){
   const publish=await seller.client.rpc('marketplace_change_stage',{p_org:seller.org,p_asset:asset.id,p_revision:1,p_operation:'publish',p_confirmed:true});
   if(publish.error)throw publish.error;
  }
 }
 await page.goto('/account/marketplace');
 await expect(page).toHaveURL(/\/login/);
 await page.getByLabel('Email address').fill(buyer.email);
 await page.getByLabel('Password',{exact:true}).fill(buyer.password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);
 await page.goto('/account/marketplace');
 const form=page.getByRole('form',{name:'거래 조건'});
 await form.getByLabel('기술 분야').selectOption('food');
 await form.getByLabel('거래 형태').selectOption('license');
 await form.getByLabel('권리 상태').selectOption('granted');
 await form.getByRole('button',{name:'조건 적용'}).click();
 await expect(page).toHaveURL(/category=food&mode=license&rights=granted/);
 for(const item of items.slice(0,2))await page.getByRole('checkbox',{name:item.headline+' 비교에 추가'}).check();
 await page.getByRole('button',{name:'선택한 거래 비교'}).click();
 const comparison=page.getByRole('region',{name:'거래 제안 비교'});
 await expect(comparison.getByRole('article')).toHaveCount(2);
 for(const unavailable of [items[2].headline,items[3].headline,privateTitle,seller.org])await expect(page.getByText(unavailable,{exact:true})).toHaveCount(0);
});
