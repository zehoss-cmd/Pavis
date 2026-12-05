import { assetListResultsAnchor } from '@/components/asset-list-results';
import Link from '@/components/navigation-link';
import { SubmitButton } from '@/components/submit-button';
import { patentSortLabels, searchFields, type parsePatentSearch } from '@/lib/patents/search';
import { statusLabels, type Family } from './form-data';
import { PatentJurisdictionOptions } from '@/components/patent-jurisdiction-options';

export function PatentSearchForm({search,resetHref,families=[]}:{
 search:ReturnType<typeof parsePatentSearch>;
 resetHref:string;
 families?:Family[];
}) {
 return <form key={JSON.stringify([search.field,search.q,search.country,search.status,search.family,search.sort])} method="get" action={assetListResultsAnchor} className="search-form patent-search">
  <label>검색 항목<select name="field" defaultValue={search.field}>{Object.entries(searchFields).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
  <label>검색어<input type="search" name="q" maxLength={100} defaultValue={search.q} placeholder="검색어를 입력하세요"/></label>
  <label>관할<select name="country" defaultValue={search.country}><PatentJurisdictionOptions placeholder="전체 관할" current={search.country}/></select></label>
  <label>법적 상태<select name="status" defaultValue={search.status}><option value="">전체</option>{Object.entries(statusLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
  {(families.length>0 || search.family) && <label>특허 패밀리<select name="family" defaultValue={search.family}>
   <option value="">전체 패밀리</option>
   {search.family && !families.some(family=>family.id===search.family) && <option value={search.family}>현재 선택한 패밀리</option>}
   {families.map(family=><option key={family.id} value={family.id}>{family.name}</option>)}
  </select></label>}
  <label>정렬<select name="sort" defaultValue={search.sort}>{Object.entries(patentSortLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
  <div className="search-actions"><SubmitButton>검색</SubmitButton><Link href={resetHref}>초기화</Link></div>
 </form>;
}
