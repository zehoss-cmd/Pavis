import {lookupNames,previewExternalMapping,type LookupProvider} from './lookup-input';
import type {PatentLookup} from '@/lib/patent-providers/types';

export function LookupReview({result,provider,applied,onApply}:{result:PatentLookup;provider:LookupProvider;applied:boolean;onApply:()=>void}){
 const rows=previewExternalMapping(result);
 const missing=rows.filter(row=>!row.value).map(row=>row.label);
 return <section className="pavis-external-review" aria-labelledby={`pavis-lookup-review-${provider}`}>
  <h2 id={`pavis-lookup-review-${provider}`}>조회 결과 확인</h2>
  <p>제공처: {lookupNames[provider]} · 가져올 수 있는 정보 {rows.length-missing.length} / {rows.length}개</p>
  <dl className="pavis-external-mapping">{rows.map(({key,label,value})=><div key={key}><dt>{label}</dt><dd>{value||'제공되지 않음'}</dd></div>)}</dl>
  {missing.length>0&&<p>직접 확인할 항목: {missing.join(', ')}</p>}
  <p>법적 상태와 발명자 등 여기 없는 항목은 가져오지 않습니다. 아래 버튼은 등록 폼을 열며, 특허를 저장하지 않습니다.</p>
  {applied?<p role="status">아래에서 등록할 내용을 검토하거나 수정하세요.</p>:
   <button type="button" onClick={onApply}>이 정보로 등록 계속</button>}
 </section>;
}
