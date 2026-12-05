import { notFound } from 'next/navigation';
import { patentAccess } from '@/lib/patents/access';
import { patentRegistrationContext, PatentRegistrationShell } from '../registration-methods';
import { ExternalLookup } from './external-lookup';

export default async function Page({params,searchParams}:{
 params:Promise<{id:string}>;searchParams:Promise<{return_list?:string|string[]}>
}) {
 const {id}=await params,{supabase,organization,canWrite}=await patentAccess(id);
 if(!canWrite)notFound();
 const {data,error}=await supabase.from('patent_families').select('id,name').eq('organization_id',id).order('name').limit(200);
 const {returnContext,listHref}=patentRegistrationContext(id,(await searchParams).return_list);
 return <PatentRegistrationShell org={id} organization={organization.name} current="external" listHref={listHref} returnContext={returnContext}>
  {error && <p role="status">패밀리 목록을 불러오지 못했습니다. 연결 없이 등록할 수 있습니다.</p>}
  <ExternalLookup org={id} returnContext={returnContext} families={data||[]} configured={!!process.env.KIPRIS_API_KEY} googleConfigured={!!(process.env.GOOGLE_PATENTS_PROJECT_ID&&process.env.GOOGLE_PATENTS_SERVICE_ACCOUNT_JSON)}/>
 </PatentRegistrationShell>;
}
