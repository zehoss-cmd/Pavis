import Link from '@/components/navigation-link';
import { notFound } from 'next/navigation';
import { patentAccess } from '@/lib/patents/access';
import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { TrademarkForm } from '../trademark-form';
import {loadFamilyChoices} from '../family-data';
import {trademarkFilters} from '@/domain/trademarks/registry';
import styles from '../trademark.module.css';

export default async function NewTrademark({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const [{id},flags]=await Promise.all([params,searchParams]);
  const {supabase,organization,canWrite}=await patentAccess(id);
  if(!canWrite) notFound();
  const filters=trademarkFilters(flags);
  const families=await loadFamilyChoices(supabase,id,filters.family);
  return <main className={styles.shell}>
    <WorkspacePageHeader kind="trademark" context={organization.name+' / 상표'} title="상표 등록"
      description="같은 표장이라도 관할별 출원·등록 정보를 별도 레코드로 저장합니다."
      actions={<Link className="ipf-button" href={'/account/organizations/'+id+'/trademarks'}>상표 목록</Link>}/>
    <section className={styles.panel} aria-label="신규 상표 정보">{families.error?<p role="alert">패밀리 목록을 불러오지 못했습니다. 패밀리 이름으로 다시 검색할 수 있습니다.</p>:filters.family&&!families.selected?<p role="alert">요청한 패밀리를 찾을 수 없어 선택하지 않았습니다.</p>:null}<TrademarkForm org={id} choices={families.items} initialFamily={families.selected?.id} filters={families.selected?filters:undefined}/></section>
  </main>;
}
