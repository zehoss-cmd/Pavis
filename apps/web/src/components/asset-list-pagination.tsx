import Link from './navigation-link';
import { assetListResultsAnchor } from './asset-list-results';

export function AssetListPagination({path,label,page,last,pageQuery}:{
 path:string;
 label:string;
 page:number;
 last:number;
 pageQuery:(page:number)=>string;
}) {
 const href=(number:number)=>pageQuery(number)+assetListResultsAnchor;
 return <nav className="patent-pagination" aria-label={label}>
  {page>1 && <Link href={href(1)}>첫 페이지</Link>}
  {page>1 && <Link rel="prev" href={href(page-1)}>이전</Link>}
  <span aria-current="page">{page} / {last}페이지</span>
  {page<last && <Link rel="next" href={href(page+1)}>다음</Link>}
  {page<last && <Link href={href(last)}>마지막 페이지</Link>}
  <form method="get" action={path+assetListResultsAnchor} className="patent-actions asset-page-jump">
   {[...new URLSearchParams(pageQuery(1))].map(([name,value])=>
    <input key={name} type="hidden" name={name} value={value}/>)}
   <label>페이지 번호 <input key={page} name="page" type="number" inputMode="numeric"
    min={1} max={last} step={1} required defaultValue={page}/></label>
   <button type="submit">이동</button>
  </form>
 </nav>;
}
