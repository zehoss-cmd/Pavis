import '../../../../../src/app/workspace-lightning.css';
import { WorkspacePageHeader } from '../../../../../src/components/workspace-page-header';
import { parsePatentSearch, patentPageQuery, type SearchParams } from '../../../../../src/lib/patents/search';
import { PatentResultTable } from '../../../../../src/app/account/organizations/[id]/patents/patent-result-table';
import { PatentSearchForm } from '../../../../../src/app/account/organizations/[id]/patents/search-form';
import { PatentQuickStatus } from '../../../../../src/app/account/organizations/[id]/patents/quick-status';
import { PatentRecordUtilities } from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/record-utilities';
import { PatentAssetSummary } from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/asset-summary';
import type { Asset } from '../../../../../src/app/account/organizations/[id]/patents/form-data';
import Link from '../../../../../src/components/navigation-link';

const organization='11111111-1111-4111-8111-111111111111';
const family='33333333-3333-4333-8333-333333333333';
const item:Asset={id:'22222222-2222-4222-8222-222222222222',family_id:family,title:'포장재 내구성 향상 기술',jurisdiction:'KR',
 application_number:'10-2026-0000042',publication_number:null,registration_number:null,rights_holder:'예시 회사',inventors:null,
 filing_date:'2026-12-01',priority_date:null,legal_status:'pending',source:null,verified_date:null};
const second={...item,id:'44444444-4444-4444-8444-444444444444',title:'재활용 포장 밀봉 구조',
 application_number:'10-2024-0000043',publication_number:'10-2025-0000034',registration_number:'10-2910001',filing_date:'2024-06-03',legal_status:'granted'};
const assets=[item,second];
const extraAssets=[
 {...item,id:'55555555-5555-4555-8555-555555555555',title:'박막 포장 구조',filing_date:null},
 {...item,id:'66666666-6666-4666-8666-666666666666',title:'습도 방지 포장재',filing_date:'2025-02-17'},
];
const listPath='/patent-record-ux';

export default async function Page({searchParams}:{searchParams:Promise<SearchParams>}) {
 const flags=await searchParams,search=parsePatentSearch(flags),scope=flags.scope==='other'?'other':'sample';
 const visibleAssets=(flags.review==='1'?[...assets,...extraAssets]:assets)
  .filter(asset=>!search.status || asset.legal_status===search.status);
 return <div className="workspace"><div className="workspace-content">
  {flags.view==='detail' ? <main className="ipf-record">
   <section className="ipf-highlight">
    <WorkspacePageHeader kind="patent" context="예시 조직 / 특허" title={item.title}>
     <dl className="ipf-highlight-fields"><div><dt>관할</dt><dd>{item.jurisdiction}</dd></div><div><dt>출원번호</dt><dd>{item.application_number}</dd></div></dl>
    </WorkspacePageHeader>
    <PatentRecordUtilities org={organization} item={item} familyId={flags.withoutFamily==='1'?undefined:family}/>
   </section>
   <section className="ipf-tab-panel ipf-card"><PatentAssetSummary item={item} eventsHref="/"/></section>
  </main> :
   <main className="auth-page"><div className="auth-card patent-card">
    <WorkspacePageHeader kind="patent" context="예시 조직" title="특허 자산" description="등록된 특허의 검색과 권리 현황을 확인합니다."/>
    <PatentSearchForm search={search} families={[{id:family,name:"예시 패밀리"}]} resetHref={listPath}/>
    <h2 id="asset-list-results">특허 목록</h2>
    <PatentQuickStatus search={search}/>
    <PatentResultTable assets={visibleAssets} viewKey={patentPageQuery(search,search.page)} href={assetId=>listPath+'?view=detail&asset='+assetId} densityKey={`pavis:patent-list-density:${scope}:${organization}`}/>
    <Link href={listPath+'?scope=other'}>다른 계정의 목록</Link>
   </div></main>
  }
 </div></div>;
}
