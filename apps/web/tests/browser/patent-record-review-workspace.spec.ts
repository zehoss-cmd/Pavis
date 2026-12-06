import {test,expect} from '@playwright/test';
test('patent review finds recorded fields, shows verification age and shares only the current read tab',async({page},testInfo)=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('Fixture clipboard off');}}});
 });
 await page.goto('/patent-record-review-workspace?return_list=private');
 const panel=page.getByRole('tabpanel',{name:'상세'});
 await expect(panel.getByRole('group',{name:'확인 근거'})).toContainText('4일 경과');
 await panel.getByRole('searchbox',{name:'세부 항목 검색'}).fill('qa_194');
 await panel.getByRole('combobox',{name:'항목 그룹'}).selectOption('identifiers');
 await expect(panel.getByText('항목 1개 표시')).toBeVisible();
 await expect(panel.getByText('가상 주식회사')).toHaveCount(0);
 if(testInfo.project.name==='mobile'&&process.env.PAVIS_REVIEW_SCREENSHOT)
  await page.locator('main').screenshot({path:process.env.PAVIS_REVIEW_SCREENSHOT,type:'jpeg',quality:90,style:'nextjs-portal{display:none}'});
 await page.getByRole('tab',{name:'관계'}).click();
 const relations=page.getByRole('tabpanel',{name:'관계'});
 await expect(relations.getByRole('link',{name:'가상 품질 공정 포트폴리오'})).toHaveAttribute('href',/portfolios\/b820.*$/);
 if(testInfo.project.name==='mobile'&&process.env.PAVIS_RELATIONS_SCREENSHOT)
  await page.locator('main').screenshot({path:process.env.PAVIS_RELATIONS_SCREENSHOT,type:'jpeg',quality:90,style:'nextjs-portal{display:none}'});
 await page.getByRole('button',{name:'현재 탭 링크 복사'}).click();
 const fallback=page.getByRole('textbox',{name:'관계 탭 링크 직접 복사'});
 await expect(fallback).toHaveValue(/^http:\/\/127\.0\.0\.1:\d+\/account\/organizations\/[\w-]+\/patents\/[\w-]+#patent-relations$/);
 await page.getByRole('tab',{name:'편집'}).click();
 await expect(page.getByRole('button',{name:'현재 탭 링크 복사'})).toHaveCount(0);
 expect(await page.locator('main').evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(testInfo.project.use.viewport!.width);
});
