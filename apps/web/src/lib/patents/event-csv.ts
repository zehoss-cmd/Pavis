import {eventDay,parseEventStatus} from './event-pagination.ts';

type SummaryRow={event_date:string;legal_status:string;verified_date:string|null};
export function legalEventCsv(rows:SummaryRow[],labels:Readonly<Record<string,string>>) {
 // Strict public-model fields only; neither the free-text source/note nor any identifier is serialized.
 const field=(value:string)=>'"'+value.replaceAll('"','""')+'"';
 const records=rows.map(row=>[
   eventDay(row.event_date),
   labels[parseEventStatus(row.legal_status)]??'미확인',
   eventDay(row.verified_date),
 ]);
 return '\uFEFF'+[['사건일','당시 상태','확인일'],...records].map(row=>row.map(field).join(',')).join('\r\n')+'\r\n';
}
