export const recycleKinds={
 product:'제품',asset:'특허',family:'패밀리',portfolio:'포트폴리오',legal_event:'법적 상태 이력',valuation:'정성평가 초안',royalty_dcf:'금액평가 초안',
} as const;
export type RecycleKind=keyof typeof recycleKinds;
type Raw=Record<string,string|string[]|undefined>;
export type RecycleEntry={id:string;kind:string;record_id:string;name:string|null;deleted_at:string;expires_at:string};
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const validRecycleId=(v:unknown):v is string=>typeof v==='string'&&uuid.test(v);
export const isRecycleKind=(v:unknown):v is RecycleKind=>typeof v==='string'&&Object.hasOwn(recycleKinds,v);
export function recycleView(raw:Raw){
 const kind=isRecycleKind(raw.kind)?raw.kind:'';
 const query=typeof raw.q==='string'?raw.q.trim().slice(0,100):'';
 const sort=raw.sort==='expiring'?'expiring':'';
 return {kind,query,sort} as const;
}
export function recycleQuery(view:ReturnType<typeof recycleView>){
 const params=new URLSearchParams();
 if(view.kind)params.set('kind',view.kind);
 if(view.query)params.set('q',view.query);
 if(view.sort)params.set('sort',view.sort);
 return params;
}
export function recycleContext(raw:unknown){
 if(typeof raw!=='string'||raw.length>1200)return recycleQuery(recycleView({}));
 const params=new URLSearchParams(raw);
 return recycleQuery(recycleView({kind:params.get('kind')??undefined,q:params.get('q')??undefined,sort:params.get('sort')??undefined}));
}
export function recycleEntryName(entry:RecycleEntry){
 return entry.name?.trim()||(isRecycleKind(entry.kind)?recycleKinds[entry.kind]+' (이름 없음)':'이름 없는 레코드');
}
export function recycleResults(entries:readonly RecycleEntry[],view:ReturnType<typeof recycleView>){
 const key=(value:string)=>value.normalize('NFC').toLocaleLowerCase('ko-KR');
 const q=key(view.query);
 const results=entries.filter(entry=>(!view.kind||entry.kind===view.kind)&&(!q||key(recycleEntryName(entry)).includes(q)));
 if(view.sort==='expiring')results.sort((a,b)=>Date.parse(a.expires_at)-Date.parse(b.expires_at)||a.id.localeCompare(b.id));
 return results;
}
export function recycleTimeLeft(expiresAt:string,now:number){
 const milliseconds=Date.parse(expiresAt)-now;
 if(!Number.isFinite(milliseconds))return {label:'기한 확인 필요',urgent:false};
 if(milliseconds<=0)return {label:'기한 만료 · 새로고침해 주세요',urgent:true};
 const hours=milliseconds/3_600_000;
 return {label:hours<1?'1시간 미만 남음':hours<24?`약 ${Math.floor(hours)}시간 남음`:`약 ${Math.floor(hours/24)}일 남음`,urgent:hours<72};
}
const targets={
 product:{table:'product_assets',path:'products'},asset:{table:'patent_assets',path:'patents'},
 family:{table:'patent_families',path:'patents/families'},portfolio:{table:'patent_portfolios',path:'portfolios'},
} as const;
export function restoredRecycleTarget(org:unknown,kind:unknown,id:unknown){
 if(!validRecycleId(org)||!validRecycleId(id)||typeof kind!=='string'||!Object.hasOwn(targets,kind))return null;
 const {table,path}=targets[kind as keyof typeof targets];
 return {table,id,href:`/account/organizations/${org}/${path}/${id}`};
}
export function recycleConfirmText(entry:RecycleEntry){
 const name=recycleEntryName(entry);
 const info=entry.kind==='asset'
  ?'삭제 전에 해제된 포트폴리오나 제품 연결은 자동 복구되지 않습니다. 연결이 필요한 경우 다시 연결해 주세요.'
  :entry.kind==='legal_event'||entry.kind==='valuation'||entry.kind==='royalty_dcf'
   ?'연결된 특허가 목록에 있어야 복구할 수 있습니다.'
   :'삭제 전에 해제한 연결은 자동으로 다시 연결되지 않습니다.';
 return `“${name}” 레코드를 복구할까요? ${info}`;
}
