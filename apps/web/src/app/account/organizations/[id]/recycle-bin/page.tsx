import { LoadError } from '@/components/load-error';
import { EmptyState } from '@/components/empty-state';
import { ConfirmSubmit } from '@/components/confirm-submit';
import Link from '@/components/navigation-link';
import { notFound } from 'next/navigation';
import { patentAccess } from '@/lib/patents/access';
import { isRecycleKind,recycleEntryName,recycleConfirmText,recycleKinds,recycleQuery,recycleResults,recycleTimeLeft,recycleView,restoredRecycleTarget,type RecycleEntry } from '@/domain/recycle/workbench';
import { restoreRecord } from './actions';
import styles from './workbench.module.css';

const filterFieldStyle={width:'100%',minWidth:0,padding:'3px',font:'inherit'};
const date=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'});
const errors:Record<string,string>={
 duplicate:'같은 출원번호가 이미 존재해 복구할 수 없습니다.',
 linked:'연결된 특허 또는 패밀리가 없어 복구할 수 없습니다. 해당 항목을 먼저 복구해 주세요.',
 gone:'복구 기한이 지났거나 이미 다른 사용자가 처리했습니다. 현재 목록을 확인해 주세요.',
 restore:'복구하지 못했습니다. 기한과 권한을 확인해 주세요.',
};
export default async function RecycleBin({params,searchParams}:{
 params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>;
}){
 const {id}=await params,flags=await searchParams,{supabase,organization,canWrite}=await patentAccess(id);
 if(!canWrite)notFound();
 const path=`/account/organizations/${id}/recycle-bin`,patents=`/account/organizations/${id}/patents`;
 const view=recycleView(flags),serialized=recycleQuery(view).toString();
 const target=flags.restored==='1'?restoredRecycleTarget(id,flags.restored_kind,flags.restored_record):null;
 const [{data,error},live]=await Promise.all([
  supabase.rpc('registry_recycle_list',{p_org:id}),
  target?supabase.from(target.table).select('id').eq('organization_id',id).eq('id',target.id).maybeSingle():null,
 ]);
 const entries=(Array.isArray(data)?data:[]) as RecycleEntry[], visible=recycleResults(entries,view);
 const now=new Date().getTime();
 return <main className="auth-page"><div className="auth-card patent-card">
  <p className="eyebrow">RECYCLE BIN</p><h1>휴지통</h1>
  <p>{organization.name} · 삭제 후 30일 동안 복구 가능 · 한국 시간</p>
  <p>복구 기한이 지난 항목은 표시되지 않습니다. 기능 적용 전에 영구 삭제한 기록은 복구할 수 없습니다.</p>
  <form key={serialized} action={path+'#recycle-results'} method="get" className={styles.filters} aria-label="휴지통 검색 조건">
   <label>레코드 종류<select style={filterFieldStyle} name="kind" defaultValue={view.kind}><option value="">전체</option>{Object.entries(recycleKinds).map(([kind,label])=><option key={kind} value={kind}>{label}</option>)}</select></label>
   <label>이름 검색<input style={filterFieldStyle} type="search" name="q" maxLength={100} defaultValue={view.query}/></label>
   <label>정렬<select style={filterFieldStyle} name="sort" defaultValue={view.sort}><option value="">최근 삭제순</option><option value="expiring">복구 기한 임박순</option></select></label>
   <button type="submit">조건 적용</button><Link href={path+'#recycle-results'}>초기화</Link>
  </form>
  <h2 id="recycle-results" tabIndex={-1}>복구 가능 목록</h2>
  {flags.restored==='1'&&<p className="form-message" role="status">레코드를 복구했습니다. {target&&live?.data&&<Link prefetch={false} href={target.href}>복구한 레코드 보기</Link>}</p>}
  {typeof flags.error==='string'&&Object.hasOwn(errors,flags.error)&&<p className="form-message" role="alert">{errors[flags.error]}</p>}
  {error?<LoadError message="휴지통을 불러오지 못했습니다."/>:entries.length?<>
   <p>불러온 {entries.length}개 중 {visible.length}개 표시{entries.length===200?' · 최근 삭제 항목 최대 200개 범위에서 검색합니다.':''}</p>
   {visible.length?<ul className={styles.entries} aria-label="복구 가능 레코드">{visible.map(entry=>{
    const left=recycleTimeLeft(entry.expires_at,now);
    return <li key={entry.id}>
     <strong>{recycleEntryName(entry)}</strong>
     <span>{isRecycleKind(entry.kind)?recycleKinds[entry.kind]:'레코드'} · 삭제 <time dateTime={entry.deleted_at}>{date.format(new Date(entry.deleted_at))}</time></span>
     <span>복구 기한: <time dateTime={entry.expires_at}>{date.format(new Date(entry.expires_at))}</time> <strong className={left.urgent?styles.urgent:undefined}>{left.label}</strong></span>
     <form action={restoreRecord} style={{display:'block',margin:0}}><input type="hidden" name="organization" value={id}/><input type="hidden" name="record" value={entry.id}/><input type="hidden" name="return_filters" value={serialized}/>
      <ConfirmSubmit variant="primary" message={recycleConfirmText(entry)}>복구</ConfirmSubmit>
     </form>
    </li>;
   })}</ul>:<EmptyState title="검색 조건에 맞는 항목이 없습니다" description="이름이나 레코드 종류를 바꾸거나 조건을 초기화해 주세요." action={{href:path+'#recycle-results',label:'검색 조건 초기화'}}/>}
  </>:<EmptyState title="복구할 수 있는 항목이 없습니다" description="삭제된 항목은 복구 기한 내에 이곳에서 확인할 수 있습니다."/>}
  <Link href={patents}>특허 자산으로</Link>
 </div></main>;
}
