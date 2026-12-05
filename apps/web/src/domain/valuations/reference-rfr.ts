/** PAVIS indicative model, independently implemented from public valuation references. */
export const referenceRfrVersion='pavis-reference-rfr-v1';
const moneyFields=['netSales','annualCost'] as const;
const rateFields=['growth','lowRoyalty','baseRoyalty','highRoyalty','tax','discount'] as const;
const currencies=['KRW','USD','EUR','JPY'] as const;
const DAY=86_400_000;
export const rfrDiscountSpreads=[0.5,1,2,3,5] as const;
export type RfrDiscountSpread=(typeof rfrDiscountSpreads)[number];
type Amount=typeof moneyFields[number];
type Rate=typeof rateFields[number];
export type ReferenceRfrInput=Record<Amount|Rate,string>&{
 currency:string;valuationDate:string;rightsEnd:string;economicEnd:string;licenseEnd:string;
 sourceType:string;evidence:string;termEvidence:string;scope:string;coverage:string;
};
export const emptyReferenceRfr:ReferenceRfrInput={
 currency:'KRW',valuationDate:'',rightsEnd:'',economicEnd:'',licenseEnd:'',netSales:'',annualCost:'',
 growth:'',lowRoyalty:'',baseRoyalty:'',highRoyalty:'',tax:'',discount:'',sourceType:'',evidence:'',termEvidence:'',scope:'',coverage:'',
};
export const sampleReferenceRfr:ReferenceRfrInput={
 ...emptyReferenceRfr,valuationDate:'2026-01-01',rightsEnd:'2032-01-01',economicEnd:'2030-07-01',
 netSales:'10000000000',growth:'3',lowRoyalty:'2',baseRoyalty:'3',highRoyalty:'4',annualCost:'20000000',tax:'25',discount:'12',
 sourceType:'agreement',evidence:'가상 비교 계약. 동일한 제품군·판매지역·비독점 조건을 가정한 예시이며 실제 거래가 아닙니다.',
 termEvidence:'가상 권리 확인일과 제품 교체 계획을 사용했습니다.',scope:'target',
};
const messages={
 dates:'기준일과 권리·경제적 수명의 종료일을 확인해 주세요. 선택 입력한 계약 종료일도 기준일 이후여야 합니다.',
 tooLong:'이 계산기는 20년까지 지원합니다. 확인 근거에 맞는 예측기간을 다시 입력해 주세요.',
 assumptions:'매출·비용·성장률·세율·할인율을 허용 범위 안에서 입력해 주세요.',
 missingEvidence:'비교 근거가 없으면 평가액을 표시하지 않습니다. 유사 계약 또는 조정 근거가 있는 업종 자료, 기간 확인 근거를 입력해 주세요.',
 scope:'로열티율의 적용 범위를 선택하세요. 묶음 기술 요율인 경우 대상 특허의 배분율을 입력해야 합니다.',
 royaltyOrder:'로열티율은 하한 ≤ 기준 ≤ 상한이어야 합니다.',
 scale:'예측 순매출이 검토용 계산 한도를 초과했습니다. 입력 단위와 성장률을 확인해 주세요.',
} as const;

function date(value:string) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value) || value<'1900-01-01' || value>'2199-12-31')return NaN;
 const result=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(result)&&new Date(result).toISOString().slice(0,10)===value ? result : NaN;
}
function anniversary(value:number,years:number) {
 const d=new Date(value),year=d.getUTCFullYear()+years,month=d.getUTCMonth();
 const days=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 return Date.UTC(year,month,Math.min(d.getUTCDate(),days));
}
function decimal(value:string,min:number,max:number) {
 if(!/^-?\d{1,13}(?:\.\d{1,2})?$/.test(value)) return NaN;
 const n=Number(value);
 return n>=min && n<=max?n:NaN;
}
const iso=(value:number)=>new Date(value).toISOString().slice(0,10);
export type ReferenceRfrRow={year:number;from:string;until:string;days:number;fullDays:number;netSales:number;royalty:number;cost:number;tax:number;presentValue:number};
export type ReferenceRfrResult={currency:string;end:string;limiting:string[];effectiveRoyalty:number;rows:ReferenceRfrRow[];base:number;low:number;high:number;
 spread:RfrDiscountSpread;
 matrix:{discount:number;values:number[]}[];royaltyRates:number[]};
type TermInput=Pick<ReferenceRfrInput,'valuationDate'|'rightsEnd'|'economicEnd'|'licenseEnd'>;
type Term={ok:true;start:number;end:number;limiting:string[];years:number;days:number}
 |{ok:false;reason:'dates'|'tooLong'};
function term(input:TermInput):Term {
 const start=date(input.valuationDate),rights=date(input.rightsEnd),economic=date(input.economicEnd),license=input.licenseEnd?date(input.licenseEnd):Infinity;
 if(![start,rights,economic].every(Number.isFinite)||Number.isNaN(license)||[rights,economic,license].some(v=>v<=start))return {ok:false,reason:'dates'};
 const end=Math.min(rights,economic,license);
 if(end>anniversary(start,20))return {ok:false,reason:'tooLong'};
 const limiting:string[]=[];
 if(rights===end)limiting.push('권리');
 if(economic===end)limiting.push('경제적 수명');
 if(license===end)limiting.push('계약');
 let years=0;
 while(years<20 && anniversary(start,years+1)<=end)years++;
 return {ok:true,start,end,limiting,years,days:(end-anniversary(start,years))/DAY};
}

export function referenceRfrTerm(input:TermInput) {
 if(!input.valuationDate||!input.rightsEnd||!input.economicEnd)return null;
 const data=term(input);
 return data.ok ? {ok:true as const,end:iso(data.end),years:data.years,days:data.days,limiting:data.limiting}
   : {ok:false as const,message:messages[data.reason]};
}

function prepare(input:ReferenceRfrInput) {
 const horizon=term(input);
 const [sales,cost]=moneyFields.map(key=>decimal(input[key],0,1e12));
 const [growth,low,base,high,tax,discount]=rateFields.map(key=>decimal(input[key],key==='growth'?-100:0,100));
 const coverage=input.scope==='target' ? 100 : input.scope==='bundle' ? decimal(input.coverage,0,100) : NaN;
 const checks={
  term: !horizon.ok ? messages[horizon.reason] : input.termEvidence.trim().length<10 ? '기간 확인 근거를 10자 이상 입력하세요.' : null,
  royalty: !['agreement','adjusted-benchmark'].includes(input.sourceType)||input.evidence.trim().length<10
   ? '비교 출처를 선택하고 유사성 및 조정 근거를 10자 이상 입력하세요.'
   : !Number.isFinite(coverage) ? messages.scope
   : ![low,base,high].every(Number.isFinite) ? '하한·기준·상한 로열티율을 0~100% 범위에서 입력하세요.'
   : low>base||base>high ? messages.royaltyOrder : null,
  finance: ![sales,cost,growth,tax,discount].every(Number.isFinite)||!currencies.some(x=>x===input.currency)
   ? messages.assumptions : null,
 };
 return {horizon,sales,cost,growth,low,base,high,tax,discount,coverage,checks};
}

export function referenceRfrReadiness(input:ReferenceRfrInput) {
 const prepared=prepare(input);
 const {horizon,sales,growth,checks}=prepared;
 // Use the same forecast limit as the calculation, including partial final periods.
 if(!checks.finance&&horizon.ok) {
  const lastYear=horizon.years+(horizon.days>0?1:0);
  if(sales*Math.pow(1+growth/100,lastYear-1)>1e13)return {...checks,finance:messages.scale};
 }
 return checks;
}

type Calculation={ok:true;value:ReferenceRfrResult}|{ok:false;message:string};
export function referenceRfr(input:ReferenceRfrInput,spread:RfrDiscountSpread=2):Calculation {
 const err=(key:keyof typeof messages):Calculation=>({ok:false,message:messages[key]});
 const {horizon,sales,cost,growth,low,base,high,tax,discount,coverage,checks}=prepare(input);
 if(!['agreement','adjusted-benchmark'].includes(input.sourceType)||input.evidence.trim().length<10||input.termEvidence.trim().length<10) return err('missingEvidence');
 if(!horizon.ok)return err(horizon.reason);
 const {start,end,limiting}=horizon;
 if(!rfrDiscountSpreads.includes(spread)||checks.finance||![low,base,high].every(Number.isFinite))return err('assumptions');
 if(low>base||base>high)return err('royaltyOrder');
 if(!Number.isFinite(coverage))return err('scope');
 const periods:{year:number;from:number;until:number;days:number;fullDays:number;netSales:number;factor:number}[]=[];
 for(let year=1;year<=20;year++){
  const from=anniversary(start,year-1), fullEnd=anniversary(start,year);
  if(from>=end)break;
  const until=Math.min(fullEnd,end),fullDays=(fullEnd-from)/DAY,days=(until-from)/DAY,factor=days/fullDays;
  const annualSales=sales*Math.pow(1+growth/100,year-1);
  if(!Number.isFinite(annualSales)||annualSales>1e13)return err('scale');
  periods.push({year,from,until,days,fullDays,netSales:annualSales*factor,factor});
 }
 function cashflows(royaltyRate:number,discountRate:number):ReferenceRfrRow[] {
  return periods.map(p=>{
   const royalty=p.netSales*(royaltyRate/100)*(coverage/100), periodCost=cost*p.factor;
   const beforeTax=royalty-periodCost, taxes=Math.max(0,beforeTax)*tax/100;
   const presentValue=(beforeTax-taxes)/Math.pow(1+discountRate/100,p.year-1+p.factor);
   return {year:p.year,from:iso(p.from),until:iso(p.until),days:p.days,fullDays:p.fullDays,netSales:p.netSales,royalty,cost:periodCost,tax:taxes,presentValue};
  });
 }
 const sum=(rows:ReferenceRfrRow[])=>rows.reduce((total,row)=>total+row.presentValue,0);
 const rows=cashflows(base,discount),royaltyRates=[low,base,high];
 const discounts=[...new Set([Math.max(0,discount-spread),discount,Math.min(100,discount+spread)])];
 const matrix=discounts.map(value=>({discount:value,values:royaltyRates.map(rate=>sum(cashflows(rate,value)))}));
 const values=matrix.flatMap(row=>row.values);
 return {ok:true,value:{currency:input.currency,end:iso(end),limiting,effectiveRoyalty:base*coverage/100,rows,
  base:sum(rows),spread,low:Math.min(...values),high:Math.max(...values),matrix,royaltyRates}};
}
