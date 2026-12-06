'use client';
import {useState} from 'react';
import '../../../../../src/app/workspace-lightning.css';
import {AssetConflictReview} from '../../../../../src/components/asset-conflict-review';
import {productEditGroups,productEditLabels} from '../../../../../src/domain/workspace/asset-edit-fields';

export default function Page(){
 const base={name:'가상 제품',launch_year:'2024',revenue_year:'2025',revenue_amount:'100',revenue_currency:'KRW'};
 const mine={...base,name:'내 제품명',launch_year:'2026'};
 const latest={version:'next',values:{...base,name:'동료 제품명',revenue_year:'2026',revenue_amount:'200'}};
 const [applied,setApplied]=useState<Record<string,string>>();
 return <div className="workspace"><div className="workspace-content"><main className="auth-page"><div className="auth-card">
  <h1>제품 편집 충돌 예시</h1>
  {!applied?<AssetConflictReview base={base} mine={mine} latest={latest} groups={productEditGroups} labels={productEditLabels} onApply={setApplied}/>:
   <p role="status">{applied.name} · {applied.launch_year} · 매출 {applied.revenue_amount} {applied.revenue_currency} · 저장 전</p>}
 </div></main></div></div>;
}
