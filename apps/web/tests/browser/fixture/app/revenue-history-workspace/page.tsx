import '../../../../../src/app/workspace-lightning.css';
import '../../../../../src/app/account/organizations/[id]/products/[productId]/revenue-history.css';
import {AnnualRevenue} from '../../../../../src/app/account/organizations/[id]/products/[productId]/annual-revenue';
import {RevenueReviewSnapshotComparison} from '../../../../../src/app/account/organizations/[id]/products/[productId]/review-history/snapshot-difference';

const previous={name:'가상 제품 · 초기',revenue_year:2024,revenue_amount:100,revenue_currency:'KRW'};
const current={id:'f6100000-0000-4000-8000-000000000001',name:'가상 제품 · 현재',launch_year:2020,revenue_year:2025,revenue_amount:125,revenue_currency:'KRW'};
const rows=[
 {...current,revenue_revision:2,review_status:'pending'},
 {...previous,revenue_revision:1,review_status:'superseded'},
 {revenue_year:2023,revenue_amount:80,revenue_currency:'KRW',revenue_revision:0,review_status:null},
];
export default function Page(){
 return <div className="workspace"><div className="workspace-content"><main className="auth-page"><div className="auth-card patent-card">
  <h1>제품 매출 · 가상 데이터</h1>
  <AnnualRevenue org="f6100000-0000-4000-8000-000000000002" product={current} revision={2} rows={rows} failed={false} canWrite={false} context={{q:'',filter:'',page:1,options:''}}/>
  <h2>이전 매출 검토</h2><RevenueReviewSnapshotComparison submitted={previous} current={current}/>
 </div></main></div></div>;
}
