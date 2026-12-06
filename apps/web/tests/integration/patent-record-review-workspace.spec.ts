import {randomUUID} from 'node:crypto';
import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('authenticated patent review reads scoped fields and linked portfolios without changing assignments',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='patent-review-workspace-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const auth=await client.auth.signUp({email,password});if(auth.error)throw auth.error;
 const created=await client.rpc('create_organization',{org_name:'특허 레코드 검토 조직'});if(created.error)throw created.error;
 const org=created.data;
 const patent=await client.from('patent_assets').insert({organization_id:org,title:'기록 검토 테스트 특허',jurisdiction:'KR',
  application_number:'QA_194',rights_holder:'가상 권리자',verified_date:'2025-01-01',source:'가상 공개 출처'}).select('id').single();
 if(patent.error)throw patent.error;
 const portfolios=await client.from('patent_portfolios').insert(Array.from({length:13},(_,i)=>({
  organization_id:org,name:'기록 검토 연결 포트폴리오 '+(i+1),
 }))).select('id');if(portfolios.error)throw portfolios.error;
 const linked=await client.from('patent_portfolio_assets').insert(portfolios.data.map(row=>({organization_id:org,portfolio_id:row.id,asset_id:patent.data.id})));
 if(linked.error)throw linked.error;
 const unrelated=await client.from('patent_portfolios').insert({organization_id:org,name:'미연결 포트폴리오'});
 if(unrelated.error)throw unrelated.error;
 await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{
  configurable:true,value:{writeText:async()=>{throw new Error('Fixture fallback');}},
 }));
 await page.goto('/login');await page.getByLabel('Email address').fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();await expect(page).toHaveURL(/\/account$/);
 const root='/account/organizations/'+org+'/patents/'+patent.data.id;
 await page.goto(root+'?return_list=q%3Dprivate');
 const panel=page.getByRole('tabpanel',{name:'상세'});
 await expect(panel.getByRole('group',{name:'확인 근거'})).toContainText('정보 출처 기록 있음');
 await panel.getByRole('searchbox',{name:'세부 항목 검색'}).fill('QA_194');
 await expect(panel.getByText('항목 1개 표시')).toBeVisible();
 await panel.getByRole('combobox',{name:'항목 그룹'}).selectOption('participants');
 await expect(panel.getByText('조건에 맞는 세부 항목이 없습니다.')).toBeVisible();
 await page.getByRole('tab',{name:'관계'}).click();
 const relations=page.getByRole('tabpanel',{name:'관계'});
 await expect(relations).toContainText('이 특허가 포함된 포트폴리오 13개');
 await expect(relations.getByRole('list',{name:'이 특허가 포함된 포트폴리오'}).getByRole('listitem')).toHaveCount(12);
 await relations.getByRole('navigation',{name:'관련 포트폴리오 페이지'}).getByRole('link',{name:'다음'}).click();
 await expect(page).toHaveURL(/linked_portfolio_page=2/);
 await expect(relations.getByRole('list',{name:'이 특허가 포함된 포트폴리오'}).getByRole('listitem')).toHaveCount(1);
 await expect(relations.getByText('미연결 포트폴리오')).toHaveCount(0);
 await page.getByRole('button',{name:'현재 탭 링크 복사'}).click();
 await expect(page.getByRole('textbox',{name:'관계 탭 링크 직접 복사'})).toHaveValue(new RegExp(root+'#patent-relations$'));
});
