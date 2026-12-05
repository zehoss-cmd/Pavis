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

  // Exercise the new mobile entry points without a live patent provider.
  await page.goto('/account/organizations/'+org+'/patents?country=US');
  await expect(page.locator('input[name="title"]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'패밀리 생성'})).toHaveCount(0);
  const firstRow=page.getByRole('table',{name:'특허 검색 결과'}).locator('tbody tr').first();
  const openHeight=(await firstRow.boundingBox())!.height;
  await page.getByRole('checkbox',{name:'간결한 목록 보기'}).check();
  expect((await firstRow.boundingBox())!.height).toBeLessThan(openHeight);
  await page.getByRole('link',{name:'특허 등록',exact:true}).click();
  await expect(page).toHaveURL(/\/patents\/register\?return_list=/);
  const methods=page.getByRole('navigation',{name:'특허 등록 방법'});
  await expect(methods.getByRole('link',{name:'직접 입력'})).toHaveAttribute('aria-current','page');
  await methods.getByRole('link',{name:'외부 특허 조회'}).click();
  await expect(page.getByLabel('데이터 제공처')).toBeVisible();
  await expect(page.getByRole('button',{name:/예시 레코드/})).toHaveCount(0);
  await methods.getByRole('link',{name:'CSV·Excel 일괄 등록'}).click();
  await expect(page.getByLabel('CSV 또는 XLSX 파일')).toBeVisible();
  await expect(page.getByRole('button',{name:'파일 검토',exact:true})).toBeDisabled();
  await page.getByText('양식 다운로드 및 작성 방법',{exact:true}).click();
  await expect(page.getByRole('button',{name:'빈 Excel 양식 받기'})).toBeVisible();
  await methods.getByRole('link',{name:'직접 입력'}).click();
  await expect(page.getByRole('button',{name:'중복 확인'})).toBeDisabled();
  await page.getByLabel('발명의 명칭').fill('[TEST] 등록 화면 검증');
  await page.getByRole('combobox',{name:'관할 국가 코드'}).selectOption('US');
  await page.getByLabel('출원번호',{exact:true}).fill('NEW-FLOW-CHECK-01');
  await page.getByRole('button',{name:'중복 확인'}).click();
  await expect(page.getByText('이 조직에서 같은 관할과 출원번호로 등록된 특허를 찾지 못했습니다.')).toBeVisible();
  await expect(page.getByLabel('권리자')).toBeHidden();
  await page.getByText('추가 정보 입력 (선택)',{exact:true}).click();
  await expect(page.getByLabel('권리자')).toBeVisible();
  await page.getByRole('button',{name:'특허 등록',exact:true}).click();
  await expect(page).toHaveURL(/\/patents\/[0-9a-f-]+\?.*saved=1/);
  await expect(page.getByRole('heading',{name:'[TEST] 등록 화면 검증'})).toBeVisible();
  const back=page.getByRole('link',{name:'이전 특허 검색 결과로'});
  await expect(back).toHaveAttribute('href',/country=US/);

  await back.click();
  await expect(page).toHaveURL(/\/patents\?country=US/);
  await page.getByRole('link',{name:'특허 등록',exact:true}).click();
  await expect(page).toHaveURL(/\/patents\/register\?return_list=/);
  const registrationTitle=page.getByRole('textbox',{name:'발명의 명칭',exact:true});
  for (const [index,number] of ['KR 10-2026-0000123','KR 10-2026-0000124'].entries()){
    await registrationTitle.fill(`[TEST] 연속 등록 ${index+1}`);
    await page.getByRole('combobox',{name:'관할 국가 코드'}).selectOption('KR');
    await page.getByLabel('출원번호',{exact:true}).fill(number);
    await page.getByRole('button',{name:/숫자만 남기기/}).click();
    await page.getByRole('button',{name:'등록 후 계속 입력'}).click();
    await expect(page).toHaveURL(/\/patents\/register\?registered=[0-9a-f-]+&return_list=/);
    await expect(page.getByRole('link',{name:'방금 등록한 특허 보기'})).toBeVisible();
    await expect(registrationTitle).toHaveValue('');
    await expect(page.getByLabel('출원번호',{exact:true})).toHaveValue('');
  }
  await page.getByRole('link',{name:'방금 등록한 특허 보기'}).click();
  await expect(page.getByRole('heading',{name:'[TEST] 연속 등록 2'})).toBeVisible();
  const saved=await client.from('patent_assets').select('title,application_number').eq('organization_id',org).in('application_number',['1020260000123','1020260000124']);
  expect(saved.error).toBeNull();
  expect(saved.data).toHaveLength(2);

  const family=await client.from('patent_families').insert({organization_id:org,name:'[TEST] 편의 기능 패밀리'}).select('id').single();
  expect(family.error).toBeNull();
  const assigned=await client.from('patent_assets').update({family_id:family.data!.id,legal_status:'pending'})
    .eq('organization_id',org).eq('application_number','1020260000124').select('id').single();
  expect(assigned.error).toBeNull();
  await page.reload();
  await page.getByRole('link',{name:'같은 패밀리 특허 보기'}).click();
  await expect(page).toHaveURL(url=>url.searchParams.get('family')===family.data!.id);
  const results=page.getByRole('table',{name:'특허 검색 결과'});
  await expect(results.getByRole('link',{name:'[TEST] 연속 등록 2'})).toBeVisible();
  await expect(results.getByRole('link',{name:'[TEST] 연속 등록 1'})).toHaveCount(0);
  await expect(page.getByRole('combobox',{name:'특허 패밀리',exact:true})).toHaveValue(family.data!.id);
  const statuses=page.getByRole('combobox',{name:'법적 상태 빠른 필터'});
  await statuses.selectOption('granted');
  await expect(page).toHaveURL(url=>url.searchParams.get('status')==='granted' && url.searchParams.get('family')===family.data!.id);
  await expect(results).toHaveCount(0);
  await statuses.selectOption('pending');
  await expect(results.getByRole('link',{name:'[TEST] 연속 등록 2'})).toBeVisible();

});
