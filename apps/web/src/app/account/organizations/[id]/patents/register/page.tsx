import { notFound } from 'next/navigation';
import Link from '@/components/navigation-link';
import { patentAccess } from '@/lib/patents/access';
import { AssetForm } from '../form';
import { patentRegistrationContext, PatentRegistrationShell } from '../registration-methods';

export default async function PatentRegister({params,searchParams}:{
 params:Promise<{id:string}>;searchParams:Promise<{return_list?:string|string[]}>
}) {
 const {id}=await params;
 const {supabase,organization,canWrite}=await patentAccess(id);
 if(!canWrite)notFound();
 const {returnContext,listHref}=patentRegistrationContext(id,(await searchParams).return_list);
 const {data,error}=await supabase.from('patent_families').select('id,name').eq('organization_id',id).order('name').limit(200);
 return <PatentRegistrationShell org={id} organization={organization.name} current="manual" listHref={listHref} returnContext={returnContext}>
  {error && <p role="status">패밀리 목록을 불러오지 못했습니다. 연결 없이 등록하고 특허 상세에서 연결할 수 있습니다.</p>}
  <AssetForm org={id} families={data||[]} returnContext={returnContext} compactRegistration cancelHref={listHref}/>
  <p className="reg-note">새 패밀리는 <Link href={`/account/organizations/${id}/patents/families#create-family`}>패밀리 관리</Link>에서 만들 수 있습니다.</p>
 </PatentRegistrationShell>;
}
