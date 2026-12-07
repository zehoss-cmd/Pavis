import Link from '@/components/navigation-link';
import { notFound } from 'next/navigation';
import { patentAccess } from '@/lib/patents/access';
import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { TrademarkForm } from '../trademark-form';
import styles from '../trademark.module.css';

export default async function NewTrademark({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  const {organization,canWrite}=await patentAccess(id);
  if(!canWrite) notFound();
  return <main className={styles.shell}>
    <WorkspacePageHeader kind="trademark" context={organization.name+' / 상표'} title="상표 등록"
      description="같은 표장이라도 관할별 출원·등록 정보를 별도 레코드로 저장합니다."
      actions={<Link className="ipf-button" href={'/account/organizations/'+id+'/trademarks'}>상표 목록</Link>}/>
    <section className={styles.panel} aria-label="신규 상표 정보"><TrademarkForm org={id}/></section>
  </main>;
}
