import Link from '@/components/navigation-link';
import { catalogHref, catalogModes, categories, publicRights, type CatalogFilters } from '@/domain/marketplace/listings';

export function CatalogFiltersView({filters}:{filters:CatalogFilters}){
 return <form className="market-filters" action="/account/marketplace" method="get" aria-label="거래 조건">
  <label>기술 분야<select name="category" defaultValue={filters.category??''}><option value="">전체 분야</option>{Object.entries(categories).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
  <label>거래 형태<select name="mode" defaultValue={filters.mode??''}><option value="">전체 형태</option>{Object.entries(catalogModes).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
  <label>권리 상태<select name="rights" defaultValue={filters.rights??''}><option value="">전체 상태</option>{Object.entries(publicRights).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
  <div><button type="submit">조건 적용</button>{(filters.category||filters.mode||filters.rights)&&<Link href="/account/marketplace">조건 초기화</Link>}</div>
 </form>;
}

export function CatalogPagination({filters,hasNext}:{filters:CatalogFilters;hasNext:boolean}){
 return filters.page>1||hasNext?<nav className="market-pagination" aria-label="거래 목록 페이지">
  {filters.page>1&&<Link href={catalogHref(filters,filters.page-1)}>이전 페이지</Link>}
  <span aria-current="page">{filters.page}페이지</span>
  {hasNext&&<Link href={catalogHref(filters,filters.page+1)}>다음 페이지</Link>}
 </nav>:null;
}
