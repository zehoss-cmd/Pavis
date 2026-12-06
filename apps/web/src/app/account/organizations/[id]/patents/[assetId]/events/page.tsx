import { parseEventPage,parseEventStatus,parseEventListOptions,eventPageQuery,eventPageSize,eventMaxPage,eventResultCount } from '@/lib/patents/event-pagination';
import { legalEventCsv } from '@/lib/patents/event-csv';
import { LoadError } from '@/components/load-error';
import { CsvDownload } from '@/components/csv-download';
import Link from '@/components/navigation-link';
import { notFound } from 'next/navigation';
import { ConfirmSubmit } from '@/components/confirm-submit';
import { patentAccess } from '@/lib/patents/access';
import { statusLabels } from '../../form-data';
import { manageLegalEvent,saveLegalEvent } from './actions';
import { LegalEventForm } from './event-form';
import type { LegalEvent } from './form-state';
import { PatentEventFilter } from './status-filter';
import styles from './history.module.css';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export default async function LegalEvents({params,searchParams}:{
 params:Promise<{id:string;assetId:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>;
}) {
 const {id,assetId}=await params,flags=await searchParams;
 if(!uuid.test(assetId))notFound();
 const {supabase,organization,canWrite}=await patentAccess(id);
 const page=parseEventPage(flags.page),offset=(page-1)*eventPageSize,status=parseEventStatus(flags.event_status);
 const options=parseEventListOptions(flags),ascending=options.sort==='oldest';
 function makeQuery(head=false){
  let query=supabase.from('patent_legal_events').select('id,event_date,legal_status,source,verified_date,note',{count:'exact',head})
   .eq('organization_id',id).eq('asset_id',assetId);
  if(status)query=query.eq('legal_status',status);
  if(options.from)query=query.gte('event_date',options.from);
  if(options.to)query=query.lte('event_date',options.to);
  return query;
 }
 const [{data:asset,error:assetError},result]=await Promise.all([
  supabase.from('patent_assets').select('id,title').eq('organization_id',id).eq('id',assetId).maybeSingle(),
  options.invalidRange?null:makeQuery().order('event_date',{ascending}).order('id',{ascending}).range(offset,offset+eventPageSize-1),
 ]);
 if(assetError)throw new Error('특허를 불러오지 못했습니다.');
 if(!asset)notFound();
 const outside=page>1&&result?.status===416;
 const recovery=outside?await makeQuery(true):null;
 const eventError=outside?recovery?.error:result?.error;
 const count=(outside?recovery?.count:result?.count)??0;
 const events=(result?.data??[]) as LegalEvent[];
 const visible=eventResultCount(count,page,events.length);
 const hasNext=page<visible.last;
 const assetPath=`/account/organizations/${id}/patents/${assetId}`;
 const matched=Boolean(status||options.from||options.to);
 const pageHref=(target:number)=>eventPageQuery(target,status,options);
 function contextInputs(){
  return <><input type="hidden" name="page" value={page}/><input type="hidden" name="event_status" value={status}/>
   <input type="hidden" name="event_from" value={options.from}/><input type="hidden" name="event_to" value={options.to}/>
   <input type="hidden" name="event_sort" value={options.sort}/></>;
 }
 return <main className="auth-page"><Link href={assetPath} className="logo">◈ <span>PAVIS</span></Link><div className="auth-card patent-card">
  <p className="eyebrow">LEGAL STATUS HISTORY</p><h1>법적 상태 이력</h1>
  <p>{organization.name} · {asset.title}</p>
  <p>사용자가 입력한 이력이며 공식 확인 결과가 아닙니다. 이력을 추가하거나 수정해도 특허의 현재 상태는 자동 변경되지 않습니다.</p>
  {(flags.created||flags.updated||flags.deleted)&&<p className="form-message" role="status">{flags.created?'이력을 추가했습니다.':flags.updated?'이력을 수정했습니다.':'이력을 삭제했습니다. 30일 내 휴지통에서 복구할 수 있습니다.'} {matched&&'목록에는 선택한 검색 조건을 유지했습니다.'}</p>}
  {flags.error&&<p className="form-message" role="alert">이력을 처리하지 못했습니다. 입력 내용과 권한을 확인해 주세요.</p>}
  <h2 id="legal-events" tabIndex={-1}>기록된 이력</h2>
  <p>사건일 기준 {ascending?'오래된 순':'최신순'} · 페이지당 {eventPageSize}건</p>
  <PatentEventFilter key={JSON.stringify([status,options])} status={status} options={options}/>
  {options.invalidRange?<p role="alert">유효한 사건일을 입력하고 시작일이 종료일보다 늦지 않은지 확인해 주세요.</p>
   :eventError?<LoadError message="이력을 불러오지 못했습니다."/>
   :events.length?<><p>조건에 맞는 {count.toLocaleString('ko-KR')}건 · {visible.first.toLocaleString('ko-KR')}~{visible.lastVisible.toLocaleString('ko-KR')}번째 표시</p>
    <section aria-label="이력 CSV 요약" className={styles.export}>
     <CsvDownload csv={legalEventCsv(events,statusLabels)} filename={`pavis-legal-events-page-${page}.csv`} label="현재 페이지 이력 요약 CSV"/>
     <p>현재 보이는 {events.length}건의 사건일, 당시 상태, 확인일만 저장합니다. 출처와 메모는 포함되지 않습니다.</p>
    </section>
    <ul className={`audit-list ${styles.entries}`} aria-label="법적 상태 사건 목록">{events.map(event=><li key={event.id}>
     <strong><time dateTime={event.event_date}>{event.event_date}</time> · {statusLabels[event.legal_status]||'미확인'}</strong>
     <span>출처: {event.source||'미입력'} · 확인일: {event.verified_date||'미입력'}</span>
     {event.note&&<span className="legal-event-note">{event.note}</span>}
     {canWrite&&<>
      <details><summary>이력 수정</summary><LegalEventForm org={id} asset={assetId} page={page} filterStatus={status} options={options} event={event} action={saveLegalEvent}/></details>
      <form action={manageLegalEvent}><input type="hidden" name="organization" value={id}/><input type="hidden" name="asset" value={assetId}/>
       <input type="hidden" name="event" value={event.id}/><input type="hidden" name="operation" value="delete"/>{contextInputs()}
       <ConfirmSubmit message="이 상태 이력을 삭제할까요? 30일 이내 휴지통에서 복구할 수 있습니다.">이력 삭제</ConfirmSubmit>
      </form>
     </>}
    </li>)}</ul>
   </>:page>1?<p>이 페이지에 일치하는 상태 이력이 없습니다. <Link href={pageHref(visible.last)}>검색 조건을 유지한 마지막 페이지로</Link></p>
    :<p>{matched?'선택한 조건에 맞는 상태 이력이 없습니다.':'아직 등록된 상태 이력이 없습니다.'}</p>}
  {!options.invalidRange&&!eventError&&events.length>0&&(page>1||hasNext)&&<nav className="patent-pagination" aria-label="법적 상태 이력 페이지">
   {page>1&&<Link href={pageHref(page-1)}>이전</Link>}<span>{page}페이지</span>{hasNext&&<Link href={pageHref(page+1)}>다음</Link>}
  </nav>}
  {!eventError&&page===eventMaxPage&&Math.ceil(count/eventPageSize)>eventMaxPage&&<p>표시 가능한 페이지 한도입니다. 검색 조건을 좁혀 주세요.</p>}
  {canWrite&&<><h2>이력 추가</h2><LegalEventForm org={id} asset={assetId} page={page} filterStatus={status} options={options} action={saveLegalEvent}/></>}
  <Link href={assetPath}>특허 상세로</Link>
 </div></main>;
}
