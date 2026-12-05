import { patentStatuses } from './search.ts';

export const eventPageSize = 25;
export const eventMaxPage = 1000;

export function parseEventPage(value: unknown): number {
  if (typeof value !== 'string' || !/^[1-9]\d{0,3}$/.test(value)) return 1;
  return Math.min(Number(value), eventMaxPage);
}

export function parseEventStatus(value: unknown) {
  return typeof value==='string' && patentStatuses.some(status=>status===value) ? value : '';
}

function eventSearchParams(page:number,status:string) {
  const params=new URLSearchParams();
  if(status) params.set('event_status',status);
  if(page>1) params.set('page',String(page));
  return params;
}

export function eventPageQuery(page: number,status=''): string {
  return `?${eventSearchParams(page,status)}#legal-events`;
}

export function eventResultQuery(flag: 'created' | 'updated' | 'deleted' | 'invalid' | 'save', page: number,status=''): string {
  const params = new URLSearchParams();
  if (flag === 'invalid' || flag === 'save') params.set('error', flag);
  else params.set(flag, '1');
  for(const [key,value] of eventSearchParams(page,status)) params.set(key,value);
  return `?${params.toString()}#legal-events`;
}
