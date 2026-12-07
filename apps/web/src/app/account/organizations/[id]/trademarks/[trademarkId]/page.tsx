import Link from '@/components/navigation-link';
import { notFound } from 'next/navigation';
import { LoadError } from '@/components/load-error';
import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { patentAccess } from '@/lib/patents/access';
import { jurisdictions, markTypes, statuses, trademarkColumns, trademarkFilters, trademarkHref, uuid, type TrademarkRow } from '@/domain/trademarks/registry';
import { TrademarkForm } from '../trademark-form';
import {loadFamilyChoices} from '../family-data';
import {trademarkQualityModes} from '@/domain/trademarks/quality';
import styles from '../trademark.module.css';

const path = ['draft','filed','examination','registered'] as const;
const dateTime=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'});
export default async function TrademarkDetail({params,searchParams}:{params:Promise<{id:string;trademarkId:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const [{id,trademarkId},flags]=await Promise.all([params,searchParams]);
  if(!uuid.test(trademarkId)) notFound();
  const {supabase,organization,canWrite}=await patentAccess(id);
  const {data,error}=await supabase.from('trademark_assets').select(trademarkColumns).eq('organization_id',id).eq('id',trademarkId).maybeSingle();
  if(error) return <main className={styles.shell}><LoadError message="상표 정보를 불러오지 못했습니다."/></main>;
  if(!data) notFound();
  const record=data as TrademarkRow, base='/account/organizations/'+id+'/trademarks', f=trademarkFilters(flags);
  const viewing=trademarkHref(base+'/'+trademarkId,f), editing=viewing+(viewing.includes('?')?'&':'?')+'tab=edit';
  const isEditing=canWrite&&flags.tab==='edit';
  const familyData=isEditing?await loadFamilyChoices(supabase,id,record.family_id):null;
  const family=familyData?.selected??(!isEditing&&record.family_id?(await supabase.from('trademark_families').select('id,name').eq('organization_id',id).eq('id',record.family_id).maybeSingle()).data:null);
  return <main className={styles.shell}>
    <WorkspacePageHeader kind="trademark" context={organization.name+' / 상표'} title={record.mark_name}
      actions={<><Link className="ipf-button" href={trademarkHref(base,f)}>상표 목록</Link>{canWrite&&!isEditing&&<Link className={styles.primary} href={editing}>정보 수정</Link>}</>}>
      <dl className={styles.highlights}>
        <div><dt>레코드 식별번호</dt><dd><span data-testid="asset-record-number">{record.record_number}</span></dd></div>
        {[['관할',jurisdictions[record.jurisdiction]],['상태',statuses[record.status]],['관리번호',record.management_number],['출원번호',record.application_number],['등록번호',record.registration_number],['갱신 예정일',record.renewal_date]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v??'—'}</dd></div>)}
        <div><dt>상표패밀리</dt><dd>{family?<Link href={base+'/families?selected='+family.id}>{family.name}</Link>:record.family_id?'불러오지 못함':'연결 없음'}</dd></div>
      </dl>
    </WorkspacePageHeader>
    <section className={styles.panel} aria-label="상표 진행 상태">
      <ol className={styles.path} aria-label="상표 진행 단계">{path.map(step=><li key={step} aria-current={record.status===step?'step':undefined}>{statuses[step]}</li>)}</ol>
      {!path.some(step=>step===record.status)&&<p>현재 상태: <strong>{statuses[record.status]}</strong></p>}
    </section>
    <section className={styles.panel} aria-label="상표 상세 및 편집">
      <nav className={styles.tabs} aria-label="상표 레코드 메뉴"><Link href={viewing} aria-current={!isEditing?'page':undefined}>상세</Link>{canWrite&&<Link href={editing} aria-current={isEditing?'page':undefined}>편집</Link>}</nav>
      {f.quality&&isEditing&&<p className={styles.result}>점검 항목: <strong>{trademarkQualityModes[f.quality]}</strong></p>}
      {flags.saved==='1'&&<p role="status">상표 정보를 저장했습니다.</p>}
      {isEditing&&familyData?<>{familyData.error&&<p role="alert">패밀리 목록을 불러오지 못했습니다. 이름으로 다시 검색할 수 있습니다.</p>}<TrademarkForm org={id} record={record} filters={f} choices={familyData.items}/></>:<>
        <dl className={styles.details}>
          {[['표장 유형',markTypes[record.mark_type]],['출원인·권리자',record.owner_name],['지정상품류',record.nice_classes.join(', ')||null],['출원일',record.filing_date],['등록일',record.registration_date],['최종 수정',dateTime.format(new Date(record.updated_at))]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v??'—'}</dd></div>)}
        </dl>
        <h2>지정상품·서비스</h2><p className={styles.preLine}>{record.goods_services??'미입력'}</p>
        <h2>내부 메모</h2><p className={styles.preLine}>{record.notes??'미입력'}</p>
      </>}
    </section>
  </main>;
}
