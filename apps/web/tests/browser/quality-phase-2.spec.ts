import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const id=(n:number)=>'b1000000-0000-4000-8000-'+String(n).padStart(12,'0');
const org='e1000000-0000-4000-8000-000000000001';
test('관할 조합, 우선 작업, 범위별 CSV, 호환 스냅샷과 다음 특허를 한 흐름에서 확인한다',async({page})=>{
 const started='2026-12-06T10:00:00.000Z',today='2026-12-06';
 const seen:string[]=[];
 const all=Array.from({length:28},(_,i)=>({id:id(i+1),title:i===0?null:'검증 특허 '+(i+1),jurisdiction:i===27?'US':i%2===0?'KR':'WO',number:null,rules:i===0?[1,7]:[7]}));
 await page.route('**/test-quality-phase-2/quality/batch*',route=>{
  const q=new URL(route.request().url()).searchParams,country=q.get('country')??'';
  seen.push(country);
  if(q.has('after'))return route.fulfill({json:{started,today,scanned:0,findings:[],next:null}});
  const findings=country?all.filter(x=>country.split(',').includes(x.jurisdiction)):all;
  const jurisdictionCounts:Record<string,[number,number]>={};
  for(const finding of findings){const old=jurisdictionCounts[finding.jurisdiction]?.[0]??0;jurisdictionCounts[finding.jurisdiction]=[old+1,old+1];}
  return route.fulfill({json:{started,today,scanned:findings.length,findings,jurisdictionCounts,next:findings.at(-1)!.id}});
 });
 await page.goto('/quality-phase-2?scope=organization');
 await expect(page.getByLabel('조직 전체 점검 요약')).toContainText('점검 대상 28건');
 await page.getByLabel('점검 관할').selectOption('KR');
 await page.getByText('관할 여러 개 선택',{exact:false}).click();
 await page.getByLabel('추가할 관할').selectOption('WO');
 await page.getByRole('button',{name:'관할 추가'}).click();
 await page.getByRole('button',{name:'현재 조합 저장'}).click();
 await expect(page.getByText('관할 조합을 저장했습니다.')).toBeVisible();
 await page.getByRole('button',{name:'관할 적용'}).click();
 await expect(page.getByLabel('조직 전체 점검 요약')).toContainText('점검 대상 27건');
 expect(seen).toContain('KR,WO');
 await page.getByText('관할별 점검 수',{exact:true}).click();
 await expect(page.getByLabel('관할별 점검 수')).toContainText('PCT (WO) · 점검 13건');
 await expect(page.getByLabel('관할별 점검 수')).not.toContainText('US');
 await page.getByLabel('특허별 정렬').selectOption('priority');
 await expect(page.locator('.asset-list > li').first()).toContainText('필수 입력 누락');
 await page.getByLabel('점검 우선순위').selectOption('required');
 await expect(page.getByRole('heading',{name:'보완할 특허 1건'})).toBeVisible();
 await page.getByRole('button',{name:'표시된 항목을 보완 중으로'}).click();
 await expect(page.getByText('보완 중으로 표시했습니다.')).toBeVisible();
 await page.getByLabel('내 보완 상태').selectOption('unmarked');
 await expect(page.getByRole('heading',{name:'보완할 특허 0건'})).toBeVisible();
 await page.getByLabel('내 보완 상태').selectOption('remediation');
 await expect(page.getByRole('heading',{name:'보완할 특허 1건'})).toBeVisible();
 await page.getByLabel('내 보완 상태').selectOption('');
 await expect(page).toHaveURL(url=>!url.searchParams.has('work'));
 await page.getByLabel('점검 우선순위').selectOption('');
 await expect(page.getByRole('heading',{name:'보완할 특허 27건'})).toBeVisible();
 const first=page.locator('.asset-list > li a').first();
 const firstHref=await first.getAttribute('href');
 const q=new URL(firstHref!,'https://example.invalid').searchParams.get('return_quality');
 expect(new URLSearchParams(q!).get('review_after')).toBe(id(2));
 await page.getByText('CSV 포함 열',{exact:true}).click();
 await expect(page.getByText('기준일, 페이지, 점검 대상 수', {exact:false})).toBeVisible();
 await expect(page.getByText('다운로드 미리보기: 발견 사항 26행')).toBeVisible();
 await page.getByLabel('CSV 다운로드 범위').selectOption('all');
 await expect(page.getByText('다운로드 미리보기: 발견 사항 28행')).toBeVisible();
 const downloadEvent=page.waitForEvent('download');
 await page.getByRole('button',{name:'조건에 맞는 전체 발견 사항 CSV'}).click();
 const full=await readFile((await (await downloadEvent).path())!,'utf8');
 expect(full).toContain('검증 특허 27');expect(full).not.toContain('검증 특허 28');
 await page.getByText('품질 점검 스냅샷 비교',{exact:true}).click();
 const upload=(organization:string)=>page.getByLabel('이전 스냅샷 파일').setInputFiles({
  name:'quality-before.csv',mimeType:'text/csv',
  buffer:Buffer.from(['pavis-quality-snapshot-v1,'+organization+',KR|WO,0,,2026-12-05T10:00:00.000Z','asset_id,rule',id(1)+',7',id(27)+',6'].join('\r\n')),
 });
 await upload(org);
 await expect(page.getByText('새로 발견 27건')).toBeVisible();
 await expect(page.getByText('해소로 분류 1건')).toBeVisible();
 await expect(page.getByText('계속 발견 1건')).toBeVisible();
 await upload(id(70));
 await expect(page.getByRole('main').getByRole('alert')).toContainText('서로 다르거나');
 await page.goto('/quality-phase-2?'+q);
 await expect(page.getByRole('link',{name:'다음 보완 특허 열기'})).toHaveAttribute('href',new RegExp(id(2)));
 await page.getByText('관할 여러 개 선택',{exact:false}).click();
 await expect(page.getByLabel('저장한 관할 조합')).toContainText('KR, WO');
 await page.goto('/quality-phase-2?scope=organization&other=1');
 await page.getByText('관할 여러 개 선택',{exact:false}).click();
 await expect(page.getByLabel('저장한 관할 조합')).toHaveCount(0);
});
