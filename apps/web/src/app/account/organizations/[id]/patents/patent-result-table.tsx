import Link from '@/components/navigation-link';
import { CopyPatentNumber } from '@/components/copy-patent-number';
import { statusLabels,type Asset } from './form-data';
import { PatentListDensity } from './list-density';

type PatentRow=Pick<Asset,'id'|'title'|'jurisdiction'|'application_number'|'legal_status'>;

export function PatentResultTable({assets,href,densityKey}:{assets:PatentRow[];href:(id:string)=>string;densityKey:string}) {
 return <div className="patent-result-list record-list">
  <div className="record-list-toolbar"><PatentListDensity key={densityKey} storageKey={densityKey}/></div>
  <table className="record-list-table" aria-label="특허 검색 결과" role="table">
   <thead role="rowgroup"><tr role="row">
    <th scope="col" role="columnheader">발명의 명칭</th><th scope="col" role="columnheader">관할</th>
    <th scope="col" role="columnheader">출원번호</th><th scope="col" role="columnheader">법적 상태</th>
    <th scope="col" role="columnheader">작업</th>
   </tr></thead>
   <tbody role="rowgroup">
    {assets.map(asset=><tr key={asset.id} role="row">
     <td className="record-list-title" role="cell"><Link href={href(asset.id)}>{asset.title}</Link></td>
     <td className="record-list-country" role="cell"><span className="record-mobile-label" aria-hidden="true">관할 </span>{asset.jurisdiction}</td>
     <td className="record-list-number" role="cell"><span className="record-mobile-label" aria-hidden="true">출원번호 </span>{asset.application_number || '미입력'}</td>
     <td className="record-list-status" role="cell"><PatentStatus value={asset.legal_status}/></td>
     <td className="record-list-action" role="cell">{asset.application_number&&<CopyPatentNumber label={`${asset.title} 출원번호`} value={asset.application_number} compact/>}</td>
    </tr>)}
   </tbody>
  </table>
 </div>;
}

export function PatentStatus({value}:{value:string}) {
 return <span className="record-status" data-status={value}>{statusLabels[value]||'미확인'}</span>;
}
