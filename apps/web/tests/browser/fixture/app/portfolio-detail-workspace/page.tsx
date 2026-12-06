import '../../../../../src/app/workspace-lightning.css';
import '../../../../../src/app/account/organizations/[id]/portfolios/[portfolioId]/detail.css';
import {PortfolioChoiceSearch,PortfolioDetachButton,PortfolioLinkedSummary} from '../../../../../src/app/account/organizations/[id]/portfolios/[portfolioId]/detail-tools';

export default async function Page({searchParams}:{searchParams:Promise<{asset_query?:string;asset_field?:string}>}){
 const flags=await searchParams;
 const choiceField=flags.asset_field==='application_number'?'application_number':'title';
 async function mockUnlink() {'use server';}
 return <div className="workspace"><div className="workspace-content"><main className="auth-page"><div className="auth-card patent-card">
  <h1>소재 기술 포트폴리오 · 예시</h1>
  <h2>연결된 특허</h2><PortfolioLinkedSummary total={26} page={2} shown={1}/>
  <ul className="asset-list pavis-portfolio-connected-list"><li><strong>샘플 식품 포장 특허</strong><p>KR · 10-2026-0000042</p><form action={mockUnlink}><PortfolioDetachButton label="샘플 식품 포장 특허"/></form></li></ul>
  <h2>특허 연결</h2><PortfolioChoiceSearch context={{page:2,choicePage:1,assetQuery:flags.asset_query??'',choiceField,returnContext:''}} resetHref="/portfolio-detail-workspace"/>
 </div></main></div></div>;
}
