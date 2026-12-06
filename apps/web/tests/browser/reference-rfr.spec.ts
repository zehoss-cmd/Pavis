import {test,expect} from '@playwright/test';

test('reference RFR calculates a bounded example without sending or storing its assumptions',async ({page})=>{
 await page.goto('/reference-rfr');
 const sample=page.getByRole('button',{name:'가상 예시 불러오기'});
 await sample.click();
 await expect(page.getByLabel('기준 로열티율 (%)')).toHaveValue('3');
 const inputs=page.locator('form.reference-rfr-form :is(input,select,textarea)');
 expect(await inputs.evaluateAll(fields=>fields.every(field=>!field.hasAttribute('name')))).toBeTruthy();
 const requests:string[]=[];
 page.on('request',request=>requests.push(request.url()));
 const calculate=page.getByRole('button',{name:'검토 금액 계산'});
 await calculate.click();
 const result=page.getByRole('region',{name:'추정 현재가치'});
 await expect(result).toContainText('2030-07-01');
 await expect(result).toContainText('제한 요인: 경제적 수명');
 await expect(result.getByRole('table',{name:/민감도/})).toBeVisible();
 await result.getByText('연도별 산정 근거',{exact:true}).click();
 await expect(result).toContainText('181/365일');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByLabel('로열티율 적용 대상').selectOption('bundle');
 await expect(result).toHaveCount(0);
 await page.getByLabel('묶음에서 해당 특허 배분율 (%)').fill('50');
 await calculate.click();
 await expect(result).toContainText('적용 기준요율 1.5%');
 await page.getByLabel('로열티율 출처').selectOption('none');
 await expect(calculate).toBeDisabled();
 await expect(result).toHaveCount(0);
 await expect(page.getByText('비교 근거가 없으면 이 방법으로 금액을 산출하지 않습니다.')).toBeVisible();
 expect(requests).toEqual([]);
 await page.reload();
 await expect(page.getByLabel('첫해 대상 제품 순매출')).toHaveValue('');
});

test('the five review tools keep the central estimate and export no evidence',async ({page})=>{
 await page.goto('/reference-rfr');
 await page.getByRole('button',{name:'가상 예시 불러오기'}).click();
 await expect(page.getByText(/기간 미리보기:.*4년 181일/)).toBeVisible();
 const amount=page.getByLabel('첫해 대상 제품 순매출');
 const unit=page.getByLabel('원화 입력 단위');
 await unit.selectOption('100000000');
 await expect(amount).toHaveValue('100');
 await expect(page.getByLabel('연간 관련 비용')).toHaveValue('0.2');
 await page.getByRole('combobox',{name:'통화',exact:true}).selectOption('USD');
 await expect(amount).toHaveValue('');
 await amount.fill('1500');
 await page.getByRole('combobox',{name:'통화',exact:true}).selectOption('KRW');
 await expect(unit).toHaveValue('100000000');
 await expect(amount).toHaveValue('100');
 await page.getByRole('button',{name:'검토 금액 계산'}).click();
 const result=page.getByRole('region',{name:'추정 현재가치'}),base=result.locator('.reference-amount');
 await expect(base).toHaveText('737,214,255 KRW');
 await result.getByLabel('할인율 민감도 변동폭').selectOption('5');
 await expect(base).toHaveText('737,214,255 KRW');
 await expect(result.getByRole('rowheader',{name:'7%',exact:true})).toBeVisible();
 await expect(result.getByRole('rowheader',{name:'17%',exact:true})).toBeVisible();
 await expect(result.locator('.reference-chart li')).toHaveCount(5);
 const requestUrls:string[]=[];
 page.on('request',r=>requestUrls.push(r.url()));
 const pending=page.waitForEvent('download');
 await result.getByRole('button',{name:'검토 결과 CSV 받기'}).click();
 const download=await pending;
 expect(download.suggestedFilename()).toBe('PAVIS-특허가치평가-2026-01-01.csv');
 const {readFile}=await import('node:fs/promises');
 const csv=await readFile((await download.path())!,'utf8');
 expect(csv).toContain('"기준 현재가치",737214255.10');
 expect(csv).toContain('"할인율 변동폭 (%p)",5.00');
 expect(csv).not.toContain('가상 비교 계약');
 expect(requestUrls.filter(url=>!url.startsWith('blob:'))).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByLabel('계약상 효익 종료일 (선택)').fill('2026-07-01');
 await expect(page.getByText(/기간 미리보기:.*0년 181일.*계약/)).toBeVisible();
 await expect(result).toHaveCount(0);
});

test('review checklist, baseline, driver table, calculation bridge and copy operate in-session',async ({page,context})=>{
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 await page.goto('/reference-rfr');
 const checklist=page.getByRole('region',{name:'계산 전 입력 점검'});
 await expect(checklist.getByText('확인 필요',{exact:true})).toHaveCount(3);
 await checklist.getByRole('button',{name:'비교 로열티'}).click();
 await expect(page.locator('#rfr-royalty')).toBeFocused();
 await page.getByRole('button',{name:'가상 예시 불러오기'}).click();
 await expect(checklist.getByText('입력 완료',{exact:true})).toHaveCount(3);
 const requests:string[]=[];
 page.on('request',request=>{
  const url=new URL(request.url());
  // Next's development indicator can lazily fetch its own bundled font; the
  // calculator must still send no requests of any other kind or destination.
  if(request.method()==='GET'&&request.resourceType()==='font'&&url.origin===new URL(page.url()).origin
    &&url.pathname==='/__nextjs_font/geist-latin.woff2')return;
  requests.push(request.url());
 });
 const compute=page.getByRole('button',{name:'검토 금액 계산'});
 await compute.click();
 const review=page.getByRole('region',{name:'결과 검토 도구'});
 await review.getByRole('button',{name:'현재 결과를 A로 고정'}).click();
 await expect(review.getByText(/현재가치 차이\(B − A\).*0 KRW/)).toBeVisible();
 await page.getByLabel('세후 할인율 (%)').fill('15');
 await expect(page.getByText(/이전 결과 A를 고정/)).toBeVisible();
 await compute.click();
 await expect(review.getByText(/현재가치 차이\(B − A\).*−[\d,]+/)).toBeVisible();
 await expect(review.getByRole('region',{name:'시나리오 A/B 비교표'})).toContainText('737,214,255 KRW');
 const drivers=review.getByRole('region',{name:'가정별 민감도 비교'});
 await expect(drivers.getByRole('rowheader')).toHaveCount(2);
 for(const region of [review.getByRole('region',{name:'시나리오 A/B 비교표'}),drivers]){
  expect(await region.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
 }
 await review.getByText('현재가치가 나온 경로',{exact:true}).click();
 await expect(review.getByText('할인으로 인한 변화',{exact:true})).toBeVisible();
 await review.getByText('검토용 텍스트 요약',{exact:true}).click();
 await review.getByRole('button',{name:'복사할 요약 보기'}).click();
 await review.getByRole('button',{name:'요약 복사'}).click();
 await expect(review.getByText('요약을 클립보드에 복사했습니다.')).toBeVisible();
 const copied=await page.evaluate(()=>navigator.clipboard.readText());
 expect(copied).toContain('가상 예시');
 expect(copied).not.toMatch(/가상 비교 계약|10,000,000,000/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByLabel('평가 기준일').fill('2026-02-01');
 await compute.click();
 await expect(review.getByText('평가 기준일이 다른 시나리오는 비교하지 않습니다.')).toBeVisible();
 await review.getByRole('button',{name:'기준 A 지우기'}).click();
 await expect(review.getByText(/평가 기준일이 다른 시나리오/)).toHaveCount(0);
 expect(requests).toEqual([]);
 await page.reload();
 await expect(page.getByText(/이전 결과 A를 고정/)).toHaveCount(0);
});

test('reference valuation shows whole monetary amounts and four-sided 3px padding',async ({page})=>{
 await page.goto('/reference-rfr');
 await page.getByRole('button',{name:'가상 예시 불러오기'}).click();
 await page.getByLabel('기준 로열티율 (%)').fill('3.75');
 await page.getByRole('button',{name:'검토 금액 계산'}).click();
 const result=page.getByRole('region',{name:'추정 현재가치'});
 await expect(result).toContainText('적용 기준요율 3.75%');
 await expect(result.locator('.reference-amount')).toHaveText(/^[\d,]+ KRW$/);
 const review=result.getByRole('region',{name:'결과 검토 도구'});
 await review.getByRole('button',{name:'현재 결과를 A로 고정'}).click();
 await review.getByText('현재가치가 나온 경로',{exact:true}).click();
 await review.getByText('검토용 텍스트 요약',{exact:true}).click();
 await review.getByRole('button',{name:'복사할 요약 보기'}).click();
 for(const selector of ['.reference-rfr-form input','.reference-rfr-form select','.reference-rfr-form textarea','.reference-rfr-form fieldset',
  '.reference-checklist li','.reference-results','.reference-result-tools select','.reference-results td','.reference-review-card','.reference-bridge dd',
  '.reference-review td','.reference-summary-text','.reference-chart']) {
  const element=page.locator(selector).first();
  if(selector==='.reference-bridge dd'){await expect(element).toHaveText(/^[−-]?[\d,]+ KRW$/);continue;}
  const padding=await element.evaluate(e=>getComputedStyle(e).padding);
  expect(padding,selector).toBe('3px');
 }
});
