'use client';

import { useRef, useState } from 'react';
import {
 emptyReferenceRfr, referenceRfr, referenceRfrReadiness, referenceRfrTerm, referenceRfrVersion, rfrDiscountSpreads, sampleReferenceRfr,
 type ReferenceRfrInput, type RfrDiscountSpread,
} from '@/domain/valuations/reference-rfr';

import { rfrMoneyInUnit, rfrMoneyToBase, rfrMoneyUnits, type RfrMoneyUnit } from '@/domain/valuations/reference-rfr-money';
import { referenceRfrCsv } from '@/domain/valuations/reference-rfr-csv';
import { ReferenceCashflowChart } from './reference-cashflow-chart';
import { ReferenceDecisionReview } from './reference-decision-review';
import { formatRfrAmount, type ReferenceRfrSnapshot } from '@/domain/valuations/reference-rfr-decision';

const blankMoney={netSales:'',annualCost:''};
type MoneyDraft={unit:RfrMoneyUnit;money:typeof blankMoney};
const fmt=(n:number)=>n.toLocaleString('ko-KR',{maximumFractionDigits:2});
const sources=[
 {label:'한국 · 지식재산처 「발명 등의 평가 기준」',url:'https://law.go.kr/LSW/admRulLsInfoP.do?admRulId=86003&efYd=0'},
 {label:'한국 · 국가 지식재산 거래 플랫폼: 로열티공제법',url:'https://ideastore.or.kr/ko/valuation/valuation/'},
 {label:'미국 · ASA BVS-IX: 무형자산 및 특허 평가',url:'https://www.appraisers.org/docs/default-source/5---standards/bv-standards-feb-2022.pdf#page=20'},
 {label:'미국 · IRS: 비교 거래의 적합성과 민감도',url:'https://www.irs.gov/irm/part4/irm_04-048-005'},
 {label:'일본 · JPO: 로열티 면제법과 순매출 적용 예시',url:'https://www.jpo.go.jp/news/kokusai/developing/training/textbook/document/index/Valuation_of_Intellectual_Property_JP.pdf'},
];
export function ReferenceRfrForm() {
 const [values,setValues]=useState(emptyReferenceRfr);
 const [result,setResult]=useState<ReturnType<typeof referenceRfr>|null>(null);
 const [example,setExample]=useState(false);
 const [baseline,setBaseline]=useState<ReferenceRfrSnapshot|null>(null);
 const [money,setMoney]=useState(blankMoney);
 const [unit,setUnit]=useState<RfrMoneyUnit>('1');
 const [moneyError,setMoneyError]=useState('');
 const [spread,setSpread]=useState<RfrDiscountSpread>(2);
 const drafts=useRef<Record<string,MoneyDraft>>({});
 const horizon=referenceRfrTerm(values);

 function amountInputs() {
  const netSales=rfrMoneyToBase(money.netSales,unit),annualCost=rfrMoneyToBase(money.annualCost,unit);
  if(netSales===null||annualCost===null)return null;
  return {...values,netSales,annualCost};
 }
 const currentInputs=amountInputs();
 const readiness=referenceRfrReadiness(currentInputs??{...values,netSales:'',annualCost:''});
 const stages=[
  {id:'rfr-term',label:'권리와 기간',issue:readiness.term},
  {id:'rfr-royalty',label:'비교 로열티',issue:readiness.royalty},
  {id:'rfr-finance',label:'매출·비용·할인',issue:readiness.finance},
 ];
 function switchUnit(next:RfrMoneyUnit) {
  const inputs=amountInputs();
  if(!inputs){setMoneyError('잘못 입력된 금액을 먼저 수정하면 단위를 바꿀 수 있습니다.');return;}
  setMoney({netSales:rfrMoneyInUnit(inputs.netSales,next),annualCost:rfrMoneyInUnit(inputs.annualCost,next)});
  setUnit(next);setMoneyError('');
 }
 function switchCurrency(next:string) {
  if(next===values.currency)return;
  drafts.current[values.currency]={unit,money};
  const saved=drafts.current[next];
  setUnit(saved?.unit??'1');setMoney(saved?.money??blankMoney);
  setMoneyError('');change('currency',next);
 }
 function compute(variation:RfrDiscountSpread) {
  const inputs=amountInputs();
  if(!inputs){setMoneyError('금액을 확인하세요. 0 이상 1조 이하이며, 통화 기본 단위의 소수 둘째 자리까지 입력할 수 있습니다.');return;}
  setMoneyError('');setResult(referenceRfr(inputs,variation));
 }
 function download() {
  const inputs=amountInputs();
  if(!inputs||!result?.ok)return;
  const csv=referenceRfrCsv(inputs,result.value,example);
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download=`PAVIS-특허가치평가-${inputs.valuationDate}.csv`;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 const moneyInput=(label:string,key:keyof typeof blankMoney)=><label>{label}
  <input type="text" inputMode="decimal" required maxLength={29} value={money[key]} onChange={e=>{
   const value=e.currentTarget.value;
   setMoney(old=>({...old,[key]:value}));setMoneyError('');setResult(null);
  }}/></label>;

 function change(key:keyof ReferenceRfrInput,value:string){
  setValues(old=>({...old,[key]:value}));setResult(null);
 }
 const input=(label:string,key:keyof ReferenceRfrInput,type='number',optional=false)=><label key={key}>{label}
  <input type={type} required={!optional} step={type==='number'?'0.01':undefined} value={values[key]} onChange={e=>change(key,e.currentTarget.value)}/></label>;
 const select=(label:string,key:keyof ReferenceRfrInput,options:readonly (readonly [string,string])[])=><label>{label}
  <select value={values[key]} onChange={e=>change(key,e.currentTarget.value)} required>
   {options.map(([value,name])=><option key={value} value={value}>{name}</option>)}
  </select></label>;
 return <>
  <p>비교 로열티 자료가 있는 특허의 내부 사전검토용입니다. 결과는 저장·확정·공개되지 않으며 기존 평가액에도 영향을 주지 않습니다.</p>
  <p>모델: {referenceRfrVersion} · 공인 감정서나 거래가격이 아닙니다.</p>
  <button type="button" className="ipf-button" onClick={()=>{setValues(sampleReferenceRfr);setResult(null);setExample(true);
   setUnit('1');setMoney({netSales:sampleReferenceRfr.netSales,annualCost:sampleReferenceRfr.annualCost});setMoneyError('');setSpread(2);drafts.current={};}}>가상 예시 불러오기</button>
  {example && <p role="status" className="reference-note">예시에서 시작한 계산입니다. 기본값은 실제 계약이나 권장 요율이 아닙니다.</p>}
  <section className="reference-checklist" aria-labelledby="rfr-readiness">
   <h2 id="rfr-readiness">계산 전 입력 점검</h2>
   <p className="reference-hint">입력 형식만 확인합니다. 기간이나 비교 근거의 적정성을 판정하지 않습니다.</p>
   <ul>{stages.map(stage=><li key={stage.id}>
    <button type="button" className="reference-jump" onClick={()=>{
     const section=document.getElementById(stage.id);section?.focus();section?.scrollIntoView({block:'start'});
    }}>{stage.label}</button>
    <span data-ready={!stage.issue}>{stage.issue?'확인 필요':'입력 완료'}</span>
    {stage.issue&&<small>{stage.issue}</small>}
   </li>)}</ul>
  </section>
  {baseline&&!result?.ok&&<p className="reference-note">이전 결과 A를 고정해 두었습니다. 가정을 수정한 뒤 다시 계산하면 비교할 수 있습니다.</p>}
  {/* Inputs have no HTML name: even a pre-hydration native submit cannot put them in a URL. */}
  <form onSubmit={event=>{event.preventDefault();compute(spread);}} className="reference-rfr-form">
   <fieldset className="valuation-fieldset" id="rfr-term" tabIndex={-1}><legend>1. 권리와 수익 기간</legend><div className="dcf-field-grid">
    {input('평가 기준일','valuationDate','date')}{input('권리 효익 종료일','rightsEnd','date')}{input('경제적 수명 종료일','economicEnd','date')}
    {input('계약상 효익 종료일 (선택)','licenseEnd','date',true)}
    <label className="dcf-field-wide">기간 확인 근거<textarea value={values.termEvidence} onChange={e=>change('termEvidence',e.currentTarget.value)} required minLength={10} maxLength={600} rows={2} placeholder="권리 상태·기간 확인 출처와 경제적 수명 근거"/></label>
   </div><p>종료일은 아직 효익이 발생하지 않는 첫날입니다. 입력한 종료일 중 가장 이른 날까지만 반영합니다.</p>
   <p className="reference-period-preview" role="status">{!horizon ? '기간 미리보기: 기준일과 종료일을 입력하면 반영 기간이 표시됩니다.'
    : horizon.ok ? <>기간 미리보기: <strong>{horizon.years}년 {horizon.days}일</strong> · <strong>{horizon.end}</strong> 종료 · 제한 요인: {horizon.limiting.join(', ')}</>
    : horizon.message}</p></fieldset>
   <fieldset className="valuation-fieldset" id="rfr-royalty" tabIndex={-1}><legend>2. 비교 로열티와 적용 범위</legend><div className="dcf-field-grid">
    {select('로열티율 출처','sourceType',[['','선택'],['agreement','비교 가능한 라이선스 계약'],['adjusted-benchmark','조정 근거가 있는 업종 통계'],['none','비교 근거 없음']])}
    {select('로열티율 적용 대상','scope',[['','선택'],['target','이 특허에 해당하는 요율'],['bundle','여러 특허·기술을 묶은 요율']])}
    {values.scope==='bundle' && input('묶음에서 해당 특허 배분율 (%)','coverage')}
    {input('하한 로열티율 (%)','lowRoyalty')}{input('기준 로열티율 (%)','baseRoyalty')}{input('상한 로열티율 (%)','highRoyalty')}
    <label className="dcf-field-wide">유사성 및 요율 조정 근거<textarea value={values.evidence} onChange={e=>change('evidence',e.currentTarget.value)} required minLength={10} maxLength={1000} rows={3} placeholder="자료명·기준일, 제품·지역·독점성·기간, 순매출 기준과 비교 조정 근거"/></label>
   </div><p>순매출 기준 요율만 적용합니다. 해당 특허에 이미 귀속된 요율에는 별도 배분율을 적용하지 않습니다.</p></fieldset>
   <fieldset className="valuation-fieldset" id="rfr-finance" tabIndex={-1}><legend>3. 매출·비용·할인 가정</legend><div className="dcf-field-grid">
    <label>통화<select value={values.currency} onChange={e=>switchCurrency(e.currentTarget.value)}>{['KRW','USD','EUR','JPY'].map(code=><option key={code}>{code}</option>)}</select></label>
    {values.currency==='KRW' && <label>원화 입력 단위<select value={unit} onChange={e=>switchUnit(e.currentTarget.value as RfrMoneyUnit)}>
     {rfrMoneyUnits.map(([value,label])=><option key={value} value={value}>{label}</option>)}
    </select></label>}
    {moneyInput('첫해 대상 제품 순매출','netSales')}{input('연간 순매출 성장률 (%)','growth')}{moneyInput('연간 관련 비용','annualCost')}
    {input('세율 (%)','tax')}{input('세후 할인율 (%)','discount')}
   </div><p>로열티율의 적용 기준과 같은 순매출을 입력하세요. 비용은 이 평가에 별도로 귀속되는 금액만 반영합니다.</p>
   <p>원화 입력 단위를 바꿔도 같은 금액이 유지됩니다. 통화 간 환산은 하지 않으며, 통화별 입력은 화면을 닫기 전까지만 보존합니다. 결과에는 기본 통화 단위를 표시합니다.</p>
   {moneyError && <p className="form-message" role="alert">{moneyError}</p>}</fieldset>
   {values.sourceType==='none' && <p className="form-message" role="status">비교 근거가 없으면 이 방법으로 금액을 산출하지 않습니다.</p>}
   <button type="submit" disabled={values.sourceType==='none'}>검토 금액 계산</button>
   {result && !result.ok && <p className="form-message" role="alert">{result.message}</p>}
  </form>
  {result?.ok && currentInputs && <section className="reference-results" aria-labelledby="reference-result">
   <h2 id="reference-result">추정 현재가치</h2>
   <p className="reference-hint">금액 표시는 소수점 이하를 버립니다. 계산과 CSV에는 기존 정밀도를 유지합니다.</p>
   <p className="reference-amount" role="status">{formatRfrAmount(result.value.base)} {result.value.currency}</p>
   <p>민감도 범위 {formatRfrAmount(result.value.low)} ~ {formatRfrAmount(result.value.high)} {result.value.currency} · 적용 기준요율 {fmt(result.value.effectiveRoyalty)}%</p>
   <p>효익 종료일 {result.value.end} · 제한 요인: {result.value.limiting.join(', ')}</p>
   <div className="reference-result-tools"><label>할인율 민감도 변동폭<select value={spread} onChange={e=>{
    const next=Number(e.currentTarget.value) as RfrDiscountSpread;
    setSpread(next);compute(next);
   }}>{rfrDiscountSpreads.map(value=><option key={value} value={value}>±{value}%p</option>)}</select></label>
    <button type="button" className="ipf-button" onClick={download}>검토 결과 CSV 받기</button>
   </div>
   <p className="reference-hint">CSV에는 수치 가정과 계산 결과만 담깁니다. 자유 입력 근거는 포함되지 않지만 재무 수치를 공유하기 전 내용을 확인하세요.</p>
   <ReferenceDecisionReview input={currentInputs} value={result.value} example={example} baseline={baseline} setBaseline={setBaseline}/>
   <div className="cashflow-table-wrap" tabIndex={0} role="region" aria-label="민감도 표">
   <table><caption>로열티율 × 할인율 민감도 · {result.value.currency}</caption><thead><tr><th scope="col">할인율</th>{result.value.royaltyRates.map((rate,i)=><th scope="col" key={i}>{['하한','기준','상한'][i]} {fmt(rate)}%</th>)}</tr></thead>
    <tbody>{result.value.matrix.map(row=><tr key={row.discount}><th scope="row">{fmt(row.discount)}%</th>{row.values.map((value,i)=><td key={i}>{formatRfrAmount(value)}</td>)}</tr>)}</tbody>
   </table></div>
   <ReferenceCashflowChart rows={result.value.rows} currency={result.value.currency}/>
   <details><summary>연도별 산정 근거</summary><div className="cashflow-table-wrap" tabIndex={0} role="region" aria-label="연도별 계산 표">
    <table><caption>기준 시나리오 · {result.value.currency}</caption><thead><tr>{['연차','기간 · 종료일 미포함','순매출','로열티','비용','세금','현재가치'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
     <tbody>{result.value.rows.map(row=><tr key={row.year}><th scope="row">{row.year}</th><td>{row.from} ~ {row.until} ({row.days}/{row.fullDays}일)</td>
      {[row.netSales,row.royalty,row.cost,row.tax,row.presentValue].map((n,i)=><td key={i}>{formatRfrAmount(n)}</td>)}</tr>)}</tbody>
    </table></div></details>
  </section>}
  <details className="reference-method"><summary>산식과 공개 출처</summary>
   <p>연도별 (대상 순매출 × 로열티율 × 필요한 경우 배분율 − 비용 − 세금)을 기준일로 할인해 합산합니다. 마지막 기간은 실제 일수 비율로 나누고 발생 구간 말에 할인합니다.</p>
   <p>양의 세전 금액만 과세하는 단순 모델입니다. 세무상 상각효과, 결손금 이월, 잔존가치, 환율, 일시금·마일스톤은 반영하지 않습니다. 할인율 변동폭은 비교용 설정이며 기관 기준이 아닙니다. 민감도 범위는 선택한 조합의 범위이지 신뢰구간이 아닙니다.</p>
   <ul>{sources.map(source=><li key={source.url}><a href={source.url} rel="noreferrer" target="_blank">{source.label}</a></li>)}</ul>
  </details>
 </>;
}
