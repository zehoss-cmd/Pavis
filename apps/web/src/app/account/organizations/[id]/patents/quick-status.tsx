'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { assetListResultsAnchor } from '@/components/asset-list-results';
import { patentPageQuery, type parsePatentSearch } from '@/lib/patents/search';
import { statusLabels } from './form-data';

export function PatentQuickStatus({search}:{search:ReturnType<typeof parsePatentSearch>}) {
 const router=useRouter();
 const [pending,startTransition]=useTransition();
 return <div className="patent-quick-status" aria-busy={pending}>
  <label>법적 상태 빠른 필터
   <select name="quick_status" value={search.status} disabled={pending} onChange={event=>{
    const status=event.currentTarget.value;
    startTransition(()=>router.push(patentPageQuery({...search,status},1)+assetListResultsAnchor));
   }}>
    <option value="">전체 상태</option>
    {Object.entries(statusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
   </select>
  </label>
 </div>;
}
