import './reference.css';
import { notFound } from 'next/navigation';
import Link from '@/components/navigation-link';
import { patentAccess } from '@/lib/patents/access';
import { ReferenceRfrForm } from './reference-rfr-form';

export default async function ReferenceValuation({params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 const {canWrite}=await patentAccess(id);
 if(!canWrite)notFound();
 return <main className="auth-page"><div className="auth-card patent-card reference-valuation">
  <Link className="asset-overview-link" href={`/account/organizations/${id}/valuations/dcf`}>금액평가로 돌아가기</Link>
  <h1>특허 로열티공제법 검토</h1>
  <ReferenceRfrForm/>
 </div></main>;
}
