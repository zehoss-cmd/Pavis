import {useState} from 'react';
import {referenceRfrVersion,type ReferenceRfrInput,type ReferenceRfrResult} from '@/domain/valuations/reference-rfr';
import {
 compareReferenceRfr,formatRfrAmount,formatRfrAmountDelta,formatRfrDelta,formatRfrNumber as fmt,referenceRfrBrief,referenceRfrDrivers,
 referenceRfrReconcile,referenceRfrSnapshot,type ReferenceRfrSnapshot,
} from '@/domain/valuations/reference-rfr-decision';

export function ReferenceDecisionReview({input,value,example,baseline,setBaseline}:{
 input:ReferenceRfrInput;value:ReferenceRfrResult;example:boolean;baseline:ReferenceRfrSnapshot|null;
 setBaseline:(value:ReferenceRfrSnapshot|null)=>void;
}) {
 const [copy,setCopy]=useState<{text:string;status:string}|null>(null);
 const [showBrief,setShowBrief]=useState(false);
 const current=referenceRfrSnapshot(input,value,example);
 const comparison=baseline&&compareReferenceRfr(baseline,current);
 const drivers=referenceRfrDrivers(value,current.discount);
 const totals=referenceRfrReconcile(value);
 const brief=referenceRfrBrief(input,value,example,referenceRfrVersion);
 const amount=(n:number)=>formatRfrAmount(n)+' '+value.currency;
 return <section className="reference-review" aria-label="결과 검토 도구">
  <div className="reference-review-card">
   <h3>시나리오 A/B 비교</h3>
   <p className="reference-hint">현재 결과를 A로 고정하고 가정을 바꿔 다시 계산하세요. A는 이 화면에만 유지됩니다.</p>
   <div className="reference-result-tools">
    <button type="button" className="ipf-button" onClick={()=>setBaseline(current)}>{baseline?'현재 결과로 A 교체':'현재 결과를 A로 고정'}</button>
    {baseline&&<button type="button" className="ipf-button" onClick={()=>setBaseline(null)}>기준 A 지우기</button>}
   </div>
   {baseline&&<p role="status">A: {formatRfrAmount(baseline.base)} {baseline.currency} · {baseline.date}{baseline.example?' · 가상 예시':''}</p>}
   {comparison&&!comparison.ok&&<p role="status">{comparison.message}</p>}
   {baseline&&comparison?.ok&&<>
    <p className="reference-delta">현재가치 차이(B − A) <strong>{formatRfrAmountDelta(comparison.delta)} {value.currency}</strong>
     {comparison.percent===null?' · 증감률 미표시(A가 0 이하)':(' · '+formatRfrDelta(comparison.percent)+'%')}</p>
    <div className="cashflow-table-wrap" tabIndex={0} role="region" aria-label="시나리오 A/B 비교표">
     <table><caption>가정과 결과</caption><thead><tr><th scope="col">항목</th><th scope="col">고정 A</th><th scope="col">현재 B</th></tr></thead>
      <tbody>
       <tr><th scope="row">추정 현재가치</th><td>{amount(baseline.base)}</td><td>{amount(current.base)}</td></tr>
       <tr><th scope="row">첫해 순매출</th><td>{amount(baseline.firstSales)}</td><td>{amount(current.firstSales)}</td></tr>
       <tr><th scope="row">연간 비용</th><td>{amount(baseline.cost)}</td><td>{amount(current.cost)}</td></tr>
       <tr><th scope="row">연간 순매출 성장률</th><td>{fmt(baseline.growth)}%</td><td>{fmt(current.growth)}%</td></tr>
       <tr><th scope="row">세율</th><td>{fmt(baseline.tax)}%</td><td>{fmt(current.tax)}%</td></tr>
       <tr><th scope="row">적용 기준요율</th><td>{fmt(baseline.effectiveRoyalty)}%</td><td>{fmt(current.effectiveRoyalty)}%</td></tr>
       <tr><th scope="row">세후 할인율</th><td>{fmt(baseline.discount)}%</td><td>{fmt(current.discount)}%</td></tr>
       <tr><th scope="row">효익 종료일</th><td>{baseline.end}</td><td>{current.end}</td></tr>
      </tbody>
     </table>
    </div>
   </>}
  </div>
  <div className="reference-review-card">
   <h3>가치 변동에 가장 큰 영향을 준 가정</h3>
   <p className="reference-hint">두 가정 중 한 번에 하나만 바꾼 경우의 기준 대비 차이입니다. 선택한 변동폭 안에서만 비교하며, 두 값을 합산하지 않습니다.</p>
   <div className="cashflow-table-wrap" tabIndex={0} role="region" aria-label="가정별 민감도 비교">
    <table><caption>변동 범위가 큰 순서 · {value.currency}</caption><thead><tr><th scope="col">변경 가정</th><th scope="col">최소 변화</th><th scope="col">최대 변화</th></tr></thead>
     <tbody>{drivers.map(row=><tr key={row.key}><th scope="row">{row.label}</th><td>{formatRfrAmountDelta(row.low)}</td><td>{formatRfrAmountDelta(row.high)}</td></tr>)}</tbody>
    </table>
   </div>
  </div>
  <details className="reference-review-card">
   <summary>현재가치가 나온 경로</summary>
   <dl className="reference-bridge">{([
    ['기간 로열티 합계',totals.royalty],['관련 비용 차감',-totals.cost],['세금 차감',-totals.tax],
    ['할인 전 세후 합계',totals.net],['할인으로 인한 변화',totals.discountEffect],['추정 현재가치',totals.presentValue],
   ] as const).map(([label,n])=><div key={label}><dt>{label}</dt><dd>{amount(n)}</dd></div>)}</dl>
   <p className="reference-hint">할인 전 금액은 연도별 명목 금액을 더한 값입니다. 금액별 소수점 절삭으로 표시된 항목의 합계와 차이가 날 수 있습니다.</p>
  </details>
  <details className="reference-review-card">
   <summary>검토용 텍스트 요약</summary>
   <p className="reference-hint">자유 입력 근거·매출·비용은 제외합니다. 현재가치와 적용 요율이 포함되므로 공유 대상을 확인하세요.</p>
   <div className="reference-result-tools">
    <button type="button" className="ipf-button" onClick={()=>setShowBrief(old=>!old)}>{showBrief?'요약 숨기기':'복사할 요약 보기'}</button>
    {showBrief&&<button type="button" className="ipf-button" onClick={async()=>{
     try{await navigator.clipboard.writeText(brief);setCopy({text:brief,status:'요약을 클립보드에 복사했습니다.'});}
     catch{setCopy({text:brief,status:'자동 복사에 실패했습니다. 요약 상자에서 텍스트를 직접 복사하세요.'});}
    }}>요약 복사</button>}
   </div>
   {showBrief&&<textarea aria-label="복사할 검토 요약" className="reference-summary-text" readOnly value={brief} rows={8}/>}
   {showBrief&&copy?.text===brief&&<p role="status">{copy.status}</p>}
  </details>
 </section>;
}
