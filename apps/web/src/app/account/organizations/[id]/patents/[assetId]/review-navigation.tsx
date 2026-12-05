import Link from '@/components/navigation-link';
import { pageSize, patentPageQuery, type parsePatentSearch } from '@/lib/patents/search';
import type { patentReviewNeighbors } from '@/lib/patents/review-window';

export function PatentReviewNavigation({path,search,neighbors}:{
 path:string; search:ReturnType<typeof parsePatentSearch>; neighbors:NonNullable<ReturnType<typeof patentReviewNeighbors>>;
}) {
 function href(id:string,position:number) {
  const query=patentPageQuery(search,Math.ceil(position/pageSize)).slice(1);
  return `${path}/${id}?${new URLSearchParams({return_list:query})}`;
 }
 return <nav className="patent-review-nav" aria-label="특허 검색 결과 순회">
  <span>검색 결과 {neighbors.position.toLocaleString('ko-KR')}번째</span>
  <div>
   {neighbors.previous ? <Link className="ipf-button" prefetch={false} href={href(neighbors.previous,neighbors.position-1)}>이전 특허</Link> : <span className="ipf-button" aria-disabled="true">이전 특허</span>}
   {neighbors.next ? <Link className="ipf-button" prefetch={false} href={href(neighbors.next,neighbors.position+1)}>다음 특허</Link> : <span className="ipf-button" aria-disabled="true">다음 특허</span>}
  </div>
 </nav>;
}
