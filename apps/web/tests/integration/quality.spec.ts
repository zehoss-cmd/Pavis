import {randomUUID} from 'node:crypto';
import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('인증된 테스트 조직의 전체 건수와 현재 페이지 건수를 구분하고 누락된 권리자를 수정한다',async ({page})=>{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url!=='http://127.0.0.1:54321' || !key) throw new Error('Requires the disposable local Supabase stack');
  const client=createClient(url,key);
  const email='quality-'+randomUUID()+'@example.com';
  const password='Qa9'+randomUUID();
  const signup=await client.auth.signUp({email,password});
  if (signup.error) throw signup.error;
  const {data:org,error}=await client.rpc('create_organization',{org_name:'Quality test'});
  if (error) throw error;
  const rows=Array.from({length:251},(_,i)=>({
    organization_id:org,publication_number:i===0?'US TEST001B1':null,title:'[TEST] 검증 특허 '+i,jurisdiction:'US',rights_holder:i===0?null:'테스트 회사',
  }));
  const seeded=await client.from('patent_assets').insert(rows);
  if (seeded.error) throw seeded.error;

  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page).toHaveURL(/\/account$/, {timeout:60_000});
  await page.goto('/account/organizations/'+org+'/patents/external');
  await page.getByLabel('데이터 제공처').selectOption('google');
  await page.getByLabel('공개번호',{exact:true}).fill('US-TEST001-B1');
  await page.getByRole('link',{name:'조직에 등록된 특허 찾기'}).click();
  await expect(page.getByRole('link',{name:/검증 특허 0/}).first()).toBeVisible();
  await page.goto('/account/organizations/'+org+'/patents/quality');
  await expect(page.getByLabel('현재 페이지 점검 요약')).toContainText('점검 대상 25건');
  await page.getByRole('link',{name:'조직 전체 점검',exact:true}).click();
  await expect(page.getByLabel('조직 전체 점검 요약')).toContainText('점검 대상 251건',{timeout:30_000});
  await page.getByLabel('점검 항목',{exact:true}).selectOption('7');
  await expect(page.getByRole('heading',{name:'보완할 특허 1건'})).toBeVisible();
  await page.getByRole('link',{name:/검증 특허 0 ·/}).click();
  await expect(page.getByRole('region',{name:'특허 하이라이트'})).toBeVisible();
  await expect(page.getByRole('list',{name:'법적 절차 단계'})).toBeVisible();
  await expect(page.getByRole('complementary',{name:'대표 도면 및 활동'})).toContainText('아직 등록된 법적 이벤트가 없습니다.');
  await page.getByRole('tab',{name:'문서',exact:true}).click();
  await expect(page.getByRole('tabpanel',{name:'문서',exact:true})).toContainText('연결되어 있지 않습니다');
  await page.getByRole('tab',{name:'문서',exact:true}).press('ArrowRight');
  await expect(page.getByRole('tabpanel',{name:'패밀리'})).toContainText('연결된 특허 패밀리가 없습니다');
  await expect(page.getByRole('link',{name:'거래 게시물 관리'})).toBeVisible();
  await page.getByRole('link',{name:'정보 수정',exact:true}).click();
  await expect(page.getByRole('tab',{name:'편집'})).toHaveAttribute('aria-selected','true');
  await page.locator('input[name="rights_holder"]').fill('확인된 권리자');
  await page.locator('form').filter({has:page.locator('input[name="rights_holder"]')}).getByRole('button',{name:/저장/}).click();
  await expect(page).toHaveURL(/saved=1/);
  await page.getByRole('link',{name:'품질 점검으로 돌아가기'}).click();
  await expect(page.getByRole('heading',{name:'보완할 특허 0건'})).toBeVisible({timeout:30_000});
  await expect(page.getByLabel('조직 전체 점검 요약')).toContainText('점검 대상 251건');
});
