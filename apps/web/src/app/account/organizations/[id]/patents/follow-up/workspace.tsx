import Link from '@/components/navigation-link';
import { ConfirmSubmit } from '@/components/confirm-submit';
import { SubmitButton } from '@/components/submit-button';
import { followupDueLabel,followupKinds,followupQuery,type Followup,type readFollowupQuery } from '@/domain/patents/follow-up';

type Action=(data:FormData)=>Promise<void>;
type View=ReturnType<typeof readFollowupQuery>;
const buckets={open:'진행 중',overdue:'기한 경과',today:'오늘 예정',done:'완료'} as const;

function TaskFields({task}:{task?:Followup}){
 return <div className="follow-fields">
  <label>업무 이름<input name="title" maxLength={120} required defaultValue={task?.title}/></label>
  <label>업무 유형<select name="kind" defaultValue={task?.kind??'verification'}>{Object.entries(followupKinds).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
  <label>내부 확인 예정일<input name="due_date" type="date" required min="1900-01-01" max="2199-12-31" defaultValue={task?.due_date}/></label>
 </div>;
}
export function FollowupWorkspace({base,record,href,today,view,counts,rows,canWrite,create,change,hasNext}:{
 base:string;record:boolean;href:string;today:string;view:View;counts:{open:number|null;overdue:number|null;today:number|null;done:number|null};
 rows:Followup[];canWrite:boolean;create?:Action;change:Action;hasNext:boolean;
}){
 const hidden=(task:Followup,op:string)=><>
  <input type="hidden" name="task" value={task.id}/><input type="hidden" name="revision" value={task.updated_at}/>
  <input type="hidden" name="view" value={followupQuery(view).slice(1)}/><input type="hidden" name="operation" value={op}/>
 </>;
 return <>
  <p>기준일 {today} (한국 시간). 직접 입력한 내부 확인 예정일입니다. 법정기한 계산·알림이나 외부 공유는 하지 않습니다.</p>
  {canWrite&&create&&<details className="follow-panel" id="create-follow-up"><summary>후속 업무 추가</summary>
   <form action={create}><input type="hidden" name="view" value={followupQuery(view).slice(1)}/><TaskFields/><SubmitButton pendingLabel="추가 중…">업무 추가</SubmitButton></form>
  </details>}
  {record&&!canWrite&&<p>업무 추가·수정은 조직 관리자와 IP 관리자만 할 수 있습니다.</p>}
  <nav className="follow-counts" aria-label="후속 업무 보기">
   {(Object.keys(buckets) as (keyof typeof buckets)[]).map(bucket=><Link key={bucket} className="follow-panel" href={href+followupQuery({...view,bucket},1)} aria-current={view.bucket===bucket?'page':undefined}>
    {buckets[bucket]} <strong>{counts[bucket]===null?'확인 불가':counts[bucket]+'건'}</strong>
   </Link>)}
  </nav>
  <form className="follow-filter" method="get" action={href} key={followupQuery(view,1)}>
   <input type="hidden" name="bucket" value={view.bucket}/>
   <label>업무 유형 필터<select name="kind" defaultValue={view.kind}><option value="">전체 유형</option>{Object.entries(followupKinds).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
   <button type="submit">유형 적용</button>{view.kind&&<Link href={href+followupQuery({...view,kind:''},1)}>유형 초기화</Link>}
  </form>
  <p>상단 건수는 유형 선택과 관계없이 이 범위의 전체 업무 기준입니다.</p>
  <section aria-label="후속 업무 목록">
   {rows.length===0?<div className="follow-panel"><p>{view.page>1?'이 페이지에는 업무가 없습니다.':view.kind?'이 유형에 해당하는 업무가 없습니다.':'이 보기에 표시할 업무가 없습니다.'}</p>
    {view.page>1?<Link href={href+followupQuery(view,1)}>첫 페이지로</Link>:view.kind?<Link href={href+followupQuery({...view,kind:''},1)}>모든 유형 보기</Link>:null}</div>:
    <ul className="follow-items">{rows.map(task=><li className="follow-panel" key={task.id}>
     <div className="follow-heading"><h3>{task.title}</h3><span data-late={task.status==='open'&&task.due_date<today}>{task.status==='done'?'완료':followupDueLabel(task.due_date,today)}</span></div>
     <p>{followupKinds[task.kind]} · <time dateTime={task.due_date}>{task.due_date}</time></p>
     {!record&&<Link href={base+'/'+task.asset_id+'/follow-up'}>특허별 업무 열기: {task.assetTitle??'특허 기록'}</Link>}
     {canWrite&&<div className="follow-actions">
      <form action={change}>{hidden(task,task.status==='open'?'done':'open')}<SubmitButton>{task.status==='open'?'완료 처리':'다시 열기'}</SubmitButton></form>
      {record&&<details><summary>수정 또는 삭제</summary>
       <form action={change}>{hidden(task,'edit')}<TaskFields task={task}/><SubmitButton>변경 저장</SubmitButton></form>
       <form action={change}>{hidden(task,'remove')}<ConfirmSubmit message="이 후속 업무를 영구 삭제할까요? 상태·기한 기록은 복구할 수 없습니다. 특허 기록은 삭제되지 않습니다.">업무 삭제</ConfirmSubmit></form>
      </details>}
     </div>}
    </li>)}</ul>}
  </section>
  {(view.page>1||hasNext)&&<nav className="follow-pagination" aria-label="후속 업무 페이지">
   {view.page>1&&<Link href={href+followupQuery(view,view.page-1)}>이전 페이지</Link>}<span aria-current="page">{view.page}페이지</span>
   {hasNext&&<Link href={href+followupQuery(view,view.page+1)}>다음 페이지</Link>}
  </nav>}
 </>;
}
