import type { ReferenceRfrInput, ReferenceRfrResult } from './reference-rfr';

export type ReferenceRfrSnapshot={
 date:string; currency:string; example:boolean; base:number; end:string; effectiveRoyalty:number;
 discount:number; firstSales:number; cost:number; growth:number; tax:number;
};

export function referenceRfrSnapshot(input:ReferenceRfrInput,value:ReferenceRfrResult,example:boolean):ReferenceRfrSnapshot {
 return {date:input.valuationDate,currency:value.currency,example,base:value.base,end:value.end,
  effectiveRoyalty:value.effectiveRoyalty,discount:Number(input.discount),firstSales:Number(input.netSales),cost:Number(input.annualCost),growth:Number(input.growth),tax:Number(input.tax)};
}

export function compareReferenceRfr(a:ReferenceRfrSnapshot,b:ReferenceRfrSnapshot) {
 if(a.currency!==b.currency)return {ok:false as const,message:'통화가 다른 시나리오는 비교하지 않습니다.'};
 if(a.date!==b.date)return {ok:false as const,message:'평가 기준일이 다른 시나리오는 비교하지 않습니다.'};
 if(a.example!==b.example)return {ok:false as const,message:'가상 예시와 직접 입력한 평가는 비교하지 않습니다.'};
 const delta=b.base-a.base;
 return {ok:true as const,delta,percent:a.base>0?delta/a.base*100:null};
}

export function referenceRfrDrivers(value:ReferenceRfrResult,discount:number) {
 const baseRow=value.matrix.find(row=>row.discount===discount);
 if(!baseRow)return [];
 const spread=(values:number[])=>({low:Math.min(...values)-value.base,high:Math.max(...values)-value.base});
 return [
  {key:'royalty',label:'로열티율',...spread(baseRow.values)},
  {key:'discount',label:'할인율',...spread(value.matrix.map(row=>row.values[1]))},
 ].sort((a,b)=>(b.high-b.low)-(a.high-a.low));
}

export function referenceRfrReconcile(value:ReferenceRfrResult) {
 const totals=value.rows.reduce((acc,row)=>({
  royalty:acc.royalty+row.royalty,cost:acc.cost+row.cost,tax:acc.tax+row.tax,
  net:acc.net+(row.royalty-row.cost-row.tax),
 }),{royalty:0,cost:0,tax:0,net:0});
 return {...totals,discountEffect:value.base-totals.net,presentValue:value.base};
}

export const formatRfrNumber=(n:number)=>n.toLocaleString('ko-KR',{maximumFractionDigits:2});
export const formatRfrDelta=(n:number)=>Math.abs(n)<0.005?'0':(n>0?'+':'−')+formatRfrNumber(Math.abs(n));

// Display only: truncate toward zero; never use these strings to calculate or export audit data.
export const formatRfrAmount=(n:number)=>(Math.trunc(n)||0).toLocaleString('ko-KR');
export const formatRfrAmountDelta=(n:number)=>Math.abs(n)<1?'0':(n>0?'+':'−')+formatRfrAmount(Math.abs(n));

export function referenceRfrBrief(input:ReferenceRfrInput,result:ReferenceRfrResult,example:boolean,version:string) {
 const str=(n:number)=>formatRfrNumber(n);
 return [
  '[PAVIS 특허 로열티공제법 · 내부 사전검토]',
  '구분: '+(example?'가상 예시':'직접 입력')+' | 모델: '+version,
  '평가 기준일: '+input.valuationDate+' | 효익 종료일(미포함): '+result.end,
  '추정 현재가치: '+formatRfrAmount(result.base)+' '+result.currency,
  '민감도 범위: '+formatRfrAmount(result.low)+' ~ '+formatRfrAmount(result.high)+' '+result.currency,
  '적용 기준요율: '+str(result.effectiveRoyalty)+'% | 세후 할인율: '+str(Number(input.discount))+'%',
  '공인 감정 또는 거래가격이 아니며 민감도 범위는 신뢰구간이 아닙니다.',
 ].join('\n');
}
