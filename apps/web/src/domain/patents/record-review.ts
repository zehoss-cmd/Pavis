export const recordReviewGroups={identifiers:'특허번호',dates:'날짜',participants:'권리자·발명자',evidence:'확인 근거'} as const;
export type RecordReviewGroup=keyof typeof recordReviewGroups;
export function recordReviewGroup(field:string):RecordReviewGroup {
 if(['application_number','publication_number','registration_number'].includes(field))return 'identifiers';
 if(field==='priority_date'||field==='filing_date')return 'dates';
 if(field==='rights_holder'||field==='inventors')return 'participants';
 return 'evidence';
}
function searchKey(value:string){return value.normalize('NFC').trim().toLowerCase();}
export function matchingReviewFields<T extends {field:string;label:string;value:string}>(
 fields:T[],query:string,group:RecordReviewGroup|'',filledOnly:boolean,
) {
 const key=searchKey(query).slice(0,100);
 return fields.filter(({field,label,value})=>(!group||recordReviewGroup(field)===group)&&(!filledOnly||!!value)
  &&(!key||searchKey(label).includes(key)||searchKey(value).includes(key)));
}
const seoul=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'});
function seoulDate(now:number){
 const parts=seoul.formatToParts(new Date(now));
 return ['year','month','day'].map(kind=>parts.find(part=>part.type===kind)?.value).join('-');
}
export function verificationReview(verifiedDate:unknown,source:unknown,now:number){
 const hasSource=typeof source==='string'&&Boolean(source.trim());
 if(typeof verifiedDate!=='string'||!verifiedDate)return {label:'확인일 미기록',hasSource,attention:true};
 const day=Date.parse(verifiedDate+'T00:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(verifiedDate)||!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==verifiedDate)
  return {label:'확인일 형식 확인 필요',hasSource,attention:true};
 const elapsed=(Date.parse(seoulDate(now)+'T00:00:00Z')-day)/86_400_000;
 if(elapsed<0)return {label:'미래 확인일 · 날짜 확인 필요',hasSource,attention:true};
 return {label:elapsed===0?'오늘 확인으로 기록됨':`확인일로부터 ${elapsed.toLocaleString('ko-KR')}일 경과`,hasSource,attention:false};
}
export const patentReadTabs=['patent-details','patent-family','patent-relations','patent-history'] as const;
const uuid='[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const recordPath=new RegExp(`^/account/organizations/${uuid}/patents/${uuid}$`,'i');
export function patentReadTabPath(canonical:unknown,tab:unknown){
 if(typeof canonical!=='string'||!recordPath.test(canonical)||!patentReadTabs.some(value=>value===tab))return null;
 return canonical+'#'+tab;
}
export const linkedPortfolioSize=12;
export const linkedPortfolioMaxPage=1000;
export function linkedPortfolioPage(value:unknown){
 if(typeof value!=='string'||!/^\d{1,4}$/.test(value))return 1;
 return Math.max(1,Math.min(Number(value),linkedPortfolioMaxPage));
}
export function linkedPortfolioPageHref(canonicalContext:string,rawProductPage:unknown,page:number){
 const query=new URLSearchParams(canonicalContext);
 const productPage=linkedPortfolioPage(rawProductPage);
 if(productPage>1)query.set('product_page',String(productPage));
 query.delete('linked_portfolio_page');
 if(page>1&&page<=linkedPortfolioMaxPage)query.set('linked_portfolio_page',String(page));
 return `?${query}#linked-portfolios`;
}
