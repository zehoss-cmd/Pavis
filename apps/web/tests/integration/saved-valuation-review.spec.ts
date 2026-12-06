import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';

test('저장 정성·금액평가 모두 조직 내 상태와 기준일을 페이지 분할 전에 적용하고 상세 복귀를 보존한다',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='saved-review-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const signed=await client.auth.signUp({email,password});if(signed.error)throw signed.error;
 const own=await client.rpc('create_organization',{org_name:'Saved valuation QA'});
 const other=await client.rpc('create_organization',{org_name:'Other QA tenant'});
 if(own.error||other.error)throw own.error??other.error;
 const seeded=await client.from('patent_assets').insert([
  {organization_id:own.data,jurisdiction:'KR',title:'저장 평가 테스트 특허'},
  {organization_id:other.data,jurisdiction:'WO',title:'타 조직 평가 특허'},
 ]).select('id,organization_id');
 if(seeded.error)throw seeded.error;
 const asset=seeded.data.find(r=>r.organization_id===own.data)!.id,inOther=seeded.data.find(r=>r.organization_id===other.data)!.id;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);
 for(const money of [false,true]){
  const bucket=money?'royalty_dcf_assessments':'valuation_assessments';
  const date=money?'valuation_date':'assessment_date';
  const input=money?{scenario:'base',currency:'KRW',years:5,base_sales:100,contribution_rate:100,growth_rate:0,royalty_rate:5,annual_cost:0,tax_rate:10,discount_rate:12,assumptions:'테스트 가정 근거'}:
   {legal_score:3,technical_score:4,market_score:2,commercial_score:5,legal_note:'법적 근거',technical_note:'기술 테스트 근거',market_note:'시장 근거',commercial_note:'사업 근거'};
  const created=await client.from(bucket).insert([
   ...Array.from({length:26},(_,i)=>({organization_id:own.data,asset_id:asset,[date]:'2026-11-'+String(i+1).padStart(2,'0'),...input})),
   {organization_id:own.data,asset_id:asset,[date]:'2026-10-25',...input},
   {organization_id:own.data,asset_id:asset,[date]:'2026-11-28',...input},
   {organization_id:other.data,asset_id:inOther,[date]:'2026-11-01',...input},
  ]).select('id,'+date);
  if(created.error)throw created.error;
  const one=created.data.find(row=>((row as unknown)as Record<string,string>)[date]==='2026-11-28')!;
  const finalize=await client.from(bucket).update({status:'final'}).eq('organization_id',own.data).eq('id',(one as unknown as {id:string}).id);
  if(finalize.error)throw finalize.error;
  const title=money?'금액평가':'정성평가';
  const path='/account/organizations/'+own.data+'/valuations'+(money?'/dcf':'');
  await page.goto(path+'?record_status=draft&record_from=2026-11-01&record_to=2026-11-30');
  const region=page.getByRole('list',{name:title+' 검색 결과'});
  await expect(page.getByText('검색 결과 전체 26건',{exact:false})).toBeVisible();
  await expect(region.getByRole('listitem')).toHaveCount(25);
  await expect(region.getByText(money?'테스트 가정 근거':'기술 테스트 근거',{exact:false}).first()).toBeHidden();
  await page.getByRole('navigation',{name:title+' 기록 페이지'}).getByRole('link',{name:'다음',exact:true}).click();
  await expect(region.getByRole('listitem')).toHaveCount(1);
  const target=region.getByRole('listitem').first();
  const anchor=await target.getAttribute('id');
  await target.getByRole('link',{name:money?'연도별 계산 근거 보기':'정성평가 상세'}).click();
  await page.getByRole('link',{name:'이전 평가 검색 결과로'}).click();
  await expect(page).toHaveURL(url=>url.searchParams.get('page')==='2'&&url.searchParams.get('record_status')==='draft'&&url.hash==='#'+anchor);
  await expect(region.getByRole('listitem')).toHaveCount(1);
  await page.goto(path+'?record_status=final&record_from=2026-11-01&page=7');
  await expect(page).toHaveURL(url=>!url.searchParams.has('page')&&url.searchParams.get('record_status')==='final');
  await expect(page.getByText('검색 결과 전체 1건',{exact:false})).toBeVisible();
  await expect(region.getByRole('listitem')).toHaveCount(1);
 }
});
