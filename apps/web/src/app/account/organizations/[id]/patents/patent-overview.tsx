import { LoadError } from '@/components/load-error';
import type { patentAccess } from '@/lib/patents/access';
import type { parsePatentSearch } from '@/lib/patents/search';
import { PatentCountryOverview } from './country-overview';
import { summarizeCountries } from '@/lib/patents/country-overview';
import { PatentStatusOverview } from './status-overview';
import { patentStatuses } from '@/lib/patents/search';

export async function PatentOverview({supabase,id,search}:{
  supabase:Awaited<ReturnType<typeof patentAccess>>['supabase'];
  id:string;
  search:ReturnType<typeof parsePatentSearch>;
}) {
  const [countryResult,...statusResults]=await Promise.all([
    supabase.from('patent_assets').select('jurisdiction',{count:'exact'}).eq('organization_id',id).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(1000),
    supabase.from('patent_assets').select('id',{count:'exact',head:true}).eq('organization_id',id),
    ...patentStatuses.map(status=>supabase.from('patent_assets').select('id',{count:'exact',head:true}).eq('organization_id',id).eq('legal_status',status)),
  ]);
  const statusError=statusResults.some(result=>result.error||result.count===null);
  const statusCounts={total:statusResults[0].count??0,byStatus:Object.fromEntries(patentStatuses.map((status,index)=>[status,statusResults[index+1].count??0]))};
  return <>{(statusError?<LoadError message="특허 현황을 불러오지 못했습니다."/>:<PatentStatusOverview counts={statusCounts} search={search}/>)} {(countryResult.error||countryResult.count===null||!countryResult.data?<LoadError message="국가별 특허 현황을 불러오지 못했습니다."/>:<PatentCountryOverview countries={summarizeCountries(countryResult.data)} sampleCount={countryResult.data.length} totalCount={countryResult.count} search={search}/>)}</>;
}
