import '../../../../../src/app/workspace-lightning.css';
import { WorkspacePageHeader } from '../../../../../src/components/workspace-page-header';
import { parsePatentSearch, type SearchParams } from '../../../../../src/lib/patents/search';
import { PatentReviewNavigation } from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/review-navigation';
import { PatentAssetSummary } from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/asset-summary';
import { PatentRecordTabs } from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/record-tabs';
import { PatentPrintButton, PatentPrintSheet } from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/print-sheet';
import { PatentEventFilter } from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/events/status-filter';
import { parseEventStatus } from '../../../../../src/lib/patents/event-pagination';
import type { Asset } from '../../../../../src/app/account/organizations/[id]/patents/form-data';

const id='22222222-2222-4222-8222-222222222222';
const item:Asset={id,family_id:null,title:'포장재 내구성 향상 기술',jurisdiction:'KR',application_number:'10-2026-0000042',
 publication_number:null,registration_number:null,rights_holder:'예시 비공개 권리자',inventors:'예시 비공개 발명자',
 filing_date:'2026-12-01',priority_date:null,legal_status:'pending',source:'예시 내부 메모',verified_date:null};
const neighbors={position:25,previous:'11111111-1111-4111-8111-111111111111',next:'33333333-3333-4333-8333-333333333333'};
const path='/patent-review-detail';

export default async function Page({searchParams}:{searchParams:Promise<SearchParams>}) {
 const flags=await searchParams;
 const status=parseEventStatus(flags.event_status);
 const canEdit=flags.viewer!=='1';
 const eventsHref=path+'?view=history';
 const tabs=[{id:'patent-details',label:'상세',content:<PatentAssetSummary item={item} eventsHref={eventsHref} canEdit={canEdit}/>}];
 if(canEdit)tabs.push({id:'edit-patent',label:'편집',content:<form>
  <label>공개번호<input name="publication_number"/></label><label>등록번호<input name="registration_number"/></label>
  <label>우선일<input name="priority_date" type="date"/></label><label>상태 확인일<input name="verified_date" type="date"/></label>
 </form>});
 return <div className="workspace"><header>예시 작업 공간 메뉴</header><div className="workspace-body"><nav>예시 메뉴</nav><div className="workspace-content">
  {flags.view==='history' ? <main className="auth-page"><div className="auth-card patent-card">
   <WorkspacePageHeader kind="patent" context="예시 조직" title="법적 상태 이력"/>
   <h2 id="legal-events">기록된 이력</h2>
   <PatentEventFilter key={status} status={status}/>
   <p>{status||'전체'}</p>
  </div></main> : <main className="ipf-record">
   <nav className="ipf-breadcrumb"><a href="/patent-record-ux">이전 특허 검색 결과로</a></nav>
   <PatentReviewNavigation path={path} search={parsePatentSearch({country:'KR',sort:'title',q:'포장'})} neighbors={neighbors}/>
   <section className="ipf-highlight">
    <WorkspacePageHeader kind="patent" context="예시 조직 / 특허" title={item.title} actions={<PatentPrintButton/>}>
     <dl className="ipf-highlight-fields"><div><dt>관할</dt><dd>{item.jurisdiction}</dd></div><div><dt>출원번호</dt><dd>{item.application_number}</dd></div></dl>
    </WorkspacePageHeader>
   </section>
   <PatentRecordTabs tabs={tabs}/>
   <PatentPrintSheet item={item}/>
  </main>}
 </div></div></div>;
}
