export const renewalModes={overdue:'예정일 지남',next30:'오늘~30일',next90:'오늘~90일',missing:'예정일 미입력'} as const;
export type RenewalMode=keyof typeof renewalModes;
const dayMs=86_400_000;
const seoul=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'});
export function renewalWindow(mode:RenewalMode, now:Date) {
 const parts=seoul.formatToParts(now);
 const today=['year','month','day'].map(k=>parts.find(p=>p.type===k)?.value??'').join('-');
 const day=(delta:number)=>new Date(Date.parse(today+'T00:00:00Z')+delta*dayMs).toISOString().slice(0,10);
 if(mode==='overdue') return {today,until:null,missing:false};
 if(mode==='missing') return {today,until:null,missing:true};
 return {today,until:day(mode==='next30'?30:90),missing:false};
}
export const familyColumns='id,name,description,updated_at';
export type TrademarkFamily={id:string;record_number?:string;name:string;description:string|null;updated_at:string};
export type FamilyState={error?:string;attempt?:number;name?:string;description?:string};
export function parseFamily(form:FormData) {
 const name=String(form.get('name')??'').trim();
 const description=String(form.get('description')??'').trim();
 if(!name||Array.from(name).length>120||Array.from(description).length>2000) return {name,description,error:'패밀리명은 1~120자, 내부 설명은 2,000자 이하로 입력해 주세요.'};
 return {name,description};
}

export function trademarkSearchPattern(q:string) {
 const value=q.trim().replace(/[\u0000-\u001f\u007f*]/g,' ').trim().slice(0,100);
 return value?'%'+value.replace(/[\\%_]/g,'\\$&')+'%':null;
}
