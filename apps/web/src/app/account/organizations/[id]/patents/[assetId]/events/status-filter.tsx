import Link from '@/components/navigation-link';
import { SubmitButton } from '@/components/submit-button';
import { eventPageQuery,type EventListOptions } from '@/lib/patents/event-pagination';
import { statusLabels } from '../../form-data';
import styles from './history.module.css';

export function PatentEventFilter({status,options}:{status:string;options?:EventListOptions}) {
 return <form action="#legal-events" method="get" className={`patent-event-filter ${styles.filters}`}>
  <label>이력의 당시 상태<select name="event_status" defaultValue={status}>
   <option value="">전체 상태</option>
   {Object.entries(statusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
  </select></label>
  <label>사건일 시작<input type="date" name="event_from" defaultValue={options?.from??''}/></label>
  <label>사건일 종료<input type="date" name="event_to" defaultValue={options?.to??''}/></label>
  <label>사건일 정렬<select name="event_sort" defaultValue={options?.sort??''}>
   <option value="">최신순</option><option value="oldest">오래된 순</option>
  </select></label>
  <SubmitButton>이력 필터 적용</SubmitButton>
  {(status||options?.sort||options?.from||options?.to||options?.invalidRange) && <Link href={eventPageQuery(1)}>이력 필터 해제</Link>}
 </form>;
}
