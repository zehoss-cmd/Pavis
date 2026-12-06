export const reviewHistoryPageSize=25;
export const reviewHistoryMaxPage=1000;
export function reviewHistoryPage(value:unknown):number {
 if(typeof value!=='string'||!/^[1-9]\d{0,3}$/.test(value))return 1;
 return Math.min(Number(value),reviewHistoryMaxPage);
}
export function reviewStatusLabel(status:string):string {
 return ({not_requested:'검토 요청 전',pending:'검토 대기',reviewed:'운영자 검토 완료',needs_info:'추가 자료 요청',superseded:'변경으로 검토 종료'} as Record<string,string>)[status]||'상태 확인 필요';
}
export function reviewAppliesToCurrent(reviewRevision:number,currentRevision:number):boolean {
 return reviewRevision===currentRevision;
}

export function isSelfReview(requesterId:string,reviewerId:string|null):boolean {return reviewerId!==null&&requesterId===reviewerId;}

export const revenueReviewHistoryStatuses=['pending','reviewed','needs_info','superseded'] as const;
export type RevenueReviewHistoryStatus=typeof revenueReviewHistoryStatuses[number];
export function revenueReviewHistoryStatus(value:unknown):RevenueReviewHistoryStatus|'' {
 return revenueReviewHistoryStatuses.find(status=>value===status)??'';
}
export function revenueReviewHistoryParams(context:URLSearchParams,year:number|null,status:RevenueReviewHistoryStatus|'',page=1) {
 const params=new URLSearchParams(context);
 // The review criteria must not come from product-list return context.
 for(const key of ['year','status','page'])params.delete(key);
 if(year!==null)params.set('year',String(year));
 if(status)params.set('status',status);
 if(page>1)params.set('page',String(page));
 return params;
}
export function revenueReviewLastPage(count:number) {
 return Math.min(reviewHistoryMaxPage,Math.max(1,Math.ceil(count/reviewHistoryPageSize)));
}
const money=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2});
export type RevenueReviewSnapshot={name:string;revenue_year:number|null;revenue_amount:number|null;revenue_currency:string|null};
export function revenueReviewSnapshotDifference(previous:RevenueReviewSnapshot,current:RevenueReviewSnapshot) {
 const rows=[
  {label:'제품명',before:previous.name,after:current.name,format:(value:string|number|null)=>value??'미입력'},
  {label:'매출 기준연도',before:previous.revenue_year,after:current.revenue_year,format:(value:string|number|null)=>value===null?'미입력':value+'년'},
  {label:'매출액',before:previous.revenue_amount,after:current.revenue_amount,format:(value:string|number|null)=>typeof value==='number'?money.format(value):'미입력'},
  {label:'매출 통화',before:previous.revenue_currency,after:current.revenue_currency,format:(value:string|number|null)=>value??'미입력'},
 ];
 return rows.map(({label,before,after,format})=>({label,before:format(before),after:format(after),changed:!Object.is(before,after)}));
}
export function filterAnnualRevenueYears<T extends {revenue_year:number}>(rows:readonly T[],start:number|null,end:number|null) {
 if(start!==null&&end!==null&&start>end)return {invalid:true,rows:[] as T[]};
 return {invalid:false,rows:rows.filter(row=>(start===null||row.revenue_year>=start)&&(end===null||row.revenue_year<=end))};
}
