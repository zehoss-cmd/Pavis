import { notFound } from 'next/navigation';
import Link from '@/components/navigation-link';
import { patentAccess } from '@/lib/patents/access';
import { AssetForm } from '../form';
import { patentRegistrationContext, PatentRegistrationShell } from '../registration-methods';

export default async function PatentRegister({params,searchParams}:{
 params:Promise<{id:string}>;searchParams:Promise<{return_list?:string|string[];registered?:string|string[]}>
}) {
 const {id}=await params;
 const {supabase,organization,canWrite}=await patentAccess(id);
 if(!canWrite)notFound();
 const query=await searchParams;
 const {returnContext,listHref}=patentRegistrationContext(id,query.return_list);
 const registered=typeof query.registered==='string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(query.registered) ? query.registered : null;
 const recordHref=registered ? `/account/organizations/${id}/patents/${registered}${returnContext ? `?${returnContext}` : ''}` : null;
 const {data,error}=await supabase.from('patent_families').select('id,name').eq('organization_id',id).order('name').limit(200);
 return <PatentRegistrationShell org={id} organization={organization.name} current="manual" listHref={listHref} returnContext={returnContext}>
  {error && <p role="status">패밀리 목록을 불러오지 못했습니다. 연결 없이 등록하고 특허 상세에서 연결할 수 있습니다.</p>}
  {recordHref && <p className="reg-saved" role="status">특허를 등록했습니다. <Link href={recordHref} prefetch={false}>방금 등록한 특허 보기</Link></p>}
  <AssetForm key={registered??'new'} org={id} families={data||[]} returnContext={returnContext} compactRegistration cancelHref={listHref}/>
  <p className="reg-note">새 패밀리는 <Link href={`/account/organizations/${id}/patents/families#create-family`}>패밀리 관리</Link>에서 만들 수 있습니다.</p>
 </PatentRegistrationShell>;
}
