import type { ReferenceRfrRow } from '@/domain/valuations/reference-rfr';
import { formatRfrAmount } from '@/domain/valuations/reference-rfr-decision';

export function ReferenceCashflowChart({rows,currency}:{rows:ReferenceRfrRow[];currency:string}) {
 const scale=Math.max(1,...rows.map(row=>Math.abs(row.presentValue)));
 return <figure className="reference-chart">
  <figcaption>연차별 현재가치 흐름 · {currency}</figcaption>
  <p>중앙선은 0입니다. 양수는 오른쪽, 음수는 왼쪽으로 표시합니다.</p>
  <ol>
   {rows.map(row=><li key={row.year}>
    <span>{row.year}년차</span>
    <span aria-hidden="true" className="reference-chart-track"><i data-negative={row.presentValue<0}
      style={{width:`${Math.abs(row.presentValue)/scale*50}%`}}/></span>
    <strong>{formatRfrAmount(row.presentValue)}</strong>
   </li>)}
  </ol>
 </figure>;
}
