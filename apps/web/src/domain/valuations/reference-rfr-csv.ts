import { referenceRfrVersion, type ReferenceRfrInput, type ReferenceRfrResult } from './reference-rfr.ts';

function csvCell(value:string|number) {
 if(typeof value==='number')return value.toFixed(2);
 const safe=/^[\s\uFEFF]*[=+\-@]/.test(value)?"'"+value:value;
 return '"'+safe.replaceAll('"','""')+'"';
}

/** Only structured, validated numeric assumptions and outputs. No free-text evidence is exported. */
export function referenceRfrCsv(input:ReferenceRfrInput,result:ReferenceRfrResult,example:boolean) {
 const amount=(key:'netSales'|'annualCost')=>Number(input[key]);
 const rows:Array<Array<string|number>>=[
  ['PAVIS 특허 가치평가 사전검토'],
  ['모델',referenceRfrVersion],['자료 구분',example?'가상 예시로 시작한 평가':'사용자 입력'],
  ['통화',result.currency],['평가 기준일',input.valuationDate],['최종 효익 종료일',result.end],
  ['권리 효익 종료일',input.rightsEnd],['경제적 수명 종료일',input.economicEnd],['계약 종료일',input.licenseEnd],
  ['제한 요인',result.limiting.join(', ')],
  ['첫해 순매출',amount('netSales')],['연간 비용',amount('annualCost')],
  ['성장률 (%)',Number(input.growth)],['세율 (%)',Number(input.tax)],['기준 할인율 (%)',Number(input.discount)],
  ['요율 범위',input.scope==='bundle'?'묶음 요율':'대상 특허 요율'],['배분율 (%)',input.scope==='bundle'?Number(input.coverage):100],
  ['적용 기준 로열티율 (%)',result.effectiveRoyalty],
  ['기준 현재가치',result.base],['민감도 최저값',result.low],['민감도 최고값',result.high],
  ['할인율 변동폭 (%p)',result.spread],['공인 감정액 아님 · 자유 입력 근거는 미포함'],[],
  ['할인율 (%)',...result.royaltyRates.map((rate,i)=>`${['하한','기준','상한'][i]} 로열티율 ${rate}%`)],
  ...result.matrix.map(row=>[row.discount,...row.values]),[],
  ['연차','시작일','종료일 미포함','반영일수','평가연도 총일수','순매출','로열티','비용','세금','현재가치'],
  ...result.rows.map(row=>[row.year,row.from,row.until,row.days,row.fullDays,row.netSales,row.royalty,row.cost,row.tax,row.presentValue]),
 ];
 return '\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
