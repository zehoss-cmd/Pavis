import { assetListResultsAnchor } from '@/components/asset-list-results';
import Link from '@/components/navigation-link';
import { SubmitButton } from '@/components/submit-button';
import { patentSortLabels, searchFields, type parsePatentSearch } from '@/lib/patents/search';
import { statusLabels } from './form-data';

export function PatentSearchForm({search,resetHref}:{
 search:ReturnType<typeof parsePatentSearch>;
 resetHref:string;
}) {
 return <form key={JSON.stringify([search.field,search.q,search.country,search.status,search.family,search.sort])} method="get" action={assetListResultsAnchor} className="search-form patent-search">{search.family && <input type="hidden" name="family" value={search.family}/>}
  <label>검색 항목<select name="field" defaultValue={search.field}>{Object.entries(searchFields).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
  <label>검색어<input type="search" name="q" maxLength={100} defaultValue={search.q} placeholder="검색어를 입력하세요"/></label>
  <label>국가 코드<input name="country" maxLength={2} minLength={2} pattern="[A-Za-z]{2}" defaultValue={search.country} placeholder="예: KR"/></label>
  <label>법적 상태<select name="status" defaultValue={search.status}><option value="">전체</option>{Object.entries(statusLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
  <label>정렬<select name="sort" defaultValue={search.sort}>{Object.entries(patentSortLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
  <div className="search-actions"><SubmitButton>검색</SubmitButton><Link href={resetHref}>초기화</Link></div>
 </form>;
}
