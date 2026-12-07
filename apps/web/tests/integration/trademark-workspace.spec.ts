import {randomUUID} from 'node:crypto';
import {expect,test} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('registers, searches and edits private trademarks through the workspace on a narrow screen',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key) throw new Error('Requires disposable local Supabase');
 const api=createClient(url,key),email='trademark-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const signup=await api.auth.signUp({email,password});
 if(signup.error) throw signup.error;
 const org=await api.rpc('create_organization',{org_name:'상표 테스트 기업'});
 if(org.error) throw org.error;
 await page.setViewportSize({width:390,height:844});
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);
 await page.getByRole('link',{name:'상표 자산',exact:true}).click();
 await expect(page.getByRole('heading',{name:'상표 자산'})).toBeVisible();
 await expect(page.getByText('등록된 상표가 없습니다.')).toBeVisible();
 await page.getByRole('link',{name:'상표 등록',exact:true}).click();
 await page.getByLabel('표장명 (필수)',{exact:true}).fill('가상 테스트 상표');
 await page.getByLabel('출원번호',{exact:true}).fill('40-2026-0000042');
 await page.getByLabel('지정상품류',{exact:true}).fill('9, 35');
 await page.getByLabel('지정상품·서비스',{exact:true}).fill('가상 데이터용 소프트웨어');
 await page.getByRole('button',{name:'상표 등록',exact:true}).click();
 await expect(page).toHaveURL(/\/trademarks\/[a-f0-9-]+\?saved=1$/);
 await expect(page.getByRole('status').filter({hasText:'상표 정보를 저장했습니다.'})).toHaveText('상표 정보를 저장했습니다.');
 await expect(page.getByRole('heading',{name:'가상 테스트 상표'})).toBeVisible();
 await expect(page.getByText('가상 데이터용 소프트웨어',{exact:true})).toBeVisible();

 await page.getByRole('link',{name:'상표 목록',exact:true}).click();
 await page.getByRole('searchbox',{name:'검색',exact:true}).fill('0000042');
 await page.getByRole('combobox',{name:'관할',exact:true}).selectOption('KR');
 await page.getByRole('button',{name:'검색',exact:true}).click();
 await expect(page).toHaveURL(/q=0000042/);
 await expect(page.getByText('상표 1건',{exact:true})).toBeVisible();
 await page.getByRole('link',{name:'가상 테스트 상표'}).click();
 await page.getByRole('link',{name:'정보 수정',exact:true}).click();
 await page.getByRole('combobox',{name:'상태',exact:true}).selectOption('filed');
 await page.getByRole('button',{name:'변경 저장',exact:true}).click();
 await expect(page).toHaveURL(/q=0000042.*saved=1/);
 await expect(page.locator('[aria-current="step"]')).toHaveText('출원');
 await page.getByRole('link',{name:'상표 목록',exact:true}).click();
 await expect(page.getByRole('searchbox',{name:'검색',exact:true})).toHaveValue('0000042');
 await expect(page.getByText('상표 1건',{exact:true})).toBeVisible();
 expect(await page.locator('body').evaluate(body=>body.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
});

test('groups marks in a private family and isolates upcoming registered renewals on mobile',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key) throw new Error('Requires disposable local Supabase');
 const api=createClient(url,key),email='family-workspace-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const signup=await api.auth.signUp({email,password});
 if(signup.error) throw signup.error;
 const org=await api.rpc('create_organization',{org_name:'가상 패밀리 테스트'});
 if(org.error) throw org.error;
 await page.setViewportSize({width:390,height:844});
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);

 await page.getByRole('link',{name:'상표 자산',exact:true}).click();
 await page.getByRole('link',{name:'상표패밀리',exact:true}).click();
 await page.getByRole('link',{name:'패밀리 추가',exact:true}).click();
 await page.getByRole('textbox',{name:'패밀리명',exact:true}).fill('북극성 패밀리');
 await page.getByRole('button',{name:'패밀리 저장',exact:true}).click();
 await expect(page.getByText('패밀리를 저장했습니다.',{exact:true})).toBeVisible();
 await expect(page.getByTestId('family-record-number')).toHaveText(/^\d{18}$/);
 const familyNumber=await page.getByTestId('family-record-number').textContent();
 const family=new URL(page.url()).searchParams.get('selected');
 if(!family) throw new Error('Saved family was not selected');

 await page.getByRole('link',{name:'이 패밀리에 상표 등록',exact:true}).click();
 const picker=page.getByRole('combobox',{name:'상표패밀리',exact:true});
 await expect(picker).toHaveValue(family);
 await page.getByRole('textbox',{name:'표장명 (필수)',exact:true}).fill('북극성 한국');
 await page.getByRole('combobox',{name:'상태',exact:true}).selectOption('registered');
 const due=new Date(Date.now()+15*86_400_000).toISOString().slice(0,10);
 await page.getByLabel('갱신 예정일',{exact:true}).fill(due);
 await page.getByRole('button',{name:'상표 등록',exact:true}).click();
 await expect(page.getByRole('heading',{name:'북극성 한국',exact:true})).toBeVisible();
 await expect(page.getByTestId('asset-record-number')).toHaveText(/^\d{18}$/);
 expect(await page.getByTestId('asset-record-number').textContent()).not.toBe(familyNumber);
 await expect(page.getByRole('link',{name:'북극성 패밀리',exact:true})).toBeVisible();
 const base='/account/organizations/'+org.data+'/trademarks';
 const testData=await api.from('trademark_assets').insert([
  {organization_id:org.data,mark_name:'북극성 미등록',jurisdiction:'US',status:'filed',family_id:family,renewal_date:due},
  {organization_id:org.data,mark_name:'북극성 일본',jurisdiction:'JP',status:'registered',family_id:family},
 ]);
 if(testData.error) throw testData.error;
 await page.goto(base+'?family='+family);
 await page.getByRole('link',{name:'오늘~30일',exact:true}).click();
 await expect(page.getByRole('link',{name:'북극성 한국',exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'북극성 미등록',exact:true})).toHaveCount(0);
 await expect(page.getByRole('link',{name:'북극성 일본',exact:true})).toHaveCount(0);
 await page.getByRole('link',{name:'예정일 미입력',exact:true}).click();
 await expect(page.getByRole('link',{name:'북극성 일본',exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'북극성 한국',exact:true})).toHaveCount(0);
 expect(await page.locator('body').evaluate(body=>body.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
});

test('checks organization-scoped trademark gaps and keeps the filter while correcting a record',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key) throw new Error('Requires disposable local Supabase');
 const api=createClient(url,key),email='trademark-quality-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const signup=await api.auth.signUp({email,password});
 if(signup.error) throw signup.error;
 const org=await api.rpc('create_organization',{org_name:'가상 상표 점검 기업'});
 const other=await api.rpc('create_organization',{org_name:'가상 별도 기업'});
 if(org.error||other.error) throw org.error??other.error;
 const seed=await api.from('trademark_assets').insert([
  {organization_id:org.data,mark_name:'점검 등록 한국',jurisdiction:'KR',status:'registered',nice_classes:[]},
  {organization_id:org.data,mark_name:'점검 출원 한국',jurisdiction:'KR',status:'filed',nice_classes:[9]},
  {organization_id:org.data,mark_name:'점검 등록 미국',jurisdiction:'US',status:'registered',nice_classes:[]},
  {organization_id:other.data,mark_name:'점검 타 조직',jurisdiction:'KR',status:'registered',nice_classes:[]},
 ]);
 if(seed.error) throw seed.error;
 await page.setViewportSize({width:390,height:844});
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);
 await page.goto('/account/organizations/'+org.data+'/trademarks?q='+encodeURIComponent('점검')+'&jurisdiction=KR');
 const filters=page.getByRole('navigation',{name:'상표 정보 점검 필터'});
 await expect(filters.getByRole('link',{name:'등록일 누락 · 1건',exact:true})).toBeVisible();
 await expect(filters.getByRole('link',{name:'지정상품류 미입력 · 1건',exact:true})).toBeVisible();
 await expect(filters.getByRole('link',{name:'패밀리 미연결 · 2건',exact:true})).toBeVisible();
 await filters.getByRole('link',{name:'등록번호 누락 · 1건',exact:true}).click();
 await expect(page.getByRole('link',{name:'점검 출원 한국',exact:true})).toHaveCount(0);
 await expect(page.getByRole('link',{name:'점검 타 조직',exact:true})).toHaveCount(0);
 await page.getByRole('link',{name:'점검 등록 한국 정보 보완',exact:true}).click();
 await expect(page.getByText('점검 항목:',{exact:false})).toBeVisible();
 await page.getByLabel('등록번호',{exact:true}).fill('40-2260042');
 await page.getByRole('button',{name:'변경 저장',exact:true}).click();
 await expect(page).toHaveURL(/quality=registrationNumber.*saved=1/);
 await page.getByRole('link',{name:'상표 목록',exact:true}).click();
 await expect(page.getByRole('searchbox',{name:'검색',exact:true})).toHaveValue('점검');
 await expect(filters.getByRole('link',{name:'등록번호 누락 · 0건',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.getByText('조건에 맞는 상표가 없습니다.',{exact:true})).toBeVisible();
 expect(await page.locator('body').evaluate(body=>body.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
});
