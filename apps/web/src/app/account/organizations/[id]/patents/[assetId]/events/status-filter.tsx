import Link from '@/components/navigation-link';
import { SubmitButton } from '@/components/submit-button';
import { eventPageQuery } from '@/lib/patents/event-pagination';
import { statusLabels } from '../../form-data';

export function PatentEventFilter({status}:{status:string}) {
 return <form action="#legal-events" method="get" className="patent-event-filter">
  <label>이력의 당시 상태<select name="event_status" defaultValue={status}>
   <option value="">전체 상태</option>
   {Object.entries(statusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
  </select></label>
  <SubmitButton>이력 필터 적용</SubmitButton>
  {status && <Link href={eventPageQuery(1)}>이력 필터 해제</Link>}
 </form>;
}
