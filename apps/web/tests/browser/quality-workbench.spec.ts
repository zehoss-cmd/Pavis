import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('관할에 맞는 데이터만 점검하고 발견 사항 순서대로 정리하며 표시된 규칙만 CSV에 포함한다',async({page})=>{
 const started='2026-12-06T00:00:00.000Z',today='2026-12-06',calls:string[]=[];
 const base=[
  {id:'1',title:'가벼운 한국 특허',jurisdiction:'KR',number:'1000000000001',rules:[7]},
  {id:'2',title:'보완할 한국 특허',jurisdiction:'KR',number:'1000000000002',rules:[6,7,8]},
  {id:'3',title:'미국 특허',jurisdiction:'US',number:'101',rules:[6]},
 ];
 await page.route('**/test-quality-patents/quality/batch*',route=>{
  const q=new URL(route.request().url()).searchParams,country=q.get('country');
  calls.push((country??'all')+':'+(q.get('after')??'start'));
  if(q.has('after'))return route.fulfill({json:{started,today,scanned:0,findings:[],next:null}});
  const findings=country?base.filter(x=>x.jurisdiction===country):base;
  return route.fulfill({json:{started,today,scanned:findings.length,findings,next:findings.at(-1)!.id}});
 });
 await page.goto('/quality-workbench?scope=organization');
 await expect(page.getByLabel('조직 전체 점검 요약')).toContainText('점검 대상 3건');
 await page.getByLabel('점검 관할').selectOption('KR');
 await page.getByRole('button',{name:'관할 적용'}).click();
 await expect(page.getByLabel('조직 전체 점검 요약')).toContainText('점검 대상 2건');
 expect(calls).toEqual(expect.arrayContaining(['KR:start','KR:2']));
 await expect(page.getByRole('link',{name:/미국 특허/})).toHaveCount(0);
 await page.getByLabel('특허별 정렬').selectOption('findings');
 await expect(page.locator('.asset-list a').first()).toContainText('보완할 한국 특허');
 await expect(page.locator('.asset-list a').first()).toHaveAttribute('href',/country%3DKR%26sort%3Dfindings/);
 await page.getByLabel('점검 항목',{exact:true}).selectOption('7');
 await expect(page.locator('.asset-list')).not.toContainText('발명자 누락');
 const waiting=page.waitForEvent('download');
 await page.getByRole('button',{name:'현재 표시된 발견 사항 CSV'}).click();
 const download=await waiting;
 const file=await readFile((await download.path())!, 'utf8');
 expect(file).toContain('권리자 누락');
 expect(file).toContain('조직 전체 · KR');
 expect(file).not.toContain('발명자 누락');
 expect(file).not.toContain('미국 특허');
});
