import { LoadError } from '@/components/load-error';
import { EmptyState } from '@/components/empty-state';
import { ConfirmSubmit } from '@/components/confirm-submit';
import Link from '@/components/navigation-link';
import { notFound } from 'next/navigation';
import { patentAccess } from '@/lib/patents/access';
import { canPerformOrganizationAction } from '@/domain/organizations/authorization';
import { isRecycleKind,maximumRecycleBatch,recycleConfirmText,recycleEntryName,recycleKinds,recyclePageSize,recycleQuery,
 recycleRestorePlan,recycleReviewQuery,recycleSelection,recycleSeoulDay,recycleTimeLeft,recycleView,
 restoredRecycleAuditHref,restoredRecycleChild,restoredRecycleParentHref,restoredRecycleTarget,validRecycleId,
 type RecyclePreview,type RecycleWorkspace } from '@/domain/recycle/workbench';
import { restoreRecord,restoreReviewed } from './actions';
import { recyclePlanSignature } from './review-plan';
import styles from './workbench.module.css';

const filterFieldStyle={width:'100%',minWidth:0,padding:'3px',font:'inherit'};
const date=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'});
const errors:Record<string,string>={
 duplicate:'같은 관할에 같은 출원번호가 이미 있어 복구할 수 없습니다.',
 linked:'연결된 특허, 패밀리 또는 평가 모델이 없어 복구할 수 없습니다.',
 gone:'복구 기한이 지났거나 이미 다른 사용자가 처리했습니다. 현재 목록을 확인해 주세요.',
 restore:'복구하지 못했습니다. 기한과 권한을 확인해 주세요.',
 selection:`목록에서 1~${maximumRecycleBatch}개 항목을 선택해 주세요.`,
 reconfirm:'점검 이후 복구 조건이 달라졌습니다. 갱신된 순서와 제외 항목을 다시 확인해 주세요.',
};
const blockReasons={
 gone:'이미 복구했거나 복구 기한이 지났습니다.',
 duplicate:'같은 관할의 출원번호가 현재 자료 또는 선택 항목에서 중복됩니다.',
 dependency:'필요한 상위 특허 또는 패밀리를 먼저 복구해야 합니다.',
 model:'연결된 평가 모델을 찾을 수 없습니다.',
 existing:'같은 레코드 ID가 현재 자료 또는 선택 항목에 이미 있습니다.',
};
const countField=(raw:unknown)=>typeof raw==='string'&&/^\d{1,2}$/.test(raw)?Math.min(Number(raw),maximumRecycleBatch):0;

export default async function RecycleBin({params,searchParams}:{
 params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>;
}){
 const {id}=await params,flags=await searchParams,{supabase,organization,canWrite,canReadValuation,accountId}=await patentAccess(id);
 if(!canWrite)notFound();
 const path=`/account/organizations/${id}/recycle-bin`,patents=`/account/organizations/${id}/patents`;
 const view=recycleView(flags);
 const restored=flags.restored==='1'||flags.batch==='1';
 const target=restored?restoredRecycleTarget(id,flags.restored_kind,flags.restored_record):null;
 const child=restored?restoredRecycleChild(flags.restored_kind,flags.restored_record):null;
 const rawSelected=Array.isArray(flags.selected)?flags.selected:typeof flags.selected==='string'?[flags.selected]:[];
 const selected=flags.review==='1'?recycleSelection(rawSelected):null;
 const showReview=flags.review==='1';
 const [{data,error},live,childLive,review,membership]=await Promise.all([
  view.invalidDates?{data:null,error:null}:supabase.rpc('registry_recycle_workspace',{
   p_org:id,p_kind:view.kind||null,p_query:view.query,p_from:view.from||null,p_to:view.to||null,
   p_urgent:view.urgent,p_expiring_order:view.sort==='expiring',p_page:view.page,
  }),
  target?supabase.from(target.table).select('id').eq('organization_id',id).eq('id',target.id).maybeSingle():null,
  child&&(child.path==='events'||canReadValuation)?supabase.from(child.table).select('asset_id').eq('organization_id',id).eq('id',child.id).maybeSingle():null,
  selected?.length?supabase.rpc('registry_recycle_preview',{p_org:id,p_ids:selected}):null,
  restored?supabase.from('organization_members').select('role,status').eq('organization_id',id).eq('user_id',accountId).maybeSingle():null,
 ]);
 const workspace=data as RecycleWorkspace|null;
 const entries=workspace?.rows??[],currentPage=workspace?.page??view.page;
 const fromPage={...view,page:currentPage};
 const serialized=recycleQuery(fromPage).toString();
 const resultsHref=(page:number)=>`${path}?${recycleQuery({...view,page})}#recycle-results`;
 const reviewHref=(ids:string[])=>`${path}?${recycleReviewQuery(new URLSearchParams(serialized),ids)}#recycle-review`;
 const parentId=childLive?.data?.asset_id;
 const actualTarget=live?.data?.id??(childLive?.data&&child?.id);
 const mayAudit=canPerformOrganizationAction(membership?.data?.role,membership?.data?.status,'audit.read');
 const [parent,receipt]=await Promise.all([
  child&&validRecycleId(parentId)?supabase.from('patent_assets').select('id').eq('organization_id',id).eq('id',parentId).maybeSingle():null,
  mayAudit&&validRecycleId(actualTarget)&&isRecycleKind(flags.restored_kind)?supabase.from('audit_logs').select('id')
   .eq('organization_id',id).eq('actor_user_id',accountId).eq('target_id',actualTarget).eq('action',`patent.${flags.restored_kind}.restored`)
   .order('occurred_at',{ascending:false}).limit(1).maybeSingle():null,
 ]);
 const restoredHref=target&&live?.data?target.href:child&&parent?.data?restoredRecycleParentHref(id,parent.data.id,child.path):null;
 const auditHref=receipt?.data?restoredRecycleAuditHref(id,flags.restored_kind,actualTarget):null;
 const reviewRows=(Array.isArray(review?.data)?review.data:[]) as RecyclePreview[];
 const plan=selected?.length&&!review?.error?recycleRestorePlan(selected,reviewRows):null;
 const signature=selected&&plan?recyclePlanSignature(id,accountId,selected,reviewRows):null;
 const now=new Date().getTime();
 const pages=Math.ceil((workspace?.total??0)/recyclePageSize);
 return <main className="auth-page"><div className="auth-card patent-card">
  <p className="eyebrow">RECYCLE BIN</p><h1>휴지통</h1>
  <p>{organization.name} · 삭제 후 30일 동안 복구 가능 · 한국 시간</p>
  <p>복구 기한이 지난 항목은 표시되지 않습니다. 기능 적용 전에 영구 삭제한 기록은 복구할 수 없습니다.</p>
  {workspace&&<nav className={styles.quick} aria-label="복구 기한 빠른 필터">
   <strong>조직 전체 3일 이내 만료 {workspace.urgentCount.toLocaleString('ko-KR')}건</strong>
   <Link href={`${path}?${recycleQuery({...view,urgent:!view.urgent,page:1})}#recycle-results`} aria-current={view.urgent?'page':undefined}>
    {view.urgent?'임박 필터 해제':'3일 이내 만료만 보기'}
   </Link>
  </nav>}
  <form key={serialized} action={path+'#recycle-results'} method="get" className={styles.filters} aria-label="휴지통 검색 조건">
   <label>레코드 종류<select style={filterFieldStyle} name="kind" defaultValue={view.kind}><option value="">전체</option>{Object.entries(recycleKinds).map(([kind,label])=><option key={kind} value={kind}>{label}</option>)}</select></label>
   <label>이름 검색<input style={filterFieldStyle} type="search" name="q" maxLength={100} defaultValue={view.query} placeholder="이름, 레코드 ID 또는 출원번호"/></label>
   <label>삭제일 시작<input style={filterFieldStyle} type="date" name="from" defaultValue={view.from}/></label>
   <label>삭제일 종료<input style={filterFieldStyle} type="date" name="to" defaultValue={view.to}/></label>
   <label>정렬<select style={filterFieldStyle} name="sort" defaultValue={view.sort}><option value="">최근 삭제순</option><option value="expiring">복구 기한 임박순</option></select></label>
   {view.urgent&&<input type="hidden" name="urgent" value="1"/>}
   <button type="submit">조건 적용</button><Link href={path+'#recycle-results'}>초기화</Link>
  </form>
  <h2 id="recycle-results" tabIndex={-1}>복구 가능 목록</h2>
  {restored&&<div className="form-message" role="status">
   {flags.batch==='1'?<p>복구 {countField(flags.completed)}건 · 점검에서 제외 {countField(flags.excluded)}건 · 처리 중 실패 또는 건너뜀 {countField(flags.failed)}건</p>:<p>레코드를 복구했습니다.</p>}
   {restoredHref&&<Link prefetch={false} href={restoredHref} target="_blank" rel="noopener noreferrer" aria-describedby="recycle-link-behavior">복구한 레코드 보기</Link>}
   {auditHref&&<Link prefetch={false} href={auditHref} target="_blank" rel="noopener noreferrer" aria-describedby="recycle-link-behavior">관련 감사 기록 보기</Link>}
   {(restoredHref||auditHref)&&<p id="recycle-link-behavior">새 탭으로 열립니다. 돌아오면 원래 휴지통 목록과 위치가 유지됩니다.</p>}
  </div>}
  {typeof flags.error==='string'&&Object.hasOwn(errors,flags.error)&&<p className="form-message" role="alert">{errors[flags.error]}</p>}
  {showReview&&<section id="recycle-review" aria-labelledby="recycle-review-heading" className={styles.review}>
   <h2 id="recycle-review-heading">복구 전 점검</h2>
   {!selected?.length?<p role="alert">{errors.selection}</p>
    :review?.error?<LoadError message="복구 가능 여부를 점검하지 못했습니다."/>
    :plan&&<>
     <p>복구 예정 {plan.ordered.length}건 · 제외 {plan.blocked.length}건. 이 단계에서는 데이터가 바뀌지 않습니다.</p>
     {plan.ordered.length>0&&<ol aria-label="복구 실행 순서">{plan.ordered.map(row=><li key={row.id}>
      {recycleEntryName(row)} · {isRecycleKind(row.kind)?recycleKinds[row.kind]:'레코드'}
      {row.dependency_kind&&<> · 선택한 상위 레코드 복구 후 실행</>}
     </li>)}</ol>}
     {plan.blocked.length>0&&<ul aria-label="복구 제외 목록">{plan.blocked.map(({id:record,reason,row})=><li key={record}>
      {row?recycleEntryName(row):'찾을 수 없는 선택 항목'} · {blockReasons[reason]}
      {reason==='dependency'&&validRecycleId(row?.dependency_archive_id)&&!selected.includes(row.dependency_archive_id)&&selected.length<maximumRecycleBatch
       &&<Link href={reviewHref([...selected,row.dependency_archive_id])}>상위 레코드도 점검</Link>}
     </li>)}</ul>}
     {signature&&plan.ordered.length>0&&<form action={restoreReviewed}>
      <input type="hidden" name="organization" value={id}/><input type="hidden" name="return_filters" value={serialized}/>
      {selected.map(record=><input key={record} type="hidden" name="selected" value={record}/>)}
      <input type="hidden" name="review_signature" value={signature}/>
      <ConfirmSubmit variant="primary" message={`위 순서대로 ${plan.ordered.length}건을 복구할까요? 제외한 항목은 복구하지 않습니다. 실제 처리 직전에도 조건을 확인합니다.`}>검토한 항목 복구</ConfirmSubmit>
     </form>}
    </>}
   <Link href={resultsHref(currentPage)}>점검 닫기</Link>
  </section>}
  {view.invalidDates?<p role="alert">유효한 삭제일을 입력하고 시작일이 종료일보다 늦지 않은지 확인해 주세요.</p>
   :error?<LoadError message="휴지통을 불러오지 못했습니다."/>:workspace&&entries.length?<>
   <p>조건에 맞는 {workspace.total.toLocaleString('ko-KR')}건 중 {((currentPage-1)*recyclePageSize+1).toLocaleString('ko-KR')}~{((currentPage-1)*recyclePageSize+entries.length).toLocaleString('ko-KR')}번째 표시</p>
   <form id="recycle-selection" action={path+'#recycle-review'} method="get" className={styles.quick}>
    {[...new URLSearchParams(serialized)].map(([key,value])=><input key={key} type="hidden" name={key} value={value}/>)}
    <input type="hidden" name="review" value="1"/>
    <button type="submit">선택 항목 점검</button><span>최대 {maximumRecycleBatch}건 · 먼저 점검한 뒤 복구합니다.</span>
   </form>
   <ul className={styles.entries} aria-label="복구 가능 레코드">{entries.map((entry,index)=>{
    const left=recycleTimeLeft(entry.expires_at,now),day=recycleSeoulDay(entry.expires_at);
    const startsDay=index===0||day!==recycleSeoulDay(entries[index-1].expires_at);
    return <li key={entry.id}>
     {startsDay&&<div role="heading" aria-level={3} className={styles.deadlineGroup}>{day} 복구 기한 · 한국 시간</div>}
     <strong>{recycleEntryName(entry)}</strong>
     <span>{isRecycleKind(entry.kind)?recycleKinds[entry.kind]:'레코드'} · 삭제 <time dateTime={entry.deleted_at}>{date.format(new Date(entry.deleted_at))}</time></span>
     <span>레코드 ID: <code>{entry.record_id}</code>{entry.application_number&&<> · 출원번호 {entry.jurisdiction||''} {entry.application_number}</>}</span>
     <span>복구 기한: <time dateTime={entry.expires_at}>{date.format(new Date(entry.expires_at))}</time> <strong className={left.urgent?styles.urgent:undefined}>{left.label}</strong></span>
     <div className={styles.controls}><label><input type="checkbox" name="selected" form="recycle-selection" value={entry.id}
      defaultChecked={selected?.includes(entry.id)} aria-label={recycleEntryName(entry)+' 복구 선택'}/> 복구 선택</label>
      <Link href={reviewHref([entry.id])} aria-label={recycleEntryName(entry)+' 사전 점검'}>사전 점검</Link>
      <form action={restoreRecord} style={{display:'block',margin:0}}><input type="hidden" name="organization" value={id}/><input type="hidden" name="record" value={entry.id}/><input type="hidden" name="return_filters" value={serialized}/>
       <ConfirmSubmit variant="primary" message={recycleConfirmText(entry)}>복구</ConfirmSubmit>
      </form>
     </div>
    </li>;
   })}</ul>
   {pages>1&&<nav className={styles.quick} aria-label="휴지통 페이지">
    {currentPage>1&&<Link href={resultsHref(currentPage-1)}>이전 페이지</Link>}
    <span>{currentPage} / {pages} 페이지</span>
    {currentPage<pages&&<Link href={resultsHref(currentPage+1)}>다음 페이지</Link>}
   </nav>}
  </>:<EmptyState title={view.kind||view.query||view.urgent||view.from||view.to?'검색 조건에 맞는 항목이 없습니다':'복구할 수 있는 항목이 없습니다'}
   description="삭제된 항목은 복구 기한 내에 이곳에서 확인할 수 있습니다." action={{href:path+'#recycle-results',label:'검색 조건 초기화'}}/>}
  <Link href={patents}>특허 자산으로</Link>
 </div></main>;
}
