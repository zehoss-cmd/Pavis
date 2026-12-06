import {revenueReviewSnapshotDifference,type RevenueReviewSnapshot} from '@/domain/products/revenue-review-history';

export function RevenueReviewSnapshotComparison({submitted,current}:{submitted:RevenueReviewSnapshot;current:RevenueReviewSnapshot}) {
 const rows=revenueReviewSnapshotDifference(submitted,current);
 const count=rows.filter(row=>row.changed).length;
 return <details className="pavis-revenue-review-diff">
  <summary>제출 당시와 현재 비교{count>0?` · ${count}개 변경`:' · 값 차이 없음'}</summary>
  <table aria-label="제출 당시와 현재 제품 정보 비교">
   <thead><tr><th scope="col">항목</th><th scope="col">제출 당시</th><th scope="col">현재 저장값</th></tr></thead>
   <tbody>{rows.map(row=><tr key={row.label} data-changed={row.changed}>
    <th scope="row">{row.label}{row.changed&&<span className="pavis-revenue-review-changed">변경</span>}</th><td>{row.before}</td><td>{row.after}</td>
   </tr>)}</tbody>
  </table>
  <p>각 금액은 해당 매출 기준연도와 통화에 해당합니다. 환산이나 차액 계산은 하지 않습니다.</p>
  {!count&&<p>표시된 값이 같아도 요청 당시와 현재의 저장 버전은 다를 수 있습니다.</p>}
 </details>;
}
