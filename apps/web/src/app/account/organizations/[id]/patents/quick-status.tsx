import Link from '@/components/navigation-link';
import { assetListResultsAnchor } from '@/components/asset-list-results';
import { patentPageQuery, type parsePatentSearch } from '@/lib/patents/search';

const options=[['','전체 상태'],['pending','출원 중'],['granted','등록'],['expired','만료']] as const;

export function PatentQuickStatus({search}:{search:ReturnType<typeof parsePatentSearch>}) {
 return <nav aria-label="법적 상태 빠른 필터" className="patent-quick-status">
  <span>법적 상태</span>
  {options.map(([status,label])=><Link key={status} aria-current={status===search.status?'true':undefined}
   href={patentPageQuery({...search,status},1)+assetListResultsAnchor} prefetch={false}>{label}</Link>)}
 </nav>;
}
