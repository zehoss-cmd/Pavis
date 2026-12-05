import { statusLabels, type Asset } from '../form-data';
export { PatentPrintButton } from './print-button';

export function PatentPrintSheet({item}:{item:Asset}) {
 const fields=[
  ['관할',item.jurisdiction],['현재 법적 상태',statusLabels[item.legal_status] || '미확인'],
  ['출원번호',item.application_number],['공개번호',item.publication_number],['등록번호',item.registration_number],
  ['우선일',item.priority_date],['출원일',item.filing_date],['상태 확인일',item.verified_date],
 ];
 return <section className="patent-print-sheet" aria-label="인쇄용 특허 요약">
  <p>PAVIS · 내부 검토용</p>
  <h1>{item.title}</h1>
  <dl>{fields.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value || '미입력'}</dd></div>)}</dl>
  <p>이 요약은 PAVIS에 등록된 정보이며 공식 권리 확인서가 아닙니다.</p>
 </section>;
}
