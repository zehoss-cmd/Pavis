import {test,expect} from '@playwright/test';

test('정리한 번호로만 조회하고 원본 항목을 비교한 뒤 수정할 수 있다',async({page})=>{
 await page.goto('/external-patent');
 const kr=page.getByRole('region',{name:'KIPRISPlus 조회'});
 await kr.getByLabel('한국 출원번호').fill('ＫＲ １０–２００５–００５００２６');
 await expect(kr.getByText('조회에 사용할 번호:',{exact:false})).toContainText('1020050050026');
 await kr.getByRole('button',{name:'특허 조회',exact:true}).click();
 const preview=kr.getByRole('region',{name:'조회 결과 확인'});
 await expect(preview).toContainText('직접 확인할 항목: 등록번호');
 await expect(preview).toContainText('테스트 회사');
 await expect(kr.getByRole('textbox',{name:'발명의 명칭'})).toHaveCount(0);
 await kr.getByRole('button',{name:'이 정보로 등록 계속'}).click();
 await expect(kr.getByRole('heading',{name:'가져온 정보 수정'})).toBeFocused();
 await expect(kr.getByLabel('발명의 명칭')).toHaveValue('테스트 특허');
 await expect(kr.getByLabel('법적 상태')).toHaveValue('unknown');
});

test('제공처별 작성 내용이 남고 두 초안이 있어도 나가기 경고는 한 번만 나온다',async({page})=>{
 await page.goto('/external-patent');
 const provider=page.getByLabel('데이터 제공처'),kr=page.getByRole('region',{name:'KIPRISPlus 조회'});
 const global=page.getByRole('region',{name:'Google Patents 공개 데이터 조회'});
 await kr.getByLabel('한국 출원번호').fill('1020050050026');
 await kr.getByRole('button',{name:'특허 조회',exact:true}).click();
 await kr.getByRole('button',{name:'이 정보로 등록 계속'}).click();
 await kr.getByLabel('발명의 명칭').fill('한국 저장 전 이름');
 await provider.selectOption('google');
 await global.getByRole('textbox',{name:'공개번호',exact:true}).fill('US 7650331 B1');
 await expect(global.getByText('조회에 사용할 번호:',{exact:false})).toContainText('US-7650331-B1');
 await global.getByRole('button',{name:'입력한 번호로 직접 등록'}).click();
 await global.getByLabel('발명의 명칭').fill('해외 저장 전 이름');
 await provider.selectOption('kipris');
 await expect(kr.getByRole('region',{name:'조회 결과 확인'})).toContainText('테스트 회사');
 await expect(kr.getByLabel('발명의 명칭')).toHaveValue('한국 저장 전 이름');
 await provider.selectOption('google');
 await expect(global.getByLabel('발명의 명칭')).toHaveValue('해외 저장 전 이름');
 const messages:string[]=[];
 page.on('dialog',async dialog=>{messages.push(dialog.message());await dialog.dismiss();});
 await global.getByRole('link',{name:'조직에 등록된 특허 찾기'}).click();
 expect(messages).toHaveLength(1);
 expect(messages[0]).toContain('저장하지 않은 변경사항');
 await expect(global.getByLabel('발명의 명칭')).toHaveValue('해외 저장 전 이름');
});
