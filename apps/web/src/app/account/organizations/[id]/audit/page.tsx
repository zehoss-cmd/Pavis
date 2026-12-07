import Link from '@/components/navigation-link';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { canPerformOrganizationAction } from '@/domain/organizations/authorization';
import { auditActionCategory,auditCategoryExpression,auditCursorExpression,auditDayPreset,auditEvidenceHref,auditHistoryQuery,
 auditHistoryView,auditPageSize,auditPatentExclusions,auditRecycleKind,auditSeoulDay,auditTarget,
 auditTargetTable,auditTargetTypes,auditUuid,type AuditCursor } from '@/domain/audit/history';
import styles from './history.module.css';
import { OperationPicker } from './operation-picker';

const labels: Record<string, string> = {
  'organization.created': '조직 생성',
  'organization.deleted': '조직 삭제',
  'organization.restored': '조직 복구',
  'organization.member.updated': '구성원 권한 또는 상태 변경',
  'organization.invitation.created': '구성원 초대 등록',
  'organization.invitation.revoked': '구성원 초대 취소',
  'organization.invitation.accepted': '구성원 초대 수락',
  'patent.family.created': '특허 패밀리 등록',
  'patent.family.updated': '특허 패밀리 수정',
  'patent.family.deleted': '특허 패밀리 삭제',
  'patent.family.restored': '특허 패밀리 복구',
  'trademark.family.created': '상표패밀리 등록',
  'trademark.family.updated': '상표패밀리 수정',
  'trademark.asset.created': '상표 자산 등록',
  'trademark.asset.updated': '상표 자산 수정',
  'patent.asset.created': '특허 자산 등록',
  'patent.asset.updated': '특허 자산 수정',
  'patent.asset.deleted': '특허 자산 삭제',
  'patent.asset.restored': '특허 자산 복구',
  'patent.followup.created': '특허 후속 업무 추가',
  'patent.followup.updated': '특허 후속 업무 수정',
  'patent.followup.completed': '특허 후속 업무 완료',
  'patent.followup.reopened': '특허 후속 업무 다시 열기',
  'patent.followup.removed': '특허 후속 업무 삭제',
  'patent.legal_event.created': '법적 상태 이력 추가',
  'patent.legal_event.updated': '법적 상태 이력 수정',
  'patent.legal_event.deleted': '법적 상태 이력 삭제',
  'patent.legal_event.restored': '법적 상태 이력 복구',
  'patent.portfolio.created': '포트폴리오 생성',
  'patent.portfolio.updated': '포트폴리오 수정',
  'patent.portfolio.deleted': '포트폴리오 삭제',
  'patent.portfolio.restored': '포트폴리오 복구',
  'patent.portfolio.asset.added': '포트폴리오 특허 연결',
  'patent.portfolio.asset.removed': '포트폴리오 특허 연결 해제',
  'product.patent.contribution_updated': '제품·특허 기여율 변경',
  'marketplace.listing.draft_saved': '거래 게시물 초안 저장',
  'marketplace.listing.published': '거래 게시 승인',
  'marketplace.listing.withdrawn': '거래 게시 중단',
  'marketplace.listing.auto_withdrawn': '특허 정보 변경으로 거래 게시 자동 중단',
};
const operationalLabels:Record<string,string>={
 'product.insert':'제품 등록','product.update':'제품 정보 수정','product.delete':'제품 삭제',
 'patent.product.restored':'제품 복구','product.patent.linked':'제품·특허 연결','product.patent.unlinked':'제품·특허 연결 해제',
 'product.revenue.review_requested':'매출 검토 요청','product.revenue.reviewed':'매출 검토 완료',
 'product.revenue.needs_info':'매출 보완 요청','patent.valuation.restored':'가치평가 복구',
 'patent.royalty_dcf.restored':'로열티 금액평가 복구',
 'valuation.created':'가치평가 등록','valuation.updated':'가치평가 수정','valuation.finalized':'가치평가 확정','valuation.deleted':'가치평가 삭제',
 'valuation.dcf.created':'로열티 금액평가 등록','valuation.dcf.updated':'로열티 금액평가 수정',
 'valuation.dcf.finalized':'로열티 금액평가 확정','valuation.dcf.deleted':'로열티 금액평가 삭제',
};
const formatter=new Intl.DateTimeFormat('ko-KR',{timeStyle:'short',timeZone:'Asia/Seoul'});
const operationOptions=Object.entries({...labels,...operationalLabels}).flatMap(([action,label])=>{
 const category=auditActionCategory(action);
 return category?[{action,label,category}]:[];
});
const roles: Record<string, string> = {admin:'관리자',ip_manager:'IP 관리자',analyst:'평가 담당자',licensing_manager:'라이선싱 담당자',viewer:'조회자'};
const statuses: Record<string, string> = {active:'활성',inactive:'비활성'};
type Member = { user_id: string; email: string | null };

export default async function AuditPage({params,searchParams}:{
 params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>;
}) {
 const {id}=await params;
 if(!auditUuid.test(id))notFound();
 const supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect('/login');
 const {data:membership}=await supabase.from('organization_members').select('role,status').eq('organization_id',id).eq('user_id',user.id).maybeSingle();
 if(!canPerformOrganizationAction(membership?.role,membership?.status,'audit.read'))notFound();
 const view=auditHistoryView(await searchParams),path=`/account/organizations/${id}/audit`;
 const ascending=view.cursor?.direction==='newer';
 function filteredHistory(head=false) {
  let history=supabase.from('audit_logs').select('id,actor_user_id,action,target_id,occurred_at,previous_role,new_role,previous_status,new_status',
   {head,count:head?'exact':undefined}).eq('organization_id',id);
  if(view.category){
   history=history.or(auditCategoryExpression(view.category));
   if(view.category==='patent')history=history.not('action','in',auditPatentExclusions);
  }
  if(view.action)history=history.eq('action',view.action);
  if(view.target)history=history.eq('target_id',view.target);
  if(view.actor)history=view.actor==='system'?history.is('actor_user_id',null):history.eq('actor_user_id',view.actor);
  if(view.fromTime)history=history.gte('occurred_at',view.fromTime);
  if(view.toExclusive)history=history.lt('occurred_at',view.toExclusive);
  return history;
 }
 const invalid=view.invalidDates||view.invalidTarget;
 const history=filteredHistory();
 if(view.cursor)history.or(auditCursorExpression(view.cursor));
 const [{data:organization},historyResult,memberResult,countResult]=await Promise.all([
  supabase.from('organizations').select('name').eq('id',id).maybeSingle(),
  invalid?null:history.order('occurred_at',{ascending}).order('id',{ascending}).limit(auditPageSize+1),
  supabase.rpc('list_organization_members',{p_org:id}),
  invalid?null:filteredHistory(true),
 ]);
 if(!organization)notFound();
 const fetched=historyResult?.data??[];
 const entries=fetched.slice(0,auditPageSize);
 if(ascending)entries.reverse();
 const members=(memberResult.data??[]) as Member[];
 const memberById=new Map(members.map(member=>[member.user_id,member.email]));
 const memberName=(actor:string|null)=>actor===user.id?'나':actor?(memberById.get(actor)||`계정 ${actor.slice(-8)}`):'시스템';
 const targets=new Map(await Promise.all(auditTargetTypes.map(async kind=>{
  const ids=[...new Set(entries.filter(entry=>auditTarget(entry.action)===kind&&auditUuid.test(entry.target_id)).map(entry=>entry.target_id))];
  if(!ids.length)return [kind,new Set<string>()] as const;
  const {data,error}=await supabase.from(auditTargetTable(kind)).select('id').eq('organization_id',id).in('id',ids);
  return [kind,error?null:new Set((data??[]).map(row=>row.id))] as const;
 })));
 const mightBeRemoved=entries.some(entry=>{
  const kind=auditTarget(entry.action);
  return auditRecycleKind(entry.action,kind)&&(!kind||!targets.get(kind)?.has(entry.target_id));
 });
 // The existing RPC rechecks active scope independently and returns recoverable items only.
 // Its snapshot names, which we do not need, are never rendered.
 const recycle=mightBeRemoved?await supabase.rpc('registry_recycle_list',{p_org:id}).select('kind,record_id'):null;
 const recycleItems=Array.isArray(recycle?.data)?recycle.data:[];
 const canRecover=new Set<string>(recycleItems.map(item=>item.kind+':'+item.record_id));
 const count=countResult?.error?null:countResult?.count;
 const today=new Date();
 const resultCursor=(direction:AuditCursor['direction'],entry:typeof entries[number])=>path+auditHistoryQuery(view,{direction,time:entry.occurred_at,id:entry.id});
 const moreOlder=ascending?!!view.cursor:fetched.length>auditPageSize;
 const moreNewer=ascending?fetched.length>auditPageSize:!!view.cursor;
 const failed=!!historyResult?.error;
 return <main className="auth-page"><div className="auth-card patent-card">
  <p className="eyebrow">AUDIT HISTORY</p><h1>활동 이력</h1>
  <p>{organization.name} · 조직 운영 이력 · 한국 시간</p>
  <p>조직과 자산의 주요 작업을 확인합니다. 이 화면은 개별 레코드의 열람 내역을 집계하지 않습니다.</p>
  <nav className={styles.paging} aria-label="활동 이력 빠른 기간">
   {([7,30] as const).map(days=>{
    const range=auditDayPreset(days,today);
    return <Link key={days} aria-current={view.from===range.from&&view.to===range.to?'page':undefined}
     href={path+auditHistoryQuery({...view,...range})}>최근 {days}일</Link>;
   })}
  </nav>
  <form key={auditHistoryQuery(view)} className={styles.filters} action={path} method="get">
   <OperationPicker category={view.category} selected={view.action} operations={operationOptions}/>
   <label>실행 계정<select name="actor" defaultValue={view.actor} disabled={!!memberResult.error}>
    <option value="">모든 계정</option><option value="system">시스템</option>
    {view.actor&&view.actor!=='system'&&!memberById.has(view.actor)&&<option value={view.actor}>{memberName(view.actor)}</option>}
    {members.map(member=><option value={member.user_id} key={member.user_id}>{memberName(member.user_id)}</option>)}</select></label>
   <label>대상 ID (UUID)<input name="target" type="text" defaultValue={view.target} autoComplete="off" maxLength={36} spellCheck={false}/></label>
   <label>시작일<input type="date" name="from" defaultValue={view.from}/></label>
   <label>종료일<input type="date" name="to" defaultValue={view.to}/></label>
   <button type="submit">조건 적용</button><Link href={path}>초기화</Link>
  </form>
  <p id="audit-link-behavior">기록에서 레코드를 열면 새 탭에 표시됩니다. 이 화면의 검색 조건과 위치는 그대로 유지됩니다.</p>
  <form className={styles.jump} action={path} method="get">
   {view.category&&<input type="hidden" name="kind" value={view.category}/>}
   {view.action&&<input type="hidden" name="operation" value={view.action}/>}
   {view.actor&&<input type="hidden" name="actor" value={view.actor}/>}
   {view.target&&<input type="hidden" name="target" value={view.target}/>}
   <label>날짜로 이동<input type="date" name="jump" required/></label>
   <button type="submit">해당 날짜 보기</button>
  </form>
  {memberResult.error&&<p role="status">계정 선택 목록을 불러오지 못했습니다. 활동은 계속 확인할 수 있습니다.</p>}
  {view.invalidTarget?<p role="alert">대상 ID는 정확한 UUID를 입력해 주세요.</p>
   :view.invalidDates?<p role="alert">유효한 날짜를 입력하고 시작일이 종료일보다 늦지 않은지 확인해 주세요.</p>
   :failed?<p className="form-message" role="alert">이력을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
   :entries.length?<><p>{count!=null&&<>조건에 맞는 전체 {count.toLocaleString('ko-KR')}건 · </>}이 화면에 {entries.length}건 표시</p>
     <ol className={styles.entries} aria-label="조직 활동 기록">{entries.map((entry,index)=>{
      const kind=auditTarget(entry.action);
      const existing=kind?targets.get(kind):null;
      const href=kind&&existing?.has(entry.target_id)?auditEvidenceHref(id,kind,entry.target_id,entry.action):null;
      const restoreKind=auditRecycleKind(entry.action,kind);
      const recoverable=restoreKind&&canRecover.has(restoreKind+':'+entry.target_id);
      const date=auditSeoulDay(entry.occurred_at);
      const startsDay=index===0||date!==auditSeoulDay(entries[index-1].occurred_at);
      return <li key={entry.id}>
       {startsDay&&<div role="heading" aria-level={2} className={styles.day}>{date} · 한국 시간</div>}
       <strong>{labels[entry.action]||operationalLabels[entry.action]||'기타 조직 활동'}</strong>
       <span>{memberName(entry.actor_user_id)}{entry.action==='organization.member.updated'? ` · 대상: ${memberName(entry.target_id)}`:''}</span>
       {entry.action==='organization.member.updated'&&(entry.previous_role&&entry.new_role&&entry.previous_status&&entry.new_status
        ?<span>{entry.previous_role!==entry.new_role&&`역할: ${roles[entry.previous_role]||'알 수 없음'} → ${roles[entry.new_role]||'알 수 없음'} `}
          {entry.previous_status!==entry.new_status&&`상태: ${statuses[entry.previous_status]||'알 수 없음'} → ${statuses[entry.new_status]||'알 수 없음'}`}</span>
        :<span>변경 상세 기록이 없는 이전 이력입니다.</span>)}
       <time dateTime={entry.occurred_at}>{formatter.format(new Date(entry.occurred_at))}</time>
       {href?<Link className={styles.recordLink} href={href} target="_blank" rel="noopener noreferrer" aria-describedby="audit-link-behavior" prefetch={false}>관련 레코드 보기</Link>
        :recoverable?<><span>휴지통에 있는 레코드입니다.</span><Link className={styles.recordLink} href={`/account/organizations/${id}/recycle-bin`} target="_blank" rel="noopener noreferrer" prefetch={false}>휴지통 보기 (새 탭)</Link></>
        :restoreKind&&!kind?<span>이 작업에서 삭제되었습니다. 현재 복구 가능 목록에서는 확인되지 않습니다.</span>
        :kind&&existing&&!existing.has(entry.target_id)?<span>현재 관련 레코드를 찾을 수 없습니다.</span>:null}
      </li>;
     })}</ol>
     {(moreOlder||moreNewer)&&<nav className={styles.paging} aria-label="조직 활동 이력 페이지">
      {moreNewer&&<><Link href={path+auditHistoryQuery(view)}>최신부터</Link><Link href={resultCursor('newer',entries[0])}>더 최근 기록</Link></>}
      {moreOlder&&<Link href={resultCursor('older',entries[entries.length-1])}>더 이전 기록</Link>}
     </nav>}
    </>:<p>조건에 맞는 활동 기록이 없습니다. {view.cursor&&<Link href={path+auditHistoryQuery(view)}>최신부터 보기</Link>}</p>}
  <Link href={`/account/organizations/${id}`}>조직 관리로</Link>
 </div></main>;
}
