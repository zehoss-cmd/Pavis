export const followupKinds={prosecution:'출원·심사',maintenance:'권리 유지',verification:'상태 확인',other:'기타'} as const;
export type FollowupKind=keyof typeof followupKinds;
export type Followup={id:string;asset_id:string;title:string;kind:FollowupKind;due_date:string;status:'open'|'done';updated_at:string;assetTitle?:string};
type View={bucket:'open'|'overdue'|'today'|'done';kind:FollowupKind|'';page:number};
export function followupToday(now:Date){
 return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}
export function followupDueLabel(date:string,today:string){
 const days=Math.round((Date.parse(date+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86_400_000);
 return days<0?`기한 경과 · ${-days}일`:days===0?'오늘 예정':`D-${days}`;
}
export function readFollowupQuery(query:Record<string,unknown>):View{
 const value=query.bucket, kind=query.kind;
 const page=typeof query.page==='string'&&/^\d{1,4}$/.test(query.page)?Number(query.page):1;
 return {bucket:value==='overdue'||value==='today'||value==='done'?value:'open',kind:typeof kind==='string'&&Object.hasOwn(followupKinds,kind)?kind as FollowupKind:'',page:Math.min(100,Math.max(1,page))};
}
export function followupQuery(view:View,page=view.page){
 const q=new URLSearchParams();
 if(view.bucket!=='open')q.set('bucket',view.bucket);
 if(view.kind)q.set('kind',view.kind);
 if(page>1)q.set('page',String(page));
 return q.size?'?'+q:'';
}
export function readFollowupFields(form:FormData){
 const raw=form.get('title'),kind=form.get('kind'),due=form.get('due_date');
 if(typeof raw!=='string'||typeof kind!=='string'||!Object.hasOwn(followupKinds,kind)||typeof due!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(due)||due<'1900-01-01'||due>'2199-12-31')return null;
 const title=raw.trim(),d=new Date(due+'T00:00:00Z');
 if(!title||Array.from(title).length>120||/[\r\n\t]/.test(title)||!Number.isFinite(d.valueOf())||d.toISOString().slice(0,10)!==due)return null;
 return {title,kind:kind as FollowupKind,due_date:due};
}
