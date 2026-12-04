import { CopyPatentNumber } from '@/components/copy-patent-number';
import Link from '@/components/navigation-link';
import type { Asset } from '../form-data';

export function PatentAssetSummary({item,eventsHref}:{item:Asset;eventsHref:string}) {
 const numbers=[
  {label:'출원번호',value:item.application_number},
  {label:'공개번호',value:item.publication_number},
  {label:'등록번호',value:item.registration_number},
 ];
 return <section className="record-detail-section" aria-labelledby="patent-summary">
  <h2 id="patent-summary">특허 핵심 정보</h2>
  <dl className="dcf-field-grid">
   {numbers.map(({label,value})=><div key={label}>
    <dt>{label}</dt><dd>{value || '미입력'}</dd>
    {value && <dd><CopyPatentNumber key={value} label={label} value={value} compact/></dd>}
   </div>)}
   <div><dt>권리자</dt><dd>{item.rights_holder || '미입력'}</dd></div>
   <div><dt>발명자</dt><dd>{item.inventors || '미입력'}</dd></div>
   <div><dt>우선일</dt><dd>{item.priority_date || '미입력'}</dd></div>
   <div><dt>출원일</dt><dd>{item.filing_date || '미입력'}</dd></div>
   <div><dt>정보 출처</dt><dd>{item.source || '미입력'}</dd></div>
   <div><dt>법적 상태 확인일</dt><dd>{item.verified_date || '미확인'}</dd></div>
  </dl>
  <Link className="asset-overview-link" href={eventsHref} prefetch={false}>법적 이벤트 보기</Link>
 </section>;
}
