import Link from '@/components/navigation-link';
import { assetListResultsAnchor } from '@/components/asset-list-results';
import { PatentRecordClipboard } from './record-clipboard';
import { statusLabels, type Asset } from '../form-data';

export function PatentRecordUtilities({org,item,familyId}:{org:string;item:Asset;familyId?:string}) {
 const root=`/account/organizations/${org}/patents`;
 const entries=[
  ['발명의 명칭',item.title],['관할',item.jurisdiction],
  ['출원번호',item.application_number],['공개번호',item.publication_number],['등록번호',item.registration_number],
  ['출원일',item.filing_date],['법적 상태',statusLabels[item.legal_status]],
 ];
 const summary=entries.flatMap(([label,value])=>value?.trim() ? [`${label}: ${value.replace(/\s+/g,' ').trim()}`] : []).join('\n');
 return <div className="ipf-record-utilities" aria-label="특허 빠른 작업" role="group">
  <PatentRecordClipboard recordHref={`${root}/${item.id}`} summary={summary}/>
  {familyId && <Link className="ipf-button ipf-family-shortcut" href={`${root}?${new URLSearchParams({family:familyId})}${assetListResultsAnchor}`} prefetch={false}>같은 패밀리 특허 보기</Link>}
 </div>;
}
