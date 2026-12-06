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

export type EventListOptions={from:string;to:string;sort:''|'oldest';invalidRange:boolean};
export function eventDay(value:unknown):string {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'0001-01-01')return '';
 const day=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(day)&&new Date(day).toISOString().startsWith(value+'T')?value:'';
}
export function parseEventListOptions(raw:Record<string,unknown>):EventListOptions {
 const from=eventDay(raw.event_from),to=eventDay(raw.event_to);
 return {from,to,sort:raw.event_sort==='oldest'?'oldest':'',
  invalidRange:Boolean((raw.event_from&&!from)||(raw.event_to&&!to)||(from&&to&&from>to))};
}
export function eventResultCount(count:number,page:number,displayed:number) {
 const last=Math.min(eventMaxPage,Math.max(1,Math.ceil(count/eventPageSize)));
 return {first:displayed?(page-1)*eventPageSize+1:0,lastVisible:displayed?(page-1)*eventPageSize+displayed:0,last};
}
function eventSearchParams(page:number,status:string,options?:EventListOptions) {
  const params=new URLSearchParams();
  if(status) params.set('event_status',status);
  if(options&&!options.invalidRange){
    if(options.from) params.set('event_from',options.from);
    if(options.to) params.set('event_to',options.to);
  }
  if(options?.sort) params.set('event_sort',options.sort);
  if(page>1) params.set('page',String(page));
  return params;
}

export function eventPageQuery(page: number,status='',options?:EventListOptions): string {
  return `?${eventSearchParams(page,status,options)}#legal-events`;
}

export function eventResultQuery(flag: 'created' | 'updated' | 'deleted' | 'invalid' | 'save', page: number,status='',options?:EventListOptions): string {
  const params = new URLSearchParams();
  if (flag === 'invalid' || flag === 'save') params.set('error', flag);
  else params.set(flag, '1');
  for(const [key,value] of eventSearchParams(page,status,options)) params.set(key,value);
  return `?${params.toString()}#legal-events`;
}
